'use strict'
const {repositorio}=require('./fila.cjs')
const {vincular,executar}=require('./envios.cjs')

function meta(env,request=fetch){
 const {WA_PHONE_ID:numero,WA_GROUP_ID:grupo,WA_TOKEN:token,WA_VERSION:versao}=env
 if(!/^v\d+\.\d+$/.test(versao)||!/^\d+$/.test(numero)||!/^\d+$/.test(grupo)||!token)throw Error('Configuração incompleta')
 const url='https://graph.facebook.com/'+versao+'/'
 async function api(caminho,dados){
  const r=await request(url+caminho,{method:dados?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   redirect:'error',signal:AbortSignal.timeout(20000),body:dados?JSON.stringify(dados):undefined})
  if(!r.ok)throw Error('Meta HTTP '+r.status)
  return r.json()
 }
 return {
  grupo,
  async verificar(){
   const g=await api(encodeURIComponent(grupo)+'?fields=id,subject')
   if(String(g.id)!==grupo||!g.subject?.trim())throw Error('Grupo não confirmado')
   return g.subject
  },
  async postar(destino,body){
   if(grupo!==destino)throw Error('Destino não cadastrado')
   const resposta=await api(numero+'/messages',{messaging_product:'whatsapp',recipient_type:'group',to:grupo,type:'text',text:{body,preview_url:false}})
   return resposta.messages?.[0]?.id
  }
 }
}
module.exports={meta}
if(require.main===module)(async()=>{
 const modo=process.argv[2]
 if(!['verificar','vincular','iniciar'].includes(modo))throw Error()
 const cliente=meta(process.env),nome=await cliente.verificar()
 console.log('Grupo consultado:',nome)
 if(modo==='verificar')return
 const repo=await repositorio(process.env)
 if(modo==='vincular'){
  await vincular(repo,cliente.grupo,nome)
  console.log('Destino salvo com os envios pausados.')
  return
 }
 const c=(await repo.ler()).dados.docs['config/envios']
 if(c?.grupo!==cliente.grupo||c.nome!==nome)throw Error()
 await executar(repo,cliente.grupo,cliente.postar)
})().catch(()=>{console.error('Confira o comando, a elegibilidade, as credenciais e o destino cadastrado.');process.exitCode=1})
