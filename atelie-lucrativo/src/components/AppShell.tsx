import { NavLink, Outlet, useLocation } from "react-router-dom";
import { clsx } from "clsx";
import { Home, ClipboardList, Wrench, Wallet, UserRound, Calculator, Package, Users, FileText, Store, Target, CalendarDays, Megaphone, Image, Lightbulb, Palette, Boxes, HelpCircle, Shield, WifiOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Logo } from "./Logo";
import { useAccess, useProfile } from "@/hooks/auth";
import { useOnline } from "@/hooks/data";
import { DEMO, supabase } from "@/lib/supabase";

const bottom = [
  { to: "/", label: "Início", icon: Home, end: true },
  { to: "/encomendas", label: "Encomendas", icon: ClipboardList },
  { to: "/ferramentas", label: "Ferramentas", icon: Wrench },
  { to: "/financeiro", label: "Financeiro", icon: Wallet },
  { to: "/perfil", label: "Perfil", icon: UserRound },
];

export const MODULES = [
  { group: "Dia a dia", items: [
    { to: "/", label: "Início", icon: Home, end: true },
    { to: "/encomendas", label: "Encomendas", icon: ClipboardList },
    { to: "/orcamentos", label: "Orçamentos", icon: FileText },
    { to: "/clientes", label: "Clientes", icon: Users },
    { to: "/agenda", label: "Agenda de produção", icon: CalendarDays },
  ]},
  { group: "Preço e produtos", items: [
    { to: "/precificacao", label: "Calcular preço", icon: Calculator },
    { to: "/produtos", label: "Produtos", icon: Package },
    { to: "/materiais", label: "Materiais e estoque", icon: Boxes },
    { to: "/catalogo", label: "Catálogo digital", icon: Store },
  ]},
  { group: "Dinheiro", items: [
    { to: "/financeiro", label: "Financeiro", icon: Wallet },
    { to: "/metas", label: "Metas", icon: Target },
  ]},
  { group: "Divulgação e criação", items: [
    { to: "/divulgacao", label: "Textos de divulgação", icon: Megaphone },
    { to: "/artes", label: "Criador de artes", icon: Image },
    { to: "/ideias", label: "Ideias criativas", icon: Lightbulb },
    { to: "/paletas", label: "Paletas de cores", icon: Palette },
  ]},
  { group: "Conta", items: [
    { to: "/perfil", label: "Perfil e configurações", icon: UserRound },
    { to: "/ajuda", label: "Central de ajuda", icon: HelpCircle },
  ]},
];

export function AppShell() {
  const online = useOnline();
  const { data: access } = useAccess();
  const { data: profile } = useProfile();
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col overflow-y-auto border-r border-line bg-white/70 px-4 py-5 lg:flex">
        <Logo className="px-2" />
        {profile?.atelier_name && <p className="mt-1 truncate px-2 pl-[52px] text-sm text-muted">{profile.atelier_name}</p>}
        <nav className="mt-6 space-y-5" aria-label="Módulos">
          {MODULES.map((g) => (
            <div key={g.group}>
              <p className="px-2 text-xs font-bold text-muted">{g.group}</p>
              <ul className="mt-1 space-y-0.5">
                {g.items.map((it) => (
                  <li key={it.to}>
                    <NavLink to={it.to} end={it.end} className={({ isActive }) => clsx("flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition", isActive ? "bg-blush text-rose-ink" : "text-cocoa hover:bg-sand")}>
                      <it.icon className="h-[18px] w-[18px]" aria-hidden />
                      {it.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {access?.is_admin && (
            <NavLink to="/admin" className={({ isActive }) => clsx("flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[15px] font-semibold", isActive ? "bg-lavender text-[#5B4870]" : "text-cocoa hover:bg-sand")}>
              <Shield className="h-[18px] w-[18px]" aria-hidden /> Administração
            </NavLink>
          )}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/70 bg-linen/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <Logo size="sm" />
          {access?.is_admin && <NavLink to="/admin" className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-bold text-[#5B4870]"><Shield className="h-4 w-4" />Admin</NavLink>}
        </header>
        {DEMO && (
          <div role="status" className="bg-[#EFE7F5] px-4 py-2 text-sm font-semibold text-[#5B4870]">
            Demonstração com dados de exemplo. Nada é salvo de verdade: ao recarregar a página, tudo volta ao início.
          </div>
        )}
        {!online && (
          <div role="status" className="flex items-center gap-2 bg-amber-mist px-4 py-2 text-sm font-semibold text-amber">
            <WifiOff className="h-4 w-4 shrink-0" /> Você está sem internet. Dá para consultar o que já está na tela, mas nada será salvo até a conexão voltar.
          </div>
        )}
        <Announcements />
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-8">
          <Outlet />
        </main>
      </div>

      <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur safe-bottom lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {bottom.map((it) => (
            <li key={it.to}>
              <NavLink to={it.to} end={it.end} className={({ isActive }) => clsx("flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[11px] font-bold", isActive ? "text-rose-ink" : "text-muted")}>
                {({ isActive }) => (<>
                  <span className={clsx("flex h-8 w-12 items-center justify-center rounded-full transition", isActive && "bg-blush")}><it.icon className="h-5 w-5" aria-hidden /></span>
                  {it.label}
                </>)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function Announcements() {
  const [hidden, setHidden] = useState<string[]>(() => JSON.parse(localStorage.getItem("al-hidden-ann") || "[]"));
  const { data } = useQuery({
    queryKey: ["announcements"],
    staleTime: 5 * 60_000,
    queryFn: async () => (await supabase.from("announcements").select("id,title,body").eq("active", true).order("created_at", { ascending: false }).limit(3)).data ?? [],
  });
  const list = (data ?? []).filter((a) => !hidden.includes(a.id));
  if (!list.length) return null;
  return (
    <div className="space-y-px">
      {list.map((a) => (
        <div key={a.id} className="flex items-start gap-3 bg-lavender px-4 py-2.5 text-sm text-ink">
          <p className="flex-1"><strong>{a.title}.</strong> {a.body}</p>
          <button className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-white/60" aria-label="Dispensar aviso" onClick={() => { const n = [...hidden, a.id]; setHidden(n); localStorage.setItem("al-hidden-ann", JSON.stringify(n)); }}><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  );
}
