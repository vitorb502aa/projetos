import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Download, LogOut, KeyRound, Trash2, HelpCircle, FileText, ShieldCheck, Mail, MessageCircle, Save } from "lucide-react";
import { supabase, must, friendlyError, isConfigured } from "@/lib/supabase";
import { supportContacts, useSupport } from "@/hooks/support";
import { useAuth, useProfile, useAccess, signOut } from "@/hooks/auth";
import { useSave } from "@/hooks/data";
import { useToast } from "@/components/feedback";
import { updateProfile, type ProfilePatch } from "@/services/profile";
import { downloadBlob, waLink } from "@/lib/whatsapp";
import { todayISO } from "@/lib/dates";
import { CRAFT_TYPES } from "@/lib/labels";
import { ImagePicker } from "@/components/ImagePicker";
import { Button, Card, DecimalInput, ErrorState, Field, Input, Modal, MoneyInput, PageHeader, PhoneInput, Select, Spinner, Toggle } from "@/components/ui";
import type { Profile as P } from "@/types/db";

const TIMEZONES = ["America/Sao_Paulo", "America/Bahia", "America/Fortaleza", "America/Recife", "America/Belem", "America/Manaus", "America/Cuiaba", "America/Campo_Grande", "America/Porto_Velho", "America/Boa_Vista", "America/Rio_Branco", "America/Noronha"];

export default function Profile() {
  const { session } = useAuth();
  const { data: profile, isLoading, error, refetch } = useProfile();
  const { data: access } = useAccess();
  const qc = useQueryClient();
  const toast = useToast();
  const [d, setD] = useState<ProfilePatch>({});
  const [pwOpen, setPwOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const support = supportContacts(useSupport().data);

  useEffect(() => { if (profile) setD(pick(profile)); }, [profile]);
  const save = useSave(async (patch: ProfilePatch) => updateProfile(clean(patch)), { invalidate: [["profile"]], success: "Configurações salvas." });
  const set = (p: ProfilePatch) => setD((x) => ({ ...x, ...p }));
  const feesInvalid = Number(d.profit_margin_pct ?? 0) + Number(d.payment_fee_pct ?? 0) >= 100;

  async function exportData() {
    setExporting(true);
    try {
      const data = await must(supabase.rpc("export_my_data"));
      downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `atelie-lucrativo-dados-${todayISO()}.json`);
      toast.success("Arquivo com seus dados baixado.");
    } catch (e) { toast.error(friendlyError(e)); } finally { setExporting(false); }
  }

  if (isLoading) return <Spinner />;
  if (error || !profile) return <ErrorState error={friendlyError(error)} onRetry={() => refetch()} />;

  return (
    <div className="space-y-5">
      <PageHeader title="Perfil e configurações" subtitle={session?.user.email} />
      <form onSubmit={(e) => { e.preventDefault(); if (!feesInvalid) save.mutate(d); }} className="space-y-5">
        <Card>
          <h2 className="mb-3 text-lg font-extrabold">Seu ateliê</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Seu nome" htmlFor="pf-n"><Input id="pf-n" maxLength={120} value={d.full_name ?? ""} onChange={(e) => set({ full_name: e.target.value })} /></Field>
            <Field label="Nome do ateliê" htmlFor="pf-a"><Input id="pf-a" maxLength={120} value={d.atelier_name ?? ""} onChange={(e) => set({ atelier_name: e.target.value })} /></Field>
            <Field label="Tipo de artesanato" htmlFor="pf-c"><Select id="pf-c" value={d.craft_type ?? ""} onChange={(e) => set({ craft_type: e.target.value })}><option value="">Escolha</option>{CRAFT_TYPES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label="Cidade" htmlFor="pf-ci" optional><Input id="pf-ci" maxLength={80} value={d.city ?? ""} onChange={(e) => set({ city: e.target.value })} /></Field>
            <Field label="WhatsApp" htmlFor="pf-w" optional><PhoneInput id="pf-w" value={d.whatsapp ?? ""} onChange={(v) => set({ whatsapp: v })} /></Field>
            <Field label="Instagram" htmlFor="pf-i" optional><Input id="pf-i" maxLength={60} value={d.instagram ?? ""} onChange={(e) => set({ instagram: e.target.value.replace(/^@/, "") })} placeholder="seuateliê" /></Field>
          </div>
          <div className="mt-4"><Field label="Logotipo" optional><ImagePicker value={d.logo_url} onChange={(u) => set({ logo_url: u })} folder="logo" label="Enviar logotipo" round maxSide={600} /></Field></div>
        </Card>

        <Card>
          <h2 className="mb-1 text-lg font-extrabold">Preço e metas padrão</h2>
          <p className="mb-3 text-sm text-muted">Usados como ponto de partida na calculadora e nas metas.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Valor da sua hora" htmlFor="pf-h"><MoneyInput id="pf-h" value={d.hourly_rate_cents} onChange={(v) => set({ hourly_rate_cents: v })} /></Field>
            <Field label="Margem de lucro" htmlFor="pf-m"><DecimalInput id="pf-m" suffix="%" max={99} value={Number(d.profit_margin_pct ?? 0)} onChange={(v) => set({ profit_margin_pct: v })} /></Field>
            <Field label="Taxa da maquininha ou plataforma" htmlFor="pf-fp" error={feesInvalid ? "Margem + taxa precisam somar menos de 100%." : undefined}><DecimalInput id="pf-fp" suffix="%" max={99} value={Number(d.payment_fee_pct ?? 0)} onChange={(v) => set({ payment_fee_pct: v })} /></Field>
            <Field label="Taxa fixa por venda" htmlFor="pf-ff"><MoneyInput id="pf-ff" value={d.payment_fee_fixed_cents} onChange={(v) => set({ payment_fee_fixed_cents: v })} /></Field>
            <Field label="Despesas fixas do mês" htmlFor="pf-fx" help="Internet, energia, aluguel, assinaturas… A calculadora divide esse valor pelas horas produtivas."><MoneyInput id="pf-fx" value={d.fixed_expenses_cents} onChange={(v) => set({ fixed_expenses_cents: v })} /></Field>
            <Field label="Horas produtivas no mês" htmlFor="pf-hm"><DecimalInput id="pf-hm" suffix="h" max={744} value={Number(d.productive_hours_month ?? 0)} onChange={(v) => set({ productive_hours_month: v })} /></Field>
            <Field label="Meta de faturamento mensal" htmlFor="pf-g"><MoneyInput id="pf-g" value={d.monthly_goal_cents} onChange={(v) => set({ monthly_goal_cents: v })} /></Field>
            <Field label="Meta de lucro mensal" htmlFor="pf-gp"><MoneyInput id="pf-gp" value={d.monthly_profit_goal_cents} onChange={(v) => set({ monthly_profit_goal_cents: v })} /></Field>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-lg font-extrabold">Avisos e região</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Avisar entregas com quantos dias de antecedência" htmlFor="pf-ad"><DecimalInput id="pf-ad" suffix="dias" max={60} value={d.delivery_alert_days ?? 3} onChange={(v) => set({ delivery_alert_days: Math.round(v) })} /></Field>
            <Field label="Fuso horário" htmlFor="pf-tz"><Select id="pf-tz" value={d.timezone ?? "America/Sao_Paulo"} onChange={(e) => set({ timezone: e.target.value })}>{TIMEZONES.map((t) => <option key={t} value={t}>{t.replace("America/", "").replace("_", " ")}</option>)}</Select></Field>
          </div>
          <div className="mt-2"><Toggle label="Mostrar alertas no painel" description="Encomendas atrasadas, entregas próximas e estoque baixo." checked={!!d.notify_in_app} onChange={(v) => set({ notify_in_app: v })} /></div>
        </Card>
        <div className="sticky bottom-20 z-10 lg:bottom-4"><Button type="submit" block size="lg" icon={<Save className="h-5 w-5" />} loading={save.isPending} disabled={feesInvalid}>Salvar configurações</Button></div>
      </form>

      <Card>
        <h2 className="mb-3 text-lg font-extrabold">Conta</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<KeyRound className="h-4 w-4" />} onClick={() => setPwOpen(true)}>Alterar senha</Button>
          <Button variant="secondary" icon={<Download className="h-4 w-4" />} loading={exporting} onClick={exportData}>Baixar meus dados</Button>
          <Button variant="secondary" icon={<LogOut className="h-4 w-4" />} onClick={async () => { await signOut(); qc.clear(); }}>Sair</Button>
        </div>
        {access?.is_admin && <Link to="/admin" className="mt-3 inline-flex min-h-[44px] items-center gap-2 font-bold text-rose-deep underline"><ShieldCheck className="h-4 w-4" />Abrir painel administrativo</Link>}
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-extrabold">Ajuda e informações</h2>
        <ul className="grid gap-2 sm:grid-cols-3">
          <li><Link to="/ajuda" className="flex min-h-[48px] items-center gap-2 rounded-xl border border-line bg-white px-3 font-bold hover:border-rose"><HelpCircle className="h-4 w-4" />Central de ajuda</Link></li>
          <li><Link to="/termos" className="flex min-h-[48px] items-center gap-2 rounded-xl border border-line bg-white px-3 font-bold hover:border-rose"><FileText className="h-4 w-4" />Termos de uso</Link></li>
          <li><Link to="/privacidade" className="flex min-h-[48px] items-center gap-2 rounded-xl border border-line bg-white px-3 font-bold hover:border-rose"><ShieldCheck className="h-4 w-4" />Privacidade</Link></li>
        </ul>
        <div className="mt-4">
          <h3 className="font-extrabold">Suporte</h3>
          {support.email || support.whatsapp ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {support.email && <a className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sand px-3 font-bold" href={`mailto:${support.email}`}><Mail className="h-4 w-4" />{support.email}</a>}
              {support.whatsapp && <a className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sage-deep px-3 font-bold text-white" href={waLink(support.whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp do suporte</a>}
              {support.hours && <p className="w-full text-sm text-muted">Atendimento: {support.hours}</p>}
            </div>
          ) : <p className="text-sm text-muted">O canal de suporte ainda não foi configurado pela administração.</p>}
        </div>
      </Card>

      <Card className="border-danger/30">
        <h2 className="text-lg font-extrabold text-danger">Excluir conta</h2>
        <p className="mt-1 text-[15px]">Apaga para sempre seus clientes, encomendas, produtos, fotos e todos os dados do ateliê. Baixe seus dados antes, se quiser guardar uma cópia.</p>
        <Button className="mt-3" variant="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDelOpen(true)}>Excluir minha conta</Button>
      </Card>

      <PasswordModal open={pwOpen} onClose={() => setPwOpen(false)} />
      <DeleteModal open={delOpen} onClose={() => setDelOpen(false)} />
    </div>
  );
}

function pick(p: P): ProfilePatch {
  const { id: _i, email: _e, created_at: _c, onboarding_done: _o, ...rest } = p;
  return { ...rest, profit_margin_pct: Number(rest.profit_margin_pct), payment_fee_pct: Number(rest.payment_fee_pct), productive_hours_month: Number(rest.productive_hours_month) };
}
function clean(p: ProfilePatch): ProfilePatch {
  const out: ProfilePatch = { ...p };
  for (const k of ["full_name", "atelier_name", "craft_type", "whatsapp", "instagram", "city", "logo_url"] as const) out[k] = (p[k] as string | null | undefined)?.toString().trim() || null;
  return out;
}

function PasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const save = useSave(async () => { const { error } = await supabase.auth.updateUser({ password: pw }); if (error) throw error; }, { success: "Senha alterada.", onSuccess: () => { setPw(""); setPw2(""); onClose(); } });
  const err = pw && pw.length < 8 ? "Use pelo menos 8 caracteres." : pw2 && pw !== pw2 ? "As senhas não são iguais." : undefined;
  return (
    <Modal open={open} onClose={onClose} title="Alterar senha" footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button loading={save.isPending} disabled={!pw || pw !== pw2 || pw.length < 8} onClick={() => save.mutate(undefined)}>Salvar nova senha</Button></>}>
      <div className="space-y-4">
        <Field label="Nova senha" htmlFor="pw1" error={err}><Input id="pw1" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Field label="Repita a nova senha" htmlFor="pw2"><Input id="pw2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

function DeleteModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function run() {
    setBusy(true);
    try {
      if (!isConfigured) throw new Error("O app não está conectado ao servidor.");
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Sua sessão expirou. Entre novamente.");
      const res = await fetch(`${(import.meta.env.VITE_SUPABASE_URL as string).replace(/\/$/, "")}/functions/v1/delete-account`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string },
        body: JSON.stringify({ confirm: "EXCLUIR" }),
      });
      if (!res.ok) throw new Error(res.status === 404 ? "A função de exclusão não está publicada no servidor. Fale com o suporte." : "Não foi possível excluir a conta agora. Tente de novo.");
      await supabase.auth.signOut();
      toast.success("Conta excluída.");
    } catch (e) { toast.error(friendlyError(e)); } finally { setBusy(false); }
  }
  return (
    <Modal open={open} onClose={onClose} title="Excluir conta para sempre" footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button variant="danger" loading={busy} disabled={text !== "EXCLUIR"} onClick={run}>Excluir definitivamente</Button></>}>
      <p className="text-[15px]">Esta ação não pode ser desfeita. Para confirmar, digite <b>EXCLUIR</b>.</p>
      <div className="mt-3"><Input aria-label="Confirmação" value={text} onChange={(e) => setText(e.target.value.toUpperCase())} autoComplete="off" /></div>
      <p className="mt-3 text-sm text-muted">O registro da compra e o direito de acesso ligado ao seu e-mail são mantidos para obrigações legais e para você poder voltar a usar o app com o mesmo e-mail.</p>
    </Modal>
  );
}
