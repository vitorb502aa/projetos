import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Calculator, ClipboardPlus, FileText, PackagePlus, Receipt, Megaphone, AlertTriangle, CalendarClock, CheckCircle2 } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useProfile } from "@/hooks/auth";
import { useToday } from "@/hooks/data";
import { addDays, diffDays, formatDate, monthLabel, PERIODS, periodRange, startOfMonth, endOfMonth, type PeriodKey } from "@/lib/dates";
import { formatBRL } from "@/lib/money";
import { goalProgress } from "@/lib/goals";
import { upcomingOrders } from "@/services/orders";
import { Badge, Card, EmptyState, ErrorState, Input, ProgressThread, Segmented, Skeleton } from "@/components/ui";
import { PRODUCTION_STATUS } from "@/lib/labels";
import type { DashboardSummary, SalesGoal } from "@/types/db";

export default function Dashboard() {
  const { data: profile } = useProfile();
  const today = useToday();
  const [period, setPeriod] = useState<PeriodKey>("mes");
  const [custom, setCustom] = useState({ from: startOfMonth(today), to: today });
  const range = useMemo(() => periodRange(period, today, custom), [period, today, custom]);

  const summary = useQuery({
    queryKey: ["dashboard", range.from, range.to],
    queryFn: async () => must(supabase.rpc("dashboard_summary", { p_from: range.from, p_to: range.to })) as Promise<DashboardSummary>,
  });
  const monthSummary = useQuery({
    queryKey: ["dashboard", startOfMonth(today), endOfMonth(today)],
    queryFn: async () => must(supabase.rpc("dashboard_summary", { p_from: startOfMonth(today), p_to: endOfMonth(today) })) as Promise<DashboardSummary>,
  });
  const goal = useQuery({
    queryKey: ["sales_goals", startOfMonth(today)],
    queryFn: async () => (await supabase.from("sales_goals").select("*").eq("month", startOfMonth(today)).maybeSingle()).data as SalesGoal | null,
  });
  const alertDays = profile?.delivery_alert_days ?? 3;
  const upcoming = useQuery({ queryKey: ["orders", "upcoming", today, alertDays], queryFn: () => upcomingOrders(addDays(today, Math.max(alertDays, 7))) });

  const s = summary.data;
  const goalCents = goal.data?.revenue_goal_cents || profile?.monthly_goal_cents || 0;
  const monthSold = monthSummary.data?.sold_cents ?? 0;
  const progress = goalProgress(monthSold, goalCents);
  const firstName = (profile?.full_name ?? "").split(" ")[0];
  const late = (upcoming.data ?? []).filter((o) => o.due_date && o.due_date < today);
  const soon = (upcoming.data ?? []).filter((o) => o.due_date && o.due_date >= today);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold sm:text-[28px]">{greeting()}{firstName ? `, ${firstName}` : ""}</h1>
        <p className="mt-1 text-[15px] text-muted">{profile?.atelier_name ? `${profile.atelier_name} • ` : ""}{formatDate(today)}</p>
      </header>

      <nav aria-label="Atalhos" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-1 sm:grid sm:grid-cols-6">
          {[
            { to: "/precificacao", label: "Calcular preço", icon: Calculator },
            { to: "/encomendas/nova", label: "Nova encomenda", icon: ClipboardPlus },
            { to: "/orcamentos/novo", label: "Novo orçamento", icon: FileText },
            { to: "/produtos/novo", label: "Adicionar produto", icon: PackagePlus },
            { to: "/financeiro?novo=despesa", label: "Registrar despesa", icon: Receipt },
            { to: "/divulgacao", label: "Criar divulgação", icon: Megaphone },
          ].map((a) => (
            <li key={a.to} className="shrink-0">
              <Link to={a.to} className="flex h-full min-h-[84px] w-28 flex-col items-center justify-center gap-1.5 rounded-2xl border border-line bg-white px-2 text-center text-[13px] font-bold text-cocoa-deep shadow-soft transition hover:border-rose sm:w-auto">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blush text-rose-deep"><a.icon className="h-5 w-5" /></span>
                {a.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Card className="relative overflow-hidden">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-extrabold">Meta de {monthLabel(today)}</h2>
          <Link to="/metas" className="min-h-[40px] py-2 text-sm font-bold text-rose-deep">{goalCents ? "Ajustar meta" : "Definir meta"}</Link>
        </div>
        {goalCents > 0 ? (
          <>
            <p className="mt-1 text-[15px] text-muted"><strong className="text-cocoa-deep tabular">{formatBRL(monthSold)}</strong> vendidos de <span className="tabular">{formatBRL(goalCents)}</span></p>
            <div className="mt-4"><ProgressThread value={progress} label="Progresso da meta mensal" /></div>
            <p className="mt-2 text-sm text-muted">{progress >= 100 ? "Meta do mês alcançada." : `Faltam ${formatBRL(goalCents - monthSold)} — ${progress.toLocaleString("pt-BR")}% do caminho.`}</p>
          </>
        ) : (
          <p className="mt-1 text-[15px] text-muted">Defina quanto quer vender por mês para acompanhar o progresso aqui.</p>
        )}
      </Card>

      <section aria-labelledby="ind-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="ind-title" className="text-lg font-extrabold">Seus números</h2>
          <Segmented label="Período" value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ value: p.key, label: p.label }))} />
        </div>
        {period === "personalizado" && (
          <div className="flex flex-wrap gap-2">
            <label className="text-sm font-bold text-cocoa-deep">De <Input type="date" value={custom.from} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} className="mt-1 w-auto" /></label>
            <label className="text-sm font-bold text-cocoa-deep">Até <Input type="date" value={custom.to} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} className="mt-1 w-auto" /></label>
          </div>
        )}
        {summary.error ? <ErrorState error={friendlyError(summary.error)} onRetry={() => summary.refetch()} /> : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Metric loading={!s} label="Faturamento" value={formatBRL(s?.sold_cents)} hint={`${s?.orders_count ?? 0} encomendas no período`} />
            <Metric loading={!s} label="Recebido" value={formatBRL(s?.received_cents)} hint="Pagamentos que entraram" tone="sage" />
            <Metric loading={!s} label="A receber" value={formatBRL(s?.receivable_cents)} hint="Saldo das encomendas abertas" tone="amber" />
            <Metric loading={!s} label="Despesas" value={formatBRL(s?.expenses_cents)} hint="Registradas no período" />
            <Metric loading={!s} label="Lucro estimado" value={formatBRL(s?.estimated_profit_cents)} hint="Vendido menos custo das peças" tone={(s?.estimated_profit_cents ?? 0) < 0 ? "danger" : "rose"} />
            <Metric loading={!s} label="Em andamento" value={String(s?.in_progress_count ?? 0)} hint="Encomendas abertas" />
            <Metric loading={!s} label="Concluídas" value={String(s?.completed_count ?? 0)} hint="Entregues no período" />
            <Metric loading={!s} label="Atrasadas" value={String(s?.late_count ?? 0)} hint="Prazo já passou" tone={(s?.late_count ?? 0) > 0 ? "danger" : "neutral"} />
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><CalendarClock className="h-5 w-5 text-rose-deep" />Próximas entregas</h2>
          {upcoming.isLoading ? <Skeleton className="mt-3 h-24" /> : soon.length === 0 ? (
            <p className="mt-2 text-[15px] text-muted">Nenhuma entrega nos próximos dias. <Link to="/encomendas/nova" className="font-bold text-rose-deep underline">Cadastrar encomenda</Link></p>
          ) : (
            <ul className="mt-2 divide-y divide-line">{soon.map((o) => <OrderRow key={o.id} o={o} today={today} />)}</ul>
          )}
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><AlertTriangle className="h-5 w-5 text-danger" />Pedidos atrasados</h2>
          {upcoming.isLoading ? <Skeleton className="mt-3 h-24" /> : late.length === 0 ? (
            <p className="mt-2 flex items-center gap-2 text-[15px] text-sage-deep"><CheckCircle2 className="h-5 w-5" />Nenhum pedido atrasado.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">{late.map((o) => <OrderRow key={o.id} o={o} today={today} />)}</ul>
          )}
        </Card>
      </div>

      {s && s.orders_count === 0 && s.expenses_cents === 0 && (
        <EmptyState title="Seus números aparecem aqui" icon={<Calculator className="h-6 w-6" />}>
          Cadastre uma encomenda e registre os pagamentos: o faturamento, o recebido e o lucro estimado são calculados com os seus dados reais.
        </EmptyState>
      )}
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function Metric({ label, value, hint, tone = "neutral", loading }: { label: string; value: string; hint: string; tone?: "neutral" | "sage" | "rose" | "danger" | "amber"; loading?: boolean }) {
  const color = { neutral: "text-cocoa-deep", sage: "text-sage-deep", rose: "text-rose-ink", danger: "text-danger", amber: "text-amber" }[tone];
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-muted">{label}</p>
      {loading ? <Skeleton className="mt-2 h-7 w-24" /> : <p className={`mt-1 text-xl font-extrabold tabular sm:text-[22px] ${color}`}>{value}</p>}
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
}

function OrderRow({ o, today }: { o: { id: string; number: number; customer_name: string; due_date: string | null; production_status: keyof typeof PRODUCTION_STATUS }; today: string }) {
  const d = o.due_date ? diffDays(o.due_date, today) : null;
  return (
    <li>
      <Link to={`/encomendas/${o.id}`} className="flex min-h-[56px] items-center justify-between gap-3 py-2">
        <span className="min-w-0">
          <span className="block truncate font-bold text-cocoa-deep">#{o.number} • {o.customer_name}</span>
          <span className="text-sm text-muted">{PRODUCTION_STATUS[o.production_status].label}</span>
        </span>
        <Badge tone={d !== null && d < 0 ? "danger" : d === 0 ? "amber" : "rose"}>
          {d === null ? "Sem prazo" : d < 0 ? `${-d} dia${d === -1 ? "" : "s"} de atraso` : d === 0 ? "Hoje" : d === 1 ? "Amanhã" : formatDate(o.due_date)}
        </Badge>
      </Link>
    </li>
  );
}
