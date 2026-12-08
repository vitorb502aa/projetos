import { supabase, must } from "@/lib/supabase";
import type { Budget, OrderItem } from "@/types/db";

export async function getBudget(id: string) {
  return must(supabase.from("budgets").select("*, budget_items(*)").eq("id", id).single()) as Promise<Budget>;
}

export async function saveBudget(id: string | undefined, b: Partial<Budget>, items: OrderItem[]) {
  const row = { ...b };
  delete row.budget_items;
  let saved: Budget;
  if (id) {
    saved = await must(supabase.from("budgets").update(row).eq("id", id).select().single());
    await must(supabase.from("budget_items").delete().eq("budget_id", id));
  } else {
    saved = await must(supabase.from("budgets").insert(row).select().single());
  }
  if (items.length) {
    await must(supabase.from("budget_items").insert(items.map((it, i) => ({ budget_id: saved.id, product_id: it.product_id, name: it.name, quantity: it.quantity, unit_price_cents: it.unit_price_cents, unit_cost_cents: it.unit_cost_cents, position: i }))));
  }
  return saved;
}
