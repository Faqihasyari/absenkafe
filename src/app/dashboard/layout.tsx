import type { ReactNode } from "react";
import { OwnerShell } from "@/components/dashboard/owner-shell";
import { ROLE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await requireRole([ROLE.OWNER]);

  const company = await prisma.company.findUnique({
    where: { id: ctx.companyId! },
    select: { name: true },
  });

  return (
    <OwnerShell
      companyName={company?.name ?? "Bisnis Saya"}
      userName={ctx.name}
    >
      {children}
    </OwnerShell>
  );
}
