import { z } from "zod";
import { COMPANY_STATUS } from "@/lib/constants";
import { normalizePhone } from "@/lib/format";

const tenantIdField = z.string().trim().min(1, "ID bisnis tidak valid.");

const businessNameField = z
  .string()
  .trim()
  .min(1, "Nama bisnis wajib diisi.")
  .max(100, "Nama bisnis maksimal 100 karakter.");

const passwordField = z
  .string()
  .min(8, "Password minimal 8 karakter.")
  .max(72, "Password maksimal 72 karakter.");

const optionalPhoneField = z
  .string()
  .optional()
  .default("")
  .transform((val) => val.trim())
  .refine(
    (val) => val === "" || normalizePhone(val) !== null,
    "Format nomor WhatsApp tidak valid (contoh: 081234567890)."
  )
  .transform((val) => (val === "" ? null : normalizePhone(val)!));

export const createTenantSchema = z.object({
  businessName: businessNameField,
  ownerName: z
    .string()
    .trim()
    .min(1, "Nama Owner wajib diisi.")
    .max(100, "Nama Owner maksimal 100 karakter."),
  ownerEmail: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email Owner wajib diisi.")
    .max(254, "Email maksimal 254 karakter.")
    .email("Format email tidak valid."),
  ownerPassword: passwordField,
  ownerPhone: optionalPhoneField,
});

export const updateTenantSchema = z.object({
  tenantId: tenantIdField,
  businessName: businessNameField,
});

export const setTenantStatusSchema = z.object({
  tenantId: tenantIdField,
  status: z.enum([COMPANY_STATUS.ACTIVE, COMPANY_STATUS.SUSPENDED], {
    message: "Status bisnis tidak valid.",
  }),
});

export const resetOwnerPasswordSchema = z.object({
  tenantId: tenantIdField,
  newPassword: passwordField,
});

export const deleteEmptyTenantSchema = z.object({
  tenantId: tenantIdField,
});

export type CreateTenantInput = z.infer<typeof createTenantSchema>;
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;
export type SetTenantStatusInput = z.infer<typeof setTenantStatusSchema>;
export type ResetOwnerPasswordInput = z.infer<typeof resetOwnerPasswordSchema>;
