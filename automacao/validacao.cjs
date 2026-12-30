'use strict'
const {createHash}=require('node:crypto')
function identidade(p,pid){
 const m=/^shopee-([1-9]\d{0,15})-([1-9]\d{0,15})$/.exec(pid)
 const loja=String(p.shopId||m?.[1]||''),item=String(p.itemId||m?.[2]||'')
 if(![loja,item].every(s=>/^[1-9]\d{0,15}$/.test(s)&&Number.isSafeInteger(+s)))return
 return {loja,item}
}
async function consultar(p,pid,env=process.env,request=fetch,observar=()=>{}){
 const ids=identidade(p,pid)
 if(!ids)return 'sem ID'
 const {loja,item}=ids,app=env.SHOPEE_APP_ID,key=env.SHOPEE_SECRET
 if(!/^\d+$/.test(app)||!key)return 'sem credenciais'
 const body=JSON.stringify({query:'query { productOfferV2(shopId:'+loja+',itemId:'+item+') { nodes { shopId itemId productName priceMin priceMax priceDiscountRate } } }'})
 const ts=Math.floor(Date.now()/1000)
 const assinatura=createHash('sha256').update(app+ts+body+key).digest('hex')
 const res=await request('https://open-api.affiliate.shopee.com.br/graphql',{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),body,
  headers:{'Content-Type':'application/json',Authorization:'SHA256 Credential='+app+', Timestamp='+ts+', Signature='+assinatura}})
 if(!res.ok)return 'pendente'
 const r=await res.json(),lista=r.data?.productOfferV2?.nodes
 if(r.errors?.length||!Array.isArray(lista))return 'pendente'
 if(!lista.length)return 'fora do catálogo'
 const n=lista.find(o=>String(o.shopId)===loja&&String(o.itemId)===item)
 if(!n||!n.productName||![n.priceMin,n.priceMax,n.priceDiscountRate].every(v=>v!=null&&v!==''&&Number.isFinite(+v)))return 'pendente'
 if(n.productName.trim()!==p.nome.trim())return 'nome divergente'
 if(+n.priceMin>0&&+n.priceMin===+n.priceMax)observar(+n.priceMin)
 if(+n.priceMin!==p.preco||+n.priceMax!==p.preco||+n.priceDiscountRate!==Math.round(100*(1-p.preco/p.antigo)))return 'preço divergente'
 return 'conferida'
}
module.exports={consultar,identidade}
