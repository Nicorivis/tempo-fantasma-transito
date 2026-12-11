"""Cruzamento com tráfego cruzado: batidas em ângulo e conta de ciclo (dados abertos).

Perguntas:
1. Em cruzamento com semáforo, que parte das batidas e das mortes é em ângulo
   (transversal, "de lado") e que parte é traseira? Qual tipo mata mais por batida?
   Bases: EUA CRSS 2024 (amostra ponderada de todas as batidas com boletim policial),
   EUA FARS 2024 (todas as batidas com morte), Reino Unido STATS19 2025 (batidas com
   vítima), França BAAC 2024 (batidas com vítima; sem campo de semáforo) e
   Infosiga SP (vias urbanas; sem campo de cruzamento nem de semáforo).
2. Conta de papel (ESTIMATIVA): se a fila sai mais rápido (menos tempo perdido no
   início do verde), quanto muda o ciclo ótimo de Webster, a capacidade e o atraso
   médio da via transversal? Fórmulas do Manual Brasileiro de Sinalização de
   Trânsito, Volume V (Contran, 2022), seções 5.4.2 e 5.9.2, e atraso de Webster.

Fontes dos arquivos (baixados antes, por outras contas do projeto; não vão para o Git):
- EUA: NHTSA, FARS 2024 National CSV e CRSS 2024 CSV (subpasta eua/).
- Reino Unido: DfT, road casualty statistics 2025 (subpasta reino_unido/).
- França: ONISR, bases annuelles 2024, caract e usagers (subpasta franca/).
- SP: Detran-SP, Infosiga, dados de 13/11/2026 (subpasta moto-ciclo/infosiga/csv).
Códigos conferidos nos próprios arquivos (colunas *NAME do FARS e CRSS), no guia de
dados do DfT (data-guide-2025.xlsx) e na descrição do ONISR (2025, em inglês).

Limites (leia antes de usar os números):
- "Com semáforo" no FARS e CRSS: algum veículo com VTRAFCON 1, 2 ou 3 (semáforo de
  cores) e a batida em cruzamento ou ligada a ele (RELJCT2 2 ou 3). Não diz se alguém
  avançou o vermelho.
- CRSS é amostra: os totais são estimativas ponderadas (coluna WEIGHT), com erro de
  amostra não calculado aqui.
- STATS19: o tipo de batida não existe como campo. Aqui ele vem do primeiro ponto de
  impacto dos dois veículos, só em batidas com exatamente 2 veículos: frente contra
  traseira = traseira; frente contra lado = ângulo; frente contra frente = frontal.
  Frente contra lado inclui conversões, não só cruzamento reto.
- França: não há campo de semáforo. Usa cruzamentos em X, T, Y e com mais de 4 ramos,
  em área urbana. Mistura cruzamentos com e sem semáforo.
- Infosiga: não há campo de cruzamento nem de semáforo, e a coluna de colisão traseira
  vem vazia em todos os arquivos. Usa só vias urbanas. Sinistro
  não fatal depende de boletim; a parcela fatal tende a sair alta. Um sinistro pode
  ter mais de um tipo marcado.
- A conta de Webster é de papel, com números de exemplo. Não mede nenhum cruzamento.

Uso:
  python -I analises/cruzamento.py dados-brutos docs/dados/cruzamento.json > docs/dados/cruzamento.md
"""
import csv
import glob
import json
import sys
from collections import defaultdict
from pathlib import Path

csv.field_size_limit(10_000_000)

GRUPOS_EUA = {
    "1": "traseira",
    "2": "frontal",
    "6": "ângulo",
    "7": "raspão mesmo sentido",
    "8": "raspão sentido oposto",
}
SEMAFORO_EUA = {"1", "2", "3"}
CRUZAMENTO_EUA = {"2", "3"}


def br(x, casas=1):
    """Número com vírgula decimal e ponto de milhar."""
    s = f"{x:,.{casas}f}"
    return s.replace(",", "_").replace(".", ",").replace("_", ".")


def mil(n):
    return f"{round(n):,}".replace(",", ".")


def pct(parte, todo, casas=1):
    return br(100 * parte / todo, casas) + "%" if todo else "-"


def ler_csv(caminho, delim=",", enc="latin-1"):
    with open(caminho, encoding=enc, newline="", errors="replace") as f:
        yield from csv.DictReader(f, delimiter=delim)


# ---------------------------------------------------------------- EUA
def veiculos_com_semaforo(arquivo, chave):
    casos = set()
    for v in ler_csv(arquivo):
        if v["VTRAFCON"] in SEMAFORO_EUA:
            casos.add(tuple(v[k] for k in chave))
    return casos


def crss(pasta):
    base = Path(pasta) / "eua" / "crss2024" / "CRSS2024CSV"
    sem = veiculos_com_semaforo(base / "vehicle.csv", ("CASENUM",))
    t = defaultdict(lambda: {"batidas": 0.0, "K": 0.0, "KA": 0.0, "amostra": 0})
    total_cruz = {"batidas": 0.0, "amostra": 0}
    for a in ler_csv(base / "accident.csv"):
        if (a["CASENUM"],) not in sem or a["RELJCT2"] not in CRUZAMENTO_EUA:
            continue
        if a["MAX_SEV"] not in {"0", "1", "2", "3", "4"}:
            continue
        w = float(a["WEIGHT"])
        total_cruz["batidas"] += w
        total_cruz["amostra"] += 1
        g = GRUPOS_EUA.get(a["MAN_COLL"], "outro (sem colisão entre veículos, etc.)")
        t[g]["batidas"] += w
        t[g]["amostra"] += 1
        if a["MAX_SEV"] == "4":
            t[g]["K"] += w
        if a["MAX_SEV"] in {"3", "4"}:
            t[g]["KA"] += w
    return dict(t), total_cruz


def fars(pasta):
    base = Path(pasta) / "eua" / "fars2024" / "FARS2024NationalCSV"
    sem = veiculos_com_semaforo(base / "vehicle.csv", ("ST_CASE",))
    t = defaultdict(lambda: {"batidas": 0, "mortes": 0})
    total = {"batidas": 0, "mortes": 0}
    total_pais = 0
    for a in ler_csv(base / "accident.csv"):
        total_pais += int(a["FATALS"])
        if (a["ST_CASE"],) not in sem or a["RELJCT2"] not in CRUZAMENTO_EUA:
            continue
        g = GRUPOS_EUA.get(a["MAN_COLL"], "outro (sem colisão entre veículos, etc.)")
        t[g]["batidas"] += 1
        t[g]["mortes"] += int(a["FATALS"])
        total["batidas"] += 1
        total["mortes"] += int(a["FATALS"])
    return dict(t), total, total_pais


# ---------------------------------------------------------------- Reino Unido
def stats19(pasta):
    base = Path(pasta) / "reino_unido"
    col = {}
    for c in ler_csv(base / "dft-road-casualty-statistics-collision-2025.csv", enc="utf-8"):
        if c["junction_control"] == "2" and c["number_of_vehicles"] == "2":
            col[c["collision_index"]] = c["collision_severity"]
    impactos = defaultdict(list)
    for v in ler_csv(base / "dft-road-casualty-statistics-vehicle-2025.csv", enc="utf-8"):
        if v["collision_index"] in col:
            impactos[v["collision_index"]].append(v["first_point_of_impact"])
    t = defaultdict(lambda: {"batidas": 0, "fatal": 0, "fatal_grave": 0})
    for idx, sev in col.items():
        par = sorted(impactos.get(idx, []))
        if len(par) != 2:
            g = "outro"
        elif par == ["1", "2"]:
            g = "traseira"
        elif par in (["1", "3"], ["1", "4"]):
            g = "ângulo"
        elif par == ["1", "1"]:
            g = "frontal"
        else:
            g = "outro"
        t[g]["batidas"] += 1
        t[g]["fatal"] += sev == "1"
        t[g]["fatal_grave"] += sev in ("1", "2")
    return dict(t), len(col)


# ---------------------------------------------------------------- França
def franca(pasta):
    base = Path(pasta) / "franca"
    mortos = defaultdict(int)
    for u in ler_csv(base / "usagers-2024.csv", delim=";", enc="utf-8"):
        if u["grav"].strip() == "2":
            mortos[u["Num_Acc"]] += 1
    nomes = {"1": "frontal", "2": "traseira", "3": "lateral (de lado)"}
    t = defaultdict(lambda: {"batidas": 0, "com_morte": 0, "mortos": 0})
    for c in ler_csv(base / "caract-2024.csv", delim=";", enc="utf-8"):
        if c["agg"].strip() != "2":
            continue
        lugar = "cruzamento" if c["int"].strip() in {"2", "3", "4", "5"} else (
            "fora de cruzamento" if c["int"].strip() == "1" else None)
        g = nomes.get(c["col"].strip())
        if not lugar or not g:
            continue
        m = mortos.get(c["Num_Acc"], 0)
        k = f"{lugar} | {g}"
        t[k]["batidas"] += 1
        t[k]["com_morte"] += m > 0
        t[k]["mortos"] += m
    return dict(t)


# ---------------------------------------------------------------- Infosiga SP
def infosiga(pasta, anos=(2022, 2023, 2024, 2025)):
    base = Path(pasta) / "moto-ciclo" / "infosiga" / "csv"
    tipos = {
        "tp_sinistro_colisao_transversal": "transversal",
        "tp_sinistro_colisao_lateral": "lateral",
        "tp_sinistro_colisao_traseira": "traseira",
        "tp_sinistro_colisao_frontal": "frontal",
    }
    t = defaultdict(lambda: {"sinistros": 0, "fatais": 0, "mortes": 0})
    for arq in sorted(glob.glob(str(base / "sinistros_*.csv"))):
        for s in ler_csv(arq, delim=";"):
            if s["tipo_via"] != "VIAS URBANAS":
                continue
            if s["tipo_registro"] not in ("SINISTRO FATAL", "SINISTRO NAO FATAL"):
                continue
            try:
                ano = int(s["ano_sinistro"])
            except ValueError:
                continue
            if ano not in anos:
                continue
            onde = "cidade de SP" if s["municipio"] == "SAO PAULO" else "resto do estado"
            for campo, nome in tipos.items():
                if s.get(campo) == "S":
                    for k in (onde, "estado inteiro"):
                        r = t[(k, nome)]
                        r["sinistros"] += 1
                        r["fatais"] += s["tipo_registro"] == "SINISTRO FATAL"
                        r["mortes"] += int(s["qtd_gravidade_fatal"] or 0)
    return {f"{k} | {n}": v for (k, n), v in t.items()}


# ---------------------------------------------------------------- Webster (ESTIMATIVA)
def webster_ciclo(tp, ys):
    return (1.5 * tp + 5) / (1 - sum(ys))


def webster_atraso(c, g, q, s):
    """Atraso médio por veículo (s), fórmula de Webster (1958), q e s em veíc/s."""
    lam = g / c
    x = q / (s * lam)
    if x >= 1:
        return float("inf")
    return (c * (1 - lam) ** 2 / (2 * (1 - lam * x))
            + x ** 2 / (2 * q * (1 - x))
            - 0.65 * (c / q ** 2) ** (1 / 3) * x ** (2 + 5 * lam))


def cenario(tpi, tpf=3.15, s_h=1800, qs_h=(630, 450), ciclo_fixo=None):
    s = s_h / 3600
    qs = [q / 3600 for q in qs_h]
    ys = [q / s for q in qs]
    tp = len(qs) * (tpi + tpf)
    c = ciclo_fixo or webster_ciclo(tp, ys)
    verde_ef = c - tp
    gs = [verde_ef * y / sum(ys) for y in ys] if not ciclo_fixo else None
    if ciclo_fixo:
        # ciclo e verdes reais mantidos; o tempo ganho vira verde efetivo do próprio estágio
        base_g = [(90 - 2 * (2.4 + 3.15)) * y / sum(ys) for y in ys]
        gs = [g + (2.4 - tpi) for g in base_g]
    atrasos = [webster_atraso(c, g, q, s) for g, q in zip(gs, qs)]
    atraso_medio = sum(a * q for a, q in zip(atrasos, qs)) / sum(qs)
    caps = [s_h * g / c for g in gs]
    return {
        "tempo_perdido_inicial_s": tpi,
        "tempo_perdido_total_s": tp,
        "ciclo_s": c,
        "verdes_efetivos_s": gs,
        "capacidade_veic_h_faixa": caps,
        "atraso_medio_s": atraso_medio,
        "atraso_transversal_s": atrasos[1],
    }


def main(pasta, saida_json=None):
    sys.stdout.reconfigure(encoding="utf-8")
    p = print
    p("# Cruzamento com tráfego cruzado: batidas em ângulo e conta de ciclo")
    p()
    p("Gerado por `analises/cruzamento.py` (rodar com `python -I`). Não edite à mão.")
    p("Dados abertos: NHTSA (FARS e CRSS 2024), DfT (STATS19 2025), ONISR (BAAC 2024), Detran-SP (Infosiga, dados de 13/11/2026).")
    p("A parte de Webster é **ESTIMATIVA** de papel, com números de exemplo. Não mede cruzamento real.")
    p()

    # EUA CRSS
    t, tot = crss(pasta)
    p("## 1. EUA, CRSS 2024: batidas em cruzamento com semáforo (estimativa ponderada)")
    p()
    p(f"Filtro: algum veículo com semáforo de cores (VTRAFCON 1 a 3) e batida em cruzamento ou ligada a ele. Batidas com gravidade conhecida: {mil(tot['batidas'])} (amostra de {mil(tot['amostra'])} casos).")
    p()
    p("| Tipo (MAN_COLL) | Batidas (ponderado) | Parte | Com morte (K) | % com morte | Com morte ou ferido grave (K+A) | % K+A |")
    p("|---|---|---|---|---|---|---|")
    for g, r in sorted(t.items(), key=lambda x: -x[1]["batidas"]):
        p(f"| {g} | {mil(r['batidas'])} | {pct(r['batidas'], tot['batidas'])} | {mil(r['K'])} | {pct(r['K'], r['batidas'], 2)} | {mil(r['KA'])} | {pct(r['KA'], r['batidas'], 2)} |")
    p()
    ang, tra = t.get("ângulo"), t.get("traseira")
    if ang and tra:
        razao_k = (ang["K"] / ang["batidas"]) / (tra["K"] / tra["batidas"]) if tra["K"] else float("nan")
        razao_ka = (ang["KA"] / ang["batidas"]) / (tra["KA"] / tra["batidas"])
        p(f"Por batida, a de ângulo teve {br(razao_k)} vezes a chance de ter morte e {br(razao_ka)} vezes a de ter morte ou ferido grave, comparada com a traseira. A amostra de batidas com morte é pequena: use a razão K+A como a mais estável.")
    p()

    # EUA FARS
    tf, totf, pais = fars(pasta)
    p("## 2. EUA, FARS 2024: mortes em cruzamento com semáforo")
    p()
    p(f"Mortes no país em 2024 (FARS): {mil(pais)}. Em cruzamento com semáforo (mesmo filtro): {mil(totf['mortes'])} mortes em {mil(totf['batidas'])} batidas ({pct(totf['mortes'], pais)} das mortes).")
    p()
    p("| Tipo (MAN_COLL) | Batidas com morte | Mortes | Parte das mortes no cruzamento com semáforo |")
    p("|---|---|---|---|")
    for g, r in sorted(tf.items(), key=lambda x: -x[1]["mortes"]):
        p(f"| {g} | {mil(r['batidas'])} | {mil(r['mortes'])} | {pct(r['mortes'], totf['mortes'])} |")
    p()
    p("\"Outro\" reúne sobretudo atropelamentos e batidas de um veículo só (MAN_COLL 0).")
    p()

    # Reino Unido
    tu, n2 = stats19(pasta)
    p("## 3. Reino Unido, STATS19 2025: batidas com vítima em cruzamento com semáforo, 2 veículos")
    p()
    p(f"Filtro: junction_control = 2 (semáforo automático) e exatamente 2 veículos: {mil(n2)} batidas. Tipo pelo primeiro ponto de impacto dos dois veículos.")
    p()
    p("| Tipo | Batidas | Parte | Fatais | % fatal | Fatais ou graves | % fatal ou grave |")
    p("|---|---|---|---|---|---|---|")
    for g, r in sorted(tu.items(), key=lambda x: -x[1]["batidas"]):
        p(f"| {g} | {mil(r['batidas'])} | {pct(r['batidas'], n2)} | {mil(r['fatal'])} | {pct(r['fatal'], r['batidas'], 2)} | {mil(r['fatal_grave'])} | {pct(r['fatal_grave'], r['batidas'])} |")
    p()

    # França
    tfr = franca(pasta)
    p("## 4. França, BAAC 2024: batidas com vítima em área urbana, 2 veículos")
    p()
    p("Sem campo de semáforo: \"cruzamento\" junta cruzamentos em X, T, Y e com mais de 4 ramos, com ou sem semáforo. Rotatórias ficam fora.")
    p()
    p("| Lugar e tipo | Batidas | Com morte | % com morte | Mortos | Mortos por 1.000 batidas |")
    p("|---|---|---|---|---|---|")
    for k in sorted(tfr):
        r = tfr[k]
        p(f"| {k} | {mil(r['batidas'])} | {mil(r['com_morte'])} | {pct(r['com_morte'], r['batidas'], 2)} | {mil(r['mortos'])} | {br(1000 * r['mortos'] / r['batidas'])} |")
    p()

    # Infosiga
    ti = infosiga(pasta)
    p("## 5. São Paulo, Infosiga: sinistros com vítima em vias urbanas, 2022 a 2025")
    p()
    p("Sem campo de cruzamento nem de semáforo. \"Transversal\" é a batida de lado entre quem cruza; \"lateral\" é de lado entre quem anda no mesmo sentido ou em sentidos opostos. Um sinistro pode ter mais de um tipo.")
    p()
    p("A coluna de colisão traseira (tp_sinistro_colisao_traseira) está vazia em todos os arquivos de 2015 a 2026: o Infosiga não permite comparar com a traseira.")
    p()
    p("| Lugar e tipo | Sinistros | Sinistros fatais | % fatal | Mortes |")
    p("|---|---|---|---|---|")
    for k in sorted(ti):
        r = ti[k]
        p(f"| {k} | {mil(r['sinistros'])} | {mil(r['fatais'])} | {pct(r['fatais'], r['sinistros'], 2)} | {mil(r['mortes'])} |")
    p()

    # Webster
    p("## 6. Conta de papel (ESTIMATIVA): fila que sai mais rápido e a via transversal")
    p()
    p("Cruzamento de exemplo com 2 estágios, uma faixa crítica por estágio. Fluxo de saturação 1.800 veíc/h. Demanda 630 veíc/h na via principal e 450 veíc/h na transversal (y = 0,35 e 0,25). Tempo perdido no fim de cada estágio 3,15 s e no início 2,4 s (exemplo do MBST Vol. V, 2022, seção 6.2.1). Ciclo ótimo de Webster: (1,5 × Tp + 5) / (1 − Y). Atraso de Webster (1958) com verde efetivo proporcional a y.")
    p()
    cortes = [("hoje (exemplo do MBST)", 2.4), ("aviso corta 0,3 s por estágio", 2.1),
              ("aviso corta 1,0 s por estágio", 1.4), ("todos conectados: 2,0 s a menos", 0.4)]
    p("### 6a. Ciclo reotimizado (o técnico refaz a programação)")
    p()
    p("| Cenário | Tempo perdido inicial por estágio (s) | Tempo perdido total (s) | Ciclo ótimo (s) | Capacidade transversal (veíc/h) | Atraso médio, todos (s/veíc) | Atraso na transversal (s/veíc) |")
    p("|---|---|---|---|---|---|---|")
    res_a = []
    for nome, tpi in cortes:
        r = cenario(tpi)
        res_a.append({"cenario": nome, **r})
        p(f"| {nome} | {br(tpi)} | {br(r['tempo_perdido_total_s'])} | {br(r['ciclo_s'])} | {mil(r['capacidade_veic_h_faixa'][1])} | {br(r['atraso_medio_s'])} | {br(r['atraso_transversal_s'])} |")
    p()
    p("### 6b. Ciclo fixo de 90 s (programação não muda; cada estágio ganha o tempo como verde efetivo)")
    p()
    p("| Cenário | Verde efetivo transversal (s) | Capacidade transversal (veíc/h) | Ganho de capacidade | Atraso na transversal (s/veíc) |")
    p("|---|---|---|---|---|")
    res_b = []
    base_cap = None
    for nome, tpi in cortes:
        r = cenario(tpi, ciclo_fixo=90)
        res_b.append({"cenario": nome, **r})
        cap = r["capacidade_veic_h_faixa"][1]
        base_cap = base_cap or cap
        p(f"| {nome} | {br(r['verdes_efetivos_s'][1])} | {mil(cap)} | {'+' + pct(cap - base_cap, base_cap) if cap != base_cap else '-'} | {br(r['atraso_transversal_s'])} |")
    p()
    p("Leitura: com o ciclo fixo (6b), cada estágio, o da transversal inclusive, ganha a própria partida mais rápida como verde efetivo. A capacidade sobe, mas o atraso da transversal quase não cai, porque o vermelho que ela espera continua do mesmo tamanho. O atraso cai mais quando alguém refaz os tempos e encurta o ciclo (6a) ou quando o controlador é adaptativo. Com ciclo fixo, a partida mais rápida de uma via não encurta o vermelho da outra; com ciclo refeito, encurta, porque o ciclo inteiro fica menor.")

    if saida_json:
        dados = {
            "fonte": "analises/cruzamento.py",
            "aviso": "Seção webster é ESTIMATIVA de papel; não é medição.",
            "eua_crss_2024": {"total": tot, "por_tipo": t},
            "eua_fars_2024": {"total": totf, "mortes_pais": pais, "por_tipo": tf},
            "reino_unido_stats19_2025": {"total_2_veiculos": n2, "por_tipo": tu},
            "franca_baac_2024": tfr,
            "infosiga_sp_2022_2025": ti,
            "webster_ciclo_reotimizado": res_a,
            "webster_ciclo_fixo_90s": res_b,
        }
        with open(saida_json, "w", encoding="utf-8") as f:
            json.dump(dados, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(*sys.argv[1:3])
