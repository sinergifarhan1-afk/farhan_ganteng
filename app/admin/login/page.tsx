import NewLoginPage from "@/components/admin-new/pages/login";
import { LoginPage } from "@/components/admin/login-page";
import { currentStore } from "@/lib/store/site";

export default function Page() {
  return currentStore().newAdmin ? <NewLoginPage /> : <LoginPage />;
}
