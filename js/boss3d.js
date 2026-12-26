/* js/boss3d.js: the giants as real-time 3D figures. First of them: Hedens bödel (act 0).
   Loaded after js/boss.js. It wraps the back and front drawing of GBDEF.hangman and reads the fight's plain state (GB.c, GB.S, GB.stage)
   every frame; it never writes gameplay state. The figure is one model on one rig (lofts, plates, swept balls, ellipsoids, triangles) in one
   space, drawn anew every frame with the heroes' kind of renderer (js/hero3d.js): depth, normal, surface coordinates and material per
   sample, then one deferred toon shading pass with material detail, creases, cast shadow, rim and ink.
   A giant covers some forty times a hero's area, far more than script can shade sixty times a second at display resolution, so the same
   two passes run on the graphics card (WebGL2: the primitives become triangles and analytic impostors, the shading pass a fragment shader
   that is a line-for-line port). The script renderer stays as the reference (test sheets, no-GL machines fall back to the old giant).
   window.B3D (F6 in play, saved as 'askfall.b3d') switches between this and the old drawn giant, which is untouched. */
(function () {
'use strict';
const M = Math, sin = M.sin, cos = M.cos, abs = M.abs, min = M.min, max = M.max, sqrt = M.sqrt, PI = M.PI, TAU = PI * 2, floor = M.floor, ceil = M.ceil, round = M.round, exp = M.exp, hypot = M.hypot, atan2 = M.atan2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ez = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
const win = typeof window !== 'undefined' ? window : globalThis;
{ let on = true; try { if (win.localStorage && win.localStorage.getItem('askfall.b3d') === '0') on = false; } catch (e) { } if (typeof win.B3D !== 'boolean') win.B3D = on; }
const NOW = () => (win.HRNOW ? win.HRNOW() : (win.performance && win.performance.now ? win.performance.now() : Date.now()));

/* ───────────── the sample buffer of the script renderer ─────────────
   The picture is the game frame plus a margin, S samples to a game pixel. Buffer space: x right, y down, z toward the eye, all in samples. */
const FW = 640, FH = 360, MG = 8, UW = FW + MG * 2, UH = FH + MG * 2;     // the frame in game pixels, the margin, the buffer in game pixels
let S = 1, AA = 1, BW = 0, BH = 0, zb, mt, tn, nX, nY, nZ, pu, pv, col, OXs = 0, OYs = 0;
let CX0 = 0, CY0 = 0, CX1 = 0, CY1 = 0, bx0 = 0, by0 = 0, bx1 = 0, by1 = 0, VCP = 5.9, TINT = 0, TINT8 = 0, CLIPY = 1e9;
function setTint(v) { TINT = v; TINT8 = round(v * 255); }
function needBuf(w, h) { if (w === BW && h === BH) return; const n = w * h; BW = w; BH = h; zb = new Float32Array(n).fill(-1e9); mt = new Uint8Array(n); tn = new Uint8Array(n); nX = new Int8Array(n); nY = new Int8Array(n); nZ = new Int8Array(n); pu = new Float32Array(n); pv = new Float32Array(n); col = new Uint32Array(n); }
function clearRows(y0, y1, x0, x1) { for (let y = y0; y < y1; y++) { const a = y * BW + x0, e = y * BW + x1; zb.fill(-1e9, a, e); mt.fill(0, a, e); col.fill(0, a, e); } }
let TX = 0, TY = 0, TZ = 0;
function tv(x, y, z) { TX = OXs + S * x; TY = OYs - S * y; TZ = z * S; }
const LK = 1;
/* the three primitives go to whichever renderer is drawing: rSeg (a ball swept along a line), rEll (an ellipsoid), rTri (a triangle) */
let rSeg = null, rEll = null, rTri = null;
let UO = 0;
/* a ball swept along a line (limbs, horns, grip): depth and normal from the 2D distance to the axis */
function rSegS(ax, ay, az, ra, bx, by, bz, rb, m) {
  let dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
  if (l2 < 0.04) { if (bz + rb > az + ra) { ax = bx; ay = by; az = bz; ra = rb; } dx = dy = 0; rb = ra; bz = az; }
  const R = ra > rb ? ra : rb, il = l2 < 0.04 ? 0 : 1 / l2, dz = bz - az, dr = rb - ra, len = sqrt(l2), ul = len / S, ivl = il ? 1 / len : 0;
  let x0 = floor(min(ax, bx) - R), x1 = ceil(max(ax, bx) + R), y0 = floor(min(ay, by) - R), y1 = ceil(max(ay, by) + R);
  if (x0 < CX0) x0 = CX0; if (y0 < CY0) y0 = CY0; if (x1 > CX1) x1 = CX1; if (y1 > CY1) y1 = CY1; if (x0 >= x1 || y0 >= y1) return;
  if (x0 < bx0) bx0 = x0; if (y0 < by0) by0 = y0; if (x1 > bx1) bx1 = x1; if (y1 > by1) by1 = y1;
  for (let y = y0; y < y1; y++) { const py = y + 0.5 - ay; let i = y * BW + x0;
    for (let x = x0; x < x1; x++, i++) { const px = x + 0.5 - ax; let t = (px * dx + py * dy) * il; if (t < 0) t = 0; else if (t > 1) t = 1;
      const qx = px - t * dx, qy = py - t * dy, r = ra + t * dr, d2 = qx * qx + qy * qy; if (d2 >= r * r) continue;
      const hh = sqrt(r * r - d2), z = az + t * dz + hh; if (z <= zb[i]) continue; zb[i] = z; mt[i] = m; tn[i] = TINT8; const k = 127 / r; nX[i] = qx * k; nY[i] = qy * k; nZ[i] = hh * k; pu[i] = UO + t * ul; pv[i] = ivl ? (px * dy - py * dx) * ivl / r : qx / r; } }
}
/* an ellipsoid given by its centre and three axis vectors (already in buffer space, radius included) */
const EA = new Float64Array(9);
function rEllS(cx, cy, cz, m) {
  const a0 = EA[0], a1 = EA[1], a2 = EA[2], b0 = EA[3], b1 = EA[4], b2 = EA[5], c0 = EA[6], c1 = EA[7], c2 = EA[8];
  const ex = sqrt(a0 * a0 + b0 * b0 + c0 * c0), ey = sqrt(a1 * a1 + b1 * b1 + c1 * c1);
  let x0 = floor(cx - ex), x1 = ceil(cx + ex), y0 = floor(cy - ey), y1 = ceil(cy + ey);
  if (x0 < CX0) x0 = CX0; if (y0 < CY0) y0 = CY0; if (x1 > CX1) x1 = CX1; if (y1 > CY1) y1 = CY1; if (x0 >= x1 || y0 >= y1) return;
  const det = a0 * (b1 * c2 - b2 * c1) - b0 * (a1 * c2 - a2 * c1) + c0 * (a1 * b2 - a2 * b1); if (abs(det) < 1e-9) return; const id = 1 / det;
  // inverse of [a b c] (columns): rows r0, r1, r2
  const i00 = (b1 * c2 - b2 * c1) * id, i01 = (c0 * b2 - b0 * c2) * id, i02 = (b0 * c1 - c0 * b1) * id,
    i10 = (c1 * a2 - a1 * c2) * id, i11 = (a0 * c2 - c0 * a2) * id, i12 = (c0 * a1 - a0 * c1) * id,
    i20 = (a1 * b2 - b1 * a2) * id, i21 = (b0 * a2 - a0 * b2) * id, i22 = (a0 * b1 - b0 * a1) * id;
  const wa = i02 * i02 + i12 * i12 + i22 * i22, iw = 1 / wa;
  if (x0 < bx0) bx0 = x0; if (y0 < by0) by0 = y0; if (x1 > bx1) bx1 = x1; if (y1 > by1) by1 = y1;
  for (let y = y0; y < y1; y++) { const py = y + 0.5 - cy, px0 = x0 + 0.5 - cx; let u0 = i00 * px0 + i01 * py, u1 = i10 * px0 + i11 * py, u2 = i20 * px0 + i21 * py, i = y * BW + x0;
    for (let x = x0; x < x1; x++, i++, u0 += i00, u1 += i10, u2 += i20) { const b = u0 * i02 + u1 * i12 + u2 * i22, c = u0 * u0 + u1 * u1 + u2 * u2 - 1, ds = b * b - wa * c; if (ds <= 0) continue;
      const z = (-b + sqrt(ds)) * iw, zz = cz + z; if (zz <= zb[i]) continue; const q0 = u0 + z * i02, q1 = u1 + z * i12, q2 = u2 + z * i22;
      let gx = i00 * q0 + i10 * q1 + i20 * q2, gy = i01 * q0 + i11 * q1 + i21 * q2, gz = i02 * q0 + i12 * q1 + i22 * q2; const k = 127 / sqrt(gx * gx + gy * gy + gz * gz);
      zb[i] = zz; mt[i] = m; tn[i] = TINT8; nX[i] = gx * k; nY[i] = gy * k; nZ[i] = gz * k; pu[i] = q0; pv[i] = q1; } }
}
/* a triangle, scanline by scanline; the corners' surface coordinates are in TU. smooth 0: the normal is the plane's own. 1: three corner normals in TN, two-sided
   (cloth; mb is the material seen from behind). 2: three corner normals, one-sided (closed plate) */
const TN = new Float64Array(9), TU = new Float64Array(6);
function rTriS(x0, y0, z0, x1, y1, z1, x2, y2, z2, m, smooth, mb) {
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(det) < 0.02) return; const id = 1 / det;
  const e1x = x1 - x0, e1y = y1 - y0, e2x = x2 - x0, e2y = y2 - y0;
  const zx = ((z1 - z0) * e2y - (z2 - z0) * e1y) * id, zy = ((z2 - z0) * e1x - (z1 - z0) * e2x) * id;
  let ys = ceil(min(y0, y1, y2) - 0.5), ye = ceil(max(y0, y1, y2) - 0.5); if (ys < CY0) ys = CY0; if (ye > CY1) ye = CY1; if (ys >= ye) return;
  const U0 = TU[0], V0 = TU[1], ux = ((TU[2] - U0) * e2y - (TU[4] - U0) * e1y) * id, uy = ((TU[4] - U0) * e1x - (TU[2] - U0) * e2x) * id, vx = ((TU[3] - V0) * e2y - (TU[5] - V0) * e1y) * id, vy = ((TU[5] - V0) * e1x - (TU[3] - V0) * e2x) * id;
  let fx = 0, fy = 0, fz = 127, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0;
  if (smooth) { const n0 = TN[0], n1 = TN[3], n2 = TN[6]; ax = ((n1 - n0) * e2y - (n2 - n0) * e1y) * id; ay = ((n2 - n0) * e1x - (n1 - n0) * e2x) * id;
    const p0 = TN[1], p1 = TN[4], p2 = TN[7]; bx = ((p1 - p0) * e2y - (p2 - p0) * e1y) * id; by = ((p2 - p0) * e1x - (p1 - p0) * e2x) * id;
    const q0 = TN[2], q1 = TN[5], q2 = TN[8]; cx = ((q1 - q0) * e2y - (q2 - q0) * e1y) * id; cy = ((q2 - q0) * e1x - (q1 - q0) * e2x) * id; }
  else { const k = 127 / sqrt(zx * zx + zy * zy + 1); fx = -zx * k; fy = -zy * k; fz = k; }
  for (let y = ys; y < ye; y++) { const yc = y + 0.5; let xl = 1e9, xr = -1e9, x;
    if ((y0 <= yc) !== (y1 <= yc)) { x = x0 + (yc - y0) * (x1 - x0) / (y1 - y0); if (x < xl) xl = x; if (x > xr) xr = x; }
    if ((y1 <= yc) !== (y2 <= yc)) { x = x1 + (yc - y1) * (x2 - x1) / (y2 - y1); if (x < xl) xl = x; if (x > xr) xr = x; }
    if ((y2 <= yc) !== (y0 <= yc)) { x = x2 + (yc - y2) * (x0 - x2) / (y0 - y2); if (x < xl) xl = x; if (x > xr) xr = x; }
    let xs = ceil(xl - 0.5), xe = ceil(xr - 0.5); if (xs < CX0) xs = CX0; if (xe > CX1) xe = CX1; if (xs >= xe) continue;
    if (xs < bx0) bx0 = xs; if (xe > bx1) bx1 = xe; if (y < by0) by0 = y; if (y + 1 > by1) by1 = y + 1;
    const dx = xs + 0.5 - x0, dy = yc - y0; let z = z0 + dx * zx + dy * zy, i = y * BW + xs, u = U0 + dx * ux + dy * uy, v = V0 + dx * vx + dy * vy;
    if (smooth === 1) { let a = TN[0] + dx * ax + dy * ay, b = TN[1] + dx * bx + dy * by, c = TN[2] + dx * cx + dy * cy;
      for (x = xs; x < xe; x++, i++, z += zx, a += ax, b += bx, c += cx, u += ux, v += vx) { if (z <= zb[i]) continue; zb[i] = z; pu[i] = u; pv[i] = v; const k = 127 / (sqrt(a * a + b * b + c * c) || 1); if (c < 0) { mt[i] = mb; tn[i] = TINT8; nX[i] = -a * k; nY[i] = -b * k; nZ[i] = -c * k; } else { mt[i] = m; tn[i] = TINT8; nX[i] = a * k; nY[i] = b * k; nZ[i] = c * k; } } }
    else if (smooth) { let a = TN[0] + dx * ax + dy * ay, b = TN[1] + dx * bx + dy * by, c = TN[2] + dx * cx + dy * cy;
      for (x = xs; x < xe; x++, i++, z += zx, a += ax, b += bx, c += cx, u += ux, v += vx) { if (z <= zb[i]) continue; zb[i] = z; pu[i] = u; pv[i] = v; mt[i] = m; tn[i] = TINT8; nX[i] = a; nY[i] = b; nZ[i] = c < 4 ? 4 : c; } }   // corner normals are unit length * 127 and close together: no need to normalise between them
    else for (x = xs; x < xe; x++, i++, z += zx, u += ux, v += vx) { if (z <= zb[i]) continue; zb[i] = z; mt[i] = m; tn[i] = TINT8; nX[i] = fx; nY[i] = fy; nZ[i] = fz; pu[i] = u; pv[i] = v; } }
}
const m3 = () => new Float64Array(9);
function rotBTS(o, bend, twist, side) { // Ry(twist) * Rz(-bend) * Rx(side)
  const cy = cos(twist), sy = sin(twist), cz = cos(-bend), sz = sin(-bend), cx = cos(side), sx = sin(side);
  // Rz*Rx
  const a00 = cz, a01 = -sz * cx, a02 = sz * sx, a10 = sz, a11 = cz * cx, a12 = -cz * sx, a20 = 0, a21 = sx, a22 = cx;
  o[0] = cy * a00 + sy * a20; o[1] = cy * a01 + sy * a21; o[2] = cy * a02 + sy * a22; o[3] = a10; o[4] = a11; o[5] = a12; o[6] = -sy * a00 + cy * a20; o[7] = -sy * a01 + cy * a21; o[8] = -sy * a02 + cy * a22; }
function mmul(o, a, b) { const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8];
  for (let c = 0; c < 3; c++) { const b0 = b[c], b1 = b[3 + c], b2 = b[6 + c]; o[c] = a0 * b0 + a1 * b1 + a2 * b2; o[3 + c] = a3 * b0 + a4 * b1 + a5 * b2; o[6 + c] = a6 * b0 + a7 * b1 + a8 * b2; } }

const J = new Float64Array(600);

function jset(o, mx, b, x, y, z) { J[o] = J[b] + mx[0] * x + mx[1] * y + mx[2] * z; J[o + 1] = J[b + 1] + mx[3] * x + mx[4] * y + mx[5] * z; J[o + 2] = J[b + 2] + mx[6] * x + mx[7] * y + mx[8] * z; }
/* two-bone IK: root a, target t (moved in if out of reach), lengths, pole direction; writes the middle joint to j */
function ik2(a, t, j, l1, l2, px, py, pz) {
  let dx = J[t] - J[a], dy = J[t + 1] - J[a + 1], dz = J[t + 2] - J[a + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; const mxl = l1 + l2 - 0.02;
  dx /= d; dy /= d; dz /= d; if (d > mxl) { d = mxl; J[t] = J[a] + dx * d; J[t + 1] = J[a + 1] + dy * d; J[t + 2] = J[a + 2] + dz * d; }
  const aa = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = sqrt(max(0, l1 * l1 - aa * aa)), pd = px * dx + py * dy + pz * dz; px -= dx * pd; py -= dy * pd; pz -= dz * pd; const pl = sqrt(px * px + py * py + pz * pz) || 1;
  J[j] = J[a] + dx * aa + px / pl * hh; J[j + 1] = J[a + 1] + dy * aa + py / pl * hh; J[j + 2] = J[a + 2] + dz * aa + pz / pl * hh; }
/* plate forms: meshes shaded smooth round the part and faceted from band to band, so a plate has a soft gradient across it and a hard edge where the next plate begins
   loft: rings round the bone's up axis, each [y, cx, front radius, back radius, side radius, keel]; prism: a limb plate between two points; pbox: a tapered slab (flat faces)
   RB holds a vertex as x y z u (u = the way round, in units); HB the length of each band in units; NBD the band's own corner normals */
const RB = new Float64Array(4 * 26 * 24), NBD = new Float64Array(3 * 26), HB = new Float64Array(24), CS = {}, NV = new Float64Array(3 * 26 * 24); let SMV = 0;   // SMV: skin, not plate: one normal per vertex, smooth along the form as well as round it
function cst(n) { let t = CS[n]; if (!t) { t = CS[n] = new Float64Array(n * 2); for (let k = 0; k < n; k++) { t[k * 2] = cos(TAU * k / n); t[k * 2 + 1] = sin(TAU * k / n); } } return t; }
function mdet(m) { return m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]) < 0 ? 1 : -1; }   // a mirrored bone frame turns the ring the other way
function capf(o, n, m) { TU[1] = TU[3] = TU[5] = 0; for (let k = 1; k < n - 1; k++) { const b = o + k * 4, c = b + 4; TU[0] = RB[o + 3]; TU[2] = RB[b + 3]; TU[4] = RB[c + 3]; rTri(RB[o], RB[o + 1], RB[o + 2], RB[b], RB[b + 1], RB[b + 2], RB[c], RB[c + 1], RB[c + 2], m, 0, m); } }
function rings(nr, n, ms, mf, caps, flat, wd) {    // wd: which way round the ring runs (lofts and slabs -1, limb plates 1)
  if (SMV && !flat) for (let i = 0; i < nr; i++) { const ia = (i > 0 ? i - 1 : i) * n * 4, ib = (i < nr - 1 ? i + 1 : i) * n * 4, r = i * n * 4; for (let k = 0; k < n; k++) { const kp = (k + 1) % n * 4, km = (k + n - 1) % n * 4, tx = RB[r + kp] - RB[r + km], ty = RB[r + kp + 1] - RB[r + km + 1], tz = RB[r + kp + 2] - RB[r + km + 2], sx = RB[ib + k * 4] - RB[ia + k * 4], sy = RB[ib + k * 4 + 1] - RB[ia + k * 4 + 1], sz = RB[ib + k * 4 + 2] - RB[ia + k * 4 + 2];
      const nx = ty * sz - tz * sy, ny = tz * sx - tx * sz, nz = tx * sy - ty * sx, l = 127 / (sqrt(nx * nx + ny * ny + nz * nz) || 1), o = (i * n + k) * 3; NV[o] = nx * l; NV[o + 1] = ny * l; NV[o + 2] = nz * l; } }
  for (let i = 0; i < nr - 1; i++) { const m0 = typeof ms === 'number' ? ms : ms[i]; if (!m0) continue; const r0 = i * n * 4, r1 = r0 + n * 4, sb = HB[i] < 3.2, v0 = i * 8 + (sb ? 6 : 0), v1 = v0 + (sb ? (HB[i] < 1.9 ? HB[i] : 1.9) : HB[i] < VCP ? HB[i] : VCP);   // a short band is too small for a rim of its own: it starts in the plain zone
    if (!flat) for (let k = 0; k < n; k++) { const kp = (k + 1) % n * 4, km = (k + n - 1) % n * 4, a = r0 + k * 4, b = r1 + k * 4;   // corner normals of this band: the tangent round it x the tangent along it
        const tx = RB[r0 + kp] - RB[r0 + km] + RB[r1 + kp] - RB[r1 + km], ty = RB[r0 + kp + 1] - RB[r0 + km + 1] + RB[r1 + kp + 1] - RB[r1 + km + 1], tz = RB[r0 + kp + 2] - RB[r0 + km + 2] + RB[r1 + kp + 2] - RB[r1 + km + 2], sx = RB[b] - RB[a], sy = RB[b + 1] - RB[a + 1], sz = RB[b + 2] - RB[a + 2];
        const nx = ty * sz - tz * sy, ny = tz * sx - tx * sz, nz = tx * sy - ty * sx, l = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); NBD[k * 3] = nx * l; NBD[k * 3 + 1] = ny * l; NBD[k * 3 + 2] = nz * l; }
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, a = r0 + k * 4, b = r0 + k2 * 4, c = r1 + k2 * 4, d = r1 + k * 4;
      const w = (RB[b] - RB[a]) * (RB[d + 1] - RB[a + 1]) - (RB[b + 1] - RB[a + 1]) * (RB[d] - RB[a]) + (RB[c] - RB[b]) * (RB[d + 1] - RB[b + 1]) - (RB[c + 1] - RB[b + 1]) * (RB[d] - RB[b]); if (w * wd > 0) continue;   // faces away
      const m = mf ? mf(i, k, m0) : m0; if (!m) continue; const ua = RB[a + 3], ud = RB[d + 3], ub = k2 ? RB[b + 3] : ua + ua - RB[a - 1], uc = k2 ? RB[c + 3] : ud + ud - RB[d - 1];   // the round's own seam must not run u backwards
      if (flat) { TU[0] = ua; TU[1] = v0; TU[2] = ub; TU[3] = v0; TU[4] = uc; TU[5] = v1; rTri(RB[a], RB[a + 1], RB[a + 2], RB[b], RB[b + 1], RB[b + 2], RB[c], RB[c + 1], RB[c + 2], m, 0, m); TU[2] = uc; TU[3] = v1; TU[4] = ud; rTri(RB[a], RB[a + 1], RB[a + 2], RB[c], RB[c + 1], RB[c + 2], RB[d], RB[d + 1], RB[d + 2], m, 0, m); continue; }
      // the face's own normal points at the eye; the corner normals are turned to its side
      const e1x = RB[b] - RB[a], e1y = RB[b + 1] - RB[a + 1], e1z = RB[b + 2] - RB[a + 2], e2x = RB[d] - RB[a], e2y = RB[d + 1] - RB[a + 1], e2z = RB[d + 2] - RB[a + 2]; let fx = e1y * e2z - e1z * e2y, fy = e1z * e2x - e1x * e2z, fz = e1x * e2y - e1y * e2x; if (fz < 0) { fx = -fx; fy = -fy; fz = -fz; }
      if (SMV) { const qa = (i * n + k) * 3, qb = (i * n + k2) * 3, qc = qb + n * 3, qd = qa + n * 3, ga = NV[qa] * fx + NV[qa + 1] * fy + NV[qa + 2] * fz < 0 ? -1 : 1, gb = NV[qb] * fx + NV[qb + 1] * fy + NV[qb + 2] * fz < 0 ? -1 : 1, gc = NV[qc] * fx + NV[qc + 1] * fy + NV[qc + 2] * fz < 0 ? -1 : 1, gd = NV[qd] * fx + NV[qd + 1] * fy + NV[qd + 2] * fz < 0 ? -1 : 1;
        TN[0] = NV[qa] * ga; TN[1] = NV[qa + 1] * ga; TN[2] = NV[qa + 2] * ga; TN[3] = NV[qb] * gb; TN[4] = NV[qb + 1] * gb; TN[5] = NV[qb + 2] * gb; TN[6] = NV[qc] * gc; TN[7] = NV[qc + 1] * gc; TN[8] = NV[qc + 2] * gc; TU[0] = ua; TU[1] = v0; TU[2] = ub; TU[3] = v0; TU[4] = uc; TU[5] = v1;
        rTri(RB[a], RB[a + 1], RB[a + 2], RB[b], RB[b + 1], RB[b + 2], RB[c], RB[c + 1], RB[c + 2], m, 2, m);
        TN[3] = TN[6]; TN[4] = TN[7]; TN[5] = TN[8]; TN[6] = NV[qd] * gd; TN[7] = NV[qd + 1] * gd; TN[8] = NV[qd + 2] * gd; TU[2] = uc; TU[3] = v1; TU[4] = ud; TU[5] = v1;
        rTri(RB[a], RB[a + 1], RB[a + 2], RB[c], RB[c + 1], RB[c + 2], RB[d], RB[d + 1], RB[d + 2], m, 2, m); continue; }
      const sA = NBD[k * 3] * fx + NBD[k * 3 + 1] * fy + NBD[k * 3 + 2] * fz < 0 ? -127 : 127, sB = NBD[k2 * 3] * fx + NBD[k2 * 3 + 1] * fy + NBD[k2 * 3 + 2] * fz < 0 ? -127 : 127;
      const ax = NBD[k * 3] * sA, ay = NBD[k * 3 + 1] * sA, az = NBD[k * 3 + 2] * sA, bx = NBD[k2 * 3] * sB, by = NBD[k2 * 3 + 1] * sB, bz = NBD[k2 * 3 + 2] * sB;
      TN[0] = ax; TN[1] = ay; TN[2] = az; TN[3] = bx; TN[4] = by; TN[5] = bz; TN[6] = bx; TN[7] = by; TN[8] = bz; TU[0] = ua; TU[1] = v0; TU[2] = ub; TU[3] = v0; TU[4] = uc; TU[5] = v1;
      rTri(RB[a], RB[a + 1], RB[a + 2], RB[b], RB[b + 1], RB[b + 2], RB[c], RB[c + 1], RB[c + 2], m, 2, m);
      TN[6] = ax; TN[7] = ay; TN[8] = az; TU[2] = uc; TU[3] = v1; TU[4] = ud; TU[5] = v1;
      rTri(RB[a], RB[a + 1], RB[a + 2], RB[c], RB[c + 1], RB[c + 2], RB[d], RB[d + 1], RB[d + 2], m, 2, m); } }
  if (caps & 1) capf(0, n, typeof ms === 'number' ? ms : ms[0] || ms[1]);
  if (caps & 2) capf((nr - 1) * n * 4, n, typeof ms === 'number' ? ms : ms[nr - 2] || ms[nr - 3]); }
function loft(mx, b, ox, oy, oz, R, n, ms, caps, mf) { const T = cst(n), nr = R.length / 6;
  for (let i = 0; i < nr; i++) { const y = R[i * 6] + oy, cx = R[i * 6 + 1] + ox, rf = R[i * 6 + 2], rb = R[i * 6 + 3], rz = R[i * 6 + 4], kf = R[i * 6 + 5], arc = TAU * (rf + rb + rz * 2) * 0.25 / n;
    if (i) { const dy = R[i * 6] - R[i * 6 - 6], dr = rz - R[i * 6 - 2]; HB[i - 1] = sqrt(dy * dy + dr * dr); }
    for (let k = 0; k < n; k++) { const c = T[k * 2], lx = cx + (c >= 0 ? c * rf : c * rb) + (k === 0 ? kf : 0), lz = oz + T[k * 2 + 1] * rz; tv(J[b] + mx[0] * lx + mx[1] * y + mx[2] * lz, J[b + 1] + mx[3] * lx + mx[4] * y + mx[5] * lz, J[b + 2] + mx[6] * lx + mx[7] * y + mx[8] * lz); const o = (i * n + k) * 4; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; RB[o + 3] = (k + k <= n ? k : k - n) * arc; } }   /* u is the way round from the front line, signed */
  rings(nr, n, ms, mf, caps, 0, R[R.length - 6] < R[0] ? -mdet(mx) : mdet(mx)); }
function prism(ax, ay, az, bx, by, bz, r0, rm, r1, rfx, rfy, rfz, kf, n, m, caps) { r0 *= LK; r1 *= LK; if (rm > 0) rm *= LK; const T = cst(n); let ux = bx - ax, uy = by - ay, uz = bz - az; const l = sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l;
  let d = rfx * ux + rfy * uy + rfz * uz, e1x = rfx - ux * d, e1y = rfy - uy * d, e1z = rfz - uz * d, el = sqrt(e1x * e1x + e1y * e1y + e1z * e1z); if (el < 0.05) { e1x = uy; e1y = -ux; e1z = 0; el = sqrt(e1x * e1x + e1y * e1y) || 1; if (el < 0.05) { e1x = 1; e1y = 0; e1z = 0; el = 1; } } e1x /= el; e1y /= el; e1z /= el;
  const e2x = uy * e1z - uz * e1y, e2y = uz * e1x - ux * e1z, e2z = ux * e1y - uy * e1x, nr = rm > 0 ? 3 : 2, arc = TAU * (r0 > r1 ? r0 : r1) / n; HB[0] = HB[1] = nr === 3 ? l * 0.5 : l;
  for (let i = 0; i < nr; i++) { const t = nr === 3 ? i * 0.5 : i, r = nr === 3 ? (i === 0 ? r0 : i === 1 ? rm : r1) : i ? r1 : r0, cx = ax + ux * l * t, cy = ay + uy * l * t, cz = az + uz * l * t;
    for (let k = 0; k < n; k++) { const c = T[k * 2] * (r + (k === 0 ? kf * (r / (r0 > r1 ? r0 : r1)) : 0)), s = T[k * 2 + 1] * r; tv(cx + e1x * c + e2x * s, cy + e1y * c + e2y * s, cz + e1z * c + e2z * s); const o = (i * n + k) * 4; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; RB[o + 3] = k * arc; } }
  rings(nr, n, m, null, caps === undefined ? 3 : caps, 0, 1); }
function pbox(mx, b, ox, oy, oz, hx, hy, hz, tpx, tpz, m) { HB[0] = hy * 2; for (let i = 0; i < 2; i++) { const y = oy + (i ? hy : -hy), sx = i ? hx * tpx : hx, sz = i ? hz * tpz : hz; for (let k = 0; k < 4; k++) { const lx = ox + (k === 0 || k === 3 ? sx : -sx), lz = oz + (k < 2 ? sz : -sz); tv(J[b] + mx[0] * lx + mx[1] * y + mx[2] * lz, J[b + 1] + mx[3] * lx + mx[4] * y + mx[5] * lz, J[b + 2] + mx[6] * lx + mx[7] * y + mx[8] * lz); const o = (i * 4 + k) * 4; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; RB[o + 3] = k === 0 ? 0 : k === 1 ? hz * 2 : k === 2 ? hz * 2 + hx * 2 : hz * 4 + hx * 2; } } rings(2, 4, m, null, 3, 1, mdet(mx)); }
/* joints are kept in the part's own view space (x right, y up, z toward the eye), the part's anchor at the origin */
function cseg(a, b, ra, rb, m) { tv(J[a], J[a + 1], J[a + 2]); const x = TX, y = TY, z = TZ; tv(J[b], J[b + 1], J[b + 2]); rSeg(x, y, z, ra * S, TX, TY, TZ, rb * S, m); }
function csegp(x1, y1, z1, x2, y2, z2, ra, rb, m) { tv(x1, y1, z1); const x = TX, y = TY, z = TZ; tv(x2, y2, z2); rSeg(x, y, z, ra * S, TX, TY, TZ, rb * S, m); }
/* an ellipsoid on a bone frame: centre offset (ox, oy, oz) and radii along the frame's axes */
function cell(mx, b, ox, oy, oz, rx, ry, rz, m) {
  tv(J[b] + mx[0] * ox + mx[1] * oy + mx[2] * oz, J[b + 1] + mx[3] * ox + mx[4] * oy + mx[5] * oz, J[b + 2] + mx[6] * ox + mx[7] * oy + mx[8] * oz);
  EA[0] = S * mx[0] * rx; EA[1] = -S * mx[3] * rx; EA[2] = mx[6] * rx * S;
  EA[3] = S * mx[1] * ry; EA[4] = -S * mx[4] * ry; EA[5] = mx[7] * ry * S;
  EA[6] = S * mx[2] * rz; EA[7] = -S * mx[5] * rz; EA[8] = mx[8] * rz * S; rEll(TX, TY, TZ, m); }
/* a point on a bone frame -> joint slot o */
function jpt(o, mx, b, x, y, z) { J[o] = J[b] + mx[0] * x + mx[1] * y + mx[2] * z; J[o + 1] = J[b + 1] + mx[3] * x + mx[4] * y + mx[5] * z; J[o + 2] = J[b + 2] + mx[6] * x + mx[7] * y + mx[8] * z; }
/* rotations: rx about the picture's x axis (+ = the top comes toward the eye), ry about the vertical (+ = his left side comes forward), rz in the picture plane (+ = anticlockwise) */
function rotXYZ(o, ax, ay, az) { const cx = cos(ax), sx = sin(ax), cy = cos(ay), sy = sin(ay), cz = cos(az), sz = sin(az);
  // Rz * Ry * Rx
  o[0] = cz * cy; o[1] = cz * sy * sx - sz * cx; o[2] = cz * sy * cx + sz * sx; o[3] = sz * cy; o[4] = sz * sy * sx + cz * cx; o[5] = sz * sy * cx - cz * sx; o[6] = -sy; o[7] = cy * sx; o[8] = cy * cx; }
function mcopy(o, a) { for (let i = 0; i < 9; i++) o[i] = a[i]; }
function mident(o) { o[0] = o[4] = o[8] = 1; o[1] = o[2] = o[3] = o[5] = o[6] = o[7] = 0; }
/* a frame whose y axis runs from a to b (joint slots) and whose x axis is as near the given forward as it can be: for limbs */
function frameY(o, ax, ay, az, bx, by, bz, fx, fy, fz) { let ux = bx - ax, uy = by - ay, uz = bz - az; const l = sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l; const d = fx * ux + fy * uy + fz * uz; let ex = fx - ux * d, ey = fy - uy * d, ez2 = fz - uz * d, el = sqrt(ex * ex + ey * ey + ez2 * ez2); if (el < 1e-4) { ex = 1; ey = 0; ez2 = 0; el = 1; } ex /= el; ey /= el; ez2 /= el;
  o[0] = ex; o[3] = ey; o[6] = ez2; o[1] = ux; o[4] = uy; o[7] = uz; o[2] = ey * uz - ez2 * uy; o[5] = ez2 * ux - ex * uz; o[8] = ex * uy - ey * ux; return l; }
/* a flat polygon fan given by joint slots (n corners in Q-like list PL), one normal: for blades and plates */
const PL = new Float64Array(3 * 64), PU = new Float64Array(2 * 64);
function ppt(k, mx, b, x, y, z, u, v) { tv(J[b] + mx[0] * x + mx[1] * y + mx[2] * z, J[b + 1] + mx[3] * x + mx[4] * y + mx[5] * z, J[b + 2] + mx[6] * x + mx[7] * y + mx[8] * z); PL[k * 3] = TX; PL[k * 3 + 1] = TY; PL[k * 3 + 2] = TZ; PU[k * 2] = u; PU[k * 2 + 1] = v; }
function ptri(a, b, c, m) { TU[0] = PU[a * 2]; TU[1] = PU[a * 2 + 1]; TU[2] = PU[b * 2]; TU[3] = PU[b * 2 + 1]; TU[4] = PU[c * 2]; TU[5] = PU[c * 2 + 1]; rTri(PL[a * 3], PL[a * 3 + 1], PL[a * 3 + 2], PL[b * 3], PL[b * 3 + 1], PL[b * 3 + 2], PL[c * 3], PL[c * 3 + 1], PL[c * 3 + 2], m, 0, m); }
function pquad(a, b, c, d, m) { ptri(a, b, c, m); ptri(a, c, d, m); }
/* ───────────── materials ───────────── */
const hx3 = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const NM = 40, MS = 16, MC = new Float32Array(NM * MS);
// shadow, mid, light, specular amount, specular threshold, rim amount, emissive (1 = unlit), detail kind, light floor
const MATS = [null,
  ['#24171d', '#5a3f36', '#b08a62', 0.10, 0.955, 1.0, 0, 1, 0],      // 1 sinew: his bare hide, grey-brown
  ['#24171d', '#5a3f36', '#b08a62', 0.10, 0.955, 1.0, 0, 1, 0],      // 2 sinew, second id (a line is drawn where two ids overlap)
  ['#12111b', '#34323f', '#6e6c88', 0.75, 0.930, 1.0, 0, 2, 0],      // 3 black iron: bands, cuffs, the brow
  ['#1a1929', '#55536f', '#a8a6c2', 0.90, 0.920, 1.0, 0, 3, 0],      // 4 worn iron, lighter: rivets, rings, buckle, trim
  ['#40301c', '#86703f', '#d2bc82', 0.00, 1.000, 0.7, 0, 4, 0],      // 5 hemp
  ['#231610', '#56371f', '#a0744a', 0.00, 1.000, 0.6, 0, 5, 0],      // 6 old timber
  ['#141012', '#352a2b', '#645048', 0.05, 0.970, 0.8, 0, 6, 0],      // 7 hood: stitched hide
  ['#150d15', '#3a2230', '#66404a', 0.06, 0.965, 0.7, 0, 7, 0],      // 8 apron: oxblood leather, dark and cool
  ['#15141f', '#373548', '#5f5d7a', 0.60, 0.930, 1.0, 0, 8, 0],      // 9 blade flat
  ['#5a5874', '#a09ebc', '#f2f2ff', 1.00, 0.880, 1.0, 0, 9, 0],      // 10 ground bevel
  ['#8fe8b8', '#8fe8b8', '#c8ffe0', 0, 1, 0, 1, 0, 0],               // 11 eyes (set per phase)
  ['#040306', '#09070d', '#14101a', 0, 1, 0.0, 0, 0, 0],             // 12 the dark of a slit
  ['#ff9a3a', '#ffb858', '#fff0c0', 0, 1, 0, 1, 0, 0],               // 13 lantern flame
  ['#120a08', '#2e1c16', '#5c3c28', 0.05, 0.970, 0.6, 0, 10, 0],     // 14 strap leather
  ['#24171d', '#5a3f36', '#b08a62', 0.10, 0.955, 1.0, 0, 1, 0.2],    // 15 sinew of the hands: never lost in shade
  ['#40301c', '#86703f', '#d2bc82', 0.00, 1.000, 0.7, 0, 11, 0],     // 16 hemp wound round a limb (the turns run across the axis)
  ['#2a1d1f', '#5e4840', '#99806a', 0.15, 0.950, 1.0, 0, 0, 0.2],    // 17 nails
  ['#12111b', '#34323f', '#6e6c88', 0.75, 0.930, 1.0, 0, 12, 0],     // 18 iron chain and plain iron (no rim)
  ['#2c1e10', '#6a4a22', '#b8873e', 0.70, 0.910, 0.8, 0, 0, 0],      // 19 dull brass: lantern cap
  ['#141012', '#352a2b', '#645048', 0.05, 0.970, 0.8, 0, 13, 0],     // 20 hood mantle: the same hide, hanging in folds
  ['#231610', '#56371f', '#a0744a', 0.00, 1.000, 0.6, 0, 14, 0],     // 21 timber, plain faces
  ['#141012', '#352a2b', '#645048', 0.05, 0.970, 0.8, 0, 15, 0],     // 22 hood, the panel over the mouth: breathing slits
  ['#24171d', '#5a3f36', '#b08a62', 0.10, 0.955, 1.0, 0, 1, 0.2],    // 23 sinew of the hands, second id
  ['#1c1418', '#48342e', '#866a50', 0.06, 0.960, 1.0, 0, 1, 0.12],   // 24 the forearms: the same hide, darker with dirt and old blood, never lost in shade
  ['#1c1418', '#463632', '#7e6a56', 0.06, 0.960, 1.0, 0, 1, 0.12],   // 25 forearm, second id
  ['#24171d', '#5a3f36', '#b08a62', 0.10, 0.955, 1.0, 0, 16, 0.2],    // 26 the palm, with its lines
  ['#0c0608', '#1c0d10', '#34181a', 0, 1, 0.0, 0, 0, 0],             // 27 an old wound, closed
  ['#3a0c0c', '#8a2216', '#c8482a', 0, 1, 0.0, 0, 0, 0.3],           // 28 a fresh one
  /* Pestdoktorn (act 1) */
  ['#1b1612', '#4c4332', '#93835a', 0.10, 0.955, 1.0, 0, 13, 0],     // 29 waxed cloth: the coat, hanging in folds
  ['#08070e', '#1b1a26', '#3e4338', 0.04, 0.970, 0.8, 0, 0, 0],      // 30 the coat's lining and the hat's felt
  ['#22110a', '#5e3f26', '#b08a52', 0.10, 0.950, 1.0, 0, 0, 0.1],    // 31 mask leather
  ['#2e1d13', '#86633c', '#d0a868', 0.06, 0.960, 1.0, 0, 1, 0.2],    // 32 the gloves: pale hide over long bones
  ['#2e1d13', '#8c6a42', '#d6b074', 0.06, 0.960, 1.0, 0, 16, 0.2],   // 33 the palm of a glove
  ['#1b1612', '#463e30', '#83754f', 0.08, 0.960, 1.0, 0, 0, 0.1],    // 34 the sleeves: the same cloth, plain
  ['#3a4a0e', '#b4dc32', '#f4ffb0', 0, 1, 0, 1, 0, 0],               // 35 what the vials hold: lit from inside
  ['#0a1410', '#1e3a2c', '#5c9a78', 0.90, 0.900, 1.0, 0, 0, 0.1],    // 36 dark glass
  ['#3a2810', '#8e6626', '#e6b650', 0.85, 0.900, 0.9, 0, 0, 0.1],    // 37 brass
  ['#0e0c14', '#2b2932', '#585868', 0.00, 1.000, 0.7, 0, 11, 0],     // 38 the ringed cowl of the neck
  ['#2a1a12', '#76552f', '#bc9458', 0.06, 0.960, 1.0, 0, 1, 0.2],    // 39 glove, second id
];
let RIMC = [156, 207, 168], MATV = 1;
function setMats() { for (let m = 1; m < MATS.length; m++) { const d = MATS[m], o = m * MS; for (let k = 0; k < 3; k++) { const c = hx3(d[k]); MC[o + k * 3] = c[0]; MC[o + k * 3 + 1] = c[1]; MC[o + k * 3 + 2] = c[2]; } MC[o + 9] = d[3]; MC[o + 10] = d[4]; MC[o + 11] = d[5]; MC[o + 12] = d[6]; MC[o + 14] = d[7]; MC[o + 13] = d[8]; } MATV++; }
setMats();
function setMatCol(m, a, b, c) { const o = m * MS, A = hx3(a), Bc = hx3(b), C = hx3(c); if (MC[o] === A[0] && MC[o + 1] === A[1] && MC[o + 2] === A[2] && MC[o + 6] === C[0] && MC[o + 7] === C[1]) return; for (let j = 0; j < 3; j++) { MC[o + j] = A[j]; MC[o + 3 + j] = Bc[j]; MC[o + 6 + j] = C[j]; } MATV++; }

/* ───────────── shading ─────────────
   One source for both renderers: the lines below are a small common subset of script and GLSL (declarations are float / int / bool, every number has a
   decimal point, Z(dx, dy) and MT(dx, dy) read depth and material at an offset in samples, MC(k) reads the sample's material record). It is turned into
   a script function for the sample buffer and into the fragment shader of the WebGL pass.
   In: m (material), z, nx ny nz, u v (surface coordinates), tint (hit flash 0..1). Out: r g b (0..255).
   Per sample: key light from the upper left over three soft tones, creases and overlaps darkened (two rings of depth taps), a cast shadow of part on
   part, specular, the material's own detail from its surface coordinates, a bevel light on edges that face the light, a dark seam between two kinds,
   the moon rim, ink at depth steps. GK scales the reach of creases and shadows to the size of the forms. */
const LN = hypot(0.5, 0.85, 0.12), LX = -0.5 / LN, LY = -0.85 / LN, LZ = 0.12 / LN, HL = sqrt(LX * LX + LY * LY + (LZ + 1) * (LZ + 1)), HX = LX / HL, HY = LY / HL, HZ = (LZ + 1) / HL;
const F6 = v => v.toFixed(6);
const SHADE_SRC = `
float r = 0.0, g = 0.0, b = 0.0;
if (MC(12) > 0.5) { float k = clamp(0.25 + 0.75 * nz * nz, 0.0, 1.0); r = MC(0) + (MC(6) - MC(0)) * k; g = MC(1) + (MC(7) - MC(1)) * k; b = MC(2) + (MC(8) - MC(2)) * k; }
else {
  float d = nx * ${F6(LX)} + ny * ${F6(LY)} + nz * ${F6(LZ)}; int dc = int(MC(14) + 0.5);
  float d0 = (Z(-a, 0) - z) * iS, d1 = (Z(a, 0) - z) * iS, d2 = (Z(0, -a) - z) * iS, d3 = (Z(0, a) - z) * iS;
  float occ = 0.0, big = 0.0, q = 0.0;
  q = d0 - 0.35; if (q > 0.0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; }
  q = d1 - 0.35; if (q > 0.0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; }
  q = d2 - 0.35; if (q > 0.0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; }
  q = d3 - 0.35; if (q > 0.0) { occ += (q > 1.6 ? 1.6 : q) * 0.6; if (q > big) big = q; }
  occ *= 0.12;
  q = (Z(-a2, -a2) - z) * iS - 1.2; if (q > 0.0) occ += (q > 3.0 ? 3.0 : q) * 0.055;
  q = (Z(a2, -a2) - z) * iS - 1.2; if (q > 0.0) occ += (q > 3.0 ? 3.0 : q) * 0.055;
  float lit = d;
  if (d > -0.1) { float sh = (Z(s1x, s1y) - z) * iS - 1.5; if (sh > 0.0) lit -= (sh > 1.0 ? 1.0 : sh) * 0.7; sh = (Z(s2x, s2y) - z) * iS - 2.6; if (sh > 0.0) lit -= (sh > 1.0 ? 1.0 : sh) * 0.5; else { sh = (Z(s3x, s3y) - z) * iS - 4.5; if (sh > 0.0) lit -= (sh > 1.0 ? 1.0 : sh) * 0.45; } }
  float lf = MC(13); if (lf > 0.0 && lit < lf) lit = lf;
  float al = 1.0, hl = 0.0, tr = 0.0, spk = 1.0, dk = 0.0;
  float au = abs(u), vm = v - floor(v * 0.125) * 8.0;
  if (dc == 2 || dc == 3) {
    if (vm < 1.5) al = 1.3; else if (vm < 2.0) al = 0.45;
    else if (vm < 6.0) { al = 1.04 - 0.03 * vm; float cu = (fract(u / 7.0) - 0.5) * 7.0, cv = vm - 3.9, dd = cu * cu + cv * cv; if (dd < 3.0) { float hx = cu + 0.55, hy = cv + 0.55; if (hx * hx + hy * hy < 0.75) hl = 0.75; else al = 0.55; } else if (dd < 4.3) al = 0.6; }
    else { if (fract(u * 0.06 + vm * 0.2) < 0.05) al = 1.25; }
    if (dc == 3) spk = 1.3; }
  else if (dc == 4) { float f = fract(u * 0.36 + v * 0.42); al = f < 0.12 ? 0.5 : (f < 0.62 ? 0.84 + 0.5 * (f - 0.12) : 1.12 - 0.5 * (f - 0.62)); }
  else if (dc == 11) { float w = u * 0.4, f = fract(w); al = f < 0.14 ? 0.45 : (f < 0.3 ? 1.15 : 0.82 + 0.3 * (f - 0.3)); float f2 = fract(v * 1.3 + floor(w) * 0.37); if (f2 < 0.12 && f > 0.3) al *= 0.7; }
  else if (dc == 5) { float w = u * 0.42 + 0.3 * sin(v * 0.07 + floor(u * 0.42) * 1.7), f = fract(w); al = f < 0.14 ? 0.62 : (f < 0.24 ? 1.16 : 0.96);
    float kc = floor(v / 58.0), ku = (v - (kc + 0.5) * 58.0) / 5.5, kx = (u - 5.0 - fract(kc * 0.618) * 11.0) / 2.8, kd = kx * kx + ku * ku; if (kd < 1.0) al = kd < 0.35 ? 0.45 : 0.72; else if (kd < 1.5) al = 1.12; }
  else if (dc == 14) { float f = fract((u + v) * 0.6); al = f < 0.2 ? 0.8 : 1.0; }
  else if (dc == 6 || dc == 15) { if (au < 0.8) al = 0.45; else if (au < 4.4 && vm > 2.2 && vm < 3.5) { al = 1.5; tr = 0.75; }
    if (dc == 15) { float f = au / 6.5, fr = (f - floor(f + 0.5)) * 6.5; if (au < 20.0 && vm > 0.8 && vm < 5.6) { if (fr > -1.4 && fr < 1.4) dk = 1.0; else if (fr >= 1.4 && fr < 2.3) al = 1.7; } } }
  else if (dc == 13) { float ff = fract(u * 0.16 + 0.12 * sin(v * 0.35)); al = 0.72 + 0.5 * (ff < 0.5 ? ff * 2.0 : 2.0 - ff * 2.0); }
  else if (dc == 7) { if (v < 1.2) al = 1.25; else if (v < 1.6) al = 0.55; else if (v > 2.2 && v < 2.75 && fract(u * 0.28) < 0.6) { al = 1.5; tr = 0.5; } }
  else if (dc == 16) { float hl2 = v - 0.34 + 0.2 * u + 0.25 * u * u, lf2 = sqrt((u + 0.95) * (u + 0.95) + (v + 0.25) * (v + 0.25)) - 0.8; if ((abs(hl2) < 0.045 && au < 0.78) || (abs(lf2) < 0.045 && v < 0.5 && v > -0.75) || (abs(v - 0.02 + 0.3 * u) < 0.035 && u > -0.25 && u < 0.7)) al = 0.5; }
  else if (dc == 9) spk = 1.2;
  else if (dc == 12) spk = 1.1;
  float w1 = clamp((lit + 0.1) * 14.0, 0.0, 1.0); w1 = w1 * w1 * (3.0 - 2.0 * w1);
  float w2 = clamp((lit - 0.42) * 14.0, 0.0, 1.0); w2 = w2 * w2 * (3.0 - 2.0 * w2);
  float cw = (0.95 + 0.07 * lit) * al;
  r = (MC(0) + (MC(3) - MC(0)) * w1 + (MC(6) - MC(3)) * w2) * cw; g = (MC(1) + (MC(4) - MC(1)) * w1 + (MC(7) - MC(4)) * w2) * cw; b = (MC(2) + (MC(5) - MC(2)) * w1 + (MC(8) - MC(5)) * w2) * cw;
  if (tr > 0.0) { float k = tr * (0.45 + 0.55 * w1); r += (210.0 - r) * k; g += (188.0 - g) * k; b += (130.0 - b) * k; }
  float sa = MC(9) * spk; if (sa > 0.0 && lit > 0.15) { float sp = (nx * ${F6(HX)} + ny * ${F6(HY)} + nz * ${F6(HZ)} - MC(10)) * 26.0; if (sp > 0.0) { sp = (sp > 1.0 ? 1.0 : sp) * (sa > 1.0 ? 1.0 : sa); r += (240.0 - r) * sp; g += (238.0 - g) * sp; b += (255.0 - b) * sp; } }
  if (dc > 1) { if (d2 < -0.55 && lit > -0.05) { float k = (dc == 4 || dc == 11 || dc == 6 || dc == 15 || dc == 13 || dc == 7 || dc == 10) ? 0.12 : ((dc == 5 || dc == 14) ? 0.2 : 0.42); if (k > hl) hl = k; }
    else { int mn = MT(bl, bl); float zn = Z(bl, bl); if (mn != 0 && mn != m && zn - z < 1.1 * S && z - zn < 1.1 * S) { r *= 0.55; g *= 0.55; b *= 0.6; } } }
  if (dk > 0.5) { r = 9.0; g = 6.0; b = 12.0; hl = 0.0; }
  if (hl > 0.0) { r += (236.0 - r) * hl; g += (234.0 - g) * hl; b += (255.0 - b) * hl; }
  if (occ > 0.0) { float k = 1.0 - (occ > 0.66 ? 0.66 : occ); r *= k; g *= k; b *= k * 1.03; }
  float f = (0.52 - nz) * 3.2; if (f > 0.0) { float side = (-nx * 0.62 - ny * 0.78 + 0.25) * 1.6; if (side > 0.0) { f = (f > 1.0 ? 1.0 : f) * (side > 1.0 ? 1.0 : side) * MC(11) * 0.8; r += (RR - r) * f; g += (RG - g) * f; b += (RB - b) * f; } }
  if (d1 < -2.6 || d3 < -2.6) { float k = MC(11) * 0.3; r += (RR - r) * k; g += (RG - g) * k; b += (RB - b) * k; }
  if (big > 1.15) { if ((Z(-wI, 0) - z) * iS1 > 1.1 * GK || (Z(wI, 0) - z) * iS1 > 1.1 * GK || (Z(0, -wI) - z) * iS1 > 1.1 * GK || (Z(0, wI) - z) * iS1 > 1.1 * GK) { r += (10.0 - r) * 0.82; g += (6.0 - g) * 0.82; b += (12.0 - b) * 0.82; } }
}
float tf = tint * (0.07 + 1.5 * (1.0 - nz) * (1.0 - nz));
if (tf > 1.0) tf = 1.0;
if (tf > 0.0) { r += (255.0 - r) * tf; g += (246.0 - g) * tf; b += (224.0 - b) * tf; }
`;
const INKC = [10, 6, 12];
let GK = 1.6, INKW = 0.6, SH_T = 0;
/* the numbers both renderers derive from S and GK */
const SU = { a: 1, a2: 2, wI: 1, bl: 1, s1x: 0, s1y: 0, s2x: 0, s2y: 0, s3x: 0, s3y: 0, iS: 1, iS1: 1 };
function shadeUni() { const k = S * GK; SU.a = max(1, round(0.8 * k)); SU.a2 = max(2, round(2.3 * k)); SU.wI = max(1, round(S * INKW)); SU.bl = max(1, round(S * 0.6)); SU.iS = 1 / k; SU.iS1 = 1 / S;
  SU.s1x = round(-0.56 * 1.6 * k); SU.s1y = round(-0.83 * 1.6 * k); SU.s2x = round(-0.56 * 3.4 * k); SU.s2y = round(-0.83 * 3.4 * k); SU.s3x = round(-0.56 * 6.2 * k); SU.s3y = round(-0.83 * 6.2 * k); }
/* script form */
const shadeJS = (() => { let s = SHADE_SRC.replace(/\b(float|int|bool)\s+(?=[A-Za-z_])/g, 'let ').replace(/\bZ\(([^(),]+),([^()]+)\)/g, 'zb[i + ($1) + ($2) * BW]').replace(/\bMT\(([^(),]+),([^()]+)\)/g, 'mt[i + ($1) + ($2) * BW]').replace(/\bMC\((\d+)\)/g, 'MC[o + $1]');
  const body = `const floor = Math.floor, abs = Math.abs, sin = Math.sin, clamp = (v, a, b) => v < a ? a : v > b ? b : v, fract = x => x - Math.floor(x), int = x => x | 0;
  const a = SU.a, a2 = SU.a2, wI = SU.wI, bl = SU.bl, s1x = SU.s1x, s1y = SU.s1y, s2x = SU.s2x, s2y = SU.s2y, s3x = SU.s3x, s3y = SU.s3y, iS = SU.iS, iS1 = SU.iS1, k127 = 1 / 127, k255 = 1 / 255;
  for (let y = Y0; y < Y1; y++) { let i = y * BW + X0; for (let x = X0; x < X1; x++, i++) { const m = mt[i]; if (!m) continue; const z = zb[i], o = m * 16, nx = nX[i] * k127, ny = nY[i] * k127, nz = nZ[i] * k127, u = pu[i], v = pv[i], tint = tn[i] * k255;
${s}
    col[i] = (0xff000000 | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0; } }
  const INK = (0xff000000 | (${INKC[2]} << 16) | (${INKC[1]} << 8) | ${INKC[0]}) >>> 0;
  for (let y = Y0; y < Y1; y++) { let i = y * BW + X0; for (let x = X0; x < X1; x++, i++) { if (!mt[i]) continue;
      if (!mt[i - 1]) for (let k = 1; k <= wI; k++) { if (mt[i - k]) break; col[i - k] = INK; }
      if (!mt[i + 1]) for (let k = 1; k <= wI; k++) { if (mt[i + k]) break; col[i + k] = INK; }
      if (!mt[i - BW]) for (let k = 1; k <= wI; k++) { if (mt[i - k * BW]) break; col[i - k * BW] = INK; }
      if (!mt[i + BW]) for (let k = 1; k <= wI; k++) { if (mt[i + k * BW]) break; col[i + k * BW] = INK; } } }`;
  return new Function('zb', 'mt', 'tn', 'nX', 'nY', 'nZ', 'pu', 'pv', 'col', 'MC', 'BW', 'X0', 'X1', 'Y0', 'Y1', 'SU', 'S', 'GK', 'T', 'RR', 'RG', 'RB', body); })();
/* ───────────── the WebGL2 renderer ─────────────
   The same three primitives, collected for one layer and drawn in two passes: geometry into two targets (normal + material; depth, surface
   coordinates, tint), then the shading pass above as a fragment shader. Triangles are triangles; swept balls and ellipsoids are screen boxes whose
   fragment program does what the script loops do per sample and writes its own depth. Buffer space is used unchanged (x right, y down, in samples). */
let gl = null, glCv = null, GLST = 0, glW = 0, glH = 0, glTry = 0, glMatV = 0, glErr = '';
const TMAX = 36000, TF = 11, VT = new Float32Array(TMAX * TF), SMAX = 3600, SF = 12, VSG = new Float32Array(SMAX * SF), EMAX = 700, EF = 17, VEL = new Float32Array(EMAX * EF);
let nT = 0, nS = 0, nE = 0, gx0 = 0, gy0 = 0, gx1 = 0, gy1 = 0;
const GLO = {};
function rTriG(x0, y0, z0, x1, y1, z1, x2, y2, z2, m, smooth, mb) {
  const e1x = x1 - x0, e1y = y1 - y0, e2x = x2 - x0, e2y = y2 - y0, det = e1x * e2y - e2x * e1y; if (abs(det) < 0.02 || nT + 3 > TMAX) return; const o = nT * TF, V = VT; nT += 3;
  { const a = min(x0, x1, x2), b = max(x0, x1, x2), c = min(y0, y1, y2), d = max(y0, y1, y2); if (a < gx0) gx0 = a; if (b > gx1) gx1 = b; if (c < gy0) gy0 = c; if (d > gy1) gy1 = d; }
  V[o] = x0; V[o + 1] = y0; V[o + 2] = z0; V[o + 11] = x1; V[o + 12] = y1; V[o + 13] = z1; V[o + 22] = x2; V[o + 23] = y2; V[o + 24] = z2;
  if (smooth) { const k = 1 / 127; for (let j = 0; j < 3; j++) { const q = o + j * 11 + 3; V[q] = TN[j * 3] * k; V[q + 1] = TN[j * 3 + 1] * k; V[q + 2] = TN[j * 3 + 2] * k; } }
  else { const id = 1 / det, zx = ((z1 - z0) * e2y - (z2 - z0) * e1y) * id, zy = ((z2 - z0) * e1x - (z1 - z0) * e2x) * id, k = 1 / sqrt(zx * zx + zy * zy + 1); for (let j = 0; j < 3; j++) { const q = o + j * 11 + 3; V[q] = -zx * k; V[q + 1] = -zy * k; V[q + 2] = k; } }
  for (let j = 0; j < 3; j++) { const q = o + j * 11 + 6; V[q] = TU[j * 2]; V[q + 1] = TU[j * 2 + 1]; V[q + 2] = m; V[q + 3] = CLIPY; V[q + 4] = TINT; } }
function rSegG(ax, ay, az, ra, bx, by, bz, rb, m) { if (nS >= SMAX) return; const dx = bx - ax, dy = by - ay; if (dx * dx + dy * dy < 0.04) { if (bz + rb > az + ra) { ax = bx; ay = by; az = bz; ra = rb; } bx = ax; by = ay; bz = az; rb = ra; }
  const o = nS * SF, V = VSG; nS++; { const R = (ra > rb ? ra : rb) + 1; if (min(ax, bx) - R < gx0) gx0 = min(ax, bx) - R; if (max(ax, bx) + R > gx1) gx1 = max(ax, bx) + R; if (min(ay, by) - R < gy0) gy0 = min(ay, by) - R; if (max(ay, by) + R > gy1) gy1 = max(ay, by) + R; } V[o] = ax; V[o + 1] = ay; V[o + 2] = az; V[o + 3] = ra; V[o + 4] = bx; V[o + 5] = by; V[o + 6] = bz; V[o + 7] = rb; V[o + 8] = m; V[o + 9] = UO; V[o + 10] = CLIPY; V[o + 11] = TINT; }
function rEllG(cx, cy, cz, m) { if (nE >= EMAX) return; const a0 = EA[0], a1 = EA[1], a2 = EA[2], b0 = EA[3], b1 = EA[4], b2 = EA[5], c0 = EA[6], c1 = EA[7], c2 = EA[8];
  const det = a0 * (b1 * c2 - b2 * c1) - b0 * (a1 * c2 - a2 * c1) + c0 * (a1 * b2 - a2 * b1); if (abs(det) < 1e-9) return; const id = 1 / det, o = nE * EF, V = VEL; nE++;
  V[o] = cx; V[o + 1] = cy; V[o + 2] = cz; V[o + 3] = m;
  V[o + 4] = (b1 * c2 - b2 * c1) * id; V[o + 5] = (c0 * b2 - b0 * c2) * id; V[o + 6] = (b0 * c1 - c0 * b1) * id;
  V[o + 7] = (c1 * a2 - a1 * c2) * id; V[o + 8] = (a0 * c2 - c0 * a2) * id; V[o + 9] = (c0 * a1 - a0 * c1) * id;
  V[o + 10] = (a1 * b2 - b1 * a2) * id; V[o + 11] = (b0 * a2 - a0 * b2) * id; V[o + 12] = (a0 * b1 - b0 * a1) * id;
  const ex = sqrt(a0 * a0 + b0 * b0 + c0 * c0) + 1, ey = sqrt(a1 * a1 + b1 * b1 + c1 * c1) + 1; V[o + 13] = ex; V[o + 14] = ey; if (cx - ex < gx0) gx0 = cx - ex; if (cx + ex > gx1) gx1 = cx + ex; if (cy - ey < gy0) gy0 = cy - ey; if (cy + ey > gy1) gy1 = cy + ey; V[o + 15] = CLIPY; V[o + 16] = TINT; }
const GL_HEAD = '#version 300 es\nprecision highp float; precision highp int;\n', GL_ZR = 'const float ZR = 24000.0;\n';
const GL_VT = GL_HEAD + GL_ZR + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aU; layout(location=3) in float aT; uniform vec2 uRes;
out vec3 vN; out vec3 vU; flat out vec3 vX;
void main() { gl_Position = vec4(aP.x / uRes.x * 2.0 - 1.0, aP.y / uRes.y * 2.0 - 1.0, -aP.z / ZR, 1.0); vN = aN; vU = vec3(aU.xy, aP.z); vX = vec3(aU.z, aU.w, aT); }`;
const GL_FT = GL_HEAD + `in vec3 vN; in vec3 vU; flat in vec3 vX; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main() { if (gl_FragCoord.y >= vX.y) discard; vec3 n = vN; if (n.z < 0.0315) n.z = 0.0315; o0 = vec4(n * 0.5 + 0.5, vX.x / 255.0); o1 = vec4(vU.z, vU.x, vU.y, vX.z); }`;
const GL_VS = GL_HEAD + `layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aX; uniform vec2 uRes;
flat out vec4 fA; flat out vec4 fB; flat out vec4 fX;
void main() { float R = max(aA.w, aB.w) + 1.0; vec2 d = aB.xy - aA.xy; float l = length(d); vec2 ax = l < 0.2 ? vec2(1.0, 0.0) : d / l, nr = vec2(-ax.y, ax.x), c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)), p = aA.xy + ax * mix(-R, l + R, c.x) + nr * mix(-R, R, c.y);   /* a box laid along the line, not round its extremes */
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, p.y / uRes.y * 2.0 - 1.0, 0.0, 1.0); fA = aA; fB = aB; fX = aX; }`;
const GL_FS = GL_HEAD + GL_ZR + `flat in vec4 fA; flat in vec4 fB; flat in vec4 fX; uniform float uS; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main() { vec2 p = gl_FragCoord.xy; if (p.y >= fX.z) discard; vec2 dl = fB.xy - fA.xy, pp = p - fA.xy; float l2 = dot(dl, dl), t = l2 < 0.04 ? 0.0 : clamp(dot(pp, dl) / l2, 0.0, 1.0);
  vec2 q = pp - t * dl; float r = fA.w + t * (fB.w - fA.w), d2 = dot(q, q); if (d2 >= r * r) discard; float hh = sqrt(r * r - d2), z = fA.z + t * (fB.z - fA.z) + hh, len = sqrt(l2);
  float u = fX.y + t * len / uS, v = l2 < 0.04 ? q.x / r : (pp.x * dl.y - pp.y * dl.x) / len / r;
  gl_FragDepth = 0.5 - 0.5 * z / ZR; o0 = vec4(vec3(q, hh) / r * 0.5 + 0.5, fX.x / 255.0); o1 = vec4(z, u, v, fX.w); }`;
const GL_VE = GL_HEAD + `layout(location=0) in vec4 aC; layout(location=1) in vec3 aI0; layout(location=2) in vec3 aI1; layout(location=3) in vec3 aI2; layout(location=4) in vec4 aX; uniform vec2 uRes;
flat out vec4 fC; flat out vec3 fI0; flat out vec3 fI1; flat out vec3 fI2; flat out vec2 fX;
void main() { vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0, p = aC.xy + c * aX.xy; gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, p.y / uRes.y * 2.0 - 1.0, 0.0, 1.0); fC = aC; fI0 = aI0; fI1 = aI1; fI2 = aI2; fX = aX.zw; }`;
const GL_FE = GL_HEAD + GL_ZR + `flat in vec4 fC; flat in vec3 fI0; flat in vec3 fI1; flat in vec3 fI2; flat in vec2 fX; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main() { vec2 p = gl_FragCoord.xy; if (p.y >= fX.x) discard; vec2 d = p - fC.xy; vec3 w = vec3(fI0.z, fI1.z, fI2.z), u = vec3(dot(fI0.xy, d), dot(fI1.xy, d), dot(fI2.xy, d));
  float wa = dot(w, w), b = dot(u, w), c = dot(u, u) - 1.0, ds = b * b - wa * c; if (ds <= 0.0) discard; float z = (-b + sqrt(ds)) / wa; vec3 q = u + z * w;
  vec3 n = normalize(vec3(fI0.x * q.x + fI1.x * q.y + fI2.x * q.z, fI0.y * q.x + fI1.y * q.y + fI2.y * q.z, fI0.z * q.x + fI1.z * q.y + fI2.z * q.z));
  float zz = fC.z + z; gl_FragDepth = 0.5 - 0.5 * zz / ZR; o0 = vec4(n * 0.5 + 0.5, fC.w / 255.0); o1 = vec4(zz, q.x, q.y, fX.y); }`;
const GL_VQ = GL_HEAD + `void main() { vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0; gl_Position = vec4(c, 0.0, 1.0); }`;
const GL_FQ = () => GL_HEAD + `uniform sampler2D uG0, uG1, uMat; uniform float S, GK, T, RR, RG, RB, iS, iS1; uniform int a, a2, wI, bl, s1x, s1y, s2x, s2y, s3x, s3y; out vec4 oC;
ivec2 P, SZ; float mc[16];
float zAt(ivec2 p) { return texelFetch(uG1, clamp(p, ivec2(0), SZ - 1), 0).x; }
int mAt(ivec2 p) { return int(texelFetch(uG0, clamp(p, ivec2(0), SZ - 1), 0).a * 255.0 + 0.5); }
void main() { SZ = textureSize(uG0, 0); P = ivec2(int(gl_FragCoord.x), SZ.y - 1 - int(gl_FragCoord.y)); vec4 g0 = texelFetch(uG0, P, 0); int m = int(g0.a * 255.0 + 0.5);
  if (m == 0) { bool ink = false; for (int k = 1; k <= wI; k++) { if (mAt(P + ivec2(k, 0)) != 0 || mAt(P - ivec2(k, 0)) != 0 || mAt(P + ivec2(0, k)) != 0 || mAt(P - ivec2(0, k)) != 0) { ink = true; break; } } oC = ink ? vec4(${INKC[0]}.0 / 255.0, ${INKC[1]}.0 / 255.0, ${INKC[2]}.0 / 255.0, 1.0) : vec4(0.0); return; }
  vec4 g1 = texelFetch(uG1, P, 0); float z = g1.x, u = g1.y, v = g1.z, tint = g1.w, nx = g0.x * 2.0 - 1.0, ny = g0.y * 2.0 - 1.0, nz = g0.z * 2.0 - 1.0;
  for (int k = 0; k < 4; k++) { vec4 t = texelFetch(uMat, ivec2(k, m), 0); mc[k * 4] = t.x; mc[k * 4 + 1] = t.y; mc[k * 4 + 2] = t.z; mc[k * 4 + 3] = t.w; }
` + SHADE_SRC.replace(/\bZ\(([^(),]+),([^()]+)\)/g, 'zAt(P + ivec2($1, $2))').replace(/\bMT\(([^(),]+),([^()]+)\)/g, 'mAt(P + ivec2($1, $2))').replace(/\bMC\((\d+)\)/g, 'mc[$1]') + `
  oC = vec4(min(vec3(r, g, b), 255.0) / 255.0, 1.0); }`;
function glProg(vs, fs, name) { const mkS = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(sh)); return sh; };
  const p = gl.createProgram(); gl.attachShader(p, mkS(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mkS(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ' link: ' + gl.getProgramInfoLog(p)); return p; }
function glInit() { glTry++; GLST = -1;
  try { if (typeof document === 'undefined' || !document.createElement) return false; glCv = document.createElement('canvas'); if (!glCv || !glCv.getContext) return false; glCv.width = 16; glCv.height = 16;
    gl = glCv.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl || !gl.getExtension || !gl.getExtension('EXT_color_buffer_float')) { gl = null; glErr = 'no webgl2 with float targets'; return false; }
    glCv.addEventListener('webglcontextlost', e => { try { e.preventDefault(); } catch (x) { } GLST = glTry < 4 ? 0 : -1; gl = null; glW = 0; }, false);
    const O = GLO; O.pT = glProg(GL_VT, GL_FT, 'tri'); O.pS = glProg(GL_VS, GL_FS, 'seg'); O.pE = glProg(GL_VE, GL_FE, 'ell'); O.pQ = glProg(GL_VQ, GL_FQ(), 'shade');
    O.uT = gl.getUniformLocation(O.pT, 'uRes'); O.uS = gl.getUniformLocation(O.pS, 'uRes'); O.uSS = gl.getUniformLocation(O.pS, 'uS'); O.uE = gl.getUniformLocation(O.pE, 'uRes'); O.uq = {}; for (const n of ['uG0', 'uG1', 'uMat', 'S', 'GK', 'T', 'RR', 'RG', 'RB', 'iS', 'iS1', 'a', 'a2', 'wI', 'bl', 's1x', 's1y', 's2x', 's2y', 's3x', 's3y']) O.uq[n] = gl.getUniformLocation(O.pQ, n);
    const F = 4;
    O.vaT = gl.createVertexArray(); gl.bindVertexArray(O.vaT); O.bT = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, O.bT); gl.bufferData(gl.ARRAY_BUFFER, VT.byteLength, gl.DYNAMIC_DRAW);
    for (const [loc, n, off] of [[0, 3, 0], [1, 3, 3], [2, 4, 6], [3, 1, 10]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, TF * F, off * F); }
    O.vaS = gl.createVertexArray(); gl.bindVertexArray(O.vaS); O.bS = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, O.bS); gl.bufferData(gl.ARRAY_BUFFER, VSG.byteLength, gl.DYNAMIC_DRAW);
    for (const [loc, n, off] of [[0, 4, 0], [1, 4, 4], [2, 4, 8]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, SF * F, off * F); gl.vertexAttribDivisor(loc, 1); }
    O.vaE = gl.createVertexArray(); gl.bindVertexArray(O.vaE); O.bE = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, O.bE); gl.bufferData(gl.ARRAY_BUFFER, VEL.byteLength, gl.DYNAMIC_DRAW);
    for (const [loc, n, off] of [[0, 4, 0], [1, 3, 4], [2, 3, 7], [3, 3, 10], [4, 4, 13]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, EF * F, off * F); gl.vertexAttribDivisor(loc, 1); }
    O.vaQ = gl.createVertexArray(); gl.bindVertexArray(null);
    O.tM = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, O.tM); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, NM, 0, gl.RGBA, gl.FLOAT, MC); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); glMatV = MATV;
    O.fb = gl.createFramebuffer(); O.t0 = gl.createTexture(); O.t1 = gl.createTexture(); O.rb = gl.createRenderbuffer(); O.cl0 = new Float32Array([0, 0, 0, 0]); O.cl1 = new Float32Array([-1e9, 0, 0, 0]); O.db = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1];
    glW = 0; GLST = 1; return true; } catch (e) { glErr = String(e && e.message || e); gl = null; try { console.warn('boss3d: WebGL renderer not available: ' + glErr); } catch (x) { } return false; } }
function glSize(w, h) { if (w === glW && h === glH) return true; const O = GLO; glCv.width = w; glCv.height = h; glW = w; glH = h;
  for (const [t, f, fm, ty] of [[O.t0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], [O.t1, gl.RGBA32F, gl.RGBA, gl.FLOAT]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, fm, ty, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  gl.bindRenderbuffer(gl.RENDERBUFFER, O.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, O.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, O.t0, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, O.t1, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, O.rb);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (!ok) { GLST = -1; glErr = 'framebuffer incomplete'; } return ok; }
/* draw what was collected: geometry pass, then the shading pass onto the GL canvas */
function glFlush() { const O = GLO, w = glW, h = glH; if (glMatV !== MATV) { gl.bindTexture(gl.TEXTURE_2D, O.tM); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, NM, gl.RGBA, gl.FLOAT, MC); glMatV = MATV; }
  { const pad = (SU.wI + 2) * 1 + S; let a = floor((gx0 - pad) / S) * S, b = ceil((gx1 + pad) / S) * S, c = floor((gy0 - pad) / S) * S, d = ceil((gy1 + pad) / S) * S; if (a < 0) a = 0; if (c < 0) c = 0; if (b > w) b = w; if (d > h) d = h; if (CLIPM >= 0 && d > ceil(CLIPM / S) * S + S) d = ceil(CLIPM / S) * S + S; if (d > h) d = h; if (b <= a || d <= c) { a = c = 0; b = d = S; } gx0 = a; gy0 = c; gx1 = b; gy1 = d; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, O.fb); gl.drawBuffers(O.db); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(gx0, gy0, gx1 - gx0, gy1 - gy0); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
  { const M = 12 * S; gl.scissor(gx0 - M, gy0 - M, gx1 - gx0 + 2 * M, gy1 - gy0 + 2 * M); }
  gl.clearBufferfv(gl.COLOR, 0, O.cl0); gl.clearBufferfv(gl.COLOR, 1, O.cl1); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.scissor(gx0, gy0, gx1 - gx0, gy1 - gy0);
  if (nT) { gl.useProgram(O.pT); gl.uniform2f(O.uT, w, h); gl.bindVertexArray(O.vaT); gl.bindBuffer(gl.ARRAY_BUFFER, O.bT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VT, 0, nT * TF); gl.drawArrays(gl.TRIANGLES, 0, nT); }
  if (nS) { gl.useProgram(O.pS); gl.uniform2f(O.uS, w, h); gl.uniform1f(O.uSS, S); gl.bindVertexArray(O.vaS); gl.bindBuffer(gl.ARRAY_BUFFER, O.bS); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VSG, 0, nS * SF); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nS); }
  if (nE) { gl.useProgram(O.pE); gl.uniform2f(O.uE, w, h); gl.bindVertexArray(O.vaE); gl.bindBuffer(gl.ARRAY_BUFFER, O.bE); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VEL, 0, nE * EF); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nE); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.scissor(gx0, h - gy1, gx1 - gx0, gy1 - gy0); gl.useProgram(O.pQ); const U = O.uq;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, O.t0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, O.t1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, O.tM); gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(U.uG0, 0); gl.uniform1i(U.uG1, 1); gl.uniform1i(U.uMat, 2); gl.uniform1f(U.S, S); gl.uniform1f(U.GK, GK); gl.uniform1f(U.T, SH_T); gl.uniform1f(U.RR, RIMC[0]); gl.uniform1f(U.RG, RIMC[1]); gl.uniform1f(U.RB, RIMC[2]); gl.uniform1f(U.iS, SU.iS); gl.uniform1f(U.iS1, SU.iS1);
  gl.uniform1i(U.a, SU.a); gl.uniform1i(U.a2, SU.a2); gl.uniform1i(U.wI, SU.wI); gl.uniform1i(U.bl, SU.bl); gl.uniform1i(U.s1x, SU.s1x); gl.uniform1i(U.s1y, SU.s1y); gl.uniform1i(U.s2x, SU.s2x); gl.uniform1i(U.s2y, SU.s2y); gl.uniform1i(U.s3x, SU.s3x); gl.uniform1i(U.s3y, SU.s3y);
  gl.bindVertexArray(O.vaQ); if (!(win.B3D_X & 2)) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3); gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST); }
/* ───────────── a layer: begin, lay the model, end, put it on the game canvas ─────────────
   MODE: 'gl' (WebGL2), 'sw' (the script renderer: the reference, used by the test harness), '' (neither: the old giant draws). */
let MODE = '', OUTN = 1, SWAA = 1;
const SWL = {};          // script renderer: one canvas per layer name
const T_ST = { n: 0, ms: 0, mx: 0, tris: 0, segs: 0, ells: 0 };
function pickMode() { if (win.B3D_MODE === 'sw' || win.B3D_MODE === 'gl' || win.B3D_MODE === 'old') { if (win.B3D_MODE === 'gl') { if (GLST === 0) glInit(); return GLST === 1 ? 'gl' : ''; } return win.B3D_MODE === 'sw' ? 'sw' : ''; }
  if (GLST === 0) glInit(); if (GLST === 1) return 'gl'; return win.B3D_SW ? 'sw' : ''; }
let CLIPM = 0, SHARP = 0, fT = 0, fAvg = 17, fN = 0, fM = 0;
/* He is sampled at 2x. Where the display is sharper than that and the machine has kept sixty frames a second for four seconds, he steps up to the display's own
   sharpness; if the frames then run long he steps back down and stays there (SHARP: 0 trying, 1 up, -1 stays down). */
function pace() { const t = NOW(), d = t - fT; fT = t; if (!(d > 0 && d < 100)) return; fAvg += (d - fAvg) * 0.05;
  if (SHARP === 0) { if (fAvg < 17.4) { if (++fN > 240) { SHARP = 1; fN = 0; fM = 0; } } else fN = 0; }
  else if (SHARP === 1) { if (fAvg > 19) { if (++fM > 90) SHARP = -1; } else if (fM > 0) fM--; } }
function layerBegin(name, gk) { OUTN = typeof HIRES_NOW === 'number' ? HIRES_NOW : 1; GK = gk; setTint(0); UO = 0; VCP = 5.9; CLIPM = 0;
  if (MODE === 'gl') { S = win.B3D_S | 0 || (OUTN > 2 && SHARP === 1 ? OUTN : 2); AA = 1; if (!glSize(UW * S, UH * S)) { MODE = ''; return false; } BW = UW * S; BH = UH * S; nT = nS = nE = 0; gx0 = gy0 = 1e9; gx1 = gy1 = -1e9; rSeg = rSegG; rEll = rEllG; rTri = rTriG; }
  else { AA = OUTN > 1 ? 1 : SWAA; S = OUTN * AA; needBuf(UW * S, UH * S); clearRows(0, BH, 0, BW); rSeg = rSegS; rEll = rEllS; rTri = rTriS; CX0 = 1; CX1 = BW - 1; CY0 = 1; bx0 = BW; by0 = BH; bx1 = 0; by1 = 0; }
  OXs = MG * S; OYs = MG * S; clipY(1e9); CLIPM = -1; shadeUni(); return true; }
/* nothing below this row of the frame (game pixels from its top) is drawn until it is changed again */
function clipY(y) { const v = min(BH - 1, (y + (typeof VY === 'number' ? VY : 0) + MG) * S); CLIPY = v; CY1 = v | 0; if (v > CLIPM) CLIPM = v; }
function layerEnd(name) {
  if (MODE === 'gl') { T_ST.tris = max(T_ST.tris, nT); T_ST.segs = max(T_ST.segs, nS); T_ST.ells = max(T_ST.ells, nE); glFlush(); LR[0] = gx0; LR[1] = gy0; LR[2] = gx1 - gx0; LR[3] = gy1 - gy0; return glCv; }
  let L = SWL[name]; const ow = UW * OUTN, oh = UH * OUTN; if (!L || L.c.width !== ow) { const c = typeof mk === 'function' ? mk(ow, oh) : document.createElement('canvas'); c.width = ow; c.height = oh; const cx = c.getContext('2d'), im = cx.createImageData(ow, oh); L = SWL[name] = { c, cx, im, o32: new Uint32Array(im.data.buffer) }; }
  L.o32.fill(0);
  if (bx1 > bx0 && by1 > by0) { const wI = SU.wI + 1, X0 = max(1, bx0 - wI), X1 = min(BW - 1, bx1 + wI), Y0 = max(1, by0 - wI), Y1 = min(BH - 1, by1 + wI);
    shadeJS(zb, mt, tn, nX, nY, nZ, pu, pv, col, MC, BW, X0, X1, Y0, Y1, SU, S, GK, SH_T, RIMC[0], RIMC[1], RIMC[2]);
    if (AA === 1) L.o32.set(col);
    else { const n = AA * AA, inv = 255 / n; for (let oy = 0; oy < oh; oy++) for (let ox = 0; ox < ow; ox++) { let r = 0, gg = 0, b = 0, c = 0; const base = oy * AA * BW + ox * AA; for (let sy = 0; sy < AA; sy++) { let i = base + sy * BW; for (let sx = 0; sx < AA; sx++, i++) { const v = col[i]; if (v) { r += v & 255; gg += (v >> 8) & 255; b += (v >> 16) & 255; c++; } } }
        if (c) { const ic = 1 / c; L.o32[oy * ow + ox] = ((round(c * inv) << 24) | (round(b * ic) << 16) | (round(gg * ic) << 8) | round(r * ic)) >>> 0; } } } }
  L.cx.putImageData(L.im, 0, 0); LR[0] = 0; LR[1] = 0; LR[2] = ow; LR[3] = oh; return L.c; }
/* a finished layer onto the game canvas: the frame's top left is (0, -VY) in the game's own coordinates */
const LR = [0, 0, 0, 0];   // the part of the layer canvas that holds the picture, in its own pixels
function layerPut(c) { if (win.B3D_X & 1) return; const k = UW / c.width, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = c.width !== UW * OUTN; if (g.imageSmoothingEnabled) g.imageSmoothingQuality = 'high'; g.drawImage(c, LR[0], LR[1], LR[2], LR[3], LR[0] * k - MG, LR[1] * k - MG - (typeof VY === 'number' ? VY : 0), LR[2] * k, LR[3] * k); g.imageSmoothingEnabled = sm; }
/* ───────────── the model ─────────────
   Units are game pixels. A part's own space: x to the picture's right, y up, z toward the eye; its anchor is the origin (joint slot 0).
   Lofts and boxes are laid on a bone frame (x forward, y up, z to his right): FR turns a bone that faces the eye into part space. */
const FR = new Float64Array([0, 0, -1, 0, 1, 0, 1, 0, 0]);
const Mw = m3(), Ma = m3(), Mb = m3(), Mc = m3(), Md = m3();
/* a rope laid round a loft-like section: n pieces of swept ball; sag lowers the front, tilt raises his left side */
function ropeRing(mx, b, y, cx, rf, rb, rz, r, m, n, sag, tilt, a0, a1) { a0 = a0 === undefined ? 0 : a0; a1 = a1 === undefined ? TAU : a1; let px = 0, py = 0, pz = 0; UO = 0;
  for (let k = 0; k <= n; k++) { const th = a0 + (a1 - a0) * k / n, c = cos(th), s = sin(th), lx = cx + (c >= 0 ? c * rf : c * rb), lz = s * rz, ly = y - sag * (c > 0 ? c * c : 0) + tilt * s;
    const x = J[b] + mx[0] * lx + mx[1] * ly + mx[2] * lz, yy = J[b + 1] + mx[3] * lx + mx[4] * ly + mx[5] * lz, z = J[b + 2] + mx[6] * lx + mx[7] * ly + mx[8] * lz;
    if (k) { csegp(px, py, pz, x, yy, z, r, r, m); UO += hypot(x - px, yy - py, z - pz); } px = x; py = yy; pz = z; } UO = 0; }
/* a flat bar between two points of a frame: width across wz (along the frame's z), thickness tx (along its x) */
function bar(mx, b, x1, y1, z1, x2, y2, z2, wz, tx, m, fx, fy, fz) { if (fx === undefined) { fx = 1; fy = 0; fz = 0; } jpt(590, mx, b, x1, y1, z1); jpt(593, mx, b, x2, y2, z2); const l = frameY(Md, J[590], J[591], J[592], J[593], J[594], J[595], mx[0] * fx + mx[1] * fy + mx[2] * fz, mx[3] * fx + mx[4] * fy + mx[5] * fz, mx[6] * fx + mx[7] * fy + mx[8] * fz); pbox(Md, 590, 0, l * 0.5, 0, tx * 0.5, l * 0.5, wz * 0.5, 1, 1, m); }
// the hood: a dome of stitched hide over the skull, its peak slumped to one side. [y, forward offset, front radius, back radius, side radius, keel]
const R_HOOD = [-50, 0, 29, 32, 35, 0, -44, 0, 27, 30, 32.5, 0, -37, 0, 29, 32, 35, 0.5, -30, 0.5, 31, 33, 37.5, 1.5, -17, 1, 32.5, 34, 39, 2.5, -5, 1, 33, 34, 39.5, 3, 5, 1, 33, 34, 39.5, 3, 14, 0.5, 33, 34, 39, 2.5, 25, 0, 31.5, 33, 37, 2.5, 37, -1.5, 28, 30.5, 32, 2, 47, -3, 23.5, 26, 26, 1.5, 55, -4, 18, 20, 19, 1],
  M_HOOD = [7, 7, 7, 22, 7, 7, 7, 7, 7, 7, 7], F_HOOD = (i, k, m) => i === 5 && (k === 1 || k === 2 || k === 21 || k === 22) ? 12 : m;
const R_PEAK = [0, 0, 19.5, 21.5, 20.5, 1.5, 10, -0.5, 16.5, 18.5, 17, 1.5, 21, -1.5, 12.5, 14, 13, 1.2, 31, -3, 8.6, 9.6, 9, 1, 40, -5, 5, 5.6, 5.2, 0.6, 47, -7.5, 2, 2.4, 2.2, 0];
const R_MANT = [-46, 0, 29, 32, 34.5, 0, -53, 0.5, 33, 34, 41, 0, -60, 1.5, 37.5, 36, 49, 0, -67, 2.5, 41, 38, 56, 0];
const R_BROW = [13, 0.5, 34.6, 35.4, 40.8, 2.6, 26, 0, 33.2, 34.6, 38.8, 2.6];
const Mpk = m3(), Mpk2 = m3();
function mHead(p) { mmul(Mw, p.jR, FR);
  SMV = 1; loft(Mw, 0, 0, 0, 0, R_MANT, 24, 20, 0); SMV = 0;
  VCP = 1e9; loft(Mw, 0, 0, 0, 0, R_HOOD, 24, M_HOOD, 2, F_HOOD);
  // the peak: its own piece, fallen over toward his left
  rotXYZ(Mpk, -0.2 + (p.jP[2] || 0), 0, 0.1 + (p.jP[3] || 0)); mmul(Mpk2, Mw, Mpk); jpt(3, Mw, 0, -3.5, 50, -2); loft(Mpk2, 3, 0, 0, 0, R_PEAK, 16, 7, 2); VCP = 5.9;
  loft(Mw, 0, 0, 0, 0, R_BROW, 24, 3, 3);
  if (p.jP[1] >= 1) { gash(Mw, 0, 25.5, -8, -27, 19.5, -26, -31, 12); gash(Mw, 0, 19, 50, 14, 24, 34, 20, 12); }
  if (p.jP[1] >= 2) { gash(Mw, 0, 26, 8, 26, 21, -12, 31, 12); gash(Mw, 0, 30, -34, 12, 22, -43, 21, 12); }
  bar(Mw, 0, 36.6, 15, 0, 36.2, -3, 0, 6.5, 3, 4);      // the nasal
  // his own noose: two turns of hemp and the long knot under the ear
  ropeRing(Mw, 0, -39.5, 0, 31.5, 34, 36.5, 3.5, 5, 26, 2.5, 1.5);
  ropeRing(Mw, 0, -46.5, 0, 31, 34, 36, 3.5, 5, 26, 3, -1.2);
  jpt(3, Mw, 0, 14, -36, 33); jpt(6, Mw, 0, 15, -58, 34); UO = 0; cseg(3, 6, 6, 5.6, 16);
}

/* an old wound sewn shut: a dark line lying on the skin and fat hemp stitches across it. From (x1..) to (x2..) on a frame; (cx, cy, cz) is the way the stitches lie */
function scar(mx, b, x1, y1, z1, x2, y2, z2, n, cx, cy, cz, w) { jpt(580, mx, b, x1, y1, z1); jpt(583, mx, b, x2, y2, z2); UO = 0; cseg(580, 583, 1.5, 1.5, 27); w = w || 5;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u, z = z1 + (z2 - z1) * u; jpt(586, mx, b, x - cx * w + 0.6, y - cy * w, z - cz * w); jpt(589, mx, b, x + cx * w + 0.6, y + cy * w, z + cz * w); cseg(586, 589, 1.25, 1.25, 5); } }
/* the trunk: a slab of a chest on a barrel of ribs, under the yoke. Anchor: the middle of the shoulder line. [y, forward, front, back, side, keel] */
const R_RIBS = [20, -6, 18, 28, 30, 0, 8, -2, 34, 38, 72, 0, -8, 2, 45, 44, 100, 0, -28, 3, 50, 46, 103, 0, -50, 3, 49, 45, 95, 0, -74, 2, 46, 43, 84, 0, -100, 1, 44, 41, 77, 0, -150, 1, 44, 41, 76, 0];
function ribsAt(y, o) { const R = R_RIBS; let i = 0; while (i < R.length - 12 && y < R[i + 6]) i += 6; const u = clamp((R[i] - y) / (R[i] - R[i + 6]), 0, 1); for (let k = 0; k < 5; k++) o[k] = R[i + 1 + k] + (R[i + 7 + k] - R[i + 1 + k]) * u; }
const RA = new Float64Array(5), R_APR = new Float64Array(6 * 7), APY = [-41, -47, -60, -78, -98, -120, -150];
const F_APR = (i, k, m) => (k <= 3 || k >= 21) ? m : 0;
const R_GIR = new Float64Array(18);
/* an open wound: dark lips, red in the middle (m: 0 flesh, 12 a split in timber) */
function gash(mx, b, x1, y1, z1, x2, y2, z2, m) { jpt(580, mx, b, x1, y1, z1); jpt(583, mx, b, x2, y2, z2); UO = 0; cseg(580, 583, 2.6, 1.2, m || 27); if (!m) { jpt(586, mx, b, x1 + (x2 - x1) * 0.15 + 0.9, y1 + (y2 - y1) * 0.15, z1 + (z2 - z1) * 0.15); jpt(589, mx, b, x1 + (x2 - x1) * 0.8 + 0.9, y1 + (y2 - y1) * 0.8, z1 + (z2 - z1) * 0.8); cseg(586, 589, 1.5, 0.7, 28); } }
const YK = 40;   // how high the yoke rides above the shoulder line
function mTorso(p) { mmul(Mw, p.jR, FR); const br = p.jP[0];
  // the gallows yoke across the back of his neck: one timber, iron-banded, lashed on with crossed cord
  const bk = p.jP[2] || 0, yo = z => YK + bk * (z > 0 ? 0.17 : -0.13) * (112 - abs(z));
  VCP = 1e9; if (bk > 0.01) { bar(Mw, 0, -22, yo(-168), -168, -22, yo(-5), -5 - bk * 3, 23, 23, 6); bar(Mw, 0, -22, yo(5), 5 + bk * 3, -22, yo(168), 168, 23, 23, 6); } else bar(Mw, 0, -22, YK, -168, -22, YK, 168, 23, 23, 6); VCP = 5.9;
  for (let s = -1; s <= 1; s += 2) { bar(Mw, 0, -22, yo(s * 160), s * 160, -22, yo(s * 150), s * 150, 26.5, 26.5, 3); bar(Mw, 0, -22, yo(s * 80), s * 80, -22, yo(s * 71), s * 71, 26.5, 26.5, 3);
    for (let q = -1; q <= 1; q += 2) { UO = 0; jpt(3, Mw, 0, -7, YK - 16, s * (112 + q * 11)); jpt(6, Mw, 0, -8.5, YK, s * 112); jpt(9, Mw, 0, -10, YK + 15, s * (112 - q * 11)); cseg(3, 6, 3.4, 3.4, 5); UO = 16; cseg(6, 9, 3.4, 3.4, 5); jpt(12, Mw, 0, 6, YK - 34, s * (112 + q * 14)); UO = -16; cseg(12, 3, 3.4, 3.4, 5); }
    jpt(15, Mw, 0, -22, yo(s * 155) - 14, s * 155); jpt(18, Mw, 0, -22, yo(s * 155) - 20, s * 155); cseg(15, 18, 2.6, 2.6, 4); }
  UO = 0;
  SMV = 1; loft(Mw, 0, 0, 0, 0, R_RIBS, 24, 1, 0); SMV = 0;
  for (let s = -1; s <= 1; s += 2) {
    cell(Mw, 0, -14, 16, s * 46, 30, 20 + br, 54, 1);                  // the slope from neck to shoulder
    cell(Mw, 0, 2, -2, s * 104, 27, 25, 24, 1);                        // the shoulder joint under the arm's cap
    cell(Mw, 0, 35 + br * 0.8, -17, s * 41, 15.5, 25, 43, 2);          // the chest: two slabs that meet at the breastbone
    cell(Mw, 0, 30, 6, s * 30, 12, 7, 38, 1);                          // collar bone
  }
  jpt(3, Mw, 0, -4, 12, 0); jpt(6, Mw, 0, 22, 4, 0); cseg(3, 6, 30, 28, 1);          // the root of the neck, thrust forward
  scar(Mw, 0, 51.5, -8, -22, 49, -30, -52, 4, 0, 0.78, -0.6, 5.5);                    // across his right breast
  // the slaughterman's apron: a bib of oxblood leather from the breast down, tucked under the rope
  for (let i = 0; i < 7; i++) { ribsAt(APY[i], RA); R_APR[i * 6] = APY[i]; R_APR[i * 6 + 1] = RA[0]; R_APR[i * 6 + 2] = RA[1] + 4; R_APR[i * 6 + 3] = RA[2]; R_APR[i * 6 + 4] = RA[3] + 4; R_APR[i * 6 + 5] = 0; }
  loft(Mw, 0, 0, 0, 0, R_APR, 24, 8, 0, F_APR);
  // an iron-bound girdle holds the bib, a ring hung from its middle
  { const GY_ = [-43, -49, -57]; for (let i = 0; i < 3; i++) { ribsAt(GY_[i], RA); R_GIR[i * 6] = GY_[i]; R_GIR[i * 6 + 1] = RA[0]; R_GIR[i * 6 + 2] = RA[1] + (i === 1 ? 7.5 : 6.5); R_GIR[i * 6 + 3] = RA[2] + 5; R_GIR[i * 6 + 4] = RA[3] + (i === 1 ? 7.5 : 6.5); R_GIR[i * 6 + 5] = 0; } loft(Mw, 0, 0, 0, 0, R_GIR, 24, 3, 0);
    ribsAt(-50, RA); const fx = RA[0] + RA[1] + 9; bar(Mw, 0, fx, -42, 0, fx, -58, 0, 15, 4, 4); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, b = (k + 1) / 12 * TAU; jpt(3, Mw, 0, fx + 2, -66 + cos(a) * 9, sin(a) * 9); jpt(6, Mw, 0, fx + 2, -66 + cos(b) * 9, sin(b) * 9); cseg(3, 6, 2.6, 2.6, 4); } }
  // what the fight has done to him
  if (p.jP[1] >= 1) { gash(Mw, 0, 49.5, -4, 24, 51, -28, 50, 0); gash(Mw, 0, 49.5, -8, -22, 51, -30, -50, 0); gash(Mw, 0, 49, -34, -10, 50.5, -50, 12, 0); }
  if (p.jP[1] >= 2) { gash(Mw, 0, 51.5, -6, 28, 52.5, -25, 47, 13); gash(Mw, 0, 51.5, -11, -26, 52.5, -27, -46, 13); gash(Mw, 0, 50.5, -37, -6, 51.5, -47, 8, 13); gash(Mw, 0, 49, 4, -62, 50, -18, -78, 0); gash(Mw, 0, 49, 2, 64, 50, -20, 80, 0); }
  if (p.jP[1] >= 2) { gash(Mw, 0, -9, YK + 6, 126, -9, YK - 10, 136, 12); gash(Mw, 0, -9, YK + 9, -40, -9, YK - 9, -52, 12); }
  // hemp wound round him, each turn sagging a little lower
  for (let k = 0; k < 4; k++) { const y = -70 - k * 12.5; ribsAt(y, RA); ropeRing(Mw, 0, y, RA[0], RA[1] + 8, RA[2] + 6, RA[3] + 7, 5, 5, 34, 6 + k, k & 1 ? 2.5 : -2.5); }
}
/* arms: each bone is modelled along its own y axis with its middle at the anchor; z is toward the eye. P[0] = stretch (1 = its own length) */
const UA = 92, FA = 84;
function mUpper(p) { const R = p.jR, h = UA * 0.5 * p.jP[0]; jpt(3, R, 0, 0, h, 0); jpt(6, R, 0, 0, -h, 0); UO = 0; cseg(3, 6, 20, 16.5, 1);
  cell(R, 0, 0, h * 0.76, 2, 24.5, 25, 22, 2);                               // the cap of the shoulder
  cell(R, 0, 0, -h * 0.1, 8, 15, h * 0.56, 12.5, 2);                   // the arm's belly, toward the eye
  cell(R, 0, 0, h * 0.02, -8, 14.5, h * 0.6, 12, 1);
  jpt(9, R, 0, 9, h * 0.3, 15); jpt(12, R, 0, 7, -h * 0.6, 12); cseg(9, 12, 3.2, 2.4, 1); jpt(9, R, 0, -9, h * 0.3, 15); jpt(12, R, 0, -7, -h * 0.6, 12); cseg(9, 12, 3.2, 2.4, 1);   // the cords either side of the belly                      // and the back of it
  jpt(9, R, 0, 0, -h * 0.68, 0); jpt(12, R, 0, 0, -h * 0.9, 0); cseg(9, 12, 19, 18.4, 18);       // an iron band above the elbow
  scar(R, 0, -7, h * 0.5, 24.2, 9, h * 0.22, 23.6, 3, 0.45, 0.89, 0, 5);
}
function mFore(p) { const R = p.jR, h = FA * 0.5 * p.jP[0]; jpt(3, R, 0, 0, h, 0); jpt(6, R, 0, 0, -h, 0); UO = 0; cseg(3, 6, 17.5, 12.5, 24);
  cell(R, 0, 0, h * 0.42, 4, 18, h * 0.55, 17, 25);                        // the thick of the forearm
  cell(R, 0, 0, h, -5, 13, 13, 13, 24);                                    // the point of the elbow
  jpt(9, R, 0, 0, -h * 0.02, 0); jpt(12, R, 0, 0, -h * 0.74, 0); UO = 0; cseg(9, 12, 16.4, 14, 16);       // cord bound round it down to the iron
}
/* hands. Own space: the wrist at the anchor, y to the finger tips, z out of the palm, x toward the little finger (P[4] = +1) or mirrored (-1).
   P: 0 curl of the fingers (0 flat, 1 fist), 1 spread, 2 thumb (0 out, 1 laid across), 3 arch of the palm, 4 side */
const FNG = [[-17, 35, 6.3, 15, 11, 9, -0.2, 0.0], [-5.6, 39, 6.6, 18, 13, 10.5, -0.05, 0.05], [6, 38, 6.2, 16.5, 12, 9.5, 0.09, 0.1], [17, 32, 5.3, 12, 9, 7.5, 0.27, 0.16]];
const R_WRIST = [-13, 0, 13.5, 13.5, 18, 0, -9, 0, 14.5, 14.5, 19, 0, 0, 0, 14.5, 14.5, 19, 0, 3, 0, 13.5, 13.5, 18, 0];
const Mh = m3();
let HK = 0;   /* whose hand: 0 the hangman's bare one, 1 the doctor's glove */
const hm = m => HK ? (m === 26 ? 33 : m === 17 ? 14 : m === 15 ? 39 : 32) : m;
function mHand(p) { const P = p.jP, sd = P[4] < 0 ? -1 : 1, R = Mh, curl = P[0], spr = P[1], th = P[2], arch = P[3]; for (let i = 0; i < 9; i++) R[i] = p.jR[i] * (i % 3 === 0 ? sd : 1);
  UO = 0;
  // the palm: the flat of it with its lines, the ball of the thumb, the heel, the pads under the fingers
  cell(R, 0, 0, 20, -1 - arch * 2, 22.5, 20, 9.5, hm(26)); cell(R, 0, -13, 11, 4, 11.5, 15, 8.5, hm(23)); cell(R, 0, 10, 8, 3, 12, 10, 8, hm(23));
  for (let f = 0; f < 4; f++) cell(R, 0, FNG[f][0] * 0.94, 33.5, 3.2 - arch * 2, 6.6, 6.2, 6.4, hm(23));
  for (let f = 0; f < 4; f++) { const F = FNG[f], a = F[6] * spr, c0 = curl * (1.35 + F[7]) + 0.08 + arch * 0.35 + F[7] * 0.9, c1 = curl * 1.7 + 0.12 + arch * 0.3 + F[7], c2 = curl * 1.15 + 0.1 + arch * 0.2; let dx = sin(a), dy = cos(a), x = F[0], y = F[1], z = 1 - arch * 3, an = 0, r = F[2];
    for (let j = 0; j < 3; j++) { an += j === 0 ? c0 : j === 1 ? c1 : c2; const L = F[3 + j], ca = cos(an), sa = sin(an), nx = x + dx * ca * L, ny = y + dy * ca * L, nz = z + sa * L, r1 = r * (j === 2 ? 0.74 : 0.9);
      jpt(3, R, 0, x, y, z); jpt(6, R, 0, nx, ny, nz); cseg(3, 6, r, r1, hm(j & 1 ? 23 : 15));
      // the knuckle: a block of bone on the back of each joint
      cell(R, 0, x, y, z - r * 0.5, r * 0.95, r * 0.8, r * 0.75, hm(j & 1 ? 15 : 23));
      if (j === 2) { jpt(9, R, 0, x + (nx - x) * 0.5, y + (ny - y) * 0.5, z + (nz - z) * 0.5 - r1 * 0.62 * ca); jpt(12, R, 0, nx, ny, nz - r1 * 0.55 * ca); cseg(9, 12, r1 * 0.74, r1 * 0.66, hm(17)); }   // the nail, on the back
      x = nx; y = ny; z = nz; r = r1; } }
  // the thumb: a thick root low on the side, two bones
  { const a = -1.05 + th * 0.75, lift = 0.25 + th * 0.9; let x = -19, y = 12, z = 3, dx = sin(a), dy = cos(a), an = lift * 0.6; const L = [16, 13]; let r = 8;
    for (let j = 0; j < 2; j++) { an += j ? 0.2 + th * 0.9 : 0; const ca = cos(an), sa = sin(an), ddx = dx * cos(th * 1.1 * j) + (th * 0.7 * j), nx = x + ddx * ca * L[j], ny = y + dy * ca * L[j], nz = z + sa * L[j], r1 = r * 0.8; jpt(3, R, 0, x, y, z); jpt(6, R, 0, nx, ny, nz); cseg(3, 6, r, r1, hm(j ? 23 : 15));
      if (j) { jpt(9, R, 0, x + (nx - x) * 0.45, y + (ny - y) * 0.45, z + (nz - z) * 0.45 - r1 * 0.6 * ca); jpt(12, R, 0, nx, ny, nz - r1 * 0.5 * ca); cseg(9, 12, r1 * 0.74, r1 * 0.66, hm(17)); } x = nx; y = ny; z = nz; r = r1; } }
  // wounds the heroes have cut in it
  for (let k = 0, n = P[5] | 0; k < n && k < 4; k++) { const y = 6 + k * 7.5, sx = k & 1 ? -1 : 1; gash(R, 0, sx * 10, y + 6, 7.8, sx * -4, y + 11, 9.3, 0); gash(R, 0, sx * 10, y + 6, -9.8, sx * -4, y + 11, -11.2, 0); }
  if (HK) { /* the glove: seams from the wrist to the roots of the fingers, a leather gauntlet with a brass band */ for (let f = 0; f < 4; f++) for (let q = -1; q <= 1; q += 2) { jpt(3, R, 0, FNG[f][0] * 0.74, 19, q * 8.8); jpt(6, R, 0, FNG[f][0] * 0.92, 31, q * (7.4 - arch * 2) + (q > 0 ? 1 - arch * 2 : -1)); cseg(3, 6, 0.65, 0.65, 14); } mmul(Mw, R, FRH); loft(Mw, 0, 0, 0, 0, R_GCUFF, 16, [14, 37, 14], 3); return; }
  // hemp bound twice round the palm
  ropeRing(R, 0, 20, 0, 23.6, 23.6, 10.6, 2.7, 16, 14, 0, 2.5); ropeRing(R, 0, 26, 0, 23.4, 23.4, 10.2, 2.7, 16, 14, 0, -1.5);
  // the iron shackle on the wrist, a broken link still on it
  mmul(Mw, R, FRH); loft(Mw, 0, 0, 0, 0, R_WRIST, 16, 3, 3);
  jpt(3, R, 0, 0, -5, 15); jpt(6, R, 0, 0, -5, 20); cseg(3, 6, 2.6, 2.6, 4);
}
const R_GCUFF = [-20, 0, 17, 17, 22, 0, -10, 0, 15, 15, 20, 0, -6, 0, 15.5, 15.5, 20.5, 0, 3, 0, 14, 14, 18.5, 0];
const FRH = new Float64Array([0, 0, 1, 0, 1, 0, 1, 0, 0]);   // shackle loft: its forward is the palm side, mirrored frame is fine
/* the lantern on the tail of his noose: iron cage, a brass cap, a ring */
const R_LCAP = [22, 0, 2.4, 2.4, 2.4, 0, 19, 0, 5, 5, 5, 0, 14, 0, 11.5, 11.5, 11.5, 0, 12, 0, 13.5, 13.5, 13.5, 0, 10, 0, 13.5, 13.5, 13.5, 0],
  R_LBASE = [-14, 0, 12.5, 12.5, 12.5, 0, -17, 0, 13.5, 13.5, 13.5, 0, -20, 0, 11, 11, 11, 0, -23, 0, 5, 5, 5, 0],
  R_LGLASS = [10, 0, 8.6, 8.6, 8.6, 0, -14, 0, 8.6, 8.6, 8.6, 0];
function mLantern(p) { mmul(Mw, p.jR, FR); const lit = p.jP[0];
  loft(Mw, 0, 0, 0, 0, R_LGLASS, 12, lit > 0.5 ? 13 : 12, 0);
  loft(Mw, 0, 0, 0, 0, R_LCAP, 12, [19, 19, 3, 3], 3); loft(Mw, 0, 0, 0, 0, R_LBASE, 12, 3, 3);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.52, c = cos(a) * 11.6, s = sin(a) * 11.6; jpt(3, Mw, 0, c, 11, s); jpt(6, Mw, 0, c, -15, s); cseg(3, 6, 1.7, 1.7, 18); }
  ropeRing(Mw, 0, -2, 0, 11.8, 11.8, 11.8, 1.5, 18, 14, 0, 0);
  // the ring it hangs by
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU; jpt(3, Mw, 0, 0, 27.5 + cos(a) * 4.6, sin(a) * 4.6); jpt(6, Mw, 0, 0, 27.5 + cos(b) * 4.6, sin(b) * 4.6); cseg(3, 6, 1.6, 1.6, 4); }
}
/* the great blade: a crescent on an iron stem, hung by its stem from the chain. Anchor: the middle of the old sprite (33 above the lowest point of the edge);
   y up toward the pivot. The outer circle (the edge) has its centre O1 23 above the anchor, radius 56; the inner cut is a circle of the same radius 24 higher */
const BLN = 28, BTM = 1.787;
const blIn = th => { const c = cos(th); return -24 * c + sqrt(576 * c * c + 3136 - 576); };
function blPt(k, R, th, rho, z, u, v) { ppt(k, R, 0, rho * sin(th), 23 - rho * cos(th), z, u, v); }
function mBlade(p) { const R = p.jR, hz = 2.8;
  // stem, collar and the eye for the chain
  bar(R, 0, 0, 38, -1.5, 0, -8, -1.5, 9.5, 6.5, 18, 0, 0, 1); bar(R, 0, 0, -1, -1, 0, -16, -1, 21, 9, 3, 0, 0, 1);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU; jpt(3, R, 0, sin(a) * 5, 41 + cos(a) * 5, -1.5); jpt(6, R, 0, sin(b) * 5, 41 + cos(b) * 5, -1.5); cseg(3, 6, 2.2, 2.2, 4); }
  for (let i = 0; i < BLN; i++) { const t0 = (i / BLN * 2 - 1) * BTM, t1 = ((i + 1) / BLN * 2 - 1) * BTM, i0 = blIn(t0), i1 = blIn(t1), b0 = max(i0, min(47.5, 56 - (56 - i0) * 0.45)), b1 = max(i1, min(47.5, 56 - (56 - i1) * 0.45)), u0 = t0 * 40, u1 = t1 * 40;
    // flat, with the fuller cut in it where the blade is broad
    const g0 = i0 < 35.5, g1 = i1 < 35.5;
    blPt(0, R, t0, i0, hz, u0, 0); blPt(1, R, t1, i1, hz, u1, 0); blPt(2, R, t1, b1, hz, u1, 1); blPt(3, R, t0, b0, hz, u0, 1);
    if (g0 && g1) { blPt(4, R, t0, 38, hz, u0, 0.4); blPt(5, R, t1, 38, hz, u1, 0.4); blPt(6, R, t1, 41.5, hz - 1.2, u1, 0.6); blPt(7, R, t0, 41.5, hz - 1.2, u0, 0.6); blPt(8, R, t0, 43, hz, u0, 0.7); blPt(9, R, t1, 43, hz, u1, 0.7);
      pquad(0, 1, 5, 4, 9); pquad(4, 5, 6, 7, 12); pquad(7, 6, 9, 8, 9); pquad(8, 9, 2, 3, 9); }
    else pquad(0, 1, 2, 3, 9);
    // the ground bevel down to the edge, and the inner rim
    blPt(4, R, t0, 56, 0, u0, 2); blPt(5, R, t1, 56, 0, u1, 2); pquad(3, 2, 5, 4, 10);
    blPt(6, R, t0, i0, -hz, u0, -1); blPt(7, R, t1, i1, -hz, u1, -1); pquad(6, 7, 1, 0, 18); }
}
/* one piece of the gallows beam (it repeats), the post with its braces, the running block, a chain link pair, rope, a noose */
function mBeam(p) { const R = p.jR; VCP = 1e9; bar(R, 0, -63, 0, 0, 63, 0, 0, 20, 21, 6, 0, 0, 1); VCP = 5.9; bar(R, 0, -63, -11.5, 2, 63, -11.5, 2, 6, 3, 18, 0, 1, 0);
  for (let k = 0; k < 3; k++) { const x = -42 + k * 42; bar(R, 0, x - 4.5, 0, 0, x + 4.5, 0, 0, 23, 23.5, 3, 0, 0, 1); } }
function mPost(p) { const R = p.jR; VCP = 1e9; bar(R, 0, 0, 120, -8, -3, -140, -8, 24, 26, 6, 0, 0, 1); for (let s = -1; s <= 1; s += 2) bar(R, 0, s * 10, 78, -6, s * 70, 122, -4, 13, 13, 6, 0, 0, 1); VCP = 5.9;
  for (let s = -1; s <= 1; s += 2) { cell(R, 0, s * 16, 82, 0.5, 2.4, 2.4, 1.2, 4); cell(R, 0, s * 62, 117, 1.5, 2.4, 2.4, 1.2, 4); } }
const R_WHEEL = [-3.2, 0, 7.5, 7.5, 7.5, 0, 3.2, 0, 7.5, 7.5, 7.5, 0];
function mBlock(p) { const R = p.jR; bar(R, 0, 0, 9, 0, 0, -9, 0, 19, 9, 3, 0, 0, 1); bar(R, 0, -5, 12, 0, -5, 7, 0, 5, 9.5, 18, 0, 0, 1); bar(R, 0, 5, 12, 0, 5, 7, 0, 5, 9.5, 18, 0, 0, 1);
  cell(R, 0, 0, -2, 4.6, 4.6, 4.6, 1.6, 4); cell(R, 0, -6.5, 5, 4.6, 1.8, 1.8, 1.2, 4); cell(R, 0, 6.5, 5, 4.6, 1.8, 1.8, 1.2, 4); }
/* two links of chain, 20 long: one seen flat, one edge-on */
function mLink(p) { const R = p.jR; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, b = (k + 1) / 12 * TAU; jpt(3, R, 0, sin(a) * 4.2, 5 + cos(a) * 6.2, 0); jpt(6, R, 0, sin(b) * 4.2, 5 + cos(b) * 6.2, 0); cseg(3, 6, 1.9, 1.9, 18); }
  jpt(3, R, 0, 0, 0.8, 0); jpt(6, R, 0, 0, -10.8, 0); cseg(3, 6, 2, 2, 4); }
function mRope(p) { const R = p.jR; jpt(3, R, 0, 0, 32, 0); jpt(6, R, 0, 0, -32, 0); UO = 0; cseg(3, 6, p.jP[0], p.jP[0], 5); }
function mNoose(p) { const R = p.jR; UO = 0; let px = 0, py = 0; for (let k = 0; k <= 18; k++) { const a = k / 18 * TAU, x = sin(a) * 7.5, y = -12 + cos(a) * 11; if (k) { jpt(3, R, 0, px, py, 0); jpt(6, R, 0, x, y, 0); cseg(3, 6, 2.3, 2.3, 5); UO += hypot(x - px, y - py); } px = x; py = y; }
  jpt(3, R, 0, 0, 8, 0.5); jpt(6, R, 0, 0, -1.5, 0.5); UO = 0; cseg(3, 6, 3.4, 3.2, 16); }
/* ───────────── the rig of Hedens bödel ─────────────
   Everything is read from the fight's own state (GB.c: where the hands, the head, the lantern and the blade are, what he is doing) and laid in one space:
   x = the game's screen x, y up from the top of the view, z toward the eye (his spine at 0, the lane the heroes fight in at about 100).
   What the fight does not say (how the head turns, how a hand closes, how the trunk leans) is added here with springs of its own, for display only. */
const vy0 = () => (typeof VY === 'number' ? VY : 0);
function at(x, gy, z) { J[0] = x; J[1] = -(gy + vy0()); J[2] = z; }
function atJ(o) { J[0] = J[o]; J[1] = J[o + 1]; J[2] = J[o + 2]; }
function jv(o, x, gy, z) { J[o] = x; J[o + 1] = -(gy + vy0()); J[o + 2] = z; }
const mkPose = () => ({ jR: m3(), jP: new Float64Array(6) });
const PZ = { head: mkPose(), torso: mkPose(), ua: [mkPose(), mkPose()], fa: [mkPose(), mkPose()], hand: [mkPose(), mkPose()], lan: mkPose(), blade: mkPose(), gen: mkPose() };
const mkHS = () => ({ pf: 0, ft: 0, ax: 0, axV: 0, ay: 0, ayV: 0, tax: 0, tay: 0, G: 0, Gt: 0, ge: 1, grip: 0, w: [1, 0, 0, 0], curl: 0.1, cv: 0, spr: 1, sv: 0, th: 0.2, arch: 0, wx: 0, wy: 0, wz: 0, ok: 0, sq: 0, sqv: 0, wasF: 0 });
const st3 = v => { const k = min(2, floor(v * 3)), f = clamp((v * 3 - k) / 0.3, 0, 1); return (k + f * f * (3 - 2 * f)) / 3; };
const RS = { yb: 0, lit: 0, hf: 0, wasD: 0, dT: 0, tdT: 0, dL: 0, ht: 0, jx: 0, bz: 100, sh: 0, shV: 0, tsh: 0, gi: -1, q: 0, sx: 0, sy: 0, fl: 0, flV: 0, hp: -1, rw: 0, thD: 0, strain: 0, bw: 0, pk: 0, pkV: 0, pk2: 0, pk2V: 0, rt: -1, key: null, yaw: 0, yawV: 0, pit: 0, pitV: 0, tyaw: 0, tyawV: 0, troll: 0, trollV: 0, tpit: 0.1, tpitV: 0, hs: [mkHS(), mkHS()], eye: [0, 0, 0, 0], lanS: [0, 0], blur: 0, bth: 0, nz: [0, 0, 0, 0] };
function spg(o, x, v, tg, dt, K, D) { o[v] += ((tg - o[x]) * K - o[v] * D) * dt; o[x] += o[v] * dt; }
/* the four ways a hand is held: raised with the palm out, hanging on its way down or up, laid on the ground, planted on its knuckles.
   Each: where the wrist is from the hand's own point, the way the fingers point, the way the palm faces (s = which side of him) */
const HC = [ // dx*s, dy (game, + down), finger x*s y z, palm x*s y z
  [0, -13, 0.04, 1, 0.16, -0.1, -0.12, 1],
  [-0.06, -47, 0.3, -1, 0.34, -0.25, 0.12, 1],
  [-25, -24, 0.86, -0.36, 0.42, -0.1, -1, -0.34],
  [-5, -51, 0.14, -1, 0.22, -0.42, 0, 1]];
const V3 = new Float64Array(12);
function handPose(i, h, C, dt, cxs) { const H = RS.hs[i], s = h.s, GYv = GY, up = !h.floor && h.y < GYv - 50, cat = h.floor ? (h.pose === 'fist' ? 3 : 2) : up ? 0 : (h.y > GYv - 12 ? 2 : 1), k = H.ok ? min(1, dt * 10) : 1;
  let fx = 0, fy = 0, fz = 0, nx = 0, ny = 0, nz = 0, ox = 0, oy = 0; for (let c = 0; c < 4; c++) { H.w[c] += ((c === cat ? 1 : 0) - H.w[c]) * k; const w = H.w[c], q = HC[c]; ox += q[0] * w; oy += q[1] * w; fx += q[2] * w; fy += q[3] * w; fz += q[4] * w; nx += q[5] * w; ny += q[6] * w; nz += q[7] * w; }
  { const f_ = GB.pn[h.pn] && GB.pn[h.pn].flash > 0 ? 1 : 0; if (f_ && !H.pf && H.ok) { H.axV += s * 460; H.ayV -= 260; H.sqv += 8; } H.pf = f_; H.ft = h.fell && GB.stage === 'death' ? H.ft + dt : 0; }
  const flex = h.ct > 0 || (h.pose === 'open' && !h.ctrl && !(h.restT > 0) && sin(GB.rt * 0.9 + s) > 0.9);
  { const fr = cat === 0 && !h.ctrl ? 1 : 0; if (!H.ok) { H.ax = H.tax * fr; H.ay = H.tay * fr; H.axV = H.ayV = 0; } else { spg(H, 'ax', 'axV', H.tax * fr, dt, 170, 15); spg(H, 'ay', 'ayV', H.tay * fr, dt, 170, 15); } }
  const tc = cat === 0 ? (h.pose === 'fist' || H.grip || H.G > 0.3 ? 1 : h.pose === 'curl' || flex ? 0.5 : (s < 0 ? 0.3 : 0.06) + 0.04 * sin(GB.rt * 1.3 + s * 2)) : cat === 1 ? 0.3 : cat === 2 ? 0.34 : 1;
  if (!H.ok) { H.curl = tc; H.cv = 0; H.ok = 1; } else spg(H, 'curl', 'cv', tc, dt, 150, 17);
  /* a hand that has just come down on the ground gives: the fingers splay and settle */
  const onF = h.floor && h.y > GYv - 3 ? 1 : 0; if (onF && !H.wasF) H.sqv += 9; H.wasF = onF; spg(H, 'sq', 'sqv', 0, dt, 120, 11);
  const P = PZ.hand[i].jP; P[0] = clamp(H.curl, 0, 1.05); P[1] = 1 + clamp(H.sq, -0.4, 1.2) + (cat === 0 && h.pose === 'open' ? 0.25 : 0); P[2] = clamp(H.curl * 1.1, 0, 1); P[3] = H.w[2] * 0.9; P[4] = s; P[5] = min(8, (C.wd && C.wd[h.pn] || 0) >> 1) >> 1;
  // frame from the two directions
  let l = 1 / (hypot(fx, fy, fz) || 1); fx *= l * s; fy *= l; fz *= l; nx *= s;
  if (H.G > 0.002) { const q = ez(H.G); if (H.G < 0.05 || !H.ge) H.ge = RS.sx > J[SL.sh[i]] + s * 10 ? 1 : -1; const e = H.ge; fx += (e * 0.86 - fx) * q; fy += (0.25 - fy) * q; fz += (0.44 - fz) * q; nx += (-e * 0.3 - nx) * q; ny += (0 - ny) * q; nz += (1 - nz) * q; l = 1 / (hypot(fx, fy, fz) || 1); fx *= l; fy *= l; fz *= l; } const d = nx * fx + ny * fy + nz * fz; nx -= fx * d; ny -= fy * d; nz -= fz * d; l = 1 / (hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
  const R = PZ.hand[i].jR; R[1] = fx; R[4] = fy; R[7] = fz; R[2] = nx; R[5] = ny; R[8] = nz; R[0] = fy * nz - fz * ny; R[3] = fz * nx - fx * nz; R[6] = fx * ny - fy * nx;
  const jit = h.jit > 0 ? (floor(GB.rt * 40) & 1 ? 1 : -1) : 0;
  H.wx = GB.zx + h.x - cxs + ox * s + jit; H.wx += clamp(H.ax, -30, 30); H.wy = h.y + oy - clamp(H.sq, -1, 1) * 2 + clamp(H.ay, -44, 70); H.wz = 74;
  if (H.G > 0.002) { const q = ez(H.G), gx = RS.sx - R[1] * 30 - R[2] * 9, gy = RS.sy + R[4] * 30 + R[5] * 9, gz = RS.bz - R[7] * 30 - R[8] * 9; H.wx += (gx - H.wx) * q; H.wy += (gy - H.wy) * q; H.wz += (gz - H.wz) * q; } }
/* lay the whole figure's joints; returns false while there is nothing to show */
const SL = { sh: [100, 110], el: [103, 113], wr: [106, 116], hd: 120, nk: 123, knot: 126, eyeL: 129, eyeR: 132, lan: 135, lanT: 138, ts: 141 };
const Rt = m3(), Rh = m3(), Rz = m3(), Mq = m3();
function rigUpdate(cxs) { const C = GB.c, t = GB.rt, zx = GB.zx, S = GB.S, ph = S.phase - 1;
  let dt = RS.rt < 0 || RS.key !== C ? 0 : t - RS.rt; const fresh = RS.rt < 0 || dt < 0 || dt > 0.25 || RS.key !== C; if (fresh) { dt = 0; RS.hs[0].ok = RS.hs[1].ok = 0; RS.yaw = RS.pit = RS.yawV = RS.pitV = 0; RS.tyaw = RS.troll = RS.tyawV = RS.trollV = 0; RS.tpit = 0.1; RS.tpitV = 0; RS.nz[0] = RS.nz[1] = RS.nz[2] = RS.nz[3] = 0; } RS.rt = t; RS.key = C; if (dt > 0.05) dt = 0.05;
  const live = C.eye > 0.05 ? 1 : 0, br = sin(t * 1.05) * live, slump = C.slump || 0, a = GB.stage === 'fight' ? C.atk : null;
  /* what he is doing with his body: the hands haul the ropes that work the blade, his weight goes with it (display only) */
  { const HS = RS.hs, H0 = HS[0], H1 = HS[1], bl = C.bl, TH = GBMC.TH; let gr = 0, strain = 0, sh = 0, zb = 100, q = 0, dL = 0, jx = 0, dT = 0; H0.tax = H0.tay = H1.tax = H1.tay = 0; H0.Gt = H1.Gt = 0;
    if (a && a.type === 'pend') { gr = 1;
      if (a.st === 'tele') { const u = min(1, a.t / a.T), hi = a.side > 0 ? 0 : 1, pre = u < 0.22 ? sin(u / 0.22 * PI) : 0, hv = ez(clamp((u - 0.18) / 0.55, 0, 1));   /* reaches up the rope, then hauls it down hand under hand as the blade goes up */
        HS[hi].tay = -20 * pre + 48 * hv; HS[hi].tax = a.side * 14 * hv; HS[1 - hi].tay = -22 * hv; sh = -7 * pre + 6 * hv; }
      else { const k = clamp(bl.th / TH, -1, 1); H0.tay = k * 46; H1.tay = -k * 46; H0.tax = k * 8; H1.tax = k * 8; sh = 5 - 9 * (1 - abs(k)); zb = 100; } }
    else if (a && a.type === 'drop') { gr = 1; const far = abs(bl.px - a.x) > 26;
      if (RS.gi < 0 || (a.st === 'tele' && far && HS[0].G < 0.05 && HS[1].G < 0.05)) { let b = -1, bd = 1e9; for (let i = 0; i < 2; i++) { const h = C.hands[i]; if (h.restT > 0 || h.busy > 0 || h.ctrl || h.floor) continue; const d = abs(h.s * 100 - a.x); if (d < bd) { bd = d; b = i; } } RS.gi = b; }
      const gi = RS.gi, o = gi < 0 ? -1 : 1 - gi, HO = o < 0 ? null : HS[o];
      if (a.st === 'tele') { const u = min(1, a.t / a.T), hv = ez(clamp((u - 0.2) / 0.45, 0, 1)), up = a.t > a.T - 0.5 ? ez(min(1, (a.t - a.T + 0.5) / 0.38)) : 0;   /* takes the blade by its stem, heaves it up over his head */
        if (!far && gi >= 0) HS[gi].Gt = 1; const w = u * sqrt(u); if (HO) { HO.tay = 10 * hv + 46 * w - 10 * up; HO.tax = -C.hands[o].s * 14 * hv; } sh = 6 * hv - 22 * w - 8 * up; dL = -(4 * hv + 20 * w) + sin(t * 38) * 1.4 * w; if (!far && gi >= 0) dT = -C.hands[gi].s * -0.5 * w; }
      else if (a.st === 'fall') { zb = 100; if (gi >= 0) HS[gi].Gt = 1; if (HO) HO.tay = -34; sh = 16; }
      else if (a.st === 'lift') { zb = 100; if (gi >= 0) HS[gi].Gt = 1; if (HO) HO.tay = 20; sh = a.t > 0.25 ? -8 : 10; }
      else { zb = 100; strain = 1; const w = sin(a.t * 9.42 - 0.5); q = w > 0 ? w * w * w : 0; const oo = 1 - (a.hi | 0); HS[oo].tay = -6 + 62 * q; HS[oo].tax = -C.hands[oo].s * 12; sh = 12 - 30 * q; dL = -5 * q; jx = (a.x > 0 ? -1 : 1) * 15 * q; } }
    else if (a) { gr = 1; const hh = C.hands[a.hi], o = a.hi === 0 ? 1 : 0;
      if (!hh) { /* no hand free for it: he calls it down with both fists */ if (a.st === 'tele') { const u = ez(min(1, a.t / a.T)); H0.tay = H1.tay = -42 * u; H0.tax = 12 * u; H1.tax = -12 * u; sh = -13 * u; } else { const k = max(0, 1 - a.t * 2.5); H0.tay = H1.tay = 46 * k; sh = 14 * k; } }
      else if (a.st === 'tele') { const u = ez(min(1, a.t / a.T)); HS[o].tay = 30 * u; sh = -10 * u; } else { HS[o].tay = -14; sh = 12 * max(0, 1 - a.t * 2); } }
    else if (C.trans) { gr = 1; H0.tay = H1.tay = C.trans.t < 0.9 ? 16 : -26; sh = C.trans.t < 0.9 ? 6 : -10; }
    if (!(a && a.type === 'drop')) RS.gi = -1;
    /* dying: struck, he reels; the light goes; one arm, then the other; then the whole of him */
    { const dead = GB.stage === 'death'; if (dead && !RS.wasD && !fresh) RS.flV += 13; RS.wasD = dead;
      if (dead) { const B0 = typeof GBD3 !== 'undefined' ? GBD3.blow : 0.45, B1 = B0 + (typeof GBD3 !== 'undefined' ? GBD3.hold : 1.5), tD = GB.t - B1, u = clamp((GB.t - B0) / max(0.01, B1 - B0), 0, 1);
        if (tD < 0) { const u3 = st3(u); sh = 34 * u3 + sin(t * 2.6) * 3 * u - 12 * exp(-max(0, GB.t - B0) * 4) + sin(t * 33) * 1.8 * u * u + 5 * u * u; for (let i = 0; i < 2; i++) { HS[i].tay = (i ? 50 : 30) * u3 + sin(t * 3.1 + i * 2) * 4 * u - 16 * exp(-max(0, GB.t - B0) * 4); HS[i].tax = sin(t * 29 + i * 2) * 2 * u - C.hands[i].s * 14 * u; } }
        else { const j = tD > 2 && tD < 4.2 ? abs(sin((tD - 2) * 5)) * (1 - (tD - 2) / 2.2) : 0; const hv = tD < 0.7 ? sin(ez(tD / 0.7) * PI) : 0; sh = 34 - 30 * hv + (C.hands[1].fell ? 10 : 0) - 12 * j; for (let i = 0; i < 2; i++) { if (!C.hands[i].fell) { HS[i].tay = (i ? 50 : 30) - 46 * hv + sin(t * 3.1) * 4; HS[i].tax = sin(t * 29) * 2.4 - C.hands[i].s * 14; } else { HS[i].tay = 66; HS[i].tax = -C.hands[i].s * 20; } } } }
      if (GB.stage === 'intro') { gr = GB.t > 3 ? 1 : 0; sh = GB.t > 3 ? -9 * min(1, (GB.t - 3) * 3) : min(1, C.rise / 60) * (6 + sin(GB.t * 4.6) * 5); if (GB.t > 3) { H0.tay = H1.tay = -14; H0.tax = -8; H1.tax = 8; } } }
    { let lit = 0; for (const f of C.F) if (f.k === 'b' && f.pl && !(f.warn > 0) && f.t < 0.16) lit = 1; if (C.zap > 0) lit = max(lit, 0.6); RS.lit += (lit - RS.lit) * (lit > RS.lit ? 1 : min(1, dt * 9)); } if (C.stagT > 0 && live) sh += sin(t * 3.4) * 3.5;
    H0.grip = H1.grip = gr; RS.strain += (strain - RS.strain) * min(1, dt * 8); RS.q = q; RS.tsh = sh;
    RS.bz = zb; RS.dL += (dL - RS.dL) * (fresh ? 1 : min(1, dt * (a && a.type === 'drop' && a.st === 'fall' ? 40 : 16))); RS.jx += (jx - RS.jx) * (fresh ? 1 : min(1, dt * 22)); RS.dT += (dT - RS.dT) * (fresh ? 1 : min(1, dt * (a && a.type === 'drop' && a.st === 'fall' ? 45 : 12))); if (fresh) { RS.sh = sh; RS.shV = 0; } else spg(RS, 'sh', 'shV', sh, dt, 150, 14);
    for (let i = 0; i < 2; i++) { const H = HS[i]; if (fresh) H.G = H.Gt; else H.G += (H.Gt - H.G) * min(1, dt * (H.Gt ? 8 : 7)); }
    /* a blow that lands: he rears back from it and comes forward again */
    { const ht = GB.hitT || 0; if (!fresh && ((RS.hp >= 0 && S.hp < RS.hp - 0.01) || ht > RS.ht + 0.05)) RS.flV = min(13, max(RS.flV, 0) + 7); RS.ht = ht; } RS.hp = S.hp; if (fresh) { RS.fl = RS.flV = 0; } else spg(RS, 'fl', 'flV', 0, dt, 110, 10);
    /* the blade at rest is hauled up clear of his hand */
    RS.rw += ((C.bl.mode === 'rest' && GB.stage !== 'death' ? 1 : 0) - RS.rw) * (fresh ? 1 : min(1, dt * 4)); RS.thD = C.bl.th + (C.bl.side > 0 ? 1 : -1) * 0.3 * ez(RS.rw) + RS.strain * RS.q * 0.09 * sin(t * 31) + RS.dT;
    /* where the stem of the blade is, for the hand that takes it */
    { const th = RS.thD, L = C.bl.L - 49 + RS.dL; RS.sx = zx + C.bl.px - cxs + sin(th) * L; RS.sy = GBMC.PY + cos(th) * L; } }
  /* the trunk */
  const bx = zx + C.sway - cxs + (RS.hs[1].ay - RS.hs[0].ay) * 0.1 + RS.jx, shY = RS.sh - clamp(RS.fl, -0.3, 0.5) * 16 + 116 + slump * 34 + C.rise + C.dip + br * 1.2;   /* the chest sits lower than in the old drawing, so the hood stands clear of it on a neck */
  let tyaw = 0, tpit = 0.1 + slump * 0.2 + clamp(C.dip * 0.004, -0.12, 0.2), troll = clamp(-C.sv * 0.0011, -0.09, 0.09);
  if (a && a.type === 'pend') { tyaw = a.st === 'tele' ? -a.side * 0.2 : clamp(C.bl.th * 0.2, -0.22, 0.22); if (a.st === 'tele') troll += a.side * 0.07 * ez(min(1, a.t / a.T * 1.4)); }
  else if (a && a.type === 'drop') { tyaw = clamp(-a.x * 0.0012, -0.2, 0.2); tpit += a.st === 'tele' ? -0.05 * min(1, a.t / a.T * 1.5) - 0.2 * (a.t / a.T) * sqrt(a.t / a.T) - (a.t > a.T - 0.5 ? 0.06 * min(1, (a.t - a.T + 0.5) / 0.38) : 0) : a.st === 'fall' ? 0.34 : a.st === 'stuck' ? 0.22 - 0.36 * RS.q : 0; }
  else if (a) { tpit += a.st === 'tele' ? -0.09 * min(1, a.t / a.T * 1.6) : 0.1; }
  if (C.trans) tpit -= C.trans.t < 0.9 ? 0.1 * C.trans.t : 0.12;
  if (GB.stage === 'death') { const B0 = typeof GBD3 !== 'undefined' ? GBD3.blow : 0.45, B1 = B0 + (typeof GBD3 !== 'undefined' ? GBD3.hold : 1.5), tD = GB.t - B1, u = clamp((GB.t - B0) / max(0.01, B1 - B0), 0, 1);
    if (tD < 0) { const u3 = st3(u); troll += sin(t * 2.1) * 0.1 * u + 0.1 * u3; tpit += 0.34 * u3 + sin(t * 1.7) * 0.04 * u - 0.34 * exp(-max(0, GB.t - B0) * 3.2) + sin(t * 29) * 0.014 * u * u + 0.05 * u * u; troll += sin(t * 23) * 0.012 * u * u; }
    else { const f0 = C.hands[0].fell ? 1 : 0, f1 = C.hands[1].fell ? 1 : 0, k = sst(2, 3.6, tD), j = tD > 2 && tD < 4.2 ? abs(sin((tD - 2) * 5)) * (1 - (tD - 2) / 2.2) : 0, hv = tD < 0.7 ? sin(ez(tD / 0.7) * PI) : 0; troll += 0.1 * (1 - hv) + 0.3 * f0 - 0.52 * f1 * (1 - k * 0.7) + sin(t * 2.1) * 0.05 * (1 - k); tpit += 0.34 - 0.44 * hv + 0.1 * f1 + 0.26 * k - 0.14 * j; } }
  if (GB.stage === 'intro') { const lo = min(1, C.rise / 90); tpit += 0.4 * lo - (GB.t > 3 ? 0.16 * min(1, (GB.t - 3) * 3) : 0); troll += sin(GB.t * 2.3) * 0.075 * lo; tyaw += sin(GB.t * 1.15) * 0.16 * lo; }
  tpit -= clamp(RS.fl, -0.3, 0.3) * 0.55; troll += RS.strain * RS.q * 0.014 * sin(t * 37) + (RS.hs[1].ay - RS.hs[0].ay) * 0.0024;
  if (fresh) { RS.tyaw = tyaw; RS.tpit = tpit; RS.troll = troll; } else { spg(RS, 'tyaw', 'tyawV', tyaw, dt, 46, 11); spg(RS, 'tpit', 'tpitV', tpit, dt, a && a.type === 'drop' && a.st === 'fall' ? 420 : 60, a && a.type === 'drop' && a.st === 'fall' ? 30 : 12); spg(RS, 'troll', 'trollV', troll, dt, 60, 12); }
  rotXYZ(Rt, RS.tpit, RS.tyaw, RS.troll); mcopy(PZ.torso.jR, Rt); PZ.torso.jP[0] = br * 1.6; { const dd = GB.stage === 'death', wl = dd ? 2 : ph; PZ.torso.jP[1] = wl; PZ.head.jP[1] = wl; const yt = dd && C.hands[1].fell ? 1 : 0; RS.yb = RS.yb + (yt - RS.yb) * min(1, dt * 14); if (!dd) RS.yb = 0; PZ.torso.jP[2] = RS.yb; }
  /* the peak of the hood trails what the head does */
  { const tg = clamp(C.head.vx * 0.004 + RS.yawV * 0.25, -0.5, 0.5), tg2 = clamp(-C.head.vy * 0.004 - RS.pitV * 0.3, -0.45, 0.45); if (fresh) { RS.pk = RS.pk2 = RS.pkV = RS.pk2V = 0; } else { spg(RS, 'pk', 'pkV', tg, dt, 70, 7); spg(RS, 'pk2', 'pk2V', tg2, dt, 70, 7); } PZ.head.jP[2] = clamp(RS.pk2, -0.5, 0.5); PZ.head.jP[3] = clamp(RS.pk, -0.6, 0.6); }
  jv(SL.ts, bx, shY - 3, 0);
  for (let i = 0; i < 2; i++) { const s = C.hands[i].s; jpt(SL.sh[i], Rt, SL.ts, s * 112, -3, 4); }
  /* the head */
  const tr = C.trem > 0.05 ? C.trem : 0, hx = zx + C.head.x + C.sway * 0.7 - cxs + (tr ? sin(t * 61) * 1.2 * tr : 0), hy = C.head.y + C.rise * 0.9 + C.dip * 0.6 + sin(t * 1.05 - 0.7) * live * 2.4 + (tr ? sin(t * 47) * tr : 0);
  let nh = null; try { nh = alive().length ? near({ x: zx + C.head.x }) : null; } catch (e) { }
  let yaw = nh ? clamp((nh.x - (zx + C.head.x)) / 260, -1, 1) * -0.3 : 0, pit = 0.1 + (C.eyeK < 0 ? -C.eyeK * 0.22 : -C.eyeK * 0.1);
  pit -= clamp(RS.fl, -0.3, 0.3) * 0.9; if (a && a.type === 'pend' && a.st === 'go') yaw = clamp(-C.bl.th * 0.3, -0.34, 0.34); if (a && a.type === 'drop') { yaw = clamp(a.x / 200, -1, 1) * -0.3; pit += a.st === 'tele' ? -0.05 - 0.2 * (a.t / a.T) - (a.t > a.T - 0.5 ? 0.1 : 0) : a.st === 'fall' ? 0.3 : a.st === 'stuck' ? 0.24 - 0.3 * RS.q : 0; }
  if (a && a.type === 'bolt') pit -= a.st === 'tele' ? 0.34 * ez(min(1, a.t / a.T)) : 0.2 * max(0, 1 - a.t);
  if (GB.stage === 'death' && !C.head.down) { pit += 0.5 * clamp((GB.t - 0.45) / 1.5, 0, 1) + sin(t * 1.9) * 0.06 - 0.6 * exp(-max(0, GB.t - 0.45) * 3.2); yaw = sin(t * 1.1) * 0.2; }
  if (GB.stage === 'intro' && GB.t <= 3) { pit += 0.3 * min(1, C.rise / 90); yaw = sin(GB.t * 1.15 + 0.6) * 0.2 * min(1, C.rise / 90); }
  { const hf = GB.pn.head && GB.pn.head.flash > 0 ? 1 : 0; if (hf && !RS.hf && !fresh) { RS.pitV -= 4.5; RS.pkV += 3; } RS.hf = hf; }
  if (C.head.down) { pit = 0.5; yaw *= 0.3; } if (!live) { pit = 0.42; yaw = 0; } if (C.trans && C.trans.t > 0.9) pit = -0.28; if (GB.stage === 'intro' && GB.t > 3) pit = -0.25;
  if (fresh) { RS.yaw = yaw; RS.pit = pit; } else { spg(RS, 'yaw', 'yawV', yaw, dt, 34, 10); spg(RS, 'pit', 'pitV', pit, dt, 50, 11); }
  const roll = -C.head.tilt; rotXYZ(Rh, RS.pit, RS.yaw + RS.tyaw * 0.4, roll); mcopy(PZ.head.jR, Rh);
  jv(SL.hd, hx + 46 * sin(C.head.tilt), hy + 46 - 46 * cos(C.head.tilt), 42 + slump * 30);   // the old drawing turns the hood about its neck, 46 below its own point
  mmul(Mq, Rh, FR); jpt(SL.knot, Mq, SL.hd, 15, -60, 34); jpt(SL.eyeL, Mq, SL.hd, 30.5, 0, 19.5); jpt(SL.eyeR, Mq, SL.hd, 30.5, 0, -19.5);
  /* the arms */
  for (let i = 0; i < 2; i++) { const h = C.hands[i], s = h.s, H = RS.hs[i]; handPose(i, h, C, dt, cxs); const sh = SL.sh[i], el = SL.el[i], wr = SL.wr[i]; jv(wr, H.wx, H.wy, H.wz);
    const d = hypot(J[wr] - J[sh], J[wr + 1] - J[sh + 1], J[wr + 2] - J[sh + 2]), st = max(1, d / (UA + FA - 8)); ik2(sh, wr, el, UA * st, FA * st, s * 0.7, -1, -0.6);
    let ux = J[sh] - J[el], uy = J[sh + 1] - J[el + 1], uz = J[sh + 2] - J[el + 2], l = hypot(ux, uy, uz) || 1; PZ.ua[i].jP[0] = l / UA; frameY(PZ.ua[i].jR, J[el], J[el + 1], J[el + 2], J[sh], J[sh + 1], J[sh + 2], uy, -ux, 0);
    ux = J[el] - J[wr]; uy = J[el + 1] - J[wr + 1]; uz = J[el + 2] - J[wr + 2]; l = hypot(ux, uy, uz) || 1; PZ.fa[i].jP[0] = l / FA; frameY(PZ.fa[i].jR, J[wr], J[wr + 1], J[wr + 2], J[el], J[el + 1], J[el + 2], uy, -ux, 0); }
  /* the lantern on the tail of his noose */
  { const m0 = hx - 33, m1 = hy + 58, co = C.core, l = 22 + co.low * 22, sm = co.low * co.low * (3 - 2 * co.low), X = m0 + 33 * sm + sin(co.ang) * l, Y = min(GY - 22, m1 + cos(co.ang) * l); jv(SL.lan, X, Y, 66); rotXYZ(PZ.lan.jR, 0, 0, co.ang); PZ.lan.jP[0] = C.eye > 0.5 ? 1 : 0; jpt(SL.lanT, PZ.lan.jR, SL.lan, 0, 31, 0); }
  return true; }
/* ───────────── laying the model ───────────── */
/* a chain from a to b; bow: how far its middle hangs behind the straight line (the blade leads, the chain follows) */
function chain(ax, ay, az, bx, by, bz, bow, fr) { const d = hypot(bx - ax, by - ay, bz - az), n = max(2, round(d / 9.5)), nx = -(by - ay) / d, ny = (bx - ax) / d; UO = 0;
  for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, b0 = 4 * u0 * (1 - u0) * bow, b1 = 4 * u1 * (1 - u1) * bow, x0 = ax + (bx - ax) * u0 + nx * b0, y0 = ay + (by - ay) * u0 + ny * b0, x1 = ax + (bx - ax) * u1 + nx * b1, y1 = ay + (by - ay) * u1 + ny * b1, dd = hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / dd, uy = (y1 - y0) / dd, px = -uy, py = ux, z = az + (bz - az) * (u0 + u1) * 0.5;
    if (fr !== undefined && behindHead((x0 + x1) * 0.5, (y0 + y1) * 0.5, 74) === !!fr) continue;
    if (k & 1) csegp(x0 - ux * 2.5, y0 - uy * 2.5, z, x1 + ux * 2.5, y1 + uy * 2.5, z, 2.1, 2.1, 4);
    else { const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5, hl = d / n * 0.5 + 2.6; let qx = 0, qy = 0; for (let j = 0; j <= 8; j++) { const an = j / 8 * TAU, c = cos(an) * hl, sn = sin(an) * 4.4, x = mx + ux * c + px * sn, y = my + uy * c + py * sn; if (j) csegp(qx, qy, z, x, y, z, 2, 2, 18); qx = x; qy = y; } } } }
function rope2(a, b, r, m, sag) { const mx = (J[a] + J[b]) * 0.5, my = (J[a + 1] + J[b + 1]) * 0.5 - sag, mz = (J[a + 2] + J[b + 2]) * 0.5; UO = 0; csegp(J[a], J[a + 1], J[a + 2], mx, my, mz, r, r, m); UO = hypot(mx - J[a], my - J[a + 1]) ; csegp(mx, my, mz, J[b], J[b + 1], J[b + 2], r, r, m); UO = 0; }
/* the blade and its chain are in front of all of him but his head: they pass behind the hood, so the face is never crossed.
   A piece is laid with the back layer (behind the head, which is laid nearer the eye than it is) while it is near the hood, with the front layer otherwise */
let HDOK = 0;
function behindHead(x, y, r) { if (!HDOK) return false; const hx = J[SL.hd], y0 = J[SL.hd + 1] - 20, y1 = J[SL.hd + 1] + 88, dy = y < y0 ? y0 - y : y > y1 ? y - y1 : 0; return hypot(x - hx, dy) < r; }
/* the block on the beam, the chain and the blade; in front of him while it is dangerous or in his hand, behind him otherwise */
function layBlade(cxs, fr) { const bl = GB.c.bl, px = GB.zx + bl.px - cxs, py = GBMC.PY, th = RS.thD, L = bl.L + RS.dL, z = fr ? 100 : 78;
  at(px, py, z); if (behindHead(J[0], J[1], 46) !== !!fr) { mident(PZ.gen.jR); mBlock(PZ.gen); }
  const ex = px + sin(th) * (L - 33), ey = py + cos(th) * (L - 33); jv(3, px, py + 8, z); jv(6, px + sin(th) * (L - 76), py + cos(th) * (L - 76), z); if (L > 90) chain(J[3], J[4], J[5], J[6], J[7], J[8], clamp(-RS.bw * L * 0.9, -26, 26) + RS.strain * RS.q * 5 * sin(GB.rt * 43), fr);
  at(ex, ey, z); if (behindHead(J[0], J[1], 108) !== !!fr) { rotXYZ(PZ.blade.jR, 0, 0, th); mBlade(PZ.blade); } }
function layBack(cxs, off, body, blade) { const C = GB.c, zx = GB.zx, P = GB.pn, t = GB.rt, X0 = zx - cxs, gy = off * 2;
  /* the gallows he was cut from: post, braces, and the beam the blade runs along */
  clipY(GY); at(X0 + 4, 80 + gy, -74); mident(PZ.gen.jR); mPost(PZ.gen);
  for (let k = -3; k <= 3; k++) { at(X0 + k * 126, -44 + gy, -70); mBeam(PZ.gen); }
  HDOK = 0; if (!body) return;
  const fl = n => max(P[n] && P[n].flash > 0 ? 0.6 : 0, RS.lit * 0.42);
  setTint(RS.lit * 0.42); atJ(SL.ts); mTorso(PZ.torso);
  /* the neck pays out to wherever the hood is */
  jpt(3, Rt, SL.ts, 0, 10, 8); jpt(6, Rh, SL.hd, 0, -36, -10); UO = 0; cseg(3, 6, 30, 26, 1);
  /* nooses at the ends of the yoke */
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, an = sin(t * 1.3 + s) * 0.1 - C.sv * 0.002; jpt(9, Rt, SL.ts, s * 155, YK - 22, -22); UO = 0; csegp(J[9], J[10], J[11], J[9] + sin(an) * 22, J[10] - cos(an) * 22, J[11], 2.2, 2.2, 5); J[0] = J[9] + sin(an) * 29; J[1] = J[10] - cos(an) * 29; J[2] = J[11]; rotXYZ(Mq, 0, 0, an); mcopy(PZ.gen.jR, Mq); mNoose(PZ.gen); }
  setTint(fl('head')); atJ(SL.hd); J[2] += HLIFT; mHead(PZ.head); J[SL.eyeL + 2] += HLIFT; J[SL.eyeR + 2] += HLIFT;
  /* the eyes: two coals behind the slits */
  { const e = C.eye, k = C.eyeK, bl = (t * 0.31 % 1) < 0.03 && !C.atk; if (e > 0.02) { const open = e < 0.5 || bl || k < -0.85 ? 0.7 : k < -0.3 ? 1.7 : k > 0.5 ? 4.6 : 3.4; mmul(Mq, Rh, FR); cell(Mq, SL.eyeL, 0, 0, 0, 2.2, open, 7.6, 11); cell(Mq, SL.eyeR, 0, 0, 0, 2.2, open, 6.6, 11); } }
  setTint(fl('core'));
  if (!C.core.gone) { atJ(SL.lan); mLantern(PZ.lan); setTint(0); rope2(SL.knot, SL.lanT, 2.4, 5, 2); }
  for (let i = 0; i < 2; i++) { const h = C.hands[i]; setTint(RS.lit * 0.42); J[0] = (J[SL.sh[i]] + J[SL.el[i]]) * 0.5; J[1] = (J[SL.sh[i] + 1] + J[SL.el[i] + 1]) * 0.5; J[2] = (J[SL.sh[i] + 2] + J[SL.el[i] + 2]) * 0.5; mUpper(PZ.ua[i]);
    setTint(fl(h.pn)); J[0] = (J[SL.wr[i]] + J[SL.el[i]]) * 0.5; J[1] = (J[SL.wr[i] + 1] + J[SL.el[i] + 1]) * 0.5; J[2] = (J[SL.wr[i] + 2] + J[SL.el[i] + 2]) * 0.5; mFore(PZ.fa[i]);
    // the elbow: one ball so the two bones never part
    setTint(RS.lit * 0.42); csegp(J[SL.el[i]], J[SL.el[i] + 1], J[SL.el[i] + 2], J[SL.el[i]], J[SL.el[i] + 1], J[SL.el[i] + 2], 17.6, 17.6, 1); }
  J[SL.eyeL + 2] -= HLIFT; J[SL.eyeR + 2] -= HLIFT; HDOK = 1; setTint(0); if (blade) layBlade(cxs, 0); }
const HLIFT = 70;
function layFront(cxs, blade) { const C = GB.c, zx = GB.zx, P = GB.pn, bl = C.bl;
  if (blade) { clipY(GY + 3); layBlade(cxs, 1); }
  clipY(GY + 1);
  /* the ropes he works the gallows with: bound round each palm, up over the beam */
  for (let i = 0; i < 2; i++) { const h = C.hands[i], H = RS.hs[i], R = PZ.hand[i].jR; const dead = GB.stage === 'death'; if (dead && h.fell) { const e = min(1, H.ft / 0.4), xb = zx + h.s * 198 - cxs, yb = 46 - vy0(), len = 110 + (30 - 110) * ez(e), wb = sin(H.ft * 38) * 9 * (1 - e) + sin(GB.rt * 1.9 + i) * 2; UO = 0; csegp(xb, yb, 74, xb + wb, yb - len, 74, 2.7, 2.7, 5); for (let k = -1; k <= 1; k++) csegp(xb + wb, yb - len, 74, xb + wb + k * 2.4, yb - len - 6, 74, 1.1, 0.7, 5); continue; }
    if (h.y > GY + 40) continue; const w = SL.wr[i], x0 = J[w] + R[1] * 24 - R[2] * 9, y0 = J[w + 1] + R[4] * 24 - R[5] * 9, z0 = J[w + 2] + R[7] * 24 - R[8] * 9, x1 = zx + h.s * 198 - cxs, y1 = 46 - vy0(), bow = clamp(-H.ayV * 0.04, -6, 6) + sin(GB.rt * 1.7 + i * 2) * 1.2;
    UO = 0; csegp(x0, y0, z0, (x0 + x1) * 0.5 + bow, (y0 + y1) * 0.5, z0, 2.7, 2.7, 5); UO = hypot(x1 - x0, y1 - y0) * 0.5; csegp((x0 + x1) * 0.5 + bow, (y0 + y1) * 0.5, z0, x1, y1, z0, 2.7, 2.7, 5); UO = 0; }
  for (let i = 0; i < 2; i++) { const h = C.hands[i]; if (h.y > GY + 70) continue; setTint(max(P[h.pn] && P[h.pn].flash > 0 ? 0.6 : 0, RS.lit * 0.42)); atJ(SL.wr[i]); mHand(PZ.hand[i]); }
  setTint(0); }
/* ───────────── his hall, drawn smooth ─────────────
   What stands and happens round him (the dead oak and the ridge of the hanged, the hanged on their ropes, the scaffold, the chains that shut the hall,
   fire, lightning, the warnings on the floor and their pay-off) is drawn here with curves at the sharpness of the display, in the same places, sizes and
   timing as the old drawing. Only this giant's path uses it: the other giants and the old drawing of this one are untouched. Drawing only. */
const A3 = { sc: null, sk: 0, bar: null, bk: 0, bh: 0, pts: null };
const BP = new Float64Array(24);
const hiK = () => max(2, typeof HIRES_NOW === 'number' ? HIRES_NOW | 0 : 1);
function sLine(X, x0, y0, x1, y1, w, c) { X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke(); }
function rr(X, x, y, w, h, r) { if (X.roundRect) X.roundRect(x, y, w, h, r); else X.rect(x, y, w, h); }
function sEll(X, x, y, rx, ry, c) { X.fillStyle = c; X.beginPath(); X.ellipse(x, y, rx, ry, 0, 0, TAU); X.fill(); }
/* a small hanged body: (x, y) is where the rope ends */
function hanged3(X, x, y, v, k) { const Bu = GBM[0], Ro = GBM[2]; k = k || 1; X.lineCap = 'round';
  sLine(X, x - 1.6 * k, y + 22 * k, x - 1.9 * k, y + 31 * k, 3.4 * k, Bu[0]); sLine(X, x + 1.8 * k, y + 22 * k, x + 2 * k, y + 30 * k, 3.4 * k, Bu[0]);
  sLine(X, x - 1.6 * k, y + 22 * k, x - 1.9 * k, y + 30 * k, 1.5 * k, Bu[3]); sLine(X, x + 1.8 * k, y + 22 * k, x + 2 * k, y + 29 * k, 1.5 * k, Bu[2]);
  sEll(X, x - 2 * k, y + 32 * k, 1.8 * k, 1.1 * k, Ro[1]); sEll(X, x + 2.2 * k, y + 31 * k, 1.8 * k, 1.1 * k, Ro[1]);
  sEll(X, x, y + 16.5 * k, 5 * k, 7.2 * k, Bu[0]); sEll(X, x, y + 16.5 * k, 3.9 * k, 6.2 * k, Bu[v ? 3 : 2]); sEll(X, x - 1.5 * k, y + 15 * k, 1.5 * k, 4.6 * k, Bu[5]);
  sLine(X, x - 4.6 * k, y + 12 * k, x - 5 * k, y + 21 * k, 1.8 * k, Bu[0]); sLine(X, x + 4.6 * k, y + 12 * k, x + 5 * k, y + 22 * k, 1.8 * k, Bu[0]);
  sEll(X, x + 0.4 * k, y + 7.4 * k, 3 * k, 3.4 * k, Bu[0]); sEll(X, x + 0.4 * k, y + 7.2 * k, 2.2 * k, 2.6 * k, Bu[v ? 4 : 3]); sEll(X, x - 0.4 * k, y + 6.2 * k, 1 * k, 1.1 * k, Bu[6]);
  sLine(X, x - 2.4 * k, y + 10.4 * k, x + 3 * k, y + 10.6 * k, 1.1 * k, Ro[4]); }
/* the hill of the hanged and the dead oak: the old picture's own shapes (same seeds, same boughs), as tapering strokes */
function scene3() { const K = hiK(); if (A3.sc && A3.sk === K) return A3.sc;
  const w = 472, h = 214, c = mk(w * K, h * K), X = c.getContext('2d'), Wo = GBM[4], MO = typeof MOOR !== 'undefined' ? MOOR : ['#020507', '#050b0e', '#091416', '#0e1f21', '#14302f', '#1c4340', '#275a53', '#357466', '#4a917a'], pts = [];
  X.scale(K, K); X.lineCap = 'round'; X.lineJoin = 'round'; let sd = 23; const r = () => { sd = (sd * 16807 + 7) % 2147483647; return sd / 2147483647; };
  const tree = pass => { sd = 23;
    const seg = (x, y, an, len, wd, dep) => { const n = max(3, floor(len / 4)), q = [];
      for (let i = 0; i < n; i++) { const ww = max(1, round(wd * (1 - i / n * 0.5))), hw = ww / 2; q.push(x, y, wd * (1 - i / n * 0.5));
        if (pass === 1) { if (ww > 5) { r(); r(); } else r(); if (dep < 2 && i % 5 === 2 && y < 120) pts.push([round(x), round(y + hw)]); }
        x += cos(an) * 4; y += sin(an) * 4; an += (r() - 0.5) * 0.28; if (y < 6) an = abs(an) < PI / 2 ? 0.15 : PI - 0.15; }
      q.push(x, y, wd * 0.5);
      const run = (dx, dy, kw, add, col) => { for (let i = 0; i + 5 < q.length; i += 3) { const a = max(1, q[i + 2]), b = max(1, q[i + 5]); sLine(X, q[i] + dx * a, q[i + 1] + dy * a, q[i + 3] + dx * b, q[i + 4] + dy * b, max(0.5, (a + b) * 0.5 * kw + add), col); } };
      if (pass === 0) run(0, 0, 1, 2.4, Wo[0]);
      else { run(0, 0, 1, 0, Wo[dep > 1 ? 2 : 3]); if (wd > 2.4) { run(0.1, 0.3, 0.3, 0, Wo[1]); run(-0.12, -0.2, 0.44, 0, Wo[dep > 1 ? 4 : 5]); run(-0.18, -0.36, 0.1, 0, Wo[6]); } }
      if (dep < 3 && wd > 2.5) { const k = dep === 0 ? 3 : 2; for (let j = 0; j < k; j++) seg(x, y, an + (j - (k - 1) / 2) * 0.75 + (r() - 0.5) * 0.3, len * (0.5 + r() * 0.25), wd * 0.6, dep + 1); }
      else if (pass === 1) { for (let j = 0; j < 3; j++) { const ex = x + cos(an + (j - 1) * 0.7) * (6 + r() * 6), ey = y + sin(an + (j - 1) * 0.7) * (6 + r() * 6); sLine(X, x, y, ex, ey, 0.9, Wo[j ? 2 : 4]); } } };
    /* the trunk */
    { const tp = 43.3, bt = 58; X.beginPath(); X.moveTo(236 - bt / 2, 216); X.lineTo(236 - tp / 2, 30); X.lineTo(236 + tp / 2, 30); X.lineTo(236 + bt / 2, 216); X.closePath();
      if (pass === 0) { X.strokeStyle = Wo[0]; X.lineWidth = 2.4; X.stroke(); X.fillStyle = Wo[0]; X.fill(); }
      else { X.fillStyle = Wo[2]; X.fill(); X.fillStyle = Wo[4]; X.beginPath(); X.moveTo(236 - bt / 2, 216); X.lineTo(236 - tp / 2, 30); X.lineTo(236 - tp / 2 + tp * 0.3, 30); X.lineTo(236 - bt / 2 + bt * 0.3, 216); X.closePath(); X.fill(); sLine(X, 236 - bt / 2 + 1, 216, 236 - tp / 2 + 1, 30, 1.6, Wo[5]); } }
    seg(214, 60, PI + 0.42, 150, 20, 0); seg(258, 60, -0.42, 150, 20, 0); seg(220, 44, PI + 0.95, 90, 14, 1); seg(252, 44, -0.95, 90, 14, 1); seg(210, 90, PI + 0.1, 170, 13, 1); seg(262, 90, -0.1, 170, 13, 1); };
  tree(0); tree(1);
  /* the far hanged, small and still */
  for (let i = 0; i < 9; i++) { const p = pts[floor(r() * pts.length)]; if (!p || abs(p[0] - 236) < 110) continue; const L = 14 + r() * 26; sLine(X, p[0] + 0.5, p[1], p[0] + 0.5, p[1] + L, 0.8, GBM[2][2]);
    sEll(X, p[0] + 0.5, p[1] + L + 2, 2.4, 2.4, Wo[0]); sEll(X, p[0] + 0.5, p[1] + L + 8.5, 3.4, 5, Wo[0]); sEll(X, p[0] - 0.6, p[1] + L + 8, 1, 3.6, Wo[3]); sLine(X, p[0] - 1, p[1] + L + 13, p[0] - 1.2, p[1] + L + 17.5, 1.6, Wo[0]); sLine(X, p[0] + 2, p[1] + L + 13, p[0] + 2.1, p[1] + L + 16.5, 1.6, Wo[0]); }
  /* the ridge: a dark swell of ground, rim-lit by the storm */
  const top = x => 176 - 20 * exp(-(((x - 236) / 170) ** 2)) + sin(x * 0.05) * 3 + (fbm(x * 0.06, 2) - 0.5) * 10;
  const ridge = d => { X.beginPath(); X.moveTo(-1, top(0) + d); for (let x = 0; x <= w; x += 2) X.lineTo(x, top(x) + d); };
  ridge(0); X.lineTo(w + 1, h + 1); X.lineTo(-1, h + 1); X.closePath(); X.fillStyle = MO[1]; X.fill();
  X.save(); X.clip(); for (let y = 182; y < h; y += 5) for (let x = (y % 10) * 2; x < w; x += 9) { const v = fbm(x * 0.08, y * 0.16); if (v > 0.56) sEll(X, x, y, 3 + v * 4, 1.1, MO[2]); } X.restore();
  ridge(2); X.strokeStyle = MO[3]; X.lineWidth = 2.6; X.stroke(); ridge(0.4); X.strokeStyle = MO[5]; X.lineWidth = 1; X.stroke();
  for (let x = 0; x < w; x++) if (hash(x, 4) < 0.35) { const y0 = top(x), hh = 2 + hash(x, 5) * 3; sLine(X, x, y0, x + (hash(x, 7) - 0.5) * 2, y0 - hh, 0.8, hash(x, 6) < 0.5 ? MO[4] : MO[2]); }
  for (const [gx, hh, s] of [[40, 54, 1], [96, 40, -1], [382, 44, 1], [436, 58, -1]]) { const y0 = top(gx);
    sLine(X, gx, y0 + 1, gx, y0 - hh, 4.6, Wo[0]); sLine(X, gx, y0 - hh - 1, gx + s * 22, y0 - hh - 1, 4.6, Wo[0]); sLine(X, gx, y0 - hh + 12, gx + s * 10, y0 - hh + 1, 2.6, Wo[0]);
    sLine(X, gx, y0, gx, y0 - hh, 2.4, Wo[3]); sLine(X, gx - 0.6, y0, gx - 0.6, y0 - hh, 0.9, Wo[5]); sLine(X, gx, y0 - hh - 1, gx + s * 21, y0 - hh - 1, 2.2, Wo[4]);
    const rx = gx + s * 18, L = 8 + (gx % 9), ry = y0 - hh + 3; sLine(X, rx, ry, rx, ry + L, 0.8, GBM[2][3]); sEll(X, rx, ry + L + 2, 2.4, 2.4, Wo[0]); sEll(X, rx, ry + L + 9, 3.4, 5.4, Wo[0]); sEll(X, rx - 1, ry + L + 8.5, 1, 3.8, MO[4]); sLine(X, rx - 1.2, ry + L + 14, rx - 1.4, ry + L + 19, 1.6, Wo[0]); sLine(X, rx + 1.6, ry + L + 14, rx + 1.8, ry + L + 18, 1.6, Wo[0]); }
  for (let i = 0; i < 16; i++) { const gx = 14 + i * 29 + round(hash(i, 14) * 12); if (abs(gx - 236) < 80) continue; const y0 = top(gx), t = hash(i, 15) < 0.5;
    sLine(X, gx + 0.5, y0 + 1, gx + 0.5, y0 - 9.5, 3.2, Wo[0]); if (t) sLine(X, gx - 3, y0 - 6.5, gx + 4.5, y0 - 6.5, 3.2, Wo[0]); else sEll(X, gx + 0.5, y0 - 10.5, 2.2, 1.8, MO[3]);
    sLine(X, gx + 0.5, y0, gx + 0.5, y0 - 9, 1.1, MO[4]); if (t) sLine(X, gx - 2.6, y0 - 6.6, gx + 4, y0 - 6.6, 1, MO[4]); }
  /* ground mist */
  for (let b = 0; b < 3; b++) { X.beginPath(); X.moveTo(-1, h + 1); for (let x = 0; x <= w; x += 4) X.lineTo(x, 186 + b * 9 - (fbm(x * 0.03, 5 + b * 3) - 0.5) * 16); X.lineTo(w + 1, h + 1); X.closePath(); X.globalAlpha = 0.34; X.fillStyle = b === 2 ? MO[4] : MO[3]; X.fill(); } X.globalAlpha = 1;
  A3.pts = pts.filter((p, i) => i % 2 === 0 && abs(p[0] - 236) > 30); A3.ropes = [-178, -122, 118, 184].map(rx => { let best = null; for (const p of pts) if (!best || abs(p[0] - 236 - rx) < abs(best[0] - 236 - rx)) best = p; return [best[0] - 236, best[1]]; }); A3.sc = c; A3.sk = K; return c; }
function sceneDraw(X0, off) { const c = scene3(), K = A3.sk, sm = g.imageSmoothingEnabled, ex = max(0, ceil((W - 472) / 2)) + 16, ey = gbVY() + 12; g.imageSmoothingEnabled = true;
  g.drawImage(c, X0, off, 472, 214);
  g.save(); g.translate(X0, off); g.scale(-1, 1); g.drawImage(c, 0, 0, ex * K, c.height, 0, 0, ex, 214); g.restore();
  g.save(); g.translate(X0 + 944, off); g.scale(-1, 1); g.drawImage(c, (472 - ex) * K, 0, ex * K, c.height, 472 - ex, 0, ex, 214); g.restore();
  g.drawImage(c, 0, 0, c.width, 1, X0, off - ey, 472, ey + 0.5);
  const lg = g.createLinearGradient(0, off, 0, off - ey); lg.addColorStop(0, 'rgba(2,5,7,0)'); lg.addColorStop(1, 'rgba(2,5,7,0.92)'); g.fillStyle = lg; g.fillRect(X0 - ex, off - ey, 472 + ex * 2, ey);
  g.imageSmoothingEnabled = sm; }
/* rope, a loop of rope, an impact ring, the mark on a part that can be hurt */
function rope3(x0, y0, x1, y1, w) { g.save(); g.lineCap = 'round'; g.strokeStyle = '#120a06'; g.lineWidth = w + 1.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#86703f'; g.lineWidth = w; g.stroke(); g.lineCap = 'butt'; g.strokeStyle = '#d2bc82'; g.lineWidth = w * 0.4; g.setLineDash([w * 0.9, w * 1.1]); g.beginPath(); g.moveTo(x0 - w * 0.2, y0); g.lineTo(x1 - w * 0.2, y1); g.stroke(); g.restore(); }
function loop3(X, Y, rx, ry, w, hot, a0, a1) { if (a0 == null) { a0 = 0; a1 = TAU; } g.save(); g.strokeStyle = '#120a06'; g.lineWidth = w + 1.4; g.beginPath(); g.ellipse(X, Y, rx, ry, 0, a0, a1); g.stroke(); g.strokeStyle = hot ? '#fff2c8' : '#a89058'; g.lineWidth = w; g.stroke(); g.restore(); }
function ring3(X, Y, r, u) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - u) * 0.8; g.strokeStyle = '#ffe9b8'; g.lineWidth = 1 + 3 * (1 - u); g.beginPath(); g.ellipse(X, Y, r, r * 0.2, 0, 0, TAU); g.stroke(); g.globalAlpha = (1 - u) * 0.35; g.lineWidth = 5 + 4 * (1 - u); g.stroke(); g.restore(); }
function weak3(X, Y, w, h) { const t = GB.rt, pu = 0.5 + 0.5 * sin(t * 7), cy = Y - h * 0.5, rx = w + 7 + pu * 2, ry = h * 0.5 + 7 + pu * 2; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#ffcf7a'; g.globalAlpha = 0.25 + 0.2 * pu; g.lineWidth = 5; g.beginPath(); g.ellipse(X, cy, rx, ry, 0, 0, TAU); g.stroke(); g.globalAlpha = 0.75; g.lineWidth = 1.4; g.setLineDash([rx * 0.5, rx * 0.28]); g.lineDashOffset = -t * 26; g.beginPath(); g.ellipse(X, cy, rx, ry, 0, 0, TAU); g.stroke(); g.restore(); }
/* fire: three tongues inside one another */
function tearD(x, y, w, h, tx) { g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 1.15, y - h * 0.5, tx, y - h); g.quadraticCurveTo(x + w * 1.15, y - h * 0.5, x + w, y); g.quadraticCurveTo(x, y + w * 0.7, x - w, y); g.fill(); }
function flame3(x, y, wd, c0, c1, c2) { const t = GB.rt, hh = (wd + 1) * 2.4 + sin(t * 13 + x) * 1.7 + sin(t * 23 + x * 0.7) * 1.1, ln = sin(t * 9 + x * 1.3) * wd * 0.6; if (hh < 1) return;
  g.fillStyle = c0; tearD(x, y, wd + 0.9, hh, x + ln); g.fillStyle = c1; tearD(x, y, wd * 0.66 + 0.3, hh * 0.7, x + ln * 0.6); g.fillStyle = c2; tearD(x, y, wd * 0.32 + 0.15, hh * 0.4, x + ln * 0.3); }
/* lightning: the old bolt's own corners, as a lit line */
function bolt3(x0, y0, x1, y1, f, big) { const n = 9; BP[0] = x0; BP[1] = y0; for (let i = 1; i <= n; i++) { const u = i / n; BP[i * 2] = x0 + (x1 - x0) * u + (i < n ? (hash(i, f) - 0.5) * (big ? 44 : 22) : 0); BP[i * 2 + 1] = y0 + (y1 - y0) * u; }
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(BP[0], BP[1]); for (let i = 1; i <= n; i++) g.lineTo(BP[i * 2], BP[i * 2 + 1]);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45; g.strokeStyle = '#3a6aa8'; g.lineWidth = big ? 8 : 5.5; g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#bfe8ff'; g.lineWidth = big ? 3.4 : 2.4; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = big ? 1.5 : 1; g.stroke();
  if (big) for (let i = 2; i < n; i += 3) { const d = hash(i + 20, f) < 0.5 ? -1 : 1, qx = BP[i * 2] + d * (14 + hash(i, f + 3) * 16), qy = BP[i * 2 + 1] + 12 + hash(i, f + 5) * 14; g.beginPath(); g.moveTo(BP[i * 2], BP[i * 2 + 1]); g.lineTo(qx, qy); g.lineTo(qx + d * 8, qy + 12); g.strokeStyle = '#bfe8ff'; g.lineWidth = 1.6; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 0.7; g.stroke(); }
  g.restore(); }
/* the scaffold the heroes climb */
function plat3(p, x0, y) { const O = GBM[4], I = GBM[3], b = GY - y, x1 = x0 + p.w; g.save(); g.lineCap = 'round';
  sLine(g, x0 + 8, y + 9, x1 - 9, GY - 4, 4, O[0]); sLine(g, x1 - 9, y + 9, x0 + 8, GY - 4, 4, O[0]); sLine(g, x1 - 9, y + 9, x0 + 8, GY - 4, 2, '#3c2616'); sLine(g, x0 + 8, y + 9, x1 - 9, GY - 4, 2, '#5a3a22'); g.lineCap = 'butt';
  for (let k = 0; k < 2; k++) { const sx = k ? x1 - 9 : x0 + 5; g.fillStyle = O[0]; g.fillRect(sx - 1, y + 5, 6, b - 5); g.fillStyle = '#5a3a22'; g.fillRect(sx, y + 5, 4, b - 5); g.fillStyle = '#b58454'; g.fillRect(sx + 0.2, y + 5, 0.9, b - 5); g.fillStyle = '#2a1a10'; g.fillRect(sx + 2.9, y + 5, 1.1, b - 5); }
  g.fillStyle = O[0]; g.beginPath(); rr(g, x0 - 3, y - 1, p.w + 6, 8, 1.6); g.fill(); g.fillStyle = '#73492a'; g.beginPath(); rr(g, x0 - 2, y, p.w + 4, 6, 1); g.fill(); g.fillStyle = '#3c2616'; g.fillRect(x0 - 1.5, y + 4, p.w + 3, 1.7); g.fillStyle = '#d2a66e'; g.fillRect(x0 - 1.5, y + 0.2, p.w + 3, 0.9);
  for (let x = x0 + 6; x < x1; x += 11) { g.fillStyle = O[1]; g.fillRect(x, y + 1, 0.7, 4.6); sEll(g, x + 3.5, y + 2.5, 0.75, 0.75, I[6]); }
  g.restore(); }
/* the chains that shut the hall while he lives */
function barrier3(cx) { if (typeof lock === 'undefined' || !lock || GB.stage === 'done' || GB.stage === 'off') return; const K = hiK(), hh = GY + gbVY(); let c = A3.bar;
  if (!c || A3.bk !== K || A3.bh !== hh) { c = A3.bar = mk(22 * K, hh * K); A3.bk = K; A3.bh = hh; const X = c.getContext('2d'), Ir = GBM[3]; X.scale(K, K); X.lineCap = 'round';
    for (const [x, y1, ph] of [[4, hh - 2, 0], [11, hh, 3], [17, hh - 5, 1]]) { for (let y = -2 - ph, k = 0; y < y1 - 3; y += 4.2, k++) { if (k & 1) { sLine(X, x, y - 0.6, x, y + 4.8, 2.4, Ir[0]); sLine(X, x, y - 0.4, x, y + 4.6, 1.1, Ir[4]); } else { X.strokeStyle = Ir[0]; X.lineWidth = 2.6; X.beginPath(); X.ellipse(x, y + 2.1, 1.9, 2.9, 0, 0, TAU); X.stroke(); X.strokeStyle = Ir[5]; X.lineWidth = 1.1; X.stroke(); X.strokeStyle = Ir[7]; X.lineWidth = 0.5; X.beginPath(); X.ellipse(x, y + 2.1, 1.9, 2.9, 0, PI * 1.05, PI * 1.6); X.stroke(); } }
      X.fillStyle = Ir[0]; X.beginPath(); rr(X, x - 3.4, y1 - 3.4, 7.6, 4.6, 1.2); X.fill(); X.fillStyle = Ir[4]; X.beginPath(); rr(X, x - 2.4, y1 - 2.4, 5.6, 2.6, 0.8); X.fill(); X.fillStyle = Ir[6]; X.fillRect(x - 2, y1 - 2.2, 2.4, 0.8); } }
  const sw = sin(GB.rt * 1.3 * PI) * 0.5 + 0.5, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.drawImage(c, lock[0] - cx - 21 + sw, -gbVY(), 22, hh); g.save(); g.translate(lock[1] - cx + 21 - sw, -gbVY()); g.scale(-1, 1); g.drawImage(c, 0, 0, 22, hh); g.restore(); g.imageSmoothingEnabled = sm; }
/* ── the warnings: the world's own signs, the same widths and beats as before ── */
function tong3(x, Y, h, s, P, now) { if (h < 0.6) return; const w = 2 + h * 0.13, tx = x + s * h * 0.3; g.fillStyle = GBT.INK; tearD(x, Y + 0.6, w + 1.1, h + 1.8, tx); g.fillStyle = now ? P[2] : P[1]; tearD(x, Y + 0.6, w, h, tx); g.fillStyle = now ? P[3] : P[2]; tearD(x, Y + 0.6, w * 0.6, h * 0.72, x + (tx - x) * 0.7); g.fillStyle = now ? '#ffffff' : P[3]; tearD(x, Y + 0.6, w * 0.26, h * 0.42, x + (tx - x) * 0.4); }
function lens3(X, Y, r, th, c) { g.fillStyle = c; g.beginPath(); g.moveTo(X - r, Y); g.quadraticCurveTo(X, Y - th, X + r, Y); g.quadraticCurveTo(X, Y + th, X - r, Y); g.fill(); }
function mark3(X, Y, hw, u, rem, pi, seed, o) { const P = GBT.P[pi], t = GB.rt, now = rem < GBT.NOW; u = clamp(u, 0, 1); const reach = now ? hw : max(4, hw * min(1, 0.25 + u)), k = now ? 1 : u, th = now ? 3.4 : 1.2 + 2.4 * (0.4 + 0.6 * u); o = o || {};
  if (o.sh) { g.globalAlpha = 0.3 + 0.5 * k; sEll(g, X, Y + 1.6, hw * (1.1 - 0.15 * k), 3, '#04030a'); g.globalAlpha = 1; }
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16 + 0.3 * k; sEll(g, X, Y, reach * 1.25, 5 + 5 * k, P[1]); g.restore();
  lens3(X, Y + 1, reach + 1.2, th + 1.3, GBT.INK); lens3(X, Y + 1, reach, th, now ? P[3] : P[1]); lens3(X, Y + 1, reach * 0.62, th * 0.5, now ? '#ffffff' : P[3]);
  for (let i = -3; i <= 3; i++) { const x = X + i * hw / 4 + (hash(i + 5, seed) - 0.5) * 4, kk = 0.5 + 0.5 * sin(t * 13 + i * 2.1 + seed), thr = now ? 0.15 : 0.75 - u * 0.5; if (abs(x - X) > reach - 3 || kk < thr) continue; tong3(x, Y, (now ? 6 + kk * 8 : 3 + kk * (2 + u * 5)) * min(1, (kk - thr) * 5), i & 1 ? 1 : -1, P, now); }
  for (let s = -1; s <= 1; s += 2) tong3(X + s * hw, Y + 1, now ? 15 : 6 + u * 5 + 0.8 * sin(t * 17 + s), s, P, now);
  for (let i = 0; i < 3; i++) { const px = X + (hash(i, seed + 11) - 0.5) * 1.6 * hw, q = (t * (2.2 + i * 0.7) + hash(i, seed)) % 1, py = Y - 2 - sin(q * PI) * (2 + u * 7); sEll(g, px, py, 1.9, 1.9, GBT.INK); sEll(g, px, py, 1.2, 1.2, o.peb || '#8a8474'); sEll(g, px - 0.4, py - 0.4, 0.5, 0.5, P[3]); } }
function rake3(x0, x1, Y, dir, u, rem, pi, seed) { const P = GBT.P[pi], t = GB.rt, now = rem < GBT.NOW, len = x1 - x0, n = floor(len / 3); u = clamp(u, 0, 1); const hd = now ? len : len * min(1, u / 0.6), xa = dir > 0 ? x0 : x1, xb = xa + dir * hd;
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(xa, Y + 0.5); for (let s = 6; s < hd; s += 6) g.lineTo(xa + dir * s, Y + 0.5 + (hash((s / 6 | 0) + 40, seed) - 0.5) * 1.6); g.lineTo(xb, Y + 0.5);
  g.strokeStyle = GBT.INK; g.lineWidth = 4; g.stroke(); g.strokeStyle = now ? P[3] : P[1]; g.lineWidth = 2.2; g.stroke(); g.strokeStyle = now ? '#ffffff' : P[2]; g.lineWidth = 0.9; g.stroke();
  /* light running along it the way the blow will go */
  g.globalCompositeOperation = 'lighter'; const ph = (t * 260) % 90; for (let s0 = ph - 90; s0 < hd; s0 += 90) { const a = max(0, s0), b = min(hd, s0 + 14); if (b - a < 1) continue; g.strokeStyle = P[3]; g.lineWidth = 2.4; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(xa + dir * a, Y + 0.3); g.lineTo(xa + dir * b, Y + 0.3); g.stroke(); } g.restore();
  for (let j = 0; j * 9 < hd - 2; j++) { const s = j * 9 + 4, x = xa + dir * s, dh = hd - s, run = ((s - t * 260) % 90 + 90) % 90, hot = now || (dh < 12 && hd < len) || run < 14, kk = 0.5 + 0.5 * sin(t * 12 + j * 2.7 + seed), thr = now ? 0.25 : hot ? 0.2 : 0.8 - u * 0.3; if (kk < thr) continue; tong3(x, Y, (now ? 6 + kk * 6 : hot ? 5 + kk * 4 : 3 + kk * 3) * min(1, (kk - thr) * 5), dir, P, now || hot); }
  if (!now && hd < len && hd > 3) for (let k = 0; k < 3; k++) { const x = xb - dir * (3 + k * 6), q = (t * 5 + k * 0.33) % 1; g.globalAlpha = 0.6 * (1 - q); sEll(g, x, Y - 2 - q * 6, 2.6 + q * 2.4, 2 + q * 1.6, k ? '#7a7468' : '#b8b0a0'); } g.globalAlpha = 1;
  tong3(xa, Y + 1, now ? 15 : 7 + u * 5, -dir, P, now); if (hd >= len) tong3(dir > 0 ? x1 : x0, Y + 1, now ? 15 : 7 + u * 5, dir, P, now); }
function wind3(x0, x1, y0, y1, dir, u, rem, pi, seed) { const P = GBT.P[pi], t = GB.rt, now = rem < GBT.NOW, len = max(8, x1 - x0); u = clamp(u, 0, 1); const n = 6 + round(u * 6); g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) { const sp = 190 + hash(i, seed) * 170, px = (hash(i, seed + 1) * len + t * sp) % len, l = (6 + u * 10 + hash(i, seed + 4) * 6) * (now ? 1.7 : 1), xh = dir > 0 ? x0 + px : x1 - px, y = y0 + hash(i, seed + 2) * (y1 - y0), xt = xh - dir * l, e = min(1, min(px, len - px) / 24); if (e < 0.05) continue;
    g.globalAlpha = e; sLine(g, xt, y, xh, y, 3.2, GBT.INK); sLine(g, xt, y, xh, y, 1.2, P[1]); sLine(g, xh - dir * l * 0.5, y, xh, y, 1.7, now ? P[3] : P[2]); sEll(g, xh - dir * 1.5, y, 3, 1.5, now ? '#ffffff' : P[3]); } g.restore(); }
function grit3(X, y0, y1, hw, seed, c) { const t = GB.rt, H = max(10, y1 - y0); for (let i = 0; i < 6; i++) { const x = X + (hash(i, seed + 21) - 0.5) * 2 * hw, q = (t * (1.1 + hash(i, seed + 22) * 0.8) + hash(i, seed + 23)) % 1, y = y0 + q * q * H; g.globalAlpha = min(1, (1 - q) * 4); sEll(g, x, y, 1.4, 1.9, GBT.INK); sEll(g, x, y, 0.8, 1.3, c); } g.globalAlpha = 1; }
function ember3(x0, y, w, pi) { const P = GBT.P[pi], t = GB.rt; for (let x = x0 + 2; x < x0 + w - 2; x += 5) { if (hash(x - x0, 7) < 0.25) continue; const k = 0.5 + 0.5 * sin(t * 12 + x * 1.7); tong3(x + 0.5, y - 0.5, 2.5 + k * 4, (x & 1) ? 1 : -1, P, false); } }
function leader3(X, u, rem, seed) { const n = 8, now = rem < GBT.NOW, t = GB.rt, f = floor(t * 20), reach = now ? n : max(1, ceil(n * u)), top = -4 - gbVY(); let px = X + (hash(0, seed) - 0.5) * 30, py = top; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(px, py);
  for (let k = 1; k <= reach; k++) { px = k === n ? X : X + (hash(k, seed) - 0.5) * 22; py = k / n * (GY - 3); if (k === reach && !now) { const q = (t * 20) % 1; g.lineTo(px, py - (1 - q) * 6); py -= (1 - q) * 6; } else g.lineTo(px, py); }
  g.strokeStyle = '#16264a'; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = now ? '#ffffff' : '#6c9ad8'; g.lineWidth = 1.2; g.stroke(); if (!now) { sEll(g, px, py, 2.2, 2.2, '#16264a'); sEll(g, px, py, 1.4, 1.4, '#ffffff'); }
  for (let i = 0; i < 3; i++) { const kk = 0.5 + 0.5 * sin(t * 15 + i * 2.2 + seed); if (kk < 0.7 - u * 0.5) continue; const x = X + (hash(i, seed + 5) - 0.5) * 22, h = 2 + kk * (2 + u * 5); sLine(g, x, GY, x, GY - h, 2.6, '#16264a'); sLine(g, x, GY, x, GY - h, 1, '#e8f6ff'); } g.restore(); }
/* the pay-off where a sign stood: the blow breaks out of the floor and is gone in a third of a second */
function fx3(cx) { const F = GBT.fx; if (!F.length) return; for (let k = F.length - 1; k >= 0; k--) { const e = F[k], a = GB.rt - e.t0; if (a < 0 || a > 0.3) { F.splice(k, 1); continue; } const P = GBT.P[e.pi], X = e.x - cx, Y = e.y, hw = e.hw, v = a / 0.3, n = max(3, round(hw / 5));
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - v) * 0.7; sEll(g, X, Y - 1, hw + 6 + v * 12, 4 + (1 - v) * 5, P[2]); g.restore();
    if (a < 0.08) { g.globalAlpha = 1 - a / 0.08; lens3(X, Y - 1.5, hw + 1.5, 5.2, GBT.INK); lens3(X, Y - 1.5, hw, 4, P[3]); lens3(X, Y - 1.5, hw - 2, 2.2, '#ffffff'); g.globalAlpha = 1; }
    const rise = sin(min(1, v * 2.2) * PI * 0.5), al = 1 - v * v;
    for (let i = 0; i < n; i++) { const uu = (i + 0.5) / n * 2 - 1, x = X + uu * (hw - 1) * (1 + v * 0.36), h0 = (10 + hash(i, e.s) * 12) * (1 - abs(uu) * 0.45), h = h0 * (0.5 + 1.4 * rise) * (1 - v * 0.35), w = (2.4 + h0 * 0.07) * (1 - v * 0.75), tx = x + uu * v * 9;
      g.globalAlpha = al; g.fillStyle = GBT.INK; tearD(x, Y + 0.5, w + 1, h + 1.6, tx); g.fillStyle = v < 0.2 ? P[3] : v < 0.55 ? P[2] : P[1]; tearD(x, Y + 0.5, w, h, tx); if (v < 0.6) { g.fillStyle = v < 0.25 ? '#ffffff' : P[3]; tearD(x, Y + 0.5, w * 0.45, h * 0.6, x + (tx - x) * 0.6); } }
    g.globalAlpha = 1; } }
/* cracks a landing leaves in the floor */
function decal3(X, d) { const n = d.sm ? 3 : 6; g.save(); g.globalAlpha = min(1, d.t); g.lineCap = 'round'; g.strokeStyle = '#020507'; for (let i = 0; i < n; i++) { const k = hash(d.x | 0, i), s = i & 1 ? 1 : -1, l = (d.sm ? 5 : 9) + k * (d.sm ? 6 : 16), y = GY - 0.6 - (i % 3) * 0.9; g.lineWidth = 1.5 - (i % 3) * 0.3; g.beginPath(); g.moveTo(X + s * 2, y); g.lineTo(X + s * (2 + l * 0.6), y - (k - 0.5) * 2.4); g.lineTo(X + s * (l + 2), y - 1.4 - k); g.stroke(); } sEll(g, X, GY - 1, 4.4, 1.9, '#020507'); g.restore(); }
/* the rope is cut: the long end whips back up, the loop falls away, the freed blow goes home in the hood */
function cut3(cx, C) { const q = C.hcut, X = GB.zx + q.x - cx, u = min(1, q.t / 0.6), top = -4 - gbVY(), ye = q.y - u * (2 - u) * (q.y - top - 24), wx = sin(q.t * 46) * 4 * (1 - u);
  rope3(X + 1, top, X + wx, ye, 3); g.save(); g.lineCap = 'round'; for (let i = -1; i <= 1; i++) sLine(g, X + wx, ye, X + wx + i * 1.6, ye + 4.5 - abs(i), 0.9, i ? '#b4a078' : '#f0e6c4'); g.restore(); loop3(X + u * 10, q.y + 2 + u * u * 170, 6.5, 3.4, 2.4, 0);
  const m = gbmHeadPos(C), hx = m[0] - cx, hy = m[1] - 34, k = q.t / 0.14;
  if (k < 1.4) for (let i = 0; i < 9; i++) { const v = i / 8; if (v > k || v < k - 0.55) continue; const px = X + (hx - X) * v, py = q.y + (hy - q.y) * v - sin(v * PI) * 12, s = v > k - 0.2 ? 3 : 2; sEll(g, px, py, s + 0.8, s + 0.8, '#1a0806'); sEll(g, px, py, s, s, v > k - 0.2 ? '#ffffff' : '#ffe08a'); }
  if (q.t > 0.12 && q.t < 0.36) { const w = (q.t - 0.12) / 0.24, r = 5 + w * 16; g.save(); g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const an = i * PI / 4 + 0.39, c = cos(an), s = sin(an) * 0.8; sLine(g, hx + c * r * 0.6, hy + s * r * 0.6, hx + c * r, hy + s * r, 3.4 * (1 - w) + 1, '#1a0806'); sLine(g, hx + c * r * 0.6, hy + s * r * 0.6, hx + c * r, hy + s * r, 2 * (1 - w) + 0.5, w < 0.35 ? '#ffffff' : '#ffe08a'); } g.restore(); if (w < 0.4) glow(hx, hy, 16, 'rgba(255,255,255,0.95)', 0.8 * (1 - w / 0.4)); } }
/* ───────────── drawing him in the game ─────────────
   The two entry points of the giant (back: behind the heroes, front: before them) are wrapped. What is scenery, warning or effect is drawn as before, by the
   game's own helpers; the figure, the gallows and the blade come from the model. If anything here fails, or WebGL is not there, the old giant draws. */
let use3 = false, broken = 0, warned = 0;
const ST = { back: 0, front: 0, n: 0, mode: '' };
function fail(e) { broken++; if (!warned) { warned = 1; try { console.warn('boss3d: falling back to the drawn giant: ' + (e && e.stack || e)); } catch (x) { } } win.B3D_ERR = String(e && e.message || e); }
function eyeCols(ph, hot) { const E = GBMC.EYE[ph] || GBMC.EYE[0], E2 = GBMC.EYE2[ph] || GBMC.EYE2[0]; if (hot) setMatCol(11, '#ffffff', '#ffffff', '#ffffff'); else setMatCol(11, E, E, ph > 1 ? '#ffd08a' : ph > 0 ? '#f4ffb0' : '#c8ffe0'); RIMC = ph > 1 ? [255, 150, 70] : ph > 0 ? [240, 130, 84] : [226, 112, 78]; }   /* the rim is the eclipse behind him: ember, hotter as the tree burns */
const SHO = { sh: 1 };
function galM() { const ex = max(0, ceil((W - 472) / 2)) + 16; return { ex, width: 472 + ex * 2 }; }
/* the noose that holds a hero: the rope and the far half of the loop are drawn behind him, the near arc in front, so the loop goes round his neck */
function hangAt() { const C = GB.c, h = C && C.hang && heroes[C.hang.i]; if (!h) return null; const sw = sin(GB.rt * 2.3) * 1.5; return [h.x + 1.5 + sw * 0.3, round(h.y) - 30.5, h.x + 1]; }
function back3(cx) { const C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt; if (!C) return true; scene3(); const sp = { pts: A3.pts, ropes: A3.ropes, gal: galM() };
  const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, f30 = floor(t * 30), t0 = NOW();
  gbExtClip(X0);
  const off = round((1 - rv) * 120); sceneDraw(X0, off);
  sp.ropes.forEach((r, i) => { const L = [58, 44, 50, 66][i], an = sin(t * 1.1 + i * 1.7) * 0.11 + sin(t * 0.37 + i) * 0.06 + C.sv * 0.0008, x0 = X0 + 236 + r[0], y0 = r[1] + off, x1 = x0 + sin(an) * L, y1 = y0 + cos(an) * L; rope3(x0, y0, x1, y1, 1.3); g.save(); g.translate(x1, y1 - 2); g.rotate(-an * 0.7); hanged3(g, 0, 0, i & 1, 1); g.restore(); });
  if (C.burn > 0) { /* the tree burns: fire runs along the boughs in clumps of tongues over a bed of glow, not candle by candle */
    const n = min(sp.pts.length, 44), k = floor(n * C.burn), tt = GB.rt; g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < k; i++) { const p = sp.pts[floor(i * sp.pts.length / n)]; if (C.burn < 1 && hash(i, 77) > C.burn * 1.4) continue; g.globalAlpha = 0.1 + 0.04 * sin(tt * 9 + i * 1.7); sEll(g, X0 + p[0], p[1] + off - 6, 17, 11, '#ff7a22'); } g.restore();
    for (let i = 0; i < k; i++) { const p = sp.pts[floor(i * sp.pts.length / n)], h1 = hash(i, 3), h2 = hash(i, 9); if (C.burn < 1 && hash(i, 77) > C.burn * 1.4) continue; const X = X0 + p[0], Y = p[1] + off - 2;
      flame3(X - 5 - h2 * 3, Y + 1, 1.2 + h2 * 1.8, '#a8300c', '#ffa03a', '#fff6d8'); flame3(X + 5 + h1 * 3, Y + 1, 1 + h1 * 1.6, '#a8300c', '#ffa03a', '#fff6d8'); flame3(X, Y, 3.6 + h1 * 4, '#a8300c', '#ffa03a', '#fff6d8'); } }
  if (C.zap > 0 && (f30 & 1)) { bolt3(X0 + 236 + (hash(1, floor(C.zap * 20)) - 0.5) * 120, -gbVY(), X0 + 236, 34 + off, f30, true); g.fillStyle = 'rgba(190,232,255,0.12)'; g.fillRect(X0 - sp.gal.ex, -gbVY(), sp.gal.width, GY + gbVY()); }
  const body = rv >= 0.4, cxs = round(cx); pace();
  eyeCols(ph, GB.hitT > 0);
  if (body) rigUpdate(cxs);
  if (!layerBegin('back', 2.6)) return false;
  { const a = NOW(); layBack(cxs, off, body, rv > 0.6); const b = NOW(), c = layerEnd('back'); const d = NOW(); layerPut(c); const e = NOW(); ST.lay = b - a; ST.gpu = d - b; ST.put = e - d; }
  if (body) { /* light that is light, not paint: the glow of the eyes and of the lantern */
    const e = C.eye, k = C.eyeK;
    if (e > 0.5) for (const o of [SL.eyeL, SL.eyeR]) glow(J[o], -J[o + 1] - vy0(), 11 + ph * 3 + (k > 0.5 ? 7 : 0), ph > 1 ? 'rgba(255,140,60,0.9)' : 'rgba(150,240,190,0.9)', k > 0.5 ? 0.34 : 0.2);
    if (!C.core.gone && e > 0.5) { const op = GB.pn.core && GB.pn.core.open, pul = 0.5 + 0.5 * sin(t * (5 + ph * 2)); glow(J[SL.lan], -J[SL.lan + 1] - vy0(), 30 + pul * 6 + (op ? 16 : 0), op ? 'rgba(255,220,150,0.9)' : 'rgba(255,150,70,0.9)', 0.4 + (op ? 0.25 : 0)); } }
  /* behind the lane the heroes fight in he falls back two steps */
  g.fillStyle = 'rgba(2,5,7,0.12)'; g.fillRect(X0 - sp.gal.ex, 150, sp.gal.width, 14); g.fillStyle = 'rgba(2,5,7,0.24)'; g.fillRect(X0 - sp.gal.ex, 164, sp.gal.width, GY - 164);
  for (const d of C.decals) decal3(zx + d.x - cx, d);
  { const hg = hangAt(); if (hg) { rope3(hg[2] - cx, -4 - gbVY(), hg[0] - cx, hg[1] - 2.6, 3.2); loop3(hg[0] - cx, hg[1], 6.2, 2.9, 2.6, 0, PI, TAU); } }
  ST.back = NOW() - t0; return true; }
function front3(cx) { const C = GB.c; if (!C) return true; const sp = { gal: galM() }; const t0 = NOW(); if (C.hcut) cut3(cx, C);
  if (C.hang && heroes[C.hang.i]) { const h = heroes[C.hang.i], X = round(h.x - cx), Y = round(h.y) - 30; { const hg = hangAt(); loop3(hg[0] - cx, hg[1], 6.2, 2.9, 2.6, 0, 0, PI); } if (floor(GB.rt * 6) & 1) try { if (typeof hfText === 'function') hfText(HF5, 'SLÅ', X, Y - 22, '#ffe08a', 1, 3); } catch (e) { } }
  const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, on = floor(t * 12) & 1, f30 = floor(t * 30), bl = C.bl, rv = GB.stage === 'intro' ? C.reveal : 1;
  if (a && a.type === 'pend') { const X = round(zx + a.px - cx), tele = a.st === 'tele', dir = tele ? -a.side : (sign(-sin((2.9 + ph * 0.25) * a.t)) * a.side || 1), u = tele ? a.t / a.T : 1, rem = tele ? a.T - a.t : 9;
    if (!a.hi) rake3(X - 76, X + 76, GY, dir, u, rem, 0, 5); else { wind3(X - 92, X + 92, GY - 108, GY - 62, dir, u, rem, 0, 5); for (const p of gbPL()) if (p.gb) ember3(p.x - p.w / 2 - cx, p.y, p.w, 0); } }
  if (a && a.type === 'drop' && (a.st === 'tele' || a.st === 'fall')) { const X = round(zx + a.x - cx), fall = a.st === 'fall'; mark3(X, GY, 28, fall ? 1 : a.t / a.T, fall ? 0 : a.T - a.t, 0, 7, SHO); if (!fall) grit3(X, GBMC.PY + bl.L, GY, 22, 7, GBM[3][5]); }
  /* the blade worked loose from the ground: dust at its foot with every heave */
  if (a && a.type === 'drop' && a.st === 'stuck' && RS.q > 0.02) { const X = zx + a.x - cx; for (let k = 0; k < 4; k++) { const s = k & 1 ? 1 : -1, q = RS.q; g.globalAlpha = 0.5 * q; sEll(g, X + s * (8 + k * 5 + q * 6), GY - 2 - q * (3 + k * 2), 4 + q * 4, 2.4 + q * 2.4, k < 2 ? '#8a8474' : '#5e5a50'); } g.globalAlpha = 1; }
  for (const f of C.F) { if (!f.pl) continue; const X = round(zx + f.x - cx), u = clamp(1 - f.warn / f.w0, 0, 1), hw = f.k === 'n' ? 11 : 13;
    if (f.warn > 0) mark3(X, GY, hw, u, f.warn, 0, 20 + floor(f.sw * 90), SHO);
    if (f.k === 'n') { const ly = f.warn > 0 ? -14 + (GY - 30) * (1 - (1 - u) * (1 - u)) : GY - 44 - (1 - f.t / 0.45) * 300, sx = f.warn > 0 ? sin(t * 5 + f.sw * 6) * 3 * (1 - u) : 0; if (ly > -20) { rope3(X, -4 - gbVY(), X + sx, ly - 9, 2.6); loop3(X + sx, ly, f.warn > 0 ? 8 : 4, f.warn > 0 ? 10 : 12, 2.4, !(f.warn > 0) && !on); rope3(X + sx, ly - 14, X + sx, ly - 8, 4); } }
    else if (f.warn > 0) leader3(X, u, f.warn, floor(f.sw * 90));
    else if (f.t > 0.2 || (f30 & 1)) { bolt3(X + (hash(2, f30) - 0.5) * 60, -4 - gbVY(), X, GY - 2, f30, false); sEll(g, X, GY - 2, 15, 3.4, '#bfe8ff'); sEll(g, X, GY - 7, 6, 8, '#bfe8ff'); sEll(g, X, GY - 1.5, 9.5, 1.8, '#ffffff'); sEll(g, X, GY - 6, 2.8, 5.5, '#ffffff'); glow(X, GY - 6, 40, 'rgba(190,232,255,0.9)', 0.5); } }
  for (const f of C.fires) { const X = round(zx + f.x - cx), k = min(1, f.t / 0.6); for (let d = -8; d <= 7; d += 5) flame3(X + d, GY, (1.5 + hash(d, 5) * 2) * k, '#a8300c', '#ffa03a', '#fff6d8'); glow(X, GY - 5, 20, 'rgba(255,150,60,0.9)', 0.22 * k); }
  /* the blade's passage through the air: a wake that follows the edge and thins out */
  const cxs = round(cx), blade = rv > 0.6;
  if (blade) { const px = zx + bl.px - cxs, py = GBMC.PY, th = RS.thD, w = clamp(th - RS.bth, -0.3, 0.3); RS.bth = th; RS.bw += (clamp(w, -0.12, 0.12) - RS.bw) * 0.3; RS.blur += (clamp(abs(w) * 22, 0, 1) - RS.blur) * 0.35;
    if (RS.blur > 0.06 && abs(w) > 0.004 && RS.bz >= 60) { const sg = w > 0 ? 1 : -1, a0 = PI / 2 - th; g.save(); g.lineCap = 'butt'; for (let q = 0; q < 5; q++) { const sp_ = min(0.5, abs(w) * (2.2 + q * 1.6)), a1 = a0 + sg * sp_; g.globalAlpha = RS.blur * (0.5 - q * 0.09); g.strokeStyle = q < 2 ? '#f2f4ff' : '#9aa2c0'; g.lineWidth = 3 - q * 0.45; g.beginPath(); g.arc(px, py, bl.L - 2 - q * 3.5, min(a0, a1), max(a0, a1)); g.stroke(); } g.restore(); } }
  if (layerBegin('front', 1.3)) { layFront(cxs, blade); layerPut(layerEnd('front')); } else return false;
  for (const r of C.rings) { if (r.t < 0) continue; const u = r.t / r.max; ring3(zx + r.x - cx, r.y, 8 + r.r * (1 - (1 - u) * (1 - u)), u); }
  fx3(cx);
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) weak3(p.px - cx, p.py, p.w, p.h);
  ST.front = NOW() - t0; ST.n++; ST.mode = MODE; return true; }
/* a giant with a 3D figure: its back and front (and its scaffold, and the chains that shut its hall) are wrapped; whatever fails, the old drawing draws.
   o: { back(cx), front(cx) -> true when drawn, plat(p, x0, y), barrier(cx), clip (the old back clipped the hall), reset() } */
const G3 = new Map();
function giant3(DEF, o) { if (!DEF || typeof DEF.back !== 'function' || G3.has(DEF)) return; G3.set(DEF, o); const oB = DEF.back, oF = DEF.front;
  DEF.back = function (cx) { use3 = false; if (win.B3D && broken < 3) { MODE = pickMode(); if (MODE) { let ok = false; g.save(); try { ok = o.back(cx); } catch (e) { fail(e); } g.restore(); if (ok) { use3 = true; if (o.clip) gbExtClip(round(GB.zx - 236 - cx)); return; } } } return oB.call(this, cx); };
  if (typeof DEF.plat === 'function' && o.plat) { const oP = DEF.plat; DEF.plat = function (p, x0, y) { if (use3) { let ok = false; g.save(); try { o.plat(p, x0, y); ok = true; } catch (e) { fail(e); } g.restore(); if (ok) return; } return oP.apply(this, arguments); }; }
  DEF.front = function (cx) { if (use3) { let ok = false; g.save(); try { ok = o.front(cx); } catch (e) { fail(e); } g.restore(); if (ok) return; } return oF.call(this, cx); }; }
try { if (typeof gbBarrier === 'function') { const oB2 = gbBarrier; gbBarrier = function (cx) { const o = use3 && win.B3D ? G3.get(GB.def) : null; if (o && o.barrier) { let ok = false; g.save(); try { o.barrier(cx); ok = true; } catch (e) { fail(e); } g.restore(); if (ok) return; } return oB2.apply(this, arguments); }; } } catch (e) { }
/* a giant whose 3D path needs none of the old baked sprites (o.lazy) does not bake them while the 3D path draws him: the old drawing bakes them, a job a frame, if it is ever needed */
const NOBAKE = [];
function lazy3(D) { const o = D && G3.get(D); if (!o || !o.lazy || !D.bake) return 0; if (!D.spr) { D.spr = {}; D.bi = 0; } if (!D.bk3) D.bk3 = D.bake;
  if (D.bake === D.bk3 && D.bi >= D.bk3.length) return 0;                                    /* really baked: nothing to manage */
  const m = win.B3D_MODE, k = win.B3D && broken < 3 && m !== 'old' && (m === 'sw' || GLST !== -1 || win.B3D_SW) ? 1 : 2; D.bake = k === 1 ? NOBAKE : D.bk3; return k; }
try { if (typeof gbPreBake === 'function') { const oPB = gbPreBake; gbPreBake = function () { try { const D0 = GBDEF[gbKey()]; if (D0 && G3.has(D0) && GLST === 0 && win.B3D && win.B3D_MODE !== 'sw' && win.B3D_MODE !== 'old' && (typeof state === 'undefined' || state === 'play')) glInit(); lazy3(D0); } catch (e) { } return oPB.apply(this, arguments); }; }
  if (typeof gbBakeStep === 'function') { const oBS = gbBakeStep; gbBakeStep = function () { try { const D = GB.def; if (lazy3(D) === 2 && GB.stage !== 'intro') while (D.bi < D.bake.length) D.bake[D.bi++](D.spr); } catch (e) { } return oBS.apply(this, arguments); }; } } catch (e) { }
if (typeof GBDEF !== 'undefined' && GBDEF.hangman) giant3(GBDEF.hangman, { back: back3, front: front3, plat: plat3, barrier: barrier3, clip: 1, lazy: 1, reset() { RS.rt = -1; } });
/* F6: the new figure or the old drawing */
let labT = 0;
function setB3D(v) { win.B3D = !!v; try { win.localStorage.setItem('askfall.b3d', v ? '1' : '0'); } catch (e) { } labT = NOW(); broken = 0; for (const o of G3.values()) if (o.reset) o.reset(); }
if (typeof win.addEventListener === 'function') win.addEventListener('keydown', e => { if (e && e.code === 'F6' && !e.repeat) { if (e.preventDefault) e.preventDefault(); setB3D(!win.B3D); } });
/* the small label after F6, drawn over the finished frame */
if (typeof win.render === 'function' && typeof document !== 'undefined') { /* the frame is the game's: the label is a DOM note, so nothing of the game's drawing is touched */
  let el = null; const show = () => { try { if (!el) { el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);padding:4px 10px;background:rgba(8,6,12,0.82);color:#e8dcc0;font:12px monospace;letter-spacing:1px;border:1px solid #5e5c78;z-index:50;pointer-events:none;transition:opacity .3s'; document.body.appendChild(el); }
      el.textContent = win.B3D ? (GLST === -1 ? 'F6  JÄTTAR: 3D (EJ TILLGÄNGLIG HÄR)' : 'F6  JÄTTAR: 3D') : 'F6  JÄTTAR: RITADE'; el.style.opacity = '1'; clearTimeout(show.t); show.t = setTimeout(() => { el.style.opacity = '0'; }, 1600); } catch (e) { } };
  win.addEventListener('keydown', e => { if (e && e.code === 'F6' && !e.repeat) show(); }); }
/* ───────────── PESTDOKTORN (act 1) ─────────────
   The second giant on the same renderer: his own model, his own rig and acting, his drowned street drawn smooth. Everything is read from the
   fight's plain state (GB.c of GBDEF.doctor: hands, head, the key on its chain, the water, what he is doing); nothing is written to it.
   Space as before: x = screen x, y up from the top of the view, z toward the eye. He stands waist-deep: the hump of his back is a dome behind
   the head, the head (hat, goggles, beak) hangs low in front of it on a ringed neck that pays out when he stabs. */
const SD = { sh: [200, 210], el: [203, 213], wr: [206, 216], hd: 220, ts: 241, key: 250, keyT: 253, cen: 256, eyeL: 262, eyeR: 265, nk: 268, mt: 271 };
const DS = { hyD: 0, hyV: 0, wasPk: 0, hup: 0, rt: -1, key: null, sh: 0, shV: 0, tpit: 0.08, tpitV: 0, tyaw: 0, tyawV: 0, troll: 0, trollV: 0, pit: 0, pitV: 0, yaw: 0, yawV: 0, hr: 0, hrV: 0, lx: 0, lxV: 0, fl: 0, flV: 0, hp: -1, ht: 0, hf: 0, hat: 0, q: 0, wasD: 0, kx: 0, ky: 0, kan: 0, kout: 0, cenOn: 0, hfront: 0, thr: 0 };
const UAD = 88, FAD = 80;
const PZD = { head: mkPose(), torso: mkPose(), ua: [mkPose(), mkPose()], fa: [mkPose(), mkPose()], key: mkPose(), cen: mkPose() };
const Dt = m3(), Dh = m3(), Dq = m3(), Dm = m3(), Dn = m3();
/* [y, forward, front, back, side, keel] */
const R_DMA = [58, -12, 18, 22, 40, 0, 52, -11, 32, 34, 70, 0, 38, -8, 43, 41, 98, 0, 16, -4, 51, 46, 118, 0, -10, 0, 56, 50, 131, 0, -40, 2, 62, 52, 146, 0, -80, 3, 66, 54, 158, 0, -130, 4, 70, 55, 170, 0, -180, 4, 72, 56, 176, 0];
const DOPEN = [0, 0, 0, 1, 1, 2, 2, 2], F_DMA = (i, k, m) => (k < DOPEN[i] || k >= 24 - DOPEN[i]) ? 0 : m;
const R_DIN = [20, -6, 30, 30, 70, 0, -10, -2, 46, 40, 104, 0, -40, 0, 51, 42, 112, 0, -80, 0, 54, 44, 118, 0, -130, 0, 57, 46, 124, 0, -180, 0, 59, 46, 128, 0];
const R_DCOL = [2, -6, 30, 36, 52, 0, 30, -9, 34, 44, 64, 0, 54, -12, 37, 50, 74, 0, 62, -13, 38, 52, 78, 0], F_DCOL = (i, k, m) => (k <= 4 || k >= 20) ? 0 : m;
const R_DCRW = [15, 0, 25, 25, 27, 0, 18, 0, 24.5, 24.5, 26.5, 0, 24, 0, 24, 24, 26, 0, 38, -1, 21, 21, 23, 0, 46, -2, 17, 17, 19, 0, 49, -2.5, 11, 11, 12.5, 0];
const R_DBRM = [16.5, 0, 25, 25, 27, 0, 14.5, 1, 48, 44, 64, 0, 12, 1, 47, 43, 63, 0, 11, 0, 24, 24, 26, 0];
const DRA = new Float64Array(5);
const DARY = j => 30 - 210 * (j / 10) * (0.35 + 0.65 * j / 10), DARW = y => 94 * sqrt(clamp((30 - y) / 210, 0, 1));
function lofAt(R, y, o) { let i = 0; while (i < R.length - 12 && y < R[i + 6]) i += 6; const u = clamp((R[i] - y) / (R[i] - R[i + 6]), 0, 1); for (let k = 0; k < 5; k++) o[k] = R[i + 1 + k] + (R[i + 7 + k] - R[i + 1 + k]) * u; }
/* a point on the front of a loft at height y, z across: how far forward its skin is there */
function lofX(R, y, z) { lofAt(R, y, DRA); const q = z / DRA[3]; return DRA[0] + DRA[1] * sqrt(max(0, 1 - q * q)); }
/* a ring of iron or brass in a plane: centre on a frame, radius, tube; nx picks the plane (0: faces forward, 1: lies flat, 2: faces the side) */
function torus(mx, b, x, y, z, R, r, m, ax, n) { n = n || 12; for (let k = 0; k < n; k++) { const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, c0 = cos(a0) * R, s0 = sin(a0) * R, c1 = cos(a1) * R, s1 = sin(a1) * R; if (ax === 1) { jpt(580, mx, b, x + c0, y, z + s0); jpt(583, mx, b, x + c1, y, z + s1); } else if (ax === 2) { jpt(580, mx, b, x + c0, y + s0, z); jpt(583, mx, b, x + c1, y + s1, z); } else { jpt(580, mx, b, x, y + c0, z + s0); jpt(583, mx, b, x, y + c1, z + s1); } cseg(580, 583, r, r, m); } }
/* the trunk: a long waxed coat buttoned over a deep chest, a short cape of hide over hunched shoulders, a collar standing behind the hat, the dose belt */
const R_DCT = [14, -4, 22, 26, 36, 0, 2, -2, 36, 36, 84, 0, -10, 0, 44, 40, 110, 0, -36, 2, 48, 42, 108, 0, -70, 3, 50, 43, 100, 0, -110, 3, 51, 44, 96, 0, -180, 3, 52, 44, 98, 0];
const R_DPE = [18, -6, 24, 28, 40, 0, 8, -4, 40, 40, 90, 0, -6, -1, 50, 44, 122, 0, -20, 1, 54, 46, 130, 0, -32, 2, 55, 47, 132, 0];
const Dcp = m3();
function mDocTorso(p) { mmul(Mw, p.jR, FR); const wl = p.jP[1], br = p.jP[0];
  UO = 0; SMV = 1; loft(Mw, 0, br * 0.6, 0, 0, R_DCT, 24, 29, 0); SMV = 0;
  /* the front of the coat: a placket, two rows of brass buttons */
  { const x0 = lofX(R_DCT, -40, 0) + 0.8, x1 = lofX(R_DCT, -112, 0) + 0.8; bar(Mw, 0, x0, -34, 0, x1, -114, 0, 11, 2.4, 30); for (const y of [-48, -61, -99, -111]) for (let s = -1; s <= 1; s += 2) cell(Mw, 0, lofX(R_DCT, y, s * 16) + 1.6, y, s * 16, 2.2, 3.3, 3.3, 37); }
  /* the dose belt, its buckle, and what hangs from it */
  { let px = 0, py = 0, pz = 0; for (let k = 0; k <= 14; k++) { const z = (k / 7 - 1) * 92, y = -76 - 3 * (1 - (z / 92) * (z / 92)), x = lofX(R_DCT, y, z) + 3.4; if (k) { jpt(3, Mw, 0, px, py, pz); jpt(6, Mw, 0, x, y, z); cseg(3, 6, 4, 4, 14); } px = x; py = y; pz = z; } }
  { const bx = lofX(R_DCT, -79, 0) + 6; bar(Mw, 0, bx, -72, 0, bx, -86, 0, 13, 3, 37); bar(Mw, 0, bx + 1.6, -76, 0, bx + 1.6, -82, 0, 6, 2, 12); }
  for (let k = 0; k < 6; k++) { const z = (k - 2.5) * 23 + (k < 3 ? -8 : 8), x = lofX(R_DCT, -86, z) + 7.4, broke = wl >= 2 ? (k === 1 || k === 4 || k === 2) : wl >= 1 ? k === 4 : false, hang = sin(k * 2.1) * 1.4;
    jpt(3, Mw, 0, x, -80, z); jpt(6, Mw, 0, x, -84, z); cseg(3, 6, 2.4, 2.4, 31);
    jpt(3, Mw, 0, x, -85, z + hang * 0.3); jpt(6, Mw, 0, x + 0.6, broke ? -90 : -99, z + hang); cseg(3, 6, 3.6, 3.6, 36);
    if (!broke) { jpt(3, Mw, 0, x + 1.4, -92, z + hang * 0.7); jpt(6, Mw, 0, x + 1.6, -98, z + hang); cseg(3, 6, 2.9, 2.9, 35); } }
  /* a studded strap from under the cape down to the belt */
  { let px = 0, py = 0, pz = 0; for (let i = 0; i <= 5; i++) { const u = i / 5, y = -26 - u * 50, z = -94 + u * 40, x = lofX(R_DCT, y, z) + 3.2; if (i) { jpt(3, Mw, 0, px, py, pz); jpt(6, Mw, 0, x, y, z); cseg(3, 6, 3.4, 3.4, 14); } px = x; py = y; pz = z; if (i === 2 || i === 3 || i === 4) cell(Mw, 0, x + 2.6, y, z, 1.8, 1.8, 1.8, 37); } }
  /* the hunch of his back under the hide */
  cell(Mw, 0, -26, -10, 0, 40, 24, 70, 20);
  /* two shoulders under the hide with the neck's dip between them, and the coat's collar standing behind the hat */
  for (let s = -1; s <= 1; s += 2) { cell(Mw, 0, -6, 2, s * 78, 44, 34, 46, 20); cell(Mw, 0, 16, -4, s * 100, 30, 24, 30, 20); }
  cell(Mw, 0, -22, 22, 0, 9, 40, 52, 30); cell(Mw, 0, -17, 20, 0, 7, 34, 44, 29); for (let s = -1; s <= 1; s += 2) cell(Mw, 0, -10, 24, s * 42, 12, 22, 10, 30);
  /* the cape: it hangs lower in front, its hem rolled */
  rotXYZ(Dn, 0.2, 0, 0); mmul(Dq, p.jR, Dn); mmul(Dcp, Dq, FR); SMV = 1; loft(Dcp, 0, br, 0, 0, R_DPE, 24, 20, 0); SMV = 0; ropeRing(Dcp, 0, -32, 2 + br, 55.6, 47.6, 132.6, 2.6, 14, 36, 0, 0);
  /* the hem hangs in uneven points */
  for (let k = 0; k < 9; k++) { const z = (k - 4) * 29 + sin(k * 3.3) * 6, ln = 9 + 9 * (0.5 + 0.5 * sin(k * 5.1 + 1)); cell(Dcp, 0, lofX(R_DPE, -32, z) + br - 2, -34 - ln * 0.45, z, 5, ln, 11, 20); }
  /* what the fight has done to him: the hide slit, the coat torn */
  if (wl >= 1) { gash(Dcp, 0, lofX(R_DPE, -4, -80) + 1, -4, -80, lofX(R_DPE, -28, -92) + 1, -28, -92, 12); gash(Dcp, 0, lofX(R_DPE, 2, 68) + 1, 2, 68, lofX(R_DPE, -24, 84) + 1, -24, 84, 12); }
  if (wl >= 2) { gash(Mw, 0, lofX(R_DCT, -44, -72) + 1, -44, -72, lofX(R_DCT, -70, -64) + 1, -70, -64, 12); gash(Mw, 0, lofX(R_DCT, -46, 60) + 1, -46, 60, lofX(R_DCT, -68, 76) + 1, -68, 76, 12); gash(Dcp, 0, lofX(R_DPE, 4, -30) + 1, 4, -30, lofX(R_DPE, -22, -52) + 1, -22, -52, 12); }
}
/* the head. Anchor: the head's own point of the fight (the goggles 2 above it, the tip of the beak 61 below). jP: 1 wear, 2 how far the hat has slid, 3 lens size L, 4 lens size R */
function mDocHead(p) { mmul(Mw, p.jR, FR); const wl = p.jP[1], sl = p.jP[2] || 0;
  UO = 0; cell(Mw, 0, -8, 0, 0, 30, 33, 34, 30);                       // the cowl
  cell(Mw, 0, 8, -5, 0, 23, 25, 27, 31);                               // the mask over the face
  cell(Mw, 0, 14, -20, 0, 15, 12, 17, 31);                             // the cheeks, where the beak is sewn on
  /* the beak: three lengths of stitched leather to a brass point */
  jpt(3, Mw, 0, 23, -10, 0); jpt(6, Mw, 0, 33, -33, 0); jpt(9, Mw, 0, 32, -51, 0); jpt(12, Mw, 0, 28.5, -60.5, 0);
  cseg(3, 6, 13.5, 9.6, 31); cseg(6, 9, 9.6, 5.2, 31); cseg(9, 12, 5.2, 1.5, 37);
  jpt(15, Mw, 0, 33, -31, 0); jpt(18, Mw, 0, 33.1, -34.5, 0); cseg(15, 18, 10.4, 10.2, 37);      // a brass band where the lengths meet
  for (let k = 0; k < 5; k++) { const u = k / 4, y = -13 - u * 16, x = 34.5 + u * 6.5; jpt(15, Mw, 0, x, y, -2.4); jpt(18, Mw, 0, x + 0.4, y - 1, 2.4); cseg(15, 18, 1, 1, 12); }   // the seam down its ridge
  for (let s = -1; s <= 1; s += 2) { cell(Mw, 0, 27, -27, s * 9.4, 2, 2.4, 1.4, 12); cell(Mw, 0, 29, -32, s * 8.6, 1.8, 2.2, 1.3, 12); }      // breathing holes
  /* the goggles: brass rings, dark glass, the light far back in them */
  for (let s = -1; s <= 1; s += 2) { const z = s * 17, big = p.jP[s < 0 ? 3 : 4];
    cell(Mw, 0, 26, -2, z, 5, 10.5, 10.5, wl >= 2 && s > 0 ? 12 : 36); torus(Mw, 0, 29.5, -2, z, 10.6, 2.7, 37, 0, 14);
    if (big > 0.05 && !(wl >= 2 && s > 0)) cell(Mw, 0, 30.2, -2, z, 2, big, big, 11);
    if (wl >= 1 && s < 0) { jpt(15, Mw, 0, 32.6, 5, z - 5); jpt(18, Mw, 0, 32.8, -3, z + 1); cseg(15, 18, 0.9, 0.9, 34); jpt(15, Mw, 0, 32.8, -3, z + 1); jpt(18, Mw, 0, 32.6, -9, z - 2); cseg(15, 18, 0.9, 0.9, 34); }
    jpt(15, Mw, 0, 22, -2, s * 27); jpt(18, Mw, 0, 2, 1, s * 33.5); cseg(15, 18, 3.2, 3.2, 14); }                  // the strap round the head
  bar(Mw, 0, 31.5, -2, -4.2, 31.5, -2, 4.2, 4, 3, 37, 0, 1, 0);                                                       // the bridge
  /* the hat: a wide brim and a dented crown, a band with a buckle; it rides on its own small frame so it can slide */
  rotXYZ(Dn, sl * 0.5, 0, sl * 0.16); mmul(Dq, p.jR, Dn); mmul(Dm, Dq, FR); jpt(21, Mw, 0, sl * 9, -sl * 5, 0); const b = 21;
  SMV = 1; loft(Dm, b, 0, 0, 0, R_DBRM, 24, 30, 0); loft(Dm, b, 0, 0, 0, R_DCRW, 20, [30, 14, 30, 30, 30], 2); SMV = 0;
  bar(Dm, b, 25.6, 17.6, 0, 25.6, 24.4, 0, 9, 2.6, 37); bar(Dm, b, 26.6, 19.4, 0, 26.6, 22.6, 0, 4, 1.6, 12);
  if (wl >= 1) gash(Dm, b, 40, 15.4, 30, 22, 16.6, 44, 12);
  if (wl >= 2) { gash(Dm, b, 24.5, 28, -9, 21, 42, -5, 12); gash(Dm, b, 30, 15.6, -40, 44, 15.2, -22, 12); }
}
/* sleeves */
function mDocUpper(p) { const R = p.jR, h = UAD * 0.5 * p.jP[0]; jpt(3, R, 0, 0, h, 0); jpt(6, R, 0, 0, -h, 0); UO = 0; cseg(3, 6, 23, 17.5, 34); cell(R, 0, 0, h * 0.78, 0, 26, 22, 25, 34); }
function mDocFore(p) { const R = p.jR, h = FAD * 0.5 * p.jP[0]; jpt(3, R, 0, 0, h, 0); jpt(6, R, 0, 0, -h, 0); UO = 0; cseg(3, 6, 17.5, 12.5, 34);
  jpt(9, R, 0, 0, -h * 0.46, 0); jpt(12, R, 0, 0, -h * 0.64, 0); cseg(9, 12, 15.2, 14.4, 14); jpt(9, R, 0, 0, -h * 0.5, 14.6); jpt(12, R, 0, 0, -h * 0.6, 14.2); cseg(9, 12, 2.6, 2.6, 37);     // the cuff strap and its buckle
  jpt(9, R, 0, 0, h * 0.5, 0); jpt(12, R, 0, 0, h * 0.42, 0); cseg(9, 12, 17.4, 17, 14); }                                                                                      // a tuck above it
/* the censer: a pierced brass globe under a spired cap, hung on three short chains from a ring. Anchor: the middle of the globe */
function mCenser(p) { mmul(Mw, p.jR, FR); UO = 0; cell(Mw, 0, 0, 0, 0, 11.5, 11.5, 11.5, 37);
  for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.42, y = (k & 1 ? 3.6 : -3.4); cell(Mw, 0, cos(a) * 10.6, y, sin(a) * 10.6, 1.6, 2.4, 1.9, 35); }
  torus(Mw, 0, 0, 0, 0, 11.9, 1.4, 19, 1, 14);
  jpt(3, Mw, 0, 0, 9, 0); jpt(6, Mw, 0, 0, 15, 0); cseg(3, 6, 7.6, 3.4, 19); jpt(9, Mw, 0, 0, 20.5, 0); cseg(6, 9, 3.4, 1.2, 37);
  jpt(3, Mw, 0, 0, -10, 0); jpt(6, Mw, 0, 0, -14.5, 0); cseg(3, 6, 4.6, 2.2, 19);
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; jpt(3, Mw, 0, cos(a) * 9, 7, sin(a) * 9); jpt(6, Mw, 0, 0, 27, 0); cseg(3, 6, 0.9, 0.9, 18); }
  torus(Mw, 0, 0, 29.5, 0, 3.4, 1.3, 4, 2, 8); }
/* the sluice key: a wrought bow of three lobes, a banded shank, a bit with worn wards. Anchor: its middle; it hangs by the bow (20 above) */
function mKey(p) { const R = p.jR; UO = 0;
  for (let k = 0; k < 3; k++) { const a = PI / 2 + (k - 1) * 1.25, x = cos(a) * 7.6, y = 15 + sin(a) * 6.4; for (let j = 0; j < 10; j++) { const a0 = j / 10 * TAU, a1 = (j + 1) / 10 * TAU; jpt(3, R, 0, x + cos(a0) * 5.2, y + sin(a0) * 5.2, 0); jpt(6, R, 0, x + cos(a1) * 5.2, y + sin(a1) * 5.2, 0); cseg(3, 6, 2.1, 2.1, 4); } }
  jpt(3, R, 0, 0, 10, 0); jpt(6, R, 0, 0, -21, 0); cseg(3, 6, 3.1, 2.7, 4); cell(R, 0, 0, 8, 0, 4.6, 2.2, 4.6, 3); cell(R, 0, 0, -3, 0, 4.2, 1.8, 4.2, 3); cell(R, 0, 0, -21.5, 0, 3.6, 2, 3.6, 3);
  mmul(Mw, R, FRH); bar(Mw, 0, 0, -8, 3, 0, -19, 3, 3, 3.4, 4);
  bar(Mw, 0, 0, -9.5, 6.5, 0, -12.5, 6.5, 6.5, 3.4, 4); bar(Mw, 0, 0, -15.5, 7.5, 0, -18.5, 7.5, 8.5, 3.4, 4); }

/* ── the rig: what the fight says, and how he acts it (display only) ── */
function docRig(cxs) { const C = GB.c, t = GB.rt, zx = GB.zx, S = GB.S, HS = RS.hs, H0 = HS[0], H1 = HS[1];
  let dt = DS.rt < 0 || DS.key !== C ? 0 : t - DS.rt; const fresh = DS.rt < 0 || dt < 0 || dt > 0.25 || DS.key !== C; if (fresh) { dt = 0; H0.ok = H1.ok = 0; } DS.rt = t; DS.key = C; RS.rt = -1; if (dt > 0.05) dt = 0.05;
  const live = C.eye > 0.05 ? 1 : 0, br = sin(t * 0.9) * live, a = GB.stage === 'fight' ? C.atk : null, pk = a && a.pk, hd = C.head, stage = GB.stage;
  let sh = 0, tpit = 0.08, tyaw = 0, troll = sin(t * 0.6) * 0.018 * live, lx = 0, pit = 0.1, yaw = 0, hr = 0, kP = 60, dP = 12, q = 0, hat = 0;
  H0.tax = H0.tay = H1.tax = H1.tay = 0; H0.Gt = H1.Gt = 0; H0.G = H1.G = 0; H0.grip = H1.grip = 0;
  let nh = null; try { nh = alive().length ? near({ x: zx + hd.x }) : null; } catch (e) { }
  yaw = nh ? clamp((nh.x - (zx + hd.x)) / 240, -1, 1) * -0.32 : 0; pit = 0.1 - C.eyeK * 0.08;
  for (let i = 0; i < 2; i++) HS[i].tay = sin(t * 1.1 + i * 2.4) * 4 * live;
  if (!a && !C.trans && !(C.stagT > 0) && stage === 'fight') hr = [0, 0.17, 0, -0.14][floor(t / 1.7) & 3];     /* a bird's way of looking: the head cocks from side to side */
  if (pk) { const side = clamp(pk.x / 200, -1, 1);
    if (pk.st === 'aim') { const u = ez(clamp(pk.t / pk.T, 0, 1)), lock = pk.t > pk.T - 0.42 ? 1 : 0, tre = lock * sin(t * 41) * 1.6;   /* rears: shoulders up, hands thrown wide, the beak lifted and held */
      sh = -11 * u - 5 * lock; tpit = -0.15 * u - 0.07 * lock; tyaw = side * -0.3 * u; pit = -0.3 * u - 0.14 * lock; hr = side * 0.1 * (1 - lock); lx = -side * 8 * u;
      for (let i = 0; i < 2; i++) { HS[i].tay = -26 * u - 10 * lock + tre; HS[i].tax = C.hands[i].s * 14 * u; } }
    else if (pk.st === 'stab') { sh = 24; tpit = 0.46; kP = 420; dP = 30; pit = 0.34; tyaw = side * -0.2; lx = side * 6; for (let i = 0; i < 2; i++) { HS[i].tay = 46; HS[i].tax = -C.hands[i].s * 12; } }
    else { const cy = (t * 1.25) % 1, w = cy < 0.5 ? sin(cy * TAU) : 0, sl = sin(t * 1.25 * PI); q = w > 0 ? w * w : 0;   /* the beak is fast in the ground: he heaves at it with his whole back */
      sh = 20 - 34 * q + sin(t * 5.2) * 3; tpit = 0.4 - 0.4 * q; pit = 0.3 - 0.26 * q; hr = sl * 0.2 + q * sin(t * 33) * 0.05; troll += sl * 0.1; tyaw = side * -0.2 + sl * 0.14; lx = side * 6 - side * 12 * q + sl * 6; kP = 240; dP = 18;
      for (let i = 0; i < 2; i++) { HS[i].tay = 34 - 50 * q + (i ? sl : -sl) * 8; HS[i].tax = -C.hands[i].s * (10 + 22 * q) + sl * 10; } } }
  else if (a && a.type === 'vials') { const h = C.hands[a.hi], o = 1 - a.hi, HO = HS[o], os = C.hands[o].s;
    if (a.st === 'tele') { const u = ez(min(1, a.t / a.T));   /* winds the arm back, the other hand goes to the belt */
      tyaw = -h.s * 0.26 * u; tpit = -0.1 * u; sh = -8 * u; HO.tay = 28 * u; HO.tax = -os * 26 * u; pit = -0.14 * u; hr = -h.s * 0.1 * u; lx = -h.s * 5 * u; }
    else if (!a.dn) { const k = exp(-a.t * 3.2);   /* throws from the shoulder, then keeps shaking them out */
      tyaw = h.s * (0.1 + 0.26 * k); tpit = 0.07 + 0.2 * k; sh = 2 + 10 * k; kP = 200; dP = 20; HO.tay = -12; HO.tax = os * 8; pit = 0.14 + 0.12 * k; lx = h.s * 6 * k; troll += sin(a.t * 24) * 0.012; }
    else { troll += -h.s * 0.06; sh = 7; tpit = 0.16; HO.tay = -8; } }
  else if (a && a.type === 'flood') {
    if (a.st === 'tele') { const u = ez(min(1, a.t / a.T));   /* draws himself up to his whole height and calls the water */
      sh = -17 * u; tpit = -0.2 * u; pit = -0.36 * u; troll += sin(t * 31) * 0.012 * u; for (let i = 0; i < 2; i++) { HS[i].tax = -C.hands[i].s * 12 * u; HS[i].tay = -10 * u + sin(t * 37 + i) * 1.5 * u; } }
    else if (a.st === 'hold') { const k = exp(-a.t * 3.4), sd = (C.core.out || 0) > 0 ? 1 : 0;   /* brings both arms down with it, then presides, the key held out on its side */
      sh = 5 + 20 * k; tpit = 0.13 + 0.3 * k; pit = 0.12 + 0.24 * k; if (a.t < 0.3) { kP = 300; dP = 24; } troll += sin(t * 1.3) * 0.035; for (let i = 0; i < 2; i++) HS[i].tay = 40 * k + sin(t * 1.3 + i * 2) * 5; if (abs(C.core.out || 0) > 30 && a.t > 0.5) { HS[sd].tay = -20; HS[sd].tax = -C.hands[sd].s * 16; tyaw = (sd ? 1 : -1) * 0.12; } }
    else { sh = 9; tpit = 0.2; pit = 0.3; for (let i = 0; i < 2; i++) HS[i].tay = 14; } }
  if (C.trans) { const tt = C.trans.t;   /* gathers himself, then rears with both arms flung up and the head thrown back */
    if (tt < 0.9) { const u = min(1, tt / 0.5); sh = 17 * u; tpit = 0.3 * u; pit = 0.32 * u; for (let i = 0; i < 2; i++) HS[i].tay = 16 * u; }
    else if (tt < 2) { sh = -19; tpit = -0.24; pit = -0.42; troll += sin(t * 23) * 0.022; hr = sin(t * 9) * 0.06; kP = 160; dP = 16; for (let i = 0; i < 2; i++) { HS[i].tay = -24 + sin(t * 29 + i) * 2; HS[i].tax = C.hands[i].s * 18; } }
    else { sh = 4; tpit = 0.12; } }
  if (C.stagT > 0 && stage === 'fight') {
    if (hd.down) { const p2 = max(0, sin(t * 2.4)); q = p2 * p2 * p2;   /* down on his beak and both hands: heaving for breath, straining to push himself up and sagging back */
      sh = 22 + sin(t * 3.4) * 8 - 26 * q; tpit = 0.46 + sin(t * 3.4) * 0.06 - 0.22 * q; troll += sin(t * 1.7) * 0.09 + q * sin(t * 31) * 0.012; lx = sin(t * 1.7) * 5; pit = 0.36 - 0.1 * q; hr = sin(t * 2.3) * 0.14 + q * sin(t * 30) * 0.04; for (let i = 0; i < 2; i++) HS[i].tay = 0; }
    else { sh = -13; tpit = -0.2; pit = -0.34; kP = 150; dP = 14; for (let i = 0; i < 2; i++) HS[i].tay = -22; } }
  /* a hand left lying on the street: his weight goes over to it */
  if (stage === 'fight' && !(C.stagT > 0) && !pk) for (let i = 0; i < 2; i++) { const h = C.hands[i]; if (h.floor && h.restT > 0) { troll += -h.s * 0.05; sh += 5; yaw += -h.s * 0.12; } }
  if (stage === 'intro') { const lo = min(1, C.rise / 90), T = GB.t;   /* comes up out of the water shoulder by shoulder, then draws himself up */
    tpit += 0.46 * lo; troll += sin(T * 2.3) * 0.08 * lo; tyaw += sin(T * 1.15) * 0.2 * lo; pit += 0.42 * lo; yaw = sin(T * 1.15 + 0.6) * 0.22 * lo; sh += 10 * lo + sin(T * 4.6) * 4 * lo;
    if (T > 3) { const u = min(1, (T - 3) * 3); sh = -15 * u; tpit = -0.2 * u; pit = -0.38 * u; hr = sin(T * 9) * 0.05; for (let i = 0; i < 2; i++) { HS[i].tay = -20 * u; HS[i].tax = C.hands[i].s * 14 * u; } } }
  { const dead = stage === 'death'; if (dead && !DS.wasD && !fresh) DS.flV += 14; DS.wasD = dead;
    if (dead) { const T = GB.t, f0 = C.hands[0].fell ? 1 : 0, f1 = C.hands[1].fell ? 1 : 0, u = clamp(T / 0.5, 0, 1), j = C.boomT > 0.1 && T < 3.8 ? 1 : 0, sk = clamp((C.sink || 0) / 90, 0, 1), out = C.eye < 0.08 ? 1 : 0;
      /* struck: he reels and clutches at the mask; one arm goes, then the other, each taking its shoulder with it; he folds over the belt and goes under; the hat slides */
      DS.dT = (DS.dT || 0) + dt; const dd = DS.dT, k0 = exp(-dd * 3), u2 = st3(clamp((dd - 0.5) / 1.6, 0, 1)), w1 = min(1, dd), cl = min(1, dd / 0.6);
      if (!f0 && !f1) { sh = -12 * k0 + 16 * u2; tpit = -0.3 * k0 + 0.22 * u2 + sin(t * 2.6) * 0.03; troll += sin(t * 2.1) * 0.1 * w1; tyaw = sin(t * 1.3) * 0.16 * w1; lx = -10 * k0 + sin(t * 1.3) * 6 * w1;
        pit = -0.4 * k0 + 0.3 * u2 + sin(t * 1.9) * 0.08; hr = sin(t * 9) * 0.12 * clamp(1.6 - dd, 0, 1) + sin(t * 1.7) * 0.14 * min(1, dd / 2); yaw = sin(t * 1.1) * 0.3 * w1; }
      else { sh = 16 + 10 * f0 + 12 * f1 + 12 * sk - 5 * j * (1 - out); tpit = 0.22 + 0.12 * f1 + 0.3 * sk - 0.06 * j * (1 - out); troll += (0.2 * f0 - 0.34 * f1) * (1 - sk * 0.6) + sin(t * 2.1) * 0.06 * (1 - out); tyaw = sin(t * 1.3) * 0.12 * (1 - out);
        pit = hd.down ? 0.46 : 0.3 + 0.2 * f1 + sin(t * 1.9) * 0.07; yaw = hd.down ? 0.1 : sin(t * 1.1) * 0.26; hr = hd.down ? 0.2 : (0.16 * f0 - 0.3 * f1); }
      hat = out ? 1 : sk * 0.5;
      for (let i = 0; i < 2; i++) if (!C.hands[i].fell) { const stp = min(4, floor((dd + i * 0.37) / 0.62)), jo = exp(-(((dd + i * 0.37) % 0.62)) * 9);   /* the hands claw at the mask, then sink in jolts, never together */
        HS[i].tax = -C.hands[i].s * (30 * cl - stp * 5) + sin(t * 3.1 + i * 2.6) * 7; HS[i].tay = -34 * cl + stp * 15 - jo * 7 + sin(t * 23 + i * 2) * 4; }
      if (!f0 && !f1) { const dr = min(1, dd / 3); pit += 0.3 * dr * dr + (0.5 + 0.5 * sin(t * 4.4)) * 0.1; sh += 12 * dr + sin(t * 4.4) * 4; troll += sin(t * 0.9) * 0.1 * dr; hr += sin(t * 21) * 0.05; } } else DS.dT = 0; }
  if (!live && stage !== 'intro') { yaw = 0; }
  if (C.trem > 0.05 && !pk) troll += sin(t * 43) * 0.008 * C.trem;
  /* a blow that lands: he rears back from it and comes forward again; a blow on the mask snaps the head */
  { const ht = GB.hitT || 0; if (!fresh && ((DS.hp >= 0 && S.hp < DS.hp - 0.01) || ht > DS.ht + 0.05)) DS.flV = min(13, max(DS.flV, 0) + 7); DS.ht = ht; DS.hp = S.hp; if (fresh) DS.fl = DS.flV = 0; else spg(DS, 'fl', 'flV', 0, dt, 110, 10); }
  { const hf = GB.pn.head && GB.pn.head.flash > 0 ? 1 : 0; if (hf && !DS.hf && !fresh) { DS.pitV -= 5; DS.hrV += (nh && nh.x < zx + hd.x ? -1 : 1) * 3; } DS.hf = hf; }
  const flc = clamp(DS.fl, -0.3, 0.5); tpit -= flc * 0.5; sh -= flc * 15; pit -= flc * 0.8;
  if (fresh) { DS.sh = sh; DS.tpit = tpit; DS.tyaw = tyaw; DS.troll = troll; DS.pit = pit; DS.yaw = yaw; DS.hr = hr; DS.lx = lx; DS.shV = DS.tpitV = DS.tyawV = DS.trollV = DS.pitV = DS.yawV = DS.hrV = DS.lxV = 0; DS.hat = hat; }
  else { spg(DS, 'sh', 'shV', sh, dt, kP * 2.4, dP * 1.2); spg(DS, 'tpit', 'tpitV', tpit, dt, kP, dP); spg(DS, 'tyaw', 'tyawV', tyaw, dt, 46, 11); spg(DS, 'troll', 'trollV', troll, dt, 60, 12); spg(DS, 'pit', 'pitV', pit, dt, kP > 100 ? 300 : 56, kP > 100 ? 26 : 11); spg(DS, 'yaw', 'yawV', yaw, dt, 34, 10); spg(DS, 'hr', 'hrV', hr, dt, 120, 13); spg(DS, 'lx', 'lxV', lx, dt, 80, 13); DS.hat += (hat - DS.hat) * min(1, dt * 3); }
  DS.q = q;
  /* the trunk */
  const bx = zx + C.sway - cxs + DS.lx, shY = 62 + C.rise + C.dip + br * 1.2 + DS.sh, wl = stage === 'death' ? 2 : S.phase - 1;
  rotXYZ(Dt, DS.tpit, DS.tyaw, DS.troll); mcopy(PZD.torso.jR, Dt); PZD.torso.jP[0] = br * 1.6; PZD.torso.jP[1] = wl; jv(SD.ts, bx, shY, 0);
  for (let i = 0; i < 2; i++) jpt(SD.sh[i], Dt, SD.ts, C.hands[i].s * 106, -6, 8);
  /* the head: where the fight has it; how it is turned is his own */
  const tr = C.trem > 0.05 ? C.trem : 0, hx = zx + hd.x + C.sway * 0.5 - cxs + (tr ? sin(t * 61) * 1.2 * tr : 0), hy = hd.y + C.rise * 0.9 + C.dip * 0.5 + sin(t * 0.9 - 0.7) * live * (hd.fast ? 0 : 2) + (tr ? sin(t * 47) * tr : 0);
  { const tg = hd.fast || hd.down || pk || (stage === 'death' && C.d1) ? 0 : -16; DS.hup = fresh ? tg : DS.hup + (tg - DS.hup) * min(1, dt * 9); }
  rotXYZ(Dh, DS.pit, DS.yaw + DS.tyaw * 0.4, DS.hr - hd.tilt); mcopy(PZD.head.jR, Dh); { /* when the beak comes free the head tears loose in a few frames and rises with a swing past its place (display only) */
    const hT = hy + DS.hup, stuckNow = pk && pk.st === 'stuck' ? 1 : 0; if (DS.wasPk && !stuckNow && !pk) DS.hyV = -420; DS.wasPk = stuckNow;
    if (fresh || hd.fast || hd.down || pk || stage !== 'fight' || abs(hT - DS.hyD) < 0.3 && abs(DS.hyV) < 4) { DS.hyD = hT; if (!(DS.hyV < -400)) DS.hyV = 0; } else { DS.hyV += ((hT - DS.hyD) * 70 - DS.hyV * 7.5) * dt; DS.hyD += DS.hyV * dt; DS.hyD = min(DS.hyD, 330); } }
  jv(SD.hd, hx, DS.hyD, 118); PZD.head.jP[1] = wl; PZD.head.jP[2] = DS.hat;
  { const e = C.eye, k = C.eyeK, bl = (t * 0.27 % 1) < 0.03 && !a, sz = e < 0.03 ? 0 : e < 0.5 || bl || k < -0.85 ? 1.6 : k < -0.3 ? 3.2 : k > 0.5 ? 7.4 : 4.8; PZD.head.jP[3] = sz * (k <= 0.5 && k > -0.3 ? 0.8 : 1); PZD.head.jP[4] = sz; }
  mmul(Dq, Dh, FR); jpt(SD.eyeL, Dq, SD.hd, 31, -2, 17); jpt(SD.eyeR, Dq, SD.hd, 31, -2, -17);
  jpt(SD.nk, Dt, SD.ts, 0, -10, 40);
  /* the arms */
  for (let i = 0; i < 2; i++) { const h = C.hands[i], s = h.s, H = HS[i]; handPose(i, h, C, dt, cxs); const sh_ = SD.sh[i], el = SD.el[i], wr = SD.wr[i]; jv(wr, H.wx, H.wy, 92);
    const d = hypot(J[wr] - J[sh_], J[wr + 1] - J[sh_ + 1], J[wr + 2] - J[sh_ + 2]), st = max(1, d / (UAD + FAD - 8)); ik2(sh_, wr, el, UAD * st, FAD * st, s * 0.35, -1, 0.45);
    let ux = J[sh_] - J[el], uy = J[sh_ + 1] - J[el + 1], uz = J[sh_ + 2] - J[el + 2], l = hypot(ux, uy, uz) || 1; PZD.ua[i].jP[0] = l / UAD; frameY(PZD.ua[i].jR, J[el], J[el + 1], J[el + 2], J[sh_], J[sh_ + 1], J[sh_ + 2], uy, -ux, 0);
    ux = J[el] - J[wr]; uy = J[el + 1] - J[wr + 1]; uz = J[el + 2] - J[wr + 2]; l = hypot(ux, uy, uz) || 1; PZD.fa[i].jP[0] = l / FAD; frameY(PZD.fa[i].jR, J[wr], J[wr + 1], J[wr + 2], J[el], J[el + 1], J[el + 2], uy, -ux, 0); }
  /* the censer under the right hand */
  { const h = C.hands[1], H = HS[1]; DS.cenOn = h.pose !== 'fist' && !(h.restT > 0) && h.y < GY + 40 ? 1 : 0; jv(SD.cen, H.wx + sin(h.ca) * 34, H.wy + 17 + cos(h.ca) * 34, 96); rotXYZ(PZD.cen.jR, 0, 0, h.ca * 0.8); }
  /* the key on its chain */
  { const co = C.core, o = co.out || 0, cp = gbdCorePos(C), an = co.ang + (co.spin > 0 ? sin(co.spin / 0.45 * PI) * 1.4 : 0); DS.kout = abs(o) > 30 ? 1 : 0; DS.kx = cp[0] - cxs; DS.ky = cp[1] + gbdKeyDrop(o); DS.kan = an;
    jv(SD.key, DS.kx, DS.ky, 150); rotXYZ(PZD.key.jR, 0, co.spin > 0 ? co.spin / 0.45 * TAU : sin(t * 1.3) * 0.25, an); jv(SD.mt, zx + C.sway + 24 + o - cxs + DS.lx, 142 + C.rise + C.dip + DS.sh * 0.6, 112); jpt(SD.keyT, PZD.key.jR, SD.key, 0, 21, 0); }
  DS.hfront = hd.fast || hd.down ? 1 : 0; }
function docHead(P) { setTint(P.head && P.head.flash > 0 ? 0.6 : 0); HK = 0;
  /* the neck: a ringed cowl that pays out after the head */
  mmul(Dq, Dh, FR); jpt(3, Dq, SD.hd, -14, -6, 0); UO = 0; { /* a bird's neck: it sags between collar and skull, wrapped in cloth, a ring at every bone */
    const ax = J[SD.nk], ay = J[SD.nk + 1], az = J[SD.nk + 2], bx = J[3], by = J[4], bz = J[5], L = hypot(bx - ax, by - ay, bz - az), sg = min(26, L * 0.2), N = 7; let px = ax, py = ay, pz = az;
    for (let i = 1; i <= N; i++) { const u = i / N, w = 4 * u * (1 - u), x = ax + (bx - ax) * u, y = ay + (by - ay) * u - sg * w, z = az + (bz - az) * u, r0 = 17 - 3 * (i - 1) / N, r1 = 17 - 3 * u;
      csegp(px, py, pz, x, y, z, r0, r1, 38); if (i < N) csegp(x, y, z, x + (x - px) * 0.08, y + (y - py) * 0.08, z + (z - pz) * 0.08, r1 + 2.6, r1 + 2.6, i & 1 ? 14 : 31); px = x; py = y; pz = z; } }
  atJ(SD.hd); mDocHead(PZD.head); setTint(0); }
function docKey(P, C) { setTint(P.core && P.core.flash > 0 ? 0.7 : P.core && P.core.open ? 0.16 + 0.1 * sin(GB.rt * 6) : 0); atJ(SD.key); mKey(PZD.key); setTint(0); chain(J[SD.mt], J[SD.mt + 1], J[SD.mt + 2], J[SD.keyT], J[SD.keyT + 1], J[SD.keyT + 2], clamp(-C.core.av * 0.5, -5, 5)); }
function docLayBack(C) { const P = GB.pn; clipY(GY); atJ(SD.ts); setTint(0); mDocTorso(PZD.torso);
  for (let i = 0; i < 2; i++) { const h = C.hands[i]; if (h.y > GY + 86) continue; setTint(0); J[0] = (J[SD.sh[i]] + J[SD.el[i]]) * 0.5; J[1] = (J[SD.sh[i] + 1] + J[SD.el[i] + 1]) * 0.5; J[2] = (J[SD.sh[i] + 2] + J[SD.el[i] + 2]) * 0.5; mDocUpper(PZD.ua[i]);
    csegp(J[SD.el[i]], J[SD.el[i] + 1], J[SD.el[i] + 2], J[SD.el[i]], J[SD.el[i] + 1], J[SD.el[i] + 2], 18.4, 18.4, 34);
    setTint(P[h.pn] && P[h.pn].flash > 0 ? 0.6 : 0); J[0] = (J[SD.wr[i]] + J[SD.el[i]]) * 0.5; J[1] = (J[SD.wr[i] + 1] + J[SD.el[i] + 1]) * 0.5; J[2] = (J[SD.wr[i] + 2] + J[SD.el[i] + 2]) * 0.5; mDocFore(PZD.fa[i]); }
  setTint(0); if (!C.core.gone && !DS.kout) docKey(P, C);
  if (!DS.hfront) docHead(P); }
function docLayFront(C) { const P = GB.pn; clipY(GY + 1); if (DS.hfront) docHead(P);
  HK = 1; for (let i = 0; i < 2; i++) { const h = C.hands[i]; if (h.y > GY + 70) continue; setTint(P[h.pn] && P[h.pn].flash > 0 ? 0.6 : 0); atJ(SD.wr[i]); mHand(PZ.hand[i]); } HK = 0; setTint(0);
  if (DS.cenOn) { const w = SD.wr[1]; atJ(SD.cen); mCenser(PZD.cen); jpt(3, PZD.cen.jR, SD.cen, 0, 31, 0); chain(J[w], J[w + 1] - 4, 96, J[3], J[4], J[5], 0); } }

/* ── the drowned street, drawn smooth: the old picture's houses in their places ── */
const D3 = { sc: null, sk: 0, sw: 0 };
function docScene() { const K = hiK(), ex = gbEx(), vy = gbVY() + 12, w = 472 + ex * 2, h = GY + vy; if (D3.sc && D3.sk === K && D3.sw === w * 1000 + h) return D3.sc;
  const c = mk(w * K, h * K), X = c.getContext('2d'), PL = typeof PLAG !== 'undefined' ? PLAG : ['#040502', '#0a0c05', '#12150a', '#1c200e', '#2a2f12', '#3c4218', '#52591f', '#6c7228', '#8a8e34', '#aaa846', '#c8c466'], WL = 172, H0 = 214;
  X.scale(K, K); X.lineCap = 'round'; X.lineJoin = 'round'; const poly = (col, p) => { X.fillStyle = col; X.beginPath(); X.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) X.lineTo(p[i], p[i + 1]); X.closePath(); X.fill(); };
  /* the sky: steps toward the roofs, long torn bars of cloud */
  X.fillStyle = PL[1]; X.fillRect(0, 0, w, h); { const a = hx3(PL[1]), b = hx3(PL[2]); for (let k = 1; k <= 5; k++) { const q = k / 5, y = 30 + k * 22; X.fillStyle = 'rgb(' + round(a[0] + (b[0] - a[0]) * q) + ',' + round(a[1] + (b[1] - a[1]) * q) + ',' + round(a[2] + (b[2] - a[2]) * q) + ')'; X.fillRect(0, y, w, h - y); } }
  for (let i = 0; i < 26; i++) { const y = 10 + floor(hash(i, 71) * (vy + 70)), x = floor(hash(i, 72) * w) - 40, l = 40 + floor(hash(i, 73) * 110); X.fillStyle = PL[1]; X.beginPath(); rr(X, x + 14, y + 1.6, l - 20, 1.6, 0.8); X.fill(); X.fillStyle = PL[2]; X.beginPath(); rr(X, x, y, l, 2.2, 1.1); X.fill(); X.beginPath(); rr(X, x + l * 0.3, y - 1.6, l * 0.3, 2, 1); X.fill(); X.fillStyle = PL[3]; X.beginPath(); rr(X, x + 8, y - 0.8, l - 30, 1, 0.5); X.fill(); }
  X.save(); X.translate(ex, vy);
  /* the far row: gables, chimneys and the dead clock tower, one tone off the sky */
  { let x = -ex - 8, i = 0; while (x < 472 + ex) { const wd = 26 + floor(hash(i, 51) * 30), top = 84 + floor(hash(i, 52) * 46), pk = floor(wd * (0.45 + hash(i, 53) * 0.35));
      if (hash(i, 54) < 0.6) { const cxx = x + 4 + floor(hash(i, 55) * (wd - 12)); X.fillStyle = PL[2]; X.fillRect(cxx, top - pk - 6, 5, pk + 6); X.fillStyle = PL[3]; X.fillRect(cxx - 1, top - pk - 7, 7, 1.6); }
      poly(PL[2], [x, H0, x, top, x + wd / 2, top - pk, x + wd, top, x + wd, H0]); sLine(X, x + 0.4, H0, x + 0.4, top, 0.8, PL[3]); sLine(X, x + 0.4, top, x + wd / 2, top - pk, 0.8, PL[3]);
      if (hash(i, 56) < 0.45) { const wx = x + 5 + floor(hash(i, 57) * (wd - 12)); X.fillStyle = PL[6]; X.fillRect(wx, top + 8, 3, 4); X.fillStyle = PL[8]; X.fillRect(wx, top + 8, 3, 1); } x += wd - 2; i++; } }
  { const tx = 300, tw = 34, tt = 4, mx = tx + tw / 2; poly(PL[2], [tx - 3, tt, mx, tt - 46, tx + tw + 3, tt]); sLine(X, tx - 3, tt, mx, tt - 46, 0.8, PL[3]); X.fillStyle = PL[2]; X.fillRect(tx, tt, tw, H0 - tt); X.fillStyle = PL[3]; X.fillRect(tx, tt, 1.6, H0 - tt); X.fillStyle = PL[1]; X.fillRect(tx + tw - 5, tt, 5, H0 - tt); X.fillStyle = PL[3]; X.fillRect(tx - 3, tt, tw + 6, 3); X.fillStyle = PL[0]; X.fillRect(tx - 3, tt + 3, tw + 6, 1);
    X.strokeStyle = PL[4]; X.lineWidth = 1; X.beginPath(); X.arc(mx, tt + 26, 11, 0, TAU); X.stroke(); sLine(X, mx, tt + 26, mx, tt + 18, 1, PL[4]); sLine(X, mx, tt + 26, mx + 6, tt + 26, 1, PL[4]);
    for (const yy of [56, 84, 112]) { X.fillStyle = PL[0]; X.beginPath(); rr(X, tx + 13, tt + yy, 8, 14, [4, 4, 0, 0]); X.fill(); X.fillStyle = PL[3]; X.fillRect(tx + 13, tt + yy + 3, 0.8, 11); } sLine(X, mx, tt - 46, mx, tt - 56, 1, PL[2]); sLine(X, mx - 2.5, tt - 52, mx + 2.5, tt - 52, 1, PL[2]); }
  /* the near houses: leaning timber fronts, shuttered or sick-lit windows, every door boarded with a cross */
  const house = (x0, wd, top, lean, lit) => { const dx = (H0 - top) * lean, xt = x0 + dx, mxx = xt + wd / 2, rh = wd / 2 + 6;
    poly(PL[0], [x0 - 1, H0, xt - 1, top, xt + wd + 1, top, x0 + wd + 1, H0]); poly(PL[2], [x0, H0, xt, top, xt + wd, top, x0 + wd, H0]); poly(PL[4], [x0, H0, xt, top, xt + 3, top, x0 + 3, H0]);
    for (let y = top; y < H0; y += 9) { const d = (H0 - y) * lean; sLine(X, x0 + d + 3, y, x0 + d + wd, y, 0.8, PL[1]); }
    for (let k = 1; k < 3; k++) { const xa = x0 + wd * k / 3; poly(PL[1], [xa, H0, xa + dx, top, xa + dx + 2, top, xa + 2, H0]); } sLine(X, xt, top + 4, xt + wd / 3, top + 26, 1.8, PL[1]); sLine(X, xt + wd, top + 4, xt + wd * 2 / 3, top + 26, 1.8, PL[1]);
    poly(PL[0], [xt - 7.5, top + 1, mxx, top - rh - 1.5, xt + wd + 7.5, top + 1]); poly(PL[1], [xt - 6, top + 1, mxx, top - rh, xt + wd + 6, top + 1]); sLine(X, xt - 6, top, mxx, top - rh, 1.6, PL[4]); for (let k = 1; k < 4; k++) { const u = k / 4; sLine(X, xt - 6 + (wd / 2 + 6) * u + 2, top - rh * u + 3, xt + wd + 6 - (wd / 2 + 6) * u - 2, top - rh * u + 3, 0.6, PL[0]); }
    for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { const wx = x0 + (H0 - top - 16 - r * 28) * lean + 8 + k * (wd - 26), wy = top + 14 + r * 28, on = lit && (r + k) % 2 === 0; if (wy > WL - 14) continue; X.fillStyle = PL[0]; X.beginPath(); rr(X, wx - 1, wy - 1, 12, 14, 1); X.fill(); X.fillStyle = on ? PL[7] : PL[1]; X.fillRect(wx, wy, 10, 12);
        if (on) { X.fillStyle = PL[9]; X.fillRect(wx + 1, wy + 1, 8, 10); X.fillStyle = PL[10]; X.fillRect(wx + 1, wy + 1, 3, 4); X.fillStyle = PL[0]; X.fillRect(wx + 4.2, wy, 1.6, 12); X.fillRect(wx, wy + 5.2, 10, 1.2); } else { sLine(X, wx + 0.5, wy + 0.5, wx + 9.5, wy + 11.5, 0.9, PL[3]); sLine(X, wx + 9.5, wy + 0.5, wx + 0.5, wy + 11.5, 0.9, PL[3]); } }
    X.fillStyle = PL[0]; X.beginPath(); rr(X, x0 + wd / 2 - 6 + (H0 - WL) * lean, WL - 26, 12, 26, [3, 3, 0, 0]); X.fill(); { const dxx = x0 + wd / 2 + (H0 - WL) * lean; for (const sg of [1, -1]) { sLine(X, dxx - sg * 4.5, WL - 23, dxx + sg * 4.5, WL - 6, 3.2, PL[1]); sLine(X, dxx - sg * 4.5, WL - 23, dxx + sg * 4.5, WL - 6, 1.9, sg > 0 ? PL[9] : PL[8]); } } };
  house(-ex - 30, 70, 52, 0.03, 0); house(-ex + 34, 60, 80, -0.03, 1); house(-14, 78, 64, 0.04, 1); house(70, 62, 92, -0.03, 0); house(138, 66, 76, 0.02, 0); house(268, 68, 70, -0.02, 0); house(340, 64, 86, 0.03, 1); house(408, 80, 58, -0.04, 0); house(494, 62, 84, 0.03, 1); house(472 + ex - 36, 74, 50, -0.03, 0);
  /* black water with a hard shine */
  X.fillStyle = PL[1]; X.fillRect(-ex, WL, w, H0 - WL); X.fillStyle = PL[5]; X.fillRect(-ex, WL, w, 1.6);
  for (let y = WL + 2; y < H0; y += 1.5) for (let k = 0; k < 6; k++) { const xx = -ex + hash(k, floor(y * 7) + 1) * w, l = 4 + hash(k, floor(y) + 40) * 14; X.fillStyle = hash(k, floor(y) + 9) < 0.3 ? PL[6] : PL[3]; X.beginPath(); rr(X, xx, y, l, 0.9, 0.45); X.fill(); }
  X.restore(); D3.sc = c; D3.sk = K; D3.sw = w * 1000 + h; c.ex = ex; c.vy = vy; return c; }
function docSceneDraw(X0, rv) { const c = docScene(), K = D3.sk, sm = g.imageSmoothingEnabled, w = c.width / K, h = c.height / K, sx = X0 - c.ex, sy = -c.vy; g.imageSmoothingEnabled = true;
  if (rv >= 1) g.drawImage(c, sx, sy, w, h); else for (let q = 0; q * 8 < w; q++) { const hh = h * clamp((rv * 1.7 - hash(q, 1) * 0.5) * 2, 0, 1); if (hh > 0) g.drawImage(c, q * 8 * K, (h - hh) * K, 8 * K, hh * K, sx + q * 8, sy + h - hh, 8.05, hh); }
  g.imageSmoothingEnabled = sm; }
/* the roof of a drowned shed, or a sluice walkway hung on chains */
function docPlat(p, x0, y) { const PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0], X = x0 - 2, b = GY - y; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const blk = (x, yy, w, h, r, c) => { g.fillStyle = c; g.beginPath(); rr(g, x, yy, w, h, r); g.fill(); };
  if (p.y > GY - 50) { /* a dressed stone table: big rounded blocks in three tones, a boarded hatch in its front */
    blk(X + 3.6, y + 8, 68.8, b - 6, 1.6, PL[0]); blk(X + 5, y + 9, 66, b - 9, 1, PL[2]);
    for (let yy = y + 11.4, r = 0; yy < GY - 2; yy += 7.4, r++) { const hh = min(6.4, GY - yy - 0.6); for (let x = X + 6 - (r & 1) * 7, k = 0; x < X + 70; x += 14.6, k++) { const xa = max(X + 6, x), xb = min(X + 70, x + 13.6); if (xb - xa < 3) continue; const q = hash(r * 7 + k, 31 + (p.x | 0)); blk(xa, yy, xb - xa, hh, 1.5, PL[q < 0.3 ? 3 : q < 0.75 ? 4 : 5]); g.fillStyle = PL[6]; g.globalAlpha = 0.55; g.beginPath(); rr(g, xa + 0.8, yy + 0.5, xb - xa - 1.6, 1.3, 0.6); g.fill(); g.globalAlpha = 1; } }
    g.fillStyle = 'rgba(4,5,2,0.5)'; g.fillRect(X + 5, y + 9, 66, 3.4); g.fillStyle = 'rgba(4,5,2,0.34)'; g.fillRect(X + 60, y + 12, 11, b - 12); g.fillStyle = PL[7]; g.globalAlpha = 0.5; g.fillRect(X + 5, y + 12, 1.6, b - 12); g.globalAlpha = 1;
    blk(X + 26.4, y + 16.4, 23.2, b - 16.4, [5, 5, 0, 0], PL[0]); blk(X + 28, y + 18, 20, b - 18, [4, 4, 0, 0], PL[1]); for (let x = X + 32; x < X + 47; x += 5) sLine(g, x, y + 19, x, GY - 1, 1.1, PL[2]);
    for (const sg of [1, -1]) { sLine(g, X + 38 - sg * 8.5, y + 21, X + 38 + sg * 8.5, GY - 3, 4.2, PL[0]); sLine(g, X + 38 - sg * 8.5, y + 21, X + 38 + sg * 8.5, GY - 3, 2.4, sg > 0 ? PL[5] : PL[4]); sLine(g, X + 38 - sg * 8.2, y + 20.6, X + 38 + sg * 7.6, GY - 4.4, 0.8, PL[7]); }
    sEll(g, X + 38, y + 21 + (b - 24) / 2, 1.5, 1.5, PL[0]); sEll(g, X + 37.7, y + 20.7 + (b - 24) / 2, 0.8, 0.8, PL[8]);
    blk(X + 52.4, y - 4.6, 12.2, 6.6, 1.6, PL[0]); blk(X + 53.6, y - 3.4, 9.8, 4.6, 1, PL[3]); blk(X + 54.2, y - 3.2, 8.6, 1.4, 0.7, PL[6]); }
  else { /* the scaffold: two posts, crossed braces pinned with iron */
    for (const sg of [1, -1]) { sLine(g, X + 38 - sg * 28, y + 13, X + 38 + sg * 28, y + 37, 5, PL[0]); sLine(g, X + 38 - sg * 28, y + 13, X + 38 + sg * 28, y + 37, 3, sg > 0 ? PL[5] : PL[4]); sLine(g, X + 38 - sg * 27.4, y + 12.4, X + 38 + sg * 27.4, y + 36, 0.9, PL[7]); }
    sEll(g, X + 38, y + 25, 2.3, 2.3, PL[0]); sEll(g, X + 37.7, y + 24.7, 1.3, 1.3, PL[8]);
    for (const s of [7, 64]) { blk(X + s - 1.4, y + 8, 7.8, b - 7, 1.2, PL[0]); g.fillStyle = PL[5]; g.fillRect(X + s, y + 9, 5, b - 9); g.fillStyle = PL[8]; g.fillRect(X + s + 0.2, y + 9, 1.3, b - 9); g.fillStyle = PL[2]; g.fillRect(X + s + 3.4, y + 9, 1.6, b - 9); g.fillStyle = 'rgba(4,5,2,0.5)'; g.fillRect(X + s, y + 9, 5, 3.4);
      for (const yy of [y + 14, y + 36]) { sEll(g, X + s + 2.5, yy, 1.7, 1.7, PL[0]); sEll(g, X + s + 2.3, yy - 0.2, 0.9, 0.9, PL[9]); } blk(X + s - 2.6, GY - 4.4, 10.2, 4.8, 1.2, PL[0]); blk(X + s - 1.4, GY - 3.4, 7.8, 3, 0.8, PL[3]); } }
  /* the slab everyone stands on: thick boards, lit along the top, the ends rounded by wear */
  blk(X - 1.4, y - 1.6, 78.8, 12.8, 2.4, PL[0]); blk(X, y - 0.2, 76, 10, 1.6, PL[4]); blk(X, y - 0.2, 76, 4.6, [1.6, 1.6, 0, 0], PL[7]); blk(X + 1.5, y + 0.1, 73, 1.3, 0.65, PL[10]); g.fillStyle = PL[2]; g.fillRect(X + 0.6, y + 8.2, 74.8, 1.5);
  for (let k = 0, x = 11; x < 70; k++, x += 13 + hash(k, 5 + (p.x | 0)) * 9) { sLine(g, X + x, y + 0.6, X + x, y + 9, 1.3, PL[0]); sLine(g, X + x + 1.1, y + 1, X + x + 1.1, y + 3.8, 0.8, PL[9]); sEll(g, X + x - 2.6, y + 6.4, 0.9, 0.9, PL[1]); sEll(g, X + x + 3.2, y + 6.4, 0.9, 0.9, PL[1]); }
  g.restore(); }
/* the water he stands in, behind the lane: black, with hard bright lines sliding across it and rings where his coat breaks it */
function docWaterBack(C, X0, bx) { const sc = D3.sc, ex = sc ? sc.ex : gbEx(), xa = X0 - ex, wd = 472 + ex * 2, t = GB.rt, PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0], y0 = 176 - C.wl * 6;
  g.fillStyle = 'rgba(4,5,2,0.72)'; g.fillRect(xa, y0, wd, GY - y0);
  g.strokeStyle = PL[3]; g.lineWidth = 1.8; g.beginPath(); for (let x = 0; x <= wd; x += 6) { const y = y0 + 0.8 - 0.7 * sin(t * 2.2 + x * 0.09); if (x) g.lineTo(xa + x, y); else g.moveTo(xa + x, y); } g.stroke();
  for (let i = 0; i < wd / 8; i++) { const wf = floor(t * 2.5); if (hash(i, wf) < 0.4) { const x = xa + i * 8, y = y0 + 0.4 - 0.7 * sin(t * 2.2 + i * 0.72); g.fillStyle = PL[5]; g.beginPath(); rr(g, x + 1, y - 0.5, 5, 1, 0.5); g.fill(); if (hash(i, wf + 9) < 0.35) { g.fillStyle = PL[6]; g.fillRect(x + 2, y - 0.5, 2, 0.9); } } }
  for (let i = 0; i < 22; i++) { const y = y0 + 3 + (i * 7) % max(1, GY - y0 - 3), x = ((hash(i, 7) * 472 + t * (8 + (i % 5) * 6) * (i & 1 ? 1 : -1)) % 472 + 472) % 472, w = 6 + (i * 5) % 16; g.fillStyle = i % 3 ? PL[4] : PL[7]; g.beginPath(); rr(g, X0 + x, y, w, 0.9, 0.45); g.fill(); }
  g.save(); g.lineWidth = 2.2; for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1, w = 150 + u * 60; g.globalAlpha = 0.55 * (1 - u * u); g.strokeStyle = u < 0.5 ? PL[8] : PL[5]; g.beginPath(); g.ellipse(bx, y0 + 3 + k * 1.5, w, 2 + u * 3, 0, 0, TAU); g.stroke(); } g.restore(); }
/* the flood in front of the lane: foul water in three bands under a bright travelling lip, foam where it meets a roof or a leg, pages adrift */
function docFlood(C, cx, X0) { const t = GB.rt, hh = 20 * C.wl, y0 = GY - hh, ex = gbEx(), xa = X0 - ex, wd = 472 + ex * 2, lip = x => y0 - 0.9 * sin(x * 0.09 - t * 4) - 0.7 * sin(x * 0.031 + t * 1.7);
  g.save(); g.globalAlpha = 0.72; const B = ['#56661e', '#3c4a16', '#2a3410']; for (let k = 0; k < 3; k++) { const ya = y0 + hh * k / 3, yb = k === 2 ? GY + 2 : y0 + hh * (k + 1) / 3; g.fillStyle = B[k]; if (k === 0) { g.beginPath(); g.moveTo(xa, yb); for (let x = 0; x <= wd; x += 4) g.lineTo(xa + x, lip(x)); g.lineTo(xa + wd, yb); g.fill(); } else g.fillRect(xa, ya, wd, yb - ya + 0.3); } g.globalAlpha = 1;
  g.lineJoin = 'round'; g.strokeStyle = '#c8d040'; g.lineWidth = 1.8; g.beginPath(); for (let x = 0; x <= wd; x += 4) { if (x) g.lineTo(xa + x, lip(x)); else g.moveTo(xa, lip(0)); } g.stroke(); g.strokeStyle = '#f0f4a8'; g.lineWidth = 0.8; g.setLineDash([9, 13]); g.lineDashOffset = t * 30; g.beginPath(); for (let x = 0; x <= wd; x += 4) { if (x) g.lineTo(xa + x, lip(x) - 0.5); else g.moveTo(xa, lip(0) - 0.5); } g.stroke(); g.setLineDash([]);
  g.fillStyle = '#6c7a28'; for (let i = 0; i < 18; i++) { const x = ((hash(i, 17) * wd + t * (26 + (i % 4) * 12) * (i & 1 ? 1 : -1)) % wd + wd) % wd; g.beginPath(); rr(g, xa + x, y0 + 4 + (i * 5) % max(1, hh - 4), 8 + (i % 3) * 5, 1, 0.5); g.fill(); }
  if (hh > 8) for (let i = 0; i < 5; i++) { const x = ((hash(i, 31) * wd + t * (9 + i * 3) * (i & 1 ? 1 : -1)) % wd + wd) % wd, X = xa + x, y = lip(x) - 1 + 0.6 * sin(t * 2 + i); g.save(); g.translate(X + 3.5, y + 1); g.rotate(sin(t * 1.1 + i * 2) * 0.12); g.fillStyle = '#12160e'; g.beginPath(); rr(g, -4.6, -2.1, 9.2, 4.2, 0.8); g.fill(); g.fillStyle = '#d8d4b0'; g.fillRect(-3.6, -1.1, 7.2, 2.2); g.fillStyle = '#8a8662'; g.fillRect(-2.6, -0.2, 4, 0.6); g.restore(); }
  const foam = (X, w) => { const f = t * 8; for (let s = -1; s <= 1; s += 2) { sEll(g, X + s * (w + 2.5 + 0.6 * sin(f)), y0, 2.6, 1.2, '#f0f4a8'); sEll(g, X + s * (w + 6.5), y0 + 0.5, 1.7, 0.7, '#f0f4a8'); sEll(g, X + s * (w + 0.5), y0 - 1.6 - 0.5 * sin(f + s), 1, 0.8, '#c8d040'); } };
  for (const x of heroes) if (x.st !== 'dead' && x.y > y0) foam(x.x - cx, 6); for (const p of gbPL()) if (p.gb && p.y > GY - 50 && p.y <= y0 + 2) foam(p.x - cx, p.w / 2); g.restore(); }
/* the flood announced along the whole street: the gutters fill and spit */
function docSeep(X0, w, Y, u, rem) { const P = GBT.P[1], t = GB.rt, now = rem < GBT.NOW, hh = now ? 7 : 1 + clamp(u, 0, 1) * 5; g.save();
  g.fillStyle = GBT.INK; g.fillRect(X0, Y - hh - 1, w, 1.2); g.fillStyle = P[0]; g.fillRect(X0, Y - hh, w, hh); g.fillStyle = P[1]; g.fillRect(X0, Y - hh, w, max(1, hh * 0.5));
  g.strokeStyle = now ? '#ffffff' : P[3]; g.lineWidth = 1.1; g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = Y - hh - 0.5 * sin(x * 0.21 + t * 6); if (x) g.lineTo(X0 + x, y); else g.moveTo(X0, y); } g.stroke();
  for (let i = 0; i < 52; i++) { if (hash(i, 9) > 0.2 + u * 0.8) continue; const x = X0 + 4 + i * 9 + hash(i, 4) * 5, q = (t * (1.1 + hash(i, 3)) + hash(i, 5)) % 1, y = Y - hh - 1 - q * (2 + u * 7); if (q > 0.82) { g.globalAlpha = (1 - q) * 5; g.strokeStyle = P[3]; g.lineWidth = 0.8; g.beginPath(); g.arc(x + 1, y, 2.2, 0, TAU); g.stroke(); g.globalAlpha = 1; } else { sEll(g, x + 1, y + 1, 2, 2, GBT.INK); sEll(g, x + 1, y + 1, 1.3, 1.3, P[2]); sEll(g, x + 0.6, y + 0.6, 0.5, 0.5, P[3]); } }
  g.restore(); }
/* a vial in the air, the pool it leaves */
function docVial(vx, vy, ang, k) { g.save(); g.translate(vx, vy); g.rotate(ang); g.fillStyle = '#05070a'; g.beginPath(); rr(g, -4, -6, 8, 12, 2.4); g.fill(); g.fillRect(-2.4, -9, 4.8, 4); g.fillStyle = '#5a7a12'; g.beginPath(); rr(g, -3, -5, 6, 10, 1.8); g.fill(); g.fillStyle = '#d8f05a'; g.beginPath(); rr(g, -3, -1 + sin(k) * 1.5, 6, 6 - sin(k) * 1.5, [0.6, 0.6, 1.8, 1.8]); g.fill(); g.fillStyle = '#f4ffb0'; g.fillRect(-2.4, -4.4, 1, 8.6); g.fillStyle = '#8a6a40'; g.fillRect(-1.7, -8.2, 3.4, 2.6); g.restore(); glow(vx, vy, 13, 'rgba(220,240,110,0.9)', 0.35); }
function docPool(X, p, t) { const k = min(1, p.t / 0.5), w = 15 * k; if (w < 1) return; lens3(X, p.y - 0.6, w + 1.2, 2.6, '#12160a'); lens3(X, p.y - 0.8, w, 1.9, '#8aa81e'); lens3(X - w * 0.15, p.y - 1.1, w * 0.6, 0.9, '#d8f05a'); for (let i = 0; i < 4; i++) { const q = (t * (1.3 + i * 0.4) + i * 0.37) % 1, bx = X + (hash(i, p.x | 0) - 0.5) * 1.6 * w; g.globalAlpha = 1 - q; sEll(g, bx, p.y - 2 - q * 5, 1.1, 1.1, '#d8f05a'); } g.globalAlpha = 1; glow(X, p.y - 2, 16, 'rgba(180,220,50,0.9)', 0.16 * k); }
/* the key out over the roofs: its plate, the three notches, the tell before the water is up */
function docKeyPlate(cx, C, under) { const o = C.core.out || 0, a = GB.stage === 'fight' ? C.atk : null, sl = C.slT > 0 ? C.slT : 0, n = sl ? 3 : C.notch || 0, t = GB.rt, gold = floor(t * 4) & 1 ? '#ffe08a' : '#c8963c';
  if (under) { if (abs(o) > 30 && !C.core.gone) { const X = DS.kx, Y = DS.ky; sEll(g, X, Y, 20.4, 20.4, '#050308'); sEll(g, X, Y, 19.2, 19.2, gold); sEll(g, X, Y, 17.2, 17.2, '#050308'); sEll(g, X, Y, 16.2, 16.2, '#1c1a14'); glow(X, Y, 30, 'rgba(255,224,138,0.9)', 0.14); } return; }
  if (a && a.type === 'flood' && a.st === 'tele' && !C.head.down && alive().length) { const nh = near({ x: GB.zx + 24 }), X = GB.zx + (nh.x < GB.zx ? -92 : 92) - cx, Y = GY - 112 + GBD_KD, pu = 0.5 + 0.5 * sin(t * 25); g.save(); g.globalAlpha = 0.45 + 0.55 * pu; g.lineCap = 'round'; for (const [c, w] of [['#050308', 3.6], ['#ffe08a', 1.6]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash([3.2, 4.26]); g.lineDashOffset = -t * 14; g.beginPath(); g.arc(X, Y, 19, 0, TAU); g.stroke(); g.setLineDash([]); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(X + dx * 15, Y + dy * 20); g.lineTo(X + dx * 20, Y + dy * 20); g.lineTo(X + dx * 20, Y + dy * 15); g.stroke(); } } g.restore(); }
  if (abs(o) > 30 || n > 0) { const sd = abs(o) > 30 ? (o > 0 ? -1 : 1) : 1, X = DS.kx + sd * 30 - 3, Y = DS.ky - 10, hot = C.core.spin > 0;
    if (sl) { const u = 1 - sl / 1.2, R2 = 21 + u * 34; if (u < 0.6) for (let k = 0; k < 12; k++) { const px = DS.kx + cos(k * PI / 6 + 0.26) * R2, py = DS.ky + sin(k * PI / 6 + 0.26) * R2, s2 = u < 0.3 ? 2 : 1.2; sEll(g, px, py, s2 + 0.8, s2 + 0.8, '#050308'); sEll(g, px, py, s2, s2, u < 0.15 ? '#ffffff' : '#ffe08a'); } }
    g.fillStyle = '#050308'; g.beginPath(); rr(g, X - 4, Y - 4, 15, 35, 2.6); g.fill(); g.fillStyle = gold; g.beginPath(); rr(g, X - 3, Y - 3, 13, 33, 2); g.fill(); g.fillStyle = '#050308'; g.beginPath(); rr(g, X - 2, Y - 2, 11, 31, 1.4); g.fill(); g.fillStyle = '#1c1a14'; g.beginPath(); rr(g, X - 1, Y - 1, 9, 29, 1); g.fill();
    for (let i = 0; i < 3; i++) { const y = Y + i * 10, on = i < n; g.fillStyle = '#1a0806'; g.beginPath(); rr(g, X - 1, y - 1, 9, 9, 1.6); g.fill(); g.fillStyle = on ? ((hot && i === n - 1) || (sl && (floor(t * 10) + i) % 3 === 0) ? '#ffffff' : '#ffe08a') : '#3a2a1a'; g.beginPath(); rr(g, X, y, 7, 7, 1.2); g.fill(); if (on) { g.fillStyle = '#c8963c'; g.beginPath(); rr(g, X + 1, y + 4.6, 6, 2.4, [0, 0, 1.2, 1.2]); g.fill(); sEll(g, X + 2, y + 2, 1.1, 1.1, '#ffffff'); } else sEll(g, X + 3.5, y + 3.5, 1.6, 1.6, '#5e4028'); } } }
function docEyeCols(ph, hot) { const E = GBDC.EYE[ph] || GBDC.EYE[0], E2 = GBDC.EYE2[ph] || GBDC.EYE2[0]; if (hot) setMatCol(11, '#ffffff', '#ffffff', '#ffffff'); else setMatCol(11, E, E, E2); RIMC = ph > 1 ? [236, 150, 70] : ph > 0 ? [214, 196, 90] : [170, 196, 104]; }
function docBack3(cx) { const C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt; if (!C) return true; matSet(0); const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, P = GB.pn, t0 = NOW(), cxs = round(cx);
  docSceneDraw(X0, rv); if (rv < 0.4) { DS.rt = -1; ST.back = NOW() - t0; return true; }
  pace(); docEyeCols(ph, GB.hitT > 0); docRig(cxs);
  if (!layerBegin('back', 2.6)) return false;
  { const a = NOW(); docLayBack(C); const b = NOW(), c = layerEnd('back'), d = NOW(); layerPut(c); const e = NOW(); ST.lay = b - a; ST.gpu = d - b; ST.put = e - d; }
  if (C.eye > 0.5 && !DS.hfront) for (const o of [SD.eyeL, SD.eyeR]) glow(J[o], -J[o + 1] - vy0(), 12 + ph * 3 + (C.eyeK > 0.5 ? 7 : 0), ph > 1 ? 'rgba(255,140,60,0.9)' : 'rgba(216,240,90,0.9)', C.eyeK > 0.5 ? 0.34 : 0.2);
  if (!C.core.gone && !DS.kout && C.eye > 0.5) { const op = P.core.open, pul = 0.5 + 0.5 * sin(t * 6); glow(DS.kx, DS.ky, op ? 34 + pul * 8 : 16, 'rgba(220,240,110,0.9)', op ? 0.5 : 0.2); }
  /* everything of him behind the lane the heroes fight in falls back two steps */
  { const ex = gbEx(); g.fillStyle = 'rgba(4,5,2,0.24)'; g.fillRect(X0 - ex, 150, 472 + ex * 2, 14); g.fillStyle = 'rgba(4,5,2,0.42)'; g.fillRect(X0 - ex, 164, 472 + ex * 2, 12); }
  docWaterBack(C, X0, zx + C.sway - cx);
  for (const d of C.decals) decal3(zx + d.x - cx, d);
  ST.back = NOW() - t0; return true; }
function docFront3(cx) { const C = GB.c; if (!C) return true; const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, P = GB.pn, rv = GB.stage === 'intro' ? C.reveal : 1, t0 = NOW(), ex = gbEx(), SHO_ = { sh: 1, peb: '#8a8e34' }; if (rv < 0.4) return true;
  const pk = a && a.pk; if (pk && pk.st !== 'stuck') { const X = zx + pk.x - cx, aim = pk.st === 'aim'; mark3(X, pk.y, 18, aim ? pk.t / pk.T : 1, aim ? pk.T - pk.t : 0, 1, 14, SHO_); if (aim) grit3(P.head.px - cx, P.head.py - 4, pk.y, 3, 14, GBT.P[1][2]); }
  if (a && a.type === 'flood' && a.st === 'tele') docSeep(X0 - ex, 472 + ex * 2, GY, a.t / a.T, a.T - a.t);
  for (const f of C.F) { if (!f.pl) continue; const X = zx + f.x - cx, u = clamp(1 - f.warn / f.w0, 0, 1); mark3(X, f.y, 16, u, f.warn, 1, 50 + floor(f.k * 90), SHO_); const sx = zx + f.sx - cx; docVial(sx + (X - sx) * u, f.sy + (f.y - f.sy) * u - sin(u * PI) * 70, u * 9 + f.k * 6, t * 16 + f.k * 4); }
  for (const p of C.pools) docPool(zx + p.x - cx, p, t);
  /* the beak fast in the street: grit at its foot with every heave */
  if (pk && pk.st === 'stuck' && DS.q > 0.02) { const X = zx + pk.x - cx; for (let k = 0; k < 4; k++) { const s = k & 1 ? 1 : -1, q = DS.q; g.globalAlpha = 0.5 * q; sEll(g, X + s * (6 + k * 4 + q * 5), pk.y - 2 - q * (3 + k * 2), 3.4 + q * 3, 2 + q * 2, k < 2 ? '#8a8e5a' : '#52591f'); } g.globalAlpha = 1; }
  for (const r of C.rings) { if (r.t < 0) continue; const u = r.t / r.max; ring3(zx + r.x - cx, r.y, 8 + r.r * (1 - (1 - u) * (1 - u)), u); }
  g.save(); g.beginPath(); g.rect(X0 - ex, -gbVY() - 12, 472 + ex * 2, GY + 13 + gbVY()); g.clip();
  if (!layerBegin('front', 1.3)) { g.restore(); return false; } docLayFront(C); layerPut(layerEnd('front'));
  if (DS.hfront && C.eye > 0.5) for (const o of [SD.eyeL, SD.eyeR]) glow(J[o], -J[o + 1] - vy0(), 12 + ph * 3, ph > 1 ? 'rgba(255,140,60,0.9)' : 'rgba(216,240,90,0.9)', 0.24);
  if (DS.cenOn) glow(J[SD.cen], -J[SD.cen + 1] - vy0(), 15, 'rgba(216,240,90,0.9)', 0.16 + 0.06 * sin(t * 5));
  g.restore();
  if (C.wl > 0.02) docFlood(C, cx, X0);
  docKeyPlate(cx, C, 1);
  if (DS.kout && !C.core.gone) { if (!layerBegin('front', 1.3)) return false; clipY(GY + 1); docKey(P, C); layerPut(layerEnd('front')); if (P.core.open) glow(DS.kx, DS.ky, 30 + 6 * sin(t * 6), 'rgba(220,240,110,0.9)', 0.3); }
  docKeyPlate(cx, C, 0);
  fx3(cx);
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) weak3(p.px - cx, p.py, p.w, p.h);
  ST.front = NOW() - t0; ST.n++; ST.mode = MODE; return true; }
if (typeof GBDEF !== 'undefined' && GBDEF.doctor && typeof gbdCorePos === 'function') giant3(GBDEF.doctor, { back: docBack3, front: docFront3, plat: docPlat, barrier: barrier3, lazy: 1, reset() { DS.rt = -1; } });
/* ───────────── DEN FRUSNE KOMMENDANTEN (act 2) ─────────────
   The third giant on the same renderer. A sentinel frozen at his post in the keep gate: a closed helm under a fan crest of iron, a beard of
   icicles, snow on wide pauldrons, a slate cloak frozen stiff, the order with its red seal under clear ice on his breastplate. In his left
   fist the chain of the portcullis he carries like a lantern, in his right a halberd as long as the room. Everything is read from the fight's
   plain state (GB.c of GBDEF.commandant); nothing is written to it. Materials 29-39 are swapped in while he is on stage (matSet). */
const DOC_MATS = MATS.slice(29, 40), COM_MATS = [
  ['#070a12', '#1a2436', '#445a74', 0.05, 0.970, 0.8, 0, 13, 0],     // 29 the cloak: slate cloth frozen in its folds
  ['#03040a', '#141b2a', '#32425a', 0.30, 0.950, 0.9, 0, 0, 0],      // 30 dark steel and mail
  ['#101624', '#3a4c68', '#a8bcd0', 0.90, 0.915, 1.0, 0, 0, 0.06],   // 31 plate
  ['#141b2a', '#3e5070', '#a0b6cc', 0.60, 0.930, 1.0, 0, 0, 0.2],    // 32 gauntlet
  ['#0a0e18', '#212c40', '#485c78', 0.10, 0.960, 1.0, 0, 16, 0.2],   // 33 the palm of it
  ['#24486c', '#84b2d0', '#e6f6ff', 1.00, 0.880, 1.0, 0, 0, 0.3],    // 34 ice
  ['#5c7690', '#d4e4ee', '#ffffff', 0.00, 1.000, 0.6, 0, 0, 0.4],    // 35 snow
  ['#34060a', '#b3202a', '#e06a54', 0.50, 0.930, 0.6, 0, 0, 0.35],   // 36 red wax
  ['#3a2810', '#8e6626', '#e6b650', 0.85, 0.900, 0.9, 0, 0, 0.1],    // 37 brass
  ['#6a6068', '#b8ae9c', '#dcd4bc', 0.00, 1.000, 0.5, 0, 0, 0.3],    // 38 parchment
  ['#101624', '#34445e', '#8ea4bc', 0.60, 0.930, 1.0, 0, 0, 0.2]];   // 39 gauntlet, second id
let MSET = 0;
function matSet(k) { if (MSET === k) return; MSET = k; const L = k ? COM_MATS : DOC_MATS; for (let i = 0; i < 11; i++) MATS[29 + i] = L[i]; setMats(); }
const SC = { ts: 300, sh: [303, 306], el: [309, 312], wr: [315, 318], hd: 321, nk: 324, eyeL: 327, eyeR: 330, gp: 333, hb: 336, ct: 339 };
const KS = { rt: -1, key: null, tpit: 0, tpitV: 0, tyaw: 0, tyawV: 0, troll: 0, trollV: 0, sh: 0, shV: 0, hp: 0, hpV: 0, hy: 0, hyV: 0, hr: 0, hrV: 0, lx: 0, lxV: 0, hl: 0, hlV: 0, hu: 1, fl: 0, flV: 0, hpp: -1, ht: 0,
  bd: 0, bdV: 0, lpx: 150, lpy: 0, wx: [0, 0], wy: [0, 0], wz: [0, 0], wok: 0, shl: 0, shlV: 0, ch: 0, chV: 0, gx: 0, gy: 0, ux: 0, uy: 1, tx: 0, ty: 0, slide: 0, let: 0, cl: 0, clV: 0, q: 0 };
const PZC = { head: mkPose(), torso: mkPose(), ua: [mkPose(), mkPose()], fa: [mkPose(), mkPose()], hand: [mkPose(), mkPose()] };
const Ct = m3(), Ch = m3(), Cq = m3(), Cn = m3(), UAC = 74, FAC = 70;
const R_CCL = [28, -20, 10, 30, 56, 0, 8, -26, 14, 42, 120, 0, -30, -28, 14, 48, 130, 0, -90, -30, 12, 52, 137, 0, -170, -30, 10, 54, 142, 0];
const R_CBR = [18, 0, 22, 24, 34, 0, 4, 2, 40, 34, 74, 0, -18, 5, 56, 40, 92, 0, -50, 5, 58, 42, 88, 0, -76, 3, 48, 38, 72, 0];
const R_CFA = [-72, 3, 49, 39, 75, 0, -86, 3, 54, 42, 85, 0, -160, 3, 60, 46, 102, 0];
const gyc = y => -(y + vy0());
function gsg(x1, y1, z1, x2, y2, z2, ra, rb, m) { csegp(x1, gyc(y1), z1, x2, gyc(y2), z2, ra, rb, m); }
/* the trunk. Anchor: the shoulder line. jP: 0 breath, 1 wear, 2 how much ice lies over the seal (0..1), 3 seal open */
function mComTorso(p) { mmul(Mw, p.jR, FR); const br = p.jP[0], wl = p.jP[1], ice = p.jP[2];
  UO = 0; SMV = 1; loft(Mw, 0, 0, 0, 0, R_CCL, 24, 29, 0); SMV = 0;
  loft(Mw, 0, 0, 0, 0, R_CFA, 24, 30, 0); for (const y of [-100, -118, -136]) { lofAt(R_CFA, y, DRA); ropeRing(Mw, 0, y, 3, DRA[1] + 1.4, DRA[2] + 1, DRA[3] + 1.4, 2.4, 31, 22); }
  SMV = 1; loft(Mw, 0, br * 0.8, 0, 0, R_CBR, 24, 31, 0); SMV = 0;
  ropeRing(Mw, 0, -79, 3, 51.5, 40.5, 77, 3.6, 14, 22); { const bx = lofX(R_CFA, -79, 0) + 5; bar(Mw, 0, bx, -72, 0, bx, -87, 0, 15, 3, 37); bar(Mw, 0, bx + 1.6, -76, 0, bx + 1.6, -83, 0, 7, 2, 12); }
  /* the gorget, a brass collar on it */
  jpt(3, Mw, 0, 0, 8, 0); jpt(6, Mw, 0, 1, 34, 0); cseg(3, 6, 31, 24, 30); ropeRing(Mw, 0, 17, 1, 29.5, 29.5, 31, 2.8, 37, 18); ropeRing(Mw, 0, 27, 1, 26.5, 26.5, 27.5, 2, 31, 18);
  /* a ridge down the breast and two rows of rivets */
  { const x0 = lofX(R_CBR, -8, 0) + br * 0.8, x1 = lofX(R_CBR, -34, 0) + br * 0.8; bar(Mw, 0, x0 + 0.5, -4, 0, x1 + 0.6, -36, 0, 5, 2.4, 31); for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 3; k++) { const y = -10 - k * 20, z = s * (50 - k * 3); cell(Mw, 0, lofX(R_CBR, y, z) + br * 0.8 + 0.6, y, z, 1.8, 2.6, 2.6, 37); } }
  /* the order: a sheet of parchment under a strap, its red seal, clear ice over both */
  { const x0 = lofX(R_CBR, -58, 0) + br * 0.8; bar(Mw, 0, x0 + 1.2, -43, 0, x0 + 2, -73, 0, 24, 1.8, 38); for (let k = 0; k < 3; k++) bar(Mw, 0, x0 + 2.6, -47 - k * 3.6, -7 + k, x0 + 2.6, -47 - k * 3.6, 7 - k * 2, 1.3, 0.8, 14, 1, 0, 0);
    cell(Mw, 0, x0 + 3.6, -63, 0, 3, 6.2, 6.2, 36); cell(Mw, 0, x0 + 5.4, -62.4, 0.6, 1.6, 3, 3, 36); jpt(3, Mw, 0, x0 + 3, -66, 2); jpt(6, Mw, 0, x0 + 3.2, -77, 5); cseg(3, 6, 1.8, 1.4, 36); jpt(6, Mw, 0, x0 + 3.2, -75, -4); cseg(3, 6, 1.8, 1.4, 36);
    if (ice > 0.02 && !p.jP[3]) { const top = -41 - (1 - ice) * 20; bar(Mw, 0, x0 + 6.4, top, 0, x0 + 7, -77, 0, 30, 5, 34); if (top > -58) { cell(Mw, 0, x0 + 8.6, -63, 0, 1.6, 5.4, 5.4, 8); bar(Mw, 0, x0 + 9.6, top - 3, -9, x0 + 9.9, top - 12, -5, 2, 0.8, 35); bar(Mw, 0, x0 + 9.6, -66, 8, x0 + 9.9, -74, 11, 1.6, 0.8, 35); } for (let k = 0; k < 4; k++) { const z = -11 + k * 7.4; jpt(3, Mw, 0, x0 + 6, -77, z); jpt(6, Mw, 0, x0 + 6, -82 - (k * 5 % 7), z); cseg(3, 6, 1.8, 0.3, 34); } } }
  /* pauldrons: three lames, snow lying on them, icicles under the last */
  for (let s = -1; s <= 1; s += 2) { cell(Mw, 0, 4, -4, s * 94, 40, 27, 42, 31); cell(Mw, 0, 6, -21, s * 109, 34, 23, 35, 31); cell(Mw, 0, 6, -37, s * 117, 27, 18, 28, 31);
    cell(Mw, 0, 39, -4, s * 86, 5.4, 5.4, 5.4, 37); cell(Mw, 0, -2, 17, s * 96, 30, 8, 34, 35); cell(Mw, 0, 8, 13, s * 78, 14, 6, 13, 35);
    for (let k = 0; k < 5; k++) { const z = s * (98 + k * 7), x = 22 - k * 5, L = 9 + ((k * 7 + (s > 0 ? 3 : 0)) % 5) * 4; jpt(3, Mw, 0, x, -50, z); jpt(6, Mw, 0, x, -50 - L, z); cseg(3, 6, 2.4, 0.3, 34); } }
  /* the cloak's clasp chain from shoulder to shoulder */
  { let px = 0, py = 0, pz = 0; for (let k = 0; k <= 8; k++) { const u = k / 8, z = (u - 0.5) * 150, y = 2 - 16 * sin(u * PI), x = lofX(R_CBR, y, z * 0.9) + 3; if (k) { jpt(3, Mw, 0, px, py, pz); jpt(6, Mw, 0, x, y, z); cseg(3, 6, 2, 2, k & 1 ? 37 : 19); } px = x; py = y; pz = z; } }
  if (wl >= 1) { gash(Mw, 0, lofX(R_CBR, -10, -58) + 1, -10, -58, lofX(R_CBR, -40, -44) + 1, -40, -44, 12); gash(Mw, 0, lofX(R_CBR, -22, 50) + 1, -22, 50, lofX(R_CBR, -6, 66) + 1, -6, 66, 12); }
  if (wl >= 2) { gash(Mw, 0, lofX(R_CBR, -30, 30) + 1, -30, 30, lofX(R_CBR, -62, 48) + 1, -62, 48, 12); gash(Mw, 0, lofX(R_CBR, -14, -20) + 1, -14, -20, lofX(R_CBR, -30, -34) + 1, -30, -34, 12); cell(Mw, 0, 4, 6, 126, 12, 16, 10, 12); } }
/* the helm. Anchor: the middle of the eye slit. jP: 1 wear, 2 how the icicles swing, 3 visor fallen, 4 eye width, 5 where he looks */
function mComHead(p) { mmul(Mw, p.jR, FR); const wl = p.jP[1], bs = p.jP[2], open = p.jP[3] > 0.5, ew = p.jP[4], lk = p.jP[5];
  UO = 0; cell(Mw, 0, 0, 8, 0, 34, 40, 34, 31); jpt(3, Mw, 0, 0, 8, 0); jpt(6, Mw, 0, 0, -34, 0); cseg(3, 6, 34, 30.5, 31);
  ropeRing(Mw, 0, 9, 0, 35, 35, 35, 2.6, 37, 18); ropeRing(Mw, 0, -35, 0, 31.5, 31.5, 31.5, 3, 37, 18);
  if (open) { cell(Mw, 0, 23, -14, 0, 11, 19, 22, 12); }
  else { for (let k = -4; k <= 4; k++) { const a = k * 0.19; cell(Mw, 0, cos(a) * 33.3, -1, sin(a) * 33.3, 2.6, 3.3, 4.2, 12); }
    if (ew > 0.1) for (let s = -1; s <= 1; s += 2) { const a = s * 0.37 - lk * 0.07; cell(Mw, 0, cos(a) * 34.8, -1, sin(a) * 34.8, 1.6, 1.9, ew, 11); }
    bar(Mw, 0, 36.2, 12, 0, 33.4, -31, 0, 5.4, 2.6, 37);
    for (let s = -1; s <= 1; s += 2) for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const a = s * (0.3 + k * 0.17); cell(Mw, 0, cos(a) * 31.4, -13 - r * 8.5, sin(a) * 31.4, 1.2, 2.6, 1.7, 12); } }
  /* the crest: a fan of iron blades across the crown */
  jpt(3, Mw, 0, -2, 44, -20); jpt(6, Mw, 0, -2, 44, 20); cseg(3, 6, 6, 6, 3);
  for (let k = -3; k <= 3; k++) { const an = k * 0.31; if (wl >= 2 && k === 2) continue; jpt(3, Mw, 0, -2, 44, sin(an) * 17); jpt(6, Mw, 0, -5, 48 + cos(an) * (wl >= 1 && k === -1 ? 14 : 31), sin(an) * 55); cseg(3, 6, 4.8, 1.1, 4); }
  cell(Mw, 0, -4, 47, 0, 9, 4, 22, 35);
  /* the beard of icicles under the chin rim */
  for (let k = -4; k <= 4; k++) { const a = k * 0.21, L = [8, 13, 17, 21, 24, 19, 16, 11, 7][k + 4], x = cos(a) * 30.5, z = sin(a) * 30.5; jpt(3, Mw, 0, x, -36, z); jpt(6, Mw, 0, x + bs * L * 0.3, -36 - L, z + bs * L * 0.12); cseg(3, 6, 3.4, 0.3, 34); }
  if (wl >= 1) gash(Mw, 0, 30, 30, -14, 33, 14, -7, 12); if (wl >= 2) gash(Mw, 0, 28, -8, 17, 24, -28, 22, 12); }
function mComUpper(p) { const R = p.jR, h = UAC * 0.5 * p.jP[0]; jpt(3, R, 0, 0, h, 0); jpt(6, R, 0, 0, -h, 0); UO = 0; cseg(3, 6, 19, 16.5, 30);
  for (let k = 0; k < 3; k++) { const y = h * (0.62 - k * 0.5); jpt(9, R, 0, 0, y, 0); jpt(12, R, 0, 0, y - h * 0.4, 0); cseg(9, 12, 21.5 - k, 20.5 - k, 31); } }
function mComFore(p) { const R = p.jR, h = FAC * 0.5 * p.jP[0]; jpt(3, R, 0, 0, h, 0); jpt(6, R, 0, 0, -h, 0); UO = 0; cseg(3, 6, 17, 13.5, 31);
  jpt(9, R, 0, 0, h * 0.74, 0); jpt(12, R, 0, 0, h * 0.62, 0); cseg(9, 12, 17.6, 17.2, 37); jpt(9, R, 0, 0, -h * 0.66, 0); jpt(12, R, 0, 0, -h * 0.8, 0); cseg(9, 12, 15, 14.4, 37); }
/* the portcullis: an iron lattice shod with spikes, hung from a ring. (x, y): the middle of its foot, game coords */
function mPort(x, y, z) { UO = 0; const top = y - 120;
  for (let k = -2; k <= 2; k++) { const bx = x + k * 14.5; gsg(bx, top, z, bx, y - 11, z, 3, 3, 3); gsg(bx, y - 11, z, bx, y + 2, z, 3.6, 0.4, 4); }
  for (let k = 0; k < 5; k++) { const by = y - 24 - k * 22; gsg(x - 33, by, z + 2.5, x + 33, by, z + 2.5, 2.6, 2.6, 18); for (let j = -2; j <= 2; j++) { tv(x + j * 14.5, gyc(by), z + 5); EA[0] = S * 3; EA[1] = 0; EA[2] = 0; EA[3] = 0; EA[4] = -S * 3; EA[5] = 0; EA[6] = 0; EA[7] = 0; EA[8] = S * 2.2; rEll(TX, TY, TZ, 4); } }
  gsg(x - 35, top, z + 1, x + 35, top, z + 1, 5, 5, 3); gsg(x - 35, top, z + 1, x - 35, y - 20, z + 1, 3.4, 3.4, 3); gsg(x + 35, top, z + 1, x + 35, y - 20, z + 1, 3.4, 3.4, 3);
  gsg(x - 30, top - 5, z + 1, x + 30, top - 5, z + 1, 3.6, 3.6, 35);
  for (let k = 0; k < 6; k++) { const bx = x - 30 + k * 12 + (k & 1) * 3, L = 6 + (k * 5 % 4) * 4; gsg(bx, y - 22, z + 3, bx, y - 22 + L, z + 3, 1.9, 0.3, 34); } }
/* the halberd. T: its point; (ux, uy): from the point back along the shaft (game coords); the blade is on the side (-uy, ux) */
function mHalb(tx, ty, ux, uy, z) { UO = 0; const nx = -uy, ny = ux, P = (a, b) => { V3[0] = tx + ux * a + nx * b; V3[1] = ty + uy * a + ny * b; };
  const sg = (a0, b0, a1, b1, ra, rb, m, dz) => { P(a0, b0); const x = V3[0], y = V3[1]; P(a1, b1); gsg(x, y, z + (dz || 0), V3[0], V3[1], z + (dz || 0), ra, rb, m); };
  sg(62, 0, 334, 0, 3.2, 3.2, 6); sg(0, 0, 22, 0, 0.4, 3.4, 10); sg(22, 0, 66, 0, 4.4, 4.2, 4); sg(64, 0, 69, 0, 5.2, 5.2, 37); sg(112, 0, 117, 0, 4.2, 4.2, 3); sg(326, 0, 334, 0, 4.4, 2.4, 3);
  sg(34, -3, 44, -19, 3.2, 0.5, 4); sg(30, 3, 34, 10, 3.4, 3, 4); sg(54, 3, 50, 10, 3.4, 3, 4);
  /* the blade: a broad bearded axe, its edge ground bright */
  const B = [[24, 9], [14, 31], [27, 38], [44, 37], [58, 29], [56, 9]], pp = (k, a, b, dz) => { P(a, b); tv(V3[0], gyc(V3[1]), z + dz); PL[k * 3] = TX; PL[k * 3 + 1] = TY; PL[k * 3 + 2] = TZ; PU[k * 2] = a; PU[k * 2 + 1] = b; };
  for (let k = 0; k < 6; k++) pp(k, B[k][0], B[k][1], 1.5); pquad(0, 1, 2, 5, 9); pquad(5, 2, 3, 4, 9);
  const E = [[10, 33], [26, 43], [45, 42], [62, 31]]; for (let k = 0; k < 4; k++) pp(6 + k, E[k][0], E[k][1], 1.5); pquad(1, 6, 7, 2, 10); pquad(2, 7, 8, 3, 10); pquad(3, 8, 9, 4, 10); }
/* the heap of ice and fallen stone he stands in */
function mHeap(X, sh) { UO = 0; for (let i = 0; i < 19; i++) { const k1 = hash(i, 201), k2 = hash(i, 202), k3 = hash(i, 203), u = i / 18, x = X - 146 + u * 292 + (k1 - 0.5) * 12 + sh, pk = 1 - abs(u - 0.5) * 1.5, hgt = 8 + pk * 26 * (0.5 + k2 * 0.5), m = k3 < 0.3 ? 30 : k3 < 0.62 ? 34 : 35, z = 112 + k2 * 12;
    tv(x, gyc(GY - hgt * 0.5 + 2), z); const rx = 13 + k3 * 9, an = (k1 - 0.5) * 0.9, c = cos(an), s = sin(an); EA[0] = S * c * rx; EA[1] = -S * s * rx; EA[2] = 0; EA[3] = -S * s * hgt * 0.62; EA[4] = -S * c * hgt * 0.62; EA[5] = 0; EA[6] = 0; EA[7] = 0; EA[8] = S * 12; rEll(TX, TY, TZ, m);
    if (i % 3 === 1) gsg(x, GY - hgt * 0.7, z + 4, x + (k1 - 0.5) * 16, GY - hgt - 9 - k2 * 9, z + 4, 3.6, 0.4, 34); } }
/* the great bell's clapper he keeps at his belt: an iron stem with an eye, a brass ball */
function mClap(x, y, an, z) { UO = 0; const dx = sin(an), dy = cos(an); gsg(x, y, z, x + dx * 17, y + dy * 17, z, 2.6, 3, 3); tv(x + dx * 22, gyc(y + dy * 22), z); EA[0] = S * 7; EA[1] = 0; EA[2] = 0; EA[3] = 0; EA[4] = -S * 7.6; EA[5] = 0; EA[6] = 0; EA[7] = 0; EA[8] = S * 7; rEll(TX, TY, TZ, 37); gsg(x - 2.4, y - 1, z, x + 2.4, y - 1, z, 2, 2, 4); }
/* his boot through the west wall, and the ice it drove up (the last third) */
function mBoot(x1) { UO = 0; gsg(x1 - 96, GY - 132, 96, x1 - 84, GY - 40, 100, 34, 27, 31); for (let k = 0; k < 3; k++) gsg(x1 - 94 + k * 4, GY - 112 + k * 26, 97 + k, x1 - 93 + k * 4, GY - 106 + k * 26, 97 + k, 34.5 - k * 2.4, 34.5 - k * 2.4, 37);
  tv(x1 - 82, gyc(GY - 34), 104); EA[0] = S * 30; EA[1] = 0; EA[2] = 0; EA[3] = 0; EA[4] = -S * 22; EA[5] = 0; EA[6] = 0; EA[7] = 0; EA[8] = S * 24; rEll(TX, TY, TZ, 30);
  gsg(x1 - 86, GY - 17, 104, x1 - 44, GY - 15, 106, 19, 16, 31); gsg(x1 - 44, GY - 15, 106, x1 - 22, GY - 11, 106, 16, 11, 31); gsg(x1 - 22, GY - 11, 106, x1 - 8, GY - 8, 106, 11.4, 7, 30);
  for (let k = 0; k < 3; k++) gsg(x1 - 62 + k * 17, GY - 33 + k * 3, 108, x1 - 62 + k * 17, GY - 2, 108, 2.2, 2.2, 37);
  for (let k = 0; k < 7; k++) { const x = x1 - 26 + k * 7 + hash(k, 211) * 4, hh = 14 + hash(k, 212) * 30 * (1 - abs(k - 3) / 5); gsg(x, GY + 1, 112 + (k & 1) * 4, x + (k - 2) * 2.2, GY - hh, 112 + (k & 1) * 4, 5 + hash(k, 213) * 2.4, 0.4, k % 3 ? 34 : 35); } }
/* ── the rig: what the fight says, and how he acts it (display only) ── */
function comRig(cxs) { const C = GB.c, t = GB.rt, zx = GB.zx, S_ = GB.S, stage = GB.stage, H = C.hal, sh = C.sh;
  let dt = KS.rt < 0 || KS.key !== C ? 0 : t - KS.rt; const fresh = KS.rt < 0 || dt < 0 || dt > 0.25 || KS.key !== C; if (fresh) dt = 0; KS.rt = t; KS.key = C;
  const B = gbfBody(C), b = gbSm(C.bow), live = stage === 'death' ? 0 : C.wake, a = stage === 'fight' ? C.atk : null, br = sin(t * 0.9) * live, wl = stage === 'death' ? 2 : S_.phase - 1;
  let tpit = 0.04, tyaw = 0, troll = sin(t * 0.5) * 0.02 * live, shd = br * 1.8, hp = 0.06 + sin(t * 0.7) * 0.02 * live, hy = 0, hr = sin(t * 0.37) * 0.03 * live, lx = 0, hl = 0, shl = 0, ch = br * 0.8, kP = 60, dP = 12, slide = 0, let_ = 0, lean = 0, q = 0;
  let nh = null; try { nh = alive().length ? near({ x: B.hx }) : null; } catch (e) { }
  const look = nh ? clamp((nh.x - B.hx) / 260, -1, 1) : 0; hy = -0.42 * look * live;
  if (!a && !C.trans && !(C.stagT > 0) && stage === 'fight') { const k = floor(t / 2.3) & 3; hy += [0, 0.12, 0, -0.1][k]; tyaw = [0, 0.05, 0, -0.05][k]; hl = k === 3 ? 3 : 0; }
  if (a && a.type === 'halt') { const hi = a.hi ? 1 : 0;
    if (a.st === 'tele') { const u = ez(clamp(a.t / a.T, 0, 1)), lock = a.t > a.T - 0.3 ? 1 : 0; tyaw = -0.34 * u - 0.08 * lock; troll = -0.07 * u; tpit = 0.05 + 0.1 * u; shd = -6 * u; hy = 0.5 - 0.1 * u; hp = 0.16 + 0.1 * (1 - hi); lx = 5 * u; hr = lock * sin(t * 38) * 0.02; }
    else if (a.st === 'go' || a.st === 'stay') { tyaw = 0.4; tpit = 0.26; troll = 0.08; shd = 7; lx = -6; hy = 0.6; hp = 0.3 - hi * 0.1; kP = 380; dP = 28; if (a.st === 'stay') { troll += sin(t * 27) * 0.012 * max(0, 1 - a.t / 0.4); tyaw -= 0.08 * sst(0.2, 0.6, a.t); shd += sin(t * 9) * 1.5; } }
    else { const u = ez(min(1, a.t / 0.4)); tyaw = 0.4 - 0.6 * u; tpit = 0.2 - 0.1 * u; hy = 0.5; lx = -6 + 9 * u; shd = 7 - 10 * u; } }
  else if (a && a.type === 'gate') { const side = clamp(a.x / 200, -1, 1);
    if (a.st === 'tele') { const u = ez(clamp(a.t / a.T, 0, 1)), lock = a.t > a.T - 0.3 ? 1 : 0; shl = -16 * u - 5 * lock; troll = 0.08 * u * side - 0.05 * u; tpit = -0.12 * u - 0.05 * lock; tyaw = -0.2 * u * (side + 0.4); hy = -0.5 * side * u; hp = -0.1 * u + 0.2 * lock; shd = -5 * u; hr = lock * sin(t * 36) * 0.02; }
    else { tpit = 0.34; shd = 12; shl = 10; kP = 420; dP = 30; hp = 0.4; hy = -0.5 * side; } }
  else if (a && a.type === 'kylan') {
    if (a.st === 'tele') { const u = ez(clamp(a.t / a.T, 0, 1)); tpit = -0.2 * u; shd = -9 * u; hp = -0.34 * u; ch = 3.5 * u; hy = -0.3 * a.dir * u; hr = sin(t * 31) * 0.015 * u; shl = -4 * u; }
    else { const ax = clamp((a.x - (B.hx - zx)) / 240, -1, 1); hy = -0.62 * ax; hp = 0.44; tpit = 0.22; tyaw = -0.24 * ax; shd = 6 + sin(t * 21) * 1.2; lx = ax * 5; ch = -2; hr = sin(t * 19) * 0.02; } }
  else if (a && a.type === 'horn') { const u = clamp(a.t / a.T, 0, 1); hl = u < 0.72 ? 26 * ez(u / 0.72) : 26 * (1 - (u - 0.72) / 0.28); tpit = -0.16 * ez(min(1, u * 1.6)); hp = -0.3 * ez(min(1, u * 1.6)); shd = -6 * u; tyaw = 0.14 * u; ch = 3 * u; if (u > 0.72) { kP = 300; dP = 24; } }
  else if (a && a.type === 'gust') {
    if (a.st === 'tele') { const u = ez(clamp(a.t / a.T, 0, 1)); tpit = -0.18 * u; shd = -8 * u; hp = -0.3 * u; ch = 3.5 * u; hy = 0.2 * u; }
    else { hp = 0.32; tpit = 0.3; tyaw = 0.2; hy = 0.5; lx = -5; hr = sin(t * 23) * 0.03; shd = 8 + sin(t * 17) * 1.5; ch = -3; } }
  else if (!a && H.m === 'lane' && H.rest > 0 && stage === 'fight' && !C.trans && !(C.stagT > 0)) { const cy = (t * 1.1) % 1, w = cy < 0.4 ? sin(cy / 0.4 * PI) : 0; q = w; tyaw = 0.3 - 0.22 * w; tpit = 0.2 - 0.1 * w; troll = 0.05; hy = 0.5; hp = 0.3; shd = 5 - 6 * w; lx = -4 + 5 * w; }
  if (C.pant > 0 && !a) { const k = min(1, C.pant); shd += sin(t * 9) * 3 * k; ch = sin(t * 9) * 2.5 * k; hp = 0.25; tpit = 0.14; }
  if (C.stagT > 0 && stage === 'fight') { troll = sin(t * 2.2) * 0.05 + C.bdir * 0.06; tyaw = C.bdir * 0.16; shd = 8 + sin(t * 31) * 0.8; hp = 0.2 + sin(t * 2.9) * 0.07; hr = C.bdir * -0.2 + sin(t * 1.7) * 0.06; shl = 12; hy = 0; if (C.stagT < 0.6) { hp = -0.24; shd = -6; shl = 0; } }
  if (C.trans) { const tt = C.trans.t; hy = 0; if (tt < 0.9) { const u = tt / 0.9; tpit = 0.16 * u; hp = 0.26 * u; troll = sin(t * 41) * 0.014 * u; shd = 6 * u; }
    else if (tt < 1.5) { tpit = -0.3; hp = -0.42; shd = -12; shl = -14; hl = 18; troll = sin(t * 36) * 0.02; kP = 200; dP = 18; ch = 4; }
    else { const u = ez(clamp((tt - 1.5) / 0.9, 0, 1)); tpit = -0.3 * (1 - u); hp = -0.42 * (1 - u); shd = -12 * (1 - u); hl = 18 * (1 - u); } }
  if (stage === 'intro') { const it = GB.t; hy = 0;
    if (it < 2.2) { const st = min(2, floor(it / 0.7)), jo = exp(-(it % 0.7) * 7); hp = 0.52 - st * 0.07 - jo * 0.06; tpit = 0.16 - st * 0.02 - jo * 0.02; shd = 6 - jo * 3; troll = sin(it * 43) * 0.012 * sst(1.2, 2.2, it) + (st & 1 ? 0.025 : -0.025); hr = 0.08 - st * 0.05; }
    else { const u = it - 2.2; tpit = 0.04 - 0.3 * exp(-u * 2.2); hp = 0.06 - 0.46 * exp(-u * 2); shd = -12 * exp(-u * 2.4); hl = 20 * exp(-u * 3); shl = -10 * exp(-u * 2.6); ch = 4 * exp(-u * 2); troll = sin(t * 33) * 0.02 * exp(-u * 3); kP = 160; dP = 14; } }
  if (stage === 'death') { const dd = C.dt || 0; hy = 0;
    if (dd < 0.5) { tpit = -0.24; hp = -0.36; shd = -8; troll = 0.1; kP = 300; dP = 22; }
    else if (dd < 2.6) { const u = (dd - 0.5) / 2.1, st = st3(u); tpit = 0.06 + 0.1 * st + 0.03 * u; hp = 0.1 + 0.36 * st + 0.08 * u + sin(t * 2.3) * 0.03; troll = 0.03 + sin(t * 27) * 0.01 * u; shd = 4 + 8 * st + 3 * u; hl = dd < 1.1 ? 12 * sin((dd - 0.5) / 0.6 * PI) : 0; slide = 34 * ez(u); hr = 0.12 * st + sin(t * 1.9) * 0.03; ch = sin(t * 5) * 1.6 * (1 - u); }
    else { const u = clamp((dd - 2.6) / 2.2, 0, 1); let j = 0; for (const x of [3.2, 3.7, 4.2]) if (dd > x) j += exp(-(dd - x) * 6); tpit = 0.19 - 0.42 * ez(u) - 0.06 * j; troll = 0.03 + 0.14 * ez(u) + sin(t * 1.3) * 0.02; hp = 0.54 + 0.28 * ez(u) + 0.1 * j; hr = 0.12 + 0.2 * u + sin(t * 1.1) * 0.03; shd = 15 + 10 * u - 6 * j; slide = 34 + 30 * u; let_ = dd > 4.4 ? 1 : 0; lean = 0.12 * ez(clamp((dd - 4.4) / 1.5, 0, 1)); } }
  /* a blow that lands: he rocks back from it */
  { const ht = GB.hitT || 0; if (!fresh && ((KS.hpp >= 0 && S_.hp < KS.hpp - 0.01) || ht > KS.ht + 0.05)) KS.flV = min(13, max(KS.flV, 0) + 7); KS.ht = ht; KS.hpp = S_.hp; if (fresh) KS.fl = KS.flV = 0; else spg(KS, 'fl', 'flV', 0, dt, 110, 10); }
  { const pl = sh.pl > 0 ? 1 : 0; if (pl && !KS.wpl && !fresh) { KS.tpitV += 3.4; KS.shV += 130; KS.hpV += 4; } KS.wpl = pl; }
  const flc = clamp(KS.fl, -0.3, 0.5); tpit -= flc * 0.45; shd -= flc * 12; hp -= flc * 0.7;
  const open = stage === 'fight' && (C.thawT > 0 || C.stagT > 0); if (open) lx = 0;
  if (fresh) { KS.tpit = tpit; KS.tyaw = tyaw; KS.troll = troll; KS.sh = shd; KS.hp = hp; KS.hy = hy; KS.hr = hr; KS.lx = lx; KS.hl = hl; KS.shl = shl; KS.ch = ch; KS.tpitV = KS.tyawV = KS.trollV = KS.shV = KS.hpV = KS.hyV = KS.hrV = KS.lxV = KS.hlV = KS.shlV = KS.chV = KS.bd = KS.bdV = 0; }
  else { spg(KS, 'tpit', 'tpitV', tpit, dt, kP, dP); spg(KS, 'tyaw', 'tyawV', tyaw, dt, kP > 100 ? 260 : 46, kP > 100 ? 24 : 11); spg(KS, 'troll', 'trollV', troll, dt, 60, 12); spg(KS, 'sh', 'shV', shd, dt, kP * 2.4, dP * 1.2); spg(KS, 'hp', 'hpV', hp, dt, kP > 100 ? 300 : 56, kP > 100 ? 26 : 11); spg(KS, 'hy', 'hyV', hy, dt, 40, 10); spg(KS, 'hr', 'hrV', hr, dt, 110, 13); spg(KS, 'lx', 'lxV', lx, dt, kP > 100 ? 300 : 80, kP > 100 ? 26 : 13); spg(KS, 'hl', 'hlV', hl, dt, kP > 100 ? 420 : 150, kP > 100 ? 30 : 17); spg(KS, 'shl', 'shlV', shl, dt, 150, 16); spg(KS, 'ch', 'chV', ch, dt, 90, 13);
    spg(KS, 'bd', 'bdV', clamp(-KS.hyV * 0.5 - KS.hpV * 0.2 + sin(t * 1.3) * 0.04, -0.6, 0.6), dt, 90, 6); }
  KS.q = q;
  /* the trunk and the shoulders */
  const tx = B.tx - cxs + KS.lx, ty = B.ty + 30 + KS.sh; rotXYZ(Ct, KS.tpit + 0.3 * b, KS.tyaw, KS.troll); mcopy(PZC.torso.jR, Ct); { const P = PZC.torso.jP; P[0] = KS.ch; P[1] = wl; P[2] = C.ice; P[3] = C.thawT > 0 || C.stagT > 0 || stage === 'death' ? 1 : 0; } jv(SC.ts, tx, ty, 0);
  for (let i = 0; i < 2; i++) jpt(SC.sh[i], Ct, SC.ts, (i ? 1 : -1) * 90, 2 - (i ? 0 : KS.shl), 8);
  jpt(SC.nk, Ct, SC.ts, 0, 22, 8); jpt(SC.ct, Ct, SC.ts, 32, -14, 60);
  /* the head: where the fight has it; how it is turned is his own */
  jv(SC.hd, B.hx - cxs + KS.lx * 0.6, B.hy + 49 + 8 * b, 64 + 34 * b); rotXYZ(Ch, KS.hp + 0.4 * b, KS.hy + KS.tyaw * 0.4, KS.hr - b * C.bdir * 0.15); mcopy(PZC.head.jR, Ch); mmul(Cq, Ch, FR);
  { const P = PZC.head.jP, tele = a && a.st === 'tele'; P[1] = wl; P[2] = KS.bd; P[3] = C.vis ? 1 : 0; P[4] = C.eye < 0.05 ? 0 : C.stagT > 0 ? 2.4 : (t * 0.23 % 1) < 0.03 && !a ? 0.8 : tele ? 6.4 : 5; P[5] = look * 3; }
  jpt(SC.eyeL, Cq, SC.hd, 35, -1, 12.5); jpt(SC.eyeR, Cq, SC.hd, 35, -1, -12.5);
  /* the halberd: upright at his side, or levelled along the lane; between the two it swings through an arc about his fist */
  const up = H.m === 'up'; if (!up) { KS.lpx = H.x; KS.lpy = H.y; }
  const hard = a && a.type === 'halt' && (a.st === 'go' || a.st === 'stay');
  if (fresh || hard) KS.hu = up ? 1 : 0; else KS.hu += ((up ? 1 : 0) - KS.hu) * min(1, dt * 7);
  { const e = ez(KS.hu), th = (1 - e) * PI / 2 + lean, ux = sin(th), uy = cos(th), y0 = 40 + C.sink * 0.6 - KS.hl, tlx = zx + KS.lpx - cxs + q * 3, tux = zx + 180 - cxs + (stage === 'death' ? 0 : KS.lx * 0.5);
    KS.tx = lerp(tlx, tux, e); KS.ty = lerp(KS.lpy, y0 - 54, e) - sin(e * PI) * 26; KS.ux = ux; KS.uy = uy;
    const gl = clamp(KS.lpx + 70, 24, 186) - KS.lpx, gd = lerp(gl, 136, e) + slide; KS.gx = KS.tx + ux * gd; KS.gy = KS.ty + uy * gd; KS.hback = up && KS.hu > 0.5 ? 1 : 0; KS.let = let_; }
  /* the arms */
  for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, sh_ = SC.sh[i], el = SC.el[i], wr = SC.wr[i], HP = PZC.hand[i]; let wx, wy, wz, curl = 1;
    if (i) { if (let_) { wx = tx + 132; wy = gyc(GY - 26); wz = 70; curl = 0.35; rotXYZ(HP.jR, 0, 0, PI); }
      else { const gx = KS.gx, gy_ = gyc(KS.gy); let dx = gx - J[sh_], dy = gy_ - J[sh_ + 1], dz = 92 - J[sh_ + 2]; const d = hypot(dx, dy, dz) || 1; frameY(HP.jR, 0, 0, 0, dx / d, dy / d, dz / d, KS.ux, -KS.uy, 0); const R = HP.jR; wx = gx - R[1] * 27 - R[2] * 9; wy = gy_ - R[4] * 27 - R[5] * 9; wz = 92 - R[7] * 27 - R[8] * 9; curl = H.m === 'lane' && H.rest > 0 && !a ? 0.72 : 1; } }
    else { if (sh.gone) { wx = J[sh_] - 30 + sin(t * 1.4) * 4; wy = J[sh_ + 1] - 108; wz = 60; }
      else { const X = zx + sh.x - cxs, Y = gyc(sh.y - 126), dx = X - J[sh_], dy = Y - J[sh_ + 1], d = hypot(dx, dy) || 1, k = min(1, 124 / d); wx = J[sh_] + dx * k; wy = J[sh_ + 1] + dy * k; wz = 84; KS.far = d > 128 ? 1 : 0; } }
    if (fresh || !KS.wok || (i && hard)) { KS.wx[i] = wx; KS.wy[i] = wy; KS.wz[i] = wz; } else { const k = min(1, dt * (i ? 16 : 11)); KS.wx[i] += (wx - KS.wx[i]) * k; KS.wy[i] += (wy - KS.wy[i]) * k; KS.wz[i] += (wz - KS.wz[i]) * k; }
    J[wr] = KS.wx[i]; J[wr + 1] = KS.wy[i]; J[wr + 2] = KS.wz[i];
    const d = hypot(J[wr] - J[sh_], J[wr + 1] - J[sh_ + 1], J[wr + 2] - J[sh_ + 2]), st = max(1, d / (UAC + FAC - 8)); ik2(sh_, wr, el, UAC * st, FAC * st, s * 0.5, -0.8, d < 90 ? -0.5 : 0.3);
    let ux = J[sh_] - J[el], uy = J[sh_ + 1] - J[el + 1], uz = J[sh_ + 2] - J[el + 2], l = hypot(ux, uy, uz) || 1; PZC.ua[i].jP[0] = l / UAC; frameY(PZC.ua[i].jR, J[el], J[el + 1], J[el + 2], J[sh_], J[sh_ + 1], J[sh_ + 2], uy, -ux, 0);
    ux = J[el] - J[wr]; uy = J[el + 1] - J[wr + 1]; uz = J[el + 2] - J[wr + 2]; l = hypot(ux, uy, uz) || 1; PZC.fa[i].jP[0] = l / FAC; frameY(PZC.fa[i].jR, J[wr], J[wr + 1], J[wr + 2], J[el], J[el + 1], J[el + 2], uy, -ux, 0);
    if (!i || let_) frameY(HP.jR, J[el], J[el + 1], J[el + 2], J[wr], J[wr + 1], J[wr + 2], 0, 0, 1);
    const P = HP.jP; P[0] = curl; P[1] = 0.2; P[2] = 0.55; P[3] = 0.2; P[4] = s; }
  KS.wok = 1; }
function comLayBack(C, cxs) { const P = GB.pn, zx = GB.zx, sh = C.sh, t = GB.rt; clipY(GY); setTint(P.seal && P.seal.flash > 0 ? 0.5 : 0); atJ(SC.ts); mComTorso(PZC.torso); setTint(0);
  for (let i = 0; i < 2; i++) { const s_ = SC.sh[i], el = SC.el[i], wr = SC.wr[i]; J[0] = (J[s_] + J[el]) * 0.5; J[1] = (J[s_ + 1] + J[el + 1]) * 0.5; J[2] = (J[s_ + 2] + J[el + 2]) * 0.5; mComUpper(PZC.ua[i]);
    csegp(J[el], J[el + 1], J[el + 2], J[el], J[el + 1], J[el + 2], 21, 21, 31); csegp(J[el], J[el + 1], J[el + 2] + 17, J[el], J[el + 1], J[el + 2] + 17, 7, 7, 37);
    for (let k = 0; k < 3; k++) csegp(J[el] - 7 + k * 7, J[el + 1] - 17, J[el + 2] + 6, J[el] - 7 + k * 7, J[el + 1] - 24 - (k * 5 + i * 3) % 9, J[el + 2] + 6, 2.2, 0.3, 34);
    J[0] = (J[wr] + J[el]) * 0.5; J[1] = (J[wr + 1] + J[el + 1]) * 0.5; J[2] = (J[wr + 2] + J[el + 2]) * 0.5; mComFore(PZC.fa[i]); }
  jpt(3, Cq, SC.hd, -4, -32, 0); csegp(J[SC.nk], J[SC.nk + 1], J[SC.nk + 2], J[3], J[4], J[5], 25, 22, 30);
  setTint(GB.hitT > 0 && GB.S.flash > 0 ? 0.4 : 0); atJ(SC.hd); mComHead(PZC.head); setTint(0);
  /* the clapper on its two chains, or fallen */
  if (!C.clap) { const cx_ = J[SC.ct] + sin(t * 1.4) * 2 + C.sway * 2, cy_ = -J[SC.ct + 1] - vy0(), z = J[SC.ct + 2]; csegp(J[SC.ct] - 16, J[SC.ct + 1] + 12, z - 4, cx_, gyc(cy_ + 14), z, 1.2, 1.2, 18); csegp(J[SC.ct] + 12, J[SC.ct + 1] + 14, z - 6, cx_, gyc(cy_ + 14), z, 1.2, 1.2, 18); mClap(cx_, cy_ + 14, sin(t * 1.4) * 0.12 + C.sway * 0.05, z); }
  else { const k = C.clap; mClap(zx + k.x - cxs - (k.on ? 12 : 0), k.on ? GY - 6 : k.y - 12, k.on ? PI / 2 - 0.06 : 0.3 + k.vy * 0.001, 124); }
  /* the fist on the portcullis chain */
  HK = 1; atJ(SC.wr[0]); mHand(PZC.hand[0]); HK = 0;
  if (!sh.gone) { const X = zx + sh.x - cxs, w = SC.wr[0]; if (!(sh.pl > 0)) mPort(X, sh.y, 84); if (KS.far || sh.pl > 0) chain(J[w], J[w + 1] - 8, 82, X, gyc(sh.y - 124), 84, sh.pl > 0 ? 10 : 2); else gsg(X, sh.y - 132, 84, X, sh.y - 122, 84, 2.2, 2.2, 4); }
  else { const w = SC.wr[0], sw = sin(t * 1.9) * 5; chain(J[w], J[w + 1] - 8, 62, J[w] + sw, J[w + 1] - 46, 62, sw * 0.4); }
  if (KS.hback) { mHalb(KS.tx, KS.ty, KS.ux, KS.uy, 96); if (!KS.let) { setTint(P.hand && P.hand.flash > 0 ? 0.6 : 0); HK = 1; atJ(SC.wr[1]); mHand(PZC.hand[1]); HK = 0; setTint(0); } }
  if (KS.let) { HK = 1; atJ(SC.wr[1]); mHand(PZC.hand[1]); HK = 0; }
  if (C.vis) { const B = gbfBody(C), u = min(1, (C.dt - 3.2) / 0.5), vy = B.hy + 62 + u * u * (GY - 14 - B.hy - 62), an = u * 1.3, c = cos(an), s = sin(an); tv(B.hx - cxs + u * 14, gyc(vy), 118); EA[0] = S * c * 24; EA[1] = -S * s * 24; EA[2] = 0; EA[3] = -S * s * 10; EA[4] = -S * c * 10; EA[5] = 0; EA[6] = 0; EA[7] = 0; EA[8] = S * 5; rEll(TX, TY, TZ, 31); EA[0] = S * c * 17; EA[1] = -S * s * 17; EA[3] = -S * s * 2.2; EA[4] = -S * c * 2.2; EA[8] = S * 6; rEll(TX, TY, TZ, 12); }
  mHeap(zx - cxs, C.step ? -8 : 0); }
function comLayFront(C, cxs) { const P = GB.pn, zx = GB.zx, sh = C.sh; clipY(GY + 1);
  if (C.step) mBoot(zx - GBF.WALL - cxs);
  if (!sh.gone && sh.pl > 0) mPort(zx + sh.x - cxs, sh.y, 84);
  if (!KS.hback) { mHalb(KS.tx, KS.ty, KS.ux, KS.uy, 100); if (!KS.let) { setTint(P.hand && P.hand.flash > 0 ? 0.6 : 0); HK = 1; atJ(SC.wr[1]); mHand(PZC.hand[1]); HK = 0; setTint(0); } } }
/* ── the keep wall behind him, drawn smooth: the old picture's gate, niches and beacon in their places ── */
const C3 = { sc: null, sk: 0, sw: 0 };
function comScene() { const K = hiK(), ex = gbEx(), vy = gbVY() + 12, w = 472 + ex * 2, h = GY + vy; if (C3.sc && C3.sk === K && C3.sw === w * 1000 + h) return C3.sc;
  const c = mk(w * K, h * K), X = c.getContext('2d'), F = GBF.FR, I = GBF.R[3], mx = w / 2, top = vy - 26; X.scale(K, K); X.lineCap = 'round'; X.lineJoin = 'round';
  const blk = (x, y, ww, hh, r, col) => { X.fillStyle = col; X.beginPath(); rr(X, x, y, ww, hh, r); X.fill(); };
  /* night over the wall walk, long bars of cloud */
  X.fillStyle = F[1]; X.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) { const y = 4 + hash(i, 81) * (top - 30), x = hash(i, 82) * w - 40, l = 50 + hash(i, 83) * 120; blk(x, y, l, 2.6, 1.3, F[2]); blk(x + l * 0.25, y - 1.8, l * 0.4, 2.2, 1.1, F[2]); }
  /* the wall: dressed blocks, darker toward the corners */
  X.fillStyle = F[2]; X.fillRect(0, top, w, h - top);
  for (let y = top + 3, r = 0; y < h; y += 13, r++) for (let x = -(r & 1) * 14 - 6; x < w; x += 28) { const k = hash(floor(x / 28) + 40, r), far = abs(x + 14 - mx) / (w / 2), t = 3 + floor(k * 2.4) - (far > 0.8 ? 1 : 0); blk(x, y, 26.6, 11.6, 1.8, F[t]); blk(x + 0.8, y + 0.6, 25, 1.5, 0.7, F[t + 1]); X.fillStyle = F[t - 1]; X.fillRect(x + 1.4, y + 9.6, 24, 1.4);
      if (k < 0.16) sLine(X, x + 6, y + 4, x + 15 + k * 30, y + 6.5, 1.1, F[1]); if (k > 0.86) blk(x + 3, y + 3, 6, 5, 1.6, F[t - 1]); }
  /* merlons under snow, the coping */
  for (let x = -8; x < w; x += 34) { blk(x - 1, top - 19, 22, 20, 1.6, F[0]); blk(x, top - 18, 20, 18, 1, F[4]); X.fillStyle = F[2]; X.fillRect(x + 16.6, top - 16, 3.4, 16); blk(x - 1.6, top - 21.4, 23.2, 5.4, 2.6, F[11]); blk(x, top - 21.6, 15, 2, 1, F[12]); }
  X.fillStyle = F[0]; X.fillRect(0, top - 0.8, w, 4.6); X.fillStyle = F[6]; X.fillRect(0, top, w, 2.4); X.fillStyle = F[9]; X.fillRect(0, top, w, 0.9);
  /* the gate: a round arch of cut stones, black within */
  { const ay = top + 96, path = (rx, ry) => { X.beginPath(); X.moveTo(mx - rx, h); X.lineTo(mx - rx, ay); X.ellipse(mx, ay, rx, ry, 0, PI, TAU); X.lineTo(mx + rx, h); X.closePath(); };
    X.fillStyle = F[0]; path(102.5, 96); X.fill(); X.fillStyle = F[5]; path(100.5, 94); X.fill();
    X.strokeStyle = F[2]; X.lineWidth = 1.2; for (let k = 0; k <= 16; k++) { const an = PI + k / 16 * PI; X.beginPath(); X.moveTo(mx + cos(an) * 88, ay + sin(an) * 82); X.lineTo(mx + cos(an) * 100.5, ay + sin(an) * 94); X.stroke(); } for (let y = ay + 12; y < h; y += 14) for (const s of [-1, 1]) sLine(X, mx + s * 88, y, mx + s * 100, y, 1.2, F[2]);
    X.strokeStyle = F[7]; X.lineWidth = 1.2; X.beginPath(); X.ellipse(mx, ay, 99.6, 93.2, 0, PI * 1.08, PI * 1.62); X.stroke();
    X.fillStyle = F[0]; path(89.4, 83.4); X.fill(); X.fillStyle = '#020206'; path(88, 82); X.fill(); X.strokeStyle = F[2]; X.lineWidth = 2; X.beginPath(); X.ellipse(mx, ay, 82, 76, 0, PI * 1.1, PI * 1.9); X.stroke();
    blk(mx - 9, ay - 99, 18, 19, 2, F[0]); blk(mx - 7.6, ay - 97.6, 15.2, 16.2, 1.4, F[7]); blk(mx - 6.6, ay - 97, 13, 2, 1, F[10]); }
  /* six niches for the watch, ice on every sill */
  for (const nx of GBF.NX) { const x0 = mx + nx - 15, y0 = vy + 96; blk(x0 - 3.4, y0 - 9.4, 36.8, 84.6, [10, 10, 1, 1], F[0]); blk(x0 - 2, y0 - 8, 34, 82, [9, 9, 0, 0], F[6]); blk(x0 - 1.2, y0 - 7.4, 30, 2.2, [8, 8, 0, 0], F[9]); blk(x0, y0 - 4, 30, 76, [7, 7, 0, 0], '#020206'); blk(x0 + 23, y0 - 3, 7, 75, [0, 7, 0, 0], F[1]);
    blk(x0 - 5.4, y0 + 70.6, 40.8, 6.8, 1.6, F[0]); blk(x0 - 4, y0 + 72, 38, 4, 1, F[7]); blk(x0 - 4.6, y0 + 70.6, 39.2, 2.6, 1.3, F[12]);
    for (let x = x0 - 2; x < x0 + 33; x += 4.6) { const k = hash(x + nx, 7), l = k < 0.3 ? 0 : 3 + k * 8; if (!l) continue; X.fillStyle = I[0]; X.beginPath(); X.moveTo(x - 2, y0 + 76); X.lineTo(x + 2.4, y0 + 76); X.lineTo(x + 0.3, y0 + 77.4 + l); X.fill(); X.fillStyle = I[5]; X.beginPath(); X.moveTo(x - 1.2, y0 + 76); X.lineTo(x + 1.6, y0 + 76); X.lineTo(x + 0.3, y0 + 76 + l); X.fill(); sLine(X, x - 0.4, y0 + 76.4, x, y0 + 76 + l * 0.5, 0.6, I[8]); } }
  /* the beacon up on the wall walk, cold */
  { const bx = mx + 206, by = top - 18; sLine(X, bx, by, bx, by - 30, 4.4, F[0]); sLine(X, bx - 0.6, by, bx - 0.6, by - 30, 1.4, F[6]); blk(bx - 13.4, by - 41.4, 26.8, 13.4, 2.4, F[0]); blk(bx - 12, by - 40, 24, 10.6, 1.6, F[3]); for (let k = -9; k < 10; k += 4.5) sLine(X, bx + k, by - 39, bx + k, by - 30.4, 1.5, F[0]); blk(bx - 10, by - 45.6, 20, 6.4, 3, F[11]); blk(bx - 6, by - 47, 11, 2.6, 1.3, F[12]); }
  /* drifted snow along the foot of the wall */
  { X.fillStyle = F[10]; X.beginPath(); X.moveTo(0, h); for (let x = 0; x <= w; x += 4) X.lineTo(x, h - 2 - fbm(x * 0.05, 4) * 7); X.lineTo(w, h); X.fill(); X.strokeStyle = F[12]; X.lineWidth = 1.1; X.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h - 2 - fbm(x * 0.05, 4) * 7; if (x) X.lineTo(x, y); else X.moveTo(x, y); } X.stroke(); }
  C3.sc = c; C3.sk = K; C3.sw = w * 1000 + h; c.ex = ex; c.vy = vy; return c; }
/* one of the watch in his niche, cased in ice (26 x 66 from x, y): whole, or sunk when the commandant falls */
function comSentry(X, Y, k) { const F = GBF.FR, I = GBF.R[3], cx_ = X + 13; g.save(); g.lineCap = 'round'; g.beginPath(); g.rect(X - 2, Y - 6, 30, 73); g.clip(); if (k) g.translate(0, 40);
  g.fillStyle = I[0]; g.beginPath(); rr(g, X + 0.6, Y - 1, 24.8, 68, [9, 9, 2, 2]); g.fill(); g.fillStyle = I[2]; g.beginPath(); rr(g, X + 1.8, Y + 0.2, 22.4, 66, [8, 8, 1, 1]); g.fill();
  sLine(g, X + 21.4, Y + 2, X + 21.4, Y + 64, 1.6, F[2]); g.fillStyle = F[1]; g.beginPath(); rr(g, cx_ - 6.6, Y + 19, 13.2, 46, [4, 4, 1, 1]); g.fill(); sEll(g, cx_, Y + 12, 5.6, 6.6, F[1]); g.fillStyle = F[1]; g.beginPath(); g.moveTo(cx_ - 9.5, Y + 24); g.lineTo(cx_ + 9.5, Y + 24); g.lineTo(cx_ + 7.4, Y + 19); g.lineTo(cx_ - 7.4, Y + 19); g.fill();
  g.fillStyle = F[4]; g.beginPath(); rr(g, cx_ - 5.6, Y + 20, 5, 44, [3, 0, 0, 1]); g.fill(); sEll(g, cx_ - 1.4, Y + 11.4, 3.4, 4.8, F[4]); g.fillStyle = F[1]; g.fillRect(cx_ - 4.6, Y + 11.6, 9.4, 1.5); sLine(g, cx_ + 4.6, Y + 22, cx_ - 4.2, Y + 44, 1.4, F[5]);
  g.fillStyle = I[4]; g.globalAlpha = 0.34; g.beginPath(); rr(g, X + 1.8, Y + 0.2, 22.4, 66, [8, 8, 1, 1]); g.fill(); g.globalAlpha = 1;
  sLine(g, X + 5, Y + 7, X + 5, Y + 52, 1.5, I[6]); sLine(g, X + 8.4, Y + 12, X + 8.4, Y + 30, 0.9, I[7]); sLine(g, X + 5.4, Y + 3.4, X + 12, Y + 1.4, 1.3, I[8]); sLine(g, X + 15, Y + 38, X + 19, Y + 30, 0.9, I[6]); g.restore(); }
function comBraz(X, lit, t) { const R = GBF.R[4]; g.save(); g.lineCap = 'round'; for (const [a, b] of [[-7, -9], [7, 9], [0, 0]]) { sLine(g, X + a, GY - 22, X + b, GY - 0.6, 3.4, R[0]); sLine(g, X + a, GY - 22, X + b, GY - 0.6, 1.7, b ? R[4] : R[5]); }
  g.fillStyle = R[0]; g.beginPath(); g.ellipse(X, GY - 27, 13.4, 9.4, 0, 0, PI); g.fill(); g.fillStyle = R[3]; g.beginPath(); g.ellipse(X, GY - 27, 12, 8, 0, 0, PI); g.fill(); g.fillStyle = R[5]; g.beginPath(); g.ellipse(X - 3, GY - 27, 7, 6, 0, PI * 0.2, PI * 0.95); g.fill();
  g.fillStyle = R[0]; g.beginPath(); rr(g, X - 14.6, GY - 30.4, 29.2, 4.8, 2); g.fill(); g.fillStyle = R[6]; g.beginPath(); rr(g, X - 13.4, GY - 29.4, 26.8, 2.6, 1.3); g.fill(); for (let k = -1; k <= 1; k++) sEll(g, X + k * 8, GY - 23, 1.2, 1.2, R[6]);
  if (lit) { g.fillStyle = '#ff9a3a'; g.beginPath(); g.ellipse(X, GY - 30, 10, 2.4, 0, 0, TAU); g.fill(); flame3(X - 6, GY - 30, 2.6, '#c8280e', '#ff7a3a', '#ffe6ae'); flame3(X + 6, GY - 30, 2.2, '#c8280e', '#ff7a3a', '#ffe6ae'); flame3(X, GY - 30, 4.6, '#c8280e', '#ff7a3a', '#ffe6ae'); glow(X, GY - 36, 30, 'rgba(255,150,60,0.9)', 0.3 + 0.05 * sin(t * 11 + X)); }
  else { g.fillStyle = R[2]; g.beginPath(); g.ellipse(X, GY - 30, 10, 2.2, 0, 0, TAU); g.fill(); for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i / 4) % 1; g.globalAlpha = 0.5 * (1 - u); sEll(g, X + sin(i * 2.4 + t * 1.3) * (2 + u * 5), GY - 33 - u * 26, 2 + u * 3.4, 1.8 + u * 2.6, '#5a6068'); } g.globalAlpha = 1; } g.restore(); }
function comBack3(cx) { const C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt; if (!C) return true; matSet(1); const S_ = GB.S, ph = S_.phase - 1, P = GB.pn, t0 = NOW(), cxs = round(cx), stage = GB.stage, a = stage === 'fight' ? C.atk : null, I = GBF.R[3];
  { const c = comScene(), K = C3.sk, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.drawImage(c, X0 - c.ex, -c.vy, c.width / K, c.height / K); g.imageSmoothingEnabled = sm; }
  GBF.NX.forEach((nx, i) => { const X = round(zx + nx - cx) - 13, Y = 100; if (C.nb.indexOf(i) >= 0) { g.fillStyle = I[0]; g.beginPath(); rr(g, X + 1, Y + 59, 10, 8, 2); g.fill(); g.beginPath(); rr(g, X + 13, Y + 61, 8, 6, 2); g.fill(); g.fillStyle = I[3]; g.beginPath(); rr(g, X + 2, Y + 60, 8, 6, 1.6); g.fill(); g.beginPath(); rr(g, X + 14, Y + 62, 6, 4, 1.4); g.fill(); g.fillStyle = I[6]; g.fillRect(X + 3, Y + 60.4, 6, 1); g.fillRect(X + 15, Y + 62.4, 4, 0.9); } else comSentry(X, Y, C.sent ? 1 : 0); });
  pace(); { const tele = a && a.st === 'tele', hot = GB.hitT > 0 && S_.flash > 0, st = C.stagT > 0, e = C.eye; if (hot || (tele && (floor(t * 12) & 1))) setMatCol(11, '#ffffff', '#ffffff', '#ffffff'); else if (st || e < 0.6) setMatCol(11, I[3], I[4], I[5]); else setMatCol(11, '#9fe8ff', '#9fe8ff', '#e8fbff'); RIMC = ph > 1 ? [190, 214, 240] : [150, 190, 230]; }
  comRig(cxs);
  if (!layerBegin('back', 2.6)) return false;
  { const a_ = NOW(); comLayBack(C, cxs); const b = NOW(), c = layerEnd('back'), d = NOW(); layerPut(c); const e = NOW(); ST.lay = b - a_; ST.gpu = d - b; ST.put = e - d; }
  const B = gbfBody(C), hx = J[SC.hd], hy = -J[SC.hd + 1] - vy0(), bx = hx, by = hy + 16, dead = stage === 'death';
  if (C.eye > 0.5 && !C.vis && !(C.stagT > 0)) for (const o of [SC.eyeL, SC.eyeR]) glow(J[o], -J[o + 1] - vy0(), a && a.st === 'tele' ? 15 : 9, 'rgba(159,232,255,0.9)', a && a.st === 'tele' ? 0.36 : 0.2);
  if (P.seal && P.seal.open) { const sl = gbfSeal(C), pu = 0.5 + 0.5 * sin(t * 7); glow(sl[0] - cx, sl[1], 20 + pu * 6, 'rgba(255,110,90,0.9)', 0.3 + 0.12 * pu); }
  /* his breath: drawn in through the breaths of the helm before the gust and the cold, let out along the floor; at rest it falls instead of rising */
  if (!dead && !C.vis && C.eye > 0.05) { g.save();
    if (a && (a.type === 'gust' || a.type === 'kylan') && a.st === 'tele') { const u = a.t / a.T; for (let i = 0; i < 24; i++) { const p2 = (u * 2.2 + hash(i, 61)) % 1, an = i * 0.262 + 0.3, r = (1 - p2) * (30 + hash(i, 62) * 34) + 5, px = bx + cos(an) * r * 1.5, py = by + sin(an) * r * 0.8, s2 = p2 < 0.5 ? 1.9 : 1.3; g.globalAlpha = min(1, p2 * 3); sEll(g, px, py, s2 + 0.9, s2 + 0.9, I[0]); sEll(g, px, py, s2, s2, p2 > 0.7 ? I[8] : I[6]); } }
    else if (a && a.type === 'gust') { g.lineCap = 'round'; for (let i = 0; i < 30; i++) { const p2 = (a.t * 1.7 + hash(i, 63)) % 1, px = bx + 24 - p2 * (170 + hash(i, 64) * 90), py = by + (hash(i, 65) - 0.4) * 18 + p2 * p2 * (70 + hash(i, 66) * 50), w = 8 + hash(i, 67) * 12, th = p2 < 0.35 ? 2.2 : 1.3; g.globalAlpha = min(1, (1 - p2) * 2.4); sLine(g, px, py, px + w, py - 1, th + 1.6, I[0]); sLine(g, px, py, px + w, py - 1, th, p2 < 0.3 ? I[8] : p2 < 0.7 ? I[6] : I[4]); } }
    else if (!C.still && stage !== 'intro') { const q = (t * 0.5) % 1, n = C.pant > 0 ? 5 : 3; for (let i = 0; i < n; i++) { const u = (q + i / n) % 1; g.globalAlpha = 0.6 * (1 - u); sEll(g, bx + sin(i * 2.1 + t) * 6, by + 8 + u * 34, 2.4 + u * 3, 1.8 + u * 2, '#b0d6ea'); } }
    g.restore(); }
  /* behind the lane the heroes fight in he falls back a step */
  { const ex = gbEx(); g.fillStyle = 'rgba(3,4,10,0.16)'; g.fillRect(X0 - ex, 150, 472 + ex * 2, 14); g.fillStyle = 'rgba(3,4,10,0.3)'; g.fillRect(X0 - ex, 164, 472 + ex * 2, GY - 164); }
  if (C.clap && C.clap.on) { const X = zx + C.clap.x - cx; g.fillStyle = '#f6fbff'; g.beginPath(); g.ellipse(X - 2, GY - 1, 15, 2.6, 0, 0, TAU); g.fill(); }
  C.br.forEach(b => { if (!b.gone) comBraz(round(zx + b.x - cx), b.lit, t); });
  for (const r of C.rime) { const X = zx + r.x - cx; if (r.t > 4 && (floor(t * 10) & 1)) continue; g.fillStyle = '#84b2d0'; g.beginPath(); g.ellipse(X, GY + 0.4, 5.4, 1.3, 0, 0, TAU); g.fill(); g.fillStyle = '#d8f0fa'; g.beginPath(); g.ellipse(X, GY - 0.4, 4, 0.9, 0, 0, TAU); g.fill(); if (hash(r.x, 3) < 0.5) sLine(g, X, GY - 1, X + 0.6, GY - 3.6, 0.9, '#ffffff'); }
  ST.back = NOW() - t0; return true; }
function comFront3(cx) { const C = GB.c; if (!C) return true; const zx = GB.zx, t = GB.rt, S_ = GB.S, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, PI_ = GBF.PI, I = GBF.R[3], f = floor(t * 12), t0 = NOW(), cxs = round(cx), ex = gbEx(), PC = GBT.P[PI_];
  if (a && a.type === 'halt' && (a.st === 'tele' || a.st === 'go')) { const u = a.st === 'tele' ? a.t / a.T : 1, rem = a.st === 'tele' ? a.T - a.t : 0, l = zx + a.end - cx, r = X0 + 472; if (a.hi) wind3(l, r, GY - GBF.HI - 12, GY - GBF.HI + 12, -1, u, rem, PI_, 5); else rake3(l, r, GY, -1, u, rem, PI_, 5); }
  if (a && a.type === 'gate') { const X = zx + a.x - cx, dr = a.st === 'drop', u = dr ? 1 : a.t / a.T, rem = dr ? 0 : a.T - a.t; mark3(X, GY, 24, u, rem, PI_, 9, { sh: 1 }); rake3(X - 114, X - 26, GY, -1, u, rem + 0.2, PI_, 3); rake3(X + 26, X + 114, GY, 1, u, rem + 0.2, PI_, 4); if (!dr) grit3(X, C.sh.y, GY, 20, 9, '#d8f0fa'); }
  /* ice driven up along the floor when the portcullis lands */
  for (const k of C.spk) { if (k.t < 0) continue; const X = zx + k.x - cx, u = k.t / 0.9, hh = k.h * (u < 0.12 ? u / 0.12 : u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1); if (hh < 1.5) continue; const w = max(1.4, hh * 0.36), ln = (hash(k.x | 0, 9) - 0.5) * hh * 0.5; g.lineJoin = 'round'; g.fillStyle = I[5]; g.strokeStyle = I[0]; g.lineWidth = 1.4; g.beginPath(); g.moveTo(X - w, GY); g.lineTo(X + ln, GY - hh); g.lineTo(X + w, GY); g.closePath(); g.stroke(); g.fill(); g.fillStyle = I[8]; g.beginPath(); g.moveTo(X - w + 0.6, GY); g.lineTo(X + ln, GY - hh + 0.8); g.lineTo(X - w * 0.2, GY); g.fill(); }
  if (a && a.type === 'kylan') { const mx = J[SC.hd], my = -J[SC.hd + 1] - vy0() + 18, ex_ = zx + a.x - cx;
    if (a.st === 'tele') { const u = a.t / a.T, rem = a.T - a.t; rake3(X0 + 2, X0 + 470, GY, a.dir, u, rem, PI_, 13); if (u > 0.15 && (u > 0.8 || (f & 1))) { g.save(); g.lineCap = 'round'; g.setLineDash([5, 5]); g.lineDashOffset = -t * 40; sLine(g, mx, my, ex_, GY, 3.2, PC[0]); sLine(g, mx, my, ex_, GY, 1.3, rem < GBT.NOW ? '#ffffff' : PC[2]); g.restore(); }
      for (const b of C.br) if (b.lit && !b.gone) { const bx = zx + b.x - cx; g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; for (const [c_, w_] of [['#1a0806', 3], [(f & 1) ? '#ffe6ae' : '#ff9a3a', 1.3]]) { g.strokeStyle = c_; g.lineWidth = w_; g.beginPath(); g.moveTo(bx - 28, GY - 2); g.lineTo(bx - 28, GY + 2.4); g.lineTo(bx + 28, GY + 2.4); g.lineTo(bx + 28, GY - 2); g.stroke(); } g.restore(); } }
    else { g.save(); const cone = (hw, col, al) => { g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.moveTo(mx - 3, my); g.lineTo(ex_ - hw, GY); g.lineTo(ex_ + hw, GY); g.lineTo(mx + 3, my); g.fill(); }; cone(25.4, I[0], 0.5); cone(24, '#b0d6ea', 0.34); cone(13, '#f0fbff', 0.3 + 0.1 * (f & 1)); g.lineCap = 'round';
      for (let i = 0; i < 14; i++) { const p2 = (t * 2.6 + hash(i, 91)) % 1, o = (hash(i, 92) - 0.5) * 2, x0 = mx + (ex_ - mx) * p2 + o * (3 + p2 * 20), y0 = my + (GY - my) * p2, x1 = mx + (ex_ - mx) * min(1, p2 + 0.1) + o * (3 + (p2 + 0.1) * 20), y1 = my + (GY - my) * min(1, p2 + 0.1); g.globalAlpha = 0.8 * (1 - p2 * 0.5); sLine(g, x0, y0, x1, y1, 1.2, '#ffffff'); }
      g.globalAlpha = 1; g.fillStyle = I[0]; g.beginPath(); g.ellipse(ex_, GY - 1.4, 27, 4.6, 0, 0, TAU); g.fill(); g.fillStyle = '#f0fbff'; g.beginPath(); g.ellipse(ex_, GY - 1.6, 25.6, 3.4, 0, 0, TAU); g.fill();
      for (let i = -3; i <= 3; i++) { const x = ex_ + i * 7 + (f & 1), hh = 4 + ((i + f) & 3) * 2.4; g.fillStyle = '#ffffff'; g.strokeStyle = I[2]; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - 1.6, GY - 2); g.lineTo(x + i * 0.5, GY - 4 - hh); g.lineTo(x + 1.6, GY - 2); g.closePath(); g.stroke(); g.fill(); } g.restore(); } }
  if (a && a.type === 'gust') { const u = a.st === 'tele' ? a.t / a.T : 1, rem = a.st === 'tele' ? a.T - a.t : 9; wind3(X0, X0 + 472, GY - 84, GY - 6, -1, u, rem, PI_, 21); wind3(X0, X0 + 472, GY - 50, GY - 20, -1, u, rem, PI_, 33); }
  if (a && a.type === 'horn') { const nx = GBF.NX[[2, 3, 1, 4, 0, 5][C.nn % 6]], X = zx + nx - cx, u = a.t / a.T, o = (1 - u) * 8, c_ = (f & 1) ? '#ffffff' : I[6]; g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [col, w_] of [[I[0], 3.6], [c_, 1.6]]) { g.strokeStyle = col; g.lineWidth = w_; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = X + sx * (17 + o), py = 135 + sy * (38 + o); g.beginPath(); g.moveTo(px - sx * 8, py); g.lineTo(px, py); g.lineTo(px, py - sy * 8); g.stroke(); } }
    for (let i = 0; i < 6; i++) { const q = (u * 2 + hash(i, 71)) % 1; g.globalAlpha = 1 - q; sEll(g, X - 12 + hash(i, 72) * 24, 168 + q * q * 40, q < 0.4 ? 1.5 : 1, q < 0.4 ? 1.5 : 1, q < 0.5 ? I[8] : I[6]); } g.restore(); mark3(zx + clamp(nx, -210, 210) - cx, GY, 12, u, a.T - a.t, PI_, 17); }
  g.save(); g.beginPath(); g.rect(X0 - ex - 40, -gbVY() - 12, 472 + ex * 2 + 80, GY + 13 + gbVY()); g.clip();
  if (!layerBegin('front', 1.3)) { g.restore(); return false; } comLayFront(C, cxs); layerPut(layerEnd('front')); g.restore();
  if (a && a.type === 'halt' && a.st === 'tele' && (f & 1)) { const X = KS.tx, Y = KS.ty; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X, Y, 7, 1.1, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(X, Y, 1.1, 7, 0, 0, TAU); g.fill(); g.restore(); glow(X, Y, 12, 'rgba(159,232,255,0.9)', 0.3); }
  /* the cold on each hero: rime creeping up from the feet, and a small gauge over the head */
  if (GB.stage === 'fight') heroes.forEach((h, i) => { const c = C.cold[i] || 0; if (h.st === 'dead' || c < 0.08) return; const X = h.x - cx, Y = h.y, n = c * 14; g.save(); g.lineCap = 'round'; g.globalAlpha = c >= 1 ? 0.6 : 0.4; g.fillStyle = '#b0d6ea'; g.beginPath(); rr(g, X - 7, Y - n, 14, n, [3, 3, 0, 0]); g.fill(); g.globalAlpha = 0.9; sLine(g, X - 6, Y - n, X + 6, Y - n, 1.1, '#ffffff'); for (let k = 0; k < 4; k++) { const x = X - 5 + k * 3.4; sLine(g, x, Y - 0.6, x + (k & 1 ? 1 : -1), Y - n * (0.5 + hash(k, i + 5) * 0.4), 0.8, '#f0fbff'); } g.globalAlpha = 1;
    g.fillStyle = '#03040a'; g.beginPath(); rr(g, X - 10, Y - 51, 20, 6.4, 2); g.fill(); for (let k = 0; k < 4; k++) { g.fillStyle = c > (k + 0.5) / 4 ? (c >= 1 && (f & 1) ? '#ffffff' : '#9fdcff') : '#24486c'; g.beginPath(); rr(g, X - 8.6 + k * 4.4, Y - 49.6, 3.6, 3.6, 1); g.fill(); } g.restore(); });
  fx3(cx); if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) weak3(p.px - cx, p.py, p.w, p.h);
  ST.front = NOW() - t0; ST.n++; ST.mode = MODE; return true; }
if (typeof GBDEF !== 'undefined' && GBDEF.commandant && typeof gbfBody === 'function' && typeof GBF !== 'undefined') { if (!GBF.NX) GBF.NX = [-248, -190, -132, 132, 190, 248]; giant3(GBDEF.commandant, { back: comBack3, front: comFront3, barrier: barrier3, lazy: 1, reset() { KS.rt = -1; } }); }
/* for js/game.js hiresWant: true while a 3D giant is on the stage, so the canvas is at display sharpness for him even without a 3D hero */
win.B3D_WANT = function () { try { return !!(win.B3D && broken < 3 && GLST !== -1 && typeof GB !== 'undefined' && GB.on && G3.has(GB.def) && GB.c && GB.stage !== 'off' && GB.stage !== 'done'); } catch (e) { return false; } };
win.B3D_API = { ST, RS, DS, KS, G3, T: T_ST, set: setB3D, get mode() { return MODE; }, get gl() { return GLST; }, get err() { return glErr; }, get broken() { return broken; } };
})();
