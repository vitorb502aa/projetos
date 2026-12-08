import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Users, Plus, Search, MessageCircle } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave } from "@/hooks/data";
import { Button, Card, EmptyState, ErrorState, Field, Input, Modal, PageHeader, PhoneInput, Select, Spinner, Textarea, formatPhone } from "@/components/ui";
import { waLink } from "@/lib/whatsapp";
import type { Customer } from "@/types/db";

export type CustomerDraft = Omit<Customer, "id" | "created_at" | "archived_at"> & { id?: string };
export const emptyCustomer = (): CustomerDraft => ({ name: "", whatsapp: "", email: "", city: "", address: "", notes: "" });

export default function Customers() {
  const [q, setQ] = useState("");
  const [archived, setArchived] = useState(false);
  const [edit, setEdit] = useState<CustomerDraft | null>(null);
  const list = useQuery({
    queryKey: ["customers", { archived }],
    queryFn: async () => {
      let qq = supabase.from("customers").select("*").order("name").limit(1000);
      qq = archived ? qq.not("archived_at", "is", null) : qq.is("archived_at", null);
      return must(qq) as Promise<Customer[]>;
    },
  });
  const items = (list.data ?? []).filter((c) => !q || `${c.name} ${c.whatsapp ?? ""} ${c.city ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title="Clientes" subtitle="Contatos, histórico de compras e valores pendentes." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit(emptyCustomer())}>Nova cliente</Button>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px]">
        <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar clientes" className="pl-10" placeholder="Pesquisar por nome, telefone ou cidade" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select aria-label="Situação" value={archived ? "1" : ""} onChange={(e) => setArchived(!!e.target.value)}><option value="">Ativas</option><option value="1">Arquivadas</option></Select>
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorState error={friendlyError(list.error)} onRetry={() => list.refetch()} /> : items.length === 0 ? (
        <EmptyState icon={<Users className="h-6 w-6" />} title={list.data?.length ? "Ninguém encontrado" : "Sua agenda de clientes"} action={!list.data?.length && <Button onClick={() => setEdit(emptyCustomer())}>Cadastrar cliente</Button>}>
          {!list.data?.length && "Cadastre aqui ou direto ao criar uma encomenda ou orçamento."}
        </EmptyState>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {items.map((c) => (
            <li key={c.id}>
              <Card className="flex items-center gap-3 p-3">
                <Link to={`/clientes/${c.id}`} className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blush font-extrabold text-rose-ink">{c.name.slice(0, 1).toUpperCase()}</span>
                  <span className="min-w-0"><span className="block truncate font-bold text-cocoa-deep">{c.name}</span><span className="block truncate text-sm text-muted">{[formatPhone(c.whatsapp), c.city].filter(Boolean).join(" • ") || "Sem contato"}</span></span>
                </Link>
                {c.whatsapp && <a href={waLink(c.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label={`Conversar com ${c.name} no WhatsApp`} className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-sage-deep hover:bg-sage-mist"><MessageCircle className="h-5 w-5" /></a>}
              </Card>
            </li>
          ))}
        </ul>
      )}
      {edit && <CustomerForm draft={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

export function CustomerForm({ draft, onClose }: { draft: CustomerDraft; onClose: () => void }) {
  const [d, setD] = useState(draft);
  const [err, setErr] = useState<string | null>(null);
  const set = (p: Partial<CustomerDraft>) => setD((x) => ({ ...x, ...p }));
  const save = useSave(async (x: CustomerDraft) => {
    const { id, ...row } = { ...x, name: x.name.trim(), whatsapp: x.whatsapp || null, email: x.email?.trim() || null, city: x.city || null, address: x.address || null, notes: x.notes || null };
    return id ? must(supabase.from("customers").update(row).eq("id", id)) : must(supabase.from("customers").insert(row));
  }, { invalidate: [["customers"], ["customer"]], success: "Cliente salva.", onSuccess: onClose });
  return (
    <Modal open onClose={onClose} title={d.id ? "Editar cliente" : "Nova cliente"} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button loading={save.isPending} onClick={() => {
      if (!d.name.trim()) return setErr("Digite o nome.");
      if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email.trim())) return setErr("E-mail inválido.");
      setErr(null); save.mutate(d);
    }}>Salvar cliente</Button></>}>
      <div className="space-y-3">
        <Field label="Nome" htmlFor="cu-name" error={err ?? undefined}><Input id="cu-name" value={d.name} onChange={(e) => set({ name: e.target.value })} autoComplete="off" /></Field>
        <Field label="WhatsApp" optional htmlFor="cu-wa"><PhoneInput id="cu-wa" value={d.whatsapp ?? ""} onChange={(v) => set({ whatsapp: v })} /></Field>
        <Field label="E-mail" optional htmlFor="cu-em"><Input id="cu-em" type="email" inputMode="email" value={d.email ?? ""} onChange={(e) => set({ email: e.target.value })} /></Field>
        <Field label="Cidade" optional htmlFor="cu-city"><Input id="cu-city" value={d.city ?? ""} onChange={(e) => set({ city: e.target.value })} /></Field>
        <Field label="Endereço" optional htmlFor="cu-addr"><Textarea id="cu-addr" rows={2} value={d.address ?? ""} onChange={(e) => set({ address: e.target.value })} /></Field>
        <Field label="Observações" optional htmlFor="cu-notes"><Textarea id="cu-notes" value={d.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
