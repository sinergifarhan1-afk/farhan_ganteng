import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/admin/settings-form";

export default async function SettingsPage() {
  await connection(); // data admin selalu dibaca saat request
  const s = await getSettings(db());
  return <div><h1 className="h1">Pengaturan Toko</h1><SettingsForm initial={JSON.parse(JSON.stringify(s))} /></div>;
}
