/* ==========================================================================
   ESSENZA — ARQUIVO DE CONFIGURAÇÃO CENTRAL
   --------------------------------------------------------------------------
   Altere aqui nome, contatos, endereço, cores, procedimentos e perguntas.
   Nenhuma outra parte do código precisa ser editada para essas mudanças.

   ⚠ VERSÃO DEMONSTRATIVA: todos os dados abaixo são ILUSTRATIVOS.
     Substitua pelos dados reais da clínica e mude `demo` para false.
   ========================================================================== */

window.ESSENZA_CONFIG = {
  /* Exibe a faixa "versão demonstrativa" no topo e os avisos nos depoimentos.
     Mude para false quando os dados reais forem inseridos. */
  demo: true,

  clinic: {
    name: "Essenza",
    fullName: "Essenza Estética Avançada",
    descriptor: "Estética Avançada",
    slogan: "Beleza natural, cuidado individual.",
    siteUrl: "https://www.essenzaestetica.com.br", // ilustrativo

    // WhatsApp: apenas números, com DDI (55) + DDD + número.
    whatsappNumber: "5511900000000", // ilustrativo
    whatsappDisplay: "(11) 90000-0000", // ilustrativo
    whatsappMessage:
      "Olá! Vim pelo site da Essenza e gostaria de agendar uma avaliação.",

    phoneDisplay: "(11) 3000-0000", // ilustrativo
    email: "contato@essenzaestetica.com.br", // ilustrativo

    instagramHandle: "@essenza.estetica", // ilustrativo
    instagramUrl: "https://instagram.com/", // ilustrativo

    address: {
      street: "Rua das Magnólias, 000 — Sala 00", // ilustrativo
      district: "Jardins",
      city: "São Paulo",
      state: "SP",
      zip: "00000-000",
      mapsUrl: "https://maps.google.com/?q=Jardins+Sao+Paulo",
    },

    hours: [
      { days: "Segunda a sexta", time: "9h às 20h" },
      { days: "Sábado", time: "9h às 14h" },
      { days: "Domingo e feriados", time: "Fechado" },
    ],

    // Responsável técnico (exigência comum para clínicas). Ilustrativo.
    technicalLead: "Responsável técnico: [Nome do profissional] — [Registro profissional]",
  },

  /* Paleta da marca. Os valores alimentam as variáveis CSS do site. */
  colors: {
    ivory: "#FAF7F2",   // fundo principal (off-white)
    sand: "#F1EAE0",    // fundo secundário (bege claro)
    beige: "#E3D5C3",   // bege
    taupe: "#A38C78",   // marrom acinzentado
    brown: "#6B5343",   // marrom suave
    espresso: "#2F251E",// texto e fundos escuros
    gold: "#B6935F",    // dourado discreto
  },

  /* Procedimentos exibidos nos cards.
     `image` aponta para assets/img. `message` personaliza o WhatsApp. */
  procedures: [
    {
      name: "Limpeza de pele",
      category: "Facial",
      description:
        "Higienização profunda, extração cuidadosa e hidratação para uma pele mais uniforme, leve e luminosa.",
      image: "assets/img/limpeza-de-pele.webp",
      alt: "Profissional aplicando máscara facial com pincel em cliente deitada",
    },
    {
      name: "Harmonização facial",
      category: "Facial",
      description:
        "Planejamento individual para valorizar proporções e traços com naturalidade, respeitando a sua identidade.",
      image: "assets/img/harmonizacao-facial.webp",
      alt: "Cliente relaxada recebendo procedimento facial com luvas e touca",
    },
    {
      name: "Bioestimuladores de colágeno",
      category: "Rejuvenescimento",
      description:
        "Estímulo da produção natural de colágeno para melhorar firmeza, textura e qualidade da pele ao longo do tempo.",
      image: "assets/img/bioestimuladores.webp",
      alt: "Mãos de profissional realizando massagem facial",
    },
    {
      name: "Depilação a laser",
      category: "Corporal",
      description:
        "Tecnologia para redução progressiva dos pelos, com protocolo ajustado ao seu tipo de pele e de pelo.",
      image: "assets/img/depilacao-laser.webp",
      alt: "Embalagem minimalista de creme sobre tecido de linho claro",
    },
    {
      name: "Tratamentos corporais",
      category: "Corporal",
      description:
        "Protocolos para contorno, firmeza e bem-estar, combinando técnicas manuais e tecnologias específicas.",
      image: "assets/img/tratamentos-corporais.webp",
      alt: "Pedras quentes alinhadas sobre as costas em ambiente de spa",
    },
    {
      name: "Rejuvenescimento facial",
      category: "Rejuvenescimento",
      description:
        "Abordagem combinada para suavizar sinais do tempo e devolver viço, sempre com resultado natural.",
      image: "assets/img/rejuvenescimento.webp",
      alt: "Cliente de olhos fechados com máscara facial hidratante",
    },
  ],

  /* Perguntas frequentes (FAQ). */
  faq: [
    {
      q: "Como funciona a avaliação?",
      a: "A avaliação é um encontro individual com nossa equipe. Conversamos sobre seus objetivos, histórico de saúde e rotina, analisamos sua pele ou região de interesse e, a partir disso, indicamos os tratamentos mais adequados para você — sem compromisso de realizar o procedimento no mesmo dia.",
    },
    {
      q: "Como faço para agendar?",
      a: "O agendamento é feito pelo WhatsApp. Basta tocar em qualquer botão “Agendar avaliação” do site: nossa equipe responde, confirma o melhor dia e horário e envia as orientações para a sua visita.",
    },
    {
      q: "Quais procedimentos são indicados para mim?",
      a: "Cada pessoa tem necessidades diferentes. Por isso, só indicamos procedimentos após a avaliação individual, considerando seu tipo de pele, expectativas e eventuais contraindicações. Nosso compromisso é com resultados naturais e com a sua segurança.",
    },
    {
      q: "Quanto tempo dura cada atendimento?",
      a: "Depende do procedimento. Em geral, a avaliação leva cerca de 40 minutos, e as sessões variam entre 30 minutos e 2 horas. O tempo estimado e a quantidade de sessões são informados no seu planejamento personalizado.",
    },
    {
      q: "Quais são as formas de pagamento?",
      a: "Aceitamos Pix, cartões de débito e crédito — com possibilidade de parcelamento — e dinheiro. As condições específicas de cada protocolo são apresentadas após a avaliação.",
    },
    {
      q: "Preciso de algum preparo antes da sessão?",
      a: "Alguns procedimentos pedem cuidados prévios, como evitar exposição solar ou suspender determinados ativos. Todas as orientações são enviadas com antecedência pela nossa equipe após o agendamento.",
    },
  ],
};
