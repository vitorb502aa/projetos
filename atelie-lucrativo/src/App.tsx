import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { Spinner, ErrorState } from "@/components/ui";
import { useAccess, useAuth, useProfile } from "@/hooks/auth";
import { DEMO, friendlyError, isConfigured } from "@/lib/supabase";
import { LoginPage, SignupPage, ForgotPasswordPage, SetPasswordPage, NoAccessPage } from "@/pages/auth/AuthPages";
import { UpdatePrompt } from "@/components/UpdatePrompt";

const Onboarding = lazy(() => import("@/pages/Onboarding"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Tools = lazy(() => import("@/pages/Tools"));
const Calculator = lazy(() => import("@/pages/pricing/Calculator"));
const PricingHistory = lazy(() => import("@/pages/pricing/History"));
const Materials = lazy(() => import("@/pages/Materials"));
const Products = lazy(() => import("@/pages/products/Products"));
const ProductForm = lazy(() => import("@/pages/products/ProductForm"));
const Customers = lazy(() => import("@/pages/Customers"));
const CustomerDetail = lazy(() => import("@/pages/CustomerDetail"));
const Orders = lazy(() => import("@/pages/orders/Orders"));
const OrderForm = lazy(() => import("@/pages/orders/OrderForm"));
const OrderDetail = lazy(() => import("@/pages/orders/OrderDetail"));
const Budgets = lazy(() => import("@/pages/budgets/Budgets"));
const BudgetForm = lazy(() => import("@/pages/budgets/BudgetForm"));
const BudgetDetail = lazy(() => import("@/pages/budgets/BudgetDetail"));
const CatalogSettings = lazy(() => import("@/pages/CatalogSettings"));
const PublicCatalog = lazy(() => import("@/pages/PublicCatalog"));
const Finance = lazy(() => import("@/pages/Finance"));
const Goals = lazy(() => import("@/pages/Goals"));
const Agenda = lazy(() => import("@/pages/Agenda"));
const Marketing = lazy(() => import("@/pages/Marketing"));
const ArtCreator = lazy(() => import("@/pages/ArtCreator"));
const Ideas = lazy(() => import("@/pages/Ideas"));
const Palettes = lazy(() => import("@/pages/Palettes"));
const Profile = lazy(() => import("@/pages/Profile"));
const Help = lazy(() => import("@/pages/Help"));
const Legal = lazy(() => import("@/pages/Legal"));
const Admin = lazy(() => import("@/pages/Admin"));

// A demonstração roda dentro de um quadro sem servidor próprio: rotas pelo #.
const Router = DEMO ? HashRouter : BrowserRouter;

function FullSpinner() {
  return <div className="flex min-h-[60vh] items-center justify-center"><Spinner /></div>;
}

/** Exige sessão, e-mail confirmado, direito de acesso e onboarding concluído. */
function Private({ children, admin, allowOnboarding }: { children: ReactNode; admin?: boolean; allowOnboarding?: boolean }) {
  const { session, ready } = useAuth();
  const loc = useLocation();
  const access = useAccess();
  const profile = useProfile();
  if (!ready) return <FullSpinner />;
  if (!session) return <Navigate to="/entrar" replace state={{ from: loc.pathname }} />;
  if (access.isLoading || profile.isLoading) return <FullSpinner />;
  if (access.error) return <div className="p-6"><ErrorState error={friendlyError(access.error)} onRetry={() => access.refetch()} /></div>;
  if (!access.data?.has_access) return <Navigate to="/acesso-pendente" replace />;
  if (admin && !access.data.is_admin) return <Navigate to="/" replace />;
  if (!allowOnboarding && profile.data && !profile.data.onboarding_done) return <Navigate to="/boas-vindas" replace />;
  return <>{children}</>;
}

function NotConfigured() {
  return (
    <div className="mx-auto max-w-xl p-8">
      <h1 className="text-2xl font-extrabold">Configuração pendente</h1>
      <p className="mt-2 text-muted">O app ainda não foi ligado ao banco de dados. Defina <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> (veja o README) e publique novamente.</p>
    </div>
  );
}

export default function App() {
  if (!isConfigured) return <NotConfigured />;
  return (
    <Router>
      {!DEMO && <UpdatePrompt />}
      <Suspense fallback={<FullSpinner />}>
        <Routes>
          <Route path="/entrar" element={<LoginPage />} />
          <Route path="/criar-conta" element={<SignupPage />} />
          <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />
          <Route path="/definir-senha" element={<SetPasswordPage />} />
          <Route path="/acesso-pendente" element={<NoAccessPage />} />
          <Route path="/catalogo/:slug" element={<PublicCatalog />} />
          <Route path="/termos" element={<Legal doc="termos" />} />
          <Route path="/privacidade" element={<Legal doc="privacidade" />} />
          <Route path="/boas-vindas" element={<Private allowOnboarding><Onboarding /></Private>} />
          <Route element={<Private><AppShell /></Private>}>
            <Route index element={<Dashboard />} />
            <Route path="ferramentas" element={<Tools />} />
            <Route path="precificacao" element={<Calculator />} />
            <Route path="precificacao/historico" element={<PricingHistory />} />
            <Route path="precificacao/:id" element={<Calculator />} />
            <Route path="materiais" element={<Materials />} />
            <Route path="produtos" element={<Products />} />
            <Route path="produtos/novo" element={<ProductForm />} />
            <Route path="produtos/:id" element={<ProductForm />} />
            <Route path="clientes" element={<Customers />} />
            <Route path="clientes/:id" element={<CustomerDetail />} />
            <Route path="encomendas" element={<Orders />} />
            <Route path="encomendas/nova" element={<OrderForm />} />
            <Route path="encomendas/:id" element={<OrderDetail />} />
            <Route path="encomendas/:id/editar" element={<OrderForm />} />
            <Route path="orcamentos" element={<Budgets />} />
            <Route path="orcamentos/novo" element={<BudgetForm />} />
            <Route path="orcamentos/:id" element={<BudgetDetail />} />
            <Route path="orcamentos/:id/editar" element={<BudgetForm />} />
            <Route path="catalogo" element={<CatalogSettings />} />
            <Route path="financeiro" element={<Finance />} />
            <Route path="metas" element={<Goals />} />
            <Route path="agenda" element={<Agenda />} />
            <Route path="divulgacao" element={<Marketing />} />
            <Route path="artes" element={<ArtCreator />} />
            <Route path="ideias" element={<Ideas />} />
            <Route path="paletas" element={<Palettes />} />
            <Route path="perfil" element={<Profile />} />
            <Route path="ajuda" element={<Help />} />
            <Route path="admin" element={<Private admin><Admin /></Private>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
}
