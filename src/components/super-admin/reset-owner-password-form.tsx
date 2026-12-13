"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { resetOwnerPassword } from "@/actions/tenant";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/constants";

export function ResetOwnerPasswordForm({ tenantId }: { tenantId: string }) {
  const [state, formAction, pending] = useActionState(resetOwnerPassword, null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastHandledRef = useRef<ActionResult | null>(null);

  useEffect(() => {
    if (!state || state === lastHandledRef.current) return;
    lastHandledRef.current = state;

    if (state.ok) {
      toast.success(state.message ?? "Password Owner berhasil direset.");
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } else {
      toast.error(state.message);
    }
  }, [state]);

  const passwordError =
    state && !state.ok ? state.fieldErrors?.newPassword?.[0] : undefined;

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
        <Label htmlFor="newPassword">Password Baru Owner</Label>
        <Input
          ref={inputRef}
          id="newPassword"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          required
          disabled={pending}
          aria-invalid={Boolean(passwordError)}
          className="h-11"
        />
        {passwordError ? (
          <p className="text-sm text-destructive">{passwordError}</p>
        ) : null}
      </div>

      <Button
        type="submit"
        variant="secondary"
        disabled={pending}
        className="min-h-11 transition-all duration-150 active:scale-[0.98]"
      >
        {pending ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            Mereset...
          </>
        ) : (
          "Reset Password"
        )}
      </Button>
    </form>
  );
}
