// Zero-dependency ISO/IEC 18004 QR Code Generator (Byte mode, Versions 1-10, ECC L/M/Q/H)
// Clean pure-JS implementation with full Reed-Solomon ECC & 8-mask penalty evaluation.
window.QrStudio = window.QrStudio || {};
(function (NS) {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    {
        let x = 1;
        for (let i = 0; i < 255; i++) {
            EXP[i] = x;
            LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
    }

    function gfMul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

    function rsGeneratorPoly(degree) {
        let poly = [1];
        for (let i = 0; i < degree; i++) {
            const next = new Array(poly.length + 1).fill(0);
            for (let j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], EXP[i]);
            }
            poly = next;
        }
        return poly;
    }

    function rsRemainder(data, ecLen) {
        const gen = rsGeneratorPoly(ecLen);
        const rem = new Uint8Array(ecLen);
        for (let i = 0; i < data.length; i++) {
            const factor = data[i] ^ rem[0];
            for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
            rem[ecLen - 1] = 0;
            if (factor !== 0) {
                for (let j = 0; j < ecLen; j++) rem[j] ^= gfMul(gen[j + 1], factor);
            }
        }
        return rem;
    }

    // [totalCodewords, ecPerBlock, numBlocksGroup1, dataPerBlockG1, numBlocksG2, dataPerBlockG2]
    // Levels: 0=L, 1=M, 2=Q, 3=H
    const RS_TABLE = {
        1:  [[26,7,1,19,0,0],  [26,10,1,16,0,0],  [26,13,1,13,0,0],  [26,17,1,9,0,0]],
        2:  [[44,10,1,34,0,0], [44,16,1,28,0,0],  [44,22,1,22,0,0],  [44,28,1,16,0,0]],
        3:  [[70,15,1,55,0,0], [70,26,1,44,0,0],  [70,18,2,17,0,0],  [70,22,2,13,0,0]],
        4:  [[100,20,1,80,0,0],[100,18,2,32,0,0], [100,26,2,24,0,0], [100,16,4,9,0,0]],
        5:  [[134,26,1,108,0,0],[134,24,2,43,0,0],[134,18,2,15,2,16],[134,22,2,11,2,12]],
        6:  [[172,18,2,68,0,0],[172,16,4,27,0,0], [172,24,4,19,0,0], [172,28,4,15,0,0]],
        7:  [[196,20,2,78,0,0],[196,18,4,31,0,0], [196,18,2,14,4,15],[196,26,4,13,1,14]],
        8:  [[242,24,2,97,0,0],[242,22,2,38,2,39],[242,22,4,18,2,19],[242,26,4,14,2,15]],
        9:  [[292,30,2,116,0,0],[292,22,3,36,2,37],[292,20,4,16,4,17],[292,24,4,12,4,13]],
        10: [[346,18,2,68,2,69],[346,26,4,43,1,44],[346,24,6,19,2,20],[346,28,6,15,2,16]]
    };

    const ALIGN_POS = {
        1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
        6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
    };

    const FORMAT_BITS_ECC = [1, 0, 3, 2]; // L=01, M=00, Q=11, H=10

    function encodeUtf8(str) {
        return new TextEncoder().encode(str);
    }

    function getFormatBits(eccIdx, mask) {
        const data = (FORMAT_BITS_ECC[eccIdx] << 3) | mask;
        let rem = data << 10;
        const poly = 0x537;
        for (let i = 14; i >= 10; i--) {
            if ((rem >>> i) & 1) rem ^= poly << (i - 10);
        }
        return ((data << 10) | rem) ^ 0x5412;
    }

    function getVersionBits(ver) {
        let rem = ver << 12;
        const poly = 0x1f25;
        for (let i = 17; i >= 12; i--) {
            if ((rem >>> i) & 1) rem ^= poly << (i - 12);
        }
        return (ver << 12) | rem;
    }

    function generateMatrix(text, eccLevel = "H") {
        const eccMap = { L: 0, M: 1, Q: 2, H: 3 };
        const eccIdx = eccMap[eccLevel] !== undefined ? eccMap[eccLevel] : 3;
        const bytes = encodeUtf8(text || "https://github.com");

        // Choose smallest version 1..10 that fits byte payload
        let version = -1;
        for (let v = 1; v <= 10; v++) {
            const spec = RS_TABLE[v][eccIdx];
            const dataCap = spec[2] * spec[3] + spec[4] * spec[5];
            const countBits = v < 10 ? 8 : 16;
            const maxBytes = Math.floor((dataCap * 8 - 4 - countBits) / 8);
            if (bytes.length <= maxBytes) { version = v; break; }
        }
        if (version === -1) {
            // Fallback to L if very long text
            for (let v = 1; v <= 10; v++) {
                const spec = RS_TABLE[v][0];
                const dataCap = spec[2] * spec[3] + spec[4] * spec[5];
                const countBits = v < 10 ? 8 : 16;
                const maxBytes = Math.floor((dataCap * 8 - 4 - countBits) / 8);
                if (bytes.length <= maxBytes) return generateMatrix(text, "L");
            }
            throw new Error("Text is too long for QR Version 10 (max ~270 chars).");
        }

        const spec = RS_TABLE[version][eccIdx];
        const [totalCw, ecPerBlock, g1Count, g1Data, g2Count, g2Data] = spec;
        const totalDataCw = g1Count * g1Data + g2Count * g2Data;

        // Build bit buffer
        const bits = [];
        const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
        pushBits(0b0100, 4); // Byte mode
        pushBits(bytes.length, version < 10 ? 8 : 16);
        for (const b of bytes) pushBits(b, 8);
        // Terminator
        const maxBits = totalDataCw * 8;
        pushBits(0, Math.min(4, maxBits - bits.length));
        while (bits.length % 8 !== 0) bits.push(0);

        const dataCw = [];
        for (let i = 0; i < bits.length; i += 8) {
            let b = 0;
            for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
            dataCw.push(b);
        }
        const padBytes = [0xec, 0x11];
        for (let p = 0; dataCw.length < totalDataCw; p++) dataCw.push(padBytes[p % 2]);

        // Split into RS blocks & interleave
        const blocks = [];
        const ecBlocks = [];
        let offset = 0;
        for (let i = 0; i < g1Count; i++) {
            const blk = dataCw.slice(offset, offset + g1Data);
            offset += g1Data;
            blocks.push(blk);
            ecBlocks.push(rsRemainder(blk, ecPerBlock));
        }
        for (let i = 0; i < g2Count; i++) {
            const blk = dataCw.slice(offset, offset + g2Data);
            offset += g2Data;
            blocks.push(blk);
            ecBlocks.push(rsRemainder(blk, ecPerBlock));
        }

        const finalCw = [];
        const maxDataLen = Math.max(g1Data, g2Data);
        for (let i = 0; i < maxDataLen; i++) {
            for (const blk of blocks) if (i < blk.length) finalCw.push(blk[i]);
        }
        for (let i = 0; i < ecPerBlock; i++) {
            for (const ec of ecBlocks) finalCw.push(ec[i]);
        }

        const size = version * 4 + 17;
        const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
        const base = Array.from({ length: size }, () => new Uint8Array(size));

        const setFunc = (r, c, val) => {
            if (r < 0 || r >= size || c < 0 || c >= size) return;
            isFunc[r][c] = 1;
            base[r][c] = val ? 1 : 0;
        };

        // Finder patterns + separators
        const drawFinder = (r0, c0) => {
            for (let dr = -1; dr <= 7; dr++) {
                for (let dc = -1; dc <= 7; dc++) {
                    const r = r0 + dr, c = c0 + dc;
                    if (r < 0 || r >= size || c < 0 || c >= size) continue;
                    const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
                    const dark = inOuter && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
                    setFunc(r, c, dark);
                }
            }
        };
        drawFinder(0, 0);
        drawFinder(0, size - 7);
        drawFinder(size - 7, 0);

        // Timing patterns
        for (let i = 8; i < size - 8; i++) {
            setFunc(6, i, i % 2 === 0);
            setFunc(i, 6, i % 2 === 0);
        }

        // Alignment patterns
        const ap = ALIGN_POS[version];
        for (const r of ap) {
            for (const c of ap) {
                if (isFunc[r][c]) continue;
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
                        setFunc(r + dr, c + dc, dark);
                    }
                }
            }
        }

        // Reserve format info + dark module
        for (let i = 0; i <= 8; i++) {
            if (!isFunc[8][i]) setFunc(8, i, 0);
            if (!isFunc[i][8]) setFunc(i, 8, 0);
        }
        for (let i = 0; i < 8; i++) {
            setFunc(8, size - 1 - i, 0);
            setFunc(size - 1 - i, 8, 0);
        }
        setFunc(size - 8, 8, 1);

        // Version info for version >= 7
        if (version >= 7) {
            const vb = getVersionBits(version);
            for (let i = 0; i < 18; i++) {
                const bit = (vb >>> i) & 1;
                const a = Math.floor(i / 3), b = size - 11 + (i % 3);
                setFunc(a, b, bit);
                setFunc(b, a, bit);
            }
        }

        // Place data bits in zig-zag
        let bitIdx = 0;
        const totalBits = finalCw.length * 8;
        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            const upward = ((right + 1) & 2) === 0;
            for (let step = 0; step < size; step++) {
                const r = upward ? (size - 1 - step) : step;
                for (let j = 0; j < 2; j++) {
                    const c = right - j;
                    if (!isFunc[r][c]) {
                        let dark = 0;
                        if (bitIdx < totalBits) {
                            dark = (finalCw[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
                            bitIdx++;
                        }
                        base[r][c] = dark;
                    }
                }
            }
        }

        // Evaluate all 8 mask patterns and pick lowest penalty
        const maskFn = [
            (r, c) => (r + c) % 2 === 0,
            (r, c) => r % 2 === 0,
            (r, c) => c % 3 === 0,
            (r, c) => (r + c) % 3 === 0,
            (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
            (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
            (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
            (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
        ];

        let bestMask = 0, bestPenalty = Infinity, bestMat = null;
        for (let m = 0; m < 8; m++) {
            const mat = base.map((row, r) => {
                const out = new Uint8Array(size);
                for (let c = 0; c < size; c++) out[c] = isFunc[r][c] ? row[c] : (row[c] ^ (maskFn[m](r, c) ? 1 : 0));
                return out;
            });

            // Write format bits
            const fb = getFormatBits(eccIdx, m);
            for (let i = 0; i <= 5; i++) mat[8][i] = (fb >>> (14 - i)) & 1;
            mat[8][7] = (fb >>> 8) & 1;
            mat[8][8] = (fb >>> 7) & 1;
            mat[7][8] = (fb >>> 6) & 1;
            for (let i = 0; i <= 5; i++) mat[5 - i][8] = (fb >>> (5 - i)) & 1;
            for (let i = 0; i < 8; i++) mat[8][size - 8 + i] = (fb >>> (7 - i)) & 1;
            for (let i = 0; i < 7; i++) mat[size - 7 + i][8] = (fb >>> (14 - i)) & 1;

            const pen = computePenalty(mat, size);
            if (pen < bestPenalty) { bestPenalty = pen; bestMask = m; bestMat = mat; }
        }

        return { size, version, matrix: bestMat };
    }

    function computePenalty(mat, size) {
        let pen = 0;
        for (let r = 0; r < size; r++) {
            let run = 1;
            for (let c = 1; c < size; c++) {
                if (mat[r][c] === mat[r][c - 1]) { run++; if (run === 5) pen += 3; else if (run > 5) pen += 1; }
                else run = 1;
            }
        }
        for (let c = 0; c < size; c++) {
            let run = 1;
            for (let r = 1; r < size; r++) {
                if (mat[r][c] === mat[r - 1][c]) { run++; if (run === 5) pen += 3; else if (run > 5) pen += 1; }
                else run = 1;
            }
        }
        for (let r = 0; r < size - 1; r++) {
            for (let c = 0; c < size - 1; c++) {
                const v = mat[r][c];
                if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) pen += 3;
            }
        }
        return pen;
    }

    NS.generateMatrix = generateMatrix;
})(window.QrStudio);
