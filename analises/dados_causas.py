"""Números do estudo amplo das causas do trânsito para os gráficos do site.

Lê docs/dados/causas-do-transito.json (curado à mão a partir de docs/ESTUDO-CAUSAS-DO-TRANSITO.md, seção
"Dados para gráficos"), confere e escreve simulador/causas-dados.js (UMD: window.CausasDados no navegador,
module.exports no Node). O JSON é a fonte de verdade revisável; o .js é gerado e não se edita à mão.

O que a conferência recusa (ValueError, e nada é escrito):
- pizza cujas fatias não somam 100 ± 0,5, com fatia negativa ou sem `base` (o todo de que são parte);
- marcação fora das 10 do projeto e `tipo` fora da lista TIPOS;
- link que não começa com https:// e `arquivo` que não existe no repositório;
- número sem procedência: cada valor numérico tem de trazer, ou herdar do bloco em volta, fonte, ano, lugar,
  marcação, tipo e link. Sem link só a conta do próprio projeto, e então com o `arquivo` onde a conta está;
- item de barra sem número que não seja NÃO ENCONTRADO;
- número escrito no texto de um item de `faltaNoBrasil` sem um `achados` que cubra o trecho, com marcação da
  lista, fonte e arquivo da nota (e link https, se a marcação for de fonte de fora);
- `arquivo` dentro de simulador/ ou docs/RESULTADOS- (o simulador do projeto e o que ele gera);
- e-mail ou telefone em qualquer texto.

Nenhum número daqui vem do simulador do projeto.

Uso, na raiz: python -I -X utf8 analises/dados_causas.py
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ARQ_JSON = "docs/dados/causas-do-transito.json"
ARQ_JS = "simulador/causas-dados.js"
CABECALHO = ("// Gerado por python -I -X utf8 analises/dados_causas.py a partir de docs/dados/causas-do-transito.json."
             " Não edite à mão.")
NOTA = ("// Números de estudos publicados e contas do projeto, nenhum do simulador. Cada número traz (ou herda do"
        " bloco) fonte, link ou arquivo, ano, lugar, marcação e tipo.")

MARCACOES = (
    "CONFIRMADO (texto)", "CONFIRMADO (resumo)", "SÓ TRECHO", "RELATO", "AFIRMAÇÃO DE FORNECEDOR",
    "ESTIMATIVA", "INFERÊNCIA", "HIPÓTESE", "ESCOLHA DO PROJETO", "NÃO ENCONTRADO",
)
# De onde o número vem. "registro" (cadastro oficial, como a frota), "estimativa do órgão" (composição ou
# estimativa publicada por órgão, método não lido) e "conta publicada" (contagem feita pela fonte, como os pontos
# de conflito da rotatória) completam os tipos do plano.
TIPOS = (
    "rua", "registro", "modelo estatístico", "estimativa do órgão", "simulação", "fornecedor",
    "conta publicada", "conta do projeto",
)
CAMPOS_MARCACAO = ("marcacao", "marcacaoValor", "marcacaoContagem", "sobre")
# o que um bloco passa para os números de dentro dele
HERDA = ("fonte", "link", "arquivo", "ano", "lugar", "marcacao", "tipo")
OBRIGATORIOS = ("fonte", "ano", "lugar", "marcacao", "tipo")
TOLERANCIA_PIZZA = 0.5
# o simulador do projeto e o que ele gera: nenhum número daqui pode vir deles
ARQUIVOS_DO_SIMULADOR = ("simulador/", "docs/RESULTADOS-")
# marcações de dado achado em fonte de fora: o achado em texto precisa do link dessa fonte
MARCACOES_DE_FONTE_DE_FORA = (
    "CONFIRMADO (texto)", "CONFIRMADO (resumo)", "SÓ TRECHO", "RELATO", "AFIRMAÇÃO DE FORNECEDOR",
)
# número escrito num texto; nome de via (I-880, M25, A5) não conta
NUMERO_NO_TEXTO = re.compile(r"(?<!\w)(?<![A-Za-z]-)\d+(?:[.,]\d+)*")

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+|mailto:", re.I)
TELEFONE = re.compile(r"\(\d{2}\)\s*9?\d{4}-?\d{4}|\+\d{2}\s*\(?\d{2}\)?\s*9?\d{4}-?\d{4}|tel:", re.I)


def ler_json(raiz=RAIZ):
    return json.loads((Path(raiz) / ARQ_JSON).read_text(encoding="utf-8"))


def eh_numero(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _percorrer(no, caminho, herdado, visita):
    """Anda por dicionários e listas; em cada dicionário junta o que ele herda com os campos HERDA dele."""
    if isinstance(no, dict):
        proprio = dict(herdado)
        for campo in HERDA:
            if campo in no:
                proprio[campo] = no[campo]
        visita(no, caminho, proprio)
        for chave, filho in no.items():
            if isinstance(filho, (dict, list)):
                _percorrer(filho, caminho + "." + chave, proprio, visita)
    elif isinstance(no, list):
        for i, filho in enumerate(no):
            _percorrer(filho, "%s[%d]" % (caminho, i), herdado, visita)


def numeros_com_procedencia(dados):
    """[(caminho, número, procedência)] para cada valor numérico de dicionário, com o que ele traz ou herda. Número
    solto numa lista não entra aqui: validar() o recusa. Número escrito como texto ("25%") só é conferido em
    faltaNoBrasil: em nome, texto e rótulo dos gráficos ele não é conferido (limite conhecido, em
    docs/MELHORIAS-SIMULACOES.md)."""
    achados = []

    def visita(no, caminho, proc):
        for chave, v in no.items():
            if eh_numero(v):
                achados.append((caminho + "." + chave, v, proc))

    _percorrer(dados, "dados", {}, visita)
    return achados


def _textos(no, caminho="dados"):
    if isinstance(no, str):
        yield caminho, no
    elif isinstance(no, dict):
        for k, v in no.items():
            yield from _textos(v, caminho + "." + k)
    elif isinstance(no, list):
        for i, v in enumerate(no):
            yield from _textos(v, "%s[%d]" % (caminho, i))


def validar(dados, raiz=RAIZ):
    """Confere o arquivo inteiro. Devolve None; com qualquer problema, ValueError com a lista toda."""
    erros = []
    raiz = Path(raiz)

    # pizzas: só partes de um mesmo todo
    for p in dados.get("pizzas", []):
        pid = p.get("id", "?")
        if not str(p.get("base") or "").strip():
            erros.append("pizza %s: falta a base (o todo de que as fatias são parte)" % pid)
        fatias = p.get("fatias") or []
        if not fatias:
            erros.append("pizza %s: sem fatias" % pid)
        for f in fatias:
            if not eh_numero(f.get("valor")) or f["valor"] < 0:
                erros.append("pizza %s: fatia %r sem valor válido" % (pid, f.get("nome")))
        soma = sum(f["valor"] for f in fatias if eh_numero(f.get("valor")))
        if abs(soma - 100) > TOLERANCIA_PIZZA:
            erros.append("pizza %s: as fatias somam %s, e não 100 ± %s" % (pid, round(soma, 2), TOLERANCIA_PIZZA))

    # barras: item sem número só se for NÃO ENCONTRADO
    for g in dados.get("barras", []):
        for item in g.get("itens", []):
            if not any(eh_numero(item.get(k)) for k in ("valor", "de", "ate")) and item.get("marcacao") != "NÃO ENCONTRADO":
                erros.append("barras %s: item %r sem número e sem NÃO ENCONTRADO" % (g.get("id"), item.get("nome")))

    # marcação, tipo, link e arquivo onde aparecerem; procedência de cada número
    def visita(no, caminho, proc):
        for campo in CAMPOS_MARCACAO:
            if campo in no and no[campo] not in MARCACOES:
                erros.append("%s: marcação fora da lista (%r em %s)" % (caminho, no[campo], campo))
        if "tipo" in no and no["tipo"] not in TIPOS:
            erros.append("%s: tipo fora da lista (%r)" % (caminho, no["tipo"]))
        if no.get("link") is not None and not str(no["link"]).startswith("https://"):
            erros.append("%s: link que não é https (%r)" % (caminho, no["link"]))
        if no.get("arquivo") and not (raiz / no["arquivo"]).is_file():
            erros.append("%s: arquivo que não existe no repositório (%r)" % (caminho, no["arquivo"]))
        if str(no.get("arquivo") or "").startswith(ARQUIVOS_DO_SIMULADOR):
            erros.append("%s: arquivo do simulador do projeto (%r); aqui só entra estudo publicado ou conta do projeto"
                         % (caminho, no["arquivo"]))
        if not any(eh_numero(v) for v in no.values()):
            return
        for campo in OBRIGATORIOS:
            if not str(proc.get(campo) or "").strip():
                erros.append("%s: número sem %s" % (caminho, campo))
        if not proc.get("link"):
            if proc.get("tipo") != "conta do projeto" or not proc.get("arquivo"):
                erros.append("%s: número sem link https (só a conta do projeto fica sem link, com o arquivo da conta)" % caminho)

    _percorrer(dados, "dados", {}, visita)

    # número solto numa lista não tem dicionário com fonte, link e marcação: fica de fora da conferência acima
    def listas(no, caminho):
        if isinstance(no, dict):
            for k, v in no.items():
                listas(v, caminho + "." + k)
        elif isinstance(no, list):
            for i, v in enumerate(no):
                if eh_numero(v):
                    erros.append("%s[%d]: número solto numa lista, sem fonte nem marcação (ponha num dicionário)" % (caminho, i))
                listas(v, "%s[%d]" % (caminho, i))

    listas(dados, "dados")

    # o que falta no Brasil: o NÃO ENCONTRADO do item é a lacuna brasileira; cada número escrito no texto
    # (achado lá fora ou suposto) vem num `achados` com o trecho, a marcação da nota, a fonte e o arquivo
    for n, item in enumerate(dados.get("faltaNoBrasil", [])):
        caminho = "faltaNoBrasil[%d] (%s)" % (n, item.get("titulo", "?"))
        texto = str(item.get("titulo") or "") + " " + str(item.get("texto") or "")
        trechos = []
        for a in item.get("achados", []):
            trecho = str(a.get("trecho") or "")
            achou = [(m.start(), m.end()) for m in re.finditer(re.escape(trecho), texto)] if trecho else []
            if not achou:
                erros.append("%s: trecho que não está no texto (%r)" % (caminho, trecho))
            trechos += achou
            if a.get("marcacao") not in MARCACOES:
                erros.append("%s: achado %r sem marcação da lista" % (caminho, trecho))
            if not str(a.get("fonte") or "").strip():
                erros.append("%s: achado %r sem fonte" % (caminho, trecho))
            if not a.get("arquivo"):
                erros.append("%s: achado %r sem o arquivo da nota de origem" % (caminho, trecho))
            if a.get("marcacao") in MARCACOES_DE_FONTE_DE_FORA and not str(a.get("link") or "").startswith("https://"):
                erros.append("%s: achado %r de fonte de fora sem link https" % (caminho, trecho))
        for m in NUMERO_NO_TEXTO.finditer(texto):
            if not any(i <= m.start() and m.end() <= f for i, f in trechos):
                erros.append("%s: número %s no texto sem achado com marcação e fonte" % (caminho, m.group()))

    # privacidade: nada de e-mail nem telefone
    for caminho, texto in _textos(dados):
        if EMAIL.search(texto) or TELEFONE.search(texto):
            erros.append("%s: e-mail ou telefone no texto" % caminho)

    if erros:
        raise ValueError("causas-do-transito.json com problemas:\n- " + "\n- ".join(erros))
    return None


def gerar_de(dados, raiz=RAIZ):
    validar(dados, raiz)
    corpo = json.dumps(dados, ensure_ascii=False, indent=1)
    return "\n".join([
        CABECALHO,
        NOTA,
        "(function (raiz, D) {",
        "  if (typeof module === 'object' && module.exports) module.exports = D;",
        "  else raiz.CausasDados = D;",
        "})(this, " + corpo + ");",
        "",
    ])


def gerar(raiz=RAIZ):
    return gerar_de(ler_json(raiz), raiz)


if __name__ == "__main__":
    texto = gerar()
    (RAIZ / ARQ_JS).write_text(texto, encoding="utf-8")
    sys.stdout.write("escrito: %s\n" % ARQ_JS)
