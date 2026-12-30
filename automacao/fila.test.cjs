const test=require('node:test')
const assert=require('node:assert/strict')
const {ciclo,escolher,repositorio}=require('./fila.cjs')
const t=new Date('2026-01-02T08:30:00-03:00')
function produto(){
 const p={nome:'Mouse gamer',prog:'shopee',preco:79.9,antigo:100,pct:8,
 whatsapp:'https://s.shopee.com.br/teste',iaAte:'2026-01-02T21:59:00-03:00',
 destaques:'Bluetooth;sensor óptico;USB'}
 return {...p,iaLink:p.whatsapp,iaPreco:p.preco,iaAntigo:p.antigo,iaNome:p.nome,iaDetalhes:p.destaques}
}
function criar(){
 const docs={'config/redacao':{ativa:true},'produtos/123':produto()}
 const dados={docs,est:{buscar:{ok:true}}}
 return {dados,docs,relogio:()=>t,ler:async()=>({sha:'a',dados}),ia:async()=>[0,1],salvar:async()=>{}}
}
test('fila, proteção da comissão e deduplicação',async()=>{
 const f=criar()
 f.ia=async(...args)=>{assert.deepEqual(args,['Mouse gamer',['Bluetooth','sensor óptico','USB']]);return [2,1]}
 assert.equal(await ciclo(f),'agendada')
 const [x]=Object.values(f.docs['fila/2026-01-02'].itens)
 assert.equal(x.hora,'09:00')
 assert.match(x.txt,/USB e sensor óptico/)
 assert.doesNotMatch(x.txt,/8%|6,39|comissão/i)
 assert.equal(await ciclo(f),'sem oferta')
 assert.ok(f.dados.est.buscar.ok)
})
test('pausa, validade e link alterado',()=>{
 const {docs}=criar()
 docs['config/redacao'].ativa=false
 assert.equal(escolher(docs,t),undefined)
 docs['config/redacao'].ativa=true
 for(const delta of [{preco:70},{iaAte:'2026-01-02T09:00:00-03:00'},{whatsapp:'https://outra.example/privado'},{cupom:'ABC'}]){
  docs['produtos/123']={...produto(),...delta}
  assert.equal(escolher(docs,t),undefined)
 }
})
test('oferta conflitante, janela encerrada e mudança durante a IA',async()=>{
 const f=criar()
 f.docs['fila/2026-01-02']={itens:{manual:{data:'2026-01-02',hora:'09:05',produto:'Outro',st:'fila'}}}
 assert.equal(escolher(f.docs,t).horario,'09:40')
 assert.equal(escolher(f.docs,new Date('2026-01-02T21:40:00-03:00')),undefined)
 f.ia=async()=>{f.docs['config/redacao'].ativa=false;return [0,1]}
 assert.equal(await ciclo(f),'alterada')
})
test('saída inválida não é agendada',async()=>{
 for(const v of [[0,0],[0,4],['x','y'],[],null]){
  assert.equal(await ciclo({...criar(),ia:async()=>v}),'recusada')
 }
})
test('GitHub simulado preserva dados e exige SHA na gravação',async t=>{
 const chave=Buffer.alloc(32,7).toString('base64')
 const repo=await repositorio({PAINEL_CHAVE_BASE64:chave,PAINEL_GITHUB_TOKEN:'fake'})
 let conteudo
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  if(opts.method==='PUT'){
   const r=JSON.parse(opts.body)
   assert.equal(r.sha,'a')
   assert.equal(r.branch,'main')
   conteudo=r.content
   assert.ok(!Buffer.from(conteudo,'base64').toString().includes('Mouse'))
   return Response.json({})
  }
  return Response.json(url.includes('/blobs/')?{content:conteudo}:{sha:'a'})
 })
 const {dados}=criar()
 await repo.salvar({sha:'a',dados})
 assert.deepEqual((await repo.ler()).dados,dados)
})

const {caracteristicas,fraseCurta}=require('./destaques.cjs')
const fone='Fone Bluetooth 5.3 Original Cancelamento de Ruído + Bateria 30h À Prova D’Água'
test('campos vazios usam apenas especificações explícitas e mantêm o modelo',async()=>{
 const f=criar(),p=f.docs['produtos/123']
 p.nome=p.iaNome=fone
 p.destaques=p.iaDetalhes=''
 assert.equal(await ciclo(f),'agendada')
 const [x]=Object.values(f.docs['fila/2026-01-02'].itens)
 assert.ok(x.txt.startsWith('⚡ *Fone Bluetooth 5.3*\n\nMenos barulho no caminho, mais espaço pra sua playlist. Cancelamento de ruído e bateria de 30 h.'))
 assert.equal(x.produto,fone)
 assert.equal(x.txt.split('Bluetooth').length,2)
 assert.ok(x.txt.endsWith(p.whatsapp))
})
test('dados manuais prevalecem e negações não viram benefícios',()=>{
 assert.equal(fraseCurta(caracteristicas(fone,'Microfone integrado;USB-C').itens),'Microfone integrado e USB-C.')
 for(const nome of ['Fone sem cancelamento de ruído','Fone Bluetooth não possui GPS','Mouse básico','Capa para fone Bluetooth 5.3'])assert.deepEqual(caracteristicas(nome).itens,[])
})
test('painel e serviço executam as mesmas regras de extração',()=>{
 const fs=require('node:fs'),path=require('node:path')
 const fonte=fs.readFileSync(path.join(__dirname,'destaques.cjs'),'utf8').split('module.exports')[0]
 assert.ok(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8').includes(fonte))
})
test('mensagem legível no WhatsApp, sem corromper o link nem inventar benefícios',()=>{
 const {descricao,montarOferta}=require('./destaques.cjs')
 const link='https://s.shopee.com.br/item?x=1&ref=a%2Bb'
 const p={preco:115,antigo:250}
 const txt=montarOferta(p,'ðŸ”¥ Fone �\uD800','Som 🎧',link,'',n=>n.toFixed(2))
 assert.equal(decodeURIComponent(encodeURIComponent(txt)),txt)
 assert.ok(txt.startsWith('⚡ *Fone*'))
 assert.ok(txt.endsWith(link))
 assert.match(txt,/Economize 135.00/)
 assert.equal(descricao('Fone sem cancelamento de ruído',[]),'')
 assert.match(descricao('Mouse sem fio',['sem fio']),/sem cabo/)
 assert.doesNotMatch(montarOferta({...p,varia:true},'Mouse','',link,'',String),/Economize/)
})
test('revisão compara cadastro, link, preços, economia e aviso privado',async()=>{
 const {revisarOferta}=require('./destaques.cjs')
 const p=produto(),desc='USB e sensor óptico.',txt='De R$ 100,00 por R$ 79,90 '+p.whatsapp
 assert.equal(revisarOferta(p,desc,'',txt),'')
 for(const erro of [txt.replace('79,90','69,90'),txt+' R$ 70,00',txt+'a',txt+' '+p.whatsapp])
  assert.ok(revisarOferta(p,desc,'',erro))
 const f=criar()
 f.docs['config/geral']={aviso:'Comissão de 8%'}
 assert.equal(await ciclo(f),'recusada')
 assert.ok(!f.docs['fila/2026-01-02'])
})

const {monitorar}=require('./fila.cjs')
const {consultar}=require('./validacao.cjs')
async function agenda(){
 const f=criar()
 f.docs['config/redacao'].validar=true
 Object.assign(f.docs['produtos/123'],{shopId:'45',itemId:'123'})
 assert.equal(await ciclo(f),'agendada')
 f.itens=f.docs['fila/2026-01-02'].itens
 f.item=Object.values(f.itens)[0]
 f.relogio=()=>new Date('2026-01-02T08:56:00-03:00')
 return f
}
test('confere oferta por ID e distingue mudança, ausência e erro',async()=>{
 const p={...produto(),shopId:45,itemId:123}
 const n={shopId:45,itemId:123,priceMin:79.9,priceMax:79.9,priceDiscountRate:20,productName:p.nome}
 const sim=nodes=>consultar(p,'123',{SHOPEE_APP_ID:'123',SHOPEE_SECRET:'teste'},async(url,opts)=>{
  assert.match(opts.body,/shopId:45,itemId:123/)
  return Response.json({data:{productOfferV2:{nodes}}})
 })
 assert.equal(await sim([n]),'conferida')
 assert.equal(await sim([{...n,priceMax:83}]),'preço divergente')
 assert.equal(await sim([]),'fora do catálogo')
 assert.equal(await sim(null),'pendente')
})
test('pausa, falha de rede, retomada e proteção de edição',async()=>{
 const f=await agenda()
 f.docs['config/redacao'].ativa=false
 assert.equal(await monitorar(f),'inativo')
 f.docs['config/redacao'].ativa=true
 f.consulta=async()=>{throw Error()}
 assert.equal(await monitorar(f),'pendente')
 assert.equal(f.item.st,'fila')
 f.relogio=()=>new Date('2026-01-02T09:01:00-03:00')
 f.consulta=async()=> 'conferida'
 assert.equal(await monitorar(f),'conferida')
 f.item.txt='Editada'
 f.relogio=()=>new Date('2026-01-02T09:05:00-03:00')
 assert.equal(await monitorar(f),'edição manual')
})
test('substitui apenas com reserva conferida no mesmo horário e preserva histórico',async()=>{
 const f=await agenda()
 const link='https://s.shopee.com.br/segunda'
 const nome='Mouse sem fio'
 f.docs['produtos/456']={...produto(),nome,iaNome:nome,iaLink:link,whatsapp:link,shopId:'45',itemId:'456'}
 f.consulta=async(p,id)=>id==='456'?'conferida':'preço divergente'
 assert.equal(await monitorar(f),'substituída')
 assert.equal(f.item.st,'fora')
 const ativas=Object.values(f.itens).filter(x=>x.st==='fila')
 assert.equal(ativas.length,1)
 assert.equal(ativas[0].hora,'09:00')
 assert.ok(ativas[0].txt.endsWith(link))
})
test('conferência avulsa não grava fila e rejeita cadastro alterado',async()=>{
 const {conferirProduto,assinaturaPreco}=require('./fila.cjs'),f=criar()
 const p=f.docs['produtos/123']
 const pedido=f.docs['config/preco-abc']={pid:'123',estado:'solicitada',assinatura:assinaturaPreco(p),em:+t}
 f.consulta=async()=> 'conferida'
 assert.equal(await conferirProduto(f),'conferida')
 assert.equal(pedido.estado,'conferida')
 assert.equal(f.docs['fila/2026-01-02'],undefined)
 pedido.estado='solicitada'
 p.preco+=1
 assert.equal(await conferirProduto(f),'cadastro alterado')
})
