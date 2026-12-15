# Ateliê Porta-Maternidade

Webapp estático com 83 receitas (129 aulas em vídeo do YouTube) de crochê e amigurumi para porta-maternidade.

- `aulas.js` — lista dos vídeos: `[id do YouTube, título, canal, tema, idioma]`. Para adicionar uma aula, inclua uma linha nova.
- Vídeos com "· parte N" no título e o mesmo canal viram uma série num único card.
- Salvas, concluídas, anotações e última aula ficam no `localStorage` do aparelho.
- Cada aula tem link próprio: `#aula-<id>`.

Para publicar no Netlify, arraste esta pasta inteira em app.netlify.com (ou aponte o deploy para ela). Sem build.

Teste local: `python3 -m http.server 8000` dentro da pasta.
