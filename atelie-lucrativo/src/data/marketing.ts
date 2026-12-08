// Gerador de textos por modelos (sem IA externa). Combina estruturas diferentes
// com o tom escolhido. Nunca inventa avaliações, escassez, promoções ou números:
// só usa o que a artesã informou.
export type Tone = "carinhoso" | "profissional" | "persuasivo" | "informal" | "delicado" | "objetivo";
export const TONES: { value: Tone; label: string }[] = [
  { value: "carinhoso", label: "Carinhoso" }, { value: "profissional", label: "Profissional" }, { value: "persuasivo", label: "Persuasivo" },
  { value: "informal", label: "Informal" }, { value: "delicado", label: "Delicado" }, { value: "objetivo", label: "Objetivo" },
];

export type ContentType = "legenda" | "stories" | "whatsapp" | "lancamento" | "encomendas_abertas" | "apresentacao" | "orcamento" | "lembrete_pagamento" | "confirmacao" | "pedido_pronto" | "pos_venda" | "avaliacao" | "data_comemorativa";
export const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: "legenda", label: "Legenda para Instagram" }, { value: "stories", label: "Texto para Stories" }, { value: "whatsapp", label: "Mensagem para WhatsApp" },
  { value: "lancamento", label: "Divulgação de lançamento" }, { value: "encomendas_abertas", label: "Encomendas abertas" }, { value: "apresentacao", label: "Apresentação de produto" },
  { value: "orcamento", label: "Mensagem de orçamento" }, { value: "lembrete_pagamento", label: "Lembrete de pagamento" }, { value: "confirmacao", label: "Confirmação de encomenda" },
  { value: "pedido_pronto", label: "Aviso de pedido pronto" }, { value: "pos_venda", label: "Mensagem de pós-venda" }, { value: "avaliacao", label: "Solicitação de avaliação" },
  { value: "data_comemorativa", label: "Data comemorativa" },
];

export type GenInput = {
  produto?: string; artesanato?: string; tema?: string; preco?: string; caracteristicas?: string; publico?: string;
  objetivo?: string; cta?: string; prazo?: string; atelie?: string; cliente?: string; data?: string; link?: string;
};

const TONE: Record<Tone, { open: string[]; adj: string[]; close: string[]; greet: string; thanks: string }> = {
  carinhoso: { open: ["Feito com muito carinho, ponto por ponto.", "Tem coisa mais gostosa que receber algo feito à mão?", "Cada detalhe foi pensado com amor."], adj: ["delicado", "aconchegante", "cheio de afeto"], close: ["Vou amar fazer o seu.", "Me chama que a gente conversa com calma.", "Será um prazer criar para você."], greet: "Oi", thanks: "Obrigada pelo carinho" },
  profissional: { open: ["Peça artesanal com acabamento cuidadoso.", "Produção artesanal com materiais selecionados.", "Qualidade e cuidado em cada etapa."], adj: ["bem-acabado", "durável", "feito sob medida"], close: ["Entre em contato para mais informações.", "Envie uma mensagem para consultar disponibilidade.", "Estou à disposição para atender você."], greet: "Olá", thanks: "Agradeço a confiança" },
  persuasivo: { open: ["Imagine receber uma peça única, feita só para você.", "Um presente que ninguém mais vai ter igual.", "Quando é feito à mão, a diferença aparece."], adj: ["único", "especial", "inesquecível"], close: ["Reserve a sua data agora mesmo.", "Chame no WhatsApp e garanta a sua encomenda.", "Não deixe para a última hora: fale comigo hoje."], greet: "Olá", thanks: "Obrigada pela confiança" },
  informal: { open: ["Olha só o que saiu do ateliê!", "Gente, fiquei apaixonada por essa!", "Saiu do forno, quer dizer, da agulha!"], adj: ["lindo", "fofo", "caprichado"], close: ["Bora encomendar o seu?", "Me chama no direct ou no zap!", "Quer um igual? É só chamar!"], greet: "Oi", thanks: "Valeu demais" },
  delicado: { open: ["Delicadeza em forma de ponto e linha.", "Pequenos detalhes que fazem toda a diferença.", "Suave como um abraço."], adj: ["suave", "delicado", "encantador"], close: ["Será um prazer bordar essa história com você.", "Escreva para mim e conversamos com calma.", "Fico à disposição para criar o seu."], greet: "Olá", thanks: "Obrigada de coração" },
  objetivo: { open: ["Peça artesanal disponível.", "Feito à mão, sob encomenda.", "Confira os detalhes."], adj: ["artesanal", "personalizável", "feito à mão"], close: ["Peça pelo WhatsApp.", "Envie mensagem para encomendar.", "Consulte disponibilidade."], greet: "Olá", thanks: "Obrigada" },
};

const pick = <T,>(arr: T[], i: number) => arr[((i % arr.length) + arr.length) % arr.length];
const join = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join("\n\n");

function details(v: GenInput) {
  return [
    v.caracteristicas && `${capital(v.caracteristicas.trim())}${/[.!?]$/.test(v.caracteristicas.trim()) ? "" : "."}`,
    v.tema && `Tema: ${v.tema}.`,
    v.preco && `Valor: ${v.preco}.`,
    v.prazo && `Prazo de produção: ${v.prazo}.`,
  ].filter(Boolean).join("\n");
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const produto = (v: GenInput) => v.produto?.trim() || (v.artesanato ? `peça de ${v.artesanato.toLowerCase()}` : "peça artesanal");
const tags = (v: GenInput) => {
  const base = ["feitoamao", "artesanato", ...(v.artesanato ? [v.artesanato.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "")] : []), ...(v.tema ? [v.tema.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "")] : [])];
  return Array.from(new Set(base)).map((t) => `#${t}`).join(" ");
};

type Builder = (v: GenInput, t: (typeof TONE)[Tone], i: number) => string;

const BUILDERS: Record<ContentType, Builder[]> = {
  legenda: [
    (v, t, i) => join(pick(t.open, i), `${capital(produto(v))} ${pick(t.adj, i)}${v.publico ? `, pensado para ${v.publico}` : ""}.`, details(v), v.cta || pick(t.close, i), tags(v)),
    (v, t, i) => join(`${capital(produto(v))}${v.tema ? ` no tema ${v.tema}` : ""}.`, `Cada ponto feito à mão para ficar ${pick(t.adj, i + 1)}.`, details(v), v.cta || pick(t.close, i + 1), tags(v)),
    (v, t, i) => join(`Por trás de cada ${produto(v).toLowerCase()} existem horas de dedicação e escolha cuidadosa de materiais.`, pick(t.open, i + 2), details(v), v.cta || pick(t.close, i + 2), tags(v)),
    (v, t, i) => join(`${v.publico ? `Para ${v.publico}: ` : ""}${produto(v)} ${pick(t.adj, i + 2)}, do jeitinho que você imaginou.`, v.objetivo && capital(v.objetivo), details(v), v.cta || pick(t.close, i), tags(v)),
  ],
  stories: [
    (v, t, i) => join(pick(t.open, i), `${capital(produto(v))} ✦ ${v.preco ? v.preco : "consulte o valor"}`, v.cta || "Responda este story para encomendar."),
    (v, _t, i) => join(`Novidade no ateliê: ${produto(v)}${v.tema ? ` (${v.tema})` : ""}.`, v.prazo ? `Produção em ${v.prazo}.` : null, v.cta || pick(["Toque no link para ver mais.", "Me chama no direct.", "Responde aqui que eu te conto tudo."], i)),
    (v, t, i) => join(`Você prefere esta ${produto(v).toLowerCase()} assim ou em outra cor?`, `Me conta na enquete!`, v.cta || pick(t.close, i)),
    (v, t, i) => join(`Bastidores: ${produto(v)} ganhando forma.`, `Feito à mão, ${pick(t.adj, i)}.`, v.cta || "Quer acompanhar? Fica de olho nos próximos stories."),
  ],
  whatsapp: [
    (v, t, i) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}!`, `Tenho ${produto(v).toLowerCase()} ${pick(t.adj, i)} e lembrei de você.`, details(v), v.cta || pick(t.close, i)),
    (v, t, i) => join(`${t.greet}! Aqui é do ${v.atelie || "ateliê"}.`, `Estou com encomendas de ${produto(v).toLowerCase()}${v.tema ? ` no tema ${v.tema}` : ""}.`, details(v), v.cta || pick(t.close, i + 1)),
    (v, t, i) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}! ${pick(t.open, i)}`, `${capital(produto(v))}: ${v.caracteristicas || "feito à mão, sob encomenda"}.`, v.preco ? `Valor: ${v.preco}.` : null, v.link ? `Veja mais: ${v.link}` : null, v.cta || pick(t.close, i + 2)),
  ],
  lancamento: [
    (v, t, i) => join(`Lançamento no ${v.atelie || "ateliê"}: ${produto(v)}!`, pick(t.open, i), details(v), v.cta || pick(t.close, i), tags(v)),
    (v, t, i) => join(`Chegou uma peça nova: ${produto(v)}${v.tema ? `, tema ${v.tema}` : ""}.`, `Criada para ser ${pick(t.adj, i)}${v.publico ? ` e encantar ${v.publico}` : ""}.`, details(v), v.cta || pick(t.close, i + 1), tags(v)),
    (v, t, i) => join(`Depois de muitos testes, finalmente posso mostrar: ${produto(v)}.`, details(v), v.cta || pick(t.close, i + 2), tags(v)),
  ],
  encomendas_abertas: [
    (v, t, i) => join(`Encomendas abertas no ${v.atelie || "ateliê"}!`, `${capital(produto(v))} ${pick(t.adj, i)}, feito à mão para você.`, v.prazo ? `Prazo de produção: ${v.prazo}.` : "Cada peça é feita à mão, por isso as vagas da agenda são organizadas por ordem de pedido.", v.cta || pick(t.close, i), tags(v)),
    (v, t, i) => join(`Agenda aberta${v.data ? ` para ${v.data}` : ""}.`, `Aceitando pedidos de ${produto(v).toLowerCase()}${v.tema ? `, inclusive no tema ${v.tema}` : ""}.`, details(v), v.cta || pick(t.close, i + 1)),
    (v, t, i) => join(pick(t.open, i + 1), `Estou recebendo encomendas de ${produto(v).toLowerCase()}.`, `Personalizo cores${v.caracteristicas ? ` e ${v.caracteristicas.toLowerCase()}` : " e detalhes"}.`, v.cta || pick(t.close, i + 2)),
  ],
  apresentacao: [
    (v, t, i) => join(`${capital(produto(v))}`, v.caracteristicas || `Peça ${pick(t.adj, i)}, feita à mão.`, [v.tema && `Tema: ${v.tema}`, v.publico && `Ideal para: ${v.publico}`, v.preco && `Valor: ${v.preco}`, v.prazo && `Produção: ${v.prazo}`].filter(Boolean).join("\n"), v.cta || pick(t.close, i)),
    (v, t, i) => join(`Conheça ${produto(v).toLowerCase()}.`, pick(t.open, i), details(v), v.cta || pick(t.close, i + 1)),
    (v, t, i) => join(`O que torna ${produto(v).toLowerCase()} especial? O trabalho manual, os materiais escolhidos e o acabamento ${pick(t.adj, i + 1)}.`, details(v), v.cta || pick(t.close, i + 2)),
  ],
  orcamento: [
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}!`, `Segue o orçamento de ${produto(v).toLowerCase()}${v.preco ? `: ${v.preco}` : ""}.`, v.prazo ? `O prazo de produção é de ${v.prazo}.` : null, "O valor considera materiais, horas de trabalho à mão e acabamento.", v.cta || "Posso reservar sua data na agenda?"),
    (v, t) => join(`${t.greet}! Preparei com carinho o valor da sua encomenda.`, `${capital(produto(v))}${v.preco ? ` — ${v.preco}` : ""}.`, details(v), v.cta || "Qualquer ajuste, me avise."),
    (v, t, i) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}, tudo bem?`, `Para ${produto(v).toLowerCase()} o valor fica em ${v.preco || "(informe o valor)"}.`, v.prazo ? `Entrega em ${v.prazo} após a confirmação.` : null, pick(t.close, i)),
  ],
  lembrete_pagamento: [
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}, tudo bem?`, `Passando para lembrar do pagamento${v.preco ? ` de ${v.preco}` : ""} referente a ${produto(v).toLowerCase()}.`, "Quando puder, me envie o comprovante por aqui.", `${t.thanks}!`),
    (v, t) => join(`${t.greet}! Sua encomenda está em dia por aqui.`, `Fica pendente só o saldo${v.preco ? ` de ${v.preco}` : ""}.`, v.data ? `Se possível, até ${v.data}.` : null, `${t.thanks}!`),
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}! Um lembrete rápido: ${v.preco ? `${v.preco} ` : ""}de saldo da encomenda.`, "Pode ser por Pix. Se preferir outra forma, me avise.", `${t.thanks}.`),
  ],
  confirmacao: [
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}!`, `Sua encomenda de ${produto(v).toLowerCase()} está confirmada.`, v.data ? `A entrega fica prevista para ${v.data}.` : v.prazo ? `Prazo de produção: ${v.prazo}.` : null, `${t.thanks}!`),
    (v, t) => join(`Encomenda confirmada!`, [`Produto: ${produto(v)}`, v.tema && `Tema: ${v.tema}`, v.preco && `Valor: ${v.preco}`, v.data && `Entrega: ${v.data}`].filter(Boolean).join("\n"), "Se algo estiver diferente do combinado, me avise por aqui.", t.thanks + "."),
    (v, t, i) => join(`${t.greet}! Já reservei sua data na agenda.`, `${capital(produto(v))} começa a ser produzido em breve.`, pick(t.close, i)),
  ],
  pedido_pronto: [
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}!`, `Sua encomenda de ${produto(v).toLowerCase()} está pronta.`, "Vamos combinar a entrega ou a retirada?"),
    (v, t, i) => join(`Ficou pronta! ${capital(produto(v))} ${pick(t.adj, i)} esperando por você.`, v.preco ? `O saldo a pagar é de ${v.preco}.` : null, "Me diga o melhor dia para a entrega."),
    (v, t) => join(`${t.greet}! Boa notícia: terminei ${produto(v).toLowerCase()}.`, "Vou te mandar fotos e combinamos o envio.", `${t.thanks}!`),
  ],
  pos_venda: [
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}!`, `Espero que esteja gostando de ${produto(v).toLowerCase()}.`, "Se tiver qualquer dúvida sobre os cuidados com a peça, estou aqui.", `${t.thanks}!`),
    (_v, t) => join(`${t.greet}! Passando para saber como foi a chegada da sua peça.`, "Sua opinião me ajuda a melhorar sempre.", `${t.thanks}.`),
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}! Uma dica para conservar sua peça: lave à mão com sabão neutro e seque na sombra, deitada.`, `${t.thanks} pela confiança!`),
  ],
  avaliacao: [
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}!`, `Se você gostou de ${produto(v).toLowerCase()}, poderia me contar o que achou?`, "Seu comentário ajuda outras pessoas a conhecerem meu trabalho.", `${t.thanks}!`),
    (_v, t) => join(`${t.greet}! Posso te pedir um favor?`, "Se puder, me mande uma foto da peça em uso e algumas palavras sobre a experiência. Só publico com sua autorização.", `${t.thanks}!`),
    (v, t) => join(`${t.greet}${v.cliente ? `, ${v.cliente}` : ""}, foi um prazer fazer sua encomenda.`, v.link ? `Se quiser deixar sua avaliação, é por aqui: ${v.link}` : "Se quiser deixar sua avaliação, pode responder por aqui mesmo.", `${t.thanks}.`),
  ],
  data_comemorativa: [
    (v, t, i) => join(`${v.objetivo || "A data especial"} está chegando!`, `Que tal presentear com ${produto(v).toLowerCase()} feito à mão?`, details(v), v.data ? `Encomendas até ${v.data}.` : null, v.cta || pick(t.close, i), tags(v)),
    (v, t, i) => join(pick(t.open, i), `Para ${v.objetivo || "essa data especial"}, preparei ${produto(v).toLowerCase()}${v.tema ? ` no tema ${v.tema}` : ""}.`, details(v), v.cta || pick(t.close, i + 1), tags(v)),
    (v, t, i) => join(`Presente feito à mão tem outro significado.`, `${capital(produto(v))} ${pick(t.adj, i + 2)} para ${v.objetivo || "a data"}${v.publico ? ` — ideal para ${v.publico}` : ""}.`, v.data ? `Pedidos até ${v.data}, para dar tempo de produzir com calma.` : null, v.cta || pick(t.close, i + 2)),
  ],
};

/** Gera ao menos 3 variações, cada uma com uma estrutura diferente. `seed` muda as combinações. */
export function generateTexts(type: ContentType, tone: Tone, v: GenInput, seed = 0, count = 3): string[] {
  const builders = BUILDERS[type];
  const t = TONE[tone];
  const out: string[] = [];
  for (let k = 0; k < Math.max(count, 3); k++) {
    const b = builders[(seed + k) % builders.length];
    out.push(b(v, t, seed + k).replace(/\n{3,}/g, "\n\n").trim());
  }
  return Array.from(new Set(out));
}

