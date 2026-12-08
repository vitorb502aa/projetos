import type { ProductionStatus, PaymentStatus, BudgetStatus, MaterialCategory, Availability } from "@/types/db";

export const PRODUCTION_STATUS: Record<ProductionStatus, { label: string; tone: Tone }> = {
  aguardando_confirmacao: { label: "Aguardando confirmação", tone: "neutral" },
  confirmado: { label: "Confirmado", tone: "lavender" },
  em_producao: { label: "Em produção", tone: "rose" },
  finalizado: { label: "Finalizado", tone: "sand" },
  pronto_entrega: { label: "Pronto para entrega", tone: "sage" },
  entregue: { label: "Entregue", tone: "sage-strong" },
  cancelado: { label: "Cancelado", tone: "danger" },
};
export const PRODUCTION_ORDER: ProductionStatus[] = ["aguardando_confirmacao", "confirmado", "em_producao", "finalizado", "pronto_entrega", "entregue", "cancelado"];

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  aguardando_pagamento: { label: "Aguardando pagamento", tone: "amber" },
  parcialmente_pago: { label: "Parcialmente pago", tone: "lavender" },
  pago: { label: "Pago", tone: "sage-strong" },
  reembolsado: { label: "Reembolsado", tone: "danger" },
};

export const BUDGET_STATUS: Record<BudgetStatus, { label: string; tone: Tone }> = {
  rascunho: { label: "Rascunho", tone: "neutral" },
  enviado: { label: "Enviado", tone: "lavender" },
  aprovado: { label: "Aprovado", tone: "sage-strong" },
  recusado: { label: "Recusado", tone: "danger" },
  expirado: { label: "Expirado", tone: "amber" },
};

export const MATERIAL_CATEGORIES: Record<MaterialCategory, string> = {
  fios: "Fios e linhas", enchimentos: "Enchimentos", tecidos: "Tecidos e feltros", bastidores: "Bastidores",
  agulhas_ferramentas: "Agulhas e ferramentas", embalagens: "Embalagens", etiquetas: "Etiquetas",
  acessorios: "Acessórios", outros: "Outros",
};

export const AVAILABILITY: Record<Availability, string> = {
  pronta_entrega: "Pronta entrega", sob_encomenda: "Sob encomenda", indisponivel: "Indisponível no momento",
};

export const PAYMENT_METHODS = ["Pix", "Dinheiro", "Cartão de crédito", "Cartão de débito", "Transferência", "Link de pagamento", "Outro"];

export const CRAFT_TYPES = ["Crochê", "Amigurumi", "Bonecas de pano", "Bordado", "Costura criativa", "Tricô", "Feltro", "Lembrancinhas", "Decoração infantil", "Artesanato personalizado", "Outro"];

export type Tone = "neutral" | "rose" | "sage" | "sage-strong" | "lavender" | "sand" | "amber" | "danger";

export const TASK_KINDS: Record<string, string> = { comprar_materiais: "Comprar materiais", iniciar_peca: "Iniciar peça ou personagem", producao: "Produção", acabamento: "Fazer acabamento", embalar: "Embalar pedido", entregar: "Entregar encomenda", publicar: "Publicar conteúdo", outro: "Outro" };
