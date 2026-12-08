import { test, expect, type Download } from "@playwright/test";
import { readFileSync } from "node:fs";
import { installMock, USER_ID } from "./mock-backend";

async function bytes(d: Download) { return readFileSync(await d.path()); }
function pngSize(b: Buffer) { expect(b.subarray(1, 4).toString()).toBe("PNG"); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

test.describe("acesso", () => {
  test("sem login vai para a tela de entrada", async ({ page }) => {
    await installMock(page, { loggedOut: true });
    await page.goto("/financeiro");
    await expect(page).toHaveURL(/\/entrar/);
    await expect(page.getByRole("button", { name: /Entrar/ }).first()).toBeVisible();
  });
  test("conta sem compra confirmada não entra no app", async ({ page }) => {
    await installMock(page, { hasAccess: false });
    await page.goto("/");
    await expect(page).toHaveURL(/\/acesso-pendente/);
  });
  test("usuária comum não abre o painel admin", async ({ page }) => {
    await installMock(page, { isAdmin: false });
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/$/);
  });
  test("primeiro acesso leva ao onboarding", async ({ page }) => {
    await installMock(page, { onboarded: false });
    await page.goto("/");
    await expect(page).toHaveURL(/\/boas-vindas/);
  });
});

test("calculadora: preço pela fórmula, bloqueio de margem, salvar e PDF", async ({ page }) => {
  const { calls } = await installMock(page);
  await page.goto("/precificacao");
  await page.getByLabel(/^Nome\ da\ peça/).fill("Naninha coelho");
  await page.getByLabel(/^Custo\ total\ dos\ materiais/).fill("3000");
  await page.getByLabel(/^Horas\ de\ trabalho/).fill("2");
  await page.getByLabel(/^Valor\ da\ sua\ hora/).fill("2000");
  const indirect = page.getByRole("switch", { name: /Incluir despesas fixas/ });
  if (await indirect.isChecked()) await indirect.uncheck({ force: true });
  await page.getByLabel(/^Margem\ de\ lucro\ desejada/).fill("30");
  await page.getByLabel(/^Taxa\ da\ maquininha\ ou\ link/).fill("5");
  await page.getByLabel(/^Taxa\ fixa\ por\ venda/).fill("0");
  // (3000 + 4000) / (1 - 0,30 - 0,05) = 10769,23 → arredonda para cima: R$ 107,70
  await expect(page.getByText("R$ 107,70").first()).toBeVisible();
  await page.getByLabel(/^Margem\ de\ lucro\ desejada/).fill("95");
  await expect(page.getByRole("alert")).toContainText(/100%/);
  await page.getByLabel(/^Margem\ de\ lucro\ desejada/).fill("30");
  await expect(page.getByText("R$ 107,70").first()).toBeVisible();

  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar PDF" }).click();
  const pdf = await bytes(await dl);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.length).toBeGreaterThan(2000);

  await page.getByRole("button", { name: "Salvar cálculo" }).click();
  await expect.poll(() => calls.filter((c) => c.method === "POST" && c.path.startsWith("/rest/v1/pricing_calculations")).length).toBeGreaterThan(0);
  const saved = calls.find((c) => c.method === "POST" && c.path.startsWith("/rest/v1/pricing_calculations"))!.body as Record<string, unknown>;
  expect(saved.suggested_price_cents ?? saved.final_price_cents).toBe(10770);
});

test("criador de artes exporta PNG nos três formatos", async ({ page }) => {
  await installMock(page);
  await page.goto("/artes");
  await page.getByRole("button", { name: /Encomendas abertas/ }).click();
  await page.getByLabel(/^Título/).fill("Agenda de dezembro aberta");
  for (const [fmt, w, h] of [["quadrado", 1080, 1080], ["vertical", 1080, 1350], ["stories", 1080, 1920]] as const) {
    await page.getByLabel(/^Formato/).selectOption(fmt);
    const dl = page.waitForEvent("download");
    await page.getByRole("button", { name: "Baixar PNG" }).click();
    const d = await dl;
    expect(d.suggestedFilename()).toBe(`arte-encomendas-abertas-${fmt}.png`);
    expect(pngSize(await bytes(d))).toEqual({ w, h });
  }
});

test("divulgação: 3 opções, regenerar, favoritar e WhatsApp sem envio automático", async ({ page }) => {
  const { calls } = await installMock(page);
  await page.goto("/divulgacao");
  await page.getByLabel(/^Produto/).fill("Móbile de nuvens");
  await page.getByRole("button", { name: "Gerar 3 opções" }).click();
  const boxes = page.getByRole("textbox", { name: /Opção \d/ });
  await expect(boxes).toHaveCount(3);
  const first = await boxes.first().inputValue();
  expect(first).toMatch(/móbile de nuvens/i);
  await page.getByRole("button", { name: "Gerar outras" }).click();
  await expect.poll(async () => boxes.first().inputValue()).not.toBe(first);
  const wa = page.getByRole("link", { name: "Abrir no WhatsApp" }).first();
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);
  await page.getByRole("button", { name: "Favoritar" }).first().click();
  await expect.poll(() => calls.some((c) => c.method === "POST" && c.path.startsWith("/rest/v1/saved_marketing_contents"))).toBe(true);
  await page.getByRole("tab", { name: "Mensagens prontas" }).click();
  await page.getByLabel(/^Nome\ da\ cliente/).fill("Joana");
  await expect(page.getByText(/Oi, Joana!/).first()).toBeVisible();
  await page.getByRole("tab", { name: "Calendário" }).click();
  await page.getByRole("button", { name: "Criar plano de 30 dias" }).click();
  await expect.poll(() => (calls.find((c) => c.method === "POST" && c.path.startsWith("/rest/v1/content_calendar_items"))?.body as unknown[] | undefined)?.length).toBe(30);
  await expect(page.getByText("Apresente-se")).toBeVisible();
});

test("catálogo: QR Code baixado e página pública sem custos", async ({ page }) => {
  const catalog = { id: "c1", user_id: USER_ID, slug: "atelie-da-maria", published: true, title: "Ateliê da Maria", description: "Peças de crochê", artisan_bio: null, whatsapp: "11987654321", instagram: "atelie.maria", logo_url: null, cover_url: null, primary_color: "#9A5C65", background_color: "#FFFAF7" };
  await installMock(page, {
    seed: { catalogs: [catalog] },
    rpc: { get_public_catalog: () => ({ ...catalog, categories: [], products: [{ id: "p1", name: "Naninha Coelho", description: "Macia", category_id: null, production_days: 10, dimensions: null, materials_text: null, availability: "sob_encomenda", customization: null, price_cents: 8990, promo_price_cents: null, images: [] }] }) },
  });
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Gerar QR Code" }).click();
  await expect(page.getByAltText("QR Code do catálogo")).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar QR Code" }).click();
  const qr = pngSize(await bytes(await dl));
  expect(qr.w).toBeGreaterThanOrEqual(512);

  await page.goto("/catalogo/atelie-da-maria");
  await expect(page.getByText("Naninha Coelho")).toBeVisible();
  await expect(page.getByText("R$ 89,90").first()).toBeVisible();
  const html = await page.content();
  expect(html).not.toMatch(/cost_cents|lucro|Custo/);
  await page.getByText("Naninha Coelho").click();
  const href = await page.getByRole("link", { name: "Encomendar pelo WhatsApp" }).getAttribute("href");
  expect(decodeURIComponent(href!)).toContain("Naninha Coelho");
  expect(href).toMatch(/^https:\/\/wa\.me\/5511987654321\?text=/);
});

test("financeiro: exportação CSV compatível com Excel", async ({ page }) => {
  await installMock(page, {
    seed: {
      financial_categories: [{ id: "cat1", user_id: USER_ID, name: "Materiais", kind: "despesa", is_default: true }],
      financial_transactions: [
        { id: "t1", user_id: USER_ID, kind: "despesa", description: "=Fio rosa", amount_cents: 4590, occurred_on: today, category_id: "cat1", payment_method: "Pix", order_id: null, order_payment_id: null, source: "manual", notes: null, created_at: new Date().toISOString() },
        { id: "t2", user_id: USER_ID, kind: "receita", description: "Venda feira", amount_cents: 12000, occurred_on: today, category_id: null, payment_method: "Dinheiro", order_id: null, order_payment_id: null, source: "manual", notes: null, created_at: new Date().toISOString() },
      ],
    },
  });
  await page.goto("/financeiro");
  await expect(page.getByText("Venda feira")).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "CSV" }).click();
  const csv = (await bytes(await dl)).toString("utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain(";");
  expect(csv).toContain("-45,90");
  expect(csv).toContain("120,00");
  expect(csv).toContain("'=Fio rosa"); // fórmulas neutralizadas
  const dl2 = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF" }).click();
  expect((await bytes(await dl2)).subarray(0, 5).toString()).toBe("%PDF-");
});

test("paletas: favoritar e usar em encomenda", async ({ page }) => {
  const { calls } = await installMock(page);
  await page.goto("/paletas");
  await page.getByLabel(/^Pesquisar\ paletas/).fill("Fazendinha");
  await page.getByRole("button", { name: "Favoritar paleta" }).first().click();
  await expect.poll(() => calls.find((c) => c.method === "POST" && c.path.startsWith("/rest/v1/favorite_palettes"))?.body).toEqual({ palette_key: "infantil-fazendinha" });
  await page.getByRole("link", { name: "Usar em encomenda" }).first().click();
  await expect(page).toHaveURL(/\/encomendas\/nova\?paleta=infantil-fazendinha/);
  await expect(page.getByLabel(/^Paleta\ de\ cores/)).toHaveValue("infantil-fazendinha");
});

test("perfil: baixar meus dados em JSON", async ({ page }) => {
  await installMock(page);
  await page.goto("/perfil");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar meus dados" }).click();
  const d = await dl;
  expect(d.suggestedFilename()).toMatch(/^atelie-lucrativo-dados-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse((await bytes(d)).toString());
  expect(data.profile.email).toBeTruthy();
});

test("sem internet mostra aviso claro", async ({ page, context }) => {
  await installMock(page);
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText(/Você está sem internet/)).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/Você está sem internet/)).toBeHidden();
});

test("metas: simula, arredonda para cima e avisa falta de tempo", async ({ page }) => {
  const { calls } = await installMock(page);
  await page.goto("/metas");
  await page.getByLabel(/^Quanto\ quer\ faturar/).fill("300000");
  await page.getByLabel(/^Preço\ médio\ por\ peça/).fill("14000");
  await page.getByLabel(/^Horas\ para\ fazer\ uma\ peça/).fill("6");
  await page.getByLabel(/^Dias\ de\ trabalho\ no\ mês/).fill("20");
  await page.getByLabel(/^Horas\ por\ dia/).fill("4");
  // 3000 / 140 = 21,43 → 22 peças; 22 × 6 h = 132 h > 80 h disponíveis
  await expect(page.locator("text=Peças no mês").locator("..")).toContainText("22");
  await expect(page.getByText("Sua meta passa do tempo disponível")).toBeVisible();
  await page.getByRole("button", { name: /Salvar meta/ }).click();
  await expect.poll(() => calls.some((c) => c.method === "POST" && c.path.includes("sales_goals") && c.path.includes("on_conflict=user_id%2Cmonth"))).toBe(true);
});
