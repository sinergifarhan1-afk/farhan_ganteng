"use client";
import { useRouter } from "next/navigation";
import { finishTaskAction } from "@/app/admin/journey-actions";
import { Notice, useAction } from "./ui";

export function TaskDone({ id, name }: { id: number; name: string }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  return (
    <>
      <button type="button" className="btn-2 btn-sm" disabled={pending} aria-label={`Tandai tugas ${name} selesai`} onClick={() => exec(() => finishTaskAction(id), () => router.refresh())}>Tandai selesai</button>
      {msg && !msg.ok && <Notice msg={msg} />}
    </>
  );
}
