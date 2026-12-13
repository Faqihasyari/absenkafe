import { z } from "zod";
import { isValidDateString } from "@/lib/date";

export const assignShiftSchema = z.object({
  userId: z.string().trim().min(1, "Karyawan wajib dipilih."),
  shiftId: z.string().trim().min(1, "Shift wajib dipilih."),
  branchId: z.string().trim().min(1, "Cabang wajib dipilih."),
  workDate: z
    .string()
    .trim()
    .refine(isValidDateString, "Format tanggal jadwal tidak valid."),
});

export const clearShiftSchema = z.object({
  userId: z.string().trim().min(1, "Karyawan wajib dipilih."),
  workDate: z
    .string()
    .trim()
    .refine(isValidDateString, "Format tanggal jadwal tidak valid."),
});

export type AssignShiftInput = z.infer<typeof assignShiftSchema>;
export type ClearShiftInput = z.infer<typeof clearShiftSchema>;
