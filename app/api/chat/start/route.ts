import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { chatStart } from "@/lib/chat/http";
import { currentStore } from "@/lib/store/site";

export async function POST(req: Request) {
  await connection();
  return chatStart(req, { db: db(), site: currentStore().id });
}
