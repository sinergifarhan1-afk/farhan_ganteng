import { mediaUrl } from "@/lib/store/media";

export const media = (path: string) => (/^https?:\/\//.test(path) ? path : mediaUrl(path));
