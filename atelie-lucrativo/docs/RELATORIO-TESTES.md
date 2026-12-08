# Relatório de testes

Data da execução: 08/12/2026. Ambiente: Linux, Node 22, PostgreSQL 16, Chromium (Playwright 1.63).
Todos os resultados abaixo vieram de execução real dos comandos indicados. Nada foi marcado como aprovado sem rodar.

## Resumo

| Suíte | Comando | Resultado |
|---|---|---|
| TypeScript | `npm run typecheck` | sem erros |
| Build de produção + PWA | `npm run build` | concluído; service worker com 101 arquivos pré-carregados |
| Unitários (Vitest) | `npm test` | 4 arquivos, **58 testes aprovados** |
| Banco real (PostgreSQL 16) | `npm run test:db` | 2 arquivos SQL, **aprovados** |
| Interface (Playwright) | `npm run test:e2e` | 3 arquivos, **22 testes aprovados** (os 6 testes de largura percorrem 18 telas cada) |

## O que cada suíte cobre

### Unitários (`tests/unit`)
- **Precificação:** fórmula `preço = (base + taxas fixas) ÷ (1 − margem − taxas %)`, bloqueio quando margem + taxas ≥ 100%, centavos inteiros e arredondamento para cima, conversão de unidades (g/kg, m/cm, ml/l, unidade/dúzia…), erro em unidades incompatíveis, rateio de despesas fixas, desperdício, preço mínimo, markup equivalente.
- **Metas e datas:** quantidade de peças arredondada para cima, meta de lucro, capacidade × horas necessárias, avisos e sugestões, fuso America/Sao_Paulo, períodos do painel, formatação DD/MM/AAAA, prazos atrasados e próximos.
- **Webhook Cakto (lógica compartilhada):** assinatura HMAC válida e inválida, janela de tempo, segredo no corpo apenas quando permitido, chave de deduplicação, lista de produtos e remoção de dados desnecessários do payload.
- **Conteúdo:** 56 paletas válidas, 62 mensagens com marcadores conhecidos, 13 tipos × 6 tons gerando 3 variações diferentes, nenhum texto com preço, desconto, escassez ou avaliações inventadas, calendário de 30 dias, 16 temas de ideias, 15 modelos de arte e 3 formatos, quebra de texto das artes, 10 tutoriais de ajuda.

### Banco (`supabase/tests`), PostgreSQL real com as migrations
`test_010_access_and_flow.sql`
- Sem compra não há acesso a nenhuma tabela; usuária não se promove a admin nem se libera.
- Webhook idempotente (evento repetido não duplica), produto de outra oferta é ignorado, e-mail não confirmado não ganha acesso.
- Liberação manual por admin e indicadores agregados.
- Fluxo completo: material → cálculo → produto → cliente → orçamento (numeração e total) → aprovação → encomenda (sem duplicar) → pagamento parcial e total → lançamento no financeiro sem contar em dobro → estorno → baixa de estoque única → painel.
- Catálogo público sem custo, lucro, clientes ou encomendas; catálogo despublicado invisível.
- Isolamento entre duas contas: leitura, alteração, exclusão e ligação de IDs alheios bloqueadas.
- Reembolso revoga o acesso e oculta os dados; nova compra reativa e os dados voltam; revogação manual com histórico.

`test_020_modules.sql`
- Conteúdo global (mensagens, paletas, ajuda, avisos): só admin grava e cada alteração gera log; usuária não vê itens inativos nem os logs.
- Metas: uma por mês (upsert) e mês sempre no dia 1.
- Agenda, calendário de conteúdo, favoritos, artes salvas, ideias e textos salvos: restrições e isolamento.
- Excluir um orçamento que virou encomenda não altera total nem pagamentos da encomenda.
- Exportação LGPD inclui todos os módulos e omite contadores internos.
- Outra conta com acesso ativo não lê, altera, apaga nem liga tarefas a encomendas alheias, e não altera o suporte.

As asserções foram conferidas por mutação: alterar um valor esperado faz a suíte falhar.

### Interface (`tests/e2e`), Chromium
O backend Supabase é **simulado em memória** (`tests/e2e/mock-backend.ts`). Esses testes verificam telas, navegação e exportações; regras de dados e segurança são verificadas na suíte de banco.

- **Responsividade:** 18 telas em 320, 375, 390, 768, 1024 e 1440 px, sem rolagem lateral, sem erros no console e, no celular, sem botões ou links com menos de 32 px de altura. Navegação inferior no celular e lateral no computador.
- **Acesso:** sem login vai para `/entrar`; sem compra vai para `/acesso-pendente`; usuária comum não abre `/admin`; primeiro acesso vai para o onboarding.
- **Calculadora:** R$ 107,70 para materiais R$ 30,00 + 2 h × R$ 20,00 com margem 30% e taxa 5% (conferido à mão), bloqueio com margem 95% + taxa 5%, PDF válido e valor salvo igual ao exibido.
- **Criador de artes:** PNG real em 1080×1080, 1080×1350 e 1080×1920 (dimensões lidas do arquivo).
- **Divulgação:** 3 opções, regenerar muda o texto, favoritar grava, link do WhatsApp só abre a conversa (sem envio), mensagens prontas preenchidas e plano de 30 dias criado.
- **Catálogo:** QR Code PNG baixado; página pública mostra produto e preço, não contém custos, e o botão do WhatsApp leva o nome da peça.
- **Financeiro:** CSV com BOM, separador `;`, valores em formato brasileiro e fórmula neutralizada (`'=...`); PDF válido.
- **Paletas:** favoritar grava; "Usar em encomenda" abre a nova encomenda com a paleta escolhida.
- **Perfil:** "Baixar meus dados" gera JSON.
- **Sem internet:** aviso aparece e some quando a conexão volta.
- **Metas:** 22 peças (arredondado para cima) e aviso de falta de tempo; salva por mês.
- **CSP de produção:** o build final, servido com a Content-Security-Policy do `netlify.toml`, abre as telas principais, gera QR Code, PNG e PDF e registra o service worker sem nenhuma violação. Manifesto e ícones do PWA publicados.

Acentos nos PDFs conferidos extraindo o texto com `pdftotext`.

## Problemas encontrados pelos testes e corrigidos
- Botões de ajuda (i) com 28 px: aumentados para 40 px.
- Filtros de Encomendas causavam rolagem lateral em 1024 px: grade passou a se adaptar.
- Grades de duas colunas estouravam em 320 px: colunas com `minmax(0, 1fr)`.
- Download do QR Code usava `fetch` em URL `data:`, o que a CSP de produção bloquearia: troca por conversão direta.
- Cabeçalho HSTS ausente na configuração da Vercel e da Netlify: adicionado.

## O que NÃO foi testado (e por quê)
| Item | Motivo | Como testar |
|---|---|---|
| Edge Functions `cakto-webhook` e `delete-account` em execução | não havia Deno no ambiente; a lógica de assinatura e a função de banco que elas chamam estão testadas | publicar no Supabase e usar o envio de teste da Cakto e uma conta de teste |
| Webhook com a Cakto real | sem credenciais nem produto | compra e reembolso de teste após configurar |
| Políticas do Storage | o PostgreSQL local não tem o esquema `storage` do Supabase | enviar foto pelo app e tentar ler a pasta de outra conta com a chave anon |
| E-mails (convite, confirmação, recuperação) | sem SMTP configurado | configurar SMTP e testar cada fluxo |
| Interface contra um Supabase real | sem projeto Supabase | rodar o app apontando para o projeto e repetir o fluxo do teste de banco pela tela |
| Safari/iOS e Firefox | apenas Chromium disponível | testar instalação do PWA e exportações no iPhone |
