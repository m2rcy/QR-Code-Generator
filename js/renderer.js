// High-DPI Canvas & SVG Renderer for QrStudio (custom dots, eyes, gradients & center logo)
window.QrStudio = window.QrStudio || {};
(function (NS) {
    function isFinderCell(r, c, n) {
        return (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
    }

    function drawFinderEye(ctx, ox, oy, cell, eyeStyle, fgFill, bgFill) {
        const outer = cell * 7;
        const mid = cell * 5;
        const inner = cell * 3;
        const rOut = eyeStyle === "circle" ? outer / 2 : (eyeStyle === "rounded" ? cell * 1.5 : 0);
        const rMid = eyeStyle === "circle" ? mid / 2 : (eyeStyle === "rounded" ? cell * 1.0 : 0);
        const rIn = eyeStyle === "circle" ? inner / 2 : (eyeStyle === "rounded" ? cell * 0.7 : 0);

        roundRectPath(ctx, ox, oy, outer, outer, rOut);
        ctx.fillStyle = fgFill;
        ctx.fill();

        roundRectPath(ctx, ox + cell, oy + cell, mid, mid, rMid);
        ctx.fillStyle = bgFill;
        ctx.fill();

        roundRectPath(ctx, ox + cell * 2, oy + cell * 2, inner, inner, rIn);
        ctx.fillStyle = fgFill;
        ctx.fill();
    }

    function renderQrToCanvas(canvas, qr, state) {
        const pxSize = state.exportSize || 1024;
        canvas.width = pxSize;
        canvas.height = pxSize;
        const ctx = canvas.getContext("2d");

        const n = qr.size;
        const quiet = state.margin;
        const totalModules = n + quiet * 2;
        const cell = pxSize / totalModules;
        const offset = quiet * cell;

        // Background
        ctx.fillStyle = state.bgColor;
        ctx.fillRect(0, 0, pxSize, pxSize);

        // Foreground fill (solid or 2-color gradient)
        let fgFill = state.fgColor;
        if (state.useGradient) {
            const grad = ctx.createLinearGradient(0, 0, pxSize, pxSize);
            grad.addColorStop(0, state.fgColor);
            grad.addColorStop(1, state.fgColor2);
            fgFill = grad;
        }

        // Logo exclusion zone in module coordinates (only if logo loaded)
        const hasLogo = !!state.logoImg;
        const logoFrac = (state.logoSizePct || 22) / 100;
        const logoHalfPx = (pxSize * logoFrac) / 2;
        const centerPx = pxSize / 2;
        const padPx = cell * 0.85;

        // Draw Finder Eyes with custom eye style
        drawFinderEye(ctx, offset, offset, cell, state.eyeStyle, fgFill, state.bgColor);
        drawFinderEye(ctx, offset + (n - 7) * cell, offset, cell, state.eyeStyle, fgFill, state.bgColor);
        drawFinderEye(ctx, offset, offset + (n - 7) * cell, cell, state.eyeStyle, fgFill, state.bgColor);

        // Draw Data Modules
        ctx.fillStyle = fgFill;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (!qr.matrix[r][c] || isFinderCell(r, c, n)) continue;
                const x = offset + c * cell;
                const y = offset + r * cell;

                if (hasLogo) {
                    const cx = x + cell / 2;
                    const cy = y + cell / 2;
                    if (Math.abs(cx - centerPx) < logoHalfPx + padPx && Math.abs(cy - centerPx) < logoHalfPx + padPx) {
                        continue;
                    }
                }

                if (state.dotStyle === "dots") {
                    ctx.beginPath();
                    ctx.arc(x + cell / 2, y + cell / 2, cell * 0.43, 0, Math.PI * 2);
                    ctx.fill();
                } else if (state.dotStyle === "rounded") {
                    roundRectPath(ctx, x + cell * 0.06, y + cell * 0.06, cell * 0.88, cell * 0.88, cell * 0.32);
                    ctx.fill();
                } else if (state.dotStyle === "diamond") {
                    ctx.beginPath();
                    ctx.moveTo(x + cell / 2, y + cell * 0.04);
                    ctx.lineTo(x + cell * 0.96, y + cell / 2);
                    ctx.lineTo(x + cell / 2, y + cell * 0.96);
                    ctx.lineTo(x + cell * 0.04, y + cell / 2);
                    ctx.closePath();
                    ctx.fill();
                } else {
                    ctx.fillRect(x, y, Math.ceil(cell), Math.ceil(cell));
                }
            }
        }

        // Draw Center Logo with crisp protective padding frame
        if (hasLogo) {
            const box = pxSize * logoFrac;
            const bx = (pxSize - box) / 2;
            const by = (pxSize - box) / 2;
            const rad = state.logoShape === "circle" ? box / 2 : (state.logoShape === "rounded" ? box * 0.18 : 4);

            ctx.save();
            roundRectPath(ctx, bx - cell * 0.45, by - cell * 0.45, box + cell * 0.9, box + cell * 0.9, rad + 4);
            ctx.fillStyle = state.bgColor;
            ctx.fill();

            roundRectPath(ctx, bx, by, box, box, rad);
            ctx.clip();
            const img = state.logoImg;
            const s = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, bx, by, box, box);
            ctx.restore();
        }
    }

    function buildQrSvg(qr, state) {
        const n = qr.size;
        const quiet = state.margin;
        const total = n + quiet * 2;
        const fg = state.fgColor;
        const bg = state.bgColor;
        let shapes = `<rect width="${total}" height="${total}" fill="${bg}"/>`;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                if (!qr.matrix[r][c]) continue;
                const x = quiet + c;
                const y = quiet + r;
                if (state.dotStyle === "dots" && !isFinderCell(r, c, n)) {
                    shapes += `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.43" fill="${fg}"/>`;
                } else if (state.dotStyle === "rounded" && !isFinderCell(r, c, n)) {
                    shapes += `<rect x="${x + 0.06}" y="${y + 0.06}" width="0.88" height="0.88" rx="0.3" fill="${fg}"/>`;
                } else {
                    shapes += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${fg}"/>`;
                }
            }
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">${shapes}</svg>`;
    }

    NS.renderQrToCanvas = renderQrToCanvas;
    NS.buildQrSvg = buildQrSvg;
})(window.QrStudio);
