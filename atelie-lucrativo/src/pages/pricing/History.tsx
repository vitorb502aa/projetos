import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Calculator, Search } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { Card, EmptyState, ErrorState, Input, LinkButton, PageHeader, Spinner } from "@/components/ui";
import { formatBRL } from "@/lib/money";
import { formatDateTime } from "@/lib/dates";
import type { PricingCalculation } from "@/types/db";

export default function PricingHistory() {
  const [q, setQ] = useState("");
  const list = useQuery({ queryKey: ["pricing", "list"], queryFn: async () => must(supabase.from("pricing_calculations").select("id,name,mode,total_cost_cents,suggested_price_cents,final_price_cents,profit_cents,updated_at").order("updated_at", { ascending: false }).limit(300)) as Promise<PricingCalculation[]> });
  const items = (list.data ?? []).filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader title="Cálculos salvos" back="/precificacao" actions={<LinkButton to="/precificacao" icon={<Calculator className="h-4 w-4" />}>Novo cálculo</LinkButton>} />
      <div className="relative mb-4"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar cálculos" className="pl-10" placeholder="Pesquisar pelo nome da peça" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorState error={friendlyError(list.error)} onRetry={() => list.refetch()} /> : items.length === 0 ? (
        <EmptyState icon={<Calculator className="h-6 w-6" />} title={q ? "Nenhum cálculo com esse nome" : "Nenhum cálculo salvo ainda"} action={!q && <LinkButton to="/precificacao">Calcular o preço de uma peça</LinkButton>}>
          {!q && "Cada cálculo salvo fica aqui para editar, duplicar ou transformar em produto."}
        </EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((c) => (
            <li key={c.id}>
              <Link to={`/precificacao/${c.id}`}>
                <Card className="transition hover:border-rose">
                  <p className="font-extrabold text-cocoa-deep">{c.name}</p>
                  <p className="text-sm text-muted">{c.mode === "avancado" ? "Avançado" : "Simples"} • {formatDateTime(c.updated_at)}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                    <div><p className="text-muted">Custo</p><p className="font-bold tabular">{formatBRL(c.total_cost_cents)}</p></div>
                    <div><p className="text-muted">Preço</p><p className="font-bold text-rose-ink tabular">{formatBRL(c.final_price_cents)}</p></div>
                    <div><p className="text-muted">Lucro</p><p className={`font-bold tabular ${c.profit_cents < 0 ? "text-danger" : "text-sage-deep"}`}>{formatBRL(c.profit_cents)}</p></div>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
