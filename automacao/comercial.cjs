// Regras comerciais compartilhadas pelo painel e pelo serviço de fila.
const comercial=(()=>{
 const dia=instante=>new Date(instante).toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'})
 const idade=(hoje,data)=>(Date.parse(hoje)-Date.parse(data))/86400000
 const dinheiro=n=>Number.isFinite(n)&&Math.round(n*100)>0&&Number.isSafeInteger(Math.round(n*100))
 const normal=t=>String(t||'').trim().toLowerCase().replace(/\s+/g,' ')
 const chave=p=>JSON.stringify([p.prog,p.itemId&&p.shopId?[String(p.shopId),String(p.itemId)]:normal(p.nome)])
 function identidade(p,pid){
  const m=/^shopee-([1-9]\d{0,15})-([1-9]\d{0,15})$/.exec(pid)
  const loja=String(p.shopId||m?.[1]||''),item=String(p.itemId||m?.[2]||'')
  if(![loja,item].every(s=>/^[1-9]\d{0,15}$/.test(s)&&Number.isSafeInteger(+s)))return
  return {loja,item}
 }
 function elegivelDiaria(p,id){
  return !!(p?.prog==='shopee'&&identidade(p,id)&&dinheiro(p.preco)&&p.nome?.trim()&&!p.cupom&&!p.varia)
 }
 function situacao(p,id,h,hoje){
  const apto=elegivelDiaria(p,id),ativo=!!(p&&h?.acompanhar&&h.chave===chave(p))
  if(!ativo)return {ativo,apto}
  const c=h.conferencia,atual=c?.data===hoje&&c.nome===p.nome&&c.preco===p.preco&&c.antigo===p.antigo
  const registrado=h.pontos?.find(x=>x.fonte==='shopee'&&x.data===hoje)
  let estado='aguardando'
  if(!apto)estado='revisar cadastro'
  else if(atual)estado=c.estado
  else if(registrado)estado=registrado.valor!==p.preco?'preço divergente':'revisar cadastro'
  else if(h.tentativa===hoje)estado=h.estado||'pendente'
  return {ativo,apto,estado,em:atual?c.em||h.em:h.em,observado:!!registrado}
 }
 function assinatura(p){
  return JSON.stringify([p.nome,p.prog,p.preco,p.antigo,p.shopId,p.itemId,p.varia,p.cupom])
 }
 const nomeVenda=(programa,nome)=>JSON.stringify([programa,normal(nome)])
 function historico(docs,id,p){
  const k='historico/'+id,identidade=chave(p)
  if(docs[k]?.chave!==identidade)docs[k]={chave:identidade,pontos:[]}
  return docs[k]
 }
 function registrar(docs,id,p,preco,fonte,quando){
  if(!p||!id||!dinheiro(preco)||p.cupom||p.varia||!['cadastro','shopee'].includes(fonte))return
  const data=dia(quando),h=historico(docs,id,p)
  const valor=Math.round(preco*100)/100
  const anterior=h.pontos.find(x=>x.data===data&&x.fonte===fonte)
  if(anterior?.valor===valor)return
  h.pontos=h.pontos.filter(x=>!(x.data===data&&x.fonte===fonte)&&idade(data,x.data)<90)
  h.pontos.push({data,valor,fonte})
 }
 function conferir(docs,id,p,estado,valor,quando){
  if(p.prog!=='shopee'||p.cupom||p.varia)return
  if(!['conferida','preço divergente','nome divergente','fora do catálogo'].includes(estado))return
  const h=historico(docs,id,p)
  h.conferencia={data:dia(quando),em:+quando,estado,nome:p.nome,preco:p.preco,antigo:p.antigo}
  registrar(docs,id,p,estado==='conferida'?p.preco:valor,'shopee',quando)
 }
 function demanda(vendas,hoje){
  const m=new Map()
  for(const v of vendas){
   if(!v||!['aprovada','paga'].includes(v.st)||!v.produto||!v.prog)continue
   const dias=idade(hoje,v.data)
   if(!(dias>=0&&dias<60))continue
   const k=nomeVenda(v.prog,v.produto),vendasProduto=m.get(k)||[0,0]
   vendasProduto[dias<30?0:1]++
   m.set(k,vendasProduto)
  }
  return m
 }
 function mediana(valores){
  const a=valores.slice().sort((a,b)=>a-b),i=Math.floor(a.length/2)
  return a.length%2?a[i]:(a[i-1]+a[i])/2
 }
 function analisar(p,h,vendas,hoje){
  const [quantidade,anterior]=vendas.get(nomeVenda(p.prog,p.nome))||[0,0]
  if(h?.chave!==chave(p))h=null
  const pontos=(h?.pontos||[]).filter(x=>dinheiro(x.valor)&&idade(hoje,x.data)>=0&&idade(hoje,x.data)<90)
  const dias=new Map()
  for(const x of pontos)if(x.fonte==='shopee'&&x.data!==hoje&&idade(hoje,x.data)<=30)dias.set(x.data,x)
  const datas=[...dias.values()]
  const base=datas.length>=3?mediana(datas.map(x=>x.valor)):null
  const atual=dinheiro(p.preco)?p.preco:null
  const desconto=atual&&p.antigo>atual&&dinheiro(p.antigo)?1-atual/p.antigo:0
  const economia=base&&atual?1-atual/base:null
  const taxa=Number.isFinite(p.pct)&&p.pct>=0&&p.pct<=100?p.pct:null
  const ganho=atual&&taxa!=null?Math.round(Math.round(atual*100)*Math.round(taxa*100)/10000)/100:null
  const estrelas=Number(p.notaLoja??p.ratingStar)
  const nota=estrelas>=1&&estrelas<=5?estrelas:null
  const tech=/\b(fones?|headset|earbuds?|mouse|teclado|monitor|smartwatch|smartphone|celular|tablet|notebook|ssd|hdmi|usb|bluetooth|carregador|powerbank|c[aâ]mera|webcam|roteador|processador|placa de v[ií]deo|mem[oó]ria ram|gabinete gamer|console|controle gamer|caixa de som)\b/i.test(p.nome)
  const ultima=pontos.filter(x=>x.fonte==='shopee'&&x.data===hoje).at(-1)
  const alertas=[]
  if(!atual||!desconto)alertas.push('Sem desconto comparável')
  if(p.varia||p.cupom)alertas.push('Preço condicionado a cupom ou variação')
  const c=h?.conferencia
  if(ultima&&ultima.valor!==atual)alertas.push('O preço da Shopee mudou')
  else if(c?.data===hoje&&c.nome===p.nome&&c.preco===p.preco&&c.antigo===p.antigo&&c.estado!=='conferida')
   alertas.push('Shopee · '+c.estado)
  if(base&&desconto&&!p.varia&&!p.cupom){
   if(economia<=0)alertas.push('O preço atual não está abaixo da mediana')
   if(Math.round(p.antigo*100)*200>=Math.round(base*200)*115)alertas.push('O preço original está pelo menos 15% acima da mediana')
  }
  const descontoUtil=Math.min(desconto,economia===null?desconto:Math.max(0,economia))
  const pontosNota={
   desconto:Math.min(economia===null?20:40,Math.round((economia===null?40:80)*descontoUtil)),
   vendas:Math.min(25,5*quantidade),
   qualidade:nota?Math.round(15*nota/5):0,
   ganho:Math.min(15,Math.round((ganho||0)/2)),
   tecnologia:tech?5:0
  }
  const score=Object.values(pontosNota).reduce((a,b)=>a+b,0)
  return {quantidade,anterior,base,amostras:datas.length,pontos,desconto,economia,ganho,nota,alertas,score,pontosNota,tech,
   prioridade:(alertas.length?-1000:0)+(tech?200:0)+score+descontoUtil/2+(taxa||0)/1000}
 }
 function mapa(docs,instante){
  const hoje=dia(instante),m=new Map()
  const vendas=demanda(Object.entries(docs).filter(([k])=>k.startsWith('vendas/')).flatMap(([,v])=>Object.values(v?.itens||{})),hoje)
  for(const [k,p] of Object.entries(docs))if(k.startsWith('produtos/')&&p){
   const id=k.slice(9)
   m.set(id,analisar(p,docs['historico/'+id],vendas,hoje))
  }
  return m
 }
 return {dia,chave,identidade,elegivelDiaria,situacao,assinatura,registrar,conferir,demanda,analisar,mapa}
})()
module.exports=comercial
