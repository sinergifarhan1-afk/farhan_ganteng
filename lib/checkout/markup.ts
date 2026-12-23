/** Markup halaman checkout & terima kasih, setara template PHP plugin (class-rgc-shopee.php, class-rgc-thankyou.php). */

const PIN = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>';
const SHIELD = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M12 2 4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3zm-1.2 14.2-3.5-3.5 1.4-1.4 2.1 2.1 4.9-4.9 1.4 1.4-6.3 6.3z"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M20 12H5m6-7-7 7 7 7"/></svg>';

export const CHECKOUT_HTML = `
<div class="rgcs" data-rgcs>
  <div class="rgcs-head">
    <button type="button" class="rgcs-back" onclick="history.length > 1 ? history.back() : (location.href='/')" aria-label="Kembali">${BACK}</button>
    <span>Checkout</span>
  </div>

  <div class="rgcs-main" data-rgcs-main>
    <div class="rgcs-card rgcs-redeem" data-rgcs-redeem hidden></div>
    <button type="button" class="rgcs-card rgcs-addr" data-rgcs-open="addr">
      <span class="rgcs-pin">${PIN}</span>
      <span class="rgcs-addr-body" data-rgcs-addr>
        <span class="rgcs-addr-empty">+ Tambah alamat pengiriman</span>
      </span>
      <span class="rgcs-chev" aria-hidden="true">›</span>
    </button>

    <div class="rgcs-card rgcs-shop">
      <div class="rgcs-shop-name"><span class="rgcs-badge" data-rgcs-shopbadge>Mall</span> <span data-rgcs-shopname>Reglow Official</span></div>
      <div class="rgcs-products" data-rgcs-products></div>

      <button type="button" class="rgcs-row-link rgcs-vtoko" data-rgcs-open="vcode" data-rgcs-vtoko>
        <span>Voucher Toko</span>
        <span class="rgcs-vchips" data-rgcs-vtokochip><span class="rgcs-muted">Masukkan kode</span></span>
        <span class="rgcs-chev-s" aria-hidden="true">›</span>
      </button>

      <label class="rgcs-row-link rgcs-note">
        <span>Pesan untuk Penjual</span>
        <input type="text" data-rgcs-field="note" maxlength="200" placeholder="Tinggalkan pesan">
        <span class="rgcs-chev-s" aria-hidden="true">›</span>
      </label>

      <div class="rgcs-sec">
        <button type="button" class="rgcs-sec-head" data-rgcs-open="ship">
          <span>Opsi Pengiriman</span><span class="rgcs-link">Lihat Semua ›</span>
        </button>
        <div class="rgcs-shipopts" data-rgcs-shipopts><p class="rgcs-muted rgcs-pad">Isi alamat dulu untuk melihat ongkir.</p></div>
      </div>

      <div class="rgcs-row-link rgcs-ordertotal">
        <span data-rgcs-count>Total 0 Produk</span>
        <strong data-rgcs-ordertotal>Rp0</strong>
      </div>
    </div>

    <button type="button" class="rgcs-card rgcs-vrowbtn" data-rgcs-open="voucher" data-rgcs-vouchercard hidden>
      <span class="rgcs-vrowbtn-l"><span class="rgcs-vico" aria-hidden="true"></span>Voucher</span>
      <span class="rgcs-vchips" data-rgcs-vchips></span>
      <span class="rgcs-chev-s" aria-hidden="true">›</span>
    </button>

    <div class="rgcs-card rgcs-upsell" data-rgcs-upsell hidden>
      <div class="rgcs-upsell-top"><span class="rgcs-upsell-ico" aria-hidden="true"></span><div><b data-rgcs-upsell-title></b><small data-rgcs-upsell-text></small></div></div>
      <div class="rgcs-upsell-bar" aria-hidden="true"><i data-rgcs-upsell-bar></i></div>
      <a class="rgcs-upsell-btn" data-rgcs-upsell-link href="/">Tambah produk ›</a>
    </div>

    <div class="rgcs-card rgcs-paycard">
      <button type="button" class="rgcs-sec-head" data-rgcs-open="pay">
        <span>Metode Pembayaran</span><span class="rgcs-link">Lihat Semua ›</span>
      </button>
      <p class="rgcs-muted" data-rgcs-codnote hidden>COD belum tersedia untuk wilayahmu. Silakan pilih pembayaran transfer.</p>
      <div class="rgcs-payinline" data-rgcs-payinline></div>
    </div>

    <div class="rgcs-card rgcs-detail">
      <div class="rgcs-detail-title">Rincian Pembayaran</div>
      <div class="rgcs-row"><span>Subtotal Pesanan</span><span data-rgcs-subtotal>Rp0</span></div>
      <div class="rgcs-row"><span>Subtotal Pengiriman</span><span data-rgcs-shipping>-</span></div>
      <div class="rgcs-row" data-rgcs-feerow hidden><span>Biaya Layanan</span><span data-rgcs-fee>Rp0</span></div>
      <div class="rgcs-row" data-rgcs-pointsrow hidden><span>Tukar Poin</span><span class="rgcs-accent" data-rgcs-points>-Rp0</span></div>
      <div class="rgcs-row" data-rgcs-otherrow hidden><span>Biaya Lainnya</span><span data-rgcs-other>Rp0</span></div>
      <div class="rgcs-row" data-rgcs-saverow hidden><span>Diskon Produk</span><span class="rgcs-accent" data-rgcs-save>-Rp0</span></div>
      <div class="rgcs-row" data-rgcs-vshiprow hidden><span>Total Diskon Pengiriman</span><span class="rgcs-accent" data-rgcs-vship>-Rp0</span></div>
      <div class="rgcs-row" data-rgcs-vprodrow hidden><span>Voucher Diskon</span><span class="rgcs-accent" data-rgcs-vprod>-Rp0</span></div>
      <div class="rgcs-row" data-rgcs-vcoderow hidden><span data-rgcs-vcodelabel>Voucher Toko</span><span class="rgcs-accent" data-rgcs-vcode>-Rp0</span></div>
      <div class="rgcs-row rgcs-row-total"><span>Total Pembayaran</span><span data-rgcs-grand>Rp0</span></div>
    </div>

    <div class="rgcs-message" data-rgcs-message role="alert" hidden></div>
    <p class="rgcs-secure">${SHIELD} Pembayaran aman diproses oleh Midtrans</p>
    <input type="text" class="rgcs-hp" data-rgcs-field="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  </div>

  <div class="rgcs-done" data-rgcs-done hidden></div>

  <div class="rgcs-bar" data-rgcs-bar>
    <div class="rgcs-bar-total">
      <span class="rgcs-bar-line">Total <strong data-rgcs-total>Rp0</strong></span>
      <span class="rgcs-bar-save" data-rgcs-barsave hidden>Hemat <b data-rgcs-barsaveval>Rp0</b></span>
    </div>
    <button type="button" class="rgcs-submit" data-rgcs-submit>Buat Pesanan</button>
  </div>

  <div class="rgcs-sheet" data-rgcs-sheet="addr" hidden>
    <div class="rgcs-sheet-box" role="dialog" aria-modal="true" aria-label="Alamat Pengiriman">
      <div class="rgcs-sheet-head"><span>Alamat Pengiriman</span><button type="button" class="rgcs-x" data-rgcs-close aria-label="Tutup">&times;</button></div>
      <div class="rgcs-sheet-body">
        <label class="rgcs-field"><span>Nama Lengkap</span>
          <input type="text" data-rgcs-field="name" autocomplete="name" maxlength="100"></label>
        <label class="rgcs-field"><span>Nomor WhatsApp</span>
          <input type="tel" data-rgcs-field="phone" autocomplete="tel" inputmode="numeric" placeholder="08xxxxxxxxxx" maxlength="16"></label>
        <label class="rgcs-field"><span>Email <small>(opsional)</small></span>
          <input type="email" data-rgcs-field="email" autocomplete="email" maxlength="100"></label>
        <div class="rgcs-field rgcs-district"><span>Kecamatan / Kelurahan</span>
          <input type="text" data-rgcs-field="district_search" placeholder="Ketik min. 3 huruf, mis. Tebet" autocomplete="off">
          <ul class="rgcs-suggest" data-rgcs-suggest hidden></ul></div>
        <label class="rgcs-field"><span>Alamat Lengkap</span>
          <textarea data-rgcs-field="address" rows="3" maxlength="500" placeholder="Nama jalan, no. rumah, RT/RW, patokan"></textarea></label>
        <label class="rgcs-remember"><input type="checkbox" data-rgcs-remember checked> Simpan alamat di perangkat ini untuk belanja berikutnya</label>
        <button type="button" class="rgcs-forget" data-rgcs-forget hidden>Hapus alamat tersimpan</button>
        <div class="rgcs-message" data-rgcs-addr-msg role="alert" hidden></div>
      </div>
      <div class="rgcs-sheet-foot"><button type="button" class="rgcs-submit rgcs-block" data-rgcs-save-addr>Simpan Alamat</button></div>
    </div>
  </div>

  <div class="rgcs-sheet" data-rgcs-sheet="ship" hidden>
    <div class="rgcs-sheet-box" role="dialog" aria-modal="true" aria-label="Pilih Opsi Pengiriman">
      <div class="rgcs-sheet-head"><span>Pilih Opsi Pengiriman</span><button type="button" class="rgcs-x" data-rgcs-close aria-label="Tutup">&times;</button></div>
      <div class="rgcs-sheet-body" data-rgcs-rates><p class="rgcs-muted">Isi alamat dulu untuk melihat ongkir.</p></div>
    </div>
  </div>

  <div class="rgcs-sheet rgcs-sheet--full" data-rgcs-sheet="voucher" hidden>
    <div class="rgcs-sheet-box" role="dialog" aria-modal="true" aria-label="Pilih Voucher">
      <div class="rgcs-sheet-head rgcs-page-head">
        <button type="button" class="rgcs-back" data-rgcs-close aria-label="Kembali">${BACK}</button>
        <span>Pilih Voucher</span><span></span>
      </div>
      <div class="rgcs-sheet-body rgcs-vpage" data-rgcs-vlist></div>
      <div class="rgcs-sheet-foot rgcs-vfoot">
        <div class="rgcs-vsum" data-rgcs-vsum></div>
        <button type="button" class="rgcs-submit rgcs-block" data-rgcs-close>OK</button>
      </div>
    </div>
  </div>

  <div class="rgcs-sheet" data-rgcs-sheet="vcode" hidden>
    <div class="rgcs-sheet-box" role="dialog" aria-modal="true" aria-label="Voucher Toko">
      <div class="rgcs-sheet-head"><span>Voucher Toko</span><button type="button" class="rgcs-x" data-rgcs-close aria-label="Tutup">&times;</button></div>
      <div class="rgcs-sheet-body">
        <form class="rgcs-vcode" data-rgcs-vcodeform>
          <label class="rgcs-lbl" for="rgcs-vcode-input">Kode voucher</label>
          <div class="rgcs-vcode-row">
            <input id="rgcs-vcode-input" data-rgcs-vcodeinput autocomplete="off" autocapitalize="characters" maxlength="40" placeholder="Masukkan kode">
            <button type="submit" class="rgcs-submit">Pakai</button>
          </div>
        </form>
        <div class="rgcs-vcode-on" data-rgcs-vcodeon hidden></div>
        <p class="rgcs-message" data-rgcs-vcodemsg hidden></p>
        <p class="rgcs-muted rgcs-vcode-note" data-rgcs-vcodenote></p>
      </div>
    </div>
  </div>

  <div class="rgcs-sheet" data-rgcs-sheet="pay" hidden>
    <div class="rgcs-sheet-box" role="dialog" aria-modal="true" aria-label="Metode Pembayaran">
      <div class="rgcs-sheet-head"><span>Metode Pembayaran</span><button type="button" class="rgcs-x" data-rgcs-close aria-label="Tutup">&times;</button></div>
      <div class="rgcs-sheet-body rgcs-paylist" data-rgcs-paylist></div>
      <div class="rgcs-sheet-foot"><button type="button" class="rgcs-submit rgcs-block" data-rgcs-close>Konfirmasi</button></div>
    </div>
  </div>
</div>`;

export const THANKYOU_HTML = `
<div class="rgcs rgct" data-rgct>
  <div class="rgcs-head"><span>Status Pesanan</span></div>
  <div class="rgcs-main" data-rgct-body>
    <div class="rgcs-card rgct-loading"><span class="rgct-spin" aria-hidden="true"></span> Memuat pesanan…</div>
  </div>
</div>`;
