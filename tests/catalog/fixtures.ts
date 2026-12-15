import { readFileSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(__dirname, "../fixtures");

export const fixture = (name: string) => ({ name, data: new Uint8Array(readFileSync(path.join(dir, name))) });
export const shopeeFiles = () => ["shopee/basic.xlsx", "shopee/sales.xlsx", "shopee/media.xlsx"].map(fixture);
export const statsCsv = () => readFileSync(path.join(dir, "stats.csv"), "utf8");
