'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const c=require('./comercial.cjs')
const {conferirProduto,escolher}=require('./fila.cjs')
const {consultar}=require('./validacao.cjs')
const agora=new Date('2026-04-12T10:30:00-03:00')
const antes=n=>new Date(+agora-n*86400000)
const p={nome:'Mouse gamer',prog:'shopee',itemId:123,shopId:45,antigo:100,preco:80,pct:10}
const ficha=(d,produto=p)=>c.analisar(produto,d['historico/a'],new Map(),c.dia(agora))
function precos(valores){
 const d={}
 valores.forEach((v,i)=>c.registrar(d,'a',p,v,'shopee',antes(valores.length-i)))
 return d
}

test('mesma inteligência comercial no serviço e na tela',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
 const trecho=fs.readFileSync(path.join(__dirname,'comercial.cjs'),'utf8').split('module.exports=')[0]
 assert.ok(html.includes(trecho))
})
test('Brasília, um preço por dia e fonte, janela anterior e separação de anúncios',()=>{
 const d={}
 c.registrar(d,'a',p,100,'shopee',antes(90))
 c.registrar(d,'a',p,100,'shopee',antes(31))
 c.registrar(d,'a',p,104,'shopee',antes(30))
 c.registrar(d,'a',p,99,'shopee',antes(2))
 c.registrar(d,'a',p,98,'cadastro',antes(1))
 c.registrar(d,'a',p,80,'shopee',agora)
 assert.equal(ficha(d).base,null)
 assert.equal(ficha(d).amostras,2)
 c.registrar(d,'a',p,150,'shopee',antes(1))
 c.registrar(d,'a',p,100,'shopee',new Date('2026-04-12T02:30:00Z'))
 const r=ficha(d)
 assert.equal(r.base,100)
 assert.equal(r.amostras,3)
 assert.equal(r.pontos.length,6)
 assert.equal(ficha(d,{...p,itemId:124}).amostras,0)
 assert.equal(ficha(d,{...p,prog:'amazon'}).amostras,0)
 assert.equal(ficha(d,{...p,nome:'Mouse gamer USB'}).base,100)
})
test('revisão por desconto sem queda, preço de referência inflado ou condição especial',()=>{
 const d=precos([99,101,100,100])
 assert.deepEqual(ficha(d,{...p,antigo:114.99}).alertas,[])
 assert.match(ficha(d,{...p,antigo:115}).alertas[0],/15%/)
 assert.match(ficha(d,{...p,antigo:110,preco:100}).alertas[0],/abaixo/)
 assert.match(ficha(d,{...p,cupom:'CUPOM'}).alertas[0],/cupom/)
 assert.equal(ficha(precos([100,100])).pontosNota.desconto,8)
 assert.equal(ficha(d).pontosNota.desconto,16)
})
test('procura compara dois períodos com vendas confirmadas, respeita loja e limita a nota',()=>{
 const d=precos([100,100,100])
 const venda=(n,st='paga',prog='shopee')=>({produto:'  MOUSE   gamer ',prog,st,data:c.dia(antes(n))})
 d['produtos/a']={...p,preco:50,notaLoja:5,pct:60}
 d['vendas/lote']={itens:[venda(0),venda(1),venda(2),venda(3),venda(29,'aprovada'),venda(30),venda(59),venda(60),venda(0,'pendente'),venda(1,'cancelada'),venda(1,'paga','amazon'),venda(-1)]}
 const r=c.mapa(d,agora).get('a')
 assert.deepEqual([r.quantidade,r.anterior,r.ganho,r.score],[5,2,30,100])
 assert.equal(ficha(d,{...p,preco:49.90,pct:15}).ganho,7.49)
})
test('consulta só registra valores de uma identidade correta e preço sem variações',async()=>{
 const n={itemId:123,shopId:45,priceMin:70,priceMax:70,priceDiscountRate:30,productName:p.nome}
 const env={SHOPEE_APP_ID:'1',SHOPEE_SECRET:'teste'}
 const req=async()=>({ok:true,json:async()=>({data:{productOfferV2:{nodes:[n]}}})})
 const log=[],ler=()=>consultar(p,'a',env,req,v=>log.push(v))
 assert.equal(await ler(),'preço divergente')
 n.priceMax=80
 assert.equal(await ler(),'preço divergente')
 n.productName='Outro'
 assert.equal(await ler(),'nome divergente')
 assert.deepEqual(log,[70])
})
test('acompanhamento voluntário, limitado à janela e a uma tentativa por dia, sem mudar o cadastro',async()=>{
 const d=precos([100,99,100]),h=d['historico/a']
 d['produtos/a']={...p}
 let consultas=0,gravacoes=0
 const executar=(t=agora)=>conferirProduto({ler:async()=>({dados:{docs:d}}),relogio:()=>t,
  consulta:async(a,id,env,request,anotar)=>{consultas++;anotar(90);return 'preço divergente'},
  salvar:async()=>{gravacoes++}})
 await executar()
 h.acompanhar=true
 await executar(new Date('2026-04-12T08:59:00-03:00'))
 await executar(new Date('2026-04-12T22:00:00-03:00'))
 assert.equal(consultas,0)
 await executar()
 await executar()
 assert.deepEqual([consultas,gravacoes],[1,1])
 assert.deepEqual(d['produtos/a'],p)
 assert.equal(h.pontos.at(-1).valor,90)
 assert.match(ficha(d).alertas[0],/mudou/)
 c.conferir(d,'a',p,'conferida',80,agora)
 assert.deepEqual(ficha(d).alertas,[])
 c.conferir(d,'a',p,'fora do catálogo',undefined,agora)
 assert.match(ficha(d).alertas[0],/fora do catálogo/)
})
test('alerta retira apenas a sugestão futura e mantém a fila intacta',()=>{
 const link='https://s.shopee.com.br/abc'
 const d=precos([80,80,80])
 d['config/redacao']={ativa:true}
 d['produtos/a']={...p,whatsapp:link,destaques:'Bluetooth;sensor óptico',iaAte:'2026-04-12T22:00:00-03:00',
  iaPreco:p.preco,iaAntigo:p.antigo,iaLink:link,iaNome:p.nome,iaDetalhes:'Bluetooth;sensor óptico'}
 const fila={itens:{x:{st:'fila',hora:'11:00',data:'2026-04-12',pid:'b',produto:'Outro'}}}
 d['fila/2026-04-12']=structuredClone(fila)
 assert.equal(escolher(d,agora),undefined)
 Object.assign(d,precos([100,99,100]))
 assert.equal(escolher(d,agora).pid,'a')
 assert.deepEqual(d['fila/2026-04-12'],fila)
})
