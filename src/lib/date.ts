const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function isValidDateString(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isValidTimeString(value: string): boolean {
  return TIME_PATTERN.test(value);
}

/**
 * Mengonversi instant UTC ke tanggal kerja WIB berformat "YYYY-MM-DD".
 */
export function toWorkDate(instant: Date): string {
  const shifted = new Date(instant.getTime() + WIB_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = pad2(shifted.getUTCMonth() + 1);
  const day = pad2(shifted.getUTCDate());
  return `${year}-${month}-${day}`;
}

/**
 * Menggabungkan tanggal kerja "YYYY-MM-DD" dan jam "HH:mm" (WIB, UTC+07:00) menjadi Date UTC.
 */
export function combineWib(
  workDate: string,
  time: string,
  addDays: 0 | 1 = 0
): Date {
  const dateMatch = DATE_PATTERN.exec(workDate);
  const timeMatch = TIME_PATTERN.exec(time);
  if (!dateMatch || !isValidDateString(workDate)) {
    throw new Error(`Tanggal tidak valid: ${workDate}`);
  }
  if (!timeMatch) {
    throw new Error(`Jam tidak valid: ${time}`);
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);

  const utcMs =
    Date.UTC(year, month - 1, day + addDays, hour, minute, 0, 0) - WIB_OFFSET_MS;
  return new Date(utcMs);
}

/**
 * Menghitung selisih menit penuh (pembulatan ke bawah). Mengembalikan 0 jika later <= earlier.
 */
export function diffMinutes(later: Date, earlier: Date): number {
  if (later.getTime() <= earlier.getTime()) return 0;
  return Math.floor((later.getTime() - earlier.getTime()) / 60000);
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const noon = combineWib(dateStr, "12:00", 0);
  return toWorkDate(new Date(noon.getTime() + days * DAY_MS));
}

/**
 * Mengembalikan tanggal Senin ("YYYY-MM-DD" WIB) dari minggu yang memuat dateStr.
 * Jika dateStr kosong atau tidak valid, memakai tanggal hari ini (WIB).
 */
export function getMondayOfWeekWib(dateStr?: string): string {
  const baseDate =
    dateStr && isValidDateString(dateStr) ? dateStr : toWorkDate(new Date());
  const noon = combineWib(baseDate, "12:00", 0);
  const shiftedDay = new Date(noon.getTime() + WIB_OFFSET_MS).getUTCDay();
  const diffToMonday = shiftedDay === 0 ? -6 : 1 - shiftedDay;
  return addDaysToDateString(baseDate, diffToMonday);
}

/**
 * Mengembalikan 7 tanggal berurutan ("YYYY-MM-DD") dimulai dari tanggal Senin.
 */
export function getWeekDates(mondayStr: string): string[] {
  return Array.from({ length: 7 }, (_, i) =>
    addDaysToDateString(mondayStr, i)
  );
}

const dateFormatterId = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

const shortDayDateFormatterId = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Asia/Jakarta",
});

const timeFormatterWib = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

export function formatDateId(value: Date | string): string {
  const date =
    typeof value === "string" ? combineWib(value, "12:00", 0) : value;
  return dateFormatterId.format(date);
}

export function formatShortDayDateId(dateStr: string): string {
  return shortDayDateFormatterId.format(combineWib(dateStr, "12:00", 0));
}

export function formatTimeWib(instant: Date): string {
  return timeFormatterWib.format(instant).replace(".", ":");
}
