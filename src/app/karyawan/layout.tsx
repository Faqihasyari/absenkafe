import type { ReactNode } from "react";
import { ROLE } from "@/lib/constants";
import { requireRole } from "@/lib/session";

export default async function KaryawanLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireRole([ROLE.EMPLOYEE]);
  return <>{children}</>;
}
