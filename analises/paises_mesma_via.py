"""Batida traseira no MESMO tipo de via: Brasil, Reino Unido, EUA, França e Alemanha.

A comparação anterior (analises/comparacao_paises.py) misturava cidade e rodovia.
Aqui cada base é cortada no mesmo tipo de via:
- "autoestrada": pista dupla, separada, de alta velocidade;
- "rural de pista simples": rodovia fora da cidade, mão dupla, sem canteiro.

Bases (baixadas em 11/12/2026, fora do Git, em dados-brutos):
- Reino Unido: DfT STATS19 2025 (collision, vehicle, casualty) e tráfego por tipo de via 2025. Open Government Licence v3.0.
- EUA: NHTSA CRSS 2024 (amostra com pesos) e FARS 2024 (todas as mortes). Domínio público.
  Veículo-km: FHWA Highway Statistics 2024, tabela VM-2 (número copiado abaixo, com fonte).
- França: ONISR BAAC 2024. Licence Ouverte.
- Alemanha: Destatis, estatística 46241, via espelho DBnomics (tabela agregada, sem linha por acidente).
- Brasil: PRF datatran 2024 e 2025; ARTESP 2025.

Uso: python -I analises/paises_mesma_via.py dados-brutos > docs/dados/paises-mesma-via.md
O JSON sai em docs/dados/paises-mesma-via.json (caminho relativo a este arquivo).
"""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

# Pico de fila: 6h-9h59 e 16h-19h59 (8 das 24 horas = 33% do dia). ESCOLHA DO PROJETO.
PICO = set(range(6, 10)) | set(range(16, 20))
MILHA_KM = 1.609344

# Tráfego dos EUA, 2024, em milhões de veículo-milha.
# Fonte: FHWA, Highway Statistics 2024, Table VM-2 (Functional System Travel), linha "U.S. Total",
# https://www.fhwa.dot.gov/policyinformation/statistics/2024/vm2.cfm (publicada em 17/10/2025, acesso 11/12/2026).
EUA_VMT_INTERSTATE_2024 = 271_834 + 582_579  # rural + urbana

csv.field_size_limit(10_000_000)


# ---------- formatação em português ----------

def br(x, casas=1):
    return f"{x:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def fmt(x, casas=1, sufixo=""):
    return "-" if x is None else br(x, casas) + sufixo


def ler(arq, enc="utf-8", sep=","):
    return csv.DictReader(open(arq, encoding=enc, newline=""), delimiter=sep)


def inteiro(s):
    try:
        return int(float(str(s).strip().strip('"').replace(",", ".")))
    except ValueError:
        return None


# ---------- cálculo comum ----------
# Cada acidente vira um dict:
#   peso (1, ou o peso amostral do CRSS), via ("autoestrada", "rural_simples" ou None),
#   ferido (com ferido ou morto), morte (com morto), mortes (número de mortos),
#   traseira (traseira OU em cadeia, regra de cada base), cadeia (3+ veículos), hora (0-23 ou None).
# "Traseira" aqui é a soma de traseira e em cadeia, porque as bases dividem essas duas
# categorias de jeitos diferentes. Assim todas ficam no mesmo conceito.

def indicadores(acid, via):
    a = [x for x in acid if x["via"] == via and x["ferido"]]
    if not a:
        return None
    soma = lambda f: sum(x["peso"] for x in a if f(x))
    n = soma(lambda x: True)
    tr = soma(lambda x: x["traseira"])
    cad = soma(lambda x: x["cadeia"]) if any(x["cadeia"] is not None for x in a) else None
    mor = soma(lambda x: x["morte"])
    tr_mor = soma(lambda x: x["morte"] and x["traseira"])
    mortes_tr = sum(x["peso"] * x["mortes"] for x in a if x["traseira"] and x["mortes"] is not None)
    com_hora = soma(lambda x: x["traseira"] and x["hora"] is not None)
    pico = soma(lambda x: x["traseira"] and x["hora"] in PICO)
    return {
        "n_ferido": n, "traseiras_ferido": tr,
        "pct_traseira": 100 * tr / n,
        "pct_cadeia": 100 * cad / n if cad is not None else None,
        "pct_traseira_entre_mortes": 100 * tr_mor / mor if mor else None,
        "acid_morte_por_mil": 1000 * tr_mor / tr if tr else None,
        "mortes_por_mil": 1000 * mortes_tr / tr if tr else None,
        "pct_pico": 100 * pico / com_hora if com_hora else None,
    }


# ---------- Reino Unido: STATS19 2025 ----------
# Toda linha do STATS19 é acidente com ferido (o DfT não registra só dano material).
# Traseira: o acidente tem um veículo atingido atrás (first_point_of_impact = 2, "Back")
#   e outro veículo que bateu com a frente (first_point_of_impact = 1, "Front").
# Em cadeia: traseira com 3 ou mais veículos.
# Autoestrada: first_road_class 1 (Motorway) ou 2 (A(M)).
# Rural de pista simples: first_road_class 3 (estrada A), road_type 6 (single carriageway),
#   urban_or_rural_area 2 (rural).

def reino_unido(pasta):
    d = Path(pasta) / "reino_unido"
    imp = defaultdict(list)  # collision_index -> [(impacto, manobra)]
    for v in ler(d / "dft-road-casualty-statistics-vehicle-2025.csv"):
        imp[v["collision_index"]].append((v["first_point_of_impact"].strip(), v["vehicle_manoeuvre"].strip()))
    mortos = defaultdict(int)
    for c in ler(d / "dft-road-casualty-statistics-casualty-2025.csv"):
        if c["casualty_severity"].strip() == "1":
            mortos[c["collision_index"]] += 1
    acid, fila = [], {"autoestrada": [0, 0], "rural_simples": [0, 0]}
    for x in ler(d / "dft-road-casualty-statistics-collision-2025.csv"):
        k = x["collision_index"]
        classe, tipo, area = x["first_road_class"].strip(), x["road_type"].strip(), x["urban_or_rural_area"].strip()
        if classe in ("1", "2"):
            via = "autoestrada"
        elif classe == "3" and tipo == "6" and area == "2":
            via = "rural_simples"
        else:
            via = None
        pontos = [p for p, _ in imp[k]]
        tras = "2" in pontos and "1" in pontos
        nveic = inteiro(x["number_of_vehicles"]) or 0
        h = inteiro(x["time"][:2]) if x["time"][:2].isdigit() else None
        acid.append({"peso": 1, "via": via, "ferido": True, "morte": x["collision_severity"].strip() == "1",
                     "mortes": mortos[k], "traseira": tras, "cadeia": tras and nveic >= 3, "hora": h})
        # Teste de sensibilidade: traseira em que o carro atingido estava parado na fila ou freando
        # (vehicle_manoeuvre 3 "Waiting to go ahead" ou 4 "Slowing or stopping").
        if via and tras:
            fila[via][1] += 1
            if any(p == "2" and m in ("3", "4") for p, m in imp[k]):
                fila[via][0] += 1
    # Tráfego por tipo de via, Grã-Bretanha, em veículo-milha (DfT road traffic statistics).
    # Motorway = TM (trunk motorway) + PM (principal motorway, as A(M)).
    milhas = sum(float(r["all_motor_vehicles"]) for r in ler(d / "region_traffic_by_road_type.csv")
                 if r["year"] == "2025" and r["road_category_name"] in ("TM", "PM"))
    return acid, fila, milhas * MILHA_KM / 1e9


# ---------- EUA: CRSS 2024 (com ferido, amostra com peso) + FARS 2024 (mortes) ----------
# Traseira: MAN_COLL = 1 (Front-to-Rear). No CRSS uso o campo imputado MANCOL_IM.
# Em cadeia: traseira com 3 ou mais veículos (VE_TOTAL).
# Com ferido: MAXSEV_IM de 1 a 5 (C, B, A, K e ferido de gravidade desconhecida).
# Autoestrada: CRSS INT_HWY = 1 (Interstate); FARS FUNC_SYS = 1 (Interstate).
#   As duas marcam só a Interstate. Outras freeways ficam fora.
# Rural de pista simples (APROXIMAÇÃO): veículo 1 em via de mão dupla sem canteiro (VTRAFWAY 1),
#   2 faixas (VNUM_LAN 2) e limite de 45 mph ou mais (VSPD_LIM), fora da Interstate.
#   No CRSS, "rural" é a área da amostra (URBANICITY 2), não a via. Na FARS é RUR_URB 1.
#   As duas definições não são iguais: o número é só ordem de grandeza.

def _veic1(arq):
    v = {}
    for x in ler(arq, "latin-1"):
        if x["VEH_NO"].strip() == "1":
            chave = x.get("CASENUM") or x["ST_CASE"]
            v[chave] = x
    return v


def _simples(v):
    lim = inteiro(v["VSPD_LIM"]) if v else None
    return bool(v) and v["VTRAFWAY"].strip() == "1" and v["VNUM_LAN"].strip() == "2" and lim is not None and 45 <= lim < 98


def eua(pasta):
    d = Path(pasta) / "eua"
    crss = d / "crss2024" / "CRSS2024CSV"
    v1 = _veic1(crss / "vehicle.csv")
    acid = []
    for x in ler(crss / "accident.csv", "latin-1"):
        sev = inteiro(x["MAXSEV_IM"])
        if x["INT_HWY"].strip() == "1":
            via = "autoestrada"
        elif x["URBANICITY"].strip() == "2" and x["INT_HWY"].strip() == "0" and _simples(v1.get(x["CASENUM"])):
            via = "rural_simples"
        else:
            via = None
        tras = x["MANCOL_IM"].strip() == "1"
        h = inteiro(x["HOUR_IM"])
        acid.append({"peso": float(x["WEIGHT"]), "via": via, "ferido": sev is not None and 1 <= sev <= 5,
                     "morte": sev == 4, "mortes": None, "traseira": tras,
                     "cadeia": tras and (inteiro(x["VE_TOTAL"]) or 0) >= 3, "hora": h if h is not None and h < 24 else None})
    # FARS: censo de acidentes com morte. Usado para o numerador das mortes.
    fars = d / "fars2024" / "FARS2024NationalCSV"
    fv1 = _veic1(fars / "vehicle.csv")
    fatais = []
    for x in ler(fars / "accident.csv", "latin-1"):
        fs = x["FUNC_SYS"].strip()
        if fs == "1":
            via = "autoestrada"
        elif x["RUR_URB"].strip() == "1" and fs in ("3", "4", "5", "6", "7") and _simples(fv1.get(x["ST_CASE"])):
            via = "rural_simples"
        else:
            via = None
        fatais.append({"via": via, "traseira": x["MAN_COLL"].strip() == "1", "mortes": inteiro(x["FATALS"]) or 0})
    return acid, fatais


def eua_indicadores(acid, fatais, via):
    """CRSS dá o denominador (traseiras com ferido, ponderado). FARS dá as mortes."""
    r = indicadores(acid, via)
    f = [x for x in fatais if x["via"] == via]
    ft = [x for x in f if x["traseira"]]
    r["pct_traseira_entre_mortes"] = 100 * len(ft) / len(f) if f else None
    r["acid_morte_por_mil"] = 1000 * len(ft) / r["traseiras_ferido"]
    r["mortes_por_mil"] = 1000 * sum(x["mortes"] for x in ft) / r["traseiras_ferido"]
    return r


# ---------- França: BAAC 2024 ----------
# Toda linha do BAAC é acidente com ferido.
# Traseira: col 2 (dois veículos, por trás). Em cadeia: col 4 (três ou mais, em cadeia). Somadas.
# Morto: usager com grav 2 (morto em até 30 dias).
# Autoestrada: alguma linha de "lieux" com catr 1 (autoroute).
# Rural de pista simples: fora de aglomeração (agg 1), estrada nacional ou departamental (catr 2 ou 3),
#   mão dupla (circ 2), e sem trecho de autoroute.

def franca(pasta):
    d = Path(pasta) / "franca"
    mortos = defaultdict(int)
    for u in ler(d / "usagers-2024.csv", sep=";"):
        if u["grav"].strip() == "2":
            mortos[u["Num_Acc"]] += 1
    auto, simples = set(), set()
    for l in ler(d / "lieux-2024.csv", sep=";"):
        if l["catr"].strip() == "1":
            auto.add(l["Num_Acc"])
        elif l["catr"].strip() in ("2", "3") and l["circ"].strip() == "2":
            simples.add(l["Num_Acc"])
    acid = []
    for c in ler(d / "caract-2024.csv", sep=";"):
        k, col = c["Num_Acc"], c["col"].strip()
        if k in auto:
            via = "autoestrada"
        elif k in simples and c["agg"].strip() == "1":
            via = "rural_simples"
        else:
            via = None
        h = inteiro(c["hrmn"][:2]) if c["hrmn"][:2].isdigit() else None
        acid.append({"peso": 1, "via": via, "ferido": True, "morte": mortos[k] > 0, "mortes": mortos[k],
                     "traseira": col in ("2", "4"), "cadeia": col == "4", "hora": h})
    return acid


# ---------- Alemanha: Destatis 46241 (tabela agregada) ----------
# Série DESTATIS/46241BJ004 no DBnomics: acidentes com ferido e vítimas,
# por área (Autobahn; fora da cidade sem Autobahn) e tipo de acidente (Unfallart).
# Traseira: Unfallart 2, "Zusammenstoß mit anderem Fahrzeug, das vorausfährt oder wartet"
#   (batida em veículo que vai à frente ou espera). Inclui as batidas em cadeia, sem separar.
# Acidente com morte: linha GETOETETE do indicador VER002 (o acidente conta pela pior vítima).
# Mortes: GETOETETE do indicador VER008 (mortos em até 30 dias).
# Não há hora nem linha por acidente.

def alemanha(pasta, ano="2025"):
    d = json.load(open(Path(pasta) / "alemanha" / "destatis" / "46241BJ004.json", encoding="utf-8"))
    t = defaultdict(float)  # (area, gravidade, unfallart, indicador) -> valor
    for s in d["series"]["docs"]:
        _, area, grav, tipo, ind = s["series_code"].split(".")
        val = dict(zip(s["period"], s["value"])).get(ano)
        if isinstance(val, (int, float)):
            t[(area, grav, tipo, ind)] = val
    saida = {}
    for via, area in (("autoestrada", "ORTSLG03"), ("rural_simples", "ORTSLG02")):
        acid = lambda tipo=None: sum(v for (a, g, u, i), v in t.items() if a == area and i == "VER002" and (tipo is None or u == tipo))
        mor = lambda tipo=None: sum(v for (a, g, u, i), v in t.items() if a == area and i == "VER002" and g == "GETOETETE" and (tipo is None or u == tipo))
        n, tr = acid(), acid("UNFART02")
        tr_mor = mor("UNFART02")
        mortes_tr = t[(area, "GETOETETE", "UNFART02", "VER008")]
        saida[via] = {"n_ferido": n, "traseiras_ferido": tr, "pct_traseira": 100 * tr / n, "pct_cadeia": None,
                      "pct_traseira_entre_mortes": 100 * tr_mor / mor() if mor() else None,
                      "acid_morte_por_mil": 1000 * tr_mor / tr, "mortes_por_mil": 1000 * mortes_tr / tr, "pct_pico": None}
    return saida


# ---------- Brasil: PRF 2024-2025 ----------
# Traseira: tipo_acidente "Colisão traseira". Em cadeia: "Engavetamento". Somadas.
# Com ferido: feridos > 0 ou mortos > 0. Mortes: campo "mortos" (anotado no registro).
# Autoestrada (o mais perto): tipo_pista "Dupla" e uso_solo "Não" (fora de área urbana).
# Rural de pista simples: tipo_pista "Simples" e uso_solo "Não".
# Só os anos 2024 e 2025, pelo nome do arquivo (a pasta pode ter outros anos).

def prf(pasta):
    acid, vistos = [], set()
    for ano in ("2024", "2025"):
        for x in ler(Path(pasta) / "prf" / f"datatran{ano}.csv", "latin-1", ";"):
            if x["id"] in vistos:
                continue
            vistos.add(x["id"])
            pista, solo = x["tipo_pista"].strip(), x["uso_solo"].strip()
            via = {"Dupla": "autoestrada", "Simples": "rural_simples"}.get(pista) if solo == "Não" else None
            tipo = x["tipo_acidente"].strip().lower()
            mortos = inteiro(x["mortos"]) or 0
            h = x["horario"][:2]
            acid.append({"peso": 1, "via": via, "ferido": (inteiro(x["feridos"]) or 0) > 0 or mortos > 0,
                         "morte": mortos > 0, "mortes": mortos,
                         "traseira": tipo.startswith("colisão traseira") or tipo == "engavetamento",
                         "cadeia": tipo == "engavetamento", "hora": int(h) if h.isdigit() else None})
    return acid


# ---------- Brasil: ARTESP 2025 ----------
# Uma linha por veículo ou pessoa. Acidente = CONCESSIONARIA + NUMERO_OCORRENCIA + DATA.
# Traseira: SUBCLASSE "COLISÃO-TRASEIRA". Em cadeia: CLASSE "ENGAVETAMENTO". Somadas.
# Feridos e mortos: maior valor entre as linhas do acidente (as linhas repetem o total).
# Autoestrada (o mais perto): TIPO_PISTA "DUPLA" e CARACTERISTICA_LINDEIRA "RURAL".
# Rural de pista simples: TIPO_PISTA "SIMPLES" e CARACTERISTICA_LINDEIRA "RURAL".

def artesp(pasta):
    g = defaultdict(list)
    for x in ler(Path(pasta) / "artesp" / "acidentes_2025.csv"):
        g[(x["CONCESSIONARIA"], x["NUMERO_OCORRENCIA"], x["DATA"])].append(x)
    acid = []
    for linhas in g.values():
        x = linhas[0]
        pista, lind = x["TIPO_PISTA"].strip(), x["CARACTERISTICA_LINDEIRA"].strip()
        via = {"DUPLA": "autoestrada", "SIMPLES": "rural_simples"}.get(pista) if lind == "RURAL" else None
        fer = max(inteiro(l["VITIMAS_FERIDAS"]) or 0 for l in linhas)
        mortos = max(inteiro(l["VITIMAS_FATAIS"]) or 0 for l in linhas)
        tras = any(l["SUBCLASSE"] == "COLISÃO-TRASEIRA" or l["CLASSE"] == "ENGAVETAMENTO" for l in linhas)
        cad = any(l["CLASSE"] == "ENGAVETAMENTO" for l in linhas)
        h = x["HORA"][:2]
        acid.append({"peso": 1, "via": via, "ferido": fer > 0 or mortos > 0, "morte": mortos > 0, "mortes": mortos,
                     "traseira": tras, "cadeia": cad, "hora": int(h) if h.isdigit() else None})
    return acid


# ---------- montagem ----------

def main(pasta):
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    uk, uk_fila, uk_bvkm = reino_unido(pasta)
    us, us_fatal = eua(pasta)
    fr = franca(pasta)
    de = alemanha(pasta)
    p = prf(pasta)
    s = artesp(pasta)
    us_bvkm = EUA_VMT_INTERSTATE_2024 * MILHA_KM / 1000  # milhões de milhas -> bilhões de km

    linhas = []

    def add(base, recorte, via, r, marca, bvkm=None, marca_vkm="NÃO ENCONTRADO"):
        r = dict(r)
        r.update({"base": base, "recorte": recorte, "via": via, "marcacao": marca,
                  "por_bilhao_vkm": r["traseiras_ferido"] / bvkm if bvkm else None,
                  "marcacao_vkm": marca_vkm if bvkm else "NÃO ENCONTRADO"})
        linhas.append(r)

    A, R = "autoestrada", "rural_simples"
    add("Brasil, PRF (rodovias federais)", "2024-2025; pista dupla, fora de área urbana", A, indicadores(p, A), "RUA REAL")
    add("Brasil, ARTESP (concessões de SP)", "2025; pista dupla, entorno rural", A, indicadores(s, A), "RUA REAL")
    add("Reino Unido, STATS19", "2025; Motorway e A(M)", A, indicadores(uk, A), "RUA REAL", uk_bvkm, "ESTIMATIVA (tráfego DfT)")
    add("EUA, CRSS + FARS", "2024; Interstate", A, eua_indicadores(us, us_fatal, A),
        "ESTIMATIVA (CRSS com peso) + RUA REAL (FARS)", us_bvkm, "ESTIMATIVA (VMT FHWA)")
    add("França, BAAC", "2024; autoroute", A, indicadores(fr, A), "RUA REAL")
    add("Alemanha, Destatis 46241", "2025; Autobahn; tabela agregada", A, de[A], "RUA REAL (tabela agregada)")
    add("Brasil, PRF (rodovias federais)", "2024-2025; pista simples, fora de área urbana", R, indicadores(p, R), "RUA REAL")
    add("Brasil, ARTESP (concessões de SP)", "2025; pista simples, entorno rural", R, indicadores(s, R), "RUA REAL")
    add("Reino Unido, STATS19", "2025; estrada A rural, single carriageway", R, indicadores(uk, R), "RUA REAL")
    add("EUA, CRSS + FARS", "2024; rural, mão dupla, 2 faixas, 45 mph ou mais (aproximação)", R,
        eua_indicadores(us, us_fatal, R), "ESTIMATIVA (definição aproximada)")
    add("França, BAAC", "2024; nacional ou departamental, fora de aglomeração, mão dupla", R, indicadores(fr, R), "RUA REAL")
    add("Alemanha, Destatis 46241", "2025; fora da cidade sem Autobahn (inclui pista dupla)", R, de[R], "RUA REAL (tabela agregada)")

    # JSON
    chaves = ["base", "recorte", "via", "n_ferido", "traseiras_ferido", "pct_traseira", "pct_cadeia",
              "pct_traseira_entre_mortes", "mortes_por_mil", "acid_morte_por_mil", "pct_pico",
              "por_bilhao_vkm", "marcacao", "marcacao_vkm"]
    arred = lambda v: round(v, 1) if isinstance(v, float) else v
    destino = Path(__file__).resolve().parents[1] / "docs" / "dados" / "paises-mesma-via.json"
    json.dump({"gerado_por": "analises/paises_mesma_via.py", "acesso": "11/12/2026",
               "nota": "pct_traseira e os indicadores 'por mil' usam traseira OU em cadeia, entre acidentes com ferido ou morto.",
               "linhas": [{k: arred(l[k]) for k in chaves} for l in linhas]},
              open(destino, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    o = []
    w = o.append
    w("# Batida traseira no mesmo tipo de via: Brasil e outros países")
    w("")
    w("Gerado por `analises/paises_mesma_via.py`. Dados baixados e páginas consultadas em 11/12/2026.")
    w("Os números do JSON `docs/dados/paises-mesma-via.json` saem do mesmo script.")
    w("")
    w("## Resposta curta")
    w("")
    pa = {l["base"]: l for l in linhas if l["via"] == A}
    w(f"Sim, a diferença se mantém. Na autoestrada, o Brasil tem {fmt(pa['Brasil, PRF (rodovias federais)']['mortes_por_mil'])} (PRF) "
      f"e {fmt(pa['Brasil, ARTESP (concessões de SP)']['mortes_por_mil'])} (ARTESP) mortes por 1.000 batidas traseiras com ferido. "
      f"O Reino Unido tem {fmt(pa['Reino Unido, STATS19']['mortes_por_mil'])}, a França {fmt(pa['França, BAAC']['mortes_por_mil'])}, "
      f"a Alemanha {fmt(pa['Alemanha, Destatis 46241']['mortes_por_mil'])} e os EUA {fmt(pa['EUA, CRSS + FARS']['mortes_por_mil'])}.")
    bra = [pa[b]["mortes_por_mil"] for b in pa if b.startswith("Brasil")]
    fora = [pa[b]["mortes_por_mil"] for b in pa if not b.startswith("Brasil")]
    w(f"Comparar só autoestrada com autoestrada não apaga a distância: o Brasil fica de {br(min(bra) / max(fora), 1)} "
      f"a {br(max(bra) / min(fora), 1)} vezes acima.")
    pr = {l["base"]: l for l in linhas if l["via"] == R}
    w(f"Na rodovia rural de pista simples, a distância diminui contra a França: PRF {fmt(pr['Brasil, PRF (rodovias federais)']['mortes_por_mil'])}, "
      f"ARTESP {fmt(pr['Brasil, ARTESP (concessões de SP)']['mortes_por_mil'])}, França {fmt(pr['França, BAAC']['mortes_por_mil'])}, "
      f"EUA {fmt(pr['EUA, CRSS + FARS']['mortes_por_mil'])} (aproximação), Reino Unido {fmt(pr['Reino Unido, STATS19']['mortes_por_mil'])} "
      f"e Alemanha {fmt(pr['Alemanha, Destatis 46241']['mortes_por_mil'])}.")
    w(f"Um alerta: na autoestrada, a traseira é só {fmt(pa['Brasil, PRF (rodovias federais)']['pct_traseira'], 1, '%')} (PRF) e "
      f"{fmt(pa['Brasil, ARTESP (concessões de SP)']['pct_traseira'], 1, '%')} (ARTESP) dos acidentes com ferido. Lá fora é perto de 50%. "
      "Parte da letalidade alta pode vir de traseira leve com ferido que não entra no registro brasileiro. Veja os limites no fim.")
    w("")
    for via, titulo in ((A, "Autoestrada (pista dupla, alta velocidade)"), (R, "Rodovia rural de pista simples")):
        w(f"## {titulo}")
        w("")
        w("| Base | Recorte | Acidentes com ferido ou morto | Traseira ou em cadeia | Só em cadeia | Traseira, entre os com morte | Mortes por 1.000 traseiras com ferido | Acidentes com morte por 1.000 traseiras com ferido | Traseiras no pico (6h-10h e 16h-20h) | Traseiras com ferido por bilhão de veículo-km | Marcação |")
        w("|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|")
        for l in linhas:
            if l["via"] != via:
                continue
            w(f"| {l['base']} | {l['recorte']} | {br(l['n_ferido'], 0)} | {fmt(l['pct_traseira'], 1, '%')} | {fmt(l['pct_cadeia'], 1, '%')} | "
              f"{fmt(l['pct_traseira_entre_mortes'], 1, '%')} | {fmt(l['mortes_por_mil'])} | {fmt(l['acid_morte_por_mil'])} | "
              f"{fmt(l['pct_pico'], 1, '%')} | {fmt(l['por_bilhao_vkm'], 0)} | {l['marcacao']} |")
        w("")
    w("Traseiras com ferido por bilhão de veículo-km:")
    w(f"- Reino Unido: tráfego em Motorway e A(M) de 2025 = {br(uk_bvkm, 1)} bilhões de veículo-km (DfT). ESTIMATIVA oficial do DfT.")
    w(f"- EUA: tráfego na Interstate de 2024 = {br(us_bvkm, 1)} bilhões de veículo-km (FHWA VM-2). ESTIMATIVA oficial da FHWA. O numerador também é estimado (CRSS).")
    w("- Brasil: NÃO ENCONTRADO. Não achei veículo-km aberto por tipo de pista nas rodovias federais nem nas concessões de SP.")
    w("- França e Alemanha: não calculado nesta rodada (não busquei o tráfego por tipo de via).")
    w("- Rodovia rural de pista simples: NÃO ENCONTRADO em todos. O DfT só separa estrada A rural, sem separar pista simples.")
    w("")
    w("Reino Unido, teste de sensibilidade: entre as traseiras com ferido, a parte em que o carro atingido "
      f"estava parado na fila ou freando (manobra 3 ou 4) é {fmt(100 * uk_fila[A][0] / uk_fila[A][1], 1, '%')} na autoestrada "
      f"e {fmt(100 * uk_fila[R][0] / uk_fila[R][1], 1, '%')} na estrada A rural de pista simples.")
    w("")
    w("## Como cada base marca a batida traseira")
    w("")
    w("Em todas as linhas, \"traseira\" quer dizer traseira OU em cadeia. As bases separam essas duas de jeitos diferentes. Somar as duas deixa o conceito igual.")
    w("")
    w("- PRF: `tipo_acidente` \"Colisão traseira\" ou \"Engavetamento\". Em cadeia = \"Engavetamento\". Autoestrada = `tipo_pista` Dupla e `uso_solo` Não (Não = fora de área urbana). Rural simples = `tipo_pista` Simples e `uso_solo` Não.")
    w("- ARTESP: `SUBCLASSE` \"COLISÃO-TRASEIRA\" ou `CLASSE` \"ENGAVETAMENTO\". Acidente = CONCESSIONARIA + NUMERO_OCORRENCIA + DATA. Feridos e mortos = maior valor entre as linhas do acidente. Autoestrada = `TIPO_PISTA` DUPLA e `CARACTERISTICA_LINDEIRA` RURAL.")
    w("- Reino Unido (STATS19): o acidente tem um veículo atingido atrás (`first_point_of_impact` = 2, Back) e outro que bateu de frente (`first_point_of_impact` = 1, Front). Em cadeia = essa regra com 3 ou mais veículos. Autoestrada = `first_road_class` 1 (Motorway) ou 2 (A(M)). Rural simples = `first_road_class` 3 (A), `road_type` 6 (single carriageway), `urban_or_rural_area` 2.")
    w("- EUA (CRSS): `MANCOL_IM` = 1 (Front-to-Rear, valor imputado pela NHTSA). Em cadeia = traseira com `VE_TOTAL` 3 ou mais. Com ferido = `MAXSEV_IM` de 1 a 5. Cada acidente pesa `WEIGHT`. Autoestrada = `INT_HWY` 1 (Interstate). O CRSS não tem a classe funcional da via; só diz se é Interstate.")
    w("- EUA (FARS): `MAN_COLL` = 1. Autoestrada = `FUNC_SYS` 1 (Interstate). Dá as mortes (`FATALS`) e os acidentes com morte. As mortes por 1.000 dos EUA = mortes da FARS / traseiras com ferido do CRSS, mesmo ano.")
    w("- EUA, rural simples (aproximação): veículo 1 em via de mão dupla sem canteiro (`VTRAFWAY` 1), 2 faixas (`VNUM_LAN` 2), limite de 45 mph ou mais, fora da Interstate. Rural = área da amostra no CRSS (`URBANICITY` 2) e `RUR_URB` 1 com `FUNC_SYS` 3 a 7 na FARS. As duas regras de \"rural\" não são iguais.")
    w("- França (BAAC): `col` 2 (dois veículos, por trás) ou `col` 4 (três ou mais, em cadeia). Autoestrada = `catr` 1. Rural simples = `catr` 2 ou 3, `agg` 1, `circ` 2, sem trecho de autoroute.")
    w("- Alemanha (Destatis 46241): Unfallart 2, \"Zusammenstoß mit anderem Fahrzeug, das vorausfährt oder wartet\" (batida no veículo da frente ou parado esperando). Não separa a batida em cadeia. Autoestrada = Autobahn. \"Rural\" = fora da cidade sem Autobahn, com pista simples e dupla juntas.")
    w("")
    w("## Fontes")
    w("")
    w("Todas acessadas em 11/12/2026.")
    w("")
    w("- Reino Unido, STATS19 2025 (dado final, publicado em 30/07/2026): https://www.gov.uk/government/statistics/road-safety-data . Arquivos `dft-road-casualty-statistics-{collision,vehicle,casualty}-2025.csv` em https://data.dft.gov.uk/road-accidents-safety-data/ . Guia de códigos 2025 (xlsx) na mesma página. Licença: Open Government Licence v3.0.")
    w("- Reino Unido, tráfego por tipo de via: `region_traffic_by_road_type.csv`, https://storage.googleapis.com/dft-statistics/road-traffic/downloads/data-gov-uk/region_traffic_by_road_type.csv (página https://roadtraffic.dft.gov.uk/downloads). Unidade: veículo-milha. Cobre a Grã-Bretanha, como o STATS19. Licença: Open Government Licence v3.0 (padrão do DfT; não conferi o texto na página do arquivo).")
    w("- EUA, CRSS 2024: https://static.nhtsa.gov/nhtsa/downloads/CRSS/2024/CRSS2024CSV.zip . Domínio público (governo federal dos EUA).")
    w("- EUA, FARS 2024: https://static.nhtsa.gov/nhtsa/downloads/FARS/2024/National/FARS2024NationalCSV.zip . Domínio público. Usei 2024, não a FARS 2023 já baixada, para casar com o ano do CRSS.")
    w("- EUA, veículo-milha 2024: FHWA, Highway Statistics 2024, tabela VM-2, https://www.fhwa.dot.gov/policyinformation/statistics/2024/vm2.cfm (publicada em 17/10/2025). Interstate rural 271.834 + urbana 582.579 milhões de veículo-milha. Domínio público.")
    w("- França, BAAC 2024: data.gouv.fr, \"Bases de données annuelles des accidents corporels de la circulation routière\". Licence Ouverte (Etalab).")
    w("- Alemanha: Statistisches Bundesamt (Destatis), estatística 46241 (Straßenverkehrsunfälle), ano 2025. A API do GENESIS-Online pediu login (resposta de erro código 15 sem conta). Usei o espelho aberto DBnomics, série DESTATIS/46241BJ004 (https://db.nomics.world/DESTATIS/46241BJ004, atualizado em 07/07/2026). Conferência: a soma da Autobahn bate com a série 46241BJ001 (19.262 acidentes com ferido em 2025). Licença da origem: Datenlizenz Deutschland, Namensnennung 2.0 (dl-de/by-2-0). É só tabela agregada: não tem hora nem linha por acidente.")
    w("- Brasil, PRF datatran 2024 e 2025: dados abertos da PRF (gov.br/prf). ARTESP 2025: dados abertos da ARTESP (Creative Commons Attribution). Mesmas bases de `comparacao-paises.md`.")
    w("")
    w("## Limites")
    w("")
    w("- Mortes não são contadas igual. Reino Unido, França, Alemanha e EUA contam quem morre em até 30 dias. PRF e ARTESP anotam a morte no registro da ocorrência; mortes depois, no hospital, podem ficar de fora. Se for assim, o Brasil está SUBCONTADO e a distância real seria maior. HIPÓTESE: não conferi a regra de prazo no dicionário da PRF.")
    w("- \"Com ferido\" também varia. Um país que registra menos feridos leves tem denominador menor e letalidade maior. Isso pode pesar a favor de números altos no Brasil. Indício: na autoestrada, a traseira pesa cerca de metade dos acidentes com ferido lá fora e só um quarto no Brasil; entre os acidentes com morte, a diferença é menor. Não medi esse efeito.")
    w("- Pista dupla rural no Brasil não é igual a autoestrada. Tem trecho com retorno em nível, acesso direto e travessia de pedestre. É o recorte mais perto que as bases permitem.")
    w("- EUA: o CRSS é amostra. Os números com peso são ESTIMATIVA e não calculei o erro-padrão (precisa do desenho PSU/PSUSTRAT). Interstate não inclui as outras freeways.")
    w("- EUA, rural simples: CRSS e FARS usam regras diferentes de \"rural\". Trate só como ordem de grandeza.")
    w("- Alemanha: a categoria rural junta pista simples e dupla fora da cidade (sem Autobahn). Não há hora, então o pico fica vazio.")
    w("- Reino Unido: a regra de traseira depende de os dois pontos de impacto estarem preenchidos. Acidentes com impacto \"desconhecido\" ficam fora da traseira.")
    w("- Os códigos de \"traseira\" não são idênticos entre países. Compare a ordem de grandeza, não a casa decimal.")
    w("- Anos diferentes: Brasil 2024-2025, Reino Unido e Alemanha 2025, EUA e França 2024.")
    w("- O pico de 6h a 10h e de 16h a 20h cobre 33% do dia. Acima de 33% quer dizer batida concentrada no horário de fila.")
    print("\n".join(o))


if __name__ == "__main__":
    main(sys.argv[1])
