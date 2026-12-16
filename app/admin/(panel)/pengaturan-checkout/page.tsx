import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { checkoutSecrets, getCheckoutSettings } from "@/lib/checkout/config";
import { CheckoutSettingsForm } from "@/components/admin/checkout-settings-form";

export default async function CheckoutSettingsPage() {
  await connection();
  await requireAdmin(); // data pembeli: cek admin di halaman juga, bukan hanya di layout
  const s = await getCheckoutSettings(db());
  const k = checkoutSecrets();
  // Hanya status terpasang/tidak; nilai rahasia tidak pernah dikirim ke browser.
  const env = {
    MIDTRANS_SERVER_KEY: !!k.midtrans.serverKey,
    MIDTRANS_CLIENT_KEY: !!k.midtrans.clientKey,
    MIDTRANS_PRODUCTION: k.midtrans.production,
    RAJAONGKIR_API_KEY: !!k.rajaongkirKey,
    LINCAH_API_TOKEN: !!k.lincah.token,
    LINCAH_PARTNER_ID: !!k.lincah.partnerId,
    LINCAH_WEBHOOK_SECRET: !!k.lincah.webhookSecret,
  };
  return (
    <div>
      <h1 className="h1">Pengaturan Checkout</h1>
      <CheckoutSettingsForm initial={s} env={env} siteUrl={k.siteUrl} />
    </div>
  );
}
