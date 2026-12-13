import { z } from "zod";
import { LEAVE_TYPE, REQUEST_STATUS } from "@/lib/constants";
import { combineWib, isValidDateString } from "@/lib/date";
import { createTenantPhotoSchema } from "@/lib/validations/attendance";

export function createSubmitLeaveSchema(companyId: string) {
  return z
    .object({
      type: z.enum([LEAVE_TYPE.SICK, LEAVE_TYPE.PERMIT, LEAVE_TYPE.LEAVE], {
        message: "Jenis pengajuan tidak valid.",
      }),
      startDate: z
        .string()
        .trim()
        .refine(isValidDateString, "Tanggal mulai tidak valid."),
      endDate: z
        .string()
        .trim()
        .refine(isValidDateString, "Tanggal selesai tidak valid."),
      reason: z
        .string()
        .trim()
        .min(5, "Alasan minimal 5 karakter.")
        .max(500, "Alasan maksimal 500 karakter."),
      attachmentUrl: createTenantPhotoSchema(companyId),
    })
    .superRefine((data, ctx) => {
      if (data.startDate > data.endDate) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message:
            "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.",
        });
        return;
      }

      const startMs = combineWib(data.startDate, "12:00", 0).getTime();
      const endMs = combineWib(data.endDate, "12:00", 0).getTime();
      const inclusiveDays = Math.round((endMs - startMs) / 86_400_000) + 1;
      if (inclusiveDays > 31) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "Rentang pengajuan maksimal 31 hari.",
        });
      }
    });
}

export const reviewLeaveSchema = z.object({
  leaveId: z.string().trim().min(1, "ID pengajuan tidak valid."),
  status: z.enum([REQUEST_STATUS.APPROVED, REQUEST_STATUS.REJECTED], {
    message: "Status keputusan tidak valid.",
  }),
});
