import { CalendarDays } from "lucide-react";
import { LeaveForm } from "@/components/karyawan/leave-form";
import { PhotoPreviewDialog } from "@/components/shared/photo-preview-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  LEAVE_TYPE_LABEL,
  REQUEST_STATUS,
  REQUEST_STATUS_LABEL,
  ROLE,
  type LeaveType,
  type RequestStatus,
} from "@/lib/constants";
import { formatDateId, toWorkDate } from "@/lib/date";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export default async function KaryawanIzinPage() {
  const ctx = await requireRole([ROLE.EMPLOYEE]);
  const companyId = ctx.companyId!;
  const today = toWorkDate(new Date());

  const requests = await prisma.leaveRequest.findMany({
    where: {
      companyId,
      userId: ctx.userId,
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
      createdAt: true,
    },
  });

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight text-stone-900">
          Pengajuan Izin & Sakit
        </h1>
        <p className="text-xs text-stone-600">
          Ajukan izin, sakit, atau cuti beserta foto bukti untuk ditinjau
          Owner.
        </p>
      </div>

      <Card className="border-stone-200 shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Buat Pengajuan Baru</CardTitle>
          <CardDescription>
            Pengajuan yang sudah dikirim tidak dapat diubah atau dibatalkan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LeaveForm defaultDate={today} />
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-stone-900">
          Riwayat Pengajuan
        </h2>

        {requests.length === 0 ? (
          <Card className="border-dashed border-stone-300 bg-stone-50/70">
            <CardContent className="flex flex-col items-center py-8 text-center">
              <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-stone-200/70 text-stone-700">
                <CalendarDays className="size-5" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-stone-900">
                Belum ada pengajuan
              </p>
              <p className="mt-1 text-xs text-stone-600">
                Daftar pengajuan izin, sakit, atau cuti Anda akan muncul di
                sini.
              </p>
            </CardContent>
          </Card>
        ) : (
          requests.map((req) => {
            const typeLabel =
              LEAVE_TYPE_LABEL[req.type as LeaveType] ?? req.type;
            const statusLabel =
              REQUEST_STATUS_LABEL[req.status as RequestStatus] ?? req.status;

            const statusClass =
              req.status === REQUEST_STATUS.APPROVED
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : req.status === REQUEST_STATUS.REJECTED
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-amber-200 bg-amber-50 text-amber-800";

            return (
              <Card key={req.id} className="border-stone-200 shadow-xs">
                <CardContent className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{typeLabel}</Badge>
                      <Badge variant="outline" className={statusClass}>
                        {statusLabel}
                      </Badge>
                    </div>
                    <p className="text-xs font-medium text-stone-700">
                      {req.startDate === req.endDate
                        ? formatDateId(req.startDate)
                        : `${formatDateId(req.startDate)} - ${formatDateId(req.endDate)}`}
                    </p>
                    <p className="text-sm text-stone-700">{req.reason}</p>
                  </div>

                  <PhotoPreviewDialog
                    url={req.attachmentUrl}
                    title={`Bukti ${typeLabel}`}
                    description={formatDateId(req.startDate)}
                  />
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
