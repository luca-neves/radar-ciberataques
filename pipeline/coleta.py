from pathlib import Path
import concurrent.futures, requests, truststore, random, time
truststore.inject_into_ssl()
destino=Path(__file__).resolve().parents[1]/'local'/'bruto'
destino.mkdir(exist_ok=True,parents=True)
urls={'conflitos.zip':'https://ucdp.uu.se/downloads/ucdpprio/ucdp-prio-acd-261-csv.zip'}
for ano in range(2019,2027):
    urls[f'{ano}.txt']=f'https://stats.cert.br/data/incidentes/{ano}/tipos-incidente-mensal.txt'
for mes in range(1,12):
    for ano in [2025,2026]:
        urls[f'{ano}-{mes:02}.xml']=f'https://www.metropoles.com/sitemap-news/{ano}/news-{ano}-{mes:02}.xml'
def coletar(item):
    nome,url=item
    arquivo=destino/nome
    if arquivo.exists():return
    for i in range(3):
        time.sleep(random.uniform(.4,.95)*2**i)
        try:
            r=requests.get(url,timeout=32)
            r.raise_for_status()
            if len(r.content)<500: raise ValueError(r.text[:70])
            arquivo.write_bytes(r.content)
            print(nome,len(r.content),r.content.count(b'<url>'),flush=True)
            return
        except Exception as erro:print(nome,str(erro)[:130],flush=True)
    raise ValueError(nome)
with concurrent.futures.ThreadPoolExecutor(3) as ex:list(ex.map(coletar,urls.items()))
