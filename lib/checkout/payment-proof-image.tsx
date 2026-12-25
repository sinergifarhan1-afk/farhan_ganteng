import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactNode } from "react";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { originUrl } from "@/lib/store/media";
import type { PaymentProof } from "./payment-proof";

export interface ProofStore { name: string; domain: string; /** data URI PNG; kosong = tanpa logo. */ logo?: string }

const WIDTH = 1080;
const PAD = 72;
const INNER = WIDTH - PAD * 2;
const TEXT = 24;
const LINE = 34;
const ROW_PAD = 13;
const LABEL_W = 320;
const COL = { name: 440, qty: 96, price: 190, subtotal: 210 };

const INK = "#18181b";
const MUTED = "#52525b";
const HAIR = "#e4e4e7";
const PANEL = "#f4f4f5";
const GREEN = "#166534";

/** Perkiraan lebar teks (sengaja dilebihkan) supaya baris bisa dipecah sendiri dan tinggi gambar pasti. */
const textWidth = (s: string, size: number) => [...s].reduce((n, c) => n + (/[A-Z@%&MWmw]/.test(c) ? 0.76 : 0.6), 0) * size;

export function wrap(text: string, width: number, size: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (let word of text.split(" ")) {
    if (line && textWidth(`${line} ${word}`, size) <= width) { line += ` ${word}`; continue; }
    if (line) lines.push(line);
    while (textWidth(word, size) > width) {
      let n = word.length - 1;
      while (n > 1 && textWidth(word.slice(0, n), size) > width) n--;
      lines.push(word.slice(0, n));
      word = word.slice(n);
    }
    line = word;
  }
  if (line || !lines.length) lines.push(line);
  return lines;
}

const rowHeight = (lines: number) => lines * LINE + ROW_PAD * 2 + 1;
const valueLines = (v: string) => wrap(v, INNER - LABEL_W, TEXT);
const nameLines = (v: string) => wrap(v, COL.name - 16, TEXT);

const H = { header: 96, headerGap: 40, panel: 176, section: 104, tableHead: 56, total: 84, footer: 176, sandbox: 80 };

/** Tinggi gambar mengikuti jumlah baris, supaya order dengan banyak produk tidak terpotong. */
export function proofHeight(p: PaymentProof): number {
  return PAD * 2 + (p.sandbox ? H.sandbox : 0) + H.header + H.headerGap + H.panel + H.section * 2 + H.tableHead + H.total + H.footer
    + p.payment.reduce((n, [, v]) => n + rowHeight(valueLines(v).length), 0)
    + p.items.reduce((n, it) => n + rowHeight(nameLines(it.name).length), 0)
    + p.extras.length * rowHeight(1);
}

const asset = (name: string) => readFile(join(process.cwd(), "assets/bukti-bayar", name));

/** Logo toko dari penyimpanan foto, diubah ke PNG karena next/og tidak membaca WebP. Gagal = tanpa logo. */
export async function logoPng(path: string): Promise<string> {
  if (!path || path.startsWith("/")) return "";
  try {
    const res = await fetch(/^https:\/\//.test(path) ? path : originUrl(path), { signal: AbortSignal.timeout(5_000) });
    if (!res.ok) return "";
    const png = await sharp(Buffer.from(await res.arrayBuffer())).resize(192, 192, { fit: "inside" }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return "";
  }
}

const Lines = ({ lines, width, color }: { lines: string[]; width: number; color: string }) => (
  <div style={{ display: "flex", flexDirection: "column", width, color }}>
    {lines.map((l, i) => <div key={i} style={{ display: "flex", height: LINE, whiteSpace: "nowrap" }}>{l}</div>)}
  </div>
);

const Cell = ({ width, children, color = INK, bold }: { width: number; children: ReactNode; color?: string; bold?: boolean }) => (
  <div style={{ display: "flex", justifyContent: "flex-end", width, color, fontWeight: bold ? 600 : 400, whiteSpace: "nowrap" }}>{children}</div>
);

const Row = ({ lines, children }: { lines: number; children: ReactNode }) => (
  <div style={{ display: "flex", height: rowHeight(lines), paddingTop: ROW_PAD, borderBottom: `1px solid ${HAIR}` }}>{children}</div>
);

const Section = ({ children }: { children: string }) => (
  <div style={{ display: "flex", height: H.section, paddingBottom: 14, alignItems: "flex-end", fontSize: 28, fontWeight: 600 }}>{children}</div>
);

export async function proofImage(p: PaymentProof, store: ProofStore, headers: Record<string, string> = {}): Promise<ImageResponse> {
  const [regular, semibold, midtrans] = await Promise.all([asset("Geist-Regular.ttf"), asset("Geist-SemiBold.ttf"), asset("midtrans.png")]);
  const midtransSrc = `data:image/png;base64,${midtrans.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#ffffff", padding: PAD, fontFamily: "Geist", fontSize: TEXT, lineHeight: `${LINE}px`, color: INK }}>
        {p.sandbox && (
          <div style={{ display: "flex", height: 52, marginBottom: H.sandbox - 52, alignItems: "center", justifyContent: "center", background: "#fef3c7", color: "#78350f" }}>
            UJI COBA (sandbox Midtrans), bukan pembayaran sungguhan
          </div>
        )}
        <div style={{ display: "flex", height: H.header, marginBottom: H.headerGap, justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            {store.logo && <img src={store.logo} width={88} height={88} style={{ objectFit: "contain", marginRight: 22 }} />}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 30, lineHeight: "40px", fontWeight: 600 }}>{store.name}</div>
              <div style={{ display: "flex", color: MUTED }}>{store.domain}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <div style={{ display: "flex", fontSize: 30, lineHeight: "40px", fontWeight: 600 }}>Bukti Pembayaran</div>
            <div style={{ display: "flex", color: MUTED }}>{p.code}</div>
          </div>
        </div>
        <div style={{ display: "flex", height: H.panel, padding: "0 36px", background: PANEL, borderRadius: 12, justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", color: MUTED }}>Total dibayar</div>
            <div style={{ display: "flex", fontSize: 60, lineHeight: "72px", fontWeight: 600 }}>{p.total}</div>
          </div>
          <div style={{ display: "flex", padding: "10px 28px", borderRadius: 8, background: GREEN, color: "#ffffff", fontSize: 28, lineHeight: "36px", fontWeight: 600 }}>Lunas</div>
        </div>
        <Section>Detail transaksi</Section>
        {p.payment.map(([label, value]) => {
          const lines = valueLines(value);
          return (
            <Row key={label} lines={lines.length}>
              <div style={{ display: "flex", width: LABEL_W, color: MUTED }}>{label}</div>
              <Lines lines={lines} width={INNER - LABEL_W} color={INK} />
            </Row>
          );
        })}
        <Section>Rincian pesanan</Section>
        <div style={{ display: "flex", height: H.tableHead, alignItems: "center", borderBottom: `2px solid ${INK}`, color: MUTED, fontSize: 22 }}>
          <div style={{ display: "flex", width: COL.name }}>Produk</div>
          <Cell width={COL.qty} color={MUTED}>Jumlah</Cell>
          <Cell width={COL.price} color={MUTED}>Harga</Cell>
          <Cell width={COL.subtotal} color={MUTED}>Subtotal</Cell>
        </div>
        {p.items.map((it, i) => {
          const lines = nameLines(it.name);
          return (
            <Row key={i} lines={lines.length}>
              <Lines lines={lines} width={COL.name} color={INK} />
              <Cell width={COL.qty}>{it.qty}</Cell>
              <Cell width={COL.price}>{it.price}</Cell>
              <Cell width={COL.subtotal}>{it.subtotal}</Cell>
            </Row>
          );
        })}
        {p.extras.map(([label, value]) => (
          <Row key={label} lines={1}>
            <div style={{ display: "flex", width: INNER - COL.subtotal, color: MUTED }}>{label}</div>
            <Cell width={COL.subtotal}>{value}</Cell>
          </Row>
        ))}
        <div style={{ display: "flex", height: H.total, justifyContent: "space-between", alignItems: "center", fontSize: 30, fontWeight: 600 }}>
          <div style={{ display: "flex" }}>Total</div>
          <div style={{ display: "flex" }}>{p.total}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", height: H.footer, paddingTop: 40, borderTop: `1px solid ${HAIR}` }}>
          <div style={{ display: "flex", alignItems: "center", color: MUTED }}>
            <div style={{ display: "flex", marginRight: 18 }}>Pembayaran diproses melalui</div>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={midtransSrc} width={182} height={30} />
          </div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 20, lineHeight: "30px", color: MUTED }}>
            {`Dokumen ini dibuat oleh ${store.domain} pada ${p.createdAt} dan bukan struk terbitan Midtrans. Nominal dan detail pembayaran diambil dari Midtrans; nama pembeli dan rincian pesanan dari data order toko.`}
          </div>
        </div>
      </div>
    ),
    {
      width: WIDTH, height: proofHeight(p), headers,
      fonts: [{ name: "Geist", data: regular, weight: 400, style: "normal" }, { name: "Geist", data: semibold, weight: 600, style: "normal" }],
    },
  );
}
