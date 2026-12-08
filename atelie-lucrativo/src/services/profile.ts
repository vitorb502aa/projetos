import { supabase, must } from "@/lib/supabase";
import type { Profile } from "@/types/db";
import type { AtelierInfo } from "@/lib/pdf";

export type ProfilePatch = Partial<Omit<Profile, "id" | "email" | "created_at">>;

export async function updateProfile(patch: ProfilePatch) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Sua sessão expirou. Entre novamente.");
  return must(supabase.from("profiles").update(patch).eq("id", u.user.id).select().single()) as Promise<Profile>;
}

export function atelierInfo(p: Profile | undefined | null): AtelierInfo {
  return { name: p?.atelier_name || "Meu ateliê", artisan: p?.full_name, whatsapp: p?.whatsapp, instagram: p?.instagram, city: p?.city, logoUrl: p?.logo_url };
}
