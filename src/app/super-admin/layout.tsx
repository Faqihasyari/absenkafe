import type { ReactNode } from "react";
import { SuperAdminShell } from "@/components/super-admin/super-admin-shell";
import { ROLE } from "@/lib/constants";
import { requireRole } from "@/lib/session";

export default async function SuperAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await requireRole([ROLE.SUPER_ADMIN]);

  return <SuperAdminShell userName={ctx.name}>{children}</SuperAdminShell>;
}
