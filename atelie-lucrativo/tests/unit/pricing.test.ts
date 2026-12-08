import { describe, expect, it } from "vitest";
import { calculatePrice, emptyPricingInput, materialCostCents, breakdownForResult, marginToMarkupPct, PricingError } from "../../src/lib/pricing";
import { convert, IncompatibleUnitsError } from "../../src/lib/units";
import { formatBRL, parseBRL, maskBRLInput } from "../../src/lib/money";

describe("custo proporcional de materiais", () => {
  it("novelo de 100 g por R$ 20,00, usando 35 g = R$ 7,00", () => {
    expect(materialCostCents({ packageQuantity: 100, packageUnit: "g", packagePriceCents: 2000, usedQuantity: 35, usedUnit: "g" })).toBe(700);
  });
  it("converte kg comprado e g usado", () => {
    // 1 kg de enchimento por R$ 35,00; usa 120 g = R$ 4,20
    expect(materialCostCents({ packageQuantity: 1, packageUnit: "kg", packagePriceCents: 3500, usedQuantity: 120, usedUnit: "g" })).toBe(420);
  });
  it("converte metros e centímetros", () => {
    // fita de 10 m por R$ 8,90; usa 45 cm = 0,40 (8,90/1000cm*45 = 0,4005)
    expect(materialCostCents({ packageQuantity: 10, packageUnit: "m", packagePriceCents: 890, usedQuantity: 45, usedUnit: "cm" })).toBe(40);
  });
  it("litros e mililitros", () => {
    expect(materialCostCents({ packageQuantity: 1, packageUnit: "l", packagePriceCents: 2400, usedQuantity: 50, usedUnit: "ml" })).toBe(120);
  });
  it("impede unidades incompatíveis", () => {
    expect(() => materialCostCents({ packageQuantity: 100, packageUnit: "g", packagePriceCents: 2000, usedQuantity: 1, usedUnit: "m" })).toThrow(IncompatibleUnitsError);
    expect(() => convert(1, "un", "g")).toThrow(IncompatibleUnitsError);
  });
  it("conversão sem resíduo de ponto flutuante", () => {
    expect(convert(0.3, "kg", "g")).toBe(300);
    expect(convert(12.5, "cm", "m")).toBe(0.125);
  });
  it("quantidade comprada zero é rejeitada", () => {
    expect(() => materialCostCents({ packageQuantity: 0, packageUnit: "g", packagePriceCents: 2000, usedQuantity: 1, usedUnit: "g" })).toThrow();
  });
});

describe("cálculo de preço", () => {
  const base = { ...emptyPricingInput(), materialsCents: 3000, hours: 4, hourlyRateCents: 1500, packagingCents: 500, marginPct: 30 };

  it("mão de obra = horas × valor da hora", () => {
    expect(calculatePrice(base).laborCents).toBe(6000);
  });

  it("preço sugerido = custo base ÷ (1 − margem) — margem, não markup", () => {
    const r = calculatePrice(base);
    expect(r.baseCostCents).toBe(9500);
    // 9500 / 0,7 = 13571,43 -> arredonda para cima 13572
    expect(r.suggestedPriceCents).toBe(13572);
    expect(r.suggested.profitCents).toBe(13572 - 9500);
    expect(r.suggested.effectiveMarginPct).toBeCloseTo(30, 1);
    // markup de 30% daria 12350: garantir que não é isso
    expect(r.suggestedPriceCents).not.toBe(12350);
  });

  it("taxas percentuais e fixas", () => {
    const r = calculatePrice({ ...base, paymentFeePct: 5, paymentFeeFixedCents: 100 });
    // (9500 + 100) / (1 − 0,30 − 0,05) = 14769,23 -> 14770
    expect(r.suggestedPriceCents).toBe(14770);
    const b = r.suggested;
    expect(b.feesCents).toBe(Math.round(14770 * 0.05) + 100);
    expect(b.profitCents).toBe(14770 - 9500 - b.feesCents);
    expect(b.effectiveMarginPct).toBeCloseTo(30, 0);
  });

  it("preço mínimo cobre custos e taxas com lucro ≥ 0", () => {
    const r = calculatePrice({ ...base, paymentFeePct: 4.99, paymentFeeFixedCents: 49 });
    expect(r.minimum.profitCents).toBeGreaterThanOrEqual(0);
    expect(r.minimum.profitCents).toBeLessThanOrEqual(1);
  });

  it("despesas indiretas: fixas ÷ horas produtivas × horas da peça", () => {
    const r = calculatePrice({ ...base, fixedExpensesMonthCents: 40000, productiveHoursMonth: 100 });
    expect(r.indirectPerHourCents).toBe(400);
    expect(r.indirectCents).toBe(1600);
    expect(r.baseCostCents).toBe(9500 + 1600);
  });

  it("não conta despesa indireta se desativada (evita contar duas vezes)", () => {
    const r = calculatePrice({ ...base, fixedExpensesMonthCents: 40000, productiveHoursMonth: 100, includeIndirect: false });
    expect(r.indirectCents).toBe(0);
  });

  it("desperdício incide só sobre materiais", () => {
    const r = calculatePrice({ ...base, wastePct: 10 });
    expect(r.wasteCents).toBe(300);
  });

  it("modo avançado soma os itens", () => {
    const r = calculatePrice({
      ...base,
      materialsCents: 99999,
      items: [
        { name: "Fio", packageQuantity: 100, packageUnit: "g", packagePriceCents: 2000, usedQuantity: 35, usedUnit: "g" },
        { name: "Olhos", packageQuantity: 20, packageUnit: "un", packagePriceCents: 600, usedQuantity: 2, usedUnit: "un" },
      ],
    });
    expect(r.materialsCents).toBe(700 + 60);
  });

  it("bloqueia margem + taxas ≥ 100%", () => {
    expect(() => calculatePrice({ ...base, marginPct: 90, paymentFeePct: 10 })).toThrow(PricingError);
    expect(() => calculatePrice({ ...base, marginPct: 100 })).toThrow(PricingError);
  });

  it("valores negativos são rejeitados", () => {
    expect(() => calculatePrice({ ...base, hours: -1 })).toThrow(PricingError);
  });

  it("preço personalizado recalcula lucro e margem", () => {
    const r = calculatePrice(base);
    const b = breakdownForResult(r, 15000, base);
    expect(b.profitCents).toBe(5500);
    expect(b.effectiveMarginPct).toBeCloseTo(36.67, 2);
    expect(b.artisanEarningsCents).toBe(6000 + 5500);
    const loss = breakdownForResult(r, 9000, base);
    expect(loss.profitCents).toBe(-500);
  });

  it("tudo zerado resulta em zero", () => {
    const r = calculatePrice(emptyPricingInput());
    expect(r.suggestedPriceCents).toBe(0);
    expect(r.minimumPriceCents).toBe(0);
  });

  it("margem 30% equivale a markup de 42,86%", () => {
    expect(marginToMarkupPct(30)).toBe(42.86);
  });
});

describe("dinheiro", () => {
  it("formata em reais", () => {
    expect(formatBRL(123456)).toBe("R$ 1.234,56");
    expect(formatBRL(0)).toBe("R$ 0,00");
    expect(formatBRL(5)).toBe("R$ 0,05");
  });
  it("lê valores digitados", () => {
    expect(parseBRL("1.234,56")).toBe(123456);
    expect(parseBRL("R$ 10,5")).toBe(1050);
    expect(parseBRL("12")).toBe(1200);
    expect(parseBRL("12.5")).toBe(1250);
    expect(parseBRL("1.000")).toBe(100000);
    expect(parseBRL("abc")).toBeNull();
    expect(parseBRL("1,234")).toBeNull();
  });
  it("0,1 + 0,2 em centavos é exato", () => {
    expect((parseBRL("0,10")! + parseBRL("0,20")!)).toBe(30);
  });
  it("máscara de digitação", () => {
    expect(maskBRLInput("12345")).toEqual({ text: "123,45", cents: 12345 });
    expect(maskBRLInput("")).toEqual({ text: "", cents: 0 });
  });
});
