import { z } from "zod";
import { SALARY_TYPE } from "@/lib/constants";
import { normalizePhone } from "@/lib/format";

const employeeBaseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama karyawan wajib diisi.")
    .max(100, "Nama karyawan maksimal 100 karakter."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email wajib diisi.")
    .max(254, "Email maksimal 254 karakter.")
    .email("Format email tidak valid."),
  phone: z
    .string()
    .trim()
    .min(1, "Nomor WhatsApp wajib diisi.")
    .refine(
      (val) => normalizePhone(val) !== null,
      "Format nomor WhatsApp tidak valid (contoh: 081234567890)."
    )
    .transform((val) => normalizePhone(val)!),
  branchId: z.string().trim().min(1, "Cabang utama wajib dipilih."),
  salaryType: z.enum([SALARY_TYPE.MONTHLY, SALARY_TYPE.DAILY], {
    message: "Tipe gaji tidak valid.",
  }),
  baseSalary: z.coerce
    .number({ message: "Gaji pokok harus berupa angka." })
    .int("Gaji pokok harus berupa bilangan bulat.")
    .min(0, "Gaji pokok minimal 0.")
    .max(1_000_000_000, "Gaji pokok maksimal Rp 1.000.000.000."),
  dailyAllowance: z.coerce
    .number({ message: "Tunjangan harian harus berupa angka." })
    .int("Tunjangan harian harus berupa bilangan bulat.")
    .min(0, "Tunjangan harian minimal 0.")
    .max(1_000_000_000, "Tunjangan harian maksimal Rp 1.000.000.000."),
});

export const createEmployeeSchema = employeeBaseSchema.extend({
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(72, "Password maksimal 72 karakter."),
});

export const updateEmployeeSchema = employeeBaseSchema.extend({
  employeeId: z.string().trim().min(1, "ID karyawan tidak valid."),
  password: z
    .string()
    .optional()
    .default("")
    .refine(
      (val) => val === "" || (val.length >= 8 && val.length <= 72),
      "Password baru harus 8 sampai 72 karakter."
    ),
});

export const setEmployeeActiveSchema = z.object({
  employeeId: z.string().trim().min(1, "ID karyawan tidak valid."),
  isActive: z.boolean(),
});

export const deleteEmployeeSchema = z.object({
  employeeId: z.string().trim().min(1, "ID karyawan tidak valid."),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
