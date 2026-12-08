// Simulador de metas. Valores em centavos.
export type GoalInput = {
  revenueGoalCents: number;
  profitGoalCents: number;
  avgPriceCents: number;
  avgCostCents: number;
  avgHoursPerPiece: number;
  workDays: number;
  hoursPerDay: number;
};

export type GoalResult = {
  piecesForRevenue: number | null;
  piecesForProfit: number | null;
  profitPerPieceCents: number;
  profitImpossible: boolean;
  requiredPieces: number;
  weeklyPieces: number;
  dailyPieces: number;
  dailyRevenueCents: number;
  hoursNeeded: number;
  capacityHours: number;
  capacityPieces: number | null;
  gapHours: number; // positivo = faltam horas
  fits: boolean;
  suggestions: string[];
};

const WEEKS_PER_MONTH = 4;

export function simulateGoal(i: GoalInput): GoalResult {
  const piecesForRevenue = i.revenueGoalCents > 0 && i.avgPriceCents > 0 ? Math.ceil(i.revenueGoalCents / i.avgPriceCents) : null;
  const profitPerPiece = i.avgPriceCents - i.avgCostCents;
  const profitImpossible = i.profitGoalCents > 0 && profitPerPiece <= 0;
  const piecesForProfit = i.profitGoalCents > 0 && profitPerPiece > 0 ? Math.ceil(i.profitGoalCents / profitPerPiece) : null;
  const required = Math.max(piecesForRevenue ?? 0, piecesForProfit ?? 0);
  const hoursNeeded = Math.round(required * i.avgHoursPerPiece * 10) / 10;
  const capacityHours = Math.round(i.workDays * i.hoursPerDay * 10) / 10;
  const capacityPieces = i.avgHoursPerPiece > 0 ? Math.floor(capacityHours / i.avgHoursPerPiece) : null;
  const gap = Math.round((hoursNeeded - capacityHours) * 10) / 10;
  const fits = gap <= 0;

  const suggestions: string[] = [];
  if (profitImpossible) suggestions.push("O preço médio não cobre o custo médio. Revise o preço das peças antes de pensar na meta de lucro.");
  if (!fits && required > 0) {
    if (capacityPieces !== null && i.avgPriceCents > 0 && capacityPieces > 0) {
      const priceNeeded = Math.ceil(i.revenueGoalCents / capacityPieces);
      suggestions.push(`Com o tempo disponível você produz cerca de ${capacityPieces} peças. Para a mesma meta, o preço médio teria de ficar perto de ${(priceNeeded / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.`);
    }
    suggestions.push("Reduza o tempo por peça com modelos mais simples ou produção em série.");
    suggestions.push("Ofereça peças de maior valor (kits, personalização) para vender menos unidades.");
    suggestions.push("Ajuste a meta para um valor compatível com as horas que você tem.");
  }
  return {
    piecesForRevenue,
    piecesForProfit,
    profitPerPieceCents: profitPerPiece,
    profitImpossible,
    requiredPieces: required,
    weeklyPieces: Math.ceil(required / WEEKS_PER_MONTH),
    dailyPieces: i.workDays > 0 ? Math.round((required / i.workDays) * 10) / 10 : 0,
    dailyRevenueCents: i.workDays > 0 ? Math.ceil(i.revenueGoalCents / i.workDays) : 0,
    hoursNeeded,
    capacityHours,
    capacityPieces,
    gapHours: gap,
    fits,
    suggestions,
  };
}

export function goalProgress(currentCents: number, goalCents: number): number {
  if (goalCents <= 0) return 0;
  return Math.min(100, Math.round((currentCents / goalCents) * 1000) / 10);
}
