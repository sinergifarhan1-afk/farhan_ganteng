import Papa from "papaparse";
import { currentStore } from "@/lib/store/site";
import type { Db } from "@/lib/db/sql";

/** "1,2RB" => 1200, "10RB+" => 10000, "1,5JT" => 1500000. */
export function parseCount(input: string): number {
  let s = input.replace(/[+\s]/g, "").toUpperCase();
  let mult = 1;
  if (s.endsWith("RB")) [mult, s] = [1000, s.slice(0, -2)];
  else if (s.endsWith("JT")) [mult, s] = [1000000, s.slice(0, -2)];
  s = s.replace(",", ".");
  const n = s === "" ? NaN : Number(s);
  return Number.isFinite(n) ? Math.round(n * mult) : 0;
}

/**
 * Impor rating & terjual dari CSV: kode_produk, nama_produk, rating, terjual.
 * Produk dicocokkan lewat shopee_id. Hanya rating dan terjual yang diubah.
 */
export async function importStats(db: Db, csv: string): Promise<{ matched: number; missing: string[] }> {
  const parsed = Papa.parse<Record<string, string>>(csv.replace(/^﻿/, ""), {
    header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase(),
  });
  if (!parsed.meta.fields?.includes("kode_produk")) throw new Error("Kolom kode_produk tidak ditemukan di CSV.");

  let matched = 0;
  const missing: string[] = [];
  for (const row of parsed.data) {
    const sid = String(row.kode_produk ?? "").replace(/\D/g, "");
    if (!sid) continue;
    const ratingRaw = String(row.rating ?? "").trim();
    const rating = ratingRaw === "" ? null : Math.min(5, Math.max(0, Number(ratingRaw.replace(",", ".")) || 0));
    const sold = "terjual" in row ? parseCount(String(row.terjual ?? "")) : null;
    const res = await db.query(
      "update products set rating = coalesce($2, rating), sold = coalesce($3, sold), updated_at = now() where shopee_id = $1 and store_id = $4 returning id",
      [sid, rating, sold, currentStore().id],
    );
    res.length ? matched++ : missing.push(sid);
  }
  return { matched, missing };
}
