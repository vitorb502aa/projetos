import { describe, expect, it } from "vitest";
import { verifyCaktoRequest, hmacHex, eventKey, sanitizePayload, parseProductIds } from "../../supabase/functions/_shared/cakto";

const secret = "b3f1a9c2-7b4d-4a8e-9f01-2c6d5b8a4e37";
const body = JSON.stringify({ secret, event: "purchase_approved", data: { id: "ord-1", customer: { email: "a@b.com", docNumber: "123", phone: "55" }, product: { id: "p1" }, card: { last4: "1234" } } });

describe("webhook Cakto", () => {
  it("aceita assinatura HMAC válida", async () => {
    const ts = "1700000000";
    const sig = await hmacHex(secret, `${ts}.${body}`);
    const r = await verifyCaktoRequest({ rawBody: body, timestampHeader: ts, signatureHeader: `v1=${sig}`, secret, allowBodySecret: false, nowSeconds: 1700000100 });
    expect(r).toEqual({ ok: true, method: "signature" });
  });
  it("rejeita assinatura de outro corpo", async () => {
    const ts = "1700000000";
    const sig = await hmacHex(secret, `${ts}.${body}x`);
    const r = await verifyCaktoRequest({ rawBody: body, timestampHeader: ts, signatureHeader: `v1=${sig}`, secret, allowBodySecret: true, nowSeconds: 1700000000 });
    expect(r.ok).toBe(false);
  });
  it("rejeita timestamp antigo (replay)", async () => {
    const ts = "1700000000";
    const sig = await hmacHex(secret, `${ts}.${body}`);
    const r = await verifyCaktoRequest({ rawBody: body, timestampHeader: ts, signatureHeader: `v1=${sig}`, secret, allowBodySecret: false, nowSeconds: 1700000000 + 301 });
    expect(r).toEqual({ ok: false, reason: "timestamp_out_of_range" });
  });
  it("sem assinatura só aceita o segredo do corpo se permitido", async () => {
    expect((await verifyCaktoRequest({ rawBody: body, timestampHeader: null, signatureHeader: null, secret, allowBodySecret: false })).ok).toBe(false);
    expect(await verifyCaktoRequest({ rawBody: body, timestampHeader: null, signatureHeader: null, secret, allowBodySecret: true })).toEqual({ ok: true, method: "body_secret" });
    const wrong = body.replace(secret, "x");
    expect((await verifyCaktoRequest({ rawBody: wrong, timestampHeader: null, signatureHeader: null, secret, allowBodySecret: true })).ok).toBe(false);
  });
  it("sem segredo configurado, recusa tudo", async () => {
    expect((await verifyCaktoRequest({ rawBody: body, timestampHeader: null, signatureHeader: null, secret: "", allowBodySecret: true })).ok).toBe(false);
  });
  it("chave de idempotência e limpeza de dados sensíveis", () => {
    const p = JSON.parse(body);
    expect(eventKey(p)).toBe("purchase_approved:ord-1");
    const s = sanitizePayload(p) as Record<string, any>;
    expect(s.secret).toBeUndefined();
    expect(s.data.customer.docNumber).toBeUndefined();
    expect(s.data.card).toBeUndefined();
    expect(s.data.customer.email).toBe("a@b.com");
    expect(eventKey({ event: "checkout_abandonment", data: {} })).toBeNull();
  });
  it("lista de produtos", () => expect(parseProductIds(" a, b ,,c")).toEqual(["a", "b", "c"]));
});
