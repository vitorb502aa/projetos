import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { supabase, must } from "@/lib/supabase";
import { Button, DecimalInput, Field, Input, MoneyInput, Select } from "./ui";
import { formatBRL } from "@/lib/money";
import type { OrderItem, Product } from "@/types/db";

export const newItem = (): OrderItem => ({ product_id: null, name: "", quantity: 1, unit_price_cents: 0, unit_cost_cents: 0, position: 0 });

/** Lista de produtos de uma encomenda ou orçamento. */
export function ItemsEditor({ items, onChange }: { items: OrderItem[]; onChange: (items: OrderItem[]) => void }) {
  const products = useQuery({ queryKey: ["products", { archived: false, min: true }], queryFn: async () => must(supabase.from("products").select("id,name,price_cents,promo_price_cents,cost_cents").is("archived_at", null).order("name")) as Promise<Product[]> });
  const upd = (i: number, p: Partial<OrderItem>) => onChange(items.map((it, j) => (j === i ? { ...it, ...p } : it)));
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="rounded-2xl border border-line bg-linen p-3">
          <div className="flex items-center justify-between"><p className="text-sm font-bold text-muted">Item {i + 1}</p>
            <button type="button" aria-label={`Remover item ${i + 1}`} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-danger hover:bg-danger-mist" onClick={() => onChange(items.length > 1 ? items.filter((_, j) => j !== i) : [newItem()])}><Trash2 className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Produto cadastrado" optional htmlFor={`it-p-${i}`}>
              <Select id={`it-p-${i}`} value={it.product_id ?? ""} onChange={(e) => {
                const p = products.data?.find((x) => x.id === e.target.value);
                upd(i, p ? { product_id: p.id, name: p.name, unit_price_cents: p.promo_price_cents || p.price_cents, unit_cost_cents: p.cost_cents } : { product_id: null });
              }}>
                <option value="">Item avulso</option>
                {(products.data ?? []).map((p) => <option key={p.id} value={p.id}>{p.name} — {formatBRL(p.promo_price_cents || p.price_cents)}</option>)}
              </Select>
            </Field>
            <Field label="Descrição do item" htmlFor={`it-n-${i}`}><Input id={`it-n-${i}`} value={it.name} onChange={(e) => upd(i, { name: e.target.value })} placeholder="Ex.: Porta-maternidade" /></Field>
            <Field label="Quantidade" htmlFor={`it-q-${i}`}><DecimalInput id={`it-q-${i}`} value={it.quantity} onChange={(n) => upd(i, { quantity: Math.max(1, Math.round(n)) })} max={10000} /></Field>
            <Field label="Valor unitário" htmlFor={`it-v-${i}`}><MoneyInput id={`it-v-${i}`} value={it.unit_price_cents} onChange={(c) => upd(i, { unit_price_cents: c })} /></Field>
          </div>
          <p className="mt-2 text-right text-sm text-muted">Total do item: <strong className="text-cocoa-deep tabular">{formatBRL(it.quantity * it.unit_price_cents)}</strong></p>
        </div>
      ))}
      <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => onChange([...items, newItem()])}>Adicionar item</Button>
    </div>
  );
}

export function itemsSubtotal(items: OrderItem[]) {
  return items.reduce((s, i) => s + i.quantity * i.unit_price_cents, 0);
}
