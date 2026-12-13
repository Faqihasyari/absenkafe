import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildOptimizedUrl, isValidTenantCloudinaryUrl } from "../cloudinary";
import { combineWib } from "../date";
import { distanceMeters } from "../haversine";
import {
  calculateAttendanceLate,
  calculateAttendanceOvertime,
} from "../payroll-calculator";
import { createSubmitLeaveSchema } from "../validations/leave";

describe("Fase 4: Haversine (04 Bagian 11.1)", () => {
  const branchLat = -6.7063;
  const branchLng = 108.557;
  const radius = 50;

  it("mengembalikan 0.00 m pada koordinat identik", () => {
    expect(distanceMeters(branchLat, branchLng, branchLat, branchLng)).toBeCloseTo(
      0,
      2
    );
  });

  it("menerima posisi 33.13 m dalam radius 50 m", () => {
    const dist = distanceMeters(-6.7063, 108.5573, branchLat, branchLng);
    expect(Math.abs(dist - 33.13)).toBeLessThanOrEqual(0.05);
    expect(dist).toBeLessThanOrEqual(radius);
  });

  it("menolak posisi 121.48 m dan menghitung selisih 72 m", () => {
    const dist = distanceMeters(-6.7063, 108.5581, branchLat, branchLng);
    expect(Math.abs(dist - 121.48)).toBeLessThanOrEqual(0.05);
    expect(Math.ceil(dist - radius)).toBe(72);
  });

  it("menolak posisi 132.32 m dan menghitung selisih 83 m", () => {
    const dist = distanceMeters(-6.70511, 108.557, branchLat, branchLng);
    expect(Math.abs(dist - 132.32)).toBeLessThanOrEqual(0.05);
    expect(Math.ceil(dist - radius)).toBe(83);
  });
});

describe("Fase 4: Telat & Lembur Shift Pagi (04 Bagian 11.2)", () => {
  const workDate = "2026-10-12";
  const lateGraceMinutes = 5;
  const overtimeMinMinutes = 30;

  it("menghitung keterlambatan sesuai batas toleransi", () => {
    expect(
      calculateAttendanceLate({
        clockInAt: combineWib(workDate, "07:58", 0),
        workDate,
        shiftStartTime: "08:00",
        lateGraceMinutes,
      }).lateMinutes
    ).toBe(0);

    // 08:05:30 -> rawLate = 5 <= 5 -> 0
    expect(
      calculateAttendanceLate({
        clockInAt: new Date(combineWib(workDate, "08:05", 0).getTime() + 30_000),
        workDate,
        shiftStartTime: "08:00",
        lateGraceMinutes,
      }).lateMinutes
    ).toBe(0);

    expect(
      calculateAttendanceLate({
        clockInAt: combineWib(workDate, "08:06", 0),
        workDate,
        shiftStartTime: "08:00",
        lateGraceMinutes,
      }).lateMinutes
    ).toBe(6);

    expect(
      calculateAttendanceLate({
        clockInAt: new Date(combineWib(workDate, "08:12", 0).getTime() + 40_000),
        workDate,
        shiftStartTime: "08:00",
        lateGraceMinutes,
      }).lateMinutes
    ).toBe(12);
  });

  it("menghitung lembur sesuai syarat minimal", () => {
    expect(
      calculateAttendanceOvertime({
        clockOutAt: combineWib(workDate, "15:30", 0),
        workDate,
        shiftEndTime: "16:00",
        isOvernight: false,
        overtimeMinMinutes,
      })
    ).toEqual({ overtimeMinutes: 0, overtimeStatus: "NONE" });

    expect(
      calculateAttendanceOvertime({
        clockOutAt: combineWib(workDate, "16:20", 0),
        workDate,
        shiftEndTime: "16:00",
        isOvernight: false,
        overtimeMinMinutes,
      })
    ).toEqual({ overtimeMinutes: 0, overtimeStatus: "NONE" });

    expect(
      calculateAttendanceOvertime({
        clockOutAt: combineWib(workDate, "16:30", 0),
        workDate,
        shiftEndTime: "16:00",
        isOvernight: false,
        overtimeMinMinutes,
      })
    ).toEqual({ overtimeMinutes: 30, overtimeStatus: "PENDING" });

    expect(
      calculateAttendanceOvertime({
        clockOutAt: combineWib(workDate, "17:45", 0),
        workDate,
        shiftEndTime: "16:00",
        isOvernight: false,
        overtimeMinMinutes,
      })
    ).toEqual({ overtimeMinutes: 105, overtimeStatus: "PENDING" });
  });
});

describe("Fase 4: Shift Lintas Hari (04 Bagian 11.3)", () => {
  const workDate = "2026-10-10";

  it("menghitung telat dan lembur melewati tengah malam dengan benar", () => {
    expect(
      calculateAttendanceLate({
        clockInAt: combineWib("2026-10-10", "21:55", 0),
        workDate,
        shiftStartTime: "22:00",
        lateGraceMinutes: 5,
      }).lateMinutes
    ).toBe(0);

    expect(
      calculateAttendanceOvertime({
        clockOutAt: combineWib("2026-10-11", "06:10", 0),
        workDate,
        shiftEndTime: "06:00",
        isOvernight: true,
        overtimeMinMinutes: 30,
      })
    ).toEqual({ overtimeMinutes: 0, overtimeStatus: "NONE" });

    expect(
      calculateAttendanceOvertime({
        clockOutAt: combineWib("2026-10-11", "07:00", 0),
        workDate,
        shiftEndTime: "06:00",
        isOvernight: true,
        overtimeMinMinutes: 30,
      })
    ).toEqual({ overtimeMinutes: 60, overtimeStatus: "PENDING" });
  });
});

describe("Fase 4: Cloudinary URL & Validasi Izin", () => {
  const origCloud = process.env.CLOUDINARY_CLOUD_NAME;

  beforeEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";
  });

  afterEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = origCloud;
  });

  it("menyisipkan transformasi optimasi setelah /upload/", () => {
    expect(
      buildOptimizedUrl(
        "https://res.cloudinary.com/demo-cloud/image/upload/v123/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg"
      )
    ).toBe(
      "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto,w_800,c_limit/v123/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg"
    );
  });

  it("memvalidasi kepemilikan URL Cloudinary tenant dan menolak tenant lain", () => {
    expect(
      isValidTenantCloudinaryUrl(
        "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto,w_800,c_limit/v1/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg",
        "compA"
      )
    ).toBe(true);

    expect(
      isValidTenantCloudinaryUrl(
        "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto,w_800,c_limit/v1/absenkafe/compB/ATTENDANCE_PHOTO/u1.jpg",
        "compA"
      )
    ).toBe(false);

    expect(
      isValidTenantCloudinaryUrl("https://evil.example.com/photo.jpg", "compA")
    ).toBe(false);
  });

  it("memvalidasi rentang tanggal izin maksimal 31 hari", () => {
    const schema = createSubmitLeaveSchema("compA");
    const validUrl =
      "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto,w_800,c_limit/v1/absenkafe/compA/LEAVE_PROOF/u1.jpg";

    expect(
      schema.safeParse({
        type: "SICK",
        startDate: "2026-10-01",
        endDate: "2026-10-31",
        reason: "Demam tinggi dan butuh istirahat.",
        attachmentUrl: validUrl,
      }).success
    ).toBe(true);

    expect(
      schema.safeParse({
        type: "LEAVE",
        startDate: "2026-10-01",
        endDate: "2026-11-05",
        reason: "Cuti panjang melebihi batas.",
        attachmentUrl: validUrl,
      }).success
    ).toBe(false);
  });
});
