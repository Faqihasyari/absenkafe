# 02 — Arsitektur Teknis AbsenKafe

> **Dokumen terkait:** `01_PRD.md` (produk), `03_DATABASE_SCHEMA.md` (skema), `04_BUSINESS_LOGIC.md` (rumus & aturan), `05_TASKS.md` (roadmap).
> **Cakupan:** tech stack, struktur direktori, konfigurasi lingkungan, autentikasi, otorisasi, isolasi multi-tenant, validasi input, alur upload foto, alur absensi, slip publik, dan checklist keamanan.
> **Catatan:** dokumen ini tidak berisi kode aplikasi; hanya kontrak dan aturan yang wajib dipatuhi saat implementasi.

---

## 1. Prinsip Arsitektur

1. **Monolit Next.js tunggal** (App Router). Tidak ada layanan backend terpisah.
2. **Server Components secara default.** Client Components (`"use client"`) hanya untuk: interaksi form, kamera (`getUserMedia`), dan geolocation.
3. **Semua logika bisnis berada di server** (Server Actions, Route Handlers, dan fungsi murni di `src/lib`). Klien tidak pernah menentukan `companyId`, `role`, tarif, jarak, atau hasil perhitungan.
4. **Fungsi perhitungan bersifat murni** (tanpa akses database) di `src/lib/haversine.ts` dan `src/lib/payroll-calculator.ts` agar dapat diuji dengan data contoh pada `04_BUSINESS_LOGIC.md`.
5. **Tidak ada library tambahan di luar daftar Bagian 2.2.** Jangan menambah library state management, data fetching, atau form (cukup `useActionState` bawaan React dan elemen shadcn/ui).

---

## 2. Tech Stack

### 2.1 Konfigurasi per Lapisan

| Lapisan | Teknologi | Aturan Implementasi |
|---|---|---|
| Framework & UI | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui | `tsconfig.json` memakai `"strict": true`. Gunakan versi stabil terbaru Next.js. Server Components default. |
| Database | Turso (libSQL) | Satu database Turso untuk seluruh tenant (multi-tenant berbasis kolom `companyId`). |
| ORM | Prisma ORM | Koneksi lewat `@prisma/adapter-libsql` dan `@libsql/client`. Provider datasource `sqlite`. |
| Autentikasi | Auth.js v5 (NextAuth v5, paket `next-auth@beta`) | Credentials Provider (Email + Password). Password di-hash `bcryptjs`. Session strategy **JWT** yang memuat `userId`, `role`, `companyId`. |
| Penyimpanan foto | Cloudinary (free tier) | Foto selfie absensi dan foto bukti izin/sakit. Kompresi `f_auto,q_auto` + lebar maksimum 800 px. |
| Generator PDF | `@react-pdf/renderer` | Dijalankan di Route Handler server-side (`runtime = "nodejs"`) untuk slip gaji. |
| Validasi | `zod` | Wajib pada semua Server Action dan Route Handler. |

### 2.2 Daftar Dependensi Final

**Runtime (`dependencies`):**

| Paket | Fungsi |
|---|---|
| `next`, `react`, `react-dom` | Framework |
| `tailwindcss` (+ konfigurasi bawaan shadcn/ui), `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` | Dependensi standar shadcn/ui |
| `@prisma/client`, `@prisma/adapter-libsql`, `@libsql/client` | Akses database |
| `next-auth@beta` | Auth.js v5 |
| `bcryptjs` | Hash password |
| `zod` | Validasi |
| `cloudinary` | SDK server untuk unggah foto (penandatanganan di server) |
| `@react-pdf/renderer` | PDF slip gaji |

**Pengembangan (`devDependencies`):** `typescript`, `prisma`, `@types/node`, `@types/react`, `@types/react-dom`, `@types/bcryptjs`, `tsx` (menjalankan seed), `vitest` (hanya untuk menguji fungsi murni pada `haversine.ts` dan `payroll-calculator.ts`).

> Jika `@react-pdf/renderer` menimbulkan galat bundling di Next.js, tambahkan paket tersebut ke `serverExternalPackages` pada `next.config.ts` dan pastikan versinya kompatibel dengan versi React proyek.
> Konfigurasi Prisma/Turso berubah antar versi mayor Prisma. Sebelum menulis `prisma.config.ts`, `generator`, dan `src/lib/prisma.ts`, **periksa panduan resmi Prisma untuk Turso** (`https://www.prisma.io/docs/orm/overview/databases/turso`) sesuai versi Prisma yang terpasang.

### 2.3 Komponen shadcn/ui yang Digunakan

`button`, `input`, `label`, `textarea`, `select`, `checkbox`, `switch`, `card`, `table`, `badge`, `dialog`, `alert-dialog`, `alert`, `tabs`, `dropdown-menu`, `sonner` (toast), `skeleton`, `separator`, `sheet` (menu mobile). Komponen lain tidak diperlukan.

---

## 3. Struktur Direktori

### 3.1 Struktur Baku dari Blueprint

```
src/
├── app/
│   ├── (auth)/login/                # Halaman login tunggal (Email & Password)
│   ├── super-admin/                 # Kelola tenant & akun owner
│   ├── dashboard/                   # Panel Owner: cabang, karyawan, shift, absensi, izin, payroll
│   ├── karyawan/                    # Antarmuka mobile-first: absen kamera+GPS, jadwal, izin
│   ├── slip/[token]/                # Halaman slip gaji publik (langsung terbuka + tombol unduh PDF)
│   └── api/
│       ├── auth/[...nextauth]/      # Endpoint Auth.js v5
│       ├── upload/                  # Endpoint unggah foto ke Cloudinary
│       └── slip/[token]/pdf/        # Endpoint unduh PDF slip gaji
├── components/                      # Komponen shadcn/ui & komponen fitur
├── lib/
│   ├── prisma.ts                    # Inisialisasi Prisma + Turso adapter
│   ├── auth.ts                      # Konfigurasi Auth.js v5
│   ├── cloudinary.ts                # Helper upload & kompresi Cloudinary
│   ├── haversine.ts                 # Kalkulasi jarak GPS
│   └── payroll-calculator.ts        # Mesin hitung telat, lembur, dan gaji
└── prisma/
    └── schema.prisma                # Skema database utama
```

### 3.2 Berkas Pendukung yang Wajib Ditambahkan

Berkas berikut tidak tercantum pada pohon blueprint tetapi **diperlukan** agar kebutuhan blueprint (middleware proteksi, validasi `zod`, halaman penangguhan, seed) terpenuhi. Tidak boleh ada berkas pendukung lain tanpa alasan yang jelas.

| Berkas | Fungsi |
|---|---|
| `src/proxy.ts` | Proteksi route berbasis peran (lihat Bagian 7). Pada Next.js ≤ 15 berkas ini bernama `src/middleware.ts` dengan fungsi `middleware`; pada Next.js ≥ 16 bernama `src/proxy.ts` dengan fungsi `proxy`. |
| `src/lib/session.ts` | Guard server: `requireRole()` — memeriksa sesi, peran, status akun, dan status tenant. |
| `src/lib/constants.ts` | Konstanta string (`ROLE`, `COMPANY_STATUS`, dst. seperti pada `03_DATABASE_SCHEMA.md` Bagian 3) dan label tampilan Bahasa Indonesia. |
| `src/lib/date.ts` | Helper zona waktu WIB, konversi `workDate` ⇄ `Date`, format tanggal Indonesia. |
| `src/lib/format.ts` | Format Rupiah dan normalisasi nomor telepon `628...`. |
| `src/lib/validations/*.ts` | Skema `zod` per modul (tenant, cabang, karyawan, shift, roster, absensi, izin, payroll). |
| `src/actions/*.ts` | Server Actions per modul (daftar pada Bagian 13). |
| `src/app/suspended/page.tsx` | Halaman pemberitahuan akses dihentikan (tenant ditangguhkan / akun dinonaktifkan). |
| `src/app/page.tsx` | Pengarah ke `/login` atau beranda sesuai peran. |
| `src/app/slip/[token]/not-found.tsx` | Tampilan "Slip gaji tidak ditemukan". |
| `src/prisma/seed.ts` | Seed akun Super Admin. |
| `prisma.config.ts` (root proyek) | Konfigurasi Prisma CLI: lokasi skema `src/prisma/schema.prisma`, folder migrasi `src/prisma/migrations`, URL database. |
| `.env.example` | Daftar variabel lingkungan (Bagian 4). |

### 3.3 Konvensi Penamaan

- Folder route memakai Bahasa Indonesia sesuai Peta Halaman pada `01_PRD.md` (`cabang`, `karyawan`, `shift`, `jadwal`, `absensi`, `izin`, `lembur`, `payroll`).
- Identifier kode (variabel, fungsi, tipe, kolom database) memakai Bahasa Inggris dan `camelCase`; tipe/komponen `PascalCase`.
- Seluruh teks yang tampil ke pengguna dan pesan error memakai Bahasa Indonesia.

---

## 4. Variabel Lingkungan (`.env.example`)

| Variabel | Dipakai oleh | Keterangan |
|---|---|---|
| `DATABASE_URL` | Prisma CLI (`prisma.config.ts`) | Pengembangan lokal: `file:./dev.db`. Dipakai untuk membuat & menjalankan migrasi lokal. |
| `TURSO_DATABASE_URL` | Runtime aplikasi (`src/lib/prisma.ts`) | Produksi: `libsql://...`. Pengembangan lokal boleh `file:./dev.db`. |
| `TURSO_AUTH_TOKEN` | Runtime aplikasi | Token Turso (kosong untuk file lokal). |
| `AUTH_SECRET` | Auth.js | String acak panjang (minimal 32 byte) untuk menandatangani JWT. |
| `AUTH_TRUST_HOST` | Auth.js | `true` bila di belakang proxy/hosting yang memerlukannya. |
| `NEXT_PUBLIC_APP_URL` | Tautan slip & pesan `wa.me` | Contoh: `https://absenkafe.example.com` (tanpa garis miring di akhir). |
| `CLOUDINARY_CLOUD_NAME` | `src/lib/cloudinary.ts` | Nama cloud. |
| `CLOUDINARY_API_KEY` | `src/lib/cloudinary.ts` | Kunci API (server saja). |
| `CLOUDINARY_API_SECRET` | `src/lib/cloudinary.ts` | Rahasia API (server saja, **jangan** diawali `NEXT_PUBLIC_`). |
| `SEED_SUPERADMIN_NAME` | `seed.ts` | Nama Super Admin awal. |
| `SEED_SUPERADMIN_EMAIL` | `seed.ts` | Email Super Admin awal. |
| `SEED_SUPERADMIN_PASSWORD` | `seed.ts` | Password awal Super Admin (minimal 8 karakter). |

Aturan: berkas `.env*` masuk `.gitignore`; hanya `.env.example` yang di-commit.

---

## 5. Database & Prisma

### 5.1 Koneksi

- `src/lib/prisma.ts` membuat **satu instance** `PrismaClient` (pola singleton melalui `globalThis` agar tidak dibuat ulang saat hot-reload) dengan adapter libSQL yang dikonfigurasi dari `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN`.
- Seluruh akses database dari aplikasi **hanya** melalui `src/lib/prisma.ts`.
- Output Prisma Client berada di folder yang ditentukan `generator` pada `schema.prisma` (`src/generated/prisma`, dimasukkan ke `.gitignore`) dan diimpor dari sana.

### 5.2 Alur Migrasi (SQLite/libSQL)

1. **Pengembangan:** ubah `schema.prisma` → jalankan `prisma migrate dev` terhadap berkas SQLite lokal (`DATABASE_URL=file:./dev.db`) → migrasi tersimpan di `src/prisma/migrations/`.
2. **Produksi (Turso):** terapkan SQL dari berkas `migration.sql` yang baru ke database Turso sesuai panduan resmi Prisma untuk Turso (misal melalui Turso CLI `turso db shell`). Jangan menjalankan `migrate reset` terhadap database produksi.
3. Seed Super Admin dijalankan sekali melalui `prisma db seed` (skrip `tsx src/prisma/seed.ts`).

### 5.3 Skrip `package.json`

| Skrip | Fungsi |
|---|---|
| `dev` | Menjalankan Next.js mode pengembangan. |
| `build` / `start` | Build dan jalankan produksi. |
| `lint` | Linting. |
| `typecheck` | `tsc --noEmit`. |
| `test` | `vitest run` (hanya fungsi murni). |
| `db:generate` | `prisma generate`. |
| `db:migrate` | `prisma migrate dev`. |
| `db:seed` | Menjalankan seed Super Admin. |

---

## 6. Autentikasi & Sesi (Auth.js v5)

### 6.1 Konfigurasi `src/lib/auth.ts`

- Provider: **Credentials** (field `email`, `password`). Tidak ada provider OAuth.
- `session.strategy = "jwt"`.
- Halaman login kustom: `/login`.

### 6.2 Alur `authorize`

1. Validasi input dengan `zod`: email valid, password tidak kosong.
2. Ubah email menjadi huruf kecil, cari `User` berdasarkan `email`.
3. Jika tidak ditemukan atau password tidak cocok (`bcryptjs.compare`) → gagal dengan pesan umum **"Email atau password salah."** (tidak membedakan penyebab).
4. Jika password cocok tetapi `isActive = false` → gagal dengan pesan **"Akun Anda tidak aktif. Hubungi atasan Anda."**
5. Jika berhasil → kembalikan `{ id, name, email, role, companyId }`.

### 6.3 Callback

- `jwt`: simpan `userId` (`token.userId`), `role`, `companyId` (bernilai `null` untuk Super Admin).
- `session`: ekspos `session.user.id`, `session.user.role`, `session.user.companyId`.
- Tipe sesi diperluas melalui deklarasi modul TypeScript sehingga `role` bertipe union string yang ketat dan `companyId` bertipe `string | null`.

### 6.4 Pengalihan Setelah Login

| Peran | Tujuan |
|---|---|
| `SUPER_ADMIN` | `/super-admin` |
| `OWNER` | `/dashboard` |
| `EMPLOYEE` | `/karyawan` |

### 6.5 Pengelolaan Password (Keputusan K-10)

- Hash: `bcryptjs` dengan cost factor 10.
- Panjang minimal password: 8 karakter.
- Password awal dibuat oleh atasan (Super Admin → Owner, Owner → Karyawan). Reset password dilakukan oleh atasan yang sama melalui form ubah data. Tidak ada email, tautan reset, maupun fitur ganti password mandiri.
- `passwordHash` **tidak pernah** dikirim ke klien dan tidak masuk JWT.

### 6.6 Keluar (Logout)

Tombol "Keluar" memanggil Server Action `logoutAction` yang memanggil `signOut({ redirectTo: "/login" })`.

---

## 7. Otorisasi (Tiga Lapis)

Otorisasi **tidak boleh** bergantung pada satu lapis saja. Ketiga lapis berikut wajib ada.

### 7.1 Lapis 1 — `proxy.ts` (cepat, tanpa database)

Membaca JWT dan menerapkan aturan route berdasarkan peran:

| Pola route | Aturan |
|---|---|
| `/super-admin/*` | Hanya `SUPER_ADMIN`. |
| `/dashboard/*` | Hanya `OWNER`. |
| `/karyawan/*` | Hanya `EMPLOYEE`. |
| `/suspended` | Pengguna yang sudah login (peran apa pun). |
| `/login` | Jika sudah login → arahkan ke beranda sesuai peran. |
| Belum login pada route terlindungi | Arahkan ke `/login`. |
| Peran tidak sesuai | Arahkan ke beranda peran pengguna sendiri. |

Pengecualian dari `matcher` proxy: `/_next/*`, berkas statis, `/api/*` (dijaga oleh handler masing-masing), dan `/slip/*` (publik berbasis token).

> Proxy **tidak** memeriksa database. Karena itu Lapis 2 dan 3 wajib ada.

### 7.2 Lapis 2 — Guard pada Layout Server

`src/app/super-admin/layout.tsx`, `src/app/dashboard/layout.tsx`, dan `src/app/karyawan/layout.tsx` masing-masing memanggil `requireRole([...])` sebelum merender anak.

### 7.3 Lapis 3 — Guard pada Setiap Server Action & Route Handler

Setiap Server Action dan Route Handler terautentikasi **wajib** memanggil `requireRole([...])` sebagai langkah pertama, sebelum membaca payload. Alasannya: Server Action dipanggil sebagai permintaan POST langsung dan tidak terlindungi oleh layout.

### 7.4 Kontrak `requireRole(allowedRoles)` (`src/lib/session.ts`)

Urutan pengecekan:

1. Ambil sesi (`auth()`). Tidak ada sesi → `redirect("/login")` (untuk Route Handler: respons `401`).
2. `role` tidak termasuk `allowedRoles` → redirect ke beranda peran sesi (Route Handler: `403`).
3. Untuk `OWNER` dan `EMPLOYEE`, lakukan **satu query** ke database: `User` (`isActive`) beserta `Company.status`.
   - `User.isActive === false` → `redirect("/suspended?alasan=akun")` (Route Handler: `403`).
   - `Company.status !== "ACTIVE"` → `redirect("/suspended?alasan=tenant")` (Route Handler: `403`).
   - `companyId` pada sesi `null` untuk peran selain Super Admin → perlakukan sebagai sesi tidak valid (`401`).
4. Kembalikan objek `{ userId, role, companyId, name }`. **`companyId` untuk query selalu diambil dari objek ini**, tidak pernah dari input klien.

Untuk `SUPER_ADMIN`, langkah 3 dilewati (`companyId = null`).

### 7.5 Halaman `/suspended`

- Parameter `alasan=tenant`: "Akses bisnis Anda sedang ditangguhkan. Silakan hubungi pengelola AbsenKafe."
- Parameter `alasan=akun`: "Akun Anda tidak aktif. Silakan hubungi atasan Anda."
- Memuat tombol **Keluar**.
- Halaman ini tidak memakai `requireRole` (agar tidak terjadi pengalihan berulang); halaman hanya membutuhkan sesi yang ada.

---

## 8. Isolasi Data Multi-Tenant

### 8.1 Aturan Wajib

1. **Setiap** query Prisma terhadap data operasional wajib memuat filter `companyId` yang berasal dari `requireRole()` (sesi server). Model yang wajib: `Branch`, `User` (selain Super Admin), `Shift`, `ShiftSchedule`, `Attendance`, `LeaveRequest`, `PayrollRule`, `PayrollPeriod`, `Payslip`.
2. `PayslipItem` tidak memiliki `companyId`; akses wajib melalui relasi induk: `where: { id, payslip: { companyId } }`.
3. **Dilarang** menerima `companyId`, `role`, `userId` pelaku, atau `reviewedBy` dari body request/FormData klien. Nilai tersebut selalu diisi server dari sesi.
4. **Anti-IDOR:** ID entitas yang dikirim klien (`branchId`, `shiftId`, `userId` karyawan target, `periodId`, `leaveId`, `attendanceId`, `payslipItemId`) wajib diverifikasi milik `companyId` sesi sebelum dipakai. Gunakan `findFirst({ where: { id, companyId } })` atau `updateMany` / `deleteMany` dengan `companyId` pada `where` (jangan `update`/`delete` berdasarkan `id` saja).
5. Untuk data milik karyawan (absen, izin, jadwal, riwayat), peran `EMPLOYEE` wajib ditambah filter `userId = sesi.userId`.
6. Relasi silang wajib konsisten: saat membuat `ShiftSchedule`, `branchId`, `shiftId`, dan `userId` harus ketiganya milik `companyId` yang sama.
7. Pengecualian yang sah dari aturan `companyId`:
   - Query `User` untuk login (`authorize`) berdasarkan email.
   - Seluruh query Super Admin pada `Company` (dan `User` berperan `OWNER` untuk manajemen tenant).
   - Pencarian `Payslip` berdasarkan `publicToken` pada halaman publik (token adalah kunci akses).

### 8.2 Pola Query yang Dianjurkan

```text
BENAR : prisma.branch.findFirst({ where: { id: input.id, companyId: ctx.companyId } })
BENAR : prisma.branch.updateMany({ where: { id: input.id, companyId: ctx.companyId }, data })
SALAH : prisma.branch.update({ where: { id: input.id }, data })      // tidak ada filter companyId
SALAH : prisma.branch.findMany({ where: { companyId: input.companyId } }) // companyId dari klien
```

Pada `updateMany` / `deleteMany`, periksa `count === 0` lalu kembalikan error "Data tidak ditemukan." (jangan membocorkan keberadaan data tenant lain).

### 8.3 Checklist Review Isolasi (wajib lulus untuk tiap fase)

- [ ] Tidak ada `prisma.<model>.<operasi>` pada model operasional tanpa `companyId` dari sesi.
- [ ] Tidak ada `update` / `delete` berdasarkan `id` tunggal.
- [ ] Tidak ada field `companyId`/`role` pada skema `zod` input klien.
- [ ] Semua ID relasi dari klien divalidasi kepemilikannya.
- [ ] Akun Owner tenant A mencoba mengakses ID milik tenant B → hasil "Data tidak ditemukan" (diuji manual).

---

## 9. Validasi Input & Format Error

### 9.1 Aturan Validasi

- Setiap Server Action dan Route Handler memvalidasi payload dengan `zod` (`safeParse`) **sebelum** menyentuh database.
- Pesan error `zod` dalam Bahasa Indonesia (didefinisikan pada skema masing-masing).
- Batas umum:

| Field | Aturan |
|---|---|
| `email` | Format email valid, huruf kecil, maksimal 254 karakter. |
| `password` | Minimal 8 karakter, maksimal 72 karakter (batas `bcrypt`). |
| `name` (orang, bisnis, cabang, shift) | 1–100 karakter setelah `trim`. |
| `phone` | Dinormalisasi ke format `628...` lalu divalidasi dengan pola `^628[0-9]{7,12}$`. Aturan normalisasi: hapus karakter selain angka; awalan `0` → `62`; awalan `62` dipertahankan; awalan `8` → `628`; hasil akhir harus lolos pola. |
| `latitude` / `longitude` | Angka; `-90..90` dan `-180..180`. |
| `radiusMeters` | Bilangan bulat 10–1000. |
| Nilai uang | Bilangan bulat ≥ 0 (`Int`), maksimal 1.000.000.000. |
| `workDate`, `startDate`, `endDate` | String format `YYYY-MM-DD` yang merupakan tanggal valid. |
| `startTime`, `endTime` | String `HH:mm` (24 jam) yang valid. |

### 9.2 Format Hasil Server Action

Semua Server Action mengembalikan objek seragam:

```text
ActionResult =
  | { ok: true,  message?: string, data?: <sesuai aksi> }
  | { ok: false, message: string,  fieldErrors?: { [namaField]: string[] } }
```

`message` selalu Bahasa Indonesia dan aman ditampilkan (tidak berisi detail SQL/stack trace). Kesalahan tak terduga dicatat di server (`console.error`) dan dikembalikan sebagai "Terjadi kesalahan pada server. Silakan coba lagi."

### 9.3 Kode Status Route Handler

| Kode | Pemakaian |
|---|---|
| `200` | Berhasil. |
| `400` | Payload tidak valid, atau **absen ditolak karena di luar radius** (pesan Bahasa Indonesia, tidak ada data tersimpan). |
| `401` | Tidak ada sesi. |
| `403` | Peran tidak sesuai / akun nonaktif / tenant ditangguhkan. |
| `404` | Data atau token tidak ditemukan. |
| `413` | Ukuran berkas melebihi batas. |
| `415` | Tipe berkas tidak didukung. |
| `500` | Kesalahan server. |

Pada Route Handler, body error berbentuk JSON `{ "message": "<teks Bahasa Indonesia>" }`.

---

## 10. Alur Upload Foto (Cloudinary)

### 10.1 Prinsip

- Unggahan dilakukan **dari server** menggunakan kredensial rahasia (signed upload). Tidak memakai unsigned preset dan tidak ada kunci rahasia di klien.
- Klien mengompresi foto sebelum dikirim untuk menghemat kuota.
- Server menyimpan URL hasil unggahan; URL tersebut kemudian dikirim kembali oleh klien bersama data absen/izin dan **diverifikasi server** sebelum disimpan.

### 10.2 Urutan Proses

```mermaid
sequenceDiagram
    participant K as Klien (HP Karyawan)
    participant U as POST /api/upload
    participant C as Cloudinary
    participant A as Server Action (clockIn / clockOut / submitLeave)
    participant D as Turso (Prisma)

    K->>K: Ambil foto (kamera live → canvas), kompres JPEG lebar ≤ 800 px
    K->>U: multipart/form-data { file, purpose }
    U->>U: requireRole(EMPLOYEE), validasi tipe & ukuran
    U->>C: upload_stream (folder absenkafe/{companyId}/{purpose})
    C-->>U: secure_url, public_id
    U->>U: Bentuk URL pengiriman dengan transformasi f_auto,q_auto,w_800,c_limit
    U-->>K: { url }
    K->>A: { photoUrl: url, latitude, longitude, ... }
    A->>A: requireRole, validasi zod, verifikasi photoUrl milik companyId
    A->>A: Validasi Haversine (khusus absen)
    A->>D: Simpan data (hanya jika semua valid)
    A-->>K: ActionResult
```

### 10.3 Spesifikasi `POST /api/upload`

| Item | Aturan |
|---|---|
| Peran | `EMPLOYEE` saja. |
| Body | `multipart/form-data`: `file` (berkas gambar) dan `purpose` ∈ {`ATTENDANCE_PHOTO`, `LEAVE_PROOF`}. |
| Tipe berkas | `image/jpeg`, `image/png`, `image/webp`. Selain itu → `415`. |
| Ukuran maksimum | 3 MB setelah kompresi klien. Lebih besar → `413`. |
| Folder Cloudinary | `absenkafe/{companyId}/{purpose}`. |
| `public_id` | `{userId}-{timestampMs}`. |
| Respons sukses | `{ "url": "<URL pengiriman Cloudinary>" }` |
| Kompresi/transformasi | Saat unggah: batasi lebar 800 px (`c_limit`). Pada URL yang disimpan: sisipkan segmen transformasi `f_auto,q_auto,w_800,c_limit` setelah `/upload/`. Helper `buildOptimizedUrl()` ada di `src/lib/cloudinary.ts`. |

### 10.4 Verifikasi `photoUrl` pada Server Action

Skema `zod` untuk `photoUrl` / `attachmentUrl` wajib memastikan URL:

1. Diawali `https://res.cloudinary.com/{CLOUDINARY_CLOUD_NAME}/`.
2. Mengandung segmen path `/absenkafe/{companyId sesi}/`.

URL yang tidak memenuhi syarat ditolak ("Foto tidak valid. Silakan ambil ulang foto."). Ini mencegah klien menyimpan URL sembarang atau milik tenant lain.

### 10.5 Pengambilan Foto di Klien (Absensi)

- Menggunakan `navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } })` → elemen `<video>` → tombol "Ambil Foto" menggambar frame ke `<canvas>` → `canvas.toBlob("image/jpeg", 0.8)` dengan lebar maksimum 800 px (tinggi proporsional).
- **Dilarang** memakai `<input type="file">` pada halaman absen. Tidak ada jalur unggah dari galeri.
- Jika izin kamera ditolak atau tidak tersedia: tampilkan pesan "Izin kamera diperlukan untuk absen. Aktifkan kamera pada pengaturan browser Anda." dan tombol kirim tetap nonaktif.
- Stream kamera wajib dihentikan (`track.stop()`) setelah foto diambil dan saat komponen dilepas.
- Pembatasan teknis: kamera `getUserMedia` memastikan foto berasal dari kamera pada perilaku browser standar, tetapi server tidak dapat membuktikan keaslian sumber foto. MVP menerima batasan ini (validasi foto = bukti audit Owner).

### 10.6 Foto Bukti Izin/Sakit

Form izin memakai `<input type="file" accept="image/*">` (boleh kamera atau galeri). Berkas dikompresi di klien dengan aturan yang sama (lebar maksimum 800 px, JPEG), diunggah ke `/api/upload` dengan `purpose = LEAVE_PROOF`, lalu URL dikirim bersama form.

---

## 11. Alur Teknis Absensi

Aturan rumus ada di `04_BUSINESS_LOGIC.md` (Bagian 2–5). Bagian ini menetapkan **urutan eksekusi** pada server.

### 11.1 Server Action `clockIn`

1. `requireRole(["EMPLOYEE"])`.
2. Validasi `zod`: `{ photoUrl, latitude, longitude }`.
3. Tentukan `workDate` (tanggal WIB dari waktu server saat ini) dan cari `ShiftSchedule` karyawan pada `workDate` (beserta `Shift` dan `Branch`).
4. Tentukan cabang tujuan: `schedule.branch`, atau bila tidak ada jadwal, `user.branch` (cabang utama). Jika keduanya tidak ada → error "Anda belum ditetapkan ke cabang. Hubungi Owner."
5. Hitung jarak Haversine. Jika `jarak > radiusMeters` → **kembalikan galat `400`/`ok:false`, berhenti, tanpa menyimpan apa pun**.
6. Periksa duplikasi (absen terbuka dalam 18 jam terakhir; absen sudah ada pada `workDate`) sesuai `04` Bagian 3.
7. Hitung `lateMinutes` (jika ada jadwal) sesuai `04` Bagian 4.
8. Simpan `Attendance` baru dengan `clockInAt = waktu server`. **Waktu absen selalu diambil dari server, tidak dari klien.**

### 11.2 Server Action `clockOut`

1. `requireRole(["EMPLOYEE"])`, validasi `zod` (`{ photoUrl, latitude, longitude }`).
2. Cari `Attendance` terbuka milik karyawan (`clockOutAt = null`, `clockInAt` dalam 18 jam terakhir, terbaru). Tidak ditemukan → error.
3. Validasi Haversine terhadap `attendance.branchId`. Di luar radius → ditolak, tanpa menyimpan.
4. Hitung `overtimeMinutes` & `overtimeStatus` sesuai `04` Bagian 5.
5. Perbarui record yang sama (`clockOutAt`, `clockOutPhotoUrl`, `overtimeMinutes`, `overtimeStatus`) menggunakan `updateMany` dengan `where: { id, companyId, userId, clockOutAt: null }` agar aman terhadap permintaan ganda (hasil `count = 0` → error "Absen pulang sudah tercatat.").

### 11.3 Geolocation di Klien

- `navigator.geolocation.getCurrentPosition` dengan `enableHighAccuracy: true`, `timeout: 15000`, `maximumAge: 0`.
- Izin lokasi ditolak / waktu habis → pesan "Lokasi tidak dapat diperoleh. Aktifkan GPS dan izinkan akses lokasi, lalu coba lagi." dan absen tidak dikirim.
- Koordinat dikirim sebagai nilai `latitude` dan `longitude` (angka); jarak **selalu dihitung ulang di server**.
- Pemalsuan lokasi (mock location) tidak dideteksi pada MVP.

---

## 12. Slip Gaji Publik & PDF

### 12.1 Pembuatan Token

- `Payslip.publicToken` dibuat otomatis saat baris `Payslip` pertama kali dibuat (`@default(uuid())`, UUID v4 berentropi 122 bit; tidak dapat ditebak).
- Token tidak berubah saat "Hitung Ulang".

### 12.2 Halaman `/slip/[token]`

1. Server Component mencari `Payslip` berdasarkan `publicToken` **dan** `payrollPeriod.status = "FINALIZED"`.
2. Tidak ditemukan atau periode belum final → `notFound()`.
3. Jika ditemukan → tampilkan slip langsung (tanpa login): nama bisnis, periode, nama karyawan, tipe gaji, rincian pendapatan & potongan, gaji bersih, dan tombol **"Unduh PDF"** ke `/api/slip/{token}/pdf`.
4. Data yang ditampilkan dibatasi pada isi slip. **Jangan** menampilkan `companyId`, `userId`, email, nomor telepon, atau hash apa pun.
5. Halaman menyertakan meta `robots: noindex, nofollow`.

### 12.3 Endpoint `GET /api/slip/[token]/pdf`

- `export const runtime = "nodejs"` dan `dynamic = "force-dynamic"`.
- Validasi sama seperti halaman (token + periode `FINALIZED`), tidak ditemukan → `404` JSON.
- Menghasilkan PDF dengan `@react-pdf/renderer` (ukuran A4, font bawaan Helvetica, teks Bahasa Indonesia, format `Rp 1.234.567`).
- Header respons: `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="slip-gaji-{nama-karyawan}-{periode}.pdf"` (nama dan periode di-slugify huruf kecil, spasi → `-`, hanya `a-z0-9-`), `Cache-Control: no-store`.

### 12.4 Isi Slip (Halaman & PDF identik)

| Bagian | Isi |
|---|---|
| Kop | Nama bisnis, judul "SLIP GAJI", periode (nama + rentang tanggal). |
| Identitas | Nama karyawan, tipe gaji (Bulanan/Harian), jumlah hari hadir. |
| Pendapatan | Gaji Pokok; Tunjangan Harian (hari hadir × tunjangan); Lembur (disetujui); setiap `PayslipItem` bertipe `EARNING`. |
| Potongan | Potongan Keterlambatan; setiap `PayslipItem` bertipe `DEDUCTION`. |
| Total | **Gaji Bersih (Take Home Pay)** = `netPay`. |
| Penutup | Teks "Dokumen ini dibuat otomatis oleh AbsenKafe." |

### 12.5 Penangguhan Tenant & Slip (Keputusan K-09)

Halaman dan PDF slip bersifat publik berbasis token dan tidak dijaga oleh pengecekan status tenant (karena tidak ada sesi). Hanya slip periode `FINALIZED` yang dapat dibuka.

### 12.6 Tautan `wa.me`

Dibangun di sisi server atau klien pada dashboard Owner sesuai `04_BUSINESS_LOGIC.md` Bagian 8. Tombol dibuka dengan `target="_blank"` dan `rel="noopener noreferrer"`.

---

## 13. Kontrak Server Actions & Route Handlers

Semua aksi memakai `requireRole` + `zod` + filter `companyId` (Bagian 7–9). `Peran` menunjukkan siapa yang boleh memanggil.

### 13.1 Autentikasi

| Aksi | Peran | Keterangan |
|---|---|---|
| `loginAction` | Publik | Memanggil `signIn("credentials")`, menampilkan pesan error Bahasa Indonesia. |
| `logoutAction` | Login | `signOut`. |

### 13.2 Super Admin (`src/actions/tenant.ts`)

| Aksi | Keterangan |
|---|---|
| `createTenant` | Transaksi tunggal: buat `Company` (`ACTIVE`) + `PayrollRule` bawaan + `User` `OWNER`. Email sudah terpakai → "Email sudah terdaftar." |
| `updateTenant` | Ubah nama bisnis. |
| `setTenantStatus` | Set `ACTIVE` / `SUSPENDED`. |
| `resetOwnerPassword` | Ganti password Owner (hash baru). |
| `deleteEmptyTenant` | Hapus tenant hanya jika tidak ada `Branch` dan tidak ada `User` berperan `EMPLOYEE`; menghapus `Company`, `PayrollRule`, dan `User` Owner dalam satu transaksi. |

### 13.3 Owner

| Berkas | Aksi | Keterangan |
|---|---|---|
| `company.ts` | `updateCompanyProfile` | Ubah nama bisnis milik sendiri. |
| `branch.ts` | `createBranch`, `updateBranch`, `deleteBranch` | Hapus ditolak bila masih dipakai karyawan, jadwal, atau absensi ("Cabang masih digunakan dan tidak dapat dihapus."). |
| `employee.ts` | `createEmployee`, `updateEmployee` (termasuk reset password opsional), `setEmployeeActive`, `deleteEmployee` | `deleteEmployee` hanya jika belum memiliki jadwal/absensi/izin/slip; selain itu gunakan `setEmployeeActive(false)`. Peran yang dibuat selalu `EMPLOYEE`. |
| `shift.ts` | `createShift`, `updateShift`, `deleteShift` | Hapus ditolak bila sudah dipakai di jadwal. |
| `roster.ts` | `assignShift` (upsert per `userId` + `workDate`), `clearShift` | Menolak perubahan jika sudah ada `Attendance` yang mengacu pada jadwal tersebut. |
| `leave.ts` | `reviewLeave` | `PENDING` → `APPROVED`/`REJECTED`; isi `reviewedBy` dari sesi. |
| `overtime.ts` | `reviewOvertime` | `PENDING` → `APPROVED`/`REJECTED`; ditolak bila `workDate` berada di periode `FINALIZED`. |
| `payroll-rule.ts` | `savePayrollRule` | Update baris `PayrollRule` milik tenant. |
| `payroll.ts` | `createPeriod`, `updatePeriod` (hanya `DRAFT`), `calculatePayroll`, `addPayslipItem`, `updatePayslipItem`, `deletePayslipItem`, `finalizePeriod` | Aturan lengkap pada `04` Bagian 7–8. |

### 13.4 Karyawan

| Berkas | Aksi | Keterangan |
|---|---|---|
| `attendance.ts` | `clockIn`, `clockOut` | Bagian 11. |
| `leave.ts` | `submitLeave` | Buat `LeaveRequest` berstatus `PENDING`. |

### 13.5 Route Handlers

| Endpoint | Metode | Peran | Keterangan |
|---|---|---|---|
| `/api/auth/[...nextauth]` | `GET`, `POST` | Publik | Handler Auth.js. |
| `/api/upload` | `POST` | `EMPLOYEE` | Bagian 10. |
| `/api/slip/[token]/pdf` | `GET` | Publik (token) | Bagian 12. |

---

## 14. Aturan Frontend

1. **Server Components default.** Data dibaca langsung di Server Component melalui Prisma (dengan filter `companyId`). Mutasi melalui Server Action.
2. **Client Components** hanya untuk: `AttendanceCamera` (kamera + GPS + kirim absen), form dengan `useActionState`, dialog konfirmasi, dan interaksi tabel roster.
3. Setelah mutasi berhasil, panggil `revalidatePath` pada halaman terkait.
4. **Layout:**
   - Super Admin & Owner: sidebar (desktop) + `Sheet` menu (mobile), tabel dengan `overflow-x-auto`.
   - Karyawan: tampilan satu kolom, bilah navigasi bawah dengan 4 tab (Beranda, Jadwal, Izin, Riwayat); tombol aksi utama lebar penuh.
5. Setiap aksi destruktif (hapus, tangguhkan, finalisasi) memakai `AlertDialog` konfirmasi berbahasa Indonesia.
6. Setiap daftar menampilkan keadaan kosong dalam Bahasa Indonesia (contoh: "Belum ada data cabang.") dan keadaan memuat (`Skeleton`).
7. Notifikasi hasil aksi memakai toast (`sonner`) dengan `message` dari `ActionResult`.
8. Tanggal & uang diformat melalui `src/lib/date.ts` dan `src/lib/format.ts`; tidak ada pemformatan ad hoc di komponen.
9. Atribut `lang="id"` pada elemen `<html>`.

---

## 15. Checklist Keamanan

- [ ] Password di-hash `bcryptjs`; `passwordHash` tidak pernah keluar dari server.
- [ ] `AUTH_SECRET` kuat dan hanya di variabel lingkungan.
- [ ] Rahasia Cloudinary hanya di server; tidak ada variabel `NEXT_PUBLIC_` untuk rahasia.
- [ ] Setiap Server Action & Route Handler (kecuali yang berstatus publik) memanggil `requireRole` terlebih dahulu.
- [ ] Setiap query operasional memuat `companyId` dari sesi.
- [ ] Setiap payload divalidasi `zod`; field `companyId`/`role` tidak pernah dibaca dari klien.
- [ ] URL foto diverifikasi berasal dari folder Cloudinary tenant sendiri.
- [ ] Waktu absen berasal dari server; jarak dihitung di server.
- [ ] Status tenant & `isActive` dicek pada setiap permintaan terautentikasi Owner/Karyawan.
- [ ] Token slip acak (UUID v4), hanya slip periode `FINALIZED` yang dapat dibuka, halaman bertanda `noindex`.
- [ ] Pesan error tidak membocorkan detail internal (SQL, stack trace, keberadaan data tenant lain).
- [ ] HTTPS aktif di produksi.
