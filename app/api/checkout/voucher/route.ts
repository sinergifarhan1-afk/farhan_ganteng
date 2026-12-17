import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { voucher } from "@/lib/checkout/http";

export async function POST(req: Request) {
  await connection();
  return voucher(req, httpCtx());
}
