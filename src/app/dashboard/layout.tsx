import type { ReactNode } from "react";
import { ROLE } from "@/lib/constants";
import { requireRole } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole([ROLE.OWNER]);
  return <>{children}</>;
}
