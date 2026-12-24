import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { scsDeps } from "@/lib/checkout/service";
import { scsSyncHttp } from "@/lib/scs/push";

export const maxDuration = 60;

/** Kirim ulang order yang belum masuk SCS. Dipanggil n8n berkala (lib/scs/push.ts). */
export async function POST(req: Request) {
  await connection();
  const d = await httpCtx().deps();
  return scsSyncHttp(req, scsDeps(d), d.secrets.waAccess?.secret ?? "");
}
