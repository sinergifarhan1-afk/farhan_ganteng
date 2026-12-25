import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { checkoutSecrets, getCheckoutSettings } from "@/lib/checkout/config";
import { secretStatus, storedSecrets } from "@/lib/checkout/secrets";
import { pixelsForAdmin } from "@/lib/meta/pixels";
import { tiktokPixelsForAdmin } from "@/lib/track/tiktok-pixels";
import { currentStore } from "@/lib/store/site";
import { CheckoutSettingsForm } from "@/components/admin/checkout-settings-form";
import { activeChannelsInfo } from "@/lib/checkout/active-methods";
import NewPage from "@/components/admin-new/pages/pengaturan-checkout";

export default async function CheckoutSettingsPage() {
  if (currentStore().newAdmin) return <NewPage />;
  await connection();
  await requireAdmin("checkout"); // data pembeli: cek admin di halaman juga, bukan hanya di layout
  const conn = db();
  const s = await getCheckoutSettings(conn);
  // Hanya sumber + 4 karakter terakhir; nilai rahasia tidak pernah dikirim ke browser.
  const keys = secretStatus(process.env, await storedSecrets(conn));
  return (
    <div>
      <h1 className="h1">Pengaturan Checkout</h1>
      <p className="mb-4 text-sm text-zinc-600">Untuk toko <strong>{currentStore().label}</strong>. Voucher, biaya, COD per wilayah, poin, dan kontak hanya berlaku untuk toko ini.</p>
      <CheckoutSettingsForm initial={s} keys={keys} scsKey={!!checkoutSecrets().scsKey} production={checkoutSecrets().midtrans.production} siteUrl={checkoutSecrets().siteUrl} pixels={await pixelsForAdmin(conn, currentStore())} tiktok={await tiktokPixelsForAdmin(conn, currentStore())} active={await activeChannelsInfo(conn)} />
    </div>
  );
}
