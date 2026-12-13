import { Building2, Plus } from "lucide-react";
import Link from "next/link";
import { TenantStatusBadge } from "@/components/super-admin/tenant-status-badge";
import { TenantStatusDialog } from "@/components/super-admin/tenant-status-dialog";
import { Button } from "@/components/ui/button";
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
import { COMPANY_STATUS, ROLE } from "@/lib/constants";
import { formatDateId } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function SuperAdminHomePage() {
  await requireRole([ROLE.SUPER_ADMIN]);

  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      status: true,
      createdAt: true,
      users: {
        where: { role: ROLE.OWNER },
        orderBy: { createdAt: "asc" },
        take: 1,
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  const totalCount = companies.length;
  const activeCount = companies.filter(
    (c) => c.status === COMPANY_STATUS.ACTIVE
  ).length;
  const suspendedCount = totalCount - activeCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Daftar Bisnis
          </h1>
          <p className="text-sm text-stone-600">
            Kelola tenant kafe atau toko beserta status akses Owner dan
            karyawan.
          </p>
        </div>

        <Button
          asChild
          className="min-h-11 transition-all duration-150 active:scale-[0.98]"
        >
          <Link href="/super-admin/bisnis/baru">
            <Plus className="mr-2 size-4" aria-hidden="true" />
            Tambah Bisnis
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-stone-200 transition-shadow duration-200 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription>Total Bisnis</CardDescription>
            <CardTitle className="text-3xl font-bold tabular-nums">
              {totalCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-stone-200 transition-shadow duration-200 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription>Bisnis Aktif</CardDescription>
            <CardTitle className="text-3xl font-bold text-emerald-700 tabular-nums">
              {activeCount}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-stone-200 transition-shadow duration-200 hover:shadow-md">
          <CardHeader className="pb-2">
            <CardDescription>Ditangguhkan</CardDescription>
            <CardTitle className="text-3xl font-bold text-rose-700 tabular-nums">
              {suspendedCount}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Bisnis Terdaftar</CardTitle>
          <CardDescription>
            Setiap bisnis baru otomatis memiliki aturan payroll bawaan dan satu
            akun Owner.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {companies.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <Building2 className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Belum ada bisnis terdaftar
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Daftarkan bisnis pertama beserta akun Owner agar mereka dapat
                mulai mengelola cabang dan absensi karyawan.
              </p>
              <Button
                asChild
                className="mt-5 min-h-11 transition-all duration-150 active:scale-[0.98]"
              >
                <Link href="/super-admin/bisnis/baru">
                  <Plus className="mr-2 size-4" aria-hidden="true" />
                  Tambah Bisnis Pertama
                </Link>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Bisnis</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Email Owner</TableHead>
                    <TableHead>Tanggal Dibuat</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {companies.map((company) => {
                    const owner = company.users[0];
                    return (
                      <TableRow
                        key={company.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell className="font-medium text-stone-900">
                          {company.name}
                        </TableCell>
                        <TableCell>
                          <TenantStatusBadge status={company.status} />
                        </TableCell>
                        <TableCell className="text-stone-700">
                          {owner?.name ?? "-"}
                        </TableCell>
                        <TableCell className="text-stone-600">
                          {owner?.email ?? "-"}
                        </TableCell>
                        <TableCell className="text-stone-600">
                          {formatDateId(company.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-2">
                            <TenantStatusDialog
                              tenantId={company.id}
                              businessName={company.name}
                              currentStatus={company.status}
                            />
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="min-h-9 transition-all duration-150 active:scale-[0.98]"
                            >
                              <Link href={`/super-admin/bisnis/${company.id}`}>
                                Detail
                              </Link>
                            </Button>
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
