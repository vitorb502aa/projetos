import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Package, Plus, Search, Eye, EyeOff } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { Badge, Card, EmptyState, ErrorState, Input, LinkButton, PageHeader, Select, Spinner } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { AVAILABILITY } from "@/lib/labels";
import type { Product, ProductCategory } from "@/types/db";

export default function Products() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [archived, setArchived] = useState(false);
  const cats = useQuery({ queryKey: ["product_categories"], queryFn: async () => must(supabase.from("product_categories").select("*").order("position").order("name")) as Promise<ProductCategory[]> });
  const list = useQuery({
    queryKey: ["products", { archived }],
    queryFn: async () => {
      let qq = supabase.from("products").select("*, product_images(url,position)").order("position").order("created_at", { ascending: false });
      qq = archived ? qq.not("archived_at", "is", null) : qq.is("archived_at", null);
      return must(qq) as Promise<Product[]>;
    },
  });
  const items = (list.data ?? []).filter((p) => (!q || p.name.toLowerCase().includes(q.toLowerCase())) && (!cat || p.category_id === cat));
  return (
    <div>
      <PageHeader title="Produtos" subtitle="As peças que você vende. Elas aparecem no catálogo, nos orçamentos e nas encomendas." actions={<LinkButton to="/produtos/novo" icon={<Plus className="h-4 w-4" />}>Novo produto</LinkButton>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px_160px]">
        <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar produtos" className="pl-10" placeholder="Pesquisar produto" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{(cats.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        <Select aria-label="Situação" value={archived ? "1" : ""} onChange={(e) => setArchived(!!e.target.value)}><option value="">Ativos</option><option value="1">Arquivados</option></Select>
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorState error={friendlyError(list.error)} onRetry={() => list.refetch()} /> : items.length === 0 ? (
        <EmptyState icon={<Package className="h-6 w-6" />} title={list.data?.length ? "Nenhum produto encontrado" : "Cadastre seu primeiro produto"} action={!list.data?.length && <><LinkButton to="/produtos/novo">Adicionar produto</LinkButton><LinkButton variant="secondary" to="/precificacao">Calcular preço primeiro</LinkButton></>}>
          {!list.data?.length && "Dica: calcule o preço na calculadora e toque em Virar produto. O custo já vem preenchido."}
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => {
            const img = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position)[0]?.url;
            return (
              <li key={p.id}>
                <Link to={`/produtos/${p.id}`} className="card block h-full overflow-hidden transition hover:border-rose">
                  <div className="aspect-square bg-sand">{img ? <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-rose"><Package className="h-10 w-10" /></div>}</div>
                  <div className="p-3">
                    <p className="line-clamp-2 font-extrabold leading-tight text-cocoa-deep">{p.name}</p>
                    <p className="mt-1 font-bold text-rose-ink tabular">{p.promo_price_cents ? <><s className="mr-1 font-normal text-muted">{formatBRL(p.price_cents)}</s>{formatBRL(p.promo_price_cents)}</> : formatBRL(p.price_cents)}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <Badge tone={p.visible_in_catalog ? "sage" : "neutral"}>{p.visible_in_catalog ? <><Eye className="h-3 w-3" />No catálogo</> : <><EyeOff className="h-3 w-3" />Oculto</>}</Badge>
                      {p.availability !== "sob_encomenda" && <Badge tone={p.availability === "indisponivel" ? "amber" : "lavender"}>{AVAILABILITY[p.availability]}</Badge>}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {list.data && list.data.length > 0 && <Card className="mt-6"><p className="text-[15px] text-muted">A ordem dos produtos no catálogo pode ser ajustada em <Link to="/catalogo" className="font-bold text-rose-deep underline">Catálogo digital</Link>.</p></Card>}
    </div>
  );
}
