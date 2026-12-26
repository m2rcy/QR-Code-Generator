(function (NS) {
const { generateMatrix, renderQrToCanvas, buildQrSvg } = NS;

const COLOR_PRESETS = [
    { name: "Obsidian", fg: "#FFFFFF", fg2: "#A1A1AA", bg: "#09090B", grad: false },
    { name: "Classic",  fg: "#09090B", fg2: "#27272A", bg: "#FFFFFF", grad: false },
    { name: "Cyber",    fg: "#38BDF8", fg2: "#A855F7", bg: "#070912", grad: true  },
    { name: "Gold",     fg: "#F5C842", fg2: "#F97316", bg: "#0B0A08", grad: true  },
    { name: "Crimson",  fg: "#F43F5E", fg2: "#FB923C", bg: "#0D0709", grad: true  },
    { name: "Emerald",  fg: "#34D399", fg2: "#06B6D4", bg: "#060D0B", grad: true  }
];

const state = {
    mode: "url",
    urlText: "https://github.com/m2rcy",
    wifiSsid: "",
    wifiPass: "",
    wifiSec: "WPA",
    mailTo: "",
    mailSub: "",
    ecc: "H",
    dotStyle: "square",
    eyeStyle: "sharp",
    fgColor: "#FFFFFF",
    fgColor2: "#38BDF8",
    bgColor: "#09090B",
    useGradient: false,
    margin: 3,
    exportSize: 1024,
    logoImg: null,
    logoShape: "square",
    logoSizePct: 22
};

const el = {
    sidebarTabs: document.getElementById("sidebarTabs"),
    segIndicator: document.getElementById("segIndicator"),
    modePills: document.getElementById("modePills"),
    modeUrlBox: document.getElementById("modeUrlBox"),
    modeWifiBox: document.getElementById("modeWifiBox"),
    modeMailBox: document.getElementById("modeMailBox"),
    txtUrl: document.getElementById("txtUrl"),
    txtWifiSsid: document.getElementById("txtWifiSsid"),
    txtWifiPass: document.getElementById("txtWifiPass"),
    wifiSecPills: document.getElementById("wifiSecPills"),
    txtMailTo: document.getElementById("txtMailTo"),
    txtMailSub: document.getElementById("txtMailSub"),
    eccPills: document.getElementById("eccPills"),
    colorPresets: document.getElementById("colorPresets"),
    dotPills: document.getElementById("dotPills"),
    eyePills: document.getElementById("eyePills"),
    clrFg: document.getElementById("clrFg"),
    clrFg2: document.getElementById("clrFg2"),
    clrBg: document.getElementById("clrBg"),
    chkGradient: document.getElementById("chkGradient"),
    numMargin: document.getElementById("numMargin"),
    resPills: document.getElementById("resPills"),
    fileLogo: document.getElementById("fileLogo"),
    btnRemoveLogo: document.getElementById("btnRemoveLogo"),
    logoShapePills: document.getElementById("logoShapePills"),
    numLogoSize: document.getElementById("numLogoSize"),
    rngLogoSize: document.getElementById("rngLogoSize"),
    chkLaser: document.getElementById("chkLaser"),
    scanLaser: document.getElementById("scanLaser"),
    scanDropZone: document.getElementById("scanDropZone"),
    fileScan: document.getElementById("fileScan"),
    txtScanOut: document.getElementById("txtScanOut"),
    btnCopyScan: document.getElementById("btnCopyScan"),
    btnOpenScan: document.getElementById("btnOpenScan"),
    qrFrame: document.getElementById("qrFrame"),
    qrSheen: document.getElementById("qrSheen"),
    qrPreviewCanvas: document.getElementById("qrPreviewCanvas"),
    qrMeta: document.getElementById("qrMeta"),
    btnCopyPng: document.getElementById("btnCopyPng"),
    btnExportSvg: document.getElementById("btnExportSvg"),
    btnExportPng: document.getElementById("btnExportPng"),
    btnGuide: document.getElementById("btnGuide"),
    guideModal: document.getElementById("guideModal"),
    btnCloseGuide: document.getElementById("btnCloseGuide"),
    btnGuideGotIt: document.getElementById("btnGuideGotIt"),
    toast: document.getElementById("toast"),
    bgParticles: document.getElementById("bgParticles")
};

let lastQr = null;
let toastTimer = null;

function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove("show"), 2200);
}

function pulseCard() {
    el.qrFrame.classList.add("pulse");
    setTimeout(() => el.qrFrame.classList.remove("pulse"), 160);
}

function getPayload() {
    if (state.mode === "wifi") {
        const s = (state.wifiSsid || "MyWiFi").replace(/([\\;,:"])/g, "\\$1");
        const p = (state.wifiPass || "").replace(/([\\;,:"])/g, "\\$1");
        return `WIFI:T:${state.wifiSec};S:${s};P:${p};;`;
    }
    if (state.mode === "mail") {
        const to = (state.mailTo || "hello@example.com").trim();
        const sub = encodeURIComponent(state.mailSub || "");
        return sub ? `mailto:${to}?subject=${sub}` : `mailto:${to}`;
    }
    return state.urlText.trim() || "https://github.com";
}

function renderQr() {
    try {
        const payload = getPayload();
        const qr = generateMatrix(payload, state.ecc);
        lastQr = qr;
        renderQrToCanvas(el.qrPreviewCanvas, qr, { ...state, exportSize: 620 });
        el.qrMeta.textContent = `Version ${qr.version} · ${qr.size}×${qr.size} · ECC ${state.ecc}`;
    } catch (err) {
        el.qrMeta.textContent = err.message;
    }
}

// Animated Sidebar Tabs
el.sidebarTabs.querySelectorAll(".seg-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.tab);
        el.sidebarTabs.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        el.segIndicator.style.transform = `translateX(${idx * 100}%)`;
        document.querySelectorAll(".tab-panel").forEach((p, i) => p.classList.toggle("active", i === idx));
    });
});

function bindPills(container, onSelect) {
    container.querySelectorAll(".pill").forEach(btn => {
        btn.addEventListener("click", () => {
            container.querySelectorAll(".pill").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            onSelect(btn.dataset.val);
            pulseCard();
            renderQr();
        });
    });
}

// Color Presets
COLOR_PRESETS.forEach((p, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `preset-dot ${idx === 0 ? "active" : ""}`;
    btn.title = p.name;
    btn.style.background = p.grad ? `linear-gradient(135deg, ${p.fg}, ${p.fg2})` : p.fg;
    btn.addEventListener("click", () => {
        document.querySelectorAll(".preset-dot").forEach(d => d.classList.remove("active"));
        btn.classList.add("active");
        state.fgColor = p.fg; state.fgColor2 = p.fg2; state.bgColor = p.bg; state.useGradient = p.grad;
        el.clrFg.value = p.fg; el.clrFg2.value = p.fg2; el.clrBg.value = p.bg; el.chkGradient.checked = p.grad;
        pulseCard();
        renderQr();
    });
    el.colorPresets.appendChild(btn);
});

// Subtle 3D tilt + dynamic cursor sheen on QR frame hover
el.qrFrame.addEventListener("mousemove", e => {
    const r = el.qrFrame.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    const rx = (py - 0.5) * -11;
    const ry = (px - 0.5) * 11;
    el.qrFrame.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg) scale(1.015)`;
    if (el.qrSheen) {
        el.qrSheen.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        el.qrSheen.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    }
});
el.qrFrame.addEventListener("mouseleave", () => { el.qrFrame.style.transform = ""; });

// Guide Modal
function setGuideOpen(open) {
    if (!el.guideModal) return;
    el.guideModal.classList.toggle("open", open);
    el.guideModal.setAttribute("aria-hidden", open ? "false" : "true");
}
el.btnGuide?.addEventListener("click", () => setGuideOpen(true));
el.btnCloseGuide?.addEventListener("click", () => setGuideOpen(false));
el.btnGuideGotIt?.addEventListener("click", () => setGuideOpen(false));
el.guideModal?.addEventListener("click", e => { if (e.target === el.guideModal) setGuideOpen(false); });

// Bind inputs
bindPills(el.modePills, v => {
    state.mode = v;
    el.modeUrlBox.classList.toggle("hidden", v !== "url");
    el.modeWifiBox.classList.toggle("hidden", v !== "wifi");
    el.modeMailBox.classList.toggle("hidden", v !== "mail");
});
bindPills(el.wifiSecPills, v => { state.wifiSec = v; });
bindPills(el.eccPills, v => { state.ecc = v; });
bindPills(el.dotPills, v => { state.dotStyle = v; });
bindPills(el.eyePills, v => { state.eyeStyle = v; });
bindPills(el.resPills, v => { state.exportSize = Number(v); });
bindPills(el.logoShapePills, v => { state.logoShape = v; });

el.txtUrl.addEventListener("input", () => { state.urlText = el.txtUrl.value; renderQr(); });
el.txtWifiSsid.addEventListener("input", () => { state.wifiSsid = el.txtWifiSsid.value; renderQr(); });
el.txtWifiPass.addEventListener("input", () => { state.wifiPass = el.txtWifiPass.value; renderQr(); });
el.txtMailTo.addEventListener("input", () => { state.mailTo = el.txtMailTo.value; renderQr(); });
el.txtMailSub.addEventListener("input", () => { state.mailSub = el.txtMailSub.value; renderQr(); });

el.clrFg.addEventListener("input", () => { state.fgColor = el.clrFg.value; renderQr(); });
el.clrFg2.addEventListener("input", () => { state.fgColor2 = el.clrFg2.value; renderQr(); });
el.clrBg.addEventListener("input", () => { state.bgColor = el.clrBg.value; renderQr(); });
el.chkGradient.addEventListener("change", () => { state.useGradient = el.chkGradient.checked; renderQr(); });
el.chkLaser.addEventListener("change", () => { el.scanLaser.classList.toggle("hidden", !el.chkLaser.checked); });

// Free-type steppers
function setMargin(v, sync = true) {
    const n = parseInt(v, 10); if (isNaN(n)) return;
    state.margin = Math.max(0, Math.min(10, n));
    if (sync) el.numMargin.value = state.margin;
    renderQr();
}
function setLogoSize(v, sync = true) {
    const n = parseInt(v, 10); if (isNaN(n)) return;
    state.logoSizePct = Math.max(12, Math.min(32, n));
    el.rngLogoSize.value = state.logoSizePct;
    if (sync) el.numLogoSize.value = state.logoSizePct;
    renderQr();
}

document.querySelectorAll(".stepper").forEach(st => {
    const t = st.dataset.target;
    st.querySelectorAll(".step-btn").forEach(b => {
        b.addEventListener("click", () => {
            const d = Number(b.dataset.delta);
            if (t === "margin") setMargin(state.margin + d, true);
            else if (t === "logoSize") setLogoSize(state.logoSizePct + d, true);
        });
    });
});
el.numMargin.addEventListener("input", () => { const n = parseInt(el.numMargin.value, 10); if (!isNaN(n) && n >= 0 && n <= 10) setMargin(n, false); });
el.numMargin.addEventListener("blur", () => setMargin(el.numMargin.value === "" ? 3 : el.numMargin.value, true));
el.rngLogoSize.addEventListener("input", () => setLogoSize(el.rngLogoSize.value, true));
el.numLogoSize.addEventListener("input", () => { const n = parseInt(el.numLogoSize.value, 10); if (!isNaN(n) && n >= 12 && n <= 32) setLogoSize(n, false); });
el.numLogoSize.addEventListener("blur", () => setLogoSize(el.numLogoSize.value || 22, true));

// Center Logo upload
el.fileLogo.addEventListener("change", () => {
    const file = el.fileLogo.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        const img = new Image();
        img.onload = () => { state.logoImg = img; pulseCard(); renderQr(); showToast("Center logo added!"); };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
});
el.btnRemoveLogo.addEventListener("click", () => { state.logoImg = null; el.fileLogo.value = ""; renderQr(); });

// Export / Copy
function buildFullResCanvas() {
    const c = document.createElement("canvas");
    renderQrToCanvas(c, lastQr, state);
    return c;
}

async function copyPng() {
    if (!lastQr) return;
    try {
        const c = buildFullResCanvas();
        const blob = await new Promise(r => c.toBlob(r, "image/png"));
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        showToast("Copied QR PNG to clipboard!");
    } catch { exportPng(); }
}

function exportPng() {
    if (!lastQr) return;
    const c = buildFullResCanvas();
    const a = document.createElement("a");
    a.download = `qrstudio_${state.exportSize}px.png`;
    a.href = c.toDataURL("image/png");
    a.click();
    showToast(`Exported ${state.exportSize}px PNG!`);
}

function exportSvg() {
    if (!lastQr) return;
    const svg = buildQrSvg(lastQr, state);
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const a = document.createElement("a");
    a.download = "qrstudio.svg";
    a.href = URL.createObjectURL(blob);
    a.click();
    showToast("Exported vector SVG!");
}

el.btnCopyPng.addEventListener("click", copyPng);
el.btnExportPng.addEventListener("click", exportPng);
el.btnExportSvg.addEventListener("click", exportSvg);

// QR Scanner (uses built-in Edge/Chrome BarcodeDetector API)
async function scanImageFile(file) {
    if (!file) return;
    if (!("BarcodeDetector" in window)) {
        el.txtScanOut.value = "BarcodeDetector API is not available in this browser.";
        return;
    }
    try {
        const bmp = await createImageBitmap(file);
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        const codes = await detector.detect(bmp);
        if (codes.length > 0) {
            el.txtScanOut.value = codes[0].rawValue;
            showToast("QR decoded!");
        } else {
            el.txtScanOut.value = "No QR code found in that image.";
        }
    } catch (err) {
        el.txtScanOut.value = "Scan error: " + err.message;
    }
}

el.fileScan.addEventListener("change", () => scanImageFile(el.fileScan.files?.[0]));
el.scanDropZone.addEventListener("dragover", e => { e.preventDefault(); el.scanDropZone.classList.add("dragover"); });
el.scanDropZone.addEventListener("dragleave", () => el.scanDropZone.classList.remove("dragover"));
el.scanDropZone.addEventListener("drop", e => {
    e.preventDefault(); el.scanDropZone.classList.remove("dragover");
    scanImageFile(e.dataTransfer.files?.[0]);
});
el.btnCopyScan.addEventListener("click", () => { if (el.txtScanOut.value) { navigator.clipboard?.writeText(el.txtScanOut.value); showToast("Copied decoded text!"); } });
el.btnOpenScan.addEventListener("click", () => {
    const v = el.txtScanOut.value.trim();
    if (v.startsWith("http://") || v.startsWith("https://")) window.open(v, "_blank", "noopener,noreferrer");
});

window.addEventListener("paste", e => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const it of items) {
        if (it.type.startsWith("image/")) {
            scanImageFile(it.getAsFile());
            // Switch to Scan tab automatically
            el.sidebarTabs.querySelector('[data-tab="3"]').click();
            break;
        }
    }
});

window.addEventListener("keydown", e => {
    if (e.key === "Escape") { setGuideOpen(false); return; }
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "c") { e.preventDefault(); copyPng(); }
});

// Subtle 60 FPS ambient particles
(function initParticles() {
    const canvas = el.bgParticles;
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0;
    const mouse = { x: -999, y: -999 };
    const pts = [];
    function resize() {
        w = canvas.width = canvas.parentElement.clientWidth;
        h = canvas.height = canvas.parentElement.clientHeight;
        if (pts.length === 0) {
            for (let i = 0; i < 28; i++) {
                pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, r: 1.1 + Math.random() * 1.2, a: 0.14 + Math.random() * 0.24 });
            }
        }
    }
    resize();
    window.addEventListener("resize", resize);
    canvas.parentElement.addEventListener("mousemove", e => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    canvas.parentElement.addEventListener("mouseleave", () => { mouse.x = -999; mouse.y = -999; });
    function loop() {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0) p.x += w; else if (p.x > w) p.x -= w;
            if (p.y < 0) p.y += h; else if (p.y > h) p.y -= h;
            for (let j = i + 1; j < pts.length; j++) {
                const q = pts[j]; const dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy;
                if (d2 < 12000) { ctx.strokeStyle = `rgba(220,225,245,${(1 - d2 / 12000) * 0.10})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
            }
            const mdx = p.x - mouse.x, mdy = p.y - mouse.y, md2 = mdx * mdx + mdy * mdy;
            if (md2 < 15000) { ctx.strokeStyle = `rgba(255,255,255,${(1 - md2 / 15000) * 0.22})`; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
            ctx.fillStyle = `rgba(245,247,255,${p.a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        }
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();

renderQr();
})(window.QrStudio);
