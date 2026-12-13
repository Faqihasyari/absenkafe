"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setTenantStatus } from "@/actions/tenant";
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
import { COMPANY_STATUS } from "@/lib/constants";

interface TenantStatusDialogProps {
  tenantId: string;
  businessName: string;
  currentStatus: string;
}

export function TenantStatusDialog({
  tenantId,
  businessName,
  currentStatus,
}: TenantStatusDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isActive = currentStatus === COMPANY_STATUS.ACTIVE;
  const nextStatus = isActive
    ? COMPANY_STATUS.SUSPENDED
    : COMPANY_STATUS.ACTIVE;

  function handleConfirm() {
    startTransition(async () => {
      const result = await setTenantStatus(tenantId, nextStatus);
      if (result.ok) {
        toast.success(result.message ?? "Status bisnis diperbarui.");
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
          variant={isActive ? "outline" : "default"}
          className={
            isActive
              ? "min-h-9 border-rose-200 text-rose-700 transition-all duration-150 hover:bg-rose-50 hover:text-rose-800 active:scale-[0.98]"
              : "min-h-9 bg-emerald-700 text-white transition-all duration-150 hover:bg-emerald-800 active:scale-[0.98]"
          }
        >
          {isActive ? "Tangguhkan" : "Aktifkan"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isActive
              ? `Tangguhkan ${businessName}?`
              : `Aktifkan kembali ${businessName}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isActive
              ? "Seluruh akun Owner dan Karyawan bisnis ini akan diblokir dan diarahkan ke halaman penangguhan pada permintaan berikutnya."
              : "Seluruh akun Owner dan Karyawan yang masih aktif dapat kembali mengakses aplikasi."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleConfirm();
            }}
            disabled={isPending}
            variant={isActive ? "destructive" : "default"}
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
              "Ya, Tangguhkan"
            ) : (
              "Ya, Aktifkan"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
