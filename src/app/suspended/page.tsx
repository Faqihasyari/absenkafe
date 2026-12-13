import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { COMPANY_STATUS, ROLE, ROLE_HOME, type Role } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

type SuspendedSearchParams = Promise<{ alasan?: string }>;

export default async function SuspendedPage({
  searchParams,
}: {
  searchParams: SuspendedSearchParams;
}) {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    redirect("/login");
  }

  if (session.user.role === ROLE.SUPER_ADMIN) {
    redirect(ROLE_HOME.SUPER_ADMIN);
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      isActive: true,
      company: {
        select: { status: true },
      },
    },
  });

  if (
    dbUser &&
    dbUser.isActive &&
    dbUser.company?.status === COMPANY_STATUS.ACTIVE
  ) {
    redirect(ROLE_HOME[session.user.role as Role] ?? "/login");
  }

  const params = await searchParams;
  const isAccountInactive =
    (dbUser !== null && !dbUser.isActive) || params.alasan === "akun";

  const message = isAccountInactive
    ? "Akun Anda tidak aktif. Silakan hubungi atasan Anda."
    : "Akses bisnis Anda sedang ditangguhkan. Silakan hubungi pengelola AbsenKafe.";

  return (
    <main className="flex min-h-dvh items-center justify-center bg-stone-50 px-4 py-8">
      <Card className="w-full max-w-md border-stone-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl text-stone-900">
            Akses Dihentikan
          </CardTitle>
          <CardDescription>
            Anda tidak dapat melanjutkan ke dalam aplikasi saat ini.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <ShieldAlert className="size-4" aria-hidden="true" />
            <AlertTitle>Pemberitahuan</AlertTitle>
            <AlertDescription>{message}</AlertDescription>
          </Alert>
          <div className="flex justify-end">
            <LogoutButton className="min-h-11 w-full sm:w-auto" />
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
