import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { putSetting } from "@/lib/settings";

export interface LiveProduct { id: number; name: string; price: number; stock: number | null; live: boolean; live_order: number; image: string | null }

/** Produk tampil untuk halaman Sesi Live: yang ikut Live dulu (urut nomor, 0 = paling akhir), lalu sisanya. */
export async function listLiveProducts(db: Db): Promise<LiveProduct[]> {
  const rows = await db.query<LiveProduct>(
    `select p.id, p.name, p.price, p.stock, p.live, p.live_order,
            (select i.path from product_images i where i.product_id = p.id and i.path is not null order by i.position, i.id limit 1) image
       from products p where p.status = 'publish'
      order by p.live desc, case when p.live_order > 0 then p.live_order else 9999 end, p.sort_order, p.id`,
  );
  return rows.map((r) => ({ ...r, id: Number(r.id), price: Number(r.price), live_order: Number(r.live_order) }));
}

const rowInput = z.object({ id: z.number().int().positive(), on: z.boolean(), order: z.number().int().min(0).max(9999) });

export async function saveLiveSession(db: Db, rows: z.input<typeof rowInput>[], pin: number): Promise<number> {
  const list = z.array(rowInput).max(2000).parse(rows);
  const pinId = z.number().int().min(0).parse(pin);
  await db.tx(async (t) => {
    for (const r of list) await t.query("update products set live = $2, live_order = $3, updated_at = now() where id = $1", [r.id, r.on, r.order]);
    await putSetting(t, "live_pinned", pinId);
  });
  return list.filter((r) => r.on).length;
}

/** Ganti produk yang ditampilkan host tanpa menyimpan seluruh tabel (0 = tidak ada). */
export async function pinProduct(db: Db, id: number): Promise<void> {
  const pid = z.number().int().min(0).parse(id);
  if (pid) {
    const [p] = await db.query("select 1 from products where id = $1 and live", [pid]);
    if (!p) throw new Error("Centang dan simpan produk ini sebagai produk Live dulu.");
  }
  await putSetting(db, "live_pinned", pid);
}
