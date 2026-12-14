const PHONE_PATTERN = /^628[0-9]{7,12}$/;

const numberFormatterId = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

/**
 * Memformat angka bulat menjadi string Rupiah tanpa desimal (contoh: "Rp 1.234.567").
 */
export function formatRupiah(amount: number): string {
  const rounded = Math.trunc(amount);
  const formatted = numberFormatterId.format(Math.abs(rounded));
  return rounded < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

/**
 * Menormalisasi nomor telepon Indonesia ke format 628... dan memvalidasi panjangnya.
 * Mengembalikan null jika input tidak valid.
 */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  let normalized: string;
  if (digits.startsWith("0")) {
    normalized = `62${digits.slice(1)}`;
  } else if (digits.startsWith("62")) {
    normalized = digits;
  } else if (digits.startsWith("8")) {
    normalized = `62${digits}`;
  } else {
    return null;
  }

  return PHONE_PATTERN.test(normalized) ? normalized : null;
}

/**
 * Mengubah teks menjadi segmen nama berkas yang aman (huruf kecil, spasi -> "-", hanya a-z0-9-).
 */
export function slugifyFilenamePart(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getAppBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const base = raw && raw.length > 0 ? raw : "http://localhost:3000";
  return base.replace(/\/+$/, "");
}

export function buildSlipWaUrl(input: {
  phone: string;
  employeeName: string;
  periodName: string;
  publicToken: string;
  appUrl?: string;
}): string {
  const base = (input.appUrl ?? getAppBaseUrl()).replace(/\/+$/, "");
  const slipUrl = `${base}/slip/${input.publicToken}`;
  const message = `Halo ${input.employeeName}, berikut slip gaji Anda untuk periode ${input.periodName}. Silakan buka dan unduh PDF melalui tautan berikut: ${slipUrl}`;
  return `https://wa.me/${input.phone}?text=${encodeURIComponent(message)}`;
}
