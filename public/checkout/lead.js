/*
 * Simpan otomatis formulir checkout sebagai "calon pembeli" (dashboard admin → Calon Pembeli),
 * walau pembeli belum klik "Buat Pesanan". Terpisah dari rgcs.js supaya rgcs.js tetap apa adanya.
 * Hanya dikirim bila nomor WhatsApp sudah terisi; gagal kirim tidak pernah mengganggu checkout.
 */
(function () {
  'use strict';
  var root = document.querySelector('[data-rgcs]');
  if (!root || !window.JSON || !window.fetch) return;

  var URL_LEAD = '/api/checkout/lead';
  var KEY = 'rgcs_lead_id';

  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 40);
  }
  var leadId = '';
  try { leadId = localStorage.getItem(KEY) || ''; } catch (e) { /* mode privat */ }
  if (!/^[A-Za-z0-9-]{16,64}$/.test(leadId)) {
    leadId = newId();
    try { localStorage.setItem(KEY, leadId); } catch (e) { /* mode privat */ }
  }

  function val(name) {
    var el = document.querySelector('[data-rgcs-field="' + name + '"]');
    return el ? String(el.value || '').trim() : '';
  }
  function items() {
    var out = [];
    var rows = root.querySelectorAll('.rgcs-product[data-id]');
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].classList.contains('is-off')) continue;
      var inp = rows[i].querySelector('input');
      var qty = inp ? parseInt(inp.value, 10) || 0 : 0;
      if (qty > 0) out.push({ id: rows[i].getAttribute('data-id'), qty: qty });
    }
    return out;
  }
  function utm() {
    var o = {};
    try {
      var q = new URLSearchParams(window.location.search);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'rg_px', 'fbclid', 'ttclid'].forEach(function (k) {
        var v = q.get(k);
        if (v) o[k] = v;
      });
    } catch (e) { /* abaikan */ }
    return o;
  }
  function orderDone() {
    var d = root.querySelector('[data-rgcs-done]');
    return !!d && !d.hidden;
  }

  var last = '';
  var finished = false;
  function send(useBeacon) {
    if (finished) return;
    if (orderDone()) {
      // Order sudah dibuat: belanja berikutnya di perangkat ini memakai ID baru.
      finished = true;
      try { localStorage.removeItem(KEY); } catch (e) { /* abaikan */ }
      return;
    }
    var phone = val('phone').replace(/\D/g, '');
    if (phone.length < 9) return;
    var data = Object.assign({
      lead_id: leadId,
      name: val('name'),
      phone: val('phone'),
      email: val('email'),
      address: val('address'),
      district_label: val('district_search'),
      note: val('note'),
      website: val('website'),
      items: items()
    }, utm());
    var body = JSON.stringify(data);
    if (body === last) return;
    last = body;
    try {
      if (useBeacon && navigator.sendBeacon) {
        navigator.sendBeacon(URL_LEAD, new Blob([body], { type: 'text/plain;charset=UTF-8' }));
        return;
      }
      fetch(URL_LEAD, { method: 'POST', body: body, headers: { 'Content-Type': 'application/json' }, keepalive: true })
        .catch(function () { last = ''; });
    } catch (e) { last = ''; }
  }

  var timer;
  function soon() {
    clearTimeout(timer);
    timer = setTimeout(function () { send(false); }, 1500);
  }
  function relevant(t) {
    return t && t.closest && (t.closest('[data-rgcs-field]') || t.closest('.rgcs-product') || t.closest('[data-rgcs-suggest]'));
  }
  document.addEventListener('input', function (e) { if (relevant(e.target)) soon(); }, true);
  document.addEventListener('change', function (e) { if (relevant(e.target)) soon(); }, true);
  document.addEventListener('click', function (e) { if (relevant(e.target)) soon(); }, true);
  // Pembeli menutup / meninggalkan halaman: kirim yang terakhir.
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') send(true); });
  window.addEventListener('pagehide', function () { send(true); });
})();
