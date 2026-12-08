// Biblioteca de mensagens prontas (originais). Marcadores entre chaves são
// trocados pelos dados da artesã: {cliente} {produto} {atelie} {prazo} {valor} {link} {data}
export type MessageTemplate = { id: string; purpose: string; title: string; body: string };

const M = (purpose: string, list: [string, string][]): MessageTemplate[] =>
  list.map(([title, body], i) => ({ id: `${purpose}-${i + 1}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "-"), purpose, title, body }));

export const MESSAGES: MessageTemplate[] = [
  ...M("Primeiro contato", [
    ["Resposta a quem pediu informações", "Oi, {cliente}! Que bom receber sua mensagem. Sou a artesã do {atelie} e vou adorar te ajudar. Me conta: qual peça você tem em mente e para quando precisa?"],
    ["Resposta fora do horário", "Olá, {cliente}! Recebi sua mensagem e respondo com calma assim que voltar ao ateliê. Enquanto isso, você pode ver as peças no catálogo: {link}"],
    ["Pedido de detalhes", "Oi, {cliente}! Para te passar um valor certinho, preciso saber: tamanho, cores que você imagina, se tem nome para bordar ou aplicar e a data em que precisa da peça."],
    ["Apresentação do ateliê", "Olá! Aqui é do {atelie}. Faço cada peça à mão, sob encomenda, escolhendo os materiais com cuidado. Fico feliz em criar algo especial para você."],
    ["Envio do catálogo", "Oi, {cliente}! Separei meu catálogo para você dar uma olhada com calma: {link}. Se gostar de alguma peça, é só me chamar por aqui."],
  ]),
  ...M("Orçamento", [
    ["Envio de orçamento", "Oi, {cliente}! Preparei o orçamento da sua encomenda: {produto}, no valor de {valor}. O prazo de produção é de {prazo}. Posso reservar sua data na agenda?"],
    ["Explicação do valor", "{cliente}, o valor considera os materiais de qualidade, o tempo de produção à mão e o acabamento caprichado. Cada ponto é feito com atenção para durar."],
    ["Orçamento com entrada", "O valor total é {valor}. Para começar, trabalho com uma entrada e o restante na entrega. Assim já reservo os materiais e a sua vaga na agenda."],
    ["Acompanhamento de orçamento", "Oi, {cliente}, tudo bem? Passando para saber se ficou alguma dúvida sobre o orçamento de {produto}. Posso ajustar algum detalhe para você?"],
    ["Validade do orçamento", "Oi, {cliente}! Lembrando que o orçamento de {produto} vale até {data}. Depois disso posso refazer, mas os valores dos materiais podem mudar."],
    ["Opções de personalização", "Para {produto} posso fazer com o nome bordado, em outra combinação de cores ou com algum detalhe extra. Quer que eu inclua alguma dessas opções no orçamento?"],
  ]),
  ...M("Confirmação de encomenda", [
    ["Encomenda confirmada", "Oba, {cliente}! Sua encomenda de {produto} está confirmada. A entrega fica prevista para {data}. Vou te mandando novidades da produção."],
    ["Recebimento da entrada", "Recebi a entrada, {cliente}, muito obrigada! Sua encomenda já está na agenda e começo a produção em breve."],
    ["Resumo do pedido", "Resumo da sua encomenda:\nProduto: {produto}\nValor: {valor}\nEntrega prevista: {data}\nSe algo estiver diferente do combinado, me avise por aqui."],
    ["Confirmação de cores", "Antes de começar, {cliente}: confirma as cores e o nome que combinamos para {produto}? Depois que eu começar, fica mais difícil mudar."],
    ["Agradecimento pela escolha", "Obrigada por escolher o {atelie}, {cliente}! Vou fazer sua peça com todo o carinho."],
  ]),
  ...M("Andamento da produção", [
    ["Produção iniciada", "Oi, {cliente}! Comecei hoje a sua encomenda de {produto}. Já já te mando uma foto do andamento."],
    ["Foto do andamento", "Olha como está ficando sua peça, {cliente}! Ainda faltam os acabamentos, mas já dá para ver o resultado."],
    ["Aviso de atraso", "{cliente}, preciso te avisar com sinceridade: sua encomenda vai precisar de mais alguns dias. A nova previsão é {data}. Peço desculpas pelo transtorno."],
    ["Pedido de aprovação", "Terminei a parte principal de {produto}. Pode olhar a foto e me dizer se está do jeitinho que você imaginou antes do acabamento?"],
  ]),
  ...M("Pagamento", [
    ["Dados para pagamento", "Oi, {cliente}! O valor é {valor}. Pode fazer pelo Pix e me mandar o comprovante por aqui. Qualquer dúvida, estou à disposição."],
    ["Lembrete gentil de pagamento", "Oi, {cliente}, tudo bem? Passando para lembrar do saldo de {valor} da sua encomenda. Quando puder, me envie o comprovante."],
    ["Lembrete na véspera da entrega", "{cliente}, sua encomenda fica pronta amanhã! Para eu já separar a entrega, falta o saldo de {valor}."],
    ["Confirmação de pagamento", "Pagamento recebido, {cliente}! Muito obrigada. Está tudo certinho com a sua encomenda."],
    ["Parcelamento", "Consigo parcelar {valor} pelo link de pagamento, com a taxa da maquininha. Prefere assim ou pelo Pix à vista?"],
  ]),
  ...M("Pedido pronto e entrega", [
    ["Pedido pronto", "Sua encomenda está pronta, {cliente}! Ficou linda. Vamos combinar a entrega ou a retirada?"],
    ["Combinar retirada", "Oi, {cliente}! Sua peça já pode ser retirada. Me diga o melhor dia e horário para você."],
    ["Envio pelos Correios", "Sua encomenda foi postada, {cliente}! Assim que tiver o código de rastreio, te mando por aqui."],
    ["Entrega realizada", "Entregue! Espero que você ame sua peça tanto quanto eu amei fazer. Obrigada pela confiança, {cliente}."],
    ["Cuidados com a peça", "Para conservar sua peça: lave à mão com sabão neutro, sem torcer, e seque na sombra, deitada. Assim ela dura muito mais."],
  ]),
  ...M("Pós-venda e avaliação", [
    ["Como foi a experiência", "Oi, {cliente}! Já faz uns dias que a peça chegou. O que achou? Sua opinião me ajuda a melhorar sempre."],
    ["Pedido de avaliação", "Se você gostou da sua encomenda, {cliente}, poderia me deixar um comentário contando como foi? Isso ajuda muito outras clientes a me conhecerem."],
    ["Pedido de foto", "Se puder, me manda uma foto da peça em uso? Adoro ver onde minhas criações vão morar. Só publico se você autorizar."],
    ["Agradecimento pela indicação", "{cliente}, recebi uma cliente que veio por sua indicação. Muito obrigada pela confiança e pelo carinho!"],
    ["Convite para nova encomenda", "Oi, {cliente}! Abri a agenda do próximo mês. Se estiver pensando em presentear alguém, posso reservar uma data para você."],
  ]),
  ...M("Divulgação", [
    ["Agenda aberta", "Agenda do mês aberta no {atelie}! As vagas são limitadas porque cada peça é feita à mão. Me chame para reservar a sua."],
    ["Novidade no catálogo", "Peça nova no catálogo: {produto}! Feita à mão, com acabamento caprichado. Veja os detalhes aqui: {link}"],
    ["Pronta entrega", "Tenho {produto} a pronta entrega! Quem chamar primeiro leva. Valor: {valor}."],
    ["Peça personalizada", "Toda peça pode ganhar o nome, as cores e os detalhes que você quiser. Me conta sua ideia e eu transformo em ponto e linha."],
    ["Bastidores", "Hoje no ateliê: muitas linhas, café e uma encomenda especial saindo do forno. Amo o que faço!"],
    ["Prazo de produção", "Lembrete carinhoso: minhas peças são feitas à mão e levam em média {prazo}. Encomende com antecedência para não ficar sem."],
  ]),
  ...M("Datas comemorativas", [
    ["Dia das Mães", "O Dia das Mães está chegando! Que tal um presente feito à mão, com o carinho que só o artesanato tem? Encomendas até {data}."],
    ["Natal", "Encomendas de Natal abertas no {atelie}! Peças únicas para decorar a casa ou presentear quem você ama. Garanta a sua até {data}."],
    ["Páscoa", "Páscoa mais delicada com peças feitas à mão. Me chame para ver as opções e reservar a sua."],
    ["Dia das Crianças", "Brinquedos e decorações feitos à mão para o Dia das Crianças. Cada peça é única, como cada criança."],
    ["Chá de bebê", "Vai ter chá de bebê? Faço porta-maternidade, lembrancinhas e decoração no tema que você escolher."],
    ["Aniversário do ateliê", "Hoje o {atelie} faz aniversário! Obrigada a cada cliente que confiou no meu trabalho até aqui."],
  ]),
  ...M("Situações delicadas", [
    ["Recusar pedido com gentileza", "Oi, {cliente}! Fico muito feliz com o convite, mas no momento não consigo atender esse pedido com a qualidade que você merece. Posso te sugerir outra opção?"],
    ["Pedido de desconto", "Entendo, {cliente}! O valor reflete o material e as horas de trabalho à mão. Posso pensar em uma versão mais simples que caiba melhor no seu orçamento."],
    ["Agenda cheia", "Minha agenda deste mês está completa, {cliente}. Posso reservar uma data a partir de {data}. Quer garantir?"],
    ["Alteração após começar", "Consigo fazer a alteração, {cliente}, mas como a peça já está em produção, ela muda o prazo e pode ter um custo extra. Posso te explicar os detalhes?"],
    ["Cancelamento", "Recebi seu pedido de cancelamento, {cliente}. Vou verificar o que já foi produzido e te retorno com os valores certinhos."],
  ]),
  ...M("Stories e redes sociais", [
    ["Caixinha de perguntas", "Caixinha aberta! Pergunte o que quiser sobre minhas peças, materiais ou como funcionam as encomendas."],
    ["Enquete de cores", "Me ajuda a escolher: qual combinação de cores você quer ver na próxima peça? Vote aqui!"],
    ["Antes e depois", "Do novelo à peça pronta: arrasta para ver como ficou {produto}."],
    ["Dica de cuidado", "Dica rápida: peças de crochê e tricô secam melhor deitadas, na sombra. Assim não perdem o formato."],
    ["Chamada para o catálogo", "Todas as peças disponíveis estão no meu catálogo. O link está aqui: {link}"],
    ["Mostrar o processo", "Cada peça leva horas de trabalho à mão. Hoje mostro um pedacinho desse processo para você."],
  ]),
  ...M("Parcerias e fornecedores", [
    ["Pedido de orçamento a fornecedor", "Olá! Tenho um ateliê de artesanato e gostaria de saber o valor e o prazo de entrega para compra de materiais em maior quantidade."],
    ["Proposta de parceria", "Olá! Sou a artesã do {atelie} e admiro seu trabalho. Que tal pensarmos juntas em uma parceria ou sorteio para nossas clientes?"],
    ["Contato com loja para consignação", "Olá! Faço peças artesanais e gostaria de saber se a loja trabalha com consignação ou compra de produtos feitos à mão."],
    ["Agradecimento a parceira", "Muito obrigada pela parceria! Foi um prazer trabalhar com você e espero repetirmos em breve."],
  ]),
];

export const MESSAGE_PURPOSES = Array.from(new Set(MESSAGES.map((m) => m.purpose)));

export function fillTemplate(body: string, vars: Record<string, string | undefined>): string {
  return body.replace(/\{(\w+)\}/g, (all, k: string) => (vars[k] ? vars[k]! : all));
}
