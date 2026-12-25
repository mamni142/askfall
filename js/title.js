/* Askfall title screen: an original composition, all of it pixel art painted in code at the game's own 480x270.
   Two heroes (the game's warrior and paladin, sculpted large) stand on a mound of the fallen under the red
   eclipse. Depth comes from a dozen parallax layers that follow a drifting camera and the pointer; life from
   baked pose frames (breath, weight, head, weapon), cloth, flame, weather and events on long timers.
   The logo, subtitle and start menu are pixel art in the same canvas; transparent DOM buttons in #start are
   only the click targets. Opening: darkness, the ring ignites, lightning shows the heroes, the logo strikes. */
const TT = { sky: null, EX: 316, EY: 76, ER: 44, KX: 356, KY: 206, PX: 282, PY: 217, M: 28, V: 8, t0: -1, last: 0, bolt: null, boltT: 9, bellT: 30, gustT: 12, gust: 0, toll: 0, burst: -99, shake: 0, flash: 0, strobe: 0, mx: 0, my: 0, cx: 0, cy: 0, struck: false,
  wins: [], crows: [], ash: [], emb: [], rain: [], smoke: [], drips: [], fr: new Map(), W: { b: 0, hd: 0, ws: 0, wp: 0, g: 0, gt: 7, flare: 0 }, P: { b: 0, hd: 0, ws: 0, wp: 0, g: 0, gt: 11, glint: -9 } };
const tMound = x => { const d = x - TT.KX, b = d < 0 ? (d / 170) ** 2 * 60 : (d / 104) ** 2 * 60, fl = min(1, abs(d) / 24, abs(x - TT.PX) / 18); return TT.KY + b + ((hash(floor(x / 3), 77) - 0.5) * 5 + sin(x * 0.23) * 1.4) * fl; };

/* ---------- sprite sculptor: shaded primitives -> light values -> material ramps, selective outline, rim light ---------- */
function tFig(w, h, ox, oy) {
  const n = w * h, mat = new Uint8Array(n), lum = new Float32Array(n), part = new Uint16Array(n), L = [0.5, -0.62, 0.6]; let pid = 0;
  const put = (x, y, m, nx, ny, nz, o) => { const bx = x + ox, by = y + oy; if (bx < 0 || by < 0 || bx >= w || by >= h) return; const i = by * w + bx, d = max(0, nx * L[0] + ny * L[1] + nz * L[2]);
    let v = (o.amb ?? 0.16) + (o.dif ?? 0.62) * d + (o.spec ?? 0) * d ** 10; if (o.g) v += o.g(x, y); mat[i] = m; lum[i] = clamp(v * (o.k ?? 1), 0, 1); part[i] = pid; };
  const F = { w, h, ox, oy };
  F.cap = (ax, ay, ra, bx, by, rb, m, o = {}) => { pid++; const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, R0 = max(ra, rb) + 1;
    for (let y = floor(min(ay, by) - R0); y <= max(ay, by) + R0; y++) for (let x = floor(min(ax, bx) - R0); x <= max(ax, bx) + R0; x++) { const sx = x + 0.5, sy = y + 0.5, t = clamp(((sx - ax) * dx + (sy - ay) * dy) / l2, 0, 1), r = ra + (rb - ra) * t, ex = sx - ax - dx * t, ey = sy - ay - dy * t, d2 = ex * ex + ey * ey; if (d2 > r * r) continue; const nx = ex / r, ny = ey / r; put(x, y, m, nx, ny, sqrt(max(0, 1 - nx * nx - ny * ny)), o); } };
  F.ell = (cx, cy, rx, ry, m, o = {}) => { pid++; for (let y = floor(cy - ry); y <= cy + ry; y++) for (let x = floor(cx - rx); x <= cx + rx; x++) { const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d2 = nx * nx + ny * ny; if (d2 > 1) continue; put(x, y, m, nx, ny, sqrt(1 - d2), o); } };
  F.poly = (P, m, o = {}) => { pid++; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, A = 0; const N = P.length, bev = o.bev ?? 2, bk = o.bevK ?? 1, bn = o.n || [0, 0, 1];
    for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; x0 = min(x0, a[0]); x1 = max(x1, a[0]); y0 = min(y0, a[1]); y1 = max(y1, a[1]); A += a[0] * b[1] - b[0] * a[1]; }
    const sg = A > 0 ? 1 : -1;
    for (let y = floor(y0); y <= y1; y++) for (let x = floor(x0); x <= x1; x++) { const sx = x + 0.5, sy = y + 0.5; let ins = false, bd = 1e9, ex = 0, ey = 0;
      for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; if ((a[1] <= sy) !== (b[1] <= sy) && sx < a[0] + (sy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) ins = !ins;
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = clamp(((sx - a[0]) * dx + (sy - a[1]) * dy) / l2, 0, 1), d = hypot(sx - a[0] - dx * t, sy - a[1] - dy * t); if (d < bd) { bd = d; const l = sqrt(l2); ex = dy / l * sg; ey = -dx / l * sg; } }
      if (!ins) continue; const tl = bd < bev ? (1 - bd / bev) * bk : 0; const nx = bn[0] + ex * tl, ny = bn[1] + ey * tl, nz = bn[2], l = hypot(nx, ny, nz); put(x, y, m, nx / l, ny / l, nz / l, o); } };
  F.px = (x, y, m, l) => { const bx = round(x) + ox, by = round(y) + oy; if (bx < 0 || by < 0 || bx >= w || by >= h) return; const i = by * w + bx; if (!mat[i]) part[i] = pid; mat[i] = m; lum[i] = l; };
  F.ln = (xa, ya, xb, yb, m, l) => { const k = max(abs(xb - xa), abs(yb - ya), 1); for (let i = 0; i <= k; i++) F.px(xa + (xb - xa) * i / k, ya + (yb - ya) * i / k, m, l); };
  F.box = (x, y, bw, bh, m, l) => { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) F.px(x + i, y + j, m, l); };
  /* bake, mirrored (the heroes face left on screen). rimDirs = local directions that catch the eclipse */
  F.done = (ramps, rimDirs, rimCol, rimHot) => { const c = mk(w, h), x2 = c.getContext('2d'), im = x2.createImageData(w, h), d = im.data, c2 = mk(w, h), y2 = c2.getContext('2d'), im2 = y2.createImageData(w, h), d2 = im2.data, RP = ramps.map(r => r && r.map(hex)), RC = hex(rimCol), RH = hex(rimHot);
    const E = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !mat[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, m = mat[i]; if (!m) continue; const rp = RP[m], nR = rp.length - 1, p = part[i]; let q = floor(lum[i] * nR + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.6 + 0.5), col;
      const edge = E(x + 1, y) || E(x - 1, y) || E(x, y + 1) || E(x, y - 1);
      if (!edge) { const P2 = (dx, dy) => part[(y + dy) * w + x + dx]; if (P2(1, 0) > p || P2(-1, 0) > p || P2(0, 1) > p || P2(0, -1) > p) q -= 2; else if (P2(0, -1) < p || P2(rimDirs[0][0], 0) < p) q += 1; }
      col = rp[clamp(q, 0, nR)];
      if (edge) { let r = 0; for (const [dx, dy] of rimDirs) if (E(x + dx, y + dy)) r++; col = r > 1 ? RH : r ? RC : [4, 3, 7]; }
      else { const [dx, dy] = rimDirs[0]; if (E(x + dx * 2, y + dy * 2) && lum[i] > 0.3) col = rp[clamp(q + 2, 0, nR)]; }
      const j = (y * w + (w - 1 - x)) * 4; d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 255;
      const lf = E(x + 1, y) || E(x, y - 1) ? 1 : E(x + 2, y) || E(x, y - 2) ? 0.45 : 0; if (lf) { d2[j] = 200; d2[j + 1] = 215; d2[j + 2] = 255; d2[j + 3] = 255 * lf; } }
    x2.putImageData(im, 0, 0); y2.putImageData(im2, 0, 0); return { img: c, mask: c2, dx: -(w - 1 - ox), dy: -oy }; };
  return F;
}
/* material ramps taken from the game's hero palettes (js/hero.js HPAL, CAPEC, FIRE) */
const TRAMP = {
  plate: ['#040307', '#0d0b14', '#181624', '#2c283c', '#474262', '#726c96', '#b4aed6'], cu: ['#1c0804', '#3a1208', '#6a2a16', '#9a4226', '#c86a3a', '#e08a50', '#ffc890'],
  crim: ['#22040a', '#4a0a14', '#6e0e1a', '#96121f', '#b81e2c', '#d82c3a', '#ff6a6a'], hide: ['#0c0709', '#20131a', '#3e242a', '#5a3a3c', '#7a5650'], bone: ['#3a342e', '#6e665a', '#a09684', '#c8bfae', '#efe8d8'],
  blade: ['#030206', '#0c0a14', '#1b1826', '#2e2a40', '#454060', '#6e6890', '#9892ba', '#c4bfe0'],
  steel: ['#0a0c18', '#182038', '#27304e', '#4a5a84', '#7d90b8', '#b9c8e4', '#f6f9ff'], gold: ['#3a2406', '#7a4e12', '#a87220', '#d89a28', '#f0c458', '#ffe690', '#fffbe0'],
  ivory: ['#4a4438', '#7a7260', '#a69c80', '#c8c0a4', '#e9e2c8', '#fffdf0'], blue: ['#0a1030', '#16235e', '#22398c', '#2f4fb8', '#4f71d8', '#6f93f0', '#b0c8ff'], oak: ['#1c1208', '#4a3018', '#6a4a24', '#8a6230', '#a07a3c'], void: ['#020103', '#020103'] };
const TFIRE = { dark: ['#12041c', '#3e0f56', '#8a1650', '#e03464'], hot: ['#3a0a04', '#a02408', '#f06a1a', '#ffd27a'], holy: ['#a06a10', '#e8a828', '#ffe690', '#ffffff'] };
/* the warrior: blackened plate, horned barbute with a crimson slit, spiked pauldron, crimson cloth. b breath 0..3, hd head 0..2, ws weight 0/1.
   Two layers, because the greatsword lies on the near pauldron and passes behind the helm: back = body, front = helm and sword arm */
function tWarrior(b, hd, ws, front) {
  const F = tFig(64, 140, 28, 132), far = { k: 0.6 }, mid = { k: 0.8 }, met = { spec: 0.45 }, P = 1, K = 2, C = 3, Lh = 4, Bo = 5, V = 7, up = b >= 2 ? -1 : 0, sw = b * 0.3, ox = ws, hx = ox + (hd === 1 ? 1 : hd === 2 ? -1 : 0), hy = up + (hd === 1 ? 1 : hd === 2 ? -1 : 0);
  if (!front) {
    F.ell(10 + ox, -94 + (b === 3 ? -1 : 0), 7, 6, P, far); F.cap(10 + ox, -90 + up, 4.5, 15 + ox, -77, 4, P, far); F.cap(15 + ox, -77, 4, 13 + ox, -65, 3.6, P, far); F.ell(13 + ox, -62.5, 3.8, 3.6, P, { k: 0.75 });
    F.cap(-5 + ox, -57, 7.5, -10, -35, 6, P, far); F.ell(-10, -32.5, 5.5, 5.5, P, far); F.cap(-10, -28, 5.4, -12, -10, 4.2, P, far); F.poly([[-19, -10], [-7, -10], [-1, -3.5], [-1, 0], [-20, 0]], P, { k: 0.62 }); F.ln(-19, -1, -2, -1, P, 0.06);
    F.poly([[-10 + ox, -78], [10 + ox, -78], [11.5 + ox, -65], [-11 + ox, -65]], P, { bev: 3, k: 0.85 }); F.ln(-9 + ox, -73, 10 + ox, -73, P, 0.06); F.ln(-9 + ox, -69, 10 + ox, -69, P, 0.06); F.ln(3 + ox, -72, 10 + ox, -72, P, 0.5); F.ln(3 + ox, -68, 10 + ox, -68, P, 0.42);
    F.ell(2 + ox, -86.5 + up * 0.5, 13 + sw * 0.4, 10.5 + sw, P, met); F.ln(8 + ox, -95 + up, 9 + ox, -79, P, 0.7); F.ln(-9 + ox, -80, 12 + ox, -80, P, 0.1);
    for (let i = 0; i < 3; i++) F.ln(-8 + ox, -94 + up + i, 13 + ox, -78 + i, K, i === 0 ? 0.62 : i === 1 ? 0.42 : 0.18); F.box(5 + ox, -85, 2, 2, K, 0.95); // copper baldric across the chest
    F.poly([[-5 + ox, -99 + up], [9 + ox, -99 + up], [10.5 + ox, -93 + up], [-6 + ox, -93 + up]], P, { k: 0.8 }); F.ln(-4 + ox, -96 + up, 9 + ox, -96 + up, P, 0.1);
    F.poly([[-5 + ox, -65], [8 + ox, -65], [10 + ox, -44], [6.5 + ox, -39], [3 + ox, -43], [-0.5 + ox, -38], [-5 + ox, -44]], C, { bev: 1.5, g: (x, y) => (y + 65) * -0.008 + (x > 4 ? 0.1 : -0.06) }); F.ln(-1 + ox, -64, -2 + ox, -42, C, 0.1); F.ln(4 + ox, -64, 5 + ox, -44, C, 0.7);
    F.poly([[-13.5 + ox, -64], [-3 + ox, -64], [-5, -47], [-14.5, -50]], P, { k: 0.7 });
    F.cap(4 + ox, -57, 8, 8, -35, 6.6, P, met); F.ln(7 + ox, -60, 11, -39, P, 0.64); F.ell(8.5, -32.5, 6.2, 6.2, P, { spec: 0.6 }); F.poly([[13, -36], [19, -32.5], [13, -29]], P, { bev: 1 }); F.px(8, -33, K, 0.8); F.ln(4, -29, 13, -29, K, 0.5);
    F.cap(8, -28, 6, 9, -10, 4.7, P, met); F.ln(11, -27, 12, -11, P, 0.68); F.ln(4, -18, 13, -18, P, 0.08); F.ln(5, -13, 13, -13, K, 0.5);
    F.poly([[2.5, -10.5], [13, -10.5], [22.5, -3.5], [22.5, 0], [1.5, 0]], P, { bev: 2.5 }); F.ln(8, -8, 15, -3, P, 0.08); F.ln(12, -8, 18, -3, P, 0.08); F.ln(2, -1, 22, -1, P, 0.06);
    F.poly([[1 + ox, -64], [13.5 + ox, -64], [16, -48], [5, -44.5]], P, met); F.ln(6, -46, 15, -49, K, 0.6); F.ln(2 + ox, -58, 14 + ox, -58, P, 0.08);
    F.poly([[-11.5 + ox, -68], [12.5 + ox, -68], [12.5 + ox, -62.5], [-11.5 + ox, -62.5]], Lh, { bev: 1.5 }); F.box(4 + ox, -68, 5, 5, Bo, 0.75); F.box(5 + ox, -67, 3, 3, V, 0); F.px(4 + ox, -68, Bo, 1); F.px(-5 + ox, -66, K, 0.6); F.px(-9 + ox, -66, K, 0.5);
    // near pauldron: two heavy lames with a copper band and a spike
    F.ell(-4 + ox, -86 + up, 8.6, 6.2, P, met); for (let a = 0.2; a < 2.9; a += 0.1) F.px(-4 + ox + cos(a) * 8.2, -86 + up + sin(a) * 5.6, K, 0.45 + 0.25 * cos(a));
    F.poly([[-10 + ox, -99 + up], [-4 + ox, -101.5 + up], [-13 + ox, -111 + up]], P, { bev: 1.2, k: 1.2 });
    F.ell(-3 + ox, -93.5 + up, 10.6, 8, P, { spec: 0.6 }); for (let a = 0.25; a < 2.95; a += 0.07) { F.px(-3 + ox + cos(a) * 10.2, -93.5 + up + sin(a) * 7.5, K, 0.55 + 0.3 * cos(a)); F.px(-3 + ox + cos(a) * 9.2, -93.5 + up + sin(a) * 6.5, K, 0.3 + 0.2 * cos(a)); } F.px(3 + ox, -93 + up, K, 0.95); F.ln(-1 + ox, -100 + up, 4 + ox, -98 + up, P, 0.86);
  } else {
    // helm: barbute, copper brow over a narrow slit, breaths, one horn swept back and up
    F.poly([[-2 + hx, -112 + hy], [-7 + hx, -108 + hy], [-12 + hx, -113 + hy], [-15.5 + hx, -127 + hy], [-9 + hx, -118 + hy]], Bo, { bev: 1.4, k: 0.9 }); F.ln(-13 + hx, -121 + hy, -10 + hx, -114 + hy, Bo, 0.25);
    F.ell(1 + hx, -106.5 + hy, 8, 9.2, P, met); F.poly([[2 + hx, -116 + hy], [9 + hx, -113.5 + hy], [13 + hx, -106 + hy], [12.5 + hx, -99.5 + hy], [8 + hx, -95 + hy], [1 + hx, -96 + hy]], P, { bev: 2.5, spec: 0.5, n: [0.25, -0.1, 1] });
    F.ln(7 + hx, -114 + hy, 12 + hx, -107 + hy, P, 0.8); F.ln(12 + hx, -103 + hy, 8 + hx, -96 + hy, P, 0.55);
    F.box(3 + hx, -109 + hy, 10, 2, K, 0.6); F.ln(8 + hx, -109 + hy, 12 + hx, -109 + hy, K, 0.95); F.box(4 + hx, -107 + hy, 9, 2, V, 0);
    F.ln(9 + hx, -104 + hy, 9 + hx, -98 + hy, V, 0); F.px(11 + hx, -102 + hy, V, 0); F.px(7 + hx, -101 + hy, V, 0); F.ln(-6 + hx, -104 + hy, -1 + hx, -97 + hy, P, 0.08); F.ln(-4 + hx, -114 + hy, 3 + hx, -116 + hy, P, 0.7);
    // sword arm: elbow low, forearm up to the grip in front of the chest
    F.cap(-1 + ox, -79 + up, 4.8, 1 + ox, -70, 4.8, P, met); F.ell(1 + ox, -69.5, 5, 5, P, { spec: 0.6 }); F.px(ox, -70, K, 0.8);
    F.cap(2 + ox, -70, 4.8, 11 + ox, -75.5, 4, P, met); F.ln(3 + ox, -74, 10 + ox, -79, P, 0.72); F.ln(7 + ox, -77, 8 + ox, -70, K, 0.5);
    F.ell(12.5 + ox, -76, 4.6, 4.4, P, { spec: 0.7 }); F.ln(10 + ox, -75, 16 + ox, -75, P, 0.08); F.ln(10 + ox, -78, 16 + ox, -78, P, 0.08); F.px(15 + ox, -79, P, 0.95); F.px(16 + ox, -76, P, 0.8);
  }
  return F.done([null, TRAMP.plate, TRAMP.cu, TRAMP.crim, TRAMP.hide, TRAMP.bone, null, TRAMP.void], [[1, 0], [0, -1]], '#ff5a44', '#ffc8a0');
}
/* the greatsword: a dark slab longer than he is tall, pivot at the hand (local 0,0), a = angle up and back */
function tBlade(a) {
  const F = tFig(176, 160, 142, 130), ca = cos(a), sa = sin(a), P = (t, q) => [ca * t - sa * q, sa * t + ca * q], B = 1, Lh = 2, K = 3, V = 7;
  F.ell(P(-20, 0)[0], P(-20, 0)[1], 3.6, 3.6, B, { spec: 0.6, k: 1.3 }); F.cap(...P(-17, 0), 2.3, ...P(7, 0), 2.3, Lh, {}); for (let t = -15; t < 6; t += 4) F.ln(...P(t, -2), ...P(t + 2, 2), Lh, 0.08);
  F.poly([P(7, -16), P(7, 16), P(17, 18), P(12.5, 12), P(12.5, -12), P(17, -18)], B, { bev: 1.6, k: 1.25, spec: 0.5 }); F.poly([P(12, -6.5), P(22, -6.5), P(22, 6.5), P(12, 6.5)], B, { bev: 1.5, k: 0.9 });
  F.poly([P(20, 10.5), P(118, 10.5), P(147, -3), P(135, -10.5), P(20, -10.5)], B, { bev: 3.2, bevK: 1.3, k: 0.62, spec: 0.5 });
  for (let t = 28; t < 112; t++) for (const q of [-1, 0, 1]) F.px(...P(t, q), B, q === 1 ? 0.24 : 0.02);
  for (let t = 22; t < 118; t += 0.7) { F.px(...P(t, 10), B, 0.9); F.px(...P(t, 9), B, 0.62); F.px(...P(t, -10), B, 0.05); } for (let s = 0; s < 1; s += 0.03) F.px(...P(118 + s * 29, 10 - s * 13), B, 1);
  for (const t of [46, 79, 104]) { F.px(...P(t, 10), V, 0); F.px(...P(t + 1, 10), V, 0); F.px(...P(t, 9), V, 0); F.px(...P(t + 9, -5), B, 0.5); F.px(...P(t + 10, -6), B, 0.4); }
  for (let t = 62; t < 70; t++) F.px(...P(t, 5 + (t - 62) * 0.3), B, 0.1); F.px(...P(17, 18), B, 1); F.px(...P(17, -18), B, 0.7);
  F.box(P(9.5, 0)[0] - 1, P(9.5, 0)[1] - 1, 3, 3, K, 0.9); F.px(...P(-20, 0), K, 0.9);
  return F.done([null, TRAMP.blade, ['#12080c', '#2a141c', '#4a2630', '#6e3a46', '#8a4654'], ['#5a1a6a', '#b02a6a', '#e03464', '#ff6aa0'], null, null, null, TRAMP.void], [[1, 0], [0, -1]], '#b04a6a', '#ffb0c8');
}
/* the paladin: cold steel and gold, crowned great helm with a T visor, ivory tabard with a blue cross, blue and gold kite shield */
function tPaladin(b, hd, ws, front) {
  const F = tFig(72, 130, 28, 122), far = { k: 0.62 }, mid = { k: 0.82 }, met = { spec: 0.5 }, S = 1, G = 2, I = 3, Lh = 4, U = 5, V = 7, up = b >= 2 ? -1 : 0, sw = b * 0.3, ox = ws, hx = ox + (hd === 1 ? 1 : hd === 2 ? -1 : 0), hy = up + (hd === 1 ? 1 : hd === 2 ? -1 : 0);
  if (!front) {
    F.ell(9 + ox, -86 + (b === 3 ? -1 : 0), 6.5, 5.5, S, far);
    F.cap(-4 + ox, -53, 7, -7, -32, 5.8, S, far); F.ell(-7, -30, 5.2, 5.2, S, far); F.cap(-7, -26, 5.2, -8, -10, 4.2, S, far); F.poly([[-15, -10], [-4, -10], [1.5, -3.5], [1.5, 0], [-16, 0]], S, far);
    F.cap(3 + ox, -53, 7.5, 6, -32, 6, S, met); F.ell(6.5, -30, 5.7, 5.7, S, { spec: 0.7 }); F.ln(2, -27, 11, -27, G, 0.6); F.px(7, -31, G, 0.9); F.cap(6, -26, 5.6, 7, -10, 4.5, S, met); F.ln(9, -25, 10, -11, S, 0.84); F.ln(3, -15, 11, -15, G, 0.5);
    F.poly([[0.5, -10.5], [11, -10.5], [20, -3.5], [20, 0], [-0.5, 0]], S, { bev: 2.5 }); F.ln(6, -8, 13, -3, S, 0.1); F.ln(10, -8, 16, -3, S, 0.1); F.ln(0, -1, 19, -1, S, 0.08);
    // cuirass under an ivory tabard with the blue cross
    F.poly([[-10 + ox, -72], [10 + ox, -72], [11 + ox, -60], [-11 + ox, -60]], S, { bev: 3, k: 0.85 });
    F.ell(1 + ox, -80.5 + up * 0.5, 12.5 + sw * 0.4, 10 + sw, S, met);
    F.poly([[-6 + ox, -89 + up], [9 + ox, -89 + up], [11 + ox, -74], [10 + ox, -61], [-8 + ox, -61], [-9 + ox, -76]], I, { bev: 2, g: (x, y) => (x - ox > 4 ? 0.12 : x - ox < -3 ? -0.14 : 0) }); F.ln(-3 + ox, -86 + up, -4 + ox, -62, I, 0.2);
    F.box(2 + ox, -85 + up, 3, 20, U, 0.5); F.box(-3 + ox, -79, 13, 3, U, 0.5); F.box(4 + ox, -85 + up, 1, 20, U, 0.8); F.box(-3 + ox, -79, 13, 1, U, 0.8); F.box(2 + ox, -85 + up, 1, 20, U, 0.2);
    F.poly([[-5 + ox, -93 + up], [8 + ox, -93 + up], [9.5 + ox, -88 + up], [-6 + ox, -88 + up]], S, { k: 0.85 }); F.ln(-5 + ox, -89 + up, 9 + ox, -89 + up, G, 0.6);
    F.poly([[-8 + ox, -61], [9.5 + ox, -61], [12.5, -37], [7.5, -31], [2.5, -36], [-2.5, -30], [-8.5, -37]], I, { bev: 1.5, g: (x, y) => (y + 61) * -0.006 + (x > 4 ? 0.1 : x < -2 ? -0.1 : 0) });
    F.ln(-2 + ox, -60, -3, -34, I, 0.16); F.ln(4 + ox, -60, 5, -38, I, 0.8); F.ln(12, -38, 7.5, -32, G, 0.6); F.ln(7, -32, 2.5, -37, G, 0.5); F.ln(2, -37, -2.5, -31, G, 0.55); F.ln(-3, -31, -8, -38, G, 0.4); F.box(1, -52, 3, 12, U, 0.45); F.box(-2, -48, 9, 2, U, 0.45);
    F.poly([[-11 + ox, -64], [11 + ox, -64], [11 + ox, -59.5], [-11 + ox, -59.5]], Lh, { bev: 1.5 }); F.box(3 + ox, -64, 4, 4, G, 0.8); F.box(4 + ox, -63, 2, 2, G, 0.25); F.px(3 + ox, -64, G, 1);
    // shield arm and the kite shield: gold rim and cross, quartered blue
    F.cap(8 + ox, -84 + up, 4.5, 14 + ox, -72, 4, S, mid); F.cap(14 + ox, -72, 4.2, 18 + ox, -62, 3.6, S, mid);
    const sx = 17 + ox, KS = [[-11, -74], [0, -77], [11, -74], [12, -56], [8, -40], [0, -27], [-8, -40], [-12, -56]].map(p => [p[0] + sx, p[1]]), cy = -55;
    F.poly(KS, G, { bev: 2, spec: 0.5 }); F.poly(KS.map(p => [sx + (p[0] - sx) * 0.8, cy + (p[1] - cy) * 0.88]), U, { bev: 4, bevK: 0.8, spec: 0.4, g: (x, y) => (x - sx) * 0.014 + (y > -58 ? -0.07 : 0.05) });
    F.box(sx - 1, -74, 3, 44, G, 0.62); F.box(sx, -74, 1, 44, G, 0.92); F.box(sx - 9, -59, 19, 3, G, 0.62); F.box(sx - 9, -59, 19, 1, G, 0.92); F.box(sx - 2, -60, 5, 5, G, 0.75); F.box(sx - 1, -59, 3, 3, U, 0.85); F.px(sx, -58, U, 1);
    for (const [x, y] of [[-9, -71], [9, -71], [10, -57], [-10, -57], [0, -30], [6, -42], [-6, -42]]) F.px(sx + x, y, G, 1);
    // near pauldron: broad, layered, gold band
    F.ell(-6 + ox, -81.5 + up, 8.2, 5.4, S, { k: 0.9 }); F.ell(-5 + ox, -86.5 + up, 9.8, 7.6, S, { spec: 0.6 }); for (let a = -0.2; a < 3.4; a += 0.06) { F.px(-5 + ox + cos(a) * 9.6, -85 + up + sin(a) * 2.6, G, 0.62 + 0.3 * cos(a)); F.px(-5 + ox + cos(a) * 9.6, -84 + up + sin(a) * 2.6, G, 0.34); } F.ln(-3 + ox, -93 + up, 2 + ox, -91 + up, S, 0.96);
    for (let a = 0.3; a < 2.9; a += 0.08) F.px(-6 + ox + cos(a) * 7.8, -81.5 + up + sin(a) * 5, G, 0.5 + 0.3 * cos(a));
  } else {
    // crowned great helm: flat crown of gold points, gold brow, slit and gold nasal
    F.poly([[-7 + hx, -106 + hy], [10 + hx, -107 + hy], [12.5 + hx, -99 + hy], [11.5 + hx, -92 + hy], [8 + hx, -88.5 + hy], [-4 + hx, -89 + hy], [-8 + hx, -95 + hy]], S, { bev: 4, bevK: 0.9, spec: 0.55, n: [0.2, -0.1, 1] });
    F.ln(8 + hx, -105 + hy, 12 + hx, -99 + hy, S, 0.95); F.ln(-6 + hx, -100 + hy, -5 + hx, -92 + hy, S, 0.1);
    F.box(-7 + hx, -102 + hy, 19, 2, G, 0.62); F.ln(4 + hx, -102 + hy, 11 + hx, -102 + hy, G, 0.95); F.box(0 + hx, -100 + hy, 12, 2, V, 0);
    F.box(6 + hx, -98 + hy, 3, 9, G, 0.6); F.box(7 + hx, -98 + hy, 1, 8, V, 0); F.px(8 + hx, -98 + hy, G, 0.95); F.px(8 + hx, -94 + hy, G, 0.85); for (const y of [-96, -94, -92]) { F.px(3 + hx, y + hy, V, 0); F.px(11 + hx, y + hy, V, 0); }
    F.box(-7 + hx, -108 + hy, 18, 2, G, 0.7); F.ln(2 + hx, -108 + hy, 10 + hx, -108 + hy, G, 1); for (const [x, hh] of [[-6, 4], [-1.5, 5], [3, 7], [7.5, 5]]) F.poly([[x + hx - 1.6, -108 + hy], [x + hx + 1.6, -108 + hy], [x + hx, -108 - hh + hy]], G, { bev: 1, k: 1.15 }); F.px(3 + hx, -107 + hy, U, 0.9); F.px(-2 + hx, -107 + hy, U, 0.6); F.px(8 + hx, -107 + hy, U, 0.9);
    // hammer arm: elbow low, fist round the shaft in front of the chest
    F.cap(-2 + ox, -78 + up, 4.8, 0 + ox, -68, 4.6, S, met); F.ell(0 + ox, -67.5, 4.8, 4.8, S, { spec: 0.7 }); F.px(-1 + ox, -68, G, 0.9);
    F.cap(1 + ox, -68, 4.6, 8 + ox, -66, 3.9, S, met); F.ln(2 + ox, -71, 8 + ox, -69, S, 0.9); F.ell(10 + ox, -66, 4.4, 4.2, S, { spec: 0.7 }); F.ln(8 + ox, -65, 13 + ox, -65, S, 0.1); F.ln(8 + ox, -68, 13 + ox, -68, S, 0.1); F.ln(6 + ox, -62, 6 + ox, -70, G, 0.6);
  }
  return F.done([null, TRAMP.steel, TRAMP.gold, TRAMP.ivory, TRAMP.hide, TRAMP.blue, null, TRAMP.void], [[-1, 0], [0, -1]], '#ff9a6a', '#fff0d0');
}
/* the warhammer: banded oak shaft, flared striking face, back pick, gold top spike. Pivot at the hand */
function tHammer(a) {
  const F = tFig(96, 110, 70, 86), ca = cos(a), sa = sin(a), P = (t, q) => [ca * t - sa * q, sa * t + ca * q], S = 1, G = 2, O = 3, k0 = 54;
  F.cap(...P(-13, 0), 1.9, ...P(k0 - 6, 0), 1.9, O, { k: 1.2 }); for (const t of [-8, 8, 26, k0 - 14]) for (let q = -2; q <= 2; q++) { F.px(...P(t, q), G, 0.55 + q * 0.12); F.px(...P(t + 1, q), G, 0.4 + q * 0.1); } F.ell(...P(-15, 0), 2.8, 2.8, G, { spec: 0.6 });
  F.poly([P(k0 - 6, -7), P(k0 + 6, -7), P(k0, -22)], S, { bev: 1.5 }); F.poly([P(k0 + 10, -5), P(k0 + 10, 5), P(k0 + 22, 0)], G, { bev: 1.5 });
  F.poly([P(k0 - 10, -8), P(k0 - 11, 14), P(k0 + 11, 14), P(k0 + 10, -8)], S, { bev: 3, spec: 0.6 }); F.poly([P(k0 - 14, 14), P(k0 - 14, 19), P(k0 + 14, 19), P(k0 + 14, 14)], S, { bev: 1.6, k: 1.25, spec: 0.6 });
  for (let t = -10; t <= 10; t += 0.6) { F.px(...P(k0 + t, 6), G, 0.62 + t * 0.03); F.px(...P(k0 + t, 7), G, 0.3); F.px(...P(k0 + t, -8), G, 0.4); } F.ell(...P(k0, 0), 3.4, 3.4, G, { spec: 0.7 }); F.px(...P(k0, 0), G, 1);
  return F.done([null, TRAMP.steel, TRAMP.gold, TRAMP.oak, null, null, null, TRAMP.void], [[-1, 0], [0, -1]], '#ff9a6a', '#fff0d0');
}
/* pose frames are baked on demand and kept */
function tFrame(kind, a, b, c, d) { const key = kind + a + '.' + b + '.' + c + '.' + (d | 0); let f = TT.fr.get(key); if (!f) { f = kind === 'w' ? tWarrior(a, b, c, d) : kind === 'p' ? tPaladin(a, b, c, d) : kind === 'b' ? tBlade(-2.45 + a * 0.045) : tHammer(-2.32 + a * 0.07); TT.fr.set(key, f); } return f; }
/* cloth in the wind: columns streaming to the right, folds shaded per pixel and merged into runs */
function tCape(ax, ay, n, len, droop, lift, pal, rim, trim, ph, gust, boost, seed, torn) {
  const t = time, np = pal.length - 1;
  for (let j = 0; j < n; j++) {
    const u = j / (n - 1), env = min(1, j / 8), a = 0.34 * j - 2.8 * t + ph, wob = (sin(a) * 3.4 * gust + sin(a * 0.43 + 1.7 + ph) * 2.6) * u * env;
    const top = ay + u * u * droop + wob - sin(u * PI) * 2.5 * gust, tr = hash(floor(j / 3), seed);
    let bot = ay + len - u ** 1.25 * lift * (0.7 + 0.3 * gust) + wob * 1.25 + sin(a + 2.2) * 3.2 * u * env - (tr < torn ? (2 + tr / torn * 7 * (1 + torn * 2)) * (0.3 + u) : 0) - ((j * 5 + seed) % 7 === 0 ? 2 : 0);
    if (j > n - 7) bot -= (j - (n - 7)) ** 2 * 0.6;
    const y0 = round(top), y1 = round(bot), hgt = y1 - y0, x = round(ax + j); if (hgt < 2) continue;
    let q0 = -1, ys = y0; const kf = 0.4 * (0.3 + 0.7 * env), b0 = 0.5 + 0.12 * (1 - u) + boost, w2 = 0.12 * j - 0.7 * t + ph * 1.3;
    for (let y = y0; y < y1; y++) { const s = (y - y0) / hgt; let q = (b0 + kf * cos(a + s * 2.3 + 1.2 * sin(w2 + s * 2.4)) - 0.2 * s) * np + (x & 1 ? 0.2 : -0.2); q = q < 0 ? 0 : q > np ? np : (q + 0.5) | 0;
      if (q !== q0) { if (q0 >= 0) R(x, ys, 1, y - ys, pal[q0]); q0 = q; ys = y; } }
    R(x, ys, 1, y1 - ys, pal[q0]); R(x, y0, 1, 1, rim); if (hgt > 5) R(x, y1 - 2, 1, 1, trim); R(x, y1 - 1, 1, 1, pal[0]);
  }
}
/* tongues of flame along a line (screen space): dark at the root, bright at the tip, leaning with the wind */
function tFlames(x0, y0, x1, y1, n, k, C, drift, sd) { const t = time; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, m = sin(t * 9 + i * 2.7 + sd) + sin(t * 5.3 - i * 1.23 + sd * 2), hgt = round(k * (2.6 + m * 1.7 + sin(u * PI) * 2)); if (hgt < 1) continue;
    for (let j = 0; j < hgt; j++) { const v = j / hgt, w = v < 0.35 ? 3 : v < 0.7 ? 2 : 1; R(x - (w >> 1) + round(j * drift + sin(t * 11 + i + j * 0.8) * v * 1.4), y - j, w, 1, C[v < 0.28 ? 0 : v < 0.52 ? 1 : v < 0.82 ? 2 : 3]); } } }
/* 5x7 pixel capitals for the subtitle and the menu */
const TFNT = { A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], 2: [14, 17, 1, 2, 4, 8, 31], '·': [0, 0, 0, 4, 0, 0, 0], '-': [0, 0, 0, 14, 0, 0, 0], ' ': [0, 0, 0, 0, 0, 0, 0] };
const TACC = { 'Å': ['A', 4, 10], 'Ä': ['A', 10, 0], 'Ö': ['O', 10, 0] }, TTXC = new Map();
function tText(s, x, y, col, sh, n) { const key = s + col + sh; let c = TTXC.get(key); if (!c) { c = mk(s.length * 6 + 1, 10); const k = c.getContext('2d'); for (const [o, cl] of [[1, sh], [0, col]]) { if (!cl) continue; k.fillStyle = cl; [...s].forEach((ch, i) => { const ac = TACC[ch], gl = TFNT[ac ? ac[0] : ch] || TFNT[' ']; for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (gl[r] >> (4 - b) & 1) k.fillRect(i * 6 + b + o, r + 2 + o, 1, 1); if (ac) for (let r = 0; r < 2; r++) for (let b = 0; b < 5; b++) if (ac[r + 1] >> (4 - b) & 1) k.fillRect(i * 6 + b + o, r + o, 1, 1); }); } TTXC.set(key, c); }
  if (n == null || n >= s.length) g.drawImage(c, round(x), round(y) - 2); else if (n > 0) g.drawImage(c, 0, 0, n * 6, 10, round(x), round(y) - 2, n * 6, 10); return s.length * 6 - 1; }
/* ---------- building the layers ---------- */
const TSPR = { skull: ['..bccc...', '.bcdddc..', 'bcdddddc.', 'bcadcadc.', 'bcadcadc.', '.bcdadc..', '.bcccccb.', '..babab..', '...bbb...'],
  big: ['...ccdddd...', '..cddddddd..', '.cdddddeedd.', '.cddddddeed.', '.caaaddaaad.', '.caaaddaaac.', '.ccaddadacc.', '..cddaaddc..', '..cdcdcdcc..', '..babababa..', '...bcbcbc...'],
  helm: ['...cc....', '..cddc...', '.bcdddc..', '.bccdddc.', '.baaaadc.', '.bccdcdc.', '.bccdcc..', '..bbbb...'],
  shield: ['..bbbbb..', '.bcccccb.', 'bccdddccb', 'bcdcecdcb', 'bcdeeedcb', 'bcdcecdcb', 'bccdddccb', '.bcccccb.', '..bbbbb..'],
  kite: ['.bbbbbbb.', 'bcccdcccb', 'bccdddccb', 'bcdddddcb', 'bcccdcccb', 'bcccdcccb', '.bccdccb.', '.bccdccb.', '..bcdcb..', '..bcdcb..', '...bcb...', '....b....'],
  ribs: ['.c.d.d.d.c..', 'c.c.d.d.c.c.', 'c.c.d.d.c.c.', 'cbcbdbdbcbc.', 'c.c.c.c.c.c.', '.b.c.c.c.b..'],
  wheel: ['...bccccb...', '..cb.c..bc..', '.c..bc.b..c.', 'c....cb....c', 'ccccccccccc.', 'c...bc.b...c'] };
const TSTONE = ['#030206', '#07050c', '#0c0912', '#120e1a', '#1a1422', '#231a2c', '#2e2236', '#3a2c42', '#48384e', '#5a485e', '#70606e', '#8c7c86', '#b0a2a6'];
function buildTitle() {
  const { EX, EY, ER, KX, PX, M, V } = TT, SW = W + M * 2, SH = H + V * 2; TT.PY = round(tMound(PX));
  const lay = () => { const c = mk(SW, SH), x = c.getContext('2d'); x.translate(M, V); return [c, (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(round(a), round(b), max(1, round(w)), max(1, round(h))); }, x]; };
  const SKY = ['#04020a', '#090311', '#120518', '#1d071d', '#2c0920', '#420b21', '#5e0e22', '#821426', '#a81c28', '#d2302a', '#f0602c', '#ffae5c', '#ffe8b4'];
  // sky: violet-black zenith, a burning horizon, slow whorls, the corona with streamers
  TT.sky = paint(SW, SH, (x0, y0) => { const x = x0 - M, y = y0 - V, d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return 0; const hz = clamp((y - 40) / 170, 0, 1), sw = fbm(x * 0.008 + fbm(x * 0.02, y * 0.03) * 1.4, y * 0.02 + 4);
    return clamp(0.03 + 0.36 * hz ** 1.7 + (sw - 0.5) * 0.2 * (0.35 + hz) + (hash(x, y) > 0.9984 && y < 120 && d > 90 ? 0.3 : 0) + exp(-(d - ER) / 4) * 0.9 + exp(-(d - ER) / 20) * 0.55 * (0.62 + 0.38 * sin(a * 9 + sin(a * 3) * 2)) + exp(-(d - ER) / 75) * 0.34 * (0.8 + 0.2 * sin(a * 5 + 1)), 0, 1); }, SKY);
  // storm clouds, backlit: thin edges glow, the cores stay dark
  const cloud = (seed, h, dens, lo, hi, sc, lin) => paint(512, h, (x, y) => { const nz = xx => fbm(xx * sc + seed, y * sc * 2.6 + seed) * 0.72 + fbm(xx * sc * 3.3, y * sc * 7 + seed) * 0.28, u = x / 512, v = (nz(x) * (1 - u) + nz(x - 512) * u - dens) * (1 - (abs(y - h / 2) / (h / 2)) ** 2); if (v < 0.015) return -1; return clamp(lo + (hi - lo) * (lin * exp(-v * 16) + (1 - lin) * min(1, v * 3)) + (y / h) * 0.05, 0, 1); }, SKY);
  TT.cl = [cloud(3, 80, 0.5, 0.2, 0.5, 0.015, 0.75), cloud(11, 130, 0.5, 0.06, 0.62, 0.011, 0.92), cloud(23, 96, 0.43, 0.015, 0.36, 0.008, 0.95)];
  // 1: the far ridge, almost lost in the haze
  TT.l1 = paint(SW, SH, (x0, y0) => { const x = x0 - M, y = y0 - V, k = floor(x / 9), tw = hash(k, 5) < 0.3 ? 6 + hash(k, 6) * 16 - abs((x % 9 + 9) % 9 - 4) * (hash(k, 7) < 0.5 ? 3 : 0.4) : 0, top = 201 - fbm(x * 0.011, 5) * 30 - max(0, tw); if (y < top) return -1; return clamp(0.37 + (y - top) * 0.004 + (y - top < 1.5 ? 0.06 : 0), 0, 0.5); }, SKY);
  const tower = (r, x, base, hw, h, sp, T, f, wn) => { const top = base - h, li = x < EX ? 1 : -1;
    r(x - hw, top, hw * 2 + 1, h + 50, T[1]); r(li > 0 ? x - hw : x + hw - (hw >> 1), top, (hw >> 1) + 1, h + 50, T[0]); r(x + li * hw, top, 1, h + 50, T[2]);
    r(x - hw - 1, top - 2, hw * 2 + 3, 2, T[1]); r(x - hw - 1, top - 2, hw * 2 + 3, 1, T[2]); for (const s of [-1, 1]) { r(x + s * hw, top - 7, 1, 5, T[1]); r(x + s * hw, top - 8, 1, 1, T[2]); }
    for (let i = 0; i < sp; i++) { const w2 = floor(hw * (1 - i / sp) ** 1.2); r(x - w2, top - 3 - i, w2 * 2 + 1, 1, T[1]); if (w2 > 0) r(li > 0 ? x - w2 : x + 1, top - 3 - i, w2, 1, T[0]); r(x + li * w2, top - 3 - i, 1, 1, T[2]); if (w2 > 1 && i % 5 === 2) r(x - li * w2 - li, top - 3 - i, 1, 1, T[1]); }
    r(x, top - 3 - sp - 4, 1, 4, T[1]); r(x - 1, top - 3 - sp - 2, 3, 1, T[1]);
    for (let y = top + 5; y < base - 2; y += 11) { r(x - hw, y + 8, hw * 2 + 1, 1, T[0]); if (hw >= 3) for (const s of hw >= 7 ? [-3, 0, 3] : [-1, 1]) { if (hash(x + s, y) < wn) TT.wins.push([x + s, y, hash(y, x + s) * 6, f, hw >= 7 ? 3 : 2]); else r(x + s, y, 1, hw >= 7 ? 3 : 2, T[0]); } } };
  const house = (r, x, base, hw, h, T, f) => { const top = base - h, li = x < EX ? 1 : -1; r(x - hw, top, hw * 2 + 1, h + 50, T[1]); r(li > 0 ? x - hw : x + 1, top, hw, h + 50, T[0]); r(x + li * hw, top, 1, h + 50, T[2]);
    for (let i = 0; i <= hw; i++) { r(x - hw + i, top - i - 1, (hw - i) * 2 + 1, 1, T[1]); r(li > 0 ? x + hw - i : x - hw + i, top - i - 1, 1, 1, T[2]); } r(x - li * (hw >> 1), top - hw - 1, 1, 4, T[1]); if (hash(x, base) < 0.6) TT.wins.push([x + (hash(x, 1) < 0.5 ? -2 : 2), top + 3 + floor(hash(x, 2) * max(1, h - 8)), hash(x, 3) * 6, f, 2]); };
  const town = (seed, n, base, hmin, hmax, T, f, skip) => { const [c, r, cx0] = lay(); for (let k = 0; k < n; k++) { const x = round(-M + (k + hash(k, seed) * 0.9) / n * SW), hh = hmin + hash(k, seed + 2) * (hmax - hmin); if (skip && skip(x)) continue; if (hash(k, seed + 1) < 0.36) tower(r, x, base, 2 + floor(hash(k, seed + 3) * 4), hh * 1.5, 8 + hash(k, seed + 4) * 22, T, f, 0.3); else house(r, x, base, 4 + floor(hash(k, seed + 5) * 6), hh * 0.7, T, f); }
    for (let x = -M; x < W + M; x++) { const y = base - 6 - fbm(x * 0.05, seed) * 9; r(x, y, 1, SH, T[1]); if (x % 5 === 0) r(x, y - 2, 1, 2, T[1]); } return [c, r, cx0]; };
  // 2: the mid city, redder and lighter; 3: the near city and the cathedral
  TT.l2 = town(501, 34, 212, 22, 56, ['#3a0a1b', '#4c0c1f', '#6c1024', '#8a1626'], 0.36)[0];
  { const T = ['#0a030a', '#15050f', '#3a0a18', '#6a1022'], f = 0.56, [c, r, cx] = town(601, 22, 224, 16, 40, T, f, x => x > 138 && x < 262); TT.l3 = c;
    const x0 = 150, base = 224; // cathedral: west towers, gable with a rose, nave with clerestory, piers, flying buttresses and a fleche
    r(x0 + 46, base - 46, 52, 60, T[1]); r(x0 + 46, base - 46, 52, 1, T[2]); for (let i = 0; i < 8; i++) r(x0 + 46, base - 47 - i, 52 - i * 0, 1, i < 7 ? T[1] : T[2]); for (let x = x0 + 48; x < x0 + 98; x += 4) r(x, base - 56, 1, 2, T[1]);
    for (let x = x0 + 50; x < x0 + 96; x += 6) { if (hash(x, 9) < 0.7) TT.wins.push([x, base - 42, hash(x, 4) * 6, f, 5]); else r(x, base - 42, 1, 5, T[0]); r(x - 1, base - 37, 3, 1, T[0]); }
    r(x0 + 44, base - 26, 60, 40, T[1]); r(x0 + 44, base - 26, 60, 1, T[2]); for (let x = x0 + 50; x <= x0 + 102; x += 10) { r(x, base - 40, 2, 50, T[1]); r(x + 1, base - 40, 1, 50, T[2]); r(x, base - 45, 1, 5, T[1]); line(cx, x, base - 38, x - 5, base - 46, T[1], 1); line(cx, x + 1, base - 32, x - 4, base - 40, T[0], 1); if (hash(x, 2) < 0.6) TT.wins.push([x + 5, base - 20, hash(x, 8) * 6, f, 4]); }
    r(x0 + 98, base - 40, 8, 50, T[1]); for (let i = 0; i < 6; i++) r(x0 + 98 + i, base - 41 - i, 8 - i * 1.4, 1, T[1]); r(x0 + 105, base - 40, 1, 50, T[2]);
    for (let i = 0; i < 46; i++) { const w2 = i < 6 ? 3 : i < 30 ? 2 - (i > 18) : 0; r(x0 + 82 - w2, base - 56 - i, w2 * 2 + 1, 1, T[1]); r(x0 + 82 + w2, base - 56 - i, 1, 1, T[2]); } r(x0 + 81, base - 98, 3, 1, T[1]);
    r(x0 + 17, base - 58, 15, 70, T[1]); for (let i = 0; i < 9; i++) { r(x0 + 17 + i, base - 59 - i, 15 - i * 2, 1, T[1]); r(x0 + 31 - i, base - 59 - i, 1, 1, T[2]); } r(x0 + 24, base - 71, 1, 4, T[1]);
    tower(r, x0 + 10, base, 8, 74, 42, T, f, 0.55); tower(r, x0 + 38, base, 8, 74, 42, T, f, 0.55);
    for (let i = 0; i < 9; i++) { const w2 = i < 5 ? 2 + (i > 1) : 3; r(x0 + 24 - w2, base - 14 + i, w2 * 2 + 1, 1, T[0]); } r(x0 + 23, base - 16, 3, 2, T[0]); for (const tx of [x0 + 10, x0 + 38]) { r(tx - 2, base - 70, 2, 6, T[0]); r(tx + 1, base - 70, 2, 6, T[0]); }
    TT.rose = [x0 + 24, base - 44]; for (let a = 0; a < 16; a++) r(x0 + 24 + round(cos(a * PI / 8) * 5), base - 44 + round(sin(a * PI / 8) * 5), 1, 1, T[0]); }
  TT.smoke = [[52, 196, 0.36, 1], [128, 201, 0.36, 2.3], [404, 198, 0.36, 4.1], [26, 208, 0.56, 5.2], [448, 204, 0.36, 6.6]];
  TT.puff = [3, 5, 7, 10].map(rd => { const c = mk(rd * 2 + 1, rd * 2 + 1), x = c.getContext('2d'); for (let y = -rd; y <= rd; y++) for (let xx = -rd; xx <= rd; xx++) { const d = hypot(xx, y) / rd; if (d > 1 || (d > 0.62 && (xx + y & 1)) || (d > 0.86 && (y & 1))) continue; x.fillStyle = y < -rd * 0.2 && xx > -rd * 0.3 ? '#3a0a1b' : '#1d071d'; x.fillRect(xx + rd, y + rd, 1, 1); } return c; });
  // the plain: a ground plane in perspective with blood pools that mirror the eclipse; drawn in sheared strips
  TT.plain = paint(SW, 72, (x0, rr) => { const x = x0 - M, d = rr / 72, px = (x - 240) / (0.28 + 0.72 * d), p = fbm(px * 0.016 + 3, d * 5 + 3); let v = 0.07 + 0.07 * d + (fbm(px * 0.03 + 9, d * 9) - 0.5) * 0.16 + (1 - d) * 0.2; if (p > 0.6) v += 0.08 + 0.55 * exp(-abs(x - EX) / (26 + 90 * d)) * (1 - d * 0.5); if (floor(d * d * 46) % 4 === 0) v -= 0.03; return clamp(v, 0.02, 0.8); }, RED);
  // 4: things standing on the plain: a broken wall, crosses, a gallows
  { const [c, r, cx] = lay(), K = '#07030a', K2 = '#12050e', E = '#6a1022'; TT.l4 = c;
    for (let x = 190; x < 236; x++) { const hh = 14 + floor(fbm(x * 0.2, 2) * 12) - (x > 204 && x < 216 ? 10 - abs(x - 210) * 1.2 : 0); r(x, 236 - hh, 1, hh + 20, (x + floor(hh / 4)) % 7 === 0 ? K : K2); r(x, 236 - hh, 1, 1, E); } r(236, 216, 1, 40, E);
    for (const [x, hh, ln] of [[150, 16, 2], [166, 12, -2], [178, 18, 1], [246, 15, -1], [258, 11, 2]]) { line(cx, x, 240, x + ln, 240 - hh, K, 2); r(x + ln * 0.7 - 3, 240 - hh * 0.72, 7, 2, K); r(x + ln + 1, 240 - hh, 1, hh, E); }
    r(104, 206, 2, 40, K); r(104, 206, 22, 2, K); line(cx, 106, 214, 112, 207, K, 1); r(122, 208, 1, 7, K2); r(121, 215, 3, 4, K); r(120, 219, 5, 7, K); r(105, 206, 21, 1, E); }
  // the mound of the fallen: a heap with real things in it, lit along the side that faces the ring
  TT.hill = paint(SW, SH, (x0, y0) => { const x = x0 - M, y = y0 - V, m = tMound(x), e = y - m; if (e < 0) return -1; const lit = exp(-abs(x - EX) / 120), sl = tMound(x + 2) - tMound(x - 2), face = clamp(0.5 + (x < EX ? -sl : sl) * 0.2, 0, 1); if (e < 1) return 0.3 + 0.45 * lit * face; if (e < 3) return 0.15 + 0.22 * lit * face;
    return clamp(0.1 + (fbm(x * 0.09, y * 0.12) - 0.5) * 0.18 + (fbm(x * 0.3, y * 0.3) > 0.62 ? 0.05 : 0) - e * 0.0013 + 0.06 * lit, 0.02, 0.3); }, RED);
  { const c = TT.hill.getContext('2d'); c.translate(M, V); const F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x), round(y), w, h); };
    const PALS = [['#0a0408', '#3a161c', '#6e3230', '#a8644e', '#e8b890'], ['#06050a', '#16121e', '#2c263a', '#4e4662', '#9088aa'], ['#0a0306', '#2e0610', '#5c0c18', '#8c1420', '#c82830']], DIM = [['#070308', '#1c0a12', '#32141c', '#4e2226', '#6c3a34'], ['#050409', '#0e0b14', '#1a1622', '#2a2436', '#3e3850'], ['#070206', '#16040a', '#2a0610', '#420a16', '#5c0e1c']];
    const stamp = (map, x, y, pal, flip, cut) => { for (let rr = 0; rr < map.length - cut; rr++) for (let q = 0; q < map[rr].length; q++) { const ch = map[rr][flip ? map[rr].length - 1 - q : q]; if (ch !== '.') F(x + q, y + rr, 1, 1, pal[ch.charCodeAt(0) - 97]); } };
    const KIND = [['big', 0], ['skull', 0], ['helm', 1], ['kite', 1], ['shield', 1], ['ribs', 0], ['wheel', 1], ['skull', 0], ['kite', 2]];
    for (let k = 0; k < 96; k++) { const x = KX + (hash(k, 321) - 0.62) * 350, dp = hash(k, 322) ** 1.5 * 50, y = tMound(x) - 4 + dp; if (y > H + 6 || (abs(x - KX + 4) < 18 || abs(x - PX + 4) < 18) && dp < 8) continue; const kd = KIND[floor(hash(k, 323) * KIND.length)], deep = dp > 11, fl = hash(k, 324) < 0.5;
      F(x + (x < EX ? -5 : 4), y + 6, 9, 2, 'rgba(3,1,6,0.5)'); stamp(TSPR[kd[0]], x, y, (deep ? DIM : PALS)[kd[1]], fl, deep ? 0 : floor(hash(k, 325) * 3));
      if (k % 4 === 1) { const a = hash(k, 326) * 3; line(c, x + 9, y + 5, x + 9 + cos(a) * 14, y + 5 - abs(sin(a)) * 6, deep ? '#1a1622' : '#4e4662', 2); line(c, x + 9, y + 5, x + 9 + cos(a) * 14, y + 5 - abs(sin(a)) * 6, deep ? '#2a2436' : '#9088aa', 1); F(x + 9 + cos(a) * 3 - 1, y + 2, 2, 6, deep ? '#32141c' : '#9a4226'); }
      if (k % 5 === 2) for (let i = 0; i < 4; i++) F(x + 11 + i * 2, y + 1 + (i & 1), 1, 6 - i, deep ? '#32141c' : '#a8644e'); }
    for (let k = 0; k < 18; k++) { const x = KX + (hash(k, 331) - 0.6) * 320, y = tMound(x), lean = (hash(k, 332) - 0.4) * 14, len = 14 + hash(k, 333) * 34; if (abs(x - KX) < 34 || abs(x - PX) < 30) continue; line(c, x, y + 3, x + lean, y - len, '#07030a', 2); line(c, x + (x < EX ? 1 : 0), y + 3, x + lean + (x < EX ? 1 : 0), y - len, '#8e1e24', 1);
      if (k % 3 === 0) { line(c, x + lean * 0.8 - 4, y - len * 0.8, x + lean * 0.8 + 5, y - len * 0.8 - 1, '#07030a', 2); F(x + lean * 0.8 - 4, y - len * 0.8 - 1, 9, 1, '#9a4226'); F(x + lean - 1, y - len - 3, 3, 3, '#07030a'); } else if (k % 3 === 1) { F(x + lean - 1, y - len - 6, 3, 7, '#16121e'); F(x + lean + (x < EX ? 1 : -1), y - len - 6, 1, 6, '#d2302a'); } else for (let i = 0; i < 9; i++) { F(x + lean + 1 + i, y - len + 1 + (i >> 2), 1, 8 - i + (i % 3), i % 3 ? '#4a0a14' : '#6e0e1a'); F(x + lean + 1 + i, y - len + 1 + (i >> 2), 1, 1, '#b81e2c'); } }
    c.fillStyle = 'rgba(3,1,6,0.6)'; for (let x = KX - 12; x < KX + 80; x++) c.fillRect(x, round(tMound(x)) + 1, 1, round(2 + 7 * (1 - (x - KX + 12) / 92))); for (let x = PX + 12; x > PX - 70; x--) c.fillRect(x, round(tMound(x)) + 1, 1, round(2 + 7 * (1 - (PX + 12 - x) / 82))); }
  // foreground A: rubble and stakes along the bottom edge; B: close to the lens, a ruined arch on the right, soft-edged
  { const [c, r, cx] = lay(), K = '#030104', E = '#3a0a16'; TT.fa = c;
    for (let x = -M; x < W + M; x++) { const hh = 3 + floor(fbm(x * 0.07, 3) * 11) + (hash(x, 9) < 0.07 ? 6 : 0) + (x > 150 && x < 246 ? 7 - abs(x - 198) * 0.14 : 0); r(x, H - hh, 1, hh + V, K); r(x, H - hh, 1, 1, E); }
    const pole = (x, lean, len, kind) => { line(cx, x, H, x + lean, H - len, K, 2); line(cx, x + 1, H, x + lean + 1, H - len, E, 1); const tx = x + lean, ty = H - len; if (kind === 1) { r(tx - 5, ty + 8, 12, 2, K); r(tx - 5, ty + 8, 12, 1, E); } else if (kind === 2) { stamp2(r, TSPR.big, tx - 5, ty - 9); } else { r(tx - 1, ty - 6, 3, 7, K); r(tx + 1, ty - 6, 1, 6, E); } };
    function stamp2(rr, map, x, y) { for (let j = 0; j < map.length; j++) for (let q = 0; q < map[j].length; q++) if (map[j][q] !== '.') rr(x + q, y + j, 1, 1, map[j][q] === 'a' ? '#5a0c14' : map[j][q] > 'c' ? '#1c0810' : K); }
    pole(160, -5, 30, 1); pole(176, 4, 22, 0); pole(232, -2, 18, 1); pole(248, 3, 26, 2); pole(6, 3, 18, 0); }
  { const [c, r] = lay(), K = '#020103', E = '#2a0812'; TT.fb = c;
    const edge = y => y < 70 ? 452 - (70 - y) ** 1.35 * 0.36 : 452 + (y > 200 ? (y - 200) * -0.1 : 0) + (hash(floor(y / 5), 4) < 0.3 ? 2 : 0);
    for (let y = -V; y < H + V; y++) { const e = round(edge(y)); r(e, y, SW, 1, K); r(e - 1, y, 1, 1, (y & 1) ? K : E); if (y % 2 === 0) r(e - 2, y, 1, 1, K); if (y % 9 === 0) r(e + 1, y, 14 + hash(y, 1) * 20, 1, E); }
    for (let x = -M; x < W + M; x++) { const hh = (x > 392 ? 10 + (x - 392) * 0.34 + fbm(x * 0.1, 7) * 12 : 0) + (x < 12 ? 10 - x * 0.6 : 0); if (hh > 0) { r(x, H + V - hh - 2, 1, hh + 4, K); if ((x & 1) === 0) r(x, H + V - hh - 3, 1, 1, K); } }
    for (const [x, len, ln] of [[414, 74, -7], [430, 52, 5]]) for (let i = 0; i < len; i++) { const xx = x + ln * i / len; r(xx - 1, H + V - i, 4, 1, K); if (i & 1) r(xx - 2, H + V - i, 1, 1, K); r(xx + 2, H + V - i, 1, 1, E); } }
  // menu tablet: carved stone in an iron frame, a skull over crossed bones, candle stubs on the corners
  { const PW = TM.PW, PH = TM.PH; TT.panel = paint(PW, PH + 12, (x, y0) => { const y = y0 - 12; if (y < 0) return -1; const bx = min(x, PW - 1 - x), by = min(y, PH - 1 - y), b = min(bx, by); if (b < 1) return 0.04; const cr = abs(fbm(x * 0.11, y * 0.16 + 5) - 0.5) < 0.012 ? -0.08 : 0, n = (fbm(x * 0.2, y * 0.2) - 0.5) * 0.1 + (hash(x, y) - 0.5) * 0.03;
      if (b < 4) return clamp((b === 1 ? 0.46 : b === 3 ? 0.16 : 0.3) + (by < bx ? (y < PH / 2 ? 0.08 : -0.1) : (x < PW / 2 ? 0.03 : -0.06)) + n * 0.5, 0, 1); if (b < 5) return y < PH / 2 && by < bx || x < PW / 2 && bx <= by ? 0.05 : 0.4;
      const ry = (y - 5) % 14; return clamp(0.17 + n + cr + (ry === 13 ? -0.1 : ry === 0 ? 0.05 : 0) - (y / PH) * 0.04, 0.03, 1); }, TSTONE);
    const c = TT.panel.getContext('2d'), F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    for (const [x, y] of [[0, 12], [PW - 7, 12], [0, PH + 5], [PW - 7, PH + 5]]) { F(x, y, 7, 7, '#1a1422'); F(x + 1, y + 1, 5, 5, '#48384e'); F(x + 1, y + 1, 5, 1, '#8c7c86'); F(x + 1, y + 1, 1, 5, '#70606e'); F(x + 3, y + 3, 1, 1, '#b0a2a6'); F(x + 2, y + 5, 4, 1, '#231a2c'); }
    const cxm = PW >> 1; line(c, cxm - 12, 7, cxm + 11, 15, '#6e665a', 2); line(c, cxm + 11, 7, cxm - 12, 15, '#a09684', 2); for (const [x, y] of [[cxm - 13, 6], [cxm + 11, 6], [cxm - 13, 15], [cxm + 11, 15]]) F(x, y, 3, 2, '#c8bfae');
    const BP = ['#0a0408', '#4a3c36', '#8a7c6a', '#c8bfae', '#f4ecd8']; TSPR.big.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') F(cxm - 6 + i, 3 + j, 1, 1, BP[ch.charCodeAt(0) - 97]); }));
    for (const [x, len] of [[14, 5], [15, 3], [PW - 22, 7], [PW - 21, 4], [44, 3], [PW - 48, 2]]) { F(x, 13, 1, len, '#7a0a10'); F(x, 13 + len, 1, 1, '#c01c22'); } F(10, 12, 14, 1, '#7a0a10'); F(PW - 26, 12, 9, 1, '#7a0a10'); }
  for (let i = 0; i < 10; i++) TT.crows.push({ a: hash(i, 341) * 6.28, r: 26 + hash(i, 342) * 60, s: (0.12 + hash(i, 343) * 0.16) * (i % 2 ? 1 : -1), y: hash(i, 344) * 30, p: hash(i, 345) * 6, big: i < 3 });
  for (let i = 0; i < 110; i++) TT.ash.push({ x: hash(i, 351) * (W + 80), y: hash(i, 352) * (H + 20), v: 5 + hash(i, 353) * 20, w: 8 + hash(i, 354) * 34, p: hash(i, 355) * 6, z: i % 4 });
  for (let i = 0; i < 64; i++) TT.emb.push({ x: 150 + hash(i, 361) * 330, s: 10 + hash(i, 362) * 22, p: hash(i, 363), w: 6 + hash(i, 364) * 26, z: i % 3 });
  for (let i = 0; i < 80; i++) TT.rain.push({ x: hash(i, 371) * (W + 90), y: hash(i, 372) * (H + 20), v: 230 + hash(i, 373) * 150, l: 4 + floor(hash(i, 374) * 6), z: i % 3 === 0 });
  for (let b = 0; b < 4; b++) { tFrame('w', b, 0, 0, 0); tFrame('w', b, 0, 0, 1); tFrame('p', b, 0, 0, 0); tFrame('p', b, 0, 0, 1); } tFrame('b', 0); tFrame('h', 0);
  tLogoBuild();
}
/* the word as broad-nib pen strokes, hardened to pixels: bone above, blood below, bevel, outline, shadow */
const TG = { A: { w: 12.2, s: [[[5.6, 16.9], [7.2, 15.4], [7.2, 1.5], [8.4, 0.2], [9.4, 1.2]], [[6.9, 15.6], [4.0, 11.5], [1.9, 6.8], [1.0, 3.2], [1.1, 1.6], [2.2, 0.3], [3.1, 1.2]], [[5.8, 16.8], [3.0, 17.5], [0.6, 16.6], [-0.9, 14.9], [-0.5, 13.6]], [[1.6, 6.4], [7.2, 7.4]]] },
  s: { w: 7.4, s: [[[5.7, 8.3], [4.5, 9.9], [2.4, 9.7], [1.3, 8.5], [1.5, 6.8], [4.7, 3.9], [5.1, 2.2], [4.1, 0.5], [1.9, 0.3], [0.5, 1.9]]] },
  k: { w: 7.8, s: [[[0.2, 16.6], [1.5, 15.3], [1.5, 1.5], [2.6, 0.3], [3.4, 1.1]], [[1.5, 6.2], [3.6, 9.2], [4.9, 9.9], [5.7, 8.8], [3.2, 5.7], [5.2, 1.5], [6.3, 0.3], [7.1, 1.1]]] },
  f: { w: 6.2, s: [[[5.9, 15.3], [4.7, 17.1], [3.0, 17.2], [1.7, 15.8], [1.7, 1.5], [2.8, 0.3], [3.6, 1.1]], [[-0.5, 9.3], [4.6, 10.1]]] },
  a: { w: 8.5, s: [[[1.0, 8.6], [2.6, 10.0], [5.7, 9.0], [5.7, 1.5], [6.8, 0.3], [7.6, 1.1]], [[5.7, 5.4], [2.9, 6.3], [1.5, 5.0], [1.5, 1.6], [2.6, 0.4], [5.7, 3.0]]] },
  l: { w: 4.6, s: [[[0.2, 16.6], [1.5, 15.3], [1.5, 1.5], [2.6, 0.3], [3.4, 1.1]], [[0.5, 9.7], [1.5, 8.7]]] } };
const TM = { sel: 0, hover: -1, y: 0, FX: 16, FY: 176, PW: 130, PH: 54, LX: 14, LY: 4, U: 4, items: [['EN SPELARE', 'ENTER'], ['TVÅ SPELARE', '2'], ['KONTROLLER', 'K']] };
function tLogoBuild() {
  const S = TM.U, pad = 4, nw = 2.5, na = 40 * PI / 180, nx = cos(na) * nw / 2, ny = sin(na) * nw / 2; let wu = 0; for (const ch of 'Askfall') wu += TG[ch].w + 0.7; wu -= 0.7;
  const cw = Math.ceil((wu + 2.2) * S) + pad * 2, chh = Math.ceil(18.4 * S) + pad * 2, m = mk(cw, chh), mx = m.getContext('2d'), X0 = pad + 1.8 * S, Y0 = pad + 17.9 * S; mx.fillStyle = '#fff'; TT.drips = []; let gx = 0;
  for (const ch of 'Askfall') { for (const st of TG[ch].s) { for (let i = 0; i + 1 < st.length; i++) { const p = st[i], q = st[i + 1]; mx.beginPath(); mx.moveTo(X0 + (gx + p[0] - nx) * S, Y0 - (p[1] - ny) * S); mx.lineTo(X0 + (gx + p[0] + nx) * S, Y0 - (p[1] + ny) * S); mx.lineTo(X0 + (gx + q[0] + nx) * S, Y0 - (q[1] + ny) * S); mx.lineTo(X0 + (gx + q[0] - nx) * S, Y0 - (q[1] - ny) * S); mx.fill(); }
      for (const p of st) if (p[1] < 0.6 && p[1] > 0.1) { const h1 = hash(gx + p[0], 5); TT.drips.push({ x: round((1.8 + gx + p[0]) * S), y: round(17.9 * S) - 1, len: 4 + h1 * 15, T: 5 + hash(gx, p[0]) * 6, ph: hash(p[0], gx + 3) }); } }
    gx += TG[ch].w + 0.7; }
  TT.drips.push({ x: round(1.2 * S), y: round(4.6 * S), len: 8, T: 7.3, ph: 0.4 }, { x: round((1.8 + 12.9 + 2.9) * S), y: round(17.9 * S), len: 10, T: 6.1, ph: 0.8 }, { x: round((1.8 + 12.9 + 8.1 + 8.5 - 0.4) * S), y: round(9.4 * S), len: 6, T: 8.2, ph: 0.1 });
  const im = mx.getImageData(0, 0, cw, chh), d = im.data, Mk = (x, y) => x >= 0 && y >= 0 && x < cw && y < chh && d[(y * cw + x) * 4 + 3] > 120;
  const out = mk(cw, chh), ox = out.getContext('2d'), fi = ox.createImageData(cw, chh), o = fi.data, LR = ['#fff6e6', '#f2e4ce', '#dcc8b0', '#c8a890', '#b86452', '#c01c22', '#a01219', '#7a0a10', '#56060b'].map(hex), set = (i, c, a) => { o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = a; };
  for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) { const i = (y * cw + x) * 4; if (!Mk(x, y)) { let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (Mk(x + dx, y + dy)) { near = true; break; } if (near) set(i, [10, 2, 6], 255); else if (Mk(x - 2, y - 2) || Mk(x - 1, y - 2) || Mk(x - 2, y - 3)) set(i, [4, 1, 4], 170); continue; }
    const v = (y - pad) / (18.4 * S) + (fbm(x * 0.1, y * 0.1) - 0.5) * 0.26, q = clamp(floor(v * 9 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.9), 0, 8); let c = LR[q];
    if (!Mk(x - 1, y - 1) || !Mk(x, y - 1)) c = q < 4 ? [255, 255, 255] : [255, 140, 112]; else if (!Mk(x + 1, y + 1) || !Mk(x + 1, y)) c = [c[0] * 0.5, c[1] * 0.45, c[2] * 0.5]; else if (q < 4 && hash(x, y) < 0.06) c = LR[q + 1]; set(i, c, 255); }
  ox.putImageData(fi, 0, 0); TT.logo = out; TT.lpad = pad; TT.lw = cw; TT.lh = chh;
  const wc = TT.logoW = mk(cw, chh), wx = wc.getContext('2d'); wx.drawImage(out, 0, 0); wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#fff'; wx.fillRect(0, 0, cw, chh);
}
/* ---------- one frame ---------- */
function tBolt(x0, x1) { let x = x0 + random() * (x1 - x0), y = -6; const pts = [[x, y]]; while (y < 160) { y += 6 + random() * 12; x += (random() - 0.5) * 26; pts.push([x, y]); if (random() < 0.25) pts.push([x + (random() - 0.5) * 40, y + 14], [x, y]); } TT.bolt = { pts, life: 0.6 }; TT.W.flare = 1; TT.W.hd2 = TT.P.hd2 = time + 1.3; TT.shake = max(TT.shake, 1.5); try { sfx.thunder(); } catch (e) { } }
function drawTitle() {
  if (!TT.sky) buildTitle();
  const T = TT, { M, V, ER, W: WS, P: PS } = T, t = time; if (T.t0 < 0) { T.t0 = t; T.last = t; }
  const dt = clamp(t - T.last, 0, 0.1), ti = t - T.t0, intro = ti < 5.2; T.last = t;
  // ---- timers: the staged opening first, then events on long timers ----
  if (intro) { if (ti > 2.6 && !T.iA) { T.iA = 1; tBolt(60, 150); } if (ti > 3.4 && !T.iB) { T.iB = 1; tBolt(150, 240); } }
  else { T.boltT -= dt; if (T.boltT <= 0) { T.boltT = 6 + random() * 8; tBolt(20, 250); }
    T.bellT -= dt; if (T.bellT <= 0) { T.bellT = 34 + random() * 16; T.toll = 1; T.burst = t; T.shake = max(T.shake, 2.5); try { sfx.bell(); } catch (e) { } }
    T.gustT -= dt; if (T.gustT <= 0) { T.gustT = 13 + random() * 10; T.gust = 1; } }
  if (ti > 3.5 && !T.struck) { T.struck = true; T.flash = 1; T.shake = 6; T.W.flare = 1; try { sfx.boom(); } catch (e) { } }
  T.toll = max(0, T.toll - dt * 0.45); T.gust = max(0, T.gust - dt * 0.3); T.flash = max(0, T.flash - dt * 2.4); T.shake = max(0, T.shake - dt * 9); WS.flare = max(0, WS.flare - dt * 0.7);
  let strobe = 0; if (T.bolt && T.bolt.life > 0) { T.bolt.life -= dt; const u = max(0, T.bolt.life) / 0.6; strobe = u * u * (0.55 + 0.45 * cos(u * 19)); } T.strobe = strobe;
  // gestures: each hero picks something small to do now and then
  for (const S of [WS, PS]) { S.gt -= dt; if (S.gt <= 0) { S.g = 1 + floor(random() * 4); S.g0 = t; S.gd = S.g === 3 ? 2.6 : 3.4; S.gt = S.gd + 5 + random() * 8; if (S.g === 4) S.ws ^= 1; if (S === PS && S.g === 4) S.glint = t; if (S === WS && S.g === 3) S.flare = 1; }
    const u = S.g ? (t - S.g0) / S.gd : 2, on = u >= 0 && u < 1; S.hd = t < (S.hd2 || 0) ? 2 : on && S.g === 1 ? 1 : on && S.g === 2 ? 2 : 0; S.wp = on && S.g === 3 ? round(sin(u * PI) * 2) : t < (S.hd2 || 0) ? 1 : 0; if (!on) S.g = S.g === 4 ? 4 : 0;
    S.b = round((0.5 - 0.5 * cos((t * (S === WS ? 0.23 : 0.2) + (S === WS ? 0 : 0.4)) * PI * 2)) * 3); }
  // ---- camera: slow drift, the pointer, a push-in that settles, shake ----
  T.cx += (T.mx * 7 - T.cx) * min(1, dt * 2.5); T.cy += (T.my * 4 - T.cy) * min(1, dt * 2.5);
  const camx = sin(t * 0.2) * 4 + sin(t * 0.07) * 1.5 + T.cx, camy = sin(t * 0.13) * 1.2 + T.cy, push = (1 - ease(clamp(ti / 7, 0, 1))) + sin(t * 0.09) * 0.12, shx = T.shake > 0.2 ? round((random() - 0.5) * T.shake) : 0, shy = T.shake > 0.2 ? round((random() - 0.5) * T.shake) : 0;
  const OX = f => round(-camx * f) + shx, OY = (f, py = 0) => round(-camy * f * 0.5 + py) + shy, D = (img, f, py) => g.drawImage(img, -M + OX(f), -V + OY(f, py));
  const gust = clamp(0.62 + 0.38 * sin(t * 0.5) * sin(t * 0.17 + 1) + T.gust * 0.6, 0.2, 1.5), fl = 0.5 + 0.3 * sin(t * 0.9) + 0.12 * sin(t * 5.3), ign = clamp((ti - 0.6) / 1.6, 0, 1), bo = strobe * 0.25;
  const EX = T.EX + OX(0.06), EY = T.EY + OY(0.06, -push * 3);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; D(T.sky, 0.06, -push * 3);
  // god rays turning slowly behind the clouds
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2 + t * 0.035 + sin(i * 2.3) * 0.2, wd = 0.022 + 0.04 * hash(i, 5), len = 150 + 150 * hash(i, 6) + 24 * sin(t * 0.6 + i); g.fillStyle = `rgba(255,70,30,${(0.035 + 0.035 * fl) * ign})`; g.beginPath(); g.moveTo(EX + cos(a - wd) * ER, EY + sin(a - wd) * ER); g.lineTo(EX + cos(a + wd) * ER, EY + sin(a + wd) * ER); g.lineTo(EX + cos(a + wd * 2.6) * len, EY + sin(a + wd * 2.6) * len); g.lineTo(EX + cos(a - wd * 2.6) * len, EY + sin(a - wd * 2.6) * len); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.7; tile(T.cl[0], -t * 2.2 + camx * 0.1, 30 + OY(0.1, -push * 3)); g.globalAlpha = 1;
  g.globalAlpha = 0.86; tile(T.cl[1], -t * 5 + camx * 0.16, -16 + OY(0.16, -push * 3)); g.globalAlpha = 1;
  if (strobe > 0.02) { g.fillStyle = `rgba(255,150,130,${0.3 * strobe})`; g.fillRect(0, 0, W, H); const P0 = T.bolt.pts, bx = OX(0.15); if (T.bolt.life > 0.33) for (let i = 0; i + 1 < P0.length; i++) { line(g, P0[i][0] + 1 + bx, P0[i][1], P0[i + 1][0] + 1 + bx, P0[i + 1][1], '#ff6a5a', 2); line(g, P0[i][0] + bx, P0[i][1], P0[i + 1][0] + bx, P0[i + 1][1], '#fff0e8', 1); } glow(P0[0][0], 20, 140, 'rgba(255,130,120,0.9)', 0.5 * strobe); }
  glow(EX, EY, 180, 'rgba(255,50,20,0.7)', (0.24 + 0.1 * fl) * ign); glow(EX, EY, ER + 28, 'rgba(255,170,90,0.9)', (0.18 + 0.1 * fl) * ign);
  // corona: flames round the black disc (they catch fire around the ring in the opening), prominences, the diamond
  for (let i = 0; i < 72; i++) { if (i / 72 > ign) break; const a = i / 72 * PI * 2 - 2.2, l = 3 + 5 * (sin(t * 2.3 + i * 1.7) * 0.5 + 0.5) + 9 * max(0, sin(t * 0.7 + i * 0.37)) ** 3 + (ign < 1 && i / 72 > ign - 0.06 ? 8 : 0), ca = cos(a + sin(t + i) * 0.04), sa = sin(a + sin(t + i) * 0.04); line(g, EX + ca * (ER - 1), EY + sa * (ER - 1), EX + ca * (ER + l), EY + sa * (ER + l), i % 3 ? '#ffae5c' : '#ffe8b4', 2); line(g, EX + ca * (ER + l), EY + sa * (ER + l), EX + ca * (ER + l * 1.7), EY + sa * (ER + l * 1.7), '#f0602c', 1); }
  g.fillStyle = '#040206'; g.beginPath(); g.arc(EX, EY, ER - 1, 0, PI * 2); g.fill();
  if (ign > 0) { const a = ign < 1 ? ign * PI * 2 - 2.2 : -2.4 + sin(t * 0.17) * 0.3, fx = EX + cos(a) * (ER - 1), fy = EY + sin(a) * (ER - 1), pu = 0.7 + 0.3 * sin(t * 5); glow(fx, fy, ign < 1 ? 22 : 15, 'rgba(255,245,210,0.95)', pu); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,220,180,${0.5 * pu})`; g.fillRect(round(fx - 30), round(fy), 60, 1); g.fillRect(round(fx), round(fy - 20), 1, 40); g.globalCompositeOperation = 'source-over'; }
  g.globalAlpha = 0.96; tile(T.cl[2], -t * 10 + camx * 0.24, -60 + OY(0.24, -push * 4)); g.globalAlpha = 1;
  D(T.l1, 0.2, -push * 2);
  if (fog) { g.globalAlpha = 0.5; tile(fog, -t * 2.5 + camx * 0.25, 150 + OY(0.25)); g.globalAlpha = 1; }
  // smoke columns leaning with the wind, fires at their feet
  const smoke = f0 => { for (const s of T.smoke) { if (s[2] !== f0) continue; const bx = s[0] + OX(f0), by = s[1] + OY(f0, -push * 1.5); for (let i = 11; i >= 0; i--) { const u = (t * 0.05 + i / 12 + s[3]) % 1, im = T.puff[u < 0.2 ? 0 : u < 0.45 ? 1 : u < 0.7 ? 2 : 3]; g.globalAlpha = min(1, u * 6) * (1 - u) * 0.9; g.drawImage(im, round(bx + u * u * 46 * (0.6 + 0.4 * gust) + sin(t * 0.8 + i * 2 + s[3]) * 2 * u - im.width / 2), round(by - u * 78 - im.height / 2)); } g.globalAlpha = 1;
      const ff = sin(t * 13 + s[3] * 9) * sin(t * 7.3 + s[3]); R(bx - 2, by - 2, 4, 2, '#f0602c'); R(bx - 1, by - 3 - (ff > 0 ? 1 : 0), 2, 2, '#ffae5c'); R(bx + (ff > 0.3 ? 1 : -1), by - 5, 1, 1, '#ffe8b4'); glow(bx, by - 3, 16, 'rgba(255,110,40,0.9)', 0.3 + 0.12 * ff); } };
  smoke(0.36); D(T.l2, 0.36, -push * 1.5);
  const wins = f0 => { const ox = OX(f0), oy = OY(f0, f0 < 0.5 ? -push * 1.5 : -push); for (const w of T.wins) if (w[3] === f0 && (T.toll > 0.3 || sin(t * 1.1 + w[2] * 7) > -0.72)) R(w[0] + ox, w[1] + oy, 1, w[4], T.toll > 0.5 ? '#ffe8b4' : sin(t * 8 + w[2]) > 0.2 ? '#ffae5c' : '#f0602c'); };
  wins(0.36);
  // crows wheel round the cathedral spires; at the bell a flock bursts up from the towers
  { const cxr = 190 + OX(0.5), cyr = 96 + OY(0.5), K = '#040206'; for (const c of T.crows) { const a = c.a + t * c.s, x = cxr + cos(a) * c.r * 1.5, y = cyr + c.y + sin(a * 1.3) * 12 + sin(a) * c.r * 0.25, fp = sin(t * 10 + c.p), b = c.big ? 1 : 0; R(x - 1, y, 3 + b, 2, K); R(x + (sin(a) * c.s > 0 ? -2 : 3 + b), y, 1, 1, K); R(x - 4 - b, y - (fp > 0 ? 2 : -1), 3 + b, 1, K); R(x + 2 + b, y - (fp > 0 ? 2 : -1), 3 + b, 1, K); if (fp > 0.6) { R(x - 6 - b, y - 3, 2, 1, K); R(x + 5 + b * 2, y - 3, 2, 1, K); } }
    const bu = (t - T.burst) / 6; if (bu > 0 && bu < 1) for (let i = 0; i < 22; i++) { const a = -PI / 2 + (hash(i, 7) - 0.5) * 2.2, sp = 60 + hash(i, 8) * 110, x = cxr + (i % 2 ? 0 : -28) + cos(a) * sp * bu * (1.4 - bu * 0.4) + bu * 30, y = cyr + 30 + sin(a) * sp * bu, fp = sin(t * 14 + i); R(x - 1, y, 3, 2, K); R(x - 4, y - (fp > 0 ? 2 : -1), 3, 1, K); R(x + 2, y - (fp > 0 ? 2 : -1), 3, 1, K); } }
  if (fog) { g.globalAlpha = 0.6; tile(fog, -t * 4 + camx * 0.45, 158 + OY(0.45)); g.globalAlpha = 1; }
  smoke(0.56); D(T.l3, 0.56, -push); if (strobe > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 * strobe; D(T.l3, 0.56, -push); D(T.l2, 0.36, -push * 1.5); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  wins(0.56); { const rx = T.rose[0] + OX(0.56), ry = T.rose[1] + OY(0.56, -push), pu = 0.6 + 0.4 * sin(t * 1.4) + T.toll; for (let a = 0; a < 8; a++) { R(rx + round(cos(a * PI / 4) * 3), ry + round(sin(a * PI / 4) * 3), 1, 1, '#ffae5c'); R(rx + round(cos(a * PI / 4 + 0.39) * 2), ry + round(sin(a * PI / 4 + 0.39) * 2), 1, 1, '#d2302a'); } R(rx - 1, ry - 1, 3, 3, '#ffe8b4'); glow(rx, ry, 26, 'rgba(255,90,40,0.9)', min(0.8, 0.3 * pu)); if (T.toll > 0) glow(rx - 14, ry - 26, 40, 'rgba(255,160,90,0.9)', 0.4 * T.toll); }
  // light shafts in front of the city, a fog bank, then the ground plane in sheared strips
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const a = 1.9 + i * 0.27 + sin(t * 0.05 + i) * 0.06, wd = 0.035; g.fillStyle = `rgba(255,80,40,${(0.03 + 0.02 * sin(t * 0.4 + i * 2)) * ign})`; g.beginPath(); g.moveTo(EX + cos(a - wd) * ER, EY + sin(a - wd) * ER); g.lineTo(EX + cos(a + wd) * ER, EY + sin(a + wd) * ER); g.lineTo(EX + cos(a + wd * 3) * 330, EY + sin(a + wd * 3) * 330); g.lineTo(EX + cos(a - wd * 3) * 330, EY + sin(a - wd * 3) * 330); g.fill(); } g.globalCompositeOperation = 'source-over';
  if (fog) { g.globalAlpha = 0.6; tile(fog, -t * 6 + camx * 0.6, 176 + OY(0.6)); g.globalAlpha = 1; }
  for (let s = 0; s < 12; s++) { const f = 0.6 + 0.4 * s / 11; g.drawImage(T.plain, 0, s * 6, W + M * 2, 6, -M + OX(f), 204 + s * 6 + OY(f, push * 2 * s / 11), W + M * 2, 6 + (s === 11 ? 0 : 1)); }
  D(T.l4, 0.8, push); if (fog) { g.globalAlpha = 0.45; tile(fog, -t * 8 + camx * 0.85, 196 + OY(0.85)); g.globalAlpha = 1; }
  const mx = OX(1), my = OY(1, push * 2); D(T.hill, 1, push * 2);
  const CW = ['#040208', '#12040a', '#22060e', '#360a14', '#4e0e1a', '#6e1422'], CP = ['#12131c', '#34364a', '#5e6078', '#8a8a9c', '#a8a8b4', '#dcd8cc', '#f6f4ee'], CR = ['#17030a', '#30060f', '#520a16', '#7c101c', '#aa1a26', '#d83434'];
  for (const [bx0, lean, hh, ph, n] of [[72, 5, 50, 0, 26], [-152, -4, 40, 4, 22]]) { const bx = T.KX + bx0 + mx, by = tMound(T.KX + bx0) + my; line(g, bx, by + 2, bx + lean, by - hh, '#07030a', 2); R(bx + lean - 1, by - hh - 3, 3, 3, '#9a4226'); tCape(bx + lean + 1, by - hh + 1, n, 17, 4, 3, CR, '#e85040', '#72101c', ph, gust, bo, 7 + bx0, 0.5); }
  const mask = (S, x, y) => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, strobe * 1.4); g.drawImage(S.mask, x + S.dx, y + S.dy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  // ---- the paladin ----
  { const X = T.PX + mx, Y = T.PY + my, S = PS, up = S.b >= 2 ? -1 : 0, hx = S.ws + (S.hd === 1 ? 1 : S.hd === 2 ? -1 : 0), hy = up + (S.hd === 1 ? 1 : S.hd === 2 ? -1 : 0), pu = 0.5 + 0.5 * sin(t * 2.6), A = tFrame('p', S.b, S.hd, S.ws, 0), Bf = tFrame('p', S.b, S.hd, S.ws, 1), Hm = tFrame('h', S.wp), ha = -2.32 + S.wp * 0.07, px = X - 10 - S.ws, py = Y - 66;
    glow(X, Y - 60, 60, 'rgba(255,214,130,0.8)', 0.1 + 0.04 * pu); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 + 0.25 * pu; for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2 + t * 0.8; R(X + round(cos(a) * 24), Y + 1 + round(sin(a) * 4), i % 7 ? 1 : 2, 1, i % 7 ? '#d89a28' : '#ffe690'); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    tCape(X + 4, Y - 88 + up, 40, 66, 18, 26, CP, '#ffffff', '#d89a28', 1.3, gust, bo, 3, 0.12);
    const hcx = X - 2 - hx, hcy = Y - 117 + hy + round(sin(t * 2) * 0.7), halo = far => { for (let i = 0; i < 32; i++) { const a = i / 32 * PI * 2, s = sin(a); if ((s < 0) !== far) continue; R(hcx + round(cos(a) * 12), hcy + round(s * 3), 1, 1, (i + floor(t * 6)) % 8 === 0 ? '#ffffff' : far ? '#d89a28' : '#ffe690'); } };
    halo(true); g.drawImage(A.img, X + A.dx, Y + A.dy); g.drawImage(Hm.img, px + Hm.dx, py + Hm.dy); g.drawImage(Bf.img, X + Bf.dx, Y + Bf.dy); halo(false);
    if (strobe > 0.02) { mask(A, X, Y); mask(Hm, px, py); mask(Bf, X, Y); }
    R(X - 11 - hx, Y - 100 + hy, 11, 1, '#ffd060'); R(X - 11 - hx, Y - 99 + hy, 6, 1, '#d89a28'); glow(X - 7 - hx, Y - 99 + hy, 9, 'rgba(255,215,110,0.9)', 0.4 + 0.12 * pu); glow(hcx, hcy, 20, 'rgba(255,225,150,0.9)', 0.22 + 0.08 * pu);
    glow(px - cos(ha) * 54, py + sin(ha) * 54, 20, 'rgba(255,214,120,0.9)', 0.24 + 0.1 * sin(t * 6) + S.wp * 0.1);
    const gu = (t - S.glint) / 0.7; if (gu > 0 && gu < 1) { g.globalCompositeOperation = 'lighter'; for (let yy = -74; yy < -30; yy++) { const xx = -14 + gu * 36 - (yy + 76) * 0.35, hw = yy < -56 ? 10 : 10 * (yy + 28) / -28; if (abs(xx) <= hw) R(X - (17 + S.ws + xx), Y + yy, 2, 1, 'rgba(255,255,255,0.7)'); } g.globalCompositeOperation = 'source-over'; }
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const u = (t * 0.3 + i / 8) % 1; g.globalAlpha = sin(u * PI) * 0.9; R(X + sin(t * 1.7 + i * 2.1) * 16, Y - 6 - u * 60, 1, u > 0.5 ? 1 : 2, '#fff4c8'); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // ---- the warrior ----
  { const X = T.KX + mx, Y = T.KY + my, S = WS, up = S.b >= 2 ? -1 : 0, hx = S.ws + (S.hd === 1 ? 1 : S.hd === 2 ? -1 : 0), hy = up + (S.hd === 1 ? 1 : S.hd === 2 ? -1 : 0), A = tFrame('w', S.b, S.hd, S.ws, 0), Bf = tFrame('w', S.b, S.hd, S.ws, 1), Bl = tFrame('b', S.wp), ba = -2.45 + S.wp * 0.045, px = X - 12 - S.ws, py = Y - 76, ca = cos(ba), sa = sin(ba), PB = (tt, q) => [px - (ca * tt - sa * q), py + sa * tt + ca * q], k = 1 + S.flare * 0.9 + T.gust * 0.4 + 0.15 * sin(t * 1.3);
    tCape(X + 5, Y - 97 + up, 56, 84, 26, 46, CW, '#8a1a2a', '#22060e', 0, gust, bo, 5, 0.7);
    g.drawImage(A.img, X + A.dx, Y + A.dy);
    { const a = PB(26, 11), b = PB(144, 4); glow((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 8, 60, 'rgba(170,30,120,0.8)', 0.1 + 0.06 * k); tFlames(a[0], a[1] - 4, b[0], b[1] - 4, 20, k * 2.6, TFIRE.dark, 0.25 + 0.2 * gust, 9); }
    g.drawImage(Bl.img, px + Bl.dx, py + Bl.dy); g.drawImage(Bf.img, X + Bf.dx, Y + Bf.dy);
    if (strobe > 0.02) { mask(A, X, Y); mask(Bl, px, py); mask(Bf, X, Y); }
    for (let tt = 30, i = 0; tt < 110; tt += 8, i++) { const on = sin(t * 5 - tt * 0.2), q = PB(tt, i % 2 ? 1 : -1); R(q[0], q[1], 1, on > 0.2 ? 2 : 1, on > 0.2 ? '#ff6aa0' : on > -0.5 ? '#b02a6a' : '#5a1a6a'); }
    { const a = PB(46, 11), b = PB(146, -2), c = PB(40, -11), d = PB(128, -11); tFlames(a[0], a[1], b[0], b[1], 30, k * 1.9, TFIRE.dark, 0.3 + 0.25 * gust, 0); tFlames(c[0], c[1], d[0], d[1], 12, k * 1.1, TFIRE.dark, 0.3, 5); const st = PB(9.5, 0); R(st[0] - 1, st[1] - 1, 3, 3, sin(t * 5) > 0 ? '#ff6aa0' : '#c0286a'); glow(st[0], st[1], 8, 'rgba(255,80,140,0.9)', 0.3 + 0.2 * S.flare);
      for (let i = 0; i < 9; i++) { const u = (t * 0.6 + i / 9) % 1, q = PB(40 + hash(i, 3) * 100, 12); g.globalAlpha = 1 - u; R(q[0] + u * 26 * gust + sin(t * 3 + i) * 3, q[1] - u * 34, 1, 1, u < 0.4 ? '#e03464' : '#8a1650'); } g.globalAlpha = 1; }
    const eb = sin(t * 0.7) > 0.995 ? 0 : 0.6 + 0.4 * sin(t * 2.2) + S.flare; R(X - 12 - hx, Y - 107 + hy, 9, 1, eb > 1 ? '#ffb0c8' : eb > 0 ? '#ff3a6a' : '#4a0a14'); R(X - 12 - hx, Y - 106 + hy, 6, 1, eb > 0.5 ? '#c8204a' : '#4a0a14'); if (eb > 0) glow(X - 9 - hx, Y - 106 + hy, 10, 'rgba(255,50,100,0.9)', min(0.9, 0.32 * eb + 0.1)); }
  // ---- weather in depth, foreground, light ----
  for (const e of T.emb) { const sp = e.s * (1 + T.gust * 1.5), u = (t * sp / 150 + e.p) % 1, f = 0.7 + e.z * 0.35, x = e.x + OX(f) + u * e.w * 3 * (1 + T.gust) + sin(t * 2 + e.p * 40) * 4, y = tMound(e.x) - u * (120 + e.z * 40) + OY(f); if (u < 0.92) R(x, y, e.z === 2 && u < 0.5 ? 2 : 1, e.z === 2 && u < 0.4 ? 2 : 1, u < 0.3 ? '#ffe8b4' : u < 0.6 ? '#ffae5c' : '#d2302a'); }
  if (fog) { g.globalAlpha = 0.5; tile(fog, -t * 11 + camx * 1.1, 204 + OY(1.1)); g.globalAlpha = 0.4; tile(fog, -t * 17 + 200 + camx * 1.3, 226 + OY(1.3)); g.globalAlpha = 1; }
  for (const a of T.ash) { if (a.z === 3) continue; const f = 0.5 + a.z * 0.4, x = ((a.x + t * a.w * (1 + a.z * 0.5) * (1 + T.gust) + sin(t * 0.9 + a.p) * 8 - camx * f) % (W + 80) + W + 80) % (W + 80) - 40, y = ((a.y + t * a.v * (1 + a.z * 0.6) - camy * f) % (H + 20) + H + 20) % (H + 20) - 10; R(x, y, a.z === 2 ? 2 : 1, a.z === 2 ? 2 : 1, a.z ? (a.z === 2 ? '#8a7a80' : '#6a5a62') : '#3e3038'); }
  D(T.fa, 1.4, push * 5);
  for (const r of T.rain) { const y = (r.y + t * r.v) % (H + 20) - 10, x = ((r.x + t * r.v * 0.22 - camx * (r.z ? 1.6 : 0.8)) % (W + 90) + W + 90) % (W + 90) - 45; g.fillStyle = r.z ? 'rgba(230,60,60,0.55)' : 'rgba(190,36,48,0.38)'; g.fillRect(round(x), round(y), 1, r.l); if (r.z) g.fillRect(round(x) - 1, round(y) - r.l, 1, r.l); }
  g.drawImage(T.fb, -M + OX(2) + round(push * 12), -V + OY(2, push * 4));
  { const cx1 = 250 + OX(1.7), len = 44, sw = sin(t * 0.9) * 5 * gust, K = '#020103'; let px = cx1, py = 0; for (let y = -8; y < len; y += 4) { px = cx1 + sw * (max(0, y) / len) ** 1.4; py = y; R(px - 1, y, 2, 3, (y / 4 | 0) % 2 ? '#1d071d' : K); } R(px - 7, py + 3, 15, 2, K); for (let i = -7; i <= 7; i += 3) R(px + i, py + 5, 1, 22, K); R(px - 7, py + 27, 15, 2, K); R(px - 3, py + 12, 6, 6, '#1d071d'); R(px - 2, py + 18, 4, 8, '#1d071d'); R(px - 7, py + 3, 1, 24, '#3a0a16'); }
  for (const a of T.ash) { if (a.z !== 3) continue; const x = ((a.x + t * a.w * 3.2 * (1 + T.gust) - camx * 2.2) % (W + 80) + W + 80) % (W + 80) - 40, y = ((a.y + t * a.v * 2.6 - camy * 2) % (H + 20) + H + 20) % (H + 20) - 10; g.globalAlpha = 0.5; R(x, y + 1, 4, 2, '#5a4a52'); R(x + 1, y, 2, 4, '#5a4a52'); g.globalAlpha = 0.8; R(x + 1, y + 1, 2, 2, '#9a8a90'); g.globalAlpha = 1; }
  g.globalAlpha = 0.7; g.drawImage(vig, 0, 0); g.globalAlpha = 1;
  if (strobe > 0.02) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(120,90,110,${0.16 * strobe})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  // the opening's darkness lifts in steps; lightning tears it open
  if (intro) { const dk = ti < 0.6 ? 1 : ti < 2.4 ? 1 - 0.26 * ease((ti - 0.6) / 1.8) : ti < 3.4 ? 0.74 - 0.3 * (ti - 2.4) : 0.44 * (1 - ease(min(1, (ti - 3.4) / 1.3))), a = dk * (1 - min(1, strobe * 1.5)); if (a > 0.004) { g.fillStyle = `rgba(2,1,4,${a})`; g.fillRect(0, 0, W, H); }
    if (ign > 0 && ign < 1) { const a2 = ign * PI * 2 - 2.2; glow(EX + cos(a2) * ER, EY + sin(a2) * ER, 30, 'rgba(255,200,140,0.95)', 0.9); for (let i = 0; i < ign * 90; i++) { const a3 = i / 90 * PI * 2 - 2.2; R(EX + cos(a3) * ER, EY + sin(a3) * ER, 1, 1, i % 2 ? '#ffae5c' : '#ffe8b4'); } } }
  tUI(ti, shx, shy);
  if (T.flash > 0.01) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,220,200,${min(1, T.flash) * 0.8})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
}
/* logo, subtitle and the menu tablet, all in the pixel canvas */
function tUI(ti, shx, shy) {
  const T = TT, t = time, { FX, FY, PW, PH, LX, LY } = TM, lx = LX - T.lpad + shx, ly = LY - T.lpad + shy, hb = (t * 0.9) % 1, beat = exp(-hb * 9) + 0.6 * exp(-abs(hb - 0.22) * 14);
  if (T.struck) { const since = ti - 3.5;
    glow(LX + 112, LY + 40, 150, 'rgba(190,16,26,0.85)', 0.2 + 0.14 * beat + 0.2 * T.strobe); g.drawImage(T.logo, lx, ly);
    g.globalCompositeOperation = 'lighter'; if (since < 0.5) { g.globalAlpha = 1 - since * 2; g.drawImage(T.logoW, lx, ly); } else if (beat > 0.05) { g.globalAlpha = min(0.22, beat * 0.16); g.drawImage(T.logo, lx, ly); }
    { const u = (t % 7) / 1.2; if (u < 1) { const gxp = lx + (u * 1.3 - 0.15) * T.lw; g.save(); g.beginPath(); g.moveTo(gxp, ly); g.lineTo(gxp + 14, ly); g.lineTo(gxp - 10, ly + T.lh); g.lineTo(gxp - 24, ly + T.lh); g.clip(); g.globalAlpha = 0.6 * sin(u * PI); g.drawImage(T.logoW, lx, ly); g.restore(); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // blood: each run grows, lets a drop go and creeps back, as a pure function of time
    for (const d of T.drips) { const p = (t / d.T + d.ph) % 1, gr = p < 0.6 ? ease(p / 0.6) : 1 - 0.55 * ease((p - 0.6) / 0.4), len = round(d.len * (0.3 + 0.7 * gr) * min(1, since)), X = LX + d.x + shx, Y = LY + d.y + shy; if (len < 1) continue; R(X, Y, 1, len, '#7a0a10'); R(X, Y + (len >> 1), 1, len - (len >> 1), '#a01219'); R(X, Y + len, 1, 2, '#e0222a'); R(X - 1, Y + len + 1, 3, 1, '#c01c22'); R(X, Y + len + 1, 1, 1, '#ff9a8a');
      if (p > 0.6 && since > 1) { const q = (p - 0.6) / 0.4, fy = Y + d.len + 2 + q * q * 150; if (fy < H) { R(X, fy, 1, 3, '#d81c24'); R(X, fy + 2, 1, 1, '#ff7a6a'); } } }
    const sub = 'EN ED UNDER DEN RÖDA RINGEN', sw = sub.length * 6 - 1, sx = LX + 116 - (sw >> 1) + shx, sy = LY + 85 + shy, n = floor((since - 0.4) * 40); if (n > 0) { tText(sub, sx, sy, '#e6b8ac', '#16040a', n); if (n >= sub.length) for (const s of [-1, 1]) { const x0 = s < 0 ? sx - 8 : sx + sw + 7; for (let i = 0; i < 22; i++) R(x0 + s * (4 + i), sy + 3, 1, 1, i < 10 ? '#d89a28' : i < 17 ? '#7a4e12' : '#3a2406'); R(x0 - 1, sy + 2, 3, 3, '#d89a28'); R(x0, sy + 1, 1, 5, '#d89a28'); R(x0, sy + 3, 1, 1, '#b01420'); } } }
  // the tablet rises once the logo has struck
  const mu = clamp((ti - 4.2) / 0.7, 0, 1); if (mu <= 0) return; const yo = round((1 - ease(mu)) * 70), px = FX + shx, py = FY + yo + shy; TM.y += (TM.sel - TM.y) * 0.3; if (abs(TM.sel - TM.y) < 0.01) TM.y = TM.sel;
  g.fillStyle = 'rgba(2,1,4,0.45)'; g.fillRect(px + 2, py + 3, PW, PH); g.drawImage(T.panel, px, py - 12);
  { const ry = py + 5 + round(TM.y * 14), pu = 0.5 + 0.5 * sin(t * 3.2); R(px + 5, ry, PW - 10, 13, '#4a0a14'); R(px + 5, ry, 76, 13, '#6e0e1a'); R(px + 5, ry, 40, 13, '#8a121c'); for (let y = 0; y < 13; y += 2) { R(px + 45 + (y & 2), ry + y, 2, 1, '#8a121c'); R(px + 81 + (y & 2), ry + y, 2, 1, '#6e0e1a'); }
    R(px + 5, ry, PW - 10, 1, '#d82c3a'); R(px + 5, ry + 12, PW - 10, 1, '#22040a'); R(px + 5, ry + 1, 30, 1, pu > 0.5 ? '#ff6a6a' : '#d82c3a'); tFlames(px + 8, ry + 11, px + 15, ry + 11, 4, 1.25, TFIRE.hot, 0.1, 2); glow(px + 11, ry + 6, 14, 'rgba(255,120,50,0.9)', 0.3 + 0.1 * pu); }
  for (let i = 0; i < 3; i++) { const on = TM.sel === i, hv = TM.hover === i, y = py + 8 + i * 14, it = TM.items[i]; tText(it[0], px + (on ? 21 : 13), y, on ? '#fff0d0' : hv ? '#e0d0c0' : '#9a8a8e', on ? '#2a0406' : '#030206'); const kw = it[1].length * 6 - 1; R(px + PW - 13 - kw, y - 2, kw + 5, 11, on ? '#22040a' : '#0c0912'); R(px + PW - 13 - kw, y - 2, kw + 5, 1, on ? '#d89a28' : '#3a2c42'); R(px + PW - 13 - kw, y + 8, kw + 5, 1, on ? '#7a4e12' : '#1a1422'); tText(it[1], px + PW - 10 - kw, y, on ? '#ffe690' : '#70606e', ''); }
  for (const [cxm, hh, sd] of [[px + 3, 7, 0], [px + PW - 4, 5, 2.1]]) { const f = sin(t * 13 + sd) * sin(t * 7.3 + sd * 2), top = py - hh; R(cxm - 1, top, 3, hh, '#c8c0a4'); R(cxm - 1, top, 1, hh, '#fffdf0'); R(cxm + 1, top + 2, 1, hh - 2, '#7a7260'); R(cxm, top + 1, 1, 3, '#e9e2c8'); R(cxm - 2, top + 3, 1, 2, '#e9e2c8'); R(cxm, top - 1, 1, 1, '#1c1208'); R(cxm - 1, top - 4, 3, 3, '#f0602c'); R(cxm, top - 5 - (f > 0.2 ? 1 : 0), 1, 3, '#ffae5c'); R(cxm + (f > 0.5 ? 1 : f < -0.5 ? -1 : 0), top - 6, 1, 1, '#ffe8b4'); R(cxm, top - 3, 1, 2, '#ffe8b4'); glow(cxm, top - 3, 20, 'rgba(255,150,60,0.9)', 0.3 + 0.1 * f); }
  for (const [dx, T2, ph, ln] of [[30, 6.3, 0.2, 9], [PW - 36, 7.9, 0.7, 12]]) { const p = (t / T2 + ph) % 1, len = round(ln * (p < 0.6 ? ease(p / 0.6) : 1 - 0.6 * ease((p - 0.6) / 0.4))); R(px + dx, py + 1, 1, len, '#7a0a10'); R(px + dx, py + 1 + len, 1, 2, '#e0222a'); }
}

/* ---------- menu wiring: DOM buttons in #start are the click targets, the keyboard is read in the capture phase ---------- */
function tmSel(i) { if (TM.sel !== i) { TM.sel = i; try { sfx.ui(); } catch (e) { } } }
function tmHelp(v) { try { sfx.ui(); } catch (e) { } } // replaced by js/settings.js, which opens the key-binding panel
function tmBusy() { return state !== 'title' || (typeof charUI !== 'undefined' && charUI) || (typeof SET !== 'undefined' && SET.open); }
function tmSkip() { if (TT.t0 >= 0 && time - TT.t0 < 4.9) TT.t0 = time - 4.9; }
function tmPick(i) { if (tmBusy()) return; try { audio(); } catch (e) { } tmSkip(); TM.sel = i; if (i === 2) return tmHelp(true); twoP = i === 1; advance(); }
{ const st = document.createElement('style'); st.textContent = '#start.tm{top:0;left:0;right:0;bottom:0;animation:none;font-size:1.6rem;letter-spacing:0;line-height:1;pointer-events:none;text-shadow:none}' +
    '#start.tm button{position:absolute;margin:0;padding:0;border:0;background:none;color:transparent;font:inherit;cursor:pointer;pointer-events:auto;outline:none;overflow:hidden;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '#sub.tm,#keys.tm{opacity:0;pointer-events:none;font-size:1rem;max-width:none}';
  document.head.appendChild(st);
  const S = $('start'), sub = $('sub'), keys = $('keys'); if (sub) sub.classList.add('tm'); if (keys) keys.classList.add('tm');
  if (S) { S.classList.add('tm'); S.innerHTML = ''; S.setAttribute('role', 'menu');
    TM.items.forEach((it, i) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = it[0]; b.setAttribute('role', 'menuitem'); const s = b.style; s.left = (TM.FX + 3) / W * 100 + '%'; s.top = (TM.FY + 4 + i * 14) / H * 100 + '%'; s.width = (TM.PW - 6) / W * 100 + '%'; s.height = 14.4 / H * 100 + '%';
      b.addEventListener('pointerenter', () => { TM.hover = i; if (!tmBusy()) tmSel(i); }); b.addEventListener('pointerleave', () => { if (TM.hover === i) TM.hover = -1; });
      b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); tmPick(i); }); S.appendChild(b); }); }
  addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); if (r.width) { TT.mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); TT.my = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); } });
  addEventListener('keydown', e => { if (tmBusy()) return; const c = e.code; tmSkip();
    if (c === 'ArrowUp' || c === 'KeyW') return tmSel((TM.sel + 2) % 3); if (c === 'ArrowDown' || c === 'KeyS') return tmSel((TM.sel + 1) % 3); if (e.repeat) return;
    if (c === 'KeyK') { TM.sel = 2; e.stopImmediatePropagation(); e.preventDefault(); return tmHelp(true); } if (c === 'Digit2') { TM.sel = 1; return; } // game.js starts two players on Digit2 itself
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (TM.sel === 2) { e.stopImmediatePropagation(); e.preventDefault(); return tmHelp(true); }
      // game.js handles a plain Enter as "one player"; every other case is started here, after which its own advance() is a no-op in the select state
      if (TM.sel === 1 || c !== 'Enter') { try { audio(); } catch (er) { } twoP = TM.sel === 1; advance(); } } }, true);
  addEventListener('pointerdown', e => { if (tmBusy() || e.target !== cv) return; tmSkip(); if (TM.sel === 2) { e.stopPropagation(); return tmHelp(true); } twoP = TM.sel === 1; }, true); }
{ const baseRender = render; render = function () { if (state === 'title') drawTitle(); else baseRender(); }; }
