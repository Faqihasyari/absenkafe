import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  OPEN_ATTENDANCE_WINDOW_HOURS,
  OVERTIME_STATUS_LABEL,
  ROLE,
  type OvertimeStatus,
} from "@/lib/constants";
import { formatDateId, formatTimeWib, toWorkDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function KaryawanHomePage() {
  const ctx = await requireRole([ROLE.EMPLOYEE]);
  const companyId = ctx.companyId!;

  const now = new Date();
  const todayWorkDate = toWorkDate(now);
  const windowStart = new Date(
    now.getTime() - OPEN_ATTENDANCE_WINDOW_HOURS * 60 * 60 * 1000
  );

  const [openAttendance, todayAttendance, todaySchedule, userWithBranch] =
    await Promise.all([
      prisma.attendance.findFirst({
        where: {
          companyId,
          userId: ctx.userId,
          clockOutAt: null,
          clockInAt: { gte: windowStart },
        },
        orderBy: { clockInAt: "desc" },
        include: {
          branch: { select: { name: true } },
          shiftSchedule: {
            include: {
              shift: {
                select: {
                  name: true,
                  startTime: true,
                  endTime: true,
                  isOvernight: true,
                },
              },
            },
          },
        },
      }),
      prisma.attendance.findFirst({
        where: {
          companyId,
          userId: ctx.userId,
          workDate: todayWorkDate,
        },
        include: {
          branch: { select: { name: true } },
        },
      }),
      prisma.shiftSchedule.findFirst({
        where: {
          companyId,
          userId: ctx.userId,
          workDate: todayWorkDate,
        },
        include: {
          shift: {
            select: {
              name: true,
              startTime: true,
              endTime: true,
              isOvernight: true,
            },
          },
          branch: { select: { name: true } },
        },
      }),
      prisma.user.findFirst({
        where: { id: ctx.userId, companyId },
        select: {
          branch: { select: { name: true } },
        },
      }),
    ]);

  const targetBranchName =
    todaySchedule?.branch.name ?? userWithBranch?.branch?.name ?? null;

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <p className="text-xs font-medium text-stone-500">
          {formatDateId(todayWorkDate)}
        </p>
        <h1 className="text-xl font-bold tracking-tight text-stone-900">
          Beranda Absensi
        </h1>
      </div>

      {!openAttendance && !todayAttendance && !targetBranchName ? (
        <Alert variant="destructive">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>
            Anda belum ditetapkan ke cabang. Hubungi Owner sebelum melakukan
            absensi.
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="border-stone-200 shadow-xs">
        <CardHeader className="pb-3">
          <CardDescription>Jadwal Hari Ini</CardDescription>
          <CardTitle className="text-lg">
            {todaySchedule
              ? `${todaySchedule.shift.name} (${todaySchedule.shift.startTime} - ${todaySchedule.shift.endTime} WIB)`
              : "Tanpa Jadwal Khusus"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-stone-600">
          <div className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-stone-400" aria-hidden="true" />
            <span>Cabang: {targetBranchName ?? "Belum ditetapkan"}</span>
          </div>
          {todaySchedule?.shift.isOvernight ? (
            <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">
              Shift Lintas Hari
            </Badge>
          ) : null}
        </CardContent>
      </Card>

      {openAttendance ? (
        <Card className="border-amber-200 bg-amber-50/50 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base text-stone-900">
                Sedang Bertugas
              </CardTitle>
              <Badge className="bg-amber-800 text-white">Aktif</Badge>
            </div>
            <CardDescription>
              Absen masuk tanggal {formatDateId(openAttendance.workDate)} pukul{" "}
              {formatTimeWib(openAttendance.clockInAt)} WIB di{" "}
              {openAttendance.branch.name}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {openAttendance.lateMinutes > 0 ? (
              <p className="text-xs font-medium text-amber-900">
                Terlambat {openAttendance.lateMinutes} menit.
              </p>
            ) : null}
            <Button
              asChild
              className="h-12 w-full text-base transition-all duration-150 active:scale-[0.98]"
            >
              <Link href="/karyawan/absen">
                <Camera className="mr-2 size-5" aria-hidden="true" />
                Absen Pulang
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : todayAttendance ? (
        <Card className="border-emerald-200 bg-emerald-50/40 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base text-emerald-900">
                <CheckCircle2 className="size-5 text-emerald-700" aria-hidden="true" />
                Absensi Hari Ini Selesai
              </CardTitle>
            </div>
            <CardDescription>
              Cabang {todayAttendance.branch.name}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-stone-700">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-stone-500">
                <Clock className="size-4" aria-hidden="true" />
                Jam Masuk
              </span>
              <span className="font-mono font-medium">
                {formatTimeWib(todayAttendance.clockInAt)} WIB
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-stone-500">
                <Clock className="size-4" aria-hidden="true" />
                Jam Pulang
              </span>
              <span className="font-mono font-medium">
                {todayAttendance.clockOutAt
                  ? `${formatTimeWib(todayAttendance.clockOutAt)} WIB`
                  : "-"}
              </span>
            </div>
            {todayAttendance.lateMinutes > 0 ? (
              <div className="flex items-center justify-between text-rose-700">
                <span>Keterlambatan</span>
                <span className="font-medium">
                  {todayAttendance.lateMinutes} menit
                </span>
              </div>
            ) : null}
            {todayAttendance.overtimeMinutes > 0 ? (
              <div className="flex items-center justify-between">
                <span className="text-stone-500">
                  Lembur ({todayAttendance.overtimeMinutes} menit)
                </span>
                <Badge variant="secondary">
                  {OVERTIME_STATUS_LABEL[
                    todayAttendance.overtimeStatus as OvertimeStatus
                  ] ?? todayAttendance.overtimeStatus}
                </Badge>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-stone-200 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Siap Absen Masuk?</CardTitle>
            <CardDescription>
              Pastikan Anda berada di dalam radius cabang dan izinkan akses
              kamera serta GPS.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {targetBranchName ? (
              <Button
                asChild
                className="h-12 w-full text-base transition-all duration-150 active:scale-[0.98]"
              >
                <Link href="/karyawan/absen">
                  <Camera className="mr-2 size-5" aria-hidden="true" />
                  Absen Masuk
                </Link>
              </Button>
            ) : (
              <Button disabled className="h-12 w-full text-base">
                <Camera className="mr-2 size-5" aria-hidden="true" />
                Absen Masuk
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
