import { supabase, must } from "@/lib/supabase";
import type { PricingCalculation, PricingItem } from "@/types/db";

export async function getCalculation(id: string) {
  return must(supabase.from("pricing_calculations").select("*, pricing_calculation_items(*)").eq("id", id).single()) as Promise<PricingCalculation>;
}

export async function saveCalculation(id: string | undefined, row: Omit<PricingCalculation, "id" | "created_at" | "updated_at" | "pricing_calculation_items">, items: PricingItem[]) {
  let saved: PricingCalculation;
  if (id) {
    saved = await must(supabase.from("pricing_calculations").update(row).eq("id", id).select().single());
    await must(supabase.from("pricing_calculation_items").delete().eq("calculation_id", id));
  } else {
    saved = await must(supabase.from("pricing_calculations").insert(row).select().single());
  }
  if (items.length) {
    await must(supabase.from("pricing_calculation_items").insert(items.map((it, i) => ({
      calculation_id: saved.id, material_id: it.material_id, name: it.name, category: it.category,
      package_unit: it.package_unit, package_quantity: it.package_quantity, package_price_cents: it.package_price_cents,
      used_unit: it.used_unit, used_quantity: it.used_quantity, cost_cents: it.cost_cents, position: i,
    }))));
  }
  return saved;
}
