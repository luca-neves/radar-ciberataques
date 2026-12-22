const el=id=>document.getElementById(id)
const fmt=(n,d=0)=>n.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d})
function variacao(a,b){
 if(!a)return 'Sem base percentual'
 const v=100*(b/a-1)
 return (v<0?'−':v>0?'+':'')+fmt(Math.abs(v),1)+'%'
}
const meses='Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov'.split(' ')
const anos=[2025,2026]
const tipos=['Total','Negação de serviço','Fraude','Invasão','Outros','Varredura','Ataque à web']
const data=s=>s.split('-').reverse().join('/')
const rotulo=r=>decodeURIComponent(r.url.split('/').at(-1)).replaceAll('-',' ')
const link=r=>'<a href="'+r.url+'">'+data(r.data)+' &nbsp; '+rotulo(r)+' ↗</a>'
el('ddos').innerHTML=Object.entries(dados.ddos).map(([nome,[a,b]])=>'<div><b>'+nome+'</b><strong>'+variacao(a,b)+'</strong><span>'+fmt(a)+' → '+fmt(b)+'</span></div>').join('')
let pagina=0
function mostrar(i){
 const n=dados.recortes.length
 pagina=(i+n)%n
 const [,nome,dia,url,areas,legenda,ref,img]=dados.recortes[pagina]
 el('edicao').textContent='ARQUIVO DE IMPRENSA   '+(pagina+1)+' / '+n
 const fotos=areas.map(([y,h],j)=>'<div class="recorte" style="aspect-ratio:840/'+h+'"><img alt="'+(j?'':'Recorte de '+nome+' de '+dia)+'" src="'+img+'" style="margin-top:-'+y/8.4+'%"></div>').join('')
 el('papel').innerHTML='<figure><a href="'+url+'">'+fotos+'<figcaption>'+nome+' · '+dia+' ↗</figcaption></a></figure><p>'+legenda+'</p><a href="'+dados.links[ref]+'">Conferir outra fonte ↗</a>'
 Array.from(el('faixas').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===pagina))
}
dados.recortes.forEach((r,i)=>{
 const b=document.createElement('button')
 b.setAttribute('aria-label','Recorte '+(i+1)+' de '+r[1])
 b.onclick=()=>mostrar(i)
 el('faixas').append(b)
})
el('voltar').onclick=()=>mostrar(pagina-1)
el('avancar').onclick=()=>mostrar(pagina+1)
mostrar(0)

let modo=0,mes=-1
const opcoes=['Segurança digital','Menção a ataque','Por 10 mil URLs']
const selecionadas=()=>dados.noticias.filter(r=>r.termos[modo===1?1:0]&&Number(r.data.slice(5,7))<=Number(el('janela').value))
function medir(ano,indice=-1){
 const chave=String(ano)+(indice<0?'':'-'+String(indice+1).padStart(2,'0'))
 const textos=selecionadas().filter(r=>r.data.startsWith(chave)).length
 const base=dados.meses.filter(([m])=>m.startsWith(chave)&&+m.slice(5)<=+el('janela').value).reduce((s,r)=>s+r[1],0)
 return {textos,base,valor:modo===2?10000*textos/base:textos}
}
function filtrar(){
 return selecionadas().filter(r=>(mes===-1||+r.data.slice(5,7)===mes+1)&&r.data.startsWith(el('ano').value)&&rotulo(r).includes(el('busca').value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())).reverse()
}
function listar(){
 const lista=filtrar()
 el('lista').innerHTML=lista.length?'<b>'+lista.length+' publicações · endereços abreviados</b>'+lista.map(link).join(''):'Nenhuma publicação encontrada. Altere a busca, o mês ou o ano.'
 el('baixar').disabled=!lista.length
 el('lista').scrollTop=0
}
function destacar(i){
 mes=i
 Array.from(el('mensal').children).forEach((b,k)=>b.setAttribute('aria-pressed',k===mes))
 const resumo=anos.map(y=>{const r=medir(y,i);return y+' · '+r.textos+' de '+fmt(r.base)+' URLs'}).join(' &nbsp; / &nbsp; ')
 el('descritivo').innerHTML='<b>'+(i===-1?'Período inteiro':meses[i])+'</b><span>'+resumo+'</span>'+(i===-1?'<span>Selecione um mês para consultar os links.</span>':'<button id="todos">Ver todos os meses</button>')
 const indices=i===-1?dados.cert[2025].map((m,k)=>k).slice(0,+el('janela').value):[i]
 const [a,b]=anos.map(y=>indices.reduce((s,k)=>s+dados.cert[y][k][0],0))
 el('contraponto').innerHTML='<b>Notificações ao CERT.br no mesmo período</b> · '+fmt(a)+' → '+fmt(b)+' ('+variacao(a,b)+')<p class="nota">'+(i===-1&&indices.length===11?'Em julho, a cobertura de segurança caiu de 47 textos para 2, enquanto as notificações mais que dobraram. Em novembro, a amostra passou de 0 para 29 e as notificações caíram.':'Os registros do CERT.br são voluntários. As matérias podem tratar de fatos internacionais ou de meses anteriores.')+'</p>'
 if(i!==-1)el('todos').onclick=()=>destacar(-1)
 listar()
}
const textoLongo=el('textoImprensa').textContent
function desenhar(){
 const semestre=el('janela').value==='6'
 el('tituloImprensa').textContent=semestre?'A cobertura cresceu no primeiro semestre':'Mais matérias, menos espaço no portal'
 el('textoImprensa').textContent=semestre?'De janeiro a junho, a amostra do Metrópoles passou de 23 matérias em 2025 para 39 em 2026. A frequência subiu de 3,85 para 5,42 por 10 mil endereços. Os títulos com menção direta a ataque passaram de 16 para 17.':textoLongo
 Array.from(el('opcoes').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===modo))
 const serie=meses.slice(0,Number(el('janela').value)).map((_,i)=>anos.map(a=>medir(a,i).valor))
 const maximo=Math.max(1,...serie.flat())
 const [a,b]=anos.map(y=>medir(y).valor)
 const numero=n=>fmt(n,modo===2?2:0)
 const unidade=modo===2?'matérias de segurança digital por 10 mil URLs':modo===1?'títulos com menção direta a ataque':'matérias sobre segurança digital'
 el('resultado').innerHTML='<strong>'+numero(a)+' → '+numero(b)+'</strong><b>'+variacao(a,b)+'</b><span>'+unidade+' · 2025 e 2026</span>'
 el('unidade').textContent=modo===2?'Frequência por 10 mil':'Publicações por mês'
 el('mensal').innerHTML=serie.map((par,i)=>'<button aria-label="'+meses[i]+', 2025: '+numero(par[0])+', 2026: '+numero(par[1])+'">'+par.map(v=>'<b style="--valor:'+v*100/maximo+'%;height:'+v*190/maximo+'px"><span>'+numero(v)+'</span></b>').join('')+'<em>'+meses[i]+'</em></button>').join('')
 Array.from(el('mensal').children).forEach((b,i)=>b.onclick=()=>destacar(mes===i?-1:i))
 destacar(mes>=serie.length?-1:mes)
}
opcoes.forEach((nome,i)=>{
 const b=document.createElement('button')
 b.textContent=nome
 b.onclick=()=>{modo=i;desenhar()}
 el('opcoes').append(b)
})
el('janela').onchange=desenhar
el('ano').onchange=el('busca').oninput=listar
desenhar()
function barras(id,lista){
 const max=Math.max(...Object.values(lista))
 el(id).innerHTML=Object.entries(lista).map(([ano,v])=>'<div class="ano"><span>'+ano+'</span><div><i style="width:'+100*v/max+'%"></i></div><b>'+fmt(v)+'</b></div>').join('')
}
el('tipo').innerHTML=tipos.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('')
function atualizar(){
 const i=Number(el('tipo').value)
 const totais=Object.fromEntries(Object.entries(dados.cert).map(([ano,serie])=>[ano,serie.reduce((s,m)=>s+m[i],0)]))
 barras('historico',totais)
 el('mudanca').textContent=tipos[i]+' · '+variacao(totais[2025],totais[2026])+' nas notificações de janeiro a novembro de 2026 em relação a 2025.'
}
el('tipo').onchange=atualizar
atualizar()
barras('conflitos',dados.conflitos)
for(const [id,i] of [['ia',2],['geo',3]])el(id).innerHTML=dados.noticias.filter(n=>n.termos[0]&&n.termos[i]).map(link).join('')
el('anuais').innerHTML='Arquivos mensais do CERT.br · '+Object.keys(dados.cert).map(a=>'<a href="https://stats.cert.br/data/incidentes/'+a+'/tipos-incidente-mensal.txt">'+a+'</a>').join(' · ')
dados.filtros.forEach((r,i)=>{
 const p=document.createElement('p')
 p.textContent=['Endereço','Título','Ataque no título'][i]+' — '+r
 el('regras').append(p)
})
function baixar(nome,conteudo,tipo){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([conteudo],{type:tipo}))
 a.download=nome
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function exportar(lista){
 const linhas=lista.map(r=>[r.data,r.url,...r.termos].join(';'))
 baixar('imprensa.csv','\ufeffdata;url;tema;ataque;ia;geopolitica\r\n'+linhas.join('\r\n'),'text/csv;charset=utf-8')
}
el('baixar').onclick=()=>exportar(filtrar())
el('auditar').onclick=()=>exportar(dados.noticias)
el('dados').onclick=()=>baixar('series.json',JSON.stringify({...dados,colunasCert:tipos,recortes:dados.recortes.map(r=>r.slice(0,-1))},null,2),'application/json')
if(location.protocol==='file:')el('anexo').hidden=true

const saneado=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const externo=(chave,nome)=>'<a href="'+saneado(dados.links[chave])+'">'+saneado(nome)+' ↗</a>'
const semAcento=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const completar=(id,itens)=>[...new Set(itens)].forEach(t=>el(id).add(new Option(t,t)))
completar('setor',dados.casos.map(c=>c.setor))
completar('efeito',dados.casos.map(c=>c.status))
function abrirFicha(i,deslocar){
 const c=dados.casos[i]
 el('indice').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',Number(b.value)===i))
 el('ficha').innerHTML='<small>'+data(c.data)+' &nbsp; / &nbsp; '+c.setor+'</small><h3>'+c.nome+'</h3><b>'+c.marco+'</b><p>'+c.fato+'</p><p class="limites">'+c.limite+'</p><p class="links">'+c.fontes.map(([k,t])=>externo(k,t)).join(' &nbsp; ')+'</p><div class="botoes">'+c.fotos.map(k=>'<button value="'+k+'">Ver recorte · '+dados.recortes[k][1]+'</button>').join('')+'</div>'
 el('ficha').querySelectorAll('button').forEach(b=>b.onclick=()=>{mostrar(+b.value);el('edicao').scrollIntoView({block:'center'})})
 if(deslocar&&innerWidth<=850)el('ficha').scrollIntoView({block:'start'})
}
function listarCasos(inicio=false){
 const busca=semAcento(el('achar').value.trim())
 const selecao=dados.casos.map((c,i)=>({...c,i})).reverse().filter(c=>(!el('setor').value||el('setor').value===c.setor)&&(!el('efeito').value||el('efeito').value===c.status)&&semAcento([c.nome,c.fato,c.limite,c.marco].join(' ')).includes(busca))
 el('contagem').textContent=selecao.length+' / '+dados.casos.length
 el('indice').innerHTML=selecao.map(c=>'<button value="'+c.i+'"><time>'+data(c.data).slice(0,5)+'</time><span>'+c.nome+'<em>'+c.status+'</em></span></button>').join('')
 el('indice').scrollTop=0
 el('indice').querySelectorAll('button').forEach(b=>b.onclick=()=>abrirFicha(+b.value,true))
 if(!selecao.length)el('ficha').textContent='Nenhum caso encontrado. Limpe os filtros para voltar à lista.'
 else abrirFicha(inicio?18:selecao[0].i,false)
}
function redefinir(filtro=''){
 el('achar').value=''
 el('setor').value=filtro==='Finanças'?filtro:''
 el('efeito').value=filtro==='Finanças'?'':filtro
 listarCasos()
}
for(const id of ['achar','setor','efeito'])el(id).oninput=()=>listarCasos()
el('limpar').onclick=()=>redefinir()
document.querySelectorAll('[data-buscar]').forEach(b=>b.onclick=()=>{redefinir(b.dataset.buscar);el('achar').scrollIntoView({block:'start'})})
listarCasos(true)
if(innerWidth<=850)el('indice').scrollTop=el('indice').querySelector('[aria-pressed=true]').offsetTop-el('indice').firstElementChild.offsetTop
const veiculos=Object.entries(dados.arquivo.veiculos)
completar('origem',veiculos.map(([nome])=>nome))
for(const tema of ['ia','geo']){
 const itens=veiculos.flatMap(([nome,g])=>g.itens.filter(([,url])=>g.cruzamentos[url]?.includes(tema)).map(([dia,url])=>[dia,nome,url])).sort((a,b)=>a[0].localeCompare(b[0]))
 el(tema+'4').innerHTML=itens.map(([dia,nome,url])=>'<a href="'+saneado(url)+'">'+data(dia)+' · '+nome+' · '+saneado(url.split('/').filter(Boolean).at(-1).replaceAll('-',' '))+' ↗</a>').join('')
}
const periodos=[[11,11],[1,9],[1,11]]
let intervalo=0
function inclui(dia,j){
 const m=Number(dia.slice(5,7))
 return m>=periodos[j][0]&&m<=periodos[j][1]
}
function resumo(grupos,j){
 return anos.map(ano=>{
  const conta=dia=>dia.startsWith(String(ano))&&inclui(dia,j)
  const total=grupos.flatMap(([,g])=>Object.entries(g.meses)).reduce((s,[m,n])=>s+(conta(m)?n:0),0)
  return [grupos.flatMap(([,g])=>g.itens).filter(([dia])=>conta(dia)).length,total]
 })
}
function atualizarArquivo(){
 const itens=veiculos.filter(([nome])=>!el('origem').value||nome===el('origem').value).flatMap(([nome,g])=>g.itens.filter(([dia])=>inclui(dia,intervalo)).map(([dia,url,termo])=>[dia,nome,termo,url])).sort((a,b)=>b[0].localeCompare(a[0]))
 el('totalLinks').textContent=itens.length+' publicações nos dois anos'
 el('arquivo').innerHTML=itens.map(([dia,nome,t,url])=>'<a href="'+saneado(url)+'"><b>'+data(dia)+' · '+nome+' · '+saneado(t)+'</b> '+saneado(url.split('/').filter(Boolean).at(-1).replaceAll('-',' '))+' ↗</a>').join('')
 el('arquivo').scrollTop=0
 el('salvarTitulos').onclick=()=>baixar('titulos.csv','\ufeffdata;veiculo;termo;url\r\n'+itens.map(r=>r.map(x=>'"'+x.replaceAll('"','""')+'"').join(';')).join('\r\n'),'text/csv;charset=utf-8')
}
function compararTitulos(j){
 intervalo=j
 Array.from(el('periodos').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===j))
 const linha=(nome,[[a,ta],[b,tb]])=>'<div><b>'+nome+'</b><span>'+fmt(a)+' <em>/ '+fmt(ta)+'</em></span><span>'+fmt(b)+' <em>/ '+fmt(tb)+'</em></span><strong>'+variacao(a,b)+'</strong></div>'
 const geral=resumo(veiculos,j)
 el('comparar').innerHTML='<div><b>Veículo</b><b>2025</b><b>2026</b><b>Variação</b></div>'+veiculos.map(g=>linha(g[0],resumo([g],j))).join('')+linha('Total',geral)
 const [a,b]=geral.map(([x,n])=>1000*x/n)
 el('taxa').textContent='A cada mil títulos publicados, o filtro captou '+fmt(a,1)+' em 2025 e '+fmt(b,1)+' em 2026. A frequência variou '+variacao(a,b)+'.'
 atualizarArquivo()
}
el('expressao').textContent='Expressão usada no título, sem distinguir maiúsculas de minúsculas — '+dados.arquivo.filtro
el('origem').onchange=atualizarArquivo
Array.from(el('periodos').children).forEach((b,i)=>b.onclick=()=>compararTitulos(i))
compararTitulos(0)
el('mesmoperiodo').innerHTML=[['Comunicações à ANPD',321,423],['Notificações ao CERT.br',...anos.map(y=>dados.cert[y].slice(0,9).reduce((s,m)=>s+m[0],0))],['Títulos nos quatro veículos',...resumo(veiculos,1).map(x=>x[0])]].map(([t,a,b])=>'<div><h3>'+t+'</h3><strong>'+variacao(a,b)+'</strong><span>2025 · '+fmt(a)+' &nbsp; → &nbsp; 2026 · '+fmt(b)+'</span></div>').join('')
el('mapa').innerHTML=dados.jornais.map(([n,k,d])=>'<div>'+externo(k,n)+'<span>'+d+'</span></div>').join('')
el('abrirMapa').onclick=()=>{el('veiculos').open=true}
