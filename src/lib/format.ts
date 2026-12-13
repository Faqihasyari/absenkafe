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
