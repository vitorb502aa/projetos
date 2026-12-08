import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ShieldCheck, ShieldOff, History, Plus, Pencil, Trash2, Users, LayoutDashboard, FileText, LifeBuoy, AlertTriangle, RotateCcw } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave, useToday } from "@/hooks/data";
import { useConfirm } from "@/components/feedback";
import { addDays, formatDateTime } from "@/lib/dates";
import { formatBRL } from "@/lib/money";
import { formatPhone, Badge, Button, Card, EmptyState, ErrorState, Field, IconButton, Input, Modal, PageHeader, PhoneInput, Segmented, Select, Spinner, Stat, Textarea, Toggle } from "@/components/ui";
import type { SupportInfo } from "@/hooks/support";

type Tab = "visao" | "usuarias" | "conteudo" | "suporte";

export default function Admin() {
  const [tab, setTab] = useState<Tab>("visao");
  return (
    <div>
      <PageHeader title="Administração" subtitle="Acessos, conteúdo compartilhado e integrações. Ações sensíveis ficam registradas." />
      <div className="mb-5"><Segmented label="Seção" value={tab} onChange={setTab} options={[
        { value: "visao", label: "Visão geral", icon: <LayoutDashboard className="h-4 w-4" /> },
        { value: "usuarias", label: "Usuárias e acessos", icon: <Users className="h-4 w-4" /> },
        { value: "conteudo", label: "Conteúdo", icon: <FileText className="h-4 w-4" /> },
        { value: "suporte", label: "Suporte", icon: <LifeBuoy className="h-4 w-4" /> },
      ]} /></div>
      {tab === "visao" && <Overview />}
      {tab === "usuarias" && <UsersTab />}
      {tab === "conteudo" && <ContentTab />}
      {tab === "suporte" && <SupportTab />}
    </div>
  );
}

type Stats = { accounts: number; new_accounts: number; active_access: number; purchases: number; refunds: number; onboarded: number; published_catalogs: number; orders_total: number; calculations_total: number; webhook_errors: number; last_webhook_at: string | null; signups_by_day: { day: string; count: number }[] };
type WebhookEvent = { id: string; event_key: string; event: string; status: string; error: string | null; received_at: string };

function Overview() {
  const today = useToday();
  const [days, setDays] = useState("30");
  const from = addDays(today, -Number(days) + 1);
  const stats = useQuery({ queryKey: ["admin_stats", from, today], queryFn: async () => must(supabase.rpc("admin_stats", { p_from: from, p_to: today })) as Promise<Stats> });
  const events = useQuery({ queryKey: ["webhook_events"], queryFn: async () => must(supabase.from("webhook_events").select("id,event_key,event,status,error,received_at").order("received_at", { ascending: false }).limit(30)) as Promise<WebhookEvent[]> });
  const s = stats.data;
  const statusTone = { processed: "sage", ignored: "neutral", error: "danger", received: "amber" } as const;
  return (
    <div className="space-y-5">
      <div className="max-w-xs"><Field label="Período" htmlFor="ad-p"><Select id="ad-p" value={days} onChange={(e) => setDays(e.target.value)}><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="365">Últimos 12 meses</option></Select></Field></div>
      {stats.isLoading ? <Spinner /> : stats.error ? <ErrorState error={friendlyError(stats.error)} onRetry={() => stats.refetch()} /> : s && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Contas criadas (total)" value={s.accounts} />
          <Stat label="Novas contas no período" value={s.new_accounts} tone="rose" />
          <Stat label="Acessos ativos" value={s.active_access} tone="sage" />
          <Stat label="Compras confirmadas" value={s.purchases} hint="No período" />
          <Stat label="Reembolsos e contestações" value={s.refunds} hint="No período" tone={s.refunds ? "amber" : "neutral"} />
          <Stat label="Concluíram o primeiro acesso" value={s.onboarded} />
          <Stat label="Catálogos publicados" value={s.published_catalogs} />
          <Stat label="Encomendas / cálculos" value={`${s.orders_total} / ${s.calculations_total}`} hint="Total geral, sem dados individuais" />
        </div>
      )}
      <Card>
        <h2 className="mb-1 text-lg font-extrabold">Integração de pagamento (Cakto)</h2>
        <p className="mb-3 text-sm text-muted">O segredo do webhook e os IDs de produto ficam somente no servidor. Aqui você vê se os avisos estão chegando.</p>
        <div className="mb-3 flex flex-wrap gap-2">
          <Badge tone={s?.last_webhook_at ? "sage" : "amber"}>{s?.last_webhook_at ? `Último aviso: ${formatDateTime(s.last_webhook_at)}` : "Nenhum aviso recebido ainda"}</Badge>
          {!!s?.webhook_errors && <Badge tone="danger">{s.webhook_errors} com erro</Badge>}
        </div>
        {events.isLoading ? <Spinner /> : events.error ? <ErrorState error={friendlyError(events.error)} /> : !events.data?.length ? <p className="text-sm text-muted">Sem eventos. Depois de configurar o webhook na Cakto, use o envio de teste da própria plataforma.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead><tr className="text-muted"><th className="py-2 pr-3">Recebido</th><th className="pr-3">Evento</th><th className="pr-3">Situação</th><th>Detalhe</th></tr></thead>
              <tbody>{events.data.map((e) => (
                <tr key={e.id} className="border-t border-line"><td className="py-2 pr-3 tabular">{formatDateTime(e.received_at)}</td><td className="pr-3">{e.event}</td><td className="pr-3"><Badge tone={statusTone[e.status as keyof typeof statusTone] ?? "neutral"}>{e.status}</Badge></td><td className="text-muted">{e.error ?? ""}</td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

type UserRow = { email: string; full_name: string | null; atelier_name: string | null; account_created_at: string | null; has_account: boolean; entitlement_status: "active" | "revoked" | null; entitlement_source: string | null; granted_at: string | null; revoked_at: string | null; revoke_reason: string | null; is_admin: boolean };
type HistoryData = { logs: { action: string; details: Record<string, unknown> | null; created_at: string; actor: string | null }[]; transactions: { order: string; event: string; status: string | null; amount_cents: number | null; occurred_at: string }[] };
const ACTIONS: Record<string, string> = { "access.grant": "Acesso liberado manualmente", "access.reactivate": "Acesso reativado", "access.revoke": "Acesso revogado", "cakto.purchase_approved": "Compra aprovada (Cakto)", "cakto.refund": "Reembolso (Cakto)", "cakto.chargeback": "Chargeback (Cakto)", "cakto.refund_requested": "Reembolso solicitado (Cakto)" };

function UsersTab() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [grant, setGrant] = useState<{ email: string; notes: string } | null>(null);
  const [revoke, setRevoke] = useState<{ email: string; reason: string } | null>(null);
  const [hist, setHist] = useState<string | null>(null);
  const users = useQuery({ queryKey: ["admin_users", term], queryFn: async () => must(supabase.rpc("admin_search_users", { p_query: term })) as Promise<UserRow[]> });
  const history = useQuery({ queryKey: ["admin_history", hist], enabled: !!hist, queryFn: async () => must(supabase.rpc("admin_access_history", { p_email: hist })) as Promise<HistoryData> });
  const doGrant = useSave(async (g: { email: string; notes: string }) => must(supabase.rpc("admin_grant_access", { p_email: g.email, p_notes: g.notes || null })), { invalidate: [["admin_users"], ["admin_stats"], ["admin_history"]], success: "Acesso liberado.", onSuccess: () => setGrant(null) });
  const doRevoke = useSave(async (r: { email: string; reason: string }) => must(supabase.rpc("admin_revoke_access", { p_email: r.email, p_reason: r.reason })), { invalidate: [["admin_users"], ["admin_stats"], ["admin_history"]], success: "Acesso revogado.", onSuccess: () => setRevoke(null) });
  const validEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.trim());

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }}>
        <div className="relative min-w-[220px] flex-1"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar por e-mail" className="pl-10" type="search" placeholder="Pesquisar por e-mail" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Button type="submit" variant="secondary">Pesquisar</Button>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setGrant({ email: validEmail(q) ? q.trim() : "", notes: "" })}>Liberar acesso</Button>
      </form>
      {users.isLoading ? <Spinner /> : users.error ? <ErrorState error={friendlyError(users.error)} onRetry={() => users.refetch()} /> : !users.data?.length ? <EmptyState title="Ninguém encontrado">Você pode liberar acesso para um e-mail mesmo antes de a pessoa criar a conta.</EmptyState> : (
        <ul className="space-y-2">
          {users.data.map((u) => (
            <li key={u.email} className="card flex flex-wrap items-center gap-3 p-3">
              <div className="min-w-[200px] flex-1">
                <p className="break-all font-bold">{u.email}{u.is_admin && <Badge tone="lavender" className="ml-2">admin</Badge>}</p>
                <p className="text-sm text-muted">{[u.full_name, u.atelier_name].filter(Boolean).join(" • ") || (u.has_account ? "Sem nome" : "Ainda não criou a conta")}{u.account_created_at && ` • conta desde ${formatDateTime(u.account_created_at)}`}</p>
                {u.revoke_reason && <p className="text-sm text-danger">Motivo: {u.revoke_reason}</p>}
              </div>
              <Badge tone={u.entitlement_status === "active" ? "sage" : u.entitlement_status === "revoked" ? "danger" : "neutral"}>{u.entitlement_status === "active" ? `Acesso ativo (${u.entitlement_source === "manual" ? "manual" : "compra"})` : u.entitlement_status === "revoked" ? "Acesso revogado" : "Sem acesso"}</Badge>
              <div className="flex gap-1">
                {u.entitlement_status === "active"
                  ? <Button size="sm" variant="secondary" icon={<ShieldOff className="h-4 w-4" />} onClick={() => setRevoke({ email: u.email, reason: "" })}>Revogar</Button>
                  : <Button size="sm" variant="sage" icon={u.entitlement_status === "revoked" ? <RotateCcw className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />} onClick={() => setGrant({ email: u.email, notes: "" })}>{u.entitlement_status === "revoked" ? "Reativar" : "Liberar"}</Button>}
                <IconButton label="Histórico" onClick={() => setHist(u.email)}><History className="h-4 w-4" /></IconButton>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!grant} onClose={() => setGrant(null)} title="Liberar acesso" footer={<><Button variant="secondary" onClick={() => setGrant(null)}>Cancelar</Button><Button loading={doGrant.isPending} disabled={!grant || !validEmail(grant.email)} onClick={() => grant && doGrant.mutate(grant)}>Liberar acesso</Button></>}>
        {grant && <div className="space-y-4">
          <Field label="E-mail" htmlFor="gr-e" hint="A pessoa entra com este e-mail. O e-mail precisa estar confirmado para o acesso valer."><Input id="gr-e" type="email" value={grant.email} onChange={(e) => setGrant({ ...grant, email: e.target.value })} /></Field>
          <Field label="Observação" htmlFor="gr-n" optional><Textarea id="gr-n" maxLength={500} value={grant.notes} onChange={(e) => setGrant({ ...grant, notes: e.target.value })} placeholder="Ex.: compra confirmada manualmente, pedido 123" /></Field>
        </div>}
      </Modal>
      <Modal open={!!revoke} onClose={() => setRevoke(null)} title="Revogar acesso" footer={<><Button variant="secondary" onClick={() => setRevoke(null)}>Cancelar</Button><Button variant="danger" loading={doRevoke.isPending} disabled={!revoke?.reason.trim()} onClick={() => revoke && doRevoke.mutate(revoke)}>Revogar acesso</Button></>}>
        {revoke && <div className="space-y-3">
          <p className="text-[15px]"><b>{revoke.email}</b> deixará de entrar no app. Os dados dela continuam guardados e voltam se o acesso for reativado.</p>
          <Field label="Motivo" htmlFor="rv-r"><Input id="rv-r" maxLength={300} value={revoke.reason} onChange={(e) => setRevoke({ ...revoke, reason: e.target.value })} /></Field>
        </div>}
      </Modal>
      <Modal open={!!hist} onClose={() => setHist(null)} title={`Histórico de ${hist ?? ""}`} wide>
        {history.isLoading ? <Spinner /> : history.error ? <ErrorState error={friendlyError(history.error)} /> : history.data && (
          <div className="space-y-5">
            <section><h3 className="mb-2 font-extrabold">Liberações e alterações</h3>
              {!history.data.logs.length ? <p className="text-sm text-muted">Nenhum registro.</p> : <ul className="space-y-1.5 text-sm">{history.data.logs.map((l, i) => <li key={i} className="rounded-xl bg-white p-2"><b>{ACTIONS[l.action] ?? l.action}</b> • {formatDateTime(l.created_at)}{l.actor ? ` • por ${l.actor}` : " • automático"}{l.details && (l.details.reason || l.details.notes) ? <span className="block text-muted">{String(l.details.reason ?? l.details.notes)}</span> : null}</li>)}</ul>}
            </section>
            <section><h3 className="mb-2 font-extrabold">Transações recebidas</h3>
              {!history.data.transactions.length ? <p className="text-sm text-muted">Nenhuma transação.</p> : <ul className="space-y-1.5 text-sm">{history.data.transactions.map((t, i) => <li key={i} className="rounded-xl bg-white p-2"><b>{ACTIONS[`cakto.${t.event}`] ?? t.event}</b> • pedido {t.order} • {t.amount_cents != null ? formatBRL(t.amount_cents) : "valor não informado"} • {formatDateTime(t.occurred_at)}</li>)}</ul>}
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
}

type Kind = "marketing_templates" | "color_palettes" | "help_articles" | "announcements";
const KINDS: { value: Kind; label: string }[] = [{ value: "marketing_templates", label: "Mensagens" }, { value: "color_palettes", label: "Paletas" }, { value: "help_articles", label: "Ajuda" }, { value: "announcements", label: "Avisos" }];
type Row = { id?: string; active: boolean; title?: string; body?: string; purpose?: string; name?: string; category?: string; colors?: string[]; theme?: string | null; tips?: string | null; position?: number };
const emptyRow = (k: Kind): Row => k === "color_palettes" ? { active: true, name: "", category: "", colors: ["#FFFAF7", "#F5E3E7", "#B97880", "#78947C", "#3D3532"], theme: "", tips: "" } : k === "marketing_templates" ? { active: true, purpose: "", title: "", body: "" } : k === "help_articles" ? { active: true, title: "", body: "", position: 0 } : { active: true, title: "", body: "" };

function ContentTab() {
  const [kind, setKind] = useState<Kind>("marketing_templates");
  const [edit, setEdit] = useState<Row | null>(null);
  const confirm = useConfirm();
  const list = useQuery({ queryKey: ["admin_content", kind], queryFn: async () => must(supabase.from(kind).select("*").order(kind === "help_articles" ? "position" : "created_at", { ascending: kind === "help_articles" })) as Promise<Row[]> });
  const inv = [["admin_content", kind], [kind]];
  const save = useSave(async (r: Row) => {
    const { id, ...row } = r;
    const clean = Object.fromEntries(Object.entries(row).filter(([k]) => !["created_at", "created_by"].includes(k)));
    return id ? must(supabase.from(kind).update(clean).eq("id", id)) : must(supabase.from(kind).insert(clean));
  }, { invalidate: inv, success: "Conteúdo salvo.", onSuccess: () => setEdit(null) });
  const toggle = useSave(async (r: Row) => must(supabase.from(kind).update({ active: !r.active }).eq("id", r.id!)), { invalidate: inv });
  const remove = useSave(async (r: Row) => must(supabase.from(kind).delete().eq("id", r.id!)), { invalidate: inv, success: "Conteúdo excluído." });
  const valid = useMemo(() => {
    if (!edit) return false;
    if (kind === "color_palettes") return !!edit.name?.trim() && !!edit.category?.trim() && edit.colors?.length === 5 && edit.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c));
    if (kind === "marketing_templates") return !!edit.purpose?.trim() && !!edit.title?.trim() && !!edit.body?.trim();
    return !!edit.title?.trim() && !!edit.body?.trim();
  }, [edit, kind]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented label="Tipo de conteúdo" value={kind} onChange={(k) => { setKind(k); setEdit(null); }} options={KINDS} />
        <Button className="ml-auto" icon={<Plus className="h-4 w-4" />} onClick={() => setEdit(emptyRow(kind))}>Adicionar</Button>
      </div>
      <p className="text-sm text-muted">{{ marketing_templates: "Somam-se às 62 mensagens prontas do app, na aba Mensagens prontas.", color_palettes: "Somam-se às paletas do app para todas as usuárias.", help_articles: "Aparecem no fim da Central de ajuda.", announcements: "Aparecem no topo do app para todas as usuárias com acesso (até 3 avisos ativos)." }[kind]}</p>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorState error={friendlyError(list.error)} onRetry={() => list.refetch()} /> : !list.data?.length ? <EmptyState title="Nada cadastrado ainda" /> : (
        <ul className="space-y-2">
          {list.data.map((r) => (
            <li key={r.id} className="card flex flex-wrap items-center gap-3 p-3">
              {r.colors && <span className="flex h-8 overflow-hidden rounded-lg border border-line">{r.colors.map((c, i) => <span key={i} className="w-6" style={{ background: c }} />)}</span>}
              <div className="min-w-[200px] flex-1"><p className="font-bold">{r.title ?? r.name}</p><p className="line-clamp-2 text-sm text-muted">{r.purpose ?? r.category ?? ""}{r.body ? ` ${r.body}` : ""}</p></div>
              <Badge tone={r.active ? "sage" : "neutral"}>{r.active ? "Ativo" : "Inativo"}</Badge>
              <Button size="sm" variant="ghost" onClick={() => toggle.mutate(r)}>{r.active ? "Desativar" : "Ativar"}</Button>
              <IconButton label="Editar" onClick={() => setEdit({ ...r })}><Pencil className="h-4 w-4" /></IconButton>
              <IconButton label="Excluir" onClick={async () => { if (await confirm({ title: "Excluir conteúdo?", message: r.title ?? r.name ?? "", confirmLabel: "Excluir", danger: true })) remove.mutate(r); }}><Trash2 className="h-4 w-4" /></IconButton>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Editar conteúdo" : "Novo conteúdo"} wide footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancelar</Button><Button loading={save.isPending} disabled={!valid} onClick={() => edit && save.mutate(edit)}>Salvar</Button></>}>
        {edit && (
          <div className="space-y-4">
            {kind === "color_palettes" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nome" htmlFor="cp-n"><Input id="cp-n" maxLength={80} value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
                  <Field label="Categoria" htmlFor="cp-c"><Input id="cp-c" maxLength={40} value={edit.category ?? ""} onChange={(e) => setEdit({ ...edit, category: e.target.value })} placeholder="Ex.: Maternidade" /></Field>
                </div>
                <div><p className="mb-1.5 text-sm font-bold">Cinco cores</p><div className="flex flex-wrap gap-2">{(edit.colors ?? []).map((c, i) => (
                  <label key={i} className="flex items-center gap-1 rounded-xl border border-line bg-white p-1.5"><input type="color" aria-label={`Cor ${i + 1}`} className="h-9 w-9 cursor-pointer" value={c} onChange={(e) => setEdit({ ...edit, colors: edit.colors!.map((x, j) => (j === i ? e.target.value.toUpperCase() : x)) })} /><span className="font-mono text-xs">{c}</span></label>
                ))}</div></div>
                <Field label="Tema sugerido" htmlFor="cp-t" optional><Input id="cp-t" maxLength={200} value={edit.theme ?? ""} onChange={(e) => setEdit({ ...edit, theme: e.target.value })} /></Field>
                <Field label="Dica de uso" htmlFor="cp-d" optional><Textarea id="cp-d" maxLength={500} value={edit.tips ?? ""} onChange={(e) => setEdit({ ...edit, tips: e.target.value })} /></Field>
              </>
            ) : (
              <>
                {kind === "marketing_templates" && <Field label="Finalidade" htmlFor="ct-p" hint="Agrupa a mensagem no filtro. Ex.: Pós-venda"><Input id="ct-p" maxLength={40} value={edit.purpose ?? ""} onChange={(e) => setEdit({ ...edit, purpose: e.target.value })} /></Field>}
                <Field label="Título" htmlFor="ct-t"><Input id="ct-t" maxLength={kind === "marketing_templates" ? 120 : 160} value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
                <Field label="Texto" htmlFor="ct-b" hint={kind === "marketing_templates" ? "Marcadores disponíveis: {cliente} {produto} {atelie} {prazo} {valor} {link} {data}" : undefined}><Textarea id="ct-b" rows={kind === "help_articles" ? 10 : 5} maxLength={kind === "help_articles" ? 8000 : kind === "announcements" ? 2000 : 3000} value={edit.body ?? ""} onChange={(e) => setEdit({ ...edit, body: e.target.value })} /></Field>
                {kind === "help_articles" && <Field label="Ordem" htmlFor="ct-o"><Input id="ct-o" type="number" value={edit.position ?? 0} onChange={(e) => setEdit({ ...edit, position: Number(e.target.value) || 0 })} /></Field>}
              </>
            )}
            <Toggle label="Ativo" description="Conteúdo inativo fica guardado, mas não aparece para as usuárias." checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} />
          </div>
        )}
      </Modal>
    </div>
  );
}

function SupportTab() {
  const q = useQuery({ queryKey: ["app_settings", "support"], queryFn: async () => ((await must(supabase.from("app_settings").select("value").eq("key", "support").single())) as { value: SupportInfo }).value });
  const [d, setD] = useState<SupportInfo | null>(null);
  const v = d ?? q.data ?? {};
  const save = useSave(async (x: SupportInfo) => must(supabase.rpc("admin_set_support", { p_value: { email: x.email?.trim() || null, whatsapp: x.whatsapp?.replace(/\D/g, "") || null, hours: x.hours?.trim() || null, message: x.message?.trim() || null } })), { invalidate: [["app_settings"]], success: "Informações de suporte salvas.", onSuccess: () => setD(null) });
  const emailBad = !!v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email.trim());
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState error={friendlyError(q.error)} onRetry={() => q.refetch()} />;
  return (
    <Card className="max-w-2xl">
      <h2 className="mb-1 text-lg font-extrabold">Canal de suporte</h2>
      <p className="mb-4 text-sm text-muted">Exibido no Perfil, na Central de ajuda e nas telas de acesso. Use apenas contatos reais. Campos vazios ficam ocultos.</p>
      <div className="grid gap-4">
        <Field label="E-mail de suporte" htmlFor="sp-e" error={emailBad ? "E-mail inválido." : undefined}><Input id="sp-e" type="email" value={v.email ?? ""} onChange={(e) => setD({ ...v, email: e.target.value })} /></Field>
        <Field label="WhatsApp de suporte" htmlFor="sp-w" hint={v.whatsapp ? formatPhone(v.whatsapp) : undefined}><PhoneInput id="sp-w" value={v.whatsapp ?? ""} onChange={(x) => setD({ ...v, whatsapp: x })} /></Field>
        <Field label="Horário de atendimento" htmlFor="sp-h" optional><Input id="sp-h" maxLength={120} value={v.hours ?? ""} onChange={(e) => setD({ ...v, hours: e.target.value })} placeholder="Ex.: segunda a sexta, 9h às 17h" /></Field>
        <Field label="Mensagem complementar" htmlFor="sp-m" optional><Textarea id="sp-m" maxLength={500} value={v.message ?? ""} onChange={(e) => setD({ ...v, message: e.target.value })} /></Field>
        <Button loading={save.isPending} disabled={emailBad || !d} onClick={() => save.mutate(v)}>Salvar suporte</Button>
        {!v.email && !v.whatsapp && <p className="flex items-center gap-2 text-sm text-amber"><AlertTriangle className="h-4 w-4" />Sem contato configurado, as usuárias veem "suporte ainda não configurado".</p>}
      </div>
    </Card>
  );
}
