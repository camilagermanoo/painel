'use strict'
const {randomUUID}=require('node:crypto')
const {revisarOferta}=require('./destaques.cjs')
const dia=t=>new Date(t).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})
const inicio=x=>Date.parse(x.data+'T'+x.hora+':00-03:00')
function pronto(docs,x,grupo,agora){
 const cfg=docs['config/envios'],ia=docs['config/redacao']
 if(!grupo||cfg?.grupo!==grupo||cfg.ativo!==true||ia?.ativa!==true)return false
 if(!x?.monitorada||x.st!=='fila'||x.origem!=='ia'||x.data!==dia(agora)||! /^(09|1\d|2[01]):(00|20|40)$/.test(x.hora))return false
 const t=inicio(x),p=docs['produtos/'+x.pid]
 if(!(agora>=t&&agora<t+1200000&&cfg.desde<=t&&x.validacao==='conferida'&&agora>=x.verificada&&agora-x.verificada<300000))return false
 if(!p||p.prog!=='shopee'||p.nome!==x.produto||p.preco!==x.iaPreco||p.antigo!==x.iaAntigo||p.whatsapp!==x.iaLink||!(Date.parse(p.iaAte)>agora))return false
 if(!x.txt||x.txt!==x.textoGerado||/#|comiss[ãaõo]|afiliad|\bpubli|\uFFFD/i.test(x.txt)||revisarOferta(p,'validado','',x.txt))return false
 return true
}
async function enviar({ler,salvar,grupo,postar,agora=Date.now}){
 const a=await ler(),t=agora(),data=dia(t),path='fila/'+data,docs=a.dados.docs
 const lista=Object.entries(docs[path]?.itens||{}).filter(([,x])=>pronto(docs,x,grupo,t))
 if(lista.length!==1)return 'sem envio'
 const [id,x]=lista[0],chave='wa-'+data+'-'+x.hora.replace(':','')
 const log='envios/'+data.slice(0,7),itens=(docs[log]??={itens:{}}).itens
 if(itens[chave]||Object.values(itens).some(y=>y?.canal==='whatsapp'&&(y.ok||y.tentativa)&&
  (t-y.hora<1200000||y.data===data&&y.produto===x.produto)))return 'duplicado'
 const tentativa=randomUUID()
 itens[chave]={tentativa,produto:x.produto,canal:'whatsapp',data,hora:t,ok:false,estado:'reservado'}
 await salvar(a)
 // Falhas após a reserva exigem conferência humana. Nunca reenviar às cegas.
 const b=await ler(),atual=b.dados.docs,registro=atual[log]?.itens?.[chave]
 if(registro?.tentativa!==tentativa||JSON.stringify(atual[path]?.itens?.[id])!==JSON.stringify(x)||!pronto(atual,x,grupo,agora()))return 'cancelado'
 const recibo=await postar(grupo,x.txt)
 if(!recibo)return 'incerto'
 for(let i=0;i<3;i++){
  const c=await ler(),d=c.dados.docs,r=d[log]?.itens?.[chave],item=d[path]?.itens?.[id]
  if(r?.tentativa!==tentativa)return 'incerto'
  Object.assign(r,{ok:true,estado:'aceito',recibo,hora:agora()})
  if(item?.pid===x.pid&&item.st==='fila')item.st='enviada'
  try{await salvar(c);return 'aceito'}catch{}
 }
 return 'incerto'
}
module.exports={enviar,pronto}

async function vincular(repo,grupo,nome){
 if(!grupo||!nome?.trim())throw Error('Destino inválido')
 const base=await repo.ler(),docs=base.dados.docs
 if(docs['config/envios']?.ativo)throw Error('Pause os envios antes de vincular o destino.')
 docs['config/envios']={grupo,nome:nome.trim(),ativo:false}
 await repo.salvar(base)
}

async function executar(repo,grupo,postar){
 const {setTimeout:esperar}=require('node:timers/promises')
 for(;;){
  try{
   const resultado=await enviar({...repo,grupo,postar})
   if(resultado!=='sem envio')console.log(new Date().toISOString(),resultado)
  }catch{console.error('Falha de comunicação. Confira o histórico e o grupo antes de enviar manualmente.')}
  await esperar(45000)
 }
}
Object.assign(module.exports,{vincular,executar})
