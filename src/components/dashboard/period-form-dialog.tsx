"use client";

import { AlertCircle, Loader2, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";
import { toast } from "sonner";
import { createPeriod, updatePeriod } from "@/actions/payroll";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/constants";

interface PeriodFormDialogProps {
  period?: {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
  };
  defaultStartDate?: string;
  defaultEndDate?: string;
}

export function PeriodFormDialog({
  period,
  defaultStartDate = "",
  defaultEndDate = "",
}: PeriodFormDialogProps) {
  const isEdit = Boolean(period);
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [name, setName] = useState(period?.name ?? "");
  const [startDate, setStartDate] = useState(
    period?.startDate ?? defaultStartDate
  );
  const [endDate, setEndDate] = useState(period?.endDate ?? defaultEndDate);

  const [state, formAction, pending] = useActionState(
    async (
      prevState: ActionResult<{ id: string }> | ActionResult | null,
      formData: FormData
    ) => {
      if (isEdit) {
        const res = await updatePeriod(prevState as ActionResult | null, formData);
        if (res.ok) {
          toast.success(res.message ?? "Periode payroll diperbarui.");
          setOpen(false);
        } else {
          toast.error(res.message);
        }
        return res;
      }

      const res = await createPeriod(
        prevState as ActionResult<{ id: string }> | null,
        formData
      );
      if (res.ok) {
        toast.success(res.message ?? "Periode payroll dibuat.");
        setOpen(false);
        if (res.data?.id) {
          startTransition(() => {
            router.push(`/dashboard/payroll/${res.data!.id}`);
          });
        }
      } else {
        toast.error(res.message);
      }
      return res;
    },
    null
  );

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setName(period?.name ?? "");
      setStartDate(period?.startDate ?? defaultStartDate);
      setEndDate(period?.endDate ?? defaultEndDate);
    }
  }

  const fieldError = (field: string) =>
    state && !state.ok ? state.fieldErrors?.[field]?.[0] : undefined;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10 transition-all duration-150 active:scale-[0.98]"
          >
            <Pencil className="mr-1.5 size-4" aria-hidden="true" />
            Ubah Periode
          </Button>
        ) : (
          <Button
            type="button"
            className="min-h-11 transition-all duration-150 active:scale-[0.98]"
          >
            <Plus className="mr-2 size-4" aria-hidden="true" />
            Buat Periode
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Ubah Periode Payroll" : "Buat Periode Payroll Baru"}
          </DialogTitle>
          <DialogDescription>
            Tentukan nama dan rentang tanggal inklusif untuk menghitung
            kehadiran karyawan.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4" noValidate>
          {isEdit && period ? (
            <input type="hidden" name="periodId" value={period.id} />
          ) : null}

          {state && !state.ok && state.message ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={`period-name-${period?.id ?? "new"}`}>
              Nama Periode
            </Label>
            <Input
              id={`period-name-${period?.id ?? "new"}`}
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Oktober 2026"
              required
              disabled={pending}
              className="h-11"
            />
            {fieldError("name") ? (
              <p className="text-sm text-destructive">{fieldError("name")}</p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor={`period-start-${period?.id ?? "new"}`}>
                Tanggal Mulai
              </Label>
              <Input
                id={`period-start-${period?.id ?? "new"}`}
                name="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("startDate") ? (
                <p className="text-sm text-destructive">
                  {fieldError("startDate")}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`period-end-${period?.id ?? "new"}`}>
                Tanggal Selesai
              </Label>
              <Input
                id={`period-end-${period?.id ?? "new"}`}
                name="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("endDate") ? (
                <p className="text-sm text-destructive">
                  {fieldError("endDate")}
                </p>
              ) : null}
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => setOpen(false)}
              className="min-h-11"
            >
              Batal
            </Button>
            <Button type="submit" disabled={pending} className="min-h-11">
              {pending ? (
                <>
                  <Loader2
                    className="mr-2 size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Menyimpan...
                </>
              ) : isEdit ? (
                "Simpan Perubahan"
              ) : (
                "Buat Periode"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
