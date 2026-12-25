/* Pop-up toko (Admin -> Pop-up dan Notifikasi). Tidak memuat apa pun selain satu cek bila tidak ada pop-up aktif.
   Kapan tampil ditentukan popup-rules.js dari event pelacakan toko (toko.js track). Hanya dimuat di halaman toko,
   jadi pop-up tidak pernah ada di checkout dan pembayaran. Paling banyak satu tampil pada satu waktu.
   Kartu tidak menutup halaman: toko dan pop-up LIVE tetap bisa dipakai. */
(function () {
  'use strict';
  var app = document.getElementById('rgt-app');
  if (!app || !window.fetch) return;
  var SUBBED = 'rgt_push_on', LOG = 'rgt_promo_log', SES = 'rgt_promo_ses', CART_AT = 'rgt_promo_cart_at';
  function read(s, k) { try { return s.getItem(k) || ''; } catch { return ''; } }
  function write(s, k, v) { try { s.setItem(k, v); } catch { /* penyimpanan diblokir */ } }
  function parse(s, k, d) { try { var v = JSON.parse(read(s, k)); return v && typeof v === 'object' ? v : d; } catch { return d; } }
  function storage(name) { try { return window[name]; } catch { return null; } }
  var local = storage('localStorage'), session = storage('sessionStorage');
  function visitorId() { var m = document.cookie.match(/(?:^|; )rg_vid=([A-Za-z0-9_.-]{6,64})/); return m ? m[1] : read(local, 'rg_vid'); }

  /* 'ask' = tombol izin, 'ios' = perlu ditambahkan ke Layar Utama dulu, '' = tidak bisa atau sudah aktif */
  function pushMode(p, key) {
    if (!p.ask_push || !key) return '';
    if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) {
      if (Notification.permission === 'denied') return '';
      return Notification.permission === 'granted' && read(local, SUBBED) === key ? '' : 'ask';
    }
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var inApp = /FBAN|FBAV|Instagram|TikTok|musical_ly|Line\//i.test(navigator.userAgent);
    var installed = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    return ios && !inApp && !installed ? 'ios' : '';
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function subscribe(key) {
    // Izin diminta di sini, langsung dari klik pengunjung.
    return Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Izin notifikasi ditolak. Anda bisa mengubahnya di pengaturan browser.' : 'Izin belum diberikan. Tekan tombolnya lagi bila berubah pikiran.');
      return navigator.serviceWorker.register('/sw.js').then(function () { return navigator.serviceWorker.ready; });
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (sub) { return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }); });
    }).then(function (sub) {
      return fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) throw new Error(d.message || 'Notifikasi belum bisa diaktifkan. Coba lagi nanti.');
        write(local, SUBBED, key);
      });
    });
  }

  /* Pasang kartu. on: { click, push, close, gone }. Mengembalikan drop() untuk melepasnya tanpa dihitung ditutup pengunjung. */
  function show(p, key, mode, on) {
    var root = document.documentElement;
    var box = el('section', 'rgt-promo');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-labelledby', 'rgt-promo-title');
    box.style.setProperty('--rgt-accent', getComputedStyle(app).getPropertyValue('--rgt-accent') || '#ee4d2d');
    var close = el('button', 'rgt-promo-close', '\u00d7');
    close.type = 'button';
    close.setAttribute('aria-label', 'Tutup pop-up');
    box.appendChild(close);
    var scroll = el('div', 'rgt-promo-scroll');
    if (p.image) {
      var img = el('img', 'rgt-promo-img');
      img.alt = '';
      img.onerror = function () { img.remove(); };
      img.src = p.image;
      scroll.appendChild(img);
    }
    var body = el('div', 'rgt-promo-body');
    var h = el('h2', 'rgt-promo-title', p.title);
    h.id = 'rgt-promo-title';
    body.appendChild(h);
    if (p.body) body.appendChild(el('p', 'rgt-promo-text', p.body));
    if (p.button_label && p.button_link) {
      var a = el('a', 'rgt-promo-btn', p.button_label);
      a.href = p.button_link;
      if (/^https:/.test(p.button_link)) { a.target = '_blank'; a.rel = 'noopener'; }
      a.addEventListener('click', function () { on.click(); drop(); });
      body.appendChild(a);
    }
    if (mode === 'ask') {
      var ask = el('button', 'rgt-promo-btn rgt-promo-btn--line', 'Aktifkan notifikasi');
      ask.type = 'button';
      var note = el('p', 'rgt-promo-note', 'Info promo lewat browser ini. Bisa dimatikan kapan saja.');
      note.setAttribute('role', 'status');
      ask.addEventListener('click', function () {
        ask.disabled = true;
        note.textContent = 'Menunggu izin browser\u2026';
        subscribe(key).then(function () {
          on.click();
          on.push();
          ask.remove();
          note.textContent = 'Notifikasi aktif. Info promo berikutnya muncul di perangkat ini.';
        }).catch(function (e) {
          ask.disabled = false;
          note.textContent = e && e.name === 'Error' && e.message ? e.message : 'Browser ini belum bisa mengaktifkan notifikasi. Coba lagi nanti.';
          if (Notification.permission === 'denied') ask.remove();
        });
      });
      body.appendChild(ask);
      body.appendChild(note);
    } else if (mode === 'ios') {
      // Notifikasi di iPhone butuh manifest standalone; dipasang hanya saat caranya ditampilkan.
      var man = document.createElement('link');
      man.rel = 'manifest'; man.href = '/api/push/manifest';
      document.head.appendChild(man);
      body.appendChild(el('p', 'rgt-promo-note', 'Mau dapat notifikasi promo di iPhone? Ketuk Bagikan, pilih Tambah ke Layar Utama, lalu buka toko dari ikon barunya.'));
    }
    scroll.appendChild(body);
    box.appendChild(scroll);

    function place() {
      var hide = covered();
      if (box.hidden !== hide) box.hidden = hide;
      root.classList.toggle('rgt-promo-open', !hide);
      if (hide) return;
      // Di atas menu bawah, tombol beli, dan baris checkout keranjang.
      var bottom = 16;
      document.querySelectorAll('.rgt-glow-nav, .sp-nav, .rgt-buybar, .rgt-checkout-bar, .rgt-ck-foot').forEach(function (n) {
        var r = n.getBoundingClientRect();
        if (r.height && r.top < innerHeight) bottom = Math.max(bottom, Math.round(innerHeight - r.top + 12));
      });
      box.style.bottom = bottom + 'px';
      // Di layar sempit, kartu berhenti di bawah pop-up LIVE supaya keduanya terlihat.
      var live = document.querySelector('.rgt-livepop'), top = 72;
      if (live && live.offsetWidth) {
        var r = live.getBoundingClientRect(), b = box.getBoundingClientRect();
        if (r.left < b.right && r.right > b.left) top = r.bottom + 12;
      }
      box.style.maxHeight = Math.max(170, Math.round(innerHeight - bottom - top)) + 'px';
      // Tidak muat: gambar dikecilkan dulu, lalu dilepas, supaya tombol tetap terlihat.
      box.classList.remove('rgt-promo--tight', 'rgt-promo--noimg');
      if (scroll.scrollHeight > scroll.clientHeight + 1) box.classList.add('rgt-promo--tight');
      if (scroll.scrollHeight > scroll.clientHeight + 1) box.classList.add('rgt-promo--noimg');
    }
    var queued = false;
    function later() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; if (box.isConnected) place(); }); }
    var watch = new MutationObserver(later);
    function drop() {
      if (!box.isConnected) return;
      watch.disconnect();
      window.removeEventListener('resize', later);
      document.removeEventListener('keydown', onKey);
      root.classList.remove('rgt-promo-open');
      box.remove();
      on.gone();
    }
    function dismiss() { on.close(); drop(); }
    function onKey(e) { if (e.key === 'Escape' && !box.hidden && !e.defaultPrevented) dismiss(); }
    close.addEventListener('click', dismiss);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', later);
    // Sebelum toko di urutan DOM, jadi tombol Tab pertama langsung sampai ke pop-up tanpa merebut fokus.
    app.parentNode.insertBefore(box, app);
    watch.observe(app, { attributes: true, attributeFilter: ['class'], childList: true });
    watch.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
    place();
    return { drop: drop, check: function () { if (covered() !== box.hidden) place(); } };
  }

  /* Ada layar lain di atas toko (LIVE penuh, chat, pilihan varian, voucher, foto besar): pop-up menunggu. */
  function covered() {
    if (document.body.classList.contains('rgt-chat-open')) return true;
    return Array.prototype.some.call(document.querySelectorAll('.rgt-liveful, .rgt-pd-sheetwrap, .rgt-ck-sheet, .rgt-lightbox'), function (n) { return n.getClientRects().length > 0; });
  }

  /* ID pengunjung memuat waktu dibuat; dianggap kembali bila lebih tua dari kunjungan ini. Disimpan selama sesi. */
  function returning(ses) {
    if (typeof ses.returning !== 'boolean') {
      var born = parseInt(visitorId().slice(1, -8), 36);
      ses.returning = born > 1.5e12 && Date.now() - born > 30 * 60e3;
    }
    return ses.returning;
  }

  function count(id, e) {
    var body = JSON.stringify({ id: id, e: e });
    try { if (navigator.sendBeacon && navigator.sendBeacon('/api/push/popup', body)) return; } catch { /* pakai fetch */ }
    fetch('/api/push/popup', { method: 'POST', body: body, keepalive: true }).catch(function () { /* angka saja, toko tidak terganggu */ });
  }

  function start(rules, key) {
    var ses = parse(session, SES, {}), log = parse(local, LOG, {});
    ['shown', 'viewed', 'events'].forEach(function (k) { if (!Array.isArray(ses[k])) ses[k] = []; });
    var phone = window.matchMedia && matchMedia('(max-width: 699px), (pointer: coarse)').matches;
    var eng = window.RGPopupRules.create(rules, { device: phone ? 'phone' : 'desktop', returning: returning(ses), session: ses, log: log });
    var clock = 0, last = Date.now(), open = null;
    function save() { write(session, SES, JSON.stringify(ses)); write(local, LOG, JSON.stringify(log)); }
    function time() {
      var t = Date.now();
      // Jeda panjang berarti perangkat tidur atau tab ditahan browser: tidak dihitung.
      if (!document.hidden) clock += Math.max(0, Math.min(2000, t - last));
      last = t;
      return clock;
    }
    function syncCart(added) {
      var c = parse(local, 'rgt_cart', []);
      var slugs = Array.isArray(c) ? c.map(function (l) { return l && l.slug; }).filter(Boolean) : [];
      var at = +read(local, CART_AT) || 0;
      if (!slugs.length) { if (at) write(local, CART_AT, ''); at = 0; }
      else if (added || !at) { at = Date.now(); write(local, CART_AT, String(at)); }
      eng.cart(slugs, at, +parse(local, 'rgt_checkout', {}).at || 0);
    }
    var hash = null;
    function route() { if (hash !== location.hash) { hash = location.hash; eng.route(hash, time()); } }
    function onTrack(d) {
      route();
      eng.event(d[0], d[1] || {}, time(), d[2] || Date.now());
      if (d[0] === 'AddToCart') syncCart(true);
      save();
    }
    /* Aturan dibaca ulang sebelum tampil dan selama tampil, jadi pop-up yang dimatikan di admin tidak muncul lagi
       di halaman yang sudah lama terbuka. Gagal membaca = tidak tampil dulu, dicoba lagi 10 detik kemudian. */
    var checked = Date.now(), nextTry = 0, checking = false;
    function recheck(then) {
      if (checking || Date.now() < nextTry) return;
      checking = true;
      load().then(function (d) { checked = Date.now(); key = d.key || key; eng.setRules(d.popups); then(); })
        .catch(function () { nextTry = Date.now() + 10e3; })
        .then(function () { checking = false; });
    }
    /* Hanya catatan perilaku di dashboard: lewat rgt langsung, bukan track toko, jadi tidak memicu pop-up lain. */
    function note(name, r) { try { if (window.rgt) window.rgt('track', name, { content_category: r.title, _source: 'popup-' + r.id }); } catch { /* catatan saja */ } }
    function present(r) {
      var mode = pushMode(r, key), clicked = false;
      eng.shown(r, Date.now()); save(); count(r.id, 'shown'); note('PopupShown', r);
      open = { rule: r, card: show(r, key, mode, {
        click: function () { if (clicked) return; clicked = true; eng.clicked(r); save(); count(r.id, 'click'); note('PopupClicked', r); },
        push: function () { note('PushEnabled', r); },
        close: function () { count(r.id, 'close'); note('PopupClosed', r); },
        gone: function () { open = null; eng.closed(time()); }
      }) };
    }
    function tick() {
      var c = time();
      if (document.hidden) return;
      route();
      syncCart(false);
      if (open) {
        if (!eng.valid(open.rule)) open.card.drop(); else open.card.check();
        if (open && Date.now() - checked > 60e3) recheck(function () { if (open && !eng.has(open.rule)) open.card.drop(); });
        return;
      }
      if (covered() || checking || personal) return;
      var r = eng.pick(c, Date.now());
      if (!r) return;
      if (Date.now() - checked < 10e3) present(r);
      else recheck(function () {
        var fresh = !open && !personal && !document.hidden && !covered() && eng.again(r, time(), Date.now());
        if (fresh) present(fresh);
      });
    }
    save();
    route();
    syncCart(false);
    (window.rgtEvents || []).forEach(onTrack);
    window.addEventListener('rgt-track', function (e) { onTrack(e.detail); });
    window.addEventListener('hashchange', route);
    document.addEventListener('visibilitychange', time);
    function active() { eng.active(time()); }
    ['pointerdown', 'pointermove', 'keydown', 'touchstart'].forEach(function (n) { document.addEventListener(n, active, { passive: true }); });
    window.addEventListener('scroll', function () {
      active();
      var room = document.documentElement.scrollHeight - innerHeight;
      if (room > 0) eng.scrolled(Math.min(100, Math.round(window.pageYOffset / room * 100)));
    }, { passive: true });
    document.addEventListener('mouseout', function (e) { if (!e.relatedTarget && e.clientY <= 0) { eng.exit(); tick(); eng.state.exit = false; } });
    setInterval(tick, 500);
  }

  function load() {
    var opt = { credentials: 'omit', cache: 'no-store' };
    // Server yang tidak menjawab tidak boleh menahan pop-up selamanya.
    if (window.AbortSignal && AbortSignal.timeout) opt.signal = AbortSignal.timeout(8000);
    return fetch('/api/push/popup', opt).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !Array.isArray(d.popups)) throw new Error('popup');
      return d;
    });
  }
  function style(done) {
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = '/store/popup.css'; css.onload = done;
    document.head.appendChild(css);
  }

  /* Pop-up pribadi dari Journey, misalnya pengingat bayar. Hanya browser yang membuat order (cookie rg_jrn) yang bertanya. */
  var personal = null;
  function journey() {
    if (!/(?:^|; )rg_jrn=1/.test(document.cookie)) return;
    var styled = false, busy = false, wait = 0;
    function tell(id, e) { return fetch('/api/journey/inbox', { method: 'POST', body: JSON.stringify({ id: id, e: e }), keepalive: true }).catch(function () { /* dicoba lagi pada kunjungan berikutnya */ }); }
    function present(p) {
      var link = String(p.link || '');
      if (link.indexOf(location.origin + '/') === 0) link = link.slice(location.origin.length);
      var done = false;
      personal = show({ title: p.title, body: p.body, button_label: p.button, button_link: link }, '', '', {
        click: function () { done = true; tell(p.id, 'clicked'); },
        push: function () {},
        close: function () { if (!done) tell(p.id, 'closed'); },
        gone: function () { personal = null; }
      });
      tell(p.id, 'shown');
    }
    function blocked() { return document.hidden || covered() || personal || document.querySelector('.rgt-promo'); }
    function ask() {
      if (personal) { personal.check(); return; }
      if (busy || Date.now() < wait || blocked()) return;
      busy = true; wait = Date.now() + 60e3;
      fetch('/api/journey/inbox', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.popup) return;
        function go() { styled = true; if (!blocked()) present(d.popup); else wait = 0; }
        if (styled) go(); else style(go);
      }).catch(function () { /* toko tetap jalan */ }).then(function () { busy = false; });
    }
    setTimeout(function () { ask(); setInterval(ask, 1000); }, 4000);
  }
  journey();

  load().then(function (d) {
    if (!d.popups.length) return;
    var left = 3;
    function ready() { if (!--left) start(d.popups, d.key); }
    style(ready);
    ['event-rule', 'popup-rules'].forEach(function (n) {
      var js = document.createElement('script');
      js.src = '/store/' + n + '.js'; js.onload = ready;
      document.head.appendChild(js);
    });
  }).catch(function () { /* toko tetap jalan tanpa pop-up */ });
})();
