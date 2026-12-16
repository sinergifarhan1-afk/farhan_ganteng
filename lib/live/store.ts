import { randomBytes } from "node:crypto";
import type { Db } from "@/lib/db/sql";

/** Garam HMAC untuk hash pengunjung (blokir/jeda). Dibuat sekali, disimpan di tabel secrets (tidak bisa dilihat admin). */
export async function liveSalt(db: Db): Promise<string> {
  await db.query("insert into secrets (key, value) values ('LIVE_HASH_SALT', $1) on conflict (key) do nothing", [randomBytes(32).toString("hex")]);
  const [r] = await db.query<{ value: string }>("select value from secrets where key = 'LIVE_HASH_SALT'");
  return r.value;
}
