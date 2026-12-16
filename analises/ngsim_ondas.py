"""Onda de freada real: trajetórias de carros na rodovia I-80 (Emeryville, Califórnia, abril de 2005),
base NGSIM do Departamento de Transportes dos EUA (licença CC BY-SA 3.0, citar a fonte).

O que mede, na faixa 3:
1. a velocidade média em cada trecho de 20 m e em cada 2 s (o "mapa" do trânsito ao longo do tempo);
2. a velocidade com que as ondas de freada andam para trás (km/h), pela correlação entre trechos;
3. quantos carros chegaram a quase parar (abaixo de 5 km/h) e com que frequência;
4. o tempo de reação dos motoristas: quanto tempo depois de o carro da frente começar a frear o de trás começa;
5. (15/12/2026) por período, quantos carros quase param com a velocidade bruta e com a velocidade suavizada em 1 s,
   para todos os carros e só para os que cruzam o trecho inteiro (a mesma conta de
   dados-brutos/estrada-freio/juiz/alvo_periodo.py, que achou o alvo bruto inflado pelo ruído).

Uso: python -I analises/ngsim_ondas.py dados-brutos/ngsim > docs/dados/ngsim.md
Os arquivos baixados não vão para o Git.
"""
import csv
import glob
import statistics
import sys
from collections import defaultdict

PE = 0.3048  # pé em metros
BAIXO, ALTO = 5 / 3.6, 30 / 3.6  # m/s: "quase parou" e "andava"


def br(x, casas=0):
    """Número no jeito brasileiro: vírgula decimal, ponto de milhar."""
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def separar_ids_reusados(por_id, salto=300.0):
    """por_id: vehicle_id -> linhas (t, ...). A base da I-80 reusa o vehicle_id entre as gravações de 15 min: o mesmo
    número volta a aparecer, outro carro, mais de 5 min depois. Quebra a trajetória onde o tempo pula mais de 'salto'
    segundos; o primeiro pedaço fica com o id, os outros ganham '#1', '#2'..."""
    out = {}
    for vid, linhas in por_id.items():
        linhas = sorted(linhas)
        pedaco, ini = 0, 0
        for i in range(1, len(linhas) + 1):
            if i == len(linhas) or linhas[i][0] - linhas[i - 1][0] > salto:
                out[vid if pedaco == 0 else f"{vid}#{pedaco}"] = linhas[ini:i]
                pedaco, ini = pedaco + 1, i
    return out


def religar_frente(carros):
    """Depois de separar os ids reusados, o 'preceding' de cada linha ainda é o vehicle_id cru. Troca pelo pedaço
    (id, id#1, ...) que estava gravado naquele instante; se nenhum pedaço cobre o instante, fica o id. Muda no lugar."""
    pedacos = defaultdict(list)  # id cru -> [(t0, t1, chave)]
    for k, tr in carros.items():
        pedacos[k.split("#")[0]].append((tr[0][0], tr[-1][0], k))
    for k, tr in carros.items():
        for i, (t, y, v, a, f, c) in enumerate(tr):
            ps = pedacos.get(f)
            if not ps or len(ps) == 1:
                continue
            chave = next((p[2] for p in ps if p[0] <= t <= p[1]), f)
            if chave != f:
                tr[i] = (t, y, v, a, chave, c)
    return carros


def ler(pasta):
    """vehicle_id (separado: '7', '7#1'...) -> [(t, y, v, a, preceding, comprimento)], em ordem de tempo.
    Correção de 15/12/2026: antes, a leitura juntava num só os carros diferentes que a base grava com o mesmo
    vehicle_id em gravações diferentes e descartava as linhas da segunda gravação quando (vehicle_id, frame_id)
    repetia (11.246 linhas). Agora separa os ids reusados (salto de mais de 5 min), guarda todas as linhas, tira só
    o instante repetido dentro do mesmo carro e liga o 'preceding' ao carro da mesma gravação."""
    por_id = defaultdict(list)
    for arq in sorted(glob.glob(pasta + "/parte_*.csv")):
        with open(arq, encoding="utf-8", newline="") as f:
            for l in csv.DictReader(f):
                t = int(l["global_time"]) / 1000.0
                por_id[l["vehicle_id"]].append((t, float(l["local_y"]) * PE, float(l["v_vel"]) * PE, float(l["v_acc"]) * PE, l["preceding"], float(l["v_length"]) * PE))
    carros = {}
    for k, tr in separar_ids_reusados(por_id).items():
        unicas, visto = [], set()
        for p in tr:
            if round(p[0], 1) not in visto:
                visto.add(round(p[0], 1))
                unicas.append(p)
        carros[k] = unicas
    return religar_frente(carros)


def periodos(carros):
    """A I-80 do NGSIM tem três gravações de 15 min. Separa pelo intervalo entre os horários."""
    inicios = sorted(v[0][0] for v in carros.values())
    grupos, atual = [], [inicios[0]]
    for t in inicios[1:]:
        if t - atual[-1] > 300:
            grupos.append((atual[0], atual[-1]))
            atual = [t]
        else:
            atual.append(t)
    grupos.append((atual[0], atual[-1]))
    return grupos


def mapa(carros, t0, t1, dx=20.0, dt=2.0):
    soma = defaultdict(float)
    cont = defaultdict(int)
    for traj in carros.values():
        for (t, y, v, a, p, c) in traj[::5]:  # a cada 0,5 s
            if t0 <= t < t1:
                k = (int((t - t0) // dt), int(y // dx))
                soma[k] += v
                cont[k] += 1
    return {k: soma[k] / cont[k] for k in soma}


def velocidade_da_onda(m, dx=20.0, dt=2.0):
    """Para cada par de trechos vizinhos, acha o atraso (em passos de dt) que melhor alinha as velocidades.
    Onda para trás: o trecho de trás repete o de frente alguns segundos depois."""
    trechos = sorted({k[1] for k in m})
    tempos = sorted({k[0] for k in m})
    estimativas = []
    for x in trechos:
        x2 = x + 3  # 60 m à frente
        if x2 not in trechos:
            continue
        a = [m.get((t, x2)) for t in tempos]
        b = [m.get((t, x)) for t in tempos]
        melhor, melhor_c = None, -2
        for atraso in range(0, 15):
            pares = [(a[i], b[i + atraso]) for i in range(len(tempos) - atraso) if a[i] is not None and b[i + atraso] is not None]
            if len(pares) < 60:
                continue
            xa = [p[0] for p in pares]
            xb = [p[1] for p in pares]
            if statistics.pstdev(xa) < 0.5 or statistics.pstdev(xb) < 0.5:
                continue
            c = statistics.correlation(xa, xb)
            if c > melhor_c:
                melhor_c, melhor = c, atraso
        if melhor and melhor_c > 0.6:
            estimativas.append((3 * dx) / (melhor * dt) * 3.6)  # km/h, para trás
    return estimativas


def reacoes(carros):
    """Tempo entre o carro da frente começar uma freada clara e o de trás começar a frear.
    Freada clara: aceleração abaixo de -1,5 m/s² depois de 2 s sem frear (filtra ruído da transcrição)."""
    porId = {}
    for vid, traj in carros.items():
        porId[vid] = {round(t, 1): (v, a) for (t, y, v, a, p, c) in traj}
    tempos = []
    for vid, traj in carros.items():
        for i in range(20, len(traj) - 40):
            t, y, v, a, frente, c = traj[i]
            if frente in ("0", "", None) or frente not in porId:
                continue
            f = porId[frente]
            t1 = round(t, 1)
            if t1 not in f:
                continue
            # o da frente começa a frear agora
            if f[t1][1] < -1.5 and all(f.get(round(t1 - 0.1 * k, 1), (0, 0))[1] > -0.5 for k in range(5, 20)) and v > 3:
                for k in range(1, 40):
                    tk = round(t1 + 0.1 * k, 1)
                    proprio = porId[vid].get(tk)
                    if proprio and proprio[1] < -1.0:
                        tempos.append(0.1 * k)
                        break
    return tempos


def suavizar(vs, n):
    """Média móvel centrada de 2n+1 amostras (menos nas pontas). A 0,1 s por amostra, n = 5 é 1 s."""
    out = []
    for i in range(len(vs)):
        a, b = max(0, i - n), min(len(vs), i + n + 1)
        out.append(sum(vs[a:b]) / (b - a))
    return out


def quase_param_por_periodo(carros, grupos, amostras_suave=5, inicio=50.0, fim=470.0):
    """Para cada período (t0, t1) de 'grupos': (quase param, carros) com a velocidade bruta e suavizada, para todos e
    só para os que cruzam o trecho (começam antes de 'inicio' e terminam depois de 'fim', em m). Quase parar: passar
    de mais de 30 km/h a menos de 5 km/h. O carro fica no período em que aparece pela primeira vez."""
    out = [{k: [0, 0] for k in ("bruto_todos", "suave_todos", "bruto_cruzam", "suave_cruzam")} for _ in grupos]
    for traj in carros.values():
        t_ini = traj[0][0]
        g = next((i for i, (t0, t1) in enumerate(grupos) if t0 <= t_ini <= t1), None)
        if g is None:
            continue
        vs = [p[2] for p in traj]
        cruza = traj[0][1] < inicio and traj[-1][1] > fim
        for nome, vv in (("bruto", vs), ("suave", suavizar(vs, amostras_suave))):
            q = min(vv) < BAIXO and max(vv) > ALTO
            for grupo in (("todos", "cruzam") if cruza else ("todos",)):
                c = out[g][f"{nome}_{grupo}"]
                c[0] += q
                c[1] += 1
    return [{k: tuple(v) for k, v in d.items()} for d in out]


def buracos(carros, limite=2.0, inicio=50.0, fim=470.0):
    """Carros com buraco de tempo de mais de 'limite' s entre dois pontos seguidos (na I-80, o carro sai da faixa 3 e
    volta, com o mesmo comprimento), e quantos deles contam como 'cruzam o trecho' (a conta os trata como contínuos)."""
    ids = sorted(k for k, tr in carros.items() if any(tr[i][0] - tr[i - 1][0] > limite + 1e-6 for i in range(1, len(tr))))
    cruzam = sum(1 for k in ids if carros[k][0][1] < inicio and carros[k][-1][1] > fim)
    return {"carros": len(ids), "cruzam": cruzam, "ids": ids}


def linha_quase_param(nome, r):
    """Uma linha do relatório para um período: bruto e suavizado, todos e só quem cruza o trecho."""
    pc = lambda c: f"{br(100 * c[0] / c[1], 1)}% ({c[0]} de {c[1]})" if c[1] else "sem carros"
    return (f"- Quase param, {nome} (medida de 15/12/2026): todos os carros, velocidade bruta {pc(r['bruto_todos'])}, "
            f"suavizada em 1 s {pc(r['suave_todos'])}; só os que cruzam o trecho inteiro, bruta {pc(r['bruto_cruzam'])}, "
            f"suavizada em 1 s {pc(r['suave_cruzam'])}.")


def main(pasta):
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    carros = ler(pasta)
    n_pontos = sum(len(v) for v in carros.values())
    print("## Ondas de freada medidas numa rodovia real (NGSIM I-80)")
    print()
    print("Fonte: U.S. DOT, Next Generation Simulation (NGSIM) Vehicle Trajectories, I-80, Emeryville (Califórnia), 13/04/2005; licença CC BY-SA 3.0. Baixado pela API do portal data.transportation.gov em 10/12/2026. Faixa 3 (uma faixa comum, sem ser a exclusiva). RUA REAL (trajetórias transcritas de vídeo, com ruído conhecido na aceleração).")
    print()
    print(f"- Veículos na faixa: {len(carros)}; pontos de trajetória (a cada 0,1 s): {br(n_pontos)}. Leitura corrigida em 15/12/2026: a base reusa o número do veículo entre as gravações; agora cada carro é separado (antes eram 982 veículos e 708.586 pontos, com carros diferentes juntos num só).")
    gr = periodos(carros)
    todas = []
    for (t0, t1) in gr:
        m = mapa(carros, t0, t1 + 60)
        ondas = velocidade_da_onda(m)
        todas += ondas
        vs = list(m.values())
        lentos = sum(1 for v in vs if v < 15 / 3.6)
        print(f"- Período de {br((t1 - t0) / 60)} min: velocidade média nas células {br(3.6 * statistics.mean(vs))} km/h; {br(100 * lentos / len(vs))}% das células (20 m x 2 s) abaixo de 15 km/h.")
    if todas:
        print(f"- Velocidade das ondas de freada, andando para trás: mediana {br(statistics.median(todas))} km/h (de {br(min(todas))} a {br(max(todas))} km/h em {len(todas)} pares de trechos; os valores altos vêm de pares com pouca variação).")
    quase = 0
    for traj in carros.values():
        if any(v < 5 / 3.6 for (t, y, v, a, p, c) in traj) and any(v > 30 / 3.6 for (t, y, v, a, p, c) in traj):
            quase += 1
    print(f"- Carros que andaram acima de 30 km/h e, no mesmo trecho de cerca de 500 m, chegaram a quase parar (abaixo de 5 km/h): {quase} de {len(carros)} ({br(100 * quase / len(carros))}%). Conta bruta: o ruído da velocidade transcrita do vídeo a infla (veja a linha abaixo).")
    for (t0, t1), r in zip(gr, quase_param_por_periodo(carros, gr)):
        print(linha_quase_param(f"período de {br((t1 - t0) / 60)} min", r))
    b = buracos(carros)
    if b["carros"]:
        sem = quase_param_por_periodo({k: v for k, v in carros.items() if k not in set(b["ids"])}, gr)
        pc = lambda c: f"{br(100 * c[0] / c[1], 1)}%" if c[1] else "sem carros"
        print(f"- Buracos de tempo dentro de um mesmo carro (mais de 2 s sem pontos, achado da revisão de 15/12/2026): {b['carros']} carros, {b['cruzam']} deles contados entre os que cruzam o trecho. O comprimento não muda no buraco: parece o carro saindo da faixa 3 e voltando (INFERÊNCIA). As contas acima tratam essas trajetórias como contínuas; sem esses carros, quase param (suavizado, só quem cruza) daria {' e '.join(pc(r['suave_cruzam']) for r in sem)}.")
    vistos = sorted(tr[-1][1] - tr[0][1] for tr in carros.values() if tr[0][1] < 50 and tr[-1][1] > 470)
    if vistos:
        print(f"- Quem cruza o trecho inteiro é visto em {br(statistics.median(vistos))} m de pista (mediana, {len(vistos)} carros). O modelo da estrada conta as quase paradas em trechos desse comprimento.")
    print("- Por que suavizar: um só ponto de velocidade errado no NGSIM basta para um carro \"quase parar\" na conta bruta. Com a velocidade suavizada em 1 s (média de 11 amostras), a fração cai. O modelo da estrada conta passagens completas pelo trecho, por isso o alvo comparável é o dos carros que cruzam o trecho, suavizado. Achado da avaliação dos modelos (juiz) de 15/12/2026.")
    r = reacoes(carros)
    if r:
        r.sort()
        q = lambda p: r[int(p * (len(r) - 1))]
        print(f"- Tempo entre o carro da frente começar uma freada clara e o de trás começar a frear: mediana {br(statistics.median(r), 1)} s (metade dos casos entre {br(q(0.25), 1)} e {br(q(0.75), 1)} s; {br(len(r))} casos).")
    print()
    print("Limites: um só trecho de cerca de 500 m, três períodos de 15 min à tarde, em 2005, nos EUA. A aceleração do NGSIM tem ruído conhecido; por isso o tempo de reação usa só freadas claras e é uma aproximação. Não é o Brasil.")
    print()


if __name__ == "__main__":
    main(sys.argv[1])
