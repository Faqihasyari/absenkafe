"use client";

import { CalendarDays, CalendarRange, History, Home } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoutButton } from "@/components/logout-button";
import { cn } from "@/lib/utils";

interface KaryawanShellProps {
  companyName: string;
  userName: string;
  children: ReactNode;
}

const TABS = [
  { label: "Beranda", href: "/karyawan", icon: Home },
  { label: "Jadwal", href: "/karyawan/jadwal", icon: CalendarRange },
  { label: "Izin", href: "/karyawan/izin", icon: CalendarDays },
  { label: "Riwayat", href: "/karyawan/riwayat", icon: History },
];

export function KaryawanShell({
  companyName,
  userName,
  children,
}: KaryawanShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-dvh bg-stone-50 pb-24">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-md items-center justify-between gap-3 px-4">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold tracking-wide text-amber-800 uppercase">
              {companyName}
            </p>
            <p className="truncate text-sm font-semibold text-stone-900">
              {userName}
            </p>
          </div>
          <LogoutButton className="h-9 px-3 text-xs" />
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 py-5">{children}</main>

      <nav
        aria-label="Navigasi Karyawan"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur-xs"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive =
              tab.href === "/karyawan"
                ? pathname === "/karyawan" || pathname === "/karyawan/absen"
                : pathname === tab.href ||
                  pathname.startsWith(`${tab.href}/`);

            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 active:scale-[0.97]",
                  isActive
                    ? "text-amber-800"
                    : "text-stone-500 hover:text-stone-900"
                )}
              >
                <Icon
                  className={cn("size-5", isActive ? "stroke-[2.3]" : "")}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
