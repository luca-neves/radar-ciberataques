"""Gera um corte novo para revisão sem sobrescrever o corte editorial."""
from pathlib import Path
import csv, re, zipfile, io, json, hashlib
from xml.etree import ElementTree as ET
from datetime import datetime
from validar_noticias import padrao

base=Path(__file__).resolve().parents[1]
bruto=base/'local'/'bruto'
titulo=r'\b(?:ciber\w+|hacker[s]?|ransomware|ddos|ataques? digitais?|ataque digital|vazamentos? de dados|dados vazados|insegurança digital|segurança cibernética)\b'
direto=r'\b(?:ciberataques?|ataques? (?:cibernéticos?|hackers?|digital|digitais)|invasão hacker|ransomware|ddos)\b'

def apurar():
    noticias=[]
    meses=[]
    vistos=set()
    for p in sorted(bruto.glob('*.xml')):
        urls=[n.text for n in ET.parse(p).iterfind('.//{*}loc')]
        assert len(set(urls))==len(urls) and not vistos.intersection(urls)
        vistos.update(urls)
        meses.append([p.stem,len(urls),hashlib.sha256(p.read_bytes()).hexdigest()])
        for url in urls:
            if not re.search(padrao,url.rsplit('/',1)[1]):
                continue
            chave=hashlib.sha256(url.encode()).hexdigest()
            r=json.loads((bruto/'metadados'/(chave+'.json')).read_bytes())
            assert r['canonica']==r['url']==url and r['data'][:7]==p.stem
            texto=r['titulo']
            termos=[re.search(x,texto,re.I) for x in (titulo,direto,r'\bIA\b|inteligência artificial',r'\b(?:Irã|Israel|Ucrânia|guerra)\b')]
            noticias.append(dict(data=datetime.fromisoformat(r['data']).date().isoformat(),url=url,
                termos=[t[0] if t else '' for t in termos]))
    cert={}
    for p in sorted(bruto.glob('*.txt')):
        linhas=[l.split() for l in p.read_text('utf8').splitlines() if not l.startswith('#')]
        assert [int(l[0]) for l in linhas[:-1]]==list(range(1,len(linhas)))
        # Em 2022 o rodapé anual excede os meses em 77 na coluna Outros.
        saldo=[int(linhas[-1][i])-sum(int(l[i]) for l in linhas[:-1]) for i in [1,2,4,6,8,10,12]]
        assert saldo==([77,0,0,0,77,0,0] if p.stem=='2022' else [0]*7), (p,saldo)
        cert[p.stem]=[[int(l[i]) for i in [1,2,4,6,8,10,12]] for l in linhas[:11]]
    with zipfile.ZipFile(bruto/'conflitos.zip') as z:
        linhas=list(csv.DictReader(io.TextIOWrapper(z.open('UcdpPrioConflict_v26_1.csv'),encoding='latin1')))
    conflitos={a:len({l['conflict_id'] for l in linhas if l['year']==str(a)}) for a in range(2019,2026)}
    return dict(cert=cert,conflitos=conflitos,meses=meses,noticias=sorted(noticias,key=lambda r:r['data']),filtros=[padrao,titulo,direto])

if __name__=='__main__':
    (base/'local'/'apuracao-nova.json').write_text(json.dumps(apurar(),ensure_ascii=False,indent=2),encoding='utf8')
