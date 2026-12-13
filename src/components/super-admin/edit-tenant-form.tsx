"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { updateTenant } from "@/actions/tenant";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/constants";

interface EditTenantFormProps {
  tenantId: string;
  initialName: string;
}

export function EditTenantForm({ tenantId, initialName }: EditTenantFormProps) {
  const [state, formAction, pending] = useActionState(updateTenant, null);
  const [businessName, setBusinessName] = useState(initialName);
  const lastHandledRef = useRef<ActionResult | null>(null);

  useEffect(() => {
    if (!state || state === lastHandledRef.current) return;
    lastHandledRef.current = state;

    if (state.ok) {
      toast.success(state.message ?? "Nama bisnis berhasil diperbarui.");
    } else {
      toast.error(state.message);
    }
  }, [state]);

  const nameError =
    state && !state.ok ? state.fieldErrors?.businessName?.[0] : undefined;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="tenantId" value={tenantId} />

      {state && !state.ok && state.message ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="businessName">Nama Bisnis</Label>
        <Input
          id="businessName"
          name="businessName"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          required
          disabled={pending}
          aria-invalid={Boolean(nameError)}
          className="h-11"
        />
        {nameError ? (
          <p className="text-sm text-destructive">{nameError}</p>
        ) : null}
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
          "Simpan Perubahan"
        )}
      </Button>
    </form>
  );
}
