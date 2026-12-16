import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { midtransNotify } from "@/lib/checkout/http";

export async function POST(req: Request) {
  await connection();
  return midtransNotify(req, httpCtx());
}
