"use client";
import { useState } from "react";
import { resendAccessAction } from "@/app/admin/actions";
import { Notice, useAction } from "./ui";

/** Akses akun pelanggan (/akun): status dan kirim ulang password baru lewat WhatsApp (n8n) atau manual. */
export function CustomerAccess({ orderId, hasAccount, lastLogin, webhook }: { orderId: number; hasAccount: boolean; lastLogin: string; webhook: boolean }) {
  const act = useAction();
  const [manual, setManual] = useState("");
  const send = () => act.exec(() => resendAccessAction(orderId), (r) => {
    if (!r) return;
    if (!r.sent) {
      const text = `Halo kak, berikut akses untuk melacak pesanan di ${r.login_url}\nNomor WhatsApp: ${r.username}\nPassword: ${r.password}\nSilakan ganti password setelah masuk.`;
      setManual(`https://wa.me/${r.phone}?text=${encodeURIComponent(text)}`);
    } else setManual("");
  });
  return (
    <div className="mt-3 border-t border-zinc-100 pt-3 text-sm">
      <p className="font-medium">Akun lacak pesanan</p>
      <p className="text-zinc-600">{hasAccount ? (lastLogin ? `Terakhir masuk ${lastLogin}` : "Akun dibuat, belum pernah masuk") : "Belum ada akun"}</p>
      <button type="button" className="btn-2 mt-2 px-3 py-1.5 text-xs" disabled={act.pending}
        onClick={() => { if (confirm("Buat password baru dan kirim ke WhatsApp pembeli? Password lama tidak berlaku lagi.")) send(); }}>
        {act.pending ? "Mengirim…" : hasAccount ? "Kirim ulang akses (password baru)" : "Buat & kirim akses"}
      </button>
      {!webhook && <p className="mt-1 text-xs text-zinc-500">Webhook n8n belum diatur: kirim lewat WhatsApp manual.</p>}
      {manual && <a className="btn mt-2 inline-block px-3 py-1.5 text-xs" href={manual} target="_blank" rel="noopener">Kirim lewat WhatsApp (manual)</a>}
      <Notice msg={act.msg} />
    </div>
  );
}
