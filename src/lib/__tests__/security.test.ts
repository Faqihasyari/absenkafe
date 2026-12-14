import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  detectImageMimeFromBuffer,
  isValidTenantCloudinaryUrl,
} from "../cloudinary";
import { isValidPublicSlipToken } from "../public-payslip";
import {
  buildLoginRateLimitKey,
  createLoginRateLimiter,
  getClientIpFromHeaders,
} from "../rate-limit";

describe("Security: Validasi Ketat URL Cloudinary (M1)", () => {
  const origCloud = process.env.CLOUDINARY_CLOUD_NAME;

  beforeEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";
  });

  afterEach(() => {
    process.env.CLOUDINARY_CLOUD_NAME = origCloud;
  });

  it("menerima URL upload resmi milik tenant untuk absensi dan izin", () => {
    expect(
      isValidTenantCloudinaryUrl(
        "https://res.cloudinary.com/demo-cloud/image/upload/f_auto,q_auto,w_800,c_limit/v1700000/absenkafe/compA/ATTENDANCE_PHOTO/u1-123.jpg",
        "compA"
      )
    ).toBe(true);

    expect(
      isValidTenantCloudinaryUrl(
        "https://res.cloudinary.com/demo-cloud/image/upload/absenkafe/compA/LEAVE_PROOF/u1-123.png",
        "compA"
      )
    ).toBe(true);
  });

  it("menolak bypass image/fetch, raw/upload, nested tenant, dan traversal", () => {
    const attacks = [
      "https://res.cloudinary.com/demo-cloud/image/fetch/https://evil.com/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg",
      "https://res.cloudinary.com/demo-cloud/raw/upload/v1/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg",
      "https://res.cloudinary.com/demo-cloud/video/upload/v1/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg",
      "https://res.cloudinary.com/demo-cloud/image/upload/v1/absenkafe/compB/x/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg",
      "https://res.cloudinary.com/demo-cloud/image/upload/v1/absenkafe/compA/ATTENDANCE_PHOTO/u1.svg",
      "https://res.cloudinary.com/demo-cloud/image/upload/v1/absenkafe/compA/ATTENDANCE_PHOTO/u1.pdf",
      "https://res.cloudinary.com/demo-cloud/image/upload/v1/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg?evil=1",
      "https://res.cloudinary.com/demo-cloud/image/upload/v1/absenkafe/compA/ATTENDANCE_PHOTO/..%2fcompB%2fu1.jpg",
      "https://res.cloudinary.com/demo-cloud/image/upload/v1/absenkafe/compA/OTHER/u1.jpg",
      "http://res.cloudinary.com/demo-cloud/image/upload/v1/absenkafe/compA/ATTENDANCE_PHOTO/u1.jpg",
    ];

    for (const url of attacks) {
      expect(isValidTenantCloudinaryUrl(url, "compA")).toBe(false);
    }
  });
});

describe("Security: Deteksi Magic-Bytes Gambar Upload (M2)", () => {
  it("mengenali header magic bytes JPEG, PNG, dan WebP", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const webp = Buffer.concat([
      Buffer.from("RIFF", "ascii"),
      Buffer.from([0x24, 0x00, 0x00, 0x00]),
      Buffer.from("WEBP", "ascii"),
    ]);

    expect(detectImageMimeFromBuffer(jpeg)).toBe("image/jpeg");
    expect(detectImageMimeFromBuffer(png)).toBe("image/png");
    expect(detectImageMimeFromBuffer(webp)).toBe("image/webp");
  });

  it("menolak SVG, PDF, RIFF non-WebP, dan buffer kosong", () => {
    const svg = Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>");
    const pdf = Buffer.from("%PDF-1.7\n");
    const wav = Buffer.concat([
      Buffer.from("RIFF", "ascii"),
      Buffer.from([0x00, 0x00, 0x00, 0x00]),
      Buffer.from("WAVE", "ascii"),
    ]);

    expect(detectImageMimeFromBuffer(svg)).toBeNull();
    expect(detectImageMimeFromBuffer(pdf)).toBeNull();
    expect(detectImageMimeFromBuffer(wav)).toBeNull();
    expect(detectImageMimeFromBuffer(Buffer.alloc(0))).toBeNull();
  });
});

describe("Security: Rate Limiter Login Sliding Window (H1)", () => {
  it("memblokir setelah 10 percobaan gagal dan membuka kembali setelah window lewat atau reset", () => {
    const limiter = createLoginRateLimiter({
      maxAttempts: 10,
      windowMs: 15 * 60 * 1000,
      sweepIntervalOps: 5,
    });
    const key = buildLoginRateLimitKey("203.0.113.10", "Owner@Kafe.id ");
    expect(key).toBe("203.0.113.10:owner@kafe.id");

    const t0 = 1_000_000;
    for (let i = 0; i < 9; i++) {
      const status = limiter.recordFailure(key, t0 + i * 1000);
      expect(status.limited).toBe(false);
    }

    const tenth = limiter.recordFailure(key, t0 + 9_000);
    expect(tenth.limited).toBe(true);
    expect(limiter.check(key, t0 + 10_000).limited).toBe(true);

    // Setelah 15 menit dari percobaan paling awal terlewati, slot terbuka kembali
    expect(limiter.check(key, t0 + 15 * 60 * 1000 + 1).limited).toBe(false);

    // Reset langsung menghapus catatan
    limiter.recordFailure(key, t0 + 16 * 60 * 1000);
    limiter.reset(key);
    expect(limiter.size()).toBe(0);
  });

  it("membersihkan entri kadaluarsa secara berkala dan mengekstrak IP header", () => {
    const limiter = createLoginRateLimiter({
      maxAttempts: 3,
      windowMs: 1000,
      sweepIntervalOps: 3,
    });

    limiter.recordFailure("ip1:a@b.com", 100);
    limiter.recordFailure("ip2:c@d.com", 100);
    // Setelah melewati windowMs dan trigger sweep
    limiter.check("ip3:e@f.com", 5000);
    expect(limiter.size()).toBe(0);

    const hdrs = new Headers({
      "x-forwarded-for": "198.51.100.7, 10.0.0.1",
    });
    expect(getClientIpFromHeaders(hdrs)).toBe("198.51.100.7");
    expect(getClientIpFromHeaders(new Headers({ "x-real-ip": "192.0.2.5" }))).toBe(
      "192.0.2.5"
    );
    expect(getClientIpFromHeaders(new Headers())).toBe("unknown");
  });
});

describe("Security: Validasi Token UUID Slip Publik (L3)", () => {
  it("hanya menerima format UUID yang valid", () => {
    expect(
      isValidPublicSlipToken("550e8400-e29b-41d4-a716-446655440000")
    ).toBe(true);
    expect(isValidPublicSlipToken("bukan-uuid")).toBe(false);
    expect(isValidPublicSlipToken("")).toBe(false);
    expect(isValidPublicSlipToken("../etc/passwd")).toBe(false);
  });
});
