"use client";

import { AlertCircle, Loader2, Pencil, Plus } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { createEmployee, updateEmployee } from "@/actions/employee";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SALARY_TYPE,
  SALARY_TYPE_LABEL,
  type ActionResult,
  type SalaryType,
} from "@/lib/constants";

interface BranchOption {
  id: string;
  name: string;
}

interface EmployeeItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  branchId: string | null;
  salaryType: string;
  baseSalary: number;
  dailyAllowance: number;
}

export function EmployeeFormDialog({
  branches,
  employee,
}: {
  branches: BranchOption[];
  employee?: EmployeeItem;
}) {
  const isEdit = Boolean(employee);
  const [open, setOpen] = useState(false);

  const action = isEdit ? updateEmployee : createEmployee;
  const [state, formAction, pending] = useActionState(
    async (prevState: ActionResult | null, formData: FormData) => {
      const result = await action(prevState, formData);
      if (result.ok) {
        toast.success(
          result.message ??
            (isEdit
              ? "Data karyawan berhasil diperbarui."
              : "Karyawan berhasil ditambahkan.")
        );
        setOpen(false);
      } else {
        toast.error(result.message);
      }
      return result;
    },
    null
  );

  const defaultBranchId = employee?.branchId ?? branches[0]?.id ?? "";

  const [name, setName] = useState(employee?.name ?? "");
  const [email, setEmail] = useState(employee?.email ?? "");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState(employee?.phone ?? "");
  const [branchId, setBranchId] = useState(defaultBranchId);
  const [salaryType, setSalaryType] = useState<SalaryType>(
    (employee?.salaryType as SalaryType) ?? SALARY_TYPE.MONTHLY
  );
  const [baseSalary, setBaseSalary] = useState(
    employee ? String(employee.baseSalary) : "0"
  );
  const [dailyAllowance, setDailyAllowance] = useState(
    employee ? String(employee.dailyAllowance) : "0"
  );

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setName(employee?.name ?? "");
      setEmail(employee?.email ?? "");
      setPassword("");
      setPhone(employee?.phone ?? "");
      setBranchId(employee?.branchId ?? branches[0]?.id ?? "");
      setSalaryType((employee?.salaryType as SalaryType) ?? SALARY_TYPE.MONTHLY);
      setBaseSalary(employee ? String(employee.baseSalary) : "0");
      setDailyAllowance(employee ? String(employee.dailyAllowance) : "0");
    }
  }

  const fieldError = (field: string) =>
    state && !state.ok ? state.fieldErrors?.[field]?.[0] : undefined;

  const baseSalaryLabel =
    salaryType === SALARY_TYPE.DAILY
      ? "Upah per Hari Hadir (Rp)"
      : "Gaji Pokok per Periode (Rp)";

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
            disabled={branches.length === 0}
            className="min-h-11 transition-all duration-150 active:scale-[0.98]"
          >
            <Plus className="mr-2 size-4" aria-hidden="true" />
            Tambah Karyawan
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Ubah Data Karyawan" : "Tambah Karyawan Baru"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Perbarui profil, cabang utama, atau reset password karyawan."
              : "Buat akun karyawan agar dapat login dari HP dan melakukan absensi."}
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4" noValidate>
          {isEdit && employee ? (
            <input type="hidden" name="employeeId" value={employee.id} />
          ) : null}
          <input type="hidden" name="branchId" value={branchId} />
          <input type="hidden" name="salaryType" value={salaryType} />

          {state && !state.ok && state.message ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`emp-name-${employee?.id ?? "new"}`}>
                Nama Lengkap
              </Label>
              <Input
                id={`emp-name-${employee?.id ?? "new"}`}
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Budi Santoso"
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("name") ? (
                <p className="text-sm text-destructive">{fieldError("name")}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`emp-phone-${employee?.id ?? "new"}`}>
                Nomor WhatsApp
              </Label>
              <Input
                id={`emp-phone-${employee?.id ?? "new"}`}
                name="phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("phone") ? (
                <p className="text-sm text-destructive">
                  {fieldError("phone")}
                </p>
              ) : (
                <p className="text-xs text-stone-500">
                  Otomatis disimpan sebagai format 628...
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`emp-email-${employee?.id ?? "new"}`}>
                Email Login
              </Label>
              <Input
                id={`emp-email-${employee?.id ?? "new"}`}
                name="email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="budi@kafe.com"
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("email") ? (
                <p className="text-sm text-destructive">
                  {fieldError("email")}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`emp-password-${employee?.id ?? "new"}`}>
                {isEdit ? "Password Baru (Opsional)" : "Password Awal"}
              </Label>
              <Input
                id={`emp-password-${employee?.id ?? "new"}`}
                name="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  isEdit ? "Kosongkan jika tidak diubah" : "Minimal 8 karakter"
                }
                required={!isEdit}
                disabled={pending}
                className="h-11"
              />
              {fieldError("password") ? (
                <p className="text-sm text-destructive">
                  {fieldError("password")}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`emp-branch-${employee?.id ?? "new"}`}>
                Cabang Utama
              </Label>
              <Select
                value={branchId}
                onValueChange={setBranchId}
                disabled={pending}
              >
                <SelectTrigger
                  id={`emp-branch-${employee?.id ?? "new"}`}
                  className="h-11 w-full"
                >
                  <SelectValue placeholder="Pilih cabang" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldError("branchId") ? (
                <p className="text-sm text-destructive">
                  {fieldError("branchId")}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`emp-salary-type-${employee?.id ?? "new"}`}>
                Tipe Gaji
              </Label>
              <Select
                value={salaryType}
                onValueChange={(val) => setSalaryType(val as SalaryType)}
                disabled={pending}
              >
                <SelectTrigger
                  id={`emp-salary-type-${employee?.id ?? "new"}`}
                  className="h-11 w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SALARY_TYPE.MONTHLY}>
                    {SALARY_TYPE_LABEL.MONTHLY}
                  </SelectItem>
                  <SelectItem value={SALARY_TYPE.DAILY}>
                    {SALARY_TYPE_LABEL.DAILY}
                  </SelectItem>
                </SelectContent>
              </Select>
              {fieldError("salaryType") ? (
                <p className="text-sm text-destructive">
                  {fieldError("salaryType")}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`emp-base-salary-${employee?.id ?? "new"}`}>
                {baseSalaryLabel}
              </Label>
              <Input
                id={`emp-base-salary-${employee?.id ?? "new"}`}
                name="baseSalary"
                type="number"
                min={0}
                step={1000}
                value={baseSalary}
                onChange={(e) => setBaseSalary(e.target.value)}
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("baseSalary") ? (
                <p className="text-sm text-destructive">
                  {fieldError("baseSalary")}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`emp-allowance-${employee?.id ?? "new"}`}>
                Tunjangan Harian (Rp)
              </Label>
              <Input
                id={`emp-allowance-${employee?.id ?? "new"}`}
                name="dailyAllowance"
                type="number"
                min={0}
                step={1000}
                value={dailyAllowance}
                onChange={(e) => setDailyAllowance(e.target.value)}
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("dailyAllowance") ? (
                <p className="text-sm text-destructive">
                  {fieldError("dailyAllowance")}
                </p>
              ) : (
                <p className="text-xs text-stone-500">
                  Dihitung per hari hadir (uang makan/transport).
                </p>
              )}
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
                "Simpan Karyawan"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
