"use client";

import {
  Building2,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  Clock,
  FileSpreadsheet,
  Home,
  MapPin,
  Menu,
  Timer,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ComponentType, type ReactNode } from "react";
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

interface OwnerShellProps {
  companyName: string;
  userName: string;
  children: ReactNode;
}

interface NavItem {
  label: string;
  href?: string;
  icon: ComponentType<{ className?: string }>;
  comingSoon?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Beranda", href: "/dashboard", icon: Home },
  { label: "Profil Bisnis", href: "/dashboard/profil", icon: Building2 },
  { label: "Cabang", href: "/dashboard/cabang", icon: MapPin },
  { label: "Karyawan", href: "/dashboard/karyawan", icon: Users },
  { label: "Shift", href: "/dashboard/shift", icon: Clock },
  { label: "Jadwal", href: "/dashboard/jadwal", icon: CalendarRange },
  { label: "Absensi", href: "/dashboard/absensi", icon: CheckSquare },
  { label: "Izin", href: "/dashboard/izin", icon: CalendarDays },
  { label: "Lembur", href: "/dashboard/lembur", icon: Timer },
  { label: "Payroll", href: "/dashboard/payroll", icon: FileSpreadsheet },
];

function NavContent({
  companyName,
  userName,
  onNavigate,
}: {
  companyName: string;
  userName: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-4">
        <div className="px-2">
          <p className="text-xs font-semibold tracking-wider text-amber-800 uppercase">
            AbsenKafe
          </p>
          <p className="mt-1 truncate text-base font-bold text-stone-900">
            {companyName}
          </p>
          <Badge variant="secondary" className="mt-1 text-xs">
            Owner
          </Badge>
        </div>

        <Separator />

        <nav aria-label="Navigasi Owner" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            if (item.comingSoon || !item.href) {
              return (
                <div
                  key={item.label}
                  aria-disabled="true"
                  className="flex min-h-10 cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-sm text-stone-400"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-medium text-stone-500">
                    Segera
                  </span>
                </div>
              );
            }

            const isActive =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.98]",
                  isActive
                    ? "bg-stone-900 text-white shadow-xs"
                    : "text-stone-700 hover:bg-stone-100 hover:text-stone-900"
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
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

export function OwnerShell({
  companyName,
  userName,
  children,
}: OwnerShellProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-dvh bg-stone-50">
      <aside className="hidden w-64 shrink-0 border-r border-stone-200 bg-white p-4 md:flex md:flex-col">
        <NavContent companyName={companyName} userName={userName} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-stone-200 bg-white/95 px-4 backdrop-blur-xs md:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10 shrink-0"
                  aria-label="Buka menu navigasi"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 overflow-y-auto p-4">
                <SheetHeader className="sr-only">
                  <SheetTitle>Menu Owner</SheetTitle>
                  <SheetDescription>
                    Navigasi Dashboard Owner AbsenKafe
                  </SheetDescription>
                </SheetHeader>
                <NavContent
                  companyName={companyName}
                  userName={userName}
                  onNavigate={() => setOpen(false)}
                />
              </SheetContent>
            </Sheet>
            <span className="truncate text-sm font-bold text-stone-900">
              {companyName}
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
