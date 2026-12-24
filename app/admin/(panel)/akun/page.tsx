import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { listAccounts } from "@/lib/admin/accounts";
import { db } from "@/lib/db/server";
import { AccountsPanel } from "@/components/admin/accounts-panel";
import { currentStore } from "@/lib/store/site";

export default async function AkunPage() {
  await connection();
  const { email } = await requireAdmin("accounts");
  const accounts = await listAccounts(db(), process.env.ADMIN_EMAILS);
  return (
    <div className="max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold">Akun Admin</h1>
      <p className="text-sm text-zinc-600">Akun di halaman ini hanya bisa masuk ke admin <strong>{currentStore().label}</strong>. Toko lain punya daftar akun sendiri.</p>
      <AccountsPanel accounts={accounts} me={email} canCreateLogin={Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)} storeLabel={currentStore().label} />
    </div>
  );
}
