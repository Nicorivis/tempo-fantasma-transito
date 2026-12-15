"""Trocas de faixa medidas em trajetórias reais: NGSIM, Lankershim Boulevard (Los Angeles, 16/06/2005,
3 a 4 faixas comuns por sentido) e Peachtree Street (Atlanta, 08/11/2006, 2 faixas comuns por sentido).
Base do Departamento de Transportes dos EUA (USDOT), NGSIM Vehicle Trajectories and Supporting Data,
data.transportation.gov, conjunto 8ect-6jqj, licença CC BY-SA 3.0 (citar a fonte). Dados baixados em
11/12/2026 (os mesmos de analises/ngsim_semaforo.py). Análise escrita em 14/12/2026 a partir dos
scripts descartáveis citados na nota 24 (research_notes/.../24-avenida-duas-faixas.md).

Os dados são RUA REAL (carros filmados). As contas e os filtros são nossos: os números que saem daqui
são ESTIMATIVA de cálculo próprio, não contagem oficial do NGSIM.

Regras (iguais às da nota 24):
1. Só a rua principal (sentidos norte e sul), só entre cruzamentos (Int_ID = 0, Section_ID > 0).
   Um trecho é uma sequência de quadros da mesma seção, sentido e cruzamento, com buracos de no máximo
   3 quadros; trechos com menos de 5 quadros ficam de fora.
2. Faixa comum = Lane_ID de 1 a 9. Baias (11 a 19, 101, 31 em diante) e a faixa 0 não entram na taxa;
   entrar ou sair de baia é contado à parte.
3. Na sequência de faixas do trecho, some a faixa 0 e some toda corrida de faixa com menos de 10 quadros
   (1 s: tremor do vídeo); corridas seguidas na mesma faixa viram uma só.
4. Cada mudança entre duas corridas de faixa comum é candidata. Ela vale como troca se o carro andou
   2,0 m ou mais de lado, no sentido da faixa nova, entre 5 s antes e 5 s depois da mudança (limitado
   às duas corridas). O lado é medido em relação ao centro da faixa antiga: mediana da posição lateral
   dos carros naquela faixa, seção e casa de 5 m; se faltar, usa o centro da faixa nova mais 3,2 m.
   Posição lateral suavizada em 1,1 s (média móvel de 11 quadros).
5. Taxa = trocas / veículo-km andados em faixa comum entre cruzamentos.
6. "Troca em 450 m" = parcela dos carros com 0,3 km ou mais medidos (média perto de 0,44 km) que fazem
   ao menos uma troca.
7. Fila 4 s antes (40 quadros, sem sair da corrida antiga): carros abaixo de 5 km/h à frente, na mesma
   seção, em cada faixa. "Fila menor" conta só trocas com carro lento em alguma das duas faixas; os
   empates ficam no total (com empates) e também é dada a conta sem eles.
8. Fila à frente = carro abaixo de 5 km/h até 100 m à frente, na faixa antiga, 4 s antes.
9. Brechas no instante da mudança: frente = traseira do líder na faixa nova menos a frente de quem troca;
   atrás = traseira de quem troca menos a frente do seguidor na faixa nova. Só carros da mesma seção.
10. Duração sobre a linha: do último quadro com o carro 1,0 m (meia largura de um carro de 2,0 m) antes
    da posição no instante da mudança ao primeiro 1,0 m depois. Duração de 10% a 90% do deslocamento:
    só trocas com 5 s ou mais em cada faixa.
11. Fim da seção = percentil 99,8 da posição dos carros na seção (aproxima a linha de parada).
    "Reaparece depois do cruzamento" = a trajetória termina mais de 45 m além do fim da seção.
12. Sensibilidade: deslocamento de 1,5, 2,0 e 2,5 m com corrida mínima de 1 s, e 2,0 m com 2 s.

Arquivos esperados dentro de <pasta> (o mesmo layout de analises/ngsim_semaforo.py):
- lankershim/parte_*.csv: partes da API Socrata do conjunto 8ect-6jqj ($where=location='lankershim');
- apoio_peachtree/Peachtree-Street-Atlanta-GA.zip: anexo do conjunto (o script lê o CSV direto do zip).

Uso: python -I analises/trocas_de_faixa_ngsim.py <pasta> > docs/dados/ngsim-trocas.md
Também grava docs/dados/ngsim-trocas.json (números que o simulador da avenida compara).
Os dados baixados não vão para o Git. Só biblioteca padrão; a saída é a mesma a cada execução.
"""
import csv
import glob
import io
import json
import math
import os
import statistics
import sys
import zipfile
from collections import Counter, defaultdict

AQUI = os.path.dirname(os.path.abspath(__file__))

PE = 0.3048              # pé em metros
VFILA = 5 / 3.6          # m/s: abaixo disso o carro conta como fila
DLAT = 2.0               # m: deslocamento lateral mínimo para valer como troca
MIN_QUADROS = 10         # quadros (1 s): corrida de faixa mínima
FILTROS = [(1.5, 10), (2.0, 10), (2.5, 10), (2.0, 20)]
JANELA = 50              # quadros (5 s) antes e depois da mudança
ANTES = 40               # quadros (4 s): instante em que as filas são olhadas
FILA_PERTO = 100.0       # m
FAIXA_LARGURA = 3.2      # m: só quando falta o centro da faixa antiga
MEIA_LARGURA = 1.0       # m: meia largura de um carro de 2,0 m
CASA = 5.0               # m: casas para o centro de faixa
FIM_PERCENTIL = 0.998
MARGEM_SEGUE = 45.0      # m
KM_450 = 0.3             # km medidos para a conta de "troca em 450 m"
# IDM do simulador (simulador/nucleo.js) para o teste de b_safe = 4 m/s²
IDM = dict(v0=13.9, T=1.25, a=2.0, b=2.0, s0=1.5)
B_SAFE = 4.0

# Campos de cada linha de trajetória
Q, Y, LAT, V, FX, CZ, SEC, SEN, COMP = range(9)
NOME_SENTIDO = {2: "norte", 4: "sul"}
NOMES = {"peachtree": "Peachtree St (Atlanta, 2006)", "lankershim": "Lankershim Blvd (Los Angeles, 2005)"}


def faixa_comum(f):
    return 1 <= f <= 9


# ---------------------------------------------------------------- números

def br(x, casas=1):
    """Número no jeito brasileiro: vírgula decimal, ponto de milhar."""
    if x is None:
        return "—"
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def pc(a, b, casas=1):
    return f"{br(100 * a / b, casas)}% ({a} de {b})" if b else "—"


def quantis(v):
    """Média e percentis 5, 15, 25, 50, 75, 85 e 95 (método 'inclusive'). Menos de 4 valores: só n."""
    v = sorted(x for x in v if x is not None)
    if len(v) < 4:
        return {"n": len(v)}
    a = statistics.quantiles(v, n=20, method="inclusive")
    return {"n": len(v), "media": statistics.mean(v), "p5": a[0], "p15": a[2], "p25": a[4],
            "mediana": a[9], "p75": a[14], "p85": a[16], "p95": a[18]}


def txt_q(d, casas=1, un=""):
    if "mediana" not in d:
        return f"n = {d['n']}"
    return (f"mediana {br(d['mediana'], casas)}{un} (p25 {br(d['p25'], casas)}; p75 {br(d['p75'], casas)}; "
            f"p5 {br(d['p5'], casas)}; p95 {br(d['p95'], casas)}; n = {d['n']})")


def arred(d, casas=3):
    return {k: (round(x, casas) if isinstance(x, float) else x) for k, x in d.items()}


# ---------------------------------------------------------------- leitura

def _guardar(l, periodo, carros):
    """Guarda uma linha da rua principal, em metros. y cresce no sentido da viagem."""
    d = int(l["direction"])
    if d not in (2, 4):
        return
    sinal = 1 if d == 2 else -1
    carros[(periodo, int(l["vehicle_id"]))].append((
        int(l["frame_id"]), sinal * float(l["local_y"]) * PE, abs(float(l["local_x"])) * PE,
        float(l["v_vel"]) * PE, int(l["lane_id"]), int(l["int_id"]), int(l["section_id"]), d,
        float(l["v_length"]) * PE))


def ler_lankershim(pasta):
    """Partes CSV da API. Dois períodos seguidos que recomeçam a numeração de veículos e quadros; o
    período sai do relógio (Global_Time/1000 - Frame_ID/10 é constante em cada gravação)."""
    carros = defaultdict(list)
    vistos = set()
    for arq in sorted(glob.glob(os.path.join(pasta, "lankershim", "parte_*.csv"))):
        with open(arq, encoding="utf-8", newline="") as f:
            for l in csv.DictReader(f):
                l = {k.lower(): v for k, v in l.items()}
                periodo = round(int(l["global_time"]) / 1000 - int(l["frame_id"]) / 10)
                chave = (periodo, l["vehicle_id"], l["frame_id"])
                if chave in vistos:
                    continue
                vistos.add(chave)
                _guardar(l, periodo, carros)
    for v in carros.values():
        v.sort()
    return dict(carros)


def ler_peachtree(pasta):
    """CSV completo dentro do zip de apoio. Os dois períodos estão um depois do outro e recomeçam a
    numeração; o período muda quando o Vehicle_ID cai de repente."""
    zp = os.path.join(pasta, "apoio_peachtree", "Peachtree-Street-Atlanta-GA.zip")
    carros = defaultdict(list)
    vistos = set()
    periodo, anterior = 0, None
    with zipfile.ZipFile(zp) as z:
        with z.open("NGSIM_Peachtree_Vehicle_Trajectories.csv") as bruto:
            for l in csv.DictReader(io.TextIOWrapper(bruto, encoding="utf-8", newline="")):
                l = {k.lower(): v for k, v in l.items()}
                vid = int(l["vehicle_id"])
                if anterior is not None and vid < anterior - 500:
                    periodo += 1
                anterior = vid
                chave = (periodo, vid, l["frame_id"])
                if chave in vistos:
                    continue
                vistos.add(chave)
                _guardar(l, periodo, carros)
    for v in carros.values():
        v.sort()
    return dict(carros)


# ---------------------------------------------------------------- funções puras

def suave(x, m):
    """Média móvel centrada de 2m+1 valores, encurtada nas pontas."""
    n = len(x)
    ac = [0.0]
    for u in x:
        ac.append(ac[-1] + u)
    return [(ac[min(n, i + m + 1)] - ac[max(0, i - m)]) / (min(n, i + m + 1) - max(0, i - m)) for i in range(n)]


def trechos(traj):
    """Quebra a trajetória em trechos contínuos (mesma seção, cruzamento e sentido; buraco <= 3 quadros)."""
    out = []
    i, n = 0, len(traj)
    while i < n:
        j = i
        while (j + 1 < n and traj[j + 1][SEC] == traj[i][SEC] and traj[j + 1][CZ] == traj[i][CZ]
               and traj[j + 1][SEN] == traj[i][SEN] and traj[j + 1][Q] - traj[j][Q] <= 3):
            j += 1
        out.append(traj[i:j + 1])
        i = j + 1
    return out


def trecho_valido(tr):
    return tr[0][CZ] == 0 and tr[0][SEC] != 0 and len(tr) >= 5


def corridas_de_faixa(faixas, min_quadros=MIN_QUADROS):
    """Corridas [faixa, início, fim] (índices inclusivos). Some a faixa 0 e as corridas curtas; junta
    corridas seguidas na mesma faixa."""
    cor = []
    for m, f in enumerate(faixas):
        if cor and cor[-1][0] == f:
            cor[-1][2] = m
        else:
            cor.append([f, m, m])
    cor = [c for c in cor if c[0] != 0 and c[2] - c[1] + 1 >= min_quadros]
    out = []
    for c in cor:
        if out and out[-1][0] == c[0]:
            out[-1][2] = c[2]
        else:
            out.append(c[:])
    return out


def comparar_filas(fila_antiga, fila_nova):
    """Para onde foi quem trocou: 'menor', 'igual' ou 'maior' fila na faixa nova. None se não havia
    carro lento em nenhuma das duas (a troca não entra na conta da fila)."""
    if not fila_antiga and not fila_nova:
        return None
    if fila_nova < fila_antiga:
        return "menor"
    return "igual" if fila_nova == fila_antiga else "maior"


def duracoes(y, c0, folga_antes, folga_depois):
    """y = deslocamento lateral (no sentido da troca) de m-50 a m+50; c0 = índice da mudança de faixa.
    Devolve (sobre a linha, 10% a 90%) em segundos, ou None."""
    ini = next((z for z in range(c0, -1, -1) if y[z] < y[c0] - MEIA_LARGURA), None)
    fim = next((z for z in range(c0, len(y)) if y[z] > y[c0] + MEIA_LARGURA), None)
    linha = (fim - ini) / 10 if ini is not None and fim is not None else None
    lo, hi = min(y[:c0 + 1]), max(y[c0:])
    a10, a90 = lo + 0.1 * (hi - lo), lo + 0.9 * (hi - lo)
    ini = next((z for z in range(c0, -1, -1) if y[z] <= a10), None)
    fim = next((z for z in range(c0, len(y)) if y[z] >= a90), None)
    dez = None
    if ini is not None and fim is not None and folga_antes >= JANELA and folga_depois >= JANELA:
        dez = (fim - ini) / 10
    return linha, dez


def mudancas_do_trecho(tr, centro, dlat=DLAT, min_quadros=MIN_QUADROS):
    """Classifica cada mudança de faixa do trecho. centro(faixa, y) dá o centro lateral da faixa ou None.
    Devolve dicionários com tipo 'troca', 'baia', 'sem centro' ou 'sem deslocamento'."""
    vs = suave([r[V] for r in tr], 2)
    xs = suave([r[LAT] for r in tr], 5)
    lim = corridas_de_faixa([r[FX] for r in tr], min_quadros)
    out = []
    for A, B in zip(lim, lim[1:]):
        fa, fb, m = A[0], B[0], B[1]
        if not faixa_comum(fa) or not faixa_comum(fb):
            if faixa_comum(fa) or faixa_comum(fb):
                out.append({"tipo": "baia", "m": m, "fa": fa, "fb": fb})
            continue
        sinal = 1 if fb > fa else -1
        m1, m2 = max(A[1], m - JANELA), min(B[2], m + JANELA)

        def rel(z):
            c = centro(fa, tr[z][Y])
            if c is not None:
                return xs[z] - c
            c = centro(fb, tr[z][Y])
            return None if c is None else xs[z] - c + sinal * FAIXA_LARGURA

        e = {"m": m, "fa": fa, "fb": fb, "lado": sinal, "pula": abs(fa - fb) != 1,
             "ini_antiga": A[1], "fim_nova": B[2]}
        r1, r2 = rel(m1), rel(m2)
        if r1 is None or r2 is None:
            e["tipo"] = "sem centro"
            out.append(e)
            continue
        e["desloc"] = sinal * (r2 - r1)
        if e["desloc"] < dlat:
            e["tipo"] = "sem deslocamento"
            out.append(e)
            continue
        e["tipo"] = "troca"
        e["v"] = vs[m]
        e["v4"] = vs[max(A[1], m - ANTES)]
        rr = [rel(z) for z in range(m1, m2 + 1)]
        e["dur"] = e["dur2"] = e["vmin"] = None
        if None not in rr:
            e["dur"], e["dur2"] = duracoes([sinal * u for u in rr], m - m1, m - A[1], B[2] - m)
            e["vmin"] = min(vs[m1:m2 + 1])
        out.append(e)
    return out


def contar_filas(vizinhos, y, faixa):
    """vizinhos: (y, faixa, comp, v) dos outros carros da mesma seção. Devolve (lentos à frente na
    faixa, carros à frente na faixa, há lento até 100 m)."""
    frente = [o for o in vizinhos if o[1] == faixa and o[0] > y]
    lentos = [o for o in frente if o[3] < VFILA]
    return len(lentos), len(frente), any(o[0] - y <= FILA_PERTO for o in lentos)


def idm(v, gap, dv, v0=IDM["v0"], T=IDM["T"], a=IDM["a"], b=IDM["b"], s0=IDM["s0"]):
    v0 = max(v0, 1.1 * v)
    gap = max(gap, 0.1)
    ss = s0 + max(0, v * T + v * dv / (2 * math.sqrt(a * b)))
    return a * (1 - (v / v0) ** 4 - (ss / gap) ** 2)


# ---------------------------------------------------------------- medida

def geometria(carros):
    """Centro lateral por (sentido, seção, faixa, casa de 5 m) e fim de cada (sentido, seção)."""
    tmp, fins = defaultdict(list), defaultdict(list)
    for t in carros.values():
        for r in t[::5]:
            if r[CZ] == 0:
                tmp[(r[SEN], r[SEC], r[FX], int(r[Y] // CASA))].append(r[LAT])
                fins[(r[SEN], r[SEC])].append(r[Y])
    cen = {k: statistics.median(v) for k, v in tmp.items() if len(v) >= 10}
    fim = {k: sorted(v)[int(FIM_PERCENTIL * len(v)) - 1] for k, v in fins.items()}
    return cen, fim


def montar_quadros(carros):
    """(período, quadro, sentido) -> [(y, faixa, comp, v, veículo, cruzamento, seção)]."""
    quadro = defaultdict(list)
    for (p, vid), t in carros.items():
        for r in t:
            quadro[(p, r[Q], r[SEN])].append((r[Y], r[FX], r[COMP], r[V], vid, r[CZ], r[SEC]))
    return quadro


def exposicao(carros, quadro):
    """Uma amostra por segundo em faixa comum: há carro lento até 100 m à frente na mesma faixa?
    Devolve {(fila, 'km' | 't'): soma}."""
    expo = Counter()
    for (p, vid), t in carros.items():
        for tr in trechos(t):
            if not trecho_valido(tr):
                continue
            sec, d = tr[0][SEC], tr[0][SEN]
            for m in range(0, len(tr), 10):
                r = tr[m]
                if not faixa_comum(r[FX]):
                    continue
                fila = any(o[1] == r[FX] and o[5] == 0 and o[6] == sec and 0 < o[0] - r[Y] <= FILA_PERTO
                           and o[3] < VFILA for o in quadro[(p, r[Q], d)])
                expo[(fila, "t")] += 1
                expo[(fila, "km")] += r[V] / 1000
    return expo


def medir(carros, cen, fim, quadro, dlat=DLAT, min_quadros=MIN_QUADROS, completo=True):
    km_total, km_sec = 0.0, Counter()
    por_carro, ev, rej, baia, desl_rej = {}, [], Counter(), 0, []
    for (p, vid), t in carros.items():
        km, n_tr = 0.0, 0
        for tr in trechos(t):
            d, sec = tr[0][SEN], tr[0][SEC]
            segue = t[-1][Y] > fim.get((d, sec), 1e9) + MARGEM_SEGUE
            if not trecho_valido(tr):
                continue
            for a, b in zip(tr, tr[1:]):
                if faixa_comum(a[FX]):
                    ds = max(0.0, b[Y] - a[Y]) / 1000
                    km += ds
                    km_sec[(d, sec)] += ds
            for e in mudancas_do_trecho(tr, lambda f, y: cen.get((d, sec, f, int(y // CASA))), dlat, min_quadros):
                if e["tipo"] == "baia":
                    baia += 1
                    continue
                if e["pula"]:
                    rej["pula faixa (contada se passar no filtro)"] += 1
                if e["tipo"] != "troca":
                    rej[e["tipo"]] += 1
                    if "desloc" in e:
                        desl_rej.append(e["desloc"])
                    continue
                n_tr += 1
                e.update(d=d, sec=sec, segue=segue, ate=fim[(d, sec)] - tr[e["m"]][Y])
                if completo:
                    vizinhanca(e, tr, quadro, p, vid, sec, d)
                ev.append(e)
        km_total += km
        por_carro[(p, vid)] = (km, n_tr)
    return {"km": km_total, "km_sec": km_sec, "por_carro": por_carro, "ev": ev, "rej": rej, "baia": baia,
            "desl_rej": desl_rej}


def vizinhanca(e, tr, quadro, p, vid, sec, d):
    """Brechas no instante da mudança e filas 4 s antes."""
    m, fa, fb = e["m"], e["fa"], e["fb"]
    me = tr[m]
    viz = [o for o in quadro[(p, me[Q], d)] if o[4] != vid and o[5] == 0 and o[6] == sec]

    def perto(f, frente):
        c = [o for o in viz if o[1] == f and ((o[0] > me[Y]) == frente)]
        return min(c, key=lambda o: abs(o[0] - me[Y])) if c else None

    lider, seguidor, lider_antigo = perto(fb, True), perto(fb, False), perto(fa, True)
    e["gl"] = None if lider is None else lider[0] - lider[2] - me[Y]
    e["vl"] = None if lider is None else lider[3]
    e["gt"] = None if seguidor is None else me[Y] - me[COMP] - seguidor[0]
    e["vt"] = None if seguidor is None else seguidor[3]
    e["go"] = None if lider_antigo is None else lider_antigo[0] - lider_antigo[2] - me[Y]
    an = tr[max(e["ini_antiga"], m - ANTES)]
    va = [(o[0], o[1], o[2], o[3]) for o in quadro[(p, an[Q], d)] if o[4] != vid and o[5] == 0 and o[6] == sec]
    e["qa"], e["ca"], e["q100"] = contar_filas(va, an[Y], fa)
    e["qb"], e["cb"], e["q100b"] = contar_filas(va, an[Y], fb)


# ---------------------------------------------------------------- resumo

def resumir(r, expo):
    ev, km = r["ev"], r["km"]
    n = len(ev)
    s = {"trocas": n, "veiculoKm": km, "trocasPorKm": n / km, "baias": r["baia"],
         "rejeitadas": dict(sorted(r["rej"].items())), "deslocRejeitadas": quantis(r["desl_rej"])}
    carros = []
    for mn in (0.0, 0.1, 0.2, KM_450):
        z = [x for x in r["por_carro"].values() if x[0] >= mn and x[0] > 0]
        carros.append({"kmMinimo": mn, "carros": len(z), "trocam": sum(x[1] > 0 for x in z),
                       "trocasPorKm": sum(x[1] for x in z) / sum(x[0] for x in z),
                       "kmMedio": statistics.mean(x[0] for x in z),
                       "distribuicao0a3": [sum(min(x[1], 3) == g for x in z) for g in range(4)]})
    s["porCarro"] = carros
    s["carrosNaVia"] = len(r["por_carro"])
    cs = Counter((e["d"], e["sec"]) for e in ev)
    s["porSecao"] = [{"sentido": NOME_SENTIDO[d], "secao": sec, "trocas": cs[(d, sec)], "veiculoKm": k,
                      "trocasPorKm": cs[(d, sec)] / k} for (d, sec), k in sorted(r["km_sec"].items()) if k > 3]
    s["naoReaparecem"] = sum(not e["segue"] for e in ev)
    s["paraDireita"] = sum(e["lado"] > 0 for e in ev)
    s["velocidadeKmh"] = quantis([e["v"] * 3.6 for e in ev])
    s["abaixo5kmh"] = sum(e["v"] < VFILA for e in ev)
    s["abaixo20kmh"] = sum(e["v"] < 20 / 3.6 for e in ev)
    s["ateOFim"] = quantis([e["ate"] for e in ev])
    s["ateOFimMenos30"] = sum(e["ate"] < 30 for e in ev)
    s["ateOFimMenos50"] = sum(e["ate"] < 50 for e in ev)
    for k, nome in (("gl", "brechaFrente"), ("gt", "brechaAtras"), ("go", "brechaFrenteAntiga")):
        x = [e[k] for e in ev if e[k] is not None]
        s[nome] = {"m": quantis(x), "semCarro": n - len(x), "negativas": sum(u < 0 for u in x)}
    s["brechaFrente"]["s"] = quantis([e["gl"] / e["v"] for e in ev if e["gl"] is not None and e["v"] >= 2 and e["gl"] >= 0])
    s["brechaAtras"]["s"] = quantis([e["gt"] / e["vt"] for e in ev if e["gt"] is not None and e["vt"] >= 2 and e["gt"] >= 0])
    ds = [e for e in ev if e["gt"] is not None and e["gt"] >= 0]
    drac = [max(0.0, e["vt"] - e["v"]) ** 2 / (2 * max(e["gt"], 0.5)) for e in ds]
    s["drac"] = {"n": len(ds), "seguidorMaisRapido": sum(e["vt"] > e["v"] for e in ds), "q": quantis(drac),
                 "acima2": sum(u > 2 for u in drac), "acima4": sum(u > 4 for u in drac)}
    s["idmRecusaria"] = [{"T": T, "n": len(ds), "recusadas": sum(idm(e["vt"], e["gt"], e["vt"] - e["v"], T=T) < -B_SAFE for e in ds)}
                         for T in (1.25, 1.0, 0.8, 0.5)]
    nq = sum(e["q100"] for e in ev)
    tk = expo[(True, "km")] + expo[(False, "km")]
    tt = expo[(True, "t")] + expo[(False, "t")]
    s["filaAFrente"] = {"trocas": nq, "antigaOuNova": sum(e["q100"] or e["q100b"] for e in ev),
                        "fracaoKmComFila": expo[(True, "km")] / tk, "fracaoTempoComFila": expo[(True, "t")] / tt,
                        "taxaComFila": nq / expo[(True, "km")], "taxaSemFila": (n - nq) / expo[(False, "km")]}
    s["filaMenor"] = {}
    for nome, z in (("todas", ev), ("seguemEmFrente", [e for e in ev if e["segue"]])):
        c = Counter(comparar_filas(e["qa"], e["qb"]) for e in z)
        f = c["menor"] + c["igual"] + c["maior"]
        s["filaMenor"][nome] = {"trocas": len(z), "comLento": f, "menor": c["menor"], "igual": c["igual"],
                                "maior": c["maior"], "fracaoComEmpates": c["menor"] / f if f else None,
                                "fracaoSemEmpates": c["menor"] / (f - c["igual"]) if f - c["igual"] else None,
                                "carrosAFrenteNovaMenor": sum(e["cb"] < e["ca"] for e in z),
                                "carrosAFrenteIgual": sum(e["cb"] == e["ca"] for e in z),
                                "carrosAFrenteNovaMaior": sum(e["cb"] > e["ca"] for e in z)}
    s["duracaoSobreALinha"] = quantis([e["dur"] for e in ev])
    s["duracaoSobreALinha10kmh"] = quantis([e["dur"] for e in ev if e["dur"] and e["vmin"] >= 10 / 3.6])
    s["duracao10a90"] = quantis([e["dur2"] for e in ev])
    s["duracao10a90_10kmh"] = quantis([e["dur2"] for e in ev if e["dur2"] and e["vmin"] >= 10 / 3.6])
    return s


def sensibilidade(carros, cen, fim, quadro):
    out = []
    for dlat, mq in FILTROS:
        r = medir(carros, cen, fim, quadro, dlat, mq, completo=False)
        z = [x for x in r["por_carro"].values() if x[0] >= KM_450]
        out.append({"deslocamento": dlat, "corridaMinima": mq / 10, "trocas": len(r["ev"]),
                    "trocasPorKm": len(r["ev"]) / r["km"], "carros450": len(z),
                    "trocam450": sum(x[1] > 0 for x in z)})
    return out


# ---------------------------------------------------------------- saída

def imprimir(loc, s, sens):
    n = s["trocas"]
    c450 = s["porCarro"][-1]
    c0 = s["porCarro"][0]
    print(f"## {NOMES[loc]}\n")
    taxas = [x["trocasPorKm"] for x in sens]
    fr = [x["trocam450"] / x["carros450"] for x in sens]
    print(f"- **Trocas por veículo-km:** {br(s['trocasPorKm'], 2)} ({n} trocas em {br(s['veiculoKm'], 1)} veículo-km); "
          f"{br(min(taxas), 2)} a {br(max(taxas), 2)} conforme o filtro.")
    print(f"- **Carros que trocam em cerca de 450 m** (carros com 0,3 km ou mais medidos, média {br(c450['kmMedio'], 2)} km): "
          f"{pc(c450['trocam'], c450['carros'])}; {br(100 * min(fr), 1)}% a {br(100 * max(fr), 1)}% conforme o filtro. "
          f"Trocas por km nesses carros: {br(c450['trocasPorKm'], 2)}.")
    print(f"- Todos os carros com algum trecho medido: {pc(c0['trocam'], c0['carros'])} "
          f"(média {br(c0['kmMedio'], 2)} km). Carros na rua principal: {s['carrosNaVia']}.")
    rj = s["rejeitadas"]
    print(f"- Mudanças de Lane_ID descartadas por deslocamento lateral abaixo do filtro: {rj.get('sem deslocamento', 0)}; "
          f"sem centro de faixa: {rj.get('sem centro', 0)}; saltos de mais de uma faixa (contados se passam no filtro): "
          f"{rj.get('pula faixa (contada se passar no filtro)', 0)}. Entradas e saídas de baia, fora da taxa: {s['baias']}.\n")

    print("| Filtro (deslocamento, corrida mínima) | Trocas | Trocas por veículo-km | Carros que trocam (0,3 km ou mais) |")
    print("|---|---:|---:|---:|")
    for x in sens:
        print(f"| {br(x['deslocamento'], 1)} m, {br(x['corridaMinima'], 0)} s | {x['trocas']} | {br(x['trocasPorKm'], 2)} | "
              f"{pc(x['trocam450'], x['carros450'])} |")
    print()

    print("| Seção (sentido, número) | Trocas | Veículo-km | Trocas por veículo-km |")
    print("|---|---:|---:|---:|")
    for x in s["porSecao"]:
        print(f"| {x['sentido']} {x['secao']} | {x['trocas']} | {br(x['veiculoKm'], 1)} | {br(x['trocasPorKm'], 2)} |")
    print()

    fm = s["filaMenor"]["todas"]
    fs = s["filaMenor"]["seguemEmFrente"]
    ff = s["filaAFrente"]
    print(f"- **Fila menor (4 s antes):** trocas com carro lento em alguma das duas faixas: {pc(fm['comLento'], fm['trocas'])}. "
          f"Foram para a fila menor {pc(fm['menor'], fm['comLento'])}; iguais {fm['igual']}; maior {fm['maior']}. "
          f"Sem os empates: {pc(fm['menor'], fm['comLento'] - fm['igual'])}.")
    print(f"  Só quem reaparece depois do cruzamento seguinte: {pc(fs['menor'], fs['comLento'])}; iguais {fs['igual']}; maior {fs['maior']}.")
    print(f"  Carros à frente na seção (lentos ou não): faixa nova com menos {fm['carrosAFrenteNovaMenor']}, igual "
          f"{fm['carrosAFrenteIgual']}, com mais {fm['carrosAFrenteNovaMaior']}.")
    print(f"- **Fila à frente (4 s antes, até 100 m, faixa antiga):** {pc(ff['trocas'], n)}; na antiga ou na nova "
          f"{pc(ff['antigaOuNova'], n)}. Taxa com fila à frente {br(ff['taxaComFila'], 2)} e sem fila "
          f"{br(ff['taxaSemFila'], 2)} por veículo-km. Parte da distância andada com fila à frente: "
          f"{br(100 * ff['fracaoKmComFila'], 1)}% (do tempo: {br(100 * ff['fracaoTempoComFila'], 1)}%).")
    print(f"- **Onde:** distância até o fim da seção {txt_q(s['ateOFim'], 1, ' m')}; a menos de 30 m "
          f"{pc(s['ateOFimMenos30'], n)}; a menos de 50 m {pc(s['ateOFimMenos50'], n)}. Não reaparecem depois do "
          f"cruzamento seguinte: {pc(s['naoReaparecem'], n)}. Para a direita: {pc(s['paraDireita'], n)}.")
    print(f"- **Velocidade na mudança:** {txt_q(s['velocidadeKmh'], 1, ' km/h')}; abaixo de 20 km/h {pc(s['abaixo20kmh'], n)}; "
          f"abaixo de 5 km/h {s['abaixo5kmh']}.")
    print(f"- **Duração sobre a linha:** {txt_q(s['duracaoSobreALinha'], 2, ' s')}; sempre acima de 10 km/h: "
          f"{txt_q(s['duracaoSobreALinha10kmh'], 2, ' s')}.")
    print(f"- **Duração de 10% a 90% do deslocamento** (5 s ou mais em cada faixa): {txt_q(s['duracao10a90'], 2, ' s')}; "
          f"sempre acima de 10 km/h: {txt_q(s['duracao10a90_10kmh'], 2, ' s')}.")
    for k, nome in (("brechaFrente", "Brecha à frente, faixa nova"), ("brechaAtras", "Brecha atrás, faixa nova"),
                    ("brechaFrenteAntiga", "Brecha à frente, faixa antiga")):
        b = s[k]
        extra = f"; em segundos (2 m/s ou mais): {txt_q(b['s'], 2, ' s')}" if "s" in b else ""
        print(f"- **{nome}:** {txt_q(b['m'], 1, ' m')}{extra}. Sem carro na seção: {pc(b['semCarro'], n)}; "
              f"negativas (erro de vídeo): {b['negativas']}.")
    dr = s["drac"]
    print(f"- **Desaceleração que o novo seguidor precisaria** ((dif. de velocidade)² / (2 x brecha), zero se não é mais rápido): "
          f"p95 {br(dr['q'].get('p95'), 2)} m/s²; acima de 2 m/s² {dr['acima2']} e acima de 4 m/s² {dr['acima4']} "
          f"de {dr['n']}; seguidor mais rápido em {pc(dr['seguidorMaisRapido'], dr['n'])}.")
    print("- **Teste de b_safe = 4 m/s² com o IDM do simulador** (a 2,0, b 2,0 m/s², s0 1,5 m, v0 50 km/h ou "
          "1,1 x a velocidade): trocas reais que o modelo recusaria, só trocas com seguidor na seção: " +
          "; ".join(f"T {br(x['T'], 2)} s: {pc(x['recusadas'], x['n'])}" for x in s["idmRecusaria"]) + ".")
    d = s["deslocRejeitadas"]
    print(f"- Deslocamento lateral das mudanças descartadas: {txt_q(d, 2, ' m')}.\n")


def para_json(s, sens):
    c450 = s["porCarro"][-1]
    fm = s["filaMenor"]["todas"]
    ff = s["filaAFrente"]
    q = lambda d: arred(d, 3)
    return {
        "trocas": s["trocas"],
        "veiculoKm": round(s["veiculoKm"], 2),
        "trocasPorKm": round(s["trocasPorKm"], 3),
        "trocasPorKmFaixa": [round(min(x["trocasPorKm"] for x in sens), 3), round(max(x["trocasPorKm"] for x in sens), 3)],
        "fracaoTroca450m": {"carros": c450["carros"], "trocam": c450["trocam"], "fracao": round(c450["trocam"] / c450["carros"], 4),
                            "kmMedio": round(c450["kmMedio"], 3), "trocasPorKm": round(c450["trocasPorKm"], 3),
                            "faixa": [round(min(x["trocam450"] / x["carros450"] for x in sens), 4),
                                      round(max(x["trocam450"] / x["carros450"] for x in sens), 4)]},
        "filaMenor": {"comLento": fm["comLento"], "menor": fm["menor"], "igual": fm["igual"], "maior": fm["maior"],
                      "fracaoComEmpates": round(fm["fracaoComEmpates"], 4),
                      "fracaoSemEmpates": round(fm["fracaoSemEmpates"], 4)},
        "filaAFrente": {"trocas": ff["trocas"], "de": s["trocas"], "fracao": round(ff["trocas"] / s["trocas"], 4),
                        "taxaComFila": round(ff["taxaComFila"], 3), "taxaSemFila": round(ff["taxaSemFila"], 3)},
        "duracao": {"sobreALinha": q(s["duracaoSobreALinha"]), "dezANoventa": q(s["duracao10a90"])},
        "onde": {"ateOFim": q(s["ateOFim"]), "menosDe30m": round(s["ateOFimMenos30"] / s["trocas"], 4),
                 "naoReaparecem": s["naoReaparecem"]},
        "velocidadeKmh": q(s["velocidadeKmh"]),
        "brechaFrente": {"m": q(s["brechaFrente"]["m"]), "s": q(s["brechaFrente"]["s"])},
        "brechaAtras": {"m": q(s["brechaAtras"]["m"]), "s": q(s["brechaAtras"]["s"])},
        "sensibilidade": [arred(x, 4) for x in sens],
    }


def main():
    if len(sys.argv) < 2:
        sys.exit("uso: python -I analises/trocas_de_faixa_ngsim.py <pasta> > docs/dados/ngsim-trocas.md")
    pasta = sys.argv[1]
    sys.stdout.reconfigure(encoding="utf-8", newline="\n")
    saida_json = os.path.join(AQUI, "..", "docs", "dados", "ngsim-trocas.json")
    leitores = {"peachtree": ler_peachtree, "lankershim": ler_lankershim}

    print("# Trocas de faixa medidas em trajetórias reais (NGSIM: Peachtree e Lankershim)\n")
    print("**RUA REAL** nas trajetórias; **ESTIMATIVA** nas contas (filtros nossos, não contagem oficial). "
          "Gerado por `analises/trocas_de_faixa_ngsim.py`. Não edite à mão. Fonte: NGSIM Vehicle Trajectories and "
          "Supporting Data, USDOT (data.transportation.gov, conjunto 8ect-6jqj), CC BY-SA 3.0, dados baixados em "
          "11/12/2026. Regras completas no começo do script.\n")
    print("- Só a rua principal, entre cruzamentos, em faixa comum (baias fora). Uma faixa conta se o carro fica "
          "nela 1 s ou mais.")
    print("- Troca = mudança de Lane_ID com deslocamento lateral de 2,0 m ou mais em relação ao centro da faixa "
          "antiga, entre 5 s antes e 5 s depois. Filtros de 1,5 a 2,5 m e de 1 a 2 s dão a faixa de valores.")
    print("- Fila = carros abaixo de 5 km/h à frente, na mesma seção, 4 s antes da mudança.")
    print("- O fim da seção do NGSIM é só uma aproximação da linha de parada.\n")
    print("Peachtree tem 2 faixas comuns por sentido entre cruzamentos e é a referência da avenida de duas faixas. "
          "Lankershim tem 3 a 4.\n")

    js = {"fonte": "NGSIM Vehicle Trajectories and Supporting Data, USDOT, data.transportation.gov id 8ect-6jqj, "
                   "baixado em 11/12/2026, CC BY-SA 3.0",
          "gerado": "analises/trocas_de_faixa_ngsim.py",
          "marcacao": "RUA REAL (trajetórias filmadas); os números são ESTIMATIVA de cálculo próprio",
          "regras": {"deslocamentoMinimo": DLAT, "corridaMinimaS": MIN_QUADROS / 10, "filaKmh": 5,
                     "filaAntesS": ANTES / 10, "filaPertoM": FILA_PERTO, "kmMinimoTroca450m": KM_450},
          "locais": {}}
    for loc, ler in leitores.items():
        carros = ler(pasta)
        cen, fim = geometria(carros)
        quadro = montar_quadros(carros)
        expo = exposicao(carros, quadro)
        s = resumir(medir(carros, cen, fim, quadro), expo)
        sens = sensibilidade(carros, cen, fim, quadro)
        imprimir(loc, s, sens)
        js["locais"][loc] = {"nome": NOMES[loc], **para_json(s, sens)}
        del carros, quadro

    print("## Limites\n")
    print("- Duas avenidas dos EUA (2005 e 2006), 30 minutos de gravação em cada uma. Usar no Brasil é transferência, "
          "não medição.")
    print("- Os filtros pesam: muitas mudanças de Lane_ID ficam abaixo de 2 m de deslocamento. Parte é erro de vídeo, "
          "parte pode ser troca real começada dentro do cruzamento. Use a faixa de valores, não só o número central.")
    print("- Trocas dentro do cruzamento e entradas em baia não entram na taxa. Não separamos troca opcional de obrigatória.")
    print("- Brechas são as aceitas, não as críticas: as recusadas não foram medidas.")
    print("- A fila 4 s antes mostra associação, não que a fila causou a troca.")
    with open(saida_json, "w", encoding="utf-8", newline="\n") as f:
        json.dump(js, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
