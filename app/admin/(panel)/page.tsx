import { connection } from "next/server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/session";
import { homeFor } from "@/lib/admin/roles";

export default async function AdminHome() {
  await connection();
  let home = "/admin/login";
  try {
    home = homeFor((await requireAdmin()).role);
  } catch {}
  redirect(home);
}
