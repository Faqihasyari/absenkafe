"use client";

import { AlertCircle, Loader2, Pencil, Plus } from "lucide-react";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { createBranch, updateBranch } from "@/actions/branch";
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
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/constants";

interface BranchItem {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export function BranchFormDialog({ branch }: { branch?: BranchItem }) {
  const isEdit = Boolean(branch);
  const [open, setOpen] = useState(false);

  const action = isEdit ? updateBranch : createBranch;
  const [state, formAction, pending] = useActionState(
    async (prevState: ActionResult | null, formData: FormData) => {
      const result = await action(prevState, formData);
      if (result.ok) {
        toast.success(
          result.message ??
            (isEdit
              ? "Cabang berhasil diperbarui."
              : "Cabang berhasil ditambahkan.")
        );
        setOpen(false);
      } else {
        toast.error(result.message);
      }
      return result;
    },
    null
  );

  const [name, setName] = useState(branch?.name ?? "");
  const [address, setAddress] = useState(branch?.address ?? "");
  const [latitude, setLatitude] = useState(
    branch ? String(branch.latitude) : ""
  );
  const [longitude, setLongitude] = useState(
    branch ? String(branch.longitude) : ""
  );
  const [radiusMeters, setRadiusMeters] = useState(
    branch ? String(branch.radiusMeters) : "50"
  );

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setName(branch?.name ?? "");
      setAddress(branch?.address ?? "");
      setLatitude(branch ? String(branch.latitude) : "");
      setLongitude(branch ? String(branch.longitude) : "");
      setRadiusMeters(branch ? String(branch.radiusMeters) : "50");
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
            Tambah Cabang
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Ubah Data Cabang" : "Tambah Cabang Baru"}
          </DialogTitle>
          <DialogDescription>
            Tentukan titik koordinat dan radius absensi cabang dalam meter.
          </DialogDescription>
        </DialogHeader>

        <form action={formAction} className="space-y-4" noValidate>
          {isEdit && branch ? (
            <input type="hidden" name="branchId" value={branch.id} />
          ) : null}

          {state && !state.ok && state.message ? (
            <Alert variant="destructive" role="alert">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor={`branch-name-${branch?.id ?? "new"}`}>
              Nama Cabang
            </Label>
            <Input
              id={`branch-name-${branch?.id ?? "new"}`}
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kafe Pusat Kota"
              required
              disabled={pending}
              className="h-11"
            />
            {fieldError("name") ? (
              <p className="text-sm text-destructive">{fieldError("name")}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`branch-address-${branch?.id ?? "new"}`}>
              Alamat Lengkap
            </Label>
            <Textarea
              id={`branch-address-${branch?.id ?? "new"}`}
              name="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Jl. Merdeka No. 10, Cirebon"
              rows={2}
              required
              disabled={pending}
            />
            {fieldError("address") ? (
              <p className="text-sm text-destructive">
                {fieldError("address")}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`branch-lat-${branch?.id ?? "new"}`}>
                Latitude
              </Label>
              <Input
                id={`branch-lat-${branch?.id ?? "new"}`}
                name="latitude"
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="-6.7063"
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("latitude") ? (
                <p className="text-sm text-destructive">
                  {fieldError("latitude")}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`branch-lng-${branch?.id ?? "new"}`}>
                Longitude
              </Label>
              <Input
                id={`branch-lng-${branch?.id ?? "new"}`}
                name="longitude"
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="108.5570"
                required
                disabled={pending}
                className="h-11"
              />
              {fieldError("longitude") ? (
                <p className="text-sm text-destructive">
                  {fieldError("longitude")}
                </p>
              ) : null}
            </div>
          </div>

          <p className="text-xs text-stone-500">
            Salin koordinat dari aplikasi peta, format desimal (contoh: -6.7063,
            108.5570).
          </p>

          <div className="space-y-2">
            <Label htmlFor={`branch-radius-${branch?.id ?? "new"}`}>
              Radius Absensi (meter)
            </Label>
            <Input
              id={`branch-radius-${branch?.id ?? "new"}`}
              name="radiusMeters"
              type="number"
              min={10}
              max={1000}
              value={radiusMeters}
              onChange={(e) => setRadiusMeters(e.target.value)}
              required
              disabled={pending}
              className="h-11"
            />
            {fieldError("radiusMeters") ? (
              <p className="text-sm text-destructive">
                {fieldError("radiusMeters")}
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Rentang yang diizinkan: 10 sampai 1000 meter (bawaan 50 meter).
              </p>
            )}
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
                "Simpan Cabang"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
