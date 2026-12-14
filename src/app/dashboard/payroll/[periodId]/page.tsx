import { AlertTriangle, ArrowLeft, Calculator, MessageCircle } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalculatePayrollButton } from "@/components/dashboard/calculate-payroll-button";
import { FinalizePeriodDialog } from "@/components/dashboard/finalize-period-dialog";
import { PayslipItemsDialog } from "@/components/dashboard/payslip-items-dialog";
import { PeriodFormDialog } from "@/components/dashboard/period-form-dialog";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  OVERTIME_STATUS,
  PERIOD_STATUS,
  PERIOD_STATUS_LABEL,
  ROLE,
  SALARY_TYPE_LABEL,
  type PeriodStatus,
  type SalaryType,
} from "@/lib/constants";
import { formatDateId } from "@/lib/date";
import { buildSlipWaUrl, formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type PeriodDetailParams = Promise<{ periodId: string }>;

export default async function PayrollDetailPage({
  params,
}: {
  params: PeriodDetailParams;
}) {
  const ctx = await requireRole([ROLE.OWNER]);
  const companyId = ctx.companyId!;
  const { periodId } = await params;

  const period = await prisma.payrollPeriod.findFirst({
    where: {
      id: periodId,
      companyId,
    },
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      status: true,
      payslips: {
        orderBy: { user: { name: "asc" } },
        select: {
          id: true,
          publicToken: true,
          totalPresentDays: true,
          basePay: true,
          totalAllowance: true,
          totalOvertimePay: true,
          totalLateDeduction: true,
          manualAdjustment: true,
          netPay: true,
          user: {
            select: {
              name: true,
              phone: true,
              salaryType: true,
              isActive: true,
            },
          },
          items: {
            orderBy: { id: "asc" },
            select: {
              id: true,
              label: true,
              type: true,
              amount: true,
            },
          },
        },
      },
    },
  });

  if (!period) {
    notFound();
  }

  const pendingOvertimeCount = await prisma.attendance.count({
    where: {
      companyId,
      overtimeStatus: OVERTIME_STATUS.PENDING,
      workDate: {
        gte: period.startDate,
        lte: period.endDate,
      },
    },
  });

  const isDraft = period.status === PERIOD_STATUS.DRAFT;
  const hasPayslips = period.payslips.length > 0;
  const statusLabel =
    PERIOD_STATUS_LABEL[period.status as PeriodStatus] ?? period.status;
  const hasNegativeNetPay = period.payslips.some((s) => s.netPay < 0);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-stone-600">
          <Link href="/dashboard/payroll">
            <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
            Kembali ke Daftar Payroll
          </Link>
        </Button>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-stone-900">
                Payroll: {period.name}
              </h1>
              <Badge
                variant="outline"
                className={
                  isDraft
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }
              >
                {statusLabel}
              </Badge>
            </div>
            <p className="text-sm text-stone-600">
              Periode {formatDateId(period.startDate)} sampai{" "}
              {formatDateId(period.endDate)}
            </p>
          </div>

          {isDraft ? (
            <div className="flex flex-wrap items-center gap-2">
              <PeriodFormDialog period={period} />
              <CalculatePayrollButton
                periodId={period.id}
                hasPayslips={hasPayslips}
              />
              <FinalizePeriodDialog
                periodId={period.id}
                periodName={period.name}
                hasPayslips={hasPayslips}
                pendingOvertimeCount={pendingOvertimeCount}
              />
            </div>
          ) : null}
        </div>
      </div>

      {isDraft && pendingOvertimeCount > 0 ? (
        <Alert className="border-amber-300 bg-amber-50/70 text-amber-900">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Terdapat {pendingOvertimeCount} lembur menunggu persetujuan pada
              rentang periode ini.
            </span>
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/lembur">Tinjau Lembur</Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {hasNegativeNetPay ? (
        <Alert variant="destructive">
          <AlertTriangle className="size-4" aria-hidden="true" />
          <AlertDescription>
            Terdapat karyawan dengan gaji bersih bernilai negatif. Anda dapat
            menyesuaikan komponen manual sebelum finalisasi.
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Rincian Slip Gaji Karyawan</CardTitle>
          <CardDescription>
            {isDraft
              ? "Tekan Hitung Payroll untuk menghasilkan atau memperbarui kalkulasi terbaru."
              : "Periode sudah final. Gunakan tombol Kirim ke WA untuk membagikan tautan slip gaji."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!hasPayslips ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <Calculator className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Slip gaji belum dihitung
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Klik tombol Hitung Payroll untuk menghitung gaji pokok,
                tunjangan, lembur yang disetujui, dan potongan telat.
              </p>
              {isDraft ? (
                <div className="mt-5">
                  <CalculatePayrollButton
                    periodId={period.id}
                    hasPayslips={false}
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Karyawan</TableHead>
                    <TableHead className="text-right">Hadir</TableHead>
                    <TableHead className="text-right">Gaji Pokok</TableHead>
                    <TableHead className="text-right">Tunjangan</TableHead>
                    <TableHead className="text-right">Lembur</TableHead>
                    <TableHead className="text-right">Pot. Telat</TableHead>
                    <TableHead className="text-right">Penyesuaian</TableHead>
                    <TableHead className="text-right">Gaji Bersih</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {period.payslips.map((slip) => {
                    const salaryLabel =
                      SALARY_TYPE_LABEL[slip.user.salaryType as SalaryType] ??
                      slip.user.salaryType;
                    const isNegative = slip.netPay < 0;
                    const hasPhone = Boolean(slip.user.phone?.trim());
                    const waUrl = hasPhone
                      ? buildSlipWaUrl({
                          phone: slip.user.phone!,
                          employeeName: slip.user.name,
                          periodName: period.name,
                          publicToken: slip.publicToken,
                        })
                      : null;

                    return (
                      <TableRow
                        key={slip.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="font-medium text-stone-900">
                              {slip.user.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-1">
                              <Badge variant="secondary" className="text-[10px]">
                                {salaryLabel}
                              </Badge>
                              {!slip.user.isActive ? (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] text-stone-500"
                                >
                                  Nonaktif
                                </Badge>
                              ) : null}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums text-stone-700">
                          {slip.totalPresentDays} hr
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap tabular-nums text-stone-800">
                          {formatRupiah(slip.basePay)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap tabular-nums text-stone-700">
                          {formatRupiah(slip.totalAllowance)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap tabular-nums text-emerald-800">
                          {formatRupiah(slip.totalOvertimePay)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap tabular-nums text-rose-700">
                          {formatRupiah(slip.totalLateDeduction)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap tabular-nums">
                          <span
                            className={
                              slip.manualAdjustment < 0
                                ? "text-rose-700"
                                : slip.manualAdjustment > 0
                                  ? "text-emerald-800"
                                  : "text-stone-600"
                            }
                          >
                            {formatRupiah(slip.manualAdjustment)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap tabular-nums">
                          <div className="flex flex-col items-end gap-1">
                            <span
                              className={
                                isNegative
                                  ? "font-bold text-rose-700"
                                  : "font-bold text-stone-900"
                              }
                            >
                              {formatRupiah(slip.netPay)}
                            </span>
                            {isNegative ? (
                              <Badge variant="destructive" className="text-[10px]">
                                Gaji Bersih Negatif
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col items-end gap-1.5">
                            <PayslipItemsDialog
                              payslipId={slip.id}
                              employeeName={slip.user.name}
                              items={slip.items}
                              isDraft={isDraft}
                            />

                            {!isDraft ? (
                              waUrl ? (
                                <Button
                                  asChild
                                  size="sm"
                                  className="h-8 bg-emerald-700 px-2.5 text-xs text-white hover:bg-emerald-800"
                                >
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    <MessageCircle
                                      className="mr-1.5 size-3.5"
                                      aria-hidden="true"
                                    />
                                    Kirim ke WA
                                  </a>
                                </Button>
                              ) : (
                                <div className="text-right">
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled
                                    className="h-8 px-2.5 text-xs"
                                  >
                                    <MessageCircle
                                      className="mr-1.5 size-3.5"
                                      aria-hidden="true"
                                    />
                                    Kirim ke WA
                                  </Button>
                                  <p className="mt-0.5 text-[10px] text-stone-500">
                                    Nomor WA karyawan belum diisi.
                                  </p>
                                </div>
                              )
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
