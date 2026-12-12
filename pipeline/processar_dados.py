"""Reproduz o corte versionado. --coletar grava uma nova amostra local datada."""
import csv
import io
import json
import os
import random
import sys
import time
from collections import Counter
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Literal

import duckdb
from pydantic import BaseModel, Field, ValidationError

RAIZ = Path(__file__).resolve().parents[1]
DADOS = RAIZ / 'app/public/dados'
FONTE = RAIZ / 'dados/corte.json'
CERT = 'https://stats.cert.br/data/incidentes/2026/'
LINKS = {
    'CISA JSON': 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
    'CISA CSV': 'https://www.cisa.gov/sites/default/files/csv/known_exploited_vulnerabilities.csv',
    'NVD': 'https://services.nvd.nist.gov/rest/json/cves/2.0?hasKev',
    'FIRST': 'https://api.first.org/data/v1/epss',
    'CERT mensal': CERT+'tipos-incidente-mensal.txt',
    'CERT tipos': CERT+'tipos-incidente.txt',
    'CERT total': CERT+'incidentes-mensal.txt',
    'CERT origem': CERT+'top-cc.txt',
}
FUSO = timezone(timedelta(hours=-3))


class Registro(BaseModel):
    id: str = Field(pattern=r'^CVE-\d{4}-\d{4,}$')
    fornecedor: str = Field(min_length=1)
    produto: str = Field(min_length=1)
    entrada: date
    uso: Literal['Known', 'Unknown']
    publicado: date | None
    epss: float | None = Field(ge=0, le=1)


class Mes(BaseModel):
    numero: int = Field(ge=1, le=12)
    total: int = Field(ge=0)
    tipos: dict[str, int] = Field(min_length=6)


def salvar(arquivo, valor):
    arquivo.parent.mkdir(exist_ok=True, parents=True)
    arquivo.write_text(json.dumps(valor, ensure_ascii=False, separators=(',', ':')), 'utf8')


def exigir(condicao, mensagem):
    if not condicao:
        raise ValueError(mensagem)


def coletar():
    import truststore
    truststore.inject_into_ssl()
    import requests
    agora = datetime.now(FUSO)
    pasta = RAIZ / 'local' / agora.strftime('%Y%m%d-%H%M%S')
    pasta.mkdir(parents=True)
    coletas = {}
    def baixar(nome, lote='', parametros=None):
        for tentativa in range(3):
            resposta = requests.get(LINKS[nome], params=parametros, timeout=120)
            if resposta.status_code not in (429, 502, 503, 504) or tentativa == 2:
                break
            time.sleep(60 * 2**tentativa if resposta.status_code == 429 else 4)
        resposta.raise_for_status()
        (pasta / (nome+lote)).write_bytes(resposta.content)
        coletas[nome] = datetime.now(FUSO).isoformat(timespec='seconds')
        if not lote:
            print(nome, resposta.status_code, len(resposta.content))
        return resposta.content.decode('utf-8-sig')

    catalogo = json.loads(baixar('CISA JSON'))
    campos = ['cveID','vendorProject','product','dateAdded','knownRansomwareCampaignUse']
    def recortar(linhas):
        return [[x[c] for c in campos] for x in linhas]
    base = recortar(catalogo['vulnerabilities'])
    outra = recortar(csv.DictReader(io.StringIO(baixar('CISA CSV'))))
    exigir(sorted(base) == sorted(outra), 'CSV e JSON do KEV divergentes')
    nvd = json.loads(baixar('NVD'))
    datas = {x['cve']['id']: x['cve']['published'][:10] for x in nvd['vulnerabilities']}
    exigir(len(datas) == nvd['totalResults'], 'NVD incompleto')
    br = {k: baixar(k) for k in LINKS if k.startswith('CERT')}
    notas, dias = {}, set()
    for inicio in range(0, len(base), 55):
        ids = [x[0] for x in base[inicio:inicio+55]]
        lote = json.loads(baixar('FIRST',str(inicio),{'cve':','.join(ids),'limit':100}))
        exigir(len(lote['data']) == lote['total'], 'EPSS incompleto')
        for x in lote['data']:
            exigir(x['cve'] in ids and x['cve'] not in notas, 'Resposta EPSS inconsistente')
            dias.add(x['date'])
            notas[x['cve']] = float(x['epss'])
        time.sleep(random.uniform(.55, .9))
    exigir(len(dias) == 1, f'Datas EPSS divergentes {dias}')
    corte = dict(versao=catalogo['catalogVersion'], total=catalogo['count'], csv=len(outra),
                 anos=dict(Counter(x[3][:4] for x in outra)), nvd=len(datas), epss=len(notas),
                 diaEpss=dias.pop(), coletas=coletas, br=br, corte=datetime.now(FUSO).date().isoformat(),
                 registros=[x+[datas.get(x[0]),notas.get(x[0])] for x in base])
    salvar(pasta/'corte.json', corte)
    return corte


def brasil(br):
    def linhas(nome):
        return [x.split() for x in br['CERT '+nome].splitlines() if x and x[0].isdigit()]
    tipos = [x for x in br['CERT mensal'].splitlines()[1].split()[3:] if x != '%']
    meses = []
    for linha in linhas('mensal'):
        valores = dict(zip(tipos, map(int,linha[2::2]), strict=True))
        mes = Mes(numero=linha[0], total=linha[1], tipos=valores)
        exigir(min(valores.values()) >= 0 and sum(valores.values()) == mes.total, 'Total por tipo no mês')
        meses.append(mes.model_dump())
    totais = {x[2]:int(x[0]) for x in linhas('tipos')}
    exigir([(m['numero'],m['total']) for m in meses] == [(int(x[0]),int(x[1])) for x in linhas('total')], 'CERT mensal diverge')
    exigir([m['numero'] for m in meses] == list(range(1,len(meses)+1)), 'Lacuna nos meses')
    exigir({t:sum(m['tipos'][t] for m in meses) for t in tipos} == totais, 'CERT tipos diverge')
    total = sum(totais.values())
    origem = next(x for x in linhas('origem') if x[2]=='BR')
    exigir(round(int(origem[0])*100/total,2) == float(origem[1]), 'CERT origem diverge')
    return dict(meses=meses,totais=totais,total=total,origem=int(origem[0]))


def processar(c, destino=DADOS):
    aceitos, erros = [], []
    for i, linha in enumerate(c['registros']):
        try:
            r = Registro.model_validate(dict(zip(Registro.model_fields, linha, strict=True)))
            exigir(r.entrada.isoformat() <= c['corte'], 'Entrada após o corte')
            intervalo = (r.entrada-r.publicado).days if r.publicado else None
            aceitos.append([r.id,r.fornecedor,r.produto,r.entrada.isoformat(),r.uso=='Known',
                            str(r.publicado) if r.publicado else None,r.epss,intervalo])
        except (ValidationError,ValueError) as erro:
            erros.append({'linha':i+1,'erro':str(erro)})
    salvar(destino/'rejeitados.json', erros)
    exigir(not erros, f'{len(erros)} rejeitados')
    with duckdb.connect() as banco:
        banco.execute('create table kev(id varchar primary key, entrada date, resgate boolean, publicado date, epss double)')
        banco.executemany('insert into kev values (?,?,?,?,?)',[(x[0],*x[3:7]) for x in aceitos])
        total,nvd,epss=banco.execute('select count(*),count(publicado),count(epss) from kev').fetchone()
        anos = banco.execute('select year(entrada),count(*),sum(resgate::int) from kev group by 1 order by 1').fetchall()
    exigir(total == c['total'] == c['csv'], f"KEV processado {total}, JSON {c['total']}, CSV {c['csv']}")
    exigir({str(a):n for a,n,_ in anos} == c['anos'], 'Totais anuais divergem do CSV')
    exigir(epss==c['epss'] and nvd<=c['nvd'], 'Cobertura divergente')
    br = brasil(c['br'])
    resumo = {k:c[k] for k in ['versao','corte','total','coletas','diaEpss','csv']}
    mesmo_dia = str(anos[-1][0]-1)+c['corte'][4:]
    comparavel = sum(x[3][:4]==mesmo_dia[:4] and x[3]<=mesmo_dia for x in aceitos)
    resumo.update(anos=anos,epss=epss,nvd=nvd,br=br,links=LINKS,rejeitados=len(erros),comparavel=comparavel)
    for ano,n,uso in anos:
        lista = sorted([x for x in aceitos if x[3].startswith(str(ano))],key=lambda x:x[3],reverse=True)
        exigir(len(lista)==n and sum(x[4] for x in lista)==uso,'Detalhe divergente')
        salvar(destino/f'{ano}.json',lista)
    salvar(destino/'resumo.json',resumo)
    print({k:v for k,v in resumo.items() if k not in ('br','links','coletas')},br['total'])
    print('Última entrada',aceitos[0])
    return resumo


if __name__ == '__main__':
    try:
        if '--coletar' in sys.argv:
            corte = coletar()
            processar(corte)
            if not FONTE.exists():
                salvar(FONTE,corte)
            else:
                print('Amostra nova em local/. O corte versionado foi preservado.')
        else:
            processar(json.loads(FONTE.read_text('utf8')))
    except Exception as erro:
        log = Path.home()/'.claude/logs/radar-ciberataques.log'
        log.parent.mkdir(exist_ok=True,parents=True)
        with log.open('a',encoding='utf8') as arq:
            print(datetime.now(FUSO),erro,file=arq)
        raise
