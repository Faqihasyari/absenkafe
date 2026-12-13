import { describe, expect, it } from "vitest";
import { combineWib, diffMinutes, formatDateId, toWorkDate } from "../date";

describe("date helpers (WIB)", () => {
  it("toWorkDate mengonversi waktu UTC sebelum tengah malam WIB", () => {
    expect(toWorkDate(new Date("2026-10-10T14:55:00Z"))).toBe("2026-10-10");
  });

  it("toWorkDate mengonversi waktu UTC setelah lewat tengah malam WIB", () => {
    expect(toWorkDate(new Date("2026-10-10T17:30:00Z"))).toBe("2026-10-11");
  });

  it("combineWib menggabungkan tanggal dan jam pada hari yang sama", () => {
    expect(combineWib("2026-10-10", "22:00", 0).toISOString()).toBe(
      "2026-10-10T15:00:00.000Z"
    );
  });

  it("combineWib mendukung addDays = 1 untuk shift lintas hari", () => {
    expect(combineWib("2026-10-10", "06:00", 1).toISOString()).toBe(
      "2026-10-10T23:00:00.000Z"
    );
  });

  it("diffMinutes membulatkan selisih ke bawah ke menit penuh", () => {
    const start = new Date("2026-10-10T01:00:00.000Z");
    const end = new Date("2026-10-10T01:05:59.000Z");
    expect(diffMinutes(end, start)).toBe(5);
  });

  it("formatDateId menampilkan tanggal dalam Bahasa Indonesia", () => {
    expect(formatDateId("2026-10-10")).toBe("10 Oktober 2026");
  });
});
