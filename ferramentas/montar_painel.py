"""Monta o painel de dados reais (uma página HTML, sem dependências) a partir dos arquivos de docs/dados/.

Uso, na raiz do projeto:
  python -I ferramentas/montar_painel.py docs/painel/index.html
Cada seção só aparece se o seu arquivo de dados existir. Os números vêm dos scripts de analises/;
nada é digitado à mão aqui, exceto os da I-80, que vêm de docs/dados/ngsim.md (citados no texto).
"""
import datetime
import json
import sys
from pathlib import Path

DADOS = Path("docs/dados")


def ler(nome):
    p = DADOS / nome
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None


def num_br(s):
    """'19,5%' ou '49,4' -> float; '-' -> None."""
    if s is None:
        return None
    s = str(s).replace("%", "").replace(".", "").replace(",", ".").strip()
    try:
        return float(s)
    except ValueError:
        return None


def montar():
    d = {}
    rt = ler("rodovias-traseiras.json")
    if rt:
        d["horas"] = rt["horas"]
        d["concentracao"] = {k: v["curva"] for k, v in rt["concentracao"].items()}
        d["trechos"] = {k: v[:8] for k, v in rt["trechos"].items()}
    cp = ler("comparacao-paises.json")
    if cp:
        d["paises"] = [{"nome": l["nome"], "recorte": l["recorte"], "letal": num_br(l["letal"]), "tras": num_br(l["tras_fer"]),
                        "tras_morte": num_br(l["tras_mor"]), "pico": num_br(l["pico"])} for l in cp["linhas"]]
        d["eua_interstate"] = cp["eua_interstate"]
    for chave, arq in (("semaforo", "ngsim-semaforo.json"), ("serie", "brasil-series.json"),
                       ("mesma_via", "paises-mesma-via.json"), ("moto", "moto-ciclo.json"), ("cruzamento", "cruzamento.json")):
        v = ler(arq)
        if v:
            d[chave] = v
    return d


HTML = r"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tempo fantasma: o que os dados reais mostram</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<style>
/* Plano: mesa de gráficos de jornal, com a placa de rodovia brasileira como ideia.
   Cor: fundo branco, verde de placa de indicação como faixa de topo, âmbar de advertência só para o que importa.
   Tipo: fontes do sistema (nada baixado de fora, para não expor o IP de quem abre) e mono do sistema para números.
   Gráficos: azul e laranja validados para daltonismo; cinza para a referência; rótulos diretos e tabela.
   Ordem: título com a descoberta; números-chave; cada seção abre com a frase que o gráfico prova.
   Tela: uma coluna de até 1080px; em 400px tudo empilha, tabelas rolam dentro da própria caixa. */
:root{color-scheme:light dark;
--bg:light-dark(#ffffff,#121513);--ink:light-dark(#141816,#eef1ef);--ink2:light-dark(#55605a,#a3ada7);
--rule:light-dark(#d7ddd9,#2f3632);--grid:light-dark(#eceff0,#252a27);
--placa:light-dark(#0b5d3b,#0e6b45);--placa-ink:#ffffff;--aviso:light-dark(#9a6400,#f2b33d);
--s1:light-dark(#257de0,#338ced);--s2:light-dark(#f47230,#e76624);--ref:light-dark(#8a948f,#7c8681);
--tip:light-dark(#ffffff,#1c201e);--link:light-dark(#1a63b8,#338ced);
--fonte:system-ui,"Segoe UI",Roboto,sans-serif;--mono:ui-monospace,"Cascadia Mono",Consolas,monospace}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box}
.nota{color:var(--ink2);font-size:14px;max-width:75ch}
html,body{margin:0;background:var(--bg);color:var(--ink)}
body{font:16px/1.5 var(--fonte)}
.topo{background:var(--placa);color:var(--placa-ink);padding:28px 20px 24px}
.topo .in,.sec{max-width:1080px;margin:0 auto}
.topo small{font:600 13px/1.3 var(--mono);letter-spacing:.04em;opacity:.9}
h1{font-size:clamp(32px,5vw,48px);line-height:1.05;letter-spacing:-.02em;margin:10px 0 12px;font-weight:800;max-width:22ch}
.topo p{margin:0;max-width:68ch;font-size:17px}
.chaves{display:grid;grid-template-columns:repeat(auto-fit,minmax(13em,1fr));gap:0;max-width:1080px;margin:0 auto;border-bottom:1px solid var(--rule)}
.chave{padding:16px 20px;border-right:1px solid var(--rule);min-width:0}
.chave b{display:block;font:800 clamp(30px,4vw,40px)/1 var(--fonte);letter-spacing:-.02em}
.chave span{font-size:14px;color:var(--ink2);display:block;margin-top:6px}
.sec{padding:28px 20px 8px;border-bottom:1px solid var(--rule)}
.sec:last-of-type{border-bottom:0}
h2{font-size:24px;line-height:1.15;letter-spacing:-.01em;margin:0 0 6px;max-width:40ch}
.sec>p{margin:4px 0 12px;max-width:70ch;color:var(--ink2)}
.marca{font:600 12px/1 var(--mono);letter-spacing:.04em;padding:3px 6px;border:1px solid currentColor;border-radius:3px;color:var(--aviso);white-space:nowrap}
.duas{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:24px}
.duas>div{min-width:0}
h3{font-size:16px;margin:8px 0 2px}
.graf{position:relative;width:100%;max-width:720px}
.graf svg{display:block;width:100%;height:auto;overflow:visible}
svg text{font:13px var(--fonte);fill:var(--ink2);paint-order:stroke;stroke:var(--bg);stroke-width:4px}
svg text.forte{fill:var(--ink);font-weight:600}
.tip{position:absolute;pointer-events:none;background:var(--tip);border:1px solid var(--rule);border-radius:4px;padding:6px 9px;font-size:13px;line-height:1.35;box-shadow:0 2px 8px rgb(0 0 0/.12);display:none;white-space:nowrap;z-index:2}
.tip b{font:600 13px var(--mono)}
.leg{display:flex;flex-wrap:wrap;gap:14px;font-size:13px;color:var(--ink2);margin:4px 0}
.leg i{display:inline-block;width:18px;height:0;border-top:2px solid;vertical-align:middle;margin-right:6px}
.tab{overflow-x:auto;margin:8px 0 16px}
table{border-collapse:collapse;width:100%;font-size:14px}
th,td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--rule);vertical-align:top}
th{font-weight:600;color:var(--ink2);font-size:13px}
td.n,th.n{text-align:right;font-family:var(--mono);white-space:nowrap}
details{margin:4px 0 16px}summary{cursor:pointer;color:var(--ink2);font-size:14px;min-height:44px;display:flex;align-items:center}
.fontes{font-size:14px;color:var(--ink2)}.fontes li{margin:4px 0;overflow-wrap:anywhere}
a{color:var(--link)}
.aviso{border-left:4px solid var(--aviso);padding:8px 12px;font-size:14px;margin:8px 0 16px;max-width:75ch}
@media (max-width:600px){.chave{border-right:0;border-bottom:1px solid var(--rule)}table{font-size:13px}th,td{padding:6px 5px}}
</style>
</head>
<body>
<header class="topo"><div class="in">
<small>ESTUDO PESSOAL · DADOS ABERTOS OFICIAIS · GERADO EM __DATA__</small>
<h1>A batida traseira se repete nos mesmos lugares e mata mais no Brasil</h1>
<p>Registros reais da PRF, da ARTESP, da França, da Alemanha e dos EUA, e trajetórias reais de carros. Cada número diz de onde veio. Onde há simulação, está escrito.</p>
</div></header>
<div class="chaves" id="chaves"></div>
<main id="secoes"></main>
<script id="dados" type="application/json">__DADOS__</script>
<script>
const D=JSON.parse(document.getElementById('dados').textContent);
const fmt=(v,c=1)=>v==null?'–':v.toLocaleString('pt-BR',{minimumFractionDigits:c,maximumFractionDigits:c});
const el=(tag,attrs={},kids=[])=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='text')e.textContent=v;else e.setAttribute(k,v)}for(const k of[].concat(kids))if(k)e.append(k);return e};
const NS='http://www.w3.org/2000/svg';
const s=(tag,attrs={},txt)=>{const e=document.createElementNS(NS,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);if(txt!=null)e.textContent=txt;return e};
const secoes=document.getElementById('secoes');
function secao(titulo,texto,marca){const sec=el('section',{class:'sec'});const h=el('h2',{text:titulo});sec.append(h);if(texto||marca){const p=el('p');if(texto)p.append(texto+' ');if(marca)p.append(el('span',{class:'marca',text:marca}));sec.append(p)}secoes.append(sec);return sec}
function tabela(cab,linhas,num){const t=el('table');const tr=el('tr');cab.forEach((c,i)=>tr.append(el('th',{class:num&&num[i]?'n':'',text:c})));t.append(el('thead',{},tr));const tb=el('tbody');linhas.forEach(l=>{const r=el('tr');l.forEach((c,i)=>r.append(el('td',{class:num&&num[i]?'n':'',text:c})));tb.append(r)});t.append(tb);return el('div',{class:'tab'},t)}
function verTabela(cab,linhas,num){const d=el('details');d.append(el('summary',{text:'Ver os números em tabela'}));d.append(tabela(cab,linhas,num));return d}

/* Gráfico de linhas com cruz e caixa de leitura. series: [{nome,valores,cor,traco}] */
function linhas(alvo,o){
  const W=520,H=300,m={t:14,r:o.rotuloFim?92:16,b:44,l:46};
  const box=el('div',{class:'graf'});const svg=s('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':o.aria});box.append(svg);
  const tip=el('div',{class:'tip'});box.append(tip);alvo.append(box);
  const xs=o.x,n=xs.length,yMax=o.yMax;
  if(n<2){svg.remove();tip.remove();box.append(el('p',{class:'nota',text:'Poucos pontos para desenhar o gráfico; veja os números na tabela.'}));return}
  const X=i=>m.l+(W-m.l-m.r)*i/(n-1),Y=v=>H-m.b-(H-m.t-m.b)*v/yMax;
  for(const t of o.yTicks){svg.append(s('line',{x1:m.l,x2:W-m.r,y1:Y(t),y2:Y(t),stroke:'var(--grid)'}));svg.append(s('text',{x:m.l-6,y:Y(t)+4,'text-anchor':'end'},o.yFmt(t)))}
  for(const i of o.xTicks){svg.append(s('text',{x:X(i),y:H-m.b+18,'text-anchor':'middle'},o.xFmt(xs[i])))}
  svg.append(s('line',{x1:m.l,x2:W-m.r,y1:Y(0),y2:Y(0),stroke:'var(--ref)'}));
  if(o.xTitulo)svg.append(s('text',{x:(m.l+W-m.r)/2,y:H-6,'text-anchor':'middle'},o.xTitulo));
  if(o.extra)o.extra(svg,X,Y);
  for(const se of o.series){
    const d=se.valores.map((v,i)=>`${i?'L':'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    svg.append(s('path',{d,fill:'none',stroke:se.cor,'stroke-width':2,'stroke-dasharray':se.traco||'','stroke-linejoin':'round'}));
    if(o.rotuloFim){const v=se.valores[n-1-(o.rotuloRecuo||0)];svg.append(s('text',{x:X(n-1-(o.rotuloRecuo||0))+6,y:Y(v)+(se.dy||4),class:'forte'},se.nome))}
  }
  const cruz=s('line',{y1:m.t,y2:H-m.b,stroke:'var(--ref)','stroke-width':1,visibility:'hidden'});svg.append(cruz);
  const pts=o.series.map(se=>{const c=s('circle',{r:4,fill:se.cor,stroke:'var(--bg)','stroke-width':2,visibility:'hidden'});svg.append(c);return c});
  const area=s('rect',{x:m.l,y:m.t,width:W-m.l-m.r,height:H-m.t-m.b,fill:'transparent'});svg.append(area);
  const mover=ev=>{const r=svg.getBoundingClientRect();const px=(ev.clientX-r.left)*W/r.width;let i=Math.round((px-m.l)/((W-m.l-m.r)/(n-1)));i=Math.max(0,Math.min(n-1,i));
    cruz.setAttribute('x1',X(i));cruz.setAttribute('x2',X(i));cruz.setAttribute('visibility','visible');
    pts.forEach((c,k)=>{c.setAttribute('cx',X(i));c.setAttribute('cy',Y(o.series[k].valores[i]));c.setAttribute('visibility','visible')});
    tip.replaceChildren(el('div',{text:o.xTip(xs[i])}),...o.series.map(se=>{const d=el('div');const k=el('i');k.style.cssText=`display:inline-block;width:14px;border-top:2px ${se.traco?'dashed':'solid'} ${se.cor};vertical-align:middle;margin-right:6px`;d.append(k,el('b',{text:o.yTip(se.valores[i])}),' '+se.nome);return d}));
    tip.style.display='block';const bx=box.getBoundingClientRect();let left=ev.clientX-bx.left+12;if(left+tip.offsetWidth>bx.width)left=ev.clientX-bx.left-tip.offsetWidth-12;tip.style.left=Math.max(0,left)+'px';tip.style.top=(ev.clientY-bx.top-tip.offsetHeight-8)+'px'};
  area.addEventListener('pointermove',mover);area.addEventListener('pointerleave',()=>{tip.style.display='none';cruz.setAttribute('visibility','hidden');pts.forEach(c=>c.setAttribute('visibility','hidden'))});
  if(o.legenda){const lg=el('div',{class:'leg'});o.series.forEach(se=>{const sp=el('span');const k=el('i');k.style.borderTopColor=se.cor;if(se.traco)k.style.borderTopStyle='dashed';sp.append(k,se.nome);lg.append(sp)});alvo.append(lg)}
}

/* Barras horizontais: itens [{rotulo,valor,forte}] */
function barras(alvo,itens,o){
  const W=520,lh=34,m={t:6,r:56,b:8,l:o.margem||210},H=m.t+m.b+lh*itens.length;
  const box=el('div',{class:'graf'});const svg=s('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':o.aria});box.append(svg);alvo.append(box);
  const tip=el('div',{class:'tip'});box.append(tip);
  const max=o.max||Math.max(...itens.map(i=>i.valor)),X=v=>(W-m.l-m.r)*v/max;
  itens.forEach((it,k)=>{const y=m.t+k*lh,h=18,yy=y+(lh-h)/2;
    svg.append(s('text',{x:m.l-10,y:yy+h/2+4,'text-anchor':'end',class:it.forte?'forte':''},it.rotulo));
    const w=Math.max(2,X(it.valor)),r=Math.min(4,w/2);
    const p=s('path',{d:`M${m.l},${yy}h${w-r}a${r},${r} 0 0 1 ${r},${r}v${h-2*r}a${r},${r} 0 0 1 -${r},${r}h-${w-r}z`,fill:o.cor||'var(--s1)'});svg.append(p);
    svg.append(s('text',{x:m.l+w+6,y:yy+h/2+4,class:'forte'},o.fmt(it.valor)));
    const show=ev=>{tip.replaceChildren(el('div',{text:it.rotulo}),el('b',{text:o.fmt(it.valor)}),' '+(o.unidade||''),it.nota?el('div',{text:it.nota}):'');tip.style.display='block';const bx=box.getBoundingClientRect();tip.style.left=Math.min(bx.width-tip.offsetWidth,Math.max(0,(ev.clientX||bx.left+m.l)-bx.left+10))+'px';tip.style.top=(yy*bx.width/W-tip.offsetHeight-6)+'px'};
    p.addEventListener('pointermove',show);p.addEventListener('focus',show);p.addEventListener('pointerleave',()=>tip.style.display='none');p.addEventListener('blur',()=>tip.style.display='none')});
}

/* Números-chave */
const chaves=document.getElementById('chaves');
function chave(v,t){chaves.append(el('div',{class:'chave'},[el('b',{text:v}),el('span',{text:t})]))}

if(D.paises){
  const bra=D.paises.find(p=>p.nome.includes('federais')),ale=D.paises.find(p=>p.nome.includes('Alemanha'));
  if(bra)chave(fmt(bra.letal,0),'acidentes com morte a cada 1.000 batidas traseiras com ferido nas rodovias federais (PRF, 2024–2025)');
  if(ale)chave(fmt(ale.letal,0),'o mesmo número na Alemanha (2024), todas as vias juntas');
}
if(D.concentracao){chave(fmt(D.concentracao.sp[10],0)+'%','das traseiras e engavetamentos de SP caem em 10% dos trechos de 2 km')}
chave('22 km/h','velocidade da onda de freada que anda para trás na fila, medida na I-80 (EUA)');

if(D.paises){
  const sec=secao('A batida traseira é parecida em quantidade; o Brasil perde muito mais vidas em cada uma','Acidentes com morte a cada 1.000 batidas traseiras com ferido. Cada país codifica "batida traseira" de um jeito: compare a ordem de grandeza.','RUA REAL');
  const it=D.paises.filter(p=>p.letal!=null).map(p=>({rotulo:p.nome.replace(/ \(.*\)/,''),valor:p.letal,forte:p.nome.startsWith('Brasil'),nota:p.recorte}));
  barras(sec,it,{fmt:v=>fmt(v,1),unidade:'por 1.000',aria:'Barras: acidentes com morte por mil batidas traseiras com ferido, por país'});
  sec.append(el('div',{class:'aviso',text:'Cuidado: as bases brasileiras são só de rodovia; a alemã mistura cidade e rodovia, o que puxa o número dela para baixo. A comparação no mesmo tipo de via está na seção mais abaixo, quando houver.'}));
  sec.append(verTabela(['Base','Recorte','Traseira entre acidentes com ferido','Traseira entre acidentes com morte','Traseiras com ferido no pico','Mortes por 1.000'],D.paises.map(p=>[p.nome,p.recorte,fmt(p.tras)+'%',fmt(p.tras_morte)+'%',fmt(p.pico)+'%',fmt(p.letal)]),[0,0,1,1,1,1]));
}

if(D.concentracao){
  const sec=secao('Poucos trechos concentram muitas batidas: dá para atacar pontos, não a estrada inteira','Parte acumulada das batidas (eixo vertical) contra a parte dos trechos de 2 km, do pior para o melhor (eixo horizontal). A diagonal é como seria se as batidas fossem espalhadas por igual.','RUA REAL');
  const x=[...Array(101).keys()];
  linhas(sec,{x,aria:'Curva de concentração das batidas traseiras por trecho',yMax:100,yTicks:[0,25,50,75,100],yFmt:v=>v+'%',xTicks:[0,25,50,75,100],xFmt:v=>v+'%',xTitulo:'parte dos trechos, do pior para o melhor',
    xTip:v=>`Os ${v}% piores trechos`,yTip:v=>fmt(v)+'%',legenda:true,
    series:[{nome:'São Paulo',valores:D.concentracao.sp,cor:'var(--s1)',dy:-6},{nome:'BR-101/ES',valores:D.concentracao.es,cor:'var(--s2)',dy:14}],
    extra:(svg,X,Y)=>{svg.append(s('line',{x1:X(0),y1:Y(0),x2:X(100),y2:Y(100),stroke:'var(--ref)','stroke-dasharray':'3 4'}));svg.append(s('text',{x:X(72),y:Y(66)},'espalhado por igual'))}});
  const t=(k,nome)=>[nome,fmt(D.concentracao[k][1])+'%',fmt(D.concentracao[k][5])+'%',fmt(D.concentracao[k][10])+'%'];
  sec.append(tabela(['','1% piores trechos','5% piores','10% piores'],[t('sp','São Paulo, traseiras e engavetamentos (ARTESP 2025)'),t('es','BR-101/ES, traseiras (PRF 2024–2025)')],[0,1,1,1]));
  if(D.trechos){
    const d=el('div',{class:'duas'});
    const tt=(k,titulo)=>{const c=el('div');c.append(el('h3',{text:titulo}));c.append(tabela(['Via','Sentido','km','Casos','Feridos'],D.trechos[k].map(r=>[r.via,r.sentido,`${r.km[0]}–${r.km[1]}`,String(r.n),String(r.feridos)]),[0,0,1,1,1]));return c};
    d.append(tt('sp','Piores trechos de São Paulo (2025)'),tt('es','Piores trechos da BR-101/ES (2024–2025)'));sec.append(d);
    sec.append(el('div',{class:'aviso',text:'O antigo trecho urbano da BR-101 na Serra (km 247,8 a 278,3) virou a Avenida Mestre Álvaro, municipal, em 23/02/2026. Os números acima são de quando ainda era rodovia federal.'}));
  }
}

if(D.horas){
  const sec=secao('Metade das batidas traseiras acontece no horário de fila','Parte de cada hora no total do dia. Linha cheia: batidas traseiras. Tracejada: todos os acidentes, para comparar. O pico (6h às 10h e 16h às 20h) ocupa um terço do dia.','RUA REAL');
  const d=el('div',{class:'duas'});sec.append(d);
  for(const[k,titulo,nomeA]of[['sp','São Paulo (ARTESP 2025)','traseiras e engavetamentos'],['es','BR-101/ES (PRF 2024–2025)','traseiras']]){
    const c=el('div');c.append(el('h3',{text:titulo}));d.append(c);
    const x=[...Array(24).keys()];
    linhas(c,{x,aria:'Batidas traseiras por hora do dia, '+titulo,yMax:10,yTicks:[0,2,4,6,8,10],yFmt:v=>v+'%',xTicks:[0,6,12,18,23],xFmt:v=>v+'h',xTip:v=>`${v}h às ${v+1}h`,yTip:v=>fmt(v)+'%',legenda:true,
      series:[{nome:nomeA,valores:D.horas[k].alvo,cor:'var(--s1)'},{nome:'todos os acidentes',valores:D.horas[k].todas,cor:'var(--ref)',traco:'4 4'}]});
    c.append(verTabela(['Hora',nomeA,'todos os acidentes'],x.map(h=>[`${h}h às ${h+1}h`,fmt(D.horas[k].alvo[h])+'%',fmt(D.horas[k].todas[h])+'%']),[0,1,1]));
  }
}

{
  const sec=secao('A onda de freada anda para trás a 22 km/h e cada motorista leva cerca de 1 segundo para reagir','Medido em 1111 carros reais na rodovia I-80, na Califórnia (NGSIM, 2005), com 719.832 pontos de trajetória.','RUA REAL');
  sec.append(tabela(['O que','Medido'],[['Velocidade da onda de freada, para trás (mediana)','22 km/h'],['Tempo até o de trás começar a frear (mediana; metade entre 0,3 e 2,0 s)','1,0 s'],['Carros que cruzaram o trecho filmado (cerca de 500 m; cada carro que o cruza é visto em 480 m) e quase pararam (velocidade suavizada em 1 s)','24,1% (período de 17 min) e 32,5% (período de 32 min)'],['A mesma conta sem suavizar, com todos os carros (o ruído da transcrição do vídeo infla)','398 de 1111 (36%)']],[0,1]));
}

if(D.semaforo){
  const S=D.semaforo,nomes={lankershim:'Lankershim Blvd, Los Angeles (2005)',peachtree:'Peachtree St, Atlanta (2006)'},locais=Object.keys(nomes).filter(k=>S[k]&&S[k].posicao);
  const sec=secao('No semáforo real, cada carro arranca cerca de 1 segundo depois do da frente','Atraso de partida de cada posição da fila em relação ao carro da frente, medido em trajetórias reais (NGSIM, avenidas com semáforo nos EUA). Veja a fila andando na página Câmera real do simulador.','RUA REAL');
  const d=el('div',{class:'duas'});sec.append(d);
  for(const k of locais){const L=S[k],c=el('div');c.append(el('h3',{text:nomes[k]}));d.append(c);
    const corte=L.n.findIndex(n=>n<20),fim=corte<0?L.posicao.length:corte;
    const cort=a=>a.slice(0,fim);
    linhas(c,{x:cort(L.posicao),aria:'Atraso de partida por posição na fila, '+nomes[k],yMax:3,yTicks:[0,1,2,3],yFmt:v=>v+' s',xTicks:[0,Math.floor((fim-1)/2),fim-1],xFmt:v=>v+'º',xTitulo:'posição na fila (só posições com 20 filas ou mais)',xTip:v=>`${v}º carro`,yTip:v=>fmt(v,2)+' s',legenda:true,
      series:[{nome:'mediana',valores:cort(L.atraso_mediana_s),cor:'var(--s1)'},{nome:'1º quartil',valores:cort(L.q1),cor:'var(--ref)',traco:'4 4'},{nome:'3º quartil',valores:cort(L.q3),cor:'var(--ref)',traco:'2 3'}]});
    c.append(verTabela(['Posição','Mediana','1º quartil','3º quartil','Filas'],cort(L.posicao).map((p,i)=>[p+'º',fmt(L.atraso_mediana_s[i],2)+' s',fmt(L.q1[i],2)+' s',fmt(L.q3[i],2)+' s',String(L.n[i])]),[0,1,1,1,1]))}
  const v=(k,c,f)=>S[k]&&S[k][c]!=null?f(S[k][c]):'–';
  const T=[['Filas medidas',v('lankershim','n_filas',String),v('peachtree','n_filas',String)],
    ['Cada posição arranca depois da anterior (ritmo)',v('lankershim','ritmo_partida_s',x=>fmt(x,2)+' s'),v('peachtree','ritmo_partida_s',x=>fmt(x,2)+' s')],
    ['Arranques atrasados (mais de 2 s depois do da frente)',v('lankershim','partidas_longas_fracao',x=>fmt(100*x,0)+'%'),v('peachtree','partidas_longas_fracao',x=>fmt(100*x,0)+'%')],
    ['Intervalo de saturação na linha',v('lankershim','saturacao_s',x=>fmt(x,2)+' s'),v('peachtree','saturacao_s',x=>fmt(x,2)+' s')],
    ['Onda de partida, para trás',v('lankershim','onda_kmh',x=>fmt(x,0)+' km/h'),v('peachtree','onda_kmh',x=>fmt(x,0)+' km/h')],
    ['1º carro arranca depois do verde (arquivo de sinal)','sem sinal no arquivo',S.peachtree&&S.peachtree.desde_o_verde?fmt(S.peachtree.desde_o_verde.reacao_1o_mediana_s,1)+' s':'–']];
  sec.append(tabela(['O que','Lankershim','Peachtree'],T,[0,1,1]));
}

if(D.serie&&D.serie.anos){
  const A=D.serie.anos,B=D.serie.br;
  const sec=secao('Batidas traseiras com vítima nas rodovias federais quase não caíram em 18 anos','PRF, 2007 a 2025. Desde junho de 2015 a batida sem vítima pode ser declarada pela internet e sai do arquivo; por isso a comparação justa é só com vítima.','RUA REAL');
  const c=el('div');sec.append(c);
  const mx=Math.max(...B.traseiras),top=Math.ceil(mx/10000)*10000;
  linhas(c,{x:A,aria:'Batidas traseiras por ano, rodovias federais',yMax:top,yTicks:[0,top/2,top],yFmt:v=>v.toLocaleString('pt-BR'),xTicks:[0,Math.floor((A.length-1)/2),A.length-1],xFmt:v=>String(v),xTip:v=>String(v),yTip:v=>Math.round(v).toLocaleString('pt-BR'),legenda:true,
    series:[{nome:'todas as traseiras registradas',valores:B.traseiras,cor:'var(--ref)',traco:'4 4'},{nome:'traseiras com vítima',valores:B.traseiras_com_vitimas,cor:'var(--s1)'}]});
  sec.append(verTabela(['Ano','Acidentes','Traseiras','Traseiras com vítima','Mortos em traseiras'],A.map((a,i)=>[String(a),(B.acidentes[i]??'–').toLocaleString('pt-BR'),(B.traseiras[i]??'–').toLocaleString('pt-BR'),(B.traseiras_com_vitimas[i]??'–').toLocaleString('pt-BR'),(B.mortos_traseiras[i]??'–').toLocaleString('pt-BR')]),[0,1,1,1,1]));
}

if(D.mesma_via&&D.mesma_via.linhas){
  const sec=secao('No mesmo tipo de via, a batida traseira mata de 2 a 5 vezes mais no Brasil','Mortes a cada 1.000 batidas traseiras (ou em cadeia) com ferido. Atenção: cada país conta morte em prazos diferentes (no local ou em 30 dias).','RUA REAL');
  const grupos=[['autoestrada','Pista dupla ou autoestrada'],['rural_simples','Pista simples fora da cidade']];
  const d=el('div',{class:'duas'});sec.append(d);
  for(const [via,nome] of grupos){
    const L=D.mesma_via.linhas.filter(l=>l.via===via&&l.mortes_por_mil!=null).sort((a,b)=>b.mortes_por_mil-a.mortes_por_mil);
    const c=el('div');c.append(el('h3',{text:nome}));d.append(c);
    barras(c,L.map(l=>({rotulo:l.base,valor:l.mortes_por_mil,forte:/Brasil/.test(l.base),nota:l.recorte})),{fmt:v=>fmt(v,1),unidade:'por 1.000',aria:'Barras: mortes por 1.000 batidas traseiras com ferido, '+nome});
  }
  sec.append(verTabela(['Base','Via','Recorte','% traseira','Mortes por 1.000','% no pico'],D.mesma_via.linhas.map(l=>[l.base,l.via==='autoestrada'?'pista dupla':'pista simples',l.recorte,l.pct_traseira==null?'–':fmt(l.pct_traseira)+'%',l.mortes_por_mil==null?'–':fmt(l.mortes_por_mil),l.pct_pico==null?'–':fmt(l.pct_pico)+'%']),[0,0,0,1,1,1]));
}

if(D.moto&&D.moto.faixa_azul_soma){
  const M=D.moto,FA=M.faixa_azul_soma;
  const sec=secao('Motofaixa: a Faixa Azul de São Paulo não mostra efeito claro nas mortes','Conta própria no Infosiga SP: avenidas com Faixa Azul, antes e depois, comparadas com o resto da cidade no mesmo período. Razão abaixo de 1 = melhorou mais que a cidade.','RUA REAL');
  const r=(o,k)=>o[k];
  const T=[['Mortes (todas)',FA.mortes],['Motociclistas mortos',FA.mortes_moto],['Pedestres mortos',FA.mortes_pedestre],['Sinistros com vítima',FA.sinistros_vitima]].filter(x=>x[1]).map(([n,o])=>[n,String(o.antes),String(o.depois),fmt(o.razao,2),o.ic95?fmt(o.ic95[0],2)+' a '+fmt(o.ic95[1],2):'–']);
  sec.append(tabela(['O que','Antes','Depois','Razão contra a cidade','Intervalo de 95%'],T,[0,1,1,1,1]));
  sec.append(el('p',{class:'nota',text:'Intervalo que passa por 1 = não dá para dizer que houve efeito. A conta usa a avenida inteira, não só o trecho com faixa, e não há volume de motos por via. Detalhes e outros estudos (Sumaré, Malásia, ciclovias): docs/dados/moto-ciclo.md e nota 22.'}));
  if(M.sim_datasus&&M.sim_datasus.brasil){
    const anos=Object.keys(M.sim_datasus.brasil).filter(a=>+a<=2024),mot=anos.map(a=>M.sim_datasus.brasil[a].moto),bic=anos.map(a=>M.sim_datasus.brasil[a].bicicleta);
    const c=el('div');sec.append(el('h3',{text:'Brasil: mortes de motociclistas e ciclistas por ano (SIM/DataSUS)'}));sec.append(c);
    const top=Math.ceil(Math.max(...mot)/5000)*5000;
    linhas(c,{x:anos.map(Number),aria:'Mortes de motociclistas e ciclistas por ano no Brasil',yMax:top,yTicks:[0,top/2,top],yFmt:v=>v.toLocaleString('pt-BR'),xTicks:[0,Math.floor((anos.length-1)/2),anos.length-1],xFmt:v=>String(v),xTip:v=>String(v),yTip:v=>Math.round(v).toLocaleString('pt-BR'),legenda:true,
      series:[{nome:'motociclistas',valores:mot,cor:'var(--s2)'},{nome:'ciclistas',valores:bic,cor:'var(--s1)'}]});
    c.append(verTabela(['Ano','Motociclistas mortos','Ciclistas mortos'],anos.map((a,i)=>[a,mot[i]==null?'–':mot[i].toLocaleString('pt-BR'),bic[i]==null?'–':bic[i].toLocaleString('pt-BR')]),[0,1,1]));
  }
}

if(D.cruzamento){
  const C=D.cruzamento,pc=(a,b)=>a!=null&&b?100*a/b:null,razao=(a,t)=>a!=null&&t?fmt(a/t,1)+' vezes':'–';
  const sec=secao('No cruzamento, a batida de lado pesa mais que a traseira','Batida em ângulo (um carro entra no lado do outro) contra batida traseira, em cruzamentos. Conta própria sobre bases oficiais. Ganhar tempo na largada não pode tirar a folga de quem atravessa no fim do vermelho do outro lado (nota 23).','ESTIMATIVA');
  const T=[];
  const cr=C.eua_crss_2024&&C.eua_crss_2024.por_tipo;
  if(cr&&cr['ângulo']&&cr.traseira){const a=pc(cr['ângulo'].KA,cr['ângulo'].batidas),t=pc(cr.traseira.KA,cr.traseira.batidas);T.push(['EUA, CRSS 2024','cruzamento com semáforo; morte ou ferido grave',fmt(a,2)+'%',fmt(t,2)+'%',razao(a,t)])}
  const uk=C.reino_unido_stats19_2025&&C.reino_unido_stats19_2025.por_tipo;
  if(uk&&uk['ângulo']&&uk.traseira){const a=pc(uk['ângulo'].fatal_grave,uk['ângulo'].batidas),t=pc(uk.traseira.fatal_grave,uk.traseira.batidas);T.push(['Reino Unido, STATS19 2025','semáforo, 2 veículos; morte ou ferido grave',fmt(a,1)+'%',fmt(t,1)+'%',razao(a,t)])}
  const fa=C.eua_fars_2024&&C.eua_fars_2024.por_tipo;
  if(fa&&fa['ângulo']&&fa.traseira){const tot=C.eua_fars_2024.total&&C.eua_fars_2024.total.mortes;T.push(['EUA, FARS 2024','mortes em cruzamento com semáforo ('+(tot==null?'–':tot.toLocaleString('pt-BR'))+')',fmt(pc(fa['ângulo'].mortes,tot),1)+'% das mortes',fmt(pc(fa.traseira.mortes,tot),1)+'% das mortes','–'])}
  if(T.length)sec.append(tabela(['Base','Recorte','Ângulo','Traseira','Ângulo contra traseira'],T,[0,0,1,1,1]));
  const W=C.webster_ciclo_reotimizado;
  if(W&&W.length){
    sec.append(el('h3',{text:'Quanto a largada mais rápida vale para o cruzamento inteiro (conta de papel, fórmula de Webster)'}));
    sec.append(tabela(['Cenário','Tempo perdido inicial','Ciclo','Atraso médio por veículo','Atraso na via transversal'],W.map(w=>[w.cenario,fmt(w.tempo_perdido_inicial_s,1)+' s',fmt(w.ciclo_s,0)+' s',fmt(w.atraso_medio_s,1)+' s',fmt(w.atraso_transversal_s,1)+' s']),[0,1,1,1,1]));
    sec.append(el('p',{class:'nota',text:'Com o ciclo refeito para a nova largada. Com ciclo fixo o ganho na via transversal quase some: é preciso refazer os tempos ou usar semáforo adaptativo. Exemplo do Manual de Sinalização Semafórica (Contran 2022). ESTIMATIVA, não medição.'}));
  }
}

{
  const sec=secao('Fontes e limites');
  const ul=el('ul',{class:'fontes'});
  ['PRF, dados abertos de acidentes (datatran 2024 e 2025), baixados em 10/12/2026.','ARTESP, dados abertos de acidentes nas rodovias concedidas de SP, 2025 (CC BY), baixados em 11/12/2026.','França: ONISR, BAAC 2024 (Licence Ouverte), data.gouv.fr.','Alemanha: Unfallatlas 2024 (dl-de/by-2-0), Statistische Ämter des Bundes und der Länder.','EUA: NHTSA FARS 2023 e 2024 e CRSS 2024 (domínio público); NGSIM I-80, Lankershim e Peachtree (USDOT, CC BY-SA 3.0).','Cruzamento: FARS e CRSS 2024 (EUA), STATS19 2025, BAAC 2024, Infosiga SP 2022-2025 e Manual de Sinalização Semafórica (Contran 2022); conta em analises/cruzamento.py.','Reino Unido: STATS19 (Open Government Licence). Infosiga SP (Detran-SP) e SIM/DataSUS para motos e bicicletas. Frota: Senatran/Renavam.','Códigos e scripts: pasta analises/ do repositório privado do projeto; cada número sai de um script que pode ser rodado de novo.','Limites: registro de polícia e de concessionária tem erro de local e de causa; cada país codifica "traseira" de um jeito; o pico de 6h a 10h e de 16h a 20h é escolha do projeto.']
    .forEach(t=>ul.append(el('li',{text:t})));sec.append(ul);
}
</script>
</body>
</html>
"""


def main(destino):
    dados = json.dumps(montar(), ensure_ascii=False).replace("</", "<\\/")
    Path(destino).parent.mkdir(parents=True, exist_ok=True)
    hoje = datetime.date.today().strftime("%d/%m/%Y")
    Path(destino).write_text(HTML.replace("__DATA__", hoje).replace("__DADOS__", dados), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1])
