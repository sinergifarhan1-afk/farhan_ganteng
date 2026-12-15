import "server-only";
import { supabaseSession } from "@/lib/supabase/server";
import { requireAdminWith } from "./auth";

/** Pastikan pemanggil adalah admin (sesi Supabase valid + email di ADMIN_EMAILS). */
export async function requireAdmin() {
  return requireAdminWith(async () => {
    const { data } = await (await supabaseSession()).auth.getUser();
    return data.user ? { email: data.user.email } : null;
  }, process.env.ADMIN_EMAILS);
}
