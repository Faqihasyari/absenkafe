import { Timer } from "lucide-react";
import Link from "next/link";
import { OvertimeReviewActions } from "@/components/dashboard/overtime-review-actions";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  OVERTIME_STATUS,
  OVERTIME_STATUS_LABEL,
  ROLE,
  type OvertimeStatus,
} from "@/lib/constants";
import { formatDateId, formatTimeWib } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type LemburSearchParams = Promise<{ status?: string }>;

const STATUS_TABS = [
  { key: OVERTIME_STATUS.PENDING, label: "Menunggu" },
  { key: OVERTIME_STATUS.APPROVED, label: "Disetujui" },
  { key: OVERTIME_STATUS.REJECTED, label: "Ditolak" },
  { key: "ALL", label: "Semua Lembur" },
];

export default async function OwnerLemburPage({
  searchParams,
}: {
  searchParams: LemburSearchParams;
}) {
  const ctx = await requireRole([ROLE.OWNER]);
  const companyId = ctx.companyId!;
  const params = await searchParams;

  const activeFilter =
    params.status && STATUS_TABS.some((t) => t.key === params.status)
      ? params.status
      : OVERTIME_STATUS.PENDING;

  const attendances = await prisma.attendance.findMany({
    where: {
      companyId,
      ...(activeFilter === "ALL"
        ? { overtimeStatus: { not: OVERTIME_STATUS.NONE } }
        : { overtimeStatus: activeFilter }),
    },
    orderBy: [{ workDate: "desc" }, { clockOutAt: "desc" }],
    select: {
      id: true,
      workDate: true,
      clockOutAt: true,
      overtimeMinutes: true,
      overtimeStatus: true,
      user: { select: { name: true } },
      shiftSchedule: {
        select: {
          shift: {
            select: { name: true, endTime: true, isOvernight: true },
          },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Persetujuan Lembur
        </h1>
        <p className="text-sm text-stone-600">
          Hanya lembur berstatus Disetujui yang dihitung ke dalam slip gaji
          karyawan.
        </p>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader className="space-y-4">
          <div>
            <CardTitle className="text-lg">Daftar Lembur Karyawan</CardTitle>
            <CardDescription>
              Keputusan lembur ditolak bila tanggal kerja termasuk dalam periode
              payroll yang sudah difinalisasi.
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => (
              <Button
                key={tab.key}
                asChild
                size="sm"
                variant={activeFilter === tab.key ? "default" : "outline"}
                className="min-h-9"
              >
                <Link
                  href={
                    tab.key === OVERTIME_STATUS.PENDING
                      ? "/dashboard/lembur"
                      : `/dashboard/lembur?status=${tab.key}`
                  }
                >
                  {tab.label}
                </Link>
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {attendances.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <Timer className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Tidak ada data lembur
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Belum ada pengajuan lembur karyawan pada status ini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Karyawan</TableHead>
                    <TableHead>Tanggal Kerja</TableHead>
                    <TableHead>Jam Selesai Shift</TableHead>
                    <TableHead>Jam Pulang</TableHead>
                    <TableHead>Durasi Lembur</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendances.map((att) => {
                    const label =
                      OVERTIME_STATUS_LABEL[
                        att.overtimeStatus as OvertimeStatus
                      ] ?? att.overtimeStatus;
                    const shift = att.shiftSchedule?.shift;

                    const badgeClass =
                      att.overtimeStatus === OVERTIME_STATUS.APPROVED
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : att.overtimeStatus === OVERTIME_STATUS.REJECTED
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-amber-200 bg-amber-50 text-amber-800";

                    return (
                      <TableRow
                        key={att.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell className="font-medium text-stone-900">
                          {att.user.name}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-stone-700">
                          {formatDateId(att.workDate)}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-stone-600">
                          {shift
                            ? `${shift.endTime} WIB (${shift.name})`
                            : "-"}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-stone-800">
                          {att.clockOutAt
                            ? `${formatTimeWib(att.clockOutAt)} WIB`
                            : "-"}
                        </TableCell>
                        <TableCell className="font-medium text-stone-900">
                          {att.overtimeMinutes} menit
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={badgeClass}>
                            {label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {att.overtimeStatus === OVERTIME_STATUS.PENDING ? (
                            <OvertimeReviewActions
                              attendanceId={att.id}
                              employeeName={att.user.name}
                              overtimeMinutes={att.overtimeMinutes}
                            />
                          ) : (
                            <span className="block text-right text-xs text-stone-400">
                              Selesai
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
