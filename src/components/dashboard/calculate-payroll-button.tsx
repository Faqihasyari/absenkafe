"use client";

import { Calculator, Loader2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { calculatePayroll } from "@/actions/payroll";
import { Button } from "@/components/ui/button";

export function CalculatePayrollButton({
  periodId,
  hasPayslips,
}: {
  periodId: string;
  hasPayslips: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  function handleCalculate() {
    startTransition(async () => {
      const result = await calculatePayroll(periodId);
      if (result.ok) {
        toast.success(result.message ?? "Payroll berhasil dihitung.");
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <Button
      type="button"
      disabled={isPending}
      onClick={handleCalculate}
      className="min-h-10 transition-all duration-150 active:scale-[0.98]"
    >
      {isPending ? (
        <>
          <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
          Menghitung...
        </>
      ) : (
        <>
          <Calculator className="mr-2 size-4" aria-hidden="true" />
          {hasPayslips ? "Hitung Ulang" : "Hitung Payroll"}
        </>
      )}
    </Button>
  );
}
