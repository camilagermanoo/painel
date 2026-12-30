const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync('index.html','utf8')
for(const [,s] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(s)
const ctx={URL,comercial:require('./comercial.cjs')}
vm.runInNewContext(html.match(/const LOJA=.*;/)[0]+'\n'+html.split('// início do planejador local')[1].split('// fim do planejador local')[0]+'\nthis.rodar=(...a)=>planejarWA(...a,LOJA)',ctx)
const dia='2026-07-23'
const itens=Array.from({length:45},(_,i)=>[String(i),{nome:'Item '+i,prog:'ml',antigo:100,preco:70,whatsapp:'https://meli.la/'+i}])
const sim=(lista=itens,fila=[],envios=[],m=-1)=>ctx.rodar(lista,fila,envios,dia,m)
const a=sim().plano
assert.equal(a.length,39)
assert.equal(a[0].min,540)
assert.equal(a.at(-1).min,1300)
assert.equal(sim(itens,[],[],1300).livres,0)
const b=sim(itens,[{pid:'0',hora:'09:05',st:'fila',data:dia}],[{ok:true,data:dia,produto:'Item 1',canal:'whatsapp',hora:Date.parse(dia+'T09:40:00-03:00')}])
assert.equal(b.plano[0].min,600)
assert.equal(b.plano[0].id,'2')
for(const cambio of [{cupom:'abc'},{varia:true},{preco:101},{whatsapp:'https://meli.la.exemplo.com/x'},{prog:'amazon'}])
  assert.equal(sim([['x',{...itens[0][1],...cambio}]]).plano.length,0)
assert.equal(sim([itens[0],['x',{...itens[0][1],nome:'Outro'}]]).plano.length,1)
console.log('Scripts, agenda, fila, envios, links e preços OK')
const money=html.slice(html.indexOf('function comissao('),html.indexOf('let iaConfig='))
vm.runInNewContext('const brl=x=>x.toFixed(2);'+money,ctx)
assert.match(ctx.comissao({preco:79.90,pct:8}),/8%.*6.39/)
assert.equal(ctx.comissao({preco:79.90}),'Comissão não informada')
const campos={}
ctx.$=id=>campos[id]??={}
ctx.waActive={p:{...itens[0][1],pct:8},aviso:''}
ctx.$('wa-desc').value='Bluetooth e sensor de 1600 DPI'
vm.runInNewContext(html.slice(html.indexOf('function waPreview()'),html.indexOf("$('wa-save').onclick"))+';waPreview()',ctx)
assert.doesNotMatch(campos['wa-preview'].textContent,/comissão|8%/i)
assert.ok(campos['wa-preview'].textContent.endsWith(itens[0][1].whatsapp))
console.log('Comissão privada e mensagem OK')
const fonte=html.slice(html.indexOf('// Início das características'),html.indexOf('let iaConfig='))
vm.runInNewContext(fonte,ctx)
const nome='Fone Bluetooth 5.3 Original Cancelamento de Ruído + Bateria 30h À Prova D’Água'
const sug=ctx.caracteristicas(nome)
ctx.waActive={p:{...itens[0][1],nome,pct:33,preco:115,antigo:250},titulo:sug.titulo}
ctx.$('wa-desc').value=ctx.fraseCurta(sug.itens)
ctx.waPreview()
assert.equal(campos['wa-save'].disabled,false)
assert.match(campos['wa-preview'].textContent,/Fone Bluetooth 5.3\*\n\nCancelamento de ruído e bateria de 30 h\./)
assert.doesNotMatch(campos['wa-preview'].textContent,/33%|37,95|comissão/i)
console.log('Prévia preenchida e botão habilitado OK')
const catalogo=['Vaso','Mouse básico','Mouse sem fio','Mouse gamer'].map((nome,i)=>[String(i),{...itens[i][1],nome,pct:[50,2,15,8][i],preco:i===3?40:70}])
assert.deepEqual(Array.from(sim(catalogo).plano,x=>x.id),['3','2','1','0'])
console.log('Prioridade de tecnologia, desconto e comissão OK')
const recente=data=>sim([itens[0]],[{data,pid:'0',st:'enviada',hora:'09:00'}]).plano.length
assert.equal(recente('2026-07-10'),0)
assert.equal(recente('2026-07-09'),1)
ctx.catalogo=catalogo
ctx.analises=new Map([['3',{alertas:['Revisar oferta']}],['1',{alertas:[],prioridade:500}]])
const planoComercial=vm.runInNewContext("planejarWA(catalogo,[],[],'2026-07-23',-1,LOJA,analises).plano",ctx)
assert.deepEqual(Array.from(planoComercial,x=>x.id),['1','2','0'])
console.log('Alertas e classificação das sugestões do WhatsApp OK')
