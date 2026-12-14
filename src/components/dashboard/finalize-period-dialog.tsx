"use client";

import { AlertTriangle, Lock, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { finalizePeriod } from "@/actions/payroll";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export function FinalizePeriodDialog({
  periodId,
  periodName,
  hasPayslips,
  pendingOvertimeCount,
}: {
  periodId: string;
  periodName: string;
  hasPayslips: boolean;
  pendingOvertimeCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleFinalize() {
    startTransition(async () => {
      const result = await finalizePeriod(periodId);
      if (result.ok) {
        toast.success(result.message ?? "Periode berhasil difinalisasi.");
        setOpen(false);
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="default"
          disabled={!hasPayslips}
          className="min-h-10 bg-emerald-700 text-white transition-all duration-150 hover:bg-emerald-800 active:scale-[0.98]"
        >
          <Lock className="mr-2 size-4" aria-hidden="true" />
          Finalisasi
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Finalisasi periode {periodName}?</AlertDialogTitle>
          <AlertDialogDescription>
            Setelah difinalisasi, slip gaji terkunci dan tautan slip dapat
            dibuka.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {pendingOvertimeCount > 0 ? (
          <Alert className="border-amber-300 bg-amber-50 text-amber-900">
            <AlertTriangle className="size-4" aria-hidden="true" />
            <AlertDescription>
              Terdapat {pendingOvertimeCount} lembur yang masih menunggu
              persetujuan dan tidak akan dibayarkan pada periode ini.
            </AlertDescription>
          </Alert>
        ) : null}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              handleFinalize();
            }}
          >
            {isPending ? (
              <>
                <Loader2
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
                Memfinalisasi...
              </>
            ) : (
              "Ya, Finalisasi Sekarang"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
