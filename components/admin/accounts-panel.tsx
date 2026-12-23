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

type StoreOpt = { id: string; label: string };
const storeText = (a: AdminAccount, stores: StoreOpt[]) =>
  a.stores?.length ? a.stores.map((id) => stores.find((s) => s.id === id)?.label ?? id).join(", ") : "Semua toko";

export function AccountsPanel({ accounts, me, canCreateLogin, stores, here }: { accounts: AdminAccount[]; me: string; canCreateLogin: boolean; stores: StoreOpt[]; here: string }) {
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
    const picked = f.getAll("stores").map(String);
    if (!picked.length) { setMsg({ ok: false, text: "Pilih minimal satu toko." }); return; }
    const ok = await act(saveAccountAction({ email: String(f.get("email")), role: String(f.get("role")) as Role, stores: picked.length === stores.length ? null : picked, password: String(f.get("password") ?? "") || undefined }));
    if (ok) form.reset();
  }

  return (
    <>
      <section className="card space-y-3">
        <h2 className="h2">Tambah akun staf</h2>
        <form onSubmit={add} className="grid gap-3 md:grid-cols-[1fr_160px]">
          <div><label className="lbl" htmlFor="acc-email">Email</label><input id="acc-email" name="email" type="email" required className="inp" autoComplete="off" /></div>
          <div><label className="lbl" htmlFor="acc-role">Role</label>
            <select id="acc-role" name="role" className="inp" defaultValue="cs">{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></div>
          <fieldset className="md:col-span-2"><legend className="lbl">Boleh masuk ke toko</legend>
            <div className="flex flex-wrap gap-3">{stores.map((st) => (
              <label key={st.id} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="stores" value={st.id} defaultChecked={st.id === here} />{st.label}</label>
            ))}</div>
            <p className="hint">Akun hanya bisa masuk admin toko yang dicentang. Centang semua = semua toko.</p></fieldset>
          <div className="md:col-span-2"><label className="lbl" htmlFor="acc-pass">Password awal</label>
            <input id="acc-pass" name="password" type="password" minLength={8} className="inp" autoComplete="new-password" placeholder={canCreateLogin ? "Minimal 8 karakter" : "Kosongkan: buat akun login di Supabase"} disabled={!canCreateLogin} />
            <p className="hint">{canCreateLogin
              ? "Isi untuk membuat akun login sekaligus. Kosongkan bila email ini sudah punya akun login."
              : "Kunci SUPABASE_SERVICE_ROLE_KEY belum ada di env Vercel: buat akun loginnya di dashboard Supabase (Authentication → Add user), lalu daftarkan email di sini."}</p></div>
          <div className="md:col-span-2"><button className="btn" disabled={busy}>{busy ? "Menyimpan…" : "Simpan akun"}</button></div>
        </form>
        <ul className="space-y-1 text-sm text-zinc-600">{ROLES.map((r) => <li key={r}><b>{ROLE_LABEL[r]}:</b> {ACCESS[r]}</li>)}</ul>
        <Notice msg={msg} />
      </section>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600"><tr><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Toko</th><th className="p-3"></th></tr></thead>
          <tbody>
            {accounts.map((a) => (
              <tr key={a.email} className="border-t border-zinc-100">
                <td className="p-3">{a.email}{a.email === me && <span className="ml-1 text-xs text-zinc-500">(Anda)</span>}</td>
                <td className="p-3">
                  {a.fixed || a.email === me ? (
                    <span>{ROLE_LABEL[a.role]}{a.fixed && <span className="ml-1 text-xs text-zinc-500">· ADMIN_EMAILS</span>}</span>
                  ) : (
                    <select aria-label={`Role ${a.email}`} className="inp py-1" value={a.role} disabled={busy}
                      onChange={(e) => act(saveAccountAction({ email: a.email, role: e.target.value as Role, stores: a.stores }))}>
                      {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                    </select>
                  )}
                </td>
                <td className="p-3">
                  {a.fixed || a.email === me ? <span className="text-zinc-600">{storeText(a, stores)}</span> : (
                    <div className="flex flex-col gap-1">{stores.map((st) => {
                      const on = !a.stores?.length || a.stores.includes(st.id);
                      return (
                        <label key={st.id} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={on} disabled={busy}
                          onChange={() => {
                            const cur = a.stores?.length ? a.stores : stores.map((x) => x.id);
                            const next = on ? cur.filter((id) => id !== st.id) : [...cur, st.id];
                            if (!next.length) { setMsg({ ok: false, text: "Minimal satu toko." }); return; }
                            act(saveAccountAction({ email: a.email, role: a.role, stores: next.length === stores.length ? null : next }));
                          }} />{st.label}</label>
                      );
                    })}</div>
                  )}
                </td>
                <td className="p-3 text-right">
                  {!a.fixed && a.email !== me && (
                    <button className="text-sm text-red-700 hover:underline" disabled={busy}
                      onClick={() => { if (confirm(`Cabut akses admin ${a.email}?`)) act(removeAccountAction(a.email)); }}>Cabut akses</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
