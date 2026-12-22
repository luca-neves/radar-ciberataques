import csv
import json
import statistics
import sys
from collections import Counter
from datetime import date
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

raiz = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(raiz/'pipeline'))
from processar_dados import processar

dist = raiz/'app/dist'
local = raiz/'local'
local.mkdir(exist_ok=True)
publico = '--publico' in sys.argv
url = 'https://luca-neves.github.io/radar-ciberataques/' if publico else 'https://radar.test/'
corte = json.loads((raiz/'dados/corte.json').read_bytes())
registros = corte['registros']
ano = [x for x in registros if x[3].startswith('2026')]
intervalos = [(date.fromisoformat(x[3])-date.fromisoformat(x[5])).days for x in ano if x[5]]
print(len(ano),Counter(x[1] for x in ano).most_common(7), statistics.median(intervalos),
      'mesmo corte 2025',sum('2025-01-01'<=x[3]<='2025-12-11' for x in registros))
assert sum(x[4]=='Known' for x in ano)==30
assert len(ano)==342 and len(set(x[0] for x in registros))==1826
assert round(100*(224/154-1),1)==45.5 and round(47067700/1014148,1)==46.4
for bruto in local.glob('*/CISA CSV'):
    if json.loads((bruto.parent/'CISA JSON').read_bytes())['catalogVersion']!=corte['versao']:
        continue
    with bruto.open(encoding='utf-8-sig',newline='') as f:
        csv_kev = {x['cveID']:x for x in csv.DictReader(f)}
    assert {x[0]:x[3] for x in registros}=={k:v['dateAdded'] for k,v in csv_kev.items()}
    print('CSV original conferido')
with TemporaryDirectory() as pasta:
    alvo = Path(pasta)
    for adulterado in [dict(corte,total=corte['total']+1),dict(corte,registros=[['INVÁLIDO',*registros[0][1:]],*registros[1:]])]:
        try:
            processar(adulterado,alvo)
        except ValueError as e:
            print('Sabotagem detectada',e)
        else:
            raise AssertionError('Sabotagem passou')
    assert len(json.loads((alvo/'rejeitados.json').read_bytes()))==1
    processar(corte,alvo)
    for arq in alvo.glob('*.json'):
        assert arq.read_bytes()==(dist/'dados'/arq.name).read_bytes(), arq.name

def servir(rota):
    nome = rota.request.url.removeprefix(url) or 'index.html'
    caminho = dist/nome
    if caminho.is_file() and caminho.resolve().is_relative_to(dist):
        rota.fulfill(path=caminho)
    else:
        rota.abort()

def validar(p):
    p.evaluate('document.fonts.ready')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    vazados=p.evaluate("""[...document.querySelectorAll('main *,header *,dialog[open] *')].filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+2 && !e.closest('.hastes') && !e.matches('input,select,svg')).map(e=>[e.className,e.innerText?.slice(0,22)])""")
    assert not vazados,vazados
    assert '-0,0' not in p.locator('body').inner_text()

with sync_playwright() as pw:
    navegador=pw.chromium.launch(channel='chrome')
    for largura,altura in [(1440,900),(390,844),(1920,1080),(1280,960)]:
        p=navegador.new_page(viewport=dict(width=largura,height=altura),device_scale_factor=1.25 if largura==1280 else 1)
        p.set_default_timeout(8500)
        erros=[]
        p.on('pageerror',lambda e: erros.append(str(e)))
        if not publico:
            p.route('**/*',servir)
        resposta=p.goto(url+"catalogo.html",wait_until='networkidle',timeout=30000)
        print(url,resposta.status,largura)
        assert resposta.status==200
        def clicar(texto):
            p.get_by_role('button',name=texto,exact=True).first.click()
        def foto(nome):
            validar(p)
            p.screenshot(path=local/f'{nome}-{largura}.png',full_page=largura==390)
        expect(p.locator('.total strong')).to_have_text('342')
        expect(p.locator('.destaque')).to_contain_text('Vite')
        assert sum(map(int,p.locator('.hastes strong').all_text_contents()))==342
        # Um ponto por falha com data de publicação, e a frase refeita a partir do corte
        meio=statistics.median(intervalos)
        assert p.locator('.pontos circle').count()==len(intervalos)
        expect(p.locator('#frase')).to_have_text(f'Metade das {len(intervalos)} falhas entrou no catálogo em até {meio:g} dias da publicação')
        foto('01-panorama')
        # Fornecedor e mês filtram barras, pontos e contagem sem sair da tela
        p.locator('.ranking button').first.click()
        quem,quantos=Counter(x[1] for x in ano).most_common(1)[0]
        assert p.locator('.pontos circle.dentro').count()==sum(x[1]==quem and bool(x[5]) for x in ano)
        assert sum(map(int,p.locator('.hastes strong').all_text_contents()))==quantos
        p.locator('.barras button').nth(8).click()
        do_mes=sum(x[1]==quem and x[3][5:7]=='09' for x in ano)
        expect(p.locator('#ir-catalogo')).to_have_text(f'Ver {do_mes} no catálogo')
        validar(p)
        p.locator('#ir-catalogo').click()
        expect(p.locator('.catalogo h2').first).to_have_text(f'{do_mes} resultados')
        clicar('Início')
        p.locator('.destaque button').last.click()
        expect(p.locator('dialog')).to_contain_text('11 dias')
        validar(p)
        p.keyboard.press('Escape')
        p.locator('.destaque button').first.click()
        expect(p.locator('.catalogo h2').first).to_have_text('30 resultados')
        foto('02-catalogo')
        clicar('Próxima')
        clicar('Limpar filtros')
        p.locator('input').fill('zzzzz')
        expect(p.locator('.catalogo')).to_contain_text('Nenhuma falha')
        p.locator('input').fill('CVE-2026-140097')
        expect(p.locator('button.registro')).to_have_count(1)
        clicar('Início')
        p.locator('.botoes button').nth(1).click()
        expect(p.locator('.total strong')).to_have_text('555')
        p.locator('.barras button').first.click()
        p.locator('#ir-catalogo').click()
        expect(p.locator('select')).to_have_value('0')
        clicar('Início')
        expect(p.locator('.total strong')).to_have_text('342')
        assert p.evaluate('scrollY')==0
        clicar('Produtos')
        p.locator('.ranking button').first.click()
        p.locator('#ir-catalogo').click()
        expect(p.locator('button.registro').first).to_be_visible()
        clicar('Brasil')
        expect(p.locator('.brasil strong')).to_have_text('549.162')
        assert p.locator('.tipos .mini i').count()==66
        expect(p.locator('.tipos')).to_contain_text('120.647 no período, pico em jul com 26.384')
        foto('03-brasil')
        p.locator('.ranking button').nth(1).click()
        expect(p.locator('.colunas h2').first).to_contain_text('120.647')
        p.locator('.barras button').first.click()
        expect(p.locator('.ranking')).to_contain_text('59')
        validar(p)
        clicar('Imprensa')
        expect(p.locator('.materias a')).to_have_count(4)
        foto('04-imprensa')
        clicar('Auditoria')
        expect(p.locator('dialog')).to_contain_text('1.826')
        foto('05-auditoria')
        clicar('Fechar')
        assert not erros,erros
        p.close()
    if not publico:
        p=navegador.new_page()
        p.route('**/*',servir)
        p.route('**/2026.json',lambda r:r.abort())
        p.goto(url+"catalogo.html")
        expect(p.get_by_role('alert')).to_be_visible()
        p.unroute('**/2026.json')
        p.get_by_text('Tentar novamente').click()
        expect(p.locator('.total strong')).to_have_text('342')
    navegador.close()
print('OK · dados, sabotagem e interações')
from testar_edicao import verificar
verificar(dist, local, url if publico else None)
