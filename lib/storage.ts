import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";

export const BUCKET = "public-media";

export async function uploadPublic(path: string, bytes: Uint8Array, contentType: string): Promise<void> {
  const { error } = await supabaseAdmin().storage.from(BUCKET).upload(path, bytes, { contentType, upsert: true });
  if (error) throw new Error(`Upload gagal: ${error.message}`);
}
