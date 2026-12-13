# 05 — Roadmap Pengerjaan MVP AbsenKafe

> **Dokumen terkait:** `01_PRD.md` (fitur F-01 s.d. F-07), `02_ARCHITECTURE.md`, `03_DATABASE_SCHEMA.md`, `04_BUSINESS_LOGIC.md`.
> **Aturan utama:** kerjakan fase **berurutan**. Satu fase dinyatakan selesai hanya jika **seluruh** kotak pada "Kriteria Selesai" fase tersebut dapat dicentang berdasarkan hasil verifikasi nyata. Jangan memulai fase berikutnya sebelum itu.

---

## 0. Aturan Kerja untuk AI Coding Agent

1. **Baca dulu** dokumen `01`–`04` secara utuh sebelum menulis kode. Rumus, nilai bawaan, dan pesan galat harus identik dengan `04_BUSINESS_LOGIC.md`; skema harus identik dengan `03_DATABASE_SCHEMA.md`.
2. **Jangan menambah fitur** di luar cakupan (`01_PRD.md` Bagian 8). Bila menemukan celah spesifikasi, pilih opsi paling sederhana yang konsisten dengan dokumen, lalu catat keputusan di bagian "Catatan Keputusan" pada berkas `docs/DECISIONS.md` (dibuat saat dibutuhkan; satu baris per keputusan).
3. **Bahasa:** seluruh teks UI, validasi, dan pesan galat Bahasa Indonesia. Identifier kode Bahasa Inggris.
4. **Keamanan setiap fase:** terapkan Checklist Review Isolasi (`02` Bagian 8.3) dan guard `requireRole` (`02` Bagian 7) pada setiap Server Action/Route Handler yang dibuat pada fase itu.
5. **Commit per fase** (atau per kelompok tugas) dengan pesan Bahasa Indonesia yang jelas.

### 0.1 Definisi Selesai (berlaku untuk setiap fase)

- [ ] `npm run lint` tanpa galat.
- [ ] `npm run typecheck` tanpa galat (TypeScript `strict: true`).
- [ ] `npm run test` lulus (setelah Fase 1 ada pengujian).
- [ ] `npm run build` sukses.
- [ ] Tidak ada rahasia (`.env`) yang ter-commit.
- [ ] Semua teks UI pada halaman yang dibuat di fase ini berbahasa Indonesia.
- [ ] Checklist isolasi tenant (`02` Bagian 8.3) lulus untuk semua query/aksi baru.
- [ ] Tidak ada fitur di luar cakupan yang ditambahkan.

### 0.2 Peta Fase

| Fase | Judul | Fitur PRD | Hasil utama |
|---|---|---|---|
| 1 | Fondasi: proyek, database, autentikasi, proteksi | (fondasi) | Login per peran + tenant ditangguhkan terblokir |
| 2 | Panel Super Admin | F-01 | Tenant & Owner dapat dibuat dan ditangguhkan |
| 3 | Dashboard Owner — Data Master | F-02, F-04 | Cabang, karyawan, shift, roster |
| 4 | Antarmuka Karyawan & Cloudinary | F-03, F-05 | Absen kamera+GPS, izin/sakit, approval izin |
| 5 | Engine Payroll | F-06 | Aturan, approval lembur, periode, kalkulasi |
| 6 | Slip Gaji PDF & `wa.me` | F-07 | Finalisasi, slip publik, PDF, tombol WA |

---

## Fase 1 — Fondasi Proyek, Database, Autentikasi, dan Proteksi

**Tujuan:** kerangka proyek berjalan dengan login, pengalihan per peran, dan pemblokiran tenant yang ditangguhkan.

### 1.1 Inisialisasi proyek
- [ ] Buat proyek Next.js (App Router, TypeScript, Tailwind CSS, ESLint, direktori `src/`).
- [ ] Aktifkan `"strict": true` pada `tsconfig.json`.
- [ ] Inisialisasi shadcn/ui dan tambahkan komponen pada `02` Bagian 2.3.
- [ ] Set `<html lang="id">` dan metadata aplikasi "AbsenKafe".
- [ ] Buat struktur folder sesuai `02` Bagian 3 (folder kosong boleh berisi `.gitkeep`).

### 1.2 Dependensi, lingkungan, dan skrip
- [ ] Pasang dependensi sesuai `02` Bagian 2.2 (runtime & dev).
- [ ] Buat `.env.example` sesuai `02` Bagian 4; pastikan `.env*` (kecuali contoh) di `.gitignore`; tambahkan `src/generated/` ke `.gitignore`.
- [ ] Tambahkan skrip `package.json` sesuai `02` Bagian 5.3 (`typecheck`, `test`, `db:*`).
- [ ] Konfigurasi Vitest (hanya untuk fungsi murni).

### 1.3 Prisma & Turso
- [ ] Periksa panduan resmi Prisma untuk Turso sesuai versi Prisma terpasang (`02` Bagian 2.2).
- [ ] Buat `prisma.config.ts` (skema `src/prisma/schema.prisma`, migrasi `src/prisma/migrations`, seed `tsx src/prisma/seed.ts`).
- [ ] Salin `schema.prisma` dari `03` Bagian 2 **tanpa perubahan** bentuk model/kolom/index.
- [ ] Jalankan migrasi awal terhadap SQLite lokal; terapkan ke Turso sesuai `02` Bagian 5.2.
- [ ] Buat `src/lib/prisma.ts` (singleton + adapter libSQL).
- [ ] Buat `src/lib/constants.ts` (konstanta `03` Bagian 3 + label tampilan `01` Bagian 6).
- [ ] Buat `src/lib/date.ts` (`toWorkDate`, `combineWib`, `diffMinutes`, format tanggal Indonesia) dan `src/lib/format.ts` (Rupiah, normalisasi nomor telepon).
- [ ] Tulis pengujian Vitest untuk `date.ts` dan normalisasi telepon (lihat tabel uji 1.8).
- [ ] Buat `src/prisma/seed.ts` untuk akun Super Admin (`03` Bagian 8), idempoten.

### 1.4 Autentikasi (Auth.js v5)
- [ ] `src/lib/auth.ts`: Credentials Provider, alur `authorize` (`02` Bagian 6.2), session JWT, callback `jwt`/`session`.
- [ ] Deklarasi tipe sesi (`userId`, `role`, `companyId`).
- [ ] `src/app/api/auth/[...nextauth]/route.ts`.
- [ ] Halaman `/login` (Bahasa Indonesia, tampilan mobile-first), `loginAction`, pesan galat sesuai `02` Bagian 6.2.
- [ ] `logoutAction` dan tombol "Keluar".

### 1.5 Proteksi
- [ ] `src/proxy.ts` (atau `middleware.ts` sesuai versi Next.js) dengan aturan `02` Bagian 7.1.
- [ ] `src/lib/session.ts` dengan `requireRole` sesuai `02` Bagian 7.4.
- [ ] Layout guard untuk `/super-admin`, `/dashboard`, `/karyawan` (`02` Bagian 7.2).
- [ ] Halaman `/suspended` dengan dua alasan (`02` Bagian 7.5) dan `src/app/page.tsx` sebagai pengarah.
- [ ] Halaman beranda sementara per peran (judul + nama pengguna + tombol Keluar).

### 1.6 Tabel Uji Fungsi Murni (Vitest)

| Fungsi | Masukan | Keluaran yang diharapkan |
|---|---|---|
| `toWorkDate` | `2026-10-10T14:55:00Z` | `"2026-10-10"` (21:55 WIB) |
| `toWorkDate` | `2026-10-10T17:30:00Z` | `"2026-10-11"` (00:30 WIB) |
| `combineWib` | `("2026-10-10","22:00",0)` | `2026-10-10T15:00:00.000Z` |
| `combineWib` | `("2026-10-10","06:00",1)` | `2026-10-10T23:00:00.000Z` |
| `diffMinutes` | selisih 5 menit 59 detik | `5` |
| Normalisasi telepon | `0812-3456-7890` | `6281234567890` |
| Normalisasi telepon | `+62 812 3456 7890` | `6281234567890` |
| Normalisasi telepon | `81234567890` | `6281234567890` |
| Normalisasi telepon | `12345` | tidak valid |

### Kriteria Selesai Fase 1 (Verifikasi)
- [ ] Seluruh item "Definisi Selesai" (0.1) terpenuhi.
- [ ] Menjalankan seed dua kali tidak membuat Super Admin ganda.
- [ ] Login Super Admin berhasil dan diarahkan ke `/super-admin`.
- [ ] Login dengan password salah menampilkan "Email atau password salah." (email tidak ada dan password salah menampilkan pesan yang sama).
- [ ] Menggunakan data uji sementara (dibuat lewat Prisma Studio atau skrip sementara yang **tidak** di-commit): Owner diarahkan ke `/dashboard`, Karyawan ke `/karyawan`.
- [ ] Pengguna tanpa sesi yang membuka `/dashboard`, `/karyawan`, `/super-admin` diarahkan ke `/login`.
- [ ] Owner membuka `/super-admin` dan Karyawan membuka `/dashboard` → diarahkan ke beranda peran masing-masing.
- [ ] Pengguna yang sudah login membuka `/login` → diarahkan ke beranda peran.
- [ ] Mengubah `Company.status` menjadi `SUSPENDED` → Owner **dan** Karyawan tenant itu pada permintaan berikutnya dialihkan ke `/suspended?alasan=tenant`.
- [ ] Mengubah `User.isActive` menjadi `false` → login ditolak dengan "Akun Anda tidak aktif. Hubungi atasan Anda."; sesi yang sudah ada dialihkan ke `/suspended?alasan=akun`.
- [ ] Tidak ada route registrasi publik.
- [ ] Seluruh pengujian Vitest pada tabel 1.6 lulus.

---

## Fase 2 — Panel Super Admin (`/super-admin`) — F-01

**Tujuan:** Super Admin dapat membuat tenant beserta Owner pertama dan mengendalikan statusnya.

### 2.1 Validasi & aksi (`src/lib/validations/tenant.ts`, `src/actions/tenant.ts`)
- [ ] Skema `zod`: nama bisnis, nama Owner, email Owner, password Owner (≥ 8), nomor WA Owner opsional (dinormalisasi).
- [ ] `createTenant`: transaksi tunggal membuat `Company` (`ACTIVE`), `PayrollRule` bawaan (`03` Bagian 5.8), dan `User` `OWNER` (hash `bcryptjs`, email huruf kecil). Email duplikat → "Email sudah terdaftar."
- [ ] `updateTenant` (nama bisnis), `setTenantStatus`, `resetOwnerPassword`, `deleteEmptyTenant` sesuai `02` Bagian 13.2.
- [ ] Semua aksi memanggil `requireRole(["SUPER_ADMIN"])` lebih dahulu.

### 2.2 Antarmuka
- [ ] `/super-admin`: tabel bisnis (nama, status dengan badge, nama & email Owner, tanggal dibuat) + tombol "Tambah Bisnis" + tombol "Tangguhkan"/"Aktifkan" dengan `AlertDialog`.
- [ ] `/super-admin/bisnis/baru`: form tambah tenant + Owner pertama.
- [ ] `/super-admin/bisnis/[id]`: ubah nama bisnis, reset password Owner, hapus tenant kosong (dinonaktifkan bila tenant sudah memiliki cabang/karyawan).
- [ ] Keadaan kosong, memuat, dan toast hasil aksi (`02` Bagian 14).
- [ ] Layout Super Admin dengan navigasi minimal ("Bisnis", "Keluar").

### Kriteria Selesai Fase 2 (Verifikasi)
- [ ] Definisi Selesai (0.1) terpenuhi.
- [ ] Super Admin membuat kafe baru; akun Owner-nya **langsung dapat login** dan masuk ke `/dashboard`.
- [ ] Baris `PayrollRule` otomatis ada untuk tenant baru dengan nilai bawaan (`lateGraceMinutes 0`, `FLAT_PER_EVENT`, `0`, `0`, `overtimeMinMinutes 30`).
- [ ] Membuat tenant dengan email yang sudah terdaftar ditolak dengan pesan yang benar, dan **tidak ada** `Company` yatim tersisa (transaksi dibatalkan).
- [ ] Menekan "Tangguhkan" → Owner (dan Karyawan, bila sudah ada data uji) tidak dapat mengakses aplikasi pada permintaan berikutnya dan melihat halaman penangguhan; "Aktifkan" memulihkan akses.
- [ ] Reset password Owner: password lama tidak berlaku, password baru berlaku.
- [ ] Hapus tenant kosong berhasil; hapus tenant yang memiliki cabang/karyawan ditolak.
- [ ] Akun Owner yang memanggil Server Action Super Admin secara langsung ditolak.
- [ ] `passwordHash` tidak muncul pada respons/halaman mana pun.

---

## Fase 3 — Dashboard Owner: Data Master — F-02, F-04

**Tujuan:** Owner dapat menyiapkan cabang, karyawan, shift, dan roster mingguan.

### 3.1 Kerangka Dashboard
- [ ] Layout `/dashboard`: sidebar (desktop) + `Sheet` (mobile) dengan menu: Beranda, Cabang, Karyawan, Shift, Jadwal, Absensi, Izin, Lembur, Payroll.
- [ ] Beranda `/dashboard` berisi kartu pintasan ke menu (jumlah persetujuan tertunda ditambahkan pada Fase 5).
- [ ] `/dashboard/profil`: ubah nama bisnis (`updateCompanyProfile`).

### 3.2 Cabang (`/dashboard/cabang`)
- [ ] Skema `zod`: nama, alamat, latitude, longitude, `radiusMeters` (bawaan 50; 10–1000).
- [ ] `createBranch`, `updateBranch`, `deleteBranch` (hapus ditolak bila dipakai karyawan/jadwal/absensi).
- [ ] Tabel + dialog/form; teks bantuan koordinat: "Salin koordinat dari aplikasi peta, format desimal (contoh: -6.7063, 108.5570)."
- [ ] Bisnis dapat memiliki 1 atau banyak cabang.

### 3.3 Karyawan (`/dashboard/karyawan`)
- [ ] Skema `zod`: nama, email, password (wajib saat buat; opsional saat ubah), nomor WA (dinormalisasi `628...`, wajib), cabang utama (wajib, milik tenant), `salaryType`, `baseSalary`, `dailyAllowance`.
- [ ] `createEmployee` (role selalu `EMPLOYEE`, `companyId` dari sesi), `updateEmployee` (reset password opsional), `setEmployeeActive`, `deleteEmployee` (hanya bila belum ada riwayat).
- [ ] Tabel: nama, email, cabang, tipe gaji, gaji pokok, tunjangan, status; filter cabang dan pencarian nama.
- [ ] Label dinamis: pada `MONTHLY` label "Gaji Pokok per Periode"; pada `DAILY` label "Upah per Hari Hadir".

### 3.4 Master Shift (`/dashboard/shift`)
- [ ] Skema `zod` dengan aturan konsistensi `isOvernight` (`03` Bagian 5.4).
- [ ] `createShift`, `updateShift`, `deleteShift` (ditolak bila dipakai jadwal).
- [ ] Tabel + form; tampilkan badge "Lintas Hari" pada shift overnight.

### 3.5 Roster Dinamis (`/dashboard/jadwal`)
- [ ] Tampilan mingguan Senin–Minggu dengan navigasi minggu sebelumnya/berikutnya (parameter `?minggu=YYYY-MM-DD` berisi tanggal Senin).
- [ ] Baris = karyawan aktif tenant; kolom = 7 hari; sel = pilihan shift (atau kosong).
- [ ] `assignShift` (upsert berdasarkan `userId` + `workDate`; cabang bawaan = cabang utama karyawan, dapat diubah pada sel) dan `clearShift`.
- [ ] Validasi kepemilikan `userId`, `shiftId`, `branchId` pada `companyId` sesi; tolak perubahan bila sudah ada `Attendance` yang mengacu pada jadwal.
- [ ] Menampilkan nama shift beserta jamnya pada sel.

### Kriteria Selesai Fase 3 (Verifikasi)
- [ ] Definisi Selesai (0.1) terpenuhi.
- [ ] Owner membuat **1** cabang, lalu menambah **cabang kedua**; keduanya tampil.
- [ ] Owner menambah karyawan bergaji Bulanan **dan** karyawan bergaji Harian lengkap dengan tunjangan dan nomor WA; nomor `0812-3456-7890` tersimpan sebagai `6281234567890`.
- [ ] Karyawan baru dapat login memakai email & password yang dibuat Owner dan masuk ke `/karyawan`.
- [ ] Master shift "Pagi 08:00–16:00" (tidak lintas hari) dan "Malam 22:00–06:00" (lintas hari) berhasil dibuat; kombinasi tidak konsisten (contoh: lintas hari dengan `endTime > startTime`, atau `endTime = startTime`) ditolak dengan pesan Bahasa Indonesia.
- [ ] Owner menyusun jadwal satu minggu penuh untuk minimal 2 karyawan; menetapkan shift kedua pada hari yang sama **menggantikan** shift sebelumnya (tidak menghasilkan dua baris).
- [ ] Cabang, shift, atau karyawan yang sudah dipakai tidak dapat dihapus dan menampilkan pesan yang jelas; karyawan dapat dinonaktifkan dan setelah itu tidak dapat login.
- [ ] **Uji isolasi:** dengan dua tenant, Owner tenant A yang mengirim ID cabang/shift/karyawan milik tenant B (mengubah nilai form) mendapat "Data tidak ditemukan." dan tidak ada data tenant B yang berubah.
- [ ] Hasil query daftar pada setiap halaman hanya memuat data tenant sendiri.

---

## Fase 4 — Antarmuka Karyawan & Cloudinary — F-03, F-05

**Tujuan:** karyawan dapat absen (kamera live + GPS ketat), melihat jadwal, mengajukan izin/sakit; Owner dapat memantau absensi dan memproses izin/sakit.

### 4.1 Fungsi murni & pengujian
- [ ] `src/lib/haversine.ts` (`distanceMeters`) sesuai `04` Bagian 2.1.
- [ ] Fungsi `calculateAttendanceLate` dan `calculateAttendanceOvertime` pada `src/lib/payroll-calculator.ts` sesuai `04` Bagian 4.1 dan 5.1.
- [ ] Pengujian Vitest memakai **seluruh** vektor `04` Bagian 11.1, 11.2, dan 11.3.

### 4.2 Cloudinary & upload
- [ ] `src/lib/cloudinary.ts`: konfigurasi SDK dari env, fungsi unggah stream, `buildOptimizedUrl` (`f_auto,q_auto,w_800,c_limit`).
- [ ] `POST /api/upload` sesuai `02` Bagian 10.3 (peran `EMPLOYEE`, batas tipe & ukuran, folder per tenant).
- [ ] Helper validasi `photoUrl`/`attachmentUrl` (`02` Bagian 10.4) dipakai oleh skema `zod`.

### 4.3 Antarmuka Karyawan (`/karyawan`)
- [ ] Layout mobile-first dengan navigasi bawah (Beranda, Jadwal, Izin, Riwayat).
- [ ] Beranda: jadwal hari ini (shift, jam, cabang), status absen hari ini, tombol "Absen Masuk"/"Absen Pulang" sesuai kondisi.
- [ ] `/karyawan/absen`: komponen `AttendanceCamera` (Client Component): `getUserMedia`, ambil foto → canvas → JPEG ≤ 800 px, pratinjau & "Ulangi", geolocation presisi tinggi, tombol "Kirim Absen" nonaktif sampai foto dan lokasi tersedia, penanganan penolakan izin (`02` Bagian 10.5 dan 11.3). **Tanpa** `<input type="file">`.
- [ ] `clockIn` dan `clockOut` sesuai `02` Bagian 11 dan `04` Bagian 3 (urutan langkah, pesan galat `04` Bagian 3.7).
- [ ] Layar hasil: absen berhasil (jam, menit telat bila ada, status lembur "Menunggu persetujuan Owner" bila ada) atau pesan penolakan radius.
- [ ] `/karyawan/jadwal`: roster minggu berjalan dengan navigasi minggu.
- [ ] `/karyawan/riwayat`: daftar absensi pribadi (filter bulan).
- [ ] `/karyawan/izin`: form pengajuan (jenis, tanggal, alasan, foto bukti → `/api/upload` dengan `LEAVE_PROOF`) dan daftar pengajuan beserta status; aksi `submitLeave` (`04` Bagian 6.1).

### 4.4 Sisi Owner
- [ ] `/dashboard/absensi`: tabel absensi (filter rentang tanggal, cabang, karyawan) dengan kolom karyawan, cabang, tanggal, jam masuk/pulang, menit telat, menit lembur, status lembur, dan miniatur foto masuk/pulang yang dapat diperbesar (dialog) untuk audit.
- [ ] `/dashboard/izin`: daftar pengajuan (filter status; bawaan `PENDING`), pratinjau foto bukti, tombol Setujui/Tolak, aksi `reviewLeave` (`reviewedBy` dari sesi).

### Kriteria Selesai Fase 4 (Verifikasi)
- [ ] Definisi Selesai (0.1) terpenuhi; seluruh vektor uji Haversine/telat/lembur lulus.
- [ ] Karyawan berada **di dalam radius** → absen masuk tersimpan; baris `Attendance` memuat `clockInPhotoUrl` berupa URL Cloudinary berformat `.../upload/f_auto,q_auto,w_800,c_limit/...` dan koordinat tersimpan.
- [ ] Karyawan berada **di luar radius** (uji dengan mengubah koordinat cabang atau menggeser posisi emulasi di browser) → absen **ditolak** dengan pesan "Absen ditolak. Posisi Anda berada {n} meter di luar radius cabang." dan **tidak ada** baris `Attendance` baru.
- [ ] Absen pulang di luar radius ditolak dan record absen masuk tidak berubah.
- [ ] Tidak ada elemen unggah berkas pada halaman `/karyawan/absen`; izin kamera ditolak → tombol kirim tetap nonaktif dengan pesan petunjuk.
- [ ] Skenario **lintas hari** (uji end-to-end): roster shift Malam 22:00–06:00 → absen masuk → ubah `clockInAt` record pada Prisma Studio ke waktu uji (contoh 8 jam lalu) → absen pulang. Hasil: **record yang sama** terisi `clockOutAt`; tidak ada baris baru; `workDate` tidak berubah.
- [ ] Absen masuk kedua pada hari yang sama atau saat absen terbuka masih ada ditolak dengan pesan benar; dua permintaan masuk bersamaan menghasilkan tepat satu record.
- [ ] Absen tanpa jadwal diterima dengan `lateMinutes = 0`; karyawan tanpa jadwal dan tanpa cabang utama ditolak.
- [ ] Absen pulang yang melewati jam selesai shift sebesar ≥ `overtimeMinMinutes` menghasilkan `overtimeMinutes` benar dan `overtimeStatus = "PENDING"`; yang kurang dari minimal menghasilkan `NONE`.
- [ ] Karyawan mengajukan izin/sakit dengan foto bukti → muncul di `/dashboard/izin` berstatus Menunggu; Owner menyetujui → karyawan melihat status "Disetujui"; `reviewedBy` terisi ID Owner.
- [ ] Karyawan hanya melihat data miliknya sendiri (jadwal, riwayat, izin); karyawan tenant lain tidak terlihat.
- [ ] Upload dengan tipe selain gambar ditolak (`415`); upload tanpa sesi ditolak (`401`); `photoUrl` palsu (bukan folder tenant) ditolak.
- [ ] Owner dapat melihat foto absensi pada `/dashboard/absensi`.
- [ ] Halaman `/karyawan/*` dapat dipakai dengan nyaman pada lebar layar 360 px.

---

## Fase 5 — Engine Payroll — F-06

**Tujuan:** perhitungan gaji akurat berdasarkan aturan dinamis dan lembur yang disetujui.

### 5.1 Fungsi murni & pengujian
- [ ] Lengkapi `src/lib/payroll-calculator.ts` dengan `calculatePayslip` sesuai `04` Bagian 7.7.
- [ ] Pengujian Vitest memakai **seluruh** vektor `04` Bagian 11.4, 11.5, 11.6, dan 11.7.

### 5.2 Aturan Telat & Lembur (`/dashboard/payroll/aturan`)
- [ ] Form: toleransi telat (menit), tipe potongan (`FLAT_PER_EVENT`/`PER_MINUTE`), nominal potongan, tarif lembur per jam, minimal menit lembur.
- [ ] `savePayrollRule` (update baris tenant; validasi bilangan bulat ≥ 0).
- [ ] Teks bantuan menjelaskan arti tiap tipe potongan dengan contoh.

### 5.3 Approval Lembur (`/dashboard/lembur`)
- [ ] Daftar absensi `overtimeStatus = PENDING` (karyawan, tanggal, jam selesai shift, jam pulang, menit lembur) dengan tombol Setujui/Tolak; riwayat keputusan dapat difilter.
- [ ] `reviewOvertime` sesuai `04` Bagian 5.2 (termasuk penolakan pada periode `FINALIZED`).

### 5.4 Periode & Kalkulasi (`/dashboard/payroll`, `/dashboard/payroll/[periodId]`)
- [ ] `createPeriod`, `updatePeriod` (hanya `DRAFT`): nama, tanggal mulai, tanggal selesai.
- [ ] Daftar periode dengan badge status.
- [ ] `calculatePayroll` sesuai `04` Bagian 7.8 (transaksi, upsert, token dan komponen manual dipertahankan).
- [ ] Halaman detail periode: tabel per karyawan (hari hadir, gaji pokok, tunjangan, lembur, potongan telat, penyesuaian manual, gaji bersih), tombol "Hitung Payroll"/"Hitung Ulang".
- [ ] Panel komponen manual per karyawan: `addPayslipItem`, `updatePayslipItem`, `deletePayslipItem` (label, jenis Pendapatan/Potongan, nominal positif); `manualAdjustment` dan `netPay` terhitung ulang dalam transaksi yang sama.
- [ ] Peringatan visual untuk `netPay` negatif (`04` Bagian 7.6).
- [ ] Lengkapi beranda `/dashboard` dengan jumlah izin `PENDING` dan lembur `PENDING` (tautan ke halaman terkait).

### Kriteria Selesai Fase 5 (Verifikasi)
- [ ] Definisi Selesai (0.1) terpenuhi; seluruh vektor uji payroll lulus.
- [ ] Data uji lapangan: satu karyawan Bulanan dan satu Harian dengan absensi, telat, dan lembur yang bervariasi; hasil `calculatePayroll` sama dengan perhitungan manual berdasarkan rumus `04`.
- [ ] Gaji **Bulanan**: `basePay = baseSalary` terlepas dari jumlah hari hadir; **Harian**: `basePay = hari hadir × upah harian`.
- [ ] Potongan telat benar untuk kedua tipe (`FLAT_PER_EVENT` dan `PER_MINUTE`) setelah aturan diubah dan payroll dihitung ulang.
- [ ] Lembur `PENDING` dan `REJECTED` **tidak** masuk gaji; setelah Owner menyetujui lalu "Hitung Ulang", uang lembur masuk dengan pembulatan `Math.floor` per absensi (uji kasus 69 menit × 12.000 = 13.800).
- [ ] Menambah komponen manual (kasbon/bonus) mengubah `manualAdjustment` dan `netPay` sesuai rumus; "Hitung Ulang" tidak menghapus komponen manual dan tidak mengubah `publicToken`.
- [ ] Perubahan aturan payroll tidak mengubah `lateMinutes`/`overtimeMinutes` yang sudah tersimpan pada absensi lama.
- [ ] Karyawan nonaktif yang memiliki absensi pada periode tetap muncul pada payroll periode tersebut.
- [ ] Semua aksi payroll menolak data tenant lain (uji isolasi) dan menolak peran selain Owner.
- [ ] Tidak ada galat saat menghitung periode tanpa absensi sama sekali (hasil: hari hadir 0).

---

## Fase 6 — Slip Gaji PDF & `wa.me` — F-07

**Tujuan:** Owner memfinalisasi payroll dan membagikan slip gaji ke karyawan lewat tautan `wa.me`.

### 6.1 Finalisasi
- [ ] `finalizePeriod` sesuai `04` Bagian 8.1 (hitung ulang + set `FINALIZED` dalam satu transaksi; prasyarat; peringatan lembur tertunda pada dialog).
- [ ] Setelah final: seluruh kontrol edit pada periode (hitung ulang, komponen manual, ubah periode) disembunyikan dan ditolak di server.

### 6.2 Halaman Slip Publik (`/slip/[token]`)
- [ ] Server Component sesuai `02` Bagian 12.2: hanya periode `FINALIZED`; tanpa login; tanpa data sensitif; `noindex`.
- [ ] Tampilan slip berbahasa Indonesia sesuai tabel isi slip `02` Bagian 12.4 (responsif, nyaman di HP) + tombol "Unduh PDF".
- [ ] `not-found.tsx`: "Slip gaji tidak ditemukan."

### 6.3 PDF (`GET /api/slip/[token]/pdf`)
- [ ] Template `@react-pdf/renderer` (A4, Bahasa Indonesia, format `Rp 1.234.567`) dengan isi identik halaman slip.
- [ ] Header `Content-Type`, `Content-Disposition` (nama berkas `slip-gaji-{nama}-{periode}.pdf`), `Cache-Control: no-store`; token tidak valid / periode belum final → `404`.

### 6.4 Tombol "Kirim ke WA"
- [ ] Kolom aksi pada `/dashboard/payroll/[periodId]` periode `FINALIZED`: tombol "Kirim ke WA" per karyawan.
- [ ] URL `wa.me` dan teks pesan sesuai `04` Bagian 8.3 (`encodeURIComponent`, `target="_blank"`, `rel="noopener noreferrer"`).
- [ ] Nonaktif bila `phone` kosong dengan keterangan "Nomor WA karyawan belum diisi."
- [ ] Tombol "Salin Tautan Slip" **tidak** dibuat (di luar cakupan).

### Kriteria Selesai Fase 6 (Verifikasi)
- [ ] Definisi Selesai (0.1) terpenuhi.
- [ ] Finalisasi mengubah status menjadi `FINALIZED`; hitung ulang, ubah periode, dan perubahan komponen manual ditolak setelahnya (UI dan server).
- [ ] Menekan "Kirim ke WA" membuka `https://wa.me/628...?text=...` dengan teks yang **sama persis** dengan format `04` Bagian 8.3 (nama, periode, dan tautan slip terisi benar; karakter dienkode).
- [ ] Membuka tautan slip pada jendela privat (tanpa login) langsung menampilkan slip yang benar; angka sama dengan dashboard Owner.
- [ ] Tombol "Unduh PDF" mengunduh berkas PDF yang dapat dibuka, berbahasa Indonesia, memuat nama bisnis, periode, nama karyawan, rincian pendapatan & potongan (termasuk komponen manual), dan gaji bersih yang sama dengan halaman.
- [ ] Token acak (UUID) berbeda untuk setiap karyawan; token yang diubah satu karakter menampilkan "Slip gaji tidak ditemukan."
- [ ] Token slip pada periode yang masih `DRAFT` menampilkan "Slip gaji tidak ditemukan." (`404`).
- [ ] Karyawan tanpa nomor WA tidak dapat dikirimi (tombol nonaktif).
- [ ] Menangguhkan tenant tidak membuat slip periode final yang sudah dibagikan menjadi tidak dapat dibuka (K-09).
- [ ] Respons halaman slip tidak memuat `companyId`, `userId`, email, atau nomor telepon.

---

## 7. Pengujian Penerimaan Akhir (UAT End-to-End)

Jalankan setelah Fase 6 selesai, memakai data baru dan dua tenant. Seluruh langkah harus berhasil tanpa galat.

1. **Super Admin:** buat tenant "Kafe Senja" + Owner; buat tenant kedua "Toko Maju" + Owner.
2. **Owner Kafe Senja:** buat 2 cabang (radius 50 m); 3 karyawan (2 Bulanan, 1 Harian, lengkap dengan tunjangan & nomor WA); shift Pagi, Siang, Malam (lintas hari); roster 1 minggu; atur aturan payroll (toleransi 5 menit, `PER_MINUTE` 1.000, lembur 15.000/jam, minimal 30 menit).
3. **Karyawan:** absen masuk di dalam radius (diterima), di luar radius (ditolak), absen pulang; satu karyawan shift Malam absen masuk dan pulang melewati tengah malam (record tunggal); satu karyawan mengajukan sakit dengan foto bukti.
4. **Owner:** setujui izin; periksa foto absensi; setujui satu lembur dan tolak satu lembur.
5. **Payroll:** buat periode → hitung → periksa angka terhadap perhitungan manual → tambah kasbon & bonus → hitung ulang → finalisasi.
6. **Slip:** tekan "Kirim ke WA" untuk setiap karyawan; buka tautan di jendela privat; unduh PDF; bandingkan angka.
7. **Isolasi:** login sebagai Owner "Toko Maju" dan pastikan tidak ada data Kafe Senja yang terlihat/terjangkau (termasuk via manipulasi ID form).
8. **Penangguhan:** Super Admin menangguhkan "Kafe Senja" → Owner dan Karyawannya terblokir; tautan slip yang sudah dibagikan tetap terbuka; aktifkan kembali → akses pulih.

---

## 8. Peta Penelusuran Fitur ke Fase

| Fitur PRD | Dikerjakan pada | Diverifikasi pada |
|---|---|---|
| F-01 Manajemen Tenant | Fase 2 (fondasi proteksi: Fase 1) | Fase 2, UAT langkah 1 & 8 |
| F-02 Multi-Cabang | Fase 3 | Fase 3 |
| F-03 Absensi Kamera + GPS | Fase 4 | Fase 4, UAT langkah 3 |
| F-04 Shift Dinamis & Lintas Hari | Fase 3 (master & roster), Fase 4 (penanganan absen) | Fase 3, Fase 4 |
| F-05 Izin & Sakit | Fase 4 | Fase 4, UAT langkah 3–4 |
| F-06 Payroll & Approval Lembur | Fase 5 | Fase 5, UAT langkah 4–5 |
| F-07 Slip PDF & `wa.me` | Fase 6 | Fase 6, UAT langkah 6 |

---

## 9. Daftar Periksa Rilis MVP

- [ ] Seluruh Kriteria Selesai Fase 1–6 tercentang.
- [ ] UAT (Bagian 7) lulus.
- [ ] `npm run lint`, `typecheck`, `test`, `build` lulus pada cabang rilis.
- [ ] Variabel lingkungan produksi terisi (`02` Bagian 4); `AUTH_SECRET` baru dan kuat; `NEXT_PUBLIC_APP_URL` memakai HTTPS.
- [ ] Migrasi diterapkan ke database Turso produksi dan seed Super Admin dijalankan.
- [ ] Kredensial Super Admin awal diganti/diamankan.
- [ ] Checklist Keamanan `02` Bagian 15 seluruhnya tercentang.
- [ ] Tidak ada fitur di luar `01_PRD.md` yang ikut terbawa.
