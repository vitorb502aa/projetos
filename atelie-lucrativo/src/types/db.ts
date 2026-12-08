import type { Unit } from "@/lib/units";

export type Profile = {
  id: string; email: string | null; full_name: string | null; avatar_url: string | null;
  atelier_name: string | null; craft_type: string | null; whatsapp: string | null; instagram: string | null;
  city: string | null; logo_url: string | null; hourly_rate_cents: number; profit_margin_pct: number;
  payment_fee_pct: number; payment_fee_fixed_cents: number; monthly_goal_cents: number; monthly_profit_goal_cents: number;
  fixed_expenses_cents: number; productive_hours_month: number; timezone: string; delivery_alert_days: number;
  notify_in_app: boolean; onboarding_done: boolean; created_at: string;
};

export type Access = { has_access: boolean; is_admin: boolean; email: string; email_confirmed: boolean; entitlement_status: "active" | "revoked" | null };

export type Customer = { id: string; name: string; whatsapp: string | null; email: string | null; city: string | null; address: string | null; notes: string | null; archived_at: string | null; created_at: string };

export type MaterialCategory = "fios" | "enchimentos" | "tecidos" | "bastidores" | "agulhas_ferramentas" | "embalagens" | "etiquetas" | "acessorios" | "outros";
export type Material = {
  id: string; name: string; category: MaterialCategory; color: string | null; brand: string | null; unit: Unit;
  quantity: number; min_quantity: number; package_quantity: number; package_price_cents: number; supplier: string | null;
  purchase_date: string | null; notes: string | null; archived_at: string | null; created_at: string;
};
export type StockMovement = { id: string; material_id: string; kind: "entrada" | "saida" | "ajuste" | "consumo"; delta: number; balance_after: number; reason: string | null; order_id: string | null; created_at: string };

export type ProductCategory = { id: string; name: string; position: number };
export type Availability = "pronta_entrega" | "sob_encomenda" | "indisponivel";
export type Product = {
  id: string; category_id: string | null; pricing_calculation_id: string | null; name: string; description: string | null;
  price_cents: number; promo_price_cents: number | null; cost_cents: number; hide_price: boolean; production_days: number | null;
  dimensions: string | null; materials_text: string | null; availability: Availability; customization: string | null;
  visible_in_catalog: boolean; position: number; archived_at: string | null; created_at: string;
  product_images?: ProductImage[];
};
export type ProductImage = { id: string; product_id: string; path: string; url: string; position: number };
export type ProductMaterial = { id: string; product_id: string; material_id: string; quantity: number; materials?: Pick<Material, "name" | "unit"> };

export type PricingCalculation = {
  id: string; name: string; mode: "simples" | "avancado"; inputs: Record<string, unknown>;
  material_cost_cents: number; labor_cost_cents: number; indirect_cost_cents: number; total_cost_cents: number;
  minimum_price_cents: number; suggested_price_cents: number; final_price_cents: number; profit_cents: number;
  created_at: string; updated_at: string; pricing_calculation_items?: PricingItem[];
};
export type PricingItem = {
  id?: string; calculation_id?: string; material_id: string | null; name: string; category: string | null;
  package_unit: Unit; package_quantity: number; package_price_cents: number; used_unit: Unit; used_quantity: number; cost_cents: number; position: number;
};

export type ProductionStatus = "aguardando_confirmacao" | "confirmado" | "em_producao" | "finalizado" | "pronto_entrega" | "entregue" | "cancelado";
export type PaymentStatus = "aguardando_pagamento" | "parcialmente_pago" | "pago" | "reembolsado";
export type Order = {
  id: string; number: number; customer_id: string | null; customer_name: string; customer_phone: string | null;
  theme: string | null; colors: string | null; custom_name: string | null; description: string | null; notes: string | null;
  palette_key: string | null; reference_paths: string[]; order_date: string; due_date: string | null;
  production_status: ProductionStatus; payment_status: PaymentStatus; payment_method: string | null;
  subtotal_cents: number; discount_cents: number; shipping_cents: number; total_cents: number; deposit_cents: number; paid_cents: number;
  budget_id: string | null; materials_consumed_at: string | null; archived_at: string | null; created_at: string; updated_at: string;
  order_items?: OrderItem[];
};
export type OrderItem = { id?: string; order_id?: string; product_id: string | null; name: string; quantity: number; unit_price_cents: number; unit_cost_cents: number; position: number };
export type OrderPayment = { id: string; order_id: string; kind: "pagamento" | "estorno"; amount_cents: number; paid_at: string; method: string | null; notes: string | null; created_at: string };
export type OrderHistory = { id: number; order_id: string; field: string; from_value: string | null; to_value: string | null; changed_at: string };

export type BudgetStatus = "rascunho" | "enviado" | "aprovado" | "recusado" | "expirado";
export type Budget = {
  id: string; number: number; customer_id: string | null; customer_name: string; customer_phone: string | null; status: BudgetStatus;
  issue_date: string; valid_until: string | null; production_days: number | null; payment_terms: string | null; notes: string | null;
  subtotal_cents: number; discount_cents: number; shipping_cents: number; total_cents: number; deposit_cents: number;
  order_id: string | null; created_at: string; budget_items?: BudgetItem[];
};
export type BudgetItem = OrderItem & { budget_id?: string };

export type FinancialCategory = { id: string; name: string; kind: "receita" | "despesa"; is_default: boolean };
export type FinancialTransaction = {
  id: string; kind: "receita" | "despesa" | "estorno"; description: string; amount_cents: number; occurred_on: string;
  category_id: string | null; payment_method: string | null; order_id: string | null; order_payment_id: string | null;
  source: "manual" | "encomenda"; notes: string | null; created_at: string;
};

export type Catalog = {
  id: string; slug: string; published: boolean; title: string; description: string | null; artisan_bio: string | null;
  whatsapp: string | null; instagram: string | null; logo_url: string | null; cover_url: string | null;
  primary_color: string; background_color: string;
};
export type PublicCatalog = Omit<Catalog, "id" | "published"> & {
  categories: { id: string; name: string }[];
  products: Array<Pick<Product, "id" | "name" | "description" | "category_id" | "production_days" | "dimensions" | "materials_text" | "availability" | "customization"> & { price_cents: number | null; promo_price_cents: number | null; images: string[] }>;
};

export type SalesGoal = { id: string; month: string; revenue_goal_cents: number; profit_goal_cents: number; avg_price_cents: number; avg_cost_cents: number; avg_hours_per_piece: number; work_days: number; hours_per_day: number };
export type CalendarTask = { id: string; title: string; kind: string; scheduled_on: string; done: boolean; order_id: string | null; notes: string | null };
export type ContentItem = { id: string; scheduled_on: string; title: string; idea: string | null; format: string | null; published: boolean };
export type SavedContent = { id: string; content_type: string; title: string | null; body: string; created_at: string };
export type CreativeIdea = { id: string; title: string; data: Record<string, unknown>; product_id: string | null; created_at: string };

export type DashboardSummary = {
  sold_cents: number; orders_count: number; received_cents: number; refunds_cents: number; expenses_cents: number;
  production_cost_cents: number; estimated_profit_cents: number; cash_result_cents: number; receivable_cents: number;
  in_progress_count: number; completed_count: number; late_count: number; avg_ticket_cents: number;
};
