/**
 * Logika Halaman Riwayat & Dashboard Operasional (dashboard.html)
 * Terpisah 100% dari Halaman Input Laporan (index.html)
 */
(function () {
  const cfg = window.EAD_CONFIG;
  const store = window.EADStorage;
  const PIN_SESSION_KEY = "ead_dash_unlocked";

  let allReports = [];
  let filteredReports = [];
  let activeDetailReport = null;
  let pendingDeleteId = null;

  function $(id) {
    return document.getElementById(id);
  }

  /* ---------- PIN Protection (Optional via config.js) ---------- */
  function initPinGate() {
    if (!cfg.dashboardPinEnabled) {
      $("pinOverlay").classList.add("hidden");
      $("btnLockDash").classList.add("hidden");
      return;
    }
    $("btnLockDash").classList.remove("hidden");
    if (sessionStorage.getItem(PIN_SESSION_KEY) === "1") {
      $("pinOverlay").classList.add("hidden");
    } else {
      $("pinOverlay").classList.remove("hidden");
    }

    const tryUnlock = () => {
      if ($("pinInput").value === cfg.dashboardPin) {
        sessionStorage.setItem(PIN_SESSION_KEY, "1");
        $("pinOverlay").classList.add("hidden");
        $("pinError").style.display = "none";
        $("pinInput").value = "";
      } else {
        $("pinError").style.display = "block";
      }
    };

    $("btnUnlockPin").addEventListener("click", tryUnlock);
    $("pinInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") tryUnlock();
    });
    $("btnLockDash").addEventListener("click", () => {
      sessionStorage.removeItem(PIN_SESSION_KEY);
      $("pinOverlay").classList.remove("hidden");
      $("pinInput").focus();
    });
  }

  async function loadData(showFeedback) {
    const res = await store.fetchReports();
    allReports = res.reports || [];

    const dot = $("dashModeDot");
    const txt = $("dashModeText");
    if (res.source === "cloud") {
      dot.className = "mode-dot";
      txt.textContent = "Google Sheets Live";
    } else if (res.source === "offline") {
      dot.className = "mode-dot local";
      txt.textContent = "Offline (Cache Lokal)";
    } else {
      dot.className = "mode-dot local";
      txt.textContent = "Mode Lokal";
    }

    const pendingCount = allReports.filter((r) => r.syncStatus === "pending").length;
    if (pendingCount > 0 && store.isApiConfigured()) {
      $("pendingBanner").classList.remove("hidden");
      $("pendingText").textContent = `${pendingCount} laporan belum tersinkron ke Google Sheets.`;
    } else {
      $("pendingBanner").classList.add("hidden");
    }

    applyFilters();
    if (showFeedback) store.showToast("Data dashboard diperbarui.");
  }

  function applyFilters() {
    const q = $("searchInput").value.trim().toLowerCase();
    const cat = $("filterKategori").value;
    const st = $("filterStatus").value;
    const from = $("filterDateFrom").value;
    const to = $("filterDateTo").value;

    filteredReports = allReports.filter((r) => {
      if (cat !== "all" && r.kategori !== cat) return false;
      const meta = store.getStatusMeta(r);
      if (st !== "all" && meta.level !== st) return false;
      if (from && r.tanggalPekerjaan < from) return false;
      if (to && r.tanggalPekerjaan > to) return false;

      if (q) {
        const hay = [
          r.id,
          r.lokasiSpklu,
          r.namaTeknisi,
          r.kategori,
          meta.label,
          r.maintenance && r.maintenance.jenisMaintenance,
          r.maintenance && r.maintenance.jumlahUnitCharger,
          r.maintenance && r.maintenance.detailPekerjaan,
          r.troubleshooting && r.troubleshooting.modelTipeMesin,
          r.troubleshooting && r.troubleshooting.serialNumber,
          r.troubleshooting && r.troubleshooting.kodeError,
          r.troubleshooting && r.troubleshooting.kronologiRootCause
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filteredReports.sort((a, b) =>
      (b.tanggalPekerjaan || "").localeCompare(a.tanggalPekerjaan || "") ||
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );

    renderKPIs();
    renderList();
  }

  function renderKPIs() {
    const list = filteredReports;
    const total = list.length;
    const maint = list.filter((r) => r.kategori === "Maintenance").length;
    const trouble = list.filter((r) => r.kategori === "Troubleshooting").length;

    let good = 0;
    let warn = 0;
    let crit = 0;
    list.forEach((r) => {
      const lv = store.getStatusMeta(r).level;
      if (lv === "good") good++;
      else if (lv === "warning") warn++;
      else crit++;
    });

    $("kpiTotal").textContent = total;
    $("kpiFilteredSub").textContent =
      total === allReports.length
        ? "Menampilkan seluruh laporan"
        : `Dari total ${allReports.length} laporan`;
    $("kpiMaint").textContent = maint;
    $("kpiTrouble").textContent = trouble;
    $("kpiAttention").textContent = warn + crit;

    const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
    $("barMaint").style.width = `${pct(maint)}%`;
    $("barTrouble").style.width = `${pct(trouble)}%`;
    $("legendCategory").innerHTML = `
      <span><span class="legend-dot" style="background:#0d9488;"></span>Maintenance: <strong>${maint}</strong> (${pct(maint)}%)</span>
      <span><span class="legend-dot" style="background:#d97706;"></span>Troubleshooting: <strong>${trouble}</strong> (${pct(trouble)}%)</span>
    `;

    $("barGood").style.width = `${pct(good)}%`;
    $("barWarn").style.width = `${pct(warn)}%`;
    $("barCrit").style.width = `${pct(crit)}%`;
    $("legendStatus").innerHTML = `
      <span><span class="legend-dot" style="background:#16a34a;"></span>Normal/Baik: <strong>${good}</strong></span>
      <span><span class="legend-dot" style="background:#f59e0b;"></span>Warning/Terbatas: <strong>${warn}</strong></span>
      <span><span class="legend-dot" style="background:#dc2626;"></span>Rusak/OOS: <strong>${crit}</strong></span>
    `;
  }

  function getBriefSummary(r) {
    if (r.kategori === "Maintenance" && r.maintenance) {
      return `${r.maintenance.jenisMaintenance} • ${r.maintenance.jumlahUnitCharger}`;
    }
    if (r.kategori === "Troubleshooting" && r.troubleshooting) {
      return `${r.troubleshooting.modelTipeMesin} • Error: ${r.troubleshooting.kodeError}`;
    }
    return "-";
  }

  function renderList() {
    const esc = store.escapeHtml;
    $("tableCountBadge").textContent = `${filteredReports.length} laporan`;

    const isEmpty = filteredReports.length === 0;
    $("emptyState").classList.toggle("hidden", !isEmpty);
    $("desktopTableWrap").style.display = isEmpty ? "none" : "";
    $("mobileCardsWrap").style.display = isEmpty ? "none" : "";
    if (isEmpty) return;

    $("reportsTableBody").innerHTML = filteredReports
      .map((r) => {
        const st = store.getStatusMeta(r);
        const catBadge =
          r.kategori === "Maintenance"
            ? `<span class="badge badge-blue">Maintenance</span>`
            : `<span class="badge badge-amber">Troubleshooting</span>`;
        const syncBadge =
          r.syncStatus === "pending"
            ? `<span class="badge badge-slate" style="margin-top:4px;">Pending Sync</span>`
            : "";

        return `
          <tr>
            <td style="white-space:nowrap;">
              <strong>${esc(store.formatDateID(r.tanggalPekerjaan))}</strong>
              <div style="font-size:0.75rem;color:#64748b;font-family:monospace;">${esc(r.id)}</div>
              ${syncBadge}
            </td>
            <td><strong>${esc(r.lokasiSpklu)}</strong></td>
            <td>${esc(r.namaTeknisi)}</td>
            <td>${catBadge}</td>
            <td style="max-width:260px;color:#334155;">${esc(getBriefSummary(r))}</td>
            <td><span class="badge ${st.badgeClass}">${esc(st.label)}</span></td>
            <td style="text-align:right;white-space:nowrap;">
              <button type="button" class="btn btn-outline btn-sm" data-act="detail" data-id="${esc(r.id)}">Detail</button>
              <button type="button" class="btn btn-outline btn-sm" data-act="wa" data-id="${esc(r.id)}">WA</button>
              <button type="button" class="btn btn-outline btn-sm" data-act="pdf" data-id="${esc(r.id)}">PDF</button>
              <button type="button" class="btn btn-outline btn-sm" style="color:#dc2626;" data-act="delete" data-id="${esc(r.id)}">Hapus</button>
            </td>
          </tr>
        `;
      })
      .join("");

    $("mobileCardsWrap").innerHTML = filteredReports
      .map((r) => {
        const st = store.getStatusMeta(r);
        const catBadge =
          r.kategori === "Maintenance"
            ? `<span class="badge badge-blue">Maintenance</span>`
            : `<span class="badge badge-amber">Troubleshooting</span>`;
        return `
          <div class="report-mobile-card">
            <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;margin-bottom:8px;">
              <div>
                <div style="font-weight:800;color:#0f2942;">${esc(r.lokasiSpklu)}</div>
                <div style="font-size:0.78rem;color:#64748b;">${esc(store.formatDateID(r.tanggalPekerjaan))} • ${esc(r.namaTeknisi)}</div>
              </div>
              ${catBadge}
            </div>
            <div style="font-size:0.84rem;color:#334155;margin-bottom:8px;">${esc(getBriefSummary(r))}</div>
            <div style="margin-bottom:10px;"><span class="badge ${st.badgeClass}">${esc(st.label)}</span></div>
            <div class="btn-group">
              <button type="button" class="btn btn-primary btn-sm" data-act="detail" data-id="${esc(r.id)}">Detail</button>
              <button type="button" class="btn btn-teal btn-sm" data-act="wa" data-id="${esc(r.id)}">Salin WA</button>
              <button type="button" class="btn btn-outline btn-sm" data-act="pdf" data-id="${esc(r.id)}">PDF</button>
              <button type="button" class="btn btn-outline btn-sm" style="color:#dc2626;" data-act="delete" data-id="${esc(r.id)}">Hapus</button>
            </div>
          </div>
        `;
      })
      .join("");

    document.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => handleRowAction(btn.dataset.act, btn.dataset.id));
    });
  }

  async function copyWA(report) {
    const txt = store.formatWhatsAppSummary(report);
    try {
      await navigator.clipboard.writeText(txt);
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    store.showToast("Ringkasan WhatsApp disalin!");
  }

  function openDetailModal(r) {
    activeDetailReport = r;
    const esc = store.escapeHtml;
    const st = store.getStatusMeta(r);
    const row = (k, v) =>
      `<div class="review-row"><div class="review-key">${esc(k)}</div><div class="review-val">${v}</div></div>`;
    const listHtml = (arr) =>
      arr && arr.length ? `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "-";

    let detailRows = "";
    let docs = [];

    if (r.kategori === "Maintenance" && r.maintenance) {
      const m = r.maintenance;
      docs = m.dokumentasi || [];
      detailRows =
        row("Jenis Maintenance", esc(m.jenisMaintenance)) +
        row("Jumlah Unit Charger", esc(m.jumlahUnitCharger)) +
        row("Inspeksi Fisik & Eksterior", listHtml(m.checklistFisik)) +
        row("Inspeksi Internal & Pendingin", listHtml(m.checklistInternal)) +
        row("Inspeksi Kelistrikan", listHtml(m.checklistKelistrikan)) +
        row("Hasil Pengukuran Tegangan", esc(m.hasilPengukuranTegangan)) +
        row("Kondisi Umum Perangkat", `<span class="badge ${st.badgeClass}">${esc(m.kondisiUmum)}</span>`) +
        row("Penggantian Komponen", esc(m.penggantianKomponen || "Tidak ada")) +
        row("Detail Pekerjaan / Catatan", esc(m.detailPekerjaan));
    } else if (r.kategori === "Troubleshooting" && r.troubleshooting) {
      const t = r.troubleshooting;
      docs = t.dokumentasi || [];
      detailRows =
        row("Sumber Laporan Gangguan", esc(t.sumberLaporan)) +
        row("Model dan Tipe Mesin", esc(t.modelTipeMesin)) +
        row("Serial Number", esc(t.serialNumber || "-")) +
        row("Kategori Permasalahan", listHtml(t.kategoriPermasalahan)) +
        row("Kode Error / Fault Code", esc(t.kodeError)) +
        row("Kronologi & Root Cause", esc(t.kronologiRootCause)) +
        row("Tindakan Perbaikan", esc(t.tindakanPerbaikan)) +
        row("Hasil Test Charging", esc(t.hasilTestCharging)) +
        row("Status Akhir", `<span class="badge ${st.badgeClass}">${esc(t.statusAkhir)}</span>`);
    }

    const docsHtml = docs.length
      ? `<div class="file-preview-grid">${docs
          .map((d) => {
            const isImg = d.dataUrl && d.type && d.type.startsWith("image/");
            const link = d.url
              ? `<a href="${esc(d.url)}" target="_blank" rel="noopener" style="color:#0d9488;font-weight:700;">Buka Drive</a>`
              : "";
            return `<div class="file-thumb">
              ${isImg ? `<img src="${d.dataUrl}" alt="${esc(d.name)}" />` : `<div class="file-thumb-generic"><strong>FILE</strong>${link}</div>`}
              <div class="file-thumb-name" title="${esc(d.name)}">${esc(d.name)}</div>
            </div>`;
          })
          .join("")}</div>`
      : "Tidak ada dokumentasi terlampir";

    const sigHtml = r.signature
      ? row("Tanda Tangan", `<img src="${r.signature}" alt="TTD" style="max-height:70px;border:1px solid #e2e8f0;border-radius:6px;background:#fff;padding:4px;" />`)
      : "";

    $("detailModalTitle").textContent = `${r.kategori} — ${r.lokasiSpklu} (${r.id})`;
    $("detailModalBody").innerHTML = `
      <div class="review-section">
        ${row("ID Laporan", `<code>${esc(r.id)}</code>`)}
        ${row("Tanggal Pekerjaan", esc(store.formatDateID(r.tanggalPekerjaan)))}
        ${row("Nama Teknisi/Petugas", esc(r.namaTeknisi))}
        ${row("Lokasi SPKLU", esc(r.lokasiSpklu))}
        ${row("Kategori", `<strong>${esc(r.kategori)}</strong>`)}
      </div>
      <div class="review-section" style="margin-bottom:0;">
        ${detailRows}
        ${row("Dokumentasi (" + docs.length + " file)", docsHtml)}
        ${sigHtml}
      </div>
    `;

    $("detailModal").classList.add("open");
  }

  function handleRowAction(act, id) {
    const r = allReports.find((x) => x.id === id);
    if (!r) return;
    if (act === "detail") openDetailModal(r);
    else if (act === "wa") copyWA(r);
    else if (act === "pdf") store.printReport(r);
    else if (act === "delete") {
      pendingDeleteId = id;
      $("deleteTargetId").textContent = `${r.id} (${r.lokasiSpklu})`;
      $("deleteModal").classList.add("open");
    }
  }

  function bindEvents() {
    ["searchInput", "filterKategori", "filterStatus", "filterDateFrom", "filterDateTo"].forEach(
      (id) => {
        $(id).addEventListener("input", applyFilters);
        $(id).addEventListener("change", applyFilters);
      }
    );

    $("btnResetFilter").addEventListener("click", () => {
      $("searchInput").value = "";
      $("filterKategori").value = "all";
      $("filterStatus").value = "all";
      $("filterDateFrom").value = "";
      $("filterDateTo").value = "";
      applyFilters();
    });

    $("btnRefresh").addEventListener("click", () => loadData(true));
    $("btnExportCSV").addEventListener("click", () => {
      if (!filteredReports.length) {
        store.showToast("Tidak ada data untuk diekspor.");
        return;
      }
      const activeCat = $("filterKategori").value;
      store.exportCSV(filteredReports, activeCat);
      store.showToast(
        activeCat === "all"
          ? "CSV Rekap Semua berhasil diunduh."
          : `CSV khusus ${activeCat} berhasil diunduh.`
      );
    });

    $("btnSyncNow").addEventListener("click", async () => {
      $("btnSyncNow").disabled = true;
      $("btnSyncNow").textContent = "Menyinkronkan...";
      const result = await store.syncPendingReports();
      $("btnSyncNow").disabled = false;
      $("btnSyncNow").textContent = "Sinkronkan Sekarang";
      store.showToast(`Sinkronisasi selesai: ${result.synced} berhasil, ${result.failed} gagal.`);
      loadData(false);
    });

    const closeDetail = () => $("detailModal").classList.remove("open");
    $("btnCloseDetail").addEventListener("click", closeDetail);
    $("btnModalCloseFooter").addEventListener("click", closeDetail);
    $("detailModal").addEventListener("click", (e) => {
      if (e.target === $("detailModal")) closeDetail();
    });
    $("btnModalWA").addEventListener("click", () => {
      if (activeDetailReport) copyWA(activeDetailReport);
    });
    $("btnModalPrint").addEventListener("click", () => {
      if (activeDetailReport) store.printReport(activeDetailReport);
    });

    const closeDelete = () => {
      pendingDeleteId = null;
      $("deleteModal").classList.remove("open");
    };
    $("btnCloseDelete").addEventListener("click", closeDelete);
    $("btnCancelDelete").addEventListener("click", closeDelete);
    $("btnConfirmDelete").addEventListener("click", async () => {
      if (!pendingDeleteId) return;
      allReports = await store.deleteReport(pendingDeleteId);
      closeDelete();
      applyFilters();
      store.showToast("Laporan berhasil dihapus.");
    });
  }

  initPinGate();
  bindEvents();
  loadData(false);
})();
