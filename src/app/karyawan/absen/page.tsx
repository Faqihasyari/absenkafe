import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { AttendanceCamera } from "@/components/karyawan/attendance-camera";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { OPEN_ATTENDANCE_WINDOW_HOURS, ROLE } from "@/lib/constants";
import { toWorkDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function KaryawanAbsenPage() {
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
          branch: {
            select: {
              name: true,
              address: true,
              latitude: true,
              longitude: true,
              radiusMeters: true,
            },
          },
          shiftSchedule: {
            include: {
              shift: {
                select: { name: true, startTime: true, endTime: true },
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
        select: { id: true, clockOutAt: true },
      }),
      prisma.shiftSchedule.findFirst({
        where: {
          companyId,
          userId: ctx.userId,
          workDate: todayWorkDate,
        },
        include: {
          branch: {
            select: {
              name: true,
              address: true,
              latitude: true,
              longitude: true,
              radiusMeters: true,
            },
          },
          shift: {
            select: { name: true, startTime: true, endTime: true },
          },
        },
      }),
      prisma.user.findFirst({
        where: { id: ctx.userId, companyId },
        select: {
          branch: {
            select: {
              name: true,
              address: true,
              latitude: true,
              longitude: true,
              radiusMeters: true,
            },
          },
        },
      }),
    ]);

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-stone-600">
        <Link href="/karyawan">
          <ArrowLeft className="mr-1.5 size-4" aria-hidden="true" />
          Kembali ke Beranda
        </Link>
      </Button>

      {openAttendance ? (
        <AttendanceCamera
          mode="CLOCK_OUT"
          branch={openAttendance.branch}
          shiftLabel={
            openAttendance.shiftSchedule?.shift
              ? `${openAttendance.shiftSchedule.shift.name} (${openAttendance.shiftSchedule.shift.startTime}-${openAttendance.shiftSchedule.shift.endTime})`
              : null
          }
        />
      ) : todayAttendance ? (
        <Card className="border-emerald-200 bg-emerald-50/40 shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-emerald-900">
              <CheckCircle2 className="size-5 text-emerald-700" aria-hidden="true" />
              Absensi Hari Ini Selesai
            </CardTitle>
            <CardDescription>
              Anda sudah menyelesaikan absen masuk dan absen pulang hari ini.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="h-11 w-full">
              <Link href="/karyawan/riwayat">Lihat Riwayat Absensi</Link>
            </Button>
          </CardContent>
        </Card>
      ) : todaySchedule?.branch || userWithBranch?.branch ? (
        <AttendanceCamera
          mode="CLOCK_IN"
          branch={(todaySchedule?.branch ?? userWithBranch?.branch)!}
          shiftLabel={
            todaySchedule?.shift
              ? `${todaySchedule.shift.name} (${todaySchedule.shift.startTime}-${todaySchedule.shift.endTime})`
              : null
          }
        />
      ) : (
        <Alert variant="destructive">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>
            Anda belum ditetapkan ke cabang. Hubungi Owner.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
