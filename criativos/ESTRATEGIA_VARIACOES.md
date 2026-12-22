# Estratégia de variações dos campeões — Porta-maternidade

## Base (dados desde 27/11)
| Campeão | Vendas | CPA | Por que vende |
|---|---|---|---|
| CT 12 | 49 | R$16,61 | Avatar com peça pronta "acabei de terminar", tom de amiga, nome do bebê, variedade, "aprendi com material de 50 receitas" |
| CT 19 | 25 | R$19,28 | Sem voz: texto POV + embalando a peça para entrega |
| CT 36 | 8 | R$18,48 | Dor: fotos salvas que nunca virou peça |
| CT 02 | 9 | R$20,67 | Emocional: peça no quartinho do bebê |
| CT 18 | 3 | R$12,32 | Mesa cheia de modelos (pouco gasto) |

Regras fixas: peça pronta no 1º segundo; falar do material de 50 receitas em vídeo; 25–40s;
sem "renda extra", sem preço, sem "comente eu quero".

## Método: mudar UMA variável por vez
Ordem por chance de acerto:
1. **Gancho (0–3s)** — mantém o resto igual. Barato e o que mais move CTR.
2. **Peça/visual** — mesmo roteiro, outra peça (ursinho, safari, coelhinho, menino).
3. **Formato** — corte curto, texto POV por cima, legenda diferente, música.
4. **Roteiro novo no mesmo ângulo.**
5. **Ângulo derivado** (antes/depois, cliente recebendo, fotos salvas).

Volume semanal: 60% níveis 1–2, 30% nível 3–4, 10% ângulo novo.

## Nomenclatura
`CT12-H4`, `CT12-P-URSO`, `CT12-CURTO`, `CT19-POV3`, `CT19-VOZ` — sempre o pai na frente,
para saber qual família vende.

## Estrutura de teste
- CBO 1-1-3, R$35/dia, conjunto ABERTO, 3 variações da MESMA família por campanha.
- Vencedor validado → isolar em CBO 1-1-1 e escalar por orçamento (intraday, 2 em 2h).
- Sem duplicar o mesmo criativo.

## Critérios (CPA alvo R$12–17)
| Situação | Ação |
|---|---|
| CTR < 2,5% após ~1.000 impressões | Gancho fraco → pausar, testar outro gancho |
| CTR bom, sem checkout após R$25 | Corpo/meio fraco |
| R$45 gastos sem venda | Pausar |
| 1 venda até R$25 | Manter rodando |
| 3+ vendas com CPA ≤ R$17 | Validado → isolar 1-1-1 e escalar |

## Lote 1 (12 criativos, 4 campanhas 1-1-3)
**Família CT 12**
- CT12-H4: abre com close na peça + texto "Olha o que eu fiz pro quartinho da Sophia"
- CT12-H5: antes/depois — novelo → peça pronta em 2s
- CT12-H6: mãos entregando a peça para a mamãe
- CT12-CURTO: versão 25s mantendo a frase do material
- CT12-POV: CT 12 com texto POV no topo (junta 12 + 19)
- CT12-LEG: CT 12 com legenda em caixa branca em vez da amarela

**Família CT 19**
- CT19-POV2: "POV: a cliente chorou quando abriu a caixa"
- CT19-POV3: "POV: você fez o porta-maternidade do bebê da sua amiga"
- CT19-POV4: "POV: você parou de procurar receita no YouTube"
- CT19-PECAS: mesmo texto, embalando ursinho/safari/coelhinho
- CT19-MUS: mesmo vídeo, outra música
- CT19-VOZ: mesma cena com narração curta em 1ª pessoa

## Cadência
- Seg: análise da semana + roteiros do lote
- Ter–Qua: produção e subida (pausado → aprovação → ativa)
- Qui–Dom: leitura 2 em 2h, corte/escala
- Toda semana: novo lote com base na família que mais vendeu
