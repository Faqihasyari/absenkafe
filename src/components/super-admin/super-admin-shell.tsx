"use client";

import { Building2, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LogoutButton } from "@/components/logout-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface SuperAdminShellProps {
  userName: string;
  children: ReactNode;
}

function NavContent({
  userName,
  onNavigate,
}: {
  userName: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isBisnisActive =
    pathname === "/super-admin" || pathname.startsWith("/super-admin/bisnis");

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div className="px-2">
          <p className="text-xs font-semibold tracking-wider text-amber-800 uppercase">
            AbsenKafe
          </p>
          <div className="mt-1 flex items-center gap-2">
            <span className="text-base font-bold text-stone-900">
              Super Admin
            </span>
            <Badge variant="secondary" className="text-xs">
              Platform
            </Badge>
          </div>
        </div>

        <Separator />

        <nav aria-label="Navigasi Super Admin" className="space-y-1">
          <Link
            href="/super-admin"
            onClick={onNavigate}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.98]",
              isBisnisActive
                ? "bg-stone-900 text-white shadow-xs"
                : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
            )}
          >
            <Building2 className="size-4 shrink-0" aria-hidden="true" />
            <span>Bisnis</span>
          </Link>
        </nav>
      </div>

      <div className="space-y-3 pt-4">
        <Separator />
        <div className="px-2">
          <p className="text-xs text-stone-500">Masuk sebagai</p>
          <p className="truncate text-sm font-medium text-stone-900">
            {userName}
          </p>
        </div>
        <LogoutButton className="min-h-11 w-full justify-start transition-all duration-150 active:scale-[0.98]" />
      </div>
    </div>
  );
}

export function SuperAdminShell({ userName, children }: SuperAdminShellProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-stone-50">
      <aside className="hidden w-64 shrink-0 border-r border-stone-200 bg-white p-4 md:flex md:flex-col">
        <NavContent userName={userName} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white/95 px-4 backdrop-blur-xs md:hidden">
          <div className="flex items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10"
                  aria-label="Buka menu navigasi"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-4">
                <SheetHeader className="sr-only">
                  <SheetTitle>Menu Super Admin</SheetTitle>
                  <SheetDescription>
                    Navigasi Panel Super Admin AbsenKafe
                  </SheetDescription>
                </SheetHeader>
                <NavContent
                  userName={userName}
                  onNavigate={() => setOpen(false)}
                />
              </SheetContent>
            </Sheet>
            <span className="text-sm font-bold text-stone-900">
              AbsenKafe Super Admin
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
