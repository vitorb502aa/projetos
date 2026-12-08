// Validação e leitura de webhooks da Cakto.
// Referência: https://docs.cakto.com.br/conceitos/webhooks.md
//  - Corpo: { secret, event, data }
//  - Cabeçalhos: X-Cakto-Timestamp (segundos Unix) e X-Cakto-Signature ("v1=<hex>")
//  - Assinatura: HMAC-SHA256 com o segredo do webhook sobre "{timestamp}.{corpo bruto}"
//  - Deduplicação: data.id (id do pedido)
// Este arquivo usa apenas Web Crypto, por isso roda no Deno (Supabase) e no Node (testes).

export const HANDLED_EVENTS = ["purchase_approved", "refund", "chargeback", "refund_requested"] as const;
export const SIGNATURE_TOLERANCE_SECONDS = 300;

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function timingSafeEqual(a: string, b: string): boolean {
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  const len = Math.max(ab.length, bb.length);
  for (let i = 0; i < len; i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

export async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
}

export type VerifyResult = { ok: true; method: "signature" | "body_secret" } | { ok: false; reason: string };

export async function verifyCaktoRequest(opts: {
  rawBody: string;
  timestampHeader: string | null;
  signatureHeader: string | null;
  secret: string;
  allowBodySecret: boolean;
  nowSeconds?: number;
}): Promise<VerifyResult> {
  const { rawBody, timestampHeader, signatureHeader, secret, allowBodySecret } = opts;
  if (!secret) return { ok: false, reason: "secret_not_configured" };
  const now = opts.nowSeconds ?? Math.floor(Date.now() / 1000);

  if (signatureHeader) {
    if (!timestampHeader || !/^\d+$/.test(timestampHeader)) return { ok: false, reason: "missing_timestamp" };
    const ts = Number(timestampHeader);
    if (Math.abs(now - ts) > SIGNATURE_TOLERANCE_SECONDS) return { ok: false, reason: "timestamp_out_of_range" };
    const expected = await hmacHex(secret, `${timestampHeader}.${rawBody}`);
    const provided = signatureHeader
      .split(",")
      .map((p) => p.trim())
      .filter((p) => p.startsWith("v1="))
      .map((p) => p.slice(3));
    if (provided.length === 0) return { ok: false, reason: "unsupported_signature_version" };
    return provided.some((p) => timingSafeEqual(p.toLowerCase(), expected))
      ? { ok: true, method: "signature" }
      : { ok: false, reason: "invalid_signature" };
  }

  if (!allowBodySecret) return { ok: false, reason: "missing_signature" };
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return { ok: false, reason: "invalid_json" };
  }
  const given = typeof (body as { secret?: unknown })?.secret === "string" ? (body as { secret: string }).secret : "";
  return given && timingSafeEqual(given, secret) ? { ok: true, method: "body_secret" } : { ok: false, reason: "invalid_secret" };
}

export type CaktoPayload = {
  event?: string;
  secret?: string;
  data?: {
    id?: string;
    status?: string;
    customer?: { email?: string; name?: string };
    product?: { id?: string; short_id?: string; name?: string };
    [k: string]: unknown;
  };
};

/** Chave de idempotência: evento + id do pedido. */
export function eventKey(p: CaktoPayload): string | null {
  const id = p?.data?.id;
  if (!p?.event || !id) return null;
  return `${p.event}:${id}`;
}

/** Remove campos sensíveis antes de guardar o evento. */
export function sanitizePayload(p: CaktoPayload): CaktoPayload {
  const clone = JSON.parse(JSON.stringify(p ?? {})) as CaktoPayload & { data?: Record<string, unknown> };
  delete clone.secret;
  const c = clone.data?.customer as Record<string, unknown> | undefined;
  if (c) {
    delete c.docNumber;
    delete c.phone;
  }
  for (const k of ["card", "pix", "boleto", "picpay"]) delete clone.data?.[k];
  return clone;
}

export function parseProductIds(value: string | undefined | null): string[] {
  return (value ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}
