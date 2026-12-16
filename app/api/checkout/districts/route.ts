import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { districts } from "@/lib/checkout/http";

export async function GET(req: Request) {
  await connection();
  return districts(req, httpCtx());
}
