import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Target, CheckCircle2, AlertTriangle, Save } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave, useToday } from "@/hooks/data";
import { useProfile } from "@/hooks/auth";
import { addMonths, monthLabel, startOfMonth, endOfMonth } from "@/lib/dates";
import { formatBRL } from "@/lib/money";
import { goalProgress, simulateGoal } from "@/lib/goals";
import { Button, Card, DecimalInput, ErrorState, Field, MoneyInput, PageHeader, ProgressThread, Select, Spinner, Stat } from "@/components/ui";
import type { DashboardSummary, SalesGoal } from "@/types/db";

type Draft = Omit<SalesGoal, "id">;
const blank = (month: string): Draft => ({ month, revenue_goal_cents: 0, profit_goal_cents: 0, avg_price_cents: 0, avg_cost_cents: 0, avg_hours_per_piece: 0, work_days: 22, hours_per_day: 6 });

export default function Goals() {
  const today = useToday();
  const { data: profile } = useProfile();
  const [month, setMonth] = useState(startOfMonth(today));
  const months = useMemo(() => Array.from({ length: 7 }, (_, i) => addMonths(startOfMonth(today), i - 2)), [today]);

  const goal = useQuery({ queryKey: ["sales_goals", month], queryFn: async () => (await must(supabase.from("sales_goals").select("*").eq("month", month).maybeSingle())) as SalesGoal | null });
  const summary = useQuery({ queryKey: ["dashboard", month, endOfMonth(month)], queryFn: async () => must(supabase.rpc("dashboard_summary", { p_from: month, p_to: endOfMonth(month) })) as Promise<DashboardSummary> });
  const [d, setD] = useState<Draft>(blank(month));

  useEffect(() => {
    if (goal.isLoading) return;
    if (goal.data) {
      const { id: _id, ...rest } = goal.data;
      setD({ ...rest, avg_hours_per_piece: Number(rest.avg_hours_per_piece), hours_per_day: Number(rest.hours_per_day) });
    } else {
      const b = blank(month);
      const hours = Number(profile?.productive_hours_month ?? 0);
      setD({ ...b, revenue_goal_cents: profile?.monthly_goal_cents ?? 0, profit_goal_cents: profile?.monthly_profit_goal_cents ?? 0, hours_per_day: hours > 0 ? Math.round((hours / 22) * 10) / 10 : b.hours_per_day });
    }
  }, [goal.data, goal.isLoading, month, profile]);

  const r = simulateGoal({ revenueGoalCents: d.revenue_goal_cents, profitGoalCents: d.profit_goal_cents, avgPriceCents: d.avg_price_cents, avgCostCents: d.avg_cost_cents, avgHoursPerPiece: d.avg_hours_per_piece, workDays: d.work_days, hoursPerDay: d.hours_per_day });
  const save = useSave(async (x: Draft) => must(supabase.from("sales_goals").upsert(x, { onConflict: "user_id,month" }).select().single()), { invalidate: [["sales_goals"]], success: "Meta salva. Ela aparece no painel inicial." });
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const ready = d.revenue_goal_cents > 0 && d.avg_price_cents > 0;
  const sold = summary.data?.sold_cents ?? 0;
  const profit = summary.data?.estimated_profit_cents ?? 0;

  return (
    <div>
      <PageHeader title="Metas" subtitle="Descubra quantas peças você precisa vender e se o seu tempo dá conta." />
      <div className="mb-4 max-w-xs">
        <Field label="Mês da meta" htmlFor="g-month"><Select id="g-month" value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m} value={m} className="capitalize">{monthLabel(m)}</option>)}</Select></Field>
      </div>
      {goal.isLoading ? <Spinner /> : goal.error ? <ErrorState error={friendlyError(goal.error)} onRetry={() => goal.refetch()} /> : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Card>
            <h2 className="mb-3 text-lg font-extrabold">Sua meta</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Quanto quer faturar" htmlFor="g-rev"><MoneyInput id="g-rev" value={d.revenue_goal_cents} onChange={(v) => set("revenue_goal_cents", v)} /></Field>
              <Field label="Quanto quer de lucro" htmlFor="g-prof" optional><MoneyInput id="g-prof" value={d.profit_goal_cents} onChange={(v) => set("profit_goal_cents", v)} /></Field>
              <Field label="Preço médio por peça" htmlFor="g-price" help="Some o valor das peças que você costuma vender e divida pela quantidade."><MoneyInput id="g-price" value={d.avg_price_cents} onChange={(v) => set("avg_price_cents", v)} /></Field>
              <Field label="Custo médio por peça" htmlFor="g-cost" help="Materiais, embalagem e taxas de uma peça média. A calculadora de preço mostra esse valor."><MoneyInput id="g-cost" value={d.avg_cost_cents} onChange={(v) => set("avg_cost_cents", v)} /></Field>
              <Field label="Horas para fazer uma peça" htmlFor="g-hours"><DecimalInput id="g-hours" suffix="h" value={d.avg_hours_per_piece} onChange={(v) => set("avg_hours_per_piece", v)} /></Field>
              <Field label="Dias de trabalho no mês" htmlFor="g-days"><DecimalInput id="g-days" suffix="dias" max={31} value={d.work_days} onChange={(v) => set("work_days", Math.round(v))} /></Field>
              <Field label="Horas por dia" htmlFor="g-hpd"><DecimalInput id="g-hpd" suffix="h" max={24} value={d.hours_per_day} onChange={(v) => set("hours_per_day", v)} /></Field>
            </div>
            <Button className="mt-5" block icon={<Save className="h-4 w-4" />} loading={save.isPending} disabled={!ready} onClick={() => save.mutate({ ...d, month })}>Salvar meta de {monthLabel(month)}</Button>
            {!ready && <p className="mt-2 text-sm text-muted">Informe a meta de faturamento e o preço médio para salvar.</p>}
          </Card>

          <div className="space-y-4">
            {!ready ? (
              <Card className="flex items-center gap-3 text-muted"><Target className="h-6 w-6 text-rose-deep" />Preencha a meta e o preço médio para ver o resultado.</Card>
            ) : (
              <>
                <div className={r.fits ? "rounded-2xl bg-sage-mist p-4 text-sage-deep" : "rounded-2xl bg-amber-mist p-4 text-amber"} role="status">
                  <p className="flex items-center gap-2 text-lg font-extrabold">{r.fits ? <CheckCircle2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}{r.fits ? "Sua meta cabe no seu tempo" : "Sua meta passa do tempo disponível"}</p>
                  <p className="mt-1 text-[15px] text-ink">Você precisa de {r.hoursNeeded.toLocaleString("pt-BR")} h e tem {r.capacityHours.toLocaleString("pt-BR")} h no mês.{!r.fits && ` Faltam ${r.gapHours.toLocaleString("pt-BR")} h.`}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Stat label="Peças no mês" value={r.requiredPieces} hint={r.piecesForProfit && r.piecesForProfit > (r.piecesForRevenue ?? 0) ? "Definido pela meta de lucro" : "Arredondado para cima"} tone="rose" />
                  <Stat label="Peças por semana" value={r.weeklyPieces} />
                  <Stat label="Peças por dia" value={r.dailyPieces.toLocaleString("pt-BR")} />
                  <Stat label="Faturar por dia" value={formatBRL(r.dailyRevenueCents)} />
                  <Stat label="Lucro por peça" value={formatBRL(r.profitPerPieceCents)} tone={r.profitPerPieceCents > 0 ? "sage" : "danger"} />
                  <Stat label="Peças que cabem no tempo" value={r.capacityPieces ?? "—"} />
                </div>
                {r.suggestions.length > 0 && (
                  <Card>
                    <h3 className="mb-2 font-extrabold">Caminhos possíveis</h3>
                    <ul className="list-disc space-y-1.5 pl-5 text-[15px]">{r.suggestions.map((s) => <li key={s}>{s}</li>)}</ul>
                  </Card>
                )}
              </>
            )}
            <Card>
              <h3 className="mb-3 font-extrabold capitalize">Andamento de {monthLabel(month)}</h3>
              {summary.isLoading ? <Spinner /> : (
                <div className="space-y-4">
                  <div>
                    <div className="mb-1 flex justify-between text-sm"><span>Vendido: <b>{formatBRL(sold)}</b></span><span className="text-muted">{d.revenue_goal_cents ? `de ${formatBRL(d.revenue_goal_cents)}` : "sem meta"}</span></div>
                    <ProgressThread value={goalProgress(sold, d.revenue_goal_cents)} label="Progresso do faturamento" />
                  </div>
                  {d.profit_goal_cents > 0 && (
                    <div>
                      <div className="mb-1 flex justify-between text-sm"><span>Lucro estimado: <b>{formatBRL(profit)}</b></span><span className="text-muted">de {formatBRL(d.profit_goal_cents)}</span></div>
                      <ProgressThread value={goalProgress(profit, d.profit_goal_cents)} label="Progresso do lucro" />
                    </div>
                  )}
                  <p className="text-xs text-muted">Vendido = encomendas do mês (exceto canceladas). Lucro estimado = vendido menos o custo das peças informado nas encomendas.</p>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
