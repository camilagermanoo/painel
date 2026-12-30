// Início das características
function caracteristicas(nome, salvas=''){
 const original=String(nome||'').replace(/\s+/g,' ').trim()
 const manual=String(salvas||'').split(';').map(x=>x.trim()).filter(Boolean)
 if(manual.length)return {titulo:original,itens:manual,fonte:'cadastro'}
 const vazio={titulo:original,itens:[],fonte:'incompleto'}
 if(!original||original.length>250||/\b(sem (?!fio\b)|sem suporte|exceto|n[aã]o|falso|apenas capa|compat[ií]vel|adaptador para|capa para|sem cancelamento|sem bateria|sem bluetooth|sem gps|sem carregador|opcional|vendid[oa] separadamente)\b|[?#@]|https?:|R\$|comiss[ãaõo]/iu.test(original))return vazio
 const regras=[
  /\b(?:microfone removível|lente dupla|visão noturna|infravermelho|carregamento rápido|carga rápida|teclas mecânicas|redução de ruído|USB tipo C|tipo C|Lightning|WiFi|[34] em 1|\d+ modos esportivos|\d+\s*MP)\b/i,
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
 const limpar=s=>s.replace(/\b(?:original|e|com)\b|à prova d[’']água|(?<!\d)\+|[|,]/gi,' ').replace(/\s+/g,' ').trim().replace(/[-–]+$/,'').trim()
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
function limparOferta(s){
 return String(s||'').replace(/(?:ðŸ|ð\x9f)[^\s]{0,2}|[�\uD800-\uDFFF]|\p{Extended_Pictographic}|[\uFE0F\u200D]/gu,'').replace(/[ \t]+/g,' ').trim()
}
function descricao(nome,itens){
 const ficha=limparOferta(fraseCurta(itens))
 if(/\b(?:não|sem (?!fio\b)|opcional|exceto)\b/i.test(nome+' '+ficha))return ficha
 const dados=itens.join(' ')
 const tipo=limparOferta(nome)
 let chamada=''
 if(/^(fone|headset|earbud)/i.test(tipo)){
  if(/cancelamento de ruído/i.test(dados))chamada='Menos barulho no caminho, mais espaço pra sua playlist.'
  else if(/microfone/i.test(dados))chamada='Da playlist pra chamada sem trocar de fone.'
  else chamada='Qual música você colocaria primeiro?'
 }else if(/^mouse\b/i.test(tipo)){
  if(/silencioso/i.test(dados))chamada='Pra trabalhar até tarde sem aquele clique a cada segundo.'
  else if(/sem fio|bluetooth/i.test(dados))chamada='Mais espaço pra mover o mouse, sem cabo atravessando a mesa.'
  else chamada=/gamer/i.test(tipo)?'De olho no próximo upgrade do seu setup?':'Hora de trocar o mouse da mesa?'
 }else if(/^smartwatch/i.test(tipo)){
  chamada=/GPS/i.test(dados)?'Qual vai ser a rota do próximo treino?':'Que tal acompanhar o treino pelo pulso?'
 }else if(/^monitor/i.test(tipo)&&/\d+\s*Hz/i.test(dados))chamada='De olho na fluidez dos jogos? Confira a taxa de atualização.'
 else if(/^cabo/i.test(tipo)&&/[34] em 1/i.test(tipo))chamada='Um cabo só pra levar na mochila no lugar de vários.'
 else if(/^câmera externa/i.test(tipo))chamada='Quer ficar de olho na entrada de casa?'
 else if(/^mini caixa de som.*karaok/i.test(tipo))chamada='Quem vai puxar a primeira música do karaokê?'
 else if(/^ssd\b/i.test(tipo))chamada='Faltou espaço pra instalar o próximo jogo?'
 if(!ficha)return ''
 if(/^smartwatch/i.test(tipo)&&/AMOLED/i.test(dados))chamada='Gosta de acompanhar o treino com uma olhada no pulso?'
 if(/^teclado/i.test(tipo)&&/ABNT2/i.test(dados))chamada='Pra quem faz questão do Ç na hora de digitar.'
 if(/^mouse/i.test(tipo)&&/botões programáveis/i.test(dados))chamada='Que tal deixar os atalhos que você mais usa no mouse?'
 if(/^monitor/i.test(tipo)&&/\b(?:1[4-9]\d|2\d\d)\s*Hz/i.test(dados))chamada='Pra acompanhar as partidas com movimentos mais fluidos.'
 const frase=[chamada,ficha].filter(Boolean).join(' ')
 return frase.length<=150?frase:ficha
}
function montarOferta(p,titulo,desc,link,aviso,moeda,whatsapp=true){
 const destaque=s=>whatsapp?'*'+s+'*':s
 const desconto=p.antigo>p.preco&&p.preco>0&&!p.varia
 const preco=p.preco>0?destaque((p.varia?'A partir de ':'Por ')+moeda(p.preco)):''
 const valores=desconto?'De '+moeda(p.antigo)+' por '+destaque(moeda(p.preco))+'\nEconomize '+moeda((Math.round(p.antigo*100)-Math.round(p.preco*100))/100):preco
 const compra=[valores,p.cupom?'Cupom: '+limparOferta(p.cupom):''].filter(Boolean).join('\n')
 return ['⚡ '+destaque(limparOferta(titulo)),limparOferta(desc),compra,'Confira a oferta:\n'+link,limparOferta(aviso)].filter(Boolean).join('\n\n')
}
function revisarOferta(p,desc,aviso,original){
 if(!p?.nome||!p.nome.trim())return 'Produto ausente no cadastro.'
 if(![p.preco,p.antigo].every(v=>Number.isFinite(v)&&v>0&&Math.round(v*100)/100===v)||p.antigo<=p.preco||p.cupom||p.varia)
  return 'Confira os preços, o cupom e a variação antes de gerar a oferta.'
 if(p.prog==='shopee'&&!/^https:\/\/(?:s\.shopee\.com\.br|(?:www\.)?shopee\.com\.br|shope\.ee)\/[^\s\\?#]+[^\s\\]*$/i.test(p.whatsapp))
  return 'Confira o link da Shopee no cadastro.'
 if(!desc||desc.trim().length<3||desc.length>150)return 'Informe uma característica confirmada em até 150 caracteres.'
 const privados=/#|comiss[ãaõo]|afiliad|\bpubli(?:cidade)?\b|[\uFFFD\u200b-\u200f\u202a-\u202e]/iu
 if(privados.test([p.nome,desc,aviso].join(' '))||/https?:|www\.|R\$|[\r\n]/i.test([p.nome,desc,aviso].join(' ')))
  return 'Revise nome, descrição e aviso. Remova preços extras, links, hashtags ou informações privadas.'
 if(original!==undefined){
  const links=String(original).match(/https?:\/\/\S+/gi)||[]
  if(links.length!==1||links[0]!==p.whatsapp)return 'O link salvo difere do cadastro ou há mais de um link.'
  const valores=Array.from(String(original).matchAll(/R\$\s*([\d.]+,\d{2})/gi),m=>Number(m[1].replace(/\./g,'').replace(',','.')))
  if(valores[0]!==p.antigo||valores[1]!==p.preco||valores.length>3||(valores.length===3&&Math.round(valores[2]*100)!==Math.round(p.antigo*100)-Math.round(p.preco*100)))return 'Os preços da fila não conferem com o cadastro.'
 }
 return ''
}
// Fim das características
module.exports={caracteristicas,fraseCurta,descricao,montarOferta,revisarOferta}
