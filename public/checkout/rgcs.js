/* Reglow Checkout - tampilan checkout gaya marketplace. Memakai REST /wp-json/reglow-checkout/v1. */
(function () {
  'use strict';

  var CFG = window.RGCS_CONFIG || {};
  var root = document.querySelector('[data-rgcs]');
  if (!root || !CFG.rest) return;

  var bar = root.querySelector('[data-rgcs-bar]');
  var sheets = Array.prototype.slice.call(root.querySelectorAll('[data-rgcs-sheet]'));
  // Pindahkan bar & sheet ke <body> agar posisi fixed tidak terganggu wadah tema/Elementor.
  document.body.appendChild(bar);
  sheets.forEach(function (s) { document.body.appendChild(s); });

  var $ = function (sel) { return root.querySelector(sel) || bar.querySelector(sel) || sheetQuery(sel); };
  function sheetQuery(sel) {
    for (var i = 0; i < sheets.length; i++) { var el = sheets[i].querySelector(sel); if (el) return el; }
    return null;
  }
  var field = function (name) { return $('[data-rgcs-field="' + name + '"]'); };

  var METHODS = CFG.payMethods || [];

  var state = {
    qty: {},
    rates: [],
    rateKey: '',
    shipping: 0,
    ratesReqId: 0,
    district: { code: '', label: '' },
    addrSaved: false,
    pay: METHODS.length ? METHODS[0].key : '',
    useProd: true,
    useShip: true,
    pending: null,
    pendingKey: '',
    code: null, // voucher khusus kode dari baris Voucher Toko: { code, label, type, value, min, max }
    attempt: '',
    attemptKey: '',
    busy: false
  };

  function rupiah(n) {
    return 'Rp' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function api(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || 'GET', headers: { 'Accept': 'application/json' }, credentials: 'same-origin' };
    if (opts.body) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    return fetch(CFG.rest + path, init).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok || data.success === false) {
          var err = new Error((data && data.message) || 'Terjadi kesalahan. Coba lagi.');
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  function showMessage(text, type, sel) {
    var box = $(sel || '[data-rgcs-message]');
    if (!text) { box.hidden = true; box.textContent = ''; return; }
    box.className = 'rgcs-message rgcs-message--' + (type || 'error');
    box.textContent = text;
    box.hidden = false;
    if (!sel) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ------------------------------------------------------------------
  // Meta Pixel (per halaman) + TikTok
  // ------------------------------------------------------------------
  var PIXELS = (CFG.pixels || []).map(function (p) { return String(p.id); });
  // rgtrack.js (window.RG_TRACK) memasang semua Pixel Meta + TikTok dan mencatat perilaku; ini cadangan lama.
  var RGT = !!window.RG_TRACK;
  function rgt(name, params, opts) { try { if (window.rgt) window.rgt('track', name, params, opts); } catch (e) {} }
  (function setupPixel() {
    if (RGT || !PIXELS.length) return;
    /* eslint-disable */
    if (!window.fbq) {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
        t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    }
    /* eslint-enable */
    var already = [];
    try { already = (window.fbq.getState().pixels || []).map(function (x) { return String(x.id); }); } catch (e) {}
    PIXELS.forEach(function (id) {
      if (already.indexOf(id) !== -1) return; // sudah dipasang tema/plugin lain
      window.fbq('init', id);
      window.fbq('trackSingle', id, 'PageView');
    });
  })();

  function metaTrack(event, data, eventID, only) {
    try {
      if (!window.fbq) return;
      var opt = eventID ? { eventID: eventID } : undefined;
      var list = only && only.length ? PIXELS.filter(function (id) { return only.indexOf(id) !== -1; }) : PIXELS;
      if (!list.length) list = PIXELS;
      if (list.length) list.forEach(function (id) { window.fbq('trackSingle', id, event, data, opt); });
      else window.fbq('track', event, data, opt);
    } catch (e) {}
  }
  function ttTrack(event, data) {
    try { if (window.ttq) window.ttq.track(event, data); } catch (e) {}
  }
  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  function fbc() {
    var c = cookie('_fbc');
    if (c) return c;
    var id = new URLSearchParams(location.search).get('fbclid');
    return id ? 'fb.1.' + Date.now() + '.' + id : '';
  }
  function eventData(order) {
    return {
      value: order.total, currency: 'IDR', content_type: 'product',
      content_ids: cartItems().map(function (i) { return i.id; }),
      contents: cartItems().map(function (i) { return { id: i.id, quantity: i.qty }; }),
      num_items: itemCount()
    };
  }
  function withOrder(d, order) {
    d._order = order.order_code;
    d._name = field('name').value.trim().slice(0, 80);
    d.payment_method = state.pay;
    return d;
  }
  function trackOrderCreated(order) {
    var d = eventData(order);
    if (RGT) return rgt('InitiateCheckout', withOrder(d, order), { id: 'IC-' + order.order_code });
    metaTrack('InitiateCheckout', d, 'IC-' + order.order_code);
    ttTrack('InitiateCheckout', { value: d.value, currency: 'IDR' });
  }
  function trackPurchase(order) {
    var d = eventData(order);
    // Pixel akun iklan yang diklik terakhir (dari server); kosong = semua Pixel.
    var only = (order.pixels || []).map(String);
    if (RGT) return rgt('Purchase', withOrder(d, order), { id: 'PUR-' + order.order_code, once: 'PUR-' + order.order_code, meta: only });
    metaTrack('Purchase', d, 'PUR-' + order.order_code, only);
    ttTrack('CompletePayment', { value: d.value, currency: 'IDR' });
  }
  function initiate() {}

  // ------------------------------------------------------------------
  // Bottom sheet
  // ------------------------------------------------------------------
  var lastFocus = null;
  function openSheet(name) {
    initiate();
    lastFocus = document.activeElement;
    sheets.forEach(function (s) { s.hidden = s.getAttribute('data-rgcs-sheet') !== name; });
    document.body.classList.add('rgcs-lock');
    var sheet = sheets.filter(function (s) { return !s.hidden; })[0];
    var first = sheet && (sheet.querySelector('input:checked') || sheet.querySelector('input:not([type=hidden]), button'));
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 50);
  }
  function closeSheets() {
    sheets.forEach(function (s) { s.hidden = true; });
    document.body.classList.remove('rgcs-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  sheets.forEach(function (s) {
    s.addEventListener('click', function (e) {
      if (e.target === s || e.target.closest('[data-rgcs-close]')) closeSheets();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheets.some(function (s) { return !s.hidden; })) closeSheets();
  });
  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-rgcs-open]');
    if (!t) return;
    var name = t.getAttribute('data-rgcs-open');
    if (name === 'ship' && !state.rates.length) {
      if (!state.addrSaved) return openSheet('addr');
      if (!cartItems().length) return showMessage('Pilih minimal 1 produk.');
    }
    openSheet(name);
  });

  // ------------------------------------------------------------------
  // Produk
  // ------------------------------------------------------------------
  function productById(id) {
    var low = String(id || '').toLowerCase();
    return CFG.products.filter(function (p) { return p.id === id; })[0] ||
      CFG.products.filter(function (p) { return String(p.id).toLowerCase() === low; })[0] || null;
  }
  // Maks. 50 per produk, atau sisa stok bila lebih sedikit.
  function maxQty(p) { return p && p.stock != null ? Math.max(0, Math.min(50, p.stock)) : 50; }

  // Keranjang dari Reglow Toko: ?rg_items=id:qty,id:qty
  var FROM_CART = (function () {
    var raw = '';
    try { raw = new URLSearchParams(window.location.search).get('rg_items') || ''; } catch (e) { return null; }
    if (!raw) return null;
    var out = {}, n = 0;
    raw.split(',').forEach(function (part) {
      // Kode produk dibaca tanpa peduli huruf besar/kecil; jumlah 0 diabaikan.
      var m = /^([^:\s]+):(\d{1,3})$/.exec(part.trim());
      if (!m) return;
      var qty = parseInt(m[2], 10);
      var p = productById(m[1]);
      if (!p || !(qty > 0)) return;
      out[p.id] = Math.min(maxQty(p), (out[p.id] || 0) + qty);
      n++;
    });
    return n ? out : null;
  })();
  // Produk yang tampil: isi keranjang Toko, atau produk biasa (bukan katalog Toko).
  var SHOWN = CFG.products.filter(function (p) {
    if (FROM_CART) return !!FROM_CART[p.id];
    return CFG.limited || !p.catalog;
  });

  function renderShop() {
    var shop = CFG.shop || {};
    var n = $('[data-rgcs-shopname]'), b = $('[data-rgcs-shopbadge]');
    if (n && shop.name) n.textContent = shop.name;
    if (b) { b.textContent = shop.badge || ''; b.hidden = !shop.badge; }
  }
  function renderProducts() {
    renderShop();
    var wrap = $('[data-rgcs-products]');
    wrap.innerHTML = SHOWN.map(function (p) {
      var thumb = p.image
        ? '<img class="rgcs-thumb" src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy" width="72" height="72">'
        : '<span class="rgcs-thumb" aria-hidden="true">' + esc(p.name.charAt(0)) + '</span>';
      var strike = p.compare > p.price ? '<s class="rgcs-strike" data-rgcs-pstrike>' + rupiah(p.compare) + '</s>' : '<s class="rgcs-strike" data-rgcs-pstrike hidden></s>';
      return '<div class="rgcs-product is-off" data-id="' + esc(p.id) + '">' + thumb +
        '<div class="rgcs-pinfo"><span class="rgcs-pname">' + esc(p.name) + '</span>' +
        '<div class="rgcs-pbottom"><span class="rgcs-prices"><span class="rgcs-price" data-rgcs-pprice>' + rupiah(p.price) + '</span>' + strike + '</span>' +
        '<div class="rgcs-qty">' +
          '<button type="button" data-step="-1" aria-label="Kurangi">&minus;</button>' +
          '<input type="number" min="0" max="' + maxQty(p) + '" value="0" inputmode="numeric" aria-label="Jumlah ' + esc(p.name) + '">' +
          '<button type="button" data-step="1" aria-label="Tambah">+</button>' +
        '</div></div></div></div>';
    }).join('');

    if (FROM_CART) {
      Object.keys(FROM_CART).forEach(function (id) { setQty(id, FROM_CART[id], true); });
    } else {
      (CFG.preselect || []).forEach(function (id) { setQty(id, 1, true); });
    }
    if (SHOWN.length === 1 && !cartItems().length) setQty(SHOWN[0].id, 1, true);

    wrap.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-step]');
      if (!btn) return;
      initiate();
      var id = btn.closest('.rgcs-product').getAttribute('data-id');
      setQty(id, (state.qty[id] || 0) + parseInt(btn.getAttribute('data-step'), 10));
    });
    wrap.addEventListener('change', function (e) {
      if (e.target.tagName !== 'INPUT') return;
      var id = e.target.closest('.rgcs-product').getAttribute('data-id');
      setQty(id, parseInt(e.target.value, 10) || 0);
    });
  }

  function setQty(id, qty, silent) {
    qty = Math.max(0, Math.min(maxQty(productById(id)), qty));
    state.qty[id] = qty;
    var row = root.querySelector('.rgcs-product[data-id="' + id + '"]');
    if (row) {
      row.querySelector('input').value = qty;
      row.classList.toggle('is-off', qty === 0);
    }
    if (silent) return updateSummary();
    state.pending = null;
    updateSummary();
    clearTimeout(setQty.t);
    setQty.t = setTimeout(loadRates, 400);
  }

  function cartItems() {
    return Object.keys(state.qty).filter(function (id) { return state.qty[id] > 0; })
      .map(function (id) { return { id: id, qty: state.qty[id] }; });
  }
  function subtotal() {
    return CFG.products.reduce(function (sum, p) { return sum + p.price * (state.qty[p.id] || 0); }, 0);
  }
  function savings() {
    return CFG.products.reduce(function (sum, p) {
      return sum + (p.compare > p.price ? (p.compare - p.price) * (state.qty[p.id] || 0) : 0);
    }, 0);
  }
  function serviceFee(sub, ship) {
    var pct = parseFloat(CFG.feePercent) || 0;
    return pct > 0 ? Math.ceil((sub + ship) * pct / 100) : 0;
  }
  var V = CFG.vouchers || {};
  function isCod() { return state.pay === 'cod'; }
  // COD per provinsi: sama dengan provinceKey()/codBlocked() di lib/checkout/region.ts (server tetap memeriksa).
  function provKey(s) {
    return String(s || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/^\s*provinsi\s+/, '')
      .replace(/daerah\s+istimewa/g, 'di').replace(/daerah\s+khusus\s+ibukota/g, 'dki')
      .replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function codBlockedHere() {
    var blocked = CFG.codBlocked || [];
    if (!blocked.length || !state.district || !state.district.label) return false;
    var parts = state.district.label.split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(-3);
    return parts.some(function (x) { return blocked.indexOf(provKey(x)) >= 0; });
  }
  function payMethods() {
    return codBlockedHere() ? METHODS.filter(function (m) { return m.key !== 'cod'; }) : METHODS;
  }
  // Sembunyikan COD untuk alamat di provinsi transfer-saja; pindahkan pilihan ke metode lain bila perlu.
  var codWasBlocked = null;
  function applyCodRule() {
    var blocked = codBlockedHere();
    var changed = blocked !== codWasBlocked;
    codWasBlocked = blocked;
    var opt = $('[data-rgcs-paylist] input[value="cod"]');
    if (opt) opt.closest('label').hidden = blocked;
    var note = $('[data-rgcs-codnote]');
    if (note) note.hidden = !(blocked && METHODS.some(function (m) { return m.key === 'cod'; }));
    if (blocked && state.pay === 'cod') {
      var alt = payMethods()[0];
      if (alt) return selectPay(alt.key);
    }
    if (changed && $('[data-rgcs-payinline]')) renderPayInline();
  }
  function tierAmount(v, sub) {
    if (sub <= 0 || sub < v.min) return 0;
    var d = v.type === 'persen' ? sub * v.value / 100 : v.value;
    if (v.max > 0) d = Math.min(d, v.max);
    return Math.min(Math.round(d), sub);
  }
  function bestTier(sub) {
    var best = null, bestD = 0;
    (V.tiers || []).forEach(function (v) { var d = tierAmount(v, sub); if (d > bestD) { best = v; bestD = d; } });
    return best;
  }
  // Sama dengan RGC_Settings::pricing() di server.
  function pricing() {
    var sub = subtotal();
    var ship = state.rateKey ? state.shipping : 0;
    var best = bestTier(sub);
    var vProd = state.useProd && best ? tierAmount(best, sub) : 0;
    var shipMin = (isCod() ? V.shipCodMin : V.shipOnlineMin) || 0;
    var vShip = state.rateKey && state.useShip && sub >= shipMin ? Math.min(ship, (isCod() ? V.shipCod : V.shipOnline) || 0) : 0;
    // Kode voucher ditambahkan ke voucher otomatis (sama dengan server).
    var vCode = state.code ? Math.min(tierAmount(state.code, sub), sub - vProd) : 0;
    // Tukar poin (dari /akun → Tukar Poin): harga produk dibayar poin, tanpa voucher. Sama dengan server.
    var points = 0;
    if (CFG.redeem) { vProd = 0; vCode = 0; vShip = 0; points = sub; }
    var fee = state.rateKey && isCod() ? serviceFee(sub - vProd - vCode - points, ship - vShip) : 0;
    // Biaya lainnya: nominal tetap untuk semua order (COD & transfer), sama dengan server.
    var other = Math.max(0, Math.round(parseFloat(CFG.otherFee) || 0));
    return { sub: sub, ship: ship, vProd: vProd, vCode: vCode, vShip: vShip, fee: fee, other: other, points: points, total: sub - vProd - vCode - points + ship - vShip + fee + other };
  }
  function itemCount() {
    return cartItems().reduce(function (n, i) { return n + i.qty; }, 0);
  }

  // ------------------------------------------------------------------
  // Alamat
  // ------------------------------------------------------------------
  function setupDistrict() {
    var input = field('district_search');
    var list = $('[data-rgcs-suggest]');
    var timer, reqId = 0;

    input.addEventListener('input', function () {
      state.district = { code: '', label: '' };
      clearTimeout(timer);
      var q = input.value.trim();
      if (q.length < 3) { list.hidden = true; return; }
      timer = setTimeout(function () {
        var my = ++reqId;
        list.innerHTML = '<li class="rgcs-muted">Mencari…</li>';
        list.hidden = false;
        api('/districts?q=' + encodeURIComponent(q)).then(function (res) {
          if (my !== reqId) return;
          if (!res.data.length) {
            list.innerHTML = '<li class="rgcs-muted">Lokasi tidak ditemukan. Coba kata lain.</li>';
            return;
          }
          list.innerHTML = res.data.slice(0, 15).map(function (d) {
            return '<li role="option" tabindex="0" data-code="' + esc(d.code) + '">' + esc(d.label) + '</li>';
          }).join('');
        }).catch(function (err) {
          if (my !== reqId) return;
          list.innerHTML = '<li class="rgcs-muted">' + esc(err.message) + '</li>';
        });
      }, 350);
    });

    function pick(li) {
      if (!li || !li.getAttribute('data-code')) return;
      state.district = { code: li.getAttribute('data-code'), label: li.textContent };
      input.value = li.textContent;
      list.hidden = true;
    }
    list.addEventListener('mousedown', function (e) { e.preventDefault(); pick(e.target.closest('li')); });
    list.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); pick(e.target.closest('li')); } });
    input.addEventListener('blur', function () { setTimeout(function () { list.hidden = true; }, 150); });
  }

  function addressError() {
    var phone = field('phone').value.replace(/\D/g, '');
    if (field('name').value.trim().length < 2) return 'Nama wajib diisi.';
    if (!/^(08|628|8)\d{7,12}$/.test(phone)) return 'Nomor WhatsApp tidak valid.';
    if (!state.district.code) return 'Pilih kecamatan/kelurahan dari daftar yang muncul.';
    if (field('address').value.trim().length < 10) return 'Alamat lengkap minimal 10 karakter.';
    return '';
  }

  // Alamat tersimpan di browser pembeli (localStorage), bukan di server, dan bisa dihapus.
  var ADDR_KEY = 'rgcs_addr';
  function rememberAddress() {
    var box = $('[data-rgcs-remember]');
    try {
      if (box && !box.checked) { localStorage.removeItem(ADDR_KEY); return; }
      localStorage.setItem(ADDR_KEY, JSON.stringify({
        v: 1, name: field('name').value.trim(), phone: field('phone').value.trim(), email: field('email').value.trim(),
        address: field('address').value.trim(), district: state.district
      }));
    } catch (e) { /* mode privat */ }
  }
  function restoreAddress() {
    var a;
    try { a = JSON.parse(localStorage.getItem(ADDR_KEY) || 'null'); } catch (e) { a = null; }
    if (!a || !a.district || !a.district.code) return;
    field('name').value = a.name || '';
    field('phone').value = a.phone || '';
    field('email').value = a.email || '';
    field('address').value = a.address || '';
    field('district_search').value = a.district.label || '';
    state.district = { code: a.district.code, label: a.district.label || '' };
    var f = $('[data-rgcs-forget]');
    if (f) f.hidden = false;
    if (addressError()) return;
    state.addrSaved = state.district.code;
    renderAddress();
    loadRates();
  }
  function forgetAddress() {
    try { localStorage.removeItem(ADDR_KEY); } catch (e) { /* abaikan */ }
    ['name', 'phone', 'email', 'address', 'district_search'].forEach(function (n) { field(n).value = ''; });
    state.district = { code: '', label: '' };
    state.addrSaved = '';
    state.pending = null;
    var box = $('[data-rgcs-addr]');
    if (box) box.innerHTML = '<span class="rgcs-addr-empty">+ Tambah alamat pengiriman</span>';
    $('[data-rgcs-forget]').hidden = true;
    resetRates('Isi alamat dulu untuk melihat ongkir.');
  }

  function saveAddress() {
    var err = addressError();
    if (err) return showMessage(err, 'error', '[data-rgcs-addr-msg]');
    showMessage('', null, '[data-rgcs-addr-msg]');
    var changedDistrict = state.addrSaved !== state.district.code;
    state.addrSaved = state.district.code;
    state.pending = null;
    rememberAddress();
    renderAddress();
    closeSheets();
    showMessage('');
    if (changedDistrict || !state.rates.length) loadRates();
  }

  function renderAddress() {
    var box = $('[data-rgcs-addr]');
    if (!state.addrSaved) return;
    var phone = field('phone').value.replace(/\D/g, '').replace(/^0/, '').replace(/^62/, '');
    box.innerHTML =
      '<span class="rgcs-addr-name">' + esc(field('name').value.trim()) + ' <small>(+62) ' + esc(phone) + '</small></span>' +
      '<span class="rgcs-addr-text">' + esc(field('address').value.trim()) + '</span>' +
      '<span class="rgcs-addr-text">' + esc(state.district.label.toUpperCase()) + ', ID</span>';
  }

  // ------------------------------------------------------------------
  // Ongkir
  // ------------------------------------------------------------------
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function addDays(n) { var d = new Date(); d.setDate(d.getDate() + n); return d; }
  function eta(r) {
    var m = String(r.etd || '').match(/(\d+)(?:\s*-\s*(\d+))?/);
    if (!m) return '';
    var a = Math.max(1, parseInt(m[1], 10)), b = Math.max(a, parseInt(m[2] || m[1], 10));
    var d1 = addDays(a), d2 = addDays(b);
    if (a === b) return d1.getDate() + ' ' + BULAN[d1.getMonth()];
    return d1.getMonth() === d2.getMonth()
      ? d1.getDate() + ' - ' + d2.getDate() + ' ' + BULAN[d2.getMonth()]
      : d1.getDate() + ' ' + BULAN[d1.getMonth()] + ' - ' + d2.getDate() + ' ' + BULAN[d2.getMonth()];
  }
  // Pembeli melihat nama opsi (Reguler / Hemat / Next Day); kurir dipilih otomatis oleh server.
  function rateName(r) { return r.group_label || (r.courier_name + ' ' + r.service_name).toUpperCase(); }
  function vIcon() {
    return '<svg class="rgcs-vico" viewBox="0 0 24 24" width="16" height="16" aria-label="Voucher dipakai"><path fill="none" stroke="currentColor" stroke-width="1.8" d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="2 2" d="M10 7v10"/></svg>';
  }
  // Potongan gratis ongkir yang berlaku untuk tarif r (sama dengan pricing(), tapi untuk opsi yang belum dipilih juga).
  function shipCutFor(r) {
    var shipMin = (isCod() ? V.shipCodMin : V.shipOnlineMin) || 0;
    return state.useShip && subtotal() >= shipMin ? Math.min(r.cost, (isCod() ? V.shipCod : V.shipOnline) || 0) : 0;
  }
  function truck() {
    return '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M3 5h11v9H3zM14 8h4l3 3v3h-7zM6.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm11 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/></svg>';
  }
  function rateCard(r, selected) {
    var when = eta(r);
    var cut = shipCutFor(r);
    var cost = cut > 0
      ? '<s>' + rupiah(r.cost) + '</s> ' + rupiah(Math.max(0, r.cost - cut)) + (selected ? vIcon() : '')
      : rupiah(r.cost);
    return '<button type="button" class="rgcs-shipopt' + (selected ? ' is-sel' : '') + '" data-rate="' + esc(r.key) + '">' +
      '<span class="rgcs-shipopt-l">' +
        '<span class="rgcs-shipopt-eta">' + (selected ? truck() : '') + esc(when ? when : 'Estimasi menyusul') + '</span>' +
        '<span class="rgcs-shipopt-name">' + esc(rateName(r)) + '</span></span>' +
      '<span class="rgcs-shipopt-cost">' + cost + '</span></button>';
  }

  function renderShipInline(cut) {
    var wrap = $('[data-rgcs-shipopts]');
    if (!state.rates.length) return;
    if (cut == null) cut = pricing().vShip;
    var sel = state.rates.filter(function (r) { return r.key === state.rateKey; })[0];
    // Reguler / Hemat / Next Day: maksimal 3 opsi, semua ditampilkan.
    wrap.innerHTML = state.rates.slice(0, 3).map(function (r) { return rateCard(r, sel && r.key === sel.key); }).join('');
  }

  function resetRates(msg) {
    state.rates = []; state.rateKey = ''; state.shipping = 0;
    $('[data-rgcs-rates]').innerHTML = '<p class="rgcs-muted">' + esc(msg) + '</p>';
    $('[data-rgcs-shipopts]').innerHTML = '<p class="rgcs-muted rgcs-pad">' + esc(msg) + '</p>';
    updateSummary();
  }

  function loadRates() {
    var items = cartItems();
    if (!items.length) return resetRates('Pilih produk dulu.');
    if (!state.addrSaved) return resetRates('Isi alamat dulu untuk melihat ongkir.');

    var my = ++state.ratesReqId;
    var prevKey = state.rateKey;
    state.rateKey = ''; state.shipping = 0;
    $('[data-rgcs-shipopts]').innerHTML = '<p class="rgcs-muted rgcs-pad">Menghitung ongkir…</p>';
    updateSummary();

    api('/rates', { method: 'POST', body: { district_code: state.addrSaved, district_label: state.district.label, items: items } }).then(function (res) {
      if (my !== state.ratesReqId) return;
      if (!res.data || !res.data.length) return resetRates('Belum ada kurir untuk alamat ini.');
      state.rates = res.data;
      renderRates(prevKey);
    }).catch(function (err) {
      if (my !== state.ratesReqId) return;
      resetRates(err.message);
    });
  }

  function renderRates(prevKey) {
    var wrap = $('[data-rgcs-rates]');
    wrap.innerHTML = state.rates.map(function (r) { return rateCard(r, false); }).join('');
    var keep = state.rates.some(function (r) { return r.key === prevKey; }) ? prevKey : state.rates[0].key;
    selectRate(keep);
  }

  function selectRate(key) {
    var r = state.rates.filter(function (x) { return x.key === key; })[0];
    if (!r) return;
    if (state.rateKey !== key) state.pending = null;
    state.rateKey = key;
    state.shipping = r.cost;
    Array.prototype.forEach.call($('[data-rgcs-rates]').querySelectorAll('.rgcs-shipopt'), function (b) {
      b.classList.toggle('is-sel', b.getAttribute('data-rate') === key);
    });
    renderShipInline();
    updateSummary();
  }

  function onRateClick(e) {
    var b = e.target.closest('[data-rate]');
    if (!b) return;
    selectRate(b.getAttribute('data-rate'));
    if (b.closest('[data-rgcs-rates]')) setTimeout(closeSheets, 150);
  }

  // ------------------------------------------------------------------
  // Metode pembayaran (dipilih sebelum Buat Pesanan)
  // ------------------------------------------------------------------
  var VA_GROUP = 'Transfer Bank (Virtual Account)';
  function payIcon(m) {
    var c = { 'QRIS & E-Wallet': '#ee4d2d', 'Kartu': '#3b6fd6' }[m.group] || '#ee4d2d';
    if (m.group === 'Bayar di Tempat') {
      return '<span class="rgcs-payico" style="color:#1e8e3e"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M2 6h20v12H2zm2 2v8h16V8zm8 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM5 9h2v2H5zm12 4h2v2h-2z"/></svg></span>';
    }
    var path = m.group === VA_GROUP
      ? 'M12 3 3 8v2h18V8l-9-5zM5 12v6h2v-6H5zm4 0v6h2v-6H9zm4 0v6h2v-6h-2zm4 0v6h2v-6h-2zM3 20h18v2H3z'
      : m.group === 'Kartu'
        ? 'M3 6h18v12H3zM3 9h18v2H3z'
        : 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm12 2h2v2h-2zm-2-2h2v2h-2zm4 0h2v2h-2zm0 4h2v2h-2zm-4 0h2v2h-2z';
    return '<span class="rgcs-payico" style="color:' + c + '"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="' + path + '"/></svg></span>';
  }

  function renderPayMethods() {
    var wrap = $('[data-rgcs-paylist]');
    var html = '', group = null;
    METHODS.forEach(function (m) {
      if (m.group !== group) {
        group = m.group;
        html += '<div class="rgcs-paygroup">' + esc(group) + '</div>';
      }
      html += '<label class="rgcs-payopt"><input type="radio" name="rgcs_pay" value="' + esc(m.key) + '">' +
        payIcon(m) + '<span class="rgcs-payopt-info"><span>' + esc(m.label) + '</span>' +
        (m.desc ? '<small>' + esc(m.desc) + '</small>' : '') + '</span></label>';
    });
    wrap.innerHTML = html || '<p class="rgcs-muted">Metode pembayaran belum diatur.</p>';
    wrap.addEventListener('change', function (e) {
      if (e.target.name !== 'rgcs_pay') return;
      selectPay(e.target.value);
      setTimeout(closeSheets, 150);
    });
    $('[data-rgcs-payinline]').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pay]');
      if (!b) return;
      if (b.getAttribute('data-pay') === '__va') return openSheet('pay');
      selectPay(b.getAttribute('data-pay'));
    });
    selectPay(state.pay);
  }

  function renderPayInline() {
    var cur = METHODS.filter(function (x) { return x.key === state.pay; })[0];
    var items = [], vaShown = false;
    payMethods().forEach(function (m) {
      if (m.group === VA_GROUP) {
        if (vaShown) return;
        vaShown = true;
        var bank = cur && cur.group === VA_GROUP ? cur : m;
        items.push({ key: cur && cur.group === VA_GROUP ? cur.key : '__va', title: 'Transfer Bank', sub: bank.label, m: bank, sel: !!(cur && cur.group === VA_GROUP) });
      } else {
        items.push({ key: m.key, title: m.label, sub: m.desc, m: m, sel: cur && cur.key === m.key });
      }
    });
    $('[data-rgcs-payinline]').innerHTML = items.slice(0, 5).map(function (it) {
      return '<button type="button" class="rgcs-payrow' + (it.sel ? ' is-sel' : '') + '" data-pay="' + esc(it.sel && it.m.group === VA_GROUP ? '__va' : it.key) + '">' +
        payIcon(it.m) + '<span class="rgcs-payrow-info"><span>' + esc(it.title) + '</span>' +
        (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span>' +
        '<span class="rgcs-check" aria-hidden="true"></span></button>';
    }).join('');
  }

  function selectPay(key) {
    var m = payMethods().filter(function (x) { return x.key === key; })[0];
    if (!m) return;
    if (state.pay !== key) {
      state.pending = null;
      if (state.pay) rgt('AddPaymentInfo', { payment_method: key, value: Math.round(pricing().total || 0), content_ids: cartItems().map(function (i) { return i.id; }) });
    }
    state.pay = key;
    var radio = $('[data-rgcs-paylist] input[value="' + key + '"]');
    if (radio) radio.checked = true;
    renderPayInline();
    var btn = $('[data-rgcs-submit]');
    if (btn) updateSummary();
  }

  // ------------------------------------------------------------------
  // Ringkasan
  // ------------------------------------------------------------------
  function rbShort(n) {
    if (n >= 1000000) return 'Rp' + (n / 1000000).toString().replace('.', ',') + 'JT';
    if (n >= 1000) return 'Rp' + (n / 1000).toString().replace('.', ',') + 'RB';
    return rupiah(n);
  }
  var ICON_SHIP = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#fff" d="M2 6h12v10H2zM14 9h4.5l3.5 3.5V16h-8zM6 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm12 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/></svg>';
  var ICON_DISC = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="#fff" d="M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7c0 .55.22 1.05.59 1.42l9 9a2 2 0 0 0 2.82 0l7-7a2 2 0 0 0 0-2.82zM6.5 8a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>';

  // Daftar voucher: { id, sec, title, min, note, value, applicable, selected, reason }
  function voucherList(P) {
    var list = [];
    var cod = isCod();
    if (V.shipOnline > 0) list.push({
      id: 'ship_online', sec: 'ship', kind: 'Khusus Transfer', title: 'Diskon Ongkir s.d. ' + rbShort(V.shipOnline),
      min: 'Tanpa min. belanja', note: 'Bayar online: QRIS, e-wallet, transfer, kartu',
      applicable: !cod, reason: 'Hanya untuk pembayaran online/transfer'
    });
    if (V.shipCod > 0) list.push({
      id: 'ship_cod', sec: 'ship', kind: 'Khusus COD', title: 'Diskon Ongkir s.d. ' + rbShort(V.shipCod),
      min: 'Tanpa min. belanja', note: 'Bayar di tempat (COD)',
      applicable: cod, reason: 'Hanya untuk COD - Bayar di Tempat'
    });
    var sub = subtotal();
    var best = bestTier(sub);
    (V.tiers || []).forEach(function (t) {
      var title = t.type === 'persen' ? 'Diskon ' + t.value + '%' + (t.max ? ' s.d. ' + rbShort(t.max) : '') : 'Diskon ' + rbShort(t.value);
      list.push({
        id: 'product-' + t.code, sec: 'disc', kind: 'Semua Produk', title: title, tier: t,
        min: t.min ? 'Min. belanja ' + rbShort(t.min) : 'Tanpa min. belanja', note: 'Potongan harga produk',
        applicable: sub >= t.min, reason: 'Belanja ' + rbShort(Math.max(0, t.min - sub)) + ' lagi untuk memakai voucher ini'
      });
    });
    list.forEach(function (v) {
      if (v.sec === 'ship') {
        var m = (v.id === 'ship_cod' ? V.shipCodMin : V.shipOnlineMin) || 0;
        if (v.applicable && sub < m) { v.applicable = false; v.reason = 'Min. belanja ' + rbShort(m); }
        if (m) v.min = 'Min. belanja ' + rbShort(m);
      }
      // Satu voucher produk saja: yang potongannya terbesar.
      v.selected = v.applicable && (v.sec === 'ship' ? state.useShip : (state.useProd && v.tier === best));
      if (v.sec === 'disc' && v.applicable && v.tier !== best) { v.applicable = false; v.reason = 'Sudah memakai voucher yang lebih besar'; }
    });
    return list;
  }

  function vCard(v) {
    return '<button type="button" class="rgcs-vcard' + (v.sec === 'ship' ? ' is-ship' : '') + (v.applicable ? '' : ' is-off') + '"' +
      (v.applicable ? ' data-vtoggle="' + v.sec + '"' : ' disabled') + '>' +
      '<span class="rgcs-vcard-l">' + (v.sec === 'ship' ? ICON_SHIP : ICON_DISC) + '<small>' + esc(v.kind) + '</small></span>' +
      '<span class="rgcs-vcard-r">' + (v.applicable ? '<i class="rgcs-vrec">Rekomendasi</i>' : '') +
        '<span class="rgcs-vcard-title">' + esc(v.title) + '</span>' +
        '<small>' + esc(v.min) + '</small>' +
        '<small class="rgcs-vnote">' + esc(v.applicable ? v.note : v.reason) + '</small></span>' +
      '<span class="rgcs-check' + (v.selected ? ' is-on' : '') + '" aria-hidden="true"></span></button>';
  }

  function renderVouchers(P) {
    renderCode(P);
    renderUpsell(P);
    var list = voucherList(P);
    var card = $('[data-rgcs-vouchercard]');
    card.hidden = !list.length;
    if (!list.length) return;

    // Baris "Voucher" bawah: voucher otomatis (potongan toko + ongkir). Kode voucher ada di baris Voucher Toko.
    card.hidden = false;
    var shipOn = P.vShip > 0 || (state.useShip && !state.rateKey && list.some(function (v) { return v.sec === 'ship' && v.applicable; }));
    var free = P.vShip > 0 && P.vShip >= P.ship;
    var chips = [];
    if (P.vProd > 0) chips.push('<span class="rgcs-vchip">-' + rbShort(P.vProd) + '</span>');
    if (shipOn) chips.push('<span class="rgcs-vchip is-ship">' + (free ? 'Gratis Ongkir' : 'Diskon Ongkir') + '</span>');
    $('[data-rgcs-vchips]').innerHTML = chips.length ? chips.join('') : '<span class="rgcs-muted">Pilih voucher</span>';

    // Halaman Pilih Voucher.
    var on = list.filter(function (v) { return v.applicable; });
    var off = list.filter(function (v) { return !v.applicable; });
    var sec = function (title, items) {
      return items.length ? '<div class="rgcs-vsec"><div class="rgcs-vsec-title">' + esc(title) + '</div>' + items.map(vCard).join('') + '</div>' : '';
    };
    $('[data-rgcs-vlist]').innerHTML =
      sec('Voucher Ongkir', on.filter(function (v) { return v.sec === 'ship'; })) +
      sec('Diskon/Cashback', on.filter(function (v) { return v.sec === 'disc'; })) +
      sec('Voucher Tidak Berlaku', off);

    var picked = list.filter(function (v) { return v.selected; });
    var parts = [];
    if (picked.some(function (v) { return v.sec === 'ship'; })) parts.push('Voucher Ongkir');
    var disc = (P.vProd || 0) + (P.vShip || 0);
    $('[data-rgcs-vsum]').innerHTML = picked.length
      ? picked.length + ' Voucher Dipilih.<br><span class="rgcs-vsum-hl">' + esc(parts.join(', ')) + (parts.length ? ', ' : '') + 'diskon -' + rbShort(disc) + '</span>'
      : 'Belum ada voucher dipilih.';
  }

  function onVoucherToggle(e) {
    var b = e.target.closest('[data-vtoggle]');
    if (!b) return;
    if (b.getAttribute('data-vtoggle') === 'ship') state.useShip = !state.useShip;
    else state.useProd = !state.useProd;
    state.pending = null;
    updateSummary();
  }

  // ---------------- Voucher Toko (kode) ----------------
  function renderCode(P) {
    var chip = $('[data-rgcs-vtokochip]'), on = $('[data-rgcs-vcodeon]'), form = $('[data-rgcs-vcodeform]');
    var shop = (CFG.shop && CFG.shop.name) || 'toko';
    $('[data-rgcs-vcodenote]').textContent = 'Khusus untuk yang punya kode dari ' + shop + '. Diskon lain sudah terpasang otomatis di baris Voucher.';
    if (!state.code) {
      chip.innerHTML = '<span class="rgcs-muted">Masukkan kode</span>';
      on.hidden = true; form.hidden = false;
      return;
    }
    var c = state.code, short = c.min > P.sub;
    chip.innerHTML = '<span class="rgcs-vchip">' + esc(c.code) + (P.vCode > 0 ? ' -' + rbShort(P.vCode) : '') + '</span>';
    var what = c.type === 'persen' ? 'Diskon ' + c.value + '%' + (c.max ? ' s.d. ' + rbShort(c.max) : '') : 'Diskon ' + rbShort(c.value);
    on.innerHTML = '<div class="rgcs-vcode-card"><div><b>' + esc(c.code) + '</b><span>' + esc(what) + (c.min ? ' · min. belanja ' + rbShort(c.min) : '') + '</span>' +
      (short ? '<small class="rgcs-vnote">Belanja ' + rupiah(c.min - P.sub) + ' lagi untuk memakai kode ini.</small>' : '<small class="rgcs-vok">Terpasang: -' + rupiah(P.vCode) + '</small>') +
      '</div><button type="button" class="rgcs-link" data-rgcs-vcodeoff>Hapus</button></div>';
    on.hidden = false; form.hidden = true;
  }
  function codeMsg(text, type) {
    var m = $('[data-rgcs-vcodemsg]');
    m.className = 'rgcs-message rgcs-message--' + (type || 'error');
    m.textContent = text || ''; m.hidden = !text;
  }
  function applyCode(e) {
    e.preventDefault();
    var input = $('[data-rgcs-vcodeinput]'), code = input.value.trim();
    if (!code) return codeMsg('Masukkan kode voucher dulu.');
    var btn = e.target.querySelector('button'); btn.disabled = true; codeMsg('');
    api('/voucher', { method: 'POST', body: { code: code } }).then(function (res) {
      btn.disabled = false;
      state.code = res.voucher; state.pending = null;
      input.value = '';
      rgt('ApplyVoucherCode', { _code: res.voucher.code });
      updateSummary();
      codeMsg('Kode ' + res.voucher.code + ' dipakai.', 'info');
    }).catch(function (err) { btn.disabled = false; codeMsg(err.message); });
  }
  function removeCode(e) {
    if (!e.target.closest('[data-rgcs-vcodeoff]')) return;
    state.code = null; state.pending = null; codeMsg(''); updateSummary();
  }

  // Ajakan menambah belanja untuk naik ke voucher otomatis berikutnya.
  function renderUpsell(P) {
    var box = $('[data-rgcs-upsell]'), sub = P.sub;
    var cur = P.vProd, next = null;
    (V.tiers || []).forEach(function (t) {
      if (t.min > sub && tierAmount(t, t.min) > cur && (!next || t.min < next.min)) next = t;
    });
    if (!sub || !next) { box.hidden = true; return; }
    $('[data-rgcs-upsell-title]').textContent = 'Dapatkan diskon ' + rbShort(tierAmount(next, next.min)) + ' untuk pembelian min. ' + rupiah(next.min);
    $('[data-rgcs-upsell-text]').textContent = 'Tambah ' + rupiah(next.min - sub) + ' lagi' + (cur > 0 ? ', diskonmu naik dari ' + rbShort(cur) + '.' : ' untuk dapat diskon ini.');
    $('[data-rgcs-upsell-bar]').style.width = Math.max(4, Math.min(100, Math.round(sub / next.min * 100))) + '%';
    $('[data-rgcs-upsell-link]').href = CFG.storeUrl || '/';
    box.hidden = false;
  }

  // Harga per produk setelah voucher (dibagi proporsional) + ikon voucher + harga coret, seperti Shopee.
  function renderProductPrices(P) {
    var disc = (P.vProd || 0) + (P.vCode || 0);
    CFG.products.forEach(function (p) {
      var row = root.querySelector('.rgcs-product[data-id="' + p.id + '"]');
      if (!row) return;
      var priceEl = row.querySelector('[data-rgcs-pprice]'), strikeEl = row.querySelector('[data-rgcs-pstrike]');
      if (!priceEl) return;
      var on = (state.qty[p.id] || 0) > 0 && disc > 0 && P.sub > 0;
      var shown = on ? p.price - Math.round(disc * p.price / P.sub) : p.price;
      priceEl.innerHTML = rupiah(shown) + (on ? vIcon() : '');
      var from = p.compare > p.price ? p.compare : (on ? p.price : 0);
      if (strikeEl) { strikeEl.textContent = from ? rupiah(from) : ''; strikeEl.hidden = !from; }
    });
  }

  function updateSummary() {
    applyCodRule();
    var P = pricing();
    renderProductPrices(P);
    var sub = P.sub, ship = P.ship, fee = P.fee;
    var save = savings();
    renderVouchers(P);
    renderShipInline(P.vShip);
    $('[data-rgcs-count]').textContent = 'Total ' + itemCount() + ' Produk';
    $('[data-rgcs-ordertotal]').textContent = rupiah(sub + ship);
    $('[data-rgcs-subtotal]').textContent = rupiah(sub + save);
    $('[data-rgcs-shipping]').textContent = state.rateKey ? rupiah(ship) : '-';
    $('[data-rgcs-feerow]').hidden = !(isCod() && parseFloat(CFG.feePercent) > 0);
    $('[data-rgcs-fee]').textContent = state.rateKey ? rupiah(fee) : '-';
    renderRedeem(P);
    var otherRow = $('[data-rgcs-otherrow]');
    if (otherRow) { otherRow.hidden = !(P.other > 0); $('[data-rgcs-other]').textContent = rupiah(P.other); }
    $('[data-rgcs-vprodrow]').hidden = P.vProd <= 0;
    $('[data-rgcs-vprod]').textContent = '-' + rupiah(P.vProd);
    $('[data-rgcs-vcoderow]').hidden = P.vCode <= 0;
    $('[data-rgcs-vcodelabel]').textContent = 'Voucher Toko' + (state.code ? ' (' + state.code.code + ')' : '');
    $('[data-rgcs-vcode]').textContent = '-' + rupiah(P.vCode);
    $('[data-rgcs-vshiprow]').hidden = P.vShip <= 0;
    $('[data-rgcs-vship]').textContent = '-' + rupiah(P.vShip);
    $('[data-rgcs-grand]').textContent = rupiah(P.total);
    $('[data-rgcs-total]').textContent = rupiah(P.total);
    $('[data-rgcs-saverow]').hidden = save <= 0;
    $('[data-rgcs-save]').textContent = '-' + rupiah(save);
    var hemat = save + P.vProd + P.vCode + P.vShip;
    $('[data-rgcs-barsave]').hidden = hemat <= 0;
    $('[data-rgcs-barsaveval]').textContent = rupiah(hemat);
    setBusy(state.busy);
  }

  // ------------------------------------------------------------------
  // Pembayaran
  // ------------------------------------------------------------------
  var snapLoading;
  function loadSnap() {
    if (window.snap) return Promise.resolve();
    if (snapLoading) return snapLoading;
    snapLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = CFG.snapJs;
      s.setAttribute('data-client-key', CFG.clientKey);
      s.onload = resolve;
      s.onerror = function () { snapLoading = null; reject(new Error('Gagal memuat halaman pembayaran. Periksa koneksi.')); };
      document.head.appendChild(s);
    });
    return snapLoading;
  }

  function utmParams() {
    var out = { page: location.href.split('#')[0].slice(0, 300) };
    var q = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'rg_px', 'fbclid', 'ttclid'].forEach(function (k) {
      if (q.get(k)) out[k] = q.get(k);
    });
    return out;
  }

  function setBusy(busy) {
    state.busy = busy;
    var btn = $('[data-rgcs-submit]');
    btn.disabled = busy;
    btn.classList.toggle('is-busy', busy);
  }

  function openSnap(order) {
    window.snap.pay(order.token, {
      onSuccess: function () {
        trackPurchase(order);
        finish(order, 'success');
      },
      onPending: function () { finish(order, 'pending'); },
      onError: function () {
        state.pending = null;
        setBusy(false);
        showMessage('Pembayaran gagal. Silakan coba lagi atau pilih metode lain.');
      },
      onClose: function () {
        setBusy(false);
        showMessage('Pembayaran belum selesai. Klik Buat Pesanan lagi untuk melanjutkan.', 'info');
      }
    });
  }

  // Hapus produk yang sudah dipesan dari keranjang Reglow Toko.
  function clearStoreCart() {
    if (!FROM_CART || !CFG.cartKey) return;
    // "Beli Sekarang" dari Live tidak lewat keranjang: keranjang dibiarkan.
    try { if (new URLSearchParams(window.location.search).get('rg_keep') === '1') return; } catch (e) { return; }
    try {
      var c = JSON.parse(localStorage.getItem(CFG.cartKey) || '[]');
      localStorage.setItem(CFG.cartKey, JSON.stringify(c.filter(function (l) { return !l.on; })));
    } catch (e) { /* mode privat */ }
  }

  function finish(order, status) {
    clearStoreCart();
    if (CFG.thankyouUrl) {
      var sep = CFG.thankyouUrl.indexOf('?') === -1 ? '?' : '&';
      window.location.href = CFG.thankyouUrl + sep + 'order=' + encodeURIComponent(order.order_code) + '&status=' + status;
      return;
    }
    var done = $('[data-rgcs-done]');
    var wa = CFG.adminWa
      ? '<a class="rgcs-wa" target="_blank" rel="noopener" href="https://wa.me/' + esc(CFG.adminWa) +
        '?text=' + encodeURIComponent('Halo admin, saya sudah order ' + order.order_code) + '">Konfirmasi ke WhatsApp Admin</a>'
      : '';
    done.innerHTML = status === 'cod'
      ? '<h3>Pesanan COD diterima 🎉</h3><p>Nomor order: <strong>' + esc(order.order_code) + '</strong></p><p>Siapkan uang tunai <strong>' + rupiah(order.total) + '</strong> saat paket tiba. Admin akan menghubungi via WhatsApp untuk konfirmasi.</p>' + wa
      : status === 'success'
      ? '<h3>Pembayaran berhasil 🎉</h3><p>Nomor order: <strong>' + esc(order.order_code) + '</strong></p><p>Pesanan segera kami proses dan nomor resi akan dikirim ke WhatsApp kamu.</p>' + wa
      : '<h3>Menunggu pembayaran</h3><p>Nomor order: <strong>' + esc(order.order_code) + '</strong></p><p>Selesaikan pembayaran sesuai instruksi sebelum batas waktu. Pesanan otomatis diproses setelah pembayaran masuk.</p>' + wa;
    $('[data-rgcs-main]').hidden = true;
    bar.hidden = true;
    done.hidden = false;
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // Kotak info tukar poin + sembunyikan voucher (voucher tidak berlaku saat tukar poin).
  function renderRedeem(P) {
    var R = CFG.redeem, box = $('[data-rgcs-redeem]');
    if (!R || !box) return;
    ['[data-rgcs-vouchercard]', '[data-rgcs-upsell]', '[data-rgcs-vtoko]'].forEach(function (sel) { var el = $(sel); if (el) el.hidden = true; });
    var row = $('[data-rgcs-pointsrow]');
    if (row) { row.hidden = !(P.points > 0); $('[data-rgcs-points]').textContent = '-' + rupiah(P.points); }
    var need = P.sub, has = R.balance || 0, fmt = function (n) { return Math.round(n).toLocaleString('id-ID'); };
    box.hidden = false;
    box.innerHTML = !R.loggedIn
      ? '<b>Tukar Poin</b><p>Masuk ke akunmu dulu untuk menukar poin. <a href="/akun">Masuk</a></p>'
      : '<b>Tukar Poin</b><p>Harga produk dibayar <b>' + fmt(need) + ' poin</b> (saldo ' + fmt(has) + ' poin). Ongkir dan biaya tetap dibayar' +
        (has < need ? '.</p><p class="rgcs-redeem-err">Poinmu belum cukup. Kurangi jumlah produk atau pilih produk lain.</p>' : '.</p>');
  }
  function redeemBlocked() {
    var R = CFG.redeem;
    if (!R) return '';
    if (!R.loggedIn) return 'Masuk ke akunmu dulu untuk menukar poin.';
    if ((R.balance || 0) < pricing().sub) return 'Poinmu belum cukup untuk pesanan ini.';
    return '';
  }

  function submit() {
    if (state.busy) return;
    initiate();
    showMessage('');
    if (!cartItems().length) return showMessage('Pilih minimal 1 produk.');
    if (redeemBlocked()) return showMessage(redeemBlocked());
    if (!state.addrSaved || addressError()) return openSheet('addr');
    if (!state.rateKey) {
      if (state.rates.length) return openSheet('ship');
      loadRates();
      return showMessage('Ongkir sedang dihitung. Tunggu sebentar lalu coba lagi.', 'info');
    }
    if (METHODS.length && !state.pay) return openSheet('pay');

    setBusy(true);

    // Sidik pesanan: data yang menentukan isi pesanan. Selama sama, klik ulang memakai pesanan yang sama.
    var key = JSON.stringify([cartItems(), state.rateKey, state.pay, state.useProd, state.useShip, state.addrSaved, state.code && state.code.code,
      ['name', 'phone', 'email', 'address', 'note'].map(function (n) { return field(n).value.trim(); })]);

    // Pesanan sudah dibuat tapi jendela pembayaran belum terbuka/ditutup: buka lagi pesanan yang sama.
    if (state.pending && state.pendingKey === key && !isCod()) {
      return loadSnap().then(function () { openSnap(state.pending); })
        .catch(function (e2) { setBusy(false); showMessage(e2.message + ' Klik Buat Pesanan lagi untuk mencoba.'); });
    }
    if (state.attemptKey !== key) {
      state.attempt = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
      state.attemptKey = key;
    }

    var body = Object.assign({
      name: field('name').value.trim(),
      phone: field('phone').value.trim(),
      email: field('email').value.trim(),
      address: field('address').value.trim(),
      district_code: state.addrSaved,
      district_label: state.district.label,
      note: field('note').value.trim(),
      website: field('website').value,
      // Harga yang dilihat pembeli ikut dikirim: bila berubah di server, pembeli diminta memeriksa ulang.
      items: cartItems().map(function (i) {
        var p = productById(i.id);
        return { id: i.id, qty: i.qty, price: p ? p.price : undefined, name: p ? p.name : '' };
      }),
      attempt: state.attempt,
      voucher_code: state.code ? state.code.code : '',
      rate_key: state.rateKey,
      use_voucher_product: state.useProd,
      use_voucher_shipping: state.useShip,
      pixels: (CFG.pixels || []).map(function (p) { return p.key; }),
      fbp: cookie('_fbp'),
      fbc: fbc(),
      ttp: cookie('_ttp'),
      ttclid: cookie('rg_ttclid'),
      redeem_points: !!CFG.redeem,
      payment_method: state.pay
    }, utmParams());

    if (isCod()) {
      return api('/order', { method: 'POST', body: body }).then(function (res) {
        trackOrderCreated(res);
        trackPurchase(res);
        finish(res, 'cod');
      }).catch(orderFailed);
    }

    // Snap dimuat bersamaan supaya cepat; kalau server membuat VA langsung, Snap tidak dipakai.
    var snapReady = loadSnap().catch(function (e) { return e; });
    api('/order', { method: 'POST', body: body }).then(function (res) {
      trackOrderCreated(res);
      // Transfer bank (VA): nomor VA tampil di halaman pembayaran toko.
      if (res.payment && res.payment.number) return finish(res, 'pending');
      // Simpan dulu: bila jendela pembayaran gagal terbuka, klik ulang membuka pesanan yang sama.
      state.pending = res;
      state.pendingKey = key;
      return snapReady.then(function (err) {
        if (err instanceof Error) throw new Error(err.message + ' Pesananmu sudah tersimpan, klik Buat Pesanan lagi untuk membuka pembayaran.');
        openSnap(res);
      });
    }).catch(orderFailed);
  }

  function orderFailed(e2) {
    setBusy(false);
    if (e2.data && e2.data.code === 'cart_changed') return applyCartChanges(e2.data);
    if (e2.data && e2.data.code === 'voucher_invalid') { state.code = null; updateSummary(); }
    if (e2.data && e2.data.code === 'cod_unavailable') applyCodRule();
    if (e2.status === 409) loadRates();
    showMessage(e2.message);
  }

  // Harga/stok berubah di server: perbarui tampilan dan minta pembeli memeriksa lalu menekan Buat Pesanan lagi.
  function applyCartChanges(data) {
    (data.changes || []).forEach(function (c) {
      var p = productById(c.id);
      if (c.type === 'price' && p) p.price = c.price;
      if (c.type === 'stock' && p) p.stock = c.stock;
      if (c.type === 'gone') {
        if (p) p.stock = 0;
        state.qty[p ? p.id : c.id] = 0;
      }
    });
    state.pending = null;
    CFG.products.forEach(function (p) {
      var row = root.querySelector('.rgcs-product[data-id="' + p.id + '"]');
      if (!row) return;
      if (p.stock === 0) { row.style.display = 'none'; return; }
      row.querySelector('.rgcs-price').textContent = rupiah(p.price);
      row.querySelector('input').max = maxQty(p);
    });
    Object.keys(state.qty).forEach(function (id) { setQty(id, state.qty[id], true); });
    loadRates();
    showMessage(data.message || 'Ada perubahan pada pesananmu. Periksa lagi lalu tekan Buat Pesanan.', 'warn');
  }

  // Data penerima/catatan berubah setelah order dibuat: buat order baru saat bayar lagi.
  ['name', 'phone', 'email', 'address', 'note'].forEach(function (n) {
    field(n).addEventListener('input', function () { state.pending = null; });
  });

  // Bar bawah tampil hanya saat checkout terlihat di layar.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      bar.classList.toggle('is-visible', entries[0].isIntersecting);
    }, { threshold: 0 }).observe(root);
  } else {
    bar.classList.add('is-visible');
  }

  renderProducts();
  setupDistrict();
  renderPayMethods();
  updateSummary();
  $('[data-rgcs-save-addr]').addEventListener('click', saveAddress);
  $('[data-rgcs-forget]').addEventListener('click', forgetAddress);
  restoreAddress();
  $('[data-rgcs-shipopts]').addEventListener('click', onRateClick);
  $('[data-rgcs-rates]').addEventListener('click', onRateClick);
  $('[data-rgcs-vlist]').addEventListener('click', onVoucherToggle);
  $('[data-rgcs-vcodeform]').addEventListener('submit', applyCode);
  $('[data-rgcs-vcodeon]').addEventListener('click', removeCode);
  $('[data-rgcs-submit]').addEventListener('click', submit);
})();
