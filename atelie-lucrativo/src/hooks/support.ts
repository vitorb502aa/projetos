import { useQuery } from "@tanstack/react-query";
import { supabase, SUPPORT_EMAIL, SUPPORT_WHATSAPP } from "@/lib/supabase";

export type SupportInfo = { email?: string; whatsapp?: string; hours?: string; message?: string };
export function useSupport() {
  return useQuery({ queryKey: ["app_settings", "support"], staleTime: 10 * 60_000, queryFn: async () => ((await supabase.from("app_settings").select("value").eq("key", "support").maybeSingle()).data?.value ?? {}) as SupportInfo });
}
export function supportContacts(s: SupportInfo | undefined) {
  return { email: s?.email || SUPPORT_EMAIL, whatsapp: s?.whatsapp || SUPPORT_WHATSAPP, hours: s?.hours || "", message: s?.message || "" };
}

