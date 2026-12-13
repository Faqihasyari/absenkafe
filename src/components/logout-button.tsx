"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";

function SubmitLogoutButton({ className }: { className?: string }) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="outline"
      disabled={pending}
      className={className ?? "min-h-11"}
    >
      <LogOut className="mr-2 size-4" aria-hidden="true" />
      {pending ? "Keluar..." : "Keluar"}
    </Button>
  );
}

export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logoutAction}>
      <SubmitLogoutButton className={className} />
    </form>
  );
}
