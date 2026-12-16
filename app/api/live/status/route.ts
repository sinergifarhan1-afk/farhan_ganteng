import { liveCtx } from "@/lib/live/deps";
import { getStatus } from "@/lib/live/http";

export async function GET(req: Request) {
  return getStatus(req, liveCtx());
}
