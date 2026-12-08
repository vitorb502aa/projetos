# Ateliê Lucrativo

> Seu talento merece ser valorizado.

Aplicativo web instalável (PWA) para artesãs organizarem preço, encomendas, orçamentos, catálogo, financeiro, estoque e divulgação. Foi pensado para o celular, com botões grandes e linguagem simples. Funciona sem IA paga: textos, ideias, paletas e artes são gerados no próprio aparelho a partir de modelos.

O acesso é vendido por pagamento único: a compra aprovada na Cakto libera o e-mail da compradora. Criar uma conta, sozinho, **não** dá acesso.

---

## Sumário

1. [O que o app faz](#o-que-o-app-faz)
2. [Tecnologia e estrutura](#tecnologia-e-estrutura)
3. [Rodar no computador](#rodar-no-computador)
4. [Configurar o Supabase](#configurar-o-supabase)
5. [Primeira administradora](#primeira-administradora)
6. [E-mails (SMTP)](#e-mails-smtp)
7. [Integração com a Cakto](#integração-com-a-cakto)
8. [Publicar (Netlify ou Vercel)](#publicar-netlify-ou-vercel)
9. [Testes](#testes)
10. [Custos de operação](#custos-de-operação)
11. [Segurança e LGPD](#segurança-e-lgpd)
12. [Pendências externas](#pendências-externas)
13. [Limitações conhecidas](#limitações-conhecidas)

---

## O que o app faz

| Módulo | Principais recursos |
|---|---|
| Painel inicial | Faturamento, recebido, a receber, despesas, lucro estimado, encomendas atrasadas e próximas, meta do mês. Filtros: hoje, semana, mês, mês anterior, personalizado. Somente dados reais. |
| Calcular preço | Modo simples e avançado (material por material, com conversão de unidades). Desperdício, horas, despesas fixas, embalagem, frete, taxas, comissão e impostos. Bloqueia margem + taxas ≥ 100%. Salva, duplica, gera PDF, envia texto pelo WhatsApp, vira produto ou orçamento. Histórico. |
| Materiais e estoque | Cadastro com custo unitário, entradas, saídas e ajustes (no banco, em transação). Alerta de estoque baixo. Baixa automática dos materiais da encomenda, sem duplicar. |
| Produtos | Fotos comprimidas no aparelho, preço, promoção, prazo, disponibilidade, ficha de materiais, visibilidade no catálogo e ordem. |
| Clientes | Cadastro, histórico de encomendas e cadastro rápido dentro da encomenda ou do orçamento. |
| Encomendas | Lista, quadro (kanban), calendário e próximas. Produção e pagamento com status separados. Pagamentos parciais, estornos, comprovante em PDF, mensagens prontas, histórico de status, cancelar, arquivar e duplicar. |
| Orçamentos | Numeração automática, validade, PDF, status e conversão em encomenda (uma única vez). |
| Catálogo digital | Página pública `/catalogo/seu-nome` com produtos, fotos, preços e botão de WhatsApp com o nome da peça. Pré-visualização, publicar e despublicar, link e QR Code. Nunca mostra custos, lucro ou dados de clientes. |
| Financeiro | Receitas, despesas e estornos por categoria. Pagamentos das encomendas entram sozinhos, sem contar em dobro. Relatórios, gráficos e exportação em CSV e PDF. Aviso de que é gerencial. |
| Metas | Quantas peças por mês, semana e dia; horas necessárias × disponíveis; avisa quando não cabe e sugere caminhos. Acompanha o faturamento do mês. |
| Agenda de produção | Visões mês, semana e lista com prazos de entrega e tarefas (comprar materiais, acabamento, embalar, publicar…). |
| Textos de divulgação | 13 tipos × 6 tons, 3 opções por vez, regenerar, editar, copiar, favoritar e abrir no WhatsApp. 62 mensagens prontas com dados preenchidos. Plano de publicações de 30 dias. Nunca inventa avaliações, escassez ou promoções. |
| Criador de artes | 15 modelos em 10 categorias, formatos 1080×1080, 1080×1350 e 1080×1920. Foto do aparelho ou do produto, logotipo, cores ou paleta. Exporta PNG de verdade (canvas) e salva o projeto. |
| Ideias criativas | 16 temas, personagens genéricos (sem marcas), elementos, nome de coleção, personalização, complementos, kits e paletas. Salvar e transformar em produto. |
| Paletas | 56 paletas em 11 categorias, copiar código, favoritar e usar na encomenda. |
| Perfil | Dados do ateliê, padrões de preço e metas, fuso, alertas, senha, baixar meus dados (JSON), excluir conta, termos, privacidade, ajuda e suporte configurável. |
| Central de ajuda | 10 tutoriais passo a passo e instalação no Android e no iPhone. Explicações nos campos com o botão (i). |
| Administração | Indicadores agregados, status do webhook, busca de usuárias, liberar, revogar e reativar acesso com histórico, gestão de mensagens, paletas, artigos de ajuda e avisos, configuração do suporte. Tudo registrado em log. |

## Tecnologia e estrutura

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS 3, TanStack Query 5, React Router 6, Recharts, jsPDF, qrcode, lucide-react, Nunito Sans (auto-hospedada).
- **Backend:** Supabase (Auth, Postgres com RLS, Storage, Edge Functions em Deno).
- **PWA:** vite-plugin-pwa (Workbox). O service worker guarda só os arquivos do app, nunca respostas da API.
- **Testes:** Vitest (unitários), PostgreSQL 16 real (banco, RLS e regras), Playwright (interface).

```
src/
  pages/          telas (cada módulo carrega sob demanda)
  components/     componentes de interface reutilizáveis
  hooks/          autenticação, perfil, acesso, salvar, online, suporte
  services/       acesso a dados (Supabase) e upload de imagens
  lib/            cálculos puros (preço, metas, datas, dinheiro, unidades), PDF, CSV, desenho das artes
  data/           conteúdo local: paletas, mensagens, gerador de textos, ideias, modelos de arte, ajuda
  types/          tipos das tabelas
supabase/
  migrations/     esquema, RLS, funções e gatilhos (aplicar em ordem)
  functions/      cakto-webhook e delete-account (Edge Functions)
  tests/          testes SQL executados em PostgreSQL real
tests/
  unit/           Vitest
  e2e/            Playwright (com backend simulado)
scripts/          make-icons.mjs (gera os ícones PNG do PWA)
```

Regras de dados importantes:

- Dinheiro sempre em **centavos inteiros** (`bigint`). Datas de negócio em `date`, no fuso da artesã (padrão America/Sao_Paulo).
- Todas as tabelas privadas têm `user_id` + RLS `user_id = auth.uid() and has_access()`. Chaves estrangeiras compostas `(user_id, id)` impedem ligar um registro a dados de outra conta, mesmo trocando IDs na requisição.
- Totais, status de pagamento, numeração, baixas de estoque e lançamentos financeiros de encomendas são calculados por gatilhos e funções no banco, não pelo navegador.

## Rodar no computador

Requisitos: Node.js 20 ou superior e um projeto Supabase (veja a próxima seção).

```bash
cd atelie-lucrativo
npm install
cp .env.example .env.local     # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm run dev                    # http://localhost:5173
```

Sem `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`, o app mostra uma tela avisando que não está configurado.

Variáveis do frontend (`.env.local` ou painel da hospedagem). Tudo que começa com `VITE_` fica visível no navegador, então **nunca** coloque a `service_role` aqui.

| Variável | Para quê |
|---|---|
| `VITE_SUPABASE_URL` | URL do projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | chave pública *anon* |
| `VITE_APP_URL` | endereço público do app (links do catálogo e de e-mails) |
| `VITE_SUPPORT_EMAIL`, `VITE_SUPPORT_WHATSAPP` | contato de suporte inicial (o admin pode configurar pelo painel) |
| `VITE_CHECKOUT_URL` | página de compra mostrada para quem ainda não tem acesso |
| `VITE_LEGAL_NAME`, `VITE_LEGAL_DOCUMENT`, `VITE_LEGAL_UPDATED_AT` | identificação nos Termos e na Privacidade (sem isso, as páginas mostram que faltam dados) |

## Configurar o Supabase

1. Crie um projeto em <https://supabase.com> (região São Paulo, `sa-east-1`, reduz a latência).
2. **Banco:** aplique as migrations **em ordem**:
   - pela CLI: `npx supabase link --project-ref SEU_REF` e `npx supabase db push`; ou
   - pelo painel: *SQL Editor*, cole e execute cada arquivo de `supabase/migrations/` na ordem do nome.
   A migration `..._storage.sql` cria os buckets `public-media` (fotos de produto, logotipo, capa) e `private-media` (referências das encomendas), com limite de 2 MB por arquivo e só JPEG, PNG ou WebP.
3. **Auth › URL Configuration:**
   - *Site URL:* o endereço do app (ex.: `https://seu-app.netlify.app`).
   - *Redirect URLs:* `https://seu-app.netlify.app/**` (e `http://localhost:5173/**` para desenvolvimento).
4. **Auth › Providers › Email:** mantenha *Confirm email* **ligado**. O acesso só vale para e-mail confirmado.
5. **Auth › Rate limits:** revise os limites de envio de e-mail depois de configurar o SMTP.
6. **Edge Functions:**
   ```bash
   npx supabase functions deploy cakto-webhook --no-verify-jwt
   npx supabase functions deploy delete-account
   npx supabase secrets set APP_URL=https://seu-app.netlify.app
   ```
   `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` são fornecidas automaticamente às funções.

## Primeira administradora

Crie a conta normalmente pelo app (`/criar-conta`) e confirme o e-mail. Depois, no *SQL Editor*:

```sql
-- descubra o id
select id, email from auth.users where email = 'seu-email@dominio.com';

-- torne administradora e libere o acesso
insert into public.user_roles(user_id, role) values ('<id>', 'admin');
insert into public.access_entitlements(email, status, source, notes)
  values ('seu-email@dominio.com', 'active', 'manual', 'administradora inicial')
  on conflict (email) do update set status = 'active';
```

Usuárias comuns não conseguem se promover: `user_roles` e `access_entitlements` não aceitam escrita pelo app (testado).

## E-mails (SMTP)

O Supabase envia confirmação de cadastro, link mágico, recuperação de senha e o convite de acesso após a compra. O servidor de e-mail embutido do Supabase tem limite baixo e serve só para testes. Para produção:

1. Contrate um serviço SMTP transacional (ex.: Resend, Brevo, Amazon SES, Postmark).
2. Configure o domínio de envio (SPF, DKIM).
3. Preencha em *Auth › SMTP Settings*.
4. Ajuste os textos em *Auth › Email Templates* para português.

## Integração com a Cakto

Fluxo: compra aprovada → Cakto chama `cakto-webhook` → a função valida a assinatura → `apply_cakto_event` registra o evento (idempotente) e libera o e-mail → a compradora recebe o convite (conta nova) ou um link de acesso (conta existente). Reembolso ou chargeback **do mesmo pedido** revoga o acesso. Acessos liberados manualmente não são revogados automaticamente.

Formato seguido (documentação pública da Cakto, `docs.cakto.com.br/conceitos/webhooks`): corpo `{ secret, event, data }`, cabeçalhos `X-Cakto-Timestamp` e `X-Cakto-Signature: v1=<hmac>`, HMAC-SHA256 sobre `"{timestamp}.{corpo}"`, tolerância de 5 minutos. Eventos usados: `purchase_approved`, `refund`, `chargeback` e `refund_requested` (este só é registrado). Os demais são registrados como ignorados.

Para ativar:

1. Na Cakto, crie o webhook com a URL `https://SEU_REF.supabase.co/functions/v1/cakto-webhook` e os eventos acima. Copie o **segredo** gerado.
2. Configure no Supabase:
   ```bash
   npx supabase secrets set CAKTO_WEBHOOK_SECRET=segredo-copiado
   npx supabase secrets set CAKTO_PRODUCT_IDS=id-do-produto,short-id-do-produto
   # só se a sua conta Cakto não enviar o cabeçalho de assinatura:
   # npx supabase secrets set CAKTO_ALLOW_BODY_SECRET=true
   ```
3. Use o envio de teste da Cakto e confira em *Administração › Visão geral* se o evento chegou como “processed”.

Enquanto `CAKTO_WEBHOOK_SECRET` ou `CAKTO_PRODUCT_IDS` não existirem, a função responde **503** e não libera nada. Proteções: assinatura com comparação em tempo constante, janela de tempo, limite de 256 KB, limite de 120 requisições por minuto por IP, deduplicação por `evento:pedido`, produto precisa estar na lista, e-mail precisa estar confirmado no app.

A liberação manual (Administração › Usuárias e acessos) é o plano B se a integração falhar.

## Publicar (Netlify ou Vercel)

Os arquivos `netlify.toml` e `vercel.json` já trazem o redirecionamento de SPA e os cabeçalhos de segurança (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy).

**Netlify:** *Add new site › Import from Git*. Base directory `atelie-lucrativo`, build `npm run build`, publish `dist`. Cadastre as variáveis `VITE_*` em *Site settings › Environment variables*.

**Vercel:** *New Project*. Root directory `atelie-lucrativo`, framework Vite, output `dist`. Cadastre as variáveis `VITE_*`.

Depois de publicar:
1. Atualize *Site URL* e *Redirect URLs* no Supabase com o domínio final.
2. Rode `supabase secrets set APP_URL=...` com o mesmo domínio.
3. Se usar domínio próprio, inclua-o em `connect-src` da CSP somente se mudar o domínio do Supabase (a CSP já permite `*.supabase.co`).

HTTPS é obrigatório para o PWA e é fornecido pelas duas plataformas.

Para gerar os ícones de novo depois de mudar `public/favicon.svg`: `node scripts/make-icons.mjs` (precisa do Playwright com Chromium).

## Testes

```bash
npm run typecheck   # TypeScript
npm test            # unitários (Vitest)
npm run test:db     # banco real: PostgreSQL 16 temporário + migrations + testes SQL
npm run test:e2e    # interface (Playwright) com backend simulado
npm run build       # build de produção + service worker
```

`test:db` precisa dos binários do PostgreSQL 16 (`PGBIN`, padrão `/usr/lib/postgresql/16/bin`). Ele cria um esquema `auth` mínimo para simular o Supabase.

Resultados da última execução e o que cada suíte cobre: [docs/RELATORIO-TESTES.md](docs/RELATORIO-TESTES.md).

## Custos de operação

O app foi feito para custar pouco por usuária, mas **não é gratuito nem ilimitado**. O que pode gerar custo:

| Serviço | Uso no app | Quando passa a custar |
|---|---|---|
| Supabase (banco, auth, storage, funções) | tudo | O plano gratuito pausa projetos sem uso e tem limites de banco, armazenamento, transferência e usuárias ativas. Para vender, use o plano pago (Pro), com cobrança mensal fixa e excedentes por uso. Confira os valores atuais em supabase.com/pricing. |
| Armazenamento de fotos | produtos, logotipo, capa, referências | Cresce com o número de fotos. As imagens são comprimidas para WebP no aparelho (lado máximo de 1600 px, ~100–300 KB) e há limite de 2 MB por arquivo. |
| Transferência (egress) | fotos do catálogo público | Cresce com as visitas aos catálogos. |
| SMTP transacional | confirmação, recuperação, convite | Planos gratuitos limitados; acima disso, cobrança por volume. |
| Hospedagem do frontend (Netlify ou Vercel) | arquivos estáticos | Planos gratuitos têm limites de banda e uso comercial; verifique os termos. |
| Domínio próprio | opcional | Anual. |

Medidas já tomadas: textos, ideias, paletas, ajuda e artes são gerados no aparelho (sem API de IA); módulos carregam sob demanda; consultas filtram por período e usam índices; o service worker não guarda dados privados; QR Code, PDF, CSV e PNG são gerados no navegador.

Para limitar armazenamento por usuária no futuro, a política de storage pode ganhar uma checagem de quantidade de arquivos por pasta.

## Segurança e LGPD

- Autenticação real (Supabase Auth, PKCE), e-mail confirmado e direito de acesso verificados no banco em toda leitura e escrita (`has_access()` nas políticas RLS).
- Funções administrativas exigem `is_admin()` no servidor e registram log (`audit_logs`), incluindo alterações de conteúdo.
- Segredos só nas Edge Functions (variáveis do Supabase). O frontend usa apenas a chave pública *anon*.
- Uploads: tipos e tamanho limitados no bucket, compressão no aparelho e pasta por usuária (`<user_id>/...`).
- CSV com proteção contra fórmulas; nenhum HTML vindo do usuário é renderizado como HTML.
- Nenhum dado de cartão é recebido ou guardado.
- O app nunca envia mensagens sozinho: o WhatsApp abre com o texto pronto e a usuária decide.
- A usuária baixa todos os seus dados (JSON) e exclui a conta pelo Perfil.
- Termos e Privacidade são **modelos**: preencha os dados reais da responsável e revise com assessoria jurídica.

## Pendências externas

Itens que dependem de contas, credenciais ou decisões fora do código:

| Item | Situação | O que fazer |
|---|---|---|
| Projeto Supabase | não criado | Criar, aplicar migrations, configurar Auth (seção acima) |
| SMTP de produção | não configurado | Contratar serviço e configurar no Supabase |
| Segredo e IDs do produto na Cakto | não fornecidos | Criar webhook na Cakto e rodar `supabase secrets set` |
| Teste real do webhook Cakto | **não executado** | Fazer uma compra de teste e um reembolso de teste após configurar |
| Edge Functions em execução | **não executadas** (sem Deno no ambiente de desenvolvimento) | Publicar e testar `cakto-webhook` (envio de teste da Cakto) e `delete-account` (conta de teste) |
| Políticas de Storage | escritas, **não executadas** (o PostgreSQL local não tem o esquema `storage`) | Após `db push`, enviar uma foto pelo app e tentar ler a pasta de outra conta |
| Contato de suporte | não informado | Configurar em Administração › Suporte ou em `VITE_SUPPORT_*` |
| Dados jurídicos | não informados | `VITE_LEGAL_NAME`, `VITE_LEGAL_DOCUMENT`, `VITE_LEGAL_UPDATED_AT` e revisão jurídica |
| Link de compra | não informado | `VITE_CHECKOUT_URL` |
| Domínio e hospedagem | não definidos | Publicar na Netlify ou Vercel |

## Limitações conhecidas

- **Prévia do catálogo em redes sociais:** o app é uma SPA. O título e a imagem do catálogo são definidos no navegador, e alguns robôs de redes sociais não executam JavaScript, então podem mostrar a prévia genérica do app. Resolver exige renderização no servidor ou uma função de borda na hospedagem.
- **Offline:** sem internet o app abre e mostra o que já está na tela, mas não salva nem carrega dados novos (avisa a usuária). Não há fila de sincronização.
- **Artes com foto de outro site:** fotos de produtos vêm do Storage do Supabase, que permite CORS; uma foto de origem sem CORS bloquearia a exportação (o app avisa).
- **Fontes nas artes:** usa Nunito Sans; se a fonte não carregar, o navegador usa a fonte do sistema.
- O limite de requisições do webhook é por instância da função (memória); para tráfego alto, use um limitador compartilhado.
