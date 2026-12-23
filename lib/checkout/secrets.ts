import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { checkoutSecrets, type CheckoutSecrets } from "./config";

/** Kunci yang boleh diisi lewat Admin → Pengaturan Checkout. Nilai di Vercel (env) selalu menang. */
export const SECRET_KEYS = [
  "MIDTRANS_SERVER_KEY", "MIDTRANS_CLIENT_KEY", "RAJAONGKIR_API_KEY",
  "LINCAH_API_TOKEN", "LINCAH_PARTNER_ID", "LINCAH_WEBHOOK_SECRET", "YOUTUBE_API_KEY",
  "WA_ACCESS_WEBHOOK_URL", "WA_ACCESS_WEBHOOK_SECRET", "WA_REMINDER_WEBHOOK_URL",
] as const;
export type SecretKey = (typeof SECRET_KEYS)[number];
export type StoredSecrets = Partial<Record<SecretKey, string>>;

const value = z.string().trim().max(500).regex(/^\S*$/, "Kunci tidak boleh berisi spasi");
const secretsInput = z.object(Object.fromEntries(SECRET_KEYS.map((k) => [k, value.optional()]))).strict();
const clearInput = z.array(z.enum(SECRET_KEYS));

export async function storedSecrets(db: Db): Promise<StoredSecrets> {
  const rows = await db.query<{ key: string; value: string }>("select key, value from secrets where key = any($1)", [[...SECRET_KEYS]]);
  return Object.fromEntries(rows.filter((r) => r.value).map((r) => [r.key, r.value])) as StoredSecrets;
}

/** Simpan kunci yang diisi (kosong = tidak diubah) dan hapus kunci di `clear`. */
export async function saveSecrets(db: Db, input: StoredSecrets, clear: SecretKey[] = []): Promise<void> {
  const v = secretsInput.parse(input) as StoredSecrets;
  const del = clearInput.parse(clear);
  await db.tx(async (t) => {
    for (const k of del) await t.query("delete from secrets where key = $1", [k]);
    for (const [k, val] of Object.entries(v)) {
      if (!val) continue;
      await t.query(
        "insert into secrets (key, value, updated_at) values ($1, $2, now()) on conflict (key) do update set value = excluded.value, updated_at = now()",
        [k, val],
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
    out[k] = e ? { source: "vercel", hint: e.slice(-4) } : s ? { source: "admin", hint: s.slice(-4) } : { source: "none", hint: "" };
  }
  return out;
}
