"use client";

import { useActionState } from "react";
import { AlertCircle } from "lucide-react";
import { loginAction } from "@/actions/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, null);

  const emailError = state && !state.ok ? state.fieldErrors?.email?.[0] : null;
  const passwordError =
    state && !state.ok ? state.fieldErrors?.password?.[0] : null;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state && !state.ok && state.message ? (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nama@bisnis.com"
          required
          disabled={pending}
          aria-invalid={Boolean(emailError)}
          className="h-11"
        />
        {emailError ? (
          <p className="text-sm text-destructive">{emailError}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Masukkan password"
          required
          disabled={pending}
          aria-invalid={Boolean(passwordError)}
          className="h-11"
        />
        {passwordError ? (
          <p className="text-sm text-destructive">{passwordError}</p>
        ) : null}
      </div>

      <Button type="submit" disabled={pending} className="h-11 w-full text-base">
        {pending ? "Memproses..." : "Masuk"}
      </Button>
    </form>
  );
}
