import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";
import { ROLE, ROLE_HOME, type Role } from "@/lib/constants";

const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    if (user?.role && ROLE_HOME[user.role as Role]) {
      return NextResponse.redirect(
        new URL(ROLE_HOME[user.role as Role], req.url)
      );
    }
    return NextResponse.next();
  }

  if (pathname === "/suspended" || pathname.startsWith("/suspended/")) {
    if (!user) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
    return NextResponse.next();
  }

  const isSuperAdminRoute =
    pathname === "/super-admin" || pathname.startsWith("/super-admin/");
  const isDashboardRoute =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isKaryawanRoute =
    pathname === "/karyawan" || pathname.startsWith("/karyawan/");

  if (isSuperAdminRoute || isDashboardRoute || isKaryawanRoute) {
    if (!user) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    const home = ROLE_HOME[user.role as Role] ?? "/login";

    if (isSuperAdminRoute && user.role !== ROLE.SUPER_ADMIN) {
      return NextResponse.redirect(new URL(home, req.url));
    }
    if (isDashboardRoute && user.role !== ROLE.OWNER) {
      return NextResponse.redirect(new URL(home, req.url));
    }
    if (isKaryawanRoute && user.role !== ROLE.EMPLOYEE) {
      return NextResponse.redirect(new URL(home, req.url));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next/|api/|slip/|api$|slip$|favicon\\.ico|sitemap\\.xml|robots\\.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
