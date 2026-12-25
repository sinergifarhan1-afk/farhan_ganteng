"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { Notice } from "@/components/admin-new/ui";

export default function PasswordPage() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const pass = String(f.get("password"));
    if (pass.length < 8) return setMsg({ ok: false, text: "Password minimal 8 karakter." });
    if (pass !== String(f.get("confirm"))) return setMsg({ ok: false, text: "Konfirmasi password tidak sama." });
    setBusy(true); setMsg(null);
    const { error } = await supabaseBrowser().auth.updateUser({ password: pass });
    setBusy(false);
    if (error) return setMsg({ ok: false, text: "Password gagal diganti. Coba keluar lalu masuk lagi, kemudian ulangi." });
    form.reset();
    setMsg({ ok: true, text: "Password berhasil diganti." });
  }

  return (
    <>
      <div><h1 className="h1">Ganti Password</h1><p className="sub">Berlaku untuk akun yang sedang kamu pakai masuk.</p></div>
      <form onSubmit={submit} className="card max-w-md space-y-4">
        <div><label className="lbl" htmlFor="pw">Password baru</label><input id="pw" name="password" type="password" minLength={8} required className="inp" autoComplete="new-password" aria-describedby="pw-h" /><p id="pw-h" className="hint">Minimal 8 karakter.</p></div>
        <div><label className="lbl" htmlFor="pw2">Ulangi password baru</label><input id="pw2" name="confirm" type="password" minLength={8} required className="inp" autoComplete="new-password" /></div>
        <button className="btn" disabled={busy}>{busy ? "Menyimpan…" : "Ganti password"}</button>
        <Notice msg={msg} />
      </form>
    </>
  );
}
