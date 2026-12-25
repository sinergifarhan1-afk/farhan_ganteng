"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { followupAction, markFollowupAction } from "@/app/admin/actions";
import { Notice, useAction } from "./ui";

/**
 * Kirim akses akun lewat WhatsApp CS: membuat pesan (link buat password / info login) lalu membuka WhatsApp
 * ke nomor pembeli. Jendela dibuka saat tombol ditekan agar tidak diblokir browser.
 */
export function FollowupButton({ orderId, sent, small }: { orderId: number; sent: boolean; small?: boolean }) {
  const router = useRouter();
  const act = useAction();
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [text, setText] = useState("");
  const go = () => {
    const w = window.open("about:blank", "_blank");
    act.exec(() => followupAction(orderId), (r) => {
      if (!r) { w?.close(); return; }
      setLink(r.wa_url); setText(r.text);
      if (w) w.location.href = r.wa_url;
      router.refresh();
    });
  };
  const cls = small ? "px-3 py-1.5 text-xs" : "px-3 py-2 text-sm";
  return (
    <div>
      <button type="button" className={`${sent ? "btn-2" : "btn"} ${cls}`} disabled={act.pending} onClick={go}>
        {act.pending ? "Menyiapkan…" : sent ? "Kirim ulang WhatsApp" : "Kirim WhatsApp"}
      </button>
      {link && (
        <div className="mt-1 flex flex-wrap gap-2 text-xs">
          <a className="text-brand underline" href={link} target="_blank" rel="noopener">Buka WhatsApp lagi</a>
          <button type="button" className="text-zinc-600 underline" onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); }}>{copied ? "Pesan disalin" : "Salin pesan"}</button>
        </div>
      )}
      <Notice msg={act.msg} />
    </div>
  );
}

export function MarkFollowup({ orderId, sent }: { orderId: number; sent: boolean }) {
  const router = useRouter();
  const act = useAction();
  return (
    <button type="button" className="text-xs text-zinc-500 underline hover:text-zinc-800" disabled={act.pending}
      onClick={() => act.exec(() => markFollowupAction(orderId, !sent), () => router.refresh())}>
      {sent ? "Tandai belum" : "Tandai sudah dihubungi"}
    </button>
  );
}
