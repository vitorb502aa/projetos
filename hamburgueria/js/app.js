/* =====================================================================
   Brasa Negra · Cardápio digital
   Lógica do cardápio, carrinho, checkout e envio pelo WhatsApp.
   Não é preciso editar este arquivo para personalizar a loja:
   use js/config.js.
   ===================================================================== */
(function () {
  "use strict";

  const CFG = window.CARDAPIO_CONFIG;
  if (!CFG) {
    document.body.insertAdjacentHTML("afterbegin", '<p class="noscript">Arquivo js/config.js não encontrado.</p>');
    return;
  }

  /* ------------------------------------------------------------------
     Utilitários
     ------------------------------------------------------------------ */
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

  // Todos os cálculos usam centavos inteiros para evitar erros de arredondamento.
  const toCents = (v) => Math.round((Number(v) || 0) * 100);
  const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const money = (cents) => BRL.format(cents / 100).replace(/ /g, " ");

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  // Converte "50", "50,00", "R$ 1.250,50" ou "50.5" em centavos. Retorna NaN se inválido.
  function parseMoney(str) {
    let s = String(str || "").replace(/[^\d.,]/g, "");
    if (!s) return NaN;
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) s = s.replace(/\./g, "");
    const n = Number(s);
    return Number.isFinite(n) ? Math.round(n * 100) : NaN;
  }

  const clean = (s, max = 140) => String(s || "").replace(/\s+/g, " ").trim().slice(0, max);

  const PLACEHOLDER =
    "data:image/svg+xml;charset=utf-8," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f4f1"/><stop offset="1" stop-color="#e4e0db"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><text x="200" y="170" font-size="80" text-anchor="middle">🍔</text></svg>'
    );
  function imgFallback(img) {
    img.addEventListener("error", () => { if (img.src !== PLACEHOLDER) img.src = PLACEHOLDER; }, { once: true });
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ------------------------------------------------------------------
     Dados
     ------------------------------------------------------------------ */
  const LOJA = CFG.loja || {};
  const ENTREGA = CFG.entrega || {};
  const PAG = CFG.pagamento || {};
  const GRUPOS = CFG.gruposAdicionais || {};
  const PRODUTOS = (CFG.produtos || []).filter((p) => p.disponivel !== false);
  const PROD_BY_ID = Object.fromEntries(PRODUTOS.map((p) => [p.id, p]));
  const CATEGORIAS = (CFG.categorias || []).filter((c) => PRODUTOS.some((p) => p.categoria === c.id));
  const BAIRROS = Array.isArray(ENTREGA.bairros) ? ENTREGA.bairros : [];
  const PEDIDO_MIN = toCents(LOJA.pedidoMinimo || 0);
  const GRATIS_ACIMA = toCents(ENTREGA.gratisAcimaDe || 0);

  const groupsOf = (p) => (p.adicionais || []).filter((g) => GRUPOS[g] && (GRUPOS[g].opcoes || []).length);

  /* ------------------------------------------------------------------
     Horário de funcionamento (no fuso da loja)
     ------------------------------------------------------------------ */
  const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const DIAS_CURTOS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const toMin = (hhmm) => { const [h, m] = String(hhmm).split(":").map(Number); return h * 60 + (m || 0); };

  function nowInStore() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: LOJA.fusoHorario || "America/Sao_Paulo",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    return { day, min: (Number(get("hour")) % 24) * 60 + Number(get("minute")) };
  }

  const intervalsOf = (day) => (CFG.horarios && CFG.horarios[day]) || [];

  function storeStatus() {
    const { day, min } = nowInStore();
    // Intervalos de hoje
    for (const [a, b] of intervalsOf(day)) {
      const s = toMin(a), e = toMin(b);
      if (e > s ? min >= s && min < e : min >= s) return { open: true, closesAt: b };
    }
    // Intervalos de ontem que passam da meia-noite
    const yday = (day + 6) % 7;
    for (const [a, b] of intervalsOf(yday)) {
      const s = toMin(a), e = toMin(b);
      if (e <= s && min < e) return { open: true, closesAt: b };
    }
    // Próxima abertura (até 7 dias à frente)
    for (let i = 0; i < 8; i++) {
      const d = (day + i) % 7;
      const starts = intervalsOf(d).map(([a]) => a).filter((a) => i > 0 || toMin(a) > min).sort((x, y) => toMin(x) - toMin(y));
      if (starts.length) {
        const when = i === 0 ? "hoje" : i === 1 ? "amanhã" : DIAS_CURTOS[d];
        return { open: false, opensAt: starts[0], opensWhen: when };
      }
    }
    return { open: false };
  }

  const fmtHour = (h) => h.replace(":00", "h").replace(":", "h");

  /* ------------------------------------------------------------------
     Abertura
     ------------------------------------------------------------------ */
  function minDeliveryFee() {
    if (BAIRROS.length) return Math.min(...BAIRROS.map((b) => toCents(b.taxa)));
    return toCents(ENTREGA.taxaFixa);
  }

  function renderHeader() {
    document.title = `${LOJA.nome} · ${LOJA.subtitulo} · Cardápio Digital`;
    $("#storeName").textContent = LOJA.nome || "";
    $("#barName").textContent = LOJA.nome || "";
    $("#storeDesc").textContent = LOJA.descricao || "";
    if (LOJA.logo) { $("#logoImg").src = LOJA.logo; $$(".ticket__head img").forEach((i) => (i.src = LOJA.logo)); }

    const fee = minDeliveryFee();
    const terms = [
      ["Entrega", LOJA.tempoEntrega || "—"],
      [BAIRROS.length && fee !== 0 ? "Taxa desde" : "Taxa", fee === 0 ? "grátis" : money(fee)],
      PEDIDO_MIN > 0 ? ["Pedido mínimo", money(PEDIDO_MIN)] : ["Retirada", LOJA.tempoRetirada || "—"],
    ];
    $("#terms").innerHTML = terms.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");

    $("#footer").innerHTML = `
      <p class="footer__name">${esc(LOJA.nome)}</p>
      <p>${esc(LOJA.endereco || "")}</p>
      <p>${LOJA.telefoneExibicao ? `WhatsApp <a href="https://wa.me/${esc(String(LOJA.whatsapp || "").replace(/\D/g, ""))}" target="_blank" rel="noopener">${esc(LOJA.telefoneExibicao)}</a>` : ""}${LOJA.instagram ? ` &nbsp;/&nbsp; <a href="https://instagram.com/${encodeURIComponent(LOJA.instagram)}" target="_blank" rel="noopener">@${esc(LOJA.instagram)}</a>` : ""}</p>
      <p class="footer__small">Fotos ilustrativas. Preços podem mudar sem aviso.</p>`;

    updateStatus();
    setInterval(updateStatus, 60 * 1000);
  }

  let STATUS = { open: true };
  function updateStatus() {
    STATUS = storeStatus();
    const btn = $("#statusBtn");
    btn.classList.toggle("is-open", STATUS.open);
    btn.classList.toggle("is-closed", !STATUS.open);
    $("#statusText").textContent = STATUS.open
      ? `Brasa acesa até ${fmtHour(STATUS.closesAt)}`
      : STATUS.opensAt
        ? `Fechado agora. Abre ${STATUS.opensWhen} às ${fmtHour(STATUS.opensAt)}`
        : "Fechado no momento";
    updateTicketMeta();
    if (!$("#cartSheet").hidden) renderTotals();
  }

  // Cabeçalho da comanda: data e hora no fuso da loja
  function updateTicketMeta() {
    const tz = LOJA.fusoHorario || "America/Sao_Paulo";
    const d = new Date();
    const date = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, day: "2-digit", month: "2-digit" }).format(d);
    const time = new Intl.DateTimeFormat("pt-BR", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(d);
    $("#ticketMeta").textContent = `${LOJA.nome || ""}  ${date}  ${time}`;
  }

  function renderInfo() {
    const { day } = nowInStore();
    const rows = [1, 2, 3, 4, 5, 6, 0].map((d) => {
      const iv = intervalsOf(d);
      const txt = iv.length ? iv.map(([a, b]) => `${a} às ${b}`).join(" e ") : "Fechado";
      return `<li class="${d === day ? "today" : ""}"><span>${DIAS[d]}${d === day ? " (hoje)" : ""}</span><span>${esc(txt)}</span></li>`;
    });
    const pays = [PAG.pix && "Pix", PAG.cartao && "cartão na entrega", PAG.dinheiro && "dinheiro"].filter(Boolean);
    const paysTxt = pays.length > 1 ? pays.slice(0, -1).join(", ") + " ou " + pays[pays.length - 1] : pays.join("");
    const feeInfo = BAIRROS.length
      ? `<ul class="info-list">${BAIRROS.map((b) => `<li><span>${esc(b.nome)}</span><span>${toCents(b.taxa) ? money(toCents(b.taxa)) : "grátis"}</span></li>`).join("")}</ul>`
      : `<p class="info-p">Taxa de entrega: <strong>${toCents(ENTREGA.taxaFixa) ? money(toCents(ENTREGA.taxaFixa)) : "grátis"}</strong></p>`;
    $("#infoBody").innerHTML = `
      <h3 class="info-h">Horário</h3>
      <ul class="info-list">${rows.join("")}</ul>
      <h3 class="info-h">Taxa por bairro</h3>
      ${feeInfo}
      <p class="info-p">Entrega em ${esc(LOJA.tempoEntrega || "—")}${ENTREGA.permitirRetirada !== false ? `. Retirada em ${esc(LOJA.tempoRetirada || "—")}` : ""}.</p>
      ${GRATIS_ACIMA ? `<p class="info-p">Entrega grátis a partir de <strong>${money(GRATIS_ACIMA)}</strong>.</p>` : ""}
      ${PEDIDO_MIN ? `<p class="info-p">Pedido mínimo de <strong>${money(PEDIDO_MIN)}</strong>, sem contar a entrega.</p>` : ""}
      <h3 class="info-h">Pagamento</h3>
      <p class="info-p">${esc(paysTxt.charAt(0).toUpperCase() + paysTxt.slice(1))}, na entrega ou na retirada.</p>
      <h3 class="info-h">Endereço e contato</h3>
      <p class="info-p">${esc(LOJA.endereco || "")}</p>
      <p class="info-p">WhatsApp <a href="https://wa.me/${esc(String(LOJA.whatsapp || "").replace(/\D/g, ""))}" target="_blank" rel="noopener">${esc(LOJA.telefoneExibicao || LOJA.whatsapp)}</a>${LOJA.instagram ? ` / Instagram <a href="https://instagram.com/${encodeURIComponent(LOJA.instagram)}" target="_blank" rel="noopener">@${esc(LOJA.instagram)}</a>` : ""}</p>`;
  }

  /* ------------------------------------------------------------------
     Cardápio
     ------------------------------------------------------------------ */
  // Retorna true se o produto tem grupo obrigatório com opções de preços diferentes
  function hasPricedRequired(p) {
    return groupsOf(p).some((g) => GRUPOS[g].min > 0 && GRUPOS[g].opcoes.some((o) => toCents(o.preco) > 0));
  }

  function cardHTML(p) {
    return `
      <button class="card" type="button" data-product="${esc(p.id)}" aria-label="${esc(p.nome)}, ${hasPricedRequired(p) ? "a partir de " : ""}${esc(money(toCents(p.preco)))}">
        <span class="card__photo">
          <img src="${esc(p.imagem || PLACEHOLDER)}" alt="" loading="lazy" decoding="async" width="360" height="270">
          ${p.selo ? `<span class="stamp">${esc(p.selo)}</span>` : ""}
          <span class="card__qty" data-qty-for="${esc(p.id)}" hidden></span>
          <span class="card__add" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>
        </span>
        <span class="card__row">
          <span class="card__name">${esc(p.nome)}</span>
          <span class="card__price">${hasPricedRequired(p) ? "<small>a partir de</small>" : ""}${money(toCents(p.preco))}${p.precoAntigo ? `<s>${money(toCents(p.precoAntigo))}</s>` : ""}</span>
        </span>
        <span class="card__desc">${esc(p.descricao || "")}</span>
      </button>`;
  }

  const catImage = (c) => c.imagem || (PRODUTOS.find((p) => p.categoria === c.id && p.imagem) || {}).imagem || PLACEHOLDER;

  function renderMenu() {
    const all = { id: "", nome: "Todos", img: (CFG.destaques && CFG.destaques[0] && PROD_BY_ID[CFG.destaques[0].produto] || PRODUTOS[0] || {}).imagem };
    $("#tabs").innerHTML = [all, ...CATEGORIAS.map((c) => ({ id: c.id, nome: c.nome, img: catImage(c) }))].map((c) => `
      <button class="cat" type="button" data-cat="${esc(c.id)}" aria-pressed="${c.id === "" ? "true" : "false"}">
        <span class="cat__img"><img src="${esc(c.img || PLACEHOLDER)}" alt="" width="64" height="64" loading="lazy"></span>
        <span class="cat__name">${esc(c.nome)}</span>
      </button>`).join("");

    $("#sections").innerHTML = CATEGORIAS.map((c) => {
      const items = PRODUTOS.filter((p) => p.categoria === c.id);
      return `
        <section class="section" id="cat-${esc(c.id)}" data-section="${esc(c.id)}">
          <h3 class="section__title">${esc(c.nome)} <span>${items.length}</span></h3>
          ${c.descricao ? `<p class="section__sub">${esc(c.descricao)}</p>` : ""}
          <div class="grid">${items.map(cardHTML).join("")}</div>
        </section>`;
    }).join("");

    $$("#cardapio img").forEach(imgFallback);

    document.addEventListener("click", (e) => {
      const prod = e.target.closest("[data-product]");
      if (prod) { e.preventDefault(); openProduct(prod.dataset.product); }
    });

    setupFilters();
    setupNav();
  }

  const headerOffset = () => $("#appbar").offsetHeight;

  // Filtro por categoria + busca (os dois juntos)
  let activeCat = "";
  function applyFilter() {
    const q = norm($("#search").value.trim());
    let shown = 0;
    $$(".section").forEach((sec) => {
      let count = 0;
      const catOk = !activeCat || sec.dataset.section === activeCat;
      $$(".card", sec).forEach((card) => {
        const p = PROD_BY_ID[card.dataset.product];
        const match = catOk && (!q || norm(p.nome + " " + (p.descricao || "")).includes(q));
        card.hidden = !match;
        if (match) count++;
      });
      sec.hidden = count === 0;
      shown += count;
    });
    $("#emptySearch").hidden = shown > 0;
    const catName = activeCat ? (CATEGORIAS.find((c) => c.id === activeCat) || {}).nome : "Todos";
    $("#menuCount").textContent = `${shown} ${shown === 1 ? "item" : "itens"} em ${catName}${q ? ` com “${$("#search").value.trim()}”` : ""}`;
  }

  function setupFilters() {
    $$("#tabs [data-cat]").forEach((b) => b.addEventListener("click", () => {
      activeCat = b.dataset.cat;
      $$("#tabs [data-cat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      applyFilter();
      const menuTop = $("#tabs").getBoundingClientRect().top + window.scrollY - headerOffset() - 12;
      if (window.scrollY > menuTop + 40) window.scrollTo({ top: menuTop, behavior: "smooth" });
    }));
    const input = $("#search");
    input.addEventListener("input", applyFilter);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); input.blur(); } });
    applyFilter();
  }

  // Cabeçalho: sombra ao rolar e item ativo do menu
  function setupNav() {
    const links = $$(".bar__nav a");
    const onScroll = () => {
      $("#appbar").classList.toggle("is-scrolled", window.scrollY > 8);
      const inMenu = $("#cardapio").getBoundingClientRect().top - headerOffset() < window.innerHeight * 0.4;
      links.forEach((a) => {
        const on = (a.getAttribute("href") === "#cardapio") === inMenu;
        if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    };
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
    }, { passive: true });
    onScroll();
    $("#searchBtn").addEventListener("click", () => {
      const top = $("#cardapio").getBoundingClientRect().top + window.scrollY - headerOffset() - 8;
      window.scrollTo({ top, behavior: "smooth" });
      setTimeout(() => $("#search").focus({ preventScroll: true }), 450);
    });
  }

  /* ------------------------------------------------------------------
     Destaques (carrossel do topo)
     O lanche entra "desmontado" em três camadas e se monta no lugar.
     ------------------------------------------------------------------ */
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
  const HERO = (CFG.destaques || [])
    .map((d) => (typeof d === "string" ? { produto: d } : d))
    .filter((d) => PROD_BY_ID[d.produto]);
  let heroIdx = 0;
  let heroTimer = null;

  function heroStageHTML(d) {
    const p = PROD_BY_ID[d.produto];
    const src = esc(p.imagem || PLACEHOLDER);
    const [a, b] = Array.isArray(d.camadas) && d.camadas.length === 2 ? d.camadas : [null, null];
    if (a == null) return `<div class="burger burger--drop"><img class="burger__full" src="${src}" alt=""></div>`;
    // Três faixas da mesma foto, com bordas suaves; ao final a foto inteira assume.
    return `
      <div class="burger" style="--a:${+a}%;--b:${+b}%">
        <img class="burger__layer burger__layer--top" src="${src}" alt="">
        <img class="burger__layer burger__layer--mid" src="${src}" alt="">
        <img class="burger__layer burger__layer--base" src="${src}" alt="">
        <img class="burger__full" src="${src}" alt="">
      </div>`;
  }

  function showHero(i, user) {
    if (!HERO.length) return;
    heroIdx = (i + HERO.length) % HERO.length;
    const d = HERO[heroIdx];
    const p = PROD_BY_ID[d.produto];
    $("#heroStage").innerHTML = heroStageHTML(d);
    $$("#heroStage img").forEach(imgFallback);
    const copy = $("#heroCopy");
    copy.classList.remove("is-in"); void copy.offsetWidth; copy.classList.add("is-in");
    $("#heroTitle").textContent = p.nome;
    $("#heroDesc").textContent = p.descricao || "";
    $("#heroPrice").innerHTML = `${hasPricedRequired(p) ? "<small>a partir de</small>" : ""}${money(toCents(p.preco))}`;
    $("#heroAdd").setAttribute("aria-label", `Pôr ${p.nome} na comanda`);
    $$("#heroThumbs [data-hero]").forEach((t, k) => {
      t.setAttribute("aria-selected", String(k === heroIdx));
      t.tabIndex = k === heroIdx ? 0 : -1;
    });
    $$("#heroDots span").forEach((s, k) => s.classList.toggle("on", k === heroIdx));
    if (user) restartHeroTimer();
  }

  function restartHeroTimer() {
    clearInterval(heroTimer);
    if (REDUCED.matches || HERO.length < 2) return;
    heroTimer = setInterval(() => {
      if (!document.hidden && !stack.length && !heroHold) showHero(heroIdx + 1);
    }, 6500);
  }
  let heroHold = false;

  function setupHero() {
    const hero = $(".hero");
    if (!HERO.length) { hero.hidden = true; return; }
    $("#heroWord").textContent = String(LOJA.palavraFundo || (LOJA.nome || "").split(" ")[0] || "").toUpperCase();
    $("#heroThumbs").innerHTML = HERO.map((d, k) => {
      const p = PROD_BY_ID[d.produto];
      return `<button type="button" role="tab" data-hero="${k}" aria-label="${esc(p.nome)}"><img src="${esc(p.imagem || PLACEHOLDER)}" alt="" width="72" height="72"></button>`;
    }).join("");
    $("#heroDots").innerHTML = HERO.map(() => "<span></span>").join("");
    $$("#heroThumbs img").forEach(imgFallback);
    $("#heroThumbs").addEventListener("click", (e) => {
      const t = e.target.closest("[data-hero]");
      if (t) showHero(+t.dataset.hero, true);
    });
    $("#heroThumbs").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      showHero(heroIdx + (e.key === "ArrowRight" ? 1 : -1), true);
      $(`#heroThumbs [data-hero="${heroIdx}"]`).focus();
    });
    $("#heroPrev").addEventListener("click", () => showHero(heroIdx - 1, true));
    $("#heroNext").addEventListener("click", () => showHero(heroIdx + 1, true));
    $("#heroAdd").addEventListener("click", () => openProduct(HERO[heroIdx].produto));
    if (HERO.length < 2) $(".hero__nav").hidden = true;

    // Pausa quando a pessoa está interagindo com o carrossel
    hero.addEventListener("pointerenter", () => (heroHold = true));
    hero.addEventListener("pointerleave", () => (heroHold = false));
    hero.addEventListener("focusin", () => (heroHold = true));
    hero.addEventListener("focusout", () => (heroHold = false));

    // Deslizar no celular
    let x0 = null;
    hero.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) showHero(heroIdx + (dx < 0 ? 1 : -1), true);
      x0 = null;
    });

    showHero(0);
    restartHeroTimer();
  }

  /* ------------------------------------------------------------------
     Modais (com suporte ao botão "voltar" do celular)
     ------------------------------------------------------------------ */
  const stack = [];
  let lastFocus = null;

  function showModal(el) {
    if (!stack.length) lastFocus = document.activeElement;
    stack.forEach((s) => (s.hidden = true));
    stack.push(el);
    el.hidden = false;
    $("#backdrop").hidden = false;
    document.body.classList.add("lock");
    const sc = $(".sheet__scroll", el);
    if (sc) sc.scrollTop = 0;
    requestAnimationFrame(() => el.focus({ preventScroll: true }));
  }
  // Marca quais modais têm uma entrada no histórico (para o "voltar" do celular).
  const pushed = new WeakSet();
  function openModal(el) {
    showModal(el);
    try {
      history.pushState({ modal: stack.length }, "");
      if (history.state && history.state.modal === stack.length) pushed.add(el);
    } catch (_) { /* ambiente sem histórico (iframe restrito) */ }
  }
  function hideTop() {
    const el = stack.pop();
    if (el) el.hidden = true;
    if (stack.length) {
      stack[stack.length - 1].hidden = false;
    } else {
      $("#backdrop").hidden = true;
      document.body.classList.remove("lock");
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
  }
  function closeModal() {
    if (!stack.length) return;
    const top = stack[stack.length - 1];
    if (pushed.has(top) && history.state && history.state.modal) history.back();
    else hideTop();
  }
  // Troca o modal do topo por outro sem mexer no histórico
  function swapModal(el) {
    const top = stack.pop();
    if (top) top.hidden = true;
    if (top && pushed.has(top)) { pushed.delete(top); pushed.add(el); }
    showModal(el);
  }
  window.addEventListener("popstate", () => { if (stack.length) hideTop(); });
  $("#backdrop").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stack.length) closeModal();
    if (e.key === "Tab" && stack.length) trapFocus(e, stack[stack.length - 1]);
  });
  function trapFocus(e, el) {
    const f = $$('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', el)
      .filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) closeModal();
  });

  /* ------------------------------------------------------------------
     Modal do produto
     ------------------------------------------------------------------ */
  let current = null; // { product, qty }

  function openProduct(id) {
    const p = PROD_BY_ID[id];
    if (!p) return;
    current = { product: p, qty: 1 };
    const img = $("#pImg");
    img.src = p.imagem || PLACEHOLDER;
    img.alt = p.nome;
    imgFallback(img);
    $("#pTitle").textContent = p.nome;
    $("#pDesc").textContent = p.descricao || "";
    $("#pPrice").innerHTML = `${money(toCents(p.preco))}${p.precoAntigo ? `<span class="price-old">${money(toCents(p.precoAntigo))}</span>` : ""}`;
    $("#pObs").value = "";
    $("#pObsCount").textContent = "0";

    $("#pGroups").innerHTML = groupsOf(p).map((gid) => {
      const g = GRUPOS[gid];
      const single = g.tipo === "unico" || g.max === 1;
      const hint = single
        ? (g.min > 0 ? "Escolha 1 opção" : "Escolha até 1 opção")
        : g.min > 0 ? `Escolha de ${g.min} a ${g.max} opções` : `Escolha até ${g.max} opções`;
      return `
        <fieldset class="group" data-group="${esc(gid)}" style="border:0;padding:0;min-width:0">
          <div class="group__head">
            <div>
              <legend class="group__title">${esc(g.titulo)}</legend>
              <p class="group__hint">${esc(hint)}</p>
            </div>
            <span class="pill ${g.min > 0 ? "pill--req" : ""}" data-pill>${g.min > 0 ? "Obrigatório" : "Opcional"}</span>
          </div>
          ${g.opcoes.map((o, i) => `
            <label class="opt">
              <span class="opt__name">${esc(o.nome)}</span>
              ${toCents(o.preco) ? `<span class="opt__price">+ ${money(toCents(o.preco))}</span>` : ""}
              <input type="${single ? "radio" : "checkbox"}" name="g-${esc(gid)}" value="${i}">
              <span class="opt__box" aria-hidden="true"></span>
            </label>`).join("")}
        </fieldset>`;
    }).join("");

    // Pré-seleciona a primeira opção de grupos obrigatórios de escolha única sem custo
    groupsOf(p).forEach((gid) => {
      const g = GRUPOS[gid];
      if ((g.tipo === "unico" || g.max === 1) && g.min > 0 && toCents(g.opcoes[0].preco) === 0) {
        const first = $(`[name="g-${CSS.escape(gid)}"]`, $("#pGroups"));
        if (first) first.checked = true;
      }
    });

    updateProductForm();
    openModal($("#productSheet"));
  }

  function readSelections() {
    const sel = {};
    $$("#pGroups [data-group]").forEach((fs) => {
      const gid = fs.dataset.group;
      sel[gid] = $$("input:checked", fs).map((i) => Number(i.value));
    });
    return sel;
  }

  function unitPrice(p, sel) {
    let c = toCents(p.preco);
    for (const gid in sel) {
      const g = GRUPOS[gid];
      if (!g) continue;
      sel[gid].forEach((i) => { if (g.opcoes[i]) c += toCents(g.opcoes[i].preco); });
    }
    return c;
  }

  function updateProductForm() {
    if (!current) return;
    const sel = readSelections();
    $$("#pGroups [data-group]").forEach((fs) => {
      const g = GRUPOS[fs.dataset.group];
      const n = sel[fs.dataset.group].length;
      const multi = !(g.tipo === "unico" || g.max === 1);
      if (multi) {
        $$("input", fs).forEach((i) => {
          i.disabled = !i.checked && n >= g.max;
          i.closest(".opt").classList.toggle("is-disabled", i.disabled);
        });
      }
      const pill = $("[data-pill]", fs);
      if (g.min > 0) {
        const ok = n >= g.min;
        pill.className = "pill " + (ok ? "pill--ok" : "pill--req");
        pill.textContent = ok ? "✓ Ok" : "Obrigatório";
        if (ok) fs.classList.remove("has-error");
      } else if (multi && n) {
        pill.className = "pill";
        pill.textContent = `${n}/${g.max}`;
      } else {
        pill.className = "pill";
        pill.textContent = "Opcional";
      }
    });
    $("#pQty").textContent = current.qty;
    $("#pMinus").disabled = current.qty <= 1;
    $("#pAddTotal").textContent = money(unitPrice(current.product, sel) * current.qty);
  }

  // Permite desmarcar rádio de grupo opcional tocando de novo
  $("#pGroups").addEventListener("click", (e) => {
    const input = e.target.closest(".opt") && $("input", e.target.closest(".opt"));
    if (!input || input.type !== "radio" || e.target !== input) return;
    const g = GRUPOS[input.closest("[data-group]").dataset.group];
    if (g.min === 0 && input.dataset.was === "1") { input.checked = false; }
    $$(`[name="${CSS.escape(input.name)}"]`).forEach((r) => (r.dataset.was = r.checked ? "1" : ""));
    updateProductForm();
  });
  $("#pGroups").addEventListener("change", updateProductForm);
  $("#pObs").addEventListener("input", (e) => ($("#pObsCount").textContent = e.target.value.length));
  $("#pMinus").addEventListener("click", () => { if (current && current.qty > 1) { current.qty--; updateProductForm(); } });
  $("#pPlus").addEventListener("click", () => { if (current && current.qty < 99) { current.qty++; updateProductForm(); } });

  $("#pForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!current) return;
    const sel = readSelections();
    let firstBad = null;
    $$("#pGroups [data-group]").forEach((fs) => {
      const g = GRUPOS[fs.dataset.group];
      const n = sel[fs.dataset.group].length;
      const bad = n < (g.min || 0) || n > (g.max || Infinity);
      fs.classList.toggle("has-error", bad);
      if (bad && !firstBad) firstBad = fs;
    });
    if (firstBad) {
      firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
      toast("Escolha as opções obrigatórias");
      return;
    }
    addToCart(current.product.id, sel, clean($("#pObs").value), current.qty);
    current = null;
    closeModal();
    toast("Na comanda");
    ["#stub", "#cartBtn"].forEach((sel) => {
      const el = $(sel);
      el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump");
    });
  });

  /* ------------------------------------------------------------------
     Carrinho (somente itens; nenhum dado pessoal é salvo)
     ------------------------------------------------------------------ */
  const CART_KEY = "cardapio-sacola-v1";
  const CART_TTL = 6 * 60 * 60 * 1000; // 6 horas
  let cart = [];

  function loadCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || "null");
      if (!raw || Date.now() - raw.t > CART_TTL) return [];
      // Revalida contra o config (produto/opção podem ter mudado)
      return (raw.items || []).filter((it) => {
        const p = PROD_BY_ID[it.id];
        if (!p || !(it.qty > 0)) return false;
        const allowed = groupsOf(p);
        for (const gid in it.sel) {
          if (!allowed.includes(gid)) return false;
          if (it.sel[gid].some((i) => !GRUPOS[gid].opcoes[i])) return false;
        }
        return allowed.every((gid) => (it.sel[gid] || []).length >= (GRUPOS[gid].min || 0));
      }).map((it) => ({ ...it, qty: Math.min(99, Math.floor(it.qty)), obs: clean(it.obs) }));
    } catch (_) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify({ t: Date.now(), items: cart })); } catch (_) { /* modo privado */ }
  }

  const itemKey = (id, sel, obs) =>
    id + "|" + Object.keys(sel).sort().map((g) => g + ":" + sel[g].slice().sort().join(",")).join(";") + "|" + norm(obs);

  function addToCart(id, sel, obs, qty) {
    const key = itemKey(id, sel, obs);
    const found = cart.find((it) => it.key === key);
    if (found) found.qty = Math.min(99, found.qty + qty);
    else cart.push({ key, id, sel, obs, qty });
    printKey = key;
    saveCart();
    renderCart();
  }

  const itemUnit = (it) => unitPrice(PROD_BY_ID[it.id], it.sel);
  const itemTotal = (it) => itemUnit(it) * it.qty;
  const subtotal = () => cart.reduce((s, it) => s + itemTotal(it), 0);
  const count = () => cart.reduce((s, it) => s + it.qty, 0);

  function optionLines(it) {
    const p = PROD_BY_ID[it.id];
    const out = [];
    groupsOf(p).forEach((gid) => {
      const g = GRUPOS[gid];
      (it.sel[gid] || []).forEach((i) => {
        const o = g.opcoes[i];
        out.push({ group: g.titulo, name: o.nome, price: toCents(o.preco), single: g.tipo === "unico" || g.max === 1 });
      });
    });
    return out;
  }

  let printKey = null; // linha recém-adicionada: ganha a animação de impressão
  function renderCart() {
    const n = count();
    const stub = $("#stub");
    stub.hidden = n === 0;
    $("#stubCount").textContent = `${n} ${n === 1 ? "item" : "itens"}`;
    $("#stubTotal").textContent = money(subtotal());
    stub.setAttribute("aria-label", `Ver comanda: ${n} ${n === 1 ? "item" : "itens"}, ${money(subtotal())}`);
    document.body.classList.toggle("has-stub", !stub.hidden);
    $("#cartBtnLabel").textContent = n ? `Comanda (${n} ${n === 1 ? "item" : "itens"})` : "Comanda vazia";
    $("#cartBtnTotal").textContent = money(subtotal());
    $("#cartBtnCount").hidden = n === 0;
    $("#cartBtnCount").textContent = n > 99 ? "99+" : n;
    $("#cartBtn").setAttribute("aria-label", n ? `Abrir comanda: ${n} ${n === 1 ? "item" : "itens"}, ${money(subtotal())}` : "Abrir comanda (vazia)");

    // Marcador de quantidade nos cards
    const perProduct = {};
    cart.forEach((it) => (perProduct[it.id] = (perProduct[it.id] || 0) + it.qty));
    $$("[data-qty-for]").forEach((el) => {
      const q = perProduct[el.dataset.qtyFor] || 0;
      el.hidden = !q;
      el.textContent = q ? `${q} na comanda` : "";
      el.closest(".card").classList.toggle("in-cart", q > 0);
    });

    $("#cartEmpty").hidden = n > 0;
    $("#cartContent").hidden = n === 0;
    $("#cartFooter").hidden = n === 0;
    $("#checkoutForm").hidden = n === 0;

    $("#cartList").innerHTML = cart.map((it, idx) => {
      const p = PROD_BY_ID[it.id];
      const opts = optionLines(it);
      return `
        <li class="tl${it.key === printKey ? " is-new" : ""}">
          <div class="tl__main">
            <span class="tl__qty">${it.qty}x</span>
            <span class="tl__name">${esc(p.nome)}</span>
            <span class="tl__dots" aria-hidden="true"></span>
            <span class="tl__price">${money(itemTotal(it))}</span>
          </div>
          ${opts.length ? `<ul class="tl__opts">${opts.map((o) => `<li>${o.single ? esc(o.group) + ": " : "+ "}${esc(o.name)}${o.price ? ` <span>${money(o.price)}</span>` : ""}</li>`).join("")}</ul>` : ""}
          ${it.obs ? `<p class="tl__obs">obs: ${esc(it.obs)}</p>` : ""}
          <div class="tl__ctrl">
            ${it.qty > 1 ? `<span class="tl__unit">${money(itemUnit(it))} cada</span>` : ""}
            <div class="mini" role="group" aria-label="Quantidade de ${esc(p.nome)}">
              <button type="button" data-dec="${idx}" aria-label="Diminuir ${esc(p.nome)}">−</button>
              <output>${it.qty}</output>
              <button type="button" data-inc="${idx}" aria-label="Aumentar ${esc(p.nome)}" ${it.qty >= 99 ? "disabled" : ""}>+</button>
            </div>
            <button class="tl__remove" type="button" data-remove="${idx}">Tirar</button>
          </div>
        </li>`;
    }).join("");
    printKey = null;

    renderTotals();
  }

  $("#cartList").addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.inc != null) {
      const it = cart[+t.dataset.inc];
      if (it && it.qty < 99) it.qty++;
    } else if (t.dataset.dec != null) {
      const it = cart[+t.dataset.dec];
      if (!it) return;
      if (it.qty > 1) it.qty--;
      else { cart.splice(+t.dataset.dec, 1); toast("Item removido"); }
    } else if (t.dataset.remove != null) {
      cart.splice(+t.dataset.remove, 1);
      toast("Item removido");
    } else return;
    saveCart();
    renderCart();
  });

  function openCart() {
    renderCart();
    openModal($("#cartSheet"));
  }
  $("#stub").addEventListener("click", openCart);
  $("#cartBtn").addEventListener("click", openCart);
  ["#statusBtn", "#infoBtn"].forEach((sel) => $(sel).addEventListener("click", () => {
    renderInfo();
    openModal($("#infoSheet"));
  }));

  /* ------------------------------------------------------------------
     Checkout
     ------------------------------------------------------------------ */
  const form = $("#checkoutForm");
  const getMode = () => (form.modo.value === "retirada" ? "retirada" : "entrega");
  const getPay = () => (form.pagamento ? form.pagamento.value : "");

  function setupCheckout() {
    $("#modeDeliveryTime").textContent = LOJA.tempoEntrega || "";
    $("#modePickupTime").textContent = LOJA.tempoRetirada || "";
    if (ENTREGA.permitirRetirada === false) {
      $("#pickupOption").remove();
      $("#modeSeg").classList.add("segmented--single");
    }
    $("#pickupInfo").innerHTML = `Retire seu pedido em: <strong>${esc(LOJA.endereco || "")}</strong>`;

    // Bairros
    const sel = $("#fBairro"), txt = $("#fBairroTxt");
    if (BAIRROS.length) {
      sel.innerHTML = `<option value="">Selecione o bairro</option>` +
        BAIRROS.map((b, i) => `<option value="${i}">${esc(b.nome)}: ${toCents(b.taxa) ? money(toCents(b.taxa)) : "grátis"}</option>`).join("");
      txt.remove();
    } else {
      sel.remove();
      txt.id = "fBairro";
    }

    // Pagamentos
    const pays = [
      PAG.pix && { v: "pix", t: "Pix", s: "A chave vem na resposta da loja" },
      PAG.cartao && { v: "cartao", t: "Cartão na maquininha", s: PAG.bandeiras ? `Crédito ou débito (${PAG.bandeiras})` : "Crédito ou débito" },
      PAG.dinheiro && { v: "dinheiro", t: "Dinheiro", s: "Diga se precisa de troco" },
    ].filter(Boolean);
    $("#payList").innerHTML = pays.map((p) => `
      <label class="pay">
        <input type="radio" name="pagamento" value="${p.v}">
        <span class="pay__txt"><strong>${esc(p.t)}</strong><small>${esc(p.s)}</small></span>
        <span class="pay__radio" aria-hidden="true"></span>
      </label>`).join("");

    form.addEventListener("change", (e) => {
      if (e.target.name === "modo") updateMode();
      if (e.target.name === "pagamento") { clearError("pagamento"); updatePayment(); }
      if (e.target.id === "fSemTroco") { updatePayment(); clearError("fTroco"); }
      renderTotals();
    });
    form.addEventListener("input", (e) => {
      if (e.target.id) clearError(e.target.id);
      if (e.target.id === "fTroco") updateTrocoHint();
    });
    $("#fTroco").addEventListener("blur", (e) => {
      const c = parseMoney(e.target.value);
      if (Number.isFinite(c) && c > 0) e.target.value = (c / 100).toFixed(2).replace(".", ",");
    });
    form.addEventListener("submit", onSubmit);

    updateMode();
    updatePayment();
  }

  function updateMode() {
    const delivery = getMode() === "entrega";
    $("#addressFields").hidden = !delivery;
    $("#pickupInfo").hidden = delivery;
    if (!delivery) ["fBairro", "fRua", "fNumero"].forEach(clearError);
  }

  function updatePayment() {
    const cash = getPay() === "dinheiro";
    $("#changeBox").hidden = !cash;
    $("#trocoField").hidden = $("#fSemTroco").checked;
    updateTrocoHint();
  }

  function deliveryFee() {
    if (getMode() !== "entrega") return { cents: 0, known: true };
    let cents;
    if (BAIRROS.length) {
      const v = $("#fBairro").value;
      if (v === "") return { cents: 0, known: false };
      cents = toCents(BAIRROS[+v].taxa);
    } else cents = toCents(ENTREGA.taxaFixa);
    if (GRATIS_ACIMA && subtotal() >= GRATIS_ACIMA) return { cents: 0, known: true, free: true };
    return { cents, known: true };
  }

  const total = () => subtotal() + deliveryFee().cents;

  function renderTotals() {
    const sub = subtotal();
    const fee = deliveryFee();
    const delivery = getMode() === "entrega";
    $("#sSubtotal").textContent = money(sub);
    $("#sFeeRow").hidden = !delivery;
    const feeEl = $("#sFee");
    feeEl.classList.toggle("free", fee.known && fee.cents === 0);
    if (!fee.known) feeEl.textContent = "Selecione o bairro";
    else if (fee.cents === 0) feeEl.textContent = "Grátis";
    else feeEl.textContent = money(fee.cents);
    if (BAIRROS.length && delivery && $("#fBairro").value !== "") {
      $("#sFeeLabel").textContent = `Taxa de entrega (${BAIRROS[+$("#fBairro").value].nome})`;
    } else $("#sFeeLabel").textContent = "Taxa de entrega";
    $("#sTotal").textContent = money(total());

    const minW = $("#minWarn");
    if (PEDIDO_MIN && sub < PEDIDO_MIN) {
      minW.hidden = false;
      minW.textContent = `Pedido mínimo de ${money(PEDIDO_MIN)} (sem a taxa). Faltam ${money(PEDIDO_MIN - sub)}.`;
    } else minW.hidden = true;

    const cw = $("#closedWarn");
    if (!STATUS.open) {
      cw.hidden = false;
      cw.textContent = CFG.aceitarPedidosFechado
        ? `Estamos fechados agora${STATUS.opensAt ? ` (abrimos ${STATUS.opensWhen} às ${fmtHour(STATUS.opensAt)})` : ""}. Você pode enviar o pedido e ele será confirmado quando abrirmos.`
        : `Estamos fechados agora${STATUS.opensAt ? `. Abrimos ${STATUS.opensWhen} às ${fmtHour(STATUS.opensAt)}` : ""}. Os pedidos ficam disponíveis no horário de atendimento.`;
    } else cw.hidden = true;

    const blocked = (PEDIDO_MIN && sub < PEDIDO_MIN) || (!STATUS.open && !CFG.aceitarPedidosFechado);
    $("#sendBtn").setAttribute("aria-disabled", blocked ? "true" : "false");
    updateTrocoHint();
  }

  function updateTrocoHint() {
    const hint = $("#trocoHint");
    if (getPay() !== "dinheiro" || $("#fSemTroco").checked) { hint.textContent = ""; return; }
    const c = parseMoney($("#fTroco").value);
    const t = total();
    if (Number.isFinite(c) && c > t) hint.textContent = `Seu troco será de ${money(c - t)}.`;
    else hint.textContent = `Total do pedido: ${money(t)}.`;
  }

  function setError(id, msg) {
    const p = $(`.field__error[data-for="${id}"]`);
    if (p) p.textContent = msg;
    const input = document.getElementById(id);
    const field = input && input.closest(".field");
    if (field) field.classList.add("has-error");
    if (input) input.setAttribute("aria-invalid", "true");
  }
  function clearError(id) {
    const p = $(`.field__error[data-for="${id}"]`);
    if (p) p.textContent = "";
    const input = document.getElementById(id);
    const field = input && input.closest(".field");
    if (field) field.classList.remove("has-error");
    if (input) input.removeAttribute("aria-invalid");
  }

  function validate() {
    const errors = [];
    const add = (id, msg) => { setError(id, msg); errors.push(id); };
    ["fNome", "fBairro", "fRua", "fNumero", "fTroco", "pagamento"].forEach(clearError);

    if (!cart.length) { toast("A comanda está em branco"); return false; }

    const nome = clean($("#fNome").value, 60);
    if (nome.length < 2) add("fNome", "Informe seu nome.");

    if (getMode() === "entrega") {
      const b = $("#fBairro");
      if (!clean(b.value)) add("fBairro", BAIRROS.length ? "Selecione o bairro." : "Informe o bairro.");
      if (clean($("#fRua").value).length < 3) add("fRua", "Informe a rua.");
      if (!clean($("#fNumero").value)) add("fNumero", "Informe o número (ou S/N).");
    }

    const pay = getPay();
    if (!pay) add("pagamento", "Escolha a forma de pagamento.");
    if (pay === "dinheiro" && !$("#fSemTroco").checked) {
      const c = parseMoney($("#fTroco").value);
      const t = total();
      if (!Number.isFinite(c) || c <= 0) add("fTroco", "Diga para quanto é o troco ou marque “Vou pagar o valor exato”.");
      else if (c <= t) add("fTroco", `O valor precisa ser maior que o total (${money(t)}). Se for o valor exato, marque “Vou pagar o valor exato”.`);
    }

    if (PEDIDO_MIN && subtotal() < PEDIDO_MIN) {
      toast(`Pedido mínimo: ${money(PEDIDO_MIN)}`);
      $("#minWarn").scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    if (!STATUS.open && !CFG.aceitarPedidosFechado) {
      toast("Estamos fechados no momento");
      return false;
    }

    if (errors.length) {
      const first = document.getElementById(errors[0]) || $(`.field__error[data-for="${errors[0]}"]`);
      const target = errors[0] === "pagamento" ? $("#payList") : first;
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      if (first && first.focus && errors[0] !== "pagamento") setTimeout(() => first.focus({ preventScroll: true }), 300);
      toast("Confira os campos destacados");
      return false;
    }
    return true;
  }

  /* ------------------------------------------------------------------
     Mensagem do WhatsApp
     ------------------------------------------------------------------ */
  function orderCode() {
    const d = new Date();
    const n = (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) % 10000;
    return String(n).padStart(4, "0") + String(Math.floor(Math.random() * 10));
  }

  function buildMessage(code) {
    const L = [];
    const line = "------------------------------";
    const mode = getMode();
    const fee = deliveryFee();
    const sub = subtotal();
    const tot = total();
    const pay = getPay();

    L.push(`*NOVO PEDIDO #${code}*`);
    L.push(`${LOJA.nome}${LOJA.subtitulo ? " - " + LOJA.subtitulo : ""}`);
    L.push(line);
    L.push(`*Cliente:* ${clean($("#fNome").value, 60)}`);
    L.push(`*Tipo:* ${mode === "entrega" ? "Entrega" : "Retirada no local"}`);
    L.push("");
    L.push("*ITENS DO PEDIDO*");
    cart.forEach((it) => {
      const p = PROD_BY_ID[it.id];
      L.push("");
      L.push(`*${it.qty}x ${p.nome}* - ${money(itemTotal(it))}`);
      L.push(`   Preço base: ${money(toCents(p.preco))}`);
      optionLines(it).forEach((o) => {
        L.push(o.single
          ? `   ${o.group}: ${o.name}${o.price ? ` (+${money(o.price)})` : ""}`
          : `   + ${o.name}${o.price ? ` (+${money(o.price)})` : ""}`);
      });
      if (it.obs) L.push(`   _Obs.: ${it.obs}_`);
      if (it.qty > 1) L.push(`   (${it.qty} x ${money(itemUnit(it))})`);
    });
    L.push("");
    L.push(line);
    L.push(`Subtotal: ${money(sub)}`);
    if (mode === "entrega") {
      const bairroNome = BAIRROS.length ? BAIRROS[+$("#fBairro").value].nome : "";
      L.push(`Taxa de entrega${bairroNome ? ` (${bairroNome})` : ""}: ${fee.cents ? money(fee.cents) : "Grátis"}`);
    }
    L.push(`*TOTAL: ${money(tot)}*`);
    L.push(line);

    const payName = { pix: "Pix", cartao: "Cartão na entrega", dinheiro: "Dinheiro" }[pay];
    L.push(`*Pagamento:* ${payName}`);
    if (pay === "pix" && PAG.chavePix) L.push(`Chave Pix: ${PAG.chavePix}`);
    if (pay === "dinheiro") {
      if ($("#fSemTroco").checked) L.push("Não precisa de troco");
      else {
        const c = parseMoney($("#fTroco").value);
        L.push(`Troco para: ${money(c)} (levar ${money(c - tot)} de troco)`);
      }
    }
    L.push("");

    if (mode === "entrega") {
      const bairro = BAIRROS.length ? BAIRROS[+$("#fBairro").value].nome : clean($("#fBairro").value, 60);
      const comp = clean($("#fComp").value, 60);
      const ref = clean($("#fRef").value, 80);
      L.push("*ENDEREÇO DE ENTREGA*");
      L.push(`${clean($("#fRua").value, 90)}, ${clean($("#fNumero").value, 10)}${comp ? ` - ${comp}` : ""}`);
      L.push(`Bairro: ${bairro}`);
      if (ref) L.push(`Referência: ${ref}`);
      L.push(`Previsão: ${LOJA.tempoEntrega || "-"}`);
    } else {
      L.push("*RETIRADA*");
      L.push(`Local: ${LOJA.endereco || "-"}`);
      L.push(`Previsão: ${LOJA.tempoRetirada || "-"}`);
    }
    L.push("");
    L.push("Pedido enviado pelo cardápio digital.");
    return L.join("\n");
  }

  function waLink(text) {
    const phone = String(LOJA.whatsapp || "").replace(/\D/g, "");
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }

  function onSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    const code = orderCode();
    const url = waLink(buildMessage(code));
    $("#doneLink").href = url;
    // Abre o WhatsApp (app no celular, WhatsApp Web no computador)
    // Tenta abrir o WhatsApp direto. Se o navegador bloquear, a tela seguinte
    // mostra o botão para o cliente tocar (link comum, sempre funciona).
    let w = null;
    try { w = window.open(url, "_blank"); } catch (_) { w = null; }
    if (w) { try { w.opener = null; } catch (_) { /* ignore */ } }
    $("#doneTitle").textContent = w ? "Comanda pronta" : "Falta um toque";
    $("#doneMsg").innerHTML = w
      ? `Abrimos o WhatsApp com a comanda <strong>#${code}</strong>. Confira e toque em <strong>enviar</strong>. O pedido só chega à loja depois disso.`
      : `A comanda <strong>#${code}</strong> está pronta. Abra o WhatsApp, confira a mensagem e toque em <strong>enviar</strong>.`;
    $("#doneLink").lastElementChild.textContent = w ? "Abrir o WhatsApp de novo" : "Abrir o WhatsApp";
    swapModal($("#doneSheet"));
  }

  $("#doneNew").addEventListener("click", () => {
    cart = [];
    saveCart();
    form.reset();
    updateMode();
    updatePayment();
    renderCart();
    closeModal();
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast("Comanda nova, em branco");
  });
  $("#doneBack").addEventListener("click", () => swapModal($("#cartSheet")));

  // Exposto para testes automatizados e depuração
  window.__cardapio = { buildMessage, subtotal, total, deliveryFee, parseMoney, storeStatus, get cart() { return cart; } };

  /* ------------------------------------------------------------------
     Inicialização
     ------------------------------------------------------------------ */
  renderHeader();
  renderMenu();
  setupCheckout();
  cart = loadCart();
  renderCart();
  setupHero();
})();
