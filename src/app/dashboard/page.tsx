import {
  ArrowRight,
  Building2,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  Clock,
  FileSpreadsheet,
  MapPin,
  Timer,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { OVERTIME_STATUS, REQUEST_STATUS, ROLE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const SHORTCUTS = [
  {
    title: "Cabang",
    description: "Atur lokasi outlet, koordinat GPS, dan radius absensi.",
    href: "/dashboard/cabang",
    icon: MapPin,
  },
  {
    title: "Karyawan",
    description: "Kelola akun karyawan, cabang utama, gaji, dan tunjangan.",
    href: "/dashboard/karyawan",
    icon: Users,
  },
  {
    title: "Master Shift",
    description: "Buat jam kerja termasuk shift malam lintas hari.",
    href: "/dashboard/shift",
    icon: Clock,
  },
  {
    title: "Jadwal Mingguan",
    description: "Susun roster shift mingguan per karyawan dan cabang.",
    href: "/dashboard/jadwal",
    icon: CalendarRange,
  },
  {
    title: "Rekap Absensi",
    description: "Pantau jam masuk/pulang, keterlambatan, dan foto audit.",
    href: "/dashboard/absensi",
    icon: CheckSquare,
  },
  {
    title: "Persetujuan Izin",
    description: "Tinjau pengajuan sakit, izin, dan cuti beserta foto bukti.",
    href: "/dashboard/izin",
    icon: CalendarDays,
  },
  {
    title: "Persetujuan Lembur",
    description: "Setujui atau tolak lembur karyawan sebelum hitung payroll.",
    href: "/dashboard/lembur",
    icon: Timer,
  },
  {
    title: "Payroll & Slip Gaji",
    description: "Hitung gaji, komponen manual, finalisasi, dan kirim ke WA.",
    href: "/dashboard/payroll",
    icon: FileSpreadsheet,
  },
  {
    title: "Profil Bisnis",
    description: "Perbarui nama bisnis yang tampil pada slip gaji.",
    href: "/dashboard/profil",
    icon: Building2,
  },
];

export default async function DashboardHomePage() {
  const ctx = await requireRole([ROLE.OWNER]);
  const companyId = ctx.companyId!;

  const [
    branchCount,
    activeEmployeeCount,
    shiftCount,
    pendingLeaveCount,
    pendingOvertimeCount,
  ] = await Promise.all([
    prisma.branch.count({ where: { companyId } }),
    prisma.user.count({
      where: { companyId, role: ROLE.EMPLOYEE, isActive: true },
    }),
    prisma.shift.count({ where: { companyId } }),
    prisma.leaveRequest.count({
      where: { companyId, status: REQUEST_STATUS.PENDING },
    }),
    prisma.attendance.count({
      where: { companyId, overtimeStatus: OVERTIME_STATUS.PENDING },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Beranda Owner
        </h1>
        <p className="text-sm text-stone-600">
          Selamat datang, <span className="font-medium">{ctx.name}</span>.
          Pantau operasional harian, persetujuan, dan penggajian bisnis Anda.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="border-stone-200 transition-shadow duration-200 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription>Total Cabang</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums">
              {branchCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-stone-200 transition-shadow duration-200 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription>Karyawan Aktif</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums">
              {activeEmployeeCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-stone-200 transition-shadow duration-200 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription>Master Shift</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums">
              {shiftCount}
            </CardTitle>
          </CardHeader>
        </Card>

        <Link href="/dashboard/izin" className="group block">
          <Card className="h-full border-stone-200 transition-all duration-150 group-hover:border-amber-300 group-hover:shadow-md">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Izin Menunggu</CardDescription>
                {pendingLeaveCount > 0 ? (
                  <Badge className="bg-amber-100 text-amber-900">Perlu Aksi</Badge>
                ) : null}
              </div>
              <CardTitle className="text-3xl font-bold text-amber-800 tabular-nums">
                {pendingLeaveCount}
              </CardTitle>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/dashboard/lembur" className="group block">
          <Card className="h-full border-stone-200 transition-all duration-150 group-hover:border-amber-300 group-hover:shadow-md">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardDescription>Lembur Menunggu</CardDescription>
                {pendingOvertimeCount > 0 ? (
                  <Badge className="bg-amber-100 text-amber-900">Perlu Aksi</Badge>
                ) : null}
              </div>
              <CardTitle className="text-3xl font-bold text-amber-800 tabular-nums">
                {pendingOvertimeCount}
              </CardTitle>
            </CardHeader>
          </Card>
        </Link>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-stone-900">
          Pintasan Menu
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="group block">
                <Card className="h-full border-stone-200 transition-all duration-150 group-hover:border-stone-300 group-hover:shadow-md group-active:scale-[0.99]">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-stone-100 text-stone-700 transition-colors group-hover:bg-stone-900 group-hover:text-white">
                        <Icon className="size-4" aria-hidden="true" />
                      </div>
                      <ArrowRight
                        className="size-4 text-stone-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-stone-700"
                        aria-hidden="true"
                      />
                    </div>
                    <CardTitle className="pt-2 text-base">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-stone-600">{item.description}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
