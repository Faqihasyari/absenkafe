import { describe, expect, it } from "vitest";
import { formatRupiah, normalizePhone } from "../format";

describe("format & normalisasi telepon", () => {
  it("menormalisasi awalan 0 menjadi 628...", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
  });

  it("menormalisasi +62 dengan spasi menjadi 628...", () => {
    expect(normalizePhone("+62 812 3456 7890")).toBe("6281234567890");
  });

  it("menormalisasi awalan 8 menjadi 628...", () => {
    expect(normalizePhone("81234567890")).toBe("6281234567890");
  });

  it("menolak nomor tidak valid", () => {
    expect(normalizePhone("12345")).toBeNull();
  });

  it("memformat Rupiah tanpa desimal", () => {
    expect(formatRupiah(1234567)).toBe("Rp 1.234.567");
    expect(formatRupiah(-50000)).toBe("-Rp 50.000");
  });
});
