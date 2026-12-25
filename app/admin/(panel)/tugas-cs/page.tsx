import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { TaskDone } from "@/components/admin/task-done";
import { requireAdmin } from "@/lib/admin/session";
import { waLink } from "@/lib/checkout/leads";
import { rupiah } from "@/lib/checkout/service";
import { db } from "@/lib/db/server";
import { ensureJourneyTables } from "@/lib/journey/schema";
import { openTasks } from "@/lib/journey/store";
import { currentStore } from "@/lib/store/site";

export default async function TasksPage() {
  await connection();
  await requireAdmin("orders");
  const site = currentStore();
  if (!site.journeys) notFound();
  const conn = db();
  await ensureJourneyTables(conn);
  const tasks = await openTasks(conn, site.id);
  return (
    <div className="popup-admin">
      <div><h1 className="h1">Tugas CS</h1><p className="sub">Pelanggan yang perlu dihubungi menurut journey, yang paling lama menunggu di atas. Tugas hilang sendiri begitu order dibayar atau kedaluwarsa.</p></div>
      <div className="tblbox">
        <table className="tbl stack">
          <thead><tr><th>Yang perlu dilakukan</th><th>Pelanggan</th><th>Order</th><th>Masuk</th><th><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            {tasks.map((t) => (
              <tr key={t.id}>
                <td data-l="Yang perlu dilakukan"><div className="max-w-[52ch]"><div className="font-semibold">{t.title}</div><div className="mt-0.5 text-[13px] break-words whitespace-pre-line text-zinc-600">{t.note}</div></div></td>
                <td data-l="Pelanggan"><div><div>{t.customer_name}</div><div className="text-[13px] tabular-nums text-zinc-600">{t.phone}</div></div></td>
                <td data-l="Order"><div><Link className="underline underline-offset-2" href={`/admin/order?q=${encodeURIComponent(t.order_code)}`}>{t.order_code}</Link><div className="text-[13px] tabular-nums text-zinc-600">{rupiah(t.total)}</div></div></td>
                <td data-l="Masuk" className="whitespace-nowrap tabular-nums">{new Date(t.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                <td><div className="flex flex-wrap justify-end gap-2"><a className="btn btn-sm" href={waLink(t.phone, t.note)} target="_blank" rel="noreferrer">Buka WhatsApp</a><TaskDone id={t.id} name={t.customer_name} /></div></td>
              </tr>
            ))}
            {!tasks.length && <tr><td colSpan={5} className="empty">Tidak ada pelanggan yang perlu dihubungi. Tugas baru muncul saat pelanggan sampai di langkah Tugas CS pada journey yang tayang.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
