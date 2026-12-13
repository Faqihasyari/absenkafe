# 04 — Logika Bisnis AbsenKafe

> **Dokumen ini adalah otoritas tertinggi untuk rumus dan aturan.** Bila terjadi konflik dengan dokumen lain, dokumen ini yang berlaku.
> **Dokumen terkait:** `03_DATABASE_SCHEMA.md` (kolom yang dipakai), `02_ARCHITECTURE.md` (urutan eksekusi server).
> **Implementasi:** fungsi murni di `src/lib/haversine.ts` dan `src/lib/payroll-calculator.ts`; helper waktu di `src/lib/date.ts`.
> Blok "pseudocode" di bawah adalah **spesifikasi algoritma**, bukan kode siap salin. Seluruh vektor uji pada Bagian 11 wajib lulus.

---

## 1. Konvensi Umum

### 1.1 Zona Waktu (Keputusan K-01)

- Seluruh jam shift (`startTime`, `endTime`) dan tanggal kerja (`workDate`) ditafsirkan dalam **WIB (UTC+07:00)**. WIB tidak memiliki waktu musim panas, sehingga offset tetap `+07:00`.
- `DateTime` di database disimpan UTC (perilaku bawaan Prisma).
- MVP hanya mendukung WIB (tidak ada pengaturan zona waktu per bisnis).

### 1.2 Fungsi Waktu Baku (`src/lib/date.ts`)

```text
toWorkDate(instant: Date) -> "YYYY-MM-DD"
    Geser instant +7 jam, lalu ambil bagian tanggal (UTC) dari hasil geseran.

combineWib(workDate: "YYYY-MM-DD", time: "HH:mm", addDays: 0 | 1) -> Date
    Instant untuk (workDate + addDays hari) pukul `time` WIB.
    Contoh: combineWib("2026-10-10", "22:00", 0) = 2026-10-10T22:00:00+07:00

diffMinutes(later: Date, earlier: Date) -> integer
    floor( (later.getTime() - earlier.getTime()) / 60000 )
    Hanya dipakai bila later >= earlier. Hasil dibulatkan ke bawah ke menit penuh.

scheduledStart(schedule) = combineWib(workDate, shift.startTime, 0)
scheduledEnd(schedule)   = combineWib(workDate, shift.endTime, shift.isOvernight ? 1 : 0)
```

### 1.3 Aturan Angka

- Semua nilai uang adalah bilangan bulat Rupiah. Satu-satunya pembulatan adalah `Math.floor` pada uang lembur (Bagian 5.3).
- Durasi (menit) selalu bilangan bulat, dihitung dari selisih `DateTime` penuh, **bukan** dari perbandingan string jam.
- Konstanta: `OPEN_ATTENDANCE_WINDOW_HOURS = 18`.

### 1.4 Sumber Waktu

`clockInAt` dan `clockOutAt` **selalu waktu server saat permintaan diterima**. Waktu dari perangkat klien tidak dipakai.

---

## 2. Validasi Radius GPS (Rumus Haversine)

### 2.1 Rumus

Koordinat perangkat `(lat1, lon1)` dan koordinat cabang tujuan `(lat2, lon2)`, jari-jari bumi `R = 6.371.000` meter, sudut dalam derajat:

```text
φ1 = lat1 × π / 180
φ2 = lat2 × π / 180
Δφ = (lat2 − lat1) × π / 180
Δλ = (lon2 − lon1) × π / 180

a = sin²(Δφ / 2) + cos(φ1) × cos(φ2) × sin²(Δλ / 2)
jarak (meter) = 2 × R × atan2( √a , √(1 − a) )
```

Kontrak fungsi: `distanceMeters(lat1, lon1, lat2, lon2): number` (nilai desimal, tidak dibulatkan di dalam fungsi).

### 2.2 Aturan Ketat

| Kondisi | Hasil |
|---|---|
| `jarak > branch.radiusMeters` | **Tolak.** Server mengembalikan HTTP `400` (Server Action: `ok: false`) dan **tidak menyimpan data absensi apa pun**. |
| `jarak ≤ branch.radiusMeters` | Lanjut ke langkah berikutnya (jarak tepat sama dengan radius **diizinkan**). |

- Perbandingan memakai jarak desimal **tanpa pembulatan**.
- Pesan galat (Bahasa Indonesia): `"Absen ditolak. Posisi Anda berada {selisih} meter di luar radius cabang."` dengan `selisih = Math.ceil(jarak − radiusMeters)`.
  - Contoh: jarak 121,48 m, radius 50 m → `selisih = 72` → "Absen ditolak. Posisi Anda berada 72 meter di luar radius cabang."
- Berlaku identik untuk **absen masuk** (terhadap cabang tujuan, Bagian 3.1 langkah 3) dan **absen pulang** (terhadap `attendance.branchId`).
- Validasi masukan koordinat: `latitude ∈ [−90, 90]`, `longitude ∈ [−180, 180]`, keduanya angka berhingga. Tidak valid → "Lokasi tidak valid. Aktifkan GPS dan coba lagi."
- Akurasi GPS perangkat (`coords.accuracy`) tidak dipakai pada MVP.

### 2.3 Keterbatasan yang Diterima

Foto yang sudah terunggah ke Cloudinary sebelum absen ditolak tidak dirujuk oleh database (tidak ada baris `Attendance` dibuat). Pembersihan berkas yatim di Cloudinary tidak dibangun pada MVP.

---

## 3. Alur Absen Masuk & Pulang

### 3.1 Absen Masuk (`clockIn`)

Urutan langkah (berhenti pada galat pertama):

1. `now = waktu server`; `workDate = toWorkDate(now)`.
2. Cari `ShiftSchedule` dengan `userId = sesi` dan `workDate` (sertakan `shift` dan `branch`).
3. **Tentukan cabang tujuan:**
   - ada jadwal → `schedule.branch`;
   - tidak ada jadwal → `user.branch` (cabang utama);
   - keduanya tidak ada → galat "Anda belum ditetapkan ke cabang. Hubungi Owner."
4. **Validasi radius** (Bagian 2). Di luar radius → tolak, selesai.
5. **Cek absen terbuka:** ada `Attendance` milik karyawan dengan `clockOutAt = null` dan `clockInAt ≥ now − 18 jam` → galat "Anda masih memiliki absen masuk yang belum diselesaikan. Lakukan Absen Pulang terlebih dahulu."
6. **Cek duplikat hari:** ada `Attendance` dengan `(userId, workDate)` yang sama → galat "Anda sudah melakukan absen masuk pada tanggal ini."
7. **Hitung `lateMinutes`** (Bagian 4) bila ada jadwal; bila tidak ada jadwal `lateMinutes = 0`.
8. **Simpan** `Attendance`:
   - `companyId`, `userId` dari sesi; `branchId` = cabang tujuan; `shiftScheduleId` = id jadwal atau `null`;
   - `workDate`, `clockInAt = now`, `clockInPhotoUrl`, `clockInLat`, `clockInLng`, `lateMinutes`;
   - `clockOutAt = null`, `overtimeMinutes = 0`, `overtimeStatus = "NONE"`.
   - Pelanggaran unique `(userId, workDate)` saat penyimpanan (permintaan ganda bersamaan) diperlakukan sebagai galat langkah 6.

### 3.2 Absen Pulang (`clockOut`)

1. `now = waktu server`.
2. **Cari absen terbuka:** `Attendance` milik karyawan dengan `clockOutAt = null` dan `clockInAt ≥ now − 18 jam`, urut `clockInAt` terbaru, ambil satu (sertakan `branch`, `shiftSchedule.shift`). Tidak ada → galat "Tidak ada absen masuk yang terbuka. Lakukan Absen Masuk terlebih dahulu."
3. **Validasi radius** terhadap `attendance.branch` (Bagian 2). Di luar radius → tolak, **record absen masuk tidak diubah**.
4. **Hitung lembur** (Bagian 5.1) bila `attendance.shiftSchedule` ada.
5. **Perbarui** record yang sama (bukan baris baru) menggunakan pembaruan bersyarat `{ id, companyId, userId, clockOutAt: null }`:
   `clockOutAt = now`, `clockOutPhotoUrl`, `overtimeMinutes`, `overtimeStatus`.
   - Jumlah baris terpengaruh 0 → galat "Absen pulang sudah tercatat."

### 3.3 Shift Lintas Hari (Overnight)

Contoh baku: `Shift { startTime: "22:00", endTime: "06:00", isOvernight: true }`, jadwal `workDate = "2026-10-10"`.

| Peristiwa | Waktu (WIB) | Perlakuan sistem |
|---|---|---|
| Jadwal mulai | 2026-10-10 22:00 | `scheduledStart = 2026-10-10T22:00+07:00` |
| Jadwal selesai | 2026-10-11 06:00 | `scheduledEnd = 2026-10-11T06:00+07:00` (`addDays = 1` karena `isOvernight`) |
| Absen masuk | 2026-10-10 **21:55** | `workDate = "2026-10-10"`, `clockInAt` tersimpan, `lateMinutes = 0` (datang lebih awal). |
| Absen pulang | 2026-10-11 **06:10** | Mencari `Attendance` terbuka dalam 18 jam terakhir → menemukan record `workDate = "2026-10-10"` → **menempel pada record tersebut**, tidak membuat baris baru. Selisih terhadap `scheduledEnd` = 10 menit. |

Aturan:
- Pencarian absen pulang **tidak** memakai `workDate = hari ini`; hanya memakai kondisi `clockOutAt = null` dan jendela 18 jam.
- Durasi kerja dan lembur selalu dari selisih `DateTime` penuh.
- Penentuan `workDate` saat absen masuk adalah tanggal WIB dari `clockInAt`. Karyawan shift malam yang absen masuk setelah lewat tengah malam tercatat pada tanggal absen masuknya dan memakai jadwal pada tanggal tersebut (bila ada).

### 3.4 Absen Tanpa Jadwal (Keputusan K-03)

- Diperbolehkan. `shiftScheduleId = null`, `lateMinutes = 0`, `overtimeMinutes = 0`, `overtimeStatus = "NONE"`.
- Validasi radius memakai cabang utama karyawan (`user.branchId`).
- Absen tetap dihitung sebagai hari hadir pada payroll (Bagian 7).

### 3.5 Absen Terlalu Awal / Pulang Lebih Cepat

- Tidak ada batas waktu paling awal absen masuk; datang lebih awal menghasilkan `lateMinutes = 0`.
- Pulang sebelum jam selesai shift **tidak** menghasilkan potongan maupun lembur (tidak ada aturan potongan pulang cepat pada blueprint).

### 3.6 Absen Terbuka yang Tidak Ditutup

Bila karyawan lupa absen pulang dan 18 jam berlalu, record tetap `clockOutAt = null` selamanya: tetap dihitung sebagai hari hadir, `overtimeMinutes = 0`. Karyawan dapat absen masuk pada tanggal berikutnya (langkah 5 Bagian 3.1 hanya memeriksa jendela 18 jam). Tidak ada fitur koreksi absensi pada MVP.

### 3.7 Tabel Pesan Galat Absensi

| Kondisi | Pesan |
|---|---|
| Di luar radius | `Absen ditolak. Posisi Anda berada {n} meter di luar radius cabang.` |
| Tanpa cabang | `Anda belum ditetapkan ke cabang. Hubungi Owner.` |
| Absen terbuka sudah ada | `Anda masih memiliki absen masuk yang belum diselesaikan. Lakukan Absen Pulang terlebih dahulu.` |
| Sudah absen pada tanggal itu | `Anda sudah melakukan absen masuk pada tanggal ini.` |
| Tidak ada absen terbuka | `Tidak ada absen masuk yang terbuka. Lakukan Absen Masuk terlebih dahulu.` |
| Absen pulang ganda | `Absen pulang sudah tercatat.` |
| Foto tidak valid | `Foto tidak valid. Silakan ambil ulang foto.` |
| Koordinat tidak valid | `Lokasi tidak valid. Aktifkan GPS dan coba lagi.` |

---

## 4. Perhitungan Keterlambatan

### 4.1 Rumus (saat absen masuk, jika ada jadwal)

```text
rawLate = max(0, diffMinutes(clockInAt, scheduledStart))     // 0 bila datang tepat waktu atau lebih awal
lateMinutes = (rawLate <= rule.lateGraceMinutes) ? 0 : rawLate
```

- Bila `rawLate` melebihi toleransi, `lateMinutes` disimpan **sebesar selisih penuh** (toleransi tidak dikurangkan) — Keputusan K-04.
- `diffMinutes` membulatkan ke bawah: keterlambatan 5 menit 59 detik dengan toleransi 5 menit → `rawLate = 5` → `lateMinutes = 0`.
- Aturan `PayrollRule` yang dipakai adalah aturan tenant **pada saat absen masuk**. Bila tenant belum mengubah aturan, nilai bawaan berlaku (toleransi 0).

### 4.2 Potongan Keterlambatan (dihitung saat payroll, Bagian 7.4)

| `latePenaltyType` | Potongan per periode |
|---|---|
| `FLAT_PER_EVENT` | `jumlah absensi dengan lateMinutes > 0` × `latePenaltyAmount` |
| `PER_MINUTE` | `(jumlah seluruh lateMinutes)` × `latePenaltyAmount` |

(`PER_MINUTE` secara harfiah sama dengan rumus blueprint: potongan tiap kejadian = `lateMinutes × latePenaltyAmount`, lalu dijumlahkan.)

Aturan `PayrollRule` yang dipakai untuk **potongan** adalah aturan tenant pada saat **payroll dihitung**.

---

## 5. Perhitungan Lembur & Persetujuan Owner

### 5.1 Penentuan Lembur (saat absen pulang, jika ada jadwal)

```text
overtimeRaw = diffMinutes(clockOutAt, scheduledEnd)     // dihitung hanya bila clockOutAt > scheduledEnd

jika clockOutAt > scheduledEnd
   DAN overtimeRaw >= rule.overtimeMinMinutes
   DAN overtimeRaw > 0:
        overtimeMinutes = overtimeRaw          // selisih penuh (Keputusan K-04)
        overtimeStatus  = "PENDING"
selain itu:
        overtimeMinutes = 0
        overtimeStatus  = "NONE"
```

- Contoh: `scheduledEnd = 16:00`, `overtimeMinMinutes = 30`, pulang 16:20 → `NONE`; pulang 16:30 → 30 menit `PENDING`; pulang 17:45 → 105 menit `PENDING`.
- Tanpa jadwal: tidak ada lembur (Bagian 3.4).

### 5.2 Persetujuan Owner (`reviewOvertime`)

- Daftar kerja Owner: `Attendance` dengan `overtimeStatus = "PENDING"` (halaman `/dashboard/lembur`).
- Owner memilih **Setujui** (`APPROVED`) atau **Tolak** (`REJECTED`) per absensi. Keputusan bersifat final.
- Hanya transisi `PENDING → APPROVED` dan `PENDING → REJECTED` yang sah.
- Ditolak bila `workDate` absensi berada dalam rentang periode payroll berstatus `FINALIZED` ("Periode payroll sudah difinalisasi. Status lembur tidak dapat diubah.").
- Lembur dengan status `PENDING`, `REJECTED`, dan `NONE` **tidak** masuk perhitungan gaji.

### 5.3 Rumus Uang Lembur (Keputusan K-05)

Hanya untuk `Attendance` dengan `overtimeStatus === "APPROVED"`:

```text
overtimePay(attendance) = Math.floor( (overtimeMinutes × overtimeRatePerHour) / 60 )
totalOvertimePay        = jumlah overtimePay seluruh absensi APPROVED pada periode
```

- Formula blueprint `Math.floor((overtimeMinutes / 60) × overtimeRatePerHour)` secara matematis **identik**. Bentuk di atas **wajib** dipakai karena perkaliannya memakai bilangan bulat dan menghindari galat floating point.
- Bukti perlunya: 69 menit × Rp 12.000/jam = tepat Rp 13.800. Bentuk `(69 / 60) × 12000` pada floating point menghasilkan 13799,999… dan `Math.floor` memberi 13.799 (salah).
- Pembulatan dilakukan **per absensi**, lalu dijumlahkan (bukan membulatkan total).

---

## 6. Pengajuan Izin & Sakit

### 6.1 Pengajuan oleh Karyawan (`submitLeave`)

| Field | Aturan |
|---|---|
| `type` | `SICK` / `PERMIT` / `LEAVE` |
| `startDate`, `endDate` | `YYYY-MM-DD` valid; `startDate ≤ endDate`; rentang maksimal 31 hari. |
| `reason` | 5–500 karakter setelah `trim`. |
| `attachmentUrl` | Wajib; URL Cloudinary milik tenant (`02` Bagian 10.4). |

Hasil: baris `LeaveRequest` berstatus `PENDING`. `companyId` dan `userId` dari sesi.

### 6.2 Keputusan Owner (`reviewLeave`)

- Owner melihat daftar (filter status), membuka foto bukti, memilih **Setujui** (`APPROVED`) atau **Tolak** (`REJECTED`).
- `reviewedBy = userId Owner` (dari sesi). Keputusan final; hanya transisi dari `PENDING` yang sah.
- Karyawan melihat status pengajuannya pada `/karyawan/izin`.
- Pengajuan tidak dapat diubah atau dibatalkan oleh karyawan setelah dikirim.

### 6.3 Pengaruh terhadap Sistem

Izin/sakit **tidak** memblokir absensi dan **tidak** mengubah hasil payroll otomatis (Bagian 9).

---

## 7. Perhitungan Payroll

### 7.1 Karyawan yang Diproses (Himpunan `E`)

`calculatePayroll` memproses semua `User` dengan `companyId = sesi`, `role = "EMPLOYEE"`, yang memenuhi **salah satu**:

1. `isActive = true`;
2. memiliki setidaknya satu `Attendance` dengan `workDate` dalam periode;
3. sudah memiliki `Payslip` pada periode ini.

### 7.2 Data Absensi Periode

Untuk setiap karyawan: `A = Attendance` dengan `companyId`, `userId`, dan `startDate ≤ workDate ≤ endDate` (inklusif, perbandingan string `YYYY-MM-DD`).

### 7.3 Gaji Pokok & Tunjangan

```text
totalPresentDays = jumlah record dalam A                      // Keputusan K-06

basePay = (salaryType == "MONTHLY") ? baseSalary
        : (salaryType == "DAILY")   ? totalPresentDays × baseSalary

totalAllowance = totalPresentDays × dailyAllowance
```

- Gaji bulanan dibayar penuh sebesar `baseSalary` untuk periode apa pun (tidak diprorata). Penyesuaian dilakukan Owner melalui komponen manual.

### 7.4 Telat & Lembur

```text
totalLateDeduction:
   FLAT_PER_EVENT -> (jumlah record A dengan lateMinutes > 0) × latePenaltyAmount
   PER_MINUTE     -> (jumlah lateMinutes seluruh record A)    × latePenaltyAmount

totalOvertimePay = jumlah Math.floor((overtimeMinutes × overtimeRatePerHour) / 60)
                   untuk record A dengan overtimeStatus == "APPROVED"
```

`PayrollRule` yang dipakai adalah aturan tenant saat tombol hitung ditekan.

### 7.5 Komponen Manual

`PayslipItem` (kasbon, denda, bonus, uang transport, dan sejenisnya) ditambah Owner selama periode `DRAFT`:

```text
totalManualEarnings   = jumlah amount PayslipItem bertipe EARNING
totalManualDeductions = jumlah amount PayslipItem bertipe DEDUCTION
manualAdjustment      = totalManualEarnings − totalManualDeductions        // Keputusan K-08
```

### 7.6 Gaji Bersih (Take Home Pay)

```text
netPay = basePay + totalAllowance + totalOvertimePay + totalManualEarnings
         − totalLateDeduction − totalManualDeductions
```

Ekuivalen dengan: `basePay + totalAllowance + totalOvertimePay + manualAdjustment − totalLateDeduction`.

- `netPay` tidak dibulatkan ke nol: bila potongan melebihi pendapatan, nilai negatif disimpan dan ditampilkan apa adanya (disertai label peringatan merah di dashboard Owner). Owner dapat memperbaiki komponen manual sebelum finalisasi.

### 7.7 Kontrak Fungsi Murni (`src/lib/payroll-calculator.ts`)

```text
calculateAttendanceLate(input: {
    clockInAt: Date, workDate: string, shiftStartTime: string, lateGraceMinutes: number
}) -> { lateMinutes: number }

calculateAttendanceOvertime(input: {
    clockOutAt: Date, workDate: string, shiftEndTime: string, isOvernight: boolean,
    overtimeMinMinutes: number
}) -> { overtimeMinutes: number, overtimeStatus: "NONE" | "PENDING" }

calculatePayslip(input: {
    salaryType: "MONTHLY" | "DAILY", baseSalary: number, dailyAllowance: number,
    rule: { latePenaltyType, latePenaltyAmount, overtimeRatePerHour },
    attendances: Array<{ lateMinutes: number, overtimeMinutes: number, overtimeStatus: string }>,
    items: Array<{ type: "EARNING" | "DEDUCTION", amount: number }>
}) -> {
    totalPresentDays, basePay, totalAllowance, totalOvertimePay, totalLateDeduction,
    totalManualEarnings, totalManualDeductions, manualAdjustment, netPay
}
```

Fungsi-fungsi ini tidak mengakses database dan tidak membaca waktu sistem.

### 7.8 Prosedur `calculatePayroll` (Hitung / Hitung Ulang)

Dijalankan dalam satu transaksi; hanya untuk periode `DRAFT` (periode `FINALIZED` → galat "Periode sudah final dan tidak dapat dihitung ulang."):

1. Muat periode (milik `companyId`), `PayrollRule` tenant, dan himpunan `E` (Bagian 7.1).
2. Untuk setiap karyawan di `E`: muat `A`, muat `PayslipItem` yang sudah ada (jika slip ada), panggil `calculatePayslip`.
3. **Upsert** `Payslip` berdasarkan `(payrollPeriodId, userId)`:
   - belum ada → buat (token `publicToken` dibuat otomatis);
   - sudah ada → perbarui hanya `totalPresentDays`, `basePay`, `totalAllowance`, `totalOvertimePay`, `totalLateDeduction`, `manualAdjustment`, `netPay`. `publicToken` dan `PayslipItem` **tidak berubah**.
4. Tidak ada `Payslip` yang dihapus.

Saat `addPayslipItem` / `updatePayslipItem` / `deletePayslipItem` dijalankan (hanya `DRAFT`), server menghitung ulang `manualAdjustment` dan `netPay` slip terkait pada transaksi yang sama.

---

## 8. Finalisasi, Slip Gaji, dan Tautan `wa.me`

### 8.1 Finalisasi (`finalizePeriod`)

Prasyarat: periode milik tenant, status `DRAFT`, dan sudah memiliki minimal satu `Payslip` (jika belum → galat "Hitung payroll terlebih dahulu.").

Dalam satu transaksi:
1. Jalankan prosedur Bagian 7.8 (hitung ulang) agar angka final mencerminkan data terbaru.
2. Set `PayrollPeriod.status = "FINALIZED"`.

Dialog konfirmasi menampilkan: "Setelah difinalisasi, slip gaji terkunci dan tautan slip dapat dibuka." serta, bila ada, peringatan "Terdapat {n} lembur yang masih menunggu persetujuan dan tidak akan dibayarkan pada periode ini." (`n` = jumlah `Attendance` `PENDING` dengan `workDate` dalam periode). Peringatan tidak memblokir finalisasi.

Setelah `FINALIZED`: `Payslip` dan `PayslipItem` tidak dapat ditambah/diubah/dihapus; status lembur pada rentang periode tidak dapat diubah (Bagian 5.2); tidak ada fitur membuka kembali periode.

### 8.2 Tautan Slip

- URL halaman: `{NEXT_PUBLIC_APP_URL}/slip/{publicToken}`.
- URL PDF: `{NEXT_PUBLIC_APP_URL}/api/slip/{publicToken}/pdf`.
- Hanya slip pada periode `FINALIZED` yang dapat dibuka; selain itu halaman "Slip gaji tidak ditemukan".

### 8.3 Tombol "Kirim ke WA"

- Muncul pada halaman `/dashboard/payroll/[periodId]` untuk setiap baris karyawan, **aktif hanya jika** periode `FINALIZED` **dan** `user.phone` terisi. Bila nomor kosong, tombol nonaktif dengan keterangan "Nomor WA karyawan belum diisi."
- Format URL: `https://wa.me/{phone}?text={encodeURIComponent(pesan)}`.
- `phone` adalah `User.phone` berformat `628...` (hanya angka, tanpa `+`).
- Teks pesan baku:

```text
Halo {nama}, berikut slip gaji Anda untuk periode {periode}. Silakan buka dan unduh PDF melalui tautan berikut: {NEXT_PUBLIC_APP_URL}/slip/{publicToken}
```

- Contoh hasil (nama "Budi Santoso", periode "Oktober 2026", nomor `6281234567890`, domain `https://absenkafe.example.com`, token `3f2b8c1e-5a4d-4e7b-9c10-2d8f6a7b1e90`):

```text
https://wa.me/6281234567890?text=Halo%20Budi%20Santoso%2C%20berikut%20slip%20gaji%20Anda%20untuk%20periode%20Oktober%202026.%20Silakan%20buka%20dan%20unduh%20PDF%20melalui%20tautan%20berikut%3A%20https%3A%2F%2Fabsenkafe.example.com%2Fslip%2F3f2b8c1e-5a4d-4e7b-9c10-2d8f6a7b1e90
```

- Tidak ada pengiriman otomatis; Owner menekan "Kirim" di aplikasi WhatsApp.

---

## 9. Batasan Perhitungan: Izin/Sakit dan Ketidakhadiran (Keputusan K-07)

Blueprint tidak mendefinisikan potongan ketidakhadiran maupun dampak izin/sakit pada gaji. Karena itu MVP menetapkan:

1. Pengajuan `APPROVED` maupun `REJECTED` **tidak mengubah** `totalPresentDays`, `basePay`, `totalAllowance`, atau potongan apa pun.
2. Hari tanpa absensi **tidak** menghasilkan potongan otomatis, baik untuk gaji bulanan maupun harian.
   - Gaji **Harian**: hari tanpa absensi otomatis tidak dibayar karena `basePay = totalPresentDays × baseSalary`.
   - Gaji **Bulanan**: dibayar penuh (Bagian 7.3).
3. Bila Owner ingin memotong gaji karena ketidakhadiran, Owner memakai komponen manual `DEDUCTION` (contoh: "Potongan tidak masuk").
4. Data izin/sakit berfungsi sebagai catatan dan bukti yang dapat dilihat Owner dan karyawan.

---

## 10. Tabel Kasus Tepi (Edge Cases)

| No | Kasus | Perlakuan |
|---|---|---|
| E-01 | Jarak tepat sama dengan radius. | Diizinkan (`jarak ≤ radius`). |
| E-02 | Jarak melebihi radius, absen masuk atau pulang. | Ditolak, pesan dengan selisih meter (dibulatkan ke atas), tidak ada penyimpanan. |
| E-03 | Karyawan menolak izin kamera atau lokasi. | Tombol kirim nonaktif, pesan petunjuk; tidak ada permintaan ke server. |
| E-04 | Foto absen tidak diambil dari kamera (upaya unggah dari galeri). | Tidak ada jalur UI untuk itu; server tidak dapat memverifikasi sumber foto (`02` Bagian 10.5). |
| E-05 | URL foto bukan dari folder Cloudinary tenant. | Ditolak: "Foto tidak valid. Silakan ambil ulang foto." |
| E-06 | Absen masuk dua kali di hari yang sama. | Ditolak (Bagian 3.1 langkah 5–6). |
| E-07 | Absen pulang tanpa absen masuk terbuka. | Ditolak. |
| E-08 | Absen pulang shift malam setelah lewat tengah malam. | Menempel pada record absen masuk (jendela 18 jam), `workDate` tidak berubah. |
| E-09 | Absen pulang lebih dari 18 jam sejak masuk. | Dianggap tidak ada absen terbuka (E-07); record lama tetap terbuka (Bagian 3.6). |
| E-10 | Absen tanpa jadwal roster. | Diterima, cabang utama dipakai, telat 0, lembur 0. |
| E-11 | Karyawan tanpa jadwal dan tanpa cabang utama. | Ditolak: "Anda belum ditetapkan ke cabang. Hubungi Owner." |
| E-12 | Datang lebih awal dari jam shift. | `lateMinutes = 0`. |
| E-13 | Terlambat tepat sebesar toleransi. | `lateMinutes = 0`. |
| E-14 | Terlambat melebihi toleransi. | `lateMinutes` = selisih penuh. |
| E-15 | Pulang lebih cepat dari jam selesai shift. | Tanpa potongan dan tanpa lembur. |
| E-16 | Selisih pulang < `overtimeMinMinutes`. | `overtimeMinutes = 0`, `overtimeStatus = NONE`. |
| E-17 | Lembur belum disetujui / ditolak. | Tidak dibayar. |
| E-18 | Owner mengubah status lembur pada periode final. | Ditolak. |
| E-19 | Perhitungan uang lembur menghasilkan pecahan. | `Math.floor` per absensi (Bagian 5.3). |
| E-20 | Aturan telat/lembur diubah setelah absensi terjadi. | `lateMinutes`/`overtimeMinutes` yang tersimpan tidak berubah; potongan telat dan tarif lembur memakai aturan saat payroll dihitung; syarat toleransi telat dan minimal lembur memakai aturan saat absen terjadi. |
| E-21 | Hitung ulang payroll setelah komponen manual ditambah. | Komponen dan token tetap; angka otomatis dihitung ulang. |
| E-22 | Karyawan dinonaktifkan di tengah periode. | Tetap diproses bila memiliki absensi di periode (Bagian 7.1). |
| E-23 | Gaji bersih negatif. | Disimpan dan ditampilkan apa adanya dengan peringatan. |
| E-24 | Karyawan belum memiliki nomor WA. | Tombol "Kirim ke WA" nonaktif. |
| E-25 | Token slip salah atau periode belum final. | Halaman "Slip gaji tidak ditemukan" (`404`). |
| E-26 | Tenant ditangguhkan saat karyawan sedang login. | Permintaan berikutnya dialihkan ke `/suspended`; tidak ada data baru tersimpan. |
| E-27 | Tenant ditangguhkan; tautan slip dibuka. | Tetap terbuka (K-09), hanya slip final. |
| E-28 | Owner tenant A mengirim ID milik tenant B. | "Data tidak ditemukan." (isolasi `companyId`). |
| E-29 | Dua permintaan absen masuk bersamaan. | Unique `(userId, workDate)` menjamin satu record; permintaan kedua mendapat galat duplikat. |
| E-30 | Menghapus shift/jadwal yang sudah memiliki absensi. | Ditolak. |
| E-31 | Menghapus cabang yang masih dipakai. | Ditolak. |
| E-32 | Email Owner/karyawan sudah terdaftar. | "Email sudah terdaftar." |
| E-33 | Periode payroll tanpa absensi karyawan gaji bulanan. | `totalPresentDays = 0`, `basePay = baseSalary`, tunjangan 0 (Bagian 7.3). |

---

## 11. Vektor Uji Baku (Wajib Lulus)

### 11.1 Haversine

Cabang: `(-6.7063, 108.5570)`, radius 50 m.

| Posisi karyawan | Jarak (m) | Hasil |
|---|---|---|
| `(-6.7063, 108.5570)` | 0,00 | Diterima |
| `(-6.7063, 108.5573)` | 33,13 | Diterima |
| `(-6.7063, 108.5581)` | 121,48 | Ditolak, "72 meter di luar radius" |
| `(-6.70511, 108.5570)` | 132,32 | Ditolak, "83 meter di luar radius" |

Toleransi uji jarak: ±0,01 m.

### 11.2 Telat & Lembur — Shift Pagi `08:00–16:00`, `workDate = 2026-10-12`, toleransi 5 menit, minimal lembur 30 menit

| Waktu absen | Hasil |
|---|---|
| Masuk 07:58:00 | `lateMinutes = 0` |
| Masuk 08:05:30 | `rawLate = 5` → `lateMinutes = 0` |
| Masuk 08:06:00 | `lateMinutes = 6` |
| Masuk 08:12:40 | `lateMinutes = 12` |
| Pulang 15:30:00 | `overtimeMinutes = 0`, `NONE` |
| Pulang 16:20:00 | `overtimeMinutes = 0`, `NONE` (20 < 30) |
| Pulang 16:30:00 | `overtimeMinutes = 30`, `PENDING` |
| Pulang 17:45:00 | `overtimeMinutes = 105`, `PENDING` |

### 11.3 Shift Lintas Hari — `22:00–06:00`, `isOvernight = true`, `workDate = 2026-10-10`, toleransi 5, minimal lembur 30

| Waktu absen (WIB) | Hasil |
|---|---|
| Masuk 2026-10-10 21:55 | `lateMinutes = 0`, record `workDate = "2026-10-10"` |
| Pulang 2026-10-11 06:10 | Menempel pada record di atas; `overtimeMinutes = 0`, `NONE` (10 < 30) |
| Pulang 2026-10-11 07:00 | `overtimeMinutes = 60`, `PENDING` |

### 11.4 Uang Lembur

| `overtimeMinutes` | Tarif/jam | `overtimePay` |
|---|---|---|
| 90 | 15.000 | 22.500 |
| 45 | 15.000 | 11.250 |
| 100 | 15.000 | 25.000 |
| 69 | 12.000 | **13.800** |
| 73 | 12.000 | **14.600** |

### 11.5 Payroll Bulanan — dua variasi aturan telat

Masukan: `MONTHLY`, `baseSalary = 3.000.000`, `dailyAllowance = 20.000`, 24 record absensi dalam periode.
Absensi bermakna: dua record telat (`lateMinutes` 12 dan 20; sisanya 0); lembur `90` APPROVED, `45` APPROVED, `100` APPROVED (tarif 15.000/jam), `35` PENDING, `40` REJECTED.
Komponen manual: `EARNING 100.000 "Bonus"`, `DEDUCTION 50.000 "Kasbon"`.

| Komponen | `PER_MINUTE` (1.000/menit) | `FLAT_PER_EVENT` (10.000) |
|---|---:|---:|
| `totalPresentDays` | 24 | 24 |
| `basePay` | 3.000.000 | 3.000.000 |
| `totalAllowance` (24 × 20.000) | 480.000 | 480.000 |
| `totalOvertimePay` (22.500 + 11.250 + 25.000) | 58.750 | 58.750 |
| `totalLateDeduction` | 32.000 (12 + 20 = 32 menit) | 20.000 (2 kejadian) |
| `manualAdjustment` (100.000 − 50.000) | 50.000 | 50.000 |
| **`netPay`** | **3.556.750** | **3.568.750** |

Cek `PER_MINUTE`: 3.000.000 + 480.000 + 58.750 + 100.000 − 32.000 − 50.000 = 3.556.750.
Cek `FLAT_PER_EVENT`: 3.000.000 + 480.000 + 58.750 + 100.000 − 20.000 − 50.000 = 3.568.750.

### 11.6 Payroll Harian

Masukan: `DAILY`, `baseSalary = 120.000`, `dailyAllowance = 15.000`, 22 record absensi, satu record telat 15 menit, aturan `PER_MINUTE` 1.000/menit, tanpa lembur, tanpa komponen manual.

| Komponen | Nilai |
|---|---:|
| `basePay` (22 × 120.000) | 2.640.000 |
| `totalAllowance` (22 × 15.000) | 330.000 |
| `totalLateDeduction` (15 × 1.000) | 15.000 |
| **`netPay`** | **2.955.000** |

### 11.7 Gaji Bersih Negatif

Masukan: `DAILY`, `baseSalary = 100.000`, `dailyAllowance = 0`, 1 record absensi, tanpa telat/lembur, komponen manual `DEDUCTION 150.000 "Kasbon"`.
Hasil: `basePay = 100.000`, `manualAdjustment = −150.000`, **`netPay = −50.000`**.
