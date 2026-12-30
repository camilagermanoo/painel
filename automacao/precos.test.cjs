'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const c=require('./comercial.cjs')
const {rodada}=require('./precos.cjs')
const agora=new Date('2026-04-11T09:17:00-03:00')
const dia=c.dia(agora)
function mock(){
 const docs={'fila/2026-04-11':{itens:{x:{st:'fila',pid:'a'}}},'config/geral':{n:39}}
 const incluir=(id,itemId,extra={},acompanhar=true)=>{
  const p={prog:'shopee',nome:'Mouse USB',preco:80,antigo:100,shopId:12,itemId,...extra}
  docs['produtos/'+id]=p
  docs['historico/'+id]={chave:c.chave(p),pontos:[],acompanhar}
 }
 incluir('a',345)
 const f={docs,incluir,gravacoes:0,consultas:[],relogio:()=>agora,pausa:async()=>{},
  ler:async()=>({dados:{docs:structuredClone(docs)}}),
  salvar:async({dados})=>{f.gravacoes++;Object.assign(docs,dados.docs)},
  consulta:async(p,id)=>{f.consultas.push(id);return 'conferida'}}
 return f
}
test('o teste do servidor consulta só um anúncio acompanhado e nunca grava',async()=>{
 const f=mock()
 f.incluir('b',94)
 const antes=structuredClone(f.docs)
 assert.equal(await rodada(f),'verificado')
 assert.equal(f.gravacoes,0)
 assert.deepEqual(f.consultas,['a'])
 assert.deepEqual(f.docs,antes)
 f.consulta=async()=>{throw Error('não exibir este detalhe')}
 await assert.rejects(rodada(f),/^Error: sem resposta$/)
 assert.equal(f.gravacoes,0)
})
test('janela de Brasília, adesão, oferta elegível e um único registro por dia',async()=>{
 const f=mock()
 f.incluir('b',91,{cupom:'PROMO'})
 f.incluir('c',92,{varia:true})
 f.incluir('d',93,{prog:'amazon'})
 f.incluir('e',94,{},false)
 f.incluir('f',0)
 f.incluir('g',95)
 f.incluir('h',345)
 const fila=structuredClone(f.docs['fila/'+dia])
 for(const hora of ['08:59','22:00']){
  f.relogio=()=>new Date(dia+'T'+hora+':00-03:00')
  assert.equal(await rodada(f,true),'fora do horário')
 }
 f.relogio=()=>agora
 assert.equal(await rodada(f,true),'registrado')
 assert.equal(await rodada(f,true),'sem consultas')
 assert.deepEqual(f.consultas,['a','g'])
 assert.equal(f.gravacoes,1)
 assert.equal(f.docs['historico/h'].pontos[0].valor,80)
 assert.deepEqual(f.docs['fila/'+dia],fila)
 assert.deepEqual(f.docs['config/geral'],{n:39})
 const amanha=new Date(+agora+86400000)
 assert.equal(c.situacao(f.docs['produtos/a'],'a',f.docs['historico/a'],c.dia(amanha)).estado,'aguardando')
 f.relogio=()=>amanha
 await rodada(f,true)
 assert.equal(f.docs['historico/a'].pontos.length,2)
})
test('se o preço diverge preserva a oferta e separa cadastros do mesmo item',async()=>{
 const f=mock()
 f.incluir('b',345,{preco:70})
 f.consulta=async(p,id,env,fetch,observar)=>{observar(70);return p.preco===70?'conferida':'preço divergente'}
 await rodada(f,true)
 assert.equal(f.docs['produtos/a'].preco,80)
 assert.equal(f.docs['historico/a'].pontos[0].valor,70)
 assert.equal(f.docs['historico/b'].estado,'conferida')
 assert.match(c.mapa(f.docs,agora).get('a').alertas[0],/mudou/)
})
test('releitura protege pausas, edições e origem de consultas simultâneas',async()=>{
 const f=mock()
 f.incluir('b',91);f.incluir('c',92);f.incluir('d',93)
 f.consulta=async()=>{
  f.docs['historico/a'].acompanhar=false
  f.docs['produtos/b'].preco=49
  c.conferir(f.docs,'c',f.docs['produtos/c'],'preço divergente',30,agora)
  f.docs['config/geral'].n=15
  return 'conferida'
 }
 await rodada(f,true)
 assert.equal(f.docs['historico/a'].pontos.length,0)
 assert.equal(f.docs['historico/b'].pontos.length,0)
 assert.equal(f.docs['historico/c'].pontos[0].valor,30)
 assert.equal(f.docs['historico/d'].pontos[0].valor,80)
 assert.equal(f.docs['config/geral'].n,15)
})
test('falha não vira confirmação, não vaza detalhes e limita tentativas consecutivas',async()=>{
 const f=mock()
 f.incluir('b',95);f.incluir('c',96);f.incluir('d',97)
 f.consulta=async()=>{throw Error('valor privado')}
 await assert.rejects(rodada(f,true),/^Error: sem resposta$/)
 assert.equal(f.gravacoes,1)
 assert.equal(f.docs['historico/a'].estado,'pendente')
 assert.equal(f.docs['historico/a'].pontos.length,0)
 assert.equal(f.docs['historico/d'].tentativa,undefined)
 assert.doesNotMatch(JSON.stringify(f.docs),/valor privado/)
})
test('nova rodada aproveita a conferência avulsa válida de hoje',async()=>{
 const f=mock()
 c.conferir(f.docs,'a',f.docs['produtos/a'],'conferida',80,agora)
 assert.equal(await rodada(f,true),'sem consultas')
 assert.equal(f.gravacoes,0)
 assert.equal(f.consultas.length,0)
})
