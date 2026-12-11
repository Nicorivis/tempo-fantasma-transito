"""Corredor de semáforos medido em trajetórias reais (NGSIM: Lankershim Blvd, Los Angeles, 2005, e
Peachtree St, Atlanta, 2006). Base do Departamento de Transportes dos EUA (USDOT), CC BY-SA 3.0.

Pergunta: num corredor, quem parou num semáforo para de novo no seguinte? Para cada par de semáforos
seguidos (sem placa de PARE no meio) e cada carro que passa pelos dois na rua principal:
- parou no 1º = teve parada (velocidade < 0,5 m/s por 1 s ou mais) nos 150 m antes da linha do 1º;
- parou no 2º = teve parada entre passar a linha do 1º e passar a linha do 2º;
- tempo entre as linhas = do cruzamento da 1ª linha ao cruzamento da 2ª.
Em Peachtree, também o ciclo e a defasagem entre os verdes de cada par, pelos arquivos de sinal.

Reaproveita a leitura e as regras de parada de analises/ngsim_semaforo.py.
Uso: python -I analises/ngsim_corredor.py dados-brutos/ngsim-semaforo > docs/dados/ngsim-corredor.md
Também grava docs/dados/ngsim-corredor.json (lido por analises/corredor.js). Os dados baixados não vão para o Git.
"""
import importlib.util
import json
import os
import statistics
import sys
from collections import defaultdict

AQUI = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ngsim_semaforo", os.path.join(AQUI, "ngsim_semaforo.py"))
ng = importlib.util.module_from_spec(spec)  # type: ignore[arg-type]
spec.loader.exec_module(ng)  # type: ignore[union-attr]

sys.stdout.reconfigure(encoding="utf-8")
br, pct, quartis = ng.br, ng.pct, ng.quartis


def pares_do_local(linhas, semaforos, sentido):
    """Linhas do sentido em ordem de viagem; pares seguidos em que as duas linhas são semáforo
    (um par com a placa de PARE no meio, ou com ela numa ponta, fica de fora)."""
    sinal = 1 if sentido == 2 else -1
    ls = sorted(((cz, y) for (cz, s), y in linhas.items() if s == sentido), key=lambda c: sinal * c[1])
    return [(a, b) for a, b in zip(ls, ls[1:]) if a[0] in semaforos and b[0] in semaforos]


def medir_pares(carros, linhas, semaforos):
    """Para cada par (sentido, cz1, cz2): lista de (parou1, parou2, tempo entre linhas, faixa comum?)."""
    res = defaultdict(list)
    pares = {s: pares_do_local(linhas, semaforos, s) for s in (2, 4)}
    for traj in carros.values():
        if len(traj) < 30:
            continue
        sentido = traj[0][6]
        if sentido not in pares or any(r[6] != sentido for r in traj[::50]):
            continue
        sinal = 1 if sentido == 2 else -1
        para = ng.paradas(traj)
        ys_para = [(traj[i0][0], traj[i0][1]) for i0, _ in para]
        for (cz1, y1), (cz2, y2) in pares[sentido]:
            t1 = ng.cruzamento_da_linha(traj, 1, y1, sinal)
            if t1 is None:
                continue
            t2 = ng.cruzamento_da_linha(traj, 1, y2, sinal)
            if t2 is None or t2 <= t1:
                continue
            # faixa ao passar a 1ª linha
            faixa = 0
            for r in traj:
                if r[0] <= t1 and r[3] >= 1:
                    faixa = r[3]
            parou1 = any(t < t1 and 0 <= sinal * (y1 - y) <= ng.DIST_MAX for t, y in ys_para)
            parou2 = any(t1 < t < t2 and 0 <= sinal * (y2 - y) for t, y in ys_para)
            res[(sentido, cz1, cz2, abs(y2 - y1))].append((parou1, parou2, t2 - t1, ng.grupo_faixa(faixa) == "comum"))
    return res


def ler_tempos_peachtree(pasta):
    """Arquivos de troca de sinal: (início do verde, do amarelo e do vermelho em frente), em s.
    Devolve {(rua, sentido, período): [(verde, amarelo, vermelho), ...]}."""
    import io, zipfile
    zp = os.path.join(pasta, "apoio_peachtree", "Peachtree-Street-Atlanta-GA.zip")
    out = {}
    with zipfile.ZipFile(zp) as z:
        with z.open("peachtree-street-signal-timing.zip") as interno:
            zz = zipfile.ZipFile(io.BytesIO(interno.read()))
            for nome in zz.namelist():
                if "Original Text files" not in nome or not nome.endswith(".txt"):
                    continue
                _, rua, sent, per = os.path.basename(nome)[:-4].split("_")
                texto = zz.read(nome).decode("latin-1").splitlines()
                cab = texto[0].split("\t")
                if "BG_Thru" not in cab or "BY_Thru" not in cab:
                    continue
                kg, ky, kr = cab.index("BG_Thru"), cab.index("BY_Thru"), cab.index("BR_Thru")
                lin = []
                for l in texto[1:]:
                    c = l.split("\t")
                    try:
                        lin.append((int(c[kg]) / 10.0, int(c[ky]) / 10.0, int(c[kr]) / 10.0))
                    except (ValueError, IndexError):
                        continue
                out[(rua, sent, per)] = sorted(lin)
    return out


def defasagens_peachtree(tempos):
    """Ciclo (mediana entre verdes seguidos) e defasagem do verde em frente entre ruas seguidas, por
    sentido e período do arquivo de sinal. Defasagem = verde da rua de destino - último verde da de
    origem antes dele, mediana (em s; quadros de 0,1 s)."""
    ordem = {"NB": ["10th", "11th", "12th"], "SB": ["12th", "11th", "10th"]}
    out = {}
    for sent, ruas in ordem.items():
        for per in ("1245-0100", "0400-0415"):
            for a, b in zip(ruas, ruas[1:]):
                ta, tb = tempos.get((a, sent, per), []), tempos.get((b, sent, per), [])
                ga, gb = [x[0] for x in ta], [x[0] for x in tb]
                if len(ga) < 3 or len(gb) < 3:
                    continue
                ciclo = statistics.median([y - x for x, y in zip(ga, ga[1:])])
                defs = []
                for g in gb:
                    antes = [x for x in ga if x <= g]
                    if antes and g - antes[-1] < 2 * ciclo:
                        defs.append(g - antes[-1])
                if defs:
                    verde = statistics.median([y - g for g, y, r in tb if y > g])
                    amarelo = statistics.median([r - y for g, y, r in tb if r > y])
                    out[(sent, per, a, b)] = (ciclo, statistics.median(defs), len(defs), verde, amarelo)
    return out


def main():
    pasta = sys.argv[1] if len(sys.argv) > 1 else "dados-brutos/ngsim-semaforo"
    saida_json = os.path.join(AQUI, "..", "docs", "dados", "ngsim-corredor.json")
    nomes = {"lankershim": "Lankershim Blvd (Los Angeles, 2005)", "peachtree": "Peachtree St (Atlanta, 2006)"}
    RUAS = {"lankershim": {}, "peachtree": ng.RUA_PEACHTREE}

    dados = {}
    leitores = {"lankershim": ng.ler_lankershim, "peachtree": ng.ler_peachtree}
    for loc, ler in leitores.items():
        carros, _, _ = ler(pasta)
        linhas = ng.linhas_de_parada(carros, {1, 2, 3, 4, 5})
        dados[loc] = medir_pares(carros, linhas, ng.SEMAFORO[loc])
    defs = defasagens_peachtree(ler_tempos_peachtree(pasta))

    print("# Corredor de semáforos medido em trajetórias reais (NGSIM: Lankershim e Peachtree)\n")
    print("**RUA REAL.** Gerado por `analises/ngsim_corredor.py`. Não edite à mão. Fonte, licença e regras de "
          "parada: as mesmas de `docs/dados/ngsim-semaforo.md` (NGSIM, USDOT, CC BY-SA 3.0, acesso em 11/12/2026).\n")
    print("Pergunta: quem parou num semáforo para de novo no seguinte? Pares de semáforos seguidos na rua principal, "
          "sem placa de PARE no meio. Só carros que passam pelas duas linhas na faixa comum (não na baia de conversão).\n")
    print("- **Parou no 1º**: parada (abaixo de 0,5 m/s por 1 s ou mais) nos 150 m antes da linha do 1º.")
    print("- **Parou no 2º**: parada entre passar a linha do 1º e passar a do 2º.")
    print("- A linha de parada é a borda da zona do cruzamento no NGSIM (aproximação).\n")

    js = {"locais": {}, "peachtreeSinais": []}
    for loc, pares in dados.items():
        print(f"## {nomes[loc]}\n")
        print("| Sentido | Par | Distância entre linhas | Carros | Pararam no 1º | Desses, param de novo no 2º | "
              "Sem parar no 1º, param no 2º | Tempo entre as linhas (mediana) |")
        print("|---|---|---:|---:|---:|---:|---:|---:|")
        tot = {"p1": 0, "p1p2": 0, "n1": 0, "n1p2": 0, "n": 0}
        lista = []
        for (sent, c1, c2, dist), v in sorted(pares.items()):
            v = [x for x in v if x[3]]
            if len(v) < 20:
                continue
            p1 = [x for x in v if x[0]]
            n1 = [x for x in v if not x[0]]
            a = sum(1 for x in p1 if x[1])
            b = sum(1 for x in n1 if x[1])
            tempo = statistics.median([x[2] for x in v])
            rua = RUAS[loc]
            par = f"{rua.get(c1, c1)} para {rua.get(c2, c2)}" if rua else f"{c1} para {c2}"
            print(f"| {ng.NOME_SENTIDO[sent]} | {par} | {br(dist, 0)} m | {len(v)} | {len(p1)} | "
                  f"{pct(a / len(p1)) if p1 else '—'} ({a}) | {pct(b / len(n1)) if n1 else '—'} ({b}) | {br(tempo, 1)} s |")
            tot["p1"] += len(p1); tot["p1p2"] += a; tot["n1"] += len(n1); tot["n1p2"] += b; tot["n"] += len(v)
            lista.append({"sentido": ng.NOME_SENTIDO[sent], "de": c1, "para": c2, "distancia": round(dist, 1),
                          "carros": len(v), "pararamNo1": len(p1), "paramDeNovo": a, "semPararNo1": len(n1),
                          "paramNo2SemParar1": b, "tempoMediana": round(tempo, 2)})
        if tot["p1"] and tot["n1"]:
            print(f"\n**Todos os pares:** {tot['n']} passagens. Quem parou no 1º para de novo no 2º em "
                  f"**{pct(tot['p1p2'] / tot['p1'])}** das vezes; quem não parou no 1º para no 2º em "
                  f"{pct(tot['n1p2'] / tot['n1'])}.\n")
        js["locais"][loc] = {"nome": nomes[loc], "pares": lista,
                             "paramDeNovo": tot["p1p2"] / tot["p1"] if tot["p1"] else None,
                             "paramSemParar1": tot["n1p2"] / tot["n1"] if tot["n1"] else None}

    print("## Peachtree: ciclo e defasagem entre os verdes (arquivos de sinal)\n")
    print("Defasagem = quantos segundos depois do verde da rua de origem abre o verde da rua seguinte, no mesmo "
          "sentido (mediana). Quadros de 0,1 s, como nos arquivos de sinal.\n")
    print("| Sentido | Período do arquivo | De | Para | Ciclo | Verde em frente (rua de destino) | Amarelo | Defasagem | Ciclos |")
    print("|---|---|---|---|---:|---:|---:|---:|---:|")
    for (sent, per, a, b), (ciclo, d, n, verde, amarelo) in sorted(defs.items()):
        print(f"| {sent} | {per} | {a} | {b} | {br(ciclo, 1)} s | {br(verde, 1)} s | {br(amarelo, 1)} s | {br(d, 1)} s | {n} |")
        js["peachtreeSinais"].append({"sentido": sent, "periodo": per, "de": a, "para": b, "ciclo": ciclo,
                                      "verde": verde, "amarelo": amarelo, "defasagem": d, "ciclos": n})
    print("\n## Limites\n")
    print("- Só a rua principal; carros que entram ou saem pelas transversais no meio do par ficam de fora do par.")
    print("- A parada no 2º pode ser por fila de outro carro que vira, pedestre ou ônibus, não só pelo vermelho.")
    print("- Os arquivos de sinal de Peachtree são lidos como estão; o alinhamento com as trajetórias está em "
          "`docs/dados/ngsim-semaforo.md`.")
    with open(saida_json, "w", encoding="utf-8", newline="\n") as f:
        json.dump(js, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
