/*
 * Scan wajah (tema "space"). Dimuat hanya saat halaman #/scan dibuka.
 *
 * Semua proses berjalan di perangkat pembeli: foto tidak dikirim ke server dan tidak disimpan.
 * Yang disimpan di perangkat hanya angka hasil (localStorage "mbs_scan").
 *
 * Yang diukur hanya yang memang terlihat di foto: kilap, kemerahan, noda gelap, dan tekstur, masing-masing
 * dibandingkan dengan warna kulit orang itu sendiri. Usia kulit dan hidrasi tidak ditampilkan karena kamera
 * biasa tidak bisa mengukurnya. Deteksi wajah: face-api (lisensi MIT, lihat LICENSE-face-api.txt).
 */
(function (root) {
  'use strict';

  /* ---------- analisis (fungsi murni, diuji di tests/store/scan.test.ts) ---------- */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
  function median(list) { if (!list.length) return 0; var s = list.slice().sort(function (a, b) { return a - b; }); return s[s.length >> 1]; }

  var LIN = new Float32Array(256);
  for (var li = 0; li < 256; li++) { var lv = li / 255; LIN[li] = lv <= 0.04045 ? lv / 12.92 : Math.pow((lv + 0.055) / 1.055, 2.4); }
  function labf(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
  function rgbToLab(r, g, b) {
    var R = LIN[r], G = LIN[g], B = LIN[b];
    var x = labf((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = labf(0.2126 * R + 0.7152 * G + 0.0722 * B), z = labf((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }

  // Area wajah dari 68 titik; mata, alis, bibir, dan tepi wajah sengaja dilewati.
  function regions(p) {
    var fw = Math.hypot(p[16].x - p[0].x, p[16].y - p[0].y);
    var brow = lerp(p[19], p[24], 0.5), chin = p[8], ul = Math.hypot(brow.x - chin.x, brow.y - chin.y) || 1;
    var up = { x: (brow.x - chin.x) / ul, y: (brow.y - chin.y) / ul };
    var lift = function (q, k) { return { x: q.x + up.x * fw * k, y: q.y + up.y * fw * k }; };
    var cheek = function (jawTop, jawMid, eyeIn, nose, noseSide, mouth) {
      return [lerp(jawTop, nose, 0.2), lift(eyeIn, -0.09), lerp(noseSide, jawMid, 0.12), lerp(mouth, jawMid, 0.14), lerp(jawMid, mouth, 0.26)];
    };
    return {
      fw: fw,
      list: [
        { key: 'dahi', poly: [lift(p[18], 0.07), lift(p[21], 0.05), lift(p[22], 0.05), lift(p[25], 0.07), lift(p[24], 0.24), lift(p[19], 0.24)] },
        { key: 'pipiA', poly: cheek(p[1], p[4], p[40], p[29], p[31], p[48]) },
        { key: 'pipiB', poly: cheek(p[15], p[12], p[47], p[29], p[35], p[54]) },
        { key: 'hidung', poly: [p[27], lerp(p[29], p[31], 0.7), p[31], p[33], p[35], lerp(p[29], p[35], 0.7)] },
        { key: 'dagu', poly: [lift(lerp(p[59], p[7], 0.3), -0.02), lift(lerp(p[55], p[9], 0.3), -0.02), lerp(p[9], p[57], 0.28), lerp(p[7], p[57], 0.28)] }
      ]
    };
  }
  function inPoly(poly, x, y) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      if ((poly[i].y > y) !== (poly[j].y > y) && x < (poly[j].x - poly[i].x) * (y - poly[i].y) / (poly[j].y - poly[i].y) + poly[i].x) c = !c;
    }
    return c;
  }

  // Rata-rata kotak yang hanya menghitung piksel kulit, lewat tabel jumlah kumulatif.
  function maskedBlur(src, mask, w, h, r) {
    var W = w + 1, S = new Float64Array(W * (h + 1)), N = new Float64Array(W * (h + 1)), out = new Float32Array(w * h);
    for (var y = 0; y < h; y++) {
      var rs = 0, rn = 0;
      for (var x = 0; x < w; x++) {
        var k = y * w + x;
        if (mask[k]) { rs += src[k]; rn++; }
        S[(y + 1) * W + x + 1] = S[y * W + x + 1] + rs; N[(y + 1) * W + x + 1] = N[y * W + x + 1] + rn;
      }
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      var x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      var n = N[y1 * W + x1] - N[y0 * W + x1] - N[y1 * W + x0] + N[y0 * W + x0];
      out[y * w + x] = n ? (S[y1 * W + x1] - S[y0 * W + x1] - S[y1 * W + x0] + S[y0 * W + x0]) / n : src[y * w + x];
    }
    return out;
  }

  /**
   * data = piksel RGBA, pts = 68 titik wajah dalam koordinat gambar.
   * Hasil 0-100 per ukuran (makin besar = makin terlihat), titik terkuat tiap ukuran, dan terang wajah.
   */
  function analyze(data, w, h, pts) {
    var reg = regions(pts), fw = reg.fw, n = w * h;
    var mask = new Uint8Array(n), L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
    var Ls = [], As = [], Bs = [];
    reg.list.forEach(function (r, ri) {
      var xs = r.poly.map(function (q) { return q.x; }), ys = r.poly.map(function (q) { return q.y; });
      var x0 = Math.max(0, Math.floor(Math.min.apply(null, xs))), x1 = Math.min(w - 1, Math.ceil(Math.max.apply(null, xs)));
      var y0 = Math.max(0, Math.floor(Math.min.apply(null, ys))), y1 = Math.min(h - 1, Math.ceil(Math.max.apply(null, ys)));
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        if (!inPoly(r.poly, x + 0.5, y + 0.5)) continue;
        var k = y * w + x, c = rgbToLab(data[k * 4], data[k * 4 + 1], data[k * 4 + 2]);
        mask[k] = ri + 1; L[k] = c[0]; A[k] = c[1]; B[k] = c[2];
        if ((x + y) % 3 === 0) { Ls.push(c[0]); As.push(c[1]); Bs.push(c[2]); }
      }
    });
    if (Ls.length < 200) return null;
    var mL = median(Ls), mA = median(As), mB = median(Bs), mC = Math.hypot(mA, mB);
    // Buang poni, tepi hijab, dan bayangan pekat: jauh lebih gelap atau warnanya bukan warna kulit orang ini.
    var valid = 0;
    for (var k = 0; k < n; k++) {
      if (!mask[k]) continue;
      if (L[k] < mL - 30 || (Math.hypot(A[k] - mA, B[k] - mB) > 26 && L[k] < mL + 10)) mask[k] = 0; else valid++;
    }
    if (valid < 400) return null;
    // Pantulan cahaya: jauh lebih terang dan warnanya pudar. Batasnya lebih kecil di kulit terang karena sudah dekat putih.
    var glare = Math.min(13, (100 - mL) * 0.5), flat = new Float32Array(n);
    var shiny = function (k) { return L[k] > mL + glare && Math.hypot(A[k], B[k]) < mC * 0.85; };
    // Pantulan tidak ikut rata-rata sekitar, supaya kulit di tepinya tidak terbaca sebagai noda.
    for (k = 0; k < n; k++) if (mask[k]) flat[k] = shiny(k) ? mL : L[k];
    var smooth = maskedBlur(L, mask, w, h, Math.max(1, Math.round(fw * 0.004)));
    var fine = maskedBlur(L, mask, w, h, Math.max(2, Math.round(fw * 0.014)));
    var wide = maskedBlur(flat, mask, w, h, Math.max(5, Math.round(fw * 0.05)));
    var redLow = As.sort(function (a, b) { return a - b; })[Math.floor(As.length * 0.25)];
    var acc = reg.list.map(function () { return { n: 0, kilap: 0, merah: 0, noda: 0, tekstur: 0, sx: {}, sy: {} }; });
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      k = y * w + x; var m = mask[k];
      if (!m) continue;
      var a = acc[m - 1]; a.n++;
      a.tekstur += Math.abs(smooth[k] - fine[k]);
      var hit = shiny(k) ? 'kilap' : A[k] > redLow + 6.5 ? 'merah' : '';
      if (hit) { a[hit]++; a.sx[hit] = (a.sx[hit] || 0) + x; a.sy[hit] = (a.sy[hit] || 0) + y; }
      if (wide[k] - smooth[k] > 4.2) { a.noda++; a.sx.noda = (a.sx.noda || 0) + x; a.sy.noda = (a.sy.noda || 0) + y; }
    }
    var frac = function (key, idx) { var s = 0, t = 0; idx.forEach(function (i) { s += acc[i][key]; t += acc[i].n; }); return t ? s / t : 0; };
    var all = [0, 1, 2, 3, 4];
    var score = {
      kilap: Math.round(100 * clamp01(frac('kilap', [0, 3, 1, 2]) / 0.22)),
      merah: Math.round(100 * clamp01(frac('merah', [1, 2, 3]) / 0.6)),
      noda: Math.round(100 * clamp01(frac('noda', all) / 0.09)),
      tekstur: Math.round(100 * clamp01((frac('tekstur', all) - 0.35) / 1.5))
    };
    var spot = {};
    ['kilap', 'merah', 'noda'].forEach(function (key) {
      var best = -1, bi = -1;
      acc.forEach(function (r, i) { var f = r.n > 80 ? r[key] / r.n : 0; if (f > best && r[key] > 6) { best = f; bi = i; } });
      if (bi >= 0) spot[key] = { area: reg.list[bi].key, x: acc[bi].sx[key] / acc[bi][key], y: acc[bi].sy[key] / acc[bi][key] };
    });
    return { score: score, spot: spot, light: mL };
  }
  function overall(s) { return Math.round(100 - 0.75 * (0.3 * s.noda + 0.25 * s.merah + 0.2 * s.kilap + 0.25 * s.tekstur)); }
  function level(v) { return v < 34 ? 'Rendah' : v < 67 ? 'Sedang' : 'Tinggi'; }

  /**
   * Pilih rutinitas singkat: pembersih, perawatan, pelembap, sunscreen.
   * p.scan = { step, for: { kilap|merah|noda|tekstur|kering: bobot }, strong } dari lib/store/scan-products.ts.
   * Produk "strong" (retinol, eksfoliasi) hanya muncul bila pembeli menjawab tidak hamil/menyusui dan tidak sensitif.
   */
  function recommend(products, score, ans) {
    ans = ans || {};
    var need = { kilap: score.kilap, merah: score.merah, noda: score.noda, tekstur: score.tekstur, kering: 15 };
    if (ans.kulit === 'kering') { need.kering = 90; need.kilap *= 0.4; }
    if (ans.kulit === 'berminyak') { need.kilap = Math.max(need.kilap, 75); need.kering = 0; }
    if (ans.kulit === 'kombinasi') { need.kilap = Math.max(need.kilap, 50); need.kering = 40; }
    if (ans.sensitif === 'ya') need.merah = Math.max(need.merah, 60);
    var okStrong = ans.hamil === 'tidak' && ans.sensitif === 'tidak';
    return ['pembersih', 'perawatan', 'pelembap', 'sunscreen'].map(function (step) {
      var best = null, bs = -1;
      products.forEach(function (p) {
        if (!p.scan || p.scan.step !== step || p.stock === 0 || (p.scan.strong && !okStrong)) return;
        var s = 1;
        for (var key in p.scan['for']) s += (need[key] || 0) * p.scan['for'][key];
        if (s > bs) { bs = s; best = p; }
      });
      return best && { step: step, p: best };
    }).filter(Boolean);
  }

  var core = { analyze: analyze, recommend: recommend, overall: overall, level: level, regions: regions };
  if (typeof module !== 'undefined' && module.exports) { module.exports = core; return; }

  /* ---------- tampilan ---------- */
  var W = 480, H = 640, KEY = 'mbs_scan';
  var NAMES = { kilap: 'Kilap', merah: 'Kemerahan', noda: 'Noda gelap', tekstur: 'Tekstur' };
  var AREA = { dahi: 'dahi', hidung: 'hidung', dagu: 'dagu', pipiA: 'pipi kiri', pipiB: 'pipi kanan' };
  var STEP = { pembersih: 'Pembersih', perawatan: 'Perawatan', pelembap: 'Pelembap', sunscreen: 'Sunscreen' };
  var ASK = [
    ['kulit', 'Kulitmu biasanya terasa', [['kering', 'Kering'], ['berminyak', 'Berminyak'], ['kombinasi', 'Kombinasi'], ['normal', 'Normal']]],
    ['sensitif', 'Mudah perih atau iritasi?', [['ya', 'Ya'], ['tidak', 'Tidak']]],
    ['hamil', 'Sedang hamil atau menyusui?', [['ya', 'Ya'], ['tidak', 'Tidak']]]
  ];
  var MESH = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], [17, 18, 19, 20, 21], [22, 23, 24, 25, 26], [27, 28, 29, 30, 33],
    [1, 41, 31, 48, 4], [2, 40, 30], [3, 31, 33], [5, 48, 51], [15, 46, 35, 54, 12], [14, 47, 30], [13, 35, 33], [11, 54, 51], [7, 58, 57, 56, 9]];
  var ui = null, loading = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* mode privat */ } }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  function loadModel() {
    loading = loading || new Promise(function (ok, no) {
      if (root.faceapi) return ok();
      var s = document.createElement('script'); s.src = '/store/scan/face-api.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    }).then(function () {
      var f = root.faceapi;
      return Promise.all([f.nets.tinyFaceDetector.loadFromUri('/store/scan/model'), f.nets.faceLandmark68Net.loadFromUri('/store/scan/model')]);
    }).catch(function (e) { loading = null; throw e; });
    return loading;
  }
  function detect(canvas, size) {
    var f = root.faceapi;
    return f.detectSingleFace(canvas, new f.TinyFaceDetectorOptions({ inputSize: size || 224, scoreThreshold: 0.45 })).withFaceLandmarks().then(function (r) {
      return r && { box: r.detection.box, pts: r.landmarks.positions.map(function (p) { return { x: p.x, y: p.y }; }) };
    });
  }

  // Cincin garis di sekeliling bingkai; garis yang sudah lewat menebal mengikuti kemajuan.
  function ring() {
    var out = '', n = 132, rx = 47, ry = 48.2, q = 2 / 2.7, pts = [], len = [0], i, j = 0;
    for (i = 0; i <= 1440; i++) {
      var t = i / 1440 * 2 * Math.PI - Math.PI / 2, c = Math.cos(t), s = Math.sin(t);
      pts.push([Math.sign(c) * Math.pow(Math.abs(c), q), Math.sign(s) * Math.pow(Math.abs(s), q)]);
      // Jarak antar garis dihitung pada bentuk 3:4 yang sebenarnya supaya rata di seluruh keliling.
      if (i) len.push(len[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * 3, (pts[i][1] - pts[i - 1][1]) * 4));
    }
    for (i = 0; i < n; i++) {
      while (len[j] < len[1440] * i / n) j++;
      var x = pts[j][0], y = pts[j][1];
      out += '<line x1="' + (50 + x * rx).toFixed(2) + '" y1="' + (50 + y * ry).toFixed(2) + '" x2="' + (50 + x * (rx + 2.6)).toFixed(2) + '" y2="' + (50 + y * (ry + 1.8)).toFixed(2) + '"/>';
    }
    return '<svg class="sc-ring" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' + out + '</svg>';
  }
  var FACE = '<svg class="sc-art" viewBox="0 0 300 400" aria-hidden="true"><g fill="none" stroke="#E0F4DE" stroke-width="2" stroke-linecap="round">' +
    '<path d="M82 170c0-70 30-104 68-104s68 34 68 104c0 62-30 122-68 122s-68-60-68-122z" fill="rgba(224,244,222,.12)"/>' +
    '<path d="M104 164c10-8 24-8 32 0M164 164c8-8 22-8 32 0M110 180c7-6 16-6 22 0M168 180c7-6 16-6 22 0M150 184v34c-6 4-6 8 0 10M132 250c12 8 24 8 36 0"/>' +
    '<path d="M122 288c0 34-8 48-56 62M178 288c0 34 8 48 56 62"/><g stroke-width="1.2" opacity=".7"><path d="M96 126c30-24 78-24 108 0M92 200c14 10 28 12 40 8M94 220c14 10 28 10 38 4M102 192c-2 18 4 34 14 46M118 194c-2 16 2 28 8 38M208 200c-14 10-28 12-40 8M206 220c-14 10-28 10-38 4M198 192c2 18-4 34-14 46M182 194c2 16-2 28-8 38"/></g></g></svg>';

  function head(title) {
    return '<header class="sc-head"><button type="button" class="sp-pillbtn" data-sc="back" aria-label="Kembali">' + ui.api.icon.back + '</button><h1>' + title + '</h1>' +
      '<button type="button" class="sp-pillbtn" data-sc="restart" aria-label="Scan ulang">' + ui.api.icon.scan + '</button></header>';
  }
  function stage(inner) { return '<div class="sc-stage"><div class="sc-oval">' + inner + '</div>' + ring() + '<div class="sc-tag" hidden></div></div>'; }
  function q(sel) { return ui.el.querySelector(sel); }
  function say(t) { var s = q('.sc-say'); if (s && s.textContent !== t) s.textContent = t; }
  function progress(p) {
    var ls = ui.el.querySelectorAll('.sc-ring line');
    for (var i = 0; i < ls.length; i++) ls[i].classList.toggle('on', i / ls.length < p);
  }

  function intro(msg) {
    stopCamera();
    ui.phase = 'intro';
    var last = read()[0];
    ui.el.innerHTML = head('Scan Wajah') + stage(FACE) +
      '<div class="sc-body"><p class="sc-say" role="status">' + esc(msg || 'Cari tahu yang terlihat di kulitmu, lalu lihat produk yang cocok.') + '</p>' +
      '<ul class="sc-tips"><li>Cahaya merata</li><li>Tanpa makeup</li><li>Lepas kacamata</li></ul>' +
      '<button type="button" class="sc-main" data-sc="start">Mulai scan</button>' +
      '<label class="sc-alt">Pakai foto<input type="file" accept="image/*" data-sc-file></label>' +
      (last ? '<button type="button" class="sc-link" data-sc="last">Lihat hasil terakhir</button>' : '') +
      '<p class="sc-priv">Foto diproses di HP kamu. Tidak dikirim ke kami dan tidak disimpan.</p></div>';
  }

  function stopCamera() {
    if (!ui) return;
    ui.run++;
    if (ui.stream) ui.stream.getTracks().forEach(function (t) { t.stop(); });
    ui.stream = null;
  }

  function start() {
    var run = ++ui.run;
    ui.phase = 'camera';
    ui.el.innerHTML = head('Scan Wajah') + stage('<video playsinline muted autoplay></video><canvas class="sc-mesh" width="' + W + '" height="' + H + '"></canvas>') +
      '<div class="sc-body"><p class="sc-say" role="status">Menyiapkan kamera…</p><label class="sc-alt">Pakai foto saja<input type="file" accept="image/*" data-sc-file></label></div>';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return intro('Browser ini tidak bisa membuka kamera. Pakai foto, atau buka lewat Chrome atau Safari.');
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } } }).then(function (st) {
      if (!ui || run !== ui.run) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      ui.stream = st;
      var v = q('video'); v.srcObject = st;
      return v.play().then(function () { say('Memuat pemindai…'); return loadModel(); }).then(function () { return ui && run === ui.run ? cameraLoop(v, run) : null; });
    }).catch(function (e) {
      if (!ui || run !== ui.run) return;
      intro(e && e.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan browser, atau pakai foto.' : 'Kamera tidak bisa dibuka. Coba pakai foto.');
    });
  }

  // Potong tengah sumber ke 3:4. Kamera depan dibalik seperti cermin, jadi kiri gambar = sisi kiri pembeli.
  function grab(src, sw, sh, mirror) {
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d', { willReadFrequently: true }), k = Math.max(W / sw, H / sh);
    if (mirror) { g.translate(W, 0); g.scale(-1, 1); }
    g.drawImage(src, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
    return c;
  }
  function measure(c, face) { return analyze(c.getContext('2d').getImageData(0, 0, W, H).data, W, H, face.pts); }

  function problem(face, m) {
    if (!face) return 'Posisikan wajah di dalam bingkai';
    var p = face.pts, fw = Math.hypot(p[16].x - p[0].x, p[16].y - p[0].y), cx = (p[0].x + p[16].x) / 2, cy = p[29].y;
    if (fw < W * 0.36) return 'Dekatkan wajah sedikit';
    if (fw > W * 0.8) return 'Jauhkan wajah sedikit';
    if (Math.abs(cx - W / 2) > W * 0.15 || Math.abs(cy - H * 0.5) > H * 0.17) return 'Posisikan wajah di tengah';
    var turn = Math.abs((p[30].x - p[0].x) / ((p[16].x - p[0].x) || 1) - 0.5);
    if (turn > 0.14) return 'Lihat lurus ke kamera';
    if (!m) return 'Pastikan wajah tidak tertutup';
    if (m.light < 34) return 'Terlalu gelap, cari cahaya lebih terang';
    if (m.light > 90) return 'Terlalu terang, jauhi cahaya langsung';
    return '';
  }

  function cameraLoop(v, run) {
    var got = [], need = 9, mesh = q('.sc-mesh').getContext('2d'), miss = 0;
    function alive() { return ui && run === ui.run; }
    function tick() {
      if (!alive()) return;
      if (!v.videoWidth) return wait(100).then(tick);
      var c = grab(v, v.videoWidth, v.videoHeight, true);
      return detect(c).then(function (face) {
        if (!alive()) return;
        var m = face ? measure(c, face) : null, bad = problem(face, m);
        mesh.clearRect(0, 0, W, H);
        if (face) drawMesh(mesh, face.pts, 0.75);
        if (bad) { miss++; if (miss > 2) { got = []; progress(0); } say(bad); }
        else { miss = 0; got.push({ c: c, face: face, m: m }); progress(got.length / need); say('Tahan sebentar, jangan bergerak…'); }
        if (got.length >= need) return finish(got, true);
        return wait(90).then(tick);
      });
    }
    return tick();
  }

  function fromFile(file) {
    if (!file) return;
    stopCamera();
    var run = ui.run, url = URL.createObjectURL(file), im = new Image();
    ui.phase = 'photo';
    ui.el.innerHTML = head('Scan Wajah') + stage('<img class="sc-photo" alt="">') + '<div class="sc-body"><p class="sc-say" role="status">Membaca foto…</p></div>';
    q('.sc-photo').src = url;
    im.onload = function () {
      loadModel().then(function () {
        var s = Math.min(1, 1100 / Math.max(im.width, im.height)), full = document.createElement('canvas');
        full.width = Math.round(im.width * s); full.height = Math.round(im.height * s);
        full.getContext('2d').drawImage(im, 0, 0, full.width, full.height);
        return detect(full, 416).then(function (f) {
          if (!ui || run !== ui.run) return;
          if (!f) return intro('Wajah tidak ditemukan di foto. Pakai foto wajah dari depan yang terang.');
          // Potong ulang supaya wajah mengisi bingkai dengan ukuran yang sama seperti kamera.
          var p = f.pts, fw = Math.hypot(p[16].x - p[0].x, p[16].y - p[0].y), k = W * 0.56 / fw, cx = (p[0].x + p[16].x) / 2, cy = p[29].y;
          var c = document.createElement('canvas'); c.width = W; c.height = H;
          c.getContext('2d', { willReadFrequently: true }).drawImage(im, W / 2 - cx * k, H * 0.5 - cy * k, full.width * k, full.height * k);
          var face = { pts: p.map(function (o) { return { x: (o.x - cx) * k + W / 2, y: (o.y - cy) * k + H * 0.5 }; }) };
          var m = measure(c, face), bad = problem(face, m);
          if (bad) return intro(bad + '. Coba foto lain.');
          return finish([{ c: c, face: face, m: m }], false);
        });
      }).catch(function () { if (ui && run === ui.run) intro('Pemindai gagal dimuat. Periksa koneksi lalu coba lagi.'); })
        .then(function () { URL.revokeObjectURL(url); });
    };
    im.onerror = function () { URL.revokeObjectURL(url); if (ui && run === ui.run) intro('Foto ini tidak bisa dibuka. Coba format JPG atau PNG.'); };
    im.src = url;
  }

  function drawMesh(g, p, alpha) {
    g.save(); g.strokeStyle = 'rgba(255,255,255,' + alpha + ')'; g.lineWidth = 2; g.lineJoin = 'round';
    MESH.forEach(function (line) {
      g.beginPath(); line.forEach(function (i, k) { if (k) g.lineTo(p[i].x, p[i].y); else g.moveTo(p[i].x, p[i].y); }); g.stroke();
    });
    var fh = regions(p).list[0].poly; g.beginPath(); g.moveTo(fh[0].x, fh[0].y);
    g.quadraticCurveTo((fh[1].x + fh[2].x) / 2, (fh[4].y + fh[5].y) / 2, fh[3].x, fh[3].y); g.stroke();
    g.restore();
  }

  function finish(frames, mirrored) {
    var mid = frames[frames.length >> 1], score = {};
    Object.keys(NAMES).forEach(function (k) { score[k] = median(frames.map(function (f) { return f.m.score[k]; })); });
    var top = ['noda', 'merah', 'kilap'].filter(function (k) { return mid.m.spot[k] && score[k] >= 34; }).sort(function (a, b) { return score[b] - score[a]; })[0];
    stopCamera();
    var area = top && mid.m.spot[top].area;
    // Foto unggahan tidak dibalik, jadi sisi kiri gambar adalah pipi kanan orangnya.
    if (area && !mirrored) area = { pipiA: 'pipiB', pipiB: 'pipiA' }[area] || area;
    var rec = { at: Date.now(), score: score, total: overall(score) };
    write([rec].concat(read()).slice(0, 6));
    result(rec, mid, top && { x: mid.m.spot[top].x, y: mid.m.spot[top].y, text: NAMES[top] + ' di ' + AREA[area] });
  }

  function result(rec, frame, mark) {
    ui.phase = 'result'; ui.rec = rec;
    ui.el.innerHTML = head('Hasil Scan') + stage(frame ? '<canvas class="sc-photo" width="' + W + '" height="' + H + '"></canvas>' : FACE) +
      '<div class="sc-pills" role="list"><span role="listitem" class="sc-p0">Skor tampilan: ' + rec.total + '</span>' + Object.keys(NAMES).map(function (k, i) {
        return '<span role="listitem" class="sc-p' + (i + 1) + '">' + NAMES[k] + ': ' + level(rec.score[k]) + '</span>';
      }).join('') + '</div>' +
      '<div class="sc-sheet"><div class="sc-asks">' + ASK.map(function (a) {
        return '<fieldset><legend>' + a[1] + '</legend>' + a[2].map(function (o) {
          return '<button type="button" data-ask="' + a[0] + '" data-val="' + o[0] + '" aria-pressed="' + (ui.ans[a[0]] === o[0]) + '">' + o[1] + '</button>';
        }).join('') + '</fieldset>';
      }).join('') + '</div><div class="sc-recs"></div>' +
      '<p class="sc-note">Hasil ini perkiraan dari satu foto dan bisa berubah karena cahaya, kamera, atau makeup. Ini bukan diagnosis. Kalau ada jerawat meradang, iritasi, atau bercak yang berubah, periksakan ke dokter kulit.</p>' +
      '<div class="sc-foot"><button type="button" class="sc-alt" data-sc="restart">Scan ulang</button><button type="button" class="sc-link" data-sc="clear">Hapus riwayat scan</button></div></div>';
    if (frame) {
      var g = q('canvas.sc-photo').getContext('2d');
      g.drawImage(frame.c, 0, 0); drawMesh(g, frame.face.pts, 0.8);
      if (mark) {
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(mark.x, mark.y, 17, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(mark.x, mark.y, 7, 0, 7); g.fill();
        var tag = q('.sc-tag'); tag.textContent = mark.text; tag.hidden = false;
        tag.style.top = Math.max(5, mark.y / H * 100 - 15) + '%';
        tag.classList.toggle('is-right', mark.x > W / 2);
      }
    }
    progress(1);
    recs();
    window.scrollTo(0, 0);
  }

  function recs() {
    var list = recommend(ui.api.products, ui.rec.score, ui.ans), api = ui.api;
    ui.list = list;
    var box = q('.sc-recs');
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="sc-rechead"><h2>Cocok untuk kulitmu</h2><button type="button" data-sc="addall">Tambah semua</button></div>' +
      '<div class="sc-row">' + list.map(function (r, i) {
        return '<div class="sc-item"><a href="#/p/' + encodeURIComponent(r.p.slug) + '"><span class="sc-pic">' + api.pic(r.p) + '</span><small>' + STEP[r.step] + '</small><b>' + esc(api.name(r.p)) + '</b><em>' + api.price(r.p) + '</em></a>' +
          '<button type="button" data-sc-add="' + i + '" aria-label="Tambah ' + esc(api.name(r.p)) + ' ke keranjang">+</button></div>';
      }).join('') + '</div>' +
      (ui.ans.hamil === 'ya' ? '<p class="sc-warn">Produk retinol dan eksfoliasi sudah kami keluarkan dari daftar. Tunjukkan daftar bahan produk pilihanmu ke dokter atau bidan sebelum memakainya.</p>'
        : ui.ans.hamil && ui.ans.sensitif ? '' : '<p class="sc-warn">Jawab pertanyaan di atas supaya pilihannya lebih tepat. Produk retinol dan eksfoliasi baru muncul setelah itu.</p>') +
      '<p class="sc-warn">Coba dulu di area kecil belakang telinga atau rahang selama 24 jam sebelum memakai produk baru.</p>';
  }

  function onClick(e) {
    var t = e.target.closest('button, a'); if (!t || !ui) return;
    var d = t.getAttribute('data-sc');
    if (t.hasAttribute('data-ask')) {
      var k = t.getAttribute('data-ask'); ui.ans[k] = t.getAttribute('data-val');
      Array.prototype.forEach.call(ui.el.querySelectorAll('[data-ask="' + k + '"]'), function (b) { b.setAttribute('aria-pressed', String(b === t)); });
      recs();
    } else if (t.hasAttribute('data-sc-add')) { ui.api.add([ui.list[+t.getAttribute('data-sc-add')].p]); }
    else if (d === 'addall') ui.api.add(ui.list.map(function (r) { return r.p; }));
    else if (d === 'start') start();
    else if (d === 'restart') { if (ui.phase === 'intro') start(); else intro(); }
    else if (d === 'last') result(read()[0]);
    else if (d === 'clear') { try { localStorage.removeItem(KEY); } catch (x) { /* abaikan */ } intro('Riwayat scan di HP ini sudah dihapus.'); }
    else if (d === 'back') { if (ui.phase === 'intro') ui.api.back(); else intro(); }
    else return;
    e.stopPropagation(); e.preventDefault();
  }
  function onHide() { if (document.hidden && ui && ui.stream) intro('Scan dihentikan karena halaman ditinggalkan.'); }

  function mount(el, api) {
    unmount();
    ui = { el: el, api: api, run: 0, ans: {}, phase: 'intro' };
    el.addEventListener('click', onClick);
    el.addEventListener('change', function (e) { if (e.target.hasAttribute('data-sc-file')) fromFile(e.target.files[0]); });
    document.addEventListener('visibilitychange', onHide);
    intro();
  }
  function unmount() {
    if (!ui) return;
    stopCamera(); document.removeEventListener('visibilitychange', onHide); ui = null;
  }

  root.MBScan = { mount: mount, unmount: unmount, last: function () { return read()[0] || null; } };
})(typeof window !== 'undefined' ? window : globalThis);
