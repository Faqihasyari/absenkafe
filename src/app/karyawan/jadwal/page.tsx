import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ROLE } from "@/lib/constants";
import {
  addDaysToDateString,
  formatDateId,
  formatShortDayDateId,
  getMondayOfWeekWib,
  getWeekDates,
} from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type JadwalSearchParams = Promise<{ minggu?: string }>;

export default async function KaryawanJadwalPage({
  searchParams,
}: {
  searchParams: JadwalSearchParams;
}) {
  const ctx = await requireRole([ROLE.EMPLOYEE]);
  const companyId = ctx.companyId!;
  const params = await searchParams;

  const mondayStr = getMondayOfWeekWib(params.minggu);
  const weekDates = getWeekDates(mondayStr);
  const sundayStr = weekDates[6];
  const prevMonday = addDaysToDateString(mondayStr, -7);
  const nextMonday = addDaysToDateString(mondayStr, 7);
  const currentMonday = getMondayOfWeekWib();

  const schedules = await prisma.shiftSchedule.findMany({
    where: {
      companyId,
      userId: ctx.userId,
      workDate: { gte: mondayStr, lte: sundayStr },
    },
    select: {
      workDate: true,
      shift: {
        select: {
          name: true,
          startTime: true,
          endTime: true,
          isOvernight: true,
        },
      },
      branch: { select: { name: true } },
    },
  });

  const scheduleMap = new Map(schedules.map((s) => [s.workDate, s]));

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-stone-900">
          Jadwal Kerja
        </h1>
        <p className="text-xs text-stone-600">
          {formatDateId(mondayStr)} sampai {formatDateId(sundayStr)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button asChild variant="outline" size="sm" className="h-9 flex-1">
          <Link href={`/karyawan/jadwal?minggu=${prevMonday}`}>
            <ChevronLeft className="mr-1 size-4" aria-hidden="true" />
            Sebelumnya
          </Link>
        </Button>
        {mondayStr !== currentMonday ? (
          <Button asChild variant="secondary" size="sm" className="h-9">
            <Link href="/karyawan/jadwal">Minggu Ini</Link>
          </Button>
        ) : null}
        <Button asChild variant="outline" size="sm" className="h-9 flex-1">
          <Link href={`/karyawan/jadwal?minggu=${nextMonday}`}>
            Berikutnya
            <ChevronRight className="ml-1 size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      <div className="space-y-2.5">
        {weekDates.map((dateStr) => {
          const item = scheduleMap.get(dateStr);
          return (
            <Card key={dateStr} className="border-stone-200 shadow-xs">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-medium text-stone-500">
                    {formatShortDayDateId(dateStr)}
                  </p>
                  {item ? (
                    <>
                      <p className="font-semibold text-stone-900">
                        {item.shift.name}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-stone-600">
                        <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.branch.name}</span>
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-stone-400">
                      Libur / Tidak Dijadwalkan
                    </p>
                  )}
                </div>

                {item ? (
                  <div className="shrink-0 text-right space-y-1">
                    <p className="font-mono text-xs font-semibold text-stone-800">
                      {item.shift.startTime}-{item.shift.endTime}
                    </p>
                    {item.shift.isOvernight ? (
                      <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">
                        Lintas Hari
                      </Badge>
                    ) : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
