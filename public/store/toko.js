/* Reglow Toko: tampilan toko ala marketplace (tanpa library). */
(function () {
  'use strict';

  var app = document.getElementById('rgt-app');
  var dataEl = document.getElementById('rgt-data');
  if (!app || !dataEl) return;

  // Gaya tampilan toko dari <html data-theme>: "marketplace" (bawaan), "appleseed" (bydokshin.com),
  // atau "space" (mybeautyspace.id).
  // GLOW = tata letak gaya aplikasi (kepala toko bersapaan, daftar produk, menu bawah melayang).
  var THEME = document.documentElement.getAttribute('data-theme');
  // SPACE = turunan GLOW dengan kartu, tab brand, halaman detail, dan scan wajah sendiri (lihat bagian "Tema space").
  var SPACE = THEME === 'space';
  var GLOW = THEME === 'appleseed' || SPACE;

  var D;
  try { D = JSON.parse(dataEl.textContent); } catch (e) { app.innerHTML = '<p>Data toko tidak bisa dibaca.</p>'; return; }

  // Produk habis tidak tampil; produk yang semua variannya habis juga dianggap habis.
  var products = (D.products || []).filter(function (p) {
    if (p.stock === 0) return false;
    return !(p.variants && p.variants.length && p.variants.every(function (v) { return v.stock === 0; }));
  });
  // Jumlah per kategori dihitung dari produk yang tampil (produk habis tidak dihitung).
  (D.categories || []).forEach(function (c) {
    c.count = products.filter(function (p) { return p.categories.indexOf(c.slug) !== -1; }).length;
  });
  var bySlug = {};
  products.forEach(function (p) { bySlug[p.slug] = p; });
  var catBySlug = {};
  (D.categories || []).forEach(function (c) { catBySlug[c.slug] = c; });
  // Selisih jam server dan perangkat, supaya countdown flash sale tidak meleset.
  var clockSkew = D.now ? D.now - Date.now() : 0;
  function now() { return Date.now() + clockSkew; }

  /* ---------- penyimpanan ---------- */
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* mode privat */ } }
  };
  // Batas jumlah per produk sama dengan halaman checkout.
  var MAX_QTY = 50;
  var cart = cleanCart(store.get('rgt_cart', []));
  // Data keranjang di HP pembeli bisa rusak (versi lama, diubah ekstensi, dll.): buang yang tidak valid
  // supaya toko tetap terbuka normal.
  function cleanCart(raw) {
    if (!Array.isArray(raw)) { store.set('rgt_cart', []); return []; }
    var out = [];
    raw.forEach(function (c) {
      if (!c || typeof c !== 'object' || typeof c.slug !== 'string' || !c.slug) return;
      var qty = Math.floor(Number(c.qty));
      var variant = Math.floor(Number(c.variant) || 0);
      if (!(qty > 0)) return;
      out.push({ slug: c.slug, variant: variant >= 0 ? variant : 0, vname: typeof c.vname === 'string' ? c.vname : '', qty: Math.min(MAX_QTY, qty), on: c.on !== false });
    });
    if (out.length !== raw.length) store.set('rgt_cart', out);
    return out;
  }
  var claimed = store.get('rgt_claimed', []);
  var followed = store.get('rgt_follow', false);
  var chosenVoucher = store.get('rgt_voucher', '');
  var sortState = { key: 'populer', dir: 'asc' };

  function saveCart() { store.set('rgt_cart', cart); updateCartBadge(); }

  /* ---------- util ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* ---------- urutan ---------- */
  // Terlaris: peringkat dari Shopee dulu (rank_terlaris), sisanya menurut jumlah terjual.
  function byTerlaris(a, b) {
    var ra = a.rank_terlaris || 1e9, rb = b.rank_terlaris || 1e9;
    return (ra - rb) || (b.sold - a.sold) || (a.order - b.order);
  }

  /* ---------- pencarian ---------- */
  // Semua kata yang diketik harus ada di nama, slug, brand, atau varian; urutan bebas. Spasi dan tanda baca
  // diabaikan, jadi "darkspot", "dark-spot", dan "dark spot" memberi hasil yang sama.
  function searchWords(s) { return String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); }
  function matchesQuery(p, q) {
    if (!String(q || '').trim()) return true;
    var words = searchWords(q);
    if (!words.length) return false;
    var fields = [p.name, p.slug, p.brand].concat((p.variants || []).filter(function (v) { return v.stock !== 0; })
      .map(function (v) { return v.name; })).map(searchWords);
    function has(test) { return fields.some(test); }
    var joined = words.join('');
    if (joined.length >= 5 && has(function (f) { return f.join('').indexOf(joined) !== -1; })) return true;
    return words.every(function (w) {
      return has(function (f) {
        // Kata pendek hanya dicocokkan di dalam satu kata, supaya tidak cocok lintas kata secara kebetulan.
        return f.join(' ').indexOf(w) !== -1 || (w.length >= 5 && f.join('').indexOf(w) !== -1);
      });
    });
  }
  /* ---------- akhir pencarian ---------- */
  // Toko tanpa tanda data-flexible-search memakai pencarian lama: potongan nama yang persis.
  function searchMatch(p, q) {
    return app.hasAttribute('data-flexible-search') ? matchesQuery(p, q) : p.name.toLowerCase().indexOf(String(q || '').toLowerCase()) !== -1;
  }

  /* ---------- stok & jumlah ---------- */
  // Stok varian bila diatur, selain itu stok produk (null = tidak dibatasi).
  function stockOf(p, i) {
    var v = p && p.variants && p.variants[i];
    if (v && v.stock != null) return v.stock;
    return p && p.stock != null ? p.stock : null;
  }
  function maxQty(p, i) { var s = stockOf(p, i); return s == null ? MAX_QTY : Math.min(MAX_QTY, s); }
  // Varian pertama yang masih ada stoknya.
  function firstVariant(p) {
    if (!p || !p.variants || !p.variants.length) return 0;
    for (var i = 0; i < p.variants.length; i++) if (p.variants[i].stock !== 0) return i;
    return 0;
  }
  // Varian yang harganya tampil di kartu, sama dengan yang terpilih di halaman produk.
  // Toko tanpa tanda data-accurate-cards tetap memakai varian ke-0 walau stoknya habis.
  function cardVariant(p) { return app.hasAttribute('data-accurate-cards') ? firstVariant(p) : 0; }
  function stockLabel(p, i) { var s = stockOf(p, i); return s != null ? '<small>Stok: ' + s + '</small>' : ''; }
  function rp(n) { return 'Rp' + Math.round(n || 0).toLocaleString('id-ID'); }
  function rbShort(n) { n = Math.round(n || 0); return 'Rp' + (n >= 1000 ? String(+(n / 1000).toFixed(1)).replace('.', ',') + 'RB' : n); }
  function shortNum(n) {
    n = n || 0;
    if (n >= 1000000) return (Math.floor(n / 100000) / 10).toString().replace('.', ',') + 'JT+';
    if (n >= 1000) return Math.floor(n / 1000) + 'RB+';
    return String(n);
  }
  function hashCode(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); }

  var palettes = [['#fde2e4', '#c8102e'], ['#fff1cc', '#e0a100'], ['#e3f4ea', '#2f8f5b'], ['#e8ecff', '#4057c9'], ['#ffe7d6', '#e46a1c'], ['#f3e5ff', '#8a3fd1']];
  function placeholder(name) {
    var pal = palettes[hashCode(name) % palettes.length];
    var n = name.toLowerCase();
    // 0 botol, 1 tube, 2 jar, 3 pad/sheet
    var shape = /pad|sheet mask/.test(n) ? 3 : /cream|mask|moisturizer/.test(n) ? 2 : /wash|foam|cleanser|lotion|spot gel|peeling solution|physical|tone-up/.test(n) && !/triple/.test(n) ? 1 : 0;
    var c = pal[1], bg = pal[0], body;
    if (shape === 0) {
      body = '<rect x="122" y="52" width="56" height="34" rx="8" fill="#2b2b2b"/>' +
        '<rect x="104" y="82" width="92" height="150" rx="22" fill="' + c + '"/>' +
        '<rect x="104" y="82" width="30" height="150" rx="15" fill="#fff" opacity=".22"/>' +
        '<rect x="114" y="132" width="72" height="52" rx="6" fill="#fff" opacity=".92"/>';
    } else if (shape === 1) {
      body = '<path d="M112 60h76l-6 150h-64z" fill="' + c + '"/>' +
        '<rect x="122" y="206" width="56" height="30" rx="5" fill="#2b2b2b"/>' +
        '<path d="M112 60h22l-4 150h-12z" fill="#fff" opacity=".22"/>' +
        '<rect x="120" y="110" width="60" height="52" rx="6" fill="#fff" opacity=".92"/>';
    } else if (shape === 3) {
      body = '<rect x="78" y="70" width="144" height="160" rx="16" fill="' + c + '"/>' +
        '<rect x="78" y="70" width="144" height="34" rx="16" fill="#fff" opacity=".25"/>' +
        '<rect x="102" y="128" width="96" height="58" rx="6" fill="#fff" opacity=".92"/>';
    } else {
      body = '<rect x="88" y="96" width="124" height="34" rx="10" fill="#2b2b2b"/>' +
        '<rect x="92" y="126" width="116" height="100" rx="18" fill="' + c + '"/>' +
        '<rect x="92" y="126" width="34" height="100" rx="16" fill="#fff" opacity=".22"/>' +
        '<rect x="110" y="150" width="80" height="50" rx="6" fill="#fff" opacity=".92"/>';
    }
    var ly = shape === 0 ? 156 : shape === 1 ? 134 : shape === 3 ? 158 : 174;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">' +
      '<defs><radialGradient id="g" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f1f1f1"/></radialGradient></defs>' +
      '<rect width="300" height="300" fill="url(#g)"/>' +
      '<ellipse cx="150" cy="242" rx="70" ry="9" fill="#000" opacity=".08"/>' + body +
      '<text x="150" y="' + ly + '" font-family="Georgia,serif" font-style="italic" font-size="17" fill="' + c + '" text-anchor="middle">Reglow</text>' +
      '<text x="150" y="' + (ly + 16) + '" font-family="Roboto,Arial,sans-serif" font-size="8" letter-spacing="1" fill="#555" text-anchor="middle">SKINCARE</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function img(p, i) { return (p.images && p.images[i || 0]) || placeholder(p.name); }

  function flashActive(p) { return p.flash_price > 0 && p.flash_end && p.flash_end > now(); }
  function unitPrice(p, variantIdx) {
    if (flashActive(p)) return p.flash_price;
    var v = p.variants && p.variants[variantIdx];
    if (v && v.price) return v.price;
    return p.price;
  }
  function hasPrice(p) { return unitPrice(p, cardVariant(p)) > 0; }
  // Harga tampilan "Dengan Voucher": voucher toko terbaik yang syaratnya terpenuhi untuk membeli 1 pcs
  // (mis. potongan Rp10rb min. belanja Rp60rb hanya untuk produk seharga >= Rp60rb), sama dengan checkout.
  // Admin bisa mematikan tampilan ini (Pengaturan -> Voucher -> Voucher untuk harga tampilan = kosong).
  function priceVoucher(base) {
    if (!D.price_voucher || !(base > 0)) return null;
    var best = null, bestD = 0;
    shopVouchers().forEach(function (v) {
      if (v.type !== 'nominal' && v.type !== 'persen') return;
      var d = voucherDiscount(v, base);
      if (d > bestD && d < base) { best = v; bestD = d; }
    });
    return best;
  }
  function voucherCut(base) {
    var v = priceVoucher(base);
    if (!v) return 0;
    var d = v.type === 'persen' ? Math.floor(base * v.value / 100) : v.value;
    if (v.max > 0 && d > v.max) d = v.max;
    d = Math.round(d);
    // Potongan sama atau lebih besar dari harga (produk murah): tampilkan harga normal, jangan Rp0.
    return d > 0 && d < base ? d : 0;
  }
  function showPrice(p, variantIdx) { var base = unitPrice(p, variantIdx); return base - voucherCut(base); }
  // Harga coret: harga normal (original) bila lebih tinggi, kalau tidak harga sebelum voucher.
  // Harga coret: harga coret varian bila ada, kalau tidak harga coret produk.
  function originalOf(p, variantIdx) {
    var v = p.variants && p.variants[variantIdx];
    return v && v.original > 0 ? v.original : (p.original || 0);
  }
  function strikePrice(p, variantIdx) {
    var base = unitPrice(p, variantIdx), shown = base - voucherCut(base);
    var orig = originalOf(p, variantIdx);
    // Saat flash sale, harga normal ikut dicoret.
    if (flashActive(p)) { var v = p.variants && p.variants[variantIdx]; orig = Math.max(orig, (v && v.price) || p.price || 0); }
    var o = orig > base ? orig : base;
    return o > shown ? o : 0;
  }
  function voucherNote(p, variantIdx) {
    var base = unitPrice(p, variantIdx), v = priceVoucher(base);
    return v && voucherCut(base) > 0 ? '<span class="rgt-pv-note">Harga setelah voucher ' + esc(v.code) + '</span>' : '';
  }
  function discountPct(p, price, strike) {
    var o = strike || p.original;
    if (!o || o <= price) return 0;
    return Math.round((o - price) / o * 100);
  }
  function countdownText(end) {
    var s = Math.max(0, Math.floor((end - now()) / 1000));
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    function z(n) { return (n < 10 ? '0' : '') + n; }
    return (d ? d + ' hari ' : '') + z(h) + ':' + z(m) + ':' + z(s);
  }
  function timerHtml(end) {
    return '<span class="rgt-digits" data-end="' + end + '">' + digitsInner(end) + '</span>';
  }
  function digitsInner(end) {
    var parts = countdownText(end).split(' ');
    var hms = parts[parts.length - 1].split(':');
    var out = parts.length > 1 ? '<i class="rgt-day">' + parts[0] + ' hari</i>' : '';
    return out + hms.map(function (x) { return '<i>' + x + '</i>'; }).join('<b>:</b>');
  }
  function stars(r) { return r ? '<span class="rgt-star">★</span> ' + Number(r).toFixed(1).replace('.', ',') : ''; }

  var toastTimer;
  function toast(msg, ok) {
    var t = document.getElementById('rgt-toast');
    if (!t) { t = document.createElement('div'); t.id = 'rgt-toast'; t.className = 'rgt-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.classList.toggle('rgt-toast--ok', !!ok);
    if (ok) t.innerHTML = '<span class="rgt-toast-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>' + esc(msg) + '</span>';
    else t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, ok ? 1500 : 2200);
  }

  // Setelah masuk keranjang (seperti Shopee): foto produk terbang melengkung ke ikon keranjang, ikon memantul,
  // lalu kotak "Dimasukkan ke Keranjang" dengan centang.
  function visibleBox(el) {
    if (!el) return null;
    var b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < window.innerHeight ? b : null;
  }
  function cartTarget() {
    var scope = liveFull || app;
    var list = scope.querySelectorAll('.rgt-lsheet-cart, .rgt-cart-btn');
    for (var i = 0; i < list.length; i++) { if (visibleBox(list[i])) return list[i]; }
    return null;
  }
  function flyToCart(p, variant, fromEl) {
    var to = cartTarget();
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!to || reduce || !document.body.animate) return;
    var gallery = !liveFull && app.querySelector('.rgt-gallery');
    var from = visibleBox(gallery) || visibleBox(fromEl);
    var end = visibleBox(to);
    if (!from || !end) return;
    var size = 72;
    var x0 = from.left + from.width / 2 - size / 2, y0 = from.top + Math.min(from.height, window.innerHeight) / 2 - size / 2;
    var x1 = end.left + end.width / 2 - size / 2, y1 = end.top + end.height / 2 - size / 2;
    var src = (p.variants && p.variants[variant] && p.variants[variant].image) || img(p);
    var f = document.createElement('img');
    f.className = 'rgt-fly'; f.src = src; f.alt = '';
    f.style.cssText = 'left:' + x0 + 'px;top:' + y0 + 'px;width:' + size + 'px;height:' + size + 'px';
    document.body.appendChild(f);
    var dx = x1 - x0, dy = y1 - y0;
    var a = f.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 0.95 },
      { transform: 'translate(' + dx * 0.35 + 'px,' + (dy * 0.55 - 40) + 'px) scale(.7)', opacity: 0.85, offset: 0.45 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.22)', opacity: 0.35 }
    ], { duration: 750, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'forwards' });
    a.onfinish = function () {
      f.remove();
      try { to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 280, easing: 'ease-out' }); } catch (e) { /* abaikan */ }
    };
  }
  function cartAdded(p, variant, fromEl) {
    flyToCart(p, variant, fromEl);
    toast('Dimasukkan ke Keranjang', true);
  }

  // Pelacak toko (rgtrack.js): semua Pixel Meta + TikTok + log perilaku di dashboard admin.
  function track(event, params, opts) {
    // Aturan pop-up (popup.js) membaca event yang sama, termasuk yang terjadi sebelum skripnya dimuat. Hanya toko yang memakai pop-up.
    if (app.hasAttribute('data-popups')) {
      var ev = [event, params || {}, Date.now()];
      (window.rgtEvents = window.rgtEvents || []).push(ev);
      if (window.rgtEvents.length > 200) window.rgtEvents.shift();
      window.dispatchEvent(new CustomEvent('rgt-track', { detail: ev }));
    }
    try { if (window.rgt) window.rgt('track', event, params || {}, opts); } catch (e) { /* abaikan */ }
  }
  function productParams(p, variant, qty) {
    var price = showPrice(p, variant || 0);
    var o = { content_ids: [String(p.id)], content_name: p.name, content_type: 'product', value: price * (qty || 1), _slug: p.slug };
    if (qty) o.contents = [{ id: String(p.id), quantity: qty, item_price: price }];
    var v = p.variants && p.variants[variant];
    if (v && v.name) o._variant = v.name;
    if (p.categories && p.categories.length && catBySlug[p.categories[0]]) o.content_category = catBySlug[p.categories[0]].name;
    return o;
  }

  // Event per halaman (sekali per perpindahan halaman; render ulang di halaman yang sama tidak dihitung).
  var trackedHash = null, interestTimer = 0, interestFor = '', reviewsFor = '';
  var TAB_NAMES = { toko: 'Beranda Toko', produk: 'Semua Produk', kategori: 'Daftar Kategori', rutinitas: 'Rutinitas', membership: 'Membership' };
  function markInterest(p, why) {
    if (!p || interestFor === p.slug) return;
    interestFor = p.slug;
    clearTimeout(interestTimer);
    var o = productParams(p, detailState.variant);
    o._source = why;
    track('ProductInterest', o);
  }
  function markReviews(p) {
    if (!p || reviewsFor === p.slug) return;
    reviewsFor = p.slug;
    track('ViewReviews', { content_ids: [String(p.id)], content_name: p.name, _slug: p.slug });
  }
  function trackRoute(r, p0) {
    if (location.hash === trackedHash) return;
    trackedHash = location.hash;
    clearTimeout(interestTimer);
    if (p0 === 'p' && bySlug[r.parts[1]]) {
      var p = bySlug[r.parts[1]];
      track('ViewContent', productParams(p, detailState.variant));
      // Tertarik: 15 detik di halaman produk, pilih varian, atau buka pilihan beli (sekali per kunjungan halaman).
      interestFor = ''; reviewsFor = '';
      interestTimer = setTimeout(function () { if (detailState.slug === p.slug) markInterest(p, 'lama_dilihat'); }, 15000);
      if (r.parts[2] === 'ulasan') markReviews(p);
    } else if (p0 === 'kategori' && r.parts[1]) {
      var c = catBySlug[r.parts[1]];
      track('ViewCategory', { content_category: c ? c.name : r.parts[1], _tab: 'kategori' });
    } else if (p0 === 'rutinitas' && routineBySlug[r.parts[1]]) {
      var rt = routineBySlug[r.parts[1]];
      track('ViewCategory', { content_category: 'Rutinitas: ' + rt.name, content_type: 'product_group', content_ids: routineProducts(rt).map(function (x) { return String(x.id); }), _tab: 'rutinitas' });
    } else if (p0 === 'cari') {
      var q = (r.parts.slice(1).join('/') || '').trim();
      if (q) track('Search', { search_string: q, content_ids: products.filter(function (x) { return searchMatch(x, q); }).slice(0, 10).map(function (x) { return String(x.id); }) });
    } else if (p0 === 'keranjang') {
      var lines = cartLines();
      track('ViewCart', {
        content_ids: lines.map(function (l) { return String(bySlug[l.slug].id); }),
        contents: lines.map(function (l) { return { id: String(bySlug[l.slug].id), quantity: l.qty, item_price: showPrice(bySlug[l.slug], l.variant) }; }),
        num_items: lines.reduce(function (n, l) { return n + l.qty; }, 0),
        value: lines.reduce(function (n, l) { return n + showPrice(bySlug[l.slug], l.variant) * l.qty; }, 0)
      });
    } else if (p0 === 'kuis' || p0 === 'scan') {
      // kuis & scan wajah: tidak dicatat sebagai katalog, hasilnya tidak pernah dikirim ke pelacak
    } else {
      var tab = TAB_NAMES[p0 || 'toko'] ? (p0 || 'toko') : 'toko';
      track('ViewCategory', { content_category: TAB_NAMES[tab], _tab: tab });
    }
  }

  /* ---------- ikon ---------- */
  var I = {
    profile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.5" r="3.7" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M5.5 20c.4-3.8 3-6 6.5-6s6.1 2.2 6.5 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
    cats: '<svg viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></g></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2.2" fill="currentColor"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/><circle cx="19" cy="12" r="2.2" fill="currentColor"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M14 5V1l9 8-9 8v-4.1C8 12.6 4.3 14.6 1 20c1.2-6.2 4.7-12.2 13-15z" fill="currentColor"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M3 20.5 21 12 3 3.5l2.5 7.2L14 12l-8.5 1.3z" fill="currentColor"/></svg>',
    fire: '<svg viewBox="0 0 24 24"><path d="M12 2c1 3.5-1.5 5-1.5 7.5 0 1.4 1 2.5 2.3 2.5 1.6 0 2.4-1.4 2.2-3.2C17.6 10.6 19 13 19 15.5 19 19.6 15.9 22 12 22s-7-2.4-7-6.5C5 10 10.5 8 12 2z" fill="currentColor"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" fill="currentColor"/><path d="M2.5 19c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5z" fill="currentColor"/><circle cx="17" cy="9" r="2.6" fill="currentColor" opacity=".7"/><path d="M16.5 13.6c2.6.2 4.4 2 4.9 5.4h-4.2" fill="currentColor" opacity=".7"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 13H6z" fill="currentColor"/><path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2.2l2.2 11h10.4l2-8H6.3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/><circle cx="9.5" cy="19" r="1.5" fill="currentColor"/><circle cx="16.5" cy="19" r="1.5" fill="currentColor"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="10.5" r="1" fill="currentColor"/><circle cx="12" cy="10.5" r="1" fill="currentColor"/><circle cx="15" cy="10.5" r="1" fill="currentColor"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    sort: '<svg viewBox="0 0 24 24"><path d="M8 4v16M8 4L4.5 7.5M8 4l3.5 3.5M16 20V4m0 16l-3.5-3.5M16 20l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    ticket: '<svg viewBox="0 0 24 24"><path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M14 6v12" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3.5-5-1.5S10 7 12 7zm0 0c1.5-3 5-3.5 5-1.5S14 7 12 7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    truck: '<svg viewBox="0 0 24 24"><path d="M2 6h12v10H2zM14 9h4l4 4v3h-8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="6" cy="17.5" r="1.8" fill="#fff" stroke="currentColor" stroke-width="1.5"/><circle cx="17" cy="17.5" r="1.8" fill="#fff" stroke="currentColor" stroke-width="1.5"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M12 2l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z" fill="currentColor"/><path d="M8.5 12.2l2.3 2.3 4.7-4.9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.5 12l2.4 2.4 4.6-4.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    badge: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    leaf: '<svg viewBox="0 0 24 24"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M5 19l7-7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor"/></svg>',
    tick: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor"/></svg>',
    thumb: '<svg viewBox="0 0 24 24"><path d="M7 10v11H3V10zM7 10l4-7c1.7 0 2.6 1.1 2.3 2.7L12.7 9H19a2 2 0 0 1 2 2.3l-1.2 7.6A2.5 2.5 0 0 1 17.3 21H7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 16l5-5 4 4 3-3 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    up2: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V6M6 11l6-6 6 6M5 4h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /* ---------- komponen ---------- */
  function badgeHtml(p) {
    var out = '';
    (p.badges || []).forEach(function (b) {
      var cls = /mall|ori/i.test(b) ? 'mall' : /komisi/i.test(b) ? 'komisi' : /baru|new/i.test(b) ? 'new' : 'promo';
      out += '<span class="rgt-badge rgt-badge-' + cls + '">' + esc(b) + '</span>';
    });
    return out;
  }

  function card(p, opts) {
    if (SPACE) return spaceCard(p, opts || {});
    opts = opts || {};
    var price = showPrice(p, cardVariant(p)), strike = strikePrice(p, cardVariant(p));
    var pct = discountPct(p, price, strike);
    var promo = (p.badges || []).filter(function (b) { return !/mall|ori/i.test(b); })[0];
    var mall = (p.badges || []).some(function (b) { return /mall|ori/i.test(b); });
    var out = '<a class="rgt-card" href="#/p/' + encodeURIComponent(p.slug) + '">' +
      '<div class="rgt-card-img"><img loading="lazy" src="' + esc(img(p)) + '" alt="' + esc(p.name) + '">' +
      (opts.rank ? '<span class="rgt-rank">TOP ' + opts.rank + '</span>' : '') +
      (promo ? '<span class="rgt-promo-tag">' + esc(promo) + '</span>' : '') +
      (pct ? '<span class="rgt-off"><b>' + pct + '%</b>OFF</span>' : '') +
      (p.stock === 0 ? '<span class="rgt-soldout">Habis</span>' : '') +
      '</div><div class="rgt-card-body">' +
      '<div class="rgt-card-name">' + (mall ? '<span class="rgt-mini-mall">Mall</span>' : '') + esc(p.name) + '</div>' +
      (price > 0 ? '<div class="rgt-card-price"><span><small>Rp</small>' + Math.round(price).toLocaleString('id-ID') + '</span>' +
      (strike ? '<s>' + rp(strike) + '</s>' : '') + '</div>' : '<div class="rgt-card-price rgt-noprice">Harga segera tersedia</div>');
    if (opts.flash) {
      var w = Math.max(18, Math.min(96, Math.round(opts.flash * 100)));
      out += '<div class="rgt-soldbar"><i style="width:' + w + '%"></i><span>' + (w > 80 ? 'SEGERA HABIS' : shortNum(p.sold) + ' TERJUAL') + '</span></div>';
    } else if (flashActive(p) && opts.flashLine) {
      out += '<div class="rgt-card-flash">' + I.bolt + 'Flash Sale <b data-end="' + p.flash_end + '">' + countdownText(p.flash_end) + '</b></div>';
    }
    out += '<div class="rgt-card-meta">' + stars(p.rating) + (p.sold ? '<span>' + shortNum(p.sold) + ' terjual</span>' : '') + '</div>' +
      (GLOW && price > 0 ? '<span class="rgt-card-add" aria-hidden="true">+</span>' : '') +
      '</div></a>';
    return out;
  }

  // Baris produk gaya aplikasi: foto, nama, rating, harga + chip diskon, tombol keranjang (seluruh baris membuka detail).
  function rowCard(p, rank) {
    if (SPACE) return spaceRow(p);
    var price = showPrice(p, cardVariant(p)), strike = strikePrice(p, cardVariant(p));
    var pct = discountPct(p, price, strike);
    return '<a class="rgt-row-card" href="#/p/' + encodeURIComponent(p.slug) + '">' +
      '<span class="rgt-row-img"><img loading="lazy" src="' + esc(img(p)) + '" alt="">' + (rank ? '<em>TOP ' + rank + '</em>' : '') + '</span>' +
      '<span class="rgt-row-body"><b class="rgt-row-name">' + esc(p.name) + '</b>' +
      '<small class="rgt-row-meta">' + stars(p.rating) + (p.sold ? ' · ' + shortNum(p.sold) + ' terjual' : '') + '</small>' +
      (price > 0 ? '<span class="rgt-row-foot"><span class="rgt-row-price"><b>' + rp(price) + '</b>' + (strike ? '<s>' + rp(strike) + '</s>' : '') +
          (pct ? '<i>' + pct + '% OFF</i>' : '') + '</span><span class="rgt-row-add" aria-hidden="true">' + I.cart + '</span></span>' :
        '<span class="rgt-row-price">Harga segera tersedia</span>') + '</span></a>';
  }

  function grid(list) {
    if (!list.length) return '<div class="rgt-empty">Belum ada produk.</div>';
    return '<div class="rgt-grid">' + list.map(function (p) { return card(p); }).join('') + '</div>';
  }

  function isShip(v) { return v.type === 'ongkir_cod' || v.type === 'ongkir_tf'; }
  function shopVouchers() { return (D.vouchers || []).filter(function (v) { return !isShip(v); }); }
  function shipVouchers() { return (D.vouchers || []).filter(isShip); }
  function voucherCard(v, compact) {
    if (isShip(v)) return shipCard(v, compact);
    var isClaimed = claimed.indexOf(v.code) !== -1;
    var minTxt = v.min ? 'Min. belanja ' + rp(v.min) : 'Tanpa min. belanja';
    var until = v.until ? ' · s/d ' + v.until.split('-').reverse().join('/') : '';
    return '<div class="rgt-voucher' + (compact ? ' compact' : '') + '">' +
      '<div class="rgt-voucher-left">' + I.ticket + '</div>' +
      '<div class="rgt-voucher-mid"><b>' + esc(v.label) + '</b><span>' + esc(minTxt) + esc(until) + '</span><code>' + esc(v.code) + '</code></div>' +
      '<button type="button" class="rgt-btn-sm ' + (isClaimed ? 'ghost' : '') + '" data-claim="' + esc(v.code) + '">' + (isClaimed ? 'Pakai' : 'Klaim') + '</button>' +
      '</div>';
  }
  function shipCard(v, compact) {
    var isClaimed = claimed.indexOf(v.code) !== -1;
    var pay = v.type === 'ongkir_cod' ? 'Khusus bayar COD' : 'Khusus bayar transfer';
    var minTxt = v.min ? ' · Min. belanja ' + rp(v.min) : '';
    return '<div class="rgt-voucher rgt-voucher-ship' + (compact ? ' compact' : '') + '">' +
      '<div class="rgt-voucher-left">' + I.truck + '</div>' +
      '<div class="rgt-voucher-mid"><b>' + esc(v.label) + '</b><span>' + pay + esc(minTxt) + '</span><code>' + esc(v.code) + '</code></div>' +
      '<button type="button" class="rgt-btn-sm ' + (isClaimed ? 'ghost' : '') + '" data-claim="' + esc(v.code) + '"' + (isClaimed ? ' disabled' : '') + '>' + (isClaimed ? 'Diklaim' : 'Klaim') + '</button>' +
      '</div>';
  }

  /* ---------- kerangka toko ---------- */
  function header(opts) {
    opts = opts || {};
    return '<div class="rgt-top">' +
      (opts.back ? '<button type="button" class="rgt-icon-btn" data-back aria-label="Kembali">' + I.back + '</button>' : '') +
      (opts.title ? '<div class="rgt-top-title">' + esc(opts.title) + '</div>' :
        '<form class="rgt-search" data-search>' + I.search + '<input type="search" name="q" aria-label="Cari produk di toko" placeholder="Cari di Toko" value="' + esc(opts.q || '') + '"></form>') +
      '<a class="rgt-icon-btn" href="/akun" aria-label="Profil dan pesanan saya">' + I.profile + '</a>' +
      '<a class="rgt-icon-btn rgt-cart-btn" href="#/keranjang" aria-label="Keranjang">' + I.cart + '<span class="rgt-cart-count"></span></a>' +
      '</div>';
  }

  function hero() {
    var s = D.store;
    var logo = s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : '<span>' + esc((s.name || 'R').charAt(0)) + '</span>';
    var meta = [];
    if (s.rating) meta.push(stars(s.rating));
    if (s.followers) meta.push(esc(s.followers) + ' Pengikut');
    return '<div class="rgt-hero"' + (s.cover ? ' style="background-image:url(\'' + esc(s.cover) + '\')"' : '') + '>' +
      '<div class="rgt-hero-row">' +
      '<div class="rgt-logo">' + logo + '</div>' +
      '<div class="rgt-hero-info"><h1>' + esc(s.name) + ' <span class="rgt-verified" title="Toko resmi">' + I.check + '</span></h1>' +
      '<p>' + meta.join('<i class="rgt-dot"></i>') + '</p></div>' +
      '</div>' +
      (s.stats && s.stats.length ? '<div class="rgt-stats">' + s.stats.map(function (x) {
        var m = String(x).match(/^(\S+)\s+(.*)$/);
        return m ? '<span><b>' + esc(m[1]) + '</b>' + esc(m[2]) + '</span>' : '<span>' + esc(x) + '</span>';
      }).join('') + '</div>' : '') +
      '<div class="rgt-hero-actions">' +
      '<button type="button" class="rgt-follow' + (followed ? ' on' : '') + '" data-follow>' + (followed ? 'Mengikuti' : '+ Ikuti') + '</button>' +
      '<button type="button" class="rgt-chat" data-open-chat>' + I.chat + 'Chat</button>' +
      '</div></div>';
  }

  // Header toko imersif: foto sampul gelap, teks putih, bisa ditarik ke bawah untuk membuka Live.
  function cover(q) {
    var s = D.store;
    var word = String(s.name || 'Reglow').split(/\s+/)[0];
    var logo = s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : '<span>' + esc(word.charAt(0)) + '</span>';
    var label = (D.badge_all || '').trim();
    var meta = [];
    if (s.rating) meta.push('<span class="rgt-cover-rate"><b>★</b>' + esc(s.rating) + '</span>');
    if (s.followers) meta.push(esc(s.followers) + ' Pengikut');
    if (s.videos) meta.push(esc(s.videos) + ' Video');
    var icons = [I.users, I.bag, I.cart, I.heart];
    return '<header class="rgt-cover" data-cover>' +
      '<div class="rgt-cover-bg"' + (s.cover ? ' style="background-image:url(\'' + esc(s.cover) + '\')"' : '') + '>' +
        (s.cover ? '' : '<span class="rgt-cover-word" aria-hidden="true">' + esc(word) + '</span>') + '</div>' +
      '<div class="rgt-cover-live" data-cover-live aria-hidden="true"></div>' +
      '<div class="rgt-cover-shade"></div>' +
      '<div class="rgt-cover-top"><form class="rgt-search rgt-search--glass" data-search>' + I.search +
        '<input type="search" name="q" aria-label="Cari produk di toko" placeholder="Cari di Toko" value="' + esc(q || '') + '"></form>' +
        '<a class="rgt-icon-btn" href="/akun" aria-label="Profil dan pesanan saya">' + I.profile + '</a>' +
        '<a class="rgt-icon-btn rgt-cart-btn" href="#/keranjang" aria-label="Keranjang">' + I.cart + '<span class="rgt-cart-count"></span></a></div>' +
      '<button type="button" class="rgt-pull" data-openlive hidden>' + I.down + 'Tarik ke bawah untuk membuka Live</button>' +
      '<div class="rgt-cover-store">' +
        '<div class="rgt-cover-logo">' + logo + (label ? '<em>' + esc(label) + '</em>' : '') + '</div>' +
        '<div class="rgt-cover-info"><h1>' + esc(s.name) + ' <span class="rgt-verified" title="Toko resmi">' + I.check + '</span></h1>' +
        '<p>' + meta.join('<i></i>') + '</p></div>' +
        '<button type="button" class="rgt-cover-follow' + (followed ? ' on' : '') + '" data-follow>' + (followed ? 'Mengikuti' : '+ Ikuti') + '</button>' +
      '</div>' +
      (s.stats && s.stats.length ? '<div class="rgt-cover-stats">' + s.stats.slice(0, 4).map(function (x, i) {
        return '<span>' + (icons[i] || '') + esc(x) + '</span>';
      }).join('') + '</div>' : '') +
      '<button type="button" class="rgt-cover-chat" data-open-chat>' + I.chat + '<span>Chat dengan Penjual</span>' + I.chev + '</button>' +
      '</header>';
  }

  function tabList() {
    var t = [['toko', 'Toko', '#/'], ['produk', 'Produk', '#/produk'], ['kategori', 'Kategori', '#/kategori']];
    if (routines.length) t.splice(2, 0, ['rutinitas', 'Rutinitas', '#/rutinitas']);
    if (D.membership && D.membership.enabled) t.push(['membership', 'Membership', '#/membership']);
    return t;
  }

  function tabs(active) {
    var t = tabList();
    return '<nav class="rgt-tabs" aria-label="Menu toko" data-tab="' + active + '">' + t.map(function (x) {
      return '<a href="' + x[2] + '" class="' + (active === x[0] ? 'on' : '') + '"' + (active === x[0] ? ' aria-current="page"' : '') + '>' + x[1] + (x[0] === 'produk' ? '<sup>New</sup>' : '') + '</a>';
    }).join('') + '<i class="rgt-tab-ink" aria-hidden="true"></i></nav>';
  }

  function section(title, link, body, extraCls) {
    return '<section class="rgt-sec ' + (extraCls || '') + '"><div class="rgt-sec-head"><h2>' + title + '</h2>' +
      (link ? '<a href="' + link + '">Lihat Semua ' + I.chev + '</a>' : '') + '</div>' + body + '</section>';
  }

  function hscroll(list, ranked, flash) {
    var maxSold = Math.max.apply(null, list.map(function (p) { return p.sold || 0; }).concat([1]));
    return '<div class="rgt-hscroll">' + list.map(function (p, i) {
      var f = 0;
      if (flash) f = p.stock != null ? p.sold / Math.max(1, p.sold + p.stock) : Math.log(1 + (p.sold || 0)) / Math.log(1 + maxSold) * 0.9;
      return card(p, { rank: ranked ? i + 1 : 0, flash: f });
    }).join('') + '</div>';
  }

  function bannerHtml() {
    var b = D.banners || [];
    if (!b.length) {
      var maxPct = products.reduce(function (m, p) { return Math.max(m, discountPct(p, unitPrice(p, cardVariant(p)))); }, 0);
      var showcase = products.slice().sort(byTerlaris).slice(0, 3);
      return '<div class="rgt-banners"><a class="rgt-banner rgt-banner-default" href="#/produk">' +
        '<div class="rgt-banner-copy">' + (maxPct ? '<span class="rgt-pill">Promo</span><small>DISKON HINGGA</small><strong>' + maxPct + '<sup>%</sup></strong>' :
          '<span class="rgt-pill">Official Store</span><small>SKINCARE RESMI</small><strong class="rgt-banner-word">Reglow</strong>') +
        '<span class="rgt-banner-cta">BELANJA SEKARANG ' + I.chev + '</span></div>' +
        '<div class="rgt-banner-art">' + showcase.map(function (p) { return '<img src="' + esc(img(p)) + '" alt="">'; }).join('') + '</div></a></div>';
    }
    if (GLOW) {
      // Tema appleseed: banner admin tampil sebagai carousel selebar layar (geser sendiri + titik penanda).
      return '<div class="rgt-carousel"><div class="rgt-carousel-track">' + b.map(function (x) {
        var pic = '<img src="' + esc(x.image) + '" alt="' + esc(x.title) + '" loading="lazy">';
        return x.link ? '<a class="rgt-carousel-slide" href="' + esc(x.link) + '">' + pic + '</a>' : '<div class="rgt-carousel-slide">' + pic + '</div>';
      }).join('') + '</div>' + (b.length > 1 ? '<div class="rgt-carousel-dots">' + b.map(function (x, i) {
        return '<button type="button" data-slide="' + i + '" aria-label="Banner ' + (i + 1) + '"' + (i ? '' : ' class="on"') + '></button>';
      }).join('') + '</div>' : '') + '</div>';
    }
    return '<div class="rgt-banners' + (b.length > 1 ? ' is-multi' : '') + '">' + b.map(function (x) {
      var inner = '<img src="' + esc(x.image) + '" alt="' + esc(x.title) + '" loading="lazy">';
      return x.link ? '<a class="rgt-banner" href="' + esc(x.link) + '">' + inner + '</a>' : '<div class="rgt-banner">' + inner + '</div>';
    }).join('') + '</div>';
  }

  function catTiles() {
    var cats = (D.categories || []).filter(function (c) { return c.count > 0; });
    if (!cats.length) return '';
    return '<div class="rgt-hscroll rgt-cat-tiles">' + cats.map(function (c) {
      var first = products.filter(function (p) { return p.categories.indexOf(c.slug) !== -1; })[0];
      var pic = c.image || (first ? img(first) : placeholder(c.name));
      return '<a class="rgt-cat-tile" href="#/kategori/' + encodeURIComponent(c.slug) + '"><img src="' + esc(pic) + '" alt="" loading="lazy"><span>' + esc(c.name) + '</span></a>';
    }).join('') + '</div>';
  }

  // Kategori pilihan di beranda: banner kategori lalu etalase produknya menyamping (seperti toko Mall).
  function catShelves() {
    var cats = (D.categories || []).filter(function (c) { return c.home && c.count > 0; });
    return cats.map(function (c) {
      var href = '#/kategori/' + encodeURIComponent(c.slug);
      var list = products.filter(function (p) { return p.categories.indexOf(c.slug) !== -1; }).sort(byTerlaris).slice(0, 10);
      var banner = c.banner ? '<a class="rgt-cat-banner" href="' + href + '" aria-label="' + esc(c.name) + '"><img src="' + esc(c.banner) + '" alt="' + esc(c.name) + '" loading="lazy"></a>' : '';
      return banner + section(esc(c.name), href, hscroll(list), 'rgt-cat-shelf' + (banner ? ' rgt-cat-shelf--banner' : ''));
    }).join('');
  }

  function viewToko() {
    if (GLOW) return viewTokoGlow();
    var out = '';
    if ((D.vouchers || []).length) {
      out += '<div class="rgt-hscroll rgt-vouchers">' + D.vouchers.map(function (v) { return voucherCard(v, true); }).join('') + '</div>';
    }
    out += bannerHtml();
    var top = products.slice().sort(byTerlaris).slice(0, 8);
    var hasTop = top.length && top[0].sold > 0;
    if (hasTop) out += section('<span class="rgt-hot-title">' + I.fire + 'Terlaris di Official Store</span>', '#/produk?sort=terlaris', hscroll(top, true), 'rgt-hot');
    if (routines.length) out += '<div class="rgt-pad rgt-quiz-wrap">' + quizCta() + '</div>';
    var flash = products.filter(flashActive).sort(function (a, b) { return a.flash_end - b.flash_end; });
    if (flash.length) {
      out += section('<span class="rgt-flash-title">' + I.bolt + 'FLASH SALE</span>' + timerHtml(flash[0].flash_end), '', hscroll(flash, false, true), 'rgt-flash');
    }
    var shelves = catShelves();
    if (shelves) out += shelves;
    else if ((D.categories || []).length) out += section('Kategori', '#/kategori', catTiles());
    if (routines.length) out += section('Rutinitas Reglow', '#/rutinitas', '<div class="rgt-hscroll rgt-routine-row">' + routines.map(routineCard).join('') + '</div>');
    var fav = products.filter(function (p) { return p.favorite; });
    if (fav.length) out += section('Produk Favorit', '', hscroll(fav), 'rgt-fav');
    out += reviewStrip();
    out += section('Semua Produk', '#/produk', grid(products));
    return out;
  }

  // Beranda gaya aplikasi: banner, voucher, kategori, Terlaris sebagai daftar kartu panjang.
  function viewTokoGlow() {
    if (SPACE) return viewTokoSpace();
    var out = '<div class="rgt-glow-banner">' + bannerHtml() + '</div>';
    if ((D.vouchers || []).length) {
      out += '<div class="rgt-hscroll rgt-vouchers">' + D.vouchers.map(function (v) { return voucherCard(v, true); }).join('') + '</div>';
    }
    if ((D.categories || []).length) out += section('Kategori', '#/kategori', catTiles());
    var top = products.slice().sort(byTerlaris).slice(0, 5);
    if (top.length && top[0].sold > 0) {
      out += section('Terlaris', '#/produk?sort=terlaris', '<div class="rgt-row-list">' + top.map(function (p, i) { return rowCard(p, i + 1); }).join('') + '</div>', 'rgt-glow-recs');
    }
    var flash = products.filter(flashActive).sort(function (a, b) { return a.flash_end - b.flash_end; });
    if (flash.length) {
      out += section('<span class="rgt-flash-title">' + I.bolt + 'FLASH SALE</span>' + timerHtml(flash[0].flash_end), '', hscroll(flash, false, true), 'rgt-flash');
    }
    if (routines.length) {
      out += '<div class="rgt-pad rgt-quiz-wrap">' + quizCta() + '</div>';
      out += section('Rutinitas', '#/rutinitas', '<div class="rgt-hscroll rgt-routine-row">' + routines.map(routineCard).join('') + '</div>');
    }
    var fav = products.filter(function (p) { return p.favorite; });
    if (fav.length) out += section('Produk Favorit', '', hscroll(fav), 'rgt-fav');
    out += reviewStrip();
    out += section('Semua Produk', '#/produk', grid(products));
    return out;
  }

  function sortList(list) {
    var l = list.slice();
    if (sortState.key === 'terbaru') l.sort(function (a, b) { return (b.newest || b.date) - (a.newest || a.date); });
    else if (sortState.key === 'terlaris') l.sort(byTerlaris);
    else if (sortState.key === 'harga') l.sort(function (a, b) {
      var pa = unitPrice(a, cardVariant(a)), pb = unitPrice(b, cardVariant(b));
      if (!pa || !pb) return (pb > 0) - (pa > 0);
      return sortState.dir === 'asc' ? pa - pb : pb - pa;
    });
    else l.sort(function (a, b) { return (a.order - b.order) || (b.sold - a.sold); });
    return l;
  }

  function sortBar() {
    var k = sortState.key;
    return '<div class="rgt-sortbar">' +
      [['populer', 'Populer'], ['terbaru', 'Terbaru'], ['terlaris', 'Terlaris']].map(function (x) {
        return '<button type="button" data-sort="' + x[0] + '" aria-pressed="' + (k === x[0]) + '" class="' + (k === x[0] ? 'on' : '') + '">' + x[1] + '</button>';
      }).join('') +
      '<button type="button" data-sort="harga" aria-pressed="' + (k === 'harga') + '" aria-label="Urutkan harga ' + (k === 'harga' && sortState.dir === 'desc' ? 'termahal dulu' : 'termurah dulu') + '" class="' + (k === 'harga' ? 'on' : '') + '">Harga ' +
      (k === 'harga' ? (sortState.dir === 'asc' ? '↑' : '↓') : I.sort) + '</button></div>';
  }

  function viewProduk(list) { return (SPACE ? spaceBrandTabs() : '') + sortBar() + '<div class="rgt-pad">' + grid(sortList(SPACE ? ofBrand(list || products) : list || products)) + '</div>'; }

  function viewKategori() {
    var rows = (D.categories || []).filter(function (c) { return c.count > 0; }).map(function (c) {
      var first = products.filter(function (p) { return p.categories.indexOf(c.slug) !== -1; })[0];
      var pic = c.image || (first ? img(first) : placeholder(c.name));
      return '<a class="rgt-cat-row" href="#/kategori/' + encodeURIComponent(c.slug) + '"><img src="' + esc(pic) + '" alt=""><span>' + esc(c.name) + ' <em>(' + c.count + ')</em></span>' + I.chev + '</a>';
    }).join('');
    rows += '<a class="rgt-cat-row" href="#/produk"><span class="rgt-cat-all">' + I.cart + '</span><span>Produk <em>(' + products.length + ')</em></span>' + I.chev + '</a>';
    return '<div class="rgt-cat-list">' + rows + '</div>';
  }

  function viewMembership() {
    var m = D.membership || {};
    var out = '<div class="rgt-member-card"><h2>' + esc(m.title) + '</h2><p>' + esc(m.text) + '</p>' +
      (m.url ? '<a class="rgt-btn-white" href="' + esc(m.url) + '" target="_blank" rel="noopener">Gabung Sekarang</a>' :
        '<button type="button" class="rgt-btn-white" disabled>Segera hadir</button>') + '</div>';
    if ((D.vouchers || []).length) {
      out += section('Voucher Toko', '', '<div class="rgt-voucher-list">' + D.vouchers.map(function (v) { return voucherCard(v); }).join('') + '</div>');
    }
    out += section('Keuntungan Member', '', '<ul class="rgt-benefits"><li>' + I.ticket + '<span><b>Voucher member</b>Potongan khusus setiap bulan</span></li><li>' + I.bolt + '<span><b>Info promo lebih dulu</b>Kabar flash sale &amp; produk baru</span></li><li>' + I.gift + '<span><b>Hadiah ulang tahun</b>Kejutan di bulan spesialmu</span></li></ul>');
    return out;
  }

  // Kepala toko gaya aplikasi: logo, sapaan kecil + nama toko, tombol keranjang & kuis, kotak cari kaca.
  function glowHead(q) {
    if (SPACE) return spaceHead(q);
    var s = D.store;
    var word = String(s.name || 'S').split(/\s+/)[0];
    var logo = s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : '<span>' + esc(word.charAt(0)) + '</span>';
    var spark = routines.length
      ? '<a class="rgt-glow-spark" href="#/kuis" aria-label="Kuis kulit">' + I.spark + '</a>'
      : '<button type="button" class="rgt-glow-spark" data-open-chat aria-label="Chat dengan penjual">' + I.chat + '</button>';
    return '<header class="rgt-glow-head" data-cover>' +
      '<div class="rgt-glow-bar"><span class="rgt-glow-logo">' + logo + '</span>' +
        '<span class="rgt-glow-hi"><small>Hai, Cantik</small><b>' + esc(s.name) + '</b></span>' +
        '<a class="rgt-icon-btn" href="/akun" aria-label="Profil dan pesanan saya">' + I.profile + '</a>' +
        '<a class="rgt-icon-btn rgt-cart-btn rgt-glow-cart" href="#/keranjang" aria-label="Keranjang">' + I.cart + '<span class="rgt-cart-count"></span></a>' +
        spark + '</div>' +
      '<form class="rgt-search rgt-glow-search" data-search>' + I.search +
        '<input type="search" name="q" aria-label="Cari produk di toko" placeholder="Cari produk skincare…" value="' + esc(q || '') + '"></form>' +
      '</header>';
  }

  // Menu bawah kaca yang melayang, 5 menu berlabel. Tanda menu aktif dipasang setelah render (syncGlowNav),
  // supaya kerangka toko sama di semua tab.
  function glowNav() {
    if (SPACE) return spaceNav();
    var link = function (href, label, ico) { return '<a href="' + href + '">' + ico + '<span>' + label + '</span></a>'; };
    return '<nav class="rgt-glow-nav" aria-label="Menu utama"><span class="rgt-glow-ind" aria-hidden="true"></span>' +
      link('#/', 'Beranda', I.home) + link('#/produk', 'Produk', I.bag) + link('#/kategori', 'Kategori', I.cats) +
      link('#/keranjang', 'Keranjang', I.cart) + '<button type="button" data-open-chat>' + I.chat + '<span>Chat</span></button>' +
      '</nav>';
  }

  // Tanda menu aktif berupa pil putih yang meluncur dari menu sebelumnya ke menu baru, dan isi halaman
  // masuk dari arah perpindahan (kanan bila pindah ke menu di kanan, kiri bila sebaliknya).
  var glowNavPrev = -1;
  function syncGlowNav(p0) {
    var nav = app.querySelector('.rgt-glow-nav');
    if (!nav) return;
    var cur = '#/' + (p0 === 'cari' ? 'produk' : p0);
    var items = nav.querySelectorAll('a, button'), k = -1;
    Array.prototype.forEach.call(items, function (a, i) {
      var on = a.getAttribute('href') === cur;
      a.classList.toggle('on', on);
      if (on) { a.setAttribute('aria-current', 'page'); k = i; } else a.removeAttribute('aria-current');
    });
    var ind = nav.querySelector('.rgt-glow-ind');
    var place = function (i) {
      var it = items[i];
      ind.style.width = it.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + it.offsetLeft + 'px)';
    };
    if (k < 0) { ind.style.opacity = '0'; glowNavPrev = -1; return; }
    ind.style.opacity = '1';
    if (glowNavPrev >= 0 && glowNavPrev !== k && items[glowNavPrev]) {
      ind.style.transition = 'none';
      place(glowNavPrev);
      void ind.offsetWidth; // paksa posisi lama terpasang dulu agar perpindahan teranimasi
      ind.style.transition = '';
      var body = app.querySelector('.rgt-store--glow .rgt-body');
      if (body) body.classList.add(k > glowNavPrev ? 'rgt-enter-right' : 'rgt-enter-left');
    }
    place(k);
    glowNavPrev = k;
  }

  /* ---------- Tema space (mybeautyspace.id) ---------- */
  var SP = {
    basket: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16l-1.6 8a2 2 0 0 1-2 1.6H7.6a2 2 0 0 1-2-1.6L4 10zM8 10l3-5.5M16 10l-3-5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bottle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v4H9zM7.5 11a4 4 0 0 1 4-4h1a4 4 0 0 1 4 4v8.5A1.5 1.5 0 0 1 15 21H9a1.5 1.5 0 0 1-1.5-1.5zM7.5 13.5h9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c4 4.8 6 7.9 6 11a6 6 0 0 1-12 0c0-3.1 2-6.2 6-11z" fill="currentColor"/></svg>',
    scan: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V7.5A3.5 3.5 0 0 1 7.5 4H9M15 4h1.5A3.5 3.5 0 0 1 20 7.5V9M20 15v1.5a3.5 3.5 0 0 1-3.5 3.5H15M9 20H7.5A3.5 3.5 0 0 1 4 16.5V15M8 12h8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    stars: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 4.5c.6 4 2.5 5.900 6.5 6.5-4 .6-5.900 2.5-6.5 6.5-.6-4-2.5-5.900-6.5-6.5 4-.6 5.900-2.5 6.5-6.5zM6.5 3.5c.2 1.5 1 2.300 2.5 2.5-1.5.2-2.300 1-2.5 2.5C6.300 7 5.5 6.200 4 6c1.5-.2 2.300-1 2.5-2.5zM6 15.5c.2 1.5 1 2.300 2.5 2.5-1.5.2-2.300 1-2.5 2.5-.2-1.5-1-2.300-2.5-2.5 1.5-.2 2.300-1 2.5-2.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    filter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 5h15l-5.8 7v6.5l-3.400-2V12z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.5 20c.4-3.8 3-6 6.5-6s6.100 2.200 6.5 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
  };
  var spaceBrand = '';
  function brandName(id) { var b = (D.brands || []).filter(function (x) { return x.id === id; })[0]; return b ? b.name : ''; }
  function ofBrand(list) { return spaceBrand ? list.filter(function (p) { return p.brand === spaceBrand; }) : list; }
  // Nama katalog Shopee sangat panjang: ambil bagian sebelum pemisah pertama dan buang nama brand di depan.
  function shortName(p) {
    var full = String(p.name || '').trim(), brand = brandName(p.brand);
    var n = full.replace(/^\[[^\]]*\]\s*[-–—]?\s*/, '').split(/\s+[-–—|]\s+|\s*\|\s*|,\s/)[0].trim();
    if (brand && n.toLowerCase().indexOf(brand.toLowerCase() + ' ') === 0) n = n.slice(brand.length + 1).replace(/^skincare\s+/i, '');
    return n.length >= 4 ? n : full;
  }
  function spacePic(p, cls) {
    return '<img class="' + cls + '" loading="lazy" src="' + esc(img(p)) + '" alt="">';
  }
  // Tombol keranjang berdiri di luar tautan kartu supaya bisa dipencet tanpa membuka halaman produk.
  function spaceCard(p) {
    var price = showPrice(p, cardVariant(p)), strike = strikePrice(p, cardVariant(p));
    return '<div class="rgt-card sp-card"><a href="#/p/' + encodeURIComponent(p.slug) + '" aria-label="' + esc(p.name) + '">' +
      '<span class="sp-card-pic">' + spacePic(p, 'sp-pic') + '</span>' +
      '<span class="sp-card-name">' + esc(shortName(p)) + '</span>' +
      '<span class="sp-card-sub">' + (p.rating ? stars(p.rating) : '') + (p.sold ? (p.rating ? ' · ' : '') + shortNum(p.sold) + ' terjual' : '') + '</span>' +
      '<span class="sp-card-price">' + (price > 0 ? '<b>' + rp(price) + '</b>' + (strike ? '<s>' + rp(strike) + '</s>' : '') : '<b>Segera</b>') + '</span></a>' +
      (price > 0 && p.stock !== 0 ? '<button type="button" class="sp-round" data-space-add="' + esc(p.slug) + '" aria-label="Masukkan ' + esc(shortName(p)) + ' ke keranjang">' + SP.basket + '</button>' : '') + '</div>';
  }
  function spaceRow(p) {
    var price = showPrice(p, cardVariant(p)), strike = strikePrice(p, cardVariant(p));
    return '<a class="sp-row" href="#/p/' + encodeURIComponent(p.slug) + '" aria-label="' + esc(p.name) + '"><span class="sp-row-pic">' + spacePic(p, 'sp-pic') + '</span>' +
      '<span class="sp-row-body"><b>' + esc(shortName(p)) + '</b><span class="sp-row-foot"><small>' + [p.rating ? stars(p.rating) : '', esc(brandName(p.brand))].filter(Boolean).join(' · ') + '</small>' +
      '<span class="sp-row-price">' + (strike ? '<s>' + rp(strike) + '</s>' : '') + '<strong>' + (price > 0 ? rp(price) : 'Segera') + '</strong></span></span></span>' + I.chev + '</a>';
  }
  // Tab brand; hanya brand yang punya produk, dan tidak tampil bila cuma satu.
  function spaceBrandTabs() {
    var bs = (D.brands || []).filter(function (b) { return products.some(function (p) { return p.brand === b.id; }); });
    if (bs.length < 2) return '';
    return '<div class="sp-brands" role="group" aria-label="Pilih brand">' + [{ id: '', name: 'Semua' }].concat(bs).map(function (b) {
      var on = b.id === spaceBrand;
      return '<button type="button" data-space-brand="' + esc(b.id) + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + esc(b.name) + '</button>';
    }).join('') + '</div>';
  }
  // Pil di puncak beranda: skor scan terakhir di HP ini, atau ajakan scan bila belum pernah.
  function skinPill() {
    var last = (store.get('mbs_scan', null) || [])[0];
    if (!last) return '<a class="sp-skin" href="#/scan"><span class="sp-skin-ico">' + SP.scan + '</span><span class="sp-skin-txt">Scan wajahmu<small>Lihat produk yang cocok</small></span><span class="sp-skin-go">Mulai</span></a>';
    var word = last.total >= 75 ? 'Bagus' : last.total >= 50 ? 'Cukup' : 'Rawat';
    return '<a class="sp-skin" href="#/scan"><span class="sp-skin-ico">' + SP.drop + '</span><span class="sp-skin-txt">Tampilan kulit<small>Scan ' + new Date(last.at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) + '</small></span>' +
      '<span class="sp-skin-num">' + last.total + '</span><span class="sp-skin-ring" style="--v:' + last.total + '">' + word + '</span></a>';
  }
  function viewTokoSpace() {
    var list = ofBrand(products), best = list.slice().sort(byTerlaris);
    var out = '<div class="sp-tools"><div class="sp-tools-l"><a href="#/produk" aria-label="Cari produk">' + I.search + '</a><a href="#/scan" aria-label="Scan wajah">' + SP.scan + '</a></div>' +
      '<a class="sp-cart" href="#/keranjang">Keranjang<span class="rgt-cart-count sp-cart-n">0</span></a></div>' + spaceBrandTabs();
    // Enam produk terlaris tampil dulu, selang-seling brand supaya semua brand terlihat.
    var cut = best.slice(), top = [];
    while (cut.length && top.length < 6) {
      var last = top.length ? top[top.length - 1].brand : '';
      var next = cut.filter(function (p) { return p.brand !== last; })[0] || cut[0];
      top.push(next); cut.splice(cut.indexOf(next), 1);
    }
    var col = function (odd) { return '<div>' + top.filter(function (p, i) { return i % 2 === odd; }).map(spaceCard).join('') + '</div>'; };
    out += '<div class="sp-stagger">' + col(0) + col(1) + '</div>';
    if ((D.vouchers || []).length) out += '<div class="rgt-hscroll rgt-vouchers">' + D.vouchers.map(function (v) { return voucherCard(v, true); }).join('') + '</div>';
    if ((D.banners || []).length) out += '<div class="rgt-glow-banner">' + bannerHtml() + '</div>';
    var rows = best.filter(function (p) { return top.indexOf(p) === -1; }).slice(0, 5);
    if (rows.length) out += section('Paling laris', '#/produk?sort=terlaris', '<div class="sp-rows">' + rows.map(spaceRow).join('') + '</div>');
    var flash = list.filter(flashActive).sort(function (a, b) { return a.flash_end - b.flash_end; });
    if (flash.length) out += section('<span class="rgt-flash-title">' + I.bolt + 'Flash sale</span>' + timerHtml(flash[0].flash_end), '', hscroll(flash), 'rgt-flash');
    if (routines.length) out += '<div class="rgt-pad rgt-quiz-wrap">' + quizCta() + '</div>';
    out += reviewStrip();
    out += section('Semua produk', '#/produk', grid(sortList(list)));
    return out;
  }
  function spaceHead(q) {
    var p0 = parseRoute().parts[0] || '';
    var search = '<form class="rgt-search rgt-glow-search" data-search>' +
      '<input type="search" name="q" aria-label="Cari produk di toko" placeholder="Cari produk" value="' + esc(q || '') + '"><button type="submit" class="sp-round" aria-label="Cari">' + I.search + '</button></form>';
    if (!p0) {
      var s = D.store, logo = s.logo ? '<img class="sp-logo" src="' + esc(s.logo) + '" alt="">' : '';
      return '<header class="rgt-glow-head" data-cover><div class="sp-head">' + logo + '<span class="sp-hi"><b>Hai, Cantik</b><small>' + esc(s.name) + '</small></span>' +
        '<button type="button" class="sp-pillbtn" data-open-chat aria-label="Chat penjual">' + I.chat + '</button><a class="sp-pillbtn" href="#/kategori" aria-label="Kategori">' + SP.filter + '</a></div>' +
        skinPill() + '<h2 class="sp-title">Untuk kulitmu</h2></header>';
    }
    var title = { kategori: 'Kategori', rutinitas: 'Rutinitas', membership: 'Membership' }[p0] || 'Jelajahi produk';
    return '<header class="rgt-glow-head" data-cover><div class="sp-head sp-head--mid"><button type="button" class="sp-pillbtn" data-back aria-label="Kembali">' + I.back + '</button><span class="sp-hi"><b>' + title + '</b></span>' +
      '<a class="sp-pillbtn" href="' + (p0 === 'kategori' ? '#/scan' : '#/kategori') + '" aria-label="' + (p0 === 'kategori' ? 'Scan wajah' : 'Kategori') + '">' + (p0 === 'kategori' ? SP.scan : SP.filter) + '</a></div>' + search + '</header>';
  }
  function spaceNav() {
    var link = function (href, label, ico, cls, extra) { return '<a href="' + href + '" aria-label="' + label + '"' + (cls ? ' class="' + cls + '"' : '') + '>' + ico + (extra || '') + '</a>'; };
    return '<div class="sp-nav"><nav class="rgt-glow-nav" aria-label="Menu utama"><span class="rgt-glow-ind" aria-hidden="true"></span>' +
      link('#/', 'Beranda', I.home) + link('#/produk', 'Produk', SP.bottle) + link('#/scan', 'Scan wajah', SP.stars, 'sp-nav-scan') +
      link('/akun', 'Akun dan pesanan', SP.user) + link('#/keranjang', 'Keranjang', SP.basket, '', '<span class="rgt-cart-count"></span>') + '</nav></div>';
  }
  /* Halaman #/scan: berkas scan.js dan model wajah baru dimuat saat dibuka. */
  function viewScan() { return '<div class="sp-scan" data-scan><p class="sc-say sc-wait">Memuat pemindai…</p></div>'; }
  var scanFile = null;
  function syncScan(on) {
    if (!on) { if (window.MBScan) window.MBScan.unmount(); return; }
    scanFile = scanFile || new Promise(function (ok, no) {
      var el = document.createElement('script'); el.src = '/store/scan/scan.js'; el.onload = ok; el.onerror = no; document.head.appendChild(el);
    });
    scanFile.then(function () {
      var box = app.querySelector('[data-scan]');
      if (box) window.MBScan.mount(box, {
        products: products, name: shortName, icon: { back: I.back, scan: SP.scan },
        pic: function (p) { return spacePic(p, 'sp-pic'); },
        price: function (p) { return rp(showPrice(p, firstVariant(p))); },
        back: function () { location.hash = '#/'; },
        add: function (list) {
          var n = list.filter(function (p) { return addToCart(p, firstVariant(p), 1) !== false; }).length;
          if (n) toast(n > 1 ? n + ' produk dimasukkan ke Keranjang' : 'Dimasukkan ke Keranjang', true);
        }
      });
    }).catch(function () {
      scanFile = null;
      var box = app.querySelector('[data-scan]');
      if (box) box.innerHTML = '<p class="sc-say sc-wait">Pemindai gagal dimuat. Periksa koneksi, lalu buka lagi halaman ini. <a href="#/">Ke beranda</a></p>';
    });
  }
  // Bagian atas halaman detail: judul besar, foto, dan pengatur jumlah.
  function spaceHero(p, imgs) {
    var vol = (p.name.match(/\b(\d+(?:[.,]\d+)?)\s?(ml|gr|g)\b/i) || [])[0];
    var slides = imgs.map(function (src) { return '<img src="' + esc(src) + '" alt="' + esc(p.name) + '" loading="lazy">'; });
    return '<div class="sp-hero"><div class="sp-hero-title"><h2>' + esc(shortName(p)) + '</h2><p>' + esc([brandName(p.brand), vol].filter(Boolean).join(' · ')) + '</p></div>' +
      '<div class="rgt-pd-media"><div class="rgt-gallery">' + slides.join('') + '</div>' + (slides.length > 1 ? '<div class="rgt-gallery-count">1/' + slides.length + '</div>' : '') + '</div>' +
      '<div class="sp-qty" data-qtykey="d"><button type="button" data-qty="-1" aria-label="Kurangi jumlah">−</button><span aria-live="polite">' + detailState.qty + '</span>' +
      '<button type="button" data-qty="1" aria-label="Tambah jumlah">+</button></div></div>';
  }
  function spacePriceHtml(p, vi) {
    // Voucher dihitung dari total, karena syarat min. belanja dan potongannya berlaku per pesanan, bukan per pcs.
    var q = detailState.slug === p.slug ? detailState.qty : 1, base = unitPrice(p, vi) * q, strike = strikePrice(p, vi) * q;
    var total = base - voucherCut(base);
    return base > 0 ? '<b>' + rp(total) + '</b>' + (strike > total ? '<s>' + rp(strike) + '</s>' : '') : '<b>Segera</b>';
  }
  function spaceBuyBar(p) {
    var vi = detailState.slug === p.slug ? detailState.variant : firstVariant(p);
    var off = p.stock === 0 || !(showPrice(p, vi) > 0);
    return '<div class="rgt-buybar rgt-pd-bar sp-bar"><button type="button" class="sp-peek" data-space-peek>' + I.up2 + 'Geser untuk manfaat, cara pakai &amp; ulasan</button>' +
      '<div class="sp-bar-in"><span class="sp-bar-price">' + spacePriceHtml(p, vi) + '</span>' +
      '<button type="button" class="sp-bar-ico" data-open-chat="' + esc(p.slug) + '" aria-label="Chat penjual tentang produk ini">' + I.chat + '</button>' +
      '<button type="button" class="sp-bar-ico" data-pd-sheet="cart" aria-label="Masukkan keranjang"' + (off ? ' disabled' : '') + '>' + SP.basket + '</button>' +
      '<button type="button" class="sp-bar-buy" data-pd-sheet="buy"' + (off ? ' disabled' : '') + '>' + (p.stock === 0 ? 'Habis' : 'Beli') + '</button></div></div>';
  }
  function syncSpaceQty(p) {
    var el = app.querySelector('.sp-bar-price');
    if (el) el.innerHTML = spacePriceHtml(p, detailState.variant);
  }
  // Pita hijau "Geser untuk..." hanya tampil di puncak halaman detail.
  function syncSpacePeek() {
    var bar = app.querySelector('.sp-bar');
    if (bar) bar.classList.toggle('is-down', window.pageYOffset > 40);
  }
  function onSpaceClick(t) {
    if (t.hasAttribute('data-space-brand')) { spaceBrand = t.getAttribute('data-space-brand'); rerenderKeep(); return true; }
    if (t.hasAttribute('data-space-add')) {
      var ap = bySlug[t.getAttribute('data-space-add')];
      if (ap && ap.variants && ap.variants.length) location.hash = '#/p/' + encodeURIComponent(ap.slug);
      else if (ap && addToCart(ap, 0, 1) !== false) cartAdded(ap, 0, t);
      return true;
    }
    if (t.hasAttribute('data-space-peek')) {
      var hero = app.querySelector('.sp-hero');
      if (hero) window.scrollTo({ top: hero.getBoundingClientRect().bottom + window.pageYOffset - 70, behavior: reducedMotion() ? 'auto' : 'smooth' });
      return true;
    }
    return false;
  }
  function storeView(tab, body, q) {
    if (GLOW) {
      return '<div class="rgt-store rgt-store--glow">' + '<div class="rgt-fixedbar" aria-hidden="true">' + header({ q: q }) + '</div>' +
        glowHead(q) + '<div class="rgt-body">' + (tab === 'toko' && !SPACE ? trustStrip() : '') + body + (tab === 'toko' && SPACE ? trustStrip() : '') + '</div>' + glowNav() + '</div>';
    }
    return '<div class="rgt-store rgt-store--cover">' + '<div class="rgt-fixedbar" aria-hidden="true">' + header({ q: q }) + '</div>' +
      cover(q) + tabs(tab) + '<div class="rgt-body">' + (tab === 'toko' ? trustStrip() : '') + body + '</div></div>';
  }

  /* Pop-up video LIVE: melayang, bisa digeser, klik membuka link LIVE. */
  var livePop = null, liveKind = '', liveShown = true;
  function closedKey() { try { return sessionStorage.getItem('rgt_live_closed') || ''; } catch (e) { return ''; } }
  function removeLive() { if (livePop) livePop.remove(); livePop = null; liveKind = ''; clearInterval(thumbTimer); }

  // Geser pop-up. handle = elemen yang boleh ditarik; iframe dimatikan sementara agar tidak "menelan" gerakan.
  function makeDraggable(pop, handleSel, skipSel) {
    var sx, sy, ox, oy, dragging = false, moved = false;
    var frame = function () { return pop.querySelector('iframe'); };
    pop.addEventListener('dragstart', function (e) { e.preventDefault(); });
    pop.addEventListener('pointerdown', function (e) {
      if (skipSel && e.target.closest(skipSel)) return;
      if (handleSel && !e.target.closest(handleSel)) return;
      e.preventDefault();
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY;
      var r = pop.getBoundingClientRect(); ox = r.left; oy = r.top;
      if (frame()) frame().style.pointerEvents = 'none';
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
      if (!moved) return;
      var x = Math.min(Math.max(0, ox + dx), innerWidth - pop.offsetWidth);
      var y = Math.min(Math.max(0, oy + dy), innerHeight - pop.offsetHeight);
      pop.style.left = x + 'px'; pop.style.top = y + 'px'; pop.style.right = 'auto'; pop.style.bottom = 'auto'; pop.style.transform = 'none';
    });
    window.addEventListener('pointerup', function () {
      if (!dragging) return;
      dragging = false;
      if (frame()) frame().style.pointerEvents = '';
      setTimeout(function () { moved = false; }, 50);
    });
    return function () { return moved; };
  }

  function basePop(kind, closeId) {
    var pop = document.createElement('div');
    pop.className = 'rgt-livepop' + (kind === 'yt' ? ' rgt-livepop--yt' : '');
    pop.style.setProperty('--rgt-accent', getComputedStyle(app).getPropertyValue('--rgt-accent') || '#ee4d2d');
    pop.style.display = liveShown ? '' : 'none';
    pop.addEventListener('click', function (e) {
      if (!e.target.closest('.rgt-livepop-close')) return;
      e.stopPropagation();
      removeLive();
      try { sessionStorage.setItem('rgt_live_closed', closeId); } catch (err) { /* abaikan */ }
    });
    return pop;
  }

  /* Live per brand (video .mp4 + link): pop-up mengikuti brand produk/kategori yang sedang dibuka.
     Di halaman campuran (beranda, semua produk) brand berganti setiap kali halaman dibuka. */
  var liveBrandMap = (D.store && D.store.live_brands) || {};
  var liveChoices = [''].concat(Object.keys(liveBrandMap));
  var liveRot = 0;
  if (liveChoices.length > 1) {
    try { liveRot = (parseInt(sessionStorage.getItem('rgt_live_rot') || '0', 10) || 0) + 1; sessionStorage.setItem('rgt_live_rot', String(liveRot)); }
    catch (e) { liveRot = Math.floor(Math.random() * liveChoices.length); }
  }
  function liveFor(brand) {
    var b = brand && liveBrandMap[brand];
    return b && b.url ? { key: brand, url: b.url, video: b.video } : { key: '', url: D.store.live_url, video: D.store.live_video };
  }
  var liveSrc = liveFor('');

  // Brand halaman yang sedang dibuka: produk -> brand produk, kategori satu brand -> brand itu, selain itu null (campuran).
  function pageBrand(p0, parts) {
    if (p0 === 'p' && bySlug[parts[1]]) return bySlug[parts[1]].brand || '';
    if (p0 === 'kategori' && parts[1]) {
      var bs = {};
      products.forEach(function (p) { if (p.categories.indexOf(parts[1]) !== -1) bs[p.brand || ''] = 1; });
      var k = Object.keys(bs);
      if (k.length === 1) return k[0];
    }
    return null;
  }

  function applyLiveBrand(brand) {
    if (liveChoices.length < 2 || liveFull) return;
    var next = liveFor(brand === null ? liveChoices[liveRot % liveChoices.length] : brand);
    if (next.key === liveSrc.key) return;
    liveSrc = next;
    // Hanya pop-up video .mp4 yang diganti; YouTube Live yang sedang tayang tidak diganggu.
    if (liveKind === 'mp4' || (!livePop && !(D.live && D.live.source === 'youtube'))) {
      removeLive();
      mountLive();
      setLiveNow(liveSrc.url && liveSrc.video ? { kind: 'mp4' } : null);
    }
  }

  // Pop-up video .mp4 (bukan real-time).
  function mountLive() {
    var url = liveSrc.url;
    if (!url || closedKey() === 'mp4' || liveKind === 'mp4') return;
    removeLive();
    var pop = basePop('mp4', 'mp4');
    pop.innerHTML = '<span class="rgt-livepop-badge">LIVE</span>' +
      '<button type="button" class="rgt-livepop-close" aria-label="Tutup video live">&times;</button>' +
      '<button type="button" class="rgt-livepop-media" data-liveopen aria-label="Buka live">' +
      (liveSrc.video ? '<video src="' + esc(liveSrc.video) + '" autoplay muted loop playsinline preload="metadata"></video>' : '<span class="rgt-livepop-ph">' + I.bolt + '</span>') +
      '</button><button type="button" class="rgt-livepop-cta" data-liveopen="shop"><span class="rgt-bars"><i></i><i></i><i></i></span>Live &rsaquo;</button>';
    document.body.appendChild(pop);
    livePop = pop; liveKind = 'mp4';
    if (!liveShown) pop.style.display = 'none';
    bindPopOpen(pop, makeDraggable(pop, null, '.rgt-livepop-close, .rgt-livepop-cta'));
  }

  // Ketuk pop-up = buka live layar penuh ("shop" = langsung buka keranjang Live). Selesai menggeser tidak dihitung ketukan.
  function bindPopOpen(pop, wasMoved) {
    pop.addEventListener('click', function (e) {
      var t = e.target.closest('[data-liveopen]');
      if (!t || wasMoved()) return;
      e.preventDefault();
      openLiveFull({ sheet: t.getAttribute('data-liveopen') === 'shop' });
    });
  }

  // Pop-up YouTube Live real-time. Pemutar minimal 200x200 px sesuai ketentuan YouTube.
  // Pop-up kecil seukuran Shopee saat YouTube Live. Pemutar YouTube wajib minimal 200x200 px,
  // jadi pop-up kecil menampilkan cuplikan gambar live (diperbarui tiap menit);
  // video real-time bersuara diputar di layar penuh setelah pop-up diketuk.
  var thumbTimer = null;
  function liveThumb(id) {
    return 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/hqdefault_live.jpg?t=' + Math.floor(Date.now() / 60000);
  }
  function mountYouTube(st) {
    var key = 'yt:' + st.video_id;
    if (closedKey() === key || liveKind === key) return;
    removeLive();
    var pop = basePop('mp4', key);
    pop.classList.add('rgt-livepop--thumb');
    pop.innerHTML = '<span class="rgt-livepop-badge">LIVE</span>' +
      '<button type="button" class="rgt-livepop-close" aria-label="Tutup pop-up live">&times;</button>' +
      '<button type="button" class="rgt-livepop-media" data-liveopen aria-label="Tonton live: ' + esc(st.title || 'Live Reglow') + '">' +
      '<img src="' + liveThumb(st.video_id) + '" alt="" draggable="false"><span class="rgt-livepop-play" aria-hidden="true"></span></button>' +
      '<button type="button" class="rgt-livepop-cta" data-liveopen="shop"><span class="rgt-bars"><i></i><i></i><i></i></span>Live &rsaquo;</button>';
    document.body.appendChild(pop);
    livePop = pop; liveKind = key;
    if (!liveShown) pop.style.display = 'none';
    bindPopOpen(pop, makeDraggable(pop, null, '.rgt-livepop-close, .rgt-livepop-cta'));
    clearInterval(thumbTimer);
    thumbTimer = setInterval(function () {
      var im = livePop && liveKind === key && livePop.querySelector('.rgt-livepop-media img');
      if (im && !document.hidden) im.src = liveThumb(st.video_id);
    }, 60000);
  }

  /* ---------- Live layar penuh (tarik header ke bawah) ---------- */
  var liveNow = null; // { kind: 'yt', id, title } | { kind: 'mp4' } | null
  function setLiveNow(v) {
    var same = JSON.stringify(v) === JSON.stringify(liveNow);
    liveNow = v;
    if (!same) applyPullHint();
    // Masuk langsung lewat link #/live: buka Live begitu statusnya diketahui.
    if (liveNow && !liveFull && isLiveRoute()) openLiveFull();
  }
  function applyPullHint() {
    var hint = app.querySelector('[data-openlive]');
    var layer = app.querySelector('[data-cover-live]');
    if (hint) hint.hidden = !liveNow;
    if (!layer) return;
    layer.innerHTML = !liveNow ? '' : liveNow.kind === 'yt'
      ? '<img src="https://i.ytimg.com/vi/' + encodeURIComponent(liveNow.id) + '/hqdefault_live.jpg" alt="">'
      : (liveSrc.video ? '<video src="' + esc(liveSrc.video) + '" muted loop playsinline preload="none"></video>' : '');
  }

  /* ---------- Sesi Live: layar penuh + keranjang Live ---------- */
  var liveFull = null, liveFullReturn = null, livePinned = (D.live && D.live.pinned) || '';
  var liveCat = 'semua', liveQuery = '';

  function liveProducts() {
    return products.filter(function (p) { return p.live && hasPrice(p); }).sort(function (a, b) {
      return (a.live_order || 9999) - (b.live_order || 9999) || a.order - b.order;
    });
  }
  function liveFiltered() {
    return liveProducts().filter(function (p) {
      return (liveCat === 'semua' || p.categories.indexOf(liveCat) !== -1) && searchMatch(p, liveQuery.trim());
    });
  }
  function cartCount() { return cartLines().reduce(function (n, c) { return n + c.qty; }, 0); }

  // Ikon voucher kecil di samping harga (harga sudah termasuk voucher toko).
  var VCH = '<svg class="rgt-vch" viewBox="0 0 22 16" aria-hidden="true"><path d="M2 3.5A1.5 1.5 0 0 1 3.5 2h11A1.5 1.5 0 0 1 16 3.5v2a2 2 0 0 0 0 4v2a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 2 11.5v-2a2 2 0 0 0 0-4z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6 6.5h6M6 9h4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><circle cx="17" cy="11.5" r="4" fill="#26aa99"/><path d="M15.2 11.5l1.2 1.2 2.2-2.4" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function liveNo(p) { return liveProducts().map(function (x) { return x.slug; }).indexOf(p.slug) + 1; }
  // Kata kunci dari ulasan asli produk ini (mis. "Wajah Cerah"), paling sering disebut dulu.
  function liveKws(p, n) {
    var kw = ((reviewCounts[p.slug] || {}).kw) || {};
    return (D.review_keywords || []).filter(function (k) { return k.aspect && (kw[k.key] || 0) >= 2; })
      .sort(function (a, b) { return (kw[b.key] || 0) - (kw[a.key] || 0); }).slice(0, n).map(function (k) { return k.label; });
  }
  function livePrice(p) { return rp(showPrice(p, cardVariant(p))) + (pvActive(p, cardVariant(p)) ? VCH : ''); }
  function pinnedCard() {
    var p = livePinned && bySlug[livePinned];
    if (!p || !p.live) return '';
    var price = showPrice(p, cardVariant(p)), pct = discountPct(p, price, strikePrice(p, cardVariant(p)));
    var no = liveNo(p), kw = liveKws(p, 1)[0];
    return '<div class="rgt-lpin" data-lprod="' + esc(p.slug) + '" role="button" tabindex="0" aria-label="Produk yang sedang ditampilkan: ' + esc(p.name) + '">' +
      '<span class="rgt-lpin-img"><img src="' + esc(img(p)) + '" alt="">' + (no ? '<i>' + no + '</i>' : '') + (pct ? '<em>-' + pct + '%</em>' : '') + '</span>' +
      '<span class="rgt-lpin-kw">' + esc(kw || p.name) + '</span>' +
      '<span class="rgt-lpin-price">' + livePrice(p) + '</span>' +
      '<button type="button" class="rgt-lpin-buy" data-lquick="' + esc(p.slug) + '" data-mode="buy">Beli</button></div>';
  }

  function liveRow(p, i) {
    var price = showPrice(p, cardVariant(p)), orig = strikePrice(p, cardVariant(p)), pct = discountPct(p, price, orig);
    var on = p.slug === livePinned, href = '#/p/' + encodeURIComponent(p.slug);
    var meta = [];
    if (p.rating) meta.push('<span class="rgt-star">★</span>' + Number(p.rating).toFixed(1).replace('.', ','));
    if (p.sold) meta.push(shortNum(p.sold) + ' Terjual');
    liveKws(p, 2).forEach(function (k) { meta.push('<span class="rgt-lrow-kw">' + esc(k) + '</span>'); });
    var promo = (p.badges || []).filter(function (b) { return !/mall|ori/i.test(b); })[0];
    var tag = flashActive(p)
      ? '<span class="rgt-lfs"><b>' + I.bolt + 'FLASH SALE</b><span data-lfs="' + p.flash_end + '">' + countdownText(p.flash_end) + '</span></span>'
      : promo ? '<span class="rgt-lrow-promo">' + esc(promo) + '</span>' : '';
    return '<li class="rgt-lrow' + (on ? ' is-pinned' : '') + '">' +
      '<div class="rgt-lrow-img"><a href="' + href + '" data-lprod="' + esc(p.slug) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(img(p)) + '" alt="" loading="lazy"></a><i>' + (i + 1) + '</i>' +
      (pct ? '<em>-' + pct + '%</em>' : '') +
      (on ? '<span class="rgt-lrow-on"><span class="rgt-bars"><i></i><i></i><i></i></span>Tampil</span>'
        : '<button type="button" class="rgt-lrow-ask" data-open-chat="' + esc(p.slug) + '" aria-label="Tanya penjual tentang ' + esc(p.name) + '">' + I.chat + 'Tanya</button>') + '</div>' +
      '<div class="rgt-lrow-info"><a href="' + href + '" data-lprod="' + esc(p.slug) + '" class="rgt-lrow-name">' + esc(p.name) + '</a>' +
      (tag ? '<div class="rgt-lrow-badges">' + tag + '</div>' : '') +
      (meta.length ? '<div class="rgt-lrow-meta">' + meta.join('<i>|</i>') + '</div>' : '') +
      '<div class="rgt-lrow-foot"><div class="rgt-lrow-price">' + (orig ? '<s>' + rp(orig) + '</s>' : '') + '<b>' + livePrice(p) + '</b></div>' +
      '<button type="button" class="rgt-lrow-cart" data-lquick="' + esc(p.slug) + '" data-mode="cart" aria-label="Masukkan keranjang: ' + esc(p.name) + '">' + I.cart + '</button>' +
      '<button type="button" class="rgt-lrow-buy" data-lquick="' + esc(p.slug) + '" data-mode="buy">Beli Sekarang</button></div></div></li>';
  }

  // Flash sale produk yang di-pin dari server (diatur di dashboard Sesi Live): berlaku tanpa memuat ulang halaman.
  function applyLiveFlash(f) {
    var p = f && bySlug[f.slug];
    if (p) {
      if (p.flash_price === f.price && p.flash_end === f.end) return;
      p.flash_price = f.price; p.flash_end = f.end;
    } else {
      p = livePinned && bySlug[livePinned];
      if (!p || !flashActive(p)) return;
      p.flash_price = 0; p.flash_end = '';
    }
    refreshLiveProducts();
  }
  function refreshLiveProducts() {
    if (!liveFull) return;
    var w = liveFull.querySelector('[data-lpinwrap]');
    if (w) w.innerHTML = pinnedCard();
    var l = liveFull.querySelector('[data-llist]');
    if (l) l.innerHTML = liveListInner();
  }
  // Hitung mundur flash sale di keranjang Live; saat habis, harga kembali normal.
  var lfsTimer = null;
  function tickLiveFlash() {
    clearInterval(lfsTimer);
    lfsTimer = setInterval(function () {
      if (!liveFull) { clearInterval(lfsTimer); return; }
      var ended = false;
      Array.prototype.forEach.call(liveFull.querySelectorAll('[data-lfs]'), function (el) {
        var end = Number(el.getAttribute('data-lfs'));
        if (end <= now()) ended = true; else el.textContent = countdownText(end);
      });
      if (ended) {
        products.forEach(function (p) { if (p.flash_price > 0 && p.flash_end && p.flash_end <= now()) { p.flash_price = 0; p.flash_end = ''; } });
        refreshLiveProducts();
      }
    }, 1000);
  }

  function liveSheetHtml() {
    var s = D.store, label = (D.badge_all || '').trim();
    var list = liveProducts();
    var cats = [['semua', 'Semua']];
    (D.categories || []).forEach(function (c) {
      if (list.some(function (p) { return p.categories.indexOf(c.slug) !== -1; })) cats.push([c.slug, c.name]);
    });
    var meta = [];
    if (s.rating) meta.push('<span class="rgt-star">★</span>' + esc(s.rating));
    if (s.followers) meta.push(esc(s.followers) + ' Pengikut');
    var vouchers = shipVouchers().concat(shopVouchers()).map(function (v) {
      var on = claimed.indexOf(v.code) !== -1;
      var side = isShip(v) ? '<span class="rgt-lvch-side"><b>GRATIS<br>ONGKIR</b></span>'
        : '<span class="rgt-lvch-side is-shop">' + (s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : '<b>' + esc((s.name || 'R').charAt(0)) + '</b>') + '<small>' + esc((s.name || '').split(' ')[0]) + '</small></span>';
      return '<div class="rgt-lvch' + (isShip(v) ? ' is-ship' : '') + '">' + side +
        '<span class="rgt-lvch-txt"><b>' + esc(v.label) + '</b><small>' + (v.min ? 'Min. belanja ' + rp(v.min) : (v.type === 'ongkir_cod' ? 'Bayar COD' : v.type === 'ongkir_tf' ? 'Bayar transfer' : 'Min. belanja Rp0')) + '</small></span>' +
        '<button type="button" data-lclaim="' + esc(v.code) + '"' + (on ? ' disabled' : '') + '>' + (on ? 'Dipakai' : 'Pakai') + '</button></div>';
    }).join('');
    return '<div class="rgt-lsheet-head">' +
      '<a class="rgt-lsheet-store" href="#/" data-lgo><b>' + esc(s.name) + '</b>' + (label ? '<em>' + esc(label).replace(/\s*\|\s*/, '<span>') + (/\|/.test(label) ? '</span>' : '') + '</em>' : '') + I.chev + '<small>' + meta.join(' | ') + '</small></a>' +
      '<button type="button" class="rgt-lsheet-ic" data-lsearch aria-label="Cari produk Live">' + I.search + '</button>' +
      '<a class="rgt-lsheet-ic rgt-lsheet-cart" href="#/keranjang" data-lgo aria-label="Keranjang">' + I.cart + '<span data-lcartcount>' + (cartCount() || '') + '</span></a>' +
      '<button type="button" class="rgt-lsheet-ic" data-lsheetclose aria-label="Tutup keranjang Live">&times;</button></div>' +
      '<div class="rgt-lsheet-search" hidden><input type="search" placeholder="Cari produk di Live" aria-label="Cari produk di Live" value="' + esc(liveQuery) + '"></div>' +
      (vouchers ? '<div class="rgt-lvchs">' + vouchers + '</div>' : '') +
      '<div class="rgt-lcats" role="tablist">' + cats.map(function (c) {
        return '<button type="button" role="tab" aria-selected="' + (liveCat === c[0]) + '" data-lcat="' + esc(c[0]) + '">' + esc(c[1]) + '</button>';
      }).join('') + '</div>' +
      '<ul class="rgt-llist" data-llist>' + liveListInner() + '</ul>';
  }
  function liveListInner() {
    var list = liveFiltered();
    return list.length ? list.map(liveRow).join('') : '<li class="rgt-lempty">' + (liveProducts().length ? 'Produk tidak ditemukan.' : 'Belum ada produk yang diatur untuk sesi Live.') + '</li>';
  }

  function openLiveFull(opts) {
    if (!liveNow) return;
    if (liveFull) { if (opts && opts.sheet) openLiveSheet(); return; }
    var media = liveNow.kind === 'yt'
      ? '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(liveNow.id) + '?autoplay=1&mute=0&playsinline=1&rel=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '" title="' + esc(liveNow.title || 'Live') +
        '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>'
      : '<video src="' + esc(liveSrc.video) + '" autoplay loop playsinline></video>';
    liveFullReturn = document.activeElement;
    // Chat YouTube Live (embed resmi; embed_domain harus sama dengan domain situs).
    var chat = liveNow.kind === 'yt' && D.live && D.live.chat;
    var chatHtml = chat ? '<div class="rgt-liveful-chat" id="rgt-livechat"><iframe src="https://www.youtube.com/live_chat?v=' + encodeURIComponent(liveNow.id) +
      '&embed_domain=' + encodeURIComponent(location.hostname) + '&dark_theme=1" title="Chat live YouTube" loading="lazy"></iframe></div>' : '';
    var n = liveProducts().length;
    var el = document.createElement('div');
    // Chat disembunyikan dulu agar video lega; buka lewat tombol Chat.
    el.className = 'rgt-liveful' + (chat ? ' has-chat chat-off' : '');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Live ' + (D.store.name || ''));
    el.style.setProperty('--rgt-accent', getComputedStyle(app).getPropertyValue('--rgt-accent') || '#ee4d2d');
    var logo = D.store.logo ? '<img src="' + esc(D.store.logo) + '" alt="">' : '<span>' + esc((D.store.name || 'R').charAt(0)) + '</span>';
    var web = !!(D.live && D.live.web);
    if (web) el.classList.add('has-web');
    // Tata letak mengikuti Shopee Live: judul + toko di atas, produk tampil kiri atas, voucher kanan atas,
    // komentar kiri bawah, chip pintasan, lalu bar bawah (tas, komentar, lainnya, bagikan, suka).
    var title = (liveNow.kind === 'yt' && liveNow.title) ? liveNow.title : (D.store.name || 'Live');
    var maxV = shopVouchers().reduce(function (m, v) { return Math.max(m, v.type === 'persen' ? (v.max || 0) : v.value); }, 0);
    var ship = shipVouchers().length;
    el.innerHTML = '<div class="rgt-liveful-media">' + media + '</div>' + chatHtml +
      '<div class="rgt-ls-top">' +
        '<div class="rgt-ls-title"><b>' + esc(title) + '</b><button type="button" class="rgt-liveful-x" aria-label="Tutup live">&times;</button></div>' +
        '<div class="rgt-ls-store"><span class="rgt-liveful-logo">' + logo + '</span><span class="rgt-ls-name">' + esc(D.store.name || '') + '</span>' +
          (web ? '<span class="rgt-lviewers" hidden aria-label="Jumlah penonton di website">' + I.users + '<b>0</b></span>' : '') +
          '<button type="button" class="rgt-ls-follow' + (followed ? ' on' : '') + '" data-lfollow aria-pressed="' + followed + '">' + (followed ? '<span class="rgt-bars"><i></i><i></i><i></i></span>Mengikuti' : '+ Ikuti') + '</button></div>' +
      '</div>' +
      (maxV ? '<button type="button" class="rgt-ls-vbadge" data-lsheetopen aria-label="Lihat voucher live"><span>LIVE</span><b>Diskon s.d.<br><strong>' + esc(rbShort(maxV)) + '</strong></b></button>' : '') +
      '<div class="rgt-liveful-pin" data-lpinwrap>' + pinnedCard() + '</div>' +
      (web ? '<ul class="rgt-lcom" aria-live="polite" aria-label="Komentar live"><li class="is-sys">' + I.bolt + 'Selamat datang di Live ' + esc((D.store.name || 'Reglow').split(' ')[0]) + '!</li></ul>' : '') +
      '<div class="rgt-ls-chips">' +
        '<button type="button" data-lsheetopen>' + I.ticket + 'Live Voucher</button>' +
        '<a href="#/" data-lgo>' + esc((D.store.name || 'Reglow').split(' ')[0]) + ' Official</a>' +
        (ship ? '<button type="button" data-lsheetopen>' + I.truck + 'Gratis Ongkir</button>' : '') +
        (chat ? '<button type="button" class="rgt-liveful-chatbtn" aria-controls="rgt-livechat" aria-pressed="false">' + I.chat + 'Chat YouTube</button>' : '') +
      '</div>' +
      '<div class="rgt-liveful-foot">' +
      '<button type="button" class="rgt-lbag" data-lsheetopen aria-label="Keranjang Live, ' + n + ' produk">' + I.bag + '<span>' + n + '</span></button>' +
      (web ? '<form class="rgt-lcom-form" novalidate><label class="rgt-sr" for="rgt-lcom-in">Tulis komentar</label>' +
        '<input id="rgt-lcom-in" type="text" maxlength="150" autocomplete="off" enterkeyhint="send" placeholder="Beri Komentar…">' +
        '<input type="text" name="website" tabindex="-1" autocomplete="off" class="rgt-hp" aria-hidden="true">' +
        '<button type="submit" aria-label="Kirim komentar">' + I.send + '</button></form>'
        : '<button type="button" class="rgt-liveful-prod" data-lsheetopen>Belanja di Live</button>') +
      '<button type="button" class="rgt-ls-ic" data-lmore aria-label="Lainnya" aria-expanded="false">' + I.dots + '</button>' +
      '<button type="button" class="rgt-ls-ic" data-lshare aria-label="Bagikan live">' + I.share + '</button>' +
      '<button type="button" class="rgt-ls-ic rgt-ls-like" data-llike aria-label="Suka">' + I.heart + '</button></div>' +
      '<div class="rgt-ls-menu" hidden>' +
        '<a href="#/keranjang" data-lgo>' + I.cart + 'Keranjang belanja <span data-lcartcount>' + (cartCount() || '') + '</span></a>' +
        (liveSrc.url ? '<a href="' + esc(liveSrc.url) + '" target="_blank" rel="noopener">' + I.bolt + 'Tonton di Shopee Live</a>' : '') +
        '<button type="button" data-open-chat>' + I.chat + 'Chat penjual</button>' +
      '</div>' +
      '<div class="rgt-lsheet" role="dialog" aria-label="Keranjang Live" aria-hidden="true"></div>' +
      '<div class="rgt-qsheet" role="dialog" aria-label="Pilih varian dan jumlah" aria-hidden="true"></div>' +
      (web ? '<div class="rgt-qsheet rgt-lname" role="dialog" aria-label="Nama untuk komentar" aria-hidden="true"><button type="button" class="rgt-q-x" data-lnameclose aria-label="Tutup">&times;</button>' +
        '<form class="rgt-lname-form"><label for="rgt-lname-in"><b>Nama kamu di komentar</b><small>Tampil di samping komentarmu. Jangan pakai nama lengkap atau nomor HP.</small></label>' +
        '<input id="rgt-lname-in" type="text" maxlength="24" autocomplete="nickname" placeholder="mis. Dina" required><button type="submit" class="rgt-q-buy">Lanjut kirim</button></form></div>' : '');
    document.body.appendChild(el);
    document.documentElement.classList.add('rgt-noscroll');
    liveFull = el;
    track('ViewLive', { content_category: 'Live', _source: liveNow.kind || '' });
    if (livePop) livePop.style.visibility = 'hidden';
    bindLiveFull(el);
    liveSound(el);
    el.querySelector('.rgt-liveful-x').focus();
    requestAnimationFrame(function () { el.classList.add('is-in'); });
    if (opts && opts.sheet) openLiveSheet();
    tickLiveFlash();
    if (web) startComments(el); else pollPin();
    // Live = halaman sendiri (#/live) seperti halaman produk: tombol kembali HP menutup Live dan kembali
    // ke halaman sebelumnya, bukan menutup website.
    if (!isLiveRoute()) location.hash = '#/live';
  }
  function isLiveRoute() { return (location.hash || '').replace(/^#\/?/, '').split(/[/?]/)[0] === 'live'; }
  // Tutup Live oleh pembeli (tombol x / Esc): kembali di riwayat bila Live dibuka dari halaman toko,
  // atau ke halaman depan toko bila pembeli masuk langsung lewat link Live.
  function exitLive() {
    if (!isLiveRoute()) { closeLiveFull(); return; }
    if (navCount > 0) history.back();
    else location.replace(location.pathname + location.search + '#/');
  }

  /* ---------- Komentar website (seperti Shopee Live) ---------- */
  var comTimer = null, beatTimer = null, comLast = 0, comBusy = false, comPending = '';
  function viewerId() {
    var id = store.get('rgt_vid');
    if (!id) { id = (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)); store.set('rgt_vid', id); }
    return id;
  }
  function renderComments(list) {
    var ul = liveFull && liveFull.querySelector('.rgt-lcom');
    if (!ul) return;
    var fresh = list.filter(function (m) { return m.id > comLast; });
    var wipe = function () { Array.prototype.slice.call(ul.querySelectorAll('li:not(.is-sys)')).forEach(function (x) { x.remove(); }); comLast = 0; };
    if (!fresh.length && list.length && comLast && list[list.length - 1].id < comLast) { wipe(); fresh = list; } // chat dikosongkan host
    if (!list.length && comLast) { wipe(); return; }
    if (!fresh.length) return;
    var atBottom = ul.scrollHeight - ul.scrollTop - ul.clientHeight < 40;
    fresh.forEach(function (m) {
      var li = document.createElement('li');
      li.className = m.h ? 'is-host' : '';
      li.innerHTML = '<b>' + esc(m.n) + (m.h ? ' <i>Host</i>' : '') + '</b> ' + esc(m.x);
      ul.appendChild(li);
      comLast = Math.max(comLast, m.id);
    });
    while (ul.children.length > 40) ul.removeChild(ul.firstChild);
    if (atBottom) ul.scrollTop = ul.scrollHeight;
  }
  function pullComments() {
    if (!liveFull) return;
    var src = D.live.feed ? D.live.feed + '?t=' + Date.now() : '';
    var get = function (u) { return fetch(u, { credentials: 'omit', cache: 'no-store' }).then(function (r) { if (!r.ok) throw r; return r.json(); }); };
    (src ? get(src).catch(function () { return get(D.live.chat_api); }) : get(D.live.chat_api)).then(function (d) {
      if (!d) return;
      renderComments(d.m || []);
      if (typeof d.pinned === 'string') setPinned(d.pinned);
      if ('flash' in d) applyLiveFlash(d.flash);
      var vw = liveFull && liveFull.querySelector('.rgt-lviewers');
      if (vw && d.v > 0) { vw.hidden = false; vw.querySelector('b').textContent = shortNum(d.v); }
    }).catch(function () { /* coba lagi */ }).then(function () {
      clearTimeout(comTimer);
      if (liveFull) comTimer = setTimeout(pullComments, document.hidden ? 10000 : 3000);
    });
  }
  function beat() {
    if (!liveFull) return;
    var fd = new FormData(); fd.append('id', viewerId());
    fetch(D.live.viewer, { method: 'POST', body: fd, credentials: 'omit' }).catch(function () { /* abaikan */ });
    beatTimer = setTimeout(beat, 45000);
  }
  function sendComment(text) {
    var name = store.get('rgt_chat_name');
    if (!name) { comPending = text; openNameSheet(); return; }
    if (comBusy) return;
    comBusy = true;
    var form = liveFull.querySelector('.rgt-lcom-form');
    fetch(D.live.chat_api, {
      method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name, text: text, website: form.querySelector('.rgt-hp').value })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (res) {
      if (!res.ok) { toast((res.j && res.j.message) || 'Komentar gagal dikirim.'); return; }
      form.querySelector('#rgt-lcom-in').value = '';
      pullComments();
    }).catch(function () { toast('Komentar gagal dikirim. Cek koneksi.'); }).then(function () { comBusy = false; });
  }
  function openNameSheet() {
    liveFull.classList.add('name-on');
    liveFull.querySelector('.rgt-lname').setAttribute('aria-hidden', 'false');
    liveFull.querySelector('#rgt-lname-in').focus();
  }
  function closeNameSheet() {
    if (!liveFull) return;
    liveFull.classList.remove('name-on');
    liveFull.querySelector('.rgt-lname').setAttribute('aria-hidden', 'true');
  }
  function startComments(el) {
    comLast = 0;
    el.querySelector('.rgt-lcom-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = this.querySelector('#rgt-lcom-in').value.trim();
      if (t) sendComment(t);
    });
    el.querySelector('.rgt-lname-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var n = this.querySelector('input').value.trim();
      if (n.length < 2) { toast('Nama minimal 2 huruf.'); return; }
      store.set('rgt_chat_name', n.slice(0, 24));
      closeNameSheet();
      if (comPending) { var t = comPending; comPending = ''; sendComment(t); }
    });
    el.querySelector('[data-lnameclose]').addEventListener('click', closeNameSheet);
    pullComments();
    beat();
  }

  // Layar penuh dibuka dari ketukan pengunjung, jadi suara boleh dinyalakan.
  // YouTube: kirim perintah unMute + playVideo ke player (IFrame API lewat postMessage).
  // Bila browser tetap menolak (mis. sebagian iPhone), YouTube menampilkan tombol suara sendiri.
  function liveSound(el) {
    var v = el.querySelector('.rgt-liveful-media video');
    if (v) {
      v.muted = false;
      var pr = v.play();
      if (pr && pr.catch) pr.catch(function () { v.muted = true; v.play(); });
      return;
    }
    var f = el.querySelector('.rgt-liveful-media iframe');
    if (!f) return;
    function cmd(func) {
      try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: [] }), '*'); } catch (e) { /* abaikan */ }
    }
    function kick() { cmd('unMute'); cmd('playVideo'); }
    f.addEventListener('load', function () {
      try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); } catch (e) { /* abaikan */ }
      [300, 1000, 2500].forEach(function (t) { setTimeout(kick, t); });
    });
  }

  function openLiveSheet() {
    if (!liveFull) return;
    var sh = liveFull.querySelector('.rgt-lsheet');
    sh.innerHTML = liveSheetHtml();
    sh.setAttribute('aria-hidden', 'false');
    liveFull.classList.add('sheet-on');
    var c = sh.querySelector('[data-lsheetclose]');
    if (c) c.focus();
  }
  function closeLiveSheet() {
    if (!liveFull) return;
    liveFull.classList.remove('sheet-on');
    liveFull.querySelector('.rgt-lsheet').setAttribute('aria-hidden', 'true');
  }

  var quick = { slug: '', variant: 0, qty: 1, mode: 'cart' };
  function openQuick(slug, mode) {
    var p = bySlug[slug];
    if (!p || !liveFull) return;
    quick = { slug: slug, variant: firstVariant(p), qty: 1, mode: mode };
    renderQuick();
    liveFull.classList.add('quick-on');
    liveFull.querySelector('.rgt-qsheet').setAttribute('aria-hidden', 'false');
  }
  function renderQuick() {
    var p = bySlug[quick.slug];
    var price = showPrice(p, quick.variant), orig = strikePrice(p, quick.variant);
    var vs = p.variants && p.variants.length ? '<div class="rgt-q-label">Varian</div><div class="rgt-q-vars">' + p.variants.map(function (v, i) {
      if (v.stock === 0) return ''; // varian habis tidak ditampilkan
      return '<button type="button" data-qvar="' + i + '" aria-pressed="' + (i === quick.variant) + '">' + esc(v.name) + '</button>';
    }).join('') + '</div>' : '';
    var max = maxQty(p, quick.variant);
    liveFull.querySelector('.rgt-qsheet').innerHTML =
      '<button type="button" class="rgt-q-x" data-qclose aria-label="Tutup">&times;</button>' +
      '<div class="rgt-q-top"><img src="' + esc(img(p)) + '" alt=""><div><b class="rgt-q-price">' + rp(price) + '</b>' + (orig ? ' <s>' + rp(orig) + '</s>' : '') + voucherNote(p, quick.variant) +
      stockLabel(p, quick.variant) + '<p>' + esc(p.name) + '</p></div></div>' + vs +
      '<div class="rgt-q-row"><span class="rgt-q-label">Jumlah</span><div class="rgt-qty"><button type="button" data-qq="-1" aria-label="Kurangi"' + (quick.qty <= 1 ? ' disabled' : '') + '>−</button><span>' + quick.qty +
      '</span><button type="button" data-qq="1" aria-label="Tambah"' + (quick.qty >= max ? ' disabled' : '') + '>+</button></div></div>' +
      '<div class="rgt-q-actions"><button type="button" class="rgt-q-cart" data-qgo="cart">' + I.cart + 'Masukkan Keranjang</button>' +
      '<button type="button" class="rgt-q-buy" data-qgo="buy">Beli Sekarang</button></div>';
    var go = liveFull.querySelector('[data-qgo="' + quick.mode + '"]');
    if (go) go.focus();
  }
  function closeQuick() {
    if (!liveFull) return;
    liveFull.classList.remove('quick-on');
    liveFull.querySelector('.rgt-qsheet').setAttribute('aria-hidden', 'true');
  }
  function refreshLiveCounts() {
    if (!liveFull) return;
    var n = cartCount();
    Array.prototype.forEach.call(liveFull.querySelectorAll('[data-lcartcount]'), function (x) { x.textContent = n || ''; });
  }

  // Tutup layar penuh tapi biarkan pop-up kecil tetap jalan (mis. saat membuka produk/keranjang).
  function minimizeLive() { closeLiveFull(); }

  function bindLiveFull(el) {
    el.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.rgt-liveful-x')) { exitLive(); return; }
      var menu = el.querySelector('.rgt-ls-menu'), mb = el.querySelector('[data-lmore]');
      if (t.closest('[data-lmore]')) { popIcon(t.closest('[data-lmore]')); menu.hidden = !menu.hidden; mb.setAttribute('aria-expanded', String(!menu.hidden)); return; }
      if (!menu.hidden && !t.closest('.rgt-ls-menu')) { menu.hidden = true; mb.setAttribute('aria-expanded', 'false'); }
      var fb = t.closest('[data-lfollow]');
      if (fb) {
        followed = !followed; store.set('rgt_follow', followed);
        fb.classList.toggle('on', followed); fb.setAttribute('aria-pressed', String(followed));
        fb.innerHTML = followed ? '<span class="rgt-bars"><i></i><i></i><i></i></span>Mengikuti' : '+ Ikuti';
        toast(followed ? 'Kamu mengikuti toko ini' : 'Berhenti mengikuti');
        return;
      }
      if (t.closest('[data-lshare]')) {
        popIcon(t.closest('[data-lshare]'));
        var url = location.href.split('#')[0] + '#/';
        var title = (D.store.name || 'Reglow') + ' sedang LIVE';
        if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () { /* dibatalkan */ }); }
        else if (navigator.clipboard) { navigator.clipboard.writeText(url).then(function () { toast('Link live disalin'); }); }
        return;
      }
      var lk = t.closest('[data-llike]');
      if (lk) { popIcon(lk); lk.classList.add('is-on'); floatHeart(el, lk); if (Math.random() < .6) setTimeout(function () { if (liveFull) floatHeart(el, lk); }, 120); return; }
      var cb = t.closest('.rgt-liveful-chatbtn');
      if (cb) { var off = el.classList.toggle('chat-off'); cb.setAttribute('aria-pressed', String(!off)); return; }
      if (t.closest('[data-lsheetopen]')) { openLiveSheet(); return; }
      if (t.closest('[data-lsheetclose]')) { closeLiveSheet(); return; }
      if (t.closest('[data-qclose]')) { closeQuick(); return; }
      var lq = t.closest('[data-lquick]');
      if (lq) { e.preventDefault(); e.stopPropagation(); openQuick(lq.getAttribute('data-lquick'), lq.getAttribute('data-mode')); return; }
      var lp = t.closest('[data-lprod]');
      if (lp) { e.preventDefault(); var slug = lp.getAttribute('data-lprod'); minimizeLive(); location.hash = '#/p/' + encodeURIComponent(slug); return; }
      if (t.closest('[data-lgo]')) { minimizeLive(); return; }
      if (t.closest('[data-lsearch]')) {
        var box = el.querySelector('.rgt-lsheet-search');
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector('input').focus();
        return;
      }
      var cat = t.closest('[data-lcat]');
      if (cat) {
        liveCat = cat.getAttribute('data-lcat');
        Array.prototype.forEach.call(el.querySelectorAll('[data-lcat]'), function (b) { b.setAttribute('aria-selected', String(b === cat)); });
        el.querySelector('[data-llist]').innerHTML = liveListInner();
        return;
      }
      var cl = t.closest('[data-lclaim]');
      if (cl) {
        var code = cl.getAttribute('data-lclaim');
        if (claimed.indexOf(code) === -1) { claimed.push(code); store.set('rgt_claimed', claimed); }
        cl.disabled = true; cl.textContent = 'Diklaim';
        toast('Voucher diklaim. Otomatis dipakai saat checkout.');
        return;
      }
      var qv = t.closest('[data-qvar]');
      if (qv) { quick.variant = +qv.getAttribute('data-qvar'); quick.qty = Math.min(quick.qty, maxQty(bySlug[quick.slug], quick.variant)); renderQuick(); return; }
      var qq = t.closest('[data-qq]');
      if (qq) { quick.qty = Math.max(1, Math.min(maxQty(bySlug[quick.slug], quick.variant), quick.qty + (+qq.getAttribute('data-qq')))); renderQuick(); return; }
      var go = t.closest('[data-qgo]');
      if (go) {
        var p = bySlug[quick.slug];
        if (go.getAttribute('data-qgo') === 'buy') {
          var vv = p.variants && p.variants[quick.variant];
          checkout([{ slug: p.slug, variant: quick.variant, vname: vv ? vv.name : '', qty: quick.qty, on: true }], true);
          return;
        }
        if (addToCart(p, quick.variant, quick.qty) !== false) {
          var qv = quick.variant;
          closeQuick(); refreshLiveCounts(); cartAdded(p, qv, go);
        }
      }
    });
    el.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.rgt-lpin')) { e.preventDefault(); e.target.click(); }
    });
    var input = el.querySelector('.rgt-lsheet');
    input.addEventListener('input', function (e) {
      if (!e.target.matches('.rgt-lsheet-search input')) return;
      liveQuery = e.target.value;
      el.querySelector('[data-llist]').innerHTML = liveListInner();
    });
  }

  // Hati melayang saat menekan Suka (hanya efek di layar, tidak dihitung).
  // Ikon bar bawah Live memantul saat diketuk (bisa diketuk berkali-kali).
  function popIcon(btn) {
    btn.classList.remove('is-pop');
    void btn.offsetWidth;
    btn.classList.add('is-pop');
  }
  function floatHeart(el, btn) {
    var r = btn.getBoundingClientRect(), box = el.getBoundingClientRect();
    var h = document.createElement('span');
    h.className = 'rgt-heart';
    h.innerHTML = I.heart;
    h.style.left = (r.left - box.left + r.width / 2 - 12) + 'px';
    h.style.top = (r.top - box.top - 10) + 'px';
    h.style.setProperty('--dx', (Math.random() * 40 - 20).toFixed(0) + 'px');
    h.style.color = ['#ff4d6d', '#ff8fab', '#ffb703', '#ee4d2d'][Math.floor(Math.random() * 4)];
    el.appendChild(h);
    setTimeout(function () { h.remove(); }, 1400);
  }

  function setPinned(slug) {
    if (slug === livePinned) return;
    livePinned = slug || '';
    refreshLiveProducts();
  }
  // Selama layar live terbuka: cek produk yang di-pin host tiap 20 detik.
  var pinTimer = null;
  function pollPin() {
    clearTimeout(pinTimer);
    if (!liveFull || !D.live || !D.live.endpoint) return;
    pinTimer = setTimeout(function () {
      fetch(D.live.endpoint, { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (st) {
        if (st && typeof st.pinned === 'string') { setPinned(st.pinned); applyLiveFlash(st.flash || null); }
      }).catch(function () { /* coba lagi */ }).then(pollPin);
    }, 20000);
  }

  function closeLiveFull() {
    if (!liveFull) return;
    clearTimeout(pinTimer); clearTimeout(comTimer); clearTimeout(beatTimer); clearInterval(lfsTimer);
    liveFull.remove(); liveFull = null;
    document.documentElement.classList.remove('rgt-noscroll');
    if (livePop) livePop.style.visibility = '';
    if (liveFullReturn && liveFullReturn.focus && document.body.contains(liveFullReturn)) liveFullReturn.focus();
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !liveFull) return;
    if (liveFull.classList.contains('name-on')) closeNameSheet();
    else if (liveFull.classList.contains('quick-on')) closeQuick();
    else if (liveFull.classList.contains('sheet-on')) closeLiveSheet();
    else exitLive();
  });

  // Tarik header ke bawah (saat halaman di paling atas) untuk membuka Live.
  (function pullToLive() {
    var y0 = null, pull = 0, cov = null;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    app.addEventListener('touchstart', function (e) {
      cov = e.target.closest('[data-cover]');
      if (!cov || !liveNow || window.pageYOffset > 0 || e.touches.length > 1) { cov = null; return; }
      y0 = e.touches[0].clientY; pull = 0;
      var v = cov.querySelector('[data-cover-live] video');
      if (v) { try { v.play(); } catch (err) { /* abaikan */ } }
    }, { passive: true });
    app.addEventListener('touchmove', function (e) {
      if (!cov || y0 === null) return;
      var dy = e.touches[0].clientY - y0;
      if (dy <= 0) { pull = 0; cov.style.removeProperty('--pull'); return; }
      e.preventDefault();
      pull = Math.min(dy * 0.55, 240);
      cov.classList.add('is-pulling');
      cov.style.setProperty('--pull', pull + 'px');
      cov.style.setProperty('--pull-p', Math.min(1, pull / 140).toFixed(2));
    }, { passive: false });
    function end() {
      if (!cov) return;
      var c = cov, open = pull > 110;
      cov = null; y0 = null; pull = 0;
      c.classList.remove('is-pulling');
      c.style.removeProperty('--pull'); c.style.removeProperty('--pull-p');
      if (open) reduce ? openLiveFull() : setTimeout(openLiveFull, 120);
    }
    app.addEventListener('touchend', end);
    app.addEventListener('touchcancel', end);
  })();

  // Cek status YouTube Live tiap 60 detik (hanya saat tab terlihat).
  function pollLive() {
    if (document.hidden) { setTimeout(pollLive, 60000); return; }
    fetch(D.live.endpoint, { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (st) {
      if (st && typeof st.pinned === 'string') setPinned(st.pinned);
      if (st && st.live && st.video_id) { mountYouTube(st); setLiveNow({ kind: 'yt', id: st.video_id, title: st.title || '' }); }
      else if (D.live.offline === 'video') { mountLive(); setLiveNow(liveSrc.video ? { kind: 'mp4' } : null); }
      else { removeLive(); setLiveNow(null); }
    }).catch(function () { /* coba lagi nanti */ }).then(function () { setTimeout(pollLive, 60000); });
  }
  function startLive() {
    if (D.live && D.live.source === 'youtube' && D.live.endpoint) pollLive();
    else { mountLive(); setLiveNow(liveSrc.url && liveSrc.video ? { kind: 'mp4' } : null); }
  }
  function setLiveShown(on) { liveShown = on; if (livePop) livePop.style.display = on ? '' : 'none'; }


  /* ---------- detail produk ---------- */
  var detailState = { variant: 0, qty: 1 };

  /* ---------- halaman produk (tata letak ala marketplace) ---------- */
  function pvActive(p, variantIdx) { return voucherCut(unitPrice(p, variantIdx)) > 0; }
  function untilMs(v) {
    if (!v || !v.until) return 0;
    var t = Date.parse(String(v.until).length <= 10 ? v.until + 'T23:59:59+07:00' : v.until);
    return isNaN(t) ? 0 : t;
  }
  // "Diskon Spesial": total hemat (harga coret + voucher) dengan hitung mundur 15 menit per produk.
  // Waktunya disimpan di browser; setelah habis, hitung mundur baru dimulai saat halaman digambar ulang.
  var SPECIAL_MS = 15 * 60000;
  function rbShort3(n) {
    n = Math.round(n || 0);
    return 'Rp' + (n >= 1000 ? String(+(n / 1000).toFixed(3)).replace('.', ',') + 'RB' : n);
  }
  function specialSaving(p, vi) {
    var price = showPrice(p, vi), from = Math.max(originalOf(p, vi) || 0, unitPrice(p, vi));
    return price > 0 && from > price ? from - price : 0;
  }
  function specialEnd(slug) {
    var all = store.get('rgt_special', {}) || {}, t = now();
    var end = +all[slug] || 0;
    if (end <= t || end - t > SPECIAL_MS) {
      end = t + SPECIAL_MS;
      all[slug] = end;
      for (var k in all) if (+all[k] <= t) delete all[k];
      store.set('rgt_special', all);
    }
    return end;
  }
  function pdSpecialBar(p) {
    var save = specialSaving(p, detailState.variant);
    if (!save) return pdVoucherBar(p);
    if (GLOW) {
      // Tema appleseed: kartu kaca, label kecil di atas angka, hitung mundur dengan keterangan.
      return '<button type="button" class="rgt-pd-special" data-pd-sheet="price"><span class="rgt-pd-special-ic" aria-hidden="true">%</span>' +
        '<b><small>Diskon Spesial</small>' + rbShort3(save) + '</b><span class="rgt-pd-special-end"><small>Berakhir dalam</small>' +
        timerHtml(specialEnd(p.slug)) + '</span></button>';
    }
    return '<button type="button" class="rgt-pd-special" data-pd-sheet="price"><span class="rgt-pd-special-ic" aria-hidden="true">%</span>' +
      '<b>Diskon Spesial ' + rbShort3(save) + '</b><span class="rgt-pd-special-end" aria-label="Berakhir dalam">' + timerHtml(specialEnd(p.slug)) + '</span></button>';
  }
  function pdVoucherBar(p) {
    if (!pvActive(p, detailState.variant)) return '';
    var v = priceVoucher(unitPrice(p, detailState.variant)), end = untilMs(v), left = end - now();
    var right = end && left > 0 && left < 86400000 ? '<span class="rgt-pd-vbar-end">Berakhir Dalam ' + timerHtml(end) + '</span>'
      : end ? '<span class="rgt-pd-vbar-end">Berlaku s.d. ' + new Date(end).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) + '</span>' : '';
    return '<button type="button" class="rgt-pd-vbar" data-pd-sheet="price">' + I.ticket + '<b>Voucher ' + esc(v.label || v.code) + '</b>' + right + '</button>';
  }
  function storeStats() {
    var sold = products.reduce(function (n, x) { return n + (x.sold || 0); }, 0);
    return [[D.store.rating || '', 'Penilaian'], [String(products.length), 'Produk'], [sold ? shortNum(sold) : '', 'Terjual']]
      .filter(function (x) { return x[0]; });
  }
  // Blok Penilaian di halaman produk (seperti Shopee): ringkasan, media, cari, 1 ulasan teratas.
  function rvSummary(cnt) {
    var kw = (cnt && cnt.kw) || {};
    return (D.review_keywords || []).filter(function (k) { return k.aspect && (kw[k.key] || 0) >= 2; })
      .sort(function (a, b) { return (kw[b.key] || 0) - (kw[a.key] || 0); }).slice(0, 2);
  }
  function pdReviews(p) {
    var list = reviews.filter(function (rv) { return rv.product === p.slug && rv.preview !== false; });
    if (!list.length) return '';
    var cnt = reviewCounts[p.slug] || {};
    var total = Math.max(cnt.all || 0, list.length);
    var rating = p.rating || cnt.avg || (list.reduce(function (n, rv) { return n + rv.rating; }, 0) / list.length);
    var base = '#/p/' + encodeURIComponent(p.slug) + '/ulasan';
    var photos = [];
    list.forEach(function (rv) { rv.photos.forEach(function (ph, j) { photos.push({ src: ph, key: reviews.indexOf(rv) + ':' + j }); }); });
    var media = photos.slice(0, 3).map(function (x, i) {
      var more = i === 2 && (cnt.photo || 0) > 3 ? '<span>+' + shortNum(cnt.photo - 2) + '</span>' : '';
      return more ? '<a class="rgt-rvs-m" href="' + base + '/galeri" aria-label="Lihat semua foto ulasan"><img src="' + esc(x.src) + '" alt="" loading="lazy">' + more + '</a>'
        : '<button type="button" class="rgt-rvs-m" data-lightbox="' + x.key + '" aria-label="Lihat foto ulasan"><img src="' + esc(x.src) + '" alt="" loading="lazy"></button>';
    }).join('');
    var bullets = rvSummary(cnt);
    var top = list.filter(function (rv) { return rv.photos.length && rv.text; })[0] || list[0];
    var ti = reviews.indexOf(top);
    var topPhotos = top.photos.slice(0, 3).map(function (ph, j) {
      var more = j === 2 && top.photos.length > 3 ? '<span class="rgt-rv-plus">' + I.grid + '+' + (top.photos.length - 3) + '</span>' : '';
      return '<button type="button" data-lightbox="' + ti + ':' + j + '" aria-label="Lihat foto ulasan"><img src="' + esc(ph) + '" alt="" loading="lazy">' + more + '</button>';
    }).join('');
    return '<div class="rgt-pd-card rgt-rvs" id="rgt-reviews">' +
      '<a class="rgt-rvs-head" href="' + base + '"><b>' + Number(rating).toFixed(1).replace('.', ',') + '</b><span class="rgt-star">★</span><span>Penilaian Produk <small>(' + shortNum(total) + ')</small></span>' + I.chev + '</a>' +
      ((bullets.length || media) ? '<div class="rgt-rvs-sum"><div class="rgt-rvs-sumtitle">Rangkuman Penilaian <i aria-hidden="true">✨</i></div>' +
        (bullets.length ? '<ul>' + bullets.map(function (k) { return '<li><b>' + esc(k.aspect) + ':</b> ' + esc(k.phrase) + '</li>'; }).join('') + '</ul>' : '') +
        (media ? '<div class="rgt-rvs-media">' + media + '</div>' : '') + '</div>' : '') +
      '<div class="rgt-rvs-top"><div class="rgt-rvs-tophead"><span class="rgt-rv-ava" aria-hidden="true">' + esc((top.name || '?').charAt(0).toUpperCase()) + '</span><b>' + esc(top.name) + '</b>' +
        '<button type="button" class="rgt-rv-help' + (helpedRv(top.id) ? ' on' : '') + '" data-rv-help="' + top.id + '">Membantu' + (top.helpful ? ' (' + top.helpful + ')' : '') + I.thumb + '</button></div>' +
        '<span class="rgt-stars" aria-label="Rating ' + top.rating + ' dari 5">' + starRow(top.rating) + '</span>' +
        (top.text ? '<p class="rgt-rvs-text">' + esc(top.text) + '</p>' : '') +
        (topPhotos ? '<div class="rgt-rvs-tphotos">' + topPhotos + '</div>' : '') + '</div>' +
      '<a class="rgt-rvs-all" href="' + base + '">Lihat Semua' + I.chev + '</a></div>' +
      '<a class="rgt-pd-card rgt-rvs-other" href="' + base + '/toko"><span>Penilaian produk lain di toko ini</span>' + I.chev + '</a>';
  }

  /* ---------- halaman Penilaian & Ulasan ---------- */
  var rvx = { key: '', photo: false, rating: 0, kw: '', q: '', gallery: false, search: false, open: {}, starSheet: false };
  var rvPages = {};
  function helpedRv(id) { return (store.get('rgt_helpful', []) || []).indexOf(id) !== -1; }
  function rvSumCounts(slug) {
    if (slug) return reviewCounts[slug] || {};
    var out = { all: 0, photo: 0, stars: [0, 0, 0, 0, 0], kw: {} };
    Object.keys(reviewCounts).forEach(function (k) {
      var c = reviewCounts[k] || {};
      out.all += c.all || 0; out.photo += c.photo || 0;
      (c.stars || []).forEach(function (n, i) { out.stars[i] += n; });
      Object.keys(c.kw || {}).forEach(function (x) { out.kw[x] = (out.kw[x] || 0) + c.kw[x]; });
    });
    return out;
  }
  function rvQuery(slug) {
    return (slug ? 'slug=' + encodeURIComponent(slug) : 'store=1') + (rvx.photo || rvx.gallery ? '&photo=1' : '') + (rvx.rating ? '&rating=' + rvx.rating : '') +
      (rvx.kw ? '&kw=' + encodeURIComponent(rvx.kw) : '') + (rvx.q ? '&q=' + encodeURIComponent(rvx.q) : '');
  }
  function rvLoad(slug) {
    var qk = rvQuery(slug);
    var pg = rvPages[qk] || (rvPages[qk] = { items: [], total: -1, loading: false, error: false });
    if (pg.loading || (pg.total >= 0 && pg.items.length >= pg.total)) return pg;
    pg.loading = true; pg.error = false;
    fetch(reviewApi() + '?' + qk + '&offset=' + pg.items.length + '&limit=' + REVIEW_PAGE, { headers: { Accept: 'application/json' } }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (d) {
      pg.total = d.total || 0;
      (d.reviews || []).forEach(function (rv) {
        var have = null;
        for (var i = 0; i < reviews.length; i++) if (reviews[i].id === rv.id) { have = reviews[i]; break; }
        if (!have) { rv.preview = false; reviews.push(rv); have = rv; }
        else { have.helpful = rv.helpful; have.attrs = rv.attrs; have.pname = rv.pname; have.text = rv.text; }
        if (pg.items.indexOf(have) === -1) pg.items.push(have);
      });
      pg.loading = false;
      rerenderKeep();
    }).catch(function () { pg.loading = false; pg.error = true; rerenderKeep(); });
    return pg;
  }
  function rvDate(sec) {
    if (!sec) return '';
    var d = new Date(sec * 1000);
    return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()] + ' ' + d.getFullYear();
  }
  function rvItem(rv, storeTab) {
    var idx = reviews.indexOf(rv), open = !!rvx.open[rv.id];
    var long = (rv.text || '').length > 160 || (rv.text || '').split('\n').length > 4;
    var photos = rv.photos.slice(0, 4).map(function (ph, j) {
      var more = j === 3 && rv.photos.length > 4 ? '<span class="rgt-rv-plus">' + I.grid + '+' + (rv.photos.length - 4) + '</span>' : '';
      return '<button type="button" data-lightbox="' + idx + ':' + j + '" aria-label="Lihat foto ulasan ' + (j + 1) + '"><img src="' + esc(ph) + '" alt="" loading="lazy">' + more + '</button>';
    }).join('');
    var bp = storeTab && bySlug[rv.product];
    return '<li class="rgt-rv"><div class="rgt-rv-head"><span class="rgt-rv-ava" aria-hidden="true">' + esc((rv.name || '?').charAt(0).toUpperCase()) + '</span><b>' + esc(rv.name) + '</b></div>' +
      '<span class="rgt-stars" aria-label="Rating ' + rv.rating + ' dari 5">' + starRow(rv.rating) + '</span>' +
      (bp ? '<a class="rgt-rv-prod" href="#/p/' + encodeURIComponent(bp.slug) + '">' + esc(bp.name) + '</a>' : '') +
      (rv.variant ? '<small class="rgt-rv-var">Variasi: ' + esc(rv.variant) + '</small>' : '') +
      (rv.text ? '<p class="rgt-rv-text' + (open || !long ? '' : ' clamp') + '">' + esc(rv.text) + '</p>' : '') +
      ((rv.attrs || []).length ? '<div class="rgt-rv-attrs' + (open || !long ? '' : ' clamp') + '">' + rv.attrs.map(function (a) { return '<div><span>' + esc(a.key.charAt(0).toUpperCase() + a.key.slice(1)) + ':</span> ' + esc(a.value) + '</div>'; }).join('') + '</div>' : '') +
      (long && !open ? '<button type="button" class="rgt-rv-morebtn" data-rv-open="' + rv.id + '">Lihat Lainnya</button>' : '') +
      (photos ? '<div class="rgt-rv-photos n' + Math.min(4, rv.photos.length) + '">' + photos + '</div>' : '') +
      '<div class="rgt-rv-foot"><span>' + rvDate(rv.date) + '</span><button type="button" class="rgt-rv-help' + (helpedRv(rv.id) ? ' on' : '') + '" data-rv-help="' + rv.id + '">Membantu' + (rv.helpful ? ' (' + rv.helpful + ')' : '') + I.thumb + '</button></div></li>';
  }
  function viewReviewsPage(p, sub) {
    var storeTab = sub === 'toko';
    var slug = storeTab ? '' : p.slug;
    var key = (storeTab ? 'toko' : p.slug);
    if (rvx.key !== key) rvx = { key: key, photo: false, rating: 0, kw: '', q: '', gallery: sub === 'galeri', search: sub === 'cari', open: {}, starSheet: false };
    var cnt = rvSumCounts(slug);
    var pg = rvLoad(slug);
    var base = '#/p/' + encodeURIComponent(p.slug) + '/ulasan';
    var kws = (D.review_keywords || []).filter(function (k) { return (cnt.kw || {})[k.key] > 0; })
      .sort(function (a, b) { return cnt.kw[b.key] - cnt.kw[a.key]; });
    var out = '<div class="rgt-detail rgt-rvp">' +
      '<div class="rgt-rvp-top"><button type="button" class="rgt-rvp-ico" data-back aria-label="Kembali">' + I.back + '</button><h1>Penilaian &amp; Ulasan</h1>' +
      '<a class="rgt-rvp-ico rgt-cart-btn" href="#/keranjang" aria-label="Keranjang">' + I.cart + '<span class="rgt-cart-count"></span></a>' +
      '<button type="button" class="rgt-rvp-ico" data-open-chat="' + esc(p.slug) + '" aria-label="Chat penjual">' + I.chat + '</button></div>' +
      '<div class="rgt-rvp-tabs" role="tablist"><a role="tab" href="' + base + '" aria-selected="' + !storeTab + '" class="' + (storeTab ? '' : 'on') + '">Penilaian Produk</a>' +
      '<a role="tab" href="' + base + '/toko" aria-selected="' + storeTab + '" class="' + (storeTab ? 'on' : '') + '">Penilaian Toko</a></div>' +
      '<div class="rgt-rvp-filters">' +
        '<button type="button" data-rv-f="all" class="' + (!rvx.photo && !rvx.rating && !rvx.kw && !rvx.q && !rvx.gallery ? 'on' : '') + '"><b>Semua</b><small>(' + shortNum(cnt.all || 0) + ')</small></button>' +
        '<button type="button" data-rv-f="photo" class="' + (rvx.photo ? 'on' : '') + '"><b>Dgn Foto/Video</b><small>(' + shortNum(cnt.photo || 0) + ')</small></button>' +
        '<button type="button" data-rv-f="star" class="' + (rvx.rating ? 'on' : '') + '" aria-expanded="' + rvx.starSheet + '"><b>Bintang <i class="rgt-star">★</i>' + I.down + '</b><small>' + (rvx.rating ? rvx.rating + ' Bintang' : 'Semua') + '</small></button></div>' +
      (rvx.starSheet ? '<div class="rgt-rvp-stars">' + [5, 4, 3, 2, 1].map(function (n) {
        return '<button type="button" data-rv-star="' + n + '" class="' + (rvx.rating === n ? 'on' : '') + '">' + starRow(n) + '<small>(' + shortNum((cnt.stars || [])[n - 1] || 0) + ')</small></button>';
      }).join('') + '</div>' : '') +
      '<div class="rgt-rvp-chips"><button type="button" class="rgt-rvp-sbtn' + (rvx.search || rvx.q ? ' on' : '') + '" data-rv-search aria-label="Cari ulasan">' + I.search + '</button>' +
        kws.map(function (k) { return '<button type="button" data-rv-kw="' + esc(k.key) + '" class="' + (rvx.kw === k.key ? 'on' : '') + '">' + esc(k.label) + ' <small>(' + shortNum(cnt.kw[k.key]) + ')</small></button>'; }).join('') +
        '<button type="button" data-rv-gallery class="rgt-rvp-gal' + (rvx.gallery ? ' on' : '') + '">' + I.grid + 'Galeri</button></div>' +
      (rvx.search || rvx.q ? '<form class="rgt-rvp-search" data-rv-qform>' + I.search + '<input name="q" type="search" placeholder="Cari ulasan" value="' + esc(rvx.q) + '" aria-label="Cari ulasan"></form>' : '');

    if (rvx.gallery) {
      var gal = [];
      pg.items.forEach(function (rv) { var i = reviews.indexOf(rv); rv.photos.forEach(function (ph, j) { gal.push('<button type="button" data-lightbox="' + i + ':' + j + '" aria-label="Lihat foto ulasan"><img src="' + esc(ph) + '" alt="" loading="lazy"></button>'); }); });
      out += '<div class="rgt-rvp-gallery">' + gal.join('') + '</div>';
    } else {
      if (!rvx.photo && !rvx.rating && !rvx.kw && !rvx.q) {
        var strip = pg.items.filter(function (rv) { return rv.photos.length; }).slice(0, 10);
        if (strip.length) out += '<div class="rgt-rvp-sec"><div class="rgt-rvp-sectitle">Foto dari Pembeli</div><div class="rgt-rvp-strip">' + strip.map(function (rv) {
          return '<button type="button" data-lightbox="' + reviews.indexOf(rv) + ':0" aria-label="Lihat foto ulasan ' + esc(rv.name) + '"><img src="' + esc(rv.photos[0]) + '" alt="" loading="lazy"><span><i class="rgt-rv-ava">' + esc((rv.name || '?').charAt(0).toUpperCase()) + '</i>' + esc(rv.name) + '</span></button>';
        }).join('') + '</div></div>';
      }
      out += '<ul class="rgt-rv-list">' + pg.items.map(function (rv) { return rvItem(rv, storeTab); }).join('') + '</ul>';
      if (!pg.loading && pg.total === 0) out += '<p class="rgt-rvp-empty">Belum ada ulasan yang cocok.</p>';
    }
    if (pg.loading) out += '<p class="rgt-rvp-loading" role="status">Memuat ulasan…</p>';
    else if (pg.error) out += '<button type="button" class="rgt-rvp-retry" data-rv-retry>Gagal memuat. Coba lagi</button>';
    else if (pg.items.length < pg.total) out += '<div class="rgt-rvp-more" data-rv-more></div>';
    out += '<div class="rgt-spacer"></div><button type="button" class="rgt-rvp-totop" data-rv-top aria-label="Kembali ke atas">' + I.up + '</button>';
    out += pdBuyBar(p) + '</div>';
    return out;
  }
  // Muat halaman berikutnya otomatis saat ujung daftar terlihat.
  var rvObserver = null;
  function watchReviewMore() {
    if (rvObserver) { rvObserver.disconnect(); rvObserver = null; }
    var el = app.querySelector('[data-rv-more]');
    if (!el || !window.IntersectionObserver) return;
    rvObserver = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      var r = parseRoute();
      var p = bySlug[r.parts[1]];
      if (p) rvLoad(r.parts[3] === 'toko' ? '' : p.slug);
    }, { rootMargin: '400px' });
    rvObserver.observe(el);
  }

  function pdStoreCard() {
    var s = D.store, label = (D.badge_all || '').trim();
    var logo = s.logo ? '<img src="' + esc(s.logo) + '" alt="">' : '<span>' + esc((s.name || 'R').charAt(0)) + '</span>';
    return '<div class="rgt-pd-card rgt-pd-store"><div class="rgt-pd-store-top"><span class="rgt-pd-store-logo">' + logo + '</span>' +
      '<div class="rgt-pd-store-name"><b>' + esc(s.name || '') + '</b>' + (label ? '<span class="rgt-badge rgt-badge-mall">' + esc(label) + '</span>' : '') + '</div>' +
      '<a class="rgt-pd-visit" href="#/">Kunjungi</a></div>' +
      '<ul class="rgt-pd-store-stats">' + storeStats().map(function (x) { return '<li><b>' + esc(x[0]) + '</b><small>' + esc(x[1]) + '</small></li>'; }).join('') + '</ul></div>';
  }
  // Satu toko bisa menjual beberapa brand: pakai brand produk, nama toko hanya cadangan.
  function specBrand(p) {
    if (p.brand && app.hasAttribute('data-accurate-cards')) return brandName(p.brand) || p.brand.charAt(0).toUpperCase() + p.brand.slice(1);
    return (D.store.name || 'Reglow').split(' ')[0];
  }
  function pdSpecs(p) {
    var rows = [['Merek', specBrand(p)], ['No. BPOM', p.bpom || ''], ['Stok', p.stock != null ? String(p.stock) : ''],
      ['Kategori', (p.categories || []).map(function (c) { var k = (D.categories || []).filter(function (x) { return x.slug === c; })[0]; return k ? k.name : ''; }).filter(Boolean).join(', ')]];
    return '<dl class="rgt-pd-specs">' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>';
  }

  function viewDetail(p) {
    var vi = detailState.variant;
    var price = showPrice(p, vi), strike = strikePrice(p, vi), base = unitPrice(p, vi);
    var pct = discountPct(p, price, strike), withV = pvActive(p, vi);
    var imgs = p.images && p.images.length ? p.images : [placeholder(p.name)];
    var mall = (D.badge_all || '').trim();
    var out = '<div class="rgt-detail rgt-pd">' + (SPACE ? spaceHero(p, imgs) :
      '<div class="rgt-pd-media"><div class="rgt-gallery">' + imgs.map(function (src) { return '<img src="' + esc(src) + '" alt="' + esc(p.name) + '">'; }).join('') + '</div>' +
      (imgs.length > 1 ? '<div class="rgt-gallery-count">1/' + imgs.length + '</div>' : '') + '</div>') +
      '<div class="rgt-pd-top"><button type="button" class="rgt-pd-ico" data-back aria-label="Kembali">' + I.back + '</button>' +
      '<a class="rgt-pd-ico rgt-cart-btn" href="#/keranjang" aria-label="Keranjang">' + I.cart + '<span class="rgt-cart-count"></span></a></div>';
    if (flashActive(p)) out += '<div class="rgt-flashbar"><span>' + I.bolt + 'FLASH SALE</span><span>Berakhir dalam ' + timerHtml(p.flash_end) + '</span></div>';
    else out += pdSpecialBar(p);

    out += '<div class="rgt-pd-card rgt-pd-main">' +
      '<button type="button" class="rgt-pd-pricerow" data-pd-sheet="price"' + (price > 0 ? '' : ' disabled') + '>' +
      '<span class="rgt-pd-price">' + (price > 0 ? rp(price) : 'Harga segera tersedia') + '</span>' +
      (withV ? '<span class="rgt-pd-with">' + I.ticket + 'Dengan Voucher</span>' : '') +
      (p.sold ? '<span class="rgt-pd-sold">' + shortNum(p.sold) + ' Terjual</span>' : '') + '</button>' +
      (price > 0 ? '<button type="button" class="rgt-pd-tags" data-pd-sheet="price">' +
        (specialSaving(p, vi) ? '<span class="rgt-pd-tag-disc">Diskon ' + rbShort3(specialSaving(p, vi)) + '</span>' : '') +
        '<span class="rgt-pd-tag-best"><i aria-hidden="true">' + I.shield + '</i>Garansi Harga Terbaik</span>' + I.chev + '</button>' : '') +
      '<h1 class="rgt-pd-name">' + (mall ? '<span class="rgt-badge rgt-badge-mall">' + esc(mall) + '</span>' : '') + esc(p.name) + '</h1>' +
      '<div class="rgt-pd-meta">' + stars(p.rating) + (p.stock != null ? '<span>Stok ' + p.stock + '</span>' : '') + '</div></div>';

    var trust = (D.trust || []).map(function (x) { return x.title; });
    out += '<div class="rgt-pd-card rgt-pd-rows">' +
      '<div class="rgt-pd-row">' + I.truck + '<span><b class="rgt-pd-green">Estimasi tiba 1–2 hari</b><small>Ongkir dihitung saat checkout sesuai alamat</small></span></div>' +
      (trust.length ? '<div class="rgt-pd-row">' + I.shield + '<span>' + trust.map(esc).join(' • ') + '</span></div>' : '') +
      (p.bpom ? '<div class="rgt-pd-row">' + I.badge + '<span>No. BPOM <b>' + esc(p.bpom) + '</b></span></div>' : '') +
      (p.variants && p.variants.length ? '<button type="button" class="rgt-pd-row rgt-pd-rowbtn" data-pd-sheet="buy">' + I.bag + '<span>Pilih Varian <small>' +
        esc(p.variants[vi] ? p.variants[vi].name : '') + ' · ' + p.variants.length + ' pilihan</small></span>' + I.chev + '</button>' : '') + '</div>';

    out += pdReviews(p);
    out += pdStoreCard();
    var picks = products.filter(function (x) { return x.slug !== p.slug; }).sort(function (a, b) { return (b.sold || 0) - (a.sold || 0); }).slice(0, 10);
    if (picks.length) out += '<div class="rgt-pd-card"><div class="rgt-pd-head"><b>Pilihan Toko</b><a class="rgt-pd-link" href="#/produk">Lihat Semua' + I.chev + '</a></div>' + hscroll(picks) + '</div>';

    var open = !!detailState.descOpen;
    out += '<div class="rgt-pd-card"><div class="rgt-pd-head"><b>Spesifikasi & Deskripsi</b></div>' + pdSpecs(p) +
      '<div class="rgt-desc rgt-pd-desc' + (open ? ' open' : '') + '">' + (p.description || esc(p.excerpt)) + '</div>' +
      '<button type="button" class="rgt-pd-more" data-pd-desc aria-expanded="' + open + '">' + (open ? 'Sembunyikan' : 'Selengkapnya') + I.down + '</button></div>';
    var inRoutines = routines.filter(function (r) { return r.steps.some(function (st) { return st.product === p.slug; }); });
    if (inRoutines.length) out += '<div class="rgt-pd-card"><div class="rgt-pd-head"><b>Bagian dari Rutinitas</b></div>' + inRoutines.map(routineCard).join('') + '</div>';

    var related = products.filter(function (x) { return x.slug !== p.slug && x.categories.some(function (c) { return p.categories.indexOf(c) !== -1; }); });
    if (related.length < 4) related = related.concat(products.filter(function (x) { return x.slug !== p.slug && related.indexOf(x) === -1; }));
    out += '<div class="rgt-pd-like"><div class="rgt-pd-like-title">Kamu Mungkin Juga Suka</div>' + grid(related.slice(0, 10)) + '</div>';
    out += '<div class="rgt-spacer"></div>';

    out += pdBuyBar(p) + '</div>';
    return out;
  }
  function pdBuyBar(p) {
    if (SPACE) return spaceBuyBar(p);
    var vi = detailState.slug === p.slug ? detailState.variant : firstVariant(p);
    var price = showPrice(p, vi), withV = pvActive(p, vi);
    var soldOut = p.stock === 0 || !(price > 0);
    return '<div class="rgt-buybar rgt-pd-bar">' +
      '<button type="button" class="rgt-pd-barico" data-open-chat="' + esc(p.slug) + '" aria-label="Chat penjual tentang produk ini">' + I.chat + '</button>' +
      '<button type="button" class="rgt-pd-barico" data-pd-sheet="cart" aria-label="Masukkan keranjang"' + (soldOut ? ' disabled' : '') + '>' + I.cart + '</button>' +
      '<button type="button" class="rgt-pd-buy" data-pd-sheet="buy"' + (soldOut ? ' disabled' : '') + '>' +
      (p.stock === 0 ? 'Stok Habis' : !(price > 0) ? 'Belum Tersedia' : '<span>' + (withV ? 'Beli Dengan Voucher' : 'Beli Sekarang') + '</span><b>' + rp(price) + '</b>') +
      '</button></div>';
  }

  /* lembar bawah halaman produk: rincian harga / pilih varian & jumlah */
  var pdSheet = null, pdMode = '';
  function openPdSheet(mode) {
    var p = bySlug[detailState.slug];
    if (!p) return;
    if (mode === 'cart' && !(p.variants && p.variants.length)) {
      if (addToCart(p, 0, SPACE ? detailState.qty : 1) !== false) cartAdded(p, 0);
      return;
    }
    // Tema space: jumlah sudah dipilih di halaman, jadi produk tanpa varian langsung ke checkout.
    if (SPACE && mode === 'buy' && !(p.variants && p.variants.length)) { pdBuyNow(p); return; }
    pdMode = mode;
    if (!pdSheet) {
      pdSheet = document.createElement('div');
      pdSheet.className = 'rgt-pd-sheetwrap';
      pdSheet.addEventListener('click', onPdSheetClick);
      pdSheet.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePdSheet(); });
      document.body.appendChild(pdSheet);
    }
    renderPdSheet();
    pdSheet.classList.add('on');
    var f = pdSheet.querySelector('[data-pd-go], [data-pd-close]');
    if (f) f.focus();
  }
  function closePdSheet() {
    if (!pdSheet) return;
    pdSheet.classList.remove('on');
    pdSheet.innerHTML = '';
  }
  function renderPdSheet() {
    var p = bySlug[detailState.slug], vi = detailState.variant;
    var price = showPrice(p, vi), base = unitPrice(p, vi), strike = strikePrice(p, vi), cut = base - price;
    var head = '<div class="rgt-pd-sheet" role="dialog" aria-modal="true" aria-label="' + (pdMode === 'price' ? 'Rincian Harga' : 'Pilih jumlah') + '">';
    var body;
    if (pdMode === 'price') {
      var normal = p.original > base ? p.original : base, v = priceVoucher(base);
      var rows = [['Harga Normal', '', rp(normal), '']];
      if (normal > base) rows.push(['Diskon Produk', '', '-' + rp(normal - base), 'neg']);
      if (cut > 0) rows.push(['Diskon Voucher Toko', 'Voucher ' + v.code + (v.min ? ' · min. belanja ' + rp(v.min) : ''), '-' + rp(cut), 'neg']);
      body = '<div class="rgt-pd-sheet-title">Rincian Harga<button type="button" class="rgt-pd-x" data-pd-close aria-label="Tutup">&times;</button></div>' +
        '<dl class="rgt-pd-breakdown">' + rows.map(function (r) {
          return '<div><dt>' + esc(r[0]) + (r[1] ? '<small>' + esc(r[1]) + '</small>' : '') + '</dt><dd class="' + r[3] + '">' + r[2] + '</dd></div>';
        }).join('') + '<div class="rgt-pd-est"><dt>Perkiraan Harga<small>*Harga akhir ditampilkan saat Checkout' + (cut > 0 && v.min ? '. Voucher berlaku untuk belanja min. ' + rp(v.min) : '') + '</small></dt><dd>' + rp(price) + '</dd></div></dl>';
    } else {
      var max = maxQty(p, vi);
      var vs = p.variants && p.variants.length ? '<div class="rgt-q-label">Varian</div><div class="rgt-q-vars">' + p.variants.map(function (x, i) {
        if (x.stock === 0) return ''; // varian habis tidak ditampilkan
        return '<button type="button" data-pd-var="' + i + '" aria-pressed="' + (i === vi) + '">' + esc(x.name) + '</button>';
      }).join('') + '</div>' : '';
      body = '<button type="button" class="rgt-pd-x rgt-pd-x-abs" data-pd-close aria-label="Tutup">&times;</button>' +
        '<div class="rgt-q-top"><img src="' + esc(img(p)) + '" alt=""><div><b class="rgt-q-price">' + rp(price) + '</b>' +
        (cut > 0 ? '<span class="rgt-pd-with">' + I.ticket + 'Dengan Voucher</span>' : '') + (strike ? ' <s>' + rp(strike) + '</s>' : '') +
        stockLabel(p, vi) + '</div></div>' + vs +
        '<div class="rgt-q-row"><span class="rgt-q-label">Jumlah</span><div class="rgt-qty"><button type="button" data-pd-qty="-1" aria-label="Kurangi"' + (detailState.qty <= 1 ? ' disabled' : '') + '>−</button><span>' + detailState.qty +
        '</span><button type="button" data-pd-qty="1" aria-label="Tambah"' + (detailState.qty >= max ? ' disabled' : '') + '>+</button></div></div>' +
        '<button type="button" class="rgt-pd-go" data-pd-go>' + (pdMode === 'cart' ? 'Masukkan Keranjang' : 'Beli Sekarang') + '</button>';
    }
    pdSheet.innerHTML = '<div class="rgt-pd-scrim" data-pd-close></div>' + head + body + '</div>';
  }
  // Beli Sekarang / Beli Dengan Voucher: langsung ke halaman checkout (voucher ikut), tanpa lewat keranjang.
  function pdBuyNow(p) {
    if (!(unitPrice(p, detailState.variant) > 0)) { toast('Produk ini belum bisa dibeli'); return; }
    var bv = p.variants && p.variants[detailState.variant];
    var bp = productParams(p, detailState.variant, detailState.qty);
    bp._source = 'beli_sekarang';
    track('AddToCart', bp);
    closePdSheet();
    checkout([{ slug: p.slug, variant: detailState.variant, vname: bv ? bv.name : '', qty: detailState.qty, on: true }], true);
  }
  function onPdSheetClick(e) {
    var t = e.target.closest('button, [data-pd-close]');
    if (!t) return;
    var p = bySlug[detailState.slug];
    if (t.hasAttribute('data-pd-close')) { closePdSheet(); return; }
    if (t.hasAttribute('data-pd-var')) {
      detailState.variant = +t.getAttribute('data-pd-var'); detailState.qty = 1;
      track('SelectVariant', productParams(p, detailState.variant));
      renderPdSheet(); rerenderKeep(); return;
    }
    if (t.hasAttribute('data-pd-qty')) {
      detailState.qty = Math.max(1, Math.min(maxQty(p, detailState.variant), detailState.qty + (+t.getAttribute('data-pd-qty'))));
      renderPdSheet(); return;
    }
    if (t.hasAttribute('data-pd-go')) {
      if (pdMode === 'buy') {
        pdBuyNow(p);
        return;
      }
      if (addToCart(p, detailState.variant, detailState.qty) === false) return;
      closePdSheet();
      cartAdded(p, detailState.variant);
    }
  }

  function qtyControl(q, key) {
    return '<div class="rgt-qty" data-qtykey="' + key + '"><button type="button" data-qty="-1" aria-label="Kurangi">−</button><span>' + q + '</span><button type="button" data-qty="1" aria-label="Tambah">+</button></div>';
  }

  function addToCart(p, variant, qty) {
    if (!(unitPrice(p, variant) > 0)) { toast('Produk ini belum bisa dibeli'); return false; }
    var vname = p.variants && p.variants[variant] ? p.variants[variant].name : '';
    var line = cart.filter(function (c) { return c.slug === p.slug && c.variant === variant; })[0];
    var max = maxQty(p, variant);
    if (line) line.qty = Math.min(max, line.qty + qty);
    else cart.push({ slug: p.slug, variant: variant, vname: vname, qty: Math.min(max, qty), on: true });
    saveCart();
    var ap = productParams(p, variant, qty);
    ap._source = liveFull ? 'live' : 'produk';
    track('AddToCart', ap);
  }

  /* ---------- keranjang ---------- */
  function cartLines() {
    return cart.filter(function (c) { return bySlug[c.slug]; });
  }
  function voucherDiscount(v, subtotal) {
    if (!v || subtotal < v.min) return 0;
    var d = v.type === 'persen' ? subtotal * v.value / 100 : v.value;
    if (v.max) d = Math.min(d, v.max);
    return Math.min(Math.round(d), subtotal);
  }
  function findVoucher(code) { return shopVouchers().filter(function (v) { return v.code === code; })[0]; }
  // Pakai voucher pilihan pembeli kalau memenuhi syarat; kalau tidak, pilih potongan terbesar yang memenuhi.
  function activeVoucher(subtotal) {
    var chosen = findVoucher(chosenVoucher);
    if (chosen && voucherDiscount(chosen, subtotal)) return chosen;
    var best = null, bestD = 0;
    shopVouchers().forEach(function (v) { var d = voucherDiscount(v, subtotal); if (d > bestD) { best = v; bestD = d; } });
    return best;
  }
  function nextVoucher(subtotal, current) {
    var cur = voucherDiscount(current, subtotal);
    return shopVouchers().filter(function (v) { return subtotal < v.min && (v.type === 'persen' ? v.max || v.value : v.value) > cur; })
      .sort(function (a, b) { return a.min - b.min; })[0];
  }

  // Keranjang ala Shopee: kartu toko, bar Gratis Ongkir, item dengan stepper, baris Voucher, bar total + Checkout.
  var cartEdit = false, cartSum = false;
  function rbShort2(n) {
    n = Math.round(n || 0);
    return 'Rp' + (n >= 1000 ? String(+(n / 1000).toFixed(2)).replace('.', ',') + 'RB' : n);
  }
  function cartTotals(lines) {
    var subtotal = 0, count = 0, strike = 0, picked = 0;
    lines.forEach(function (c) {
      if (!c.on) return;
      picked++;
      var p = bySlug[c.slug], price = unitPrice(p, c.variant), orig = originalOf(p, c.variant);
      subtotal += price * c.qty; count += c.qty;
      if (orig > price) strike += (orig - price) * c.qty;
    });
    var v = count ? activeVoucher(subtotal) : null;
    var disc = voucherDiscount(v, subtotal);
    var ship = shipVouchers().slice().sort(function (a, b) { return a.min - b.min; })[0] || null;
    return { subtotal: subtotal, count: count, picked: picked, strike: strike, v: v, disc: disc, ship: ship, freeShip: !!(ship && count && subtotal >= ship.min) };
  }
  function viewCart() {
    var lines = cartLines();
    var T = cartTotals(lines);
    var allOn = lines.length && lines.every(function (c) { return c.on; });
    var out = '<div class="rgt-cartpage rgt-ck">' +
      '<div class="rgt-ck-top"><button type="button" class="rgt-ck-back" data-back aria-label="Kembali">' + I.back + '</button>' +
      '<h1>Keranjang Saya<small>(' + lines.length + ')</small></h1>' +
      (lines.length ? '<button type="button" class="rgt-ck-edit" data-cart-edit>' + (cartEdit ? 'Selesai' : 'Ubah') + '</button>' : '') +
      '<button type="button" class="rgt-ck-chat" data-open-chat aria-label="Chat penjual">' + I.chat + '</button></div>';
    if (!lines.length) {
      return out + '<div class="rgt-empty big">Keranjang masih kosong.<a class="rgt-btn" href="#/produk">Belanja Sekarang</a></div></div>';
    }
    out += '<div class="rgt-ck-tip"><span class="rgt-ck-broom" aria-hidden="true">🧹</span><span>Hapus produk yang sudah tidak kamu perlukan.</span>' +
      '<button type="button" data-cart-edit="on">Hapus</button></div>';

    var mall = (D.badge_all || '').trim();
    out += '<div class="rgt-ck-shop"><div class="rgt-ck-shophead">' +
      '<label class="rgt-ck-box"><input type="checkbox" data-cart-all aria-label="Pilih semua produk toko"' + (allOn ? ' checked' : '') + '><span></span></label>' +
      (mall ? '<span class="rgt-ck-mall"><b>Mall</b><i>ORI</i></span>' : '') +
      '<a class="rgt-ck-shopname" href="#/">' + esc(D.store.name || 'Toko') + '</a>' +
      (liveNow ? '<button type="button" class="rgt-ck-live" data-openlive>' + I.bolt + 'LIVE</button>' : '') +
      '<span class="rgt-ck-chev" aria-hidden="true">' + I.chev + '</span>' +
      '<button type="button" class="rgt-ck-shopedit" data-cart-edit>' + (cartEdit ? 'Selesai' : 'Ubah') + '</button></div>';

    if (T.count && T.ship) {
      var pct = T.freeShip ? 100 : Math.max(4, Math.round(T.subtotal / T.ship.min * 100));
      out += '<button type="button" class="rgt-ck-ship" data-cart-voucher><span class="rgt-ck-shipic">' + I.truck + '</span><span class="rgt-ck-shiptxt">' +
        (T.freeShip ? 'Kamu telah menikmati <em>Gratis Ongkir</em>!' : 'Belanja <b>' + rp(T.ship.min - T.subtotal) + '</b> lagi untuk menikmati <em>Gratis Ongkir</em>') +
        '<span class="rgt-ck-bar"><i style="width:' + pct + '%"></i></span></span>' + I.chev + '</button>';
    }

    lines.forEach(function (c, i) {
      var p = bySlug[c.slug];
      var price = unitPrice(p, c.variant);
      var withV = c.on && T.disc > 0 && T.subtotal > 0;
      var shown = withV ? price - Math.round(T.disc * price / T.subtotal) : price;
      out += '<div class="rgt-ck-item">' +
        '<label class="rgt-ck-box"><input type="checkbox" aria-label="Pilih ' + esc(p.name) + '" data-toggle="' + i + '"' + (c.on ? ' checked' : '') + '><span></span></label>' +
        '<a class="rgt-ck-img" href="#/p/' + encodeURIComponent(p.slug) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(img(p)) + '" alt="" loading="lazy"></a>' +
        '<div class="rgt-ck-info"><div class="rgt-ck-row"><a href="#/p/' + encodeURIComponent(p.slug) + '" class="rgt-ck-name">' + esc(p.name) + '</a>' +
        (cartEdit ? '<button type="button" class="rgt-ck-del" data-remove="' + i + '" aria-label="Hapus ' + esc(p.name) + '">' + I.trash + '</button>' : '') + '</div>' +
        '<div class="rgt-ck-row">' + (c.vname ? '<span class="rgt-ck-var">' + esc(c.vname) + '</span>' : '<span></span>') + qtyControl(c.qty, 'c' + i) + '</div>' +
        ((p.badges || []).filter(function (b) { return !/mall|ori/i.test(b); }).length ? '<div class="rgt-ck-badges">' + (p.badges || []).filter(function (b) { return !/mall|ori/i.test(b); }).slice(0, 2).map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="rgt-ck-price"><b>' + rp(shown) + '</b>' + (withV ? '<span class="rgt-ck-withv">' + I.ticket + 'Dengan Voucher</span>' : '') + '</div>' +
        '</div></div>';
    });
    out += '</div><div class="rgt-spacer rgt-ck-space"></div>';

    // baris Voucher + bar bawah
    var tags = '';
    if (T.disc) tags += '<span class="rgt-ck-tag">-' + rbShort2(T.disc) + '</span>';
    if (T.freeShip) tags += '<span class="rgt-ck-tag rgt-ck-tag--ship">Gratis Ongkir</span>';
    var saved = T.disc + T.strike;
    out += '<div class="rgt-ck-foot">' +
      (cartSum && T.count && !cartEdit ? '<div class="rgt-ck-sum">' +
        '<div><span>Subtotal produk</span><b>' + rp(T.subtotal + T.strike) + '</b></div>' +
        (T.strike ? '<div><span>Diskon produk</span><b>-' + rp(T.strike) + '</b></div>' : '') +
        (T.disc ? '<div><span>Voucher ' + esc(T.v.label || T.v.code) + '</span><b>-' + rp(T.disc) + '</b></div>' : '') +
        '<div><span>Ongkir</span><b>' + (T.freeShip ? 'Gratis' : 'Dihitung saat checkout') + '</b></div>' +
        '<div class="rgt-ck-sumtotal"><span>Total</span><b>' + rp(T.subtotal - T.disc) + '</b></div></div>' : '') +
      (cartEdit ? '' : '<button type="button" class="rgt-ck-vrow" data-cart-voucher><span class="rgt-ck-vic">' + I.ticket + '</span><span class="rgt-ck-vlabel">Voucher</span>' +
        '<span class="rgt-ck-vright">' + (tags || '<span class="rgt-ck-vhint">Gunakan/masukkan kode</span>') + I.chev + '</span></button>') +
      '<div class="rgt-ck-bar2"><label class="rgt-ck-box rgt-ck-all"><input type="checkbox" data-cart-all' + (allOn ? ' checked' : '') + '><span></span>Semua</label>' +
      (cartEdit
        ? '<button type="button" class="rgt-ck-delbtn" data-cart-del' + (T.count ? '' : ' disabled') + '>Hapus</button>'
        : (T.freeShip ? '<span class="rgt-ck-free">' + I.truck + 'Gratis</span>' : '') +
          '<button type="button" class="rgt-ck-total" data-cart-sum aria-expanded="' + cartSum + '"' + (T.count ? '' : ' disabled') + '><b>' + rp(T.subtotal - T.disc) + '</b>' +
          (T.count ? '<i aria-hidden="true" class="' + (cartSum ? 'up' : '') + '">' + I.down + '</i>' : '') +
          (saved && T.count ? '<small>Hemat ' + rbShort2(saved) + '</small>' : '') + '</button>' +
          '<button type="button" class="rgt-ck-go" data-checkout' + (T.count ? '' : ' disabled') + '>Checkout (' + T.picked + ')</button>') +
      '</div></div></div>';
    return out;
  }

  // Lembar pilih voucher di keranjang.
  var ckSheet = null;
  function openCartVoucher() {
    closeCartVoucher();
    var T = cartTotals(cartLines());
    var shop = shopVouchers(), ship = shipVouchers();
    var el = document.createElement('div');
    el.className = 'rgt-ck-sheet';
    el.innerHTML = '<div class="rgt-pd-scrim" data-ckv-close></div><div class="rgt-ck-sheetbox" role="dialog" aria-modal="true" aria-label="Voucher">' +
      '<div class="rgt-ck-sheethead"><b>Voucher ' + esc(D.store.name || 'Toko') + '</b><button type="button" data-ckv-close aria-label="Tutup">&times;</button></div>' +
      '<div class="rgt-ck-sheetbody">' +
      (shop.length ? '<p class="rgt-ck-sheetsub">Diskon</p>' + shop.map(function (x) {
        var ok = T.count && T.subtotal >= x.min, on = T.v && T.v.code === x.code;
        return '<button type="button" class="rgt-ck-vcard' + (on ? ' on' : '') + (ok ? '' : ' off') + '" data-ckv-pick="' + esc(x.code) + '"' + (ok ? '' : ' disabled') + '>' +
          '<span class="rgt-ck-vleft">' + I.ticket + '</span><span class="rgt-ck-vmid"><b>' + esc(x.label || x.code) + '</b><small>' + (x.min ? 'Min. belanja ' + rp(x.min) : 'Tanpa min. belanja') + '</small>' +
          (ok ? '' : '<small class="rgt-ck-vneed">' + (T.count ? 'Belanja ' + rp(x.min - T.subtotal) + ' lagi' : 'Pilih produk dulu') + '</small>') + '</span>' +
          '<span class="rgt-ck-radio" aria-hidden="true"></span></button>';
      }).join('') : '') +
      (ship.length ? '<p class="rgt-ck-sheetsub">Gratis Ongkir</p>' + ship.map(function (x) {
        var ok = T.count && T.subtotal >= x.min;
        return '<div class="rgt-ck-vcard rgt-ck-vcard--ship' + (ok ? ' on' : ' off') + '"><span class="rgt-ck-vleft">' + I.truck + '</span><span class="rgt-ck-vmid"><b>' + esc(x.label || 'Gratis Ongkir') + '</b><small>' +
          (x.type === 'ongkir_cod' ? 'Bayar di tempat (COD)' : 'Transfer / e-wallet') + (x.min ? ' · min. ' + rp(x.min) : '') + '</small></span>' +
          '<span class="rgt-ck-vstate">' + (ok ? 'Dipakai otomatis' : 'Belum memenuhi') + '</span></div>';
      }).join('') : '') +
      '<p class="rgt-ck-sheetnote">Punya kode voucher toko? Masukkan di halaman checkout, baris <b>Voucher Toko</b>.</p></div>' +
      '<div class="rgt-ck-sheetfoot"><button type="button" class="rgt-ck-go" data-ckv-close>OK</button></div></div>';
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-ckv-close], [data-ckv-pick]');
      if (!t) return;
      if (t.hasAttribute('data-ckv-pick')) {
        var code = t.getAttribute('data-ckv-pick');
        chosenVoucher = chosenVoucher === code ? '' : code;
        if (chosenVoucher && claimed.indexOf(code) === -1) { claimed.push(code); store.set('rgt_claimed', claimed); }
        store.set('rgt_voucher', chosenVoucher);
        rerenderKeep(); openCartVoucher();
        return;
      }
      closeCartVoucher();
    });
    document.body.appendChild(el);
    ckSheet = el;
    requestAnimationFrame(function () { el.classList.add('open'); });
  }
  function closeCartVoucher() { if (ckSheet) { ckSheet.remove(); ckSheet = null; } }

  // only = daftar baris khusus (Beli Sekarang dari Live); keep = jangan kosongkan keranjang setelah pesanan.
  function checkout(only, keep) {
    var lines = only || cartLines().filter(function (c) { return c.on; });
    if (!lines.length) { toast('Pilih produk dulu.'); return; }
    if (!D.checkout_url) { toast('Halaman checkout belum diatur. Hubungi admin.'); return; }
    var map = {}, order = [], missing = [];
    lines.forEach(function (c) {
      var p = bySlug[c.slug];
      var v = p.variants && p.variants[c.variant];
      var id = (v && v.rgc_id) || p.rgc_id;
      if (!id) { missing.push(p.name); return; }
      if (!map[id]) { map[id] = 0; order.push(id); }
      map[id] += c.qty;
    });
    if (missing.length) { toast('Belum bisa checkout: "' + missing[0].slice(0, 40) + '" belum terhubung ke checkout.'); return; }
    var items = order.map(function (id) { return id + ':' + map[id]; }).join(',');
    var subtotal = lines.reduce(function (s, c) { return s + unitPrice(bySlug[c.slug], c.variant) * c.qty; }, 0);
    var v = activeVoucher(subtotal);
    var code = v && voucherDiscount(v, subtotal) ? v.code : '';
    var ship = shipVouchers().filter(function (x) { return subtotal >= x.min; }).map(function (x) { return x.code; }).join(',');
    store.set('rgt_checkout', { items: map, voucher: code, ongkir: ship, at: Date.now() });
    var url = D.checkout_url + (D.checkout_url.indexOf('?') === -1 ? '?' : '&') + 'rg_items=' + encodeURIComponent(items) +
      (code ? '&rg_voucher=' + encodeURIComponent(code) : '') +
      (ship ? '&rg_ongkir=' + encodeURIComponent(ship) : '') + (keep ? '&rg_keep=1' : '');
    window.location.href = url;
  }

  /* ---------- jaminan (Original / BPOM / Halal) ---------- */
  function trustStrip(extraCls) {
    var t = D.trust || [];
    if (!t.length) return '';
    var icons = [I.shield, I.badge, I.leaf];
    return '<ul class="rgt-trust ' + (extraCls || '') + '">' + t.map(function (x, i) {
      return '<li>' + icons[i % icons.length] + '<span><b>' + esc(x.title) + '</b>' + (x.text ? '<small>' + esc(x.text) + '</small>' : '') + '</span></li>';
    }).join('') + '</ul>';
  }

  /* ---------- rutinitas ---------- */
  var routines = (D.routines || []).filter(function (r) { return r.steps.some(function (s) { return bySlug[s.product]; }); });
  var routineBySlug = {};
  routines.forEach(function (r) { routineBySlug[r.slug] = r; });
  var concernNames = D.concerns || {};
  var typeNames = D.skin_types || {};

  function routineProducts(r, coreOnly) {
    var seen = {}, list = [];
    r.steps.forEach(function (s) {
      if (coreOnly && !s.core) return;
      var p = bySlug[s.product];
      if (p && !seen[p.slug]) { seen[p.slug] = 1; list.push(p); }
    });
    return list;
  }
  function setTotal(list) { return list.reduce(function (sum, p) { return sum + (hasPrice(p) ? unitPrice(p, cardVariant(p)) : 0); }, 0); }

  function routineCard(r) {
    var list = routineProducts(r);
    var pics = list.slice(0, 4).map(function (p) { return '<img src="' + esc(img(p)) + '" alt="" loading="lazy">'; }).join('');
    return '<a class="rgt-routine-card" href="#/rutinitas/' + encodeURIComponent(r.slug) + '">' +
      '<div class="rgt-routine-pics">' + (r.image ? '<img src="' + esc(r.image) + '" alt="" loading="lazy">' : pics) + '</div>' +
      '<div class="rgt-routine-body"><b>' + esc(r.name) + '</b>' + (r.desc ? '<p>' + esc(r.desc) + '</p>' : '') +
      '<span class="rgt-routine-meta">' + list.length + ' produk' + (setTotal(list) ? ' · ' + rp(setTotal(list)) + (list.some(function (x) { return !hasPrice(x); }) ? '+' : '') : '') + '</span></div></a>';
  }

  function routineSteps(r, coreOnly) {
    var groups = [['pagi', 'Pagi', I.sun], ['malam', 'Malam', I.moon]];
    return groups.map(function (g) {
      var steps = r.steps.filter(function (s) { return (s.time === g[0] || s.time === 'pagi-malam') && (!coreOnly || s.core) && bySlug[s.product]; });
      if (!steps.length) return '';
      return '<div class="rgt-steps"><h3>' + g[2] + g[1] + '</h3><ol>' + steps.map(function (s) {
        var p = bySlug[s.product];
        return '<li><span class="rgt-step-name">' + esc(s.step || 'Langkah') + '</span>' +
          '<a class="rgt-step-prod" href="#/p/' + encodeURIComponent(p.slug) + '"><img src="' + esc(img(p)) + '" alt="" loading="lazy">' +
          '<span><em>' + esc(p.name) + '</em><b>' + (hasPrice(p) ? rp(unitPrice(p, cardVariant(p))) : 'Harga segera tersedia') + '</b></span></a></li>';
      }).join('') + '</ol></div>';
    }).join('');
  }

  function buySetBar(r, coreOnly) {
    var list = routineProducts(r, coreOnly);
    var buyable = list.filter(hasPrice);
    var note = buyable.length < list.length ? '<small>' + (list.length - buyable.length) + ' produk belum tersedia</small>' : '';
    return '<div class="rgt-spacer"></div><div class="rgt-checkout-bar rgt-setbar">' +
      '<div class="rgt-total">' + (buyable.length ? '<span>' + buyable.length + ' produk <b>' + rp(setTotal(buyable)) + '</b></span>' + note : '<span>Harga segera tersedia</span>') + '</div>' +
      '<button type="button" class="rgt-btn" data-buyset="' + esc(r.slug) + '"' + (coreOnly ? ' data-core="1"' : '') + (buyable.length ? '' : ' disabled') + '>Beli 1 Set</button></div>';
  }

  function viewRoutine(r) {
    var chips = (r.concerns || []).map(function (c) { return concernNames[c] ? '<span>' + esc(concernNames[c]) + '</span>' : ''; }).join('');
    return '<div class="rgt-detail rgt-routine-page">' + header({ title: 'Rutinitas', back: true }) +
      '<div class="rgt-dblock rgt-routine-hero"><h1>' + esc(r.name) + '</h1>' + (r.desc ? '<p>' + esc(r.desc) + '</p>' : '') +
      (chips ? '<div class="rgt-tags">' + chips + '</div>' : '') + '</div>' +
      '<div class="rgt-dblock">' + routineSteps(r) + '<p class="rgt-fine">Gunakan sunscreen setiap pagi. Untuk produk eksfoliasi atau peeling, mulai 2–3x seminggu.</p></div>' +
      buySetBar(r) + '</div>';
  }

  function quizCta() {
    var last = store.get('rgt_quiz', null);
    var lastR = last && routineBySlug[last.routine];
    return '<a class="rgt-quiz-cta" href="' + (lastR ? '#/kuis/hasil' : '#/kuis') + '">' +
      '<span class="rgt-quiz-ico">' + I.spark + '</span>' +
      '<span class="rgt-quiz-text"><b>' + (lastR ? 'Rekomendasi untukmu: ' + esc(lastR.name) : 'Cek kulitmu dalam 1 menit') + '</b>' +
      '<small>' + (lastR ? 'Ulangi kuis kulit kapan saja' : '5 pertanyaan singkat, dapat rekomendasi rutinitas yang cocok') + '</small></span>' +
      '<span class="rgt-quiz-go">' + (lastR ? 'Lihat' : 'Mulai') + I.chev + '</span></a>';
  }

  function viewRutinitas() {
    var out = '<div class="rgt-pad rgt-routine-list">' + quizCta();
    out += routines.length ? routines.map(routineCard).join('') : '<div class="rgt-empty">Belum ada rutinitas.</div>';
    return out + '</div>';
  }

  /* ---------- kuis kulit ---------- */
  var QUIZ = [
    { key: 'type', q: 'Apa jenis kulitmu?', hint: 'Perhatikan kulit 1–2 jam setelah cuci muka.', opts: [
      ['berminyak', 'Berminyak', 'Mengilap di seluruh wajah'], ['kering', 'Kering', 'Terasa ketarik, kadang mengelupas'],
      ['kombinasi', 'Kombinasi', 'Berminyak di dahi, hidung, dagu'], ['normal', 'Normal', 'Seimbang, jarang bermasalah'],
      ['sensitif', 'Sensitif', 'Mudah merah atau perih']] },
    { key: 'concerns', q: 'Apa masalah kulit utamamu?', hint: 'Pilih maksimal 2.', multi: 2, opts: Object.keys(concernNames).map(function (k) { return [k, concernNames[k], '']; }) },
    { key: 'sun', q: 'Seberapa sering kamu beraktivitas di luar ruangan?', opts: [
      ['jarang', 'Jarang', 'Lebih banyak di dalam ruangan'], ['kadang', 'Kadang-kadang', 'Beberapa kali seminggu'], ['sering', 'Sering', 'Hampir setiap hari kena matahari']] },
    { key: 'irritate', q: 'Apakah kulitmu mudah iritasi dengan produk baru?', opts: [
      ['ya', 'Ya, cukup sering', 'Muncul merah, gatal atau beruntusan'], ['tidak', 'Jarang / tidak', 'Kulit cepat menyesuaikan']] },
    { key: 'routine', q: 'Rutinitas seperti apa yang kamu mau?', opts: [
      ['simpel', 'Simpel', '2–3 langkah inti saja'], ['lengkap', 'Lengkap', 'Pagi & malam, hasil lebih maksimal']] }
  ];
  var quiz = { i: 0, a: {} };

  function viewQuiz() {
    var q = QUIZ[quiz.i];
    var sel = quiz.a[q.key] || (q.multi ? [] : '');
    var out = '<div class="rgt-detail rgt-quiz">' + header({ title: 'Kuis Kulit', back: true }) +
      '<div class="rgt-quiz-progress" role="progressbar" aria-label="Progres kuis" aria-valuemin="1" aria-valuemax="' + QUIZ.length + '" aria-valuenow="' + (quiz.i + 1) + '"><i style="width:' + ((quiz.i + 1) / QUIZ.length * 100) + '%"></i></div>' +
      '<div class="rgt-quiz-body"><span class="rgt-quiz-step">Pertanyaan ' + (quiz.i + 1) + ' dari ' + QUIZ.length + '</span>' +
      '<h2 id="rgt-quiz-q">' + esc(q.q) + '</h2>' + (q.hint ? '<p>' + esc(q.hint) + '</p>' : '') +
      '<div class="rgt-quiz-opts" role="group" aria-labelledby="rgt-quiz-q">' + q.opts.map(function (o) {
        var on = q.multi ? sel.indexOf(o[0]) !== -1 : sel === o[0];
        return '<button type="button" data-quiz-opt="' + esc(o[0]) + '" aria-pressed="' + on + '" class="' + (on ? 'on' : '') + '"><b>' + esc(o[1]) + '</b>' + (o[2] ? '<small>' + esc(o[2]) + '</small>' : '') + '<i class="rgt-quiz-check">' + I.tick + '</i></button>';
      }).join('') + '</div></div>' +
      '<div class="rgt-spacer"></div><div class="rgt-checkout-bar rgt-quiz-nav">' +
      (quiz.i > 0 ? '<button type="button" class="rgt-btn-ghost" data-quiz-prev>Kembali</button>' : '<span></span>') +
      (q.multi ? '<button type="button" class="rgt-btn" data-quiz-next' + (sel.length ? '' : ' disabled') + '>' + (quiz.i === QUIZ.length - 1 ? 'Lihat Hasil' : 'Lanjut') + '</button>' : '') +
      '</div></div>';
    return out;
  }

  // Skor sesuai panduan FAQ product knowledge: masalah utama paling menentukan,
  // jenis kulit dan kulit mudah iritasi menjadi penguat.
  function scoreRoutine(r, a) {
    var s = 0;
    (a.concerns || []).forEach(function (c, i) {
      var at = r.concerns.indexOf(c);
      if (at !== -1) s += (at === 0 ? 4 : 3) - i * 0.5;
    });
    if (r.types.indexOf(a.type) !== -1) s += 2;
    else if (!r.types.length) s += 1;
    if ((a.irritate === 'ya' || a.type === 'sensitif') && r.concerns.indexOf('barrier') !== -1) s += 3;
    return s;
  }

  // Sunscreen yang cocok menurut jenis kulit (product knowledge).
  function findProduct(part) {
    part = part.toLowerCase();
    return products.filter(function (p) { return p.name.toLowerCase().indexOf(part) !== -1; })[0];
  }
  function sunscreenFor(a) {
    if (a.type === 'berminyak') return { p: findProduct('Instant Tone-Up'), why: 'semi-matte dan membantu menyerap minyak berlebih' };
    if (a.type === 'kering' || a.type === 'sensitif' || (a.concerns || []).indexOf('jerawat') !== -1) return { p: findProduct('Physical Sunscreen'), why: 'physical sunscreen yang melembapkan dan menenangkan' };
    return { p: findProduct('Luxury Glow Up'), why: 'ringan untuk semua jenis kulit dengan finish healthy glow' };
  }

  function finishQuiz() {
    var ranked = routines.map(function (r) { return { r: r, s: scoreRoutine(r, quiz.a) }; })
      .sort(function (x, y) { return y.s - x.s; });
    var res = { answers: quiz.a, routine: ranked[0] ? ranked[0].r.slug : '', alt: ranked[1] ? ranked[1].r.slug : '', at: Date.now() };
    store.set('rgt_quiz', res);
    location.hash = '#/kuis/hasil';
  }

  function viewQuizResult() {
    var res = store.get('rgt_quiz', null);
    if (!res) { quiz = { i: 0, a: {} }; return viewQuiz(); }
    var a = res.answers || {};
    var r = routineBySlug[res.routine];
    var simple = a.routine === 'simpel';
    var chips = [typeNames[a.type] ? 'Kulit ' + typeNames[a.type].toLowerCase() : ''].concat((a.concerns || []).map(function (c) { return concernNames[c]; })).filter(Boolean);
    var out = '<div class="rgt-detail rgt-quiz-result">' + header({ title: 'Hasil Kuis Kulit', back: true }) +
      '<div class="rgt-dblock rgt-result-hero"><span class="rgt-quiz-ico">' + I.spark + '</span><small>Profil kulitmu</small>' +
      '<div class="rgt-tags">' + chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('') + '</div></div>';
    if (!r) {
      out += '<div class="rgt-dblock"><p>Rutinitas belum tersedia. Lihat produk terlaris kami dulu ya.</p></div>' + section('Produk Terlaris', '#/produk?sort=terlaris', hscroll(products.slice().sort(byTerlaris).slice(0, 6), true)) + '</div>';
      return out;
    }
    out += '<div class="rgt-dblock"><small class="rgt-eyebrow">Rekomendasi untukmu</small><h2 class="rgt-result-title">' + esc(r.name) + '</h2>' +
      (r.desc ? '<p class="rgt-result-desc">' + esc(r.desc) + '</p>' : '') +
      (simple ? '<p class="rgt-fine">Versi simpel: hanya langkah inti.</p>' : '') + routineSteps(r, simple) + '</div>';
    var tips = [];
    if (a.sun === 'sering') tips.push('Kamu sering di luar ruangan: pakai sunscreen tiap pagi dan ulangi setiap 2–3 jam.');
    if (a.irritate === 'ya' || a.type === 'sensitif') tips.push('Kulitmu mudah iritasi: coba produk baru satu per satu, oleskan dulu di belakang telinga sebelum ke wajah, dan jangan pakai peeling di malam yang sama dengan serum aktif.');
    tips.push('Hasil kuis ini rekomendasi umum, bukan diagnosis. Bila ada iritasi berat atau jerawat meradang, konsultasikan ke dokter kulit.');
    out += '<div class="rgt-dblock"><div class="rgt-dlabel">Tips untukmu</div><ul class="rgt-tips">' + tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    var sun = sunscreenFor(a);
    if (sun.p && r.steps.every(function (st) { return st.product !== sun.p.slug; })) {
      out += '<div class="rgt-dblock"><div class="rgt-dlabel">' + I.sun + ' Sunscreen yang cocok</div><p class="rgt-fine rgt-sun-why">Untuk kulitmu: ' + esc(sun.why) + '.</p>' +
        '<a class="rgt-step-prod" href="#/p/' + encodeURIComponent(sun.p.slug) + '"><img src="' + esc(img(sun.p)) + '" alt="" loading="lazy"><span><em>' + esc(sun.p.name) + '</em><b>' + (hasPrice(sun.p) ? rp(unitPrice(sun.p, cardVariant(sun.p))) : 'Harga segera tersedia') + '</b></span></a></div>';
    }
    var alt = routineBySlug[res.alt];
    if (alt) out += '<div class="rgt-dblock"><div class="rgt-dlabel">Alternatif</div>' + routineCard(alt) + '</div>';
    out += '<div class="rgt-dblock rgt-center"><button type="button" class="rgt-btn-ghost" data-quiz-restart>Ulangi Kuis</button></div>';
    return out + buySetBar(r, simple) + '</div>';
  }

  /* ---------- ulasan ---------- */
  var reviews = (D.reviews || []).filter(function (x) { return bySlug[x.product]; });
  var reviewState = { filter: 'all', more: false };
  // Jumlah ulasan asli per produk; toko hanya memuat 10 teratas, sisanya diambil dari server saat diminta.
  var reviewCounts = D.review_counts || {};
  var reviewPages = {}; // kunci slug|filter -> { items, total, loading, error }
  var REVIEW_PAGE = 20;
  function reviewApi() { return (D.home || '/').replace(/\/$/, '') + '/api/store/reviews'; }
  function loadReviewPage(slug, filter) {
    var key = slug + '|' + filter;
    var pg = reviewPages[key] || (reviewPages[key] = { items: [], total: 0, loading: false, error: false });
    if (pg.loading) return;
    pg.loading = true; pg.error = false;
    var url = reviewApi() + '?slug=' + encodeURIComponent(slug) + '&offset=' + pg.items.length + '&limit=' + REVIEW_PAGE + (filter === 'foto' ? '&photo=1' : '');
    fetch(url, { headers: { Accept: 'application/json' } }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (d) {
      pg.total = d.total || 0;
      (d.reviews || []).forEach(function (rv) {
        // Ulasan yang sudah ada di data toko dipakai ulang (agar lightbox tetap cocok).
        var have = null;
        for (var i = 0; i < reviews.length; i++) if (reviews[i].id === rv.id) { have = reviews[i]; break; }
        if (!have) { rv.preview = false; reviews.push(rv); have = rv; } // bukan bagian 10 teratas
        if (pg.items.indexOf(have) === -1) pg.items.push(have);
      });
      pg.loading = false;
      rerenderKeep();
    }).catch(function () {
      pg.loading = false; pg.error = true;
      rerenderKeep();
    });
  }

  function reviewItem(rv) {
    var idx = reviews.indexOf(rv);
    var meta = [rv.skin, rv.variant ? 'Varian: ' + rv.variant : ''].filter(Boolean).join(' · ');
    return '<li class="rgt-review"><div class="rgt-review-head"><span class="rgt-avatar" aria-hidden="true">' + esc((rv.name || '?').charAt(0).toUpperCase()) + '</span>' +
      '<span><b>' + esc(rv.name) + '</b><span class="rgt-stars" aria-label="Rating ' + rv.rating + ' dari 5">' + starRow(rv.rating) + '</span></span>' +
      (rv.source ? '<small class="rgt-review-src">via ' + esc(rv.source) + '</small>' : '') + '</div>' +
      (meta ? '<small class="rgt-review-meta">' + esc(meta) + '</small>' : '') +
      (rv.text ? '<p>' + esc(rv.text) + '</p>' : '') +
      (rv.photos.length ? '<div class="rgt-review-photos">' + rv.photos.map(function (ph, j) {
        return '<button type="button" data-lightbox="' + idx + ':' + j + '" aria-label="Lihat foto ulasan ' + (j + 1) + '"><img src="' + esc(ph) + '" alt="" loading="lazy"></button>';
      }).join('') + '</div>' : '') + '</li>';
  }
  function starRow(n) {
    var s = '';
    for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? 'on' : '') + '">★</i>';
    return s;
  }

  function productReviews(p) {
    var list = reviews.filter(function (rv) { return rv.product === p.slug && rv.preview !== false; });
    if (!list.length) return '';
    var cnt = reviewCounts[p.slug] || {};
    // Sama dengan ringkasan di halaman produk: rating produk, lalu rata-rata semua ulasan (server).
    var avg = p.rating || cnt.avg || list.reduce(function (s, rv) { return s + rv.rating; }, 0) / list.length;
    var withPhoto = list.filter(function (rv) { return rv.photos.length; });
    var totalAll = Math.max(cnt.all || 0, list.length), totalPhoto = Math.max(cnt.photo || 0, withPhoto.length);
    var foto = reviewState.filter === 'foto';
    var total = foto ? totalPhoto : totalAll;
    var shown, more = '';
    if (!reviewState.more) {
      shown = (foto ? withPhoto : list).slice(0, 3);
      if (total > shown.length) more = '<button type="button" class="rgt-btn-ghost rgt-more" data-review-more>Lihat semua ulasan (' + total + ')</button>';
    } else {
      var pg = reviewPages[p.slug + '|' + reviewState.filter];
      if (!pg) { loadReviewPage(p.slug, reviewState.filter); pg = reviewPages[p.slug + '|' + reviewState.filter]; }
      // Sebelum halaman pertama datang, tampilkan dulu ulasan yang sudah ada.
      shown = pg.items.length ? pg.items : (foto ? withPhoto : list);
      if (pg.loading) more = '<p class="rgt-review-loading" role="status">Memuat ulasan…</p>';
      else if (pg.error) more = '<button type="button" class="rgt-btn-ghost rgt-more" data-review-load>Gagal memuat. Coba lagi</button>';
      else if (pg.items.length < pg.total) more = '<button type="button" class="rgt-btn-ghost rgt-more" data-review-load>Muat ulasan lainnya (' + (pg.total - pg.items.length) + ' lagi)</button>';
    }
    return '<div class="rgt-dblock" id="rgt-reviews"><div class="rgt-dlabel">Ulasan Pembeli</div>' +
      '<div class="rgt-review-sum"><strong>' + avg.toFixed(1).replace('.', ',') + '</strong><span>/5</span>' +
      '<span class="rgt-stars" aria-hidden="true">' + starRow(Math.round(avg)) + '</span><small>' + totalAll + ' ulasan</small></div>' +
      '<div class="rgt-chips rgt-review-filter"><button type="button" data-review-filter="all" aria-pressed="' + !foto + '" class="' + (!foto ? 'on' : '') + '">Semua (' + totalAll + ')</button>' +
      '<button type="button" data-review-filter="foto" aria-pressed="' + foto + '" class="' + (foto ? 'on' : '') + '"' + (totalPhoto ? '' : ' disabled') + '>Dengan Foto (' + totalPhoto + ')</button></div>' +
      '<ul class="rgt-review-list">' + shown.map(reviewItem).join('') + '</ul>' + more + '</div>';
  }

  function reviewStrip() {
    var list = reviews.filter(function (rv) { return rv.preview !== false && rv.photos.length && rv.rating >= 4; }).slice(0, 10);
    if (!list.length) return '';
    return section('Ulasan Pembeli', '', '<div class="rgt-hscroll">' + list.map(function (rv) {
      var p = bySlug[rv.product], idx = reviews.indexOf(rv);
      return '<div class="rgt-review-card"><button type="button" class="rgt-review-card-img" data-lightbox="' + idx + ':0" aria-label="Lihat foto ulasan ' + esc(rv.name) + '"><img src="' + esc(rv.photos[0]) + '" alt="" loading="lazy">' +
        (rv.photos.length > 1 ? '<span>+' + (rv.photos.length - 1) + '</span>' : '') + '</button>' +
        '<div class="rgt-review-card-body"><span class="rgt-stars" aria-label="Rating ' + rv.rating + ' dari 5">' + starRow(rv.rating) + '</span>' +
        '<p>' + esc(rv.text) + '</p><small>' + esc(rv.name) + '</small>' +
        '<a href="#/p/' + encodeURIComponent(p.slug) + '/ulasan">' + esc(p.name) + '</a></div></div>';
    }).join('') + '</div>');
  }

  /* lightbox foto ulasan */
  var lb = null;
  function openLightbox(ri, pi) {
    var rv = reviews[ri];
    if (!rv) return;
    closeLightbox();
    lb = { photos: rv.photos, i: pi, back: document.activeElement };
    var el = document.createElement('div');
    el.className = 'rgt-lightbox';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Foto ulasan ' + rv.name);
    el.innerHTML = '<button type="button" class="rgt-lb-close" aria-label="Tutup">&times;</button>' +
      '<button type="button" class="rgt-lb-nav prev" aria-label="Foto sebelumnya">' + I.back + '</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button type="button" class="rgt-lb-nav next" aria-label="Foto berikutnya">' + I.chev + '</button>';
    document.body.appendChild(el);
    lb.el = el;
    el.addEventListener('click', function (e) {
      if (e.target === el || e.target.closest('.rgt-lb-close')) closeLightbox();
      else if (e.target.closest('.prev')) stepLightbox(-1);
      else if (e.target.closest('.next')) stepLightbox(1);
    });
    showLightbox();
    el.querySelector('.rgt-lb-close').focus();
  }
  function showLightbox() {
    var img2 = lb.el.querySelector('img');
    img2.src = lb.photos[lb.i];
    lb.el.querySelector('figcaption').textContent = (lb.i + 1) + ' / ' + lb.photos.length;
    var multi = lb.photos.length > 1;
    lb.el.querySelector('.prev').hidden = !multi;
    lb.el.querySelector('.next').hidden = !multi;
  }
  function stepLightbox(d) { lb.i = (lb.i + d + lb.photos.length) % lb.photos.length; showLightbox(); }
  function closeLightbox() {
    if (!lb) return;
    lb.el.remove();
    if (lb.back && lb.back.focus) lb.back.focus();
    lb = null;
  }
  document.addEventListener('keydown', function (e) {
    if (!lb) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') stepLightbox(-1);
    else if (e.key === 'ArrowRight') stepLightbox(1);
  });

  function buySet(slug, coreOnly) {
    var r = routineBySlug[slug];
    if (!r) return;
    var list = routineProducts(r, coreOnly).filter(function (p) { return p.stock !== 0 && hasPrice(p); });
    if (!list.length) { toast('Produk rutinitas belum tersedia'); return; }
    list.forEach(function (p) {
      var fv = firstVariant(p);
      var line = cart.filter(function (c) { return c.slug === p.slug && c.variant === fv; })[0];
      if (!line) cart.push({ slug: p.slug, variant: fv, vname: p.variants && p.variants[fv] ? p.variants[fv].name : '', qty: 1, on: true });
    });
    var keep = {};
    list.forEach(function (p) { keep[p.slug] = 1; });
    cart.forEach(function (c) { c.on = !!keep[c.slug]; });
    saveCart();
    track('AddToCart', {
      content_name: r.name, content_type: 'product_group', value: setTotal(list), _source: 'rutinitas',
      content_ids: list.map(function (p) { return String(p.id); }),
      contents: list.map(function (p) { return { id: String(p.id), quantity: 1, item_price: unitPrice(p, firstVariant(p)) }; })
    });
    location.hash = '#/keranjang';
  }

  /* ---------- router ---------- */
  var lastStoreScroll = 0;
  var lastRoute = '';
  function parseRoute() {
    var h = decodeURIComponent((location.hash || '#/').slice(1));
    var qs = '';
    var qi = h.indexOf('?');
    if (qi !== -1) { qs = h.slice(qi + 1); h = h.slice(0, qi); }
    var parts = h.split('/').filter(Boolean);
    return { parts: parts, qs: qs };
  }

  var renderedHash = null;
  var renderedHashChanged = false;
  function render() {
    renderedHashChanged = renderedHash !== location.hash;
    renderedHash = location.hash;
    var r = parseRoute();
    var p0 = r.parts[0] || '';
    var html, isStore = true;

    if (p0 === 'p' && bySlug[r.parts[1]]) {
      if (!detailState.slug || detailState.slug !== r.parts[1]) { detailState = { slug: r.parts[1], variant: firstVariant(bySlug[r.parts[1]]), qty: 1 }; reviewState = { filter: 'all', more: false }; }
      html = r.parts[2] === 'ulasan' ? viewReviewsPage(bySlug[r.parts[1]], r.parts[3] || '') : viewDetail(bySlug[r.parts[1]]);
      isStore = false;
    } else if (p0 === 'rutinitas' && routineBySlug[r.parts[1]]) {
      html = viewRoutine(routineBySlug[r.parts[1]]);
      isStore = false;
    } else if (p0 === 'rutinitas' && routines.length) {
      html = storeView('rutinitas', viewRutinitas());
    } else if (p0 === 'kuis' && routines.length) {
      // Masuk kuis dari halaman lain: mulai dari pertanyaan pertama.
      if (!r.parts[1] && lastRoute !== 'kuis') quiz = { i: 0, a: {} };
      html = r.parts[1] === 'hasil' ? viewQuizResult() : viewQuiz();
      isStore = false;
    } else if (p0 === 'scan' && SPACE) {
      html = viewScan();
      isStore = false;
    } else if (p0 === 'keranjang') {
      if (lastRoute !== 'keranjang') { cartEdit = false; cartSum = false; }
      html = viewCart();
      isStore = false;
    } else if (p0 === 'produk') {
      if (/sort=terlaris/.test(r.qs)) sortState = { key: 'terlaris', dir: 'asc' };
      html = storeView('produk', viewProduk());
    } else if (p0 === 'kategori' && r.parts[1]) {
      var c = catBySlug[r.parts[1]];
      var list = products.filter(function (p) { return p.categories.indexOf(r.parts[1]) !== -1; });
      html = storeView('kategori', '<div class="rgt-crumb"><a href="#/kategori">' + I.back + '</a><b>' + esc(c ? c.name : 'Kategori') + '</b><span>' + list.length + ' produk</span></div>' + viewProduk(list));
    } else if (p0 === 'kategori') {
      html = storeView('kategori', viewKategori());
    } else if (p0 === 'membership' && D.membership && D.membership.enabled) {
      html = storeView('membership', viewMembership());
    } else if (p0 === 'cari') {
      var q = (r.parts.slice(1).join('/') || '').toLowerCase();
      var found = products.filter(function (p) { return searchMatch(p, q); });
      html = storeView('produk', '<div class="rgt-crumb"><b>Hasil "' + esc(q) + '"</b><span>' + found.length + ' produk</span></div>' + viewProduk(found), q);
    } else {
      html = storeView('toko', viewToko());
    }

    lastRoute = p0 + (r.parts[1] ? '/' + r.parts[1] : '');
    trackRoute(r, p0);
    var wasStore = !!app.querySelector('.rgt-store');
    var prevTabs = app.querySelector('.rgt-tabs');
    var prevTab = prevTabs ? prevTabs.getAttribute('data-tab') : '';
    var prevInk = prevTabs ? prevTabs.querySelector('.rgt-tab-ink') : null;
    var prevInkBox = prevInk ? { l: prevInk.offsetLeft, w: prevInk.offsetWidth } : null;
    // Pindah antar tab toko: sampul & baris tab tetap, hanya isi tab yang diganti.
    var swapped = isStore && wasStore && swapTab(html, prevTab);
    if (!swapped) {
      endTabAnim();
      app.innerHTML = html;
      placeInk(prevInkBox);
      var newTabs = app.querySelector('.rgt-tabs');
      var newTab = newTabs ? newTabs.getAttribute('data-tab') : '';
      if (prevTab && newTab && prevTab !== newTab && !reducedMotion()) {
        var order = tabList().map(function (x) { return x[0]; });
        var body = app.querySelector('.rgt-body');
        if (body) body.classList.add(order.indexOf(newTab) > order.indexOf(prevTab) ? 'rgt-in-right' : 'rgt-in-left');
      }
    }
    rememberTab(isStore ? html : '');
    applyPullHint();
    onScrollBar();
    watchReviewMore();
    if (rvx.search && !rvx.q && app.querySelector('[data-rv-qform] input') && renderedHashChanged) app.querySelector('[data-rv-qform] input').focus();
    app.className = 'rgt-app' + (isStore ? '' : ' rgt-full');
    // Pop-up LIVE hanya di halaman toko, supaya tidak menutupi tombol di detail, kuis & keranjang.
    // Pop-up LIVE tidak menutupi keranjang dan halaman Penilaian & Ulasan (seperti Shopee).
    applyLiveBrand(pageBrand(p0, r.parts));
    setLiveShown(p0 !== 'keranjang' && p0 !== 'scan' && !(p0 === 'p' && r.parts[2] === 'ulasan'));
    updateCartBadge();
    syncGlowNav(p0);
    if (SPACE) syncScan(p0 === 'scan');

    if (!isStore) {
      var anchor = null;
      window.scrollTo(0, Math.max(0, (anchor || app).getBoundingClientRect().top + window.pageYOffset - (anchor ? 60 : 0)));
    } else if (swapped) {
      // Posisi gulir sudah diatur swapTab.
    } else if (wasStore) {
      // Pindah tab: posisikan tab di atas layar, jangan lompat ke paling atas.
      var tabsEl = app.querySelector('.rgt-tabs');
      if (tabsEl && window.pageYOffset > tabsEl.offsetTop) window.scrollTo(0, tabsEl.getBoundingClientRect().top + window.pageYOffset - 56);
    } else if (lastStoreScroll) {
      window.scrollTo(0, lastStoreScroll);
    }
  }


  /* Perpindahan tab toko (Toko / Produk / Kategori / ...): hanya isi tab (.rgt-body) yang diganti,
     isi lama bergeser keluar sambil memudar dan isi baru masuk dari arah tab. Posisi gulir tiap tab
     diingat, dan isi tab yang tidak berubah dipakai ulang tanpa digambar ulang. */
  var BODY_OPEN = '<div class="rgt-body">', BODY_CLOSE = '</div></div>';
  var tabScroll = {}, bodyCache = {}, tabCur = null, tabAnim = null;
  function reducedMotion() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  // Bagian halaman toko sebelum isi tab, dengan tanda tab aktif dihapus: kalau sama, sampul & baris tab tidak perlu digambar ulang.
  function tabShell(html) {
    var i = html.indexOf(BODY_OPEN);
    return i === -1 ? '' : html.slice(0, i).replace(/ class="(?:on)?"| aria-current="page"| data-tab="[^"]*"/g, '');
  }
  function tabBody(html) {
    var i = html.indexOf(BODY_OPEN);
    return i === -1 ? null : html.slice(i + BODY_OPEN.length, html.length - BODY_CLOSE.length);
  }
  function tabOf(html) { var m = /<nav class="rgt-tabs"[^>]* data-tab="([^"]*)"/.exec(html); return m ? m[1] : ''; }
  function rememberTab(html) {
    var body = app.querySelector('.rgt-store > .rgt-body');
    tabCur = html && body ? { tab: tabOf(html), shell: tabShell(html), body: tabBody(html), el: body } : null;
  }
  // Selesaikan animasi yang masih berjalan (mis. pengunjung menekan tab lain dengan cepat).
  function endTabAnim() {
    if (!tabAnim) return;
    var a = tabAnim; tabAnim = null;
    a.anims.forEach(function (x) { try { x.cancel(); } catch (e) { /* abaikan */ } });
    if (a.old && a.old.parentNode) a.old.remove();
    if (a.old) a.old.removeAttribute('style');
  }
  // Batas gulir saat isi tab tepat di bawah baris tab yang menempel di atas layar.
  function tabAnchor(store, nav) {
    var top = parseFloat(getComputedStyle(nav).top) || 0;
    var body = store.querySelector('.rgt-body');
    return body.getBoundingClientRect().top + window.pageYOffset - nav.offsetHeight - top;
  }
  function swapTab(html, prevTab) {
    var store = app.querySelector('.rgt-store'), nav = store && store.querySelector('.rgt-tabs');
    var old = store && store.querySelector('.rgt-store > .rgt-body');
    var next = tabOf(html), inner = tabBody(html);
    if (!nav || !old || !tabCur || tabCur.el !== old || !next || inner === null || tabCur.shell !== tabShell(html)) return false;
    endTabAnim();
    var y = window.pageYOffset, anchor = tabAnchor(store, nav), same = next === prevTab;
    tabScroll[prevTab] = y;
    if (!same) bodyCache[prevTab] = { body: tabCur.body, el: old };
    var c = !same && bodyCache[next];
    var fresh;
    if (c && c.body === inner && c.el !== old) { fresh = c.el; fresh.removeAttribute('style'); fresh.className = 'rgt-body'; }
    else { fresh = document.createElement('div'); fresh.className = 'rgt-body'; fresh.innerHTML = inner; }
    // Tandai tab aktif di baris tab yang sama; garis bawah meluncur ke tab baru.
    var href = (tabList().filter(function (x) { return x[0] === next; })[0] || [])[2];
    nav.setAttribute('data-tab', next);
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
      var on = a.getAttribute('href') === href;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    placeInk(null);
    // Gulir: sampul masih terlihat → tetap di tempat. Sudah lewat → ke posisi terakhir tab itu (minimal di bawah baris tab).
    // Tab pendek bisa membuat halaman tidak bisa digulir sampai batas itu; anggap tetap "menempel".
    var stuck = y >= Math.min(anchor, document.documentElement.scrollHeight - window.innerHeight) - 4;
    var target = y;
    if (same) target = y > anchor ? anchor : y;
    else if (stuck) target = Math.max(anchor, tabScroll[next] || 0);
    var animate = !same && !reducedMotion() && typeof fresh.animate === 'function';
    if (!animate) {
      old.replaceWith(fresh);
      if (target !== y) window.scrollTo(0, target);
      return true;
    }
    // Isi lama tetap di posisi layarnya sambil keluar; isi baru masuk dari arah tab.
    var order = tabList().map(function (x) { return x[0]; });
    var dir = order.indexOf(next) > order.indexOf(prevTab) ? 1 : -1;
    var oldTop = old.offsetTop, fromX = old.style.transform || 'none', fromO = old.style.opacity || '1';
    if (getComputedStyle(store).position === 'static') store.style.position = 'relative';
    old.parentNode.insertBefore(fresh, old);
    old.style.transition = 'none';
    old.style.position = 'absolute'; old.style.left = '0'; old.style.right = '0';
    old.style.pointerEvents = 'none'; old.setAttribute('aria-hidden', 'true');
    if (target !== y) window.scrollTo(0, target);
    old.style.top = (oldTop + (window.pageYOffset - y)) + 'px';
    var inFrom = fresh === (c && c.el) ? 20 : 28;
    var outA = old.animate([{ opacity: fromO, transform: fromX }, { opacity: 0, transform: 'translateX(' + (-dir * 28) + 'px)' }],
      { duration: 160, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    var inA = fresh.animate([{ opacity: 0, transform: 'translateX(' + (dir * inFrom) + 'px)' }, { opacity: 1, transform: 'none' }],
      { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
    var anim = tabAnim = { old: old, anims: [outA, inA] };
    // Animasi keluar memakai fill "forwards": batalkan setelah selesai supaya isi tab ini tampil normal saat dipakai ulang.
    outA.onfinish = function () { if (tabAnim === anim) { tabAnim = null; old.remove(); outA.cancel(); old.removeAttribute('style'); } };
    return true;
  }

  // Garis bawah tab bergeser dari tab lama ke tab baru.
  function placeInk(from) {
    var nav = app.querySelector('.rgt-tabs');
    var ink = nav && nav.querySelector('.rgt-tab-ink');
    var on = nav && nav.querySelector('a.on');
    if (!ink || !on) return;
    var to = { l: on.offsetLeft + on.offsetWidth * 0.2, w: on.offsetWidth * 0.6 };
    if (from && from.w) {
      ink.style.transition = 'none';
      ink.style.transform = 'translateX(' + from.l + 'px)'; ink.style.width = from.w + 'px';
      void ink.offsetWidth;
      ink.style.transition = '';
    }
    ink.style.transform = 'translateX(' + to.l + 'px)'; ink.style.width = to.w + 'px';
  }
  window.addEventListener('resize', function () { placeInk(null); });

  // Geser kiri/kanan di isi tab untuk pindah tab.
  (function swipeTabs() {
    // Isi tab ikut bergerak bersama jari, garis bawah tab ikut bergeser; lepas cukup jauh/cepat → pindah tab.
    var x0 = null, y0 = 0, t0 = 0, lock = '', dx = 0, body = null, nav = null, list = null, i = -1;
    function inkAt(k) { var a = nav.querySelectorAll('a')[k]; return a ? { l: a.offsetLeft + a.offsetWidth * 0.2, w: a.offsetWidth * 0.6 } : null; }
    function reset(animated) {
      if (body) {
        body.style.transition = animated ? 'transform .22s cubic-bezier(.2,.8,.2,1), opacity .22s' : '';
        body.style.transform = ''; body.style.opacity = '';
        var b = body;
        if (animated) setTimeout(function () { if (!tabAnim || tabAnim.old !== b) b.style.transition = ''; }, 260);
      }
      var ink = nav && nav.querySelector('.rgt-tab-ink');
      if (ink) { ink.style.transition = ''; placeInk(null); }
    }
    app.addEventListener('touchstart', function (e) {
      x0 = null; lock = ''; dx = 0;
      if (e.touches.length !== 1 || !e.target.closest('.rgt-store .rgt-body') || e.target.closest('.rgt-hscroll, .rgt-banners, .rgt-sortbar, input, textarea')) return;
      body = app.querySelector('.rgt-store > .rgt-body'); nav = app.querySelector('.rgt-tabs');
      if (!body || !nav || tabAnim) return;
      list = tabList().map(function (x) { return x[0]; });
      i = list.indexOf(nav.getAttribute('data-tab'));
      if (i === -1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
    }, { passive: true });
    app.addEventListener('touchmove', function (e) {
      if (x0 === null) return;
      var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (!lock) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        lock = Math.abs(mx) > Math.abs(my) * 1.3 ? 'x' : 'y';
        if (lock === 'y') { x0 = null; return; }
      }
      dx = mx;
      var k = i + (dx < 0 ? 1 : -1), has = k >= 0 && k < list.length;
      var w = Math.max(1, app.clientWidth);
      var move = has ? dx * 0.5 : dx * 0.15;
      if (reducedMotion()) return;
      body.style.transition = 'none';
      body.style.transform = 'translateX(' + move + 'px)';
      body.style.opacity = String(1 - Math.min(0.5, Math.abs(move) / w));
      var ink = nav.querySelector('.rgt-tab-ink'), a = inkAt(i), b = has ? inkAt(k) : null;
      if (ink && a && b) {
        var f = Math.min(1, Math.abs(dx) / (w * 0.6));
        ink.style.transition = 'none';
        ink.style.transform = 'translateX(' + (a.l + (b.l - a.l) * f) + 'px)';
        ink.style.width = (a.w + (b.w - a.w) * f) + 'px';
      }
    }, { passive: true });
    function end(e) {
      if (x0 === null) return;
      if (lock === 'x' && e.changedTouches && e.changedTouches[0]) dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (lock !== 'x') return;
      var dt = Math.max(1, Date.now() - t0), k = i + (dx < 0 ? 1 : -1);
      var go = k >= 0 && k < list.length && (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && Math.abs(dx) / dt > 0.35));
      if (!go) { reset(true); return; }
      var ink = nav.querySelector('.rgt-tab-ink');
      if (ink) ink.style.transition = '';
      location.hash = tabList()[k][2];
    }
    app.addEventListener('touchend', end, { passive: true });
    app.addEventListener('touchcancel', function () { if (x0 !== null && lock === 'x') reset(true); x0 = null; }, { passive: true });
  })();

  // Bar cari putih muncul setelah header sampul lewat.
  function onScrollBar() {
    if (SPACE) syncSpacePeek();
    var bar = app.querySelector('.rgt-fixedbar');
    var cov = app.querySelector('[data-cover]');
    if (!bar || !cov) return;
    var r = app.getBoundingClientRect();
    bar.style.left = r.left + 'px'; bar.style.width = r.width + 'px';
    var show = cov.getBoundingClientRect().bottom < 60;
    if (show !== bar.classList.contains('is-on') || !bar.getAttribute('data-init')) {
      bar.setAttribute('data-init', '1');
      bar.classList.toggle('is-on', show);
      bar.setAttribute('aria-hidden', String(!show));
      Array.prototype.forEach.call(bar.querySelectorAll('a, input, button'), function (x) { x.tabIndex = show ? 0 : -1; });
    }
  }
  window.addEventListener('scroll', onScrollBar, { passive: true });
  window.addEventListener('resize', onScrollBar);

  // Render ulang tanpa menggeser posisi layar (untuk filter ulasan & pilihan kuis).
  function rerenderKeep() {
    var y = window.pageYOffset;
    render();
    window.scrollTo(0, y);
  }

  function updateCartBadge() {
    refreshLiveCounts();
    var n = cart.reduce(function (s, c) { return s + (bySlug[c.slug] ? c.qty : 0); }, 0);
    var els = app.querySelectorAll('.rgt-cart-count');
    for (var i = 0; i < els.length; i++) { els[i].textContent = n > 99 ? '99+' : n; els[i].style.display = n ? '' : 'none'; }
  }

  /* ---------- event ---------- */
  app.addEventListener('click', function (e) {
    var t = e.target.closest('button, a');
    if (!t || !app.contains(t)) return;

    if (t.hasAttribute('data-openlive')) { e.preventDefault(); openLiveFull(); return; }
    if (SPACE && onSpaceClick(t)) return;
    if (t.hasAttribute('data-back')) {
      e.preventDefault();
      var atRoot = (location.hash || '#/').replace(/^#\/?/, '') === '';
      if (atRoot) window.location.href = D.home || '/';
      else if (navCount > 0) history.back();
      else location.hash = '#/';
      return;
    }
    if (t.hasAttribute('data-follow')) {
      followed = !followed; store.set('rgt_follow', followed);
      t.classList.toggle('on', followed); t.textContent = followed ? 'Mengikuti' : '+ Ikuti';
      toast(followed ? 'Kamu mengikuti toko ini' : 'Berhenti mengikuti');
      return;
    }
    if (t.hasAttribute('data-claim')) {
      var code = t.getAttribute('data-claim');
      var cv = (D.vouchers || []).filter(function (x) { return x.code === code; })[0];
      if (claimed.indexOf(code) === -1) {
        claimed.push(code); store.set('rgt_claimed', claimed);
        track('ClaimVoucher', { _code: code });
        if (cv && !isShip(cv)) { chosenVoucher = code; store.set('rgt_voucher', code); }
        toast('Voucher ' + code + ' berhasil diklaim');
        var all = app.querySelectorAll('[data-claim="' + code + '"]');
        for (var k = 0; k < all.length; k++) {
          all[k].classList.add('ghost');
          if (cv && isShip(cv)) { all[k].textContent = 'Diklaim'; all[k].disabled = true; } else { all[k].textContent = 'Pakai'; }
        }
      } else {
        chosenVoucher = code; store.set('rgt_voucher', code);
        location.hash = '#/keranjang';
      }
      return;
    }
    if (t.hasAttribute('data-sort')) {
      var key = t.getAttribute('data-sort');
      if (key === 'harga' && sortState.key === 'harga') sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
      else sortState = { key: key, dir: 'asc' };
      render();
      return;
    }
    if (t.hasAttribute('data-pd-sheet')) { markInterest(bySlug[detailState.slug], 'buka_pilihan'); openPdSheet(t.getAttribute('data-pd-sheet')); return; }
    if (t.hasAttribute('data-pd-desc')) { detailState.descOpen = !detailState.descOpen; rerenderKeep(); return; }
    if (t.hasAttribute('data-variant')) {
      detailState.variant = +t.getAttribute('data-variant');
      if (bySlug[detailState.slug]) { track('SelectVariant', productParams(bySlug[detailState.slug], detailState.variant)); markInterest(bySlug[detailState.slug], 'pilih_varian'); }
      render();
      return;
    }
    if (t.hasAttribute('data-qty')) {
      var box = t.closest('[data-qtykey]');
      var qk = box.getAttribute('data-qtykey');
      var delta = +t.getAttribute('data-qty');
      if (qk === 'd') {
        var dp = bySlug[detailState.slug];
        var dmax = dp ? maxQty(dp, detailState.variant) : MAX_QTY;
        detailState.qty = Math.max(1, Math.min(dmax, detailState.qty + delta));
        box.querySelector('span').textContent = detailState.qty;
        if (SPACE && dp) syncSpaceQty(dp);
      } else {
        var line = cartLines()[+qk.slice(1)];
        if (line) {
          var lp = bySlug[line.slug];
          var lmax = maxQty(lp, line.variant);
          line.qty = Math.max(1, Math.min(lmax, line.qty + delta));
          saveCart(); rerenderKeep();
        }
      }
      return;
    }
    if (t.hasAttribute('data-add') || t.hasAttribute('data-buynow')) {
      var sp = bySlug[t.getAttribute('data-add') || t.getAttribute('data-buynow')];
      if (!sp) return;
      if (addToCart(sp, detailState.variant, detailState.qty) === false) return;
      if (t.hasAttribute('data-buynow')) {
        cart.forEach(function (c) { c.on = c.slug === sp.slug && c.variant === detailState.variant; });
        saveCart();
        location.hash = '#/keranjang';
      } else {
        cartAdded(sp, detailState.variant, t);
      }
      return;
    }
    if (t.hasAttribute('data-cart-edit')) { cartEdit = t.getAttribute('data-cart-edit') === 'on' ? true : !cartEdit; cartSum = false; rerenderKeep(); return; }
    if (t.hasAttribute('data-cart-voucher')) { openCartVoucher(); return; }
    if (t.hasAttribute('data-cart-sum')) { cartSum = !cartSum; rerenderKeep(); return; }
    if (t.hasAttribute('data-cart-del')) {
      var gone = cartLines().filter(function (c) { return c.on; });
      if (!gone.length) return;
      gone.forEach(function (c) { if (bySlug[c.slug]) track('RemoveFromCart', productParams(bySlug[c.slug], c.variant, c.qty)); });
      cart = cart.filter(function (c) { return gone.indexOf(c) === -1; });
      if (!cartLines().length) cartEdit = false;
      saveCart(); rerenderKeep(); toast(gone.length + ' produk dihapus');
      return;
    }
    if (t.hasAttribute('data-remove')) {
      var rl = cartLines()[+t.getAttribute('data-remove')];
      if (rl && bySlug[rl.slug]) track('RemoveFromCart', productParams(bySlug[rl.slug], rl.variant, rl.qty));
      cart = cart.filter(function (c) { return c !== rl; });
      if (!cartLines().length) cartEdit = false;
      saveCart(); rerenderKeep();
      return;
    }
    if (t.hasAttribute('data-pick')) {
      var pc = t.getAttribute('data-pick');
      chosenVoucher = chosenVoucher === pc ? '' : pc;
      if (chosenVoucher && claimed.indexOf(pc) === -1) { claimed.push(pc); store.set('rgt_claimed', claimed); }
      store.set('rgt_voucher', chosenVoucher);
      render();
      return;
    }
    if (t.hasAttribute('data-buyset')) { buySet(t.getAttribute('data-buyset'), t.hasAttribute('data-core')); return; }
    if (t.hasAttribute('data-lightbox')) {
      var lbp = t.getAttribute('data-lightbox').split(':');
      openLightbox(+lbp[0], +lbp[1]);
      return;
    }
    if (t.hasAttribute('data-rv-help')) {
      var hid = +t.getAttribute('data-rv-help'), voted = store.get('rgt_helpful', []) || [];
      if (voted.indexOf(hid) !== -1) return;
      voted.push(hid); store.set('rgt_helpful', voted.slice(-500));
      reviews.forEach(function (x) { if (x.id === hid) x.helpful = (x.helpful || 0) + 1; });
      rerenderKeep();
      fetch(reviewApi() + '/helpful', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: hid }) }).catch(function () { /* abaikan */ });
      return;
    }
    if (t.hasAttribute('data-rv-open')) { rvx.open[t.getAttribute('data-rv-open')] = true; rerenderKeep(); return; }
    if (t.hasAttribute('data-rv-f')) {
      var fk = t.getAttribute('data-rv-f');
      if (fk === 'star') { rvx.starSheet = !rvx.starSheet; rerenderKeep(); return; }
      rvx.photo = fk === 'photo' ? !rvx.photo : false;
      if (fk === 'all') { rvx.rating = 0; rvx.kw = ''; rvx.q = ''; rvx.gallery = false; rvx.search = false; }
      rvx.starSheet = false; rerenderKeep(); return;
    }
    if (t.hasAttribute('data-rv-star')) { var sn = +t.getAttribute('data-rv-star'); rvx.rating = rvx.rating === sn ? 0 : sn; rvx.starSheet = false; rerenderKeep(); return; }
    if (t.hasAttribute('data-rv-kw')) { var kk = t.getAttribute('data-rv-kw'); rvx.kw = rvx.kw === kk ? '' : kk; rvx.gallery = false; rerenderKeep(); return; }
    if (t.hasAttribute('data-rv-gallery')) { rvx.gallery = !rvx.gallery; rerenderKeep(); return; }
    if (t.hasAttribute('data-rv-search')) {
      rvx.search = !rvx.search; if (!rvx.search) rvx.q = '';
      rerenderKeep();
      var si = app.querySelector('[data-rv-qform] input'); if (si) si.focus();
      return;
    }
    if (t.hasAttribute('data-rv-retry')) { var rr = parseRoute(); rvLoad(rr.parts[3] === 'toko' ? '' : rr.parts[1]); rerenderKeep(); return; }
    if (t.hasAttribute('data-rv-top')) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (t.hasAttribute('data-review-filter') || t.hasAttribute('data-review-load') || t.hasAttribute('data-review-more') || t.hasAttribute('data-lightbox')) markReviews(bySlug[detailState.slug]);
    if (t.hasAttribute('data-review-filter')) { reviewState = { filter: t.getAttribute('data-review-filter'), more: reviewState.more }; rerenderKeep(); return; }
    if (t.hasAttribute('data-review-load')) { loadReviewPage(detailState.slug, reviewState.filter); rerenderKeep(); return; }
    if (t.hasAttribute('data-review-more')) { reviewState.more = true; rerenderKeep(); return; }
    if (t.hasAttribute('data-quiz-opt')) {
      var qq = QUIZ[quiz.i], val = t.getAttribute('data-quiz-opt');
      if (qq.multi) {
        var cur = (quiz.a[qq.key] || []).slice();
        var at = cur.indexOf(val);
        if (at !== -1) cur.splice(at, 1);
        else if (cur.length < qq.multi) cur.push(val);
        else { toast('Pilih maksimal ' + qq.multi); return; }
        quiz.a[qq.key] = cur;
        rerenderKeep();
      } else {
        quiz.a[qq.key] = val;
        if (quiz.i < QUIZ.length - 1) { quiz.i++; render(); } else finishQuiz();
      }
      return;
    }
    if (t.hasAttribute('data-quiz-next')) { if (quiz.i < QUIZ.length - 1) { quiz.i++; render(); } else finishQuiz(); return; }
    if (t.hasAttribute('data-quiz-prev')) { if (quiz.i > 0) { quiz.i--; render(); } return; }
    if (t.hasAttribute('data-quiz-restart')) { quiz = { i: 0, a: {} }; location.hash = '#/kuis'; return; }
    if (t.tagName === 'A' && t.getAttribute('href') === '#/kuis') { quiz = { i: 0, a: {} }; }
    if (t.hasAttribute('data-checkout')) {
      checkout();
      return;
    }
    if (t.tagName === 'A' && t.getAttribute('href') && t.getAttribute('href').charAt(0) === '#' && app.querySelector('.rgt-store')) {
      lastStoreScroll = window.pageYOffset;
    }
  });

  app.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-cart-all')) {
      var on = t.checked;
      cartLines().forEach(function (c) { c.on = on; });
      saveCart(); rerenderKeep();
      return;
    }
    if (t.hasAttribute('data-toggle')) {
      var l = cartLines()[+t.getAttribute('data-toggle')];
      if (l) { l.on = t.checked; saveCart(); rerenderKeep(); }
    }
  });

  app.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.hasAttribute('data-rv-qform')) { e.preventDefault(); rvx.q = f.q.value.trim(); rvx.gallery = false; rerenderKeep(); return; }
    if (!f.hasAttribute('data-search')) return;
    e.preventDefault();
    var q = f.q.value.trim();
    location.hash = q ? '#/cari/' + encodeURIComponent(q) : '#/produk';
  });

  // Carousel banner (tema appleseed): titik mengikuti posisi geser, titik bisa diklik,
  // dan pindah sendiri tiap 4,5 detik kecuali baru saja disentuh.
  var carouselTouched = 0;
  function carouselIndex(t) { return Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); }
  function carouselGo(t, i) { t.scrollTo({ left: i * t.clientWidth, behavior: 'smooth' }); }
  app.addEventListener('scroll', function (e) {
    var t = e.target;
    if (!t.classList || !t.classList.contains('rgt-carousel-track')) return;
    var dots = t.parentNode.querySelectorAll('.rgt-carousel-dots button'), k = carouselIndex(t);
    for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === k);
  }, true);
  app.addEventListener('pointerdown', function (e) {
    if (e.target.closest && e.target.closest('.rgt-carousel')) carouselTouched = Date.now();
  }, true);
  app.addEventListener('click', function (e) {
    var d = e.target.closest && e.target.closest('.rgt-carousel-dots button');
    if (!d) return;
    carouselTouched = Date.now();
    carouselGo(d.closest('.rgt-carousel').querySelector('.rgt-carousel-track'), +d.getAttribute('data-slide'));
  });
  setInterval(function () {
    if (document.hidden || Date.now() - carouselTouched < 6000) return;
    var tracks = app.querySelectorAll('.rgt-carousel-track');
    for (var i = 0; i < tracks.length; i++) {
      var t = tracks[i], n = t.children.length;
      if (n > 1 && t.clientWidth) carouselGo(t, (carouselIndex(t) + 1) % n);
    }
  }, 4500);

  // Galeri detail bisa ditarik dengan mouse juga (di HP sudah bisa digeser dengan jari).
  (function galleryMouseDrag() {
    var g = null, x0 = 0, s0 = 0, moved = false;
    app.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      g = e.target.closest && e.target.closest('.rgt-pd-media .rgt-gallery');
      if (!g) return;
      x0 = e.clientX; s0 = g.scrollLeft; moved = false;
      g.classList.add('is-drag');
      e.preventDefault();
    });
    window.addEventListener('pointermove', function (e) {
      if (!g) return;
      var dx = e.clientX - x0;
      if (Math.abs(dx) > 4) moved = true;
      g.scrollLeft = s0 - dx;
    });
    window.addEventListener('pointerup', function (e) {
      if (!g) return;
      var t = g, w = t.clientWidth, dx = e.clientX - x0;
      var i = Math.round(s0 / w) + (dx < -w * 0.15 ? 1 : dx > w * 0.15 ? -1 : 0);
      i = Math.max(0, Math.min(t.children.length - 1, i));
      t.classList.remove('is-drag');
      t.scrollTo({ left: i * w, behavior: 'smooth' });
      g = null;
      if (moved) { var stop = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', stop, { capture: true, once: true }); setTimeout(function () { window.removeEventListener('click', stop, true); }, 50); }
    });
  })();

  app.addEventListener('scroll', function (e) {
    var g = e.target;
    if (!g.classList || !g.classList.contains('rgt-gallery')) return;
    var c = app.querySelector('.rgt-gallery-count');
    if (c) c.textContent = (Math.round(g.scrollLeft / g.clientWidth) + 1) + '/' + g.children.length;
  }, true);

  var navCount = 0;
  window.addEventListener('hashchange', function () {
    navCount++;
    // #/live hanya membuka layar Live di atas halaman yang sedang tampil.
    if (isLiveRoute()) { if (!liveFull) openLiveFull(); return; }
    if (liveFull) closeLiveFull();
    // Kembali dari Live ke halaman yang masih tampil di belakangnya: tidak perlu digambar ulang (posisi gulir tetap).
    if (location.hash === renderedHash) return;
    closePdSheet(); closeCartVoucher(); render();
  });

  // Pengunjung yang langsung masuk ke halaman produk/keranjang (mis. dari iklan) tidak punya riwayat
  // toko, jadi tombol/gestur "kembali" HP menutup website. Sisipkan halaman depan toko di riwayat
  // sebelum halaman ini, supaya "kembali" membuka halaman depan toko.
  // Dilakukan saat sentuhan/klik pertama: Chrome & browser turunannya melewati entri riwayat yang
  // dibuat tanpa interaksi pengguna, jadi kalau dibuat saat halaman dimuat, entri itu tidak berguna.
  (function seedHomeHistory() {
    var route = function () { return (location.hash || '#/').replace(/^#\/?/, ''); };
    if (!route() || !window.history || !history.pushState) return;
    if (history.state && history.state.rgtHome) return; // sudah pernah disisipkan (mis. setelah reload)
    var done = false;
    var events = ['pointerup', 'touchend', 'mousedown', 'keydown'];
    function seed() {
      if (done) return;
      done = true;
      events.forEach(function (ev) { document.removeEventListener(ev, seed, true); });
      if (!route() || navCount > 0) return; // sudah pindah halaman di dalam toko: riwayat toko sudah ada
      var here = location.href;
      try {
        history.replaceState({ rgtHome: 1 }, '', location.pathname + location.search + '#/');
        history.pushState({ rgtHome: 1 }, '', here);
        navCount = 1; // tombol kembali di header memakai history.back()
      } catch (e) { /* abaikan */ }
    }
    events.forEach(function (ev) { document.addEventListener(ev, seed, true); });
  })();

  setInterval(function () {
    var els = app.querySelectorAll('[data-end]');
    var expired = false;
    for (var i = 0; i < els.length; i++) {
      var end = +els[i].getAttribute('data-end');
      if (end <= now()) expired = true;
      if (els[i].classList.contains('rgt-digits')) els[i].innerHTML = digitsInner(end);
      else els[i].textContent = countdownText(end);
    }
    if (expired) rerenderKeep();
  }, 1000);

  /* ---------- chat dengan penjual ---------- */
  // Pembeli mengisi nama + nomor WA sekali; token rahasia disimpan di browser. Pesan dicek tiap ±3 detik
  // selama panel terbuka. Balasan admin datang dari dashboard (menu Chat).
  var chat = { token: store.get('rgt_chat_token', ''), msgs: [], last: 0, product: '', timer: 0, el: null, busy: false };
  function chatApi(path) { return (D.home || '/').replace(/\/$/, '') + '/api/chat/' + path; }
  function chatFetch(path, body) {
    return fetch(chatApi(path), body ? { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) }
      : { headers: { Accept: 'application/json' }, cache: 'no-store' }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (d) {
        if (!res.ok || d.success === false) { var e = new Error(d.message || 'Gagal terhubung. Coba lagi.'); e.status = res.status; throw e; }
        return d;
      });
    });
  }
  function chatTime(iso) {
    var d = new Date(iso);
    return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
  }
  // Kartu produk di dalam chat (seperti Shopee): foto, nama, COD, rating, harga, tombol keranjang + beli.
  function chatPriceHtml(p) {
    var price = showPrice(p, cardVariant(p)), pct = discountPct(p, price, strikePrice(p, cardVariant(p)));
    return '<span class="rgt-cf-price">' + rp(price) + (pct ? '<em>-' + pct + '%</em>' : '') + (pvActive(p, cardVariant(p)) ? '<i class="rgt-cf-vic" aria-label="Harga dengan voucher">' + I.ticket + '</i>' : '') + '</span>';
  }
  function chatProductCard(slug) {
    var p = bySlug[slug];
    if (!p) return '';
    var withV = pvActive(p, cardVariant(p));
    return '<div class="rgt-cf-card"><a class="rgt-cf-cardtop rgt-chat-prod" href="#/p/' + encodeURIComponent(p.slug) + '">' +
      '<span class="rgt-cf-cardimg"><img src="' + esc(img(p)) + '" alt="" loading="lazy">' + (p.sold ? '<small>' + shortNum(p.sold) + ' terjual</small>' : '') + '</span>' +
      '<span class="rgt-cf-cardinfo"><b>' + esc(p.name) + '</b><span class="rgt-cf-cod">COD</span>' +
      '<span class="rgt-cf-meta"><i>' + I.truck + '&lt; 2 Hari</i>' + (p.rating ? '<i><span class="rgt-star">★</span>' + Number(p.rating).toFixed(1) + '</i>' : '') + '</span>' +
      chatPriceHtml(p) + '</span></a>' +
      '<div class="rgt-cf-cardbtns"><button type="button" class="rgt-cf-cartbtn" data-chat-cart="' + esc(p.slug) + '" aria-label="Masukkan keranjang">' + I.cart + '</button>' +
      '<button type="button" class="rgt-cf-buybtn" data-chat-buy="' + esc(p.slug) + '">' + (withV ? 'Beli dengan Voucher' : 'Beli Sekarang') + '</button></div></div>';
  }
  function chatPinned() {
    var p = bySlug[chat.pin];
    if (!p) return '';
    return '<div class="rgt-cf-pin"><a class="rgt-chat-prod" href="#/p/' + encodeURIComponent(p.slug) + '"><img src="' + esc(img(p)) + '" alt=""></a>' +
      '<div class="rgt-cf-pininfo"><b>' + esc(p.name) + '</b>' + chatPriceHtml(p) + '</div>' +
      '<div class="rgt-cf-pinbtns"><button type="button" class="rgt-cf-cartbtn" data-chat-cart="' + esc(p.slug) + '" aria-label="Masukkan keranjang">' + I.cart + '</button>' +
      '<button type="button" class="rgt-cf-buybtn" data-chat-buy="' + esc(p.slug) + '">Beli Sekarang</button></div></div>';
  }
  var TICKS = '<svg class="rgt-cf-ticks" viewBox="0 0 24 16" aria-hidden="true"><path d="M1 9l4 4 8-9M9 12l1 1 8-9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function chatRender() {
    var box = chat.el;
    if (!box) return;
    var pin = box.querySelector('[data-chat-pin]');
    pin.innerHTML = chatPinned();
    pin.hidden = !chat.pin || !bySlug[chat.pin];
    var body = box.querySelector('.rgt-chatbox-body'), foot = box.querySelector('.rgt-chatbox-foot');
    if (!chat.token) {
      body.innerHTML = '<div class="rgt-cf-gate"><p>Hai! Isi nama dan nomor WhatsApp kamu dulu ya, supaya admin bisa membalas.</p>' +
        '<form class="rgt-chatbox-start" data-chat-start>' +
        '<label>Nama<input name="name" autocomplete="name" maxlength="60" required></label>' +
        '<label>Nomor WhatsApp<input name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" placeholder="08xxxxxxxxxx" required></label>' +
        '<p class="rgt-chatbox-err" role="alert" hidden></p><button type="submit" class="rgt-cf-startbtn">Mulai Chat</button></form></div>';
      foot.innerHTML = '';
      return;
    }
    var list = chat.msgs.length ? chat.msgs.map(function (m) {
      var me = m.from !== 'admin';
      return (m.product && bySlug[m.product.slug] ? '<li class="rgt-cf-row ' + (me ? 'is-me' : 'is-admin') + '">' + chatProductCard(m.product.slug) + '</li>' : '') +
        '<li class="rgt-cf-row ' + (me ? 'is-me' : 'is-admin') + '"><div class="rgt-cf-bubble"><p>' + esc(m.text) + '</p>' +
        (me ? '' : '<span class="rgt-cf-by">Dikirim oleh Admin Toko</span>') +
        '<small>' + chatTime(m.at) + (me ? TICKS : '') + '</small></div></li>';
    }).join('') : '<li class="rgt-cf-hint">Tulis pertanyaanmu, admin akan membalas di sini.</li>';
    body.innerHTML = '<ul class="rgt-cf-list" aria-live="polite">' + list + '</ul>';
    if (!foot.querySelector('[data-chat-send]')) {
      foot.innerHTML = '<div class="rgt-cf-attach" data-chat-attach></div><p class="rgt-chatbox-err" role="alert" hidden></p><form class="rgt-cf-send" data-chat-send>' +
        '<label class="sr-only" for="rgt-chat-input">Tulis pesan</label><input id="rgt-chat-input" maxlength="1000" placeholder="Tulis Pesan..." autocomplete="off">' +
        '<button type="submit" aria-label="Kirim">' + I.send + '</button></form>';
    }
    var att = foot.querySelector('[data-chat-attach]');
    var ap = bySlug[chat.product];
    att.innerHTML = ap ? '<img src="' + esc(img(ap)) + '" alt=""><span>Tanya tentang <b>' + esc(ap.name) + '</b></span><button type="button" data-chat-unattach aria-label="Jangan lampirkan produk">&times;</button>' : '';
    att.hidden = !ap;
    body.scrollTop = body.scrollHeight;
  }
  function chatErr(text) {
    var e = chat.el && chat.el.querySelector('.rgt-chatbox-err');
    if (e) { e.textContent = text || ''; e.hidden = !text; }
  }
  function chatPoll() {
    if (!chat.token || !chat.el || chat.el.hidden) return;
    chatFetch('messages?token=' + encodeURIComponent(chat.token) + '&after=' + chat.last).then(function (d) {
      var got = d.messages || [];
      got.forEach(function (m) { if (!chat.msgs.some(function (x) { return x.id === m.id; })) chat.msgs.push(m); });
      if (got.length) { chat.last = got[got.length - 1].id; chatRender(); }
    }).catch(function (e) {
      if (e.status === 404) { chat.token = ''; store.set('rgt_chat_token', ''); chat.msgs = []; chat.last = 0; chatRender(); }
    });
  }
  function openChat(productSlug) {
    if (!chat.el) {
      chat.el = document.createElement('div');
      chat.el.className = 'rgt-chatbox rgt-cf';
      chat.el.setAttribute('role', 'dialog');
      chat.el.setAttribute('aria-modal', 'true');
      chat.el.setAttribute('aria-label', 'Chat dengan penjual');
      var logo = D.store.logo ? '<img src="' + esc(D.store.logo) + '" alt="">' : '<span>' + esc((D.store.name || 'R').charAt(0)) + '</span>';
      chat.el.innerHTML = '<div class="rgt-cf-head"><button type="button" class="rgt-cf-back" data-chat-close aria-label="Kembali">' + I.back + '</button>' +
        '<span class="rgt-cf-ava">' + logo + '<i data-chat-live hidden>LIVE</i></span>' +
        '<span class="rgt-cf-title"><b>' + esc(D.store.name || 'Chat Penjual') + '</b><small><i class="rgt-cf-dot"></i>Online</small></span>' +
        '<button type="button" class="rgt-cf-shop" data-chat-shop aria-label="Kunjungi toko">' + I.bag + '</button></div>' +
        '<div class="rgt-cf-pinwrap" data-chat-pin hidden></div>' +
        '<div class="rgt-chatbox-body rgt-cf-body"></div><div class="rgt-chatbox-foot rgt-cf-foot"></div>';
      chat.el.style.setProperty('--rgt-accent', getComputedStyle(app).getPropertyValue('--rgt-accent') || '#ee4d2d');
      document.body.appendChild(chat.el);
      chat.el.addEventListener('click', onChatClick);
      chat.el.addEventListener('submit', onChatSubmit);
      chat.el.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeChat(); });
    }
    chat.product = productSlug && bySlug[productSlug] ? productSlug : '';
    chat.pin = chat.product;
    var lv = chat.el.querySelector('[data-chat-live]');
    if (lv) lv.hidden = !liveNow;
    chat.el.hidden = false;
    document.body.classList.add('rgt-chat-open');
    // Tombol/gestur "kembali" HP menutup chat, bukan meninggalkan halaman.
    try { if (!(history.state && history.state.rgtChat)) history.pushState({ rgtChat: 1 }, '', location.href); } catch (e) { /* abaikan */ }
    chatRender();
    chatPoll();
    clearInterval(chat.timer);
    chat.timer = setInterval(function () { if (!document.hidden) chatPoll(); }, 3000);
    var f = chat.el.querySelector('input');
    if (f) setTimeout(function () { f.focus(); }, 50);
  }
  function closeChat(fromHistory) {
    if (!chat.el || chat.el.hidden) return;
    if (!fromHistory && history.state && history.state.rgtChat) { history.back(); return; }
    chat.el.hidden = true;
    document.body.classList.remove('rgt-chat-open');
    clearInterval(chat.timer);
  }
  function onChatClick(e) {
    if (e.target.closest('[data-chat-close]')) { closeChat(); return; }
    if (e.target.closest('[data-chat-unattach]')) { chat.product = ''; chatRender(); return; }
    if (e.target.closest('[data-chat-shop]')) { closeChat(true); location.hash = '#/'; return; }
    var cb = e.target.closest('[data-chat-cart]');
    if (cb) {
      var cp = bySlug[cb.getAttribute('data-chat-cart')];
      if (cp && addToCart(cp, firstVariant(cp), 1) !== false) toast('Dimasukkan ke Keranjang', true);
      return;
    }
    var bb = e.target.closest('[data-chat-buy]');
    if (bb) {
      var bp = bySlug[bb.getAttribute('data-chat-buy')];
      if (!bp) return;
      var fv = firstVariant(bp), vv = bp.variants && bp.variants[fv];
      var tp = productParams(bp, fv, 1); tp._source = 'chat'; track('AddToCart', tp);
      checkout([{ slug: bp.slug, variant: fv, vname: vv ? vv.name : '', qty: 1, on: true }], true);
      return;
    }
    if (e.target.closest('.rgt-chat-prod')) closeChat(true);
  }
  function onChatSubmit(e) {
    e.preventDefault();
    if (chat.busy) return;
    var f = e.target;
    if (f.hasAttribute('data-chat-start')) {
      chat.busy = true; chatErr('');
      chatFetch('start', { name: f.name.value, phone: f.phone.value }).then(function (d) {
        chat.token = d.token; store.set('rgt_chat_token', d.token); chat.msgs = []; chat.last = 0;
        chat.busy = false; chatRender();
        var inp = chat.el.querySelector('#rgt-chat-input'); if (inp) inp.focus();
      }).catch(function (err) { chat.busy = false; chatErr(err.message); });
      return;
    }
    if (f.hasAttribute('data-chat-send')) {
      var inp = f.querySelector('input'), text = inp.value.trim();
      if (!text) return;
      chat.busy = true; chatErr('');
      if (!chat.contacted) {
        chat.contacted = true;
        var cp = bySlug[chat.product];
        track('Contact', cp ? { content_ids: [String(cp.id)], content_name: cp.name, _slug: cp.slug, _source: 'chat' } : { _source: 'chat' });
      }
      chatFetch('send', { token: chat.token, text: text, product: chat.product }).then(function (d) {
        inp.value = ''; chat.product = ''; chat.busy = false;
        if (!chat.msgs.some(function (x) { return x.id === d.message.id; })) chat.msgs.push(d.message);
        chatRender();
      }).catch(function (err) {
        chat.busy = false;
        if (err.status === 404) { chat.token = ''; store.set('rgt_chat_token', ''); chatRender(); }
        chatErr(err.message);
      });
    }
  }
  window.addEventListener('popstate', function () { if (chat.el && !chat.el.hidden) closeChat(true); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-open-chat]');
    if (!b) return;
    e.preventDefault();
    openChat(b.getAttribute('data-open-chat') || '');
  });

  render();
  liveShown = (function (pr) { return pr.parts[0] !== 'keranjang' && pr.parts[0] !== 'scan' && !(pr.parts[0] === 'p' && pr.parts[2] === 'ulasan'); })(parseRoute());
  startLive();
})();
