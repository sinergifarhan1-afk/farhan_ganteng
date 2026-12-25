"use client";
import { useRouter } from "next/navigation";
import { setLeadContactedAction } from "@/app/admin/actions";
import { useAction } from "./ui";

const PILL: Record<string, [string, string]> = {
  open: ["Belum beli", "bg-amber-50 text-amber-800"],
  contacted: ["Sudah dihubungi", "bg-blue-50 text-blue-800"],
  ordered: ["Jadi beli", "bg-green-50 text-green-800"],
};

export function LeadPill({ status }: { status: string }) {
  const [label, cls] = PILL[status] ?? [status, "bg-zinc-100 text-zinc-700"];
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${cls}`}>{label}</span>;
}

export function LeadContactButton({ id, contacted }: { id: number; contacted: boolean }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  return (
    <div>
      <button type="button" className="btn-2 whitespace-nowrap text-xs" disabled={pending}
        onClick={() => exec(() => setLeadContactedAction(id, !contacted), () => router.refresh())}>
        {contacted ? "Tandai belum dihubungi" : "Tandai sudah dihubungi"}
      </button>
      {msg && !msg.ok && <p role="alert" className="mt-1 text-xs text-red-700">{msg.text}</p>}
    </div>
  );
}
