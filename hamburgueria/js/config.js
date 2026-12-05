/* =====================================================================
   CONFIGURAÇÃO DO CARDÁPIO
   ---------------------------------------------------------------------
   Este é o ÚNICO arquivo que você precisa editar para personalizar a
   loja: nome, telefone, horários, taxa de entrega, categorias,
   produtos, preços, adicionais e formas de pagamento.

   Dicas:
   - Preços usam ponto como separador decimal: 32.9 = R$ 32,90.
   - Para esconder um produto sem apagá-lo, use  disponivel: false
   - As imagens ficam em img/produtos/ (formato 4:3, ~720x540 px).
   ===================================================================== */

window.CARDAPIO_CONFIG = {
  loja: {
    nome: "Brasa Negra",
    subtitulo: "Hamburgueria Artesanal",
    descricao: "Blends de 160 g moídos na casa, pão brioche selado na manteiga e molhos autorais. Feito na brasa, do nosso jeito.",
    saudacao: "Olá! Bateu a fome? 👋", // aparece no topo, acima do nome
    // WhatsApp que RECEBE os pedidos: código do país + DDD + número, só dígitos.
    whatsapp: "5511999999999",
    // Telefone exibido no cabeçalho (apenas visual).
    telefoneExibicao: "(11) 99999-9999",
    endereco: "Rua das Brasas, 123 · Centro · São Paulo/SP",
    instagram: "brasanegra.demo", // sem @. Deixe "" para ocultar.
    logo: "img/logo.svg",
    banner: "img/banner.jpg",
    tempoEntrega: "40–60 min",
    tempoRetirada: "20–30 min",
    pedidoMinimo: 20.0, // valor mínimo dos produtos (sem a taxa). Use 0 para desativar.
    fusoHorario: "America/Sao_Paulo",
  },

  /* Horários de atendimento.
     0 = domingo, 1 = segunda ... 6 = sábado.
     Cada dia aceita um ou mais intervalos ["HH:MM", "HH:MM"].
     Intervalos que passam da meia-noite funcionam: ["18:00", "02:00"].
     Dia fechado: [] (lista vazia). */
  horarios: {
    0: [["18:00", "23:30"]],
    1: [],
    2: [["18:00", "23:00"]],
    3: [["18:00", "23:00"]],
    4: [["18:00", "23:00"]],
    5: [["18:00", "00:30"]],
    6: [["12:00", "15:00"], ["18:00", "00:30"]],
  },

  /* Se false, o botão de finalizar fica bloqueado fora do horário.
     Na demonstração fica true para que tudo possa ser testado a qualquer hora;
     o cliente apenas vê um aviso de que a loja está fechada. */
  aceitarPedidosFechado: true,

  entrega: {
    // Taxa fixa usada quando a lista de bairros abaixo estiver vazia.
    taxaFixa: 7.0,
    // Entrega grátis a partir deste subtotal (0 = desativado).
    gratisAcimaDe: 0,
    /* Taxa por bairro (opcional). Se preencher, o cliente escolhe o bairro
       numa lista e a taxa é aplicada automaticamente. Exemplo:
       bairros: [
         { nome: "Centro", taxa: 5 },
         { nome: "Jardim América", taxa: 8 },
       ],
    */
    bairros: [
      { nome: "Centro", taxa: 5.0 },
      { nome: "Vila Nova", taxa: 7.0 },
      { nome: "Jardim América", taxa: 8.0 },
      { nome: "Bela Vista", taxa: 9.0 },
      { nome: "Parque das Flores", taxa: 12.0 },
    ],
    permitirRetirada: true,
  },

  pagamento: {
    pix: true,
    cartao: true, // cartão na entrega (maquininha)
    dinheiro: true,
    chavePix: "pedidos@brasanegra.demo", // aparece na mensagem quando o cliente escolhe Pix
    bandeiras: "Visa, Master, Elo, Hipercard e VR/Alelo",
  },

  /* Grupos de adicionais reutilizáveis.
     min: quantidade mínima de escolhas (1 = obrigatório)
     max: quantidade máxima de escolhas
     tipo: "unico" (escolhe 1, botão de rádio) ou "multiplo" (caixas de seleção)
     Cada opção: { nome, preco } — preco 0 = sem custo extra. */
  gruposAdicionais: {
    ponto: {
      titulo: "Ponto da carne",
      tipo: "unico",
      min: 1,
      max: 1,
      opcoes: [
        { nome: "Ao ponto", preco: 0 },
        { nome: "Ao ponto para mal", preco: 0 },
        { nome: "Ao ponto para bem", preco: 0 },
        { nome: "Bem passado", preco: 0 },
      ],
    },
    extras: {
      titulo: "Turbine seu burger",
      tipo: "multiplo",
      min: 0,
      max: 6,
      opcoes: [
        { nome: "Blend extra 160 g", preco: 12.0 },
        { nome: "Bacon crocante", preco: 6.0 },
        { nome: "Cheddar inglês", preco: 4.5 },
        { nome: "Queijo prato", preco: 4.0 },
        { nome: "Ovo caipira", preco: 3.5 },
        { nome: "Cebola caramelizada", preco: 4.0 },
        { nome: "Picles da casa", preco: 2.5 },
        { nome: "Jalapeño", preco: 3.0 },
      ],
    },
    molhos: {
      titulo: "Molho extra",
      tipo: "multiplo",
      min: 0,
      max: 3,
      opcoes: [
        { nome: "Maionese defumada", preco: 3.0 },
        { nome: "Barbecue da casa", preco: 3.0 },
        { nome: "Cheddar cremoso", preco: 4.0 },
        { nome: "Aioli de alho assado", preco: 3.0 },
      ],
    },
    pao: {
      titulo: "Escolha o pão",
      tipo: "unico",
      min: 1,
      max: 1,
      opcoes: [
        { nome: "Brioche", preco: 0 },
        { nome: "Australiano", preco: 0 },
        { nome: "Sem glúten", preco: 5.0 },
      ],
    },
    bebidaCombo: {
      titulo: "Bebida do combo",
      tipo: "unico",
      min: 1,
      max: 1,
      opcoes: [
        { nome: "Refrigerante lata", preco: 0 },
        { nome: "Refrigerante zero lata", preco: 0 },
        { nome: "Limonada da casa 400 ml", preco: 4.0 },
        { nome: "Suco natural 400 ml", preco: 5.0 },
      ],
    },
    batataCombo: {
      titulo: "Batata do combo",
      tipo: "unico",
      min: 1,
      max: 1,
      opcoes: [
        { nome: "Batata rústica", preco: 0 },
        { nome: "Batata com parmesão", preco: 4.0 },
        { nome: "Onion rings", preco: 5.0 },
      ],
    },
    coberturaBatata: {
      titulo: "Cobertura extra",
      tipo: "multiplo",
      min: 0,
      max: 3,
      opcoes: [
        { nome: "Cheddar cremoso", preco: 5.0 },
        { nome: "Bacon em cubos", preco: 6.0 },
        { nome: "Parmesão ralado", preco: 4.0 },
      ],
    },
    refriSabor: {
      titulo: "Sabor",
      tipo: "unico",
      min: 1,
      max: 1,
      opcoes: [
        { nome: "Cola", preco: 0 },
        { nome: "Cola zero", preco: 0 },
        { nome: "Guaraná", preco: 0 },
        { nome: "Laranja", preco: 0 },
      ],
    },
    milkshakeSabor: {
      titulo: "Sabor",
      tipo: "unico",
      min: 1,
      max: 1,
      opcoes: [
        { nome: "Chocolate com biscoito", preco: 0 },
        { nome: "Doce de leite", preco: 0 },
        { nome: "Morango", preco: 0 },
        { nome: "Ovomaltine", preco: 2.0 },
      ],
    },
    aguaTipo: {
      titulo: "Tipo",
      tipo: "unico",
      min: 1,
      max: 1,
      opcoes: [
        { nome: "Sem gás", preco: 0 },
        { nome: "Com gás", preco: 0.5 },
      ],
    },
    gelo: {
      titulo: "Preferência",
      tipo: "unico",
      min: 0,
      max: 1,
      opcoes: [
        { nome: "Com gelo", preco: 0 },
        { nome: "Sem gelo", preco: 0 },
      ],
    },
  },

  /* Banners do topo (passam sozinhos, como um carrossel).
     titulo + destaque (o destaque aparece em letra cursiva).
     produto: id de um produto (o botão abre o produto) ou vazio (o botão leva ao cardápio). */
  banners: [
    {
      selo: "Artesanal · Na brasa",
      titulo: "Burger artesanal",
      destaque: "feito na brasa",
      texto: "Blend de 160 g moído na casa e pão brioche selado na manteiga.",
      botao: "Ver cardápio",
      produto: "",
      imagem: "img/banner.jpg",
    },
    {
      selo: "Novidade",
      titulo: "Smash Duplo",
      destaque: "crosta caramelizada",
      texto: "Dois smash de 90 g, duplo cheddar e molho especial.",
      botao: "Quero esse",
      produto: "smash-duplo",
      imagem: "img/produtos/smash-duplo.jpg",
    },
    {
      selo: "Combo",
      titulo: "Combo da Casa",
      destaque: "burger + batata + bebida",
      texto: "O Clássico Cheddar com batata rústica e bebida.",
      botao: "Pedir combo",
      produto: "combo-casa",
      imagem: "img/produtos/combo-casa.jpg",
    },
  ],

  /* Faixa de oferta no meio do cardápio (deixe null para ocultar).
     Se o produto tiver precoAntigo, o desconto em % é calculado sozinho. */
  oferta: {
    selo: "Oferta da casa",
    titulo: "Combo da Casa",
    texto: "Clássico Cheddar + batata rústica + bebida",
    produto: "combo-casa",
    imagem: "img/produtos/combo-casa.jpg",
  },

  /* Diferenciais mostrados no topo (computador) e no rodapé.
     icone: folha, fogo, moto, cartao, relogio ou whatsapp */
  diferenciais: [
    { icone: "folha", texto: "Ingredientes frescos" },
    { icone: "fogo", texto: "Feito na hora" },
    { icone: "moto", texto: "Entrega ou retirada" },
    { icone: "cartao", texto: "Pague na entrega" },
  ],

  /* Categorias, na ordem em que aparecem.
     imagem: foto redonda do atalho de categoria. */
  categorias: [
    { id: "burgers", nome: "Hambúrgueres", curto: "Burgers", imagem: "img/produtos/classico-cheddar.jpg" },
    { id: "combos", nome: "Combos", curto: "Combos", imagem: "img/produtos/combo-smash.jpg" },
    { id: "porcoes", nome: "Porções", curto: "Porções", imagem: "img/produtos/batata-rustica.jpg" },
    { id: "bebidas", nome: "Bebidas", curto: "Bebidas", imagem: "img/produtos/milkshake.jpg" },
  ],

  /* Produtos.
     categoria: id de uma categoria acima
     adicionais: lista de ids de gruposAdicionais
     selo: texto curto opcional ("Mais pedido", "Novo", "Picante"...)
     precoAntigo: opcional, mostra o preço riscado */
  produtos: [
    // ---------------- HAMBÚRGUERES ----------------
    {
      id: "classico-cheddar",
      categoria: "burgers",
      nome: "Clássico Cheddar",
      descricao: "Blend bovino 160 g, cheddar inglês derretido, cebola roxa, alface, tomate e maionese da casa no brioche.",
      preco: 32.9,
      imagem: "img/produtos/classico-cheddar.jpg",
      selo: "Mais pedido",
      adicionais: ["ponto", "pao", "extras", "molhos"],
    },
    {
      id: "smash-duplo",
      categoria: "burgers",
      nome: "Smash Duplo",
      descricao: "Dois smash de 90 g com crosta caramelizada, duplo cheddar americano, picles e molho especial.",
      preco: 34.9,
      imagem: "img/produtos/smash-duplo.jpg",
      selo: "Novo",
      adicionais: ["pao", "extras", "molhos"],
    },
    {
      id: "duplo-bacon",
      categoria: "burgers",
      nome: "Duplo Bacon Supremo",
      descricao: "Dois blends de 160 g, bacon defumado em tiras, cheddar, cebola caramelizada e maionese defumada.",
      preco: 44.9,
      imagem: "img/produtos/duplo-bacon.jpg",
      adicionais: ["ponto", "pao", "extras", "molhos"],
    },
    {
      id: "bbq-bacon",
      categoria: "burgers",
      nome: "BBQ Bacon",
      descricao: "Blend 160 g, bacon crocante, queijo prato, alface, tomate e barbecue artesanal defumado.",
      preco: 36.9,
      imagem: "img/produtos/bbq-bacon.jpg",
      adicionais: ["ponto", "pao", "extras", "molhos"],
    },
    {
      id: "monstro-triplo",
      categoria: "burgers",
      nome: "Monstro Triplo",
      descricao: "Três blends de 160 g, triplo cheddar, bacon e cebola crispy. Para quem chega com fome de verdade.",
      preco: 54.9,
      precoAntigo: 59.9,
      imagem: "img/produtos/monstro-triplo.jpg",
      selo: "Desafio",
      adicionais: ["ponto", "pao", "extras", "molhos"],
    },
    {
      id: "black-trufado",
      categoria: "burgers",
      nome: "Black Trufado",
      descricao: "Pão australiano, blend de costela 180 g, queijo brie, rúcula e maionese trufada.",
      preco: 42.9,
      imagem: "img/produtos/black-trufado.jpg",
      adicionais: ["ponto", "extras", "molhos"],
    },
    {
      id: "cheese-salada",
      categoria: "burgers",
      nome: "Cheese Salada",
      descricao: "Blend 160 g, queijo prato, alface americana, tomate, cebola roxa e maionese verde.",
      preco: 29.9,
      imagem: "img/produtos/cheese-salada.jpg",
      adicionais: ["ponto", "pao", "extras", "molhos"],
    },
    {
      id: "crispy-chicken",
      categoria: "burgers",
      nome: "Crispy Chicken",
      descricao: "Sobrecoxa empanada na farinha panko, coleslaw, picles e molho picante cremoso.",
      preco: 31.9,
      imagem: "img/produtos/crispy-chicken.jpg",
      selo: "Picante",
      adicionais: ["pao", "extras", "molhos"],
    },
    {
      id: "veggie-verde",
      categoria: "burgers",
      nome: "Veggie Verde",
      descricao: "Burger de grão-de-bico e cogumelos, guacamole, tomate assado e rúcula. 100% vegetariano.",
      preco: 33.9,
      imagem: "img/produtos/veggie-verde.jpg",
      selo: "Vegetariano",
      adicionais: ["pao", "molhos"],
    },

    // ---------------- COMBOS ----------------
    {
      id: "combo-casa",
      categoria: "combos",
      nome: "Combo da Casa",
      descricao: "Clássico Cheddar + batata rústica + bebida. O favorito da galera.",
      preco: 44.9,
      precoAntigo: 51.8,
      imagem: "img/produtos/combo-casa.jpg",
      selo: "Economize",
      adicionais: ["ponto", "batataCombo", "bebidaCombo", "extras"],
    },
    {
      id: "combo-smash",
      categoria: "combos",
      nome: "Combo Smash",
      descricao: "Smash Duplo + batata rústica + bebida.",
      preco: 46.9,
      imagem: "img/produtos/combo-smash.jpg",
      adicionais: ["batataCombo", "bebidaCombo", "extras"],
    },
    {
      id: "combo-bacon",
      categoria: "combos",
      nome: "Combo Bacon Lovers",
      descricao: "Duplo Bacon Supremo + batata com cheddar e bacon + bebida.",
      preco: 59.9,
      imagem: "img/produtos/combo-bacon.jpg",
      adicionais: ["ponto", "bebidaCombo", "extras"],
    },
    {
      id: "combo-black",
      categoria: "combos",
      nome: "Combo Black",
      descricao: "Black Trufado + batata com parmesão + bebida.",
      preco: 57.9,
      imagem: "img/produtos/combo-black.jpg",
      adicionais: ["ponto", "bebidaCombo", "extras"],
    },

    // ---------------- PORÇÕES ----------------
    {
      id: "batata-rustica",
      categoria: "porcoes",
      nome: "Batata Rústica",
      descricao: "Batatas cortadas na casa, fritas duas vezes, com páprica e sal de ervas. Serve 2 pessoas (400 g).",
      preco: 22.9,
      imagem: "img/produtos/batata-rustica.jpg",
      adicionais: ["coberturaBatata", "molhos"],
    },
    {
      id: "batata-parmesao",
      categoria: "porcoes",
      nome: "Batata com Parmesão",
      descricao: "Batata palito crocante, parmesão ralado na hora e salsinha. Acompanha aioli (400 g).",
      preco: 27.9,
      imagem: "img/produtos/batata-parmesao.jpg",
      adicionais: ["coberturaBatata", "molhos"],
    },
    {
      id: "batata-cheddar-bacon",
      categoria: "porcoes",
      nome: "Batata Cheddar & Bacon",
      descricao: "Batata palito coberta com cheddar cremoso e bacon em cubos (450 g).",
      preco: 32.9,
      imagem: "img/produtos/batata-cheddar-bacon.jpg",
      selo: "Mais pedido",
      adicionais: ["coberturaBatata", "molhos"],
    },
    {
      id: "onion-rings",
      categoria: "porcoes",
      nome: "Onion Rings",
      descricao: "Anéis de cebola empanados na cerveja, com molho barbecue (12 unidades).",
      preco: 26.9,
      imagem: "img/produtos/onion-rings.jpg",
      adicionais: ["molhos"],
    },
    {
      id: "tiras-frango",
      categoria: "porcoes",
      nome: "Tiras de Frango Crocantes",
      descricao: "Filé de frango empanado, crocante por fora e suculento por dentro. Acompanha molho da casa (400 g).",
      preco: 34.9,
      imagem: "img/produtos/tiras-frango.jpg",
      adicionais: ["molhos"],
    },

    // ---------------- BEBIDAS ----------------
    {
      id: "refrigerante",
      categoria: "bebidas",
      nome: "Refrigerante Lata",
      descricao: "350 ml, bem gelado.",
      preco: 7.0,
      imagem: "img/produtos/refrigerante.jpg",
      adicionais: ["refriSabor", "gelo"],
    },
    {
      id: "limonada",
      categoria: "bebidas",
      nome: "Limonada da Casa",
      descricao: "Limão-taiti, hortelã e açúcar de cana. 400 ml.",
      preco: 11.9,
      imagem: "img/produtos/limonada.jpg",
      adicionais: ["gelo"],
    },
    {
      id: "soda-italiana",
      categoria: "bebidas",
      nome: "Soda Italiana",
      descricao: "Água com gás, xarope de limão siciliano e hortelã. 400 ml.",
      preco: 13.9,
      imagem: "img/produtos/soda-italiana.jpg",
    },
    {
      id: "suco-laranja",
      categoria: "bebidas",
      nome: "Suco de Laranja",
      descricao: "Natural, espremido na hora. 400 ml.",
      preco: 12.9,
      imagem: "img/produtos/suco-laranja.jpg",
      adicionais: ["gelo"],
    },
    {
      id: "suco-maracuja",
      categoria: "bebidas",
      nome: "Suco de Maracujá",
      descricao: "Polpa natural batida na hora. 400 ml.",
      preco: 12.9,
      imagem: "img/produtos/suco-maracuja.jpg",
      adicionais: ["gelo"],
    },
    {
      id: "milkshake",
      categoria: "bebidas",
      nome: "Milkshake 500 ml",
      descricao: "Sorvete artesanal batido com leite e calda. Finalizado com chantilly.",
      preco: 21.9,
      imagem: "img/produtos/milkshake.jpg",
      selo: "Novo",
      adicionais: ["milkshakeSabor"],
    },
    {
      id: "chope",
      categoria: "bebidas",
      nome: "Chope Pilsen 500 ml",
      descricao: "Chope artesanal leve e refrescante. Venda proibida para menores de 18 anos.",
      preco: 16.9,
      imagem: "img/produtos/chope.jpg",
      selo: "+18",
    },
    {
      id: "agua",
      categoria: "bebidas",
      nome: "Água Mineral",
      descricao: "500 ml, com ou sem gás.",
      preco: 5.0,
      imagem: "img/produtos/agua.jpg",
      adicionais: ["aguaTipo"],
    },
  ],
};
