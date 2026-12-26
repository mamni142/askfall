/* js/hero3d_pal.js: the paladin as a real 3D figure, in the same software renderer and toon shading as the warrior (js/hero3d.js).
   His own model (broad bright plate, gold trim, barrel helm with a glowing slit and a halo ring, plume, dark cape with a gold hem, tabard),
   a war hammer in the right hand (two hands on the haft for heavy blows) and a heater shield on the left arm.
   Loaded after js/hero3d.js and js/hero3d_atk.js; wraps the global drawHero for hero id 1. window.W3D (F4) switches both heroes between
   the new and the old figure. Reads hero state only; everything it keeps per hero is local decoration.
   The renderer core below (buffers, rasterizers, shading, resolve, matrix kit, facet forms) is the warrior's, kept identical on purpose
   so the two figures are lit and inked the same way: when js/hero3d.js changes its shading, copy the change here.
   Clips: the global table P3D_CLIPS (filled by js/hero3d_pal_atk.js); every state has a default in this file. See scratchpad p3d/RIG.md. */
(function () {
'use strict';
const M = Math, sin = M.sin, cos = M.cos, abs = M.abs, min = M.min, max = M.max, sqrt = M.sqrt, PI = M.PI, TAU = PI * 2, floor = M.floor, ceil = M.ceil, round = M.round, exp = M.exp, hypot = M.hypot, atan2 = M.atan2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ez = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
const wrapPI = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const win = typeof window !== 'undefined' ? window : globalThis;
const GW = 192, GH = 136, GOX = 96, GOY = 120;        // the figure's box in game pixels, feet at (GOX, GOY)
let S = 0, OUT = 0, AA = 0, BW = 0, BH = 0, MARG = 0, zb, mt, nX, nY, nZ, col, outW, outH, outCv, outCx, outImg, out32, B = null, CLIPB = 0;
let bx0, by0, bx1, by1;
const BUFS = {};
function clearBuf() { const d = B.d; for (let y = d[1]; y < d[3]; y++) { const a = y * BW + d[0], e = y * BW + d[2]; zb.fill(-1e9, a, e); mt.fill(0, a, e); col.fill(0, a, e); } bx0 = BW; by0 = BH; bx1 = 0; by1 = 0; CLIPB = BH - MARG; }
const hx3 = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const LX = -0.5 / 1.0037, LY = -0.74 / 1.0037, LZ = 0.46 / 1.0037, HL = sqrt(LX * LX + LY * LY + (LZ + 1) * (LZ + 1)), HX = LX / HL, HY = LY / HL, HZ = (LZ + 1) / HL;
const INK = 0xff120a0c >>> 0;   // ABGR: a very dark violet
function resolve(white) {
  const ox0 = floor(bx0 / AA), oy0 = floor(by0 / AA), ox1 = min(outW, ceil(bx1 / AA)), oy1 = min(outH, ceil(by1 / AA)), n = AA * AA, inv = 255 / n;
  if (AA === 1) { for (let oy = oy0; oy < oy1; oy++) { let i = oy * BW + ox0; for (let ox = ox0; ox < ox1; ox++, i++) { const v = col[i]; out32[i] = v ? (white ? 0xffffffff : v) : 0; } } }
  else for (let oy = oy0; oy < oy1; oy++) for (let ox = ox0; ox < ox1; ox++) { let r = 0, gg = 0, b = 0, c = 0; const base = oy * AA * BW + ox * AA;
      for (let sy = 0; sy < AA; sy++) { let i = base + sy * BW; for (let sx = 0; sx < AA; sx++, i++) { const v = col[i]; if (v) { r += v & 255; gg += (v >> 8) & 255; b += (v >> 16) & 255; c++; } } }
      if (!c) { out32[oy * outW + ox] = 0; continue; } const ic = 1 / c; out32[oy * outW + ox] = white ? ((round(c * inv) << 24) | 0xffffff) >>> 0 : ((round(c * inv) << 24) | (round(b * ic) << 16) | (round(gg * ic) << 8) | round(r * ic)) >>> 0; }
  B.d[0] = bx0; B.d[1] = by0; B.d[2] = bx1; B.d[3] = by1; B.o = [ox0, oy0, ox1 - ox0, oy1 - oy0];
  if (ox1 > ox0 && oy1 > oy0) outCx.putImageData(outImg, 0, 0, ox0, oy0, ox1 - ox0, oy1 - oy0);
}
const m3 = () => new Float64Array(9);
function rotBTS(o, bend, twist, side) { // Ry(twist) * Rz(-bend) * Rx(side)
  const cy = cos(twist), sy = sin(twist), cz = cos(-bend), sz = sin(-bend), cx = cos(side), sx = sin(side);
  // Rz*Rx
  const a00 = cz, a01 = -sz * cx, a02 = sz * sx, a10 = sz, a11 = cz * cx, a12 = -cz * sx, a20 = 0, a21 = sx, a22 = cx;
  o[0] = cy * a00 + sy * a20; o[1] = cy * a01 + sy * a21; o[2] = cy * a02 + sy * a22; o[3] = a10; o[4] = a11; o[5] = a12; o[6] = -sy * a00 + cy * a20; o[7] = -sy * a01 + cy * a21; o[8] = -sy * a02 + cy * a22; }
function mmul(o, a, b) { const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8];
  for (let c = 0; c < 3; c++) { const b0 = b[c], b1 = b[3 + c], b2 = b[6 + c]; o[c] = a0 * b0 + a1 * b1 + a2 * b2; o[3 + c] = a3 * b0 + a4 * b1 + a5 * b2; o[6 + c] = a6 * b0 + a7 * b1 + a8 * b2; } }
const Mp = m3(), Msp = m3(), Mc = m3(), Mh = m3(), Mt = m3(), Mr = m3(), Mq = m3();
function jset(o, mx, b, x, y, z) { J[o] = J[b] + mx[0] * x + mx[1] * y + mx[2] * z; J[o + 1] = J[b + 1] + mx[3] * x + mx[4] * y + mx[5] * z; J[o + 2] = J[b + 2] + mx[6] * x + mx[7] * y + mx[8] * z; }
/* two-bone IK: root a, target t (moved in if out of reach), lengths, pole direction; writes the middle joint to j */
function ik2(a, t, j, l1, l2, px, py, pz) {
  let dx = J[t] - J[a], dy = J[t + 1] - J[a + 1], dz = J[t + 2] - J[a + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; const mxl = l1 + l2 - 0.02;
  dx /= d; dy /= d; dz /= d; if (d > mxl) { d = mxl; J[t] = J[a] + dx * d; J[t + 1] = J[a + 1] + dy * d; J[t + 2] = J[a + 2] + dz * d; }
  const aa = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = sqrt(max(0, l1 * l1 - aa * aa)), pd = px * dx + py * dy + pz * dz; px -= dx * pd; py -= dy * pd; pz -= dz * pd; const pl = sqrt(px * px + py * py + pz * pz) || 1;
  J[j] = J[a] + dx * aa + px / pl * hh; J[j + 1] = J[a + 1] + dy * aa + py / pl * hh; J[j + 2] = J[a + 2] + dz * aa + pz / pl * hh; }
let V00, V01, V10, V11, VTX, VTY, VF = 1, TX = 0, TY = 0, TZ = 0;
function setView(F, tilt, pvx, pvy) { const c = cos(tilt), s = sin(tilt); VF = F; V00 = F * S * c; V01 = -F * S * s; V10 = -S * s; V11 = -S * c; VTX = GOX * S + F * S * (pvx - pvx * c + pvy * s); VTY = GOY * S - S * (pvy - pvx * s - pvy * c); }
function tv(x, y, z) { TX = VTX + V00 * x + V01 * y; TY = VTY + V10 * x + V11 * y; TZ = z * S; }
const LK = 1.12;
function cseg(a, b, ra, rb, m) { ra *= LK; rb *= LK; tv(J[a], J[a + 1], J[a + 2]); const x = TX, y = TY, z = TZ; tv(J[b], J[b + 1], J[b + 2]); rSeg(x, y, z, ra * S, TX, TY, TZ, rb * S, m); }
function csegp(x1, y1, z1, x2, y2, z2, ra, rb, m) { ra *= LK; rb *= LK; tv(x1, y1, z1); const x = TX, y = TY, z = TZ; tv(x2, y2, z2); rSeg(x, y, z, ra * S, TX, TY, TZ, rb * S, m); }
const Q = new Float64Array(3 * 40);
function sp(k, t, u, v) { tv(J[jO] + J[jD] * t + J[jW] * u + J[jNn] * v, J[jO + 1] + J[jD + 1] * t + J[jW + 1] * u + J[jNn + 1] * v, J[jO + 2] + J[jD + 2] * t + J[jW + 2] * u + J[jNn + 2] * v); Q[k * 3] = TX; Q[k * 3 + 1] = TY; Q[k * 3 + 2] = TZ; }
const RB = new Float64Array(3 * 12 * 12), CS = {};
function cst(n) { let t = CS[n]; if (!t) { t = CS[n] = new Float64Array(n * 2); for (let k = 0; k < n; k++) { t[k * 2] = cos(TAU * k / n); t[k * 2 + 1] = sin(TAU * k / n); } } return t; }
function loft(mx, b, ox, oy, oz, R, n, ms, caps, mf) { const T = cst(n), nr = R.length / 6;
  for (let i = 0; i < nr; i++) { const y = R[i * 6] + oy, cx = R[i * 6 + 1] + ox, rf = R[i * 6 + 2], rb = R[i * 6 + 3], rz = R[i * 6 + 4], kf = R[i * 6 + 5];
    for (let k = 0; k < n; k++) { const c = T[k * 2], lx = cx + (c >= 0 ? c * rf : c * rb) + (k === 0 ? kf : 0), lz = oz + T[k * 2 + 1] * rz; tv(J[b] + mx[0] * lx + mx[1] * y + mx[2] * lz, J[b + 1] + mx[3] * lx + mx[4] * y + mx[5] * lz, J[b + 2] + mx[6] * lx + mx[7] * y + mx[8] * lz); const o = (i * n + k) * 3; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; } }
  CULLS = R[(nr - 1) * 6] > R[0] ? -1 : 1; rings(nr, n, ms, mf, caps); CULLS = 1; }
function prism(ax, ay, az, bx, by, bz, r0, rm, r1, rfx, rfy, rfz, kf, n, m, caps) { r0 *= LK; r1 *= LK; if (rm > 0) rm *= LK; const T = cst(n); let ux = bx - ax, uy = by - ay, uz = bz - az; const l = sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l;
  let d = rfx * ux + rfy * uy + rfz * uz, e1x = rfx - ux * d, e1y = rfy - uy * d, e1z = rfz - uz * d, el = sqrt(e1x * e1x + e1y * e1y + e1z * e1z); if (el < 0.05) { e1x = uy; e1y = -ux; e1z = 0; el = sqrt(e1x * e1x + e1y * e1y) || 1; if (el < 0.05) { e1x = 1; e1y = 0; e1z = 0; el = 1; } } e1x /= el; e1y /= el; e1z /= el;
  const e2x = uy * e1z - uz * e1y, e2y = uz * e1x - ux * e1z, e2z = ux * e1y - uy * e1x, nr = rm > 0 ? 3 : 2;
  for (let i = 0; i < nr; i++) { const t = nr === 3 ? i * 0.5 : i, r = nr === 3 ? (i === 0 ? r0 : i === 1 ? rm : r1) : i ? r1 : r0, cx = ax + ux * l * t, cy = ay + uy * l * t, cz = az + uz * l * t;
    for (let k = 0; k < n; k++) { const c = T[k * 2] * (r + (k === 0 ? kf * (r / (r0 > r1 ? r0 : r1)) : 0)), s = T[k * 2 + 1] * r; tv(cx + e1x * c + e2x * s, cy + e1y * c + e2y * s, cz + e1z * c + e2z * s); const o = (i * n + k) * 3; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; } }
  rings(nr, n, m, null, caps === undefined ? 3 : caps); }
function pbox(mx, b, ox, oy, oz, hx, hy, hz, tpx, tpz, m) { for (let i = 0; i < 2; i++) { const y = oy + (i ? hy : -hy), sx = i ? hx * tpx : hx, sz = i ? hz * tpz : hz; for (let k = 0; k < 4; k++) { const lx = ox + (k === 0 || k === 3 ? sx : -sx), lz = oz + (k < 2 ? sz : -sz); tv(J[b] + mx[0] * lx + mx[1] * y + mx[2] * lz, J[b + 1] + mx[3] * lx + mx[4] * y + mx[5] * lz, J[b + 2] + mx[6] * lx + mx[7] * y + mx[8] * lz); const o = (i * 4 + k) * 3; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; } } CULLS = -1; rings(2, 4, m, null, 3); CULLS = 1; }
/* ───────────── surface detail: every pixel also carries a surface coordinate (u, v) anchored to its part and a pattern id ─────────────
   The pattern is evaluated in the shading pass: seams and bevel light on plate edges, rivets, engraving, trim bands, emblems, mail,
   stitching, cloth folds. It is anchored to the part, so nothing swims when he moves, and it costs no triangles.
   Facet meshes (loft, prism, pbox, tube): u = side index + fraction, v = ring index + fraction. Sheets (shield, cape, tabard): units.
   Round segments: u = along (units), v = across (units). */
const NM = 32, MS = 16, MC = new Float32Array(NM * MS);
let EMB = 22, CULLS = 1, uB, vB, pB, PAT = 0, U0 = 0, V0 = 0, U1 = 0, V1 = 0, U2 = 0, V2 = 0, GLINT = 99, SGL = 0;
const PT_T = new Uint8Array(64), PT_F = new Uint8Array(64), PT_SU = new Float32Array(64), PT_SV = new Float32Array(64);
function defPat(id, type, su, sv, flags) { PT_T[id] = type; PT_SU[id] = su || 1; PT_SV[id] = sv || 1; PT_F[id] = flags || 0; return id; }
function useBuf(out, aa) {
  const key = out * 100 + aa; if (B && B.key === key) return; let b = BUFS[key];
  if (!b) { const s = out * aa, w = GW * s, h = GH * s, cvs = typeof mk === 'function' ? mk(GW * out, GH * out) : document.createElement('canvas'); cvs.width = GW * out; cvs.height = GH * out; const cx = cvs.getContext('2d'), im = cx.createImageData(GW * out, GH * out);
    b = BUFS[key] = { key, out, aa, s, w, h, zb: new Float32Array(w * h).fill(-1e9), mt: new Uint8Array(w * h), nx: new Int8Array(w * h), ny: new Int8Array(w * h), nz: new Int8Array(w * h), col: new Uint32Array(w * h), du: new Float32Array(w * h), dv: new Float32Array(w * h), pt: new Uint8Array(w * h), cvs, cx, im, o32: new Uint32Array(im.data.buffer), d: [0, 0, 0, 0] }; }
  B = b; S = b.s; OUT = out; AA = aa; BW = b.w; BH = b.h; MARG = 5 * S; zb = b.zb; mt = b.mt; nX = b.nx; nY = b.ny; nZ = b.nz; col = b.col; uB = b.du; vB = b.dv; pB = b.pt; outW = GW * out; outH = GH * out; outCv = b.cvs; outCx = b.cx; outImg = b.im; out32 = b.o32;
}
/* a ball swept along a line (limbs, grip, plume): depth and normal from the 2D distance to the axis */
function rSeg(ax, ay, az, ra, bx, by, bz, rb, m) {
  let dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
  if (l2 < 0.04) { if (bz + rb > az + ra) { ax = bx; ay = by; az = bz; ra = rb; } dx = dy = 0; rb = ra; bz = az; }
  const R = ra > rb ? ra : rb, il = l2 < 0.04 ? 0 : 1 / l2, dz = bz - az, dr = rb - ra, ln = sqrt(l2), iln = l2 < 0.04 ? 0 : 1 / ln, lu = ln / S, iS = 1 / S, pat = PAT;
  let x0 = floor(min(ax, bx) - R), x1 = ceil(max(ax, bx) + R), y0 = floor(min(ay, by) - R), y1 = ceil(max(ay, by) + R);
  if (x0 < MARG) x0 = MARG; if (y0 < MARG) y0 = MARG; if (x1 > BW - MARG) x1 = BW - MARG; if (y1 > CLIPB) y1 = CLIPB; if (x0 >= x1 || y0 >= y1) return;
  if (x0 < bx0) bx0 = x0; if (y0 < by0) by0 = y0; if (x1 > bx1) bx1 = x1; if (y1 > by1) by1 = y1;
  for (let y = y0; y < y1; y++) { const py = y + 0.5 - ay; let i = y * BW + x0;
    for (let x = x0; x < x1; x++, i++) { const px = x + 0.5 - ax; let t = (px * dx + py * dy) * il; if (t < 0) t = 0; else if (t > 1) t = 1;
      const qx = px - t * dx, qy = py - t * dy, r = ra + t * dr, d2 = qx * qx + qy * qy; if (d2 >= r * r) continue;
      const hh = sqrt(r * r - d2), z = az + t * dz + hh; if (z <= zb[i]) continue; zb[i] = z; mt[i] = m; const k = 127 / r; nX[i] = qx * k; nY[i] = qy * k; nZ[i] = hh * k;
      pB[i] = pat; if (pat) { uB[i] = t * lu; vB[i] = (iln ? (qy * dx - qx * dy) * iln : qx) * iS; } } }
}
/* a triangle, scanline by scanline. flat: the normal is the plane's own. smooth: three vertex normals in TN (two-sided, mb is the material seen from behind).
   The surface coordinates of its corners are in U0 V0, U1 V1, U2 V2. */
const TN = new Float64Array(9);
function rTri(x0, y0, z0, x1, y1, z1, x2, y2, z2, m, smooth, mb) {
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(det) < 0.02) return; const id = 1 / det;
  const zx = ((z1 - z0) * (y2 - y0) - (z2 - z0) * (y1 - y0)) * id, zy = ((z2 - z0) * (x1 - x0) - (z1 - z0) * (x2 - x0)) * id;
  let ys = ceil(min(y0, y1, y2) - 0.5), ye = ceil(max(y0, y1, y2) - 0.5); if (ys < MARG) ys = MARG; if (ye > CLIPB) ye = CLIPB; if (ys >= ye) return;
  const pat = PAT, ux = ((U1 - U0) * (y2 - y0) - (U2 - U0) * (y1 - y0)) * id, uy = ((U2 - U0) * (x1 - x0) - (U1 - U0) * (x2 - x0)) * id, vx = ((V1 - V0) * (y2 - y0) - (V2 - V0) * (y1 - y0)) * id, vy = ((V2 - V0) * (x1 - x0) - (V1 - V0) * (x2 - x0)) * id;
  let fx = 0, fy = 0, fz = 127, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0;
  if (smooth) { const n0 = TN[0], n1 = TN[3], n2 = TN[6]; ax = ((n1 - n0) * (y2 - y0) - (n2 - n0) * (y1 - y0)) * id; ay = ((n2 - n0) * (x1 - x0) - (n1 - n0) * (x2 - x0)) * id;
    const p0 = TN[1], p1 = TN[4], p2 = TN[7]; bx = ((p1 - p0) * (y2 - y0) - (p2 - p0) * (y1 - y0)) * id; by = ((p2 - p0) * (x1 - x0) - (p1 - p0) * (x2 - x0)) * id;
    const q0 = TN[2], q1 = TN[5], q2 = TN[8]; cx = ((q1 - q0) * (y2 - y0) - (q2 - q0) * (y1 - y0)) * id; cy = ((q2 - q0) * (x1 - x0) - (q1 - q0) * (x2 - x0)) * id; }
  else { const k = 127 / sqrt(zx * zx + zy * zy + 1); fx = -zx * k; fy = -zy * k; fz = k; }
  for (let y = ys; y < ye; y++) { const yc = y + 0.5; let xl = 1e9, xr = -1e9, x;
    if ((y0 <= yc) !== (y1 <= yc)) { x = x0 + (yc - y0) * (x1 - x0) / (y1 - y0); if (x < xl) xl = x; if (x > xr) xr = x; }
    if ((y1 <= yc) !== (y2 <= yc)) { x = x1 + (yc - y1) * (x2 - x1) / (y2 - y1); if (x < xl) xl = x; if (x > xr) xr = x; }
    if ((y2 <= yc) !== (y0 <= yc)) { x = x2 + (yc - y2) * (x0 - x2) / (y0 - y2); if (x < xl) xl = x; if (x > xr) xr = x; }
    let xs = ceil(xl - 0.5), xe = ceil(xr - 0.5); if (xs < MARG) xs = MARG; if (xe > BW - MARG) xe = BW - MARG; if (xs >= xe) continue;
    if (xs < bx0) bx0 = xs; if (xe > bx1) bx1 = xe; if (y < by0) by0 = y; if (y + 1 > by1) by1 = y + 1;
    const dx = xs + 0.5 - x0, dy = yc - y0; let z = z0 + dx * zx + dy * zy, i = y * BW + xs, uu = U0 + dx * ux + dy * uy, vv = V0 + dx * vx + dy * vy;
    if (smooth) { let a = TN[0] + dx * ax + dy * ay, b = TN[1] + dx * bx + dy * by, c = TN[2] + dx * cx + dy * cy;
      for (x = xs; x < xe; x++, i++, z += zx, a += ax, b += bx, c += cx, uu += ux, vv += vx) { if (z <= zb[i]) continue; zb[i] = z; pB[i] = pat; uB[i] = uu; vB[i] = vv; const k = 127 / (sqrt(a * a + b * b + c * c) || 1); if (c < 0) { mt[i] = mb; nX[i] = -a * k; nY[i] = -b * k; nZ[i] = -c * k; } else { mt[i] = m; nX[i] = a * k; nY[i] = b * k; nZ[i] = c * k; } } }
    else for (x = xs; x < xe; x++, i++, z += zx, uu += ux, vv += vx) { if (z <= zb[i]) continue; zb[i] = z; mt[i] = m; nX[i] = fx; nY[i] = fy; nZ[i] = fz; pB[i] = pat; uB[i] = uu; vB[i] = vv; } }
}
/* quads of the facet meshes (points in RB): side k, ring i give the surface coordinate */
function rq(a, b, c, d, m, k, i) { if (((RB[b] - RB[a]) * (RB[d + 1] - RB[a + 1]) - (RB[b + 1] - RB[a + 1]) * (RB[d] - RB[a]) + (RB[c] - RB[b]) * (RB[d + 1] - RB[b + 1]) - (RB[c + 1] - RB[b + 1]) * (RB[d] - RB[b])) * VF * CULLS > 0) return;
  U0 = k; V0 = i; U1 = k + 1; V1 = i; U2 = k + 1; V2 = i + 1; rTri(RB[a], RB[a + 1], RB[a + 2], RB[b], RB[b + 1], RB[b + 2], RB[c], RB[c + 1], RB[c + 2], m, 0, m);
  U1 = k + 1; V1 = i + 1; U2 = k; V2 = i + 1; rTri(RB[a], RB[a + 1], RB[a + 2], RB[c], RB[c + 1], RB[c + 2], RB[d], RB[d + 1], RB[d + 2], m, 0, m); }
function rings(nr, n, ms, mf, caps) { for (let i = 0; i < nr - 1; i++) { const m0 = typeof ms === 'number' ? ms : ms[i]; if (!m0) continue; for (let k = 0; k < n; k++) { const a = (i * n + k) * 3, b = (i * n + (k + 1) % n) * 3, m = mf ? mf(i, k, m0) : m0; rq(a, b, b + n * 3, a + n * 3, m, k, i); } }
  U0 = U1 = U2 = 0.5; V0 = V1 = V2 = 0.5; const pk = PAT; PAT = 0;
  if (caps & 1) { const o = 0, m = typeof ms === 'number' ? ms : ms[0] || ms[1]; for (let k = 1; k < n - 1; k++) rTri(RB[o], RB[o + 1], RB[o + 2], RB[o + k * 3], RB[o + k * 3 + 1], RB[o + k * 3 + 2], RB[o + k * 3 + 3], RB[o + k * 3 + 4], RB[o + k * 3 + 5], m, 0, m); }
  if (caps & 2) { const o = (nr - 1) * n * 3, m = typeof ms === 'number' ? ms : ms[nr - 2] || ms[nr - 3]; for (let k = 1; k < n - 1; k++) rTri(RB[o], RB[o + 1], RB[o + 2], RB[o + k * 3], RB[o + k * 3 + 1], RB[o + k * 3 + 2], RB[o + k * 3 + 3], RB[o + k * 3 + 4], RB[o + k * 3 + 5], m, 0, m); }
  PAT = pk; }
/* quads and triangles of sheet meshes (points in Q, their surface coordinates in QU, QV) */
const QU = new Float32Array(40), QV = new Float32Array(40);
function quad(a, b, c, d, m) { U0 = QU[a]; V0 = QV[a]; U1 = QU[b]; V1 = QV[b]; U2 = QU[c]; V2 = QV[c]; const a3 = a * 3, b3 = b * 3, c3 = c * 3, d3 = d * 3; rTri(Q[a3], Q[a3 + 1], Q[a3 + 2], Q[b3], Q[b3 + 1], Q[b3 + 2], Q[c3], Q[c3 + 1], Q[c3 + 2], m, 0, m);
  U1 = QU[c]; V1 = QV[c]; U2 = QU[d]; V2 = QV[d]; rTri(Q[a3], Q[a3 + 1], Q[a3 + 2], Q[c3], Q[c3 + 1], Q[c3 + 2], Q[d3], Q[d3 + 1], Q[d3 + 2], m, 0, m); }

/* the bell and its clapper (the emblem on shield, tabard and cape): 1 inside. au = distance from its middle line, v = height (crown up) */
const CUY = [-0.83, 1.66, 4.37, 6.55, 7.9, 7.9];
function bell(au, v) {
  if (v > 5.2) return au * au + (v - 5.5) * (v - 5.5) < 2.7 ? 1 : 0;
  if (v > 1.9) return au < 1.55 + (5.4 - v) * 0.52 ? 1 : 0;
  if (v > 1.0) return au < 3.9 ? 1 : 0;
  if (v > -5.4) return au < 0.6 ? 1 : 0;
  return au * au + (v + 6.5) * (v + 6.5) < 1.9 ? 1 : 0; }

/* ───────────── shading: detail pattern, toon bands, specular, rim, crease and cast shadow, ink ───────────── */
function shadeBuf() {
  const a = max(1, round(S * 0.8)), wI = max(1, round(S * 0.34)), aB = a * BW, wB = wI * BW, iS = 1 / S, k127 = 1 / 127;
  const sd1 = S * 1.6, s1 = round(-0.56 * sd1) + round(-0.83 * sd1) * BW, sd2 = S * 3.4, s2 = round(-0.56 * sd2) + round(-0.83 * sd2) * BW;
  const X0 = max(MARG, bx0 - wI - 1), X1 = min(BW - MARG, bx1 + wI + 1), Y0 = max(MARG, by0 - wI - 1), Y1 = min(BH - MARG, by1 + wI + 1); bx0 = X0; bx1 = X1; by0 = Y0; by1 = Y1;
  const rr = RIMC[0], rg = RIMC[1], rb = RIMC[2];
  for (let y = Y0; y < Y1; y++) { let i = y * BW + X0;
    for (let x = X0; x < X1; x++, i++) { let m = mt[i]; if (!m) { col[i] = 0; continue; }
      let dk = 0, hl = 0, gr = 0, ls = 1, lo = 0; const pid = pB[i];
      if (pid) { const ty = PT_T[pid], u = uB[i], v = vB[i];
        if (ty === 1 || ty === 8 || ty === 11 || ty === 13) {                        // plate in facet coordinates (8: hammer head, 11: helm)
          const su = PT_SU[pid], sv = PT_SV[pid], fl = PT_F[pid], ku = floor(u), kv = floor(v), fu = u - ku, f0 = v - kv, fv = fl & 64 ? f0 : 1 - f0, dT = fv * sv, dB = (1 - fv) * sv, dE = (fu < 0.5 ? fu : 1 - fu) * su;
          if (ty === 11 && kv === 2 && (ku <= 1 || ku >= 8)) {            // the visor: a dark cut, an eye of light either side of the nasal
            const ec = ku === 0 ? 0.62 : ku === 9 ? 0.38 : -9; if (abs(fu - ec) * su < 1.15 && abs(f0 - 0.5) * sv < 0.62) m = 14; else { m = 4; dk = 0.6; } }
          else {
            gr = 0.16 * (0.5 - fv);
            if (!(fl & 8) && !(ty === 11 && kv !== 3)) { if (dT < 0.34) dk = 0.55; else if (dT < 0.95) hl = 0.36;                    // the seam above, the bevel catching light under it (flag 8: one smooth plate, no seams)
              if (dB < 1.5) dk += 0.18 * (1 - dB / 1.5);                                                    // shade gathering toward the lower edge
              if (dE < 0.3) hl += 0.18; }                                                                   // worn facet edges
            if (ty === 13) {                                                                                // the breastplate: a ridge down its middle, the bell on it in gold, a gold band along its lower edge
              const dr = (ku === 0 ? fu : ku === 9 ? 1 - fu : 9) * su, y = CUY[kv] + f0 * (CUY[kv + 1] - CUY[kv]);
              if (kv === 0 && f0 < 0.5) { m = 8; if (f0 > 0.42) dk = 0.5; else if (f0 < 0.14) hl = 0.3; }
              else if (bell(dr * 1.9, (y - 3.9) * 1.9)) { m = 8; if (!bell(dr * 1.9 + 0.7, (y - 3.9) * 1.9 - 0.5)) hl = 0.3; }
              else if (bell(dr > 0.3 ? dr * 1.9 - 0.57 : 0, (y - 3.9) * 1.9 + 0.6) || bell(dr > 0.3 ? dr * 1.9 - 0.57 : 0, (y - 3.9) * 1.9 - 0.6)) dk = 0.5;
              else if (dr < 0.32 && ku === 9) hl += 0.3; else if (dr < 0.32) dk += 0.14; }
            { const q = (fu - 0.36) * 5.5; if (q > -1 && q < 1) hl += 0.1 * (1 - q * q); }                  // a soft sheen down each facet
            if (fl & 2 && dB < 1.7) { m = 8; dk = dB > 1.38 ? 0.55 : 0; hl = dB < 0.45 ? 0.35 : 0; }           // a gold trim band along the lower edge
            if (fl & 1) { const rx = (fu - 0.5) * su, ry = dB - (fl & 2 ? 0.85 : 1.5), d2 = rx * rx + ry * ry; if (d2 < 0.42) { hl = 0.7; dk = 0; if (fl & 2) m = 3; } else if (d2 < 0.85) dk = 0.5; }   // rivets
            if (fl & 4 && ku !== 0 && ku !== 9 && dT > 1.2 && dB > 0.8) { const e = dT + abs(fu - 0.5) * su * 0.9, q = e - floor(e / 3.6) * 3.6; if (q < 0.5) dk += 0.4; else if (q < 0.95) hl += 0.22; }   // engraved chevrons
            if (fl & 32) { const q = fu * 2 - floor(fu * 2); if (q < 0.13) dk += 0.36; else if (q < 0.3) hl += 0.2; }                          // flutes
            if (ty === 8) { if (kv === 1 || kv === 9) { const q = (fu * su + f0 * sv) * 0.8; if (q - floor(q) < 0.24) dk += 0.32; }             // hatched gold bands
              else if (kv === 5 && !(ku & 1)) { const gx = abs(fu - 0.5) * su, gy = (f0 - 0.5) * sv; if ((gx < 0.6 && gy > -2.9 && gy < 2.9) || (gy > -0.4 && gy < 2.5 && abs(gx - (2.5 - gy) * 0.62) < 0.5) || (abs(gy + 1.9) + gx < 1.5)) m = 13; else if (gx < 1.2 && gy > -3.3 && gy < 3.3) dk += 0.3; } }   // the rune
          } }
        else if (ty === 2) {                                            // the shield's face (units, origin at its centre)
          const au = u < 0 ? -u : u, hw = v > 7.5 ? 6.7 - (v - 7.5) * 0.27 : v > 1.5 ? 6.75 : v > -5 ? 5.7 + (v + 5) * 0.16 : v > -10.2 ? 3.3 + (v + 10.2) * 0.46 : (v + 13.5);
          let dEd = (hw - au) * (v < -5 ? 0.86 : 1); const dTop = 9.0 + 0.7 * (1 - au / 6.3) - v; if (dTop < dEd) dEd = dTop;
          if (dEd < 2.0) { m = 8; if (dEd > 1.7) dk = 0.6; else if (dEd < 0.5) hl = 0.4; else if (dEd > 1.35) dk = 0.15;                 // raised gold rim, riveted
            const q = v / 4.4 + 0.5, ry = (q - floor(q) - 0.5) * 4.4, rx = dEd - 0.95, d2 = rx * rx + ry * ry; if (dTop > 2.2 && d2 < 0.36) { hl = 0.75; dk = 0; m = 3; } else if (dTop > 2.2 && d2 < 0.72) dk = 0.5; }
          else if (bell(au, v)) { m = EMB; if (bell(au + 0.5, v - 0.35)) hl = 0.0; else hl = 0.35; }
          else { gr = 0.012 * v; if (bell(au > 0.45 ? au - 0.45 : 0, v + 0.4) || bell(au > 0.45 ? au - 0.45 : 0, v - 0.4)) dk = 0.5;      // the emblem's cut edge
            else { const rx = u, ry = v - 3.4, rq2 = rx * rx + ry * ry; if (rq2 > 34) { const an = M.atan2(ry, rx) * 1.90986, q = abs(an - round(an)) * sqrt(rq2) * 0.52; if (q < 0.26) dk = 0.4; else if (q < 0.5) hl = 0.2; } else if (rq2 > 27) dk = 0.34; }   // engraved rays round it
            if (dEd < 2.7) dk += 0.2 * (2.7 - dEd) / 0.7;
            const gq = u * 0.8 + v * 0.6 - GLINT; if (gq > -1.4 && gq < 1.4) hl += 0.42 * (1 - abs(gq) / 1.4); } }                           // the glint that travels over it
        else if (ty === 3) {                                            // the shield's back: planks, two straps
          if ((v > 3.4 && v < 5.0) || (v > -2.0 && v < -0.4)) { m = 5; const q = u * 0.9; if ((v > 4.6 || (v < -0.8 && v > -2.0 && v > -0.8 - 0.4)) && q - floor(q) < 0.5) hl = 0.35; }
          else { const q = u / 2.3 + 0.5; if (q - floor(q) < 0.07) dk = 0.4; gr = 0.01 * v; } }
        else if (ty === 4) {                                            // the cape: u across (0..4), v down (0..6): the valleys of its three folds lie in shade, deeper toward the hem; cloth takes the light softly
          const f = sin(u * 4.7124 + 0.4), k = 0.3 + v * 0.117; ls = 0.5; lo = 0.12; gr = 0.26 * f * k; if (f < -0.5) dk = 0.4 * k * (f < -0.8 ? 1 : (-0.5 - f) / 0.3); if (m === 7) dk += 0.12; }
        else if (ty === 5) {                                            // the tabard: u across (units), v down from the belt (units)
          const au = u < 0 ? -u : u; gr = 0.1 * sin(u * 2.3 + 1) * min(1, v * 0.2);
          if (au > 1.95 || v > PT_SV[pid] - 1.2) { m = 23; if (au < 2.15 && v < PT_SV[pid] - 1.2 || au < 1.95 && v < PT_SV[pid] - 1.0) dk = 0.4; }
          else if (v < 0.5) dk = 0.3; }
        else if (ty === 6) {                                            // mail: rows of links
          const xx = u * PT_SU[pid] * 0.75, a2 = floor(xx), yy = v * PT_SV[pid] * 0.75 + (a2 & 1) * 0.5, fy = yy - floor(yy); if (fy < 0.32) dk = 0.36; else if (fy < 0.6) hl = 0.22; }
        else if (ty === 7) {                                            // leather: stitched along both edges
          const sv = PT_SV[pid], f0 = v - floor(v), dT = f0 * sv, dB = (1 - f0) * sv, de = dT < dB ? dT : dB, q = (u - floor(u)) * PT_SU[pid] * 0.5; if (de < 0.3) dk = 0.45; else if (de > 0.5 && de < 0.95 && q - floor(q) < 0.55) hl = 0.55; }
        else if (ty === 9) {                                            // the haft: grain, and two steel langets under the head with rivets
          const ku = floor(u), fu = u - ku, yv = (v - floor(v)) * PT_SV[pid];
          if (yv > PT_SV[pid] - 9.5 && ku % 3 === 0) { m = 3; if (fu < 0.1 || fu > 0.9) dk = 0.45; const q = yv / 3.2, ry = (q - floor(q) - 0.5) * 3.2, rx = (fu - 0.5) * PT_SU[pid]; if (rx * rx + ry * ry < 0.3) hl = 0.65; else if (rx * rx + ry * ry < 0.62) dk = 0.45; }
          else { const q = fu * 2 + 0.13 * sin(yv * 0.8 + ku * 2.1); if (q - floor(q) < 0.13) dk = 0.26; if (fu < 0.12) hl = 0.1; } }
        else if (ty === 10) { const q = v * 1.7 + 0.5; if (q - floor(q) < 0.22) dk = 0.3; gr = 0.05; }                                        // plume strands
        else if (ty === 12) { const q = u * PT_SU[pid] * 0.45; if (q - floor(q) < 0.3) dk = 0.34; }                                             // wrapped grip, turned bands
      }
      const z = zb[i], o = m * MS, nx = nX[i] * k127, ny = nY[i] * k127, nz = nZ[i] * k127; let r, gg, b;
      if (MC[o + 12]) { const k = 0.25 + 0.75 * nz * nz; r = MC[o] + (MC[o + 6] - MC[o]) * k; gg = MC[o + 1] + (MC[o + 7] - MC[o + 1]) * k; b = MC[o + 2] + (MC[o + 8] - MC[o + 2]) * k; }
      else {
        const d = (nx * LX + ny * LY + nz * LZ) * ls + lo;
        // neighbours that stand in front of this point: crease darkening and, for a big step, the ink line
        const d0 = (zb[i - a] - z) * iS, d1 = (zb[i + a] - z) * iS, d2 = (zb[i - aB] - z) * iS, d3 = (zb[i + aB] - z) * iS;
        let occ = 0, big = 0, q; q = d0 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d1 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d2 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d3 - 0.35; if (q > 0) { occ += (q > 1.6 ? 1.6 : q) * 0.6; if (q > big) big = q; }
        occ *= 0.16;
        let lit = d + gr;
        // a cast shadow: two steps toward the light
        if (d > -0.1) { let sh = (zb[i + s1] - z) * iS - 1.5; if (sh > 0) lit -= (sh > 1 ? 1 : sh) * 0.75; sh = (zb[i + s2] - z) * iS - 2.6; if (sh > 0) lit -= (sh > 1 ? 1 : sh) * 0.75; }
        let w1 = (lit + 0.16) * 4.2; w1 = w1 < 0 ? 0 : w1 > 1 ? 1 : w1; w1 = w1 * w1 * (3 - 2 * w1);
        let w2 = (lit - 0.42) * 4.6; w2 = w2 < 0 ? 0 : w2 > 1 ? 1 : w2; w2 = w2 * w2 * (3 - 2 * w2);
        r = MC[o] + (MC[o + 3] - MC[o]) * w1 + (MC[o + 6] - MC[o + 3]) * w2; gg = MC[o + 1] + (MC[o + 4] - MC[o + 1]) * w1 + (MC[o + 7] - MC[o + 4]) * w2; b = MC[o + 2] + (MC[o + 5] - MC[o + 2]) * w1 + (MC[o + 8] - MC[o + 5]) * w2;
        if (hl > 0) { const k = (hl > 1 ? 1 : hl) * (0.3 + 0.7 * w1); r += (MC[o + 6] * 1.1 + 22 - r) * k; gg += (MC[o + 7] * 1.1 + 22 - gg) * k; b += (MC[o + 8] * 1.1 + 22 - b) * k; }
        const sa = MC[o + 9]; if (sa > 0 && lit > 0.2) { let sp = (nx * HX + ny * HY + nz * HZ - MC[o + 10]) * 30; if (sp > 0) { sp = (sp > 1 ? 1 : sp) * sa; r += (236 - r) * sp; gg += (232 - gg) * sp; b += (255 - b) * sp; } }
        if (dk > 0) { const k = 1 - (dk > 0.8 ? 0.8 : dk); r *= k; gg *= k; b *= k; }
        if (occ > 0) { const k = 1 - (occ > 0.62 ? 0.62 : occ); r *= k; gg *= k; b *= k * 1.03; }
        // rim: the edge that turns away from the eye, on the side the back light reaches
        { let f = (0.52 - nz) * 3.2; if (f > 0) { let side = (-nx * 0.62 - ny * 0.78 + 0.25) * 1.6; if (side > 0) { f = (f > 1 ? 1 : f) * (side > 1 ? 1 : side) * MC[o + 11] * 0.9; r += (rr - r) * f; gg += (rg - gg) * f; b += (rb - b) * f; } } }
        if (big > 1.15) { let e = 0; if ((zb[i - wI] - z) * iS > 1.1 || (zb[i + wI] - z) * iS > 1.1 || (zb[i - wB] - z) * iS > 1.1 || (zb[i + wB] - z) * iS > 1.1) e = 0.8; if (e) { r += (12 - r) * e; gg += (10 - gg) * e; b += (18 - b) * e; } }
      }
      col[i] = (0xff000000 | ((b > 255 ? 255 : b) << 16) | ((gg > 255 ? 255 : gg) << 8) | (r > 255 ? 255 : r)) >>> 0; } }
  // the outer line: ink laid just outside the silhouette
  for (let y = Y0; y < Y1; y++) { let i = y * BW + X0; for (let x = X0; x < X1; x++, i++) { if (!mt[i]) continue;
      if (!mt[i - 1]) for (let k = 1; k <= wI; k++) { if (mt[i - k]) break; col[i - k] = INK; }
      if (!mt[i + 1]) for (let k = 1; k <= wI; k++) { if (mt[i + k]) break; col[i + k] = INK; }
      if (!mt[i - BW]) for (let k = 1; k <= wI; k++) { if (mt[i - k * BW]) break; col[i - k * BW] = INK; }
      if (!mt[i + BW]) for (let k = 1; k <= wI; k++) { if (mt[i + k * BW]) break; col[i + k * BW] = INK; } } }
}
const J = new Float64Array(96);   // joint positions and frames in character space
const jP = 0, jS = 3, jC = 6, jN = 9, jH = 12, jSR = 15, jSL = 18, jER = 21, jEL = 24, jWR = 27, jWL = 30, jHR = 33, jHL = 36, jKR = 39, jKL = 42, jAR = 45, jAL = 48, jO = 51, jD = 54, jW = 57, jNn = 60, jT = 63, jU = 66,
  jSC = 69, jSN = 72, jSU = 75, jSX = 78, jHC = 81, jV = 84;

/* ───────────── pose channels ───────────── */
const CH = ['rx', 'ry', 'rz', 'yaw', 'tilt', 'pvx', 'pvy', 'pB', 'pT', 'pS', 'sB', 'sT', 'sS', 'cB', 'cT', 'cS', 'hB', 'hT', 'hS',
  'fLx', 'fLy', 'fLz', 'fLp', 'fRx', 'fRy', 'fRz', 'fRp', 'sx', 'sy', 'sz', 'sa', 'sb', 'sr', 'grip', 'lg',
  'shx', 'shy', 'shz', 'shyaw', 'shp', 'shr', 'shm', 'plant', 'sg', 'trail', 'glow'];
const I = {}; CH.forEach((n, i) => I[n] = i); const NCH = CH.length;
const GUARD_O = { yaw: -0.85, pvy: 29.6, pB: 0.03, sB: 0.04, cB: 0.03, hB: 0.03, hT: 0.3, fLx: -5.5, fRx: 6, fLz: -0.8, fRz: 1.0,
  sx: -10, sy: -9, sz: 13.6, sa: 3.6, sb: -0.1, sr: 0, grip: 1, lg: 9.5, shx: 15, shy: -6, shz: -1.5, shyaw: 0.9, shp: -0.06, shr: 0.08, shm: 0, plant: 0, sg: 0 };
const GUARD = new Float64Array(NCH); for (const k in GUARD_O) GUARD[I[k]] = GUARD_O[k];
const POSES = win.P3D_POSES = win.P3D_POSES || {}; POSES.guard = GUARD_O;
const CLIPS = win.P3D_CLIPS = win.P3D_CLIPS || {};
const EASE = { lin: u => u, in: u => u * u, out: u => 1 - (1 - u) * (1 - u), io: ez, snap: u => 1 - (1 - u) ** 4, hold: u => u < 1 ? 0 : 1,
  back: u => { const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; }, anti: u => u * u * (2.6 * u - 1.6) };
function mkPose(o, base) { const p = new Float64Array(base || GUARD); if (o) for (const k in o) if (I[k] !== undefined && typeof o[k] === 'number') p[I[k]] = o[k]; return p; }
function compileClip(c) { const b = c.base && POSES[c.base] ? mkPose(POSES[c.base]) : GUARD; c._k = (c.keys || []).map(k => ({ t: +k.t || 0, e: EASE[k.ease] || EASE.io, p: mkPose(k.pose, b) })).sort((a, b2) => a.t - b2.t); c._b = b; }
function evalClip(c, t, P, h) {
  if (!c._k) compileClip(c); const K = c._k, n = K.length; let tt = t; if (c.loop && c.dur > 0) tt = ((t % c.dur) + c.dur) % c.dur;
  if (!n) P.set(c._b); else if (n === 1 || tt <= K[0].t) P.set(K[0].p); else if (tt >= K[n - 1].t) P.set(K[n - 1].p);
  else { let i = 0; while (i < n - 2 && tt >= K[i + 1].t) i++; const a = K[i], b = K[i + 1], u = b.e(clamp((tt - a.t) / max(1e-5, b.t - a.t), 0, 1)), pa = a.p, pb = b.p; for (let j = 0; j < NCH; j++) P[j] = pa[j] + (pb[j] - pa[j]) * u; P[I.grip] = (tt - a.t) < (b.t - a.t) * 0.5 ? pa[I.grip] : pb[I.grip]; }
  if (c.trail) for (const w of c.trail) if (tt >= w[0] && tt <= w[1]) P[I.trail] = max(P[I.trail], 1);
  if (c.fn) c.fn(h, t, P, I);
}

/* ───────────── materials: shadow, mid, light, specular amount, specular threshold, rim amount, emissive ───────────── */
const MATS = [null,
  ['#1a2034', '#465070', '#96a2c4', 0.5, 0.95, 1.0, 0],    // 1 plate: bright steel
  ['#1a2034', '#465070', '#96a2c4', 0.5, 0.95, 1.0, 0],    // 2 plate (second id: a line is drawn where two ids overlap)
  ['#2a3350', '#6a7698', '#c8d0e8', 0.65, 0.945, 1.0, 0],  // 3 light steel: cops, gorget, rims
  ['#0a0c16', '#1c2032', '#353b56', 0.0, 0.96, 0.5, 0],    // 4 mail and under-armour
  ['#1c120c', '#4a3220', '#7a5a3a', 0.1, 0.96, 0.5, 0],    // 5 leather
  ['#1a1634', '#383266', '#5e569a', 0.0, 1.0, 0.3, 0],     // 6 cape, outer: deep indigo
  ['#15122a', '#2e2956', '#4e4786', 0.0, 1.0, 0.3, 0],     // 7 cape lining: the same cloth, a tone darker
  ['#5a3a0c', '#c88a1c', '#ffd870', 0.85, 0.9, 0.7, 0],    // 8 gold
  ['#1c1838', '#3c3670', '#665ea6', 0.0, 1.0, 0.4, 0],     // 9 tabard cloth
  ['#1c2236', '#4c5676', '#a2aece', 0.9, 0.91, 1.0, 0],    // 10 hammer head
  ['#323a56', '#7884a8', '#d6dcf0', 1.0, 0.88, 1.0, 0],    // 11 striking face
  ['#2a1c12', '#5a4630', '#9a7a4a', 0.1, 0.96, 0.5, 0],    // 12 haft wood
  ['#c88a1c', '#ffd870', '#fff6d0', 0, 1, 0, 1],           // 13 rune light (set per frame)
  ['#ffd870', '#ffd870', '#ffffff', 0, 1, 0, 1],           // 14 eye slit
  ['#161d34', '#34426a', '#6276a6', 0.35, 0.95, 0.9, 0],   // 15 shield field: blue steel
  ['#3a2816', '#6a4c30', '#9a7a4a', 0.05, 0.97, 0.5, 0],   // 16 grip wrap
  ['#1c1410', '#3a2a1c', '#5a4630', 0.05, 0.97, 0.5, 0],   // 17 grip wrap, dark turn
  ['#3a3e4c', '#8a90a0', '#e0e4f0', 0.1, 0.96, 0.9, 0],    // 18 plume
  ['#1a2034', '#465070', '#96a2c4', 0.5, 0.95, 1.0, 0],    // 19 plate (third id)
  ['#1a2034', '#465070', '#96a2c4', 0.5, 0.95, 1.0, 0],    // 20 gauntlet
  ['#0e1222', '#232a46', '#4a5478', 0.3, 0.95, 0.8, 0],   // 21 shield back
  ['#5a3a0c', '#c88a1c', '#ffd870', 0.85, 0.9, 0.7, 0],    // 22 gold (second id)
  ['#4a3410', '#a8842e', '#e8c870', 0.2, 0.95, 0.8, 0],    // 23 cape hem: gold thread
  ['#0f1322', '#2a3148', '#5a6380', 0.3, 0.95, 0.5, 0], ['#0f1322', '#2a3148', '#5a6380', 0.3, 0.95, 0.5, 0], ['#171e34', '#3e4762', '#7a849e', 0.4, 0.95, 0.5, 0], ['#0f1322', '#2a3148', '#5a6380', 0.3, 0.95, 0.5, 0]];   // 24-27 the far leg's plate (1, 2, 3, 19), a step darker
/* judgement: the whole figure turns to gold and ivory (the old figure's fourth palette) */
const MATW = { 1: ['#4e3810', '#c2942c', '#fff4c0'], 2: ['#4e3810', '#c2942c', '#fff4c0'], 19: ['#4e3810', '#c2942c', '#fff4c0'], 20: ['#4e3810', '#c2942c', '#fff4c0'], 3: ['#86641c', '#ecc858', '#ffffff'],
  4: ['#3e2a0c', '#7a5a20', '#b89a58'], 6: ['#b89a58', '#e8d49a', '#fff4d0'], 7: ['#7a5a20', '#b89a58', '#e8d49a'], 8: ['#86641c', '#ffd24a', '#fffbe0'], 22: ['#86641c', '#ffd24a', '#fffbe0'], 9: ['#a8905a', '#efe4bc', '#fffdf0'],
  10: ['#86641c', '#ecc858', '#fff4c0'], 11: ['#c2942c', '#fff4c0', '#ffffff'], 14: ['#ffffff', '#ffffff', '#ffffff'], 15: ['#86641c', '#d8b040', '#fff0b0'], 18: ['#d89a1c', '#ffe690', '#ffffff'], 23: ['#fff4d0', '#ffffff', '#ffffff'], 24: ['#3e2c0c', '#9a7422', '#d8c890'], 25: ['#3e2c0c', '#9a7422', '#d8c890'], 26: ['#6a5016', '#c0a040', '#e8e0c0'], 27: ['#3e2c0c', '#9a7422', '#d8c890'] };
let RIMC = [230, 240, 255], MATKEY = '';
function setMats(wr, rimHex, hot) {
  const key = (wr ? 'w' : 'n') + rimHex + round(hot * 20); if (key === MATKEY) return; MATKEY = key; RIMC = hx3(rimHex);
  for (let m = 1; m < MATS.length; m++) { const d = MATS[m], w = wr && MATW[m], o = m * MS; for (let k = 0; k < 3; k++) { const c = hx3(w ? w[k] : d[k]); MC[o + k * 3] = c[0]; MC[o + k * 3 + 1] = c[1]; MC[o + k * 3 + 2] = c[2]; } MC[o + 9] = d[3]; MC[o + 10] = d[4]; MC[o + 11] = d[5]; MC[o + 12] = d[6]; }
  // the runes: dull gold that wakes to white-gold with the rune meter, the charge and the strike
  { const o = 13 * MS, a = hx3('#a06a10'), b = hx3('#ffd870'), c = hx3('#fffbe8'), k = clamp(hot, 0, 1); for (let j = 0; j < 3; j++) { MC[o + j] = MC[o + 3 + j] = a[j] + (b[j] - a[j]) * (0.35 + 0.65 * k); MC[o + 6 + j] = b[j] + (c[j] - b[j]) * k; } }
}

/* ───────────── extra forms ───────────── */
/* a faceted tube along an axis: stations [t, r, ...] measured from the origin along the axis, n sides, first side turned by rot from the reference direction */
function tube(ox, oy, oz, ax, ay, az, rx, ry, rz, ST, n, rot, ms, caps) {
  const d = rx * ax + ry * ay + rz * az; let e1x = rx - ax * d, e1y = ry - ay * d, e1z = rz - az * d, el = sqrt(e1x * e1x + e1y * e1y + e1z * e1z); if (el < 0.05) { e1x = ay; e1y = -ax; e1z = 0; el = sqrt(e1x * e1x + e1y * e1y) || 1; } e1x /= el; e1y /= el; e1z /= el;
  const e2x = ay * e1z - az * e1y, e2y = az * e1x - ax * e1z, e2z = ax * e1y - ay * e1x, nr = ST.length >> 1;
  for (let i = 0; i < nr; i++) { const t = ST[i * 2], r = ST[i * 2 + 1], cx = ox + ax * t, cy = oy + ay * t, cz = oz + az * t;
    for (let k = 0; k < n; k++) { const a = rot + TAU * k / n, c = cos(a) * r, s = sin(a) * r; tv(cx + e1x * c + e2x * s, cy + e1y * c + e2y * s, cz + e1z * c + e2z * s); const o = (i * n + k) * 3; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; } }
  rings(nr, n, ms, null, caps); }
/* a point of the shield: u across, v up, w out of the face */
function shp(k, u, v, w) { tv(J[jSC] + J[jSX] * u + J[jSU] * v + J[jSN] * w, J[jSC + 1] + J[jSX + 1] * u + J[jSU + 1] * v + J[jSN + 1] * w, J[jSC + 2] + J[jSX + 2] * u + J[jSU + 2] * v + J[jSN + 2] * w); Q[k * 3] = TX; Q[k * 3 + 1] = TY; Q[k * 3 + 2] = TZ; }

/* model data: rings [y, cx, front radius, back radius, side radius, keel] */
const R_CHEST = [-0.8, 0.2, 3.3, 2.9, 4.3, 0.3, 1.6, 0.4, 4.4, 3.4, 5.5, 0.7, 4.2, 0.5, 5.0, 3.9, 6.5, 0.9, 6.3, 0.2, 4.2, 3.8, 6.2, 0.4, 7.6, 0.2, 2.8, 2.7, 3.6, 0.1],
  R_GORG = [6.7, 0.2, 3.5, 3.1, 3.9, 0.4, 8.6, 0.3, 2.9, 2.6, 3.1, 0.3, 9.6, 0.4, 2.5, 2.3, 2.6, 0.2],
  R_BELLY = [-0.6, 0, 3.4, 3.0, 4.4, 0.2, 2.0, 0, 3.1, 2.8, 3.9, 0.3, 4.4, 0.1, 3.15, 2.8, 4.1, 0.3],
  R_PELV = [2.4, 0, 3.5, 3.1, 4.6, 0, 0.8, 0, 3.9, 3.4, 4.9, 0.3, -1.4, 0, 3.4, 3.1, 4.5, 0.5, -3.1, 0, 1.7, 1.6, 2.5, 0.2],
  R_BELT = [3.1, 0, 3.85, 3.4, 4.95, 0.2, 1.7, 0, 4.2, 3.7, 5.2, 0.3],
  R_PAUL = [3.4, 0, 1.6, 1.6, 1.5, 0, 2.7, 0, 3.4, 3.4, 3.2, 0, 1.2, 0, 4.6, 4.6, 4.2, 0, -0.4, 0, 5.0, 5.0, 4.5, 0, -0.4, 0, 5.4, 5.4, 4.9, 0, -1.5, 0, 5.4, 5.4, 4.9, 0, -2.2, 0, 5.0, 5.0, 4.4, 0],
  M_PAUL = [1, 1, 1, 8, 8, 1],
  // barrel helm: chin, cheek, under the slit, the slit, brow band, crown, rounded top
  R_HELM = [-3.9, 0.2, 2.7, 2.6, 2.8, 0.5, -2.3, 0.3, 3.5, 3.4, 3.6, 1.0, -0.6, 0.3, 3.7, 3.7, 3.8, 1.1, 1.0, 0.3, 3.7, 3.7, 3.8, 1.1, 1.5, 0.2, 3.95, 3.9, 4.0, 0.9, 3.7, 0, 3.6, 3.7, 3.7, 0.3, 4.9, -0.1, 2.5, 2.7, 2.6, 0, 5.3, -0.1, 1.0, 1.1, 1.0, 0],
  M_HELM = [2, 2, 2, 8, 1, 1, 3];
function scl(R, fr, fy) { for (let i = 0; i < R.length; i += 6) { R[i] *= fy; R[i + 1] *= fr; R[i + 2] *= fr; R[i + 3] *= fr; R[i + 4] *= fr; R[i + 5] *= fr; } }
scl(R_CHEST, 1.52, 1.04); scl(R_GORG, 1.5, 0.95); scl(R_BELLY, 1.46, 1); scl(R_PELV, 1.42, 1); scl(R_BELT, 1.42, 1); scl(R_PAUL, 1.56, 1.2); scl(R_HELM, 1.3, 1.16);
const SPH = new Float64Array(8 * 4);
const SHZ = 11.4, HIPZ = 4.6, FTZ = 5.2, RCH = 17.4, HC = 32, HHL = 11.6, HHR = 6.4, HTIP = 42.5, SHT = 9.5, SHB = 13.5, SHW = 6.75;
// hammer head stations along its own long axis, materials per section
const ST_HEAD = [-HHL, 3.5, -8.8, 4.7, -6.7, 4.7, -6.3, 4.0, -3.5, 4.0, -3.1, HHR, 3.1, HHR, 3.5, 4.0, 6.3, 4.0, 6.7, 4.7, 8.8, 4.7, HHL, 3.5], M_HEAD = [11, 8, 22, 10, 22, 2, 22, 10, 22, 8, 11];
const ST_HAFT = [-8.6, 1.45, HC - 6.4, 1.5], ST_COLL = [HC - 9.0, 1.8, HC - 8.3, 2.6, HC - 6.4, 2.6, HC - 5.8, 2.0], ST_POM = [-10.5, 1.0, -9.6, 2.5, -8.4, 2.5, -7.7, 1.6], ST_SPK = [HC + 5.6, 2.9, HC + 6.8, 2.2, HTIP, 0.12];
// shield outline: rows from the top edge to the point, half widths; columns as fractions of the half width
const SH_V = [9.0, 7.5, 1.5, -5, -10.2, -SHB], SH_W = [6.3, 6.7, SHW, 5.7, 3.3, 0.02], SH_U = [-1, -0.76, 0, 0.76, 1];

/* ───────────── per-hero memory ───────────── */
const MEM = new WeakMap(), CLW = 7, CLR = 9, CLN = CLW * CLR, TLN = 6, TRN = 40;
function memOf(h) { let m = MEM.get(h); if (!m) { m = { pt: -1, key: '', P: new Float64Array(GUARD), Qp: new Float64Array(GUARD), T: new Float64Array(NCH), bt: 1, bd: 0.1, fresh: true, pf: 0, turn: 0, lx: 0, ly: 0,
    sa: GUARD_O.sa, sav: 0, sb: GUARD_O.sb, sbv: 0, tas: 0, tasv: 0, tas2: 0, tas2v: 0, rag: 0, ragv: 0, lw: 0, cl: new Float32Array(CLN * 3), clp: new Float32Array(CLN * 3), tl: new Float32Array(TLN * 3), tlp: new Float32Array(TLN * 3), simOk: false,
    tr: new Float32Array(TRN * 7), trn: 0, trh: 0, tpx: 0, tpy: 0, tpOk: false, seed: 7, evT: 0, ct: 0, F: 1, tip: [0, 0], hand: [0, 0], head: [0, 0], gripE: 0, gripL: 0, hmHit: 0, shHit: 0, hmHid: 0, wb: 0, wOut: 0 }; MEM.set(h, m); } return m; }
/* ───────────── default animation: one function per state key, filling the working pose (channels by index) ─────────────
   The attack defaults are placeholders made from the move table (js/hero.js MOVES[1]): js/hero3d_pal_atk.js replaces them through P3D_CLIPS. */
const HIP = 29.6, LT = 13.3, LS = 14.2;
const iRX = I.rx, iRY = I.ry, iYAW = I.yaw, iPB = I.pB, iPT = I.pT, iPS = I.pS, iSB = I.sB, iST = I.sT, iCB = I.cB, iCT = I.cT, iCS = I.cS, iHB = I.hB, iHT = I.hT,
  iFLX = I.fLx, iFLY = I.fLy, iFLP = I.fLp, iFRX = I.fRx, iFRY = I.fRy, iFRP = I.fRp, iSX = I.sx, iSY = I.sy, iSZ = I.sz, iSA = I.sa, iSBB = I.sb, iSR = I.sr, iGR = I.grip, iLG = I.lg,
  iHX = I.shx, iHY = I.shy, iHZ = I.shz, iHW = I.shyaw, iHP = I.shp, iHR = I.shr, iHM = I.shm, iPL = I.plant, iSG = I.sg, iTR = I.trail, iGL = I.glow, iTI = I.tilt, iPVX = I.pvx, iPVY = I.pvy;
const mvOfH = h => { let M = null; try { M = typeof MV === 'function' ? MV(h) : null; } catch (e) { } return M || {}; };
/*B-PRE*/
/* the run's feet: a foot on the ground stays where it is in the world (it goes back under him by exactly what he moved); the swing is a smooth reach whose ends match the ground's speed.
   m.rf = [x, lift-off x, down?] per foot (near, far). RFO = y and pitch of the foot just asked for */
const RUN_F = 0.39, RUN_T = TAU / 14, RFO = [0, 0];
function runFoot(m, i, a, L, dxw, stale) {
  const F = m.rf, f = RUN_F; let x;
  if (a < f) { const u = a / f; x = stale || F[i + 2] !== 1 ? L * (0.5 - u) : F[i] - dxw; F[i] = x; F[i + 1] = x - (f - a) * L / f; F[i + 2] = 1;
    const k = u > 0.6 ? (u - 0.6) / 0.4 : 0, hs = u < 0.2 ? 1 - u / 0.2 : 0; RFO[0] = 3.0 * k * k; RFO[1] = 0.62 * k * k - 0.32 * hs; }
  else { const s = (a - f) / (1 - f), p0 = stale ? -L * 0.5 : F[i + 1], p1 = L * 0.5, tg = -L * (1 - f) / f, s2 = s * s, s3 = s2 * s;
    x = (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * tg + (3 * s2 - 2 * s3) * p1 + (s3 - s2) * tg; F[i] = x; F[i + 2] = 0;
    const b = sin(PI * min(1, s * 1.15)); RFO[0] = 3.0 * (1 - s) * (1 - s) * (1 - s) + 7.2 * b * (1 - s * s * s * 0.25) * (s < 0.87 ? 1 : (1 - s) / 0.13) ; RFO[1] = 0.62 * (1 - s) + 0.45 * b * (1 - s) - 0.32 * s * s; }
  return x; }

/* three-beat blend of the death (standing -> kneeling -> lying) */
let DL_B = 0, DL_E = 0; function dl3(x, y, z) { const q = x + (y - x) * DL_B; return q + (z - q) * DL_E; }
/*B-END*/
const DEF = {
  idle(h, t, P, m) {
    const br = sin(time * 2.1 + 1.7), bl = sin(time * 2.1 + 1.0), ws = sin(time * 0.7), sh = min(1, max(0, sin(time * 0.45 + 1.3) - 0.8) * 8), gl = sst(0.88, 0.95, sin(time * 0.31)), wb = m.wb, wo = m.wOut;
    P[iCB] += -0.02 * br; P[iSB] -= 0.008 * br; P[iRY] += 0.42 * br - 0.42; P[iSY] += 0.55 * bl; P[iHB] += 0.012 * br + 0.1 * gl; P[iHT] += 0.08 * sin(time * 0.37 + 1) - 0.22 * gl;   // breath: the chest rises a pixel, the shoulders and both arms a moment after it
    P[iRX] += 0.6 * ws; P[iPS] += 0.03 * ws; P[iCS] -= 0.025 * ws; P[iSA] += 0.03 * bl + 0.06 * sin(time * 1.1); P[iSX] -= 0.4 * bl; P[iFRY] = max(0, sin(time * 0.8 + 1) - 0.95) * 10;
    P[iHY] += 0.5 * bl + 1.8 * sh; P[iHX] += 0.5 * ws + 0.8 * sh; P[iHR] += 0.06 * sh; P[iHW] -= 0.1 * sh;                               // he resets the shield on his arm now and then
    if (h.edH > 0 && !h.edOn) { const k = ez(clamp(h.edH / 0.12, 0, 1)); P[iHY] += 5 * k; P[iHX] += 1.5 * k; P[iRY] += 0.8 * k; P[iCB] -= 0.06 * k; P[iHP] -= 0.15 * k; }   // the shield lifted to be planted
    if (wb > 0) { P[iCB] -= 0.06 * wb; P[iRY] += 0.5 * wb; P[iHB] -= 0.06 * wb; P[iSA] -= 0.12 * wb; P[iHY] += wb; }                     // judgement: he stands taller
    if (wo > 0 && !(wb > 0)) { const k = ez(wo); P[iRY] -= 2.5 * k; P[iCB] += 0.16 * k + 0.02 * sin(time * 9) * k; P[iHB] += 0.2 * k; P[iHY] -= 2 * k; }
    // the hammer is away: the open hand waits for it, out in front and high, and he watches for it
    { const d = clamp(time - (m.iT || 0), 0, 0.05); m.iT = time; m.hoK = clamp((m.hoK || 0) + (h.hamOut ? d : -d) / 0.1, 0, 1); const e = ez(m.hoK);
      if (e > 0) { P[iSX] = lerp(P[iSX], 13.5, e); P[iSY] = lerp(P[iSY], 4.5 + 0.5 * bl, e); P[iSZ] = lerp(P[iSZ], 11.5, e); P[iSA] = lerp(P[iSA], 0.3, e); P[iYAW] += 0.22 * e; P[iCT] -= 0.1 * e; P[iHB] -= 0.07 * e; P[iRX] += 0.8 * e; P[iFRX] += 1.2 * e;
        /* the thrown hammer is on its way back (js/game.js: it homes on a point 24 above his feet): the open hand goes out to meet it and he sinks under its weight, so hand and hammer meet where it is caught */
        let sh = null; if (h.hamOut && typeof shots !== 'undefined') for (const q of shots) if (q.ham && q.own === h && q.back && q.life > 0) sh = q;
        if (sh) { const hx = max(4, (sh.x - h.x) * (h.face || 1)), hy = h.y - sh.y, dist = hypot(hx, hy - 24), w = e * (1 - sst(45, 120, dist)), c = (1 - sst(16, 55, dist)) * w;
          P[iRY] -= 5 * c; P[iCB] += 0.3 * c; P[iSB] += 0.06 * c; P[iHB] -= 0.1 * c; const sX = P[iRX] + 2 + 7.5 * c, sY = 50.6 + P[iRY] - 3 * c, cX = P[iRX] + 1 + 3 * c, cY = 44.6 + P[iRY] - c, vx = hx - sX, vy = hy - sY, kk = min(1, 17.2 / (hypot(vx, vy) || 1));
          P[iSX] = lerp(P[iSX], sX + vx * kk - cX, w); P[iSY] = lerp(P[iSY], sY + vy * kk - cY, w); m.rchX = P[iSX]; m.rchY = P[iSY]; m.rchC = c; m.rchT = time; }
        else if (h.hamOut && time - (m.rchT || -9) < 0.12 && time >= m.rchT) { const c = m.rchC; P[iRY] -= 5 * c; P[iCB] += 0.3 * c; P[iSB] += 0.06 * c; P[iHB] -= 0.1 * c; P[iSX] = m.rchX; P[iSY] = m.rchY; }   /* the frame between the hammer's arrival and the catch: hold the reach */ } }
  },
  /* a heavy man's run: heel down ahead, the body sinks over the foot, a long push off the toe, a short flight. The hammer hangs low in the near fist and trails behind him; the shield arm pumps */
  run(h, t, P, m) {
    const fc = h.face || 1, v = min(230, abs(h.vx)), L = min(27, v * RUN_T * RUN_F); let a = (h.ph || 0) / TAU + 0.27; a -= floor(a); let b = a + 0.5; if (b >= 1) b -= 1;
    if (!m.rf) m.rf = new Float64Array(6); const dxw = (h.x - m.rhx) * fc, stale = !(time - m.rtm < 0.06 && time >= m.rtm) || !(abs(dxw) < 12) || m.rfc !== fc; m.rtm = time; m.rhx = h.x; m.rfc = fc;
    P[iFRX] = runFoot(m, 0, a, L, dxw, stale) - 2.4; P[iFRY] = RFO[0]; P[iFRP] = RFO[1]; P[iFLX] = runFoot(m, 3, b, L, dxw, stale) + 2.4; P[iFLY] = RFO[0]; P[iFLP] = RFO[1];
    const w = TAU * a, sw = cos(w + 0.2), lg = cos(w - 0.5), bob = cos(2 * w - 5.78), bl = cos(2 * w - 6.7), k = min(1, v / 110);
    P[iRY] = -2.7 + 1.5 * bob; P[iRX] = 2.5; P[iPB] = 0.08; P[iSB] = 0.07; P[iCB] = 0.15 - 0.04 * bl; P[iHB] = -0.2 + 0.03 * bl;
    P[iYAW] = -0.62; P[iPT] = 0.26 * sw * k; P[iST] = -0.1 * sw * k; P[iCT] = -0.4 * sw * k; P[iHT] = 0.3 + 0.2 * sw * k; P[iPS] = -0.05 * sin(w); P[iCS] = 0.045 * sin(w);
    P[iSX] = -12.5 - 3 * lg * k; P[iSY] = -7.6 + 1.3 * bl + 0.8 * lg * k; P[iSZ] = 13.8; P[iSA] = 3.45 + 0.12 * cos(2 * w - 7.6) - 0.07 * lg; P[iSBB] = -0.12 - 0.07 * lg;
    P[iHX] = 12.5 + 3.8 * sw * k; P[iHY] = -6.2 + 1.5 * bl - 0.8 * sw; P[iHZ] = -2.2; P[iHW] = 0.74 - 0.1 * sw; P[iHR] = 0.1 + 0.16 * sw; P[iHP] = -0.1 - 0.1 * sw;
    if (m.wb > 0) { P[iCB] -= 0.03 * m.wb; }
  },
  /* the jump has three bodies: going up he is long, legs trailing, the hammer's weight left hanging behind and below; at the top the knees come up and he opens; coming down the legs reach for the ground and the hammer lifts behind the shoulder, ready */
  jump(h, t, P, m) {
    const vy = h.vy || 0, up0 = clamp(-vy / 300, 0, 1), dn0 = clamp(vy / 330, 0, 1), U = up0 * up0 * (3 - 2 * up0), D = dn0 * dn0 * (3 - 2 * dn0), A = 1 - U - D, tk = clamp((h.tk || 0) / 0.12, 0, 1), fwd = clamp(h.vx * h.face / 130, -1, 1), g1 = 1 - tk;
    P[iRY] = 0.5 * U - 1.2 * A + 0.6 * D - 2.5 * tk; P[iRX] = 1.2 * fwd * A; P[iCB] = 0.03 + 0.1 * U - 0.03 * A - 0.12 * D + 0.05 * fwd; P[iSB] = 0.04 + 0.03 * U - 0.08 * D; P[iPB] = 0.03 - 0.05 * A; P[iHB] = -0.14 * U + 0.02 * A + 0.2 * D; P[iYAW] = -0.82 + 0.08 * D; P[iHT] = 0.3;
    P[iFLX] = -4 * U - 2.5 * A - 7 * D; P[iFLY] = (2 * U + 6.5 * A + 2.6 * D) * g1; P[iFLP] = 0.75 * U + 0.5 * A + 0.25 * D; P[iFRX] = 2.5 * U + 5.5 * A + 6.5 * D; P[iFRY] = (3.2 * U + 9.8 * A + 1.2 * D) * g1; P[iFRP] = 0.7 * U + 0.45 * A - 0.22 * D;
    P[iSX] = -6 * U - 7.5 * A - 6.5 * D + 5 * tk; P[iSY] = -8.8 * U - 6 * A - 0.5 * D; P[iSZ] = 13.4; P[iSA] = 3.72 * U + 3.2 * A + 2.5 * D - 0.6 * tk; P[iSBB] = -0.1;
    P[iHX] = 12.5 * U + 13.5 * A + 12 * D; P[iHY] = -8.2 * U - 5.2 * A - 3 * D; P[iHP] = -0.04 * U - 0.1 * A - 0.3 * D; P[iHW] = 0.9 * U + 0.86 * A + 0.76 * D; P[iHR] = 0.08;
  },
  /* the second jump of a man in plate: no somersault. He snatches his knees up behind the tucked shield and heaves the hammer from low behind him up over the shoulder (its weight is the lift),
     arches as it goes up, then opens into the jump. The body only rocks a little; the cape trails in a curve because nothing spins */
  flip(h, t, P, m) {
    const u = clamp(1 - (h.flip || 0) / 0.42, 0, 1), tk = sst(0, 0.2, u) * (1 - sst(0.38, 0.78, u)), ex = sst(0.3, 0.68, u) * (1 - sst(0.8, 1, u)), sw = sst(0.14, 0.64, u), w0 = sst(0, 0.15, u), en = sst(0.75, 1, u);
    P[iTI] = -0.2 * sin(PI * min(1, u * 1.6)) * (1 - en) + 0.1 * ex; P[iPVX] = 2; P[iPVY] = 24; P[iRY] = -3 * tk + 1.5 * ex; P[iPB] = 0.03 + 0.16 * tk - 0.05 * ex; P[iSB] = 0.04 + 0.2 * tk - 0.08 * ex; P[iCB] = 0.03 + 0.26 * tk - 0.2 * ex; P[iHB] = 0.03 + 0.16 * tk - 0.16 * ex;
    P[iYAW] = -0.8 + 0.16 * sw * (1 - en); P[iCT] = -0.14 * w0 + 0.3 * sw * (1 - en);
    P[iFLX] = lerp(-4, -1, tk) - 4.5 * ex; P[iFLY] = 3 + 6.5 * tk - ex; P[iFRX] = 3 + 2.5 * tk + ex; P[iFRY] = 3 + 9 * tk - 0.5 * ex; P[iFLP] = 0.6 + 0.2 * ex; P[iFRP] = 0.5;
    P[iSX] = -8.5 + 3.5 * sw; P[iSY] = -8 - 1.5 * w0 + 14.5 * sw - 5 * en; P[iSZ] = 13.4; P[iSA] = 3.6 + 0.38 * w0 - 1.95 * sw + 0.5 * en; P[iSBB] = -0.1;
    P[iHX] = lerp(12.5, 8.5, tk); P[iHY] = lerp(-6, -4, tk) - 1.5 * ex; P[iHZ] = lerp(-1.5, -4, tk); P[iHW] = lerp(0.9, 0.62, tk); P[iHP] = 0.1 * tk - 0.12 * ex; P[iTR] = 0;
  },
  /* the dodge: a real forward roll. He dips behind the shield, tucks, goes over once (the ball he makes rolls ON the ground: the pivot is solved so its lowest point stays on the floor),
     comes down on his feet in a deep crouch and rises. The hammer is not swung round with him: the fist keeps it trailing behind, low, the whole way */
  roll(h, t, P, m) {
    const kT = ez(clamp(t / 0.06, 0, 1)) * (1 - ez(clamp((t - 0.195) / 0.07, 0, 1))), u = clamp((t - 0.015) / 0.2, 0, 1), th = u < 1 ? -TAU * (u * u * (3 - 2 * u) * 0.5 + u * 0.5) : 0, rise = ez(clamp((t - 0.215) / 0.125, 0, 1)), dip = ez(clamp(t / 0.035, 0, 1));
    P[iRY] = lerp(-7.5 * dip + 6 * rise, -12.8, kT); P[iRX] = lerp(2.5 - 2 * rise, 0.5, kT); P[iPB] = lerp(0.14 - 0.1 * rise, 0.42, kT); P[iSB] = lerp(0.2 - 0.15 * rise, 0.52, kT); P[iCB] = lerp(0.36 - 0.3 * rise, 0.62, kT); P[iHB] = lerp(-0.28 + 0.26 * rise, 0.45, kT); P[iYAW] = -0.6 - 0.2 * rise; P[iCT] = 0.12 * (1 - kT) * (1 - rise); P[iHT] = 0.25;
    P[iFRX] = lerp(8.5 - 2.5 * rise, 5.5, kT); P[iFRY] = 8 * kT; P[iFRP] = 0.55 * kT; P[iFLX] = lerp(-7 + 1.5 * rise, 1.5, kT); P[iFLY] = 5.8 * kT; P[iFLP] = lerp(0.45 * (1 - rise), 0.6, kT);
    P[iHX] = lerp(16.5 - 2 * rise, 6.5, kT); P[iHY] = lerp(-5 - rise, -5.5, kT); P[iHZ] = -1.5; P[iHW] = lerp(0.7 + 0.2 * rise, 0.95, kT); P[iHP] = lerp(0.14 * (1 - rise), 0, kT); P[iHR] = 0; P[iSG] = 0.5 * sin(PI * u);
    { const s = sin(th / 2), c2 = cos(th / 2), dy = -6.2 * kT; P[iTI] = th; P[iPVX] = 4.5 - 0.5 * s * c2 * dy; P[iPVY] = 19 + 0.5 * s * s * dy; }
    P[iSX] = -7 + 9 * rise; P[iSY] = -6 + 0.5 * rise; P[iSZ] = 13.2; P[iSA] = lerp(3.25 - 0.8 * rise, 2.9, kT) - th + 0.55 * sin(PI * u); P[iSBB] = -0.1;
  },
  /* the dash: a burst behind the shield. He throws his weight forward (3 frames), drives low with the shield punched out and the back leg long behind, then reaches the front foot out to brake */
  dash(h, t, P, m) {
    const a = ez(min(1, t / 0.05)), d = sin(PI * clamp((t - 0.025) / 0.175, 0, 1)), sk = ez(clamp((t - 0.135) / 0.065, 0, 1)), air = h.onG ? 0 : 1, q = a * (1 - sk);
    P[iRY] = -2 * a - 3.2 * d + sk; P[iRX] = 3 * a + 2 * d - 3.5 * sk; P[iPB] = 0.08 + 0.08 * d; P[iSB] = 0.04 + 0.1 * a + 0.08 * d - 0.14 * sk; P[iCB] = 0.03 + 0.24 * a + 0.2 * d - 0.36 * sk; P[iHB] = -0.2 * a - 0.14 * d + 0.2 * sk; P[iYAW] = -0.85 + 0.33 * q; P[iCT] = -0.24 * q; P[iPT] = 0.1 * q; P[iHT] = 0.3 + 0.12 * q;
    P[iFLX] = -5.5 - 3 * a - 3.5 * d + 3 * sk; P[iFLY] = (1.2 + 2.4 * d) * a * (1 - sk) + 4 * air; P[iFLP] = 0.65 * a * (1 - sk); P[iFRX] = 6 + 3.5 * d + 5.5 * sk; P[iFRY] = 4.5 * d * (1 - sk) + 5 * air; P[iFRP] = 0.3 * d - 0.32 * sk;
    P[iHX] = 15 + 6 * q + 1.5 * d; P[iHY] = -6 + 2 * a - 0.5 * sk; P[iHZ] = -1.5 + 2 * q; P[iHW] = 0.9 - 0.1 * q; P[iHP] = -0.06 + 0.16 * q; P[iHR] = 0.08 * (1 - q); P[iSG] = d;
    P[iSX] = -10 + 2 * a - 3 * d + 3 * sk; P[iSY] = -9 + 1.7 * a; P[iSZ] = 13.4; P[iSA] = 3.6 - 0.3 * a + 0.16 * d - 0.3 * sk; P[iSBB] = -0.1;
  },
  /* struck: he keeps facing his enemy. Head and chest are thrown back in two frames, the shield arm is knocked down and open, the back foot catches him; he gathers himself over eight */
  hurt(h, t, P, m) {
    const g1 = h.onG ? 1 : 0, k = max(t < 0.034 ? ez(t / 0.034) : 1 - ez(min(1, (t - 0.034) / 0.2)), g1 ? 0 : 0.6), wv = sin(min(1, t / 0.3) * PI * 2.5) * (1 - min(1, t / 0.3));
    P[iRY] = -0.6 - 1.8 * k; P[iRX] = -3.4 * k; P[iPB] = 0.03 - 0.07 * k; P[iSB] = 0.04 - 0.2 * k; P[iCB] = 0.03 - 0.46 * k + 0.03 * wv; P[iHB] = 0.03 - 0.34 * k; P[iHT] = 0.3 + 0.35 * k; P[iYAW] = -0.85 - 0.14 * k; P[iCS] = 0.07 * k; P[iCT] = 0.14 * k;
    P[iFLX] = -5.5 - 3.5 * k; P[iFLY] = g1 ? 0 : 3; P[iFRX] = 6 + (g1 ? -0.5 : 3) * k; P[iFRY] = g1 ? 2.4 * k : 3 + 5 * k; P[iFRP] = -0.3 * k;
    P[iHX] = 15 - 5 * k; P[iHY] = -6 - 5 * k; P[iHZ] = -1.5 - 1.5 * k; P[iHW] = 0.9 - 0.25 * k; P[iHP] = -0.06 - 0.3 * k; P[iHR] = 0.08 - 0.3 * k;
    P[iSX] = -10 + 4 * k; P[iSY] = -9 + 8 * k; P[iSZ] = 13.4; P[iSA] = 3.6 - 0.56 * k + 0.06 * wv;
  },
  /* hoisted by the neck in the giant's noose (GB.c.hang, js/boss.js): he hangs long, chin forced down, the shield arm dragged up to the rope at his throat, the legs kicking in turn (hard at first, tiring),
     the body swinging with the lift, the hammer hanging head down from the near hand */
  hang(h, t, P, m) {
    const k = sin(t * 9.4), k2 = sin(t * 9.4 + 2.4), sw = sin(t * 2.9), lift = 1 - min(1, t / 1.4), kick = 0.6 + 0.4 * lift, sg = 0.18 * lift * sin(t * 5.8) + 0.06 * sw;
    P[iTI] = sg; P[iPVX] = 0; P[iPVY] = 46; P[iYAW] = -0.72 + 0.2 * sw; P[iRY] = 0.6; P[iPB] = -0.03 + 0.06 * k * kick; P[iSB] = -0.02; P[iCB] = -0.05; P[iCT] = 0.14 * k * kick; P[iPT] = -0.12 * k * kick; P[iCS] = 0.05 * sw;
    P[iHB] = 0.2 + 0.05 * k2; P[I.hS] = 0.18 + 0.05 * sw; P[iHT] = 0.34 + 0.1 * k * kick;
    P[iFLX] = -2.6 - 9 * k * kick; P[iFLY] = 0.4 + 8 * max(0, -k) * kick; P[iFLP] = 0.75 - 0.3 * k; P[iFRX] = 2.6 + 9 * k2 * kick; P[iFRY] = 0.4 + 8 * max(0, k2) * kick; P[iFRP] = 0.75 + 0.3 * k2;
    P[iSX] = -8.5 - 6 * sg; P[iSY] = -11 + 0.6 * k; P[iSZ] = 13.6; P[iSA] = -PI / 2 - 0.2 - 1.5 * sg + 0.05 * k; P[iSBB] = -0.1; P[iSR] = 0;
    P[iHX] = 9.5 + 0.6 * k2; P[iHY] = 2.5 + 0.8 * sin(t * 15); P[iHZ] = -6.5; P[iHW] = 1.2 + 0.1 * sw; P[iHP] = 0.25 + 0.06 * k; P[iHR] = -0.25;
  },
  /* death, staged: the blow throws him back a step (to 0.08 s) · his knees give, the hammer slips from his hand and thuds down behind him (to 0.25) · he drops onto his knees and catches himself
     on the planted shield, head hanging (to 0.46) · the arm gives and he goes down on his chest, the shield sliding out ahead of him (to 0.7), one small bounce. No whole-figure tilt: the light stays true */
  dead(h, t, P, m) {
    const A = sst(0, 0.08, t), B = sst(0.09, 0.25, t), C = sst(0.2, 0.37, t), D = sst(0.46, 0.7, t), hd = sst(0.35, 0.47, t) * (1 - D), s2 = t - 0.68, bo = s2 > 0 ? exp(-s2 * 9) * abs(sin(s2 * 14)) : 0,
      K = (p, a, b, c, d) => { let v = p + (a - p) * A; v += (b - v) * B; v += (c - v) * C; return v + (d - v) * D; };
    P[iRX] = K(0, -3, -1, 4, 13); P[iRY] = K(0, -1.2, -8, -15, -21.8) - hd + 1.2 * bo; P[iPB] = K(0.03, -0.05, 0.15, 0.45, 0.56); P[iSB] = K(0.04, -0.16, 0.15, 0.3, 0.48) + 0.05 * hd; P[iCB] = K(0.03, -0.42, 0.25, 0.4, 0.5) + 0.05 * hd - 0.05 * bo;
    P[iHB] = K(0.03, -0.32, 0.3, 0.5, -0.28) + 0.2 * hd; P[iHT] = K(0.3, 0.3, 0.3, 0.4, 0.9); P[iYAW] = K(-0.85, -0.9, -0.8, -0.7, -0.6); P[iCS] = 0.05 * A * (1 - B);
    P[iFLX] = K(-5.5, -8, -8, -9, -13.6); P[iFRX] = K(6, 5, 4, -4, -3.5); P[I.fRz] = K(1, 1, 1, 1, 3.5); P[iFRY] = 2.4 * A * (1 - B) + 1.2 * D; P[iFLP] = K(0, 0, 0.3, 1.0, 1.25); P[iFRP] = K(0, -0.2, 0.2, 1.0, 1.25);
    P[iSX] = K(-10, -6, -8, 2, -5); P[iSY] = K(-9, -4, -9, -14, -5); P[iSZ] = K(13.6, 13.6, 13.4, 13, 15.5); P[iSA] = K(3.6, 2.95, 3.7, 3.7, 3.7); P[iSBB] = -0.1;
    P[iHX] = K(15, 12, 13, 12.5, 21); P[iHY] = K(-6, -8, -9, -12, -1.5); P[iHZ] = K(-1.5, -1.5, -2, -3, -5); P[iHW] = K(0.9, 0.75, 0.9, 0.9, 1.5); P[iHP] = K(-0.06, -0.3, 0, 0.12, 0.55); P[iHR] = K(0.08, 0.08, 0, 0, 1.5); P[iPL] = C * (1 - sst(0.46, 0.56, t));
    if (t < 0.22) m.dk = null;
    else { let k = m.dk; if (!k) { k = m.dk = { x: m.hwx == null ? -14 : m.hwx, y: m.hwy == null ? 18 : m.hwy, z: m.hwz == null ? 13 : m.hwz, sa: m.sa, sb: m.sb }; if (cos(k.sb) < 0) { k.sa = PI - k.sa; k.sb -= PI; } k.sb = wrapPI(k.sb); if (cos(k.sa) > 0) k.sa = PI - k.sa; }
      const s = t - 0.22, yr = 3.8, tl = sqrt(max(0, k.y - yr) / 330), q = s - tl, y = q < 0 ? k.y - 330 * s * s : yr + 1.6 * exp(-q * 14) * abs(sin(q * 20)), D4 = m.dsw || (m.dsw = [0, 0, 0, 0, 0]);
      let sa = k.sa + wrapPI(PI - 0.265 - k.sa) * sst(0, max(0.12, tl), s); const lim = clamp((12.4 - y) / HC, -1, 1); if (sin(sa) < lim) sa = PI - Math.asin(lim);   /* the head rests on the ground */
      D4[0] = k.x - 17 * sst(0, 0.34, s); D4[1] = y; D4[2] = lerp(k.z, -7, sst(0, 0.3, s));   /* further back and on the far side: the legs lie clear in front of the haft */ D4[3] = sa; D4[4] = k.sb * (1 - sst(0, 0.2, s)); m.dsOn = 1; }
  },
  atk(h, t, P, m) {
    const Mv = mvOfH(h), act = Mv.act || [0.1, 0.2], A0 = act[0], A1 = act[1], D = Mv.d || 0.4, w = ez(clamp(t / A0, 0, 1)), u = clamp((t - A0) / max(0.01, A1 - A0), 0, 1), k = t < A0 ? 0 : 1 - (1 - u) ** 3, v = clamp((t - A1) / max(0.01, D - A1), 0, 1), rec = ez(v),
      cb = Mv.ps || clamp(h.combo | 0, 1, 4), air = !h.onG, B = (b, a, c, s) => k > 0 ? a + (c + (s - c) * rec - a) * k : b + (a - b) * w, s2 = max(0, t - A1), bo = v > 0 ? exp(-s2 * 13) * cos(s2 * 28) : 0;
    P[iTR] = 0;
    if (cb === 1) {            // shield bash / rush / charge: the hammer is cocked back, the whole body goes in behind the shield
      P[iYAW] = B(-0.85, -1.15, -0.5, -0.8); P[iCT] = B(0, -0.2, 0.22, 0); P[iCB] = B(0.03, -0.04, 0.3, 0.08); P[iSB] = B(0.04, 0, 0.14, 0.05); P[iRY] = B(0, -1.5, -3, -0.6); P[iRX] = B(0, -1, 3, 0.5); P[iHB] = B(0.03, 0.05, -0.2, 0);
      P[iFLX] = B(-5.5, -6, -10, -7); P[iFRX] = B(5.5, 4, 11, 7); P[iFRY] = sin(k * PI) * 2 * (1 - rec);
      P[iHX] = B(12.5, 7.5, 19, 13); P[iHY] = B(-6, -5.5, -4, -6); P[iHZ] = B(-1.5, -2.5, 0.5, -1.5); P[iHW] = B(0.9, 1.15, 0.6, 0.9); P[iHP] = B(-0.06, -0.15, 0.1, -0.06); P[iSG] = k * (1 - rec);
      P[iSX] = B(1.5, 0, -3.5, 0.5); P[iSY] = B(-4, -3, -3.5, -4); P[iSA] = B(1.86, 2.2, 2.75, 2.0); P[iSZ] = 9.8; }
    else if (cb === 2) {       // hammer jab: a short straight thrust of the head
      P[iYAW] = B(-0.85, -1.2, -0.28, -0.75); P[iCT] = B(0, -0.18, 0.2, 0); P[iCB] = B(0.03, 0, 0.22, 0.06); P[iRY] = B(0, -1.5, -2, -0.5); P[iRX] = B(0, -1, 2.5, 0.5);
      P[iFLX] = B(-5.5, -6, -9, -7); P[iFRX] = B(5.5, 5, 10, 7);
      P[iSX] = B(1.5, -5, 11.5, 5); P[iSY] = B(-4, -5, -2.5, -4); P[iSZ] = B(10, 8.5, 8, 9.5); P[iSA] = B(1.86, 0.3, 0.04, 0.5); P[iTR] = k > 0 && k < 1 ? 1 : 0;
      P[iHX] = B(13.5, 14, 12, 13); P[iHY] = B(-6, -6, -6.5, -6); P[iHZ] = B(-1.5, -1.5, -4, -1.5); P[iHW] = B(0.9, 0.8, 1.2, 0.9); }
    else if (cb === 7) {       // hammerfall: held head-down under him while he drops, driven into the ground on landing
      const ld = t >= A0 ? 1 : 0, sq = ld ? 1 - rec : 0; P[iGR] = 2; P[iHM] = 1; P[iLG] = 8; P[iYAW] = -0.6;
      P[iSA] = ld ? -1.2 + 0.06 * bo : -1.5; P[iSX] = ld ? 8 : 5; P[iSY] = ld ? -7 : -2; P[iSZ] = 2; P[iRY] = ld ? -7 + 4.5 * rec + bo : 1; P[iCB] = ld ? 0.45 - 0.25 * rec : 0.2; P[iSB] = ld ? 0.15 : 0.05; P[iHB] = ld ? 0.15 : 0.3;
      P[iFLX] = ld ? -9 : -4; P[iFRX] = ld ? 10 : 4; if (!ld) { P[iFLY] = 7; P[iFRY] = 10; P[iFLP] = 0.7; P[iFRP] = 0.6; } P[iTR] = ld ? 0 : 1; P[iGL] = sq; }
    else if (cb === 10) {      // spinning hammer: two full turns, the head at arm's length, the body leading it
      const sg = t < A0 ? -0.6 * w : -0.6 + TAU * 2 * (0.4 * u + 0.6 * ez(u)) + 0.5 * ez(min(1, v * 3)), set = ez(min(1, v * 2)); P[iGR] = 2; P[iHM] = 1; P[iLG] = 8;
      P[iYAW] = -0.6 - sg; P[iRY] = -2 - 2 * w * (1 - k); P[iCB] = 0.14; P[iFLX] = -7; P[iFRX] = 7; P[iFLY] = max(0, sin(sg)) * 2; P[iFRY] = max(0, -sin(sg)) * 2;
      P[iSBB] = 0.25 + sg - (t < A0 ? 0.7 * w : 0.7 - 1.1 * k + 0.4 * set); P[iSA] = 0.06 + 0.1 * sin(sg); P[iSR] = 0; const c2 = cos(P[iSBB]), n2 = sin(P[iSBB]); P[iSX] = 1 + c2 * 8; P[iSY] = -1; P[iSZ] = 1.5 + n2 * 7; P[iTR] = t >= A0 && v < 0.2 ? 1 : 0;
      if (v > 0.2) { const e = ez((v - 0.2) / 0.8); P[iSA] = lerp(P[iSA], 1.86, e); P[iSBB] = lerp(wrapPI(P[iSBB]), -0.12, e); P[iSX] = lerp(P[iSX], 1.5, e); P[iSZ] = lerp(P[iSZ], 10, e); P[iSY] = lerp(-1, -4, e); P[iYAW] = lerp(wrapPI(P[iYAW]), -0.85, e); } }
    else if (cb === 3) {       // two-handed swing: over the head and down in front; the left hand slides down the haft as it falls
      P[iGR] = 2; P[iHM] = 1; P[iLG] = B(9.5, 12, 9, 9.5);
      P[iYAW] = B(-0.85, -0.7, -0.4, -0.7); P[iCT] = B(0, -0.12, 0.15, 0); P[iCB] = B(0.03, -0.14, 0.42, 0.12); P[iSB] = B(0.04, -0.05, 0.16, 0.06); P[iPB] = B(0.03, 0, 0.1, 0.04); P[iRY] = B(0, 1.2, -3, -1) + bo; P[iRX] = B(0, -1, 2.5, 0.5); P[iHB] = B(0.03, -0.1, 0.1, 0);
      P[iFLX] = B(-5.5, -6.5, -10, -7); P[iFRX] = B(5.5, 4.5, 11, 7); P[iFRY] = sin(k * PI) * 2.5 * (1 - rec); P[iFLY] = B(0, 0, 1, 0);
      P[iSA] = B(1.86, 2.55, -0.9, -0.5) + 0.07 * bo; P[iSX] = B(1.5, 3, 9, 7); P[iSY] = B(-4, 8.5, -6, -5); P[iSZ] = B(10, 1.5, 3, 5); P[iTR] = k > 0 && v < 0.3 ? 1 : 0; P[iGL] = k * (1 - rec); }
    else {                     // rising judgement: from a deep crouch the hammer rips upward
      P[iGR] = 2; P[iHM] = 1; P[iLG] = B(9, 8, 10, 9);
      P[iYAW] = B(-0.85, -0.5, -0.9, -0.85); P[iCT] = B(0, 0.2, -0.2, 0); P[iCB] = B(0.03, 0.4, -0.16, 0.03); P[iSB] = B(0.04, 0.14, -0.06, 0.04); P[iRY] = B(0, -6.5, 2.5, 0); P[iHB] = B(0.03, 0.1, -0.2, 0);
      P[iFLX] = B(-5.5, -9, -5, -6); P[iFRX] = B(5.5, 9, 7, 6); P[iFLY] = B(0, 0, 3, 0); P[iFRY] = B(0, 0, 2, 0);
      P[iSA] = B(-1.25, -1.25, 1.8, 1.86); if (t < A0) P[iSA] = lerp(1.86 - TAU, -1.25, w); P[iSX] = B(1.5, 6, 4, 2); P[iSY] = B(-4, -6, 9, -2); P[iSZ] = B(10, 3, 1.5, 6); P[iTR] = k > 0 && v < 0.3 ? 1 : 0; P[iGL] = k * (1 - rec); }
    if (air && cb !== 7) { P[iFLX] = -5; P[iFLY] = 5 - 2 * k; P[iFRX] = 5; P[iFRY] = 8 - 5 * k; P[iRY] = max(P[iRY], -2); }
  },
  /* the heavy blow, charging: he towers with the hammer straight overhead in both hands */
  heavy(h, t, P, m) {
    const w = ez(min(1, t / 0.3)), cl = h.cl || 0, bz = sin(t * 5), tr = sin(t * 80) * (0.01 + 0.007 * cl) * w + 0.025 * bz * w;
    P[iGR] = 2; P[iHM] = 1; P[iLG] = 9.5; P[iYAW] = -0.85 + 0.3 * w; P[iRY] = (1.2 + 0.4 * cl) * w; P[iCB] = 0.03 - 0.13 * w - 0.03 * cl * w + 0.01 * bz; P[iSB] = 0.04 - 0.06 * w; P[iHB] = 0.03 - 0.14 * w;
    P[iFLX] = -5.5 - 2.5 * w; P[iFRX] = 5.5 + 1.5 * w; P[iSA] = lerp(2.0, 1.78 + 0.1 * cl, w) + tr; P[iSX] = lerp(-9.5, 8, w); P[iSY] = lerp(-6.5, -2.5 + 0.8 * cl, w); P[iSZ] = lerp(11.5, 4, w); P[iGL] = min(1, t / 0.9);
  },
  heavySwing(h, t, P, m) {
    const C = (typeof MOVES !== 'undefined' && MOVES[1] && MOVES[1].h) || { sw: 0.13 }, cl = h.cl || 0, u = clamp(t / C.sw, 0, 1), e = 1 - (1 - u) ** 2.2, rc = ez(clamp((t - C.sw - 0.12) / 0.22, 0, 1)), s2 = t - C.sw - 0.02, bo = s2 > 0 ? exp(-s2 * 14) * cos(s2 * 28) : 0, k = e * (1 - rc);
    P[iGR] = 2; P[iHM] = 1; P[iLG] = 9.5; P[iYAW] = -0.55 + 0.15 * e - 0.3 * rc; P[iCT] = 0.12 * k;
    P[iRY] = lerp(1.2 + 0.4 * cl, -4.5 - cl, e) + (3.5 + cl) * rc + 1.2 * bo; P[iRX] = 3 * e - 2 * rc; P[iCB] = lerp(-0.12, 0.5, e) - 0.4 * rc; P[iSB] = lerp(-0.02, 0.2, e) - 0.15 * rc; P[iPB] = 0.03 + 0.1 * k; P[iHB] = lerp(-0.1, 0.12, e) - 0.1 * rc;
    P[iFLX] = -8 - 2 * e + 3 * rc; P[iFRX] = 7 + 5 * e - 4 * rc; P[iFLY] = 1.5 * e * (1 - rc);
    P[iSA] = lerp(1.78 + 0.1 * cl, -1.1, e) + 0.08 * bo + 1.5 * rc * rc; P[iSX] = lerp(8, 10, e) - 5 * rc; P[iSY] = lerp(-2.5 + 5 * sin(e * PI), -9, e) + 4 * rc; P[iSZ] = lerp(4, 2.5, e) + 4 * rc; P[iTR] = t < C.sw + 0.05 ? 1 : 0; P[iGL] = 1 - rc;
  },
  /* the plain cast: the hammer is thrust forward and up, light leaves its head */
  cast(h, t, P, m) {
    const u = ez(clamp(t / 0.14, 0, 1)), k = ez(clamp((t - 0.14) / 0.1, 0, 1)), rc = ez(clamp((t - 0.26) / 0.1, 0, 1)), q = k * (1 - rc);
    P[iYAW] = -0.85 - 0.2 * u * (1 - k) + 0.4 * q; P[iCB] = 0.03 - 0.1 * u * (1 - k) + 0.16 * q; P[iRY] = -1.2 * u + 0.8 * k; P[iRX] = 1.5 * q; P[iFLX] = -6.5; P[iFRX] = 5.5 + 2 * k;
    P[iSA] = 1.86 + 0.3 * u * (1 - k) - 1.5 * q; P[iSX] = 1.5 - 2 * u * (1 - k) + 7.5 * q; P[iSY] = -4 + 3.5 * q; P[iSZ] = 9.5; P[iGL] = k; P[iTR] = k > 0 && k < 1 ? 0.6 : 0;
  },
  /* the hammer throw (he is empty-handed from the first frame: the hammer is already a shot): an overhand cast and its follow-through */
  kast(h, t, P, m) {
    const w = ez(min(1, t / 0.07)), rc = ez(clamp((t - 0.2) / 0.16, 0, 1));
    P[iYAW] = -1.15 + 0.9 * w - 0.4 * rc; P[iCT] = -0.15 + 0.35 * w - 0.2 * rc; P[iCB] = -0.1 + 0.34 * w - 0.2 * rc; P[iSB] = 0.1 * w; P[iRY] = -2 * w + 1.5 * rc; P[iRX] = 2.5 * w - 1.5 * rc; P[iHB] = -0.1 + 0.1 * w;
    P[iFLX] = -8; P[iFLY] = 2 * w * (1 - rc); P[iFLP] = 0.4 * w * (1 - rc); P[iFRX] = 5 + 5 * w - 2.5 * rc;
    P[iSX] = -5 + 15.5 * w - 6 * rc; P[iSY] = 9 - 10 * w - 2 * rc; P[iSZ] = 9; P[iSA] = 2.3 - 2.4 * w;
    P[iHX] = 12.5 - 4 * w + 3 * rc; P[iHY] = -6 - w; P[iHW] = 0.9 + 0.3 * w;
  },
  /* consecration: he drops to a knee and drives the butt of the haft into the ground */
  vigd(h, t, P, m) {
    const w = ez(min(1, t / 0.07)), rc = ez(clamp((t - 0.28) / 0.08, 0, 1)), k = w * (1 - rc * 0.6), bo = t > 0.07 ? exp(-(t - 0.07) * 16) * cos((t - 0.07) * 34) : 0;
    P[iRY] = -7 * k + 1.5 * (1 - w) + 0.6 * bo; P[iCB] = 0.03 + 0.2 * k; P[iSB] = 0.04 + 0.08 * k; P[iHB] = 0.03 + 0.2 * k; P[iYAW] = -0.75; P[iFLX] = -8; P[iFLP] = 0.5 * k; P[iFRX] = 7;
    P[iSA] = 1.62; P[iSX] = 8 + 2 * w; P[iSY] = 8 - 19 * k; P[iSZ] = 7; P[iGL] = k; P[iHX] = 11; P[iHY] = -6 - 2 * k; P[iHW] = 1.15; P[iHZ] = -3;
  },
  /* Edsvärn: the shield slammed point-down into the ground, he braces behind it; a blocked hit rocks him */
  edsvarn(h, t, P, m) {
    const k = min(1, t / 0.07), e = 1 - (1 - k) ** 3, bo = t < 0.5 ? exp(-t * 16) * cos(t * 40) : 0, bl = h.blk > 0 ? clamp(h.blk / 0.3, 0, 1) : 0, br = sin(time * 2.1);
    P[iRY] = -3.6 * e + 0.5 * bo + 0.1 * br; P[iRX] = 2.5 * e - 1.6 * bl; P[iCB] = 0.03 + 0.26 * e - 0.1 * bl; P[iSB] = 0.04 + 0.1 * e; P[iPB] = 0.03 + 0.07 * e; P[iHB] = 0.03 - 0.2 * e; P[iYAW] = -0.85 + 0.25 * e; P[iCT] = 0.12 * e;
    P[iFRX] = 6 + 4.5 * e; P[iFLX] = -5.5 - 5 * e; P[iFLP] = 0.4 * e;
    P[iHX] = lerp(13.5, 20, e) - 1.8 * bl; P[iHY] = -7; P[iHZ] = 1.5 * e; P[iHW] = 0.95; P[iHP] = -0.1 + 0.1 * bl - 0.06 * bo; P[iHR] = 0; P[iPL] = e; P[iSG] = bl;
    P[iSX] = -9.5; P[iSY] = -5; P[iSZ] = 11.5; P[iSA] = 2.25 + 0.02 * br;
  },
  /* the hammer comes back into the waiting hand, head first: its weight takes the arm, swings down under the fist and up behind him onto the shoulder (never over the front of the helm); he rises on his toes to let it pass */
  catch(h, t, P, m) {
    const u = clamp(t / 0.22, 0, 1), k = 1 - ez(u), e2 = u * u * (3 - 2 * u), w = ez(clamp((u - 0.5) / 0.5, 0, 1)), q = ez(min(1, u / 0.5)), dn = sin(PI * u);
    m.hoK = 0; DEF.idle(h, time, P, m); const rc = time - (m.rchT || -9) < 0.4 && time >= (m.rchT || 0) ? 1 : 0, r0x = rc ? m.rchX : 13.5, r0y = rc ? m.rchY : 4.5, rcc = rc ? m.rchC * (1 - ez(min(1, u / 0.6))) : 0;   /* starts where the reaching hand met the hammer */
    P[iRY] -= 5 * rcc; P[iCB] += 0.3 * rcc; P[iSB] += 0.06 * rcc;
    P[iSX] = lerp(lerp(r0x, 11.5, q), P[iSX], w); P[iSY] = lerp(lerp(r0y, 7.6, q), P[iSY], w); P[iSZ] = lerp(11.5, P[iSZ], w) + 1.5 * dn; P[iSA] = lerp(0.3, -0.35, e2); P[iSBB] = 2.0 * ez(clamp((u - 0.25) / 0.75, 0, 1)); P[iSR] = 0;   /* then round the viewer's side at hip height (the sweep spelling: sb turns, sa stays low), never down through the ground or up over the helm */ P[iSY] -= 3.5 * dn * (1 - w);   /* caught head first out in front; its weight takes the arm down and the head sinks ahead of him (no swing round under the fist); the idle's cross-fade carries it on back to the hip */
    P[iCB] -= 0.1 * k - 0.1 * dn; P[iRX] -= 1.4 * k; P[iRY] -= 1.6 * dn;  P[iYAW] += 0.22 * k; P[iCT] -= 0.1 * k; P[iHB] -= 0.07 * k; P[iFRX] += 1.2 * k; P[iGL] = k;
  },
  /* the ultimate: the hammer is raised to the opened sky, held, and brought down with the great one (beats: ULT[1] in js/hero.js) */
  burst(h, t, P, m) {
    if (t < 0.35) { const u = ez(t / 0.35); P[iRY] = -3 * sin(u * PI) + 2 * u; P[iCB] = 0.03 - 0.12 * u; P[iHB] = 0.03 - 0.2 * u; P[iSA] = lerp(2.4, 1.57, u) + sin(t * 70) * 0.015; P[iSX] = 1.5 + 2 * u; P[iSY] = -4 + 12 * u; P[iSZ] = lerp(10, 8, u); P[iHY] = -6 - 3 * u; P[iGL] = u; P[iFLX] = -7; P[iFRX] = 7; return; }
    const s = t - 0.35, up = ez(clamp((t - 0.5) / 0.25, 0, 1)), dn = clamp((t - 1.3) / 0.12, 0, 1), de = 1 - (1 - dn) ** 2.2, rc = ez(clamp((t - 1.8) / 0.35, 0, 1)), s3 = t - 1.44, bo = s3 > 0 ? exp(-s3 * 12) * cos(s3 * 26) : 0, first = exp(-s * 12);
    P[iGR] = t > 0.5 ? 2 : 1; P[iHM] = t > 0.5 ? 1 : 0; P[iLG] = 8; P[iFLX] = -8; P[iFRX] = 8 + 2 * de;
    if (t <= 0.5) { P[iSA] = -1.5 + 0.1 * first * cos(s * 28); P[iSX] = 7; P[iSY] = -5 + 2 * first; P[iSZ] = 8; P[iRY] = -6; P[iCB] = 0.3; P[iHB] = 0.15; P[iGL] = 1; return; }   // the first slam: head on the ground before him
    P[iYAW] = -0.85 + 0.3 * up; P[iRY] = -6 + 8 * up - 9 * de + 5.5 * rc + bo; P[iCB] = 0.3 - 0.46 * up + 0.66 * de - 0.42 * rc; P[iSB] = 0.04 - 0.08 * up + 0.2 * de - 0.12 * rc; P[iHB] = 0.15 - 0.4 * up + 0.4 * de - 0.12 * rc; P[iRX] = 2.5 * de - 2 * rc;
    P[iSA] = -1.5 + 3.2 * up - 2.85 * de + 0.3 * rc + sin(t * 60) * 0.012 * up * (1 - dn) + 0.06 * bo; P[iSX] = 7 - up + 4 * de - 3 * rc; P[iSY] = -5 + 13.5 * up - 17 * de + 4 * rc; P[iSZ] = 8 - 7 * up + 1.5 * de; P[iTR] = dn > 0 && dn < 1 ? 1 : 0; P[iGL] = 1;
  }
};
const FRONT = mkPose({ yaw: -PI / 2, rx: 0, fLx: 0, fRx: 0, fLz: -1, fRz: 1, sx: -2, sy: -9, sz: 12, sa: 3.6, sb: -1.57, sr: 0, pT: 0, sT: 0, cT: 0, hT: 0, pB: 0.02, sB: 0.03, cB: 0.03, hB: 0.05, ry: -1.2, grip: 1, shx: 3, shy: -6, shz: 9, shyaw: 1.45, shp: -0.05, shr: 0 });
const BLEND = { hang: 0.14, idle: 0.14, run: 0.12, jump: 0.1, flip: 0.05, roll: 0.05, hurt: 0.04, dead: 0.05, cast: 0.06, kast: 0.03, vigd: 0.04, dash: 0.05, edsvarn: 0.05, catch: 0.04, heavySwing: 0.05, heavy: 0.1, burst: 0.1 };

/* which clip, and at what time */
function stateKey(h, m) {
  const st = h.st; m.ct = h.t || 0;
  if (st === 'idle' || st === 'run') { const hg = typeof GB !== 'undefined' && GB && GB.c && GB.c.hang; if (hg && typeof heroes !== 'undefined' && heroes[hg.i] === h) { m.ct = hg.t || 0; return 'hang'; }   /* hoisted in the giant's noose */ if (!h.onG) { if (h.flip > 0) { m.ct = 0.42 - h.flip; return 'flip'; } m.ct = clamp(h.vy / 480 + 0.5, 0, 1); return 'jump'; }
    if (h.edOn) { m.ct = h.edT || 0; return 'edsvarn'; } if (h.catch > 0) { m.ct = 0.22 - h.catch; return 'catch'; }
    if (st === 'run') { m.ct = (h.ph || 0) / TAU; return 'run'; } m.ct = time; return 'idle'; }
  if (st === 'atk') return 'atk' + (h.combo | 0);
  if (st === 'heavy') { if (h.rel != null && h.t >= h.rel) { m.ct = h.t - h.rel; return 'heavySwing'; } return 'heavy'; }
  if (st === 'cast') return h.ck === 'kast' ? 'kast' : h.ck === 'vigd' ? 'vigd' : 'cast';
  if (st === 'skill') return 'idle';
  return DEF[st] ? st : 'idle';
}
function pickClip(h, key) {
  if (typeof win.P3D_PICK === 'function') { let n = null; try { n = win.P3D_PICK(h, key); } catch (e) { } if (n && CLIPS[n]) return CLIPS[n]; }
  const v = h.atkVar, d = h.atkDir; if (v != null && v !== '' && d != null && CLIPS[key + '_' + v + '_' + d]) return CLIPS[key + '_' + v + '_' + d]; if (d != null && CLIPS[key + '_' + d]) return CLIPS[key + '_' + d]; if (v != null && v !== '' && CLIPS[key + '_' + v]) return CLIPS[key + '_' + v];
  if (key === 'heavySwing' && CLIPS[key + '_h' + (h.cl | 0)]) return CLIPS[key + '_h' + (h.cl | 0)];
  return CLIPS[key] || null;
}
/* the pose for this frame: clip (registered or default), turn, cross-fade, the hammer's weight. Returns the facing to draw with. */
function poseOf(h, m, dtd) {
  const T = m.T, P = m.P, st = h.st, free = st === 'idle' || st === 'run'; let F = h.face || 1;
  const wIn = h.wIn > 0 ? h.wIn / 0.5 : 0, formOn = h.wrath > 0 || h.rad > 0; m.wb = formOn ? 1 - wIn : 0; m.wOut = h.wOut > 0 ? min(1, h.wOut / 0.9) : 0;
  const key = stateKey(h, m), clip = pickClip(h, key); T.set(GUARD); m.dsOn = 0;
  if (clip) { let ct = m.ct; if (key === 'run' || key === 'jump') ct *= clip.dur || 1; try { evalClip(clip, ct, T, h); if (clip.events && key === m.key) for (const e of clip.events) if (e.t > m.evT && e.t <= ct && e.fn) e.fn(h); } catch (e) { if (!clip._err) { clip._err = 1; console.error('p3d clip ' + key + ':', e); } T.set(GUARD); } m.evT = key === m.key ? ct : -1; }
  else (key.startsWith('atk') ? DEF.atk : DEF[key] || DEF.idle)(h, m.ct, T, m);
  if (free && h.onG) { const fwd = clamp(h.vx * h.face / 130, -1, 1); // landing squash, skid, a hard stop
    if (h.land > 0) { const u = h.land / 0.24, q = u > 0.7 ? (1 - u) / 0.3 : u / 0.7, sq = q * q * (3 - 2 * q); T[iRY] -= 6.5 * sq; T[iCB] += 0.2 * sq; T[iSB] += 0.1 * sq; T[iFLX] -= 3 * sq; T[iFRX] += 3 * sq; T[iSY] -= 2 * sq; T[iSA] -= 0.25 * sq; T[iHB] += 0.15 * sq; T[iHY] -= 2.5 * sq; T[iHP] += 0.12 * sq; }
    const sk = max(h.skid > 0 ? ez(min(1, h.skid / 0.12)) : 0, fwd < -0.2 ? min(1, -fwd * 1.6) : 0); if (sk > 0 && !h.edOn) { T[iCB] -= 0.28 * sk; T[iSB] -= 0.1 * sk; T[iRY] -= 2.5 * sk; T[iFRX] = lerp(T[iFRX], 9, sk); T[iFRY] *= 1 - sk; T[iFLX] = lerp(T[iFLX], -3, sk); T[iFLY] *= 1 - sk; T[iRX] -= 1.5 * sk; } }
  // the turn: through the front, so the mirror flips where the figure is nearly symmetrical
  if (m.pf && m.pf !== h.face && free && h.onG) m.turn = 0.18; m.pf = h.face; if (!free || !h.onG) m.turn = 0; else if (m.turn > 0) m.turn -= dtd;
  if (m.turn > 0) { const u = 1 - m.turn / 0.18, w = sin(u * PI); if (u < 0.5) F = -F; const k = w * w * (3 - 2 * w); for (let j = 0; j < NCH; j++) T[j] += (FRONT[j] - T[j]) * k; T[iGR] = 1; T[iPL] = 0; }
  // cross-fade from the pose that was on screen when the clip changed
  if (m.fresh) { P.set(T); m.key = key; m.bt = 1; m.sa = T[iSA]; m.sb = T[iSBB]; m.sav = m.sbv = 0; m.lw = T[iGR] >= 2 ? 1 : 0; }
  else { if (key !== m.key) { if (key === 'idle' && m.key && (m.key.slice(0, 3) === 'atk' || m.key.slice(0, 5) === 'heavy' || m.key === 'burst' || m.key === 'cast' || m.key === 'kast' || m.key === 'vigd')) m.stl = 1; m.Qp.set(P); m.Qp[iSA] = m.sa; m.Qp[iSBB] = m.sb; { const pk = m.key; m.key = key; m.bt = 0; m.bd = pk === 'catch' && key === 'idle' ? 0.2 : BLEND[key] || 0.07; }
      /* the same hammer direction can be written two ways (in its swing plane, or as a sweep round him): fade from the one that is nearer to the new clip's */
      { const Q = m.Qp, d1 = 2 * abs(wrapPI(T[iSA] - Q[iSA])) + abs(wrapPI(T[iSBB] - Q[iSBB])), d2 = 2 * abs(wrapPI(T[iSA] - PI + Q[iSA])) + abs(wrapPI(T[iSBB] - Q[iSBB] - PI)); if (d2 < d1 - 0.2) { Q[iSA] = PI - Q[iSA]; Q[iSBB] += PI; Q[iSR] += PI; m.sa = PI - m.sa; m.sb += PI; m.sav = -m.sav; } } }
    if (m.bt < 1) { m.bt = min(1, m.bt + dtd / m.bd); const u = ez(m.bt), Qp = m.Qp; for (let j = 0; j < NCH; j++) { let d = T[j] - Qp[j]; if (j === iYAW || j === iTI || j === iSBB || j === iSR || j === iSA || j === iHW) d = wrapPI(d); P[j] = Qp[j] + d * u; } P[iGR] = u < 0.5 ? Qp[iGR] : T[iGR]; P[iTR] = T[iTR]; P[iGL] = T[iGL]; }
    else P.set(T); }
  // the hammer's weight: its angles chase their targets on a spring (stiff in a strike, slow and heavy when carried)
  { const hot = st === 'atk' || st === 'heavy' || st === 'burst' || st === 'roll' || st === 'cast' || m.turn > 0 || (free && !h.onG && h.flip > 0), om = hot ? 85 : 24, zt = hot ? 0.9 : 0.42; let n = max(1, ceil(dtd / 0.006)); const sd = dtd / n;
    if (dtd > 0) for (let q = 0; q < n; q++) { m.sav += (om * om * wrapPI(P[iSA] - m.sa) - 2 * zt * om * m.sav) * sd; m.sa += m.sav * sd; m.sbv += (om * om * wrapPI(P[iSBB] - m.sb) - 2 * zt * om * m.sbv) * sd; m.sb += m.sbv * sd; }
    if (!(m.sa === m.sa && m.sb === m.sb && abs(m.sav) < 1e4 && abs(m.sbv) < 1e4)) { m.sa = P[iSA]; m.sb = P[iSBB]; m.sav = m.sbv = 0; } }
  if (m.stl > 0) { m.stl -= dtd / 0.55; if (key !== 'idle') m.stl = 0; if (m.stl > 0) { const k = m.stl * m.stl, w = (1 - m.stl) * 8.5; P[iRY] -= 1.5 * k * sin(w); P[iCB] += 0.05 * k * sin(w + 0.5); P[iHB] -= 0.04 * k * sin(w + 1.1); P[iSY] -= 0.9 * k * sin(w - 0.6); } }
  return F;
}
/* ───────────── detail patterns of this figure (see the shading pass) ───────────── */
const PA_CUIR = defPat(1, 13, 5.3, 2.8, 8), PA_PL = defPat(2, 1, 3, 3, 0), PA_RIV = defPat(3, 1, 3.4, 2.6, 8), PA_TRIM = defPat(4, 1, 3.2, 4.2, 3), PA_PLF = defPat(5, 1, 3, 5, 72), PA_TRIMF = defPat(6, 1, 3.4, 6.5, 66), PA_FLU = defPat(7, 1, 2.8, 8, 72),
  PA_HEAD = defPat(8, 8, 4.9, 7.6, 0), PA_HELM = defPat(9, 11, 2.75, 2.1, 0), PA_SHF = defPat(10, 2), PA_SHB = defPat(11, 3), PA_CAPE = defPat(12, 4), PA_TAB = defPat(13, 5, 1, 11.2), PA_MAIL = defPat(14, 6, 1, 1), PA_LEA = defPat(15, 7, 3, 1.5),
  PA_HAFT = defPat(16, 9, 1.6, HC + 2.2), PA_PLU = defPat(17, 10), PA_GRIP = defPat(18, 12, 1, 1), PA_PAUL = defPat(19, 1, 5.0, 3.0, 8), PA_TAS = defPat(20, 1, 6, 4.8, 2), PA_MAILF = defPat(21, 6, 3, 2.4), PA_KNEE = defPat(22, 1, 2.4, 2.4, 8), PA_SAB = defPat(23, 1, 2, 3, 64), PA_GRV = defPat(24, 1, 4, 5, 72);
const ST_HD = [-HHL, 4.7, -10.6, 6.3, -8.0, 6.3, -7.5, 5.3, -4.3, 5.3, -3.8, HHR, 3.8, HHR, 4.3, 5.2, 6.6, 4.7, 7.1, 5.4, 8.0, 5.4, 14.0, 0.3], M_HD = [11, 8, 22, 10, 22, 2, 22, 10, 22, 8, 11];
const rnd01 = m => { m.seed = (m.seed * 16807) % 2147483647; return m.seed / 2147483647; };

/* ───────────── cloth: the cape (a 7 x 9 sheet), in world space ─────────────
   It hangs by gravity from the shoulders. Three rules keep it a cloak and not a flag: every span stays inside a cone about straight down (narrow at the collar, wider at the hem),
   every point stays behind the plane of the back (a little further out toward the hem, so it flares), and it follows most of the body's own travel so a rush or a fall cannot leave it behind.
   It is drawn finer than it is simulated, with three folds pressed into it that deepen toward the hem, and a rolled edge so it is never a hairline when seen edge-on. */
const PIN = new Float32Array(CLW * 3), TPIN = new Float32Array(3), COL = new Float32Array(16), CFD = new Float32Array(6), CLV = 6.1 * 6 / (CLR - 1), CKU = 4 / (CLW - 1), CKV = 6 / (CLR - 1);
const DR = new Float32Array(CLR * 3), LIMC = new Float32Array(CLR), LIMS = new Float32Array(CLR); for (let r = 0; r < CLR; r++) { const a = (26 + 30 * r / (CLR - 1)) * PI / 180; LIMC[r] = cos(a); LIMS[r] = sin(a); }
function toWorld(h, o, k) { o[k] = h.x + TX / S - GOX; o[k + 1] = h.y + TY / S - GOY; o[k + 2] = TZ / S; }
function collide(p, i, ax, ay, az, bx, by, bz, R) { const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz || 1; let t = ((p[i] - ax) * dx + (p[i + 1] - ay) * dy + (p[i + 2] - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = p[i] - ax - dx * t, qy = p[i + 1] - ay - dy * t, qz = p[i + 2] - az - dz * t, d = sqrt(qx * qx + qy * qy + qz * qz); if (d < R && d > 1e-4) { const k = (R - d) / d; p[i] += qx * k; p[i + 1] += qy * k; p[i + 2] += qz * k; } }
function simCloth(h, m, dt, F) {
  const c = m.cl, cp = m.clp, floorY = (h.onG ? h.y : (typeof GY === 'number' ? GY : h.y + 400)) - 0.6;
  // which way it hangs (straight down; with the body only when he is upside down) and which way is behind him
  let Dx, Dy, Dz, Bx, By, Bz, okB; { const w = sst(-0.35, 0.25, CFD[1]);
    for (let r = 1; r < CLR; r++) { const wr = w + (1 - w) * min(1, (r - 1) / 4), x = CFD[0] * (1 - wr), y = CFD[1] * (1 - wr) + wr, z = CFD[2] * (1 - wr), l = sqrt(x * x + y * y + z * z) || 1; DR[r * 3] = x / l; DR[r * 3 + 1] = y / l; DR[r * 3 + 2] = z / l; }   // upside down, only the collar goes with the body: the rest still falls
 Dx = CFD[0] * (1 - w); Dy = CFD[1] * (1 - w) + w; Dz = CFD[2] * (1 - w); let l = sqrt(Dx * Dx + Dy * Dy + Dz * Dz) || 1; Dx /= l; Dy /= l; Dz /= l;
    const d = CFD[3] * Dx + CFD[4] * Dy + CFD[5] * Dz; Bx = CFD[3] - Dx * d; By = CFD[4] - Dy * d; Bz = CFD[5] - Dz * d; l = sqrt(Bx * Bx + By * By + Bz * Bz); okB = l > 0.4; if (okB) { Bx /= l; By /= l; Bz /= l; } }
  const mid = ((CLW - 1) >> 1) * 3, qx = PIN[mid], qy = PIN[mid + 1], qz = PIN[mid + 2];
  if (!m.simOk) { for (let r = 0; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, a = r * CLV * 0.97, b = okB ? r * 1.0 : 0; c[i] = cp[i] = PIN[j * 3] + Dx * a + Bx * b; c[i + 1] = cp[i + 1] = min(floorY, PIN[j * 3 + 1] + Dy * a + By * b); c[i + 2] = cp[i + 2] = PIN[j * 3 + 2] + Dz * a + Bz * b; } m.simOk = true; m.cqx = qx; m.cqy = qy; m.cqz = qz; }
  const n = clamp(round(dt * 110), 0, 5); if (!n) { for (let j = 0; j < CLW * 3; j++) c[j] = PIN[j]; return; }
  // the sheet goes with most of the body's own travel
  { const ex = (qx - m.cqx) * 0.62, ey = (qy - m.cqy) * 0.62, ezz = (qz - m.cqz) * 0.62; m.cqx = qx; m.cqy = qy; m.cqz = qz; if (ex * ex + ey * ey + ezz * ezz < 900) for (let i = CLW * 3; i < CLN * 3; i += 3) { c[i] += ex; c[i + 1] += ey; c[i + 2] += ezz; cp[i] += ex; cp[i + 1] += ey; cp[i + 2] += ezz; } }
  const sd = dt / n, sp = min(1, abs(h.vx) / 130), g2 = 560 * sd * sd;
  for (let q = 0; q < n; q++) {
    for (let r = 1; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, fl = r / (CLR - 1), ph = time * (4 + sp * 5) - r * 0.9 + j * 0.7;
      const ax = (sin(ph) * (8 + 50 * sp) - F * (30 + 120 * sp)) * fl, az = cos(ph * 0.77 + j * 1.3) * (10 + 30 * sp) * fl, x = c[i], y = c[i + 1], z = c[i + 2];
      c[i] = x + (x - cp[i]) * 0.94 + ax * sd * sd; c[i + 1] = y + (y - cp[i + 1]) * 0.94 + g2; c[i + 2] = z + (z - cp[i + 2]) * 0.93 + az * sd * sd; cp[i] = x; cp[i + 1] = y; cp[i + 2] = z; }
    for (let it = 0; it < 3; it++) {
      for (let j = 0; j < CLW * 3; j++) c[j] = PIN[j];
      for (let r = 1; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, u = i - CLW * 3; let dx = c[i] - c[u], dy = c[i + 1] - c[u + 1], dz = c[i + 2] - c[u + 2]; const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, k = (d - CLV) / d * (r === 1 ? 1 : 0.5); c[i] -= dx * k; c[i + 1] -= dy * k; c[i + 2] -= dz * k; if (r > 1) { c[u] += dx * k; c[u + 1] += dy * k; c[u + 2] += dz * k; } }
      for (let r = 1; r < CLR; r++) { const Lmx = (6.0 + r * 0.45) * CKU, Lmn = 4.0 * CKU; for (let j = 0; j < CLW - 1; j++) { const i = (r * CLW + j) * 3, u = i + 3; const dx = c[u] - c[i], dy = c[u + 1] - c[i + 1], dz = c[u + 2] - c[i + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, L = d > Lmx ? Lmx : d < Lmn ? Lmn : d; if (L !== d) { const k = (d - L) / d * 0.5; c[i] += dx * k; c[i + 1] += dy * k; c[i + 2] += dz * k; c[u] -= dx * k; c[u + 1] -= dy * k; c[u + 2] -= dz * k; } } }
      if (it === 2) for (let r = 1; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, u = i - CLW * 3;
        collide(c, i, COL[0], COL[1], COL[2], COL[3], COL[4], COL[5], 8.0); collide(c, i, COL[0], COL[1], COL[2], COL[6], COL[7], COL[8], 6.6); collide(c, i, COL[9], COL[10], COL[11], COL[9], COL[10], COL[11], 5.8);
        if (okB) { const b = (c[i] - PIN[j * 3]) * Bx + (c[i + 1] - PIN[j * 3 + 1]) * By + (c[i + 2] - PIN[j * 3 + 2]) * Bz - (r * 1.0 - 0.4); if (b < 0) { c[i] -= Bx * b; c[i + 1] -= By * b; c[i + 2] -= Bz * b; } }   // behind the back
        let vx = c[i] - c[u], vy = c[i + 1] - c[u + 1], vz = c[i + 2] - c[u + 2]; const Dx = DR[r * 3], Dy = DR[r * 3 + 1], Dz = DR[r * 3 + 2], L = sqrt(vx * vx + vy * vy + vz * vz) || 1e-4, a = vx * Dx + vy * Dy + vz * Dz;                                                                // inside the cone
        if (a < LIMC[r] * L) { let px = vx - Dx * a, py = vy - Dy * a, pz = vz - Dz * a; const pl = sqrt(px * px + py * py + pz * pz); if (pl < 1e-4) { px = okB ? Bx : 1; py = okB ? By : 0; pz = okB ? Bz : 0; } else { px /= pl; py /= pl; pz /= pl; } const ca = LIMC[r] * L, sa2 = LIMS[r] * L; c[i] = c[u] + Dx * ca + px * sa2; c[i + 1] = c[u + 1] + Dy * ca + py * sa2; c[i + 2] = c[u + 2] + Dz * ca + pz * sa2; }
        if (c[i + 1] > floorY) { c[i + 1] = floorY; c[i] = cp[i] + (c[i] - cp[i]) * 0.5; }
        { const wx = c[i] - c[u], wy = c[i + 1] - c[u + 1], wz = c[i + 2] - c[u + 2], d = sqrt(wx * wx + wy * wy + wz * wz), mx = CLV * 1.1; if (d > mx) { const k = mx / d; c[i] = c[u] + wx * k; c[i + 1] = c[u + 1] + wy * k; c[i + 2] = c[u + 2] + wz * k; } } } } }   // cloth does not stretch: whatever pulled it, a span is never longer than it was cut
  for (let i = 0; i < CLN * 3; i++) if (!(c[i] === c[i]) || abs(c[i] - (i % 3 === 0 ? h.x : i % 3 === 1 ? h.y : 0)) > 400) { m.simOk = false; break; }
}
const NCF = (CLW - 1) * 2 + 1, CNV = new Float32Array(CLN * 3), CB = new Float32Array(CLN * 3), FB = new Float32Array(NCF * CLR * 3), FN = new Float32Array(NCF * CLR * 3), CKF = 4 / (NCF - 1), FOLD = new Float32Array(NCF), FAMP = new Float32Array(CLR);
for (let q = 0; q < NCF; q++) FOLD[q] = sin(q * TAU / 4 + 0.4); for (let r = 0; r < CLR; r++) FAMP[r] = 0.3 + 2.3 * (r / (CLR - 1)) ** 1.3;
function cTri(a, b, d) { const ia = a / 3, ib = b / 3, id = d / 3; U0 = (ia % NCF) * CKF; V0 = ((ia / NCF) | 0) * CKV; U1 = (ib % NCF) * CKF; V1 = ((ib / NCF) | 0) * CKV; U2 = (id % NCF) * CKF; V2 = ((id / NCF) | 0) * CKV;
  TN[0] = FN[a]; TN[1] = FN[a + 1]; TN[2] = FN[a + 2]; TN[3] = FN[b]; TN[4] = FN[b + 1]; TN[5] = FN[b + 2]; TN[6] = FN[d]; TN[7] = FN[d + 1]; TN[8] = FN[d + 2]; rTri(FB[a], FB[a + 1], FB[a + 2], FB[b], FB[b + 1], FB[b + 2], FB[d], FB[d + 1], FB[d + 2], 6, 1, 7); }
function drawCloth(h, m) {
  const c = m.cl, ox = (GOX - h.x) * S, oy = (GOY - h.y) * S;
  for (let i = 0; i < CLN; i++) { CB[i * 3] = c[i * 3] * S + ox; CB[i * 3 + 1] = c[i * 3 + 1] * S + oy; CB[i * 3 + 2] = c[i * 3 + 2] * S; }
  for (let r = 0; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, l = (r * CLW + max(0, j - 1)) * 3, rt = (r * CLW + min(CLW - 1, j + 1)) * 3, u = (max(0, r - 1) * CLW + j) * 3, d = (min(CLR - 1, r + 1) * CLW + j) * 3;
    const ax = CB[rt] - CB[l], ay = CB[rt + 1] - CB[l + 1], az = CB[rt + 2] - CB[l + 2], bx = CB[d] - CB[u], by = CB[d + 1] - CB[u + 1], bz = CB[d + 2] - CB[u + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const k = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); CNV[i] = nx * k; CNV[i + 1] = ny * k; CNV[i + 2] = nz * k; }
  // the finer sheet: every second column lies between two of the simulation's, and the folds are pressed in along the sheet's own normal
  for (let r = 0; r < CLR; r++) for (let q = 0; q < NCF; q++) { const o = (r * NCF + q) * 3, a = (r * CLW + (q >> 1)) * 3, b = q & 1 ? a + 3 : a, am = FOLD[q] * FAMP[r] * S * 0.5;
    FB[o] = (CB[a] + CB[b]) * 0.5 + (CNV[a] + CNV[b]) * am; FB[o + 1] = (CB[a + 1] + CB[b + 1]) * 0.5 + (CNV[a + 1] + CNV[b + 1]) * am; FB[o + 2] = (CB[a + 2] + CB[b + 2]) * 0.5 + (CNV[a + 2] + CNV[b + 2]) * am; }
  for (let r = 0; r < CLR; r++) for (let q = 0; q < NCF; q++) { const i = (r * NCF + q) * 3, l = (r * NCF + max(0, q - 1)) * 3, rt = (r * NCF + min(NCF - 1, q + 1)) * 3, u = (max(0, r - 1) * NCF + q) * 3, d = (min(CLR - 1, r + 1) * NCF + q) * 3;
    const ax = FB[rt] - FB[l], ay = FB[rt + 1] - FB[l + 1], az = FB[rt + 2] - FB[l + 2], bx = FB[d] - FB[u], by = FB[d + 1] - FB[u + 1], bz = FB[d + 2] - FB[u + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const k = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); FN[i] = nx * k; FN[i + 1] = ny * k; FN[i + 2] = nz * k; }
  PAT = PA_CAPE;
  for (let r = 0; r < CLR - 1; r++) for (let q = 0; q < NCF - 1; q++) { const a = (r * NCF + q) * 3, b = a + 3, d = a + NCF * 3, e = d + 3; cTri(a, b, e); cTri(a, e, d); }
  // a rolled edge down both sides and along the hem
  PAT = 0; const er = 0.62 * S;
  for (let r = 0; r < CLR - 1; r++) { let a = r * NCF * 3, d = a + NCF * 3; rSeg(FB[a], FB[a + 1], FB[a + 2], er, FB[d], FB[d + 1], FB[d + 2], er, 6); a += (NCF - 1) * 3; d += (NCF - 1) * 3; rSeg(FB[a], FB[a + 1], FB[a + 2], er, FB[d], FB[d + 1], FB[d + 2], er, 6); }
  for (let q = 0; q < NCF - 1; q++) { const a = ((CLR - 1) * NCF + q) * 3; rSeg(FB[a], FB[a + 1], FB[a + 2], er, FB[a + 3], FB[a + 4], FB[a + 5], er, 6); }
}
/* helpers of the body pass, kept out of the per-frame path */
const FIN_AR = [-1.75, -0.8, 0.25, 1.25, 2.1], ST_RING = [13.0, 1.35, 13.5, 1.75, 14.3, 1.75, 14.8, 1.3];
const tasA = (kn, hp) => { const lx = (J[kn] - J[hp]) * Mp[0] + (J[kn + 1] - J[hp + 1]) * Mp[3] + (J[kn + 2] - J[hp + 2]) * Mp[6], ly = (J[kn] - J[hp]) * Mp[1] + (J[kn + 1] - J[hp + 1]) * Mp[4] + (J[kn + 2] - J[hp + 2]) * Mp[7]; return clamp(atan2(lx, -ly), -0.2, 1.5) * 0.8 + 0.12; };
const shEdge = (a, b) => { const a3 = a * 3, b3 = b * 3; rTri(QF[a3], QF[a3 + 1], QF[a3 + 2], QF[b3], QF[b3 + 1], QF[b3 + 2], Q[b3], Q[b3 + 1], Q[b3 + 2], 22, 0, 22); rTri(QF[a3], QF[a3 + 1], QF[a3 + 2], Q[b3], Q[b3 + 1], Q[b3 + 2], Q[a3], Q[a3 + 1], Q[a3 + 2], 22, 0, 22); };

/* ───────────── the figure: solve the skeleton from the pose, then lay every volume into the buffer ───────────── */
const BWV = [0, 0, 0, 0, 0, 0], QF = new Float64Array(90), SC = new Float64Array(12);
function qp(k, mx, b, x, y, z, u, v) { tv(J[b] + mx[0] * x + mx[1] * y + mx[2] * z, J[b + 1] + mx[3] * x + mx[4] * y + mx[5] * z, J[b + 2] + mx[6] * x + mx[7] * y + mx[8] * z); Q[k * 3] = TX; Q[k * 3 + 1] = TY; Q[k * 3 + 2] = TZ; QU[k] = u; QV[k] = v; }
function figure(h, m, P, F, dtd) {
  const tilt = P[iTI], flat = h.onG && abs(wrapPI(tilt)) < 0.05, hamOut0 = !!h.hamOut && !(h.catch > 0), dsw = m.dsOn ? m.dsw : null, hamOut = hamOut0 || !!dsw; setView(F, tilt, P[iPVX], P[iPVY]);
  // torso chain
  J[jP] = P[iRX]; J[jP + 1] = HIP + P[iRY]; J[jP + 2] = P[I.rz];
  rotBTS(Mp, P[iPB], P[iYAW] + P[iPT], P[iPS]); rotBTS(Mr, P[iSB], P[iST], P[I.sS]); mmul(Msp, Mp, Mr); rotBTS(Mr, P[iCB], P[iCT], P[iCS]); mmul(Mc, Msp, Mr); rotBTS(Mr, P[iHB], P[iHT], P[I.hS]); mmul(Mh, Mc, Mr);
  jset(jS, Mp, jP, 0, 2.2, 0); jset(jC, Msp, jS, 0, 4.8, 0); jset(jN, Mc, jC, 0.4, 7.9, 0); jset(jH, Mh, jN, 0.6, 3.7, 0);
  jset(jSR, Mc, jC, 0, 6.0, SHZ); jset(jSL, Mc, jC, 0, 6.0, -SHZ); jset(jHR, Mp, jP, 0, -0.8, HIPZ); jset(jHL, Mp, jP, 0, -0.8, -HIPZ);
  // legs
  J[jAR] = P[iFRX]; J[jAR + 1] = 2.4 + max(0, P[iFRY]); J[jAR + 2] = FTZ + P[I.fRz]; J[jAL] = P[iFLX]; J[jAL + 1] = 2.4 + max(0, P[iFLY]); J[jAL + 2] = -FTZ + P[I.fLz];
  ik2(jHR, jAR, jKR, LT, LS, 1, 0.12, 0.3); ik2(jHL, jAL, jKL, LT, LS, 1, 0.12, -0.3);
  // what the hammer and the shield must stay out of: chest, belly, pelvis, head, both pauldrons, both thighs (as balls)
  { const S4 = (i, mx, b, x, y, z, r) => { SPH[i * 4] = J[b] + mx[0] * x + mx[1] * y + mx[2] * z; SPH[i * 4 + 1] = J[b + 1] + mx[3] * x + mx[4] * y + mx[5] * z; SPH[i * 4 + 2] = J[b + 2] + mx[6] * x + mx[7] * y + mx[8] * z; SPH[i * 4 + 3] = r; };
    S4(0, Mc, jC, 0.5, 3.6, 0, 9.3); S4(1, Msp, jS, 0, 2, 0, 7.0); S4(2, Mp, jP, 0, 0.3, 0, 7.4); S4(3, Mh, jH, 0, 0.6, 0, 6.2); S4(4, Mc, jSR, 0, 1.4, 1.2, 8.0); S4(5, Mc, jSL, 0, 1.4, -1.2, 8.0);
    SPH[24] = (J[jHR] + J[jKR]) * 0.5; SPH[25] = (J[jHR + 1] + J[jKR + 1]) * 0.5; SPH[26] = (J[jHR + 2] + J[jKR + 2]) * 0.5; SPH[27] = 5.2; SPH[28] = (J[jHL] + J[jKL]) * 0.5; SPH[29] = (J[jHL + 1] + J[jKL + 1]) * 0.5; SPH[30] = (J[jHL + 2] + J[jKL + 2]) * 0.5; SPH[31] = 5.2; }
  // hammer frame: D along the haft toward the head, W the head's long axis (the striking face is on -W, the pick on +W), Nn across
  let sa = m.sa, sb = m.sb; const sr = P[iSR], grip = P[iGR]; let dx = 0, dy = 0, dz = 0;
  const frame = () => { const ca = cos(sa), sn = sin(sa), cb = cos(sb), sbn = sin(sb), cr = cos(sr), srn = sin(sr); dx = ca * cb; dy = sn; dz = ca * sbn; const w0x = -sn * cb, w0y = ca, w0z = -sn * sbn, n0x = -sbn, n0z = cb;
    J[jD] = dx; J[jD + 1] = dy; J[jD + 2] = dz; J[jW] = w0x * cr + n0x * srn; J[jW + 1] = w0y * cr; J[jW + 2] = w0z * cr + n0z * srn; J[jNn] = n0x * cr - w0x * srn; J[jNn + 1] = -w0y * srn; J[jNn + 2] = n0z * cr - w0z * srn; };
  frame();
  // sample points: the haft (8), then the head: centre and both ends
  const pen = (apply) => { let worst = 0, wdz = 0, cnt = 0; for (let q = 0; q < 11; q++) { let t = HC, u = 0, cl = 1.5, rr = 0; if (q < 8) t = -8 + q * 4.2; else { u = (q - 9) * 7.6; rr = 5.8; cl = 0.9; }
      const px = J[jO] + dx * t + J[jW] * u, py = J[jO + 1] + dy * t + J[jW + 1] * u, pz = J[jO + 2] + dz * t + J[jW + 2] * u;
      for (let s = 0; s < 8; s++) { if (q < 3 && s === 4 || !apply && q < 5 && s !== 3) continue; const ex = px - SPH[s * 4], ey = py - SPH[s * 4 + 1], ezz = pz - SPH[s * 4 + 2], R = SPH[s * 4 + 3] + rr + (apply ? cl : -0.9), d2 = ex * ex + ey * ey + ezz * ezz; if (d2 >= R * R) continue; cnt++; const need = sqrt(R * R - ex * ex - ey * ey) - abs(ezz) + 0.05; if (need > worst) { worst = need; wdz = ezz >= -2 ? need : -need; } } }
    if (apply && worst > 0) J[jO + 2] += wdz; return cnt; };
  m.gripE = 0; m.gripL = 0;
  J[jO] = J[jC] + P[iSX]; J[jO + 1] = J[jC + 1] + P[iSY]; J[jO + 2] = J[jC + 2] + P[iSZ];
  if (!hamOut) for (let it = 0; it < 4; it++) { if (!pen(true)) break; }
  /* seen from the side: no hand and no haft in front of the face, and the right fist clear of its own pauldron (pushed in the picture plane) */
  const seen = (apply) => { let cnt = 0; if (abs(wrapPI(tilt)) > 0.5) return 0; const lgq = P[iLG], fx = SPH[12] + Mh[0] * 2, fy = SPH[13] + Mh[3] * 2 - 1.2;
    for (let q = 0; q < 8; q++) { const t = q === 0 ? 0 : q === 1 ? lgq : (q - 1) * 4.4, hand = q === 0 || (q === 1 && grip >= 2), R = (hand ? 10.2 : 7.6) - (apply ? 0 : 2.6);
      const px = J[jO] + dx * t, py = J[jO + 1] + dy * t, pz = J[jO + 2] + dz * t; if (pz < SPH[14] - 3) continue; let ex = px - fx, ey = py - fy; const d = sqrt(ex * ex + ey * ey); if (d >= R) continue; cnt++;
      if (apply) { if (d < 0.5) { ex = -0.4; ey = 0.9; } else { ex /= d; ey /= d; } ex -= 0.35; ey += 0.5; const l = sqrt(ex * ex + ey * ey) || 1; J[jO] += ex / l * (R - d + 0.2); J[jO + 1] += ey / l * (R - d + 0.2); } }
    if (apply) { const ex = J[jO] - SPH[16], ey = J[jO + 1] - SPH[17], d = sqrt(ex * ex + ey * ey), R = 11.8; if (d < R && J[jO + 2] < SPH[18] + 7.5) { const k = (R - d) / (d || 1); J[jO] += (d ? ex : 0.6) * k; J[jO + 1] += (d ? ey : -0.8) * k; } }
    return cnt; };
  { const lg = P[iLG]; for (let it = 0; it < 3; it++) { if (!hamOut) seen(true);   // both hands must reach: the hammer gives way toward the shoulder that cannot
      if (grip >= 2 && !hamOut) { const ex = J[jO] + dx * lg - J[jSL], ey = J[jO + 1] + dy * lg - J[jSL + 1], ezz = J[jO + 2] + dz * lg - J[jSL + 2], d = sqrt(ex * ex + ey * ey + ezz * ezz); if (d > RCH) { const k = min(d - RCH, 9) / d; J[jO] -= ex * k; J[jO + 1] -= ey * k; J[jO + 2] -= ezz * k; } }
      const ex = J[jO] - J[jSR], ey = J[jO + 1] - J[jSR + 1], ezz = J[jO + 2] - J[jSR + 2], d = sqrt(ex * ex + ey * ey + ezz * ezz); if (d > RCH) { const k = RCH / d; J[jO] = J[jSR] + ex * k; J[jO + 1] = J[jSR + 1] + ey * k; J[jO + 2] = J[jSR + 2] + ezz * k; } } }
  if (!hamOut && seen(true)) { const ex = J[jO] - J[jSR], ey = J[jO + 1] - J[jSR + 1], ezz = J[jO + 2] - J[jSR + 2], d = sqrt(ex * ex + ey * ey + ezz * ezz); if (d > RCH + 1) { const k = (RCH + 1) / d; J[jO] = J[jSR] + ex * k; J[jO + 1] = J[jSR + 1] + ey * k; J[jO + 2] = J[jSR + 2] + ezz * k; } }
  /* what the guards moved the hand by is eased in over a few frames, so a guard never makes the hand jump */
  { const rx0 = J[jC] + P[iSX], ry0 = J[jC + 1] + P[iSY], rz0 = J[jC + 2] + P[iSZ], gx0 = J[jO] - rx0, gy0 = J[jO + 1] - ry0, gz0 = J[jO + 2] - rz0, G = m.gd || (m.gd = [0, 0, 0]), k = m.fresh || dtd <= 0 ? 1 : 1 - Math.exp(-dtd / 0.045);
    G[0] += (gx0 - G[0]) * k; G[1] += (gy0 - G[1]) * k; G[2] += (gz0 - G[2]) * k; J[jO] = rx0 + G[0]; J[jO + 1] = ry0 + G[1]; J[jO + 2] = rz0 + G[2]; }
  // the head rests on the ground, it does not sink into it: the haft's angle gives way first, then the hand
  let low = 99;
  if (!hamOut) { const lowOf = () => { const wy = J[jW + 1], cy = J[jO + 1] + dy * HC; return min(cy - abs(wy) * 12.3 - 6.0 * sqrt(max(0, 1 - wy * wy)), J[jO + 1] + dy * HTIP, J[jO + 1] - dy * 10.5); };
    low = lowOf(); if (flat && low < -0.6) { for (let it = 0; it < 4 && low < -0.6; it++) { const c = cos(sa); sa += (c >= 0 ? 1 : -1) * min(0.5, (-0.6 - low) / (HC * max(0.3, abs(c)))); frame(); low = lowOf(); } if (low < -0.6) { J[jO + 1] += -0.6 - low; low = -0.6; } } }
  // a hand on the haft: the wrist stands off the haft's axis by the palm's depth, along the forearm; the palm's centre must land on the axis
  const HPD = 2.5, setHand = (sh, el, wr, hx3, hy3, hz3, pz, k) => { J[wr] = hx3; J[wr + 1] = hy3; J[wr + 2] = hz3; ik2(sh, wr, el, 9.2, 8.6, -0.5, -0.8, pz); for (let it = 0; it < 3; it++) { const fx = (J[wr] - J[el]), fy = (J[wr + 1] - J[el + 1]), fz = (J[wr + 2] - J[el + 2]), l = HPD * k / (sqrt(fx * fx + fy * fy + fz * fz) || 1); J[wr] = hx3 - fx * l; J[wr + 1] = hy3 - fy * l; J[wr + 2] = hz3 - fz * l; ik2(sh, wr, el, 9.2, 8.6, -0.5, -0.8, pz); }
    const fx = (J[wr] - J[el]) / 6.8, fy = (J[wr + 1] - J[el + 1]) / 6.8, fz = (J[wr + 2] - J[el + 2]) / 6.8; return hypot(J[wr] + fx * HPD * k - hx3, J[wr + 1] + fy * HPD * k - hy3, J[wr + 2] + fz * HPD * k - hz3); };
  m.gripE = setHand(jSR, jER, jWR, J[jO], J[jO + 1], J[jO + 2], 0.55, hamOut ? 0 : 1); m.finF = 1;
  m.hmHit = hamOut ? 0 : pen(false);
  if (dsw) { J[jO] = dsw[0]; J[jO + 1] = dsw[1]; J[jO + 2] = dsw[2]; sa = dsw[3]; sb = dsw[4]; frame(); low = 99; }   /* the hammer lies loose in the world (death): the hand above was solved empty */
  else if (!hamOut0) { m.hwx = J[jO]; m.hwy = J[jO + 1]; m.hwz = J[jO + 2]; }
  // ── the shield and the left arm ── an explicit frame from the pose (shx.. shr), or riding the forearm when the left hand is on the haft
  let cx, cy, cz, nx, ny, nz, ux, uy, uz, xx, xy, xz;
  { const yw = P[iHW], p = P[iHP], r = P[iHR], cyw = cos(yw), syw = sin(yw), cp2 = cos(p), sp2 = sin(p), cr = cos(r), srn = sin(r);
    nx = cyw * cp2; ny = sp2; nz = syw * cp2; const u0x = -cyw * sp2, u0y = cp2, u0z = -syw * sp2, x0x = -syw, x0z = cyw; xx = x0x * cr + u0x * srn; xy = u0y * srn; xz = x0z * cr + u0z * srn; ux = u0x * cr - x0x * srn; uy = u0y * cr; uz = u0z * cr - x0z * srn;
    cx = J[jC] + P[iHX]; cy = J[jC + 1] + P[iHY]; cz = J[jC + 2] + P[iHZ]; const pl = P[iPL]; if (pl > 0) cy += (SHB * uy + 0.3 - cy) * pl;
    for (let it = 0; it < 2; it++) for (let s = 0; s < 8; s++) { if (s === 4 || s === 5) continue; const ex = SPH[s * 4] - cx, ey = SPH[s * 4 + 1] - cy, ezz = SPH[s * 4 + 2] - cz, R = SPH[s * 4 + 3], d = ex * nx + ey * ny + ezz * nz + R + 0.9, lu = ex * xx + ey * xy + ezz * xz, lv = ex * ux + ey * uy + ezz * uz; if (d > 0 && d < R * 2 + 3 && abs(lu) < SHW + R * 0.6 && lv > -SHB - 1 && lv < SHT + 2) { const k = min(d, 7); cx += nx * k; cy += ny * k * (1 - pl); cz += nz * k; } }
    let gx = cx - nx * 2.1 + ux * 1.6, gy = cy - ny * 2.1 + uy * 1.6, gz = cz - nz * 2.1 + uz * 1.6; { const ex = gx - J[jSL], ey = gy - J[jSL + 1], ezz = gz - J[jSL + 2], d = sqrt(ex * ex + ey * ey + ezz * ezz); if (d > RCH) { const k = (d - RCH) / d; cx -= ex * k; cy -= ey * k * (1 - pl); cz -= ezz * k; gx -= ex * k; gy -= ey * k * (1 - pl); gz -= ezz * k; } }
    // the left hand: on the shield's grip, or travelling to the haft (0.07 s) and holding it
    const two = grip >= 2 && !hamOut; if (m.fresh) m.lw = two ? 1 : 0; else m.lw = clamp(m.lw + (two ? 1 : -1) * dtd / 0.07, 0, 1); const e = ez(m.lw); let lg = P[iLG]; if (two) { const sx0 = J[jSL] - J[jO], sy0 = J[jSL + 1] - J[jO + 1], sz0 = J[jSL + 2] - J[jO + 2], tc = sx0 * dx + sy0 * dy + sz0 * dz, pd2 = sx0 * sx0 + sy0 * sy0 + sz0 * sz0 - tc * tc, RR = RCH + 1.2, hf = sqrt(max(0, RR * RR - pd2)); lg = clamp(lg, max(5.5, tc - hf), max(5.5, min(HC - 9, tc + hf))); } const hx2 = J[jO] + dx * lg, hy2 = J[jO + 1] + dy * lg, hz2 = J[jO + 2] + dz * lg;
    const le = setHand(jSL, jEL, jWL, gx + (hx2 - gx) * e, gy + (hy2 - gy) * e, gz + (hz2 - gz) * e, -0.55, e);
    if (two && m.lw >= 1) { const d = le; if (d > m.gripE) m.gripE = d; if (d > 1) m.gripL = 1; }
    const aw = max(e, clamp(P[iHM], 0, 1) * (two ? 1 : 0));
    if (aw > 0) { let fx = J[jWL] - J[jEL], fy = J[jWL + 1] - J[jEL + 1], fz = J[jWL + 2] - J[jEL + 2]; const fl = sqrt(fx * fx + fy * fy + fz * fz) || 1; fx /= fl; fy /= fl; fz /= fl;
      let ox = -Mc[2], oy = -Mc[5] - 0.25, oz = -Mc[8]; const od = ox * fx + oy * fy + oz * fz; ox -= fx * od; oy -= fy * od; oz -= fz * od; const ol = sqrt(ox * ox + oy * oy + oz * oz) || 1; ox /= ol; oy /= ol; oz /= ol;
      const ax = fy * oz - fz * oy, ay = fz * ox - fx * oz, az = fx * oy - fy * ox, acx = J[jEL] + fx * 4.4 + ox * 2.6 + ax * 1.5, acy = J[jEL + 1] + fy * 4.4 + oy * 2.6 + ay * 1.5, acz = J[jEL + 2] + fz * 4.4 + oz * 2.6 + az * 1.5;
      cx += (acx - cx) * aw; cy += (acy - cy) * aw; cz += (acz - cz) * aw; nx += (ox - nx) * aw; ny += (oy - ny) * aw; nz += (oz - nz) * aw; ux += (ax - ux) * aw; uy += (ay - uy) * aw; uz += (az - uz) * aw;
      let l = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; const d = ux * nx + uy * ny + uz * nz; ux -= nx * d; uy -= ny * d; uz -= nz * d; l = sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l; xx = ny * uz - nz * uy; xy = nz * ux - nx * uz; xz = nx * uy - ny * ux; }
    J[jSC] = cx; J[jSC + 1] = cy; J[jSC + 2] = cz; J[jSN] = nx; J[jSN + 1] = ny; J[jSN + 2] = nz; J[jSU] = ux; J[jSU + 1] = uy; J[jSU + 2] = uz; J[jSX] = xx; J[jSX + 1] = xy; J[jSX + 2] = xz;
    let hit = 0; for (let s = 0; s < 8; s++) { if (s === 4 || s === 5) continue; const ex = SPH[s * 4] - cx, ey = SPH[s * 4 + 1] - cy, ezz = SPH[s * 4 + 2] - cz, R = SPH[s * 4 + 3], d = ex * nx + ey * ny + ezz * nz, lu = ex * xx + ey * xy + ezz * xz, lv = ex * ux + ey * uy + ezz * uz; if (abs(d) < R - 1.6 && abs(lu) < SHW + 1 && lv > -SHB + 2 && lv < SHT) hit++; } m.shHit = aw > 0.5 ? 0 : hit; }

  // ── body: dark mail underneath (round), plate on top (faceted) ──
  PAT = PA_MAILF; loft(Mp, jP, 0, 0, 0, R_PELV, 8, 4, 2); PAT = PA_LEA; loft(Mp, jP, 0, 0, 0, R_BELT, 8, 5, 3); PAT = 0; pbox(Mp, jP, 6.1, 2.4, 0.3, 0.6, 1.4, 1.7, 0.8, 0.8, 8);
  // tassets: two overlapping plates a side, hinged at the belt, riding the thighs with a little lag; the tabard sways between them
  {
    const t1 = tasA(jKR, jHR), t2 = tasA(jKL, jHL), om = 30, zt = 0.3, n = dtd > 0 ? max(1, ceil(dtd / 0.008)) : 0, sd = n ? dtd / n : 0, rt = max(t1, t2) * 0.75 - clamp(h.vx * F / 300, -0.5, 0.5);
    for (let q = 0; q < n; q++) { m.tasv += (om * om * (t1 - m.tas) - 2 * zt * om * m.tasv) * sd; m.tas += m.tasv * sd; m.tas2v += (om * om * (t2 - m.tas2) - 2 * zt * om * m.tas2v) * sd; m.tas2 += m.tas2v * sd; m.ragv += (16 * 16 * (rt - m.rag) - 2 * 0.22 * 16 * m.ragv) * sd; m.rag += m.ragv * sd; }
    if (m.fresh || !(m.tas === m.tas && m.tas2 === m.tas2 && m.rag === m.rag)) { m.tas = t1; m.tas2 = t2; m.rag = rt; m.tasv = m.tas2v = m.ragv = 0; }
    PAT = PA_TAS;
    for (let sgn = 1; sgn >= -1; sgn -= 2) { const a = clamp(sgn > 0 ? m.tas : m.tas2, -0.15, 1.35); rotBTS(Mr, -a, 0, 0); mmul(Mt, Mp, Mr); jset(jT, Mp, jP, 3.0, 1.6, sgn * 4.7); pbox(Mt, jT, 1.3, -2.4, 0, 0.6, 2.6, 3.9, 0.9, 0.85, 1); rotBTS(Mr, -a * 1.25, 0, 0); mmul(Mt, Mp, Mr); pbox(Mt, jT, 1.8, -6.2, 0, 0.55, 2.4, 3.3, 1.0, 1.1, 19); }
    // the tabard: two panels of cloth from the belt, bordered in gold thread, the bell worked on it
    PAT = PA_TAB; rotBTS(Mr, -m.rag, 0, 0); mmul(Mt, Mp, Mr); qp(0, Mp, jP, 5.9, 1.4, -3.5, -2.7, 0); qp(1, Mp, jP, 5.9, 1.4, 3.5, 2.7, 0); jset(jT, Mp, jP, 5.9, 1.4, 0); qp(2, Mt, jT, 0.5, -5.6, -3.7, -2.7, 5.6); qp(3, Mt, jT, 0.5, -5.6, 3.7, 2.7, 5.6); jset(jU, Mt, jT, 0.5, -5.6, 0);
    rotBTS(Mr, -m.rag * 1.5 - m.ragv * 0.02, 0, 0); mmul(Mt, Mp, Mr); qp(4, Mt, jU, 0.3, -5.6, -3.9, -2.7, 11.2); qp(5, Mt, jU, 0.3, -5.6, 3.9, 2.7, 11.2); quad(0, 1, 3, 2, 9); quad(2, 3, 5, 4, 9); PAT = 0; }
  PAT = PA_PL; loft(Msp, jS, 0, 0, 0, R_BELLY, 8, 2, 0);                                           // the plackart: two lames of plate over the belly
  PAT = PA_CUIR; loft(Mc, jC, 0, 0, 0, R_CHEST, 10, 1, 3); PAT = PA_RIV; loft(Mc, jC, 0, 0, 0, R_GORG, 8, 3, 2);
  // neck and helm: a barrel helm with a cut visor, a gold brow band, a comb of gold and a white plume
  PAT = PA_MAIL; cseg(jN, jH, 2.9, 3.0, 4);
  PAT = PA_HELM; loft(Mh, jH, 0, 0, 0, R_HELM, 10, M_HELM, 3, null);
  PAT = 0; jset(jT, Mh, jH, 3.6, 5.3, 0); jset(jU, Mh, jH, 0.6, 7.3, 0); cseg(jT, jU, 0.7, 1.05, 8); jset(jT, Mh, jH, -3.2, 6.9, 0); cseg(jU, jT, 1.05, 1.1, 8); jset(jU, Mh, jH, -5.0, 4.0, 0); cseg(jT, jU, 1.1, 0.6, 8);
  CULLS = 1; pbox(Mh, jH, 2.5, 8.4, 0, 1.25, 2.0, 0.6, 0.12, 0.5, 8); pbox(Mh, jH, -0.5, 9.5, 0, 1.5, 2.7, 0.65, 0.12, 0.5, 8); pbox(Mh, jH, -3.4, 8.3, 0, 1.25, 2.0, 0.6, 0.12, 0.5, 8);
  jset(jT, Mh, jH, 4.75, 1.6, 0); jset(jU, Mh, jH, 4.9, -2.6, 0); cseg(jT, jU, 0.62, 0.5, 22);                                                                          // the nasal bar down the visor
  // pauldrons in rimmed lames, arms, gauntlets
  for (let sgn = 1; sgn >= -1; sgn -= 2) { const sh = sgn > 0 ? jSR : jSL, el = sgn > 0 ? jER : jEL, wr = sgn > 0 ? jWR : jWL;
    const ax = (J[el] - J[sh]) / 7.2, ay = (J[el + 1] - J[sh + 1]) / 7.2, az = (J[el + 2] - J[sh + 2]) / 7.2, fx = (J[wr] - J[el]) / 6.8, fy = (J[wr + 1] - J[el + 1]) / 6.8, fz = (J[wr + 2] - J[el + 2]) / 6.8;
    PAT = PA_PAUL; rotBTS(Mr, 0, 0, sgn * 0.42); mmul(Mt, Mc, Mr); loft(Mt, sh, 0, 1.0, sgn * 1.4, R_PAUL, 8, M_PAUL, 3);
    PAT = PA_MAIL; cseg(sh, el, 2.9, 2.5, 4);
    PAT = PA_PLF; prism(J[sh] + ax * 3.4, J[sh + 1] + ay * 3.4, J[sh + 2] + az * 3.4, J[el] - ax * 1.0, J[el + 1] - ay * 1.0, J[el + 2] - az * 1.0, 3.6, -1, 3.1, 0, 0, sgn, 0.3, 6, 2);       // rerebrace
    PAT = PA_KNEE; { let kx = ax - fx, ky = ay - fy, kz = az - fz; const l = sqrt(kx * kx + ky * ky + kz * kz) || 1; kx /= l; ky /= l; kz /= l; prism(J[el] - ax * 1.6 + kx * 0.5, J[el + 1] - ay * 1.6 + ky * 0.5, J[el + 2] - az * 1.6 + kz * 0.5, J[el] + fx * 1.6 + kx * 0.5, J[el + 1] + fy * 1.6 + ky * 0.5, J[el + 2] + fz * 1.6 + kz * 0.5, 1.8, 3.5, 1.8, kx, ky, kz, 1.0, 6, 3); }   // elbow cop with a point
    PAT = PA_FLU; prism(J[el] + fx * 1.2, J[el + 1] + fy * 1.2, J[el + 2] + fz * 1.2, J[wr] - fx * 2.4, J[wr + 1] - fy * 2.4, J[wr + 2] - fz * 2.4, 3.3, -1, 2.7, 0, 0, sgn, 0.4, 6, 19);     // vambrace
    PAT = PA_TRIMF; prism(J[wr] - fx * 3.5, J[wr + 1] - fy * 3.5, J[wr + 2] - fz * 3.5, J[wr] - fx * 1.2, J[wr + 1] - fy * 1.2, J[wr + 2] - fz * 1.2, 3.7, -1, 2.9, 0, 0, sgn, 0.3, 6, 3);     // cuff, flared
    const onH = sgn > 0 ? !hamOut : m.lw > 0.6;
    PAT = PA_PL;
    if (onH) { // the hand on the haft: the back of the hand and palm behind the haft, four finger lames wrapped round its front (the side the eye sees), the thumb laid over above them
      const hx3 = J[wr] + fx * HPD, hy3 = J[wr + 1] + fy * HPD, hz3 = J[wr + 2] + fz * HPD; let cx2 = -dx * dz, cy2 = -dy * dz, cz2 = 1 - dz * dz, cl = sqrt(cx2 * cx2 + cy2 * cy2 + cz2 * cz2);   // the front of the haft: the side that faces the eye
      if (cl < 0.3) { cx2 = dy * fz - dz * fy; cy2 = dz * fx - dx * fz; cz2 = dx * fy - dy * fx; cl = sqrt(cx2 * cx2 + cy2 * cy2 + cz2 * cz2) || 1; if (cz2 < 0) cl = -cl; } cx2 /= cl; cy2 /= cl; cz2 /= cl; if (cz2 < m.finF) m.finF = cz2;
      let gx2 = fx - dx * (fx * dx + fy * dy + fz * dz), gy2 = fy - dy * (fx * dx + fy * dy + fz * dz), gz2 = fz - dz * (fx * dx + fy * dy + fz * dz); { const ex = dy * cz2 - dz * cy2, ey = dz * cx2 - dx * cz2, ez2 = dx * cy2 - dy * cx2, sg = ex * gx2 + ey * gy2 + ez2 * gz2 >= 0 ? 1 : -1, l = sqrt(gx2 * gx2 + gy2 * gy2 + gz2 * gz2) || 1, w = 0.6; gx2 = gx2 / l * (1 - w) + ex * sg * w; gy2 = gy2 / l * (1 - w) + ey * sg * w; gz2 = gz2 / l * (1 - w) + ez2 * sg * w; const d = gx2 * cx2 + gy2 * cy2 + gz2 * cz2; gx2 -= cx2 * d; gy2 -= cy2 * d; gz2 -= cz2 * d; const l2 = sqrt(gx2 * gx2 + gy2 * gy2 + gz2 * gz2) || 1; gx2 /= l2; gy2 /= l2; gz2 /= l2; }
      prism(J[wr] - fx * 0.4, J[wr + 1] - fy * 0.4, J[wr + 2] - fz * 0.4, hx3 - gx2 * 1.1, hy3 - gy2 * 1.1, hz3 - gz2 * 1.1, 2.1, -1, 2.35, dx, dy, dz, 0, 6, 20);
      PAT = 0; const AR = FIN_AR, rr = 2.45; for (let q = 0; q < 4; q++) { const o2 = (q - 1.5) * 1.12; let px = 0, py = 0, pz = 0; for (let a = 0; a < 5; a++) { const c = cos(AR[a]) * rr, s2 = sin(AR[a]) * rr, x = hx3 + dx * o2 + cx2 * c + gx2 * s2, y = hy3 + dy * o2 + cy2 * c + gy2 * s2, z = hz3 + dz * o2 + cz2 * c + gz2 * s2; if (a) csegp(px, py, pz, x, y, z, 0.82, 0.78, a === 1 ? 20 : 3); px = x; py = y; pz = z; } }
      { const t0 = 2.7, ax = hx3 + dx * t0 - gx2 * 2.0 + cx2 * 1.3, ay = hy3 + dy * t0 - gy2 * 2.0 + cy2 * 1.3, az = hz3 + dz * t0 - gz2 * 2.0 + cz2 * 1.3, bx = hx3 + dx * (t0 + 0.7) + cx2 * 2.5 + gx2 * 0.3, by = hy3 + dy * (t0 + 0.7) + cy2 * 2.5 + gy2 * 0.3, bz = hz3 + dz * (t0 + 0.7) + cz2 * 2.5 + gz2 * 0.3; csegp(ax, ay, az, bx, by, bz, 0.95, 0.85, 20); csegp(bx, by, bz, hx3 + dx * (t0 + 0.9) + cx2 * 1.5 + gx2 * 2.0, hy3 + dy * (t0 + 0.9) + cy2 * 1.5 + gy2 * 2.0, hz3 + dz * (t0 + 0.9) + cz2 * 1.5 + gz2 * 2.0, 0.85, 0.7, 3); } }
    else { prism(J[wr] - fx * 0.9, J[wr + 1] - fy * 0.9, J[wr + 2] - fz * 0.9, J[wr] + fx * 2.5, J[wr + 1] + fy * 2.5, J[wr + 2] + fz * 2.5, 2.4, 2.7, 1.9, 0, 0, sgn, 0.2, 6, 20); } }
  // legs: thigh in mail with a cuisse, a pointed knee cop, a fluted greave, sabaton
  for (let sgn = 1; sgn >= -1; sgn -= 2) { const hp = sgn > 0 ? jHR : jHL, kn = sgn > 0 ? jKR : jKL, an = sgn > 0 ? jAR : jAL, tp = sgn > 0 ? P[iFRP] : P[iFLP], far = J[an + 2] < J[sgn > 0 ? jAL + 2 : jAR + 2], m1 = far ? 24 : 1, m2 = far ? 25 : 2, m3b = far ? 26 : 3, m19 = far ? 27 : 19;
    PAT = PA_MAIL; cseg(hp, kn, 4.4, 3.3, 4); cseg(kn, kn, 3.2, 3.2, 4);
    const tx = (J[kn] - J[hp]) / LT, ty = (J[kn + 1] - J[hp + 1]) / LT, tz = (J[kn + 2] - J[hp + 2]) / LT, sx2 = (J[an] - J[kn]) / LS, sy2 = (J[an + 1] - J[kn + 1]) / LS, sz2 = (J[an + 2] - J[kn + 2]) / LS;
    let kx = tx - sx2, ky = ty - sy2, kz = tz - sz2; { const l = sqrt(kx * kx + ky * ky + kz * kz); if (l < 0.08) { kx = 1; ky = 0; kz = 0; } else { kx /= l; ky /= l; kz /= l; } }   // the knee points out of the bend
    PAT = PA_PLF; prism(J[hp] + tx * 3.4 + kx * 0.5, J[hp + 1] + ty * 3.4 + ky * 0.5, J[hp + 2] + tz * 3.4 + kz * 0.5, J[kn] - tx * 1.6 + kx * 0.4, J[kn + 1] - ty * 1.6 + ky * 0.4, J[kn + 2] - tz * 1.6 + kz * 0.4, 5.0, 4.6, 3.6, kx, ky, kz, 0.4, 8, m1);     // cuisse
    PAT = PA_KNEE; prism(J[kn] - tx * 2.0 + kx * 0.9, J[kn + 1] - ty * 2.0 + ky * 0.9, J[kn + 2] - tz * 2.0 + kz * 0.9, J[kn] + sx2 * 2.0 + kx * 0.9, J[kn + 1] + sy2 * 2.0 + ky * 0.9, J[kn + 2] + sz2 * 2.0 + kz * 0.9, 2.4, 3.7, 2.4, kx, ky, kz, 0.7, 8, m3b);   // knee cop
    PAT = PA_GRV; prism(J[kn] + sx2 * 1.4 + kx * 0.2, J[kn + 1] + sy2 * 1.4 + ky * 0.2, J[kn + 2] + sz2 * 1.4 + kz * 0.2, J[an] - sx2 * 1.5, J[an + 1] - sy2 * 1.5, J[an + 2] - sz2 * 1.5, 3.7, 4.2, 2.5, kx, ky, kz, 0.7, 8, m2);                              // greave with a ridge
    // the ankle cuff, then the sabaton: a dark sole with a heel, and four overlapping lames ending in a toe cap; flat on the floor when the foot is down
    PAT = PA_KNEE; prism(J[an] - sx2 * 2.2, J[an + 1] - sy2 * 2.2, J[an + 2] - sz2 * 2.2, J[an] - sx2 * 0.3, J[an + 1] - sy2 * 0.3, J[an + 2] - sz2 * 0.3, 2.9, -1, 3.3, kx, ky, kz, 0.2, 8, m3b);
    const fyw = sgn * 0.3 - P[iYAW] * 0.3 - 0.12; rotBTS(Mt, tp, -fyw, 0); PAT = 0; pbox(Mt, an, 1.7, -2.12, 0, 4.9, 0.32, 2.75, 1, 1, 4); pbox(Mt, an, -2.3, -1.5, 0, 1.2, 0.5, 2.5, 1, 1, 4);
    PAT = PA_PL; pbox(Mt, an, 0.4, -0.6, 0, 3.5, 1.3, 2.6, 0.72, 0.85, m1); pbox(Mt, an, 4.9, -1.0, 0, 1.9, 0.9, 2.45, 0.5, 0.75, m3b); }   // one upper and a toe cap
  PAT = 0;

  // ── cloth ── pins on the upper back, the collision shapes, then the sheet and the plume
  for (let j = 0; j < CLW; j++) { const ph = (j - (CLW - 1) / 2) * 3.28 / (CLW - 1), lx = -1.0 - 6.6 * cos(ph), ly = 7.9 - abs(ph) * 0.5, lz = 15.4 * sin(ph); tv(J[jC] + Mc[0] * lx + Mc[1] * ly + Mc[2] * lz, J[jC + 1] + Mc[3] * lx + Mc[4] * ly + Mc[5] * lz, J[jC + 2] + Mc[6] * lx + Mc[7] * ly + Mc[8] * lz); toWorld(h, PIN, j * 3); }
  { tv(J[jC], J[jC + 1], J[jC + 2]); const x0 = TX, y0 = TY, z0 = TZ; tv(J[jC] - Mc[1], J[jC + 1] - Mc[4], J[jC + 2] - Mc[7]); CFD[0] = (TX - x0) / S; CFD[1] = (TY - y0) / S; CFD[2] = (TZ - z0) / S; tv(J[jC] - Mc[0], J[jC + 1] - Mc[3], J[jC + 2] - Mc[6]); CFD[3] = (TX - x0) / S; CFD[4] = (TY - y0) / S; CFD[5] = (TZ - z0) / S; }   // the chest's own down and back, as the eye sees them
  tv(J[jP], J[jP + 1], J[jP + 2]); toWorld(h, COL, 0); tv(J[jC] + Mc[1] * 5, J[jC + 1] + Mc[4] * 5, J[jC + 2] + Mc[7] * 5); toWorld(h, COL, 3); tv((J[jKR] + J[jKL]) / 2, (J[jKR + 1] + J[jKL + 1]) / 2, (J[jKR + 2] + J[jKL + 2]) / 2); toWorld(h, COL, 6); tv(J[jH], J[jH + 1], J[jH + 2]); toWorld(h, COL, 9);
  m.cf = F; simCloth(h, m, dtd, F); if (!m.simOk) simCloth(h, m, 0, F);
  drawCloth(h, m);
  PAT = 0;

  // ── the shield ── a tall heater: blue steel face, raised gold rim with rivets, the bell and its rays; planks and two straps behind
  { const plant = P[iPL] > 0.3 && flat; if (plant) CLIPB = min(CLIPB, GOY * S + round(0.4 * S));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const k = i * 5 + j, hw = SH_W[i], su = SH_U[j], u = su * hw, v = SH_V[i] + (i === 0 ? 0.7 * (1 - abs(su)) : 0), w = 1.5 * (1 - su * su) * (hw / SHW) + 0.45; shp(k, u, v, w); QU[k] = u; QV[k] = v; }
    const shFront = nz > -0.12, shBack = nz < 0.12; PAT = PA_SHF; if (shFront) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; quad(a, a + 1, a + 6, a + 5, 15); }
    QF.set(Q.subarray(0, 90));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const k = i * 5 + j, hw = SH_W[i], su = SH_U[j], u = su * hw, v = SH_V[i] + (i === 0 ? 0.7 * (1 - abs(su)) : 0), w = 1.5 * (1 - su * su) * (hw / SHW) - 0.5; shp(k, u, v, w); }
    PAT = PA_SHB; if (shBack) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; quad(a, a + 1, a + 6, a + 5, 21); }
    PAT = 0; U0 = U1 = U2 = V0 = V1 = V2 = 0; const eq = shEdge;
    for (let j = 0; j < 4; j++) eq(j, j + 1); for (let i = 0; i < 5; i++) { eq(i * 5, i * 5 + 5); eq(i * 5 + 4, i * 5 + 9); }
    // the boss: the crown of the bell, a raised stud of gold
    { const bx = cx + ux * 5.5 + nx * 1.6, by = cy + uy * 5.5 + ny * 1.6, bz = cz + uz * 5.5 + nz * 1.6; prism(bx, by, bz, bx + nx * 1.5, by + ny * 1.5, bz + nz * 1.5, 1.6, -1, 0.75, ux, uy, uz, 0, 6, 22, 2); }
    CLIPB = BH - MARG; tv(cx + nx * 1.6, cy + ny * 1.6, cz + nz * 1.6); SC[0] = TX / S - GOX; SC[1] = TY / S - GOY; SC[2] = nz; tv(cx - ux * SHB, cy - uy * SHB, cz - uz * SHB); SC[3] = TX / S - GOX; SC[4] = TY / S - GOY; }

  // ── the war hammer ── wrapped haft, pommel cap, collar, a banded head with a faceted striking face, a pick behind, a spike above, a rune in its middle
  if (!hamOut0) { const ox = J[jO], oy = J[jO + 1], oz = J[jO + 2], wx = J[jW], wy = J[jW + 1], wz = J[jW + 2], hx2 = ox + dx * HC, hy2 = oy + dy * HC, hz2 = oz + dz * HC;
    if (flat) CLIPB = min(CLIPB, GOY * S + round(0.6 * S));
    PAT = PA_HAFT; tube(ox, oy, oz, dx, dy, dz, wx, wy, wz, ST_HAFT, 6, 0, 12, 0);
    PAT = PA_GRIP; csegp(ox - dx * 7.8, oy - dy * 7.8, oz - dz * 7.8, ox + dx * 13, oy + dy * 13, oz + dz * 13, 1.45, 1.45, 16);
    PAT = PA_PL; tube(ox, oy, oz, dx, dy, dz, wx, wy, wz, ST_POM, 6, 0, 22, 3); tube(ox, oy, oz, dx, dy, dz, wx, wy, wz, ST_COLL, 6, 0, 22, 3); tube(ox, oy, oz, dx, dy, dz, wx, wy, wz, ST_RING, 6, 0, 22, 3);
    PAT = PA_HEAD; tube(hx2, hy2, hz2, wx, wy, wz, dx, dy, dz, ST_HD, 8, PI / 8, M_HD, 3);
    PAT = PA_PL; tube(ox, oy, oz, dx, dy, dz, wx, wy, wz, ST_SPK, 4, PI / 4, 3, 1);
    PAT = 0; CLIPB = BH - MARG;
    { let hid = 0; for (let q = 0; q < 3; q++) { const u = (q - 1) * 6; tv(hx2 + wx * u, hy2 + wy * u, hz2 + wz * u); const xi = TX | 0, yi = TY | 0; if (xi < MARG || yi < MARG || xi >= BW - MARG || yi >= BH - MARG) continue; const i = yi * BW + xi, mm = mt[i]; if (mm && zb[i] > TZ + 6.5 * S && !(mm >= 10 && mm <= 13) && mm !== 22 && mm !== 8 && mm !== 2) hid++; } m.hmHid = hid; }
    m.low = low; m.fcHit = seen(false); }
  else { m.hmHid = 0; m.low = 99; m.fcHit = 0; }
  // where the hammer is, for the rest of the game (h.bw, h.tp) and for the ribbon: under the head, past the head, the head itself, the face
  tv(J[jO] + dx * (HC - 7), J[jO + 1] + dy * (HC - 7), J[jO + 2] + dz * (HC - 7)); BWV[0] = TX; BWV[1] = TY; tv(J[jO] + dx * (HC + 6), J[jO + 1] + dy * (HC + 6), J[jO + 2] + dz * (HC + 6)); BWV[2] = TX; BWV[3] = TY; { const ax = TX, ay = TY, az = TZ; tv(J[jO], J[jO + 1], J[jO + 2]); const vx = ax - TX, vy = ay - TY, vz = az - TZ, vl = sqrt(vx * vx + vy * vy + vz * vz) || 1; m.v3 = m.v3 || [0, 0, 0]; m.v3[0] = vx / vl; m.v3[1] = vy / vl; m.v3[2] = vz / vl; } tv(J[jO] + dx * HC, J[jO + 1] + dy * HC, J[jO + 2] + dz * HC); BWV[4] = TX; BWV[5] = TY; m.tz = dz * HC;
  tv(J[jO], J[jO + 1], J[jO + 2]); m.hand[0] = h.x + TX / S - GOX; m.hand[1] = h.y + TY / S - GOY;
  tv(J[jH] + Mh[0] * 4.6 + Mh[1] * 0.35, J[jH + 1] + Mh[3] * 4.6 + Mh[4] * 0.35, J[jH + 2] + Mh[6] * 4.6 + Mh[7] * 0.35); { const e = m.eye || (m.eye = [0, 0, 0]); e[0] = TX / S - GOX; e[1] = TY / S - GOY; e[2] = Mh[6] + 0.6; }
  tv(J[jWL], J[jWL + 1], J[jWL + 2]); { const e = m.lh || (m.lh = [0, 0]); e[0] = TX / S - GOX; e[1] = TY / S - GOY; } tv(J[jC] + Mc[0] * 7, J[jC + 1] + 5, J[jC + 2] + Mc[6] * 7); { const e = m.br || (m.br = [0, 0, 0]); e[0] = TX / S - GOX; e[1] = TY / S - GOY; e[2] = Mc[6]; }
  tv(J[jAR], 0, J[jAR + 2]); m.fr = TX / S - GOX; tv(J[jAL], 0, J[jAL + 2]); m.fl = TX / S - GOX;
}

/* ───────────── light effects on top (canvas vectors and soft sprites) ───────────── */
const GSPR = {};
function gspr(rgb) { let c = GSPR[rgb]; if (c) return c; c = GSPR[rgb] = typeof mk === 'function' ? mk(64, 64) : document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',0.45)'); gr.addColorStop(0.7, 'rgba(' + rgb + ',0.12)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c; }
function stamp(rgb, x, y, r, a) { if (a <= 0.004 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(gspr(rgb), x - r, y - r, r * 2, r * 2); }
const GOLD = '255,216,112', GOLDD = '200,138,28', IVORY = '255,246,208';
function trailPush(h, m, on, dtd) {
  const gx = m.hand[0], gy = m.hand[1], V = m.v3 || [1, 0, 0], T = m.tr, hx = h.x + BWV[4] / S - GOX, hy = h.y + BWV[5] / S - GOY;
  const sp = m.tpOk && dtd > 0 ? hypot(hx - m.tpx, hy - m.tpy) / dtd : 0, vy = m.tpOk && dtd > 0 ? (hy - m.tpy) / dtd : 0; m.tpx = hx; m.tpy = hy; m.tpOk = true; m.spd = sp;
  const st = h.st, hot = st === 'atk' || st === 'heavy' || st === 'burst' || st === 'cast', s = h.hamOut ? 0 : on;
  if (dtd <= 0) return;
  // the head strikes the ground: a flash, sparks, cracks
  if (!h.hamOut && h.onG && m.low < 2.4 && (m.plow || 0) >= 2.4 && vy > 90 && hot && on > 0.5 && (hx - h.x) * (h.face || 1) > 6) { { const lvk = st === 'heavy' ? 1.15 + 0.25 * (h.cl || 0) : st === 'burst' ? 1.8 : st === 'cast' ? 1.25 : h.combo === 5 || h.combo === 10 ? 1.3 : 0.75; m.imp = [hx, h.y, time, clamp(vy / 500, 0.7, 1.1) * lvk, (rnd01(m) * 1000) | 0]; dust(m, hx, h.y, 4 + (lvk * 3 | 0), 70 * lvk); } }
  m.plow = m.low;
  if (m.trn > 0 && s > 0) { const p = ((m.trh - 1) % TRN) * 7; if (T[p + 6] > 0 && time - T[p + 5] < 0.08) { const ax = T[p + 2], ay = T[p + 3], az = T[p + 4], px = T[p], py = T[p + 1], pt = T[p + 5], ps = T[p + 6];
      if (ax * V[0] + ay * V[1] + az * V[2] < -0.25) { // a half turn inside one frame: it went round the near side, a little low
        let mx = ax + V[0], my = ay + V[1] + 0.5, mz = az + V[2] + 1.6; const ml = hypot(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml; const hxm = (px + gx) / 2, hym = (py + gy) / 2, tm = (pt + time) / 2, sm = (ps + s) / 2;
        trailArc(m, px, py, ax, ay, az, pt, ps, hxm, hym, mx, my, mz, tm, sm); trailPut(m, hxm, hym, mx, my, mz, tm, sm); trailArc(m, hxm, hym, mx, my, mz, tm, sm, gx, gy, V[0], V[1], V[2], time, s); }
      else trailArc(m, px, py, ax, ay, az, pt, ps, gx, gy, V[0], V[1], V[2], time, s); } }
  trailPut(m, gx, gy, V[0], V[1], V[2], time, s);
}
function trailArc(m, px, py, ax, ay, az, pt, ps, gx, gy, bx, by, bz, t, s) { const om = M.acos(clamp(ax * bx + ay * by + az * bz, -1, 1)), n = min(9, floor(om / 0.09)), so = sin(om) || 1;
  for (let k = 1; k <= n; k++) { const u = k / (n + 1), wa = sin((1 - u) * om) / so, wb = sin(u * om) / so; trailPut(m, px + (gx - px) * u, py + (gy - py) * u, ax * wa + bx * wb, ay * wa + by * wb, az * wa + bz * wb, pt + (t - pt) * u, ps + (s - ps) * u); } }
function trailPut(m, x, y, a, b, c, t, s2) { const T = m.tr, i = (m.trh % TRN) * 7; T[i] = x; T[i + 1] = y; T[i + 2] = a; T[i + 3] = b; T[i + 4] = c; T[i + 5] = t; T[i + 6] = s2; m.trh++; if (m.trn < TRN) m.trn++; }
/* the ribbon of the head's true path: the haft's direction is kept in space and turned on a great arc between frames, so a level sweep draws its own flat ellipse and a downward blow a round arc.
   Each layer is one whole shape that thins to a point at its tail: a wide soft band of deep gold, a narrower one of gold, a thin hot core of ivory */
const TRL = [0.2, 0.13, 1.0, 0.16, 0.26, 0.62, 0.11, 0.8, 0.24], TRC = HC + 1, TRH = 6.5;
const TRB = new Float32Array(120 * 5);
let TRG = null;
function trailDraw3(h, m, wr) {
  const T = m.tr, n = m.trn; if (n < 2) return; const ox = round((h.x - camX) * OUT) / OUT - h.x;
  let k0 = n - 1; { let pa = -1; for (let k = n - 1; k >= 0; k--) { const i = ((m.trh - n + k + TRN * 4) % TRN) * 7, age = time - T[i + 5]; if (T[i + 6] <= 0.02 || age > TRL[0] || age < -0.001 || (pa >= 0 && age - pa > 0.08)) break; pa = age; k0 = k; } }
  if (n - k0 < 2) return; const iN = ((m.trh - 1 + TRN * 4) % TRN) * 7, str = min(1, T[iN + 6] * 1.4) * clamp(1 - (time - T[iN + 5]) / 0.07, 0, 1);
  if (str <= 0.01) return;
  // the centre line and the half width at each sample, smoothed so the ribbon has no corner where two frames meet
  const cnt0 = n - k0, PX = TRB, cap = min(cnt0, 120); for (let q = 0; q < cap; q++) { const i = ((m.trh - cap + q + TRN * 4) % TRN) * 7; PX[q * 5] = T[i] + ox + T[i + 2] * TRC; PX[q * 5 + 1] = T[i + 1] + T[i + 3] * TRC; PX[q * 5 + 2] = T[i + 2]; PX[q * 5 + 3] = T[i + 3] - 0.8 * abs(T[i + 4]); PX[q * 5 + 4] = time - T[i + 5]; }
  let q0 = 0; for (let q = cap - 2; q >= 2; q--) { const ax = PX[q * 5 + 5] - PX[q * 5], ay = PX[q * 5 + 6] - PX[q * 5 + 1], bx = PX[q * 5] - PX[q * 5 - 10], by = PX[q * 5 + 1] - PX[q * 5 - 9], la = ax * ax + ay * ay, lb = bx * bx + by * by; if (la > 0.2 && lb > 0.2 && ax * bx + ay * by < 0.35 * sqrt(la * lb)) { q0 = q; break; } }   // the path turns back on itself: the ribbon begins after the turn
  if (cap - q0 < 3) return;
  for (let pass = 0; pass < 3; pass++) { let ax = PX[q0 * 5], ay = PX[q0 * 5 + 1]; for (let q = q0 + 1; q < cap - 1; q++) { const nx = (ax + 2 * PX[q * 5] + PX[q * 5 + 5]) / 4, ny = (ay + 2 * PX[q * 5 + 1] + PX[q * 5 + 6]) / 4; ax = PX[q * 5]; ay = PX[q * 5 + 1]; PX[q * 5] = nx; PX[q * 5 + 1] = ny; } }
  if (typeof fxhdRibbon === 'function' && typeof UXG !== 'undefined') { const Pp = []; for (let q = q0; q < cap; q++) Pp.push(PX[q * 5], PX[q * 5 + 1]); let ok = false; try { ok = fxhdRibbon(Pp, TRG || (TRG = ['#6a4208', UXG[0], UXG[1], UXG[2]]), str, 9); } catch (e) { } if (ok) return; }   // the effects layer's smooth tapered ribbon (the same one the warrior's blade uses) when its hi-res path is on
  for (let L = 0; L < 3; L++) { const life = TRL[L * 3], wf = TRL[L * 3 + 2]; let cnt = 0;
    g.beginPath();
    for (let pass = 0; pass < 2; pass++) for (let q = q0; q < cap; q++) { const k = pass ? cap - 1 + q0 - q : q, age = PX[k * 5 + 4]; if (age > life) continue;
      const f = 1 - age / life, hw = TRH * wf * f * (2 - f) * (pass ? -1 : 1), x = PX[k * 5] + PX[k * 5 + 2] * hw, y = PX[k * 5 + 1] + PX[k * 5 + 3] * hw;
      if (!cnt) g.moveTo(x, y); else g.lineTo(x, y); cnt++; }
    if (cnt >= 4) { g.closePath(); g.globalAlpha = TRL[L * 3 + 1] * str; g.fillStyle = L === 2 ? '#fff6d0' : L ? (wr ? '#fff0b0' : '#ffd870') : (wr ? '#ecc858' : '#c88a1c'); g.fill(); } }
  // a soft glow along the newest part of the path
  for (let k = n - 1, c = 0; k >= k0 && c < 10; k -= 2, c++) { const i = ((m.trh - n + k + TRN * 4) % TRN) * 7, age = time - T[i + 5]; if (age > 0.12) break; stamp(GOLD, T[i] + ox + T[i + 2] * TRC, T[i + 1] + T[i + 3] * TRC, 11 - c * 0.6, 0.16 * str * (1 - age / 0.12)); }
  g.globalAlpha = 1;
}
const DUN = 14;
function dust(m, x, y, n, sp) { if (!m.du) { m.du = new Float32Array(DUN * 6); m.dui = 0; } for (let k = 0; k < n; k++) { const i = (m.dui++ % DUN) * 6, a = rnd01(m); m.du[i] = x + (a - 0.5) * 6; m.du[i + 1] = y - 0.5; m.du[i + 2] = (a - 0.5) * sp * 2; m.du[i + 3] = -6 - rnd01(m) * 16; m.du[i + 4] = m.du[i + 5] = 0.3 + rnd01(m) * 0.25; } }
function dustDraw(m, dtd) { const D = m.du; if (!D) return; for (let k = 0; k < DUN; k++) { const i = k * 6; if (D[i + 4] <= 0) continue; D[i + 4] -= dtd; D[i] += D[i + 2] * dtd; D[i + 1] += D[i + 3] * dtd; D[i + 2] *= 1 - 4 * dtd; D[i + 3] *= 1 - 3 * dtd; const u = max(0, D[i + 4] / D[i + 5]); stamp('150,140,150', D[i] - camX, D[i + 1], 2.2 + 4.5 * (1 - u), 0.3 * u); } }
/* the head strikes the ground: a white flash for two frames, a dent, cracks that run outward with light in them, a ring of light along the floor, clods thrown up and falling, embers that linger. k = how hard */
function impactDraw(m) { const q = m.imp; if (!q) return; const age = time - q[2], LIFE = 0.6; if (age > LIFE || age < 0) { m.imp = null; return; } const x = q[0] - camX, y = q[1], k = q[3]; let sd = q[4] + 1; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const a = clamp(1 - age / LIFE, 0, 1), grow = ez(min(1, age / 0.14));
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.6 * min(1, a * 2.5); g.fillStyle = '#08060a'; g.beginPath(); g.ellipse(x, y + 0.4, 8.5 * k, 1.5 + 0.5 * k, 0, 0, TAU); g.fill();
  for (let c = 0; c < 6; c++) { const side = c < 3 ? -1 : 1, len = (12 + rn() * 14) * k * grow, w = 1.7 * k * min(1, a * 2); let px = x + side * 3, py = y + 0.7; const pts = [px, py];
    for (let sg = 1; sg <= 4; sg++) { px += side * len / 4 * (0.75 + rn() * 0.5); py = y + 0.7 + (rn() - 0.5) * 1.3 + (c % 3) * 0.9 - 0.6; pts.push(px, py); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.85 * min(1, a * 2.5); g.fillStyle = '#08060a'; g.beginPath(); g.moveTo(pts[0], pts[1] - w * 0.5); for (let i = 2; i < 10; i += 2) g.lineTo(pts[i], pts[i + 1] - w * 0.5 * (1 - i / 10)); for (let i = 8; i >= 0; i -= 2) g.lineTo(pts[i], pts[i + 1] + w * 0.5 * (1 - i / 10)); g.closePath(); g.fill();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * a * 0.9; g.strokeStyle = '#ffd870'; g.lineWidth = 0.6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < 10; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
  g.globalCompositeOperation = 'lighter';
  if (age < 0.05) { stamp('255,255,255', x, y - 2, 20 * k, 1); stamp('255,255,255', x, y - 2, 9 * k, 1); }
  if (age < 0.3) { const f = 1 - age / 0.3; stamp(GOLD, x, y - 2, (14 + 20 * (1 - f)) * k, f * 0.75); }
  if (age < 0.45) { const u = age / 0.45, f = 1 - u, rx = (8 + 52 * ez(u)) * k; g.globalAlpha = f * f * 0.85; g.strokeStyle = '#ffe9a0'; g.lineWidth = 0.6 + 1.8 * f; g.beginPath(); g.ellipse(x, y, rx, 1.2 + 2.2 * k * u, 0, 0, TAU); g.stroke(); g.globalAlpha = f * f * 0.3; g.fillStyle = '#ffd870'; g.beginPath(); g.ellipse(x, y, rx, 1 + 1.6 * k * u, 0, 0, TAU); g.fill(); }
  for (let c = 0; c < 5; c++) { const ex = x + (rn() - 0.5) * 34 * k, sp = 9 + rn() * 12, ph = rn() * 6, el = 0.7 + rn() * 0.7; if (age > el) continue; const f = 1 - age / el; stamp(GOLD, ex + sin(age * 5 + ph) * 1.5, y - 2 - sp * age, 1.6 + f, f * 0.9); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function wingsDraw(X, Y, F, a) { g.fillStyle = '#ffe9a0'; for (let sgn = -1; sgn <= 1; sgn += 2) for (let k = 0; k < 5; k++) { const an = (sgn > 0 ? -1.0 : -1.35) - k * 0.2 * (sgn > 0 ? 1 : 0.8) + sin(time * 2.2 + k) * 0.04, len = (sgn > 0 ? 30 : 22) - k * 3, bx = X - F * 5, by = Y - 37 + k * 1.5, cx = -F * cos(an + PI / 2 + 0.3), cy = sin(an), ex = bx + cx * len, ey = by + cy * len - (4 - k) * 1.2, px = -cy * 2.6, py = cx * 2.6;
    g.globalAlpha = a * (0.22 - k * 0.025) * (sgn > 0 ? 1 : 0.6); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((bx + ex) / 2 + px * 1.6, (by + ey) / 2 + py * 1.6, ex, ey); g.quadraticCurveTo((bx + ex) / 2 - px, (by + ey) / 2 - py, bx, by); g.fill(); } g.globalAlpha = 1; }
function sigilDraw(X, Y, a, r) { if (a <= 0.01) return; g.strokeStyle = '#ffd870'; g.lineWidth = 0.8; g.globalAlpha = a * 0.6; g.beginPath(); g.ellipse(X, Y + 0.5, r, r * 0.2, 0, 0, TAU); g.stroke(); g.globalAlpha = a * 0.35; g.beginPath(); g.ellipse(X, Y + 0.5, r * 0.72, r * 0.144, 0, 0, TAU); g.stroke();
  g.globalAlpha = a * 0.7; for (let k = 0; k < 8; k++) { const an = time * 0.8 + k * TAU / 8, c = cos(an), s = sin(an) * 0.2; g.beginPath(); g.moveTo(X + c * r * 0.72, Y + 0.5 + s * r * 0.72); g.lineTo(X + c * r, Y + 0.5 + s * r); g.stroke(); } stamp(GOLD, X, Y, r * 1.1, a * 0.16); g.globalAlpha = 1; }

/* ───────────── draw one paladin ───────────── */
const T0 = { n: 0, ms: 0, mx: 0 };
function n3d() { let n = 0; if (typeof heroes !== 'undefined') for (let i = 0; i < heroes.length; i++) if (heroes[i]) n++; return n; }
function drawP3D(h, bodyOnly) {
  const now = win.W3D_NOW || (typeof performance !== 'undefined' ? () => performance.now() : null), tm0 = now ? now() : -1;
  const m = memOf(h), st = h.st, dead = st === 'dead';
  let dtd = clamp(time - (m.pt < 0 ? time : m.pt), 0, 0.05); if (m.pt >= 0 && (time - m.pt > 0.3 || time < m.pt || abs(h.x - m.lx) > 90 || abs(h.y - m.ly) > 140)) { m.fresh = true; m.simOk = false; m.trn = 0; m.tpOk = false; dtd = 0; } m.pt = time; m.lx = h.x; m.ly = h.y;
  const onMain = typeof cv !== 'undefined' && g.canvas === cv, out = win.W3D_OUT | 0 || (onMain ? max(1, round(cv.width / 640)) : 1), aa = win.W3D_AA | 0 || (out > 1 ? 1 : n3d() > 1 ? 2 : 3)   /* one sample per screen pixel at 2x and 3x; W3D_AA = 2 brings the finer pass back */;
  useBuf(out, aa); clearBuf();
  // look: judgement (gold and ivory), rim colour, how awake the runes are
  const wIn = h.wIn > 0 ? h.wIn / 0.5 : 0, wOut = h.wOut > 0 ? min(1, h.wOut / 0.9) : 0, formOn = h.wrath > 0 || h.rad > 0, wr = formOn && !(wIn > 0.55 && floor(time * 30) % 2) || wOut > 0.8 && floor(time * 30) % 2 === 0;
  const blink = h.inv > 0 && st !== 'roll' && st !== 'dash' && !dead && st !== 'burst' && st !== 'skill' && !(st === 'hurt' && h.t < 0.12) && floor(time * 15) % 2;
  const lvl = formOn ? 1 : clamp((h.rl || 0) + (h.surge > 0 ? h.surge * 0.5 : 0) + (h.flare > 0 ? h.flare * 0.6 : 0), 0, 1.2);
  const F = poseOf(h, m, dtd), P = m.P, sk = st === 'cast' || st === 'burst' ? 0.7 : h.edOn ? 0.3 : 0, heat = dead ? 0 : clamp(max(lvl, P[iGL], sk, P[iSG], h.blk > 0 ? 1 : 0, st === 'heavy' ? [0.45, 0.8, 1.05][h.cl || 0] * min(1, h.t / 0.3) : 0), 0, 1.2);
  if (st === 'run' && h.onG) { const q = cos(h.ph || 0) < 0 ? 1 : 2; if (m.fq && m.fq !== q && dtd > 0) dust(m, h.x + F * 12, h.y, 2, 24); m.fq = q; } else m.fq = 0;   // dust at each footfall
  setMats(false, blink || wr || (st === 'hurt' && h.t < 0.07) ? '#fff0b0' : '#e6f0ff', min(1, wr ? max(heat, 0.9) : heat));   // judgement keeps the steel: a gold rim and every rune awake
  { const sg = max(P[iSG], h.blk > 0 ? h.blk / 0.3 : 0); GLINT = sg > 0.02 ? 14 - 30 * clamp(sg, 0, 1) : -17 + 34 * (((time * 0.3 + (h.pid || 0) * 0.37) % 1) * 2.4); }
  EMB = heat > 0.55 ? 13 : 22; figure(h, m, P, F, dtd); m.fresh = false; m.F = F;
  const rimK = !bodyOnly && typeof fxhdRimK === 'function' ? fxhdRimK(h, wIn) : 0, flashW = !rimK && (typeof WH !== 'undefined' && WH);
  if (bx1 > bx0) { shadeBuf(); resolve(flashW); } else { B.d[0] = B.d[1] = B.d[2] = B.d[3] = 0; B.o = [0, 0, 0, 0]; }
  // render-only read-outs the old renderer also left on the hero
  { const bx = h.x - GOX, by = h.y - GOY; h.bw = [bx + BWV[0] / S, by + BWV[1] / S, bx + BWV[2] / S, by + BWV[3] / S]; h.hand = [m.hand[0], m.hand[1]]; h.tp = [bx + BWV[4] / S, by + BWV[5] / S]; m.tip[0] = h.tp[0]; m.tip[1] = h.tp[1]; m.head[0] = h.tp[0]; m.head[1] = h.tp[1]; h.cax = 0; h.cay = -34; }
  const Xf = h.x - camX, X = round(Xf * OUT) / OUT, Y = round((h.y + (m.oy = abs(m.oy0 = (m.oy0 || 0) + ((m.key === 'hang' ? 18 : 0) - (m.oy0 || 0)) * min(1, dtd * 12)) < 0.05 ? 0 : m.oy0)) * OUT) / OUT,   /* in the noose he hangs lower: the loop sits at his neck */ sm = g.imageSmoothingEnabled, fx = !bodyOnly && !flashW, o = B.o;
  if (!bodyOnly) { const sy = h.onG ? Y : (typeof GY === 'number' ? GY : Y), w = clamp(17 - (sy - Y) / 9, 5, 17); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(X + F * P[iRX] * 0.5, sy + 0.5, w, 2.4, 0, 0, TAU); g.fill(); if (h.onG && !dead) { g.fillStyle = 'rgba(0,0,0,0.38)'; if (P[iFRY] < 0.6) { g.beginPath(); g.ellipse(X + m.fr + F * 1.5, sy + 0.4, 6.2, 1.5, 0, 0, TAU); g.fill(); } if (P[iFLY] < 0.6) { g.beginPath(); g.ellipse(X + m.fl + F * 1.5, sy + 0.4, 6.2, 1.5, 0, 0, TAU); g.fill(); } } }
  trailPush(h, m, P[iTR], bodyOnly ? 0 : dtd);
  // dust where a foot comes down and where he lands
  if (!bodyOnly && dtd > 0) { const fr = P[iFRY], fl = P[iFLY]; if (h.onG && st === 'run') { if (fr <= 0.25 && m.pfr > 0.25) dust(m, h.x + m.fr, h.y, 2, 14); if (fl <= 0.25 && m.pfl > 0.25) dust(m, h.x + m.fl, h.y, 2, 14); } m.pfr = fr; m.pfl = fl;
    if (h.land > 0.2 && !(m.pland > 0.2)) dust(m, h.x, h.y, 6, 46); m.pland = h.land || 0; if (h.edOn && P[iPL] > 0.9 && !(m.ppl > 0.9)) { dust(m, h.x + SC[3], h.y, 4, 30); m.imp = [h.x + SC[3], h.y, time, 0.55, 77]; } m.ppl = P[iPL]; }
  const aura = fx && !dead ? clamp(max(m.wb * 0.5, sk * 0.35), 0, 1) : 0;
  if (fx) { g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'source-over'; dustDraw(m, dtd); g.globalCompositeOperation = 'lighter';
    sigilDraw(X, h.onG ? Y : (typeof GY === 'number' ? GY : Y), max(0, m.wb * 0.8, st === 'cast' && h.ck === 'vigd' ? 1 : 0, st === 'burst' ? 0.9 : 0, h.edOn ? 0.6 : 0), 20 + 2 * sin(time * 3));
    if (m.wb > 0.02 && !dead) wingsDraw(X, Y, F, m.wb * (0.85 + 0.15 * sin(time * 5)));
    if (h.gh && h.gh.length && o[2]) for (const q of h.gh) { g.globalAlpha = max(0, q.l / 0.26) ** 1.5 * 0.28; const gx = round(q.x - camX) - GOX, gy = round(q.y) - GOY; if (q.f === F) g.drawImage(outCv, o[0], o[1], o[2], o[3], gx + o[0] / OUT, gy + o[1] / OUT, o[2] / OUT, o[3] / OUT); }
    // the aura: the figure's own shape in gold light, laid a little wider than the figure, under it
    if (aura > 0.03 && o[2]) { let tc = B.tc; if (!tc) { tc = B.tc = typeof mk === 'function' ? mk(outW, outH) : document.createElement('canvas'); tc.width = outW; tc.height = outH; B.tcx = tc.getContext('2d'); } const tx = B.tcx; tx.globalCompositeOperation = 'copy'; tx.drawImage(outCv, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = wr ? '#fff0b0' : '#ffc850'; tx.fillRect(o[0], o[1], o[2], o[3]);
      const pu = 0.8 + 0.2 * sin(time * 9), dxs = [-1.6, 1.6, 0, 0, -1.1, 1.1, -1.1, 1.1], dys = [0, 0, -1.6, 1.6, -1.1, -1.1, 1.1, 1.1]; g.globalAlpha = aura * 0.1 * pu; for (let k = 0; k < 8; k++) g.drawImage(tc, o[0], o[1], o[2], o[3], X - GOX + o[0] / OUT + dxs[k], Y - GOY + o[1] / OUT + dys[k], o[2] / OUT, o[3] / OUT);
      g.globalAlpha = aura * 0.07 * pu; for (let k = 0; k < 8; k++) g.drawImage(tc, o[0], o[1], o[2], o[3], X - GOX + o[0] / OUT + dxs[k] * 2.4, Y - GOY + o[1] / OUT + dys[k] * 2.4, o[2] / OUT, o[3] / OUT); }
    trailDraw3(h, m, wr); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; }
  if (o[2]) { g.drawImage(outCv, o[0], o[1], o[2], o[3], X - GOX + o[0] / OUT, Y - GOY + o[1] / OUT, o[2] / OUT, o[3] / OUT); if (rimK) fxhdRim(h, outCv, o[0], o[1], o[2], o[3], X - GOX + o[0] / OUT, Y - GOY + o[1] / OUT, o[2] / OUT, o[3] / OUT, rimK); }
  if (fx) { g.imageSmoothingEnabled = true; impactDraw(m); g.globalCompositeOperation = 'lighter'; const pu = 0.85 + 0.15 * sin(time * 7), hk = min(1, heat), hx = X + BWV[4] / S - GOX, hy = Y + BWV[5] / S - GOY;
    // the head's light: the rune wakes with the rune meter, the charge and the strike
    if (!dead && !h.hamOut) { stamp(GOLD, hx, hy, 5 + 9 * hk, (0.06 + 0.34 * hk) * pu); if (hk > 0.5) stamp(IVORY, hx, hy, 3 + 4 * hk, (hk - 0.5) * 0.7 * pu); }
    if (m.eye && !dead && m.eye[2] > -0.2) { const bl = !wr && sin(time * 0.9 + (h.pid || 0)) > 0.985; if (!bl) stamp(wr ? '255,255,230' : GOLD, X + m.eye[0], Y + m.eye[1], wr ? 5 : 3.4, (wr ? 0.6 : 0.4) * clamp(m.eye[2] + 0.5, 0, 1)); }
    if (h.flare > 0 && !h.hamOut) { const f = h.flare / 0.45; stamp('255,255,255', hx, hy, 5 + 12 * (1 - f), f); }
    if (st === 'heavy' && !(h.rel != null && h.t >= h.rel) && !h.hamOut) { const ch = min(1.5, h.t / 0.4), r = 3 + ch * 5 + sin(time * 50); stamp(GOLD, hx, hy, r * 1.6, 0.22 + 0.1 * ch); }
    // light from the bell on the shield: when it blocks, when it is planted, during skills
    { const a = max(h.blk > 0 ? h.blk / 0.3 : 0, P[iSG] * 0.8, h.edOn ? 0.35 + 0.1 * sin(time * 5) : 0, sk * 0.5, m.wb * 0.3) * clamp(SC[2] + 0.6, 0, 1); if (a > 0.02 && !dead) { stamp(GOLD, X + SC[0], Y + SC[1], 9 + 8 * a, a * 0.55); stamp(IVORY, X + SC[0], Y + SC[1], 4 + 3 * a, a * 0.5); } }
    if (m.br && m.br[2] > -0.3 && sk > 0 && !dead) stamp(GOLD, X + m.br[0], Y + m.br[1], 6, 0.5 * sk);
    if (st === 'cast' && h.ck !== 'kast' && h.ck !== 'vigd' && h.t > 0.1) { stamp(GOLD, hx, hy, 10, 0.7); stamp('255,255,255', hx, hy, 4, 0.8); }
    if (h.catch > 0) { const f = h.catch / 0.22; stamp('255,255,255', hx, hy, 5 + 9 * (1 - f), f * 0.8); }
    if (m.wb > 0) stamp(GOLD, X, Y - 24, 28, (0.14 + 0.04 * sin(time * 20)) * m.wb);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; }
  if (tm0 >= 0) { const d = now() - tm0; T0.n++; T0.ms += d; if (d > T0.mx) T0.mx = d; }
}

/* ───────────── plug-in: wrap drawHero (after js/hero3d.js has wrapped it for the warrior), keep what was there ───────────── */
const old = typeof drawHero === 'function' ? drawHero : null; let errs = 0;
if (old) drawHero = function (hh, bodyOnly) {
  const h = hh && hh.st ? hh : H0;
  if (win.W3D && !win.P3D_OFF && h && h.id === 1 && errs < 8) {
    if (hh && hh.st) H0 = hh;
    try { if (!bodyOnly && typeof gsDraw === 'function') gsDraw(h, false); g.save(); try { drawP3D(h, !!bodyOnly); } finally { g.restore(); } if (!bodyOnly) { if (typeof gsDraw === 'function') gsDraw(h, true); if (h.bst && typeof burstS === 'function') burstS(h); } return; }
    catch (e) { errs++; console.error('hero3d_pal:', e); try { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } catch (e2) { } }
  }
  return old.apply(this, arguments);
};
/* P3D: true while this file draws the paladin (js/hero.js then leaves out its own 2D smears) */
try { Object.defineProperty(win, 'P3D', { configurable: true, get: () => !!(old && win.W3D && !win.P3D_OFF && errs < 8) }); } catch (e) { win.P3D = true; }
win.P3D_API = { I, CH, guard: GUARD_O, clips: CLIPS, poses: POSES, tip: h => memOf(h).tip, hand: h => memOf(h).hand, timing: T0, draw: drawP3D, mem: memOf, old, bufs: BUFS, errs: () => errs, defaults: DEF, stateKey,
  sizes: { headCentre: HC, headHalf: HHL, pick: 14, spike: HTIP, pommel: -10.5, reach: RCH, shieldTop: SHT, shieldPoint: SHB, shieldHalf: SHW },
  detail: { defPat, PT_T, PT_F, PT_SU, PT_SV }, dbg: { J, jP, jHR, jKR, jAR, jHL, jKL, jAL, jC, jH, jO, jD, jW, jSC, jSN, jSU, jWR, jWL, jSR, jSL, SPH } };
})();
