import { Link } from "react-router-dom";
import { MODULES } from "@/components/AppShell";
import { PageHeader } from "@/components/ui";

const DESCRIPTIONS: Record<string, string> = {
  "/orcamentos": "PDF elegante para enviar à cliente",
  "/clientes": "Contatos e histórico de compras",
  "/agenda": "Prazos, produção e tarefas",
  "/precificacao": "Preço justo sem esquecer custos",
  "/produtos": "Suas peças com fotos e preços",
  "/materiais": "Estoque, entradas e saídas",
  "/catalogo": "Página pública para compartilhar",
  "/metas": "Quantas peças para chegar lá",
  "/divulgacao": "Legendas e mensagens prontas",
  "/artes": "Imagens para feed e stories",
  "/ideias": "Temas, cores e coleções",
  "/paletas": "Combinações de cores",
  "/ajuda": "Tutoriais simples",
};

export default function Tools() {
  const groups = MODULES.filter((g) => g.group !== "Conta" || true).map((g) => ({ ...g, items: g.items.filter((i) => DESCRIPTIONS[i.to]) })).filter((g) => g.items.length);
  return (
    <div>
      <PageHeader title="Ferramentas" subtitle="Tudo o que o Ateliê Lucrativo faz por você." />
      <div className="space-y-6">
        {groups.map((g) => (
          <section key={g.group}>
            <h2 className="mb-2 text-sm font-bold text-muted">{g.group}</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {g.items.map((it) => (
                <li key={it.to}>
                  <Link to={it.to} className="card flex h-full min-h-[112px] flex-col gap-2 p-4 transition hover:border-rose">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blush text-rose-deep"><it.icon className="h-5 w-5" /></span>
                    <span className="font-extrabold leading-tight text-cocoa-deep">{it.label}</span>
                    <span className="text-[13px] leading-snug text-muted">{DESCRIPTIONS[it.to]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
