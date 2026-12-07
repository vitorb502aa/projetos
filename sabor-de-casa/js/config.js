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
    nome: "Sabor de Casa",                       // [EDITAR] nome do estabelecimento
    slogan: "Cozinha artesanal em família",       // [EDITAR] frase curta abaixo do nome
    descricao:
      "Salgados, tortas, pudins e pães caseiros feitos sob encomenda, com receitas de família e muito carinho.",
    cidade: "Sua cidade – UF",                    // [EDITAR] cidade atendida
    regiaoAtendida: "",                           // [EDITAR] bairros/regiões atendidas (opcional)
    logo: "",                                     // [EDITAR] caminho do logotipo (ex.: "assets/img/logo.png"). Vazio = logotipo desenhado.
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
    // Opções exibidas no carrinho. Desative (ativo: false) o que não for oferecido.
    retirada: { ativo: true, rotulo: "Retirada", detalhe: "Local combinado pelo WhatsApp" }, // [EDITAR]
    entrega: { ativo: true, rotulo: "Entrega", detalhe: "Região e taxa confirmadas pelo WhatsApp" }, // [EDITAR]
  },

  /* ------------------------------------------------------------ PÃO DA QUINTA */
  paoDaQuinta: {
    produtoId: "pao-caseiro",   // produto do cardápio usado na reserva
    diaDaSemana: 4,             // 0=domingo … 4=quinta
    // [EDITAR] Ex.: "Reservas até quarta-feira às 18h". Vazio = orientar a consultar.
    prazoReserva: "",
    imagens: ["assets/img/pao-forma.webp", "assets/img/pao-caseiro.webp", "assets/img/massa-maos.webp"],
  },

  /* -------------------------------------------------------------- CATEGORIAS */
  categorias: [
    { id: "fritos",  nome: "Salgados fritos",  descricao: "Crocantes por fora, macios por dentro. Perfeitos para festas e lanches.", imagem: "assets/img/coxinha.webp" },
    { id: "assados", nome: "Salgados assados", descricao: "Massas leves e douradas, recheios generosos e sabor de forno caseiro.",     imagem: "assets/img/empadinha.webp" },
    { id: "tortas",  nome: "Tortas",           descricao: "Tortas caseiras que reúnem a família em volta da mesa.",                   imagem: "assets/img/torta-frango.webp" },
    { id: "pudins",  nome: "Pudins",           descricao: "Cremosos, lisinhos e com aquela calda de caramelo brilhante.",            imagem: "assets/img/pudim.webp" },
    { id: "paes",    nome: "Pães caseiros",    descricao: "Produzidos exclusivamente às quintas-feiras. Reserve o seu!",              imagem: "assets/img/pao-forma.webp" },
  ],

  /* ---------------------------------------------------------------- PRODUTOS
     Produtos e sabores abaixo são EXEMPLOS editáveis.  [EDITAR]
     id        → identificador único, sem espaços
     categoria → um dos ids de "categorias"
     preco     → número ou null (“Consulte o valor”)
     unidade   → texto exibido após o preço (ex.: "unidade", "cento", "inteiro")
     sabores   → lista de sabores ou [] quando não houver opções
     atalhos   → botões de quantidade rápida (úteis para salgados de festa)
  -------------------------------------------------------------------------- */
  produtos: [
    { id: "coxinha", categoria: "fritos", nome: "Coxinha", descricao: "Massa macia, recheio cremoso e casquinha dourada e crocante.", preco: null, unidade: "unidade", sabores: ["Frango", "Frango com requeijão"], imagem: "assets/img/coxinha.webp", atalhos: [10, 25, 50] },
    { id: "risole", categoria: "fritos", nome: "Risole", descricao: "Massa fininha, empanado sequinho e recheio bem temperado.", preco: null, unidade: "unidade", sabores: ["Carne", "Presunto e queijo"], imagem: "assets/img/risole.webp", atalhos: [10, 25, 50] },
    { id: "bolinha-queijo", categoria: "fritos", nome: "Bolinha de queijo", descricao: "Recheio de queijo que derrete a cada mordida.", preco: null, unidade: "unidade", sabores: [], imagem: "assets/img/salgados-bandeja.webp", atalhos: [10, 25, 50] },
    { id: "quibe", categoria: "fritos", nome: "Quibe", descricao: "Trigo e carne bem temperados, com hortelã e toque caseiro.", preco: null, unidade: "unidade", sabores: [], imagem: "assets/img/quibe.webp", atalhos: [10, 25, 50] },
    { id: "enroladinho", categoria: "fritos", nome: "Enroladinho", descricao: "Salsicha envolvida em massa macia e frita na hora certa.", preco: null, unidade: "unidade", sabores: [], imagem: "assets/img/enroladinho.webp", atalhos: [10, 25, 50] },

    { id: "esfiha", categoria: "assados", nome: "Esfiha", descricao: "Massa fofinha assada no ponto, com recheio farto.", preco: null, unidade: "unidade", sabores: ["Carne", "Frango", "Queijo"], imagem: "assets/img/esfiha.webp", atalhos: [10, 25, 50] },
    { id: "empadinha", categoria: "assados", nome: "Empadinha", descricao: "Massa amanteigada que desmancha na boca.", preco: null, unidade: "unidade", sabores: ["Frango", "Palmito"], imagem: "assets/img/empadinha.webp", atalhos: [10, 25, 50] },
    { id: "enroladinho-assado", categoria: "assados", nome: "Enroladinho assado", descricao: "Versão assada, leve e douradinha do clássico enroladinho.", preco: null, unidade: "unidade", sabores: [], imagem: "assets/img/enroladinho-assado.webp", atalhos: [10, 25, 50] },
    { id: "mini-pizza", categoria: "assados", nome: "Mini pizza", descricao: "Massa caseira, molho de tomate e cobertura gratinada.", preco: null, unidade: "unidade", sabores: ["Muçarela", "Calabresa"], imagem: "assets/img/mini-pizza.webp", atalhos: [10, 25, 50] },

    { id: "torta-frango", categoria: "tortas", nome: "Torta de frango", descricao: "Frango desfiado e cremoso sob uma massa dourada e macia.", preco: null, unidade: "inteira", sabores: [], imagem: "assets/img/torta-frango.webp" },
    { id: "torta-salgada", categoria: "tortas", nome: "Torta salgada caseira", descricao: "Receita de família, perfeita para o almoço ou o café da tarde.", preco: null, unidade: "inteira", sabores: [], imagem: "assets/img/torta-trelica.webp" },

    { id: "pudim", categoria: "pudins", nome: "Pudim tradicional", descricao: "De leite condensado, lisinho, cremoso e com calda de caramelo.", preco: null, unidade: "inteiro", sabores: [], imagem: "assets/img/pudim.webp" },

    { id: "pao-caseiro", categoria: "paes", nome: "Pão caseiro tradicional", descricao: "Feito às quintas-feiras: casquinha dourada e miolo macio. Somente por reserva.", preco: null, unidade: "unidade", sabores: [], imagem: "assets/img/pao-forma.webp", soQuinta: true },
  ],

  /* ----------------------------------------------------------------- GALERIA */
  galeria: [
    { imagem: "assets/img/salgados-bandeja.webp", legenda: "Salgados fresquinhos", tag: "Salgados" },
    { imagem: "assets/img/pudim-fatia.webp",      legenda: "Pudim de leite condensado", tag: "Pudins" },
    { imagem: "assets/img/massa-maos.webp",       legenda: "Bastidores: massa sovada à mão", tag: "Bastidores" },
    { imagem: "assets/img/torta-frango.webp",     legenda: "Tortas caseiras", tag: "Tortas" },
    { imagem: "assets/img/pao-fatiado.webp",      legenda: "Pão da quinta", tag: "Pães" },
    { imagem: "assets/img/esfiha-fechada.webp",   legenda: "Esfihas assadas", tag: "Salgados" },
    { imagem: "assets/img/paezinhos.webp",        legenda: "Fornada saindo", tag: "Bastidores" },
    { imagem: "assets/img/pudim-individual.webp", legenda: "Pudim para ocasiões especiais", tag: "Encomendas" },
    { imagem: "assets/img/quibe.webp",            legenda: "Quibes dourados", tag: "Salgados" },
    { imagem: "assets/img/paes-cesta.webp",       legenda: "Pães para a mesa da família", tag: "Pães" },
  ],

  /* -------------------------------------------------------------- INSTAGRAM */
  instagramFotos: [
    "assets/img/coxinha.webp", "assets/img/pudim.webp", "assets/img/pao-rustico.webp",
    "assets/img/empadinha.webp", "assets/img/massa-maos.webp", "assets/img/torta-frango.webp",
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
