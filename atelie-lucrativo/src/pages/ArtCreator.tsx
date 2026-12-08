import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, ImagePlus, Save, Trash2, FolderOpen, X } from "lucide-react";
import { clsx } from "clsx";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave } from "@/hooks/data";
import { useProfile } from "@/hooks/auth";
import { useToast, useConfirm } from "@/components/feedback";
import { shareOrDownload } from "@/lib/whatsapp";
import { formatDateTime } from "@/lib/dates";
import { DESIGN_TEMPLATES, DESIGN_CATEGORIES, FORMATS, colorsFromPalette, type DesignColors, type FormatKey } from "@/data/designTemplates";
import { allPalettes } from "@/data/palettes";
import { FONT, loadImage, renderArt } from "@/lib/artRender";
import { Button, Card, Field, IconButton, Input, Modal, PageHeader, Select, Spinner, Textarea, Toggle } from "@/components/ui";
import type { Product } from "@/types/db";

type State = { template: string; format: FormatKey; title: string; subtitle: string; body: string; badge: string; footer: string; colors: DesignColors; useLogo: boolean; photoUrl: string | null };
type SavedDesign = { id: string; template_key: string; format: FormatKey; data: Partial<State>; updated_at: string };

function fromTemplate(key: string, prev?: Partial<State>): State {
  const t = DESIGN_TEMPLATES.find((x) => x.key === key) ?? DESIGN_TEMPLATES[0];
  return { template: t.key, format: prev?.format ?? "quadrado", title: t.title, subtitle: t.subtitle, body: t.body, badge: t.badge, footer: prev?.footer ?? "", colors: t.colors, useLogo: prev?.useLogo ?? true, photoUrl: prev?.photoUrl ?? null };
}

export default function ArtCreator() {
  const { data: profile } = useProfile();
  const toast = useToast();
  const confirm = useConfirm();
  const [s, setS] = useState<State>(() => fromTemplate(DESIGN_TEMPLATES[0].key));
  const [cat, setCat] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [fontsReady, setFontsReady] = useState(false);
  const [openSaved, setOpenSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const tpl = DESIGN_TEMPLATES.find((t) => t.key === s.template)!;
  const fmt = FORMATS[s.format];

  useEffect(() => {
    if (!profile) return;
    setS((p) => (p.footer ? p : { ...p, footer: profile.instagram ? `@${profile.instagram.replace(/^@/, "")}` : profile.atelier_name ?? "" }));
  }, [profile]);

  useEffect(() => {
    let alive = true;
    Promise.all([900, 800, 700, 600, 500].map((wt) => document.fonts.load(`${wt} 40px ${FONT}`))).catch(() => null).finally(() => alive && setFontsReady(true));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!profile?.logo_url) { setLogo(null); return; }
    loadImage(profile.logo_url).then(setLogo).catch(() => setLogo(null));
  }, [profile?.logo_url]);

  const src = localPhoto ?? s.photoUrl;
  useEffect(() => {
    if (!src) { setPhoto(null); return; }
    let alive = true;
    loadImage(src).then((i) => alive && setPhoto(i)).catch(() => { if (alive) { setPhoto(null); toast.error("Não foi possível usar essa foto. Tente outra imagem."); } });
    return () => { alive = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !fontsReady) return;
    c.width = fmt.w; c.height = fmt.h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    renderArt(ctx, { layout: tpl.layout, w: fmt.w, h: fmt.h, colors: s.colors, title: s.title, subtitle: s.subtitle, body: s.body, badge: s.badge, footer: s.footer, photo, logo: s.useLogo ? logo : null });
  }, [s, photo, logo, fontsReady, fmt, tpl.layout]);

  const products = useQuery({ queryKey: ["products", "with-images"], queryFn: async () => must(supabase.from("products").select("id,name,product_images(url,position)").is("archived_at", null).order("name")) as Promise<Pick<Product, "id" | "name" | "product_images">[]> });
  const productPhotos = (products.data ?? []).flatMap((p) => (p.product_images ?? []).sort((a, b) => a.position - b.position).slice(0, 1).map((i) => ({ name: p.name, url: i.url })));

  const saved = useQuery({ queryKey: ["saved_designs"], enabled: openSaved, queryFn: async () => must(supabase.from("saved_designs").select("*").order("updated_at", { ascending: false }).limit(30)) as Promise<SavedDesign[]> });
  const save = useSave(async () => {
    const data = { title: s.title, subtitle: s.subtitle, body: s.body, badge: s.badge, footer: s.footer, colors: s.colors, useLogo: s.useLogo, photoUrl: s.photoUrl };
    const row = { template_key: s.template, format: s.format, data };
    const r = savedId ? await must(supabase.from("saved_designs").update(row).eq("id", savedId).select().single()) : await must(supabase.from("saved_designs").insert(row).select().single());
    return r as unknown as SavedDesign;
  }, { invalidate: [["saved_designs"]], success: () => localPhoto ? "Arte salva. A foto enviada do aparelho não fica guardada; escolha de novo ao abrir." : "Arte salva.", onSuccess: (r) => setSavedId(r.id) });
  const del = useSave(async (id: string) => must(supabase.from("saved_designs").delete().eq("id", id)), { invalidate: [["saved_designs"]], success: "Arte excluída." });

  const set = <K extends keyof State>(k: K, v: State[K]) => setS((p) => ({ ...p, [k]: v }));
  const palettes = useMemo(() => allPalettes(), []);
  const list = DESIGN_TEMPLATES.filter((t) => !cat || t.category === cat);

  async function exportPNG() {
    const c = canvas.current;
    if (!c) return;
    if (tpl.needsPhoto && !photo && !(await confirm({ title: "Baixar sem foto?", message: "Este modelo foi feito para foto. Sem ela, a imagem sai com o aviso \"Adicione uma foto\".", confirmLabel: "Baixar assim mesmo" }))) return;
    setBusy(true);
    try {
      const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/png"));
      if (!blob) throw new Error("Falha ao gerar a imagem.");
      const r = await shareOrDownload(blob, `arte-${s.template}-${s.format}.png`, s.title || "Arte");
      toast.success(r === "shared" ? "Arte pronta para compartilhar." : "Imagem PNG baixada.");
    } catch (e) {
      toast.error(e instanceof DOMException && e.name === "SecurityError" ? "A foto escolhida bloqueou a exportação. Envie a foto do seu aparelho." : friendlyError(e));
    } finally { setBusy(false); }
  }

  return (
    <div>
      <PageHeader title="Criador de artes" subtitle="Escolha um modelo, troque textos, foto e cores e baixe a imagem pronta." actions={<><Button variant="secondary" icon={<FolderOpen className="h-4 w-4" />} onClick={() => setOpenSaved(true)}>Minhas artes</Button></>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="order-2 space-y-4 lg:order-1">
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-extrabold">Modelo</h2><Select aria-label="Categoria de modelo" className="max-w-[240px]" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{DESIGN_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {list.map((t) => (
                <li key={t.key}><button type="button" onClick={() => { setS((p) => fromTemplate(t.key, p)); setSavedId(null); }} aria-pressed={s.template === t.key} className={clsx("flex min-h-[64px] w-full items-center gap-2 rounded-xl border p-2 text-left text-sm font-bold", s.template === t.key ? "border-rose-deep bg-blush text-rose-ink" : "border-line bg-white hover:border-rose")}>
                  <span className="flex h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-line" aria-hidden>{[t.colors.bg, t.colors.soft, t.colors.accent].map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</span>
                  <span><span className="block leading-tight">{t.name}</span><span className="block text-xs font-semibold text-muted">{t.category}</span></span>
                </button></li>
              ))}
            </ul>
            {tpl.note && <p className="mt-3 rounded-xl bg-amber-mist px-3 py-2 text-sm font-semibold text-amber">{tpl.note}</p>}
          </Card>
          <Card>
            <h2 className="mb-3 font-extrabold">Textos</h2>
            <div className="grid gap-4">
              <Field label="Formato" htmlFor="ar-f"><Select id="ar-f" value={s.format} onChange={(e) => set("format", e.target.value as FormatKey)}>{(Object.keys(FORMATS) as FormatKey[]).map((k) => <option key={k} value={k}>{FORMATS[k].label}</option>)}</Select></Field>
              <Field label={tpl.layout === "quote" ? "Detalhe (opcional, ex.: produto comprado)" : "Título"} htmlFor="ar-t"><Input id="ar-t" maxLength={90} value={s.title} onChange={(e) => set("title", e.target.value)} /></Field>
              <Field label={tpl.layout === "quote" ? "Nome de quem escreveu" : "Subtítulo"} htmlFor="ar-s"><Input id="ar-s" maxLength={120} value={s.subtitle} onChange={(e) => set("subtitle", e.target.value)} /></Field>
              {(tpl.layout === "text" || tpl.layout === "list" || tpl.layout === "quote") && <Field label={tpl.layout === "list" ? "Itens (um por linha)" : tpl.layout === "quote" ? "Depoimento" : "Texto"} htmlFor="ar-b"><Textarea id="ar-b" rows={4} maxLength={400} value={s.body} onChange={(e) => set("body", e.target.value)} /></Field>}
              {(tpl.layout === "text" || tpl.layout === "split") && <Field label={tpl.layout === "split" ? "Preço ou destaque" : "Destaque"} htmlFor="ar-bd" optional><Input id="ar-bd" maxLength={40} value={s.badge} onChange={(e) => set("badge", e.target.value)} /></Field>}
              <Field label="Rodapé" htmlFor="ar-ft" optional hint="Seu @ do Instagram, WhatsApp ou nome do ateliê."><Input id="ar-ft" maxLength={60} value={s.footer} onChange={(e) => set("footer", e.target.value)} /></Field>
              <Toggle label="Mostrar meu logotipo" description={profile?.logo_url ? undefined : "Envie o logotipo em Perfil para usar aqui."} checked={s.useLogo && !!profile?.logo_url} onChange={(v) => set("useLogo", v)} />
            </div>
          </Card>
          {tpl.needsPhoto && (
            <Card>
              <h2 className="mb-3 font-extrabold">Foto</h2>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (localPhoto) URL.revokeObjectURL(localPhoto); setLocalPhoto(URL.createObjectURL(f)); } e.target.value = ""; }} />
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" icon={<ImagePlus className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>Escolher do aparelho</Button>
                {(localPhoto || s.photoUrl) && <Button variant="ghost" icon={<X className="h-4 w-4" />} onClick={() => { if (localPhoto) URL.revokeObjectURL(localPhoto); setLocalPhoto(null); set("photoUrl", null); }}>Remover foto</Button>}
              </div>
              {productPhotos.length > 0 && (
                <>
                  <p className="mb-2 mt-4 text-sm font-bold text-muted">Ou use a foto de um produto</p>
                  <ul className="flex gap-2 overflow-x-auto pb-1">
                    {productPhotos.map((p) => (
                      <li key={p.url}><button type="button" onClick={() => { setLocalPhoto(null); set("photoUrl", p.url); }} className={clsx("block h-20 w-20 overflow-hidden rounded-xl border-2", s.photoUrl === p.url && !localPhoto ? "border-rose-deep" : "border-transparent")} title={p.name} aria-label={`Usar foto de ${p.name}`}><img src={p.url} alt="" className="h-full w-full object-cover" crossOrigin="anonymous" /></button></li>
                    ))}
                  </ul>
                </>
              )}
            </Card>
          )}
          <Card>
            <h2 className="mb-3 font-extrabold">Cores</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(["bg", "soft", "accent", "text"] as const).map((k) => (
                <label key={k} className="flex min-h-[48px] items-center gap-2 rounded-xl border border-line bg-white px-2 text-sm font-bold">
                  <input type="color" className="h-9 w-9 cursor-pointer rounded border-0 bg-transparent" value={s.colors[k]} onChange={(e) => set("colors", { ...s.colors, [k]: e.target.value })} />
                  {{ bg: "Fundo", soft: "Apoio", accent: "Destaque", text: "Texto" }[k]}
                </label>
              ))}
            </div>
            <Field label="Aplicar uma paleta" htmlFor="ar-pal"><Select id="ar-pal" value="" onChange={(e) => { const p = palettes.find((x) => x.key === e.target.value); if (p) set("colors", colorsFromPalette(p.colors)); }}><option value="">Escolha uma paleta…</option>{palettes.map((p) => <option key={p.key} value={p.key}>{p.category} • {p.name}</option>)}</Select></Field>
          </Card>
        </div>

        <div className="order-1 lg:order-2">
          <div className="lg:sticky lg:top-6">
            <div className="card overflow-hidden p-3">
              {!fontsReady && <Spinner label="Preparando" />}
              <canvas ref={canvas} aria-label="Pré-visualização da arte" role="img" className={clsx("mx-auto block h-auto w-full rounded-xl", s.format === "stories" && "max-w-[300px]", !fontsReady && "hidden")} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button icon={<Download className="h-4 w-4" />} loading={busy} onClick={exportPNG}>Baixar PNG</Button>
              <Button variant="secondary" icon={<Save className="h-4 w-4" />} loading={save.isPending} onClick={() => save.mutate(undefined)}>{savedId ? "Salvar alterações" : "Salvar arte"}</Button>
            </div>
            <p className="mt-2 text-center text-xs text-muted">{fmt.w}×{fmt.h} pixels • PNG</p>
          </div>
        </div>
      </div>

      <Modal open={openSaved} onClose={() => setOpenSaved(false)} title="Minhas artes">
        {saved.isLoading ? <Spinner /> : !saved.data?.length ? <p className="text-muted">Nenhuma arte salva ainda.</p> : (
          <ul className="space-y-2">
            {saved.data.map((d) => {
              const t = DESIGN_TEMPLATES.find((x) => x.key === d.template_key);
              return (
                <li key={d.id} className="flex items-center gap-2 rounded-xl border border-line bg-white p-2">
                  <button type="button" className="min-h-[44px] flex-1 text-left" onClick={() => { setS({ ...fromTemplate(d.template_key), ...d.data, template: d.template_key, format: d.format } as State); setLocalPhoto(null); setSavedId(d.id); setOpenSaved(false); }}>
                    <span className="block font-bold">{d.data.title || t?.name || "Arte"}</span>
                    <span className="block text-sm text-muted">{t?.name} • {FORMATS[d.format]?.label} • {formatDateTime(d.updated_at)}</span>
                  </button>
                  <IconButton label="Excluir arte" onClick={async () => { if (await confirm({ title: "Excluir arte salva?", message: d.data.title || t?.name || "", confirmLabel: "Excluir", danger: true })) { del.mutate(d.id); if (savedId === d.id) setSavedId(null); } }}><Trash2 className="h-4 w-4" /></IconButton>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </div>
  );
}
