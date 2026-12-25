"use client";
import { useRouter } from "next/navigation";
import { setLeadContactedAction } from "@/app/admin/actions";
import { useAction } from "./ui";

const PILL: Record<string, [string, string]> = {
  open: ["Belum dihubungi", "b-warn"],
  contacted: ["Sudah dihubungi", "b-info"],
  ordered: ["Jadi beli", "b-ok"],
};

export function LeadPill({ status }: { status: string }) {
  const [label, cls] = PILL[status] ?? [status, "b-mute"];
  return <span className={`badge ${cls}`}>{label}</span>;
}

export function LeadContactButton({ id, contacted }: { id: number; contacted: boolean }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  return (
    <div>
      <button type="button" className="btn-2 w-full" disabled={pending}
        onClick={() => exec(() => setLeadContactedAction(id, !contacted), () => router.refresh())}>
        {contacted ? "Tandai belum dihubungi" : "Tandai sudah dihubungi"}
      </button>
      {msg && !msg.ok && <p role="alert" className="mt-1 text-xs text-red-700">{msg.text}</p>}
    </div>
  );
}
