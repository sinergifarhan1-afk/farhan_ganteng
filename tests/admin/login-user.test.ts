import { expect, test } from "vitest";
import { createLoginUser } from "@/lib/admin/login-user";

const env = { url: "https://x.supabase.co", serviceKey: "svc" };

test("membuat user login lewat Supabase Auth admin API (email langsung terkonfirmasi)", async () => {
  let req: { url: string; init: RequestInit } | null = null;
  const fetcher = (async (url: string, init: RequestInit) => { req = { url, init }; return new Response("{}", { status: 200 }); }) as typeof fetch;
  expect(await createLoginUser("cs@x.id", "rahasia123", env, fetcher)).toBe("created");
  expect(req!.url).toBe("https://x.supabase.co/auth/v1/admin/users");
  expect(JSON.parse(String(req!.init.body))).toEqual({ email: "cs@x.id", password: "rahasia123", email_confirm: true });
  expect((req!.init.headers as Record<string, string>).Authorization).toBe("Bearer svc");
});

test("email sudah punya akun login -> 'exists'; password pendek & kunci kosong ditolak", async () => {
  const exists = (async () => new Response(JSON.stringify({ error_code: "email_exists" }), { status: 422 })) as typeof fetch;
  expect(await createLoginUser("cs@x.id", "rahasia123", env, exists)).toBe("exists");
  await expect(createLoginUser("cs@x.id", "pendek", env, exists)).rejects.toThrow(/8 karakter/);
  await expect(createLoginUser("cs@x.id", "rahasia123", { url: env.url, serviceKey: "" }, exists)).rejects.toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  const boom = (async () => new Response("x", { status: 500 })) as typeof fetch;
  await expect(createLoginUser("cs@x.id", "rahasia123", env, boom)).rejects.toThrow(/Gagal membuat akun login/);
});
