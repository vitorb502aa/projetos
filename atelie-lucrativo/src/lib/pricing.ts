// Calculadora de precificação. Todos os valores em centavos; percentuais em 0–100.
import { convert, type Unit } from "./units";

export type MaterialLine = {
  name: string;
  packageQuantity: number;
  packageUnit: Unit;
  packagePriceCents: number;
  usedQuantity: number;
  usedUnit: Unit;
  materialId?: string | null;
  category?: string | null;
};

/** Custo do material = valor pago ÷ quantidade comprada × quantidade utilizada (convertendo unidades). */
export function materialCostCents(m: Pick<MaterialLine, "packageQuantity" | "packageUnit" | "packagePriceCents" | "usedQuantity" | "usedUnit">): number {
  if (!(m.packageQuantity > 0)) throw new Error("A quantidade comprada precisa ser maior que zero.");
  if (m.usedQuantity < 0 || m.packagePriceCents < 0) throw new Error("Use apenas valores positivos.");
  const used = convert(m.usedQuantity, m.usedUnit, m.packageUnit);
  return Math.round((m.packagePriceCents / m.packageQuantity) * used);
}

export type PricingInput = {
  /** Modo simples: custo total dos materiais. No avançado é ignorado se houver itens. */
  materialsCents: number;
  items?: MaterialLine[];
  wastePct: number; // desperdício aplicado sobre os materiais
  hours: number;
  hourlyRateCents: number;
  packagingCents: number;
  energyCents: number;
  shippingAbsorbedCents: number;
  otherCostsCents: number;
  /** Rateio das despesas fixas: só entra quando as duas informações existirem. */
  fixedExpensesMonthCents: number;
  productiveHoursMonth: number;
  includeIndirect: boolean;
  marginPct: number;
  paymentFeePct: number;
  paymentFeeFixedCents: number;
  commissionPct: number;
  taxPct: number;
};

export const emptyPricingInput = (): PricingInput => ({
  materialsCents: 0,
  items: [],
  wastePct: 0,
  hours: 0,
  hourlyRateCents: 0,
  packagingCents: 0,
  energyCents: 0,
  shippingAbsorbedCents: 0,
  otherCostsCents: 0,
  fixedExpensesMonthCents: 0,
  productiveHoursMonth: 0,
  includeIndirect: true,
  marginPct: 30,
  paymentFeePct: 0,
  paymentFeeFixedCents: 0,
  commissionPct: 0,
  taxPct: 0,
});

export type PricingResult = {
  materialsCents: number;
  wasteCents: number;
  laborCents: number;
  indirectPerHourCents: number;
  indirectCents: number;
  extrasCents: number;
  baseCostCents: number;
  percentFeesDecimal: number;
  minimumPriceCents: number;
  suggestedPriceCents: number;
  suggested: PriceBreakdown;
  minimum: PriceBreakdown;
};

export type PriceBreakdown = {
  priceCents: number;
  feesCents: number;
  profitCents: number;
  effectiveMarginPct: number;
  artisanEarningsCents: number; // mão de obra + lucro
};

export class PricingError extends Error {}

function nonNeg(n: number, label: string) {
  if (!Number.isFinite(n) || n < 0) throw new PricingError(`${label}: informe um valor igual ou maior que zero.`);
  return n;
}

export function calculatePrice(input: PricingInput): PricingResult {
  const margin = nonNeg(input.marginPct, "Margem") / 100;
  const pctFees = (nonNeg(input.paymentFeePct, "Taxa de pagamento") + nonNeg(input.commissionPct, "Comissão") + nonNeg(input.taxPct, "Impostos")) / 100;
  if (margin + pctFees >= 1) {
    throw new PricingError("A margem somada às taxas percentuais precisa ficar abaixo de 100%. Reduza a margem ou as taxas.");
  }
  const materials = input.items && input.items.length > 0
    ? input.items.reduce((s, it) => s + materialCostCents(it), 0)
    : nonNeg(input.materialsCents, "Materiais");
  const waste = Math.round(materials * (nonNeg(input.wastePct, "Desperdício") / 100));
  const labor = Math.round(nonNeg(input.hours, "Horas") * nonNeg(input.hourlyRateCents, "Valor da hora"));
  const indirectPerHour = input.includeIndirect && input.productiveHoursMonth > 0
    ? nonNeg(input.fixedExpensesMonthCents, "Despesas fixas") / input.productiveHoursMonth
    : 0;
  const indirect = Math.round(indirectPerHour * input.hours);
  const extras = nonNeg(input.packagingCents, "Embalagem") + nonNeg(input.energyCents, "Energia") +
    nonNeg(input.shippingAbsorbedCents, "Frete") + nonNeg(input.otherCostsCents, "Outros custos");
  const base = materials + waste + labor + indirect + extras;
  const fixedFee = nonNeg(input.paymentFeeFixedCents, "Taxa fixa");

  // Preço mínimo: cobre custos e taxas, lucro zero. Arredonda para cima para não ficar abaixo do custo.
  const minimum = base + fixedFee === 0 ? 0 : Math.ceil((base + fixedFee) / (1 - pctFees) - 1e-9);
  // Preço sugerido = (custo base + taxas fixas) ÷ (1 − margem − taxas percentuais)
  const suggested = base + fixedFee === 0 ? 0 : Math.ceil((base + fixedFee) / (1 - margin - pctFees) - 1e-9);

  const ctx = { base, labor, pctFees, fixedFee };
  return {
    materialsCents: materials,
    wasteCents: waste,
    laborCents: labor,
    indirectPerHourCents: Math.round(indirectPerHour),
    indirectCents: indirect,
    extrasCents: extras,
    baseCostCents: base,
    percentFeesDecimal: pctFees,
    minimumPriceCents: minimum,
    suggestedPriceCents: suggested,
    suggested: breakdownAt(suggested, ctx),
    minimum: breakdownAt(minimum, ctx),
  };
}

/** Recalcula taxas, lucro e margem efetiva para qualquer preço (inclusive o personalizado). */
export function breakdownAt(priceCents: number, ctx: { base: number; labor: number; pctFees: number; fixedFee: number }): PriceBreakdown {
  const fees = priceCents > 0 ? Math.round(priceCents * ctx.pctFees) + ctx.fixedFee : 0;
  const profit = priceCents - ctx.base - fees;
  return {
    priceCents,
    feesCents: fees,
    profitCents: profit,
    effectiveMarginPct: priceCents > 0 ? Math.round((profit / priceCents) * 10000) / 100 : 0,
    artisanEarningsCents: ctx.labor + profit,
  };
}

export function breakdownForResult(r: PricingResult, priceCents: number, input: PricingInput): PriceBreakdown {
  return breakdownAt(priceCents, {
    base: r.baseCostCents,
    labor: r.laborCents,
    pctFees: r.percentFeesDecimal,
    fixedFee: input.paymentFeeFixedCents,
  });
}

/** Markup equivalente a uma margem (para a ajuda: margem 30% = markup 42,86%). */
export function marginToMarkupPct(marginPct: number): number {
  if (marginPct >= 100) return Infinity;
  return Math.round((marginPct / (100 - marginPct)) * 10000) / 100;
}
