# Dokumentasi Implementasi Aplikasi Akuntansi

Dokumen ini merangkum apa saja yang telah diimplementasikan pada aplikasi di direktori `app/` sejauh ini.

## 1. Teknologi (Tech Stack)
Aplikasi ini dibangun menggunakan arsitektur modern berbasis React dan Node.js:
- **Framework Utama:** Next.js 15 (App Router) dengan React 19.
- **Styling & UI:** Tailwind CSS v4, dikombinasikan dengan [Shadcn UI](https://ui.shadcn.com/) dan Lucide React (untuk ikon).
- **Database & ORM:** Prisma ORM dengan SQLite (saat ini untuk environment *development*), disiapkan untuk migrasi ke PostgreSQL nantinya.
- **Authentication:** Next-Auth v5 (Beta) terintegrasi dengan adapter Prisma. Terdapat pula `supabase-js` yang disiapkan untuk *backend-as-a-service* / *storage*.
- **Data Visualization & Export:** Recharts (untuk grafik di dashboard), `xlsx` (untuk export Excel), dan `jspdf` (untuk export PDF).

## 2. Struktur Database (Schema Prisma)
Secara fungsional, struktur *database* telah dibagi menjadi tiga area utama:

1. **Authentication (Otentikasi):**
   - Mendukung model `User` dan `Session` untuk login dan manajemen sesi pengguna.

2. **Manajemen Bisnis (Multi-tenant):**
   - **`Business`**: Akun bisnis yang dimiliki oleh `User` (mendukung jenis usaha seperti "Laundry", "Restoran", dll).
   - **`Branch`**: Setiap bisnis bisa memiliki banyak cabang. Akses data akuntansi dikelompokkan per cabang (menggunakan `apiKey` khusus per cabang).

3. **Sistem Akuntansi (Accounting):**
   - **`Account` (Bagan Akun / Chart of Accounts):** Daftar akun spesifik untuk tiap cabang dengan struktur kode seperti Kas (111), Piutang (113), Pendapatan (411), lengkap dengan klasifikasi saldo nominal (Debit/Kredit).
   - **`JournalEntry` (Transaksi Jurnal Umum):** Mewakili 1 *header* dokumen (misalnya transaksi setoran modal "JV-01", jurnal penyesuaian "AJ-01").
   - **`JournalLine` (Baris Transaksi):** Menyimpan pasangan *Double-Entry* (Debit dan Kredit) yang terhubung ke satu *Journal Entry*, merujuk pada kode akun.

## 3. Fitur Frontend (Tampilan yang Sudah Dibuat)
Tampilan aplikasi sudah memiliki struktur *dashboard* dengan navigasi (Topbar & Sidebar). Fitur-fitur utama di dalam `src/components/accounting/` yang berhasil diimplementasikan mencakup seluruh *Siklus Akuntansi*:

1. **Pengaturan Bukti & Akun:**
   - **Tabel Chart of Accounts (`ChartOfAccountsTable.tsx`):** Manajemen dan *listing* semua akun buku besar yang digunakan perusahaan (Aset, Liabilitas, Ekuitas, dll).

2. **Pencatatan (Data Entry):**
   - **Buku Jurnal (`JournalTable.tsx`):** Fitur untuk mencatat transaksi harian (tanggal, nomor dokumen/bukti, keterangan) serta mendistribusikan nominal ke kolom Debit dan Kredit sesuai sistem *double-entry*.

3. **Buku Besar & Neraca Saldo:**
   - **Buku Besar (`LedgerView.tsx`):** Laporan mutasi mendetail (histori) akun demi akun. Fitur ini menarik baris-baris jurnal dan menampilkan pergerakan Debit, Kredit beserta total saldo per akunnya.
   - **Neraca Saldo (`TrialBalanceTable.tsx`):** Menampilkan perbandingan keseimbangan total Debit dan total Kredit dari seluruh akun, siap sebagai draf sebelum laporan keuangan dibuat.

4. **Laporan Keuangan Dasar:**
   - **Laporan Laba/Rugi (`IncomeStatementView.tsx`):** Perhitungan Pendapatan vs Beban secara otomatis untuk mengetahui posisi Untung/Rugi dalam satu periode.
   - **Laporan Posisi Keuangan/Neraca (`BalanceSheetView.tsx`):** Ringkasan struktur Aset vs (Kewajiban + Ekuitas), membuktikan prinsip `Aset = Liabilitas + Ekuitas`.

## 4. Fitur Lainnya
- Konfigurasi Cabang (`BranchAccountingTabs.tsx`), untuk mengaktifkan UI sistem *multi-branch*.
- Autentikasi dan Dasbor halaman beranda yang memakai grafik Recharts untuk menampilkan parameter bisnis sederhana.

---
**Status Keseluruhan:** Aplikasi ini sudah membungkus fitur dari **Pencatatan Jurnal** hingga **Laporan Keuangan** dan sedang berjalan dalam *mode development* lokal menggunakan SQLite. Alur pencatatan dari tabel hingga *Balance Sheet* sudah sesuai dengan standar akuntansi dasar, mendukung struktur entitas yang kompleks (User -> Bisnis -> Cabang).
