"use client";

import { AlertCircle, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  addPayslipItem,
  deletePayslipItem,
  updatePayslipItem,
} from "@/actions/payroll";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Separator } from "@/components/ui/separator";
import {
  PAYSLIP_ITEM_TYPE,
  PAYSLIP_ITEM_TYPE_LABEL,
  type ActionResult,
  type PayslipItemType,
} from "@/lib/constants";
import { formatRupiah } from "@/lib/format";

export interface PayslipItemEntry {
  id: string;
  label: string;
  type: string;
  amount: number;
}

export function PayslipItemsDialog({
  payslipId,
  employeeName,
  items,
  isDraft,
}: {
  payslipId: string;
  employeeName: string;
  items: PayslipItemEntry[];
  isDraft: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PayslipItemEntry | null>(null);

  const [label, setLabel] = useState("");
  const [type, setType] = useState<PayslipItemType>(PAYSLIP_ITEM_TYPE.EARNING);
  const [amount, setAmount] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  function resetForm() {
    setEditingItem(null);
    setLabel("");
    setType(PAYSLIP_ITEM_TYPE.EARNING);
    setAmount("");
  }

  function startEdit(item: PayslipItemEntry) {
    setEditingItem(item);
    setLabel(item.label);
    setType(item.type as PayslipItemType);
    setAmount(String(item.amount));
  }

  const [state, formAction, pending] = useActionState(
    async (prevState: ActionResult | null, formData: FormData) => {
      const result = editingItem
        ? await updatePayslipItem(prevState, formData)
        : await addPayslipItem(prevState, formData);

      if (result.ok) {
        toast.success(result.message ?? "Komponen manual disimpan.");
        resetForm();
      } else {
        toast.error(result.message);
      }
      return result;
    },
    null
  );

  function handleDelete(itemId: string) {
    setDeletingId(itemId);
    startDeleteTransition(async () => {
      const result = await deletePayslipItem(itemId);
      if (result.ok) {
        toast.success(result.message ?? "Komponen dihapus.");
        if (editingItem?.id === itemId) {
          resetForm();
        }
      } else {
        toast.error(result.message);
      }
      setDeletingId(null);
    });
  }

  const fieldError = (field: string) =>
    state && !state.ok ? state.fieldErrors?.[field]?.[0] : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 px-2.5 text-xs transition-all duration-150 active:scale-[0.98]"
        >
          {isDraft ? `Komponen (${items.length})` : `Rincian (${items.length})`}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Komponen Manual: {employeeName}</DialogTitle>
          <DialogDescription>
            {isDraft
              ? "Tambah, ubah, atau hapus bonus, uang transport, kasbon, maupun denda sebelum finalisasi."
              : "Rincian komponen manual yang terkunci pada periode final."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-stone-200 bg-stone-50 p-4 text-center text-sm text-stone-500">
              Belum ada komponen manual pada slip ini.
            </p>
          ) : (
            <div className="space-y-2">
              {items.map((item) => {
                const isEarning = item.type === PAYSLIP_ITEM_TYPE.EARNING;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate font-medium text-stone-900">
                        {item.label}
                      </p>
                      <Badge
                        variant="outline"
                        className={
                          isEarning
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-rose-200 bg-rose-50 text-rose-700"
                        }
                      >
                        {PAYSLIP_ITEM_TYPE_LABEL[item.type as PayslipItemType] ??
                          item.type}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={
                          isEarning
                            ? "font-mono font-semibold text-emerald-800"
                            : "font-mono font-semibold text-rose-700"
                        }
                      >
                        {isEarning ? "+" : "-"}
                        {formatRupiah(item.amount)}
                      </span>

                      {isDraft ? (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            onClick={() => startEdit(item)}
                            disabled={pending || isDeleting}
                            aria-label={`Ubah ${item.label}`}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            onClick={() => handleDelete(item.id)}
                            disabled={pending || isDeleting}
                            className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                            aria-label={`Hapus ${item.label}`}
                          >
                            {deletingId === item.id ? (
                              <Loader2
                                className="size-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Trash2 className="size-3.5" aria-hidden="true" />
                            )}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {isDraft ? (
            <>
              <Separator />

              <form action={formAction} className="space-y-3" noValidate>
                {editingItem ? (
                  <input type="hidden" name="itemId" value={editingItem.id} />
                ) : (
                  <input type="hidden" name="payslipId" value={payslipId} />
                )}
                <input type="hidden" name="type" value={type} />

                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-stone-900">
                    {editingItem
                      ? `Ubah: ${editingItem.label}`
                      : "Tambah Komponen Baru"}
                  </h3>
                  {editingItem ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={resetForm}
                      className="h-7 text-xs"
                    >
                      Batal Ubah
                    </Button>
                  ) : null}
                </div>

                {state && !state.ok && state.message ? (
                  <Alert variant="destructive" role="alert">
                    <AlertCircle className="size-4" aria-hidden="true" />
                    <AlertDescription>{state.message}</AlertDescription>
                  </Alert>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor={`item-label-${payslipId}`}>
                    Nama Komponen
                  </Label>
                  <Input
                    id={`item-label-${payslipId}`}
                    name="label"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Contoh: Bonus Penjualan / Kasbon"
                    required
                    disabled={pending}
                    className="h-10"
                  />
                  {fieldError("label") ? (
                    <p className="text-xs text-destructive">
                      {fieldError("label")}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`item-type-${payslipId}`}>Jenis</Label>
                    <Select
                      value={type}
                      onValueChange={(val) => setType(val as PayslipItemType)}
                      disabled={pending}
                    >
                      <SelectTrigger
                        id={`item-type-${payslipId}`}
                        className="h-10 w-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={PAYSLIP_ITEM_TYPE.EARNING}>
                          {PAYSLIP_ITEM_TYPE_LABEL.EARNING}
                        </SelectItem>
                        <SelectItem value={PAYSLIP_ITEM_TYPE.DEDUCTION}>
                          {PAYSLIP_ITEM_TYPE_LABEL.DEDUCTION}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`item-amount-${payslipId}`}>
                      Nominal (Rp)
                    </Label>
                    <Input
                      id={`item-amount-${payslipId}`}
                      name="amount"
                      type="number"
                      min={1}
                      step={1000}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="50000"
                      required
                      disabled={pending}
                      className="h-10"
                    />
                    {fieldError("amount") ? (
                      <p className="text-xs text-destructive">
                        {fieldError("amount")}
                      </p>
                    ) : null}
                  </div>
                </div>

                <Button type="submit" disabled={pending} className="h-10 w-full">
                  {pending ? (
                    <>
                      <Loader2
                        className="mr-2 size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 size-4" aria-hidden="true" />
                      {editingItem ? "Simpan Perubahan" : "Tambah Komponen"}
                    </>
                  )}
                </Button>
              </form>
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
