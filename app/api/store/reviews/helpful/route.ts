import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { helpfulResponse } from "@/lib/store/reviews-http";

/** Tombol "Membantu" di ulasan. */
export async function POST(req: Request) {
  await connection();
  return helpfulResponse(req, db());
}
