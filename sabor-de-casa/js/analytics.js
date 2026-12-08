/* =============================================================================
   RASTREAMENTO — Meta Pixel + Google Analytics 4
   -----------------------------------------------------------------------------
   Os scripts só são carregados quando os IDs estão preenchidos em config.js.
   Eventos usados:
     ViewContent       → visitante visualiza um produto no cardápio
     AddToCart         → produto adicionado à encomenda
     InitiateCheckout  → visitante abre a encomenda com itens / começa a preencher
     Contact           → visitante abre o WhatsApp (pedido, reserva, orçamento, dúvida)
   ⚠ Não disparamos "Purchase": abrir o WhatsApp NÃO é uma venda confirmada.
   ============================================================================= */
(function () {
  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.rastreamento) || {};
  var debug = /[?&]debug=1/.test(location.search);

  // ---- Meta Pixel
  if (cfg.metaPixelId) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", cfg.metaPixelId);
    window.fbq("track", "PageView");
  }

  // ---- Google Analytics 4
  if (cfg.googleAnalyticsId) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.googleAnalyticsId);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", cfg.googleAnalyticsId);
  }

  // Equivalentes recomendados no GA4
  var GA_NAMES = { ViewContent: "view_item", AddToCart: "add_to_cart", InitiateCheckout: "begin_checkout", Contact: "contact" };
  var ALLOWED = Object.keys(GA_NAMES);

  /**
   * track("AddToCart", { content_ids: ["mini-esfiha"], content_name: "Mini esfiha", quantity: 50, value: 0, currency: "BRL" })
   */
  window.track = function (eventName, params) {
    if (ALLOWED.indexOf(eventName) === -1) return; // bloqueia eventos não previstos (ex.: Purchase)
    params = params || {};
    try {
      if (window.fbq) window.fbq("track", eventName, params);
      if (window.gtag) window.gtag("event", GA_NAMES[eventName], params);
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: eventName, params: params });
    } catch (e) { /* nunca quebrar o site por causa do rastreio */ }
    if (debug) console.info("[track]", eventName, params);
  };
})();
