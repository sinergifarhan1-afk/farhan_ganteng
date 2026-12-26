import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { settingKey } from "@/lib/settings";
import { checkoutSecrets, type CheckoutSecrets } from "./config";

/** Kunci yang boleh diisi lewat Admin → Pengaturan Checkout. Nilai di Vercel (env) menang, kecuali SCS_API_KEY. */
export const SECRET_KEYS = [
  "MIDTRANS_SERVER_KEY", "MIDTRANS_CLIENT_KEY", "RAJAONGKIR_API_KEY",
  "LINCAH_API_TOKEN", "LINCAH_PARTNER_ID", "LINCAH_WEBHOOK_SECRET", "YOUTUBE_API_KEY",
  "WA_ACCESS_WEBHOOK_URL", "WA_ACCESS_WEBHOOK_SECRET", "WA_REMINDER_WEBHOOK_URL",
  "SCS_API_KEY",
] as const;
export type SecretKey = (typeof SECRET_KEYS)[number];
export type StoredSecrets = Partial<Record<SecretKey, string>>;

const value = z.string().trim().max(500).regex(/^\S*$/, "Kunci tidak boleh berisi spasi");
// SCS menampilkan hash dan awalan kunci berdampingan dengan kuncinya: tolak yang jelas bukan kunci.
const scsValue = value.regex(/^(scs_\S{12,})?$/, "Kunci SCS harus lengkap dan berawalan scs_ (bukan hash dari perintah INSERT)");
const secretsInput = z.object(Object.fromEntries(SECRET_KEYS.map((k) => [k, (k === "SCS_API_KEY" ? scsValue : value).optional()]))).strict();
const clearInput = z.array(z.enum(SECRET_KEYS));

/** Baris di tabel secrets. Kunci SCS berbeda per toko; kunci lain dipakai bersama semua toko. */
const rowKey = (k: SecretKey) => (k === "SCS_API_KEY" ? settingKey(k) : k);

export async function storedSecrets(db: Db): Promise<StoredSecrets> {
  const names = new Map(SECRET_KEYS.map((k) => [rowKey(k), k]));
  const rows = await db.query<{ key: string; value: string }>("select key, value from secrets where key = any($1)", [[...names.keys()]]);
  return Object.fromEntries(rows.filter((r) => r.value).map((r) => [names.get(r.key)!, r.value])) as StoredSecrets;
}

/** Simpan kunci yang diisi (kosong = tidak diubah) dan hapus kunci di `clear`. */
export async function saveSecrets(db: Db, input: StoredSecrets, clear: SecretKey[] = []): Promise<void> {
  const v = secretsInput.parse(input) as StoredSecrets;
  const del = clearInput.parse(clear);
  await db.tx(async (t) => {
    for (const k of del) await t.query("delete from secrets where key = $1", [rowKey(k)]);
    for (const [k, val] of Object.entries(v)) {
      if (!val) continue;
      await t.query(
        "insert into secrets (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()",
        [rowKey(k as SecretKey), val],
      );
    }
  });
}

type Env = Record<string, string | undefined>;

export async function loadCheckoutSecrets(db: Db, env: Env = process.env): Promise<CheckoutSecrets> {
  return checkoutSecrets(env, await storedSecrets(db));
}

export interface SecretState { source: "vercel" | "admin" | "none"; hint: string }

/** Untuk halaman admin: sumber tiap kunci dan 4 karakter terakhirnya saja. */
export function secretStatus(env: Env, stored: StoredSecrets): Record<SecretKey, SecretState> {
  const out = {} as Record<SecretKey, SecretState>;
  for (const k of SECRET_KEYS) {
    const e = (env[k] ?? "").trim();
    const s = stored[k] ?? "";
    if (k === "SCS_API_KEY") {
      // Awalan "scs_XXXX" ditampilkan karena tim SCS mengenali kunci dari awalannya.
      out[k] = { source: s ? "admin" : e ? "vercel" : "none", hint: (s || e).slice(0, 8) };
      continue;
    }
    out[k] = e ? { source: "vercel", hint: e.slice(-4) } : s ? { source: "admin", hint: s.slice(-4) } : { source: "none", hint: "" };
  }
  return out;
}
