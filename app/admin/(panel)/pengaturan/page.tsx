import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { secretStatus, storedSecrets } from "@/lib/checkout/secrets";
import { SettingsForm } from "@/components/admin/settings-form";

export default async function SettingsPage() {
  await connection(); // data admin selalu dibaca saat request
  const conn = db();
  const s = await getSettings(conn);
  // Kunci YouTube: hanya sumber + 4 karakter terakhir yang dikirim ke browser.
  const keys = secretStatus(process.env, await storedSecrets(conn));
  return <div><h1 className="h1">Pengaturan Toko</h1><SettingsForm initial={JSON.parse(JSON.stringify(s))} keys={keys} /></div>;
}
