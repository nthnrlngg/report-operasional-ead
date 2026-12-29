# REPORT OPERASIONAL EAD — Website Siap Publish (Multi-Sheet)

Website pelaporan **Troubleshooting & Maintenance DC Charger (SPKLU)** untuk **PT Energi Anugerah Divina (PT EAD)** yang sudah dipisahkan menjadi **2 halaman terpisah** dan mendukung **Google Sheets Multi-Sheet**:

1. **`index.html` (Halaman Input Laporan — untuk Teknisi Lapangan)**
   - Fokus 100% pada pengisian laporan (tidak menampilkan tab/menu Riwayat atau Dashboard).
   - Struktur field, opsi pilihan, dan validasi wajib mengikuti formulir **REPORT OPERASIONAL EAD**.
   - Auto-save draf otomatis, kompresi foto di browser, tanda tangan digital, salin ringkasan WhatsApp, dan cetak PDF.

2. **`dashboard.html` (Halaman Riwayat & Dashboard — untuk Admin / PIC)**
   - URL terpisah (`/dashboard.html` atau `/dashboard`).
   - Dilengkapi KPI statistik, grafik proporsi status unit, pencarian & filter lengkap, modal detail, salin WA, cetak PDF, hapus laporan (sinkron ke semua tab), dan ekspor CSV pintar (otomatis menyesuaikan kolom Maintenance / Troubleshooting / Semua sesuai filter).
   - Mendukung **kunci PIN** opsional (atur di `assets/config.js`).

---

## Struktur Multi-Sheet di Google Sheets (`backend/Code.gs`)

Saat teknisi mengirim laporan, Apps Script otomatis mengisi **2 tab sekaligus** (tanpa duplikasi jika terjadi *retry* sinyal):

1. **Tab `Rekap_Semua`** (Header Navy)
   - Ringkasan gabungan semua laporan (Maintenance & Troubleshooting) sebagai tampilan monitoring utama.
2. **Tab `Maintenance`** (Header Teal)
   - Khusus laporan Maintenance dengan kolom lengkap terstruktur sesuai formulir (Jenis Maintenance, Jumlah Unit Charger, 3 Checklist Inspeksi, Hasil Pengukuran Tegangan, Kondisi Umum, Penggantian Komponen, Detail Pekerjaan, Link Dokumentasi).
3. **Tab `Troubleshooting`** (Header Oranye/Amber)
   - Khusus laporan Troubleshooting dengan kolom lengkap terstruktur sesuai formulir (Sumber Laporan, Model & Tipe Mesin, Serial Number, Kategori Permasalahan, Kode Error, Kronologi & Root Cause, Tindakan Perbaikan, Hasil Test Charging, Status Akhir, Link Dokumentasi).

> **Catatan:** Kolom `Raw JSON` di ujung kanan tiap tab otomatis disembunyikan agar tampilan Google Sheets tetap bersih. Jika Anda mengisi `DRIVE_FOLDER_ID`, file dokumentasi juga otomatis dipisahkan ke subfolder **`Maintenance`** dan **`Troubleshooting`** di Google Drive.

---

## Cara Menghubungkan ke Google Sheets (Multi-Sheet)

1. Buat **Google Sheets** baru di Google Drive.
2. Buka menu **Ekstensi (Extensions) → Apps Script**.
3. Salin seluruh isi file `backend/Code.gs` lalu tempel di editor Apps Script dan simpan (`Ctrl + S`).
4. *(Opsional)* Buat folder di Google Drive untuk menampung foto/video dokumentasi, salin ID foldernya (kode di akhir URL folder Drive), lalu tempel ke variabel `DRIVE_FOLDER_ID` di `Code.gs`.
5. *(Direkomendasikan)* Pada dropdown fungsi di bagian atas editor Apps Script, pilih **`setupSheets`** lalu klik **Run (Jalankan)** dan beri izin akses. Ketiga tab (`Rekap_Semua`, `Maintenance`, `Troubleshooting`) akan langsung terbuat rapi dengan warna header dan *freeze row*.
6. Klik **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
7. Salin **Web App URL** yang dihasilkan.
8. Buka `assets/config.js`, lalu tempel URL tersebut ke kolom `apiUrl`:
   ```js
   apiUrl: "https://script.google.com/macros/s/XXXX/exec",
   ```
9. Upload folder `report-operasional-ead-web` ke Netlify Drop / Vercel / GitHub Pages.

---

## Cara Publish Cepat (Gratis, Tanpa Build)

1. Ekstrak file ZIP ini hingga muncul folder `report-operasional-ead-web`.
2. Buka [https://app.netlify.com/drop](https://app.netlify.com/drop) dan tarik (*drag & drop*) folder `report-operasional-ead-web`.
3. Bagikan dua alamat terpisah:
   - **Link Teknisi (Input Laporan):** `https://nama-site-anda.netlify.app/`
   - **Link Admin (Dashboard & Riwayat):** `https://nama-site-anda.netlify.app/dashboard`

---

## Cara Mengaktifkan PIN Halaman Dashboard

Buka `assets/config.js` dan ubah pengaturan berikut:
```js
dashboardPinEnabled: true,
dashboardPin: "EAD2026", // Ganti dengan PIN pilihan Anda
```
