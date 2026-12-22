import json, copy, sys, csv
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
raiz=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(raiz/'pipeline'))
from edicao import conferir, validar_imprensa

def verificar(dist,local,url=None):
    d=json.loads((raiz/'dados/apuracao.json').read_bytes())
    conferir(d)
    for campo in ['noticias','cert','conflitos']:
        ruim=copy.deepcopy(d)
        if campo=='noticias':ruim[campo][0]['termos'][0]=''
        if campo=='cert':ruim[campo]['2026'][0][0]+=1
        if campo=='conflitos':ruim[campo]['2024']=60
        try:conferir(ruim)
        except ValueError as erro:print('Alteração detectada',erro)
        else:raise AssertionError(campo)
    casos,amostra,fontes=[json.loads((raiz/f'dados/{k}.json').read_bytes()) for k in ('casos','imprensa','fontes')]
    validar_imprensa(amostra,casos,fontes)
    ruim=copy.deepcopy(amostra)
    ruim['veiculos']['TI Inside']['itens'].pop()
    try:validar_imprensa(ruim,casos,fontes)
    except ValueError as e:print('Remoção detectada',e)
    else:raise AssertionError('Amostra adulterada')
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome')
        for w,h in [(390,844),(1280,960),(1440,900),(1920,1080)]:
            a=b.new_page(viewport=dict(width=w,height=h),device_scale_factor=1.25 if w==1280 else 1)
            a.set_default_timeout(5500)
            erros=[]
            a.on('pageerror',lambda erro:erros.append(str(erro)))
            a.goto(url or (dist/'index.html').resolve().as_uri())
            a.evaluate('document.fonts.ready')
            def medir():
                assert a.evaluate('document.documentElement.scrollWidth <= innerWidth')
                falhas=a.evaluate("""[...document.querySelectorAll('h1,h2,p,button,.ano,.linha,section,nav,select,figcaption')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.innerText.slice(0,60))""")
                assert not falhas,(w,falhas)
                assert not erros,erros
            expect(a.locator('#ddos')).to_contain_text('−11,5%')
            expect(a.locator('#ddos')).to_contain_text('+13,4%')
            medir()
            a.screenshot(path=local/f'edicao-{w}.png')
            for k in range(23):
                expect(a.locator('#edicao')).to_contain_text(f'{k+1} / 23')
                assert a.evaluate("[...document.images].every(im=>im.naturalWidth===840)")
                medir()
                a.locator('#avancar').click()
            expect(a.locator('#edicao')).to_contain_text('1 / 23')
            expect(a.locator('#placar')).to_contain_text('+107,4%')
            expect(a.locator('#mapa a')).to_have_count(20)
            expect(a.locator('#indice button')).to_have_count(23)
            for chave,alvo in [('SESI','FIEPE'),('digitro','Dígitro'),('Itaguai','ICN'),('ISAC','2025'),('Santos','90%'),('Einstein','09/12'),('ifood','14/11'),('php','SEI'),('Hotmart','12/10'),('Caixa Econômica','Pix')]:
                a.locator('#achar').fill(chave)
                expect(a.locator('#ficha')).to_contain_text(alvo)
                medir()
            a.locator('#achar').fill('zzzyyy')
            expect(a.locator('#ficha')).to_contain_text('Nenhum caso')
            a.locator('#limpar').click()
            a.locator('[data-buscar="Finanças"]').click()
            expect(a.locator('#indice button')).to_have_count(9)
            a.locator('#limpar').click()
            expect(a.locator('#mesmoperiodo')).to_contain_text('+38,5%')
            expect(a.locator('#mesmoperiodo')).to_contain_text('+31,8%')
            a.locator('#imprensa summary').click()
            for i,taxa,n in [(0,'+107,4%',83),(1,'−22,7%',587),(2,'−11,1%',750)]:
                a.locator('#periodos button').nth(i).click()
                expect(a.locator('#comparar')).to_contain_text(taxa)
                expect(a.locator('#arquivo a')).to_have_count(n)
                medir()
            with a.expect_download() as evento:a.locator('#salvarTitulos').click()
            with evento.value.path().open(encoding='utf-8-sig') as arquivo:assert len(list(csv.reader(arquivo,delimiter=';')))==751
            a.locator('#imprensa summary').click()
            for i,numero in enumerate(['+4,7%','−22,2%','−5,0%']):
                a.locator('#opcoes button').nth(i).click()
                expect(a.locator('#resultado')).to_contain_text(numero)
                medir()
                assert a.evaluate("""[...document.querySelectorAll('#mensal button')].every(e=>{let [x,y]=Array.from(e.querySelectorAll('span'),v=>v.getBoundingClientRect());return x.right<=y.left||x.bottom<=y.top||y.bottom<=x.top})""")
            a.locator('#opcoes button').first.click()
            a.locator('#mensal button').nth(6).click()
            expect(a.locator('#contraponto')).to_contain_text('36.690 → 79.163')
            a.locator('#metropoles summary').click()
            expect(a.locator('#lista a')).to_have_count(49)
            a.locator('#busca').fill('zzzyyyxxx')
            expect(a.locator('#lista')).to_contain_text('Nenhuma publicação')
            a.locator('#busca').fill('')
            a.locator('#janela').select_option('6')
            expect(a.locator('#resultado')).to_contain_text('23 → 39')
            expect(a.locator('#tituloImprensa')).to_contain_text('cresceu no primeiro semestre')
            a.locator('#opcoes button').nth(2).click()
            expect(a.locator('#resultado')).to_contain_text('+40,6%')
            a.locator('#opcoes button').nth(1).click()
            expect(a.locator('#resultado')).to_contain_text('16 → 17')
            a.locator('#opcoes button').first.click()
            a.locator('#janela').select_option('11')
            expect(a.locator('#tituloImprensa')).to_contain_text('menos espaço')
            a.locator('#janela').select_option('6')
            a.locator('#ano').select_option('2026')
            expect(a.locator('#lista a')).to_have_count(39)
            with a.expect_download() as evento:a.locator('#baixar').click()
            with evento.value.path().open(encoding='utf-8-sig') as arquivo:assert len(list(csv.reader(arquivo,delimiter=';')))==40
            a.locator('#tipo').select_option('3')
            expect(a.locator('#mudanca')).to_contain_text('−4,2%')
            for item in a.locator('#metodo summary').all():item.click()
            medir()
            assert a.locator('#geo4 a').count()==8 and a.locator('#ia4 a').count()==65
            assert a.locator('#geo a').count()==3 and a.locator('#ia a').count()==2
            a.close()
            print('Reportagem OK',w)
        b.close()

if __name__=='__main__':verificar(raiz/'app/dist',raiz/'local')
