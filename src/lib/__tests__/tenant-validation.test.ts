import { describe, expect, it } from "vitest";
import {
  createTenantSchema,
  resetOwnerPasswordSchema,
  setTenantStatusSchema,
  updateTenantSchema,
} from "../validations/tenant";

describe("tenant validation schemas", () => {
  it("menerima input valid dan menormalisasi email serta nomor WA opsional", () => {
    const parsed = createTenantSchema.safeParse({
      businessName: "  Kafe Senja  ",
      ownerName: "  Budi Santoso ",
      ownerEmail: "  Budi@Senja.COM ",
      ownerPassword: "Password123!",
      ownerPhone: "0812-3456-7890",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.businessName).toBe("Kafe Senja");
      expect(parsed.data.ownerName).toBe("Budi Santoso");
      expect(parsed.data.ownerEmail).toBe("budi@senja.com");
      expect(parsed.data.ownerPhone).toBe("6281234567890");
    }
  });

  it("mengubah nomor WA kosong menjadi null", () => {
    const parsed = createTenantSchema.safeParse({
      businessName: "Kafe Senja",
      ownerName: "Budi",
      ownerEmail: "budi@senja.com",
      ownerPassword: "Password123!",
      ownerPhone: "   ",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.ownerPhone).toBeNull();
    }
  });

  it("menolak password kurang dari 8 karakter dan nomor WA tidak valid", () => {
    const parsed = createTenantSchema.safeParse({
      businessName: "Kafe Senja",
      ownerName: "Budi",
      ownerEmail: "budi@senja.com",
      ownerPassword: "short",
      ownerPhone: "12345",
    });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      expect(fields.ownerPassword?.[0]).toBe("Password minimal 8 karakter.");
      expect(fields.ownerPhone?.[0]).toContain("Format nomor WhatsApp");
    }
  });

  it("memvalidasi updateTenantSchema, setTenantStatusSchema, dan resetOwnerPasswordSchema", () => {
    expect(
      updateTenantSchema.safeParse({ tenantId: "c1", businessName: "Toko Maju" })
        .success
    ).toBe(true);
    expect(
      setTenantStatusSchema.safeParse({ tenantId: "c1", status: "SUSPENDED" })
        .success
    ).toBe(true);
    expect(
      setTenantStatusSchema.safeParse({ tenantId: "c1", status: "INVALID" })
        .success
    ).toBe(false);
    expect(
      resetOwnerPasswordSchema.safeParse({
        tenantId: "c1",
        newPassword: "123",
      }).success
    ).toBe(false);
  });
});
