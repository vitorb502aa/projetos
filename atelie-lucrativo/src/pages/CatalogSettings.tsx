import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";
import { Copy, ExternalLink, Eye, EyeOff, ArrowUp, ArrowDown, QrCode, MessageCircle, Globe, X } from "lucide-react";
import { supabase, must, friendlyError, APP_URL } from "@/lib/supabase";
import { useProfile } from "@/hooks/auth";
import { useToast, useConfirm } from "@/components/feedback";
import { Badge, Button, Card, Field, Input, PageHeader, PhoneInput, Spinner, Textarea } from "@/components/ui";
import { ImagePicker } from "@/components/ImagePicker";
import { CatalogView } from "@/components/CatalogView";
import { copyText, dataUrlToBlob, downloadBlob, slugify, waLink } from "@/lib/whatsapp";
import { formatBRL } from "@/lib/money";
import type { Catalog, Product, PublicCatalog } from "@/types/db";

const COLORS = ["#9A5C65", "#75574A", "#4F6B54", "#6B5B95", "#B5651D", "#2F6F7A", "#A0526D", "#3D3532"];
const BGS = ["#FFFAF7", "#FFFFFF", "#F5EDE4", "#F5E3E7", "#E5EDE2", "#EDE5F3"];

export default function CatalogSettings() {
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const cat = useQuery({ queryKey: ["catalog"], queryFn: async () => (await supabase.from("catalogs").select("*").maybeSingle()).data as Catalog | null });
  const products = useQuery({ queryKey: ["products", "catalog-order"], queryFn: async () => must(supabase.from("products").select("id,name,price_cents,visible_in_catalog,position,hide_price,product_images(url,position)").is("archived_at", null).order("position").order("created_at")) as Promise<Product[]> });
  const [d, setD] = useState<Partial<Catalog>>({});
  const [saving, setSaving] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [preview, setPreview] = useState<PublicCatalog | null>(null);

  useEffect(() => {
    if (cat.isLoading) return;
    if (cat.data) setD(cat.data);
    else if (profile) setD({ title: profile.atelier_name || "", slug: slugify(profile.atelier_name || profile.full_name || ""), whatsapp: profile.whatsapp, instagram: profile.instagram, logo_url: profile.logo_url, primary_color: "#9A5C65", background_color: "#FFFAF7", published: false });
  }, [cat.data, cat.isLoading, profile]);

  const url = d.slug ? `${APP_URL}/catalogo/${d.slug}` : "";
  const set = (p: Partial<Catalog>) => setD((x) => ({ ...x, ...p }));

  async function save(extra: Partial<Catalog> = {}) {
    const row = { ...d, ...extra };
    if (!row.title?.trim()) return toast.error("Dê um nome ao catálogo.");
    if (!row.slug || !/^[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])$/.test(row.slug)) return toast.error("O endereço deve ter de 3 a 50 letras minúsculas, números ou hífens, sem começar ou terminar com hífen.");
    setSaving(true);
    try {
      const payload = { slug: row.slug, title: row.title.trim(), description: row.description || null, artisan_bio: row.artisan_bio || null, whatsapp: row.whatsapp || null, instagram: row.instagram || null, logo_url: row.logo_url || null, cover_url: row.cover_url || null, primary_color: row.primary_color, background_color: row.background_color, published: !!row.published };
      const saved = cat.data
        ? await must(supabase.from("catalogs").update(payload).eq("id", cat.data.id).select().single())
        : await must(supabase.from("catalogs").insert(payload).select().single());
      qc.setQueryData(["catalog"], saved);
      toast.success(extra.published === true ? "Catálogo publicado." : extra.published === false ? "Catálogo despublicado." : "Catálogo salvo.");
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  async function reorder(i: number, dir: -1 | 1) {
    const arr = [...(products.data ?? [])];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    qc.setQueryData(["products", "catalog-order"], arr);
    const results = await Promise.all(arr.map((p, pos) => supabase.from("products").update({ position: pos }).eq("id", p.id)));
    if (results.some((r) => r.error)) toast.error("Não foi possível salvar a nova ordem.");
    qc.invalidateQueries({ queryKey: ["products"] });
  }
  async function toggleVisible(p: Product) {
    const { error } = await supabase.from("products").update({ visible_in_catalog: !p.visible_in_catalog }).eq("id", p.id);
    if (error) return toast.error(friendlyError(error));
    qc.invalidateQueries({ queryKey: ["products"] });
  }

  if (cat.isLoading) return <Spinner />;
  const visibleCount = (products.data ?? []).filter((p) => p.visible_in_catalog).length;

  return (
    <div>
      <PageHeader title="Catálogo digital" subtitle="Uma página com seus produtos para enviar às clientes. Custos, lucros e dados de clientes nunca aparecem nela."
        actions={cat.data && <Badge tone={cat.data.published ? "sage-strong" : "neutral"} className="text-sm">{cat.data.published ? "Publicado" : "Não publicado"}</Badge>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Card className="space-y-4">
            <Field label="Nome do catálogo" htmlFor="c-title"><Input id="c-title" value={d.title ?? ""} onChange={(e) => set({ title: e.target.value })} /></Field>
            <Field label="Endereço" htmlFor="c-slug" hint={url ? <>Seu link: <strong className="break-all">{url}</strong></> : undefined}>
              <div className="flex items-center gap-2"><span className="hidden shrink-0 text-sm text-muted sm:block">/catalogo/</span><Input id="c-slug" value={d.slug ?? ""} onChange={(e) => set({ slug: slugify(e.target.value) })} /></div>
            </Field>
            <Field label="Descrição" optional htmlFor="c-desc"><Textarea id="c-desc" value={d.description ?? ""} onChange={(e) => set({ description: e.target.value })} placeholder="Peças feitas à mão com carinho, sob encomenda." /></Field>
            <Field label="Sobre a artesã" optional htmlFor="c-bio"><Textarea id="c-bio" value={d.artisan_bio ?? ""} onChange={(e) => set({ artisan_bio: e.target.value })} placeholder="Conte sua história com o artesanato." /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="WhatsApp para encomendas" htmlFor="c-wa" hint="Sem ele, o botão de encomenda não aparece."><PhoneInput id="c-wa" value={d.whatsapp ?? ""} onChange={(v) => set({ whatsapp: v })} /></Field>
              <Field label="Instagram" optional htmlFor="c-ig"><Input id="c-ig" value={d.instagram ?? ""} onChange={(e) => set({ instagram: e.target.value.replace(/^@/, "").replace(/\s/g, "") })} /></Field>
            </div>
          </Card>
          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Visual</h2>
            <Field label="Logotipo"><ImagePicker value={d.logo_url} onChange={(u) => set({ logo_url: u })} folder="catalogo-logo" label="Enviar logotipo" round maxSide={600} /></Field>
            <Field label="Foto de capa"><ImagePicker value={d.cover_url} onChange={(u) => set({ cover_url: u })} folder="catalogo-capa" label="Enviar capa" aspect="wide" maxSide={1800} /></Field>
            <fieldset><legend className="text-sm font-bold text-cocoa-deep">Cor principal</legend>
              <div className="mt-2 flex flex-wrap gap-2">{COLORS.map((c) => <button key={c} type="button" aria-label={`Cor ${c}`} aria-pressed={d.primary_color === c} onClick={() => set({ primary_color: c })} className={`h-11 w-11 rounded-full border-4 ${d.primary_color === c ? "border-ink" : "border-white"} shadow-soft`} style={{ background: c }} />)}</div>
            </fieldset>
            <fieldset><legend className="text-sm font-bold text-cocoa-deep">Cor de fundo</legend>
              <div className="mt-2 flex flex-wrap gap-2">{BGS.map((c) => <button key={c} type="button" aria-label={`Fundo ${c}`} aria-pressed={d.background_color === c} onClick={() => set({ background_color: c })} className={`h-11 w-11 rounded-full border-4 ${d.background_color === c ? "border-ink" : "border-line"}`} style={{ background: c }} />)}</div>
            </fieldset>
          </Card>
          <Card>
            <h2 className="text-lg font-extrabold">Produtos no catálogo ({visibleCount})</h2>
            <p className="text-[15px] text-muted">Use as setas para mudar a ordem e o olho para mostrar ou ocultar. <Link to="/produtos/novo" className="font-bold text-rose-deep underline">Adicionar produto</Link></p>
            {products.isLoading ? <Spinner /> : !(products.data ?? []).length ? <p className="mt-3 text-muted">Você ainda não tem produtos.</p> : (
              <ul className="mt-3 divide-y divide-line">
                {(products.data ?? []).map((p, i) => (
                  <li key={p.id} className="flex items-center gap-2 py-2">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-sand">{p.product_images?.[0] && <img src={[...p.product_images].sort((a, b) => a.position - b.position)[0].url} alt="" className="h-full w-full object-cover" />}</div>
                    <Link to={`/produtos/${p.id}`} className={`min-w-0 flex-1 ${p.visible_in_catalog ? "" : "opacity-50"}`}><p className="truncate font-bold">{p.name}</p><p className="text-sm text-muted">{p.hide_price ? "Consulte o valor" : formatBRL(p.price_cents)}</p></Link>
                    <button aria-label="Subir" className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-sand disabled:opacity-30" disabled={i === 0} onClick={() => reorder(i, -1)}><ArrowUp className="h-4 w-4" /></button>
                    <button aria-label="Descer" className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-sand disabled:opacity-30" disabled={i === products.data!.length - 1} onClick={() => reorder(i, 1)}><ArrowDown className="h-4 w-4" /></button>
                    <button aria-label={p.visible_in_catalog ? "Ocultar do catálogo" : "Mostrar no catálogo"} className={`inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-sand ${p.visible_in_catalog ? "text-sage-deep" : "text-muted"}`} onClick={() => toggleVisible(p)}>{p.visible_in_catalog ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="grid gap-2">
            <Button loading={saving} onClick={() => save()}>Salvar catálogo</Button>
            <Button variant="secondary" icon={<Eye className="h-4 w-4" />} disabled={!cat.data} onClick={async () => {
              const { data, error } = await supabase.rpc("preview_my_catalog");
              if (error) return toast.error(friendlyError(error));
              setPreview(data as PublicCatalog);
            }}>Visualizar antes de publicar</Button>
            {cat.data && (cat.data.published
              ? <Button variant="ghost" icon={<EyeOff className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: "Despublicar catálogo?", message: "Quem abrir o link vai ver que o catálogo não está disponível.", confirmLabel: "Despublicar" })) save({ published: false }); }}>Despublicar</Button>
              : <Button variant="sage" icon={<Globe className="h-4 w-4" />} onClick={() => save({ published: true })}>Publicar catálogo</Button>)}
            {!cat.data && <p className="text-sm text-muted">Salve para liberar a prévia e a publicação.</p>}
          </Card>
          {cat.data?.published && (
            <Card className="grid gap-2">
              <h2 className="text-lg font-extrabold">Compartilhar</h2>
              <p className="break-all text-sm text-muted">{url}</p>
              <Button variant="secondary" icon={<Copy className="h-4 w-4" />} onClick={async () => { if (await copyText(url)) toast.success("Link copiado."); }}>Copiar link</Button>
              <a href={waLink(null, `Conheça meu catálogo: ${url}`)} target="_blank" rel="noopener noreferrer" className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sage-deep font-bold text-white"><MessageCircle className="h-4 w-4" />Enviar pelo WhatsApp</a>
              <a href={url} target="_blank" rel="noopener noreferrer" className="flex min-h-[44px] items-center justify-center gap-2 font-bold text-rose-deep"><ExternalLink className="h-4 w-4" />Abrir catálogo</a>
              <Button variant="secondary" icon={<QrCode className="h-4 w-4" />} onClick={async () => setQr(await QRCode.toDataURL(url, { width: 1024, margin: 2, color: { dark: "#3D3532", light: "#FFFFFF" } }))}>Gerar QR Code</Button>
              {qr && <div className="text-center"><img src={qr} alt="QR Code do catálogo" className="mx-auto w-48 rounded-xl border border-line" /><Button size="sm" variant="ghost" onClick={() => downloadBlob(dataUrlToBlob(qr), `qrcode-${d.slug}.png`)}>Baixar QR Code</Button></div>}
            </Card>
          )}
        </aside>
      </div>
      {preview && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-white">
          <button onClick={() => setPreview(null)} className="fixed right-3 top-12 z-[60] inline-flex min-h-[44px] items-center gap-1 rounded-full bg-cocoa-deep px-4 font-bold text-white shadow-lift"><X className="h-4 w-4" />Fechar prévia</button>
          <CatalogView c={preview} preview />
        </div>
      )}
    </div>
  );
}
