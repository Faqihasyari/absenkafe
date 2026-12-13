import { describe, expect, it } from "vitest";
import {
  addDaysToDateString,
  getMondayOfWeekWib,
  getWeekDates,
} from "../date";
import { createBranchSchema } from "../validations/branch";
import {
  createEmployeeSchema,
  updateEmployeeSchema,
} from "../validations/employee";
import { assignShiftSchema } from "../validations/roster";
import { createShiftSchema } from "../validations/shift";

describe("Fase 3: helper minggu WIB & validasi data master", () => {
  it("menghitung Senin dan 7 hari minggu secara akurat", () => {
    expect(getMondayOfWeekWib("2026-10-14")).toBe("2026-10-12"); // Rabu -> Senin
    expect(getMondayOfWeekWib("2026-10-18")).toBe("2026-10-12"); // Minggu -> Senin
    expect(addDaysToDateString("2026-10-12", -7)).toBe("2026-10-05");
    expect(getWeekDates("2026-10-12")).toEqual([
      "2026-10-12",
      "2026-10-13",
      "2026-10-14",
      "2026-10-15",
      "2026-10-16",
      "2026-10-17",
      "2026-10-18",
    ]);
  });

  it("memvalidasi koordinat dan rentang radius cabang", () => {
    expect(
      createBranchSchema.safeParse({
        name: "Kafe Pusat",
        address: "Jl. Merdeka No. 1",
        latitude: "-6.7063",
        longitude: "108.5570",
        radiusMeters: "50",
      }).success
    ).toBe(true);

    expect(
      createBranchSchema.safeParse({
        name: "Kafe Pusat",
        address: "Jl. Merdeka",
        latitude: "95",
        longitude: "108.5570",
        radiusMeters: "50",
      }).success
    ).toBe(false);

    expect(
      createBranchSchema.safeParse({
        name: "Kafe Pusat",
        address: "Jl. Merdeka",
        latitude: "-6.7063",
        longitude: "108.5570",
        radiusMeters: "5",
      }).success
    ).toBe(false);
  });

  it("memvalidasi karyawan dan menormalisasi nomor WA serta password opsional saat ubah", () => {
    const created = createEmployeeSchema.safeParse({
      name: "Sari",
      email: "SARI@kafe.id",
      password: "Password123!",
      phone: "0812-3456-7890",
      branchId: "b1",
      salaryType: "DAILY",
      baseSalary: "120000",
      dailyAllowance: "15000",
    });
    expect(created.success).toBe(true);
    if (created.success) {
      expect(created.data.email).toBe("sari@kafe.id");
      expect(created.data.phone).toBe("6281234567890");
    }

    expect(
      updateEmployeeSchema.safeParse({
        employeeId: "u1",
        name: "Sari",
        email: "sari@kafe.id",
        password: "",
        phone: "081234567890",
        branchId: "b1",
        salaryType: "MONTHLY",
        baseSalary: 3000000,
        dailyAllowance: 20000,
      }).success
    ).toBe(true);

    expect(
      updateEmployeeSchema.safeParse({
        employeeId: "u1",
        name: "Sari",
        email: "sari@kafe.id",
        password: "short",
        phone: "081234567890",
        branchId: "b1",
        salaryType: "MONTHLY",
        baseSalary: 3000000,
        dailyAllowance: 20000,
      }).success
    ).toBe(false);
  });

  it("menegakkan aturan isOvernight pada master shift", () => {
    expect(
      createShiftSchema.safeParse({
        name: "Pagi",
        startTime: "08:00",
        endTime: "16:00",
        isOvernight: false,
      }).success
    ).toBe(true);

    expect(
      createShiftSchema.safeParse({
        name: "Malam",
        startTime: "22:00",
        endTime: "06:00",
        isOvernight: true,
      }).success
    ).toBe(true);

    // Lintas hari tidak konsisten
    expect(
      createShiftSchema.safeParse({
        name: "Salah 1",
        startTime: "08:00",
        endTime: "16:00",
        isOvernight: true,
      }).success
    ).toBe(false);

    // Non-overnight endTime < startTime
    expect(
      createShiftSchema.safeParse({
        name: "Salah 2",
        startTime: "22:00",
        endTime: "06:00",
        isOvernight: false,
      }).success
    ).toBe(false);

    // Jam sama ditolak
    expect(
      createShiftSchema.safeParse({
        name: "Salah 3",
        startTime: "08:00",
        endTime: "08:00",
        isOvernight: false,
      }).success
    ).toBe(false);
  });

  it("memvalidasi tanggal roster", () => {
    expect(
      assignShiftSchema.safeParse({
        userId: "u1",
        shiftId: "s1",
        branchId: "b1",
        workDate: "2026-10-12",
      }).success
    ).toBe(true);

    expect(
      assignShiftSchema.safeParse({
        userId: "u1",
        shiftId: "s1",
        branchId: "b1",
        workDate: "2026-02-30",
      }).success
    ).toBe(false);
  });
});
