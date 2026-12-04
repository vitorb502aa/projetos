/* ==========================================================================
   ESSENZA — Interações e montagem do conteúdo a partir de config.js
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.ESSENZA_CONFIG || {};
  var clinic = cfg.clinic || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function get(path) {
    return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, cfg);
  }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function waLink(message) {
    var text = encodeURIComponent(message || clinic.whatsappMessage || "");
    return "https://wa.me/" + (clinic.whatsappNumber || "") + (text ? "?text=" + text : "");
  }

  /* ---------- 1. Cores da marca ---------- */
  if (cfg.colors) {
    Object.keys(cfg.colors).forEach(function (k) {
      document.documentElement.style.setProperty("--" + k, cfg.colors[k]);
    });
  }

  /* ---------- 2. Textos vindos da configuração ---------- */
  $$("[data-cfg]").forEach(function (el) {
    var v = get(el.getAttribute("data-cfg"));
    if (v != null && v !== "") el.textContent = v;
  });

  /* ---------- 3. Procedimentos ---------- */
  var grid = $("#procGrid");
  var procedures = cfg.procedures || [];
  if (grid) {
    grid.innerHTML = procedures.map(function (p, i) {
      var msg = "Olá! Vim pelo site da " + (clinic.name || "clínica") +
        " e gostaria de agendar uma avaliação para " + p.name.toLowerCase() + ".";
      var media = p.image ?
          '<div class="proc-card__media">' +
            '<img src="' + esc(p.image) + '" alt="' + esc(p.alt || p.name) + '" width="800" height="1000" loading="lazy" decoding="async">' +
            (p.category ? '<span class="proc-card__cat">' + esc(p.category) + "</span>" : "") +
            '<span class="proc-card__index">' + String(i + 1).padStart(2, "0") + "</span>" +
          "</div>" :
          '<div class="proc-card__top"><span class="proc-card__num">' + String(i + 1).padStart(2, "0") + "</span>" +
            (p.category ? '<span class="proc-card__tag">' + esc(p.category) + "</span>" : "") + "</div>";
      return (
        '<article class="proc-card' + (p.image ? "" : " proc-card--text") + ' reveal" data-delay="' + (i % 3) + '" data-cat="' + esc(p.category || "") + '">' +
          media +
          '<div class="proc-card__body">' +
            '<h3 class="proc-card__title">' + esc(p.name) + "</h3>" +
            '<p class="proc-card__text">' + esc(p.description) + "</p>" +
            '<a class="proc-card__link" href="#" data-whatsapp data-message="' + esc(p.message || msg) + '" aria-label="Agendar avaliação para ' + esc(p.name) + '">' +
              "Agendar" +
              '<span class="arrow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' +
            "</a>" +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  /* Filtros por categoria */
  var filters = $("#filters");
  if (filters && procedures.length) {
    var cats = ["Todos"].concat(procedures.reduce(function (acc, p) {
      if (p.category && acc.indexOf(p.category) === -1) acc.push(p.category);
      return acc;
    }, []));
    if (cats.length > 2) {
      filters.innerHTML = cats.map(function (c, i) {
        return '<button class="filter" type="button" role="tab" aria-selected="' + (i === 0) + '" data-filter="' + esc(c) + '">' + esc(c) + "</button>";
      }).join("");
      filters.addEventListener("click", function (e) {
        var btn = e.target.closest(".filter");
        if (!btn) return;
        var f = btn.getAttribute("data-filter");
        $$(".filter", filters).forEach(function (b) { b.setAttribute("aria-selected", b === btn); });
        $$(".proc-card", grid).forEach(function (card) {
          var show = f === "Todos" || card.getAttribute("data-cat") === f;
          card.classList.toggle("is-hidden", !show);
          if (show) card.classList.add("is-visible");
        });
      });
    } else {
      filters.remove();
    }
  }

  /* ---------- 4. FAQ (acordeão) ---------- */
  var faqList = $("#faqList");
  if (faqList && cfg.faq) {
    faqList.innerHTML = cfg.faq.map(function (item, i) {
      var id = "faq-" + i;
      return (
        '<div class="acc-item reveal" data-delay="' + Math.min(i, 3) + '">' +
          '<h3><button class="acc-item__btn" type="button" aria-expanded="false" aria-controls="' + id + '" id="' + id + '-btn">' +
            "<span>" + esc(item.q) + "</span>" +
            '<span class="acc-item__icon" aria-hidden="true"></span>' +
          "</button></h3>" +
          '<div class="acc-item__panel" id="' + id + '" role="region" aria-labelledby="' + id + '-btn">' +
            '<div class="acc-item__inner"><p>' + esc(item.a) + "</p></div>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    faqList.addEventListener("click", function (e) {
      var btn = e.target.closest(".acc-item__btn");
      if (!btn) return;
      var item = btn.closest(".acc-item");
      var open = !item.classList.contains("is-open");
      $$(".acc-item", faqList).forEach(function (it) {
        it.classList.remove("is-open");
        $(".acc-item__btn", it).setAttribute("aria-expanded", "false");
      });
      if (open) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
    // Primeira pergunta aberta por padrão
    var first = $(".acc-item__btn", faqList);
    if (first) first.click();
  }

  /* Depoimentos reais (config.testimonials) */
  var testGrid = $("#testGrid");
  if (testGrid && cfg.testimonials) {
    var stars = '<span class="stars" aria-label="5 de 5 estrelas">★★★★★</span>';
    testGrid.innerHTML = cfg.testimonials.map(function (t, i) {
      var initials = t.name.split(" ").filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("");
      return (
        '<article class="test-card reveal" data-delay="' + (i % 3) + '">' +
          stars +
          '<p class="test-card__text">“' + esc(t.text) + '”</p>' +
          '<footer class="test-card__author">' +
            '<span class="test-card__avatar test-card__avatar--initials" aria-hidden="true">' + esc(initials) + "</span>" +
            "<span><strong>" + esc(t.name) + "</strong><small>" + esc(t.source || "Avaliação no Google") + "</small></span>" +
          "</footer>" +
        "</article>"
      );
    }).join("");
  }

  /* Esconde itens cujo dado está vazio na configuração */
  $$("[data-if]").forEach(function (el) { if (!get(el.getAttribute("data-if"))) el.parentNode.removeChild(el); });

  /* ---------- 5. Links de WhatsApp, Instagram, e-mail, endereço ---------- */
  $$("[data-whatsapp]").forEach(function (a) {
    a.href = waLink(a.getAttribute("data-message"));
    a.target = "_blank";
    a.rel = "noopener";
  });
  var ig = $("#instagramLink");
  if (ig && clinic.instagramUrl) ig.href = clinic.instagramUrl;
  var mail = $("#emailLink");
  if (mail && clinic.email) mail.href = "mailto:" + clinic.email;

  var addr = clinic.address || {};
  var addrEl = $("#footerAddress");
  if (addrEl) {
    addrEl.innerHTML = esc(addr.street || "") + "<br>" +
      esc([addr.district, addr.city].filter(Boolean).join(", ")) + (addr.state ? " — " + esc(addr.state) : "") +
      (addr.zip ? "<br>CEP " + esc(addr.zip) : "");
    addrEl.href = addr.mapsUrl || "#";
  }

  var hoursEl = $("#footerHours");
  if (hoursEl && clinic.hours) {
    hoursEl.innerHTML = clinic.hours.map(function (h) {
      return "<li>" + esc(h.days) + "<span>" + esc(h.time) + "</span></li>";
    }).join("");
  }

  var year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- 6. Modo demonstração ---------- */
  var demoBar = $("#demoBar");
  if (cfg.demo) {
    var dismissed = false;
    try { dismissed = sessionStorage.getItem("essenza-demo-closed") === "1"; } catch (e) {}
    if (demoBar && !dismissed) demoBar.hidden = false;
    if (cfg.demoText && $("#demoText")) $("#demoText").innerHTML = cfg.demoText;
    if (demoBar) {
      $(".demo-bar__close", demoBar).addEventListener("click", function () {
        demoBar.hidden = true;
        try { sessionStorage.setItem("essenza-demo-closed", "1"); } catch (e) {}
      });
    }
  } else {
    if (demoBar) demoBar.remove();
    $$("[data-demo-only]").forEach(function (el) { el.remove(); });
  }

  /* ---------- 7. SEO: dados estruturados (JSON-LD) ---------- */
  var ld = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: clinic.fullName,
    description: "Clínica de estética avançada com tratamentos personalizados.",
    url: clinic.siteUrl,
    telephone: "+" + (clinic.whatsappNumber || ""),
    email: clinic.email,
    image: (clinic.siteUrl || "") + "/assets/img/og.jpg",
    address: {
      "@type": "PostalAddress",
      streetAddress: addr.street,
      addressLocality: addr.city,
      addressRegion: addr.state,
      postalCode: addr.zip,
      addressCountry: "BR",
    },
    sameAs: clinic.instagramUrl ? [clinic.instagramUrl] : [],
    makesOffer: procedures.map(function (p) {
      return { "@type": "Offer", itemOffered: { "@type": "Service", name: p.name, description: p.description } };
    }),
  };
  var s = document.createElement("script");
  s.type = "application/ld+json";
  s.textContent = JSON.stringify(ld);
  document.head.appendChild(s);

  /* ---------- 8. Cabeçalho ao rolar + botão flutuante ---------- */
  var header = $("#header");
  var waFloat = $(".wa-float");
  var hero = $("#inicio");
  var tipShown = false;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 30);
    var past = y > (hero ? hero.offsetHeight * 0.55 : 400);
    waFloat.classList.toggle("is-visible", past);
    if (past && !tipShown && window.innerWidth > 640) {
      tipShown = true;
      waFloat.classList.add("show-tip");
      setTimeout(function () { waFloat.classList.remove("show-tip"); }, 3800);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 9. Menu mobile ---------- */
  var burger = $("#burger");
  var nav = $("#nav");
  function setMenu(open) {
    nav.classList.toggle("is-open", open);
    header.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    document.body.classList.toggle("no-scroll", open);
  }
  burger.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("is-open")) setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > 960 && nav.classList.contains("is-open")) setMenu(false); });

  /* ---------- 10. Navegação suave com compensação do cabeçalho ---------- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id.length < 2) return;
    var target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    var top = id === "#inicio" ? 0 : target.getBoundingClientRect().top + window.scrollY - (header.offsetHeight - 1);
    window.scrollTo({ top: top, behavior: reduceMotion ? "auto" : "smooth" });
    history.replaceState(null, "", id);
  });

  /* Link ativo no menu */
  var sections = ["inicio", "procedimentos", "sobre", "contato"].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var navLinks = $$(".nav__link");
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (l) { l.classList.toggle("is-active", l.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 11. Animações de entrada ---------- */
  var revealEls = $$(".reveal, .reveal-img, .steps");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-visible");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* Leve parallax na chamada final */
  var ctaImg = $(".final-cta__bg img");
  var cta = $(".final-cta");
  if (ctaImg && !reduceMotion) {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var r = cta.getBoundingClientRect();
        if (r.bottom > 0 && r.top < window.innerHeight) {
          var p = (r.top + r.height) / (window.innerHeight + r.height); // 1 → 0
          ctaImg.style.transform = "translate3d(0," + (-p * 16) + "%,0)";
        }
        ticking = false;
      });
    }, { passive: true });
  }

  /* ---------- 12. Galeria / lightbox ---------- */
  var allItems = $$(".gallery__item");
  var items = allItems;
  var lb = $("#lightbox");
  var lbImg = $("#lightboxImg");
  var lbCap = $("#lightboxCaption");
  var current = 0;
  var lastFocus = null;

  function show(i) {
    current = (i + items.length) % items.length;
    var img = $("img", items[current]);
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = $(".gallery__label", items[current]).textContent;
  }
  function openLb(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    requestAnimationFrame(function () { lb.classList.add("is-open"); });
    document.body.classList.add("no-scroll");
    $(".lightbox__close", lb).focus();
  }
  function closeLb() {
    lb.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    setTimeout(function () { lb.hidden = true; }, 300);
    if (lastFocus) lastFocus.focus();
  }
  if (lb && allItems.length) {
    allItems.forEach(function (it) {
      it.addEventListener("click", function () {
        var group = it.closest("[data-gallery]");
        items = group ? $$(".gallery__item", group) : allItems;
        openLb(items.indexOf(it));
      });
    });
    $(".lightbox__close", lb).addEventListener("click", closeLb);
    $(".lightbox__nav--prev", lb).addEventListener("click", function () { show(current - 1); });
    $(".lightbox__nav--next", lb).addEventListener("click", function () { show(current + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });
    // Gesto de deslizar no celular
    var startX = null;
    lb.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* ---------- 13. Vídeo do YouTube (carrega só ao clicar) ---------- */
  $$("[data-youtube]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-youtube");
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
      iframe.title = btn.getAttribute("aria-label") || "Vídeo";
      iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      iframe.allowFullscreen = true;
      iframe.className = "video__frame";
      btn.replaceWith(iframe);
    });
  });

  /* ---------- 14. Carrossel do espaço ---------- */
  var track = $("#carouselTrack");
  if (track) {
    var slides = $$(".carousel__slide", track);
    var count = $("#carouselCount");
    var bar = $("#carouselBar");
    var step = function () { return slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0); };
    var update = function () {
      var max = track.scrollWidth - track.clientWidth;
      var i = Math.min(slides.length - 1, Math.round(track.scrollLeft / step()));
      if (max > 0 && track.scrollLeft >= max - 4) i = slides.length - 1;
      count.textContent = (i + 1) + " / " + slides.length;
      bar.style.width = (max > 0 ? Math.max(track.clientWidth / track.scrollWidth, track.scrollLeft / max) : 1) * 100 + "%";
    };
    var go = function (dir) {
      var max = track.scrollWidth - track.clientWidth;
      var target = track.scrollLeft + dir * step();
      if (dir > 0 && track.scrollLeft >= max - 4) target = 0;
      if (dir < 0 && track.scrollLeft <= 4) target = max;
      track.scrollTo({ left: target, behavior: reduceMotion ? "auto" : "smooth" });
    };
    $("#carouselPrev").addEventListener("click", function () { go(-1); });
    $("#carouselNext").addEventListener("click", function () { go(1); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    track.addEventListener("scroll", function () { requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }
})();
