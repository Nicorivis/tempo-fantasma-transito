"""Motos e bicicletas em São Paulo (dados abertos do Infosiga SP, Detran-SP).

Perguntas:
1. Quantos motociclistas, ciclistas e pedestres morreram por ano (2015 em diante)
   na cidade de São Paulo e no resto do estado?
2. Nas avenidas que ganharam a Faixa Azul de motos, as mortes e os sinistros com
   vítima caíram mais (ou subiram menos) que no resto da cidade, na mesma janela de tempo?
3. Quantos motociclistas (CID-10 V20-V29) e ciclistas (V10-V19) morreram por ano no Brasil
   e no Espírito Santo, segundo o SIM do Ministério da Saúde (DATASUS)? (opcional: só se a
   subpasta datasus existir; veja ler_sim)

Fonte: Governo de SP / Detran-SP, Infosiga, arquivo "dados_infosiga.zip"
(https://infosiga.detran.sp.gov.br/painel/download/file/dados_infosiga.zip),
baixado em 11/12/2026. Data dos dados no pacote: 13/11/2026. Os arquivos não vão para o Git:
ficam na pasta passada como argumento (subpasta infosiga/csv).

Limites (leia antes de usar os números):
- Mortes são pessoas com gravidade "FATAL" no arquivo de pessoas, contadas pelo ano do sinistro.
  O Infosiga conta mortes até 30 dias depois do sinistro. 2026 vai só até outubro e ainda pode crescer.
- Sinistros não fatais só existem a partir de 2019.
- A Faixa Azul cobre trechos, não a avenida inteira. Aqui a conta usa a avenida inteira
  (pelo nome do logradouro). Isso dilui o efeito, para cima ou para baixo.
- As datas de início vêm da imprensa citando a CET (CNN Brasil, 29/07/2025; Diário do Transporte,
  02/12/2023). Só entram vias com mês conhecido. O mês de início fica fora das duas janelas.
- Não há volume de motos por via. Mais motos na faixa podem trazer mais sinistros sem mais risco.
- Comparação simples antes e depois, com o resto da cidade como referência. Não é estudo causal.

Uso:
  python -I analises/moto_ciclo.py dados-brutos/moto-ciclo docs/dados/moto-ciclo.json > docs/dados/moto-ciclo.md
"""
import csv
import glob
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

# Último mês usado nas janelas "depois". Out/2026 existe, mas fica de fora porque
# mortes e registros tardios ainda entram nos meses mais recentes.
ULTIMO_MES = (2026, 9)
JANELA_MAX = 36  # meses antes e depois, no máximo

# Vias com Faixa Azul e mês de início (ano, mês). Padrão = expressão regular sobre o
# nome do logradouro sem acento e em maiúsculas. Fonte das datas: CET via CNN Brasil (29/07/2025).
# Atenção: a grafia muda com o tempo. Até 2023 a 23 de Maio aparece como "VINTE E TRES DE MAIO";
# a Miguel Yunes aparece como "RUA" e depois como "AVENIDA". Os padrões aceitam as duas.
# Entradas "ACESSO ..." (alças) ficam de fora em todas as vias.
FAIXA_AZUL = [
    ("Av. 23 de Maio", (2022, 1), r"^(AVENIDA|AV\.?) (23|VINTE E TRES) DE MAIO"),
    ("Av. dos Bandeirantes", (2022, 10), r"^((AVENIDA|AV\.?) )?DOS BANDEIRANTES$"),
    ("Av. Sumaré e Av. Paulo VI", (2023, 11), r"^(AVENIDA|AV\.?) (SUMARE|PAULO VI)\b"),
    ("Av. Miguel Yunes", (2023, 11), r"^(AVENIDA|AV\.?|RUA|R\.) MIGUEL YUNES"),
    ("Av. Brig. Faria Lima", (2023, 12), r"^(AVENIDA|AV\.?) (BRIGADEIRO |BRIG )?FARIA LIMA"),
    ("Av. Zaki Narchi", (2023, 12), r"^(AVENIDA|AV\.?) ZAKI NARCHI"),
    ("Av. Luiz Dumont Villares", (2023, 12), r"^(AVENIDA|AV\.?) LUIZ DUMONT VILLARES"),
    ("Av. Jacu-Pêssego", (2023, 12), r"^(AVENIDA|AV\.?) JACU ?PESSEGO"),
    ("Av. Washington Luís", (2024, 5), r"^(AVENIDA|AV\.?) WASHINGTON LUIS"),
    ("Elevado João Goulart (Minhocão)", (2024, 6), r"(ELEVADO|AVENIDA|AV\.?) (PRESIDENTE |PRES )?JOAO GOULART"),
    ("Av. Salim Farah Maluf", (2024, 7), r"^(AVENIDA|AV\.?) SALIM FARAH MALUF"),
    ("Av. Sen. Teotônio Vilela", (2024, 9), r"^(AVENIDA|AV\.?) (SENADOR |SEN\.? )?TEOTONIO VILELA"),
    ("Av. Escola Politécnica", (2024, 9), r"^(AVENIDA|AV\.?) ESCOLA POLITECNICA"),
    ("Av. Prof. Abraão de Morais", (2024, 10), r"^(AVENIDA|AV\.?) (PROFESSOR |PROF\.? )?ABRAAO DE MORA"),
    ("Av. Dr. Ricardo Jafet", (2024, 10), r"^(AVENIDA|AV\.?) (DOUTOR |DR\.? )?RICARDO JAFET"),
]
FAIXA_AZUL = [(n, m, re.compile(p)) for n, m, p in FAIXA_AZUL]

MODOS = {"MOTOCICLETA": "moto", "BICICLETA": "bicicleta", "PEDESTRE": "pedestre", "AUTOMOVEL": "automovel"}


def sem_acento(texto):
    """Maiúsculas, sem acento e sem espaços repetidos (o Infosiga mistura grafias)."""
    t = unicodedata.normalize("NFKD", texto or "").encode("ascii", "ignore").decode()
    return " ".join(t.upper().split())


def ler(padrao):
    """Lê todos os CSV do Infosiga que casam com o padrão (latin-1, separador ;)."""
    for arquivo in sorted(glob.glob(padrao)):
        with open(arquivo, encoding="latin-1", newline="") as f:
            yield from csv.DictReader(f, delimiter=";")


def mes_num(ano, mes):
    """Mês como número corrido, para somar e subtrair janelas."""
    return ano * 12 + (mes - 1)


def br(x, casas=1):
    """Número com vírgula decimal."""
    return f"{x:.{casas}f}".replace(".", ",")


def mil(n):
    return f"{n:,}".replace(",", ".")


def variacao(antes, depois):
    if not antes:
        return "-"
    v = 100 * (depois - antes) / antes
    return ("+" if v > 0 else "") + br(v) + "%"


def carregar(pasta):
    """Devolve (sinistros da cidade de SP por id, mortes por pessoa)."""
    base = str(Path(pasta) / "infosiga" / "csv")
    sinistros = {}
    for s in ler(base + "/sinistros_*.csv"):
        if s["municipio"] != "SAO PAULO":
            continue
        try:
            ano, mes = int(s["ano_sinistro"]), int(s["mes_sinistro"])
        except ValueError:
            continue
        sinistros[s["id_sinistro"]] = {
            "mes": mes_num(ano, mes),
            "via": sem_acento(s["logradouro"]),
            "tipo": s["tipo_registro"],
        }
    mortes = []  # (id_sinistro, ano, cidade_sp, modo)
    for p in ler(base + "/pessoas_*.csv"):
        if p["gravidade_lesao"] != "FATAL":
            continue
        mortes.append((p["id_sinistro"], p["ano_sinistro"], p["municipio"] == "SAO PAULO",
                       MODOS.get(p["modo_transporte_vitima"], "outros")))
    return sinistros, mortes


def series_anuais(mortes):
    """Mortes por ano e modo, cidade de SP e resto do estado."""
    serie = defaultdict(Counter)
    for _, ano, sp, modo in mortes:
        chave = "cidade_sp" if sp else "resto_estado"
        serie[(chave, ano)][modo] += 1
        serie[(chave, ano)]["total"] += 1
    return serie


def via_faixa_azul(via):
    for nome, _, padrao in FAIXA_AZUL:
        if padrao.search(via):
            return nome
    return None


def antes_depois(sinistros, mortes):
    """Para cada via: mortes e sinistros com vítima na janela antes e depois, e o resto da cidade."""
    # Contagens mensais por via (ou "resto") de: sinistros com vítima, mortes, mortes de motociclistas e de pedestres.
    mensal = defaultdict(Counter)
    for s in sinistros.values():
        if s["tipo"] in ("SINISTRO FATAL", "SINISTRO NAO FATAL"):
            nome = via_faixa_azul(s["via"]) or "resto"
            mensal[(nome, s["mes"])]["sinistros_vitima"] += 1
    for id_s, _, sp, modo in mortes:
        s = sinistros.get(id_s)
        if not sp or not s:
            continue
        nome = via_faixa_azul(s["via"]) or "resto"
        mensal[(nome, s["mes"])]["mortes"] += 1
        if modo in ("moto", "pedestre"):
            mensal[(nome, s["mes"])]["mortes_" + modo] += 1
    fim = mes_num(*ULTIMO_MES)
    linhas = []
    for nome, (ano, mes), _ in FAIXA_AZUL:
        inicio = mes_num(ano, mes)
        janela = min(JANELA_MAX, fim - inicio)
        # Sinistros não fatais começam em jan/2019: a janela "antes" não pode passar disso.
        janela_vitima = min(janela, inicio - mes_num(2019, 1))
        linha = {"via": nome, "inicio": f"{mes:02d}/{ano}", "janela_meses": janela,
                 "janela_meses_sinistros": janela_vitima}
        for quem in (nome, "resto"):
            for medida in ("mortes", "mortes_moto", "mortes_pedestre", "sinistros_vitima"):
                j = janela_vitima if medida == "sinistros_vitima" else janela
                a = sum(mensal[(quem, m)][medida] for m in range(inicio - j, inicio))
                d = sum(mensal[(quem, m)][medida] for m in range(inicio + 1, inicio + j + 1))
                chave = medida if quem == nome else "cidade_" + medida
                linha[chave] = [a, d]
        linhas.append(linha)
    return linhas


def ler_sim(pasta):
    """Lê as tabelas do TabNet (formato "prn", separador ;) salvas em datasus/sim_brasil.html e sim_es.html.

    Elas foram baixadas com um POST no formulário do TabNet (sim/cnv/ext10uf.def): Linha = Ano do Óbito,
    Coluna = Grupo CID10, Incremento = Óbitos p/Residênc, Grupo CID10 = 2 (ciclista) e 3 (motociclista),
    anos 2010 a 2026, formato prn. Para o ES, Unidade da Federação = 8.
    """
    saida = {}
    for nome in ("brasil", "es"):
        arquivo = Path(pasta) / "datasus" / f"sim_{nome}.html"
        if not arquivo.exists():
            continue
        texto = arquivo.read_text(encoding="latin-1")
        tabela = {}
        for linha in re.findall(r'^"(\d{4})";(\d+);(\d+);\d+\s*$', texto, re.M):
            ano, ciclista, moto = linha
            tabela[ano] = {"bicicleta": int(ciclista), "moto": int(moto)}
        saida[nome] = tabela
    return saida


def ler_sim_transporte(pasta):
    """Lê datasus/sim_es_transporte.html: ES, Linha = Ano, Coluna = Grupo CID10, Grande Grupo = V01-V99.

    Colunas (na ordem do TabNet): pedestre, ciclista, motociclista, triciclo, automóvel, caminhonete,
    pesado, ônibus, outros terrestres (V80-V89), água, aéreo, outros e não especificados, total.
    O TabNet escreve "-" para zero.
    """
    arquivo = Path(pasta) / "datasus" / "sim_es_transporte.html"
    if not arquivo.exists():
        return {}
    texto = arquivo.read_text(encoding="latin-1")
    tabela = {}
    for linha in texto.splitlines():
        partes = linha.strip().split(";")
        if len(partes) != 14 or not re.fullmatch(r'"\d{4}"', partes[0]):
            continue
        n = [0 if p == "-" else int(p) for p in partes[1:]]
        tabela[partes[0].strip('"')] = {"moto": n[2], "outros": n[8], "total": n[12]}
    return tabela


def main(pasta, saida_json=None):
    sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
    sinistros, mortes = carregar(pasta)
    serie = series_anuais(mortes)
    anos = sorted({a for (_, a) in serie if a.isdigit() and int(a) >= 2015})

    print("# Motos e bicicletas: mortes em São Paulo, a Faixa Azul (Infosiga SP) e Brasil e ES (SIM)")
    print()
    print("Gerado por `analises/moto_ciclo.py`. Não edite à mão.")
    print()
    print("Fonte: Infosiga SP (Detran-SP), `dados_infosiga.zip`, dados de 13/11/2026, baixado em 11/12/2026. "
          "Tudo aqui é **RUA REAL** (registro oficial), contado por este script. "
          "Mortes = pessoas com lesão FATAL (até 30 dias), pelo ano do sinistro. "
          "**2026 vai só até outubro e ainda pode crescer.**")
    print()
    print("## 1. Mortes por ano e modo de transporte")
    print()
    for chave, titulo in (("cidade_sp", "Cidade de São Paulo"), ("resto_estado", "Resto do estado de SP")):
        print(f"### {titulo}")
        print()
        print("| Ano | Total | Motociclistas | Parte moto | Ciclistas | Pedestres | Ocupantes de automóvel |")
        print("|---|---:|---:|---:|---:|---:|---:|")
        for a in anos:
            c = serie[(chave, a)]
            nota = " (até out)" if a == "2026" else ""
            parte = br(100 * c["moto"] / c["total"]) + "%" if c["total"] else "-"
            print(f"| {a}{nota} | {mil(c['total'])} | {mil(c['moto'])} | {parte} | {mil(c['bicicleta'])} | "
                  f"{mil(c['pedestre'])} | {mil(c['automovel'])} |")
        print()
    c15, c25 = serie[("cidade_sp", "2015")], serie[("cidade_sp", "2025")]
    r15, r25 = serie[("resto_estado", "2015")], serie[("resto_estado", "2025")]
    print("Variação 2015 para 2025:")
    print()
    print("| Recorte | Motociclistas | Ciclistas | Total |")
    print("|---|---:|---:|---:|")
    print(f"| Cidade de SP | {variacao(c15['moto'], c25['moto'])} | {variacao(c15['bicicleta'], c25['bicicleta'])} | {variacao(c15['total'], c25['total'])} |")
    print(f"| Resto do estado | {variacao(r15['moto'], r25['moto'])} | {variacao(r15['bicicleta'], r25['bicicleta'])} | {variacao(r15['total'], r25['total'])} |")
    print()
    print("Leitura: a contagem não divide pela frota nem pelos quilômetros rodados. "
          "A frota de motos e as entregas por app cresceram no período, então a taxa de risco por moto "
          "não sai desta tabela. **INFERÊNCIA.**")
    print()

    linhas = antes_depois(sinistros, mortes)
    print("## 2. Faixa Azul: antes e depois, avenida por avenida")
    print()
    print("Janela igual antes e depois do mês de início (até 36 meses; o mês de início fica fora). "
          f"Último mês usado: {ULTIMO_MES[1]:02d}/{ULTIMO_MES[0]}. "
          "A avenida inteira entra na conta, não só o trecho com faixa. "
          "\"Cidade\" = todas as outras vias da cidade (sem as avenidas da lista), na mesma janela. "
          "Sinistros com vítima só existem desde 2019, então a janela deles pode ser menor.")
    print()
    print("| Via | Início | Janela (meses) | Mortes antes / depois | Motociclistas mortos antes / depois | "
          "Pedestres mortos antes / depois | Sinistros com vítima antes / depois | Mortes no resto da cidade |")
    print("|---|---|---:|---:|---:|---:|---:|---:|")
    soma = Counter()
    for l in linhas:
        m, mm, mp, sv, cm = l["mortes"], l["mortes_moto"], l["mortes_pedestre"], l["sinistros_vitima"], l["cidade_mortes"]
        print(f"| {l['via']} | {l['inicio']} | {l['janela_meses']} | {m[0]} / {m[1]} | {mm[0]} / {mm[1]} | "
              f"{mp[0]} / {mp[1]} | {mil(sv[0])} / {mil(sv[1])} ({variacao(*sv)}) | {variacao(*cm)} |")
        for k in ("mortes", "mortes_moto", "mortes_pedestre", "sinistros_vitima",
                  "cidade_mortes", "cidade_mortes_moto", "cidade_mortes_pedestre", "cidade_sinistros_vitima"):
            soma[k + "_a"] += l[k][0]
            soma[k + "_d"] += l[k][1]
    print()
    print("### Soma das avenidas (cada uma com sua janela) contra o resto da cidade nas mesmas janelas")
    print()
    print("O \"resto da cidade\" entra uma vez por avenida (soma das janelas), só para dar a variação de referência.")
    print()
    print("| Medida | Avenidas com Faixa Azul: antes | depois | variação | Resto da cidade: variação | Razão (avenidas / cidade) |")
    print("|---|---:|---:|---:|---:|---:|")
    resumo = {}
    for k, nome in (("mortes", "Mortes (todos)"), ("mortes_moto", "Motociclistas mortos"),
                    ("mortes_pedestre", "Pedestres mortos"), ("sinistros_vitima", "Sinistros com vítima")):
        a, d = soma[k + "_a"], soma[k + "_d"]
        ca, cd = soma["cidade_" + k + "_a"], soma["cidade_" + k + "_d"]
        razao = (d / a) / (cd / ca) if a and ca and cd else None
        resumo[k] = {"antes": a, "depois": d, "cidade_antes": ca, "cidade_depois": cd,
                     "razao": round(razao, 3) if razao else None}
        print(f"| {nome} | {mil(a)} | {mil(d)} | {variacao(a, d)} | {variacao(ca, cd)} | "
              f"{br(razao, 2) if razao else '-'} |")
    print()
    print("Razão abaixo de 1 = as avenidas foram melhor que o resto da cidade; acima de 1 = pior. "
          "Com poucas mortes por avenida, a variação de uma avenida sozinha é quase só acaso: "
          "olhe a soma. Esta conta é **INFERÊNCIA** a partir de **RUA REAL**, sem volume de tráfego "
          "e sem grupo de controle escolhido a dedo. Não é avaliação causal.")
    print()
    # Incerteza aproximada da razão de mortes: com contagens de Poisson, o erro do log da razão
    # é sqrt(1/a + 1/d + 1/ca + 1/cd). Intervalo de 95% = razão × exp(±1,96 × erro).
    import math
    for k, nome in (("mortes", "mortes (todos)"), ("mortes_moto", "motociclistas mortos")):
        r = resumo[k]
        if r["razao"] and all(r[x] for x in ("antes", "depois", "cidade_antes", "cidade_depois")):
            ep = math.sqrt(sum(1 / r[x] for x in ("antes", "depois", "cidade_antes", "cidade_depois")))
            lo, hi = r["razao"] * math.exp(-1.96 * ep), r["razao"] * math.exp(1.96 * ep)
            r["ic95"] = [round(lo, 2), round(hi, 2)]
            print(f"- Intervalo aproximado de 95% da razão de {nome}: {br(lo, 2)} a {br(hi, 2)} "
                  f"(Poisson; ignora que as janelas se sobrepõem). Se o intervalo inclui 1, os dados "
                  f"não separam efeito de acaso.")
    print()

    sim = ler_sim(pasta)
    if sim:
        print("## 3. Brasil e Espírito Santo: óbitos de motociclistas e ciclistas no SIM (DATASUS)")
        print()
        print("Fonte: Ministério da Saúde, SIM, TabNet \"Óbitos por causas externas\" (ext10uf.def), "
              "Grupo CID-10 V10-V19 (ciclista) e V20-V29 (motociclista), por residência, baixado em 11/12/2026. "
              "**2025 é preliminar (extração de 28/07/2026). 2026 é parcial e preliminar.** "
              "O SIM conta todas as mortes por esses códigos, em rua e estrada, e não depende do registro policial. "
              "Ele não diz onde foi a batida nem se havia faixa de moto ou ciclovia.")
        print()
        print("| Ano | Brasil: motociclistas | Brasil: ciclistas | ES: motociclistas | ES: ciclistas |")
        print("|---|---:|---:|---:|---:|")
        for a in sorted(sim["brasil"]):
            b, e = sim["brasil"][a], sim.get("es", {}).get(a, {})
            nota = " (preliminar)" if a == "2025" else " (parcial)" if a == "2026" else ""
            print(f"| {a}{nota} | {mil(b['moto'])} | {mil(b['bicicleta'])} | {mil(e.get('moto', 0))} | {mil(e.get('bicicleta', 0))} |")
        print()
        b, e = sim["brasil"], sim.get("es", {})
        if "2019" in b and "2024" in b:
            print(f"Variação 2019 para 2024 (último ano fechado): Brasil, motociclistas {variacao(b['2019']['moto'], b['2024']['moto'])}, "
                  f"ciclistas {variacao(b['2019']['bicicleta'], b['2024']['bicicleta'])}; "
                  f"ES, motociclistas {variacao(e['2019']['moto'], e['2024']['moto'])}, "
                  f"ciclistas {variacao(e['2019']['bicicleta'], e['2024']['bicicleta'])}. "
                  "Contagem bruta, sem dividir por frota ou população. **RUA REAL** (registro de óbito).")
            print()
        transp = ler_sim_transporte(pasta)
        if transp:
            print("### Cuidado: parte da alta no ES é mudança de código, não mais mortes")
            print()
            print("Mesmo TabNet, ES, todos os grupos de acidente de transporte (V01-V99), por residência. "
                  "\"Outros terrestres\" = V80-V89, onde cai a morte em que o atestado não diz o tipo de veículo da vítima (V87 a V89). "
                  "Quando o atestado melhora, a morte sai de \"outros\" e entra em \"motociclista\".")
            print()
            print("| Ano | Motociclistas (V20-V29) | Outros terrestres (V80-V89) | Soma das duas | Todos os acidentes de transporte |")
            print("|---|---:|---:|---:|---:|")
            for a in sorted(transp):
                t = transp[a]
                print(f"| {a} | {mil(t['moto'])} | {mil(t['outros'])} | {mil(t['moto'] + t['outros'])} | {mil(t['total'])} |")
            print()
            t19, t24 = transp.get("2019"), transp.get("2024")
            if t19 and t24:
                print(f"De 2019 para 2024, no ES: motociclistas {variacao(t19['moto'], t24['moto'])}; "
                      f"motociclistas + outros terrestres {variacao(t19['moto'] + t19['outros'], t24['moto'] + t24['outros'])}; "
                      f"todos os acidentes de transporte {variacao(t19['total'], t24['total'])}. "
                      "A alta real de mortes de motociclistas no ES deve estar mais perto dos dois últimos números que do primeiro. **INFERÊNCIA.**")
                print()
            sim["es_transporte"] = transp

    if saida_json:
        dados = {
            "sim_datasus": sim,
            "fonte": "Infosiga SP (Detran-SP), dados de 13/11/2026, baixado em 11/12/2026",
            "aviso": "Contagem própria de registros oficiais. 2026 vai até outubro e é parcial.",
            "mortes_por_ano": {
                chave: {a: dict(serie[(chave, a)]) for a in anos}
                for chave in ("cidade_sp", "resto_estado")
            },
            "faixa_azul_por_via": linhas,
            "faixa_azul_soma": resumo,
        }
        with open(saida_json, "w", encoding="utf-8") as f:
            json.dump(dados, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(*sys.argv[1:3])
