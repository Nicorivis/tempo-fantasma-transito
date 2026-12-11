"""Acidentes nas rodovias federais (dados abertos da PRF): quanto pesam a batida traseira,
a reação tardia, a distância curta e o animal na pista. Brasil e Espírito Santo.

Fonte: PRF, "Dados abertos: acidentes agrupados por ocorrência" (datatran2024.csv e datatran2025.csv),
https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf (baixado em 10/12/2026).
Os arquivos não vão para o Git: ficam na pasta passada como argumento.

Uso: python -I analises/prf_acidentes.py dados-brutos/prf > docs/dados/prf.md
"""
import csv
import sys
from collections import Counter
from pathlib import Path

LIGADAS_AO_TEMPO_FANTASMA = [
    "Reação tardia ou ineficiente do condutor",
    "Ausência de reação do condutor",
    "Condutor deixou de manter distância do veículo da frente",
    "Acumulo de veículos na pista",
    "Acúmulo de veículos na pista",
    "Animais na Pista",
    "Frenagem brusca",
]


def ler(arquivo):
    with open(arquivo, encoding="latin-1", newline="") as f:
        for linha in csv.DictReader(f, delimiter=";"):
            yield linha


def num(x):
    try:
        return int(x)
    except (TypeError, ValueError):
        return 0


def pct(a, b):
    return f"{100 * a / b:.1f}%".replace(".", ",") if b else "-"


def mil(n):
    return f"{n:,}".replace(",", ".")


def resumo(linhas, titulo):
    total = len(linhas)
    mortos = sum(num(l["mortos"]) for l in linhas)
    tipos = Counter(l["tipo_acidente"] for l in linhas)
    causas = Counter(l["causa_acidente"] for l in linhas)
    traseira = [l for l in linhas if l["tipo_acidente"] == "Colisão traseira"]
    causas_tras = Counter(l["causa_acidente"] for l in traseira)
    out = [f"### {titulo}", ""]
    out.append(f"- Acidentes registrados: {mil(total)}")
    out.append(f"- Mortos: {mil(mortos)}")
    out.append(f"- Batidas traseiras: {mil(len(traseira))} ({pct(len(traseira), total)} dos acidentes), com {mil(sum(num(l['mortos']) for l in traseira))} mortos e {mil(sum(num(l['feridos']) for l in traseira))} feridos")
    out.append("")
    out.append("Tipos de acidente mais comuns:")
    out.append("")
    out.append("| Tipo | Acidentes | Parte |")
    out.append("|---|---:|---:|")
    for t, n in tipos.most_common(6):
        out.append(f"| {t} | {mil(n)} | {pct(n, total)} |")
    out.append("")
    out.append("Causas ligadas ao tempo de reação e à freada (todas as batidas, não só a traseira):")
    out.append("")
    out.append("| Causa registrada pela PRF | Acidentes | Parte |")
    out.append("|---|---:|---:|")
    for c in LIGADAS_AO_TEMPO_FANTASMA:
        if causas.get(c):
            out.append(f"| {c} | {mil(causas[c])} | {pct(causas[c], total)} |")
    out.append("")
    out.append("Causas mais registradas nas batidas traseiras:")
    out.append("")
    out.append("| Causa | Batidas traseiras | Parte |")
    out.append("|---|---:|---:|")
    for c, n in causas_tras.most_common(6):
        out.append(f"| {c} | {mil(n)} | {pct(n, len(traseira))} |")
    out.append("")
    return out, traseira


def por_hora(traseira):
    horas = Counter(l["horario"][:2] for l in traseira if l["horario"])
    total = sum(horas.values())
    linha = ["| Hora | " + " | ".join(f"{h:02d}" for h in range(24)) + " |", "|---|" + "---:|" * 24]
    linha.append("| Parte | " + " | ".join(f"{100 * horas.get(f'{h:02d}', 0) / total:.0f}" for h in range(24)) + " |")
    return linha


def main(pasta):
    sys.stdout.reconfigure(encoding="utf-8")
    pasta = Path(pasta)
    linhas = []
    anos = []
    for nome in ("datatran2024.csv", "datatran2025.csv"):
        arq = pasta / nome
        if arq.exists():
            anos.append(nome[8:12])
            linhas.extend(ler(arq))
    datas = sorted(l["data_inversa"] for l in linhas)
    print("## Acidentes nas rodovias federais (PRF)")
    print()
    print(f"Fonte: dados abertos da PRF, acidentes agrupados por ocorrência, anos {', '.join(anos)}; registros de {datas[0]} a {datas[-1]}. Baixado em 10/12/2026. RUA REAL (registro policial, não medição de trânsito).")
    print()
    print("Atenção: a causa é a que o policial registrou no local. Um acidente tem uma causa principal no arquivo, e as categorias mudam de nome entre anos. Isto mostra o tamanho do problema, não prova que um aviso evitaria cada caso.")
    print()
    br, _ = resumo(linhas, "Brasil, rodovias federais")
    print("\n".join(br))
    es = [l for l in linhas if l["uf"] == "ES"]
    txt, tras_es = resumo(es, "Espírito Santo, rodovias federais")
    print("\n".join(txt))
    rod = Counter(l["br"] for l in tras_es)
    print("Batidas traseiras no ES por rodovia: " + ", ".join(f"BR-{b}: {n}" for b, n in rod.most_common(5)) + ".")
    print()
    animais = [l for l in es if l["causa_acidente"] == "Animais na Pista"]
    print(f"Animal na pista no ES: {len(animais)} acidentes, {sum(num(l['mortos']) for l in animais)} mortos. Tipos: " + ", ".join(f"{t} ({n})" for t, n in Counter(l['tipo_acidente'] for l in animais).most_common(4)) + ".")
    print()
    print("Batidas traseiras no ES por hora do dia (% do total de batidas traseiras):")
    print()
    print("\n".join(por_hora(tras_es)))
    print()


if __name__ == "__main__":
    main(sys.argv[1])
