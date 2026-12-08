import { supabase, must } from "@/lib/supabase";
import type { Order, OrderItem } from "@/types/db";

export const ORDER_SELECT = "*, order_items(*)";
export const ACTIVE_STATUSES = ["aguardando_confirmacao", "confirmado", "em_producao", "finalizado", "pronto_entrega"] as const;

export async function listOrders(opts: { archived?: boolean } = {}) {
  let q = supabase.from("orders").select(ORDER_SELECT).order("due_date", { ascending: true, nullsFirst: false }).order("created_at", { ascending: false }).limit(500);
  q = opts.archived ? q.not("archived_at", "is", null) : q.is("archived_at", null);
  return must(q) as Promise<Order[]>;
}

export async function upcomingOrders(untilISO: string) {
  return must(
    supabase.from("orders").select("id,number,customer_name,due_date,production_status,payment_status,total_cents,paid_cents")
      .is("archived_at", null).in("production_status", ACTIVE_STATUSES as unknown as string[])
      .not("due_date", "is", null).lte("due_date", untilISO).order("due_date").limit(20),
  ) as Promise<Order[]>;
}

/** Salva encomenda e itens (substitui os itens). Totais e status são calculados no banco. */
export async function saveOrder(id: string | undefined, order: Partial<Order>, items: OrderItem[]) {
  const clean = { ...order };
  delete clean.order_items;
  let saved: Order;
  if (id) {
    saved = await must(supabase.from("orders").update(clean).eq("id", id).select().single());
    await must(supabase.from("order_items").delete().eq("order_id", id));
  } else {
    saved = await must(supabase.from("orders").insert(clean).select().single());
  }
  if (items.length) {
    await must(supabase.from("order_items").insert(items.map((it, i) => ({
      order_id: saved.id, product_id: it.product_id, name: it.name, quantity: it.quantity,
      unit_price_cents: it.unit_price_cents, unit_cost_cents: it.unit_cost_cents, position: i,
    }))));
  }
  return saved;
}
