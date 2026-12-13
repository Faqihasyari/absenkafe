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

export default function TenantNotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-12">
      <Card className="border-stone-200 shadow-xs">
        <CardHeader>
          <CardTitle>Bisnis tidak ditemukan</CardTitle>
          <CardDescription>
            Data bisnis yang Anda cari tidak tersedia atau sudah dihapus.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="min-h-11">
            <Link href="/super-admin">
              <ArrowLeft className="mr-2 size-4" aria-hidden="true" />
              Kembali ke Daftar Bisnis
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
