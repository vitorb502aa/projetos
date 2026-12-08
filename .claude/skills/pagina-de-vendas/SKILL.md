---
name: pagina-de-vendas
description: Playbook obrigatório para criar ou refazer qualquer página de vendas, landing page, site de negócio ou página de captação neste repositório. Aplica a filosofia de design engineering de Emil Kowalski (skills em .claude/skills) com padrão visual de agência. Use sempre que o usuário pedir "página de vendas", "landing page", "site para meu negócio", "refazer a página", "deixar profissional" ou similar.
---

# Página de vendas com padrão de agência

Toda página de vendas deste repositório segue este playbook. Ele resume e aplica as skills de Emil Kowalski que estão em `.claude/skills/` (licença MIT, em `_emil-referencia/LICENSE`). Para decisões de detalhe, leia a skill original citada.

## 0. Antes de escrever código

1. Leia `emil-design-eng/SKILL.md`, `choreograph/SKILL.md`, `mobile-native/SKILL.md` (seção Baseline e Never Ship) e `_emil-referencia/ui-cheatsheet.md`.
2. Defina a **personalidade** do negócio em 3 palavras (ex.: "caseiro, quente, confiável"). Toda escolha de tipografia, cor e movimento precisa caber nelas (Cohesion).
3. Defina **uma** ação principal (ex.: chamar no WhatsApp). Todo CTA leva a ela.
4. Nunca invente preços, depoimentos, números de clientes, avaliações, telefones ou endereços. Use campos marcados `[EDITAR]` num arquivo de configuração central.

## 1. Estrutura que converte

Hero com promessa clara + CTA → prova/benefícios → produtos/ofertas → diferencial → como funciona → sobre (história real) → galeria → FAQ → CTA final → rodapé. Botão flutuante da ação principal no mobile.

## 2. Visual de agência (o que separa do "template")

- **Tipografia como protagonista**: display com serifa expressiva ou grotesca forte em tamanhos grandes (`clamp()`), `letter-spacing` negativo em títulos (-0.02em a -0.04em), `line-height` 0.95–1.1 em títulos e ~1.6 no corpo, corpo com `max-width: 65ch`. Tracking positivo só em rótulos pequenos em caixa alta.
- **Grid editorial**: assimetria intencional, sobreposição de imagens, números de seção, rótulos pequenos (eyebrows), muito respiro. Espaçamentos de uma escala fixa (tokens).
- **Fotografia grande** com `aspect-ratio` fixo e `object-fit: cover` (nada de layout shift). Sempre `width`/`height` ou `aspect-ratio` reservados.
- **Sombras e bordas**: sombras suaves em camadas e bordas semitransparentes, não bordas sólidas cinza.
- **Cor**: uma cor de fundo dominante, uma de texto, uma de destaque para CTA. Seções alternando claro/escuro para ritmo.
- **Detalhes**: `font-variant-numeric: tabular-nums` em números, `text-wrap: balance` em títulos, `text-wrap: pretty` em parágrafos, ícones alinhados opticamente.

## 3. Movimento (regras de Emil)

- Só `transform`, `opacity` (e `clip-path`). Nunca `transition: all`.
- Curvas fortes: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`. Nunca `ease-in` em UI.
- Durações: press 100–160ms, hover 150–200ms, menus 200–250ms, drawers/modais até 400–500ms. Entrada do hero (marketing, vista uma vez) pode usar 500–700ms com stagger de 80–150ms **não uniforme**.
- Botões: `:active { transform: scale(0.97) }`.
- Nunca `scale(0)`; partir de `scale(0.95)` + `opacity: 0`.
- Hover com movimento só dentro de `@media (hover: hover) and (pointer: fine)`.
- Reveal ao rolar: uma entrada por container (não animar o pai e escalonar os filhos), deslocamento pequeno (8–16px) ou `clip-path: inset(0 0 100% 0)` em imagens; `once`.
- Menu mobile (drawer): transição interruptível (transition, não keyframes), sai pelo mesmo lado que entrou, saída mais rápida que a entrada.
- `prefers-reduced-motion`: remover deslocamento, manter fades curtos.
- Nada pode bloquear o clique enquanto anima.

## 4. Mobile proporcional (mobile-native)

- Meta: `viewport-fit=cover`, `theme-color`. Nunca `user-scalable=no`.
- CSS base: `-webkit-tap-highlight-color: transparent`, `-webkit-text-size-adjust: 100%`, inputs com 16px, `touch-action: manipulation` em botões/links, `user-select: none` só em controles.
- Hero com `min-height: 100svh` (nunca `100vh`/`dvh` no hero).
- `env(safe-area-inset-bottom)` no botão flutuante e no rodapé.
- Alvos de toque ≥ 44px. Títulos escalam com `clamp()`; nada de texto de 60px num telefone de 360px.
- Testar em 360, 390, 768, 1280 e 1440px, sem overflow horizontal.

## 5. Checklist antes de entregar

| Verificar | Como |
| --- | --- |
| Sem layout shift | imagens com dimensões/aspect-ratio; fontes com `display=swap` e fallback próximo |
| Sem overflow horizontal | Playwright: `scrollWidth <= innerWidth` em todas as larguras |
| Todos os CTAs funcionam | links reais (`<a href>`), mensagem pré-preenchida correta |
| Eventos de rastreamento | só os permitidos; nunca `Purchase` ao abrir WhatsApp |
| Acessibilidade | contraste AA, foco visível, `aria-expanded` no menu, alt em imagens |
| Movimento | passa pela tabela "Never Ship" de `animate/SKILL.md` |
| Screenshots | desktop e mobile, revisados antes de publicar |
