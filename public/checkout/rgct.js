/* Reglow Checkout - halaman terima kasih. */
(function () {
  'use strict';

  var CFG = window.RGCT_CONFIG || {};
  var root = document.querySelector('[data-rgct]');
  if (!root || !CFG.rest) return;
  var body = root.querySelector('[data-rgct-body]');

  var q = new URLSearchParams(location.search);
  var code = q.get('order') || '';
  var pollTimer = null, polls = 0, firedPurchase = false, order = null;

  function rupiah(n) {
    return 'Rp' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var ICON = {
    ok: '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    wait: '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 7v5l3 2"/></svg>',
    cod: '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path fill="currentColor" d="M2 6h20v12H2zm2 2v8h16V8zm8 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"/></svg>',
    fail: '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M7 7l10 10M17 7 7 17"/></svg>'
  };

  var STATUS = {
    paid:     { cls: 'is-ok',   icon: 'ok',   title: 'Pembayaran Berhasil', text: 'Terima kasih! Pesananmu sedang kami siapkan untuk dikirim.' },
    cod:      { cls: 'is-ok',   icon: 'cod',  title: 'Pesanan COD Berhasil Dibuat', text: 'Siapkan uang tunai saat paket tiba. Admin akan menghubungi via WhatsApp untuk konfirmasi.' },
    pending:  { cls: 'is-wait', icon: 'wait', title: 'Menunggu Pembayaran', text: 'Selesaikan pembayaran agar pesanan bisa diproses. Halaman ini akan ter-update otomatis.' },
    failed:   { cls: 'is-fail', icon: 'fail', title: 'Pembayaran Kedaluwarsa / Gagal', text: 'Pesanan dibatalkan karena pembayaran tidak selesai. Silakan buat pesanan baru.' },
    refunded: { cls: 'is-fail', icon: 'fail', title: 'Dana Dikembalikan', text: 'Pembayaran untuk pesanan ini sudah dikembalikan.' }
  };

  function api(path) {
    return fetch(CFG.rest + path, { headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store' })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (d) {
          if (!res.ok || d.success === false) throw new Error(d.message || 'Gagal memuat pesanan.');
          return d;
        });
      });
  }

  function waLink() {
    if (!CFG.adminWa) return '';
    var text = (CFG.waText || '').replace('{kode}', code);
    return 'https://wa.me/' + CFG.adminWa + '?text=' + encodeURIComponent(text);
  }

  function row(label, value, cls) {
    return '<div class="rgcs-row' + (cls ? ' ' + cls : '') + '"><span>' + esc(label) + '</span><span>' + value + '</span></div>';
  }

  /* ---------- Halaman pembayaran Virtual Account (ala marketplace) ---------- */
  var payView = '', countTimer = null;
  var GUIDE = {
    bca: [
      ['m-Banking (BCA mobile)', ['Buka BCA mobile, pilih m-BCA lalu m-Transfer.', 'Pilih BCA Virtual Account, masukkan nomor Virtual Account di atas, lalu Send.', 'Periksa nama penerima dan total tagihan, lalu masukkan PIN m-BCA.']],
      ['Internet Banking (KlikBCA)', ['Masuk KlikBCA, pilih Transfer Dana lalu Transfer ke BCA Virtual Account.', 'Masukkan nomor Virtual Account di atas, lalu Lanjutkan.', 'Periksa detail tagihan, lalu masukkan respon KeyBCA.']],
      ['ATM BCA', ['Pilih Transaksi Lainnya, lalu Transfer, lalu Ke Rek BCA Virtual Account.', 'Masukkan nomor Virtual Account di atas, lalu Benar.', 'Periksa detail tagihan, lalu pilih Ya.']]
    ],
    bni: [
      ['m-Banking (BNI Mobile)', ['Buka BNI Mobile Banking, pilih Transfer lalu Virtual Account Billing.', 'Masukkan nomor Virtual Account di atas, lalu Lanjut.', 'Periksa detail tagihan, lalu masukkan password transaksi.']],
      ['Internet Banking BNI', ['Pilih Transfer lalu Virtual Account Billing.', 'Masukkan nomor Virtual Account di atas, lalu Lanjut.', 'Periksa detail tagihan, lalu masukkan kode otentikasi.']],
      ['ATM BNI', ['Pilih Menu Lain, lalu Transfer, lalu Virtual Account Billing.', 'Masukkan nomor Virtual Account di atas, lalu Benar.', 'Periksa detail tagihan, lalu pilih Ya.']]
    ],
    bri: [
      ['m-Banking (BRImo)', ['Buka BRImo, pilih Pembayaran lalu BRIVA.', 'Masukkan nomor Virtual Account di atas, lalu Lanjutkan.', 'Periksa detail tagihan, lalu masukkan PIN.']],
      ['Internet Banking BRI', ['Pilih Pembayaran lalu BRIVA.', 'Masukkan nomor Virtual Account di atas.', 'Periksa detail tagihan, lalu masukkan password dan mToken.']],
      ['ATM BRI', ['Pilih Transaksi Lain, lalu Pembayaran, lalu Lainnya, lalu BRIVA.', 'Masukkan nomor Virtual Account di atas, lalu Benar.', 'Periksa detail tagihan, lalu pilih Ya.']]
    ],
    permata: [
      ['m-Banking (PermataMobile X)', ['Pilih Bayar Tagihan lalu Virtual Account.', 'Masukkan nomor Virtual Account di atas.', 'Periksa detail tagihan, lalu konfirmasi.']],
      ['ATM Permata', ['Pilih Transaksi Lainnya, lalu Pembayaran, lalu Pembayaran Lainnya, lalu Virtual Account.', 'Masukkan nomor Virtual Account di atas, lalu Benar.', 'Periksa detail tagihan, lalu pilih Ya.']]
    ],
    cimb: [
      ['m-Banking (OCTO Mobile)', ['Pilih menu Transfer atau Bayar ke Virtual Account.', 'Masukkan nomor Virtual Account di atas.', 'Periksa detail tagihan, lalu konfirmasi.']],
      ['ATM CIMB Niaga', ['Pilih menu Transfer atau Pembayaran ke Virtual Account.', 'Masukkan nomor Virtual Account di atas.', 'Periksa detail tagihan, lalu konfirmasi.']]
    ],
    mandiri: [
      ["m-Banking (Livin' by Mandiri)", ['Pilih Bayar, lalu cari penyedia jasa dengan kode perusahaan di atas (Midtrans).', 'Masukkan Kode Bayar di atas, lalu Lanjutkan.', 'Periksa detail tagihan, lalu masukkan PIN.']],
      ['ATM Mandiri', ['Pilih Bayar/Beli, lalu Lainnya, lalu Multi Payment.', 'Masukkan kode perusahaan di atas, lalu Kode Bayar di atas.', 'Periksa detail tagihan, lalu pilih Ya.']]
    ]
  };
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function wib(iso) {
    var d = new Date(new Date(iso).getTime() + 7 * 3600000);
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    return { long: d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ', ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()),
      short: z(d.getUTCDate()) + '-' + z(d.getUTCMonth() + 1) + '-' + d.getUTCFullYear() + ' ' + z(d.getUTCHours()) + ':' + z(d.getUTCMinutes()) };
  }
  function leftText(iso) {
    var s = Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 1000));
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    return (h ? h + ' jam ' : '') + m + ' menit ' + sec + ' detik';
  }
  function seenKey() { return 'rgct_paid_view_' + code; }
  function vaView(o) {
    var p = o.payment, due = wib(p.expires_at);
    var guide = (GUIDE[p.bank] || []).map(function (g, i) {
      return '<details class="rgct-guide"' + (i === 0 ? ' open' : '') + '><summary>Petunjuk Transfer ' + esc(g[0]) + '</summary><ol>' +
        g[1].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></details>';
    }).join('');
    return '<div class="rgct-pay">' +
      '<div class="rgcs-card rgct-pay-rows">' +
        '<div class="rgct-pay-row"><span>Total Pembayaran</span><b class="rgct-red">' + rupiah(o.total) + '</b></div>' +
        '<div class="rgct-pay-row"><span>Bayar Dalam</span><span class="rgct-pay-due"><b class="rgct-red" data-rgct-left>' + leftText(p.expires_at) + '</b><small>Jatuh tempo ' + esc(due.long) + '</small></span></div>' +
      '</div>' +
      '<div class="rgcs-card rgct-pay-bank">' +
        '<div class="rgct-pay-bankname">' + esc(p.label) + '</div>' +
        (p.biller_code ? '<div class="rgct-pay-field"><small>Kode Perusahaan</small><div><b class="rgct-va">' + esc(p.biller_code) + '</b><button type="button" class="rgct-copy" data-rgct-copyval="' + esc(p.biller_code) + '">Salin</button></div></div>' : '') +
        '<div class="rgct-pay-field"><small>' + (p.bank === 'mandiri' ? 'Kode Bayar' : 'No. Virtual Account') + '</small><div><b class="rgct-va">' + esc(String(p.number).replace(/(\d{4})(?=\d)/g, '$1 ')) + '</b>' +
          '<button type="button" class="rgct-copy" data-rgct-copyval="' + esc(p.number) + '">Salin</button></div></div>' +
        '<p class="rgct-pay-note">Pembayaran dicek otomatis. Halaman ini berubah sendiri setelah pembayaran masuk.</p>' +
      '</div>' +
      (guide ? '<div class="rgcs-card rgct-guides">' + guide + '</div>' : '') +
      '<div class="rgct-pay-ok"><button type="button" class="rgcs-submit rgcs-block" data-rgct-payok>OK</button></div>' +
    '</div>';
  }
  function pendingHero(o) {
    var due = wib(o.payment.expires_at);
    return '<div class="rgct-pend">' +
      '<div class="rgct-pend-title"><span aria-hidden="true">!</span> Pembayaran Tertunda</div>' +
      '<p>Mohon bayar sebesar ' + rupiah(o.total) + ' sebelum ' + esc(due.short) + ' WIB.</p>' +
      '<div class="rgct-pend-btns"><a href="' + esc(CFG.shopUrl || '/') + '">Beranda</a><button type="button" data-rgct-showpay>Lihat Pembayaran</button></div>' +
    '</div>';
  }
  function setHead(title) {
    var h = root.querySelector('.rgcs-head');
    if (h) h.innerHTML = '<span>' + esc(title) + '</span>';
  }
  function tickLeft() {
    clearInterval(countTimer);
    if (!order || !order.payment) return;
    countTimer = setInterval(function () {
      var el = body.querySelector('[data-rgct-left]');
      if (!el) return clearInterval(countTimer);
      el.textContent = leftText(order.payment.expires_at);
    }, 1000);
  }

  function render(o) {
    order = o;
    var isVa = o.payment_status === 'pending' && o.payment && o.payment.number;
    if (isVa) {
      if (!payView) { try { payView = sessionStorage.getItem(seenKey()) ? 'status' : 'pay'; } catch (e) { payView = 'pay'; } }
      if (payView === 'pay') {
        setHead('Pembayaran');
        body.innerHTML = vaView(o);
        tickLeft();
        schedulePoll(o);
        return;
      }
    }
    setHead('Status Pesanan');
    var st = STATUS[o.payment_status] || STATUS.pending;
    var items = o.items.map(function (it) {
      var thumb = it.image
        ? '<img class="rgcs-thumb" src="' + esc(it.image) + '" alt="" width="64" height="64">'
        : '<span class="rgcs-thumb" aria-hidden="true">' + esc(it.name.charAt(0)) + '</span>';
      return '<div class="rgcs-product">' + thumb + '<div class="rgcs-pinfo"><span class="rgcs-pname">' + esc(it.name) + '</span>' +
        '<div class="rgcs-pbottom"><span class="rgcs-price">' + rupiah(it.price) + '</span><span class="rgct-qty">x' + it.qty + '</span></div></div></div>';
    }).join('');

    var actions = '';
    if (o.payment_status === 'pending' && o.snap_token && CFG.clientKey) {
      actions += '<button type="button" class="rgcs-submit rgcs-block" data-rgct-pay>Lanjutkan Pembayaran</button>';
    }
    if (waLink()) {
      actions += '<a class="rgct-btn rgct-wa" target="_blank" rel="noopener" href="' + esc(waLink()) + '">Konfirmasi via WhatsApp</a>';
    }
    actions += '<a class="rgct-btn" href="' + esc(CFG.shopUrl || '/') + '">Kembali Belanja</a>';

    body.innerHTML = (isVa ? pendingHero(o) : '') +
      (isVa ? '' : '<div class="rgcs-card rgct-hero ' + st.cls + '">' +
        '<span class="rgct-badge">' + ICON[st.icon] + '</span>' +
        '<h2>' + esc(st.title) + '</h2>' +
        '<p>' + (o.first_name ? 'Hai ' + esc(o.first_name) + ', ' : '') + esc(st.text) + '</p>' +
        '<div class="rgct-amount"><small>' + (o.payment_status === 'cod' ? 'Bayar ke kurir' : 'Total Pembayaran') + '</small><strong>' + rupiah(o.total) + '</strong></div>' +
      '</div>') +

      '<div class="rgcs-card rgct-info">' +
        row('No. Pesanan', '<span class="rgct-code">' + esc(o.order_code) + '</span> <button type="button" class="rgct-copy" data-rgct-copy>Salin</button>') +
        row('Waktu Pemesanan', esc(o.created_at)) +
        row('Metode Pembayaran', esc(o.payment_label || '-')) +
        row('Pengiriman', esc(o.courier || '-')) +
        (o.resi ? row('No. Resi', '<strong>' + esc(o.resi) + '</strong>') : '') +
      '</div>' +

      '<div class="rgcs-card rgct-items"><div class="rgcs-detail-title">Rincian Pesanan</div>' + items + '</div>' +

      '<div class="rgcs-card rgcs-detail">' +
        '<div class="rgcs-detail-title">Rincian Pembayaran</div>' +
        row('Subtotal Pesanan', rupiah(o.subtotal)) +
        row('Subtotal Pengiriman', rupiah(o.shipping_cost)) +
        (o.voucher_product ? row('Voucher Diskon', '-' + rupiah(o.voucher_product), 'rgct-minus') : '') +
        (o.voucher_shipping ? row('Voucher Ongkir', '-' + rupiah(o.voucher_shipping), 'rgct-minus') : '') +
        (o.service_fee ? row('Biaya Layanan', rupiah(o.service_fee)) : '') +
        row('Total Pembayaran', rupiah(o.total), 'rgcs-row-total') +
      '</div>' +

      '<div class="rgct-actions">' + actions + '</div>' +
      '<div class="rgcs-message" data-rgct-msg role="alert" hidden></div>';

    firePurchase(o);
    schedulePoll(o);
  }

  function renderError(msg) {
    body.innerHTML = '<div class="rgcs-card rgct-hero is-fail"><span class="rgct-badge">' + ICON.fail + '</span>' +
      '<h2>Pesanan tidak ditemukan</h2><p>' + esc(msg) + '</p></div>' +
      '<div class="rgct-actions"><a class="rgct-btn" href="' + esc(CFG.shopUrl || '/') + '">Kembali Belanja</a></div>';
  }

  // Purchase dengan event_id sama seperti checkout & server -> Meta menghitung sekali.
  function firePurchase(o) {
    if (firedPurchase || (o.payment_status !== 'paid' && o.payment_status !== 'cod')) return;
    firedPurchase = true;
    var data = {
      value: o.total, currency: 'IDR', content_type: 'product',
      content_ids: o.items.map(function (i) { return i.id; }),
      contents: o.items.map(function (i) { return { id: i.id, quantity: i.qty }; }),
      num_items: o.items.reduce(function (n, i) { return n + i.qty; }, 0)
    };
    // Pelacak toko (rgtrack.js): semua Pixel Meta + TikTok + log perilaku, sekali per pesanan di browser ini.
    if (window.RG_TRACK && window.rgt) {
      data._order = o.order_code;
      try { window.rgt('track', 'Purchase', data, { id: 'PUR-' + o.order_code, once: 'PUR-' + o.order_code }); } catch (e) {}
      return;
    }
    try {
      if (window.fbq) {
        if (o.pixels && o.pixels.length) {
          var have = [];
          try { have = (window.fbq.getState().pixels || []).map(function (x) { return String(x.id); }); } catch (e) {}
          o.pixels.forEach(function (id) {
            if (have.indexOf(String(id)) === -1) window.fbq('init', id);
            window.fbq('trackSingle', id, 'Purchase', data, { eventID: 'PUR-' + o.order_code });
          });
        } else {
          window.fbq('track', 'Purchase', data, { eventID: 'PUR-' + o.order_code });
        }
      }
    } catch (e) {}
    try { if (window.ttq) window.ttq.track('CompletePayment', { value: o.total, currency: 'IDR' }); } catch (e) {}
  }

  // Cek status tiap 5 detik selama ~10 menit pertama, lalu tiap 30 detik selama halaman masih menunggu.
  function pollDelay() { return polls > 120 ? 30000 : 5000; }
  function schedulePoll(o) {
    clearTimeout(pollTimer);
    if (o.payment_status !== 'pending') return;
    pollTimer = setTimeout(function () { polls++; load(true); }, pollDelay());
  }

  function load(silent) {
    if (!code) return renderError('Kode pesanan tidak ada di alamat halaman.');
    api('/order-status?code=' + encodeURIComponent(code)).then(function (o) {
      if (silent && order && o.payment_status === order.payment_status) return schedulePoll(o);
      render(o);
    }).catch(function (e) {
      if (!silent) return renderError(e.message);
      // Sinyal putus sesaat: jangan berhenti, coba lagi nanti (dan langsung saat koneksi kembali).
      if (order) schedulePoll(order);
    });
  }

  var snapLoading;
  function loadSnap() {
    if (window.snap) return Promise.resolve();
    if (snapLoading) return snapLoading;
    snapLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = CFG.snapJs;
      s.setAttribute('data-client-key', CFG.clientKey);
      s.onload = resolve;
      s.onerror = function () { snapLoading = null; reject(new Error('Gagal memuat pembayaran.')); };
      document.head.appendChild(s);
    });
    return snapLoading;
  }

  function msg(text) {
    var box = body.querySelector('[data-rgct-msg]');
    if (!box) return;
    box.className = 'rgcs-message rgcs-message--info';
    box.textContent = text;
    box.hidden = !text;
  }

  body.addEventListener('click', function (e) {
    var cv = e.target.closest('[data-rgct-copyval]');
    if (cv) {
      var val = cv.getAttribute('data-rgct-copyval');
      var ok = function () { cv.textContent = 'Tersalin'; setTimeout(function () { cv.textContent = 'Salin'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(val).then(ok, ok); else ok();
      return;
    }
    if (e.target.closest('[data-rgct-payok]')) {
      payView = 'status';
      try { sessionStorage.setItem(seenKey(), '1'); } catch (err) { /* mode privat */ }
      if (order) render(order);
      window.scrollTo(0, 0);
      return;
    }
    if (e.target.closest('[data-rgct-showpay]')) {
      payView = 'pay';
      if (order) render(order);
      window.scrollTo(0, 0);
      return;
    }
    if (e.target.closest('[data-rgct-copy]')) {
      var btn = e.target.closest('[data-rgct-copy]');
      var done = function () { btn.textContent = 'Tersalin'; setTimeout(function () { btn.textContent = 'Salin'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(done, done); else done();
      return;
    }
    if (e.target.closest('[data-rgct-pay]') && order && order.snap_token) {
      loadSnap().then(function () {
        window.snap.pay(order.snap_token, {
          onSuccess: function () { load(); },
          onPending: function () { load(); },
          onError: function () { msg('Pembayaran gagal. Coba lagi atau pilih metode lain.'); },
          onClose: function () { msg('Pembayaran belum selesai.'); }
        });
      }).catch(function (err) { msg(err.message); });
    }
  });

  window.addEventListener('online', function () {
    if (!order) load(false); // halaman pertama gagal dimuat karena offline
    else if (order.payment_status === 'pending') load(true);
  });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && order && order.payment_status === 'pending') load(true);
  });

  load(false);
})();
