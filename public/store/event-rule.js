/* Penentu aturan event (lib/track/event-rule.ts): setelah X terjadi N kali, tunggu T detik, selama Y belum terjadi.
   Fungsi murni tanpa DOM dan tanpa pop-up, jadi aturan yang sama bisa dipakai campaign lain. */
(function (root) {
  'use strict';
  /** Jam (ms) aturan terpenuhi, atau 0 bila belum. events: [[nama, slug, jam]] urut dari yang terlama.
      Y sesudah X membatalkan dan hitungan mulai dari awal lagi. Y yang terjadi sebelum X tidak berpengaruh. */
  function readyAt(rule, events) {
    var n = 0, at = 0;
    events.forEach(function (e) {
      if (rule.not && e[0] === rule.not) { n = 0; at = 0; }
      else if (e[0] === rule.event && (!rule.product || e[1] === rule.product) && ++n === rule.count) at = e[2];
    });
    return at ? at + rule.wait * 1000 : 0;
  }
  root.RGEventRule = { readyAt: readyAt };
})(typeof window === 'undefined' ? globalThis : window);
