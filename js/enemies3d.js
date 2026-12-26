/* js/enemies3d.js: the ordinary enemies as smooth toon-shaded figures (load after js/monsters.js).
   Each kind is a small 3D model (swept balls, ellipsoids, flat cloth and blade facets) drawn by a software renderer in the heroes'
   style: depth buffer, two toon bands, crease and cast shadow, rim light from the upper left, a thin ink line, supersampled.
   Unlike the heroes it is NOT rendered every frame: every animation frame of a kind is baked once into sprite sheets at the
   canvas's present scale (one small job per game frame, both facings so the light never flips) and a frame is one drawImage.
   Until a kind's sheets are complete, at canvas scale 1, or with window.E3D off (F9, saved as 'askfall.e3d'), the old
   pixel enemy draws exactly as before. Display only: reads enemy state, writes nothing but the '_' reach fields the old
   drawing also wrote. */
(function () {
'use strict';
const M = Math, sin = M.sin, cos = M.cos, abs = M.abs, min = M.min, max = M.max, sqrt = M.sqrt, PI = M.PI, TAU = PI * 2, floor = M.floor, ceil = M.ceil, round = M.round;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ez = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
const win = typeof window !== 'undefined' ? window : globalThis;
{ let on = true; try { if (win.localStorage && win.localStorage.getItem('askfall.e3d') === '0') on = false; } catch (e) { } if (typeof win.E3D !== 'boolean') win.E3D = on; }
const now = () => win.E3D_NOW ? win.E3D_NOW() : (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const newCv = (w, h) => { const c = typeof mk === 'function' ? mk(w, h) : document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ───────────── render buffer (one figure box, game pixels GW x GH, feet at GOX, GOY) ───────────── */
const GW = 128, GH = 96, GOX = 60, GOY = 82, AA = 2;
let S = 0, BW = 0, BH = 0, MARG = 0, zb, mt, nX, nY, nZ, col, bx0, by0, bx1, by1, BUF = null;
function useBuf(out) { const s = out * AA; if (BUF && BUF.s === s) return; const w = GW * s, h = GH * s;
  BUF = { s, zb: new Float32Array(w * h), mt: new Uint8Array(w * h), nx: new Int8Array(w * h), ny: new Int8Array(w * h), nz: new Int8Array(w * h), col: new Uint32Array(w * h) };
  S = s; BW = w; BH = h; MARG = 5 * s; zb = BUF.zb; mt = BUF.mt; nX = BUF.nx; nY = BUF.ny; nZ = BUF.nz; col = BUF.col; }
function clearBuf() { zb.fill(-1e9); mt.fill(0); col.fill(0); bx0 = BW; by0 = BH; bx1 = 0; by1 = 0; }
function rSeg(ax, ay, az, ra, bx, by, bz, rb, m) {
  let dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
  if (l2 < 0.04) { if (bz + rb > az + ra) { ax = bx; ay = by; az = bz; ra = rb; } dx = dy = 0; rb = ra; bz = az; }
  const R = ra > rb ? ra : rb, il = l2 < 0.04 ? 0 : 1 / l2, dz = bz - az, dr = rb - ra;
  let x0 = floor(min(ax, bx) - R), x1 = ceil(max(ax, bx) + R), y0 = floor(min(ay, by) - R), y1 = ceil(max(ay, by) + R);
  if (x0 < MARG) x0 = MARG; if (y0 < MARG) y0 = MARG; if (x1 > BW - MARG) x1 = BW - MARG; if (y1 > BH - MARG) y1 = BH - MARG; if (x0 >= x1 || y0 >= y1) return;
  if (x0 < bx0) bx0 = x0; if (y0 < by0) by0 = y0; if (x1 > bx1) bx1 = x1; if (y1 > by1) by1 = y1;
  for (let y = y0; y < y1; y++) { const py = y + 0.5 - ay; let i = y * BW + x0;
    for (let x = x0; x < x1; x++, i++) { const px = x + 0.5 - ax; let t = (px * dx + py * dy) * il; if (t < 0) t = 0; else if (t > 1) t = 1;
      const qx = px - t * dx, qy = py - t * dy, r = ra + t * dr, d2 = qx * qx + qy * qy; if (d2 >= r * r) continue;
      const hh = sqrt(r * r - d2), z = az + t * dz + hh; if (z <= zb[i]) continue; zb[i] = z; mt[i] = m; const k = 127 / r; nX[i] = qx * k; nY[i] = qy * k; nZ[i] = hh * k; } }
}
const EA = new Float64Array(9);
function rEll(cx, cy, cz, m) {
  const a0 = EA[0], a1 = EA[1], a2 = EA[2], b0 = EA[3], b1 = EA[4], b2 = EA[5], c0 = EA[6], c1 = EA[7], c2 = EA[8];
  const ex = sqrt(a0 * a0 + b0 * b0 + c0 * c0), ey = sqrt(a1 * a1 + b1 * b1 + c1 * c1);
  let x0 = floor(cx - ex), x1 = ceil(cx + ex), y0 = floor(cy - ey), y1 = ceil(cy + ey);
  if (x0 < MARG) x0 = MARG; if (y0 < MARG) y0 = MARG; if (x1 > BW - MARG) x1 = BW - MARG; if (y1 > BH - MARG) y1 = BH - MARG; if (x0 >= x1 || y0 >= y1) return;
  const det = a0 * (b1 * c2 - b2 * c1) - b0 * (a1 * c2 - a2 * c1) + c0 * (a1 * b2 - a2 * b1); if (abs(det) < 1e-9) return; const id = 1 / det;
  const i00 = (b1 * c2 - b2 * c1) * id, i01 = (c0 * b2 - b0 * c2) * id, i02 = (b0 * c1 - c0 * b1) * id,
    i10 = (c1 * a2 - a1 * c2) * id, i11 = (a0 * c2 - c0 * a2) * id, i12 = (c0 * a1 - a0 * c1) * id,
    i20 = (a1 * b2 - b1 * a2) * id, i21 = (b0 * a2 - a0 * b2) * id, i22 = (a0 * b1 - b0 * a1) * id;
  const wa = i02 * i02 + i12 * i12 + i22 * i22, iw = 1 / wa;
  if (x0 < bx0) bx0 = x0; if (y0 < by0) by0 = y0; if (x1 > bx1) bx1 = x1; if (y1 > by1) by1 = y1;
  for (let y = y0; y < y1; y++) { const py = y + 0.5 - cy, px0 = x0 + 0.5 - cx; let u0 = i00 * px0 + i01 * py, u1 = i10 * px0 + i11 * py, u2 = i20 * px0 + i21 * py, i = y * BW + x0;
    for (let x = x0; x < x1; x++, i++, u0 += i00, u1 += i10, u2 += i20) { const b = u0 * i02 + u1 * i12 + u2 * i22, c = u0 * u0 + u1 * u1 + u2 * u2 - 1, ds = b * b - wa * c; if (ds <= 0) continue;
      const z = (-b + sqrt(ds)) * iw, zz = cz + z; if (zz <= zb[i]) continue; const q0 = u0 + z * i02, q1 = u1 + z * i12, q2 = u2 + z * i22;
      let gx = i00 * q0 + i10 * q1 + i20 * q2, gy = i01 * q0 + i11 * q1 + i21 * q2, gz = i02 * q0 + i12 * q1 + i22 * q2; const k = 127 / sqrt(gx * gx + gy * gy + gz * gz);
      zb[i] = zz; mt[i] = m; nX[i] = gx * k; nY[i] = gy * k; nZ[i] = gz * k; } }
}
function rTri(x0, y0, z0, x1, y1, z1, x2, y2, z2, m) {
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(det) < 0.02) return; const id = 1 / det;
  const zx = ((z1 - z0) * (y2 - y0) - (z2 - z0) * (y1 - y0)) * id, zy = ((z2 - z0) * (x1 - x0) - (z1 - z0) * (x2 - x0)) * id;
  let ys = ceil(min(y0, y1, y2) - 0.5), ye = ceil(max(y0, y1, y2) - 0.5); if (ys < MARG) ys = MARG; if (ye > BH - MARG) ye = BH - MARG; if (ys >= ye) return;
  const k = 127 / sqrt(zx * zx + zy * zy + 1), fx = -zx * k, fy = -zy * k, fz = k;
  for (let y = ys; y < ye; y++) { const yc = y + 0.5; let xl = 1e9, xr = -1e9, x;
    if ((y0 <= yc) !== (y1 <= yc)) { x = x0 + (yc - y0) * (x1 - x0) / (y1 - y0); if (x < xl) xl = x; if (x > xr) xr = x; }
    if ((y1 <= yc) !== (y2 <= yc)) { x = x1 + (yc - y1) * (x2 - x1) / (y2 - y1); if (x < xl) xl = x; if (x > xr) xr = x; }
    if ((y2 <= yc) !== (y0 <= yc)) { x = x2 + (yc - y2) * (x0 - x2) / (y0 - y2); if (x < xl) xl = x; if (x > xr) xr = x; }
    let xs = ceil(xl - 0.5), xe = ceil(xr - 0.5); if (xs < MARG) xs = MARG; if (xe > BW - MARG) xe = BW - MARG; if (xs >= xe) continue;
    if (xs < bx0) bx0 = xs; if (xe > bx1) bx1 = xe; if (y < by0) by0 = y; if (y + 1 > by1) by1 = y + 1;
    let z = z0 + (xs + 0.5 - x0) * zx + (yc - y0) * zy, i = y * BW + xs;
    for (x = xs; x < xe; x++, i++, z += zx) { if (z <= zb[i]) continue; zb[i] = z; mt[i] = m; nX[i] = fx; nY[i] = fy; nZ[i] = fz; } }
}

/* ───────────── materials: shadow, mid, light, specular amount, specular threshold, rim amount, emissive ───────────── */
const hx3 = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const MS = 16, MC = new Float32Array(32 * MS); let RIMC = [168, 192, 210];
function setMats(L, rimHex) { RIMC = hx3(rimHex); for (let m = 1; m < L.length; m++) { const d = L[m], o = m * MS; for (let k = 0; k < 3; k++) { const c = hx3(d[k]); MC[o + k * 3] = c[0]; MC[o + k * 3 + 1] = c[1]; MC[o + k * 3 + 2] = c[2]; } MC[o + 9] = d[3]; MC[o + 10] = d[4]; MC[o + 11] = d[5]; MC[o + 12] = d[6]; } }
const LX = -0.5 / 1.0037, LY = -0.74 / 1.0037, LZ = 0.46 / 1.0037, HL = sqrt(LX * LX + LY * LY + (LZ + 1) * (LZ + 1)), HX = LX / HL, HY = LY / HL, HZ = (LZ + 1) / HL;
const INK = 0xff0c080a >>> 0;
function shadeBuf() {
  const a = max(1, round(S * 0.8)), wI = max(1, round(S * 0.36)), aB = a * BW, wB = wI * BW, iS = 1 / S, k127 = 1 / 127;
  const sd1 = S * 1.6, s1 = round(-0.56 * sd1) + round(-0.83 * sd1) * BW, sd2 = S * 3.4, s2 = round(-0.56 * sd2) + round(-0.83 * sd2) * BW;
  const X0 = max(MARG, bx0 - wI - 1), X1 = min(BW - MARG, bx1 + wI + 1), Y0 = max(MARG, by0 - wI - 1), Y1 = min(BH - MARG, by1 + wI + 1); bx0 = X0; bx1 = X1; by0 = Y0; by1 = Y1;
  const rr = RIMC[0], rg = RIMC[1], rb = RIMC[2];
  for (let y = Y0; y < Y1; y++) { let i = y * BW + X0;
    for (let x = X0; x < X1; x++, i++) { const m = mt[i]; if (!m) { col[i] = 0; continue; }
      const z = zb[i], o = m * MS, nx = nX[i] * k127, ny = nY[i] * k127, nz = nZ[i] * k127; let r, gg, b;
      if (MC[o + 12]) { const k = 0.25 + 0.75 * nz * nz; r = MC[o] + (MC[o + 6] - MC[o]) * k; gg = MC[o + 1] + (MC[o + 7] - MC[o + 1]) * k; b = MC[o + 2] + (MC[o + 8] - MC[o + 2]) * k; }
      else {
        const d = nx * LX + ny * LY + nz * LZ;
        const d0 = (zb[i - a] - z) * iS, d1 = (zb[i + a] - z) * iS, d2 = (zb[i - aB] - z) * iS, d3 = (zb[i + aB] - z) * iS;
        let occ = 0, big = 0, q; q = d0 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d1 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d2 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d3 - 0.35; if (q > 0) { occ += (q > 1.6 ? 1.6 : q) * 0.6; if (q > big) big = q; }
        occ *= 0.14; let lit = d;
        if (d > -0.1) { let sh = (zb[i + s1] - z) * iS - 1.5; if (sh > 0) lit -= (sh > 1 ? 1 : sh) * 0.75; sh = (zb[i + s2] - z) * iS - 2.6; if (sh > 0) lit -= (sh > 1 ? 1 : sh) * 0.75; }
        let w1 = (lit + 0.16) * 4.2; w1 = w1 < 0 ? 0 : w1 > 1 ? 1 : w1; w1 = w1 * w1 * (3 - 2 * w1);
        let w2 = (lit - 0.42) * 4.6; w2 = w2 < 0 ? 0 : w2 > 1 ? 1 : w2; w2 = w2 * w2 * (3 - 2 * w2);
        r = MC[o] + (MC[o + 3] - MC[o]) * w1 + (MC[o + 6] - MC[o + 3]) * w2; gg = MC[o + 1] + (MC[o + 4] - MC[o + 1]) * w1 + (MC[o + 7] - MC[o + 4]) * w2; b = MC[o + 2] + (MC[o + 5] - MC[o + 2]) * w1 + (MC[o + 8] - MC[o + 5]) * w2;
        const sa = MC[o + 9]; if (sa > 0 && lit > 0.2) { let sp = (nx * HX + ny * HY + nz * HZ - MC[o + 10]) * 30; if (sp > 0) { sp = (sp > 1 ? 1 : sp) * sa; r += (250 - r) * sp; gg += (244 - gg) * sp; b += (230 - b) * sp; } }
        if (occ > 0) { const k = 1 - (occ > 0.6 ? 0.6 : occ); r *= k; gg *= k; b *= k * 1.03; }
        { let f = (0.52 - nz) * 3.2; if (f > 0) { let side = (-nx * 0.62 - ny * 0.78 + 0.25) * 1.6; if (side > 0) { f = (f > 1 ? 1 : f) * (side > 1 ? 1 : side) * MC[o + 11] * 0.85; r += (rr - r) * f; gg += (rg - gg) * f; b += (rb - b) * f; } } }
        if (big > 1.15) { if ((zb[i - wI] - z) * iS > 1.1 || (zb[i + wI] - z) * iS > 1.1 || (zb[i - wB] - z) * iS > 1.1 || (zb[i + wB] - z) * iS > 1.1) { r += (12 - r) * 0.8; gg += (9 - gg) * 0.8; b += (14 - b) * 0.8; } }
      }
      col[i] = (0xff000000 | ((b > 255 ? 255 : b) << 16) | ((gg > 255 ? 255 : gg) << 8) | (r > 255 ? 255 : r)) >>> 0; } }
  for (let y = Y0; y < Y1; y++) { let i = y * BW + X0; for (let x = X0; x < X1; x++, i++) { if (!mt[i]) continue;
      if (!mt[i - 1]) for (let k = 1; k <= wI; k++) { if (mt[i - k]) break; col[i - k] = INK; }
      if (!mt[i + 1]) for (let k = 1; k <= wI; k++) { if (mt[i + k]) break; col[i + k] = INK; }
      if (!mt[i - BW]) for (let k = 1; k <= wI; k++) { if (mt[i - k * BW]) break; col[i - k * BW] = INK; }
      if (!mt[i + BW]) for (let k = 1; k <= wI; k++) { if (mt[i + k * BW]) break; col[i + k * BW] = INK; } } }
}
/* resolve the figure's bounding box to an ImageData (coverage becomes alpha). Returns { im, x, y, w, h } in output pixels or null */
function resolve(cx) {
  const ox0 = floor(bx0 / AA), oy0 = floor(by0 / AA), ox1 = ceil(bx1 / AA), oy1 = ceil(by1 / AA), w = ox1 - ox0, h = oy1 - oy0; if (w <= 0 || h <= 0) return null;
  const im = cx.createImageData(w, h), o32 = new Uint32Array(im.data.buffer), inv = 255 / (AA * AA);
  for (let oy = 0; oy < h; oy++) for (let ox = 0; ox < w; ox++) { let r = 0, gg = 0, b = 0, c = 0; const base = (oy + oy0) * AA * BW + (ox + ox0) * AA;
      for (let sy = 0; sy < AA; sy++) { let i = base + sy * BW; for (let sx = 0; sx < AA; sx++, i++) { const v = col[i]; if (v) { r += v & 255; gg += (v >> 8) & 255; b += (v >> 16) & 255; c++; } } }
      if (c) { const ic = 1 / c; o32[oy * w + ox] = ((round(c * inv) << 24) | (round(b * ic) << 16) | (round(gg * ic) << 8) | round(r * ic)) >>> 0; } }
  return { im, x: ox0, y: oy0, w, h };
}

/* ───────────── view and model kit. Model space: x forward, y up, z towards the viewer; feet at (0, 0). ───────────── */
let VF = 1, VC = 1, VS = 0, VK = 1, TX = 0, TY = 0, TZ = 0;
function setView(F, yaw, k) { VF = F; VC = cos(yaw); VS = sin(yaw); VK = k || 1; S = BUF.s * VK; }   /* k: the figure's size; S is the model unit in samples while a figure is drawn */
function tv(x, y, z) { TX = GOX * BUF.s + VF * (x * VC - z * VS) * S; TY = GOY * BUF.s - y * S; TZ = (x * VS + z * VC) * S; }
function seg(x1, y1, z1, r1, x2, y2, z2, r2, m) { tv(x1, y1, z1); const x = TX, y = TY, z = TZ; tv(x2, y2, z2); rSeg(x, y, z, r1 * S, TX, TY, TZ, r2 * S, m); }
function ell(x, y, z, th, rx, ry, rz, m) { const c = cos(th), s = sin(th);
  EA[0] = VF * rx * c * VC * S; EA[1] = -rx * s * S; EA[2] = rx * c * VS * S; EA[3] = VF * -ry * s * VC * S; EA[4] = -ry * c * S; EA[5] = -ry * s * VS * S; EA[6] = VF * -rz * VS * S; EA[7] = 0; EA[8] = rz * VC * S;
  tv(x, y, z); rEll(TX, TY, TZ, m); }
const Q = new Float64Array(12);
function qp(k, x, y, z) { tv(x, y, z); Q[k * 3] = TX; Q[k * 3 + 1] = TY; Q[k * 3 + 2] = TZ; }
function tri(a, b, c, m) { a *= 3; b *= 3; c *= 3; rTri(Q[a], Q[a + 1], Q[a + 2], Q[b], Q[b + 1], Q[b + 2], Q[c], Q[c + 1], Q[c + 2], m); }
function quad(m) { tri(0, 1, 2, m); tri(0, 2, 3, m); }
const IK = [0, 0];
function ik(ax, ay, tx, ty, l1, l2, dir) { let dx = tx - ax, dy = ty - ay, d = sqrt(dx * dx + dy * dy) || 1e-6; const mx = l1 + l2 - 0.05; if (d > mx) { dx *= mx / d; dy *= mx / d; d = mx; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - a * a)); IK[0] = ax + dx * a / d - dy * h / d * dir; IK[1] = ay + dy * a / d + dx * h / d * dir; return [ax + dx, ay + dy]; }
/* a hanging rag: a chain of quads from an anchor edge (x0..x1 at height y, depth z), swung by sw, with a torn end */
function rag(x0, x1, y, z, len, sw, m, torn, zs) { const n = 3, l = len / n, m2 = m + 1; let ax = x0, bx = x1, ay = y; const az = z, bz = z + (zs || 0), mz = (az + bz) / 2 + 0.9;
  for (let i = 1; i <= n; i++) { const an = sw * (0.4 + 0.6 * i), dx = -sin(an) * l, dy = -cos(an) * l, k = 1 - 0.08 * i, mx = (ax + bx) / 2 + dx, hw = (x1 - x0) / 2 * k, last = i === n;
    const cx = mx - hw, ex = mx + hw, y1 = ay + dy, am = (ax + bx) / 2 + 0.25 * (bx - ax) * sin(i * 2.4), em = mx + 0.25 * hw * sin(i * 2.4 + 2.4);
    if (!last) { qp(0, ax, ay, az); qp(1, am, ay, mz); qp(2, em, y1, mz); qp(3, cx, y1, az); quad(m); qp(0, am, ay, mz); qp(1, bx, ay, bz); qp(2, ex, y1, bz); qp(3, em, y1, mz); quad(m2); }
    else { const ta = torn > 0 ? torn : 0, tb = torn < 0 ? -torn : 0; qp(0, ax, ay, az); qp(1, am, ay, mz); qp(2, cx + hw * 0.35, y1 - ta - 0.6, az); tri(0, 1, 2, m); qp(0, am, ay, mz); qp(1, bx, ay, bz); qp(2, ex - hw * 0.3, y1 - tb - 0.6, bz); tri(0, 1, 2, m2); }
    ax = cx; bx = ex; ay = y1; } }

/* ───────────── poses and clips ───────────── */
function mkPose(base, o) { const p = {}; for (const k in base) p[k] = base[k]; if (o) for (const k in o) p[k] = o[k]; return p; }
const EASE = { io: ez, lin: u => u, in: u => u * u, out: u => 1 - (1 - u) * (1 - u), snap: u => 1 - (1 - u) ** 3, back: u => { const c = 1.7; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; } };
/* keys: [t, overrides of the base pose, ease into this key]. Values not named in a key are the base pose's. */
function seq(base, keys) { const K = keys.map(k => ({ t: k[0], p: mkPose(base, k[1]), e: EASE[k[2] || 'io'] }));
  return u => { const n = K.length; if (u <= K[0].t) return K[0].p; if (u >= K[n - 1].t) return K[n - 1].p; let i = 0; while (i < n - 2 && u >= K[i + 1].t) i++;
    const a = K[i], b = K[i + 1], w = b.e(clamp((u - a.t) / (b.t - a.t), 0, 1)), p = {}; for (const k in a.p) p[k] = a.p[k] + (b.p[k] - a.p[k]) * w; return p; }; }

/* ═════════════ ASKHAMN (husk): a gaunt corpse bent under its hump, skull carried low, chest torn open on its ribs and one
   red heart, burial rags hanging from the hump and the hips, and the near forearm bound with rags to a long bone scythe. ═════════════ */
const HUSK_M = [null,
  ['#352d38', '#958a8c', '#e0d4c0', 0.0, 1, 0.9, 0],     // 1 ash flesh
  ['#2a232e', '#685d62', '#a2958c', 0.0, 1, 0.6, 0],     // 2 ash flesh, far side
  ['#4e453e', '#a89f88', '#efe7cf', 0.25, 0.93, 1.0, 0], // 3 bone
  ['#7c7566', '#d2cab2', '#fff8e4', 0.7, 0.9, 1.0, 0],   // 4 honed bone (the blade's edge)
  ['#100c14', '#2a2030', '#46384a', 0.0, 1, 0.6, 0],     // 5 burial rag, lit fold
  ['#0c0910', '#1e1724', '#33283a', 0.0, 1, 0.5, 0],     // 6 burial rag, shaded fold
  ['#0c0306', '#26080e', '#3e0c14', 0.0, 1, 0.0, 0],     // 7 the open chest
  ['#8c1420', '#d8303a', '#ff7a5a', 0, 1, 0, 1],         // 8 heart
  ['#ff4a32', '#ff6a48', '#ffe0b0', 0, 1, 0, 1],         // 9 eye
  ['#150c10', '#38262a', '#5c4244', 0.0, 1, 0.5, 0],     // 10 bindings
  ['#3a332e', '#8a8270', '#cfc7ae', 0.15, 0.94, 0.9, 0], // 11 old bone (far claw, vertebrae, jaw)
  ['#100a0e', '#1c1218', '#2c1e26', 0.0, 1, 0.3, 0],     // 12 lank hair, sockets
  ['#1a1422', '#40344a', '#6a5a70', 0.0, 1, 0.8, 0],     // 13 shroud, lit fold
  ['#130e1a', '#2c2434', '#4a3e52', 0.0, 1, 0.6, 0]];    // 14 shroud, shaded fold
const HUSK_IDLE = { px: -6, py: 15.5, l1: 0.35, l2: 1.0, na: -0.25, hp: -0.3, jaw: 0.15, nx: 1, ny: 0, np: 0, fx: -7, fy: 0, fp: 0, ax: 4.5, ay: -11, ba: -0.5, ox: 6, oy: -8, sw: 0, yw: 0 };
const TIP = [0, 0], HK = 1.16;   // drawn 16 % larger than the old sprite (its hit box is unchanged)
function huskDraw(P, F) {
  setView(F, 0.5 + P.yw, HK);
  const px = P.px, py = P.py, s1 = sin(P.l1), c1 = cos(P.l1), s2 = sin(P.l2), c2 = cos(P.l2);
  const mx = px + 7.5 * s1, my = py + 7.5 * c1, shx = mx + 8.5 * s2, shy = my + 8.5 * c2, bnx = -c2, bny = s2;   // (bnx, bny): out of the back
  const sw = P.sw;
  // far leg, far arm (behind the body)
  { const hx = px + 0.4, hy = py - 1, t = ik(hx, hy, P.fx, P.fy + 1.3, 8.3, 8.7, -1), kx = IK[0], ky = IK[1];
    seg(hx, hy, -2.5, 1.9, kx, ky, -2.7, 1.45, 2); seg(kx, ky, -2.7, 1.4, t[0], t[1], -2.6, 1.0, 2); seg(kx + (t[0] - kx) * 0.45, ky + (t[1] - ky) * 0.45, -2.6, 1.45, t[0], t[1], -2.6, 1.25, 10);
    seg(t[0] - 0.9, t[1] - 0.3, -2.6, 1.15, t[0] + 3.6 * cos(P.fp), t[1] - 0.45 + 3.6 * sin(P.fp), -2.8, 0.8, 2); }
  { const ax = shx - 0.8, ay = shy - 1.6, t = ik(ax, ay, ax + P.ox, ay + P.oy, 6.6, 6.2, 1), ex = IK[0], ey = IK[1], dx = t[0] - ex, dy = t[1] - ey, dl = sqrt(dx * dx + dy * dy) || 1, ux = dx / dl, uy = dy / dl;
    seg(ax, ay, -4.3, 1.5, ex, ey, -4.6, 1.1, 2); seg(ex, ey, -4.6, 1.1, t[0], t[1], -4.4, 0.85, 2);
    for (let i = -1; i <= 1; i++) { const an = i * 0.42 + 0.25, cx = ux * cos(an) - uy * sin(an), cy = ux * sin(an) + uy * cos(an); seg(t[0], t[1], -4.4 + i * 0.5, 0.6, t[0] + cx * 3.1, t[1] + cy * 3.1, -4.2 + i * 0.9, 0.28, 11); } }
  // rags behind the back, from under the hump (they trail and swing)
  { const rx = shx + bnx * 4.6 - s2 * 3.2, ry = shy + bny * 4.6 - c2 * 3.2; rag(rx - 3.2, rx + 0.2, ry, -1.6, 12.5, sw * 1.2 - 0.14, 13, 2.2, 0.6); rag(rx - 1.0, rx + 2.6, ry + 0.6, 1.6, 9.5, sw - 0.04, 13, -2.0, 0.6); rag(px - 5.2, px - 1.6, py + 0.8, -0.6, 10.5, sw * 1.1 - 0.1, 5, -2.4, 1.0); }
  // pelvis, waist, rib cage, hump
  ell(px, py, 0, P.l1, 3.3, 3.5, 3.4, 5);
  seg(px + 1.4 * s1, py + 1.4 * c1, 0, 2.5, mx, my, 0, 2.7, 1);
  const rcx = mx + 4.4 * s2, rcy = my + 4.4 * c2;
  ell(rcx, rcy, 0, PI / 2 - P.l2, 5.6, 4.5, 4.3, 1);
  ell(shx + bnx * 1.9 - s2 * 1.6, shy + bny * 1.9 - c2 * 1.6, 0, PI / 2 - P.l2 - 0.3, 4.8, 3.7, 4.4, 1);
  ell(shx + bnx * 2.7 - s2 * 2.2, shy + bny * 2.7 - c2 * 2.2, 0, PI / 2 - P.l2 - 0.3, 4.6, 3.4, 4.7, 13);   // the shroud lying over the hump
  for (let i = 0; i < 4; i++) { const k = 1.5 + i * 2.5, o = 3.6 + (i > 1 ? 0.8 : 0); ell(mx + k * s2 + bnx * o, my + k * c2 + bny * o, 0, 0, 1.05, 1.05, 1.0, 11); }   // vertebrae through the cloth
  // the open chest: a dark hollow, the heart in it, four ribs across
  { const fx = -bnx, fy = -bny, cx = rcx + fx * 1.5 - s2 * 0.2, cy = rcy + fy * 1.5 - c2 * 0.2; ell(cx, cy, 2.5, PI / 2 - P.l2, 3.3, 2.7, 2.35, 7); ell(cx + fx * 0.3, cy + fy * 0.3, 4.0, 0, 1.45, 1.6, 1.2, 8);
    for (let i = 0; i < 4; i++) { const k = 2.5 - i * 1.55, x0 = cx + s2 * k - fx * 2.6, y0 = cy + c2 * k - fy * 2.6; seg(x0, y0, 4.3, 0.5, x0 + fx * 2.6 - s2 * 0.5, y0 + fy * 2.6 - c2 * 0.5, 5.3, 0.45, 3); seg(x0 + fx * 2.6 - s2 * 0.5, y0 + fy * 2.6 - c2 * 0.5, 5.3, 0.45, x0 + fx * 4.7 - s2 * 1.3, y0 + fy * 4.7 - c2 * 1.3, 4.2, 0.4, 3); } }
  // hip rags: one on the near thigh, one in front
  rag(px - 2.8, px + 1.0, py + 0.8, 3.6, 8.5, sw * 0.8, 5, 2.0, 0.3); rag(px + 1.2, px + 4.0, py + 1.2, 1.5, 7, sw * 0.9 + 0.08, 5, -1.6, 1.2);
  // near leg
  { const hx = px - 0.4, hy = py - 1, t = ik(hx, hy, P.nx, P.ny + 1.3, 8.3, 8.7, -1), kx = IK[0], ky = IK[1];
    seg(hx, hy, 2.5, 2.0, kx, ky, 2.7, 1.5, 1); seg(kx, ky, 2.7, 1.45, t[0], t[1], 2.6, 1.05, 1); ell(kx, ky, 2.9, 0, 1.5, 1.5, 1.4, 1); seg(kx + (t[0] - kx) * 0.5, ky + (t[1] - ky) * 0.5, 2.6, 1.5, t[0], t[1], 2.6, 1.3, 10);
    seg(t[0] - 0.9, t[1] - 0.3, 2.6, 1.2, t[0] + 3.8 * cos(P.np), t[1] - 0.45 + 3.8 * sin(P.np), 2.9, 0.85, 1); }
  // neck and skull
  { const cn = cos(P.na), sn = sin(P.na), hx = shx + 5.0 * cn, hy = shy + 5.0 * sn - 0.6, c = cos(P.hp), s = sin(P.hp), L = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    seg(shx - 0.4, shy - 0.8, 0, 1.9, hx - 1.4 * c, hy - 1.4 * s, 0, 1.4, 1);
    let p = L(-2.6, 1.2), q = L(-4.4 - sw * 3, -3.2); seg(p[0], p[1], 1.2, 0.8, q[0], q[1], 1.6, 0.35, 12); p = L(-3.0, 0.2); q = L(-4.0 - sw * 3, -4.4); seg(p[0], p[1], -0.8, 0.8, q[0], q[1], -0.6, 0.3, 12);
    ell(hx, hy, 0, P.hp, 3.4, 2.9, 2.9, 3); p = L(2.8, -1.25); ell(p[0], p[1], 0, P.hp - 0.12, 2.5, 1.35, 1.8, 3); p = L(1.3, -1.7); ell(p[0], p[1], 1.5, P.hp, 1.5, 0.75, 0.8, 12);
    p = L(1.5, 0.15); ell(p[0], p[1], 1.9, P.hp - 0.2, 1.5, 1.2, 1.0, 12); p = L(1.8, 0.1); ell(p[0], p[1], 2.5, 0, 0.6, 0.6, 0.5, 9); p = L(4.4, -0.8); ell(p[0], p[1], 0.9, 0, 0.5, 0.6, 0.7, 12);
    const jw = P.jaw; p = L(0.2, -2.4); q = L(4.2, -2.8 - jw * 2.6); seg(p[0], p[1], 0, 1.0, q[0], q[1], 0, 0.75, 11); p = L(-0.6, -0.8); q = L(0.2, -2.4); seg(p[0], p[1], 1.6, 0.8, q[0], q[1], 1.3, 0.8, 11); }
  // the scythe arm: shoulder, bound forearm, and the bone blade grown from the wrist
  { const ax = shx - 0.6, ay = shy - 1.4, t = ik(ax, ay, ax + P.ax, ay + P.ay, 7.2, 6.8, -1), ex = IK[0], ey = IK[1], wx = t[0], wy = t[1];
    ell(ax, ay, 4.2, 0, 2.2, 2.2, 2.0, 1); seg(ax, ay, 4.4, 1.7, ex, ey, 4.9, 1.25, 1); seg(ex, ey, 4.9, 1.3, wx, wy, 5.0, 1.2, 1); seg(ex + (wx - ex) * 0.4, ey + (wy - ey) * 0.4, 5.0, 1.55, wx, wy, 5.0, 1.6, 10);
    const L = 21, n = 6, ba = P.ba, bx = [], by = [], dx = [], dy = []; let x = wx, y = wy;
    for (let i = 0; i <= n; i++) { const an = ba - 0.62 * (i / n) * (i / n); dx.push(cos(an)); dy.push(sin(an)); bx.push(x); by.push(y); x += cos(an) * L / n; y += sin(an) * L / n; }
    ell(wx, wy, 5.0, ba, 2.1, 1.7, 1.5, 3);
    for (let i = 0; i < n; i++) { const w0 = (i === 0 ? 1.5 : 2.1) * (1 - 0.1 * i), w1 = i === n - 1 ? 0 : 2.1 * (1 - 0.1 * (i + 1)), z = 5.0;
      const ux0 = -dy[i], uy0 = dx[i], ux1 = -dy[i + 1], uy1 = dx[i + 1];   // towards the back of the blade (up when it points forward)
      qp(0, bx[i] + ux0 * w0 * 0.9, by[i] + uy0 * w0 * 0.9, z - 0.3); qp(1, bx[i + 1] + ux1 * w1 * 0.9, by[i + 1] + uy1 * w1 * 0.9, z - 0.3); qp(2, bx[i + 1], by[i + 1], z + 0.7); qp(3, bx[i], by[i], z + 0.7); quad(3);
      qp(0, bx[i], by[i], z + 0.7); qp(1, bx[i + 1], by[i + 1], z + 0.7); qp(2, bx[i + 1] - ux1 * w1 * 1.1, by[i + 1] - uy1 * w1 * 1.1, z - 0.2); qp(3, bx[i] - ux0 * w0 * 1.1, by[i] - uy0 * w0 * 1.1, z - 0.2); quad(4); }
    TIP[0] = (bx[n] * VC - 5.0 * VS) * HK; TIP[1] = by[n] * HK; }
}
const hw = p => p * TAU;
function huskWalk(p) { const q = mkPose(HUSK_IDLE), foot = (ph, lift) => { ph -= floor(ph); if (ph < 0.6) { const k = ph / 0.6, off = k > 0.8 ? (k - 0.8) / 0.2 : 0; return [3 - 20 / HK * ph, off * off * 1.1, k < 0.12 ? 0.22 * (1 - k / 0.12) : -0.45 * off * off]; } const u = (ph - 0.6) / 0.4, e = ez(u); return [3 - 12 / HK + 12 / HK * e, 1.1 * (1 - u) * (1 - u) + lift * sin(PI * u), -0.45 * (1 - u) * (1 - u) + 0.22 * u * u + (-0.35) * sin(PI * u)]; };
  const a = foot(p, 3.0), b = foot(p + 0.5, 1.9); q.nx = a[0]; q.ny = a[1]; q.np = a[2]; q.fx = b[0] - 1; q.fy = b[1]; q.fp = b[2];
  q.px = -6.4 + 0.5 * sin(hw(p)); q.py = 15.1 + 0.65 * cos(hw(2 * p) - 0.5) - 0.5 * max(0, sin(hw(p) + 0.6)); q.l1 = 0.4; q.l2 = 1.06 + 0.06 * sin(hw(2 * p) + 0.4); q.na = -0.22 + 0.09 * sin(hw(2 * p) - 0.5); q.hp = -0.3 + 0.07 * sin(hw(2 * p) - 1.1);
  q.jaw = 0.25 + 0.15 * sin(hw(p)); q.ax = 4.5 + 2.4 * sin(hw(p) + 0.3); q.ay = -11 + 0.5 * cos(hw(2 * p)); q.ba = -0.46 + 0.08 * sin(hw(p) - 0.4); q.ox = 6 - 2.6 * sin(hw(p) + 0.3); q.oy = -8 + 0.8 * cos(hw(2 * p)); q.sw = -0.3 + 0.11 * sin(hw(2 * p) - 1.3); return q; }
function huskIdle(u) { const q = mkPose(HUSK_IDLE), b = sin(hw(u)); q.py = 15.5 + 0.28 * b; q.l2 = 1.0 + 0.035 * b; q.na = -0.25 - 0.05 * sin(hw(u) - 0.9); q.hp = -0.3 + 0.05 * sin(hw(u) - 1.6); q.ax = 4.5 + 0.5 * sin(hw(u) - 1.2); q.ay = -11 + 0.3 * b; q.ba = -0.5 + 0.035 * sin(hw(u) - 0.7);
  q.jaw = 0.15 + 0.14 * max(0, sin(hw(u) - 0.4)); q.ox = 6 + 0.6 * sin(hw(u) - 2); q.oy = -8 + 0.35 * b; q.sw = 0.06 * sin(hw(u) - 1.5); return q; }
const H_REAR = { px: -7, py: 16.7, l1: 0.08, l2: 0.42, na: 0.12, hp: 0.1, jaw: 1, ax: -3.5, ay: 7.5, ba: 2.45, ox: 6.5, oy: -3, nx: 4, sw: 0.4, yw: -0.12 };
const H_DOWN = { px: -3.5, py: 13.2, l1: 0.5, l2: 1.42, na: -0.1, hp: -0.1, jaw: 0.7, ax: 8.5, ay: -8.5, ba: -0.42, ox: 2, oy: -10, nx: 4, sw: -0.5, yw: 0.14 };
const H_COIL = { px: -8, py: 10.8, l1: 0.62, l2: 1.38, na: 0.25, hp: 0.35, jaw: 0.6, ax: -6, ay: -6.5, ba: 2.9, ox: 7.5, oy: -11, nx: 2, fx: -8, sw: 0.2 };
const H_FALL = { px: -4, py: 13, l1: 0.55, l2: 1.3, na: 0.05, hp: 0.1, jaw: 1, ax: 9, ay: -4, ba: -0.95, ox: 5, oy: -9, nx: 3, ny: 4.5, np: -0.5, fx: -4, fy: 6.5, fp: -0.6, sw: 0.7 };
const HUSK = { mats: HUSK_M, draw: huskDraw, clips: {
  idle: { n: 16, f: huskIdle, loop: 1 }, walk: { n: 16, f: huskWalk, loop: 1 },
  wind: { n: 9, f: seq(HUSK_IDLE, [[0, {}], [0.26, { py: 14.3, l2: 1.14, na: -0.3, ax: 3, ay: -10.2, ba: -0.62, jaw: 0.3, sw: -0.1 }], [0.5, { px: -6.6, py: 15.6, l1: 0.2, l2: 0.7, na: 0, hp: -0.05, jaw: 0.7, ax: 1.5, ay: 5, ba: 1.9, ox: 6.4, oy: -5, nx: 2.5, ny: 1.6, np: -0.2, sw: 0.3, yw: -0.06 }], [0.78, mkPose(H_REAR, { ax: -2.8, ay: 7.2, ba: 2.3 }), 'out'], [1, H_REAR, 'lin']]) },
  strike: { n: 7, f: seq(HUSK_IDLE, [[0, H_REAR], [0.3, { px: -5.5, py: 15.6, l1: 0.3, l2: 0.85, na: 0.05, hp: 0, jaw: 1, ax: 5, ay: 6, ba: 1.05, ox: 4, oy: -6, nx: 4, sw: 0.5 }, 'in'], [0.62, { px: -4, py: 13.8, l1: 0.46, l2: 1.3, na: -0.05, hp: -0.05, jaw: 0.9, ax: 10.5, ay: -6.5, ba: -0.1, ox: 2.5, oy: -9, nx: 4, sw: -0.2, yw: 0.1 }, 'lin'], [1, H_DOWN, 'out']]) },
  rec: { n: 12, f: seq(HUSK_IDLE, [[0, H_DOWN], [0.22, mkPose(H_DOWN, { py: 13.6, l2: 1.36, ba: -0.5, ax: 8, sw: 0.25 })], [0.62, { px: -5, py: 14.8, l1: 0.4, l2: 1.12, ax: 5.5, ay: -10.8, ba: -0.7, nx: 4, jaw: 0.3, sw: 0.1 }], [0.82, { nx: 2.2, ny: 1.3, np: -0.15, py: 15.7, l2: 0.96, sw: -0.06 }], [1, {}]]) },
  pwind: { n: 8, f: seq(HUSK_IDLE, [[0, {}], [0.3, { py: 16.2, l2: 0.9, na: -0.1, ax: 2, ay: -10, ba: 0.2 }], [0.8, H_COIL, 'out'], [1, mkPose(H_COIL, { py: 10.3, ba: 3.0 }), 'lin']]) },
  air: { n: 7, f: seq(HUSK_IDLE, [[0, { px: -5, py: 15, l1: 0.5, l2: 0.95, na: 0.1, hp: 0.15, jaw: 1, ax: -3, ay: 7, ba: 2.3, ox: 7, oy: -3, nx: -11, ny: 3.5, np: -0.9, fx: -14, fy: 6.5, fp: -1.0, sw: -0.7 }], [0.5, { px: -5, py: 14.5, l1: 0.5, l2: 1.1, na: 0.1, hp: 0.1, jaw: 1, ax: 4, ay: 7, ba: 1.3, ox: 6, oy: -6, nx: -6, ny: 5, np: -0.7, fx: -10, fy: 7.5, fp: -0.8, sw: 0 }], [1, H_FALL]]) },
  prec: { n: 12, f: seq(HUSK_IDLE, [[0, mkPose(H_FALL, { ny: 0, np: 0, fy: 0, fp: 0, py: 11.2, sw: -0.6, l2: 1.45, ba: -0.12, ay: -7.5 }), 'lin'], [0.18, { px: -4, py: 10.6, l1: 0.6, l2: 1.5, ax: 7.5, ay: -7.5, ba: -0.16, ox: 5, oy: -11, nx: 3, fx: -4, jaw: 0.6, sw: 0.3 }, 'out'], [0.6, { px: -5, py: 13.8, l1: 0.45, l2: 1.2, ax: 5.5, ay: -10.5, ba: -0.8, nx: 3, fx: -5, sw: 0.1 }], [0.82, { nx: 1.6, ny: 1.2, fx: -6.5, py: 15.7, l2: 0.96 }], [1, {}]]) },
  hurtb: { n: 10, f: seq(HUSK_IDLE, [[0, { px: -8.5, py: 15.8, l1: -0.22, l2: 0.25, na: 0.75, hp: 0.6, jaw: 1, ax: 1, ay: 7, ba: 1.35, ox: -4, oy: 3, sw: 0.8, nx: 2, yw: -0.15 }], [0.3, { px: -9, py: 15.4, l1: -0.28, l2: 0.3, na: 0.6, hp: 0.45, jaw: 0.9, ax: 2.5, ay: 5, ba: 1.0, ox: -3, oy: 0, sw: 0.3, nx: 2, yw: -0.15 }, 'out'], [0.7, { px: -5.6, py: 14.9, l2: 1.1, ax: 5, ay: -10.5, ba: -0.62, sw: -0.25, jaw: 0.4 }], [1, {}]]) },
  hurtf: { n: 10, f: seq(HUSK_IDLE, [[0, { px: -7, py: 12.2, l1: 0.72, l2: 1.75, na: -0.9, hp: -0.7, jaw: 0.8, ax: 8, ay: -11.5, ba: -0.15, ox: 4, oy: -11.5, sw: -0.7, yw: 0.12 }], [0.3, { px: -7.2, py: 12.6, l1: 0.7, l2: 1.68, na: -0.8, hp: -0.6, jaw: 0.6, ax: 7.6, ay: -11.5, ba: -0.2, ox: 4.4, oy: -11.5, sw: -0.2, yw: 0.12 }, 'out'], [0.72, { py: 15.8, l2: 0.94, sw: 0.2 }], [1, {}]]) } } };
const TYPES = { husk: HUSK };

/* ───────────── baking: one frame per job into shelf-packed sheets, both facings ───────────── */
const SETS = {}, QUEUE = []; const STAT = { jobs: 0, ms: 0, worst: 0, err: 0, drawMs: 0, draws: 0 };
function rimOf() { try { if (typeof T !== 'undefined' && T && typeof T.rim === 'string' && /^#[0-9a-f]{6}$/i.test(T.rim)) return T.rim; } catch (e) { } return '#a8c0d2'; }
function setOf(type, out) { const rim = rimOf(), key = type + ':' + out + ':' + rim; let s = SETS[key]; if (s) return s; const TY = TYPES[type]; if (!TY) return null;
  s = SETS[key] = { key, type, out, rim, ready: false, fr: {}, sheets: [], pend: {}, todo: 0, px: 0, ms: 0 };
  for (const F of [1, -1]) for (const c in TY.clips) { const n = TY.clips[c].n; s.fr[c + F] = new Array(n); for (let i = 0; i < n; i++) { QUEUE.push([s, c, i, F]); s.todo++; } }
  for (const k in SETS) if (SETS[k] !== s && SETS[k].type === type && SETS[k].ready && (SETS[k].out !== out || SETS[k].rim !== rim)) delete SETS[k];   // an older scale or act's light: let it go
  return s; }
/* a clip's frames wait as pixel data until the clip is complete, then go side by side into one canvas exactly their size */
function bakeOne(job) { const s = job[0], TY = TYPES[s.type], C = TY.clips[job[1]], n = C.n, i = job[2], F = job[3], key = job[1] + F, u = C.loop ? i / n : i / (n - 1);
  useBuf(s.out); clearBuf(); setMats(TY.mats, s.rim); TY.draw(C.f(u), F); const tipx = TIP[0], tipy = TIP[1]; S = BUF.s; shadeBuf();
  const R = resolve(main), P = s.pend[key] || (s.pend[key] = []); P[i] = R ? { R, tx: tipx, ty: tipy } : null; let done = 0; for (let k = 0; k < n; k++) if (P[k] !== undefined) done++;
  if (done === n) { let w = 0, h = 1; for (const p of P) if (p) { w += p.R.w + 1; if (p.R.h > h) h = p.R.h; } const c = newCv(max(1, w), h), x = c.getContext('2d'); let sx = 0;
    for (let k = 0; k < n; k++) { const p = P[k]; if (!p) continue; x.putImageData(p.R.im, sx, 0); s.fr[key][k] = { c, sx, sy: 0, w: p.R.w, h: p.R.h, dx: p.R.x / s.out - GOX, dy: p.R.y / s.out - GOY, tx: p.tx, ty: p.ty }; sx += p.R.w + 1; }
    s.px += w * h; s.sheets.push(c); delete s.pend[key]; }
  if (--s.todo <= 0) s.ready = true; }
function pump(budget, cap) { if (!QUEUE.length) return; const t0 = now(); let t = t0, nj = 0;
  do { if (++nj > (cap || 4)) break; const job = QUEUE.shift(); try { bakeOne(job); } catch (e) { STAT.err++; job[0].bad = true; if (STAT.err < 4 && typeof console !== 'undefined') console.error('enemies3d bake', e && e.stack || e); }
    const t1 = now(), d = t1 - t; STAT.jobs++; STAT.ms += d; job[0].ms += d; if (d > STAT.worst) STAT.worst = d; t = t1; } while (QUEUE.length && t - t0 + (STAT.ms / STAT.jobs) < budget); }
/* the scale the canvas will have in play (the game's own rule, asked as if play had begun) so the act card can be used for baking */
function wantOut() { try { if (typeof HIRES_NOW !== 'undefined' && HIRES_NOW > 1) return HIRES_NOW; if (typeof HIRES_FORCE !== 'undefined' && HIRES_FORCE) return HIRES_FORCE; if (typeof HIRES === 'undefined' || HIRES < 2 || !win.W3D) return 1;
    const k = typeof FIN !== 'undefined' && FIN ? FIN.k | 0 : 0; if (k < 2) return 1; let n = min(HIRES, k); while (n > 1 && k % n) n--; return n > 1 ? n : min(HIRES, k); } catch (e) { return 1; } }
function prepare(types) { if (!win.E3D) return; const out = wantOut(); if (out < 2) return; useBuf(out); for (const t of types) if (TYPES[t]) setOf(t, out); }

/* ───────────── drawing ───────────── */
let RIMCV = null, RIMX = null;
function frameOf(s, e, q) { const st = q.st, F = e.face < 0 ? -1 : 1, G = (c, u) => { const L = s.fr[c + F], n = L.length; return L[clamp(round(u * (n - 1)), 0, n - 1)]; }, LP = (c, u) => { const L = s.fr[c + F], n = L.length; return L[((round(u * n) % n) + n) % n]; };
  if (q.hurt >= 0) return G(q.hd > 0 ? 'hurtf' : 'hurtb', q.hurt);
  if (st === 'wind') return G(q.a === 'pounce' ? 'pwind' : 'wind', q.wl);
  if (st === 'strike') return q.a === 'pounce' ? G('air', q.fall * 0.5 + 0.5) : G('strike', q.su);
  if (st === 'rec') return G(q.a === 'pounce' ? 'prec' : 'rec', q.ru);
  if (q.mov) return LP('walk', q.ph); return LP('idle', q.idle); }
function draw3(e, s) {
  const ty = e.type, D = EDEF[ty], st = e.st, t = e.t, a = e.atk || '', n = s.out;
  const X0 = round(e.x - camX); if (X0 < -90 || X0 > W + 90) return true; if (st === 'spawn' && t < 0) return true;
  const fast = e.elite === 'snabb' ? 1.6 : 1, wd = D.wind / fast, sd = D.st, wo = e.wo || 0;
  const q = { st, t, a, raw: false, mov: (st === 'walk' || st === 'mv') && abs(e.vx) > 4, wl: st === 'wind' ? clamp((t + wo) / (wd + wo), 0, 1) : 0, wu: 0, s: 0, c: 1, fe: 0 };
  if (typeof enmTauntQ === 'function') enmTauntQ(e, q, wd, '');
  const hitT = typeof enmHitT === 'function' ? enmHitT(e) : 0, hitD = typeof enmHitD === 'function' ? enmHitD(e) : -e.face;
  q.su = st === 'strike' ? clamp(t / sd, 0, 1) : 0; q.ru = st === 'rec' ? clamp(t / (D.rec / fast), 0, 1) : 0; q.fall = clamp((e.vy || 0) / 240, -1, 1);
  q.hurt = st === 'hurt' ? clamp(t / 0.34, 0, 1) : -1; q.hd = hitD * e.face > 0 ? 1 : -1;
  q.ph = e.wd != null ? e.wd / 20 + (e.ph || 0) / TAU : (time * 8 + (e.ph || 0)) / TAU * (e.vx * e.face < 0 ? -1 : 1); q.idle = time / 1.7 + (e.ph || 0);
  const f = frameOf(s, e, q); if (!f) return false;
  const X = round((e.x - camX) * n) / n, Y = round(e.y * n) / n, F = e.face < 0 ? -1 : 1, sp = st === 'spawn' ? 1 - clamp(t / 0.7, 0, 1) : 0, u = 1 - sp;
  if (typeof enmShadow === 'function') enmShadow(e, X0, D, 0);
  g.save(); g.translate(X, Y);
  if (e.elite || e.pack) { g.save(); g.scale(F, 1); try { const al0 = g.globalAlpha; glow(0, -D.h / 2, D.h * (e.elite ? 1 : 0.8), AFX[e.elite || e.pack].c, (e.elite ? 0.42 : 0.2) + 0.12 * sin(time * 8)); g.globalAlpha = al0; if (st !== 'spawn') { enmEliteBack(e, D); if (e.elite === 'eld' && typeof enmAfxBack === 'function') { g.scale(F, 1); enmAfxBack(e, F); } } } catch (x) { } g.restore(); }
  if (st === 'spawn') {   // claws up out of a heaving mound of grave dirt (the mound is the old drawing's; the body rises smoothly behind it)
    g.save(); g.scale(F, 1); for (let i = 0; i < 7; i++) { const mh = round((1 - u) * (3 + 4 * abs(sin(i * 2.1 + e.ph))) + sin(time * 30 + i) * (1 - u)); if (mh > 0) R(-D.w + i * (D.w * 2 / 7), -mh, round(D.w * 2 / 7) + 1, mh, i & 1 ? '#0c0a10' : '#16121a'); } g.restore();
    g.beginPath(); g.rect(-80, -140, 160, 140); g.clip(); g.translate(sin(time * 38) * (1 - u) * 1.2, D.h * 1.15 * (1 - ez(u))); }
  const push = hitT > 0 ? hitD * 2 : 0, dx = f.dx + push, dw = f.w / n, dh = f.h / n;
  const vz = [1, 0.93, 1.07][((e.ph || 0) * 97 | 0) % 3] || 1; g.scale(vz, vz);   /* three sizes of the same figure, picked like the old sprite's three builds */
  const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  if (e.elite === 'snabb' && abs(e.vx) > 20) { const al = g.globalAlpha; for (let i = 3; i >= 1; i--) { g.globalAlpha = al * 0.16 * (4 - i) / 3 * 1.6; g.drawImage(f.c, f.sx, f.sy, f.w, f.h, dx - sign(e.vx) * i * 5, f.dy, dw, dh); } g.globalAlpha = al; }
  g.drawImage(f.c, f.sx, f.sy, f.w, f.h, dx, f.dy, dw, dh);
  if (hitT > 0) {   // struck: a hot rim on the side the blow came from and a lift of the whole body, never a white cut-out
    if (!RIMCV) { RIMCV = newCv(GW * 4, GH * 4); RIMX = RIMCV.getContext('2d'); }
    if (f.w <= RIMCV.width && f.h <= RIMCV.height) { const k = clamp(hitT / 0.07, 0.35, 1), o = max(2, round(n * 0.9)), x = RIMX; x.globalCompositeOperation = 'copy'; x.globalAlpha = 1; x.drawImage(f.c, f.sx, f.sy, f.w, f.h, 0, 0, f.w, f.h);
      x.globalCompositeOperation = 'destination-out'; x.drawImage(f.c, f.sx, f.sy, f.w, f.h, hitD * o, round(o * 0.5), f.w, f.h); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffe6ae'; x.fillRect(0, 0, f.w, f.h);
      const al = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * 0.55 * k; g.drawImage(f.c, f.sx, f.sy, f.w, f.h, dx, f.dy, dw, dh); g.globalCompositeOperation = 'source-over'; g.globalAlpha = al * k; g.drawImage(RIMCV, 0, 0, f.w, f.h, dx, f.dy, dw, dh); g.globalAlpha = al; } }
  g.imageSmoothingEnabled = sm;
  g.scale(1 / vz, 1 / vz);
  e._wl = st === 'wind' && !q.fe && (a === '' || a === 'charge') ? q.wl : 0; e._rl = D.reach || 0; e._rb = 0;
  if (e.elite && st !== 'spawn' && typeof enmEliteCrown === 'function') { g.save(); g.scale(F, 1); try { enmEliteCrown(e); } catch (x) { } g.restore(); }
  g.restore(); return true;
}
const sign = v => v > 0 ? 1 : v < 0 ? -1 : 0;
function active() { return !!win.E3D && typeof HIRES_NOW !== 'undefined' && HIRES_NOW > 1 && typeof main !== 'undefined' && g === main; }
if (typeof drawEnemy === 'function') { const d0 = drawEnemy;
  drawEnemy = function (e, raw) { if (!raw && e && TYPES[e.type] && !e.giant && active()) { let ok = false; const t0 = now();
      try { const s = setOf(e.type, HIRES_NOW); if (s && s.ready && !s.bad) ok = draw3(e, s); } catch (x) { STAT.err++; try { g.restore(); } catch (y) { } if (STAT.err > 6) win.E3D = false; if (typeof console !== 'undefined' && STAT.err < 4) console.error('enemies3d draw', x && x.stack || x); }
      if (ok) { STAT.drawMs += now() - t0; STAT.draws++; return; } }
    return d0.apply(this, arguments); }; }
/* the body the game cuts in two when the creature dies: our hurt frame, brought down to the size the cut code works at */
if (typeof enmCutBody === 'function') { const c0 = enmCutBody;
  enmCutBody = function (e) { try { if (e && TYPES[e.type] && win.E3D && typeof HIRES_NOW !== 'undefined' && HIRES_NOW > 1 && typeof ENM_BUF !== 'undefined') { const s = setOf(e.type, HIRES_NOW);
        if (s && s.ready && !s.bad) { const F = e.face < 0 ? -1 : 1, f = s.fr['hurtb' + F][1], B = ENM_BUF, c = newCv(B.W, B.H), x = c.getContext('2d'), n = s.out; x.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
          x.drawImage(f.c, f.sx, f.sy, f.w, f.h, B.ox + f.dx, B.oy + f.dy, f.w / n, f.h / n); return { cv: c, ox: B.ox, oy: B.oy, face: F }; } } } catch (x) { STAT.err++; }
    return c0.apply(this, arguments); }; }
/* one bake job (or a few small ones) per rendered frame; the kinds of an act are asked for when the act starts */
if (typeof render === 'function') { const r0 = render; let lab = '', labT = 0;
  render = function () { const r = r0.apply(this, arguments);
    try { if (win.E3D && QUEUE.length) pump(typeof state !== 'undefined' && state === 'play' ? 7 : 14);
      if (labT > now() && typeof hfText === 'function' && typeof HF5 !== 'undefined') { const og = g; g = main; try { hfText(HF5, lab, 320 - (lab.length * 3), 40, '#e8dcc0'); } catch (x) { } g = og; } } catch (x) { STAT.err++; }
    return r; };
  if (typeof win.addEventListener === 'function') win.addEventListener('keydown', e => { if (e && e.code === 'F9' && !e.repeat) { if (e.preventDefault) e.preventDefault(); win.E3D = !win.E3D; try { win.localStorage && win.localStorage.setItem('askfall.e3d', win.E3D ? '1' : '0'); } catch (x) { } lab = win.E3D ? 'FIENDER SKARPA' : 'FIENDER PIXEL'; labT = now() + 1300; if (win.E3D) prepare(Object.keys(TYPES)); } }, true); }
if (typeof startAct === 'function') { const a0 = startAct; startAct = function () { const r = a0.apply(this, arguments); try { prepare(Object.keys(TYPES)); } catch (x) { } return r; }; }
win.E3D_DBG = { TYPES, SETS, QUEUE, STAT, setOf, pump, prepare, GW, GH, GOX, GOY, bakeAll(type, out) { const s = setOf(type, out); while (QUEUE.length) pump(1e9, 1e9); return s; } };
})();
