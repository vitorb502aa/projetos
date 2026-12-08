import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Pencil, Archive, Trash2, ClipboardPlus, FileText } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave, useToday } from "@/hooks/data";
import { useConfirm, useToast } from "@/components/feedback";
import { Badge, Button, Card, ErrorState, LinkButton, PageHeader, Spinner, Stat, formatPhone } from "@/components/ui";
import { CustomerForm } from "./Customers";
import { formatBRL } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import { PRODUCTION_STATUS, PAYMENT_STATUS } from "@/lib/labels";
import { waLink } from "@/lib/whatsapp";
import type { Customer, Order } from "@/types/db";

export default function CustomerDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const today = useToday();
  const confirm = useConfirm();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const c = useQuery({ queryKey: ["customer", id], queryFn: async () => must(supabase.from("customers").select("*").eq("id", id!).single()) as Promise<Customer> });
  const orders = useQuery({ queryKey: ["orders", "customer", id], queryFn: async () => must(supabase.from("orders").select("*").eq("customer_id", id!).order("order_date", { ascending: false })) as Promise<Order[]> });
  const archive = useSave(async (on: boolean) => must(supabase.from("customers").update({ archived_at: on ? new Date().toISOString() : null }).eq("id", id!)), { invalidate: [["customers"], ["customer", id]], success: (r) => (r ? "Feito." : "Feito.") });

  if (c.isLoading) return <Spinner />;
  if (c.error || !c.data) return <ErrorState error={friendlyError(c.error)} />;
  const cu = c.data;
  const valid = (orders.data ?? []).filter((o) => o.production_status !== "cancelado");
  const total = valid.reduce((s, o) => s + o.total_cents, 0);
  const pending = valid.filter((o) => !o.archived_at && o.payment_status !== "reembolsado").reduce((s, o) => s + Math.max(o.total_cents - o.paid_cents, 0), 0);
  const next = valid.filter((o) => o.due_date && o.due_date >= today && !["entregue"].includes(o.production_status)).sort((a, b) => a.due_date!.localeCompare(b.due_date!));

  return (
    <div>
      <PageHeader title={cu.name} back="/clientes" subtitle={[formatPhone(cu.whatsapp), cu.email, cu.city].filter(Boolean).join(" • ")}
        actions={<>
          {cu.whatsapp && <a href={waLink(cu.whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-sage-deep px-4 font-bold text-white"><MessageCircle className="h-4 w-4" />WhatsApp</a>}
          <Button variant="secondary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(true)}>Editar</Button>
        </>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total de compras" value={formatBRL(total)} hint={`${valid.length} encomendas`} />
        <Stat label="Valor pendente" value={formatBRL(pending)} tone={pending > 0 ? "amber" : "neutral"} />
        <Stat label="Última encomenda" value={valid[0] ? formatDate(valid[0].order_date) : "—"} />
        <Stat label="Próxima entrega" value={next[0] ? formatDate(next[0].due_date) : "—"} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <LinkButton variant="secondary" to={`/encomendas/nova?cliente=${cu.id}`} icon={<ClipboardPlus className="h-4 w-4" />}>Nova encomenda</LinkButton>
        <LinkButton variant="secondary" to={`/orcamentos/novo?cliente=${cu.id}`} icon={<FileText className="h-4 w-4" />}>Novo orçamento</LinkButton>
      </div>
      {(cu.address || cu.notes) && <Card className="mt-4 space-y-2 text-[15px]">{cu.address && <p><strong>Endereço:</strong> {cu.address}</p>}{cu.notes && <p className="whitespace-pre-line"><strong>Observações:</strong> {cu.notes}</p>}</Card>}
      <Card className="mt-4">
        <h2 className="text-lg font-extrabold">Histórico de pedidos</h2>
        {orders.isLoading ? <Spinner /> : !orders.data?.length ? <p className="mt-2 text-muted">Nenhuma encomenda ainda.</p> : (
          <ul className="mt-2 divide-y divide-line">
            {orders.data.map((o) => (
              <li key={o.id}><Link to={`/encomendas/${o.id}`} className="flex min-h-[56px] items-center justify-between gap-3 py-2">
                <span><span className="block font-bold">#{o.number} • {formatDate(o.order_date)}</span><span className="text-sm text-muted">{PRODUCTION_STATUS[o.production_status].label}</span></span>
                <span className="text-right"><span className="block font-bold tabular">{formatBRL(o.total_cents)}</span><Badge tone={PAYMENT_STATUS[o.payment_status].tone}>{PAYMENT_STATUS[o.payment_status].label}</Badge></span>
              </Link></li>
            ))}
          </ul>
        )}
      </Card>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="ghost" icon={<Archive className="h-4 w-4" />} onClick={() => archive.mutate(!cu.archived_at)}>{cu.archived_at ? "Reativar cliente" : "Arquivar cliente"}</Button>
        <Button variant="ghost" className="text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={async () => {
          const has = (orders.data ?? []).length > 0;
          if (!(await confirm({ title: "Excluir cliente?", message: has ? "As encomendas e lançamentos financeiros dela continuam guardados com o nome, mas sem ligação com o cadastro. Se quiser só tirar da lista, use Arquivar." : "Os dados de contato serão apagados.", confirmLabel: "Excluir", danger: true }))) return;
          const { error } = await supabase.from("customers").delete().eq("id", cu.id);
          if (error) return toast.error(friendlyError(error));
          toast.success("Cliente excluída.");
          nav("/clientes");
        }}>Excluir</Button>
      </div>
      {editing && <CustomerForm draft={cu} onClose={() => setEditing(false)} />}
    </div>
  );
}
