/*
 * Pelacak perilaku pengunjung toko Reglow.
 * - Satu ID pengunjung (cookie rg_vid, 1 tahun) + sesi (habis setelah 30 menit tanpa aktivitas).
 * - Setiap event dikirim ke SEMUA Pixel Meta (trackSingle) dan Pixel TikTok (ttq.instance) dengan event_id
 *   yang sama, lalu dicatat ke /api/track. Server meneruskan event yang sama ke Conversions API Meta dan
 *   TikTok Events API (dobel dihapus oleh Meta/TikTok lewat event_id).
 * - Parameter berawalan _ hanya untuk dashboard admin, tidak dikirim ke Pixel.
 * Pemakaian: rgt('track', 'ViewContent', { content_ids: ['12'], value: 90000, _slug: 'serum' })
 */
(function () {
  'use strict';
  var CFG = window.RG_TRACK || {};
  var MAP = CFG.map || {};
  var META = (CFG.meta || []).map(String);
  var TT = (CFG.tiktok || []).map(String);
  var URL_ = CFG.url || '/api/track';
  var prev = window.rgt;
  var queued = (prev && prev.q) || [];

  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  function setCookie(name, val, days) {
    try { document.cookie = name + '=' + encodeURIComponent(val) + '; path=/; max-age=' + days * 86400 + '; SameSite=Lax'; } catch (e) { /* abaikan */ }
  }
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch (e) { /* abaikan */ }
    return '';
  }
  function ss(k, v) {
    try { if (v === undefined) return sessionStorage.getItem(k) || ''; sessionStorage.setItem(k, v); } catch (e) { /* abaikan */ }
    return '';
  }
  function rand(n) {
    var s = '', a = 'abcdefghijklmnopqrstuvwxyz0123456789';
    for (var i = 0; i < n; i++) s += a.charAt(Math.floor(Math.random() * a.length));
    return s;
  }

  // ---------- identitas ----------
  var vid = cookie('rg_vid') || ls('rg_vid');
  if (!/^[A-Za-z0-9_.-]{6,64}$/.test(vid)) vid = 'v' + Date.now().toString(36) + rand(8);
  setCookie('rg_vid', vid, 365); ls('rg_vid', vid);

  function session() {
    var raw = ss('rg_sid').split('|'), t = Date.now();
    var sid = raw[0] && t - (+raw[1] || 0) < 30 * 60000 ? raw[0] : 's' + t.toString(36) + rand(5);
    ss('rg_sid', sid + '|' + t);
    return sid;
  }

  var qs = new URLSearchParams(location.search);
  var utm = {};
  try { utm = JSON.parse(ss('rg_utm') || '{}'); } catch (e) { utm = {}; }
  if (qs.get('utm_source')) {
    utm = {};
    ['source', 'medium', 'campaign', 'content', 'term'].forEach(function (k) { var v = qs.get('utm_' + k); if (v) utm[k] = v; });
    ss('rg_utm', JSON.stringify(utm));
  }
  var ref = ss('rg_ref');
  if (!ref && document.referrer && document.referrer.indexOf(location.host) === -1) { ref = document.referrer.slice(0, 300); ss('rg_ref', ref); }
  if (qs.get('ttclid')) setCookie('rg_ttclid', qs.get('ttclid'), 30);
  if (qs.get('fbclid') && !cookie('_fbc')) setCookie('_fbc', 'fb.1.' + Date.now() + '.' + qs.get('fbclid'), 90);

  function ids() {
    return { vid: vid, fbp: cookie('_fbp'), fbc: cookie('_fbc'), ttp: cookie('_ttp'), ttclid: cookie('rg_ttclid') };
  }

  // ---------- Pixel Meta ----------
  /* eslint-disable */
  if (META.length && !window.fbq) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  }
  // ---------- Pixel TikTok ----------
  if (TT.length && !window.ttq) {
    !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent'];
      ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; };
      ttq.load = function (e, n) { var r = 'https://analytics.tiktok.com/i18n/pixel/events.js', o = n && n.partner; ttq._i = ttq._i || {}, ttq._i[e] = [], ttq._i[e]._u = r, ttq._t = ttq._t || {}, ttq._t[e] = +new Date, ttq._o = ttq._o || {}, ttq._o[e] = n || {};
        n = d.createElement('script'); n.type = 'text/javascript', n.async = !0, n.src = r + '?sdkid=' + e + '&lib=' + t; e = d.getElementsByTagName('script')[0]; e.parentNode.insertBefore(n, e); };
    }(window, document, 'ttq');
  }
  /* eslint-enable */
  (function initPixels() {
    if (META.length) {
      var have = [];
      try { have = (window.fbq.getState().pixels || []).map(function (x) { return String(x.id); }); } catch (e) { /* belum dimuat */ }
      META.forEach(function (id) { if (have.indexOf(id) === -1) window.fbq('init', id, { external_id: vid }); });
    }
    if (TT.length) {
      var loaded = (window.ttq && window.ttq._i) || {};
      TT.forEach(function (code) { if (!loaded[code]) window.ttq.load(code); });
    }
  })();

  function publicParams(p) {
    var o = {};
    for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k) && k.charAt(0) !== '_' && p[k] !== undefined && p[k] !== '') o[k] = p[k];
    if (o.value !== undefined && !o.currency) o.currency = 'IDR';
    return o;
  }
  function tiktokParams(p) {
    var o = {};
    var list = p.contents || (p.content_ids || []).map(function (id) { return { id: id }; });
    if (list.length) {
      o.contents = list.map(function (c) {
        var x = { content_id: String(c.id) };
        if (c.quantity) x.quantity = c.quantity;
        if (c.item_price !== undefined) x.price = c.item_price;
        if (p.content_name && list.length === 1) x.content_name = p.content_name;
        return x;
      });
      o.content_type = p.content_type === 'product_group' ? 'product_group' : 'product';
    }
    if (p.value !== undefined) { o.value = p.value; o.currency = 'IDR'; }
    if (p.search_string) o.query = p.search_string;
    return o;
  }

  // ---------- kiriman ke server ----------
  var buf = [], timer = 0;
  function flush() {
    clearTimeout(timer); timer = 0;
    if (!buf.length) return;
    var i = ids();
    var body = JSON.stringify({ vid: vid, sid: session(), fbp: i.fbp, fbc: i.fbc, ttp: i.ttp, ttclid: i.ttclid, ref: ref, utm: utm, events: buf.splice(0, 25) });
    var sent = false;
    try { if (navigator.sendBeacon) sent = navigator.sendBeacon(URL_, new Blob([body], { type: 'text/plain' })); } catch (e) { /* abaikan */ }
    if (!sent) { try { fetch(URL_, { method: 'POST', body: body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }); } catch (e) { /* abaikan */ } }
    if (buf.length) flush();
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flush(); });
  window.addEventListener('pagehide', flush);

  /** opts: { id: event_id tetap (mis. IC-<kode order>), once: kunci agar hanya terkirim sekali per browser, noLog,
   *  meta: daftar ID Pixel Meta tujuan (kosong = semua; mis. Purchase hanya ke Pixel akun iklan yang diklik) } */
  function track(name, params, opts) {
    params = params || {}; opts = opts || {};
    var m = MAP[name];
    if (!m) return '';
    if (opts.once) { if (ls('rg_once_' + opts.once)) return ''; ls('rg_once_' + opts.once, '1'); }
    var id = opts.id || (name.slice(0, 3).toUpperCase() + '-' + Date.now().toString(36) + rand(6));
    var pub = publicParams(params);
    try {
      var only = (opts.meta || []).map(String);
      var targets = only.length ? META.filter(function (pid) { return only.indexOf(pid) !== -1; }) : META;
      if (!targets.length) targets = META;
      if (m.m && window.fbq && targets.length) {
        targets.forEach(function (pid) { window.fbq(m.m === 's' ? 'trackSingle' : 'trackSingleCustom', pid, name, pub, { eventID: id }); });
      }
    } catch (e) { /* abaikan */ }
    try {
      if (window.ttq && TT.length) {
        if (name === 'PageView') window.ttq.page();
        else if (m.t) { var tp = tiktokParams(params); TT.forEach(function (code) { window.ttq.instance(code).track(m.t, tp, { event_id: id }); }); }
      }
    } catch (e) { /* abaikan */ }
    if (!opts.noLog) {
      buf.push({ n: name, id: id, url: location.href.slice(0, 500), p: params });
      if (buf.length >= 20) flush(); else if (!timer) timer = setTimeout(flush, 1500);
    }
    return id;
  }

  function rgt(cmd) {
    var a = Array.prototype.slice.call(arguments, 1);
    if (cmd === 'track') return track(a[0], a[1], a[2]);
    if (cmd === 'flush') return flush();
    return '';
  }
  window.rgt = rgt;
  window.RGTrack = { track: track, ids: ids, flush: flush, vid: vid };

  track('PageView', { _tab: (location.pathname || '/').slice(0, 40) });
  queued.forEach(function (args) { rgt.apply(null, args); });
})();
