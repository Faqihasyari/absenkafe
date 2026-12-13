import { LogoutButton } from "@/components/logout-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROLE, ROLE_LABEL } from "@/lib/constants";
import { requireRole } from "@/lib/session";

export default async function DashboardHomePage() {
  const ctx = await requireRole([ROLE.OWNER]);

  return (
    <main className="min-h-dvh bg-stone-50 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <Card className="border-stone-200 shadow-sm">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle className="text-xl">Dashboard Owner</CardTitle>
                <Badge variant="secondary">{ROLE_LABEL[ctx.role]}</Badge>
              </div>
              <CardDescription>
                Masuk sebagai <span className="font-medium">{ctx.name}</span>
              </CardDescription>
            </div>
            <LogoutButton />
          </CardHeader>
          <CardContent>
            <p className="text-sm text-stone-600">
              Fondasi autentikasi dan isolasi tenant telah aktif. Pengelolaan
              cabang, karyawan, shift, dan payroll akan tersedia pada tahap
              berikutnya.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
