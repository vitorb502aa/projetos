/* ==========================================================================
   CLÍNICA NOVA PELE ESTÉTICA — ARQUIVO DE CONFIGURAÇÃO CENTRAL
   --------------------------------------------------------------------------
   Altere aqui nome, contatos, endereço, cores, procedimentos, depoimentos e
   perguntas. Conteúdo extraído de www.novapeleestetica.com.br.
   ========================================================================== */

window.ESSENZA_CONFIG = {
  /* true = mostra a faixa de "prévia" no topo. Mude para false ao publicar. */
  demo: true,
  demoText:
    "<strong>Prévia do novo site</strong> — proposta de layout para a Clínica Nova Pele Estética.",

  clinic: {
    name: "Nova Pele",
    fullName: "Clínica Nova Pele Estética",
    descriptor: "Estética",
    slogan: "Cuidados com a pele em Formiga/MG.",
    siteUrl: "https://www.novapeleestetica.com.br",

    whatsappNumber: "5537988082923",
    whatsappDisplay: "(37) 98808-2923",
    whatsappMessage:
      "Olá! Gostaria de mais informações sobre os procedimentos estéticos na Clínica Nova Pele Estética.",

    phoneDisplay: "(37) 98808-2923",
    email: "",

    // Deixe vazio para esconder o Instagram no rodapé.
    instagramHandle: "",
    instagramUrl: "",

    address: {
      street: "R. Dr. Teixeira Soares, 657",
      district: "São Geraldo",
      city: "Formiga",
      state: "MG",
      zip: "35576-178",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=R.+Dr.+Teixeira+Soares,+657+-+S%C3%A3o+Geraldo,+Formiga+-+MG,+35576-178",
    },

    hours: [{ days: "Atendimento com hora marcada", time: "Agende pelo WhatsApp" }],

    technicalLead: "Responsável técnica: Solange Lauth — Bacharel em Estética e Cosmética",
  },

  /* Paleta inspirada na marca: azul-marinho e rosé. */
  colors: {
    ivory: "#FFFBFA",
    sand: "#FBF0ED",
    beige: "#F4D6CF",
    taupe: "#8B9BB4",
    brown: "#2B5089",
    espresso: "#0E2747",
    gold: "#E7B3A8",
  },

  procedures: [
    {
      name: "Rejuvenescimento com Laser",
      category: "Laser",
      description:
        "Um dos melhores procedimentos para rejuvenescimento facial não cirúrgico. Promove renovação celular e estímulo do colágeno, combate flacidez e manchas, melhora a firmeza e atenua linhas e rugas de expressão. Pode ser aplicado na face, pescoço, colo, braços e mãos.",
    },
    {
      name: "Remoção de Micropigmentação a Laser",
      category: "Laser",
      description:
        "Remove a pigmentação indesejada da pele, como a micropigmentação de sobrancelhas. Procedimento seguro e eficaz, que requer cuidados no pós, como pomadas hidratantes e protetor solar na região.",
    },
    {
      name: "Remoção de Pequenas Tatuagens a Laser",
      category: "Laser",
      description:
        "Remove pequenas tatuagens de qualquer cor. É um procedimento seguro e eficaz que pode exigir mais de uma sessão.",
    },
    {
      name: "Procedimento das Mãos",
      category: "Laser",
      description:
        "Conjunto de procedimentos estéticos que melhoram a aparência das mãos, deixando-as mais jovens e bonitas, com o uso da aplicação a laser.",
    },
    {
      name: "Depilação a Laser",
      category: "Laser",
      description:
        "Remove os pelos indesejados de forma gradativa e permanente. Não agride a pele, combate a foliculite e deixa a pele lisa e sem manchas, com resultados duradouros.",
    },
    {
      name: "Peeling",
      category: "Pele",
      description:
        "Remove a camada superficial da pele com substâncias químicas seguras. Melhora a textura, reduz manchas e rugas e promove a renovação celular. O número de sessões varia conforme o tipo de peeling e o objetivo.",
    },
    {
      name: "Peeling de Verão + Máscara Rejuvenescedora",
      category: "Pele",
      description:
        "Ácidos suaves que renovam a pele e melhoram textura e luminosidade, com menos manchas após o sol. Com a Máscara Rejuvenescedora, a pele fica radiante, hidratada e revitalizada — ideal também antes da maquiagem.",
    },
    {
      name: "Microagulhamento",
      category: "Pele",
      description:
        "As microagulhas estimulam a produção de colágeno e elastina para melhorar a textura da pele e reduzir rugas. O número de sessões varia conforme o objetivo.",
    },
    {
      name: "Limpeza de Pele Gold",
      category: "Pele",
      description:
        "Limpeza, esfoliação, extração de cravos e espinhas e hidratação com produtos de alta qualidade e equipamentos modernos, para uma pele mais lisa, uniforme e bonita.",
    },
    {
      name: "Procedimentos para Melasma",
      category: "Pele",
      description:
        "Tratamento para as manchas marrons causadas pelo excesso de melanina, mais comuns nas mulheres, especialmente nas grávidas. Melhora a aparência da pele e previne o escurecimento das manchas.",
    },
    {
      name: "Eliminar Espinhas e Cravos",
      category: "Pele",
      description:
        "Trata a acne causada pela obstrução dos poros por óleo, células mortas e bactérias. Reduz a inflamação e ajuda a prevenir cicatrizes.",
    },
    {
      name: "Design de Sobrancelha",
      category: "Olhar",
      description:
        "Sobrancelhas mais definidas, harmoniosas e proporcionais ao rosto, com design pensado a partir do formato do rosto e dos olhos de cada cliente.",
    },
    {
      name: "Brow Lamination",
      category: "Olhar",
      description:
        "Laminação dos fios das sobrancelhas que alisa, levanta e modela, deixando-os alinhados e volumosos — sem micropigmentação ou maquiagem.",
    },
    {
      name: "Tingimento de Cílios",
      category: "Olhar",
      description:
        "Realça o olhar e cobre fios brancos com pigmento específico para cílios, deixando-os com aspecto mais volumoso, longo e hidratado.",
    },
    {
      name: "Spa Detox",
      category: "Bem-estar",
      description:
        "Desintoxicação corporal iônica que ajuda a eliminar toxinas, promove relaxamento, alivia o estresse e traz uma imensa sensação de bem-estar.",
    },
  ],

  /* Avaliações reais publicadas no Google (transcritas do site atual). */
  testimonials: [
    { name: "Ana Paula Rocha", text: "Excelente limpeza de pele e rotinas para tratamentos de pele como melasma, acnes e outros. Oferece oportunidade de adquirir produtos no local para associar ao tratamento." },
    { name: "Andressa Banks", text: "Excelente local… primeiro mundo mesmo… recebi um super atendimento… na verdade não só apenas simples procedimentos e sim um real tratamento de beleza. A proprietária tem inclusive formação superior em estética… Adorei e super recomendo… ganharam uma cliente. Custo-benefício também acaba valendo a pena." },
    { name: "Ana Carolina", text: "Amei o atendimento! Solange tem mãos de fada e é impecável a limpeza!" },
    { name: "Guilherme Albanez", text: "Muito atenciosos, gostei bastante do tratamento que fiz na clínica. Recomendo!" },
    { name: "Laixx Soares", text: "Atendimento de qualidade, profissional exemplar." },
    { name: "Linda Maria de Oliveira Bueno", text: "Atendimento excelente, informações claras e sempre bem orientada nos cuidados da pele. Gratidão sempre a Solange Lauth!" },
  ],

  faq: [
    {
      q: "Como faço para agendar um horário?",
      a: "O agendamento é feito pelo WhatsApp (37) 98808-2923. Toque em qualquer botão “Quero agendar um horário” do site e fale diretamente com a nossa equipe.",
    },
    {
      q: "Qual procedimento é indicado para mim?",
      a: "A indicação é feita na avaliação, considerando o seu tipo de pele, o seu objetivo e o histórico de cuidados. Assim, o procedimento é escolhido com segurança para o seu caso.",
    },
    {
      q: "O procedimento com laser é seguro? Dói?",
      a: "O laser é seguro e biocompatível com o organismo, não é invasivo e não causa cortes ou sangramento. A aplicação é feita com creme anestésico e óculos de proteção, para mais segurança e conforto.",
    },
    {
      q: "Quantas sessões são necessárias?",
      a: "Depende do procedimento e do objetivo. A remoção de tatuagens, por exemplo, pode exigir mais de uma sessão, assim como peelings e microagulhamento. O número de sessões é definido na avaliação.",
    },
    {
      q: "Preciso de cuidados depois do procedimento?",
      a: "Alguns procedimentos pedem cuidados no pós, como o uso de pomadas hidratantes e protetor solar. A clínica também oferece uma linha de dermocosméticos para continuar o cuidado em casa.",
    },
    {
      q: "Quais são as formas de pagamento?",
      a: "As formas de pagamento e condições de cada procedimento são informadas pela nossa equipe no WhatsApp ou na avaliação.",
    },
  ],
};
