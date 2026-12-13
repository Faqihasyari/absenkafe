"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteEmployee, setEmployeeActive } from "@/actions/employee";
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

export function EmployeeStatusDialog({
  employeeId,
  employeeName,
  isActive,
}: {
  employeeId: string;
  employeeName: string;
  isActive: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await setEmployeeActive(employeeId, !isActive);
      if (result.ok) {
        toast.success(result.message ?? "Status karyawan diperbarui.");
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
          size="sm"
          variant="outline"
          className={
            isActive
              ? "min-h-9 border-amber-200 text-amber-800 transition-all duration-150 hover:bg-amber-50 active:scale-[0.98]"
              : "min-h-9 border-emerald-200 text-emerald-800 transition-all duration-150 hover:bg-emerald-50 active:scale-[0.98]"
          }
        >
          {isActive ? "Nonaktifkan" : "Aktifkan"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isActive
              ? `Nonaktifkan ${employeeName}?`
              : `Aktifkan kembali ${employeeName}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isActive
              ? "Karyawan yang dinonaktifkan tidak dapat login atau dijadwalkan lagi, tetapi riwayat absensi dan slip gajinya tetap tersimpan."
              : "Karyawan akan dapat kembali login dan masuk ke jadwal roster."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              handleConfirm();
            }}
          >
            {isPending ? (
              <>
                <Loader2
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
                Memproses...
              </>
            ) : isActive ? (
              "Ya, Nonaktifkan"
            ) : (
              "Ya, Aktifkan"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DeleteEmployeeDialog({
  employeeId,
  employeeName,
  hasHistory,
}: {
  employeeId: string;
  employeeName: string;
  hasHistory: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteEmployee(employeeId);
      if (result.ok) {
        toast.success(result.message ?? "Karyawan berhasil dihapus.");
        setOpen(false);
      } else {
        toast.error(result.message);
        setOpen(false);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-9 border-rose-200 text-rose-700 transition-all duration-150 hover:bg-rose-50 hover:text-rose-800 active:scale-[0.98]"
        >
          <Trash2 className="mr-1.5 size-3.5" aria-hidden="true" />
          Hapus
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus karyawan {employeeName}?</AlertDialogTitle>
          <AlertDialogDescription>
            {hasHistory
              ? "Karyawan ini sudah memiliki riwayat jadwal, absensi, izin, atau slip gaji. Penghapusan akan ditolak; gunakan fitur Nonaktifkan."
              : "Akun karyawan ini akan dihapus secara permanen."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(e) => {
              e.preventDefault();
              handleDelete();
            }}
          >
            {isPending ? (
              <>
                <Loader2
                  className="mr-2 size-4 animate-spin"
                  aria-hidden="true"
                />
                Menghapus...
              </>
            ) : (
              "Ya, Hapus"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
