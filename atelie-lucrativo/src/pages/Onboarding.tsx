import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Calculator, ClipboardList, Store, ArrowLeft } from "lucide-react";
import { Logo, LogoMark } from "@/components/Logo";
import { Button, DecimalInput, Field, Input, MoneyInput, PhoneInput, Select } from "@/components/ui";
import { ImagePicker } from "@/components/ImagePicker";
import { useProfile } from "@/hooks/auth";
import { updateProfile, type ProfilePatch } from "@/services/profile";
import { CRAFT_TYPES } from "@/lib/labels";
import { friendlyError } from "@/lib/supabase";
import { useToast } from "@/components/feedback";
import { formatBRL } from "@/lib/money";

export default function Onboarding() {
  const { data: p } = useProfile();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ProfilePatch>(() => ({}));
  const v = { ...p, ...form } as Required<ProfilePatch>;
  const set = (patch: ProfilePatch) => setForm((f) => ({ ...f, ...patch }));
  const qc = useQueryClient();
  const nav = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function save(next: number | string) {
    setSaving(true);
    try {
      const patch: ProfilePatch = { ...form };
      if (typeof next === "string") patch.onboarding_done = true;
      if (Object.keys(patch).length) {
        const saved = await updateProfile(patch);
        qc.setQueryData(["profile", saved.id], saved);
        setForm({});
      }
      if (typeof next === "string") nav(next, { replace: true });
      else setStep(next);
    } catch (e) {
      toast.error(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }

  const indirectPerHour = v.fixed_expenses_cents && v.productive_hours_month ? Math.round(v.fixed_expenses_cents / v.productive_hours_month) : 0;
  const steps = ["Boas-vindas", "Seu ateliê", "Finanças", "Começar"];

  return (
    <div className="min-h-screen bg-linen">
      <div className="mx-auto max-w-xl px-5 py-6">
        <div className="flex items-center justify-between">
          <Logo size="sm" />
          <span className="text-sm font-semibold text-muted">Etapa {step + 1} de {steps.length}</span>
        </div>
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {steps.map((s, i) => <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-rose-deep" : "bg-line"}`} />)}
        </div>

        {step === 0 && (
          <section className="mt-12 text-center animate-fade-in">
            <LogoMark className="mx-auto h-20 w-20" />
            <h1 className="mt-6 text-[28px] font-extrabold leading-tight">Bem-vinda ao Ateliê Lucrativo!</h1>
            <p className="mx-auto mt-3 max-w-sm text-[17px] text-cocoa">Vamos organizar seu ateliê e valorizar cada peça que você cria.</p>
            <p className="mx-auto mt-4 max-w-sm text-[15px] text-muted">São três passos rápidos. Tudo pode ser alterado depois em Perfil.</p>
            <Button size="lg" className="mt-8 w-full sm:w-auto" onClick={() => setStep(1)}>Vamos começar</Button>
          </section>
        )}

        {step === 1 && (
          <section className="mt-8 space-y-4 animate-fade-in">
            <h1 className="text-2xl font-extrabold">Sobre seu ateliê</h1>
            <Field label="Seu nome" htmlFor="ob-name"><Input id="ob-name" value={v.full_name ?? ""} onChange={(e) => set({ full_name: e.target.value })} autoComplete="name" /></Field>
            <Field label="Nome do ateliê" htmlFor="ob-atelier" hint="Aparece nos orçamentos e no catálogo."><Input id="ob-atelier" value={v.atelier_name ?? ""} onChange={(e) => set({ atelier_name: e.target.value })} placeholder="Ex.: Ateliê Fio de Afeto" /></Field>
            <Field label="Tipo de artesanato" htmlFor="ob-craft">
              <Select id="ob-craft" value={v.craft_type ?? ""} onChange={(e) => set({ craft_type: e.target.value })}>
                <option value="">Escolha</option>
                {CRAFT_TYPES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="WhatsApp comercial" optional htmlFor="ob-wa"><PhoneInput id="ob-wa" value={v.whatsapp ?? ""} onChange={(x) => set({ whatsapp: x })} /></Field>
            <Field label="Instagram" optional htmlFor="ob-ig"><Input id="ob-ig" value={v.instagram ?? ""} onChange={(e) => set({ instagram: e.target.value.replace(/^@/, "").replace(/\s/g, "") })} placeholder="seuatelie" /></Field>
            <Field label="Logotipo" optional><ImagePicker value={v.logo_url} onChange={(url) => set({ logo_url: url })} folder="logo" label="Enviar logotipo" maxSide={600} /></Field>
            <Nav onBack={() => setStep(0)} onNext={() => save(2)} saving={saving} />
          </section>
        )}

        {step === 2 && (
          <section className="mt-8 space-y-4 animate-fade-in">
            <h1 className="text-2xl font-extrabold">Configuração financeira</h1>
            <p className="text-[15px] text-muted">Esses números deixam a calculadora de preços pronta para você. Se não souber agora, pule e preencha depois.</p>
            <Field label="Quanto você quer ganhar por hora de trabalho" htmlFor="ob-hour" help="É o valor do seu tempo. Pense em quanto você quer receber por mês e divida pelas horas que trabalha. Ex.: R$ 2.000 em 100 horas = R$ 20 por hora.">
              <MoneyInput id="ob-hour" value={v.hourly_rate_cents} onChange={(c) => set({ hourly_rate_cents: c })} />
            </Field>
            <Field label="Margem de lucro desejada" htmlFor="ob-margin" help="Parte do preço que sobra como lucro do ateliê, depois de pagar materiais, seu trabalho e as taxas. 30% é um ponto de partida comum.">
              <DecimalInput id="ob-margin" value={v.profit_margin_pct} onChange={(n) => set({ profit_margin_pct: n })} suffix="%" max={95} />
            </Field>
            <Field label="Meta mensal de faturamento" optional htmlFor="ob-goal" help="Quanto você gostaria de vender por mês. Usamos para mostrar seu progresso no Início.">
              <MoneyInput id="ob-goal" value={v.monthly_goal_cents} onChange={(c) => set({ monthly_goal_cents: c })} />
            </Field>
            <Field label="Despesas fixas mensais" optional htmlFor="ob-fixed" help="Gastos do ateliê que existem mesmo sem vender: internet, energia, aluguel de espaço, assinaturas. Eles são divididos entre as horas de trabalho.">
              <MoneyInput id="ob-fixed" value={v.fixed_expenses_cents} onChange={(c) => set({ fixed_expenses_cents: c })} />
            </Field>
            <Field label="Horas produtivas por mês" optional htmlFor="ob-hours" help="Horas em que você realmente produz peças no mês. Ex.: 5 horas por dia em 20 dias = 100 horas.">
              <DecimalInput id="ob-hours" value={v.productive_hours_month} onChange={(n) => set({ productive_hours_month: n })} suffix="h" max={744} />
            </Field>
            {indirectPerHour > 0 && <p className="rounded-xl bg-sage-mist px-4 py-3 text-[15px] text-sage-deep">Cada hora de produção carrega <strong>{formatBRL(indirectPerHour)}</strong> de despesas fixas.</p>}
            <Nav onBack={() => setStep(1)} onNext={() => save(3)} saving={saving} skip={() => { setForm({}); setStep(3); }} />
          </section>
        )}

        {step === 3 && (
          <section className="mt-8 animate-fade-in">
            <h1 className="text-2xl font-extrabold">Por onde quer começar?</h1>
            <div className="mt-5 grid gap-3">
              {[
                { to: "/precificacao", icon: Calculator, title: "Calcular o preço de uma peça", text: "Descubra quanto cobrar sem esquecer nenhum custo." },
                { to: "/encomendas/nova", icon: ClipboardList, title: "Cadastrar minha primeira encomenda", text: "Prazo, valores e pagamentos num só lugar." },
                { to: "/catalogo", icon: Store, title: "Criar meu catálogo", text: "Uma página com seus produtos para enviar às clientes." },
              ].map((o) => (
                <button key={o.to} disabled={saving} onClick={() => save(o.to)} className="card flex items-center gap-4 p-4 text-left transition hover:border-rose">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blush text-rose-deep"><o.icon className="h-6 w-6" /></span>
                  <span><span className="block font-extrabold text-cocoa-deep">{o.title}</span><span className="text-[15px] text-muted">{o.text}</span></span>
                </button>
              ))}
            </div>
            <Button variant="ghost" block className="mt-4" loading={saving} onClick={() => save("/")}>Ir para o início</Button>
          </section>
        )}
      </div>
    </div>
  );
}

function Nav({ onBack, onNext, saving, skip }: { onBack: () => void; onNext: () => void; saving: boolean; skip?: () => void }) {
  return (
    <div className="flex items-center gap-2 pt-4">
      <Button variant="ghost" icon={<ArrowLeft className="h-4 w-4" />} onClick={onBack}>Voltar</Button>
      <div className="flex-1" />
      {skip && <Button variant="secondary" onClick={skip}>Pular</Button>}
      <Button onClick={onNext} loading={saving}>Continuar</Button>
    </div>
  );
}
