"""Tempo fantasma no semáforo medido em trajetórias reais: NGSIM, Lankershim Boulevard (Los Angeles,
16/06/2005) e Peachtree Street (Atlanta, 08/11/2006). Base do Departamento de Transportes dos EUA
(USDOT), licença CC BY-SA 3.0 (citar a fonte).

O que mede, por local, cruzamento, sentido e faixa da rua principal (norte e sul):
1. filas paradas antes da linha de parada e o instante em que cada carro começa a andar;
2. o atraso de partida de cada posição em relação ao carro da frente (reação em cadeia);
3. o instante em que cada posição cruza a linha, contado da partida do 1º carro; o intervalo de
   saturação (média dos intervalos de passagem da 5ª posição em diante) e o tempo perdido inicial
   (método do HCM: soma dos excessos das 4 primeiras posições sobre o intervalo de saturação);
4. a velocidade da "onda de partida" que anda para trás na fila;
5. a fração de partidas longas (mais de 2 s depois do carro da frente).

"O sinal abriu" = partida do 1º carro da fila. O arquivo de trajetórias não traz o semáforo.
Para Peachtree, o pacote de apoio traz arquivos de troca de sinal; o script testa se eles se alinham
com as partidas e só usa se o alinhamento for claro.

Arquivos esperados dentro de <pasta>:
- lankershim/parte_*.csv: baixados da API Socrata (data.transportation.gov, conjunto 8ect-6jqj) com
  $where=location='lankershim', $order=:id e páginas de 200.000 linhas;
- apoio_peachtree/Peachtree-Street-Atlanta-GA.zip: anexo do mesmo conjunto (traz o CSV completo de
  Peachtree e os tempos de sinal); o script lê direto do zip.

Uso: python -I analises/ngsim_semaforo.py dados-brutos/ngsim-semaforo > docs/dados/ngsim-semaforo.md
Também grava docs/dados/ngsim-semaforo.json (números por posição, para gráficos).
Os dados baixados não vão para o Git.
"""
import csv
import glob
import io
import json
import os
import statistics
import sys
import zipfile
from collections import defaultdict

sys.stdout.reconfigure(encoding="utf-8")

PE = 0.3048            # pé em metros
V_PARADO = 0.5         # m/s: abaixo disso o carro está parado
MIN_PARADO = 10        # quadros (1 s): parada mínima para contar
MIN_ANDANDO = 10       # quadros (1 s): movimento curto (< 1 s) entre duas paradas não separa as paradas
DIST_MAX = 150.0       # m: só olha filas até 150 m antes da linha
DIST_1O = 12.0         # m: o 1º carro da fila precisa estar parado até 12 m da linha
MAX_POS = 15           # posições nas tabelas
PARTIDA_LONGA = 2.0    # s

# Faixas: 1 a 9 são faixas comuns; 11 a 19 e 101 são baias de conversão à esquerda; 31 em diante, à direita.
def grupo_faixa(f):
    if 1 <= f <= 9:
        return "comum"
    if 11 <= f <= 19 or f == 101:
        return "esquerda"
    if 31 <= f <= 39:
        return "direita"
    return "outra"


# Cruzamentos com semáforo. Em Peachtree, o cruzamento 4 (13th St) tem placa de PARE e fica de fora.
SEMAFORO = {"lankershim": {1, 2, 3, 4}, "peachtree": {1, 2, 3, 5}}
NOME_SENTIDO = {2: "norte", 4: "sul"}
# Peachtree: cruzamentos 1, 2, 3 e 5 = sinais 51, 52, 53 e 73 = ruas 10th, 11th, 12th e 14th
# (relatório de análise de dados do NGSIM).
RUA_PEACHTREE = {1: "10th", 2: "11th", 3: "12th", 5: "14th"}


def br(x, casas=1):
    """Número no jeito brasileiro: vírgula decimal, ponto de milhar."""
    if x is None:
        return "—"
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def pct(x):
    return "—" if x is None else br(100 * x, 0) + "%"


def quartis(v):
    """Mediana, 1º e 3º quartis (método 'inclusive'). Com menos de 2 valores, quartis = o próprio valor."""
    v = sorted(v)
    if not v:
        return None, None, None
    if len(v) == 1:
        return v[0], v[0], v[0]
    q = statistics.quantiles(v, n=4, method="inclusive")
    return statistics.median(v), q[0], q[2]


# ---------------------------------------------------------------- leitura

def _linha(l, t, periodo, carros):
    """Guarda uma linha (só sentidos norte e sul da rua principal)."""
    d = int(l["direction"])
    if d not in (2, 4):
        return
    carros[(periodo, l["vehicle_id"])].append((
        t,
        float(l["local_y"]) * PE,
        float(l["v_vel"]) * PE,
        int(l["lane_id"]),
        int(l["int_id"]),
        int(l["section_id"]),
        d,
        int(l["movement"]),
        l["preceding"],
        int(l["frame_id"]),
    ))


def ler_lankershim(pasta):
    """Partes CSV da API. Dois períodos (8h28-8h45 e 8h45-9h00), um logo depois do outro. Os dois
    recomeçam a numeração de veículos e de quadros: o mesmo Vehicle_ID é um carro diferente em cada
    período. O período sai do relógio: Global_Time/1000 - Frame_ID/10 é constante dentro de cada
    gravação (início da gravação). A chave do carro é (período, veículo)."""
    carros = defaultdict(list)
    vistos = set()
    bases = {}
    for arq in sorted(glob.glob(os.path.join(pasta, "lankershim", "parte_*.csv"))):
        with open(arq, encoding="utf-8", newline="") as f:
            for l in csv.DictReader(f):
                t = int(l["global_time"]) / 1000.0
                base = round(t - int(l["frame_id"]) / 10.0)
                chave = (l["vehicle_id"], l["frame_id"], base)
                if chave in vistos:
                    continue
                vistos.add(chave)
                periodo = bases.setdefault(base, base)
                _linha(l, t, periodo, carros)
    # renumera os períodos 0, 1, ... em ordem de horário
    ordem = {b: i for i, b in enumerate(sorted(bases))}
    carros = {(ordem[p], v): traj for (p, v), traj in carros.items()}
    for v in carros.values():
        v.sort()
    return carros, len(vistos), len(ordem)


def ler_peachtree(pasta):
    """CSV completo dentro do zip de apoio. Os dois períodos (12h45-13h00 e 16h00-16h15) estão um depois
    do outro no arquivo e recomeçam a numeração de veículos e de quadros; o Global_Time deste arquivo
    não separa os períodos. O período muda quando o Vehicle_ID cai de repente. Tempo = quadro x 0,1 s."""
    zp = os.path.join(pasta, "apoio_peachtree", "Peachtree-Street-Atlanta-GA.zip")
    carros = defaultdict(list)
    vistos = set()
    periodo, anterior, n = 0, None, 0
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
                n += 1
                _linha(l, int(l["frame_id"]) / 10.0, periodo, carros)
    for v in carros.values():
        v.sort()
    return carros, n, periodo + 1


def ler_sinais_peachtree(pasta):
    """Arquivos de troca de sinal (texto original). Colunas BG_Thru etc. em quadros. Devolve
    {(rua, sentido, arquivo_periodo): [inícios de verde em frente]}."""
    zp = os.path.join(pasta, "apoio_peachtree", "Peachtree-Street-Atlanta-GA.zip")
    sinais = {}
    with zipfile.ZipFile(zp) as z:
        with z.open("peachtree-street-signal-timing.zip") as interno:
            zz = zipfile.ZipFile(io.BytesIO(interno.read()))
            for nome in zz.namelist():
                if "Original Text files" not in nome or not nome.endswith(".txt"):
                    continue
                base = os.path.basename(nome)[:-4]          # Peachtree_10th_NB_1245-0100
                _, rua, sent, per = base.split("_")
                texto = zz.read(nome).decode("latin-1").splitlines()
                cab = texto[0].split("\t")
                if "BG_Thru" not in cab:
                    continue
                k = cab.index("BG_Thru")
                verdes = []
                for lin in texto[1:]:
                    p = lin.split("\t")
                    if len(p) > k and p[k].strip():
                        verdes.append(int(p[k]))
                sinais[(rua, sent, per)] = sorted(verdes)
    return sinais


# ---------------------------------------------------------------- geometria

def linhas_de_parada(carros, cruzamentos):
    """Linha de parada de cada aproximação (cruzamento, sentido) = mediana da posição em que os carros
    entram na zona do cruzamento (Int_ID passa de 0 para o número do cruzamento). É a borda da zona
    definida pelo NGSIM, usada como aproximação da linha de parada."""
    entradas = defaultdict(list)
    for traj in carros.values():
        for a, b in zip(traj, traj[1:]):
            if a[4] == 0 and b[4] in cruzamentos and b[0] - a[0] < 0.25:
                entradas[(b[4], b[6])].append(b[1])
    return {k: statistics.median(v) for k, v in entradas.items() if len(v) >= 30}


def suavizar(vs, meia=2):
    """Média móvel centrada de 5 quadros (0,5 s) da velocidade: tira o tremor do vídeo."""
    n = len(vs)
    out = []
    for i in range(n):
        a, b = max(0, i - meia), min(n, i + meia + 1)
        out.append(sum(vs[a:b]) / (b - a))
    return out


def paradas(traj):
    """Trechos parados (velocidade suavizada < 0,5 m/s por 1 s ou mais). Movimento de menos de 1 s entre
    duas paradas (o carro só 'encosta' para a frente) junta as paradas. Devolve (i_ini, i_partida):
    i_partida é o primeiro quadro do movimento que dura 1 s ou mais (o carro começou a andar)."""
    vs = suavizar([r[2] for r in traj])
    corridas = []  # (parado?, i0, i1)
    i = 0
    while i < len(vs):
        p = vs[i] < V_PARADO
        j = i
        while j < len(vs) and (vs[j] < V_PARADO) == p:
            j += 1
        corridas.append([p, i, j])
        i = j
    # junta paradas separadas por movimento curto
    junt = []
    for c in corridas:
        if junt and not c[0] and c[2] - c[1] < MIN_ANDANDO and c[2] < len(vs):
            junt[-1][2] = c[2]          # movimento curto vira parte da parada anterior
            continue
        if junt and c[0] and junt[-1][0]:
            junt[-1][2] = c[2]
            continue
        junt.append(c)
    res = []
    for k, c in enumerate(junt):
        if c[0] and c[2] - c[1] >= MIN_PARADO and c[2] < len(vs):
            res.append((c[1], c[2]))
    return res


def cruzamento_da_linha(traj, i0, ys, sinal):
    """Instante (interpolado) em que a frente do carro passa a linha de parada, a partir do quadro i0."""
    for i in range(max(i0, 1), len(traj)):
        a, b = traj[i - 1], traj[i]
        da, db = sinal * (a[1] - ys), sinal * (b[1] - ys)
        if da < 0 <= db:
            if b[0] - a[0] > 0.5:
                return None   # buraco nos dados
            f = -da / (db - da) if db != da else 0.0
            return a[0] + f * (b[0] - a[0])
    return None


# ---------------------------------------------------------------- filas

def episodios(carros, linhas, cruzamentos):
    """Para cada carro e cada aproximação, a ÚLTIMA parada antes de cruzar a linha (a parada da qual ele
    saiu e passou no mesmo verde)."""
    eps = {}
    for chave, traj in carros.items():
        if len(traj) < 30:
            continue
        lst = paradas(traj)
        por_linha = {}
        for (i0, i1) in lst:
            r = traj[i1 - 1]
            sentido = r[6]
            sinal = 1 if sentido == 2 else -1       # norte: Local_Y cresce; sul: diminui
            # linha de parada mais próxima à frente
            melhor = None
            for (cz, s), ys in linhas.items():
                if s != sentido:
                    continue
                d = sinal * (ys - r[1])
                if -5.0 <= d <= DIST_MAX and (melhor is None or d < melhor[1]):
                    melhor = (cz, d, ys)
            if melhor is None or melhor[0] not in cruzamentos:
                continue
            cz, d, ys = melhor
            tc = cruzamento_da_linha(traj, i1, ys, sinal)
            if tc is None or tc - traj[i1][0] > 60:
                continue
            # a última parada antes do cruzamento substitui as anteriores da mesma linha
            # faixa: a última faixa válida (>= 1) até a partida; a faixa 0 aparece dentro do cruzamento
            faixa = 0
            for j in range(i1, -1, -1):
                if traj[j][3] >= 1:
                    faixa = traj[j][3]
                    break
            k = (cz, sentido)
            por_linha[k] = {
                "carro": chave, "cz": cz, "sentido": sentido, "d": d,
                "t_para": traj[i0][0], "t_parte": traj[i1][0], "t_cruza": tc,
                "faixa": faixa, "lider": traj[i1 - 1][8], "mov": traj[-1][7],
            }
        for k, e in por_linha.items():
            # descarta se houve outra parada entre a partida e o cruzamento (já tratado: fica a última)
            eps[(e["carro"], k)] = e
    return eps


def montar_filas(eps):
    """Liga cada carro parado ao carro da frente (campo Preceding; se falhar, o parado mais próximo à frente
    na mesma faixa, 3 a 15 m adiante). Posição 1 = sem líder parado e até 12 m da linha."""
    por_aprox = defaultdict(list)
    for e in eps.values():
        por_aprox[(e["carro"][0], e["cz"], e["sentido"])].append(e)
    ligados_campo = ligados_geo = 0

    def junto(l, e):
        """l e e ficaram parados ao mesmo tempo, l está à frente e e não partiu mais de 1 s antes de l
        (partir bem antes do carro da frente parado indica ligação errada ou troca de faixa)."""
        return (l["t_para"] < e["t_parte"] and l["t_parte"] > e["t_para"] and l["d"] < e["d"]
                and e["t_parte"] >= l["t_parte"] - 1.0)

    for (per, cz, s), lst in por_aprox.items():
        for e in lst:
            e["pai"] = None
            l = eps.get(((per, e["lider"]), (cz, s)))
            if l is not None and junto(l, e):
                e["pai"] = l
                ligados_campo += 1
                continue
            cand = [o for o in lst if o is not e and o["faixa"] == e["faixa"]
                    and 3.0 <= e["d"] - o["d"] <= 15.0 and junto(o, e)]
            if cand:
                e["pai"] = min(cand, key=lambda o: e["d"] - o["d"])
                ligados_geo += 1
    # posições
    filas = defaultdict(list)
    for e in eps.values():
        cadeia, x = [], e
        while x is not None and len(cadeia) < 60:
            cadeia.append(x)
            x = x["pai"]
        raiz = cadeia[-1]
        if x is not None or raiz["d"] > DIST_1O:
            continue  # cadeia sem começo claro perto da linha
        e["pos"] = len(cadeia)
        e["raiz"] = raiz
        filas[id(raiz)].append(e)
    res = []
    for lst in filas.values():
        lst.sort(key=lambda e: e["pos"])
        # se dois carros disputam a mesma posição (troca de faixa), fica a fila até o primeiro buraco
        limpa, esperado = [], 1
        for e in lst:
            if e["pos"] == esperado:
                limpa.append(e)
                esperado += 1
        res.append(limpa)
    return res, ligados_campo, ligados_geo


# ---------------------------------------------------------------- medidas

def medir(filas, verde_de=None):
    """Junta as medidas por posição. verde_de(fila) devolve o início do verde (ou None)."""
    atraso = defaultdict(list)      # posição -> atraso de partida sobre o carro da frente (s)
    parte = defaultdict(list)       # posição -> partida desde a partida do 1º (s)
    cruza = defaultdict(list)       # posição -> cruzamento da linha desde a partida do 1º (s)
    intervalo = defaultdict(list)   # posição -> intervalo de passagem na linha (s)
    reacao_verde = []
    parte_v = defaultdict(list)       # posição -> partida desde o verde (s), só com semáforo alinhado
    intervalo_v = defaultdict(list)   # idem, intervalo na linha; o da 1ª posição conta do verde
    fora_verde = 0
    ondas = []
    pares_onda = []
    for f in filas:
        t1 = f[0]["t_parte"]
        verde = verde_de(f) if verde_de else None
        if verde is not None:
            # 1º carro que parte mais de 10 s depois do verde: provavelmente parou já no verde
            # (atrás de alguém virando, por exemplo); fica fora das contas desde o verde
            if t1 - verde <= 10.0:
                reacao_verde.append(t1 - verde)
                for k, e in enumerate(f):
                    parte_v[e["pos"]].append(e["t_parte"] - verde)
                    intervalo_v[e["pos"]].append(e["t_cruza"] - (verde if k == 0 else f[k - 1]["t_cruza"]))
            else:
                fora_verde += 1
        for k, e in enumerate(f):
            p = e["pos"]
            parte[p].append(e["t_parte"] - t1)
            cruza[p].append(e["t_cruza"] - t1)
            if k == 0:
                intervalo[1].append(e["t_cruza"] - t1)
            else:
                atraso[p].append(e["t_parte"] - f[k - 1]["t_parte"])
                intervalo[p].append(e["t_cruza"] - f[k - 1]["t_cruza"])
        # onda de partida: reta do instante de partida contra a distância parada até a linha
        if len(f) >= 4:
            xs = [e["d"] for e in f]
            ys = [e["t_parte"] for e in f]
            mx, my = statistics.mean(xs), statistics.mean(ys)
            sxx = sum((x - mx) ** 2 for x in xs)
            if sxx > 0:
                incl = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
                if incl > 0:
                    ondas.append(1.0 / incl)
            for e in f[1:]:
                pares_onda.append((e["d"] - f[0]["d"], e["t_parte"] - t1))
    return {"atraso": atraso, "parte": parte, "cruza": cruza, "intervalo": intervalo,
            "reacao_verde": reacao_verde, "parte_v": parte_v, "intervalo_v": intervalo_v,
            "fora_verde": fora_verde, "ondas": ondas, "pares_onda": pares_onda}


def saturacao_e_perdido(m, chave="intervalo"):
    """Intervalo de saturação = média dos intervalos da 5ª posição em diante (até a 15ª).
    Tempo perdido (HCM) = soma, nas posições 1 a 4, de (intervalo médio da posição - saturação).
    Com chave='intervalo', o 'verde' é a partida do 1º carro (o intervalo da 1ª posição é partida->linha
    do 1º). Com chave='intervalo_v', o verde é o do arquivo de sinal."""
    resto = [h for p in range(5, MAX_POS + 1) for h in m[chave].get(p, [])]
    if len(resto) < 20:
        return None, None, len(resto), None
    s = statistics.mean(resto)
    medias = [statistics.mean(m[chave][p]) for p in range(1, 5) if m[chave].get(p)]
    if len(medias) < 4:
        return s, None, len(resto), None
    return s, sum(h - s for h in medias), len(resto), medias


def onda_pooled(pares):
    """Inclinação (s por metro) da reta pela origem, juntando todas as filas: velocidade = 1/inclinação."""
    sxx = sum(x * x for x, _ in pares)
    sxy = sum(x * y for x, y in pares)
    if sxx <= 0 or sxy <= 0:
        return None
    return sxx / sxy


# ---------------------------------------------------------------- semáforo de Peachtree

def alinhar_sinais(filas, sinais):
    """Testa se os arquivos de troca de sinal batem com as partidas dos 1ºs carros nas faixas comuns.
    Para cada período do arquivo de trajetórias e cada período dos arquivos de sinal (1245-0100 e
    0400-0415), e para escala de quadro 1 (0,1 s) ou 1/2 (0,05 s), calcula a folga
    'partida do 1º - último início de verde antes dela'. Alinhamento claro = mediana entre 0,5 e 4 s e
    3º quartil abaixo de 6 s. Devolve o melhor arranjo e a tabela de testes."""
    testes = []
    pers_traj = sorted({f[0]["carro"][0] for f in filas})
    for pt in pers_traj:
        for ps in ("1245-0100", "0400-0415"):
            for esc in (1.0, 0.5):
                folgas = []
                for f in filas:
                    e = f[0]
                    if e["carro"][0] != pt or grupo_faixa(e["faixa"]) != "comum" or e["cz"] not in RUA_PEACHTREE:
                        continue
                    chave = (RUA_PEACHTREE[e["cz"]], "NB" if e["sentido"] == 2 else "SB", ps)
                    verdes = [g * esc / 10.0 for g in sinais.get(chave, [])]
                    antes = [g for g in verdes if g <= e["t_parte"]]
                    if antes and e["t_parte"] - antes[-1] < 200:
                        folgas.append(e["t_parte"] - antes[-1])
                if len(folgas) >= 10:
                    md, q1, q3 = quartis(folgas)
                    testes.append((pt, ps, esc, len(folgas), md, q1, q3))
    bons = [t for t in testes if 0.5 <= t[4] <= 4.0 and t[6] < 6.0]
    # aceito só se cada período das trajetórias tiver exatamente um arranjo bom, com arquivos diferentes
    por_periodo = defaultdict(list)
    for t in bons:
        por_periodo[t[0]].append(t)
    ok = (len(por_periodo) == len(pers_traj) and all(len(v) == 1 for v in por_periodo.values())
          and len({v[0][1] for v in por_periodo.values()}) == len(pers_traj))
    mapa = {pt: (v[0][1], v[0][2]) for pt, v in por_periodo.items()} if ok else None
    return mapa, bons, testes


def verde_peachtree(mapa, sinais):
    """Devolve a função que acha o início do verde em frente antes da partida do 1º carro."""
    def verde_de(f):
        e = f[0]
        ps, esc = mapa[e["carro"][0]]
        chave = (RUA_PEACHTREE[e["cz"]], "NB" if e["sentido"] == 2 else "SB", ps)
        antes = [g * esc / 10.0 for g in sinais.get(chave, []) if g * esc / 10.0 <= e["t_parte"]]
        if antes and e["t_parte"] - antes[-1] < 200:
            return antes[-1]
        return None
    return verde_de


# ---------------------------------------------------------------- relatório

def tabela_posicoes(m, nome):
    print(f"\n#### {nome}: por posição na fila\n")
    print("| Posição | Filas | Atraso sobre o da frente: mediana (Q1 a Q3), s | Partidas longas (> 2 s) | "
          "Começa a andar, desde o 1º: mediana, s | Cruza a linha, desde a partida do 1º: mediana (Q1 a Q3), s | "
          "Intervalo na linha: média, s |")
    print("|---|---|---|---|---|---|---|")
    for p in range(1, MAX_POS + 1):
        n = len(m["cruza"].get(p, []))
        if n == 0:
            continue
        if p == 1:
            at, longa = "— (é o 1º)", "—"
        else:
            md, q1, q3 = quartis(m["atraso"][p])
            at = f"{br(md)} ({br(q1)} a {br(q3)})"
            longa = pct(sum(1 for x in m["atraso"][p] if x > PARTIDA_LONGA) / len(m["atraso"][p]))
        pm = br(statistics.median(m["parte"][p]))
        cm, c1, c3 = quartis(m["cruza"][p])
        hi = br(statistics.mean(m["intervalo"][p]), 2)
        print(f"| {p}º | {n} | {at} | {longa} | {pm} | {br(cm)} ({br(c1)} a {br(c3)}) | {hi} |")


def resumo_local(nome, m):
    s, perdido, n_s, medias = saturacao_e_perdido(m)
    ondas = m["ondas"]
    o_md = statistics.median(ondas) if ondas else None
    o_pool = onda_pooled(m["pares_onda"])
    todos = [x for p, v in m["atraso"].items() for x in v]
    longa = sum(1 for x in todos if x > PARTIDA_LONGA) / len(todos) if todos else None
    # ritmo de partida: reta pela origem de (partida desde o 1º) contra (posição - 1), posições 2 a 10
    pares = [(p - 1, x) for p in range(2, 11) for x in m["parte"].get(p, [])]
    sxx = sum(a * a for a, _ in pares)
    ritmo = sum(a * b for a, b in pares) / sxx if sxx else None
    return {"s": s, "perdido": perdido, "n_s": n_s, "medias": medias, "onda_md": o_md, "ritmo": ritmo,
            "n_ritmo": len(pares),
            "onda_pool": o_pool, "n_ondas": len(ondas), "longa": longa, "n_atraso": len(todos),
            "atraso_md": quartis(todos)}


def main():
    pasta = sys.argv[1] if len(sys.argv) > 1 else "dados-brutos/ngsim-semaforo"
    saida_json = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "dados", "ngsim-semaforo.json")

    locais = {}
    info = {}
    carros, n, nper = ler_lankershim(pasta)
    locais["lankershim"] = carros
    info["lankershim"] = (n, nper)
    carros, n, nper = ler_peachtree(pasta)
    locais["peachtree"] = carros
    info["peachtree"] = (n, nper)
    sinais = ler_sinais_peachtree(pasta)

    resultados = {}
    for loc, carros in locais.items():
        cz = SEMAFORO[loc]
        # linhas de TODOS os cruzamentos: assim um carro parado na placa de PARE de Peachtree (13th St)
        # fica preso a ela e não é contado como fila do semáforo seguinte
        linhas = linhas_de_parada(carros, {1, 2, 3, 4, 5})
        eps = episodios(carros, linhas, cz)
        filas, lc, lg = montar_filas(eps)
        resultados[loc] = {"linhas": linhas, "eps": eps, "filas": filas, "lig": (lc, lg)}

    # alinhamento do semáforo em Peachtree
    mapa, bons, testes = alinhar_sinais(resultados["peachtree"]["filas"], sinais)
    verdes = {"lankershim": None, "peachtree": verde_peachtree(mapa, sinais) if mapa else None}

    print("# Tempo fantasma no semáforo medido em trajetórias reais (NGSIM: Lankershim e Peachtree)\n")
    print("**RUA REAL.** Trajetórias de carros gravadas por câmeras no alto de prédios, a cada 0,1 s, em duas "
          "avenidas com semáforo nos EUA. Gerado por `analises/ngsim_semaforo.py`. Não edite à mão.\n")
    print("## Fonte\n")
    print("- Conjunto: \"Next Generation Simulation (NGSIM) Vehicle Trajectories and Supporting Data\", "
          "Departamento de Transportes dos EUA (USDOT), id 8ect-6jqj.")
    print("- Endereço: https://data.transportation.gov/Automobiles/Next-Generation-Simulation-NGSIM-Vehicle-Trajector/8ect-6jqj")
    print("- Lankershim: API Socrata (`https://data.transportation.gov/resource/8ect-6jqj.csv`, "
          "`$where=location='lankershim'`, páginas de 200.000 linhas).")
    print("- Peachtree: anexo `Peachtree-Street-Atlanta-GA.zip` do mesmo conjunto (CSV completo e tempos de sinal).")
    print("- Documentação usada: `Lankershim_Blvd_Metadata_Documentation.pdf` e os relatórios de análise de dados de Peachtree (anexos do conjunto).")
    print("- Data de acesso: 11/12/2026. Licença: Creative Commons Atribuição-CompartilhaIgual 3.0 (CC BY-SA 3.0). Citar a fonte.")
    print("- Valores do campo `location` na API (conferidos): i-80, lankershim, peachtree, us-101.\n")
    for loc in ("lankershim", "peachtree"):
        n, nper = info[loc]
        print(f"- {loc.capitalize()}: {br(n, 0)} linhas lidas (todas as do local), {nper} períodos de gravação.")
    print("- Lankershim Blvd, Los Angeles: 16/06/2005, 8h28 a 9h00, cerca de 500 m, 4 cruzamentos com semáforo.")
    print("- Peachtree St, Atlanta: 08/11/2006, 12h45 a 13h00 e 16h00 a 16h15, cerca de 640 m, "
          "cruzamentos 1, 2, 3 e 5 com semáforo (10th, 11th, 12th e 14th St); o 4 (13th St) tem placa de PARE e ficou de fora.\n")

    print("## Método, em frases curtas\n")
    print("- Pés viram metros (x 0,3048). Só a rua principal, sentidos norte e sul (Local_Y anda ao longo dela).")
    print("- A velocidade é suavizada por média de 0,5 s (5 quadros), para tirar o tremor do vídeo.")
    print("- **Parado** = velocidade abaixo de 0,5 m/s por 1 s ou mais. Andar menos de 1 s e parar de novo "
          "conta como a mesma parada.")
    print("- **Começa a andar** = primeiro quadro em que a velocidade passa de 0,5 m/s e fica acima por 1 s ou mais.")
    print("- **Linha de parada** = onde os carros entram na zona do cruzamento (o campo Int_ID passa de 0 para o "
          "número do cruzamento); mediana por cruzamento e sentido. É a borda da zona do NGSIM, uma aproximação da faixa pintada.")
    print("- Para cada carro, vale a **última parada antes de cruzar a linha**, até 150 m antes dela, "
          "e ele precisa cruzar em até 60 s depois de partir.")
    print("- **Fila**: cada carro parado é ligado ao carro da frente que também estava parado ao mesmo tempo "
          "(campo Preceding; se falhar, o parado mais próximo 3 a 15 m à frente na mesma faixa). "
          "A ligação não vale se o de trás partiu mais de 1 s antes do da frente (sinal de erro ou troca de faixa). "
          "O 1º da fila não tem líder parado e está até 12 m da linha.")
    print("- **O sinal abriu = partida do 1º carro.** O arquivo de trajetórias não traz o semáforo. "
          "Assim, o tempo de reação do 1º motorista ao verde não entra nos números principais. "
          "Lankershim: os tempos de sinal estão em relatórios ciclo a ciclo que não vêm entre os anexos baixáveis. "
          "Peachtree: há arquivos de troca de sinal; uma seção à parte testa e usa esses arquivos.")
    print("- **Atraso de partida** da posição n = partida do carro n - partida do carro n-1.")
    print("- **Intervalo na linha** da posição n = cruzamento do carro n - cruzamento do carro n-1; "
          "para o 1º, é cruzamento - partida do próprio 1º.")
    print("- **Intervalo de saturação** = média dos intervalos da 5ª à 15ª posição. "
          "**Tempo perdido inicial** (HCM) = soma, nas posições 1 a 4, de (intervalo médio da posição - saturação), "
          "contado da partida do 1º (não do verde).")
    print("- **Onda de partida**: em cada fila com 4 ou mais carros, reta do instante de partida contra a distância "
          "até a linha; velocidade = 1 / inclinação. Mostro a mediana das filas e a reta de todas juntas.")
    print("- Tabelas principais: só faixas comuns (Lane_ID 1 a 9). Baias de conversão (11 em diante) aparecem na tabela por aproximação.\n")

    saida = {}
    print("## Resultados por local (faixas comuns)\n")
    for loc in ("lankershim", "peachtree"):
        R = resultados[loc]
        filas = [f for f in R["filas"] if grupo_faixa(f[0]["faixa"]) == "comum"]
        m = medir(filas, verdes[loc])
        r = resumo_local(loc, m)
        R["m"], R["r"], R["filas_comuns"] = m, r, filas
        nome = "Lankershim Blvd (Los Angeles, 2005)" if loc == "lankershim" else "Peachtree St (Atlanta, 2006)"
        lc, lg = R["lig"]
        print(f"### {nome}\n")
        print(f"- Filas paradas achadas (faixas comuns): **{len(filas)}**; com 4 ou mais carros: "
              f"{sum(1 for f in filas if len(f) >= 4)}; com 10 ou mais: {sum(1 for f in filas if len(f) >= 10)}.")
        print(f"- Ligações carro a carro: {lc} pelo campo Preceding e {lg} pela posição (reserva).")
        md, q1, q3 = r["atraso_md"]
        print(f"- Atraso de partida sobre o carro da frente (2ª posição em diante, {r['n_atraso']} casos): "
              f"mediana **{br(md)} s** (metade entre {br(q1)} e {br(q3)} s).")
        print(f"- Partidas longas (> 2 s depois do da frente): **{pct(r['longa'])}**.")
        if r["ritmo"] is not None:
            print(f"- Ritmo de partida (reta das posições 2 a 10, {r['n_ritmo']} carros): cada posição começa a andar "
                  f"**{br(r['ritmo'], 2)} s** depois da anterior, em média. Pela reta, o 10º anda "
                  f"{br(9 * r['ritmo'])} s depois do 1º.")
        if r["s"] is not None:
            print(f"- Intervalo de saturação (5ª a 15ª posição, {r['n_s']} intervalos): **{br(r['s'], 2)} s** "
                  f"(= {br(3600 / r['s'], 0)} carros por hora de verde por faixa).")
        else:
            print(f"- Intervalo de saturação: não deu para medir (só {r['n_s']} intervalos da 5ª posição em diante).")
        if r["perdido"] is not None:
            hs = ", ".join(br(h, 2) for h in r["medias"])
            print(f"- Tempo perdido inicial (HCM, desde a partida do 1º): **{br(r['perdido'], 2)} s** "
                  f"(intervalos médios das posições 1 a 4: {hs} s).")
        if r["onda_md"] is not None:
            print(f"- Onda de partida para trás: mediana de {r['n_ondas']} filas **{br(r['onda_md'], 1)} m/s "
                  f"({br(r['onda_md'] * 3.6, 0)} km/h)**; todas as filas juntas: {br(r['onda_pool'], 1)} m/s "
                  f"({br(r['onda_pool'] * 3.6, 0)} km/h).")
        tabela_posicoes(m, nome)
        print()
        pos = [p for p in range(1, MAX_POS + 1) if m["cruza"].get(p)]
        saida[loc] = {
            "posicao": pos,
            "n": [len(m["cruza"][p]) for p in pos],
            "atraso_mediana_s": [None if p == 1 else round(quartis(m["atraso"][p])[0], 2) for p in pos],
            "q1": [None if p == 1 else round(quartis(m["atraso"][p])[1], 2) for p in pos],
            "q3": [None if p == 1 else round(quartis(m["atraso"][p])[2], 2) for p in pos],
            "parte_mediana_s": [round(statistics.median(m["parte"][p]), 2) for p in pos],
            "cruza_linha_mediana_s": [round(statistics.median(m["cruza"][p]), 2) for p in pos],
            "intervalo_medio_s": [round(statistics.mean(m["intervalo"][p]), 2) for p in pos],
            "saturacao_s": None if r["s"] is None else round(r["s"], 2),
            "tempo_perdido_s": None if r["perdido"] is None else round(r["perdido"], 2),
            "onda_kmh": None if r["onda_md"] is None else round(r["onda_md"] * 3.6, 1),
            "onda_kmh_todas_juntas": None if r["onda_pool"] is None else round(r["onda_pool"] * 3.6, 1),
            "partidas_longas_fracao": None if r["longa"] is None else round(r["longa"], 3),
            "ritmo_partida_s": None if r["ritmo"] is None else round(r["ritmo"], 2),
            "n_filas": len(filas),
        }

    # por aproximação e faixa
    print("## Por aproximação e faixa\n")
    print("Cruzamentos numerados do sul (1) para o norte. Grupo de faixa: comum (1 a 9), baia à esquerda (11 em diante, 101), baia à direita (31 em diante).\n")
    print("| Local | Cruzamento | Sentido | Faixa | Filas | Maior fila | Atraso mediano sobre o da frente, s | Partidas longas | 10º cruza a linha (mediana), s |")
    print("|---|---|---|---|---|---|---|---|---|")
    for loc in ("lankershim", "peachtree"):
        grupos = defaultdict(list)
        for f in resultados[loc]["filas"]:
            grupos[(f[0]["cz"], f[0]["sentido"], f[0]["faixa"])].append(f)
        for (cz, s, fx), fl in sorted(grupos.items()):
            m = medir(fl)
            todos = [x for v in m["atraso"].values() for x in v]
            md = br(statistics.median(todos)) if todos else "—"
            lg = pct(sum(1 for x in todos if x > PARTIDA_LONGA) / len(todos)) if todos else "—"
            c10 = br(statistics.median(m["cruza"][10])) + f" (n={len(m['cruza'][10])})" if m["cruza"].get(10) else "—"
            nome_cz = f"{cz}" + (f" ({RUA_PEACHTREE[cz]} St)" if loc == "peachtree" else "")
            print(f"| {loc.capitalize()} | {nome_cz} | {NOME_SENTIDO[s]} | {fx} ({grupo_faixa(fx)}) | {len(fl)} | "
                  f"{max(len(f) for f in fl)} | {md} | {lg} | {c10} |")
    print()

    # semáforo de Peachtree
    print("## Semáforo de Peachtree: os arquivos de sinal batem com as partidas?\n")
    print("O pacote de Peachtree traz o início de cada verde (coluna BG_Thru) por cruzamento e sentido, em "
          "\"quadros\". A documentação não diz como esses quadros se alinham aos do arquivo de trajetórias. "
          "Testei: cada período das trajetórias contra cada arquivo de sinal, com quadro de 0,1 s ou de 0,05 s. "
          "A folga é \"partida do 1º carro - último verde antes dela\". Alinhamento claro = mediana entre 0,5 e 4 s "
          "e 3º quartil abaixo de 6 s.\n")
    print("| Período das trajetórias | Arquivo de sinal | Quadro | Filas | Folga mediana (Q1 a Q3), s |")
    print("|---|---|---|---|---|")
    for (pt, ps, esc, n, md, q1, q3) in testes:
        print(f"| {pt + 1} | {ps} | {br(esc / 10, 2)} s | {n} | {br(md)} ({br(q1)} a {br(q3)}) |")
    print()
    pv = None
    if mapa:
        arr = "; ".join(f"período {pt + 1} das trajetórias = arquivo {ps}, quadro de {br(esc / 10, 2)} s"
                        for pt, (ps, esc) in sorted(mapa.items()))
        print(f"**Resultado:** um único arranjo alinha em cada período ({arr}), sem deslocamento. "
              "Os quadros do sinal são os mesmos quadros das trajetórias. O alinhamento foi **deduzido dos dados**, "
              "não está escrito na documentação. Use com cautela.\n")
        Pm = resultados["peachtree"]["m"]
        rv = Pm["reacao_verde"]
        md, q1, q3 = quartis(rv)
        sv, perd_v, n_sv, medias_v = saturacao_e_perdido(Pm, "intervalo_v")
        pv = {"reacao": (md, q1, q3), "n": len(rv), "fora": Pm["fora_verde"], "s": sv, "perdido": perd_v,
              "medias": medias_v, "parte10": quartis(Pm["parte_v"].get(10, []))[0], "n10": len(Pm["parte_v"].get(10, []))}
        print("### Peachtree contado do verde (faixas comuns, só verde em frente)\n")
        print(f"- Filas com verde achado: {len(rv)}. Ficaram fora {Pm['fora_verde']} filas em que o 1º carro partiu mais "
              "de 10 s depois do verde (provavelmente parou já no verde).")
        print(f"- **1º carro começa a andar {br(md)} s depois do verde** (mediana; metade entre {br(q1)} e {br(q3)} s). "
              "Inclui a reação do motorista e o tempo para passar de 0,5 m/s.")
        if perd_v is not None:
            hs = ", ".join(br(h, 2) for h in medias_v)
            print(f"- Tempo perdido inicial (HCM, desde o verde): **{br(perd_v, 2)} s** "
                  f"(saturação {br(sv, 2)} s; intervalos médios das posições 1 a 4: {hs} s).")
        print()
        print("| Posição | Filas | Começa a andar, desde o verde: mediana (Q1 a Q3), s |")
        print("|---|---|---|")
        for p in range(1, MAX_POS + 1):
            v = Pm["parte_v"].get(p, [])
            if v:
                a, b, c = quartis(v)
                print(f"| {p}º | {len(v)} | {br(a)} ({br(b)} a {br(c)}) |")
        print()
        saida["peachtree"]["desde_o_verde"] = {
            "posicao": [p for p in range(1, MAX_POS + 1) if Pm["parte_v"].get(p)],
            "parte_mediana_s": [round(statistics.median(Pm["parte_v"][p]), 2) for p in range(1, MAX_POS + 1) if Pm["parte_v"].get(p)],
            "reacao_1o_mediana_s": round(md, 2),
            "tempo_perdido_s": None if perd_v is None else round(perd_v, 2),
            "aviso": "alinhamento do sinal deduzido dos dados, não documentado",
        }
    else:
        print(f"**Resultado:** {'nenhum arranjo' if not bons else 'o teste não deu um arranjo único'} passou. "
              "Por isso os números deste arquivo NÃO usam o semáforo: o \"verde\" é a partida do 1º carro. "
              "O tempo de reação do 1º motorista ao verde fica sem medida aqui.\n")

    # comparação
    print("## Comparação com os números que o projeto usa\n")
    L, P = resultados["lankershim"]["r"], resultados["peachtree"]["r"]
    Lm, Pm = resultados["lankershim"]["m"], resultados["peachtree"]["m"]

    def p10(m):
        return statistics.median(m["parte"][10]) if m["parte"].get(10) else None

    print("| Medida | Projeto (literatura ou simulação) | Lankershim (RUA REAL) | Peachtree (RUA REAL) |")
    print("|---|---|---|---|")
    print(f"| Tempo perdido inicial | 2,0 s (HCM) | {br(L['perdido'], 2)} s | {br(P['perdido'], 2)} s |")
    print(f"| Intervalo de saturação | cerca de 1,9 a 2,0 s | {br(L['s'], 2)} s | {br(P['s'], 2)} s |")
    print(f"| Atraso de partida mediano sobre o da frente | cerca de 1,0 s (reação medida no I-80 pelo projeto, em freadas) | "
          f"{br(L['atraso_md'][0])} s | {br(P['atraso_md'][0])} s |")
    print(f"| 10º carro começa a andar | 12,5 s depois do verde (simulação, cenário \"hoje\") | "
          f"{br(p10(Lm))} s depois do 1º (n={len(Lm['parte'].get(10, []))}) | {br(p10(Pm))} s depois do 1º (n={len(Pm['parte'].get(10, []))}) |")
    print(f"| Partidas longas (> 2 s) | — | {pct(L['longa'])} | {pct(P['longa'])} |")
    print(f"| Ritmo de partida por posição (reta, posições 2 a 10) | 1,09 a 1,25 s (estimativa da nota 01, usada para conferir a simulação) | "
          f"{br(L['ritmo'], 2)} s | {br(P['ritmo'], 2)} s |")
    if pv:
        est = pv["reacao"][0] + 9 * P["ritmo"]
        print(f"| 10º carro começa a andar, desde o verde, pela conta (1º ao verde + 9 x ritmo) | 12,5 s (simulação) | "
              f"não medido (sem sinal) | {br(est)} s (conta, não medida direta) |")
        print(f"| 1º carro começa a andar depois do verde | 1,5 s (estimativa usada na conta do 10º carro) | não medido (sem sinal) | "
              f"{br(pv['reacao'][0])} s (n={pv['n']}; sinal deduzido) |")
        print(f"| Tempo perdido inicial contado do verde | 2,0 s (HCM) | não medido (sem sinal) | {br(pv['perdido'], 2)} s (sinal deduzido) |")
        print(f"| 10º carro começa a andar, desde o verde | 12,5 s (simulação) | não medido (sem sinal) | "
              f"{br(pv['parte10'])} s (só {pv['n10']} filas) |")
    print()
    print("Cuidados na comparação:")
    print("- A simulação conta o 10º carro **desde o verde**. As linhas principais contam **desde a partida do 1º**. "
          "Para comparar, some a demora do 1º ao verde (medida só em Peachtree, com o sinal deduzido).")
    print("- A reação de 1,0 s do I-80 é de **freada** na rodovia. Aqui é **partida** de fila parada. São gestos diferentes.")
    print("- O tempo perdido do HCM conta do início do verde. As linhas principais contam da partida do 1º; "
          "por isso ficam menores. A linha \"contado do verde\" de Peachtree é a comparável.")
    print("- Poucas filas chegam à 10ª posição. Veja o n de cada número antes de usar.\n")

    # sensibilidade ao limiar de "parado"
    global V_PARADO
    print("## Sensibilidade ao limiar de \"parado\" (faixas comuns, desde a partida do 1º)\n")
    print("| Limiar | Local | Filas | Atraso mediano (Q1 a Q3), s | Partidas longas | Saturação, s | Tempo perdido, s | Onda, km/h | 10º começa a andar, s |")
    print("|---|---|---|---|---|---|---|---|---|")
    original = V_PARADO
    for vp in (0.3, 0.5, 1.0):
        V_PARADO = vp
        for loc in ("lankershim", "peachtree"):
            if vp == original:
                m, r = resultados[loc]["m"], resultados[loc]["r"]
                nf = len(resultados[loc]["filas_comuns"])
            else:
                carros = locais[loc]
                linhas = linhas_de_parada(carros, {1, 2, 3, 4, 5})
                fl, _, _ = montar_filas(episodios(carros, linhas, SEMAFORO[loc]))
                fl = [f for f in fl if grupo_faixa(f[0]["faixa"]) == "comum"]
                m = medir(fl)
                r = resumo_local(loc, m)
                nf = len(fl)
            md, q1, q3 = r["atraso_md"]
            p10 = statistics.median(m["parte"][10]) if m["parte"].get(10) else None
            print(f"| {br(vp, 1)} m/s | {loc.capitalize()} | {nf} | {br(md)} ({br(q1)} a {br(q3)}) | {pct(r['longa'])} | "
                  f"{br(r['s'], 2)} | {br(r['perdido'], 2)} | {br(None if r['onda_md'] is None else r['onda_md'] * 3.6, 0)} | {br(p10)} |")
    V_PARADO = original
    print("\nO atraso mediano, a saturação e a onda mudam pouco. O tempo perdido muda bastante: ele é uma soma de "
          "pequenas diferenças e depende de onde se marca a partida. Trate o tempo perdido como faixa, não como número exato.\n")

    print("## Limites\n")
    print("- Só duas avenidas dos EUA, 30 min cada, em 2005 e 2006. Carros, motoristas e regras de lá. **Não é o Brasil.**")
    print("- Usei todos os dados dos dois locais na rua principal (sentidos norte e sul). As ruas que cruzam ficaram de fora: "
          "a coordenada Local_Y não acompanha o movimento delas.")
    print("- A filmagem tem erro de posição de cerca de 0,6 m (lado) e 1,2 m (ao longo da via), segundo a documentação de "
          "Lankershim. A velocidade tem tremor; a média de 0,5 s ajuda, mas o instante de partida tem erro de alguns décimos de segundo.")
    print("- A linha de parada é a borda da zona do cruzamento do NGSIM, não a faixa pintada. Isso desloca todos os "
          "cruzamentos da linha por igual; os intervalos entre carros quase não mudam.")
    print("- Filas longas são raras: a área filmada entre cruzamentos é curta (às vezes menos de 150 m). Posições altas têm poucos casos; veja a coluna \"Filas\".")
    print("- Sem o sinal, o 1º carro não tem atraso medido. Carros que entram na fila depois que ela já começou a andar "
          "não contam (precisam ter estado parados junto com o da frente).")
    print("- Filas em baias de conversão à esquerda podem esperar brecha no fluxo contrário; por isso ficam fora das tabelas principais.")
    print("- Em Peachtree, o ângulo forte das câmeras fez o próprio NGSIM juntar algumas faixas nas contagens por movimento "
          "(relatório de análise de dados). A faixa de cada carro lá é menos confiável.")
    print("- Peachtree com semáforo: o alinhamento entre os arquivos de sinal e as trajetórias foi deduzido dos dados. "
          "Filas em que o 1º carro partiu mais de 10 s depois do verde ficaram fora dessa parte.")
    print("- O limiar de 0,5 m/s define \"parado\" e \"andando\". A tabela de sensibilidade mostra o efeito de 0,3 e 1,0 m/s.")

    saida["fonte"] = ("NGSIM Vehicle Trajectories and Supporting Data, USDOT, data.transportation.gov id 8ect-6jqj, "
                      "acesso 11/12/2026, CC BY-SA 3.0")
    saida["definicao_verde"] = "partida do 1º carro da fila (arquivo de trajetórias não traz o semáforo)"
    saida["marcacao"] = "RUA REAL"
    with open(saida_json, "w", encoding="utf-8") as f:
        json.dump(saida, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
