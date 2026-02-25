# Dokumentasi Implementasi Proyek

Dokumen ini merangkum implementasi aktual proyek akuntansi laundry pada direktori `app/` berdasarkan source code terbaru, bukan asumsi desain.

## 1. Tujuan & Ruang Lingkup

### Tujuan Proyek
Menyediakan aplikasi akuntansi multi-bisnis dan multi-cabang dengan alur dari pencatatan jurnal hingga laporan keuangan utama (Buku Besar, Neraca Saldo, Laba Rugi, dan Neraca), plus endpoint sinkronisasi untuk integrasi aplikasi eksternal.

### Ruang Lingkup Implementasi Saat Ini
- Otentikasi pengguna berbasis email/password.
- Manajemen entitas bisnis dan cabang milik user.
- Pencatatan dan pembacaan data akuntansi per cabang.
- Perhitungan laporan akuntansi di layer aplikasi.
- API internal (bisnis/cabang) dan API sinkronisasi eksternal berbasis API key.

### Di Luar Ruang Lingkup Saat Ini
- Migrasi penuh ke PostgreSQL/Supabase production.
- Row Level Security di database level.
- Stored procedure/view SQL untuk kalkulasi laporan.

## 2. Stack Teknologi & Arsitektur

### Teknologi Inti
- Framework: Next.js `16.1.6` (App Router) + React `19.2.3`.
- Bahasa: TypeScript.
- UI: Tailwind CSS v4, shadcn/ui, Radix UI, Lucide Icons.
- ORM/Database: Prisma `5.22.0` dengan SQLite untuk development.
- Auth: NextAuth v5 beta (`next-auth@5.0.0-beta.30`) dengan Credentials provider.
- Visualisasi: Recharts.
- Utilitas export (tersedia sebagai dependensi): `xlsx`, `jspdf`.

### Arsitektur Aplikasi
- Monorepo sederhana dengan aplikasi utama di `app/`.
- Rendering server-side pada halaman dashboard/cabang yang membaca langsung dari Prisma.
- Logika bisnis akuntansi dipusatkan di:
  - `src/lib/accounting/ledger.ts`
  - `src/lib/accounting/reports.ts`
- Kontrol akses dilakukan pada dua lapisan:
  - Middleware route (`src/middleware.ts`)
  - Verifikasi ownership pada query Prisma di route/page server.

## 3. Model Data & Relasi Inti

Model Prisma utama berada di `app/prisma/schema.prisma`.

### Autentikasi
- `User`: data pengguna (email unik, password hash).
- `Session`: sesi yang terhubung ke user.

### Multi-tenant Bisnis
- `Business`: dimiliki oleh `User` (`ownerId`).
- `Branch`: dimiliki oleh `Business`, memiliki `apiKey` unik untuk integrasi.

### Akuntansi
- `Account`: Chart of Accounts per cabang.
  - Constraint penting: `@@unique([branchId, code])`.
  - Menyimpan `type` dan `normalBalance` sebagai string (kompatibilitas SQLite).
- `JournalEntry`: header jurnal (tanggal, referenceNo, entryType, deskripsi).
  - Constraint penting: `@@unique([branchId, referenceNo, date])`.
- `JournalLine`: detail debit/kredit per entri jurnal.

### Aturan Akuntansi yang Diimplementasikan
- Prinsip double-entry: total debit harus sama dengan total kredit per entri (divalidasi pada API sinkronisasi jurnal).
- Pemisahan data strict per cabang melalui `branchId`.
- Klasifikasi akun berbasis `type` (`ASET`, `LIABILITAS`, `EKUITAS`, `PENDAPATAN`, `BEBAN`, `KONTRA_ASET`).

## 4. Alur Bisnis dan Akuntansi yang Diimplementasikan

### 4.1 Login dan Akses
1. User login via halaman `/login`.
2. Credentials diverifikasi ke tabel `User` menggunakan bcrypt compare.
3. Session berbasis JWT, `user.id` dimasukkan ke token/session callback.
4. Middleware:
   - Route non-auth akan redirect ke `/login` jika belum login.
   - Route `/login` akan redirect ke `/dashboard` jika sudah login.
   - Endpoint `/api/v1/sync/*` dikecualikan dari session auth (pakai API key).

### 4.2 Manajemen Bisnis/Cabang
1. User membuat bisnis melalui `POST /api/businesses`.
2. User membuat cabang dalam bisnis melalui `POST /api/businesses/[id]/branches`.
3. API memverifikasi bahwa bisnis/cabang benar milik user yang login.

### 4.3 Alur Data Akuntansi Per Cabang
1. Halaman cabang mengambil data:
   - account list
   - journal entries beserta lines
2. Sistem membentuk dataset `allLines`.
3. Dari dataset ini dihitung:
   - Jurnal untuk tampilan tab jurnal.
   - Buku Besar per akun (running balance) dari `calculateLedger`.
   - Neraca Saldo (after adjustment) dari `aggregateAccountBalances` + `calculateTrialBalance`.
   - Laba Rugi dari `calculateIncomeStatement`.
   - Neraca dari `calculateBalanceSheet`.
   - Post-closing trial balance menggunakan semua jenis entry termasuk penutup.

### 4.4 Dashboard Owner
- Dashboard agregasi lintas bisnis/cabang aktif milik owner:
  - Total pendapatan
  - Total beban
  - Laba/rugi bersih
  - Total cabang
- Menampilkan chart ringkas serta ranking bisnis berdasarkan net income.

## 5. Modul UI dan Halaman Penting

### Halaman Utama
- `/login`: autentikasi user.
- `/dashboard`: KPI owner dan ringkasan performa.
- `/businesses`: daftar bisnis user.
- `/businesses/[id]`: detail bisnis.
- `/businesses/[id]/branches/[branchId]`: pusat modul akuntansi cabang.

### Komponen Akuntansi Utama
- `ChartOfAccountsTable`
- `JournalTable`
- `LedgerView`
- `TrialBalanceTable`
- `IncomeStatementView`
- `BalanceSheetView`
- `BranchAccountingTabs`
- `BranchInsightCards`

Catatan: seluruh komponen ini sudah terhubung ke data cabang melalui page server yang melakukan query Prisma.

## 6. API yang Tersedia

### API Internal (berbasis session auth)
- `POST /api/businesses`
  - Buat bisnis baru untuk user yang sedang login.
- `POST /api/businesses/[id]/branches`
  - Buat cabang baru pada bisnis milik user.

### API Sinkronisasi Eksternal (berbasis `X-API-Key`)
- `POST /api/v1/sync/accounts`
  - Upsert Chart of Accounts untuk cabang yang cocok dengan API key.
- `POST /api/v1/sync/journal`
  - Sinkronisasi journal entries.
  - Validasi total debit == total kredit per entri.
  - Upsert behavior via pencarian entri existing (by branchId + referenceNo + date), lalu update/create lines.

## 7. Seeding dan Data Demo

Seed script: `app/prisma/seed.ts`.

Data demo yang dibuat:
- User:
  - Email: `owner@laundry.com`
  - Password: `password123`
- Business demo: `Laundry Bersih`
- Branch demo: `Cabang Utama`
- API key demo: `demo-api-key-laundry-2026`
- COA standar dan sample jurnal (JV/AJ) untuk Januari 2026.

Tujuan seed:
- Mempercepat pengujian end-to-end flow akuntansi tanpa input manual awal.

## 8. Keterbatasan Saat Ini

1. Database masih SQLite untuk development.
2. Beberapa nilai domain (`type`, `normalBalance`, `entryType`) belum enum native DB.
3. Perhitungan laporan masih di level TypeScript, belum dipindah ke view/procedure database.
4. NextAuth masih versi beta.
5. Terdapat indikasi isu encoding karakter pada sebagian file (karakter khusus tampil rusak), perlu standarisasi encoding UTF-8 konsisten.
6. Validasi double-entry sudah ada di endpoint sync jurnal, namun belum ada guardrail database-level yang memaksa keseimbangan debit-kredit untuk semua jalur insert/update.

## 9. Next Steps Teknis

1. Standarisasi encoding file dan normalisasi karakter UI/text agar tidak terjadi mojibake.
2. Tambah validasi domain value (`entryType`, `type`, `normalBalance`) yang lebih ketat di service/API layer.
3. Siapkan migrasi ke PostgreSQL:
   - evaluasi perubahan id strategy (`cuid` vs `uuid`)
   - persiapan enum native
   - desain RLS policy.
4. Tambahkan test otomatis untuk:
   - kalkulasi ledger/report
   - validasi ownership
   - API sync idempotency.
5. Evaluasi pemindahan kalkulasi berat ke DB view/function ketika pindah ke PostgreSQL.

## 10. Status Implementasi (Ringkasan Akhir)

Secara fungsional, proyek sudah mencapai alur akuntansi inti:
- siap untuk pencatatan jurnal,
- perhitungan laporan keuangan utama per cabang,
- monitoring ringkas performa lintas bisnis di dashboard owner,
- dan integrasi sinkronisasi eksternal berbasis API key.

Implementasi saat ini layak untuk tahap pengembangan lanjut (hardening, testing, dan kesiapan production migration), dengan fondasi domain data dan modul UI yang sudah jelas.
