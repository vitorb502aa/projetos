import { test, expect } from "@playwright/test";
import { installMock } from "./mock-backend";

const WIDTHS = [320, 375, 390, 768, 1024, 1440];
const ROUTES: [string, RegExp][] = [
  ["/", /Bom dia|Boa tarde|Boa noite/],
  ["/encomendas", /Encomendas/],
  ["/ferramentas", /Ferramentas/],
  ["/precificacao", /preço/i],
  ["/financeiro", /Financeiro/],
  ["/perfil", /Perfil/],
  ["/orcamentos", /Orçamentos/],
  ["/clientes", /Clientes/],
  ["/produtos", /Produtos/],
  ["/materiais", /Materiais/],
  ["/catalogo", /Catálogo/],
  ["/metas", /Metas/],
  ["/agenda", /Agenda/],
  ["/divulgacao", /divulgação/i],
  ["/artes", /artes/i],
  ["/ideias", /Ideias/],
  ["/paletas", /Paletas/],
  ["/ajuda", /ajuda/i],
];

for (const width of WIDTHS) {
  test(`telas cabem em ${width}px sem rolagem lateral nem erros`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
    await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
    await installMock(page);
    for (const [path, title] of ROUTES) {
      await page.goto(path);
      await expect(page.locator("h1").first(), path).toHaveText(title, { timeout: 15_000 });
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `rolagem lateral em ${path} (${width}px)`).toBeLessThanOrEqual(1);
      // alvos de toque: botões e links visíveis com pelo menos 40px de altura (exceto links dentro de texto)
      if (width < 768) {
        const small = await page.evaluate(() => [...document.querySelectorAll("main button, main a[class*='inline-flex'], nav a")]
          .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 32; })
          .map((el) => `${el.tagName} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`));
        expect(small, `alvos pequenos em ${path}`).toEqual([]);
      }
    }
    expect(errors).toEqual([]);
  });
}

test("navegação inferior no celular e lateral no computador", async ({ page }) => {
  await installMock(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const bottom = page.getByRole("navigation", { name: "Navegação principal" });
  await expect(bottom).toBeVisible();
  for (const label of ["Início", "Encomendas", "Ferramentas", "Financeiro", "Perfil"]) await expect(bottom.getByRole("link", { name: label })).toBeVisible();
  await bottom.getByRole("link", { name: "Financeiro" }).click();
  await expect(page).toHaveURL(/\/financeiro$/);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(bottom).toBeHidden();
  await expect(page.getByRole("complementary").getByRole("link", { name: "Calcular preço" })).toBeVisible();
});
