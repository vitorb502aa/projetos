// Modelos do criador de artes. Os textos padrão são exemplos editáveis; os
// modelos de promoção e depoimento só devem receber informações reais.
export type Layout = "photoFull" | "frame" | "text" | "split" | "polaroid" | "list" | "quote";
export type DesignColors = { bg: string; soft: string; accent: string; text: string };
export type DesignTemplate = {
  key: string; name: string; category: string; layout: Layout; needsPhoto: boolean;
  title: string; subtitle: string; body: string; badge: string; colors: DesignColors; note?: string;
};

const ROSE: DesignColors = { bg: "#FFFAF7", soft: "#F5E3E7", accent: "#9A5C65", text: "#3D3532" };
const SAGE: DesignColors = { bg: "#F4F7F2", soft: "#E5EDE2", accent: "#5E7A63", text: "#33403A" };
const SAND: DesignColors = { bg: "#F5EDE4", soft: "#EADBCB", accent: "#75574A", text: "#3D3532" };
const LAV: DesignColors = { bg: "#FAF7FC", soft: "#EDE5F3", accent: "#7A5E93", text: "#3A3342" };
const XMAS: DesignColors = { bg: "#FBF6EE", soft: "#F0E1CF", accent: "#9B3B3B", text: "#2F3B33" };

export const DESIGN_TEMPLATES: DesignTemplate[] = [
  { key: "lancamento-foto", name: "Lançamento com foto", category: "Lançamento", layout: "photoFull", needsPhoto: true, title: "Novidade no ateliê", subtitle: "Feito à mão, ponto por ponto", body: "", badge: "", colors: ROSE },
  { key: "lancamento-moldura", name: "Lançamento em moldura", category: "Lançamento", layout: "frame", needsPhoto: true, title: "Acabou de sair da agulha", subtitle: "Encomende o seu", body: "", badge: "", colors: SAGE },
  { key: "encomendas-abertas", name: "Encomendas abertas", category: "Encomendas abertas", layout: "text", needsPhoto: false, title: "Encomendas abertas", subtitle: "Garanta sua data na agenda", body: "Chame no WhatsApp para combinar cores, tamanho e prazo.", badge: "Agenda aberta", colors: ROSE },
  { key: "agenda-mes", name: "Agenda do mês", category: "Agenda", layout: "list", needsPhoto: false, title: "Agenda de produção", subtitle: "Datas disponíveis", body: "Encomendas para este mês\nPersonalização com nome\nEntrega combinada com você", badge: "", colors: SAND },
  { key: "produto-polaroid", name: "Produto em polaroid", category: "Produto à venda", layout: "polaroid", needsPhoto: true, title: "Nome da peça", subtitle: "Feito à mão sob encomenda", body: "", badge: "", colors: LAV },
  { key: "produto-preco", name: "Produto com preço", category: "Produto à venda", layout: "split", needsPhoto: true, title: "Nome da peça", subtitle: "Personalize com nome e cores", body: "", badge: "R$ 0,00", colors: ROSE },
  { key: "promocao", name: "Condição especial", category: "Promoção", layout: "text", needsPhoto: false, title: "Condição especial", subtitle: "Descreva aqui a condição real", body: "Informe validade e regras verdadeiras.", badge: "Válido até __/__", colors: SAND, note: "Use apenas promoções que você realmente vai oferecer, com prazo e regras verdadeiros." },
  { key: "depoimento", name: "Depoimento de cliente", category: "Depoimento", layout: "quote", needsPhoto: false, title: "", subtitle: "Nome da cliente", body: "Cole aqui o que a sua cliente escreveu.", badge: "", colors: SAGE, note: "Use somente depoimentos reais, com autorização da cliente." },
  { key: "dia-das-maes", name: "Dia das Mães", category: "Datas comemorativas", layout: "frame", needsPhoto: true, title: "Para quem cuida com amor", subtitle: "Presentes feitos à mão para o Dia das Mães", body: "", badge: "", colors: ROSE },
  { key: "natal", name: "Natal", category: "Datas comemorativas", layout: "text", needsPhoto: false, title: "Feliz Natal", subtitle: "Obrigada por fazer parte do ateliê este ano", body: "", badge: "", colors: XMAS },
  { key: "pascoa", name: "Páscoa", category: "Datas comemorativas", layout: "split", needsPhoto: true, title: "Páscoa feita à mão", subtitle: "Encomendas para a Páscoa", body: "", badge: "", colors: LAV },
  { key: "bastidores", name: "Bastidores", category: "Bastidores", layout: "photoFull", needsPhoto: true, title: "Nos bastidores", subtitle: "Um pouquinho do processo", body: "", badge: "", colors: SAND },
  { key: "aviso-pausa", name: "Aviso de pausa", category: "Aviso", layout: "text", needsPhoto: false, title: "Ateliê em pausa", subtitle: "Volto a atender em __/__", body: "As encomendas já combinadas seguem normalmente.", badge: "", colors: SAGE },
  { key: "aviso-prazo", name: "Prazo de produção", category: "Aviso", layout: "list", needsPhoto: false, title: "Como funcionam as encomendas", subtitle: "", body: "Orçamento pelo WhatsApp\nSinal para reservar a data\nProdução em até __ dias\nEntrega ou envio combinado", badge: "", colors: ROSE },
  { key: "obrigada", name: "Agradecimento", category: "Pós-venda", layout: "frame", needsPhoto: true, title: "Obrigada pela confiança", subtitle: "Foi um prazer fazer a sua peça", body: "", badge: "", colors: SAGE },
];

export const DESIGN_CATEGORIES = Array.from(new Set(DESIGN_TEMPLATES.map((t) => t.category)));

export const FORMATS = {
  quadrado: { w: 1080, h: 1080, label: "Feed quadrado (1080×1080)" },
  vertical: { w: 1080, h: 1350, label: "Feed vertical (1080×1350)" },
  stories: { w: 1080, h: 1920, label: "Stories (1080×1920)" },
} as const;
export type FormatKey = keyof typeof FORMATS;

function lum(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** Converte uma paleta de 5 cores em papéis: fundo claro, apoio, destaque e texto escuro. */
export function colorsFromPalette(colors: string[]): DesignColors {
  const s = [...colors].sort((a, b) => lum(b) - lum(a));
  const text = lum(s[4]) < 110 ? s[4] : "#3D3532";
  return { bg: s[0], soft: s[1], accent: s[3], text };
}
