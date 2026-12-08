import { useMemo, useState } from "react";
import { MessageCircle, AtSign, Clock, Ruler, Sparkles, X, ChevronLeft, ChevronRight } from "lucide-react";
import { formatBRL } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { AVAILABILITY } from "@/lib/labels";
import type { PublicCatalog } from "@/types/db";

/** Página do catálogo: usada na rota pública e na prévia. Só recebe campos públicos. */
export function CatalogView({ c, preview }: { c: PublicCatalog; preview?: boolean }) {
  const [cat, setCat] = useState<string>("");
  const [open, setOpen] = useState<PublicCatalog["products"][number] | null>(null);
  const [img, setImg] = useState(0);
  const products = useMemo(() => c.products.filter((p) => !cat || p.category_id === cat), [c.products, cat]);
  const accent = c.primary_color || "#9A5C65";
  const msg = (name: string) => `Olá! Vi o produto ${name} no seu catálogo e gostaria de saber mais sobre uma encomenda.`;

  return (
    <div style={{ background: c.background_color || "#FFFAF7" }} className="min-h-screen text-ink">
      {preview && <div className="sticky top-0 z-20 bg-cocoa-deep px-4 py-2 text-center text-sm font-bold text-white">Prévia: é assim que as clientes veem seu catálogo</div>}
      <header className="relative">
        <div className="h-44 w-full overflow-hidden sm:h-64" style={{ background: `${accent}22` }}>
          {c.cover_url && <img src={c.cover_url} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="mx-auto -mt-12 max-w-5xl px-4">
          <div className="flex items-end gap-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-white shadow-soft">
              {c.logo_url ? <img src={c.logo_url} alt={`Logotipo de ${c.title}`} className="h-full w-full object-cover" /> : <span className="text-3xl font-extrabold" style={{ color: accent }}>{c.title.slice(0, 1)}</span>}
            </div>
            <div className="pb-1"><h1 className="text-2xl font-extrabold sm:text-3xl" style={{ color: accent }}>{c.title}</h1>
              {c.instagram && <a href={`https://instagram.com/${c.instagram.replace(/^@/, "")}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[32px] items-center gap-1 text-sm font-bold text-cocoa"><AtSign className="h-4 w-4" />@{c.instagram.replace(/^@/, "")}</a>}
            </div>
          </div>
          {c.description && <p className="mt-4 max-w-2xl whitespace-pre-line text-[16px] text-cocoa">{c.description}</p>}
          {c.whatsapp && <a href={waLink(c.whatsapp, "Olá! Vi seu catálogo e gostaria de fazer uma encomenda.")} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 font-bold text-white" style={{ background: accent }}><MessageCircle className="h-5 w-5" />Fazer uma encomenda</a>}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {c.categories.length > 0 && (
          <nav aria-label="Categorias" className="-mx-4 mb-5 overflow-x-auto px-4">
            <ul className="flex gap-2">
              {[{ id: "", name: "Todos" }, ...c.categories].map((k) => (
                <li key={k.id}><button onClick={() => setCat(k.id)} aria-pressed={cat === k.id} className="min-h-[40px] whitespace-nowrap rounded-full border px-4 text-sm font-bold transition" style={cat === k.id ? { background: accent, color: "#fff", borderColor: accent } : { borderColor: "#EADFD6", background: "#fff" }}>{k.name}</button></li>
              ))}
            </ul>
          </nav>
        )}
        {products.length === 0 ? <p className="py-12 text-center text-muted">Nenhum produto publicado ainda.</p> : (
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
            {products.map((p) => (
              <li key={p.id}>
                <button onClick={() => { setOpen(p); setImg(0); }} className="block w-full overflow-hidden rounded-2xl border border-line bg-white text-left shadow-soft transition hover:shadow-lift">
                  <div className="aspect-square bg-sand">{p.images[0] ? <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center"><Sparkles className="h-10 w-10" style={{ color: accent }} /></div>}</div>
                  <div className="p-3">
                    <p className="line-clamp-2 font-extrabold leading-tight text-cocoa-deep">{p.name}</p>
                    <Price p={p} accent={accent} />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
        {c.artisan_bio && (
          <section className="mt-12 rounded-3xl bg-white/70 p-6">
            <h2 className="text-xl font-extrabold" style={{ color: accent }}>Sobre a artesã</h2>
            <p className="mt-2 whitespace-pre-line text-[16px] text-cocoa">{c.artisan_bio}</p>
          </section>
        )}
        <p className="mt-12 text-center text-xs text-muted">Catálogo criado com o Ateliê Lucrativo</p>
      </main>

      {open && (
        <div role="dialog" aria-modal="true" aria-label={open.name} className="fixed inset-0 z-50 flex items-end justify-center bg-cocoa-deep/50 sm:items-center" onClick={() => setOpen(null)}>
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-square bg-sand sm:aspect-[4/3]">
              {open.images[img] && <img src={open.images[img]} alt={`${open.name}, foto ${img + 1}`} className="h-full w-full object-contain" />}
              <button onClick={() => setOpen(null)} aria-label="Fechar" className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90"><X className="h-5 w-5" /></button>
              {open.images.length > 1 && <>
                <button aria-label="Foto anterior" onClick={() => setImg((img - 1 + open.images.length) % open.images.length)} className="absolute left-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90"><ChevronLeft className="h-5 w-5" /></button>
                <button aria-label="Próxima foto" onClick={() => setImg((img + 1) % open.images.length)} className="absolute right-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90"><ChevronRight className="h-5 w-5" /></button>
              </>}
            </div>
            {open.images.length > 1 && <div className="flex gap-2 overflow-x-auto p-3">{open.images.map((u, i) => <button key={u} onClick={() => setImg(i)} aria-label={`Ver foto ${i + 1}`} className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${i === img ? "" : "border-transparent"}`} style={i === img ? { borderColor: accent } : {}}><img src={u} alt="" className="h-full w-full object-cover" /></button>)}</div>}
            <div className="space-y-3 p-5">
              <h2 className="text-2xl font-extrabold text-cocoa-deep">{open.name}</h2>
              <Price p={open} accent={accent} big />
              {open.description && <p className="whitespace-pre-line text-[16px] text-cocoa">{open.description}</p>}
              <ul className="space-y-1.5 text-[15px] text-cocoa">
                <li className="font-semibold">{AVAILABILITY[open.availability]}</li>
                {open.production_days ? <li className="flex items-center gap-2"><Clock className="h-4 w-4" />Produção em até {open.production_days} dias</li> : null}
                {open.dimensions && <li className="flex items-center gap-2"><Ruler className="h-4 w-4" />{open.dimensions}</li>}
                {open.materials_text && <li><strong>Materiais:</strong> {open.materials_text}</li>}
                {open.customization && <li><strong>Personalização:</strong> {open.customization}</li>}
              </ul>
              {c.whatsapp && open.availability !== "indisponivel" && <a href={waLink(c.whatsapp, msg(open.name))} target="_blank" rel="noopener noreferrer" className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl font-bold text-white" style={{ background: accent }}><MessageCircle className="h-5 w-5" />Encomendar pelo WhatsApp</a>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Price({ p, accent, big }: { p: { price_cents: number | null; promo_price_cents: number | null }; accent: string; big?: boolean }) {
  const cls = big ? "text-2xl" : "text-[15px]";
  if (p.price_cents === null) return <p className={`mt-1 font-bold ${cls}`} style={{ color: accent }}>Consulte o valor</p>;
  if (p.promo_price_cents) return <p className={`mt-1 font-extrabold tabular ${cls}`} style={{ color: accent }}><s className="mr-1.5 text-sm font-normal text-muted">{formatBRL(p.price_cents)}</s>{formatBRL(p.promo_price_cents)}</p>;
  return <p className={`mt-1 font-extrabold tabular ${cls}`} style={{ color: accent }}>{formatBRL(p.price_cents)}</p>;
}
