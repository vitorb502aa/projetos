import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Plus, Download, FileDown, Pencil, Trash2, Info, Wallet, Link2 } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave, useToday } from "@/hooks/data";
import { useProfile } from "@/hooks/auth";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, Modal, MoneyInput, PageHeader, Segmented, Select, Spinner, Stat, Textarea } from "@/components/ui";
import { addMonths, formatDate, PERIODS, periodRange, shortMonth, startOfMonth, type PeriodKey } from "@/lib/dates";
import { formatBRL } from "@/lib/money";
import { PAYMENT_METHODS } from "@/lib/labels";
import { toCSV, centsToCSV } from "@/lib/csv";
import { downloadBlob } from "@/lib/whatsapp";
import { financeReportPDF } from "@/lib/pdf";
import { atelierInfo } from "@/services/profile";
import type { DashboardSummary, FinancialCategory, FinancialTransaction, Order } from "@/types/db";

type TxDraft = Partial<FinancialTransaction> & { kind: "receita" | "despesa" };
const KIND_LABEL = { receita: "Receita", despesa: "Despesa", estorno: "Estorno" } as const;

export default function Finance() {
  const today = useToday();
  const { data: profile } = useProfile();
  const [sp, setSp] = useSearchParams();
  const [period, setPeriod] = useState<PeriodKey>("mes");
  const [custom, setCustom] = useState({ from: startOfMonth(today), to: today });
  const [kindFilter, setKindFilter] = useState<"" | "receita" | "despesa" | "estorno">("");
  const [edit, setEdit] = useState<TxDraft | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const range = useMemo(() => periodRange(period, today, custom), [period, today, custom]);
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();

  useEffect(() => {
    const n = sp.get("novo");
    if (n === "despesa" || n === "receita") { setEdit({ kind: n, occurred_on: today }); sp.delete("novo"); setSp(sp, { replace: true }); }
  }, [sp, setSp, today]);

  const summary = useQuery({ queryKey: ["dashboard", range.from, range.to], queryFn: async () => must(supabase.rpc("dashboard_summary", { p_from: range.from, p_to: range.to })) as Promise<DashboardSummary> });
  const cats = useQuery({ queryKey: ["financial_categories"], queryFn: async () => must(supabase.from("financial_categories").select("*").order("name")) as Promise<FinancialCategory[]> });
  const yearStart = startOfMonth(addMonths(today, -11));
  const txs = useQuery({ queryKey: ["finance", "tx", yearStart, range.from], queryFn: async () => must(supabase.from("financial_transactions").select("*").gte("occurred_on", range.from < yearStart ? range.from : yearStart).order("occurred_on", { ascending: false }).order("created_at", { ascending: false }).limit(5000)) as Promise<FinancialTransaction[]> });
  const items = useQuery({ queryKey: ["finance", "items", range.from, range.to], queryFn: async () => must(supabase.from("order_items").select("name,quantity,unit_price_cents,product_id,orders!inner(order_date,production_status)").gte("orders.order_date", range.from).lte("orders.order_date", range.to).neq("orders.production_status", "cancelado").limit(5000)) as Promise<{ name: string; quantity: number; unit_price_cents: number; product_id: string | null }[]> });
  const pending = useQuery({ queryKey: ["finance", "pending"], queryFn: async () => must(supabase.from("orders").select("id,number,customer_id,customer_name,total_cents,paid_cents,payment_status").is("archived_at", null).neq("production_status", "cancelado").in("payment_status", ["aguardando_pagamento", "parcialmente_pago"]).limit(1000)) as Promise<Order[]> });

  const catName = (id: string | null) => cats.data?.find((c) => c.id === id)?.name ?? "Sem categoria";
  const inRange = (txs.data ?? []).filter((t) => t.occurred_on >= range.from && t.occurred_on <= range.to);
  const listed = inRange.filter((t) => !kindFilter || t.kind === kindFilter);

  const monthly = useMemo(() => {
    const rows: { mes: string; key: string; Receitas: number; Despesas: number; Resultado: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const m = startOfMonth(addMonths(today, -i));
      const ts = (txs.data ?? []).filter((t) => t.occurred_on.slice(0, 7) === m.slice(0, 7));
      const inc = ts.filter((t) => t.kind === "receita").reduce((s, t) => s + t.amount_cents, 0) - ts.filter((t) => t.kind === "estorno").reduce((s, t) => s + t.amount_cents, 0);
      const exp = ts.filter((t) => t.kind === "despesa").reduce((s, t) => s + t.amount_cents, 0);
      rows.push({ mes: shortMonth(m), key: m, Receitas: inc / 100, Despesas: exp / 100, Resultado: (inc - exp) / 100 });
    }
    return rows;
  }, [txs.data, today]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of inRange.filter((x) => x.kind === "despesa")) map.set(catName(t.category_id), (map.get(catName(t.category_id)) ?? 0) + t.amount_cents);
    return [...map.entries()].map(([name, cents]) => ({ name, cents })).sort((a, b) => b.cents - a.cents);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inRange, cats.data]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { qty: number; cents: number }>();
    for (const i of items.data ?? []) {
      const v = map.get(i.name) ?? { qty: 0, cents: 0 };
      map.set(i.name, { qty: v.qty + i.quantity, cents: v.cents + i.quantity * i.unit_price_cents });
    }
    return [...map.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.qty - a.qty).slice(0, 8);
  }, [items.data]);

  const pendingByCustomer = useMemo(() => {
    const map = new Map<string, { name: string; cents: number; orders: number; id: string | null }>();
    for (const o of pending.data ?? []) {
      const key = o.customer_id ?? o.customer_name;
      const v = map.get(key) ?? { name: o.customer_name, cents: 0, orders: 0, id: o.customer_id };
      map.set(key, { ...v, cents: v.cents + Math.max(o.total_cents - o.paid_cents, 0), orders: v.orders + 1 });
    }
    return [...map.values()].sort((a, b) => b.cents - a.cents);
  }, [pending.data]);

  const thisMonth = monthly[11], lastMonth = monthly[10];
  const del = async (t: FinancialTransaction) => {
    if (!(await confirm({ title: "Excluir lançamento?", message: `${t.description} — ${formatBRL(t.amount_cents)}`, confirmLabel: "Excluir", danger: true }))) return;
    const { error } = await supabase.from("financial_transactions").delete().eq("id", t.id);
    if (error) return toast.error(friendlyError(error));
    toast.success("Lançamento excluído.");
    qc.invalidateQueries({ queryKey: ["finance"] }); qc.invalidateQueries({ queryKey: ["dashboard"] });
  };

  function exportCSV() {
    const csv = toCSV(listed.map((t) => ({ data: formatDate(t.occurred_on), tipo: KIND_LABEL[t.kind], descricao: t.description, categoria: catName(t.category_id), forma: t.payment_method ?? "", valor: centsToCSV(t.kind === "receita" ? t.amount_cents : -t.amount_cents), origem: t.source === "encomenda" ? "Encomenda" : "Manual" })),
      [{ key: "data", label: "Data" }, { key: "tipo", label: "Tipo" }, { key: "descricao", label: "Descrição" }, { key: "categoria", label: "Categoria" }, { key: "forma", label: "Forma de pagamento" }, { key: "valor", label: "Valor (R$)" }, { key: "origem", label: "Origem" }]);
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `financeiro-${range.from}-a-${range.to}.csv`);
  }
  async function exportPDF() {
    const s = summary.data;
    if (!s) return;
    const blob = await financeReportPDF(atelierInfo(profile), {
      period: `Período de ${formatDate(range.from)} a ${formatDate(range.to)}`,
      summary: [["Faturamento (vendido)", formatBRL(s.sold_cents)], ["Recebido", formatBRL(s.received_cents)], ["A receber (todas as encomendas abertas)", formatBRL(s.receivable_cents)], ["Despesas", formatBRL(s.expenses_cents)], ["Custo estimado das peças vendidas", formatBRL(s.production_cost_cents)], ["Resultado de caixa (recebido - despesas)", formatBRL(s.cash_result_cents)], ["Lucro estimado (vendido - custo das peças)", formatBRL(s.estimated_profit_cents)], ["Ticket médio", formatBRL(s.avg_ticket_cents)], ["Quantidade de vendas", String(s.orders_count)]],
      categories: byCategory,
      transactions: listed.map((t) => ({ date: t.occurred_on, kind: KIND_LABEL[t.kind], description: t.description, cents: t.kind === "receita" ? t.amount_cents : -t.amount_cents })),
    });
    downloadBlob(blob, `relatorio-financeiro-${range.from}-a-${range.to}.pdf`);
  }

  const s = summary.data;
  return (
    <div className="space-y-5">
      <PageHeader title="Financeiro" subtitle="Quanto você vendeu, recebeu, gastou e lucrou." actions={<>
        <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ kind: "receita", occurred_on: today })}>Receita</Button>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ kind: "despesa", occurred_on: today })}>Despesa</Button>
      </>} />
      <div className="flex flex-wrap items-center gap-2">
        <Segmented label="Período" value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ value: p.key, label: p.label }))} />
        {period === "personalizado" && <><Input type="date" aria-label="De" className="w-auto" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><Input type="date" aria-label="Até" className="w-auto" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></>}
      </div>

      {summary.error ? <ErrorState error={friendlyError(summary.error)} onRetry={() => summary.refetch()} /> : !s ? <Spinner /> : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Faturamento" value={formatBRL(s.sold_cents)} hint="Total das encomendas feitas no período" />
          <Stat label="Recebido" value={formatBRL(s.received_cents)} hint="Dinheiro que entrou de fato" tone="sage" />
          <Stat label="A receber" value={formatBRL(s.receivable_cents)} hint="Saldo das encomendas em aberto" tone="amber" />
          <Stat label="Despesas" value={formatBRL(s.expenses_cents)} hint="Gastos registrados" />
          <Stat label="Custos de produção" value={formatBRL(s.production_cost_cents)} hint="Custo estimado das peças vendidas" />
          <Stat label="Resultado de caixa" value={formatBRL(s.cash_result_cents)} hint="Recebido menos despesas" tone={s.cash_result_cents < 0 ? "danger" : "sage"} />
          <Stat label="Lucro estimado" value={formatBRL(s.estimated_profit_cents)} hint="Vendido menos custo das peças" tone={s.estimated_profit_cents < 0 ? "danger" : "rose"} />
          <Stat label="Ticket médio" value={formatBRL(s.avg_ticket_cents)} hint={`${s.orders_count} vendas no período`} />
        </div>
      )}
      <button onClick={() => setShowHelp(!showHelp)} className="flex min-h-[44px] items-center gap-2 text-[15px] font-bold text-rose-deep" aria-expanded={showHelp}><Info className="h-4 w-4" />O que significa cada número?</button>
      {showHelp && (
        <Card className="space-y-2 text-[15px] animate-fade-in">
          <p><strong>Faturamento</strong> é o valor total das encomendas feitas no período, pagas ou não.</p>
          <p><strong>Recebido</strong> é só o dinheiro que entrou: pagamentos registrados nas encomendas e receitas avulsas, menos estornos. Encomenda não paga não conta aqui.</p>
          <p><strong>A receber</strong> é quanto as clientes ainda devem nas encomendas abertas.</p>
          <p><strong>Lucro estimado</strong> é o faturamento menos o custo das peças informado nos produtos ou cálculos. É uma estimativa: depende de os custos estarem atualizados.</p>
          <p><strong>Resultado de caixa</strong> é o que entrou menos o que saiu no período.</p>
          <p className="rounded-xl bg-sand px-3 py-2 text-sm">Este módulo é gerencial: ajuda a organizar o ateliê, mas não substitui a contabilidade nem as obrigações fiscais. Para impostos e MEI, consulte um contador.</p>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-extrabold">Últimos 12 meses</h2>
          {thisMonth && lastMonth && <p className="text-sm text-muted">Este mês: {formatBRL(Math.round(thisMonth.Resultado * 100))} de resultado • mês anterior: {formatBRL(Math.round(lastMonth.Resultado * 100))}</p>}
          <div className="mt-3 h-64" role="img" aria-label="Gráfico de receitas e despesas por mês">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ left: -12, right: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EADFD6" vertical={false} />
                <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "#6E635D" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#6E635D" }} tickLine={false} axisLine={false} tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                <Tooltip formatter={(v) => formatBRL(Math.round(Number(v) * 100))} contentStyle={{ borderRadius: 12, border: "1px solid #EADFD6" }} />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <Bar dataKey="Receitas" fill="#4F6B54" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Despesas" fill="#B97880" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="text-lg font-extrabold">Despesas por categoria</h2>
          {byCategory.length === 0 ? <p className="mt-2 text-muted">Nenhuma despesa no período.</p> : (
            <ul className="mt-3 space-y-2.5">
              {byCategory.map((c) => {
                const max = byCategory[0].cents;
                return <li key={c.name}><div className="flex justify-between text-[15px]"><span>{c.name}</span><span className="font-bold tabular">{formatBRL(c.cents)}</span></div><div className="mt-1 h-2 rounded-full bg-sand"><div className="h-2 rounded-full bg-rose" style={{ width: `${(c.cents / max) * 100}%` }} /></div></li>;
              })}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-extrabold">Produtos mais vendidos</h2>
          {topProducts.length === 0 ? <p className="mt-2 text-muted">Nenhuma venda no período.</p> : (
            <ol className="mt-2 divide-y divide-line">{topProducts.map((p) => <li key={p.name} className="flex justify-between gap-2 py-2 text-[15px]"><span className="min-w-0 truncate">{p.name}</span><span className="shrink-0 text-muted"><strong className="text-ink">{p.qty}</strong> un. • {formatBRL(p.cents)}</span></li>)}</ol>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-extrabold">Clientes com valores pendentes</h2>
          {pendingByCustomer.length === 0 ? <p className="mt-2 text-muted">Ninguém devendo. Tudo em dia.</p> : (
            <ul className="mt-2 divide-y divide-line">{pendingByCustomer.slice(0, 10).map((c) => <li key={c.name + c.id} className="flex justify-between gap-2 py-2 text-[15px]">{c.id ? <Link className="font-bold text-rose-deep" to={`/clientes/${c.id}`}>{c.name}</Link> : <span>{c.name}</span>}<span className="text-muted">{c.orders} enc. • <strong className="text-amber">{formatBRL(c.cents)}</strong></span></li>)}</ul>
          )}
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">Lançamentos do período</h2>
          <div className="flex flex-wrap gap-2">
            <Select aria-label="Tipo" className="w-auto" value={kindFilter} onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}><option value="">Todos</option><option value="receita">Receitas</option><option value="despesa">Despesas</option><option value="estorno">Estornos</option></Select>
            <Button size="sm" variant="secondary" icon={<Download className="h-4 w-4" />} onClick={exportCSV} disabled={!listed.length}>CSV</Button>
            <Button size="sm" variant="secondary" icon={<FileDown className="h-4 w-4" />} onClick={() => exportPDF().catch((e) => toast.error(friendlyError(e)))} disabled={!s}>PDF</Button>
          </div>
        </div>
        {txs.isLoading ? <Spinner /> : txs.error ? <ErrorState error={friendlyError(txs.error)} /> : listed.length === 0 ? (
          <div className="mt-4"><EmptyState icon={<Wallet className="h-6 w-6" />} title="Nenhum lançamento neste período">Pagamentos de encomendas aparecem aqui sozinhos. Registre também despesas como fios e embalagens.</EmptyState></div>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {listed.map((t) => (
              <li key={t.id} className="flex items-center gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{t.description}</p>
                  <p className="text-sm text-muted">{formatDate(t.occurred_on)} • {t.kind === "estorno" ? "Estorno" : catName(t.category_id)}{t.payment_method ? ` • ${t.payment_method}` : ""}</p>
                </div>
                <p className={`shrink-0 font-extrabold tabular ${t.kind === "receita" ? "text-sage-deep" : "text-danger"}`}>{t.kind === "receita" ? "+" : "−"} {formatBRL(t.amount_cents)}</p>
                {t.source === "encomenda" ? (
                  <Link to={`/encomendas/${t.order_id}`} aria-label="Abrir encomenda" title="Lançamento automático da encomenda" className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-sand"><Link2 className="h-4 w-4" /></Link>
                ) : (<>
                  <button aria-label="Editar" className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-sand" onClick={() => setEdit(t as TxDraft)}><Pencil className="h-4 w-4" /></button>
                  <button aria-label="Excluir" className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-danger hover:bg-danger-mist" onClick={() => del(t)}><Trash2 className="h-4 w-4" /></button>
                </>)}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">Lançamentos com <Badge>link</Badge> vêm dos pagamentos das encomendas e são atualizados lá.</p>
      </Card>
      {edit && <TxModal draft={edit} cats={cats.data ?? []} onClose={() => setEdit(null)} />}
    </div>
  );
}

function TxModal({ draft, cats, onClose }: { draft: TxDraft; cats: FinancialCategory[]; onClose: () => void }) {
  const [t, setT] = useState(draft);
  const [newCat, setNewCat] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const qc = useQueryClient();
  const save = useSave(async () => {
    let category_id = t.category_id ?? null;
    if (newCat.trim()) {
      const c = await must(supabase.from("financial_categories").upsert({ name: newCat.trim(), kind: t.kind }, { onConflict: "user_id,kind,name" }).select().single()) as FinancialCategory;
      category_id = c.id;
      qc.invalidateQueries({ queryKey: ["financial_categories"] });
    }
    const row = { kind: t.kind, description: t.description!.trim(), amount_cents: t.amount_cents!, occurred_on: t.occurred_on!, category_id, payment_method: t.payment_method || null, notes: t.notes || null };
    return t.id ? must(supabase.from("financial_transactions").update(row).eq("id", t.id)) : must(supabase.from("financial_transactions").insert(row));
  }, { invalidate: [["finance"], ["dashboard"]], success: "Lançamento salvo.", onSuccess: onClose });
  const options = cats.filter((c) => c.kind === t.kind);
  return (
    <Modal open onClose={onClose} title={t.id ? "Editar lançamento" : t.kind === "receita" ? "Nova receita" : "Nova despesa"} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button loading={save.isPending} onClick={() => {
      if (!t.description?.trim()) return setErr("Descreva o lançamento.");
      if (!(t.amount_cents && t.amount_cents > 0)) return setErr("Informe um valor maior que zero.");
      if (!t.occurred_on) return setErr("Informe a data.");
      setErr(null); save.mutate(undefined);
    }}>Salvar</Button></>}>
      <div className="space-y-3">
        {!t.id && <Segmented label="Tipo" value={t.kind} onChange={(k) => setT({ ...t, kind: k, category_id: null })} options={[{ value: "despesa", label: "Despesa" }, { value: "receita", label: "Receita" }]} />}
        {err && <p role="alert" className="text-sm font-semibold text-danger">{err}</p>}
        <Field label="Descrição" htmlFor="tx-d"><Input id="tx-d" value={t.description ?? ""} onChange={(e) => setT({ ...t, description: e.target.value })} placeholder={t.kind === "despesa" ? "Ex.: 10 novelos de algodão" : "Ex.: Venda na feira"} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Valor" htmlFor="tx-v"><MoneyInput id="tx-v" value={t.amount_cents} onChange={(c) => setT({ ...t, amount_cents: c })} /></Field>
          <Field label="Data" htmlFor="tx-date"><Input id="tx-date" type="date" value={t.occurred_on ?? ""} onChange={(e) => setT({ ...t, occurred_on: e.target.value })} /></Field>
        </div>
        <Field label="Categoria" htmlFor="tx-c"><Select id="tx-c" value={t.category_id ?? ""} onChange={(e) => setT({ ...t, category_id: e.target.value || null })}><option value="">Sem categoria</option>{options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="Ou criar categoria" optional htmlFor="tx-nc"><Input id="tx-nc" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Ex.: Feiras" /></Field>
        <Field label="Forma de pagamento" optional htmlFor="tx-m"><Select id="tx-m" value={t.payment_method ?? ""} onChange={(e) => setT({ ...t, payment_method: e.target.value })}><option value="">Não informar</option>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</Select></Field>
        <Field label="Observações" optional htmlFor="tx-n"><Textarea id="tx-n" rows={2} value={t.notes ?? ""} onChange={(e) => setT({ ...t, notes: e.target.value })} /></Field>
        {t.kind === "receita" && <p className="text-sm text-muted">Pagamento de encomenda? Registre na própria encomenda: assim o saldo da cliente também é atualizado.</p>}
      </div>
    </Modal>
  );
}
