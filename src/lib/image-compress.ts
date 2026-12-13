import type { UploadPurpose } from "@/lib/constants";

export async function compressCanvasToJpeg(
  sourceWidth: number,
  sourceHeight: number,
  drawSource: (ctx: CanvasRenderingContext2D, width: number, height: number) => void,
  maxWidth = 800,
  quality = 0.8
): Promise<Blob> {
  const scale = sourceWidth > maxWidth ? maxWidth / sourceWidth : 1;
  const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
  const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Perangkat tidak mendukung pemrosesan gambar.");
  }

  drawSource(ctx, targetWidth, targetHeight);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Gagal mengompresi foto."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality
    );
  });
}

export async function compressImageFileToJpeg(
  file: File,
  maxWidth = 800,
  quality = 0.8
): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Berkas gambar tidak dapat dibaca."));
      image.src = objectUrl;
    });

    const blob = await compressCanvasToJpeg(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      maxWidth,
      quality
    );

    return new File([blob], "bukti-izin.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadPhotoToCloudinary(
  file: Blob,
  purpose: UploadPurpose
): Promise<string> {
  const formData = new FormData();
  const filename =
    purpose === "ATTENDANCE_PHOTO" ? "absen.jpg" : "bukti-izin.jpg";
  formData.append("file", file, filename);
  formData.append("purpose", purpose);

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const data = (await response.json()) as { url?: string; message?: string };
  if (!response.ok || !data.url) {
    throw new Error(data.message ?? "Gagal mengunggah foto.");
  }

  return data.url;
}
