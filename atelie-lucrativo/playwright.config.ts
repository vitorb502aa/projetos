import { defineConfig } from "@playwright/test";

// Os testes de interface usam um backend simulado (tests/e2e/mock-backend.ts).
// O fluxo de dados e a segurança são testados contra PostgreSQL real em supabase/tests.
const E2E_ENV = { VITE_SUPABASE_URL: "http://supabase.e2e.test", VITE_SUPABASE_ANON_KEY: "e2e-anon-key", VITE_APP_URL: "http://localhost:5179" };

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:5179", locale: "pt-BR", timezoneId: "America/Sao_Paulo", acceptDownloads: true, trace: "off" },
  webServer: [
    {
      command: "npx vite --port 5179 --strictPort",
      url: "http://localhost:5179",
      reuseExistingServer: false,
      timeout: 60_000,
      env: E2E_ENV,
    },
    {
      // Build de produção servido com a mesma CSP da hospedagem (tests/e2e/csp.spec.ts)
      command: "npx vite build --outDir dist-e2e --emptyOutDir && npx vite preview --outDir dist-e2e --port 5180 --strictPort",
      url: "http://localhost:5180",
      reuseExistingServer: false,
      timeout: 120_000,
      env: { ...E2E_ENV, VITE_APP_URL: "http://localhost:5180" },
    },
  ],
});
