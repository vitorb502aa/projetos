import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Copy, Trash2, FileDown, Share2, ClipboardCheck, Send, CheckCircle2, XCircle, Clock, MessageCircle } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave, useToday } from "@/hooks/data";
import { useProfile } from "@/hooks/auth";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, ErrorState, PageHeader, Spinner, formatPhone } from "@/components/ui";
import { getBudget } from "@/services/budgets";
import { atelierInfo } from "@/services/profile";
import { budgetPDF } from "@/lib/pdf";
import { BUDGET_STATUS } from "@/lib/labels";
import { formatBRL } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { copyText, downloadBlob, shareOrDownload, waLink } from "@/lib/whatsapp";
import type { BudgetStatus } from "@/types/db";

export default function BudgetDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const today = useToday();
  const { data: profile } = useProfile();
  const q = useQuery({ queryKey: ["budget", id], queryFn: () => getBudget(id!) });
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const setStatus = useSave(async (status: BudgetStatus) => must(supabase.from("budgets").update({ status }).eq("id", id!)), {
    invalidate: [["budget", id], ["budgets"]], success: (r) => (r ? "Status atualizado." : "Status atualizado."),
  });
  const convert = useSave(async () => must(supabase.rpc("convert_budget_to_order", { p_budget: id })) as Promise<string>, {
    invalidate: [["budget", id], ["budgets"], ["orders"], ["dashboard"]], success: "Encomenda criada a partir do orçamento.", onSuccess: (orderId) => nav(`/encomendas/${orderId}`),
  });

  const b = q.data;
  async function makePdf() {
    if (!b) throw new Error("Orçamento não carregado.");
    return budgetPDF(atelierInfo(profile), { ...b, items: (b.budget_items ?? []).sort((x, y) => x.position - y.position) });
  }
  useEffect(() => () => { if (pdfUrl) URL.revokeObjectURL(pdfUrl); }, [pdfUrl]);

  if (q.isLoading) return <Spinner />;
  if (q.error || !b) return <ErrorState error={friendlyError(q.error)} />;
  const items = (b.budget_items ?? []).sort((x, y) => x.position - y.position);
  const num = String(b.number).padStart(4, "0");
  const first = b.customer_name.split(" ")[0];
  const message = `Olá, ${first}! Segue o orçamento nº ${num} do ${profile?.atelier_name || "ateliê"}:\n\n${items.map((i) => `• ${i.quantity}× ${i.name} — ${formatBRL(i.quantity * i.unit_price_cents)}`).join("\n")}\n\nTotal: ${formatBRL(b.total_cents)}${b.deposit_cents ? `\nEntrada: ${formatBRL(b.deposit_cents)}` : ""}${b.production_days ? `\nPrazo de produção: ${b.production_days} dias` : ""}${b.valid_until ? `\nVálido até ${formatDate(b.valid_until)}` : ""}\n\nFico à disposição para qualquer ajuste!`;
  const expired = b.valid_until && b.valid_until < today && ["rascunho", "enviado"].includes(b.status);

  return (
    <div>
      <PageHeader title={`Orçamento nº ${num}`} back="/orcamentos" subtitle={`${b.customer_name}${b.customer_phone ? ` • ${formatPhone(b.customer_phone)}` : ""}`}
        actions={!b.order_id && <Button variant="secondary" icon={<Pencil className="h-4 w-4" />} onClick={() => nav(`/orcamentos/${b.id}/editar`)}>Editar</Button>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap gap-1.5"><Badge tone={BUDGET_STATUS[b.status].tone} className="text-sm">{BUDGET_STATUS[b.status].label}</Badge>{expired && <Badge tone="amber">Validade vencida em {formatDate(b.valid_until)}</Badge>}</div>
            <ul className="mt-3 divide-y divide-line">{items.map((i, k) => <li key={k} className="flex justify-between gap-3 py-2.5 text-[15px]"><span>{i.quantity}× {i.name}</span><span className="font-bold tabular">{formatBRL(i.quantity * i.unit_price_cents)}</span></li>)}</ul>
            <dl className="mt-2 space-y-1 border-t border-line pt-2 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular">{formatBRL(b.subtotal_cents)}</dd></div>
              {b.discount_cents > 0 && <div className="flex justify-between"><dt className="text-muted">Desconto</dt><dd className="tabular">- {formatBRL(b.discount_cents)}</dd></div>}
              {b.shipping_cents > 0 && <div className="flex justify-between"><dt className="text-muted">Frete</dt><dd className="tabular">{formatBRL(b.shipping_cents)}</dd></div>}
              <div className="flex justify-between text-lg font-extrabold text-rose-ink"><dt>Total</dt><dd className="tabular">{formatBRL(b.total_cents)}</dd></div>
              {b.deposit_cents > 0 && <><div className="flex justify-between"><dt className="text-muted">Entrada</dt><dd className="tabular">{formatBRL(b.deposit_cents)}</dd></div><div className="flex justify-between"><dt className="text-muted">Saldo restante</dt><dd className="tabular">{formatBRL(Math.max(b.total_cents - b.deposit_cents, 0))}</dd></div></>}
            </dl>
            <div className="mt-3 space-y-1 text-[15px] text-muted">
              <p>Emitido em {formatDate(b.issue_date)}{b.valid_until ? ` • válido até ${formatDate(b.valid_until)}` : ""}{b.production_days ? ` • produção em ${b.production_days} dias` : ""}</p>
              {b.payment_terms && <p><strong className="text-ink">Condições:</strong> {b.payment_terms}</p>}
              {b.notes && <p className="whitespace-pre-line"><strong className="text-ink">Observações:</strong> {b.notes}</p>}
            </div>
          </Card>
          {pdfUrl && <Card className="p-2"><iframe title="Prévia do PDF" src={pdfUrl} className="h-[70vh] w-full rounded-xl" /></Card>}
        </div>
        <aside className="space-y-4">
          <Card className="grid gap-2">
            <h2 className="text-lg font-extrabold">Enviar</h2>
            <Button icon={<FileDown className="h-4 w-4" />} loading={busy} onClick={async () => { setBusy(true); try { downloadBlob(await makePdf(), `orcamento-${num}.pdf`); } catch (e) { toast.error(friendlyError(e)); } finally { setBusy(false); } }}>Baixar PDF</Button>
            <Button variant="secondary" icon={<Share2 className="h-4 w-4" />} onClick={async () => { try { const r = await shareOrDownload(await makePdf(), `orcamento-${num}.pdf`, `Orçamento ${num}`); if (r === "downloaded") toast.success("Seu aparelho não compartilha arquivos direto: o PDF foi baixado."); } catch (e) { toast.error(friendlyError(e)); } }}>Compartilhar PDF</Button>
            <Button variant="secondary" onClick={async () => { try { const blob = await makePdf(); if (pdfUrl) URL.revokeObjectURL(pdfUrl); setPdfUrl(URL.createObjectURL(blob)); } catch (e) { toast.error(friendlyError(e)); } }}>Visualizar PDF</Button>
            <Button variant="secondary" icon={<ClipboardCheck className="h-4 w-4" />} onClick={async () => { if (await copyText(message)) toast.success("Mensagem copiada. Cole no WhatsApp."); }}>Copiar mensagem</Button>
            <a href={waLink(b.customer_phone, message)} target="_blank" rel="noopener noreferrer" className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sage-deep font-bold text-white"><MessageCircle className="h-4 w-4" />Abrir no WhatsApp</a>
          </Card>
          <Card className="grid gap-2">
            <h2 className="text-lg font-extrabold">Status</h2>
            {b.order_id ? (
              <p className="text-[15px]">Este orçamento virou a <Link to={`/encomendas/${b.order_id}`} className="font-bold text-rose-deep underline">encomenda</Link>.</p>
            ) : (
              <>
                {b.status !== "enviado" && <Button variant="secondary" icon={<Send className="h-4 w-4" />} onClick={() => setStatus.mutate("enviado")}>Marcar como enviado</Button>}
                {b.status !== "aprovado" && <Button variant="sage" icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => setStatus.mutate("aprovado")}>Marcar como aprovado</Button>}
                {b.status !== "recusado" && <Button variant="secondary" icon={<XCircle className="h-4 w-4" />} onClick={() => setStatus.mutate("recusado")}>Marcar como recusado</Button>}
                {b.status !== "expirado" && <Button variant="secondary" icon={<Clock className="h-4 w-4" />} onClick={() => setStatus.mutate("expirado")}>Marcar como expirado</Button>}
                {b.status === "aprovado" && <Button size="lg" loading={convert.isPending} onClick={async () => { if (await confirm({ title: "Converter em encomenda?", message: "Os dados da cliente, os produtos, os preços e as condições vão para uma nova encomenda. Cada orçamento só pode virar uma encomenda.", confirmLabel: "Converter" })) convert.mutate(undefined); }}>Converter em encomenda</Button>}
              </>
            )}
          </Card>
          <Card className="grid gap-2">
            <Button variant="ghost" icon={<Copy className="h-4 w-4" />} onClick={() => nav(`/orcamentos/novo?duplicar=${b.id}`)}>Duplicar</Button>
            <Button variant="ghost" className="text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={async () => {
              if (!(await confirm({ title: "Excluir orçamento?", message: b.order_id ? "A encomenda criada a partir dele continua existindo." : "Esta ação não pode ser desfeita.", confirmLabel: "Excluir", danger: true }))) return;
              const { error } = await supabase.from("budgets").delete().eq("id", b.id);
              if (error) return toast.error(friendlyError(error));
              qc.invalidateQueries({ queryKey: ["budgets"] }); toast.success("Orçamento excluído."); nav("/orcamentos");
            }}>Excluir</Button>
          </Card>
        </aside>
      </div>
    </div>
  );
}
