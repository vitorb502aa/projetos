import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useToast } from "@/components/feedback";
import { useToday } from "@/hooks/data";
import { Button, Card, DecimalInput, Field, Input, MoneyInput, PageHeader, Spinner, Textarea } from "@/components/ui";
import { CustomerPicker, type CustomerValue } from "@/components/CustomerPicker";
import { ItemsEditor, itemsSubtotal, newItem } from "@/components/ItemsEditor";
import { getBudget, saveBudget } from "@/services/budgets";
import { getCalculation } from "@/services/pricing";
import { addDays } from "@/lib/dates";
import { formatBRL } from "@/lib/money";
import type { Customer, OrderItem } from "@/types/db";

export default function BudgetForm() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const dup = sp.get("duplicar"), calcId = sp.get("calculo"), customerParam = sp.get("cliente");
  const today = useToday();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [cust, setCust] = useState<CustomerValue>({ customer_id: null, customer_name: "", customer_phone: null });
  const [items, setItems] = useState<OrderItem[]>([newItem()]);
  const [d, setD] = useState({ issue_date: today, valid_until: addDays(today, 7) as string | null, production_days: null as number | null, payment_terms: "50% de entrada para iniciar a produção e 50% na entrega.", notes: "", discount_cents: 0, shipping_cents: 0, deposit_cents: 0 });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const src = id ?? dup;
  const existing = useQuery({ queryKey: ["budget", src], enabled: !!src, queryFn: () => getBudget(src!) });
  const calc = useQuery({ queryKey: ["pricing", calcId], enabled: !!calcId && !src, queryFn: () => getCalculation(calcId!) });
  const customerQ = useQuery({ queryKey: ["customer", customerParam], enabled: !!customerParam && !src, queryFn: async () => must(supabase.from("customers").select("*").eq("id", customerParam!).single()) as Promise<Customer> });

  useEffect(() => {
    if (loaded) return;
    const b = existing.data;
    if (b) {
      setCust({ customer_id: b.customer_id, customer_name: b.customer_name, customer_phone: b.customer_phone });
      setItems((b.budget_items ?? []).sort((a, c) => a.position - c.position).map(({ product_id, name, quantity, unit_price_cents, unit_cost_cents, position }) => ({ product_id, name, quantity, unit_price_cents, unit_cost_cents, position })));
      setD({ issue_date: id ? b.issue_date : today, valid_until: id ? b.valid_until : addDays(today, 7), production_days: b.production_days, payment_terms: b.payment_terms ?? "", notes: b.notes ?? "", discount_cents: b.discount_cents, shipping_cents: b.shipping_cents, deposit_cents: b.deposit_cents });
      setLoaded(true);
    } else if (calc.data) {
      setItems([{ product_id: null, name: calc.data.name, quantity: 1, unit_price_cents: calc.data.final_price_cents, unit_cost_cents: calc.data.total_cost_cents, position: 0 }]);
      setLoaded(true);
    } else if (customerQ.data) {
      setCust({ customer_id: customerQ.data.id, customer_name: customerQ.data.name, customer_phone: customerQ.data.whatsapp });
      setLoaded(true);
    }
  }, [existing.data, calc.data, customerQ.data, loaded, id, today]);

  const subtotal = itemsSubtotal(items);
  const total = Math.max(subtotal - d.discount_cents + d.shipping_cents, 0);

  async function submit() {
    const e: Record<string, string> = {};
    if (!cust.customer_name.trim()) e.customer = "Escolha ou cadastre a cliente.";
    const valid = items.filter((i) => i.name.trim());
    if (!valid.length) e.items = "Adicione pelo menos um item.";
    if (d.valid_until && d.valid_until < d.issue_date) e.valid = "A validade precisa ser depois da emissão.";
    if (d.deposit_cents > total) e.deposit = "A entrada é maior que o total.";
    setErrors(e);
    if (Object.keys(e).length) return toast.error("Revise os campos destacados.");
    setSaving(true);
    try {
      const saved = await saveBudget(id, { ...d, ...cust, customer_name: cust.customer_name.trim(), notes: d.notes || null, payment_terms: d.payment_terms || null }, valid);
      qc.invalidateQueries({ queryKey: ["budgets"] });
      qc.invalidateQueries({ queryKey: ["budget", saved.id] });
      toast.success(id ? "Orçamento atualizado." : `Orçamento nº ${saved.number} criado.`);
      nav(`/orcamentos/${saved.id}`, { replace: true });
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setSaving(false);
    }
  }

  if (src && existing.isLoading) return <Spinner />;
  if (id && existing.data?.order_id) return <Card><p>Este orçamento já virou encomenda e não pode mais ser editado. Duplique-o para criar um novo.</p></Card>;
  return (
    <div>
      <PageHeader title={id ? `Editar orçamento nº ${existing.data?.number ?? ""}` : "Novo orçamento"} back={id ? `/orcamentos/${id}` : "/orcamentos"} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card><CustomerPicker value={cust} onChange={setCust} error={errors.customer} /></Card>
          <Card className="space-y-3"><h2 className="text-lg font-extrabold">Produtos</h2><ItemsEditor items={items} onChange={setItems} />{errors.items && <p className="text-sm font-semibold text-danger">{errors.items}</p>}</Card>
          <Card className="space-y-4">
            <Field label="Condições de pagamento" optional htmlFor="b-terms"><Textarea id="b-terms" value={d.payment_terms} onChange={(e) => setD({ ...d, payment_terms: e.target.value })} /></Field>
            <Field label="Observações" optional htmlFor="b-notes"><Textarea id="b-notes" value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} placeholder="Ex.: cores podem variar levemente conforme o lote do fio." /></Field>
          </Card>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Emissão" htmlFor="b-issue"><Input id="b-issue" type="date" value={d.issue_date} onChange={(e) => setD({ ...d, issue_date: e.target.value })} /></Field>
              <Field label="Válido até" htmlFor="b-valid" error={errors.valid}><Input id="b-valid" type="date" value={d.valid_until ?? ""} onChange={(e) => setD({ ...d, valid_until: e.target.value || null })} /></Field>
            </div>
            <Field label="Prazo de produção" optional htmlFor="b-days"><DecimalInput id="b-days" value={d.production_days ?? 0} onChange={(n) => setD({ ...d, production_days: Math.round(n) || null })} suffix="dias" max={365} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Desconto" htmlFor="b-disc"><MoneyInput id="b-disc" value={d.discount_cents} onChange={(c) => setD({ ...d, discount_cents: c })} /></Field>
              <Field label="Frete" htmlFor="b-ship"><MoneyInput id="b-ship" value={d.shipping_cents} onChange={(c) => setD({ ...d, shipping_cents: c })} /></Field>
            </div>
            <Field label="Valor de entrada" optional htmlFor="b-dep" error={errors.deposit}><MoneyInput id="b-dep" value={d.deposit_cents} onChange={(c) => setD({ ...d, deposit_cents: c })} /></Field>
            <button type="button" className="text-sm font-bold text-rose-deep" onClick={() => setD({ ...d, deposit_cents: Math.round(total / 2) })}>Usar 50% do total como entrada</button>
            <dl className="space-y-1 rounded-xl bg-linen p-3 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular">{formatBRL(subtotal)}</dd></div>
              <div className="flex justify-between text-xl font-extrabold text-rose-ink"><dt>Total</dt><dd className="tabular">{formatBRL(total)}</dd></div>
              {d.deposit_cents > 0 && <div className="flex justify-between"><dt className="text-muted">Saldo restante</dt><dd className="tabular">{formatBRL(Math.max(total - d.deposit_cents, 0))}</dd></div>}
            </dl>
          </Card>
          <Button size="lg" block loading={saving} onClick={submit}>Salvar orçamento</Button>
        </aside>
      </div>
    </div>
  );
}
