"use client";

import { AlertCircle, Loader2, Lock, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { assignShift, clearShift } from "@/actions/roster";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface RosterShiftOption {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
}

export interface RosterBranchOption {
  id: string;
  name: string;
}

export interface RosterScheduleCell {
  shiftId: string;
  shiftName: string;
  startTime: string;
  endTime: string;
  isOvernight: boolean;
  branchId: string;
  branchName: string;
  hasAttendance: boolean;
}

interface RosterCellDialogProps {
  employeeId: string;
  employeeName: string;
  primaryBranchId: string | null;
  workDate: string;
  dateLabel: string;
  schedule: RosterScheduleCell | null;
  hasAttendanceOnDate: boolean;
  shifts: RosterShiftOption[];
  branches: RosterBranchOption[];
}

const EMPTY_SHIFT_VALUE = "__NONE__";

export function RosterCellDialog({
  employeeId,
  employeeName,
  primaryBranchId,
  workDate,
  dateLabel,
  schedule,
  hasAttendanceOnDate,
  shifts,
  branches,
}: RosterCellDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const defaultBranchId =
    schedule?.branchId ?? primaryBranchId ?? branches[0]?.id ?? "";

  const [selectedShiftId, setSelectedShiftId] = useState(
    schedule?.shiftId ?? EMPTY_SHIFT_VALUE
  );
  const [selectedBranchId, setSelectedBranchId] = useState(defaultBranchId);

  const locked = Boolean(schedule?.hasAttendance || hasAttendanceOnDate);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setSelectedShiftId(schedule?.shiftId ?? EMPTY_SHIFT_VALUE);
      setSelectedBranchId(
        schedule?.branchId ?? primaryBranchId ?? branches[0]?.id ?? ""
      );
    }
  }

  function handleSave() {
    startTransition(async () => {
      if (selectedShiftId === EMPTY_SHIFT_VALUE) {
        const result = await clearShift({ userId: employeeId, workDate });
        if (result.ok) {
          toast.success(result.message ?? "Jadwal dikosongkan.");
          setOpen(false);
        } else {
          toast.error(result.message);
        }
        return;
      }

      const result = await assignShift({
        userId: employeeId,
        shiftId: selectedShiftId,
        branchId: selectedBranchId,
        workDate,
      });

      if (result.ok) {
        toast.success(result.message ?? "Jadwal shift disimpan.");
        setOpen(false);
      } else {
        toast.error(result.message);
      }
    });
  }

  const showBranchBadge =
    schedule && primaryBranchId && schedule.branchId !== primaryBranchId;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {schedule ? (
          <button
            type="button"
            className="flex w-full min-w-[132px] flex-col items-start gap-1 rounded-lg border border-stone-200 bg-white p-2 text-left transition-all duration-150 hover:border-stone-400 hover:bg-stone-50 active:scale-[0.98]"
          >
            <div className="flex w-full items-center justify-between gap-1">
              <span className="truncate text-xs font-semibold text-stone-900">
                {schedule.shiftName}
              </span>
              {locked ? (
                <Lock
                  className="size-3 shrink-0 text-stone-400"
                  aria-label="Sudah ada absensi"
                />
              ) : null}
            </div>
            <span className="font-mono text-[11px] text-stone-600">
              {schedule.startTime}-{schedule.endTime}
            </span>
            <div className="flex flex-wrap gap-1">
              {schedule.isOvernight ? (
                <Badge
                  variant="secondary"
                  className="bg-amber-100 px-1.5 py-0 text-[10px] text-amber-900"
                >
                  Lintas Hari
                </Badge>
              ) : null}
              {showBranchBadge ? (
                <Badge
                  variant="outline"
                  className="px-1.5 py-0 text-[10px] text-stone-600"
                >
                  {schedule.branchName}
                </Badge>
              ) : null}
            </div>
          </button>
        ) : (
          <button
            type="button"
            className="flex min-h-14 w-full min-w-[132px] items-center justify-center rounded-lg border border-dashed border-stone-200 text-xs text-stone-400 transition-all duration-150 hover:border-stone-400 hover:bg-stone-50 hover:text-stone-700 active:scale-[0.98]"
          >
            {locked ? (
              <span className="flex items-center gap-1 text-stone-400">
                <Lock className="size-3" aria-hidden="true" />
                Terkunci
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Plus className="size-3.5" aria-hidden="true" />
                Atur
              </span>
            )}
          </button>
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Atur Jadwal Shift</DialogTitle>
          <DialogDescription>
            {employeeName} ({dateLabel})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {locked ? (
            <Alert variant="destructive">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>
                Karyawan sudah memiliki data absensi pada tanggal ini sehingga
                jadwal tidak dapat diubah atau dihapus.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={`roster-shift-${employeeId}-${workDate}`}>
              Shift Kerja
            </Label>
            <Select
              value={selectedShiftId}
              onValueChange={setSelectedShiftId}
              disabled={locked || isPending}
            >
              <SelectTrigger
                id={`roster-shift-${employeeId}-${workDate}`}
                className="h-11 w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={EMPTY_SHIFT_VALUE}>
                  Kosong / Tidak Dijadwalkan
                </SelectItem>
                {shifts.map((shift) => (
                  <SelectItem key={shift.id} value={shift.id}>
                    {shift.name} ({shift.startTime}-{shift.endTime}
                    {shift.isOvernight ? ", Lintas Hari" : ""})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedShiftId !== EMPTY_SHIFT_VALUE ? (
            <div className="space-y-2">
              <Label htmlFor={`roster-branch-${employeeId}-${workDate}`}>
                Cabang Penugasan
              </Label>
              <Select
                value={selectedBranchId}
                onValueChange={setSelectedBranchId}
                disabled={locked || isPending}
              >
                <SelectTrigger
                  id={`roster-branch-${employeeId}-${workDate}`}
                  className="h-11 w-full"
                >
                  <SelectValue placeholder="Pilih cabang" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name}
                      {branch.id === primaryBranchId ? " (Utama)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
        </div>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => setOpen(false)}
            className="min-h-11"
          >
            Tutup
          </Button>
          {!locked ? (
            <Button
              type="button"
              disabled={
                isPending ||
                (selectedShiftId !== EMPTY_SHIFT_VALUE && !selectedBranchId)
              }
              onClick={handleSave}
              className="min-h-11"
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
                "Simpan Jadwal"
              )}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
