/* =============================================================================
   CONFIGURAÇÃO DO SITE — edite APENAS este arquivo para atualizar o conteúdo.
   -----------------------------------------------------------------------------
   • Campos marcados com  [EDITAR]  são temporários e devem ser substituídos
     pelos dados verdadeiros do negócio.
   • Preço: use um número (ex.: 4.5) ou null. Com null o site mostra
     “Consulte o valor” — nenhum preço é inventado.
   • Imagens: coloque os arquivos em assets/img/ e informe o caminho.
     As fotos atuais são ILUSTRATIVAS (bancos livres, ver CREDITOS.md) e devem
     ser trocadas pelas fotos reais dos produtos assim que possível.
   ============================================================================= */

window.SITE_CONFIG = {
  /* --------------------------------------------------------------- NEGÓCIO */
  negocio: {
    nome: "Almeida's",                          // nome do estabelecimento
    slogan: "Salgados fritos e assados",          // frase curta (aparece no menu e no rodapé)
    descricao:
      "Salgados, tortas, pudins e pães caseiros feitos sob encomenda, com receitas de família e muito carinho.",
    cidade: "Sua cidade – UF",                    // [EDITAR] cidade atendida
    regiaoAtendida: "",                           // [EDITAR] bairros/regiões atendidas (opcional)
    logo: "assets/img/logo.png",                 // logotipo (versões: logo-header.png no topo, logo-claro.png no rodapé)
    urlDoSite: "https://seu-site.netlify.app",    // [EDITAR] endereço final do site (SEO)
  },

  /* ---------------------------------------------------------------- CONTATO */
  contato: {
    // [EDITAR] Somente números, com DDI 55 + DDD. Ex.: "5511999998888".
    // Enquanto estiver vazio, o WhatsApp abre para o visitante escolher o contato.
    whatsapp: "",
    instagram: "",                                // [EDITAR] usuário sem @ (ex.: "sabordecasa")
    horarioAtendimento: "Consulte nossos horários pelo WhatsApp", // [EDITAR]
  },

  /* ------------------------------------------------------------- ENCOMENDAS */
  encomendas: {
    // [EDITAR] Ex.: "Pedidos com pelo menos 2 dias de antecedência". Vazio = orientar a consultar.
    antecedencia: "",
    // [EDITAR] Ex.: ["Pix", "Dinheiro", "Cartão na retirada"]. Vazio = orientar a consultar.
    formasPagamento: [],
    // Usado nas perguntas frequentes. Desative (ativo: false) o que não for oferecido.
    retirada: { ativo: true, rotulo: "Retirada", detalhe: "Local combinado pelo WhatsApp" }, // [EDITAR]
    entrega: { ativo: true, rotulo: "Entrega", detalhe: "Região e taxa confirmadas pelo WhatsApp" }, // [EDITAR]
  },

  /* ------------------------------------------------------------ PÃO DA SEXTA */
  paoDaSexta: {
    nome: "pão caseiro",        // como o pão aparece na mensagem de reserva
    diaDaSemana: 5,             // 0=domingo … 5=sexta
    // [EDITAR] Ex.: "Reservas até quarta-feira às 18h". Vazio = orientar a consultar.
    prazoReserva: "",
    imagens: ["assets/img/pao-forma.webp", "assets/img/pao-caseiro.webp", "assets/img/massa-maos.webp"],
  },

  /* ------------------------------------------------------- NOSSAS OPÇÕES
     Cada grupo aparece como um card no site, com a lista de itens e um botão
     que abre o WhatsApp. Para incluir/remover um item, edite a lista "itens".
     id        → identificador único, sem espaços
     nome      → título do card (também vai na mensagem do WhatsApp)
     itens     → nomes exibidos no card
     botao     → texto do botão (opcional)
     recorte   → foto do produto SEM FUNDO (PNG/WebP transparente) usada no card
     destaque  → palavra em letra cursiva acima do nome (só para nomes de uma palavra)
  -------------------------------------------------------------------------- */
  categorias: [
    { id: "fritos", nome: "Salgados fritos",
      descricao: "Crocantes por fora, macios por dentro. Perfeitos para festas e lanches.",
      imagem: "assets/img/risole.webp", recorte: "assets/png/risoles-fritos.webp",
      itens: ["Mini risole", "Mini enroladinho de salsicha"] },
    { id: "assados", nome: "Salgados assados",
      descricao: "Massas leves e douradas, recheios generosos e sabor de forno caseiro.",
      imagem: "assets/img/pastel-assado.webp", recorte: "assets/png/salgados-assados.webp",
      itens: ["Mini enrolado de salsicha", "Mini esfiha", "Hambúrguer (recheio de hambúrguer e tomate)", "Mini pastel assado", "Joelho"] },
    { id: "tortas", nome: "Tortas", destaque: "Caseiras",
      descricao: "Tortas caseiras que reúnem a família em volta da mesa.",
      imagem: "assets/img/torta-frango.webp", recorte: "assets/png/tortas.webp",
      itens: ["Torta de frango", "Torta salgada caseira"] },          // [EDITAR] tortas que vocês fazem
    { id: "pudins", nome: "Pudins", destaque: "Cremosos",
      descricao: "Cremosos, lisinhos e com aquela calda de caramelo brilhante.",
      imagem: "assets/img/pudim.webp", recorte: "assets/png/pudim.webp",
      itens: ["Pudim de leite condensado"] },                         // [EDITAR] pudins que vocês fazem
    { id: "paes", nome: "Pão caseiro",
      descricao: "Feito toda sexta-feira, somente por reserva.",
      imagem: "assets/img/pao-forma.webp", recorte: "assets/png/pao-forma.webp",
      itens: ["Pão caseiro tradicional"],
      botao: "Reservar pão da sexta", link: "#pao-da-sexta" },
  ],

  /* ----------------------------------------------------------------- GALERIA */
  galeria: [
    { imagem: "assets/img/pao-fatiado.webp",      legenda: "Pão da sexta", tag: "Pães" },
    { imagem: "assets/png/salgados-assados.webp", legenda: "Mini esfihas e mini enroladinhos assados", tag: "Foto real" },
    { imagem: "assets/png/risoles-fritos.webp",   legenda: "Mini risoles fritos", tag: "Foto real" },
    { imagem: "assets/img/torta-frango.webp",     legenda: "Tortas caseiras", tag: "Tortas" },
    { imagem: "assets/png/bandeja-assados.webp",  legenda: "Bandeja de salgados assados", tag: "Foto real" },
    { imagem: "assets/img/pudim-fatia.webp",      legenda: "Pudim de leite condensado", tag: "Pudins" },
    { imagem: "assets/img/massa-maos.webp",       legenda: "Bastidores: massa sovada à mão", tag: "Bastidores" },
    { imagem: "assets/img/esfiha-fechada.webp",   legenda: "Esfihas assadinhas", tag: "Salgados" },
    { imagem: "assets/img/paezinhos.webp",        legenda: "Fornada saindo", tag: "Bastidores" },
    { imagem: "assets/img/pudim-individual.webp", legenda: "Pudim para ocasiões especiais", tag: "Encomendas" },
    { imagem: "assets/img/paes-cesta.webp",       legenda: "Pães para a mesa da família", tag: "Pães" },
    { imagem: "assets/img/joelho.webp",           legenda: "Salgados assados na caixa", tag: "Encomendas" },
  ],

  /* -------------------------------------------------------------- INSTAGRAM */
  instagramFotos: [
    "assets/img/enroladinho-assado.webp", "assets/img/pudim.webp", "assets/img/pao-rustico.webp",
    "assets/img/esfiha-fechada.webp", "assets/img/massa-maos.webp", "assets/img/torta-frango.webp",
  ],

  /* ------------------------------------------------------------- DEPOIMENTOS
     A seção fica OCULTA enquanto esta lista estiver vazia.
     Cadastre apenas avaliações reais, com autorização do cliente. Exemplo:
     { nome: "Nome do cliente", texto: "O que ele disse", ocasiao: "Aniversário" }
  -------------------------------------------------------------------------- */
  depoimentos: [],

  /* ---------------------------------------------------------- SOBRE NÓS */
  sobre: {
    // [EDITAR] Coloque aqui a foto verdadeira da família (ex.: "assets/img/familia.jpg").
    // Vazio = mostra um espaço reservado discreto.
    fotoFamilia: "",
    legendaFoto: "Nossa família na cozinha",
  },

  /* --------------------------------------------------------------- RASTREIO
     Preencha os IDs para ativar automaticamente. Vazio = nada é carregado.
  -------------------------------------------------------------------------- */
  rastreamento: {
    metaPixelId: "",        // [EDITAR] ex.: "123456789012345"
    googleAnalyticsId: "",  // [EDITAR] ex.: "G-XXXXXXXXXX"
  },
};
