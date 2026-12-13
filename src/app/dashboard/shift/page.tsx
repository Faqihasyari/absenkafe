import { Clock } from "lucide-react";
import { DeleteShiftDialog } from "@/components/dashboard/delete-shift-dialog";
import { ShiftFormDialog } from "@/components/dashboard/shift-form-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function ShiftsPage() {
  const ctx = await requireRole([ROLE.OWNER]);

  const shifts = await prisma.shift.findMany({
    where: { companyId: ctx.companyId! },
    orderBy: [{ startTime: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      startTime: true,
      endTime: true,
      isOvernight: true,
      _count: {
        select: { shiftSchedules: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Master Shift
          </h1>
          <p className="text-sm text-stone-600">
            Atur jam kerja harian maupun shift malam lintas hari (WIB).
          </p>
        </div>

        <ShiftFormDialog />
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Daftar Shift</CardTitle>
          <CardDescription>
            Shift yang sudah ditetapkan ke jadwal tidak dapat dihapus.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {shifts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <Clock className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Belum ada master shift
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Buat master shift seperti Pagi, Siang, atau Malam untuk mulai
                menyusun roster mingguan.
              </p>
              <div className="mt-5">
                <ShiftFormDialog />
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Shift</TableHead>
                    <TableHead>Jam Kerja</TableHead>
                    <TableHead>Jenis</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shifts.map((shift) => {
                    const inUse = shift._count.shiftSchedules > 0;
                    return (
                      <TableRow
                        key={shift.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell className="font-medium text-stone-900">
                          {shift.name}
                        </TableCell>
                        <TableCell className="font-mono text-sm text-stone-700">
                          {shift.startTime} - {shift.endTime} WIB
                        </TableCell>
                        <TableCell>
                          {shift.isOvernight ? (
                            <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">
                              Lintas Hari
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Hari yang Sama</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-2">
                            <ShiftFormDialog shift={shift} />
                            <DeleteShiftDialog
                              shiftId={shift.id}
                              shiftName={shift.name}
                              inUse={inUse}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
