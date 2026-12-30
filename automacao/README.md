# Redação e fila da Shopee

No painel, em Produtos, confira preço anterior e atual, condições, modelo e link de afiliado. Cadastre dois ou três destaques separados por ponto e vírgula e preencha a validade da autorização em Brasília. Em WhatsApp, abra Redação por IA e habilite a preparação. A autorização é opcional e pode ser revogada apagando o prazo. A pausa impede novas inclusões e preserva a fila já criada.

## Serviço

O GitHub Pages serve apenas a interface. Rode uma única instância de Node.js 22 ou posterior num servidor confiável com acesso às APIs do GitHub e OpenAI. Inicie com `node automacao/fila.cjs`. É possível usar o mesmo ambiente do robô existente. O processo não busca produtos na Shopee nem envia mensagens.

Configure no gerenciador de segredos do servidor, nunca no HTML, chat, Git, logs ou parâmetros da linha de comando.

- PAINEL_CHAVE_BASE64 é a chave de dados AES do painel existente em base64. Reutilize a configuração do serviço autorizado. Não crie uma chave nova e não informe a senha do painel nesse campo.
- PAINEL_GITHUB_TOKEN é um token restrito ao repositório com acesso de leitura e gravação de conteúdo. A instância produtiva escreve na main de camilagermanoo/painel.
- OPENAI_API_KEY permite uso faturado. OPENAI_MODEL é opcional e tem padrão gpt-4.1-mini.

A cada cinco minutos o serviço consulta dados.json. Quando autorizado, escolhe no máximo uma oferta por ciclo para a próxima vaga de hoje entre 09h e 21h40. Dá preferência ao maior desconto entre ofertas elegíveis. O modelo recebe apenas nome e destaques e seleciona a ordem dos trechos. Os valores, link e aviso do painel são acrescentados localmente. A revisão verifica se o cadastro mudou, mas não comprova estoque, preço na loja nem atribuição do link. A versão do arquivo é verificada novamente antes da gravação. Conflitos são tratados em novo ciclo. O indicador de última preparação registra a última inclusão, não a saúde do servidor.

Antes de compartilhar, confira a oferta e o aviso comercial da plataforma. A entrega para grupos criados pelo aplicativo não foi validada. A fila conserva o envio manual. Desative a preparação no painel e pare o processo para interromper as consultas.

## Testes sem credenciais

Execute `node automacao/teste.cjs` e `node automacao/fila.test.cjs`. O teste de persistência utiliza um repositório simulado e uma chave fictícia.

## Características na prévia

Quando o cadastro não contém destaques, o painel sugere especificações presentes no título do anúncio e encurta o cabeçalho da mensagem. A extração local funciona sem chave e sem chamada externa. Com a redação autorizada e a Prompt API do navegador já disponível, o modelo local pode selecionar e ordenar os trechos. O painel não baixa o modelo. Uma edição manual prevalece sobre respostas tardias. A sugestão não comprova as alegações da loja.

O serviço Node usa a mesma extração quando o produto autorizado tem o campo vazio e só prepara a fila se encontrar pelo menos dois destaques válidos. Validade, autorização por produto e envio manual continuam em vigor. O código de extração está embutido também no HTML para manter a política de scripts do painel. O teste de paridade detecta diferenças.

## Conferência e reposição da fila da IA

Atualize o serviço Node deste repositório e configure também SHOPEE_APP_ID e SHOPEE_SECRET no gerenciador de segredos do servidor. Não informe as chaves no painel. O GitHub Pages sozinho não executa o serviço. Não é necessário modificar o robô de busca.

Em Produtos, confira os IDs numéricos de loja e item da Shopee, a validade, os destaques, o preço e o link. O serviço também reconhece IDs de cadastro no formato shopee-LOJA-ITEM. Em WhatsApp, abra Redação por IA, habilite a fila e ative a conferência. A opção só se aplica a novas reservas da IA. Não modifica filas do robô ou manuais. O painel registra o pedido de ativação, sem confirmar conexão com o servidor.

O serviço tenta preparar uma oferta a cada cinco minutos nos horários disponíveis da grade de 09h a 21h40, respeitando o limite salvo. Verifica a fila a cada minuto. A partir de dez minutos antes da reserva, consulta productOfferV2, conferindo identidade, nome, preços mínimo e máximo e desconto percentual arredondado. O preço anterior vem do cadastro. A consulta não comprova estoque, preço final do checkout ou atribuição da comissão.

A fila libera os atalhos de compartilhamento monitorados apenas durante os 20 minutos reservados e com conferência de menos de cinco minutos. Uma falha de API mantém a pendência. Saída do catálogo ou divergência de preço permite testar até quatro alternativas autorizadas, preservando o histórico. A pausa da IA suspende a preparação e as conferências. Ao desativar só a opção de conferência, ofertas já monitoradas continuam em conferência sem reposição. Para editar uma oferta monitorada, retire-a da fila e prepare outra manualmente. Nenhuma mensagem é enviada pelo serviço.
