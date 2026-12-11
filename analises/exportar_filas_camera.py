"""Exporta filas reais do NGSIM (avenidas com semáforo) para a tela "câmera real ao lado do simulado".

Usa as funções de analises/ngsim_semaforo.py (mesma detecção de fila e de partida, mesmos limiares).
Escolhe as filas mais longas das faixas comuns e guarda, para cada uma, as trajetórias de todos os carros
da mesma aproximação numa janela de tempo, em relação à linha de parada.

- Peachtree (Atlanta, 2006): o verde vem dos arquivos de troca de sinal (alinhados em ngsim_semaforo.py).
- Lankershim (Los Angeles, 2005): não há tempo de sinal; o verde é ESTIMADO como a partida do 1º carro menos
  2,0 s (mediana medida em Peachtree). A tela diz isso.

Uso, na raiz do projeto:
  python -I analises/exportar_filas_camera.py dados-brutos/ngsim-semaforo simulador/filas-reais.js
Saída: um .js com `window.FILAS_REAIS = {...}` (abre por file:// sem servidor). RUA REAL, CC BY-SA 3.0 (USDOT).
"""
import importlib.util
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ngsim_semaforo", os.path.join(AQUI, "ngsim_semaforo.py"))
ng = importlib.util.module_from_spec(spec)  # type: ignore[arg-type]
spec.loader.exec_module(ng)  # type: ignore[union-attr]

ANTES, DEPOIS = 4.0, 32.0      # s em volta do verde
PASSO = 0.2                     # s entre amostras guardadas
D_MIN, D_MAX = -40.0, 170.0     # m em relação à linha (positivo = antes da linha)
REACAO_1O_ESTIMADA = 2.0        # s, mediana medida em Peachtree (docs/dados/ngsim-semaforo.md)
POR_LOCAL = 3


def recortar(carros, per, sentido, ys, t0, t1):
    """Trajetórias de todos os carros do período e sentido dentro da janela e do trecho."""
    sinal = 1 if sentido == 2 else -1
    out = {}
    for (p, vid), traj in carros.items():
        if p != per or not traj or traj[0][6] != sentido or traj[-1][0] < t0 or traj[0][0] > t1:
            continue
        pts, prox = [], t0
        for r in traj:
            if r[0] < prox - 1e-6 or r[0] > t1:
                continue
            d = sinal * (ys - r[1])
            if D_MIN <= d <= D_MAX:
                pts.append([round(r[0] - t0, 1), round(d, 1), r[3], round(r[2], 1)])
            prox = r[0] + PASSO
        if len(pts) >= 5:
            out[vid] = pts
    return out


def main(pasta, destino):
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    saida = {"fonte": "NGSIM (USDOT, data.transportation.gov, id 8ect-6jqj), CC BY-SA 3.0. Acesso em 11/12/2026.",
             "marcacao": "RUA REAL", "filas": []}
    sinais = ng.ler_sinais_peachtree(pasta)
    for loc, ler in (("peachtree", ng.ler_peachtree), ("lankershim", ng.ler_lankershim)):
        carros, _, _ = ler(pasta)
        linhas = ng.linhas_de_parada(carros, {1, 2, 3, 4, 5})
        eps = ng.episodios(carros, linhas, ng.SEMAFORO[loc])
        filas, _, _ = ng.montar_filas(eps)
        verde_de = None
        if loc == "peachtree":
            # o alinhamento usa todas as filas (como em ngsim_semaforo.py); só depois filtra as longas
            mapa, _, _ = ng.alinhar_sinais(filas, sinais)
            verde_de = ng.verde_peachtree(mapa, sinais) if mapa else None
        filas = [f for f in filas if ng.grupo_faixa(f[0]["faixa"]) == "comum" and len(f) >= 6]
        escolhidas = []
        for f in sorted(filas, key=lambda f: -len(f)):
            t1o = f[0]["t_parte"]
            if verde_de:
                v = verde_de(f)
                if v is None or t1o - v > 10.0:
                    continue
                verde, estimado = v, False
            else:
                verde, estimado = t1o - REACAO_1O_ESTIMADA, True
            # evita duas filas do mesmo ciclo e aproximação
            if any(abs(e["verde_abs"] - verde) < 5 and e["chave"] == (f[0]["cz"], f[0]["sentido"]) for e in escolhidas):
                continue
            per = f[0]["carro"][0]
            ys = linhas[(f[0]["cz"], f[0]["sentido"])]
            t0 = verde - ANTES
            trajs = recortar(carros, per, f[0]["sentido"], ys, t0, verde + DEPOIS)
            fila = []
            for k, e in enumerate(f):
                fila.append({"id": e["carro"][1], "pos": e["pos"], "faixa": e["faixa"], "d_parado": round(e["d"], 1),
                             "parte": round(e["t_parte"] - verde, 2),
                             "cruza": round(e["t_cruza"] - verde, 2),
                             "atraso": round(e["t_parte"] - f[k - 1]["t_parte"], 2) if k else None})
            rua = ng.RUA_PEACHTREE.get(f[0]["cz"]) if loc == "peachtree" else f"cruzamento {f[0]['cz']}"
            escolhidas.append({
                "chave": (f[0]["cz"], f[0]["sentido"]), "verde_abs": verde,
                "local": "Peachtree St, Atlanta (EUA), 08/11/2006" if loc == "peachtree" else "Lankershim Blvd, Los Angeles (EUA), 16/06/2005",
                "aproximacao": f"{rua}, sentido {ng.NOME_SENTIDO[f[0]['sentido']]}",
                "verde_estimado": estimado, "verde": ANTES, "faixa_fila": f[0]["faixa"],
                "fila": fila,
                "carros": {str(k): v for k, v in trajs.items()},
            })
            if len(escolhidas) >= POR_LOCAL:
                break
        for e in escolhidas:
            e.pop("chave")
            e.pop("verde_abs")
            saida["filas"].append(e)
            print(f"{e['local']} | {e['aproximacao']} | fila de {len(e['fila'])} | verde {'estimado' if e['verde_estimado'] else 'do arquivo de sinal'} | {len(e['carros'])} carros na janela")
    with open(destino, "w", encoding="utf-8") as fo:
        fo.write("// Gerado por analises/exportar_filas_camera.py. Não edite à mão. RUA REAL: NGSIM (USDOT), CC BY-SA 3.0.\n")
        fo.write("window.FILAS_REAIS = " + json.dumps(saida, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"{os.path.getsize(destino) / 1e6:.2f} MB em {destino}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
