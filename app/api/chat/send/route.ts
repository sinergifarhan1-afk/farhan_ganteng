import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { chatSend } from "@/lib/chat/http";
import { currentStore } from "@/lib/store/site";

export async function POST(req: Request) {
  await connection();
  return chatSend(req, { db: db(), site: currentStore().id });
}
