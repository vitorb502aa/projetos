'use strict';
{
  const $ = s => document.querySelector(s);
  const lessons = window.aulas.map(([id, title, channel, theme, lang], index) => ({ id, title, channel, theme, lang, index }));
  const byId = new Map(lessons.map(l => [l.id, l]));

  // Agrupa vídeos "· parte N" do mesmo canal numa série.
  const seriesKey = l => l.title.split(' · parte ')[0] + '|' + l.channel;
  const seriesMap = new Map();
  for (const l of lessons) {
    const key = seriesKey(l);
    if (!seriesMap.has(key)) seriesMap.set(key, []);
    seriesMap.get(key).push(l);
  }
  for (const parts of seriesMap.values()) parts.forEach(l => { l.parts = parts; });
  const groups = [...seriesMap.values()];
  const baseTitle = l => l.parts.length > 1 ? l.title.split(' · parte ')[0] : l.title;
  const partLabel = l => (l.title.match(/parte (\d+)/) || [])[1];

  const ICONS = {
    'Todas': '<circle cx="26" cy="27" r="17" class="ic-fill"/><path d="M13 21c9 4 17 4 26 0M10 29c11 5 21 5 32 0M15 37c8 3 15 3 22 0" class="ic-line"/><path d="M41 37c4 4 7 4 9 1" class="ic-line"/>',
    'Porta-maternidade': '<circle cx="26" cy="29" r="17" fill="none" stroke="var(--c)" stroke-width="5"/><circle cx="26" cy="29" r="17" fill="none" stroke="var(--surface)" stroke-width="1.2" stroke-dasharray="3 3"/><path d="M26 12 20 6M26 12l6-6" class="ic-line"/><path d="M26 13c-5-6-12-5-11 0s7 3 11 0c4 3 10 5 11 0s-6-6-11 0z" fill="var(--s)" stroke="var(--ink)" stroke-width="2"/><circle cx="26" cy="31" r="5" fill="var(--s)"/>',
    'Safári': '<circle cx="26" cy="27" r="19" class="ic-fill"/><circle cx="26" cy="28" r="12" class="ic-soft"/><circle cx="16" cy="15" r="4" class="ic-soft"/><circle cx="36" cy="15" r="4" class="ic-soft"/><circle cx="21.5" cy="26" r="1.8" class="ic-dot"/><circle cx="30.5" cy="26" r="1.8" class="ic-dot"/><path d="M24 31h4l-2 2.4z" class="ic-dot"/><path d="M23 35c2 1.5 4 1.5 6 0" class="ic-line"/>',
    'Céu e sonhos': '<path d="M30 8a19 19 0 1 0 14 30A16 16 0 0 1 30 8z" class="ic-fill"/><path d="M19 30c2 2 5 2 7 0" class="ic-line"/><path d="M41 9l2 4 4 .6-3 3 .8 4.4L41 19l-3.8 2 .8-4.4-3-3 4-.6z" fill="var(--s)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>',
    'Fazendinha e bosque': '<path d="M14 34a7 7 0 0 1 1-13 8 8 0 0 1 14-5 8 8 0 0 1 12 5 7 7 0 0 1 0 13z" class="ic-soft" stroke="var(--ink)" stroke-width="2"/><path d="M18 34v8M34 34v8" class="ic-line"/><ellipse cx="12" cy="26" rx="6" ry="7" class="ic-fill"/><circle cx="11" cy="25" r="1.6" class="ic-dot"/><path d="M8 20 4 18" class="ic-line"/>',
    'Fundo do mar': '<path d="M6 30c0-10 9-16 20-16s18 6 18 14c0 6-5 10-12 10H18C11 38 6 35 6 30z" class="ic-fill"/><path d="M44 28c2-4 6-6 7-5-1 3-2 6-5 7" class="ic-fill"/><path d="M10 31c6 4 22 4 30 0" fill="none" stroke="var(--s)" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="25" r="2" class="ic-dot"/><path d="M22 12c0-4 2-6 4-6M26 12c1-3 4-4 6-3" class="ic-line"/>',
    'Jardim e apliques': '<g fill="var(--c)"><circle cx="26" cy="13" r="8"/><circle cx="38" cy="22" r="8"/><circle cx="33" cy="36" r="8"/><circle cx="19" cy="36" r="8"/><circle cx="14" cy="22" r="8"/></g><circle cx="26" cy="26" r="6.5" fill="var(--s)" stroke="var(--ink)" stroke-width="2"/>'
  };
  const THEME_COLORS = {
    'Todas': ['var(--terra)', ''],
    'Porta-maternidade': ['var(--terra)', 'var(--mustard)'],
    'Safári': ['#c77a2a', '#f3d49a'],
    'Céu e sonhos': ['#efd9a8', 'var(--mustard)'],
    'Fazendinha e bosque': ['#8a5a44', '#fbf2ea'],
    'Fundo do mar': ['#6e98a8', '#d8ebf0'],
    'Jardim e apliques': ['#e8a3a0', 'var(--mustard)']
  };
  const THEME_NOTES = {
    'Porta-maternidade': 'Bases, guirlandas, bonecas e ursinhos',
    'Safári': 'Leão, girafa, elefante',
    'Céu e sonhos': 'Nuvem, lua e estrelas',
    'Fazendinha e bosque': 'Ovelha, cavalo, raposa',
    'Fundo do mar': 'Baleia, polvo, tartaruga',
    'Jardim e apliques': 'Flores, abelhas, borboleta'
  };
  const LANGS = ['Todos', 'Português', 'Espanhol', 'Inglês'];

  const store = {
    get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };
  const legacySaved = (() => { try { return JSON.parse(localStorage.getItem('atelie-salvas') || '[]'); } catch { return []; } })();
  const state = {
    view: 'all', theme: 'Todas', lang: 'Todos',
    saved: new Set(store.get('atelie2-salvas', legacySaved).filter(id => byId.has(id))),
    done: new Set(store.get('atelie2-feitas', []).filter(id => byId.has(id))),
    notes: store.get('atelie2-notas', {}),
    recent: store.get('atelie2-recente', null),
    current: null
  };
  const persist = () => {
    store.set('atelie2-salvas', [...state.saved]);
    store.set('atelie2-feitas', [...state.done]);
    store.set('atelie2-notas', state.notes);
    store.set('atelie2-recente', state.recent);
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const icon = name => `<svg viewBox="0 0 52 52" aria-hidden="true" style="--c:${THEME_COLORS[name][0]};--s:${THEME_COLORS[name][1] || 'var(--surface-2)'}">${ICONS[name]}</svg>`;
  const heartSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
  const playSvg = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

  // Temas
  const themeNames = ['Todas', ...new Set(lessons.map(l => l.theme))];
  $('#themes').innerHTML = themeNames.map(name => {
    const n = name === 'Todas' ? lessons.length : lessons.filter(l => l.theme === name).length;
    return `<button type="button" class="theme" data-theme-name="${esc(name)}" aria-pressed="${name === state.theme}">${icon(name)}<strong>${esc(name === 'Todas' ? 'Todos os temas' : name)}</strong><span>${n} vídeos${THEME_NOTES[name] ? ' · ' + esc(THEME_NOTES[name]) : ''}</span></button>`;
  }).join('');
  $('#themes').addEventListener('click', e => {
    const b = e.target.closest('.theme'); if (!b) return;
    state.theme = b.dataset.themeName; render();
    $('#catalog-heading').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#langs').innerHTML = LANGS.map(l => `<button type="button" data-lang="${l}" aria-pressed="${l === state.lang}">${l}</button>`).join('');
  $('#langs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { state.lang = b.dataset.lang; render(); } });

  document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { state.view = b.dataset.view; render(); }));
  $('#query').addEventListener('input', render);
  $('#clear').addEventListener('click', () => { state.theme = 'Todas'; state.lang = 'Todos'; state.view = 'all'; $('#query').value = ''; render(); });
  $('#home').addEventListener('click', e => { e.preventDefault(); $('#clear').click(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  function matches(l) {
    const q = norm($('#query').value.trim());
    if (state.theme !== 'Todas' && l.theme !== state.theme) return false;
    if (state.lang !== 'Todos' && !norm(l.lang).includes(norm(state.lang))) return false;
    if (state.view === 'saved' && !state.saved.has(l.id)) return false;
    if (state.view === 'done' && !state.done.has(l.id)) return false;
    return !q || norm([l.title, l.channel, l.theme, l.lang].join(' ')).includes(q);
  }

  function render() {
    document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === state.view)));
    document.querySelectorAll('.theme').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeName === state.theme)));
    document.querySelectorAll('#langs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
    $('#count-saved').textContent = state.saved.size;
    $('#count-done').textContent = state.done.size;

    const cards = groups.map(parts => ({ parts, hits: parts.filter(matches) })).filter(g => g.hits.length);
    const videoCount = cards.reduce((n, g) => n + g.hits.length, 0);
    const heading = { all: state.theme === 'Todas' ? 'Todas as aulas' : state.theme, saved: 'Aulas salvas', done: 'Aulas concluídas' }[state.view];
    $('#catalog-heading').textContent = heading;
    $('#status').textContent = videoCount ? `${videoCount} ${videoCount === 1 ? 'vídeo' : 'vídeos'} de ${lessons.length}` : '';

    const empty = !cards.length;
    $('#empty').hidden = !empty;
    $('#empty-text').textContent = state.view === 'saved' && !state.saved.size ? 'Toque no coração de uma aula para guardá-la aqui.'
      : state.view === 'done' && !state.done.size ? 'Quando terminar uma aula, marque como feita e ela aparece aqui.'
      : 'Nenhuma aula encontrada com esses filtros.';

    $('#grid').innerHTML = cards.map(({ parts, hits }) => {
      const l = hits[0];
      const allDone = parts.every(p => state.done.has(p.id));
      const doneCount = parts.filter(p => state.done.has(p.id)).length;
      const isSaved = parts.some(p => state.saved.has(p.id));
      const badge = parts.length > 1 ? `<span class="badge">${parts.length} partes</span>` : '';
      const doneBadge = allDone ? '<span class="badge done">✓ Feita</span>' : doneCount ? `<span class="badge done">${doneCount}/${parts.length}</span>` : '';
      return `<article class="card">
        <button class="thumb" type="button" data-open="${esc(l.id)}" aria-label="Assistir: ${esc(l.title)}">
          <img src="https://i.ytimg.com/vi/${esc(l.id)}/mqdefault.jpg" alt="" loading="lazy" width="320" height="180">
          ${badge}${doneBadge}<span class="play">${playSvg}</span>
        </button>
        <div class="card-body">
          <p class="chip-line"><span class="chip">${esc(l.theme)}</span><span class="chip soft">${esc(l.lang)}</span></p>
          <h3>${esc(baseTitle(l))}</h3>
          <p class="credit">${esc(l.channel)}</p>
          <div class="card-foot">
            <button class="quiet" type="button" data-open="${esc(l.id)}">${parts.length > 1 && hits.length === 1 ? 'Assistir parte ' + partLabel(l) : 'Assistir'}</button>
            <button class="heart" type="button" data-save="${esc(parts[0].id)}" aria-pressed="${isSaved}" aria-label="Salvar: ${esc(baseTitle(l))}">${heartSvg}</button>
          </div>
        </div>
      </article>`;
    }).join('');
    $('#grid').querySelectorAll('img').forEach(img => img.addEventListener('error', () => img.remove(), { once: true }));
    renderProgress();
  }

  $('#grid').addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) return openLesson(byId.get(open.dataset.open));
    const save = e.target.closest('[data-save]');
    if (save) {
      const parts = byId.get(save.dataset.save).parts;
      const on = !parts.some(p => state.saved.has(p.id));
      parts.forEach(p => on ? state.saved.add(p.id) : state.saved.delete(p.id));
      persist();
      if (state.view === 'saved') render();
      else { save.setAttribute('aria-pressed', String(on)); $('#count-saved').textContent = state.saved.size; }
    }
  });

  function renderProgress() {
    const n = state.done.size, pct = Math.round(n / lessons.length * 100);
    $('#progress-bar').style.width = pct + '%';
    $('#progress-pct').textContent = pct + '%';
    $('#progress-label').textContent = n ? `${n} de ${lessons.length} vídeos concluídos` : 'Nenhuma aula concluída ainda';
    const recent = byId.get(state.recent);
    const next = recent || lessons[0];
    $('#resume-label').textContent = recent ? 'Continuar de onde parei' : 'Comece por aqui';
    $('#resume-title').textContent = next.title;
  }
  $('#resume').addEventListener('click', () => openLesson(byId.get(state.recent) || lessons[0]));

  // Player
  const dialog = $('#player');
  function openLesson(l, { push = true } = {}) {
    if (!l) return;
    state.current = l;
    state.recent = l.id; persist();
    $('#video-title').textContent = l.title;
    $('#video-credit').textContent = 'Canal: ' + l.channel;
    $('#video-theme').textContent = l.theme;
    $('#video-lang').textContent = l.lang;
    $('#original').href = 'https://www.youtube.com/watch?v=' + encodeURIComponent(l.id);
    const frame = document.createElement('iframe');
    frame.title = l.title;
    frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(l.id) + '?autoplay=1&playsinline=1&rel=0';
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    $('#frame').replaceChildren(frame);
    $('#note').value = state.notes[l.id] || '';
    $('#note-hint').textContent = 'Salvo automaticamente neste aparelho.';
    renderPlayerState();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    $('#video-title').focus({ preventScroll: true });
    if (push && location.hash !== '#aula-' + l.id) history.pushState(null, '', '#aula-' + l.id);
    renderProgress();
  }
  function renderPlayerState() {
    const l = state.current;
    const done = state.done.has(l.id), saved = state.saved.has(l.id);
    $('#mark-done').setAttribute('aria-pressed', String(done));
    $('#mark-done span').textContent = done ? 'Feita!' : 'Marcar como feita';
    $('#mark-saved').setAttribute('aria-pressed', String(saved));
    $('#mark-saved span').textContent = saved ? 'Salva' : 'Salvar';
    const parts = $('#parts');
    parts.hidden = l.parts.length < 2;
    parts.innerHTML = l.parts.length < 2 ? '' : l.parts.map(p => `<button type="button" data-part="${esc(p.id)}" aria-current="${p === l}" class="${state.done.has(p.id) ? 'is-done' : ''}">Parte ${esc(partLabel(p))}</button>`).join('');
    $('#prev').disabled = l.index === 0;
    $('#next').disabled = l.index === lessons.length - 1;
    $('#prev').style.visibility = l.index === 0 ? 'hidden' : '';
    $('#next').style.visibility = l.index === lessons.length - 1 ? 'hidden' : '';
  }
  $('#parts').addEventListener('click', e => { const b = e.target.closest('[data-part]'); if (b) openLesson(byId.get(b.dataset.part)); });
  $('#prev').addEventListener('click', () => openLesson(lessons[state.current.index - 1]));
  $('#next').addEventListener('click', () => openLesson(lessons[state.current.index + 1]));
  $('#mark-done').addEventListener('click', () => {
    const id = state.current.id;
    state.done.has(id) ? state.done.delete(id) : state.done.add(id);
    persist(); renderPlayerState(); render();
  });
  $('#mark-saved').addEventListener('click', () => {
    const id = state.current.id;
    state.saved.has(id) ? state.saved.delete(id) : state.saved.add(id);
    persist(); renderPlayerState(); render();
  });
  let noteTimer;
  $('#note').addEventListener('input', e => {
    const id = state.current.id, text = e.target.value;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      if (text.trim()) state.notes[id] = text; else delete state.notes[id];
      persist(); $('#note-hint').textContent = 'Anotação salva.';
    }, 400);
  });
  $('#close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    $('#frame').replaceChildren();
    if (location.hash.startsWith('#aula-')) history.pushState(null, '', location.pathname + location.search);
  });

  function route() {
    const m = location.hash.match(/^#aula-(.+)$/);
    const l = m && byId.get(decodeURIComponent(m[1]));
    if (l) openLesson(l, { push: false });
    else if (dialog.open) dialog.close();
  }
  window.addEventListener('popstate', route);

  $('#total-videos').textContent = lessons.length;
  $('#total-receitas').textContent = groups.length;
  render();
  route();
}
