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
  ['#2e2c40', '#8f8a90', '#e4d6bc', 0.0, 1, 0.9, 0],     // 1 ash flesh (cool in the shadow, warm in the light)
  ['#2a232e', '#685d62', '#a2958c', 0.0, 1, 0.6, 0],     // 2 ash flesh, far side
  ['#4e453e', '#a89f88', '#efe7cf', 0.25, 0.93, 1.0, 0], // 3 bone
  ['#7c7566', '#d2cab2', '#fff8e4', 0.7, 0.9, 1.0, 0],   // 4 honed bone (the blade's edge)
  ['#181420', '#3a2e44', '#5c4c62', 0.0, 1, 0.9, 0],     // 5 burial rag, lit fold
  ['#120e18', '#2a2232', '#43364c', 0.0, 1, 0.8, 0],     // 6 burial rag, shaded fold
  ['#0c0306', '#26080e', '#3e0c14', 0.0, 1, 0.0, 0],     // 7 the open chest
  ['#8c1420', '#d8303a', '#ff7a5a', 0, 1, 0, 1],         // 8 heart
  ['#ff4a32', '#ff6a48', '#ffe0b0', 0, 1, 0, 1],         // 9 eye
  ['#2a0e0c', '#6e2a1a', '#a8502c', 0.0, 1, 0.5, 0],     // 10 bindings: rust-brown, the warm note
  ['#3a332e', '#8a8270', '#cfc7ae', 0.15, 0.94, 0.9, 0], // 11 old bone (far claw, vertebrae, jaw)
  ['#100a0e', '#1c1218', '#2c1e26', 0.0, 1, 0.3, 0],     // 12 lank hair, sockets
  ['#141a2a', '#2e3e58', '#547090', 0.0, 1, 0.8, 0],     // 13 shroud, lit fold: slate blue, the cool note
  ['#0e1220', '#222c42', '#3c5270', 0.0, 1, 0.6, 0],
  ['#3c3a4e', '#aaa4a6', '#f0e4cc', 0.0, 1, 1.0, 0],     // 15 near shin and foot: lifted so the legs hold against dark grass
  ['#34344a', '#7e7a86', '#b4aaa6', 0.0, 1, 1.0, 0]];    // 16 far shin and foot    // 14 shroud, shaded fold
const HUSK_IDLE = { px: -6, py: 15.5, l1: 0.35, l2: 1.0, na: -0.25, hp: -0.3, jaw: 0.15, nx: 1, ny: 0, np: 0, fx: -7, fy: 0, fp: 0, ax: 4.5, ay: -11, ba: -0.5, ox: 6, oy: -8, sw: 0, yw: 0 };
const AN = { tx: 0, ty: 0, ex: 0, ey: 0, sx: 0, sy: 0 }, HK = 1.16; let HV = 0;   /* HV: the second husk build (bare swollen hump with broken shafts in it, jawless bald skull, short hooked blade) */
function mark(k, x, y, z) { AN[k + 'x'] = (x * VC - z * VS) * VK; AN[k + 'y'] = y * VK; }   // drawn 16 % larger than the old sprite (its hit box is unchanged)
function huskDraw(P, F) {
  setView(F, 0.5 + P.yw, HK);
  const px = P.px, py = P.py, s1 = sin(P.l1), c1 = cos(P.l1), s2 = sin(P.l2), c2 = cos(P.l2);
  const mx = px + 7.5 * s1, my = py + 7.5 * c1, shx = mx + 8.5 * s2, shy = my + 8.5 * c2, bnx = -c2, bny = s2;   // (bnx, bny): out of the back
  const sw = P.sw;
  // far leg, far arm (behind the body)
  { const hx = px + 0.4, hy = py - 1, t = ik(hx, hy, P.fx, P.fy + 1.3, 8.3, 8.7, -1), kx = IK[0], ky = IK[1];
    seg(hx, hy, -2.5, 1.9, kx, ky, -2.7, 1.45, 2); seg(kx, ky, -2.7, 1.4, t[0], t[1], -2.6, 1.0, 16); seg(kx + (t[0] - kx) * 0.45, ky + (t[1] - ky) * 0.45, -2.6, 1.45, t[0], t[1], -2.6, 1.25, 10);
    seg(t[0] - 0.9, t[1] - 0.3, -2.6, 1.15, t[0] + 3.6 * cos(P.fp), t[1] - 0.45 + 3.6 * sin(P.fp), -2.8, 0.8, 16); }
  { const ax = shx - 0.8, ay = shy - 1.6, t = ik(ax, ay, ax + P.ox, ay + P.oy, 6.6, 6.2, 1), ex = IK[0], ey = IK[1], dx = t[0] - ex, dy = t[1] - ey, dl = sqrt(dx * dx + dy * dy) || 1, ux = dx / dl, uy = dy / dl;
    seg(ax, ay, -4.3, 1.5, ex, ey, -4.6, 1.1, 2); seg(ex, ey, -4.6, 1.1, t[0], t[1], -4.4, 0.85, 2);
    for (let i = -1; i <= 1; i++) { const an = i * 0.42 + 0.25, cx = ux * cos(an) - uy * sin(an), cy = ux * sin(an) + uy * cos(an); seg(t[0], t[1], -4.4 + i * 0.5, 0.6, t[0] + cx * 3.1, t[1] + cy * 3.1, -4.2 + i * 0.9, 0.28, 11); } }
  // rags behind the back, from under the hump (they trail and swing)
  { const rx = shx + bnx * 4.6 - s2 * 3.2, ry = shy + bny * 4.6 - c2 * 3.2; if (!HV) { rag(rx - 3.2, rx + 0.2, ry, -1.6, 12.5, sw * 1.2 - 0.14, 13, 2.2, 0.6); rag(rx - 1.0, rx + 2.6, ry + 0.6, 1.6, 9.5, sw - 0.04, 13, -2.0, 0.6); }
    else { const ux = shx + bnx * 3 - s2 * 1.5, uy = shy + bny * 3 - c2 * 1.5; seg(ux, uy, -1.2, 0.6, ux + bnx * 9.5 - 2.5, uy + bny * 9.5 + 3, -2.6, 0.5, 10); seg(ux - s2 * 4.5, uy - c2 * 4.5, 1.4, 0.6, ux - s2 * 4.5 + bnx * 7 - 3.5, uy - c2 * 4.5 + bny * 7 + 1, 2.4, 0.45, 10); } rag(px - 5.2, px - 1.6, py + 0.8, -0.6, 10.5, sw * 1.1 - 0.1, 5, -2.4, 1.0); }
  // pelvis, waist, rib cage, hump
  ell(px, py, 0, P.l1, 3.3, 3.5, 3.4, 5);
  seg(px + 1.4 * s1, py + 1.4 * c1, 0, 2.5, mx, my, 0, 2.7, 1);
  const rcx = mx + 4.4 * s2, rcy = my + 4.4 * c2;
  ell(rcx, rcy, 0, PI / 2 - P.l2, 5.6, 4.5, 4.3, 1);
  ell(shx + bnx * 1.9 - s2 * 1.6, shy + bny * 1.9 - c2 * 1.6, 0, PI / 2 - P.l2 - 0.3, 4.8, 3.7, 4.4, 1);
  ell(shx + bnx * 2.7 - s2 * 2.2, shy + bny * 2.7 - c2 * 2.2, 0, PI / 2 - P.l2 - 0.3, HV ? 5.6 : 4.6, HV ? 4.3 : 3.4, HV ? 5.0 : 4.7, HV ? 1 : 13);   // the shroud lying over the hump
  for (let i = 0; i < 4; i++) { const k = 1.5 + i * 2.5, o = 3.6 + (i > 1 ? 0.8 : 0); ell(mx + k * s2 + bnx * o, my + k * c2 + bny * o, 0, 0, 1.05, 1.05, 1.0, 11); }   // vertebrae through the cloth
  // the open chest: a dark hollow, the heart in it, four ribs across
  { const fx = -bnx, fy = -bny, cx = rcx + fx * 1.5 - s2 * 0.2, cy = rcy + fy * 1.5 - c2 * 0.2; ell(cx, cy, 2.5, PI / 2 - P.l2, 3.3, 2.7, 2.35, 7); ell(cx + fx * 0.3, cy + fy * 0.3, 4.0, 0, 1.45, 1.6, 1.2, 8);
    for (let i = 0; i < 4; i++) { const k = 2.5 - i * 1.55, x0 = cx + s2 * k - fx * 2.6, y0 = cy + c2 * k - fy * 2.6; seg(x0, y0, 4.3, 0.5, x0 + fx * 2.6 - s2 * 0.5, y0 + fy * 2.6 - c2 * 0.5, 5.3, 0.45, 3); seg(x0 + fx * 2.6 - s2 * 0.5, y0 + fy * 2.6 - c2 * 0.5, 5.3, 0.45, x0 + fx * 4.7 - s2 * 1.3, y0 + fy * 4.7 - c2 * 1.3, 4.2, 0.4, 3); } }
  // hip rags: one on the near thigh, one in front
  rag(px - 2.8, px + 1.0, py + 0.8, 3.6, HV ? 12 : 8.5, sw * 0.8, 5, 2.0, 0.3); rag(px + 1.2, px + 4.0, py + 1.2, 1.5, 7, sw * 0.9 + 0.08, 5, -1.6, 1.2);
  // near leg
  { const hx = px - 0.4, hy = py - 1, t = ik(hx, hy, P.nx, P.ny + 1.3, 8.3, 8.7, -1), kx = IK[0], ky = IK[1];
    seg(hx, hy, 2.5, 2.0, kx, ky, 2.7, 1.5, 1); seg(kx, ky, 2.7, 1.45, t[0], t[1], 2.6, 1.05, 15); ell(kx, ky, 2.9, 0, 1.5, 1.5, 1.4, 1); seg(kx + (t[0] - kx) * 0.5, ky + (t[1] - ky) * 0.5, 2.6, 1.5, t[0], t[1], 2.6, 1.3, 10);
    seg(t[0] - 0.9, t[1] - 0.3, 2.6, 1.2, t[0] + 3.8 * cos(P.np), t[1] - 0.45 + 3.8 * sin(P.np), 2.9, 0.85, 15); }
  // neck and skull
  { const cn = cos(P.na), sn = sin(P.na), hx = shx + 5.0 * cn, hy = shy + 5.0 * sn - 0.6, c = cos(P.hp), s = sin(P.hp), L = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    seg(shx - 0.4, shy - 0.8, 0, 1.9, hx - 1.4 * c, hy - 1.4 * s, 0, 1.4, 1);
    let p = L(-2.6, 1.2), q = L(-4.4 - sw * 3, -3.2); if (!HV) { seg(p[0], p[1], 1.2, 0.8, q[0], q[1], 1.6, 0.35, 12); p = L(-3.0, 0.2); q = L(-4.0 - sw * 3, -4.4); seg(p[0], p[1], -0.8, 0.8, q[0], q[1], -0.6, 0.3, 12); }
    ell(hx, hy, 0, P.hp, 3.4, 2.9, 2.9, 3); p = L(2.8, -1.25); ell(p[0], p[1], 0, P.hp - 0.12, 2.5, 1.35, 1.8, 3); p = L(1.3, -1.7); ell(p[0], p[1], 1.5, P.hp, 1.5, 0.75, 0.8, 12);
    p = L(1.5, 0.15); ell(p[0], p[1], 1.9, P.hp - 0.2, 1.5, 1.2, 1.0, 12); p = L(1.8, 0.1); ell(p[0], p[1], 2.5, 0, 0.6, 0.6, 0.5, 9); mark('e', p[0], p[1], 2.5); mark('s', shx + bnx * 2, shy + bny * 2 + 2, 0); p = L(4.4, -0.8); ell(p[0], p[1], 0.9, 0, 0.5, 0.6, 0.7, 12);
    const jw = P.jaw; if (!HV) { p = L(0.2, -2.4); q = L(4.2, -2.8 - jw * 2.6); seg(p[0], p[1], 0, 1.0, q[0], q[1], 0, 0.75, 11); p = L(-0.6, -0.8); q = L(0.2, -2.4); seg(p[0], p[1], 1.6, 0.8, q[0], q[1], 1.3, 0.8, 11); } }
  // the scythe arm: shoulder, bound forearm, and the bone blade grown from the wrist
  { const ax = shx - 0.6, ay = shy - 1.4, t = ik(ax, ay, ax + P.ax, ay + P.ay, 7.2, 6.8, -1), ex = IK[0], ey = IK[1], wx = t[0], wy = t[1];
    ell(ax, ay, 4.2, 0, 2.2, 2.2, 2.0, 1); seg(ax, ay, 4.4, 1.7, ex, ey, 4.9, 1.25, 1); seg(ex, ey, 4.9, 1.3, wx, wy, 5.0, 1.2, 1); seg(ex + (wx - ex) * 0.4, ey + (wy - ey) * 0.4, 5.0, 1.55, wx, wy, 5.0, 1.6, 10);
    const L = HV ? 17 : 21, n = 6, ba = P.ba, crv = HV ? 1.0 : 0.62, bx = [], by = [], dx = [], dy = []; let x = wx, y = wy;
    for (let i = 0; i <= n; i++) { const an = ba - crv * (i / n) * (i / n); dx.push(cos(an)); dy.push(sin(an)); bx.push(x); by.push(y); x += cos(an) * L / n; y += sin(an) * L / n; }
    ell(wx, wy, 5.0, ba, 2.1, 1.7, 1.5, 3);
    for (let i = 0; i < n; i++) { const w0 = (i === 0 ? 1.5 : 2.1) * (1 - 0.1 * i), w1 = i === n - 1 ? 0 : 2.1 * (1 - 0.1 * (i + 1)), z = 5.0;
      const ux0 = -dy[i], uy0 = dx[i], ux1 = -dy[i + 1], uy1 = dx[i + 1];   // towards the back of the blade (up when it points forward)
      qp(0, bx[i] + ux0 * w0 * 0.9, by[i] + uy0 * w0 * 0.9, z - 0.3); qp(1, bx[i + 1] + ux1 * w1 * 0.9, by[i + 1] + uy1 * w1 * 0.9, z - 0.3); qp(2, bx[i + 1], by[i + 1], z + 0.7); qp(3, bx[i], by[i], z + 0.7); quad(3);
      qp(0, bx[i], by[i], z + 0.7); qp(1, bx[i + 1], by[i + 1], z + 0.7); qp(2, bx[i + 1] - ux1 * w1 * 1.1, by[i + 1] - uy1 * w1 * 1.1, z - 0.2); qp(3, bx[i] - ux0 * w0 * 1.1, by[i] - uy0 * w0 * 1.1, z - 0.2); quad(4); }
    mark('t', bx[n], by[n], 5.0); }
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
const H_BACK = { px: -8.5, py: 15.6, l1: -0.3, l2: -0.2, na: 1.15, hp: 0.75, jaw: 1, ax: -6, ay: -8.5, ba: -2.3, ox: -5, oy: -5, sw: 0.8, nx: 4.5, ny: 3.2, np: 0.5, yw: -0.15 };   /* struck: skull and chest thrown back, the blade arm flung down behind, one foot off the ground */
const H_LAID = { px: -1, py: 3.6, l1: 1.32, l2: 1.66, na: -0.15, hp: -0.55, jaw: 1, ax: 10, ay: -3.4, ba: 0.02, ox: 6.5, oy: -2.6, nx: -8, ny: 0.4, np: -1.3, fx: -12, fy: 0.4, fp: -1.3, sw: -0.9, yw: 0.1 };
const HUSK = { mats: HUSK_M, draw: huskDraw, frame: huskFrame, glint: '#fff0c8', tell: 'rgba(255,70,40,0.95)', noGib: { scy: 1 }, snap: { hurtb: 1, hurtf: 1, air: 1 }, clips: {
  idle: { n: 16, f: huskIdle, loop: 1 }, walk: { n: 16, f: huskWalk, loop: 1 },
  wind: { n: 9, f: seq(HUSK_IDLE, [[0, {}], [0.26, { py: 14.3, l2: 1.14, na: -0.3, ax: 3, ay: -10.2, ba: -0.62, jaw: 0.3, sw: -0.1 }], [0.5, { px: -6.6, py: 15.6, l1: 0.2, l2: 0.7, na: 0, hp: -0.05, jaw: 0.7, ax: 1.5, ay: 5, ba: 1.9, ox: 6.4, oy: -5, nx: 2.5, ny: 1.6, np: -0.2, sw: 0.3, yw: -0.06 }], [0.78, mkPose(H_REAR, { ax: -2.8, ay: 7.2, ba: 2.3 }), 'out'], [1, H_REAR, 'lin']]) },
  strike: { n: 7, f: seq(HUSK_IDLE, [[0, H_REAR], [0.3, { px: -5.5, py: 15.6, l1: 0.3, l2: 0.85, na: 0.05, hp: 0, jaw: 1, ax: 5, ay: 6, ba: 1.05, ox: 4, oy: -6, nx: 4, sw: 0.5 }, 'in'], [0.62, { px: -4, py: 13.8, l1: 0.46, l2: 1.3, na: -0.05, hp: -0.05, jaw: 0.9, ax: 10.5, ay: -6.5, ba: -0.1, ox: 2.5, oy: -9, nx: 4, sw: -0.2, yw: 0.1 }, 'lin'], [1, H_DOWN, 'out']]) },
  rec: { n: 12, f: seq(HUSK_IDLE, [[0, H_DOWN], [0.22, mkPose(H_DOWN, { py: 13.6, l2: 1.36, ba: -0.5, ax: 8, sw: 0.25 })], [0.62, { px: -5, py: 14.8, l1: 0.4, l2: 1.12, ax: 5.5, ay: -10.8, ba: -0.7, nx: 4, jaw: 0.3, sw: 0.1 }], [0.82, { nx: 2.2, ny: 1.3, np: -0.15, py: 15.7, l2: 0.96, sw: -0.06 }], [1, {}]]) },
  pwind: { n: 8, f: seq(HUSK_IDLE, [[0, {}], [0.3, { py: 16.2, l2: 0.9, na: -0.1, ax: 2, ay: -10, ba: 0.2 }], [0.8, H_COIL, 'out'], [1, mkPose(H_COIL, { py: 10.3, ba: 3.0 }), 'lin']]) },
  air: { n: 7, f: seq(HUSK_IDLE, [[0, { px: -5, py: 15, l1: 0.5, l2: 0.95, na: 0.1, hp: 0.15, jaw: 1, ax: -3, ay: 7, ba: 2.3, ox: 7, oy: -3, nx: -11, ny: 3.5, np: -0.9, fx: -14, fy: 6.5, fp: -1.0, sw: -0.7 }], [0.5, { px: -5, py: 14.5, l1: 0.5, l2: 1.1, na: 0.1, hp: 0.1, jaw: 1, ax: 4, ay: 7, ba: 1.3, ox: 6, oy: -6, nx: -6, ny: 5, np: -0.7, fx: -10, fy: 7.5, fp: -0.8, sw: 0 }], [1, H_FALL]]) },
  prec: { n: 14, f: seq(HUSK_IDLE, [[0, mkPose(H_FALL, { ny: 0, np: 0, fy: 0, fp: 0, py: 10.5, sw: -0.6, l2: 1.5, ax: 9, ay: -7.5, ba: -0.2 }), 'lin'], [0.1, { px: -4, py: 9.8, l1: 0.6, l2: 1.55, ax: 8.5, ay: -7.5, ba: -0.2, ox: 5, oy: -11, nx: 3, fx: -4, jaw: 0.6, sw: 0.3 }, 'out'], [0.34, { px: -5.2, py: 10.6, l1: 0.58, l2: 1.46, ax: 9.2, ay: -7.7, ba: -0.2, ox: 4, oy: -10, nx: 3, fx: -5, jaw: 1, sw: 0.1 }], [0.5, { px: -4.2, py: 10, l1: 0.6, l2: 1.52, ax: 8.6, ay: -7.5, ba: -0.2, ox: 5, oy: -11, nx: 3, fx: -5, jaw: 0.7, sw: 0 }], [0.66, { px: -7, py: 14.6, l1: 0.25, l2: 0.8, ax: 2.5, ay: -5, ba: 0.6, nx: 3, fx: -6, sw: 0.35, jaw: 0.5 }, 'snap'], [0.86, { nx: 1.6, ny: 1.0, fx: -6.5, py: 15.7, l2: 0.96, ba: -0.6 }], [1, {}]]) },
  hurtb: { n: 10, f: seq(HUSK_IDLE, [[0, H_BACK], [0.2, { px: -10, py: 15.2, l1: -0.25, l2: -0.05, na: 1.0, hp: 0.6, jaw: 0.9, ax: -5, ay: -9.5, ba: -2.0, ox: -4, oy: -6, sw: 0.3, nx: 1, ny: 0.8, np: 0.1, fx: -10, yw: -0.15 }, 'out'], [0.65, { px: -7.5, py: 14.6, l2: 0.8, na: -0.1, ax: 2, ay: -11, ba: -1.1, sw: -0.25, jaw: 0.4, fx: -9 }], [1, {}]]) },
  die: { n: 16, f: seq(HUSK_IDLE, [[0, H_BACK], [0.16, { px: -10, py: 15, l1: -0.22, l2: 0, na: 0.9, hp: 0.5, jaw: 1, ax: -5, ay: -9.5, ba: -2.0, ox: -4, oy: -6, sw: 0.3, nx: 1, ny: 0.5, fx: -10, yw: -0.12 }, 'out'], [0.4, { px: -6.5, py: 9.5, l1: 0.3, l2: 0.9, na: -0.5, hp: -0.4, jaw: 1, ax: 4, ay: -9, ba: -1.3, ox: 3, oy: -8, nx: 3, fx: -8, sw: 0.3 }, 'in'], [0.62, { px: -3, py: 6.2, l1: 1.0, l2: 1.5, na: -0.3, hp: -0.3, jaw: 1, ax: 9, ay: -5.5, ba: -0.5, ox: 6, oy: -5, nx: -3, ny: 0.3, np: -0.8, fx: -10, fy: 0.3, fp: -1.0, sw: -0.8 }, 'in'], [0.74, H_LAID, 'lin'], [0.83, mkPose(H_LAID, { py: 4.5, na: 0.1, hp: -0.3, ay: -2.4 }), 'out'], [1, H_LAID, 'in']]) },
  hurtf: { n: 10, f: seq(HUSK_IDLE, [[0, { px: -7, py: 12.2, l1: 0.72, l2: 1.75, na: -0.9, hp: -0.7, jaw: 0.8, ax: 8, ay: -11.5, ba: -0.15, ox: 4, oy: -11.5, sw: -0.7, yw: 0.12 }], [0.3, { px: -7.2, py: 12.6, l1: 0.7, l2: 1.68, na: -0.8, hp: -0.6, jaw: 0.6, ax: 7.6, ay: -11.5, ba: -0.2, ox: 4.4, oy: -11.5, sw: -0.2, yw: 0.12 }, 'out'], [0.72, { py: 15.8, l2: 0.94, sw: 0.2 }], [1, {}]]) } } };
function huskFrame(q) { if (q.hurt >= 0) return [q.hd > 0 ? 'hurtf' : 'hurtb', q.hurt]; const st = q.st, pn = q.a === 'pounce';
  if (st === 'wind') return [pn ? 'pwind' : 'wind', q.wl]; if (st === 'strike') return pn ? ['air', q.fall * 0.5 + 0.5] : ['strike', q.su]; if (st === 'rec') return [pn ? 'prec' : 'rec', q.ru];
  return q.mov ? ['walk', q.ph, 1] : ['idle', q.idle, 1]; }
const TYPES = { husk: HUSK, husk_b: { of: 'husk', mats: HUSK_M, clips: HUSK.clips, frame: huskFrame, glint: HUSK.glint, tell: HUSK.tell, noGib: HUSK.noGib, snap: HUSK.snap, draw(P, F) { HV = 1; try { huskDraw(P, F); } finally { HV = 0; } } } };

/* ───────────── shared limbs for the upright kinds ───────────── */
/* a planted-foot gait: stance (60 % of the cycle) carries the foot back exactly as fast as the ground passes, swing brings it forward */
function stepFoot(ph, sl, x0, lift, tip) { ph -= floor(ph); tip = tip || 0.45; if (ph < 0.6) { const k = ph / 0.6, off = k > 0.8 ? (k - 0.8) / 0.2 : 0; return [x0 - sl * ph, off * off * 1.1, k < 0.12 ? 0.22 * (1 - k / 0.12) : -tip * off * off]; }
  const u = (ph - 0.6) / 0.4, e = ez(u); return [x0 - 0.6 * sl + 0.6 * sl * e, 1.1 * (1 - u) * (1 - u) + lift * sin(PI * u), -tip * (1 - u) * (1 - u) + 0.22 * u * u - 0.35 * sin(PI * u)]; }
/* leg: hip -> knee -> ankle by IK, then a boot. o = [thigh, shin, r hip, r knee, r ankle, boot length, boot r, thigh mat, shin mat, boot mat] */
function leg(hx, hy, z, tx, ty, tp, o) { const t = ik(hx, hy, tx, ty + o[6], o[0], o[1], -1), kx = IK[0], ky = IK[1];
  seg(hx, hy, z, o[2], kx, ky, z * 1.04, o[3], o[7]); seg(kx, ky, z * 1.04, o[3] * 0.96, t[0], t[1], z, o[4], o[8]);
  seg(t[0] - o[6] * 0.5, t[1] - 0.1, z, o[6], t[0] + o[5] * cos(tp), t[1] - o[6] * 0.25 + o[5] * sin(tp), z * 1.06, o[6] * 0.8, o[9]); }
/* arm: shoulder -> elbow -> wrist by IK (dir: which way the elbow breaks). Returns the wrist; HAND holds it too. */
const HAND = [0, 0];
function arm(sx, sy, z0, tx, ty, z1, l1, l2, r0, r1, r2, m1, m2, dir) { const t = ik(sx, sy, tx, ty, l1, l2, dir), ex = IK[0], ey = IK[1], zm = (z0 + z1) / 2 + (z1 - z0) * 0.1;
  seg(sx, sy, z0, r0, ex, ey, zm, r1, m1); seg(ex, ey, zm, r1 * 0.98, t[0], t[1], z1, r2, m2); HAND[0] = t[0]; HAND[1] = t[1]; return t; }

/* ═════════════ SLAKTAREN (brute): a butcher as broad as a door, bigger than the heroes. A heavy oxblood leather apron with old stains over the
   whole front, straps over a slab of shoulders, a belt hung with hooks and chain, a small sackcloth hood sunk between the shoulders
   under a crown of iron nails, wrapped forearms, a studded shoulder pad, tall boots, and a notched, bloodied cleaver in a gauntlet. ═════════════ */
const BRU_M = [null,
  ['#2c2026', '#7c5c4e', '#b88e70', 0.0, 1, 0.8, 0],     // 1 weathered skin (upper arms only)
  ['#221a20', '#544038', '#7c6050', 0.0, 1, 0.6, 0],     // 2 skin, far side
  ['#1c070a', '#56141a', '#8a2e24', 0.15, 0.94, 1.0, 0], // 3 oxblood apron leather, lit fold (the one warm colour)
  ['#17070a', '#40100f', '#6a221a', 0.0, 1, 0.6, 0],     // 4 apron, shaded fold
  ['#13111a', '#2c2834', '#474352', 0.0, 1, 0.8, 0],     // 5 breeches
  ['#120e0c', '#33261f', '#5e4a3a', 0.12, 0.94, 1.0, 0], // 6 boots
  ['#1a1a24', '#555866', '#a2a6b4', 0.5, 0.9, 1.0, 0],   // 7 iron
  ['#6c7078', '#c6cace', '#ffffff', 0.8, 0.88, 1.0, 0],  // 8 honed bevel
  ['#ffb040', '#ffd070', '#fff0c0', 0, 1, 0, 1],         // 9 eye
  ['#0d0909', '#2b1c17', '#4d3428', 0.1, 0.95, 0.8, 0],  // 10 black-brown leather (straps, belt, gauntlet, pauldron)
  ['#080406', '#160a0c', '#2a1214', 0.0, 1, 0.0, 0],     // 11 slits and holes
  ['#36050a', '#84101a', '#c02424', 0.25, 0.9, 0.3, 0],  // 12 blood
  ['#16161e', '#3a3e4a', '#6a6f7e', 0.3, 0.93, 0.9, 0],  // 13 cleaver steel
  ['#20130c', '#55331e', '#885634', 0.0, 1, 0.6, 0],     // 14 grip wrap
  ['#241c16', '#5c4a36', '#917854', 0.0, 1, 1.0, 0],     // 15 sackcloth hood
  ['#28241f', '#676054', '#9b917c', 0.0, 1, 0.8, 0],     // 16 dirty linen (shirt, forearm wraps)
  ['#3a2a10', '#9a7430', '#e2c264', 0.5, 0.9, 0.8, 0],   // 17 brass
  ['#20202a', '#6c7088', '#e4e8f4', 0.85, 0.84, 1.0, 0],  // 18 the nails of the crown
  ['#0c0a10', '#1f1b26', '#383342', 0.0, 1, 1.0, 0],     // 19 far leg: breeches, darker, rim kept
  ['#0c0a08', '#231b16', '#44372c', 0.1, 0.94, 1.0, 0]]; // 20 far boot
const BK = 1.18, BSL = 26 / BK;
const BRU_IDLE = { px: -2, py: 18.6, l1: 0.1, l2: 0.16, hp: 0, jw: 0.2, nx: 5.5, ny: 0, np: 0, fx: -6.5, fy: 0, fp: 0, ax: 5.5, ay: -15, ba: -0.72, ox: -4.5, oy: -15, sw: 0, yw: 0, bl: 0, tw: 0 };
const BLEG_N = [10, 9.5, 4.2, 3.4, 3.1, 6.4, 2.9, 5, 6, 6], BLEG_F = [10, 9.5, 4.0, 3.2, 2.9, 6.0, 2.8, 19, 20, 20];
function bruteDraw(P, F) {
  setView(F, 0.5 + P.yw, BK);
  const px = P.px, py = P.py, s1 = sin(P.l1), c1 = cos(P.l1), s2 = sin(P.l2), c2 = cos(P.l2), mx = px + 10 * s1, my = py + 10 * c1, shx = mx + 12 * s2, shy = my + 12 * c2, sw = P.sw;
  // legs: dark breeches into tall heavy boots with iron toes
  leg(px - 0.5, py - 1.5, -4.8, P.fx, P.fy, P.fp, BLEG_F); leg(px + 0.5, py - 1.5, 4.8, P.nx, P.ny, P.np, BLEG_N);
  ell(P.nx + 5.2 * cos(P.np), P.ny + 2.2 + 5.2 * sin(P.np), 5.1, P.np, 2.3, 2.0, 2.4, 7); ell(P.fx + 5 * cos(P.fp), P.fy + 2.1 + 5 * sin(P.fp), -5.1, P.fp, 2.2, 1.9, 2.3, 7);
  ell(px, py, 0, P.l1, 7.6, 6.2, 7.8, 5);
  // the trunk in a grimy shirt; over its whole front a heavy leather apron: bib, belly, and a skirt to the shins
  const bx = px + 6 * s1 + 3.0, by = py + 6.5 * c1 + P.bl, BRX = 10.6, BRY = 9.6, BRZ = 9.4, ta = P.l1 * 0.5;
  ell(bx, by, 0, ta, BRX, BRY, BRZ, 16); ell(bx + 3.0, by - 0.6, 0, ta, BRX - 0.4, BRY + 0.5, BRZ + 0.35, 3);
  const ccx = mx + 5.5 * s2, ccy = my + 5.5 * c2; ell(ccx, ccy, 0, P.l2, 9.4, 7.8, 9.4, 16); ell(ccx + 2.6, ccy - 0.5, 0, P.l2, 8.6, 7.6, 9.2, 3);
  rag(px + 3, px + 13, py + 1.5, 1.5, 11, sw * 0.8, 3, 1.4, 6.5); rag(px - 1.5, px + 5.5, py + 1, 8.2, 8.5, sw * 0.6 + 0.05, 3, -1.6, 0.6);
  { const sp = (ux, uy) => { const x = bx + 3.0 + ux * (BRX - 0.4), y = by - 0.6 + uy * (BRY + 0.5); return [x, y, (BRZ + 0.35) * sqrt(max(0.02, 1 - ux * ux - uy * uy))]; };   // stains: old blood in the leather, one fresh run
    let p = sp(0.1, -0.25); ell(p[0], p[1], p[2] - 0.25, 0.3, 2.8, 2.0, 0.5, 4); p = sp(0.42, 0.3); ell(p[0], p[1], p[2] - 0.25, -0.2, 2.0, 2.6, 0.5, 4);
    p = sp(0.3, -0.05); ell(p[0], p[1], p[2] - 0.1, 0, 1.5, 1.2, 0.4, 12); const q = sp(0.28, -0.5); seg(p[0], p[1], p[2] + 0.1, 0.45, q[0], q[1], q[2] + 0.1, 0.3, 12); }
  // belt over the apron: brass buckle, two iron hooks and a length of chain hanging off it
  { const ex = bx + 1.8, ey = by - 2.6; ell(ex, ey, 0, ta, BRX + 2.1, 1.45, BRZ + 1.3, 10); ell(ex + 10.2, ey + 0.1, 6.6, ta, 1.5, 1.9, 1.2, 17);
    for (let k = 0; k < 2; k++) { const x0 = ex + 3.5 - k * 5.5, z0 = BRZ + 1.0 - k * 0.3, y0 = ey - 1.2; seg(x0, y0, z0, 0.55, x0 - sw * 2, y0 - 3.4, z0, 0.5, 7); seg(x0 - sw * 2, y0 - 3.4, z0, 0.5, x0 - sw * 2 + 1.5, y0 - 4.7, z0, 0.45, 7); seg(x0 - sw * 2 + 1.5, y0 - 4.7, z0, 0.45, x0 - sw * 2 + 2.7, y0 - 3.5, z0, 0.25, 7); }
    let cx = ex - 9.5, cy = ey - 0.5; for (let i = 0; i < 5; i++) { const an = sw * (0.6 + 0.3 * i) - 0.15, nx = cx - sin(an) * 2.2, ny = cy - cos(an) * 2.2; ell((cx + nx) / 2, (cy + ny) / 2, 5.5, an, i & 1 ? 0.65 : 1.05, 1.45, i & 1 ? 1.05 : 0.6, 7); cx = nx; cy = ny; }
    seg(cx, cy, 5.5, 0.6, cx - 0.3, cy - 3, 5.5, 0.6, 7); seg(cx - 0.3, cy - 3, 5.5, 0.6, cx + 1.7, cy - 4.4, 5.5, 0.5, 7); seg(cx + 1.7, cy - 4.4, 5.5, 0.5, cx + 3.2, cy - 2.9, 5.5, 0.28, 7); }
  // the slab of the shoulders, the apron's straps over it
  ell(shx - 1, shy - 1.6, 0, P.l2 * 0.6, 10.6, 4.9, 11.6, 16);
  seg(shx + 5.5, shy - 5.5, 6.2, 1.05, shx - 0.5, shy + 2.6, 6.8, 1.05, 10); seg(shx - 0.5, shy + 2.6, 6.8, 1.05, shx - 8, shy - 3.5, 5.5, 1.0, 10); seg(shx + 5.5, shy - 5.5, -6.2, 1.05, shx - 0.5, shy + 2.6, -6.8, 1.05, 10);
  // the head, small and sunk between the shoulders: a sackcloth hood tied at the neck, one slit with a lit eye, a sewn mouth, a crown of iron nails driven through a band
  { const hx = shx + 2.4 + 2.2 * sin(P.hp), hy = shy + 4.0 + 0.8 * cos(P.hp), c = cos(P.hp), s = sin(P.hp), L = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    ell(hx - 0.6, hy - 3.6, 0, P.hp * 0.5, 5.6, 2.4, 5.4, 15); ell(hx - 0.3, hy - 2.7, 0, P.hp * 0.5, 4.9, 0.75, 4.8, 10);
    ell(hx, hy, 0, P.hp, 4.5, 4.9, 4.3, 15); let p = L(2.0, -2.3 - P.jw * 0.8); ell(p[0], p[1], 0, P.hp - 0.2, 3.2, 2.5, 3.3, 15);
    p = L(3.2, 0.9); ell(p[0], p[1], 2.1, P.hp - 0.1, 2.0, 1.15, 2.0, 11); p = L(3.9, 0.9); ell(p[0], p[1], 2.7, 0, 1.0, 0.8, 0.7, 9); mark('e', p[0], p[1], 2.5);
    for (let i = 0; i < 3; i++) { const a = L(3.9 - i * 0.2, -2.0 - P.jw * 0.6), z = 0.6 + i * 1.0; seg(a[0], a[1] + 0.7, z + 1.1, 0.3, a[0] + 0.25, a[1] - 0.8, z + 1.0, 0.3, 11); }
    p = L(0, 3.5); ell(p[0], p[1], 0, P.hp, 4.75, 1.25, 4.55, 7);
    for (let i = 0; i < 7; i++) { const an = i * TAU / 7 + 0.4, a = L(cos(an) * 4.0, 3.2), b = L(cos(an) * 5.0, 8.3 + (i % 3 === 0 ? 1.2 : 0)); seg(a[0], a[1], sin(an) * 3.8, 0.8, b[0], b[1], sin(an) * 4.8, 0.2, 18); const d = L(cos(an) * 4.3, 3.6); ell(d[0], d[1], sin(an) * 4.2, 0, 0.95, 0.95, 0.95, 18); } }
  mark('s', shx - 2, shy + 3, 0);
  // the far arm: wrapped to the elbow, its hand long gone, an iron hook on a leather cup (it steadies the haft when the blow is two-handed)
  const NSX = shx + 1, NSY = shy - 1.5, hw = ik(NSX, NSY, NSX + P.ax, NSY + P.ay, 10, 9, P.ay > 4 ? 1 : -1), hx0 = hw[0], hy0 = hw[1], dx = cos(P.ba), dy = sin(P.ba);
  { const two = P.tw > 0.5, zt = two ? 6.5 : -10; arm(shx - 1.5, shy - 2, -10, two ? hx0 - dx * 3.4 : shx - 1.5 + P.ox, two ? hy0 - dy * 3.4 : shy - 2 + P.oy, zt, 9.5, 9.5, 3.3, 2.7, 2.3, 2, 16, 1); const ax = HAND[0], ay = HAND[1]; ell(ax, ay, zt, 0, 2.5, 2.5, 2.3, 10);
    if (!two) { seg(ax, ay, zt, 0.8, ax + 0.6, ay - 3.8, zt, 0.75, 7); seg(ax + 0.6, ay - 3.8, zt, 0.75, ax + 3.0, ay - 5.4, zt, 0.6, 7); seg(ax + 3.0, ay - 5.4, zt, 0.6, ax + 4.8, ay - 3.4, zt, 0.3, 7); } }
  // the cleaver arm: a studded leather pad on the shoulder, bare upper arm, wrapped forearm, the fist closed in a gauntlet round the grip
  { ell(NSX - 0.3, NSY + 0.8, 9.8, P.l2 * 0.5, 5.4, 4.2, 4.7, 10); for (let i = -1; i <= 1; i++) ell(NSX - 0.3 + i * 2.9, NSY + 2.3 - abs(i) * 1.1, 13.4 - abs(i) * 0.4, 0, 0.8, 0.8, 0.7, 7);
    const el = P.ay > 4 ? 1 : -1; arm(NSX, NSY, 10, NSX + P.ax, NSY + P.ay, 10.8, 10, 9, 4.0, 3.3, 2.9, 1, 16, el); const wx = HAND[0], wy = HAND[1], z = 11.2, nx = dy, ny = -dx, ex = IK[0], ey = IK[1];
    ell(ex + (wx - ex) * 0.25, ey + (wy - ey) * 0.25, 10.5, 0, 3.5, 3.5, 3.3, 10);
    // haft: wrapped grip with dark bands, iron pommel
    seg(wx - dx * 4.0, wy - dy * 4.0, z, 1.1, wx + dx * 3.6, wy + dy * 3.6, z, 1.05, 14); ell(wx - dx * 4.6, wy - dy * 4.6, z, 0, 1.6, 1.6, 1.5, 7); ell(wx + dx * 3.2, wy + dy * 3.2, z, P.ba, 0.7, 1.5, 1.5, 10);
    ell(wx, wy, z, 0, 3.1, 3.1, 2.8, 10); ell(wx + nx * 1.4, wy + ny * 1.4, z + 1.6, P.ba, 2.3, 0.9, 1.6, 7);
    // blade: thick iron spine, dark body, a bright bevel with two notches, blood down the front half
    const a0 = 3.4, a1 = 23.5, wb = 2.8, we = 8.4, B = (a, w, zz, k) => qp(k, wx + dx * a + nx * w, wy + dy * a + ny * w, zz);
    B(a0, -wb, z, 0); B(a1, -wb - 1.0, z, 1); B(a1 + 0.8, we - 2.4, z + 0.5, 2); B(a0, we - 3.0, z + 0.5, 3); quad(13);
    seg(wx + dx * a0 - nx * wb, wy + dy * a0 - ny * wb, z, 0.8, wx + dx * a1 - nx * (wb + 1.0), wy + dy * a1 - ny * (wb + 1.0), z, 0.7, 7);
    for (const r of [[a0 + 0.6, 8.6], [9.6, 15.2], [16.2, a1 + 0.6]]) { B(r[0], we - 3.0, z + 0.5, 0); B(r[1], we - 2.5, z + 0.5, 1); B(r[1] - 0.5, we, z - 0.1, 2); B(r[0] + 0.5, we - 0.4, z - 0.1, 3); quad(8); }
    B(12.5, 0.2, z + 0.62, 0); B(a1 + 0.2, -0.6, z + 0.62, 1); B(a1 + 0.5, we - 2.6, z + 0.62, 2); B(10.5, we - 3.0, z + 0.62, 3); quad(12); B(8.6, we - 3.1, z + 0.62, 0); B(13, 1.6, z + 0.62, 1); B(10.6, we - 3.0, z + 0.62, 2); tri(0, 1, 2, 12);
    ell(wx + dx * (a1 - 3.0) - nx * 0.4, wy + dy * (a1 - 3.0) - ny * 0.4, z + 0.6, 0, 1.0, 1.0, 0.5, 11);
    mark('t', wx + dx * a1 + nx * we * 0.6, wy + dy * a1 + ny * we * 0.6, z); }
}
function bruteGait(p, run) { const q = mkPose(BRU_IDLE), w = p * TAU, sl = run ? BSL * 1.5 : BSL, a = stepFoot(p, sl, run ? 9 : 6.5, run ? 4.5 : 2.6), b = stepFoot(p + 0.5, sl, run ? 9 : 6.5, run ? 4 : 2.2);
  q.nx = a[0]; q.ny = a[1]; q.np = a[2]; q.fx = b[0] - 1.5; q.fy = b[1]; q.fp = b[2];
  q.px = (run ? 0 : -2) + 0.7 * sin(w); q.py = (run ? 17.2 : 17.9) + (run ? 1.0 : 1.3) * cos(2 * w - 0.5); q.yw = run ? 0.1 : 0.13 * sin(w + 0.4); q.bl = (run ? 1.1 : 0.7) * sin(2 * w - 1.6); q.l1 = run ? 0.42 : 0.14; q.l2 = (run ? 0.72 : 0.22) + (run ? 0.05 : 0.09) * sin(2 * w + 0.4); q.hp = (run ? -0.25 : 0) + 0.05 * sin(2 * w - 1); q.jw = run ? 0.9 : 0.3 + 0.2 * sin(w);
  if (run) { q.ax = -5 + 1.2 * sin(w); q.ay = -13 + 0.8 * cos(2 * w); q.ba = -2.55 + 0.1 * sin(2 * w); q.ox = 6 - 4 * sin(w); q.oy = -13; q.sw = 0.8 + 0.15 * sin(2 * w); q.yw = 0.1; }
  else { q.ax = -2.5 + 3.2 * sin(w + 0.3); q.ay = -15.5 + 0.6 * cos(2 * w); q.ba = -1.95 + 0.14 * sin(w - 0.4);   /* walking, the cleaver hangs at the hip and trails behind: the legs are seen stepping */ q.ox = -4.5 - 2.6 * sin(w + 0.3); q.oy = -15; q.sw = 0.3 + 0.12 * sin(2 * w - 1.3); }
  return q; }
function bruteIdle(u) { const q = mkPose(BRU_IDLE), w = u * TAU, b = sin(w); q.py = 18.6 + 0.3 * b; q.bl = 0.5 * sin(w - 0.8); q.l2 = 0.16 + 0.03 * b; q.hp = 0.05 * sin(w - 1.4); q.jw = 0.2 + 0.25 * max(0, sin(w - 0.5)); q.ax = 5.5 + 0.4 * sin(w - 1); q.ay = -15 + 0.35 * b; q.ba = -0.72 + 0.04 * sin(w - 0.7); q.oy = -15 + 0.3 * b; q.sw = 0.05 * sin(w - 1.5); return q; }
const B_UP = { px: -3.5, py: 19.2, l1: -0.08, l2: -0.25, hp: 0.15, jw: 0.9, ax: -3.5, ay: 13, ba: 2.2, ox: -7, oy: -10, nx: 6.5, yw: -0.1, sw: 0.3, bl: 0.8 };
const B_DOWN = { px: 1.5, py: 15, l1: 0.42, l2: 0.9, hp: -0.2, jw: 1, ax: 13, ay: -8, ba: -0.7, ox: -8, oy: -8, nx: 8, yw: 0.12, sw: -0.4, bl: -1 };
const B_LEAN = { px: -4, py: 17, l1: 0.35, l2: 0.6, hp: -0.25, jw: 0.7, ax: -3, ay: -14.5, ba: -2.3, ox: -8, oy: -12, nx: 7, fx: -9.5, sw: 0.5 };
const B_QUP = { px: -3, py: 19.4, l1: -0.12, l2: -0.3, hp: 0.2, jw: 1, ax: 1, ay: 16, ba: 1.8, tw: 1, nx: 7, sw: 0.3, bl: 1 };
const B_SLAM = { px: 1, py: 13.8, l1: 0.5, l2: 1.0, hp: -0.3, jw: 1, ax: 13, ay: -6.5, ba: -0.7, tw: 1, nx: 8.5, sw: -0.5, bl: -1.2 };
const B_BACK = { px: -5.5, py: 18.2, l1: -0.25, l2: -0.32, hp: 0.5, jw: 1, ax: 1, ay: -18, ba: -1.6, ox: -8, oy: -9, nx: 7, ny: 2.6, np: 0.4, bl: 1.4, sw: 0.6, yw: -0.12 };
const B_LAID = { px: 0, py: 7.6, l1: 1.25, l2: 1.5, hp: -0.4, jw: 1, ax: 12, ay: -5, ba: -0.1, ox: 6, oy: -5, nx: -10, ny: 0.5, np: -1.2, fx: -14, fy: 0.5, fp: -1.2, bl: 0, sw: -0.8, yw: 0.08 };
function bruteFrame(q) { if (q.hurt >= 0) return [q.hd > 0 ? 'hurtf' : 'hurtb', q.hurt]; const st = q.st, ch = q.a === 'charge', qk = q.a === 'quake';
  if (st === 'wind') return [ch ? 'cwind' : qk ? 'qwind' : 'wind', q.wl]; if (st === 'strike') return ch ? ['run', time * 2.6, 1] : [qk ? 'qstrike' : 'strike', q.su]; if (st === 'rec') return [ch ? 'crec' : qk ? 'qrec' : 'rec', q.ru];
  return q.mov ? ['walk', q.ph, 1] : ['idle', q.idle, 1]; }
const BRUTE = { rim: '#a4bcd8', noTint: 1, stay: 1, noGib: { head: 1, limb: 1, rib: 1, plate: 1 }, mats: BRU_M, draw: bruteDraw, frame: bruteFrame, glint: '#fff4d8', tell: 'rgba(255,200,110,0.95)', stride: 26, idleT: 2.4, dieT: 1.0, cut: 'hurtb', snap: { hurtb: 1, hurtf: 1, run: 1 }, clips: {
  idle: { n: 10, f: bruteIdle, loop: 1 }, walk: { n: 14, f: p => bruteGait(p, 0), loop: 1 }, run: { n: 8, f: p => bruteGait(p, 1), loop: 1 },
  wind: { n: 8, f: seq(BRU_IDLE, [[0, {}], [0.22, { py: 17.4, l2: 0.3, ax: 7, ay: -15, ba: -0.8, bl: -0.6 }], [0.62, mkPose(B_UP, { ax: -2, ay: 13.5, ba: 2.0, l2: -0.2 }), 'out'], [1, B_UP, 'lin']]) },
  strike: { n: 6, f: seq(BRU_IDLE, [[0, B_UP], [0.35, { px: -1, py: 18, l1: 0.2, l2: 0.45, ax: 10, ay: 9, ba: 0.9, jw: 1, nx: 7.5, ox: -8, oy: -9 }, 'in'], [0.7, { px: 1, py: 15.5, l1: 0.4, l2: 0.85, ax: 14, ay: -9, ba: -0.75, ox: -8, oy: -8, nx: 8, yw: 0.12, sw: -0.4, jw: 1, bl: -1.5 }, 'lin'], [1, B_DOWN, 'out']]) },
  rec: { n: 8, f: seq(BRU_IDLE, [[0, B_DOWN], [0.25, mkPose(B_DOWN, { py: 15.5, ax: 12.4, ay: -7.4, bl: 0.6 })], [0.7, { px: -1, py: 17.6, l1: 0.2, l2: 0.4, ax: 8, ay: -14.5, ba: -0.8, nx: 6.5 }], [1, {}]]) },
  cwind: { n: 8, f: seq(BRU_IDLE, [[0, {}], [0.4, B_LEAN], [0.6, mkPose(B_LEAN, { fx: -5, fy: 2.8, fp: -0.6 })], [0.8, mkPose(B_LEAN, { fx: -11, py: 16.6 })], [0.9, mkPose(B_LEAN, { fx: -5, fy: 2.8, fp: -0.6 })], [1, mkPose(B_LEAN, { fx: -11, py: 16.4, l2: 0.68 })]]) },
  crec: { n: 8, f: seq(BRU_IDLE, [[0, { px: -5, py: 16.2, l1: -0.12, l2: 0.05, nx: 10.5, np: 0.3, fx: 1.5, ax: 3, ay: -14.5, ba: -1.3, ox: -8, oy: -11, sw: -0.7, bl: 1.2, jw: 1 }], [0.35, { px: -2.5, py: 17.2, l1: 0.28, l2: 0.55, hp: -0.3, nx: 8, fx: -3, jw: 1, bl: -0.8 }, 'out'], [0.7, { py: 17.9, l1: 0.2, l2: 0.4, hp: -0.15, jw: 0.8, bl: 0.6 }], [1, {}]]) },
  qwind: { n: 8, f: seq(BRU_IDLE, [[0, {}], [0.28, { py: 17, l2: 0.35, ax: 8, ay: -14, ba: -0.6, tw: 1, bl: -0.6 }], [0.72, mkPose(B_QUP, { ay: 15, ba: 1.6 }), 'out'], [1, B_QUP, 'lin']]) },
  qstrike: { n: 6, f: seq(BRU_IDLE, [[0, B_QUP], [0.2, { px: -1, py: 18.5, l1: 0.15, l2: 0.3, ax: 10, ay: 11, ba: 0.8, tw: 1, jw: 1, nx: 8 }, 'in'], [0.4, B_SLAM, 'lin'], [0.6, mkPose(B_SLAM, { py: 13.2, bl: 1.2 }), 'out'], [1, B_SLAM]]) },
  qrec: { n: 8, f: seq(BRU_IDLE, [[0, B_SLAM], [0.2, mkPose(B_SLAM, { py: 14.6, l2: 0.92, ax: 12.4, ay: -6 })], [0.38, B_SLAM], [0.55, mkPose(B_SLAM, { py: 14.8, l2: 0.9, ax: 12.2, ay: -5.8 })], [0.8, { px: -1, py: 17.6, l1: 0.2, l2: 0.4, ax: 8, ay: -14.5, ba: -0.8, nx: 6.5, tw: 0 }, 'back'], [1, {}]]) },
  hurtb: { n: 7, f: seq(BRU_IDLE, [[0, B_BACK], [0.25, mkPose(B_BACK, { px: -6.5, ny: 0.5, np: 0, l2: -0.2, bl: -0.8 }), 'out'], [0.7, { px: -3, py: 18, l2: 0.3, bl: 0.5, jw: 0.6 }], [1, {}]]) },
  hurtf: { n: 7, f: seq(BRU_IDLE, [[0, { px: -1, py: 16.5, l1: 0.45, l2: 0.95, hp: -0.5, jw: 1, ax: 8, ay: -11, ba: -0.6, ox: 3, oy: -16, bl: -1.4, sw: -0.6, yw: 0.1 }], [0.3, { px: -0.5, py: 16.8, l1: 0.42, l2: 0.88, hp: -0.4, jw: 0.8, ax: 8, ay: -11, ba: -0.65, ox: 3, oy: -16, bl: 0.8, sw: -0.2, yw: 0.1 }, 'out'], [0.75, { py: 18.2, l2: 0.25, bl: -0.3 }], [1, {}]]) },
  die: { n: 16, f: seq(BRU_IDLE, [[0, B_BACK], [0.2, mkPose(B_BACK, { px: -7, ny: 0.4, np: 0, ax: 3, ay: -18.5, ba: -1.5, bl: -1 }), 'out'], [0.42, { px: -4, py: 12, l1: 0.2, l2: 0.6, hp: -0.4, jw: 1, ax: 5, ay: -16, ba: -1.4, ox: 2, oy: -14, nx: 4, fx: -9, bl: 1.5 }, 'in'], [0.56, { px: -3.5, py: 11.6, l1: 0.3, l2: 0.75, hp: -0.5, jw: 1, ax: 6, ay: -15, ba: -1.3, ox: 2, oy: -14, nx: 4, fx: -9, bl: -0.8 }], [0.78, B_LAID, 'in'], [0.86, mkPose(B_LAID, { py: 8.6, bl: 1.2, hp: -0.1 }), 'out'], [1, B_LAID, 'in']]) } } };
TYPES.brute = BRUTE;

/* ═════════════ BENLANSIÄR (lancer): a dead soldier of the watch, tall and narrow. A rusted kettle helm over a bare skull, a mail
   coif, a torn teal surcoat over mail, a tall oxblood tower shield with the pale ring on it carried in front, a long straight
   spear in the near fist and two spare javelins in a quiver on the back. ═════════════ */
const LAN_M = [null,
  ['#0c2434', '#16708a', '#3cb8c4', 0.0, 1, 0.9, 0],     // 1 surcoat, lit fold (the cool colour)
  ['#08121c', '#0e3e52', '#207486', 0.0, 1, 0.7, 0],     // 2 surcoat, shaded fold
  ['#16161e', '#444a58', '#828a9a', 0.4, 0.9, 0.9, 0],   // 3 mail
  ['#2a1a16', '#70493a', '#b48c6a', 0.5, 0.9, 1.0, 0],   // 4 rusted helm
  ['#8a8070', '#dcd2b6', '#fff8e4', 0.25, 0.93, 1.0, 0], // 5 bone
  ['#2a080c', '#7e1a1c', '#ba3a28', 0.15, 0.94, 0.9, 0], // 6 shield face (the one red)
  ['#1c1c26', '#5a5c6a', '#a6aab6', 0.5, 0.9, 1.0, 0],   // 7 iron
  ['#747882', '#ccd0d4', '#ffffff', 0.8, 0.88, 1.0, 0],  // 8 honed
  ['#ff4a32', '#ff6a48', '#ffe0b0', 0, 1, 0, 1],         // 9 eye
  ['#150e0c', '#3a2820', '#5e4434', 0.0, 1, 0.7, 0],     // 10 leather
  ['#0a0608', '#180c10', '#2a161a', 0.0, 1, 0.0, 0],     // 11 sockets
  ['#22160e', '#5c3c22', '#8c6238', 0.0, 1, 0.8, 0],     // 12 shaft
  ['#14121a', '#302c3a', '#4e485a', 0.0, 1, 0.9, 0],     // 13 hose
  ['#201816', '#52423a', '#86725e', 0.1, 0.94, 1.0, 0],  // 14 boots
  ['#6a6250', '#cfc6a8', '#fff6dc', 0.0, 1, 0.6, 0],     // 15 the ring on the shield
  ['#1a0e0a', '#3e241a', '#5e3a28', 0.0, 1, 0.5, 0],     // 16 shield wood (back and edge)
  ['#3a2a10', '#9a7430', '#e2c264', 0.5, 0.9, 0.8, 0]];  // 17 brass
const LK = 1.13, LSL = 20 / LK;
const LAN_IDLE = { px: -1.5, py: 17.6, l1: 0.06, l2: 0.12, hp: 0, nx: 4, ny: 0, np: 0, fx: -5, fy: 0, fp: 0, ax: 3, ay: -8.5, ba: 1.25, sx: 9, sy: 19, sr: 0.25, st: 0, sp: 1, sw: 0, yw: 0 };
const LLEG_N = [9, 9, 2.6, 2.1, 1.8, 4.6, 1.9, 13, 13, 14], LLEG_F = [9, 9, 2.5, 2.0, 1.7, 4.4, 1.8, 13, 13, 14];
function lancerDraw(P, F) {
  setView(F, 0.5 + P.yw, LK);
  const px = P.px, py = P.py, s1 = sin(P.l1), c1 = cos(P.l1), s2 = sin(P.l2), c2 = cos(P.l2), mx = px + 8 * s1, my = py + 8 * c1, shx = mx + 9 * s2, shy = my + 9 * c2, sw = P.sw;
  leg(px - 0.3, py - 1.2, -2.6, P.fx, P.fy, P.fp, LLEG_F); leg(px + 0.3, py - 1.2, 2.6, P.nx, P.ny, P.np, LLEG_N);
  // quiver on the back with two spare javelins standing out of it
  { const qx = shx - 3.6, qy = shy - 1.5; seg(qx + 1.2, qy - 9, -1.5, 1.7, qx - 1.4, qy + 2.5, -1.5, 1.9, 10);
    for (let i = 0; i < 2; i++) { const ox = i * 1.3 - 0.6, tx = qx - 3.4 + ox, ty = qy + 12.5 + i * 1.6; seg(qx - 1.2 + ox, qy + 2, -1.5 - i, 0.42, tx, ty, -1.5 - i, 0.42, 12); qp(0, tx - 0.9, ty, -1.5 - i); qp(1, tx + 0.9, ty + 0.2, -1.5 - i); qp(2, tx - 0.9, ty + 4.2, -1.3 - i); tri(0, 1, 2, 8); } }
  // hips, mail at the waist, surcoat over the chest, its skirts torn at the hem
  ell(px, py, 0, P.l1, 4.2, 4.2, 4.4, 3); seg(px + 1.5 * s1, py + 1.5 * c1, 0, 4.3, mx, my, 0, 4.7, 1);
  ell(mx + 4.2 * s2, my + 4.2 * c2, 0, P.l2, 5.9, 6.0, 5.8, 1); ell(shx - 0.3, shy - 0.9, 0, P.l2 * 0.6, 6.3, 2.7, 6.9, 1); ell(shx - 0.4, shy - 0.4, -5.6, 0, 2.9, 2.5, 2.6, 7);
  ell(px + 2.2 * s1, py + 2.6 * c1, 0, P.l1, 5.1, 1.25, 5.3, 10); ell(px + 2.2 * s1 + 4.6, py + 2.6 * c1, 3.0, P.l1, 1.1, 1.5, 1.1, 17);
  rag(px - 0.5, px + 4.6, py + 1.6, 3.4, 10.5, sw, 1, 2.2, 0.8); rag(px - 4.8, px - 0.2, py + 1.4, 1.2, 11.5, sw * 1.2 - 0.06, 1, -2.4, 2.2); rag(px + 1.5, px + 5.2, py + 1.4, -2.6, 9.5, sw * 0.9, 1, -1.8, 1.2);
  // mail coif, the skull, the kettle helm with its wide brim
  { const hx = shx + 1.0 + 1.6 * sin(P.hp), hy = shy + 4.4, c = cos(P.hp), s = sin(P.hp), L = (x, y) => [hx + x * c - y * s, hy + x * s + y * c];
    ell(shx + 0.3, shy + 0.6, 0, 0, 4.4, 2.6, 4.6, 3); seg(shx + 0.3, shy + 0.5, 0, 2.5, hx - 0.4, hy - 1.2, 0, 2.6, 3);
    ell(hx, hy, 0, P.hp, 3.0, 3.1, 2.9, 5); let p = L(1.5, -2.1); ell(p[0], p[1], 0, P.hp - 0.15, 2.3, 1.3, 2.0, 5);
    p = L(1.9, 0.2); ell(p[0], p[1], 1.7, P.hp, 1.4, 1.2, 1.0, 11); p = L(2.3, 0.2); ell(p[0], p[1], 2.3, 0, 0.8, 0.75, 0.6, 9); mark('e', p[0], p[1], 2.2); p = L(3.0, -0.9); ell(p[0], p[1], 0.8, 0, 0.45, 0.6, 0.6, 11);
    p = L(-0.2, 2.6); ell(p[0], p[1], 0, P.hp, 3.5, 2.9, 3.4, 4); p = L(-0.1, 2.1); ell(p[0], p[1], 0, P.hp, 5.7, 0.8, 5.6, 4); p = L(3.5, 0.9); const q = L(3.0, 2.8); seg(p[0], p[1], 0.3, 0.45, q[0], q[1], 0.3, 0.5, 4); }
  mark('s', shx - 1, shy + 2, 0);
  // the shield: a tall slab carried in front on the far arm. u = its long axis, w = across it, n = out of its face
  { const cx = px + P.sx, cy = P.sy, cz = -0.8, ux = sin(P.st), uy = cos(P.st), wx = -sin(P.sr) * cos(P.st), wy = sin(P.sr) * sin(P.st), wz = cos(P.sr), nx = uy * wz, ny = -ux * wz, nz = ux * wy - uy * wx, HH = 12.5, HW = 5.6;
    const C = (a, b, o, k) => qp(k, cx + ux * a * HH + wx * b * HW + nx * o, cy + uy * a * HH + wy * b * HW + ny * o, cz + wz * b * HW + nz * o);
    arm(shx - 0.6, shy - 1, -4.6, cx - nx * 1.6, cy + 2.5 - ny * 1.6, cz - nz * 1.6, 7.4, 7.2, 2.2, 1.8, 1.6, 3, 3, -1);
    C(1, -1, -1.3, 0); C(1, 1, -1.3, 1); C(-0.82, 1, -1.3, 2); C(-0.82, -1, -1.3, 3); quad(16); C(1, -1, 0, 0); C(1, 1, 0, 1); C(-0.82, 1, 0, 2); C(-0.82, -1, 0, 3); quad(6); C(-0.82, -1, 0, 0); C(-0.82, 1, 0, 1); C(-1.1, 0, 0, 2); tri(0, 1, 2, 6);
    for (const d of [[0.62, -0.45, 1.3, 0.9], [-0.35, 0.4, 1.0, 1.4], [-0.6, -0.35, 0.8, 0.8]]) ell(cx + ux * d[0] * HH + wx * d[1] * HW + nx * 0.15, cy + uy * d[0] * HH + wy * d[1] * HW + ny * 0.15, cz + wz * d[1] * HW + nz * 0.15, 0.4, d[2], d[3], 0.35, 16);   // dents and a split in the paint
    const E = (a0, b0, a1, b1) => seg(cx + ux * a0 * HH + wx * b0 * HW + nx * 0.2, cy + uy * a0 * HH + wy * b0 * HW + ny * 0.2, cz + wz * b0 * HW + nz * 0.2, 1.05, cx + ux * a1 * HH + wx * b1 * HW + nx * 0.2, cy + uy * a1 * HH + wy * b1 * HW + ny * 0.2, cz + wz * b1 * HW + nz * 0.2, 1.05, 7);
    E(1, -1, 1, 1); E(1, 1, -0.82, 1); E(-0.82, 1, -1.1, 0); E(-1.1, 0, -0.82, -1); E(-0.82, -1, 1, -1);
    for (let i = 0; i < 8; i++) { const a0 = i * TAU / 8, a1 = (i + 1) * TAU / 8, ra = 0.3, rb = 0.62; seg(cx + ux * (0.2 + cos(a0) * ra) * HH + wx * sin(a0) * rb * HW + nx * 0.5, cy + uy * (0.2 + cos(a0) * ra) * HH + wy * sin(a0) * rb * HW + ny * 0.5, cz + wz * sin(a0) * rb * HW + nz * 0.5, 0.55, cx + ux * (0.2 + cos(a1) * ra) * HH + wx * sin(a1) * rb * HW + nx * 0.5, cy + uy * (0.2 + cos(a1) * ra) * HH + wy * sin(a1) * rb * HW + ny * 0.5, cz + wz * sin(a1) * rb * HW + nz * 0.5, 0.55, 15); }
    ell(cx + ux * 0.2 * HH + nx * 0.9, cy + uy * 0.2 * HH + ny * 0.9, cz + nz * 0.9, 0, 2.0, 2.0, 1.8, 7); }
  // the spear arm: mail sleeve, a small iron shoulder cap, leather glove closed round the shaft
  { const ax = shx + 0.5, ay = shy - 1, z = 5; ell(ax, ay + 0.6, z, 0, 2.8, 2.5, 2.6, 7); arm(ax, ay, z, ax + P.ax, ay + P.ay, z + 1.2, 7.4, 7.2, 2.3, 1.9, 1.7, 3, 3, P.ay > 2 ? 1 : -1); const wx = HAND[0], wy = HAND[1], dx = cos(P.ba), dy = sin(P.ba), zz = z + 1.6;
    if (P.sp > 0.5) { seg(wx - dx * 15, wy - dy * 15, zz, 0.55, wx + dx * 24, wy + dy * 24, zz, 0.5, 12); seg(wx + dx * 22.5, wy + dy * 22.5, zz, 0.9, wx + dx * 24.5, wy + dy * 24.5, zz, 0.8, 7);
      const tx = wx + dx * 24.5, ty = wy + dy * 24.5; qp(0, tx - dy * 1.7, ty + dx * 1.7, zz); qp(1, tx + dx * 7.5, ty + dy * 7.5, zz + 0.2); qp(2, tx, ty, zz + 0.7); tri(0, 1, 2, 8); qp(0, tx + dy * 1.7, ty - dx * 1.7, zz); tri(0, 1, 2, 7);
      seg(wx - dx * 15, wy - dy * 15, zz, 0.8, wx - dx * 13.6, wy - dy * 13.6, zz, 0.7, 7); mark('t', tx + dx * 7.5, ty + dy * 7.5, zz); }
    ell(wx, wy, zz - 0.2, 0, 1.9, 1.9, 1.8, 10); }
}
function lancerWalk(p) { const q = mkPose(LAN_IDLE), w = p * TAU, a = stepFoot(p, LSL, 5, 2.4), b = stepFoot(p + 0.5, LSL, 5, 2.0); q.nx = a[0]; q.ny = a[1]; q.np = a[2]; q.fx = b[0] - 1; q.fy = b[1]; q.fp = b[2];
  q.px = -1.5 + 0.4 * sin(w); q.py = 17.2 + 0.55 * cos(2 * w - 0.5); q.l2 = 0.16 + 0.04 * sin(2 * w + 0.4); q.hp = 0.04 * sin(2 * w - 1); q.sy = 19 + 0.5 * cos(2 * w - 0.9); q.sx = 9.2 + 0.4 * sin(w); q.ay = -8.5 + 0.5 * cos(2 * w); q.ax = 3 + 0.8 * sin(w + 0.3); q.ba = 1.25 + 0.05 * sin(w - 0.4); q.sw = -0.25 + 0.1 * sin(2 * w - 1.3); return q; }
function lancerIdle(u) { const q = mkPose(LAN_IDLE), w = u * TAU, b = sin(w); q.py = 17.6 + 0.25 * b; q.l2 = 0.12 + 0.025 * b; q.hp = 0.06 * sin(w - 1.4); q.sy = 19 + 0.3 * sin(w - 0.6); q.ay = -8.5 + 0.3 * b; q.ba = 1.25 + 0.03 * sin(w - 0.7); q.sw = 0.05 * sin(w - 1.5); return q; }
const L_COIL = { px: -3.5, py: 17, l1: -0.05, l2: -0.08, ax: -8, ay: -4.5, ba: 0.04, sx: 8, sy: 16.5, sr: 0.7, nx: 5, fx: -6.5, yw: -0.12, sw: 0.3 };
const L_LUNGE = { px: 3.5, py: 15.8, l1: 0.3, l2: 0.5, hp: 0.1, ax: 11.5, ay: -6.5, ba: -0.04, sx: 6, sy: 15.5, sr: 0.9, nx: 11, fx: -7, yw: 0.12, sw: -0.6 };
const L_TUP = { px: -3, py: 17.8, l1: -0.1, l2: -0.2, hp: 0.15, ax: -6, ay: 7, ba: 0.3, sx: 9.5, sy: 20, sr: 0.1, nx: 6, yw: -0.15, sw: 0.3 };
const L_TOUT = { px: 2.5, py: 16, l1: 0.3, l2: 0.6, ax: 10, ay: -5, ba: -0.6, sp: 0, nx: 9.5, sx: 7, sy: 17, sr: 0.6, sw: -0.5, yw: 0.1 };
const L_BACK = { px: -4.5, py: 17.2, l1: -0.25, l2: -0.3, hp: 0.5, ax: -4, ay: -9, ba: 1.9, sx: 5, sy: 15.5, sr: 1.1, nx: 5, ny: 2.4, np: 0.4, yw: -0.12, sw: 0.6 };
const L_LAID = { px: 0, py: 4.2, l1: 1.3, l2: 1.6, hp: -0.5, ax: 9, ay: -2.5, ba: 0.03, sx: 13, sy: 1.6, sr: 1.2, st: 1.5, nx: -8, ny: 0.4, np: -1.2, fx: -12, fy: 0.4, fp: -1.2, sw: -0.8 };
function lancerFrame(q) { if (q.hurt >= 0) return [q.hd > 0 ? 'hurtf' : 'hurtb', q.hurt]; const st = q.st, th = q.a === 'throw';
  if (st === 'wind') return [th ? 'twind' : 'wind', q.wl]; if (st === 'strike') return [th ? 'tstrike' : 'strike', q.su]; if (st === 'rec') return [th ? 'trec' : 'rec', q.ru];
  return q.mov ? ['walk', q.ph, 1] : ['idle', q.idle, 1]; }
const LANCER = { rim: '#ffc890', noTint: 1, mats: LAN_M, draw: lancerDraw, frame: lancerFrame, glint: '#fff4d8', tell: 'rgba(255,80,50,0.95)', stride: 20, idleT: 2.0, dieT: 0.9, noGib: { spear: 1, plate: 1 }, snap: { hurtb: 1, hurtf: 1 }, clips: {
  idle: { n: 10, f: lancerIdle, loop: 1 }, walk: { n: 12, f: lancerWalk, loop: 1 },
  wind: { n: 8, f: seq(LAN_IDLE, [[0, {}], [0.25, { py: 16.8, l2: 0.22, ay: -7.5, ba: 0.9 }], [0.75, mkPose(L_COIL, { ax: -7 }), 'out'], [1, L_COIL, 'lin']]) },
  strike: { n: 5, f: seq(LAN_IDLE, [[0, L_COIL], [0.6, mkPose(L_LUNGE, { ax: 10.5 }), 'in'], [1, L_LUNGE, 'out']]) },
  rec: { n: 8, f: seq(LAN_IDLE, [[0, L_LUNGE], [0.25, mkPose(L_LUNGE, { ax: 10.8, py: 16 })], [0.7, { px: 0, ax: 1, ay: -7, ba: 0.7, nx: 6, sy: 18 }], [1, {}]]) },
  twind: { n: 8, f: seq(LAN_IDLE, [[0, {}], [0.25, { py: 16.9, l2: 0.2, ax: 2, ay: -4, ba: 0.9 }], [0.7, L_TUP, 'out'], [1, mkPose(L_TUP, { ax: -6.6, ba: 0.33 }), 'lin']]) },
  tstrike: { n: 5, f: seq(LAN_IDLE, [[0, L_TUP], [0.4, { px: 2, py: 16.5, l1: 0.25, l2: 0.5, ax: 9, ay: 3, ba: -0.15, nx: 9, sx: 7, sy: 17, sr: 0.6, yw: 0.1 }, 'in'], [0.5, mkPose(L_TOUT, { ay: 0, ba: -0.3 }), 'lin'], [1, L_TOUT, 'out']]) },
  trec: { n: 10, f: seq(LAN_IDLE, [[0, L_TOUT], [0.35, { px: 0, l2: 0.02, ax: -5, ay: 4.5, ba: 1.3, sp: 0 }], [0.5, { px: -0.5, l2: 0, ax: -5, ay: 6.5, ba: 1.35, sp: 1 }, 'lin'], [0.8, { ax: 1, ay: -5, ba: 1.3 }], [1, {}]]) },
  hurtb: { n: 6, f: seq(LAN_IDLE, [[0, L_BACK], [0.3, mkPose(L_BACK, { px: -5.5, ny: 0.4, np: 0, l2: -0.2 }), 'out'], [0.75, { px: -2.5, py: 17.2, l2: 0.25 }], [1, {}]]) },
  hurtf: { n: 6, f: seq(LAN_IDLE, [[0, { px: 0.5, py: 15.8, l1: 0.4, l2: 0.8, hp: -0.5, ax: 6, ay: -9, ba: 0.5, sx: 8, sy: 14, sr: 0.5, sw: -0.6, yw: 0.1 }], [0.3, { px: 0.8, py: 16, l1: 0.38, l2: 0.74, hp: -0.4, ax: 6, ay: -9, ba: 0.55, sx: 8, sy: 14.4, sr: 0.5, sw: -0.2, yw: 0.1 }, 'out'], [0.75, { py: 17.3, l2: 0.2 }], [1, {}]]) },
  die: { n: 16, f: seq(LAN_IDLE, [[0, L_BACK], [0.2, mkPose(L_BACK, { px: -5.5, ny: 0.4, np: 0 }), 'out'], [0.45, { px: -2, py: 9.5, l1: 0.15, l2: 0.4, hp: -0.5, ax: 4, ay: -8, ba: 1.5, sx: 9, sy: 12.5, sr: 0.6, nx: 4, fx: -8 }, 'in'], [0.58, { px: -1.5, py: 9.2, l1: 0.25, l2: 0.55, hp: -0.6, ax: 4.5, ay: -8, ba: 1.42, sx: 9.5, sy: 12.5, sr: 0.7, st: 0.15, nx: 4, fx: -8 }], [0.8, L_LAID, 'in'], [0.88, mkPose(L_LAID, { py: 5, hp: -0.2 }), 'out'], [1, L_LAID, 'in']]) } } };
TYPES.lancer = LANCER;

/* ═════════════ VÅLNAD (wraith): what is left of a mourner. A long pale bone mask with black sockets and one lit eye under a crown
   of thorns, a dark cowl behind it, an open ribcage with a corpse-light burning inside, long thin bone arms with spread
   fingers, a bare spine below the ribs and the shroud in separate torn strips that trail behind. No legs. ═════════════ */
const WRA_M = [null,
  ['#1c0e38', '#5a34a8', '#a078f0', 0.0, 1, 1.0, 0],     // 1 shroud strips, lit
  ['#0e0720', '#2c1860', '#5234a0', 0.0, 1, 0.9, 0],     // 2 shroud, the darker inside
  ['#07040e', '#170c2c', '#30205a', 0.0, 1, 1.0, 0],     // 3 cowl and mantle (darkest)
  ['#6c6680', '#d4cce0', '#ffffff', 0.2, 0.93, 1.0, 0],  // 4 bone
  ['#030206', '#080510', '#120a1e', 0.0, 1, 0.0, 0],     // 5 sockets, the dark inside the chest
  ['#d090ff', '#f0c8ff', '#ffffff', 0, 1, 0, 1],         // 6 eye
  ['#8a3cf0', '#c078ff', '#f4e0ff', 0, 1, 0, 1],         // 7 corpse-light
  ['#f0d8ff', '#ffffff', '#ffffff', 0, 1, 0, 1],         // 8 its core
  ['#1c1826', '#4c465c', '#b4aec8', 0.6, 0.88, 1.0, 0],  // 9 thorns
  ['#3c3450', '#8c80a8', '#c8c0e0', 0.1, 0.94, 0.9, 0]]; // 10 far arm bone (dimmer)
const WRA_IDLE = { px: 0, py: 20, l: 0.06, hp: 0.05, ax: 6.5, ay: -7, bx: 5, by: -9, sw: 0.2, fl: 0.0, gl: 0.9, fs: 0.3, jw: 0, col: 0, yw: 0 };
function wraHand(x, y, z, a, sp, m) { ell(x, y, z, 0, 0.9, 0.9, 0.8, m); for (let i = -1.5; i <= 1.5; i++) { const b = a + i * sp, mx = x + cos(b) * 2.2, my = y + sin(b) * 2.2, zz = z + i * 0.7; seg(x, y, z + i * 0.4, 0.36, mx, my, zz, 0.3, m); seg(mx, my, zz, 0.3, mx + cos(b - 0.5) * 2.0, my + sin(b - 0.5) * 2.0, zz, 0.16, m); } }
function wraithDraw(P, F) {
  setView(F, 0.5 + P.yw, 1.22);
  const c = P.col, px = P.px, py = P.py, s = sin(P.l), co = cos(P.l) * (1 - c * 0.55), shx = px + 9.5 * s, shy = py + 9.5 * co, sw = P.sw, tl = 1 - c * 0.7;
  // the bare spine below the ribs, and the shroud: separate long strips of different length, light and dark by turns
  for (let i = 0; i < 4; i++) { const k = i / 3, x = px - k * k * (2 + sw * 7), y = py + 1 - i * 2.6 * tl; ell(x, y, 0, 0, 0.95, 0.8, 0.95, 4); }
  ell(px, py + 0.5, 0, P.l, 3.3, 1.9, 3.5, 3);
  for (let i = 0; i < 7; i++) { const x = px - 4.6 + i * 1.5, z = (i % 2 ? -1 : 1) * (1.2 + (i * 3 % 4) * 0.9), len = (11 + (i * 5 % 4) * 3.2) * tl; rag(x - 1.0, x + 1.0, py, z, len, sw * (0.9 + 0.12 * i) + 0.06 * (i % 3), i % 2 ? 2 : 1, i % 2 ? -1.8 : 2.4, 0.5); }
  // the ribcage: a dark hollow, the light inside it, the ribs across
  { const cx = px + 5.2 * s, cy = py + 5.2 * co, g = P.gl; ell(cx - 0.4, cy, 0, P.l, 2.9, 4.3, 3.2, 5);
    if (g > 0.05) { ell(cx + 2.3, cy + 0.2, 0, 0, 1.9 * g, 2.6 * g, 2.2 * g, 7); ell(cx + 3.1, cy + 0.2, 0.5, 0, 1.0 * g, 1.3 * g, 1.1 * g, 8); } mark('g', cx + 2.4, cy, 0);
    for (let i = 0; i < 4; i++) { const y = cy + (i - 1.5) * 2.1 * (1 - c * 0.5), w = i === 3 ? 2.9 : 3.5; seg(cx - 1.4, y + 0.6, w, 0.55, cx + 3.5, y - 0.3, w * 0.45, 0.5, 4); seg(cx + 3.5, y - 0.3, w * 0.45, 0.5, cx + 3.7, y - 0.4, -w * 0.4, 0.45, 4); seg(cx + 3.7, y - 0.4, -w * 0.4, 0.45, cx - 1.4, y + 0.6, -w, 0.5, 10); }
    seg(cx + 4.0, cy - 3.6 * (1 - c * 0.5), 0.2, 0.6, cx + 3.9, cy + 3.8 * (1 - c * 0.5), 0.2, 0.75, 4); }
  // the mantle: a short torn cape over the shoulders, strips of it down the back
  ell(shx - 0.8, shy - 0.2, 0, P.l * 0.5, 4.6, 1.9, 6.4, 3); ell(shx + 0.4, shy - 0.3, 5.4, 0, 1.5, 1.4, 1.4, 4); ell(shx - 0.4, shy - 0.3, -5.4, 0, 1.4, 1.3, 1.3, 10);
  rag(shx - 5.6, shx - 3.4, shy - 0.5, 2.4, 15 * tl, sw * 1.5 + 0.2, 1, 2.8, 1.5); rag(shx - 5.0, shx - 2.6, shy - 0.5, -2.6, 19 * tl, sw * 1.7 + 0.25, 2, -2.2, -1.2); rag(shx - 3.2, shx - 1.2, shy - 0.5, 5.2, 9 * tl, sw * 1.2 + 0.1, 2, 1.6, 0.8);
  // the head: cowl behind, the long bone mask in front, the crown of thorns
  { const hx = shx + 0.8 + 2 * sin(P.hp), hy = shy + 5.0 * (1 - c * 0.4), ch = cos(P.hp), sh = sin(P.hp), L = (x, y) => [hx + x * ch - y * sh, hy + x * sh + y * ch];
    seg(shx + 0.2, shy + 0.4, 0, 1.1, hx - 0.4, hy - 2.4, 0, 1.0, 4); ell(hx - 1.3, hy + 0.3, 0, P.hp, 3.3, 3.9, 3.5, 3);
    let p = L(1.3, 0.4); ell(p[0], p[1], 0, P.hp, 2.7, 3.2, 2.8, 4); p = L(2.3, -2.4 - P.jw * 0.3); ell(p[0], p[1], 0, P.hp + 0.15, 1.7, 2.3, 1.9, 4);
    p = L(2.5, -4.2 - P.jw * 1.6); ell(p[0], p[1], 0, P.hp, 1.3, 1.0, 1.5, 4); if (P.jw > 0.1) { p = L(2.9, -3.3 - P.jw * 0.7); ell(p[0], p[1], 0, P.hp, 1.0, 0.5 + P.jw * 0.7, 1.2, 5); }
    p = L(3.5, 0.5); ell(p[0], p[1], 1.5, P.hp, 0.9, 1.3, 1.0, 5); ell(p[0] + 0.1, p[1], -1.3, P.hp, 0.9, 1.3, 1.0, 5); p = L(3.9, 0.4); ell(p[0], p[1], 1.6, 0, 0.6, 0.6, 0.5, 6); mark('e', p[0], p[1], 1.6);
    p = L(3.9, -1.5); ell(p[0], p[1], 0.2, P.hp, 0.4, 0.8, 0.5, 5);
    const TH = [[0.55, 6.5, 1.6], [0.95, 8, -1.2], [1.35, 9, 0.8], [1.8, 8, -1.6], [2.25, 7, 1.4], [2.75, 5.5, -0.6], [0.2, 4.5, -1.8]];
    for (const t of TH) { const a = t[0] - sw * 0.12, p0 = L(cos(a) * 2.9 - 0.6, sin(a) * 3.3 + 0.4), p1 = L(cos(a) * (2.9 + t[1]) - 0.6, sin(a) * (3.3 + t[1]) + 0.4); seg(p0[0], p0[1], t[2], 0.62, p1[0], p1[1], t[2] * 1.5, 0.14, 9); }
    for (let i = 0; i < 6; i++) { const a0 = 0.2 + i * 0.45, a1 = a0 + 0.45, p0 = L(cos(a0) * 3.2 - 0.6, sin(a0) * 3.6 + 0.4), p1 = L(cos(a1) * 3.2 - 0.6, sin(a1) * 3.6 + 0.4); seg(p0[0], p0[1], i % 2 ? 1.6 : -1.4, 0.5, p1[0], p1[1], i % 2 ? -1.4 : 1.6, 0.5, 9); } }
  mark('s', shx - 1, shy + 2, 0);
  // the arms: bare bone from the shoulder, long fingers that spread
  { const fx = shx + P.bx, fy = shy - 0.5 + P.by, nx = shx + P.ax, ny = shy - 0.5 + P.ay;
    arm(shx - 0.4, shy - 0.5, -5.4, fx, fy, -3.2, 8.2, 8.4, 0.75, 0.6, 0.5, 10, 10, -1); wraHand(fx, fy, -3.2, 0.1, P.fs, 10);
    arm(shx + 0.4, shy - 0.5, 5.4, nx, ny, 3.6, 8.2, 8.4, 0.8, 0.65, 0.55, 4, 4, -1); wraHand(nx, ny, 3.6, 0.1, P.fs, 4);
    rag(shx - 0.6, shx + 1.4, shy - 1.2, 6.0, 7 * tl, sw + 0.1, 1, 1.6, 0.4);
    const lx = nx + 4.2, ly = ny + 0.4, f = P.fl; if (f > 0.04) { ell(lx, ly, 3.6, 0, 2.3 * f, 2.6 * f, 2.2 * f, 7); ell(lx - 0.6, ly + 2.4 * f, 3.6, 0.3, 1.1 * f, 2.0 * f, 1.0 * f, 7); ell(lx, ly - 0.2 * f, 4.2, 0, 1.2 * f, 1.4 * f, 1.1 * f, 8); } mark('t', lx, ly, 3.6); }
}
function wraithIdle(u) { const q = mkPose(WRA_IDLE), w = u * TAU, b = sin(w); q.py = 20 + 1.3 * b; q.l = 0.06 + 0.04 * sin(w - 0.8); q.hp = 0.05 + 0.07 * sin(w - 1.4); q.ay = -7 + 0.9 * sin(w - 0.5); q.by = -9 + 0.9 * sin(w - 0.9); q.sw = 0.2 + 0.2 * sin(w - 1.8); q.gl = 0.9 + 0.2 * sin(2 * w); q.fs = 0.3 + 0.08 * sin(w - 2.2); return q; }
function wraithDrift(u) { const q = mkPose(WRA_IDLE), w = u * TAU; q.py = 19.6 + 1.0 * sin(w); q.px = 1; q.l = 0.22 + 0.04 * sin(w - 0.8); q.hp = -0.08 + 0.05 * sin(w - 1.4); q.ax = 8.5; q.ay = -5 + 0.8 * sin(w - 0.5); q.bx = 7; q.by = -7 + 0.8 * sin(w - 0.9); q.sw = 0.8 + 0.2 * sin(w - 1.8); q.gl = 0.9 + 0.15 * sin(2 * w); q.fs = 0.4; return q; }
const W_RISE = { px: -2.5, py: 22.5, l: -0.2, hp: 0.3, ax: -3, ay: 9, bx: 4, by: 5, sw: -0.15, fl: 1.2, gl: 1.5, fs: 0.2, jw: 0.5, yw: -0.1 };
const W_CAST = { px: 3, py: 19.5, l: 0.36, hp: -0.12, ax: 14, ay: -1.5, bx: 10, by: -6, sw: 1.0, fl: 0.0, gl: 0.3, fs: 0.75, jw: 1, yw: 0.1 };
const W_BACK = { px: -4, py: 20.5, l: -0.38, hp: 0.55, ax: 4, ay: 6, bx: -7, by: 3, sw: -0.5, fl: 0, gl: 0.3, fs: 0.8, jw: 1, yw: -0.12 };
const W_HEAP = { px: 0, py: 3.6, l: 0.55, hp: -0.8, ax: 9, ay: -9.5, bx: 7, by: -10, sw: 0.9, fl: 0, gl: 0, fs: 0.5, jw: 0.6, col: 1 };
function wraithFrame(q) { if (q.hurt >= 0) return [q.hd > 0 ? 'hurtf' : 'hurtb', q.hurt]; const st = q.st;
  if (st === 'wind') return ['wind', q.wl]; if (st === 'strike') return ['strike', q.su]; if (st === 'rec') return ['rec', q.ru]; return q.mov ? ['walk', q.idle, 1] : ['idle', q.idle, 1]; }
const WRAITH = { rim: '#a8c8ff', noTint: 1, stay: 1, mats: WRA_M, draw: wraithDraw, frame: wraithFrame, glint: '#f4e0ff', tell: 'rgba(200,110,255,0.95)', idleT: 2.2, dieT: 0.9, noGib: { head: 1, limb: 1, rib: 1, plate: 1, spear: 1 }, snap: { hurtb: 1, hurtf: 1 }, clips: {
  idle: { n: 12, f: wraithIdle, loop: 1 }, walk: { n: 12, f: wraithDrift, loop: 1 },
  wind: { n: 9, f: seq(WRA_IDLE, [[0, {}], [0.2, { py: 19, l: 0.16, ax: 8, ay: -6, fl: 0.2, gl: 0.9 }], [0.7, W_RISE, 'out'], [1, mkPose(W_RISE, { py: 23, fl: 1.4, gl: 1.7, ax: -3.6 }), 'lin']]) },
  strike: { n: 4, f: seq(WRA_IDLE, [[0, W_RISE], [0.7, mkPose(W_CAST, { fl: 0.7, gl: 1.0 }), 'in'], [1, W_CAST, 'out']]) },
  rec: { n: 10, f: seq(WRA_IDLE, [[0, W_CAST], [0.2, mkPose(W_CAST, { px: 3.4 })], [0.6, { px: 1, py: 18.5, l: 0.22, hp: -0.3, ax: 5, ay: -11, bx: 4, by: -11.5, sw: 0.5, gl: 0.25, fs: 0.15 }], [1, {}]]) },
  hurtb: { n: 6, f: seq(WRA_IDLE, [[0, W_BACK], [0.3, mkPose(W_BACK, { px: -5 }), 'out'], [0.75, { px: -2, py: 19.5, l: 0.12 }], [1, {}]]) },
  hurtf: { n: 6, f: seq(WRA_IDLE, [[0, { px: 2, py: 18.5, l: 0.55, hp: -0.5, ax: 8, ay: -10, bx: 7, by: -10.5, sw: 1.0, gl: 0.3, fs: 0.8, jw: 1 }], [0.3, { px: 2.4, py: 18.6, l: 0.5, hp: -0.4, ax: 8, ay: -10, bx: 7, by: -10.5, sw: 0.8, gl: 0.3, fs: 0.7, jw: 0.8 }, 'out'], [0.75, { py: 19.6, l: 0.2 }], [1, {}]]) },
  die: { n: 14, f: seq(WRA_IDLE, [[0, W_BACK], [0.2, mkPose(W_BACK, { py: 23, gl: 1.6, ay: 9, by: 8 }), 'out'], [0.4, { px: -2, py: 22, l: -0.1, hp: 0.5, ax: 3, ay: 3, bx: 2, by: 2, gl: 0.1, sw: 0, col: 0.1, jw: 1, fs: 0.8 }], [0.85, W_HEAP, 'in'], [0.92, mkPose(W_HEAP, { py: 4.4 }), 'out'], [1, W_HEAP, 'in']]) } } };
TYPES.wraith = WRAITH;

/* ───────────── baking: one frame per job, a clip's frames side by side in one canvas, both facings ───────────── */
const SETS = {}, QUEUE = []; const STAT = { jobs: 0, ms: 0, worst: 0, err: 0, drawMs: 0, draws: 0 };
function rimOf() { try { if (typeof T !== 'undefined' && T && typeof T.rim === 'string' && /^#[0-9a-f]{6}$/i.test(T.rim)) return T.rim; } catch (e) { } return '#a8c0d2'; }
function setOf(type, out, peek) { const rim = rimOf(), key = type + ':' + out + ':' + rim; let s = SETS[key]; if (s || peek) return s || null; const TY = TYPES[type]; if (!TY) return null;
  s = SETS[key] = { key, type, out, rim, ready: false, fr: {}, sheets: [], pend: {}, todo: 0, px: 0, ms: 0 };
  for (const F of [1, -1]) for (const c in TY.clips) { const n = TY.clips[c].n; s.fr[c + F] = new Array(n); for (let i = 0; i < n; i++) { QUEUE.push([s, c, i, F]); s.todo++; } }
  for (const k in SETS) if (SETS[k] !== s && SETS[k].type === type && SETS[k].ready && (SETS[k].out !== out || SETS[k].rim !== rim)) delete SETS[k];   // an older scale or act's light: let it go
  return s; }
/* a frame is baked in two steps so no single step is long: (A) model drawn and shaded into the buffer, (B) the buffer resolved to
   pixel data. A clip's frames wait as pixel data until the clip is complete; a third kind of step (C) lays them side by side in one canvas. */
let HALF = null;
function bakeA(job) { const s = job[0], TY = TYPES[s.type], C = TY.clips[job[1]], n = C.n, i = job[2], F = job[3], u = C.loop ? i / n : i / (n - 1);
  useBuf(s.out); clearBuf(); setMats(TY.mats, TY.rim || s.rim); AN.tx = AN.ty = AN.ex = AN.ey = AN.sx = AN.sy = 0; TY.draw(C.f(u), F); const an = [AN.tx, AN.ty, AN.ex, AN.ey, AN.sx, AN.sy]; S = BUF.s; shadeBuf(); HALF = { job, an }; }
function bakeB() { const job = HALF.job, an = HALF.an; HALF = null; const s = job[0], n = TYPES[s.type].clips[job[1]].n, i = job[2], key = job[1] + job[3];
  const R = resolve(main), P = s.pend[key] || (s.pend[key] = []); P[i] = R ? { R, an } : null; let done = 0; for (let k = 0; k < n; k++) if (P[k] !== undefined) done++;
  if (done === n) QUEUE.unshift([s, job[1], -1, job[3]]); }
function bakeC(job) { const s = job[0], key = job[1] + job[3], P = s.pend[key], n = P.length; let w = 0, h = 1; for (const p of P) if (p) { w += p.R.w + 1; if (p.R.h > h) h = p.R.h; } const c = newCv(max(1, w), h), x = c.getContext('2d', { willReadFrequently: true }); let sx = 0;
  for (let k = 0; k < n; k++) { const p = P[k]; if (!p) continue; x.putImageData(p.R.im, sx, 0); s.fr[key][k] = { c, sx, sy: 0, w: p.R.w, h: p.R.h, dx: p.R.x / s.out - GOX, dy: p.R.y / s.out - GOY, an: p.an, k: job[1] }; sx += p.R.w + 1; }
  s.px += w * h; s.sheets.push(c); delete s.pend[key]; s.todo -= n; if (s.todo <= 0) { s.ready = true; s.rt = now(); } }
function busy() { return QUEUE.length > 0 || !!HALF; }
function pump(budget, cap) { if (!busy()) return; const t0 = now(); let t = t0, nj = 0;
  do { if (++nj > (cap || 4)) break; let set = null;
    try { if (HALF) { set = HALF.job[0]; bakeB(); } else { const job = QUEUE.shift(); set = job[0]; if (set.dead) continue; if (job[2] < 0) bakeC(job); else bakeA(job); } } catch (e) { HALF = null; STAT.err++; if (set) set.bad = true; if (STAT.err < 4 && typeof console !== 'undefined') console.error('enemies3d bake', e && e.stack || e); }
    const t1 = now(), d = t1 - t; STAT.jobs++; STAT.ms += d; if (set) set.ms += d; if (d > STAT.worst) STAT.worst = d; t = t1; } while (busy() && t - t0 + (STAT.ms / STAT.jobs) < budget); }
/* the scale the canvas will have in play (the game's own rule, asked as if play had begun) so the act card can be used for baking */
function wantOut() { try { if (typeof HIRES_NOW !== 'undefined' && HIRES_NOW > 1) return HIRES_NOW; if (typeof HIRES_FORCE !== 'undefined' && HIRES_FORCE) return HIRES_FORCE; if (typeof HIRES === 'undefined' || HIRES < 2 || !win.W3D) return 1;
    const k = typeof FIN !== 'undefined' && FIN ? FIN.k | 0 : 0; if (k < 2) return 1; let n = min(HIRES, k); while (n > 1 && k % n) n--; return n > 1 ? n : min(HIRES, k); } catch (e) { return 1; } }
/* the kinds the present act can send (its encounter plan and zone waves); a second husk build only where the act is small */
function roster() { const out = []; try { const A = ACTS[act], src = JSON.stringify([typeof ENC !== 'undefined' && A ? ENC[A.key] : 0, A ? A.zones : 0]); for (const t in TYPES) if (!TYPES[t].of && src.indexOf('"' + t + '"') >= 0) out.push(t); } catch (e) { }
  if (!out.length) out.push('husk'); if (out.indexOf('husk') >= 0 && out.length <= 4) out.push('husk_b'); return out; }
function prepare() { if (!win.E3D) return; const out = wantOut(); if (out < 2) return; const want = roster(); useBuf(out);
  for (const k in SETS) if (want.indexOf(SETS[k].type) < 0) { SETS[k].dead = true; delete SETS[k]; }   // another act's kinds: free their sheets
  for (let i = QUEUE.length - 1; i >= 0; i--) if (QUEUE[i][0].dead) QUEUE.splice(i, 1);
  for (const t of want) setOf(t, out); }

/* ───────────── drawing ───────────── */
const sign = v => v > 0 ? 1 : v < 0 ? -1 : 0, REC = new WeakMap();
let RIMCV = null, RIMX = null; const CC = [];
const TINT = ['rgba(238,228,200,0.2)', 'rgba(64,108,82,0.3)', 'rgba(152,64,26,0.28)', null], VAR = [[1, 1, 0], [1.08, 0.84, 0.14], [0.92, 1.17, -0.1], [1.16, 1.0, 0.02], [0.9, 0.92, 0.06]];   /* tint: bone white, grey-green, rust, plain; build: plain, bent and low, upright and lanky, broad, small */   // [width, height, lean]
function hsh(e, k) { return floor(abs(sin((e.ph || 0) * k + k)) * 9973); }
/* the frame as this one creature wears it: its own tint, an elite's charring or stone skin, kept inside the figure's own shape */
function wear(f, i, tint, el, n) { let c = CC[i]; if (!c || f.w > c.width || f.h > c.height) { c = CC[i] = newCv(max(c ? c.width : 0, ceil(f.w / 32) * 32 + 32), max(c ? c.height : 0, ceil(f.h / 32) * 32 + 32)); c.x = c.getContext('2d'); } const x = c.x;
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, f.w + 1, f.h + 1); x.drawImage(f.c, f.sx, f.sy, f.w, f.h, 0, 0, f.w, f.h); x.globalCompositeOperation = 'source-atop';
  if (tint) { x.fillStyle = tint; x.fillRect(0, 0, f.w, f.h); }
  if (el === 'eld') { x.fillStyle = 'rgba(22,9,6,0.52)'; x.fillRect(0, 0, f.w, f.h); const fr = floor(time * 5);   // charred, embers alive in the cracks
    for (let j = 0; j < 12; j++) { const ex = (j * 37 + fr * 13) % 61 / 61 * f.w, ey = (j * 53 + fr * 7) % 47 / 47 * f.h, r = n * (0.35 + (j & 1) * 0.2); x.fillStyle = j % 3 ? '#ff7a3a' : '#ffd070'; x.beginPath(); x.ellipse(ex, ey, r, r * 1.5, 0, 0, TAU); x.fill(); } }
  else if (el === 'skold') { x.fillStyle = 'rgba(128,124,110,0.36)'; x.fillRect(0, 0, f.w, f.h); }
  x.globalCompositeOperation = 'source-over'; return c; }
function poly(pts, x, y, w, h, col) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < pts.length; i += 2) { const px = x + pts[i] * w, py = y + pts[i + 1] * h; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill(); }
const SLAB = [-0.5, -0.15, -0.2, -0.5, 0.3, -0.5, 0.5, -0.1, 0.42, 0.42, -0.3, 0.5], SLAB_L = [-0.5, -0.15, -0.2, -0.5, 0.3, -0.5, 0.08, -0.2, -0.3, 0.02], SLAB_D = [0.5, -0.1, 0.42, 0.42, -0.3, 0.5, -0.08, 0.2, 0.26, 0.08];
const SHARD = [-0.5, 0, -0.12, -1, 0.2, -0.8, 0.5, 0], SHARD_L = [-0.5, 0, -0.12, -1, 0.02, 0], SHARD_D = [0.2, -0.8, 0.5, 0, 0.16, 0];
function stone(P0, PL, PD, x, y, w, h, n) { const o = 1.2 / n; g.fillStyle = '#0c080a'; g.strokeStyle = '#0c080a'; g.lineWidth = o * 2; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < P0.length; i += 2) { const px = x + P0[i] * w, py = y + P0[i + 1] * h; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.stroke();
  poly(P0, x, y, w, h, '#7c7a6a'); poly(PL, x, y, w, h, '#d0ceb8'); poly(PD, x, y, w, h, '#4a483e'); }
function star(x, y, r, col, al) { const a0 = g.globalAlpha, k = 0.13; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a0 * al; g.fillStyle = col;
  for (let j = 0; j < 2; j++) { const R1 = j ? r * 0.55 : r, c = j ? 0.7071 : 1, s = j ? 0.7071 : 0; g.beginPath(); for (let i = 0; i < 8; i++) { const rr = i & 1 ? R1 * k * 1.4142 : R1, an = i * PI / 4, ux = cos(an), uy = sin(an); const px = x + rr * (ux * c - uy * s), py = y + rr * (ux * s + uy * c); if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill(); }
  g.globalAlpha = a0; g.globalCompositeOperation = 'source-over'; }
function draw3(e, s, TY, fade) {
  const ty = e.type, base = !!EDEF[ty], D = EDEF[ty] || MON.def[ty], st = e._st || e.st, t = e.t, a = e.atk || '', n = s.out;
  const X0 = round(e.x - camX); if (X0 < -90 || X0 > W + 90) return true; if (st === 'spawn' && t < 0) return base;
  let wd, sd, rd, wo = 0;
  if (base) { const fast = e.elite === 'snabb' ? 1.6 : 1; wd = D.wind / fast; sd = a === 'charge' ? 0.62 : D.st; rd = D.rec / fast; wo = e.wo || 0; }
  else { const A = D.atk[a]; wd = (A ? A.wind : 0.5) / monWF(e); sd = A ? min(A.st, 0.6) : 0.2; rd = (A ? A.rec : 0.5) / monFast(e); }
  const q = { st, t, a, raw: false, mov: (st === 'walk' || st === 'mv') && abs(e.vx) > 4, wl: st === 'wind' ? clamp((t + wo) / (wd + wo), 0, 1) : 0, wu: 0, s: 0, c: 1, fe: 0, e };
  if (typeof enmTauntQ === 'function') enmTauntQ(e, q, wd, ty === 'hund' ? 'bett' : '');
  const hitT = typeof enmHitT === 'function' ? enmHitT(e) : 0, hitD = typeof enmHitD === 'function' ? enmHitD(e) : -e.face;
  q.su = st === 'strike' ? clamp(t / sd, 0, 1) : 0; q.ru = st === 'rec' ? clamp(t / rd, 0, 1) : 0; q.fall = clamp((e.vy || 0) / 240, -1, 1); q.vl = e.vx * e.face;
  q.hurt = st === 'hurt' ? clamp(t / 0.34, 0, 1) : -1; q.hd = hitD * e.face > 0 ? 1 : -1;
  q.ph = e.wd != null ? e.wd / (TY.stride || 20) + (e.ph || 0) / TAU : (time * (TY.rate || 8) + (e.ph || 0)) / TAU * (e.vx * e.face < 0 ? -1 : 1); q.idle = time / ((TY.idleT || 1.7) * (0.8 + 0.5 * (hsh(e, 2.3) % 100) / 100)) + (e.ph || 0);
  const F = e.face < 0 ? -1 : 1, pk = TY.frame(q, e), L = s.fr[pk[0] + F]; if (!L) return false; const ln = L.length, f = pk[2] ? L[((round(pk[1] * ln) % ln) + ln) % ln] : L[clamp(round(pk[1] * (ln - 1)), 0, ln - 1)]; if (!f) return false;
  const X = round((e.x - camX) * n) / n, Y = round(e.y * n) / n, sp = st === 'spawn' ? 1 - clamp(t / 0.7, 0, 1) : 0, u = 1 - sp;
  if (typeof enmShadow === 'function') { const M0 = typeof MON !== 'undefined' ? MON : null, r0 = M0 && M0.rend; if (M0) M0.rend = true; try { enmShadow(e, X0, D, base ? 0 : 1); } finally { if (M0) M0.rend = r0; } }
  /* this creature's build: width, height, lean and tint from its own phase number */
  const vr = TY.plain ? VAR[0] : VAR[hsh(e, 3.7) % VAR.length], vx = vr[0], vy = vr[1], lean = vr[2], tint = TY.plain || TY.noTint ? null : TINT[hsh(e, 5.3) % TINT.length], el = e.elite === 'eld' || e.elite === 'skold' ? e.elite : '';
  const AX = i => F * (f.an[i] * vx + lean * f.an[i + 1] * vy), AY = i => -f.an[i + 1] * vy;
  /* a change of clip is cross-faded over four frames (blows and flinches cut hard) */
  let r = REC.get(e); if (!r) REC.set(e, r = { k: '', f: null, pf: null, t0: -9, F });   /* r.s: the set it wears (setFor) */
  if (r.k !== f.k || r.F !== F) { r.pf = r.F === F && (r.k === 'idle' || r.k === 'walk') && (f.k === 'idle' || f.k === 'walk') && st !== 'spawn' && time - r.tl < 0.1 ? r.f : null;   /* only walk <-> idle is cross-faded: every other clip starts on the pose the last one ended on */ r.t0 = time; r.k = f.k; r.F = F; }
  const bk = r.pf ? clamp((time - r.t0) / 0.066, 0, 1) : 1; if (bk >= 1) r.pf = null; r.f = f; r.tl = time; r.ex = AX(2); r.ey = AY(2);
  g.save(); g.translate(X, Y); if (fade < 1) g.globalAlpha *= fade;
  const tell = q.st === 'wind' && !q.fe, hold = tell ? clamp((q.wl - 0.6) / 0.4, 0, 1) : 0, rl = !tell || D.fly ? 0 : base ? (a === '' || a === 'charge' ? (a === 'charge' ? 150 : D.reach || 0) : 0) : a === 'snurr' ? D.reach2 : a === 'bett' || a === 'bak' || a === 'hugg' || a === 'spy' || a === 'klyv' ? D.reach : 0;
  if (rl > 0 && q.wl > 0.1) { const a0 = g.globalAlpha, bb = a === 'snurr'; g.save(); g.translate(bb ? 0 : F * rl * 0.5, -0.5); g.scale(1, 0.17); glow(0, 0, bb ? rl : rl * 0.56, 'rgba(255,112,40,1)', (0.3 + 0.6 * q.wl * q.wl) * a0); g.restore(); g.globalAlpha = a0; g.globalCompositeOperation = 'source-over'; }   // the path of the blow: a soft ember glow on the floor that brightens as the blow comes
  if (e.elite || e.pack) { g.save(); g.scale(F, 1); try { const al0 = g.globalAlpha; glow(0, -D.h / 2, D.h * (e.elite ? 1 : 0.8), AFX[e.elite || e.pack].c, (e.elite ? 0.42 : 0.2) + 0.12 * sin(time * 8)); g.globalAlpha = al0; if (st !== 'spawn') { enmEliteBack(e, D); if (e.elite === 'eld' && typeof enmAfxBack === 'function') { g.scale(F, 1); enmAfxBack(e, F); } } } catch (x) { } g.restore(); }
  if (st === 'spawn') {
    if (D.fly) { g.globalAlpha *= u * u; g.translate(0, (1 - ez(u)) * -16); }
    else {   // claws up out of a heaving mound of grave dirt (the mound is the old drawing's; the body rises smoothly behind it)
      g.save(); g.scale(F, 1); for (let i = 0; i < 7; i++) { const mh = round((1 - u) * (3 + 4 * abs(sin(i * 2.1 + e.ph))) + sin(time * 30 + i) * (1 - u)); if (mh > 0) R(-D.w + i * (D.w * 2 / 7), -mh, round(D.w * 2 / 7) + 1, mh, i & 1 ? '#0c0a10' : '#16121a'); } g.restore();
      g.beginPath(); g.rect(-80, -140, 160, 140); g.clip(); g.translate(sin(time * 38) * (1 - u) * 1.2, D.h * 1.15 * (1 - ez(u))); } }
  const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  if (el === 'skold' && st !== 'spawn') { const bx = AX(4) - F * 3, by = AY(4) + 3, k = D.h < 24 ? 0.6 : 1;   // the crest: three shards standing up behind the back
    stone(SHARD, SHARD_L, SHARD_D, bx - F * 5, by + 5, 6 * k, 11 * k, n); stone(SHARD, SHARD_L, SHARD_D, bx, by + 1, 7 * k, 15 * k, n); stone(SHARD, SHARD_L, SHARD_D, bx + F * 4.5, by + 2, 5 * k, 9 * k, n); }
  const push = hitT > 0 ? hitD * 2 : 0, al = g.globalAlpha;
  g.save(); g.translate(push + (hold > 0 ? sin(time * 57) * 0.35 * hold : 0), 0); g.transform(1, 0, -F * lean, 1, 0, 0); g.scale(vx * (1 + 0.025 * hold), vy * (1 - 0.045 * hold));   // the held wind-up trembles and sinks
  const put = (fr, i, alpha) => { const c = tint || el ? wear(fr, i, tint, el, n) : null, dw = fr.w / n, dh = fr.h / n; g.globalAlpha = al * alpha;
    if (c) g.drawImage(c, 0, 0, fr.w, fr.h, fr.dx, fr.dy, dw, dh); else g.drawImage(fr.c, fr.sx, fr.sy, fr.w, fr.h, fr.dx, fr.dy, dw, dh); };
  if (e.elite === 'snabb' && abs(e.vx) > 20) { for (let i = 3; i >= 1; i--) { g.globalAlpha = al * 0.16 * (4 - i) / 3 * 1.6; g.drawImage(f.c, f.sx, f.sy, f.w, f.h, f.dx - sign(e.vx) * i * 5, f.dy, f.w / n, f.h / n); } }
  if (r.pf) { put(r.pf, 1, 1 - bk * bk); put(f, 0, 1 - (1 - bk) * (1 - bk)); } else put(f, 0, 1);
  g.globalAlpha = al;
  if (hitT > 0) {   // struck: a hot rim on the side the blow came from and a lift of the whole body, never a white cut-out
    if (!RIMCV || f.w > RIMCV.width || f.h > RIMCV.height) { RIMCV = newCv(max(RIMCV ? RIMCV.width : 0, ceil(f.w / 32) * 32 + 32), max(RIMCV ? RIMCV.height : 0, ceil(f.h / 32) * 32 + 32)); RIMX = RIMCV.getContext('2d'); }
    { const k = clamp(hitT / 0.07, 0.35, 1), o = max(2, round(n * 0.9)), x = RIMX, dw = f.w / n, dh = f.h / n; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, RIMCV.width, RIMCV.height); x.drawImage(f.c, f.sx, f.sy, f.w, f.h, 0, 0, f.w, f.h);
      x.globalCompositeOperation = 'destination-out'; x.drawImage(f.c, f.sx, f.sy, f.w, f.h, hitD * o, round(o * 0.5), f.w, f.h); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#ffe6ae'; x.fillRect(0, 0, f.w, f.h);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * 0.55 * k; g.drawImage(f.c, f.sx, f.sy, f.w, f.h, f.dx, f.dy, dw, dh); g.globalCompositeOperation = 'source-over'; g.globalAlpha = al * k; g.drawImage(RIMCV, 0, 0, f.w, f.h, f.dx, f.dy, dw, dh); g.globalAlpha = al; } }
  g.restore();
  if (el === 'skold' && st !== 'spawn') { const bx = AX(4) + push, by = AY(4), k = D.h < 24 ? 0.6 : 1; stone(SLAB, SLAB_L, SLAB_D, bx - F * 1.5, by - 1, 10 * k, 7.5 * k, n); stone(SLAB, SLAB_L, SLAB_D, bx + F * 6, by + 3.5, 8 * k, 5.5 * k, n); }
  if (tell && st !== 'spawn') { const k = q.wl, a0 = g.globalAlpha;   // the tell, on the figure: the eye flares, a glint grows on the weapon's point
    if (TY.tell && (f.an[2] || f.an[3])) { glow(AX(2), AY(2), 2 + 3.2 * k, TY.tell, (0.35 + 0.55 * k) * a0); glow(AX(2), AY(2), 0.9 + 1.1 * k, 'rgba(255,236,200,0.95)', 0.9 * k * a0); }
    g.globalAlpha = a0; g.globalCompositeOperation = 'source-over';
    if (TY.glint && k > 0.5 && (f.an[0] || f.an[1])) { const kk = (k - 0.5) * 2; star(AX(0), AY(0), 1.5 + 3.5 * kk * kk + sin(time * 40) * 0.4, TY.glint, 0.5 + 0.4 * kk); } }
  if (TY.eye && st !== 'spawn' && (f.an[2] || f.an[3])) { const a0 = g.globalAlpha; glow(AX(2), AY(2), TY.eyeR || 5, TY.eye, 0.5 * a0); g.globalAlpha = a0; g.globalCompositeOperation = 'source-over'; }
  g.imageSmoothingEnabled = sm;
  e._wl = 0; e._rl = rl; e._rb = 0;   /* the old 1x reach bars stay off for our kinds: the floor glow above is the mark */
  if (base && e.elite && e._st && e._st !== 'spawn' && typeof AFX !== 'undefined' && AFX[e.elite]) { try { const y = round(-e.h - 12), nm = AFX[e.elite].n, c = AFX[e.elite].p, w = round(28 * clamp(e.hp / e.max, 0, 1));   // render() skips its name bar while we hide the state from it: the same bar, here
      if (typeof hfText === 'function' && typeof HF3 !== 'undefined') hfText(HF3, nm, 0, y - 6, c, 1, 1); R(-15, y + 1, 30, 5, '#050308'); R(-14, y + 2, 28, 3, '#1a0a10'); R(-14, y + 2, w, 3, c); R(-14, y + 2, w, 1, '#ffffff'); R(-16, y, 1, 7, '#c8963c'); R(15, y, 1, 7, '#c8963c'); } catch (x) { } }
  if (e.elite && st !== 'spawn' && base && typeof enmEliteCrown === 'function') { g.save(); g.scale(F, 1); try { enmEliteCrown(e); } catch (x) { } g.restore(); }
  g.restore(); return true;
}
function active() { return !!win.E3D && typeof HIRES_NOW !== 'undefined' && HIRES_NOW > 1 && typeof main !== 'undefined' && g === main; }
/* which baked set a creature wears: its kind, or the kind's second build when that is baked (picked by its phase number) */
function setFor(e, out) { let r = REC.get(e); if (r && r.s && SETS[r.s.key] === r.s) return r.s; let s = setOf(e.type, out); if (!s || !s.ready) return s; if (e.type === 'husk' && hsh(e, 7.1) % 5 < 2) { const b = setOf('husk_b', out, true); if (b && b.ready && !b.bad) s = b; }
  if (!r) REC.set(e, r = { k: '', f: null, pf: null, t0: -9, F: 0 }); r.s = s; return s; }
if (typeof drawEnemy === 'function') { const d0 = drawEnemy;
  drawEnemy = function (e, raw) { if (!raw && e && TYPES[e.type] && !e.giant && active()) { let ok = false; const t0 = now();
      try { const s = setFor(e, HIRES_NOW); if (s && s.ready && !s.bad) { const fd = clamp((t0 - s.rt) / 350, 0, 1); if (fd < 1) d0.apply(this, arguments); ok = draw3(e, s, TYPES[s.type], fd); } } catch (x) { STAT.err++; try { g.restore(); } catch (y) { } if (STAT.err > 6) win.E3D = false; if (typeof console !== 'undefined' && STAT.err < 4) console.error('enemies3d draw', x && x.stack || x); }
      if (ok) { STAT.drawMs += now() - t0; STAT.draws++; return; } }
    return d0.apply(this, arguments); }; }
/* the eye glows render() lays over the four older kinds sit where the pixel sprite's head was: move them onto the new head */
const EYEC = { 'rgba(255,60,40,0.9)': ['husk', 5, 29], 'rgba(255,70,50,0.9)': ['lancer', 3, 37], 'rgba(200,110,255,0.9)': ['wraith', 3, 27], 'rgba(255,210,120,0.9)': ['brute', 7, 46] };
if (typeof glow === 'function') { const g0 = glow;
  glow = function (x, y, r, col, a) { if (r === 7 && a === 0.55 && EYEC[col] && TYPES[EYEC[col][0]]) { try { if (active()) { const o = EYEC[col]; let best = null, bd = 14;
        for (const e of ens) if (e.type === o[0] && !e.dead && e.y - o[2] === y) { const d = abs(x - e.face * o[1] - round(e.x - camX)); if (d < bd) { bd = d; best = e; } }
        const rc = best && REC.get(best); if (rc && rc.tl !== undefined && time - rc.tl < 0.1 && (rc.ex || rc.ey)) return g0.call(this, x - best.face * o[1] + rc.ex, best.y + rc.ey, 5, col, a); } } catch (z) { } }
    return g0.apply(this, arguments); }; }
/* the body the game cuts in two when the creature dies: our hurt frame, brought down to the size the cut code works at */
if (typeof enmCutBody === 'function') { const c0 = enmCutBody;
  enmCutBody = function (e) { try { if (e && TYPES[e.type] && win.E3D && typeof HIRES_NOW !== 'undefined' && HIRES_NOW > 1 && typeof ENM_BUF !== 'undefined') { const s = setFor(e, HIRES_NOW), TY = s && TYPES[s.type];
        if (s && s.ready && !s.bad) { const F = e.face < 0 ? -1 : 1, f = s.fr[(TY.cut || 'hurtb') + F][1], B = ENM_BUF, c = newCv(B.W, B.H), x = c.getContext('2d', { willReadFrequently: true }), n = s.out; x.imageSmoothingEnabled = true; if ('imageSmoothingQuality' in x) x.imageSmoothingQuality = 'high';
          x.drawImage(f.c, f.sx, f.sy, f.w, f.h, B.ox + f.dx, B.oy + f.dy, f.w / n, f.h / n); return { cv: c, ox: B.ox, oy: B.oy, face: F }; } } } catch (x) { STAT.err++; }
    return c0.apply(this, arguments); }; }
/* a performed death: the creature's own baked collapse, played where it fell, then the ground takes it. The game's cut halves
   (1x pixel pieces) are taken out of the gib list for our kinds; blood and scraps stay the effects code's. Display only. */
const CORPSE = []; let RFR = 0, CFR = -1;   /* render counter, and the render the fallen were last drawn in (once per frame, at the first hero) */
if (typeof kill === 'function') { const k0 = kill;
  kill = function (e, dir, heavy) { let s = null, n0 = 0, m0 = 0;
    try { if (e && !e.dead && TYPES[e.type] && !e.giant && win.E3D) { const rc = REC.get(e); s = rc && rc.s && SETS[rc.s.key] === rc.s ? rc.s : null;   /* the set it was last drawn from: whatever the scale is this very frame */ if (!(s && s.ready && !s.bad && s.fr.die1 && rc && time - rc.tl < 0.5)) s = null; }
      n0 = typeof gibs !== 'undefined' ? gibs.length : 0; m0 = typeof MON !== 'undefined' && MON.fx ? MON.fx.length : 0; } catch (x) { s = null; }
    const r = k0.apply(this, arguments);
    if (s) try { const TY = TYPES[s.type]; for (let i = gibs.length - 1; i >= n0; i--) { const q = gibs[i]; if (q && (q.cv || (TY.noGib && TY.noGib[q.kind]))) gibs.splice(i, 1); }
      if (typeof MON !== 'undefined' && MON.fx) for (let i = MON.fx.length - 1; i >= m0; i--) if (MON.fx[i] && MON.fx[i].k === 'die') MON.fx.splice(i, 1);
      { const d = dir < 0 ? -1 : 1; let tx = e.x + (TY.stay ? 0 : d * (heavy ? 22 : 14)); if (typeof heroes !== 'undefined') for (const hh of heroes) if (hh && abs(tx - hh.x) < 28) tx = hh.x + d * 28;   // thrown clear of whoever struck it, never left lying inside a hero
        CORPSE.push({ s, e, x: e.x, y: e.y, F: e.face < 0 ? -1 : 1, sl: tx - e.x, t0: time }); } if (CORPSE.length > 20) CORPSE.shift(); } catch (x) { STAT.err++; }
    return r; }; }
function drawCorpses() { const n = HIRES_NOW, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  for (let i = CORPSE.length - 1; i >= 0; i--) { const c = CORPSE[i], tt = time - c.t0, TY = TYPES[c.s.type], D = EDEF[c.s.type] || EDEF[TY.of] || MON.def[c.s.type]; if (tt < 0 || tt > 4.4 || SETS[c.s.key] !== c.s) { CORPSE.splice(i, 1); continue; }
    const L = c.s.fr['die' + c.F], dur = TY.dieT || 0.8, f = L[clamp(round(tt / dur * (L.length - 1)), 0, L.length - 1)]; if (!f) continue;
    const gy = typeof GY !== 'undefined' ? GY : c.y, y = c.y < gy ? min(gy, c.y + 420 * tt * tt) : c.y, sl = c.sl * (1 - (1 - min(1, tt / 0.42)) ** 2), X = round((c.x + sl - camX) * n) / n; if (X < -90 || X > W + 90) continue;
    const e = c.e, vr = TY.plain ? VAR[0] : VAR[hsh(e, 3.7) % VAR.length], tint = TY.plain || TY.noTint ? null : TINT[hsh(e, 5.3) % TINT.length], sink = tt > 3.3 ? ez(min(1, (tt - 3.3) / 1.1)) * ((D && D.h || 30) * 0.5 + 6) : 0;
    g.save(); g.translate(X, round(y * n) / n); g.beginPath(); g.rect(-90, -150, 180, 150.7); g.clip(); g.translate(0, sink); g.transform(1, 0, -c.F * vr[2] * max(0, 1 - tt / 0.5), 1, 0, 0); g.scale(vr[0], vr[1]);
    const cv = tint ? wear(f, 0, tint, '', n) : null; if (cv) g.drawImage(cv, 0, 0, f.w, f.h, f.dx, f.dy, f.w / n, f.h / n); else g.drawImage(f.c, f.sx, f.sy, f.w, f.h, f.dx, f.dy, f.w / n, f.h / n);
    g.restore(); }
  g.imageSmoothingEnabled = sm; }
/* the fallen are drawn in the creatures' layer: just before the first hero of the frame */
if (typeof drawHero === 'function') { const h0 = drawHero; drawHero = function (hh, bodyOnly) { if (CORPSE.length && !bodyOnly && CFR !== RFR) { try { if (active() && typeof state !== 'undefined' && state === 'play') { CFR = RFR; drawCorpses(); } } catch (x) { STAT.err++; try { g.restore(); } catch (y) { } CORPSE.length = 0; } } return h0.apply(this, arguments); }; }
/* one or two bake jobs per rendered frame; an act's kinds are asked for (and the first jobs done) when the act starts */
if (typeof render === 'function') { const r0 = render; let lab = '', labT = 0;
  render = function () { let worn = null, r; RFR++;
    /* render() draws a 1x hairline cross over every creature in its wind-up: ours carry their own tell, so for that pass they wear the state it skips (js/monsters.js does the same for its kinds) */
    try { if (win.E3D && typeof HIRES_NOW !== 'undefined' && HIRES_NOW > 1 && typeof ens !== 'undefined') { const tn = now(); for (const e of ens) if (e && !e.dead && e.st === 'wind' && !e._st && EDEF[e.type] && TYPES[e.type] && !e.giant) { const s = setOf(e.type, HIRES_NOW, true); if (s && s.ready && !s.bad && tn - s.rt > 350) { (worn || (worn = [])).push(e); e._st = e.st; e.st = 'spawn'; } } } } catch (x) { STAT.err++; }
    try { r = r0.apply(this, arguments); } finally { if (worn) for (const e of worn) { e.st = e._st; e._st = null; } }
    try { if (win.E3D && busy()) { if (typeof state !== 'undefined' && state === 'play') pump(8, 2); else pump(24, 12); }
      if (labT > now() && typeof hfText === 'function' && typeof HF5 !== 'undefined') { const og = g; g = main; try { hfText(HF5, lab, 320 - (lab.length * 3), 40, '#e8dcc0'); } catch (x) { } g = og; } } catch (x) { STAT.err++; }
    return r; };
  if (typeof win.addEventListener === 'function') win.addEventListener('keydown', e => { if (e && e.code === 'F9' && !e.repeat) { if (e.preventDefault) e.preventDefault(); win.E3D = !win.E3D; try { win.localStorage && win.localStorage.setItem('askfall.e3d', win.E3D ? '1' : '0'); } catch (x) { } lab = win.E3D ? 'FIENDER SKARPA' : 'FIENDER PIXEL'; labT = now() + 1300; if (win.E3D) prepare(); } }, true); }
/* at act start (behind the act card): buffers, the act's kinds queued, other acts' sheets freed, and the first few jobs so the renderer is warm before play */
if (typeof startAct === 'function') { const a0 = startAct; startAct = function () { const r = a0.apply(this, arguments); try { CORPSE.length = 0; prepare(); if (win.E3D && busy()) pump(28, 10); } catch (x) { STAT.err++; } return r; }; }
win.E3D_DBG = { TYPES, SETS, QUEUE, STAT, REC, CORPSE, setOf, pump, prepare, roster, GW, GH, GOX, GOY, busy, bakeAll(type, out) { const s = setOf(type, out); while (busy()) pump(1e9, 1e9); return s; } };
})();
