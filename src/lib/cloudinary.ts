import { v2 as cloudinary } from "cloudinary";
import type { UploadPurpose } from "@/lib/constants";

const OPTIMIZE_SEGMENT = "f_auto,q_auto,w_800,c_limit";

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

  const expectedPrefix = `https://res.cloudinary.com/${cloudName}/`;
  if (!url.startsWith(expectedPrefix)) return false;

  try {
    const parsed = new URL(url);
    return (
      !parsed.pathname.includes("..") &&
      parsed.pathname.includes(`/absenkafe/${companyId}/`)
    );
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
