import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { setExtraPalettes } from "@/data/palettes";

/** Carrega as paletas criadas pela administração e junta às paletas locais. */
export function useAdminPalettes() {
  const q = useQuery({ queryKey: ["color_palettes"], staleTime: 10 * 60_000, queryFn: async () => (await supabase.from("color_palettes").select("id,name,category,colors,theme,tips").eq("active", true)).data ?? [] });
  useEffect(() => {
    if (q.data) setExtraPalettes(q.data.map((p) => ({ key: `adm-${p.id}`, name: p.name, category: p.category, colors: p.colors, theme: p.theme ?? "", tips: p.tips ?? "" })));
  }, [q.data]);
  return q;
}

