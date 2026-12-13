import { MapPin } from "lucide-react";
import { BranchFormDialog } from "@/components/dashboard/branch-form-dialog";
import { DeleteBranchDialog } from "@/components/dashboard/delete-branch-dialog";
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

export default async function BranchesPage() {
  const ctx = await requireRole([ROLE.OWNER]);

  const branches = await prisma.branch.findMany({
    where: { companyId: ctx.companyId! },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      address: true,
      latitude: true,
      longitude: true,
      radiusMeters: true,
      _count: {
        select: {
          users: true,
          shiftSchedules: true,
          attendances: true,
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Daftar Cabang
          </h1>
          <p className="text-sm text-stone-600">
            Kelola lokasi outlet, titik koordinat GPS, dan radius absensi
            karyawan.
          </p>
        </div>

        <BranchFormDialog />
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Cabang Terdaftar</CardTitle>
          <CardDescription>
            Anda dapat menambahkan satu atau banyak cabang sesuai jumlah outlet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {branches.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <MapPin className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Belum ada data cabang
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Tambahkan cabang pertama terlebih dahulu sebelum mendaftarkan
                karyawan.
              </p>
              <div className="mt-5">
                <BranchFormDialog />
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Cabang</TableHead>
                    <TableHead>Alamat</TableHead>
                    <TableHead>Koordinat</TableHead>
                    <TableHead>Radius</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {branches.map((branch) => {
                    const inUse =
                      branch._count.users > 0 ||
                      branch._count.shiftSchedules > 0 ||
                      branch._count.attendances > 0;
                    return (
                      <TableRow
                        key={branch.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell className="font-medium text-stone-900">
                          {branch.name}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-stone-600">
                          {branch.address}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-stone-600">
                          {branch.latitude}, {branch.longitude}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {branch.radiusMeters} m
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-2">
                            <BranchFormDialog branch={branch} />
                            <DeleteBranchDialog
                              branchId={branch.id}
                              branchName={branch.name}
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
