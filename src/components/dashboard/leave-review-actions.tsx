"use client";

import { Check, Loader2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { reviewLeave } from "@/actions/leave";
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
import { REQUEST_STATUS } from "@/lib/constants";

export function LeaveReviewActions({
  leaveId,
  employeeName,
}: {
  leaveId: string;
  employeeName: string;
}) {
  const [decision, setDecision] = useState<"APPROVED" | "REJECTED" | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    if (!decision) return;

    startTransition(async () => {
      const result = await reviewLeave(leaveId, decision);
      if (result.ok) {
        toast.success(result.message ?? "Keputusan izin disimpan.");
        setDecision(null);
      } else {
        toast.error(result.message);
        setDecision(null);
      }
    });
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <AlertDialog
        open={decision === REQUEST_STATUS.APPROVED}
        onOpenChange={(open) => setDecision(open ? REQUEST_STATUS.APPROVED : null)}
      >
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            size="sm"
            className="min-h-9 bg-emerald-700 text-white hover:bg-emerald-800"
          >
            <Check className="mr-1 size-3.5" aria-hidden="true" />
            Setujui
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Setujui pengajuan {employeeName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Keputusan ini bersifat final dan akan langsung terlihat pada
              halaman karyawan.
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
                  Menyimpan...
                </>
              ) : (
                "Ya, Setujui"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={decision === REQUEST_STATUS.REJECTED}
        onOpenChange={(open) => setDecision(open ? REQUEST_STATUS.REJECTED : null)}
      >
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="min-h-9 border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
          >
            <X className="mr-1 size-3.5" aria-hidden="true" />
            Tolak
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Tolak pengajuan {employeeName}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Keputusan ini bersifat final dan tidak dapat diubah kembali.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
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
                  Menyimpan...
                </>
              ) : (
                "Ya, Tolak"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
