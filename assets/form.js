/**
 * Logika Halaman Input Laporan (index.html)
 * Terpisah 100% dari Halaman Riwayat & Dashboard (dashboard.html)
 */
(function () {
  const cfg = window.EAD_CONFIG;
  const store = window.EADStorage;

  const state = {
    step: 1,
    tanggalPekerjaan: new Date().toISOString().slice(0, 10),
    namaTeknisi: "",
    lokasiSpklu: "",
    kategori: "",
    maintenance: {
      jenisMaintenance: "",
      jumlahUnitCharger: "",
      checklistFisik: [],
      checklistInternal: [],
      checklistKelistrikan: [],
      hasilPengukuranTegangan: "",
      kondisiUmum: "",
      penggantianKomponen: "",
      detailPekerjaan: "",
      dokumentasi: []
    },
    troubleshooting: {
      sumberLaporan: "",
      modelTipeMesin: "",
      serialNumber: "",
      kategoriPermasalahan: [],
      kodeError: "",
      kronologiRootCause: "",
      tindakanPerbaikan: "",
      hasilTestCharging: "",
      statusAkhir: "",
      dokumentasi: []
    },
    signature: "",
    submittedReport: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function initModeBadge() {
    const isCloud = store.isApiConfigured();
    $("modeDot").className = "mode-dot" + (isCloud ? "" : " local");
    $("modeText").textContent = isCloud ? "Terhubung ke Cloud" : "Mode Lokal";
  }

  function initSiteSuggestions() {
    const dl = $("siteSuggestionsList");
    dl.innerHTML = (cfg.siteSuggestions || [])
      .map((s) => `<option value="${store.escapeHtml(s)}"></option>`)
      .join("");
  }

  function renderRadioOptions(containerId, name, items, currentValue, onChange) {
    const el = $(containerId);
    el.innerHTML = items
      .map((item) => {
        const checked = currentValue === item;
        return `
          <label class="option-card ${checked ? "selected" : ""}">
            <input type="radio" name="${name}" value="${store.escapeHtml(item)}" ${checked ? "checked" : ""} />
            <span class="option-text">${store.escapeHtml(item)}</span>
          </label>
        `;
      })
      .join("");

    el.querySelectorAll('input[type="radio"]').forEach((inp) => {
      inp.addEventListener("change", () => {
        onChange(inp.value);
        el.querySelectorAll(".option-card").forEach((c) => c.classList.remove("selected"));
        inp.closest(".option-card").classList.add("selected");
        persistDraft();
      });
    });
  }

  function renderCheckboxOptions(containerId, name, items, selectedList, onChange) {
    const el = $(containerId);
    el.innerHTML = items
      .map((item) => {
        const checked = selectedList.includes(item);
        return `
          <label class="option-card ${checked ? "selected" : ""}">
            <input type="checkbox" name="${name}" value="${store.escapeHtml(item)}" ${checked ? "checked" : ""} />
            <span class="option-text">${store.escapeHtml(item)}</span>
          </label>
        `;
      })
      .join("");

    el.querySelectorAll('input[type="checkbox"]').forEach((inp) => {
      inp.addEventListener("change", () => {
        const checkedVals = Array.from(el.querySelectorAll('input[type="checkbox"]:checked')).map(
          (x) => x.value
        );
        onChange(checkedVals);
        inp.closest(".option-card").classList.toggle("selected", inp.checked);
        persistDraft();
      });
    });
  }

  function buildDynamicFields() {
    const ms = cfg.schema.maintenance;
    const ts = cfg.schema.troubleshooting;

    renderRadioOptions(
      "opt-jenisMaintenance",
      "jenisMaintenance",
      ms.jenisMaintenance,
      state.maintenance.jenisMaintenance,
      (v) => {
        state.maintenance.jenisMaintenance = v;
        clearError("fg-jenisMaintenance");
      }
    );

    renderCheckboxOptions(
      "opt-checklistFisik",
      "checklistFisik",
      ms.checklistFisik,
      state.maintenance.checklistFisik,
      (vals) => {
        state.maintenance.checklistFisik = vals;
        clearError("fg-checklistFisik");
      }
    );

    renderCheckboxOptions(
      "opt-checklistInternal",
      "checklistInternal",
      ms.checklistInternal,
      state.maintenance.checklistInternal,
      (vals) => {
        state.maintenance.checklistInternal = vals;
        clearError("fg-checklistInternal");
      }
    );

    renderCheckboxOptions(
      "opt-checklistKelistrikan",
      "checklistKelistrikan",
      ms.checklistKelistrikan,
      state.maintenance.checklistKelistrikan,
      (vals) => {
        state.maintenance.checklistKelistrikan = vals;
        clearError("fg-checklistKelistrikan");
      }
    );

    renderRadioOptions(
      "opt-kondisiUmum",
      "kondisiUmum",
      ms.kondisiUmum,
      state.maintenance.kondisiUmum,
      (v) => {
        state.maintenance.kondisiUmum = v;
        clearError("fg-kondisiUmum");
      }
    );

    renderRadioOptions(
      "opt-sumberLaporan",
      "sumberLaporan",
      ts.sumberLaporan,
      state.troubleshooting.sumberLaporan,
      (v) => {
        state.troubleshooting.sumberLaporan = v;
        clearError("fg-sumberLaporan");
      }
    );

    renderCheckboxOptions(
      "opt-kategoriPermasalahan",
      "kategoriPermasalahan",
      ts.kategoriPermasalahan,
      state.troubleshooting.kategoriPermasalahan,
      (vals) => {
        state.troubleshooting.kategoriPermasalahan = vals;
        clearError("fg-kategoriPermasalahan");
      }
    );

    renderRadioOptions(
      "opt-hasilTestCharging",
      "hasilTestCharging",
      ts.hasilTestCharging,
      state.troubleshooting.hasilTestCharging,
      (v) => {
        state.troubleshooting.hasilTestCharging = v;
        clearError("fg-hasilTestCharging");
      }
    );

    renderRadioOptions(
      "opt-statusAkhir",
      "statusAkhir",
      ts.statusAkhir,
      state.troubleshooting.statusAkhir,
      (v) => {
        state.troubleshooting.statusAkhir = v;
        clearError("fg-statusAkhir");
      }
    );
  }

  function syncInputsFromState() {
    $("tanggalPekerjaan").value = state.tanggalPekerjaan;
    $("namaTeknisi").value = state.namaTeknisi;
    $("lokasiSpklu").value = state.lokasiSpklu;
    updateCategoryCards();

    $("jumlahUnitCharger").value = state.maintenance.jumlahUnitCharger;
    $("hasilPengukuranTegangan").value = state.maintenance.hasilPengukuranTegangan;
    $("penggantianKomponen").value = state.maintenance.penggantianKomponen;
    $("detailPekerjaan").value = state.maintenance.detailPekerjaan;

    $("modelTipeMesin").value = state.troubleshooting.modelTipeMesin;
    $("serialNumber").value = state.troubleshooting.serialNumber;
    $("kodeError").value = state.troubleshooting.kodeError;
    $("kronologiRootCause").value = state.troubleshooting.kronologiRootCause;
    $("tindakanPerbaikan").value = state.troubleshooting.tindakanPerbaikan;

    buildDynamicFields();
    renderFilePreviews("maintenance");
    renderFilePreviews("troubleshooting");
  }

  function updateCategoryCards() {
    const cm = $("cardCatMaintenance");
    const ct = $("cardCatTroubleshooting");
    cm.classList.remove("selected-maint");
    ct.classList.remove("selected-trouble");
    if (state.kategori === "Maintenance") {
      cm.classList.add("selected-maint");
      $("step2Label").textContent = "Report Maintenance";
    } else if (state.kategori === "Troubleshooting") {
      ct.classList.add("selected-trouble");
      $("step2Label").textContent = "Report Troubleshooting";
    } else {
      $("step2Label").textContent = "Detail Laporan";
    }
  }

  function persistDraft() {
    store.saveDraft({
      tanggalPekerjaan: state.tanggalPekerjaan,
      namaTeknisi: state.namaTeknisi,
      lokasiSpklu: state.lokasiSpklu,
      kategori: state.kategori,
      maintenance: state.maintenance,
      troubleshooting: state.troubleshooting
    });
  }

  function setError(groupId, hasErr) {
    const el = $(groupId);
    if (el) el.classList.toggle("has-error", Boolean(hasErr));
  }

  function clearError(groupId) {
    setError(groupId, false);
  }

  function scrollToFirstError() {
    const first = document.querySelector(".field-group.has-error");
    if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function validateStep1() {
    let valid = true;
    const checks = [
      ["fg-tanggalPekerjaan", !state.tanggalPekerjaan],
      ["fg-namaTeknisi", !state.namaTeknisi.trim()],
      ["fg-lokasiSpklu", !state.lokasiSpklu.trim()],
      ["fg-kategori", !state.kategori]
    ];
    checks.forEach(([id, err]) => {
      setError(id, err);
      if (err) valid = false;
    });
    if (!valid) scrollToFirstError();
    return valid;
  }

  function validateStep2Maintenance() {
    const m = state.maintenance;
    let valid = true;
    const checks = [
      ["fg-jenisMaintenance", !m.jenisMaintenance],
      ["fg-jumlahUnitCharger", !m.jumlahUnitCharger.trim()],
      ["fg-checklistFisik", m.checklistFisik.length === 0],
      ["fg-checklistInternal", m.checklistInternal.length === 0],
      ["fg-checklistKelistrikan", m.checklistKelistrikan.length === 0],
      ["fg-hasilPengukuranTegangan", !m.hasilPengukuranTegangan.trim()],
      ["fg-kondisiUmum", !m.kondisiUmum],
      ["fg-detailPekerjaan", !m.detailPekerjaan.trim()],
      ["fg-maintDocs", m.dokumentasi.length === 0]
    ];
    checks.forEach(([id, err]) => {
      setError(id, err);
      if (err) valid = false;
    });
    if (!valid) scrollToFirstError();
    return valid;
  }

  function validateStep2Troubleshooting() {
    const t = state.troubleshooting;
    let valid = true;
    const checks = [
      ["fg-sumberLaporan", !t.sumberLaporan],
      ["fg-modelTipeMesin", !t.modelTipeMesin.trim()],
      ["fg-kategoriPermasalahan", t.kategoriPermasalahan.length === 0],
      ["fg-kodeError", !t.kodeError.trim()],
      ["fg-kronologiRootCause", !t.kronologiRootCause.trim()],
      ["fg-tindakanPerbaikan", !t.tindakanPerbaikan.trim()],
      ["fg-hasilTestCharging", !t.hasilTestCharging],
      ["fg-statusAkhir", !t.statusAkhir]
    ];
    checks.forEach(([id, err]) => {
      setError(id, err);
      if (err) valid = false;
    });
    if (!valid) scrollToFirstError();
    return valid;
  }

  function goToStep(stepNum) {
    state.step = stepNum;
    $("step1Section").classList.toggle("hidden", stepNum !== 1);
    $("step2Maintenance").classList.toggle("hidden", !(stepNum === 2 && state.kategori === "Maintenance"));
    $("step2Troubleshooting").classList.toggle("hidden", !(stepNum === 2 && state.kategori === "Troubleshooting"));
    $("step3Review").classList.toggle("hidden", stepNum !== 3);
    $("successSection").classList.toggle("hidden", stepNum !== 4);
    $("wizardStepper").classList.toggle("hidden", stepNum === 4);

    document.querySelectorAll(".step-item").forEach((el) => {
      const s = parseInt(el.dataset.step, 10);
      el.classList.toggle("active", s === stepNum);
      el.classList.toggle("done", s < stepNum);
    });

    if (stepNum === 3) {
      renderReview();
      resizeSignatureCanvas();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderFilePreviews(kind) {
    const isMaint = kind === "maintenance";
    const docs = isMaint ? state.maintenance.dokumentasi : state.troubleshooting.dokumentasi;
    const maxFiles = isMaint ? cfg.schema.maintenance.maxFiles : cfg.schema.troubleshooting.maxFiles;
    const previewEl = $(isMaint ? "maintDocsPreview" : "troubleDocsPreview");
    const counterEl = $(isMaint ? "maintDocsCounter" : "troubleDocsCounter");

    counterEl.textContent = isMaint
      ? `${docs.length} / ${maxFiles} file`
      : `Opsional • ${docs.length} / ${maxFiles} file`;

    previewEl.innerHTML = docs
      .map((f, idx) => {
        const isImg = f.dataUrl && f.type && f.type.startsWith("image/");
        const body = isImg
          ? `<img src="${f.dataUrl}" alt="${store.escapeHtml(f.name)}" />`
          : `<div class="file-thumb-generic"><strong>${store.escapeHtml((f.type || "FILE").split("/")[0].toUpperCase())}</strong><span>${Math.max(1, Math.round((f.size || 0) / 1024))} KB</span></div>`;
        return `
          <div class="file-thumb">
            ${body}
            <div class="file-thumb-name" title="${store.escapeHtml(f.name)}">${store.escapeHtml(f.name)}</div>
            <button type="button" class="file-remove-btn" data-kind="${kind}" data-idx="${idx}" aria-label="Hapus file">&times;</button>
          </div>
        `;
      })
      .join("");

    previewEl.querySelectorAll(".file-remove-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = parseInt(btn.dataset.idx, 10);
        if (btn.dataset.kind === "maintenance") {
          state.maintenance.dokumentasi.splice(i, 1);
          renderFilePreviews("maintenance");
        } else {
          state.troubleshooting.dokumentasi.splice(i, 1);
          renderFilePreviews("troubleshooting");
        }
        persistDraft();
      });
    });
  }

  async function handleFileUpload(kind, fileList) {
    if (!fileList || !fileList.length) return;
    const isMaint = kind === "maintenance";
    const targetArr = isMaint ? state.maintenance.dokumentasi : state.troubleshooting.dokumentasi;
    const maxFiles = isMaint ? cfg.schema.maintenance.maxFiles : cfg.schema.troubleshooting.maxFiles;

    const files = Array.from(fileList);
    for (const file of files) {
      if (targetArr.length >= maxFiles) {
        store.showToast(`Maksimal ${maxFiles} file untuk bagian ini.`);
        break;
      }
      try {
        const processed = await store.processFile(file);
        targetArr.push(processed);
      } catch (e) {
        store.showToast("Gagal memproses file: " + file.name);
      }
    }

    if (isMaint) clearError("fg-maintDocs");
    renderFilePreviews(kind);
    persistDraft();
  }

  function renderReview() {
    const esc = store.escapeHtml;
    const row = (k, v) => `<div class="review-row"><div class="review-key">${esc(k)}</div><div class="review-val">${v}</div></div>`;
    const listHtml = (arr) =>
      arr && arr.length ? `<ul>${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "-";

    let detailRows = "";
    let docs = [];

    if (state.kategori === "Maintenance") {
      const m = state.maintenance;
      docs = m.dokumentasi;
      detailRows =
        row("Jenis Maintenance", esc(m.jenisMaintenance)) +
        row("Jumlah Unit Charger", esc(m.jumlahUnitCharger)) +
        row("Inspeksi Fisik & Eksterior", listHtml(m.checklistFisik)) +
        row("Inspeksi Internal & Pendingin", listHtml(m.checklistInternal)) +
        row("Inspeksi Kelistrikan", listHtml(m.checklistKelistrikan)) +
        row("Hasil Pengukuran Tegangan", esc(m.hasilPengukuranTegangan)) +
        row("Kondisi Umum Perangkat", `<strong>${esc(m.kondisiUmum)}</strong>`) +
        row("Penggantian Komponen", esc(m.penggantianKomponen || "Tidak ada")) +
        row("Detail Pekerjaan / Catatan", esc(m.detailPekerjaan));
    } else {
      const t = state.troubleshooting;
      docs = t.dokumentasi;
      detailRows =
        row("Sumber Laporan Gangguan", esc(t.sumberLaporan)) +
        row("Model dan Tipe Mesin", esc(t.modelTipeMesin)) +
        row("Serial Number", esc(t.serialNumber || "-")) +
        row("Kategori Permasalahan", listHtml(t.kategoriPermasalahan)) +
        row("Kode Error / Fault Code", esc(t.kodeError)) +
        row("Kronologi & Root Cause", esc(t.kronologiRootCause)) +
        row("Tindakan Perbaikan", esc(t.tindakanPerbaikan)) +
        row("Hasil Test Charging", esc(t.hasilTestCharging)) +
        row("Status Akhir", `<strong>${esc(t.statusAkhir)}</strong>`);
    }

    const docsHtml = docs.length
      ? `<div class="file-preview-grid">${docs
          .map((f) => {
            const isImg = f.dataUrl && f.type && f.type.startsWith("image/");
            return `<div class="file-thumb">${
              isImg
                ? `<img src="${f.dataUrl}" alt="${esc(f.name)}" />`
                : `<div class="file-thumb-generic"><strong>FILE</strong></div>`
            }<div class="file-thumb-name">${esc(f.name)}</div></div>`;
          })
          .join("")}</div>`
      : "Tidak ada file dilampirkan";

    $("reviewContent").innerHTML = `
      <div class="review-section">
        <div class="review-head">
          <h3>1. Informasi Umum</h3>
          <button type="button" class="btn btn-outline btn-sm" id="btnEditStep1">Ubah</button>
        </div>
        ${row("Tanggal Pekerjaan", esc(store.formatDateID(state.tanggalPekerjaan)))}
        ${row("Nama Teknisi/Petugas", esc(state.namaTeknisi))}
        ${row("Lokasi SPKLU", esc(state.lokasiSpklu))}
        ${row("Kategori Laporan", `<strong>${esc(state.kategori)}</strong>`)}
      </div>

      <div class="review-section">
        <div class="review-head">
          <h3>2. Report ${esc(state.kategori)}</h3>
          <button type="button" class="btn btn-outline btn-sm" id="btnEditStep2">Ubah</button>
        </div>
        ${detailRows}
        ${row("Dokumentasi (" + docs.length + " file)", docsHtml)}
      </div>
    `;

    $("btnEditStep1").addEventListener("click", () => goToStep(1));
    $("btnEditStep2").addEventListener("click", () => goToStep(2));
  }

  /* ---------- Signature Pad ---------- */
  let sigDrawing = false;
  let sigHasInk = false;

  function resizeSignatureCanvas() {
    const canvas = $("signatureCanvas");
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(300, Math.floor(rect.width * ratio));
    canvas.height = Math.floor(150 * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0f2942";
    sigHasInk = false;
    state.signature = "";
  }

  function initSignaturePad() {
    const canvas = $("signatureCanvas");
    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const pt = e.touches ? e.touches[0] : e;
      return { x: pt.clientX - rect.left, y: pt.clientY - rect.top };
    };

    const start = (e) => {
      sigDrawing = true;
      const ctx = canvas.getContext("2d");
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      if (e.cancelable) e.preventDefault();
    };

    const move = (e) => {
      if (!sigDrawing) return;
      const ctx = canvas.getContext("2d");
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      sigHasInk = true;
      if (e.cancelable) e.preventDefault();
    };

    const end = () => {
      if (!sigDrawing) return;
      sigDrawing = false;
      if (sigHasInk) {
        state.signature = canvas.toDataURL("image/png");
      }
    };

    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", move, { passive: false });
    canvas.addEventListener("touchend", end);

    $("btnClearSig").addEventListener("click", resizeSignatureCanvas);
  }

  function resetAllForm() {
    state.tanggalPekerjaan = new Date().toISOString().slice(0, 10);
    state.namaTeknisi = "";
    state.lokasiSpklu = "";
    state.kategori = "";
    state.maintenance = {
      jenisMaintenance: "",
      jumlahUnitCharger: "",
      checklistFisik: [],
      checklistInternal: [],
      checklistKelistrikan: [],
      hasilPengukuranTegangan: "",
      kondisiUmum: "",
      penggantianKomponen: "",
      detailPekerjaan: "",
      dokumentasi: []
    };
    state.troubleshooting = {
      sumberLaporan: "",
      modelTipeMesin: "",
      serialNumber: "",
      kategoriPermasalahan: [],
      kodeError: "",
      kronologiRootCause: "",
      tindakanPerbaikan: "",
      hasilTestCharging: "",
      statusAkhir: "",
      dokumentasi: []
    };
    state.signature = "";
    state.submittedReport = null;
    store.clearDraft();
    $("draftBanner").classList.add("hidden");
    document.querySelectorAll(".field-group.has-error").forEach((el) => el.classList.remove("has-error"));
    syncInputsFromState();
    goToStep(1);
  }

  async function handleSubmit() {
    const btn = $("btnSubmitReport");
    btn.disabled = true;
    btn.textContent = "Mengirim Laporan...";

    const payload = {
      tanggalPekerjaan: state.tanggalPekerjaan,
      namaTeknisi: state.namaTeknisi.trim(),
      lokasiSpklu: state.lokasiSpklu.trim(),
      kategori: state.kategori,
      maintenance: state.kategori === "Maintenance" ? state.maintenance : null,
      troubleshooting: state.kategori === "Troubleshooting" ? state.troubleshooting : null,
      signature: state.signature || ""
    };

    const saved = await store.submitReport(payload);
    state.submittedReport = saved;
    store.clearDraft();
    $("draftBanner").classList.add("hidden");

    $("successTicketId").textContent = saved.id;
    if (saved.syncStatus === "synced") {
      $("successSyncMsg").textContent =
        "Data laporan telah tersimpan ke Google Sheets & dapat langsung dipantau oleh admin melalui halaman Dashboard.";
    } else if (saved.syncStatus === "pending") {
      $("successSyncMsg").textContent =
        "Sinyal sedang tidak stabil. Laporan diamankan di perangkat dan masuk antrean sinkronisasi otomatis.";
    } else {
      $("successSyncMsg").textContent =
        "Laporan tersimpan di penyimpanan lokal perangkat (Mode Lokal). Hubungkan Google Apps Script di assets/config.js untuk sinkronisasi online.";
    }

    $("waSummaryPreview").textContent = store.formatWhatsAppSummary(saved);
    btn.disabled = false;
    btn.textContent = "Kirim Laporan";
    goToStep(4);
    store.showToast("Laporan berhasil disimpan!");
  }

  function bindEvents() {
    $("tanggalPekerjaan").addEventListener("change", (e) => {
      state.tanggalPekerjaan = e.target.value;
      clearError("fg-tanggalPekerjaan");
      persistDraft();
    });
    $("namaTeknisi").addEventListener("input", (e) => {
      state.namaTeknisi = e.target.value;
      clearError("fg-namaTeknisi");
      persistDraft();
    });
    $("lokasiSpklu").addEventListener("input", (e) => {
      state.lokasiSpklu = e.target.value;
      clearError("fg-lokasiSpklu");
      persistDraft();
    });

    $("cardCatMaintenance").addEventListener("click", () => {
      state.kategori = "Maintenance";
      clearError("fg-kategori");
      updateCategoryCards();
      persistDraft();
    });
    $("cardCatTroubleshooting").addEventListener("click", () => {
      state.kategori = "Troubleshooting";
      clearError("fg-kategori");
      updateCategoryCards();
      persistDraft();
    });

    // Maintenance text inputs
    $("jumlahUnitCharger").addEventListener("input", (e) => {
      state.maintenance.jumlahUnitCharger = e.target.value;
      clearError("fg-jumlahUnitCharger");
      persistDraft();
    });
    $("hasilPengukuranTegangan").addEventListener("input", (e) => {
      state.maintenance.hasilPengukuranTegangan = e.target.value;
      clearError("fg-hasilPengukuranTegangan");
      persistDraft();
    });
    $("penggantianKomponen").addEventListener("input", (e) => {
      state.maintenance.penggantianKomponen = e.target.value;
      persistDraft();
    });
    $("detailPekerjaan").addEventListener("input", (e) => {
      state.maintenance.detailPekerjaan = e.target.value;
      clearError("fg-detailPekerjaan");
      persistDraft();
    });

    // Troubleshooting text inputs
    $("modelTipeMesin").addEventListener("input", (e) => {
      state.troubleshooting.modelTipeMesin = e.target.value;
      clearError("fg-modelTipeMesin");
      persistDraft();
    });
    $("serialNumber").addEventListener("input", (e) => {
      state.troubleshooting.serialNumber = e.target.value;
      persistDraft();
    });
    $("kodeError").addEventListener("input", (e) => {
      state.troubleshooting.kodeError = e.target.value;
      clearError("fg-kodeError");
      persistDraft();
    });
    $("kronologiRootCause").addEventListener("input", (e) => {
      state.troubleshooting.kronologiRootCause = e.target.value;
      clearError("fg-kronologiRootCause");
      persistDraft();
    });
    $("tindakanPerbaikan").addEventListener("input", (e) => {
      state.troubleshooting.tindakanPerbaikan = e.target.value;
      clearError("fg-tindakanPerbaikan");
      persistDraft();
    });

    // Check All buttons
    document.querySelectorAll("[data-checkall]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.checkall;
        const allItems = cfg.schema.maintenance[key] || [];
        const current = state.maintenance[key] || [];
        state.maintenance[key] = current.length === allItems.length ? [] : allItems.slice();
        buildDynamicFields();
        clearError("fg-" + key);
        persistDraft();
      });
    });

    // File uploads
    $("maintDocsInput").addEventListener("change", (e) => {
      handleFileUpload("maintenance", e.target.files);
      e.target.value = "";
    });
    $("troubleDocsInput").addEventListener("change", (e) => {
      handleFileUpload("troubleshooting", e.target.files);
      e.target.value = "";
    });

    // Navigation
    $("btnNextStep1").addEventListener("click", () => {
      if (validateStep1()) goToStep(2);
    });
    document.querySelectorAll(".btnBackStep1").forEach((b) =>
      b.addEventListener("click", () => goToStep(1))
    );
    $("btnNextStep2Maint").addEventListener("click", () => {
      if (validateStep2Maintenance()) goToStep(3);
    });
    $("btnNextStep2Trouble").addEventListener("click", () => {
      if (validateStep2Troubleshooting()) goToStep(3);
    });
    $("btnBackStep2").addEventListener("click", () => goToStep(2));

    $("btnClearForm").addEventListener("click", () => {
      if (confirm("Kosongkan seluruh isian formulir?")) resetAllForm();
    });
    $("btnResetDraft").addEventListener("click", resetAllForm);

    $("btnSubmitReport").addEventListener("click", handleSubmit);

    // Success actions
    $("btnCopyWA").addEventListener("click", async () => {
      if (!state.submittedReport) return;
      const txt = store.formatWhatsAppSummary(state.submittedReport);
      try {
        await navigator.clipboard.writeText(txt);
        store.showToast("Ringkasan WhatsApp berhasil disalin!");
      } catch (e) {
        const ta = document.createElement("textarea");
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        store.showToast("Ringkasan WhatsApp berhasil disalin!");
      }
    });

    $("btnPrintPDF").addEventListener("click", () => {
      if (state.submittedReport) store.printReport(state.submittedReport);
    });

    $("btnNewReport").addEventListener("click", resetAllForm);
  }

  function restoreDraftIfAny() {
    const draft = store.loadDraft();
    if (!draft) return;
    const hasContent =
      draft.namaTeknisi || draft.lokasiSpklu || draft.kategori;
    if (!hasContent) return;

    state.tanggalPekerjaan = draft.tanggalPekerjaan || state.tanggalPekerjaan;
    state.namaTeknisi = draft.namaTeknisi || "";
    state.lokasiSpklu = draft.lokasiSpklu || "";
    state.kategori = draft.kategori || "";
    if (draft.maintenance) Object.assign(state.maintenance, draft.maintenance);
    if (draft.troubleshooting) Object.assign(state.troubleshooting, draft.troubleshooting);
    $("draftBanner").classList.remove("hidden");
  }

  // Boot
  initModeBadge();
  initSiteSuggestions();
  restoreDraftIfAny();
  syncInputsFromState();
  initSignaturePad();
  bindEvents();
})();
