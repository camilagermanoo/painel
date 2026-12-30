const test=require('node:test'),assert=require('node:assert/strict')
const {enviar}=require('./envios.cjs')
function caso(){
 const agora=Date.parse('2026-01-02T09:00:10-03:00'),grupo='grupo-teste',link='https://s.shopee.com.br/123'
 const txt='Mouse sem fio\nDe R$ 100,00 por R$ 80,00\n'+link
 const item={monitorada:true,origem:'ia',st:'fila',data:'2026-01-02',hora:'09:00',validacao:'conferida',verificada:agora-1000,
  pid:'1',produto:'Mouse sem fio',iaPreco:80,iaAntigo:100,iaLink:link,txt,textoGerado:txt}
 const docs={'fila/2026-01-02':{itens:{a:item}},'config/envios':{ativo:true,grupo,desde:agora-50000},'config/redacao':{ativa:true},
  'produtos/1':{prog:'shopee',nome:item.produto,preco:80,antigo:100,whatsapp:link,iaAte:'2026-01-03T00:00:00Z'}}
 const f={docs,item,grupo,agora:()=>agora,chamadas:0,ler:async()=>({dados:{docs}}),salvar:async()=>{},
 postar:async(dest,texto)=>{assert.equal(dest,grupo);assert.equal(texto,txt);f.chamadas++;return 'recibo'}}
 return f
}
test('reserva, publica uma vez e registra aceite',async()=>{
 const f=caso()
 assert.equal(await enviar(f),'aceito')
 assert.equal(f.item.st,'enviada')
 f.item.st='fila'
 assert.equal(await enviar(f),'duplicado')
 assert.equal(f.chamadas,1)
})
test('nenhum envio sem confirmação, validade, destino e horário',async()=>{
 for(const change of [f=>f.grupo='outro',f=>f.docs['config/envios'].ativo=false,f=>f.docs['config/redacao'].ativa=false,
 f=>f.item.monitorada=false,f=>f.item.txt+='!',f=>f.item.verificada-=300000,f=>f.item.hora='09:20',
 f=>f.item.txt=f.item.textoGerado='Comissão 8% '+f.item.txt,f=>f.item.validacao='pendente']){
  const f=caso();change(f)
  assert.equal(await enviar(f),'sem envio');assert.equal(f.chamadas,0)
 }
})
test('cancelamento após reserva e ausência de recibo não disparam reenvio',async()=>{
 const f=caso()
 f.salvar=async()=>{f.docs['config/envios'].ativo=false}
 assert.equal(await enviar(f),'cancelado');assert.equal(f.chamadas,0)
 const g=caso()
 g.postar=async()=>null
 assert.equal(await enviar(g),'incerto')
 assert.equal(await enviar(g),'duplicado')
})
test('trocar destino exige pausa e nova autorização',async()=>{
 const {vincular}=require('./envios.cjs'),f=caso()
 await assert.rejects(vincular(f,'novo','Outro grupo'))
 f.docs['config/envios'].ativo=false
 await vincular(f,'novo','Outro grupo')
 assert.equal(f.docs['config/envios'].ativo,false)
 assert.equal(await enviar(f),'sem envio')
})
test('Meta consulta o grupo e aceita exclusivamente o ID vinculado',async()=>{
 const {meta}=require('./meta.cjs')
 const chamadas=[]
 const cliente=meta({WA_PHONE_ID:'12',WA_GROUP_ID:'12345',WA_VERSION:'v23.0',WA_TOKEN:'teste'},async(url,opts)=>{
  chamadas.push([url,opts])
  return Response.json(opts.method==='GET'?{id:'12345',subject:'Ofertas'}:{messages:[{id:'abc'}]})
 })
 assert.equal(await cliente.verificar(),'Ofertas')
 await assert.rejects(cliente.postar('outra','Mensagem'))
 assert.equal(await cliente.postar('12345','Oferta'),'abc')
 assert.equal(chamadas.length,2)
 assert.deepEqual(JSON.parse(chamadas[1][1].body),{messaging_product:'whatsapp',recipient_type:'group',to:'12345',type:'text',text:{body:'Oferta',preview_url:false}})
})
