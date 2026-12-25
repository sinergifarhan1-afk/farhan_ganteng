import { MenuList } from "@/components/admin-new/nav";
import { requireAdmin } from "@/lib/admin/session";
import { ROLE_LABEL } from "@/lib/admin/roles";
import { currentStore } from "@/lib/store/site";

export default async function MenuPage() {
  const { email, role } = await requireAdmin();
  return (
    <>
      <div><h1 className="h1">Semua menu</h1><p className="sub">Masuk sebagai {email} ({ROLE_LABEL[role]}).</p></div>
      <MenuList role={role} popups={!!currentStore().popups} journeys={!!currentStore().journeys} />
    </>
  );
}
