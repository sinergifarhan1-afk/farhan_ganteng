import { generateVAPIDKeys } from "web-push";
import type { Db } from "@/lib/db/sql";

export interface VapidKeys { publicKey: string; privateKey: string }

/**
 * Pasangan kunci web push per toko, dibuat sendiri saat pertama dibutuhkan. Disimpan di tabel secrets sebagai satu
 * baris: bila dua proses membuatnya bersamaan, keduanya memakai pasangan yang menang. Jangan pernah diganti,
 * karena semua langganan yang ada terikat pada kunci ini.
 */
export async function vapidKeys(db: Db, storeId: string): Promise<VapidKeys> {
  const key = `PUSH_VAPID:${storeId}`;
  const read = async () => (await db.query<{ value: string }>("select value from secrets where key = $1", [key]))[0];
  let row = await read();
  if (!row) {
    await db.query("insert into secrets (key, value) values ($1, $2) on conflict (key) do nothing", [key, JSON.stringify(generateVAPIDKeys())]);
    row = await read();
  }
  return JSON.parse(row.value) as VapidKeys;
}
