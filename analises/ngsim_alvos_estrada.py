"""Alvos da I-80 para calibrar o modelo da estrada (simulador/estrada.js, HDM em anel).

Base: NGSIM I-80, Emeryville (Califórnia), 13/04/2005, U.S. DOT, licença CC BY-SA 3.0 (citar a fonte). Faixa 3.
RUA REAL (trajetórias transcritas de vídeo, com ruído de posição conhecido). Um trecho de cerca de 500 m, nos EUA:
não é o Brasil.

Mede (junta o que antes estava em rascunhos ngsim_extra.py, ngsim_espacos.py, ngsim_cauda.py e alvo_periodo.py),
com a leitura de ngsim_ondas.ler (ids reusados separados desde 15/12/2026):
1. por período: densidade (carros/km), velocidade média nas células de 20 m x 2 s, velocidade da onda de freada,
   fração dos carros que quase param (de mais de 30 km/h a menos de 5 km/h), bruta e com a velocidade suavizada
   em 1 s, para todos os carros e só para os que cruzam o trecho inteiro;
2. comprimento dos carros (média e mediana);
3. s0 e T: reta da mediana do espaço livre contra a velocidade (5 a 65 km/h, sem freada nem arrancada forte);
4. distância em segundos por faixa de velocidade: quartis e a cauda de baixo (percentis 1, 5 e 10);
5. trecho visto: quanto da pista se vê de quem cruza o trecho (mediana e quartis, em m).

Uso: python -I -X utf8 analises/ngsim_alvos_estrada.py dados-brutos/ngsim > docs/dados/ngsim-alvos-estrada.json
Os arquivos baixados não vão para o Git.
"""
import importlib.util
import json
import statistics
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
BAIXO, ALTO = 5 / 3.6, 30 / 3.6  # m/s: "quase parou" e "andava"
FAIXAS = [(20, 30), (30, 40), (40, 55)]  # km/h


def _carregar(nome):
    spec = importlib.util.spec_from_file_location(nome, AQUI / f"{nome}.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def suavizar(vs, n):
    """Média móvel centrada de 2n+1 amostras (menos nas pontas)."""
    out = []
    for i in range(len(vs)):
        a, b = max(0, i - n), min(len(vs), i + n + 1)
        out.append(sum(vs[a:b]) / (b - a))
    return out


def quase_parou(vs, baixo=BAIXO, alto=ALTO):
    """O carro passou de mais de 'alto' a menos de 'baixo' (m/s) em algum momento."""
    return bool(vs) and min(vs) < baixo and max(vs) > alto


def cruza_trecho(ys, inicio=50.0, fim=470.0):
    """A trajetória começa antes de 'inicio' e termina depois de 'fim' (m): cruzou o trecho inteiro."""
    return bool(ys) and ys[0] < inicio and ys[-1] > fim


# A separação dos ids reusados mora em ngsim_ondas (a leitura de todas as análises da I-80); fica aqui o mesmo nome.
separar_ids_reusados = _carregar("ngsim_ondas").separar_ids_reusados


def trecho_visto(trajs, inicio=50.0, fim=470.0):
    """Quanto da pista se vê de quem cruza o trecho: y final menos y inicial (m), dos que cruzam. Devolve a mediana,
    os quartis e quantos cruzam (o modelo usa a mediana como comprimento do trecho das quase paradas)."""
    ds = sorted(tr[-1][1] - tr[0][1] for tr in trajs if cruza_trecho([p[1] for p in tr], inicio, fim))
    if not ds:
        return None
    return {"mediana": round(statistics.median(ds), 1), "p25": round(quantil(ds, 0.25), 1),
            "p75": round(quantil(ds, 0.75), 1), "cruzam": len(ds)}


def quantil(ordenados, p):
    """Quantil simples (posição p·(n-1), sem interpolação), como nos rascunhos da calibração."""
    return ordenados[int(p * (len(ordenados) - 1))]


def resumo_s0_T(s0, T, faixas):
    """s0 e T da reta, arredondados como o modelo usa, e o T medido com 3 casas: o "hoje" da estrada
    é muito sensível a T (docs/dados/estrada-calibracao.md, sensibilidade ao T)."""
    return {"s0": round(s0, 2), "T": round(T, 2), "T_sem_arredondar": round(T, 3), "faixas_5kmh": faixas}


def reta(xs, ys):
    """Mínimos quadrados y = a + b·x. Devolve (a, b)."""
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return my - b * mx, b


def fracoes_quase(trajs, amostras_suave=5):
    """trajs: lista de trajetórias [(t, y, v, ...)]. Fração que quase para: bruta e suavizada (±amostras_suave,
    a 0,1 s por amostra: 5 = 1 s), para todos e só para os que cruzam o trecho."""
    cont = {"bruto_todos": [0, 0], "suave_todos": [0, 0], "bruto_cruzam": [0, 0], "suave_cruzam": [0, 0]}
    for tr in trajs:
        vs = [p[2] for p in tr]
        ys = [p[1] for p in tr]
        cruza = cruza_trecho(ys)
        for nome, vv in (("bruto", vs), ("suave", suavizar(vs, amostras_suave))):
            q = quase_parou(vv)
            for grupo in (("todos", "cruzam") if cruza else ("todos",)):
                c = cont[f"{nome}_{grupo}"]
                c[0] += q
                c[1] += 1
    return {k: (round(c[0] / c[1], 3) if c[1] else None) for k, c in cont.items()} | {"carros": cont["bruto_todos"][1], "cruzam": cont["bruto_cruzam"][1]}


def main(pasta):
    N = _carregar("ngsim_ondas")
    D = _carregar("ngsim_distancias")
    car = N.ler(pasta)
    out = {"fonte": "NGSIM I-80, Emeryville (EUA), 13/04/2005, faixa 3; U.S. DOT, CC BY-SA 3.0. RUA REAL.",
           "gerado_por": "analises/ngsim_alvos_estrada.py", "periodos": [],
           "leitura": ("A base reusa o vehicle_id entre as gravações: o mesmo número volta, outro carro, mais de 5 min "
                       "depois. Desde 15/12/2026, ngsim_ondas.ler separa esses carros (quebra a trajetória onde o tempo "
                       "pula mais de 5 min), guarda todas as linhas e liga o carro da frente ao da mesma gravação. "
                       "Antes, a leitura juntava os carros num só e descartava 11.246 linhas; os alvos antigos eram "
                       "32,7% (A) e 34,1% (B) de quase paradas.")}
    y0, y1 = 30.0, 400.0
    for (t0, t1) in N.periodos(car):
        ids = [k for k, tr in car.items() if t0 <= tr[0][0] <= t1]
        cont = {}
        for k in ids:
            for (t, y, v, a, p, c) in car[k][::10]:
                if y0 <= y < y1:
                    cont[round(t)] = cont.get(round(t), 0) + 1
        dens = statistics.mean(cont.get(t, 0) for t in range(int(t0 + 60), int(t1))) / ((y1 - y0) / 1000)
        m = N.mapa({k: car[k] for k in ids}, t0, t1 + 60)
        ondas = N.velocidade_da_onda(m)
        out["periodos"].append({
            "minutos": round((t1 - t0) / 60),
            "carros": len(ids),
            "densidade": round(dens, 1),
            "vCelulas": round(3.6 * statistics.mean(m.values()), 1),
            "onda": statistics.median(ondas) if ondas else None,
            "ondas": len(ondas),
            "quase": fracoes_quase([car[k] for k in ids]),
            "trecho_visto": trecho_visto([car[k] for k in ids]),
        })
    out["trecho_visto"] = trecho_visto(list(car.values()))
    comp = sorted(tr[0][5] for tr in car.values())
    out["comprimento"] = {"media": round(statistics.mean(comp), 2), "mediana": round(statistics.median(comp), 2),
                          "acima_de_7m": round(sum(c > 7 for c in comp) / len(comp), 3)}
    # s0 e T: mediana do espaço livre por faixa de 5 km/h
    porId = {vid: {round(t, 1): (y, c) for (t, y, v, a, f, c) in tr} for vid, tr in car.items()}
    faixas = {}
    for vid, tr in car.items():
        for (t, y, v, a, f, c) in tr[::5]:
            if f not in porId or abs(a) > 0.5:
                continue
            g = porId[f].get(round(t, 1))
            if g is None:
                continue
            s = g[0] - g[1] - y
            if s > 0:
                faixas.setdefault(int(v * 3.6 // 5), []).append(s)
    xs, ys = [], []
    for b in sorted(faixas):
        if 1 <= b <= 12 and len(faixas[b]) >= 200:
            xs.append((5 * b + 2.5) / 3.6)
            ys.append(statistics.median(faixas[b]))
    s0, T = reta(xs, ys)
    out["s0_T"] = resumo_s0_T(s0, T, len(xs))
    out["distancia_segundos"] = []
    for (a, b) in FAIXAS:
        ts = sorted(D.distancias_em_segundos(car, a / 3.6, b / 3.6))
        out["distancia_segundos"].append({"faixa_kmh": [a, b], "pontos": len(ts),
                                          **{f"p{int(p * 100)}": round(quantil(ts, p), 2) for p in (0.01, 0.05, 0.10, 0.25, 0.5, 0.75)}})
    return out


if __name__ == "__main__":
    print(json.dumps(main(sys.argv[1]), ensure_ascii=False, indent=1))
