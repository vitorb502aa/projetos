import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { Button, Field, Input, PhoneInput, Select } from "./ui";
import { useToast } from "./feedback";
import type { Customer } from "@/types/db";

export type CustomerValue = { customer_id: string | null; customer_name: string; customer_phone: string | null };

/** Escolhe uma cliente cadastrada ou cadastra uma nova sem sair da tela. */
export function CustomerPicker({ value, onChange, error }: { value: CustomerValue; onChange: (v: CustomerValue) => void; error?: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const list = useQuery({ queryKey: ["customers"], queryFn: async () => must(supabase.from("customers").select("*").is("archived_at", null).order("name")) as Promise<Customer[]> });
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);

  async function createCustomer() {
    if (!value.customer_name.trim()) return toast.error("Digite o nome da cliente.");
    setBusy(true);
    try {
      const c = await must(supabase.from("customers").insert({ name: value.customer_name.trim(), whatsapp: value.customer_phone || null }).select().single()) as Customer;
      qc.invalidateQueries({ queryKey: ["customers"] });
      onChange({ customer_id: c.id, customer_name: c.name, customer_phone: c.whatsapp });
      setCreating(false);
      toast.success("Cliente cadastrada.");
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {!creating && (
        <Field label="Cliente" htmlFor="cp-sel" error={error}>
          <Select id="cp-sel" value={value.customer_id ?? ""} onChange={(e) => {
            const c = list.data?.find((x) => x.id === e.target.value);
            onChange(c ? { customer_id: c.id, customer_name: c.name, customer_phone: c.whatsapp } : { customer_id: null, customer_name: "", customer_phone: null });
          }}>
            <option value="">{list.isLoading ? "Carregando…" : "Escolha uma cliente"}</option>
            {(list.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}{c.whatsapp ? ` • ${c.whatsapp.slice(-4)}` : ""}</option>)}
          </Select>
        </Field>
      )}
      {creating ? (
        <div className="space-y-3 rounded-2xl border border-line bg-linen p-3">
          <Field label="Nome da nova cliente" htmlFor="cp-name" error={error}><Input id="cp-name" value={value.customer_name} onChange={(e) => onChange({ ...value, customer_id: null, customer_name: e.target.value })} /></Field>
          <Field label="WhatsApp" optional htmlFor="cp-phone"><PhoneInput id="cp-phone" value={value.customer_phone ?? ""} onChange={(p) => onChange({ ...value, customer_phone: p })} /></Field>
          <div className="flex gap-2"><Button variant="secondary" onClick={() => setCreating(false)}>Cancelar</Button><Button loading={busy} onClick={createCustomer}>Cadastrar cliente</Button></div>
        </div>
      ) : (
        <button type="button" onClick={() => { setCreating(true); onChange({ customer_id: null, customer_name: "", customer_phone: null }); }} className="inline-flex min-h-[40px] items-center gap-2 text-sm font-bold text-rose-deep"><UserPlus className="h-4 w-4" />Cadastrar nova cliente</button>
      )}
    </div>
  );
}
