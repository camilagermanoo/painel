# Redação e fila da Shopee

No painel, em Produtos, confira preço anterior e atual, condições, modelo e link de afiliado. Cadastre dois ou três destaques separados por ponto e vírgula e preencha a validade da autorização em Brasília. Em WhatsApp, abra Redação por IA e habilite a preparação. A autorização é opcional e pode ser revogada apagando o prazo. A pausa impede novas inclusões e preserva a fila já criada.

## Serviço

O GitHub Pages serve apenas a interface. Rode uma única instância de Node.js 22 ou posterior num servidor confiável com acesso às APIs do GitHub e OpenAI. Inicie com `node automacao/fila.cjs`. É possível usar o mesmo ambiente do robô existente. O processo não busca produtos na Shopee nem envia mensagens.

Configure no gerenciador de segredos do servidor, nunca no HTML, chat, Git, logs ou parâmetros da linha de comando.

- PAINEL_CHAVE_BASE64 é a chave de dados AES do painel existente em base64. Reutilize a configuração do serviço autorizado. Não crie uma chave nova e não informe a senha do painel nesse campo.
- PAINEL_GITHUB_TOKEN é um token restrito ao repositório com acesso de leitura e gravação de conteúdo. A instância produtiva escreve na main de camilagermanoo/painel.
- OPENAI_API_KEY permite uso faturado. OPENAI_MODEL é opcional e tem padrão gpt-4.1-mini.

A cada cinco minutos o serviço consulta dados.json. Quando autorizado, escolhe no máximo uma oferta por ciclo para a próxima vaga de hoje entre 09h e 21h40. Usa a prioridade da aba Inteligência entre as ofertas elegíveis. O modelo recebe apenas nome e destaques e seleciona a ordem dos trechos. Os valores, link e aviso do painel são acrescentados localmente. A revisão verifica se o cadastro mudou, mas não comprova estoque, preço na loja nem atribuição do link. A versão do arquivo é verificada novamente antes da gravação. Conflitos são tratados em novo ciclo. O indicador de última preparação registra a última inclusão, não a saúde do servidor.

Antes de compartilhar, confira a oferta e o aviso comercial da plataforma. A entrega para grupos criados pelo aplicativo não foi validada. A fila conserva o envio manual. Desative a preparação no painel e pare o processo para interromper as consultas.

## Testes sem credenciais

Execute `node automacao/teste.cjs` e `node --test automacao/*.test.cjs`. Para a navegação no Linux, use `python automacao/produtos_test.py` com Playwright e Chromium. O teste de persistência utiliza um repositório simulado e uma chave fictícia.

## Características na prévia

Quando o cadastro não contém destaques, o painel sugere especificações presentes no título do anúncio e encurta o cabeçalho da mensagem. A extração local funciona sem chave e sem chamada externa. Com a redação autorizada e a Prompt API do navegador já disponível, o modelo local pode selecionar e ordenar os trechos. O painel não baixa o modelo. Uma edição manual prevalece sobre respostas tardias. A sugestão não comprova as alegações da loja.

O serviço Node usa a mesma extração quando o produto autorizado tem o campo vazio e só prepara a fila se encontrar pelo menos dois destaques válidos. Validade, autorização por produto e envio manual continuam em vigor. O código de extração está embutido também no HTML para manter a política de scripts do painel. O teste de paridade detecta diferenças.

## Conferência e reposição da fila da IA

Atualize o serviço Node deste repositório e configure também SHOPEE_APP_ID e SHOPEE_SECRET no gerenciador de segredos do servidor. Não informe as chaves no painel. O GitHub Pages sozinho não executa o serviço. Não é necessário modificar o robô de busca.

Em Produtos, confira os IDs numéricos de loja e item da Shopee, a validade, os destaques, o preço e o link. O serviço também reconhece IDs de cadastro no formato shopee-LOJA-ITEM. Em WhatsApp, abra Redação por IA, habilite a fila e ative a conferência. A opção só se aplica a novas reservas da IA. Não modifica filas do robô ou manuais. O painel registra o pedido de ativação, sem confirmar conexão com o servidor.

O serviço tenta preparar uma oferta a cada cinco minutos nos horários disponíveis da grade de 09h a 21h40, respeitando o limite salvo. Verifica a fila a cada minuto. A partir de dez minutos antes da reserva, consulta productOfferV2, conferindo identidade, nome, preços mínimo e máximo e desconto percentual arredondado. O preço anterior vem do cadastro. A consulta não comprova estoque, preço final do checkout ou atribuição da comissão.

A fila libera os atalhos de compartilhamento monitorados apenas durante os 20 minutos reservados e com conferência de menos de cinco minutos. Uma falha de API mantém a pendência. Saída do catálogo ou divergência de preço permite testar até quatro alternativas autorizadas, preservando o histórico. A pausa da IA suspende a preparação e as conferências. Ao desativar só a opção de conferência, ofertas já monitoradas continuam em conferência sem reposição. Para editar uma oferta monitorada, retire-a da fila e prepare outra manualmente. Nenhuma mensagem é enviada pelo serviço.

## Envio pela API oficial da Meta no Windows

O programa usa a Groups API da WhatsApp Business Platform. Verifique a elegibilidade da conta e a disponibilidade do grupo no [portal da Meta](https://developers.facebook.com/docs/whatsapp/). Um grupo criado no aplicativo, o nome do grupo e o link de convite não garantem acesso pela API. Se a Meta não reconhecer o grupo, pare antes da vinculação. Nenhum grupo é criado automaticamente.

Use Node.js 22 ou superior no computador. Guarde as variáveis no ambiente privado do processo, fora do Git, do HTML e do chat. Não é necessário instalar pacotes. Use WA_VERSION para a versão suportada pela conta, com o prefixo v, WA_PHONE_ID para o ID do número empresarial, WA_GROUP_ID para o ID oficial do grupo e WA_TOKEN para o token de acesso da Meta. Para vincular e iniciar também são necessários PAINEL_CHAVE_BASE64 e PAINEL_GITHUB_TOKEN conforme a seção Serviço.

1. Rode `node automacao/meta.cjs verificar`. Confira o nome retornado pelo GET da Meta. Esse comando não grava nem envia mensagens.
2. Depois de confirmar o destino, rode `node automacao/meta.cjs vincular`. O painel salva apenas o ID e o nome do grupo em config/envios, inicialmente pausado.
3. Rode `node automacao/meta.cjs iniciar` em um terminal separado. Mantenha o computador ligado, com o serviço de fila e a conferência de preços funcionando. Não execute duas instâncias.
4. No painel, abra WhatsApp e Envios ao grupo. Confira o destino e só então ative. A autorização vale para os próximos horários monitorados. Pause antes de trocar o grupo. Para interromper localmente use Ctrl+C. Uma requisição já transmitida não pode ser cancelada pelo painel.

O programa reserva o horário no painel criptografado antes do POST. Só aceita uma oferta monitorada da IA por horário, com preço conferido há menos de cinco minutos. Respeite as regras da Meta e o consentimento dos participantes para promoções. O recibo indica aceite da API, sem confirmar entrega. Se a tentativa ficar sem recibo, confira o grupo e o histórico manualmente. Não há reenvio automático. Os testes em `node automacao/envios.test.cjs` simulam a API.

## Produtos e Agentes

Buscar ofertas agora usa a mesma ação do WhatsApp. Revisar com IA usa a IA local quando disponível e autorizada, ou as regras do painel. Copiar a prévia não modifica o cadastro e não envia mensagens.

Em Produtos, Conferir preço solicita uma consulta avulsa da Shopee com os IDs do produto e da loja. O serviço de fila atualizado processa uma solicitação por minuto. Se quiser executar apenas as consultas de Produtos, use `node automacao/fila.cjs --somente-precos` em vez da instância completa, com PAINEL_CHAVE_BASE64, PAINEL_GITHUB_TOKEN, SHOPEE_APP_ID e SHOPEE_SECRET no ambiente privado. Esse modo não exige OpenAI. A consulta expira após dez minutos sem resposta e uma conferência positiva vale por cinco minutos. Não altera preço, oferta ou agendamento. O preço antigo é o do cadastro.

Agentes mostra os resultados disponíveis no painel e as 12 atividades mais recentes entre os registros disponíveis. Não é um histórico completo nem um teste de conectividade. Um pedido registrado ou uma autorização não confirmam que o serviço esteja rodando.

## Inteligência comercial

Abra uma oferta em **Inteligência** para comparar o preço cadastrado com o histórico e consultar a composição da nota. A lista permite filtrar por loja, ofertas para revisar, histórico suficiente e acompanhamento diário. A classificação usa dados do próprio painel. A nota ajuda a escolher o que divulgar e não representa uma probabilidade de venda.

- Desconto vale até 40 pontos. Cada 10% vale 8 pontos, considerando a menor redução entre a anunciada e a calculada em relação à mediana. Com histórico insuficiente o peso cai pela metade.
- Procura vale até 25 pontos. Cada venda aprovada ou paga nos últimos 30 dias vale 5 pontos. A comparação com os 30 dias anteriores usa a loja e o nome normalizado. Produtos homônimos na mesma loja podem compartilhar a contagem.
- Avaliação vale até 15 pontos, com 3 por estrela. O painel usa a nota de 1 a 5 cadastrada em Produtos ou a avaliação disponível no anúncio. A ausência de avaliação rende zero ponto.
- Comissão estimada vale até 15 pontos, com 1 a cada R$ 2 por venda. O cálculo e a nota ficam no painel privado.
- Tecnologia reconhecida no título vale 5 pontos. Cada componente é arredondado ao inteiro mais próximo.

Em Prioridade, as ofertas sem alertas vêm primeiro. Dentro de cada grupo, produtos de tecnologia têm preferência, seguidos pela nota, desconto e taxa de comissão. As sugestões do WhatsApp mantêm a alternância entre lojas. As sugestões e novas reservas do serviço deste repositório ignoram ofertas com alerta. A classificação não reescreve a fila existente, não altera o robô de busca e não publica mensagens.

### Como começar o histórico

Use **Conferir preço** em Produtos para uma consulta avulsa. Para acompanhar diariamente, abra a oferta em Inteligência e clique em **Acompanhar preço diário**. O serviço de fila atualizado ou seu modo `--somente-precos` deve estar em execução com as credenciais da Shopee no servidor. Entre 9h e 22h de Brasília, o serviço tenta consultar um item por ciclo de um minuto, com prioridade para os pedidos avulsos. Cada anúncio acompanhado tem no máximo uma tentativa diária programada. Acompanhar ou pausar um anúncio independe da autorização da redação por IA. O status pode ser consultado em Agentes e nos detalhes da oferta.

A série é construída a partir das novas observações. Mostra até 90 dias, com o último valor de cada dia por fonte, no banco criptografado do painel. Alterações de preço feitas no formulário são marcadas como cadastro. As consultas da Shopee só registram preços com loja, item e nome correspondentes e preço mínimo igual ao máximo, sem cupom ou variações. Uma divergência não altera o preço cadastrado. Não há importação retroativa de `precos.json`.

Para avaliar o desconto, usamos a mediana dos preços observados na Shopee em pelo menos três dias distintos nos 30 dias anteriores, sem contar hoje. Se o preço cadastrado estiver igual ou acima da mediana ou o original informado for pelo menos 15% maior que ela, confira a loja antes de divulgar. O alerta indica uma diferença que merece revisão e não prova fraude. A mediana não garante preço de checkout, estoque ou frete.

## Preços diários da Shopee

Em [Inteligência](https://camilagermanoo.github.io/painel/#inteligencia), abra **Preços diários da Shopee**. O comando **Acompanhar todos** inclui os anúncios elegíveis do catálogo atual, inclusive fora dos filtros. Confirme a quantidade antes de ativar. Novos produtos não entram automaticamente. Para começar com um só produto, abra a linha correspondente e use **Acompanhar preço diário**. **Pausar todos** mantém as observações anteriores.

O resumo separa os preços confirmados hoje, os que aguardam consulta e os que precisam de revisão. A seleção salva no painel não confirma que um serviço esteja conectado. Confira a última consulta e o histórico do anúncio. Uma alteração de preço na loja aparece no histórico e não substitui o preço usado nas mensagens.

### Configuração do GitHub Actions

O agendamento em nuvem é opcional. A pessoa com permissão de administração no repositório `camilagermanoo/painel` pode configurá-lo sem manter o Windows ligado. Se já utiliza o serviço contínuo para o acompanhamento diário, mantenha somente uma rotina de coleta. A busca de ofertas existente funciona de forma independente.

1. Selecione um anúncio elegível em Inteligência. Confira nome, preço e IDs da loja e do produto.
2. Em [Secrets and variables → Actions → Secrets](https://github.com/camilagermanoo/painel/settings/secrets/actions), configure `PAINEL_CHAVE_BASE64`, `SHOPEE_APP_ID` e `SHOPEE_SECRET`. Use a chave AES já autorizada para os dados do painel, em base64. Nunca use a senha de acesso, não gere outra chave e não publique valores em mensagens, arquivos, variáveis públicas ou registros. O GitHub fornece o token temporário do repositório.
3. Abra [Preços diários da Shopee](https://github.com/camilagermanoo/painel/actions/workflows/precos-shopee.yml). Execute **Run workflow** na `main`. O teste usa permissão de leitura e consulta um anúncio acompanhado. O sucesso confirma que as duas APIs responderam. Não confirma a disponibilidade do produto e não salva preços.
4. Para permitir as gravações programadas, em [Variables](https://github.com/camilagermanoo/painel/settings/variables/actions), crie a variável `PRECOS_DIARIOS` com o valor `ativo`. A gravação exige que o GitHub Actions possa atualizar conteúdo na main. Remova essa variável para suspender as próximas execuções automáticas na nuvem.

As janelas são 09h17, 14h17 e 20h17 de Brasília. O GitHub pode atrasar ou pular uma execução. Cada rodada trata pendências, limita a coleta a 100 consultas ou três minutos e interrompe após três respostas consecutivas sem confirmação. Uma tentativa diária já salva é respeitada. A rotina relê os cadastros e as autorizações antes de gravar um único lote no banco criptografado. Em caso de conflito na gravação, prevalece a versão mais recente do repositório.

Essa rotina não processa pedidos avulsos de **Conferir preço**, não prepara a fila e não envia mensagens. O serviço contínuo de consultas avulsas continua disponível. Para validar a conexão em um ambiente local já configurado com as quatro variáveis do modo `--somente-precos`, use `node automacao/precos.cjs --verificar`. Para uma rodada local com gravação dentro da janela das 9h às 22h, use `node automacao/precos.cjs --registrar`.
