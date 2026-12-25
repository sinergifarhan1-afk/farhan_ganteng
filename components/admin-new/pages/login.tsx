import { LoginForm } from "@/components/admin-new/login-form";
import { currentStore } from "@/lib/store/site";

export default function LoginPage() {
  const { label } = currentStore();
  return (
    <div className="flex min-h-dvh flex-col bg-white md:flex-row">
      <div className="relative h-60 shrink-0 bg-zinc-900 md:h-auto md:w-[43%]">
        <picture>
          <source media="(min-width: 768px)" srcSet="/login-admin/meja.jpg" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/login-admin/hp.jpg" alt="" className="foto-login absolute inset-0 h-full w-full object-cover" />
        </picture>
      </div>
      <main className="flex min-w-0 flex-1 flex-col gap-6 p-6 md:px-14 md:py-10">
        <div className="flex items-center gap-2.5 text-lg font-bold tracking-[-.02em]">
          <span aria-hidden="true" className="grid h-[34px] w-[34px] place-items-center rounded-[9px] bg-accent text-white">{label.slice(0, 1)}</span>
          {label}
        </div>
        <div className="flex flex-1 justify-center md:items-center"><LoginForm label={label} /></div>
      </main>
    </div>
  );
}
