"""Peachtree St (Atlanta, 08/11/2006) por período no NGSIM: o detalhe que falta para explicar por que o
modelo de uma faixa exagera as paradas no norte. Base do Departamento de Transportes dos EUA (USDOT),
CC BY-SA 3.0, acesso em 11/12/2026.

Para cada período de gravação (12h45-13h00 e 16h00-16h15), sentido e par de semáforos seguidos:
1. a conta de `ngsim_corredor.medir_pares` separada por período (quem parou no 1º para de novo no 2º?);
2. a fila parada por faixa comum no início de cada verde do 1º semáforo (nos 150 m antes da linha);
3. o fluxo por faixa comum na linha do 1º semáforo (veíc/h);
4. quem entra entre as linhas (passa a 2ª sem ter passado a 1ª) e quem sai (passa a 1ª e some antes da 2ª);
5. verde, amarelo, ciclo e defasagem dos arquivos de sinal;
6. a folga "partida do 1º da fila - último verde antes dela", por cruzamento e período (alinhamento).

Só agregados por faixa, ciclo e período: nada de veículo nem rota individual na saída.
Reaproveita analises/ngsim_semaforo.py e analises/ngsim_corredor.py sem mudá-los.
Uso: python -I -X utf8 analises/ngsim_corredor_detalhe.py dados-brutos/ngsim-semaforo > docs/dados/ngsim-corredor-detalhe.md
Também grava docs/dados/ngsim-corredor-detalhe.json (com "passaramOsDois", a "duracao" do vídeo do período em s e
ciclo e defasagem com 2 casas, para analises/corredor_peachtree.js). Os dados baixados não vão para o Git.
"""
import bisect
import decimal
import importlib.util
import json
import os
import statistics
import sys
from collections import Counter, defaultdict

AQUI = os.path.dirname(os.path.abspath(__file__))


def _carregar(nome):
    spec = importlib.util.spec_from_file_location(nome, os.path.join(AQUI, nome + ".py"))
    mod = importlib.util.module_from_spec(spec)  # type: ignore[arg-type]
    spec.loader.exec_module(mod)  # type: ignore[union-attr]
    return mod


ng = _carregar("ngsim_semaforo")
nc = _carregar("ngsim_corredor")
br, pct, quartis = ng.br, ng.pct, ng.quartis

# Período das trajetórias -> arquivo de sinal. Deduzido dos dados por ngsim_semaforo.alinhar_sinais
# (docs/dados/ngsim-semaforo.md); main() confere de novo e para se não bater.
PERIODOS = {0: "1245-0100", 1: "0400-0415"}
NOME_PERIODO = {"1245-0100": "12h45-13h00", "0400-0415": "16h00-16h15"}
ARQ_SENTIDO = {2: "NB", 4: "SB"}
FONTE = ("Next Generation Simulation (NGSIM) Vehicle Trajectories and Supporting Data, Departamento de "
         "Transportes dos EUA (USDOT), id 8ect-6jqj, anexo Peachtree-Street-Atlanta-GA.zip "
         "(https://data.transportation.gov/Automobiles/Next-Generation-Simulation-NGSIM-Vehicle-Trajector/8ect-6jqj)")
# Faixa comum com menos de 15% dos carros do trecho não conta como faixa da via (em Peachtree, a faixa 3 do
# norte perto de 10th e 11th: 1 a 21 carros por período, quase nenhum passa a linha nela). ESCOLHA DO PROJETO.
FRACAO_MIN_FAIXA = 0.15


def _do_sentido(traj, sentido):
    """Mesmo filtro de ngsim_corredor.medir_pares: 3 s ou mais de dado, todo no sentido pedido."""
    return len(traj) >= 30 and traj[0][6] == sentido and all(r[6] == sentido for r in traj[::50])


def _sinal(sentido):
    return 1 if sentido == 2 else -1


def _faixa_ao_passar(traj, tc):
    """Última faixa válida (>= 1) até o instante tc, como em medir_pares."""
    faixa = 0
    for r in traj:
        if r[0] > tc:
            break
        if r[3] >= 1:
            faixa = r[3]
    return faixa


def faixas_usadas(cont):
    """Faixas com pelo menos FRACAO_MIN_FAIXA dos carros contados, em ordem."""
    total = sum(cont.values())
    return sorted(f for f, n in cont.items() if total and n / total >= FRACAO_MIN_FAIXA)


def p90(v):
    """Percentil 90 (método 'inclusive'); com menos de 2 valores, o próprio valor."""
    v = sorted(v)
    if not v:
        return None
    if len(v) == 1:
        return v[0]
    return statistics.quantiles(v, n=10, method="inclusive")[8]


# ---------------------------------------------------------------- funções puras

def filas_por_ciclo(carros, linha, sentido, inicios_verde):
    """Para cada início de verde k e cada faixa comum: quantos carros estavam parados (velocidade suavizada
    em 0,5 s abaixo de 0,5 m/s) nos 150 m antes da linha naquele instante. As faixas são as faixas comuns
    vistas no trecho de 150 m durante o período com pelo menos FRACAO_MIN_FAIXA dos carros vistos nele
    (uma faixa sem ninguém parado dá fila 0).
    Devolve [{"ciclo": k, "faixa": f, "fila": n}, ...], em ordem de ciclo e faixa."""
    sinal = _sinal(sentido)
    vistos = Counter()
    trajs = []
    for traj in carros.values():
        if not traj:
            continue
        vistos.update({r[3] for r in traj if r[6] == sentido and ng.grupo_faixa(r[3]) == "comum"
                       and 0 <= sinal * (linha - r[1]) <= ng.DIST_MAX})
        trajs.append((traj, [r[0] for r in traj]))
    faixas = faixas_usadas(vistos)
    out = []
    for k, g in enumerate(inicios_verde):
        cont = Counter()
        for traj, tempos in trajs:
            i = bisect.bisect_right(tempos, g + 1e-6) - 1
            if i < 0 or g - tempos[i] > 0.5:
                continue        # o carro não está no vídeo nesse instante
            r = traj[i]
            if r[6] != sentido or ng.grupo_faixa(r[3]) != "comum":
                continue
            if not 0 <= sinal * (linha - r[1]) <= ng.DIST_MAX:
                continue
            a, b = max(0, i - 2), min(len(traj), i + 3)
            if sum(x[2] for x in traj[a:b]) / (b - a) < ng.V_PARADO:
                cont[r[3]] += 1
        for f in faixas:
            out.append({"ciclo": k, "faixa": f, "fila": cont[f]})
    return out


def entradas_e_saidas(carros, y1, y2, sentido):
    """Entre a linha y1 (1º semáforo) e y2 (2º), no sentido dado:
    - passaram_os_dois: passam a 1ª e depois a 2ª;
    - entraram: passam a 2ª sem ter passado a 1ª, e aparecem entre as linhas;
    - sairam: passam a 1ª e somem antes da 2ª, entre as linhas."""
    sinal = _sinal(sentido)

    def entre(y):
        return sinal * (y - y1) > 0 and sinal * (y2 - y) > 0

    res = {"passaram_os_dois": 0, "entraram": 0, "sairam": 0}
    for traj in carros.values():
        if not _do_sentido(traj, sentido):
            continue
        t1 = ng.cruzamento_da_linha(traj, 1, y1, sinal)
        t2 = ng.cruzamento_da_linha(traj, 1, y2, sinal)
        if t1 is not None and t2 is not None and t2 > t1:
            res["passaram_os_dois"] += 1
        elif t1 is None and t2 is not None and entre(traj[0][1]):
            res["entraram"] += 1
        elif t1 is not None and t2 is None and entre(traj[-1][1]):
            res["sairam"] += 1
    return res


def contagem_por_faixa(carros, y, sentido):
    """Quantos carros cruzam a linha y em cada faixa comum (faixa ao passar a linha)."""
    sinal = _sinal(sentido)
    cont = Counter()
    for traj in carros.values():
        if not _do_sentido(traj, sentido):
            continue
        tc = ng.cruzamento_da_linha(traj, 1, y, sinal)
        if tc is None:
            continue
        f = _faixa_ao_passar(traj, tc)
        if ng.grupo_faixa(f) == "comum":
            cont[f] += 1
    return cont


def fluxo_por_faixa(carros, y, sentido, duracao_s):
    """Veíc/h por faixa comum que cruzam a linha y: total de carros nas faixas comuns / número de faixas
    usadas (com pelo menos FRACAO_MIN_FAIXA dos carros) / duração."""
    cont = contagem_por_faixa(carros, y, sentido)
    faixas = faixas_usadas(cont)
    if not faixas or duracao_s <= 0:
        return 0.0
    return sum(cont.values()) / len(faixas) * 3600.0 / duracao_s


def pares_por_periodo(res_por_periodo):
    """A mesma conta da tabela de ngsim_corredor.py (só faixa comum na 1ª linha), separada por período.
    res_por_periodo = {período: saída de ngsim_corredor.medir_pares só com os carros daquele período}."""
    out = []
    for per, res in res_por_periodo.items():
        for (sent, c1, c2, dist), v in sorted(res.items()):
            v = [x for x in v if x[3]]
            p1 = [x for x in v if x[0]]
            n1 = [x for x in v if not x[0]]
            out.append({
                "periodo": per, "sentido": ng.NOME_SENTIDO[sent], "de": c1, "para": c2, "distancia": round(dist, 1),
                "carros": len(v), "pararamNo1": len(p1), "paramDeNovo": sum(1 for x in p1 if x[1]),
                "semPararNo1": len(n1), "paramNo2SemParar1": sum(1 for x in n1 if x[1]),
                "tempoMediana": round(statistics.median([x[2] for x in v]), 2) if v else None,
            })
    return out


def folga_por_cruzamento(filas, sinais):
    """Folga = partida do 1º da fila - último início de verde antes dela (só faixa comum; folgas de 200 s ou
    mais ficam de fora, como em ngsim_semaforo.alinhar_sinais). filas = saída de ngsim_semaforo.montar_filas;
    sinais = {(rua, "NB"/"SB", arquivo do período): [inícios de verde, em s]}.
    Devolve {(rua, sentido, período): {"mediana", "q1", "q3", "n"}}."""
    grupos = defaultdict(list)
    for f in filas:
        e = f[0]
        if ng.grupo_faixa(e["faixa"]) != "comum" or e["cz"] not in ng.RUA_PEACHTREE:
            continue
        per = PERIODOS.get(e["carro"][0])
        if per is None:
            continue
        rua = ng.RUA_PEACHTREE[e["cz"]]
        antes = [g for g in sinais.get((rua, ARQ_SENTIDO[e["sentido"]], per), []) if g <= e["t_parte"]]
        if antes and e["t_parte"] - max(antes) < 200:
            grupos[(rua, ng.NOME_SENTIDO[e["sentido"]], per)].append(e["t_parte"] - max(antes))
    out = {}
    for k in sorted(grupos):
        md, q1, q3 = quartis(grupos[k])
        out[k] = {"mediana": md, "q1": q1, "q3": q3, "n": len(grupos[k])}
    return out


# ---------------------------------------------------------------- leitura dos arquivos de sinal

def verde_e_amarelo(tempos, chave):
    """Mediana do verde em frente e do amarelo de um arquivo de sinal (s)."""
    t = tempos.get(chave, [])
    verdes = [y - g for g, y, r in t if y > g]
    amarelos = [r - y for g, y, r in t if r > y]
    return (statistics.median(verdes) if verdes else None, statistics.median(amarelos) if amarelos else None)


def _r(x, casas=2):
    return None if x is None else round(x, casas)


def br_folga(x):
    """Folga com 1 casa, arredondada do valor de 2 casas que vai ao JSON, com a metade para cima. É a mesma regra de
    analises/corredor_peachtree.js, que lê o JSON: os dois arquivos gerados mostram o mesmo número."""
    if x is None:
        return "—"
    d = decimal.Decimal(repr(_r(x))).quantize(decimal.Decimal("0.1"), rounding=decimal.ROUND_HALF_UP)
    return br(float(d), 1)


def tempos_do_par(v1, am1, v2, am2, d, casas_ciclo=2):
    """Tempos de um par para o JSON: verde e amarelo com 1 casa; ciclo e defasagem (d = (ciclo, defasagem) ou None)
    com `casas_ciclo` casas. O JSON leva 2 (analises/corredor_peachtree.js monta os semáforos com elas e precisa da
    mesma defasagem de ngsim-corredor.json); a tabela do .md continua com 1, arredondada do valor cheio."""
    return {"verde1": _r(v1, 1), "verde2": _r(v2, 1), "amarelo1": _r(am1, 1), "amarelo2": _r(am2, 1),
            "ciclo": _r(d[0], casas_ciclo) if d else None, "defasagem": _r(d[1], casas_ciclo) if d else None}


# ---------------------------------------------------------------- relatório

def main():
    pasta = sys.argv[1] if len(sys.argv) > 1 else "dados-brutos/ngsim-semaforo"
    dados_dir = os.path.join(AQUI, "..", "docs", "dados")
    saida_json = os.path.join(dados_dir, "ngsim-corredor-detalhe.json")
    sys.stdout.reconfigure(encoding="utf-8")

    carros, n_linhas, nper = ng.ler_peachtree(pasta)
    if nper != len(PERIODOS):
        raise SystemExit(f"Esperava {len(PERIODOS)} períodos em Peachtree; achei {nper}.")
    linhas = ng.linhas_de_parada(carros, {1, 2, 3, 4, 5})
    semaforos = ng.SEMAFORO["peachtree"]
    por_per = {p: {k: v for k, v in carros.items() if k[0] == p} for p in PERIODOS}
    janela = {}
    for p, cs in por_per.items():
        ts = [t for traj in cs.values() for t in (traj[0][0], traj[-1][0])]
        janela[p] = (min(ts), max(ts))

    # 1. pares por período; a soma tem de bater com docs/dados/ngsim-corredor.json
    pares = pares_por_periodo({PERIODOS[p]: nc.medir_pares(cs, linhas, semaforos) for p, cs in por_per.items()})
    with open(os.path.join(dados_dir, "ngsim-corredor.json"), encoding="utf-8") as f:
        antigos = json.load(f)["locais"]["peachtree"]["pares"]
    mostrar = []
    for a in antigos:
        do_par = [p for p in pares if p["sentido"] == a["sentido"] and p["de"] == a["de"] and p["para"] == a["para"]]
        for campo in ("carros", "pararamNo1", "paramDeNovo", "semPararNo1", "paramNo2SemParar1"):
            if sum(p[campo] for p in do_par) != a[campo]:
                raise SystemExit(f"A soma dos períodos não bate com ngsim-corredor.json: {a['sentido']} "
                                 f"{a['de']}->{a['para']}, {campo}")
        mostrar.append((a, do_par))

    # 2. alinhamento do sinal (o mesmo teste de ngsim_semaforo.py) e folga por cruzamento
    sinais_q = ng.ler_sinais_peachtree(pasta)
    eps = ng.episodios(carros, linhas, semaforos)
    filas, _, _ = ng.montar_filas(eps)
    mapa, _, _ = ng.alinhar_sinais(filas, sinais_q)
    if mapa != {p: (arq, 1.0) for p, arq in PERIODOS.items()}:
        raise SystemExit(f"O alinhamento do sinal mudou: {mapa}")
    sinais = {k: [g / 10.0 for g in v] for k, v in sinais_q.items()}
    folgas = folga_por_cruzamento(filas, sinais)
    tempos = nc.ler_tempos_peachtree(pasta)
    defs = nc.defasagens_peachtree(tempos)

    # 3. por período e par: fila, fluxo, entradas, saídas e tempos
    rua = ng.RUA_PEACHTREE
    cod = {v: k for k, v in ng.NOME_SENTIDO.items()}
    linhas_json = []
    tempos_md = []  # os mesmos tempos com 1 casa no ciclo e na defasagem, para a tabela do .md
    filas_md, fluxo_md = [], []
    for a, do_par in mostrar:
        for p in sorted(do_par, key=lambda x: list(PERIODOS.values()).index(x["periodo"])):
            per_idx = [k for k, v in PERIODOS.items() if v == p["periodo"]][0]
            cs, s = por_per[per_idx], cod[p["sentido"]]
            arq = ARQ_SENTIDO[s]
            y1, y2 = linhas[(p["de"], s)], linhas[(p["para"], s)]
            t0, t1 = janela[per_idx]
            verdes = [g for g in sinais.get((rua[p["de"]], arq, p["periodo"]), []) if t0 <= g <= t1]
            fc = filas_por_ciclo(cs, y1, s, verdes)
            valores = [x["fila"] for x in fc]
            md_fila = statistics.median(valores) if valores else None
            cont = contagem_por_faixa(cs, y1, s)
            fluxo = fluxo_por_faixa(cs, y1, s, t1 - t0)
            es = entradas_e_saidas(cs, y1, y2, s)
            v1, am1 = verde_e_amarelo(tempos, (rua[p["de"]], arq, p["periodo"]))
            v2, am2 = verde_e_amarelo(tempos, (rua[p["para"]], arq, p["periodo"]))
            d = defs.get((arq, p["periodo"], rua[p["de"]], rua[p["para"]]))
            linhas_json.append({
                "periodo": p["periodo"], "sentido": p["sentido"], "de": rua[p["de"]], "para": rua[p["para"]],
                "distancia": p["distancia"], "carros": p["carros"], "pararamNo1": p["pararamNo1"],
                "paramDeNovo": p["paramDeNovo"],
                "fila": {"mediana": md_fila, "p90": p90(valores), "n": len(valores)},
                "fluxoPorFaixa": round(fluxo, 1), "entraram": es["entraram"], "sairam": es["sairam"],
                "passaramOsDois": es["passaram_os_dois"], "duracao": round(t1 - t0, 1),
                "tempos": tempos_do_par(v1, am1, v2, am2, d),
            })
            tempos_md.append(tempos_do_par(v1, am1, v2, am2, d, casas_ciclo=1))
            por_faixa = defaultdict(list)
            for x in fc:
                por_faixa[x["faixa"]].append(x["fila"])
            filas_md.append((p, por_faixa, len(verdes)))
            fluxo_md.append((p, cont, fluxo, es, t1 - t0))

    # quanto do trecho de 150 m antes de cada 1ª linha o vídeo cobre
    borda = {}
    for traj in carros.values():
        for r in (traj[0], traj[-1]):
            sent = r[6]
            borda[sent] = r[1] if sent not in borda else (min(borda[sent], r[1]) if sent == 2 else max(borda[sent], r[1]))
    visivel = {}
    for a, _ in mostrar:
        s_ = cod[a["sentido"]]
        visivel[(a["de"], s_)] = _sinal(s_) * (linhas[(a["de"], s_)] - borda[s_])

    # ---------------------------------------------------------------- texto
    print("# Peachtree por período no NGSIM: fila por faixa, entradas pelas transversais e folga do sinal\n")
    print("**RUA REAL.** Gerado por `analises/ngsim_corredor_detalhe.py`. Não edite à mão. Fonte: NGSIM "
          "(\"Next Generation Simulation Vehicle Trajectories and Supporting Data\"), Departamento de Transportes "
          "dos EUA (USDOT), id 8ect-6jqj, anexo `Peachtree-Street-Atlanta-GA.zip`. Licença: CC BY-SA 3.0 "
          "(citar a fonte). Acesso em 11/12/2026. Regras de leitura e de parada: as de `docs/dados/ngsim-semaforo.md` "
          "e `docs/dados/ngsim-corredor.md`.\n")
    print("Para que serve: separar por período e por faixa o que `docs/dados/ngsim-corredor.md` mostra somado, "
          "para comparar com o modelo do corredor. Só agregados por faixa, ciclo e período: nenhum carro, placa "
          "ou rota individual.\n")
    print(f"- Peachtree St, Atlanta, 08/11/2006: {br(n_linhas, 0)} linhas lidas, {nper} períodos de gravação "
          "(12h45-13h00 e 16h00-16h15).")
    for p in PERIODOS:
        print(f"- Período {NOME_PERIODO[PERIODOS[p]]}: {br(janela[p][1] - janela[p][0], 0)} s de vídeo com carros "
              f"na rua principal (arquivo de sinal `{PERIODOS[p]}`).")
    print("- Período das trajetórias e arquivo de sinal casados pelo mesmo teste de `docs/dados/ngsim-semaforo.md` "
          "(quadro de 0,1 s, sem deslocamento). O script para se o teste der outro arranjo. O casamento foi "
          "deduzido dos dados (**INFERÊNCIA**), não está escrito na documentação.\n")

    print("## Quem parou no 1º para de novo no 2º, por período\n")
    print("Mesma conta de `docs/dados/ngsim-corredor.md` (só faixa comum na 1ª linha), separada por período. "
          "A linha \"soma\" de cada par é a de `ngsim-corredor.md`; o script confere e para se não bater.\n")
    print("| Sentido | Par | Período | Carros | Pararam no 1º | Desses, param de novo no 2º | "
          "Sem parar no 1º, param no 2º | Tempo entre as linhas (mediana) |")
    print("|---|---|---|---:|---:|---:|---:|---:|")
    for a, do_par in mostrar:
        par = f"{rua[a['de']]} para {rua[a['para']]}"
        for p in do_par:
            print(f"| {p['sentido']} | {par} | {NOME_PERIODO[p['periodo']]} | {p['carros']} | {p['pararamNo1']} | "
                  f"{pct(p['paramDeNovo'] / p['pararamNo1']) if p['pararamNo1'] else '—'} ({p['paramDeNovo']} de "
                  f"{p['pararamNo1']}) | {pct(p['paramNo2SemParar1'] / p['semPararNo1']) if p['semPararNo1'] else '—'} "
                  f"({p['paramNo2SemParar1']} de {p['semPararNo1']}) | "
                  f"{br(p['tempoMediana'], 1) if p['tempoMediana'] is not None else '—'} s |")
        print(f"| {a['sentido']} | {par} | **soma** | {a['carros']} | {a['pararamNo1']} | "
              f"{pct(a['paramDeNovo'] / a['pararamNo1']) if a['pararamNo1'] else '—'} ({a['paramDeNovo']} de "
              f"{a['pararamNo1']}) | {pct(a['paramNo2SemParar1'] / a['semPararNo1']) if a['semPararNo1'] else '—'} "
              f"({a['paramNo2SemParar1']} de {a['semPararNo1']}) | — |")

    print("\n## Fila parada por faixa no início do verde do 1º semáforo\n")
    print("Carros parados (abaixo de 0,5 m/s, velocidade suavizada em 0,5 s) nos 150 m antes da linha, no instante "
          "em que o arquivo de sinal abre o verde em frente. Uma linha por faixa comum; cada ciclo é um valor. "
          "Só os verdes dentro do vídeo do período. Faixa com menos de 15% dos carros vistos no trecho fica de "
          "fora (**ESCOLHA DO PROJETO**; em Peachtree, a faixa 3 do norte perto de 10th e 11th, onde quase "
          "ninguém passa a linha).\n")
    print("| Sentido | Semáforo | Período | Faixa | Ciclos | Fila mediana | Percentil 90 | Maior |")
    print("|---|---|---|---:|---:|---:|---:|---:|")
    for p, por_faixa, nverdes in filas_md:
        for f in sorted(por_faixa):
            v = por_faixa[f]
            print(f"| {p['sentido']} | {rua[p['de']]} | {NOME_PERIODO[p['periodo']]} | {f} | {len(v)} | "
                  f"{br(statistics.median(v), 1)} | {br(p90(v), 1)} | {max(v)} |")
        if not por_faixa:
            print(f"| {p['sentido']} | {rua[p['de']]} | {NOME_PERIODO[p['periodo']]} | — | {nverdes} | — | — | — |")

    print("\n## Fluxo, entradas e saídas entre as linhas\n")
    print("- **Fluxo por faixa**: carros que cruzam a linha do 1º semáforo numa faixa comum, divididos pelo número "
          "de faixas comuns usadas (com 15% ou mais desses carros; **ESCOLHA DO PROJETO**) e pela duração do "
          "vídeo do período.")
    print("- **Entraram**: passam a linha do 2º sem ter passado a do 1º e aparecem entre as duas (vêm de uma "
          "transversal, de uma garagem ou viram para a rua principal dentro do 1º cruzamento).")
    print("- **Saíram**: passam a linha do 1º e somem antes da do 2º (viram no 1º cruzamento, entram numa "
          "transversal ou garagem no meio da quadra).")
    print("- Entradas e saídas contam todas as faixas (inclusive as baias); o filtro de faixa comum vale só para a "
          "tabela de cima.\n")
    print("| Sentido | Par | Período | Carros na 1ª linha, por faixa | Fluxo por faixa | Passaram as duas | "
          "Entraram | Saíram |")
    print("|---|---|---|---|---:|---:|---:|---:|")
    for p, cont, fluxo, es, dur in fluxo_md:
        faixas = ", ".join(f"faixa {f}: {n}" for f, n in sorted(cont.items())) or "—"
        print(f"| {p['sentido']} | {rua[p['de']]} para {rua[p['para']]} | {NOME_PERIODO[p['periodo']]} | {faixas} | "
              f"{br(fluxo, 0)} veíc/h | {es['passaram_os_dois']} | {es['entraram']} | {es['sairam']} |")

    print("\n## Tempos do sinal por período (arquivos de sinal)\n")
    print("Medianas, em s (quadros de 0,1 s). Verde e amarelo em frente; ciclo do 1º semáforo; defasagem = quanto "
          "o verde do 2º abre depois do verde do 1º.\n")
    print("| Sentido | Par | Período | Verde no 1º | Amarelo no 1º | Verde no 2º | Amarelo no 2º | Ciclo | Defasagem |")
    print("|---|---|---|---:|---:|---:|---:|---:|---:|")

    def s1(x):
        return "—" if x is None else f"{br(x, 1)} s"
    for x, t in zip(linhas_json, tempos_md):
        print(f"| {x['sentido']} | {x['de']} para {x['para']} | {NOME_PERIODO[x['periodo']]} | {s1(t['verde1'])} | "
              f"{s1(t['amarelo1'])} | {s1(t['verde2'])} | {s1(t['amarelo2'])} | {s1(t['ciclo'])} | {s1(t['defasagem'])} |")

    print("\n## Folga do sinal por cruzamento\n")
    print("Folga = partida do 1º carro da fila (faixa comum) - último início de verde antes dela, no arquivo do "
          "período. Uma folga curta e estável (de 1 a 4 s) indica que o arquivo de sinal daquele cruzamento se "
          "alinha com as partidas; folga longa ou espalhada indica problema no arquivo ou fila que parou já no "
          "verde. Leitura: **INFERÊNCIA**.\n")
    print("| Cruzamento | Sentido | Período | Filas | Folga mediana (Q1 a Q3) |")
    print("|---|---|---|---:|---|")
    for (cz, sent, per), f in folgas.items():
        print(f"| {cz} | {sent} | {NOME_PERIODO[per]} | {f['n']} | {br_folga(f['mediana'])} s "
              f"({br_folga(f['q1'])} a {br_folga(f['q3'])} s) |")

    print("\n## Limites\n")
    print("- 30 minutos de vídeo num só dia (dois períodos de 15 min). Cada período tem poucos ciclos; a fila e o "
          "fluxo por período são amostras pequenas.")
    print("- A linha de parada é a borda da zona do cruzamento no NGSIM (aproximação), como em `ngsim-corredor.md`.")
    print("- \"Saíram\" inclui quem vira no 1º cruzamento (passa a borda da zona e some dentro dela); \"entraram\" "
          "inclui quem entra na rua principal dentro do 1º cruzamento. Um carro cujo rastro se perde no vídeo "
          "(buraco nos dados) também pode aparecer como entrada ou saída.")
    print("- A fila conta só quem está parado no instante do verde e dentro do vídeo; carros que chegam depois "
          "do verde e param atrás da fila não entram.")
    for (cz, sent), vis in sorted(visivel.items()):
        if vis < ng.DIST_MAX:
            print(f"- No sentido {ng.NOME_SENTIDO[sent]}, o vídeo começa só {br(vis, 0)} m antes da linha de "
                  f"{rua[cz]}: a fila ali é vista só até essa distância e pode estar cortada.")
    print("- O casamento dos arquivos de sinal com as trajetórias foi deduzido dos dados (**INFERÊNCIA**).")
    print("- A parada no 2º semáforo pode ser por fila de quem vira, pedestre ou ônibus, não só pelo vermelho.")

    js = {"fonte": FONTE, "licenca": "CC BY-SA 3.0", "acesso": "2026-12-11",
          "porPeriodo": linhas_json,
          "folgas": [{"cruzamento": cz, "sentido": sent, "periodo": per, "mediana": _r(f["mediana"]),
                      "q1": _r(f["q1"]), "q3": _r(f["q3"]), "n": f["n"]}
                     for (cz, sent, per), f in folgas.items()]}
    with open(saida_json, "w", encoding="utf-8", newline="\n") as f:
        json.dump(js, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
