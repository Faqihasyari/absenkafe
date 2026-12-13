import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { CreateTenantForm } from "@/components/super-admin/create-tenant-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROLE } from "@/lib/constants";
import { requireRole } from "@/lib/session";

export default async function NewTenantPage() {
  await requireRole([ROLE.SUPER_ADMIN]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-stone-600">
          <Link href="/super-admin">
            <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
            Kembali ke Daftar Bisnis
          </Link>
        </Button>
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">
            Tambah Bisnis Baru
          </h1>
          <p className="text-sm text-stone-600">
            Daftarkan bisnis baru sekaligus akun Owner pertama dalam satu
            langkah.
          </p>
        </div>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Data Bisnis dan Owner</CardTitle>
          <CardDescription>
            Aturan payroll bawaan akan dibuat otomatis dengan status bisnis
            Aktif.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateTenantForm />
        </CardContent>
      </Card>
    </div>
  );
}
