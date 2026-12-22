import concurrent.futures, requests, truststore, random, time, json,re, hashlib
from bs4 import BeautifulSoup
from pathlib import Path
truststore.inject_into_ssl()
raiz=Path(__file__).resolve().parents[1]/'local'/'bruto'
pasta=raiz/'metadados'
pasta.mkdir(exist_ok=True,parents=True)
def validar(url):
    destino=pasta/(hashlib.sha256(url.encode()).hexdigest()+'.json')
    if destino.exists():return
    for i in range(3):
        time.sleep(random.uniform(.35,1)*2**i)
        try:
            r=requests.get(url,timeout=15)
            r.raise_for_status()
            s=BeautifulSoup(r.content,'html.parser')
            linha=dict(url=url,titulo=s.select_one('h1').get_text(' ',strip=True),data=s.select_one('meta[property="article:published_time"]')['content'],canonica=s.select_one('link[rel="canonical"]')['href'])
            destino.write_text(json.dumps(linha,ensure_ascii=False),encoding='utf8')
            return
        except Exception as e:
            if i==2: print(str(e)[:95],url,flush=True)
padrao=r'(?:^|-)(?:ciberataques?|ciberseguranca|cibercrimes?|ataques?-(?:ciberneticos?|hackers?|digitais|digital|virtual|virtuais)|ransomware|ddos|invasao-hacker|vazamentos?-de-dados|dados-vazados|seguranca-cibernetica|guerra-cibernetica|inseguranca-digital)(?:-|$)'
if __name__=='__main__':
    urls=[u for p in sorted(raiz.glob('*.xml')) for u in re.findall('<loc>(.*?)</loc>',p.read_text('utf8')) if re.search(padrao,u.rsplit('/',1)[1])]
    with concurrent.futures.ThreadPoolExecutor(3) as ex:list(ex.map(validar,urls))
    print(len(urls),len(list(pasta.glob('*.json'))))
