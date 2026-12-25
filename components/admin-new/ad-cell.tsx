import { adSource } from "@/lib/checkout/ad-source";
import { accountLabel, accountOf, nameOr, type AdInfo } from "@/lib/checkout/ad-names";

/** Sumber iklan satu order / calon pembeli: platform, akun iklan, campaign (C), ad set (S), ad (A). */
export function AdCell({ utm, names }: { utm: Record<string, string> | null; names: Map<string, AdInfo> }) {
  const ad = adSource(utm);
  const acc = accountOf(names, utm);
  const px = utm?.rg_px;
  if (!ad) return <span className="text-zinc-500">Organik / langsung</span>;
  return (
    <div className="space-y-0.5 break-all">
      <div className="font-medium">{ad.platform}</div>
      {acc ? <div><span className="text-zinc-500">Akun:</span> {accountLabel(acc)}</div> : px && <div><span className="text-zinc-500">Pixel:</span> {px}</div>}
      <div><span className="text-zinc-500">C:</span> {nameOr(names, ad.campaign)}</div>
      <div><span className="text-zinc-500">S:</span> {nameOr(names, ad.adset)}</div>
      <div><span className="text-zinc-500">A:</span> {nameOr(names, ad.ad)}</div>
    </div>
  );
}

/** Sumber versi pendek untuk kolom tabel: platform + akun iklan. */
export function AdSource({ utm, names }: { utm: Record<string, string> | null; names: Map<string, AdInfo> }) {
  const ad = adSource(utm);
  if (!ad) return <span className="text-zinc-500">Organik</span>;
  const acc = accountOf(names, utm);
  return <div className="text-[13px] leading-tight"><div>{ad.platform}</div><div className="max-w-40 truncate text-xs text-zinc-500">{acc ? accountLabel(acc) : utm?.rg_px ? `Pixel ${utm.rg_px}` : "-"}</div></div>;
}
