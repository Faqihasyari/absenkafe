"use client";

import { AlertCircle, Loader2, Pencil, Plus } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { createShift, updateShift } from "@/actions/shift";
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
import { Switch } from "@/components/ui/switch";
import type { ActionResult } from "@/lib/constants";

interface ShiftItem {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
}

export function ShiftFormDialog({ shift }: { shift?: ShiftItem }) {
  const isEdit = Boolean(shift);
  const [open, setOpen] = useState(false);

  const action = isEdit ? updateShift : createShift;
  const [state, formAction, pending] = useActionState(
    async (prevState: ActionResult | null, formData: FormData) => {
      const result = await action(prevState, formData);
      if (result.ok) {
        toast.success(
          result.message ??
            (isEdit
              ? "Shift berhasil diperbarui."
              : "Shift berhasil ditambahkan.")
        );
        setOpen(false);
      } else {
        toast.error(result.message);
      }
      return result;
    },
    null
  );

  const [name, setName] = useState(shift?.name ?? "");
  const [startTime, setStartTime] = useState(shift?.startTime ?? "08:00");
  const [endTime, setEndTime] = useState(shift?.endTime ?? "16:00");
  const [isOvernight, setIsOvernight] = useState(shift?.isOvernight ?? false);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setName(shift?.name ?? "");
      setStartTime(shift?.startTime ?? "08:00");
      setEndTime(shift?.endTime ?? "16:00");
      setIsOvernight(shift?.isOvernight ?? false);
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
            className="min-h-9 transition-all duration-150 active:scale-[0.98]"
          >
            <Pencil className="mr-1.5 size-3.5" aria-hidden="true" />
            Ubah
          </Button>
        ) : (
          <Button
            type="button"
            className="min-h-11 transition-all duration-150 active:scale-[0.98]"
          >
            <Plus className="mr-2 size-4" aria-hidden="true" />
            Tambah Shift
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Ubah Master Shift" : "Tambah Master Shift"}
          </DialogTitle>
          <DialogDescription>
            Tentukan jam mulai, jam selesai (WIB), dan status lintas hari bila
            shift melewati tengah malam.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4" noValidate>
          {isEdit && shift ? (
            <input type="hidden" name="shiftId" value={shift.id} />
          ) : null}
          <input
            type="hidden"
            name="isOvernight"
            value={isOvernight ? "true" : "false"}
          />

          {state && !state.ok && state.message ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={`shift-name-${shift?.id ?? "new"}`}>
              Nama Shift
            </Label>
            <Input
              id={`shift-name-${shift?.id ?? "new"}`}
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Pagi / Malam"
              required
              disabled={pending}
              className="h-11"
            />
            {fieldError("name") ? (
              <p className="text-sm text-destructive">{fieldError("name")}</p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`shift-start-${shift?.id ?? "new"}`}>
                Jam Mulai (WIB)
              </Label>
              <Input
                id={`shift-start-${shift?.id ?? "new"}`}
                name="startTime"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("startTime") ? (
                <p className="text-sm text-destructive">
                  {fieldError("startTime")}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`shift-end-${shift?.id ?? "new"}`}>
                Jam Selesai (WIB)
              </Label>
              <Input
                id={`shift-end-${shift?.id ?? "new"}`}
                name="endTime"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("endTime") ? (
                <p className="text-sm text-destructive">
                  {fieldError("endTime")}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-3">
            <div className="space-y-0.5 pr-4">
              <Label htmlFor={`shift-overnight-${shift?.id ?? "new"}`}>
                Shift Lintas Hari
              </Label>
              <p className="text-xs text-stone-500">
                Aktifkan jika jam selesai berada pada hari berikutnya (mis.
                22:00 sampai 06:00).
              </p>
            </div>
            <Switch
              id={`shift-overnight-${shift?.id ?? "new"}`}
              checked={isOvernight}
              onCheckedChange={setIsOvernight}
              disabled={pending}
            />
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
                "Simpan Shift"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
