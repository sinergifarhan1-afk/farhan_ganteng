import { ImportPanel } from "@/components/admin/import-panel";
import NewPage from "@/components/admin-new/pages/impor";
import { currentStore } from "@/lib/store/site";

export default function ImportPage() {
  if (currentStore().newAdmin) return <NewPage />;
  return <div><h1 className="h1">Impor dari Shopee</h1><ImportPanel /></div>;
}
