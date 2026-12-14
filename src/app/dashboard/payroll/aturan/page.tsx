import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PayrollRuleForm } from "@/components/dashboard/payroll-rule-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LATE_PENALTY_TYPE, ROLE, type LatePenaltyType } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function PayrollRulePage() {
  const ctx = await requireRole([ROLE.OWNER]);

  const rule = await prisma.payrollRule.findUnique({
    where: { companyId: ctx.companyId! },
    select: {
      lateGraceMinutes: true,
      latePenaltyType: true,
      latePenaltyAmount: true,
      overtimeRatePerHour: true,
      overtimeMinMinutes: true,
    },
  });

  const initialRule = {
    lateGraceMinutes: rule?.lateGraceMinutes ?? 0,
    latePenaltyType: (rule?.latePenaltyType ??
      LATE_PENALTY_TYPE.FLAT_PER_EVENT) as LatePenaltyType,
    latePenaltyAmount: rule?.latePenaltyAmount ?? 0,
    overtimeRatePerHour: rule?.overtimeRatePerHour ?? 0,
    overtimeMinMinutes: rule?.overtimeMinMinutes ?? 30,
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-stone-600">
          <Link href="/dashboard/payroll">
            <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
            Kembali ke Daftar Payroll
          </Link>
        </Button>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Aturan Telat & Lembur
          </h1>
          <p className="text-sm text-stone-600">
            Perubahan potongan telat dan tarif lembur berlaku pada perhitungan
            payroll periode berstatus Draf.
          </p>
        </div>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Konfigurasi Aturan Bisnis</CardTitle>
          <CardDescription>
            Toleransi telat dan minimal lembur dievaluasi saat karyawan absen;
            nominal potongan dan tarif dievaluasi saat hitung payroll.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PayrollRuleForm initialRule={initialRule} />
        </CardContent>
      </Card>
    </div>
  );
}
