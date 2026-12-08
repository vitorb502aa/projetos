import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, Search, Copy, ClipboardPlus, Check } from "lucide-react";
import { clsx } from "clsx";
import { supabase, must } from "@/lib/supabase";
import { useSave } from "@/hooks/data";
import { useToast } from "@/components/feedback";
import { copyText } from "@/lib/whatsapp";
import { allPalettes, PALETTE_CATEGORIES, type Palette } from "@/data/palettes";
import { useAdminPalettes } from "@/hooks/palettes";
import { Card, EmptyState, Input, PageHeader, Select } from "@/components/ui";

export default function Palettes() {
  const toast = useToast();
  const qc = useQueryClient();
  const admin = useAdminPalettes();
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const favs = useQuery({ queryKey: ["favorite_palettes"], queryFn: async () => (await must(supabase.from("favorite_palettes").select("palette_key")) as { palette_key: string }[]).map((r) => r.palette_key) });
  const toggleFav = useSave(async (key: string) => (favs.data ?? []).includes(key)
    ? must(supabase.from("favorite_palettes").delete().eq("palette_key", key))
    : must(supabase.from("favorite_palettes").insert({ palette_key: key })), { onSuccess: () => qc.invalidateQueries({ queryKey: ["favorite_palettes"] }) });

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const palettes = useMemo(() => allPalettes(), [admin.data]);
  const categories = useMemo(() => Array.from(new Set([...PALETTE_CATEGORIES, ...palettes.map((p) => p.category)])), [palettes]);
  const fav = new Set(favs.data ?? []);
  const list = palettes.filter((p) => (!cat || p.category === cat) && (!onlyFav || fav.has(p.key)) && (!q || `${p.name} ${p.theme} ${p.category}`.toLowerCase().includes(q.toLowerCase())));

  const copy = async (text: string, id: string) => { if (await copyText(text)) { setCopied(id); setTimeout(() => setCopied(null), 1500); toast.success(`${text.includes(" ") ? "Códigos copiados" : `${text} copiado`}.`); } };

  return (
    <div>
      <PageHeader title="Paletas de cores" subtitle={`${palettes.length} combinações para peças, embalagens e artes. Toque em uma cor para copiar o código.`} />
      <p className="mb-4 rounded-xl bg-lavender/70 px-3 py-2 text-sm">As cores da tela são uma referência visual. Elas podem variar entre aparelhos e não correspondem a códigos de fios ou tecidos de nenhuma marca.</p>
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_220px_auto]">
        <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar paletas" className="pl-10" placeholder="Pesquisar por nome ou tema" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{categories.map((c) => <option key={c}>{c}</option>)}</Select>
        <button type="button" aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)} className={clsx("inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 font-bold", onlyFav ? "border-rose-deep bg-blush text-rose-ink" : "border-line bg-white")}><Heart className={clsx("h-4 w-4", onlyFav && "fill-current")} />Favoritas ({fav.size})</button>
      </div>
      {list.length === 0 ? <EmptyState title={onlyFav ? "Nenhuma favorita ainda" : "Nenhuma paleta encontrada"}>{onlyFav && "Toque no coração de uma paleta para guardá-la aqui."}</EmptyState> : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => <PaletteCard key={p.key} p={p} fav={fav.has(p.key)} copied={copied} onFav={() => toggleFav.mutate(p.key)} onCopy={copy} />)}
        </ul>
      )}
    </div>
  );
}

function PaletteCard({ p, fav, copied, onFav, onCopy }: { p: Palette; fav: boolean; copied: string | null; onFav: () => void; onCopy: (t: string, id: string) => void }) {
  return (
    <li>
      <Card className="h-full p-0 sm:p-0">
        <div className="flex h-24 overflow-hidden rounded-t-2xl">
          {p.colors.map((c, i) => (
            <button key={i} type="button" onClick={() => onCopy(c, `${p.key}-${i}`)} className="group relative flex-1" style={{ background: c }} aria-label={`Copiar cor ${c}`}>
              {copied === `${p.key}-${i}` && <Check className="absolute inset-0 m-auto h-6 w-6 text-white drop-shadow" />}
            </button>
          ))}
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div><p className="font-extrabold">{p.name}</p><p className="text-sm text-muted">{p.category}{p.theme ? ` • ${p.theme}` : ""}</p></div>
            <button type="button" onClick={onFav} aria-pressed={fav} aria-label={fav ? "Remover das favoritas" : "Favoritar paleta"} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-rose-deep hover:bg-blush"><Heart className={clsx("h-5 w-5", fav && "fill-current")} /></button>
          </div>
          <p className="mt-1 font-mono text-xs text-muted">{p.colors.join(" ")}</p>
          {p.tips && <p className="mt-2 text-sm">{p.tips}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => onCopy(p.colors.join(" "), `${p.key}-all`)} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-bold hover:border-rose"><Copy className="h-4 w-4" />Copiar códigos</button>
            <Link to={`/encomendas/nova?paleta=${encodeURIComponent(p.key)}`} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-bold hover:border-rose"><ClipboardPlus className="h-4 w-4" />Usar em encomenda</Link>
          </div>
        </div>
      </Card>
    </li>
  );
}
