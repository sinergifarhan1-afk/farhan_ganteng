"use client";
import { useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

const field = (bad: string) => `h-[52px] w-full rounded-[10px] border bg-white px-4 text-base ${bad ? "border-red-600" : "border-zinc-400"}`;

export function LoginForm({ label }: { label: string }) {
  const [error, setError] = useState("");
  const [bad, setBad] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    const next = {
      email: !email ? "Isi email admin kamu." : !/^\S+@\S+\.\S+$/.test(email) ? "Email belum lengkap, contoh: nama@toko.com" : "",
      password: password ? "" : "Isi password.",
    };
    setBad(next);
    setError("");
    if (next.email || next.password) {
      (next.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    setBusy(true);
    const fail = (text: string) => { setError(text); setBusy(false); };
    try {
      const { error } = await supabaseBrowser().auth.signInWithPassword({ email, password });
      if (error) {
        // 400 = email/password ditolak. Selain itu (jaringan, server, terlalu sering mencoba) password belum tentu salah.
        return fail(error.status === 400 ? "Email atau password salah. Periksa lagi, lalu coba masuk."
          : error.status === 429 ? "Terlalu banyak percobaan masuk. Tunggu beberapa menit, lalu coba lagi."
          : "Belum bisa masuk karena server tidak merespons. Periksa koneksi internet, lalu coba lagi.");
      }
    } catch {
      return fail("Belum bisa masuk karena server tidak merespons. Periksa koneksi internet, lalu coba lagi.");
    }
    window.location.href = "/admin"; // halaman awal sesuai role
  }

  return (
    <form onSubmit={submit} noValidate className="flex w-full max-w-[400px] flex-col gap-[18px] md:gap-6">
      <div>
        <h1 className="mb-2 text-[28px] leading-[1.15] font-bold tracking-[-.03em] md:text-4xl">Masuk ke admin toko</h1>
        <p className="text-base text-zinc-500">Order, produk, dan pelanggan {label}.</p>
      </div>
      {error && <p role="alert" className="rounded-[10px] bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-sm font-semibold">Email</label>
        <input ref={emailRef} id="email" name="email" type="email" autoComplete="username" aria-invalid={!!bad.email} aria-describedby={bad.email ? "email-err" : undefined}
          onChange={() => bad.email && setBad({ ...bad, email: "" })} className={field(bad.email)} />
        {bad.email && <p id="email-err" role="alert" className="text-sm text-red-700">{bad.email}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-sm font-semibold">Password</label>
        <div className="relative">
          <input ref={passwordRef} id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" aria-invalid={!!bad.password} aria-describedby={bad.password ? "password-err" : undefined}
            onChange={() => bad.password && setBad({ ...bad, password: "" })} className={`${field(bad.password)} pr-14`} />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
            className={`absolute top-1 right-1 grid h-11 w-11 place-items-center rounded-lg ${show ? "text-accent" : "text-zinc-500"}`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" /></svg>
          </button>
        </div>
        {bad.password && <p id="password-err" role="alert" className="text-sm text-red-700">{bad.password}</p>}
      </div>
      <button className="h-[52px] rounded-[10px] bg-accent text-base font-semibold text-white hover:bg-accent-dark disabled:opacity-70" disabled={busy}>{busy ? "Memeriksa..." : "Masuk"}</button>
      <p className="text-sm text-zinc-500">Lupa password? Hubungi superadmin toko.</p>
    </form>
  );
}
