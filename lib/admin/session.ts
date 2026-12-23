import "server-only";
import { supabaseSession } from "@/lib/supabase/server";
import { db } from "@/lib/db/server";
import { requireAdminWith } from "./auth";
import { roleOf } from "./accounts";
import type { Perm } from "./roles";
import { currentStore } from "@/lib/store/site";

/**
 * Pastikan pemanggil adalah admin: sesi Supabase valid dan email punya role (ADMIN_EMAILS = superadmin,
 * selain itu tabel admin_users). Dengan `perm`, role juga harus punya hak akses itu.
 */
export async function requireAdmin(perm?: Perm) {
  return requireAdminWith(
    async () => {
      const { data } = await (await supabaseSession()).auth.getUser();
      return data.user ? { email: data.user.email } : null;
    },
    (email) => roleOf(db(), email, process.env.ADMIN_EMAILS, currentStore().id),
    perm,
  );
}
