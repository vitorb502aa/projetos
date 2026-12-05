// Converte gerado/ebook.html em PDF, checando antes se algum conteúdo transborda da página.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'gerado');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + path.join(out, 'ebook.html'));
  await p.evaluate(() => document.fonts.ready);
  const problemas = await p.evaluate(() => [...document.querySelectorAll('.pg')].map((pg, i) => {
    const m = pg.querySelector('.miolo') || pg.querySelector('.capa-in');
    const lim = m.getBoundingClientRect();
    let pior = 0;
    m.querySelectorAll('*').forEach(el => { const r = el.getBoundingClientRect(); if (r.height) pior = Math.max(pior, r.bottom - lim.bottom, r.right - lim.right); });
    return pior > 0.5 ? `página ${i + 1}: transborda ${(pior / 3.78).toFixed(1)} mm` : null;
  }).filter(Boolean));
  const n = await p.evaluate(() => document.querySelectorAll('.pg').length);
  await p.pdf({ path: path.join(out, 'lembrancinhas-de-maternidade.pdf'), preferCSSPageSize: true, printBackground: true });
  console.log(`${n} páginas`);
  console.log(problemas.length ? 'TRANSBORDO:\n' + problemas.join('\n') : 'nenhum transbordo');
  await b.close();
})();
