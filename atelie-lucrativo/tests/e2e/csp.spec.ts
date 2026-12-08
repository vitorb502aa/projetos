// Roda o build de produção com a Content-Security-Policy de netlify.toml e
// garante que nenhuma tela ou exportação seja bloqueada por ela.
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { installMock, SUPABASE_URL, USER_ID } from "./mock-backend";

const toml = readFileSync(new URL("../../netlify.toml", import.meta.url), "utf8");
const CSP = /Content-Security-Policy = "([^"]+)"/.exec(toml)![1]
  // o backend simulado responde em outro host; o resto da política fica igual
  .replace(/https:\/\/\*\.supabase\.co/g, SUPABASE_URL).replace(/wss:\/\/\*\.supabase\.co/g, "");
const BASE = "http://localhost:5180";

async function withCsp(page: Page) {
  const violations: string[] = [];
  page.on("console", (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text()); });
  // no contexto (e não só na página) para valer também para o que o service worker busca
  await page.context().route(`${BASE}/**`, async (route) => {
    const r = route.request();
    if (r.resourceType() !== "document" && !(r.serviceWorker() && r.url().endsWith(".html"))) return route.fallback();
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: { ...res.headers(), "content-security-policy": CSP } });
  });
  return violations;
}

test("build de produção funciona com a CSP da hospedagem", async ({ page }) => {
  test.setTimeout(120_000);
  const violations = await withCsp(page);
  const catalog = { id: "c1", user_id: USER_ID, slug: "atelie", published: true, title: "Ateliê", description: null, artisan_bio: null, whatsapp: "11987654321", instagram: null, logo_url: null, cover_url: null, primary_color: "#9A5C65", background_color: "#FFFAF7" };
  await installMock(page, { seed: { catalogs: [catalog] } });
  for (const p of ["/", "/precificacao", "/financeiro", "/divulgacao", "/artes", "/paletas", "/agenda", "/metas", "/perfil", "/ajuda"]) {
    await page.goto(BASE + p);
    await expect(page.locator("h1").first()).toBeVisible();
  }
  // exportações geradas no navegador
  await page.goto(BASE + "/catalogo");
  await page.getByRole("button", { name: "Gerar QR Code" }).click();
  let dl = page.waitForEvent("download", { timeout: 15_000 });
  await page.getByRole("button", { name: "Baixar QR Code" }).click();
  expect((await dl).suggestedFilename()).toBe("qrcode-atelie.png");

  await page.goto(BASE + "/artes");
  await page.getByRole("button", { name: /Encomendas abertas/ }).click();
  dl = page.waitForEvent("download", { timeout: 15_000 });
  await page.getByRole("button", { name: "Baixar PNG" }).click();
  expect((await dl).suggestedFilename()).toMatch(/\.png$/);

  await page.goto(BASE + "/precificacao");
  await page.getByLabel(/^Nome da peça/).fill("Teste");
  await page.getByLabel(/^Custo total dos materiais/).fill("1000");
  dl = page.waitForEvent("download", { timeout: 15_000 });
  await page.getByRole("button", { name: "Baixar PDF" }).click();
  expect((await dl).suggestedFilename()).toMatch(/\.pdf$/);

  // service worker do PWA registrado no build
  await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker?.getRegistration()))).toBe(true);
  expect(violations).toEqual([]);
});

test("manifesto e ícones do PWA estão publicados", async ({ request }) => {
  const m = await (await request.get(`${BASE}/manifest.webmanifest`)).json();
  expect(m.name).toContain("Ateliê Lucrativo");
  expect(m.display).toBe("standalone");
  for (const i of m.icons) expect((await request.get(BASE + i.src)).status(), i.src).toBe(200);
  expect((await request.get(`${BASE}/apple-touch-icon.png`)).status()).toBe(200);
});
