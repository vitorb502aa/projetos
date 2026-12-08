// Supabase Edge Function: exclusão definitiva da conta pela própria usuária (LGPD).
// Exige o token de sessão da usuária e a confirmação { "confirm": "EXCLUIR" }.
// Remove os arquivos das pastas da usuária e a conta (os dados do ateliê são
// apagados em cascata). Registros de compra (payment_transactions) e o direito
// de acesso ligado ao e-mail são mantidos para obrigações legais e para que ela
// possa voltar a usar o app com o mesmo e-mail.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "access-control-allow-origin": Deno.env.get("APP_URL") ?? "*",
  "access-control-allow-headers": "authorization, content-type, apikey, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "unauthorized" });

  let body: { confirm?: string } = {};
  try {
    body = await req.json();
  } catch { /* corpo vazio */ }
  if (body.confirm !== "EXCLUIR") return json(400, { error: "confirmation_required" });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userErr } = await admin.auth.getUser(token);
  if (userErr || !userData?.user) return json(401, { error: "unauthorized" });
  const uid = userData.user.id;

  for (const bucket of ["public-media", "private-media"]) {
    for (let page = 0; page < 20; page++) {
      const { data: files } = await admin.storage.from(bucket).list(uid, { limit: 100 });
      if (!files || files.length === 0) break;
      await admin.storage.from(bucket).remove(files.map((f: { name: string }) => `${uid}/${f.name}`));
      if (files.length < 100) break;
    }
  }

  await admin.from("audit_logs").insert({ actor_id: uid, action: "account.delete", target: userData.user.email });
  const { error } = await admin.auth.admin.deleteUser(uid);
  if (error) return json(500, { error: "delete_failed" });
  return json(200, { deleted: true });
});
