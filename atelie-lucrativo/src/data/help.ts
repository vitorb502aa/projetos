// Tutoriais da central de ajuda. Cada passo corresponde a botões e campos reais do app.
export type HelpTopic = { id: string; title: string; summary: string; steps: string[]; tip?: string; link?: { to: string; label: string } };

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "calcular-preco", title: "Como calcular o preço de uma peça", summary: "A calculadora soma materiais, seu tempo, custos e taxas e mostra o preço sugerido.",
    steps: [
      "Abra Ferramentas › Calcular preço.",
      "Escreva o nome da peça e escolha o modo Simples (valor total dos materiais) ou Avançado (material por material).",
      "No modo Avançado, toque em Adicionar material. Use Do meu estoque para puxar um material cadastrado ou informe valor pago, quantidade comprada e quantidade usada.",
      "Informe as horas de trabalho e o valor da sua hora.",
      "Preencha embalagem, frete pago por você, taxas e a margem de lucro desejada.",
      "Veja o preço sugerido e o detalhamento. Se quiser, digite em Preço que você vai cobrar para comparar o lucro real.",
      "Toque em Salvar cálculo. Depois você pode usar Virar produto, Virar orçamento, Baixar PDF ou WhatsApp.",
    ],
    tip: "Se margem + taxas somarem 100% ou mais, não existe preço possível: o app avisa e pede para revisar.",
    link: { to: "/precificacao", label: "Abrir a calculadora" },
  },
  {
    id: "valor-hora", title: "Como definir o valor da hora de trabalho", summary: "Seu tempo é custo. Defina quanto quer ganhar por mês e quantas horas realmente produz.",
    steps: [
      "Pense em quanto você quer receber por mês pelo seu trabalho (o seu \"salário\"), sem contar materiais.",
      "Conte as horas produtivas de verdade: só o tempo fazendo peças, sem contar atendimento, compras e postagens.",
      "Divida o valor mensal pelas horas produtivas. Exemplo: R$ 2.400,00 ÷ 120 h = R$ 20,00 por hora.",
      "Salve esse valor em Perfil › Preço e metas padrão › Valor da sua hora. A calculadora passa a usar esse número.",
    ],
    tip: "Despesas fixas (internet, energia, aluguel) entram separadas: informe em Perfil e marque Incluir despesas fixas do ateliê na calculadora.",
    link: { to: "/perfil", label: "Ir para o perfil" },
  },
  {
    id: "margem-markup", title: "Diferença entre margem e markup", summary: "Margem é quanto do preço final é lucro. Markup é quanto você soma em cima do custo.",
    steps: [
      "Margem: parte do preço final que sobra como lucro. Preço R$ 100,00 com margem de 30% = R$ 30,00 de lucro.",
      "Markup: percentual adicionado sobre o custo. Custo R$ 70,00 + markup de 42,9% = R$ 100,00.",
      "Os dois exemplos dão o mesmo preço, mas os percentuais são diferentes. Por isso não dá para trocar um pelo outro.",
      "O Ateliê Lucrativo trabalha com margem, porque as taxas da maquininha também são percentuais do preço final. A calculadora mostra o markup equivalente no resultado.",
    ],
    tip: "Fórmula usada: preço = (custos + taxas fixas) ÷ (1 − margem − taxas percentuais).",
  },
  {
    id: "encomenda", title: "Como cadastrar uma encomenda", summary: "Registre cliente, itens, prazo e valores para acompanhar produção e pagamento.",
    steps: [
      "Toque em Encomendas › Nova encomenda, ou no atalho Nova encomenda do início.",
      "Escolha a cliente ou cadastre uma nova ali mesmo.",
      "Adicione os itens: use um produto cadastrado ou digite o nome, a quantidade e o valor.",
      "Informe tema, cores, nome para personalizar e prazo de entrega. Você pode anexar fotos de referência.",
      "Combine desconto, frete e entrada e salve.",
      "Acompanhe o status de produção (aguardando, em produção, pronto…) separado do status de pagamento.",
    ],
    tip: "A encomenda com prazo aparece automaticamente na Agenda e nos alertas do início.",
    link: { to: "/encomendas/nova", label: "Nova encomenda" },
  },
  {
    id: "entrada", title: "Como registrar uma entrada (pagamento)", summary: "Cada pagamento recebido da cliente entra no financeiro sem contar em dobro.",
    steps: [
      "Abra a encomenda e toque em Registrar pagamento.",
      "Informe valor, data, forma de pagamento e se é entrada, parcela ou quitação.",
      "Salve. O status de pagamento muda sozinho para parcial ou pago conforme o total recebido.",
      "O valor aparece no Financeiro como receita da encomenda. Para devolver dinheiro, use Registrar estorno.",
      "Use Gerar comprovante para enviar um PDF à cliente.",
    ],
    tip: "Receitas que não são de encomendas (por exemplo, uma venda na feira) podem ser lançadas direto em Financeiro › Receita.",
  },
  {
    id: "criar-catalogo", title: "Como criar um catálogo", summary: "Uma página pública com suas peças, sem mostrar custos nem dados de clientes.",
    steps: [
      "Cadastre seus produtos com fotos em Produtos e marque Mostrar no catálogo nos que devem aparecer.",
      "Abra Ferramentas › Catálogo digital.",
      "Preencha título, endereço da página, apresentação, WhatsApp, Instagram, logotipo, capa e cores.",
      "Toque em Salvar catálogo e depois em Visualizar antes de publicar.",
      "Quando estiver tudo certo, toque em Publicar catálogo.",
    ],
    tip: "Para tirar a página do ar, use Despublicar. Os dados continuam salvos.",
    link: { to: "/catalogo", label: "Abrir catálogo" },
  },
  {
    id: "compartilhar-catalogo", title: "Como compartilhar o catálogo", summary: "Envie o link ou o QR Code para clientes e coloque na bio.",
    steps: [
      "Em Catálogo digital, com a página publicada, toque em Copiar link.",
      "Cole o link na bio do Instagram, no status do WhatsApp ou em mensagens.",
      "Toque em Gerar QR Code e depois em Baixar QR Code para imprimir em etiquetas, cartões ou embalagens.",
      "Na página, cada produto tem um botão que abre o WhatsApp com o nome da peça já escrito na mensagem.",
    ],
  },
  {
    id: "orcamento", title: "Como gerar um orçamento", summary: "Monte o orçamento, gere o PDF e transforme em encomenda quando a cliente aprovar.",
    steps: [
      "Abra Orçamentos › Novo orçamento, ou use Virar orçamento na calculadora.",
      "Escolha a cliente, adicione os itens, prazo de produção, validade e condições de pagamento.",
      "Salve. O número do orçamento é criado automaticamente.",
      "Toque em Baixar PDF ou Compartilhar PDF e envie para a cliente.",
      "Marque como enviado. Quando ela aprovar, toque em Marcar como aprovado e depois em Converter em encomenda.",
    ],
    tip: "Um orçamento só vira encomenda uma vez, então não há risco de duplicar.",
    link: { to: "/orcamentos/novo", label: "Novo orçamento" },
  },
  {
    id: "despesas", title: "Como controlar despesas", summary: "Registre o que sai para saber o resultado real do mês.",
    steps: [
      "Abra Financeiro e toque em Despesa.",
      "Informe valor, data, categoria (materiais, embalagem, frete, taxas…) e uma descrição.",
      "Salve. O resumo do período e o painel inicial são atualizados.",
      "Use os filtros de período e categoria e exporte em CSV ou PDF quando precisar.",
    ],
    tip: "O financeiro do app é gerencial: ajuda a organizar, mas não substitui a contabilidade oficial.",
    link: { to: "/financeiro?novo=despesa", label: "Registrar despesa" },
  },
  {
    id: "instalar", title: "Como instalar o aplicativo no celular", summary: "Use como app, com ícone na tela inicial, sem loja de aplicativos.",
    steps: [
      "Android (Chrome): abra o endereço do app, toque nos três pontinhos ⋮ e escolha Instalar aplicativo ou Adicionar à tela inicial.",
      "iPhone (Safari): abra o endereço no Safari, toque no botão Compartilhar (quadrado com seta) e escolha Adicionar à Tela de Início.",
      "Confirme o nome e toque em Adicionar. O ícone do Ateliê Lucrativo aparece junto dos outros apps.",
      "Entre com seu e-mail e senha. Seus dados ficam salvos na sua conta, não no celular.",
    ],
    tip: "Sem internet, o app abre mas não consegue salvar nem carregar informações novas. Ele avisa quando estiver offline.",
  },
];
