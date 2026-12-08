// Backend Supabase simulado em memória para testes de interface.
// Implementa o subconjunto do PostgREST/GoTrue que o app usa (filtros simples,
// insert/update/delete/upsert, rpc). NÃO testa RLS nem regras do banco: isso é
// coberto pelos testes SQL em supabase/tests.
import type { Page, Route } from "@playwright/test";

export const SUPABASE_URL = "http://supabase.e2e.test";
export const USER_ID = "11111111-1111-4111-8111-111111111111";
export const EMAIL = "artesa@exemplo.com";

type Row = Record<string, unknown>;
export type Db = Record<string, Row[]>;
export type MockOptions = { loggedOut?: boolean; hasAccess?: boolean; isAdmin?: boolean; onboarded?: boolean; seed?: Db; rpc?: Record<string, (args: Row, db: Db) => unknown> };

export function profile(extra: Row = {}): Row {
  return {
    id: USER_ID, email: EMAIL, full_name: "Maria Teste", avatar_url: null, atelier_name: "Ateliê da Maria", craft_type: "Crochê",
    whatsapp: "11987654321", instagram: "atelie.maria", city: "Campinas", logo_url: null, hourly_rate_cents: 2000, profit_margin_pct: 30,
    payment_fee_pct: 5, payment_fee_fixed_cents: 0, monthly_goal_cents: 300000, monthly_profit_goal_cents: 0, fixed_expenses_cents: 30000,
    productive_hours_month: 120, timezone: "America/Sao_Paulo", delivery_alert_days: 3, notify_in_app: true, onboarding_done: true,
    created_at: "2026-11-01T12:00:00Z", ...extra,
  };
}

const zeroSummary = { sold_cents: 0, orders_count: 0, received_cents: 0, refunds_cents: 0, expenses_cents: 0, production_cost_cents: 0, estimated_profit_cents: 0, cash_result_cents: 0, receivable_cents: 0, in_progress_count: 0, completed_count: 0, late_count: 0, avg_ticket_cents: 0 };

function matches(row: Row, key: string, raw: string): boolean {
  const neg = raw.startsWith("not.");
  const expr = neg ? raw.slice(4) : raw;
  const dot = expr.indexOf(".");
  const op = expr.slice(0, dot);
  const val = expr.slice(dot + 1);
  const v = row[key];
  let ok: boolean;
  switch (op) {
    case "eq": ok = String(v) === val; break;
    case "neq": ok = String(v) !== val; break;
    case "is": ok = val === "null" ? v === null || v === undefined : String(v) === val; break;
    case "in": ok = val.replace(/^\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, "")).includes(String(v)); break;
    case "gte": ok = v != null && String(v) >= val; break;
    case "gt": ok = v != null && String(v) > val; break;
    case "lte": ok = v != null && String(v) <= val; break;
    case "lt": ok = v != null && String(v) < val; break;
    case "ilike": ok = new RegExp("^" + val.replace(/[%*]/g, ".*") + "$", "i").test(String(v ?? "")); break;
    default: ok = true;
  }
  return neg ? !ok : ok;
}
const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
function filterRows(rows: Row[], params: URLSearchParams) {
  let out = rows;
  for (const [k, v] of params) if (!RESERVED.has(k)) out = out.filter((r) => matches(r, k, v));
  return out;
}
function embed(rows: Row[], select: string | null) {
  if (!select) return rows;
  const rels = [...select.matchAll(/(\w+)\(/g)].map((m) => m[1]);
  return rows.map((r) => { const x = { ...r }; for (const rel of rels) if (!(rel in x)) x[rel] = []; return x; });
}

export async function installMock(page: Page, opts: MockOptions = {}) {
  const db: Db = { profiles: [profile({ onboarding_done: opts.onboarded ?? true })], ...structuredClone(opts.seed ?? {}) };
  const calls: { method: string; path: string; body: unknown }[] = [];
  const now = Math.floor(Date.now() / 1000);
  const session = { access_token: "e2e-token", refresh_token: "e2e-refresh", token_type: "bearer", expires_in: 3600, expires_at: now + 3600, user: { id: USER_ID, email: EMAIL, aud: "authenticated", role: "authenticated", email_confirmed_at: "2026-11-01T12:00:00Z", app_metadata: {}, user_metadata: {}, created_at: "2026-11-01T12:00:00Z" } };
  if (!opts.loggedOut) await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ["sb-supabase-auth-token", JSON.stringify(session)]);

  const rpc: Record<string, (a: Row, d: Db) => unknown> = {
    my_access: () => ({ has_access: opts.hasAccess ?? true, is_admin: opts.isAdmin ?? false, email: EMAIL, email_confirmed: true, entitlement_status: opts.hasAccess === false ? null : "active" }),
    dashboard_summary: () => zeroSummary,
    export_my_data: (_a, d) => ({ exported_at: new Date().toISOString(), profile: d.profiles[0], customers: d.customers ?? [] }),
    preview_my_catalog: () => null,
    ...opts.rpc,
  };

  await page.route(`${SUPABASE_URL}/**`, async (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    const body = req.postData() ? JSON.parse(req.postData()!) : null;
    calls.push({ method, path: url.pathname + url.search, body });
    const json = (status: number, data: unknown, headers: Record<string, string> = {}) => route.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-expose-headers": "content-range", ...headers }, body: data === undefined ? "" : JSON.stringify(data) });
    if (method === "OPTIONS") return json(204, undefined, { "access-control-allow-methods": "GET,POST,PATCH,DELETE,HEAD" });

    if (url.pathname.startsWith("/auth/v1/")) {
      if (url.pathname.endsWith("/user")) return json(200, session.user);
      if (url.pathname.endsWith("/logout")) return json(204, undefined);
      return json(200, session);
    }
    if (url.pathname.startsWith("/rest/v1/rpc/")) {
      const fn = url.pathname.split("/").pop()!;
      const h = rpc[fn];
      return json(200, h ? h(body ?? {}, db) : null);
    }
    if (!url.pathname.startsWith("/rest/v1/")) return json(404, { message: "not mocked" });

    const table = url.pathname.split("/").pop()!;
    const rows = (db[table] ??= []);
    const accept = req.headers()["accept"] ?? "";
    const prefer = req.headers()["prefer"] ?? "";
    const single = accept.includes("vnd.pgrst.object");
    const respond = (list: Row[]) => {
      const out = embed(list, url.searchParams.get("select"));
      if (single) return out.length === 1 ? json(200, out[0]) : json(406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `${out.length} rows` });
      return json(200, out, { "content-range": `0-${Math.max(out.length - 1, 0)}/${out.length}` });
    };

    if (method === "GET" || method === "HEAD") {
      let list = filterRows(rows, url.searchParams);
      const order = url.searchParams.get("order");
      if (order) {
        const [col, dir] = order.split(",")[0].split(".");
        list = [...list].sort((a, b) => String(a[col] ?? "").localeCompare(String(b[col] ?? ""), "pt-BR", { numeric: true }) * (dir === "desc" ? -1 : 1));
      }
      const limit = url.searchParams.get("limit");
      if (limit) list = list.slice(0, Number(limit));
      if (method === "HEAD") return route.fulfill({ status: 200, headers: { "content-range": `0-0/${list.length}`, "access-control-allow-origin": "*", "access-control-expose-headers": "content-range" } });
      return respond(list);
    }
    if (method === "POST") {
      const items = (Array.isArray(body) ? body : [body]) as Row[];
      const conflict = url.searchParams.get("on_conflict")?.split(",");
      const created: Row[] = [];
      for (const it of items) {
        const existing = conflict && prefer.includes("merge-duplicates") ? rows.find((r) => conflict.every((c) => c === "user_id" || r[c] === it[c])) : undefined;
        if (existing) { Object.assign(existing, it, { updated_at: new Date().toISOString() }); created.push(existing); continue; }
        const row: Row = { id: crypto.randomUUID(), user_id: USER_ID, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...it };
        rows.push(row); created.push(row);
      }
      return prefer.includes("return=representation") ? respond(created) : json(201, undefined);
    }
    if (method === "PATCH") {
      const list = filterRows(rows, url.searchParams);
      for (const r of list) Object.assign(r, body, { updated_at: new Date().toISOString() });
      return prefer.includes("return=representation") ? respond(list) : json(204, undefined);
    }
    if (method === "DELETE") {
      const list = filterRows(rows, url.searchParams);
      db[table] = rows.filter((r) => !list.includes(r));
      return prefer.includes("return=representation") ? respond(list) : json(204, undefined);
    }
    return json(405, { message: "method" });
  });
  return { db, calls };
}
