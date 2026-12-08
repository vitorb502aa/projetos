import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FileText, Plus, Search } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useToday } from "@/hooks/data";
import { Badge, Card, EmptyState, ErrorState, Input, LinkButton, PageHeader, Select, Spinner } from "@/components/ui";
import { BUDGET_STATUS } from "@/lib/labels";
import { formatBRL } from "@/lib/money";
import { formatDate } from "@/lib/dates";
import type { Budget, BudgetStatus } from "@/types/db";

export default function Budgets() {
  const [q, setQ] = useState("");
  const [st, setSt] = useState<"" | BudgetStatus>("");
  const today = useToday();
  const list = useQuery({ queryKey: ["budgets"], queryFn: async () => must(supabase.from("budgets").select("*").order("created_at", { ascending: false }).limit(500)) as Promise<Budget[]> });
  const items = (list.data ?? []).filter((b) => (!q || `${b.customer_name} ${b.number}`.toLowerCase().includes(q.toLowerCase())) && (!st || b.status === st));
  return (
    <div>
      <PageHeader title="Orçamentos" subtitle="Monte, envie em PDF e transforme em encomenda quando a cliente aprovar." actions={<LinkButton to="/orcamentos/novo" icon={<Plus className="h-4 w-4" />}>Novo orçamento</LinkButton>} />
      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_200px]">
        <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar orçamentos" className="pl-10" placeholder="Pesquisar pela cliente ou número" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select aria-label="Status" value={st} onChange={(e) => setSt(e.target.value as BudgetStatus | "")}><option value="">Todos os status</option>{Object.entries(BUDGET_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
      </div>
      {list.isLoading ? <Spinner /> : list.error ? <ErrorState error={friendlyError(list.error)} onRetry={() => list.refetch()} /> : items.length === 0 ? (
        <EmptyState icon={<FileText className="h-6 w-6" />} title={list.data?.length ? "Nada encontrado" : "Nenhum orçamento ainda"} action={!list.data?.length && <LinkButton to="/orcamentos/novo">Criar orçamento</LinkButton>}>{!list.data?.length && "O PDF sai com seu logotipo, os itens, prazos e condições de pagamento."}</EmptyState>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {items.map((b) => {
            const expired = b.valid_until && b.valid_until < today && ["rascunho", "enviado"].includes(b.status);
            return (
              <li key={b.id}><Link to={`/orcamentos/${b.id}`}><Card className="p-3.5 transition hover:border-rose">
                <div className="flex justify-between gap-2"><p className="truncate font-extrabold text-cocoa-deep">Nº {String(b.number).padStart(4, "0")} • {b.customer_name}</p><p className="font-bold tabular">{formatBRL(b.total_cents)}</p></div>
                <div className="mt-2 flex flex-wrap gap-1"><Badge tone={BUDGET_STATUS[b.status].tone}>{BUDGET_STATUS[b.status].label}</Badge>{expired && <Badge tone="amber">Validade vencida</Badge>}{b.order_id && <Badge tone="sage">Virou encomenda</Badge>}<Badge>{formatDate(b.issue_date)}</Badge></div>
              </Card></Link></li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
