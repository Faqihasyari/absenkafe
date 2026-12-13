import { History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  OVERTIME_STATUS,
  OVERTIME_STATUS_LABEL,
  ROLE,
  type OvertimeStatus,
} from "@/lib/constants";
import { formatDateId, formatTimeWib, toWorkDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type RiwayatSearchParams = Promise<{ bulan?: string }>;

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export default async function KaryawanRiwayatPage({
  searchParams,
}: {
  searchParams: RiwayatSearchParams;
}) {
  const ctx = await requireRole([ROLE.EMPLOYEE]);
  const companyId = ctx.companyId!;
  const params = await searchParams;

  const defaultMonth = toWorkDate(new Date()).slice(0, 7);
  const selectedMonth =
    params.bulan && MONTH_PATTERN.test(params.bulan)
      ? params.bulan
      : defaultMonth;

  const attendances = await prisma.attendance.findMany({
    where: {
      companyId,
      userId: ctx.userId,
      workDate: {
        gte: `${selectedMonth}-01`,
        lte: `${selectedMonth}-31`,
      },
    },
    orderBy: [{ workDate: "desc" }, { clockInAt: "desc" }],
    select: {
      id: true,
      workDate: true,
      clockInAt: true,
      clockOutAt: true,
      lateMinutes: true,
      overtimeMinutes: true,
      overtimeStatus: true,
      branch: { select: { name: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-stone-900">
          Riwayat Absensi
        </h1>
        <p className="text-xs text-stone-600">
          Catatan kehadiran pribadi Anda (zona waktu WIB).
        </p>
      </div>

      <form method="GET" className="flex items-center gap-2">
        <Input
          type="month"
          name="bulan"
          defaultValue={selectedMonth}
          aria-label="Filter bulan"
          className="h-10 flex-1 bg-white"
        />
        <Button type="submit" variant="secondary" className="h-10">
          Tampilkan
        </Button>
      </form>

      {attendances.length === 0 ? (
        <Card className="border-dashed border-stone-300 bg-stone-50/70">
          <CardContent className="flex flex-col items-center py-10 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
              <History className="size-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-stone-900">
              Belum ada riwayat absensi
            </p>
            <p className="mt-1 text-xs text-stone-600">
              Tidak ada catatan absen pada bulan yang dipilih.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {attendances.map((att) => {
            const otLabel =
              OVERTIME_STATUS_LABEL[att.overtimeStatus as OvertimeStatus] ??
              att.overtimeStatus;

            return (
              <Card key={att.id} className="border-stone-200 shadow-xs">
                <CardContent className="space-y-2.5 p-4 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-stone-900">
                        {formatDateId(att.workDate)}
                      </p>
                      <p className="text-xs text-stone-500">
                        {att.branch.name}
                      </p>
                    </div>
                    {att.lateMinutes > 0 ? (
                      <Badge
                        variant="outline"
                        className="border-rose-200 bg-rose-50 text-rose-700"
                      >
                        Telat {att.lateMinutes} mnt
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-emerald-200 bg-emerald-50 text-emerald-800"
                      >
                        Tepat Waktu
                      </Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-stone-50 px-3 py-2 text-xs">
                    <div>
                      <span className="text-stone-500">Masuk: </span>
                      <span className="font-mono font-semibold text-stone-900">
                        {formatTimeWib(att.clockInAt)} WIB
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-500">Pulang: </span>
                      <span className="font-mono font-semibold text-stone-900">
                        {att.clockOutAt
                          ? `${formatTimeWib(att.clockOutAt)} WIB`
                          : "Belum"}
                      </span>
                    </div>
                  </div>

                  {att.overtimeStatus !== OVERTIME_STATUS.NONE ||
                  att.overtimeMinutes > 0 ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-600">
                        Lembur: {att.overtimeMinutes} menit
                      </span>
                      <Badge variant="secondary">{otLabel}</Badge>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
