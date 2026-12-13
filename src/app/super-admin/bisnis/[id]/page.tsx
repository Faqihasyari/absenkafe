import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteTenantDialog } from "@/components/super-admin/delete-tenant-dialog";
import { EditTenantForm } from "@/components/super-admin/edit-tenant-form";
import { ResetOwnerPasswordForm } from "@/components/super-admin/reset-owner-password-form";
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
import { Separator } from "@/components/ui/separator";
import { ROLE } from "@/lib/constants";
import { formatDateId } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type TenantDetailParams = Promise<{ id: string }>;

export default async function TenantDetailPage({
  params,
}: {
  params: TenantDetailParams;
}) {
  await requireRole([ROLE.SUPER_ADMIN]);
  const { id } = await params;

  const company = await prisma.company.findUnique({
    where: { id },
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
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      _count: {
        select: {
          branches: true,
          shifts: true,
          shiftSchedules: true,
          attendances: true,
          leaveRequests: true,
          payrollPeriods: true,
          payslips: true,
        },
      },
    },
  });

  if (!company) {
    notFound();
  }

  const employeeCount = await prisma.user.count({
    where: { companyId: company.id, role: ROLE.EMPLOYEE },
  });

  const owner = company.users[0];
  const canDelete =
    employeeCount === 0 &&
    company._count.branches === 0 &&
    company._count.shifts === 0 &&
    company._count.shiftSchedules === 0 &&
    company._count.attendances === 0 &&
    company._count.leaveRequests === 0 &&
    company._count.payrollPeriods === 0 &&
    company._count.payslips === 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-stone-600">
          <Link href="/super-admin">
            <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
            Kembali ke Daftar Bisnis
          </Link>
        </Button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-stone-900">
                {company.name}
              </h1>
              <TenantStatusBadge status={company.status} />
            </div>
            <p className="text-sm text-stone-600">
              Terdaftar pada {formatDateId(company.createdAt)} | Cabang:{" "}
              {company._count.branches} | Karyawan: {employeeCount}
            </p>
          </div>

          <TenantStatusDialog
            tenantId={company.id}
            businessName={company.name}
            currentStatus={company.status}
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-stone-200 shadow-xs">
          <CardHeader>
            <CardTitle className="text-lg">Informasi Bisnis</CardTitle>
            <CardDescription>
              Perbarui nama bisnis yang tampil pada panel dan slip gaji.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EditTenantForm
              key={company.name}
              tenantId={company.id}
              initialName={company.name}
            />
          </CardContent>
        </Card>

        <Card className="border-stone-200 shadow-xs">
          <CardHeader>
            <CardTitle className="text-lg">Akun Owner</CardTitle>
            <CardDescription>
              Kredensial Owner pertama yang mengelola bisnis ini.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Nama</dt>
                <dd className="font-medium text-stone-900">
                  {owner?.name ?? "-"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Email</dt>
                <dd className="font-medium text-stone-900">
                  {owner?.email ?? "-"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-stone-500">Nomor WA</dt>
                <dd className="font-medium text-stone-900">
                  {owner?.phone ?? "Belum diisi"}
                </dd>
              </div>
            </dl>

            <Separator />

            <ResetOwnerPasswordForm tenantId={company.id} />
          </CardContent>
        </Card>
      </div>

      <Card className="border-rose-200 bg-rose-50/30 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg text-rose-900">Hapus Bisnis</CardTitle>
          <CardDescription>
            Hanya bisnis kosong yang belum memiliki cabang, karyawan, maupun
            data operasional yang dapat dihapus permanen.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteTenantDialog
            tenantId={company.id}
            businessName={company.name}
            canDelete={canDelete}
          />
        </CardContent>
      </Card>
    </div>
  );
}
