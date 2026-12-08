import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Plus, Check, Pencil, Trash2, List, CalendarRange } from "lucide-react";
import { clsx } from "clsx";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave, useToday } from "@/hooks/data";
import { useConfirm } from "@/components/feedback";
import { addDays, addMonths, formatDate, startOfMonth } from "@/lib/dates";
import { TASK_KINDS, PRODUCTION_STATUS } from "@/lib/labels";
import { ACTIVE_STATUSES } from "@/services/orders";
import { MonthCalendar, type CalEvent } from "@/components/MonthCalendar";
import { Badge, Button, Card, EmptyState, ErrorState, Field, IconButton, Input, Modal, PageHeader, Segmented, Select, Spinner, Textarea } from "@/components/ui";
import type { CalendarTask, Order } from "@/types/db";

type View = "mes" | "semana" | "lista";
type Filter = "tudo" | "tarefas" | "entregas";
type Draft = Omit<CalendarTask, "id"> & { id?: string };

export default function Agenda() {
  const today = useToday();
  const [view, setView] = useState<View>("lista");
  const [filter, setFilter] = useState<Filter>("tudo");
  const [showDone, setShowDone] = useState(false);
  const [edit, setEdit] = useState<Draft | null>(null);
  const confirm = useConfirm();
  const from = addMonths(startOfMonth(today), -2);
  const to = addMonths(startOfMonth(today), 6);

  const tasks = useQuery({ queryKey: ["calendar_tasks", from, to], queryFn: async () => must(supabase.from("calendar_tasks").select("*").gte("scheduled_on", from).lt("scheduled_on", to).order("scheduled_on")) as Promise<CalendarTask[]> });
  const orders = useQuery({
    queryKey: ["orders", "agenda", from, to],
    queryFn: async () => must(supabase.from("orders").select("id, number, customer_name, theme, due_date, production_status").is("archived_at", null).in("production_status", [...ACTIVE_STATUSES]).not("due_date", "is", null).gte("due_date", from).lt("due_date", to).order("due_date")) as Promise<Pick<Order, "id" | "number" | "theme" | "customer_name" | "due_date" | "production_status">[]>,
  });

  const save = useSave(async (d: Draft) => {
    const { id, ...row } = { ...d, notes: d.notes || null };
    return id ? must(supabase.from("calendar_tasks").update(row).eq("id", id)) : must(supabase.from("calendar_tasks").insert(row));
  }, { invalidate: [["calendar_tasks"]], success: "Tarefa salva.", onSuccess: () => setEdit(null) });
  const toggle = useSave(async (t: CalendarTask) => must(supabase.from("calendar_tasks").update({ done: !t.done }).eq("id", t.id)), { invalidate: [["calendar_tasks"]] });
  const remove = useSave(async (t: CalendarTask) => must(supabase.from("calendar_tasks").delete().eq("id", t.id)), { invalidate: [["calendar_tasks"]], success: "Tarefa excluída." });

  const taskList = (tasks.data ?? []).filter((t) => showDone || !t.done);
  const orderList = orders.data ?? [];
  const openTask = (t: CalendarTask) => setEdit({ ...t });
  const newTask = (date = today) => setEdit({ title: "", kind: "producao", scheduled_on: date, done: false, order_id: null, notes: "" });

  const events: CalEvent[] = useMemo(() => [
    ...(filter !== "entregas" ? taskList.map((t): CalEvent => ({ id: `t-${t.id}`, date: t.scheduled_on, label: `${t.done ? "✓ " : ""}${t.title}`, tone: t.done ? "neutral" : t.scheduled_on < today ? "danger" : "lavender", onClick: () => openTask(t) })) : []),
    ...(filter !== "tarefas" ? orderList.map((o): CalEvent => ({ id: `o-${o.id}`, date: o.due_date!, label: `Entrega #${o.number} ${o.customer_name}`, tone: o.due_date! < today ? "danger" : "rose", href: `/encomendas/${o.id}` })) : []),
  ], [taskList, orderList, filter, today]);

  type Row = { date: string; kind: "task"; t: CalendarTask } | { date: string; kind: "order"; o: (typeof orderList)[number] };
  const rows: Row[] = [
    ...(filter !== "entregas" ? taskList.map((t): Row => ({ date: t.scheduled_on, kind: "task", t })) : []),
    ...(filter !== "tarefas" ? orderList.map((o): Row => ({ date: o.due_date!, kind: "order", o })) : []),
  ].filter((r) => r.date >= addDays(today, -60)).sort((a, b) => a.date.localeCompare(b.date));
  const groups = new Map<string, Row[]>();
  for (const r of rows) groups.set(r.date, [...(groups.get(r.date) ?? []), r]);

  const loading = tasks.isLoading || orders.isLoading;
  const error = tasks.error || orders.error;

  return (
    <div>
      <PageHeader title="Agenda de produção" subtitle="Prazos de entrega e tarefas do ateliê no mesmo lugar." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => newTask()}>Nova tarefa</Button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented label="Visualização" value={view} onChange={setView} options={[{ value: "lista", label: "Lista", icon: <List className="h-4 w-4" /> }, { value: "semana", label: "Semana", icon: <CalendarRange className="h-4 w-4" /> }, { value: "mes", label: "Mês", icon: <CalendarDays className="h-4 w-4" /> }]} />
        <Segmented label="Mostrar" value={filter} onChange={setFilter} options={[{ value: "tudo", label: "Tudo" }, { value: "tarefas", label: "Tarefas" }, { value: "entregas", label: "Entregas" }]} />
        <label className="ml-auto inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-cocoa"><input type="checkbox" className="h-5 w-5 accent-[#9A5C65]" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />Mostrar concluídas</label>
      </div>

      {loading ? <Spinner /> : error ? <ErrorState error={friendlyError(error)} onRetry={() => { tasks.refetch(); orders.refetch(); }} /> : view !== "lista" ? (
        <Card className="p-2 sm:p-4"><MonthCalendar today={today} events={events} mode={view} onDayClick={(d) => newTask(d)} /><p className="mt-2 text-xs text-muted">Toque em um dia vazio para criar uma tarefa nele.</p></Card>
      ) : rows.length === 0 ? (
        <EmptyState icon={<CalendarDays className="h-6 w-6" />} title="Agenda livre" action={<Button onClick={() => newTask()}>Criar tarefa</Button>}>Encomendas com prazo e tarefas aparecem aqui em ordem de data.</EmptyState>
      ) : (
        <div className="space-y-4">
          {[...groups.entries()].map(([date, list]) => (
            <section key={date}>
              <h2 className={clsx("mb-2 text-sm font-extrabold", date < today ? "text-danger" : date === today ? "text-rose-deep" : "text-muted")}>{date === today ? "Hoje" : date === addDays(today, 1) ? "Amanhã" : formatDate(date)}{date < today && " • atrasado"}</h2>
              <ul className="space-y-2">
                {list.map((r) => r.kind === "task" ? (
                  <li key={r.t.id} className="card flex items-center gap-2 p-3">
                    <button type="button" aria-label={r.t.done ? "Marcar como pendente" : "Marcar como concluída"} onClick={() => toggle.mutate(r.t)} className={clsx("flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2", r.t.done ? "border-sage-deep bg-sage-deep text-white" : "border-line text-transparent hover:border-sage-deep")}><Check className="h-5 w-5" /></button>
                    <div className="min-w-0 flex-1">
                      <p className={clsx("font-bold", r.t.done && "text-muted line-through")}>{r.t.title}</p>
                      <p className="text-sm text-muted">{TASK_KINDS[r.t.kind] ?? r.t.kind}{r.t.order_id && <> • <Link className="font-bold text-rose-deep underline" to={`/encomendas/${r.t.order_id}`}>ver encomenda</Link></>}</p>
                    </div>
                    <IconButton label="Editar tarefa" onClick={() => openTask(r.t)}><Pencil className="h-4 w-4" /></IconButton>
                    <IconButton label="Excluir tarefa" onClick={async () => { if (await confirm({ title: "Excluir tarefa?", message: r.t.title, confirmLabel: "Excluir", danger: true })) remove.mutate(r.t); }}><Trash2 className="h-4 w-4" /></IconButton>
                  </li>
                ) : (
                  <li key={r.o.id}>
                    <Link to={`/encomendas/${r.o.id}`} className="card flex items-center justify-between gap-2 p-3 hover:border-rose">
                      <div className="min-w-0"><p className="font-bold">Entrega #{r.o.number} • {r.o.customer_name}</p>{r.o.theme && <p className="text-sm text-muted">{r.o.theme}</p>}</div>
                      <Badge tone={PRODUCTION_STATUS[r.o.production_status].tone}>{PRODUCTION_STATUS[r.o.production_status].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Editar tarefa" : "Nova tarefa"} footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancelar</Button><Button loading={save.isPending} disabled={!edit?.title.trim() || !edit?.scheduled_on} onClick={() => edit && save.mutate(edit)}>Salvar tarefa</Button></>}>
        {edit && (
          <div className="space-y-4">
            <Field label="O que fazer" htmlFor="ag-t"><Input id="ag-t" maxLength={160} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="Ex.: comprar fio rosa" /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tipo" htmlFor="ag-k"><Select id="ag-k" value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value })}>{Object.entries(TASK_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
              <Field label="Data" htmlFor="ag-d"><Input id="ag-d" type="date" value={edit.scheduled_on} onChange={(e) => setEdit({ ...edit, scheduled_on: e.target.value })} /></Field>
            </div>
            <Field label="Observações" htmlFor="ag-n" optional><Textarea id="ag-n" maxLength={1000} value={edit.notes ?? ""} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></Field>
            {edit.id && <label className="flex min-h-[44px] items-center gap-2 font-bold"><input type="checkbox" className="h-5 w-5 accent-[#9A5C65]" checked={edit.done} onChange={(e) => setEdit({ ...edit, done: e.target.checked })} />Concluída</label>}
          </div>
        )}
      </Modal>
    </div>
  );
}
