import {
  AlertCircle,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import {
  RosterCellDialog,
  type RosterScheduleCell,
} from "@/components/dashboard/roster-cell-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE } from "@/lib/constants";
import {
  addDaysToDateString,
  formatDateId,
  formatShortDayDateId,
  getMondayOfWeekWib,
  getWeekDates,
} from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type RosterSearchParams = Promise<{ minggu?: string }>;

export default async function RosterPage({
  searchParams,
}: {
  searchParams: RosterSearchParams;
}) {
  const ctx = await requireRole([ROLE.OWNER]);
  const companyId = ctx.companyId!;
  const params = await searchParams;

  const mondayStr = getMondayOfWeekWib(params.minggu);
  const weekDates = getWeekDates(mondayStr);
  const sundayStr = weekDates[6];
  const prevMonday = addDaysToDateString(mondayStr, -7);
  const nextMonday = addDaysToDateString(mondayStr, 7);
  const currentMonday = getMondayOfWeekWib();

  const [employees, shifts, branches, schedules, attendances] = await Promise.all([
    prisma.user.findMany({
      where: { companyId, role: ROLE.EMPLOYEE, isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        branchId: true,
        branch: { select: { name: true } },
      },
    }),
    prisma.shift.findMany({
      where: { companyId },
      orderBy: [{ startTime: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        name: true,
        startTime: true,
        endTime: true,
        isOvernight: true,
      },
    }),
    prisma.branch.findMany({
      where: { companyId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true },
    }),
    prisma.shiftSchedule.findMany({
      where: {
        companyId,
        workDate: { gte: mondayStr, lte: sundayStr },
      },
      select: {
        userId: true,
        workDate: true,
        shiftId: true,
        branchId: true,
        shift: {
          select: {
            name: true,
            startTime: true,
            endTime: true,
            isOvernight: true,
          },
        },
        branch: { select: { name: true } },
        _count: { select: { attendances: true } },
      },
    }),
    prisma.attendance.findMany({
      where: {
        companyId,
        workDate: { gte: mondayStr, lte: sundayStr },
      },
      select: { userId: true, workDate: true },
    }),
  ]);

  const scheduleMap = new Map<string, RosterScheduleCell>();
  for (const s of schedules) {
    scheduleMap.set(`${s.userId}_${s.workDate}`, {
      shiftId: s.shiftId,
      shiftName: s.shift.name,
      startTime: s.shift.startTime,
      endTime: s.shift.endTime,
      isOvernight: s.shift.isOvernight,
      branchId: s.branchId,
      branchName: s.branch.name,
      hasAttendance: s._count.attendances > 0,
    });
  }

  const attendanceKeySet = new Set(
    attendances.map((a) => `${a.userId}_${a.workDate}`)
  );

  const canAssign = shifts.length > 0 && branches.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Jadwal Shift Mingguan
          </h1>
          <p className="text-sm text-stone-600">
            Periode {formatDateId(mondayStr)} sampai {formatDateId(sundayStr)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="min-h-10 transition-all duration-150 active:scale-[0.98]"
          >
            <Link href={`/dashboard/jadwal?minggu=${prevMonday}`}>
              <ChevronLeft className="mr-1 size-4" aria-hidden="true" />
              Minggu Sebelumnya
            </Link>
          </Button>

          {mondayStr !== currentMonday ? (
            <Button
              asChild
              variant="secondary"
              size="sm"
              className="min-h-10 transition-all duration-150 active:scale-[0.98]"
            >
              <Link href="/dashboard/jadwal">Minggu Ini</Link>
            </Button>
          ) : null}

          <Button
            asChild
            variant="outline"
            size="sm"
            className="min-h-10 transition-all duration-150 active:scale-[0.98]"
          >
            <Link href={`/dashboard/jadwal?minggu=${nextMonday}`}>
              Minggu Berikutnya
              <ChevronRight className="ml-1 size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      {!canAssign ? (
        <Alert>
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>
            Pastikan minimal satu cabang dan satu master shift sudah dibuat
            sebelum menyusun jadwal mingguan.
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Roster Karyawan Aktif</CardTitle>
          <CardDescription>
            Klik sel pada hari yang diinginkan untuk menetapkan atau mengubah
            shift serta cabang penugasan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {employees.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <CalendarRange className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Belum ada karyawan aktif
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Tambahkan atau aktifkan karyawan terlebih dahulu pada menu
                Karyawan.
              </p>
              <Button asChild className="mt-5 min-h-11">
                <Link href="/dashboard/karyawan">Buka Menu Karyawan</Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[160px]">Karyawan</TableHead>
                    {weekDates.map((dateStr) => (
                      <TableHead key={dateStr} className="min-w-[144px]">
                        {formatShortDayDateId(dateStr)}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell className="align-top">
                        <div className="space-y-0.5">
                          <p className="font-medium text-stone-900">
                            {emp.name}
                          </p>
                          <p className="text-xs text-stone-500">
                            {emp.branch?.name ?? "Tanpa cabang utama"}
                          </p>
                        </div>
                      </TableCell>
                      {weekDates.map((dateStr) => {
                        const key = `${emp.id}_${dateStr}`;
                        const schedule = scheduleMap.get(key) ?? null;
                        const hasAttendanceOnDate = attendanceKeySet.has(key);

                        return (
                          <TableCell key={dateStr} className="p-2 align-top">
                            {canAssign ? (
                              <RosterCellDialog
                                employeeId={emp.id}
                                employeeName={emp.name}
                                primaryBranchId={emp.branchId}
                                workDate={dateStr}
                                dateLabel={formatDateId(dateStr)}
                                schedule={schedule}
                                hasAttendanceOnDate={hasAttendanceOnDate}
                                shifts={shifts}
                                branches={branches}
                              />
                            ) : (
                              <span className="text-xs text-stone-400">-</span>
                            )}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
