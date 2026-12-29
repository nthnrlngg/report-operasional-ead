/**
 * Layer Penyimpanan, Sinkronisasi Google Sheets, Kompresi Foto,
 * Generator Ringkasan WhatsApp, Cetak PDF, dan Ekspor CSV.
 */
window.EADStorage = (function () {
  const REPORTS_KEY = "ead_ops_reports_v2";
  const DRAFT_KEY = "ead_ops_draft_v2";
  const SEEDED_KEY = "ead_ops_seeded_v2";

  const SAMPLE_REPORTS = [
    {
      id: "EAD-20261228-M001",
      createdAt: "2026-12-28T10:15:00+07:00",
      syncStatus: "sample",
      tanggalPekerjaan: "2026-12-28",
      namaTeknisi: "Nathan",
      lokasiSpklu: "PLN UID Banten",
      kategori: "Maintenance",
      maintenance: {
        jenisMaintenance: "Rutin / Berkala",
        jumlahUnitCharger: "2 Unit (DC Fast Charger 60 kW & 120 kW)",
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
        hasilPengukuranTegangan:
          "L1-L2: 398V | L2-L3: 399V | L3-L1: 397V | L1-N: 229V | L2-N: 230V | L3-N: 228V | N-G: 0.4V",
        kondisiUmum: "Baik/Layak Pakai",
        penggantianKomponen: "Baut terminasi netral & pembersihan filter udara",
        detailPekerjaan:
          "Pembersihan filter debu, pengecekan putaran exhaust fan, pengencangan terminasi panel, serta uji standby OCPP normal.",
        dokumentasi: []
      },
      troubleshooting: null,
      signature: ""
    },
    {
      id: "EAD-20261224-T002",
      createdAt: "2026-12-24T14:40:00+07:00",
      syncStatus: "sample",
      tanggalPekerjaan: "2026-12-24",
      namaTeknisi: "Nathan & Tim O&M S2JB",
      lokasiSpklu: "ULP Rivai",
      kategori: "Troubleshooting",
      maintenance: null,
      troubleshooting: {
        sumberLaporan: "Laporan PLN / ICON+",
        modelTipeMesin: "Livoltek DC Fast Charger 120 kW",
        serialNumber: "LVT-120K-2025-0184",
        kategoriPermasalahan: [
          "Proteksi listrik trip (MCB / RCBO / MCCB / SPD) atau Emergency Stop aktif"
        ],
        kodeError: "AC Input Loss / MCCB Trip",
        kronologiRootCause:
          "Unit mati total saat beban pengisian. Hasil pengukuran menunjukkan drop tegangan pada sisi incoming-outgoing MCCB akibat kontak internal MCCB aus.",
        tindakanPerbaikan:
          "Isolasi daya (LOTO), penggantian MCCB 250A baru, pengencangan ulang kabel power 4x95 mm2, serta verifikasi tegangan 3-fasa dan koneksi OCPP.",
        hasilTestCharging: "Berhasil charging normal",
        statusAkhir: "Normal / Siap Beroperasi",
        dokumentasi: []
      },
      signature: ""
    },
    {
      id: "EAD-20261220-M003",
      createdAt: "2026-12-20T16:10:00+07:00",
      syncStatus: "sample",
      tanggalPekerjaan: "2026-12-20",
      namaTeknisi: "Tim Operasional EAD",
      lokasiSpklu: "SPKLU Center Sedayu",
      kategori: "Maintenance",
      maintenance: {
        jenisMaintenance: "Pengecekan / Inspeksi",
        jumlahUnitCharger: "1 Unit (DC Ultra-Fast 200 kW)",
        checklistFisik: [
          "Pembersihan kabinet",
          "Pemeriksaan seal / karet pintu",
          "Pemeriksaan selubung kabel DC",
          "Pemeriksaan tombol emergency stop"
        ],
        checklistInternal: [
          "Pembersihan debu internal kabinet",
          "Pembersihan filter udara",
          "Pengecekan putaran kipas pendingin"
        ],
        checklistKelistrikan: [
          "Pengukuran tegangan input 3-fasa (L1, L2, L3, N) & pengecekan titik panas (thermal) pada terminal",
          "Pengecekan fungsi MCCB / RCBO, MCB, dan Surge Protection Device (SPD)"
        ],
        hasilPengukuranTegangan:
          "L1-L2: 396V | L2-L3: 395V | L3-L1: 397V | N-G: 1.1V",
        kondisiUmum: "Perlu Perhatian (Warning)",
        penggantianKomponen: "Tidak ada",
        detailPekerjaan:
          "Filter udara sudah mulai jenuh debu dan karet pintu bagian bawah sedikit getas. Direkomendasikan penggantian filter & seal pintu pada kunjungan berikutnya.",
        dokumentasi: []
      },
      troubleshooting: null,
      signature: ""
    }
  ];

  function isApiConfigured() {
    return Boolean(window.EAD_CONFIG && window.EAD_CONFIG.apiUrl && window.EAD_CONFIG.apiUrl.trim());
  }

  function generateId(kategori) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const prefix = kategori === "Troubleshooting" ? "T" : "M";
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `EAD-${y}${m}${d}-${prefix}${rand}`;
  }

  function loadLocalReports() {
    try {
      const raw = localStorage.getItem(REPORTS_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
      if (!localStorage.getItem(SEEDED_KEY) && !isApiConfigured()) {
        localStorage.setItem(REPORTS_KEY, JSON.stringify(SAMPLE_REPORTS));
        localStorage.setItem(SEEDED_KEY, "1");
        return SAMPLE_REPORTS.slice();
      }
      return [];
    } catch (e) {
      console.error("Gagal membaca localStorage:", e);
      return [];
    }
  }

  function saveLocalReports(list) {
    try {
      localStorage.setItem(REPORTS_KEY, JSON.stringify(list));
      return true;
    } catch (e) {
      console.warn("Penyimpanan browser penuh, menyimpan versi ringan tanpa data gambar besar.");
      const slim = list.map((r) => stripHeavyData(r));
      try {
        localStorage.setItem(REPORTS_KEY, JSON.stringify(slim));
        return true;
      } catch (err) {
        console.error("Gagal menyimpan ke localStorage:", err);
        return false;
      }
    }
  }

  function stripHeavyData(report) {
    const clone = JSON.parse(JSON.stringify(report));
    if (clone.maintenance && Array.isArray(clone.maintenance.dokumentasi)) {
      clone.maintenance.dokumentasi = clone.maintenance.dokumentasi.map((f) => ({
        name: f.name,
        type: f.type,
        size: f.size,
        url: f.url || ""
      }));
    }
    if (clone.troubleshooting && Array.isArray(clone.troubleshooting.dokumentasi)) {
      clone.troubleshooting.dokumentasi = clone.troubleshooting.dokumentasi.map((f) => ({
        name: f.name,
        type: f.type,
        size: f.size,
        url: f.url || ""
      }));
    }
    return clone;
  }

  async function fetchReports() {
    const localList = loadLocalReports();
    if (!isApiConfigured()) {
      return { reports: localList, source: "local" };
    }
    try {
      const url = window.EAD_CONFIG.apiUrl.trim();
      const sep = url.includes("?") ? "&" : "?";
      const res = await fetch(`${url}${sep}action=list`, { method: "GET" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const json = await res.json();
      if (json && Array.isArray(json.reports)) {
        const pendingLocal = localList.filter((r) => r.syncStatus === "pending");
        const remoteIds = new Set(json.reports.map((r) => r.id));
        const merged = [
          ...pendingLocal.filter((r) => !remoteIds.has(r.id)),
          ...json.reports
        ];
        saveLocalReports(merged);
        return { reports: merged, source: "cloud" };
      }
      return { reports: localList, source: "local" };
    } catch (err) {
      console.warn("Gagal mengambil data cloud, menggunakan cache lokal:", err);
      return { reports: localList, source: "offline", error: err.message };
    }
  }

  async function submitReport(report) {
    const list = loadLocalReports();
    const record = Object.assign({}, report, {
      id: report.id || generateId(report.kategori),
      createdAt: report.createdAt || new Date().toISOString(),
      syncStatus: isApiConfigured() ? "pending" : "local"
    });

    if (isApiConfigured()) {
      try {
        const res = await fetch(window.EAD_CONFIG.apiUrl.trim(), {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "create", report: record })
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        if (data && data.status === "ok") {
          record.syncStatus = "synced";
          if (data.fileUrls && Array.isArray(data.fileUrls)) {
            const target =
              record.kategori === "Maintenance"
                ? record.maintenance
                : record.troubleshooting;
            if (target && Array.isArray(target.dokumentasi)) {
              target.dokumentasi.forEach((f, idx) => {
                if (data.fileUrls[idx]) f.url = data.fileUrls[idx];
              });
            }
          }
        }
      } catch (err) {
        console.warn("Gagal kirim ke server, disimpan ke antrean lokal:", err);
        record.syncStatus = "pending";
      }
    }

    list.unshift(record);
    saveLocalReports(list);
    return record;
  }

  async function syncPendingReports() {
    if (!isApiConfigured()) return { synced: 0, failed: 0 };
    const list = loadLocalReports();
    let synced = 0;
    let failed = 0;

    for (let i = 0; i < list.length; i++) {
      if (list[i].syncStatus === "pending") {
        try {
          const res = await fetch(window.EAD_CONFIG.apiUrl.trim(), {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "create", report: list[i] })
          });
          const data = await res.json();
          if (res.ok && data && data.status === "ok") {
            list[i].syncStatus = "synced";
            synced++;
          } else {
            failed++;
          }
        } catch (e) {
          failed++;
        }
      }
    }
    saveLocalReports(list);
    return { synced, failed };
  }

  async function deleteReport(id) {
    const list = loadLocalReports().filter((r) => r.id !== id);
    saveLocalReports(list);
    if (isApiConfigured()) {
      try {
        await fetch(window.EAD_CONFIG.apiUrl.trim(), {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "delete", id })
        });
      } catch (e) {
        console.warn("Gagal hapus di cloud:", e);
      }
    }
    return list;
  }

  function saveDraft(draftObj) {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftObj));
    } catch (e) {
      // Abaikan jika draft terlalu besar karena foto
    }
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function clearDraft() {
    localStorage.removeItem(DRAFT_KEY);
  }

  /**
   * Kompresi gambar di browser menggunakan HTML5 Canvas
   */
  function processFile(file) {
    return new Promise((resolve, reject) => {
      const isImage = file.type && file.type.startsWith("image/");
      if (!isImage) {
        // Video / file non-gambar: simpan metadata (plus dataUrl hanya jika <= 3 MB)
        if (file.size <= 3 * 1024 * 1024) {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              name: file.name,
              type: file.type || "application/octet-stream",
              size: file.size,
              dataUrl: reader.result
            });
          reader.onerror = reject;
          reader.readAsDataURL(file);
        } else {
          resolve({
            name: file.name,
            type: file.type || "video/mp4",
            size: file.size,
            dataUrl: ""
          });
        }
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1280;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL("image/jpeg", 0.72);
          resolve({
            name: file.name,
            type: "image/jpeg",
            size: Math.round((compressed.length * 3) / 4),
            dataUrl: compressed
          });
        };
        img.onerror = () =>
          resolve({
            name: file.name,
            type: file.type,
            size: file.size,
            dataUrl: e.target.result
          });
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function getStatusMeta(report) {
    const raw =
      report.kategori === "Maintenance"
        ? (report.maintenance && report.maintenance.kondisiUmum) || "-"
        : (report.troubleshooting && report.troubleshooting.statusAkhir) || "-";

    const lower = raw.toLowerCase();
    if (lower.includes("baik") || lower.includes("normal")) {
      return { label: raw, level: "good", badgeClass: "badge-green" };
    }
    if (lower.includes("warning") || lower.includes("perhatian") || lower.includes("terbatas")) {
      return { label: raw, level: "warning", badgeClass: "badge-amber" };
    }
    return { label: raw, level: "critical", badgeClass: "badge-red" };
  }

  function formatDateID(dateStr) {
    if (!dateStr) return "-";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    const months = [
      "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
      "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
    ];
    const mIdx = parseInt(parts[1], 10) - 1;
    return `${parts[2]} ${months[mIdx] || parts[1]} ${parts[0]}`;
  }

  function formatWhatsAppSummary(r) {
    const lines = [];
    lines.push(`*REPORT OPERASIONAL EAD*`);
    lines.push(`ID Laporan: ${r.id}`);
    lines.push(`Kategori: *${r.kategori}*`);
    lines.push(`Tanggal: ${formatDateID(r.tanggalPekerjaan)}`);
    lines.push(`Teknisi/Petugas: ${r.namaTeknisi}`);
    lines.push(`Lokasi SPKLU: ${r.lokasiSpklu}`);
    lines.push(`------------------------------`);

    if (r.kategori === "Maintenance" && r.maintenance) {
      const m = r.maintenance;
      lines.push(`Jenis Maintenance: ${m.jenisMaintenance}`);
      lines.push(`Jumlah Unit Charger: ${m.jumlahUnitCharger}`);
      lines.push(`Inspeksi Fisik & Eksterior: ${(m.checklistFisik || []).join(", ") || "-"}`);
      lines.push(`Inspeksi Internal & Pendingin: ${(m.checklistInternal || []).join(", ") || "-"}`);
      lines.push(`Inspeksi Kelistrikan: ${(m.checklistKelistrikan || []).join(", ") || "-"}`);
      lines.push(`Hasil Pengukuran Tegangan: ${m.hasilPengukuranTegangan}`);
      lines.push(`Kondisi Umum Perangkat: *${m.kondisiUmum}*`);
      lines.push(`Penggantian Komponen: ${m.penggantianKomponen || "Tidak ada"}`);
      lines.push(`Detail Pekerjaan / Catatan:\n${m.detailPekerjaan}`);
      lines.push(`Dokumentasi: ${(m.dokumentasi || []).length} file terlampir`);
    } else if (r.kategori === "Troubleshooting" && r.troubleshooting) {
      const t = r.troubleshooting;
      lines.push(`Sumber Laporan: ${t.sumberLaporan}`);
      lines.push(`Model & Tipe Mesin: ${t.modelTipeMesin}`);
      lines.push(`Serial Number: ${t.serialNumber || "-"}`);
      lines.push(`Kategori Permasalahan: ${(t.kategoriPermasalahan || []).join("; ") || "-"}`);
      lines.push(`Kode Error / Fault Code: ${t.kodeError}`);
      lines.push(`Kronologi & Root Cause:\n${t.kronologiRootCause}`);
      lines.push(`Tindakan Perbaikan:\n${t.tindakanPerbaikan}`);
      lines.push(`Hasil Test Charging: ${t.hasilTestCharging}`);
      lines.push(`Status Akhir: *${t.statusAkhir}*`);
      lines.push(`Dokumentasi: ${(t.dokumentasi || []).length} file terlampir`);
    }

    return lines.join("\n");
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function printReport(r) {
    const printEl = document.getElementById("printArea");
    if (!printEl) return;

    let rowsHtml = "";
    let docs = [];

    if (r.kategori === "Maintenance" && r.maintenance) {
      const m = r.maintenance;
      docs = m.dokumentasi || [];
      rowsHtml = `
        <tr><th>Jenis Maintenance</th><td>${escapeHtml(m.jenisMaintenance)}</td></tr>
        <tr><th>Jumlah Unit Charger</th><td>${escapeHtml(m.jumlahUnitCharger)}</td></tr>
        <tr><th>Checklist Inspeksi Fisik dan Eksterior</th><td>${(m.checklistFisik || []).map(x => "• " + escapeHtml(x)).join("<br>") || "-"}</td></tr>
        <tr><th>Checklist Inspeksi Internal Kabinet dan Sistem Pendingin</th><td>${(m.checklistInternal || []).map(x => "• " + escapeHtml(x)).join("<br>") || "-"}</td></tr>
        <tr><th>Checklist Inspeksi Kelistrikan</th><td>${(m.checklistKelistrikan || []).map(x => "• " + escapeHtml(x)).join("<br>") || "-"}</td></tr>
        <tr><th>Hasil Pengukuran Tegangan</th><td>${escapeHtml(m.hasilPengukuranTegangan)}</td></tr>
        <tr><th>Kondisi Umum Perangkat Saat Ini</th><td><strong>${escapeHtml(m.kondisiUmum)}</strong></td></tr>
        <tr><th>Penggantian Bahan Habis Pakai / Komponen</th><td>${escapeHtml(m.penggantianKomponen || "Tidak ada")}</td></tr>
        <tr><th>Detail Pekerjaan / Catatan</th><td>${escapeHtml(m.detailPekerjaan).replace(/\n/g, "<br>")}</td></tr>
      `;
    } else if (r.kategori === "Troubleshooting" && r.troubleshooting) {
      const t = r.troubleshooting;
      docs = t.dokumentasi || [];
      rowsHtml = `
        <tr><th>Sumber Laporan Gangguan</th><td>${escapeHtml(t.sumberLaporan)}</td></tr>
        <tr><th>Model dan Tipe Mesin</th><td>${escapeHtml(t.modelTipeMesin)}</td></tr>
        <tr><th>Serial Number</th><td>${escapeHtml(t.serialNumber || "-")}</td></tr>
        <tr><th>Kategori Permasalahan</th><td>${(t.kategoriPermasalahan || []).map(x => "• " + escapeHtml(x)).join("<br>") || "-"}</td></tr>
        <tr><th>Kode Error / Fault Code yang Muncul</th><td>${escapeHtml(t.kodeError)}</td></tr>
        <tr><th>Kronologi & Penyebab Masalah (Root Cause)</th><td>${escapeHtml(t.kronologiRootCause).replace(/\n/g, "<br>")}</td></tr>
        <tr><th>Tindakan Perbaikan yang Dilakukan</th><td>${escapeHtml(t.tindakanPerbaikan).replace(/\n/g, "<br>")}</td></tr>
        <tr><th>Hasil Uji Coba Pengisian (Test Charging)</th><td>${escapeHtml(t.hasilTestCharging)}</td></tr>
        <tr><th>Status Akhir</th><td><strong>${escapeHtml(t.statusAkhir)}</strong></td></tr>
      `;
    }

    const imageDocs = docs.filter((d) => d.dataUrl && d.type && d.type.startsWith("image/"));
    const otherDocs = docs.filter((d) => !d.dataUrl || !(d.type && d.type.startsWith("image/")));

    const photosHtml = imageDocs.length
      ? `<h4 style="margin:14px 0 6px;color:#0f2942;">Dokumentasi Foto</h4>
         <div class="print-photos">
           ${imageDocs
             .map(
               (d) =>
                 `<div class="print-photo-item"><img src="${d.dataUrl}" alt="${escapeHtml(d.name)}" /><div style="font-size:8pt;margin-top:4px;color:#475569;">${escapeHtml(d.name)}</div></div>`
             )
             .join("")}
         </div>`
      : "";

    const otherDocsHtml = otherDocs.length
      ? `<p style="font-size:9pt;margin-top:8px;"><strong>Lampiran Lainnya:</strong> ${otherDocs.map((d) => escapeHtml(d.name) + (d.url ? " (" + escapeHtml(d.url) + ")" : "")).join(", ")}</p>`
      : "";

    const sigHtml = r.signature
      ? `<div class="print-sig-box">
           <div class="print-sig-inner">
             <div style="font-size:8.5pt;color:#475569;">Tanda Tangan Teknisi / Petugas</div>
             <img src="${r.signature}" alt="Tanda Tangan" />
             <div style="font-size:9.5pt;font-weight:700;border-top:1px solid #94a3b8;padding-top:4px;">${escapeHtml(r.namaTeknisi)}</div>
           </div>
         </div>`
      : "";

    printEl.innerHTML = `
      <div class="print-header">
        <div>
          <h1 class="print-title">${escapeHtml(window.EAD_CONFIG.formTitle)}</h1>
          <p class="print-sub">${escapeHtml(window.EAD_CONFIG.companyName)} — Report ${escapeHtml(r.kategori)}</p>
        </div>
        <div class="print-meta">
          <div><strong>ID:</strong> ${escapeHtml(r.id)}</div>
          <div><strong>Tanggal Pekerjaan:</strong> ${escapeHtml(formatDateID(r.tanggalPekerjaan))}</div>
          <div><strong>Dicetak:</strong> ${escapeHtml(new Date().toLocaleString("id-ID"))}</div>
        </div>
      </div>

      <table class="print-table">
        <tr><th>Tanggal Pekerjaan</th><td>${escapeHtml(formatDateID(r.tanggalPekerjaan))}</td></tr>
        <tr><th>Nama Teknisi/Petugas</th><td>${escapeHtml(r.namaTeknisi)}</td></tr>
        <tr><th>Lokasi SPKLU</th><td>${escapeHtml(r.lokasiSpklu)}</td></tr>
        <tr><th>Kategori Laporan</th><td><strong>${escapeHtml(r.kategori)}</strong></td></tr>
        ${rowsHtml}
      </table>

      ${photosHtml}
      ${otherDocsHtml}
      ${sigHtml}
    `;

    window.print();
  }

  function exportCSV(reports, mode) {
    const csvCell = (val) => {
      const s = String(val == null ? "" : val).replace(/"/g, '""');
      return `"${s}"`;
    };

    const today = new Date().toISOString().slice(0, 10);
    let headers = [];
    let rows = [];
    let filename = `Report-Operasional-EAD-${today}.csv`;

    if (mode === "Maintenance") {
      filename = `Report-Maintenance-EAD-${today}.csv`;
      headers = [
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
        "Jumlah Dokumentasi"
      ];
      rows = reports.map((r) => {
        const m = r.maintenance || {};
        return [
          r.id,
          r.createdAt,
          r.tanggalPekerjaan,
          r.namaTeknisi,
          r.lokasiSpklu,
          m.jenisMaintenance || "",
          m.jumlahUnitCharger || "",
          (m.checklistFisik || []).join("; "),
          (m.checklistInternal || []).join("; "),
          (m.checklistKelistrikan || []).join("; "),
          m.hasilPengukuranTegangan || "",
          m.kondisiUmum || "",
          m.penggantianKomponen || "Tidak ada",
          m.detailPekerjaan || "",
          (m.dokumentasi || []).length
        ]
          .map(csvCell)
          .join(",");
      });
    } else if (mode === "Troubleshooting") {
      filename = `Report-Troubleshooting-EAD-${today}.csv`;
      headers = [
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
        "Jumlah Dokumentasi"
      ];
      rows = reports.map((r) => {
        const t = r.troubleshooting || {};
        return [
          r.id,
          r.createdAt,
          r.tanggalPekerjaan,
          r.namaTeknisi,
          r.lokasiSpklu,
          t.sumberLaporan || "",
          t.modelTipeMesin || "",
          t.serialNumber || "-",
          (t.kategoriPermasalahan || []).join("; "),
          t.kodeError || "",
          t.kronologiRootCause || "",
          t.tindakanPerbaikan || "",
          t.hasilTestCharging || "",
          t.statusAkhir || "",
          (t.dokumentasi || []).length
        ]
          .map(csvCell)
          .join(",");
      });
    } else {
      headers = [
        "ID Laporan",
        "Waktu Input",
        "Tanggal Pekerjaan",
        "Nama Teknisi/Petugas",
        "Lokasi SPKLU",
        "Maintenance/Troubleshooting",
        "Status/Kondisi Akhir",
        "Jenis Maintenance",
        "Jumlah Unit Charger",
        "Checklist Fisik & Eksterior",
        "Checklist Internal & Pendingin",
        "Checklist Kelistrikan",
        "Hasil Pengukuran Tegangan",
        "Penggantian Bahan Habis Pakai / Komponen",
        "Detail Pekerjaan / Catatan",
        "Sumber Laporan Gangguan",
        "Model dan Tipe Mesin",
        "Serial Number",
        "Kategori Permasalahan",
        "Kode Error / Fault Code",
        "Kronologi & Penyebab Masalah (Root Cause)",
        "Tindakan Perbaikan yang Dilakukan",
        "Hasil Uji Coba Pengisian (Test Charging)",
        "Jumlah Dokumentasi"
      ];
      rows = reports.map((r) => {
        const m = r.maintenance || {};
        const t = r.troubleshooting || {};
        const status = getStatusMeta(r).label;
        const docCount =
          r.kategori === "Maintenance"
            ? (m.dokumentasi || []).length
            : (t.dokumentasi || []).length;

        return [
          r.id,
          r.createdAt,
          r.tanggalPekerjaan,
          r.namaTeknisi,
          r.lokasiSpklu,
          r.kategori,
          status,
          m.jenisMaintenance || "",
          m.jumlahUnitCharger || "",
          (m.checklistFisik || []).join("; "),
          (m.checklistInternal || []).join("; "),
          (m.checklistKelistrikan || []).join("; "),
          m.hasilPengukuranTegangan || "",
          m.penggantianKomponen || "",
          m.detailPekerjaan || "",
          t.sumberLaporan || "",
          t.modelTipeMesin || "",
          t.serialNumber || "",
          (t.kategoriPermasalahan || []).join("; "),
          t.kodeError || "",
          t.kronologiRootCause || "",
          t.tindakanPerbaikan || "",
          t.hasilTestCharging || "",
          docCount
        ]
          .map(csvCell)
          .join(",");
      });
    }

    const csvContent = "\uFEFF" + [headers.map(csvCell).join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function showToast(message) {
    let el = document.getElementById("appToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "appToast";
      el.className = "toast no-print";
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  return {
    isApiConfigured,
    fetchReports,
    submitReport,
    syncPendingReports,
    deleteReport,
    saveDraft,
    loadDraft,
    clearDraft,
    processFile,
    getStatusMeta,
    formatDateID,
    formatWhatsAppSummary,
    escapeHtml,
    printReport,
    exportCSV,
    showToast
  };
})();
