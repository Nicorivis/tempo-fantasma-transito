"""Distância em segundos entre carros andando, na rodovia I-80 do NGSIM (Emeryville, Califórnia, abril de 2005),
base do Departamento de Transportes dos EUA (licença CC BY-SA 3.0, citar a fonte).

Serve para calibrar o modelo da estrada (simulador/estrada.js): a que distância os motoristas reais andam
quando o trânsito está carregado mas ainda andando, e a que velocidade.

Mede, na faixa 3, para cada carro com carro à frente, andando entre vmin e vmax sem frear nem acelerar forte:
espaço livre (do para-choque dele ao para-choque de trás do da frente) dividido pela velocidade dele.

Uso: python -I -X utf8 analises/ngsim_distancias.py dados-brutos/ngsim > docs/dados/ngsim-distancias.md
Os arquivos baixados não vão para o Git.
"""
import importlib.util
import statistics
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent


def quartis(v):
    """1º quartil, mediana e 3º quartil."""
    q = statistics.quantiles(v, n=4, method="inclusive")
    return (q[0], statistics.median(v), q[2])


def distancias_em_segundos(carros, vmin, vmax, acel_max=0.5):
    """Distância em segundos de cada ponto (a cada 0,1 s) em que o carro anda entre vmin e vmax (m/s), com
    |aceleração| até acel_max e carro à frente gravado no mesmo instante. carros: id -> [(t, y, v, a, frente, comp)]."""
    porId = {vid: {round(t, 1): (y, comp) for (t, y, v, a, f, comp) in traj} for vid, traj in carros.items()}
    ts = []
    for vid, traj in carros.items():
        for (t, y, v, a, frente, comp) in traj:
            if not (vmin <= v <= vmax) or abs(a) > acel_max or frente not in porId:
                continue
            f = porId[frente].get(round(t, 1))
            if f is None:
                continue
            espaco = f[0] - f[1] - y
            if espaco > 0:
                ts.append(espaco / v)
    return ts


def br(x, casas=1):
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def main(pasta):
    spec = importlib.util.spec_from_file_location("ondas", AQUI / "ngsim_ondas.py")
    ondas = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ondas)
    carros = ondas.ler(pasta)
    print("## Distância em segundos entre carros andando (NGSIM I-80)")
    print()
    print("Fonte: U.S. DOT, Next Generation Simulation (NGSIM) Vehicle Trajectories, I-80, Emeryville (Califórnia), "
          "13/04/2005; licença CC BY-SA 3.0. Faixa 3. RUA REAL (trajetórias transcritas de vídeo). "
          "Gerado por `analises/ngsim_distancias.py`.")
    print()
    print("Distância em segundos: espaço livre até o para-choque de trás do da frente, dividido pela velocidade. "
          "Só pontos sem freada nem arrancada forte (aceleração entre -0,5 e +0,5 m/s²).")
    print()
    print("| Velocidade | Pontos (a cada 0,1 s) | 1º quartil | Mediana | 3º quartil |")
    print("|---|---|---|---|---|")
    for (a, b) in [(20, 30), (30, 40), (40, 55)]:
        ts = distancias_em_segundos(carros, a / 3.6, b / 3.6)
        if len(ts) < 100:
            print(f"| {a} a {b} km/h | {len(ts)} | poucos pontos | | |")
            continue
        q1, md, q3 = quartis(ts)
        print(f"| {a} a {b} km/h | {br(len(ts), 0)} | {br(q1, 2)} s | {br(md, 2)} s | {br(q3, 2)} s |")
    print()
    print("Limites: um só trecho de cerca de 500 m, três períodos de 15 min à tarde, em 2005, nos EUA. "
          "A posição do NGSIM tem ruído conhecido. Não é o Brasil.")


if __name__ == "__main__":
    main(sys.argv[1])
