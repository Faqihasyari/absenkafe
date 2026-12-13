import { CompanyProfileForm } from "@/components/dashboard/company-profile-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROLE } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function CompanyProfilePage() {
  const ctx = await requireRole([ROLE.OWNER]);

  const company = await prisma.company.findUnique({
    where: { id: ctx.companyId! },
    select: { name: true },
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Profil Bisnis
        </h1>
        <p className="text-sm text-stone-600">
          Kelola identitas bisnis Anda yang tampil pada aplikasi dan slip gaji.
        </p>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle className="text-lg">Informasi Bisnis</CardTitle>
          <CardDescription>
            Perubahan nama bisnis langsung berlaku pada seluruh halaman.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CompanyProfileForm
            key={company?.name ?? ""}
            initialName={company?.name ?? ""}
          />
        </CardContent>
      </Card>
    </div>
  );
}
