"""Batidas traseiras e engavetamentos por hora e por trecho de rodovia: São Paulo (ARTESP) e BR-101/ES (PRF).

Pergunta: onde e quando as batidas traseiras se repetem? Trecho que se repete é candidato a alerta de fim de fila,
a única medida com redução de batidas medida em rodovia real (nota 19).

Uso, na raiz do projeto:
  python -I analises/rodovias_traseiras.py dados-brutos/artesp/acidentes_2025.csv dados-brutos/prf docs/dados/rodovias-traseiras.json > docs/dados/rodovias-traseiras.md
Os arquivos baixados não vão para o Git.
"""
import csv
import datetime
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

TRECHO_KM = 2  # tamanho do trecho para achar pontos que se repetem. ESCOLHA DO PROJETO.
DIAS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"]
PAINEL = {"horas": {}, "concentracao": {}, "trechos": {}}  # dados para os gráficos (arquivo .json opcional)
REDUCAO = (0.20, 0.30)  # alerta de fim de fila: -20% a -30% nas batidas com ferido perto da fila (ESTIMATIVA, nota 19)


def br(x, casas=0):
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def pct(a, b, casas=1):
    return br(100 * a / b, casas) + "%" if b else "-"


def num(s):
    try:
        return float(str(s).replace(",", "."))
    except ValueError:
        return None


def tabela_horas(out, horas_alvo, horas_todas, rotulo, chave):
    ta, tt = sum(horas_alvo.values()), sum(horas_todas.values())
    PAINEL["horas"][chave] = {"alvo": [round(100 * horas_alvo[h] / ta, 2) for h in range(24)],
                              "todas": [round(100 * horas_todas[h] / tt, 2) for h in range(24)], "n_alvo": ta, "n_todas": tt}
    out.append(f"| Hora | " + " | ".join(f"{h:02d}" for h in range(24)) + " |")
    out.append("|---|" + "---:|" * 24)
    out.append(f"| {rotulo} (% do total) | " + " | ".join(br(100 * horas_alvo[h] / ta, 0) for h in range(24)) + " |")
    out.append("| Todas as ocorrências (% do total) | " + " | ".join(br(100 * horas_todas[h] / tt, 0) for h in range(24)) + " |")
    out.append("")


def concentracao(out, trechos, total, rotulo_unid, chave, rotulo_caso="das batidas traseiras e engavetamentos"):
    ordem = sorted(trechos.values(), key=lambda t: -t["n"])
    n_trechos = len(ordem)
    acum = [0]
    for t in ordem:
        acum.append(acum[-1] + t["n"])
    # mesma regra do texto: os p% de trechos com mais casos = os primeiros round(p/100 * n) trechos
    curva = [round(100 * acum[round(p / 100 * n_trechos)] / total, 2) for p in range(101)]
    PAINEL["concentracao"][chave] = {"curva": curva, "n_trechos": n_trechos, "total": total}
    for frac in (0.01, 0.05, 0.10):
        k = max(1, round(frac * n_trechos))
        soma = sum(t["n"] for t in ordem[:k])
        out.append(f"- Os {br(100 * frac, 0)}% de trechos com mais casos ({k} de {n_trechos} {rotulo_unid}) concentram {pct(soma, total)} {rotulo_caso}.")
    out.append("")
    return ordem


def sao_paulo(caminho, out):
    linhas = list(csv.DictReader(open(caminho, encoding="utf-8", newline="")))
    vistos, oc = set(), []
    for x in linhas:
        k = (x["CONCESSIONARIA"], x["NUMERO_OCORRENCIA"], x["DATA"])
        if k not in vistos:
            vistos.add(k)
            oc.append(x)
    alvo = [x for x in oc if x["SUBCLASSE"] == "COLISÃO-TRASEIRA" or x["CLASSE"] == "ENGAVETAMENTO"]
    tras = [x for x in alvo if x["SUBCLASSE"] == "COLISÃO-TRASEIRA"]
    eng = [x for x in alvo if x["CLASSE"] == "ENGAVETAMENTO"]
    soma = lambda lst, c: int(sum(num(x[c]) or 0 for x in lst))
    out.append("## São Paulo: rodovias concedidas (ARTESP, 2025)")
    out.append("")
    out.append("Fonte: ARTESP, dados abertos, conjunto de acidentes, arquivo de 2025 (licença Creative Commons Attribution), baixado em 11/12/2026. Uma linha por ocorrência registrada pela concessionária. RUA REAL (registro operacional).")
    out.append("")
    out.append(f"- Ocorrências: {br(len(oc))}.")
    out.append(f"- Colisões traseiras: {br(len(tras))} ({pct(len(tras), len(oc))}), com {br(soma(tras, 'VITIMAS_FERIDAS'))} feridos e {br(soma(tras, 'VITIMAS_FATAIS'))} mortos.")
    out.append(f"- Engavetamentos: {br(len(eng))} ({pct(len(eng), len(oc))}), com {br(soma(eng, 'VITIMAS_FERIDAS'))} feridos e {br(soma(eng, 'VITIMAS_FATAIS'))} mortos.")
    com_ferido = [x for x in alvo if (num(x["VITIMAS_FERIDAS"]) or 0) + (num(x["VITIMAS_FATAIS"]) or 0) > 0]
    out.append(f"- Traseiras e engavetamentos com ferido ou morto: {br(len(com_ferido))}.")
    neb = [x for x in eng if "NEBLINA" in x["CONDICAO_METEOROLOGICA"]]
    neb_t = [x for x in oc if "NEBLINA" in x["CONDICAO_METEOROLOGICA"]]
    out.append(f"- Engavetamentos com neblina registrada: {br(len(neb))} ({pct(len(neb), len(eng))} dos engavetamentos; a neblina aparece em {pct(len(neb_t), len(oc))} de todas as ocorrências).")
    fila = [x for x in alvo if x["OPERACIONAL_MOMENTO"] in ("CONGESTIONAMENTO", "LENTIDÃO")]
    out.append(f"- Traseiras e engavetamentos com congestionamento ou lentidão anotado no momento: {br(len(fila))} ({pct(len(fila), len(alvo))}). O campo é pouco preenchido: o número real deve ser maior (INFERÊNCIA).")
    causas = Counter(x["CAUSA_PROVAVEL"] for x in tras)
    out.append("")
    out.append("Causa provável anotada nas colisões traseiras:")
    out.append("")
    out.append("| Causa | Casos | Parte |")
    out.append("|---|---:|---:|")
    for c, n in causas.most_common(6):
        out.append(f"| {c} | {br(n)} | {pct(n, len(tras))} |")
    out.append("")
    out.append("Por hora do dia:")
    out.append("")
    h_alvo = Counter(int(x["HORA"][:2]) for x in alvo if x["HORA"][:2].isdigit())
    h_todas = Counter(int(x["HORA"][:2]) for x in oc if x["HORA"][:2].isdigit())
    tabela_horas(out, h_alvo, h_todas, "Traseiras e engavetamentos", "sp")
    dias = Counter(datetime.date.fromisoformat(x["DATA"]).weekday() for x in alvo)
    out.append("Por dia da semana (% das traseiras e engavetamentos): " + "; ".join(f"{DIAS[d]} {pct(dias[d], len(alvo), 0)}" for d in range(7)) + ".")
    out.append("")
    conc = Counter(x["CONCESSIONARIA"] for x in alvo)
    out.append("Concessionárias com mais traseiras e engavetamentos: " + "; ".join(f"{c} {br(n)}" for c, n in conc.most_common(8)) + ".")
    out.append("")
    trechos = defaultdict(lambda: {"n": 0, "fer": 0, "mor": 0, "conc": Counter()})
    for x in alvo:
        km = num(x["KM"])
        if km is None:
            continue
        ini = int(km // TRECHO_KM) * TRECHO_KM
        t = trechos[(x["RODOVIA"], x["SENTIDO"], ini)]
        t["n"] += 1
        t["fer"] += int(num(x["VITIMAS_FERIDAS"]) or 0)
        t["mor"] += int(num(x["VITIMAS_FATAIS"]) or 0)
        t["conc"][x["CONCESSIONARIA"]] += 1
    out.append(f"### Trechos de {TRECHO_KM} km que se repetem (rodovia e sentido)")
    out.append("")
    ordem = concentracao(out, trechos, len(alvo), "trechos com pelo menos um caso", "sp")
    chave = {id(v): k for k, v in trechos.items()}
    out.append("| Rodovia | Sentido | Trecho (km) | Concessionária | Traseiras e engavetamentos | Feridos | Mortos |")
    out.append("|---|---|---|---|---:|---:|---:|")
    for t in ordem[:15]:
        rod, sent, ini = chave[id(t)]
        out.append(f"| {rod} | {sent} | {ini} a {ini + TRECHO_KM} | {t['conc'].most_common(1)[0][0]} | {t['n']} | {t['fer']} | {t['mor']} |")
        PAINEL["trechos"].setdefault("sp", []).append({"via": rod, "sentido": sent, "km": [ini, ini + TRECHO_KM], "n": t["n"], "feridos": t["fer"], "mortos": t["mor"]})
    out.append("")
    top = ordem[: max(1, round(0.05 * len(ordem)))]
    fer_top = sum(t["fer"] for t in top)
    out.append(f"Nos 5% de trechos com mais casos houve {br(fer_top)} feridos em traseiras e engavetamentos em 2025. Se um alerta de fim de fila cortasse de {br(100*REDUCAO[0],0)}% a {br(100*REDUCAO[1],0)}% das batidas com ferido ali, seriam de {br(fer_top*REDUCAO[0])} a {br(fer_top*REDUCAO[1])} feridos a menos por ano (ESTIMATIVA: aplica a faixa da nota 19 aos feridos, que não é a mesma medida; serve só para dar ordem de grandeza).")
    out.append("")


def br101_es(pasta, out):
    oc, vistos = [], set()
    for arq in sorted(Path(pasta).glob("datatran202[45].csv")):
        for x in csv.DictReader(open(arq, encoding="latin-1", newline=""), delimiter=";"):
            if x["id"] in vistos:
                continue
            vistos.add(x["id"])
            if x["uf"] == "ES":
                oc.append(x)
    anos = sorted({x["data_inversa"][:4] for x in oc})
    b101 = [x for x in oc if x["br"].strip() in ("101", "101.0")]
    tras = [x for x in b101 if x["tipo_acidente"].strip().lower().startswith("colisão traseira")]
    soma = lambda lst, c: int(sum(num(x[c]) or 0 for x in lst))
    out.append(f"## Espírito Santo: BR-101 (PRF, {', '.join(anos)})")
    out.append("")
    out.append("Fonte: PRF, dados abertos de acidentes agrupados por ocorrência, baixados em 10/12/2026. RUA REAL (registro policial).")
    out.append("")
    out.append(f"- Acidentes na BR-101 no ES: {br(len(b101))}; colisões traseiras: {br(len(tras))} ({pct(len(tras), len(b101))}), com {br(soma(tras, 'feridos'))} feridos e {br(soma(tras, 'mortos'))} mortos.")
    causas = Counter(x["causa_acidente"].strip() for x in tras)
    out.append("- Causas mais anotadas nas traseiras: " + "; ".join(f"{c} {pct(n, len(tras), 0)}" for c, n in causas.most_common(4)) + ".")
    out.append("")
    out.append("Por hora do dia:")
    out.append("")
    h_alvo = Counter(int(x["horario"][:2]) for x in tras if x["horario"][:2].isdigit())
    h_todas = Counter(int(x["horario"][:2]) for x in b101 if x["horario"][:2].isdigit())
    tabela_horas(out, h_alvo, h_todas, "Colisões traseiras", "es")
    trechos = defaultdict(lambda: {"n": 0, "fer": 0, "mor": 0, "mun": Counter()})
    for x in tras:
        km = num(x["km"])
        if km is None:
            continue
        ini = int(km // TRECHO_KM) * TRECHO_KM
        t = trechos[(x["sentido_via"].strip(), ini)]
        t["n"] += 1
        t["fer"] += int(num(x["feridos"]) or 0)
        t["mor"] += int(num(x["mortos"]) or 0)
        t["mun"][x["municipio"].strip()] += 1
    out.append(f"### Trechos de {TRECHO_KM} km que se repetem (sentido da via)")
    out.append("")
    ordem = concentracao(out, trechos, len(tras), "trechos com pelo menos um caso", "es", "das colisões traseiras")
    chave = {id(v): k for k, v in trechos.items()}
    out.append("| Sentido | Trecho (km) | Município | Traseiras | Feridos | Mortos |")
    out.append("|---|---|---|---:|---:|---:|")
    for t in ordem[:12]:
        sent, ini = chave[id(t)]
        out.append(f"| {sent} | {ini} a {ini + TRECHO_KM} | {t['mun'].most_common(1)[0][0]} | {t['n']} | {t['fer']} | {t['mor']} |")
        PAINEL["trechos"].setdefault("es", []).append({"via": "BR-101 " + t["mun"].most_common(1)[0][0].title(), "sentido": sent, "km": [ini, ini + TRECHO_KM], "n": t["n"], "feridos": t["fer"], "mortos": t["mor"]})
    out.append("")


def main(artesp, prf, saida_json=None):
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    out = ["# Batidas traseiras nas rodovias: onde e quando se repetem", "",
           "Gerado por `analises/rodovias_traseiras.py`. Atenção: a causa e a classe são as que a concessionária ou o policial registrou. "
           "Mostram o tamanho e o lugar do problema; não provam que um aviso evitaria cada caso.", ""]
    sao_paulo(artesp, out)
    br101_es(prf, out)
    out.append("Limites: um ano em SP e dois no ES; o km registrado pode ter erro; trechos de 2 km são ESCOLHA DO PROJETO. "
               "Sem dado aberto de velocidade por minuto, não dá para ligar cada batida a uma onda de freada; isso pede os dados dos radares das concessionárias.")
    print("\n".join(out))
    if saida_json:
        json.dump(PAINEL, open(saida_json, "w", encoding="utf-8"), ensure_ascii=False)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
