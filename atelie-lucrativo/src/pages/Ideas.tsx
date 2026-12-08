import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Lightbulb, Heart, RefreshCw, PackagePlus, Trash2, Copy } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useSave } from "@/hooks/data";
import { useProfile } from "@/hooks/auth";
import { useToast, useConfirm } from "@/components/feedback";
import { copyText } from "@/lib/whatsapp";
import { THEMES, PRODUCT_TYPES, AUDIENCES, STYLES, OCCASIONS, DIFFICULTY, generateIdeas, type Idea, type IdeaInput } from "@/data/ideas";
import { paletteByKey } from "@/data/palettes";
import { CRAFT_TYPES } from "@/lib/labels";
import { Button, Card, EmptyState, ErrorState, Field, IconButton, Input, PageHeader, Segmented, Select, Spinner } from "@/components/ui";
import type { CreativeIdea } from "@/types/db";

const toText = (i: Idea) => [
  i.title,
  `Personagens: ${i.characters.join(", ")}`,
  `Elementos: ${i.elements.join(", ")}`,
  `Coleção: ${i.collectionName}`,
  `Personalização: ${i.personalization.join("; ")}`,
  `Complementos: ${i.complements.join("; ")}`,
  `Composição: ${i.composition}`,
  i.kit, i.tip,
].join("\n");

export default function Ideas() {
  const { data: profile } = useProfile();
  const nav = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<"gerar" | "salvas">("gerar");
  const [inp, setInp] = useState<IdeaInput>({ artesanato: "", produto: PRODUCT_TYPES[0], tema: "Ursinhos", publico: "", estilo: "Delicado", cores: "", ocasiao: "", dificuldade: "Intermediário" });
  const [round, setRound] = useState(0);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const art = inp.artesanato || profile?.craft_type || "";

  const saved = useQuery({ queryKey: ["creative_ideas"], queryFn: async () => must(supabase.from("creative_ideas").select("*").order("created_at", { ascending: false })) as Promise<CreativeIdea[]> });
  const fav = useSave(async (i: Idea) => must(supabase.from("creative_ideas").insert({ title: i.title.slice(0, 160), data: { ...i, input: { ...inp, artesanato: art } } })), { invalidate: [["creative_ideas"]], success: "Ideia salva." });
  const del = useSave(async (id: string) => must(supabase.from("creative_ideas").delete().eq("id", id)), { invalidate: [["creative_ideas"]], success: "Ideia excluída." });
  const set = (k: keyof IdeaInput) => (e: { target: { value: string } }) => setInp({ ...inp, [k]: e.target.value });
  const toProduct = (i: Idea) => nav(`/produtos/novo?nome=${encodeURIComponent(i.title.slice(0, 120))}&descricao=${encodeURIComponent(`${i.characters.join(", ")}. Elementos: ${i.elements.join(", ")}. Personalização: ${i.personalization.join(", ")}.`)}`);

  return (
    <div>
      <PageHeader title="Ideias criativas" subtitle="Combinações de tema, personagens, cores e kits para inspirar sua próxima coleção." />
      <div className="mb-4"><Segmented label="Seção" value={tab} onChange={setTab} options={[{ value: "gerar", label: "Gerar ideias" }, { value: "salvas", label: `Salvas${saved.data?.length ? ` (${saved.data.length})` : ""}` }]} /></div>
      {tab === "gerar" ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <Card className="h-fit">
            <div className="grid gap-4">
              <Field label="Tipo de artesanato" htmlFor="id-a"><Select id="id-a" value={art} onChange={set("artesanato")}><option value="">Escolha</option>{CRAFT_TYPES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Produto" htmlFor="id-p"><Select id="id-p" value={inp.produto} onChange={set("produto")}>{PRODUCT_TYPES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Tema" htmlFor="id-t"><Select id="id-t" value={inp.tema} onChange={set("tema")}>{Object.keys(THEMES).map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Público" htmlFor="id-pu" optional><Select id="id-pu" value={inp.publico} onChange={set("publico")}><option value="">Qualquer</option>{AUDIENCES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Estilo" htmlFor="id-e"><Select id="id-e" value={inp.estilo} onChange={set("estilo")}>{STYLES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Cores desejadas" htmlFor="id-c" optional><Input id="id-c" value={inp.cores} onChange={set("cores")} placeholder="Ex.: verde e bege" /></Field>
              <Field label="Ocasião" htmlFor="id-o" optional><Select id="id-o" value={inp.ocasiao} onChange={set("ocasiao")}><option value="">Qualquer</option>{OCCASIONS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Field label="Nível de dificuldade" htmlFor="id-d"><Select id="id-d" value={inp.dificuldade} onChange={set("dificuldade")}>{DIFFICULTY.map((c) => <option key={c}>{c}</option>)}</Select></Field>
              <Button block icon={<Lightbulb className="h-4 w-4" />} onClick={() => { setRound(0); setIdeas(generateIdeas({ ...inp, artesanato: art }, 0)); }}>Gerar ideias</Button>
              <p className="text-xs text-muted">Personagens são genéricos. Não usamos personagens de filmes, desenhos ou marcas.</p>
            </div>
          </Card>
          <div className="space-y-4">
            {ideas.length === 0 ? <EmptyState icon={<Lightbulb className="h-6 w-6" />} title="Escolha um tema e gere ideias">Você recebe três combinações por vez.</EmptyState> : (
              <>
                <div className="flex justify-end"><Button variant="secondary" size="sm" icon={<RefreshCw className="h-4 w-4" />} onClick={() => { const r = round + 1; setRound(r); setIdeas(generateIdeas({ ...inp, artesanato: art }, r)); }}>Outras ideias</Button></div>
                {ideas.map((i) => <IdeaCard key={`${round}-${i.title}-${i.composition}`} idea={i} actions={<>
                  <Button size="sm" icon={<Heart className="h-4 w-4" />} variant="secondary" loading={fav.isPending} onClick={() => fav.mutate(i)}>Salvar</Button>
                  <Button size="sm" icon={<PackagePlus className="h-4 w-4" />} variant="secondary" onClick={() => toProduct(i)}>Transformar em produto</Button>
                  <Button size="sm" icon={<Copy className="h-4 w-4" />} variant="ghost" onClick={async () => { if (await copyText(toText(i))) toast.success("Ideia copiada."); }}>Copiar</Button>
                </>} />)}
              </>
            )}
          </div>
        </div>
      ) : saved.isLoading ? <Spinner /> : saved.error ? <ErrorState error={friendlyError(saved.error)} onRetry={() => saved.refetch()} /> : !saved.data?.length ? (
        <EmptyState icon={<Heart className="h-6 w-6" />} title="Nenhuma ideia salva" action={<Button onClick={() => setTab("gerar")}>Gerar ideias</Button>}>Toque em Salvar em uma ideia para guardar aqui.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {saved.data.map((s) => {
            const i = s.data as unknown as Idea;
            return <IdeaCard key={s.id} idea={{ ...i, title: s.title }} actions={<>
              <Button size="sm" icon={<PackagePlus className="h-4 w-4" />} variant="secondary" onClick={() => toProduct({ ...i, title: s.title })}>Transformar em produto</Button>
              <IconButton label="Excluir ideia" onClick={async () => { if (await confirm({ title: "Excluir ideia?", message: s.title, confirmLabel: "Excluir", danger: true })) del.mutate(s.id); }}><Trash2 className="h-4 w-4" /></IconButton>
            </>} />;
          })}
        </div>
      )}
    </div>
  );
}

function IdeaCard({ idea: i, actions }: { idea: Idea; actions: React.ReactNode }) {
  const palettes = (i.paletteKeys ?? []).map(paletteByKey).filter(Boolean);
  return (
    <Card>
      <h3 className="text-lg font-extrabold">{i.title}</h3>
      <dl className="mt-2 grid gap-2 text-[15px] sm:grid-cols-2">
        <div><dt className="text-sm font-bold text-muted">Personagens</dt><dd>{i.characters?.join(", ")}</dd></div>
        <div><dt className="text-sm font-bold text-muted">Elementos</dt><dd>{i.elements?.join(", ")}</dd></div>
        <div><dt className="text-sm font-bold text-muted">Nome para a coleção</dt><dd>{i.collectionName}</dd></div>
        <div><dt className="text-sm font-bold text-muted">Personalização</dt><dd>{i.personalization?.join("; ")}</dd></div>
        <div><dt className="text-sm font-bold text-muted">Produtos complementares</dt><dd>{i.complements?.join("; ")}</dd></div>
        <div><dt className="text-sm font-bold text-muted">Composição</dt><dd>{i.composition}</dd></div>
      </dl>
      <p className="mt-2 text-[15px]"><b>Sugestão de kit:</b> {i.kit}</p>
      <p className="mt-1 text-sm text-muted">{i.tip}</p>
      {palettes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {palettes.map((p) => p && (
            <div key={p.key} className="flex items-center gap-2"><span className="flex h-7 overflow-hidden rounded-lg border border-line">{p.colors.map((c) => <span key={c} className="w-6" style={{ background: c }} />)}</span><span className="text-sm font-semibold">{p.name}</span></div>
          ))}
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">{actions}</div>
    </Card>
  );
}
