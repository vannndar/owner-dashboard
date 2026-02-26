# README — Sistem Jurnal, Buku Besar, Neraca Saldo, dan Laporan Keuangan (Akuntansi Dasar)

Dokumen ini memuat:
1) [Jenis Jurnal](#1-jenis-jurnal-pembukuan-dan-neraca-umum)
2) [Alur/siklus akuntansi pada bisnis](#2-alur-jurnal-%E2%86%92-buku-%E2%86%92-neraca-siklus-akuntansi)
3) [Simulasi Pembukuan](#3-simulasi-usaha-laundry-1-bulan-januari-2026--lengkap)
4) [Edge case (kasus khusus) pembukuan](#4-edge-case-kasus-khusus--jurnal--tabel-yang-berubah)

---

## 1. Jenis Jurnal, Pembukuan, dan Neraca (Umum)

### 1.1 Jurnal Umum
**Fungsi:** pencatatan pertama transaksi menggunakan prinsip **double entry** (Debit = Kredit).

**Format tabel (umum dipakai):**

| Tanggal | No Bukti | Nama Akun | Ref | Debit | Kredit |
|---|---|---|---|---:|---:|

**Contoh baris singkat (1 transaksi = minimal 2 baris):**  
Transaksi: setor modal tunai Rp10.000.000

| Tanggal | No Bukti | Nama Akun | Ref | Debit | Kredit |
|---|---|---|---|---:|---:|
| 01/01/20XX | JV-001 | Kas | 111 | 10.000.000 |  |
| 01/01/20XX | JV-001 | Modal | 311 |  | 10.000.000 |

Keterangan kolom:
- **Tanggal:** tanggal transaksi dicatat
- **No Bukti:** nomor dokumen (nota/invoice/kwitansi/bukti bank)
- **Nama Akun:** akun yang terdampak
- **Ref:** kode akun (mengacu Chart of Accounts)
- **Debit/Kredit:** nilai transaksi

Aturan dasar:
- Total **Debit = Kredit** untuk setiap transaksi
- Nama akun dan klasifikasinya konsisten (Aset/Liabilitas/Ekuitas/Pendapatan/Beban)

---

### 1.2 Jurnal Khusus (opsional, jika transaksi sangat sering)
Dipakai untuk mempercepat pencatatan. Umumnya:
- **Jurnal Penjualan**
- **Jurnal Pembelian**
- **Jurnal Penerimaan Kas**
- **Jurnal Pengeluaran Kas**

**Contoh format baris singkat (Jurnal Penerimaan Kas):**

| Tanggal | No Bukti | Dari | Keterangan | Ref Pendapatan/Piutang | Kas (Debit) |
|---|---|---|---|---|---:|
| 10/01/20XX | CR-001 | Pelanggan A | Pelunasan piutang | 113 | 1.000.000 |

Catatan: walau jurnalnya “khusus”, prinsip debit-kredit tetap berlaku saat diposting ke buku besar.

---

### 1.3 Buku Besar (General Ledger)
**Fungsi:** mengelompokkan transaksi per akun untuk memperoleh saldo akun.

**Format tabel (kartu akun):**

| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|

**Contoh baris singkat (Akun Kas):**

| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 01/01/20XX | JV-001 | Setoran modal | 10.000.000 |  | 10.000.000 |

Saldo normal:
- **Aset & Beban:** saldo normal Debit  
- **Liabilitas, Ekuitas, Pendapatan:** saldo normal Kredit  
- **Kontra aset** (mis. Akumulasi Penyusutan): saldo normal Kredit

---

### 1.4 Neraca Saldo (Trial Balance)
**Fungsi:** menguji keseimbangan debit dan kredit setelah posting.

**Format:**

| Kode | Nama Akun | Debit | Kredit |
|---|---|---:|---:|

Jenis neraca saldo yang umum dipakai:
- **Neraca Saldo (sebelum penyesuaian)**
- **Neraca Saldo (setelah penyesuaian)**
- **Neraca Saldo (setelah penutupan / post-closing)**

---

### 1.5 Jurnal Penyesuaian (Adjusting Entries)
**Fungsi:** menyesuaikan akun agar mencerminkan kondisi yang benar pada akhir periode (prinsip akrual & periodisasi).

Contoh penyesuaian yang umum:
- **Pemakaian persediaan/bahan**
- **Penyusutan aset tetap**
- **Beban masih harus dibayar (accrued expense)**
- **Pendapatan masih harus diterima (accrued revenue)**
- **Beban dibayar di muka (prepaid expense)**
- **Pendapatan diterima di muka (unearned revenue)**

---

### 1.6 Laporan Keuangan (umum)
Minimal yang umum digunakan (terutama UMKM):
1) **Laporan Laba Rugi** (Pendapatan – Beban = Laba/Rugi)  
    2) **Laporan Posisi Keuangan (Neraca)** (Aset = Liabilitas + Ekuitas)  
Opsional: **Laporan Arus Kas**

---

### 1.7 Jurnal Penutup (Closing Entries)
**Fungsi:** menutup akun nominal (Pendapatan, Beban, Prive) agar saldo kembali nol untuk periode berikutnya. Hasil laba/rugi dipindahkan ke **Modal** (atau Laba Ditahan).

---

## 2. Alur Jurnal → Buku → Neraca (Siklus Akuntansi)

Urutan umum siklus akuntansi dalam satu periode:
1) Identifikasi transaksi dan bukti transaksi  
2) Pencatatan transaksi ke **Jurnal Umum** (atau jurnal khusus)  
3) Posting ke **Buku Besar** (per akun)  
4) Susun **Neraca Saldo (sebelum penyesuaian)**  
5) Buat **Jurnal Penyesuaian** (akhir periode)  
6) Susun **Neraca Saldo (setelah penyesuaian)**  
7) Susun **Laporan Keuangan** (Laba Rugi, Neraca, opsional Arus Kas)  
8) Buat **Jurnal Penutup**  
9) Susun **Neraca Saldo Setelah Penutupan** (hanya akun riil)

---

## 3. Simulasi Usaha Laundry (1 Bulan, Januari 2026) — Lengkap

### 3.1 Daftar Akun yang Dipakai (Chart of Accounts) — Simulasi
| Kode | Nama Akun | Kelompok | Saldo Normal |
|---:|---|---|---|
| 111 | Kas | Aset | Debit |
| 113 | Piutang Usaha | Aset | Debit |
| 114 | Persediaan Bahan | Aset | Debit |
| 121 | Peralatan Laundry | Aset | Debit |
| 122 | Akumulasi Penyusutan Peralatan | Kontra Aset | Kredit |
| 311 | Modal | Ekuitas | Kredit |
| 312 | Prive | Ekuitas (pengurang modal) | Debit |
| 411 | Pendapatan Jasa Laundry | Pendapatan | Kredit |
| 511 | Beban Gaji | Beban | Debit |
| 512 | Beban Listrik & Air | Beban | Debit |
| 514 | Beban Sewa | Beban | Debit |
| 515 | Beban Bahan Laundry | Beban | Debit |
| 516 | Beban Penyusutan | Beban | Debit |

---

### 3.2 Daftar Transaksi (Ringkasan Bukti Transaksi)
| No | Tanggal | No Bukti | Uraian | Nilai (Rp) |
|---:|---|---|---|---:|
| 1 | 01/01/26 | JV-01 | Setor modal tunai | 30.000.000 |
| 2 | 02/01/26 | JV-02 | Beli peralatan tunai | 12.000.000 |
| 3 | 03/01/26 | JV-03 | Bayar sewa tunai | 3.000.000 |
| 4 | 04/01/26 | JV-04 | Beli persediaan bahan tunai | 2.000.000 |
| 5 | 10/01/26 | JV-05 | Pendapatan jasa tunai | 15.000.000 |
| 6 | 12/01/26 | JV-06 | Pendapatan jasa kredit (piutang) | 5.000.000 |
| 7 | 15/01/26 | JV-07 | Terima pelunasan piutang | 3.000.000 |
| 8 | 20/01/26 | JV-08 | Bayar gaji tunai | 4.000.000 |
| 9 | 25/01/26 | JV-09 | Bayar listrik & air tunai | 2.000.000 |
| 10 | 31/01/26 | JV-10 | Prive pemilik (ambil kas) | 3.000.000 |
| 11 | 31/01/26 | AJ-01 | Penyesuaian pemakaian bahan | 1.500.000 |
| 12 | 31/01/26 | AJ-02 | Penyesuaian penyusutan peralatan | 500.000 |

---

### 3.3 Jurnal Umum (Transaksi Harian)
| Tanggal | No Bukti | Nama Akun | Ref | Debit | Kredit |
|---|---|---|---|---:|---:|
| 01/01/26 | JV-01 | Kas | 111 | 30.000.000 |  |
| 01/01/26 | JV-01 | Modal | 311 |  | 30.000.000 |
| 02/01/26 | JV-02 | Peralatan Laundry | 121 | 12.000.000 |  |
| 02/01/26 | JV-02 | Kas | 111 |  | 12.000.000 |
| 03/01/26 | JV-03 | Beban Sewa | 514 | 3.000.000 |  |
| 03/01/26 | JV-03 | Kas | 111 |  | 3.000.000 |
| 04/01/26 | JV-04 | Persediaan Bahan | 114 | 2.000.000 |  |
| 04/01/26 | JV-04 | Kas | 111 |  | 2.000.000 |
| 10/01/26 | JV-05 | Kas | 111 | 15.000.000 |  |
| 10/01/26 | JV-05 | Pendapatan Jasa Laundry | 411 |  | 15.000.000 |
| 12/01/26 | JV-06 | Piutang Usaha | 113 | 5.000.000 |  |
| 12/01/26 | JV-06 | Pendapatan Jasa Laundry | 411 |  | 5.000.000 |
| 15/01/26 | JV-07 | Kas | 111 | 3.000.000 |  |
| 15/01/26 | JV-07 | Piutang Usaha | 113 |  | 3.000.000 |
| 20/01/26 | JV-08 | Beban Gaji | 511 | 4.000.000 |  |
| 20/01/26 | JV-08 | Kas | 111 |  | 4.000.000 |
| 25/01/26 | JV-09 | Beban Listrik & Air | 512 | 2.000.000 |  |
| 25/01/26 | JV-09 | Kas | 111 |  | 2.000.000 |
| 31/01/26 | JV-10 | Prive | 312 | 3.000.000 |  |
| 31/01/26 | JV-10 | Kas | 111 |  | 3.000.000 |

---

### 3.4 Jurnal Penyesuaian (Akhir Periode)
Asumsi akhir bulan:
- Persediaan bahan akhir Rp500.000 ⇒ pemakaian bahan = 2.000.000 – 500.000 = 1.500.000  
- Penyusutan peralatan bulan Januari Rp500.000

| Tanggal | No Bukti | Nama Akun | Ref | Debit | Kredit |
|---|---|---|---|---:|---:|
| 31/01/26 | AJ-01 | Beban Bahan Laundry | 515 | 1.500.000 |  |
| 31/01/26 | AJ-01 | Persediaan Bahan | 114 |  | 1.500.000 |
| 31/01/26 | AJ-02 | Beban Penyusutan | 516 | 500.000 |  |
| 31/01/26 | AJ-02 | Akumulasi Penyusutan Peralatan | 122 |  | 500.000 |

---

### 3.5 Buku Besar (Format Kartu Akun) — Setelah Posting
#### Akun 111 — Kas
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 01/01/26 | JV-01 | Setor modal | 30.000.000 |  | 30.000.000 |
| 02/01/26 | JV-02 | Beli peralatan |  | 12.000.000 | 18.000.000 |
| 03/01/26 | JV-03 | Bayar sewa |  | 3.000.000 | 15.000.000 |
| 04/01/26 | JV-04 | Beli bahan |  | 2.000.000 | 13.000.000 |
| 10/01/26 | JV-05 | Pendapatan tunai | 15.000.000 |  | 28.000.000 |
| 15/01/26 | JV-07 | Terima piutang | 3.000.000 |  | 31.000.000 |
| 20/01/26 | JV-08 | Bayar gaji |  | 4.000.000 | 27.000.000 |
| 25/01/26 | JV-09 | Bayar listrik & air |  | 2.000.000 | 25.000.000 |
| 31/01/26 | JV-10 | Prive |  | 3.000.000 | 22.000.000 |

Saldo Kas (Debit) = 22.000.000

#### Akun 113 — Piutang Usaha
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 12/01/26 | JV-06 | Pendapatan kredit | 5.000.000 |  | 5.000.000 |
| 15/01/26 | JV-07 | Pelunasan piutang |  | 3.000.000 | 2.000.000 |

Saldo Piutang (Debit) = 2.000.000

#### Akun 114 — Persediaan Bahan
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 04/01/26 | JV-04 | Pembelian bahan | 2.000.000 |  | 2.000.000 |
| 31/01/26 | AJ-01 | Pemakaian bahan |  | 1.500.000 | 500.000 |

Saldo Persediaan (Debit) = 500.000

#### Akun 121 — Peralatan Laundry
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 02/01/26 | JV-02 | Pembelian peralatan | 12.000.000 |  | 12.000.000 |

Saldo Peralatan (Debit) = 12.000.000

#### Akun 122 — Akumulasi Penyusutan Peralatan (Kontra Aset)
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 31/01/26 | AJ-02 | Penyusutan Januari |  | 500.000 | 500.000 |

Saldo Akumulasi Penyusutan (Kredit) = 500.000

#### Akun 311 — Modal
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 01/01/26 | JV-01 | Setoran modal |  | 30.000.000 | 30.000.000 |

Saldo Modal (Kredit) = 30.000.000 (sebelum penutupan)

#### Akun 312 — Prive
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 31/01/26 | JV-10 | Prive pemilik | 3.000.000 |  | 3.000.000 |

Saldo Prive (Debit) = 3.000.000 (sebelum penutupan)

#### Akun 411 — Pendapatan Jasa Laundry
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 10/01/26 | JV-05 | Pendapatan tunai |  | 15.000.000 | 15.000.000 |
| 12/01/26 | JV-06 | Pendapatan kredit |  | 5.000.000 | 20.000.000 |

Saldo Pendapatan (Kredit) = 20.000.000

#### Akun 511 — Beban Gaji
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 20/01/26 | JV-08 | Beban gaji | 4.000.000 |  | 4.000.000 |

Saldo Beban Gaji (Debit) = 4.000.000

#### Akun 512 — Beban Listrik & Air
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 25/01/26 | JV-09 | Beban listrik & air | 2.000.000 |  | 2.000.000 |

Saldo Beban Listrik & Air (Debit) = 2.000.000

#### Akun 514 — Beban Sewa
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 03/01/26 | JV-03 | Beban sewa | 3.000.000 |  | 3.000.000 |

Saldo Beban Sewa (Debit) = 3.000.000

#### Akun 515 — Beban Bahan Laundry
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 31/01/26 | AJ-01 | Pemakaian bahan | 1.500.000 |  | 1.500.000 |

Saldo Beban Bahan (Debit) = 1.500.000

#### Akun 516 — Beban Penyusutan
| Tanggal | No Bukti | Keterangan | Debit | Kredit | Saldo |
|---|---|---|---:|---:|---:|
| 31/01/26 | AJ-02 | Penyusutan | 500.000 |  | 500.000 |

Saldo Beban Penyusutan (Debit) = 500.000

---

### 3.6 Neraca Saldo Setelah Penyesuaian (Adjusted Trial Balance)
| Kode | Nama Akun | Debit | Kredit |
|---:|---|---:|---:|
| 111 | Kas | 22.000.000 |  |
| 113 | Piutang Usaha | 2.000.000 |  |
| 114 | Persediaan Bahan | 500.000 |  |
| 121 | Peralatan Laundry | 12.000.000 |  |
| 122 | Akumulasi Penyusutan Peralatan |  | 500.000 |
| 311 | Modal |  | 30.000.000 |
| 312 | Prive | 3.000.000 |  |
| 411 | Pendapatan Jasa Laundry |  | 20.000.000 |
| 511 | Beban Gaji | 4.000.000 |  |
| 512 | Beban Listrik & Air | 2.000.000 |  |
| 514 | Beban Sewa | 3.000.000 |  |
| 515 | Beban Bahan Laundry | 1.500.000 |  |
| 516 | Beban Penyusutan | 500.000 |  |
|  | **Total** | **48.500.000** | **48.500.000** |

---

### 3.7 Laporan Keuangan (Seperti Format Laporan Nyata)

#### 3.7.1 Laporan Laba Rugi
**Laundry Bersih**  
**Laporan Laba Rugi**  
**Untuk Periode yang Berakhir 31 Januari 2026**

| Keterangan | Jumlah (Rp) |
|---|---:|
| **Pendapatan Jasa Laundry** | 20.000.000 |
| **Total Pendapatan** | **20.000.000** |
| Beban Sewa | 3.000.000 |
| Beban Gaji | 4.000.000 |
| Beban Listrik & Air | 2.000.000 |
| Beban Bahan Laundry | 1.500.000 |
| Beban Penyusutan | 500.000 |
| **Total Beban** | **11.000.000** |
| **Laba Bersih** | **9.000.000** |

#### 3.7.2 Laporan Posisi Keuangan (Neraca)
**Laundry Bersih**  
**Laporan Posisi Keuangan (Neraca)**  
**Per 31 Januari 2026**

**ASET**
| Keterangan | Jumlah (Rp) |
|---|---:|
| Kas | 22.000.000 |
| Piutang Usaha | 2.000.000 |
| Persediaan Bahan | 500.000 |
| Peralatan Laundry | 12.000.000 |
| (Dikurangi) Akumulasi Penyusutan | (500.000) |
| **Total Aset** | **36.000.000** |

**LIABILITAS**
| Keterangan | Jumlah (Rp) |
|---|---:|
| (Tidak ada dalam simulasi) | 0 |
| **Total Liabilitas** | **0** |

**EKUITAS**
| Keterangan | Jumlah (Rp) |
|---|---:|
| Modal (awal) | 30.000.000 |
| Ditambah: Laba Bersih | 9.000.000 |
| Dikurangi: Prive | (3.000.000) |
| **Total Ekuitas** | **36.000.000** |

**Total Liabilitas dan Ekuitas = 36.000.000 (seimbang dengan Total Aset)**

---

### 3.8 Jurnal Penutup (Closing Entries)
Akun penutup yang dipakai:
- **391 Ikhtisar Laba/Rugi** (akun sementara untuk proses penutupan)

#### CE-01 — Menutup Pendapatan
| Tanggal | No Bukti | Nama Akun | Ref | Debit | Kredit |
|---|---|---|---|---:|---:|
| 31/01/26 | CE-01 | Pendapatan Jasa Laundry | 411 | 20.000.000 |  |
| 31/01/26 | CE-01 | Ikhtisar Laba/Rugi | 391 |  | 20.000.000 |

#### CE-02 — Menutup Beban
| Tanggal | No Bukti | Nama Akun | Ref | Debit | Kredit |
|---|---|---|---|---:|---:|
| 31/01/26 | CE-02 | Ikhtisar Laba/Rugi | 391 | 11.000.000 |  |
| 31/01/26 | CE-02 | Beban Sewa | 514 |  | 3.000.000 |
| 31/01/26 | CE-02 | Beban Gaji | 511 |  | 4.000.000 |
| 31/01/26 | CE-02 | Beban Listrik & Air | 512 |  | 2.000.000 |
| 31/01/26 | CE-02 | Beban Bahan Laundry | 515 |  | 1.500.000 |
| 31/01/26 | CE-02 | Beban Penyusutan | 516 |  | 500.000 |

#### CE-03 — Memindahkan Laba Bersih ke Modal
Laba bersih = 20.000.000 – 11.000.000 = 9.000.000

| Tanggal | No Bukti | Nama Akun | Ref | Debit | Kredit |
|---|---|---|---|---:|---:|
| 31/01/26 | CE-03 | Ikhtisar Laba/Rugi | 391 | 9.000.000 |  |
| 31/01/26 | CE-03 | Modal | 311 |  | 9.000.000 |

#### CE-04 — Menutup Prive ke Modal
| Tanggal | No Bukti | Nama Akun | Ref | Debit | Kredit |
|---|---|---|---|---:|---:|
| 31/01/26 | CE-04 | Modal | 311 | 3.000.000 |  |
| 31/01/26 | CE-04 | Prive | 312 |  | 3.000.000 |

---

### 3.9 Neraca Saldo Setelah Penutupan (Post-Closing Trial Balance)
Setelah penutupan:
- Akun pendapatan & beban = 0
- Akun prive = 0
- Modal telah mencerminkan laba bersih dan prive

Modal akhir = 30.000.000 + 9.000.000 – 3.000.000 = 36.000.000

| Kode | Nama Akun | Debit | Kredit |
|---:|---|---:|---:|
| 111 | Kas | 22.000.000 |  |
| 113 | Piutang Usaha | 2.000.000 |  |
| 114 | Persediaan Bahan | 500.000 |  |
| 121 | Peralatan Laundry | 12.000.000 |  |
| 122 | Akumulasi Penyusutan Peralatan |  | 500.000 |
| 311 | Modal |  | 36.000.000 |
|  | **Total** | **36.500.000** | **36.500.000** |

---

## 4. Edge Case (Kasus Khusus) + Jurnal + Tabel yang Berubah

### 4.1 Ringkasan Edge Case: Akun Terdampak dan Tabel yang Berubah
Keterangan kolom “Berubah”:
- Jurnal: ada jurnal baru/koreksi
- Buku Besar: ada posting tambahan
- Neraca Saldo: saldo berubah
- Laba Rugi / Neraca: penyajian berubah
- Closing & Post-Closing: ikut berubah jika akun nominal/ekuitas berubah

| Edge Case | Akun Terdampak (contoh) | Jurnal | Buku Besar | Neraca Saldo | Laba Rugi | Neraca | Closing/Post-Closing |
|---|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Usaha rugi (beban > pendapatan) | Pendapatan, Beban, Modal | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Prive besar | Prive, Kas, Modal | ✓ | ✓ | ✓ |  | ✓ | ✓ |
| Pembelian aset kredit | Peralatan, Utang Usaha | ✓ | ✓ | ✓ |  | ✓ |  |
| Beban masih harus dibayar | Beban, Utang Beban | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Pendapatan masih harus diterima | Piutang, Pendapatan | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Beban dibayar di muka | Beban Dibayar di Muka, Beban | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Pendapatan diterima di muka | Kas, Pendapatan Diterima di Muka | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Piutang tak tertagih | Beban Kerugian Piutang, Piutang | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Kesalahan pencatatan (koreksi) | Akun terkait | ✓ | ✓ | ✓ | ✓/ | ✓/ | ✓/ |

Tanda “✓/” berarti tergantung jenis kesalahan (akun nominal atau riil).

---

### 4.2 Edge Case: Usaha Mengalami Rugi
**Kondisi:** total beban melebihi pendapatan ⇒ laba bersih negatif.

**Dampak pada penutupan (tabel yang berubah):**
- Laporan Laba Rugi (nilai laba menjadi rugi)
- Modal berkurang (di Neraca)
- Closing entry untuk Ikhtisar Laba/Rugi berbeda arah

**Contoh jurnal penutup jika rugi Rp2.000.000 (ilustrasi):**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| 31/01/26 | CE-RUGI | Modal | 2.000.000 |  |
| 31/01/26 | CE-RUGI | Ikhtisar Laba/Rugi |  | 2.000.000 |

**Tabel yang berubah:**
- Jurnal Penutup, Buku Besar Modal, Neraca Saldo Setelah Penutupan, Neraca

---

### 4.3 Edge Case: Pembelian Aset Secara Kredit
**Kondisi:** peralatan dibeli, belum dibayar.

**Jurnal:**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| dd/mm/yy | JV-KREDIT | Peralatan Laundry | 12.000.000 |  |
| dd/mm/yy | JV-KREDIT | Utang Usaha |  | 12.000.000 |

**Tabel yang berubah:**
- Jurnal, Buku Besar Peralatan & Utang, Neraca Saldo, Neraca  
- Laba Rugi tidak berubah pada saat pembelian (kecuali ada beban bunga/biaya terkait)

---

### 4.4 Edge Case: Beban Masih Harus Dibayar (Accrued Expense)
**Kondisi:** listrik bulan berjalan belum dibayar sampai akhir bulan.

**Jurnal penyesuaian:**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| 31/01/26 | AJ-ACCR | Beban Listrik & Air | 500.000 |  |
| 31/01/26 | AJ-ACCR | Utang Beban |  | 500.000 |

**Tabel yang berubah:**
- Jurnal Penyesuaian, Buku Besar Beban & Utang, Neraca Saldo Setelah Penyesuaian, Laba Rugi, Neraca, Closing/Post-Closing

---

### 4.5 Edge Case: Pendapatan Diterima di Muka (Unearned Revenue)
**Kondisi:** pelanggan bayar terlebih dahulu, jasa belum dikerjakan.

**Saat terima kas:**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| dd/mm/yy | JV-UNEARN | Kas | 1.000.000 |  |
| dd/mm/yy | JV-UNEARN | Pendapatan Diterima di Muka |  | 1.000.000 |

**Saat jasa sudah diberikan (penyesuaian):**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| 31/01/26 | AJ-UNEARN | Pendapatan Diterima di Muka | 1.000.000 |  |
| 31/01/26 | AJ-UNEARN | Pendapatan Jasa |  | 1.000.000 |

**Tabel yang berubah:**
- Jurnal/Jurnal Penyesuaian, Buku Besar, Neraca Saldo, Laba Rugi, Neraca, Closing/Post-Closing

---

### 4.6 Edge Case: Beban Dibayar di Muka (Prepaid Expense)
**Kondisi:** sewa dibayar untuk beberapa bulan.

**Saat bayar:**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| dd/mm/yy | JV-PREPAID | Beban Dibayar di Muka (Sewa) | 6.000.000 |  |
| dd/mm/yy | JV-PREPAID | Kas |  | 6.000.000 |

**Penyesuaian akhir bulan (mis. 1 bulan terpakai Rp2.000.000):**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| 31/01/26 | AJ-PREPAID | Beban Sewa | 2.000.000 |  |
| 31/01/26 | AJ-PREPAID | Beban Dibayar di Muka (Sewa) |  | 2.000.000 |

**Tabel yang berubah:**
- Jurnal/Jurnal Penyesuaian, Buku Besar, Neraca Saldo, Laba Rugi, Neraca, Closing/Post-Closing

---

### 4.7 Edge Case: Piutang Tak Tertagih (Direct Write-Off, sederhana)
**Kondisi:** piutang diputuskan tidak tertagih.

**Jurnal:**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| dd/mm/yy | JV-BAD | Beban Kerugian Piutang | 500.000 |  |
| dd/mm/yy | JV-BAD | Piutang Usaha |  | 500.000 |

**Tabel yang berubah:**
- Jurnal, Buku Besar, Neraca Saldo, Laba Rugi, Neraca, Closing/Post-Closing

---

### 4.8 Edge Case: Kesalahan Pencatatan dan Koreksi (Contoh)
**Kondisi:** Beban listrik Rp2.000.000 salah dicatat sebagai Beban Gaji.

**Cara koreksi (jurnal koreksi):**
| Tanggal | No Bukti | Nama Akun | Debit | Kredit |
|---|---|---|---:|---:|
| dd/mm/yy | JV-KOREK | Beban Listrik & Air | 2.000.000 |  |
| dd/mm/yy | JV-KOREK | Beban Gaji |  | 2.000.000 |

**Tabel yang berubah:**
- Jurnal, Buku Besar (dua akun beban), Neraca Saldo, Laba Rugi (komposisi beban berubah), Closing

---

## Catatan Implementasi Praktis (Agar Siap Dipakai)
- Pastikan setiap transaksi memiliki **No Bukti** dan arsip dokumen.
- Gunakan **kode akun (Ref)** secara konsisten.
- Lakukan penyesuaian periodik (minimal: pemakaian bahan dan penyusutan).
- Susun laporan bulanan dan lakukan penutupan agar periode berikutnya bersih.

---

“This is general information only and not financial advice. For personal guidance, please talk to a licensed professional.”
---

## Catatan Implementasi Aplikasi (2026-02-25)
- Tidak ada perubahan kaidah akuntansi di dokumen ini.
- Aplikasi tetap memakai jurnal sebagai sumber utama pencatatan.
- Input manual di UI dibatasi untuk:
  - `PENYESUAIAN`
  - `PENUTUP`
- Entri operasional utama (`UMUM`) tetap diprioritaskan dari mekanisme sinkronisasi (`SYNC`).
