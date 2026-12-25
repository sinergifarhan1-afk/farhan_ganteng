import sharp from "sharp";
import { mediaWidth, originUrl, safeMediaPath } from "@/lib/store/media";
import { currentStore } from "@/lib/store/site";
import { internalOn } from "@/lib/track/internal";

/**
 * Foto toko lewat CDN Vercel: ambil file asli dari Supabase sekali, kecilkan ke WebP, lalu
 * cache setahun. Nama file di bucket selalu UUID baru tiap unggah, jadi aman di-cache "immutable".
 */
const YEAR = 60 * 60 * 24 * 365;

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await ctx.params;
  const path = safeMediaPath(parts.map((p) => decodeURIComponent(p)), internalOn(currentStore().id));
  if (!path) return new Response("Not found", { status: 404 });

  const upstream = await fetch(originUrl(path), { cache: "no-store" });
  if (!upstream.ok) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  const input = Buffer.from(await upstream.arrayBuffer());

  const width = mediaWidth(new URL(req.url).searchParams.get("w"));
  let body: Buffer = input;
  let type = upstream.headers.get("content-type") ?? "application/octet-stream";
  if (type.startsWith("image/") && !type.includes("svg") && !type.includes("gif")) {
    try {
      body = await sharp(input).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
      type = "image/webp";
    } catch {
      body = input;
    }
  }

  const cache = `public, max-age=${YEAR}, immutable`;
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": type, "Cache-Control": cache, "CDN-Cache-Control": cache, "Vercel-CDN-Cache-Control": cache },
  });
}
