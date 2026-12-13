import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { LeaveReviewActions } from "@/components/dashboard/leave-review-actions";
import { PhotoPreviewDialog } from "@/components/shared/photo-preview-dialog";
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
  LEAVE_TYPE_LABEL,
  REQUEST_STATUS,
  REQUEST_STATUS_LABEL,
  ROLE,
  type LeaveType,
  type RequestStatus,
} from "@/lib/constants";
import { formatDateId } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

type IzinSearchParams = Promise<{ status?: string }>;

const STATUS_TABS = [
  { key: REQUEST_STATUS.PENDING, label: "Menunggu" },
  { key: REQUEST_STATUS.APPROVED, label: "Disetujui" },
  { key: REQUEST_STATUS.REJECTED, label: "Ditolak" },
  { key: "ALL", label: "Semua" },
];

export default async function OwnerIzinPage({
  searchParams,
}: {
  searchParams: IzinSearchParams;
}) {
  const ctx = await requireRole([ROLE.OWNER]);
  const companyId = ctx.companyId!;
  const params = await searchParams;

  const activeFilter =
    params.status &&
    STATUS_TABS.some((tab) => tab.key === params.status)
      ? params.status
      : REQUEST_STATUS.PENDING;

  const requests = await prisma.leaveRequest.findMany({
    where: {
      companyId,
      ...(activeFilter !== "ALL" ? { status: activeFilter } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      type: true,
      startDate: true,
      endDate: true,
      reason: true,
      attachmentUrl: true,
      status: true,
      user: { select: { name: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900">
          Persetujuan Izin & Sakit
        </h1>
        <p className="text-sm text-stone-600">
          Tinjau pengajuan karyawan beserta foto bukti dan tentukan keputusan.
        </p>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader className="space-y-4">
          <div>
            <CardTitle className="text-lg">Daftar Pengajuan</CardTitle>
            <CardDescription>
              Pengajuan yang disetujui atau ditolak bersifat final sebagai
              catatan kehadiran.
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => (
              <Button
                key={tab.key}
                asChild
                size="sm"
                variant={activeFilter === tab.key ? "default" : "outline"}
                className="min-h-9"
              >
                <Link
                  href={
                    tab.key === REQUEST_STATUS.PENDING
                      ? "/dashboard/izin"
                      : `/dashboard/izin?status=${tab.key}`
                  }
                >
                  {tab.label}
                </Link>
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50/70 px-6 py-12 text-center">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <CalendarDays className="size-6" aria-hidden="true" />
              </div>
              <h2 className="text-base font-semibold text-stone-900">
                Tidak ada pengajuan izin
              </h2>
              <p className="mt-1 max-w-sm text-sm text-stone-600">
                Belum ada pengajuan izin, sakit, atau cuti pada status ini.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Karyawan</TableHead>
                    <TableHead>Jenis</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Alasan</TableHead>
                    <TableHead>Bukti</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((req) => {
                    const typeLabel =
                      LEAVE_TYPE_LABEL[req.type as LeaveType] ?? req.type;
                    const statusLabel =
                      REQUEST_STATUS_LABEL[req.status as RequestStatus] ??
                      req.status;

                    const statusClass =
                      req.status === REQUEST_STATUS.APPROVED
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : req.status === REQUEST_STATUS.REJECTED
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : "border-amber-200 bg-amber-50 text-amber-800";

                    return (
                      <TableRow
                        key={req.id}
                        className="transition-colors duration-150 hover:bg-stone-50/90"
                      >
                        <TableCell className="font-medium text-stone-900">
                          {req.user.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{typeLabel}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-stone-600">
                          {req.startDate === req.endDate
                            ? formatDateId(req.startDate)
                            : `${formatDateId(req.startDate)} - ${formatDateId(req.endDate)}`}
                        </TableCell>
                        <TableCell className="max-w-xs text-stone-700">
                          {req.reason}
                        </TableCell>
                        <TableCell>
                          <PhotoPreviewDialog
                            url={req.attachmentUrl}
                            title={`Bukti ${typeLabel} - ${req.user.name}`}
                            description={formatDateId(req.startDate)}
                          />
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={statusClass}>
                            {statusLabel}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {req.status === REQUEST_STATUS.PENDING ? (
                            <LeaveReviewActions
                              leaveId={req.id}
                              employeeName={req.user.name}
                            />
                          ) : (
                            <span className="block text-right text-xs text-stone-400">
                              Selesai
                            </span>
                          )}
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
