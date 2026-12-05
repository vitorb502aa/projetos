// Exporta cada arte de posts.html em PNG (tamanho real do Instagram).
// Uso (na pasta projetos/):  python3 -m http.server 8766  e, em outro terminal,
// node nexora-instagram/src/render.js
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, '..', 'exports');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 1400 }, deviceScaleFactor: 1 });
  await p.goto('http://localhost:8766/nexora-instagram/src/posts.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(600);
  const ids = await p.$$eval('section.frame', els => els.map(e => e.id));
  for (const id of ids) {
    await p.locator('#' + id).screenshot({ path: path.join(OUT, id + '.png') });
    console.log('ok', id);
  }
  await b.close();
})();
