/** Buat akun login Supabase Auth untuk staf baru (butuh kunci service_role, hanya di server). */
export async function createLoginUser(
  email: string,
  password: string,
  env: { url: string; serviceKey: string },
  fetcher: typeof fetch = fetch,
): Promise<"created" | "exists"> {
  if (password.length < 8) throw new Error("Password minimal 8 karakter.");
  if (!env.serviceKey) throw new Error("Kunci SUPABASE_SERVICE_ROLE_KEY belum diisi di env Vercel, jadi akun login belum bisa dibuat dari sini.");
  const res = await fetcher(`${env.url.replace(/\/+$/, "")}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: env.serviceKey, Authorization: `Bearer ${env.serviceKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (res.ok) return "created";
  const body = await res.json().catch(() => ({} as Record<string, unknown>));
  if (res.status === 422 && /email_exists|already/i.test(`${body.error_code ?? ""} ${body.msg ?? ""} ${body.message ?? ""}`)) return "exists";
  throw new Error(`Gagal membuat akun login (HTTP ${res.status}).`);
}
