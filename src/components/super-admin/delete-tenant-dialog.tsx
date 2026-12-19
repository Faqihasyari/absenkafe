"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition as reactStartTransition, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteEmptyTenant } from "@/actions/tenant";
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

interface DeleteTenantDialogProps {
  tenantId: string;
  businessName: string;
  canDelete: boolean;
}

export function DeleteTenantDialog({
  tenantId,
  businessName,
  canDelete,
}: DeleteTenantDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteEmptyTenant(tenantId);
      if (result.ok) {
        toast.success(result.message ?? "Bisnis berhasil dihapus.");
        setOpen(false);
        reactStartTransition(() => {
          router.push("/super-admin");
        });
      } else {
        toast.error(result.message);
        setOpen(false);
      }
    });
  }

  if (!canDelete) {
    return (
      <div className="space-y-2">
        <Button type="button" variant="destructive" disabled className="min-h-11">
          <Trash2 className="mr-2 size-4" aria-hidden="true" />
          Hapus Bisnis
        </Button>
        <p className="text-xs text-stone-600">
          Bisnis sudah memiliki cabang, karyawan, atau data operasional sehingga
          tidak dapat dihapus. Gunakan tombol Tangguhkan untuk menghentikan
          akses.
        </p>
      </div>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="destructive"
          className="min-h-11 transition-all duration-150 active:scale-[0.98]"
        >
          <Trash2 className="mr-2 size-4" aria-hidden="true" />
          Hapus Bisnis
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus permanen {businessName}?</AlertDialogTitle>
          <AlertDialogDescription>
            Tindakan ini akan menghapus bisnis, aturan payroll bawaan, dan akun
            Owner secara permanen dan tidak dapat dibatalkan.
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
              "Ya, Hapus Permanen"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
