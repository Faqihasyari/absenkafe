import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  COMPANY_STATUS,
  ROLE,
  ROLE_HOME,
  type Role,
} from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export interface SessionContext {
  userId: string;
  role: Role;
  companyId: string | null;
  name: string;
}

type VerifiedSessionResult =
  | { ok: true; ctx: SessionContext }
  | { ok: false; reason: "UNAUTHENTICATED" | "FORBIDDEN" | "INACTIVE" | "SUSPENDED"; redirectRole?: Role };

async function verifySessionAgainstDb(
  allowedRoles: readonly Role[]
): Promise<VerifiedSessionResult> {
  const session = await auth();

  if (!session?.user?.id || !session.user.role) {
    return { ok: false, reason: "UNAUTHENTICATED" };
  }

  if (!allowedRoles.includes(session.user.role)) {
    return {
      ok: false,
      reason: "FORBIDDEN",
      redirectRole: session.user.role,
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      role: true,
      isActive: true,
      sessionVersion: true,
      companyId: true,
      company: {
        select: {
          status: true,
        },
      },
    },
  });

  if (!dbUser) {
    return { ok: false, reason: "UNAUTHENTICATED" };
  }

  if (session.user.sessionVersion !== dbUser.sessionVersion) {
    return { ok: false, reason: "UNAUTHENTICATED" };
  }

  const dbRole = dbUser.role as Role;
  if (!allowedRoles.includes(dbRole)) {
    return { ok: false, reason: "FORBIDDEN", redirectRole: dbRole };
  }

  if (!dbUser.isActive) {
    return { ok: false, reason: "INACTIVE" };
  }

  if (dbRole === ROLE.SUPER_ADMIN) {
    return {
      ok: true,
      ctx: {
        userId: dbUser.id,
        role: ROLE.SUPER_ADMIN,
        companyId: null,
        name: dbUser.name,
      },
    };
  }

  if (!dbUser.companyId) {
    return { ok: false, reason: "UNAUTHENTICATED" };
  }

  if (!dbUser.company || dbUser.company.status !== COMPANY_STATUS.ACTIVE) {
    return { ok: false, reason: "SUSPENDED" };
  }

  return {
    ok: true,
    ctx: {
      userId: dbUser.id,
      role: dbRole,
      companyId: dbUser.companyId,
      name: dbUser.name,
    },
  };
}

/**
 * Guard otorisasi Lapis 2 & 3 untuk Server Component dan Server Action.
 * Memverifikasi sesi, peran, sessionVersion, status akun, dan status tenant secara langsung ke database.
 */
export async function requireRole(
  allowedRoles: readonly Role[]
): Promise<SessionContext> {
  const result = await verifySessionAgainstDb(allowedRoles);

  if (result.ok) {
    return result.ctx;
  }

  switch (result.reason) {
    case "UNAUTHENTICATED":
      redirect("/login");
    case "FORBIDDEN":
      redirect(
        result.redirectRole
          ? ROLE_HOME[result.redirectRole] ?? "/login"
          : "/login"
      );
    case "INACTIVE":
      redirect("/suspended?alasan=akun");
    case "SUSPENDED":
      redirect("/suspended?alasan=tenant");
  }
}

/**
 * Guard otorisasi Lapis 3 untuk Route Handler API (mengembalikan 401/403 JSON).
 */
export async function requireApiRole(
  allowedRoles: readonly Role[]
): Promise<
  | { ok: true; session: SessionContext }
  | { ok: false; response: NextResponse<{ message: string }> }
> {
  const result = await verifySessionAgainstDb(allowedRoles);

  if (result.ok) {
    return { ok: true, session: result.ctx };
  }

  switch (result.reason) {
    case "UNAUTHENTICATED":
      return {
        ok: false,
        response: NextResponse.json(
          { message: "Sesi tidak ditemukan atau telah berakhir. Silakan masuk kembali." },
          { status: 401 }
        ),
      };
    case "FORBIDDEN":
      return {
        ok: false,
        response: NextResponse.json(
          { message: "Anda tidak memiliki izin untuk mengakses fitur ini." },
          { status: 403 }
        ),
      };
    case "INACTIVE":
      return {
        ok: false,
        response: NextResponse.json(
          { message: "Akun Anda tidak aktif. Silakan hubungi atasan Anda." },
          { status: 403 }
        ),
      };
    case "SUSPENDED":
      return {
        ok: false,
        response: NextResponse.json(
          {
            message:
              "Akses bisnis Anda sedang ditangguhkan. Silakan hubungi pengelola AbsenKafe.",
          },
          { status: 403 }
        ),
      };
  }
}
