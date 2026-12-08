/* =============================================================================
   APLICAÇÃO — opções, Pão da Sexta, links do WhatsApp, galeria e FAQ.
   Todo o conteúdo vem de js/config.js.
   ============================================================================= */
(function () {
  "use strict";

  var C = window.SITE_CONFIG;
  var track = window.track || function () {};

  /* ------------------------------------------------------------- utilidades */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var get = function (path) { return path.split(".").reduce(function (o, k) { return o ? o[k] : undefined; }, C); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var icon = function (id, cls) { return '<svg class="ico ' + (cls || "") + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  var clampQty = function (n) { n = parseInt(n, 10); return isNaN(n) || n < 1 ? 1 : n > 99 ? 99 : n; };

  var pad = function (n) { return (n < 10 ? "0" : "") + n; };
  var ddmm = function (d) { return pad(d.getDate()) + "/" + pad(d.getMonth() + 1); };
  var longDate = function (d) { var s = d.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }); return s.charAt(0).toUpperCase() + s.slice(1); };
  var today = function () { var d = new Date(); d.setHours(0, 0, 0, 0); return d; };

  /** Próxima sexta-feira (sempre posterior a hoje, já que a reserva é antecipada). */
  function nextBakeDay() {
    var dia = C.paoDaSexta.diaDaSemana == null ? 5 : C.paoDaSexta.diaDaSemana;
    var d = today();
    var diff = (dia - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + (diff === 0 ? 7 : diff));
    return d;
  }

  function trapFocus(container, e) {
    var f = $$('a[href],button:not([disabled]),input:not([disabled]),textarea,select,[tabindex]:not([tabindex="-1"])', container)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* --------------------------------------------------------------- WhatsApp
     Todos os botões de WhatsApp são links comuns (<a target="_blank">):
     funcionam em qualquer navegador, sem depender de pop-up. */
  function waNumber() { return String(C.contato.whatsapp || "").replace(/\D/g, ""); }
  function waUrl(text) { return "https://wa.me/" + waNumber() + "?text=" + encodeURIComponent(text); }
  function formatPhone(n) {
    var m = n.match(/^55(\d{2})(\d{4,5})(\d{4})$/);
    return m ? "(" + m[1] + ") " + m[2] + "-" + m[3] : n;
  }

  var MSG = {
    encomenda: "Olá! Vim pelo site e gostaria de fazer uma encomenda. 😊",
    categoria: function (nome) { return "Olá! Vim pelo site e gostaria de fazer uma encomenda de *" + nome + "*. 😊"; },
    duvida: "Olá! Vim pelo site e gostaria de tirar uma dúvida.",
    orcamento: [
      "Olá! Vim pelo site e gostaria de solicitar um orçamento para um evento. 🎉", "",
      "*Tipo de evento:* ",
      "*Data:* ",
      "*Número aproximado de convidados:* ",
      "*Produtos de interesse:* ", "",
      "Aguardo o retorno, obrigado(a)!",
    ].join("\n"),
  };

  /** Liga um link ao WhatsApp com a mensagem e registra o evento "Contact". */
  function bindWa(a, text, origem) {
    a.href = waUrl(text);
    a.target = "_blank";
    a.rel = "noopener";
    a.addEventListener("click", function () { track("Contact", { content_category: origem }); });
  }

  /* ======================================================= CONFIG NO HTML */
  function applyConfig() {
    $$("[data-cfg]").forEach(function (el) {
      var v = get(el.getAttribute("data-cfg"));
      if (v) el.textContent = v;
    });
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

    var ig = (C.contato.instagram || "").replace(/^@/, "");
    $$("[data-ig-link]").forEach(function (a) { a.href = "https://www.instagram.com/" + (ig ? encodeURIComponent(ig) + "/" : ""); });
    $$("[data-ig-handle]").forEach(function (el) { el.textContent = ig ? "@" + ig : "@seuperfil"; });

    var n = waNumber();
    $$("[data-wa-label]").forEach(function (el) { el.textContent = n ? formatPhone(n) : "Fale conosco pelo WhatsApp"; });

    var next = nextBakeDay();
    $$("[data-next-friday]").forEach(function (el) { el.textContent = longDate(next); });
    $$("[data-next-friday-short]").forEach(function (el) { el.textContent = "Sexta, " + ddmm(next); });
    var dias = Math.round((next - today()) / 864e5);
    var plural = new Intl.PluralRules("pt-BR").select(dias) === "one";
    $$("[data-countdown]").forEach(function (el) {
      el.textContent = dias === 1 ? "É amanhã!" : "Faltam " + dias + (plural ? " dia" : " dias");
    });
    if (C.paoDaSexta.prazoReserva) $("[data-pao-prazo]").textContent = C.paoDaSexta.prazoReserva;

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

  /* ========================================================= NOSSAS OPÇÕES
     Carrossel: abas por categoria, foto recortada (sem fundo) sobre a moldura
     vermelha inclinada, setas e arraste no celular. */
  var prodIndex = 0, prodSeen = {}, prodVisible = false;
  function renderOptions() {
    var cats = C.categorias;
    var root = $("[data-options]");
    var tabs = cats.map(function (c, i) {
      return '<button type="button" class="prod-tab" role="tab" id="pt-' + i + '" aria-controls="pp-' + i + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + esc(c.nome) + "</button>";
    }).join("");
    var imgs = cats.map(function (c, i) {
      return '<img class="prod-img cut' + (i === 0 ? " is-active" : "") + '" src="' + esc(c.recorte || c.imagem) + '" alt="' + esc(c.nome) + '"' + (i ? ' loading="lazy"' : "") + ' draggable="false">';
    }).join("");
    var infos = cats.map(function (c, i) {
      var itens = (c.itens || []).map(function (it) { return "<li>" + icon("i-wheat") + esc(it) + "</li>"; }).join("");
      var btn = c.link
        ? '<a class="btn btn-red btn-lg" href="' + esc(c.link) + '">' + icon("i-calendar") + esc(c.botao || "Reservar") + "</a>"
        : '<a class="btn btn-red btn-lg" href="#" data-order-cat="' + esc(c.nome) + '">' + icon("i-whatsapp") + esc(c.botao || "Faça sua encomenda") + "</a>";
      return (
        '<div class="prod-info' + (i === 0 ? " is-active" : "") + '" role="tabpanel" id="pp-' + i + '" aria-labelledby="pt-' + i + '" data-cat="' + esc(c.id) + '">' +
          '<p class="prod-count">' + pad(i + 1) + " / " + pad(cats.length) + "</p>" +
          "<h3>" + esc(c.nome) + "</h3><p>" + esc(c.descricao) + "</p>" +
          '<ul class="prod-items" aria-label="Opções de ' + esc(c.nome) + '">' + itens + "</ul>" + btn +
        "</div>"
      );
    }).join("");
    root.innerHTML =
      '<div class="prod-tabs" role="tablist" aria-label="Categorias">' + tabs + "</div>" +
      '<div class="prod-body">' +
        '<div class="prod-stage" data-prod-stage><div class="prod-frame" aria-hidden="true"></div>' + imgs +
          '<button type="button" class="prod-nav prod-prev" data-prod-step="-1" aria-label="Opção anterior">' + icon("i-left") + "</button>" +
          '<button type="button" class="prod-nav prod-next" data-prod-step="1" aria-label="Próxima opção">' + icon("i-right") + "</button>" +
        "</div>" +
        '<div><div class="prod-infos">' + infos + "</div>" +
          '<ul class="prod-badges">' +
            '<li><span class="badge-ico">' + icon("i-hand") + "</span>Feito à mão</li>" +
            '<li><span class="badge-ico">' + icon("i-heart") + "</span>Receita de família</li>" +
            '<li><span class="badge-ico">' + icon("i-calendar") + "</span>Sob encomenda</li>" +
          "</ul></div>" +
      "</div>";

    $$("[data-order-cat]", root).forEach(function (a) {
      var nome = a.getAttribute("data-order-cat");
      bindWa(a, MSG.categoria(nome), "encomenda_" + nome);
    });
    setProd(0, false);

    root.addEventListener("click", function (e) {
      var t = e.target.closest(".prod-tab");
      if (t) { setProd(+t.id.slice(3), false); return; }
      var s = e.target.closest("[data-prod-step]");
      if (s) setProd(prodIndex + +s.getAttribute("data-prod-step"), false);
    });
    $(".prod-tabs", root).addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      setProd(prodIndex + d, true);
    });
    // arraste horizontal na foto (o rolar vertical continua livre: touch-action: pan-y)
    var stage = $("[data-prod-stage]", root), x0 = null, y0 = null;
    stage.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) setProd(prodIndex + (dx < 0 ? 1 : -1), false);
      x0 = null;
    });
  }
  function setProd(i, focusTab) {
    var n = C.categorias.length;
    prodIndex = (i + n) % n;
    $$(".prod-tab").forEach(function (t, k) {
      var on = k === prodIndex;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focusTab) t.focus();
      if (on && t.parentElement.scrollWidth > t.parentElement.clientWidth) {
        t.parentElement.scrollTo({ left: t.offsetLeft - 24, behavior: reduceMotion ? "auto" : "smooth" });
      }
    });
    $$(".prod-img").forEach(function (img, k) {
      img.classList.toggle("is-active", k === prodIndex);
      img.style.setProperty("--o", k < prodIndex ? -1 : 1);
    });
    $$(".prod-info").forEach(function (p, k) {
      var on = k === prodIndex;
      p.classList.toggle("is-active", on);
      if (on) p.removeAttribute("aria-hidden"); else p.setAttribute("aria-hidden", "true");
      $$("a", p).forEach(function (a) { a.tabIndex = on ? 0 : -1; });
    });
    viewProd();
  }
  // ViewContent: cada categoria exibida no carrossel enquanto ele está na tela (uma vez por visita)
  function viewProd() {
    if (!prodVisible) return;
    var c = C.categorias[prodIndex];
    if (prodSeen[c.id]) return;
    prodSeen[c.id] = true;
    track("ViewContent", { content_category: c.id, content_type: "product_group" });
  }

  /** Faixa decorativa com os itens reais da configuração (duplicada para o loop). */
  function renderMarquee() {
    var t = $("[data-marquee]");
    if (!t) return;
    var nomes = [];
    C.categorias.forEach(function (c) { (c.itens || []).forEach(function (it) { nomes.push(it.replace(/\s*\(.*\)$/, "")); }); });
    var group = '<div class="marquee-group">' + nomes.map(function (n) { return "<span>" + esc(n) + "</span>"; }).join("") + "</div>";
    t.innerHTML = group + group;
    var b = $("[data-marquee-b]");
    if (b) {
      var frases = ["Feito com carinho", "Receitas de família", "Sob encomenda", "Pão toda sexta", "Fritos e assados"];
      var gb = '<div class="marquee-group">' + frases.map(function (n) { return "<span>" + esc(n) + "</span>"; }).join("") + "</div>";
      b.innerHTML = gb + gb + gb + gb;
    }
  }

  /* ========================================================= PÃO DA SEXTA */
  function bindPao() {
    var f = $("[data-pao-form]");
    var link = $("[data-pao-link]");
    var qtyInput = $("[data-pao-qty] input");
    var nomeErr = $(".field-error", f.nome.closest(".field"));

    function message() {
      var q = clampQty(qtyInput.value);
      var nome = f.nome.value.trim();
      return [
        "Olá! Vim pelo site e gostaria de reservar pão da sexta. 🍞", "",
        nome ? "*Nome:* " + nome : "",
        "*Reserva:* " + q + "x " + (C.paoDaSexta.nome || "pão caseiro"),
        "*Para:* sexta-feira, " + ddmm(nextBakeDay()), "",
        "Poderia confirmar a disponibilidade e o valor?",
      ].filter(function (l, i, arr) { return l !== "" || arr[i - 1] !== ""; }).join("\n");
    }
    function update() { link.href = waUrl(message()); }
    function validName() {
      var ok = f.nome.value.trim().length >= 2;
      f.nome.closest(".field").classList.toggle("has-error", !ok);
      nomeErr.textContent = ok ? "" : "Informe seu nome para reservarmos o pão.";
      if (ok) f.nome.removeAttribute("aria-invalid"); else f.nome.setAttribute("aria-invalid", "true");
      return ok;
    }

    $("[data-pao-qty]").addEventListener("click", function (e) {
      var s = e.target.closest("[data-step]");
      if (s) { qtyInput.value = clampQty((+qtyInput.value || 0) + +s.getAttribute("data-step")); update(); }
    });
    qtyInput.addEventListener("change", function () { qtyInput.value = clampQty(qtyInput.value); update(); });
    f.nome.addEventListener("input", function () { if (f.nome.closest(".field").classList.contains("has-error")) validName(); update(); });
    f.addEventListener("submit", function (e) { e.preventDefault(); link.click(); });
    link.addEventListener("click", function (e) {
      if (!validName()) { e.preventDefault(); f.nome.focus(); return; }
      update();
      track("Contact", { content_category: "reserva_pao", quantity: clampQty(qtyInput.value) });
    });
    update();
  }

  /* =========================================================== LINKS GERAIS */
  function bindWhatsAppLinks() {
    $$("[data-order]").forEach(function (a) { bindWa(a, MSG.encomenda, "encomenda"); });
    $$("[data-wa-general]").forEach(function (a) { bindWa(a, MSG.duvida, "duvida"); });
    $$("[data-quote]").forEach(function (a) { bindWa(a, MSG.orcamento, "orcamento_evento"); });
  }

  /* ================================================================ GALERIA */
  var lbIndex = 0, lbLast = null;
  function renderGallery() {
    $("[data-gallery]").innerHTML = C.galeria.map(function (g, i) {
      return (
        '<button type="button" class="g-item' + (/\/png\//.test(g.imagem) ? " g-cut" : "") + '" data-lb="' + i + '" aria-label="Ampliar foto: ' + esc(g.legenda) + '">' +
          '<img src="' + esc(g.imagem) + '" alt="' + esc(g.legenda) + '" loading="lazy">' +
          '<span class="g-cap"><small>' + esc(g.tag || "") + "</small>" + esc(g.legenda) + "</span>" +
        "</button>"
      );
    }).join("");

    $("[data-gallery]").classList.add("reveal");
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
      return '<a href="' + href + '" target="_blank" rel="noopener" class="ig-tile" aria-label="Ver no Instagram">' +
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
      ["Como faço uma encomenda?", "É bem simples: veja nossas opções e toque em “Faça sua encomenda”. O WhatsApp abre com uma mensagem pronta e, por lá, combinamos produtos, quantidades, data, valores e pagamento."],
      ["Com quanto tempo de antecedência devo encomendar?", C.encomendas.antecedencia ? C.encomendas.antecedencia + ". Para festas e grandes quantidades, quanto antes melhor!" : "Depende do tamanho do pedido e da nossa agenda. " + consult],
      ["Vocês trabalham com festas e eventos?", "Sim! Preparamos encomendas para aniversários, confraternizações, reuniões familiares, eventos empresariais e cafés da tarde. Use o botão “Solicitar orçamento personalizado” e conte os detalhes do seu evento."],
      ["Quais são as formas de pagamento?", pag.length ? "Aceitamos: " + pag.join(", ") + ". O pagamento é combinado pelo WhatsApp — não há cobrança pelo site." : "O pagamento é combinado pelo WhatsApp no momento da confirmação do pedido. " + consult],
      ["Como funcionam as reservas dos pães?", "Os pães caseiros são feitos somente às sextas-feiras. Na seção “Pão da Sexta”, informe seu nome, escolha a quantidade e toque em “Reservar meu pão”: a reserva vai direto para o nosso WhatsApp e confirmamos a disponibilidade." + (C.paoDaSexta.prazoReserva ? " " + C.paoDaSexta.prazoReserva + "." : "")],
      ["Vocês realizam entregas?", C.encomendas.entrega && C.encomendas.entrega.ativo ? "Sim, consulte a disponibilidade para o seu endereço. " + (C.encomendas.entrega.detalhe ? C.encomendas.entrega.detalhe + "." : "") + (C.encomendas.retirada && C.encomendas.retirada.ativo ? " Também é possível retirar a encomenda." : "") : consult],
      ["É possível personalizar minha encomenda?", "Sim! Conte pelo WhatsApp o que você precisa — quantidades, restrições ou detalhes especiais — e combinamos juntos."],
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
  var DESKTOP_NAV = 1040;
  function bindHeader() {
    var header = $(".site-header");
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    var toggle = $(".menu-toggle");
    var setMenu = function (open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      document.body.classList.toggle("menu-open", open);
    };
    toggle.addEventListener("click", function () { setMenu(toggle.getAttribute("aria-expanded") !== "true"); });
    $("#menu-principal").addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("menu-open")) { setMenu(false); toggle.focus(); }
    });
    window.addEventListener("resize", function () { if (window.innerWidth >= DESKTOP_NAV) setMenu(false); });

    // link ativo conforme a seção visível
    var links = $$(".main-nav li a[href^='#']");
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) { a.removeAttribute("aria-current"); });
          if (map[en.target.id]) map[en.target.id].setAttribute("aria-current", "true");
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      ["inicio", "cardapio", "pao-da-sexta", "eventos", "como-funciona", "sobre", "galeria", "instagram", "faq", "contato"].forEach(function (id) {
        var el = document.getElementById(id); if (el) io.observe(el);
      });
    }
  }

  /* Ação fixa: aparece depois que os botões do topo saem da tela e
     some quando o CTA final ou o rodapé já mostram a mesma ação. */
  function bindStickyOrder() {
    var bar = $("[data-order-bar]"), fab = $("[data-wa-float]");
    if (!("IntersectionObserver" in window)) { bar.classList.add("is-visible"); fab.classList.add("is-visible"); return; }
    var heroGone = false, endInView = false;
    var sync = function () {
      var on = heroGone && !endInView;
      [bar, fab].forEach(function (el) { el.classList.toggle("is-visible", on); });
      bar.querySelector("a").tabIndex = on ? 0 : -1;
      fab.tabIndex = on ? 0 : -1;
    };
    new IntersectionObserver(function (en) { heroGone = !en[0].isIntersecting && en[0].boundingClientRect.top < 0; sync(); })
      .observe($("[data-hero-ctas]"));
    var ends = $$("[data-final-cta], #contato");
    var seen = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); });
      endInView = seen.size > 0; sync();
    });
    ends.forEach(function (el) { io.observe(el); });
  }

  /* ========================================================== ANIMAÇÕES */
  var revealIO = "IntersectionObserver" in window && !reduceMotion
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add("is-in");
          revealIO.unobserve(en.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
    : null;
  function observeReveal(root) {
    $$(".reveal:not(.is-in)", root).forEach(function (el) {
      if (revealIO) revealIO.observe(el); else el.classList.add("is-in");
    });
  }

  function observeViews() {
    var stage = $("[data-prod-stage]");
    if (!("IntersectionObserver" in window)) { prodVisible = true; viewProd(); return; }
    new IntersectionObserver(function (entries) {
      prodVisible = entries[0].isIntersecting;
      viewProd();
    }, { threshold: 0.6 }).observe(stage);
  }

  /* ================================================================ INÍCIO */
  document.documentElement.classList.add("js");
  applyConfig();
  renderOptions();
  renderMarquee();
  bindPao();
  bindWhatsAppLinks();
  renderGallery();
  renderInsta();
  renderTestimonials();
  renderFAQ();
  renderFamilyPhoto();
  bindHeader();
  bindStickyOrder();
  observeReveal(document);
  observeViews();
})();
