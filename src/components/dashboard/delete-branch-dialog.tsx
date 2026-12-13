"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteBranch } from "@/actions/branch";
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

export function DeleteBranchDialog({
  branchId,
  branchName,
  inUse,
}: {
  branchId: string;
  branchName: string;
  inUse: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteBranch(branchId);
      if (result.ok) {
        toast.success(result.message ?? "Cabang berhasil dihapus.");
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
          title={inUse ? "Cabang masih digunakan" : "Hapus cabang"}
          className="min-h-9 border-rose-200 text-rose-700 transition-all duration-150 hover:bg-rose-50 hover:text-rose-800 active:scale-[0.98]"
        >
          <Trash2 className="mr-1.5 size-3.5" aria-hidden="true" />
          Hapus
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus cabang {branchName}?</AlertDialogTitle>
          <AlertDialogDescription>
            {inUse
              ? "Cabang ini masih terhubung dengan data karyawan, jadwal, atau absensi. Penghapusan akan ditolak."
              : "Data cabang akan dihapus secara permanen."}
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
