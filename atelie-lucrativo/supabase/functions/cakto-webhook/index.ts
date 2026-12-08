// Supabase Edge Function: recebe webhooks da Cakto e libera/revoga o acesso.
// Variáveis (supabase secrets set ...):
//   CAKTO_WEBHOOK_SECRET   segredo gerado pela Cakto ao criar o webhook (obrigatória)
//   CAKTO_PRODUCT_IDS      ids (ou short_id) dos produtos que liberam o app, separados por vírgula (obrigatória)
//   CAKTO_ALLOW_BODY_SECRET "true" para aceitar validação pelo campo secret do corpo quando não houver assinatura
//   APP_URL                endereço público do app (para os links de acesso)
//   SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY  fornecidas automaticamente pelo Supabase
import { createClient } from "npm:@supabase/supabase-js@2";
import { eventKey, parseProductIds, sanitizePayload, verifyCaktoRequest, type CaktoPayload } from "../_shared/cakto.ts";

const MAX_BODY = 256 * 1024;
const hits = new Map<string, { n: number; t: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now - h.t > 60_000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  h.n++;
  return h.n > 120;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const secret = Deno.env.get("CAKTO_WEBHOOK_SECRET") ?? "";
  const products = parseProductIds(Deno.env.get("CAKTO_PRODUCT_IDS"));
  if (!secret || products.length === 0) {
    // Integração desativada até ser configurada.
    return json(503, { error: "integration_not_configured" });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (rateLimited(ip)) return json(429, { error: "too_many_requests" });

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json(413, { error: "payload_too_large" });

  const check = await verifyCaktoRequest({
    rawBody: raw,
    timestampHeader: req.headers.get("x-cakto-timestamp"),
    signatureHeader: req.headers.get("x-cakto-signature"),
    secret,
    allowBodySecret: Deno.env.get("CAKTO_ALLOW_BODY_SECRET") === "true",
  });
  if (!check.ok) {
    console.warn("cakto-webhook: rejeitado", check.reason);
    return json(401, { error: "unauthorized" });
  }

  let payload: CaktoPayload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json(400, { error: "invalid_json" });
  }
  const key = eventKey(payload);
  if (!key) return json(200, { result: "ignored", reason: "no_order_id" });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await admin.rpc("apply_cakto_event", {
    p_event_key: key,
    p_event: payload.event,
    p_payload: sanitizePayload(payload),
    p_allowed_products: products,
  });
  if (error) {
    console.error("cakto-webhook: erro ao processar", error.message);
    // 500 faz a Cakto mostrar a falha; o evento pode ser reenviado pelo painel dela.
    return json(500, { error: "processing_failed" });
  }

  if (data?.send_access_email && data?.email) {
    await sendAccessEmail(admin, data.email as string).catch((e) =>
      console.error("cakto-webhook: falha ao enviar e-mail de acesso", String(e?.message ?? e)),
    );
  }
  return json(200, { result: data?.result, action: data?.action });
});

// Envia instruções de acesso usando o SMTP configurado no Supabase Auth.
// Nova cliente: convite (cria a conta e confirma o e-mail ao abrir o link).
// Cliente que já tem conta: link mágico de login.
// deno-lint-ignore no-explicit-any
async function sendAccessEmail(admin: any, email: string) {
  const appUrl = (Deno.env.get("APP_URL") ?? "").replace(/\/$/, "");
  const invite = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: appUrl ? `${appUrl}/definir-senha` : undefined,
  });
  if (!invite.error) return;
  const msg = String(invite.error.message ?? "").toLowerCase();
  if (msg.includes("already") || msg.includes("registered") || msg.includes("exists")) {
    const otp = await admin.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: appUrl ? `${appUrl}/` : undefined },
    });
    if (otp.error) throw otp.error;
    return;
  }
  throw invite.error;
}
