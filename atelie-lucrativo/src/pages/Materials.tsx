import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Boxes, Plus, Search, ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal, History, Pencil, Archive, AlertTriangle } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave } from "@/hooks/data";
import { useConfirm } from "@/components/feedback";
import { Badge, Button, Card, DecimalInput, EmptyState, ErrorState, Field, IconButton, Input, Modal, MoneyInput, PageHeader, Select, Spinner, Textarea } from "@/components/ui";
import { MATERIAL_CATEGORIES } from "@/lib/labels";
import { formatQty, UNITS, type Unit } from "@/lib/units";
import { formatBRL } from "@/lib/money";
import { formatDateTime, todayISO } from "@/lib/dates";
import type { Material, MaterialCategory, StockMovement } from "@/types/db";

type Draft = Omit<Material, "id" | "created_at" | "archived_at" | "quantity"> & { id?: string; quantity: number };
const empty = (): Draft => ({ name: "", category: "fios", color: "", brand: "", unit: "g", quantity: 0, min_quantity: 0, package_quantity: 100, package_price_cents: 0, supplier: "", purchase_date: todayISO(), notes: "" });

export default function Materials() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"" | MaterialCategory>("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [move, setMove] = useState<{ m: Material; kind: "entrada" | "saida" | "ajuste" } | null>(null);
  const [hist, setHist] = useState<Material | null>(null);
  const confirm = useConfirm();

  const list = useQuery({ queryKey: ["materials"], queryFn: async () => must(supabase.from("materials").select("*").is("archived_at", null).order("name")) as Promise<Material[]> });
  const save = useSave(async (d: Draft) => {
    const row = { ...d, color: d.color || null, brand: d.brand || null, supplier: d.supplier || null, notes: d.notes || null, purchase_date: d.purchase_date || null };
    const { id, quantity, ...rest } = row;
    if (id) return must(supabase.from("materials").update(rest).eq("id", id).select().single());
    const created = await must(supabase.from("materials").insert({ ...rest, quantity: 0 }).select().single()) as Material;
    if (quantity > 0) await must(supabase.rpc("move_stock", { p_material: created.id, p_kind: "entrada", p_quantity: quantity, p_reason: "Estoque inicial" }));
    return created;
  }, { invalidate: [["materials"]], success: "Material salvo.", onSuccess: () => setEdit(null) });
  const archive = useSave(async (m: Material) => must(supabase.from("materials").update({ archived_at: new Date().toISOString() }).eq("id", m.id)), { invalidate: [["materials"]], success: "Material arquivado." });

  const all = list.data ?? [];
  const low = all.filter((m) => Number(m.min_quantity) > 0 && Number(m.quantity) <= Number(m.min_quantity));
  const filtered = all.filter((m) => {
    const t = `${m.name} ${m.color ?? ""} ${m.brand ?? ""} ${MATERIAL_CATEGORIES[m.category]}`.toLowerCase();
    return (!q || t.includes(q.toLowerCase())) && (!cat || m.category === cat) && (!onlyLow || low.includes(m));
  });

  return (
    <div>
      <PageHeader title="Materiais e estoque" subtitle="Saiba o que tem, o que está acabando e quanto custa cada material." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit(empty())}>Novo material</Button>} />
      {low.length > 0 && (
        <button onClick={() => setOnlyLow(!onlyLow)} className="mb-4 flex w-full items-center gap-2 rounded-2xl bg-amber-mist px-4 py-3 text-left text-[15px] font-semibold text-amber">
          <AlertTriangle className="h-5 w-5 shrink-0" />{low.length} {low.length === 1 ? "material está acabando" : "materiais estão acabando"}. {onlyLow ? "Mostrar todos" : "Ver quais"}
        </button>
      )}
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar materiais" className="pl-10" placeholder="Pesquisar por nome, cor ou marca" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value as MaterialCategory | "")}><option value="">Todas as categorias</option>{Object.entries(MATERIAL_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
      </div>

      {list.isLoading ? <Spinner /> : list.error ? <ErrorState error={friendlyError(list.error)} onRetry={() => list.refetch()} /> : filtered.length === 0 ? (
        <EmptyState icon={<Boxes className="h-6 w-6" />} title={all.length ? "Nada encontrado" : "Cadastre seus materiais"} action={!all.length && <Button onClick={() => setEdit(empty())}>Cadastrar primeiro material</Button>}>
          {!all.length && "Fios, enchimentos, tecidos, embalagens… Os materiais cadastrados podem ser usados direto na calculadora de preço."}
        </EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {filtered.map((m) => {
            const isLow = low.includes(m);
            const unitCost = Number(m.package_quantity) > 0 ? m.package_price_cents / Number(m.package_quantity) : 0;
            return (
              <li key={m.id}>
                <Card className="h-full">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-extrabold text-cocoa-deep">{m.name}{m.color ? ` • ${m.color}` : ""}</p>
                      <p className="text-sm text-muted">{MATERIAL_CATEGORIES[m.category]}{m.brand ? ` • ${m.brand}` : ""}</p>
                    </div>
                    <div className="flex shrink-0">
                      <IconButton label="Editar" onClick={() => setEdit({ ...m, quantity: Number(m.quantity) })}><Pencil className="h-4 w-4" /></IconButton>
                      <IconButton label="Histórico" onClick={() => setHist(m)}><History className="h-4 w-4" /></IconButton>
                      <IconButton label="Arquivar" onClick={async () => { if (await confirm({ title: "Arquivar material?", message: "Ele some da lista e da calculadora, mas o histórico fica guardado.", confirmLabel: "Arquivar" })) archive.mutate(m); }}><Archive className="h-4 w-4" /></IconButton>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className={`text-xl font-extrabold tabular ${isLow ? "text-amber" : "text-cocoa-deep"}`}>{formatQty(Number(m.quantity), m.unit)}</span>
                    {isLow && <Badge tone="amber">Acabando (mín. {formatQty(Number(m.min_quantity), m.unit)})</Badge>}
                    {Number(m.quantity) < 0 && <Badge tone="danger">Estoque negativo</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted">{formatBRL(m.package_price_cents)} a cada {formatQty(Number(m.package_quantity), m.unit)} • {["g", "ml", "cm"].includes(m.unit) ? `${formatBRL(Math.round(unitCost * 100))} por 100 ${m.unit}` : `${formatBRL(Math.round(unitCost))} por ${m.unit}`}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Button size="sm" variant="secondary" icon={<ArrowDownToLine className="h-4 w-4" />} onClick={() => setMove({ m, kind: "entrada" })}>Entrada</Button>
                    <Button size="sm" variant="secondary" icon={<ArrowUpFromLine className="h-4 w-4" />} onClick={() => setMove({ m, kind: "saida" })}>Saída</Button>
                    <Button size="sm" variant="secondary" icon={<SlidersHorizontal className="h-4 w-4" />} onClick={() => setMove({ m, kind: "ajuste" })}>Ajustar</Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {edit && <MaterialForm draft={edit} onClose={() => setEdit(null)} onSave={(d) => save.mutate(d)} saving={save.isPending} />}
      {move && <MoveModal m={move.m} kind={move.kind} onClose={() => setMove(null)} />}
      {hist && <HistoryModal m={hist} onClose={() => setHist(null)} />}
    </div>
  );
}

function MaterialForm({ draft, onClose, onSave, saving }: { draft: Draft; onClose: () => void; onSave: (d: Draft) => void; saving: boolean }) {
  const [d, setD] = useState(draft);
  const [err, setErr] = useState<string | null>(null);
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const submit = () => {
    if (!d.name.trim()) return setErr("Digite o nome do material.");
    if (!(d.package_quantity > 0)) return setErr("Informe a quantidade que vem na embalagem.");
    setErr(null);
    onSave({ ...d, name: d.name.trim() });
  };
  return (
    <Modal open onClose={onClose} title={d.id ? "Editar material" : "Novo material"} wide footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button loading={saving} onClick={submit}>Salvar material</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome do material" htmlFor="mt-name" error={err ?? undefined}><Input id="mt-name" value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Fio Amigurumi" /></Field>
        <Field label="Categoria" htmlFor="mt-cat"><Select id="mt-cat" value={d.category} onChange={(e) => set({ category: e.target.value as MaterialCategory })}>{Object.entries(MATERIAL_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
        <Field label="Cor" optional htmlFor="mt-color"><Input id="mt-color" value={d.color ?? ""} onChange={(e) => set({ color: e.target.value })} /></Field>
        <Field label="Marca" optional htmlFor="mt-brand"><Input id="mt-brand" value={d.brand ?? ""} onChange={(e) => set({ brand: e.target.value })} /></Field>
        <Field label="Unidade de medida" htmlFor="mt-unit"><Select id="mt-unit" value={d.unit} onChange={(e) => set({ unit: e.target.value as Unit })}>{UNITS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</Select></Field>
        <Field label="Quantidade em cada embalagem" htmlFor="mt-pq" hint="Ex.: novelo de 100 g → 100"><DecimalInput id="mt-pq" value={d.package_quantity} onChange={(n) => set({ package_quantity: n })} suffix={d.unit} /></Field>
        <Field label="Custo de aquisição da embalagem" htmlFor="mt-pp"><MoneyInput id="mt-pp" value={d.package_price_cents} onChange={(c) => set({ package_price_cents: c })} /></Field>
        {!d.id && <Field label="Quantidade disponível agora" htmlFor="mt-q" hint="Total que você tem, somando todas as embalagens."><DecimalInput id="mt-q" value={d.quantity} onChange={(n) => set({ quantity: n })} suffix={d.unit} /></Field>}
        <Field label="Quantidade mínima" optional htmlFor="mt-min" hint="Avisamos quando o estoque chegar nesse valor."><DecimalInput id="mt-min" value={d.min_quantity} onChange={(n) => set({ min_quantity: n })} suffix={d.unit} /></Field>
        <Field label="Fornecedor" optional htmlFor="mt-sup"><Input id="mt-sup" value={d.supplier ?? ""} onChange={(e) => set({ supplier: e.target.value })} /></Field>
        <Field label="Data da compra" optional htmlFor="mt-date"><Input id="mt-date" type="date" value={d.purchase_date ?? ""} onChange={(e) => set({ purchase_date: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="Observações" optional htmlFor="mt-notes"><Textarea id="mt-notes" value={d.notes ?? ""} onChange={(e) => set({ notes: e.target.value })} /></Field></div>
      </div>
      {d.id && <p className="mt-3 text-sm text-muted">Para mudar a quantidade em estoque, use Entrada, Saída ou Ajustar: assim o histórico fica certo.</p>}
    </Modal>
  );
}

const KIND_LABEL = { entrada: "Registrar entrada", saida: "Registrar saída", ajuste: "Ajustar estoque", consumo: "Consumo em encomenda" } as const;

function MoveModal({ m, kind, onClose }: { m: Material; kind: "entrada" | "saida" | "ajuste"; onClose: () => void }) {
  const [qty, setQty] = useState(kind === "ajuste" ? Number(m.quantity) : 0);
  const [reason, setReason] = useState("");
  const mv = useSave(async () => must(supabase.rpc("move_stock", { p_material: m.id, p_kind: kind, p_quantity: qty, p_reason: reason || null })), { invalidate: [["materials"], ["stock", m.id]], success: "Estoque atualizado.", onSuccess: onClose });
  return (
    <Modal open onClose={onClose} title={KIND_LABEL[kind]} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button loading={mv.isPending} onClick={() => mv.mutate(undefined)} disabled={kind !== "ajuste" && !(qty > 0)}>Confirmar</Button></>}>
      <p className="mb-3 text-[15px]"><strong>{m.name}</strong> — hoje: {formatQty(Number(m.quantity), m.unit)}</p>
      <div className="space-y-3">
        <Field label={kind === "ajuste" ? "Quantidade correta em estoque" : "Quantidade"} htmlFor="mv-q"><DecimalInput id="mv-q" value={qty} onChange={setQty} suffix={m.unit} /></Field>
        <Field label="Motivo" optional htmlFor="mv-r"><Input id="mv-r" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={kind === "entrada" ? "Compra na loja X" : kind === "saida" ? "Uso em peça de teste" : "Contagem do estoque"} /></Field>
        <p className="text-sm text-muted">Novo saldo: <strong>{formatQty(kind === "entrada" ? Number(m.quantity) + qty : kind === "saida" ? Number(m.quantity) - qty : qty, m.unit)}</strong></p>
      </div>
    </Modal>
  );
}

function HistoryModal({ m, onClose }: { m: Material; onClose: () => void }) {
  const h = useQuery({ queryKey: ["stock", m.id], queryFn: async () => must(supabase.from("stock_movements").select("*").eq("material_id", m.id).order("created_at", { ascending: false }).limit(100)) as Promise<StockMovement[]> });
  return (
    <Modal open onClose={onClose} title={`Histórico: ${m.name}`}>
      {h.isLoading ? <Spinner /> : !h.data?.length ? <p className="text-muted">Nenhuma movimentação registrada.</p> : (
        <ul className="divide-y divide-line">
          {h.data.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-3 py-2.5">
              <div><p className="font-bold">{KIND_LABEL[x.kind].replace("Registrar ", "").replace(/^./, (c) => c.toUpperCase())}</p><p className="text-sm text-muted">{formatDateTime(x.created_at)}{x.reason ? ` • ${x.reason}` : ""}</p></div>
              <div className="text-right"><p className={`font-extrabold tabular ${Number(x.delta) < 0 ? "text-danger" : "text-sage-deep"}`}>{Number(x.delta) > 0 ? "+" : ""}{formatQty(Number(x.delta), m.unit)}</p><p className="text-xs text-muted">saldo {formatQty(Number(x.balance_after), m.unit)}</p></div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
