import { unzipSync, strFromU8 } from "fflate";
import { XMLParser } from "fast-xml-parser";

export class XlsxError extends Error {}

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", textNodeName: "#text", parseTagValue: false, trimValues: false, htmlEntities: true, isArray: (n) => ["si", "r", "row", "c", "sheet", "Relationship", "t"].includes(n) });

const arr = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function text(node: unknown): string {
  if (node === undefined || node === null) return "";
  if (typeof node !== "object") return String(node);
  const n = node as Record<string, unknown>;
  let s = "";
  for (const t of arr(n.t as unknown)) s += typeof t === "object" && t ? String((t as Record<string, unknown>)["#text"] ?? "") : String(t ?? "");
  for (const r of arr(n.r as unknown)) s += text(r);
  return s;
}

function colIndex(ref: string): number {
  const letters = ref.replace(/\d+/g, "");
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/**
 * Pembaca .xlsx minimal (sheet pertama saja). Port dari RGT_Xlsx / XlsxReader.php.
 * Hasil: baris (0 = baris 1) -> kolom (0 = A) -> nilai.
 */
export function readXlsxRows(data: Uint8Array): string[][] {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(data);
  } catch {
    throw new XlsxError("File bukan Excel (.xlsx) yang valid.");
  }
  const read = (p: string) => (files[p] ? strFromU8(files[p]) : null);

  const strings: string[] = [];
  const ss = read("xl/sharedStrings.xml");
  if (ss) for (const si of arr(parser.parse(ss)?.sst?.si)) strings.push(text(si));

  let sheetPath = "xl/worksheets/sheet1.xml";
  const wb = read("xl/workbook.xml");
  const rels = read("xl/_rels/workbook.xml.rels");
  if (wb && rels) {
    const first = arr(parser.parse(wb)?.workbook?.sheets?.sheet)[0] as Record<string, string> | undefined;
    const rid = first?.["@r:id"];
    const rel = arr(parser.parse(rels)?.Relationships?.Relationship).find((r) => (r as Record<string, string>)["@Id"] === rid) as Record<string, string> | undefined;
    if (rel) {
      const t = rel["@Target"].replace(/^\//, "");
      sheetPath = t.startsWith("xl/") ? t : `xl/${t}`;
    }
  }
  const xml = read(sheetPath);
  if (!xml) throw new XlsxError("Sheet tidak bisa dibaca.");

  const rows: string[][] = [];
  for (const row of arr(parser.parse(xml)?.worksheet?.sheetData?.row)) {
    const r = row as Record<string, unknown>;
    const cells: string[] = [];
    for (const c of arr(r.c as unknown) as Record<string, unknown>[]) {
      const type = String(c["@t"] ?? "");
      let v: string;
      if (type === "s") v = strings[Number(text(c.v))] ?? "";
      else if (type === "inlineStr") v = text(c.is);
      else v = c.v === undefined ? "" : text(c.v);
      cells[colIndex(String(c["@r"]))] = v;
    }
    rows[Number(r["@r"]) - 1] = Array.from(cells, (x) => x ?? "");
  }
  return Array.from(rows, (x) => x ?? []);
}
