import { z } from "zod";
import {
  LATE_PENALTY_TYPE,
  PAYSLIP_ITEM_TYPE,
  REQUEST_STATUS,
} from "@/lib/constants";
import { isValidDateString } from "@/lib/date";

const nonNegativeMoneyField = (label: string) =>
  z.coerce
    .number({ message: `${label} harus berupa angka.` })
    .int(`${label} harus berupa bilangan bulat.`)
    .min(0, `${label} minimal 0.`)
    .max(1_000_000_000, `${label} maksimal Rp 1.000.000.000.`);

export const savePayrollRuleSchema = z.object({
  lateGraceMinutes: z.coerce
    .number({ message: "Toleransi telat harus berupa angka." })
    .int("Toleransi telat harus berupa bilangan bulat.")
    .min(0, "Toleransi telat minimal 0 menit.")
    .max(1440, "Toleransi telat maksimal 1440 menit."),
  latePenaltyType: z.enum(
    [LATE_PENALTY_TYPE.FLAT_PER_EVENT, LATE_PENALTY_TYPE.PER_MINUTE],
    { message: "Tipe potongan telat tidak valid." }
  ),
  latePenaltyAmount: nonNegativeMoneyField("Nominal potongan telat"),
  overtimeRatePerHour: nonNegativeMoneyField("Tarif lembur per jam"),
  overtimeMinMinutes: z.coerce
    .number({ message: "Minimal menit lembur harus berupa angka." })
    .int("Minimal menit lembur harus berupa bilangan bulat.")
    .min(0, "Minimal menit lembur minimal 0 menit.")
    .max(1440, "Minimal menit lembur maksimal 1440 menit."),
});

export const reviewOvertimeSchema = z.object({
  attendanceId: z.string().trim().min(1, "ID absensi tidak valid."),
  status: z.enum([REQUEST_STATUS.APPROVED, REQUEST_STATUS.REJECTED], {
    message: "Status keputusan lembur tidak valid.",
  }),
});

const periodBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama periode wajib diisi.")
    .max(100, "Nama periode maksimal 100 karakter."),
  startDate: z
    .string()
    .trim()
    .refine(isValidDateString, "Tanggal mulai tidak valid."),
  endDate: z
    .string()
    .trim()
    .refine(isValidDateString, "Tanggal selesai tidak valid."),
});

function validatePeriodDates(
  data: { startDate: string; endDate: string },
  ctx: z.RefinementCtx
) {
  if (data.startDate > data.endDate) {
    ctx.addIssue({
      code: "custom",
      path: ["endDate"],
      message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.",
    });
  }
}

export const createPeriodSchema =
  periodBaseSchema.superRefine(validatePeriodDates);

export const updatePeriodSchema = periodBaseSchema
  .extend({
    periodId: z.string().trim().min(1, "ID periode tidak valid."),
  })
  .superRefine(validatePeriodDates);

export const periodIdSchema = z.object({
  periodId: z.string().trim().min(1, "ID periode tidak valid."),
});

const payslipItemBaseSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Nama komponen wajib diisi.")
    .max(100, "Nama komponen maksimal 100 karakter."),
  type: z.enum([PAYSLIP_ITEM_TYPE.EARNING, PAYSLIP_ITEM_TYPE.DEDUCTION], {
    message: "Jenis komponen tidak valid.",
  }),
  amount: z.coerce
    .number({ message: "Nominal harus berupa angka." })
    .int("Nominal harus berupa bilangan bulat.")
    .min(1, "Nominal harus lebih besar dari 0.")
    .max(1_000_000_000, "Nominal maksimal Rp 1.000.000.000."),
});

export const addPayslipItemSchema = payslipItemBaseSchema.extend({
  payslipId: z.string().trim().min(1, "ID slip gaji tidak valid."),
});

export const updatePayslipItemSchema = payslipItemBaseSchema.extend({
  itemId: z.string().trim().min(1, "ID komponen tidak valid."),
});

export const deletePayslipItemSchema = z.object({
  itemId: z.string().trim().min(1, "ID komponen tidak valid."),
});
