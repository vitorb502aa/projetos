import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase, must } from "@/lib/supabase";
import { CatalogView } from "@/components/CatalogView";
import { Spinner } from "@/components/ui";
import { LogoMark } from "@/components/Logo";
import type { PublicCatalog as PC } from "@/types/db";

function setMeta(name: string, content: string, prop = false) {
  const attr = prop ? "property" : "name";
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!el) { el = document.createElement("meta"); el.setAttribute(attr, name); document.head.appendChild(el); }
  el.content = content;
}

export default function PublicCatalog() {
  const { slug } = useParams();
  const q = useQuery({ queryKey: ["public_catalog", slug], queryFn: async () => must(supabase.rpc("get_public_catalog", { p_slug: slug })) as Promise<PC | null>, staleTime: 60_000, retry: 1 });
  useEffect(() => {
    const c = q.data;
    if (!c) return;
    document.title = `${c.title} — catálogo`;
    const desc = (c.description || `Conheça os produtos de ${c.title}.`).slice(0, 160);
    setMeta("description", desc);
    setMeta("og:title", c.title, true);
    setMeta("og:description", desc, true);
    if (c.cover_url || c.logo_url) setMeta("og:image", (c.cover_url || c.logo_url)!, true);
    setMeta("theme-color", c.primary_color);
  }, [q.data]);
  if (q.isLoading) return <div className="flex min-h-screen items-center justify-center"><Spinner /></div>;
  if (q.error) return <Message title="Não foi possível abrir o catálogo" text="Verifique sua internet e tente de novo." />;
  if (!q.data) return <Message title="Catálogo não encontrado" text="Este endereço não existe ou o catálogo não está publicado no momento." />;
  return <CatalogView c={q.data} />;
}

function Message({ title, text }: { title: string; text: string }) {
  return <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center"><LogoMark className="h-14 w-14" /><h1 className="mt-4 text-2xl font-extrabold">{title}</h1><p className="mt-2 text-muted">{text}</p></div>;
}
