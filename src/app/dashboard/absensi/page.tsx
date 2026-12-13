import { CheckSquare } from "lucide-react";
import Link from "next/link";
import { PhotoPreviewDialog } from "@/components/shared/photo-preview-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import {
  addDaysToDateString,
  formatDateId,
  formatTimeWib,
  isValidDateString,
  toWorkDate,
} from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type AbsensiSearchParams = Promise<{
  dari?: string;
  sampai?: string;
  cabang?: string;
  karyawan?: string;
}>;

export default async function OwnerAbsensiPage({
  searchParams,
}: {
  searchParams: AbsensiSearchParams;
}) {
  const ctx = await requireRole([ROLE.OWNER]);
  const companyId = ctx.companyId!;
  const params = await searchParams;

  const today = toWorkDate(new Date());
  const defaultFrom = addDaysToDateString(today, -6);

  const fromDate =
    params.dari && isValidDateString(params.dari) ? params.dari : defaultFrom;
  const toDate =
    params.sampai && isValidDateString(params.sampai) ? params.sampai : today;
  const selectedBranch = params.cabang?.trim() ?? "";
  const selectedEmployee = params.karyawan?.trim() ?? "";

  const [branches, employees, attendances] = await Promise.all([
    prisma.branch.findMany({
      where: { companyId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: { companyId, role: ROLE.EMPLOYEE },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.attendance.findMany({
      where: {
        companyId,
        workDate: { gte: fromDate, lte: toDate },
        ...(selectedBranch ? { branchId: selectedBranch } : {}),
        ...(selectedEmployee ? { userId: selectedEmployee } : {}),
      },
      orderBy: [{ workDate: "desc" }, { clockInAt: "desc" }],
      select: {
        id: true,
        workDate: true,
        clockInAt: true,
        clockOutAt: true,
        clockInPhotoUrl: true,
        clockOutPhotoUrl: true,
        lateMinutes: true,
        overtimeMinutes: true,
        overtimeStatus: true,
        user: { select: { name: true } },
        branch: { select: { name: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Rekap Absensi
        </h1>
        <p className="text-sm text-stone-600">
          Pantau kehadiran, keterlambatan, lembur, dan foto audit masuk/pulang.
        </p>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader className="space-y-4">
          <div>
            <CardTitle className="text-lg">Data Kehadiran</CardTitle>
            <CardDescription>
              Menampilkan {formatDateId(fromDate)} sampai{" "}
              {formatDateId(toDate)}.
            </CardDescription>
          </div>

          <form
            method="GET"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="space-y-1">
              <label
                htmlFor="filter-dari"
                className="text-xs font-medium text-stone-600"
              >
                Dari Tanggal
              </label>
              <Input
                id="filter-dari"
                type="date"
                name="dari"
                defaultValue={fromDate}
                className="h-10"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="filter-sampai"
                className="text-xs font-medium text-stone-600"
              >
                Sampai Tanggal
              </label>
              <Input
                id="filter-sampai"
                type="date"
                name="sampai"
                defaultValue={toDate}
                className="h-10"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="filter-cabang"
                className="text-xs font-medium text-stone-600"
              >
                Cabang
              </label>
              <select
                id="filter-cabang"
                name="cabang"
                defaultValue={selectedBranch}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Semua Cabang</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="filter-karyawan"
                className="text-xs font-medium text-stone-600"
              >
                Karyawan
              </label>
              <select
                id="filter-karyawan"
                name="karyawan"
                defaultValue={selectedEmployee}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">Semua Karyawan</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <Button type="submit" className="h-10 flex-1">
                Filter
              </Button>
              <Button asChild variant="outline" className="h-10">
                <Link href="/dashboard/absensi">Reset</Link>
              </Button>
            </div>
          </form>
        </CardHeader>
        <CardContent>
          {attendances.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <CheckSquare className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Belum ada data absensi
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Tidak ada catatan kehadiran pada rentang tanggal dan filter yang
                dipilih.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Karyawan</TableHead>
                    <TableHead>Cabang</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Masuk</TableHead>
                    <TableHead>Pulang</TableHead>
                    <TableHead>Telat</TableHead>
                    <TableHead>Lembur</TableHead>
                    <TableHead>Foto Audit</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendances.map((att) => {
                    const otLabel =
                      OVERTIME_STATUS_LABEL[
                        att.overtimeStatus as OvertimeStatus
                      ] ?? att.overtimeStatus;

                    return (
                      <TableRow
                        key={att.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell className="font-medium text-stone-900">
                          {att.user.name}
                        </TableCell>
                        <TableCell className="text-stone-700">
                          {att.branch.name}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-stone-600">
                          {formatDateId(att.workDate)}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-stone-800">
                          {formatTimeWib(att.clockInAt)} WIB
                        </TableCell>
                        <TableCell className="font-mono text-xs text-stone-800">
                          {att.clockOutAt
                            ? `${formatTimeWib(att.clockOutAt)} WIB`
                            : "-"}
                        </TableCell>
                        <TableCell>
                          {att.lateMinutes > 0 ? (
                            <Badge
                              variant="outline"
                              className="border-rose-200 bg-rose-50 text-rose-700"
                            >
                              {att.lateMinutes} mnt
                            </Badge>
                          ) : (
                            <span className="text-xs text-stone-400">0</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {att.overtimeStatus === OVERTIME_STATUS.NONE &&
                          att.overtimeMinutes === 0 ? (
                            <span className="text-xs text-stone-400">
                              Tidak ada
                            </span>
                          ) : (
                            <div className="flex flex-col gap-1">
                              <span className="text-xs font-medium text-stone-800">
                                {att.overtimeMinutes} mnt
                              </span>
                              <Badge variant="secondary" className="w-fit">
                                {otLabel}
                              </Badge>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <PhotoPreviewDialog
                              url={att.clockInPhotoUrl}
                              title={`Foto Masuk - ${att.user.name}`}
                              description={`${formatDateId(att.workDate)} pukul ${formatTimeWib(att.clockInAt)} WIB`}
                            />
                            {att.clockOutPhotoUrl ? (
                              <PhotoPreviewDialog
                                url={att.clockOutPhotoUrl}
                                title={`Foto Pulang - ${att.user.name}`}
                                description={`${formatDateId(att.workDate)} pukul ${
                                  att.clockOutAt
                                    ? formatTimeWib(att.clockOutAt)
                                    : "-"
                                } WIB`}
                              />
                            ) : null}
                          </div>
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
