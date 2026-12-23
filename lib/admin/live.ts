import { z } from "zod";
import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";
import { putSetting, settingKey } from "@/lib/settings";

export interface LiveProduct { id: number; name: string; price: number; stock: number | null; live: boolean; live_order: number; image: string | null }

/** Produk tampil untuk halaman Sesi Live: yang ikut Live dulu (urut nomor, 0 = paling akhir), lalu sisanya. */
export async function listLiveProducts(db: Db): Promise<LiveProduct[]> {
  const rows = await db.query<LiveProduct>(
    `select p.id, p.name, p.price, p.stock, p.live, p.live_order,
            (select i.path from product_images i where i.product_id = p.id and i.path is not null order by i.position, i.id limit 1) image
       from products p where p.status = 'publish' and p.store_id = $1
      order by p.live desc, case when p.live_order > 0 then p.live_order else 9999 end, p.sort_order, p.id`,
    [currentStore().id],
  );
  return rows.map((r) => ({ ...r, id: Number(r.id), price: Number(r.price), live_order: Number(r.live_order) }));
}

const rowInput = z.object({ id: z.number().int().positive(), on: z.boolean(), order: z.number().int().min(0).max(9999) });

export async function saveLiveSession(db: Db, rows: z.input<typeof rowInput>[], pin: number): Promise<number> {
  const list = z.array(rowInput).max(2000).parse(rows);
  const pinId = z.number().int().min(0).parse(pin);
  await db.tx(async (t) => {
    for (const r of list) await t.query("update products set live = $2, live_order = $3, updated_at = now() where id = $1 and store_id = $4", [r.id, r.on, r.order, currentStore().id]);
    await putSetting(t, "live_pinned", pinId);
  });
  return list.filter((r) => r.on).length;
}

/** Ganti produk yang ditampilkan host tanpa menyimpan seluruh tabel (0 = tidak ada). */
export async function pinProduct(db: Db, id: number): Promise<void> {
  const pid = z.number().int().min(0).parse(id);
  if (pid) {
    const [p] = await db.query("select 1 from products where id = $1 and live and store_id = $2", [pid, currentStore().id]);
    if (!p) throw new Error("Centang dan simpan produk ini sebagai produk Live dulu.");
  }
  await putSetting(db, "live_pinned", pid);
}

export interface LiveFlashInfo { id: number; name: string; price: number; flash_price: number; flash_end: string | null }

/** Produk yang di-pin beserta flash sale-nya (untuk kartu Flash Sale Live di dashboard). */
export async function liveFlashInfo(db: Db, now: Date = new Date()): Promise<LiveFlashInfo | null> {
  const [r] = await db.query<{ id: number; name: string; price: number; flash_price: number; flash_end: Date | string | null }>(
    `select p.id, p.name, p.price, p.flash_price, p.flash_end from settings s
       join products p on p.id = (case when jsonb_typeof(s.value) = 'number' then (s.value #>> '{}')::bigint end)
      where s.key = $1`,
    [settingKey("live_pinned")],
  );
  if (!r) return null;
  const end = r.flash_end ? new Date(r.flash_end) : null;
  const on = Number(r.flash_price) > 0 && !!end && end > now;
  return { id: Number(r.id), name: r.name, price: Number(r.price), flash_price: on ? Number(r.flash_price) : 0, flash_end: on ? end!.toISOString() : null };
}

const flashInput = z.object({ price: z.number().int().min(0), minutes: z.number().int().min(0).max(7 * 1440) });

/** Mulai (harga + durasi menit) atau hentikan (harga 0) flash sale pada produk yang sedang di-pin. */
export async function setLiveFlash(db: Db, input: z.input<typeof flashInput>, now: Date = new Date()): Promise<void> {
  const { price, minutes } = flashInput.parse(input);
  const p = await liveFlashInfo(db, now);
  if (!p) throw new Error("Pin produk dulu (Tampilkan) sebelum mengatur flash sale.");
  if (!price) {
    await db.query("update products set flash_price = 0, flash_end = null, updated_at = now() where id = $1", [p.id]);
    return;
  }
  if (price >= p.price) throw new Error("Harga flash sale harus lebih murah dari harga normal.");
  if (minutes < 1) throw new Error("Durasi flash sale minimal 1 menit.");
  const end = new Date(now.getTime() + minutes * 60000);
  await db.query("update products set flash_price = $2, flash_end = $3, updated_at = now() where id = $1", [p.id, price, end.toISOString()]);
}
