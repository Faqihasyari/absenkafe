import { FileSpreadsheet, Settings2 } from "lucide-react";
import Link from "next/link";
import { PeriodFormDialog } from "@/components/dashboard/period-form-dialog";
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
  PERIOD_STATUS,
  PERIOD_STATUS_LABEL,
  ROLE,
  type PeriodStatus,
} from "@/lib/constants";
import { formatDateId, toWorkDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function PayrollPeriodsPage() {
  const ctx = await requireRole([ROLE.OWNER]);
  const companyId = ctx.companyId!;

  const today = toWorkDate(new Date());
  const defaultStart = `${today.slice(0, 7)}-01`;

  const periods = await prisma.payrollPeriod.findMany({
    where: { companyId },
    orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      status: true,
      _count: { select: { payslips: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Payroll & Slip Gaji
          </h1>
          <p className="text-sm text-stone-600">
            Kelola periode penggajian, hitung slip gaji, finalisasi, dan kirim
            ke WhatsApp karyawan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            asChild
            variant="outline"
            className="min-h-11 transition-all duration-150 active:scale-[0.98]"
          >
            <Link href="/dashboard/payroll/aturan">
              <Settings2 className="mr-2 size-4" aria-hidden="true" />
              Aturan Telat & Lembur
            </Link>
          </Button>
          <PeriodFormDialog
            defaultStartDate={defaultStart}
            defaultEndDate={today}
          />
        </div>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Periode Payroll</CardTitle>
          <CardDescription>
            Periode berstatus Draf dapat dihitung ulang dan ditambah komponen
            manual sebelum difinalisasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {periods.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <FileSpreadsheet className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Belum ada periode payroll
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Buat periode payroll pertama (mis. Oktober 2026) untuk mulai
                menghitung gaji karyawan.
              </p>
              <div className="mt-5">
                <PeriodFormDialog
                  defaultStartDate={defaultStart}
                  defaultEndDate={today}
                />
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Periode</TableHead>
                    <TableHead>Rentang Tanggal</TableHead>
                    <TableHead>Jumlah Slip</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {periods.map((period) => {
                    const isFinal = period.status === PERIOD_STATUS.FINALIZED;
                    const label =
                      PERIOD_STATUS_LABEL[period.status as PeriodStatus] ??
                      period.status;

                    return (
                      <TableRow
                        key={period.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell className="font-medium text-stone-900">
                          {period.name}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-stone-600">
                          {formatDateId(period.startDate)} -{" "}
                          {formatDateId(period.endDate)}
                        </TableCell>
                        <TableCell className="tabular-nums text-stone-700">
                          {period._count.payslips} karyawan
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              isFinal
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-amber-200 bg-amber-50 text-amber-800"
                            }
                          >
                            {label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            asChild
                            size="sm"
                            variant="outline"
                            className="min-h-9 transition-all duration-150 active:scale-[0.98]"
                          >
                            <Link href={`/dashboard/payroll/${period.id}`}>
                              {isFinal ? "Lihat Slip" : "Kelola & Hitung"}
                            </Link>
                          </Button>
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
