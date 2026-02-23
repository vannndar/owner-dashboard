# Dokumentasi Database & Aturan Pengembangan

Dokumen ini mencatat seluruh entitas tabel, fungsi (jika ada), serta panduan pengembangan database menggunakan Prisma ORM dan PostgreSQL (Supabase-ready).

***Status Saat Ini:** Menggunakan Prisma ORM dengan PostgreSQL (Production-ready, Supabase-compatible).*

---

## 1. Visualisasi Skema Database (ERD)

```mermaid
erDiagram
    User ||--o{ Session : "has"
    User ||--o{ Business : "owns"
    
    Business ||--o{ Branch : "has"
    Branch ||--o{ Account : "has"
    Branch ||--o{ JournalEntry : "has"
    
    JournalEntry ||--o{ JournalLine : "contains"
    
    User {
        String id PK
        String name
        String email UK
        String password
        DateTime createdAt
        DateTime updatedAt
    }
    
    Session {
        String id PK
        String userId FK
        String token UK
        DateTime expiresAt
        DateTime createdAt
    }
    
    Business {
        String id PK
        String ownerId FK
        String name
        String type
        String logo
        Boolean isActive
        DateTime createdAt
        DateTime updatedAt
    }
    
    Branch {
        String id PK
        String businessId FK
        String name
        String address
        String apiKey UK
        Boolean isActive
        DateTime createdAt
        DateTime updatedAt
    }
    
    Account {
        String id PK
        String branchId FK
        String code "Unique per Branch"
        String name
        String type "ASET, LIABILITAS, dll"
        String normalBalance "DEBIT, KREDIT"
        Boolean isActive
        DateTime createdAt
        DateTime updatedAt
    }
    
    JournalEntry {
        String id PK
        String branchId FK
        DateTime date
        String referenceNo
        String entryType "UMUM, PENYESUAIAN, dll"
        String description
        DateTime syncedAt
        DateTime updatedAt
    }
    
    JournalLine {
        String id PK
        String entryId FK
        String accountCode
        String accountName
        String ref
        Decimal debit
        Decimal credit
    }
```

---

## 2. Definisi Entitas (Tabel)

### 2.1. Autentikasi
1. **`User`**
   - **Fungsi:** Menyimpan data pengguna aplikasi.
   - **Relasi:** Memiliki *One-to-Many* ke `Business` dan `Session`.
   - **Aturan Supabase:** Supabase memiliki tabel auth bawaan (`auth.users`). Ke depannya, tabel ini akan disinkronkan atau digantikan/dihubungkan langsung dengan Supabase Auth menggunakan UUID bawaan dari Supabase.
   
2. **`Session`**
   - **Fungsi:** Menyimpan *session token* pengguna untuk login/akses.
   - **Aturan Supabase:** Jika bermigrasi penuh ke Supabase Auth, tabel ini bisa tidak digunakan karena JWT *handling* dilakukan oleh Supabase.

### 2.2. Manajemen Bisnis (Multi-tenant)
3. **`Business`**
   - **Fungsi:** Akun bisnis/perusahaan dari pemilik (`User`). Satu entitas bisa menaungi beberapa cabang usaha.
   - **Kolom Penting:** `type` (untuk mengklasifikasikan jenis usaha, mis. Laundry/Restoran).

4. **`Branch`**
   - **Fungsi:** Cabang bisnis spesifik. Pembukuan dipisahkan berdasarkan cabang ini.
   - **Kolom Penting:** `apiKey` (dijadikan sebagai identifier unik/sinkronisasi API jika aplikasi ingin berinteraksi secara eksternal per cabang).
   - **Aturan Supabase:** Entitas ini cocok dikonfigurasikan dengan fitur *Row Level Security (RLS)* di PostgreSQL agar *User* hanya dapat melihat data `Branch` yang terkait dengan `Business`-nya.

### 2.3. Sistem Akuntansi
5. **`Account` (Chart of Accounts)**
   - **Fungsi:** Daftar kode rekening akuntansi.
   - **Uniqueness:** Kombinasi `[branchId, code]` harus unik, artinya kode '111' untuk Kas harus unik di dalam cabang tertentu, tidak tercampur dengan cabang lain.

6. **`JournalEntry`**
   - **Fungsi:** Merepresentasikan satu dokumen jurnal / *Header* transaksi.
   - **Kolom Penting:** `entryType` membedakan apakah ini jurnal UMUM, PENYESUAIAN, atau PENUTUP.

7. **`JournalLine`**
   - **Fungsi:** Rincian per baris dari dokumen jurnal (Debit dan Kredit). Harus mematuhi aturan bahwa total `debit` dan `credit` dalam satu `JournalEntry` bersaldo sama (keseimbangan ganda).

---

## 3. Database Functions (Skenario Prisma)
Karena saat ini memakai SQLite + Prisma, logika "Function" atau "Trigger" kompleks di-*handle* di dalam kode aplikasi (Service/Repository tingkat TypeScript), bukan dalam *Stored Procedure*:
1. **`validateJournalBalance()`**: Fungsi *backend* (di level API/Action) untuk mengecek apakah Total Debit == Total Kredit sebelum jurnal disave ke tabel `JournalLine`.
2. **`calculateLedgerBalance()`**: Agregasi saldo `(Debit - Kredit) atau (Kredit - Debit)` bergantung dari `normalBalance` tiap akun di API, bukan *database view* untuk saat ini, demi kompatibilitas SQLite-Prisma.
3. **`syncAccountsToBranch()`**: Fungsi untuk men-*seed* (menyalin) set standar Chart of Accounts saat sebuah `Branch` baru dibuat.

---

## 4. Aturan Wajib (Compliance Rule) & Persiapan Migrasi Supabase

Berdasarkan `database-rule.md`, berikut adalah pedoman baku yang harus selalu diikuti:

1. **Selalu Update Dokumentasi:** Setiap melakukan `prisma migrate dev` (penambahan tabel, pengubahan tipe data, penambahan field), dokumen `database.md` ini **WAJIB DIPERBARUI**.
2. **PostgreSQL / Supabase Mindset:** Database sudah menggunakan PostgreSQL. Rancang tabel agar 100% kompatibel dengan Supabase:
   - *Tipe Data Enums:* Saat ini `type` dan `normalBalance` masih berupa `String`. Ke depannya bisa diubah menjadi *Enum Database* sebenarnya di Supabase.
   - *UUID vs CUID:* Prisma saat ini memakai `@default(cuid())`. Supabase (PostgreSQL) sangat optimal dengan tipe `UUID v4`. Perlu diperhatikan migrasi *Primary Key* nantinya jika diperlukan (mengubah anotasi menjadi `@default(uuid())`).
   - *Row Level Security (RLS):* Siapkan mental arsitektur data bahwa setiap *query* tabel akuntansi (seperti akun dan jurnal) wajib terikat ke `branchId` dan `userId`. Ketika tabel dipindahkan ke Supabase, kebijakan RLS akan diterapkan untuk mengamankan data pengguna satu sama lain secara *Database-Level*. Batasi *over-fetching* di *layer* Prisma saat ini sebagai simulasi RLS.
   - *Trigger & Computed Column:* Logika perhitungan *Balance* (Saldo) saat ini ada di aplikasi. Di Supabase nanti, ini bisa dioptimalkan menggunakan *PostgreSQL View* atau *Stored Procedure*. Selalu catat logika kompleks (seperti kalkulasi mutasi buku besar) agar gampang dipindahkan menjadi *SQL Function* saat *deployment* Supabase.
   - *Decimal vs Float:* Field moneter (`debit`, `credit`) menggunakan tipe `Decimal` untuk presisi akuntansi. Di layer aplikasi, konversi ke `Number()` dilakukan di boundary data-fetching.
