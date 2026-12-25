"use client";
import { useState, useTransition } from "react";
import { uploadImageAction, type Result } from "@/app/admin/actions";

export const media = (path: string) =>
  /^https?:\/\//.test(path) ? path : `${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "")}/storage/v1/object/public/public-media/${path}`;

/** Jalankan server action, simpan pesan hasilnya. */
export function useAction() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  function exec<T>(fn: () => Promise<Result<T>>, onOk?: (data: T | undefined) => void) {
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setMsg({ ok: true, text: r.message ?? (typeof r.data === "string" ? r.data : "Tersimpan.") });
        onOk?.(r.data);
      } else setMsg({ ok: false, text: r.error });
    });
  }
  return { pending, msg, setMsg, exec };
}

export function Notice({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return (
    <p role={msg.ok ? "status" : "alert"} className={`rounded-md px-3 py-2 text-sm ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
      {msg.text}
    </p>
  );
}

/** Unggah gambar ke Storage; mengembalikan path lewat onUploaded. */
export function ImageUpload({ folder, onUploaded, label = "Unggah gambar", multiple = false }: { folder: string; onUploaded: (path: string) => void; label?: string; multiple?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div>
      <label className="btn-2 cursor-pointer">
        {busy ? "Mengunggah…" : label}
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} className="sr-only" disabled={busy}
          onChange={async (e) => {
            const list = [...(e.target.files ?? [])];
            e.target.value = "";
            setBusy(true);
            setError("");
            for (const file of list) {
              const fd = new FormData();
              fd.set("file", file);
              fd.set("folder", folder);
              const r = await uploadImageAction(fd);
              if (r.ok && r.data) onUploaded(r.data);
              else if (!r.ok) setError(r.error);
            }
            setBusy(false);
          }} />
      </label>
      {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

export function Thumb({ path, onRemove, alt = "" }: { path: string; onRemove?: () => void; alt?: string }) {
  return (
    <div className="relative h-24 w-24 overflow-hidden rounded-md border border-zinc-200 bg-zinc-50">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={media(path)} alt={alt} className="h-full w-full object-cover" />
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label="Hapus gambar" className="absolute right-1 top-1 rounded bg-white/90 px-1.5 text-xs text-red-700">✕</button>
      )}
    </div>
  );
}

export const slugify = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
