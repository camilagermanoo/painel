'use strict'
// Consulta somente anúncios cujo acompanhamento foi autorizado no painel.
const {setTimeout:esperar}=require('node:timers/promises')
const {repositorio}=require('./fila.cjs')
const {consultar}=require('./validacao.cjs')
const {dia,identidade,assinatura,situacao,conferir}=require('./comercial.cjs')

function janela(t){
 const hora=+t.toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',hourCycle:'h23'}).slice(0,2)
 return hora>=9&&hora<22
}
function alvos(docs,hoje,teste){
 const ofertas=new Map()
 for(const [k,h] of Object.entries(docs)){
  if(!k.startsWith('historico/')||!h?.acompanhar)continue
  const id=k.slice(10),p=docs['produtos/'+id],s=situacao(p,id,h,hoje)
  if(!s.ativo||!s.apto||(!teste&&s.estado!=='aguardando'))continue
  const {loja,item}=identidade(p,id),chave=JSON.stringify([loja,item,p.nome,p.preco,p.antigo])
  if(!ofertas.has(chave))ofertas.set(chave,[])
  ofertas.get(chave).push({id,p,antes:assinatura(p)})
 }
 return ofertas.values()
}

async function rodada({ler,salvar,consulta=consultar,relogio=()=>new Date(),pausa=esperar},registrar=false){
 const inicio=relogio(),hoje=dia(inicio)
 if(registrar&&!janela(inicio))return 'fora do horário'
 const base=await ler(),resultados=[]
 let falhas=0
 for(const grupo of alvos(base.dados.docs,hoje,!registrar)){
  if(resultados.length>=100||relogio()-inicio>=180000)break
  if(resultados.length)await pausa(1000)
  const quando=relogio()
  if(registrar&&(dia(quando)!==hoje||!janela(quando)))break
  const {p,id}=grupo[0]
  let valor,estado
  try{estado=await consulta(p,id,process.env,fetch,v=>{valor=v})}
  catch{estado='pendente'}
  if(!['conferida','preço divergente','fora do catálogo','nome divergente'].includes(estado)){
   // Uma indisponibilidade da API não deve causar várias consultas em sequência.
   if(!registrar)throw Error('sem resposta')
   resultados.push({grupo,estado:'pendente',quando})
   if(++falhas>=3)break
   continue
  }
  falhas=0
  if(!registrar)return 'verificado'
  resultados.push({grupo,estado,valor,quando})
 }
 if(!resultados.length)return 'sem consultas'
 // Releia após o lote. Respeite alterações, pausas e conferências manuais concorrentes.
 const atual=await ler(),docs=atual.dados.docs
 if(dia(relogio())!==hoje)return 'dia alterado'
 let alterou=false
 for(const {grupo,estado,valor,quando} of resultados){
  for(const {id,antes} of grupo){
   const h=docs['historico/'+id],p=docs['produtos/'+id]
   if(situacao(p,id,h,hoje).estado!=='aguardando'||assinatura(p)!==antes)continue
   conferir(docs,id,p,estado,valor,quando)
   Object.assign(h,{tentativa:hoje,estado,em:+quando})
   alterou=true
  }
 }
 if(alterou)await salvar(atual,'Atualiza histórico diário da Shopee')
 if(resultados.some(x=>x.estado==='pendente'))throw Error('sem resposta')
 return alterou?'registrado':'cadastro alterado'
}

module.exports={rodada}
if(require.main===module){
 ;(async()=>{
  const acao=process.argv[2]
  if(!['--verificar','--registrar'].includes(acao))throw Error()
  const env=process.env
  if(!['PAINEL_CHAVE_BASE64','PAINEL_GITHUB_TOKEN','SHOPEE_APP_ID','SHOPEE_SECRET'].every(k=>env[k]?.trim())){
   console.error('Confira os segredos do serviço de preços no ambiente de execução.')
   process.exitCode=1
   return
  }
  const estado=await rodada(await repositorio(env),acao==='--registrar')
  if(acao==='--verificar'&&estado!=='verificado'){
   console.error('Para o teste, selecione uma oferta válida em Inteligência e ative o acompanhamento.')
   process.exitCode=1
   return
  }
  console.log(acao==='--verificar'?'Painel e Shopee responderam. Nenhuma gravação.':'Ciclo de preços concluído.')
 })().catch(()=>{console.error('Não foi possível concluir a consulta. Confira acesso ao painel, à Shopee e os registros em Agentes.');process.exitCode=1})
}
