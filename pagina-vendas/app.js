'use strict';
{
  const COLORS = { 'Porta-maternidade': '#b9532f', 'Safári': '#c77a2a', 'Céu e sonhos': '#d39a2f', 'Fazendinha e bosque': '#8a5a44', 'Fundo do mar': '#6e98a8', 'Jardim e apliques': '#e8a3a0' };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const list = document.getElementById('theme-list');
  if (list && Array.isArray(window.aulas)) {
    const byTheme = new Map();
    for (const [, title, , theme, lang] of window.aulas) {
      if (!byTheme.has(theme)) byTheme.set(theme, []);
      byTheme.get(theme).push({ title, lang });
    }
    list.innerHTML = [...byTheme].map(([theme, items], i) => `
      <details${i === 0 ? ' open' : ''}>
        <summary><span class="dot" style="background:${COLORS[theme] || '#b9532f'}"></span><strong>${esc(theme)}</strong><span class="n">${items.length} aulas</span></summary>
        <ol>${items.map(it => `<li>${esc(it.title)} <span>· ${esc(it.lang)}</span></li>`).join('')}</ol>
      </details>`).join('');
  }

  const gallery = document.getElementById('gallery');
  document.querySelectorAll('.gallery-nav button').forEach(b => b.addEventListener('click', () => {
    const step = gallery.firstElementChild.getBoundingClientRect().width + 20;
    gallery.scrollBy({ left: step * Number(b.dataset.dir), behavior: 'smooth' });
  }));

  const sticky = document.getElementById('sticky');
  const hero = document.querySelector('.hero-cta');
  const offer = document.getElementById('oferta');
  let heroGone = false, offerIn = false;
  const update = () => sticky.classList.toggle('show', heroGone && !offerIn);
  new IntersectionObserver(([e]) => { heroGone = !e.isIntersecting && e.boundingClientRect.top < 0; update(); }).observe(hero);
  new IntersectionObserver(([e]) => { offerIn = e.isIntersecting; update(); }, { threshold: .15 }).observe(offer);
}
