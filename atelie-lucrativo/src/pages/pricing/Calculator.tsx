import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Save, Copy, FileDown, Share2, Package, FileText, History, AlertTriangle } from "lucide-react";
import { supabase, must, friendlyError } from "@/lib/supabase";
import { useProfile } from "@/hooks/auth";
import { useToast, useConfirm } from "@/components/feedback";
import { Button, Card, DecimalInput, Field, Input, MoneyInput, PageHeader, Segmented, Select, Spinner, Toggle } from "@/components/ui";
import { calculatePrice, breakdownForResult, emptyPricingInput, materialCostCents, PricingError, type PricingInput, type MaterialLine } from "@/lib/pricing";
import { compatibleUnits, formatQty, UNITS, type Unit } from "@/lib/units";
import { formatBRL } from "@/lib/money";
import { getCalculation, saveCalculation } from "@/services/pricing";
import { atelierInfo } from "@/services/profile";
import { pricingPDF } from "@/lib/pdf";
import { shareOrDownload, waLink } from "@/lib/whatsapp";
import { MATERIAL_CATEGORIES } from "@/lib/labels";
import { todayISO } from "@/lib/dates";
import type { Material, PricingItem } from "@/types/db";

type Line = MaterialLine & { key: string };
const newLine = (): Line => ({ key: crypto.randomUUID(), name: "", packageQuantity: 0, packageUnit: "g", packagePriceCents: 0, usedQuantity: 0, usedUnit: "g", materialId: null, category: null });

export default function Calculator() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const fromId = sp.get("de");
  const { data: profile } = useProfile();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();

  const [mode, setMode] = useState<"simples" | "avancado">("simples");
  const [name, setName] = useState("");
  const [input, setInput] = useState<PricingInput>(emptyPricingInput());
  const [lines, setLines] = useState<Line[]>([newLine()]);
  const [customPrice, setCustomPrice] = useState(0);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const materials = useQuery({ queryKey: ["materials"], queryFn: async () => must(supabase.from("materials").select("*").is("archived_at", null).order("name")) as Promise<Material[]> });
  const sourceId = id ?? fromId;
  const existing = useQuery({ queryKey: ["pricing", sourceId], enabled: !!sourceId, queryFn: () => getCalculation(sourceId!) });

  // Valores padrão do perfil para novo cálculo
  useEffect(() => {
    if (!profile || sourceId || loaded === "new") return;
    setInput((i) => ({
      ...i,
      hourlyRateCents: profile.hourly_rate_cents,
      marginPct: Number(profile.profit_margin_pct),
      paymentFeePct: Number(profile.payment_fee_pct),
      paymentFeeFixedCents: profile.payment_fee_fixed_cents,
      fixedExpensesMonthCents: profile.fixed_expenses_cents,
      productiveHoursMonth: Number(profile.productive_hours_month),
    }));
    setLoaded("new");
  }, [profile, sourceId, loaded]);

  useEffect(() => {
    const c = existing.data;
    if (!c || loaded === c.id + (id ? "" : "copy")) return;
    const saved = c.inputs as Partial<PricingInput> & { customPriceCents?: number };
    setMode(c.mode);
    setName(id ? c.name : `${c.name} (cópia)`);
    setInput({ ...emptyPricingInput(), ...saved, items: [] });
    setCustomPrice(saved.customPriceCents ?? 0);
    const its = (c.pricing_calculation_items ?? []).sort((a, b) => a.position - b.position);
    setLines(its.length ? its.map((it) => ({ key: crypto.randomUUID(), name: it.name, packageQuantity: Number(it.package_quantity), packageUnit: it.package_unit, packagePriceCents: it.package_price_cents, usedQuantity: Number(it.used_quantity), usedUnit: it.used_unit, materialId: it.material_id, category: it.category })) : [newLine()]);
    setLoaded(c.id + (id ? "" : "copy"));
  }, [existing.data, id, loaded]);

  const validLines = lines.filter((l) => l.name.trim() && l.packageQuantity > 0);
  const calc = useMemo(() => {
    try {
      const r = calculatePrice({ ...input, items: mode === "avancado" ? validLines : [] });
      return { ok: true as const, r };
    } catch (e) {
      return { ok: false as const, error: e instanceof PricingError || e instanceof Error ? e.message : "Revise os valores." };
    }
  }, [input, mode, validLines]);

  const set = (patch: Partial<PricingInput>) => setInput((i) => ({ ...i, ...patch }));
  const custom = calc.ok && customPrice > 0 ? breakdownForResult(calc.r, customPrice, input) : null;
  const finalPrice = customPrice > 0 ? customPrice : calc.ok ? calc.r.suggestedPriceCents : 0;
  const finalBreak = calc.ok ? breakdownForResult(calc.r, finalPrice, input) : null;

  async function persist(): Promise<string | null> {
    if (!name.trim()) { toast.error("Dê um nome para a peça antes de salvar."); return null; }
    if (!calc.ok) { toast.error(calc.error); return null; }
    setSaving(true);
    try {
      const r = calc.r;
      const items: PricingItem[] = mode === "avancado" ? validLines.map((l, i) => ({
        material_id: l.materialId ?? null, name: l.name.trim(), category: l.category ?? null, package_unit: l.packageUnit, package_quantity: l.packageQuantity,
        package_price_cents: l.packagePriceCents, used_unit: l.usedUnit, used_quantity: l.usedQuantity, cost_cents: materialCostCents(l), position: i,
      })) : [];
      const saved = await saveCalculation(id, {
        name: name.trim(), mode, inputs: { ...input, items: undefined, customPriceCents: customPrice },
        material_cost_cents: r.materialsCents + r.wasteCents, labor_cost_cents: r.laborCents, indirect_cost_cents: r.indirectCents,
        total_cost_cents: r.baseCostCents, minimum_price_cents: r.minimumPriceCents, suggested_price_cents: r.suggestedPriceCents,
        final_price_cents: finalPrice, profit_cents: finalBreak!.profitCents,
      }, items);
      qc.invalidateQueries({ queryKey: ["pricing"] });
      toast.success("Cálculo salvo.");
      if (!id) nav(`/precificacao/${saved.id}`, { replace: true });
      return saved.id;
    } catch (e) {
      toast.error(friendlyError(e));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function exportPDF() {
    if (!calc.ok || !finalBreak) return toast.error(calc.ok ? "" : calc.error);
    const r = calc.r;
    const blob = await pricingPDF(atelierInfo(profile), {
      name: name || "Peça", date: todayISO(profile?.timezone),
      lines: [
        ["Materiais" + (r.wasteCents ? " (com desperdício)" : ""), formatBRL(r.materialsCents + r.wasteCents)],
        ["Mão de obra", formatBRL(r.laborCents)],
        ["Custos indiretos", formatBRL(r.indirectCents)],
        ["Embalagem, energia, frete e outros", formatBRL(r.extrasCents)],
        ["Custo total", formatBRL(r.baseCostCents)],
        ["Taxas estimadas no preço final", formatBRL(finalBreak.feesCents)],
        ["Preço final", formatBRL(finalPrice)],
        ["Lucro estimado", formatBRL(finalBreak.profitCents)],
        ["Sua remuneração (trabalho + lucro)", formatBRL(finalBreak.artisanEarningsCents)],
      ],
      materials: mode === "avancado" ? validLines.map((l) => ({ name: l.name, used: formatQty(l.usedQuantity, l.usedUnit), cost_cents: materialCostCents(l) })) : undefined,
      comparison: [
        { label: "Preço mínimo", price: r.minimum.priceCents, profit: r.minimum.profitCents, margin: r.minimum.effectiveMarginPct },
        { label: "Com margem desejada", price: r.suggested.priceCents, profit: r.suggested.profitCents, margin: r.suggested.effectiveMarginPct },
        ...(custom ? [{ label: "Preço personalizado", price: custom.priceCents, profit: custom.profitCents, margin: custom.effectiveMarginPct }] : []),
      ],
    });
    await shareOrDownload(blob, `preco-${(name || "peca").replace(/\s+/g, "-").toLowerCase()}.pdf`, "Cálculo de preço");
  }

  function whatsappSummary() {
    if (!calc.ok || !finalBreak) return;
    const t = `*${name || "Peça"}*\nCusto total: ${formatBRL(calc.r.baseCostCents)}\nPreço mínimo: ${formatBRL(calc.r.minimumPriceCents)}\nPreço de venda: ${formatBRL(finalPrice)}\nLucro estimado: ${formatBRL(finalBreak.profitCents)} (${finalBreak.effectiveMarginPct.toLocaleString("pt-BR")}%)\n\nCalculado no Ateliê Lucrativo.`;
    window.open(waLink(null, t), "_blank", "noopener");
  }

  if (sourceId && existing.isLoading) return <Spinner />;

  return (
    <div>
      <PageHeader title={id ? "Editar cálculo" : "Calcular preço"} subtitle="Some tudo o que entra na peça e descubra o preço justo." actions={<Link to="/precificacao/historico" className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-sm font-bold text-rose-deep hover:bg-blush"><History className="h-4 w-4" />Cálculos salvos</Link>} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Card className="space-y-4">
            <Field label="Nome da peça" htmlFor="pc-name"><Input id="pc-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Porta-maternidade ursinho" /></Field>
            <Segmented label="Modo" value={mode} onChange={setMode} options={[{ value: "simples", label: "Simples" }, { value: "avancado", label: "Avançado: material por material" }]} />
          </Card>

          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Materiais</h2>
            {mode === "simples" ? (
              <Field label="Custo total dos materiais" htmlFor="pc-mat" help="Some quanto gastou de fio, enchimento, aviamentos etc. só nesta peça. Se usou parte de um novelo, conte só a parte usada.">
                <MoneyInput id="pc-mat" value={input.materialsCents} onChange={(c) => set({ materialsCents: c })} />
              </Field>
            ) : (
              <div className="space-y-3">
                {lines.map((l, idx) => (
                  <MaterialRow key={l.key} line={l} index={idx} materials={materials.data ?? []}
                    onChange={(nl) => setLines((ls) => ls.map((x) => (x.key === l.key ? nl : x)))}
                    onRemove={() => setLines((ls) => (ls.length > 1 ? ls.filter((x) => x.key !== l.key) : [newLine()]))} />
                ))}
                <Button variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={() => setLines((ls) => [...ls, newLine()])}>Adicionar material</Button>
              </div>
            )}
            <Field label="Desperdício" optional htmlFor="pc-waste" help="Sobra de fio que não dá para reaproveitar, erros e testes. Aplicado só sobre os materiais.">
              <DecimalInput id="pc-waste" value={input.wastePct} onChange={(n) => set({ wastePct: n })} suffix="%" max={100} />
            </Field>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Seu trabalho</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Horas de trabalho" htmlFor="pc-hours" help="Tempo total da peça: produção, acabamento e embalagem. 1 hora e meia = 1,5."><DecimalInput id="pc-hours" value={input.hours} onChange={(n) => set({ hours: n })} suffix="h" /></Field>
              <Field label="Valor da sua hora" htmlFor="pc-rate" help="Quanto você quer receber por hora. Defina o padrão em Perfil."><MoneyInput id="pc-rate" value={input.hourlyRateCents} onChange={(c) => set({ hourlyRateCents: c })} /></Field>
            </div>
            <Toggle label="Incluir despesas fixas do ateliê" description={input.productiveHoursMonth > 0 ? `${formatBRL(Math.round(input.fixedExpensesMonthCents / input.productiveHoursMonth))} por hora (${formatBRL(input.fixedExpensesMonthCents)} ÷ ${input.productiveHoursMonth} h)` : "Preencha despesas fixas e horas produtivas abaixo"} checked={input.includeIndirect} onChange={(v) => set({ includeIndirect: v })} />
            {input.includeIndirect && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Despesas fixas mensais" htmlFor="pc-fixed" help="Internet, energia, aluguel, assinaturas. Não inclua materiais aqui para não contar duas vezes."><MoneyInput id="pc-fixed" value={input.fixedExpensesMonthCents} onChange={(c) => set({ fixedExpensesMonthCents: c })} /></Field>
                <Field label="Horas produtivas por mês" htmlFor="pc-ph"><DecimalInput id="pc-ph" value={input.productiveHoursMonth} onChange={(n) => set({ productiveHoursMonth: n })} suffix="h" /></Field>
              </div>
            )}
          </Card>

          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Outros custos da peça</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Embalagem" optional htmlFor="pc-pack"><MoneyInput id="pc-pack" value={input.packagingCents} onChange={(c) => set({ packagingCents: c })} /></Field>
              <Field label="Energia" optional htmlFor="pc-en" help="Use só se não incluiu a energia nas despesas fixas."><MoneyInput id="pc-en" value={input.energyCents} onChange={(c) => set({ energyCents: c })} /></Field>
              <Field label="Frete pago por você" optional htmlFor="pc-ship"><MoneyInput id="pc-ship" value={input.shippingAbsorbedCents} onChange={(c) => set({ shippingAbsorbedCents: c })} /></Field>
              <Field label="Outros custos" optional htmlFor="pc-other"><MoneyInput id="pc-other" value={input.otherCostsCents} onChange={(c) => set({ otherCostsCents: c })} /></Field>
            </div>
          </Card>

          <Card className="space-y-4">
            <h2 className="text-lg font-extrabold">Lucro e taxas</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Margem de lucro desejada" htmlFor="pc-margin" help="Percentual do preço final que fica como lucro. Margem de 30% significa que, de cada R$ 100 vendidos, R$ 30 são lucro. Não é o mesmo que somar 30% ao custo (isso é markup)."><DecimalInput id="pc-margin" value={input.marginPct} onChange={(n) => set({ marginPct: n })} suffix="%" max={99} /></Field>
              <Field label="Taxa da maquininha ou link" optional htmlFor="pc-fee" help="Percentual cobrado pelo meio de pagamento. Pix normalmente é 0%."><DecimalInput id="pc-fee" value={input.paymentFeePct} onChange={(n) => set({ paymentFeePct: n })} suffix="%" max={99} /></Field>
              <Field label="Taxa fixa por venda" optional htmlFor="pc-feefix"><MoneyInput id="pc-feefix" value={input.paymentFeeFixedCents} onChange={(c) => set({ paymentFeeFixedCents: c })} /></Field>
              <Field label="Comissão" optional htmlFor="pc-com" help="Se uma loja ou revendedora fica com parte da venda."><DecimalInput id="pc-com" value={input.commissionPct} onChange={(n) => set({ commissionPct: n })} suffix="%" max={99} /></Field>
              <Field label="Impostos" optional htmlFor="pc-tax" help="Ex.: MEI paga valor fixo mensal (coloque nas despesas fixas). Use este campo só para impostos cobrados sobre cada venda."><DecimalInput id="pc-tax" value={input.taxPct} onChange={(n) => set({ taxPct: n })} suffix="%" max={99} /></Field>
            </div>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <Card className="space-y-4 border-rose/40">
            <h2 className="text-lg font-extrabold">Resultado</h2>
            {!calc.ok ? (
              <p role="alert" className="flex gap-2 rounded-xl bg-danger-mist px-3 py-3 text-[15px] font-semibold text-danger"><AlertTriangle className="h-5 w-5 shrink-0" />{calc.error}</p>
            ) : (
              <>
                <dl className="space-y-1.5 text-[15px]">
                  <Row k="Materiais" v={calc.r.materialsCents + calc.r.wasteCents} />
                  <Row k="Mão de obra" v={calc.r.laborCents} />
                  <Row k="Custos indiretos" v={calc.r.indirectCents} />
                  <Row k="Embalagem e outros" v={calc.r.extrasCents} />
                  <div className="stitch my-2 opacity-50" />
                  <Row k="Custo total" v={calc.r.baseCostCents} strong />
                  <Row k="Taxas estimadas" v={finalBreak?.feesCents ?? 0} />
                </dl>
                <div className="rounded-2xl bg-blush px-4 py-4">
                  <p className="text-sm font-bold text-rose-ink">Preço de venda sugerido</p>
                  <p className="text-[34px] font-extrabold leading-tight text-rose-ink tabular">{formatBRL(calc.r.suggestedPriceCents)}</p>
                  <p className="text-sm text-cocoa">Preço mínimo para cobrir os custos: <strong className="tabular">{formatBRL(calc.r.minimumPriceCents)}</strong></p>
                </div>
                <Field label="Preço que você vai cobrar" htmlFor="pc-custom" hint="Deixe vazio para usar o sugerido.">
                  <MoneyInput id="pc-custom" value={customPrice} onChange={setCustomPrice} />
                </Field>
                {finalBreak && (
                  <dl className="space-y-1.5 text-[15px]">
                    <Row k="Lucro estimado" v={finalBreak.profitCents} strong tone={finalBreak.profitCents < 0 ? "danger" : "sage"} />
                    <div className="flex justify-between"><dt className="text-muted">Margem efetiva</dt><dd className="font-bold tabular">{finalBreak.effectiveMarginPct.toLocaleString("pt-BR")}%</dd></div>
                    <Row k="Sua remuneração (trabalho + lucro)" v={finalBreak.artisanEarningsCents} />
                  </dl>
                )}
                {customPrice > 0 && customPrice < calc.r.minimumPriceCents && <p className="rounded-xl bg-danger-mist px-3 py-2 text-sm font-semibold text-danger">Este preço não cobre os custos: você teria prejuízo.</p>}
                <table className="w-full text-sm">
                  <caption className="mb-1 text-left font-bold text-cocoa-deep">Comparação</caption>
                  <thead><tr className="text-left text-muted"><th className="py-1 font-semibold">Preço</th><th className="font-semibold text-right">Valor</th><th className="font-semibold text-right">Lucro</th></tr></thead>
                  <tbody className="tabular">
                    <tr className="border-t border-line"><td className="py-1.5">Mínimo</td><td className="text-right">{formatBRL(calc.r.minimum.priceCents)}</td><td className="text-right">{formatBRL(calc.r.minimum.profitCents)}</td></tr>
                    <tr className="border-t border-line"><td className="py-1.5">Com margem</td><td className="text-right">{formatBRL(calc.r.suggested.priceCents)}</td><td className="text-right">{formatBRL(calc.r.suggested.profitCents)}</td></tr>
                    {custom && <tr className="border-t border-line"><td className="py-1.5">Personalizado</td><td className="text-right">{formatBRL(custom.priceCents)}</td><td className={`text-right ${custom.profitCents < 0 ? "text-danger" : ""}`}>{formatBRL(custom.profitCents)}</td></tr>}
                  </tbody>
                </table>
              </>
            )}
            <div className="grid gap-2">
              <Button icon={<Save className="h-4 w-4" />} loading={saving} onClick={persist} disabled={!calc.ok}>Salvar cálculo</Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" size="sm" icon={<Package className="h-4 w-4" />} disabled={!calc.ok} onClick={async () => { const cid = id ?? (await persist()); if (cid) nav(`/produtos/novo?calculo=${cid}`); }}>Virar produto</Button>
                <Button variant="secondary" size="sm" icon={<FileText className="h-4 w-4" />} disabled={!calc.ok} onClick={async () => { const cid = id ?? (await persist()); if (cid) nav(`/orcamentos/novo?calculo=${cid}`); }}>Virar orçamento</Button>
                <Button variant="secondary" size="sm" icon={<FileDown className="h-4 w-4" />} disabled={!calc.ok} onClick={() => exportPDF().catch((e) => toast.error(friendlyError(e)))}>Baixar PDF</Button>
                <Button variant="secondary" size="sm" icon={<Share2 className="h-4 w-4" />} disabled={!calc.ok} onClick={whatsappSummary}>WhatsApp</Button>
              </div>
              {id && (
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="ghost" size="sm" icon={<Copy className="h-4 w-4" />} onClick={() => nav(`/precificacao?de=${id}`)}>Duplicar</Button>
                  <Button variant="ghost" size="sm" className="text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={async () => {
                    if (!(await confirm({ title: "Excluir cálculo?", message: "O cálculo sai do histórico. Produtos criados a partir dele continuam existindo.", confirmLabel: "Excluir", danger: true }))) return;
                    const { error } = await supabase.from("pricing_calculations").delete().eq("id", id);
                    if (error) return toast.error(friendlyError(error));
                    qc.invalidateQueries({ queryKey: ["pricing"] });
                    toast.success("Cálculo excluído.");
                    nav("/precificacao/historico");
                  }}>Excluir</Button>
                </div>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Row({ k, v, strong, tone }: { k: string; v: number; strong?: boolean; tone?: "danger" | "sage" }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className={strong ? "font-bold text-cocoa-deep" : "text-muted"}>{k}</dt>
      <dd className={`tabular ${strong ? "font-extrabold" : "font-semibold"} ${tone === "danger" ? "text-danger" : tone === "sage" ? "text-sage-deep" : "text-ink"}`}>{formatBRL(v)}</dd>
    </div>
  );
}

function MaterialRow({ line, index, materials, onChange, onRemove }: { line: Line; index: number; materials: Material[]; onChange: (l: Line) => void; onRemove: () => void }) {
  let cost: number | null = null;
  let err: string | null = null;
  if (line.packageQuantity > 0) {
    try { cost = materialCostCents(line); } catch (e) { err = (e as Error).message; }
  }
  const usedUnits = compatibleUnits(line.packageUnit);
  return (
    <div className="rounded-2xl border border-line bg-linen p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-muted">Material {index + 1}</p>
        <button type="button" onClick={onRemove} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-danger hover:bg-danger-mist" aria-label={`Remover material ${index + 1}`}><Trash2 className="h-4 w-4" /></button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {materials.length > 0 && (
          <Field label="Do meu estoque" optional htmlFor={`m-${line.key}-pick`}>
            <Select id={`m-${line.key}-pick`} value={line.materialId ?? ""} onChange={(e) => {
              const m = materials.find((x) => x.id === e.target.value);
              if (!m) return onChange({ ...line, materialId: null });
              onChange({ ...line, materialId: m.id, name: m.name + (m.color ? ` ${m.color}` : ""), packageQuantity: Number(m.package_quantity), packageUnit: m.unit, packagePriceCents: m.package_price_cents, usedUnit: m.unit, category: m.category });
            }}>
              <option value="">Digitar manualmente</option>
              {materials.map((m) => <option key={m.id} value={m.id}>{m.name}{m.color ? ` • ${m.color}` : ""} ({MATERIAL_CATEGORIES[m.category]})</option>)}
            </Select>
          </Field>
        )}
        <Field label="Nome" htmlFor={`m-${line.key}-name`}><Input id={`m-${line.key}-name`} value={line.name} onChange={(e) => onChange({ ...line, name: e.target.value })} placeholder="Ex.: Fio de algodão" /></Field>
        <Field label="Quantidade comprada" htmlFor={`m-${line.key}-pq`}>
          <div className="flex gap-2">
            <DecimalInput id={`m-${line.key}-pq`} value={line.packageQuantity} onChange={(n) => onChange({ ...line, packageQuantity: n })} />
            <Select aria-label="Unidade comprada" className="w-28" value={line.packageUnit} onChange={(e) => { const u = e.target.value as Unit; onChange({ ...line, packageUnit: u, usedUnit: compatibleUnits(u).includes(line.usedUnit) ? line.usedUnit : u }); }}>
              {UNITS.map((u) => <option key={u.value} value={u.value}>{u.short}</option>)}
            </Select>
          </div>
        </Field>
        <Field label="Valor pago" htmlFor={`m-${line.key}-pp`}><MoneyInput id={`m-${line.key}-pp`} value={line.packagePriceCents} onChange={(c) => onChange({ ...line, packagePriceCents: c })} /></Field>
        <Field label="Quantidade usada na peça" htmlFor={`m-${line.key}-uq`}>
          <div className="flex gap-2">
            <DecimalInput id={`m-${line.key}-uq`} value={line.usedQuantity} onChange={(n) => onChange({ ...line, usedQuantity: n })} />
            <Select aria-label="Unidade usada" className="w-28" value={line.usedUnit} onChange={(e) => onChange({ ...line, usedUnit: e.target.value as Unit })}>
              {usedUnits.map((u) => <option key={u} value={u}>{UNITS.find((x) => x.value === u)!.short}</option>)}
            </Select>
          </div>
        </Field>
        <div className="flex items-end">
          <p className="w-full rounded-xl bg-white px-3.5 py-3 text-[15px]">
            {err ? <span className="font-semibold text-danger">{err}</span> : <>Custo proporcional: <strong className="tabular">{formatBRL(cost ?? 0)}</strong></>}
          </p>
        </div>
      </div>
    </div>
  );
}
