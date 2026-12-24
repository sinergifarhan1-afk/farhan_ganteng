"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveSecretsAction } from "@/app/admin/actions";
import type { SecretKey } from "@/lib/checkout/secrets";
import { Notice, useAction } from "./ui";

export type KeyState = { source: "vercel" | "admin" | "none"; hint: string };
export type Keys = Record<SecretKey, KeyState>;

const LABEL: Record<SecretKey, string> = {
  MIDTRANS_SERVER_KEY: "Midtrans Server Key",
  MIDTRANS_CLIENT_KEY: "Midtrans Client Key",
  RAJAONGKIR_API_KEY: "RajaOngkir API Key",
  LINCAH_API_TOKEN: "Lincah API Token",
  LINCAH_PARTNER_ID: "Lincah Partner ID",
  LINCAH_WEBHOOK_SECRET: "Lincah Webhook Secret",
  YOUTUBE_API_KEY: "YouTube Data API Key",
  WA_ACCESS_WEBHOOK_URL: "URL webhook WhatsApp otomatis (n8n)",
  WA_ACCESS_WEBHOOK_SECRET: "Rahasia webhook WhatsApp (n8n)",
  WA_REMINDER_WEBHOOK_URL: "URL webhook pengingat bayar transfer (n8n)",
  SCS_API_KEY: "Kunci API Order Website SCS (khusus toko ini, berawalan scs_)",
};

const scsHint = (st: KeyState) =>
  st.source === "none" ? "Belum diisi" : st.source === "admin" ? `Tersimpan (${st.hint}••••)` : `Memakai kunci dari Vercel (${st.hint}••••). Isi di sini untuk menggantinya.`;

/** Isian kunci API: hanya bisa ditulis; yang tersimpan tampil 4 karakter terakhirnya saja. */
export function KeyFields({ keys, names }: { keys: Keys; names: SecretKey[] }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const [vals, setVals] = useState<Partial<Record<SecretKey, string>>>({});
  const save = (clear: SecretKey[] = []) =>
    exec(() => saveSecretsAction(vals, clear), () => { setVals({}); router.refresh(); });
  return (
    <div className="space-y-3 rounded-lg bg-zinc-50 p-3 sm:col-span-2">
      <p className="text-xs text-zinc-600">Kunci rahasia. Setelah disimpan tidak bisa dilihat lagi, hanya sebagian karakternya. Kosongkan bila tidak diubah.</p>
      {names.map((k) => {
        const st = keys[k];
        return (
          <div key={k}>
            <label className="lbl text-xs" htmlFor={k}>{LABEL[k]}</label>
            {st.source === "vercel" && k !== "SCS_API_KEY" ? (
              <p className="text-sm text-green-700">Diatur di Vercel (••••{st.hint}). Hapus dari Vercel dulu bila ingin mengisi di sini.</p>
            ) : (
              <div className="flex gap-2">
                <input id={k} type="password" autoComplete="new-password" className="inp" value={vals[k] ?? ""}
                  placeholder={k === "SCS_API_KEY" ? scsHint(st) : st.source === "admin" ? `Tersimpan (••••${st.hint})` : "Belum diisi"}
                  onChange={(e) => setVals((x) => ({ ...x, [k]: e.target.value }))}
                  // Kolom ini ada di dalam form pengaturan: Enter menyimpan kunci, bukan form luar.
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (vals[k]) save(); } }} />
                {st.source === "admin" && (
                  <button type="button" className="btn-danger" disabled={pending}
                    onClick={() => { if (confirm(`Hapus ${LABEL[k]}?`)) save([k]); }}>Hapus</button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {Object.values(vals).some(Boolean) && (
        <p role="alert" className="text-xs font-medium text-amber-800">Kunci belum disimpan. Klik <strong>Simpan kunci</strong> (tombol Simpan Pengaturan tidak menyimpan kunci).</p>
      )}
      <div className="flex items-center gap-3">
        <button type="button" className="btn-2" disabled={pending || !Object.values(vals).some(Boolean)} onClick={() => save()}>
          {pending ? "Menyimpan…" : "Simpan kunci"}
        </button>
        <div className="flex-1"><Notice msg={msg} /></div>
      </div>
    </div>
  );
}

