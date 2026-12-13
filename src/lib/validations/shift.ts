import { z } from "zod";
import { isValidTimeString } from "@/lib/date";

const shiftBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama shift wajib diisi.")
    .max(100, "Nama shift maksimal 100 karakter."),
  startTime: z
    .string()
    .trim()
    .refine(isValidTimeString, "Format jam mulai harus HH:mm (24 jam)."),
  endTime: z
    .string()
    .trim()
    .refine(isValidTimeString, "Format jam selesai harus HH:mm (24 jam)."),
  isOvernight: z.boolean(),
});

function validateShiftOvernight(
  data: { startTime: string; endTime: string; isOvernight: boolean },
  ctx: z.RefinementCtx
) {
  if (data.startTime === data.endTime) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "Jam selesai tidak boleh sama dengan jam mulai.",
    });
    return;
  }

  if (!data.isOvernight && data.endTime <= data.startTime) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message:
        "Untuk shift hari yang sama, jam selesai harus lebih besar dari jam mulai.",
    });
  }

  if (data.isOvernight && data.endTime >= data.startTime) {
    ctx.addIssue({
      code: "custom",
      path: ["endTime"],
      message:
        "Untuk shift lintas hari, jam selesai harus lebih kecil dari jam mulai.",
    });
  }
}

export const createShiftSchema = shiftBaseSchema.superRefine(
  validateShiftOvernight
);

export const updateShiftSchema = shiftBaseSchema
  .extend({
    shiftId: z.string().trim().min(1, "ID shift tidak valid."),
  })
  .superRefine(validateShiftOvernight);

export const deleteShiftSchema = z.object({
  shiftId: z.string().trim().min(1, "ID shift tidak valid."),
});

export type CreateShiftInput = z.infer<typeof createShiftSchema>;
export type UpdateShiftInput = z.infer<typeof updateShiftSchema>;
