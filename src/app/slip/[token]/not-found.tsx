import { FileX2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function SlipNotFoundPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-stone-50 px-4 py-8">
      <Card className="w-full max-w-md border-stone-200 shadow-sm">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-stone-100 text-stone-600">
            <FileX2 className="size-6" aria-hidden="true" />
          </div>
          <CardTitle>Slip gaji tidak ditemukan</CardTitle>
          <CardDescription>
            Tautan slip gaji tidak valid atau periode penggajian belum
            difinalisasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center text-xs text-stone-500">
            Hubungi Owner atau pengelola bisnis Anda jika memerlukan tautan
            slip terbaru.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
