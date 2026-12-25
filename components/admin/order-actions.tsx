"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setShippingAction, shipLincahAction, syncMidtransAction, trackLincahAction } from "@/app/admin/actions";
import { Notice, useAction } from "./ui";

const PILL: Record<string, [string, string]> = {
  paid: ["Lunas", "bg-green-50 text-green-800"],
  pending: ["Menunggu", "bg-amber-50 text-amber-800"],
  cod: ["COD", "bg-blue-50 text-blue-800"],
  failed: ["Gagal/Expired", "bg-red-50 text-red-800"],
  refunded: ["Refund", "bg-zinc-100 text-zinc-700"],
};

export function StatusPill({ status }: { status: string }) {
  const [label, cls] = PILL[status] ?? [status, "bg-zinc-100 text-zinc-700"];
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${cls}`}>{label}</span>;
}

interface Props { id: number; resi: string; shippingStatus: string; paid: boolean; lincah: boolean; shipped: boolean; online: boolean }

export function OrderActions({ id, resi, shippingStatus, paid, lincah, shipped, online }: Props) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const [r, setR] = useState(resi);
  const [s, setS] = useState(shippingStatus);
  const done = () => router.refresh();
  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap gap-2">
        {online && <button type="button" className="btn-2" disabled={pending} onClick={() => exec(() => syncMidtransAction(id), done)}>Cek status Midtrans</button>}
        {lincah && paid && !shipped && <button type="button" className="btn" disabled={pending} onClick={() => exec(() => shipLincahAction(id), done)}>Buat pengiriman di Lincah</button>}
        {lincah && shipped && <button type="button" className="btn-2" disabled={pending} onClick={() => exec(() => trackLincahAction(id), done)}>Lacak paket</button>}
      </div>
      <form className="space-y-2 border-t border-zinc-100 pt-3" onSubmit={(e) => { e.preventDefault(); exec(() => setShippingAction(id, { resi: r, shipping_status: s as never }), done); }}>
        <div><label className="lbl text-xs" htmlFor="resi">No. resi</label><input id="resi" className="inp" maxLength={60} value={r} onChange={(e) => setR(e.target.value)} /></div>
        <div><label className="lbl text-xs" htmlFor="kirim">Status kirim</label>
          <select id="kirim" className="inp" value={s} onChange={(e) => setS(e.target.value)}>
            <option value="">-</option><option value="diproses">Diproses</option><option value="dikirim">Dikirim</option><option value="diterima">Diterima</option><option value="retur">Retur</option>
            {s && !["diproses", "dikirim", "diterima", "retur"].includes(s) && <option value={s}>{s} (dari Lincah)</option>}
          </select></div>
        <button className="btn-2" disabled={pending}>Simpan pengiriman</button>
      </form>
      <Notice msg={msg} />
    </div>
  );
}
