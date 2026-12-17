"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    if (error) {
      setError("Email atau password salah.");
      setBusy(false);
      return;
    }
    window.location.href = "/admin"; // halaman awal sesuai role
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4">
        <h1 className="text-xl font-bold">Masuk Admin Reglow</h1>
        <div>
          <label className="lbl" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="username" className="inp" />
        </div>
        <div>
          <label className="lbl" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="inp" />
        </div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Memeriksa…" : "Masuk"}</button>
      </form>
    </div>
  );
}
