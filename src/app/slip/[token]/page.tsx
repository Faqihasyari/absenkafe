import { Download } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SALARY_TYPE_LABEL } from "@/lib/constants";
import { formatDateId } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import { getFinalizedPayslipByToken } from "@/lib/public-payslip";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Slip Gaji | AbsenKafe",
  robots: {
    index: false,
    follow: false,
  },
};

type SlipPageParams = Promise<{ token: string }>;

export default async function PublicSlipPage({
  params,
}: {
  params: SlipPageParams;
}) {
  const { token } = await params;
  const slip = await getFinalizedPayslipByToken(token);

  if (!slip) {
    notFound();
  }

  const salaryLabel = SALARY_TYPE_LABEL[slip.salaryType] ?? slip.salaryType;

  return (
    <main className="min-h-dvh bg-stone-50 px-4 py-8">
      <div className="mx-auto max-w-lg space-y-4">
        <Card className="border-stone-200 shadow-sm">
          <CardHeader className="space-y-1 border-b border-stone-200 bg-white pb-5">
            <p className="text-xs font-semibold tracking-wider text-amber-800 uppercase">
              {slip.companyName}
            </p>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-2xl font-bold tracking-tight">
                SLIP GAJI
              </CardTitle>
              <Badge variant="secondary">{salaryLabel}</Badge>
            </div>
            <CardDescription>
              Periode: {slip.periodName} ({formatDateId(slip.startDate)} s.d.{" "}
              {formatDateId(slip.endDate)})
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-5 text-sm">
            <div className="space-y-2 rounded-lg bg-stone-50 p-3.5">
              <div className="flex justify-between gap-4">
                <span className="text-stone-500">Nama Karyawan</span>
                <span className="font-semibold text-stone-900">
                  {slip.employeeName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-stone-500">Tipe Gaji</span>
                <span className="font-medium text-stone-800">
                  {salaryLabel}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-stone-500">Jumlah Hari Hadir</span>
                <span className="font-medium text-stone-800">
                  {slip.totalPresentDays} hari
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
                Pendapatan
              </h2>
              <div className="space-y-1.5">
                <div className="flex justify-between gap-4">
                  <span className="text-stone-700">Gaji Pokok</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatRupiah(slip.basePay)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-700">
                    Tunjangan Harian ({slip.totalPresentDays} hari)
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatRupiah(slip.totalAllowance)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-stone-700">Lembur (Disetujui)</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatRupiah(slip.totalOvertimePay)}
                  </span>
                </div>
                {slip.earningItems.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4">
                    <span className="text-stone-700">{item.label}</span>
                    <span className="font-mono font-medium text-emerald-800 tabular-nums">
                      {formatRupiah(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <h2 className="text-xs font-semibold tracking-wider text-stone-500 uppercase">
                Potongan
              </h2>
              <div className="space-y-1.5">
                <div className="flex justify-between gap-4">
                  <span className="text-stone-700">Potongan Keterlambatan</span>
                  <span className="font-mono font-medium text-rose-700 tabular-nums">
                    {formatRupiah(slip.totalLateDeduction)}
                  </span>
                </div>
                {slip.deductionItems.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4">
                    <span className="text-stone-700">{item.label}</span>
                    <span className="font-mono font-medium text-rose-700 tabular-nums">
                      {formatRupiah(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 bg-stone-900 px-4 py-3.5 text-white">
              <span className="text-sm font-semibold">
                Gaji Bersih (Take Home Pay)
              </span>
              <span className="font-mono text-lg font-bold tabular-nums">
                {formatRupiah(slip.netPay)}
              </span>
            </div>

            <Button
              asChild
              className="h-12 w-full text-base transition-all duration-150 active:scale-[0.98]"
            >
              <a href={`/api/slip/${slip.publicToken}/pdf`}>
                <Download className="mr-2 size-5" aria-hidden="true" />
                Unduh PDF
              </a>
            </Button>

            <p className="text-center text-xs text-stone-500">
              Dokumen ini dibuat otomatis oleh AbsenKafe.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
