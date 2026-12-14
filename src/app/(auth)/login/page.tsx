import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { auth } from "@/lib/auth";
import { ROLE_HOME, type Role } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user?.id) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, sessionVersion: true },
    });

    if (dbUser && dbUser.sessionVersion === session.user.sessionVersion) {
      const home = ROLE_HOME[dbUser.role as Role];
      if (home) {
        redirect(home);
      }
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-stone-50 px-4 py-8">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-1">
          <p className="text-sm font-semibold tracking-wide text-amber-800 uppercase">
            AbsenKafe
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Masuk ke Akun
          </h1>
          <p className="text-sm text-stone-600">
            Absensi Karyawan dan Penggajian Multi-Cabang
          </p>
        </div>

        <Card className="border-stone-200 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Informasi Login</CardTitle>
            <CardDescription>
              Masukkan email dan password yang terdaftar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>

        <p className="text-center text-xs text-stone-600">
          Akun dibuat oleh pengelola bisnis atau Super Admin.
        </p>
      </div>
    </main>
  );
}
