"""Execute com Python, Playwright e Chromium. O banco fica apenas na memória."""
import json
from urllib.parse import urlparse, parse_qs
from pathlib import Path
from playwright.sync_api import sync_playwright

html = (Path(__file__).resolve().parents[1] / 'index.html').read_text()
original = html.split('<script>', 1)[1].split('</script>', 1)[0]
docs = {f'produtos/{i}': dict(nome=f'Câmera {i:02}', prog='shopee', preco=49.90,
        antigo=100, pct=15, whatsapp=f'https://s.shopee.com.br/{i}') for i in range(11)}
docs["produtos/0"].update(instagram="https://s.shopee.com.br/ig", tiktok="https://s.shopee.com.br/tt")
docs["fila/2099-01-01"] = dict(itens=dict(a=dict(pid="1", produto="Câmera 01", data="2099-01-01", hora="09:00", st="fila", txt="Teste")))
docs["vendas/2025-01"] = dict(itens=dict(a=dict(produto="Câmera 00", prog="amazon", data="2025-01-01", st="paga", valor=50, com=1, canal="instagram")))
mock = ('{const subs=[],docs=' + json.dumps(docs) + ';' +
        original[original.index('const copia='):original.index('const ch=')] +
        'const grava=async fn=>{fn(docs);avisa()};' +
        original[original.index('let fila='):original.index('let abriu;')] +
        'window.claude={use:async()=>({doc,collection})};}')
html = html.replace(original, mock, 1)
# Inicializa o quadro do robô com dados locais, sem login nem chamadas externas.
estado = original[original.index('const hora=e=>'):original.index('const comeca=')]
quadro = original[original.index("const d=document.createElement('div');d.id='robo'"):original.index("const s=document.createElement('button');s.type='button';s.textContent='Sair")]
inicio = '// Botão "Buscar ofertas agora"'
html = html.replace(inicio, "{const subs=[],est={};" + estado + quadro +
                    "window.atualizar=estado;}" + inicio)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page()
    errors = []
    p.on('pageerror', lambda e: (errors.append(str(e)), print(e)))
    p.set_default_timeout(2500)
    p.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html')
            if r.request.url.startswith('http://localhost/') else r.abort())
    p.goto('http://localhost/#produtos')
    assert p.locator('.pd').count() == 11
    p.evaluate("Object.defineProperty(navigator,'clipboard',{value:{writeText:s=>window.copied=s}})")
    p.click('.pd summary')
    assert 'nenhuma venda' in p.inner_text('.pd[open]')
    assert '7,49' in p.inner_text('.pd[open]')
    browser_context = p.context
    browser_context.route('**/*', lambda r: r.fulfill(body='Simulação', content_type='text/html'))
    for channel, code, host in [('whatsapp','0','wa.me'), ('tiktok','tt','www.tiktok.com'),
                                ('instagram','ig','www.instagram.com')]:
        link = 'https://s.shopee.com.br/' + code
        with p.expect_popup() as popup:
            p.click(f'.pd[open] [data-canal="{channel}"]')
        tab = popup.value
        dest = urlparse(tab.url)
        assert dest.hostname == host, dest
        tab.close()
        msg = parse_qs(dest.query)['text'][0] if channel == 'whatsapp' else p.evaluate('window.copied')
        assert link in msg and 'Câmera 00' in msg and '49,90' in msg
        assert msg.startswith('⚡ ') and '�' not in msg and 'ðŸ' not in msg
        assert 'Economize R$ 50,10' in msg.replace(chr(160), ' ')
        assert ('*' in msg) == (channel == 'whatsapp')
        assert 'Comissão' not in msg and '7,49' not in msg
        p.select_option('.pd[open] select', channel)
        p.click('.pd[open] [data-link-loja]')
        assert p.evaluate('window.copied') == link
    p.click('[data-pd="1"] summary')
    assert p.locator('.pd[open]').count() == 1
    p.click('[data-ep="1"]')
    p.fill('#p-preco','42')
    p.click('#f-pro .pri')
    assert 'fila' in p.inner_text('#p-erro')
    p.click('#f-pro [data-close]')
    p.fill('#p-q', 'shopee camera 00')
    assert p.locator('.pd').count() == 1
    p.click('.pd summary')
    p.click('[data-ep="0"]')
    for field, value, error in [('pct','101','comissão'), ('preco','-10','positivos'),
                                ('antigo','9','maior'), ('whatsapp','https://amzn.to/abc','link')]:
        el = p.locator('#p-'+field)
        old = el.input_value()
        el.fill(value)
        p.click('#f-pro .pri')
        assert error in p.inner_text('#p-erro')
        el.fill(old)
    p.fill('#p-pct','0')
    p.click('#f-pro .pri')
    assert 'Comissão 0%' in p.inner_text('.pd')
    p.click('[data-ep="0"]')
    assert p.input_value('#p-pct') == '0'
    p.click('#f-pro [data-close]')
    p.fill('#p-q','')
    p.set_viewport_size(dict(width=360,height=740))
    p.click('[data-open="pro"]')
    p.fill('#p-nome','Fone ' + 'A'*100)
    p.fill('#p-preco','1.299,90')
    p.click('#f-pro .pri')
    p.fill('#p-q','fone')
    p.click('.pd summary')
    assert '1.299,90' in p.inner_text('.pd')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.once('dialog', lambda d: d.dismiss())
    p.click('.pd [data-dp]')
    assert p.locator('.pd').count() == 1
    p.once('dialog', lambda d: d.accept())
    p.click('.pd [data-dp]')
    assert p.locator('.pd').count() == 0
    p.click('#toast button')
    assert p.locator('.pd').count() == 1
    p.fill('#p-q','')
    p.evaluate('''async () => {
        const db = await window.claude.use('db')
        for(let i=11;i<20;i++)await db.doc('produtos/'+i).set({nome:'Produto '+i,prog:'ml'})
    }''')
    assert 'Exibindo 20 de 21' in p.inner_text('#t-pro')
    p.click('#mais-p')
    assert p.locator('.pd').count() == 21
    p.fill('#p-q','camera 00')
    p.click('.pd summary')
    p.click('[data-ep="0"]')
    p.evaluate("async()=> (await window.claude.use('db')).doc('produtos/0').update({pct:12})")
    p.click('#f-pro .pri')
    assert 'outra sessão' in p.inner_text('#p-erro')
    p.click('#f-pro [data-close]')
    p.evaluate('''async()=>{
        const db=await window.claude.use('db')
        await db.doc('config/geral').set({n:10,ate:'21:00',de:'09:00',meta:100})
        await db.doc('config/botao').set({t:'teste-local'})
    }''')
    p.evaluate("location.hash='whatsapp'")
    p.click('#agenda-aplicar')
    assert p.is_hidden('#agenda-aplicar')
    assert p.input_value('#c-n') == '39' and p.input_value('#q-ate') == '22:00'
    assert p.input_value('#c-meta') == '100'
    requests = []
    def dispatch(route):
        requests.append((route.request.method, route.request.post_data_json))
        route.fulfill(status=204)
    p.route('**/repos/teste/painel-afiliados/actions/workflows/robo.yml/dispatches', dispatch)
    p.click('#bo-b')
    p.locator('#bo-m').filter(has_text='Robô chamado').wait_for()
    assert requests == [('POST', {'ref':'main'})]
    p.evaluate('window.atualizar()')
    assert p.is_disabled('#bo-b')
    p.evaluate("document.querySelector('#r-of').textContent='Novo resultado'")
    assert p.is_enabled('#bo-b')
    p.evaluate('''async()=>{
        const db=await window.claude.use('db')
        await db.doc('config/redacao').set({ativa:true})
        const data=new Date(Date.now()+86400000).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})
        window.refFila=db.doc('fila/'+data)
        await db.doc('produtos/0').update({destaques:'Visão noturna;lente dupla'})
        await refFila.set({itens:{teste:{pid:'0',data,hora:'10:20',produto:'Câmera 00',st:'fila',
            txt:'Original De R$ 100,00 por R$ 49,90 https://s.shopee.com.br/0'}}})
    }''')
    p.click('#wa-q')
    p.click('#wa-rows button')
    assert 'Visão noturna' in p.inner_text('#wa-preview')
    assert 'Original' in p.text_content('#wa-original')
    p.fill('#wa-desc','Comissão 12%')
    assert p.is_disabled('#wa-aplicar')
    p.fill('#wa-desc','Visão noturna e lente dupla.')
    p.click('#wa-aplicar')
    item = p.evaluate('async()=> (await refFila.get()).data().itens.teste')
    assert item['hora']=='10:20' and 'Visão noturna' in item['txt']
    assert item['txt'].endswith('https://s.shopee.com.br/0')
    p.click('#wa-rows button')
    p.fill('#wa-desc','Lente dupla e visão noturna.')
    p.evaluate("async()=>refFila.update({itens:{teste:{txt:'Alterado em outra sessão'}}})")
    p.click('#wa-aplicar')
    assert 'Reabra' in p.inner_text('#wa-notice')
    assert p.evaluate('async()=> (await refFila.get()).data().itens.teste.txt')=='Alterado em outra sessão'
    p.click('#wa-close')
    p.click('#ia-state')
    p.once('dialog', lambda d: d.accept())
    p.click('#monitor-toggle')
    assert 'solicitada' in p.inner_text('#monitor-info')
    p.click('#ia-toggle')
    assert 'pausada' in p.inner_text('#monitor-info')
    p.once('dialog', lambda d: d.accept())
    p.click('#ia-toggle')
    assert 'solicitada' in p.inner_text('#monitor-info')
    p.click('#monitor-toggle')
    assert 'desativada' in p.inner_text('#monitor-info')
    p.click('#env-state')
    assert p.is_disabled('#env-toggle')
    p.evaluate("async()=> (await window.claude.use('db')).doc('config/envios').set({grupo:'teste',nome:'Ofertas',ativo:false})")
    p.once('dialog', lambda d: d.accept())
    p.click('#env-toggle')
    assert 'autorizados' in p.inner_text('#env-state')
    p.click('#env-toggle')
    assert 'desativados' in p.inner_text('#env-state')
    p.evaluate("location.hash='produtos'")
    p.fill('#p-q','camera 00')
    p.evaluate('''async()=>{
      const db=await window.claude.use('db')
      await db.doc('produtos/0').update({shopId:45,itemId:123})
      window.LanguageModel={availability:async()=>'available',create:async()=>({prompt:async()=>'[1,0]',destroy(){}})}
    }''')
    if not p.locator('.pd[open]').count():
        p.click('.pd summary')
    p.click('[data-revisar="0"]')
    assert 'IA local' in p.inner_text('#pr-fonte')
    p.select_option('#pr-canal','instagram')
    p.click('#pr-copiar')
    assert p.evaluate('window.copied').endswith('https://s.shopee.com.br/ig')
    p.fill('#pr-desc','Comissão 30%')
    assert p.is_disabled('#pr-copiar')
    p.click('#pr-dialog [data-close]')
    p.click('[data-preco="0"]')
    assert 'Aguardando' in p.inner_text('.pd[open]')
    p.click('#pr-buscar')
    p.locator('#pr-busca').filter(has_text='Robô chamado').wait_for()
    assert len(requests)==2 and p.is_disabled('#bo-b') and p.is_disabled('#pr-buscar')
    p.evaluate("document.querySelector('#r-of').textContent='Outra busca concluída'")
    assert 'Outra busca' in p.inner_text('#pr-busca')
    p.click('nav a[href="#agentes"]')
    p.locator('#ag-lista a').first.wait_for()
    assert p.locator('#ag-lista a').count()==6
    assert 'Outra busca' in p.inner_text('#ag-lista')
    assert '1 pendente' in p.inner_text('#ag-lista')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.evaluate('''async()=>{
        const db=await window.claude.use('db')
        await db.doc('envios/2026-01').set({itens:{x:{canal:'whatsapp',produto:'Mouse',hora:Date.now(),tentativa:'privada',ok:false}}})
    }''')
    assert 'Conferir no grupo' in p.inner_text('#ag-log')
    assert 'privada' not in p.inner_text('#s-agentes')
    p.set_viewport_size(dict(width=1440,height=900))
    p.click('#ag-lista a[href="#produtos"]')
    p.locator('#s-produtos').wait_for()
    p.evaluate('''async()=>{
        const db=await window.claude.use('db')
        window.hist=db.doc('historico/0')
        await hist.set({chave:JSON.stringify(['shopee',['45','123']]),pontos:[3,2,1].map(i=>({
            data:new Date(Date.now()-i*86400000).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}),
            fonte:'shopee',valor:40}))})
    }''')
    p.click('nav a[href="#inteligencia"]')
    p.click('#ic-como')
    assert '15%' in p.inner_text('#ic-metodo')
    p.click('#ic-metodo [data-close]')
    assert p.locator('#ranking details').count()==15
    p.click('#ic-mais')
    assert p.locator('#ranking details').count()==21
    p.fill('#ic-busca','camera 00')
    p.select_option('#ic-modo','alerta')
    assert p.locator('#ranking summary').count()==1
    p.click('#ranking summary')
    assert 'abaixo da mediana' in p.inner_text('.ic-painel .sinal')
    assert p.locator('.ic-painel time').count()==3
    p.click('[data-acompanhar="0"]')
    p.locator('[data-acompanhar="0"]').filter(has_text='Pausar').wait_for()
    assert p.evaluate('async()=> (await hist.get()).data().acompanhar')
    p.select_option('#ic-modo','seguindo')
    p.click('#ranking [data-ep="0"]')
    p.fill('#p-nota','5,1')
    p.click('#f-pro .pri')
    assert 'avaliação' in p.inner_text('#p-erro')
    p.fill('#p-nota','4,8')
    p.click('#f-pro .pri')
    assert '4,8 de 5' in p.inner_text('#ranking .ic-painel')
    p.set_viewport_size(dict(width=360,height=740))
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.click('[data-abrir-produto="0"]')
    p.locator('#s-produtos .pd[open]').wait_for()
    assert p.input_value('#p-q')=='Câmera 00'
    assert 'mediana' in p.inner_text('.pd[open]')
    p.evaluate('''async()=>{
        const db=await window.claude.use('db')
        await db.doc('produtos/2').update({shopId:45,itemId:124})
        await db.doc('produtos/3').update({shopId:45,itemId:125,cupom:'PROMO'})
        await db.doc('produtos/4').update({shopId:45,itemId:126,varia:true})
    }''')
    p.evaluate("location.hash='inteligencia'")
    p.click('#ic-diario summary')
    assert '(1)' in p.inner_text('#ic-ativar')
    assert '1 em acompanhamento' in p.inner_text('#ic-diario-resumo')
    p.once('dialog', lambda d: d.dismiss())
    p.click('#ic-ativar')
    assert '1 em acompanhamento' in p.inner_text('#ic-diario-resumo')
    p.once('dialog', lambda d: d.accept())
    p.click('#ic-ativar')
    p.locator('#ic-diario-resumo').filter(has_text='2 em acompanhamento').wait_for()
    assert '2 aguardando' in p.inner_text('#ic-diario-info')
    p.click('#ic-seguindo')
    assert p.locator('#ranking details').count()==2
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.once('dialog', lambda d: d.accept())
    p.click('#ic-pausar')
    assert p.is_disabled('#ic-pausar')
    assert p.evaluate('async()=> (await hist.get()).data().pontos.length')==3
    assert p.locator('#ranking details').count()==0
    p.click('#menu-toggle')
    p.click('nav a[href="#visao"]')
    p.click('#linha')
    assert p.get_attribute('#linha','aria-pressed')=='true'
    p.click('#barras')
    assert p.get_attribute('#linha','aria-pressed')=='false'
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors
    print('Produtos, WhatsApp, Agentes, Inteligência e Visão geral OK')
    browser.close()
