"""Batidas traseiras no Brasil e em países desenvolvidos, com bases abertas oficiais.

Bases (baixadas em 11/12/2026, fora do Git):
- Brasil, rodovias federais: PRF, datatran 2024 e 2025 (dados abertos do governo federal).
- Brasil, rodovias concedidas de SP: ARTESP, acidentes 2025 (Creative Commons Attribution).
- França: ONISR, BAAC 2024 (data.gouv.fr, Licence Ouverte / fr-lo). Só acidentes com ferido.
- Alemanha: Unfallatlas 2024 (Statistische Ämter des Bundes und der Länder, dl-de/by-2-0). Só acidentes com ferido.
- EUA: NHTSA FARS 2023 (domínio público). Só acidentes com morte.

As bases não medem a mesma coisa. Por isso a comparação é feita no mesmo recorte:
- entre os acidentes com ferido ou morto;
- entre os acidentes com morte;
- em rodovia expressa quando a base permite (França: autoroute; EUA: Interstate; Brasil: rodovias federais e concedidas).

Uso: python -I analises/comparacao_paises.py dados-brutos docs/dados/comparacao-paises.json > docs/dados/comparacao-paises.md
"""
import csv
import glob
import sys
from pathlib import Path

PICO = set(range(6, 10)) | set(range(16, 20))  # 6h-9h59 e 16h-19h59. ESCOLHA DO PROJETO.


def br(x, casas=1):
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def pct(a, b):
    return br(100 * a / b) + "%" if b else "-"


def num(s):
    try:
        return float(str(s).replace(",", ".").strip().strip('"'))
    except ValueError:
        return 0.0


def linha(nome, recorte, acid):
    """acid: lista de dicts com chaves traseira (bool), cadeia (bool), ferido (bool), morte (bool), hora (int ou None), expressa (bool ou None)."""
    fer = [a for a in acid if a["ferido"] or a["morte"]]
    mor = [a for a in acid if a["morte"]]
    tf = [a for a in fer if a["traseira"]]
    tm = [a for a in mor if a["traseira"]]
    cf = [a for a in fer if a["cadeia"]]
    exp = [a for a in fer if a["expressa"]]
    texp = [a for a in exp if a["traseira"] or a["cadeia"]]
    hp = [a for a in tf if a["hora"] is not None]
    pico = sum(1 for a in hp if a["hora"] in PICO)
    letal = len(tm) / len(tf) * 1000 if tf else None
    return {
        "nome": nome, "recorte": recorte,
        "n_fer": len(fer), "tras_fer": pct(len(tf), len(fer)) if fer and fer[0].get("tem_ferido", True) else "-",
        "cadeia_fer": pct(len(cf), len(fer)) if fer and fer[0].get("tem_cadeia", True) else "-",
        "tras_mor": pct(len(tm), len(mor)) if mor else "-",
        "exp": pct(len(texp), len(exp)) if exp else "-",
        "pico": pct(pico, len(hp)) if hp else "-",
        "letal": br(letal) if letal is not None and fer and fer[0].get("tem_ferido", True) else "-",
    }


def prf(pasta):
    acid, vistos = [], set()
    for arq in sorted(glob.glob(f"{pasta}/prf/datatran202[45].csv")):
        for x in csv.DictReader(open(arq, encoding="latin-1", newline=""), delimiter=";"):
            if x["id"] in vistos:
                continue
            vistos.add(x["id"])
            tipo = x["tipo_acidente"].strip().lower()
            h = x["horario"][:2]
            acid.append({"traseira": tipo.startswith("colisão traseira"), "cadeia": "engavetamento" in tipo,
                         "ferido": num(x["feridos"]) > 0, "morte": num(x["mortos"]) > 0,
                         "hora": int(h) if h.isdigit() else None, "expressa": True})
    return acid


def artesp(pasta):
    acid, vistos = [], set()
    for arq in sorted(glob.glob(f"{pasta}/artesp/acidentes_20*.csv")):
        for x in csv.DictReader(open(arq, encoding="utf-8", newline="")):
            k = (x["CONCESSIONARIA"], x["NUMERO_OCORRENCIA"], x["DATA"])
            if k in vistos:
                continue
            vistos.add(k)
            h = x["HORA"][:2]
            acid.append({"traseira": x["SUBCLASSE"] == "COLISÃO-TRASEIRA", "cadeia": x["CLASSE"] == "ENGAVETAMENTO",
                         "ferido": num(x["VITIMAS_FERIDAS"]) > 0, "morte": num(x["VITIMAS_FATAIS"]) > 0,
                         "hora": int(h) if h.isdigit() else None, "expressa": True})
    return acid


def franca(pasta):
    d = Path(pasta) / "franca"
    ler = lambda n: csv.DictReader(open(d / n, encoding="utf-8", newline=""), delimiter=";")
    morte = {u["Num_Acc"] for u in ler("usagers-2024.csv") if u["grav"].strip() == "2"}
    auto = {l["Num_Acc"] for l in ler("lieux-2024.csv") if l["catr"].strip() == "1"}
    acid = []
    for c in ler("caract-2024.csv"):
        col = c["col"].strip()
        h = c["hrmn"][:2]
        acid.append({"traseira": col == "2", "cadeia": col == "4", "ferido": True, "morte": c["Num_Acc"] in morte,
                     "hora": int(h) if h.isdigit() else None, "expressa": c["Num_Acc"] in auto})
    return acid


def alemanha(pasta):
    arq = glob.glob(f"{pasta}/alemanha/u2024/**/*.csv", recursive=True)[0]
    acid = []
    for x in csv.DictReader(open(arq, encoding="utf-8-sig", newline=""), delimiter=";"):
        h = x["USTUNDE"].strip()
        acid.append({"traseira": x["UART"].strip() == "2", "cadeia": False, "ferido": True, "morte": x["UKATEGORIE"].strip() == "1",
                     "hora": int(h) if h.isdigit() else None, "expressa": None, "tem_cadeia": False})
    return acid


def eua(pasta):
    arq = glob.glob(f"{pasta}/eua/fars2023/**/accident.csv", recursive=True)[0]
    acid = []
    for x in csv.DictReader(open(arq, encoding="latin-1", newline="")):
        h = int(num(x["HOUR"]))
        acid.append({"traseira": x["MAN_COLL"].strip() == "1", "cadeia": False, "ferido": False, "morte": True,
                     "hora": h if h < 24 else None, "expressa": False, "tem_ferido": False, "tem_cadeia": False})
    # Interstate só entre os acidentes com morte: guardado à parte
    inter = [x for x in csv.DictReader(open(arq, encoding="latin-1", newline="")) if x["FUNC_SYS"].strip() == "1"]
    tras_inter = sum(1 for x in inter if x["MAN_COLL"].strip() == "1")
    return acid, (tras_inter, len(inter))


def main(pasta, saida_json=None):
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    p = prf(pasta)
    s = artesp(pasta)
    f = franca(pasta)
    a = alemanha(pasta)
    u, (ti, ni) = eua(pasta)
    linhas = [
        linha("Brasil, rodovias federais (PRF)", "2024-2025, todos os registrados", p),
        linha("Brasil, rodovias concedidas de SP (ARTESP)", "2025, todos os registrados", s),
        linha("França (BAAC)", "2024, só com ferido; expressa = autoroute", f),
        linha("Alemanha (Unfallatlas)", "2024, só com ferido; sem tipo de via", a),
        linha("EUA (FARS)", "2023, só com morte", u),
    ]
    out = ["# Batidas traseiras: Brasil e países desenvolvidos", "",
           "Gerado por `analises/comparacao_paises.py`. Bases oficiais abertas, baixadas em 11/12/2026. RUA REAL (registro policial ou da concessionária).", "",
           "| Base | Recorte | Acidentes com ferido ou morto | Traseira, entre os com ferido | Em cadeia (3+ carros), entre os com ferido | Traseira, entre os com morte | Traseira ou em cadeia, em via expressa | Traseiras com ferido no pico (6h-10h e 16h-20h) | Acidentes com morte por 1.000 traseiras com ferido |",
           "|---|---|---:|---:|---:|---:|---:|---:|---:|"]
    for l in linhas:
        out.append(f"| {l['nome']} | {l['recorte']} | {br(l['n_fer'], 0) if l['n_fer'] else '-'} | {l['tras_fer']} | {l['cadeia_fer']} | {l['tras_mor']} | {l['exp']} | {l['pico']} | {l['letal']} |")
    out.append("")
    out.append(f"EUA, só Interstate: as traseiras são {pct(ti, ni)} dos acidentes com morte ({br(ti, 0)} de {br(ni, 0)}).")
    out.append("")
    out.append("Como ler:")
    out.append("- \"Traseira\" segue o código de cada país: PRF \"colisão traseira\"; ARTESP \"colisão-traseira\"; França col = 2 (dois veículos, por trás) e col = 4 (três ou mais, em cadeia); Alemanha UART = 2 (batida com veículo à frente ou parado esperando); EUA MAN_COLL = 1 (frente contra traseira). Os códigos não são iguais: compare a ordem de grandeza, não a casa decimal.")
    out.append("- O pico de 6h a 10h e de 16h a 20h cobre 8 das 24 horas (33% do dia). Acima de 33% quer dizer que a batida traseira se concentra no horário de fila.")
    out.append("- Na Alemanha, o Unfallatlas não traz o tipo de via (não separa a Autobahn) nem a batida em cadeia. Nos EUA, a FARS só tem acidentes com morte, então as colunas \"com ferido\" ficam vazias.")
    out.append("- Os números da PRF e da ARTESP com ferido incluem só o acidente em que o registro anotou pelo menos um ferido ou morto.")
    print("\n".join(out))
    if saida_json:
        import json
        json.dump({"linhas": linhas, "eua_interstate": {"traseiras": ti, "acidentes_com_morte": ni}},
                  open(saida_json, "w", encoding="utf-8"), ensure_ascii=False)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
