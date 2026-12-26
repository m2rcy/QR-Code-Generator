# QrStudio

**Js and vibe coded QR Code Generator**

A fast, compact, zero-dependency **QR Code Generator & Scanner** built with pure JavaScript, Canvas/SVG rendering, and a lightweight Windows desktop launcher (`QrStudio.exe`).

No external libraries, no telemetry, no build tools required — works **100% offline**.

---

## Features

- **Pure-JS ISO/IEC 18004 QR Engine** — Supports Byte mode (Versions 1–10), Reed-Solomon Error Correction (`L`, `M`, `Q`, `H`), and 8-mask penalty evaluation with zero dependencies.
- **Smart Data Modes** — Generate QR codes for **URL / Text**, **Wi-Fi** (`WPA/WPA2`, `WEP`, `Open`), and **Email** (`mailto:`) templates.
- **Custom Styling & Shapes** — Switch between `Square`, `Rounded`, `Dots`, and `Diamond` modules, customize corner eyes (`Sharp`, `Rounded`, `Circle`), pick from 6 built-in presets, or enable 2-color linear gradients.
- **Center Logo Support** — Embed any PNG/JPG/SVG logo in the center with automatic protective background padding, frame shapes (`Square`, `Rounded`, `Circle`), and live size control.
- **Built-in QR Scanner** — Drag & drop, browse, or paste (`Ctrl + V`) any QR screenshot anywhere in the app to decode it instantly using the native `BarcodeDetector` API.
- **Crisp HD & Vector Exports** — Export high-resolution **PNG** (`512px`, `1024px`, `2048px`), copy PNG directly to your clipboard, or download scalable **SVG** vectors.
- **Compact Animated Obsidian UI** — Sleek dark interface (`980×580`) with spring tab transitions, staggered panel animations, interactive **Guide** modal, 3D tilt hover preview with dynamic light sheen, optional scan-laser sweep, and 60 FPS ambient particles.

---

## Quick Start

### Desktop App (Windows)
Double-click **`QrStudio.exe`** to open the standalone desktop app window.

### Browser
Open **`index.html`** directly in Microsoft Edge or Google Chrome — no local server needed.

### Rebuild `QrStudio.exe`
If you edit `src/Launcher.cs` or replace `assets/app.ico`, run **`build_exe.bat`** to recompile `QrStudio.exe` using the built-in Windows `.NET` C# compiler (`csc.exe`).

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Shift + C` | Copy current QR code as PNG to clipboard |
| `Ctrl + V` | Paste a QR image from clipboard to scan & decode |
| `Esc` | Close the Guide modal |

---

## Project Structure

```text
QrStudio/
├── index.html          # Main studio layout & Guide modal
├── styles.css          # Compact obsidian theme & spring animations
├── QrStudio.exe        # Standalone Windows desktop launcher
├── build_exe.bat       # One-click C# build script
├── README.md           # Project documentation
├── assets/
│   ├── app.ico         # Multi-resolution Windows app icon (16/32/48/256px)
│   ├── icon.png        # High-res window & favicon icon
│   └── app.jpg         # Source artwork
├── js/
│   ├── qrcode.js       # Pure-JS QR matrix encoder (Reed-Solomon + masking)
│   ├── renderer.js     # High-DPI Canvas & SVG renderer
│   └── app.js          # UI controller, 3D preview, scanner & particles
└── src/
    └── Launcher.cs     # Lightweight Windows Edge/Chrome app launcher
```

---

## License

MIT — feel free to fork, customize, and share.
