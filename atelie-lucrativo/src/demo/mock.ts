// MODO DEMONSTRAÇÃO (somente no build `npm run build:demo`).
// Substitui o servidor por um banco em memória com dados de exemplo, para
// mostrar as telas sem um projeto Supabase. Nada é enviado nem guardado de verdade.
import { DEMO_URL, DEMO_USER } from "./session";

type Row = Record<string, unknown>;
const now = new Date();
const iso = (d: number) => { const x = new Date(now); x.setDate(x.getDate() + d); return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(x); };
const ts = (d: number) => new Date(now.getTime() + d * 86400000).toISOString();
const U = DEMO_USER.id;
const id = (p: string, n: number) => `${p}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const profile: Row = {
  id: U, email: DEMO_USER.email, full_name: "Maria Exemplo", avatar_url: null, atelier_name: "Ateliê Exemplo", craft_type: "Crochê",
  whatsapp: "11900000000", instagram: "atelie.exemplo", city: "Campinas", logo_url: null, hourly_rate_cents: 2000, profit_margin_pct: 30,
  payment_fee_pct: 4, payment_fee_fixed_cents: 0, monthly_goal_cents: 300000, monthly_profit_goal_cents: 120000, fixed_expenses_cents: 30000,
  productive_hours_month: 100, timezone: "America/Sao_Paulo", delivery_alert_days: 3, notify_in_app: true, onboarding_done: true, created_at: ts(-40),
};
const base = (r: Row): Row => ({ user_id: U, created_at: ts(-20), updated_at: ts(-2), archived_at: null, ...r });
const customers = [
  base({ id: id("c", 1), name: "Ana Souza", whatsapp: "11911111111", email: null, city: "Campinas", address: null, notes: "Prefere tons neutros" }),
  base({ id: id("c", 2), name: "Beatriz Lima", whatsapp: "11922222222", email: null, city: "Valinhos", address: null, notes: null }),
  base({ id: id("c", 3), name: "Carla Mendes", whatsapp: "11933333333", email: null, city: "Campinas", address: null, notes: null }),
];
const materials = [
  base({ id: id("m", 1), name: "Fio algodão", category: "fios", color: "Rosa antigo", brand: null, unit: "g", quantity: 650, min_quantity: 300, package_quantity: 100, package_price_cents: 1890, supplier: null, purchase_date: iso(-15), notes: null }),
  base({ id: id("m", 2), name: "Fio algodão", category: "fios", color: "Cru", brand: null, unit: "g", quantity: 180, min_quantity: 300, package_quantity: 100, package_price_cents: 1790, supplier: null, purchase_date: iso(-15), notes: null }),
  base({ id: id("m", 3), name: "Fibra siliconada", category: "enchimentos", color: null, brand: null, unit: "g", quantity: 900, min_quantity: 200, package_quantity: 1000, package_price_cents: 3200, supplier: null, purchase_date: iso(-30), notes: null }),
  base({ id: id("m", 4), name: "Caixa kraft", category: "embalagens", color: null, brand: null, unit: "un", quantity: 12, min_quantity: 5, package_quantity: 10, package_price_cents: 2500, supplier: null, purchase_date: iso(-10), notes: null }),
];
const products = [
  base({ id: id("p", 1), category_id: null, pricing_calculation_id: null, name: "Porta-maternidade ursinho", description: "Ursinho em crochê com placa para o nome do bebê.", price_cents: 18900, promo_price_cents: null, cost_cents: 7200, hide_price: false, production_days: 15, dimensions: "40 cm", materials_text: "Fio 100% algodão", availability: "sob_encomenda", customization: "Nome e cores", visible_in_catalog: true, position: 1 }),
  base({ id: id("p", 2), category_id: null, pricing_calculation_id: null, name: "Naninha coelho", description: "Naninha macia para bebês.", price_cents: 8990, promo_price_cents: null, cost_cents: 3100, hide_price: false, production_days: 7, dimensions: "25 cm", materials_text: "Fio de algodão", availability: "pronta_entrega", customization: null, visible_in_catalog: true, position: 2 }),
  base({ id: id("p", 3), category_id: null, pricing_calculation_id: null, name: "Móbile nuvens", description: "Móbile com nuvens e estrelas.", price_cents: 22000, promo_price_cents: null, cost_cents: 8800, hide_price: false, production_days: 20, dimensions: null, materials_text: null, availability: "sob_encomenda", customization: "Cores", visible_in_catalog: true, position: 3 }),
];
function order(n: number, c: number, prod: number, qty: number, st: string, pay: string, paid: number, due: number, date: number, theme: string): Row {
  const p = products[prod - 1], cu = customers[c - 1];
  const total = (p.price_cents as number) * qty;
  return base({ id: id("o", n), number: n, customer_id: cu.id, customer_name: cu.name, customer_phone: cu.whatsapp, theme, colors: null, custom_name: null, description: null, notes: null, palette_key: null, reference_paths: [], order_date: iso(date), due_date: iso(due), production_status: st, payment_status: pay, payment_method: "Pix", subtotal_cents: total, discount_cents: 0, shipping_cents: 0, total_cents: total, deposit_cents: Math.round(total / 2), paid_cents: paid, budget_id: null, materials_consumed_at: null });
}
const orders = [
  order(1, 1, 1, 1, "em_producao", "parcialmente_pago", 9450, 4, -6, "Safári"),
  order(2, 2, 2, 2, "pronto_entrega", "pago", 17980, 1, -9, "Coelhinhos"),
  order(3, 3, 3, 1, "aguardando_confirmacao", "aguardando_pagamento", 0, 18, -1, "Céu e estrelas"),
  order(4, 1, 2, 1, "em_producao", "aguardando_pagamento", 0, -1, -12, "Jardim"),
];
const orderItems = orders.map((o, i) => { const p = products[[0, 1, 2, 1][i]]; return { id: id("i", i + 1), user_id: U, order_id: o.id, product_id: p.id, name: p.name, quantity: (o.total_cents as number) / (p.price_cents as number), unit_price_cents: p.price_cents, unit_cost_cents: p.cost_cents, position: 0 }; });
const payments = [
  { id: id("y", 1), user_id: U, order_id: orders[0].id, kind: "pagamento", amount_cents: 9450, paid_at: iso(-6), method: "Pix", notes: "Entrada", created_at: ts(-6) },
  { id: id("y", 2), user_id: U, order_id: orders[1].id, kind: "pagamento", amount_cents: 17980, paid_at: iso(-3), method: "Pix", notes: null, created_at: ts(-3) },
];
const cats = ["Vendas de encomendas:receita", "Vendas avulsas:receita", "Materiais:despesa", "Embalagens:despesa", "Frete:despesa", "Taxas:despesa"].map((s, i) => { const [name, kind] = s.split(":"); return { id: id("f", i + 1), user_id: U, name, kind, is_default: true }; });
const tx = (n: number, kind: string, desc: string, cents: number, d: number, cat: number, src = "manual", pay: Row | null = null): Row => ({ id: id("t", n), user_id: U, kind, description: desc, amount_cents: cents, occurred_on: iso(d), category_id: cats[cat].id, payment_method: "Pix", order_id: pay ? pay.order_id : null, order_payment_id: pay ? pay.id : null, source: src, notes: null, created_at: ts(d) });
const transactions = [
  tx(1, "receita", "Encomenda #1 — entrada", 9450, -6, 0, "encomenda", payments[0]),
  tx(2, "receita", "Encomenda #2", 17980, -3, 0, "encomenda", payments[1]),
  tx(3, "receita", "Venda na feira", 26970, -8, 1),
  tx(4, "despesa", "Fios de algodão", 11340, -15, 2),
  tx(5, "despesa", "Caixas kraft", 2500, -10, 3),
];
const catalog = base({ id: id("k", 1), slug: "atelie-exemplo", published: true, title: "Ateliê Exemplo", description: "Peças em crochê feitas à mão para bebês e decoração.", artisan_bio: null, whatsapp: "11900000000", instagram: "atelie.exemplo", logo_url: null, cover_url: null, primary_color: "#9A5C65", background_color: "#FFFAF7" });

const db: Record<string, Row[]> = {
  profiles: [profile], customers, materials, products, product_images: [], product_categories: [], product_materials: [],
  orders, order_items: orderItems, order_payments: payments, order_status_history: [], budgets: [], budget_items: [],
  financial_categories: cats, financial_transactions: transactions, catalogs: [catalog], stock_movements: [],
  calendar_tasks: [base({ id: id("a", 1), title: "Comprar fio cru", kind: "comprar_materiais", scheduled_on: iso(1), done: false, order_id: null, notes: null })],
  pricing_calculations: [], pricing_calculation_items: [], sales_goals: [], content_calendar_items: [], saved_marketing_contents: [],
  saved_designs: [], creative_ideas: [], favorite_palettes: [], color_palettes: [], marketing_templates: [], help_articles: [],
  announcements: [], app_settings: [{ key: "support", value: {} }], webhook_events: [],
};

function summary(a: Row) {
  const from = String(a.p_from), to = String(a.p_to);
  const os = orders.filter((o) => o.production_status !== "cancelado");
  const inP = os.filter((o) => String(o.order_date) >= from && String(o.order_date) <= to);
  const sold = inP.reduce((s, o) => s + (o.total_cents as number), 0);
  const cost = orderItems.filter((i) => inP.some((o) => o.id === i.order_id)).reduce((s, i) => s + (i.quantity as number) * (i.unit_cost_cents as number), 0);
  const t = (db.financial_transactions).filter((x) => String(x.occurred_on) >= from && String(x.occurred_on) <= to);
  const sum = (k: string) => t.filter((x) => x.kind === k).reduce((s, x) => s + (x.amount_cents as number), 0);
  const today = iso(0);
  return {
    sold_cents: sold, orders_count: inP.length, received_cents: sum("receita") - sum("estorno"), refunds_cents: sum("estorno"), expenses_cents: sum("despesa"),
    production_cost_cents: cost, estimated_profit_cents: sold - cost, cash_result_cents: sum("receita") - sum("estorno") - sum("despesa"),
    receivable_cents: os.reduce((s, o) => s + Math.max((o.total_cents as number) - (o.paid_cents as number), 0), 0),
    in_progress_count: os.filter((o) => o.production_status !== "entregue").length, completed_count: 0,
    late_count: os.filter((o) => String(o.due_date) < today && o.production_status !== "entregue").length,
    avg_ticket_cents: inP.length ? Math.round(sold / inP.length) : 0,
  };
}
function publicCatalog() {
  return { ...catalog, categories: [], products: products.filter((p) => p.visible_in_catalog).map((p) => ({ id: p.id, name: p.name, description: p.description, category_id: null, production_days: p.production_days, dimensions: p.dimensions, materials_text: p.materials_text, availability: p.availability, customization: p.customization, price_cents: p.hide_price ? null : p.price_cents, promo_price_cents: p.promo_price_cents, images: [] })) };
}
const rpc: Record<string, (a: Row) => unknown> = {
  my_access: () => ({ has_access: true, is_admin: true, email: DEMO_USER.email, email_confirmed: true, entitlement_status: "active" }),
  dashboard_summary: summary,
  get_public_catalog: () => publicCatalog(),
  preview_my_catalog: () => publicCatalog(),
  export_my_data: () => ({ exported_at: new Date().toISOString(), aviso: "demonstração", profile }),
  admin_stats: () => ({ accounts: 1, new_accounts: 1, active_access: 1, purchases: 0, refunds: 0, onboarded: 1, published_catalogs: 1, orders_total: orders.length, calculations_total: db.pricing_calculations.length, webhook_errors: 0, last_webhook_at: null, signups_by_day: [] }),
  admin_search_users: () => [{ email: DEMO_USER.email, full_name: profile.full_name, atelier_name: profile.atelier_name, account_created_at: profile.created_at, has_account: true, entitlement_status: "active", entitlement_source: "manual", granted_at: ts(-40), revoked_at: null, revoke_reason: null, is_admin: true }],
  admin_access_history: () => ({ logs: [], transactions: [] }),
  move_stock: (a) => { const m = materials.find((x) => x.id === a.p_material); if (m) m.quantity = a.p_kind === "ajuste" ? a.p_quantity : (m.quantity as number) + (a.p_kind === "entrada" ? 1 : -1) * (a.p_quantity as number); return null; },
};

function matches(row: Row, key: string, raw: string): boolean {
  const neg = raw.startsWith("not.");
  const expr = neg ? raw.slice(4) : raw;
  const dot = expr.indexOf(".");
  const op = expr.slice(0, dot), val = expr.slice(dot + 1), v = row[key];
  let ok = true;
  if (op === "eq") ok = String(v) === val;
  else if (op === "neq") ok = String(v) !== val;
  else if (op === "is") ok = val === "null" ? v == null : String(v) === val;
  else if (op === "in") ok = val.replace(/^\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(v));
  else if (op === "gte") ok = v != null && String(v) >= val;
  else if (op === "gt") ok = v != null && String(v) > val;
  else if (op === "lte") ok = v != null && String(v) <= val;
  else if (op === "lt") ok = v != null && String(v) < val;
  else if (op === "ilike") ok = new RegExp("^" + val.replace(/[%*]/g, ".*") + "$", "i").test(String(v ?? ""));
  return neg ? !ok : ok;
}
const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
const FK: Record<string, string> = { orders: "order_id", budgets: "budget_id", products: "product_id", pricing_calculations: "calculation_id" };
function embed(table: string, rows: Row[], select: string | null) {
  const rels = select ? [...select.matchAll(/(\w+)\(/g)].map((m) => m[1]) : [];
  return rows.map((r) => {
    const x = { ...r };
    for (const rel of rels) {
      const single = `${rel.replace(/s$/, "")}_id`;
      if (single in r) x[rel] = (db[rel] ?? []).find((o) => o.id === r[single]) ?? null;
      else x[rel] = (db[rel] ?? []).filter((o) => o[FK[table] ?? `${table.replace(/s$/, "")}_id`] === r.id);
    }
    return x;
  });
}
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`.replace(".", ""));

function handle(url: URL, method: string, headers: Headers, body: unknown): Response {
  const json = (status: number, data?: unknown, h: Record<string, string> = {}) => new Response(data === undefined || status === 204 ? null : JSON.stringify(data), { status, headers: { "content-type": "application/json", ...h } });
  const p = url.pathname;
  if (p.startsWith("/auth/v1/")) return p.endsWith("/logout") ? json(204) : json(200, p.endsWith("/user") ? DEMO_USER : { user: DEMO_USER });
  if (p.startsWith("/storage/v1/")) return json(400, { message: "Envio de fotos indisponível na demonstração." });
  if (p.startsWith("/functions/v1/")) return json(400, { message: "Indisponível na demonstração." });
  if (p.startsWith("/rest/v1/rpc/")) { const fn = p.split("/").pop()!; return json(200, rpc[fn]?.((body as Row) ?? {}) ?? null); }
  const table = p.split("/").pop()!;
  const rows = (db[table] ??= []);
  const accept = headers.get("accept") ?? "", prefer = headers.get("prefer") ?? "";
  const respond = (list: Row[]) => {
    const out = embed(table, list, url.searchParams.get("select"));
    if (accept.includes("vnd.pgrst.object")) return out.length === 1 ? json(200, out[0]) : json(406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `${out.length} rows` });
    return json(200, out, { "content-range": `0-${Math.max(out.length - 1, 0)}/${out.length}` });
  };
  const filtered = () => { let out = rows; for (const [k, v] of url.searchParams) if (!RESERVED.has(k)) out = out.filter((r) => matches(r, k, v)); return out; };
  if (method === "GET" || method === "HEAD") {
    let list = filtered();
    const order = url.searchParams.get("order");
    if (order) { const [col, dir] = order.split(",")[0].split("."); list = [...list].sort((a, b) => String(a[col] ?? "").localeCompare(String(b[col] ?? ""), "pt-BR", { numeric: true }) * (dir === "desc" ? -1 : 1)); }
    const limit = url.searchParams.get("limit");
    if (limit) list = list.slice(0, Number(limit));
    if (method === "HEAD") return new Response(null, { status: 200, headers: { "content-range": `0-0/${list.length}` } });
    return respond(list);
  }
  if (method === "POST") {
    const items = (Array.isArray(body) ? body : [body]) as Row[];
    const conflict = url.searchParams.get("on_conflict")?.split(",");
    const out: Row[] = [];
    for (const it of items) {
      const ex = conflict && prefer.includes("merge-duplicates") ? rows.find((r) => conflict.every((c) => c === "user_id" || r[c] === it[c])) : undefined;
      if (ex) { Object.assign(ex, it); out.push(ex); continue; }
      const row: Row = { id: rid(), user_id: U, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), archived_at: null, ...it };
      if (table === "orders" || table === "budgets") row.number = rows.length + 1;
      rows.push(row); out.push(row);
    }
    return prefer.includes("return=representation") ? respond(out) : json(201);
  }
  if (method === "PATCH") { const list = filtered(); for (const r of list) Object.assign(r, body, { updated_at: new Date().toISOString() }); return prefer.includes("return=representation") ? respond(list) : json(204); }
  if (method === "DELETE") { const list = filtered(); db[table] = rows.filter((r) => !list.includes(r)); return prefer.includes("return=representation") ? respond(list) : json(204); }
  return json(405, { message: "método" });
}

export function installDemo() {
  // Dentro de um quadro isolado o localStorage pode estar bloqueado: usa memória.
  try { window.localStorage.getItem("x"); } catch {
    const m = new Map<string, string>();
    const mem = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } };
    Object.defineProperty(window, "localStorage", { value: mem, configurable: true });
  }
  const real = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = input instanceof Request ? input : null;
    const url = new URL(req ? req.url : String(input), location.href);
    if (!url.href.startsWith(DEMO_URL)) return real(input, init);
    const method = (init?.method ?? req?.method ?? "GET").toUpperCase();
    const headers = new Headers(init?.headers ?? req?.headers);
    let body: unknown = null;
    const raw = init?.body ?? (req && method !== "GET" ? await req.text() : null);
    if (typeof raw === "string" && raw) { try { body = JSON.parse(raw); } catch { body = raw; } }
    await new Promise((r) => setTimeout(r, 120));
    return handle(url, method, headers, body);
  };
}
