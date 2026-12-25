import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminGate } from "@/lib/admin/auth";
import { roleOf } from "@/lib/admin/accounts";
import { homeFor } from "@/lib/admin/roles";
import { db } from "@/lib/db/server";
import { currentStore } from "@/lib/store/site";

/**
 * Segarkan sesi Supabase admin sebelum halaman /admin dirender (agar admin tidak keluar sendiri setiap
 * token habis), lalu tolak semua /admin/* selain login bila bukan admin, dan halaman di luar hak akses role. Layout, halaman, dan aksi tetap
 * memanggil requireAdmin; pengecekan di sini menutup render segmen RSC yang tidak menjalankan layout.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  const role = data.user?.email ? await roleOf(db(), data.user.email, process.env.ADMIN_EMAILS) : null;
  const gate = adminGate(request.nextUrl.pathname, role);
  if (gate !== "allow") {
    const url = request.nextUrl.clone();
    // Halaman di luar hak akses role: arahkan ke halaman awal role itu.
    url.pathname = gate === "forbidden" && role ? homeFor(role) : "/admin/login";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }
  // "/admin/menu" hanya ada di desain admin baru; di toko lain alamat itu tetap 404 sungguhan.
  if (request.nextUrl.pathname === "/admin/menu" && !currentStore().newAdmin) {
    const missing = NextResponse.rewrite(new URL("/admin/tidak-ada", request.url));
    for (const c of response.cookies.getAll()) missing.cookies.set(c);
    return missing;
  }
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
