import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function PayrollDetailNotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-12">
      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle>Periode payroll tidak ditemukan</CardTitle>
          <CardDescription>
            Data periode yang Anda cari tidak tersedia atau tidak dimiliki
            bisnis Anda.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/dashboard/payroll">
              <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
              Kembali ke Daftar Payroll
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
