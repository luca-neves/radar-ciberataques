"""Agrega títulos de quatro arquivos públicos. Não consulta incidentes por vítima."""
import concurrent.futures, html, json, re, random, time, sys
from pathlib import Path
import requests, truststore
from pydantic import BaseModel, Field
from datetime import datetime
raiz=Path(__file__).resolve().parents[1]
pasta=raiz/'local'/'imprensa'
sites={'TI Inside':'tiinside.com.br','CISO Advisor':'www.cisoadvisor.com.br','Convergência Digital':'convergenciadigital.com.br','Minuto da Segurança':'minutodaseguranca.blog.br'}
filtro=r'\b(?:ciberataques?|ataques? (?:cibernéticos?|hackers?|digitais|digital)|invasão hacker|ransomware|ddos|vazamentos? de dados|dados vazados|incidentes? (?:cibernéticos?|de segurança))\b'
class Registro(BaseModel):
    id:int
    date:datetime
    link:str=Field(pattern=r'^https?://')
    title:dict
def ler(dominio,ano,pagina):
    arquivo=pasta/f'{dominio}-{ano}-{pagina}.json'
    if arquivo.is_file():
        return json.loads(arquivo.read_bytes())
    url=f'https://{dominio}/wp-json/wp/v2/posts?after={ano-1}-12-31T23:59:59&before={ano}-12-01T00:00:00&per_page=100&_fields=id,date,link,title&page={pagina}'
    for tentativa in range(3):
        try:
            time.sleep(random.uniform(.25,.7)*2**tentativa)
            r=requests.get(url,timeout=28)
            r.raise_for_status()
            resp=dict(total=int(r.headers['X-WP-Total']),paginas=int(r.headers['X-WP-TotalPages']),url=url,dados=r.json())
            arquivo.write_text(json.dumps(resp,ensure_ascii=False),encoding='utf8')
            return resp
        except (ValueError,requests.RequestException,KeyError) as erro:
            print(dominio,pagina,erro,flush=True)
    raise RuntimeError(url)
def coletar(dominio):
    for ano in (2025,2026):
        primeira=ler(dominio,ano,1)
        print(dominio,ano,primeira['total'],flush=True)
        for i in range(2,primeira['paginas']+1):
            ler(dominio,ano,i)
def apurar():
    resultado={}
    for nome,dominio in sites.items():
        meses={}
        itens=[]
        cruzamentos={}
        vistos=set()
        for ano in (2025,2026):
            primeira=ler(dominio,ano,1)
            registros=[]
            for i in range(1,primeira['paginas']+1):
                lote=ler(dominio,ano,i)
                if lote['total']!=primeira['total']:raise ValueError((dominio,i))
                registros.extend(lote['dados'])
            if len(registros)!=primeira['total'] or len(set(x['id'] for x in registros))!=len(registros):
                raise ValueError((dominio,ano,'páginas ou IDs inconsistentes'))
            for bruto in registros:
                x=Registro.model_validate(bruto)
                if x.date.year!=ano or x.date.month>11:raise ValueError(x.date)
                if x.link in vistos:raise ValueError(x.link)
                vistos.add(x.link)
                chave=x.date.strftime('%Y-%m')
                meses[chave]=meses.get(chave,0)+1
                titulo=html.unescape(re.sub('<[^>]+>','',x.title['rendered'])).strip()
                if not titulo:raise ValueError(x.link)
                termo=re.search(filtro,titulo,re.I)
                if termo:
                    itens.append([x.date.date().isoformat(),x.link,termo[0]])
                    temas=[chave for chave,padrao in [('ia',r'\b(?:IA|inteligência artificial)\b'),('geo',r'\b(?:Irã|Israel|Ucrânia|guerra)\b')] if re.search(padrao,titulo,re.I)]
                    if temas:cruzamentos[x.link]=temas
        if len(meses)!=22:raise ValueError((nome,meses))
        resultado[nome]=dict(dominio=dominio,meses=meses,itens=itens,cruzamentos=cruzamentos)
        print(nome,len(vistos),len(itens))
    return dict(filtro=filtro,veiculos=resultado)
if __name__=='__main__':
    pasta.mkdir(parents=True,exist_ok=True)
    truststore.inject_into_ssl()
    with concurrent.futures.ThreadPoolExecutor(4) as ex:
        list(ex.map(coletar,sites.values()))
    corte=apurar()
    (pasta.parent/'imprensa-nova.json').write_text(json.dumps(corte,ensure_ascii=False,indent=2),encoding='utf8')
