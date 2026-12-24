'use strict';
const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/* ------------------------------------------------------------------ */
/* QR encoder (v2.1 share tools) — written for this repo, zero deps.   */
/* Byte mode, error-correction level M, versions 1-10 (enough for a    */
/* public /s/:slug URL). Produces a module matrix + SVG. Correctness   */
/* is covered by structural tests + codeword/RS re-extraction checks   */
/* in the gate report; camera-scan proof is Waha's phone test.         */
/* ------------------------------------------------------------------ */
const QR_EC_M = { // version: [ecCodewordsPerBlock, [[blockCount, dataCodewordsPerBlock], ...]]
  1: [10, [[1, 16]]], 2: [16, [[1, 28]]], 3: [26, [[1, 44]]],
  4: [18, [[2, 32]]], 5: [24, [[2, 43]]], 6: [16, [[4, 27]]],
  7: [18, [[4, 31]]], 8: [22, [[2, 38], [2, 39]]],
  9: [22, [[3, 36], [2, 37]]], 10: [26, [[4, 43], [1, 44]]],
};
const QR_ALIGNMENT = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
  7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
};
const QR_REMAINDER_BITS = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0 };
const GF_EXP = new Array(512);
const GF_LOG = new Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) { GF_EXP[i] = x; GF_LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();
const gfMul = (a, b) => (a && b) ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0;
function rsGeneratorPoly(degree) {
  // Product of (x - alpha^i) for i=0..degree-1, coefficients highest
  // degree first, leading coefficient 1.
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];                    // multiply by x
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]); // multiply by alpha^i
    }
    poly = next;
  }
  return poly;
}
function rsRemainder(data, ecLength) {
  const gen = rsGeneratorPoly(ecLength);
  const result = new Array(ecLength).fill(0);
  for (const byte of data) {
    const factor = byte ^ result.shift();
    result.push(0);
    for (let i = 0; i < ecLength; i++) result[i] ^= gfMul(gen[i + 1], factor);
  }
  return result;
}
function qrDataCodewords(bytes, version) {
  const [ecPerBlock, groups] = QR_EC_M[version];
  const totalData = groups.reduce((sum, [count, per]) => sum + count * per, 0);
  const bits = [];
  const push = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); };
  push(0b0100, 4); // byte mode
  push(bytes.length, version >= 10 ? 16 : 8);
  for (const b of bytes) push(b, 8);
  const capacityBits = totalData * 8;
  if (bits.length > capacityBits) return null;
  push(0, Math.min(4, capacityBits - bits.length)); // terminator
  while (bits.length % 8) bits.push(0);
  const pads = [0xec, 0x11];
  for (let i = 0; bits.length < capacityBits; i++) push(pads[i % 2], 8);
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let cw = 0;
    for (let j = 0; j < 8; j++) cw = (cw << 1) | bits[i + j];
    codewords.push(cw);
  }
  // Split into blocks, compute EC per block, interleave data then EC.
  const blocks = [];
  let offset = 0;
  for (const [count, per] of groups) {
    for (let i = 0; i < count; i++) {
      const data = codewords.slice(offset, offset + per);
      offset += per;
      blocks.push({ data, ec: rsRemainder(data, ecPerBlock) });
    }
  }
  const out = [];
  const maxData = Math.max(...blocks.map((b) => b.data.length));
  for (let i = 0; i < maxData; i++) for (const b of blocks) if (i < b.data.length) out.push(b.data[i]);
  for (let i = 0; i < ecPerBlock; i++) for (const b of blocks) out.push(b.ec[i]);
  return out;
}
const QR_MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];
function qrFormatBits(mask) {
  const data = (0b00 << 3) | mask; // EC level M indicator = 00
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) ? 0x537 : 0);
  return ((data << 10) | rem) ^ 0x5412;
}
function qrVersionBits(version) {
  let rem = version;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ (((rem >>> 11) & 1) ? 0x1f25 : 0);
  return (version << 12) | rem;
}
function qrBuildMatrix(codewords, version, mask) {
  const size = 17 + version * 4;
  const modules = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunction = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, dark) => {
    if (x >= 0 && x < size && y >= 0 && y < size) { modules[y][x] = !!dark; isFunction[y][x] = true; }
  };
  // Finder patterns + separators
  for (const [fx, fy] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
    for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) {
      const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      set(fx + dx, fy + dy, ring !== 2 && ring !== 4);
    }
  }
  // Timing patterns
  for (let i = 8; i < size - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  // Alignment patterns
  const centers = QR_ALIGNMENT[version];
  for (const cy of centers) for (const cx of centers) {
    const nearFinder = (cx <= 8 && cy <= 8) || (cx >= size - 9 && cy <= 8) || (cx <= 8 && cy >= size - 9);
    if (nearFinder) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  }
  // Reserve format-information cells (filled after masking)
  for (let i = 0; i < 9; i++) { if (!isFunction[8][i]) set(i, 8, false); if (!isFunction[i][8]) set(8, i, false); }
  for (let i = 0; i < 8; i++) { set(size - 1 - i, 8, false); set(8, size - 1 - i, false); }
  set(8, size - 8, true); // dark module
  // Version information (versions >= 7)
  if (version >= 7) {
    const bits = qrVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      set(size - 11 + (i % 3), Math.floor(i / 3), dark);
      set(Math.floor(i / 3), size - 11 + (i % 3), dark);
    }
  }
  // Data placement: two-column zigzag from bottom-right, skipping col 6
  const bits = [];
  for (const cw of codewords) for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
  for (let i = 0; i < QR_REMAINDER_BITS[version]; i++) bits.push(0);
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunction[y][x]) {
          let dark = bitIndex < bits.length ? bits[bitIndex++] === 1 : false;
          if (QR_MASKS[mask](y, x)) dark = !dark;
          modules[y][x] = dark;
        }
      }
    }
  }
  // Format information (both copies)
  const format = qrFormatBits(mask);
  const bit = (i) => ((format >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);
  return modules;
}
function qrPenalty(modules) {
  const size = modules.length;
  let penalty = 0;
  const runPenalty = (line) => {
    let score = 0, runColor = line[0], runLength = 1;
    for (let i = 1; i <= line.length; i++) {
      if (i < line.length && line[i] === runColor) runLength++;
      else {
        if (runLength >= 5) score += 3 + (runLength - 5);
        runColor = line[i]; runLength = 1;
      }
    }
    return score;
  };
  for (let y = 0; y < size; y++) {
    penalty += runPenalty(modules[y]);
    penalty += runPenalty(modules.map((row) => row[y]));
  }
  for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) {
    const c = modules[y][x];
    if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) penalty += 3;
  }
  const patternA = [true, false, true, true, true, false, true, false, false, false, false];
  const patternB = [false, false, false, false, true, false, true, true, true, false, true];
  const matches = (line, i, pattern) => pattern.every((v, j) => line[i + j] === v);
  for (let y = 0; y < size; y++) {
    const row = modules[y];
    const col = modules.map((r) => r[y]);
    for (let i = 0; i + 11 <= size; i++) {
      if (matches(row, i, patternA) || matches(row, i, patternB)) penalty += 40;
      if (matches(col, i, patternA) || matches(col, i, patternB)) penalty += 40;
    }
  }
  let dark = 0;
  for (const row of modules) for (const cell of row) if (cell) dark++;
  const percent = (dark * 100) / (size * size);
  penalty += Math.floor(Math.abs(percent - 50) / 5) * 10;
  return penalty;
}
/** Encode text (UTF-8) as a QR matrix. Returns {version, size, mask, modules} or null if too long. */
function encodeQr(text) {
  const bytes = [...Buffer.from(String(text), 'utf8')];
  for (let version = 1; version <= 10; version++) {
    const codewords = qrDataCodewords(bytes, version);
    if (!codewords) continue;
    let best = null;
    for (let mask = 0; mask < 8; mask++) {
      const modules = qrBuildMatrix(codewords, version, mask);
      const score = qrPenalty(modules);
      if (!best || score < best.score) best = { version, size: modules.length, mask, modules, score };
    }
    return best;
  }
  return null;
}
function qrSvg(text, label) {
  const qr = encodeQr(text);
  if (!qr) return null;
  const quiet = 4;
  const dim = qr.size + quiet * 2;
  let pathData = '';
  for (let y = 0; y < qr.size; y++) {
    let x = 0;
    while (x < qr.size) {
      if (!qr.modules[y][x]) { x++; continue; }
      let run = 1;
      while (x + run < qr.size && qr.modules[y][x + run]) run++;
      pathData += `M${x + quiet} ${y + quiet}h${run}v1h${-run}z`;
      x += run;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" width="320" height="320" role="img" aria-label="${esc(label || text)}"><title>${esc(label || text)}</title><rect width="${dim}" height="${dim}" fill="#ffffff"/><path d="${pathData}" fill="#111827"/></svg>`;
}

module.exports = { encodeQr, qrSvg };
