import { describe, expect, it } from "vitest";
import { simulateGoal, goalProgress } from "../../src/lib/goals";
import { addDays, addMonths, dueState, endOfMonth, formatDate, periodRange, todayISO, startOfWeek } from "../../src/lib/dates";

describe("simulador de metas", () => {
  const base = { revenueGoalCents: 300000, profitGoalCents: 0, avgPriceCents: 12000, avgCostCents: 7000, avgHoursPerPiece: 4, workDays: 20, hoursPerDay: 5 };
  it("arredonda peças para cima", () => {
    const r = simulateGoal({ ...base, revenueGoalCents: 310000 });
    expect(r.piecesForRevenue).toBe(26); // 25,83
  });
  it("considera meta de lucro", () => {
    const r = simulateGoal({ ...base, profitGoalCents: 150000 });
    expect(r.piecesForProfit).toBe(30);
    expect(r.requiredPieces).toBe(30);
    expect(r.hoursNeeded).toBe(120);
    expect(r.capacityHours).toBe(100);
    expect(r.fits).toBe(false);
    expect(r.gapHours).toBe(20);
    expect(r.suggestions.length).toBeGreaterThan(0);
  });
  it("cabe na capacidade", () => {
    const r = simulateGoal(base);
    expect(r.requiredPieces).toBe(25);
    expect(r.fits).toBe(true);
    expect(r.weeklyPieces).toBe(7);
    expect(r.dailyPieces).toBe(1.3);
  });
  it("lucro impossível quando custo ≥ preço", () => {
    const r = simulateGoal({ ...base, profitGoalCents: 1000, avgCostCents: 12000 });
    expect(r.profitImpossible).toBe(true);
    expect(r.piecesForProfit).toBeNull();
  });
  it("progresso limitado a 100%", () => {
    expect(goalProgress(50000, 100000)).toBe(50);
    expect(goalProgress(200000, 100000)).toBe(100);
    expect(goalProgress(1, 0)).toBe(0);
  });
});

describe("datas", () => {
  it("hoje no fuso de São Paulo", () => {
    // 02:00 UTC de 10/03 ainda é 09/03 em São Paulo
    expect(todayISO("America/Sao_Paulo", new Date("2026-03-10T02:00:00Z"))).toBe("2026-03-09");
  });
  it("formata DD/MM/AAAA", () => expect(formatDate("2026-12-08")).toBe("08/12/2026"));
  it("operações", () => {
    expect(addDays("2026-02-27", 2)).toBe("2026-03-01");
    expect(endOfMonth("2028-02-10")).toBe("2028-02-29");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(startOfWeek("2026-12-09")).toBe("2026-12-06");
  });
  it("períodos", () => {
    expect(periodRange("mes_anterior", "2026-01-15")).toEqual({ from: "2025-12-01", to: "2025-12-31" });
    expect(periodRange("hoje", "2026-01-15")).toEqual({ from: "2026-01-15", to: "2026-01-15" });
  });
  it("prazo", () => {
    expect(dueState("2026-01-10", "2026-01-11", 3, false)).toBe("atrasada");
    expect(dueState("2026-01-12", "2026-01-11", 3, false)).toBe("proxima");
    expect(dueState("2026-01-30", "2026-01-11", 3, false)).toBe("ok");
    expect(dueState("2026-01-10", "2026-01-11", 3, true)).toBe("concluida");
  });
});
