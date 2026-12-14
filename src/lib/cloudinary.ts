import { v2 as cloudinary } from "cloudinary";
import { UPLOAD_PURPOSE, type UploadPurpose } from "@/lib/constants";

const OPTIMIZE_SEGMENT = "f_auto,q_auto,w_800,c_limit";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Konfigurasi Cloudinary belum lengkap di environment server."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return cloudName;
}

export type SupportedImageMime = "image/jpeg" | "image/png" | "image/webp";

/**
 * Memeriksa magic bytes buffer agar tipe berkas benar-benar JPEG, PNG, atau WebP
 * dan tidak hanya mengandalkan header Content-Type dari klien.
 */
export function detectImageMimeFromBuffer(
  buffer: Buffer
): SupportedImageMime | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

export function buildOptimizedUrl(secureUrl: string): string {
  const marker = "/upload/";
  const idx = secureUrl.indexOf(marker);
  if (idx === -1) return secureUrl;

  const afterMarker = secureUrl.slice(idx + marker.length);
  if (afterMarker.startsWith(OPTIMIZE_SEGMENT)) {
    return secureUrl;
  }

  return `${secureUrl.slice(0, idx + marker.length)}${OPTIMIZE_SEGMENT}/${afterMarker}`;
}

export function isValidTenantCloudinaryUrl(
  url: string,
  companyId: string
): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  if (!cloudName || !companyId) return false;

  if (
    /[?#\s\\]/.test(url) ||
    url.includes("..") ||
    /%2e|%2f|%5c/i.test(url)
  ) {
    return false;
  }

  try {
    const parsed = new URL(url);
    if (
      parsed.protocol !== "https:" ||
      parsed.hostname !== "res.cloudinary.com" ||
      parsed.search !== "" ||
      parsed.hash !== ""
    ) {
      return false;
    }

    const purposes = `${escapeRegExp(UPLOAD_PURPOSE.ATTENDANCE_PHOTO)}|${escapeRegExp(UPLOAD_PURPOSE.LEAVE_PROOF)}`;
    const pattern = new RegExp(
      `^/${escapeRegExp(cloudName)}/image/upload/(?:${escapeRegExp(OPTIMIZE_SEGMENT)}/)?(?:v\\d+/)?absenkafe/${escapeRegExp(companyId)}/(?:${purposes})/[a-zA-Z0-9_-]+\\.(?:jpg|jpeg|png|webp)$`
    );

    return pattern.test(parsed.pathname);
  } catch {
    return false;
  }
}

export async function uploadImageBuffer(
  buffer: Buffer,
  options: {
    companyId: string;
    userId: string;
    purpose: UploadPurpose;
  }
): Promise<string> {
  getCloudinaryConfig();

  const folder = `absenkafe/${options.companyId}/${options.purpose}`;
  const publicId = `${options.userId}-${Date.now()}`;

  const secureUrl = await new Promise<string>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 800, crop: "limit" }],
      },
      (error, result) => {
        if (error || !result?.secure_url) {
          reject(error ?? new Error("Unggahan Cloudinary gagal."));
          return;
        }
        resolve(result.secure_url);
      }
    );

    stream.end(buffer);
  });

  return buildOptimizedUrl(secureUrl);
}
