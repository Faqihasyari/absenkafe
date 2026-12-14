"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { savePayrollRule } from "@/actions/payroll-rule";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LATE_PENALTY_TYPE,
  LATE_PENALTY_TYPE_LABEL,
  type ActionResult,
  type LatePenaltyType,
} from "@/lib/constants";

interface PayrollRuleValues {
  lateGraceMinutes: number;
  latePenaltyType: LatePenaltyType;
  latePenaltyAmount: number;
  overtimeRatePerHour: number;
  overtimeMinMinutes: number;
}

export function PayrollRuleForm({
  initialRule,
}: {
  initialRule: PayrollRuleValues;
}) {
  const [lateGraceMinutes, setLateGraceMinutes] = useState(
    String(initialRule.lateGraceMinutes)
  );
  const [latePenaltyType, setLatePenaltyType] = useState<LatePenaltyType>(
    initialRule.latePenaltyType
  );
  const [latePenaltyAmount, setLatePenaltyAmount] = useState(
    String(initialRule.latePenaltyAmount)
  );
  const [overtimeRatePerHour, setOvertimeRatePerHour] = useState(
    String(initialRule.overtimeRatePerHour)
  );
  const [overtimeMinMinutes, setOvertimeMinMinutes] = useState(
    String(initialRule.overtimeMinMinutes)
  );

  const [state, formAction, pending] = useActionState(
    async (prevState: ActionResult | null, formData: FormData) => {
      const result = await savePayrollRule(prevState, formData);
      if (result.ok) {
        toast.success(result.message ?? "Aturan payroll berhasil disimpan.");
      } else {
        toast.error(result.message);
      }
      return result;
    },
    null
  );

  const fieldError = (field: string) =>
    state && !state.ok ? state.fieldErrors?.[field]?.[0] : undefined;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="latePenaltyType" value={latePenaltyType} />

      {state && !state.ok && state.message ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-4 rounded-lg border border-stone-200 bg-stone-50/50 p-4">
        <h2 className="text-sm font-semibold text-stone-900">
          Aturan Keterlambatan
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="lateGraceMinutes">Toleransi Telat (menit)</Label>
            <Input
              id="lateGraceMinutes"
              name="lateGraceMinutes"
              type="number"
              min={0}
              value={lateGraceMinutes}
              onChange={(e) => setLateGraceMinutes(e.target.value)}
              required
              disabled={pending}
              className="h-11 bg-white"
            />
            {fieldError("lateGraceMinutes") ? (
              <p className="text-sm text-destructive">
                {fieldError("lateGraceMinutes")}
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Jika keterlambatan melebihi toleransi, menit telat dihitung
                penuh dari jam mulai shift.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="latePenaltyType">Tipe Potongan Telat</Label>
            <Select
              value={latePenaltyType}
              onValueChange={(val) =>
                setLatePenaltyType(val as LatePenaltyType)
              }
              disabled={pending}
            >
              <SelectTrigger id="latePenaltyType" className="h-11 w-full bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={LATE_PENALTY_TYPE.FLAT_PER_EVENT}>
                  {LATE_PENALTY_TYPE_LABEL.FLAT_PER_EVENT}
                </SelectItem>
                <SelectItem value={LATE_PENALTY_TYPE.PER_MINUTE}>
                  {LATE_PENALTY_TYPE_LABEL.PER_MINUTE}
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-stone-500">
              {latePenaltyType === LATE_PENALTY_TYPE.FLAT_PER_EVENT
                ? "Contoh: potongan Rp 10.000 dikalikan jumlah kejadian telat (terlepas dari berapa menit telatnya)."
                : "Contoh: potongan Rp 1.000/menit dikalikan total menit telat (telat 15 menit = Rp 15.000)."}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="latePenaltyAmount">
            {latePenaltyType === LATE_PENALTY_TYPE.FLAT_PER_EVENT
              ? "Nominal Potongan per Kejadian (Rp)"
              : "Nominal Potongan per Menit (Rp)"}
          </Label>
          <Input
            id="latePenaltyAmount"
            name="latePenaltyAmount"
            type="number"
            min={0}
            step={500}
            value={latePenaltyAmount}
            onChange={(e) => setLatePenaltyAmount(e.target.value)}
            required
            disabled={pending}
            className="h-11 bg-white"
          />
          {fieldError("latePenaltyAmount") ? (
            <p className="text-sm text-destructive">
              {fieldError("latePenaltyAmount")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-4 rounded-lg border border-stone-200 bg-stone-50/50 p-4">
        <h2 className="text-sm font-semibold text-stone-900">Aturan Lembur</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="overtimeMinMinutes">
              Minimal Menit Lembur (menit)
            </Label>
            <Input
              id="overtimeMinMinutes"
              name="overtimeMinMinutes"
              type="number"
              min={0}
              value={overtimeMinMinutes}
              onChange={(e) => setOvertimeMinMinutes(e.target.value)}
              required
              disabled={pending}
              className="h-11 bg-white"
            />
            {fieldError("overtimeMinMinutes") ? (
              <p className="text-sm text-destructive">
                {fieldError("overtimeMinMinutes")}
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Selisih minimal setelah jam selesai shift agar tercatat sebagai
                lembur menunggu persetujuan.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="overtimeRatePerHour">
              Tarif Lembur per Jam (Rp)
            </Label>
            <Input
              id="overtimeRatePerHour"
              name="overtimeRatePerHour"
              type="number"
              min={0}
              step={1000}
              value={overtimeRatePerHour}
              onChange={(e) => setOvertimeRatePerHour(e.target.value)}
              required
              disabled={pending}
              className="h-11 bg-white"
            />
            {fieldError("overtimeRatePerHour") ? (
              <p className="text-sm text-destructive">
                {fieldError("overtimeRatePerHour")}
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Dihitung proporsional per menit dan dibulatkan ke bawah per
                absensi.
              </p>
            )}
          </div>
        </div>
      </div>

      <Button
        type="submit"
        disabled={pending}
        className="min-h-11 transition-all duration-150 active:scale-[0.98]"
      >
        {pending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            Menyimpan...
          </>
        ) : (
          "Simpan Aturan Payroll"
        )}
      </Button>
    </form>
  );
}
