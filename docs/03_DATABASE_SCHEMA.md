# 03 — Skema Database AbsenKafe (Prisma + Turso/libSQL)

> **Dokumen terkait:** `02_ARCHITECTURE.md` (koneksi & migrasi), `04_BUSINESS_LOGIC.md` (rumus yang memakai kolom-kolom ini).
> **Lokasi berkas:** `src/prisma/schema.prisma` (sesuai pohon direktori blueprint).
> **Database:** Turso (libSQL, kompatibel SQLite) melalui Prisma ORM + `@prisma/adapter-libsql`.

---

## 1. Prinsip Desain Skema

1. **Multi-tenant berbasis kolom.** Setiap tabel operasional memiliki `companyId`. Lihat aturan isolasi pada `02_ARCHITECTURE.md` Bagian 8.
2. **Tanpa enum native.** SQLite tidak menjamin dukungan enum native pada semua versi adapter, sehingga seluruh kolom status/tipe bertipe `String` dengan nilai yang dibatasi oleh konstanta TypeScript (`src/lib/constants.ts`) dan validasi `zod` (Bagian 3).
3. **Uang = `Int` (Rupiah utuh).** Tidak ada `Float`/`Decimal` untuk uang. `Float` hanya dipakai untuk koordinat GPS.
4. **Tanggal kerja = `String "YYYY-MM-DD"`** (`workDate`, `startDate`, `endDate`) agar tidak terpengaruh konversi zona waktu dan dapat dibandingkan secara leksikografis. **Jam shift = `String "HH:mm"`**. **Stempel waktu kejadian = `DateTime`** (disimpan UTC; ditafsirkan WIB pada tampilan dan perhitungan).
5. **Foto = URL Cloudinary** (`String`), bukan berkas di database.
6. **Relasi dan `onDelete` ditulis eksplisit** pada setiap relasi. Penghapusan data operasional dicegah (`Restrict`); riwayat dipertahankan dengan menonaktifkan (`isActive = false`) alih-alih menghapus.

---

## 2. Berkas `schema.prisma` Lengkap

> **Catatan versi Prisma.** Skema di bawah mengikuti gaya Prisma 7 (datasource `sqlite` tanpa `url`; URL diatur di `prisma.config.ts`; generator `prisma-client` dengan `output` eksplisit). Jika proyek memakai Prisma 6.x, ganti:
> `provider = "prisma-client"` → `provider = "prisma-client-js"` (hapus `output` bila tidak diperlukan) dan tambahkan `url = env("DATABASE_URL")` pada blok `datasource`.
> Bentuk model, kolom, relasi, dan index di bawah **tidak berubah** antar versi.

```prisma
// src/prisma/schema.prisma

generator client {
  provider = "prisma-client"
  output   = "../generated/prisma" // hasil: src/generated/prisma
}

datasource db {
  provider = "sqlite"
}

// ---------------------------------------------------------------------------
// Company — induk multi-tenant (satu baris = satu bisnis/kafe)
// status: "ACTIVE" | "SUSPENDED"
// ---------------------------------------------------------------------------
model Company {
  id        String   @id @default(cuid())
  name      String
  status    String   @default("ACTIVE")
  createdAt DateTime @default(now())

  branches       Branch[]
  users          User[]
  shifts         Shift[]
  shiftSchedules ShiftSchedule[]
  attendances    Attendance[]
  leaveRequests  LeaveRequest[]
  payrollRule    PayrollRule?
  payrollPeriods PayrollPeriod[]
  payslips       Payslip[]
}

// ---------------------------------------------------------------------------
// Branch — cabang/outlet. 1 atau banyak per Company.
// ---------------------------------------------------------------------------
model Branch {
  id           String   @id @default(cuid())
  companyId    String
  name         String
  address      String
  latitude     Float
  longitude    Float
  radiusMeters Int      @default(50)
  createdAt    DateTime @default(now())

  company        Company         @relation(fields: [companyId], references: [id], onDelete: Restrict)
  users          User[]
  shiftSchedules ShiftSchedule[]
  attendances    Attendance[]

  @@index([companyId])
}

// ---------------------------------------------------------------------------
// User — seluruh akun (Super Admin, Owner, Karyawan)
// role:       "SUPER_ADMIN" | "OWNER" | "EMPLOYEE"
// salaryType: "MONTHLY" | "DAILY"   (hanya bermakna untuk EMPLOYEE)
// companyId:  null untuk SUPER_ADMIN
// phone:      format 628... (untuk wa.me); null untuk akun tanpa nomor
// ---------------------------------------------------------------------------
model User {
  id             String   @id @default(cuid())
  companyId      String?
  branchId       String?
  name           String
  email          String   @unique
  passwordHash   String
  phone          String?
  role           String   @default("EMPLOYEE")
  salaryType     String   @default("MONTHLY")
  baseSalary     Int      @default(0)
  dailyAllowance Int      @default(0)
  isActive       Boolean  @default(true)
  createdAt      DateTime @default(now())

  company        Company?        @relation(fields: [companyId], references: [id], onDelete: Cascade)
  branch         Branch?         @relation(fields: [branchId], references: [id], onDelete: Restrict)
  shiftSchedules ShiftSchedule[]
  attendances    Attendance[]
  leaveRequests  LeaveRequest[]
  payslips       Payslip[]

  @@index([companyId, role])
  @@index([branchId])
}

// ---------------------------------------------------------------------------
// Shift — master jam kerja. isOvernight = true untuk shift lintas hari
// (endTime lebih kecil dari startTime, contoh 22:00 → 06:00).
// ---------------------------------------------------------------------------
model Shift {
  id          String   @id @default(cuid())
  companyId   String
  name        String
  startTime   String // "HH:mm"
  endTime     String // "HH:mm"
  isOvernight Boolean  @default(false)
  createdAt   DateTime @default(now())

  company        Company         @relation(fields: [companyId], references: [id], onDelete: Restrict)
  shiftSchedules ShiftSchedule[]

  @@index([companyId])
}

// ---------------------------------------------------------------------------
// ShiftSchedule — roster dinamis: 1 karyawan = maksimal 1 shift per hari.
// workDate: "YYYY-MM-DD" (tanggal MULAI shift)
// ---------------------------------------------------------------------------
model ShiftSchedule {
  id        String @id @default(cuid())
  companyId String
  userId    String
  shiftId   String
  branchId  String
  workDate  String // "YYYY-MM-DD"

  company     Company      @relation(fields: [companyId], references: [id], onDelete: Restrict)
  user        User         @relation(fields: [userId], references: [id], onDelete: Restrict)
  shift       Shift        @relation(fields: [shiftId], references: [id], onDelete: Restrict)
  branch      Branch       @relation(fields: [branchId], references: [id], onDelete: Restrict)
  attendances Attendance[]

  @@unique([userId, workDate])
  @@index([companyId, workDate])
  @@index([shiftId])
  @@index([branchId])
}

// ---------------------------------------------------------------------------
// Attendance — catatan absen harian.
// workDate: tanggal absen MASUK (untuk shift lintas hari tetap tanggal mulai).
// overtimeStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED"
// ---------------------------------------------------------------------------
model Attendance {
  id               String    @id @default(cuid())
  companyId        String
  userId           String
  branchId         String
  shiftScheduleId  String?
  workDate         String // "YYYY-MM-DD"
  clockInAt        DateTime
  clockOutAt       DateTime?
  clockInPhotoUrl  String
  clockOutPhotoUrl String?
  clockInLat       Float
  clockInLng       Float
  lateMinutes      Int       @default(0)
  overtimeMinutes  Int       @default(0)
  overtimeStatus   String    @default("NONE")
  createdAt        DateTime  @default(now())

  company       Company        @relation(fields: [companyId], references: [id], onDelete: Restrict)
  user          User           @relation(fields: [userId], references: [id], onDelete: Restrict)
  branch        Branch         @relation(fields: [branchId], references: [id], onDelete: Restrict)
  shiftSchedule ShiftSchedule? @relation(fields: [shiftScheduleId], references: [id], onDelete: Restrict)

  @@unique([userId, workDate])
  @@index([companyId, workDate])
  @@index([companyId, overtimeStatus])
  @@index([userId, clockInAt])
  @@index([branchId])
  @@index([shiftScheduleId])
}

// ---------------------------------------------------------------------------
// LeaveRequest — pengajuan izin/sakit/cuti.
// type:   "SICK" | "PERMIT" | "LEAVE"
// status: "PENDING" | "APPROVED" | "REJECTED"
// startDate/endDate: "YYYY-MM-DD"
// reviewedBy: userId Owner yang memutuskan (tanpa relasi Prisma; diisi server)
// ---------------------------------------------------------------------------
model LeaveRequest {
  id            String   @id @default(cuid())
  companyId     String
  userId        String
  type          String
  startDate     String // "YYYY-MM-DD"
  endDate       String // "YYYY-MM-DD"
  reason        String
  attachmentUrl String
  status        String   @default("PENDING")
  reviewedBy    String?
  createdAt     DateTime @default(now())

  company Company @relation(fields: [companyId], references: [id], onDelete: Restrict)
  user    User    @relation(fields: [userId], references: [id], onDelete: Restrict)

  @@index([companyId, status])
  @@index([userId])
}

// ---------------------------------------------------------------------------
// PayrollRule — aturan telat & lembur dinamis. Tepat 1 baris per Company.
// latePenaltyType: "FLAT_PER_EVENT" | "PER_MINUTE"
// ---------------------------------------------------------------------------
model PayrollRule {
  id                  String @id @default(cuid())
  companyId           String @unique
  lateGraceMinutes    Int    @default(0)
  latePenaltyType     String @default("FLAT_PER_EVENT")
  latePenaltyAmount   Int    @default(0)
  overtimeRatePerHour Int    @default(0)
  overtimeMinMinutes  Int    @default(30)

  company Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
}

// ---------------------------------------------------------------------------
// PayrollPeriod — periode penggajian bulanan atau kustom.
// status: "DRAFT" | "FINALIZED"
// startDate/endDate: "YYYY-MM-DD" (inklusif)
// ---------------------------------------------------------------------------
model PayrollPeriod {
  id        String   @id @default(cuid())
  companyId String
  name      String // contoh: "Oktober 2026"
  startDate String // "YYYY-MM-DD"
  endDate   String // "YYYY-MM-DD"
  status    String   @default("DRAFT")
  createdAt DateTime @default(now())

  company  Company   @relation(fields: [companyId], references: [id], onDelete: Restrict)
  payslips Payslip[]

  @@index([companyId, status])
}

// ---------------------------------------------------------------------------
// Payslip — slip gaji per karyawan per periode.
// publicToken: UUID acak untuk tautan /slip/[token]
// manualAdjustment = total PayslipItem EARNING − total PayslipItem DEDUCTION
// ---------------------------------------------------------------------------
model Payslip {
  id                  String   @id @default(cuid())
  companyId           String
  payrollPeriodId     String
  userId              String
  publicToken         String   @unique @default(uuid())
  totalPresentDays    Int      @default(0)
  basePay             Int      @default(0)
  totalAllowance      Int      @default(0)
  totalOvertimePay    Int      @default(0)
  totalLateDeduction  Int      @default(0)
  manualAdjustment    Int      @default(0)
  netPay              Int      @default(0)
  createdAt           DateTime @default(now())

  company       Company       @relation(fields: [companyId], references: [id], onDelete: Restrict)
  payrollPeriod PayrollPeriod @relation(fields: [payrollPeriodId], references: [id], onDelete: Restrict)
  user          User          @relation(fields: [userId], references: [id], onDelete: Restrict)
  items         PayslipItem[]

  @@unique([payrollPeriodId, userId])
  @@index([companyId])
  @@index([userId])
}

// ---------------------------------------------------------------------------
// PayslipItem — komponen manual (bonus, uang transport tambahan, kasbon, denda).
// type: "EARNING" | "DEDUCTION"
// amount: selalu positif; arah (tambah/kurang) ditentukan oleh type.
// ---------------------------------------------------------------------------
model PayslipItem {
  id        String @id @default(cuid())
  payslipId String
  label     String
  type      String
  amount    Int

  payslip Payslip @relation(fields: [payslipId], references: [id], onDelete: Cascade)

  @@index([payslipId])
}
```

---

## 3. Konstanta Nilai String (`src/lib/constants.ts`)

Nilai berikut adalah **satu-satunya** nilai sah. Definisikan sebagai objek `as const` + tipe union turunan, dan gunakan juga untuk `z.enum(...)`.

| Konstanta | Kolom | Nilai sah |
|---|---|---|
| `COMPANY_STATUS` | `Company.status` | `ACTIVE`, `SUSPENDED` |
| `ROLE` | `User.role` | `SUPER_ADMIN`, `OWNER`, `EMPLOYEE` |
| `SALARY_TYPE` | `User.salaryType` | `MONTHLY`, `DAILY` |
| `OVERTIME_STATUS` | `Attendance.overtimeStatus` | `NONE`, `PENDING`, `APPROVED`, `REJECTED` |
| `LEAVE_TYPE` | `LeaveRequest.type` | `SICK`, `PERMIT`, `LEAVE` |
| `REQUEST_STATUS` | `LeaveRequest.status` | `PENDING`, `APPROVED`, `REJECTED` |
| `LATE_PENALTY_TYPE` | `PayrollRule.latePenaltyType` | `FLAT_PER_EVENT`, `PER_MINUTE` |
| `PERIOD_STATUS` | `PayrollPeriod.status` | `DRAFT`, `FINALIZED` |
| `PAYSLIP_ITEM_TYPE` | `PayslipItem.type` | `EARNING`, `DEDUCTION` |
| `UPLOAD_PURPOSE` | parameter `/api/upload` (bukan kolom) | `ATTENDANCE_PHOTO`, `LEAVE_PROOF` |

Label tampilan Bahasa Indonesia untuk tiap nilai ada pada `01_PRD.md` Bagian 6.

---

## 4. Diagram Relasi (ERD)

```mermaid
erDiagram
    Company ||--o{ Branch : memiliki
    Company ||--o{ User : memiliki
    Company ||--o{ Shift : memiliki
    Company ||--o{ ShiftSchedule : memiliki
    Company ||--o{ Attendance : memiliki
    Company ||--o{ LeaveRequest : memiliki
    Company ||--o| PayrollRule : memiliki
    Company ||--o{ PayrollPeriod : memiliki
    Company ||--o{ Payslip : memiliki

    Branch ||--o{ User : "cabang utama"
    Branch ||--o{ ShiftSchedule : lokasi
    Branch ||--o{ Attendance : lokasi

    User ||--o{ ShiftSchedule : dijadwalkan
    User ||--o{ Attendance : absen
    User ||--o{ LeaveRequest : mengajukan
    User ||--o{ Payslip : menerima

    Shift ||--o{ ShiftSchedule : dipakai
    ShiftSchedule ||--o{ Attendance : "acuan (opsional)"

    PayrollPeriod ||--o{ Payslip : berisi
    Payslip ||--o{ PayslipItem : rincian
```

---

## 5. Penjelasan Model & Field

### 5.1 `Company`

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `String` (cuid) | Primary key. |
| `name` | `String` | Nama bisnis/kafe (1–100 karakter). |
| `status` | `String` | `ACTIVE` (bawaan) atau `SUSPENDED`. `SUSPENDED` memblokir Owner & Karyawan (`02` Bagian 7). |
| `createdAt` | `DateTime` | Waktu pendaftaran tenant. |

### 5.2 `Branch`

| Field | Tipe | Keterangan |
|---|---|---|
| `companyId` | `String` | Pemilik cabang. |
| `name` | `String` | Nama lokasi (contoh: "Kafe Pusat Kota"). |
| `address` | `String` | Alamat lengkap (maks 255 karakter). |
| `latitude`, `longitude` | `Float` | Titik pusat radius absensi (derajat desimal, WGS84). |
| `radiusMeters` | `Int` | Radius absen yang diizinkan dalam meter. Bawaan 50; rentang input 10–1000. |

### 5.3 `User`

| Field | Tipe | Keterangan |
|---|---|---|
| `companyId` | `String?` | `null` hanya untuk `SUPER_ADMIN`. Wajib terisi untuk `OWNER` dan `EMPLOYEE`. |
| `branchId` | `String?` | Cabang utama karyawan. Form karyawan mewajibkan pengisian; kolom nullable karena Super Admin dan Owner tidak memerlukannya. Dipakai sebagai cabang validasi radius bila karyawan absen tanpa jadwal roster (`04` Bagian 3). |
| `name` | `String` | Nama lengkap. |
| `email` | `String` unik global | Disimpan huruf kecil. Dipakai untuk login. |
| `passwordHash` | `String` | Hasil `bcryptjs`. |
| `phone` | `String?` | Format `628...` (hanya angka) untuk `wa.me`. Wajib diisi pada form karyawan; opsional untuk Owner. |
| `role` | `String` | `SUPER_ADMIN` / `OWNER` / `EMPLOYEE`. |
| `salaryType` | `String` | `MONTHLY` / `DAILY`. Hanya bermakna untuk `EMPLOYEE`. |
| `baseSalary` | `Int` | `MONTHLY`: gaji pokok per periode. `DAILY`: upah per hari hadir. Rupiah. |
| `dailyAllowance` | `Int` | Tunjangan per hari hadir (uang makan/transport). Rupiah. |
| `isActive` | `Boolean` | `false` = tidak dapat login dan tidak ikut perhitungan payroll baru (kecuali memiliki absensi dalam periode, lihat `04` Bagian 7). |

### 5.4 `Shift`

| Field | Tipe | Keterangan |
|---|---|---|
| `name` | `String` | Contoh: "Pagi", "Siang", "Malam". |
| `startTime` | `String` | `"HH:mm"` 24 jam, contoh `"22:00"`. |
| `endTime` | `String` | `"HH:mm"`, contoh `"06:00"`. |
| `isOvernight` | `Boolean` | `true` bila jam selesai berada pada hari berikutnya. Aturan validasi: `isOvernight = false` ⇒ `endTime > startTime`; `isOvernight = true` ⇒ `endTime < startTime`; `endTime = startTime` ditolak. |

### 5.5 `ShiftSchedule`

| Field | Tipe | Keterangan |
|---|---|---|
| `userId` | `String` | Karyawan yang dijadwalkan. |
| `shiftId` | `String` | Shift yang ditugaskan. |
| `branchId` | `String` | Cabang tempat karyawan bertugas pada hari itu (bawaan = cabang utama karyawan; Owner dapat mengubah). Cabang inilah yang dipakai validasi radius. |
| `workDate` | `String` | Tanggal **mulai** shift (`YYYY-MM-DD`). Shift lintas hari tetap dicatat pada tanggal mulai. |
| Unique `(userId, workDate)` | | Satu karyawan, satu shift per hari. |

### 5.6 `Attendance`

| Field | Tipe | Keterangan |
|---|---|---|
| `shiftScheduleId` | `String?` | Acuan jadwal; `null` bila karyawan absen tanpa jadwal pada hari itu. |
| `workDate` | `String` | Tanggal absen **masuk** (WIB). Absen pulang lintas hari menempel pada `workDate` yang sama. |
| `clockInAt` | `DateTime` | Waktu server saat absen masuk. |
| `clockOutAt` | `DateTime?` | `null` selama absen masih terbuka. |
| `clockInPhotoUrl` | `String` | URL Cloudinary foto masuk. |
| `clockOutPhotoUrl` | `String?` | URL Cloudinary foto pulang. |
| `clockInLat`, `clockInLng` | `Float` | Koordinat perangkat saat absen masuk (bukti audit). Koordinat absen pulang divalidasi tetapi tidak disimpan (sesuai blueprint). |
| `lateMinutes` | `Int` | Menit terlambat penuh (0 bila dalam toleransi atau tanpa jadwal). |
| `overtimeMinutes` | `Int` | Menit lembur penuh (0 bila tidak memenuhi syarat). |
| `overtimeStatus` | `String` | `NONE` → `PENDING` (otomatis saat pulang) → `APPROVED`/`REJECTED` (oleh Owner). |
| Unique `(userId, workDate)` | | Satu record absensi per karyawan per hari (Keputusan K-02). |

### 5.7 `LeaveRequest`

| Field | Tipe | Keterangan |
|---|---|---|
| `type` | `String` | `SICK` (Sakit), `PERMIT` (Izin), `LEAVE` (Cuti). |
| `startDate`, `endDate` | `String` | `YYYY-MM-DD`, `startDate ≤ endDate`. |
| `reason` | `String` | Alasan, 5–500 karakter. |
| `attachmentUrl` | `String` | URL Cloudinary foto bukti; wajib untuk semua jenis pengajuan. |
| `status` | `String` | `PENDING` (bawaan) → `APPROVED` / `REJECTED`. |
| `reviewedBy` | `String?` | `User.id` Owner yang memutuskan. Sengaja **tanpa** relasi Prisma (menghindari relasi ganda ke `User`); integritas dijaga aplikasi. |

### 5.8 `PayrollRule`

| Field | Tipe | Keterangan |
|---|---|---|
| `companyId` | `String` unik | Tepat satu aturan per bisnis; dibuat otomatis saat tenant dibuat (`createTenant`). |
| `lateGraceMinutes` | `Int` | Toleransi telat (menit). Bawaan 0. |
| `latePenaltyType` | `String` | `FLAT_PER_EVENT` atau `PER_MINUTE`. Bawaan `FLAT_PER_EVENT`. |
| `latePenaltyAmount` | `Int` | Nominal potongan (Rp per kejadian, atau Rp per menit sesuai tipe). Bawaan 0. |
| `overtimeRatePerHour` | `Int` | Tarif lembur per jam (Rp). Bawaan 0. |
| `overtimeMinMinutes` | `Int` | Selisih minimal (menit) setelah jam pulang shift agar dihitung lembur. Bawaan 30. |

Nilai bawaan membuat tenant baru tidak memotong atau membayar lembur sampai Owner mengatur aturannya.

### 5.9 `PayrollPeriod`

| Field | Tipe | Keterangan |
|---|---|---|
| `name` | `String` | Contoh: "Oktober 2026". |
| `startDate`, `endDate` | `String` | Rentang **inklusif** `YYYY-MM-DD`; `startDate ≤ endDate`. |
| `status` | `String` | `DRAFT` (dapat dihitung ulang & diedit) → `FINALIZED` (terkunci, slip dapat dibuka publik). |

### 5.10 `Payslip`

| Field | Tipe | Keterangan |
|---|---|---|
| `publicToken` | `String` unik | `uuid()` otomatis; kunci akses halaman `/slip/[token]`. |
| `totalPresentDays` | `Int` | Jumlah record absensi dalam periode. |
| `basePay` | `Int` | Gaji pokok hasil hitung (`04` Bagian 7). |
| `totalAllowance` | `Int` | `totalPresentDays × dailyAllowance`. |
| `totalOvertimePay` | `Int` | Jumlah uang lembur seluruh absensi `APPROVED`. |
| `totalLateDeduction` | `Int` | Total potongan telat (nilai positif; dikurangkan pada `netPay`). |
| `manualAdjustment` | `Int` | Total `EARNING` manual − total `DEDUCTION` manual (boleh negatif). |
| `netPay` | `Int` | Gaji bersih. Boleh bernilai negatif apa adanya (`04` Bagian 7.6). |
| Unique `(payrollPeriodId, userId)` | | Satu slip per karyawan per periode. |

### 5.11 `PayslipItem`

| Field | Tipe | Keterangan |
|---|---|---|
| `label` | `String` | Nama komponen, 1–100 karakter (contoh: "Kasbon", "Bonus Penjualan", "Uang Transport"). |
| `type` | `String` | `EARNING` (menambah) atau `DEDUCTION` (mengurangi). |
| `amount` | `Int` | Bilangan bulat **positif**. Arah ditentukan `type`. |

---

## 6. Ringkasan Index & Constraint

| Model | Constraint / Index | Tujuan |
|---|---|---|
| `User` | `email` UNIQUE | Login; email unik global. |
| `User` | INDEX `(companyId, role)` | Daftar karyawan/owner per tenant. |
| `User` | INDEX `(branchId)` | Pengecekan cabang masih dipakai. |
| `Branch` | INDEX `(companyId)` | Daftar cabang per tenant. |
| `Shift` | INDEX `(companyId)` | Daftar shift per tenant. |
| `ShiftSchedule` | UNIQUE `(userId, workDate)` | Satu shift per karyawan per hari. |
| `ShiftSchedule` | INDEX `(companyId, workDate)` | Tampilan roster per minggu. |
| `ShiftSchedule` | INDEX `(shiftId)`, `(branchId)` | Pengecekan pemakaian. |
| `Attendance` | UNIQUE `(userId, workDate)` | Satu absensi per karyawan per hari; mencegah absen ganda saat permintaan bersamaan. |
| `Attendance` | INDEX `(companyId, workDate)` | Rekap absensi Owner & payroll. |
| `Attendance` | INDEX `(companyId, overtimeStatus)` | Daftar lembur `PENDING`. |
| `Attendance` | INDEX `(userId, clockInAt)` | Pencarian absen terbuka 18 jam terakhir. |
| `LeaveRequest` | INDEX `(companyId, status)` | Daftar persetujuan. |
| `LeaveRequest` | INDEX `(userId)` | Riwayat pribadi. |
| `PayrollRule` | `companyId` UNIQUE | Satu aturan per bisnis. |
| `PayrollPeriod` | INDEX `(companyId, status)` | Daftar periode. |
| `Payslip` | `publicToken` UNIQUE | Pencarian slip publik. |
| `Payslip` | UNIQUE `(payrollPeriodId, userId)` | Satu slip per karyawan per periode (mendukung upsert saat hitung ulang). |
| `PayslipItem` | INDEX `(payslipId)` | Rincian komponen manual. |

---

## 7. Kebijakan Penghapusan (`onDelete`)

| Relasi | Perilaku | Alasan |
|---|---|---|
| `User.company` | `Cascade` | Hanya dipakai saat `deleteEmptyTenant` menghapus akun Owner bersama tenant kosong. |
| `PayrollRule.company` | `Cascade` | Aturan ikut terhapus bersama tenant kosong. |
| `PayslipItem.payslip` | `Cascade` | Komponen manual tidak berarti tanpa slip induknya. |
| Seluruh relasi lain | `Restrict` | Data operasional dan riwayat tidak boleh hilang tanpa disengaja. Aplikasi melakukan **pra-pengecekan** (hitung data terkait) agar pengguna menerima pesan Bahasa Indonesia yang jelas; constraint database menjadi lapisan pengaman terakhir. |

Konsekuensi di UI:
- Cabang, shift, dan karyawan yang sudah dipakai **tidak dapat dihapus**; karyawan dinonaktifkan (`isActive = false`).
- Periode payroll tidak dapat dihapus pada MVP (hanya diubah selama `DRAFT`).

---

## 8. Data Awal (Seed)

`src/prisma/seed.ts` hanya membuat **satu** akun Super Admin bila belum ada `User` berperan `SUPER_ADMIN`:

| Kolom | Nilai |
|---|---|
| `name` | `SEED_SUPERADMIN_NAME` |
| `email` | `SEED_SUPERADMIN_EMAIL` (huruf kecil) |
| `passwordHash` | `bcryptjs.hash(SEED_SUPERADMIN_PASSWORD, 10)` |
| `role` | `SUPER_ADMIN` |
| `companyId`, `branchId`, `phone` | `null` |
| `salaryType`, `baseSalary`, `dailyAllowance` | `MONTHLY`, `0`, `0` |
| `isActive` | `true` |

Seed bersifat **idempoten** (menjalankannya berulang tidak membuat duplikat). Tidak ada data contoh tenant pada seed.

---

## 9. Aturan Integritas yang Ditegakkan Aplikasi

Aturan ini tidak dapat diekspresikan sebagai constraint SQLite sehingga wajib dicek di Server Action:

1. `User.role = "OWNER"` atau `"EMPLOYEE"` ⇒ `companyId` tidak `null`; `SUPER_ADMIN` ⇒ `companyId = null`.
2. Pada `ShiftSchedule`, `userId`, `shiftId`, dan `branchId` harus berada pada `companyId` yang sama dengan baris itu.
3. `Attendance.branchId` dan `shiftScheduleId` (bila ada) harus berada pada `companyId` yang sama.
4. `Shift`: konsistensi `isOvernight` dengan `startTime`/`endTime` (Bagian 5.4).
5. `PayrollPeriod`: `startDate ≤ endDate`.
6. `PayslipItem.amount > 0`; `label` tidak kosong.
7. `Payslip`, `PayslipItem` hanya boleh diubah saat `PayrollPeriod.status = "DRAFT"`.
8. `Attendance.overtimeStatus` hanya boleh berubah `PENDING → APPROVED/REJECTED`, dan hanya bila `workDate` tidak berada dalam periode `FINALIZED`.
9. `LeaveRequest.status` hanya boleh berubah `PENDING → APPROVED/REJECTED`.
10. `User.phone` selalu tersimpan dalam format ternormalisasi `628...`.
11. `User.email` selalu tersimpan huruf kecil.

---

## 10. Catatan Teknis SQLite/libSQL

- `DateTime` disimpan dan dibaca Prisma dalam UTC. Konversi ke WIB dilakukan di `src/lib/date.ts`.
- Perbandingan rentang tanggal pada `workDate`/`startDate`/`endDate` memakai operator `gte`/`lte` pada string `YYYY-MM-DD` (urutan leksikografis = urutan kronologis).
- SQLite memakai tipe dinamis: validasi panjang & rentang nilai dilakukan oleh `zod`, bukan oleh database.
- Hindari query `mode: "insensitive"` (tidak didukung SQLite); karena email sudah disimpan huruf kecil, pencarian email cukup dengan kesetaraan.
- Transaksi (`prisma.$transaction`) digunakan untuk: `createTenant`, `deleteEmptyTenant`, `calculatePayroll`, dan `finalizePeriod`.
