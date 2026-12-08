import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { DEMO_URL, demoStorage } from "@/demo/session";

/** Build de demonstração: sem servidor, dados de exemplo em memória. */
export const DEMO = import.meta.env.VITE_DEMO === "true";
const url = DEMO ? DEMO_URL : (import.meta.env.VITE_SUPABASE_URL as string | undefined);
const anon = DEMO ? "demo" : (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

export const isConfigured = Boolean(url && anon);

export const supabase: SupabaseClient = createClient(url || "http://localhost:54321", anon || "public-anon-key-not-set", {
  auth: DEMO ? { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storage: demoStorage() } : { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
});

export const APP_URL = ((import.meta.env.VITE_APP_URL as string | undefined) || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "");
export const SUPPORT_EMAIL = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) || "";
export const SUPPORT_WHATSAPP = (import.meta.env.VITE_SUPPORT_WHATSAPP as string | undefined) || "";
export const CHECKOUT_URL = (import.meta.env.VITE_CHECKOUT_URL as string | undefined) || "";

/** Mensagens de erro do banco/API em português simples. */
export function friendlyError(e: unknown): string {
  const err = e as { message?: string; code?: string; status?: number } | null;
  const msg = err?.message ?? String(e ?? "");
  if (typeof navigator !== "undefined" && !navigator.onLine) return "Sem conexão com a internet. Nada foi salvo; tente de novo quando a conexão voltar.";
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return "Não foi possível falar com o servidor. Verifique a internet e tente de novo.";
  if (err?.code === "42501" || /row-level security|permission denied/i.test(msg)) return "Você não tem permissão para fazer isso com esta conta.";
  if (err?.code === "23505") return msg.includes("catalogs_slug") ? "Este endereço de catálogo já está em uso. Escolha outro." : (msg.match(/[À-ú]/) ? msg : "Esse registro já existe.");
  if (err?.code === "23503") return "Este item está ligado a outros registros e não pode ser removido assim.";
  if (err?.code === "23514") return msg.match(/[À-ú]/) ? msg : "Algum valor está fora do permitido. Revise os campos.";
  if (/Invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/Email not confirmed/i.test(msg)) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  if (/User already registered/i.test(msg)) return "Já existe uma conta com este e-mail. Use Entrar ou Esqueci minha senha.";
  if (/Password should be at least/i.test(msg)) return "A senha precisa ter pelo menos 8 caracteres.";
  if (/rate limit|too many/i.test(msg)) return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
  if (/JWT expired|session/i.test(msg)) return "Sua sessão expirou. Entre novamente.";
  return msg && /[À-ú]/.test(msg) ? msg : "Algo deu errado ao salvar. Tente de novo em instantes.";
}

export async function must<T>(p: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw error;
  return data as T;
}
