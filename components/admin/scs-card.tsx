"use client";
import { useRouter } from "next/navigation";
import { sendScsAction } from "@/app/admin/actions";
import type { ScsState } from "@/lib/scs/push";
import { Notice, useAction } from "./ui";

const LABEL: Record<ScsState, string> = {
  sending: "Sedang dikirim", sent: "Terkirim ke SCS", retry: "Gagal, akan dikirim ulang otomatis", rejected: "Ditolak SCS, perlu dicek", failed: "Gagal, perlu dikirim ulang",
};

export function ScsCard({ id, state, info, canSend }: { id: number; state: ScsState | null; info: string; canSend: boolean }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  return (
    <div className="mt-4 space-y-2 border-t border-zinc-200 pt-4 text-sm">
      <p className="font-semibold">SCS</p>
      <p className={state && state !== "sent" && state !== "sending" ? "text-red-700" : "text-zinc-600"}>{state ? LABEL[state] : "Belum dikirim"}</p>
      {info && <p className="break-words text-xs text-zinc-500">{info}</p>}
      {canSend && state !== "sent" && (
        <button type="button" className="btn-2" disabled={pending}
          onClick={() => { if (confirm("Kirim order ini ke SCS? Pastikan belum diinput manual di SCS supaya tidak dobel.")) exec(() => sendScsAction(id), () => router.refresh()); }}>
          {pending ? "Mengirim…" : state ? "Kirim ulang ke SCS" : "Kirim ke SCS"}
        </button>
      )}
      <Notice msg={msg} />
    </div>
  );
}
