"""Séries históricas do Brasil: batidas traseiras nas rodovias federais (PRF, 2007 a 2025),
frota de veículos (Senatran/Renavam, dezembro de cada ano) e idade da frota por ano de fabricação.
No fim, uma ESTIMATIVA de quando 25% e 50% da frota terá sido fabricada depois de 2029.

Fontes (baixadas em 11/12/2026; os arquivos não vão para o Git):
- PRF, dados abertos, "acidentes agrupados por ocorrência" (datatran2007.csv a datatran2025.csv),
  https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf
- Senatran/Renavam, "Frota de veículos" (por UF e tipo, dezembro de cada ano; por UF, município e ano
  de fabricação, dezembro de 2015 e de 2025),
  https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/estatisticas-frota-de-veiculos-senatran
  (2009 a 2012 não estão mais no site atual: vêm da cópia do antigo site do Denatran no Internet Archive).

Organização esperada da pasta de dados (veja docs/dados/brasil-series.md):
  <dados>/prf/datatranAAAA.csv
  <dados>/senatran/uf_tipo/AAAA.xls ou AAAA.xlsx
  <dados>/senatran/ano_fab/2015_municipio_anofab_anomod.xlsx e 2025_municipio_anofab_anomod.xlsx

Uso: python -I analises/brasil_series.py dados-brutos > docs/dados/brasil-series.md
O JSON para gráficos vai para docs/dados/brasil-series.json (ao lado do .md).

Os arquivos baixados são dados não confiáveis. Este script só lê; não executa nada que venha deles.
Planilhas .xls (formato antigo do Excel) são lidas por um leitor mínimo, feito aqui com a biblioteca
padrão, para não depender de pacotes de fora.
"""
import csv
import json
import re
import struct
import sys
import unicodedata
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

ANOS = list(range(2007, 2026))
ANO_AEB = 2029  # RELATO: ano em que o AEB passa a ser exigido em carro novo no Brasil (informado pelo projeto)
DATA_ACESSO = "11/12/2026"

# ---------------------------------------------------------------------------
# Formatação em português: ponto de milhar e vírgula decimal.
# ---------------------------------------------------------------------------


def mil(n):
    if n is None:
        return "-"
    return f"{int(round(n)):,}".replace(",", ".")


def dec(x, casas=1):
    if x is None:
        return "-"
    s = f"{x:,.{casas}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def pct(a, b, casas=1):
    return dec(100 * a / b, casas) + "%" if b else "-"


def sem_acento(s):
    s = unicodedata.normalize("NFKD", str(s))
    return "".join(c for c in s if not unicodedata.combining(c)).lower().strip()


# ---------------------------------------------------------------------------
# PRF: leitura e normalização.
# Todos os anos têm as mesmas colunas básicas (id, uf, br, km, causa_acidente, tipo_acidente,
# classificacao_acidente, mortos, feridos...). O que muda: aspas no cabeçalho (2012+), data
# (dd/mm/aaaa até 2011, aaaa-mm-dd depois, dd/mm/aa em 2016), km com ponto (até 2016) ou vírgula
# (2017+), coluna "ano" só até 2015, latitude/longitude só de 2017 em diante, e a lista de causas.
# ---------------------------------------------------------------------------

# Grafias normalizadas (minúsculas e sem acento) de cada grupo.
TIPO_TRASEIRA = {"colisao traseira"}
TIPO_ENGAVETAMENTO = {"engavetamento"}
CAUSA_DISTANCIA = {
    "nao guardar distancia de seguranca",  # lista antiga (2007 a 2020)
    "condutor deixou de manter distancia do veiculo da frente",  # lista nova (2020 a 2025)
}
CAUSA_REACAO = {
    "reacao tardia ou ineficiente do condutor",  # só existe de fato a partir de 2021
    "ausencia de reacao do condutor",
}
CAUSA_ATENCAO = {
    "falta de atencao",  # 2007 a 2016
    "falta de atencao a conducao",  # 2017 a 2020
}
COM_VITIMAS = {"com vitimas feridas", "com vitimas fatais"}


def inteiro(x):
    try:
        return int(float(str(x).replace(",", ".")))
    except (TypeError, ValueError):
        return 0


def br_numero(x):
    x = str(x).strip().replace(".0", "")
    return int(x) if x.isdigit() else None


def novo_bloco():
    return Counter()


def somar(c, l, tipo, causa):
    c["acidentes"] += 1
    vitimas = sem_acento(l["classificacao_acidente"]) in COM_VITIMAS
    c["acidentes_com_vitimas"] += vitimas
    mortos, feridos = inteiro(l["mortos"]), inteiro(l["feridos"])
    c["mortos"] += mortos
    if tipo in TIPO_TRASEIRA:
        c["traseiras"] += 1
        c["traseiras_com_vitimas"] += vitimas
        c["mortos_traseiras"] += mortos
        c["feridos_traseiras"] += feridos
        c["causa_distancia_traseiras"] += causa in CAUSA_DISTANCIA
        c["causa_reacao_traseiras"] += causa in CAUSA_REACAO
        c["causa_atencao_traseiras"] += causa in CAUSA_ATENCAO
    elif tipo in TIPO_ENGAVETAMENTO:
        c["engavetamentos"] += 1
        c["mortos_engavetamentos"] += mortos
        c["feridos_engavetamentos"] += feridos
    c["causa_distancia_todos"] += causa in CAUSA_DISTANCIA
    c["causa_reacao_todos"] += causa in CAUSA_REACAO


def ler_prf(pasta):
    """Devolve {ano: {"br": Counter, "es": Counter, "br101_es": Counter}} e notas de leitura."""
    out, notas = {}, {}
    for ano in ANOS:
        arq = pasta / f"datatran{ano}.csv"
        if not arq.exists():
            notas[ano] = "arquivo ausente"
            continue
        blocos = {"br": novo_bloco(), "es": novo_bloco(), "br101_es": novo_bloco()}
        tipos_vistos, ids = set(), Counter()
        with open(arq, encoding="latin-1", newline="") as f:
            for l in csv.DictReader(f, delimiter=";"):
                tipo = sem_acento(l["tipo_acidente"])
                causa = sem_acento(l["causa_acidente"])
                tipos_vistos.add(tipo)
                ids[l["id"]] += 1
                somar(blocos["br"], l, tipo, causa)
                if l["uf"].strip().upper() == "ES":
                    somar(blocos["es"], l, tipo, causa)
                    if br_numero(l["br"]) == 101:
                        somar(blocos["br101_es"], l, tipo, causa)
        out[ano] = blocos
        notas[ano] = {
            "engavetamento_existe": bool(tipos_vistos & TIPO_ENGAVETAMENTO),
            "ids_repetidos": sum(1 for v in ids.values() if v > 1),
        }
    return out, notas


# ---------------------------------------------------------------------------
# Leitor mínimo de planilhas. .xlsx é um zip com XML; .xls (BIFF8) fica dentro de um arquivo OLE.
# Só lê células de texto e número. Fórmulas: usa o último valor numérico salvo.
# ---------------------------------------------------------------------------


def _ole_fluxo(dados, nomes=("Workbook", "Book")):
    if dados[:8] != b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1":
        raise ValueError("não é planilha .xls")
    tam_setor = 1 << struct.unpack_from("<H", dados, 0x1E)[0]
    tam_mini = 1 << struct.unpack_from("<H", dados, 0x20)[0]
    n_fat, dir_ini = struct.unpack_from("<II", dados, 0x2C)
    corte, minifat_ini, n_minifat, difat_ini, n_difat = struct.unpack_from("<IIIII", dados, 0x38)
    por_setor = tam_setor // 4

    def setor(n):
        return dados[(n + 1) * tam_setor:(n + 2) * tam_setor]

    difat = list(struct.unpack_from("<109I", dados, 0x4C))
    s = difat_ini
    for _ in range(n_difat):
        v = struct.unpack("<%dI" % por_setor, setor(s))
        difat.extend(v[:-1])
        s = v[-1]
    fat = []
    for n in difat[:n_fat]:
        fat.extend(struct.unpack("<%dI" % por_setor, setor(n)))

    def cadeia(ini):
        partes, s, vistos = [], ini, set()
        while s < 0xFFFFFFFA and s not in vistos and s < len(fat):
            vistos.add(s)
            partes.append(setor(s))
            s = fat[s]
        return b"".join(partes)

    diretorio = cadeia(dir_ini)
    entradas = []
    for i in range(0, len(diretorio) - 127, 128):
        e = diretorio[i:i + 128]
        tam_nome = struct.unpack_from("<H", e, 64)[0]
        nome = e[:max(tam_nome - 2, 0)].decode("utf-16-le", "replace")
        ini, tam = struct.unpack_from("<II", e, 116)
        entradas.append((nome, e[66], ini, tam))
    for nome, tipo, ini, tam in entradas:
        if tipo == 2 and nome in nomes:
            if tam >= corte:
                return cadeia(ini)[:tam]
            mini = cadeia(entradas[0][2])
            b = cadeia(minifat_ini) if n_minifat else b""
            minifat = list(struct.unpack("<%dI" % (len(b) // 4), b))
            partes, s = [], ini
            while s < 0xFFFFFFFA and s < len(minifat):
                partes.append(mini[s * tam_mini:(s + 1) * tam_mini])
                s = minifat[s]
            return b"".join(partes)[:tam]
    raise ValueError("planilha sem fluxo Workbook")


def _rk(v):
    if v & 2:
        n = v >> 2
        if n & (1 << 29):
            n -= 1 << 30
    else:
        n = struct.unpack("<d", struct.pack("<Q", (v & 0xFFFFFFFC) << 32))[0]
    return n / 100 if v & 1 else n


class _Partes:
    """Lê a tabela de textos (SST), que pode estar quebrada em vários registros CONTINUE."""

    def __init__(self, partes):
        self.partes, self.i, self.p = partes, 0, 0

    def _proximo(self):
        while self.p >= len(self.partes[self.i]):
            self.i += 1
            self.p = 0

    def ler(self, n):
        out = b""
        while n:
            self._proximo()
            pedaco = self.partes[self.i][self.p:self.p + n]
            out += pedaco
            self.p += len(pedaco)
            n -= len(pedaco)
        return out

    def texto(self):
        cch = struct.unpack("<H", self.ler(2))[0]
        flags = self.ler(1)[0]
        rich = struct.unpack("<H", self.ler(2))[0] if flags & 8 else 0
        ext = struct.unpack("<I", self.ler(4))[0] if flags & 4 else 0
        largo, resto, chars = flags & 1, cch, []
        while resto:
            if self.p >= len(self.partes[self.i]):
                # o texto continua no registro seguinte, que começa com um novo byte de opções
                self.i += 1
                self.p = 0
                largo = self.ler(1)[0] & 1
                continue
            cabe = (len(self.partes[self.i]) - self.p) // (2 if largo else 1)
            n = min(resto, cabe)
            b = self.ler(n * (2 if largo else 1))
            chars.append(b.decode("utf-16-le") if largo else b.decode("latin-1"))
            resto -= n
        self.ler(4 * rich)
        self.ler(ext)
        return "".join(chars)


def ler_xls(caminho):
    wb = _ole_fluxo(Path(caminho).read_bytes())
    pos, sst, nomes, abas, atual, nivel, sst_partes = 0, [], [], [], None, 0, None
    while pos + 4 <= len(wb):
        tipo, tam = struct.unpack_from("<HH", wb, pos)
        r = wb[pos + 4:pos + 4 + tam]
        pos += 4 + tam
        if sst_partes is not None and tipo != 0x003C:
            leitor = _Partes(sst_partes)
            unicos = struct.unpack("<I", leitor.ler(8)[4:])[0]
            sst = [leitor.texto() for _ in range(unicos)]
            sst_partes = None
        if tipo == 0x00FC:  # SST
            sst_partes = [r]
        elif tipo == 0x003C and sst_partes is not None:  # CONTINUE
            sst_partes.append(r)
        elif tipo == 0x0085:  # BOUNDSHEET (nome da aba)
            cch, fl = r[6], r[7]
            nomes.append(r[8:8 + cch * 2].decode("utf-16-le") if fl & 1 else r[8:8 + cch].decode("latin-1"))
        elif tipo == 0x0809:  # BOF
            nivel += 1
            if nivel == 1 and struct.unpack_from("<H", r, 2)[0] == 0x0010:
                atual = {}
                abas.append((nomes[len(abas)] if len(abas) < len(nomes) else str(len(abas)), atual))
        elif tipo == 0x000A:  # EOF
            nivel -= 1
        elif atual is not None and nivel == 1:
            if tipo == 0x00FD:  # LABELSST
                lin, col, _, i = struct.unpack_from("<HHHI", r)
                atual[(lin, col)] = sst[i]
            elif tipo == 0x0203:  # NUMBER
                lin, col, _, v = struct.unpack_from("<HHHd", r)
                atual[(lin, col)] = v
            elif tipo == 0x027E:  # RK
                lin, col, _, v = struct.unpack_from("<HHHI", r)
                atual[(lin, col)] = _rk(v)
            elif tipo == 0x00BD:  # MULRK
                lin, c0 = struct.unpack_from("<HH", r)
                for k in range((len(r) - 6) // 6):
                    _, v = struct.unpack_from("<HI", r, 4 + 6 * k)
                    atual[(lin, c0 + k)] = _rk(v)
            elif tipo == 0x0204:  # LABEL
                lin, col, _, cch = struct.unpack_from("<HHHH", r)
                atual[(lin, col)] = r[9:9 + cch * 2].decode("utf-16-le") if r[8] & 1 else r[9:9 + cch].decode("latin-1")
            elif tipo == 0x0006:  # FORMULA com resultado numérico
                lin, col = struct.unpack_from("<HH", r)
                if r[12:14] != b"\xff\xff":
                    atual[(lin, col)] = struct.unpack_from("<d", r, 6)[0]
    return abas


NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
NS_REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"


def _coluna(ref):
    col = 0
    for ch in re.match(r"[A-Z]+", ref).group(0):
        col = col * 26 + ord(ch) - 64
    return col - 1


def _xlsx_abas(z):
    comp = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall(NS + "si"):
            comp.append("".join(t.text or "" for t in si.iter(NS + "t")))
    livro = ET.fromstring(z.read("xl/workbook.xml"))
    rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
    alvo = {r.get("Id"): r.get("Target") for r in rels}
    abas = []
    for s in livro.find(NS + "sheets"):
        t = alvo[s.get(NS_REL + "id")].lstrip("/")
        abas.append((s.get("name"), t if t.startswith("xl/") else "xl/" + t))
    return comp, abas


def _xlsx_linhas(z, comp, parte):
    """Gera (numero_da_linha, {coluna: valor}) sem guardar a planilha toda na memória."""
    for _, el in ET.iterparse(z.open(parte)):
        if el.tag != NS + "row":
            continue
        linha = {}
        for c in el.findall(NS + "c"):
            v = c.find(NS + "v")
            t = c.get("t")
            if t == "s" and v is not None:
                val = comp[int(v.text)]
            elif t == "inlineStr":
                val = "".join(x.text or "" for x in c.iter(NS + "t"))
            elif v is not None:
                try:
                    val = float(v.text)
                except ValueError:
                    val = v.text
            else:
                continue
            linha[_coluna(c.get("r"))] = val
        yield int(el.get("r")) - 1, linha
        el.clear()


def ler_xlsx(caminho):
    z = zipfile.ZipFile(caminho)
    comp, abas = _xlsx_abas(z)
    out = []
    for nome, parte in abas:
        cel = {}
        for lin, linha in _xlsx_linhas(z, comp, parte):
            for col, v in linha.items():
                cel[(lin, col)] = v
        out.append((nome, cel))
    return out


def ler_planilha(caminho):
    return ler_xlsx(caminho) if str(caminho).lower().endswith(".xlsx") else ler_xls(caminho)


# ---------------------------------------------------------------------------
# Senatran: frota por UF e tipo (dezembro). Procura a aba com o cabeçalho "TOTAL" e "AUTOMÓVEL",
# e as linhas "Brasil" e "Espírito Santo". Traço ("-") vale zero.
# ---------------------------------------------------------------------------


def numero(v):
    if isinstance(v, (int, float)):
        return v
    v = str(v).strip().replace(".", "").replace(",", ".")
    try:
        return float(v)
    except ValueError:
        return 0.0


def ler_frota_uf(pasta):
    frota = {}
    for ano in ANOS:
        arqs = [p for p in (pasta / f"{ano}.xls", pasta / f"{ano}.xlsx") if p.exists()]
        if not arqs:
            continue
        achou = None
        for nome_aba, cel in ler_planilha(arqs[0]):
            # cabeçalho = linha que tem "TOTAL" e "AUTOMÓVEL" (o glossário só tem "AUTOMÓVEL")
            por_linha = defaultdict(dict)
            for (lin, col), v in cel.items():
                if isinstance(v, str):
                    por_linha[lin][sem_acento(v)] = col
            cab = next((l for l in sorted(por_linha) if "total" in por_linha[l] and "automovel" in por_linha[l]), None)
            if cab is None:
                continue
            colunas = por_linha[cab]
            res = {}
            for (lin, col), v in sorted(cel.items()):
                if lin > cab and col == 0 and isinstance(v, str) and sem_acento(v) in ("brasil", "espirito santo"):
                    chave = "br" if sem_acento(v) == "brasil" else "es"
                    if chave in res:
                        continue  # vale a primeira linha depois do cabeçalho
                    res[chave] = {
                        "total": numero(cel.get((lin, colunas["total"]), 0)),
                        "automoveis": numero(cel.get((lin, colunas["automovel"]), 0)),
                    }
            if "br" in res and "es" in res:
                achou = res
                break
        if achou:
            frota[ano] = achou
    return frota


# ---------------------------------------------------------------------------
# Senatran: frota por UF, município, ano de fabricação e ano modelo (todas as espécies juntas).
# ---------------------------------------------------------------------------


UFS = {
    "acre", "alagoas", "amapa", "amazonas", "bahia", "ceara", "distrito federal", "espirito santo", "goias",
    "maranhao", "mato grosso", "mato grosso do sul", "minas gerais", "para", "paraiba", "parana", "pernambuco",
    "piaui", "rio de janeiro", "rio grande do norte", "rio grande do sul", "rondonia", "roraima",
    "santa catarina", "sao paulo", "sergipe", "tocantins",
}


def _ano(v):
    v = str(v).strip().split(".")[0]
    return int(v) if v.isdigit() else None


def ler_ano_fab(arq):
    """Conta veículos por ano de fabricação, por UF e no Brasil (soma das 27 UFs; a linha
    "Sem Informação" de UF fica de fora, como na tabela por UF e tipo). Sem ano de fabricação
    e com ano modelo, usa o ano modelo no lugar (conta separada em "imputados")."""
    z = zipfile.ZipFile(arq)
    comp, abas = _xlsx_abas(z)
    por_uf = defaultdict(Counter)
    extras = Counter()
    colunas = None
    for _, parte in abas:
        for lin, linha in _xlsx_linhas(z, comp, parte):
            if colunas is None:
                nomes = {sem_acento(v): c for c, v in linha.items() if isinstance(v, str)}
                c_fab = next((c for n, c in nomes.items() if n.startswith("ano fabrica")), None)
                c_mod = next((c for n, c in nomes.items() if n.startswith("ano modelo")), None)
                c_qtd = next((c for n, c in nomes.items() if n.startswith("qtd")), None)
                if "uf" in nomes and c_fab is not None:
                    # sem coluna de quantidade com nome, usa a última coluna
                    colunas = (nomes["uf"], c_fab, c_mod, c_qtd if c_qtd is not None else max(linha))
                continue
            uf = sem_acento(linha.get(colunas[0], ""))
            qtd = numero(linha.get(colunas[3], 0))
            if uf not in UFS:
                extras["uf_fora"] += qtd
                continue
            fab = _ano(linha.get(colunas[1], ""))
            if fab is None and colunas[2] is not None:
                fab = _ano(linha.get(colunas[2], ""))
                if fab is not None:
                    extras["imputados_brasil"] += qtd
                    if uf == "espirito santo":
                        extras["imputados_es"] += qtd
            por_uf["brasil"][fab] += qtd
            por_uf[uf][fab] += qtd
        if colunas is not None:
            break
    return por_uf, extras


def perfil_idade(cont, ano_ref):
    """Idade média e mediana, partes da frota por idade. Ano de fabricação futuro conta como idade 0."""
    sem_info = cont.get(None, 0)
    validos = {a: n for a, n in cont.items() if a is not None and 1900 <= a <= ano_ref + 1}
    total = sum(validos.values())
    por_idade = Counter()
    for a, n in validos.items():
        por_idade[max(ano_ref - a, 0)] += n
    media = sum(i * n for i, n in por_idade.items()) / total
    acum, mediana, acumulada = 0, None, []
    for i in range(0, max(por_idade) + 1):
        acum += por_idade.get(i, 0)
        acumulada.append(acum / total)
        if mediana is None and acum >= total / 2:
            mediana = i
    recentes = [validos.get(a, 0) for a in (ano_ref - 2, ano_ref - 1, ano_ref)]
    return {
        "ano_ref": ano_ref,
        "total_com_ano": total,
        "sem_informacao": sem_info,
        "idade_media": media,
        "idade_mediana": mediana,
        "ate_5_anos": acumulada[5],
        "ate_10_anos": acumulada[10],
        "mais_de_20_anos": 1 - acumulada[20],
        "renovacao_anual": sum(recentes) / 3 / total,
        "acumulada": acumulada,
        "por_ano_fab": {a: validos[a] for a in sorted(validos)},
    }


def ano_em_que(perfil, alvo, primeiro_ano_novo):
    """ESTIMATIVA. Se o perfil de idade ficar igual ao de hoje, em dezembro do ano Y a parte da frota
    fabricada em primeiro_ano_novo ou depois é a parte com idade até Y - primeiro_ano_novo."""
    for k, parte in enumerate(perfil["acumulada"]):
        if parte >= alvo:
            return primeiro_ano_novo + k, parte
    return None, None


# ---------------------------------------------------------------------------
# Saída
# ---------------------------------------------------------------------------


def serie(prf, chave, campo, anos):
    return [prf[a][chave][campo] if a in prf else None for a in anos]


def main(dados):
    sys.stdout.reconfigure(encoding="utf-8")
    dados = Path(dados)
    prf, notas = ler_prf(dados / "prf")
    frota = ler_frota_uf(dados / "senatran" / "uf_tipo")
    perfis = {}
    for ano_ref in (2015, 2025):
        arq = dados / "senatran" / "ano_fab" / f"{ano_ref}_municipio_anofab_anomod.xlsx"
        if arq.exists():
            cont, extras = ler_ano_fab(arq)
            perfis[ano_ref] = {"br": perfil_idade(cont["brasil"], ano_ref), "es": perfil_idade(cont["espirito santo"], ano_ref)}
            perfis[ano_ref]["br"]["imputados"] = extras["imputados_brasil"]
            perfis[ano_ref]["es"]["imputados"] = extras["imputados_es"]
            perfis[ano_ref]["br"]["uf_fora"] = extras["uf_fora"]

    anos = [a for a in ANOS if a in prf]
    out = []
    p = out.append

    p("# Séries do Brasil: batidas traseiras, frota e idade da frota")
    p("")
    p(f"Gerado por `analises/brasil_series.py`. Dados baixados em {DATA_ACESSO}. Não edite à mão: rode o script de novo.")
    p("")
    p("Marcação: **RUA REAL** = contagem de registro oficial (boletim da PRF ou cadastro do Renavam), feita por este script. "
      "**ESTIMATIVA** = conta sobre esses dados, com hipótese declarada. **RELATO** = dado informado, não conferido aqui.")
    p("")

    # ---- Fontes
    p("## Fontes")
    p("")
    p("- PRF, \"Dados abertos da PRF\", arquivos \"Documento CSV de Acidentes AAAA (Agrupados por ocorrência)\", 2007 a 2025: "
      "https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf (links para o Google Drive da PRF). "
      f"Acesso em {DATA_ACESSO}. A página diz que dados abertos não têm restrição de licença; o rodapé do site gov.br usa "
      "Creative Commons Atribuição-SemDerivações 3.0 para o conteúdo do site. Arquivos: `prf/datatranAAAA.csv` (latin-1, separador `;`). "
      "Existe também o arquivo de 2026, parcial; não entra aqui.")
    p("- Senatran/Renavam, \"Frota de veículos\": "
      "https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran/estatisticas-frota-de-veiculos-senatran "
      "(páginas `frota-de-veiculos-AAAA`, 2013 a 2025; pacotes `renavam/2007/frota2007.zip` e `renavam/2008/frota2008.zip`). "
      f"Acesso em {DATA_ACESSO}. Licença no portal dados.transportes.gov.br (conjunto \"registro-nacional-de-veiculos-automotores-renavam\"): "
      "\"Outra (Domínio Público)\".")
    p("- 2009 a 2012 não estão no site atual. Vieram do antigo site do Denatran, pela cópia do Internet Archive "
      "(capturas de 29/05/2019: "
      "https://web.archive.org/web/20190529222950/http://www.denatran.gov.br/images/Estatistica/RENAVAM/2009/FROTA_2009.zip , "
      "https://web.archive.org/web/20190529222942/http://www.denatran.gov.br/images/Estatistica/RENAVAM/2010/FROTA_2010.zip , "
      "https://web.archive.org/web/20190529223008/http://www.denatran.gov.br/images/Estatistica/RENAVAM/2011/FROTA_2011.zip , "
      "https://web.archive.org/web/20190529222937/http://www.denatran.gov.br/images/Estatistica/RENAVAM/2012/FROTA_2012.zip ). "
      "É o arquivo oficial da época, mas guardado por terceiro.")
    p("- Tabelas usadas da Senatran: \"Frota por UF e Tipo de Veículo\" de dezembro de cada ano (pasta `senatran/uf_tipo/`) e "
      "\"Quantidade de veículos por UF, município, ano de fabricação e ano modelo\" de dezembro de 2015 e de 2025 (pasta `senatran/ano_fab/`). "
      "Em 2007 há duas versões de dezembro; usei a marcada \"new\".")
    p("- Mudança de registro da PRF em 2015: notícia \"PRF lança sistema para registro de acidentes sem vítimas\", Portal do Trânsito, 30/06/2015, "
      "https://www.portaldotransito.com.br/noticias/prf-lanca-sistema-para-registro-de-acidentes-sem-vitimas-2/ ; e serviço "
      "https://www.gov.br/pt-br/servicos/declarar-acidente-de-transito (hoje \"Comunicação de Sinistro de Trânsito\").")
    p("")

    # ---- Método
    p("## Método")
    p("")
    rep = [notas[a]["ids_repetidos"] for a in anos]
    p(f"- Uma linha do arquivo da PRF = uma ocorrência. Conto linhas. Há de {min(rep)} a {max(rep)} `id` repetidos por ano, "
      "em linhas com conteúdo diferente; mantive todas.")
    p("- Tipo e causa são comparados em minúsculas e sem acento. Assim \"Colisão traseira\" e \"Colisão Traseira\" contam juntos.")
    p("- **Traseira** = tipo \"Colisão traseira\". **Engavetamento** é tipo separado e só existe de 2017 em diante; fica em coluna própria e não entra nas traseiras.")
    p("- **Com vítimas** = classificação \"Com Vítimas Feridas\" ou \"Com Vítimas Fatais\". Feridos = leves + graves (coluna `feridos`).")
    p("- **Causa distância** = \"Não guardar distância de segurança\" (lista antiga) ou \"Condutor deixou de manter distância do veículo da frente\" (lista nova). "
      "**Causa reação** = \"Reação tardia ou ineficiente do condutor\" ou \"Ausência de reação do condutor\". "
      "**Falta de atenção** = \"Falta de atenção\" ou \"Falta de Atenção à Condução\" (só lista antiga; mostro porque, HIPÓTESE, "
      "é onde a reação tardia caía antes de 2021).")
    p("- ES = coluna `uf` igual a ES. BR-101/ES = ES e coluna `br` igual a 101.")
    p("- Frota = veículos registrados no Renavam em dezembro, todos os tipos (coluna TOTAL). Traseiras por 100 mil veículos = traseiras ÷ frota × 100.000. "
      "A PRF só cobre rodovias federais; a frota é de todo o estado. É um indicador de tendência, não um risco por quilômetro rodado.")
    p("- Datas, km e latitude não são usados. Formatos diferentes de data (dd/mm/aaaa, aaaa-mm-dd, dd/mm/aa em 2016) e km com ponto ou vírgula não afetam as contas.")
    p("")

    # ---- Tabelas PRF
    def tabela_prf(chave, titulo, com_frota):
        p(f"### {titulo}")
        p("")
        cab = ("| Ano | Acidentes | Com vítimas | Traseiras | % traseiras | Traseiras c/ vítimas | % traseiras entre c/ vítimas | Engavetamentos | "
               "Mortos traseiras | Feridos traseiras | Mortos por 1.000 traseiras | Mortos por 1.000 traseiras c/ vítimas |")
        lin = "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|"
        if com_frota:
            cab += " Frota (dez.) | Traseiras por 100 mil veíc. | Traseiras c/ vítimas por 100 mil veíc. |"
            lin += "---:|---:|---:|"
        p(cab)
        p(lin)
        for a in anos:
            c = prf[a][chave]
            eng = mil(c["engavetamentos"]) if notas[a]["engavetamento_existe"] else "não existe"
            s = (f"| {a} | {mil(c['acidentes'])} | {mil(c['acidentes_com_vitimas'])} | {mil(c['traseiras'])} | {pct(c['traseiras'], c['acidentes'])} | "
                 f"{mil(c['traseiras_com_vitimas'])} | {pct(c['traseiras_com_vitimas'], c['acidentes_com_vitimas'])} | {eng} | "
                 f"{mil(c['mortos_traseiras'])} | {mil(c['feridos_traseiras'])} | "
                 f"{dec(1000 * c['mortos_traseiras'] / c['traseiras']) if c['traseiras'] else '-'} | "
                 f"{dec(1000 * c['mortos_traseiras'] / c['traseiras_com_vitimas']) if c['traseiras_com_vitimas'] else '-'} |")
            if com_frota:
                f = frota.get(a, {}).get(chave)
                if f:
                    s += (f" {mil(f['total'])} | {dec(c['traseiras'] / f['total'] * 1e5)} | "
                          f"{dec(c['traseiras_com_vitimas'] / f['total'] * 1e5)} |")
                else:
                    s += " sem dado | - | - |"
            p(s)
        p("")

    p("## Batidas traseiras nas rodovias federais, por ano (RUA REAL)")
    p("")
    p("Leia a coluna \"Com vítimas\" para comparar anos. O total de acidentes cai muito de 2015 a 2019 porque a PRF deixou de registrar "
      "boa parte das batidas sem vítimas (veja Limites).")
    p("")
    tabela_prf("br", "Brasil (todas as rodovias federais)", True)
    tabela_prf("es", "Espírito Santo (rodovias federais no ES)", True)
    tabela_prf("br101_es", "BR-101 no Espírito Santo", False)

    p("## Causa registrada nas batidas traseiras (RUA REAL)")
    p("")
    p("A PRF anota uma causa principal por ocorrência. A lista de causas mudou: até 2020 vale a lista antiga; em 2021 entra a lista nova, "
      "com \"reação tardia\" e \"ausência de reação\". Em 2020 as duas listas convivem (a nova aparece pouco, mais em dezembro). "
      "Por isso a série de reação começa de fato em 2021, e a de distância tem um degrau em 2021.")
    p("")
    for chave, titulo in (("br", "Brasil"), ("es", "Espírito Santo"), ("br101_es", "BR-101/ES")):
        p(f"### {titulo}")
        p("")
        p("| Ano | Traseiras | Distância | % | Reação | % | Falta de atenção (lista antiga) | % |")
        p("|---|---:|---:|---:|---:|---:|---:|---:|")
        for a in anos:
            c = prf[a][chave]
            t = c["traseiras"]
            reacao = f"{mil(c['causa_reacao_traseiras'])} | {pct(c['causa_reacao_traseiras'], t)}" if a >= 2020 else "não existe | -"
            aten = f"{mil(c['causa_atencao_traseiras'])} | {pct(c['causa_atencao_traseiras'], t)}" if a <= 2020 else "não existe | -"
            p(f"| {a} | {mil(t)} | {mil(c['causa_distancia_traseiras'])} | {pct(c['causa_distancia_traseiras'], t)} | {reacao} | {aten} |")
        p("")

    # ---- Frota
    p("## Frota registrada em dezembro (RUA REAL, Renavam)")
    p("")
    p("| Ano | Brasil, total | Brasil, automóveis | ES, total | ES, automóveis |")
    p("|---|---:|---:|---:|---:|")
    for a in ANOS:
        f = frota.get(a)
        if f:
            p(f"| {a} | {mil(f['br']['total'])} | {mil(f['br']['automoveis'])} | {mil(f['es']['total'])} | {mil(f['es']['automoveis'])} |")
        else:
            p(f"| {a} | sem dado | sem dado | sem dado | sem dado |")
    p("")
    faltam = [a for a in ANOS if a not in frota]
    p("Anos sem frota: " + (", ".join(map(str, faltam)) if faltam else "nenhum") + ".")
    p("")

    # ---- Idade
    p("## Idade da frota por ano de fabricação (RUA REAL, Renavam)")
    p("")
    p("A tabela da Senatran por ano de fabricação **não separa o tipo de veículo**: inclui motos, caminhões e ônibus. "
      "Não achei tabela pública com automóveis por ano de fabricação. Os números abaixo valem para a frota inteira.")
    p("")
    p("| Recorte | Veículos com ano | Destes, com ano modelo no lugar | Sem ano nenhum (fora da conta) | Idade média (anos) | Idade mediana | Até 5 anos | Até 10 anos | Mais de 20 anos | Renovação anual* |")
    p("|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|")
    for ano_ref in sorted(perfis):
        for chave, nome in (("br", "Brasil"), ("es", "ES")):
            q = perfis[ano_ref][chave]
            p(f"| {nome}, dez/{ano_ref} | {mil(q['total_com_ano'])} | {mil(q['imputados'])} | {mil(q['sem_informacao'])} | {dec(q['idade_media'])} | {q['idade_mediana']} | "
              f"{pct(q['ate_5_anos'], 1)} | {pct(q['ate_10_anos'], 1)} | {pct(q['mais_de_20_anos'], 1)} | {pct(q['renovacao_anual'], 1)} |")
    p("")
    p("\\* Renovação anual = média dos três anos de fabricação mais novos (ano de referência e os dois anteriores) ÷ frota com ano. "
      "Idade = ano de referência − ano de fabricação; fabricação no ano seguinte (carro \"ano que vem\" já emplacado) conta como idade 0.")
    p("")
    p("Brasil = soma das 27 UFs. O arquivo tem também veículos com UF \"Sem Informação\" "
      + ", ".join(f"({mil(perfis[a]['br']['uf_fora'])} em dez/{a})" for a in sorted(perfis))
      + "; ficam fora, como na tabela de frota por UF. Quando falta o ano de fabricação mas há ano modelo, uso o ano modelo "
      "(pode deixar a idade até um ano mais nova para esses veículos; muitos são emplacamentos recentes).")
    p("")
    if 2025 in perfis:
        p("Veículos por ano de fabricação, dezembro de 2025 (últimos 15 anos):")
        p("")
        p("| Ano de fabricação | Brasil | ES |")
        p("|---|---:|---:|")
        for a in range(2011, 2027):
            p(f"| {a} | {mil(perfis[2025]['br']['por_ano_fab'].get(a, 0))} | {mil(perfis[2025]['es']['por_ano_fab'].get(a, 0))} |")
        p("")

    # ---- Estimativa
    estimativas = {}
    p(f"## Quando a frota terá AEB? (ESTIMATIVA)")
    p("")
    p(f"Ponto de partida: AEB (frenagem automática de emergência) exigido em carro novo a partir de {ANO_AEB} (RELATO, não conferido aqui). "
      f"Pergunta: em que ano 25% e 50% da frota terão sido fabricados depois de {ANO_AEB}, isto é, em {ANO_AEB + 1} ou depois?")
    p("")
    p("Conta: supõe que a frota mantém o mesmo perfil de idade de dezembro de 2025 (mesma renovação). Então, em dezembro do ano Y, "
      f"a parte fabricada de {ANO_AEB + 1} em diante é a parte com idade até Y − {ANO_AEB + 1}. Procuro o primeiro Y em que essa parte passa de 25% e de 50%. "
      "Como teste, refaço com o perfil de 2015.")
    p("")
    p("| Perfil usado | 25% da frota | parte nesse ano | 50% da frota | parte nesse ano |")
    p("|---|---:|---:|---:|---:|")
    for ano_ref in sorted(perfis, reverse=True):
        for chave, nome in (("br", "Brasil"), ("es", "ES")):
            q = perfis[ano_ref][chave]
            y25, s25 = ano_em_que(q, 0.25, ANO_AEB + 1)
            y50, s50 = ano_em_que(q, 0.50, ANO_AEB + 1)
            estimativas[f"{chave}_perfil_{ano_ref}"] = {"ano_25": y25, "parte_25": round(s25, 4), "ano_50": y50, "parte_50": round(s50, 4)}
            p(f"| {nome}, perfil dez/{ano_ref} | {y25} | {pct(s25, 1)} | {y50} | {pct(s50, 1)} |")
    p("")
    if 2025 in perfis:
        e = estimativas["br_perfil_2025"]
        p(f"Leitura: com a renovação de hoje, um quarto da frota brasileira teria AEB de fábrica por volta de {e['ano_25']} e metade por volta de {e['ano_50']}. "
          f"Contar os carros de {ANO_AEB} junto adianta tudo em um ano.")
        p("")
    p("Cuidados desta estimativa:")
    p("")
    p("- A distribuição inclui motos, caminhões e ônibus. A regra do AEB vale para carros; motos nunca terão AEB. A conta é um retrato da frota inteira, não só de automóveis.")
    p("- O Renavam guarda veículos que já saíram de circulação e não foram baixados. Isso infla a parte velha e atrasa a estimativa. "
      "A frota que circula de fato é mais nova; o ano real tende a ser mais cedo.")
    p("- Supõe vendas e sucateamento iguais aos de hoje. Crise ou incentivo à troca mudam o ano.")
    p("- AEB não é ACC. Ter AEB não quer dizer ter controle de cruzeiro adaptativo, que é o que mais atua na onda de freada.")
    p("")

    # ---- Limites
    p("## Limites")
    p("")
    p("- **Mudança de registro da PRF (2015 a 2019).** Desde junho de 2015, batida sem feridos nem mortos pode ser declarada pela internet "
      "(DAT, hoje CST), e essas declarações não entram no arquivo de ocorrências. A parte sem vítimas cai de cerca de 60% em 2007 a cerca de 17% em 2019. "
      "Por isso o total de acidentes e o de traseiras caem para menos da metade entre 2014 e 2019, enquanto os acidentes com vítimas caem cerca de 20%. "
      "A queda do total é, em boa parte, mudança de registro, não de segurança. Pelo mesmo motivo, \"mortos por 1.000 traseiras\" sobe depois de 2015; "
      "use \"mortos por 1.000 traseiras c/ vítimas\". "
      "Para comparar anos, use acidentes com vítimas, traseiras com vítimas e mortos.")
    p("- **2016 é um ano de transição** (arquivo menor, data em dd/mm/aa); 2017 traz coordenadas e novos tipos (como Engavetamento).")
    p("- **Engavetamento** só existe como tipo a partir de 2017. Os arquivos não dizem em que tipo essas batidas caíam antes "
      "(HIPÓTESE: \"Colisão traseira\"). Se for isso, a série de traseiras tem um degrau para baixo de cerca de 1.000 casos por ano em 2017; "
      "some traseiras e engavetamentos para comparar com os anos anteriores.")
    p("- **Causas**: lista antiga até 2020, lista nova a partir de 2021. Não compare a causa \"distância\" de 2020 com a de 2021 sem esse aviso. "
      "\"Reação\" só existe de 2021 em diante (poucos casos em 2020).")
    p("- **Frota**: 2009 a 2012 vêm de cópia do Internet Archive do site antigo do Denatran. A frota do Renavam cresce também porque veículos fora de uso não são baixados.")
    p("- **Por 100 mil veículos**: mistura acidentes só de rodovias federais com a frota de todo o estado. Serve para tendência, não para risco.")
    p("- Mortos e feridos são os anotados no boletim, no local. Mortes que ocorrem depois no hospital podem ficar de fora.")
    p("")

    # ---- JSON
    def bloco_json(chave, com_frota):
        b = {
            "acidentes": serie(prf, chave, "acidentes", anos),
            "acidentes_com_vitimas": serie(prf, chave, "acidentes_com_vitimas", anos),
            "traseiras": serie(prf, chave, "traseiras", anos),
            "traseiras_com_vitimas": serie(prf, chave, "traseiras_com_vitimas", anos),
            "engavetamentos": [prf[a][chave]["engavetamentos"] if notas[a]["engavetamento_existe"] else None for a in anos],
            "mortos_traseiras": serie(prf, chave, "mortos_traseiras", anos),
            "feridos_traseiras": serie(prf, chave, "feridos_traseiras", anos),
            "pct_traseiras": [round(100 * prf[a][chave]["traseiras"] / prf[a][chave]["acidentes"], 2) if prf[a][chave]["acidentes"] else None for a in anos],
            "letalidade_por_mil_traseiras": [round(1000 * prf[a][chave]["mortos_traseiras"] / prf[a][chave]["traseiras"], 2) if prf[a][chave]["traseiras"] else None for a in anos],
            "letalidade_por_mil_traseiras_com_vitimas": [round(1000 * prf[a][chave]["mortos_traseiras"] / prf[a][chave]["traseiras_com_vitimas"], 2) if prf[a][chave]["traseiras_com_vitimas"] else None for a in anos],
            "causa_distancia_traseiras": serie(prf, chave, "causa_distancia_traseiras", anos),
            "causa_reacao_traseiras": [prf[a][chave]["causa_reacao_traseiras"] if a >= 2020 else None for a in anos],
            "causa_falta_atencao_traseiras": [prf[a][chave]["causa_atencao_traseiras"] if a <= 2020 else None for a in anos],
        }
        if com_frota:
            fr = [frota.get(a, {}).get(chave) for a in anos]
            b["frota_total"] = [int(f["total"]) if f else None for f in fr]
            b["frota_automoveis"] = [int(f["automoveis"]) if f else None for f in fr]
            b["traseiras_por_100mil_veic"] = [round(prf[a][chave]["traseiras"] / f["total"] * 1e5, 2) if f else None for a, f in zip(anos, fr)]
            b["traseiras_com_vitimas_por_100mil_veic"] = [round(prf[a][chave]["traseiras_com_vitimas"] / f["total"] * 1e5, 2) if f else None for a, f in zip(anos, fr)]
        return b

    def perfil_json(q):
        return {
            "idade_media": round(q["idade_media"], 2),
            "idade_mediana": q["idade_mediana"],
            "ate_5_anos": round(q["ate_5_anos"], 4),
            "ate_10_anos": round(q["ate_10_anos"], 4),
            "mais_de_20_anos": round(q["mais_de_20_anos"], 4),
            "renovacao_anual": round(q["renovacao_anual"], 4),
            "veiculos_com_ano": int(q["total_com_ano"]),
            "sem_ano": int(q["sem_informacao"]),
            "com_ano_modelo_no_lugar": int(q["imputados"]),
            "anos_fab": list(q["por_ano_fab"].keys()),
            "veiculos": [int(v) for v in q["por_ano_fab"].values()],
        }

    js = {
        "gerado_por": "analises/brasil_series.py",
        "acesso": DATA_ACESSO,
        "marcacao": "RUA REAL (PRF e Renavam); renovacao = ESTIMATIVA",
        "anos": anos,
        "br": bloco_json("br", True),
        "es": bloco_json("es", True),
        "br101_es": bloco_json("br101_es", False),
        "frota_idade": {
            "nota": "todas as espécies juntas (inclui motos, caminhões, ônibus); Renavam não baixa veículos fora de uso",
            **{f"{chave}_{ano_ref}": perfil_json(perfis[ano_ref][chave]) for ano_ref in perfis for chave in ("br", "es")},
        },
        "renovacao": {
            "marcacao": "ESTIMATIVA",
            "ano_aeb_obrigatorio": ANO_AEB,
            "ano_aeb_marcacao": "RELATO",
            "primeiro_ano_contado": ANO_AEB + 1,
            "hipotese": "perfil de idade da frota fica igual ao do ano de referência",
            **estimativas,
        },
        "limites": [
            "PRF: desde jun/2015 batidas sem vítimas podem ser declaradas on-line e saem do arquivo; compare com vítimas",
            "Engavetamento só existe a partir de 2017",
            "Causa: lista antiga até 2020, nova a partir de 2021; reação só a partir de 2021",
            "Frota 2009-2012 via Internet Archive (site antigo do Denatran)",
        ],
    }
    saida_json = Path(__file__).resolve().parent.parent / "docs" / "dados" / "brasil-series.json"
    saida_json.write_text(json.dumps(js, ensure_ascii=False, indent=1), encoding="utf-8")

    print("\n".join(out))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("uso: python -I analises/brasil_series.py <pasta de dados>")
    main(sys.argv[1])
