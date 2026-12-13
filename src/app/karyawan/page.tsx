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

export default async function KaryawanHomePage() {
  const ctx = await requireRole([ROLE.EMPLOYEE]);

  return (
    <main className="min-h-dvh bg-stone-50 px-4 py-6">
      <div className="mx-auto max-w-md space-y-4">
        <Card className="border-stone-200 shadow-sm">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-xl">Beranda Karyawan</CardTitle>
              <Badge variant="secondary">{ROLE_LABEL[ctx.role]}</Badge>
            </div>
            <CardDescription>
              Halo, <span className="font-medium">{ctx.name}</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-stone-600">
              Fondasi autentikasi dan proteksi akses telah aktif. Fitur absensi
              kamera, jadwal, izin, dan riwayat akan tersedia pada tahap
              berikutnya.
            </p>
            <LogoutButton className="min-h-11 w-full" />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
