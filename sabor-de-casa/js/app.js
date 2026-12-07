/* =============================================================================
   APLICAÇÃO — cardápio, carrinho, Pão da Quinta, WhatsApp, galeria e FAQ.
   Todo o conteúdo vem de js/config.js.
   ============================================================================= */
(function () {
  "use strict";

  var C = window.SITE_CONFIG;
  var track = window.track || function () {};
  var CART_KEY = "sdc-cart-v1";
  var FORM_KEY = "sdc-checkout-v1";

  /* ------------------------------------------------------------- utilidades */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var get = function (path) { return path.split(".").reduce(function (o, k) { return o ? o[k] : undefined; }, C); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var brl = function (v) { return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); };
  var hasPrice = function (p) { return typeof p.preco === "number" && !isNaN(p.preco); };
  var productById = function (id) { return C.produtos.filter(function (p) { return p.id === id; })[0]; };
  var catById = function (id) { return C.categorias.filter(function (c) { return c.id === id; })[0]; };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var icon = function (id, cls) { return '<svg class="ico ' + (cls || "") + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  var clampQty = function (n) { n = parseInt(n, 10); return isNaN(n) || n < 1 ? 1 : n > 9999 ? 9999 : n; };

  var DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var ddmm = function (d) { return pad(d.getDate()) + "/" + pad(d.getMonth() + 1); };
  var longDate = function (d) { var s = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }); return s.charAt(0).toUpperCase() + s.slice(1); };
  var isoLocal = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var parseIso = function (s) { var p = (s || "").split("-"); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; };
  var today = function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d; };

  /** Próxima quinta-feira (sempre posterior a hoje, já que a reserva é antecipada). */
  function nextBakeDay() {
    var dia = C.paoDaQuinta.diaDaSemana == null ? 4 : C.paoDaQuinta.diaDaSemana;
    var d = today();
    var diff = (dia - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + (diff === 0 ? 7 : diff));
    return d;
  }

  /* --------------------------------------------------------------- WhatsApp */
  function waNumber() { return String(C.contato.whatsapp || "").replace(/\D/g, ""); }
  function waUrl(text) {
    var n = waNumber();
    return "https://wa.me/" + (n || "") + "?text=" + encodeURIComponent(text);
  }
  function openWhatsApp(text, origem) {
    var url = waUrl(text);
    track("Contact", { content_category: origem });
    var w = window.open(url, "_blank");
    if (w) { try { w.opener = null; } catch (e) { /* ignore */ } }
    else location.href = url; // bloqueador de pop-up: abre na mesma aba
    return url;
  }
  function formatPhone(n) {
    var m = n.match(/^55(\d{2})(\d{4,5})(\d{4})$/);
    return m ? "(" + m[1] + ") " + m[2] + "-" + m[3] : n;
  }

  /* ------------------------------------------------------------------ toast */
  var toastTimer;
  function toast(msg, warn) {
    var t = $("[data-toast]");
    t.innerHTML = icon(warn ? "i-sparkle" : "i-check") + "<span>" + esc(msg) + "</span>";
    t.classList.toggle("is-warn", !!warn);
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 2600);
  }

  /* ======================================================= CONFIG NO HTML */
  function applyConfig() {
    $$("[data-cfg]").forEach(function (el) {
      var v = get(el.getAttribute("data-cfg"));
      if (v) el.textContent = v;
    });
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

    if (C.negocio.logo) {
      $$("[data-logo]").forEach(function (el) {
        el.innerHTML = '<img src="' + esc(C.negocio.logo) + '" alt="" width="48" height="48">';
      });
    }

    var ig = (C.contato.instagram || "").replace(/^@/, "");
    $$("[data-ig-link]").forEach(function (a) { a.href = "https://www.instagram.com/" + (ig ? encodeURIComponent(ig) + "/" : ""); });
    $$("[data-ig-handle]").forEach(function (el) { el.textContent = ig ? "@" + ig : "@seuperfil"; });

    var n = waNumber();
    $$("[data-wa-label]").forEach(function (el) { el.textContent = n ? formatPhone(n) : "Fale conosco pelo WhatsApp"; });

    var next = nextBakeDay();
    $$("[data-next-thursday]").forEach(function (el) { el.textContent = longDate(next); });
    $$("[data-next-thursday-short]").forEach(function (el) { el.textContent = "Quinta, " + ddmm(next); });
    if (C.paoDaQuinta.prazoReserva) $("[data-pao-prazo]").textContent = C.paoDaQuinta.prazoReserva;

    if (!n && /[?&]debug=1/.test(location.search)) console.warn("[config] Número de WhatsApp não configurado em js/config.js");

    // SEO local (JSON-LD)
    var ld = {
      "@context": "https://schema.org",
      "@type": "Bakery",
      name: C.negocio.nome,
      description: C.negocio.descricao,
      url: C.negocio.urlDoSite,
      image: C.negocio.urlDoSite.replace(/\/$/, "") + "/assets/og-image.jpg",
      servesCuisine: "Brasileira",
      address: { "@type": "PostalAddress", addressLocality: C.negocio.cidade, addressCountry: "BR" },
      hasMenu: C.negocio.urlDoSite.replace(/\/$/, "") + "/#cardapio",
    };
    if (n) ld.telephone = "+" + n;
    if (ig) ld.sameAs = ["https://www.instagram.com/" + ig + "/"];
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(ld);
    document.head.appendChild(s);
  }

  /* ============================================================ CATEGORIAS */
  function renderCategories() {
    $("[data-categories]").innerHTML = C.categorias.map(function (c, i) {
      var count = C.produtos.filter(function (p) { return p.categoria === c.id; }).length;
      return (
        '<article class="cat-card reveal" style="--d:' + i * 70 + 'ms">' +
          '<div class="cat-img"><img src="' + esc(c.imagem) + '" alt="' + esc(c.nome) + '" loading="lazy" width="600" height="450"></div>' +
          '<div class="cat-body">' +
            '<span class="cat-count">' + count + (count === 1 ? " opção" : " opções") + "</span>" +
            "<h3>" + esc(c.nome) + "</h3>" +
            "<p>" + esc(c.descricao) + "</p>" +
            '<button type="button" class="link-arrow" data-goto-cat="' + esc(c.id) + '">Ver produtos ' + icon("i-arrow") + "</button>" +
          "</div>" +
        "</article>"
      );
    }).join("");

    $("[data-categories]").addEventListener("click", function (e) {
      var b = e.target.closest("[data-goto-cat]");
      if (!b) return;
      setFilter(b.getAttribute("data-goto-cat"));
      $("#cardapio").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ============================================================== CARDÁPIO */
  var currentFilter = "todos";

  function renderFilters() {
    var items = [{ id: "todos", nome: "Todos" }].concat(C.categorias);
    $("[data-filters]").innerHTML = items.map(function (c) {
      return '<button type="button" class="chip" data-filter="' + esc(c.id) + '" aria-pressed="' + (c.id === currentFilter) + '">' + esc(c.nome) + "</button>";
    }).join("");
    $("[data-filters]").addEventListener("click", function (e) {
      var b = e.target.closest("[data-filter]");
      if (b) setFilter(b.getAttribute("data-filter"));
    });
  }

  function setFilter(id) {
    currentFilter = id;
    $$("[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === id)); });
    renderProducts();
  }

  function priceHTML(p) {
    return hasPrice(p)
      ? '<span class="price">' + brl(p.preco) + (p.unidade ? '<small> / ' + esc(p.unidade) + "</small>" : "") + "</span>"
      : '<span class="price price-ask">Consulte o valor</span>';
  }

  function productCard(p, i) {
    var cat = catById(p.categoria);
    var flavors = (p.sabores || []).length
      ? '<fieldset class="flavors"><legend>Sabor</legend><div class="flavor-list">' +
          p.sabores.map(function (s, j) {
            var id = "f-" + p.id + "-" + j;
            return '<input type="radio" id="' + id + '" name="sabor-' + esc(p.id) + '" value="' + esc(s) + '"' + (j === 0 ? " checked" : "") + '><label for="' + id + '">' + esc(s) + "</label>";
          }).join("") +
        "</div></fieldset>"
      : "";
    var quick = (p.atalhos || []).length
      ? '<div class="quick" aria-label="Quantidades rápidas">' + p.atalhos.map(function (q) {
          return '<button type="button" data-quick="' + q + '">' + q + "</button>";
        }).join("") + "</div>"
      : "";

    return (
      '<article class="product reveal" style="--d:' + Math.min(i, 6) * 60 + 'ms" data-product="' + esc(p.id) + '">' +
        '<div class="product-img">' +
          '<img src="' + esc(p.imagem) + '" alt="' + esc(p.nome) + '" loading="lazy" width="600" height="450">' +
          '<span class="tag">' + esc(cat ? cat.nome : "") + "</span>" +
          (p.soQuinta ? '<span class="tag tag-gold">' + icon("i-calendar") + "Só às quintas</span>" : "") +
        "</div>" +
        '<div class="product-body">' +
          '<div class="product-top"><h3>' + esc(p.nome) + "</h3>" + priceHTML(p) + "</div>" +
          "<p>" + esc(p.descricao) + "</p>" +
          flavors +
          '<div class="product-buy">' +
            '<div class="qty" data-qty>' +
              '<button type="button" data-step="-1" aria-label="Diminuir quantidade de ' + esc(p.nome) + '">' + icon("i-minus") + "</button>" +
              '<input type="number" inputmode="numeric" min="1" max="9999" value="1" aria-label="Quantidade de ' + esc(p.nome) + '">' +
              '<button type="button" data-step="1" aria-label="Aumentar quantidade de ' + esc(p.nome) + '">' + icon("i-plus") + "</button>" +
            "</div>" +
            quick +
          "</div>" +
          '<button type="button" class="btn btn-primary btn-block" data-add>' + icon("i-plus") + "Adicionar à encomenda</button>" +
        "</div>" +
      "</article>"
    );
  }

  function renderProducts() {
    var list = C.produtos.filter(function (p) { return currentFilter === "todos" || p.categoria === currentFilter; });
    var grid = $("[data-products]");
    grid.innerHTML = list.length ? list.map(productCard).join("") : '<p class="empty">Nenhum produto nesta categoria por enquanto.</p>';
    observeReveal(grid);
    observeViews(grid);
  }

  function bindProducts() {
    var grid = $("[data-products]");
    grid.addEventListener("click", function (e) {
      var card = e.target.closest("[data-product]");
      if (!card) return;
      var input = $("[data-qty] input", card);

      var step = e.target.closest("[data-step]");
      if (step) { input.value = clampQty((+input.value || 0) + +step.getAttribute("data-step")); return; }

      var quick = e.target.closest("[data-quick]");
      if (quick) {
        input.value = quick.getAttribute("data-quick");
        $$("[data-quick]", card).forEach(function (b) { b.classList.toggle("is-on", b === quick); });
        return;
      }

      if (e.target.closest("[data-add]")) {
        var id = card.getAttribute("data-product");
        var f = $("input[type=radio]:checked", card);
        var qty = clampQty(input.value);
        addToCart(id, f ? f.value : "", qty);
        var btn = e.target.closest("[data-add]");
        btn.classList.add("is-added");
        btn.innerHTML = icon("i-check") + "Adicionado!";
        setTimeout(function () { btn.classList.remove("is-added"); btn.innerHTML = icon("i-plus") + "Adicionar à encomenda"; }, 1600);
        input.value = 1;
        $$("[data-quick]", card).forEach(function (b) { b.classList.remove("is-on"); });
      }
    });
    grid.addEventListener("change", function (e) {
      if (e.target.matches("[data-qty] input")) e.target.value = clampQty(e.target.value);
    });
  }

  /* =============================================================== CARRINHO */
  var cart = load(CART_KEY, []).filter(function (it) { return productById(it.id); });

  function load(k, fallback) { try { var v = JSON.parse(localStorage.getItem(k)); return v || fallback; } catch (e) { return fallback; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modo privado */ } }
  function keyOf(id, flavor) { return id + "::" + (flavor || ""); }
  function cartCount() { return cart.reduce(function (s, it) { return s + it.qty; }, 0); }

  function addToCart(id, flavor, qty) {
    var p = productById(id);
    var k = keyOf(id, flavor);
    var it = cart.filter(function (x) { return x.key === k; })[0];
    if (it) it.qty = clampQty(it.qty + qty);
    else cart.push({ key: k, id: id, flavor: flavor || "", qty: qty });
    persistCart();
    toast(qty + "× " + p.nome + (flavor ? " (" + flavor + ")" : "") + " na encomenda");
    var badge = $(".cart-toggle");
    badge.classList.remove("bump"); void badge.offsetWidth; badge.classList.add("bump");
    track("AddToCart", { content_ids: [id], content_name: p.nome, content_type: "product", quantity: qty, value: hasPrice(p) ? p.preco * qty : 0, currency: "BRL" });
  }

  function persistCart() { save(CART_KEY, cart); renderCart(); }

  function renderCart() {
    var count = cartCount();
    $$("[data-cart-count]").forEach(function (el) { el.textContent = count; });
    $(".cart-toggle").setAttribute("aria-label", "Abrir encomenda, " + count + (count === 1 ? " item" : " itens"));
    $(".cart-toggle").classList.toggle("has-items", count > 0);
    $(".cart-bar").hidden = count === 0;
    document.body.classList.toggle("has-cart", count > 0);

    var empty = cart.length === 0;
    $("[data-cart-empty]").hidden = !empty;
    $("[data-checkout]").hidden = empty;
    $("[data-cart-foot]").hidden = empty;
    $("[data-cart-totals]").hidden = empty;
    $("[data-cart-summary]").textContent = empty ? "Nenhum item ainda" : cart.length + (cart.length === 1 ? " produto · " : " produtos · ") + count + (count === 1 ? " unidade" : " unidades");

    $("[data-cart-list]").innerHTML = cart.map(function (it) {
      var p = productById(it.id);
      return (
        '<li class="cart-item" data-key="' + esc(it.key) + '">' +
          '<img src="' + esc(p.imagem) + '" alt="" width="64" height="64" loading="lazy">' +
          '<div class="ci-info">' +
            "<strong>" + esc(p.nome) + "</strong>" +
            (it.flavor ? "<span>" + esc(it.flavor) + "</span>" : "") +
            '<span class="ci-price">' + (hasPrice(p) ? brl(p.preco * it.qty) : "Consulte o valor") + "</span>" +
          "</div>" +
          '<div class="ci-actions">' +
            '<div class="qty qty-sm">' +
              '<button type="button" data-ci-step="-1" aria-label="Diminuir ' + esc(p.nome) + '">' + icon("i-minus") + "</button>" +
              '<input type="number" inputmode="numeric" min="1" max="9999" value="' + it.qty + '" aria-label="Quantidade de ' + esc(p.nome) + '" data-ci-input>' +
              '<button type="button" data-ci-step="1" aria-label="Aumentar ' + esc(p.nome) + '">' + icon("i-plus") + "</button>" +
            "</div>" +
            '<button type="button" class="icon-btn icon-btn-sm" data-ci-remove aria-label="Remover ' + esc(p.nome) + '">' + icon("i-trash") + "</button>" +
          "</div>" +
        "</li>"
      );
    }).join("");

    var priced = cart.filter(function (it) { return hasPrice(productById(it.id)); });
    var subtotal = priced.reduce(function (s, it) { return s + productById(it.id).preco * it.qty; }, 0);
    $("[data-subtotal]").textContent = priced.length ? brl(subtotal) : "A confirmar";
    $("[data-subtotal-note]").textContent = priced.length === cart.length
      ? "Valor estimado. O total final é confirmado pelo WhatsApp."
      : "Itens com “Consulte o valor” serão informados pelo WhatsApp junto com o total.";

    updateDateHint();
  }

  function bindCart() {
    var list = $("[data-cart-list]");
    list.addEventListener("click", function (e) {
      var li = e.target.closest("[data-key]");
      if (!li) return;
      var it = cart.filter(function (x) { return x.key === li.getAttribute("data-key"); })[0];
      if (!it) return;
      var st = e.target.closest("[data-ci-step]");
      if (st) {
        var n = it.qty + +st.getAttribute("data-ci-step");
        if (n < 1) return removeItem(it, li);
        it.qty = clampQty(n); persistCart();
        var inp = $('[data-key="' + cssEsc(it.key) + '"] [data-ci-input]');
        if (inp) inp.focus();
        return;
      }
      if (e.target.closest("[data-ci-remove]")) removeItem(it, li);
    });
    list.addEventListener("change", function (e) {
      if (!e.target.matches("[data-ci-input]")) return;
      var li = e.target.closest("[data-key]");
      var it = cart.filter(function (x) { return x.key === li.getAttribute("data-key"); })[0];
      it.qty = clampQty(e.target.value); persistCart();
    });
  }
  function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"'); }

  function removeItem(it, li) {
    var p = productById(it.id);
    li.classList.add("is-leaving");
    setTimeout(function () {
      cart = cart.filter(function (x) { return x !== it; });
      persistCart();
      toast(p.nome + " removido");
      if (!cart.length) $("[data-close-cart].icon-btn").focus();
    }, reduceMotion ? 0 : 220);
  }

  /* ---------------------------------------------------- gaveta (drawer) */
  var drawer = $("#carrinho");
  var lastFocus = null;
  var checkoutTracked = false;

  function openCart() {
    lastFocus = document.activeElement;
    showSent(false);
    $(".drawer-backdrop").hidden = false;
    drawer.setAttribute("aria-hidden", "false");
    requestAnimationFrame(function () {
      document.body.classList.add("cart-open");
      drawer.focus();
    });
    if (cart.length) {
      track("InitiateCheckout", { content_ids: cart.map(function (x) { return x.id; }), num_items: cartCount(), currency: "BRL" });
      checkoutTracked = true;
    }
  }
  function closeCart() {
    document.body.classList.remove("cart-open");
    drawer.setAttribute("aria-hidden", "true");
    setTimeout(function () { $(".drawer-backdrop").hidden = true; }, reduceMotion ? 0 : 350);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function trapFocus(container, e) {
    var f = $$('a[href],button:not([disabled]),input:not([disabled]),textarea,select,[tabindex]:not([tabindex="-1"])', container)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function bindDrawer() {
    $$("[data-open-cart]").forEach(function (b) { b.addEventListener("click", openCart); });
    document.addEventListener("click", function (e) {
      var c = e.target.closest("[data-close-cart]");
      if (!c) return;
      closeCart();
    });
    document.addEventListener("keydown", function (e) {
      if (!document.body.classList.contains("cart-open")) return;
      if (e.key === "Escape") closeCart();
      if (e.key === "Tab") trapFocus(drawer, e);
    });
  }

  /* --------------------------------------------------------- checkout */
  var form = $("[data-checkout]");

  function setupCheckout() {
    var dateInput = $("#co-data");
    dateInput.min = isoLocal(today());

    // opções de recebimento
    var opts = [];
    if (C.encomendas.retirada && C.encomendas.retirada.ativo) opts.push({ id: "retirada", icon: "i-store", o: C.encomendas.retirada });
    if (C.encomendas.entrega && C.encomendas.entrega.ativo) opts.push({ id: "entrega", icon: "i-truck", o: C.encomendas.entrega });
    if (!opts.length) $("[data-delivery]").hidden = true;
    $("[data-delivery-options]").innerHTML = opts.map(function (x) {
      return '<label class="seg-opt"><input type="radio" name="receber" value="' + x.id + '"' + (opts.length === 1 ? " checked" : "") + ">" +
        '<span>' + icon(x.icon) + "<strong>" + esc(x.o.rotulo) + "</strong><small>" + esc(x.o.detalhe || "") + "</small></span></label>";
    }).join("");

    // restaura dados salvos
    var saved = load(FORM_KEY, {});
    if (saved.nome) form.nome.value = saved.nome;
    if (saved.data && saved.data >= dateInput.min) form.data.value = saved.data;
    if (saved.obs) form.obs.value = saved.obs;
    if (saved.endereco) form.endereco.value = saved.endereco;
    if (saved.receber) { var r = $('input[name=receber][value="' + saved.receber + '"]', form); if (r) r.checked = true; }
    toggleAddress();

    form.addEventListener("input", function (e) {
      persistForm();
      var f = e.target.closest(".field");
      if (f && f.classList.contains("has-error")) validateField(e.target);
    });
    form.addEventListener("change", function (e) {
      if (e.target.name === "receber") { toggleAddress(); clearError($("[data-delivery]")); }
      if (e.target.name === "data") { updateDateHint(); validateField(e.target); }
      persistForm();
    });
    form.addEventListener("focusin", function () {
      if (!checkoutTracked && cart.length) { track("InitiateCheckout", { num_items: cartCount() }); checkoutTracked = true; }
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); sendOrder(); });
    $("[data-send-order]").addEventListener("click", sendOrder);

    $("[data-clear-cart]").addEventListener("click", function () {
      cart = []; persistCart();
      form.obs.value = ""; persistForm();
      showSent(false);
      toast("Encomenda limpa. Obrigado!");
      closeCart();
    });
    $("[data-back-cart]").addEventListener("click", function () { showSent(false); });
  }

  function receberValue() { var r = $("input[name=receber]:checked", form); return r ? r.value : ""; }
  function toggleAddress() {
    var show = receberValue() === "entrega";
    $("[data-address]").hidden = !show;
    form.endereco.required = show;
  }
  function persistForm() {
    save(FORM_KEY, { nome: form.nome.value, data: form.data.value, obs: form.obs.value, endereco: form.endereco.value, receber: receberValue() });
  }

  function updateDateHint() {
    var hint = $("[data-date-hint]");
    if (!hint) return;
    var d = parseIso(form.data.value);
    var hasBread = cart.some(function (it) { return productById(it.id).soQuinta; });
    var dia = C.paoDaQuinta.diaDaSemana == null ? 4 : C.paoDaQuinta.diaDaSemana;
    var parts = [];
    if (d) parts.push("Você escolheu " + DIAS[d.getDay()] + ", " + ddmm(d) + ".");
    if (hasBread && (!d || d.getDay() !== dia)) parts.push("Os pães são feitos só às quintas — a próxima é " + ddmm(nextBakeDay()) + ". Combinamos a retirada deles pelo WhatsApp.");
    if (C.encomendas.antecedencia) parts.push(C.encomendas.antecedencia + ".");
    hint.textContent = parts.join(" ");
    hint.classList.toggle("is-warn", hasBread && (!d || d.getDay() !== dia));
  }

  function setError(field, msg) {
    var f = field.closest ? field.closest(".field") : field;
    f.classList.add("has-error");
    var e = $(".field-error", f); if (e) e.textContent = msg;
    var inp = $("input,textarea", f); if (inp && inp.type !== "radio") inp.setAttribute("aria-invalid", "true");
  }
  function clearError(field) {
    var f = field.closest ? field.closest(".field") : field;
    if (!f) return;
    f.classList.remove("has-error");
    var e = $(".field-error", f); if (e) e.textContent = "";
    var inp = $("input,textarea", f); if (inp) inp.removeAttribute("aria-invalid");
  }
  function validateField(el) {
    var v = (el.value || "").trim();
    if (el.name === "nome") {
      if (v.length < 2) return setError(el, "Informe seu nome para identificarmos o pedido."), false;
    } else if (el.name === "data") {
      if (!v) return setError(el, "Escolha a data desejada."), false;
      if (v < isoLocal(today())) return setError(el, "Escolha uma data a partir de hoje."), false;
    } else if (el.name === "endereco" && el.required) {
      if (v.length < 4) return setError(el, "Informe o endereço ou bairro para entrega."), false;
    }
    clearError(el);
    return true;
  }
  function validateCheckout() {
    var ok = true, firstBad = null;
    [form.nome, form.data, form.endereco].forEach(function (el) {
      if (el.name === "endereco" && !el.required) { clearError(el); return; }
      if (!validateField(el)) { ok = false; firstBad = firstBad || el; }
    });
    var del = $("[data-delivery]");
    if (!del.hidden && !receberValue()) { setError(del, "Escolha retirada ou entrega."); ok = false; firstBad = firstBad || $("input[name=receber]", form); }
    if (firstBad) firstBad.focus();
    return ok;
  }

  function buildOrderMessage() {
    var lines = ["Olá! Vim pelo site e gostaria de fazer uma encomenda.", ""];
    lines.push("*Nome:* " + form.nome.value.trim(), "");
    lines.push("*Minha encomenda:*");
    cart.forEach(function (it) {
      var p = productById(it.id);
      lines.push("• " + it.qty + "x " + p.nome + (it.flavor ? " — " + it.flavor : "") + (hasPrice(p) ? " (" + brl(p.preco * it.qty) + ")" : ""));
    });
    var priced = cart.filter(function (it) { return hasPrice(productById(it.id)); });
    if (priced.length) {
      var sub = priced.reduce(function (s, it) { return s + productById(it.id).preco * it.qty; }, 0);
      lines.push("", "_Subtotal estimado (itens com preço no site): " + brl(sub) + "_");
    }
    var d = parseIso(form.data.value);
    lines.push("", "*Data desejada:* " + ddmm(d) + " (" + DIAS[d.getDay()] + ")");
    var r = receberValue();
    if (r === "retirada") lines.push("*Recebimento:* " + C.encomendas.retirada.rotulo);
    if (r === "entrega") lines.push("*Recebimento:* " + C.encomendas.entrega.rotulo + " — " + form.endereco.value.trim());
    var obs = form.obs.value.trim();
    if (obs) lines.push("", "*Observações:* " + obs);
    lines.push("", "Poderia me informar o valor final e confirmar meu pedido?");
    return lines.join("\n");
  }

  function sendOrder() {
    if (!cart.length) return;
    if (!validateCheckout()) { toast("Confira os campos destacados", true); return; }
    var url = openWhatsApp(buildOrderMessage(), "encomenda");
    $("[data-sent-link]").href = url;
    showSent(true);
  }
  function showSent(on) {
    $("[data-sent]").hidden = !on;
    drawer.classList.toggle("is-sent", on);
    if (on) $("[data-sent] h3").setAttribute("tabindex", "-1"), $("[data-sent] h3").focus();
  }

  /* ========================================================= PÃO DA QUINTA */
  function bindPao() {
    var f = $("[data-pao-form]");
    var qtyInput = $("[data-pao-qty] input");
    var p = productById(C.paoDaQuinta.produtoId);

    $("[data-pao-qty]").addEventListener("click", function (e) {
      var s = e.target.closest("[data-step]");
      if (s) qtyInput.value = Math.min(99, clampQty((+qtyInput.value || 0) + +s.getAttribute("data-step")));
    });
    qtyInput.addEventListener("change", function () { qtyInput.value = Math.min(99, clampQty(qtyInput.value)); });
    f.nome.addEventListener("input", function () { if (f.nome.closest(".field").classList.contains("has-error")) validateField(f.nome); });

    var savedName = load(FORM_KEY, {}).nome;
    if (savedName) f.nome.value = savedName;

    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateField(f.nome)) { f.nome.focus(); return; }
      var d = nextBakeDay();
      var q = clampQty(qtyInput.value);
      var nome = p ? p.nome.toLowerCase() : "pão caseiro";
      var msg = [
        "Olá! Vim pelo site e gostaria de reservar pão da quinta. 🍞", "",
        "*Nome:* " + f.nome.value.trim(),
        "*Reserva:* " + q + "x " + nome,
        "*Para:* quinta-feira, " + ddmm(d), "",
        "Poderia confirmar a disponibilidade e o valor?",
      ].join("\n");
      openWhatsApp(msg, "reserva_pao");
      track("AddToCart", { content_ids: [C.paoDaQuinta.produtoId], content_name: "Reserva Pão da Quinta", quantity: q, currency: "BRL" });
    });

    $("[data-pao-add]").addEventListener("click", function () {
      if (!p) return;
      addToCart(p.id, "", clampQty(qtyInput.value));
      if (!form.data.value) { form.data.value = isoLocal(nextBakeDay()); persistForm(); updateDateHint(); }
      if (f.nome.value && !form.nome.value) { form.nome.value = f.nome.value; persistForm(); }
      qtyInput.value = 1;
    });
  }

  /* ============================================== WhatsApp: geral e eventos */
  function bindWhatsAppButtons() {
    $$("[data-wa-general]").forEach(function (b) {
      if (b.tagName === "A") b.href = waUrl("Olá! Vim pelo site e gostaria de tirar uma dúvida.");
      b.addEventListener("click", function (e) {
        e.preventDefault();
        openWhatsApp("Olá! Vim pelo site e gostaria de tirar uma dúvida.", "duvida");
      });
    });
    $("[data-quote]").addEventListener("click", function () {
      openWhatsApp([
        "Olá! Vim pelo site e gostaria de solicitar um orçamento para um evento. 🎉", "",
        "*Tipo de evento:* ",
        "*Data:* ",
        "*Número aproximado de convidados:* ",
        "*Produtos de interesse:* ", "",
        "Aguardo o retorno, obrigado(a)!",
      ].join("\n"), "orcamento_evento");
    });
  }

  /* ================================================================ GALERIA */
  var lbIndex = 0, lbLast = null;
  function renderGallery() {
    $("[data-gallery]").innerHTML = C.galeria.map(function (g, i) {
      return (
        '<button type="button" class="g-item reveal" style="--d:' + (i % 4) * 60 + 'ms" data-lb="' + i + '" aria-label="Ampliar foto: ' + esc(g.legenda) + '">' +
          '<img src="' + esc(g.imagem) + '" alt="' + esc(g.legenda) + '" loading="lazy">' +
          '<span class="g-cap"><small>' + esc(g.tag || "") + "</small>" + esc(g.legenda) + "</span>" +
          '<span class="g-zoom">' + icon("i-zoom") + "</span>" +
        "</button>"
      );
    }).join("");

    var lb = $("[data-lightbox]");
    $("[data-gallery]").addEventListener("click", function (e) {
      var b = e.target.closest("[data-lb]");
      if (b) { lbLast = b; openLb(+b.getAttribute("data-lb")); }
    });
    $("[data-lb-close]").addEventListener("click", closeLb);
    $("[data-lb-prev]").addEventListener("click", function () { openLb(lbIndex - 1); });
    $("[data-lb-next]").addEventListener("click", function () { openLb(lbIndex + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") openLb(lbIndex - 1);
      if (e.key === "ArrowRight") openLb(lbIndex + 1);
      if (e.key === "Tab") trapFocus(lb, e);
    });
    // swipe no celular
    var x0 = null;
    lb.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) openLb(lbIndex + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }
  function openLb(i) {
    var n = C.galeria.length;
    lbIndex = (i + n) % n;
    var g = C.galeria[lbIndex];
    var lb = $("[data-lightbox]");
    var img = $("[data-lb-img]");
    img.classList.remove("is-in");
    img.src = g.imagem; img.alt = g.legenda;
    $("[data-lb-cap]").textContent = g.legenda + "  ·  " + (lbIndex + 1) + "/" + n;
    if (lb.hidden) { lb.hidden = false; document.body.classList.add("lb-open"); $("[data-lb-close]").focus(); }
    img.onload = function () { img.classList.add("is-in"); };
    if (img.complete) img.classList.add("is-in");
  }
  function closeLb() {
    $("[data-lightbox]").hidden = true;
    document.body.classList.remove("lb-open");
    if (lbLast) lbLast.focus();
  }

  /* ============================================================== INSTAGRAM */
  function renderInsta() {
    var ig = (C.contato.instagram || "").replace(/^@/, "");
    var href = "https://www.instagram.com/" + (ig ? encodeURIComponent(ig) + "/" : "");
    $("[data-insta]").innerHTML = C.instagramFotos.slice(0, 6).map(function (src, i) {
      return '<a href="' + href + '" target="_blank" rel="noopener" class="ig-tile" style="--d:' + i * 50 + 'ms" aria-label="Ver no Instagram">' +
        '<img src="' + esc(src) + '" alt="" loading="lazy">' + icon("i-instagram") + "</a>";
    }).join("");
  }

  /* ============================================================ DEPOIMENTOS */
  function renderTestimonials() {
    var list = (C.depoimentos || []).filter(function (d) { return d && d.nome && d.texto; });
    if (!list.length) return; // permanece oculta
    $("#depoimentos").hidden = false;
    $("[data-testimonials]").innerHTML = list.map(function (d) {
      return '<figure class="testimonial reveal"><blockquote>“' + esc(d.texto) + '”</blockquote><figcaption><strong>' + esc(d.nome) + "</strong>" + (d.ocasiao ? "<span>" + esc(d.ocasiao) + "</span>" : "") + "</figcaption></figure>";
    }).join("");
  }

  /* ==================================================================== FAQ */
  function renderFAQ() {
    var consult = "Essa informação é combinada diretamente com a gente — chame no WhatsApp que respondemos rapidinho.";
    var pag = C.encomendas.formasPagamento || [];
    var faqs = [
      ["Como faço uma encomenda?", "É bem simples: escolha os produtos no nosso cardápio, selecione sabores e quantidades e toque em “Enviar encomenda pelo WhatsApp”. A mensagem chega organizada para nós e confirmamos valores, disponibilidade e pagamento por lá."],
      ["Com quanto tempo de antecedência devo encomendar?", C.encomendas.antecedencia ? C.encomendas.antecedencia + ". Para festas e grandes quantidades, quanto antes melhor!" : "Depende do tamanho do pedido e da nossa agenda. " + consult],
      ["Vocês trabalham com festas e eventos?", "Sim! Preparamos encomendas para aniversários, confraternizações, reuniões familiares, eventos empresariais e cafés da tarde. Use o botão “Solicitar orçamento personalizado” e conte os detalhes do seu evento."],
      ["Quais são as formas de pagamento?", pag.length ? "Aceitamos: " + pag.join(", ") + ". O pagamento é combinado pelo WhatsApp — não há cobrança pelo site." : "O pagamento é combinado pelo WhatsApp no momento da confirmação do pedido — não há cobrança pelo site. " + consult],
      ["Como funcionam as reservas dos pães?", "Os pães caseiros são feitos somente às quintas-feiras. Na seção “Pão da Quinta”, escolha a quantidade e toque em “Reservar meu pão”: sua reserva vai direto para o nosso WhatsApp e confirmamos a disponibilidade." + (C.paoDaQuinta.prazoReserva ? " " + C.paoDaQuinta.prazoReserva + "." : "")],
      ["Vocês realizam entregas?", C.encomendas.entrega && C.encomendas.entrega.ativo ? "Sim, consulte a disponibilidade para o seu endereço. " + (C.encomendas.entrega.detalhe ? C.encomendas.entrega.detalhe + "." : "") + (C.encomendas.retirada && C.encomendas.retirada.ativo ? " Também é possível retirar a encomenda." : "") : consult],
      ["É possível personalizar minha encomenda?", "Sim! Use o campo de observações na encomenda para contar o que você precisa — sabores, quantidades, restrições ou detalhes especiais — e conversamos pelo WhatsApp."],
    ];
    $("[data-faq]").innerHTML = faqs.map(function (f, i) {
      return (
        '<div class="acc-item">' +
          '<h3><button type="button" class="acc-btn" aria-expanded="false" aria-controls="faq-' + i + '" id="faq-b-' + i + '">' +
            "<span>" + esc(f[0]) + "</span>" + icon("i-plus", "acc-ico") +
          "</button></h3>" +
          '<div class="acc-panel" id="faq-' + i + '" role="region" aria-labelledby="faq-b-' + i + '"><div><p>' + esc(f[1]) + "</p></div></div>" +
        "</div>"
      );
    }).join("");
    $("[data-faq]").addEventListener("click", function (e) {
      var b = e.target.closest(".acc-btn");
      if (!b) return;
      var open = b.getAttribute("aria-expanded") === "true";
      $$(".acc-btn", $("[data-faq]")).forEach(function (x) { x.setAttribute("aria-expanded", "false"); x.closest(".acc-item").classList.remove("is-open"); });
      if (!open) { b.setAttribute("aria-expanded", "true"); b.closest(".acc-item").classList.add("is-open"); }
    });
  }

  /* ========================================================== FOTO FAMÍLIA */
  function renderFamilyPhoto() {
    if (!C.sobre.fotoFamilia) return;
    $("[data-family-photo]").innerHTML = '<img src="' + esc(C.sobre.fotoFamilia) + '" alt="' + esc(C.sobre.legendaFoto || "Nossa família") + '" loading="lazy">';
  }

  /* ========================================================== CABEÇALHO */
  function bindHeader() {
    var header = $(".site-header");
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 10); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    var toggle = $(".menu-toggle");
    var nav = $("#menu-principal");
    var setMenu = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      document.body.classList.toggle("menu-open", open);
    };
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setMenu(false); toggle.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth > 980) setMenu(false); });

    // link ativo conforme a seção visível
    var links = $$(".main-nav a[href^='#']:not(.nav-cta)");
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.id === "categorias" ? "cardapio" : en.target.id === "contato" ? "contato" : en.target.id;
          if (!map[id]) return;
          links.forEach(function (a) { a.classList.toggle("is-active", a === map[id]); a.removeAttribute("aria-current"); });
          map[id].setAttribute("aria-current", "true");
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      ["inicio", "categorias", "cardapio", "pao-da-quinta", "sobre", "eventos", "contato"].forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
    }
  }

  /* ========================================================== ANIMAÇÕES */
  var revealIO = "IntersectionObserver" in window && !reduceMotion
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); revealIO.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
    : null;
  function observeReveal(root) {
    $$(".reveal:not(.is-in)", root).forEach(function (el) {
      if (revealIO) revealIO.observe(el); else el.classList.add("is-in");
    });
  }

  var viewed = {};
  var viewIO = "IntersectionObserver" in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.getAttribute("data-product");
          viewIO.unobserve(en.target);
          if (viewed[id]) return;
          viewed[id] = true;
          var p = productById(id);
          track("ViewContent", { content_ids: [id], content_name: p.nome, content_type: "product", content_category: p.categoria, currency: "BRL", value: hasPrice(p) ? p.preco : 0 });
        });
      }, { threshold: 0.6 })
    : null;
  function observeViews(root) { if (viewIO) $$("[data-product]", root).forEach(function (el) { viewIO.observe(el); }); }

  /* ================================================================ INÍCIO */
  document.documentElement.classList.add("js");
  applyConfig();
  renderCategories();
  renderFilters();
  renderProducts();
  bindProducts();
  setupCheckout();
  bindCart();
  bindDrawer();
  renderCart();
  bindPao();
  bindWhatsAppButtons();
  renderGallery();
  renderInsta();
  renderTestimonials();
  renderFAQ();
  renderFamilyPhoto();
  bindHeader();
  observeReveal(document);

  // expõe utilidades para testes/depuração
  window.__site = { buildOrderMessage: buildOrderMessage, nextBakeDay: nextBakeDay, cart: function () { return cart; } };
})();
