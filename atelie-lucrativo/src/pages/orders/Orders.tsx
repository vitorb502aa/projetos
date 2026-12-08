import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, Plus, Search, List, Columns3, CalendarDays, CalendarClock } from "lucide-react";
import { supabase, friendlyError } from "@/lib/supabase";
import { useToday } from "@/hooks/data";
import { useProfile } from "@/hooks/auth";
import { useToast } from "@/components/feedback";
import { Badge, Card, EmptyState, ErrorState, Input, LinkButton, PageHeader, Segmented, Select, Spinner } from "@/components/ui";
import { MonthCalendar } from "@/components/MonthCalendar";
import { listOrders } from "@/services/orders";
import { PAYMENT_STATUS, PRODUCTION_ORDER, PRODUCTION_STATUS } from "@/lib/labels";
import { formatBRL } from "@/lib/money";
import { diffDays, dueState, formatDate } from "@/lib/dates";
import type { Order, PaymentStatus, ProductionStatus } from "@/types/db";

type View = "lista" | "kanban" | "calendario" | "proximas";

export default function Orders() {
  const [view, setView] = useState<View>(() => (localStorage.getItem("al-orders-view") as View) || "lista");
  const [q, setQ] = useState("");
  const [prod, setProd] = useState<"" | ProductionStatus | "abertas">("abertas");
  const [pay, setPay] = useState<"" | PaymentStatus>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [archived, setArchived] = useState(false);
  const today = useToday();
  const { data: profile } = useProfile();
  const alert = profile?.delivery_alert_days ?? 3;
  const list = useQuery({ queryKey: ["orders", "list", { archived }], queryFn: () => listOrders({ archived }) });
  const changeView = (v: View) => { setView(v); localStorage.setItem("al-orders-view", v); };

  const filtered = useMemo(() => (list.data ?? []).filter((o) => {
    if (q && !`${o.customer_name} ${o.number} ${o.theme ?? ""} ${o.custom_name ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (prod === "abertas" && ["entregue", "cancelado"].includes(o.production_status)) return false;
    if (prod && prod !== "abertas" && o.production_status !== prod) return false;
    if (pay && o.payment_status !== pay) return false;
    if (from && (o.due_date ?? o.order_date) < from) return false;
    if (to && (o.due_date ?? o.order_date) > to) return false;
    return true;
  }), [list.data, q, prod, pay, from, to]);

  return (
    <div>
      <PageHeader title="Encomendas" subtitle="Produção e pagamento de cada pedido, separados e organizados." actions={<LinkButton to="/encomendas/nova" icon={<Plus className="h-4 w-4" />}>Nova encomenda</LinkButton>} />
      <div className="mb-3 overflow-x-auto"><Segmented label="Visualização" value={view} onChange={changeView} options={[
        { value: "lista", label: "Lista", icon: <List className="h-4 w-4" /> },
        { value: "kanban", label: "Quadro", icon: <Columns3 className="h-4 w-4" /> },
        { value: "calendario", label: "Calendário", icon: <CalendarDays className="h-4 w-4" /> },
        { value: "proximas", label: "Próximas entregas", icon: <CalendarClock className="h-4 w-4" /> },
      ]} /></div>
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-[minmax(0,1fr)_200px_200px_150px_150px_130px]">
        <div className="relative sm:col-span-2 xl:col-span-3 2xl:col-span-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar encomendas" className="pl-10" placeholder="Pesquisar pelo nome da cliente" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select aria-label="Status de produção" value={prod} onChange={(e) => setProd(e.target.value as typeof prod)}>
          <option value="abertas">Em aberto</option><option value="">Todas</option>
          {PRODUCTION_ORDER.map((s) => <option key={s} value={s}>{PRODUCTION_STATUS[s].label}</option>)}
        </Select>
        <Select aria-label="Status financeiro" value={pay} onChange={(e) => setPay(e.target.value as typeof pay)}>
          <option value="">Qualquer pagamento</option>
          {Object.entries(PAYMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        <Input type="date" aria-label="Prazo a partir de" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input type="date" aria-label="Prazo até" value={to} onChange={(e) => setTo(e.target.value)} />
        <Select aria-label="Arquivo" value={archived ? "1" : ""} onChange={(e) => setArchived(!!e.target.value)}><option value="">Ativas</option><option value="1">Arquivadas</option></Select>
      </div>

      {list.isLoading ? <Spinner /> : list.error ? <ErrorState error={friendlyError(list.error)} onRetry={() => list.refetch()} /> : (list.data ?? []).length === 0 ? (
        <EmptyState icon={<ClipboardList className="h-6 w-6" />} title={archived ? "Nenhuma encomenda arquivada" : "Nenhuma encomenda ainda"} action={!archived && <LinkButton to="/encomendas/nova">Cadastrar primeira encomenda</LinkButton>}>
          {!archived && "Registre o pedido, o prazo e a entrada. O app avisa quando a entrega estiver chegando."}
        </EmptyState>
      ) : view === "lista" ? <ListView orders={filtered} today={today} alert={alert} />
        : view === "kanban" ? <Kanban orders={filtered} today={today} alert={alert} />
        : view === "calendario" ? (
          <Card><MonthCalendar today={today} events={filtered.filter((o) => o.due_date).map((o) => ({ id: o.id, date: o.due_date!, label: `#${o.number} ${o.customer_name}`, tone: dueTone(o, today, alert), href: `/encomendas/${o.id}` }))} /></Card>
        ) : <Upcoming orders={filtered} today={today} alert={alert} />}
    </div>
  );
}

function dueTone(o: Order, today: string, alert: number) {
  const s = dueState(o.due_date, today, alert, ["entregue", "cancelado"].includes(o.production_status));
  return s === "atrasada" ? "danger" as const : s === "proxima" ? "amber" as const : s === "concluida" ? "sage" as const : "rose" as const;
}

export function DueBadge({ o, today, alert }: { o: Pick<Order, "due_date" | "production_status">; today: string; alert: number }) {
  const s = dueState(o.due_date, today, alert, ["entregue", "cancelado"].includes(o.production_status));
  if (s === "sem_prazo") return <Badge>Sem prazo</Badge>;
  const d = diffDays(o.due_date!, today);
  if (s === "atrasada") return <Badge tone="danger">Atrasada {-d} dia{d === -1 ? "" : "s"}</Badge>;
  if (s === "proxima") return <Badge tone="amber">{d === 0 ? "Entrega hoje" : d === 1 ? "Entrega amanhã" : `Entrega em ${d} dias`}</Badge>;
  return <Badge tone="neutral">Entrega {formatDate(o.due_date)}</Badge>;
}

function OrderCard({ o, today, alert, compact }: { o: Order; today: string; alert: number; compact?: boolean }) {
  return (
    <Link to={`/encomendas/${o.id}`} className="card block p-3.5 transition hover:border-rose">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate font-extrabold text-cocoa-deep">#{o.number} • {o.customer_name}</p>
        <p className="shrink-0 font-bold tabular">{formatBRL(o.total_cents)}</p>
      </div>
      {!compact && <p className="mt-0.5 truncate text-sm text-muted">{(o.order_items ?? []).map((i) => `${i.quantity}× ${i.name}`).join(", ") || o.theme || "Sem itens"}</p>}
      <div className="mt-2 flex flex-wrap gap-1">
        {!compact && <Badge tone={PRODUCTION_STATUS[o.production_status].tone}>{PRODUCTION_STATUS[o.production_status].label}</Badge>}
        <Badge tone={PAYMENT_STATUS[o.payment_status].tone}>{PAYMENT_STATUS[o.payment_status].label}</Badge>
        <DueBadge o={o} today={today} alert={alert} />
      </div>
    </Link>
  );
}

function ListView({ orders, today, alert }: { orders: Order[]; today: string; alert: number }) {
  if (!orders.length) return <p className="py-8 text-center text-muted">Nenhuma encomenda com esses filtros.</p>;
  return <ul className="grid gap-2 md:grid-cols-2">{orders.map((o) => <li key={o.id}><OrderCard o={o} today={today} alert={alert} /></li>)}</ul>;
}

function Upcoming({ orders, today, alert }: { orders: Order[]; today: string; alert: number }) {
  const open = orders.filter((o) => o.due_date && !["entregue", "cancelado"].includes(o.production_status)).sort((a, b) => a.due_date!.localeCompare(b.due_date!));
  if (!open.length) return <p className="py-8 text-center text-muted">Nenhuma entrega pendente com prazo definido.</p>;
  const groups = new Map<string, Order[]>();
  for (const o of open) groups.set(o.due_date!, [...(groups.get(o.due_date!) ?? []), o]);
  return (
    <ol className="space-y-4">
      {[...groups.entries()].map(([d, os]) => (
        <li key={d}>
          <p className={`mb-1.5 text-sm font-extrabold ${d < today ? "text-danger" : "text-cocoa-deep"}`}>{formatDate(d)}{d === today ? " • hoje" : d < today ? " • atrasadas" : ""}</p>
          <ul className="grid gap-2 md:grid-cols-2">{os.map((o) => <li key={o.id}><OrderCard o={o} today={today} alert={alert} /></li>)}</ul>
        </li>
      ))}
    </ol>
  );
}

function Kanban({ orders, today, alert }: { orders: Order[]; today: string; alert: number }) {
  const qc = useQueryClient();
  const toast = useToast();
  const nav = useNavigate();
  const [dragging, setDragging] = useState<string | null>(null);
  async function move(id: string, status: ProductionStatus) {
    const { error } = await supabase.from("orders").update({ production_status: status }).eq("id", id);
    if (error) return toast.error(friendlyError(error));
    qc.invalidateQueries({ queryKey: ["orders"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    toast.success(`Movida para ${PRODUCTION_STATUS[status].label}.`);
  }
  const cols = PRODUCTION_ORDER.filter((s) => s !== "cancelado" || orders.some((o) => o.production_status === "cancelado"));
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2">
      <div className="flex gap-3">
        {cols.map((s) => {
          const os = orders.filter((o) => o.production_status === s);
          return (
            <section key={s} aria-label={PRODUCTION_STATUS[s].label} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragging) move(dragging, s); setDragging(null); }} className="w-[270px] shrink-0 rounded-2xl bg-sand/70 p-2">
              <h3 className="flex items-center justify-between px-1.5 py-1 text-sm font-extrabold text-cocoa-deep">{PRODUCTION_STATUS[s].label}<span className="rounded-full bg-white px-2 text-xs">{os.length}</span></h3>
              <ul className="mt-1 space-y-2">
                {os.map((o) => (
                  <li key={o.id} draggable onDragStart={() => setDragging(o.id)} onDragEnd={() => setDragging(null)} className="cursor-grab">
                    <OrderCard o={o} today={today} alert={alert} compact />
                    <label className="mt-1 block">
                      <span className="sr-only">Mover encomenda #{o.number}</span>
                      <select className="h-9 w-full rounded-lg border border-line bg-white px-2 text-sm text-cocoa" value={s} onChange={(e) => move(o.id, e.target.value as ProductionStatus)} onClick={(e) => e.stopPropagation()}>
                        {PRODUCTION_ORDER.map((x) => <option key={x} value={x}>{x === s ? "Mover para…" : PRODUCTION_STATUS[x].label}</option>)}
                      </select>
                    </label>
                  </li>
                ))}
                {os.length === 0 && <li className="rounded-xl border border-dashed border-line px-2 py-4 text-center text-xs text-muted" onClick={() => nav("/encomendas/nova")}>Arraste uma encomenda para cá</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
