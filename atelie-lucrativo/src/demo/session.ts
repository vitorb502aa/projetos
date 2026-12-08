// Sessão fictícia usada só no build de demonstração.
export const DEMO_URL = "https://demo.invalid";
export const DEMO_USER = { id: "d0000000-0000-4000-8000-000000000001", email: "demo@exemplo.com", aud: "authenticated", role: "authenticated", email_confirmed_at: "2026-11-01T12:00:00Z", app_metadata: {}, user_metadata: {}, created_at: "2026-11-01T12:00:00Z" };

/** Armazenamento em memória com a sessão de demonstração já aberta. */
export function demoStorage() {
  const exp = Math.floor(Date.now() / 1000) + 24 * 3600;
  const session = JSON.stringify({ access_token: "demo", refresh_token: "demo", token_type: "bearer", expires_in: 86400, expires_at: exp, user: DEMO_USER });
  const mem = new Map<string, string>();
  return {
    getItem: (k: string) => mem.get(k) ?? (k.endsWith("-auth-token") ? session : null),
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
  };
}
