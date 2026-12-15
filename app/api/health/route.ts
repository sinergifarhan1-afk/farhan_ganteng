import { connection } from "next/server";
import { db } from "@/lib/db/server";

/** Cek koneksi database: GET /api/health. Tidak membocorkan detail koneksi. */
export async function GET() {
  await connection();
  const t = Date.now();
  try {
    const [r] = await db().query<{ n: number }>("select count(*)::int n from products");
    return Response.json({ ok: true, products: r.n, ms: Date.now() - t });
  } catch (e) {
    const err = e as { code?: string };
    return Response.json({ ok: false, code: err.code ?? "unknown", ms: Date.now() - t }, { status: 503 });
  }
}
