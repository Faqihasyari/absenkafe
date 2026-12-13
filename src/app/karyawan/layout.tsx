import type { ReactNode } from "react";
import { KaryawanShell } from "@/components/karyawan/karyawan-shell";
import { ROLE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function KaryawanLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await requireRole([ROLE.EMPLOYEE]);

  const company = await prisma.company.findUnique({
    where: { id: ctx.companyId! },
    select: { name: true },
  });

  return (
    <KaryawanShell
      companyName={company?.name ?? "AbsenKafe"}
      userName={ctx.name}
    >
      {children}
    </KaryawanShell>
  );
}
