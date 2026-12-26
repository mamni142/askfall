/* js/hero3d.js: the warrior as a real 3D figure.
   A skeleton (root, pelvis, spine, chest, head, two-bone IK legs and arms, a sword placed in space with both hands solved onto its grip),
   a model made of volumes on those bones (ellipsoids, round cones, flat-shaded meshes), a simulated cloth cape and crest tail, and a small
   software renderer: depth buffer, normals, smooth toon bands, rim light, specular, crease shadow, contact shadow, a thin ink line, all
   supersampled and resolved to the size it is shown at. Every frame is posed and drawn anew; nothing is a stored sprite.
   The old figure in js/hero.js is untouched: window.W3D (F4 in play, saved as 'askfall.w3d') picks which one draws the warrior.
   The paladin always uses the old one. Reads hero state only; all memory it keeps per hero is local decoration. */
(function () {
'use strict';
const M = Math, sin = M.sin, cos = M.cos, abs = M.abs, min = M.min, max = M.max, sqrt = M.sqrt, PI = M.PI, TAU = PI * 2, floor = M.floor, ceil = M.ceil, round = M.round, exp = M.exp, hypot = M.hypot, atan2 = M.atan2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ez = u => u * u * (3 - 2 * u), lerp = (a, b, u) => a + (b - a) * u;
const wrapPI = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const win = typeof window !== 'undefined' ? window : globalThis;
{ let on = true; try { if (win.localStorage && win.localStorage.getItem('askfall.w3d') === '0') on = false; } catch (e) { } if (typeof win.W3D !== 'boolean') win.W3D = on; }

/* ───────────── pose channels ───────────── */
const CH = ['rx', 'ry', 'rz', 'yaw', 'tilt', 'pvx', 'pvy', 'pB', 'pT', 'pS', 'sB', 'sT', 'sS', 'cB', 'cT', 'cS', 'hB', 'hT', 'hS',
  'fLx', 'fLy', 'fLz', 'fLp', 'fRx', 'fRy', 'fRz', 'fRp', 'sx', 'sy', 'sz', 'sa', 'sb', 'sr', 'grip', 'laS', 'laA', 'laE', 'raS', 'raA', 'raE', 'trail', 'glow', 'ext', 'plant', 'hs'];
const I = {}; CH.forEach((n, i) => I[n] = i); const NCH = CH.length;
const GUARD_O = { yaw: -0.8, pvy: 23.4, pB: 0.03, sB: 0.05, cB: 0.04, hB: 0.04, hT: 0.34, fLx: -5, fRx: 5, fLz: -0.4, fRz: 0.6, sx: 10.5, sy: -2.5, sz: 3.0, sa: 1.08, sb: -0.1, sr: 0.5, grip: 2, laS: 0.2, laA: 0.15, laE: 0.5, raS: 0.2, raA: 0.15, raE: 0.5 };
const GUARD = new Float64Array(NCH); for (const k in GUARD_O) GUARD[I[k]] = GUARD_O[k];
const POSES = win.W3D_POSES = win.W3D_POSES || {}; POSES.guard = GUARD_O;
const CLIPS = win.W3D_CLIPS = win.W3D_CLIPS || {};
const EASE = { lin: u => u, in: u => u * u, out: u => 1 - (1 - u) * (1 - u), io: ez, snap: u => { const v = u ** 0.8; return v * v * (3 - 2 * v); }, hold: u => u < 1 ? 0 : 1,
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

/* ───────────── render buffers ───────────── */
const GW = 192, GH = 136, GOX = 96, GOY = 120;        // the figure's box in game pixels, feet at (GOX, GOY)
let S = 0, OUT = 0, AA = 0, BW = 0, BH = 0, MARG = 0, zb, mt, nX, nY, nZ, pu, pv, col, outW, outH, outCv, outCx, outImg, out32, B = null, CLIPB = 0;
let bx0, by0, bx1, by1;
const BUFS = {};
function useBuf(out, aa) {
  const key = out * 100 + aa; if (B && B.key === key) return; let b = BUFS[key];
  if (!b) { const s = out * aa, w = GW * s, h = GH * s, cvs = typeof mk === 'function' ? mk(GW * out, GH * out) : document.createElement('canvas'); cvs.width = GW * out; cvs.height = GH * out; const cx = cvs.getContext('2d'), im = cx.createImageData(GW * out, GH * out);
    b = BUFS[key] = { key, out, aa, s, w, h, zb: new Float32Array(w * h).fill(-1e9), mt: new Uint8Array(w * h), nx: new Int8Array(w * h), ny: new Int8Array(w * h), nz: new Int8Array(w * h), pu: new Float32Array(w * h), pv: new Float32Array(w * h), col: new Uint32Array(w * h), cvs, cx, im, o32: new Uint32Array(im.data.buffer), d: [0, 0, 0, 0], o: [0, 0, 0, 0] }; }
  B = b; S = b.s; OUT = out; AA = aa; BW = b.w; BH = b.h; MARG = 5 * S; zb = b.zb; mt = b.mt; nX = b.nx; nY = b.ny; nZ = b.nz; pu = b.pu; pv = b.pv; col = b.col; outW = GW * out; outH = GH * out; outCv = b.cvs; outCx = b.cx; outImg = b.im; out32 = b.o32;
}
function clearBuf() { const d = B.d; for (let y = d[1]; y < d[3]; y++) { const a = y * BW + d[0], e = y * BW + d[2]; zb.fill(-1e9, a, e); mt.fill(0, a, e); col.fill(0, a, e); } bx0 = BW; by0 = BH; bx1 = 0; by1 = 0; CLIPB = BH - MARG; }

/* Every sample also carries two surface coordinates (pu, pv) in the part's own frame, in game-pixel units where that makes sense, so the shading
   pass can lay detail on the part (rivets, grooves, runes, stitches) that stays put when he moves:
     swept ball (rSeg):  u = length along the axis (+ UO, so chains can run on), v = -1..1 across
     ellipsoid:          u, v = the point on the unit ball, first two local axes
     triangles:          whatever the three corners carry in TU (lofts and prisms: u = way round in units, v = band number * 8 + way along the band in units;
                         blade: u = along the blade from the hand, v = across; cape: u = column, v = row) */
let UO = 0;
/* a ball swept along a line (limbs, horns, grip): depth and normal from the 2D distance to the axis */
function rSeg(ax, ay, az, ra, bx, by, bz, rb, m) {
  let dx = bx - ax, dy = by - ay; const l2 = dx * dx + dy * dy;
  if (l2 < 0.04) { if (bz + rb > az + ra) { ax = bx; ay = by; az = bz; ra = rb; } dx = dy = 0; rb = ra; bz = az; }
  const R = ra > rb ? ra : rb, il = l2 < 0.04 ? 0 : 1 / l2, dz = bz - az, dr = rb - ra, len = sqrt(l2), ul = len / S, ivl = il ? 1 / len : 0;
  let x0 = floor(min(ax, bx) - R), x1 = ceil(max(ax, bx) + R), y0 = floor(min(ay, by) - R), y1 = ceil(max(ay, by) + R);
  if (x0 < MARG) x0 = MARG; if (y0 < MARG) y0 = MARG; if (x1 > BW - MARG) x1 = BW - MARG; if (y1 > CLIPB) y1 = CLIPB; if (x0 >= x1 || y0 >= y1) return;
  if (x0 < bx0) bx0 = x0; if (y0 < by0) by0 = y0; if (x1 > bx1) bx1 = x1; if (y1 > by1) by1 = y1;
  for (let y = y0; y < y1; y++) { const py = y + 0.5 - ay; let i = y * BW + x0;
    for (let x = x0; x < x1; x++, i++) { const px = x + 0.5 - ax; let t = (px * dx + py * dy) * il; if (t < 0) t = 0; else if (t > 1) t = 1;
      const qx = px - t * dx, qy = py - t * dy, r = ra + t * dr, d2 = qx * qx + qy * qy; if (d2 >= r * r) continue;
      const hh = sqrt(r * r - d2), z = az + t * dz + hh; if (z <= zb[i]) continue; zb[i] = z; mt[i] = m; const k = 127 / r; nX[i] = qx * k; nY[i] = qy * k; nZ[i] = hh * k; pu[i] = UO + t * ul; pv[i] = ivl ? (px * dy - py * dx) * ivl / r : qx / r; } }
}
/* an ellipsoid given by its centre and three axis vectors (already in buffer space, radius included) */
const EA = new Float64Array(9);
function rEll(cx, cy, cz, m) {
  const a0 = EA[0], a1 = EA[1], a2 = EA[2], b0 = EA[3], b1 = EA[4], b2 = EA[5], c0 = EA[6], c1 = EA[7], c2 = EA[8];
  const ex = sqrt(a0 * a0 + b0 * b0 + c0 * c0), ey = sqrt(a1 * a1 + b1 * b1 + c1 * c1);
  let x0 = floor(cx - ex), x1 = ceil(cx + ex), y0 = floor(cy - ey), y1 = ceil(cy + ey);
  if (x0 < MARG) x0 = MARG; if (y0 < MARG) y0 = MARG; if (x1 > BW - MARG) x1 = BW - MARG; if (y1 > CLIPB) y1 = CLIPB; if (x0 >= x1 || y0 >= y1) return;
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
      zb[i] = zz; mt[i] = m; nX[i] = gx * k; nY[i] = gy * k; nZ[i] = gz * k; pu[i] = q0; pv[i] = q1; } }
}
/* a triangle, scanline by scanline; the corners' surface coordinates are in TU. smooth 0: the normal is the plane's own. 1: three corner normals in TN, two-sided
   (cloth; mb is the material seen from behind). 2: three corner normals, one-sided (closed plate) */
const TN = new Float64Array(9), TU = new Float64Array(6);
function rTri(x0, y0, z0, x1, y1, z1, x2, y2, z2, m, smooth, mb) {
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (abs(det) < 0.02) return; const id = 1 / det;
  const e1x = x1 - x0, e1y = y1 - y0, e2x = x2 - x0, e2y = y2 - y0;
  const zx = ((z1 - z0) * e2y - (z2 - z0) * e1y) * id, zy = ((z2 - z0) * e1x - (z1 - z0) * e2x) * id;
  let ys = ceil(min(y0, y1, y2) - 0.5), ye = ceil(max(y0, y1, y2) - 0.5); if (ys < MARG) ys = MARG; if (ye > CLIPB) ye = CLIPB; if (ys >= ye) return;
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
    let xs = ceil(xl - 0.5), xe = ceil(xr - 0.5); if (xs < MARG) xs = MARG; if (xe > BW - MARG) xe = BW - MARG; if (xs >= xe) continue;
    if (xs < bx0) bx0 = xs; if (xe > bx1) bx1 = xe; if (y < by0) by0 = y; if (y + 1 > by1) by1 = y + 1;
    const dx = xs + 0.5 - x0, dy = yc - y0; let z = z0 + dx * zx + dy * zy, i = y * BW + xs, u = U0 + dx * ux + dy * uy, v = V0 + dx * vx + dy * vy;
    if (smooth === 1) { let a = TN[0] + dx * ax + dy * ay, b = TN[1] + dx * bx + dy * by, c = TN[2] + dx * cx + dy * cy;
      for (x = xs; x < xe; x++, i++, z += zx, a += ax, b += bx, c += cx, u += ux, v += vx) { if (z <= zb[i]) continue; zb[i] = z; pu[i] = u; pv[i] = v; const k = 127 / (sqrt(a * a + b * b + c * c) || 1); if (c < 0) { mt[i] = mb; nX[i] = -a * k; nY[i] = -b * k; nZ[i] = -c * k; } else { mt[i] = m; nX[i] = a * k; nY[i] = b * k; nZ[i] = c * k; } } }
    else if (smooth) { let a = TN[0] + dx * ax + dy * ay, b = TN[1] + dx * bx + dy * by, c = TN[2] + dx * cx + dy * cy;
      for (x = xs; x < xe; x++, i++, z += zx, a += ax, b += bx, c += cx, u += ux, v += vx) { if (z <= zb[i]) continue; zb[i] = z; pu[i] = u; pv[i] = v; mt[i] = m; nX[i] = a; nY[i] = b; nZ[i] = c < 4 ? 4 : c; } }   // corner normals are unit length * 127 and close together: no need to normalise between them
    else for (x = xs; x < xe; x++, i++, z += zx, u += ux, v += vx) { if (z <= zb[i]) continue; zb[i] = z; mt[i] = m; nX[i] = fx; nY[i] = fy; nZ[i] = fz; pu[i] = u; pv[i] = v; } }
}

/* ───────────── materials ───────────── */
const hx3 = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const NM = 24, MS = 16, MC = new Float32Array(NM * MS);
// shadow, mid, light, specular amount, specular threshold, rim amount, emissive (1 = unlit)
const PLATE = ['#1d1c2c', '#444362', '#8483a8', 0.8, 0.93, 1.0, 0];
const MATS = [null,
  PLATE, PLATE,                                             // 1, 2 plate (two ids: a line is drawn where they overlap)
  ['#1a192a', '#504f6c', '#a3a2c2', 0.9, 0.92, 1.0, 0],     // 3 worn steel: trim, cops, gorget, the helm
  ['#06050b', '#14131e', '#2a2938', 0.0, 0.960, 0.6, 0],    // 4 mail and under-armour
  ['#1e0e10', '#4e2c26', '#86543e', 0.12, 0.960, 0.5, 0],   // 5 leather
  ['#4a0a14', '#7e0f1c', '#a81c28', 0.0, 1.0, 0.6, 0],      // 6 cloth, deep red
  ['#380a14', '#5c1220', '#7a1a28', 0.0, 1.0, 0.4, 0],      // 7 cloth, the lining: the same red, darker
  ['#2a1407', '#7a4618', '#cc8e40', 0.85, 0.900, 0.6, 0],   // 8 tarnished brass
  ['#2e2820', '#7a705a', '#cfc4a0', 0.2, 0.940, 0.8, 0],    // 9 horn: pale bone, so the helm has a shape of its own against any wall
  ['#0c0b16', '#222133', '#3c3b54', 0.7, 0.93, 1.0, 0],   // 10 blade flat: one dark tone
  ['#2c2b40', '#5c5a7c', '#e6e4ff', 1.0, 0.870, 1.0, 0],   // 11 ground bevel: one mid tone, the edge itself is a bright line
  ['#040308', '#0a0911', '#1e1d2c', 0.0, 0.930, 0.6, 0],   // 12 fuller: the darkest
  ['#e02a6a', '#e02a6a', '#ffb0d0', 0, 1, 0, 1],           // 13 burning edge (set per frame)
  ['#ff3a6a', '#ff5a80', '#ffe0e8', 0, 1, 0, 1],           // 14 eyes
  ['#5a0a2c', '#e02a6a', '#ffb0d0', 1.0, 0.880, 0.3, 0],   // 15 stone in the guard
  ['#2a1408', '#8a4c20', '#cf9050', 0.05, 0.97, 0.7, 0],   // 16 grip wrap: warm leather, so the grip shows between the gauntlets
  ['#0d070b', '#22141a', '#3e2a30', 0.05, 0.97, 0.5, 0],   // 17 grip wrap, dark turn
  ['#5a0a10', '#d41e22', '#ff6238', 0.1, 0.96, 0.9, 0],    // 18 crest hair
  PLATE, ['#1c1b30', '#5c5b7c', '#b0afd0', 0.9, 0.92, 1.0, 0],   // 19 plate (third id), 20 gauntlet: a step lighter than the body, so the hands stand out
  ['#1c1b2e', '#5a5978', '#b4b3d2', 0.9, 0.92, 1.0, 0],     // 21 guard and helm: the lightest steel, never lost in shade (the face and the hilt must read)
  ['#2a1407', '#7a4618', '#cc8e40', 0.85, 0.900, 0.6, 0],   // 22 pommel
  ['#030206', '#07050c', '#100c1a', 0, 1, 0.0, 0]];         // 23 the dark of the visor slit
const MATW = { 6: ['#48081c', '#b0142a', '#ff3a5a'], 18: ['#48081c', '#b0142a', '#ff3a5a'], 7: ['#3a0614', '#a0183a', '#ff4a78'], 8: ['#4a0a2c', '#b81e62', '#ff5a94'], 14: ['#ffb0d0', '#ffb0d0', '#ffffff'] };
let RIMC = [169, 182, 230], MATKEY = '';
function setMats(wr, rimHex, hot) {
  const key = (wr ? 'w' : 'n') + rimHex + round(hot * 20); if (key === MATKEY) return; MATKEY = key; RIMC = hx3(rimHex);
  for (let m = 1; m < MATS.length; m++) { const d = MATS[m], w = wr && MATW[m], o = m * MS; for (let k = 0; k < 3; k++) { const c = hx3(w ? w[k] : d[k]); MC[o + k * 3] = c[0]; MC[o + k * 3 + 1] = c[1]; MC[o + k * 3 + 2] = c[2]; } MC[o + 9] = d[3]; MC[o + 10] = d[4]; MC[o + 11] = d[5]; MC[o + 12] = d[6]; }
  // the burning edge: honed steel that takes the dark flame's colour as the blade wakes
  { const o = 13 * MS, a = hx3('#6e6a92'), b = hx3(wr ? '#ff5a94' : '#e02a6a'), c = hx3(wr ? '#ffffff' : '#ffb0d0'), k = clamp(0.35 + hot * 0.65, 0, 1); for (let j = 0; j < 3; j++) { MC[o + j] = MC[o + 3 + j] = a[j] + (b[j] - a[j]) * k; MC[o + 6 + j] = b[j] + (c[j] - b[j]) * k; } }
}

/* ───────────── shading ─────────────
   One pass over the buffer. Per sample: the light (key from the upper left, soft toon ramp over three tones), creases and overlaps darkened (two rings of depth
   taps), a short cast shadow of part on part, a specular streak, then the material's own detail from the surface coordinates (DT picks the kind), a bright bevel on
   every edge that faces the light, a dark seam where two plates meet, the cool back rim, and ink at depth steps and round the outside.
   Detail kinds (DT[material]): 1 plate (raised rim with a groove and rivets, an engraved line, wear) · 2 polished trim · 3 mail · 4 leather (stitches) · 5 cloth
   (embroidered hem) · 6 lining · 7 brass · 8 horn (growth rings) · 9 blade flat · 10 honed bevel · 11 fuller (runes) · 12 grip (spiral wrap) · 13 crest hair */
const LX = -0.5 / 1.0037, LY = -0.74 / 1.0037, LZ = 0.46 / 1.0037, HL = sqrt(LX * LX + LY * LY + (LZ + 1) * (LZ + 1)), HX = LX / HL, HY = LY / HL, HZ = (LZ + 1) / HL;
const INK = 0xff24141a >>> 0;   // ABGR: a very dark violet
const DT = new Uint8Array(NM); { const d = { 1: 1, 2: 1, 19: 1, 20: 1, 3: 2, 21: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 22: 7, 9: 8, 10: 9, 11: 10, 12: 11, 16: 12, 17: 12, 18: 13 }; for (const k in d) DT[k] = d[k]; }
let SH_T = 0, SH_HEAT = 0, SH_RUNE = 0;
const RUNES = [0b101101, 0b011011, 0b110110, 0b100111, 0b011101, 0b111010, 0b001111, 0b110011];
function shadeBuf() {
  const a = max(1, round(S * 0.8)), a2 = max(2, round(S * 2.3)), wI = max(1, round(S * 0.34)), aB = a * BW,   /* K7: the ink line is 1 px at 3x like the paladin's (was 2) */ a2B = a2 * BW, wB = wI * BW, iS = 1 / S, k127 = 1 / 127, rw = max(1, round(S * 0.7)), rd = max(1, round(S * 0.5)) * (BW + 1), rz = 2.6 * S;
  const zFar = -2.5 * S, bl = max(1, round(S * 0.45)), bvl = bl * (BW + 1), bz = 0.55 * S, soft = 1.2 * iS;
  const sd1 = S * 1.6, s1 = round(-0.56 * sd1) + round(-0.83 * sd1) * BW, sd2 = S * 3.4, s2 = round(-0.56 * sd2) + round(-0.83 * sd2) * BW, sd3 = S * 6.2, s3 = round(-0.56 * sd3) + round(-0.83 * sd3) * BW;
  const X0 = max(MARG, bx0 - wI - 1), X1 = min(BW - MARG, bx1 + wI + 1), Y0 = max(MARG, by0 - wI - 1), Y1 = min(BH - MARG, by1 + wI + 1); bx0 = X0; bx1 = X1; by0 = Y0; by1 = Y1;
  const rr = RIMC[0], rg = RIMC[1], rb = RIMC[2], T = SH_T, heat = SH_HEAT, glintU = ((T * 0.55) % 1) * (SWL + 60) - 20, brR = MC[8 * MS + 6], brG = MC[8 * MS + 7], brB = MC[8 * MS + 8], fo = 13 * MS, fR = MC[fo + 3], fG = MC[fo + 4], fB = MC[fo + 5], fR2 = MC[fo + 6], fG2 = MC[fo + 7], fB2 = MC[fo + 8], FLK = 1.0 / (SWL - 23.7);
  for (let y = Y0; y < Y1; y++) { let i = y * BW + X0;
    for (let x = X0; x < X1; x++, i++) { const m = mt[i]; if (!m) continue;
      const z = zb[i], o = m * MS, nx = nX[i] * k127, ny = nY[i] * k127, nz = nZ[i] * k127, u = pu[i], v = pv[i]; let r, gg, b;
      if (MC[o + 12]) { let k = 0.25 + 0.75 * nz * nz; if (m === 13) { const f = sin(u * 0.83 - T * 13) * sin(u * 0.31 + T * 5.1); k = 0.35 + 0.45 * f + 0.3 * heat; k = k < 0 ? 0 : k > 1 ? 1 : k; }   // the burning edge flickers along its length
        r = MC[o] + (MC[o + 6] - MC[o]) * k; gg = MC[o + 1] + (MC[o + 7] - MC[o + 1]) * k; b = MC[o + 2] + (MC[o + 8] - MC[o + 2]) * k; }
      else {
        const d = nx * LX + ny * LY + nz * LZ, dc = DT[m];
        // what stands in front of this point close by (creases, the ink line) and a little further off (the shade under an overlap)
        const d0 = (zb[i - a] - z) * iS, d1 = (zb[i + a] - z) * iS, d2 = (zb[i - aB] - z) * iS, d3 = (zb[i + aB] - z) * iS;
        let occ = 0, big = 0, q; q = d0 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d1 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d2 - 0.35; if (q > 0) { occ += q > 1.6 ? 1.6 : q; if (q > big) big = q; } q = d3 - 0.35; if (q > 0) { occ += (q > 1.6 ? 1.6 : q) * 0.6; if (q > big) big = q; }
        occ *= 0.13;
        q = (zb[i - a2B - a2] - z) * iS - 1.2; if (q > 0) occ += (q > 3 ? 3 : q) * 0.06; q = (zb[i - a2B + a2] - z) * iS - 1.2; if (q > 0) occ += (q > 3 ? 3 : q) * 0.06;   // the shade under an overlap: two taps up and out
        let lit = d; const gnt = m === 20 || m === 16 || m === 21;
        // a cast shadow: three steps toward the light
        if (d > -0.1) { let sh = (zb[i + s1] - z) * iS - 1.5; if (sh > 0) lit -= (sh > 1 ? 1 : sh) * 0.7; sh = (zb[i + s2] - z) * iS - 2.6; if (sh > 0) lit -= (sh > 1 ? 1 : sh) * 0.5; else { sh = (zb[i + s3] - z) * iS - 4.5; if (sh > 0) lit -= (sh > 1 ? 1 : sh) * 0.45; } }
        // the material's own detail: al scales the surface colour, hl adds a hard light, tr turns the point to brass (trim, thread), em lights it in the flame's colour
        if (gnt && lit < 0.24) lit = 0.24; else if (dc === 1 && lit < 0.02) lit = 0.02;   // gauntlets and grip are never lost in shade: the hands must read in every pose
        let al = 1, hl = 0, tr = 0, em = 0, spk = 1, hot = 0;
        if (dc === 1) { const vm = v - (v >> 3) * 8;
          if (vm < 1.3) { al = 1.35; if (m === 19) tr = 0.9; }   // a broad raised rim (brass on the trim plates), a big rivet every 4
          else if (vm < 1.75) al = 0.42;                                                                                                              // the groove under it
          else if (vm < 6) { al = 1.06 - 0.03 * vm; if (m !== 20) { const zu = u * 0.1, zt = abs(zu - floor(zu) - 0.5), ln = vm - 2.5 - zt * 3.2; if (ln > 0 && ln < 0.6) al *= 0.45; else if (ln >= 0.6 && ln < 0.95) al *= 1.5; }   // a bold engraved chevron, light on its lower lip
          } }
        else if (dc === 2) { spk = 1.3; }
        else if (dc === 3) { const ru = u * 1.25, fu = floor(ru), rv = v * 4.5 + (fu & 1) * 0.5, cu = ru - fu - 0.5, cv = rv - floor(rv) - 0.5, dd = cu * cu + cv * cv; al = dd < 0.07 ? 0.62 : dd < 0.2 ? 1.22 : 0.8; }
        else if (dc === 4) { const av = v < 0 ? -v : v, vm = av - (av >> 3) * 8, su = u * 0.9; if (vm > 0.5 && vm < 0.72 && su - floor(su) < 0.55) { al = 1.7; tr = 0.35; } else if (vm > 0.72 && vm < 0.82) al = 0.75; }
        else if (dc === 5) { if (v > 7.0 && v < 7.45) tr = 0.85; else if (v > 7.45 && v < 7.6 || v > 6.85 && v < 7.0) al = 0.6; else { const fo = u * 1.5 + 0.25 * sin(v * 0.9), ff = fo - floor(fo); al = 0.72 + 0.5 * (ff < 0.5 ? ff * 2 : 2 - ff * 2) - (v < 1.5 ? 0.14 * (1.5 - v) : 0); }   // long folds down the cloth, a broad hem band
          if (v < 1.01 && v > -1.01) al = 1; }                                                              // the loin cloth: a brass-thread lozenge chain
        else if (dc === 6) { const fo = u * 1.5 + 0.25 * sin(v * 0.9), ff = fo - floor(fo); al = 0.75 + 0.45 * (ff < 0.5 ? ff * 2 : 2 - ff * 2); }
        else if (dc === 7) { spk = 1.2; const vm = v - (v >> 3) * 8; if (vm >= 6) { const ru = u * 0.3, cu = (ru - floor(ru) - 0.5) * 3.33, cv = vm - 6.8, dd = cu * cu + cv * cv; if (dd < 0.36) { if (cu + cv < -0.1) hl = 0.85; else al = 0.45; } } }   // big rivets along a brass band
        else if (dc === 8) { const ru = u * 0.5, f = ru - floor(ru); al = (f < 0.16 ? 0.72 : f < 0.3 ? 1.08 : 1) * (0.82 + 0.02 * (u > 9 ? 9 : u)); }
        else if (dc === 9) { const g = (u - glintU) * 0.16; if (g > -1 && g < 1) hl = (1 - g * g) * 0.35; }
        else if (dc === 10) { const g = (u - glintU) * 0.11; if (g > -1 && g < 1) hl = (1 - g * g) * 0.5;
          if (u > 14.6) { const he = (u < SWL - 15 ? 5.0 - (u - 14.6) * BTK : 3.5 * (SWL - u) / 15) - (v < 0 ? -v : v); if (he < 0.62) { if (v > 0) { em = 1; hot = 1; } else hl = 0.92; } else if (v > 0 && he < 1.3 + heat * 0.5) em = 0.5 + 0.3 * heat; } }   // the edge: a bright line; the cutting edge burns, even and steady
        else if (dc === 11) { al = 0.7; const ru = (u - 16.5) / 6.4, ci = floor(ru); if (ru > 0 && ci < 3) { const cu = ru - ci, cv = v * 0.7, R = RUNES[ci & 7]; let on = 0;      // a big rune every 5.2 along the fuller: strokes picked by bits
            if (cu > 0.2 && cu < 0.8) { if ((R & 1) && abs(cv) < 0.2) on = 1; if ((R & 2) && abs(cu - 0.5 - cv * 0.24) < 0.075) on = 1; if ((R & 4) && abs(cu - 0.5 + cv * 0.24) < 0.075) on = 1; if ((R & 8) && abs(cu - 0.3) < 0.07 && cv > -0.2) on = 1; if ((R & 16) && abs(cu - 0.7) < 0.07 && cv < 0.2) on = 1; if (abs(cv) > 0.86) on = 0; }
            if (on) { em = SH_RUNE; hot = SH_RUNE > 0.9 ? 1 : 0; } } }
        else if (dc === 12) { const w = u * 0.3, f = w - floor(w); al = f < 0.14 ? 0.45 : f < 0.24 ? 1.3 : 1.0; }   // plain leather with a dark band and a light lip every 3.3 units
        else if (dc === 13) { const w = v * 2.6 + u * 0.21, f = w - floor(w); al = f < 0.3 ? 0.74 : f < 0.5 ? 1.2 : 0.98; }
        let w1 = (lit + 0.14) * 5.2; w1 = w1 < 0 ? 0 : w1 > 1 ? 1 : w1; w1 = w1 * w1 * (3 - 2 * w1);
        let w2 = (lit - 0.3) * 4.2; w2 = w2 < 0 ? 0 : w2 > 1 ? 1 : w2; w2 = w2 * w2 * (3 - 2 * w2); if (dc >= 9 && dc <= 11) { w1 = 1; w2 = 0; }   // the blade: each surface one clean tone
        const cw = (0.9 + 0.16 * lit) * al;   // within a tone the light still turns the form a little
        r = (MC[o] + (MC[o + 3] - MC[o]) * w1 + (MC[o + 6] - MC[o + 3]) * w2) * cw; gg = (MC[o + 1] + (MC[o + 4] - MC[o + 1]) * w1 + (MC[o + 7] - MC[o + 4]) * w2) * cw; b = (MC[o + 2] + (MC[o + 5] - MC[o + 2]) * w1 + (MC[o + 8] - MC[o + 5]) * w2) * cw;
        if (dc < 9 || dc > 11) { const fz = z * iS + 1.2; if (fz < 0) { const k = fz < -4 ? 0.68 : 1 + fz * 0.08; r *= k; gg *= k; b *= k; } }   // what lies on the far side of the body is a tone darker: the far leg and arm stand apart from the near ones
        if (tr > 0) { const k = tr * (0.45 + 0.55 * w1); r += (brR - r) * k; gg += (brG - gg) * k; b += (brB - b) * k; }
        const sa = MC[o + 9] * spk; if (sa > 0 && lit > 0.15) { let sp = (nx * HX + ny * HY + nz * HZ - MC[o + 10]) * 26; if (sp > 0) { sp = (sp > 1 ? 1 : sp) * (sa > 1 ? 1 : sa); r += (240 - r) * sp; gg += (238 - gg) * sp; b += (255 - b) * sp; } }
        // the bevel: an edge that faces the light and stands proud of what is up and left of it takes a hard light (worn steel); a plate that meets another kind gets a dark seam
        if (dc && dc !== 3 && dc < 13) { if (d2 < -0.55 && lit > -0.05) { const k = dc === 5 || dc === 6 || dc === 4 || dc === 8 || dc === 12 ? 0.14 : 0.42; hl = hl > k ? hl : k; } else { const mn = mt[i + bvl]; if (mn && mn !== m && zb[i + bvl] - z < 1.1 * S && z - zb[i + bvl] < 1.1 * S && DT[mn] !== 0) { r *= 0.55; gg *= 0.55; b *= 0.6; } } }
        if (hl > 0) { r += (236 - r) * hl; gg += (234 - gg) * hl; b += (255 - b) * hl; }
        if (occ > 0) { const k = 1 - (occ > 0.68 ? 0.68 : occ); r *= k; gg *= k; b *= k * 1.03; }
        if (z < zFar) { let k = (zFar - z) * iS * 0.04; k = 1 - (k > 0.34 ? 0.34 : k); r *= k; gg *= k; b *= k; }   // what lies on the far side of the body is a tone darker: far leg from near leg, far arm from near arm
        if (em > 0) { r += (fR - r) * em; gg += (fG - gg) * em; b += (fB - b) * em; if (hot) { r += (fR2 - r) * 0.8; gg += (fG2 - gg) * 0.8; b += (fB2 - b) * 0.8; } }
        // rim: the edge that turns away from the eye, on the side the back light reaches
        { let f = (0.52 - nz) * 3.2; if (f > 0) { let side = (-nx * 0.62 - ny * 0.78 + 0.25) * 1.6; if (side > 0) { f = (f > 1 ? 1 : f) * (side > 1 ? 1 : side) * MC[o + 11] * 0.72; r += (rr - r) * f; gg += (rg - gg) * f; b += (rb - b) * f; } } }
        // the back rim: a cool line just inside every edge that faces away from the key light (right and lower right), the outer silhouette and limb over body alike
        if (d1 < -2.6 || d3 < -2.6) { const f = MC[o + 11] * 0.6; r += (rr - r) * f; gg += (rg - gg) * f; b += (rb - b) * f; }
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
/* resolve: average AA x AA samples into one output pixel (coverage becomes alpha) */
function resolve(white) {
  const ox0 = floor(bx0 / AA), oy0 = floor(by0 / AA), ox1 = min(outW, ceil(bx1 / AA)), oy1 = min(outH, ceil(by1 / AA)), n = AA * AA, inv = 255 / n;
  if (AA === 1 && !white) { for (let oy = oy0; oy < oy1; oy++) { const a = oy * BW; out32.set(col.subarray(a + ox0, a + ox1), oy * outW + ox0); } }
  else for (let oy = oy0; oy < oy1; oy++) for (let ox = ox0; ox < ox1; ox++) { let r = 0, gg = 0, b = 0, c = 0; const base = oy * AA * BW + ox * AA;
      for (let sy = 0; sy < AA; sy++) { let i = base + sy * BW; for (let sx = 0; sx < AA; sx++, i++) { const v = col[i]; if (v) { r += v & 255; gg += (v >> 8) & 255; b += (v >> 16) & 255; c++; } } }
      if (!c) { out32[oy * outW + ox] = 0; continue; } const ic = 1 / c; if (white) { r = r * 0.5 + 127 * c; gg = gg * 0.5 + 112 * c; b = b * 0.5 + 118 * c; } out32[oy * outW + ox] = ((round(c * inv) << 24) | (round(b * ic) << 16) | (round(gg * ic) << 8) | round(r * ic)) >>> 0; }
  B.d[0] = bx0; B.d[1] = by0; B.d[2] = bx1; B.d[3] = by1; B.o[0] = ox0; B.o[1] = oy0; B.o[2] = ox1 - ox0; B.o[3] = oy1 - oy0;
  if (ox1 > ox0 && oy1 > oy0) outCx.putImageData(outImg, 0, 0, ox0, oy0, ox1 - ox0, oy1 - oy0);
}

/* ───────────── small matrix kit (3x3, row-major, Float64Array(9)) ───────────── */
const m3 = () => new Float64Array(9);
function rotBTS(o, bend, twist, side) { // Ry(twist) * Rz(-bend) * Rx(side)
  const cy = cos(twist), sy = sin(twist), cz = cos(-bend), sz = sin(-bend), cx = cos(side), sx = sin(side);
  // Rz*Rx
  const a00 = cz, a01 = -sz * cx, a02 = sz * sx, a10 = sz, a11 = cz * cx, a12 = -cz * sx, a20 = 0, a21 = sx, a22 = cx;
  o[0] = cy * a00 + sy * a20; o[1] = cy * a01 + sy * a21; o[2] = cy * a02 + sy * a22; o[3] = a10; o[4] = a11; o[5] = a12; o[6] = -sy * a00 + cy * a20; o[7] = -sy * a01 + cy * a21; o[8] = -sy * a02 + cy * a22; }
function mmul(o, a, b) { const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8];
  for (let c = 0; c < 3; c++) { const b0 = b[c], b1 = b[3 + c], b2 = b[6 + c]; o[c] = a0 * b0 + a1 * b1 + a2 * b2; o[3 + c] = a3 * b0 + a4 * b1 + a5 * b2; o[6 + c] = a6 * b0 + a7 * b1 + a8 * b2; } }
const Mp = m3(), Msp = m3(), Mc = m3(), Mh = m3(), Mt = m3(), Mr = m3(), Mq = m3();
const J = new Float64Array(96);   // joint positions in character space
const jP = 0, jS = 3, jC = 6, jN = 9, jH = 12, jSR = 15, jSL = 18, jER = 21, jEL = 24, jWR = 27, jWL = 30, jHR = 33, jHL = 36, jKR = 39, jKL = 42, jAR = 45, jAL = 48, jO = 51, jD = 54, jW = 57, jNn = 60, jT = 63, jU = 66;
function jset(o, mx, b, x, y, z) { J[o] = J[b] + mx[0] * x + mx[1] * y + mx[2] * z; J[o + 1] = J[b + 1] + mx[3] * x + mx[4] * y + mx[5] * z; J[o + 2] = J[b + 2] + mx[6] * x + mx[7] * y + mx[8] * z; }
/* two-bone IK: root a, target t (moved in if out of reach), lengths, pole direction; writes the middle joint to j */
function ik2(a, t, j, l1, l2, px, py, pz) {
  let dx = J[t] - J[a], dy = J[t + 1] - J[a + 1], dz = J[t + 2] - J[a + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; const mxl = l1 + l2 - 0.02;
  dx /= d; dy /= d; dz /= d; if (d > mxl) { d = mxl; J[t] = J[a] + dx * d; J[t + 1] = J[a + 1] + dy * d; J[t + 2] = J[a + 2] + dz * d; }
  const aa = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = sqrt(max(0, l1 * l1 - aa * aa)), pd = px * dx + py * dy + pz * dz; px -= dx * pd; py -= dy * pd; pz -= dz * pd; const pl = sqrt(px * px + py * py + pz * pz) || 1;
  J[j] = J[a] + dx * aa + px / pl * hh; J[j + 1] = J[a + 1] + dy * aa + py / pl * hh; J[j + 2] = J[a + 2] + dz * aa + pz / pl * hh; }

/* ───────────── view: character space -> buffer ───────────── */
let V00, V01, V10, V11, VTX, VTY, VF = 1, TX = 0, TY = 0, TZ = 0;
function setView(F, tilt, pvx, pvy) { const c = cos(tilt), s = sin(tilt); VF = F; V00 = F * S * c; V01 = -F * S * s; V10 = -S * s; V11 = -S * c; VTX = GOX * S + F * S * (pvx - pvx * c + pvy * s); VTY = GOY * S - S * (pvy - pvx * s - pvy * c); }
function tv(x, y, z) { TX = VTX + V00 * x + V01 * y; TY = VTY + V10 * x + V11 * y; TZ = z * S; }
const LK = 1.27;
function cseg(a, b, ra, rb, m) { ra *= LK; rb *= LK; tv(J[a], J[a + 1], J[a + 2]); const x = TX, y = TY, z = TZ; tv(J[b], J[b + 1], J[b + 2]); rSeg(x, y, z, ra * S, TX, TY, TZ, rb * S, m); }
function csegp(x1, y1, z1, x2, y2, z2, ra, rb, m) { ra *= LK; rb *= LK; tv(x1, y1, z1); const x = TX, y = TY, z = TZ; tv(x2, y2, z2); rSeg(x, y, z, ra * S, TX, TY, TZ, rb * S, m); }
function cell(mx, b, ox, oy, oz, rx, ry, rz, m) {
  tv(J[b] + mx[0] * ox + mx[1] * oy + mx[2] * oz, J[b + 1] + mx[3] * ox + mx[4] * oy + mx[5] * oz, J[b + 2] + mx[6] * ox + mx[7] * oy + mx[8] * oz);
  EA[0] = (V00 * mx[0] + V01 * mx[3]) * rx; EA[1] = (V10 * mx[0] + V11 * mx[3]) * rx; EA[2] = mx[6] * rx * S;
  EA[3] = (V00 * mx[1] + V01 * mx[4]) * ry; EA[4] = (V10 * mx[1] + V11 * mx[4]) * ry; EA[5] = mx[7] * ry * S;
  EA[6] = (V00 * mx[2] + V01 * mx[5]) * rz; EA[7] = (V10 * mx[2] + V11 * mx[5]) * rz; EA[8] = mx[8] * rz * S; rEll(TX, TY, TZ, m); }
/* sword-space point -> buffer, kept in Q with its place on the blade (along, across) */
const Q = new Float64Array(5 * 40);
function sp(k, t, u, v) { tv(J[jO] + J[jD] * t + J[jW] * u + J[jNn] * v, J[jO + 1] + J[jD + 1] * t + J[jW + 1] * u + J[jNn + 1] * v, J[jO + 2] + J[jD + 2] * t + J[jW + 2] * u + J[jNn + 2] * v); k *= 5; Q[k] = TX; Q[k + 1] = TY; Q[k + 2] = TZ; Q[k + 3] = t; Q[k + 4] = u; }
function tri3(a, b, c, m) { a *= 5; b *= 5; c *= 5; TU[0] = Q[a + 3]; TU[1] = Q[a + 4]; TU[2] = Q[b + 3]; TU[3] = Q[b + 4]; TU[4] = Q[c + 3]; TU[5] = Q[c + 4]; rTri(Q[a], Q[a + 1], Q[a + 2], Q[b], Q[b + 1], Q[b + 2], Q[c], Q[c + 1], Q[c + 2], m, 0, m); }
function quad(a, b, c, d, m) { tri3(a, b, c, m); tri3(a, c, d, m); }

/* plate forms: meshes shaded smooth round the part and faceted from band to band, so a plate has a soft gradient across it and a hard edge where the next plate begins
   loft: rings round the bone's up axis, each [y, cx, front radius, back radius, side radius, keel]; prism: a limb plate between two points; pbox: a tapered slab (flat faces)
   RB holds a vertex as x y z u (u = the way round, in units); HB the length of each band in units; NBD the band's own corner normals */
const RB = new Float64Array(4 * 12 * 12), NBD = new Float64Array(3 * 12), HB = new Float64Array(12), CS = {};
function cst(n) { let t = CS[n]; if (!t) { t = CS[n] = new Float64Array(n * 2); for (let k = 0; k < n; k++) { t[k * 2] = cos(TAU * k / n); t[k * 2 + 1] = sin(TAU * k / n); } } return t; }
function mdet(m) { return m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]) < 0 ? 1 : -1; }   // a mirrored bone frame turns the ring the other way
function capf(o, n, m) { TU[1] = TU[3] = TU[5] = 0; for (let k = 1; k < n - 1; k++) { const b = o + k * 4, c = b + 4; TU[0] = RB[o + 3]; TU[2] = RB[b + 3]; TU[4] = RB[c + 3]; rTri(RB[o], RB[o + 1], RB[o + 2], RB[b], RB[b + 1], RB[b + 2], RB[c], RB[c + 1], RB[c + 2], m, 0, m); } }
function rings(nr, n, ms, mf, caps, flat, wd) { wd *= VF;   // wd: which way round the ring runs (lofts and slabs -1, limb plates 1)
  for (let i = 0; i < nr - 1; i++) { const m0 = typeof ms === 'number' ? ms : ms[i]; if (!m0) continue; const r0 = i * n * 4, r1 = r0 + n * 4, sb = HB[i] < 3.2, v0 = i * 8 + (sb ? 6 : 0), v1 = v0 + (sb ? (HB[i] < 1.9 ? HB[i] : 1.9) : HB[i] < 5.9 ? HB[i] : 5.9);   // a short band is too small for a rim of its own: it starts in the plain zone
    if (!flat) for (let k = 0; k < n; k++) { const kp = (k + 1) % n * 4, km = (k + n - 1) % n * 4, a = r0 + k * 4, b = r1 + k * 4;   // corner normals of this band: the tangent round it x the tangent along it
        const tx = RB[r0 + kp] - RB[r0 + km] + RB[r1 + kp] - RB[r1 + km], ty = RB[r0 + kp + 1] - RB[r0 + km + 1] + RB[r1 + kp + 1] - RB[r1 + km + 1], tz = RB[r0 + kp + 2] - RB[r0 + km + 2] + RB[r1 + kp + 2] - RB[r1 + km + 2], sx = RB[b] - RB[a], sy = RB[b + 1] - RB[a + 1], sz = RB[b + 2] - RB[a + 2];
        const nx = ty * sz - tz * sy, ny = tz * sx - tx * sz, nz = tx * sy - ty * sx, l = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); NBD[k * 3] = nx * l; NBD[k * 3 + 1] = ny * l; NBD[k * 3 + 2] = nz * l; }
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n, a = r0 + k * 4, b = r0 + k2 * 4, c = r1 + k2 * 4, d = r1 + k * 4;
      const w = (RB[b] - RB[a]) * (RB[d + 1] - RB[a + 1]) - (RB[b + 1] - RB[a + 1]) * (RB[d] - RB[a]) + (RB[c] - RB[b]) * (RB[d + 1] - RB[b + 1]) - (RB[c + 1] - RB[b + 1]) * (RB[d] - RB[b]); if (w * wd > 0) continue;   // faces away
      const m = mf ? mf(i, k, m0) : m0, ua = RB[a + 3], ud = RB[d + 3], ub = k2 ? RB[b + 3] : ua + ua - RB[a - 1], uc = k2 ? RB[c + 3] : ud + ud - RB[d - 1];   // the round's own seam must not run u backwards
      if (flat) { TU[0] = ua; TU[1] = v0; TU[2] = ub; TU[3] = v0; TU[4] = uc; TU[5] = v1; rTri(RB[a], RB[a + 1], RB[a + 2], RB[b], RB[b + 1], RB[b + 2], RB[c], RB[c + 1], RB[c + 2], m, 0, m); TU[2] = uc; TU[3] = v1; TU[4] = ud; rTri(RB[a], RB[a + 1], RB[a + 2], RB[c], RB[c + 1], RB[c + 2], RB[d], RB[d + 1], RB[d + 2], m, 0, m); continue; }
      // the face's own normal points at the eye; the corner normals are turned to its side
      const e1x = RB[b] - RB[a], e1y = RB[b + 1] - RB[a + 1], e1z = RB[b + 2] - RB[a + 2], e2x = RB[d] - RB[a], e2y = RB[d + 1] - RB[a + 1], e2z = RB[d + 2] - RB[a + 2]; let fx = e1y * e2z - e1z * e2y, fy = e1z * e2x - e1x * e2z, fz = e1x * e2y - e1y * e2x; if (fz < 0) { fx = -fx; fy = -fy; fz = -fz; }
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
    for (let k = 0; k < n; k++) { const c = T[k * 2], lx = cx + (c >= 0 ? c * rf : c * rb) + (k === 0 ? kf : 0), lz = oz + T[k * 2 + 1] * rz; tv(J[b] + mx[0] * lx + mx[1] * y + mx[2] * lz, J[b + 1] + mx[3] * lx + mx[4] * y + mx[5] * lz, J[b + 2] + mx[6] * lx + mx[7] * y + mx[8] * lz); const o = (i * n + k) * 4; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; RB[o + 3] = k * arc; } }
  rings(nr, n, ms, mf, caps, 0, R[R.length - 6] < R[0] ? -mdet(mx) : mdet(mx)); }
function prism(ax, ay, az, bx, by, bz, r0, rm, r1, rfx, rfy, rfz, kf, n, m, caps) { r0 *= LK; r1 *= LK; if (rm > 0) rm *= LK; const T = cst(n); let ux = bx - ax, uy = by - ay, uz = bz - az; const l = sqrt(ux * ux + uy * uy + uz * uz) || 1; ux /= l; uy /= l; uz /= l;
  let d = rfx * ux + rfy * uy + rfz * uz, e1x = rfx - ux * d, e1y = rfy - uy * d, e1z = rfz - uz * d, el = sqrt(e1x * e1x + e1y * e1y + e1z * e1z); if (el < 0.05) { e1x = uy; e1y = -ux; e1z = 0; el = sqrt(e1x * e1x + e1y * e1y) || 1; if (el < 0.05) { e1x = 1; e1y = 0; e1z = 0; el = 1; } } e1x /= el; e1y /= el; e1z /= el;
  const e2x = uy * e1z - uz * e1y, e2y = uz * e1x - ux * e1z, e2z = ux * e1y - uy * e1x, nr = rm > 0 ? 3 : 2, arc = TAU * (r0 > r1 ? r0 : r1) / n; HB[0] = HB[1] = nr === 3 ? l * 0.5 : l;
  for (let i = 0; i < nr; i++) { const t = nr === 3 ? i * 0.5 : i, r = nr === 3 ? (i === 0 ? r0 : i === 1 ? rm : r1) : i ? r1 : r0, cx = ax + ux * l * t, cy = ay + uy * l * t, cz = az + uz * l * t;
    for (let k = 0; k < n; k++) { const c = T[k * 2] * (r + (k === 0 ? kf * (r / (r0 > r1 ? r0 : r1)) : 0)), s = T[k * 2 + 1] * r; tv(cx + e1x * c + e2x * s, cy + e1y * c + e2y * s, cz + e1z * c + e2z * s); const o = (i * n + k) * 4; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; RB[o + 3] = k * arc; } }
  rings(nr, n, m, null, caps === undefined ? 3 : caps, 0, 1); }
function pbox(mx, b, ox, oy, oz, hx, hy, hz, tpx, tpz, m) { HB[0] = hy * 2; for (let i = 0; i < 2; i++) { const y = oy + (i ? hy : -hy), sx = i ? hx * tpx : hx, sz = i ? hz * tpz : hz; for (let k = 0; k < 4; k++) { const lx = ox + (k === 0 || k === 3 ? sx : -sx), lz = oz + (k < 2 ? sz : -sz); tv(J[b] + mx[0] * lx + mx[1] * y + mx[2] * lz, J[b + 1] + mx[3] * lx + mx[4] * y + mx[5] * lz, J[b + 2] + mx[6] * lx + mx[7] * y + mx[8] * lz); const o = (i * 4 + k) * 4; RB[o] = TX; RB[o + 1] = TY; RB[o + 2] = TZ; RB[o + 3] = k === 0 ? 0 : k === 1 ? hz * 2 : k === 2 ? hz * 2 + hx * 2 : hz * 4 + hx * 2; } } rings(2, 4, m, null, 3, 1, mdet(mx)); }
/* model data */
const R_CHEST = [-0.8, 0.2, 3.2, 2.9, 4.2, 0.5, 1.6, 0.4, 4.2, 3.4, 5.3, 1.0, 4.2, 0.5, 4.8, 3.8, 6.2, 1.4, 6.3, 0.2, 4.0, 3.7, 5.9, 0.7, 7.5, 0.2, 2.7, 2.6, 3.4, 0.1],
  R_GORG = [6.9, 0.2, 3.3, 3.0, 3.6, 0.5, 8.4, 0.3, 2.7, 2.5, 2.9, 0.3, 8.9, 0.3, 2.0, 2.0, 2.2, 0],
  R_BELLY = [-0.6, 0, 3.3, 3.0, 4.3, 0.2, 2.0, 0, 3.0, 2.8, 3.8, 0.3, 4.4, 0.1, 3.3, 3.0, 4.3, 0.3],
  R_PELV = [2.4, 0, 3.4, 3.1, 4.5, 0, 0.8, 0, 3.8, 3.4, 4.8, 0.3, -1.4, 0, 3.3, 3.1, 4.4, 0.6, -3.1, 0, 1.6, 1.6, 2.4, 0.2],
  R_BELT = [3.1, 0, 3.75, 3.4, 4.85, 0.2, 1.7, 0, 4.1, 3.7, 5.1, 0.3],
  R_PAUL = [3.1, 0, 1.4, 1.4, 1.3, 0, 2.5, 0, 3.2, 3.2, 3.0, 0, 1.3, 0, 4.4, 4.4, 4.0, 0, 1.3, 0, 4.9, 4.9, 4.4, 0, -0.1, 0, 5.1, 5.1, 4.6, 0, -0.1, 0, 5.5, 5.5, 4.9, 0, -2.7, 0, 5.2, 5.2, 4.5, 0, -3.7, 0, 4.5, 4.5, 3.9, 0],
  M_PAUL = [1, 1, 1, 1, 2, 2, 3],   // dome, a broad brass band with rivets, a lower lame
  R_HELM = [-3.7, 0.2, 2.5, 2.4, 2.6, 0.8, -2.2, 0.3, 3.4, 3.3, 3.5, 1.7, -0.75, 0.2, 3.6, 3.8, 3.9, 1.6, -0.75, 0.0, 3.2, 3.7, 3.8, 1.3, 0.45, -0.1, 3.2, 3.9, 3.9, 1.2, 0.45, 0.1, 4.2, 4.1, 4.2, 1.1, 1.0, 0.1, 4.2, 4.1, 4.2, 0.9, 2.9, -0.2, 3.3, 3.6, 3.5, 0.3, 4.3, -0.3, 1.5, 1.9, 1.8, 0],
  M_HELM = [21, 21, 23, 21, 23, 8, 21, 21], F_HELM = (i, k, m) => i === 3 ? (k === 0 || k === 9 || k === 1 || k === 8 ? 23 : 21) : i === 2 || i === 4 ? (k <= 1 || k >= 8 ? 23 : 21) : m;
const SPH = new Float64Array(8 * 4);
function scl(R, fr, fy) { for (let i = 0; i < R.length; i += 6) { R[i] *= fy; R[i + 1] *= fr; R[i + 2] *= fr; R[i + 3] *= fr; R[i + 4] *= fr; R[i + 5] *= fr; } }
scl(R_CHEST, 1.5, 1.04); for (const R of [R_CHEST, R_BELLY, R_PELV, R_BELT]) for (let i = 0; i < R.length; i += 6) { R[i + 2] *= 1.1; R[i + 3] *= 1.14; } scl(R_GORG, 1.46, 1.0); scl(R_BELLY, 1.26, 1); scl(R_PELV, 1.26, 1); scl(R_BELT, 1.3, 1); scl(R_PAUL, 1.12, 1.0); scl(R_HELM, 1.38, 1.24);
const SWL = 48, LHO = 6.6, BST = [[4.9, 2.9, 1.1, 1.5, 1.1], [12.2, 2.9, 1.1, 1.5, 1.1], [14.6, 5.0, 1.7, 1.5, 1.7], [SWL - 15, 3.5, 1.3, 1.2, 1.4]], BTK = 1.5 / (SWL - 29.6);   // LHO: the off hand sits this far below the main hand on the grip. BST: the blade stations
function bladeHW(t) { return t < SWL - 15 ? 5.0 - (t - 14.6) * BTK : 3.5 * (SWL - t) / 15; }   // main hand to point (the strikes reach 58 to 66 from the shoulder: hand travel plus this)

/* ───────────── per-hero memory ───────────── */
const MEM = new WeakMap(), CLW = 7, CLR = 10, CLN = CLW * CLR, TLN = 6, TRN = 40, WSN = 16;
function memOf(h) { let m = MEM.get(h); if (!m) { m = { pt: -1, key: '', P: new Float64Array(GUARD), Qp: new Float64Array(GUARD), T: new Float64Array(NCH), bt: 1, bd: 0.1, fresh: true, pf: 0, turn: 0, lx: 0, ly: 0,
    sa: 2.2, sav: 0, sb: -0.24, sbv: 0, tas: 0, tasv: 0, tas2: 0, tas2v: 0, rag: 0, ragv: 0, cl: new Float32Array(CLN * 3), clp: new Float32Array(CLN * 3), tl: new Float32Array(TLN * 3), tlp: new Float32Array(TLN * 3), simOk: false,
    tr: new Float32Array(TRN * 7), trn: 0, trh: 0, tpx: 0, tpy: 0, tpOk: false, ws: new Float32Array(WSN * 6), wsi: 0, seed: 1, evT: 0, ct: 0, F: 1, tip: [0, 0], hand: [0, 0] }; MEM.set(h, m); } return m; }
const rnd01 = m => { m.seed = (m.seed * 1664525 + 1013904223) >>> 0; return m.seed / 4294967296; };

/* ───────────── default animation: one function per state, filling the working pose ───────────── */
const HIP = 23.4, LT = 10.9, LS = 10.5, ANK = 2.9, UA = 8.6, FA = 8.2;
/* the old 2D pose numbers (hero.js) turned into rig channels: lets the defaults keep the old timings exactly */
function fromOld(P, o) {
  const lean = o.lean || 0, by = o.by || 0, bend = M.atan(lean / 15), tw = o.tw || 0, hpx = o.hpx || 0;
  P[I.rx] = hpx; P[I.ry] = -by; P[I.pB] = bend * 0.25 + 0.02; P[I.sB] = bend * 0.35 + 0.03; P[I.cB] = bend * 0.4 + 0.03; P[I.hB] = (o.hdy || 0) * 0.13 - bend * 0.35 + 0.04;
  P[I.yaw] = -0.8 + 0.45 * tw; P[I.cT] = 0.14 * tw; P[I.pT] = -0.06 * tw; P[I.hT] = 0.34 - 0.2 * tw;
  if (o.f1x != null) P[I.fLx] = o.f1x; if (o.f2x != null) P[I.fRx] = o.f2x; P[I.fLy] = o.f1l || 0; P[I.fRy] = o.f2l || 0;
  if (o.ang != null) { P[I.sa] = -o.ang; P[I.sx] = o.hx - (hpx + lean * 0.42); P[I.sy] = -o.hy - (29.8 - by); }
}
const OO = {};
const oclr = () => { OO.lean = OO.by = OO.tw = OO.hpx = OO.hdy = OO.f1l = OO.f2l = 0; OO.f1x = -5; OO.f2x = 5; OO.ang = -2.2; OO.hx = 6; OO.hy = -24; return OO; };
const DEF = {
  idle(h, t, P, m) {
    const br = sin(time * 2.3 + h.id * 1.7), ws = sin(time * 0.8), fid = max(0, sin(time * 0.7 + 1) - 0.9) * 10, wb = m.wb, wo = m.wOut;
    P[I.yaw] = -0.5; P[I.grip] = 1; P[I.hs] = 4.5; P[I.sx] = -9; P[I.sy] = -7.5; P[I.sz] = 8.6; P[I.sa] = 3.58; P[I.cT] = 0.06; P[I.sb] = -0.1; P[I.sr] = 0.15; P[I.laS] = 0.12; P[I.laA] = 0.16; P[I.laE] = 0.4;   // at rest the blade trails behind him, its point on the ground, the near hand low at the hip: the whole figure is open to the eye and the run carry is one small lift away
    P[I.fLx] = -6.6; P[I.fRx] = 7.0; P[I.ry] = 0; P[I.hT] = 0.2;
    P[I.cB] += 0.02 * br; P[I.sy] += 0.45 * br + 1.2 * fid; P[I.ry] += 0.22 * br - 0.15; P[I.sx] -= 0.3 * br; P[I.sa] -= 0.12 * fid; P[I.hB] -= 0.016 * br; P[I.laE] += 0.05 * br;
    P[I.rx] += 0.7 * ws; P[I.pS] += 0.04 * ws; P[I.cS] -= 0.035 * ws; P[I.pT] += 0.03 * ws; P[I.hT] += 0.1 * sin(time * 0.37 + h.id) + 0.05 * ws; P[I.fRy] = max(0, sin(time * 0.8 + 1) - 0.94) * 12;
    if (h.slam > 0) { const k = ez(clamp(h.slam / 0.2, 0, 1)); P[I.ry] -= 8 * k; P[I.cB] += 0.3 * k; P[I.sB] += 0.2 * k; P[I.fLx] -= 4 * k; P[I.fRx] += 5 * k; P[I.hB] += 0.25 * k; P[I.sy] -= 1.5 * k; P[I.yaw] += 0.3 * k; }
    if (wb > 0) { P[I.cB] += 0.16 * wb; P[I.sB] += 0.08 * wb; P[I.ry] -= 2 * wb; P[I.hB] += 0.12 * wb; P[I.fLx] -= wb; P[I.fRx] += 2 * wb; }
    if (wo > 0 && !(h.wrath > 0)) { const k = ez(wo); P[I.ry] -= 3 * k; P[I.cB] += 0.2 * k + 0.03 * sin(time * 9) * k; P[I.hB] += 0.25 * k; P[I.sy] -= 3 * k; }
  },
  run(h, t, P, m) {
    // the near foot lands at phase 0, the far foot half a turn later; a foot on the ground stays where it landed while the body passes over it
    const ph = h.ph || 0, u0 = ph / TAU, uR = u0 - floor(u0), uL = uR < 0.5 ? uR + 0.5 : uR - 0.5, s = cos(ph), c = -sin(ph), l = 0.5 - 0.5 * cos(2 * TAU * (uR - 0.2));
    const A = clamp(abs(h.vx || 130) * RUN_K, 5, 13.5);
    stride(uR, A, P, I.fRx, I.fRy, I.fRp); stride(uL, A, P, I.fLx, I.fLy, I.fLp); P[I.fRx] += 0.5; P[I.fLx] -= 0.5;
    P[I.ry] = RUN_Y - 1.1 * cos(2 * TAU * (uR - 0.2)); P[I.rx] = 1.5; P[I.pB] = 0.08; P[I.sB] = 0.08 + 0.03 * l; P[I.cB] = 0.15 + 0.07 * (l - 0.5); P[I.hB] = -0.22 - 0.06 * (l - 0.5);
    P[I.yaw] = -0.42; P[I.pT] = 0.1 + 0.2 * s; P[I.cT] = -0.34 * s; P[I.sT] = -0.08 * s; P[I.hT] = 0.3 + 0.12 * s; P[I.pS] = 0.05 * c; P[I.cS] = -0.04 * c;
    P[I.grip] = 1; P[I.hs] = 4.5; P[I.sx] = -11 + s * 0.6; P[I.sy] = -6.5 + l * 0.7; P[I.sz] = 8.4; P[I.sa] = 3.3 - 0.05 * cos(2 * TAU * (uR - 0.32)); P[I.sb] = -0.12; P[I.sr] = 0.15;   // the sword dragged behind him in the near hand, the arm stretched back past the hip: nothing lies across the body
    P[I.laS] = -0.3 + 0.5 * s; P[I.laA] = 0.22; P[I.laE] = 1.3 + 0.25 * s;
    if (m.wb > 0) { P[I.cB] += 0.1 * m.wb; P[I.hB] += 0.08 * m.wb; }
  },
  jump(h, t, P, m) {
    // push-off (rising): stretched, the rear leg trailing, the front knee driven up, head up, blade hanging low behind. Top: knees tucked, blade level. Falling: the legs reach down and apart, the chest opens, the off arm and the blade rise behind him
    const v = clamp(h.vy / 400, -1, 1), up = max(0, -v), dn = max(0, v), ap = 1 - abs(v), tk = clamp((h.tk || 0) / 0.12, 0, 1), fwd = clamp(h.vx * h.face / 130, -1, 1), B3 = (a, b, c) => a * up + b * ap + c * dn, sw = sin(time * 7);
    P[I.fLx] = B3(-8.5, -2, -6); P[I.fLy] = B3(0.6, 8.5, 2.2) * (1 - tk); P[I.fLp] = B3(1.0, 0.5, 0.25); P[I.fRx] = B3(5.5, 4, 7); P[I.fRy] = B3(7, 11.5, 0.6) * (1 - tk * 0.8); P[I.fRp] = B3(0.3, 0.55, -0.15);
    P[I.cB] = B3(-0.04, 0.22, -0.08) + 0.05 * fwd; P[I.sB] = B3(0, 0.1, -0.05); P[I.pB] = B3(0.06, 0.1, 0); P[I.ry] = B3(1.6, -1.6, 1) - 2 * tk; P[I.hB] = B3(-0.2, 0.05, 0.26); P[I.yaw] = B3(-0.7, -0.8, -0.62); P[I.cT] = B3(0.1, 0, -0.12);
    P[I.grip] = 1; P[I.hs] = 4.5; P[I.sa] = B3(3.58, 3.2, 2.72) + 0.03 * sw; P[I.sx] = B3(-8, -8.5, -6.5); P[I.sy] = B3(-8.5, -6, -1.5); P[I.sb] = -0.12; P[I.sz] = 8.2; P[I.sr] = 0.15; P[I.laS] = B3(0.95, 0.2, -0.65); P[I.laA] = B3(0.25, 0.5, 0.9); P[I.laE] = B3(0.7, 1.25, 0.45);
  },
  flip(h, t, P, m) {
    const u = clamp(1 - (h.flip || 0) / 0.42, 0, 1), k = sst(0, 0.15, u) * (1 - sst(0.82, 1, u));
    P[I.tilt] = -TAU * (u * 0.3 + ez(u) * 0.7); P[I.pvx] = 1; P[I.pvy] = 23; P[I.fLx] = lerp(-4, 0.5, k); P[I.fLy] = 10 * k + 3; P[I.fRx] = lerp(3, 4.5, k); P[I.fRy] = 12 * k + 3; P[I.fLp] = 0.6; P[I.fRp] = 0.6;
    P[I.pB] = 0.3 * k; P[I.sB] = 0.5 * k; P[I.cB] = 0.5 * k; P[I.hB] = 0.45 * k; P[I.sx] = lerp(4.5, 2.5, k); P[I.sy] = lerp(-3, -5, k); P[I.sa] = lerp(2.3, 2.75, k); P[I.sb] = -0.2; P[I.trail] = 0.5;
    P[I.grip] = 1; P[I.hs] = 4.5; P[I.sx] = -9; P[I.sy] = -5.5; P[I.sz] = 9; P[I.sa] = 3.25; P[I.sb] = -0.15; P[I.sr] = 0.15;   // the sword turns with him, held out behind at the near side, clear of the body
  },
  roll(h, t, P, m) {
    /* a real shoulder roll: he drops, tucks into a tight ball that rolls ON the ground (figure() lowers the view so the ball's lowest point stays on the floor), goes over once in step with the ground he covers, lands on his feet in a deep crouch and rises into the carry */
    const u = clamp(t / 0.27, 0, 1), k = sst(0.06, 0.36, u) * (1 - sst(0.78, 1, u)), rise = ez(clamp((t - 0.265) / 0.075, 0, 1)), c0 = u < 1 ? sst(0, 0.3, u) : 1 - rise, th = u < 1 ? -TAU * (u * 0.5 + ez(u) * 0.5) : 0, hk = sst(0, 0.3, u) * (1 - sst(0.72, 0.95, u)), ks = sst(0.16, 0.46, u) * (1 - sst(0.78, 1, u));   /* ks: the spine curls a little after the legs fold, so the head does not snap to the ground */
    P[I.tilt] = th; P[I.pvx] = 3; P[I.pvy] = 13; P[I.ry] = lerp(-7 * c0, -12, k); P[I.fLx] = lerp(-5 + c0, 0.5, k); P[I.fLy] = 5 * k; P[I.fRx] = lerp(5 + 2 * c0, 4, k); P[I.fRy] = 7 * k; P[I.fLp] = 0.5 * k; P[I.fRp] = 0.5 * k;
    P[I.pB] = lerp(0.14 * c0, 0.5, ks); P[I.sB] = lerp(0.2 * c0, 0.75, ks); P[I.cB] = lerp(0.3 * c0, 0.7, ks); P[I.hB] = lerp(-0.12 * c0, 0.7, ks) + 0.5 * hk * (1 - ks * 0.4);   /* the chin goes to the chest first: the horns lead nothing into the ground */ P[I.yaw] = -0.3 - 0.2 * rise; P[I.grip] = 1; P[I.hs] = 4.5; P[I.sx] = -5 - 2 * rise; P[I.sy] = -7; P[I.sz] = 8.5; P[I.sa] = 3.12 + 0.3 * rise - th; P[I.sb] = -0.1; P[I.sr] = 0.2; P[I.laS] = 0.9 * k; P[I.laA] = 0.2; P[I.laE] = 1.6 * k;   // the blade is held out level behind him and keeps that line while the body turns under it: it never dips into the floor
  },
  hang(h, t, P, m) {
    // hoisted by the neck: he hangs long from the rope, the chin forced down and the head to one side, the off hand clawing at the rope at his throat, the legs kicking in turn (hard at first, tiring), the body swinging with the lift, the sword dangling point down from the near hand
    const k = sin(t * 10.5), k2 = sin(t * 10.5 + 2.4), sw = sin(t * 3.1), lift = 1 - min(1, t / 1.4), kick = 0.6 + 0.4 * lift, sg = 0.2 * lift * sin(t * 6.2) + 0.07 * sw;
    P[I.tilt] = sg; P[I.pvx] = 0; P[I.pvy] = 40; P[I.yaw] = -0.62 + 0.22 * sw; P[I.ry] = 0.6; P[I.pB] = -0.04 + 0.07 * k * kick; P[I.sB] = -0.02; P[I.cB] = -0.06; P[I.cT] = 0.16 * k * kick; P[I.pT] = -0.14 * k * kick; P[I.cS] = 0.05 * sw;
    P[I.hB] = 0.2 + 0.06 * k2; P[I.hS] = 0.2 + 0.05 * sw; P[I.hT] = 0.34 + 0.12 * k * kick;
    P[I.fLx] = -2.2 - 7.5 * k * kick; P[I.fLy] = 0.4 + 6.5 * max(0, -k) * kick; P[I.fLp] = 0.75 - 0.3 * k; P[I.fRx] = 2.2 + 7.5 * k2 * kick; P[I.fRy] = 0.4 + 6.5 * max(0, k2) * kick; P[I.fRp] = 0.75 + 0.3 * k2;
    P[I.grip] = 1; P[I.hs] = 4.5; P[I.sx] = -12.5 - 1.5 * sg * 5; P[I.sy] = -9 + 0.6 * k; P[I.sz] = 3; P[I.sa] = -PI / 2 - 0.34 - 1.6 * sg + 0.06 * k;   /* at his side and back, behind the near leg: the legs stay readable */ P[I.sb] = -0.1; P[I.sr] = 0.3;
    P[I.laS] = 1.05 + 0.1 * k2; P[I.laA] = 0.06; P[I.laE] = 2.0 + 0.12 * sin(t * 17);
  },
  hurt(h, t, P, m) {
    // the blow lands over two frames (head and chest thrown back, the off arm flung out, the sword arm knocked up and back, a half step back), then he gathers himself: by the end he is in the carry again
    const k = t < 0.035 ? ez(t / 0.035) : 1 - ez(min(1, (t - 0.035) / 0.25)), wv = sin(min(1, t / 0.3) * PI * 2.5) * (1 - min(1, t / 0.3)), o = oclr(); o.lean = -7 * k + 1.2 * wv; o.by = 3 * k; o.hpx = -1.5 * k; o.tw = -0.9 * k; o.f1x = -5 - 3.5 * k; o.f1l = h.onG ? 0 : 3; o.f2x = 5.5 + 1.5 * k; o.f2l = h.onG ? 2.2 * k : 4 + 4 * k; fromOld(P, o);
    P[I.yaw] = -0.5 - 0.3 * k; P[I.hB] = -0.34 * k - 0.02; P[I.hT] = 0.2 + 0.25 * k; P[I.cS] = 0.1 * k; P[I.grip] = 1; P[I.laS] = 0.12 - 0.75 * k; P[I.laA] = 0.16 + 0.95 * k; P[I.laE] = 0.4 + 0.25 * k;
    P[I.hs] = 4.5; P[I.sx] = -9 - 1.5 * k; P[I.sy] = -7.5 + 6 * k; P[I.sz] = 8.6; P[I.sa] = 3.58 - 0.7 * k + 0.08 * wv; P[I.sb] = -0.1 - 0.1 * k; P[I.sr] = 0.15;
  },
  dead(h, t, P, m) {
    // hit: thrown back a step (0-0.08) · the knees give (to 0.24), the sword slips from the hand · knees and the off hand on the ground, head hanging (to 0.44) · the arm gives, down on his chest (to 0.66), one small bounce
    const A = sst(0, 0.075, t), B = sst(0.09, 0.24, t), C = sst(0.2, 0.36, t), D = sst(0.44, 0.66, t), hd = sst(0.34, 0.46, t) * (1 - D), s2 = t - 0.64, bo = s2 > 0 ? exp(-s2 * 9) * abs(sin(s2 * 15)) : 0, tr = sin(t * 55) * hd,
      K = (p, a, b, c, d) => { let v = p + (a - p) * A; v += (b - v) * B; v += (c - v) * C; return v + (d - v) * D; };
    P[I.rx] = K(0, -2.5, -1, 4, 12.5); P[I.ry] = K(0, -1, -7, -12.3, -17.0) - 0.8 * hd + 1.1 * bo; P[I.pB] = K(0.02, -0.12, 0.2, 0.5, 0.56); P[I.sB] = K(0.03, -0.1, 0.15, 0.3, 0.48) + 0.05 * hd; P[I.cB] = K(0.03, -0.22, 0.25, 0.4, 0.5) + 0.06 * hd - 0.05 * bo;
    P[I.hB] = K(0, -0.35, 0.3, 0.5, 0.14) + 0.2 * hd;   /* the head comes to rest on the ground, not held up */ P[I.hT] = K(0.3, 0.3, 0.3, 0.4, 0.95); P[I.yaw] = K(-0.6, -0.8, -0.6, -0.5, -0.42); P[I.cT] = K(0.06, 0.1, 0, -0.1, -0.05);
    P[I.fLx] = K(-5, -9, -8, -8.5, -8.6); P[I.fRx] = K(5, 3, 4, -3.5, -7.6); P[I.fRy] = 3 * A * (1 - B) + 1.5 * D; P[I.fLp] = K(0, 0, 0.3, 0.9, 1.1); P[I.fRp] = K(0, 0.2, 0.2, 0.9, 1.1);
    P[I.laS] = K(0.1, -0.6, 0.2, 1.15, 2.55) + 0.02 * tr; P[I.laA] = K(0.16, 0.9, 0.5, 0.3, 0.5); P[I.laE] = K(0.4, 0.5, 0.9, 0.12, 0.6) + 0.25 * hd;
    P[I.raS] = K(0, -0.3, -0.3, 0.7, 0.45); P[I.raA] = K(0.3, 0.35, 0.35, 0.45, 0.75); P[I.raE] = K(0.3, 0.3, 0.3, 0.6, 1.0);
    P[I.hs] = 4.5; P[I.sx] = K(-9, -10, -9, -9, -9); P[I.sy] = K(-7.5, -4, -8, -8, -8); P[I.sz] = 8.6; P[I.sa] = K(3.58, 3.3, 3.6, 3.6, 3.6); P[I.sb] = -0.1; P[I.sr] = 0.15;
    if (t < 0.2) { P[I.grip] = 1; m.dk = null; }
    else { P[I.grip] = 0; let k = m.dk; if (!k) { k = m.dk = { x: m.hwx == null ? -18 : m.hwx, y: m.hwy == null ? 14 : m.hwy, z: m.hwz == null ? 9 : m.hwz, sa: m.sa, sb: m.sb }; if (cos(k.sb) < 0) { k.sa = PI - k.sa; k.sb -= PI; } k.sb = wrapPI(k.sb); }
      const s = t - 0.2, yr = 1.7, tl = sqrt(max(0, k.y - yr) / 330), q = s - tl, y = q < 0 ? k.y - 330 * s * s : yr + 2.4 * exp(-q * 13) * abs(sin(q * 21)), tg = PI + M.asin(clamp((y - 0.9) / SWL, -1, 1)), D4 = m.dsw || (m.dsw = [0, 0, 0, 0, 0]);
      D4[0] = k.x - 9 * sst(0, 0.34, s); D4[1] = y; D4[2] = lerp(k.z, 10.5, sst(0, 0.3, s)); D4[3] = k.sa + wrapPI(tg - k.sa) * sst(0, 0.12, s); D4[4] = k.sb * (1 - sst(0, 0.2, s)); m.dsOn = 1; }
  },
  atk(h, t, P, m) {
    const Mv = MV(h), A0 = Mv.act[0], A1 = Mv.act[1], w = ez(clamp(t / A0, 0, 1)), u = clamp((t - A0) / (A1 - A0), 0, 1), k = t < A0 ? 0 : 1 - (1 - u) ** 3, v = clamp((t - A1) / (Mv.d - A1), 0, 1), rec = ez(v), mm = 1 + 0.3 * m.wb, cb = Mv.ps || clamp(h.combo | 0, 1, 4), air = !h.onG,
      Bz = (b, a, c, s) => k > 0 ? a + (c + (s - c) * rec - a) * k : b + (a - b) * w, o = oclr(), HD = (dx, dy) => { o.hx = o.lean - 2 + dx; o.hy = -30 + o.by + dy; };
    P[I.trail] = t > A0 * 0.8 && t < A1 + 0.05 ? 1 : 0;
    if (cb === 1) { o.ang = mvAng(Mv, t); o.lean = Bz(0, 4, -2, 0) * mm; o.by = Bz(0, 6, -2, 0); o.f1x = Bz(-5, -9, -6, -5); o.f2x = Bz(5, 8, 9, 6); o.f1l = Bz(0, 0, 2.5, 0); o.hpx = Bz(0, -1, 2, 0); o.hdy = Bz(0, 2, -1, 0); o.tw = Bz(0, -1.2, 1.3, 0); HD(Bz(8, -6, 6, 5), Bz(6, 11, -9, -4)); fromOld(P, o); P[I.sb] = Bz(-0.24, -0.55, 0.3, -0.1); P[I.sr] = Bz(0.3, 0.9, 0.15, 0.3); P[I.sz] = Bz(4.5, 6, 3.5, 4.5); }
    else if (cb === 2) { o.ang = mvAng(Mv, t); o.lean = Bz(-1, -3, 8, 2) * mm; o.by = Bz(0, -1.5, 4, 0); o.f1x = Bz(-5, -6, -9, -6); o.f2x = Bz(5, 3, 11, 6); o.f2l = sin(k * PI) * 3.5; o.f1l = k * (1 - rec) * 1.5; o.hpx = Bz(0, -1, 2, 0); o.hdy = Bz(0, -1, 1.5, 0); o.tw = Bz(0, -1.3, 1.4, 0); HD(Bz(5, -2, 11, 8), Bz(-8, -12, 4, 2)); fromOld(P, o); P[I.sb] = Bz(-0.24, -0.6, 0.35, 0.05); P[I.sr] = Bz(0.3, 0.7, 0.1, 0.3); P[I.sz] = Bz(4.5, 5.5, 3, 4.5); }
    else if (cb === 3) { const sg = t < A0 ? -0.5 * w : TAU * (0.5 * u + 0.5 * ez(u)), set = ez(min(1, v * 3));   // a full turn with the blade level: the body leads, the blade is thrown round after it
      o.by = 3 + 1.5 * w * (1 - k); o.lean = 2; o.f1x = -7; o.f2x = 7 + 2 * k * (1 - rec); o.f1l = max(0, sin(sg)) * 2; o.f2l = max(0, -sin(sg)) * 2; o.ang = null; fromOld(P, o);
      const lead = t < A0 ? 0.9 * w : 0.9 - 1.5 * k + 0.6 * set; P[I.yaw] = -0.5 - sg; P[I.cT] = t < A0 ? 0.3 * w : -0.25 * (1 - set) * sin(u * PI); P[I.hT] = 0.34 + (t < A0 ? -0.5 * w : 0.3 * sin(u * PI));
      P[I.sb] = 0.5 + sg - lead + (v > 0 ? TAU * 0 : 0); P[I.sa] = 0.12 - 0.1 * sin(sg) + 0.35 * set * (1 - set) * 4 * 0 + lerp(0, 0.25, set); P[I.sr] = 1.45; const cb2 = cos(P[I.sb]), sb2 = sin(P[I.sb]); P[I.sx] = 1 + cb2 * 7; P[I.sy] = 1 - 1.5 * k * (1 - rec); P[I.sz] = 1.5 + sb2 * 6; P[I.trail] = t >= A0 && t < A1 + 0.04 ? 1 : 0;
      if (v > 0) { const e = ez(v); P[I.sa] = lerp(P[I.sa], 2.2, e * e); P[I.sb] = lerp(wrapPI(P[I.sb]), -0.24, e); P[I.sr] = lerp(1.45, 0.3, e); P[I.sx] = lerp(P[I.sx], 4.5, e); P[I.sz] = lerp(P[I.sz], 4.5, e); P[I.sy] = lerp(P[I.sy], -3.5, e); P[I.yaw] = -0.5 - TAU; } }
    else if (cb === 7) { const ld = h.onG ? 1 : 0, s2 = max(0, t - A0), bo = exp(-s2 * 14) * cos(s2 * 28), e = ez(min(1, t / 0.1));   // the plunge: knees drawn up, the point held out below him; on the ground the blade stands in it and he sinks over the hilt
      P[I.yaw] = -0.4; P[I.grip] = 2; P[I.sb] = 0; P[I.sr] = 0.2; P[I.sz] = 2;
      if (!ld) { P[I.ry] = 2 * e; P[I.pB] = 0.15 * e; P[I.cB] = 0.3 * e; P[I.hB] = 0.1 * e; P[I.fLx] = -6; P[I.fLy] = 9 * e; P[I.fLp] = 0.7; P[I.fRx] = 1; P[I.fRy] = 11 * e; P[I.fRp] = 0.5; P[I.sx] = lerp(10, 12, e); P[I.sy] = lerp(1, -4.5, e); P[I.sa] = lerp(0.3, -1.05, e); P[I.glow] = e; }
      else { P[I.rx] = 3; P[I.ry] = -8 + 4 * rec - 1.2 * bo; P[I.pB] = 0.3; P[I.sB] = 0.2; P[I.cB] = 0.3 + 0.04 * bo; P[I.hB] = -0.05; P[I.fLx] = -10; P[I.fLp] = 0.6; P[I.fRx] = 12; P[I.sx] = 11; P[I.sy] = -5; P[I.sz] = 0.5; P[I.sa] = -0.85 - 0.04 * bo; P[I.plant] = 1; P[I.glow] = 1 - rec; } P[I.trail] = !ld ? 1 : 0; }
    else { const s2 = max(0, t - A1), bo = v > 0 ? exp(-s2 * 13) * cos(s2 * 28) : 0; o.ang = mvAng(Mv, t) + 0.1 * bo; o.lean = Bz(0, -4, 9, 4) * mm; o.by = Bz(0, -6, 9, 3) + 1.5 * bo; o.f1x = Bz(-5, -5, -10, -7); o.f2x = Bz(5, 4, 12, 8); o.f1l = Bz(0, 4, 0, 0); o.f2l = Bz(0, 6, 0, 0); o.hpx = Bz(0, -1, 2, 1); o.hdy = Bz(0, -1, 3, 1); o.tw = Bz(0, -1.4, 1.8, 0.4); HD(Bz(5, -3, 9, 7), Bz(-8, -13, -1, -2)); fromOld(P, o); P[I.sb] = Bz(-0.24, -0.4, 0.12, 0.05); P[I.sr] = Bz(0.3, 0.5, 0.2, 0.3); }
    if (air && cb !== 7) { P[I.fLx] = -5; P[I.fLy] = 5 - 2 * k; P[I.fRx] = 5; P[I.fRy] = 8 - 5 * k; P[I.ry] = max(P[I.ry], -2); }
  },
  heavyHold(h, t, P, m) {
    // three-quarter, turned away from the target, the blade drawn back on the viewer's side: low past the rear hip at first, level at the first charge, up behind the shoulder at the second.
    // He sinks as it builds, each level lands with a jolt, and the blade shakes harder the longer he holds
    const cl = h.cl || 0, c2 = min(1, t / MOVES[0].h.auto), w = ez(min(1, t / 0.22));
    if (t < 0.04 || m.hcl == null) { m.hcl = cl; m.hct = -1; m.hfr = cl; m.hlv = cl; }
    if (m.hcl !== cl) { m.hfr = m.hlv; m.hcl = cl; m.hct = t; }
    const su = m.hct < 0 ? 1 : clamp((t - m.hct) / 0.16, 0, 1), lv = m.hlv = m.hfr + (cl - m.hfr) * EASE.back(su), jo = m.hct < 0 ? 0 : exp(-(t - m.hct) * 15) * sin(min(1, (t - m.hct) / 0.05) * PI * 0.5);
    const A = lv <= 1 ? HH[0] : HH[1], B = lv <= 1 ? HH[1] : HH[2], u = lv <= 1 ? lv : lv - 1; for (let j = 0; j < NCH; j++) P[j] = A[j] + (B[j] - A[j]) * u; P[I.grip] = 2;
    const br = sin(t * 4.3), tr = sin(t * 47) * (0.01 + 0.016 * cl + 0.026 * c2) + 0.018 * sin(t * 31 + 1) * c2 * c2;
    P[I.ry] = P[I.ry] * (0.55 + 0.45 * w) - 3.4 * c2 + 0.7 * br - 2.2 * jo; P[I.cB] += 0.05 * c2 + 0.025 * br + 0.05 * jo; P[I.pB] += 0.03 * c2; P[I.hB] += 0.04 * c2 - 0.03 * jo; P[I.rx] -= 0.6 * c2;
    P[I.sa] += tr + 0.02 * br + 0.13 * jo; P[I.sy] += 0.4 * br - 0.8 * jo - 0.5 * c2; P[I.sx] += 0.3 * sin(t * 39) * c2; P[I.cT] -= 0.04 * c2; P[I.glow] = min(1, t / 0.9);
  },
  heavySwing(h, t, P, m) {
    const C = MOVES[0].h, u = clamp(t / C.sw, 0, 1), e = 1 - (1 - u) ** 2.4, rc = ez(clamp((t - C.sw - 0.12) / 0.22, 0, 1)), s2 = t - C.sw - 0.02, bo = s2 > 0 ? exp(-s2 * 14) * cos(s2 * 28) : 0, o = oclr();
    o.ang = -3.53 + 4.48 * e + 0.1 * bo - 0.4 * rc * rc; o.lean = 5 + 5 * e - 5 * rc; o.by = 6 - 4 * sin(u * PI) * (1 - u) + 3 * e - 6 * rc + 1.5 * bo; o.f1x = -10 + 2 * rc; o.f2x = 9 + 4 * e - 3 * rc; o.f1l = 2 * e * (1 - rc); o.hpx = -1 + 3 * e - 2 * rc; o.hdy = 1 + e - rc; o.tw = -1.5 + 3.6 * e - 2.1 * rc;
    o.hx = o.lean - 2 - 7 + 17 * e - 3 * rc; o.hy = -30 + o.by + 9 - 10 * e - 18 * sin(e * PI) - 2 * rc; fromOld(P, o); P[I.sb] = lerp(-0.5, 0.22, e) - 0.2 * rc; P[I.sr] = lerp(0.8, 0.15, e) + 0.15 * rc; P[I.sz] = 6.5 - 3 * e + rc; P[I.trail] = t < C.sw + 0.05 ? 1 : 0; P[I.glow] = 1 - rc;
  },
  cast(h, t, P, m) {
    const u = ez(clamp(t / 0.14, 0, 1)), k = ez(clamp((t - 0.14) / 0.1, 0, 1)), rc = ez(clamp((t - 0.26) / 0.1, 0, 1)), o = oclr();
    o.lean = -3 * u * (1 - k) + 4 * k - 3 * rc; o.by = 1.5 * u - k; o.f1x = -6; o.f2x = 5 + 2 * k; o.tw = -u * (1 - k) + k * (1 - rc); o.ang = -2.5 - 0.35 * k; o.hx = o.lean + 2 - 3 * k; o.hy = -25; fromOld(P, o);
    P[I.grip] = 1; P[I.laS] = 0.2 - 0.7 * u * (1 - k) + 1.35 * k * (1 - rc * 0.7); P[I.laA] = 0.15 + 0.2 * u * (1 - k); P[I.laE] = 1.5 * (1 - k) + 0.12 + rc * 0.5; P[I.sz] = 5.5; P[I.sb] = -0.3;
  },
  burst(h, t, P, m) {
    const o = oclr();
    if (t >= 0.87 && t < 1.11) { const u = (t - 0.87) / 0.24, sg = TAU * 2 * u; o.by = 4; o.lean = 2; o.f1x = -7; o.f2x = 7; o.f1l = max(0, sin(sg)) * 2.5; o.f2l = max(0, -sin(sg)) * 2.5; o.ang = null; fromOld(P, o); P[I.yaw] = -0.5 - sg; P[I.sb] = 0.5 + sg - 0.5; P[I.sa] = 0.1; P[I.sr] = 1.45; P[I.sx] = 1 + cos(P[I.sb]) * 7; P[I.sy] = 0.5; P[I.sz] = 1.5 + sin(P[I.sb]) * 6; P[I.trail] = 1; }
    else { const k = ukf(UKW, t); o.ang = k[1] + (t < 0.34 ? sin(t * 70) * 0.012 : 0); o.hx = k[2]; o.hy = k[3]; o.lean = k[4]; o.by = k[5]; o.f1x = k[6]; o.f2x = k[7]; o.f1l = k[8]; o.f2l = k[9]; o.hdy = k[10]; o.tw = k[11]; fromOld(P, o); P[I.sb] = -0.15 + 0.25 * k[11]; P[I.sr] = 0.35; P[I.trail] = t > 0.6 && t < 1.7 ? 1 : 0; P[I.glow] = 1; }
  },
  dash(h, t, P, m) {
    // launch (he throws himself flat, the off arm punching forward), the line (long from the front hand to the trailing foot, the blade level behind him), the gather (legs come under him, chest lifts). In the air both legs trail like a dive
    const u = min(1, t / 0.2), s1 = sst(0, 0.28, u), en = sst(0.62, 1, u), k = s1 * (1 - en), air = h.onG ? 0 : 1, q = sin(time * 31) * k;
    P[I.yaw] = -0.5 - 0.12 * k; P[I.rx] = 1 + 2.5 * k; P[I.ry] = air ? -1 + 1.2 * k : -2.5 - 3.2 * k; P[I.pB] = 0.1 + 0.26 * k; P[I.sB] = 0.1 + 0.2 * k; P[I.cB] = 0.14 + 0.3 * k - 0.1 * en; P[I.hB] = -0.14 - 0.5 * k; P[I.hT] = 0.22; P[I.cT] = 0.22 * k; P[I.pT] = -0.08 * k;
    if (air) { P[I.fLx] = -6 - 8 * k; P[I.fLy] = 4.5 + 4.5 * k; P[I.fLp] = 0.5 + 0.6 * k; P[I.fRx] = 3 - 7 * k + 4 * en; P[I.fRy] = 6 + 1.5 * k + 1.5 * en; P[I.fRp] = 0.4 + 0.5 * k; }
    else { P[I.fLx] = -7 - 7.5 * k + 2 * en; P[I.fLy] = 0.4 + 2.2 * k; P[I.fLp] = 0.9 * k; P[I.fRx] = 6 + 6 * k - 2 * en; P[I.fRy] = 3.2 * k * (1 - s1 * 0.5); P[I.fRp] = -0.3 * k; }
    P[I.grip] = 1; P[I.hs] = 4.5; P[I.sx] = -10 - 2.5 * k; P[I.sy] = -6.5 + 3.2 * k; P[I.sz] = 8.6; P[I.sa] = 3.5 - 0.3 * k + 0.012 * q; P[I.sb] = -0.12; P[I.sr] = 0.15;
    P[I.laS] = 0.15 + 1.35 * k; P[I.laA] = 0.18; P[I.laE] = 0.45 - 0.25 * k;
  },
  virvel(h, t, P, m) {
    const V = VIRV, o = oclr();
    if (t < V.end) { const th = spinAng(t), w = ez(min(1, t / V.coil)), sp = t >= V.coil ? 1 : 0, sg = th + 2.7 * 1;   // sg: 0 at the coil's end... the body turns with the blade
      o.by = 3 + 3 * w * (1 - sp); o.lean = sp ? 2.5 : -3 * w; o.f1x = -7; o.f2x = 7; o.f1l = max(0, sin(th)) * 2.5; o.f2l = max(0, -sin(th)) * 2.5; o.ang = null; o.tw = 0; fromOld(P, o);
      P[I.sb] = th; P[I.yaw] = -0.5 - th * 0.999 - (sp ? 0.5 : 0.9 * w); P[I.sa] = 0.1 + 0.08 * sin(th * 2); P[I.sr] = 1.45; P[I.sx] = 1 + cos(th) * 7; P[I.sy] = 0.5; P[I.sz] = 1.5 + sin(th) * 6; P[I.trail] = sp; P[I.hT] = 0.34 + 0.3 * sp; }
    else { const s = t - V.end, e = ez(clamp(s / 0.16, 0, 1)), bo = exp(-s * 13) * cos(s * 24), thE = spinAng(V.end); o.by = 6 - 3 * e + bo; o.lean = 7 - 4 * e; o.f1x = -10 + e; o.f2x = 11 - 2 * e; o.hdy = 1; o.tw = 1 - e; o.hpx = 1; o.ang = -0.4 + 0.65 * (1 - exp(-s * 12)) + 0.1 * bo; o.hx = o.lean + 9; o.hy = -27 + o.by; fromOld(P, o);
      const y1 = P[I.yaw], y0 = -0.5 - thE * 0.999 - 0.5; P[I.yaw] = y1 + wrapPI(y0 - y1) * (1 - e); const b0 = wrapPI(thE), b1 = 0.15; P[I.sb] = b1 + (b0 - b1) * (1 - e); P[I.sr] = lerp(1.45, 0.5, e); P[I.sa] = lerp(0.1, P[I.sa], e); }
  },
  fall(h, t, P, m) {
    const up = clamp(-h.vy / 260, 0, 1), k = ez(clamp(h.vy / 170 + 0.15, 0, 1)), o = oclr(); o.lean = -2 * up + 6 * k; o.by = -2 * up + 2 * k; o.f1x = -4 - 5 * k; o.f1l = 7 + 4 * k; o.f2x = 4 - k; o.f2l = 11 - 6 * k; o.hdy = 2 * k - up; o.tw = -up + 2 * k; o.hpx = k; o.ang = -2.15 - 0.3 * up + 3.6 * k; o.hx = o.lean - 2 + 7 * k; o.hy = -40 + o.by + 9 * k; fromOld(P, o); P[I.sb] = 0.1 * k - 0.2 * up; P[I.sr] = 0.5; P[I.trail] = k > 0.02 ? 1 : 0; P[I.glow] = k;
  }
};
/* the heavy charge, one pose for each level (the feet stay where they are) */
const HH = [{ rx: -2, ry: -3, yaw: -0.62, pB: 0.1, pT: -0.1, cT: -0.3, cB: 0.2, hT: 0.36, hB: 0.02, fLx: -9, fRx: 8.5, sx: -6, sy: -6.5, sz: 9, sa: 3.3, sb: 0, sr: 0.2, grip: 2 },
  { rx: -2.5, ry: -4.5, yaw: -0.68, pB: 0.13, pT: -0.14, cT: -0.38, cB: 0.26, hT: 0.42, hB: 0.04, fLx: -9, fRx: 8.5, sx: -7, sy: -3.5, sz: 9, sa: 3.02, sb: 0, sr: 0.2, grip: 2 },
  { rx: -3, ry: -6, yaw: -0.74, pB: 0.16, pT: -0.18, cT: -0.46, cB: 0.3, hT: 0.5, hB: 0.06, fLx: -9, fRx: 8.5, sx: -8, sy: 3.5, sz: 8, sa: 2.55, sb: 0.1, sr: 0.25, grip: 2 }].map(o => mkPose(o));
const FRONT = mkPose({ yaw: -PI / 2, rx: 0, fLx: 0, fRx: 0, fLz: -1, fRz: 1, sx: 0, sy: -9, sz: 11.5, sa: -PI / 2 + 0.35, sb: PI / 2, sr: 0.2, pT: 0, sT: 0, cT: 0, hT: 0, pB: 0.02, sB: 0.03, cB: 0.03, hB: 0.05, ry: -1.2, grip: 2 });
const BLEND = { hang: 0.14, idle: 0.2, run: 0.16, jump: 0.1, flip: 0.05, roll: 0.025, hurt: 0.04, dead: 0.05, cast: 0.06, dash: 0.05 };

/* one foot of the run. u = 0 at landing; on the ground for the first 0.4 of the cycle, moving back under the body at the body's own speed (so it stands still on the ground), then swung forward */
const RUN_K = 0.0898, RUN_Y = -3.0;
function stride(u, A, P, ix, iy, ip) {
  if (u < 0.4) { const q = u * 2.5; P[ix] = A * (1 - 2 * q); P[iy] = q > 0.75 ? 1.2 * (q - 0.75) * (q - 0.75) * 16 : 0; P[ip] = q < 0.2 ? -0.35 * (1 - q * 5) : q > 0.6 ? 0.6 * (q - 0.6) * 2.5 : 0; }
  else { const w = (u - 0.4) / 0.6, w2 = w * w, w3 = w2 * w, v = 1 - w; P[ix] = A * (-(2 * w3 - 3 * w2 + 1) - 3 * (w3 - 2 * w2 + w) + (-2 * w3 + 3 * w2) - 3 * (w3 - w2)); P[iy] = 6.6 * sin(PI * w) * (1 - 0.25 * w) + 1.2 * v * v * v; P[ip] = 0.6 * v + 0.35 * sin(PI * w) - 0.35 * w; } }
/* is a move key down for this hero? (the run state alone also covers a few frames of leftover speed after a roll, a dash or a hit: those must not start the run) */
function moveHeld(h) { const km = h.km; if (!km || typeof keys === 'undefined' || !km.l || !km.r) return true; for (let i = 0; i < km.l.length; i++) if (keys[km.l[i]]) return true; for (let i = 0; i < km.r.length; i++) if (keys[km.r[i]]) return true; return abs(h.vx || 0) > 60 && h.ai ? true : false; }
/* which clip, and at what time */
function stateKey(h, m) {
  const st = h.st; m.ct = h.t || 0;
  if (st === 'idle' || st === 'run') { const hg = typeof GB !== 'undefined' && GB && GB.c && GB.c.hang; if (hg && typeof heroes !== 'undefined' && heroes[hg.i] === h) { m.ct = hg.t || 0; return 'hang'; }   /* hoisted in the giant's noose (GB.c.hang in js/boss.js) */ if (!h.onG) { if (h.flip > 0) { m.ct = 0.42 - h.flip; return 'flip'; } m.ct = clamp(h.vy / 480 + 0.5, 0, 1); return 'jump'; } if (st === 'run' && moveHeld(h)) { m.ct = (h.ph || 0) / TAU; return 'run'; } m.ct = time; return 'idle'; }
  if (st === 'atk') return 'atk' + (h.combo | 0);
  if (st === 'heavy') { if (h.rel != null && h.t >= h.rel) { m.ct = h.t - h.rel; return 'heavySwing'; } return 'heavyHold'; }
  if (st === 'skill') return h.skill === 'virvel' ? 'virvel' : h.skill === 'fall' ? 'fall' : 'idle';
  return DEF[st] ? st : 'idle';
}
function pickClip(h, key) {
  if (typeof win.W3D_PICK === 'function') { let n = null; try { n = win.W3D_PICK(h, key); } catch (e) { } if (n && CLIPS[n]) return CLIPS[n]; }
  const v = h.atkVar, d = h.atkDir; if (v != null && d != null && CLIPS[key + '_' + v + '_' + d]) return CLIPS[key + '_' + v + '_' + d]; if (d != null && CLIPS[key + '_' + d]) return CLIPS[key + '_' + d]; if (v != null && CLIPS[key + '_' + v]) return CLIPS[key + '_' + v]; return CLIPS[key] || null;
}
/* The end of a cut is never a statue. The clip player watches the blade the clip asks for: when it has been fast and stops, the blade (and whatever of the body
   was moving with it) carries on the way it was going for about 8 frames, 3 units at the point, and drifts most of the way back; the hips sink, chest and head give,
   and a slow breath runs on. A point that ended low skids on along the ground; a planted blade stays planted and he strains over the hilt. Display only. */
const SCH = [I.rx, I.ry, I.pB, I.sB, I.cB, I.pT, I.cT, I.hB, I.hT, I.sx, I.sy, I.sz, I.sa, I.sb], SMX = [2, 2, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 4, 4, 2, 0.24, 0.24], SN = SCH.length;
function settle(h, m, T, key, dtd, hot) {
  const S = m.S || (m.S = { p: new Float64Array(SN), c: new Float64Array(SN), v: new Float64Array(SN), d: new Float64Array(SN), o: new Float64Array(SN), k: '', sw: -1, on: 0, s: 0, f: 0, vs: 0, t0: 0, pl: 0, nw: 1, low: 0 });
  const sw = h.st === 'atk' ? h.sw : -1; if (S.k !== key || S.sw !== sw) { S.k = key; S.sw = sw; S.on = 0; S.f = 0; S.nw = 1; }
  if (!hot) { S.on = 0; S.f = 0; }
  if (dtd > 0 && !m.ret) {
    if (hot && !S.nw) { const c = S.c; for (let i = 0; i < SN; i++) { let d = T[SCH[i]] - S.p[i]; if (i >= 12) d = wrapPI(d); c[i] = d / dtd; }
      const sp = SWL * (abs(c[12]) + abs(c[13] * cos(T[I.sa]))) + sqrt(c[9] * c[9] + c[10] * c[10]);
      if (sp > 250) { const q = S.f ? 0.5 : 1; for (let i = 0; i < SN; i++) S.v[i] += (c[i] - S.v[i]) * q; S.vs += (sp - S.vs) * q; S.f = 1; S.on = 0; }
      else if (sp < 70 && S.f) { S.f = 0; S.on = 1; S.s = 0; S.t0 = m.ct; S.pl = T[I.plant] > 0.5 ? 1 : 0; const tau = min(0.05, 11 / max(1, S.vs)); S.lg = abs(S.v[9]) > 40 ? (S.v[9] < 0 ? -1 : 1) : 0; for (let i = 0; i < SN; i++) S.d[i] = clamp(S.v[i] * tau, -SMX[i], SMX[i]);
        S.low = !S.pl && h.onG && sin(T[I.sa]) < -0.25 ? (S.v[9] < 0 ? -1 : 1) : 0; } }
    for (let i = 0; i < SN; i++) S.p[i] = T[SCH[i]]; S.nw = 0; if (S.on) S.s += dtd; }
  const on = S.on && !m.ret, s = S.s, a = on ? (s < 0.13 ? 1 - (1 - s / 0.13) * (1 - s / 0.13) : 0.58 + 0.42 * exp(-(s - 0.13) / 0.22)) : 0, br = on ? sin(s * 4.2) * min(1, s / 0.25) * (S.pl ? 1.6 : 1) : 0, kk = min(1, dtd * (on ? 40 : 14)), O = S.o;
  for (let i = 0; i < SN; i++) { let tg = S.d[i] * a;
    if (i === 0) tg += (S.low * 1.2 + (S.lg || 0) * 1.6) * a; else if (i === 1) tg += -(S.pl ? 3 : 2.3) * a + 1.0 * br; else if (i === 4) tg += (S.pl ? 0.11 : 0.07) * a + 0.04 * br; else if (i === 7) tg += 0.07 * a - 0.04 * br;
    else if (i === 9) tg += S.low * 7 * a + (S.pl && on ? 1.2 * sin(s * 23) * exp(-s * 4) : 0); else if (i === 10) tg += 0.8 * br; else if (i === 12 && !S.pl) tg += 0.03 * br;
    O[i] += (tg - O[i]) * kk; T[SCH[i]] += O[i]; }
}
/* the return to the carry begins inside the attack state, at 60 % of the hold (10 frames at most after a light cut, 16 over a planted blade), unless the next cut is already asked for */
function holdRet(h, m, key) {
  const S = m.S; m.ret = 0; if (!S || !S.on || S.k !== key || S.sw !== (h.st === 'atk' ? h.sw : -1) || h.buf) return key; let end, lo;
  if (h.st === 'atk' && typeof MV === 'function') { const Mv = MV(h); if (!Mv || !Mv.act) return key; end = Mv.d; lo = Mv.plg ? Mv.act[0] - 0.01 : Mv.act[0] + 0.02; }
  else if (key === 'heavySwing') { const C = MOVES[0].h; end = C.rec[h.cl || 0]; lo = C.sw - 0.02; } else return key;
  if (S.t0 < lo || S.s < min(0.6 * (end - S.t0), S.pl ? 0.27 : 0.17)) return key;
  m.ret = 1; m.ct = time; return 'idle';
}
/* the pose for this frame: clip (registered or default), turn, cross-fade, blade weight. Returns the facing to draw with. */
function poseOf(h, m, dtd) {
  const T = m.T, P = m.P, st = h.st, free = st === 'idle' || st === 'run'; let F = h.face || 1;
  const wIn = h.wIn > 0 ? h.wIn / 0.5 : 0, formOn = h.wrath > 0; m.wb = formOn ? 1 - wIn : 0; m.wOut = h.wOut > 0 ? min(1, h.wOut / 0.9) : 0;
  const rawKey = stateKey(h, m), key = holdRet(h, m, rawKey), clip = pickClip(h, key); T.set(GUARD); m.dsOn = 0;
  if (clip) { let ct = m.ct; if (key === 'run') ct *= clip.dur || 1; else if (key === 'jump') ct *= clip.dur || 1; try { evalClip(clip, ct, T, h); if (clip.events && key === m.key) for (const e of clip.events) if (e.t > m.evT && e.t <= ct && e.fn) e.fn(h); } catch (e) { if (!clip._err) { clip._err = 1; console.error('w3d clip ' + key + ':', e); } } m.evT = key === m.key ? ct : -1; }
  else (key.startsWith('atk') ? DEF.atk : DEF[key] || DEF.idle)(h, m.ct, T, m);
  settle(h, m, T, rawKey, dtd, st === 'atk' || st === 'heavy' || st === 'skill' || st === 'burst');
  if (!free && !m.ret && st !== 'dead') { const b1 = sin(time * 2.9 + 1), b2 = sin(time * 6.7); const b3 = sin(time * 1.7 + 2); T[I.cB] += 0.09 * b1; T[I.sB] += 0.04 * b1; T[I.ry] += 1.8 * b1; T[I.hB] -= 0.07 * b1; T[I.sa] += 0.012 * b2 + 0.1 * b1; T[I.sy] += 1.6 * b1; T[I.cT] += 0.05 * b3; T[I.laE] += 0.08 * b1; T[I.sx] += 0.3 * b2 + 0.8 * b3; T[I.rx] += 1.0 * b3; T[I.pS] += 0.03 * b3; T[I.cS] -= 0.03 * b3; T[I.hT] += 0.06 * b3; }   // nothing is ever quite still: breath and a little weight in every hold
  if (free && h.onG) { const fwd = clamp(h.vx * h.face / 130, -1, 1); // landing squash, skid, a hard stop
    if (h.land > 0) { const u = h.land / 0.24, q = u > 0.7 ? (1 - u) / 0.3 : u / 0.7, sq = q * q * (3 - 2 * q); T[I.ry] -= 6.5 * sq; T[I.cB] += 0.2 * sq; T[I.sB] += 0.1 * sq; T[I.fLx] -= 3 * sq; T[I.fRx] += 3 * sq; T[I.sy] -= 2.5 * sq; T[I.sa] -= 0.3 * sq; T[I.hB] += 0.15 * sq; }
    const sk = max(h.skid > 0 ? ez(min(1, h.skid / 0.12)) : 0, fwd < -0.2 ? min(1, -fwd * 1.6) : 0); if (sk > 0) { T[I.cB] -= 0.3 * sk; T[I.sB] -= 0.1 * sk; T[I.ry] -= 2.5 * sk; T[I.fRx] = lerp(T[I.fRx], 9, sk); T[I.fRy] *= 1 - sk; T[I.fLx] = lerp(T[I.fLx], -3, sk); T[I.fLy] *= 1 - sk; T[I.rx] -= 1.5 * sk; } }
  // the turn: through the front, so the mirror flips where the figure is symmetrical
  if (m.pf && m.pf !== h.face && free && h.onG) m.turn = 0.16; m.pf = h.face; if (!free || !h.onG) m.turn = 0; else if (m.turn > 0) m.turn -= dtd;
  // cross-fade from the pose that was on screen when the clip changed
  if (m.fresh) { P.set(T); m.key = key; m.bt = 1; m.sa = T[I.sa]; m.sb = T[I.sb]; m.sav = m.sbv = 0; m.alt = 0; }
  else { if (key !== m.key) { m.Qp.set(P); m.Qp[I.sa] = m.sa; m.Qp[I.sb] = m.sb; m.bo = 0; m.key = key; m.bt = 0; m.dw0 = 1; m.alt = 0; m.top = 0; m.rnd = 0;
      if (h.onG) { const a = m.sa, d = wrapPI(T[I.sa] - a), lo = min(a, a + d), hi = max(a, a + d); if (abs(d) > 0.6 && -PI / 2 + ceil((lo + PI / 2) / TAU) * TAU <= hi) m.top = 1; }
      if (!m.top && abs(wrapPI(PI - T[I.sa] - m.sa)) + abs(wrapPI(T[I.sb] + PI - m.sb)) + 0.3 < abs(wrapPI(T[I.sa] - m.sa)) + abs(wrapPI(T[I.sb] - m.sb))) m.alt = 1;   /* the target is nearer when written the other way */   /* the short way would take the point down through the floor: turn it round level instead, on the viewer's side */
      m.bd = BLEND[key] || 0.09; if (m.top) { m.bd = max(m.bd, 0.23); m.bo = 1; } }
    if (m.bt < 1) { m.bt = min(1, m.bt + dtd / m.bd); const u = ez(m.bt), Qp = m.Qp, e1 = ez(min(1, m.bt * 1.7)), e2 = ez(max(0, m.bt * 1.7 - 0.7)), bo = m.bo, up = bo === 1 ? e1 : bo === 2 ? e2 : u, ua = bo === 1 ? e2 : bo === 2 ? e1 : u;   // into the run the hand drops back before the blade tips over; out of it the blade comes up before the hand comes forward
      const DW = m.dw || (m.dw = new Float64Array(NCH)); if (m.dw0) m.lsg = cos(Qp[I.sa]) > 0 ? 1 : -1;
      if (m.alt) { T[I.sa] = PI - T[I.sa]; T[I.sb] += PI; T[I.sr] += PI; }   // the same blade written the other way, so the fade turns it about the vertical
      for (let j = 0; j < NCH; j++) { let d = T[j] - Qp[j]; if (j === I.yaw || j === I.tilt || j === I.sb || j === I.sr || j === I.sa) { d = m.dw0 ? wrapPI(d) : d + TAU * round((DW[j] - d) / TAU); if (m.dw0 && (m.alt || m.rnd) && j === I.sb && abs(d) > 1 && cos(Qp[I.sa]) * sin(Qp[I.sb] + d / 2) < 0) d -= d > 0 ? TAU : -TAU; if (m.dw0 && m.top && j === I.sa) d -= d > 0 ? TAU : -TAU; DW[j] = d; } P[j] = Qp[j] + d * (j === I.sa ? ua : j === I.sx || j === I.sy || j === I.sz ? up : u); } m.dw0 = 0;   /* the way round is chosen once, when the fade begins, and kept: a moving target never flips it */
      P[I.grip] = u < 0.5 ? Qp[I.grip] : T[I.grip]; P[I.trail] = T[I.trail]; P[I.glow] = T[I.glow]; P[I.ext] = T[I.ext]; P[I.plant] = Qp[I.plant] + (T[I.plant] - Qp[I.plant]) * u;
      if ((m.alt || m.rnd) && abs(DW[I.sb]) > 1.5 && h.onG) P[I.sa] += (m.lsg || 1) * 0.9 * sin(PI * u) * min(1, (abs(DW[I.sb]) - 1.5) * 2); }   /* a blade turning round past the viewer is lifted on the way, so it never shrinks to a dot or hides behind him */
    else P.set(T);
    if (m.alt && m.bt >= 1) { m.alt = 0; m.sa = PI - m.sa; m.sav = -m.sav; m.sb -= PI; P[I.sa] = PI - P[I.sa]; P[I.sb] -= PI; P[I.sr] -= PI; } }
  // (applied to the pose on screen, after the cross-fade: at the half-way flip the figure is then truly in the front pose)
  if (m.turn > 0) { const u = 1 - m.turn / 0.16, u0 = u - dtd / 0.16, w = sin(u * PI); if (u < 0.5) F = -F;
    else if (u0 < 0.5) { const Qp = m.Qp; Qp.set(P); Qp[I.sx] = -P[I.sx]; Qp[I.sa] = PI - m.sa; Qp[I.sb] = -m.sb; Qp[I.sr] = -P[I.sr]; m.sa = Qp[I.sa]; m.sb = Qp[I.sb]; m.sav = -m.sav; m.sbv = -m.sbv; m.bt = 0; m.bd = 0.24; m.dw0 = 1; m.alt = abs(wrapPI(PI - 3.45 - Qp[I.sa])) < abs(wrapPI(3.45 - Qp[I.sa])) ? 1 : 0;   /* 3.45: the carry's blade angle (T may already be written the other way this frame) */ m.rnd = 1; m.top = 0; m.bo = 0; P[I.sx] = Qp[I.sx]; P[I.sa] = Qp[I.sa]; P[I.sb] = Qp[I.sb]; P[I.sr] = Qp[I.sr]; }   /* the mirror flips here: the sword is written over into the new facing where it is (now out in front of him, low) and is then swung round the outside to the carry */
    const k = w * w * (3 - 2 * w); for (let j = 0; j < NCH; j++) { if (j === I.sx || j === I.sy || j === I.sz || j === I.sa || j === I.sb || j === I.sr || j === I.hs || j === I.grip) continue; P[j] += (FRONT[j] - P[j]) * k; } }
  // blade weight: the angles chase their targets on a spring (stiff in a strike, loose when carried)
  { const hot = st === 'atk' || st === 'heavy' || st === 'skill' || st === 'burst' || st === 'roll' || m.turn > 0 || (free && !h.onG && h.flip > 0), om = hot ? 62 : 30, zt = hot ? 0.62 : 0.5; let n = max(1, ceil(dtd / 0.006)); const sd = dtd / n;
    if (dtd > 0) for (let q = 0; q < n; q++) { m.sav += (om * om * wrapPI(P[I.sa] - m.sa) - 2 * zt * om * m.sav) * sd; m.sa += m.sav * sd; m.sbv += (om * om * wrapPI(P[I.sb] - m.sb) - 2 * zt * om * m.sbv) * sd; m.sb += m.sbv * sd; }
    if (!(m.sa === m.sa && m.sb === m.sb && abs(m.sav) < 1e4 && abs(m.sbv) < 1e4)) { m.sa = P[I.sa]; m.sb = P[I.sb]; m.sav = m.sbv = 0; } }
  return F;
}

/* ───────────── cloth: the cape (a 5 x 7 sheet) and the crest tail (a chain), in world space ───────────── */
const RW = CLW * 2 - 1, RN = RW * CLR, PIN = new Float32Array(CLW * 3), TPIN = new Float32Array(3), COL = new Float32Array(40), CLV = 3.6, HEM = [1, 0.9, 1.06, 0.86, 1.02, 0.92, 1.05];
function toWorld(h, o, k) { o[k] = h.x + TX / S - GOX; o[k + 1] = h.y + TY / S - GOY; o[k + 2] = TZ / S; }
function collide(p, i, ax, ay, az, bx, by, bz, R) { const dx = bx - ax, dy = by - ay, dz = bz - az, l2 = dx * dx + dy * dy + dz * dz || 1; let t = ((p[i] - ax) * dx + (p[i + 1] - ay) * dy + (p[i + 2] - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = p[i] - ax - dx * t, qy = p[i + 1] - ay - dy * t, qz = p[i + 2] - az - dz * t, d = sqrt(qx * qx + qy * qy + qz * qz); if (d < R && d > 1e-4) { const k = (R - d) / d; p[i] += qx * k; p[i + 1] += qy * k; p[i + 2] += qz * k; } }
/* The cape is heavy cloth hung from the back of the collar. It lives in world space, so every start, stop, turn and fall of the body reaches it late and dies away
   (drag and gravity only: no made-up wind). It is kept behind the plane of his back (chest plane for the upper rows, pelvis plane below), off both legs, off the
   head and off the floor, so it can never wrap the hips; it flutters harder the faster the air passes it. */
function simCloth(h, m, dt, F) {
  const c = m.cl, cp = m.clp, tl = m.tl, tp = m.tlp, floorY = (h.onG ? h.y : (typeof GY === 'number' ? GY : h.y + 400)) - 0.4, air = !h.onG, rol = m.key === 'roll';   /* rolling, the collar goes under him: the cloth is not held below the collar then, and never pushed under the floor */
  if (!m.simOk) { for (let r = 0; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3; c[i] = cp[i] = PIN[j * 3] + COL[15] * r * 0.45; c[i + 1] = cp[i + 1] = min(floorY, PIN[j * 3 + 1] + r * CLV * 0.97); c[i + 2] = cp[i + 2] = PIN[j * 3 + 2] + COL[17] * r * 0.45; }
    for (let k = 0; k < TLN; k++) { const i = k * 3; tl[i] = tp[i] = TPIN[0] - F * k * 1.5; tl[i + 1] = tp[i + 1] = TPIN[1] + k * 1.2; tl[i + 2] = tp[i + 2] = TPIN[2]; } m.simOk = true; }
  const n = clamp(round(dt * 150), 0, 6); if (!n) { for (let j = 0; j < CLW; j++) { c[j * 3] = PIN[j * 3]; c[j * 3 + 1] = PIN[j * 3 + 1]; c[j * 3 + 2] = PIN[j * 3 + 2]; } tl[0] = TPIN[0]; tl[1] = TPIN[1]; tl[2] = TPIN[2]; return; }
  const sd = dt / n, s2 = sd * sd, g2 = (air ? 1500 : 600) * s2, sp = min(1, abs(h.vx || 0) / 130), ux = clamp(h.vx || 0, -260, 260) * 0.55 * sd, uy = air ? clamp(h.vy || 0, -500, 500) * 0.5 * sd : 0, lift = (min(260, abs(h.vx || 0)) * 3.5 + (h.st === 'heavy' && h.rel == null ? 520 * min(1, (h.t || 0) / 1.0) : 0)) * s2;   // the charge lifts the cape   // the air close behind him is dragged along: the cape streams at a slant, it does not lie flat
  /* how fast he is turning about the vertical (whirl, spinning cuts): then the cloth is let go of the back plane below the shoulders, so it trails and wraps instead of being swung round like a board */
  { const bx = COL[12], by = COL[13], bz = COL[14], sn = m.pbx != null ? sqrt((bx - m.pbx) * (bx - m.pbx) + (by - m.pby) * (by - m.pby) + (bz - m.pbz) * (bz - m.pbz)) / max(dt, 1e-3) : 0; m.pbx = bx; m.pby = by; m.pbz = bz; m.spin = (m.spin || 0) + (clamp(sn / 5, 0, 1) - (m.spin || 0)) * min(1, dt * 12); }
  const spin = m.spin || 0, tw = max(spin, air ? 0.8 : 0), pk = 1 - 0.45 * spin, dmp = 0.972 - 0.09 * spin, gq = g2 * (1 + 1.6 * spin);   // turning: thick air and heavy cloth, so it is dragged round close to him and never flung out straight
  for (let q = 0; q < n; q++) {
    for (let r = 1; r < CLR; r++) { const fl = r / (CLR - 1); for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, x = c[i], y = c[i + 1], z = c[i + 2], vx = x - cp[i], vy = y - cp[i + 1], vz = z - cp[i + 2];
        const v = min(260, sqrt(vx * vx + vy * vy) / sd), A = (34 + 2.2 * v) * (1 + 1.6 * tw) * fl * s2, ph = time * 9.5 - r * (1.05 + 0.5 * tw) + j * 0.55;
        c[i] = x + ux + (vx - ux) * dmp + cos(ph * 0.77) * 0.4 * A - F * 150 * fl * s2; c[i + 1] = y + uy + (vy - uy) * dmp + gq - lift * fl * (1 - (j - 3) * (j - 3) / 9) + sin(ph) * A * (1 - fl * 0.3); c[i + 2] = z + vz * (dmp - 0.02) + sin(ph * 0.53 + j * 1.3) * 0.45 * A; cp[i] = x; cp[i + 1] = y; cp[i + 2] = z; } }
    for (let k = 1; k < TLN; k++) { const i = k * 3, x = tl[i], y = tl[i + 1], z = tl[i + 2], ph = time * 9 - k; tl[i] = x + (x - tp[i]) * 0.94 + (sin(ph) * (20 + 60 * sp) - F * 30) * (k / TLN) * s2; tl[i + 1] = y + (y - tp[i + 1]) * 0.94 + g2 * 0.8; tl[i + 2] = z + (z - tp[i + 2]) * 0.9; tp[i] = x; tp[i + 1] = y; tp[i + 2] = z; }
    for (let it = 0; it < 3; it++) {
      for (let j = 0; j < CLW; j++) { c[j * 3] = PIN[j * 3]; c[j * 3 + 1] = PIN[j * 3 + 1]; c[j * 3 + 2] = PIN[j * 3 + 2]; }
      for (let r = 1; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, u = i - CLW * 3, L = r === CLR - 1 ? CLV * HEM[j] : CLV; const dx = c[i] - c[u], dy = c[i + 1] - c[u + 1], dz = c[i + 2] - c[u + 2]; const d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, k = (d - L) / d * (r === 1 ? 1 : 0.5); c[i] -= dx * k; c[i + 1] -= dy * k; c[i + 2] -= dz * k; if (r > 1) { c[u] += dx * k; c[u + 1] += dy * k; c[u + 2] += dz * k; } }
      for (let r = 1; r < CLR; r++) { const Lmx = 3.0 + r * 0.24, Lmn = 1.5; for (let j = 0; j < CLW - 1; j++) { const i = (r * CLW + j) * 3, u = i + 3; const dx = c[u] - c[i], dy = c[u + 1] - c[i + 1], dz = c[u + 2] - c[i + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, L = d > Lmx ? Lmx : d < Lmn ? Lmn : d; if (L !== d) { const k = (d - L) / d * 0.5; c[i] += dx * k; c[i + 1] += dy * k; c[i + 2] += dz * k; c[u] -= dx * k; c[u + 1] -= dy * k; c[u + 2] -= dz * k; } } }
      for (let r = 2; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, u = i - CLW * 6, L = CLV * (1.6 - 0.4 * tw); const dx = c[i] - c[u], dy = c[i + 1] - c[u + 1], dz = c[i + 2] - c[u + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (d < L) { const k = (d - L) / d * (r === 2 ? 0.5 : 0.25); c[i] -= dx * k; c[i + 1] -= dy * k; c[i + 2] -= dz * k; if (r > 2) { c[u] += dx * k; c[u + 1] += dy * k; c[u + 2] += dz * k; } } }   // no sharp kinks: a fold is always a soft one
      for (let r = 1; r < CLR; r++) { const up = r < 5, o = up ? 3 : 0, nb = up ? 12 : 15, dm = (up ? min(6.2, 2.6 + r) : 6.2 + (r - 4) * 0.8) * (r < 3 ? 1 : pk); for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3;
          collide(c, i, COL[0], COL[1], COL[2], COL[3], COL[4], COL[5], 6.6); collide(c, i, COL[9], COL[10], COL[11], COL[9], COL[10], COL[11], 6.0);
          collide(c, i, COL[30], COL[31], COL[32], COL[18], COL[19], COL[20], 4.3); collide(c, i, COL[18], COL[19], COL[20], COL[21], COL[22], COL[23], 3.3); collide(c, i, COL[33], COL[34], COL[35], COL[24], COL[25], COL[26], 4.3); collide(c, i, COL[24], COL[25], COL[26], COL[27], COL[28], COL[29], 3.3);
          const d = (c[i] - COL[o]) * COL[nb] + (c[i + 1] - COL[o + 1]) * COL[nb + 1] + (c[i + 2] - COL[o + 2]) * COL[nb + 2]; if (d < dm) { const k = dm - d; c[i] += COL[nb] * k; c[i + 1] += COL[nb + 1] * k; c[i + 2] += COL[nb + 2] * k; }
          if (c[i + 1] > floorY) { c[i + 1] = floorY; c[i] = cp[i] + (c[i] - cp[i]) * 0.5; } const top = PIN[j * 3 + 1] + r * (air ? -0.4 : 0.9 + 2.1 * spin); if (c[i + 1] < top && !rol) c[i + 1] = top < floorY ? top : floorY; } }   // on the ground it never stands up over the shoulders; falling, it may stream up
      for (let r = 1; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, u = i - CLW * 3, L = (r === CLR - 1 ? CLV * HEM[j] : CLV) * 1.05, dx = c[i] - c[u], dy = c[i + 1] - c[u + 1], dz = c[i + 2] - c[u + 2], d = sqrt(dx * dx + dy * dy + dz * dz); if (d > L) { const k = L / d; c[i] = c[u] + dx * k; c[i + 1] = c[u + 1] + dy * k; c[i + 2] = c[u + 2] + dz * k; } }   // cloth does not stretch: from the collar down, no row further from the one above than its length
      tl[0] = TPIN[0]; tl[1] = TPIN[1]; tl[2] = TPIN[2];
      for (let k = 1; k < TLN; k++) { const i = k * 3, u = i - 3; const dx = tl[i] - tl[u], dy = tl[i + 1] - tl[u + 1], dz = tl[i + 2] - tl[u + 2], d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, kk = (d - 2.3) / d; tl[i] -= dx * kk; tl[i + 1] -= dy * kk; tl[i + 2] -= dz * kk; collide(tl, i, COL[9], COL[10], COL[11], COL[9], COL[10], COL[11], 6.4); collide(tl, i, COL[0], COL[1], COL[2], COL[3], COL[4], COL[5], 5.6); if (tl[i + 1] > floorY) tl[i + 1] = floorY; } } }
  for (let i = 0; i < CLN * 3; i++) if (!(c[i] === c[i]) || abs(c[i] - (i % 3 === 0 ? h.x : i % 3 === 1 ? h.y : 0)) > 400) { m.simOk = false; break; }
}
/* drawn as a finer sheet: a column is added between every two, pushed in and out along the cloth's own normal, so the cape hangs in three soft pleats that
   deepen toward the hem and flatten where the cloth is pulled wide. Corner normals come from the pleated sheet: the folds are lit, not painted. */
const SNV = new Float32Array(CLN * 3), CNV = new Float32Array(RN * 3), CB = new Float32Array(RN * 3);
function drawCloth(h, m) {
  const c = m.cl, ox = (GOX - h.x) * S, oy = (GOY - h.y) * S;
  for (let r = 0; r < CLR; r++) for (let j = 0; j < CLW; j++) { const i = (r * CLW + j) * 3, l = (r * CLW + max(0, j - 1)) * 3, rt = (r * CLW + min(CLW - 1, j + 1)) * 3, u = (max(0, r - 1) * CLW + j) * 3, d = (min(CLR - 1, r + 1) * CLW + j) * 3;
    const ax = c[rt] - c[l], ay = c[rt + 1] - c[l + 1], az = c[rt + 2] - c[l + 2], bx = c[d] - c[u], by = c[d + 1] - c[u + 1], bz = c[d + 2] - c[u + 2]; const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, k = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); SNV[i] = nx * k; SNV[i + 1] = ny * k; SNV[i + 2] = nz * k; }
  for (let r = 0; r < CLR; r++) { const fl = r / (CLR - 1), a0 = 0.15 + 1.7 * fl, Lmx = 3.0 + r * 0.24; for (let jr = 0; jr < RW; jr++) { const j0 = jr >> 1, i = (r * CLW + j0) * 3, o = (r * RW + jr) * 3; let x = c[i], y = c[i + 1], z = c[i + 2];
      if (jr & 1) { const dx = c[i + 3] - x, dy = c[i + 4] - y, dz = c[i + 5] - z, d = sqrt(dx * dx + dy * dy + dz * dz), sl = clamp((Lmx - d) / (Lmx - 1.5), 0, 1), a = a0 * (0.3 + 0.7 * sl) * (j0 & 1 ? -0.5 : 0.5) * (1 + 0.2 * sin(time * 2.6 + r * 0.8 + j0 * 1.9));
        x += dx * 0.5 + (SNV[i] + SNV[i + 3]) * a; y += dy * 0.5 + (SNV[i + 1] + SNV[i + 4]) * a; z += dz * 0.5 + (SNV[i + 2] + SNV[i + 5]) * a; }
      CB[o] = x * S + ox; CB[o + 1] = y * S + oy; CB[o + 2] = z * S; } }
  for (let r = 0; r < CLR; r++) for (let j = 0; j < RW; j++) { const i = (r * RW + j) * 3, l = (r * RW + max(0, j - 1)) * 3, rt = (r * RW + min(RW - 1, j + 1)) * 3, u = (max(0, r - 1) * RW + j) * 3, d = (min(CLR - 1, r + 1) * RW + j) * 3;
    const ax = CB[rt] - CB[l], ay = CB[rt + 1] - CB[l + 1], az = CB[rt + 2] - CB[l + 2], bx = CB[d] - CB[u], by = CB[d + 1] - CB[u + 1], bz = CB[d + 2] - CB[u + 2]; const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, k = 1 / (sqrt(nx * nx + ny * ny + nz * nz) || 1); CNV[i] = nx * k; CNV[i + 1] = ny * k; CNV[i + 2] = nz * k; }
  // which way is "outside": the side away from the body. The sheet's own normal is flipped so its outer face is the one with the outer cloth colour.
  const mo = m.cf > 0 ? 6 : 7, mi = m.cf > 0 ? 7 : 6, ku = 4 / (RW - 1), kv = 8 / (CLR - 1);
  for (let r = 0; r < CLR - 1; r++) for (let j = 0; j < RW - 1; j++) { const a = (r * RW + j) * 3, b = a + 3, d = a + RW * 3, e = d + 3;
    for (let t = 0; t < 2; t++) { const p = a, q = t ? e : b, w = t ? d : e, rq = t ? r + 1 : r, jw = t ? j : j + 1;
      TU[0] = j * ku; TU[1] = r * kv; TU[2] = (j + 1) * ku; TU[3] = rq * kv; TU[4] = jw * ku; TU[5] = (r + 1) * kv; TN[0] = CNV[p]; TN[1] = CNV[p + 1]; TN[2] = CNV[p + 2]; TN[3] = CNV[q]; TN[4] = CNV[q + 1]; TN[5] = CNV[q + 2]; TN[6] = CNV[w]; TN[7] = CNV[w + 1]; TN[8] = CNV[w + 2];
      rTri(CB[p], CB[p + 1], CB[p + 2], CB[q], CB[q + 1], CB[q + 2], CB[w], CB[w + 1], CB[w + 2], mo, 1, mi); } }
}

/* ───────────── the figure: solve the skeleton from the pose, then lay every volume into the buffer ───────────── */
const BWV = [0, 0, 0, 0];
const ROLLJ = [jH, 8.2, jN, 5, jC, 7.2, jS, 6, jP, 6.2, jSR, 5.4, jSL, 5.4, jKR, 3.6, jKL, 3.6, jAR, ANK, jAL, ANK];
function figure(h, m, P, F, dtd) {
  const tilt = P[I.tilt]; setView(F, tilt, P[I.pvx], P[I.pvy]);
  // torso chain
  J[jP] = P[I.rx]; J[jP + 1] = HIP + P[I.ry]; J[jP + 2] = P[I.rz];
  rotBTS(Mp, P[I.pB], P[I.yaw] + P[I.pT], P[I.pS]); rotBTS(Mr, P[I.sB], P[I.sT], P[I.sS]); mmul(Msp, Mp, Mr); rotBTS(Mr, P[I.cB], P[I.cT], P[I.cS]); mmul(Mc, Msp, Mr); rotBTS(Mr, P[I.hB], P[I.hT], P[I.hS]); mmul(Mh, Mc, Mr);
  jset(jS, Mp, jP, 0, 2.0, 0); jset(jC, Msp, jS, 0, 4.4, 0); jset(jN, Mc, jC, 0.5, 9.0, 0); jset(jH, Mh, jN, 0.9, 4.7, 0);
  jset(jSR, Mc, jC, 0, 5.8, 7.8); jset(jSL, Mc, jC, 0, 5.8, -7.8); jset(jHR, Mp, jP, 0, -0.8, 4.3); jset(jHL, Mp, jP, 0, -0.8, -4.3);
  // legs
  J[jAR] = P[I.fRx]; J[jAR + 1] = ANK + max(0, P[I.fRy]); J[jAR + 2] = 5.6 + P[I.fRz]; J[jAL] = P[I.fLx]; J[jAL + 1] = ANK + max(0, P[I.fLy]); J[jAL + 2] = -5.6 + P[I.fLz];
  ik2(jHR, jAR, jKR, LT, LS, 1, 0.12, 0.3); ik2(jHL, jAL, jKL, LT, LS, 1, 0.12, -0.3);
  if (m.key === 'roll' && h.onG) { let lo = -1e9; for (let i = 0; i < ROLLJ.length; i += 2) { const j = ROLLJ[i], y = V10 * J[j] + V11 * J[j + 1] + VTY + ROLLJ[i + 1] * S; if (y > lo) lo = y; } { const hx = J[jH] + (J[jH] - J[jN]) * 1.1, hy = J[jH + 1] + (J[jH + 1] - J[jN + 1]) * 1.1, y = V10 * hx + V11 * hy + VTY + 2.5 * S; if (y > lo) lo = y; }   /* the horns too */ VTY -= lo - GOY * S; }   /* the rolling ball rests on the floor: its lowest point (joints with their radii) is put on the ground line */
  // sword frame
  let sa = m.sa, sb = m.sb; const sr = P[I.sr], grip = P[I.grip], dsw = m.dsOn && grip === 0 ? m.dsw : null; if (dsw) { sa = dsw[3]; sb = dsw[4]; }   /* dsw: the sword lies loose in the world (death) */
  if (h.onG && abs(wrapPI(tilt)) < 0.05) { const lim = (-1.2 - 10 * clamp(P[I.plant], 0, 1) - (J[jC + 1] + P[I.sy])) / (SWL + P[I.hs]); if (lim > -1 && lim < 0 && sin(sa) < lim) sa = atan2(lim, (cos(sa) >= 0 ? 1 : -1) * sqrt(1 - lim * lim)); }   // the point goes a hand into the ground, no deeper
  const ca = cos(sa), sn = sin(sa), cb = cos(sb), sbn = sin(sb), cr = cos(sr), srn = sin(sr);
  const dx = ca * cb, dy = sn, dz = ca * sbn, w0x = -sn * cb, w0y = ca, w0z = -sn * sbn, n0x = -sbn, n0y = 0, n0z = cb;
  J[jD] = dx; J[jD + 1] = dy; J[jD + 2] = dz; J[jW] = w0x * cr + n0x * srn; J[jW + 1] = w0y * cr + n0y * srn; J[jW + 2] = w0z * cr + n0z * srn; J[jNn] = n0x * cr - w0x * srn; J[jNn + 1] = n0y * cr - w0y * srn; J[jNn + 2] = n0z * cr - w0z * srn;
  // what the sword must stay out of: chest, belly, pelvis, head, both pauldrons, both thighs (as balls)
  { const S4 = (i, mx, b, x, y, z, r) => { SPH[i * 4] = J[b] + mx[0] * x + mx[1] * y + mx[2] * z; SPH[i * 4 + 1] = J[b + 1] + mx[3] * x + mx[4] * y + mx[5] * z; SPH[i * 4 + 2] = J[b + 2] + mx[6] * x + mx[7] * y + mx[8] * z; SPH[i * 4 + 3] = r; };
    S4(0, Mc, jC, 0.4, 3.4, 0, 7.4); S4(1, Msp, jS, 0, 2, 0, 5.5); S4(2, Mp, jP, 0, 0.3, 0, 6.1); S4(3, Mh, jH, 0, 0.3, 0, 5.4); S4(4, Mc, jSR, 0, 1.0, 0.8, 5.0); S4(5, Mc, jSL, 0, 1.0, -0.8, 5.0);
    SPH[24] = (J[jHR] + J[jKR]) * 0.5; SPH[25] = (J[jHR + 1] + J[jKR + 1]) * 0.5; SPH[26] = (J[jHR + 2] + J[jKR + 2]) * 0.5; SPH[27] = 4.2; SPH[28] = (J[jHL] + J[jKL]) * 0.5; SPH[29] = (J[jHL + 1] + J[jKL + 1]) * 0.5; SPH[30] = (J[jHL + 2] + J[jKL + 2]) * 0.5; SPH[31] = 4.2; }
  // sample points: grip (2), pommel, guard middle and both ends, ricasso (2), then the blade; the hilt keeps a clear gap, the blade may lie close
  const pen = (apply) => { let worst = 0, wdz = 0, cnt = 0; for (let q = 0; q < 20; q++) { let t = 3.6, u = 0, cl = 2.4; if (q === 0) u = 6; else if (q === 1) u = -6; else if (q === 3) t = -2.5; else if (q === 4) t = -6; else if (q === 5) t = -9.5; else if (q === 6) t = 7; else if (q === 7) t = 10.5; else if (q > 7) { t = 13 + (q - 8) * ((SWL - 14) / 11); cl = 1.5; }
      const px = J[jO] + dx * t + J[jW] * u, py = J[jO + 1] + dy * t + J[jW + 1] * u, pz = J[jO + 2] + dz * t + J[jW + 2] * u;
      for (let s = 0; s < 8; s++) { const ex = px - SPH[s * 4], ey = py - SPH[s * 4 + 1], ezz = pz - SPH[s * 4 + 2], R = SPH[s * 4 + 3] + (apply ? cl : -0.8), d2 = ex * ex + ey * ey + ezz * ezz; if (d2 >= R * R) continue; cnt++; const need = sqrt(R * R - ex * ex - ey * ey) - abs(ezz) + 0.05; if (need > worst) { worst = need; wdz = ezz >= -2 ? need : -need; } } }
    if (apply && worst > 0) J[jO + 2] += wdz; return cnt; };
  const fkArm = (sh, el, wr, sg, sw, ab, eb) => { const c1 = cos(ab), s1 = sin(ab) * sg; jset(el, Mc, sh, sin(sw) * c1 * UA, -cos(sw) * c1 * UA, s1 * UA); jset(wr, Mc, el, sin(sw + eb) * c1 * FA, -cos(sw + eb) * c1 * FA, s1 * FA * 0.6); };
  const RCH = UA + FA - 0.3; let lOn = false; m.gripE = 0; m.gripL = 0;
  const hs = grip >= 1 ? P[I.hs] : 0;   // one-handed carry: the hand holds lower on the grip, so less of it pokes out past the fist
  if (grip >= 1) { J[jO] = J[jC] + P[I.sx] + dx * hs; J[jO + 1] = J[jC + 1] + P[I.sy] + dy * hs; J[jO + 2] = J[jC + 2] + P[I.sz] + dz * hs;
    { const hx = J[jH] + Mh[0] * 1.2 + Mh[1] * 0.6, hy = J[jH + 1] + Mh[3] * 1.2 + Mh[4] * 0.6, ex = J[jO] - hx, ey = J[jO + 1] - hy, d = sqrt(ex * ex + ey * ey), R = 8.8; if (d < R) { const q = 1 - d / R, ux = ex + 3 * q, uy = ey - 1.5 * q, ul = R / (sqrt(ux * ux + uy * uy) || 1); J[jO] = hx + ux * ul; J[jO + 1] = hy + uy * ul; } }   // the hands never sit in front of the face: they are eased out to the rim of the head as seen from the side
    for (let it = 0; it < 4; it++) { if (!pen(true)) break; }
    for (let it = 0; it < 3; it++) {   // both hands must reach: the sword gives way toward the shoulder that cannot
      if (grip >= 2) { const ex = J[jO] - dx * LHO - J[jSL], ey = J[jO + 1] - dy * LHO - J[jSL + 1], ezz = J[jO + 2] - dz * LHO - J[jSL + 2], d = sqrt(ex * ex + ey * ey + ezz * ezz); if (d > RCH) { const k = min(d - RCH, 8) / d; J[jO] -= ex * k; J[jO + 1] -= ey * k; J[jO + 2] -= ezz * k; } }
      const ex = J[jO] - dx * hs - J[jSR], ey = J[jO + 1] - dy * hs - J[jSR + 1], ezz = J[jO + 2] - dz * hs - J[jSR + 2], d = sqrt(ex * ex + ey * ey + ezz * ezz); if (d > RCH) { const k = RCH / d; J[jO] = J[jSR] + ex * k + dx * hs; J[jO + 1] = J[jSR + 1] + ey * k + dy * hs; J[jO + 2] = J[jSR + 2] + ezz * k + dz * hs; } }
    J[jWR] = J[jO] - dx * hs; J[jWR + 1] = J[jO + 1] - dy * hs; J[jWR + 2] = J[jO + 2] - dz * hs; ik2(jSR, jWR, jER, UA, FA, -0.5, -0.8, 0.55);
    m.gripE = hypot(J[jWR] - J[jO] + dx * hs, J[jWR + 1] - J[jO + 1] + dy * hs, J[jWR + 2] - J[jO + 2] + dz * hs); }
  else if (grip < -0.5) { J[jO] = J[jC] + P[I.sx]; J[jO + 1] = J[jC + 1] + P[I.sy]; J[jO + 2] = J[jC + 2] + P[I.sz];   // carried in the far hand, behind the body; the near arm swings free
    const ex = J[jO] - J[jSL], ey = J[jO + 1] - J[jSL + 1], ezz = J[jO + 2] - J[jSL + 2], d = sqrt(ex * ex + ey * ey + ezz * ezz); if (d > RCH) { const k = RCH / d; J[jO] = J[jSL] + ex * k; J[jO + 1] = J[jSL + 1] + ey * k; J[jO + 2] = J[jSL + 2] + ezz * k; }
    J[jWL] = J[jO]; J[jWL + 1] = J[jO + 1]; J[jWL + 2] = J[jO + 2]; ik2(jSL, jWL, jEL, UA, FA, -0.5, -0.8, -0.55); lOn = true; fkArm(jSR, jER, jWR, 1, P[I.raS], P[I.raA], P[I.raE]); }
  else { fkArm(jSR, jER, jWR, 1, P[I.raS], P[I.raA], P[I.raE]); if (dsw) { J[jO] = dsw[0]; J[jO + 1] = dsw[1]; J[jO + 2] = dsw[2]; } else { J[jO] = J[jWR]; J[jO + 1] = J[jWR + 1]; J[jO + 2] = J[jWR + 2]; } }
  if (grip >= 1) { m.hwx = J[jO]; m.hwy = J[jO + 1]; m.hwz = J[jO + 2]; }
  m.swHit = grip < -0.5 || dsw ? 0 : pen(false);
  if (grip >= 2) { const lx = J[jO] - dx * LHO, ly = J[jO + 1] - dy * LHO, lz = J[jO + 2] - dz * LHO, ex = lx - J[jSL], ey = ly - J[jSL + 1], ezz = lz - J[jSL + 2]; lOn = ex * ex + ey * ey + ezz * ezz < (RCH + 0.25) * (RCH + 0.25);
    if (lOn) { J[jWL] = lx; J[jWL + 1] = ly; J[jWL + 2] = lz; ik2(jSL, jWL, jEL, UA, FA, -0.5, -0.8, -0.55); m.gripE = max(m.gripE, hypot(J[jWL] - lx, J[jWL + 1] - ly, J[jWL + 2] - lz)); } else m.gripL = 1; }
  if (!lOn) fkArm(jSL, jEL, jWL, -1, P[I.laS], P[I.laA], P[I.laE]);

  // ── body: dark mail underneath (round), plate on top (faceted) ──
  loft(Mp, jP, 0, 0, 0, R_PELV, 8, 2, 2); loft(Mp, jP, 0, 0, 0, R_BELT, 8, 5, 3);
  pbox(Mp, jP, 4.0, -0.6, 0, 0.6, 2.3, 2.2, 1.0, 1.25, 2);                                         // fauld plate
  // tassets: two overlapping plates a side, hinged at the belt, riding the thighs with a little lag; the loin cloth sways between them
  { const tg = (kn, hp) => { const lx = (J[kn] - J[hp]) * Mp[0] + (J[kn + 1] - J[hp + 1]) * Mp[3] + (J[kn + 2] - J[hp + 2]) * Mp[6], ly = (J[kn] - J[hp]) * Mp[1] + (J[kn + 1] - J[hp + 1]) * Mp[4] + (J[kn + 2] - J[hp + 2]) * Mp[7]; return clamp(atan2(lx, -ly), -0.2, 1.5) * 0.8 + 0.12; };
    const t1 = tg(jKR, jHR), t2 = tg(jKL, jHL), om = 34, zt = 0.35, n = dtd > 0 ? max(1, ceil(dtd / 0.008)) : 0, sd = n ? dtd / n : 0, rt = h.st === 'dead' ? lerp(max(t1, t2) * 0.7, -1.05, sst(0.4, 0.62, h.t || 0)) : max(t1, t2) * 0.7 - clamp(h.vx * F / 300, -0.5, 0.5);
    for (let q = 0; q < n; q++) { m.tasv += (om * om * (t1 - m.tas) - 2 * zt * om * m.tasv) * sd; m.tas += m.tasv * sd; m.tas2v += (om * om * (t2 - m.tas2) - 2 * zt * om * m.tas2v) * sd; m.tas2 += m.tas2v * sd; m.ragv += (18 * 18 * (rt - m.rag) - 2 * 0.25 * 18 * m.ragv) * sd; m.rag += m.ragv * sd; }
    if (m.fresh || !(m.tas === m.tas && m.tas2 === m.tas2 && m.rag === m.rag)) { m.tas = t1; m.tas2 = t2; m.rag = rt; m.tasv = m.tas2v = m.ragv = 0; }
    for (let sgn = 1; sgn >= -1; sgn -= 2) { const a = sgn > 0 ? m.tas : m.tas2; rotBTS(Mr, -a, 0, 0); mmul(Mt, Mp, Mr); jset(jT, Mp, jP, 2.5, 1.5, sgn * 4.2); pbox(Mt, jT, 1.2, -2.0, 0, 0.55, 2.2, 3.3, 0.9, 0.85, 1); rotBTS(Mr, -a * 1.25, 0, 0); mmul(Mt, Mp, Mr); pbox(Mt, jT, 1.6, -5.0, 0, 0.5, 1.9, 2.7, 1.0, 1.08, 19); pbox(Mt, jT, 1.8, -6.8, 0, 0.55, 0.4, 2.8, 1, 1, 8);
      rotBTS(Mr, -a * 0.5, 0, sgn * 0.22); mmul(Mt, Mp, Mr); jset(jT, Mp, jP, 0.2, 1.5, sgn * 5.6); pbox(Mt, jT, 0, -2.4, sgn * 0.5, 2.6, 2.6, 0.55, 0.85, 0.9, 2); }   // hip plate
    rotBTS(Mr, -m.rag, 0, 0); mmul(Mt, Mp, Mr); jset(jT, Mp, jP, 5.0, 1.5, 0.2); jset(jU, Mt, jT, 0.3, -5.6, 0); cseg(jT, jU, 2.1, 2.6, 6); rotBTS(Mr, -m.rag * 1.5 - m.ragv * 0.02, 0, 0); mmul(Mt, Mp, Mr); jset(jT, Mt, jU, 0.2, -6.0, 0); cseg(jU, jT, 2.6, 1.3, 6); }
  loft(Msp, jS, 0, 0, 0, R_BELLY, 8, 4, 0);
  { const yb = [0.2, 1.6, 3.0]; for (let q = 0; q < 3; q++) pbox(Msp, jS, 3.0 - q * 0.12, yb[q], 0, 0.5, 0.95, 3.3 + q * 0.25, 1.0, 1.06, 2); }                 // plackart lames
  loft(Mc, jC, 0, 0, 0, R_CHEST, 10, 1, 3); loft(Mc, jC, 0, 0, 0, R_GORG, 8, 3, 2);
  cell(Mc, jC, 7.5, 4.7, 0, 1.3, 2.7, 2.7, 8); cell(Mc, jC, 8.5, 4.7, 0, 0.9, 1.3, 1.3, 15); cell(Mc, jC, 7.4, 1.2, 0, 0.9, 2.4, 0.8, 8); for (let sgn = 1; sgn >= -1; sgn -= 2) { cell(Mc, jC, 3.4, 2.4, sgn * 6.6, 2.3, 1.9, 1.0, 8); cell(Mc, jC, 3.4, 2.4, sgn * 7.3, 1.1, 0.95, 0.7, 15); }   // the same disc, smaller, on either flank: the motif reads from the side too                 // the one motif: a brass sun-disc with a red stone on the breast, a keel bar below it
  // neck and helm: a pointed visor with a keel, a glowing eye slit either side of it, a brow rim, a comb, two swept horns
  cseg(jN, jH, 2.4, 2.5, 4);
  loft(Mh, jH, 0, 0, 0, R_HELM, 10, M_HELM, 3, F_HELM);
  for (let sgn = 1; sgn >= -1; sgn -= 2) cell(Mh, jH, 5.25, -0.2, sgn * 1.9, 1.0, 0.95, 1.35, 14);                 // the eyes, burning in the dark of the slit
  { rotBTS(Mr, -0.3, 0, 0); mmul(Mt, Mh, Mr); pbox(Mt, jH, -2.2, 5.9, 0, 4.4, 0.9, 0.6, 0.75, 0.6, 3); pbox(Mt, jH, -2.6, 7.5, 0, 4.2, 1.2, 0.42, 0.7, 0.5, 18); }
  for (let sgn = 1; sgn >= -1; sgn -= 2) { jset(jT, Mh, jH, 0.6, 2.6, sgn * 4.6); jset(jU, Mh, jH, -1.6, 4.6, sgn * 7.6); cseg(jT, jU, 1.9, 1.6, 9); jset(jT, Mh, jH, -4.6, 8.2, sgn * 8.8); UO = 4.2; cseg(jU, jT, 1.6, 1.0, 9); jset(jU, Mh, jH, -8.4, 12.4, sgn * 7.6); UO = 9.2; cseg(jT, jU, 1.0, 0.12, 9); UO = 0; }
  // pauldrons in three rimmed lames, arms, gauntlets
  for (let sgn = 1; sgn >= -1; sgn -= 2) { const sh = sgn > 0 ? jSR : jSL, el = sgn > 0 ? jER : jEL, wr = sgn > 0 ? jWR : jWL;
    const ux = (J[el] - J[sh]) / UA, uy = (J[el + 1] - J[sh + 1]) / UA, uz = (J[el + 2] - J[sh + 2]) / UA, fx = (J[wr] - J[el]) / FA, fy = (J[wr + 1] - J[el + 1]) / FA, fz = (J[wr + 2] - J[el + 2]) / FA;
    rotBTS(Mr, 0, 0, sgn * 0.3); mmul(Mt, Mc, Mr); loft(Mt, sh, -0.6, -1.7, sgn * 2.4, R_PAUL, 8, M_PAUL, 3);
    if (m.wb > 0.05) { const l = 5 * m.wb; jset(jT, Mt, sh, 0, 3.6, sgn * 1.0); jset(jU, Mt, sh, -1.0, 4.2 + l, sgn * (1.6 + l * 0.4)); cseg(jT, jU, 1.1, 0.1, 3); jset(jT, Mt, sh, 2.2, 2.6, sgn * 2.2); jset(jU, Mt, sh, 2.8, 3.0 + l * 0.7, sgn * (3.0 + l * 0.6)); cseg(jT, jU, 0.9, 0.1, 3); }
    cseg(sh, el, 2.5, 2.2, 4);
    prism(J[sh] + ux * 3.2, J[sh + 1] + uy * 3.2, J[sh + 2] + uz * 3.2, J[el] - ux * 1.0, J[el + 1] - uy * 1.0, J[el + 2] - uz * 1.0, 3.3, -1, 2.9, 0, 0, sgn, 0.3, 6, 2);       // rerebrace
    { let kx = ux - fx, ky = uy - fy, kz = uz - fz; const l = sqrt(kx * kx + ky * ky + kz * kz) || 1; kx /= l; ky /= l; kz /= l; prism(J[el] - ux * 1.5 + kx * 0.5, J[el + 1] - uy * 1.5 + ky * 0.5, J[el + 2] - uz * 1.5 + kz * 0.5, J[el] + fx * 1.5 + kx * 0.5, J[el + 1] + fy * 1.5 + ky * 0.5, J[el + 2] + fz * 1.5 + kz * 0.5, 1.6, 3.2, 1.6, kx, ky, kz, 0.3, 6, 3); }   // elbow cop
    prism(J[el] + fx * 1.2, J[el + 1] + fy * 1.2, J[el + 2] + fz * 1.2, J[wr] - fx * 3.6, J[wr + 1] - fy * 3.6, J[wr + 2] - fz * 3.6, 3.05, -1, 2.5, 0, 0, sgn, 0.35, 6, 19);     // vambrace
    prism(J[wr] - fx * 4.6, J[wr + 1] - fy * 4.6, J[wr + 2] - fz * 4.6, J[wr] - fx * 2.6, J[wr + 1] - fy * 2.6, J[wr + 2] - fz * 2.6, 3.3, -1, 2.6, 0, 0, sgn, 0.3, 6, 3);       // cuff, flared, set back so it never hides the fist
    const onG = sgn > 0 ? grip >= 1 : lOn;
    if (onG) { prism(J[wr] - dx * 2.3, J[wr + 1] - dy * 2.3, J[wr + 2] - dz * 2.3, J[wr] + dx * 2.3, J[wr + 1] + dy * 2.3, J[wr + 2] + dz * 2.3, 2.6, 2.9, 2.6, -fx, -fy, -fz, 0.2, 6, 20); csegp(J[wr] - fx * 2.8, J[wr + 1] - fy * 2.8, J[wr + 2] - fz * 2.8, J[wr] - fx * 0.6, J[wr + 1] - fy * 0.6, J[wr + 2] - fz * 0.6, 1.9, 2.2, 20);   // the fist closed round the grip
      for (let q = 0; q < 4; q++) { const o2 = (q - 1.5) * 1.2, px = J[wr] + dx * o2, py = J[wr + 1] + dy * o2, pz = J[wr + 2] + dz * o2 + 3.4; csegp(px - fx * 0.9, py - fy * 0.9, pz - fz * 0.9, px + fx * 1.9, py + fy * 1.9, pz + fz * 1.9 - 0.5, 0.52, 0.46, 3); } }   // four finger lames lying across the front of the grip
    else { prism(J[wr] - fx * 0.9, J[wr + 1] - fy * 0.9, J[wr + 2] - fz * 0.9, J[wr] + fx * 2.3, J[wr + 1] + fy * 2.3, J[wr + 2] + fz * 2.3, 2.35, 2.7, 1.9, 0, 0, sgn, 0.2, 6, 20); } }
  // legs: thigh in mail with a cuisse, a pointed knee cop, a ridged greave, sabaton
  for (let sgn = 1; sgn >= -1; sgn -= 2) { const hp = sgn > 0 ? jHR : jHL, kn = sgn > 0 ? jKR : jKL, an = sgn > 0 ? jAR : jAL, tp = sgn > 0 ? P[I.fRp] : P[I.fLp];
    cseg(hp, kn, 3.3, 2.5, 4); cseg(kn, an, 2.5, 1.9, 4);
    const tx = (J[kn] - J[hp]) / LT, ty = (J[kn + 1] - J[hp + 1]) / LT, tz = (J[kn + 2] - J[hp + 2]) / LT, sx2 = (J[an] - J[kn]) / LS, sy2 = (J[an + 1] - J[kn + 1]) / LS, sz2 = (J[an + 2] - J[kn + 2]) / LS;
    let kx = tx - sx2, ky = ty - sy2, kz = tz - sz2; { const l = sqrt(kx * kx + ky * ky + kz * kz); if (l < 0.08) { kx = 1; ky = 0; kz = 0; } else { kx /= l; ky /= l; kz /= l; } }   // the knee points out of the bend
    prism(J[hp] + tx * 3.4 + kx * 0.5, J[hp + 1] + ty * 3.4 + ky * 0.5, J[hp + 2] + tz * 3.4 + kz * 0.5, J[kn] - tx * 1.6 + kx * 0.4, J[kn + 1] - ty * 1.6 + ky * 0.4, J[kn + 2] - tz * 1.6 + kz * 0.4, 4.7, -1, 3.7, kx, ky, kz, 0.5, 6, 1);     // cuisse
    prism(J[kn] - tx * 1.9 + kx * 0.9, J[kn + 1] - ty * 1.9 + ky * 0.9, J[kn + 2] - tz * 1.9 + kz * 0.9, J[kn] + sx2 * 1.9 + kx * 0.9, J[kn + 1] + sy2 * 1.9 + ky * 0.9, J[kn + 2] + sz2 * 1.9 + kz * 0.9, 1.8, 3.4, 1.8, kx, ky, kz, 0.5, 6, 3);   // knee cop
    prism(J[kn] + sx2 * 1.5 + kx * 0.2, J[kn + 1] + sy2 * 1.5 + ky * 0.2, J[kn + 2] + sz2 * 1.5 + kz * 0.2, J[an] - sx2 * 0.9, J[an + 1] - sy2 * 0.9, J[an + 2] - sz2 * 0.9, 3.8, -1, 2.7, kx, ky, kz, 0.35, 6, 2);                              // greave with a ridge
    const fyw = sgn * 0.3 - P[I.yaw] * 0.3 - 0.12, cp2 = cos(tp), fdx = cos(fyw) * cp2, fdy = -sin(tp), fdz = sin(fyw) * cp2, ax = J[an], ay = J[an + 1] - 0.55, az = J[an + 2];
    csegp(ax - fdx * 2.3, ay - 1.5, az - fdz * 2.3, ax - fdx * 1.1, ay - 1.5, az - fdz * 1.1, 1.15, 1.15, 4); csegp(ax - fdx * 0.2, ay - 1.9, az - fdz * 0.2, ax + fdx * 4.6, ay - 2.0, az + fdz * 4.6, 0.75, 0.6, 4);   // heel block and sole, dark
    prism(ax - fdx * 2.4, ay - fdy * 2.4 - 0.1, az - fdz * 2.4, ax + fdx * 3.4, ay + fdy * 3.4 - 0.35, az + fdz * 3.4, 2.3, -1, 1.95, 0, 1, 0, 0.3, 6, 1);
    prism(ax + fdx * 3.4, ay + fdy * 3.4 - 0.35, az + fdz * 3.4, ax + fdx * 6.4, ay + fdy * 6.4 - 0.95, az + fdz * 6.4, 1.95, -1, 0.45, 0, 1, 0, 0.3, 6, 3);
    prism(J[an] - sx2 * 1.8, J[an + 1] - sy2 * 1.8, J[an + 2] - sz2 * 1.8, J[an] + sx2 * 0.9, J[an + 1] + sy2 * 0.9, J[an + 2] + sz2 * 0.9, 2.6, 2.95, 2.35, kx, ky, kz, 0.3, 6, 19); }

  // ── cloth ── pins on the upper back, the collision shapes, then the sheet and the crest tail
  for (let j = 0; j < CLW; j++) { const ph = (j - 3) * 0.42, lx = -1.3 - 5.3 * cos(ph), ly = 7.5 - abs(j - 3) * 0.3, lz = 9.8 * sin(ph); tv(J[jC] + Mc[0] * lx + Mc[1] * ly + Mc[2] * lz, J[jC + 1] + Mc[3] * lx + Mc[4] * ly + Mc[5] * lz, J[jC + 2] + Mc[6] * lx + Mc[7] * ly + Mc[8] * lz); toWorld(h, PIN, j * 3); }
  tv(J[jH] + Mh[0] * -5.4 + Mh[1] * 6.6, J[jH + 1] + Mh[3] * -5.4 + Mh[4] * 6.6, J[jH + 2] + Mh[6] * -5.4 + Mh[7] * 6.6); toWorld(h, TPIN, 0);
  tv(J[jP], J[jP + 1], J[jP + 2]); toWorld(h, COL, 0); tv(J[jC] + Mc[1] * 5, J[jC + 1] + Mc[4] * 5, J[jC + 2] + Mc[7] * 5); toWorld(h, COL, 3); tv((J[jKR] + J[jKL]) / 2, (J[jKR + 1] + J[jKL + 1]) / 2, (J[jKR + 2] + J[jKL + 2]) / 2); toWorld(h, COL, 6); tv(J[jH], J[jH + 1], J[jH + 2]); toWorld(h, COL, 9);
  { tv(J[jC], J[jC + 1], J[jC + 2]); const a = TX, b = TY, cz = TZ; tv(J[jC] - Mc[0], J[jC + 1] - Mc[3], J[jC + 2] - Mc[6]); COL[12] = (TX - a) / S; COL[13] = (TY - b) / S; COL[14] = (TZ - cz) / S; tv(J[jP], J[jP + 1], J[jP + 2]); const a2 = TX, b2 = TY, c2 = TZ; tv(J[jP] - Mp[0], J[jP + 1] - Mp[3], J[jP + 2] - Mp[6]); COL[15] = (TX - a2) / S; COL[16] = (TY - b2) / S; COL[17] = (TZ - c2) / S; }   // which way his back faces, in the world (chest, pelvis)
  tv(J[jKR], J[jKR + 1], J[jKR + 2]); toWorld(h, COL, 18); tv(J[jAR], J[jAR + 1], J[jAR + 2]); toWorld(h, COL, 21); tv(J[jKL], J[jKL + 1], J[jKL + 2]); toWorld(h, COL, 24); tv(J[jAL], J[jAL + 1], J[jAL + 2]); toWorld(h, COL, 27); tv(J[jHR], J[jHR + 1], J[jHR + 2]); toWorld(h, COL, 30); tv(J[jHL], J[jHL + 1], J[jHL + 2]); toWorld(h, COL, 33);
  m.cf = F; // seen from the viewer, the cape's outer face is the one whose normal points away from the body
  simCloth(h, m, dtd, F); if (!m.simOk) simCloth(h, m, 0, F);
  drawCloth(h, m);
  { const tl = m.tl, ox = (GOX - h.x) * S, oy = (GOY - h.y) * S; for (let k = 0; k < TLN - 1; k++) { const i = k * 3, r0 = 2.0 - k * 0.3, r1 = 2.0 - (k + 1) * 0.3; UO = k * 2.3; rSeg(tl[i] * S + ox, tl[i + 1] * S + oy, tl[i + 2] * S, r0 * S, tl[i + 3] * S + ox, tl[i + 4] * S + oy, tl[i + 5] * S, r1 * S, 18); } UO = 0; }

  // ── the greatsword ── wrapped grip, pommel, bar guard with a stone, heavy ricasso, lugs, a broad blade with a fuller and honed edges
  if (h.onG && abs(wrapPI(tilt)) < 0.05) CLIPB = min(CLIPB, GOY * S + round(0.5 * S));
  // hilt: a long two-hand grip in warm leather (the spiral wrap comes from the shading pass), a solid faceted pommel, a block and two sculpted arms for the guard, the stone in a brass mount
  csegp(J[jO] - dx * 9.3, J[jO + 1] - dy * 9.3, J[jO + 2] - dz * 9.3, J[jO] + dx * 2.9, J[jO + 1] + dy * 2.9, J[jO + 2] + dz * 2.9, 1.0, 1.0, 16);
  { const wx = J[jW], wy = J[jW + 1], wz = J[jW + 2], nx = J[jNn], ny = J[jNn + 1], nz = J[jNn + 2], ox = J[jO], oy = J[jO + 1], oz = J[jO + 2];
    prism(ox - dx * 12.2, oy - dy * 12.2, oz - dz * 12.2, ox - dx * 9.0, oy - dy * 9.0, oz - dz * 9.0, 0.8, 2.2, 1.3, wx, wy, wz, 0, 6, 22);                                   // pommel
    prism(ox + dx * 2.6, oy + dy * 2.6, oz + dz * 2.6, ox + dx * 4.9, oy + dy * 4.9, oz + dz * 4.9, 2.0, -1, 2.3, wx, wy, wz, 0, 6, 21);                                          // the guard's block
    const gx = ox + dx * 3.7, gy = oy + dy * 3.7, gz = oz + dz * 3.7;
    for (let sgn = 1; sgn >= -1; sgn -= 2) { prism(gx + wx * sgn * 1.5, gy + wy * sgn * 1.5, gz + wz * sgn * 1.5, gx + wx * sgn * 5.2 + dx * 0.5, gy + wy * sgn * 5.2 + dy * 0.5, gz + wz * sgn * 5.2 + dz * 0.5, 1.7, -1, 1.4, dx, dy, dz, 0, 4, 21, 2);
      tv(gx + wx * sgn * 5.6 + dx * 0.5, gy + wy * sgn * 5.6 + dy * 0.5, gz + wz * sgn * 5.6 + dz * 0.5); rSeg(TX, TY, TZ, 1.7 * S, TX, TY, TZ, 1.7 * S, 22);                  // a plain brass knob ends each arm
      tv(gx + nx * sgn * 1.9, gy + ny * sgn * 1.9, gz + nz * sgn * 1.9); rSeg(TX, TY, TZ, 2.1 * S, TX, TY, TZ, 2.1 * S, 22); tv(gx + nx * sgn * 2.9, gy + ny * sgn * 2.9, gz + nz * sgn * 2.9); rSeg(TX, TY, TZ, 1.5 * S, TX, TY, TZ, 1.5 * S, 15); } }       // mount and stone
  // blade: one cross-section the whole way (edge, ground bevel, flat, fuller, flat, bevel, edge), a gentle taper from a broad base, a long strong point; a plain ricasso with two lugs
  // stations: t, half width, fuller half width, half thickness, bevel width. Point index = station * 7 + column
  { const ST = BST;
    for (let sd = 0; sd < 2; sd++) { const vs = sd ? -1 : 1;
      for (let s = 0; s < 4; s++) { const t = ST[s][0], hw = ST[s][1], fw = ST[s][2], th = ST[s][3] * vs, eb = hw - ST[s][4]; sp(s * 7, t, -hw, 0); sp(s * 7 + 1, t, -eb, th * 0.8); sp(s * 7 + 2, t, -fw, th); sp(s * 7 + 3, t, 0, th * 0.35); sp(s * 7 + 4, t, fw, th); sp(s * 7 + 5, t, eb, th * 0.8); sp(s * 7 + 6, t, hw, 0); }
      sp(28, SWL, 0, 0); sp(29, SWL - 10, 0, 0.75 * vs);
      for (let s = 0; s < 3; s++) { const a = s * 7, b = a + 7, ric = s === 0, e = ric ? 3 : 11, f = ric ? 3 : 10, c = ric ? 3 : 12; quad(a, a + 1, b + 1, b, e); quad(a + 1, a + 2, b + 2, b + 1, f); quad(a + 2, a + 3, b + 3, b + 2, c); quad(a + 3, a + 4, b + 4, b + 3, c); quad(a + 4, a + 5, b + 5, b + 4, f); quad(a + 5, a + 6, b + 6, b + 5, e); }
      { const a = 21; tri3(a, a + 1, 28, 11); tri3(a + 1, a + 2, 29, 10); tri3(a + 1, 29, 28, 10); tri3(a + 2, a + 3, 29, 10); tri3(a + 3, a + 4, 29, 10); tri3(a + 4, a + 5, 29, 10); tri3(a + 5, 28, 29, 10); tri3(a + 5, a + 6, 28, 11); }
      sp(30, 9.6, 2.9, 0.9 * vs); sp(31, 12.6, 3.0, 0.9 * vs); sp(32, 10.9, 4.9, 0); sp(33, 9.6, -2.9, 0.9 * vs); sp(34, 12.6, -3.0, 0.9 * vs); sp(35, 10.9, -4.9, 0); tri3(30, 31, 32, 3); tri3(33, 34, 35, 3); } }
  CLIPB = BH - MARG; m.tz = dz * SWL;
  // is the guard or the ricasso hidden behind the body? (a check for the sheets: it should never be)
  { let hid = 0; for (let q = 0; q < 5; q++) { const t = q < 3 ? 3.6 : q === 3 ? 6.5 : 9.5, u = q === 0 ? 5 : q === 1 ? -5 : 0; tv(J[jO] + dx * t + J[jW] * u, J[jO + 1] + dy * t + J[jW + 1] * u, J[jO + 2] + dz * t + J[jW + 2] * u); const xi = TX | 0, yi = TY | 0; if (xi < MARG || yi < MARG || xi >= BW - MARG || yi >= BH - MARG) continue; const i = yi * BW + xi, mm = mt[i]; if (mm && zb[i] > TZ + 2.2 * S && !(mm >= 10 && mm <= 17) && mm < 20) hid++; } m.swHid = hid;
    if (win.W3D_DBG) { let fc = 0; for (let q = 0; q < 3; q++) { const lx = q === 0 ? 5.4 : q === 1 ? 4.6 : 4.2, ly = q === 0 ? -0.2 : q === 1 ? -2.5 : 2.0, lz = q === 0 ? 1.9 : 2.5; tv(J[jH] + Mh[0] * lx + Mh[1] * ly + Mh[2] * lz, J[jH + 1] + Mh[3] * lx + Mh[4] * ly + Mh[5] * lz, J[jH + 2] + Mh[6] * lx + Mh[7] * ly + Mh[8] * lz); const xi = TX | 0, yi = TY | 0; if (xi < MARG || yi < MARG || xi >= BW - MARG || yi >= BH - MARG) continue; if (zb[yi * BW + xi] > TZ + 3.2 * S) fc++; } m.faceCov = fc;
      tv(J[jWR], J[jWR + 1], J[jWR + 2] + 3.3); { const xi = TX | 0, yi = TY | 0; m.handHid = xi >= MARG && yi >= MARG && xi < BW - MARG && yi < BH - MARG && zb[yi * BW + xi] > TZ + 2.2 * S ? 1 : 0; }
      m.dbg = [J[jO] + dx * SWL, J[jO + 1] + dy * SWL, J[jO + 2] + dz * SWL, J[jO], J[jO + 1], J[jO + 2], J[jH], J[jH + 1], J[jAR], J[jAR + 1], J[jAL], J[jAL + 1], J[jP], J[jP + 1]]; } }
  // where the blade is, for the rest of the game (embers follow h.bw) and for the ribbon
  tv(J[jO] + dx * 12, J[jO + 1] + dy * 12, J[jO + 2] + dz * 12); BWV[0] = TX; BWV[1] = TY; tv(J[jO] + dx * SWL, J[jO + 1] + dy * SWL, J[jO + 2] + dz * SWL); BWV[2] = TX; BWV[3] = TY;
  tv(J[jO], J[jO + 1], J[jO + 2]); m.hand[0] = h.x + TX / S - GOX; m.hand[1] = h.y + TY / S - GOY;
  tv(J[jH] + Mh[0] * 5.2 + Mh[1] * -0.2, J[jH + 1] + Mh[3] * 5.2 + Mh[4] * -0.2, J[jH + 2] + Mh[6] * 5.2 + Mh[7] * -0.2); { const e = m.eye || (m.eye = [0, 0, 0]); e[0] = TX / S - GOX; e[1] = TY / S - GOY; e[2] = Mh[6] * 1 + 0.6; }
  tv(J[jWL], J[jWL + 1], J[jWL + 2]); { const e = m.lh || (m.lh = [0, 0]); e[0] = TX / S - GOX; e[1] = TY / S - GOY; }
  // the burning edge, in screen space, for the glow
  { const wx = J[jW], wy = J[jW + 1], wz = J[jW + 2]; tv(J[jO] + dx * 15 + wx * 5.0, J[jO + 1] + dy * 15 + wy * 5.0, J[jO + 2] + dz * 15 + wz * 5.0); const ax = TX / S - GOX, ay = TY / S - GOY; tv(J[jO] + dx * (SWL - 2) + wx * 1.0, J[jO + 1] + dy * (SWL - 2) + wy * 1.0, J[jO + 2] + dz * (SWL - 2) + wz * 1.0); const e = m.edge || (m.edge = [0, 0, 0, 0]); e[0] = ax; e[1] = ay; e[2] = TX / S - GOX; e[3] = TY / S - GOY; }
}

/* ───────────── light effects on top (canvas vectors and soft sprites): ribbon, edge glow, wisps ───────────── */
const GSPR = {};
function gspr(rgb) { let c = GSPR[rgb]; if (c) return c; c = GSPR[rgb] = typeof mk === 'function' ? mk(64, 64) : document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',0.45)'); gr.addColorStop(0.7, 'rgba(' + rgb + ',0.12)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c; }
function stamp(rgb, x, y, r, a) { if (a <= 0.004 || r <= 0) return; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(gspr(rgb), x - r, y - r, r * 2, r * 2); }
function trailPush(h, m, on, dtd, ext) {
  const gx = m.hand[0], gy = m.hand[1], tx = h.x + BWV[2] / S - GOX, ty = h.y + BWV[3] / S - GOY, ang = atan2(ty - gy, tx - gx), len = hypot(tx - gx, ty - gy) + ext, T = m.tr, zt = m.tz || 0;
  const sp = m.tpOk && dtd > 0 ? hypot(tx - m.tpx, ty - m.tpy, (zt - (m.tpz || 0))) / dtd : 0; m.tpx = tx; m.tpy = ty; m.tpz = zt; m.tpOk = true; m.spd = sp;
  const s = on > 0 ? on * clamp((sp - 200) / 260, 0, 1) : 0;   // the ribbon belongs to the cut itself: a slow wind-up or a held blade leaves none
  if (dtd <= 0) return;
  if (m.trn > 0 && s > 0) { const p = ((m.trh - 1) % TRN) * 7; if (T[p + 5] > 0 && time - T[p + 4] < 0.08) { const da = wrapPI(ang - T[p + 2]), n = min(6, floor(abs(da) / 0.16)), px = T[p], py = T[p + 1], pa = T[p + 2], pl = T[p + 3], pt = T[p + 4], ps = T[p + 5], pz = T[p + 6];
      for (let k = 1; k <= n; k++) { const u = k / (n + 1); trailPut(m, px + (gx - px) * u, py + (gy - py) * u, pa + da * u, pl + (len - pl) * u, pt + (time - pt) * u, ps + (s - ps) * u, pz + (zt - pz) * u); } } }
  trailPut(m, gx, gy, ang, len, time, s, zt);
}
function trailPut(m, x, y, a, l, t, s2, z) { const T = m.tr, i = (m.trh % TRN) * 7; T[i] = x; T[i + 1] = y; T[i + 2] = a; T[i + 3] = l; T[i + 4] = t; T[i + 5] = s2; T[i + 6] = z; m.trh++; if (m.trn < TRN) m.trn++; }
/* the ribbon: three whole shapes laid over each other (long and dim, shorter, short and bright), each tapering to a point at its tail; no seams, since each is one path.
   A level cut would lie edge-on to the eye, so the older part of the ribbon is tipped a little toward the camera by the blade's depth */
const TRL = [0.12, 0.16, 0.5, 0.075, 0.3, 0.76, 0.04, 0.6, 0.92];   // per layer: life, alpha, where its inner edge sits along the blade
function trailDraw3(h, m, wr) {
  const T = m.tr, n = m.trn; if (n < 2) return; const ox = round((h.x - camX) * OUT) / OUT - h.x;
  let k0 = n - 1; { let pa = -1; for (let k = n - 1; k >= 0; k--) { const i = ((m.trh - n + k + TRN * 4) % TRN) * 7, age = time - T[i + 4]; if (T[i + 5] <= 0.02 || age > TRL[0] || age < -0.001 || (pa >= 0 && age - pa > 0.08)) break; pa = age; k0 = k; } }
  if (n - k0 < 2) return; const iN = ((m.trh - 1 + TRN * 4) % TRN) * 7, str = min(1, T[iN + 5] * 1.4) * clamp(1 - (time - T[iN + 4]) / 0.06, 0, 1);
  if (str <= 0.01) return;
  if (typeof fxhdRibbon === 'function' && typeof UXD !== 'undefined' && typeof UXW !== 'undefined') { const P = []; for (let k = k0; k < n; k++) { const i = ((m.trh - n + k + TRN * 4) % TRN) * 7; P.push(T[i] + ox + cos(T[i + 2]) * T[i + 3], T[i + 1] + sin(T[i + 2]) * T[i + 3]); } let ok = false; try { ok = fxhdRibbon(P, wr ? UXW : UXD, str, 7); } catch (e) { } if (ok) return; }   // the effects layer's smooth tapered ribbon when its hi-res path is on
  for (let L = 0; L < 3; L++) { const life = TRL[L * 3], ub = TRL[L * 3 + 2]; let cnt = 0;
    g.beginPath();
    for (let pass = 0; pass < 2; pass++) for (let q = k0; q < n; q++) { const k = pass ? n - 1 + k0 - q : q, i = ((m.trh - n + k + TRN * 4) % TRN) * 7, age = time - T[i + 4]; if (age > life) continue;
      const f = 1 - age / life, u = pass ? 1 - (1 - ub) * f : 1, c = cos(T[i + 2]), sn = sin(T[i + 2]), l = T[i + 3] * u, x = T[i] + ox + c * l, y = T[i + 1] + sn * l + 0.3 * T[i + 6] * u * min(1, age / 0.05);
      if (!cnt) g.moveTo(x, y); else g.lineTo(x, y); cnt++; }
    if (cnt >= 4) { g.closePath(); g.globalAlpha = TRL[L * 3 + 1] * str; g.fillStyle = L === 2 ? (wr ? '#ffe8f0' : '#ffd6e6') : L ? (wr ? '#ff6a9c' : '#f0407e') : (wr ? '#d8306c' : '#b01c58'); g.fill(); } }
  // the hot core: the path of the point itself, white, added on top
  { let cnt = 0; g.beginPath(); for (let k = k0; k < n; k++) { const i = ((m.trh - n + k + TRN * 4) % TRN) * 7, age = time - T[i + 4]; if (age > 0.06) continue; const l = T[i + 3], x = T[i] + ox + cos(T[i + 2]) * l, y = T[i + 1] + sin(T[i + 2]) * l; if (!cnt) g.moveTo(x, y); else g.lineTo(x, y); cnt++; }
    { const i = ((m.trh - 1 + TRN * 4) % TRN) * 7, j = ((m.trh - 2 + TRN * 4) % TRN) * 7, c = cos(T[i + 2]), sn = sin(T[i + 2]), ex = T[i] + c * T[i + 3] - T[j] - cos(T[j + 2]) * T[j + 3], ey = T[i + 1] + sn * T[i + 3] - T[j + 1] - sin(T[j + 2]) * T[j + 3], el = hypot(ex, ey); m.trw = el > 0.5 ? (m.trw || 0) * 0.5 + 0.5 * abs(ex * sn - ey * c) / el : (m.trw || 0); }   // how broad the cut lies to the eye: a level sweep is seen edge-on and gets no white wire
    const cw = 0;   // no separate line layer: the ribbon's own bright leading band is the edge of the cut
    if (cnt >= 2 && cw > 0.02) { const oc = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = wr ? '#ff7aa8' : '#ff5a94'; g.globalAlpha = 0.5 * str * cw; g.lineWidth = 3.2; g.stroke(); g.strokeStyle = '#fff4f8'; g.globalAlpha = 0.85 * str * cw; g.lineWidth = 1.1; g.stroke(); g.globalCompositeOperation = oc; } }
  g.globalAlpha = 1;
}
function wisps(h, m, dtd, lvl, wr, X, Y) {
  const W = m.ws, e = m.edge; if (!e) return; const rate = (4 + 26 * lvl) * (wr ? 1.5 : 1); m.wsa = (m.wsa || 0) + rate * dtd;
  while (m.wsa >= 1) { m.wsa -= 1; const i = (m.wsi++ % WSN) * 6, u = 0.1 + 0.9 * rnd01(m); W[i] = h.x + e[0] + (e[2] - e[0]) * u; W[i + 1] = h.y + e[1] + (e[3] - e[1]) * u; W[i + 2] = (rnd01(m) - 0.5) * 14 - (h.vx || 0) * 0.12; W[i + 3] = -14 - rnd01(m) * 22; W[i + 4] = W[i + 5] = 0.28 + rnd01(m) * 0.3; }
  const rgb = wr ? '255,90,148' : '224,42,106', rgb2 = '120,40,170';
  for (let k = 0; k < WSN; k++) { const i = k * 6; if (W[i + 4] <= 0) continue; W[i + 4] -= dtd; W[i] += W[i + 2] * dtd; W[i + 1] += W[i + 3] * dtd; W[i + 3] -= 30 * dtd; const u = max(0, W[i + 4] / W[i + 5]); stamp(u > 0.5 ? rgb : rgb2, W[i] - h.x + X, W[i + 1] - h.y + Y, 1.2 + 2.6 * u * (0.6 + lvl * 0.6), 0.55 * u * (0.5 + 0.5 * lvl)); }
}

/* ───────────── draw one warrior ───────────── */
const T0 = { n: 0, ms: 0, mx: 0 };
function nWar() { let n = 0; if (typeof heroes !== 'undefined') for (let i = 0; i < heroes.length; i++) if (heroes[i] && !heroes[i].id) n++; return n; }   // two warriors on screen: lighter sampling
function drawW3D(h, bodyOnly) {
  const now = win.W3D_NOW || (typeof performance !== 'undefined' ? () => performance.now() : null), tm0 = now ? now() : -1;
  const m = memOf(h), st = h.st, dead = st === 'dead', pal = false;
  let dtd = clamp(time - (m.pt < 0 ? time : m.pt), 0, 0.05); if (m.pt >= 0 && (time - m.pt > 0.3 || time < m.pt || abs(h.x - m.lx) > 90 || abs(h.y - m.ly) > 140)) { m.fresh = true; m.simOk = false; m.trn = 0; m.tpOk = false; dtd = 0; } m.pt = time; m.lx = h.x; m.ly = h.y;
  const onMain = typeof cv !== 'undefined' && g.canvas === cv, out = win.W3D_OUT | 0 || (onMain ? max(1, round(cv.width / 640)) : 1), aa = win.W3D_AA | 0 || (out > 1 ? 1 : nWar() > 1 ? 2 : 3)   /* one sample per screen pixel at 2x and 3x (2x used to take 4 a pixel: 7 ms); W3D_AA = 2 brings the finer pass back */;
  useBuf(out, aa); clearBuf();
  // look: wrath form, rim colour, how awake the blade is
  const wIn = h.wIn > 0 ? h.wIn / 0.5 : 0, wOut = h.wOut > 0 ? min(1, h.wOut / 0.9) : 0, formOn = h.wrath > 0, wr = formOn && !(wIn > 0.55 && floor(time * 30) % 2) || wOut > 0.8 && floor(time * 30) % 2 === 0;
  const blink = h.inv > 0 && st !== 'roll' && st !== 'dash' && !dead && st !== 'burst' && st !== 'skill' && !(st === 'hurt' && h.t < 0.12) && floor(time * 15) % 2;
  const lvl = formOn ? 1 : clamp((h.rl || 0) + (h.surge > 0 ? h.surge * 0.5 : 0) + (h.flare > 0 ? h.flare * 0.6 : 0), 0, 1.2);
  const F = poseOf(h, m, dtd), P = m.P; if (win.W3D_POSEFN) win.W3D_POSEFN(h, P, I, m);
  const heat = clamp(max(lvl, P[I.glow], st === 'heavy' ? [0.45, 0.8, 1.05][h.cl || 0] * min(1, h.t / 0.3) : 0), 0, 1.2);
  setMats(wr, blink ? '#ff6aa0' : wr ? '#ff5a94' : '#b4d2ff', min(1, heat));
  figure(h, m, P, F, dtd); m.fresh = false; m.F = F;
  const rimK = !bodyOnly && typeof fxhdRimK === 'function' ? fxhdRimK(h, wIn) : 0, flashW = !rimK && (st === 'hurt' && h.t < 0.04);
  SH_T = time; SH_HEAT = min(1, heat); SH_RUNE = clamp(0.5 + 0.6 * heat + (P[I.trail] > 0 ? 0.5 : 0) + 0.08 * sin(time * 3), 0, 1);
  if (bx1 > bx0) { shadeBuf(); resolve(flashW); } else { B.d[0] = B.d[1] = B.d[2] = B.d[3] = 0; B.o[0] = B.o[1] = B.o[2] = B.o[3] = 0; }
  // render-only read-outs the old renderer also left on the hero
  { const bx = h.x - GOX, by = h.y - GOY, bw = h.bw && h.bw.length === 4 ? h.bw : (h.bw = [0, 0, 0, 0]), hd = h.hand && h.hand.length === 2 ? h.hand : (h.hand = [0, 0]), tp = h.tp && h.tp.length === 2 ? h.tp : (h.tp = [0, 0]); bw[0] = bx + BWV[0] / S; bw[1] = by + BWV[1] / S; bw[2] = bx + BWV[2] / S; bw[3] = by + BWV[3] / S; hd[0] = m.hand[0]; hd[1] = m.hand[1]; tp[0] = bw[2]; tp[1] = bw[3]; m.tip[0] = h.bw[2]; m.tip[1] = h.bw[3]; h.cax = 0; h.cay = -34; }
  const Xf = h.x - camX, X = round(Xf * OUT) / OUT, Y = round((h.y + (m.oy = abs(m.oy0 = (m.oy0 || 0) + ((m.key === 'hang' ? 13 : 0) - (m.oy0 || 0)) * min(1, dtd * 12)) < 0.05 ? 0 : m.oy0)) * OUT) / OUT,   /* in the noose he hangs lower: the loop sits at his neck */ sm = g.imageSmoothingEnabled, fx = !bodyOnly;
  if (!bodyOnly) { const sy = h.onG ? Y : (typeof GY === 'number' ? GY : Y), w = clamp(15 - (sy - Y) / 9, 5, 15); const sa2 = clamp(1 - (sy - Y) / 110, 0.3, 1) * 0.11; g.fillStyle = 'rgba(4,3,10,' + sa2.toFixed(3) + ')'; for (let q = 0; q < 3; q++) { const kq = 1 - q * 0.26; g.beginPath(); g.ellipse(X + F * P[I.rx] * 0.5, sy + 0.6, (w + 2) * kq, 2.6 * kq, 0, 0, TAU); g.fill(); } }
  trailPush(h, m, P[I.trail], bodyOnly ? 0 : dtd, P[I.ext]);
  if (fx) { g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true;
    if (h.gh && h.gh.length && B.o[2]) for (const q of h.gh) { g.globalAlpha = max(0, q.l / 0.26) ** 1.5 * 0.28; const o = B.o, gx = round(q.x - camX) - GOX, gy = round(q.y) - GOY; if (q.f === F) g.drawImage(outCv, o[0], o[1], o[2], o[3], gx + o[0] / OUT, gy + o[1] / OUT, o[2] / OUT, o[3] / OUT); }
    g.save(); if (h.onG) { g.beginPath(); g.rect(X - 400, Y - 400, 800, 400.5); g.clip(); } trailDraw3(h, m, wr); g.restore(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; }
  if (B.o[2]) { const o = B.o; g.drawImage(outCv, o[0], o[1], o[2], o[3], X - GOX + o[0] / OUT, Y - GOY + o[1] / OUT, o[2] / OUT, o[3] / OUT); if (rimK) fxhdRim(h, outCv, o[0], o[1], o[2], o[3], X - GOX + o[0] / OUT, Y - GOY + o[1] / OUT, o[2] / OUT, o[3] / OUT, rimK); }
  if (fx) { g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; const e = m.edge, rgb = wr ? '255,90,148' : '224,42,106', pu = 0.85 + 0.15 * sin(time * 7), hk = min(1, heat);
    // the blade's glow: soft light along the burning edge, hotter with the rune meter, the charge and the strike
    if (e && !dead) { const n = 7, r = 3.5 + 5.5 * hk, a = (0.1 + 0.3 * hk) * pu; for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; stamp(rgb, X + e[0] + (e[2] - e[0]) * u, Y + e[1] + (e[3] - e[1]) * u, r * (1 - 0.3 * u), a); } if (hk > 0.5) for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4; stamp('255,220,235', X + e[0] + (e[2] - e[0]) * u, Y + e[1] + (e[3] - e[1]) * u, 2 + 2 * hk, (hk - 0.5) * 0.5 * pu); }
      wisps(h, m, dtd, hk, wr, X, Y); }
    if (m.eye && !dead && m.eye[2] > -0.2) { const bl = !wr && sin(time * 0.9 + h.id) > 0.985; if (!bl) stamp(wr ? '255,60,140' : '255,50,100', X + m.eye[0], Y + m.eye[1], wr ? 5.5 : 3.6, (wr ? 0.6 : 0.42) * clamp(m.eye[2] + 0.5, 0, 1)); }
    if (h.flare > 0 && e) { const f = h.flare / 0.45, tx = X + e[2], ty = Y + e[3]; stamp('255,255,255', tx, ty, 4 + 10 * (1 - f), f); for (let k = 0; k < 5; k++) { const u = k / 4; stamp('255,176,208', X + e[0] + (e[2] - e[0]) * u, Y + e[1] + (e[3] - e[1]) * u, 5, f * 0.6); } }
    if (st === 'heavy' && !(h.rel != null && h.t >= h.rel) && e) { const ch = min(1.5, h.t / 0.4), tx = X + e[2], ty = Y + e[3], r = 2 + ch * 5 + sin(time * 50); stamp('255,255,255', tx, ty, r, 0.5 + 0.3 * ch); stamp(rgb, tx, ty, r * 2.2, 0.5); }
    if (st === 'cast' && h.t > 0.1 && m.lh) { stamp('220,50,120', X + m.lh[0] + F * 2, Y + m.lh[1], 8, 0.7); stamp('255,230,240', X + m.lh[0] + F * 2, Y + m.lh[1], 3, 0.8); }
    if (m.wb > 0) stamp('255,60,140', X, Y - 24, 26, (0.16 + 0.05 * sin(time * 20)) * m.wb);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; }
  if (tm0 >= 0) { const d = now() - tm0; T0.n++; T0.ms += d; if (d > T0.mx) T0.mx = d; }
}

/* ───────────── plug-in: wrap drawHero, keep the old one ───────────── */
const old = typeof drawHero === 'function' ? drawHero : null; let errs = 0, label = null, labT = 0;
if (old) drawHero = function (hh, bodyOnly) {
  const h = hh && hh.st ? hh : H0;
  if (win.W3D && h && !h.id && errs < 8) {
    if (hh && hh.st) H0 = hh;
    try { if (!bodyOnly && typeof gsDraw === 'function') gsDraw(h, false); g.save(); try { drawW3D(h, !!bodyOnly); } finally { g.restore(); } if (!bodyOnly) { if (typeof gsDraw === 'function') gsDraw(h, true); if (h.bst && typeof burstS === 'function') burstS(h); } return; }
    catch (e) { errs++; console.error('hero3d:', e); try { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } catch (e2) { } }
  }
  return old.apply(this, arguments);
};
function setOn(v) { win.W3D = !!v; try { win.localStorage && win.localStorage.setItem('askfall.w3d', v ? '1' : '0'); } catch (e) { } label = v ? 'NY FIGUR' : 'GAMMAL FIGUR'; labT = (typeof performance !== 'undefined' ? performance.now() : 0) + 1000; }
if (typeof win.addEventListener === 'function') win.addEventListener('keydown', e => { if (e && e.code === 'F4' && !e.repeat) { if (e.preventDefault) e.preventDefault(); setOn(!win.W3D); } }, true); /* F4, heard first (capture): F2 is the online menu of js/net.js, which swallows keys */
if (typeof render === 'function') { const r0 = render; render = function () { const r = r0.apply(this, arguments);
    if (label && typeof performance !== 'undefined' && performance.now() < labT && typeof hfText === 'function' && typeof HF5 !== 'undefined') { try { const og = g; g = main; main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; const w = hfW(HF5, label) + 12, x = (640 - w) >> 1; main.fillStyle = '#050308'; main.fillRect(x, 40, w, 15); main.fillStyle = '#c8963c'; main.fillRect(x, 40, w, 1); main.fillRect(x, 54, w, 1); hfText(HF5, label, 320, 44, '#ffe6a0', 1, 3); main.restore(); g = og; } catch (e) { } } else if (label && typeof performance !== 'undefined' && performance.now() >= labT) label = null;
    return r; }; }
win.W3D_API = { I, guard: GUARD_O, tip: h => memOf(h).tip, hand: h => memOf(h).hand, toggle: () => setOn(!win.W3D), set: setOn, timing: T0, draw: drawW3D, mem: memOf, old, bufs: BUFS, dbg: { scr: j => [(V00 * J[j] + V01 * J[j + 1] + VTX) / S - GOX, (V10 * J[j] + V11 * J[j + 1] + VTY) / S - GOY], J, jP, jHR, jKR, jAR, jHL, jKL, jAL, jC, jH, jO } };
})();
