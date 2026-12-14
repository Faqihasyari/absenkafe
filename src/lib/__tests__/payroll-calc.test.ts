import { describe, expect, it } from "vitest";
import { buildSlipWaUrl, slugifyFilenamePart } from "../format";
import { calculateOvertimePay, calculatePayslip } from "../payroll-calculator";
import {
  addPayslipItemSchema,
  createPeriodSchema,
  savePayrollRuleSchema,
} from "../validations/payroll";

describe("Fase 5: Uang Lembur (04 Bagian 11.4)", () => {
  it("membulatkan ke bawah per absensi tanpa galat floating point", () => {
    expect(calculateOvertimePay(90, 15_000)).toBe(22_500);
    expect(calculateOvertimePay(45, 15_000)).toBe(11_250);
    expect(calculateOvertimePay(100, 15_000)).toBe(25_000);
    expect(calculateOvertimePay(69, 12_000)).toBe(13_800);
    expect(calculateOvertimePay(73, 12_000)).toBe(14_600);
  });
});

describe("Fase 5: Payroll Bulanan & Harian (04 Bagian 11.5 - 11.7)", () => {
  const monthlyAttendances = [
    { lateMinutes: 12, overtimeMinutes: 90, overtimeStatus: "APPROVED" },
    { lateMinutes: 20, overtimeMinutes: 45, overtimeStatus: "APPROVED" },
    { lateMinutes: 0, overtimeMinutes: 100, overtimeStatus: "APPROVED" },
    { lateMinutes: 0, overtimeMinutes: 35, overtimeStatus: "PENDING" },
    { lateMinutes: 0, overtimeMinutes: 40, overtimeStatus: "REJECTED" },
    ...Array.from({ length: 19 }, () => ({
      lateMinutes: 0,
      overtimeMinutes: 0,
      overtimeStatus: "NONE",
    })),
  ];

  const monthlyItems = [
    { type: "EARNING" as const, amount: 100_000 },
    { type: "DEDUCTION" as const, amount: 50_000 },
  ];

  it("menghitung payroll bulanan dengan aturan telat PER_MINUTE", () => {
    const res = calculatePayslip({
      salaryType: "MONTHLY",
      baseSalary: 3_000_000,
      dailyAllowance: 20_000,
      rule: {
        latePenaltyType: "PER_MINUTE",
        latePenaltyAmount: 1_000,
        overtimeRatePerHour: 15_000,
      },
      attendances: monthlyAttendances,
      items: monthlyItems,
    });

    expect(res).toEqual({
      totalPresentDays: 24,
      basePay: 3_000_000,
      totalAllowance: 480_000,
      totalOvertimePay: 58_750,
      totalLateDeduction: 32_000,
      totalManualEarnings: 100_000,
      totalManualDeductions: 50_000,
      manualAdjustment: 50_000,
      netPay: 3_556_750,
    });
  });

  it("menghitung payroll bulanan dengan aturan telat FLAT_PER_EVENT", () => {
    const res = calculatePayslip({
      salaryType: "MONTHLY",
      baseSalary: 3_000_000,
      dailyAllowance: 20_000,
      rule: {
        latePenaltyType: "FLAT_PER_EVENT",
        latePenaltyAmount: 10_000,
        overtimeRatePerHour: 15_000,
      },
      attendances: monthlyAttendances,
      items: monthlyItems,
    });

    expect(res).toEqual({
      totalPresentDays: 24,
      basePay: 3_000_000,
      totalAllowance: 480_000,
      totalOvertimePay: 58_750,
      totalLateDeduction: 20_000,
      totalManualEarnings: 100_000,
      totalManualDeductions: 50_000,
      manualAdjustment: 50_000,
      netPay: 3_568_750,
    });
  });

  it("menghitung payroll harian dengan benar (04 Bagian 11.6)", () => {
    const dailyAttendances = [
      { lateMinutes: 15, overtimeMinutes: 0, overtimeStatus: "NONE" },
      ...Array.from({ length: 21 }, () => ({
        lateMinutes: 0,
        overtimeMinutes: 0,
        overtimeStatus: "NONE",
      })),
    ];

    const res = calculatePayslip({
      salaryType: "DAILY",
      baseSalary: 120_000,
      dailyAllowance: 15_000,
      rule: {
        latePenaltyType: "PER_MINUTE",
        latePenaltyAmount: 1_000,
        overtimeRatePerHour: 0,
      },
      attendances: dailyAttendances,
      items: [],
    });

    expect(res.basePay).toBe(2_640_000);
    expect(res.totalAllowance).toBe(330_000);
    expect(res.totalLateDeduction).toBe(15_000);
    expect(res.netPay).toBe(2_955_000);
  });

  it("menyimpan gaji bersih negatif apa adanya (04 Bagian 11.7)", () => {
    const res = calculatePayslip({
      salaryType: "DAILY",
      baseSalary: 100_000,
      dailyAllowance: 0,
      rule: {
        latePenaltyType: "FLAT_PER_EVENT",
        latePenaltyAmount: 0,
        overtimeRatePerHour: 0,
      },
      attendances: [{ lateMinutes: 0, overtimeMinutes: 0, overtimeStatus: "NONE" }],
      items: [{ type: "DEDUCTION", amount: 150_000 }],
    });

    expect(res.basePay).toBe(100_000);
    expect(res.manualAdjustment).toBe(-150_000);
    expect(res.netPay).toBe(-50_000);
  });

  it("menghitung payroll bulanan tanpa absensi tetap membayar gaji pokok penuh (E-33)", () => {
    const res = calculatePayslip({
      salaryType: "MONTHLY",
      baseSalary: 2_500_000,
      dailyAllowance: 25_000,
      rule: {
        latePenaltyType: "FLAT_PER_EVENT",
        latePenaltyAmount: 10_000,
        overtimeRatePerHour: 15_000,
      },
      attendances: [],
      items: [],
    });

    expect(res.totalPresentDays).toBe(0);
    expect(res.basePay).toBe(2_500_000);
    expect(res.totalAllowance).toBe(0);
    expect(res.netPay).toBe(2_500_000);
  });
});

describe("Fase 5: Helper wa.me, slug PDF, & validasi payroll", () => {
  it("membangun URL wa.me sesuai contoh 04 Bagian 8.3", () => {
    const url = buildSlipWaUrl({
      phone: "6281234567890",
      employeeName: "Budi Santoso",
      periodName: "Oktober 2026",
      publicToken: "3f2b8c1e-5a4d-4e7b-9c10-2d8f6a7b1e90",
      appUrl: "https://absenkafe.example.com/",
    });

    expect(url).toBe(
      "https://wa.me/6281234567890?text=Halo%20Budi%20Santoso%2C%20berikut%20slip%20gaji%20Anda%20untuk%20periode%20Oktober%202026.%20Silakan%20buka%20dan%20unduh%20PDF%20melalui%20tautan%20berikut%3A%20https%3A%2F%2Fabsenkafe.example.com%2Fslip%2F3f2b8c1e-5a4d-4e7b-9c10-2d8f6a7b1e90"
    );
  });

  it("membuat slug nama berkas PDF dengan aman", () => {
    expect(slugifyFilenamePart("Budi Santoso!")).toBe("budi-santoso");
    expect(slugifyFilenamePart("Oktober 2026")).toBe("oktober-2026");
  });

  it("memvalidasi aturan payroll, periode, dan item manual", () => {
    expect(
      savePayrollRuleSchema.safeParse({
        lateGraceMinutes: "5",
        latePenaltyType: "PER_MINUTE",
        latePenaltyAmount: "1000",
        overtimeRatePerHour: "15000",
        overtimeMinMinutes: "30",
      }).success
    ).toBe(true);

    expect(
      createPeriodSchema.safeParse({
        name: "Oktober 2026",
        startDate: "2026-10-31",
        endDate: "2026-10-01",
      }).success
    ).toBe(false);

    expect(
      addPayslipItemSchema.safeParse({
        payslipId: "p1",
        label: "Kasbon",
        type: "DEDUCTION",
        amount: "0",
      }).success
    ).toBe(false);
  });
});
