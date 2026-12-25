/* Askfall title screen: an original composition, all of it pixel art painted in code at the game's own 480x270.
   Two heroes (the game's warrior and paladin, sculpted large) stand on a mound of the fallen under the red
   eclipse. Depth comes from a dozen parallax layers that follow a drifting camera and the pointer; life from
   baked pose frames (breath, weight, head, weapon), cloth, flame, weather and events on long timers.
   The logo, subtitle and start menu are pixel art in the same canvas; transparent DOM buttons in #start are
   only the click targets. Opening: darkness, the ring ignites, lightning shows the heroes, the logo strikes. */
const TT = { sky: null, EX: 312, EY: 58, ER: 40, KX: 356, KY: 206, PX: 282, PY: 217, M: 28, V: 8, t0: null, last: 0, bolt: null, boltT: 9, bellT: 30, gustT: 12, gust: 0, toll: 0, burst: -99, shake: 0, flash: 0, strobe: 0, mx: 0, my: 0, cx: 0, cy: 0, struck: false,
  wins: [], crows: [], ash: [], emb: [], rain: [], smoke: [], drips: [], fr: new Map(), W: { b: 0, hd: 0, ws: 0, wp: 0, g: 0, gt: 7, flare: 0 }, P: { b: 0, hd: 0, ws: 0, wp: 0, g: 0, gt: 11, glint: -9 } };
const tMound = x => { const B = v => { const d = v - TT.KX; return d < 0 ? (d / 170) ** 2 * 60 : (d / 104) ** 2 * 60; }, kp = clamp((abs(x - TT.PX) - 26) / 9, 0, 1), fl = min(kp, clamp((abs(x - TT.KX) - 25) / 9, 0, 1)); return TT.KY + B(x) * kp + B(TT.PX) * (1 - kp) + ((hash(floor(x / 3), 77) - 0.5) * 5 + sin(x * 0.23) * 1.4) * fl; };
/* light is never a smooth gradient here: a glow is a stepped disc in three tones, added to the picture */
const TGL = new Map();
function tGlow(x, y, r, rgb, a) { if (!(a > 0.004)) return; r = max(2, round(r)); const key = r + ':' + rgb; let c = TGL.get(key);
  if (!c) { const s = r * 2 + 1; c = mk(s, s); const k = c.getContext('2d'), im = k.createImageData(s, s), d = im.data, C = rgb.split(',').map(Number); for (let py = 0; py < s; py++) for (let px = 0; px < s; px++) { const q = hypot(px - r, py - r) / r + (r > 24 ? (BAYER[(px & 3) + (py & 3) * 4] / 16 - 0.5) * 0.07 : 0); if (q > 1) continue; const i = (py * s + px) * 4; d[i] = C[0]; d[i + 1] = C[1]; d[i + 2] = C[2]; d[i + 3] = q < 0.36 ? 255 : q < 0.66 ? 140 : 62; } k.putImageData(im, 0, 0); TGL.set(key, c); }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, a); g.drawImage(c, round(x) - r, round(y) - r); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }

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
  /* bake, mirrored (the heroes face left on screen): flat tones, a dark outline, and a dark line wherever a later part passes in front */
  F.done = (ramps) => { const c = mk(w, h), x2 = c.getContext('2d'), im = x2.createImageData(w, h), d = im.data, RP = ramps.map(r => r && r.map(hex));
    const E = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !mat[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, m = mat[i]; if (!m) continue; const rp = RP[m], nR = rp.length - 1, p = part[i]; let q = floor(lum[i] * nR + 0.5), col;
      if (E(x + 1, y) || E(x - 1, y) || E(x, y + 1) || E(x, y - 1)) col = [4, 3, 7];
      else { const P2 = (dx, dy) => part[(y + dy) * w + x + dx]; if (P2(1, 0) > p || P2(-1, 0) > p || P2(0, 1) > p || P2(0, -1) > p) col = rp[0]; else { if (P2(0, -1) < p) q += 1; col = rp[clamp(q, 0, nR)]; } }
      const j = (y * w + (w - 1 - x)) * 4; d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 255; }
    x2.putImageData(im, 0, 0); return { img: c, dx: -(w - 1 - ox), dy: -oy }; };
  return F;
}
/* material ramps taken from the game's hero palettes (js/hero.js HPAL, CAPEC, FIRE) */
const TRAMP = {
  plate: ['#040307', '#0d0b14', '#181624', '#2c283c', '#474262', '#726c96', '#b4aed6'], cu: ['#1c0804', '#3a1208', '#6a2a16', '#9a4226', '#c86a3a', '#e08a50', '#ffc890'],
  crim: ['#22040a', '#4a0a14', '#6e0e1a', '#96121f', '#b81e2c', '#d82c3a', '#ff6a6a'], hide: ['#0c0709', '#20131a', '#3e242a', '#5a3a3c', '#7a5650'], bone: ['#3a342e', '#6e665a', '#a09684', '#c8bfae', '#efe8d8'],
  blade: ['#030206', '#0c0a14', '#1b1826', '#2e2a40', '#454060', '#6e6890', '#9892ba', '#c4bfe0'],
  steel: ['#06080f', '#10162a', '#1c2540', '#303c5e', '#52628a', '#8798ba', '#dfe8f8'], gold: ['#3a2406', '#7a4e12', '#a87220', '#d89a28', '#f0c458', '#ffe690', '#fffbe0'],
  ivory: ['#080a14', '#0e1424', '#161e36', '#202a4a', '#2e3a62', '#44527e'], blue: ['#060a20', '#0e1844', '#182a6a', '#22398c', '#3454b0', '#5a7ad8', '#a8c0ff'], oak: ['#1c1208', '#4a3018', '#6a4a24', '#8a6230', '#a07a3c'], void: ['#020103', '#020103'] };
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
    F.cap(-4 + ox, -53, 7, -11, -32, 5.8, S, far); F.ell(-11, -30, 5.2, 5.2, S, far); F.cap(-11, -26, 5.2, -13, -10, 4.2, S, far); F.poly([[-20, -10], [-9, -10], [-3.5, -3.5], [-3.5, 0], [-21, 0]], S, far);
    F.cap(3 + ox, -53, 7.5, 9, -32, 6, S, met); F.ell(9.5, -30, 5.7, 5.7, S, { spec: 0.7 }); F.ln(5, -27, 14, -27, G, 0.6); F.px(10, -31, G, 0.9); F.cap(9, -26, 5.6, 10, -10, 4.5, S, met); F.ln(12, -25, 13, -11, S, 0.84); F.ln(6, -15, 14, -15, G, 0.5); F.ln(6, -20, 14, -20, S, 0.1);
    F.poly([[3.5, -10.5], [14, -10.5], [23, -3.5], [23, 0], [2.5, 0]], S, { bev: 2.5 }); F.ln(9, -8, 16, -3, S, 0.1); F.ln(13, -8, 19, -3, S, 0.1); F.ln(3, -1, 22, -1, S, 0.08);
    // cuirass under an ivory tabard with the blue cross
    F.poly([[-10 + ox, -72], [10 + ox, -72], [11 + ox, -60], [-11 + ox, -60]], S, { bev: 3, k: 0.85 });
    F.ell(1 + ox, -80.5 + up * 0.5, 12.5 + sw * 0.4, 10 + sw, S, met);
    F.poly([[-6 + ox, -89 + up], [9 + ox, -89 + up], [11 + ox, -74], [10 + ox, -61], [-8 + ox, -61], [-9 + ox, -76]], I, { bev: 2, g: (x, y) => (x - ox > 5 ? -0.24 : x - ox < -4 ? -0.14 : 0.04) }); F.ln(-3 + ox, -86 + up, -4 + ox, -62, I, 0.2);
    F.box(3 + ox, -85 + up, 2, 18, G, 0.55); F.box(-1 + ox, -79, 10, 2, G, 0.55); F.box(4 + ox, -85 + up, 1, 18, G, 0.85); F.box(-1 + ox, -79, 10, 1, G, 0.85);
    F.poly([[-5 + ox, -93 + up], [8 + ox, -93 + up], [9.5 + ox, -88 + up], [-6 + ox, -88 + up]], S, { k: 0.85 }); F.ln(-5 + ox, -89 + up, 9 + ox, -89 + up, G, 0.6);
    F.poly([[-8 + ox, -61], [9.5 + ox, -61], [12.5, -37], [7.5, -31], [2.5, -36], [-2.5, -30], [-8.5, -37]], I, { bev: 1.5, g: (x, y) => { const f = sin(x * 0.95 + (y + 61) * 0.07); return (f > 0.55 ? 0.16 : f < -0.5 ? -0.2 : 0) + (x > 7 ? -0.2 : 0) - (y + 61) * 0.004; } });
    F.ln(-2 + ox, -60, -3, -34, I, 0.16); F.ln(4 + ox, -60, 5, -38, I, 0.8); F.ln(12, -38, 7.5, -32, G, 0.6); F.ln(7, -32, 2.5, -37, G, 0.5); F.ln(2, -37, -2.5, -31, G, 0.55); F.ln(-3, -31, -8, -38, G, 0.4); F.box(2, -52, 2, 11, G, 0.45); F.box(-1, -48, 8, 1, G, 0.55);
    F.poly([[-11 + ox, -64], [11 + ox, -64], [11 + ox, -59.5], [-11 + ox, -59.5]], Lh, { bev: 1.5 }); F.box(3 + ox, -64, 4, 4, G, 0.8); F.box(4 + ox, -63, 2, 2, G, 0.25); F.px(3 + ox, -64, G, 1);
    // shield arm and the kite shield: gold rim and cross, quartered blue
    F.cap(8 + ox, -84 + up, 4.5, 14 + ox, -72, 4, S, mid); F.cap(14 + ox, -72, 4.2, 18 + ox, -62, 3.6, S, mid);
    const sx = 20 + ox, KS = [[-14, -79], [0, -83], [14, -79], [15, -54], [10, -35], [0, -21], [-10, -35], [-15, -54]].map(p => [p[0] + sx, p[1]]), cy = -56;
    F.poly(KS, S, { bev: 2.5, spec: 0.6, k: 1.15 }); F.poly(KS.map(p => [sx + (p[0] - sx) * 0.84, cy + (p[1] - cy) * 0.9]), G, { bev: 1.5, spec: 0.5 }); F.poly(KS.map(p => [sx + (p[0] - sx) * 0.7, cy + (p[1] - cy) * 0.82]), U, { bev: 4, bevK: 0.8, spec: 0.4, g: (x, y) => (x - sx) * 0.014 + (y > -58 ? -0.07 : 0.05) });
    F.ln(sx - 7, -66, sx - 3, -71, U, 0.95); F.ln(sx - 7, -63, sx - 1, -70, U, 0.82);
    F.box(sx - 1, -72, 3, 38, G, 0.6); F.box(sx + 1, -72, 1, 38, G, 0.95); F.box(sx - 1, -72, 1, 38, G, 0.25); F.box(sx - 6, -63, 13, 3, G, 0.6); F.box(sx - 6, -63, 13, 1, G, 0.95); F.box(sx - 6, -61, 13, 1, G, 0.25);
    F.poly([[sx - 4, -62], [sx, -67], [sx + 4, -62], [sx, -57]], G, { bev: 1.5, k: 1.2 }); F.box(sx - 1, -63, 2, 2, U, 0.9); F.px(sx, -34, G, 0.95); F.px(sx - 1, -33, G, 0.6); F.px(sx + 1, -33, G, 0.6);
    F.ln(sx + 3, -52, sx + 7, -44, U, 0.02); F.ln(sx + 4, -52, sx + 8, -44, U, 0.75); F.ln(sx - 8, -50, sx - 5, -45, U, 0.02); F.ln(sx - 6, -73, sx - 3, -70, U, 0.02); F.px(sx + 13, -66, V, 0); F.px(sx + 12, -65, V, 0); F.px(sx - 11, -40, V, 0);
    for (const [x, y] of [[-11, -76], [11, -76], [13, -56], [-13, -56], [0, -24], [8, -38], [-8, -38], [0, -80]]) F.px(sx + x, y, S, 1);
    // near pauldron: broad, layered, gold band
    F.ell(-6 + ox, -81.5 + up, 8.2, 5.4, S, { k: 0.9 }); F.ell(-6 + ox, -86 + up, 11.6, 8.4, S, { spec: 0.6 }); for (let a = -0.2; a < 3.4; a += 0.05) { F.px(-6 + ox + cos(a) * 11.4, -84 + up + sin(a) * 3, G, 0.62 + 0.3 * cos(a)); F.px(-6 + ox + cos(a) * 11.4, -83 + up + sin(a) * 3, S, 0.05); }
    F.ell(-5 + ox, -91.5 + up, 8.4, 5.2, S, { spec: 0.7 }); F.ln(-11 + ox, -89 + up, 2 + ox, -88 + up, S, 0.04); F.ln(-4 + ox, -95 + up, 1 + ox, -94 + up, S, 0.96); F.px(-9 + ox, -86 + up, G, 0.95); F.px(-2 + ox, -85 + up, G, 0.95); F.poly([[-9 + ox, -95 + up], [-5 + ox, -96 + up], [-10 + ox, -102 + up]], S, { bev: 1, k: 1.2 });
    for (let a = 0.3; a < 2.9; a += 0.08) F.px(-6 + ox + cos(a) * 7.8, -81.5 + up + sin(a) * 5, G, 0.5 + 0.3 * cos(a));
  } else {
    // crowned great helm: flat crown of gold points, gold brow, slit and gold nasal
    F.poly([[-7 + hx, -106 + hy], [10 + hx, -107 + hy], [12.5 + hx, -99 + hy], [11.5 + hx, -92 + hy], [8 + hx, -88.5 + hy], [-4 + hx, -89 + hy], [-8 + hx, -95 + hy]], S, { bev: 4, bevK: 0.9, spec: 0.55, n: [0.2, -0.1, 1] });
    F.ln(8 + hx, -105 + hy, 12 + hx, -99 + hy, S, 0.95); F.ln(-6 + hx, -100 + hy, -5 + hx, -92 + hy, S, 0.1);
    F.box(-7 + hx, -102 + hy, 19, 1, G, 0.62); F.ln(4 + hx, -102 + hy, 11 + hx, -102 + hy, G, 0.95); F.box(-7 + hx, -101 + hy, 19, 1, S, 0.05); F.box(0 + hx, -100 + hy, 12, 2, V, 0);
    F.box(6 + hx, -98 + hy, 3, 9, S, 0.5); F.box(8 + hx, -98 + hy, 1, 9, S, 0.9); F.box(6 + hx, -98 + hy, 1, 9, S, 0.1); for (const y of [-96, -94, -92]) { F.px(3 + hx, y + hy, V, 0); F.px(11 + hx, y + hy, V, 0); }
    F.poly([[9 + hx, -107 + hy], [4 + hx, -112 + hy], [-6 + hx, -116 + hy], [-17 + hx, -114 + hy], [-10 + hx, -109 + hy], [-7 + hx, -106 + hy]], S, { bev: 1.6, k: 1.1, spec: 0.5 }); F.ln(8 + hx, -108 + hy, 4 + hx, -112 + hy, G, 0.9); F.ln(4 + hx, -112 + hy, -6 + hx, -116 + hy, G, 0.8); F.ln(-6 + hx, -116 + hy, -16 + hx, -114 + hy, G, 0.55); F.ln(-6 + hx, -108 + hy, 9 + hx, -107 + hy, S, 0.04);
    // hammer arm: elbow low, fist round the shaft in front of the chest
    F.cap(-2 + ox, -78 + up, 4.8, 0 + ox, -68, 4.6, S, met); F.ell(0 + ox, -67.5, 4.8, 4.8, S, { spec: 0.7 }); F.px(-1 + ox, -68, G, 0.9);
    F.cap(1 + ox, -68, 4.6, 8 + ox, -66, 3.9, S, met); F.ln(2 + ox, -71, 8 + ox, -69, S, 0.9); F.ell(10 + ox, -66, 4.4, 4.2, S, { spec: 0.7 }); F.ln(8 + ox, -65, 13 + ox, -65, S, 0.1); F.ln(8 + ox, -68, 13 + ox, -68, S, 0.1); F.ln(6 + ox, -62, 6 + ox, -70, G, 0.6);
  }
  return F.done([null, TRAMP.steel, TRAMP.gold, TRAMP.ivory, TRAMP.hide, TRAMP.blue, null, TRAMP.void], [[-1, 0], [0, -1]], '#ff9a6a', '#fff0d0');
}
/* the great warhammer: a head on both sides of a long wrapped shaft, gold bands, rune marks, a top spike. Pivot at the hand */
function tHammer(a) {
  const F = tFig(96, 110, 70, 86), ca = cos(a), sa = sin(a), P = (t, q) => [ca * t - sa * q, sa * t + ca * q], S = 1, G = 2, O = 3, k0 = 54;
  F.cap(...P(-24, 0), 1.9, ...P(k0 - 8, 0), 1.9, O, { k: 1.2 }); for (let t = -20; t < k0 - 14; t += 4) { F.ln(...P(t, -2), ...P(t + 2, 2), O, 0.04); } for (const t of [-22, -4, 14, k0 - 14]) for (let q = -2; q <= 2; q++) { F.px(...P(t, q), G, 0.6 + q * 0.12); F.px(...P(t + 1, q), G, 0.4 + q * 0.1); } F.ell(...P(-26, 0), 2.8, 2.8, G, { spec: 0.6 });
  F.poly([P(k0 + 9, -4), P(k0 + 9, 4), P(k0 + 16, 0)], G, { bev: 1.5 });
  for (const s of [-1, 1]) { F.poly([P(k0 - 9, s * 3), P(k0 - 10, s * 15), P(k0 + 10, s * 15), P(k0 + 9, s * 3)], S, { bev: 3, spec: 0.6 }); F.poly([P(k0 - 13, s * 15), P(k0 - 13, s * 20), P(k0 + 13, s * 20), P(k0 + 13, s * 15)], S, { bev: 1.6, k: 1.25, spec: 0.6 });
    for (let t = -10; t <= 10; t += 0.6) { F.px(...P(k0 + t, s * 9), G, 0.62 + t * 0.03); F.px(...P(k0 + t, s * 10), G, 0.28); } for (const [t, q] of [[-5, 5], [-5, 6], [-5, 7], [-4, 6], [0, 5], [0, 6], [0, 7], [4, 5], [4, 7], [5, 6]]) F.px(...P(k0 + t, s * q), G, 0.95); F.px(...P(k0 - 13, s * 17), S, 1); F.px(...P(k0 + 12, s * 18), S, 0.02); }
  F.poly([P(k0 - 7, -4), P(k0 - 7, 4), P(k0 + 9, 4), P(k0 + 9, -4)], S, { bev: 1.5, k: 0.8 }); F.ell(...P(k0, 0), 3.6, 3.6, G, { spec: 0.7 }); F.px(...P(k0, 0), G, 1);
  return F.done([null, TRAMP.steel, TRAMP.gold, TRAMP.oak, null, null, null, TRAMP.void]);
}
/* layers are sculpted once; a pose is the layers composed (body, weapon, then helm and weapon arm) with a one-pixel rim on the outer edge that faces the ring */
function tLayer(kind, a, b, c, d) { const key = kind + a + '.' + b + '.' + c + '.' + (d | 0); let f = TT.fr.get(key); if (!f) { f = kind === 'w' ? tWarrior(a, b, c, d) : kind === 'p' ? tPaladin(a, b, c, d) : kind === 'b' ? tBlade(-2.45 + a * 0.045) : tHammer(-2.32 + a * 0.07); TT.fr.set(key, f); } return f; }
function tPose(kind, b, hd, ws, wp) { const key = 'P' + kind + b + hd + ws + wp; let f = TT.fr.get(key); if (f) return f;
  const wr = kind === 'w', cw = wr ? 190 : 112, chh = wr ? 220 : 166, ox = wr ? 52 : 46, oy = wr ? 210 : 156, c = mk(cw, chh), x = c.getContext('2d'), A = tLayer(kind, b, 0, ws, 0), Wp = tLayer(wr ? 'b' : 'h', wp), Bf = tLayer(kind, b, hd, ws, 1);
  x.drawImage(A.img, ox + A.dx, oy + A.dy); x.drawImage(Wp.img, ox - (wr ? 12 : 10) - ws + Wp.dx, oy - (wr ? 76 : 66) + Wp.dy); x.drawImage(Bf.img, ox + Bf.dx, oy + Bf.dy);
  const im = x.getImageData(0, 0, cw, chh), d = im.data, sd = wr ? -1 : 1, rc = hex(wr ? '#ff5a44' : '#ff9a6a'), rh = hex(wr ? '#ffc8a0' : '#fff0d0'), O = (px, py) => px < 0 || py < 0 || px >= cw || !d[(py * cw + px) * 4 + 3], rim = new Uint8Array(cw * chh);
  for (let py = 0; py < chh; py++) for (let px = 0; px < cw; px++) { const i = (py * cw + px) * 4; if (!d[i + 3] || !O(px + sd, py) || (!wr && px - ox >= 2 && py - oy > -87 && py - oy < -20)) continue; const cc = O(px, py - 1) ? rh : rc; rim[i >> 2] = 1; d[i] = cc[0]; d[i + 1] = cc[1]; d[i + 2] = cc[2]; }
  x.putImageData(im, 0, 0); f = { img: c, ox, oy };
  if (!hd && !ws && !wp) { const k = f.sil = mk(cw, chh), kx = k.getContext('2d'), km = kx.createImageData(cw, chh), e = km.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const r = rim[i >> 2]; e[i] = r ? rc[0] : 2; e[i + 1] = r ? rc[1] : 1; e[i + 2] = r ? rc[2] : 3; e[i + 3] = 255; } kx.putImageData(km, 0, 0); }
  TT.fr.set(key, f); return f; }
/* cloth in the wind: columns streaming to the right, folds shaded per pixel and merged into runs */
function tCape(ax, ay, n, len, droop, lift, pal, rim, trim, ph, gust, boost, seed, torn) {
  const t = time, np = pal.length - 1;
  for (let j = 0; j < n; j++) {
    const u = j / (n - 1), env = min(1, j / 8), a = 0.34 * j - 2.8 * t + ph, wob = (sin(a) * 3.4 * gust + sin(a * 0.43 + 1.7 + ph) * 2.6) * u * env;
    const top = ay + u * u * droop + wob - sin(u * PI) * 2.5 * gust, tr = hash(floor(j / 3), seed);
    let bot = ay + len - u ** 1.25 * lift * (0.7 + 0.3 * gust) + wob * 1.25 + sin(a + 2.2) * 3.2 * u * env - (tr < torn ? (2 + tr / torn * 7 * (1 + torn * 2)) * (0.3 + u) : 0) - ((j * 5 + seed) % 7 === 0 ? 2 : 0);
    if (j > n - 7) bot -= (j - (n - 7)) ** 2 * 0.6;
    const y0 = round(top), y1 = round(bot), hgt = y1 - y0, x = round(ax + j); if (hgt < 2) continue;
    let q0 = -1, ys = y0; const kf = 0.5 * (0.3 + 0.7 * env), b0 = 0.5 + 0.12 * (1 - u) + boost, w2 = 0.12 * j - 0.7 * t + ph * 1.3;
    for (let y = y0; y < y1; y++) { const s = (y - y0) / hgt; let q = (b0 + kf * cos(a + s * 2.3 + 1.2 * sin(w2 + s * 2.4)) - 0.2 * s) * np; q = q < 0 ? 0 : q > np ? np : (q + 0.5) | 0;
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
  skullS: ['...cdddd...', '..cddddddc.', '.cdddddeddc', '.cdaadddddc', '.caaaddcdc.', '.cdaaddcc..', '..cddadc...', '..bcdcdc...', '...bcbc....'],
  skullT: ['..cdddc...', '.cdddddc..', 'cddeddddc.', 'cdaaddaadc', 'cdaaddaadc', '.cddaaddc.', '..bcccb...'],
  jaw: ['c.....c', 'cdcdcdc', '.bcccb.'], pelvis: ['cd.....dc', 'cddc.cddc', '.cdddddc.', '.cda.adc.', '..cd.dc..', '...b.b...'],
  arm: ['..c.c.d..', '.cc.c.d.d', '.cd.d.d.d', '.cdcdcdcd', '.bcdddddd', '..bcdddd.', '..bccdd..', '..bfghd..', '..bccdd..', '.bcccddd.', '.bccdddd.', '.bccddde.', '.bcccddd.', '..bccdd..'],
  knight: ['..bccd....bcccd...............', '.bcdddd..bcdddddfggggg........', 'bcdaadddbcdddddfgghggggbcc....', 'bcdaaddcccddddfggghgggbcddcc..', 'bcddddccbcdddfgggggggbcdddddcd', '.bcccc..bccdfffgggggbccddddcdd', '..........bbb..fffbbb.bbcccbcc'],
  horse: ['.....cddddc...', '..ccdddddddc..', '.cddddaadddddc', 'cdddddaaddddc.', 'cddcdcdddcc...', '.bcbcbccc.....', '..b.b.b.......'],
  ribs: ['.cd..cd..cd..c.', 'c..dc..dc..dc.d', 'c..bc..bc..bc.d', 'c...c...c...c.c', 'c...c...c...c.c', 'bcdcbcdcbcdcbcd'],
  wheel: ['....bcccd....', '..bc..c..cd..', '.b.c..c..c.d.', 'b...c.c.c...d', 'b....ccc....d', 'bcccccecccccd'],
  kite: ['.bcccccd.', 'bfggcgghd', 'bfggcgghd', 'bfggcgghd', 'bcccccccd', 'bfggcgghd', '.bfgcghd.', '.bfgcghd.', '..bfchd..', '..bgchd..', '...bcd...', '....c....'],
  round: ['..bcccd..', '.bfggghd.', 'bfgggghhd', 'cfggcdghd', 'cfgcdeghd', 'cfggcgghd', 'bffggghhd', '.bfffghd.', '..bcccd..'] };
const TSTONE = ['#030206', '#07050c', '#0c0912', '#120e1a', '#1a1422', '#231a2c', '#2e2236', '#3a2c42', '#48384e', '#5a485e', '#70606e', '#8c7c86', '#b0a2a6'];
function buildTitle() { for (const _ of tBuild()); TT.ready = true; }
function* tBuild() {
  const { EX, EY, ER, KX, PX, M, V } = TT, SW = W + M * 2, SH = H + V * 2; TT.PY = round(tMound(PX));
  const lay = () => { const c = mk(SW, SH), x = c.getContext('2d'); x.translate(M, V); return [c, (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(round(a), round(b), max(1, round(w)), max(1, round(h))); }, x]; };
  const SKY = ['#04020a', '#090311', '#120518', '#1d071d', '#2c0920', '#420b21', '#5e0e22', '#821426', '#a81c28', '#d2302a', '#f0602c', '#ffae5c', '#ffe8b4'];
  // sky: violet-black zenith, a burning horizon, slow whorls, the corona with streamers
  TT.sky = paint(SW, SH, (x0, y0) => { const x = x0 - M, y = y0 - V, d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return 0; const hz = clamp((y - 40) / 170, 0, 1), sw = fbm(x * 0.008 + fbm(x * 0.02, y * 0.03) * 1.4, y * 0.02 + 4);
    return clamp(0.03 + 0.36 * hz ** 1.7 + (sw - 0.5) * 0.2 * (0.35 + hz) + (hash(x, y) > 0.9984 && y < 120 && d > 90 ? 0.3 : 0) + exp(-(d - ER) / 4) * 0.9 + exp(-(d - ER) / 20) * 0.55 * (0.62 + 0.38 * sin(a * 9 + sin(a * 3) * 2)) + exp(-(d - ER) / 75) * 0.34 * (0.8 + 0.2 * sin(a * 5 + 1)), 0, 1); }, SKY); yield;
  // storm clouds, backlit: thin edges glow, the cores stay dark
  const cloud = (seed, h, dens, lo, hi, sc, lin) => paint(512, h, (x, y) => { const nz = xx => fbm(xx * sc + seed, y * sc * 2.6 + seed) * 0.72 + fbm(xx * sc * 3.3, y * sc * 7 + seed) * 0.28, u = x / 512, v = (nz(x) * (1 - u) + nz(x - 512) * u - dens) * (1 - (abs(y - h / 2) / (h / 2)) ** 2); if (v < 0.015) return -1; return clamp(lo + (hi - lo) * (lin * exp(-v * 16) + (1 - lin) * min(1, v * 3)) + (y / h) * 0.05, 0, 1); }, SKY);
  TT.cl = [cloud(3, 80, 0.5, 0.2, 0.5, 0.015, 0.75)]; yield; TT.cl.push(cloud(11, 130, 0.5, 0.06, 0.62, 0.011, 0.92)); yield; TT.cl.push(cloud(23, 96, 0.43, 0.015, 0.36, 0.008, 0.95)); yield;
  // 1: the far ridge, almost lost in the haze
  TT.l1 = paint(SW, SH, (x0, y0) => { const x = x0 - M, y = y0 - V, k = floor(x / 9), tw = hash(k, 5) < 0.3 ? 6 + hash(k, 6) * 16 - abs((x % 9 + 9) % 9 - 4) * (hash(k, 7) < 0.5 ? 3 : 0.4) : 0, top = 201 - fbm(x * 0.011, 5) * 30 - max(0, tw); if (y < top) return -1; return clamp(0.37 + (y - top) * 0.004 + (y - top < 1.5 ? 0.06 : 0), 0, 0.5); }, SKY);
  yield;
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
  TT.l2 = town(501, 34, 212, 22, 56, ['#3a0a1b', '#4c0c1f', '#6c1024', '#8a1626'], 0.36, x => x > 258 && x < 372)[0];
  yield;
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
  yield;
  // the plain: a ground plane in perspective with blood pools that mirror the eclipse; drawn in sheared strips
  TT.plain = paint(SW, 72, (x0, rr) => { const x = x0 - M, d = rr / 72, px = (x - 240) / (0.28 + 0.72 * d), p = fbm(px * 0.016 + 3, d * 5 + 3); let v = 0.07 + 0.07 * d + (fbm(px * 0.03 + 9, d * 9) - 0.5) * 0.16 + (1 - d) * 0.2; if (p > 0.6) v += 0.08 + 0.55 * exp(-abs(x - EX) / (26 + 90 * d)) * (1 - d * 0.5); if (floor(d * d * 46) % 4 === 0) v -= 0.03; return clamp(v, 0.02, 0.8); }, RED);
  yield;
  // 4: things standing on the plain: a broken wall, crosses, a gallows
  { const [c, r, cx] = lay(), K = '#07030a', K2 = '#12050e', E = '#6a1022'; TT.l4 = c;
    for (let x = 190; x < 236; x++) { const hh = 14 + floor(fbm(x * 0.2, 2) * 12) - (x > 204 && x < 216 ? 10 - abs(x - 210) * 1.2 : 0); r(x, 236 - hh, 1, hh + 20, (x + floor(hh / 4)) % 7 === 0 ? K : K2); r(x, 236 - hh, 1, 1, E); } r(236, 216, 1, 40, E);
    for (const [x, hh, ln] of [[150, 16, 2], [166, 12, -2], [178, 18, 1], [246, 15, -1], [258, 11, 2]]) { line(cx, x, 240, x + ln, 240 - hh, K, 2); r(x + ln * 0.7 - 3, 240 - hh * 0.72, 7, 2, K); r(x + ln + 1, 240 - hh, 1, hh, E); }
    r(104, 206, 2, 40, K); r(104, 206, 22, 2, K); line(cx, 106, 214, 112, 207, K, 1); r(122, 208, 1, 7, K2); r(121, 215, 3, 4, K); r(120, 219, 5, 7, K); r(105, 206, 21, 1, E); }
  yield;
  // the mound of the fallen: a heap with ridges and hollows shaded from the ring, blood lying in the hollows, and the dead and their gear half-buried in clusters
  { const hf = (x, y) => fbm(x * 0.05 + 7, y * 0.11 + 3) + 0.5 * fbm(x * 0.13, y * 0.2 + 9), sf = x => round(tMound(x)), OUT = '#050207';
    TT.hill = paint(SW, SH, (x0, y0) => { const x = x0 - M, y = y0 - V, e = y - tMound(x); if (e < 0) return -1; const lit = exp(-abs(x - EX) / 110); if (e < 1) return (lit > 0.5 ? 8 : lit > 0.25 ? 7 : 6) / 12; if (e < 2.2) return 5 / 12;
      const sg = x < EX ? 1 : -1, h0 = hf(x, y), s = h0 - hf(x + sg * 2.5, y - 2.5); let q = s > 0.085 ? 5 : s > 0.03 ? 4 : s > -0.035 ? 3 : s > -0.09 ? 2 : 1; if (h0 < 0.52) q--; if (abs(x - EX) > 120) q--; if (e > 44) q--; return clamp(q, 1, 5) / 12; }, RED);
    let cc = TT.hill.getContext('2d'); cc.translate(M, V); const c0 = cc, F = (x, y, w, h, col) => { cc.fillStyle = col; cc.fillRect(round(x), round(y), w, h); }, li = x => x < EX ? 1 : -1;
    const hz = (col, a) => { if (!a) return col; const k = hex(col); return `rgb(${round(k[0] + (46 - k[0]) * a)},${round(k[1] + (9 - k[1]) * a)},${round(k[2] + (24 - k[2]) * a)})`; };
    const csh = (x, y, w) => { const s = li(x); F(x + (s > 0 ? -3 : 2), y, w + 1, 2, '#07030a'); F(x + (s > 0 ? -5 : 5), y + 1, w - 1, 1, '#07030a'); }, lap = (x, y, w, sd) => { for (let i = -1; i <= w; i++) if (hash(i, sd) < 0.62) F(x + i, y - (hash(i, sd + 1) < 0.35 ? 1 : 0), 1, 2, hash(i, sd + 2) < 0.2 ? '#5c0c18' : hash(i, sd + 3) < 0.5 ? '#1f0713' : '#2e0918'); };
    // heroes' contact and cast shadows
    for (const [X, a, b, dir] of [[KX, -24, 22, 1], [PX, -25, 22, -1]]) { const Y = sf(X); F(X + a, Y, b - a, 1, '#030104'); F(X + a + 1, Y + 1, b - a - 2, 1, '#030104'); F(X + a + 4, Y + 2, b - a - 8, 1, '#07030a'); for (let i = 0; i < 46; i++) { const x = dir > 0 ? X + b + i : X + a - 1 - i, hh = round(3.4 * (1 - i / 46)); if (hh > 0) F(x, sf(x), 1, hh, '#07030a'); } }
    // clods, stones in the mud, roots
    for (let k = 0; k < 90; k++) { const x = 196 + hash(k, 401) * 280, dp = 5 + hash(k, 402) * 58, y = sf(x) + dp, w = 2 + floor(hash(k, 403) * 3 + dp / 30); if (y > H + 4) continue; F(x, y, w, 1, '#440b1d'); F(x + (li(x) > 0 ? w - 1 : 0), y, 1, 1, '#600e22'); F(x, y + 1, w, 1, '#0b030a'); if (w > 3) F(x + 1, y - 1, w - 2, 1, '#2e0918'); }
    for (const [x, dp, len, dr] of [[232, 12, 16, 1], [372, 16, 20, -1], [436, 20, 14, 1], [300, 44, 18, -1]]) { let px = x, py = sf(x) + dp; for (let i = 0; i < len; i++) { F(px, py + 1, 1, 1, '#0b030a'); F(px, py, 1, 1, i % 5 === 4 ? '#600e22' : '#3a161c'); px += dr; if (hash(i, x) < 0.4) py += hash(i, x + 1) < 0.6 ? 1 : -1; if (i === (len >> 1)) F(px, py - 2, 1, 2, '#3a161c'); } }
    // blood lying in the hollows, with the ring's light on the far lip
    TT.pools = []; const pool = (cx, cy, rx, ry) => { const inp = (x, y) => y - tMound(x) > 3 && ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + (hf(x, y) - 0.72) * 1.5 < 1; TT.pools.push([cx, cy, rx]);
      for (let y = cy - ry - 1; y <= cy + ry + 1; y++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) { if (!inp(x, y)) { if (inp(x, y - 1)) F(x, y, 1, 1, '#07030a'); continue; } F(x, y, 1, 1, !inp(x, y - 1) ? '#c82830' : !inp(x, y - 2) ? '#8c1420' : !inp(x, y + 1) ? '#2a0610' : (x + y * 3) % 11 === 0 ? '#6e0e1a' : '#5c0c18'); }
      for (let x = cx - (rx >> 1); x < cx - (rx >> 1) + 4; x++) if (inp(x, cy - 1) && inp(x, cy - 3)) F(x, cy - 1, 1, 1, x === cx - (rx >> 1) ? '#ffe8b4' : '#ff8a6a'); };
    pool(PX - 36, sf(PX - 36) + 17, 9, 3); pool(KX + 38, sf(KX + 38) + 16, 8, 3); pool(330, 236, 12, 4); pool(398, 246, 10, 3); pool(236, 262, 9, 3); pool(284, 262, 12, 3); pool(444, 258, 9, 3);
    const run = (x, y, len, sd) => { for (let i = 0; i < len; i++) { F(x, y, 1, 1, i > len - 3 ? '#c82830' : i % 4 === 3 ? '#8c1420' : '#5c0c18'); y++; const r = hash(i, sd); if (r < 0.28) x += r < 0.14 ? 1 : -1; } F(x, y, 1, 1, '#ff8a6a'); };
    // plotted shapes: collected, outlined dark, then coloured
    let pts = []; const P = (x, y, col) => pts.push([round(x), round(y), col]), flush = maxY => { for (const p of pts) if (maxY == null || p[1] < maxY) { F(p[0] - 1, p[1], 3, 1, OUT); F(p[0], p[1] - 1, 1, 3, OUT); } for (const p of pts) if (maxY == null || p[1] < maxY) F(p[0], p[1], 1, 1, p[2]); pts = []; }, seg = (x0, y0, x1, y1, col, c2) => { const n = max(abs(x1 - x0), abs(y1 - y0), 1); for (let i = 0; i <= n; i++) P(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c2 && i < n * 0.4 ? c2 : col); };
    const B = ['#14080c', '#6e6254', '#a89c88', '#d8ceb8', '#fff6e0'], ST = ['#0a0c16', '#343e58', '#5e6e90', '#9aaac8', '#e0ecff', '#5c0c18', '#96121f', '#d82c3a'], STL = ['#0a0c16', '#343e58', '#5e6e90', '#9aaac8', '#e0ecff', '#3a2414', '#5a3a20', '#7a5428'];
    const stamp = (name, x, y, pal, rimc, o = {}) => { const map = TSPR[name], hh = map.length - (o.bury || 0), ww = max(...map.map(r => r.length)), s = li(x + ww / 2), get = (q, rr) => rr < 0 || rr >= hh || q < 0 || q >= ww ? '.' : (map[rr][o.flip ? ww - 1 - q : q] || '.'), sh = rr => round((rr - hh) * (o.tilt || 0)); x = round(x); y = round(y);
      if (!o.nosh) csh(x, y + hh - 1, ww);
      for (let rr = 0; rr < hh; rr++) for (let q = 0; q < ww; q++) if (get(q, rr) !== '.') { F(x + q - 1 + sh(rr), y + rr, 3, 1, OUT); F(x + q + sh(rr), y + rr - 1, 1, 3, OUT); }
      for (let rr = 0; rr < hh; rr++) for (let q = 0; q < ww; q++) { const ch = get(q, rr); if (ch === '.') continue; F(x + q + sh(rr), y + rr, 1, 1, hz(ch !== 'a' && (get(q + s, rr) === '.' || get(q, rr - 1) === '.') ? rimc : o.chip && hash(q + o.chip, rr) < 0.06 ? pal[0] : pal[ch.charCodeAt(0) - 97], o.haze)); }
      if (o.bury || o.lap) lap(x, y + hh - 1, ww, x + y); };
    const CRIM = ['#5c0c18', '#96121f', '#d82c3a'], BONEC = ['#6e6254', '#a89c88', '#d8ceb8'], BLUE = ['#16235e', '#22398c', '#3454b0'], OCH = ['#7a4e12', '#a87220', '#d89a28'], BLK = ['#16121e', '#2c263a', '#4e4662'];
    const DES = [(u, v) => abs(v - 0.3 - abs(u) * 0.35) < 0.11, (u, v) => abs(u) < 0.28, (u, v) => abs(abs(u) - abs(v * 2 - 1) * 0.9) < 0.24, (u, v) => u + (v * 2 - 1) > 0, (u, v) => abs(hypot(u, v * 2 - 1) - 0.52) < 0.17, (u, v) => (v < 0.5) !== (u < 0)];
    const shield = (x, y, w, h, shape, des, c1, c2, tilt, bury, seed, haze) => { const ins = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h) return false; const u = (i + 0.5) / w * 2 - 1, v = (j + 0.5) / h; if (seed && hash(i + seed, j) < 0.5 && hypot(i - w * hash(seed, 1), j - h * 0.2 * hash(seed, 2)) < 2.2) return false; return shape === 0 ? u * u + (v * 2 - 1) ** 2 <= 1 : shape === 1 ? abs(u) <= (v < 0.4 ? 1 : 1 - ((v - 0.4) / 0.6) ** 1.4) : abs(u) <= (v < 0.55 ? 1 : sqrt(max(0, 1 - ((v - 0.55) / 0.45) ** 2))); }, s = li(x + w / 2), hb = h - bury, sh = j => round((j - hb) * tilt);
      if (cc === c0) csh(x, y + hb - 1, w);
      for (let j = 0; j < hb; j++) for (let i = 0; i < w; i++) if (ins(i, j)) { F(x + i - 1 + sh(j), y + j, 3, 1, OUT); F(x + i + sh(j), y + j - 1, 1, 3, OUT); }
      for (let j = 0; j < hb; j++) for (let i = 0; i < w; i++) { if (!ins(i, j)) continue; const edge = !ins(i - 1, j) || !ins(i + 1, j) || !ins(i, j - 1) || !ins(i, j + 1), u = (i + 0.5) / w * 2 - 1, v = (j + 0.5) / h; let col;
        if (edge) col = !ins(i + s, j) || !ins(i, j - 1) ? '#ffc8a8' : '#343e58'; else if (!ins(i - 2, j) || !ins(i + 2, j) || !ins(i, j - 2)) col = u * s > 0 ? '#9aaac8' : '#5e6e90'; else if (hash(i * 7 + seed, j * 3) < 0.05) col = '#14080c'; else col = (DES[des](u, v) ? c2 : c1)[u * s > 0.25 ? 2 : u * s < -0.35 ? 0 : 1]; F(x + i + sh(j), y + j, 1, 1, hz(col, haze)); }
      if (shape === 0) { F(x + (w >> 1) - 1 + sh(h >> 1), y + (h >> 1) - 1, 3, 3, '#5e6e90'); F(x + (w >> 1) - 1 + sh(h >> 1) + (s > 0 ? 2 : 0), y + (h >> 1) - 1, 1, 1, '#e0ecff'); } if (bury && cc === c0) lap(x + sh(hb), y + hb - 1, w, seed + 9); };
    const ribs = (x, y, s, dir, haze) => { const n = 6, L = round(15 * s); seg(x, y + 2, x + dir * L, y, hz(B[2], haze), hz(B[3], haze)); for (let k = 0; k < n; k++) { const bx = x + dir * (2 + k * 2.6 * s), by = y + 2 - round(2 * (k * 2.6 * s) / L), hh = round((4.6 - abs(k - 2.2) * 0.9) * s + 2); for (let j = 1; j <= hh; j++) P(bx + dir * round(sin(j / hh * PI * 0.9) * 2.2 * s) * -1, by + j, hz(j < hh * 0.5 ? B[3] : j < hh - 1 ? B[2] : B[1], haze)); } flush(); };
    const swordA = (x, y, lean, len, haze) => { const tx = x + lean, ty = y - len, s = li(x), gx = x + lean * 0.72, gy = y - len * 0.72, n = hypot(lean, len), ux = -len / n, uy = -lean / n; csh(x - 2, y, 6); for (let i = 0; i < 9; i++) F(x + (s > 0 ? -2 - i : 3 + i), y + 1 + (i >> 2), 1, 1, '#07030a');
      seg(x, y, gx, gy, hz(s > 0 ? '#e0ecff' : '#9aaac8', haze)); seg(x - s, y, gx - s, gy, hz('#5e6e90', haze)); seg(gx - ux * 4, gy + uy * 4, gx + ux * 4, gy - uy * 4, hz('#9a4226', haze), hz('#e08a50', haze)); seg(gx, gy, tx, ty, hz('#5a3a20', haze)); P(tx, ty, hz('#e08a50', haze)); P(tx, ty - 1, hz('#e08a50', haze)); flush(); };
    const arrow = (x, y, lean, len) => { const tx = x + lean, ty = y - len; for (let i = 0; i <= len; i++) { const px = round(x + lean * i / len), py = y - i; F(px + 1, py, 1, 1, OUT); F(px, py, 1, 1, i > len - 4 ? (i & 1 ? '#d8ceb8' : '#96121f') : '#7a5428'); } F(tx - 1, ty + 1, 1, 2, '#a89c88'); F(tx + 1, ty + 1, 1, 2, '#6e6254'); };
    const stone = (x, y, w, h, sd) => { const s = li(x); csh(x, y + h - 1, w); F(x - 1, y - 1, w + 2, h + 1, OUT); F(x, y, w, h, '#231a2c'); F(x, y, w, 1, '#5a485e'); F(x, y + 1, w, 1, '#3a2c42'); F(s > 0 ? x + w - 1 : x, y, 1, h, '#8c5a5e'); F(s > 0 ? x : x + w - 1, y + 1, 1, h - 1, '#120e1a'); for (let i = 2; i < w - 2; i += 3) if (hash(i, sd) < 0.5) F(x + i, y + 2 + floor(hash(i, sd + 1) * (h - 3)), 2, 1, '#120e1a'); F(x + floor(w * 0.4), y, 1, 3, '#120e1a'); lap(x, y + h - 1, w, sd); };
    // ---- far, up the slope: smaller and hazier ----
    const y0 = (x, dp) => sf(x) + dp;
    stone(424, y0(424, 4), 13, 7, 3); stone(440, y0(440, 9), 8, 5, 5); stone(206, y0(206, 5), 10, 6, 7);
    stamp('skull', 396, y0(396, 2), B, '#ffe2b4', { haze: 0.3, tilt: 0.12, bury: 2 }); stamp('skullT', 236, y0(236, 3), B, '#ffe2b4', { haze: 0.3, bury: 1 }); shield(408, y0(408, 3), 8, 10, 1, 1, BLK, BONEC, 0.2, 3, 4, 0.3); stamp('helm', 220, y0(220, 6), ST, '#ffc8a8', { haze: 0.25, flip: 1, bury: 2 });
    for (const [x, ln, l] of [[392, -2, 9], [399, 1, 11], [403, 3, 8], [228, -3, 10], [233, 1, 8]]) arrow(x, y0(x, 5), ln, l);
    swordA(214, y0(214, 6), -4, 15, 0.25); swordA(446, y0(446, 6), 5, 17, 0.25);
    // ---- the middle of the slope ----
    stamp('knight', 314, y0(314, 9), ST, '#ffc8a8', { lap: 1 }); run(326, y0(326, 16), 14, 3); run(338, y0(338, 16), 9, 5);
    stamp('arm', 378, y0(378, 2), STL, '#ffc8a8', { bury: 3, tilt: -0.1 }); run(383, y0(383, 12), 16, 8);
    shield(346, y0(346, 16), 11, 14, 1, 0, CRIM, BONEC, -0.22, 3, 11, 0); arrow(352, y0(352, 19), 4, 12); stamp('skullS', 362, y0(362, 20), B, '#ffe2b4', { tilt: -0.15, bury: 1 }); stamp('jaw', 374, y0(374, 28), B, '#ffe2b4', { nosh: 1 });
    ribs(410, y0(410, 16), 1, 1, 0.1); stamp('pelvis', 430, y0(430, 18), B, '#ffe2b4', { haze: 0.1, bury: 1 }); stamp('skullT', 400, y0(400, 12), B, '#ffe2b4', { flip: 1, tilt: 0.2, haze: 0.1 });
    // trampled standard: cloth pressed into the mud, its pole snapped
    { const x = 254, y = y0(254, 9); csh(x, y + 8, 26); for (let j = 0; j < 9; j++) for (let i = 0; i < 26; i++) { const xx = x + i + (j >> 1), e = j === 0 || j === 8 || i === 0 || i >= 25 - ((j * 5 + 3) % 4); if (i > 25 - ((j * 5 + 3) % 4)) continue; const f = sin(i * 0.9 + j * 0.5); F(xx, y + j, 1, 1, e ? OUT : abs(j - 4) < 2 ? (f > 0.3 ? '#d8ceb8' : f < -0.5 ? '#6e6254' : '#a89c88') : (f > 0.4 ? '#b81e2c' : f < -0.5 ? '#4a0a14' : '#7c101c')); } for (let i = 0; i < 26; i += 4) if (hash(i, 55) < 0.6) F(x + i + 2, y + 2 + floor(hash(i, 56) * 5), 2, 1, '#1f0713'); seg(x - 12, y + 12, x + 4, y + 7, '#5a3a20', '#7a5428'); flush(); lap(x + 3, y + 8, 22, 77); }
    // ---- near the viewer: larger, sharper ----
    // the cart: a great wheel half sunk, axle and boards
    { const cx = 412, cy = y0(412, 30), gy = cy + 5; csh(cx - 12, gy - 1, 24); for (let a = 0; a < 6.283; a += 0.035) { if (a > 5.2 && a < 5.75) continue; const ca = cos(a), sa = sin(a); P(cx + ca * 12, cy + sa * 13, sa < -0.3 ? '#a07a3c' : '#7a5428'); P(cx + ca * 10.6, cy + sa * 11.6, '#4a3018'); } for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + 0.3; if (k === 5) continue; seg(cx, cy, cx + cos(a) * 10, cy + sin(a) * 11, '#5a3a20', '#7a5428'); } flush(gy); F(cx - 2, cy - 2, 5, 5, OUT); F(cx - 1, cy - 1, 3, 3, '#5e6e90'); F(cx + (li(cx) > 0 ? 1 : -1), cy - 1, 1, 1, '#e0ecff'); lap(cx - 13, gy - 1, 26, 31);
      seg(cx - 30, gy - 6, cx - 9, gy - 1, '#5a3a20', '#7a5428'); seg(cx - 30, gy - 5, cx - 10, gy, '#3a2414'); seg(cx - 26, gy + 5, cx - 6, gy + 8, '#5a3a20', '#7a5428'); seg(cx - 26, gy + 6, cx - 6, gy + 9, '#3a2414'); flush(); F(cx - 20, gy - 4, 1, 2, '#9aaac8'); F(cx - 14, gy + 6, 1, 2, '#9aaac8'); }
    // the horse: skull, neck, a cage of ribs, pelvis, legs folded under
    { const x = 292, y = y0(292, 32); csh(x, y + 13, 46); for (let i = 0; i < 6; i++) { P(x + 12 + i * 2, y + 6 - i, B[2]); P(x + 12 + i * 2, y + 7 - i, B[1]); } flush(); ribs(x + 22, y - 1, 1.5, 1); seg(x + 44, y - 2, x + 50, y + 6, B[2], B[3]); seg(x + 26, y + 9, x + 20, y + 15, B[2], B[3]); seg(x + 20, y + 15, x + 27, y + 19, B[1]); seg(x + 46, y + 4, x + 53, y + 11, B[2], B[3]); seg(x + 53, y + 11, x + 47, y + 17, B[1]); flush(); stamp('pelvis', x + 41, y - 3, B, '#ffe2b4', { nosh: 1 }); stamp('horse', x, y + 4, B, '#ffe2b4', { lap: 1 }); }
    stamp('big', 272, y0(272, 30), B, '#ffe2b4', { tilt: 0.1, bury: 1 }); stamp('skullS', 344, y0(344, 34), B, '#ffe2b4', { flip: 1, chip: 4, bury: 2 }); stamp('helm', 258, y0(258, 24), ST, '#ffc8a8', { tilt: -0.2, bury: 2 });
    shield(362, y0(362, 38), 15, 19, 2, 5, BLUE, BONEC, 0.18, 4, 23, 0); swordA(384, y0(384, 52), 9, 22, 0); stamp('knight', 222, y0(222, 12), STL, '#ffc8a8', { flip: 1, bury: 2, chip: 7 }); run(236, y0(236, 18), 8, 12);
    stamp('big', 452, y0(452, 20), B, '#ffe2b4', { flip: 1, bury: 3, tilt: -0.1 }); shield(462, y0(462, 30), 12, 12, 0, 2, CRIM, OCH, 0, 4, 31, 0); stamp('skull', 244, y0(244, 22), B, '#ffe2b4', { flip: 1, tilt: 0.15 });
    for (const [x, dp, ln, l] of [[286, 28, 3, 13], [290, 29, -2, 10], [352, 44, 2, 12], [436, 30, -4, 14], [250, 30, 4, 11]]) arrow(x, y0(x, dp), ln, l);
    // a rat's two holes, a spear with room for a pennant, two fire pits
    TT.rat = [[300, y0(300, 22)], [336, y0(336, 24)]]; for (const [x, y] of TT.rat) { F(x - 3, y - 2, 6, 3, '#030104'); F(x - 2, y - 3, 4, 1, '#030104'); F(x - 3, y - 3, 1, 1, '#440b1d'); F(x - 2, y - 4, 4, 1, '#440b1d'); }
    { const x = 456, yb = y0(456, 3), tx = x + 6, ty = yb - 46; line(cc, x - 1, yb - 1, tx - 1, ty - 1, OUT, 3); line(cc, x, yb, tx, ty, '#7a5428', 1); F(tx - 2, ty - 7, 5, 9, OUT); F(tx, ty - 6, 1, 7, '#9aaac8'); F(tx - 1, ty - 3, 3, 3, '#5e6e90'); F(tx - 1, ty - 3, 1, 3, '#e0ecff'); TT.pen = [tx + 1, ty + 3]; }
    TT.fires = [[240, y0(240, 6)], [440, y0(440, 22)]]; for (const [x, y] of TT.fires) { csh(x - 4, y, 8); F(x - 5, y - 1, 10, 2, OUT); F(x - 4, y - 1, 3, 1, '#3a2414'); F(x + 1, y - 1, 3, 1, '#5a3a20'); F(x - 2, y - 2, 5, 1, '#1a0c10'); F(x - 1, y - 1, 2, 1, '#a02408'); }
    // the loose shield rocks in the gusts: three tilts, kept apart from the heap
    TT.loose = [-0.14, 0, 0.14].map(tl => { const k = mk(20, 16); cc = k.getContext('2d'); cc.translate(4, 2); shield(0, 0, 12, 12, 0, 4, OCH, BLK, tl, 2, 0, 0); cc = c0; return k; }); TT.looseAt = [386, y0(386, 26)]; csh(386, TT.looseAt[1] + 9, 12);
    TT.spots = [[304, y0(292, 32) + 2], [278, y0(272, 30) - 1], [412, y0(412, 30) - 14], [328, y0(314, 9) - 1], [457, y0(452, 20) - 1], [369, y0(362, 38) - 1]];
    TT.glints = [[319, y0(314, 9) + 2], [351, y0(346, 16) + 1], [380, y0(378, 2) + 1], [369, y0(362, 38) + 1], [413, y0(412, 30)], [260, y0(258, 24) + 1], [224, y0(220, 6) + 1], [240, y0(222, 12) + 2], [467, y0(462, 30) + 1]];
    const k = TT.hillK = mk(SW, SH), kx = k.getContext('2d'); kx.drawImage(TT.hill, 0, 0); kx.globalCompositeOperation = 'source-in'; kx.fillStyle = '#030104'; kx.fillRect(0, 0, SW, SH);
    // the paladin's sigil as points on a flat disc: [radius, angle, group, tone]; projected and turned each frame
    { const S = TT.sig = [], ringp = (r, gI, tn) => { const n = round(r * 6.6); for (let i = 0; i < n; i++) S.push([r, i / n * PI * 2, gI, tn]); }, GL = ['101101010010010', '111001010100111', '010111010010010', '100110101110100', '101010101010101', '111101111100100', '010101101010111', '001011101011001'];
      ringp(30, 2, 0); ringp(23, 2, 1); for (let k2 = 0; k2 < 12; k2++) { const gl = GL[k2 % 8], th = k2 / 12 * PI * 2; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (gl[j * 3 + i] === '1') S.push([28.5 - j, th + (i - 1) * 1.15 / 26, 2, 2]); }
      ringp(15, 1, 0); for (let k2 = 0; k2 < 8; k2++) { const th = k2 / 8 * PI * 2; for (let j = 1; j < 6; j++) for (let i = -((5 - j) >> 1); i <= (5 - j) >> 1; i++) S.push([15 + j, th + i * 1.1 / 17, 1, 1]); }
      ringp(4, 0, 2); for (let k2 = 0; k2 < 8; k2++) for (let j = 6; j < (k2 % 2 ? 9 : 12); j++) S.push([j, k2 / 8 * PI * 2, 0, k2 % 2 ? 1 : 2]); S.push([0, 0, 0, 2], [1.5, 0, 0, 2], [1.5, PI / 2, 0, 2], [1.5, PI, 0, 2], [1.5, PI * 1.5, 0, 2]); } } yield;
  // foreground A: a low strip of rubble along the bottom edge; B: a ruined pillar at the far right edge, lit along the side that faces the ring
  { { const [c, r] = lay(); TT.fa = c; for (let x = -M; x < W + M; x++) { const hh = 2 + floor(fbm(x * 0.07, 3) * 6) + (hash(x, 9) < 0.07 ? 2 : 0); r(x, H - hh, 1, hh + V, '#07030a'); r(x, H - hh, 1, 1, '#4a0e1c'); r(x, H - hh + 1, 1, 1, '#1a0610'); } }
    const [c, r] = lay(), S = ['#07050c', '#120e1a', '#231a2c', '#3a2c42'], RIM = '#8a1626', HOT = '#d2302a'; TT.fb = c;
    for (let y = -V; y < H + V; y++) { const k = floor((y + V) / 9), row = (y + V) % 9, e = 470 + (hash(k, 4) < 0.4 ? 1 : 0) + (hash(k, 9) < 0.18 ? 2 : 0); r(e, y, SW, 1, row === 0 ? S[0] : S[1]); if (row) { r(e + 1, y, 2, 1, S[2]); r(e + 3, y, 1, 1, (y & 1) ? S[2] : S[1]); r(e, y, 1, 1, hash(k, 7) < 0.5 ? HOT : RIM); r(e + 7 + floor(hash(k, 2) * 9), y, 1, 1, S[0]); if (row === 1) r(e + 1, y, 12, 1, S[3]); } r(e - 1, y, 1, 1, S[0]); }
    for (const [x, y, w] of [[456, H - 7, 16], [447, H - 3, 11]]) { r(x - 1, y - 1, w + 2, 20, S[0]); r(x, y, w, 20, S[1]); r(x, y, w, 1, RIM); r(x, y, 1, 20, HOT); r(x + 1, y + 1, w - 2, 1, S[2]); } }
  for (const n of ['fa', 'fb']) { const k = TT[n + 'K'] = mk(SW, SH), kx = k.getContext('2d'); kx.drawImage(TT[n], 0, 0); kx.globalCompositeOperation = 'source-in'; kx.fillStyle = '#020103'; kx.fillRect(0, 0, SW, SH); }
  // the vignette is stepped and dithered, not a smooth falloff
  { const c = TT.vig = mk(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data; for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const q = clamp((hypot((xx - W / 2) / 300, (y - H * 0.52) / 300) - 0.3) / 0.7, 0, 1) * 4 + (BAYER[(xx & 3) + (y & 3) * 4] / 16 - 0.5) * 0.9; d[(y * W + xx) * 4 + 3] = clamp(floor(q + 0.5), 0, 4) * 44; } x.putImageData(im, 0, 0); } yield;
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
  yield; tLogoBuild(); yield;
  for (const kd of ['w', 'p']) for (let b = 0; b < 4; b++) for (let ws = 0; ws < 2; ws++) for (let hd = 0; hd < 3; hd++) for (let wp = 0; wp < 3; wp++) { tPose(kd, b, hd, ws, wp); yield; }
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
/* the opening, in seconds after the build is done; every cue below is a pure function of that clock, so a slow frame can never skip, repeat or strand one */
const TI = { spark: 0.9, ring: 2.5, sky1: 4.2, b2: 4.6, eye: 5.1, fl0: 5.2, sig0: 5.9, ham: 7.0, hill1: 7.0, rise0: 2.5, rise1: 7.2, logo0: 7.4, logo1: 8.2, sub: 8.4, menu: 8.6, c1: 9.1, c2: 9.35, end: 9.7 };
function tMkBolt(x0, x1, at, rel) { let x = x0 + random() * (x1 - x0), y = -6; const pts = [[x, y]]; while (y < 150) { y += 6 + random() * 12; x += (random() - 0.5) * 26; pts.push([x, y]); if (random() < 0.25) pts.push([x + (random() - 0.5) * 40, y + 14], [x, y]); } return { pts, t: at, rel }; }
function tCandle(cxm, top, hh, sd, lit, flare) { const t = time, f = sin(t * 13 + sd) * sin(t * 7.3 + sd * 2); R(cxm - 1, top, 3, hh, '#c8c0a4'); R(cxm - 1, top, 1, hh, '#fffdf0'); R(cxm + 1, top + 2, 1, hh - 2, '#7a7260'); R(cxm, top + 1, 1, 3, '#e9e2c8'); R(cxm - 2, top + 3, 1, 2, '#e9e2c8'); R(cxm, top - 1, 1, 1, '#1c1208'); if (!lit) return;
  R(cxm - 1, top - 4, 3, 3, '#f0602c'); R(cxm, top - 5 - (f > 0.2 ? 1 : 0), 1, 3, '#ffae5c'); R(cxm + (f > 0.5 ? 1 : f < -0.5 ? -1 : 0), top - 6, 1, 1, '#ffe8b4'); R(cxm, top - 3, 1, 2, '#ffe8b4'); tGlow(cxm, top - 3, 16, '255,140,60', 0.2 + 0.06 * f + 0.4 * flare); }
function drawTitle() {
  const T = TT, { M, V, ER, W: WS, P: PS } = T, t = time;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (!T.ready) { // build in short steps behind a single candle; the opening clock starts only when everything it needs exists
    if (!T.gen) T.gen = tBuild(); const s = Date.now(); let dn = false; do { dn = T.gen.next().done; } while (!dn && Date.now() - s < 12);
    g.fillStyle = '#020103'; g.fillRect(0, 0, W, H); tCandle(W >> 1, 132, 9, 0, 1, 0); if (dn) T.ready = true; return; }
  if (T.t0 == null) { T.t0 = t; T.last = t; T.wind = 0; T.snd = {}; T.bolts = [tMkBolt(120, 215, 0, TI.b2)]; T.wdE = T.fleeAt = null; T.nextBolt = t + TI.end + 5; T.nextBell = t + TI.end + 24; T.nextGust = t + TI.end + 7; T.gustAt = T.tollAt = T.burst = -99; WS.next = t + TI.end + 3; PS.next = t + TI.end + 6; WS.flareAt = PS.glint = -99; WS.ws = PS.ws = 0; }
  const dt = clamp(t - T.last, 0, 0.1), ti = t - T.t0, intro = ti < TI.end; T.last = t;
  const once = (k, at, fn) => { if (ti >= at && !T.snd[k]) { T.snd[k] = 1; if (ti < at + 0.4) try { fn(); } catch (e) { } } }, env = (at, dur) => t < at ? 0 : clamp(1 - (t - at) / dur, 0, 1);
  once('wind', 0.05, () => noise(2.4, 420, 0.1, 0.6, 0, 160)); once('bell', 0.3, () => sfx.bell()); once('th2', TI.b2, () => sfx.thunder()); once('holy', TI.sig0, () => sfx.holy()); once('boom', TI.logo1, () => sfx.boom());
  // ---- events on long timers ----
  if (!intro) { if (t >= T.nextBolt) { T.nextBolt = t + 6 + random() * 8; T.bolts.push(tMkBolt(20, 240, t)); WS.hd2 = PS.hd2 = t + 1.3; WS.flareAt = T.fleeAt = t; try { sfx.thunder(); } catch (e) { } }
    if (t >= T.nextBell) { T.nextBell = t + 34 + random() * 16; T.tollAt = T.burst = t; try { sfx.bell(); } catch (e) { } }
    if (t >= T.nextGust) { T.nextGust = t + 13 + random() * 10; T.gustAt = t; } }
  const bt = b => b.rel != null ? T.t0 + b.rel : b.t; if (T.bolts.length > 1) T.bolts = T.bolts.filter(b => t - bt(b) < 0.7);
  let strobe = 0, bolt = null; for (const b of T.bolts) { const u = (t - bt(b)) / 0.6; if (u >= 0 && u < 1) { const v = 1 - u, s = v * v * (0.55 + 0.45 * cos(v * 19)); if (s > strobe) { strobe = s; bolt = b; } } } T.strobe = strobe;
  const gE = at => { const x = t - at; return x < 0 ? 0 : x < 0.6 ? ease(x / 0.6) : clamp(1 - (x - 0.6) / 3.2, 0, 1); }, gustE = max(gE(T.gustAt), gE(T.t0 + TI.ham)), toll = env(T.tollAt, 2.2);
  const shake = max(2.5 * env(T.tollAt, 0.35), 5 * env(T.t0 + TI.logo1, 0.5), 1.5 * strobe * strobe), flash = env(T.t0 + TI.logo1, 0.4), ringF = env(T.t0 + TI.ring, 0.45);
  T.wind += dt * (1 + gustE * 1.6); const wd = T.wind;
  const ign = clamp((ti - TI.spark) / (TI.ring - TI.spark), 0, 1), sr = ease(clamp((ti - TI.ring) / (TI.sky1 - TI.ring), 0, 1)), fk = clamp((ti - TI.fl0) / 0.9, 0, 1), wk = ease(clamp((ti - TI.fl0 - 0.1) / 0.9, 0, 1)), hk = clamp((ti - TI.sig0) / 0.7, 0, 1), pk = ease(clamp((ti - TI.sig0 - 0.4) / 0.8, 0, 1)), hmk = clamp((ti - TI.ham) / 0.4, 0, 1), hr = ti >= TI.hill1 ? 1 : ease(clamp((ti - TI.fl0 - 0.1) / (TI.hill1 - TI.fl0 - 0.1), 0, 1)), shown = ti >= TI.b2;
  // gestures: each hero picks something small to do now and then
  for (const S of [WS, PS]) { if (t >= S.next) { S.g = 1 + floor(random() * 4); S.g0 = t; S.gd = S.g === 3 ? 2.6 : 3.4; S.next = t + S.gd + 5 + random() * 8; if (S.g === 4) S.ws ^= 1; if (S === PS && S.g === 4) S.glint = t; if (S === WS && S.g === 3) S.flareAt = t; }
    const u = S.g ? (t - S.g0) / S.gd : 2, on = u >= 0 && u < 1, look = t < (S.hd2 || 0); S.hd = look ? 2 : on && S.g === 1 ? 1 : on && S.g === 2 ? 2 : 0; S.wp = on && S.g === 3 ? round(sin(u * PI) * 2) : look ? 1 : 0;
    S.b = round((0.5 - 0.5 * cos((t * (S === WS ? 0.23 : 0.2) + (S === WS ? 0 : 0.4)) * PI * 2)) * 3); }
  const flare = max(env(WS.flareAt, 1.4), fk < 1 ? sin(fk * PI) : 0);
  // ---- camera: slow drift, a small eased pull from the pointer, a rise from the mound in the opening, shake; whole pixels only ----
  T.cx += (T.mx * 5 - T.cx) * min(1, dt * 2.5); T.cy += (T.my * 2.5 - T.cy) * min(1, dt * 2.5);
  const camx = sin(t * 0.2) * 4 + sin(t * 0.07) * 1.5 + T.cx, camy = sin(t * 0.13) * 1.2 + T.cy, rise = 1 - ease(clamp((ti - TI.rise0) / (TI.rise1 - TI.rise0), 0, 1)), push = 1 - ease(clamp(ti / TI.end, 0, 1));
  const shx = shake > 0.3 ? round(sin(t * 91) * shake * 0.6) : 0, shy = shake > 0.3 ? round(cos(t * 77) * shake * 0.6) : 0;
  const OX = f => clamp(round(-camx * f) + shx, -M, M), OY = (f, py = 0) => clamp(round(-camy * f * 0.5 + py - rise * 7 * f) + shy, -V, V), D = (img, f, py) => g.drawImage(img, -M + OX(f), -V + OY(f, py));
  const gust = clamp(0.62 + 0.38 * sin(t * 0.5) * sin(t * 0.17 + 1) + gustE * 0.7, 0.2, 1.5), fl = 0.5 + 0.3 * sin(t * 0.9) + 0.12 * sin(t * 5.3), bo = strobe * 0.25;
  const EX = T.EX + OX(0.06), EY = T.EY + OY(0.06, -push * 3), inDisc = (x, y) => (x - EX) * (x - EX) + (y - EY) * (y - EY) < (ER + 2) * (ER + 2);
  // ---- far: sky, rays, clouds, lightning, city, plain ----
  D(T.sky, 0.06, -push * 3);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2 + t * 0.035 + sin(i * 2.3) * 0.2, wdt = 0.022 + 0.04 * hash(i, 5), len = 150 + 150 * hash(i, 6) + 24 * sin(t * 0.6 + i); g.fillStyle = `rgba(255,70,30,${0.035 + 0.035 * fl})`; g.beginPath(); g.moveTo(EX + cos(a - wdt) * ER, EY + sin(a - wdt) * ER); g.lineTo(EX + cos(a + wdt) * ER, EY + sin(a + wdt) * ER); g.lineTo(EX + cos(a + wdt * 2.6) * len, EY + sin(a + wdt * 2.6) * len); g.lineTo(EX + cos(a - wdt * 2.6) * len, EY + sin(a - wdt * 2.6) * len); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.7; tile(T.cl[0], -t * 2.2 + camx * 0.1, 30 + OY(0.1, -push * 3)); g.globalAlpha = 0.86; tile(T.cl[1], -t * 5 + camx * 0.16, -16 + OY(0.16, -push * 3)); g.globalAlpha = 0.96; tile(T.cl[2], -t * 10 + camx * 0.24, -60 + OY(0.24, -push * 4)); g.globalAlpha = 1;
  if (strobe > 0.02) { g.fillStyle = `rgba(255,150,130,${0.3 * strobe})`; g.fillRect(0, 0, W, H); const P0 = bolt.pts, bx = OX(0.15); if (strobe > 0.25) for (let i = 0; i + 1 < P0.length; i++) { line(g, P0[i][0] + 1 + bx, P0[i][1], P0[i + 1][0] + 1 + bx, P0[i + 1][1], '#ff6a5a', 2); line(g, P0[i][0] + bx, P0[i][1], P0[i + 1][0] + bx, P0[i + 1][1], '#fff0e8', 1); } tGlow(P0[0][0] + bx, 16, 90, '255,130,120', 0.3 * strobe); }
  D(T.l1, 0.2, -push * 2);
  if (fog) { g.globalAlpha = 0.5; tile(fog, -wd * 2.5 + camx * 0.25, 150 + OY(0.25)); g.globalAlpha = 1; }
  const smoke = f0 => { for (const s of T.smoke) { if (s[2] !== f0) continue; const bx = s[0] + OX(f0), by = s[1] + OY(f0, -push * 1.5); for (let i = 11; i >= 0; i--) { const u = (t * 0.05 + i / 12 + s[3]) % 1, im = T.puff[u < 0.2 ? 0 : u < 0.45 ? 1 : u < 0.7 ? 2 : 3]; g.globalAlpha = min(1, u * 6) * (1 - u) * 0.9; g.drawImage(im, round(bx + u * u * 46 * (0.6 + 0.4 * gust) + sin(t * 0.8 + i * 2 + s[3]) * 2 * u - im.width / 2), round(by - u * 78 - im.height / 2)); } g.globalAlpha = 1;
      const ff = sin(t * 13 + s[3] * 9) * sin(t * 7.3 + s[3]); R(bx - 2, by - 2, 4, 2, '#f0602c'); R(bx - 1, by - 3 - (ff > 0 ? 1 : 0), 2, 2, '#ffae5c'); R(bx + (ff > 0.3 ? 1 : -1), by - 5, 1, 1, '#ffe8b4'); tGlow(bx, by - 3, 12, '255,110,40', 0.2 + 0.08 * ff); } };
  smoke(0.36); D(T.l2, 0.36, -push * 1.5);
  const wins = f0 => { const ox = OX(f0), oy = OY(f0, f0 < 0.5 ? -push * 1.5 : -push); for (const w of T.wins) if (w[3] === f0 && ti > TI.ring + 0.9 + w[2] * 0.3 && (toll > 0.3 || sin(t * 1.1 + w[2] * 7) > -0.72)) R(w[0] + ox, w[1] + oy, 1, w[4], toll > 0.5 ? '#ffe8b4' : sin(t * 8 + w[2]) > 0.2 ? '#ffae5c' : '#f0602c'); };
  wins(0.36);
  // crows wheel round the cathedral spires; at the bell a flock bursts up from the towers
  { const cxr = 186 + OX(0.5), cyr = 96 + OY(0.5), K = '#040206'; for (const c of T.crows) { const a = c.a + t * c.s, x = cxr + cos(a) * c.r * 0.8, y = cyr + c.y + sin(a * 1.3) * 12 + sin(a) * c.r * 0.25, fp = sin(t * 10 + c.p), b = c.big ? 1 : 0; R(x - 1, y, 3 + b, 2, K); R(x + (sin(a) * c.s > 0 ? -2 : 3 + b), y, 1, 1, K); R(x - 4 - b, y - (fp > 0 ? 2 : -1), 3 + b, 1, K); R(x + 2 + b, y - (fp > 0 ? 2 : -1), 3 + b, 1, K); if (fp > 0.6) { R(x - 6 - b, y - 3, 2, 1, K); R(x + 5 + b * 2, y - 3, 2, 1, K); } }
    const bu = (t - T.burst) / 6; if (bu > 0 && bu < 1) for (let i = 0; i < 22; i++) { const a = -PI / 2 + (hash(i, 7) - 0.5) * 2.2 - 0.5, sp = 60 + hash(i, 8) * 110, x = cxr + (i % 2 ? 0 : -28) + cos(a) * sp * bu * (1.4 - bu * 0.4), y = cyr + 30 + sin(a) * sp * bu, fp = sin(t * 14 + i); if (y < -4) continue; R(x - 1, y, 3, 2, K); R(x - 4, y - (fp > 0 ? 2 : -1), 3, 1, K); R(x + 2, y - (fp > 0 ? 2 : -1), 3, 1, K); } }
  if (fog) { g.globalAlpha = 0.6; tile(fog, -wd * 4 + camx * 0.45, 158 + OY(0.45)); g.globalAlpha = 1; }
  smoke(0.56); D(T.l3, 0.56, -push); if (strobe > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 * strobe; D(T.l3, 0.56, -push); D(T.l2, 0.36, -push * 1.5); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  wins(0.56); { const rx = T.rose[0] + OX(0.56), ry = T.rose[1] + OY(0.56, -push), pu = 0.6 + 0.4 * sin(t * 1.4) + toll; for (let a = 0; a < 8; a++) { R(rx + round(cos(a * PI / 4) * 3), ry + round(sin(a * PI / 4) * 3), 1, 1, '#ffae5c'); R(rx + round(cos(a * PI / 4 + 0.39) * 2), ry + round(sin(a * PI / 4 + 0.39) * 2), 1, 1, '#d2302a'); } R(rx - 1, ry - 1, 3, 3, '#ffe8b4'); tGlow(rx, ry, 18, '255,90,40', min(0.6, 0.2 * pu)); if (toll > 0) tGlow(rx - 14, ry - 26, 30, '255,160,90', 0.3 * toll); }
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const a = 1.9 + i * 0.27 + sin(t * 0.05 + i) * 0.06, wdt = 0.035; g.fillStyle = `rgba(255,80,40,${0.03 + 0.02 * sin(t * 0.4 + i * 2)})`; g.beginPath(); g.moveTo(EX + cos(a - wdt) * ER, EY + sin(a - wdt) * ER); g.lineTo(EX + cos(a + wdt) * ER, EY + sin(a + wdt) * ER); g.lineTo(EX + cos(a + wdt * 3) * 330, EY + sin(a + wdt * 3) * 330); g.lineTo(EX + cos(a - wdt * 3) * 330, EY + sin(a - wdt * 3) * 330); g.fill(); } g.globalCompositeOperation = 'source-over';
  if (fog) { g.globalAlpha = 0.6; tile(fog, -wd * 6 + camx * 0.6, 176 + OY(0.6)); g.globalAlpha = 1; }
  for (let s = 0; s < 12; s++) { const f = 0.6 + 0.4 * s / 11; g.drawImage(T.plain, 0, s * 6, W + M * 2, 6, -M + OX(f), 204 + s * 6 + OY(f, push * 2 * s / 11), W + M * 2, 6 + (s === 11 ? 0 : 1)); }
  D(T.l4, 0.8, push); if (fog) { g.globalAlpha = 0.45; tile(fog, -wd * 8 + camx * 0.85, 196 + OY(0.85)); g.globalAlpha = 1; }
  // the opening's darkness: total until the ring has closed, then the sky bleeds in from the ring outward in three hard steps; lightning tears it open
  if (sr < 1) { const r0 = sr * 430, a = 1 - 0.85 * min(1, strobe * 1.4); for (const [dr, al] of [[0, 0.34], [26, 0.5], [52, 1]]) { g.fillStyle = `rgba(2,1,4,${al * a})`; g.beginPath(); g.rect(0, 0, W, H); if (sr > 0) g.arc(EX, EY, r0 + dr, 0, PI * 2, true); g.fill(); } }
  // ---- the ring: a spark runs round the rim; behind it a burning line that grows into tongues and then the corona ----
  if (ign > 0) { const dur = TI.ring - TI.spark, pu = 0.7 + 0.3 * sin(t * 5), N = 72, a0 = -2.2;
    tGlow(EX, EY, 120, '255,50,20', (0.16 + 0.08 * fl) * sr + 0.25 * ringF); tGlow(EX, EY, ER + 22, '255,150,80', (0.14 + 0.08 * fl) * ign * ign + 0.3 * ringF);
    for (let i = 0; i < N; i++) { const age = (ign - i / N) * dur + max(0, ti - TI.ring); if (age <= 0) break; const gr = clamp(age / 0.7, 0, 1), a = i / N * PI * 2 + a0, l = gr * (3 + 5 * (sin(t * 2.3 + i * 1.7) * 0.5 + 0.5) + 9 * max(0, sin(t * 0.7 + i * 0.37)) ** 3) + (1 - gr) * 2.5 * sin(gr * PI), ca = cos(a + sin(t + i) * 0.04), sa = sin(a + sin(t + i) * 0.04); if (l < 0.6) continue;
      line(g, EX + ca * (ER - 1), EY + sa * (ER - 1), EX + ca * (ER + l), EY + sa * (ER + l), i % 3 ? '#ffae5c' : '#ffe8b4', 2); line(g, EX + ca * (ER + l), EY + sa * (ER + l), EX + ca * (ER + l * 1.7), EY + sa * (ER + l * 1.7), '#f0602c', 1); }
    g.fillStyle = '#020103'; g.beginPath(); g.arc(EX, EY, ER - 1, 0, PI * 2); g.fill();
    const np = round(260 * ign), ah = a0 + ign * PI * 2; for (let i = 0; i < np; i++) { const a = a0 + i / 260 * PI * 2, back = np - i; R(EX + round(cos(a) * (ER - 1)), EY + round(sin(a) * (ER - 1)), 1, 1, back < 5 && ign < 1 ? '#ffffff' : back < 16 && ign < 1 ? '#ffe8b4' : (i >> 2) % 3 ? '#f0602c' : '#ffae5c'); }
    if (ign < 1) { const hx = EX + cos(ah) * (ER - 1), hy = EY + sin(ah) * (ER - 1); R(hx - 1, hy - 1, 3, 3, '#ffffff'); R(hx - 3, hy, 7, 1, '#ffe8b4'); R(hx, hy - 3, 1, 7, '#ffe8b4'); tGlow(hx, hy, 9, '255,200,140', 0.5);
      for (let j = 0; j < 26; j++) { const b0 = j / 26, ag = (ign - b0) * dur; if (ag <= 0 || ag > 0.7) continue; const a = a0 + b0 * PI * 2, sp = 26 + hash(j, 81) * 44, tx = -sin(a) * 14 * (hash(j, 82) - 0.2), ty = cos(a) * 14 * (hash(j, 82) - 0.2); R(EX + cos(a) * (ER + sp * ag) + tx * ag, EY + sin(a) * (ER + sp * ag) + ty * ag + ag * ag * 46, 1, 1, ag < 0.2 ? '#ffffff' : ag < 0.45 ? '#ffae5c' : '#d2302a'); } }
    else { const af = a0 + 0.25 * sin((ti - TI.ring) * 0.17), fx = EX + cos(af) * (ER - 1), fy = EY + sin(af) * (ER - 1); R(fx - 1, fy - 1, 3, 3, '#ffffff'); R(fx - 3, fy, 7, 1, '#ffe8b4'); R(fx, fy - 3, 1, 7, '#ffe8b4'); tGlow(fx, fy, 9, '255,230,190', 0.35 + 0.15 * pu); const ln = round(8 + 10 * pu * sr); R(fx - ln, fy, ln * 2 + 1, 1, 'rgba(255,220,180,0.5)'); R(fx, fy - (ln >> 1), 1, ln + 1, 'rgba(255,220,180,0.5)'); }
    if (ringF > 0) for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2 + 0.3, u = 1 - ringF, sp = 14 + hash(i, 61) * 50; R(EX + cos(a) * (ER + 4 + sp * u), EY + sin(a) * (ER + 4 + sp * u) + u * u * 20, 1, 1, u < 0.3 ? '#ffffff' : u < 0.65 ? '#ffae5c' : '#d2302a'); } }
  // ---- near: the mound, banners, the two heroes. In the opening they stand as black shapes until light reaches them in a hard-edged front ----
  const mx = OX(1), my = OY(1, push * 2), FCX = 320 + mx, FCY = 212 + my, lit1 = hr >= 1, BK = '#020103', BK6 = T.bk6 || (T.bk6 = [BK, BK, BK, BK, BK, BK]);
  const clipped = (path, fn) => { g.save(); g.beginPath(); path(); g.clip(); fn(); g.restore(); }, front = fn => { if (lit1) fn(); else if (hr > 0) clipped(() => g.arc(FCX, FCY, hr * 430, 0, PI * 2), fn); };
  if (!lit1) D(T.hillK, 1, push * 2); front(() => D(T.hill, 1, push * 2));
  { const tA = T.t0 + TI.sky1; for (const a of T.ash) { const f = 0.5 + a.z * 0.3, vy = a.v * (1 + a.z * 0.4), yy = a.y + t * vy; if (intro && floor(yy / (H + 20)) <= floor((a.y + tA * vy) / (H + 20))) continue; const x = ((a.x + wd * a.w * (1 + a.z * 0.4) + sin(t * 0.9 + a.p) * 8 - camx * f) % (W + 80) + W + 80) % (W + 80) - 40, y = ((yy - camy * f) % (H + 20) + H + 20) % (H + 20) - 10; if (inDisc(x, y)) continue; R(x, y, 1, 1, a.z > 1 ? '#7a6468' : a.z ? '#5a464c' : '#3e3038'); } }
  const CW = ['#040208', '#12040a', '#22060e', '#360a14', '#4e0e1a', '#6e1422'], CR = ['#17030a', '#30060f', '#520a16', '#7c101c', '#aa1a26', '#d83434'], CPD = ['#05060c', '#0c0e1a', '#14182a', '#1e2440', '#2a3256', '#3a4470'];
  const ban = k => { for (const [bx0, lean, hh, ph, n] of [[72, 5, 50, 0, 26], [-152, -4, 40, 4, 22]]) { const bx = T.KX + bx0 + mx, by = tMound(T.KX + bx0) + my; line(g, bx, by + 2, bx + lean, by - hh, k ? BK : '#07030a', 2); R(bx + lean - 1, by - hh - 3, 3, 3, k ? BK : '#9a4226'); tCape(bx + lean + 1, by - hh + 1, n, 17, 4, 3, k ? BK6 : CR, k ? BK : '#e85040', k ? BK : '#72101c', ph, gust, bo, 7 + bx0, 0.5); } };
  if (!lit1) ban(1); front(() => ban(0));
  if (shown) {
    { const X = T.PX + mx, Y = T.PY + my, S = PS, up = S.b >= 2 ? -1 : 0, hx = S.ws + (S.hd === 1 ? 1 : S.hd === 2 ? -1 : 0), hy = up + (S.hd === 1 ? 1 : S.hd === 2 ? -1 : 0), pu = 0.5 + 0.5 * sin(t * 2.2), ha = -2.32 + S.wp * 0.07, px = X - 10 - S.ws, py = Y - 66, hcx = px - cos(ha) * 54, hcy = py + sin(ha) * 54, cutY = Y - pk * 172;
      // the sigil under his feet: a rune circle lying on the ground, rings turning against each other; it kindles from the centre outward and lights him from below
      if (hk > 0) { const sy = Y + 4, SQ = 0.28, kin = [hk * 3, hk * 3 - 0.8, hk * 3 - 1.7], rot = [t * 0.05, -t * 0.3, t * 0.2], hot = pu > 0.55;
        g.globalCompositeOperation = 'lighter'; for (const [rx, al] of [[31, 0.07]]) { const ry = rx * SQ; g.fillStyle = `rgba(255,190,80,${al * pk * (0.7 + 0.3 * pu + 0.3 * gustE)})`; for (let j = -floor(ry); j <= floor(ry); j++) { const w = round(rx * sqrt(1 - (j / ry) ** 2)); if (w > 0) g.fillRect(X - w, sy + j, w * 2, 1); } } g.globalCompositeOperation = 'source-over';
        for (const p of T.sig) { const kf = kin[p[2]]; if (kf < 1 && p[1] > kf * PI * 2) continue; const a = p[1] + rot[p[2]], s = sin(a); R(X + round(cos(a) * p[0]), sy + round(s * p[0] * SQ), 1, 1, p[3] === 2 ? (hot ? '#fffbe0' : '#ffe690') : p[3] ? (s > 0 ? '#f0c458' : '#d89a28') : s > 0 ? '#ffe690' : '#a87220'); } }
      const cape = k => tCape(X + 4, Y - 88 + up, 40, 78, 18, 30, k ? BK6 : CPD, k ? BK : '#b8b09a', k ? BK : '#d89a28', 1.3, gust, bo, 3, 0.45), cl = fn => pk >= 1 ? fn() : pk > 0 && clipped(() => g.rect(0, cutY, W, H), fn);
      if (pk < 1) cape(1); cl(() => cape(0));
      const fkp = (1.5 + 0.7 * gustE + S.wp * 0.4 + 0.2 * sin(t * 1.7)) * hmk; if (hmk > 0) tFlames(hcx - 15, hcy - 16, hcx + 15, hcy + 10, 9, fkp, TFIRE.holy, 0.2 + 0.2 * gust, 3);
      const P = tPose('p', S.b, S.hd, S.ws, S.wp); if (pk < 1) { const K = tPose('p', S.b, 0, 0, 0); g.drawImage(K.sil, X - K.ox, Y - K.oy); } cl(() => g.drawImage(P.img, X - P.ox, Y - P.oy));
      if (pk > 0) { g.globalCompositeOperation = 'lighter'; for (const [hh, al] of [[30, 0.22], [15, 0.26]]) { g.globalAlpha = al * pk * (0.7 + 0.3 * pu); g.drawImage(P.img, 0, P.oy - hh, P.img.width, hh, X - P.ox, Y - hh, P.img.width, hh); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (strobe > 0.02 && pk >= 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45 * strobe; g.drawImage(P.img, X - P.ox, Y - P.oy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (pk > 0.62) { R(X - 11 - hx, Y - 100 + hy, 9, 1, '#bfe4ff'); R(X - 11 - hx, Y - 99 + hy, 5, 1, '#5a90d0'); }
      tGlow(hcx, hcy, 15, '255,214,120', (0.16 + 0.06 * sin(t * 6) + S.wp * 0.08 + 0.06 * gustE) * hmk + (hmk < 1 ? 0.3 * sin(hmk * PI) : 0));
      const gu = (t - S.glint) / 0.7; if (gu > 0 && gu < 1) { g.globalCompositeOperation = 'lighter'; for (let yy = -78; yy < -26; yy++) { const xx = -16 + gu * 40 - (yy + 80) * 0.35, hw = yy < -54 ? 13 : 13 * (yy + 21) / -33; if (abs(xx) <= hw) R(X - (21 + S.ws + xx), Y + yy, 2, 1, 'rgba(255,255,255,0.7)'); } g.globalCompositeOperation = 'source-over'; }
      if (hk >= 1) { const tS = T.t0 + TI.sig0 + 0.7; for (let i = 0; i < 8; i++) { const c = t * 0.3 + i / 8, u = c % 1, sx = X + sin(t * 1.7 + i * 2.1) * 20; if (floor(c) <= floor(tS * 0.3 + i / 8) && intro || u > 0.9 || abs(sx - X + 6) < 12 && u > 0.6) continue; R(sx, Y + 2 - u * 60, 1, 1, u < 0.5 ? '#fff4c8' : '#d89a28'); } } }
    { const X = T.KX + mx, Y = T.KY + my, S = WS, up = S.b >= 2 ? -1 : 0, hx = S.ws + (S.hd === 1 ? 1 : S.hd === 2 ? -1 : 0), hy = up + (S.hd === 1 ? 1 : S.hd === 2 ? -1 : 0), ba = -2.45 + S.wp * 0.045, px = X - 12 - S.ws, py = Y - 76, ca = cos(ba), sa = sin(ba), PB = (tt, q) => [px - (ca * tt - sa * q), py + sa * tt + ca * q], k = (1 + flare * 0.9 + gustE * 0.5 + 0.15 * sin(t * 1.3)) * min(1, fk * 2), far = 26 + 118 * fk;
      const cape = kk => tCape(X + 5, Y - 97 + up, 56, 84, 26, 46, kk ? BK6 : CW, kk ? BK : '#8a1a2a', kk ? BK : '#22060e', 0, gust, bo, 5, 0.7), cl = fn => wk >= 1 ? fn() : wk > 0 && clipped(() => g.arc(px, py, wk * 215, 0, PI * 2), fn);
      if (wk < 1) cape(1); cl(() => cape(0));
      if (fk > 0) { const a = PB(26, 11), b = PB(far, 4); tFlames(a[0], a[1] - 4, b[0], b[1] - 4, max(2, round(20 * fk)), k * 2.6, TFIRE.dark, 0.25 + 0.2 * gust, 9); }
      const P = tPose('w', S.b, S.hd, S.ws, S.wp); if (wk < 1) { const K = tPose('w', S.b, 0, 0, 0); g.drawImage(K.sil, X - K.ox, Y - K.oy); } cl(() => g.drawImage(P.img, X - P.ox, Y - P.oy));
      if (strobe > 0.02 && wk >= 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45 * strobe; g.drawImage(P.img, X - P.ox, Y - P.oy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (fk > 0) { for (let tt = 30, i = 0; tt < min(110, far); tt += 8, i++) { const on = sin(t * 5 - tt * 0.2), q = PB(tt, i % 2 ? 1 : -1); R(q[0], q[1], 1, on > 0.2 ? 2 : 1, on > 0.2 ? '#ff6aa0' : on > -0.5 ? '#b02a6a' : '#5a1a6a'); }
        const a = PB(46, 11), b = PB(min(146, far + 2), far > 118 ? -2 : 11), c = PB(40, -11), d = PB(min(128, far), -11); tFlames(a[0], a[1], b[0], b[1], max(2, round(30 * fk)), k * 1.9, TFIRE.dark, 0.3 + 0.25 * gust, 0); tFlames(c[0], c[1], d[0], d[1], max(2, round(12 * fk)), k * 1.1, TFIRE.dark, 0.3, 5);
        if (fk < 1) { const h = PB(far, 10); R(h[0] - 1, h[1] - 1, 3, 3, '#ffffff'); R(h[0] - 2, h[1], 5, 1, '#ff6aa0'); R(h[0], h[1] - 2, 1, 5, '#ff6aa0'); }
        const st = PB(9.5, 0); R(st[0] - 1, st[1] - 1, 3, 3, sin(t * 5) > 0 ? '#ff6aa0' : '#c0286a');
        for (let i = 0; i < 9; i++) { const u = (t * 0.6 + i / 9) % 1, tt = 40 + hash(i, 3) * 100; if (tt > far || u > 0.85 || fk < 1) continue; const q = PB(tt, 12); R(q[0] + u * 26 * gust + sin(t * 3 + i) * 3, q[1] - u * 34, 1, 1, u < 0.4 ? '#e03464' : '#8a1650'); } }
      const ew = round(9 * clamp((ti - TI.eye) / 0.25, 0, 1)); if (ew > 0) { const eb = sin(t * 0.7) > 0.995 ? 0 : 0.6 + 0.4 * sin(t * 2.2) + flare, e0 = X - 12 - hx + ((9 - ew) >> 1); R(e0, Y - 107 + hy, ew, 1, eb > 1 ? '#ffb0c8' : eb > 0 ? '#ff3a6a' : '#4a0a14'); if (ew > 5) R(e0, Y - 106 + hy, 6, 1, eb > 0.5 ? '#c8204a' : '#4a0a14'); } } }
  // ---- life on the mound: small overlays over the baked heap ----
  if (lit1) { const K = '#060308', rainOn = shown;
    { const f = round(sin(t * 2.6) * min(1, gustE * 1.4)); g.drawImage(T.loose[f + 1], T.looseAt[0] - 4 + mx, T.looseAt[1] - 2 + my); }
    { const [px, py] = T.pen; tCape(px + mx, py + my, 13, 8, 2, 2, CR, '#e85040', '#72101c', 2.2, gust, bo, 19, 0.5); }
    T.fires.forEach(([x, y], i) => { const fx = x + mx, fy = y + my - 2, ff = sin(t * 13 + i * 4) * sin(t * 7.3 + i), gt = 0.7 + 0.3 * sin(t * 1.1 + i * 2) - 0.4 * gustE; R(fx - 2, fy - 1, 4, 2, '#f0602c'); R(fx - 1, fy - 2 - (ff > 0 ? 1 : 0) - (gt > 0.6 ? 1 : 0), 2, 2, '#ffae5c'); R(fx + (ff > 0.3 ? 1 : -1) + round(gustE * 2), fy - 4 - (gt > 0.6 ? 1 : 0), 1, 1, '#ffe8b4'); tGlow(fx, fy - 1, 12, '255,120,50', 0.16 + 0.07 * ff + 0.05 * gt);
      for (let j = 0; j < 5; j++) { const u = (t * 0.22 + j / 5 + i * 0.3) % 1; R(fx + u * u * 14 * gust + sin(t * 1.3 + j * 2) * 2 * u, fy - 5 - u * 26, 1, u < 0.5 ? 2 : 1, u < 0.6 ? '#1d071d' : '#120518'); } });
    // blood drips from the terrace edges into the two pools below, and rings spread where it lands
    for (let i = 0; i < 2; i++) { const pl = T.pools[i], x = pl[0] + mx + (i ? -2 : 2), yT = round(tMound(pl[0])) + 2 + my, yB = pl[1] + my, c = (t / (2.7 + i * 0.9) + i * 0.4) % 1; R(x, yT, 1, 2 + round(min(1, c * 3) * 2), '#8c1420');
      if (c > 0.34 && c < 0.5) { const u = (c - 0.34) / 0.16; R(x, yT + 4 + u * u * (yB - yT - 5), 1, 2, '#d82c3a'); } else if (c >= 0.5 && c < 0.72) { const u = (c - 0.5) / 0.22, w = round(1 + u * 5); R(x - w, yB, 1, 1, '#ff8a6a'); R(x + w, yB, 1, 1, '#ff8a6a'); if (u < 0.5) { R(x - w + 1, yB - 1, w * 2 - 1, 1, '#c82830'); R(x, yB - 2, 1, 1, '#ff8a6a'); } } }
    // glints run across the metal with the corona; rain splashes; hard shadows in the lightning
    { const N = T.glints.length, ph = (t * 0.3) % 1 * (N + 4); T.glints.forEach(([x, y], i) => { const d = ph - i; if (d > 0 && d < 0.5) { R(x + mx, y + my, 1, 1, '#ffffff'); if (d < 0.3) { R(x + mx - 1, y + my, 3, 1, '#ffe8b4'); R(x + mx, y + my - 1, 1, 3, '#ffe8b4'); } }
        if (rainOn) { const sl = t * 2.2 + i * 0.37, u = sl % 1; if (hash(floor(sl), i) < 0.3 && u < 0.3) { const w = u < 0.15 ? 1 : 2; R(x + mx - w + 3, y + my - 1 - (u < 0.15 ? 1 : 0), 1, 1, '#ff9a8a'); R(x + mx + w + 3, y + my - 1 - (u < 0.15 ? 1 : 0), 1, 1, '#ff9a8a'); } }
        if (strobe > 0.5) R(x + mx + 3, y + my + 3, 8, 2, '#030104'); }); if (strobe > 0.5) for (const X of [T.PX, T.KX]) R(X + mx + 8, round(tMound(X)) + my, 44, 2, '#030104'); }
    // flies over the dead
    for (let i = 0; i < 7; i++) { const sp = T.spots[i % 2 ? 3 : 0]; R(sp[0] + mx + (i % 2 ? 6 : 14) + sin(t * 7.1 + i * 2) * 6 + sin(t * 3.3 + i) * 4, sp[1] + my - 3 + cos(t * 5.3 + i * 1.7) * 3, 1, 1, K); }
    // a rat between its holes
    { const c = (t / 9) % 2, u = c % 1 * 9 / 1.3; if (u < 1) { const a = T.rat[c < 1 ? 0 : 1], b = T.rat[c < 1 ? 1 : 0], dir = b[0] > a[0] ? 1 : -1, x = round(a[0] + (b[0] - a[0]) * u) + mx, y = round(a[1] + (b[1] - a[1]) * u) + my - 2 - (floor(u * 12) & 1); R(x - 2, y, 5, 2, '#1a0c10'); R(x + dir * 3, y + 1, 1, 1, '#1a0c10'); R(x + dir * 2, y - 1, 1, 1, '#3a161c'); R(x - dir * 3 - (dir > 0 ? 2 : 0), y + 1, 3, 1, '#4a2a30'); } }
    // crows: they perch and peck, hop between spots, and take off when lightning strikes
    { const fa = T.fleeAt == null ? T.t0 + TI.hill1 - 4.5 : T.fleeAt, fl2 = t - fa; for (let i = 0; i < 3; i++) { const A = T.spots[i * 2], Bq = T.spots[i * 2 + 1], Pd = 13 + i * 3.7, c = (t / Pd + i * 0.31) % 1, hop = c > 0.46 && c < 0.5 ? (c - 0.46) / 0.04 : c > 0.96 ? 1 - (c - 0.96) / 0.04 : c >= 0.5 ? 1 : 0, hopping = hop > 0 && hop < 1;
        let x = A[0] + (Bq[0] - A[0]) * hop, y = A[1] + (Bq[1] - A[1]) * hop - (hopping ? sin(hop * PI) * 14 : 0), fly = hopping, dir = Bq[0] > A[0] === c < 0.7 ? 1 : -1; const ox = x + (i % 2 ? 150 : -130), oy = -24;
        if (fl2 >= 0 && fl2 < 7) { if (fl2 > 1.8 && fl2 < 4.5) continue; const u = fl2 <= 1.8 ? ease(fl2 / 1.8) : 1 - ease((fl2 - 4.5) / 2.5); x += (ox - x) * u; y += (oy - y) * u * (2 - u); fly = u > 0.02; dir = (ox > x) === (fl2 <= 1.8) ? 1 : -1; }
        x = round(x) + mx; y = round(y) + my; const peck = !fly && sin(t * 1.9 + i * 2.2) > 0.55 && sin(t * 9 + i) > 0, fp = sin(t * 16 + i * 2) > 0;
        R(x - 2, y - 3, 5, 2, K); R(x - dir * 3 - (dir > 0 ? 1 : 0), y - (fly ? 3 : 2), 2, 1, K); if (peck) { R(x + dir * 3 - (dir < 0 ? 1 : 0), y - 2, 2, 2, K); R(x + dir * 5 - (dir < 0 ? 1 : 0), y - 1, 1, 1, '#6e6254'); } else { R(x + dir * 2 - (dir < 0 ? 1 : 0), y - 5, 2, 2, K); R(x + dir * 4 - (dir < 0 ? 1 : 0), y - 4, 1, 1, '#6e6254'); }
        if (fly) { R(x - 5, y - (fp ? 6 : 1), 4, 1, K); R(x + 2, y - (fp ? 6 : 1), 4, 1, K); R(x - 3, y - (fp ? 5 : 2), 2, 1, K); R(x + 2, y - (fp ? 5 : 2), 2, 1, K); } else { R(x - 1, y - 1, 1, 1, K); R(x + 1, y - 1, 1, 1, K); } } } }
  // ---- weather in depth, foreground ----
  const face = (x, y) => (abs(x - T.PX - mx + 6) < 13 && abs(y - T.PY - my + 99) < 15) || (abs(x - T.KX - mx + 5) < 13 && abs(y - T.KY - my + 106) < 15), ne = round(40 + 24 * gustE);
  if (ti < TI.spark) { const u = ease(ti / TI.spark), ex = 268 + (EX + cos(-2.2) * (ER - 1) - 268) * u + sin(ti * 5) * 7 * (1 - u), ey = 262 + (EY + sin(-2.2) * (ER - 1) - 262) * u; if (ti > 0.12) { R(ex, ey, 1, 1, '#ffe8b4'); R(ex - sin(ti * 5 - 0.5) * 1.5, ey + 2, 1, 1, '#f0602c'); R(ex - sin(ti * 5 - 1) * 2.5, ey + 4, 1, 1, '#821426'); } }
  if (ti >= TI.fl0) { if (T.wdE == null) T.wdE = wd; for (let i = 0; i < ne; i++) { const e = T.emb[i], c = wd * e.s / 150 + e.p, u = c % 1; if (intro && floor(c) <= floor(T.wdE * e.s / 150 + e.p)) continue; const f = 0.7 + e.z * 0.35, x = e.x + OX(f) + u * e.w * 3 + sin(t * 2 + e.p * 40) * 4, y = tMound(e.x) - u * (120 + e.z * 40) + OY(f); if (u < 0.92 && !face(x, y) && !inDisc(x, y)) R(x, y, e.z === 2 && u < 0.5 ? 2 : 1, e.z === 2 && u < 0.4 ? 2 : 1, u < 0.3 ? '#ffe8b4' : u < 0.6 ? '#ffae5c' : '#d2302a'); } }
  if (!lit1) D(T.faK, 1.4, push * 4); front(() => D(T.fa, 1.4, push * 4));
  if (shown) { const tR = T.t0 + TI.b2; for (const r of T.rain) { const yy = r.y + t * r.v; if (intro && floor(yy / (H + 20)) <= floor((r.y + tR * r.v) / (H + 20))) continue; const y = yy % (H + 20) - 10, x = ((r.x + t * r.v * 0.22 - camx * (r.z ? 1.6 : 0.8)) % (W + 90) + W + 90) % (W + 90) - 45; if (inDisc(x, y) || inDisc(x, y + r.l) || face(x, y) || face(x, y + r.l)) continue; g.fillStyle = r.z ? 'rgba(230,60,60,0.55)' : 'rgba(190,36,48,0.38)'; g.fillRect(round(x), round(y), 1, r.l); if (r.z) g.fillRect(round(x) - 1, round(y) - r.l, 1, r.l); } }
  if (!lit1) g.drawImage(T.fbK, -M + OX(1.5), -V + OY(1.5, push * 3)); front(() => g.drawImage(T.fb, -M + OX(1.5), -V + OY(1.5, push * 3)));
  g.globalAlpha = 0.9 - 0.08 * fl; g.drawImage(T.vig, 0, 0); g.globalAlpha = 1;
  if (strobe > 0.02 && sr > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(120,90,110,${0.14 * strobe})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  tUI(ti, shx, shy, strobe);
  if (flash > 0.01) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,220,200,${flash * 0.3})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
}
/* logo, subtitle and the menu tablet, all in the pixel canvas */
function tUI(ti, shx, shy, strobe) {
  const T = TT, t = time, { FX, FY, PW, PH, LX, LY } = TM, lx = LX - T.lpad + shx, ly = LY - T.lpad + shy, hb = (t * 0.9) % 1, beat = exp(-hb * 9) + 0.6 * exp(-abs(hb - 0.22) * 14);
  const lg = clamp((ti - TI.logo0) / (TI.logo1 - TI.logo0), 0, 1), since = ti - TI.logo1;
  if (lg > 0) { const rw = round(lg * T.lw), cool = clamp(1 - since / 1.0, 0, 1);
    tGlow(LX + 112, LY + 40, 110, '190,16,26', (0.14 + 0.1 * beat + 0.14 * strobe) * lg + 0.2 * cool * lg);
    g.drawImage(T.logo, 0, 0, rw, T.lh, lx, ly, rw, T.lh);
    if (cool > 0) { g.drawImage(T.logoW, 0, 0, rw, T.lh, lx, ly, rw, T.lh); if (cool < 1) { g.globalAlpha = 1 - cool; g.drawImage(T.logo, 0, 0, rw, T.lh, lx, ly, rw, T.lh); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; g.globalAlpha = cool * 0.6; g.drawImage(T.logo, 0, 0, rw, T.lh, lx, ly, rw, T.lh); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
    else if (beat > 0.05) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(0.22, beat * 0.16); g.drawImage(T.logo, lx, ly); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (lg < 1) { R(lx + rw, ly + 4, 1, T.lh - 8, '#ffe8b4'); R(lx + rw + 1, ly + 10, 1, T.lh - 20, '#f0602c'); for (let i = 0; i < 22; i++) { const u = ((ti - TI.logo0) * 2.4 + hash(i, 91)) % 1; R(lx + rw - u * (8 + 34 * hash(i, 93)), ly + hash(i, 92) * T.lh + u * u * 30 - u * 16 * hash(i, 94), 1, 1, u < 0.3 ? '#ffffff' : u < 0.6 ? '#ffae5c' : '#d2302a'); } }
    if (since > 0 && since < 0.6) { const su = since / 0.6, rx = 20 + su * 190, ry = 10 + su * 80, col = su < 0.4 ? '#ffe8b4' : su < 0.7 ? '#f0602c' : '#821426'; for (let i = 0; i < 90; i++) { const a = i / 90 * PI * 2; if (su > 0.5 && i % 2) continue; R(LX + 112 + shx + cos(a) * rx, LY + 40 + shy + sin(a) * ry, 2, 1, col); } for (let i = 0; i < 26; i++) { const a = hash(i, 71) * PI * 2, sp = 40 + hash(i, 72) * 120; R(LX + 112 + cos(a) * sp * su * 1.6, LY + 44 + sin(a) * sp * su * 0.7 + su * su * 40, 1, 1, su < 0.4 ? '#ffffff' : '#ffae5c'); } }
    if (since > 1 && (t % 7) / 1.2 < 1) { const u = (t % 7) / 1.2, gxp = lx + (u * 1.3 - 0.15) * T.lw; g.save(); g.beginPath(); g.moveTo(gxp, ly); g.lineTo(gxp + 14, ly); g.lineTo(gxp - 10, ly + T.lh); g.lineTo(gxp - 24, ly + T.lh); g.clip(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 * sin(u * PI); g.drawImage(T.logoW, lx, ly); g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    // blood: each run grows, lets a drop go and creeps back, as a pure function of time
    if (since > 0) for (const d of T.drips) { const p = (t / d.T + d.ph) % 1, gr = p < 0.6 ? ease(p / 0.6) : 1 - 0.55 * ease((p - 0.6) / 0.4), len = round(d.len * (0.3 + 0.7 * gr) * min(1, since * 0.7)), X = LX + d.x + shx, Y = LY + d.y + shy; if (len < 1) continue; R(X, Y, 1, len, '#7a0a10'); R(X, Y + (len >> 1), 1, len - (len >> 1), '#a01219'); R(X, Y + len, 1, 2, '#e0222a'); R(X - 1, Y + len + 1, 3, 1, '#c01c22'); R(X, Y + len + 1, 1, 1, '#ff9a8a');
      if (p > 0.6 && since > 2) { const q = (p - 0.6) / 0.4, fy = Y + d.len + 2 + q * q * 150; if (fy < H) { R(X, fy, 1, 3, '#d81c24'); R(X, fy + 2, 1, 1, '#ff7a6a'); } } }
    const sub = 'EN ED UNDER DEN RÖDA RINGEN', sw = sub.length * 6 - 1, sx = LX + 116 - (sw >> 1) + shx, sy = LY + 85 + shy, n = floor((ti - TI.sub) * 36); if (n > 0) { tText(sub, sx, sy, '#e6b8ac', '#16040a', n); if (n < sub.length) R(sx + n * 6, sy, 1, 7, '#ffe8b4'); const og = clamp((n - sub.length) / 10, 0, 1); if (og > 0) for (const s of [-1, 1]) { const x0 = s < 0 ? sx - 8 : sx + sw + 7; for (let i = 0; i < round(22 * og); i++) R(x0 + s * (4 + i), sy + 3, 1, 1, i < 10 ? '#d89a28' : i < 17 ? '#7a4e12' : '#3a2406'); R(x0 - 1, sy + 2, 3, 3, '#d89a28'); R(x0, sy + 1, 1, 5, '#d89a28'); R(x0, sy + 3, 1, 1, '#b01420'); } } }
  // the tablet rises once the logo has struck; its candles catch one after the other
  const mu = clamp((ti - TI.menu) / 0.6, 0, 1); if (mu <= 0) return; const yo = round((1 - ease(mu)) * 74), px = FX + shx, py = FY + yo + shy; TM.y += (TM.sel - TM.y) * 0.3; if (abs(TM.sel - TM.y) < 0.01) TM.y = TM.sel;
  g.fillStyle = 'rgba(2,1,4,0.45)'; g.fillRect(px + 2, py + 3, PW, PH); g.drawImage(T.panel, px, py - 12);
  { const ry = py + 5 + round(TM.y * 14), pu = 0.5 + 0.5 * sin(t * 3.2); R(px + 5, ry, PW - 10, 13, '#4a0a14'); R(px + 5, ry, 76, 13, '#6e0e1a'); R(px + 5, ry, 40, 13, '#8a121c'); for (let y = 0; y < 13; y += 2) { R(px + 45 + (y & 2), ry + y, 2, 1, '#8a121c'); R(px + 81 + (y & 2), ry + y, 2, 1, '#6e0e1a'); }
    R(px + 5, ry, PW - 10, 1, '#d82c3a'); R(px + 5, ry + 12, PW - 10, 1, '#22040a'); R(px + 5, ry + 1, 30, 1, pu > 0.5 ? '#ff6a6a' : '#d82c3a'); tFlames(px + 8, ry + 11, px + 15, ry + 11, 4, 1.25, TFIRE.hot, 0.1, 2); }
  for (let i = 0; i < 3; i++) { const on = TM.sel === i, hv = TM.hover === i, y = py + 8 + i * 14, it = TM.items[i]; tText(it[0], px + (on ? 21 : 13), y, on ? '#fff0d0' : hv ? '#e0d0c0' : '#9a8a8e', on ? '#2a0406' : '#030206'); const kw = it[1].length * 6 - 1; R(px + PW - 13 - kw, y - 2, kw + 5, 11, on ? '#22040a' : '#0c0912'); R(px + PW - 13 - kw, y - 2, kw + 5, 1, on ? '#d89a28' : '#3a2c42'); R(px + PW - 13 - kw, y + 8, kw + 5, 1, on ? '#7a4e12' : '#1a1422'); tText(it[1], px + PW - 10 - kw, y, on ? '#ffe690' : '#70606e', ''); }
  tCandle(px + 3, py - 7, 7, 0, ti >= TI.c1, clamp(1 - (ti - TI.c1) / 0.3, 0, 1)); tCandle(px + PW - 4, py - 5, 5, 2.1, ti >= TI.c2, clamp(1 - (ti - TI.c2) / 0.3, 0, 1));
  for (const [dx, T2, ph, ln] of [[30, 6.3, 0.2, 9], [PW - 36, 7.9, 0.7, 12]]) { const p = (t / T2 + ph) % 1, len = round(ln * (p < 0.6 ? ease(p / 0.6) : 1 - 0.6 * ease((p - 0.6) / 0.4))); R(px + dx, py + 1, 1, len, '#7a0a10'); R(px + dx, py + 1 + len, 1, 2, '#e0222a'); }
}

/* ---------- menu wiring: DOM buttons in #start are the click targets, the keyboard is read in the capture phase ---------- */
function tmSel(i) { if (TM.sel !== i) { TM.sel = i; try { sfx.ui(); } catch (e) { } } }
function tmHelp(v) { try { sfx.ui(); } catch (e) { } } // replaced by js/settings.js, which opens the key-binding panel
function tmBusy() { return state !== 'title' || (typeof charUI !== 'undefined' && charUI) || (typeof SET !== 'undefined' && SET.open); }
function tmSkip() { if (TT.t0 != null && time - TT.t0 < TI.end) TT.t0 = time - TI.end; }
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
