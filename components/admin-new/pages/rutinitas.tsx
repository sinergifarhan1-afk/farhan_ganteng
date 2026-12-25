import { connection } from "next/server";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { listRoutinesWithSteps } from "@/lib/admin/routines";
import { config } from "@/lib/config";

const TIMES: Record<string, string> = config.times;

export default async function RoutinesPage() {
  await connection(); // data admin selalu dibaca saat request
  const rows = await listRoutinesWithSteps(db());
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="h1">Rutinitas</h1><p className="sub">Rangkaian produk yang tampil di tab Rutinitas dan jadi hasil kuis kulit.</p></div>
        <Link href="/admin/rutinitas/baru" className="btn">Tambah rutinitas</Link>
      </div>
      {rows.map((r) => (
        <section key={r.id} className="card" aria-labelledby={`rutinitas-${r.id}`}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id={`rutinitas-${r.id}`} className="text-[15px] font-bold"><Link className="hover:text-accent" href={`/admin/rutinitas/${r.id}`}>{r.name}</Link></h2>
              <p className="mt-0.5 max-w-[72ch] text-[13px] text-zinc-500">{r.desc ? `${r.desc} ` : ""}{r.steps} langkah.</p>
            </div>
            <Link href={`/admin/rutinitas/${r.id}`} className="btn-2 btn-sm shrink-0" aria-label={`Ubah ${r.name}`}>Ubah</Link>
          </div>
          {r.step_list.length ? (
            <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {r.step_list.map((s, i) => (
                <li key={i} className="min-w-0 rounded-[10px] bg-zinc-50 px-3 py-2.5">
                  <div className="text-xs text-zinc-500">{i + 1}. {s.step}, {(TIMES[s.time] ?? s.time).toLowerCase()}</div>
                  <div className="mt-0.5 line-clamp-2 text-[13px] font-semibold" title={s.product}>{s.product}</div>
                </li>
              ))}
            </ol>
          ) : <p className="mt-4 text-[13px] text-zinc-500">Belum ada langkah. Tekan Ubah untuk menambahkan produk.</p>}
        </section>
      ))}
      {!rows.length && <div className="card empty">Belum ada rutinitas. Tekan Tambah rutinitas untuk mengisi tab Rutinitas dan hasil kuis kulit.</div>}
    </>
  );
}
