import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { chatMessages } from "@/lib/chat/http";
import { currentStore } from "@/lib/store/site";

export async function GET(req: Request) {
  await connection();
  return chatMessages(req, { db: db(), site: currentStore().id });
}
