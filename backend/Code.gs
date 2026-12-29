/**
 * =====================================================================
 * BACKEND GOOGLE APPS SCRIPT (MULTI-SHEET) — REPORT OPERASIONAL EAD
 * PT Energi Anugerah Divina (PT EAD)
 * =====================================================================
 * Fitur Multi-Sheet:
 * - Tab "Rekap_Semua"     : Ringkasan gabungan seluruh laporan (untuk monitoring cepat & dashboard)
 * - Tab "Maintenance"     : Khusus laporan Maintenance dengan kolom lengkap sesuai formulir
 * - Tab "Troubleshooting" : Khusus laporan Troubleshooting dengan kolom lengkap sesuai formulir
 * - Auto-Subfolder Drive  : Jika DRIVE_FOLDER_ID diisi, foto/video otomatis dipisah ke folder
 *                           "Maintenance" dan "Troubleshooting" di Google Drive.
 *
 * Cara Pasang:
 * 1. Buat Google Sheets baru di Google Drive Anda.
 * 2. Klik menu: Ekstensi (Extensions) -> Apps Script.
 * 3. Hapus isi default, lalu tempel seluruh kode ini dan simpan (Ctrl+S).
 * 4. (Opsional) Isi DRIVE_FOLDER_ID dengan ID folder Google Drive untuk menyimpan dokumentasi.
 * 5. (Direkomendasikan) Pilih fungsi "setupSheets" di toolbar atas lalu klik "Run" (Jalankan)
 *    untuk langsung membuat & memformat ke-3 tab secara otomatis.
 * 6. Klik Deploy -> New deployment -> pilih jenis "Web app":
 *    - Execute as: Me (akun Anda)
 *    - Who has access: Anyone
 * 7. Salin URL Web App yang muncul, lalu tempel ke `apiUrl` di file `assets/config.js`.
 */

var DRIVE_FOLDER_ID = ""; // Opsional: isi ID folder Google Drive untuk menyimpan file dokumentasi

var SHEETS = {
  REKAP: "Rekap_Semua",
  MAINTENANCE: "Maintenance",
  TROUBLESHOOTING: "Troubleshooting"
};

var HEADERS = {
  REKAP: [
    "ID Laporan",
    "Waktu Input",
    "Tanggal Pekerjaan",
    "Nama Teknisi/Petugas",
    "Lokasi SPKLU",
    "Kategori",
    "Status/Kondisi Akhir",
    "Ringkasan Utama",
    "Link Dokumentasi",
    "Raw JSON"
  ],
  MAINTENANCE: [
    "ID Laporan",
    "Waktu Input",
    "Tanggal Pekerjaan",
    "Nama Teknisi/Petugas",
    "Lokasi SPKLU",
    "Jenis Maintenance",
    "Jumlah Unit Charger",
    "Checklist Inspeksi Fisik dan Eksterior",
    "Checklist Inspeksi Internal Kabinet dan Sistem Pendingin",
    "Checklist Inspeksi Kelistrikan",
    "Hasil Pengukuran Tegangan",
    "Kondisi Umum Perangkat Saat Ini",
    "Penggantian Bahan Habis Pakai / Komponen",
    "Detail Pekerjaan / Catatan",
    "Link Dokumentasi",
    "Jumlah File",
    "Raw JSON"
  ],
  TROUBLESHOOTING: [
    "ID Laporan",
    "Waktu Input",
    "Tanggal Pekerjaan",
    "Nama Teknisi/Petugas",
    "Lokasi SPKLU",
    "Sumber Laporan Gangguan",
    "Model dan Tipe Mesin",
    "Serial Number",
    "Kategori Permasalahan",
    "Kode Error / Fault Code yang Muncul",
    "Kronologi & Penyebab Masalah (Root Cause)",
    "Tindakan Perbaikan yang Dilakukan",
    "Hasil Uji Coba Pengisian (Test Charging)",
    "Status Akhir",
    "Link Dokumentasi",
    "Jumlah File",
    "Raw JSON"
  ]
};

var HEADER_COLORS = {
  REKAP: "#0f2942",           // Navy
  MAINTENANCE: "#0f766e",     // Teal
  TROUBLESHOOTING: "#b45309"  // Amber
};

/**
 * Jalankan fungsi ini satu kali dari editor Apps Script untuk langsung
 * membuat dan memformat ketiga tab (Rekap_Semua, Maintenance, Troubleshooting).
 */
function setupSheets() {
  getOrCreateSheet("REKAP");
  getOrCreateSheet("MAINTENANCE");
  getOrCreateSheet("TROUBLESHOOTING");
}

function getOrCreateSheet(typeKey) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var name = SHEETS[typeKey];
  var headers = HEADERS[typeKey];
  var color = HEADER_COLORS[typeKey];
  var sheet = ss.getSheetByName(name);

  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);

    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange
      .setBackground(color)
      .setFontColor("#ffffff")
      .setFontWeight("bold")
      .setVerticalAlignment("middle")
      .setWrap(true);

    sheet.setRowHeight(1, 34);
    sheet.setFrozenRows(1);

    // Sembunyikan kolom terakhir (Raw JSON) agar tampilan sheet bersih bagi admin
    sheet.hideColumns(headers.length);

    // Atur lebar kolom default agar nyaman dibaca
    for (var c = 1; c < headers.length; c++) {
      sheet.setColumnWidth(c, c <= 5 ? 160 : 230);
    }
  }
  return sheet;
}

function getOrCreateSubfolder(parentFolder, folderName) {
  var it = parentFolder.getFoldersByName(folderName);
  if (it.hasNext()) return it.next();
  return parentFolder.createFolder(folderName);
}

function saveFilesToDrive(docs, reportId, kategori) {
  var urls = [];
  if (!DRIVE_FOLDER_ID || !docs || !docs.length) return urls;

  var rootFolder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  var subName = kategori === "Troubleshooting" ? "Troubleshooting" : "Maintenance";
  var targetFolder = getOrCreateSubfolder(rootFolder, subName);

  for (var i = 0; i < docs.length; i++) {
    var d = docs[i];
    if (d && d.dataUrl && d.dataUrl.indexOf("base64,") > -1) {
      try {
        var parts = d.dataUrl.split("base64,");
        var bytes = Utilities.base64Decode(parts[1]);
        var mime = d.type || "image/jpeg";
        var filename = reportId + "_" + (i + 1) + "_" + (d.name || "dok.jpg");
        var blob = Utilities.newBlob(bytes, mime, filename);
        var file = targetFolder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        urls.push(file.getUrl());
      } catch (err) {
        urls.push("");
      }
    } else {
      urls.push(d.url || "");
    }
  }
  return urls;
}

function idExistsInSheet(sheet, reportId) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(reportId)) return true;
  }
  return false;
}

function deleteIdFromSheet(sheet, reportId) {
  if (!sheet) return;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(reportId)) {
      sheet.deleteRow(i + 2);
    }
  }
}

function readJsonColumn(sheet, jsonColIndex) {
  var list = [];
  if (!sheet) return list;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return list;
  var data = sheet.getRange(2, jsonColIndex, lastRow - 1, 1).getValues();
  for (var i = data.length - 1; i >= 0; i--) {
    if (data[i][0]) {
      try {
        list.push(JSON.parse(data[i][0]));
      } catch (err) {}
    }
  }
  return list;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * GET endpoint:
 * - ?action=list                         -> semua laporan (dari Rekap_Semua)
 * - ?action=list&kategori=Maintenance    -> khusus dari tab Maintenance
 * - ?action=list&kategori=Troubleshooting-> khusus dari tab Troubleshooting
 */
function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var kategori = params.kategori || "";
    var reports = [];

    if (kategori === "Maintenance") {
      var mSheet = getOrCreateSheet("MAINTENANCE");
      reports = readJsonColumn(mSheet, HEADERS.MAINTENANCE.length);
    } else if (kategori === "Troubleshooting") {
      var tSheet = getOrCreateSheet("TROUBLESHOOTING");
      reports = readJsonColumn(tSheet, HEADERS.TROUBLESHOOTING.length);
    } else {
      var rekapSheet = getOrCreateSheet("REKAP");
      reports = readJsonColumn(rekapSheet, HEADERS.REKAP.length);

      // Fallback: jika Rekap_Semua kosong, gabungkan dari tab Maintenance & Troubleshooting
      if (reports.length === 0) {
        var ss = SpreadsheetApp.getActiveSpreadsheet();
        var ms = ss.getSheetByName(SHEETS.MAINTENANCE);
        var ts = ss.getSheetByName(SHEETS.TROUBLESHOOTING);
        reports = readJsonColumn(ms, HEADERS.MAINTENANCE.length).concat(
          readJsonColumn(ts, HEADERS.TROUBLESHOOTING.length)
        );
      }
    }

    return jsonResponse({
      status: "ok",
      sheets: SHEETS,
      reports: reports
    });
  } catch (err) {
    return jsonResponse({ status: "error", message: String(err) });
  }
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // Hapus data secara sinkron dari ketiga sheet
    if (payload.action === "delete" && payload.id) {
      deleteIdFromSheet(ss.getSheetByName(SHEETS.REKAP), payload.id);
      deleteIdFromSheet(ss.getSheetByName(SHEETS.MAINTENANCE), payload.id);
      deleteIdFromSheet(ss.getSheetByName(SHEETS.TROUBLESHOOTING), payload.id);
      return jsonResponse({ status: "ok", deletedId: payload.id });
    }

    var r = payload.report;
    if (!r) throw new Error("Data report kosong");

    var rekapSheet = getOrCreateSheet("REKAP");
    var isMaint = r.kategori === "Maintenance";
    var detailSheet = getOrCreateSheet(isMaint ? "MAINTENANCE" : "TROUBLESHOOTING");

    // Cegah duplikasi jika perangkat mengirim ulang (retry sync)
    if (idExistsInSheet(rekapSheet, r.id) && idExistsInSheet(detailSheet, r.id)) {
      return jsonResponse({ status: "ok", id: r.id, duplicateSkipped: true });
    }

    var docs = isMaint && r.maintenance
      ? (r.maintenance.dokumentasi || [])
      : (r.troubleshooting ? (r.troubleshooting.dokumentasi || []) : []);

    var fileUrls = saveFilesToDrive(docs, r.id, r.kategori);
    var cleanUrls = fileUrls.filter(Boolean).join("\n");

    // Ringankan base64 sebelum disimpan ke sel Raw JSON (batas sel Sheets: 50.000 karakter)
    var storedReport = JSON.parse(JSON.stringify(r));
    storedReport.syncStatus = "synced";
    var targetObj = isMaint ? storedReport.maintenance : storedReport.troubleshooting;

    if (targetObj && targetObj.dokumentasi) {
      for (var j = 0; j < targetObj.dokumentasi.length; j++) {
        if (fileUrls[j]) {
          targetObj.dokumentasi[j].url = fileUrls[j];
          targetObj.dokumentasi[j].dataUrl = "";
        } else if (
          targetObj.dokumentasi[j].dataUrl &&
          targetObj.dokumentasi[j].dataUrl.length > 15000
        ) {
          targetObj.dokumentasi[j].dataUrl = "";
        }
      }
    }
    if (storedReport.signature && storedReport.signature.length > 15000) {
      storedReport.signature = "";
    }

    var rawJsonStr = JSON.stringify(storedReport);
    var statusAkhir = isMaint
      ? (r.maintenance ? r.maintenance.kondisiUmum : "-")
      : (r.troubleshooting ? r.troubleshooting.statusAkhir : "-");

    var ringkasan = isMaint
      ? ((r.maintenance.jenisMaintenance || "-") + " | " + (r.maintenance.jumlahUnitCharger || "-"))
      : ((r.troubleshooting.modelTipeMesin || "-") + " | Error: " + (r.troubleshooting.kodeError || "-"));

    // 1) Simpan ke tab Rekap_Semua
    if (!idExistsInSheet(rekapSheet, storedReport.id)) {
      rekapSheet.appendRow([
        storedReport.id,
        storedReport.createdAt,
        storedReport.tanggalPekerjaan,
        storedReport.namaTeknisi,
        storedReport.lokasiSpklu,
        storedReport.kategori,
        statusAkhir,
        ringkasan,
        cleanUrls,
        rawJsonStr
      ]);
    }

    // 2) Simpan ke tab khusus (Maintenance atau Troubleshooting)
    if (!idExistsInSheet(detailSheet, storedReport.id)) {
      if (isMaint && r.maintenance) {
        var m = r.maintenance;
        detailSheet.appendRow([
          storedReport.id,
          storedReport.createdAt,
          storedReport.tanggalPekerjaan,
          storedReport.namaTeknisi,
          storedReport.lokasiSpklu,
          m.jenisMaintenance || "",
          m.jumlahUnitCharger || "",
          (m.checklistFisik || []).join("; "),
          (m.checklistInternal || []).join("; "),
          (m.checklistKelistrikan || []).join("; "),
          m.hasilPengukuranTegangan || "",
          m.kondisiUmum || "",
          m.penggantianKomponen || "Tidak ada",
          m.detailPekerjaan || "",
          cleanUrls,
          docs.length,
          rawJsonStr
        ]);
      } else if (!isMaint && r.troubleshooting) {
        var t = r.troubleshooting;
        detailSheet.appendRow([
          storedReport.id,
          storedReport.createdAt,
          storedReport.tanggalPekerjaan,
          storedReport.namaTeknisi,
          storedReport.lokasiSpklu,
          t.sumberLaporan || "",
          t.modelTipeMesin || "",
          t.serialNumber || "-",
          (t.kategoriPermasalahan || []).join("; "),
          t.kodeError || "",
          t.kronologiRootCause || "",
          t.tindakanPerbaikan || "",
          t.hasilTestCharging || "",
          t.statusAkhir || "",
          cleanUrls,
          docs.length,
          rawJsonStr
        ]);
      }
    }

    return jsonResponse({
      status: "ok",
      id: storedReport.id,
      savedToSheets: [SHEETS.REKAP, isMaint ? SHEETS.MAINTENANCE : SHEETS.TROUBLESHOOTING],
      fileUrls: fileUrls
    });
  } catch (err) {
    return jsonResponse({ status: "error", message: String(err) });
  }
}
