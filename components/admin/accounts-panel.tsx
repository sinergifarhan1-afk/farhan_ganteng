"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { removeAccountAction, saveAccountAction } from "@/app/admin/actions";
import { ROLES, ROLE_LABEL, type Role } from "@/lib/admin/roles";
import type { AdminAccount } from "@/lib/admin/accounts";
import { Notice } from "./ui";

const ACCESS: Record<Role, string> = {
  superadmin: "Semua menu, termasuk Pengaturan Checkout (kunci API) dan Akun Admin.",
  supervisor: "Semua menu kecuali Pengaturan Checkout dan Akun Admin.",
  cs: "Order, Calon Pembeli, Ulasan, dan Sesi Live.",
};

export function AccountsPanel({ accounts, me, canCreateLogin, storeLabel }: { accounts: AdminAccount[]; me: string; canCreateLogin: boolean; storeLabel: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function act(p: Promise<{ ok: boolean; message?: string; data?: string; error?: string }>) {
    setBusy(true); setMsg(null);
    const r = await p;
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: r.data ?? r.message ?? "Disimpan." } : { ok: false, text: r.error ?? "Gagal." });
    if (r.ok) router.refresh();
    return r.ok;
  }

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await act(saveAccountAction({ email: String(f.get("email")), role: String(f.get("role")) as Role, password: String(f.get("password") ?? "") || undefined }));
    if (ok) form.reset();
  }

  return (
    <>
      <section className="card space-y-4">
        <h2 className="h2">Tambah akun staf di {storeLabel}</h2>
        <form onSubmit={add} className="grid gap-3 md:max-w-3xl md:grid-cols-[1fr_180px]">
          <div><label className="lbl" htmlFor="acc-email">Email</label><input id="acc-email" name="email" type="email" required className="inp" autoComplete="off" /></div>
          <div><label className="lbl" htmlFor="acc-role">Role</label>
            <select id="acc-role" name="role" className="inp" defaultValue="cs">{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></div>
          <div className="md:col-span-2"><label className="lbl" htmlFor="acc-pass">Password awal</label>
            <input id="acc-pass" name="password" type="password" minLength={8} className="inp" autoComplete="new-password" placeholder={canCreateLogin ? "Minimal 8 karakter" : "Kosongkan: buat akun login di Supabase"} disabled={!canCreateLogin} />
            <p className="hint">{canCreateLogin
              ? "Isi untuk membuat akun login sekaligus. Kosongkan bila email ini sudah punya akun login."
              : "Kunci SUPABASE_SERVICE_ROLE_KEY belum ada di env Vercel: buat akun loginnya di dashboard Supabase (menu Authentication, lalu Add user), lalu daftarkan email di sini."}</p></div>
          <div className="md:col-span-2"><button className="btn" disabled={busy}>{busy ? "Menyimpan…" : "Simpan akun"}</button></div>
        </form>
        <dl className="grid gap-x-4 gap-y-1.5 border-t border-zinc-200 pt-4 text-[13px] sm:grid-cols-[110px_1fr]">{ROLES.map((r) => <div key={r} className="sm:contents"><dt className="font-semibold">{ROLE_LABEL[r]}</dt><dd className="text-zinc-600">{ACCESS[r]}</dd></div>)}</dl>
        <Notice msg={msg} />
      </section>

      <div className="tblbox">
        <table className="tbl stack">
          <thead><tr><th>Email</th><th>Role</th><th><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.email}>
                <td><span className="font-semibold break-all">{a.email}</span>{a.email === me && <span className="ml-1.5 text-xs text-zinc-500">(Anda)</span>}</td>
                <td data-l="Role">
                  {a.fixed || a.email === me ? (
                    <div><span className="badge b-mute">{ROLE_LABEL[a.role]}</span>{a.fixed && <div className="mt-1 text-xs text-zinc-500">Diatur lewat ADMIN_EMAILS</div>}</div>
                  ) : (
                    <select aria-label={`Role ${a.email}`} className="inp max-w-44" value={a.role} disabled={busy}
                      onChange={(e) => act(saveAccountAction({ email: a.email, role: e.target.value as Role }))}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  )}
                </td>
                <td className="text-right">
                  {!a.fixed && a.email !== me && (
                    <button type="button" className="btn-danger btn-sm" disabled={busy} aria-label={`Cabut akses ${a.email}`}
                      onClick={() => { if (confirm(`Cabut akses admin ${a.email}?`)) act(removeAccountAction(a.email)); }}>Cabut akses</button>
                  )}
                </td>
              </tr>
            ))}
            {!accounts.length && <tr><td colSpan={3} className="empty">Belum ada akun staf. Tambahkan lewat formulir di atas.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
