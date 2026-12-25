/* Penentu pop-up mana yang tampil: pemicu, syarat, dan frekuensi. Tanpa DOM, jadi bisa dites (tests/push/rules.test.ts).
   Dua jam: `clock` = milidetik halaman benar-benar terlihat (tab di latar belakang tidak dihitung), `now` = jam biasa. */
(function (root) {
  'use strict';
  var DAY = 86400e3, GAP = 20e3, ADDED_DELAY = 1500, ADDED_UNTIL = 15e3;

  /** Jenis halaman dari alamat toko (#/...). '' = halaman yang tidak pernah diberi pop-up (kuis, scan wajah). */
  function pageOf(hash) {
    var h = String(hash || '').replace(/^#/, '');
    try { h = decodeURIComponent(h); } catch { /* alamat rusak: pakai apa adanya */ }
    var p = h.split('?')[0].split('/').filter(Boolean);
    if (p[0] === 'p') return { page: 'product', slug: p[1] || '' };
    if (p[0] === 'keranjang') return { page: 'cart', slug: '' };
    if (p[0] === 'cari') return { page: 'search', slug: '' };
    if (p[0] === 'kuis' || p[0] === 'scan') return { page: '', slug: '' };
    if (p[0] === 'produk' || p[0] === 'kategori' || p[0] === 'rutinitas') return { page: 'catalog', slug: '' };
    return { page: 'home', slug: '' };
  }

  /** ctx: { device: 'phone'|'desktop', returning: bool, log: {id: {v, at, clicked}}, session: {shown: [], viewed: [], events: [], added: bool} } */
  function create(rules, ctx) {
    var s = { page: '', slug: '', routeAt: 0, activeAt: 0, scroll: 0, addedAt: -1, exit: false, emptySearch: false, cart: [], cartAt: 0, checkoutAt: 0, quietUntil: 0 };
    var ses = ctx.session;
    var list;
    function setRules(next) { list = next.slice().sort(function (a, b) { return b.priority - a.priority || a.id - b.id; }); }
    setRules(rules);

    function route(hash, clock) {
      var r = pageOf(hash);
      // Tab ulasan produk yang sama masih dihitung halaman produk yang sama.
      if (!(r.page === 'product' && r.page === s.page && r.slug === s.slug)) { s.routeAt = clock; s.scroll = 0; }
      s.page = r.page; s.slug = r.slug; s.emptySearch = false; s.exit = false;
    }
    /** Event pelacakan toko (sama dengan yang dikirim ke dashboard dan Pixel). */
    function event(name, p, clock, at) {
      ses.events.push([name, p._slug || '', at]);
      if (ses.events.length > 300) ses.events.shift();
      if (name === 'ViewContent' && p._slug && ses.viewed.indexOf(p._slug) === -1) ses.viewed.push(p._slug);
      if (name === 'AddToCart') { s.addedAt = clock; ses.added = true; }
      if (name === 'Search') s.emptySearch = !(p.content_ids && p.content_ids.length);
    }

    function matches(r) {
      if (!s.page || (r.pages.length && r.pages.indexOf(s.page) === -1)) return false;
      if (r.device !== 'all' && r.device !== ctx.device) return false;
      if (r.visitor !== 'all' && (r.visitor === 'returning') !== ctx.returning) return false;
      return r.cart === 'all' || (r.cart === 'filled') === s.cart.length > 0;
    }
    function allowed(r, now) {
      if (ses.shown.indexOf(r.id) !== -1) return false;
      var l = ctx.log[r.id];
      if (!l || l.v !== r.version) return true;
      if (r.stop_on_click && l.clicked) return false;
      return r.frequency !== 'days' || now - l.at >= r.freq_days * DAY;
    }
    /** Aturan event memakai jam biasa, jadi tetap berjalan saat pindah halaman dan setelah muat ulang. */
    function eventAt(r) { return r.event ? root.RGEventRule.readyAt(r.event, ses.events) : 0; }
    function due(r, clock, now) {
      var v = r.trigger_value;
      switch (r.trigger) {
        case 'event': return eventAt(r) > 0 && now >= eventAt(r);
        case 'delay': return clock >= v * 1000;
        case 'product_idle': return s.page === 'product' && clock - s.routeAt >= v * 1000 && !(s.addedAt >= s.routeAt) && s.cart.indexOf(s.slug) === -1;
        case 'scroll': return s.scroll >= v;
        case 'idle': return clock - Math.max(s.activeAt, s.routeAt) >= v * 1000;
        case 'exit': return ctx.device === 'desktop' && s.exit;
        case 'views': return !ses.added && ses.viewed.length >= v;
        case 'added': return s.addedAt >= 0 && clock - s.addedAt >= ADDED_DELAY && clock - s.addedAt <= ADDED_UNTIL;
        case 'cart': return s.cart.length > 0 && s.cartAt > 0 && !(s.checkoutAt >= s.cartAt) && now - s.cartAt >= v * 60e3;
        case 'search_empty': return s.page === 'search' && s.emptySearch && clock - s.routeAt >= 1000;
        default: return false;
      }
    }

    return {
      /** Ganti daftar aturan dengan yang terbaru dari server (mis. ada yang baru dimatikan di admin). */
      setRules: setRules,
      has: function (r) { return list.some(function (x) { return x.id === r.id && x.version === r.version; }); },
      state: s, route: route, event: event,
      /** Isi keranjang (daftar slug), jam terakhir ditambah, dan jam terakhir menuju checkout. */
      cart: function (slugs, addedAt, checkoutAt) { s.cart = slugs; s.cartAt = addedAt; s.checkoutAt = checkoutAt; },
      active: function (clock) { s.activeAt = clock; },
      scrolled: function (pct) { s.scroll = Math.max(s.scroll, pct); },
      exit: function () { s.exit = true; },
      /** Satu pop-up yang boleh tampil sekarang, atau null. Niat keluar hanya berlaku saat itu juga. */
      pick: function (clock, now) {
        var hit = clock < s.quietUntil ? null : list.filter(function (r) { return due(r, clock, now) && matches(r) && allowed(r, now); })[0] || null;
        s.exit = false;
        return hit;
      },
      /** Versi terbaru dari pop-up yang tadi terpilih, bila aturan barunya masih terpenuhi. Niat keluar sudah terjadi saat dipilih. */
      again: function (r, clock, now) {
        var x = list.filter(function (y) { return y.id === r.id; })[0];
        if (!x || !matches(x) || !allowed(x, now)) return null;
        return (x.trigger === 'exit' && r.trigger === 'exit') || due(x, clock, now) ? x : null;
      },
      /** Pop-up yang sedang tampil ditutup sendiri bila syaratnya tidak lagi terpenuhi. */
      valid: function (r) { return matches(r) && !(r.trigger === 'event' && !eventAt(r)) && !(r.trigger === 'product_idle' && (s.addedAt >= s.routeAt || s.cart.indexOf(s.slug) !== -1)); },
      shown: function (r, now) { ses.shown.push(r.id); ctx.log[r.id] = { v: r.version, at: now, clicked: false }; },
      clicked: function (r) { if (ctx.log[r.id]) ctx.log[r.id].clicked = true; },
      /** Jeda sebelum pop-up lain boleh muncul. */
      closed: function (clock) { s.quietUntil = clock + GAP; }
    };
  }
  root.RGPopupRules = { create: create, pageOf: pageOf };
})(window);
