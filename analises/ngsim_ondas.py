"""Onda de freada real: trajetórias de carros na rodovia I-80 (Emeryville, Califórnia, abril de 2005),
base NGSIM do Departamento de Transportes dos EUA (licença CC BY-SA 3.0, citar a fonte).

O que mede, na faixa 3:
1. a velocidade média em cada trecho de 20 m e em cada 2 s (o "mapa" do trânsito ao longo do tempo);
2. a velocidade com que as ondas de freada andam para trás (km/h), pela correlação entre trechos;
3. quantos carros chegaram a quase parar (abaixo de 5 km/h) e com que frequência;
4. o tempo de reação dos motoristas: quanto tempo depois de o carro da frente começar a frear o de trás começa.

Uso: python -I analises/ngsim_ondas.py dados-brutos/ngsim > docs/dados/ngsim.md
Os arquivos baixados não vão para o Git.
"""
import csv
import glob
import statistics
import sys
from collections import defaultdict

PE = 0.3048  # pé em metros


def br(x, casas=0):
    """Número no jeito brasileiro: vírgula decimal, ponto de milhar."""
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def ler(pasta):
    carros = defaultdict(list)  # vehicle_id -> [(t, y, v, a, preceding, comprimento)]
    vistos = set()
    for arq in sorted(glob.glob(pasta + "/parte_*.csv")):
        with open(arq, encoding="utf-8", newline="") as f:
            for l in csv.DictReader(f):
                chave = (l["vehicle_id"], l["frame_id"])
                if chave in vistos:
                    continue
                vistos.add(chave)
                t = int(l["global_time"]) / 1000.0
                carros[l["vehicle_id"]].append((t, float(l["local_y"]) * PE, float(l["v_vel"]) * PE, float(l["v_acc"]) * PE, l["preceding"], float(l["v_length"]) * PE))
    for v in carros.values():
        v.sort()
    return carros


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


def main(pasta):
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    carros = ler(pasta)
    n_pontos = sum(len(v) for v in carros.values())
    print("## Ondas de freada medidas numa rodovia real (NGSIM I-80)")
    print()
    print("Fonte: U.S. DOT, Next Generation Simulation (NGSIM) Vehicle Trajectories, I-80, Emeryville (Califórnia), 13/04/2005; licença CC BY-SA 3.0. Baixado pela API do portal data.transportation.gov em 10/12/2026. Faixa 3 (uma faixa comum, sem ser a exclusiva). RUA REAL (trajetórias transcritas de vídeo, com ruído conhecido na aceleração).")
    print()
    print(f"- Veículos na faixa: {len(carros)}; pontos de trajetória (a cada 0,1 s): {br(n_pontos)}.")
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
    print(f"- Carros que andaram acima de 30 km/h e, no mesmo trecho de cerca de 500 m, chegaram a quase parar (abaixo de 5 km/h): {quase} de {len(carros)} ({br(100 * quase / len(carros))}%).")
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
