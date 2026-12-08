import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useToast } from "@/components/feedback";
import { useToday } from "@/hooks/data";
import { Button, Card, Field, Input, MoneyInput, PageHeader, Select, Spinner, Textarea } from "@/components/ui";
import { CustomerPicker, type CustomerValue } from "@/components/CustomerPicker";
import { ItemsEditor, itemsSubtotal, newItem } from "@/components/ItemsEditor";
import { PrivateImages } from "@/components/PrivateImages";
import { PRODUCTION_ORDER, PRODUCTION_STATUS, PAYMENT_METHODS } from "@/lib/labels";
import { formatBRL } from "@/lib/money";
import { saveOrder, ORDER_SELECT } from "@/services/orders";
import { allPalettes } from "@/data/palettes";
import { useAdminPalettes } from "@/hooks/palettes";
import type { Customer, Order, OrderItem, ProductionStatus } from "@/types/db";

type Draft = Pick<Order, "theme" | "colors" | "custom_name" | "description" | "notes" | "palette_key" | "reference_paths" | "order_date" | "due_date" | "production_status" | "payment_method" | "discount_cents" | "shipping_cents" | "deposit_cents">;

export default function OrderForm() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const dupId = sp.get("duplicar");
  const customerParam = sp.get("cliente");
  const paletteParam = sp.get("paleta");
  useAdminPalettes();
  const today = useToday();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [cust, setCust] = useState<CustomerValue>({ customer_id: null, customer_name: "", customer_phone: null });
  const [items, setItems] = useState<OrderItem[]>([newItem()]);
  const [d, setD] = useState<Draft>({ theme: "", colors: paletteParam ? (allPalettes().find((p) => p.key === paletteParam)?.colors.join(" ") ?? "") : "", custom_name: "", description: "", notes: "", palette_key: paletteParam && allPalettes().some((p) => p.key === paletteParam) ? paletteParam : null, reference_paths: [], order_date: today, due_date: null, production_status: "aguardando_confirmacao", payment_method: null, discount_cents: 0, shipping_cents: 0, deposit_cents: 0 });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const sourceId = id ?? dupId;
  const existing = useQuery({ queryKey: ["order", sourceId], enabled: !!sourceId, queryFn: async () => must(supabase.from("orders").select(ORDER_SELECT).eq("id", sourceId!).single()) as Promise<Order> });
  const customerQ = useQuery({ queryKey: ["customer", customerParam], enabled: !!customerParam && !sourceId, queryFn: async () => must(supabase.from("customers").select("*").eq("id", customerParam!).single()) as Promise<Customer> });

  useEffect(() => {
    if (loaded) return;
    const o = existing.data;
    if (o) {
      setCust({ customer_id: o.customer_id, customer_name: o.customer_name, customer_phone: o.customer_phone });
      setItems((o.order_items ?? []).sort((a, b) => a.position - b.position).map(({ product_id, name, quantity, unit_price_cents, unit_cost_cents, position }) => ({ product_id, name, quantity, unit_price_cents, unit_cost_cents, position })));
      setD({ theme: o.theme, colors: o.colors, custom_name: o.custom_name, description: o.description, notes: o.notes, palette_key: o.palette_key, reference_paths: id ? o.reference_paths : [], order_date: id ? o.order_date : today, due_date: id ? o.due_date : null, production_status: id ? o.production_status : "aguardando_confirmacao", payment_method: o.payment_method, discount_cents: o.discount_cents, shipping_cents: o.shipping_cents, deposit_cents: o.deposit_cents });
      setLoaded(true);
    } else if (customerQ.data) {
      setCust({ customer_id: customerQ.data.id, customer_name: customerQ.data.name, customer_phone: customerQ.data.whatsapp });
      setLoaded(true);
    }
  }, [existing.data, customerQ.data, loaded, id, today]);

  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const subtotal = itemsSubtotal(items);
  const total = Math.max(subtotal - d.discount_cents + d.shipping_cents, 0);

  async function submit() {
    const e: Record<string, string> = {};
    if (!cust.customer_name.trim()) e.customer = "Escolha ou cadastre a cliente.";
    const valid = items.filter((i) => i.name.trim());
    if (!valid.length) e.items = "Adicione pelo menos um item com descrição.";
    if (d.due_date && d.due_date < d.order_date) e.due = "O prazo de entrega não pode ser antes da data do pedido.";
    if (d.discount_cents > subtotal + d.shipping_cents) e.discount = "O desconto é maior que o valor do pedido.";
    setErrors(e);
    if (Object.keys(e).length) return toast.error("Revise os campos destacados.");
    setSaving(true);
    try {
      const saved = await saveOrder(id, { ...d, ...cust, customer_name: cust.customer_name.trim(), theme: d.theme || null, colors: d.colors || null, custom_name: d.custom_name || null, description: d.description || null, notes: d.notes || null }, valid.map((i) => ({ ...i, name: i.name.trim() })));
      qc.invalidateQueries({ queryKey: ["orders"] });
      qc.invalidateQueries({ queryKey: ["order", saved.id] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(id ? "Encomenda atualizada." : `Encomenda #${saved.number} criada.`);
      nav(`/encomendas/${saved.id}`, { replace: true });
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setSaving(false);
    }
  }

  if (sourceId && existing.isLoading) return <Spinner />;
  return (
    <div>
      <PageHeader title={id ? `Editar encomenda #${existing.data?.number ?? ""}` : "Nova encomenda"} back={id ? `/encomendas/${id}` : "/encomendas"} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card><CustomerPicker value={cust} onChange={setCust} error={errors.customer} /></Card>
          <Card className="space-y-3">
            <h2 className="text-lg font-extrabold">Produtos</h2>
            <ItemsEditor items={items} onChange={setItems} />
            {errors.items && <p className="text-sm font-semibold text-danger">{errors.items}</p>}
          </Card>
          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Personalização</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tema" optional htmlFor="o-theme"><Input id="o-theme" value={d.theme ?? ""} onChange={(e) => set({ theme: e.target.value })} placeholder="Ex.: Safári" /></Field>
              <Field label="Cores" optional htmlFor="o-colors"><Input id="o-colors" value={d.colors ?? ""} onChange={(e) => set({ colors: e.target.value })} placeholder="Ex.: bege, verde sálvia" /></Field>
              <Field label="Nome personalizado" optional htmlFor="o-cname"><Input id="o-cname" value={d.custom_name ?? ""} onChange={(e) => set({ custom_name: e.target.value })} placeholder="Ex.: Helena" /></Field>
              <Field label="Paleta de cores" optional htmlFor="o-pal"><Select id="o-pal" value={d.palette_key ?? ""} onChange={(e) => set({ palette_key: e.target.value || null })}><option value="">Nenhuma</option>{allPalettes().map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}</Select></Field>
            </div>
            <Field label="Descrição" optional htmlFor="o-desc"><Textarea id="o-desc" value={d.description ?? ""} onChange={(e) => set({ description: e.target.value })} placeholder="Detalhes combinados com a cliente" /></Field>
            <Field label="Imagens de referência" optional hint="Ficam privadas: só você vê."><PrivateImages paths={d.reference_paths} onChange={(p) => set({ reference_paths: p })} /></Field>
          </Card>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Prazos e status</h2>
            <Field label="Data do pedido" htmlFor="o-date"><Input id="o-date" type="date" value={d.order_date} onChange={(e) => set({ order_date: e.target.value })} /></Field>
            <Field label="Prazo de entrega" optional htmlFor="o-due" error={errors.due}><Input id="o-due" type="date" value={d.due_date ?? ""} onChange={(e) => set({ due_date: e.target.value || null })} /></Field>
            <Field label="Status de produção" htmlFor="o-st"><Select id="o-st" value={d.production_status} onChange={(e) => set({ production_status: e.target.value as ProductionStatus })}>{PRODUCTION_ORDER.map((s) => <option key={s} value={s}>{PRODUCTION_STATUS[s].label}</option>)}</Select></Field>
          </Card>
          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Valores</h2>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Desconto" htmlFor="o-disc" error={errors.discount}><MoneyInput id="o-disc" value={d.discount_cents} onChange={(c) => set({ discount_cents: c })} /></Field>
              <Field label="Frete" htmlFor="o-ship"><MoneyInput id="o-ship" value={d.shipping_cents} onChange={(c) => set({ shipping_cents: c })} /></Field>
            </div>
            <Field label="Entrada combinada" optional htmlFor="o-dep" hint="Valor que a cliente vai pagar no início. Registre o pagamento quando ele cair."><MoneyInput id="o-dep" value={d.deposit_cents} onChange={(c) => set({ deposit_cents: c })} /></Field>
            <Field label="Forma de pagamento" optional htmlFor="o-pm"><Select id="o-pm" value={d.payment_method ?? ""} onChange={(e) => set({ payment_method: e.target.value || null })}><option value="">Não definida</option>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</Select></Field>
            <dl className="space-y-1 rounded-xl bg-linen p-3 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular">{formatBRL(subtotal)}</dd></div>
              <div className="flex justify-between text-xl font-extrabold text-rose-ink"><dt>Total</dt><dd className="tabular">{formatBRL(total)}</dd></div>
              {d.deposit_cents > 0 && <div className="flex justify-between"><dt className="text-muted">Saldo após a entrada</dt><dd className="tabular">{formatBRL(Math.max(total - d.deposit_cents, 0))}</dd></div>}
            </dl>
          </Card>
          <Card><Field label="Observações" optional htmlFor="o-notes"><Textarea id="o-notes" value={d.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} /></Field></Card>
          <Button size="lg" block loading={saving} onClick={submit}>{id ? "Salvar alterações" : "Salvar encomenda"}</Button>
        </aside>
      </div>
    </div>
  );
}
