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
     Cabeçalho
     ------------------------------------------------------------------ */
  function minDeliveryFee() {
    if (BAIRROS.length) return Math.min(...BAIRROS.map((b) => toCents(b.taxa)));
    return toCents(ENTREGA.taxaFixa);
  }

  const ICONS = {
    folha: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/>',
    fogo: '<path d="M12 21c-3.9 0-7-2.8-7-6.5 0-3.4 2.6-5.3 4-8.5 1 2.3 2.3 3.3 3.5 3.8C12.8 7.7 13.5 5 15 3c.4 3.4 4 6 4 11.5 0 3.7-3.1 6.5-7 6.5z"/>',
    moto: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h5l2-6h-4M14 6h3l1 5M6 14l2-3h5"/>',
    cartao: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    whatsapp: '<path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.1z"/>',
    sacola: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    pino: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  };
  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.fogo}</svg>`;
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';

  function renderHeader() {
    document.title = `${LOJA.nome} · ${LOJA.subtitulo} · Cardápio Digital`;
    $("#brandName").textContent = LOJA.nome || "";
    $("#greeting").textContent = LOJA.saudacao || LOJA.subtitulo || "";
    if (LOJA.logo) $("#logoImg").src = LOJA.logo;
    $("#waLink").href = `https://wa.me/${String(LOJA.whatsapp || "").replace(/\D/g, "")}`;

    const fee = minDeliveryFee();
    const facts = [
      ["moto", "Entrega", LOJA.tempoEntrega || "—"],
      ["pino", BAIRROS.length && fee !== 0 ? "Taxa desde" : "Taxa", fee === 0 ? "Grátis" : money(fee)],
      PEDIDO_MIN > 0 ? ["sacola", "Pedido mínimo", money(PEDIDO_MIN)] : ["relogio", "Retirada", LOJA.tempoRetirada || "—"],
    ];
    $("#facts").innerHTML = facts.map(([ic, k, v]) => `<li><span class="facts__ic">${icon(ic)}</span><span><small>${esc(k)}</small><strong>${esc(v)}</strong></span></li>`).join("");

    const difs = CFG.diferenciais || [];
    $("#trust").innerHTML = difs.map((d) => `<li>${icon(d.icone)}<span>${esc(d.texto)}</span></li>`).join("");
    $("#trust").hidden = !difs.length;

    $("#footer").innerHTML = `
      <div class="wrap footer__in">
        <div class="footer__brand"><img src="${esc(LOJA.logo || "img/logo.svg")}" alt="" width="44" height="44"><div><strong>${esc(LOJA.nome)}</strong><span>${esc(LOJA.subtitulo || "")}</span></div></div>
        <p>${esc(LOJA.endereco || "")}</p>
        <p>${LOJA.telefoneExibicao ? `WhatsApp ${esc(LOJA.telefoneExibicao)}` : ""}${LOJA.instagram ? ` · <a href="https://instagram.com/${encodeURIComponent(LOJA.instagram)}" target="_blank" rel="noopener">@${esc(LOJA.instagram)}</a>` : ""}</p>
        <p class="footer__small">Imagens meramente ilustrativas. Preços sujeitos a alteração.</p>
      </div>`;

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
      ? `Aberto agora · até ${fmtHour(STATUS.closesAt)}`
      : STATUS.opensAt
        ? `Fechado · abre ${STATUS.opensWhen} às ${fmtHour(STATUS.opensAt)}`
        : "Fechado no momento";
    if (!$("#cartSheet").hidden) renderTotals();
  }

  function renderInfo() {
    const { day } = nowInStore();
    const rows = [1, 2, 3, 4, 5, 6, 0].map((d) => {
      const iv = intervalsOf(d);
      const txt = iv.length ? iv.map(([a, b]) => `${a} – ${b}`).join(" · ") : "Fechado";
      return `<li class="${d === day ? "today" : ""}"><span>${DIAS[d]}${d === day ? " (hoje)" : ""}</span><span>${esc(txt)}</span></li>`;
    });
    const pays = [PAG.pix && "Pix", PAG.cartao && "Cartão na entrega", PAG.dinheiro && "Dinheiro"].filter(Boolean).join(" · ");
    const feeInfo = BAIRROS.length
      ? `<ul class="info-list">${BAIRROS.map((b) => `<li><span>${esc(b.nome)}</span><span>${toCents(b.taxa) ? money(toCents(b.taxa)) : "Grátis"}</span></li>`).join("")}</ul>`
      : `<p class="info-p">Taxa de entrega: <strong>${toCents(ENTREGA.taxaFixa) ? money(toCents(ENTREGA.taxaFixa)) : "Grátis"}</strong></p>`;
    $("#infoBody").innerHTML = `
      <h3 class="info-h">Horário de atendimento</h3>
      <ul class="info-list">${rows.join("")}</ul>
      <h3 class="info-h">Endereço</h3>
      <p class="info-p">${esc(LOJA.endereco || "")}</p>
      <h3 class="info-h">Contato</h3>
      <p class="info-p">WhatsApp: <a href="https://wa.me/${esc(LOJA.whatsapp)}" target="_blank" rel="noopener">${esc(LOJA.telefoneExibicao || LOJA.whatsapp)}</a></p>
      ${LOJA.instagram ? `<p class="info-p">Instagram: <a href="https://instagram.com/${encodeURIComponent(LOJA.instagram)}" target="_blank" rel="noopener">@${esc(LOJA.instagram)}</a></p>` : ""}
      <h3 class="info-h">Entrega</h3>
      <p class="info-p">Tempo estimado: ${esc(LOJA.tempoEntrega || "—")}${ENTREGA.permitirRetirada !== false ? ` · Retirada: ${esc(LOJA.tempoRetirada || "—")}` : ""}</p>
      ${GRATIS_ACIMA ? `<p class="info-p">Entrega grátis em pedidos a partir de <strong>${money(GRATIS_ACIMA)}</strong>.</p>` : ""}
      ${PEDIDO_MIN ? `<p class="info-p">Pedido mínimo: <strong>${money(PEDIDO_MIN)}</strong>.</p>` : ""}
      ${feeInfo}
      <h3 class="info-h">Pagamento</h3>
      <p class="info-p">${esc(pays)} — pago na entrega ou na retirada.</p>`;
  }

  /* ------------------------------------------------------------------
     Cardápio
     ------------------------------------------------------------------ */
  // Retorna true se o produto tem grupo obrigatório com opções de preços diferentes
  function hasPricedRequired(p) {
    return groupsOf(p).some((g) => GRUPOS[g].min > 0 && GRUPOS[g].opcoes.some((o) => toCents(o.preco) > 0));
  }

  function priceHTML(p) {
    return `
      <span class="price">
        ${hasPricedRequired(p) ? '<small>a partir de</small>' : ""}
        <span>${money(toCents(p.preco))}${p.precoAntigo ? ` <s>${money(toCents(p.precoAntigo))}</s>` : ""}</span>
      </span>`;
  }

  function cardHTML(p, extraClass = "") {
    return `
      <button class="card ${extraClass}" type="button" data-product="${esc(p.id)}" aria-label="${esc(p.nome)}, ${esc(money(toCents(p.preco)))}">
        <span class="card__media">
          <img src="${esc(p.imagem || PLACEHOLDER)}" alt="" loading="lazy" decoding="async" width="360" height="270">
          ${p.selo ? `<span class="badge">${esc(p.selo)}</span>` : ""}
          <span class="card__qty" data-qty-for="${esc(p.id)}" hidden></span>
        </span>
        <span class="card__body">
          <span class="card__name">${esc(p.nome)}</span>
          <span class="card__desc">${esc(p.descricao || "")}</span>
          <span class="card__foot">${priceHTML(p)}<span class="card__add" aria-hidden="true">+</span></span>
        </span>
      </button>`;
  }

  function renderHero() {
    const banners = (CFG.banners || []).filter((b) => b && b.titulo);
    const hero = $(".hero");
    if (!banners.length) { hero.hidden = true; return; }
    $("#heroTrack").innerHTML = banners.map((b, i) => {
      const action = b.produto && PROD_BY_ID[b.produto]
        ? `data-product="${esc(b.produto)}"`
        : "data-scroll-menu";
      return `
        <article class="slide" aria-roledescription="slide" aria-label="${i + 1} de ${banners.length}">
          <img class="slide__img" src="${esc(b.imagem || LOJA.banner || PLACEHOLDER)}" alt="" ${i ? 'loading="lazy"' : ""} width="1400" height="800">
          <div class="slide__txt">
            ${b.selo ? `<span class="slide__kicker">${esc(b.selo)}</span>` : ""}
            <h2 class="slide__title">${esc(b.titulo)}${b.destaque ? `<span class="script">${esc(b.destaque)}</span>` : ""}</h2>
            ${b.texto ? `<p class="slide__desc">${esc(b.texto)}</p>` : ""}
            <button class="btn" type="button" ${action}>${esc(b.botao || "Ver cardápio")} ${ARROW}</button>
          </div>
        </article>`;
    }).join("");
    $$("#heroTrack img").forEach(imgFallback);

    const track = $("#heroTrack");
    const dots = $("#heroDots");
    dots.innerHTML = banners.length > 1
      ? banners.map((_, i) => `<button type="button" aria-label="Banner ${i + 1}" ${i === 0 ? 'aria-current="true"' : ""} data-slide="${i}"></button>`).join("")
      : "";
    const goTo = (i) => track.scrollTo({ left: i * track.clientWidth, behavior: "smooth" });
    const current = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    dots.addEventListener("click", (e) => {
      const d = e.target.closest("[data-slide]");
      if (d) { goTo(+d.dataset.slide); restart(); }
    });
    track.addEventListener("scroll", () => {
      const c = current();
      $$("button", dots).forEach((d, i) => d.toggleAttribute("aria-current", i === c));
    }, { passive: true });

    // Avança sozinho a cada 5 s (pausa quando o cliente toca ou passa o mouse)
    let timer = null;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function restart() {
      clearInterval(timer);
      if (reduce || banners.length < 2) return;
      timer = setInterval(() => {
        if (document.hidden || stack.length) return;
        goTo((current() + 1) % banners.length);
      }, 5000);
    }
    ["pointerdown", "mouseenter", "focusin"].forEach((ev) => track.addEventListener(ev, () => clearInterval(timer), { passive: true }));
    ["mouseleave", "focusout"].forEach((ev) => track.addEventListener(ev, restart, { passive: true }));
    track.addEventListener("touchend", () => setTimeout(restart, 3000), { passive: true });
    restart();
  }

  function renderOffer() {
    const o = CFG.oferta;
    const p = o && PROD_BY_ID[o.produto];
    if (!p) return;
    const pct = p.precoAntigo ? Math.round((1 - toCents(p.preco) / toCents(p.precoAntigo)) * 100) : 0;
    const box = $("#offer");
    box.hidden = false;
    box.innerHTML = `
      <div class="offer__txt">
        ${o.selo ? `<span class="offer__kicker">${esc(o.selo)}</span>` : ""}
        <h3>${esc(o.titulo || p.nome)}</h3>
        <p>${esc(o.texto || p.descricao || "")}</p>
        <p class="offer__price">${money(toCents(p.preco))}${p.precoAntigo ? ` <s>${money(toCents(p.precoAntigo))}</s>` : ""}</p>
        <button class="btn btn--sm" type="button" data-product="${esc(p.id)}">Pedir agora ${ARROW}</button>
      </div>
      <div class="offer__media">
        <img src="${esc(o.imagem || p.imagem || PLACEHOLDER)}" alt="" loading="lazy" width="720" height="540">
        ${pct > 0 ? `<span class="offer__badge"><b>${pct}%</b>OFF</span>` : ""}
      </div>`;
    imgFallback($("img", box));
  }

  function renderMenu() {
    renderHero();

    $("#cats").innerHTML = CATEGORIAS.map((c) => `
      <a class="cat" href="#cat-${esc(c.id)}" data-cat="${esc(c.id)}">
        <span class="cat__img"><img src="${esc(c.imagem || (PRODUTOS.find((p) => p.categoria === c.id) || {}).imagem || PLACEHOLDER)}" alt="" loading="lazy" width="120" height="120"></span>
        <span class="cat__name">${esc(c.curto || c.nome)}</span>
      </a>`).join("");

    const picks = PRODUTOS.filter((p) => p.selo && p.categoria !== "bebidas").slice(0, 8);
    $("#picksList").innerHTML = picks.map((p) => cardHTML(p, "card--pick")).join("");
    $("#picks").hidden = !picks.length;

    renderOffer();

    const tabLinks = (cls) => CATEGORIAS.map(
      (c, i) => `<a class="${cls}" href="#cat-${esc(c.id)}" data-cat="${esc(c.id)}" ${i === 0 ? 'aria-current="true"' : ""}>${esc(c.nome)}</a>`
    ).join("");
    $("#tabs").innerHTML = tabLinks("tab");
    $("#deskNav").innerHTML = tabLinks("desknav__link");

    $("#sections").innerHTML = CATEGORIAS.map((c) => {
      const items = PRODUTOS.filter((p) => p.categoria === c.id);
      return `
        <section class="section" id="cat-${esc(c.id)}" data-section="${esc(c.id)}">
          <div class="rowhead rowhead--section">
            <h2 class="section__title">${esc(c.nome)}</h2>
            <span class="section__count">${items.length} ${items.length === 1 ? "item" : "itens"}</span>
          </div>
          ${c.descricao ? `<p class="section__sub">${esc(c.descricao)}</p>` : ""}
          <div class="grid">${items.map((p) => cardHTML(p)).join("")}</div>
        </section>`;
    }).join("");

    $$("#cardapio img").forEach(imgFallback);

    document.addEventListener("click", (e) => {
      const prod = e.target.closest("[data-product]");
      if (prod) { e.preventDefault(); openProduct(prod.dataset.product); return; }
      const menu = e.target.closest("[data-scroll-menu]");
      if (menu) { e.preventDefault(); scrollToEl($("#sections")); return; }
      const top = e.target.closest("[data-go-top]");
      if (top) { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    });

    setupTabs();
    setupSearch();
  }

  const headerOffset = () => $("#appbar").offsetHeight;
  function scrollToEl(el) {
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset() + 2;
    window.scrollTo({ top, behavior: "smooth" });
  }

  function setupTabs() {
    const links = () => $$("#tabs [data-cat], #deskNav [data-cat], #cats [data-cat]");
    const setActive = (id) => {
      links().forEach((t) => {
        const on = t.dataset.cat === id;
        if (on && t.getAttribute("aria-current") !== "true") {
          t.setAttribute("aria-current", "true");
          const bar = t.parentElement;
          if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - bar.clientWidth / 2 + t.clientWidth / 2, behavior: "smooth" });
        } else if (!on) t.removeAttribute("aria-current");
      });
    };

    let lock = 0;
    links().forEach((t) =>
      t.addEventListener("click", (e) => {
        e.preventDefault();
        const sec = document.getElementById("cat-" + t.dataset.cat);
        if (!sec) return;
        setActive(t.dataset.cat);
        lock = Date.now() + 900;
        // Mostra a barra de abas antes de calcular a posição
        $("#appbar").classList.add("show-tabs");
        requestAnimationFrame(() => scrollToEl(sec));
      })
    );

    const appbar = $("#appbar");
    const onScroll = () => {
      // A linha de abas aparece quando os atalhos redondos saem da tela
      const cats = $(".cats-wrap");
      const homeVisible = !$("#home").hidden;
      const past = !homeVisible || (cats && cats.getBoundingClientRect().bottom < appbar.offsetHeight);
      appbar.classList.toggle("show-tabs", past || Date.now() < lock);
      appbar.classList.toggle("is-scrolled", window.scrollY > 4);

      if (Date.now() < lock) return;
      const offset = headerOffset() + 40;
      let current = CATEGORIAS[0] && CATEGORIAS[0].id;
      $$(".section").forEach((s) => {
        if (!s.hidden && s.getBoundingClientRect().top - offset <= 0) current = s.dataset.section;
      });
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) {
        const visible = $$(".section").filter((s) => !s.hidden);
        if (visible.length) current = visible[visible.length - 1].dataset.section;
      }
      setActive(current);
    };
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
    }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
  }

  function setupSearch() {
    const input = $("#search");
    input.addEventListener("input", () => {
      const q = norm(input.value.trim());
      let any = false;
      $$(".section").forEach((sec) => {
        let count = 0;
        $$(".card", sec).forEach((card) => {
          const p = PROD_BY_ID[card.dataset.product];
          const match = !q || norm(p.nome + " " + (p.descricao || "")).includes(q);
          card.hidden = !match;
          if (match) count++;
        });
        sec.hidden = count === 0;
        if (count) any = true;
      });
      $("#home").hidden = !!q;
      $("#emptySearch").hidden = any;
      window.dispatchEvent(new Event("scroll"));
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); input.blur(); }
    });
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
    toast("Adicionado à sacola ✓");
    ["#cartBar", "#bagBtn2", "#bagBtn"].forEach((sel) => {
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

  function renderCart() {
    const n = count();
    const bar = $("#cartBar");
    bar.hidden = n === 0;
    $("#cartBarCount").textContent = n;
    $("#cartBarTotal").textContent = money(subtotal());
    const label = `Ver sacola: ${n} ${n === 1 ? "item" : "itens"}, ${money(subtotal())}`;
    bar.setAttribute("aria-label", label);
    $$("[data-bag-count]").forEach((el) => { el.hidden = n === 0; el.textContent = n > 99 ? "99+" : n; });
    $("#tabTotal").textContent = n ? money(subtotal()) : "Sacola";
    $("#bagBtn").setAttribute("aria-label", n ? label : "Abrir sacola");
    $("#bagBtn2").setAttribute("aria-label", n ? label : "Abrir sacola");
    $("#bagBtn2").classList.toggle("has-items", n > 0);

    // Marcador de quantidade nos cards
    const perProduct = {};
    cart.forEach((it) => (perProduct[it.id] = (perProduct[it.id] || 0) + it.qty));
    $$("[data-qty-for]").forEach((el) => {
      const q = perProduct[el.dataset.qtyFor] || 0;
      el.hidden = !q;
      el.textContent = q ? `${q}×` : "";
      el.closest(".card").classList.toggle("in-cart", q > 0);
    });

    $("#cartEmpty").hidden = n > 0;
    $("#cartContent").hidden = n === 0;
    $("#cartFooter").hidden = n === 0;

    $("#cartList").innerHTML = cart.map((it, idx) => {
      const p = PROD_BY_ID[it.id];
      const opts = optionLines(it);
      return `
        <li class="citem">
          <img class="citem__img" src="${esc(p.imagem || PLACEHOLDER)}" alt="" width="64" height="64" loading="lazy">
          <div>
            <div class="citem__top">
              <p class="citem__name">${it.qty}× ${esc(p.nome)}</p>
              <span class="citem__total">${money(itemTotal(it))}</span>
            </div>
            ${opts.length ? `<ul class="citem__opts">${opts.map((o) => `<li>${o.single ? esc(o.group) + ": " : ""}${esc(o.name)}${o.price ? ` (+${money(o.price)})` : ""}</li>`).join("")}</ul>` : ""}
            ${it.obs ? `<p class="citem__obs">Obs.: ${esc(it.obs)}</p>` : ""}
            ${it.qty > 1 ? `<p class="citem__unit">${money(itemUnit(it))} cada</p>` : ""}
            <div class="citem__actions">
              <div class="stepper stepper--sm" aria-label="Quantidade de ${esc(p.nome)}">
                <button type="button" data-dec="${idx}" aria-label="Diminuir">−</button>
                <output>${it.qty}</output>
                <button type="button" data-inc="${idx}" aria-label="Aumentar" ${it.qty >= 99 ? "disabled" : ""}>+</button>
              </div>
              <button class="remove" type="button" data-remove="${idx}">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zM6 9h12l-1 12H7L6 9zm4 2v8h2v-8h-2zm3 0v8h2v-8h-2z"/></svg>
                Remover
              </button>
            </div>
          </div>
        </li>`;
    }).join("");
    $$("#cartList img").forEach(imgFallback);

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

  ["#cartBar", "#bagBtn", "#bagBtn2"].forEach((sel) => $(sel).addEventListener("click", () => {
    renderCart();
    openModal($("#cartSheet"));
  }));
  ["#statusBtn", "#infoBtn", "#infoBtn2"].forEach((sel) => $(sel).addEventListener("click", () => {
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
        BAIRROS.map((b, i) => `<option value="${i}">${esc(b.nome)} — ${toCents(b.taxa) ? money(toCents(b.taxa)) : "grátis"}</option>`).join("");
      txt.remove();
    } else {
      sel.remove();
      txt.id = "fBairro";
    }

    // Pagamentos
    const pays = [
      PAG.pix && { v: "pix", icon: "◈", t: "Pix", s: "Pague com Pix na entrega/retirada ou envie o comprovante" },
      PAG.cartao && { v: "cartao", icon: "💳", t: "Cartão na entrega", s: PAG.bandeiras ? `Crédito ou débito · ${PAG.bandeiras}` : "Crédito ou débito na maquininha" },
      PAG.dinheiro && { v: "dinheiro", icon: "💵", t: "Dinheiro", s: "Informe se precisa de troco" },
    ].filter(Boolean);
    $("#payList").innerHTML = pays.map((p) => `
      <label class="pay">
        <input type="radio" name="pagamento" value="${p.v}">
        <span class="pay__icon" aria-hidden="true">${p.icon}</span>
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

    if (!cart.length) { toast("Sua sacola está vazia"); return false; }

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
      if (!Number.isFinite(c) || c <= 0) add("fTroco", "Informe o valor para troco ou marque “Não preciso de troco”.");
      else if (c <= t) add("fTroco", `O valor precisa ser maior que o total (${money(t)}). Se for o valor exato, marque “Não preciso de troco”.`);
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
    $("#doneTitle").textContent = w ? "Pedido pronto para envio!" : "Falta só um toque!";
    $("#doneMsg").innerHTML = w
      ? `Abrimos o WhatsApp com a mensagem do seu pedido <strong>#${code}</strong>. Revise e toque em <strong>enviar</strong> para concluir.`
      : `Seu pedido <strong>#${code}</strong> está pronto. Toque no botão abaixo para abrir o WhatsApp, revise a mensagem e toque em <strong>enviar</strong>.`;
    $("#doneLink").lastElementChild.textContent = w ? "Abrir o WhatsApp novamente" : "Abrir o WhatsApp e enviar";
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
    toast("Sacola limpa. Bom apetite! 🍔");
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
})();
