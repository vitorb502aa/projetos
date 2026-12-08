import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Search, Mail, MessageCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { waLink } from "@/lib/whatsapp";
import { HELP_TOPICS } from "@/data/help";
import { Card, Input, PageHeader } from "@/components/ui";
import { supportContacts, useSupport } from "@/hooks/support";

export default function Help() {
  const loc = useLocation();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(loc.hash ? loc.hash.slice(1) : null);
  const support = supportContacts(useSupport().data);
  const extra = useQuery({ queryKey: ["help_articles"], staleTime: 10 * 60_000, queryFn: async () => (await supabase.from("help_articles").select("id,title,body").eq("active", true).order("position")).data ?? [] });
  const topics = useMemo(() => HELP_TOPICS.filter((t) => !q || `${t.title} ${t.summary} ${t.steps.join(" ")}`.toLowerCase().includes(q.toLowerCase())), [q]);
  const articles = (extra.data ?? []).filter((a) => !q || `${a.title} ${a.body}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Central de ajuda" subtitle="Passo a passo das principais tarefas do ateliê." />
      <div className="relative mb-4"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar na ajuda" className="pl-10" placeholder="O que você quer aprender?" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <ul className="space-y-2">
        {topics.map((t) => {
          const isOpen = open === t.id || !!q;
          return (
            <li key={t.id} id={t.id} className="card overflow-hidden">
              <button type="button" aria-expanded={isOpen} onClick={() => setOpen(open === t.id ? null : t.id)} className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left">
                <span><span className="block font-extrabold text-cocoa-deep">{t.title}</span><span className="block text-sm text-muted">{t.summary}</span></span>
                <ChevronDown className={`h-5 w-5 shrink-0 transition ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="border-t border-line px-4 pb-4 pt-3">
                  <ol className="list-decimal space-y-2 pl-5 text-[15px]">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                  {t.tip && <p className="mt-3 rounded-xl bg-sage-mist px-3 py-2 text-sm text-ink">{t.tip}</p>}
                  {t.link && <Link to={t.link.to} className="mt-3 inline-flex min-h-[44px] items-center font-bold text-rose-deep underline">{t.link.label}</Link>}
                </div>
              )}
            </li>
          );
        })}
        {articles.map((a) => (
          <li key={a.id} className="card p-4"><h2 className="font-extrabold">{a.title}</h2><p className="mt-1 whitespace-pre-line text-[15px]">{a.body}</p></li>
        ))}
      </ul>
      {topics.length === 0 && articles.length === 0 && <p className="mt-4 text-center text-muted">Nada encontrado para "{q}".</p>}
      <Card className="mt-6">
        <h2 className="font-extrabold">Ainda com dúvida?</h2>
        {support.email || support.whatsapp ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {support.email && <a className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sand px-3 font-bold" href={`mailto:${support.email}`}><Mail className="h-4 w-4" />{support.email}</a>}
            {support.whatsapp && <a className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sage-deep px-3 font-bold text-white" href={waLink(support.whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Falar no WhatsApp</a>}
            {support.hours && <p className="w-full text-sm text-muted">Atendimento: {support.hours}</p>}
            {support.message && <p className="w-full text-sm">{support.message}</p>}
          </div>
        ) : <p className="mt-1 text-sm text-muted">O canal de suporte ainda não foi configurado.</p>}
      </Card>
    </div>
  );
}
