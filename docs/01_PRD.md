# 01 — Product Requirements Document (PRD) AbsenKafe

> **Status dokumen:** Acuan tunggal (single source of truth) untuk AI coding agent.
> **Sumber:** `Blueprint_Dokumentasi_MVP_AbsenKafe.pdf`.
> **Dokumen terkait:** `02_ARCHITECTURE.md`, `03_DATABASE_SCHEMA.md`, `04_BUSINESS_LOGIC.md`, `05_TASKS.md`.
> **Aturan baca:** Jika ada konflik antar dokumen, urutan prioritas adalah `04_BUSINESS_LOGIC.md` (rumus & aturan) → `03_DATABASE_SCHEMA.md` (struktur data) → `02_ARCHITECTURE.md` (teknis) → `01_PRD.md` (produk).

---

## 1. Ringkasan Produk

| Aspek | Spesifikasi Terkunci |
|---|---|
| Nama aplikasi | **AbsenKafe** |
| Jenis produk | SaaS multi-tenant: Absensi Karyawan & Payroll Sederhana |
| Target pengguna | Kafe, toko ritel, dan distributor dengan 10–100 karyawan. Mendukung 1 cabang maupun banyak cabang (multi-outlet). |
| Bahasa antarmuka | **Full Bahasa Indonesia** pada Dashboard Super Admin, Dashboard Owner, halaman Karyawan, pesan error/validasi, dan Slip Gaji PDF. |
| Tech stack utama | Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Turso (libSQL), Prisma ORM, Auth.js (NextAuth v5, Email & Password), Cloudinary (penyimpanan foto). |
| Distribusi slip gaji | PDF slip gaji + tautan unik bertoken acak yang langsung terbuka tanpa login, dibagikan melalui tombol `wa.me`. |
| Platform karyawan | Web responsif mobile-first (bukan aplikasi native). |

### 1.1 Masalah yang Diselesaikan

1. Pemilik usaha kesulitan memastikan karyawan benar-benar hadir di lokasi cabang pada jam kerja.
2. Pembagian shift (termasuk shift malam lintas hari) dan perhitungan telat/lembur dilakukan manual sehingga rawan selisih.
3. Penyusunan dan pengiriman slip gaji memakan waktu.

### 1.2 Tujuan MVP

- Karyawan dapat absen masuk/pulang dari HP dengan **foto kamera langsung + validasi GPS ketat**.
- Owner dapat menyusun jadwal shift dinamis (termasuk lintas hari) dan memantau absensi.
- Sistem menghitung telat, lembur (dengan persetujuan Owner), dan gaji secara **deterministik** sesuai `04_BUSINESS_LOGIC.md`.
- Owner dapat membagikan slip gaji PDF ke karyawan lewat tautan `wa.me`.
- Super Admin mengendalikan seluruh pendaftaran bisnis (tenant) dan status langganan (aktif/ditangguhkan).

### 1.3 Prinsip Pengembangan

- **Fokus MVP:** hanya fitur pada dokumen ini. Dilarang menambah fitur di luar cakupan (lihat Bagian 8).
- **Deterministik:** seluruh perhitungan uang menggunakan bilangan bulat Rupiah (`Int`) dan rumus pada `04_BUSINESS_LOGIC.md`.
- **Aman secara default:** isolasi data per tenant, validasi `zod` di setiap input, dan pengecekan status tenant di setiap permintaan terautentikasi.

---

## 2. Peran Pengguna & Hak Akses

### 2.1 Definisi Peran

| Peran (`role`) | Deskripsi | Cara mendapatkan akun |
|---|---|---|
| `SUPER_ADMIN` | Pemilik platform AbsenKafe. Satu-satunya pihak yang dapat mendaftarkan bisnis/tenant baru, membuat akun Owner pertama, serta mengaktifkan/menangguhkan tenant. | Dibuat melalui **seed** database (bukan lewat UI). |
| `OWNER` | Pemilik/manajer kafe atau toko (Owner / Admin Bisnis). Mengelola seluruh data operasional bisnisnya sendiri. | Dibuat oleh Super Admin saat mendaftarkan tenant. |
| `EMPLOYEE` | Staf operasional (barista, kasir, kurir, dan peran lain). Login dari HP. | Dibuat oleh Owner pada menu Karyawan. |

**Tidak ada halaman registrasi (Register) publik.** Semua akun dibuat oleh pihak di atasnya.

### 2.2 Matriks Hak Akses

Keterangan: ✅ boleh · ❌ tidak boleh · 👁 hanya data milik sendiri.

| Kemampuan | SUPER_ADMIN | OWNER | EMPLOYEE |
|---|:-:|:-:|:-:|
| Mendaftarkan tenant baru + akun Owner pertama | ✅ | ❌ | ❌ |
| Mengaktifkan / menangguhkan tenant | ✅ | ❌ | ❌ |
| Mereset password Owner | ✅ | ❌ | ❌ |
| Mengelola profil bisnis (nama bisnis) | ❌ | ✅ | ❌ |
| CRUD cabang (koordinat GPS & radius) | ❌ | ✅ | ❌ |
| CRUD karyawan (gaji, tunjangan, nomor WA) & reset password karyawan | ❌ | ✅ | ❌ |
| CRUD master shift | ❌ | ✅ | ❌ |
| Menyusun roster (jadwal shift per karyawan per hari) | ❌ | ✅ | ❌ |
| Melihat jadwal shift | ❌ | ✅ (semua) | 👁 |
| Absen masuk/pulang (kamera + GPS) | ❌ | ❌ | ✅ |
| Melihat riwayat absensi | ❌ | ✅ (semua) | 👁 |
| Mengajukan izin/sakit + foto bukti | ❌ | ❌ | ✅ |
| Menyetujui/menolak izin/sakit | ❌ | ✅ | ❌ |
| Mengatur aturan telat & lembur | ❌ | ✅ | ❌ |
| Menyetujui/menolak lembur | ❌ | ✅ | ❌ |
| Membuat periode payroll, menghitung, input komponen manual, finalisasi | ❌ | ✅ | ❌ |
| Membagikan slip gaji via `wa.me` | ❌ | ✅ | ❌ |
| Membuka slip gaji lewat tautan token (tanpa login) | siapa pun yang memiliki tautan | | |

---

## 3. Fitur Wajib MVP

Setiap fitur memiliki ID untuk dirujuk pada `05_TASKS.md`.

### F-01 — Manajemen Tenant oleh Super Admin
- Super Admin melakukan **tambah, lihat, ubah, dan hapus** bisnis/kafe. Hapus hanya diizinkan untuk tenant yang masih kosong (belum memiliki cabang maupun karyawan); tenant yang sudah berjalan cukup ditangguhkan.
- Saat menambah tenant, Super Admin mengisi data bisnis **dan** kredensial Owner pertama (nama, email, password, nomor WA opsional) dalam satu form.
- Tombol toggle status `ACTIVE` ⇄ `SUSPENDED`.
- Jika tenant `SUSPENDED`, **seluruh Owner dan Karyawan** tenant tersebut tidak dapat mengakses aplikasi dan diarahkan ke halaman pemberitahuan penangguhan.

### F-02 — Manajemen Multi-Cabang (Outlet)
- Satu bisnis memiliki 1 atau banyak cabang.
- Data cabang: nama lokasi, alamat, `latitude`, `longitude`, dan `radiusMeters` (bawaan 50 meter).

### F-03 — Absensi Mobile (Kamera Live + GPS Ketat)
- Foto **wajib** diambil langsung dari kamera (tidak ada opsi unggah dari galeri).
- Server memvalidasi jarak GPS ke cabang dengan rumus Haversine. Jika jarak > `radiusMeters`, absen **langsung ditolak** dengan pesan Bahasa Indonesia yang jelas dan **tidak ada data yang disimpan**.
- Berlaku untuk absen masuk maupun absen pulang, termasuk shift lintas hari.

### F-04 — Sistem Shift Dinamis & Lintas Hari
- Owner membuat master shift (contoh: Pagi, Siang, Malam/Lintas Hari 22.00–06.00).
- Owner menyusun roster berbeda per karyawan per hari/minggu.

### F-05 — Pengajuan Izin & Sakit
- Karyawan mengajukan izin/sakit dari HP beserta unggahan foto bukti (contoh: surat dokter).
- Owner meninjau dan menetapkan status `APPROVED` atau `REJECTED`.

### F-06 — Payroll Fleksibel & Approval Lembur
- Skema gaji **Bulanan** dan **Harian**.
- Tunjangan harian (uang makan/transport) dan potongan/tambahan manual (kasbon, denda, bonus).
- Aturan potongan telat dan tarif lembur diatur dinamis oleh Owner.
- Lembur **wajib disetujui Owner** sebelum masuk hitungan gaji.

### F-07 — Slip Gaji PDF & Berbagi via `wa.me`
- Setelah payroll difinalisasi, setiap karyawan memiliki tautan slip bertoken acak `/slip/[token]` yang langsung terbuka tanpa login dan dapat diunduh sebagai PDF.
- Dashboard Owner menyediakan tombol **"Kirim ke WA"** per karyawan yang membuka `https://wa.me/628...` dengan teks pesan siap kirim berisi tautan slip.

---

## 4. Alur Pengguna (User Flow)

### 4.1 Alur Super Admin

1. **Login** di `/login` dengan email & password → diarahkan ke `/super-admin`.
2. **Melihat daftar bisnis** (nama bisnis, status, nama & email Owner, tanggal dibuat).
3. **Menambah tenant baru:**
   1. Klik "Tambah Bisnis".
   2. Isi nama bisnis, nama Owner, email Owner, password Owner (minimal 8 karakter), nomor WA Owner (opsional).
   3. Simpan → sistem membuat `Company` (status `ACTIVE`), `PayrollRule` bawaan, dan `User` berperan `OWNER` dalam satu transaksi.
   4. Super Admin menyampaikan kredensial kepada Owner di luar aplikasi.
4. **Menangguhkan / mengaktifkan tenant:** tekan tombol "Tangguhkan" atau "Aktifkan" pada baris bisnis (dengan dialog konfirmasi). Efek berlaku pada permintaan berikutnya dari Owner/Karyawan tenant tersebut.
5. **Mengubah data bisnis / mereset password Owner:** dari halaman detail bisnis.
6. **Menghapus tenant kosong:** hanya jika belum memiliki cabang maupun karyawan; selain itu tombol hapus dinonaktifkan dan Super Admin diarahkan memakai "Tangguhkan".

### 4.2 Alur Owner

1. **Login** → `/dashboard` (beranda: pintasan menu dan jumlah persetujuan tertunda untuk izin & lembur).
2. **Persiapan data master (urutan disarankan):**
   1. `Profil Bisnis`: ubah nama bisnis.
   2. `Cabang`: tambah cabang dengan nama, alamat, latitude, longitude, radius (meter).
   3. `Shift`: buat master shift (nama, jam mulai, jam selesai, tandai lintas hari bila perlu).
   4. `Karyawan`: tambah karyawan (nama, email, password awal, nomor WA format `628...`, cabang utama, tipe gaji Bulanan/Harian, gaji pokok, tunjangan harian).
   5. `Aturan Payroll`: atur toleransi telat, tipe & nominal potongan telat, tarif lembur per jam, minimal menit lembur.
3. **Menyusun roster** di `Jadwal`: pilih minggu → pilih shift untuk setiap karyawan per hari → simpan. Satu karyawan maksimal satu shift per hari.
4. **Memantau absensi** di `Absensi`: lihat daftar absensi (filter tanggal, cabang, karyawan) beserta foto masuk/pulang, menit telat, dan menit lembur.
5. **Memproses izin/sakit** di `Izin`: buka pengajuan berstatus `PENDING`, lihat foto bukti, pilih **Setujui** atau **Tolak**.
6. **Memproses lembur** di `Lembur`: daftar absensi dengan `overtimeStatus = PENDING`, pilih **Setujui** atau **Tolak**.
7. **Menjalankan payroll** di `Payroll`:
   1. Buat periode (nama, tanggal mulai, tanggal selesai) → status `DRAFT`.
   2. Klik "Hitung Payroll" → sistem membuat/memperbarui slip seluruh karyawan.
   3. Tambah komponen manual per karyawan (bonus, uang transport tambahan, kasbon, denda).
   4. Tinjau hasil; bila ada perubahan data, klik "Hitung Ulang".
   5. Klik "Finalisasi" (dengan dialog konfirmasi) → status `FINALIZED`, data terkunci.
8. **Membagikan slip:** pada periode `FINALIZED`, tekan "Kirim ke WA" pada baris karyawan → membuka `wa.me` dengan pesan berisi tautan slip.

### 4.3 Alur Karyawan (HP, mobile-first)

1. **Login** → `/karyawan` (beranda: jadwal hari ini, status absen hari ini, tombol Absen Masuk / Absen Pulang).
2. **Absen Masuk:**
   1. Tekan "Absen Masuk" → halaman `/karyawan/absen`.
   2. Browser meminta izin kamera dan lokasi; keduanya wajib diizinkan.
   3. Kamera live tampil → karyawan menekan "Ambil Foto" → pratinjau foto (dapat "Ulangi").
   4. Tekan "Kirim Absen" → foto dikompresi dan diunggah, koordinat GPS dikirim.
   5. Server memvalidasi radius. **Di luar radius → ditolak** dengan pesan, tidak ada data tersimpan. **Di dalam radius → tersimpan** dan layar menampilkan konfirmasi (jam masuk, menit telat bila ada).
3. **Absen Pulang:** alur sama dengan absen masuk; sistem menempelkan absen pulang pada absen masuk yang masih terbuka (termasuk shift lintas hari). Bila ada lembur yang memenuhi syarat, ditampilkan "Lembur menunggu persetujuan Owner".
4. **Melihat jadwal** di `/karyawan/jadwal`: roster minggu berjalan dan minggu berikutnya (bisa berpindah minggu).
5. **Mengajukan izin/sakit** di `/karyawan/izin`: pilih jenis (Sakit/Izin/Cuti), tanggal mulai & selesai, alasan, foto bukti (kamera atau pilihan berkas gambar pada form ini), kirim. Daftar pengajuan menampilkan status `PENDING`/`APPROVED`/`REJECTED`.
6. **Melihat riwayat absensi** di `/karyawan/riwayat`: daftar absensi pribadi (tanggal, jam masuk, jam pulang, menit telat, menit lembur, status lembur).

> Catatan: larangan "unggah dari galeri" berlaku **khusus foto absensi** (F-03). Untuk foto bukti izin/sakit (F-05), karyawan boleh memilih berkas gambar atau mengambil foto, karena bukti seperti surat dokter lazim sudah berada di galeri.

### 4.4 Alur Publik — Slip Gaji

1. Penerima membuka `https://{domain}/slip/{token}` dari WhatsApp.
2. Halaman langsung menampilkan slip gaji (tanpa login) beserta tombol **"Unduh PDF"**.
3. Tombol mengunduh berkas dari `/api/slip/{token}/pdf`.
4. Token yang tidak valid, atau milik periode yang belum `FINALIZED`, menampilkan halaman "Slip gaji tidak ditemukan".

---

## 5. Peta Halaman (Route Map)

| Route | Akses | Keterangan |
|---|---|---|
| `/` | Publik | Mengarahkan ke `/login` (belum login) atau ke beranda sesuai peran (sudah login). |
| `/login` | Publik | Login Email & Password (satu halaman untuk semua peran). |
| `/suspended` | Login | Pemberitahuan akses dihentikan: tenant ditangguhkan (`?alasan=tenant`) atau akun dinonaktifkan (`?alasan=akun`), dengan tombol Keluar. |
| `/super-admin` | `SUPER_ADMIN` | Daftar bisnis + toggle status. |
| `/super-admin/bisnis/baru` | `SUPER_ADMIN` | Form tambah tenant + Owner pertama. |
| `/super-admin/bisnis/[id]` | `SUPER_ADMIN` | Detail, ubah nama bisnis, reset password Owner, hapus tenant kosong. |
| `/dashboard` | `OWNER` | Beranda Owner. |
| `/dashboard/profil` | `OWNER` | Ubah nama bisnis. |
| `/dashboard/cabang` | `OWNER` | CRUD cabang. |
| `/dashboard/karyawan` | `OWNER` | CRUD karyawan. |
| `/dashboard/shift` | `OWNER` | CRUD master shift. |
| `/dashboard/jadwal` | `OWNER` | Roster mingguan. |
| `/dashboard/absensi` | `OWNER` | Rekap absensi + foto audit. |
| `/dashboard/izin` | `OWNER` | Persetujuan izin/sakit. |
| `/dashboard/lembur` | `OWNER` | Persetujuan lembur. |
| `/dashboard/payroll` | `OWNER` | Daftar periode payroll + buat periode. |
| `/dashboard/payroll/aturan` | `OWNER` | Aturan telat & lembur. |
| `/dashboard/payroll/[periodId]` | `OWNER` | Detail periode: hitung, komponen manual, finalisasi, tombol "Kirim ke WA". |
| `/karyawan` | `EMPLOYEE` | Beranda karyawan. |
| `/karyawan/absen` | `EMPLOYEE` | Kamera live + GPS. |
| `/karyawan/jadwal` | `EMPLOYEE` | Jadwal pribadi. |
| `/karyawan/izin` | `EMPLOYEE` | Form & daftar izin/sakit. |
| `/karyawan/riwayat` | `EMPLOYEE` | Riwayat absensi pribadi. |
| `/slip/[token]` | Publik (token) | Halaman slip gaji. |
| `/api/auth/[...nextauth]` | Publik | Endpoint Auth.js. |
| `/api/upload` | `EMPLOYEE` | Unggah foto ke Cloudinary. |
| `/api/slip/[token]/pdf` | Publik (token) | Unduh PDF slip gaji. |

---

## 6. Kamus Istilah Antarmuka (Bahasa Indonesia)

Seluruh teks UI memakai istilah berikut secara konsisten. Nilai kode (enum string) **tetap bahasa Inggris** di database dan TypeScript; label di bawah hanya untuk tampilan.

| Nilai kode | Label tampilan |
|---|---|
| `ACTIVE` / `SUSPENDED` | Aktif / Ditangguhkan |
| `SUPER_ADMIN` / `OWNER` / `EMPLOYEE` | Super Admin / Owner / Karyawan |
| `MONTHLY` / `DAILY` | Bulanan / Harian |
| `SICK` / `PERMIT` / `LEAVE` | Sakit / Izin / Cuti |
| `PENDING` / `APPROVED` / `REJECTED` | Menunggu / Disetujui / Ditolak |
| `NONE` (status lembur) | Tidak Ada Lembur |
| `DRAFT` / `FINALIZED` | Draf / Final |
| `EARNING` / `DEDUCTION` | Pendapatan / Potongan |
| `FLAT_PER_EVENT` / `PER_MINUTE` | Tetap per Kejadian / Per Menit |

Format tampilan:
- Mata uang: `Rp 1.234.567` (pemisah ribuan titik, tanpa desimal).
- Tanggal: `10 Oktober 2026` (nama bulan Bahasa Indonesia); jam: `21:55` (24 jam).
- Zona waktu tampilan dan perhitungan: **WIB (UTC+07:00)**.

---

## 7. Persyaratan Non-Fungsional

1. **Mobile-first:** halaman `/karyawan/*` dirancang untuk layar HP (lebar 360 px ke atas); target sentuh tombol minimal 44 px.
2. **HTTPS wajib** di lingkungan produksi karena kamera (`getUserMedia`) dan geolocation hanya berfungsi pada konteks aman.
3. **Penghematan kuota:** foto dikompresi di klien (lebar maks 800 px) dan disajikan Cloudinary dengan `f_auto,q_auto`.
4. **Keamanan data:** isolasi tenant, validasi `zod`, password di-hash `bcryptjs`, token slip acak tidak dapat ditebak (lihat `02_ARCHITECTURE.md`).
5. **Konsistensi uang:** semua nilai uang bertipe bilangan bulat Rupiah; tidak ada pecahan.

---

## 8. Batasan Ruang Lingkup (Out of Scope MVP)

### 8.1 Dari blueprint (terkunci)

- Tidak ada halaman registrasi mandiri publik (100% pendaftaran melalui Super Admin).
- Tidak ada perhitungan pajak PPh 21, BPJS Kesehatan/Ketenagakerjaan, atau struktur tunjangan korporat kompleks.
- Tidak ada pengenalan wajah berbasis AI (face recognition); validasi cukup foto live capture yang tersimpan untuk audit Owner.
- Tidak ada integrasi WhatsApp Gateway otomatis/berbayar; cukup tautan `wa.me`.
- Tidak ada aplikasi mobile native (Android/iOS); antarmuka karyawan adalah web responsif mobile-first.

### 8.2 Penegasan tambahan (agar tidak terjadi over-engineering)

Fitur berikut **tidak dibangun** pada MVP karena tidak tercantum di blueprint:

- Fitur "Lupa Password" via email dan pengiriman email apa pun. Reset password dilakukan oleh atasan (Super Admin untuk Owner, Owner untuk Karyawan).
- Fitur karyawan mengganti password sendiri.
- Koreksi/edit manual data absensi oleh Owner, serta absen susulan.
- Pembatalan atau pengubahan pengajuan izin/sakit oleh karyawan setelah dikirim.
- Membuka kembali (un-finalize) periode payroll yang sudah `FINALIZED`.
- Notifikasi (push, email, SMS) dalam bentuk apa pun.
- Ekspor Excel/CSV, grafik/analitik lanjutan, dan laporan di luar slip gaji.
- Pengelolaan banyak zona waktu (MVP memakai WIB saja).
- Penghitungan otomatis potongan ketidakhadiran, prorata gaji bulanan, atau pengaruh izin/sakit terhadap gaji (lihat `04_BUSINESS_LOGIC.md` Bagian 9).
- Deteksi pemalsuan GPS (mock location) dan pembatasan laju login (rate limiting).
- Fitur "salin jadwal minggu lalu" atau pembuatan roster otomatis.

---

## 9. Keputusan Turunan yang Perlu Diketahui

Blueprint tidak mendefinisikan beberapa detail kecil yang diperlukan agar sistem dapat dibangun tanpa ambiguitas. Keputusan berikut diambil secara minimal dan didefinisikan lengkap pada dokumen terkait. Perubahan keputusan ini harus dilakukan dengan memperbarui dokumen, bukan dengan improvisasi di kode.

| No | Keputusan | Dokumen rujukan |
|---|---|---|
| K-01 | Seluruh waktu jadwal shift ditafsirkan dalam WIB (UTC+07:00). | `04` Bagian 1 |
| K-02 | Satu karyawan hanya memiliki satu record absensi per `workDate`. | `03` (`Attendance`), `04` Bagian 3 |
| K-03 | Absen tanpa jadwal roster diperbolehkan (telat = 0, lembur = 0) dan memakai cabang utama karyawan untuk validasi radius. | `04` Bagian 3 |
| K-04 | `lateMinutes` dan `overtimeMinutes` disimpan sebagai selisih penuh (toleransi/minimal hanya menentukan apakah dihitung). | `04` Bagian 4–5 |
| K-05 | Rumus lembur memakai bentuk bilangan bulat `Math.floor((menit × tarif) / 60)` yang ekuivalen secara matematis dengan rumus blueprint dan menghindari kesalahan floating point. | `04` Bagian 5 |
| K-06 | `totalPresentDays` = jumlah record absensi dengan `workDate` dalam periode. | `04` Bagian 7 |
| K-07 | Izin/sakit yang disetujui tidak mengubah hasil perhitungan payroll otomatis. | `04` Bagian 9 |
| K-08 | `manualAdjustment` = total komponen manual `EARNING` − total komponen manual `DEDUCTION`. | `04` Bagian 7 |
| K-09 | Halaman slip publik tidak diblokir oleh penangguhan tenant (halaman tidak terautentikasi), tetapi hanya menampilkan slip dari periode `FINALIZED`. | `02` Bagian 12 |
| K-10 | Password awal akun dibuat oleh atasan; tidak ada fitur lupa password. | `02` Bagian 6 |
