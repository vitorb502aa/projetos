import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Trash2, ArrowLeft, ArrowRight, Plus, Archive, Copy, Megaphone } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useToast, useConfirm } from "@/components/feedback";
import { Button, Card, DecimalInput, Field, Input, MoneyInput, PageHeader, Select, Spinner, Textarea, Toggle } from "@/components/ui";
import { uploadImage, removeImage } from "@/services/storage";
import { getCalculation } from "@/services/pricing";
import { AVAILABILITY } from "@/lib/labels";
import { formatBRL } from "@/lib/money";
import { convert, formatQty, areCompatible } from "@/lib/units";
import type { Availability, Material, Product, ProductCategory, ProductImage, ProductMaterial } from "@/types/db";

type Draft = Omit<Product, "id" | "created_at" | "archived_at" | "position" | "product_images">;
const empty = (): Draft => ({ name: "", description: "", category_id: null, pricing_calculation_id: null, price_cents: 0, promo_price_cents: null, cost_cents: 0, hide_price: false, production_days: null, dimensions: "", materials_text: "", availability: "sob_encomenda", customization: "", visible_in_catalog: true });

export default function ProductForm() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const calcId = sp.get("calculo");
  const ideaTitle = sp.get("nome");
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [d, setD] = useState<Draft>(empty());
  const [images, setImages] = useState<ProductImage[]>([]);
  const [pmats, setPmats] = useState<{ material_id: string; quantity: number }[]>([]);
  const [newCat, setNewCat] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const cats = useQuery({ queryKey: ["product_categories"], queryFn: async () => must(supabase.from("product_categories").select("*").order("position").order("name")) as Promise<ProductCategory[]> });
  const materials = useQuery({ queryKey: ["materials"], queryFn: async () => must(supabase.from("materials").select("*").is("archived_at", null).order("name")) as Promise<Material[]> });
  const existing = useQuery({ queryKey: ["product", id], enabled: !!id, queryFn: async () => must(supabase.from("products").select("*, product_images(*), product_materials(*)").eq("id", id!).single()) as Promise<Product & { product_materials: ProductMaterial[] }> });
  const calc = useQuery({ queryKey: ["pricing", calcId], enabled: !!calcId && !id, queryFn: () => getCalculation(calcId!) });

  useEffect(() => {
    if (id && existing.data && loadedKey !== id) {
      const { product_images, product_materials, ...rest } = existing.data;
      setD(rest);
      setImages([...(product_images ?? [])].sort((a, b) => a.position - b.position));
      setPmats((product_materials ?? []).map((m) => ({ material_id: m.material_id, quantity: Number(m.quantity) })));
      setLoadedKey(id);
    }
  }, [id, existing.data, loadedKey]);

  useEffect(() => {
    if (!id && calc.data && loadedKey !== calc.data.id) {
      const c = calc.data;
      setD((x) => ({ ...x, name: c.name, price_cents: c.final_price_cents, cost_cents: c.total_cost_cents, pricing_calculation_id: c.id }));
      // materiais do estoque usados no cálculo, convertidos para a unidade do material
      const mats = materials.data ?? [];
      const links: { material_id: string; quantity: number }[] = [];
      for (const it of c.pricing_calculation_items ?? []) {
        const m = mats.find((x) => x.id === it.material_id);
        if (m && areCompatible(it.used_unit, m.unit)) links.push({ material_id: m.id, quantity: convert(Number(it.used_quantity), it.used_unit, m.unit) });
      }
      setPmats(links);
      setLoadedKey(c.id);
    }
    if (!id && !calcId && ideaTitle && loadedKey !== "idea") {
      setD((x) => ({ ...x, name: ideaTitle, description: sp.get("descricao") ?? "", visible_in_catalog: false }));
      setLoadedKey("idea");
    }
  }, [id, calc.data, materials.data, loadedKey, calcId, ideaTitle, sp]);

  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));

  async function addImages(files: FileList | null) {
    if (!files?.length) return;
    if (!id) return toast.error("Salve o produto antes de adicionar fotos.");
    const room = 5 - images.length;
    if (room <= 0) return toast.error("Cada produto pode ter até 5 imagens.");
    setUploading(true);
    try {
      for (const f of Array.from(files).slice(0, room)) {
        const up = await uploadImage(f, "public-media", "produto", 1400);
        const row = await must(supabase.from("product_images").insert({ product_id: id, path: up.path, url: up.url, position: images.length }).select().single()) as ProductImage;
        setImages((im) => [...im, row]);
      }
      qc.invalidateQueries({ queryKey: ["products"] });
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setUploading(false);
    }
  }

  async function moveImage(i: number, dir: -1 | 1) {
    const arr = [...images];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    setImages(arr);
    await Promise.all(arr.map((im, pos) => supabase.from("product_images").update({ position: pos }).eq("id", im.id)));
    qc.invalidateQueries({ queryKey: ["products"] });
  }

  async function deleteImage(im: ProductImage) {
    const { error } = await supabase.from("product_images").delete().eq("id", im.id);
    if (error) return toast.error(friendlyError(error));
    await removeImage("public-media", im.path);
    setImages((x) => x.filter((y) => y.id !== im.id));
    qc.invalidateQueries({ queryKey: ["products"] });
  }

  async function save(stay = false) {
    if (!d.name.trim()) return setErr("Digite o nome do produto.");
    if (d.promo_price_cents && d.promo_price_cents >= d.price_cents) return toast.error("O preço promocional precisa ser menor que o preço normal.");
    setErr(null);
    setSaving(true);
    try {
      let categoryId = d.category_id;
      if (newCat.trim()) {
        const c = await must(supabase.from("product_categories").upsert({ name: newCat.trim() }, { onConflict: "user_id,name" }).select().single()) as ProductCategory;
        categoryId = c.id;
        setNewCat("");
        qc.invalidateQueries({ queryKey: ["product_categories"] });
      }
      const row = { ...d, name: d.name.trim(), category_id: categoryId, promo_price_cents: d.promo_price_cents || null, description: d.description || null, dimensions: d.dimensions || null, materials_text: d.materials_text || null, customization: d.customization || null };
      const saved = id
        ? await must(supabase.from("products").update(row).eq("id", id).select().single()) as Product
        : await must(supabase.from("products").insert(row).select().single()) as Product;
      await must(supabase.from("product_materials").delete().eq("product_id", saved.id));
      const valid = pmats.filter((m) => m.material_id && m.quantity > 0);
      if (valid.length) await must(supabase.from("product_materials").insert(valid.map((m) => ({ ...m, product_id: saved.id }))));
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["product", saved.id] });
      toast.success("Produto salvo.");
      if (!id) nav(`/produtos/${saved.id}`, { replace: true });
      else if (!stay) nav("/produtos");
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  if ((id && existing.isLoading) || (calcId && calc.isLoading)) return <Spinner />;
  const margin = d.price_cents > 0 && d.cost_cents > 0 ? Math.round(((d.price_cents - d.cost_cents) / d.price_cents) * 1000) / 10 : null;

  return (
    <div>
      <PageHeader title={id ? "Editar produto" : "Novo produto"} back="/produtos" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Card className="space-y-4">
            <Field label="Nome" htmlFor="p-name" error={err ?? undefined}><Input id="p-name" value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex.: Porta-maternidade ursinho" /></Field>
            <Field label="Descrição" optional htmlFor="p-desc"><Textarea id="p-desc" rows={4} value={d.description ?? ""} onChange={(e) => set({ description: e.target.value })} placeholder="Conte como é a peça, o acabamento, para quem é ideal." /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Categoria" optional htmlFor="p-cat">
                <Select id="p-cat" value={d.category_id ?? ""} onChange={(e) => set({ category_id: e.target.value || null })}>
                  <option value="">Sem categoria</option>
                  {(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Ou criar categoria" optional htmlFor="p-newcat"><Input id="p-newcat" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="Ex.: Maternidade" /></Field>
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Preço</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Preço" htmlFor="p-price"><MoneyInput id="p-price" value={d.price_cents} onChange={(c) => set({ price_cents: c })} /></Field>
              <Field label="Preço promocional" optional htmlFor="p-promo"><MoneyInput id="p-promo" value={d.promo_price_cents} onChange={(c) => set({ promo_price_cents: c || null })} /></Field>
              <Field label="Custo da peça" optional htmlFor="p-cost" help="Usado para calcular o lucro estimado das encomendas. Nunca aparece no catálogo."><MoneyInput id="p-cost" value={d.cost_cents} onChange={(c) => set({ cost_cents: c })} /></Field>
            </div>
            {margin !== null && <p className="text-sm text-muted">Margem sobre o preço: <strong className={margin < 0 ? "text-danger" : "text-sage-deep"}>{margin.toLocaleString("pt-BR")}%</strong> (lucro de {formatBRL(d.price_cents - d.cost_cents)} por peça).</p>}
            <Toggle label="Ocultar preço no catálogo" description='Mostra "Consulte o valor" no lugar do preço.' checked={d.hide_price} onChange={(v) => set({ hide_price: v })} />
          </Card>

          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Detalhes</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Prazo de produção" optional htmlFor="p-days"><DecimalInput id="p-days" value={d.production_days ?? 0} onChange={(n) => set({ production_days: Math.round(n) || null })} suffix="dias" max={365} /></Field>
              <Field label="Disponibilidade" htmlFor="p-av"><Select id="p-av" value={d.availability} onChange={(e) => set({ availability: e.target.value as Availability })}>{Object.entries(AVAILABILITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
              <Field label="Dimensões" optional htmlFor="p-dim"><Input id="p-dim" value={d.dimensions ?? ""} onChange={(e) => set({ dimensions: e.target.value })} placeholder="Ex.: 30 cm de altura" /></Field>
              <Field label="Materiais (para a cliente)" optional htmlFor="p-mt"><Input id="p-mt" value={d.materials_text ?? ""} onChange={(e) => set({ materials_text: e.target.value })} placeholder="Ex.: fio 100% algodão, fibra antialérgica" /></Field>
            </div>
            <Field label="Opções de personalização" optional htmlFor="p-cust"><Textarea id="p-cust" value={d.customization ?? ""} onChange={(e) => set({ customization: e.target.value })} placeholder="Ex.: nome do bebê, cores à escolha" /></Field>
            <Toggle label="Mostrar no catálogo" checked={d.visible_in_catalog} onChange={(v) => set({ visible_in_catalog: v })} />
          </Card>

          <Card className="space-y-3">
            <h2 className="text-lg font-extrabold">Materiais usados por peça</h2>
            <p className="text-[15px] text-muted">Ligue os materiais do estoque para dar baixa quando produzir uma encomenda.</p>
            {pmats.map((pm, i) => {
              const m = (materials.data ?? []).find((x) => x.id === pm.material_id);
              return (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_130px_44px] items-end gap-2">
                  <Field label="Material" htmlFor={`pm-${i}`}><Select id={`pm-${i}`} value={pm.material_id} onChange={(e) => setPmats((x) => x.map((y, j) => (j === i ? { ...y, material_id: e.target.value } : y)))}><option value="">Escolha</option>{(materials.data ?? []).map((mm) => <option key={mm.id} value={mm.id}>{mm.name}{mm.color ? ` • ${mm.color}` : ""}</option>)}</Select></Field>
                  <Field label="Quantidade" htmlFor={`pmq-${i}`}><DecimalInput id={`pmq-${i}`} value={pm.quantity} onChange={(n) => setPmats((x) => x.map((y, j) => (j === i ? { ...y, quantity: n } : y)))} suffix={m?.unit} /></Field>
                  <button type="button" className="mb-0.5 inline-flex h-12 w-11 items-center justify-center rounded-xl text-danger hover:bg-danger-mist" aria-label="Remover material" onClick={() => setPmats((x) => x.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
                </div>
              );
            })}
            {(materials.data ?? []).length === 0 ? <p className="text-sm text-muted">Cadastre materiais em Materiais e estoque para usar aqui.</p> : <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setPmats((x) => [...x, { material_id: "", quantity: 0 }])}>Ligar material</Button>}
            {pmats.some((p) => p.material_id) && <p className="text-sm text-muted">{pmats.filter((p) => p.material_id).map((p) => { const m = materials.data?.find((x) => x.id === p.material_id); return m ? `${m.name}: ${formatQty(p.quantity, m.unit)}` : ""; }).join(" • ")}</p>}
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="space-y-3">
            <h2 className="text-lg font-extrabold">Fotos ({images.length}/5)</h2>
            {!id && <p className="text-sm text-muted">Salve o produto para adicionar fotos.</p>}
            <ul className="grid grid-cols-3 gap-2">
              {images.map((im, i) => (
                <li key={im.id} className="group relative aspect-square overflow-hidden rounded-xl bg-sand">
                  <img src={im.url} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-cocoa-deep/60 p-0.5">
                    <button type="button" aria-label="Mover para a esquerda" className="inline-flex h-8 w-8 items-center justify-center text-white" onClick={() => moveImage(i, -1)}><ArrowLeft className="h-4 w-4" /></button>
                    <button type="button" aria-label="Remover foto" className="inline-flex h-8 w-8 items-center justify-center text-white" onClick={() => deleteImage(im)}><Trash2 className="h-4 w-4" /></button>
                    <button type="button" aria-label="Mover para a direita" className="inline-flex h-8 w-8 items-center justify-center text-white" onClick={() => moveImage(i, 1)}><ArrowRight className="h-4 w-4" /></button>
                  </div>
                  {i === 0 && <span className="absolute left-1 top-1 rounded-md bg-white/90 px-1.5 text-[11px] font-bold text-cocoa-deep">Capa</span>}
                </li>
              ))}
            </ul>
            {id && images.length < 5 && <Button variant="secondary" block loading={uploading} icon={<ImagePlus className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>Adicionar fotos</Button>}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { addImages(e.target.files); e.target.value = ""; }} />
          </Card>
          <div className="grid gap-2">
            <Button size="lg" loading={saving} onClick={() => save(false)}>Salvar produto</Button>
            {id && (
              <>
                <Button variant="secondary" icon={<Megaphone className="h-4 w-4" />} onClick={() => nav(`/divulgacao?produto=${id}`)}>Criar divulgação deste produto</Button>
                <Button variant="ghost" icon={<Copy className="h-4 w-4" />} onClick={async () => {
                  const { ...rest } = d;
                  const { data, error } = await supabase.from("products").insert({ ...rest, name: `${d.name} (cópia)`, visible_in_catalog: false }).select().single();
                  if (error) return toast.error(friendlyError(error));
                  qc.invalidateQueries({ queryKey: ["products"] });
                  toast.success("Produto duplicado (sem as fotos).");
                  nav(`/produtos/${data.id}`);
                }}>Duplicar</Button>
                <Button variant="ghost" icon={<Archive className="h-4 w-4" />} onClick={async () => {
                  const archived = !!existing.data?.archived_at;
                  if (!archived && !(await confirm({ title: "Arquivar produto?", message: "Ele sai do catálogo e da lista, mas continua nas encomendas e orçamentos antigos.", confirmLabel: "Arquivar" }))) return;
                  const { error } = await supabase.from("products").update({ archived_at: archived ? null : new Date().toISOString() }).eq("id", id);
                  if (error) return toast.error(friendlyError(error));
                  qc.invalidateQueries({ queryKey: ["products"] });
                  toast.success(archived ? "Produto reativado." : "Produto arquivado.");
                  nav("/produtos");
                }}>{existing.data?.archived_at ? "Reativar" : "Arquivar"}</Button>
                <Button variant="ghost" className="text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={async () => {
                  if (!(await confirm({ title: "Excluir produto?", message: "As fotos serão apagadas. Encomendas e orçamentos que já usam este produto mantêm o nome e o valor.", confirmLabel: "Excluir", danger: true }))) return;
                  for (const im of images) await removeImage("public-media", im.path);
                  const { error } = await supabase.from("products").delete().eq("id", id);
                  if (error) return toast.error(friendlyError(error));
                  qc.invalidateQueries({ queryKey: ["products"] });
                  toast.success("Produto excluído.");
                  nav("/produtos");
                }}>Excluir</Button>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
