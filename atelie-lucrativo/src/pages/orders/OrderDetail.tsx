import { TASK_KINDS } from "@/lib/labels";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Copy, Archive, Ban, Plus, Trash2, Receipt, MessageCircle, PackageMinus, CalendarPlus, Undo2, History } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave, useToday } from "@/hooks/data";
import { useProfile } from "@/hooks/auth";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, ErrorState, Field, Input, Modal, MoneyInput, PageHeader, Select, Spinner, Textarea, formatPhone } from "@/components/ui";
import { PrivateImages } from "@/components/PrivateImages";
import { DueBadge } from "./Orders";
import { ORDER_SELECT } from "@/services/orders";
import { atelierInfo } from "@/services/profile";
import { PAYMENT_METHODS, PAYMENT_STATUS, PRODUCTION_ORDER, PRODUCTION_STATUS } from "@/lib/labels";
import { formatBRL } from "@/lib/money";
import { formatDate, formatDateTime } from "@/lib/dates";
import { receiptPDF } from "@/lib/pdf";
import { shareOrDownload, waLink } from "@/lib/whatsapp";
import { paletteByKey } from "@/data/palettes";
import type { Order, OrderHistory, OrderPayment, ProductionStatus } from "@/types/db";

export default function OrderDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const today = useToday();
  const { data: profile } = useProfile();
  const [payModal, setPayModal] = useState<Partial<OrderPayment> | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [taskModal, setTaskModal] = useState(false);

  const order = useQuery({ queryKey: ["order", id], queryFn: async () => must(supabase.from("orders").select(ORDER_SELECT).eq("id", id!).single()) as Promise<Order> });
  const payments = useQuery({ queryKey: ["order_payments", id], queryFn: async () => must(supabase.from("order_payments").select("*").eq("order_id", id!).order("paid_at").order("created_at")) as Promise<OrderPayment[]> });
  const history = useQuery({ queryKey: ["order_history", id], enabled: showHistory, queryFn: async () => must(supabase.from("order_status_history").select("*").eq("order_id", id!).order("changed_at", { ascending: false })) as Promise<OrderHistory[]> });
  const hasMaterials = useQuery({ queryKey: ["order_has_materials", id], enabled: !!order.data, queryFn: async () => {
    const pids = (order.data?.order_items ?? []).map((i) => i.product_id).filter(Boolean) as string[];
    if (!pids.length) return false;
    const { count } = await supabase.from("product_materials").select("id", { count: "exact", head: true }).in("product_id", pids);
    return (count ?? 0) > 0;
  } });

  const refresh = () => {
    for (const k of [["order", id], ["order_payments", id], ["order_history", id], ["orders"], ["dashboard"], ["finance"], ["materials"]]) qc.invalidateQueries({ queryKey: k });
  };
  const update = useSave(async (patch: Partial<Order>) => must(supabase.from("orders").update(patch).eq("id", id!)), { onSuccess: refresh, success: "Encomenda atualizada." });
  const consume = useSave(async () => must(supabase.rpc("consume_order_materials", { p_order: id })), { onSuccess: refresh, success: (n) => `Baixa registrada em ${n} material(is).` });

  if (order.isLoading) return <Spinner />;
  if (order.error || !order.data) return <ErrorState error={friendlyError(order.error)} />;
  const o = order.data;
  const balance = Math.max(o.total_cents - o.paid_cents, 0);
  const palette = paletteByKey(o.palette_key);
  const firstName = o.customer_name.split(" ")[0];
  const atelier = profile?.atelier_name || "nosso ateliê";
  const msgs = [
    { label: "Confirmar encomenda", text: `Olá, ${firstName}! Sua encomenda #${o.number} no ${atelier} está confirmada. ${o.due_date ? `A previsão de entrega é ${formatDate(o.due_date)}. ` : ""}Total: ${formatBRL(o.total_cents)}${o.deposit_cents ? `, com entrada de ${formatBRL(o.deposit_cents)}` : ""}. Qualquer dúvida, é só me chamar!` },
    { label: "Lembrar pagamento", text: `Oi, ${firstName}! Passando para lembrar do saldo de ${formatBRL(balance)} da encomenda #${o.number}. Quando puder, me envie o comprovante por aqui. Obrigada!` },
    { label: "Avisar que está pronto", text: `${firstName}, sua encomenda #${o.number} está pronta! Vamos combinar a entrega?${balance ? ` O saldo a pagar é ${formatBRL(balance)}.` : ""}` },
    { label: "Pós-venda", text: `Oi, ${firstName}! Espero que tenha gostado da sua peça. Se puder, me conte o que achou: sua opinião me ajuda muito. Obrigada pela confiança!` },
  ];

  return (
    <div>
      <PageHeader title={`Encomenda #${o.number}`} back="/encomendas" subtitle={`${o.customer_name}${o.customer_phone ? ` • ${formatPhone(o.customer_phone)}` : ""} • pedido em ${formatDate(o.order_date)}`}
        actions={<Button variant="secondary" icon={<Pencil className="h-4 w-4" />} onClick={() => nav(`/encomendas/${o.id}/editar`)}>Editar</Button>} />
      {o.archived_at && <p className="mb-4 rounded-xl bg-sand px-4 py-2 text-[15px] font-semibold">Esta encomenda está arquivada.</p>}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card>
            <div className="flex flex-wrap gap-2"><DueBadge o={o} today={today} alert={profile?.delivery_alert_days ?? 3} /></div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Produção" htmlFor="od-prod">
                <Select id="od-prod" value={o.production_status} onChange={(e) => update.mutate({ production_status: e.target.value as ProductionStatus })}>{PRODUCTION_ORDER.map((s) => <option key={s} value={s}>{PRODUCTION_STATUS[s].label}</option>)}</Select>
              </Field>
              <div>
                <p className="text-sm font-bold text-cocoa-deep">Pagamento</p>
                <p className="mt-2"><Badge tone={PAYMENT_STATUS[o.payment_status].tone} className="text-sm">{PAYMENT_STATUS[o.payment_status].label}</Badge></p>
                <p className="mt-1 text-xs text-muted">Muda sozinho conforme você registra pagamentos.</p>
              </div>
            </div>
            {hasMaterials.data && (
              <div className="mt-4 rounded-xl bg-linen p-3 text-[15px]">
                {o.materials_consumed_at ? <p className="text-sage-deep">Materiais baixados do estoque em {formatDateTime(o.materials_consumed_at)}.</p> : (
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-muted">Registrar o consumo dos materiais desta encomenda no estoque?</p>
                    <Button size="sm" variant="secondary" icon={<PackageMinus className="h-4 w-4" />} loading={consume.isPending} onClick={async () => { if (await confirm({ title: "Dar baixa nos materiais?", message: "As quantidades ligadas a cada produto serão descontadas do estoque. Isso só pode ser feito uma vez por encomenda.", confirmLabel: "Dar baixa" })) consume.mutate(undefined); }}>Dar baixa</Button>
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="text-lg font-extrabold">Itens</h2>
            <ul className="mt-2 divide-y divide-line">
              {(o.order_items ?? []).sort((a, b) => a.position - b.position).map((i, k) => (
                <li key={k} className="flex justify-between gap-3 py-2.5 text-[15px]"><span>{i.quantity}× {i.name}{i.product_id && <Link to={`/produtos/${i.product_id}`} className="ml-2 text-sm font-bold text-rose-deep">ver produto</Link>}</span><span className="font-bold tabular">{formatBRL(i.quantity * i.unit_price_cents)}</span></li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-line pt-2 text-[15px]">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular">{formatBRL(o.subtotal_cents)}</dd></div>
              {o.discount_cents > 0 && <div className="flex justify-between"><dt className="text-muted">Desconto</dt><dd className="tabular">- {formatBRL(o.discount_cents)}</dd></div>}
              {o.shipping_cents > 0 && <div className="flex justify-between"><dt className="text-muted">Frete</dt><dd className="tabular">{formatBRL(o.shipping_cents)}</dd></div>}
              <div className="flex justify-between text-lg font-extrabold text-rose-ink"><dt>Total</dt><dd className="tabular">{formatBRL(o.total_cents)}</dd></div>
            </dl>
          </Card>

          {(o.theme || o.colors || o.custom_name || o.description || palette || o.reference_paths.length > 0 || o.notes) && (
            <Card className="space-y-2 text-[15px]">
              <h2 className="text-lg font-extrabold">Detalhes</h2>
              {o.theme && <p><strong>Tema:</strong> {o.theme}</p>}
              {o.colors && <p><strong>Cores:</strong> {o.colors}</p>}
              {o.custom_name && <p><strong>Nome personalizado:</strong> {o.custom_name}</p>}
              {palette && <div className="flex items-center gap-2"><strong>Paleta:</strong> {palette.name}<span className="flex">{palette.colors.map((c) => <span key={c} className="h-5 w-5 first:rounded-l last:rounded-r" style={{ background: c }} />)}</span></div>}
              {o.description && <p className="whitespace-pre-line">{o.description}</p>}
              {o.notes && <p className="whitespace-pre-line text-muted"><strong className="text-ink">Observações:</strong> {o.notes}</p>}
              {o.reference_paths.length > 0 && <PrivateImages paths={o.reference_paths} onChange={(p) => update.mutate({ reference_paths: p })} />}
            </Card>
          )}

          <Card>
            <button className="flex min-h-[44px] w-full items-center justify-between text-left text-lg font-extrabold" onClick={() => setShowHistory(!showHistory)} aria-expanded={showHistory}><span className="flex items-center gap-2"><History className="h-5 w-5 text-rose-deep" />Histórico de alterações</span><span className="text-sm text-rose-deep">{showHistory ? "Ocultar" : "Ver"}</span></button>
            {showHistory && (history.isLoading ? <Spinner /> : (
              <ol className="mt-2 space-y-2 border-l-2 border-dashed border-line pl-4 text-[15px]">
                {(history.data ?? []).map((h) => <li key={h.id}><p className="font-semibold">{historyText(h)}</p><p className="text-xs text-muted">{formatDateTime(h.changed_at, profile?.timezone)}</p></li>)}
              </ol>
            ))}
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <h2 className="text-lg font-extrabold">Pagamentos</h2>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-[15px]">
              <div className="rounded-xl bg-sage-mist p-2.5"><dt className="text-sm text-sage-deep">Recebido</dt><dd className="font-extrabold text-sage-deep tabular">{formatBRL(o.paid_cents)}</dd></div>
              <div className="rounded-xl bg-amber-mist p-2.5"><dt className="text-sm text-amber">Saldo restante</dt><dd className="font-extrabold text-amber tabular">{formatBRL(balance)}</dd></div>
            </dl>
            {payments.isLoading ? <Spinner /> : (
              <ul className="mt-3 divide-y divide-line">
                {(payments.data ?? []).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                    <button className="min-h-[44px] flex-1 text-left" onClick={() => setPayModal(p)}>
                      <span className={`block font-bold tabular ${p.kind === "estorno" ? "text-danger" : ""}`}>{p.kind === "estorno" ? "- " : ""}{formatBRL(p.amount_cents)}</span>
                      <span className="text-sm text-muted">{formatDate(p.paid_at)} • {p.kind === "estorno" ? "Estorno" : p.method ?? "Pagamento"}</span>
                    </button>
                    <button aria-label="Excluir pagamento" className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-danger hover:bg-danger-mist" onClick={async () => {
                      if (!(await confirm({ title: "Excluir pagamento?", message: "O lançamento correspondente também sai do financeiro.", confirmLabel: "Excluir", danger: true }))) return;
                      const { error } = await supabase.from("order_payments").delete().eq("id", p.id);
                      if (error) return toast.error(friendlyError(error));
                      toast.success("Pagamento excluído."); refresh();
                    }}><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 grid gap-2">
              <Button icon={<Plus className="h-4 w-4" />} onClick={() => setPayModal({ kind: "pagamento", amount_cents: o.paid_cents === 0 && o.deposit_cents ? o.deposit_cents : balance, paid_at: today, method: o.payment_method })} disabled={o.total_cents === 0}>Registrar pagamento</Button>
              {o.paid_cents > 0 && <Button variant="ghost" size="sm" icon={<Undo2 className="h-4 w-4" />} onClick={() => setPayModal({ kind: "estorno", amount_cents: o.paid_cents, paid_at: today })}>Registrar estorno</Button>}
              {(payments.data ?? []).length > 0 && <Button variant="secondary" size="sm" icon={<Receipt className="h-4 w-4" />} onClick={async () => {
                try {
                  const blob = await receiptPDF(atelierInfo(profile), { orderNumber: o.number, customer: o.customer_name, payments: (payments.data ?? []).map((p) => ({ date: p.paid_at, kind: p.kind, method: p.method, amount_cents: p.amount_cents })), total_cents: o.total_cents, paid_cents: o.paid_cents });
                  await shareOrDownload(blob, `comprovante-encomenda-${o.number}.pdf`, "Comprovante de pagamento");
                } catch (e) { toast.error(friendlyError(e)); }
              }}>Gerar comprovante</Button>}
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-extrabold">Mensagens para a cliente</h2>
            <p className="text-sm text-muted">Abre o WhatsApp com o texto pronto. Nada é enviado sem você tocar em Enviar.</p>
            <div className="mt-2 grid gap-2">
              {msgs.map((m) => <a key={m.label} href={waLink(o.customer_phone, m.text)} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-white px-3 text-[15px] font-bold text-cocoa-deep hover:border-sage"><MessageCircle className="h-4 w-4 text-sage-deep" />{m.label}</a>)}
            </div>
          </Card>

          <Card className="grid gap-2">
            <Button variant="secondary" icon={<CalendarPlus className="h-4 w-4" />} onClick={() => setTaskModal(true)}>Agendar tarefa de produção</Button>
            <Button variant="ghost" icon={<Copy className="h-4 w-4" />} onClick={() => nav(`/encomendas/nova?duplicar=${o.id}`)}>Duplicar encomenda</Button>
            {o.production_status !== "cancelado" && <Button variant="ghost" icon={<Ban className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: "Cancelar encomenda?", message: o.paid_cents > 0 ? `Ela deixa de contar no faturamento. Já foram recebidos ${formatBRL(o.paid_cents)}: se devolver o dinheiro, registre um estorno.` : "Ela deixa de contar no faturamento e nas entregas.", confirmLabel: "Cancelar encomenda", danger: true })) update.mutate({ production_status: "cancelado" }); }}>Cancelar encomenda</Button>}
            <Button variant="ghost" icon={<Archive className="h-4 w-4" />} onClick={() => update.mutate({ archived_at: o.archived_at ? null : new Date().toISOString() })}>{o.archived_at ? "Desarquivar" : "Arquivar"}</Button>
            <Button variant="ghost" className="text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={async () => {
              if (!(await confirm({ title: "Excluir encomenda?", message: "A encomenda, os pagamentos e os lançamentos financeiros ligados a ela serão apagados. Para guardar o registro, prefira Cancelar ou Arquivar.", confirmLabel: "Excluir definitivamente", danger: true }))) return;
              const { error } = await supabase.from("orders").delete().eq("id", o.id);
              if (error) return toast.error(friendlyError(error));
              toast.success("Encomenda excluída."); refresh(); nav("/encomendas");
            }}>Excluir</Button>
          </Card>
        </aside>
      </div>
      {payModal && <PaymentModal orderId={o.id} initial={payModal} onClose={() => setPayModal(null)} onSaved={refresh} />}
      {taskModal && <TaskModal order={o} onClose={() => setTaskModal(false)} />}
    </div>
  );
}

function historyText(h: OrderHistory) {
  const p = (v: string | null) => (v && v in PRODUCTION_STATUS ? PRODUCTION_STATUS[v as ProductionStatus].label : v);
  switch (h.field) {
    case "criada": return "Encomenda criada";
    case "producao": return `Produção: ${p(h.from_value)} → ${p(h.to_value)}`;
    case "pagamento": return `Pagamento: ${PAYMENT_STATUS[h.from_value as keyof typeof PAYMENT_STATUS]?.label ?? h.from_value} → ${PAYMENT_STATUS[h.to_value as keyof typeof PAYMENT_STATUS]?.label ?? h.to_value}`;
    case "prazo": return `Prazo: ${formatDate(h.from_value)} → ${formatDate(h.to_value)}`;
    case "total": return `Total: ${formatBRL(Number(h.from_value))} → ${formatBRL(Number(h.to_value))}`;
    case "arquivo": return h.to_value === "arquivada" ? "Arquivada" : "Desarquivada";
    default: return h.field;
  }
}

function PaymentModal({ orderId, initial, onClose, onSaved }: { orderId: string; initial: Partial<OrderPayment>; onClose: () => void; onSaved: () => void }) {
  const [p, setP] = useState(initial);
  const refund = p.kind === "estorno";
  const save = useSave(async () => {
    if (!(p.amount_cents && p.amount_cents > 0)) throw new Error("Informe um valor maior que zero.");
    const row = { order_id: orderId, kind: p.kind ?? "pagamento", amount_cents: p.amount_cents, paid_at: p.paid_at, method: p.method || null, notes: p.notes || null };
    return p.id ? must(supabase.from("order_payments").update(row).eq("id", p.id)) : must(supabase.from("order_payments").insert(row));
  }, { success: refund ? "Estorno registrado." : "Pagamento registrado. O financeiro foi atualizado.", onSuccess: () => { onSaved(); onClose(); } });
  return (
    <Modal open onClose={onClose} title={p.id ? (refund ? "Editar estorno" : "Editar pagamento") : refund ? "Registrar estorno" : "Registrar pagamento"} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button variant={refund ? "danger" : "primary"} loading={save.isPending} onClick={() => save.mutate(undefined)}>Salvar</Button></>}>
      <div className="space-y-3">
        {refund && <p className="rounded-xl bg-danger-mist px-3 py-2 text-sm text-danger">Use para registrar dinheiro devolvido à cliente. O valor é descontado do total recebido.</p>}
        <Field label="Valor" htmlFor="pay-v"><MoneyInput id="pay-v" value={p.amount_cents} onChange={(c) => setP({ ...p, amount_cents: c })} /></Field>
        <Field label="Data" htmlFor="pay-d"><Input id="pay-d" type="date" value={p.paid_at ?? ""} onChange={(e) => setP({ ...p, paid_at: e.target.value })} /></Field>
        <Field label="Forma de pagamento" optional htmlFor="pay-m"><Select id="pay-m" value={p.method ?? ""} onChange={(e) => setP({ ...p, method: e.target.value })}><option value="">Não informar</option>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</Select></Field>
        <Field label="Observações" optional htmlFor="pay-n"><Textarea id="pay-n" rows={2} value={p.notes ?? ""} onChange={(e) => setP({ ...p, notes: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function TaskModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const today = useToday();
  const [t, setT] = useState({ title: `Encomenda #${order.number}: `, kind: "producao", scheduled_on: order.due_date ?? today });
  const save = useSave(async () => must(supabase.from("calendar_tasks").insert({ ...t, title: t.title.trim(), order_id: order.id })), { invalidate: [["calendar_tasks"]], success: "Tarefa adicionada à agenda.", onSuccess: onClose });
  return (
    <Modal open onClose={onClose} title="Agendar tarefa" footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button loading={save.isPending} onClick={() => save.mutate(undefined)} disabled={t.title.trim().length < 3}>Adicionar à agenda</Button></>}>
      <div className="space-y-3">
        <Field label="Tarefa" htmlFor="tk-t"><Input id="tk-t" value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} /></Field>
        <Field label="Tipo" htmlFor="tk-k"><Select id="tk-k" value={t.kind} onChange={(e) => setT({ ...t, kind: e.target.value })}>{Object.entries(TASK_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        <Field label="Data" htmlFor="tk-d"><Input id="tk-d" type="date" value={t.scheduled_on} onChange={(e) => setT({ ...t, scheduled_on: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}


