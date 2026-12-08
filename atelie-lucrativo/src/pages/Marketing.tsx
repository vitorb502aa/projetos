import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Copy, Heart, MessageCircle, RefreshCw, Search, Trash2, Plus, Pencil, Check, Sparkles, CalendarDays, BookOpen } from "lucide-react";
import { clsx } from "clsx";
import { supabase, must, friendlyError, APP_URL } from "@/lib/supabase";
import { useSave, useToday } from "@/hooks/data";
import { useProfile } from "@/hooks/auth";
import { useToast, useConfirm } from "@/components/feedback";
import { copyText, waLink } from "@/lib/whatsapp";
import { formatBRL } from "@/lib/money";
import { addDays, formatDate } from "@/lib/dates";
import { CONTENT_TYPES, TONES, generateTexts, type ContentType, type GenInput, type Tone } from "@/data/marketing";
import { MESSAGES, MESSAGE_PURPOSES, fillTemplate, type MessageTemplate } from "@/data/messages";
import { CONTENT_IDEAS } from "@/data/contentCalendar";
import { Badge, Button, Card, EmptyState, ErrorState, Field, IconButton, Input, Modal, PageHeader, Segmented, Select, Spinner, Textarea } from "@/components/ui";
import type { Catalog, ContentItem, Product, SavedContent } from "@/types/db";

type Tab = "gerar" | "mensagens" | "calendario";

function useCatalogLink() {
  const q = useQuery({ queryKey: ["catalog"], queryFn: async () => (await supabase.from("catalogs").select("*").maybeSingle()).data as Catalog | null });
  return q.data?.published ? `${APP_URL}/catalogo/${q.data.slug}` : "";
}

export default function Marketing() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>("gerar");
  const [genSeed, setGenSeed] = useState<{ tema?: string; type?: ContentType } | null>(null);
  return (
    <div>
      <PageHeader title="Textos de divulgação" subtitle="Legendas, mensagens e um plano de publicações. Você revisa, copia e envia quando quiser." />
      <div className="mb-5"><Segmented label="Seção" value={tab} onChange={setTab} options={[{ value: "gerar", label: "Gerar textos", icon: <Sparkles className="h-4 w-4" /> }, { value: "mensagens", label: "Mensagens prontas", icon: <BookOpen className="h-4 w-4" /> }, { value: "calendario", label: "Calendário", icon: <CalendarDays className="h-4 w-4" /> }]} /></div>
      {tab === "gerar" && <Generator productId={params.get("produto")} seed={genSeed} />}
      {tab === "mensagens" && <Library />}
      {tab === "calendario" && <ContentCalendar onWrite={(tema) => { setGenSeed({ tema, type: "legenda" }); setTab("gerar"); }} />}
    </div>
  );
}

function Generator({ productId, seed }: { productId: string | null; seed: { tema?: string; type?: ContentType } | null }) {
  const { data: profile } = useProfile();
  const link = useCatalogLink();
  const toast = useToast();
  const confirm = useConfirm();
  const [type, setType] = useState<ContentType>(seed?.type ?? "legenda");
  const [tone, setTone] = useState<Tone>("carinhoso");
  const [v, setV] = useState<GenInput>({ tema: seed?.tema });
  const [round, setRound] = useState(0);
  const [texts, setTexts] = useState<string[]>([]);
  const resultsRef = useRef<HTMLDivElement>(null);

  const product = useQuery({ queryKey: ["products", productId], enabled: !!productId, queryFn: async () => must(supabase.from("products").select("*").eq("id", productId!).single()) as Promise<Product> });
  useEffect(() => {
    const p = product.data;
    if (!p) return;
    setV((old) => ({ ...old, produto: p.name, caracteristicas: p.description ?? old.caracteristicas, preco: p.hide_price ? old.preco : formatBRL(p.promo_price_cents ?? p.price_cents), prazo: p.production_days ? `${p.production_days} dias` : old.prazo }));
    setType("apresentacao");
  }, [product.data]);
  useEffect(() => { setV((old) => ({ ...old, atelie: old.atelie ?? profile?.atelier_name ?? undefined, artesanato: old.artesanato ?? profile?.craft_type ?? undefined })); }, [profile]);
  useEffect(() => { if (link) setV((old) => ({ ...old, link: old.link ?? link })); }, [link]);

  const saved = useQuery({ queryKey: ["saved_marketing_contents"], queryFn: async () => must(supabase.from("saved_marketing_contents").select("*").order("created_at", { ascending: false }).limit(50)) as Promise<SavedContent[]> });
  const fav = useSave(async (body: string) => must(supabase.from("saved_marketing_contents").insert({ content_type: type, title: v.produto || CONTENT_TYPES.find((c) => c.value === type)?.label, body })), { invalidate: [["saved_marketing_contents"]], success: "Texto salvo nos favoritos." });
  const unfav = useSave(async (id: string) => must(supabase.from("saved_marketing_contents").delete().eq("id", id)), { invalidate: [["saved_marketing_contents"]], success: "Favorito removido." });

  const generate = (r = round) => { setTexts(generateTexts(type, tone, v, r, 3)); requestAnimationFrame(() => { if (window.innerWidth < 1024) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }); };
  const set = (k: keyof GenInput) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value || undefined });
  const copy = async (t: string) => { const ok = await copyText(t); if (ok) toast.success("Texto copiado."); else toast.error("Não foi possível copiar. Selecione o texto e copie manualmente."); };

  const needsClient = ["orcamento", "lembrete_pagamento", "confirmacao", "pedido_pronto", "pos_venda", "avaliacao"].includes(type);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Card>
        <div className="grid gap-4">
          <Field label="O que você quer escrever" htmlFor="mk-type"><Select id="mk-type" value={type} onChange={(e) => setType(e.target.value as ContentType)}>{CONTENT_TYPES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select></Field>
          <Field label="Tom do texto" htmlFor="mk-tone"><Select id="mk-tone" value={tone} onChange={(e) => setTone(e.target.value as Tone)}>{TONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</Select></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Produto" htmlFor="mk-p" optional><Input id="mk-p" value={v.produto ?? ""} onChange={set("produto")} placeholder="Ex.: porta-maternidade" /></Field>
            <Field label="Tipo de artesanato" htmlFor="mk-a" optional><Input id="mk-a" value={v.artesanato ?? ""} onChange={set("artesanato")} placeholder="Ex.: crochê" /></Field>
            <Field label="Tema" htmlFor="mk-t" optional><Input id="mk-t" value={v.tema ?? ""} onChange={set("tema")} placeholder="Ex.: safári" /></Field>
            <Field label="Preço" htmlFor="mk-pr" optional hint="Deixe vazio para não citar valor."><Input id="mk-pr" value={v.preco ?? ""} onChange={set("preco")} placeholder="Ex.: R$ 180,00" /></Field>
            <Field label="Prazo de produção" htmlFor="mk-pz" optional><Input id="mk-pz" value={v.prazo ?? ""} onChange={set("prazo")} placeholder="Ex.: 15 dias" /></Field>
            <Field label="Público" htmlFor="mk-pu" optional><Input id="mk-pu" value={v.publico ?? ""} onChange={set("publico")} placeholder="Ex.: mamães de primeira viagem" /></Field>
            {needsClient && <Field label="Nome da cliente" htmlFor="mk-c" optional><Input id="mk-c" value={v.cliente ?? ""} onChange={set("cliente")} /></Field>}
            {(type === "data_comemorativa" || type === "lembrete_pagamento" || type === "pedido_pronto") && <Field label={type === "data_comemorativa" ? "Data comemorativa" : "Data"} htmlFor="mk-d" optional><Input id="mk-d" value={v.data ?? ""} onChange={set("data")} placeholder={type === "data_comemorativa" ? "Ex.: Dia das Mães" : "Ex.: 20/12"} /></Field>}
          </div>
          <Field label="Características" htmlFor="mk-ca" optional><Textarea id="mk-ca" value={v.caracteristicas ?? ""} onChange={set("caracteristicas")} placeholder="Ex.: feito com fio 100% algodão, 30 cm, nome bordado" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Objetivo" htmlFor="mk-o" optional><Input id="mk-o" value={v.objetivo ?? ""} onChange={set("objetivo")} placeholder="Ex.: abrir agenda de dezembro" /></Field>
            <Field label="Chamada para ação" htmlFor="mk-cta" optional><Input id="mk-cta" value={v.cta ?? ""} onChange={set("cta")} placeholder="Ex.: chame no WhatsApp" /></Field>
          </div>
          <Field label="Link (catálogo ou WhatsApp)" htmlFor="mk-l" optional hint={link ? "Preenchido com o seu catálogo publicado." : undefined}><Input id="mk-l" value={v.link ?? ""} onChange={set("link")} /></Field>
          <Button block icon={<Sparkles className="h-4 w-4" />} onClick={() => { setRound(0); generate(0); }}>Gerar 3 opções</Button>
          <p className="text-xs text-muted">Os textos usam só o que você informou. Nada de avaliações, promoções ou números inventados.</p>
        </div>
      </Card>

      <div ref={resultsRef} className="scroll-mt-4 space-y-4">
        {texts.length === 0 ? (
          <EmptyState icon={<Sparkles className="h-6 w-6" />} title="Suas opções aparecem aqui">Escolha o tipo de texto, preencha o que souber e toque em Gerar.</EmptyState>
        ) : (
          <>
            <div className="flex items-center justify-between"><h2 className="text-lg font-extrabold">Opções</h2><Button variant="secondary" size="sm" icon={<RefreshCw className="h-4 w-4" />} onClick={() => { const r = round + 1; setRound(r); generate(r); }}>Gerar outras</Button></div>
            {texts.map((t, i) => (
              <Card key={`${round}-${i}`}>
                <label htmlFor={`txt-${i}`} className="mb-1 block text-sm font-bold text-muted">Opção {i + 1} (você pode editar)</label>
                <Textarea id={`txt-${i}`} rows={Math.min(12, t.split("\n").length + 2)} value={t} onChange={(e) => setTexts(texts.map((x, j) => (j === i ? e.target.value : x)))} />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" icon={<Copy className="h-4 w-4" />} onClick={() => copy(t)}>Copiar</Button>
                  <Button size="sm" variant="secondary" icon={<Heart className="h-4 w-4" />} loading={fav.isPending} onClick={() => fav.mutate(t)}>Favoritar</Button>
                  <a className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-sage-deep px-3 text-sm font-bold text-white" href={waLink(null, t)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />Abrir no WhatsApp</a>
                </div>
              </Card>
            ))}
          </>
        )}
        <Card>
          <h2 className="mb-2 text-lg font-extrabold">Favoritos</h2>
          {saved.isLoading ? <Spinner /> : saved.error ? <ErrorState error={friendlyError(saved.error)} /> : !saved.data?.length ? <p className="text-[15px] text-muted">Toque em Favoritar para guardar um texto aqui.</p> : (
            <ul className="space-y-3">
              {saved.data.map((s) => (
                <li key={s.id} className="rounded-xl border border-line bg-white p-3">
                  <p className="mb-1 text-sm font-bold text-muted">{s.title ?? CONTENT_TYPES.find((c) => c.value === s.content_type)?.label}</p>
                  <p className="whitespace-pre-line text-[15px]">{s.body}</p>
                  <div className="mt-2 flex gap-1">
                    <IconButton label="Copiar" onClick={() => copy(s.body)}><Copy className="h-4 w-4" /></IconButton>
                    <a className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-sage-deep hover:bg-sage-mist" aria-label="Abrir no WhatsApp" title="Abrir no WhatsApp" href={waLink(null, s.body)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /></a>
                    <IconButton label="Remover dos favoritos" onClick={async () => { if (await confirm({ title: "Remover favorito?", message: "O texto será apagado.", confirmLabel: "Remover", danger: true })) unfav.mutate(s.id); }}><Trash2 className="h-4 w-4" /></IconButton>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Library() {
  const { data: profile } = useProfile();
  const link = useCatalogLink();
  const toast = useToast();
  const [purpose, setPurpose] = useState("");
  const [q, setQ] = useState("");
  const [vars, setVars] = useState({ cliente: "", produto: "", prazo: "", valor: "", data: "" });
  const extra = useQuery({ queryKey: ["marketing_templates"], staleTime: 10 * 60_000, queryFn: async () => (await supabase.from("marketing_templates").select("id,purpose,title,body").eq("active", true)).data ?? [] });
  const all: MessageTemplate[] = useMemo(() => [...MESSAGES, ...((extra.data ?? []) as MessageTemplate[])], [extra.data]);
  const purposes = useMemo(() => Array.from(new Set([...MESSAGE_PURPOSES, ...all.map((m) => m.purpose)])), [all]);
  const fill = (body: string) => fillTemplate(body, { ...vars, atelie: profile?.atelier_name ?? undefined, link: link || undefined });
  const list = all.filter((m) => (!purpose || m.purpose === purpose) && (!q || `${m.title} ${m.body}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
      <Card className="h-fit lg:sticky lg:top-6">
        <h2 className="mb-1 font-extrabold">Personalize</h2>
        <p className="mb-3 text-sm text-muted">O que você preencher entra nas mensagens. O que ficar vazio aparece entre chaves para você completar.</p>
        <div className="grid gap-3">
          {(["cliente", "produto", "prazo", "valor", "data"] as const).map((k) => (
            <Field key={k} label={{ cliente: "Nome da cliente", produto: "Produto", prazo: "Prazo", valor: "Valor", data: "Data" }[k]} htmlFor={`v-${k}`}><Input id={`v-${k}`} value={vars[k]} onChange={(e) => setVars({ ...vars, [k]: e.target.value })} placeholder={{ cliente: "Ana", produto: "naninha", prazo: "15 dias", valor: "R$ 120,00", data: "20/12" }[k]} /></Field>
          ))}
        </div>
      </Card>
      <div>
        <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_240px]">
          <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input aria-label="Pesquisar mensagens" className="pl-10" placeholder="Pesquisar" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select aria-label="Finalidade" value={purpose} onChange={(e) => setPurpose(e.target.value)}><option value="">Todas as finalidades ({all.length})</option>{purposes.map((p) => <option key={p} value={p}>{p}</option>)}</Select>
        </div>
        {list.length === 0 ? <EmptyState title="Nenhuma mensagem encontrada" /> : (
          <ul className="grid gap-3 xl:grid-cols-2">
            {list.map((m) => {
              const text = fill(m.body);
              return (
                <li key={m.id}><Card className="h-full">
                  <Badge tone="lavender">{m.purpose}</Badge>
                  <p className="mt-2 font-extrabold">{m.title}</p>
                  <p className="mt-1 whitespace-pre-line text-[15px]">{text}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" icon={<Copy className="h-4 w-4" />} onClick={async () => { if (await copyText(text)) toast.success("Mensagem copiada."); else toast.error("Não foi possível copiar."); }}>Copiar</Button>
                    <a className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-sage-deep px-3 text-sm font-bold text-white" href={waLink(null, text)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" />WhatsApp</a>
                  </div>
                </Card></li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

type ItemDraft = Omit<ContentItem, "id"> & { id?: string };
function ContentCalendar({ onWrite }: { onWrite: (tema: string) => void }) {
  const today = useToday();
  const confirm = useConfirm();
  const [start, setStart] = useState(today);
  const [edit, setEdit] = useState<ItemDraft | null>(null);
  const [showPast, setShowPast] = useState(false);
  const items = useQuery({ queryKey: ["content_calendar_items"], queryFn: async () => must(supabase.from("content_calendar_items").select("*").gte("scheduled_on", addDays(today, -90)).order("scheduled_on")) as Promise<ContentItem[]> });
  const create = useSave(async (from: string) => must(supabase.from("content_calendar_items").insert(CONTENT_IDEAS.map((c) => ({ scheduled_on: addDays(from, c.day - 1), title: c.title, idea: c.idea, format: c.format })))), { invalidate: [["content_calendar_items"]], success: "Calendário de 30 dias criado." });
  const save = useSave(async (d: ItemDraft) => { const { id, ...row } = { ...d, idea: d.idea || null, format: d.format || null }; return id ? must(supabase.from("content_calendar_items").update(row).eq("id", id)) : must(supabase.from("content_calendar_items").insert(row)); }, { invalidate: [["content_calendar_items"]], success: "Ideia salva.", onSuccess: () => setEdit(null) });
  const toggle = useSave(async (i: ContentItem) => must(supabase.from("content_calendar_items").update({ published: !i.published }).eq("id", i.id)), { invalidate: [["content_calendar_items"]] });
  const remove = useSave(async (i: ContentItem) => must(supabase.from("content_calendar_items").delete().eq("id", i.id)), { invalidate: [["content_calendar_items"]], success: "Ideia excluída." });

  const all = items.data ?? [];
  const list = all.filter((i) => showPast || i.scheduled_on >= today || !i.published);
  const upcoming = all.filter((i) => i.scheduled_on >= today).length;
  const done = all.filter((i) => i.published).length;

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <h2 className="font-extrabold">Plano de 30 dias</h2>
            <p className="text-sm text-muted">Uma ideia de publicação por dia, pensada para artesãs. Você pode mudar datas, editar ou apagar.</p>
          </div>
          <Field label="Começar em" htmlFor="cc-start"><Input id="cc-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
          <Button loading={create.isPending} onClick={async () => { if (upcoming === 0 || await confirm({ title: "Criar outro plano?", message: `Você já tem ${upcoming} ideias agendadas. As novas serão somadas a elas.`, confirmLabel: "Criar mesmo assim" })) create.mutate(start); }}>Criar plano de 30 dias</Button>
        </div>
      </Card>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ scheduled_on: today, title: "", idea: "", format: "Feed", published: false })}>Adicionar ideia</Button>
        {all.length > 0 && <span className="text-sm text-muted">{done} de {all.length} publicadas</span>}
        <label className="ml-auto inline-flex min-h-[44px] items-center gap-2 text-sm font-bold"><input type="checkbox" className="h-5 w-5 accent-[#9A5C65]" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} />Mostrar antigas já publicadas</label>
      </div>
      {items.isLoading ? <Spinner /> : items.error ? <ErrorState error={friendlyError(items.error)} onRetry={() => items.refetch()} /> : list.length === 0 ? (
        <EmptyState icon={<CalendarDays className="h-6 w-6" />} title="Nenhuma publicação planejada">Crie o plano de 30 dias ou adicione suas próprias ideias.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {list.map((i) => (
            <li key={i.id} className={clsx("card flex gap-3 p-3", i.published && "opacity-70")}>
              <button type="button" onClick={() => toggle.mutate(i)} aria-label={i.published ? "Marcar como não publicada" : "Marcar como publicada"} className={clsx("flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2", i.published ? "border-sage-deep bg-sage-deep text-white" : "border-line text-transparent hover:border-sage-deep")}><Check className="h-5 w-5" /></button>
              <div className="min-w-0 flex-1">
                <p className={clsx("text-sm font-bold", i.scheduled_on < today && !i.published ? "text-danger" : i.scheduled_on === today ? "text-rose-deep" : "text-muted")}>{i.scheduled_on === today ? "Hoje" : formatDate(i.scheduled_on)}{i.format ? ` • ${i.format}` : ""}</p>
                <p className={clsx("font-extrabold", i.published && "line-through")}>{i.title}</p>
                {i.idea && <p className="text-[15px] text-ink">{i.idea}</p>}
                <div className="mt-1 flex flex-wrap gap-1">
                  <Button size="sm" variant="ghost" icon={<Sparkles className="h-4 w-4" />} onClick={() => onWrite(i.title)}>Escrever legenda</Button>
                  <IconButton label="Editar ideia" onClick={() => setEdit({ ...i })}><Pencil className="h-4 w-4" /></IconButton>
                  <IconButton label="Excluir ideia" onClick={async () => { if (await confirm({ title: "Excluir ideia?", message: i.title, confirmLabel: "Excluir", danger: true })) remove.mutate(i); }}><Trash2 className="h-4 w-4" /></IconButton>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Editar ideia" : "Nova ideia"} footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Cancelar</Button><Button loading={save.isPending} disabled={!edit?.title.trim()} onClick={() => edit && save.mutate(edit)}>Salvar ideia</Button></>}>
        {edit && (
          <div className="space-y-4">
            <Field label="Título" htmlFor="ci-t"><Input id="ci-t" maxLength={160} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Data" htmlFor="ci-d"><Input id="ci-d" type="date" value={edit.scheduled_on} onChange={(e) => setEdit({ ...edit, scheduled_on: e.target.value })} /></Field>
              <Field label="Formato" htmlFor="ci-f"><Select id="ci-f" value={edit.format ?? ""} onChange={(e) => setEdit({ ...edit, format: e.target.value })}>{["Feed", "Reels", "Stories", "Carrossel", "WhatsApp", "Live"].map((f) => <option key={f}>{f}</option>)}</Select></Field>
            </div>
            <Field label="Ideia" htmlFor="ci-i" optional><Textarea id="ci-i" maxLength={1000} value={edit.idea ?? ""} onChange={(e) => setEdit({ ...edit, idea: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
