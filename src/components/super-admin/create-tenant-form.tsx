"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import { toast } from "sonner";
import { createTenant } from "@/actions/tenant";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/constants";

export function CreateTenantForm() {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createTenant, null);
  const lastHandledRef = useRef<ActionResult<{ id: string }> | null>(null);

  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");

  useEffect(() => {
    if (!state || state === lastHandledRef.current) return;
    lastHandledRef.current = state;

    if (state.ok) {
      toast.success(state.message ?? "Bisnis dan akun Owner berhasil dibuat.");
      startTransition(() => {
        router.push("/super-admin");
      });
    } else {
      toast.error(state.message);
    }
  }, [state, router]);

  const fieldError = (name: string) =>
    state && !state.ok ? state.fieldErrors?.[name]?.[0] : undefined;

  return (
    <form action={formAction} className="space-y-6" noValidate>
      {state && !state.ok && state.message ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="businessName">Nama Bisnis</Label>
          <Input
            id="businessName"
            name="businessName"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Contoh: Kafe Senja"
            required
            disabled={pending}
            aria-invalid={Boolean(fieldError("businessName"))}
            className="h-11"
          />
          {fieldError("businessName") ? (
            <p className="text-sm text-destructive">
              {fieldError("businessName")}
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ownerName">Nama Owner</Label>
            <Input
              id="ownerName"
              name="ownerName"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Nama lengkap pemilik"
              required
              disabled={pending}
              aria-invalid={Boolean(fieldError("ownerName"))}
              className="h-11"
            />
            {fieldError("ownerName") ? (
              <p className="text-sm text-destructive">
                {fieldError("ownerName")}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="ownerPhone">Nomor WhatsApp Owner (Opsional)</Label>
            <Input
              id="ownerPhone"
              name="ownerPhone"
              type="tel"
              inputMode="tel"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="Contoh: 081234567890"
              disabled={pending}
              aria-invalid={Boolean(fieldError("ownerPhone"))}
              className="h-11"
            />
            {fieldError("ownerPhone") ? (
              <p className="text-sm text-destructive">
                {fieldError("ownerPhone")}
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Disimpan otomatis dalam format 628...
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ownerEmail">Email Owner</Label>
            <Input
              id="ownerEmail"
              name="ownerEmail"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
              placeholder="owner@bisnis.com"
              required
              disabled={pending}
              aria-invalid={Boolean(fieldError("ownerEmail"))}
              className="h-11"
            />
            {fieldError("ownerEmail") ? (
              <p className="text-sm text-destructive">
                {fieldError("ownerEmail")}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="ownerPassword">Password Owner</Label>
            <Input
              id="ownerPassword"
              name="ownerPassword"
              type="password"
              autoComplete="new-password"
              value={ownerPassword}
              onChange={(e) => setOwnerPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              required
              disabled={pending}
              aria-invalid={Boolean(fieldError("ownerPassword"))}
              className="h-11"
            />
            {fieldError("ownerPassword") ? (
              <p className="text-sm text-destructive">
                {fieldError("ownerPassword")}
              </p>
            ) : (
              <p className="text-xs text-stone-500">
                Sampaikan email dan password ini kepada Owner secara langsung.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button
          asChild
          type="button"
          variant="outline"
          className="min-h-11 transition-all duration-150 active:scale-[0.98]"
        >
          <Link href="/super-admin">Batal</Link>
        </Button>
        <Button
          type="submit"
          disabled={pending}
          className="min-h-11 transition-all duration-150 active:scale-[0.98]"
        >
          {pending ? (
            <>
              <Loader2
                className="mr-2 size-4 animate-spin"
                aria-hidden="true"
              />
              Menyimpan...
            </>
          ) : (
            "Simpan Bisnis"
          )}
        </Button>
      </div>
    </form>
  );
}
