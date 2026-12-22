"""Compõe a reportagem autônoma e valida o corte antes de substituir a capa."""
from pathlib import Path
from datetime import date
import base64, json, re
from pydantic import BaseModel, Field
import duckdb

raiz=Path(__file__).resolve().parents[1]
pasta=raiz/'app'/'edicao'
class Materia(BaseModel):
    data:date
    url:str=Field(pattern=r'^https://www\.metropoles\.com/')
    termos:tuple[str,str,str,str]

def conferir(d):
    if list(d['cert'])!=[str(y) for y in range(2019,2027)] or len(d['meses'])!=22:
        raise ValueError('Série incompleta')
    for ano,meses in d['cert'].items():
        if len(meses)!=11 or any(len(m)!=7 or min(m)<0 or sum(m[1:])!=m[0] for m in meses):
            raise ValueError('Divergência mensal CERT.br '+ano)
    if [sum(m[0] for m in meses) for meses in d['cert'].values()]!=[738470,491785,430921,430172,581038,477788,432851,549162]:
        raise ValueError('Corte histórico divergente')
    if list(d['conflitos'].values())!=[57,57,54,56,59,59,65]:
        raise ValueError('Conflitos UCDP 26.1 divergentes')
    indices={m:n for m,n,h in d['meses']}
    esperado=[f'{y}-{m:02}' for m in [*range(1,12)] for y in [2025,2026]]
    if sorted(indices)!=sorted(esperado) or [sum(n for m,n in indices.items() if m.startswith(y)) for y in ['2025','2026']]!=[117167,129103]:
        raise ValueError('Índices mensais divergentes')
    itens=[Materia.model_validate(r) for r in d['noticias']]
    if len(itens)!=180 or len(set(x.url for x in itens))!=180 or any(x.data.strftime('%Y-%m') not in indices for x in itens):
        raise ValueError('Amostra ou datas inválidas')
    with duckdb.connect() as banco:
        banco.execute('create table noticias(dia date, tema boolean, ataque boolean, ia boolean, conflito boolean)')
        banco.executemany('insert into noticias values (?,?,?,?,?)',[(x.data,*map(bool,x.termos)) for x in itens])
        totais=banco.sql('select year(dia),sum(tema),sum(ataque),sum(ia),sum(conflito) from noticias group by 1 order by 1').fetchall()
        if totais!=[(2025,85,72,0,1),(2026,89,56,2,2)]:raise ValueError('Classificação divergente')
        print('Imprensa',totais)

def codificar(p):
    return base64.b64encode(p.read_bytes()).decode()

def validar_imprensa(amostra,casos,fontes):
    totais=[0,0,0,0]
    for nome,grupo in amostra['veiculos'].items():
        meses=grupo['meses']
        if sorted(meses)!=[f'{a}-{m:02}' for a in (2025,2026) for m in range(1,12)] or min(meses.values())<=0:
            raise ValueError('Lacuna mensal em '+nome)
        vistos=set()
        if not set(grupo['cruzamentos']).issubset(x[1] for x in grupo['itens']):raise ValueError('Cruzamento sem origem')
        for dia,url,termo in grupo['itens']:
            if url in vistos or not url.startswith('https://') or dia[:7] not in meses or not re.fullmatch(amostra['filtro'],termo,re.I):
                raise ValueError('Publicação inválida em '+nome)
            vistos.add(url)
            totais[date.fromisoformat(dia).year-2025]+=1
        for m,n in meses.items():totais[int(m[:4])-2025+2]+=n
    for tema,alvos in [('ia',[30,35]),('geo',[3,5])]:
        apurado=[sum(tema in g['cruzamentos'].get(u,[]) for g in amostra['veiculos'].values() for dia,u,t in g['itens'] if dia.startswith(ano)) for ano in ['2025','2026']]
        if apurado!=alvos:raise ValueError('Cruzamento divergente '+tema)
    if totais!=[397,353,10729,10847]:raise ValueError('Totais de imprensa divergentes')
    if len(casos['casos'])!=23 or len(casos['jornais'])!=20:raise ValueError('Dossiê incompleto')
    for c in casos['casos']:
        if not c['fontes'] or any(k not in fontes['links'] for k,_ in c['fontes']) or date.fromisoformat(c['data'])>date(2026,12,12):
            raise ValueError('Fonte ou data inválida '+c['nome'])
    print('Imprensa especializada',totais)

def montar(destino):
    d=json.loads((raiz/'dados/apuracao.json').read_bytes())
    conferir(d)
    fontes=json.loads((raiz/'dados/fontes.json').read_bytes())
    if [round((b/a-1)*100,1) for a,b in fontes['ddos'].values()]!=[13.4,-11.5]:
        raise ValueError('Comparação NETSCOUT divergente')
    casos=json.loads((raiz/'dados/casos.json').read_bytes())
    amostra=json.loads((raiz/'dados/imprensa.json').read_bytes())
    validar_imprensa(amostra,casos,fontes)
    fontes.update(casos)
    fontes['arquivo']=amostra
    modelo=(pasta/'index.html').read_text('utf8')
    modelo=re.sub(r'href="@([a-zA-Z0-9]+)"',lambda m:'href="'+fontes['links'][m[1]]+'"',modelo)
    for r in fontes['recortes']:
        r.append('data:image/jpeg;base64,'+codificar(pasta/'recortes'/f'{r[0]}.jpg'))
    fonte=raiz/'app/node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2'
    if not fonte.exists():fonte=raiz/'local/archivo-latin-wght-normal.woff2'
    conteudo=modelo.replace('/*estilo*/',(pasta/'edicao.css').read_text('utf8')).replace('@fonte',codificar(fonte))
    conteudo=conteudo.replace('/*motor*/',(pasta/'edicao.js').read_text('utf8')).replace('/*dados*/',json.dumps({**d,**fontes},ensure_ascii=False).replace('</','<\\/'))
    destino.write_text(conteudo,encoding='utf8')
    print('Edição gerada',destino)
if __name__=='__main__':
    montar(raiz/'local'/'edicao.html')
