# Panduan Deploy Produksi AbsenKafe

Panduan langkah demi langkah untuk men-deploy **AbsenKafe** ke produksi menggunakan **Turso Cloud** (libSQL), **Cloudinary**, dan **Vercel**.

---

## Prasyarat

1. Akun **Turso** (`https://turso.tech`) dan **Turso CLI** terpasang di komputer lokal.
2. Akun **Cloudinary** (`https://cloudinary.com`) untuk penyimpanan foto absensi dan bukti izin/sakit.
3. Akun **Vercel** (`https://vercel.com`) yang terhubung ke repository GitHub proyek ini.
4. Node.js versi 20+ dan repository lokal sudah berada di branch `main` terbaru.

---

## Langkah 1 — Setup Database Turso Cloud

### 1.1 Buat Database dan Token
Login ke Turso CLI lalu buat database baru (contoh wilayah terdekat, mis. Singapura `sin`):

```bash
turso auth login
turso db create absenkafe --location sin
```

Ambil URL koneksi dan buat token autentikasi:

```bash
turso db show absenkafe --url
turso db tokens create absenkafe
```

Simpan kedua nilai tersebut:
- `TURSO_DATABASE_URL`: format `libsql://absenkafe-<org>.turso.io`
- `TURSO_AUTH_TOKEN`: token JWT panjang dari perintah kedua

### 1.2 Terapkan Migrasi Skema Prisma ke Turso
Jalankan seluruh file migrasi SQL secara berurutan langsung ke shell Turso (jangan gunakan `prisma migrate reset` pada database produksi):

```bash
turso db shell absenkafe < src/prisma/migrations/20261213070750_init/migration.sql
turso db shell absenkafe < src/prisma/migrations/20261214142035_add_user_session_version/migration.sql
```

*(Pastikan setiap file `migration.sql` di dalam `src/prisma/migrations/` diterapkan berurutan sesuai timestamp foldernya.)*

Verifikasi tabel sudah terbentuk:

```bash
turso db shell absenkafe ".tables"
```

Pastikan muncul tabel `Company`, `Branch`, `User`, `Shift`, `ShiftSchedule`, `Attendance`, `LeaveRequest`, `PayrollRule`, `PayrollPeriod`, `Payslip`, dan `PayslipItem`.

### 1.3 Seed Akun Super Admin Produksi
Jalankan seed **satu kali** mengarah ke database Turso produksi (isi email dan password kuat untuk akun Super Admin):

**PowerShell (Windows):**
```powershell
$env:TURSO_DATABASE_URL="libsql://absenkafe-<org>.turso.io"
$env:TURSO_AUTH_TOKEN="<token-turso-anda>"
$env:SEED_SUPERADMIN_NAME="Super Admin"
$env:SEED_SUPERADMIN_EMAIL="admin@domain-anda.com"
$env:SEED_SUPERADMIN_PASSWORD="PasswordKuatMinimal8Karakter!"
npx tsx src/prisma/seed.ts
```

**Bash (macOS / Linux):**
```bash
TURSO_DATABASE_URL="libsql://absenkafe-<org>.turso.io" \
TURSO_AUTH_TOKEN="<token-turso-anda>" \
SEED_SUPERADMIN_NAME="Super Admin" \
SEED_SUPERADMIN_EMAIL="admin@domain-anda.com" \
SEED_SUPERADMIN_PASSWORD="PasswordKuatMinimal8Karakter!" \
npx tsx src/prisma/seed.ts
```

Script `seed.ts` bersifat idempoten dan tidak membuat akun duplikat jika dijalankan ulang.

---

## Langkah 2 — Setup Cloudinary

1. Masuk ke **Cloudinary Dashboard → Settings / Programmable Media → API Keys**.
2. Catat tiga kredensial berikut:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
3. Tidak perlu membuat *unsigned upload preset*. Aplikasi melakukan unggahan bertanda tangan (*signed upload*) dari server pada endpoint `/api/upload`, dan tidak pernah mengekspose `CLOUDINARY_API_SECRET` ke browser.

---

## Langkah 3 — Deploy ke Vercel

### 3.1 Import Repository
1. Buka dashboard Vercel → **Add New → Project**.
2. Pilih repository GitHub `absenkafe` (branch `main`).
3. **Framework Preset:** `Next.js` (otomatis terdeteksi).
4. **Build Command:** biarkan default `npm run build` (sudah menjalankan `prisma generate && next build`, serta `postinstall` otomatis menjalankan `prisma generate`).

### 3.2 Isi Environment Variables di Vercel
Pada halaman **Settings → Environment Variables** (untuk *Production*), masukkan seluruh variabel wajib berikut:

| Variabel | Nilai / Contoh | Keterangan |
|---|---|---|
| `TURSO_DATABASE_URL` | `libsql://absenkafe-<org>.turso.io` | URL Turso Cloud dari Langkah 1.1 |
| `TURSO_AUTH_TOKEN` | `<token-turso>` | Token autentikasi Turso dari Langkah 1.1 |
| `AUTH_SECRET` | `<string-acak-32-byte+>` | Buat baru dan unik untuk produksi (mis. `openssl rand -base64 32`) |
| `AUTH_TRUST_HOST` | `true` | Wajib agar Auth.js v5 mengenali host di balik proxy Vercel |
| `NEXT_PUBLIC_APP_URL` | `https://absenkafe.vercel.app` | URL domain produksi **HTTPS tanpa garis miring di akhir** (dipakai untuk tautan slip & `wa.me`) |
| `CLOUDINARY_CLOUD_NAME` | `<cloud-name>` | Dari Langkah 2 |
| `CLOUDINARY_API_KEY` | `<api-key>` | Dari Langkah 2 |
| `CLOUDINARY_API_SECRET` | `<api-secret>` | Rahasia server saja, **jangan** diawali `NEXT_PUBLIC_` |

> **Catatan:** Jangan mengisi `SEED_SUPERADMIN_PASSWORD` di Vercel jika seed sudah dijalankan dari Langkah 1.3. Variabel `DATABASE_URL` juga tidak wajib di Vercel karena skrip `build` sudah menangani fallback dan runtime memakai `TURSO_DATABASE_URL`.

### 3.3 Deploy & Uji Penerimaan (UAT) Produksi
1. Klik **Deploy** dan tunggu hingga build selesai.
2. Setelah domain HTTPS aktif (wajib HTTPS agar kamera `getUserMedia` dan geolocation HP berfungsi), lakukan verifikasi singkat:
   - Buka `https://<domain-anda>/login` → login sebagai Super Admin → buat 1 tenant uji + Owner.
   - Login sebagai Owner → buat 1 cabang (koordinat & radius), 1 master shift, 1 karyawan (lengkapi nomor WA `08...`), dan 1 jadwal shift hari ini.
   - Login sebagai Karyawan dari HP → lakukan **Absen Masuk** (kamera live + GPS) dan pastikan foto tersimpan di Cloudinary serta muncul di `/dashboard/absensi`.
   - Uji ajukan izin dengan foto bukti → setujui di `/dashboard/izin`.
   - Uji proses payroll → finalisasi → buka tautan `/slip/[token]` di jendela privat → klik **Unduh PDF** dan cek pesan **Kirim ke WA**.
3. Setelah semua lulus, hapus tenant uji (atau nonaktifkan/tangguhkan jika sudah memiliki data operasional).
