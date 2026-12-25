import NewPasswordPage from "@/components/admin-new/pages/password";
import { PasswordPage } from "@/components/admin/password-page";
import { currentStore } from "@/lib/store/site";

export default function Page() {
  return currentStore().newAdmin ? <NewPasswordPage /> : <PasswordPage />;
}
