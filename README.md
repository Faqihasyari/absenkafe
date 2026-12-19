# AbsenKafe

Sistem absensi karyawan berbasis kamera live dan GPS serta penggajian (payroll) multi-cabang untuk bisnis kafe/F&B dan ritel. Dibangun dengan arsitektur multi-tenant terisolasi (`companyId`) sehingga satu aplikasi dapat melayani banyak bisnis secara aman.

---

## Fitur Utama

### 1. Panel Super Admin (`/super-admin`)
- Mengelola daftar tenant (bisnis/kafe) beserta statistik ringkas (Total, Aktif, Ditangguhkan).
- Menambah bisnis baru sekaligus akun Owner pertama secara atomik (beserta aturan payroll bawaan).
- Mengaktifkan/menangguhkan akses tenant (`ACTIVE` / `SUSPENDED`), mereset password Owner, dan menghapus tenant kosong.

### 2. Dashboard Owner (`/dashboard`)
- **Profil & Cabang:** Mengelola profil bisnis serta lokasi outlet lengkap dengan koordinat GPS dan radius absensi (meter).
- **Karyawan:** Mengelola akun karyawan (tanpa registrasi publik), cabang utama, skema gaji (`Bulanan` / `Harian`), tunjangan harian, dan status aktif.
- **Master Shift & Jadwal Mingguan:** Menyusun jam kerja (termasuk *overnight shift* / shift lintas hari) dan roster mingguan per karyawan/cabang.
- **Rekap Absensi, Izin, & Lembur:** Memantau jam masuk/pulang beserta foto audit, menyetujui/menolak pengajuan sakit/izin/cuti beserta foto bukti, dan meninjau pengajuan lembur karyawan.
- **Payroll & Slip Gaji:** Mengatur aturan keterlambatan & tarif lembur, membuat periode payroll (`DRAFT` → `FINALIZED`), menghitung gaji otomatis, menambah/mengubah komponen manual (tunjangan/potongan), mengunduh Slip Gaji PDF, dan membagikan tautan slip gaji ke WhatsApp (`wa.me`).

### 3. Portal Karyawan Mobile-First (`/karyawan`)
- **Absen Masuk & Pulang (`/karyawan/absen`):** Wajib tangkap kamera live (bukan galeri) dengan kompresi otomatis ke Cloudinary dan validasi radius GPS (Haversine) di sisi server.
- **Jadwal Kerja (`/karyawan/jadwal`):** Melihat jadwal shift mingguan.
- **Pengajuan Izin & Sakit (`/karyawan/izin`):** Mengirim pengajuan izin/sakit/cuti dengan lampiran foto bukti.
- **Riwayat Absensi (`/karyawan/riwayat`):** Memantau catatan kehadiran pribadi per bulan (zona waktu WIB).

### 4. Slip Gaji Publik (`/slip/[token]` & `/api/slip/[token]/pdf`)
- Tautan slip gaji ber-token UUID acak yang hanya terbuka untuk periode `FINALIZED`, dilengkapi tampilan web responsif dan unduhan berkas PDF resmi.

---

## Tech Stack

- **Framework:** Next.js 16.5 (App Router, Turbopack), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, shadcn/ui, Lucide Icons, Sonner
- **Database & ORM:** Prisma ORM (`@prisma/adapter-libsql`) + SQLite / Turso (libSQL)
- **Autentikasi:** Auth.js v5 (`next-auth@beta`) berbasis JWT + Credentials, proteksi 3 lapis, dan `sessionVersion`
- **Media & Dokumen:** Cloudinary (signed upload dari server + validasi magic-bytes), `@react-pdf/renderer`
- **Validasi & Pengujian:** Zod v4, Vitest

---

## Menjalankan di Lokal

### 1. Prasyarat
- Node.js 20+
- Akun [Cloudinary](https://cloudinary.com) (untuk unggah foto absensi & bukti izin)
- Database SQLite lokal (`file:./dev.db`) atau [Turso Cloud](https://turso.tech)

### 2. Instalasi & Konfigurasi Environment
Salin `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Isi variabel berikut di `.env`:

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` / `TURSO_DATABASE_URL` | Koneksi database lokal (`file:./dev.db`) atau URL Turso (`libsql://...`) |
| `TURSO_AUTH_TOKEN` | Token Turso Cloud (kosongkan jika memakai `file:./dev.db`) |
| `AUTH_SECRET` | String acak rahasia minimal 32 byte (`openssl rand -base64 32`) |
| `AUTH_TRUST_HOST` | Set ke `true` |
| `NEXT_PUBLIC_APP_URL` | URL aplikasi tanpa `/` di akhir (lokal: `http://localhost:3000`) |
| `CLOUDINARY_CLOUD_NAME` | Nama cloud Cloudinary |
| `CLOUDINARY_API_KEY` | API key Cloudinary |
| `CLOUDINARY_API_SECRET` | API secret Cloudinary (hanya server) |
| `SEED_SUPERADMIN_NAME` | Nama akun Super Admin awal |
| `SEED_SUPERADMIN_EMAIL` | Email akun Super Admin awal |
| `SEED_SUPERADMIN_PASSWORD` | Password Super Admin awal (min. 8 karakter) |

### 3. Migrasi Database, Seed, & Jalankan Server

```bash
npm install
npx prisma migrate dev
npm run db:seed
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser dan login menggunakan kredensial Super Admin yang telah di-seed.

> **Catatan kamera & GPS:** Browser hanya mengizinkan akses kamera (`getUserMedia`) dan geolokasi pada `http://localhost:3000` atau domain **HTTPS**.

---

## Perintah Penting

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server development (`localhost:3000`) |
| `npm run build` | Generate Prisma Client dan build produksi Next.js |
| `npm run typecheck` | Pengecekan tipe TypeScript (`tsc --noEmit`) |
| `npm run lint` | Pengecekan ESLint |
| `npm run test` | Menjalankan seluruh unit test Vitest |
| `npm run db:migrate` | Membuat & menerapkan migrasi Prisma lokal |
| `npm run db:seed` | Menjalankan seed Super Admin awal (idempoten) |

---

## Dokumentasi & Deploy Produksi

- Spesifikasi proyek tersedia di folder [`docs/`](./docs/).
- Panduan lengkap deploy produksi ke **Turso Cloud + Cloudinary + Vercel** tersedia di [`docs/DEPLOY.md`](./docs/DEPLOY.md).
