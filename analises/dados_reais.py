"""Dados medidos na rua para os gráficos do site: lê os arquivos do repositório e escreve simulador/dados-reais.js.

Nada aqui é simulado e nada é digitado à mão: cada número sai de um arquivo de docs/dados/ ou de uma nota de
pesquisa, achado por um padrão de texto. Se o arquivo mudar e o padrão não achar mais o número, o gerador para
com erro (ValueError), em vez de escrever um número velho.

Cada item leva: o número (resumo ou valores), a marcação de evidência, o tipo (medido), o tipo de evidência
(RUA REAL), a fonte (texto e link), a data em que o dado foi baixado, medido ou lido, e o arquivo de onde saiu.

Marcação (ESCOLHA DO PROJETO, registrada no relatório da Tarefa 6):
- contas do próprio projeto sobre dados abertos (NGSIM, Hamburgo, PRF): ESTIMATIVA, a "conta feita no estudo,
  com a conta à vista" (docs/ESTUDO.md, seção 2.1). A conta fica no campo `conta`, com o script que a faz.
  Mesmo critério de docs/dados/ngsim-trocas.md ("RUA REAL nas trajetórias; ESTIMATIVA nas contas");
- Fortaleza: CONFIRMADO (texto), só o que a Tarefa 3 conferiu no texto da dissertação. Se a tabela de
  docs/dados/reacoes-fortaleza.md deixar de marcar CONFIRMADO (texto), o item sai do arquivo;
- I-24: SÓ TRECHO, como manda o plano. A nota registra CONFIRMADO (resumo) por resumo automático e pede
  conferir no PDF antes de citar.

Privacidade: só contagens, medianas e faixas. Nenhuma placa, rota, carro ou sinal individual.

Uso, na raiz: python -I -X utf8 analises/dados_reais.py > simulador/dados-reais.js
"""
import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CABECALHO = "// Gerado por python -I -X utf8 analises/dados_reais.py. Não edite à mão."
NOTA = "// Medido na rua: nada aqui é simulado. Cada item traz marcação, fonte (texto e link), data e o arquivo de origem."

ARQ_NGSIM = "docs/dados/ngsim.md"
ARQ_NGSIM_LINK = "docs/dados/ngsim-semaforo.md"
ARQ_ALVOS = "docs/dados/ngsim-alvos-estrada.json"
ARQ_HAMBURGO = "docs/dados/hamburgo.md"
ARQ_FORTALEZA = "docs/dados/reacoes-fortaleza.md"
ARQ_I24 = "research_notes/Trabalhos parecidos e o que falta/ondas-na-estrada.md"
ARQ_PRF = "docs/dados/prf.md"
ARQ_PRF_LINK = "docs/dados/brasil-series.md"


# ---------------------------------------------------------------- leitura

def numero(s):
    """Número escrito à brasileira: '12.914' -> 12914, '1,0' -> 1.0, '22' -> 22."""
    s = s.strip().replace(".", "").replace(",", ".")
    return float(s) if "." in s else int(s)


def achar(padrao, texto, onde, flags=0):
    """re.search que falha alto: o gerador não escreve nada se um número sumiu do arquivo de origem."""
    m = re.search(padrao, texto, flags)
    if not m:
        raise ValueError(f"não achei {onde}")
    return m


def item(titulo, descricao, unidade, marcacao, conta, fonte_texto, link, data, arquivo, **resto):
    base = {
        "titulo": titulo,
        "descricao": descricao,
        "unidade": unidade,
        "tipo": "medido",
        "evidencia": "RUA REAL",
        "marcacao": marcacao,
        "conta": conta,
        "fonte": {"texto": fonte_texto, "link": link},
        "data": data,
        "arquivo": arquivo,
    }
    base.update(resto)
    return base


# ---------------------------------------------------------------- NGSIM I-80

def fonte_ngsim(md):
    m = achar(r"Fonte: (.+?)\. Baixado pela API do portal data\.transportation\.gov em (\d{2}/\d{2}/\d{4})",
              md, "a fonte do NGSIM I-80 em ngsim.md")
    return m.group(1), m.group(2)


def link_ngsim(md_semaforo):
    return achar(r"Endereço: (https://\S+8ect-6jqj)", md_semaforo, "o endereço do NGSIM em ngsim-semaforo.md").group(1)


def limites_ngsim(md):
    return achar(r"Limites: ([^\n]+)", md, "os limites em ngsim.md").group(1).strip()


def reacao_ngsim(md, link):
    m = achar(r"Tempo entre o carro da frente começar uma freada clara e o de trás começar a frear: "
              r"mediana (\d+,\d+) s \(metade dos casos entre (\d+,\d+) e (\d+,\d+) s; ([\d.]+) casos\)",
              md, "a reação em ngsim.md")
    fonte, data = fonte_ngsim(md)
    return item(
        "Reação à freada do carro da frente, rodovia I-80 (EUA, 2005)",
        "Tempo entre o carro da frente começar uma freada clara e o de trás começar a frear. "
        "Metade dos casos fica entre o primeiro e o terceiro quartil.",
        "s", "ESTIMATIVA",
        "Conta do projeto sobre as trajetórias (analises/ngsim_ondas.py); só freadas claras, por causa do ruído da aceleração",
        fonte, link, data, ARQ_NGSIM,
        resumo={"mediana": numero(m.group(1)), "q1": numero(m.group(2)), "q3": numero(m.group(3)),
                "casos": numero(m.group(4))},
        limites=limites_ngsim(md),
    )


def onda_i80(md, alvos, link):
    m = achar(r"Velocidade das ondas de freada, andando para trás: mediana (\d+(?:,\d+)?) km/h "
              r"\(de (\d+(?:,\d+)?) a (\d+(?:,\d+)?) km/h em (\d+) pares de trechos",
              md, "a velocidade da onda em ngsim.md")
    fonte, data = fonte_ngsim(md)
    por_periodo = [{"minutos": p["minutos"], "kmh": p["onda"], "ondas": p["ondas"]} for p in alvos["periodos"]]
    return item(
        "Velocidade da onda de freada, rodovia I-80 (EUA, 2005)",
        "Velocidade com que a onda de freada anda para trás, contra o sentido dos carros. "
        "A mediana e a faixa (do menor ao maior valor) vêm dos pares de trechos medidos; por período, a mediana de cada um.",
        "km/h", "ESTIMATIVA",
        "Conta do projeto sobre as trajetórias (analises/ngsim_ondas.py e analises/ngsim_alvos_estrada.py); "
        "os valores altos vêm de pares de trechos com pouca variação",
        fonte, link, data, ARQ_NGSIM,
        resumo={"mediana": numero(m.group(1)), "menor": numero(m.group(2)), "maior": numero(m.group(3)),
                "pares": numero(m.group(4)), "porPeriodo": por_periodo},
        limites=limites_ngsim(md),
    )


def quase_param_i80(md, alvos, link):
    data = achar(r"Quase param, período de 17 min \(medida de (\d{2}/\d{2}/\d{4})\)", md,
                 "a data da medida de quase paradas em ngsim.md").group(1)
    valores = [{
        "minutos": p["minutos"],
        "fracao": p["quase"]["suave_cruzam"],
        "carros": p["quase"]["cruzam"],
        "densidade": p["densidade"],
        "velocidadeMedia": p["vCelulas"],
    } for p in alvos["periodos"]]
    return item(
        "Carros que quase param, rodovia I-80 (EUA, 2005)",
        "Fração dos carros que cruzam o trecho inteiro (cerca de 480 m) e, depois de passar de 30 km/h, "
        "caem abaixo de 5 km/h. Velocidade suavizada em 1 s. Densidade em carros por km; velocidade média em km/h.",
        "fração", "ESTIMATIVA",
        "Conta do projeto sobre as trajetórias (" + alvos["gerado_por"] + "); é o alvo da calibração da estrada",
        alvos["fonte"], link, data, ARQ_ALVOS,
        valores=valores,
        limites=limites_ngsim(md),
    )


# ---------------------------------------------------------------- Hamburgo

def reacao_hamburgo(md):
    data = achar(r"medido em (\d{2}/\d{2}/\d{4})", md, "a data em hamburgo.md").group(1)
    link = achar(r"API OGC SensorThings `(https://[^`]+)`", md, "o endereço da API em hamburgo.md").group(1)
    licenca = achar(r"Licença: (Datenlizenz Deutschland Namensnennung 2\.0 \(`dl-de/by-2-0`\))", md,
                    "a licença em hamburgo.md").group(1).replace("`", "")
    mediana = achar(r"\| Atraso na chegada das demais \(até 10 s\): mediana \| (\d+,\d+) s \|", md,
                    "a mediana em hamburgo.md").group(1)
    p = achar(r"\| Idem: 10% mais rápidas / 90% \| (\d+,\d+) s / (\d+,\d+) s \|", md, "os percentis em hamburgo.md")
    at = achar(r"\| Mensagens que chegaram com mais de 10 s de atraso \| \d+% \(([\d.]+) de ([\d.]+)\) \|", md,
               "as mensagens atrasadas em hamburgo.md")
    verde = achar(r"\| Trocas para verde \(até 10 s\): mediana \| (\d+,\d+) s \(([\d.]+) trocas\) \|", md,
                  "as trocas para verde em hamburgo.md")
    janela = achar(r"\n- (Foram 10 minutos[^\n]+)", md, "a janela em hamburgo.md").group(1).strip()
    return item(
        "Demora do dado aberto do semáforo, Hamburgo (Alemanha, 2026)",
        "Tempo entre a troca do sinal e a chegada da mensagem do dado aberto da cidade. "
        "Isto não é a reação do motorista: é quanto um aviso pela internet chegaria atrasado. "
        "Conta só as mensagens que chegaram em até 10 s.",
        "s", "ESTIMATIVA",
        "Teste próprio do projeto, uma janela de 10 min (analises/atraso_hamburgo.js); o arquivo registra "
        "CONFIRMADO (teste próprio)",
        "Freie und Hansestadt Hamburg, dado aberto dos semáforos (API OGC SensorThings e MQTT). Licença: " + licenca,
        link, data, ARQ_HAMBURGO,
        resumo={"mediana": numero(mediana), "p10": numero(p.group(1)), "p90": numero(p.group(2)),
                "mensagens": numero(at.group(2)) - numero(at.group(1)),
                "atrasadasMaisDe10s": numero(at.group(1)), "mensagensTotal": numero(at.group(2)),
                "medianaTrocasParaVerde": numero(verde.group(1)), "trocasParaVerde": numero(verde.group(2))},
        limites=janela,
    )


# ---------------------------------------------------------------- Fortaleza

def linha_fortaleza(md, rotulo, onde):
    m = achar(r"^\| " + re.escape(rotulo) + r" \| média (\d+,\d+) s; desvio padrão (\d+,\d+) s; log-normal \| "
              r"([^|]+) \| ([^|]+) \|$", md, onde, re.M)
    return m


def reacao_fortaleza(md):
    """Só os dois números que a Tarefa 3 conferiu no texto. Sem CONFIRMADO (texto) na tabela, fica de fora (None)."""
    tr1 = linha_fortaleza(md, "TR1 de Fontes et al. (2022), Fortaleza", "o TR1 em reacoes-fortaleza.md")
    tr = linha_fortaleza(md, "TR das outras posições, Fontes et al. (2022)", "o TR em reacoes-fortaleza.md")
    origem = achar(r"^\| Origem dos dados de Fontes et al\. \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$", md,
                   "a origem dos dados em reacoes-fortaleza.md", re.M)
    marcacoes = [tr1.group(4), tr.group(4), origem.group(3)]
    conferido = all(m.strip().startswith("CONFIRMADO (texto)") for m in marcacoes)
    if not conferido or "RUA REAL" not in origem.group(3):
        return None
    fonte = achar(r"- (Pedrosa, W\. H\. V\., .+?) \[Repositório UFC\]\((https://[^)]+)\)", md,
                  "a fonte em reacoes-fortaleza.md")
    data = achar(r"O PDF foi lido em (\d{2}/\d{2}/\d{4})", md, "a data de leitura em reacoes-fortaleza.md").group(1)
    valores = [
        {"quem": "1º da fila, ao verde", "media": numero(tr1.group(1)), "desvio": numero(tr1.group(2)),
         "distribuicao": "log-normal", "onde": tr1.group(3).strip()},
        {"quem": "Demais posições, ao carro da frente", "media": numero(tr.group(1)), "desvio": numero(tr.group(2)),
         "distribuicao": "log-normal", "onde": tr.group(3).strip()},
    ]
    return item(
        "Reação no arranque do semáforo, Fortaleza (Brasil)",
        "Tempo de resposta no arranque: do 1º da fila ao verde e das demais posições ao carro da frente. "
        "Média e desvio padrão.",
        "s", "CONFIRMADO (texto)",
        "Números de Fontes et al. (2022), lidos na Tabela 2 da dissertação de Pedrosa",
        fonte.group(1).strip() + " Citando Fontes et al. (2022): " + origem.group(1).strip() + ".",
        fonte.group(2), data, ARQ_FORTALEZA,
        valores=valores,
        ressalva="Medida de segunda mão: o original de Fontes et al. (2022) não foi lido. "
                 "A reação medida na rua já inclui os motoristas distraídos.",
    )


# ---------------------------------------------------------------- I-24

def onda_i24(nota):
    data = achar(r"Pesquisa feita em (\d{2}/\d{2}/\d{4})", nota, "a data da pesquisa em ondas-na-estrada.md").group(1)
    bloco = achar(r"\n- \*\*Ji et al\., .+?(?=\n- \*\*)", nota, "o bloco de Ji et al. em ondas-na-estrada.md", re.S).group(0)
    t = achar(r'\*\*Ji et al\., "([^"]+)"\*\* \(arXiv ([^,]+), \d{2}/\d{2}/\d{4}; DOI ([^,]+), ([^)]+)\)', bloco,
              "o título de Ji et al.")
    dados = achar(r"Dados: ([^.]+)\.", bloco, "os dados de Ji et al.").group(1)
    faixa = achar(r"\(\*\*~(\d+,\d+) a (\d+(?:,\d+)?) km/h\*\*\)", bloco, "a faixa da onda de Ji et al.")
    link = achar(r"— \[arXiv [^\]]+\]\((https://[^)]+)\)", bloco, "o link de Ji et al.").group(1)
    return item(
        "Velocidade da frente de onda, rodovia I-24 (EUA, 2022)",
        "Velocidade das frentes de onda que andam mais de 0,5 milha, para trás, contra o sentido dos carros.",
        "km/h", "SÓ TRECHO",
        "Faixa publicada pelos autores, convertida de mph para km/h na nota de pesquisa",
        f'Ji et al., "{t.group(1)}", {t.group(4)} (DOI {t.group(3)}; arXiv {t.group(2)}). Dados: {dados}.',
        link, data, ARQ_I24,
        resumo={"de": float(numero(faixa.group(1))), "ate": float(numero(faixa.group(2)))},
        ressalva="A nota registra CONFIRMADO (resumo), lido por resumo automático, e pede conferir no PDF antes de "
                 "citar. Até lá, fica como SÓ TRECHO.",
    )


# ---------------------------------------------------------------- PRF

def secao_prf(md, titulo):
    bloco = achar(r"### " + re.escape(titulo) + r"\n(.+?)(?=\n### |\Z)", md, f"a seção {titulo} em prf.md", re.S).group(1)
    acidentes = achar(r"- Acidentes registrados: ([\d.]+)", bloco, f"os acidentes de {titulo}").group(1)
    mortos = achar(r"- Mortos: ([\d.]+)", bloco, f"os mortos de {titulo}").group(1)
    b = achar(r"- Batidas traseiras: ([\d.]+) \((\d+,\d+)% dos acidentes\), com ([\d.]+) mortos e ([\d.]+) feridos",
              bloco, f"as batidas traseiras de {titulo}")
    return {"acidentes": numero(acidentes), "mortosTodos": numero(mortos), "traseiras": numero(b.group(1)),
            "parte": round(numero(b.group(2)) / 100, 4), "mortos": numero(b.group(3)), "feridos": numero(b.group(4))}


def batidas_prf(md, md_link):
    f = achar(r"Fonte: (dados abertos da PRF, [^;]+); registros de (\S+) a (\S+)\. Baixado em (\d{2}/\d{2}/\d{4})\.",
              md, "a fonte em prf.md")
    link = achar(r"(https://www\.gov\.br/prf/\S*dados-abertos-da-prf)", md_link, "o endereço da PRF").group(1)
    atencao = achar(r"Atenção: ([^\n]+)", md, "o aviso em prf.md").group(1).strip()
    return item(
        "Batidas traseiras nas rodovias federais (Brasil e Espírito Santo, 2024 e 2025)",
        "Acidentes registrados pela PRF cujo tipo é colisão traseira; parte do total de acidentes, mortos e feridos "
        "nessas batidas.",
        "acidentes", "ESTIMATIVA",
        "Contagem do projeto sobre os arquivos da PRF (analises/prf_acidentes.py)",
        f"PRF, {f.group(1)}; registros de {f.group(2)} a {f.group(3)}.",
        link, f.group(4), ARQ_PRF,
        resumo={"brasil": secao_prf(md, "Brasil, rodovias federais"),
                "es": secao_prf(md, "Espírito Santo, rodovias federais")},
        ressalva=atencao[:1].upper() + atencao[1:] + " É registro policial, não medição de trânsito.",
    )


# ---------------------------------------------------------------- arquivo

def dados(raiz=RAIZ):
    def ler(relativo):
        return (Path(raiz) / relativo).read_text(encoding="utf-8").replace("\r\n", "\n")

    ngsim = ler(ARQ_NGSIM)
    link = link_ngsim(ler(ARQ_NGSIM_LINK))
    alvos = json.loads(ler(ARQ_ALVOS))
    saida = {
        "reacaoNgsim": reacao_ngsim(ngsim, link),
        "reacaoHamburgo": reacao_hamburgo(ler(ARQ_HAMBURGO)),
        "reacaoFortaleza": reacao_fortaleza(ler(ARQ_FORTALEZA)),
        "ondaI80": onda_i80(ngsim, alvos, link),
        "ondaI24": onda_i24(ler(ARQ_I24)),
        "quaseParamI80": quase_param_i80(ngsim, alvos, link),
        "batidasPrf": batidas_prf(ler(ARQ_PRF), ler(ARQ_PRF_LINK)),
    }
    return {k: v for k, v in saida.items() if v is not None}


def gerar(raiz=RAIZ):
    corpo = json.dumps(dados(raiz), ensure_ascii=False, indent=1)
    return "\n".join([
        CABECALHO,
        NOTA,
        "(function (raiz, D) {",
        "  if (typeof module === 'object' && module.exports) module.exports = D;",
        "  else raiz.DadosReais = D;",
        "})(this, " + corpo + ");",
        "",
    ])


if __name__ == "__main__":
    sys.stdout.write(gerar())
