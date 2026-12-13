import { AlertCircle, Users } from "lucide-react";
import Link from "next/link";
import {
  DeleteEmployeeDialog,
  EmployeeStatusDialog,
} from "@/components/dashboard/employee-actions-dialogs";
import { EmployeeFilters } from "@/components/dashboard/employee-filters";
import { EmployeeFormDialog } from "@/components/dashboard/employee-form-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import {
  ROLE,
  SALARY_TYPE_LABEL,
  type SalaryType,
} from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type EmployeesSearchParams = Promise<{ cabang?: string; q?: string }>;

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: EmployeesSearchParams;
}) {
  const ctx = await requireRole([ROLE.OWNER]);
  const companyId = ctx.companyId!;
  const params = await searchParams;

  const selectedBranchId = params.cabang?.trim() ?? "";
  const query = params.q?.trim() ?? "";

  const [branches, allEmployees] = await Promise.all([
    prisma.branch.findMany({
      where: { companyId },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: {
        companyId,
        role: ROLE.EMPLOYEE,
        ...(selectedBranchId ? { branchId: selectedBranchId } : {}),
      },
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        branchId: true,
        salaryType: true,
        baseSalary: true,
        dailyAllowance: true,
        isActive: true,
        branch: { select: { name: true } },
        _count: {
          select: {
            shiftSchedules: true,
            attendances: true,
            leaveRequests: true,
            payslips: true,
          },
        },
      },
    }),
  ]);

  const normalizedQuery = query.toLowerCase();
  const employees = normalizedQuery
    ? allEmployees.filter((emp) =>
        emp.name.toLowerCase().includes(normalizedQuery)
      )
    : allEmployees;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Daftar Karyawan
          </h1>
          <p className="text-sm text-stone-600">
            Kelola akun karyawan, cabang utama, skema gaji, dan tunjangan
            harian.
          </p>
        </div>

        <EmployeeFormDialog branches={branches} />
      </div>

      {branches.length === 0 ? (
        <Alert>
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Buat minimal satu cabang terlebih dahulu sebelum menambahkan
              karyawan.
            </span>
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/cabang">Buka Menu Cabang</Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <Card className="border-stone-200 shadow-xs">
        <CardHeader className="space-y-4">
          <div>
            <CardTitle className="text-lg">Karyawan Terdaftar</CardTitle>
            <CardDescription>
              Karyawan yang sudah memiliki riwayat absensi/payroll hanya dapat
              dinonaktifkan.
            </CardDescription>
          </div>

          <EmployeeFilters
            branches={branches}
            initialBranchId={selectedBranchId}
            initialQuery={query}
          />
        </CardHeader>
        <CardContent>
          {employees.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <Users className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                {allEmployees.length === 0 && !selectedBranchId && !query
                  ? "Belum ada data karyawan"
                  : "Tidak ada karyawan yang cocok"}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                {allEmployees.length === 0 && !selectedBranchId && !query
                  ? "Tambahkan karyawan agar mereka dapat login dari HP dan dijadwalkan pada roster."
                  : "Coba ubah kata kunci pencarian atau pilih cabang lain."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Cabang</TableHead>
                    <TableHead>Tipe Gaji</TableHead>
                    <TableHead>Gaji Pokok</TableHead>
                    <TableHead>Tunjangan</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((emp) => {
                    const hasHistory =
                      emp._count.shiftSchedules > 0 ||
                      emp._count.attendances > 0 ||
                      emp._count.leaveRequests > 0 ||
                      emp._count.payslips > 0;
                    const salaryLabel =
                      SALARY_TYPE_LABEL[emp.salaryType as SalaryType] ??
                      emp.salaryType;

                    return (
                      <TableRow
                        key={emp.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell className="font-medium text-stone-900">
                          {emp.name}
                        </TableCell>
                        <TableCell className="text-stone-600">
                          {emp.email}
                        </TableCell>
                        <TableCell className="text-stone-700">
                          {emp.branch?.name ?? "-"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{salaryLabel}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-stone-800">
                          {formatRupiah(emp.baseSalary)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-stone-600">
                          {formatRupiah(emp.dailyAllowance)}/hari
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              emp.isActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-stone-200 bg-stone-100 text-stone-600"
                            }
                          >
                            {emp.isActive ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-2">
                            <EmployeeFormDialog
                              branches={branches}
                              employee={emp}
                            />
                            <EmployeeStatusDialog
                              employeeId={emp.id}
                              employeeName={emp.name}
                              isActive={emp.isActive}
                            />
                            <DeleteEmployeeDialog
                              employeeId={emp.id}
                              employeeName={emp.name}
                              hasHistory={hasHistory}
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
