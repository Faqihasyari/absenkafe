import { NextResponse } from "next/server";
import { z } from "zod";
import {
  detectImageMimeFromBuffer,
  uploadImageBuffer,
} from "@/lib/cloudinary";
import { ROLE, UPLOAD_PURPOSE } from "@/lib/constants";
import { requireApiRole } from "@/lib/session";

const MAX_FILE_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const purposeSchema = z.enum([
  UPLOAD_PURPOSE.ATTENDANCE_PHOTO,
  UPLOAD_PURPOSE.LEAVE_PROOF,
]);

export async function POST(request: Request) {
  const authResult = await requireApiRole([ROLE.EMPLOYEE]);
  if (!authResult.ok) {
    return authResult.response;
  }

  const { session } = authResult;
  if (!session.companyId) {
    return NextResponse.json(
      { message: "Sesi tidak valid. Silakan masuk kembali." },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const purposeRaw = formData.get("purpose");

    const parsedPurpose = purposeSchema.safeParse(purposeRaw);
    if (!parsedPurpose.success) {
      return NextResponse.json(
        { message: "Tujuan unggahan foto tidak valid." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { message: "Berkas foto wajib dipilih." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          message:
            "Tipe berkas tidak didukung. Gunakan foto JPEG, PNG, atau WebP.",
        },
        { status: 415 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { message: "Ukuran foto melebihi batas maksimal 3 MB." },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedMime = detectImageMimeFromBuffer(buffer);
    if (!detectedMime) {
      return NextResponse.json(
        {
          message:
            "Isi berkas bukan gambar JPEG, PNG, atau WebP yang valid.",
        },
        { status: 415 }
      );
    }

    const url = await uploadImageBuffer(buffer, {
      companyId: session.companyId,
      userId: session.userId,
      purpose: parsedPurpose.data,
    });

    return NextResponse.json({ url }, { status: 200 });
  } catch (error) {
    console.error("Gagal mengunggah foto ke Cloudinary:", error);
    return NextResponse.json(
      { message: "Gagal mengunggah foto. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
