import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { secretStatus, storedSecrets } from "@/lib/checkout/secrets";
import { SettingsForm } from "@/components/admin/settings-form";
import { BRANDS, currentStore } from "@/lib/store/site";

export default async function SettingsPage() {
  await connection(); // data admin selalu dibaca saat request
  const conn = db();
  const site = currentStore();
  const s = await getSettings(conn, site);
  // Kunci YouTube: hanya sumber + 4 karakter terakhir yang dikirim ke browser.
  const keys = secretStatus(process.env, await storedSecrets(conn));
  return <div><h1 className="h1">Pengaturan Toko</h1><p className="mb-4 text-sm text-zinc-600">Untuk toko <strong>{site.label}</strong>. Identitas, banner, dan live diatur per toko; voucher, berat default, dan moderasi komentar berlaku untuk semua toko.</p><SettingsForm initial={JSON.parse(JSON.stringify(s))} keys={keys} brands={site.brands.map((id) => ({ id, name: BRANDS[id] }))} carousel={site.theme !== "marketplace"} /></div>;
}
