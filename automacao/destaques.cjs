// Início das características
function caracteristicas(nome, salvas=''){
 const original=String(nome||'').replace(/\s+/g,' ').trim()
 const manual=String(salvas||'').split(';').map(x=>x.trim()).filter(Boolean)
 if(manual.length)return {titulo:original,itens:manual,fonte:'cadastro'}
 const vazio={titulo:original,itens:[],fonte:'incompleto'}
 if(!original||original.length>250||/\b(sem (?!fio\b)|sem suporte|exceto|n[aã]o|falso|apenas capa|compat[ií]vel|adaptador para|capa para|sem cancelamento|sem bateria|sem bluetooth|sem gps|sem carregador|opcional|vendid[oa] separadamente)\b|[?#@]|https?:|R\$|comiss[ãaõo]/iu.test(original))return vazio
 const regras=[
  /cancelamento (?:ativo |passivo )?de ru[ií]do(?:s)?(?: ANC)?/i,
  /(?:bateria|autonomia) (?:de )?(?:at[eé] )?\d{1,5}(?:[.,]\d+)?\s*(?:horas?|h|mAh)\b/i,
  /(?:resist[eê]ncia (?:a|à) (?:água|agua)(?: de)? )?\d+\s*ATM\b/i,
  /(?:tela|display|painel) (?:Super )?(?:AMOLED|OLED|IPS|LCD|QLED|LED)(?: (?:Full HD|4K))?\b/i,
  /(?:sensor (?:de )?)?\d+(?:[.,]\d+)?\s*DPI\b/i,
  /(?:taxa de atualiza[çc][ãa]o (?:de )?)?\d{2,3}\s*Hz\b/i,
  /(?:conex[aã]o )?Bluetooth(?: \d(?:[.,]\d)?)?\b/i,
  /\b(?:GPS|NFC|ANC|USB-C|Wi-Fi(?: [567])?|IP[6X][0-9]|NVMe|RGB|ABNT2|HDMI|M\.2)\b/i,
  /\b(?:SSD |RAM |mem[oó]ria )?\d+(?:[.,]\d+)?\s*(?:GB|TB)(?: RAM| DDR[345])?\b/i,
  /\b\d+(?:[.,]\d+)?\s*(?:GHz|MHz|mAh|Mbps|Gbps|MB\/s|polegadas|W)\b/i,
  /\b(?:sem fio|cliques silenciosos|recarreg[aá]vel|bot[oõ]es program[aá]veis|microfone integrado|com microfone|com fio|dobr[aá]vel|ergon[oô]mico)\b/i
 ]
 const achados=[]
 for(const regra of regras){
  for(const m of original.matchAll(new RegExp(regra.source,'gi'))){
   const inicio=m.index,fim=inicio+m[0].length
   if(achados.some(a=>inicio<a.fim&&fim>a.inicio))continue
   if(achados.some(a=>a.valor.toLowerCase()===m[0].toLowerCase()))continue
   achados.push({inicio,fim,valor:m[0]})
  }
 }
 achados.sort((a,b)=>a.inicio-b.inicio)
 if(!achados.length)return vazio
 // Mantém o nome e o modelo antes dos destaques. Não remove variantes desconhecidas.
 const resto=achados.reduceRight((s,a)=>s.slice(0,a.inicio)+' '+s.slice(a.fim),original)
 const limpar=s=>s.replace(/\b(?:original|e|com)\b|à prova d[’']água|[+|,]/gi,' ').replace(/\s+/g,' ').trim().replace(/[-–]+$/,'').trim()
 const completo=limpar(resto)
 const inicio=limpar(original.slice(0,achados[0].inicio))
 let titulo=original,fora=achados
 if(inicio.length>=3&&completo===inicio){
  titulo=inicio
  if(achados.length>=3&&/^Bluetooth/i.test(achados[0].valor)){
   titulo+=' '+achados[0].valor
   fora=achados.slice(1)
  }
 }else{
  const corte=achados.find(a=>limpar(original.slice(0,a.inicio)).length>=3 &&
   !limpar(achados.filter(b=>b.inicio>=a.inicio).reduceRight((s,b)=>s.slice(0,b.inicio)+' '+s.slice(b.fim),original).slice(a.inicio)))
  if(!corte){
   if(completo.length<3||!/^((mouse|teclado|fone|headset|monitor|smartwatch|notebook|smartphone|tablet|carregador|caixa de som|ssd)\b)/i.test(completo))return vazio
   return {titulo:completo,itens:achados.slice(0,3).map(a=>a.valor),fonte:'título'}
  }
  titulo=limpar(original.slice(0,corte.inicio))
  fora=achados.filter(a=>a.inicio>=corte.inicio)
 }
 const itens=fora.slice(0,3).map(a=>a.valor)
 return itens.length?{titulo,itens,fonte:'título'}:vazio
}
function fraseCurta(itens){
 if(!itens.length)return ''
 const partes=itens.map((s,i)=>{
  s=s.replace(/de Ruído/g,"de ruído").replace(/^(bateria|autonomia) (\d+)h$/i,'$1 de $2 h')
  return i&&/^(Bateria|Autonomia|Tela|Sensor|Cancelamento|Com |Sem |Resistência|Painel|Conexão)\b/.test(s)?s[0].toLowerCase()+s.slice(1):s
 })
 const frase=partes.length===1?partes[0]:partes.slice(0,-1).join(', ')+' e '+partes.at(-1)
 return frase[0].toUpperCase()+frase.slice(1)+(/[.!?]$/.test(frase)?'':'.')
}
// Fim das características
module.exports={caracteristicas,fraseCurta}
