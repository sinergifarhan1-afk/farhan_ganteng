import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminGate } from "@/lib/admin/auth";

/**
 * Segarkan sesi Supabase admin sebelum halaman /admin dirender (agar admin tidak keluar sendiri setiap
 * token habis), lalu tolak semua /admin/* selain login bila bukan admin. Layout, halaman, dan aksi tetap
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
  if (adminGate(request.nextUrl.pathname, data.user?.email, process.env.ADMIN_EMAILS) === "login") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
