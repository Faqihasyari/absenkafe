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

/**
 * Guard otorisasi Lapis 2 & 3 untuk Server Component dan Server Action.
 * Memverifikasi sesi, peran, status akun, dan status tenant secara langsung ke database.
 */
export async function requireRole(
  allowedRoles: readonly Role[]
): Promise<SessionContext> {
  const session = await auth();

  if (!session?.user?.id || !session.user.role) {
    redirect("/login");
  }

  if (!allowedRoles.includes(session.user.role)) {
    redirect(ROLE_HOME[session.user.role] ?? "/login");
  }

  if (session.user.role === ROLE.SUPER_ADMIN) {
    return {
      userId: session.user.id,
      role: ROLE.SUPER_ADMIN,
      companyId: null,
      name: session.user.name ?? "Super Admin",
    };
  }

  if (!session.user.companyId) {
    redirect("/login");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      role: true,
      isActive: true,
      companyId: true,
      company: {
        select: {
          status: true,
        },
      },
    },
  });

  if (!dbUser || !dbUser.companyId) {
    redirect("/login");
  }

  if (!dbUser.isActive) {
    redirect("/suspended?alasan=akun");
  }

  if (!dbUser.company || dbUser.company.status !== COMPANY_STATUS.ACTIVE) {
    redirect("/suspended?alasan=tenant");
  }

  return {
    userId: dbUser.id,
    role: dbUser.role as Role,
    companyId: dbUser.companyId,
    name: dbUser.name,
  };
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
  const session = await auth();

  if (!session?.user?.id || !session.user.role) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Sesi tidak ditemukan. Silakan masuk kembali." },
        { status: 401 }
      ),
    };
  }

  if (!allowedRoles.includes(session.user.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Anda tidak memiliki izin untuk mengakses fitur ini." },
        { status: 403 }
      ),
    };
  }

  if (session.user.role === ROLE.SUPER_ADMIN) {
    return {
      ok: true,
      session: {
        userId: session.user.id,
        role: ROLE.SUPER_ADMIN,
        companyId: null,
        name: session.user.name ?? "Super Admin",
      },
    };
  }

  if (!session.user.companyId) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Sesi tidak valid. Silakan masuk kembali." },
        { status: 401 }
      ),
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      role: true,
      isActive: true,
      companyId: true,
      company: {
        select: {
          status: true,
        },
      },
    },
  });

  if (!dbUser || !dbUser.companyId) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Sesi tidak valid. Silakan masuk kembali." },
        { status: 401 }
      ),
    };
  }

  if (!dbUser.isActive) {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Akun Anda tidak aktif. Silakan hubungi atasan Anda." },
        { status: 403 }
      ),
    };
  }

  if (!dbUser.company || dbUser.company.status !== COMPANY_STATUS.ACTIVE) {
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

  return {
    ok: true,
    session: {
      userId: dbUser.id,
      role: dbUser.role as Role,
      companyId: dbUser.companyId,
      name: dbUser.name,
    },
  };
}
