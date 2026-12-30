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
