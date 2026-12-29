/**
 * Konfigurasi Aplikasi REPORT OPERASIONAL EAD
 * PT Energi Anugerah Divina (PT EAD)
 */
window.EAD_CONFIG = {
  companyName: "PT Energi Anugerah Divina",
  companyShort: "PT EAD",
  formTitle: "REPORT OPERASIONAL EAD",
  formDescription:
    "Selamat datang di Formulir Laporan Operasional EAD. Untuk memudahkan pendataan, silakan pilih kategori yang sesuai dengan aktivitas yang telah dilakukan:",
  formCategoriesNote: [
    "Troubleshooting – khusus untuk input hasil penanganan gangguan/kerusakan.",
    "Maintenance – khusus untuk input hasil pemeliharaan dan servis rutin"
  ],
  formClosingNote:
    "Terima kasih atas kerja samanya dalam menjaga kelengkapan data laporan.",

  /**
   * URL Web App Google Apps Script (backend/Code.gs)
   * - Kosongkan ("") untuk mode lokal/demo (data tersimpan di browser/localStorage).
   * - Isi dengan URL Deploy Web App Google Apps Script agar data dari HP teknisi
   *   otomatis tersimpan ke Google Sheets & tampil real-time di dashboard.html.
   */
  apiUrl: "",

  /**
   * Keamanan Halaman Dashboard (dashboard.html)
   * Ubah dashboardPinEnabled ke true sebelum publish jika ingin membatasi
   * akses halaman Riwayat & Dashboard hanya untuk Admin/PIC.
   */
  dashboardPinEnabled: false,
  dashboardPin: "EAD2026",

  /**
   * Saran autocomplete Lokasi SPKLU
   */
  siteSuggestions: [
    "PLN UID Banten",
    "ULP Rivai",
    "SPKLU Center Sedayu",
    "SPKLU Topikoki",
    "SPKLU Center Rivai",
    "Rest Area 228A Cirebon",
    "PLN UP3 Cirebon",
    "PLN UP3 Bekasi",
    "PLN UP3 Ciracas",
    "PLN UP3 Marunda",
    "ULP Bogor Kota",
    "Panca Budi Tower",
    "Kebon Jeruk",
    "Gadog Farm",
    "PLN UID Sulselrabar",
    "ULP Mattoanging",
    "Jaecoo Sanggar Laut Makassar"
  ],

  /**
   * Skema Pertanyaan & Opsi (Sesuai Google Form REPORT OPERASIONAL EAD)
   */
  schema: {
    maintenance: {
      sectionTitle: "Report Maintenance",
      sectionDescription:
        "Silakan lengkapi hasil pengecekan rutin dan perawatan berkala yang telah dilakukan. Pastikan seluruh item pemeriksaan tercatat dengan akurat, termasuk penggantian komponen (jika ada) serta catatan rekomendasi atau potensi temuan yang perlu ditindaklanjuti ke depannya.",
      jenisMaintenance: [
        "Rutin / Berkala",
        "Pengecekan / Inspeksi"
      ],
      checklistFisik: [
        "Pembersihan kabinet",
        "Pemeriksaan seal / karet pintu",
        "Pemeriksaan selubung kabel DC",
        "Pemeriksaan tombol emergency stop"
      ],
      checklistInternal: [
        "Pembersihan debu internal kabinet",
        "Pembersihan filter udara",
        "Pengecekan putaran kipas pendingin",
        "Pengecekan kondisi fisik komponen internal"
      ],
      checklistKelistrikan: [
        "Pengukuran tegangan input 3-fasa (L1, L2, L3, N) & pengecekan titik panas (thermal) pada terminal",
        "Pengecekan fungsi MCCB / RCBO, MCB, dan Surge Protection Device (SPD)"
      ],
      kondisiUmum: [
        "Baik/Layak Pakai",
        "Perlu Perhatian (Warning)",
        "Rusak/Perlu Perbaikan Segera"
      ],
      maxFiles: 10
    },
    troubleshooting: {
      sectionTitle: "Report Troubleshooting",
      sectionDescription:
        "Silakan lengkapi detail penanganan kendala atau perbaikan yang telah dilakukan. Jelaskan gejala masalah, akar penyebab (root cause), tindakan perbaikan yang diambil, serta status akhir perangkat/sistem secara jelas. Lampirkan foto dokumentasi jika diperlukan sebagai bukti penyelesaian pekerjaan.",
      sumberLaporan: [
        "Laporan PLN / ICON+",
        "Laporan Security",
        "Laporan Customer"
      ],
      kategoriPermasalahan: [
        "Gagal handshake / tidak mau mulai charging",
        "Sesi charging terhenti tiba-tiba (abnormal stop)",
        "Daya output turun / tidak maksimal (thermal derating / modul bermasalah)",
        "Charger offline / gangguan komunikasi OCPP, modem 4G, atau LAN",
        "Layar HMI / touchscreen mati atau tidak responsif",
        "Proteksi listrik trip (MCB / RCBO / MCCB / SPD) atau Emergency Stop aktif",
        "Kerusakan fisik kabel DC, pin konektor, atau latch pengunci"
      ],
      hasilTestCharging: [
        "Berhasil charging normal",
        "Berhasil standby (belum ada kendaraan EV untuk tes beban)",
        "Masih gagal / perlu eskalasi ke vendor atau prinsipal"
      ],
      statusAkhir: [
        "Normal / Siap Beroperasi",
        "Beroperasi Terbatas (contoh: hanya 1 gun aktif, 1 gun nonaktif)",
        "Tidak Beroperasi / Out of Service"
      ],
      maxFiles: 1
    }
  }
};
