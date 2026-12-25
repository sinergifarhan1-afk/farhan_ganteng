import { notFound } from "next/navigation";
import { connection } from "next/server";
import NewPage from "@/components/admin-new/pages/menu";
import { currentStore } from "@/lib/store/site";

/** Halaman "Lainnya" di menu bawah HP; hanya ada di desain admin baru. */
export default async function MenuPage() {
  await connection();
  if (!currentStore().newAdmin) notFound();
  return <NewPage />;
}
