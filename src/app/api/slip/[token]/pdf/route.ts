import { NextResponse } from "next/server";
import { slugifyFilenamePart } from "@/lib/format";
import { renderPayslipPdfBuffer } from "@/lib/payslip-pdf";
import { getFinalizedPayslipByToken } from "@/lib/public-payslip";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ token: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { token } = await context.params;
  const slip = await getFinalizedPayslipByToken(token);

  if (!slip) {
    return NextResponse.json(
      { message: "Slip gaji tidak ditemukan." },
      { status: 404 }
    );
  }

  try {
    const buffer = await renderPayslipPdfBuffer(slip);
    const slugName = slugifyFilenamePart(slip.employeeName) || "karyawan";
    const slugPeriod = slugifyFilenamePart(slip.periodName) || "periode";
    const filename = `slip-gaji-${slugName}-${slugPeriod}.pdf`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Gagal membuat PDF slip gaji:", error);
    return NextResponse.json(
      { message: "Gagal membuat berkas PDF slip gaji." },
      { status: 500 }
    );
  }
}
