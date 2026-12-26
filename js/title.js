/* Askfall title screen: an original composition, all of it pixel art at the game's own size. The picture is laid out in a 480x270
   design space that is anchored to the right edge and to the horizon; a larger canvas (W x H) shows more sky, more land to the left and a longer slope.
   The two oath-sworn stand on a mound of the fallen with their backs to us and look up at the red ring; the road, the city with
   its silent bell tower, and the mountains with the pass lie beyond them in layers that drift in parallax. The game has no back
   views, so the two figures are sculpted here from the designs in js/hero.js. Text uses the bitmap font of js/hud.js, light is
   the stepped glow of js/fx.js, flame is the game's own. The opening tells in a few lines what the game is about. */

/* ---- opening lines -------------------------------------------------------------------------------------------------
   Three or four short lines, shown one after the other during the opening. The story team can replace them without
   touching this file by defining a global array STORY_OPENING (or STORY.opening) of strings in js/story.js. */
const T_LINES = ['Solen dog över Askfall.', 'De döda reste sig. Klockorna tystnade.', 'Kläppen bars upp i passet.', 'Kvar finns bara eden.'];
function tLines() { try { const a = typeof STORY_OPENING !== 'undefined' ? STORY_OPENING : typeof STORY !== 'undefined' && STORY ? STORY.opening : null; if (Array.isArray(a) && a.length && a.every(s => typeof s === 'string')) return a.slice(0, 5); } catch (e) { } return T_LINES; }

const TT = { sky: null, EX: 324, EY: 54, ER: 46, KX: 358, KY: 210, PX: 292, PY: 210, M: 28, V: 8, t0: null, last: 0, bolt: null, boltT: 9, bellT: 30, gustT: 12, gust: 0, toll: 0, burst: -99, shake: 0, flash: 0, strobe: 0, mx: 0, my: 0, cx: 0, cy: 0, struck: false,
  wins: [], crows: [], ash: [], emb: [], rain: [], smoke: [], drips: [] };
/* the mound: one flat crest where both heroes stand, falling away on both sides */
const tMound = x => { const a = TT.PX - 50, b = TT.KX + 48, d = x < a ? (a - x) / 150 : x > b ? (x - b) / 104 : 0, fl = clamp((x < a ? a - x : x - b) / 9, 0, 1); return TT.KY + d * d * 62 + (d > 0 ? d * 10 : 0) + ((hash(floor(x / 3), 77) - 0.5) * 5 + sin(x * 0.23) * 1.4) * fl; };
/* light is never a smooth gradient here: a glow is a stepped disc in three tones, added to the picture */
const TGL = new Map();
/* light is the game's own glow (js/fx.js makes it a stepped pixel glow) */
function tGlow(x, y, r, rgb, a) { if (a > 0.004) glow(round(x), round(y), r, 'rgba(' + rgb + ',1)', a * 1.25); }

/* words in the HUD's 5x7 bitmap font (js/hud.js), so the title, the hero select and the game letter alike. al: 0 left, 1 centred, 2 right; d: dither step 0 solid .. 3 nearly gone; st: 0 ink outline, 1 blood, 2 gold */
function tHfW(s) { if (typeof HF5 === 'undefined') return s.length * 6 - 1; let w = 0; for (const c of s) { const G = HF5.g[c]; w += (G ? G.w : c === ',' ? 2 : HF5.sp) + 1; } return w - 1; }
function tHf(s, x, y, col, al, d, st) { s = String(s).toUpperCase(); const w = tHfW(s); if (al) x -= al === 1 ? w >> 1 : w; x = round(x); y = round(y);
  if (typeof HF5 === 'undefined' || typeof hfText !== 'function') { tText(s, x, y, col, '#050308'); return w; }
  for (const c of s) { const G = HF5.g[c]; if (G) { hfText(HF5, c, x, y, col, 0, st || 0, d || 0); x += G.w + 1; } else if (c === ',') { if (!d || d < 2) { R(x - 1, y + 4, 4, 5, '#050308'); R(x + 1, y + 5, 1, 2, col); R(x, y + 7, 1, 1, col); } x += 3; } else x += HF5.sp + 1; }
  return w; }
const TFIRE = { dark: ['#12041c', '#3e0f56', '#8a1650', '#e03464'], hot: ['#3a0a04', '#a02408', '#f06a1a', '#ffd27a'], holy: ['#a06a10', '#e8a828', '#ffe690', '#ffffff'] };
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
/* ---------- sprite sculptor: shaded primitives -> light values -> material ramps, selective outline, rim light ---------- */
function tFig(w, h, ox, oy, L) {
  const n = w * h, mat = new Uint8Array(n), lum = new Float32Array(n), part = new Uint16Array(n); let pid = 0;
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
  F.np = () => { pid++; }; F.sp = (x, y, m, l) => { const bx = round(x) + ox, by = round(y) + oy; if (bx < 0 || by < 0 || bx >= w || by >= h) return; const i = by * w + bx; part[i] = pid; mat[i] = m; lum[i] = l; };
  F.box = (x, y, bw, bh, m, l) => { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) F.px(x + i, y + j, m, l); };
  /* bake: flat tones, a dark outline, a dark line wherever a later part passes in front, and one pixel of the ring's light on every outer edge that faces it (sd: the side the ring is on) */
  F.done = (ramps, sd) => { const c = mk(w, h), x2 = c.getContext('2d'), im = x2.createImageData(w, h), d = im.data, RP = ramps.map(r => r && r.map(hex)), RIM = ['#ffd9a0', '#ff7a3c', '#d2302a', '#821426'].map(hex);
    const E = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !mat[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, m = mat[i]; if (!m) continue; const rp = RP[m], nR = rp.length - 1, p = part[i]; let q = floor(lum[i] * nR + 0.5), col;
      if (E(x, y - 1) || E(x + sd, y)) { const top = E(x, y - 1), yy = y - oy, k = (yy < -58 ? 0 : yy < -30 ? 1 : 2) + (top ? 0 : 1); col = RIM[k]; }
      else if (E(x + 1, y) || E(x - 1, y) || E(x, y + 1)) col = [4, 3, 7];
      else { const P2 = (dx, dy) => part[(y + dy) * w + x + dx]; if (P2(1, 0) > p || P2(-1, 0) > p || P2(0, 1) > p || P2(0, -1) > p) col = rp[0]; else col = rp[clamp(q, 0, nR)]; }
      const j = i * 4; d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 255; }
    x2.putImageData(im, 0, 0); const k = mk(w, h), kx = k.getContext('2d'); kx.drawImage(c, 0, 0); kx.globalCompositeOperation = 'source-in'; kx.fillStyle = '#020103'; kx.fillRect(0, 0, w, h);
    return { img: c, sil: k, dx: -ox, dy: -oy }; };
  return F;
}
/* ---------- the two oath-sworn seen from behind, looking up at the ring ----------
   The game has no back views, so these two are sculpted here: the same characters as js/hero.js (palettes from HPAL and CAPEC),
   about twice the in-game height with real extra detail. The ring is in front of them: backs dark, every edge that faces it lit. */
const TBR = {
  steel: ['#05060c', '#0b0e17', '#141824', '#262d40', '#434c66', '#727c98', '#a8b0c8'], gold: ['#2a1a06', '#5a3a0c', '#8a5c14', '#c88a1c', '#f0b838', '#ffd870', '#fff6b8'],
  plate: ['#040307', '#0c0a13', '#181624', '#2c283c', '#474262', '#726c96', '#b4aed6'], cu: ['#1c0804', '#3a1208', '#6a2a16', '#9a4226', '#e08a50'], crim: ['#22040a', '#4a0a14', '#6e0e1a', '#96121f', '#d82c3a'],
  blade: ['#030206', '#0c0a14', '#1b1826', '#2e2a40', '#454060', '#6e6890', '#9892ba'], hide: ['#0c0706', '#20130c', '#3a2416', '#5a3c24'], bone: ['#2a2620', '#5a5246', '#8a8070', '#c8bfae'], earth: ['#07030a', '#14050e', '#2e0918'] };
/* paladin: closed helm with a three-spike crown, heavy pauldrons, the tower shield at his right side, the warhammer head-down at his left.
   layer 0 = what the cape hangs over (legs, back plate); layer 1 = what lies over the cape. ws: weight 0/1, b: breath 0/1, hd: head 0/1 */
function tPalBack(layer, ws, b, hd) {
  const F = tFig(104, 116, 52, 108, [0.34, -0.86, -0.38]), S = 1, G = 2, H = 3, s = ws, up = -b, met = { amb: 0.2, dif: 0.95, spec: 0.5 }, dk = { amb: 0.16, dif: 0.8 }, hy = up + hd;
  if (!layer) {
    for (const m of [-1, 1]) { F.cap(m * 7, -30, 5, m * 8, -8, 4.6, S, dk); F.ell(m * 8, -9, 5, 3.4, S, met); F.poly([[m * 3, -6], [m * 13, -6], [m * 14, 0], [m * 2, 0]].sort((a, c) => 0), S, { bev: 1.6, amb: 0.2, dif: 0.9 });
      F.ln(m * 4, -13, m * 12, -13, G, 0.42); F.ln(m * 4, -22, m * 12, -22, S, 0.04); F.ln(m * 8, -29, m * 8, -15, S, 0.3); }
    F.poly([[-12 + s, -72 + up], [12 + s, -72 + up], [10 + s, -42], [-10 + s, -42]], S, { bev: 3, amb: 0.18, dif: 0.8 }); F.poly([[-11 + s, -42], [11 + s, -42], [12, -28], [-12, -28]], S, dk); F.ln(-10 + s, -42, 10 + s, -42, G, 0.4);
  } else {
    /* the warhammer stands head-down at his left, one rigid object: an upright shaft of constant width, the head a solid block centred on it
       and square to it (top plane, front plane, a striking face at each end), its foot sunk in the heap. All of it is set pixel by pixel. */
    { const sx = -29, top = -45; F.np();
      for (let y = top; y <= -20; y++) { const wrap = y < -30, band = y === -30 || y === -29 || y === -22 || y === -21; for (let i = -2; i <= 2; i++) F.sp(sx + i, y, band ? G : H, band ? (i > 0 ? 0.8 : 0.5) : wrap ? ((y - i) % 4 === 0 ? 0.1 : i > 0 ? 0.8 : i < 0 ? 0.36 : 0.6) : (y & 3) === 0 && i < 2 ? 0.36 : i > 0 ? 1 : i < 0 ? 0.36 : 0.7); }
      for (let i = -3; i <= 3; i++) { F.sp(sx + i, top - 1, G, i > 0 ? 0.85 : 0.5); F.sp(sx + i, top - 2, G, i > 0 ? 0.7 : 0.4); } for (let i = -3; i <= 3; i++) { F.sp(sx + i, -20, G, i > 0 ? 0.85 : 0.55); F.sp(sx + i, -19, G, i > 0 ? 0.6 : 0.35); }
      F.np(); // the head: body 19 wide, a flared cap 5 wide at each end
      for (let i = -14; i <= 14; i++) { const cap = abs(i) >= 10, bandC = abs(i) === 9, y0 = cap ? -21 : -19, y1 = 0, tp = cap ? -19 : -17;
        for (let y = y0; y <= y1; y++) { let m = S, l; if (y <= tp) l = bandC ? 0.95 : cap ? 0.82 : 0.7; else if (y === tp + 1) l = 0.04; else l = (cap ? 0.56 : 0.42) + (i > 0 ? 0.08 : 0) - (y > -4 ? 0.12 : 0) + (cap && i === 13 ? 0.2 : 0) - (cap && i === -13 ? 0.1 : 0);
          if (bandC) { m = G; if (y > tp + 1) l = 0.5; } if (cap && abs(i) === 10 && y > tp + 1) l = 0.05; F.sp(sx + i, y, m, l); } }
      for (const m of [-1, 1]) { F.sp(sx + m * 12, -11, G, 0.85); F.sp(sx + m * 12, -10, G, 0.5); F.sp(sx + m * 12, -5, G, 0.5); F.sp(sx + m * 12, -15, G, 0.5); }
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = max(abs(i), abs(j)); F.sp(sx + i, -9 + j, d === 3 ? S : G, d === 3 ? 0.03 : d === 2 ? 0.34 : 0.72); }
      F.np(); for (const [x0, x1, y] of [[-17, 17, 1], [-16, -11, 0], [-17, -13, -1], [10, 17, 0], [13, 16, -1], [-6, -2, 0], [3, 6, 0]]) for (let x = x0; x <= x1; x++) F.sp(sx + x, y, 4, y === 1 ? 0.2 : 0.6);
      // the left arm comes down to the top of the shaft, the gauntlet closed over the pommel
      F.cap(-14 + s, -66 + up, 4.6, -23, -56, 4, S, dk); F.cap(-23, -56, 4, sx, top - 3, 3.6, S, dk); F.ell(sx, top - 3, 4.4, 3.8, S, met); F.ln(sx - 3, top - 1, sx + 3, top - 1, G, 0.45); }
    /* the tower shield stands plumb at his right, its foot in the heap, his hand on its top: built on a centre line, a rim of even width with
       rivets, a groove inside the rim, a curved face (lit band toward the ring, core shadow, darker far side), the ash-sun bold on the centre */
    { const cx = 25, top = -53, hwAt = y => y < top || y > 0 ? -1 : y === top ? 9 : y === top + 1 ? 10 : y <= -22 ? 11 : 11 - Math.ceil((y + 22) / 2), inS = (x, y) => abs(x) <= hwAt(y), E = (x, y, k) => { for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) if (!inS(x + i, y + j)) return false; return true; };
      F.np(); for (let y = top; y <= 0; y++) for (let x = -11; x <= 11; x++) { if (!inS(x, y)) continue; let m = S, l;
          if (!E(x, y, 1)) l = 0.5; else if (!E(x, y, 3)) { l = y <= top + 2 ? 0.86 : x > 0 ? 0.7 : 0.46; } else if (!E(x, y, 4)) l = 0.03; else l = x >= 3 && x <= 5 ? 0.52 : x >= 1 ? 0.38 : x >= -2 ? 0.2 : 0.3;
          F.sp(cx + x, y, m, l); }
      for (const [x, y] of [[-9, top + 2], [9, top + 2], [-9, -42], [9, -42], [-9, -31], [9, -31], [-6, -15], [6, -15], [0, -4]]) { F.sp(cx + x, y, G, 1); }
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = hypot(i, j); if (d > 2.6 && d < 4.3) F.sp(cx + i, -42 + j, G, i > 0 ? 0.8 : 0.6); } F.sp(cx, -42, G, 0.9);
      for (let y = -36; y <= -17; y++) for (let i = -1; i <= 1; i++) F.sp(cx + i, y, G, i > 0 ? 0.8 : i < 0 ? 0.45 : 0.62); for (let i = -4; i <= 4; i++) { F.sp(cx + i, -30, G, 0.75); F.sp(cx + i, -29, G, 0.48); }
      F.np(); for (const [x0, x1, y] of [[-6, 6, 1], [-5, -2, 0], [2, 6, 0], [3, 5, -1]]) for (let x = x0; x <= x1; x++) F.sp(cx + x, y, 4, y === 1 ? 0.2 : 0.6);
      // the right arm: down to the top rim, the gauntlet over it
      F.cap(14 + s, -66 + up, 4.6, 21, -60, 4, S, dk); F.cap(21, -60, 4, cx - 1, top - 2, 3.6, S, dk); F.ell(cx - 1, top - 1.5, 4.6, 3.6, S, met); F.ln(cx - 4, top + 1, cx + 2, top + 1, G, 0.45); }
    // pauldrons with gold trim, gorget, the helm and its crown
    for (const m of [-1, 1]) { F.ell(m * 14 + s, -67 + up, 7.4, 5, S, dk); F.ell(m * 14 + s, -71 + up, 8.6, 6, S, met); for (let a = 0.15; a < 3; a += 0.09) F.px(m * 14 + s + cos(a) * 8, -70.5 + up + sin(a) * 5.4, G, 0.4 + 0.25 * cos(a) * 0.34 * 3); F.ln(m * 14 + s - 5, -73 + up, m * 14 + s + 5, -73 + up, S, 0.06); }
    F.poly([[-7 + s, -78 + up], [7 + s, -78 + up], [8 + s, -72 + up], [-8 + s, -72 + up]], S, { bev: 1.5, amb: 0.18, dif: 0.8 }); F.ln(-7 + s, -73 + up, 7 + s, -73 + up, G, 0.4);
    F.ell(s, -85 + hy, 7.6, 8.4, S, met); F.poly([[-8 + s, -81 + hy], [8 + s, -81 + hy], [9.5 + s, -76.5 + hy], [-9.5 + s, -76.5 + hy]], S, { bev: 1.5, amb: 0.2, dif: 0.85 }); F.ln(-8 + s, -77 + hy, 8 + s, -77 + hy, G, 0.42);
    F.ln(s, -92 + hy, s, -79 + hy, S, 0.05); for (const x of [-4, 4]) { F.px(x + s, -84 + hy, S, 0.04); F.px(x + s, -81 + hy, S, 0.04); }
    F.box(-7 + s, -90 + hy, 15, 2, G, 0.5); F.ln(-7 + s, -90 + hy, 7 + s, -90 + hy, G, 0.8);
    for (const [x, hgt] of [[-5, 6], [0, 9], [5, 6]]) F.poly([[x - 2.5 + s, -90 + hy], [x + 2.5 + s, -90 + hy], [x + s, -90 - hgt + hy]], G, { bev: 1, amb: 0.4, dif: 0.8 });
  }
  return F.done([null, TBR.steel, TBR.gold, TBR.hide, TBR.earth], 1);
}
/* warrior: horned barbute, one heavy spiked pauldron, torn red cloth, the greatsword planted point-down at his right, his gauntlet closed round its grip */
function tWarBack(layer, ws, b, hd) {
  const F = tFig(112, 124, 46, 116, [-0.34, -0.86, -0.38]), P = 1, K = 2, C = 3, B = 4, Lh = 5, Bo = 6, Er = 7, s = ws, up = -b, met = { amb: 0.2, dif: 0.95, spec: 0.5 }, dk = { amb: 0.16, dif: 0.8 }, hy = up + hd;
  if (!layer) {
    F.poly([[-4 + s, -40], [5 + s, -40], [3, -21], [0, -17], [-3, -23]], C, { bev: 1.2, amb: 0.3, dif: 0.6 });
    for (const m of [-1, 1]) { F.cap(m * 6 + s, -40, 5.4, m * 9, -22, 4.8, P, dk); F.cap(m * 9, -21, 4.6, m * 10, -7, 4.2, P, dk); F.ell(m * 9, -22, 5, 4.2, P, met); F.ell(m * 10, -8, 4.8, 3.2, P, met); F.poly([[m * 4, -6], [m * 15, -6], [m * 16, 0], [m * 3, 0]], P, { bev: 1.6, amb: 0.2, dif: 0.9 });
      F.ln(m * 6, -13, m * 14, -13, K, 0.4); F.ln(m * 10, -19, m * 10, -9, P, 0.3); F.ln(m * 4, -31, m * 11, -31, P, 0.04); }
    F.poly([[-13 + s, -73 + up], [13 + s, -73 + up], [9 + s, -45], [-9 + s, -45]], P, { bev: 3, amb: 0.18, dif: 0.8 }); F.ln(s, -70 + up, s, -47, P, 0.04);
    F.poly([[-10 + s, -47], [10 + s, -47], [11 + s, -38], [-11 + s, -38]], P, dk); F.box(-10 + s, -48, 21, 3, Lh, 0.5); F.box(-10 + s, -48, 21, 1, Lh, 0.9); for (const x of [-6, 0, 6]) F.px(x + s, -47, K, 0.8);
  } else {
    // the greatsword of js/hero.js (tSwordBake), upright and plumb, its point sunk in the heap; the pommel stands as high as his helm
    const bx = TSW.x, sy = TSW.y, SW = tSwordBake(); F.np();
    for (const q of SW.px) F.sp(bx + q[0], sy + q[1], B, q[2] / (SW.cols.length - 1));
    F.poly([[bx - 10, -4], [bx + 9, -4], [bx + 12, 0], [bx - 13, 0]], Er, { bev: 1, amb: 0.5, dif: 0.5 });
    // arms: the left hangs with a closed fist, the right is held out to the grip, the gauntlet closed round it above the guard
    F.cap(-14 + s, -67 + up, 4.8, -18, -52, 4.2, P, dk); F.cap(-18, -52, 4.2, -18, -40, 3.8, P, dk); F.ell(-18, -37.5, 4, 4, P, met); F.ln(-21, -43, -15, -43, K, 0.45); F.ell(-18, -52, 4.6, 4.2, P, met);
    { const hy2 = sy + TSW.hand; F.cap(13 + s, -68 + up, 4.8, 25, hy2 + 3, 4.2, P, dk); F.cap(25, hy2 + 3, 4, bx - 3, hy2, 3.6, P, dk); F.ln(bx - 8, hy2 - 3, bx - 8, hy2 + 3, K, 0.45);
      F.np(); for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { if (abs(i) === 4 && abs(j) === 4) continue; F.sp(bx + i, hy2 + j, P, (j + 4) % 3 === 2 ? 0.1 : i < -1 ? 0.78 : i < 2 ? 0.55 : 0.34); } } // five plated fingers one above the other
    // pauldrons: the heavy spiked one on his left, a lighter one on the sword arm
    F.ell(14 + s, -71 + up, 7.4, 5.4, P, met); for (let a = 0.2; a < 2.95; a += 0.1) F.px(14 + s + cos(a) * 6.8, -70.5 + up + sin(a) * 4.8, K, 0.4);
    F.ell(-14 + s, -68 + up, 8, 5.4, P, dk); F.poly([[-19 + s, -77 + up], [-13 + s, -78 + up], [-22 + s, -88 + up]], P, { bev: 1.1, amb: 0.3, dif: 0.9 }); F.ell(-14 + s, -72 + up, 9.6, 6.6, P, met);
    for (let a = 0.15; a < 3; a += 0.08) { F.px(-14 + s + cos(a) * 9, -71.5 + up + sin(a) * 6, K, 0.42); } F.ln(-20 + s, -74 + up, -8 + s, -74 + up, P, 0.05);
    // gorget, the barbute from behind, its one swept horn
    F.poly([[-7 + s, -79 + up], [7 + s, -79 + up], [8 + s, -73 + up], [-8 + s, -73 + up]], P, { bev: 1.5, amb: 0.18, dif: 0.8 });
    F.poly([[-5 + s, -91 + hy], [-8 + s, -86 + hy], [-13 + s, -90 + hy], [-17 + s, -101 + hy], [-11 + s, -95 + hy]], Bo, { bev: 1.2, amb: 0.34, dif: 0.8 });
    F.ell(s, -86 + hy, 7.6, 8.6, P, met); F.poly([[-8 + s, -82 + hy], [8 + s, -82 + hy], [10 + s, -77 + hy], [-10 + s, -77 + hy]], P, { bev: 1.6, amb: 0.2, dif: 0.85 });
    F.ln(s, -94 + hy, s, -80 + hy, P, 0.05); F.ln(-9 + s, -78 + hy, 9 + s, -78 + hy, K, 0.4); F.box(-1 + s, -95 + hy, 3, 2, K, 0.6);
  }
  return F.done([null, TBR.plate, TBR.cu, TBR.crim, tSwordBake().cols, TBR.hide, TBR.bone, TBR.earth], -1);
}
/* The warrior's greatsword is the game's own: swdShape and the palette SWP[0] of js/hero.js (blade length WL = 62), sampled at k title pixels per game pixel and
   edged the way wBake edges it (lit rim to the upper left, shade rim to the lower right, the nicks and the bright run on the edge, a closed outline).
   x, y: where the hand point of the game's sword (t = 0) stands in the figure; hand: the gauntlet's row on the grip; cut: the heap's row. Change them here only. */
const TSW = { k: 1.4, L: 62, x: 40, y: -75, hand: -3, cut: -2 };
function tSwordBake() { if (TSW.bk) return TSW.bk; const k = TSW.k, L = TSW.L, P0 = SWP[0], KEY = 'okd0123xy4EzWLlmj', EX = { E: '#9a94b8', W: '#e0dcf2', j: '#ff6aa0' }, cols = [...KEY].map(c => EX[c] || P0[c]), RIMS = { b: 'Ed', p: '40', g: 'z1', c: 'z1' },
    R0 = Math.ceil(12 * k) + 4, yA = floor(-13 * k) - 4, yB = TSW.cut - TSW.y, n = R0 * 2 + 1, m = yB - yA + 1, PT = new Array(n * m).fill(''), CL = new Array(n * m).fill(''), I = (x, y) => (y - yA) * n + x + R0, ok = (x, y) => abs(x) <= R0 && y >= yA && y <= yB, part = (x, y) => ok(x, y) ? PT[I(x, y)] : y > yB && ok(x, yB) ? PT[I(x, yB)] : '';
  for (let y = yA + 2; y <= yB; y++) for (let x = -R0 + 2; x <= R0 - 2; x++) { const v = swdShape(y / k, -x / k, L); if (v) { PT[I(x, y)] = v[0]; CL[I(x, y)] = v[0] === 'h' ? (((y % 4) + 4) % 4 === 0 ? 'L' : x < 0 ? 'm' : x > 0 ? 'L' : 'l') : v[1]; } }
  const px = [];
  for (let y = yA; y <= yB; y++) for (let x = -R0; x <= R0; x++) { const p = part(x, y); let ch = ok(x, y) ? CL[I(x, y)] : '';
    if (!p) { if (part(x - 1, y) || part(x + 1, y) || part(x, y - 1) || part(x, y + 1)) px.push([x, y, 0]); continue; }
    const r = RIMS[p];
    if (r && ch !== 'j' && !(part(x - 1, y) === p && part(x + 1, y) === p && part(x, y - 1) === p && part(x, y + 1) === p)) { let nx = 0, ny = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (part(x + dx, y + dy) !== p) { nx += dx; ny += dy; }
      const d = (-nx * 0.6 - ny * 0.8) / (hypot(nx, ny) || 1); if (d > 0.08) ch = r[0]; else if (d < -0.08) ch = r[1];
      if (ch === 'E') { const t = y / k; if (abs(t - 20) < 1 || abs(t - 37) < 1) ch = 'd'; else if (t > 24 && t < 33 || t > L - 9) ch = 'W'; } }
    px.push([x, y, KEY.indexOf(ch)]); }
  return TSW.bk = { px, cols }; }
const TBL = new Map(), TCW = ['#10030a', '#20060e', '#360a15', '#52101c'];
function tBack(kind, layer, ws, b, hd) { const key = kind + layer + ws + (layer ? '' + b + hd : b + '0'); let f = TBL.get(key); if (!f) { f = (kind === 'p' ? tPalBack : tWarBack)(layer, ws, b, layer ? hd : 0); TBL.set(key, f); } return f; }
/* a cape seen from behind: it hangs from the shoulders, streams away from the ring toward us, folds drift across it, the hem is torn.
   pal: four tones dark to light; sd: the side the ring is on; k true draws it as a black shape */
function tBackCape(cx, ty, hwT, hwB, len, pal, rimC, trimC, sd, gust, seed, torn, k) {
  const t = time, BK = '#020103', O = k ? BK : '#040307';
  for (let r = 0; r < len; r++) { const v = r / (len - 1), hw = hwT + (hwB - hwT) * v ** 0.8 + (gust * 2.4 + sin(t * 1.7 + seed) * 0.8) * v * v, c = cx - sd * v * v * (2 + 4.5 * gust) + sin(t * 2.3 + r * 0.16 + seed) * 1.5 * v * gust, x0 = round(c - hw), x1 = round(c + hw), y = ty + r, hem = max(0, r - (len - 8)) / 8;
    let q0 = -2, xs = x0; const ph = sin(t * 1.9 + r * 0.09 + seed) * 0.9 * v + seed;
    for (let x = x0; x <= x1 + 1; x++) { let q = -1; if (x <= x1 && !(hem > 0 && hash(floor((x - round(c)) / 2) + seed * 31, 7) < torn * hem * (0.5 + 0.5 * hash(floor((x - round(c)) / 2), seed)) * 1.6)) { const u = (x - c) / hw, f = sin(u * 5.2 + ph); q = x === x0 || x === x1 ? 4 : clamp(1 + (f > 0.5 ? 1 : f < -0.45 ? -1 : 0) + (u * sd > 0.55 ? 1 : 0) - (v < 0.12 ? 1 : 0), 0, 3); }
      if (q !== q0) { if (q0 >= 0) R(xs, y, x - xs, 1, k ? BK : q0 === 4 ? O : pal[q0]); q0 = q; xs = x; } }
    if (!k) { if (v > 0.05 && v < 0.93) R(sd > 0 ? x1 : x0, y, 1, 1, rimC); if (r === len - 4 && trimC) for (let x = x0 + 2; x < x1 - 1; x += 1) if (hash(floor((x - round(c)) / 2) + seed * 31, 7) >= torn * 0.5) R(x, y, 1, 1, trimC); } }
}
/* one hero from behind, feet at (X, Y): body, cape, then everything that lies over the cape, then what burns and glows */
function tBackDraw(kind, X, Y, ws, b, hd, gust, k) { const pal = kind === 'p', A = tBack(kind, 0, ws, b, 0), Bf = tBack(kind, 1, ws, b, hd), up = -b, t = time;
  g.drawImage(k ? A.sil : A.img, X + A.dx, Y + A.dy);
  if (pal) tBackCape(X + ws, Y - 72 + up, 12, 18, 62, CAPEC[1], '#ff7a3c', '#c88a1c', 1, gust, 3, 0.35, k); else tBackCape(X + ws, Y - 73 + up, 11, 15, 50, TCW, '#ff5a44', null, -1, gust, 5, 0.9, k);
  g.drawImage(k ? Bf.sil : Bf.img, X + Bf.dx, Y + Bf.dy); if (k) return;
  if (pal) { const pu = 0.5 + 0.5 * sin(t * 2.2), hx = X - 29, hy = Y - 10; R(hx - 1, hy, 3, 3, pu > 0.45 ? '#ffe690' : '#ffd870'); if (pu > 0.75) R(hx, hy + 1, 1, 1, '#ffffff'); for (const m of [-1, 1]) R(hx + m * 12, hy - 1, 1, 1, pu > 0.6 ? '#ffe690' : '#f0b838');
    tGlow(hx, hy + 1, 7, '255,200,90', 0.16 + 0.16 * pu);
    { const sc = (t * 0.3 + 0.2) % 1, gy = Y - 50 + floor(sc * 70); if (gy < Y - 24) { R(X + 35, gy, 1, 3, '#ffd870'); R(X + 34, gy + 1, 1, 1, '#ffffff'); } R(X + 25, Y - 42, 1, 1, pu > 0.5 ? '#ffffff' : '#ffd870'); if (pu > 0.7) { R(X + 24, Y - 30, 3, 1, '#fff6d0'); } tGlow(X + 25, Y - 40, 6, '255,200,90', 0.08 + 0.1 * pu); } for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; if (u < 0.8) R(hx - 6 + i * 6 + sin(t * 2 + i * 2) * 2, hy - 6 - u * 22, 1, 1, u < 0.4 ? '#ffe690' : '#c88a1c'); } }
  else { const kk = TSW.k, sx = X + TSW.x, sy = Y + TSW.y, yE = Y + TSW.cut - 4, hwB = round(5.5 * kk), on5 = sin(t * 5) > 0;
    flameEdge(sx + hwB + 2, sy + round(10 * kk), sx + hwB + 2, yE, 6 + 2.4 * gust + 0.6 * sin(t * 1.3), FIRE.dark, 0.2 + 0.5 * gust, 0, 1, 0);
    R(sx - 1, sy + round(5.5 * kk) - 1, 3, 2, on5 ? '#ff6aa0' : '#c0286a'); if (on5) R(sx - 1, sy + round(5.5 * kk) - 1, 1, 1, '#ffd0e4');
    for (let tt = 16, i = 0; sy + round(tt * kk) < yE - 2; tt += 5, i++) { const pu = sin(t * 4.6 - tt * 0.32); R(sx, sy + round(tt * kk), 1, pu > 0.2 ? 2 : 1, pu > 0.2 ? '#ff6aa0' : pu > -0.5 ? '#c0307a' : '#4a1c5c'); }
    for (let i = 0; i < 5; i++) { const u = (t * 0.22 + i / 5) % 1, y0 = sy + round((14 + i * 7) * kk); R(sx + 2 + sin(t * 1.1 + i * 2.1) * 3 * u - u * u * 12 * gust, y0 - 8 - u * 24, u < 0.6 ? 2 : 1, u < 0.3 ? 2 : 1, u < 0.3 ? '#3a1250' : u < 0.7 ? '#2e2440' : '#221c30'); }
    for (let i = 0; i < 4; i++) { const u = (t * 0.6 + i / 4) % 1; if (u < 0.85) R(sx + hwB + sin(t * 3 + i * 2) * 3 + u * 10 * gust, Y - 20 - i * 9 - u * 26, 1, 1, u < 0.4 ? '#e03464' : '#8a1a58'); }
    for (let i = 0; i < 11; i++) { const v = i / 10, y = Y - 96 + up + hd + round(v * v * 7 + sin(t * 6 - i * 0.7) * 1.3 * v), hh = i < 3 ? 3 : i < 7 ? 3 : i < 9 ? 2 : 1; R(X + ws + 1 + i, y, 1, hh, i < 4 ? '#96121f' : i < 8 ? '#6e0e1a' : '#4a0a14'); R(X + ws + 1 + i, y, 1, 1, i < 6 ? '#ff6a6a' : '#d82c3a'); R(X + ws + 1 + i, y + hh, 1, 1, '#040307'); } }
}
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
/* the design space: what a canvas larger than 480x270 adds lies to the left (DX), above (DY) and below (the rest) */
const tDim = () => ({ WR: W, HR: H, DX: W - 480, DY: round((H - 270) * 0.5) });
function buildTitle() { for (const _ of tBuild()); TT.ready = true; }
function* tBuild() {
  const { EX, EY, ER, KX, PX } = TT, { WR, HR, DX, DY } = tDim(), W = 480, H = HR - DY, M = TT.M + DX, V = TT.V + DY, VB = TT.V, SW = WR + TT.M * 2, SH = HR + TT.V * 2, BOT = HR - 270 - DY, PLH = 72 + Math.ceil(BOT / 6) * 6; TT.PY = round(tMound(PX));
  const lay = () => { const c = mk(SW, SH), x = c.getContext('2d'); x.translate(M, V); return [c, (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(round(a), round(b), max(1, round(w)), max(1, round(h))); }, x]; };
  const SKY = ['#04020a', '#090311', '#120518', '#1d071d', '#2c0920', '#420b21', '#5e0e22', '#821426', '#a81c28', '#d2302a', '#f0602c', '#ffae5c', '#ffe8b4'];
  // sky: violet-black zenith, a burning horizon, slow whorls, the corona with streamers
  TT.sky = paint(SW, SH, (x0, y0) => { const x = x0 - M, y = y0 - V, d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return 0; const hz = clamp((y - 40) / 170, 0, 1), sw = fbm(x * 0.008 + fbm(x * 0.02, y * 0.03) * 1.4, y * 0.02 + 4);
    return clamp(0.03 + 0.36 * hz ** 1.7 + (sw - 0.5) * 0.2 * (0.35 + hz) + (hash(x, y) > 0.9984 && y < 120 && d > 90 ? 0.3 : 0) + exp(-(d - ER) / 4) * 0.9 + exp(-(d - ER) / 20) * 0.55 * (0.62 + 0.38 * sin(a * 9 + sin(a * 3) * 2)) + exp(-(d - ER) / 75) * 0.34 * (0.8 + 0.2 * sin(a * 5 + 1)), 0, 1); }, SKY); yield;
  // storm clouds, backlit: thin edges glow, the cores stay dark
  const cloud = (seed, h, dens, lo, hi, sc, lin) => paint(512, h, (x, y) => { const nz = xx => fbm(xx * sc + seed, y * sc * 2.6 + seed) * 0.72 + fbm(xx * sc * 3.3, y * sc * 7 + seed) * 0.28, u = x / 512, v = (nz(x) * (1 - u) + nz(x - 512) * u - dens) * (1 - (abs(y - h / 2) / (h / 2)) ** 2); if (v < 0.015) return -1; return clamp(lo + (hi - lo) * (lin * exp(-v * 16) + (1 - lin) * min(1, v * 3)) + (y / h) * 0.05, 0, 1); }, SKY);
  TT.cl = [cloud(3, 80, 0.5, 0.2, 0.5, 0.015, 0.75)]; yield; TT.cl.push(cloud(11, 130, 0.5, 0.06, 0.62, 0.011, 0.92)); yield; TT.cl.push(cloud(23, 96, 0.43, 0.015, 0.36, 0.008, 0.95)); yield;
  // 0: the mountains, and the pass the clapper was carried up; a watch tower stands dark in the notch
  { const T0 = x => 186 - fbm(x * 0.02 + 40, 3) * 56 - fbm(x * 0.09, 8) * 9 - 30 * clamp((abs(x - 112) - 5) / 30, 0, 1);
    TT.l0 = paint(SW, SH, (x0, y0) => { const x = x0 - M, y = y0 - V, top = T0(x); if (y < top) return -1; const sg = x < EX ? 1 : -1, lit = T0(x + sg * 2) >= top - 0.4, rid = fbm(x * 0.13 + (y - top) * 0.05 * sg, 11) > 0.56; return (y - top < 1.2 && lit ? 7.4 : y - top > 34 ? 5 : lit && !rid ? 6.2 : 5) / 12; }, SKY);
    const k = TT.l0.getContext('2d'), ty = round(T0(112)); k.fillStyle = SKY[3]; k.fillRect(M + 109, V + ty - 9, 6, 11); k.fillRect(M + 108, V + ty - 11, 2, 2); k.fillRect(M + 111, V + ty - 11, 2, 2); k.fillRect(M + 114, V + ty - 11, 2, 2); k.fillStyle = SKY[6]; k.fillRect(M + 109, V + ty - 9, 1, 11); k.fillStyle = SKY[1]; k.fillRect(M + 112, V + ty - 6, 1, 2); }
  yield;
  // the ring's light comes down in hard-edged shafts: three flat steps, no gradient
  { const c = TT.rays = mk(SW, SH), k = c.getContext('2d'), im = k.createImageData(SW, SH), d = im.data, RY = [], nm = a => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
    for (let i = 0; i < 20; i++) RY.push([nm(i / 20 * PI * 2 + hash(i, 5) * 0.22), 0.012 + 0.03 * hash(i, 6), 120 + 150 * hash(i, 7)]); for (const a of [0.86, 1.2, 1.5, 1.72, 2.02, 2.38]) RY.push([a, 0.03, 340]);
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const dx = x - M - EX, dy = y - V - EY, dd = hypot(dx, dy); if (dd < ER + 3) continue; const a = Math.atan2(dy, dx); let v = 0;
        for (const q of RY) { if (dd >= q[2]) continue; let da = abs(a - q[0]); if (da > PI) da = PI * 2 - da; if (da < q[1]) v = max(v, 1 - dd / q[2]); }
        const L = v > 0.62 ? 3 : v > 0.3 ? 2 : v > 0.02 ? 1 : 0; if (!L) continue; const i = (y * SW + x) * 4; d[i] = 255; d[i + 1] = 76; d[i + 2] = 34; d[i + 3] = L * 14; }
    k.putImageData(im, 0, 0); }
  yield;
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
  const town = (seed, n, base, hmin, hmax, T, f, skip) => { const [c, r, cx0] = lay(); n = round(n * SW / 536); for (let k = 0; k < n; k++) { const x = round(-M + (k + hash(k, seed) * 0.9) / n * SW), hh = hmin + hash(k, seed + 2) * (hmax - hmin); if (skip && skip(x)) continue; if (hash(k, seed + 1) < 0.36) tower(r, x, base, 2 + floor(hash(k, seed + 3) * 4), hh * 1.5, 8 + hash(k, seed + 4) * 22, T, f, 0.3); else house(r, x, base, 4 + floor(hash(k, seed + 5) * 6), hh * 0.7, T, f); }
    for (let x = -M; x < W + M; x++) { const y = base - 6 - fbm(x * 0.05, seed) * 9; r(x, y, 1, SH, T[1]); if (x % 5 === 0) r(x, y - 2, 1, 2, T[1]); } return [c, r, cx0]; };
  // 2: the mid city, redder and lighter; 3: the near city and the cathedral
  { const T2 = ['#3a0a1b', '#4c0c1f', '#6c1024', '#8a1626'], [c2, r2] = town(501, 34, 212, 22, 56, T2, 0.36, x => x > 258 && x < 372); TT.l2 = c2;
    for (const [x, hw, h, sp] of [[-140, 3, 58, 24], [-74, 4, 72, 30], [-10, 3, 50, 20], [62, 4, 64, 26], [118, 3, 46, 18]]) tower(r2, x, 212, hw, h, sp, T2, 0.36, 0.3); }
  yield;
  { const T = ['#0a030a', '#15050f', '#3a0a18', '#6a1022'], f = 0.56, [c, r, cx] = town(601, 22, 224, 16, 40, T, f, x => x > 138 && x < 262); TT.l3 = c;
    // the city runs on to the west: towers, and the broken nave of an abbey with empty lancets
    for (const [x, hw, h, sp] of [[-150, 4, 46, 18], [-130, 6, 62, 26], [-52, 5, 54, 22], [-22, 3, 34, 12], [30, 4, 44, 16], [86, 5, 52, 20]]) tower(r, x, 224, hw, h, sp, T, f, 0.4);
    for (let x = -118; x < -64; x++) { const hh = 27 + floor(fbm(x * 0.21, 7) * 10) - (hash(floor(x / 7), 3) < 0.3 ? 9 : 0); r(x, 224 - hh, 1, hh + 14, T[1]); r(x, 224 - hh, 1, 1, T[2]); } for (let x = -112; x < -68; x += 9) { cx.clearRect(x, 224 - 20, 3, 12); cx.clearRect(x + 1, 224 - 22, 1, 2); r(x + 3, 224 - 20, 1, 12, T[2]); }
    const x0 = 150, base = 224; // cathedral: west towers, gable with a rose, nave with clerestory, piers, flying buttresses and a fleche
    r(x0 + 46, base - 46, 52, 60, T[1]); r(x0 + 46, base - 46, 52, 1, T[2]); for (let i = 0; i < 8; i++) r(x0 + 46, base - 47 - i, 52 - i * 0, 1, i < 7 ? T[1] : T[2]); for (let x = x0 + 48; x < x0 + 98; x += 4) r(x, base - 56, 1, 2, T[1]);
    for (let x = x0 + 50; x < x0 + 96; x += 6) { if (hash(x, 9) < 0.7) TT.wins.push([x, base - 42, hash(x, 4) * 6, f, 5]); else r(x, base - 42, 1, 5, T[0]); r(x - 1, base - 37, 3, 1, T[0]); }
    r(x0 + 44, base - 26, 60, 40, T[1]); r(x0 + 44, base - 26, 60, 1, T[2]); for (let x = x0 + 50; x <= x0 + 102; x += 10) { r(x, base - 40, 2, 50, T[1]); r(x + 1, base - 40, 1, 50, T[2]); r(x, base - 45, 1, 5, T[1]); line(cx, x, base - 38, x - 5, base - 46, T[1], 1); line(cx, x + 1, base - 32, x - 4, base - 40, T[0], 1); if (hash(x, 2) < 0.6) TT.wins.push([x + 5, base - 20, hash(x, 8) * 6, f, 4]); }
    r(x0 + 98, base - 40, 8, 50, T[1]); for (let i = 0; i < 6; i++) r(x0 + 98 + i, base - 41 - i, 8 - i * 1.4, 1, T[1]); r(x0 + 105, base - 40, 1, 50, T[2]);
    { const bx = x0 + 80, top = base - 106; r(bx - 6, top, 13, 112, T[1]); r(bx - 6, top, 4, 112, T[0]); r(bx + 6, top, 1, 112, T[3]); r(bx - 7, top - 1, 15, 1, T[1]); r(bx - 7, top - 2, 15, 1, T[2]); r(bx - 7, top + 22, 15, 1, T[2]);
      for (let i = 0; i < 24; i++) { const w2 = floor(6 * (1 - i / 24)); r(bx - w2, top - 3 - i, w2 * 2 + 1, 1, T[1]); r(bx + w2, top - 3 - i, 1, 1, T[3]); } r(bx, top - 31, 1, 5, T[1]); r(bx - 1, top - 29, 3, 1, T[1]); for (const sx of [-6, 6]) { r(bx + sx, top - 7, 1, 6, T[1]); r(bx + sx, top - 8, 1, 1, T[3]); }
      cx.clearRect(bx - 4, top + 6, 9, 13); cx.clearRect(bx - 3, top + 5, 7, 1); cx.clearRect(bx - 2, top + 4, 5, 1); r(bx, top + 5, 1, 3, T[0]); r(bx - 2, top + 8, 5, 6, T[0]); r(bx - 3, top + 13, 7, 2, T[0]); r(bx + 2, top + 8, 1, 6, T[3]); r(bx + 3, top + 13, 1, 2, T[3]); r(bx - 4, top + 18, 9, 1, T[2]);
      for (let y = top + 30; y < base - 50; y += 15) { r(bx, y, 1, 6, T[0]); r(bx + 1, y, 1, 6, T[2]); } TT.bell = [bx, top + 11]; }
    r(x0 + 17, base - 58, 15, 70, T[1]); for (let i = 0; i < 9; i++) { r(x0 + 17 + i, base - 59 - i, 15 - i * 2, 1, T[1]); r(x0 + 31 - i, base - 59 - i, 1, 1, T[2]); } r(x0 + 24, base - 71, 1, 4, T[1]);
    tower(r, x0 + 10, base, 8, 74, 42, T, f, 0.55); tower(r, x0 + 38, base, 8, 74, 42, T, f, 0.55);
    for (let i = 0; i < 9; i++) { const w2 = i < 5 ? 2 + (i > 1) : 3; r(x0 + 24 - w2, base - 14 + i, w2 * 2 + 1, 1, T[0]); } r(x0 + 23, base - 16, 3, 2, T[0]); for (const tx of [x0 + 10, x0 + 38]) { r(tx - 2, base - 70, 2, 6, T[0]); r(tx + 1, base - 70, 2, 6, T[0]); }
    TT.rose = [x0 + 24, base - 44]; for (let a = 0; a < 16; a++) r(x0 + 24 + round(cos(a * PI / 8) * 5), base - 44 + round(sin(a * PI / 8) * 5), 1, 1, T[0]); }
  TT.smoke = [[-118, 196, 0.36, 3.3], [-44, 205, 0.56, 0.7], [84, 199, 0.36, 5.9], [52, 196, 0.36, 1], [128, 201, 0.36, 2.3], [404, 198, 0.36, 4.1], [26, 208, 0.56, 5.2], [448, 204, 0.36, 6.6]];
  TT.puff = [3, 5, 7, 10].map(rd => { const c = mk(rd * 2 + 1, rd * 2 + 1), x = c.getContext('2d'); for (let y = -rd; y <= rd; y++) for (let xx = -rd; xx <= rd; xx++) { const d = hypot(xx, y) / rd; if (d > 1 || (d > 0.62 && (xx + y & 1)) || (d > 0.86 && (y & 1))) continue; x.fillStyle = y < -rd * 0.2 && xx > -rd * 0.3 ? '#3a0a1b' : '#1d071d'; x.fillRect(xx + rd, y + rd, 1, 1); } return c; });
  yield;
  // the plain: a ground plane in perspective with blood pools that mirror the eclipse; drawn in sheared strips
  TT.plain = paint(SW, PLH, (x0, rr) => { const x = x0 - M, d = rr / 72, px = (x - 240) / (0.28 + 0.72 * d), p = fbm(px * 0.016 + 3, d * 5 + 3); let v = 0.07 + 0.07 * d + (fbm(px * 0.03 + 9, d * 9) - 0.5) * 0.16 + (1 - d) * 0.2; if (p > 0.6) v += 0.08 + 0.55 * exp(-abs(x - EX) / (26 + 90 * d)) * (1 - d * 0.5); if (floor(d * d * 46) % 4 === 0) v -= 0.03; return clamp(v, 0.02, 0.8); }, RED);
  yield;
  { const k = TT.plain.getContext('2d'); for (let rr = 5; rr < 62; rr++) { const u = (rr - 5) / 57, xc = M + 176 + round(30 * u ** 1.5 + sin(u * 5) * 3), hw = 1 + floor(u * 5); k.fillStyle = '#4c0c1f'; k.fillRect(xc - hw, rr, hw * 2 + 1, 1); k.fillStyle = '#6c1024'; k.fillRect(xc + hw, rr, 1, 1); k.fillStyle = '#1d071d'; k.fillRect(xc - hw - 1, rr, 1, 1); if (rr % 4 === 0 && hw > 1) { k.fillStyle = '#2c0920'; k.fillRect(xc - 1 + (rr & 4 ? 1 : 0), rr, 2, 1); } } }
  // 4: things standing on the plain: a broken wall, crosses, a gallows
  { const [c, r, cx] = lay(), K = '#07030a', K2 = '#12050e', E = '#6a1022'; TT.l4 = c;
    for (let x = 190; x < 236; x++) { const hh = 14 + floor(fbm(x * 0.2, 2) * 12) - (x > 204 && x < 216 ? 10 - abs(x - 210) * 1.2 : 0); r(x, 236 - hh, 1, hh + 20, (x + floor(hh / 4)) % 7 === 0 ? K : K2); r(x, 236 - hh, 1, 1, E); } r(236, 216, 1, 40, E);
    for (const [x, hh, ln] of [[150, 16, 2], [166, 12, -2], [178, 18, 1], [246, 15, -1], [258, 11, 2]]) { line(cx, x, 240, x + ln, 240 - hh, K, 2); r(x + ln * 0.7 - 3, 240 - hh * 0.72, 7, 2, K); r(x + ln + 1, 240 - hh, 1, hh, E); }
    { const ax = 22; r(ax, 214, 4, 30, K); r(ax + 18, 208, 4, 36, K); for (let i = 0; i < 9; i++) r(ax + 4 + i, 214 - round(sin(i / 14 * PI) * 9), 1, 3, K); r(ax + 3, 214, 1, 26, E); r(ax + 21, 208, 1, 30, E); r(ax, 213, 4, 1, E); r(ax + 18, 207, 4, 1, E); }
    for (const [x, hh, ln] of [[-36, 17, 2], [-64, 13, -2], [-136, 15, 1], [70, 14, -1]]) { line(cx, x, 240, x + ln, 240 - hh, K, 2); r(x + ln * 0.7 - 3, 240 - hh * 0.72, 7, 2, K); r(x + ln + 1, 240 - hh, 1, hh, E); }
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
    for (const [X, wx, ww, wl] of [[PX, -30, 30, 9], [KX, 30, 5, 40]]) { const Y = sf(X); for (let dy = 0; dy < 56; dy++) { const u = dy / 56, cxs = X + (X - EX) * u * 0.45, hw = dy < 40 ? 10 + dy * 0.14 : 6 - (dy - 46) * (dy - 46) * 0.17; if (hw > 0) F(cxs - hw, Y + 1 + dy, round(hw * 2), 1, dy < 30 ? '#07030a' : '#0b030a'); }
      for (let dy = 0; dy < wl; dy++) { const cxs = X + wx + (X + wx - EX) * dy / 56 * 0.45; F(cxs - ww / 2, Y + 1 + dy, ww, 1, dy < 24 ? '#07030a' : '#0b030a'); } F(X - 15, Y, 30, 2, '#030104'); }
    // clods, stones in the mud, roots
    for (let k = 0; k < 90 + BOT * 3; k++) { const x = 196 + hash(k, 401) * 280, dp = 5 + hash(k, 402) * (k < 90 ? 58 : 58 + BOT), y = sf(x) + dp, w = 2 + floor(hash(k, 403) * 3 + dp / 30); if (y > H + 4) continue; F(x, y, w, 1, '#440b1d'); F(x + (li(x) > 0 ? w - 1 : 0), y, 1, 1, '#600e22'); F(x, y + 1, w, 1, '#0b030a'); if (w > 3) F(x + 1, y - 1, w - 2, 1, '#2e0918'); }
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
  } yield;
  // foreground A: a low strip of rubble along the bottom edge; B: fallen blocks in the right corner
  { { const [c, r] = lay(); TT.fa = c; const fr = (x, y, w, h, col) => r(x, y, w, h, col); for (let x = -M; x < W + M; x++) { const hh = 2 + floor(fbm(x * 0.07, 3) * 6) + (hash(x, 9) < 0.07 ? 2 : 0); r(x, H - hh, 1, hh + V, '#07030a'); r(x, H - hh, 1, 1, '#4a0e1c'); r(x, H - hh + 1, 1, 1, '#1a0610'); } }
    { const r = (x, y, w, h, col) => { const k = TT.fa.getContext('2d'); k.fillStyle = col; k.fillRect(round(x) + M, round(y) + V, w, h); }, K = '#07030a';
      for (let i = 0; i < 62; i++) { const x = 214 - i * 9 / 62, y = H + VB - 1 - i; r(x, y, 2, 1, K); r(x + 2, y, 1, 1, i % 9 === 4 ? '#d2302a' : '#821426'); } r(203, H + VB - 66, 5, 4, K); r(207, H + VB - 66, 1, 4, '#d2302a'); r(204, H + VB - 68, 3, 2, K); TT.fban = [208, 61];
      for (const [x0, ln, hh] of [[170, 7, 44], [184, -5, 36]]) for (let i = 0; i < hh; i++) { const x = x0 + ln * i / hh, y = H + VB - 1 - i; r(x, y, 1, 1, K); r(x + 1, y, 1, 1, i > hh - 5 ? '#d2302a' : '#4a0e1c'); }
      for (let j = 0; j < 16; j++) { const hw = j < 5 ? 5 + j : 10; r(152 - hw, H - 11 + j, hw * 2, 1, K); r(152 + hw, H - 11 + j, 1, 1, '#821426'); if (j === 0) r(148, H - 11, 9, 1, '#d2302a'); } r(151, H - 6, 3, 3, '#4a0e1c'); r(153, H - 6, 1, 1, '#d2302a'); }
    const [c, r] = lay(), S = ['#07050c', '#120e1a', '#231a2c', '#3a2c42'], RIM = '#8a1626', HOT = '#d2302a'; TT.fb = c;
    for (const [x, y, w] of [[456, H - 7, 16], [447, H - 3, 11]]) { r(x - 1, y - 1, w + 2, 20, S[0]); r(x, y, w, 20, S[1]); r(x, y, w, 1, RIM); r(x, y, 1, 20, HOT); r(x + 1, y + 1, w - 2, 1, S[2]); } }
  for (const n of ['fa', 'fb']) { const k = TT[n + 'K'] = mk(SW, SH), kx = k.getContext('2d'); kx.drawImage(TT[n], 0, 0); kx.globalCompositeOperation = 'source-in'; kx.fillStyle = '#020103'; kx.fillRect(0, 0, SW, SH); }
  // the vignette is stepped and dithered, not a smooth falloff
  { const c = TT.vig = mk(WR, HR), x = c.getContext('2d'), im = x.createImageData(WR, HR), d = im.data, vr = WR * 0.625; for (let y = 0; y < HR; y++) for (let xx = 0; xx < WR; xx++) { const q = clamp((hypot((xx - WR / 2) / vr, (y - HR * 0.52) / vr) - 0.3) / 0.7, 0, 1) * 4 + (BAYER[(xx & 3) + (y & 3) * 4] / 16 - 0.5) * 0.9; d[(y * WR + xx) * 4 + 3] = clamp(floor(q + 0.5), 0, 4) * 44; } x.putImageData(im, 0, 0); } yield;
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
  for (let i = 0; i < 110; i++) TT.ash.push({ x: hash(i, 351) * (WR + 80), y: hash(i, 352) * (HR + 20), v: 5 + hash(i, 353) * 20, w: 8 + hash(i, 354) * 34, p: hash(i, 355) * 6, z: i % 4 });
  for (let i = 0; i < 64; i++) TT.emb.push({ x: 150 + hash(i, 361) * 330, s: 10 + hash(i, 362) * 22, p: hash(i, 363), w: 6 + hash(i, 364) * 26, z: i % 3 });
  for (let i = 0; i < 80; i++) TT.rain.push({ x: hash(i, 371) * (WR + 90), y: hash(i, 372) * (HR + 20), v: 230 + hash(i, 373) * 150, l: 4 + floor(hash(i, 374) * 6), z: i % 3 === 0 });
  yield; tLogoBuild(); yield;
  for (const kd of ['p', 'w']) for (let ws = 0; ws < 2; ws++) for (let b = 0; b < 2; b++) { tBack(kd, 0, ws, b, 0); for (let hd = 0; hd < 2; hd++) tBack(kd, 1, ws, b, hd); yield; }
}
/* the word as broad-nib pen strokes, hardened to pixels: bone above, blood below, bevel, outline, shadow */
const TG = { A: { w: 12.2, s: [[[5.6, 16.9], [7.2, 15.4], [7.2, 1.5], [8.4, 0.2], [9.4, 1.2]], [[6.9, 15.6], [4.0, 11.5], [1.9, 6.8], [1.0, 3.2], [1.1, 1.6], [2.2, 0.3], [3.1, 1.2]], [[5.8, 16.8], [3.0, 17.5], [0.6, 16.6], [-0.9, 14.9], [-0.5, 13.6]], [[1.6, 6.4], [7.2, 7.4]]] },
  s: { w: 7.4, s: [[[5.7, 8.3], [4.5, 9.9], [2.4, 9.7], [1.3, 8.5], [1.5, 6.8], [4.7, 3.9], [5.1, 2.2], [4.1, 0.5], [1.9, 0.3], [0.5, 1.9]]] },
  k: { w: 7.8, s: [[[0.2, 16.6], [1.5, 15.3], [1.5, 1.5], [2.6, 0.3], [3.4, 1.1]], [[1.5, 6.2], [3.6, 9.2], [4.9, 9.9], [5.7, 8.8], [3.2, 5.7], [5.2, 1.5], [6.3, 0.3], [7.1, 1.1]]] },
  f: { w: 6.2, s: [[[5.9, 15.3], [4.7, 17.1], [3.0, 17.2], [1.7, 15.8], [1.7, 1.5], [2.8, 0.3], [3.6, 1.1]], [[-0.5, 9.3], [4.6, 10.1]]] },
  a: { w: 8.5, s: [[[1.0, 8.6], [2.6, 10.0], [5.7, 9.0], [5.7, 1.5], [6.8, 0.3], [7.6, 1.1]], [[5.7, 5.4], [2.9, 6.3], [1.5, 5.0], [1.5, 1.6], [2.6, 0.4], [5.7, 3.0]]] },
  l: { w: 4.6, s: [[[0.2, 16.6], [1.5, 15.3], [1.5, 1.5], [2.6, 0.3], [3.4, 1.1]], [[0.5, 9.7], [1.5, 8.7]]] } };
const TM = { sel: 0, hover: -1, y: 0, FX: 16, FY: H - 108, PW: 130, PH: 68, cut: 0, btn: [], LX: 14, LY: 4, U: 4, items: [['EN SPELARE', 'ENTER'], ['TVÅ SPELARE', '2'], ['KONTROLLER', 'K'], ['ONLINE', 'O']] };
function tLogoBuild() {
  const S = TM.U, pad = 4, nw = 2.5, na = 40 * PI / 180, nx = cos(na) * nw / 2, ny = sin(na) * nw / 2; let wu = 0; for (const ch of 'Askfall') wu += TG[ch].w + 0.7; wu -= 0.7;
  const cw = Math.ceil((wu + 2.2) * S) + pad * 2, chh = Math.ceil(18.4 * S) + pad * 2, m = mk(cw, chh), mx = m.getContext('2d', { willReadFrequently: true }), X0 = pad + 1.8 * S, Y0 = pad + 17.9 * S; mx.fillStyle = '#fff'; TT.drips = []; let gx = 0;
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
const TI = { spark: 1.0, ring: 2.5, sky1: 4.0, b2: 4.3, fl0: 4.9, ham: 5.6, hill1: 6.3, rise0: 2.5, rise1: 6.5, logo0: 6.6, logo1: 7.3, sub: 7.5, menu: 7.7, c1: 8.1, c2: 8.3, end: 8.6 };
function tMkBolt(x0, x1, at, rel) { let x = x0 + random() * (x1 - x0), y = -6; const pts = [[x, y]]; while (y < 150 + (H - 270) / 2) { y += 6 + random() * 12; x += (random() - 0.5) * 26; pts.push([x, y]); if (random() < 0.25) pts.push([x + (random() - 0.5) * 40, y + 14], [x, y]); } return { pts, t: at, rel }; }
function tCandle(cxm, top, hh, sd, lit, flare) { const t = time, f = sin(t * 13 + sd) * sin(t * 7.3 + sd * 2); R(cxm - 1, top, 3, hh, '#c8c0a4'); R(cxm - 1, top, 1, hh, '#fffdf0'); R(cxm + 1, top + 2, 1, hh - 2, '#7a7260'); R(cxm, top + 1, 1, 3, '#e9e2c8'); R(cxm - 2, top + 3, 1, 2, '#e9e2c8'); R(cxm, top - 1, 1, 1, '#1c1208'); if (!lit) return;
  R(cxm - 1, top - 4, 3, 3, '#f0602c'); R(cxm, top - 5 - (f > 0.2 ? 1 : 0), 1, 3, '#ffae5c'); R(cxm + (f > 0.5 ? 1 : f < -0.5 ? -1 : 0), top - 6, 1, 1, '#ffe8b4'); R(cxm, top - 3, 1, 2, '#ffe8b4'); tGlow(cxm, top - 3, 16, '255,140,60', 0.2 + 0.06 * f + 0.4 * flare); }
function drawTitle() {
  const T = TT, { M, V, ER } = T, t = time, { DX, DY } = tDim();
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (thdOn()) { if (!thdStep()) return; } else
  if (!T.ready) { // build in short steps behind a single candle; the opening clock starts only when everything it needs exists
    if (!T.gen) T.gen = tBuild(); const s = Date.now(); let dn = false; do { dn = T.gen.next().done; } while (!dn && Date.now() - s < 12);
    g.fillStyle = '#020103'; g.fillRect(0, 0, W, H); tCandle(W >> 1, (H >> 1) - 3, 9, 0, 1, 0); if (dn) T.ready = true; return; }
  if (T.t0 == null) { T.t0 = t; T.last = t; T.wind = 0; T.snd = {}; T.bolts = [tMkBolt(120 + DX, 215 + DX, 0, TI.b2)]; T.wdE = T.fleeAt = null; T.nextBolt = t + TI.end + 5; T.nextBell = t + TI.end + 24; T.nextGust = t + TI.end + 7; T.gustAt = T.tollAt = T.burst = -99; T.lines = tLines();
    if (T.skipQ) { T.t0 = t - TI.end; T.skipQ = 0; const c = T.actQ; T.actQ = null; if (c) setTimeout(() => { if (!tmBusy() && state === 'title') tmAct(c); }, 0); } } // a key pressed while the scene was still building is not lost
  const dt = clamp(t - T.last, 0, 0.1), ti = t - T.t0, intro = ti < TI.end; T.last = t;
  { const so = (typeof SET !== 'undefined' && SET.open) || (typeof NET !== 'undefined' && NET.open) ? 1 : 0; if (T.setWas && !so) TM.sel = 0; T.setWas = so; } // back from the controls or the online panel: the cursor returns to the first row
  { const hid = true; /* online is the menu's fourth row; the separate button of js/net.js stays hidden on the title */ if (hid !== T.nbHid) { const nb = document.getElementById('netbtn'); if (nb && nb.style) { nb.style.visibility = hid ? 'hidden' : ''; T.nbHid = hid; } } }
  const once = (k, at, fn) => { if (ti >= at && !T.snd[k]) { T.snd[k] = 1; if (ti < at + 0.4) try { fn(); } catch (e) { } } }, env = (at, dur) => t < at ? 0 : clamp(1 - (t - at) / dur, 0, 1);
  once('wind', 0.05, () => noise(2.4, 420, 0.1, 0.6, 0, 160)); once('bell', 0.3, () => sfx.bell()); once('th2', TI.b2, () => sfx.thunder()); once('boom', TI.logo1, () => sfx.boom());
  // ---- events on long timers ----
  if (!intro) { if (t >= T.nextBolt) { T.nextBolt = t + 6 + random() * 8; T.bolts.push(tMkBolt(20 + DX / 2, 240 + DX, t)); T.fleeAt = t; try { sfx.thunder(); } catch (e) { } }
    if (t >= T.nextBell) { T.nextBell = t + 34 + random() * 16; T.tollAt = T.burst = t; try { sfx.bell(); } catch (e) { } }
    if (t >= T.nextGust) { T.nextGust = t + 13 + random() * 10; T.gustAt = t; } }
  const bt = b => b.rel != null ? T.t0 + b.rel : b.t; if (T.bolts.length > 1) T.bolts = T.bolts.filter(b => t - bt(b) < 0.7);
  let strobe = 0, bolt = null; for (const b of T.bolts) { const u = (t - bt(b)) / 0.6; if (u >= 0 && u < 1) { const v = 1 - u, s = v * v * (0.55 + 0.45 * cos(v * 19)); if (s > strobe) { strobe = s; bolt = b; } } } T.strobe = strobe;
  const gE = at => { const x = t - at; return x < 0 ? 0 : x < 0.6 ? ease(x / 0.6) : clamp(1 - (x - 0.6) / 3.2, 0, 1); }, gustE = max(gE(T.gustAt), gE(T.t0 + TI.ham)), toll = env(T.tollAt, 2.2);
  const shake = max(2.5 * env(T.tollAt, 0.35), 5 * env(T.t0 + TI.logo1, 0.5), 1.5 * strobe * strobe), flash = env(T.t0 + TI.logo1, 0.1), ringF = env(T.t0 + TI.ring, 0.45);
  T.wind += dt * (1 + gustE * 1.6); const wd = T.wind;
  const ign = clamp((ti - TI.spark) / (TI.ring - TI.spark), 0, 1), sr = ease(clamp((ti - TI.ring) / (TI.sky1 - TI.ring), 0, 1)), hr = ti >= TI.hill1 ? 1 : ease(clamp((ti - TI.fl0) / (TI.hill1 - TI.fl0), 0, 1)), shown = ti >= TI.b2;
  // ---- camera: slow drift, a small eased pull from the pointer, a rise from the mound in the opening, shake; whole pixels only ----
  T.cx += (T.mx * 5 - T.cx) * min(1, dt * 2.5); T.cy += (T.my * 2.5 - T.cy) * min(1, dt * 2.5);
  const camx = sin(t * 0.2) * 4 + sin(t * 0.07) * 1.5 + T.cx, camy = sin(t * 0.13) * 1.2 + T.cy, rise = 1 - ease(clamp((ti - TI.rise0) / (TI.rise1 - TI.rise0), 0, 1)), push = 1 - ease(clamp(ti / TI.end, 0, 1));
  const shx = shake > 0.3 ? round(sin(t * 91) * shake * 0.6) : 0, shy = shake > 0.3 ? round(cos(t * 77) * shake * 0.6) : 0;
  const OX = f => clamp(round(-camx * f) + shx, -M, M), OY = (f, py = 0) => clamp(round(-camy * f * 0.5 + py - rise * 7 * f) + shy, -V, V), D = (img, f, py) => g.drawImage(img, -M + OX(f), -V + OY(f, py));
  const gust = clamp(0.62 + 0.38 * sin(t * 0.5) * sin(t * 0.17 + 1) + gustE * 0.7, 0.2, 1.5), fl = 0.5 + 0.3 * sin(t * 0.9) + 0.12 * sin(t * 5.3), bo = strobe * 0.25;
  const EX = T.EX + DX + OX(0.06), EY = T.EY + DY + OY(0.06, -push * 3), inDisc = (x, y) => (x - EX) * (x - EX) + (y - EY) * (y - EY) < (ER + 2) * (ER + 2);
  if (thdOn()) { try { drawTitleHD({ t, ti, dt, strobe, bolt, gust, gustE, toll, shx: shake > 0.3 ? sin(t * 91) * shake * 0.6 : 0, shy: shake > 0.3 ? cos(t * 77) * shake * 0.6 : 0, camx, camy, rise, push, ign, sr, hr, ringF, fl, wd, intro }); } catch (e) { THD.err = e; try { console.error('title HD:', e); } catch (x) { } } return; }
  // ---- far: sky, rays, clouds, lightning, city, plain ----
  D(T.sky, 0.06, -push * 3);
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = sin(t * 0.7) > 0.6 ? 1 : 0.86; D(T.rays, 0.06, -push * 3); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.7; tile(T.cl[0], -t * 2.2 + camx * 0.1, 30 + DY + OY(0.1, -push * 3)); g.globalAlpha = 0.86; tile(T.cl[1], -t * 5 + camx * 0.16, -16 + DY + OY(0.16, -push * 3)); g.globalAlpha = 0.96; tile(T.cl[2], -t * 10 + camx * 0.24, -60 + DY + OY(0.24, -push * 4)); g.globalAlpha = 1;
  if (strobe > 0.02) { g.fillStyle = `rgba(255,150,130,${0.15 * strobe})`; g.fillRect(0, 0, W, H); const P0 = bolt.pts, bx = OX(0.15); if (strobe > 0.25) for (let i = 0; i + 1 < P0.length; i++) { line(g, P0[i][0] + 1 + bx, P0[i][1], P0[i + 1][0] + 1 + bx, P0[i + 1][1], '#ff6a5a', 2); line(g, P0[i][0] + bx, P0[i][1], P0[i + 1][0] + bx, P0[i + 1][1], '#fff0e8', 1); } tGlow(P0[0][0] + bx, 16, 90, '255,130,120', 0.2 * strobe); }
  D(T.l0, 0.12, -push * 2.5); D(T.l1, 0.2, -push * 2);
  if (fog) { g.globalAlpha = 0.5; tile(fog, -wd * 2.5 + camx * 0.25, 150 + DY + OY(0.25)); g.globalAlpha = 1; }
  const smoke = f0 => { for (const s of T.smoke) { if (s[2] !== f0) continue; const bx = s[0] + DX + OX(f0), by = s[1] + DY + OY(f0, -push * 1.5); for (let i = 11; i >= 0; i--) { const u = (t * 0.05 + i / 12 + s[3]) % 1, im = T.puff[u < 0.2 ? 0 : u < 0.45 ? 1 : u < 0.7 ? 2 : 3]; g.globalAlpha = min(1, u * 6) * (1 - u) * 0.9; g.drawImage(im, round(bx + u * u * 46 * (0.6 + 0.4 * gust) + sin(t * 0.8 + i * 2 + s[3]) * 2 * u - im.width / 2), round(by - u * 78 - im.height / 2)); } g.globalAlpha = 1;
      const ff = sin(t * 13 + s[3] * 9) * sin(t * 7.3 + s[3]); R(bx - 2, by - 2, 4, 2, '#f0602c'); R(bx - 1, by - 3 - (ff > 0 ? 1 : 0), 2, 2, '#ffae5c'); R(bx + (ff > 0.3 ? 1 : -1), by - 5, 1, 1, '#ffe8b4'); tGlow(bx, by - 3, 12, '255,110,40', 0.2 + 0.08 * ff); } };
  smoke(0.36); D(T.l2, 0.36, -push * 1.5);
  const wins = f0 => { const ox = DX + OX(f0), oy = DY + OY(f0, f0 < 0.5 ? -push * 1.5 : -push); for (const w of T.wins) if (w[3] === f0 && ti > TI.ring + 0.9 + w[2] * 0.3 && (toll > 0.3 || sin(t * 1.1 + w[2] * 7) > -0.72)) R(w[0] + ox, w[1] + oy, 1, w[4], toll > 0.5 ? '#ffe8b4' : sin(t * 8 + w[2]) > 0.2 ? '#ffae5c' : '#f0602c'); };
  wins(0.36);
  // crows wheel round the cathedral spires; at the bell a flock bursts up from the towers
  { const cxr = 186 + DX + OX(0.5), cyr = 96 + DY + OY(0.5), K = '#040206'; for (const c of T.crows) { const a = c.a + t * c.s, x = cxr + cos(a) * c.r * 0.8, y = cyr + c.y + sin(a * 1.3) * 12 + sin(a) * c.r * 0.25, fp = sin(t * 10 + c.p), b = c.big ? 1 : 0; R(x - 1, y, 3 + b, 2, K); R(x + (sin(a) * c.s > 0 ? -2 : 3 + b), y, 1, 1, K); R(x - 4 - b, y - (fp > 0 ? 2 : -1), 3 + b, 1, K); R(x + 2 + b, y - (fp > 0 ? 2 : -1), 3 + b, 1, K); if (fp > 0.6) { R(x - 6 - b, y - 3, 2, 1, K); R(x + 5 + b * 2, y - 3, 2, 1, K); } }
    const bu = (t - T.burst) / 6; if (bu > 0 && bu < 1) for (let i = 0; i < 22; i++) { const a = -PI / 2 + (hash(i, 7) - 0.5) * 2.2 - 0.5, sp = 60 + hash(i, 8) * 110, x = cxr + (i % 2 ? 0 : -28) + cos(a) * sp * bu * (1.4 - bu * 0.4), y = cyr + 30 + sin(a) * sp * bu, fp = sin(t * 14 + i); if (y < -4) continue; R(x - 1, y, 3, 2, K); R(x - 4, y - (fp > 0 ? 2 : -1), 3, 1, K); R(x + 2, y - (fp > 0 ? 2 : -1), 3, 1, K); } }
  // a far flight of birds crosses the western sky
  { const K = '#0a040c'; for (let i = 0; i < 7; i++) { const u = (t * 0.011 + 0.3) % 1, x = W * 0.66 - u * W * 0.9 + (i - 3) * 8 + OX(0.3), y = 66 + DY * 0.6 + abs(i - 3) * 5 + sin(t * 0.4 + i) * 2 + u * 20, fp = sin(t * 7 + i * 1.7) > 0; R(x, y, 1, 1, K); R(x - 2, y - (fp ? 1 : -1), 2, 1, K); R(x + 1, y - (fp ? 1 : -1), 2, 1, K); } }
  if (fog) { g.globalAlpha = 0.6; tile(fog, -wd * 4 + camx * 0.45, 158 + DY + OY(0.45)); g.globalAlpha = 1; }
  smoke(0.56); D(T.l3, 0.56, -push); if (strobe > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 * strobe; D(T.l3, 0.56, -push); D(T.l2, 0.36, -push * 1.5); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  wins(0.56); { const rx = T.rose[0] + DX + OX(0.56), ry = T.rose[1] + DY + OY(0.56, -push), pu = 0.6 + 0.4 * sin(t * 1.4) + toll; for (let a = 0; a < 8; a++) { R(rx + round(cos(a * PI / 4) * 3), ry + round(sin(a * PI / 4) * 3), 1, 1, '#ffae5c'); R(rx + round(cos(a * PI / 4 + 0.39) * 2), ry + round(sin(a * PI / 4 + 0.39) * 2), 1, 1, '#d2302a'); } R(rx - 1, ry - 1, 3, 3, '#ffe8b4'); tGlow(rx, ry, 18, '255,90,40', min(0.6, 0.2 * pu)); if (toll > 0) tGlow(rx - 14, ry - 26, 30, '255,160,90', 0.3 * toll); }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; { const y0 = 120 + DY; g.drawImage(T.rays, 0, y0, W + M * 2, H + V * 2 - y0, -M + OX(0.06), -V + y0 + OY(0.06, -push * 3), W + M * 2, H + V * 2 - y0); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (fog) { g.globalAlpha = 0.6; tile(fog, -wd * 6 + camx * 0.6, 176 + DY + OY(0.6)); g.globalAlpha = 1; }
  for (let s = 0, n = T.plain.height / 6; s < n; s++) { const f = min(1.15, 0.6 + 0.4 * s / 11); g.drawImage(T.plain, 0, s * 6, W + M * 2, 6, -M + OX(f), 204 + DY + s * 6 + OY(f, push * 2 * min(1, s / 11)), W + M * 2, 6 + (s === n - 1 ? 0 : 1)); }
  D(T.l4, 0.8, push); if (fog) { g.globalAlpha = 0.45; tile(fog, -wd * 8 + camx * 0.85, 196 + DY + OY(0.85)); g.globalAlpha = 1; }
  // the opening's darkness: total until the ring has closed, then the sky bleeds in from the ring outward in three hard steps; lightning tears it open
  if (sr < 1) { const r0 = sr * (430 + DX * 1.3), a = 1 - 0.85 * min(1, strobe * 1.4); for (const [dr, al] of [[0, 0.34], [26, 0.5], [52, 1]]) { g.fillStyle = `rgba(2,1,4,${al * a})`; g.beginPath(); g.rect(0, 0, W, H); if (sr > 0) g.arc(EX, EY, r0 + dr, 0, PI * 2, true); g.fill(); } }
  // ---- the ring: a spark runs round the rim; behind it a burning line that grows into tongues and then the corona ----
  if (ti < TI.spark && ti > 0.12) { const u = ease(clamp((ti - 0.3) / (TI.spark - 0.3), 0, 1)), r = ER - 1, a0 = -2.2, sx = EX - cos(a0) * (1 - u) * (r * 2 + 3), sy = EY - sin(a0) * (1 - u) * (r * 2 + 3), dim = u > 0.72 ? 2 : u > 0.4 ? 1 : 0, C = [['#f0602c', '#ffae5c', '#ffe8b4'], ['#d2302a', '#f0602c', '#ffae5c'], ['#821426', '#d2302a', '#f0602c']][dim], fk2 = sin(t * 23) * sin(t * 9.1) > 0.55 ? 1 : 0;
    tGlow(EX, EY, ER + 26, '255,150,70', 0.3 * (1 - u) * (fk2 ? 0.7 : 1));
    for (const [rr, col] of [[r, C[0]], [r - 3 - fk2, C[1]], [r - 9 - dim * 3, C[2]]]) for (let y = -rr; y <= rr; y++) { const hw = floor(sqrt(rr * rr - y * y)); R(EX - hw, EY + y, hw * 2 + 1, 1, col); }
    for (let y = -r - 1; y <= r + 1; y++) { const hw = floor(sqrt((r + 1) * (r + 1) - y * y)); R(round(sx) - hw, round(sy) + y, hw * 2 + 1, 1, '#020103'); } }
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
  const mx = DX + OX(1), my = DY + OY(1, push * 2), FCX = EX, FCY = EY, lit1 = hr >= 1, BK = '#020103', BK6 = T.bk6 || (T.bk6 = [BK, BK, BK, BK, BK, BK]);
  const clipped = (path, fn) => { g.save(); g.beginPath(); path(); g.clip(); fn(); g.restore(); }, front = fn => { if (lit1) fn(); else if (hr > 0) clipped(() => g.arc(FCX, FCY, 70 + hr * (400 + DX * 1.3), 0, PI * 2), fn); };
  if (!lit1) D(T.hillK, 1, push * 2); front(() => D(T.hill, 1, push * 2));
  { const tA = T.t0 + TI.sky1; for (const a of T.ash) { const f = 0.5 + a.z * 0.3, vy = a.v * (1 + a.z * 0.4), yy = a.y + t * vy; if (intro && floor(yy / (H + 20)) <= floor((a.y + tA * vy) / (H + 20))) continue; const x = ((a.x + wd * a.w * (1 + a.z * 0.4) + sin(t * 0.9 + a.p) * 8 - camx * f) % (W + 80) + W + 80) % (W + 80) - 40, y = ((yy - camy * f) % (H + 20) + H + 20) % (H + 20) - 10; if (inDisc(x, y)) continue; R(x, y, 1, 1, a.z > 1 ? '#7a6468' : a.z ? '#5a464c' : '#3e3038'); } }
  const CW = ['#040208', '#12040a', '#22060e', '#360a14', '#4e0e1a', '#6e1422'], CR = ['#17030a', '#30060f', '#520a16', '#7c101c', '#aa1a26', '#d83434'], CPD = ['#05060c', '#0c0e1a', '#14182a', '#1e2440', '#2a3256', '#3a4470'];
  const ban = k => { for (const [bx0, lean, hh, ph, n] of [[72, 5, 50, 0, 26], [-152, -4, 40, 4, 22]]) { const bx = T.KX + bx0 + mx, by = tMound(T.KX + bx0) + my; line(g, bx, by + 2, bx + lean, by - hh, k ? BK : '#07030a', 2); R(bx + lean - 1, by - hh - 3, 3, 3, k ? BK : '#9a4226'); tCape(bx + lean + 1, by - hh + 1, n, 17, 4, 3, k ? BK6 : CR, k ? BK : '#e85040', k ? BK : '#72101c', ph, gust, bo, 7 + bx0, 0.5); } };
  if (!lit1) ban(1); front(() => ban(0));
  // the two heroes are the game's own figures at the game's own size; black shapes in the first lightning, then the ring's light reaches them
  if (shown) for (const [kd, X0, ph] of [['p', T.PX, 0], ['w', T.KX, 2.3]]) { const X = X0 + mx, Y = T.KY + my + 1, b = sin(t * 1.25 + ph) > 0.25 ? 1 : 0, ws = floor((t + ph * 3) / 11) & 1, hd = strobe > 0.05 || sin(t * 0.37 + ph) > 0.86 ? 1 : 0, gs = clamp(gust * 0.8 + gustE * 0.5, 0, 1.6);
    if (!lit1) tBackDraw(kd, X, Y, ws, b, hd, gs, 1); front(() => tBackDraw(kd, X, Y, ws, b, hd, gs, 0)); }
  // ---- life on the mound: small overlays over the baked heap ----
  if (lit1) { const K = '#060308', rainOn = shown;
    { const f = round(sin(t * 2.6) * min(1, gustE * 1.4)); g.drawImage(T.loose[f + 1], T.looseAt[0] - 4 + mx, T.looseAt[1] - 2 + my); }
    { const [px, py] = T.pen; tCape(px + mx, py + my, 13, 8, 2, 2, CR, '#e85040', '#72101c', 2.2, gust, bo, 19, 0.5); }
    T.fires.forEach(([x, y], i) => { const fx = x + mx, fy = y + my - 2, ff = sin(t * 13 + i * 4) * sin(t * 7.3 + i), gt = 0.7 + 0.3 * sin(t * 1.1 + i * 2) - 0.4 * gustE; flame(fx, fy + 1, 2, '#c8280e', '#ff7a3a', '#ffe6ae'); /* the game's own flame */ tGlow(fx, fy - 1, 12, '255,120,50', 0.16 + 0.07 * ff + 0.05 * gt);
      for (let j = 0; j < 5; j++) { const u = (t * 0.22 + j / 5 + i * 0.3) % 1; R(fx + u * u * 14 * gust + sin(t * 1.3 + j * 2) * 2 * u, fy - 5 - u * 26, 1, u < 0.5 ? 2 : 1, u < 0.6 ? '#1d071d' : '#120518'); } });
    // blood drips from the terrace edges into the two pools below, and rings spread where it lands
    for (let i = 0; i < 2; i++) { const pl = T.pools[i], x = pl[0] + mx + (i ? -2 : 2), yT = round(tMound(pl[0])) + 2 + my, yB = pl[1] + my, c = (t / (2.7 + i * 0.9) + i * 0.4) % 1; R(x, yT, 1, 2 + round(min(1, c * 3) * 2), '#8c1420');
      if (c > 0.34 && c < 0.5) { const u = (c - 0.34) / 0.16; R(x, yT + 4 + u * u * (yB - yT - 5), 1, 2, '#d82c3a'); } else if (c >= 0.5 && c < 0.72) { const u = (c - 0.5) / 0.22, w = round(1 + u * 5); R(x - w, yB, 1, 1, '#ff8a6a'); R(x + w, yB, 1, 1, '#ff8a6a'); if (u < 0.5) { R(x - w + 1, yB - 1, w * 2 - 1, 1, '#c82830'); R(x, yB - 2, 1, 1, '#ff8a6a'); } } }
    // glints run across the metal with the corona; rain splashes; hard shadows in the lightning
    { const N = T.glints.length, ph = (t * 0.3) % 1 * (N + 4); T.glints.forEach(([x, y], i) => { const d = ph - i; if (d > 0 && d < 0.5) { R(x + mx, y + my, 1, 1, '#ffffff'); if (d < 0.3) { R(x + mx - 1, y + my, 3, 1, '#ffe8b4'); R(x + mx, y + my - 1, 1, 3, '#ffe8b4'); } }
        if (rainOn) { const sl = t * 2.2 + i * 0.37, u = sl % 1; if (hash(floor(sl), i) < 0.3 && u < 0.3) { const w = u < 0.15 ? 1 : 2; R(x + mx - w + 3, y + my - 1 - (u < 0.15 ? 1 : 0), 1, 1, '#ff9a8a'); R(x + mx + w + 3, y + my - 1 - (u < 0.15 ? 1 : 0), 1, 1, '#ff9a8a'); } }
        if (strobe > 0.5) R(x + mx + 3, y + my + 3, 8, 2, '#030104'); });  }
    // flies over the dead
    for (let i = 0; i < 7; i++) { const sp = T.spots[i % 2 ? 3 : 0]; R(sp[0] + mx + (i % 2 ? 6 : 14) + sin(t * 7.1 + i * 2) * 6 + sin(t * 3.3 + i) * 4, sp[1] + my - 3 + cos(t * 5.3 + i * 1.7) * 3, 1, 1, K); }
    // a rat between its holes
    { const c = (t / 9) % 2, u = c % 1 * 9 / 1.3; if (u < 1) { const a = T.rat[c < 1 ? 0 : 1], b = T.rat[c < 1 ? 1 : 0], dir = b[0] > a[0] ? 1 : -1, x = round(a[0] + (b[0] - a[0]) * u) + mx, y = round(a[1] + (b[1] - a[1]) * u) + my - 2 - (floor(u * 12) & 1); R(x - 2, y, 5, 2, '#1a0c10'); R(x + dir * 3, y + 1, 1, 1, '#1a0c10'); R(x + dir * 2, y - 1, 1, 1, '#3a161c'); R(x - dir * 3 - (dir > 0 ? 2 : 0), y + 1, 3, 1, '#4a2a30'); } }
    // crows: they perch and peck, hop between spots, and take off when lightning strikes
    { const fa = T.fleeAt == null ? T.t0 + TI.hill1 - 4.5 : T.fleeAt, fl2 = t - fa; for (let i = 0; i < 3; i++) { const A = T.spots[i * 2], Bq = T.spots[i * 2 + 1], Pd = 13 + i * 3.7, c = (t / Pd + i * 0.31) % 1, hop = c > 0.46 && c < 0.5 ? (c - 0.46) / 0.04 : c > 0.96 ? 1 - (c - 0.96) / 0.04 : c >= 0.5 ? 1 : 0, hopping = hop > 0 && hop < 1;
        let x = A[0] + (Bq[0] - A[0]) * hop, y = A[1] + (Bq[1] - A[1]) * hop - (hopping ? sin(hop * PI) * 14 : 0), fly = hopping, dir = Bq[0] > A[0] === c < 0.7 ? 1 : -1; const ox = x + (i % 2 ? 150 : -130), oy = -24 - DY;
        if (fl2 >= 0 && fl2 < 7) { if (fl2 > 1.8 && fl2 < 4.5) continue; const u = fl2 <= 1.8 ? ease(fl2 / 1.8) : 1 - ease((fl2 - 4.5) / 2.5); x += (ox - x) * u; y += (oy - y) * u * (2 - u); fly = u > 0.02; dir = (ox > x) === (fl2 <= 1.8) ? 1 : -1; }
        x = round(x) + mx; y = round(y) + my; const peck = !fly && sin(t * 1.9 + i * 2.2) > 0.55 && sin(t * 9 + i) > 0, fp = sin(t * 16 + i * 2) > 0;
        R(x - 2, y - 3, 5, 2, K); R(x - dir * 3 - (dir > 0 ? 1 : 0), y - (fly ? 3 : 2), 2, 1, K); if (peck) { R(x + dir * 3 - (dir < 0 ? 1 : 0), y - 2, 2, 2, K); R(x + dir * 5 - (dir < 0 ? 1 : 0), y - 1, 1, 1, '#6e6254'); } else { R(x + dir * 2 - (dir < 0 ? 1 : 0), y - 5, 2, 2, K); R(x + dir * 4 - (dir < 0 ? 1 : 0), y - 4, 1, 1, '#6e6254'); }
        if (fly) { R(x - 5, y - (fp ? 6 : 1), 4, 1, K); R(x + 2, y - (fp ? 6 : 1), 4, 1, K); R(x - 3, y - (fp ? 5 : 2), 2, 1, K); R(x + 2, y - (fp ? 5 : 2), 2, 1, K); } else { R(x - 1, y - 1, 1, 1, K); R(x + 1, y - 1, 1, 1, K); } } } }
  // ---- weather in depth, foreground ----
  const face = (x, y) => y > T.KY + my - 104 && y < T.KY + my - 70 && (abs(x - T.PX - mx) < 12 || abs(x - T.KX - mx) < 12), ne = round(40 + 24 * gustE);
  if (ti >= TI.fl0) { if (T.wdE == null) T.wdE = wd; for (let i = 0; i < ne; i++) { const e = T.emb[i], c = wd * e.s / 150 + e.p, u = c % 1; if (intro && floor(c) <= floor(T.wdE * e.s / 150 + e.p)) continue; const f = 0.7 + e.z * 0.35, x = e.x + DX + OX(f) + u * e.w * 3 + sin(t * 2 + e.p * 40) * 4, y = tMound(e.x) + DY - u * (120 + e.z * 40) + OY(f); if (u < 0.92 && !face(x, y) && !inDisc(x, y)) R(x, y, e.z === 2 && u < 0.5 ? 2 : 1, e.z === 2 && u < 0.4 ? 2 : 1, u < 0.3 ? '#ffe8b4' : u < 0.6 ? '#ffae5c' : '#d2302a'); } }
  if (!lit1) D(T.faK, 1.4, push * 4); front(() => D(T.fa, 1.4, push * 4));
  if (shown) { const tR = T.t0 + TI.b2; for (const r of T.rain) { const yy = r.y + t * r.v; if (intro && floor(yy / (H + 20)) <= floor((r.y + tR * r.v) / (H + 20))) continue; const y = yy % (H + 20) - 10, x = ((r.x + t * r.v * 0.22 - camx * (r.z ? 1.6 : 0.8)) % (W + 90) + W + 90) % (W + 90) - 45; if (inDisc(x, y) || inDisc(x, y + r.l) || face(x, y) || face(x, y + r.l)) continue; g.fillStyle = r.z ? 'rgba(230,60,60,0.55)' : 'rgba(190,36,48,0.38)'; g.fillRect(round(x), round(y), 1, r.l); if (r.z) g.fillRect(round(x) - 1, round(y) - r.l, 1, r.l); } }
  { const bx = T.fban[0] - M + DX + OX(1.4), by = H - T.fban[1] + OY(1.4, push * 4); if (lit1) tCape(bx, by, 26, 15, 5, 4, ['#07030a', '#12040a', '#22060e', '#360a14', '#4e0e1a', '#6e1422'], '#d2302a', '#22060e', 3.1, gust, bo, 13, 0.85); else tCape(bx, by, 26, 15, 5, 4, BK6, BK, BK, 3.1, gust, bo, 13, 0.85); }
  if (!lit1) g.drawImage(T.fbK, -M + OX(1.5), -V + OY(1.5, push * 3)); front(() => g.drawImage(T.fb, -M + OX(1.5), -V + OY(1.5, push * 3)));
  g.globalAlpha = 0.9 - 0.08 * fl; g.drawImage(T.vig, 0, 0); g.globalAlpha = 1;
  if (strobe > 0.02 && sr > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(120,90,110,${0.05 * strobe})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  tUI(ti, shx, shy, strobe);
}
/* logo, subtitle and the menu tablet, all in the pixel canvas */
function tUI(ti, shx, shy, strobe) {
  const T = TT, t = time, { FX, FY, PW, PH, LX, LY } = TM, lx = LX - T.lpad + shx, ly = LY - T.lpad + shy, hb = (t * 0.9) % 1, beat = exp(-hb * 9) + 0.6 * exp(-abs(hb - 0.22) * 14);
  const lg = clamp((ti - TI.logo0) / (TI.logo1 - TI.logo0), 0, 1), since = ti - TI.logo1, cut = max(0, (typeof FIN !== 'undefined' && FIN.cut) | 0); // rows a crop mode hides at the bottom
  if (cut !== TM.cut) { TM.cut = cut; TM.btn.forEach((b, i) => { b.style.top = (FY - cut + 4 + i * 14) / H * 100 + '%'; }); }
  if (ti > 0.4 && ti < TI.logo0 - 0.2) tHf('ENTER HOPPAR ÖVER', W - 8, H - 12 - cut, (ti * 1.2) % 1 < 0.75 ? '#6a565e' : '#4a3a42', 2);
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
    const sub = 'EN ED UNDER DEN RÖDA RINGEN', sw = tHfW(sub), sx = LX + 116 - (sw >> 1) + shx, sy = LY + 85 + shy, n = floor((ti - TI.sub) * 36); if (n > 0) { const w1 = tHf(sub.slice(0, n), sx, sy, '#e6b8ac'); if (n < sub.length) R(sx + w1 + 2, sy, 1, 7, '#ffe8b4'); const og = clamp((n - sub.length) / 10, 0, 1); if (og > 0) for (const s of [-1, 1]) { const x0 = s < 0 ? sx - 8 : sx + sw + 7; for (let i = 0; i < round(22 * og); i++) R(x0 + s * (4 + i), sy + 3, 1, 1, i < 10 ? '#d89a28' : i < 17 ? '#7a4e12' : '#3a2406'); R(x0 - 1, sy + 2, 3, 3, '#d89a28'); R(x0, sy + 1, 1, 5, '#d89a28'); R(x0, sy + 3, 1, 1, '#b01420'); } } }
  if (ti < TI.hill1 + 0.3 && T.lines) { const N = T.lines.length, a = 0.35, tot = T.lines.reduce((n, s) => n + s.length + 12, 0); let k = 0, at = a, span = 0; for (; k < N; k++) { span = (TI.hill1 + 0.2 - a) * (T.lines[k].length + 12) / tot; if (ti < at + span) break; at += span; } if (ti >= a && k < N) { const lf = ti - at, d = lf < 0.12 ? 2 - floor(lf / 0.06) : span - lf < 0.12 ? 2 - floor((span - lf) / 0.06) : 0, s = T.lines[k].toUpperCase(), w = tHfW(s);
      tHf(s, W >> 1, H - 18 - cut, '#e8d8c8', 1, clamp(d, 0, 3)); } }
  // the tablet rises once the logo has struck; its candles catch one after the other
  const mu = clamp((ti - TI.menu) / 0.6, 0, 1); if (mu <= 0) return; const yo = round((1 - ease(mu)) * 90), px = FX + shx, py = FY - cut + yo + shy; TM.y += (TM.sel - TM.y) * 0.3; if (abs(TM.sel - TM.y) < 0.01) TM.y = TM.sel;
  if (thdOn() && thdMenu(px, py, ti)) return;
  g.fillStyle = 'rgba(2,1,4,0.45)'; g.fillRect(px + 2, py + 3, PW, PH); g.drawImage(T.panel, px, py - 12);
  { const ry = py + 5 + round(TM.y * 14), pu = 0.5 + 0.5 * sin(t * 3.2); R(px + 5, ry, PW - 10, 13, '#4a0a14'); R(px + 5, ry, 76, 13, '#6e0e1a'); R(px + 5, ry, 40, 13, '#8a121c'); for (let y = 0; y < 13; y += 2) { R(px + 45 + (y & 2), ry + y, 2, 1, '#8a121c'); R(px + 81 + (y & 2), ry + y, 2, 1, '#6e0e1a'); }
    R(px + 5, ry, PW - 10, 1, '#d82c3a'); R(px + 5, ry + 12, PW - 10, 1, '#22040a'); R(px + 5, ry + 1, 30, 1, pu > 0.5 ? '#ff6a6a' : '#d82c3a'); tFlames(px + 8, ry + 11, px + 15, ry + 11, 4, 1.25, TFIRE.hot, 0.1, 2); }
  for (let i = 0; i < TM.items.length; i++) { const on = TM.sel === i, hv = TM.hover === i, y = py + 8 + i * 14, it = TM.items[i]; tHf(it[0], px + (on ? 21 : 13), y, on ? '#fff0d0' : hv ? '#e0d0c0' : '#9a8a8e'); const kw = tHfW(it[1]); R(px + PW - 13 - kw, y - 2, kw + 5, 11, on ? '#22040a' : '#0c0912'); R(px + PW - 13 - kw, y - 2, kw + 5, 1, on ? '#d89a28' : '#3a2c42'); R(px + PW - 13 - kw, y + 8, kw + 5, 1, on ? '#7a4e12' : '#1a1422'); tHf(it[1], px + PW - 10 - kw, y, on ? '#ffe690' : '#70606e'); }
  tCandle(px + 3, py - 7, 7, 0, ti >= TI.c1, clamp(1 - (ti - TI.c1) / 0.3, 0, 1)); tCandle(px + PW - 4, py - 5, 5, 2.1, ti >= TI.c2, clamp(1 - (ti - TI.c2) / 0.3, 0, 1));
  for (const [dx, T2, ph, ln] of [[30, 6.3, 0.2, 9], [PW - 36, 7.9, 0.7, 12]]) { const p = (t / T2 + ph) % 1, len = round(ln * (p < 0.6 ? ease(p / 0.6) : 1 - 0.6 * ease((p - 0.6) / 0.4))); R(px + dx, py + 1, 1, len, '#7a0a10'); R(px + dx, py + 1 + len, 1, 2, '#e0222a'); }
}

/* ====================== the title at display resolution (UIHD) ======================
   While the interface flag is on (js/select.js UIHD, F10), the 3D heroes exist and the window gives 2x or more, the title raises the canvas
   like play does and paints the same composition smooth, in 640x360 units: sky and corona, clouds, mountains with the pass, the city in two
   depths, the plain and the road, the mound of the fallen, and on it the game's own two 3D figures seen from behind (a pose with the yaw
   channel turned, rendered through drawHero on two dummy heroes). The opening's clock, sounds, lightning, bell and menu are the old ones:
   drawTitle hands over its frame values. At scale 1, with the flag off, or after any error here the old picture draws exactly as before. */
const THD = { n: 0, gn: 0, L: null, gen: null, ready: false, fig: [null, null], dh: [null, null], fc: 0, err: null, aa: 2, slow: 0, ms: 0, Z: 2, M: 28, V: 10, BX: 96, UP: 80, DN: 10, HX: [-10, -18], wins: [], props: [] };
/* the two back views: warrior (blade out to his right, point on the ground), paladin (hammer head resting on the ground to his left) */
const THP = [{ yaw: 1.8, sa: -1.2, sx: 10, sy: -2, sz: -2, sb: 0, grip: 1, hT: 0.25 }, { yaw: 2.0, sa: 4.4, sx: -12, sy: -4, sz: -2, shx: 12, shy: 0, shz: -10, shyaw: 1.2, hT: -0.2 }];
function thdN() { try { if (typeof UIHD === 'undefined' || !UIHD || !window.W3D || typeof W3D_API === 'undefined' || typeof P3D_API === 'undefined' || HIRES < 2 || THD.err) return 1; const k = typeof FIN !== 'undefined' && FIN ? FIN.k | 0 : 0; if (k < 2) return 1; let n = min(HIRES, k); while (n > 1 && k % n) n--; return n > 1 ? n : min(HIRES, k); } catch (e) { return 1; } }
{ const h0 = hiresWant; hiresWant = function () { const r = h0(); return r > 1 || state !== 'title' || HIRES_FORCE ? r : thdN(); }; }
function thdOn() { return state === 'title' && HIRES_NOW > 1 && typeof UIHD !== 'undefined' && !!UIHD && !!window.W3D && !THD.err && typeof uiText === 'function' && typeof W3D_API !== 'undefined' && typeof P3D_API !== 'undefined'; }
function thdFree() { THD.L = null; THD.fig = [null, null]; THD.ready = false; THD.gen = null; THD.n = 0; }
function thdLay(x0, y0, w, h, fn) { const n = THD.gn, c = mk(Math.ceil(w * n), Math.ceil(h * n)), x = c.getContext('2d'); x.setTransform(n, 0, 0, n, -x0 * n, -y0 * n); fn(x); return { c, x0, y0, w: c.width / n, h: c.height / n }; }
function thdPut(L, ox, oy, a) { const n = THD.n; if (a != null) main.globalAlpha = a; main.drawImage(L.c, round((L.x0 + ox) * n) / n, round((L.y0 + oy) * n) / n, L.w, L.h); if (a != null) main.globalAlpha = 1; }
/* the mound's top line: a long slope from the lower left up to a broad crest that runs out of the picture on the right */
function thdMnd(x) { const a = 206, b = 352, w = sin(x * 0.13) * 0.7 + sin(x * 0.041 + 1) * 1.1; if (x >= b) return 256 + w * min(1, (x - b) / 20); const u = clamp((x - a) / (b - a), 0, 1), e = u * u * (3 - 2 * u); return 256 + (1 - e) * 122 + sin(x * 0.21) * 1.3 * u * (1 - u) * 4; }
function thdCandle(x, base, hh, sd, lit, flare) { const c = main, t = time, f = sin(t * 13 + sd) * sin(t * 7.3 + sd * 2), top = base - hh;
  c.fillStyle = uiLG(c, x - 1.4, 0, x + 1.4, 0, [0, '#fffdf0', 0.45, '#cfc7ab', 1, '#6e6654']); c.fillRect(x - 1.4, top, 2.8, hh); c.fillStyle = '#e9e2c8'; c.fillRect(x - 1.9, top + 2, 0.7, 2.4); c.fillRect(x - 1.4, top - 0.4, 2.8, 0.8); c.fillStyle = '#1c1208'; c.fillRect(x - 0.2, top - 1.4, 0.4, 1.2);
  if (!lit) return; shdGlow(c, x, top - 3.5, 15, '255,150,70', 0.3 + 0.07 * f + 0.5 * flare); const hf = 5 + 0.9 * f + 2 * flare, lx = f * 0.5;
  c.beginPath(); c.moveTo(x + lx, top - 1.2 - hf); c.quadraticCurveTo(x + 1.9, top - 2.2, x, top - 0.9); c.quadraticCurveTo(x - 1.9, top - 2.2, x + lx, top - 1.2 - hf); c.fillStyle = uiLG(c, 0, top - 1 - hf, 0, top - 0.9, [0, '#ff7a2c', 0.45, '#ffc468', 1, '#fff6d8']); c.fill(); }
/* a torn cloth on a pole, live: the wave runs out along it with the wind */
function thdFlag(x, y, len, hh, ph, gust, wd, dark) { const c = main, N = 12, tp = [], bt = []; for (let j = 0; j <= N; j++) { const u = j / N, px = x + u * len * (0.7 + 0.25 * gust), py = y + sin(wd * 3.4 - u * 5.5 + ph) * 2.4 * u + u * u * len * (0.5 - 0.3 * gust); tp.push(px, py); bt.push(px - u * 1.5, py + hh * (1 - 0.3 * u) + sin(wd * 3.4 - u * 6.5 + ph + 1) * 1.2 * u); }
  c.beginPath(); c.moveTo(tp[0], tp[1]); for (let j = 1; j <= N; j++) c.lineTo(tp[j * 2], tp[j * 2 + 1]); { const ex = tp[N * 2], ey = tp[N * 2 + 1], bx = bt[N * 2], by = bt[N * 2 + 1]; c.lineTo(ex - 5, ey + (by - ey) * 0.3); c.lineTo(ex + 1, ey + (by - ey) * 0.52); c.lineTo(ex - 6, ey + (by - ey) * 0.74); c.lineTo(bx, by); } for (let j = N - 1; j >= 0; j--) c.lineTo(bt[j * 2], bt[j * 2 + 1]); c.closePath();
  if (dark) { c.fillStyle = '#020103'; c.fill(); return; } c.fillStyle = uiLG(c, x, y, x + len, y + hh, [0, '#4e0c16', 0.5, '#7c101c', 1, '#30060f']); c.fill();
  c.save(); c.clip(); c.lineWidth = 2.4; for (let j = 1; j < N; j += 2) { c.strokeStyle = j % 4 === 1 ? 'rgba(10,2,6,0.34)' : 'rgba(255,90,70,0.16)'; c.beginPath(); c.moveTo(tp[j * 2], tp[j * 2 + 1]); c.lineTo(bt[j * 2], bt[j * 2 + 1]); c.stroke(); } c.restore();
  c.strokeStyle = 'rgba(255,120,80,0.6)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(tp[0], tp[1]); for (let j = 1; j <= N; j++) c.lineTo(tp[j * 2], tp[j * 2 + 1]); c.stroke(); }
/* ---------- the baked layers, one per frame ---------- */
function* thdBuild() { const n = THD.gn, M = THD.M, V = THD.V, { DX, DY } = tDim(), EX = TT.EX + DX, EY = TT.EY + DY, ER = TT.ER, X0 = -M, X1 = W + M, FW = W + 2 * M, T2 = PI * 2, L = {}, HZ = 240; THD.wins = []; THD.L = null; THD.fig = [null, null];
  const tri = (c, x0, y0, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.closePath(); c.fill(); };
  L.sky = thdLay(X0, -V, FW, H + 2 * V, c => { const hz = (HZ + V) / (H + 2 * V); c.fillStyle = uiLG(c, 0, -V, 0, H + V, [0, '#05030a', hz * 0.45, '#120613', hz * 0.75, '#2c0a15', hz * 0.94, '#561218', hz, '#7a1e1a', min(1, hz + 0.02), '#2a0a10', 1, '#0a0408']); c.fillRect(X0, -V, FW, H + 2 * V);
    c.fillStyle = uiRG(c, EX, EY, ER * 0.9, 350, [0, 'rgba(255,96,44,0.5)', 0.12, 'rgba(214,40,28,0.3)', 0.4, 'rgba(130,16,28,0.14)', 1, 'rgba(60,6,20,0)']); c.fillRect(X0, -V, FW, HZ + V);
    c.fillStyle = '#ffd8c8'; for (let i = 0; i < 170; i++) { const x = X0 + hash(i, 1) * FW, y = -V + hash(i, 2) ** 1.5 * 190; if (hypot(x - EX, y - EY) < 105) continue; c.globalAlpha = 0.1 + 0.5 * hash(i, 3) ** 3; c.beginPath(); c.arc(x, y, 0.22 + 0.42 * hash(i, 4), 0, T2); c.fill(); } c.globalAlpha = 1; });
  yield;
  const rays = (sd, N, len, wd, a) => thdLay(-170, -170, 340, 340, c => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < N; i++) { const an = (i + hash(i, sd) * 0.8) / N * T2, l = len * (0.3 + 0.7 * hash(i, sd + 1) ** 2), w = wd * (0.5 + hash(i, sd + 2)), r0 = ER - 3, ca = cos(an), sa = sin(an), gr = c.createLinearGradient(ca * r0, sa * r0, ca * (ER + l), sa * (ER + l));
      gr.addColorStop(0, `rgba(255,220,160,${a})`); gr.addColorStop(0.22, `rgba(255,124,60,${a * 0.62})`); gr.addColorStop(1, 'rgba(200,30,20,0)'); c.fillStyle = gr; tri(c, ca * r0 - sa * w, sa * r0 + ca * w, ca * (ER + l), sa * (ER + l), ca * r0 + sa * w, sa * r0 - ca * w); } });
  L.r1 = rays(11, 70, 30, 3.0, 0.8); L.r2 = rays(23, 26, 118, 5.5, 0.3); yield;
  const cloud = (sd, y0, hh, cnt, colA, colB, wide) => thdLay(0, y0, 640, hh, c => { for (const [dy, col] of [[1.4, colB], [0, colA]]) { c.fillStyle = col; for (let i = 0; i < cnt; i++) { const cx = hash(i, sd) * 640, cy = y0 + hh * (0.25 + 0.5 * hash(i, sd + 1)), w = wide * (0.4 + hash(i, sd + 2)), th = hh * (0.06 + 0.1 * hash(i, sd + 3)), K = 9;
        for (const o of [-640, 0, 640]) for (let j = 0; j <= K; j++) { const u = j / K, r = th * sin(u * PI) ** 0.7 * (0.6 + 0.8 * hash(i * 13 + j, sd)) + 0.5; c.beginPath(); c.ellipse(cx + o + (u - 0.5) * w, cy + dy + (hash(i * 7 + j, sd + 5) - 0.5) * th * 0.8, w / K * 0.95, r, 0, 0, T2); c.fill(); } } } });
  L.c0 = cloud(3, 10, 110, 16, '#1a0912', '#48111b', 170); yield; L.c1 = cloud(11, -10, 96, 11, '#0f060d', '#5c141c', 240); yield; L.c2 = cloud(29, 96, 64, 7, '#22090f', '#8a2420', 200); yield;
  L.mt = thdLay(X0, 140, FW, 112, c => { for (const [sd, base, amp, c0, c1, px, rim] of [[3, 244, 74, '#3e1019', '#6c1c1c', 236, 0.26], [9, 247, 46, '#260a13', '#4c121a', 140, 0.4]]) { const pts = []; for (let x = X0; x <= X1; x += 2) { const r = 1 - abs(2 * fbm(x * 0.011 + sd, sd) - 1); pts.push(x, base - amp * (0.22 + 0.78 * r ** 1.4) * (1 - 0.82 * exp(-(((x - px) / 30) ** 2))) - (fbm(x * 0.09, sd + 7) - 0.5) * amp * 0.15); }
      c.beginPath(); c.moveTo(X0, 252); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineTo(X1, 252); c.closePath(); c.fillStyle = uiLG(c, 0, base - amp, 0, 248, [0, c0, 1, c1]); c.fill();
      c.save(); c.clip(); c.strokeStyle = `rgba(255,124,84,${rim})`; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i + 3 < pts.length; i += 2) if ((pts[i] < EX) === (pts[i + 3] > pts[i + 1])) { c.moveTo(pts[i], pts[i + 1]); c.lineTo(pts[i + 2], pts[i + 3]); } c.stroke();
      c.strokeStyle = 'rgba(8,2,8,0.22)'; c.lineWidth = 0.6; c.beginPath(); for (let i = 8; i + 3 < pts.length; i += 14) { const s = pts[i] < EX ? -1 : 1; c.moveTo(pts[i], pts[i + 1]); c.lineTo(pts[i] + s * (6 + hash(i, sd) * 9), pts[i + 1] + 14 + hash(i, sd + 1) * 16); } c.stroke(); c.restore(); } });
  yield;
  /* a building: body, then a spire, battlements or a gable; a thin lit edge on the side that faces the ring */
  const bld = (c, x, by, w, h, sp, kd, col, rim) => { c.fillStyle = col; c.fillRect(x - w / 2, by - h, w, h + 3);
    if (kd === 1) { for (let q = 0; q < 3; q++) c.fillRect(x - w / 2 + q * w * 0.4, by - h - w * 0.2, w * 0.2, w * 0.22); } else if (kd === 2) tri(c, x - w / 2 - w * 0.1, by - h, x, by - h - sp, x + w / 2 + w * 0.1, by - h);
    else { tri(c, x - w / 2, by - h, x, by - h - sp, x + w / 2, by - h); c.fillRect(x - w / 2 - 0.2, by - h - sp * 0.2, w * 0.16, sp * 0.2 + 0.3); c.fillRect(x + w / 2 - w * 0.16 + 0.2, by - h - sp * 0.2, w * 0.16, sp * 0.2 + 0.3); tri(c, x - w / 2 - 0.2, by - h - sp * 0.2, x - w / 2 + w * 0.08, by - h - sp * 0.36, x - w / 2 + w * 0.16, by - h - sp * 0.2); tri(c, x + w / 2 + 0.2, by - h - sp * 0.2, x + w / 2 - w * 0.08, by - h - sp * 0.36, x + w / 2 - w * 0.16, by - h - sp * 0.2); c.fillRect(x - 0.22, by - h - sp - 3, 0.44, 3.4); c.fillRect(x - 0.9, by - h - sp - 2, 1.8, 0.4); }
    if (rim) { const s = x < EX ? 1 : -1; c.fillStyle = rim; c.fillRect(s > 0 ? x + w / 2 - 0.5 : x - w / 2, by - h, 0.5, h); if (kd !== 1) { c.beginPath(); c.moveTo(x + s * w / 2, by - h); c.lineTo(x, by - h - sp); c.lineTo(x + s * (w / 2 - 0.9), by - h); c.closePath(); c.fill(); } } };
  const win = (x, y, w, h, f) => THD.wins.push([x, y, w, h, hash(x, y), f]);
  L.cf = thdLay(X0, 176, FW, 80, c => { const col = '#32101a'; for (let i = 0; i < 86; i++) { const x = X0 + (i + hash(i, 41) * 0.7) * FW / 86, r = hash(i, 42), tw = hash(i, 43) > 0.8; if (tw) bld(c, x, 248, 4 + r * 4, 16 + r * 22, 9 + hash(i, 44) * 12, hash(i, 45) > 0.75 ? 1 : 0, col); else bld(c, x, 248, 6 + r * 6, 5 + hash(i, 44) * 9, 3 + r * 4, 2, col); if (hash(i, 46) > 0.55) win(x - 1 + hash(i, 47) * 2, 248 - 3 - hash(i, 48) * (tw ? 16 : 4), 0.6, 1.2, 0.2); }
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = uiLG(c, 0, 200, 0, 250, [0, 'rgba(150,34,30,0)', 1, 'rgba(150,34,30,0.55)']); c.fillRect(X0, 176, FW, 80); });
  yield;
  L.cn = thdLay(X0, 122, FW, 136, c => { const col = '#13060c', rim = 'rgba(255,112,72,0.5)', by = 251;
    for (let i = 0; i < 46; i++) { const x = X0 + (i + hash(i, 51) * 0.8) * FW / 46, r = hash(i, 52); if (x > 300 && x < 396) continue; if (hash(i, 53) > 0.82) { const h = 26 + r * 30; bld(c, x, by, 6 + r * 5, h, 14 + hash(i, 54) * 18, hash(i, 55) > 0.7 ? 1 : 0, col, rim); win(x - 0.5, by - h + 4, 1, 2.4, 0.36); if (r > 0.4) win(x - 0.5, by - h * 0.5, 1, 2.2, 0.36); } else { const h = 7 + hash(i, 54) * 11; bld(c, x, by, 9 + r * 8, h, 4 + r * 6, 2, col, rim); if (hash(i, 56) > 0.4) win(x - 2 + hash(i, 57) * 3, by - 3 - hash(i, 58) * (h - 5), 0.9, 1.5, 0.36); } }
    /* the cathedral: nave, two west spires, and the great bell tower with its open belfry */
    c.fillStyle = col; c.fillRect(306, by - 30, 66, 33); tri(c, 304, by - 30, 339, by - 46, 374, by - 30); for (let q = 0; q < 6; q++) { c.fillRect(310 + q * 10, by - 36, 1.6, 8); tri(c, 309.4 + q * 10, by - 36, 310.8 + q * 10, by - 41, 312.2 + q * 10, by - 36); }
    bld(c, 314, by, 9, 50, 30, 0, col, rim); bld(c, 331, by, 9, 56, 34, 0, col, rim); bld(c, 372, by, 15, 76, 38, 0, col, rim); c.fillStyle = col; c.fillRect(363, by - 62, 18, 1.6); c.fillRect(363, by - 80, 18, 1.4);
    c.fillStyle = '#2a0a10'; for (const dx of [-3.4, 3.4]) { c.beginPath(); c.moveTo(372 + dx - 2, by - 63); c.lineTo(372 + dx - 2, by - 72); c.quadraticCurveTo(372 + dx, by - 77, 372 + dx + 2, by - 72); c.lineTo(372 + dx + 2, by - 63); c.closePath(); c.fill(); }
    THD.rose = [348, by - 26]; for (let q = 0; q < 5; q++) win(318 + q * 11 + (q > 2 ? 4 : 0), by - 20, 1.3, 7, 0.36); win(313.4, by - 40, 1.2, 4, 0.36); win(330.4, by - 44, 1.2, 4, 0.36);
    c.fillStyle = col; c.fillRect(X0, by - 5, FW, 8); for (let x = X0; x < X1; x += 5) c.fillRect(x, by - 7, 2.6, 2.2); c.fillRect(343, by - 12, 14, 12); tri(c, 342, by - 12, 350, by - 18, 358, by - 12); c.fillStyle = '#3a0e12'; c.beginPath(); c.moveTo(347, by + 1); c.lineTo(347, by - 5); c.quadraticCurveTo(350, by - 9, 353, by - 5); c.lineTo(353, by + 1); c.closePath(); c.fill();
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = uiLG(c, 0, 226, 0, 254, [0, 'rgba(120,24,26,0)', 1, 'rgba(120,24,26,0.4)']); c.fillRect(X0, 122, FW, 136); });
  yield;
  L.pl = thdLay(X0, HZ - 2, FW, H + V - HZ + 2, c => { c.fillStyle = uiLG(c, 0, HZ - 2, 0, H + V, [0, '#481216', 0.1, '#2a0b11', 0.4, '#16070c', 1, '#070307']); c.fillRect(X0, HZ - 2, FW, 140);
    c.fillStyle = uiRG(c, EX, HZ + 6, 0, 150, [0, 'rgba(255,90,40,0.3)', 0.4, 'rgba(200,40,30,0.12)', 1, 'rgba(120,10,20,0)']); c.save(); c.translate(0, HZ + 6); c.scale(1, 0.3); c.translate(0, -HZ - 6); c.fillRect(X0, HZ - 400, FW, 900); c.restore();
    c.strokeStyle = 'rgba(4,1,4,0.3)'; c.lineWidth = 0.6; c.beginPath(); for (let i = -14; i <= 14; i++) { c.moveTo(350 + i * 7, HZ + 3); c.lineTo(350 + i * 90, H + V); } c.stroke(); for (let j = 0; j < 9; j++) { const y = HZ + 3 + (j / 9) ** 2 * 120; c.fillStyle = `rgba(4,1,4,${0.1 + 0.02 * j})`; c.fillRect(X0, y, FW, 0.6 + j * 0.2); }
    /* the road from the gate, down and out of the picture to the left */
    c.beginPath(); c.moveTo(348, HZ + 9); c.bezierCurveTo(338, HZ + 30, 250, HZ + 44, 196, H + V); c.lineTo(96, H + V); c.bezierCurveTo(190, HZ + 50, 330, HZ + 30, 352, HZ + 9); c.closePath(); c.fillStyle = uiLG(c, 0, HZ + 9, 0, H, [0, 'rgba(190,70,50,0.5)', 0.3, 'rgba(120,36,34,0.3)', 1, 'rgba(60,16,20,0.22)']); c.fill();
    for (let i = 0; i < 16; i++) { const u = hash(i, 61) ** 1.3, y = HZ + 12 + u * 108, x = X0 + hash(i, 62) * FW, w = 5 + u * 26; if (x > 380 && y > 252) continue; c.fillStyle = `rgba(255,96,56,${0.1 + 0.14 * hash(i, 63)})`; c.beginPath(); c.ellipse(x, y, w, w * 0.11, 0, 0, T2); c.fill(); }
    /* dead trees, grave markers and a gibbet, small in the distance */
    c.strokeStyle = '#070308'; c.fillStyle = '#070308'; c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const u = hash(i, 71) ** 1.6, y = HZ + 8 + u * 60, x = X0 + hash(i, 72) * FW, s = 0.5 + u * 1.6; if (x > 372 && y > 250 || abs(x - 260) < 60 && y > HZ + 30) continue;
      if (hash(i, 73) > 0.45) { c.fillRect(x - 0.3 * s, y - 5 * s, 0.6 * s, 5 * s); c.fillRect(x - 1.5 * s, y - 3.8 * s, 3 * s, 0.6 * s); } else { c.lineWidth = 0.7 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y - 9 * s); c.moveTo(x + 0.5 * s, y - 5 * s); c.lineTo(x - 3 * s, y - 9 * s); c.moveTo(x + 0.8 * s, y - 7 * s); c.lineTo(x + 4 * s, y - 11 * s); c.moveTo(x - 1.6 * s, y - 7.4 * s); c.lineTo(x - 2 * s, y - 11 * s); c.stroke(); } }
    c.fillRect(203, HZ + 6, 1, 15); c.fillRect(203, HZ + 6, 8, 0.9); c.fillRect(209.6, HZ + 6, 0.4, 5); c.fillRect(208.8, HZ + 11, 2, 3.4); });
  yield;
  L.md = thdLay(X0, 226, FW, H + V - 226, c => { const top = () => { c.beginPath(); c.moveTo(X0, H + V + 4); for (let x = 200; x <= X1; x += 2) c.lineTo(x, thdMnd(x)); c.lineTo(X1, H + V + 4); c.closePath(); }; THD.props = [];
    /* what stands in the heap behind the crest line: blades, spears, a wheel; drawn first so the earth covers their feet */
    const steel = '#120a10', rim = 'rgba(255,132,90,0.62)'; c.lineCap = 'round';
    for (let i = 0; i < 30; i++) { const x = 300 + hash(i, 81) * 356, y = thdMnd(x) + 2, kd = hash(i, 82), ln = (hash(i, 83) - 0.5) * 0.7, hh = kd > 0.6 ? 20 + hash(i, 84) * 16 : 9 + hash(i, 84) * 9; if (x > 360 && x < 640 && hh > 11) continue; const tx = x + sin(ln) * hh, ty = y - cos(ln) * hh, s = tx < EX ? 1 : -1;
      c.strokeStyle = steel; c.lineWidth = kd > 0.6 ? 0.9 : 1.7; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke(); c.strokeStyle = rim; c.lineWidth = 0.35; c.beginPath(); c.moveTo(x + s * 0.5, y - 3); c.lineTo(tx + s * 0.4, ty); c.stroke();
      if (kd > 0.6) { c.fillStyle = steel; tri(c, tx - cos(ln) * 1.3, ty - sin(ln) * 1.3, tx + sin(ln) * 5, ty - cos(ln) * 5, tx + cos(ln) * 1.3, ty + sin(ln) * 1.3); } else { c.strokeStyle = steel; c.lineWidth = 1.2; c.beginPath(); c.moveTo(tx - cos(ln) * 3, ty - sin(ln) * 3); c.lineTo(tx + cos(ln) * 3, ty + sin(ln) * 3); c.moveTo(tx, ty); c.lineTo(tx + sin(ln) * 3.4, ty - cos(ln) * 3.4); c.stroke(); c.fillStyle = rim; c.fillRect(tx - 0.5, ty - 0.5, 1, 1); } }
    top(); c.fillStyle = uiLG(c, 0, 250, 0, H + V, [0, '#16070c', 0.18, '#0c0509', 1, '#040205']); c.fill(); c.save(); c.clip();
    for (let k = 1; k < 16; k++) { c.strokeStyle = `rgba(96,22,28,${0.34 - k * 0.016})`; c.lineWidth = 0.5 + k * 0.05; c.beginPath(); for (let x = 200; x <= X1; x += 3) { const y = thdMnd(x - k * 2.5) + k * (4 + k * 0.5) + sin(x * 0.07 + k * 1.7) * 1.6; x === 200 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    c.strokeStyle = 'rgba(214,48,34,0.2)'; c.lineWidth = 6; c.beginPath(); for (let x = 200; x <= X1; x += 2) x === 200 ? c.moveTo(x, thdMnd(x)) : c.lineTo(x, thdMnd(x)); c.stroke(); c.strokeStyle = 'rgba(255,120,72,0.7)'; c.lineWidth = 1.3; c.stroke();
    /* the fallen: skulls, bones, shields and helms in the face of the heap */
    for (let i = 0; i < 64; i++) { const x = 232 + hash(i, 91) * 430, d = 4 + hash(i, 92) ** 1.4 * 62, y = thdMnd(x) + d, k = hash(i, 93), sc = 0.8 + d / 60 + hash(i, 94) * 0.4, sh = 1 - d / 90; if (y > H + 4) continue;
      if (k < 0.42) { c.fillStyle = `rgba(${round(74 * sh + 20)},${round(56 * sh + 12)},${round(56 * sh + 14)},1)`; c.beginPath(); c.arc(x, y, 2.1 * sc, 0, T2); c.fill(); c.fillRect(x - 1.2 * sc, y + 1.2 * sc, 2.4 * sc, 1.5 * sc); c.fillStyle = `rgba(255,170,130,${0.5 * sh})`; c.beginPath(); c.arc(x, y, 2.1 * sc, PI * 1.15, PI * 1.85); c.arc(x, y + 0.5 * sc, 2.1 * sc, PI * 1.85, PI * 1.15, true); c.fill(); c.fillStyle = '#050206'; c.beginPath(); c.arc(x - 0.8 * sc, y + 0.2 * sc, 0.6 * sc, 0, T2); c.arc(x + 0.8 * sc, y + 0.2 * sc, 0.6 * sc, 0, T2); c.fill(); c.fillRect(x - 0.15 * sc, y + 1.3 * sc, 0.3 * sc, 1.3 * sc); }
      else if (k < 0.7) { const a = hash(i, 95) * PI, l = 3.5 * sc; c.strokeStyle = `rgba(${round(80 * sh + 20)},${round(60 * sh + 12)},${round(58 * sh + 14)},1)`; c.lineWidth = 0.8 * sc; c.beginPath(); c.moveTo(x - cos(a) * l, y - sin(a) * l * 0.5); c.lineTo(x + cos(a) * l, y + sin(a) * l * 0.5); c.stroke(); }
      else if (k < 0.86) { c.fillStyle = '#150b10'; c.beginPath(); c.ellipse(x, y, 3.6 * sc, 2.6 * sc, 0.3, PI, T2); c.fill(); c.strokeStyle = `rgba(255,128,84,${0.5 * sh})`; c.lineWidth = 0.4; c.beginPath(); c.ellipse(x, y, 3.6 * sc, 2.6 * sc, 0.3, PI * 1.1, PI * 1.9); c.stroke(); c.fillStyle = `rgba(214,150,50,${0.6 * sh})`; c.fillRect(x - 0.5, y - 1.8 * sc, 1, 1); }
      else { c.fillStyle = '#1a0f15'; c.beginPath(); c.arc(x, y, 2.4 * sc, PI, T2); c.fill(); c.fillRect(x - 2.4 * sc, y - 0.2, 4.8 * sc, 1.1 * sc); c.fillStyle = `rgba(255,128,84,${0.5 * sh})`; c.fillRect(x - 1.6 * sc, y - 2.3 * sc, 3.2 * sc, 0.35); } }
    /* blood runs in the gullies, catching the ring */
    for (let i = 0; i < 7; i++) { const x = 300 + hash(i, 101) * 330, y = thdMnd(x) + 14 + hash(i, 102) * 50; c.fillStyle = `rgba(200,30,36,${0.3 + 0.2 * hash(i, 103)})`; c.beginPath(); c.ellipse(x, y, 7 + hash(i, 104) * 12, 1.1 + hash(i, 105), -0.12, 0, T2); c.fill(); c.fillStyle = 'rgba(255,150,120,0.35)'; c.beginPath(); c.ellipse(x - 2, y - 0.3, 3, 0.35, -0.12, 0, T2); c.fill(); }
    c.fillStyle = uiLG(c, 0, 300, 0, H + V, [0, 'rgba(3,1,4,0)', 1, 'rgba(3,1,4,0.8)']); c.fillRect(X0, 300, FW, 80); c.restore();
    /* the two banner poles */
    for (const [x, hh, ln] of [[632, 62, 0.04], [300, 40, -0.1]]) { const y = thdMnd(x) + 3; c.strokeStyle = '#0a0409'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + ln * hh, y - hh); c.stroke(); c.strokeStyle = rim; c.lineWidth = 0.4; c.beginPath(); c.moveTo(x - 0.6, y - 4); c.lineTo(x + ln * hh - 0.6, y - hh); c.stroke(); c.fillStyle = '#b8562c'; c.beginPath(); c.arc(x + ln * hh, y - hh - 1, 1.3, 0, T2); c.fill(); THD.props.push([x + ln * hh + 0.6, y - hh + 1.5, hh]); } });
  yield;
  L.mk = thdLay(X0, 226, FW, H + V - 226, c => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(L.md.c, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#020103'; c.fillRect(0, 0, L.md.c.width, L.md.c.height); });
  L.hz = thdLay(0, 0, 8, 40, c => { c.fillStyle = uiLG(c, 0, 0, 0, 40, [0, 'rgba(160,36,30,0)', 0.55, 'rgba(160,36,30,0.5)', 1, 'rgba(120,20,26,0)']); c.fillRect(0, 0, 8, 40); });
  { const v = mk(320, 180), x = v.getContext('2d'); x.fillStyle = uiRG(x, 160, 84, 70, 215, [0, 'rgba(2,1,4,0)', 0.55, 'rgba(2,1,4,0.3)', 1, 'rgba(2,1,4,0.92)']); x.fillRect(0, 0, 320, 180); L.vig = v; }
  if (!TT.logo) tLogoBuild(); yield;
  THD.L = L; THD.n = n; }
function thdStep() { const D = THD; if (D.ready && D.n === HIRES_NOW && D.L) return true;
  try { if (!D.gen || D.gn !== HIRES_NOW) { D.ready = false; D.gn = HIRES_NOW; D.gen = thdBuild(); } if (D.gen.next().done) { D.ready = true; D.gen = null; return true; }
    main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; main.fillStyle = '#020103'; main.fillRect(0, 0, W, H); thdCandle(W / 2, H / 2 + 6, 10, 0, 1, 0); }
  catch (e) { D.err = e; D.gen = null; try { console.error('title HD build:', e); } catch (x) { } } return false; }
/* ---------- the two heroes from behind ---------- */
function thdDummy(cls) { const h = (typeof mkHero0 === 'function' ? mkHero0 : mkHero)(0); h.id = cls; h.slot = 0; h.km = { l: [], r: [], jump: [], drop: [] }; h.face = 1; h.x = h.hx = -9000 - cls * 900; h.y = GY; h.st = 'idle'; h.onG = true; try { h.pg = mkProg(); applyStats(h); } catch (e) { } return h; }
function thdSway(h, t, P, I) { const b = sin(time * 1.25 + (h.id ? 0 : 2.3)); P[I.cB] += 0.014 * b; P[I.ry] += 0.22 * b; P[I.hT] += 0.07 * sin(time * 0.37 + (h.id ? 0 : 1.7)); }
function thdFigRender(i, move, dark) { const D = THD, h = D.dh[i] || (D.dh[i] = thdDummy(i)), n = D.n, O = Math.ceil(D.Z * n - 0.01), bw = D.BX * 2 * O, bh = (D.UP + D.DN) * O, po = THP[i]; let F = D.fig[i];
  if (!F || F.c.width !== bw) { F = D.fig[i] = { c: mk(bw, bh), r: mk(bw, bh), k: null, O, fr: -99 }; F.x = F.c.getContext('2d'); F.rx = F.r.getContext('2d'); }
  const x = F.x, t0 = performance.now(), sv = [g, camX, H0, heroes], w0 = window.W3D_OUT, a0 = window.W3D_AA, pf = window.W3D_POSEFN, pk = window.P3D_PICK;
  h.x -= move; h.hx = h.x; h.st = 'idle'; h.face = 1; h.vx = h.vy = 0; h.y = GY; h.onG = true;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, bw, bh); x.imageSmoothingEnabled = false;
  try { g = x; camX = h.x - D.BX; H0 = h; heroes = [h]; x.setTransform(O, 0, 0, O, 0, (D.UP - GY) * O); window.W3D_OUT = O; window.W3D_AA = D.aa;
    if (i) { const C = P3D_API.clips; if (!C.title_back) C.title_back = { keys: [{ t: 0, pose: po }], fn: thdSway }; window.P3D_PICK = (hh, key) => hh === h ? 'title_back' : pk ? pk(hh, key) : null; }
    else window.W3D_POSEFN = (hh, P, I, m) => { if (pf) pf(hh, P, I, m); if (hh !== h) return; for (const q in po) P[I[q]] = po[q]; thdSway(hh, time, P, I); if (m) { m.sa = P[I.sa]; m.sb = P[I.sb]; m.sav = m.sbv = 0; } };
    drawHero(h, true); }
  finally { [g, camX, H0, heroes] = sv; window.W3D_OUT = w0; window.W3D_AA = a0; window.W3D_POSEFN = pf; window.P3D_PICK = pk; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
  /* they stand against the ring: the figure is sunk into shade and the ring's light runs along the edges that face it */
  const r = F.rx, sx = (i ? -0.4 : 0.4) * O, sy = 0.55 * O; r.globalCompositeOperation = 'copy'; r.drawImage(F.c, 0, 0); r.globalCompositeOperation = 'destination-out'; r.drawImage(F.c, sx, sy); r.globalCompositeOperation = 'source-in'; r.fillStyle = '#ff7a3c'; r.fillRect(0, 0, bw, bh);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = uiLG(x, 0, 0, 0, bh, [0, 'rgba(26,6,14,0.5)', 0.5, 'rgba(14,3,10,0.66)', 1, 'rgba(6,2,7,0.84)']); x.fillRect(0, 0, bw, bh); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.8; x.drawImage(F.r, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  if (dark) { if (!F.k) { F.k = mk(bw, bh); F.kx = F.k.getContext('2d'); } const k = F.kx; k.globalCompositeOperation = 'copy'; k.drawImage(F.c, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#020103'; k.fillRect(0, 0, bw, bh); F.kOk = 1; } else { F.k = null; F.kOk = 0; }
  F.fr = D.fc; const ms = performance.now() - t0; D.ms += (ms - D.ms) * 0.2; if (ms > (D.aa > 1 ? 50 : 30)) { if (++D.slow > 10 && D.aa > 1) { D.aa = 1; D.slow = 0; } } else if (D.slow > 0) D.slow--; }
function thdFigs(dt, wind, dark) { const D = THD; D.fc++; D.mv = (D.mv || 0) + wind * dt; for (let i = 0; i < 2; i++) { const F = D.fig[i]; if (!F || F.O !== Math.ceil(D.Z * D.n - 0.01)) { thdFigRender(i, 0, dark); return; } }
  const every = D.aa > 1 ? 4 : 2, i = floor(D.fc / every) & 1; if (D.fc % every === 0) { const F = D.fig[i]; F.acc = D.mv - (F.m0 || 0); F.m0 = D.mv; thdFigRender(i, F.acc, dark); } }
/* ---------- one frame ---------- */
function drawTitleHD(a) { const T = TT, D = THD, L = D.L, n = D.n, c = main, { t, ti, dt, strobe, bolt, gust, gustE, toll, shx, shy, camx, camy, rise, push, ign, sr, hr, ringF, fl, wd, intro } = a, M = D.M, V = D.V, { DX, DY } = tDim(), T2 = PI * 2;
  const ox = f => clamp(-camx * f + shx, -M, M), oy = (f, py) => clamp(-camy * f * 0.5 + (py || 0) - rise * 7 * f + shy, -V, V), EX = T.EX + DX + ox(0.06), EY = T.EY + DY + oy(0.06, -push * 3), ER = T.ER, inDisc = (x, y) => (x - EX) * (x - EX) + (y - EY) * (y - EY) < (ER + 2) * (ER + 2);
  const tl = (Ly, off, yy, al) => { c.globalAlpha = al; let x = -(((off % 640) + 640) % 640); for (; x < W; x += 640) c.drawImage(Ly.c, round(x * n) / n, round((Ly.y0 + yy) * n) / n, Ly.w, Ly.h); c.globalAlpha = 1; };
  const haze = (y, al) => { c.globalAlpha = al; c.drawImage(L.hz.c, -M, y, W + 2 * M, 40); c.globalAlpha = 1; };
  c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#020103'; c.fillRect(0, 0, W, H);
  // ---- far: sky, clouds, lightning, mountains, the city in two depths, the plain ----
  thdPut(L.sky, ox(0.06), oy(0.06, -push * 3)); tl(L.c0, t * 1.5 - camx * 0.1, oy(0.1, -push * 3), 0.8); tl(L.c1, t * 3.4 - camx * 0.16, oy(0.16, -push * 3), 0.92);
  if (strobe > 0.02) { c.fillStyle = `rgba(255,150,130,${0.16 * strobe})`; c.fillRect(0, 0, W, H); if (bolt && strobe > 0.25) { const P0 = bolt.pts, bx = ox(0.15); c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); c.moveTo(P0[0][0] + bx, P0[0][1]); for (let i = 1; i < P0.length; i++) c.lineTo(P0[i][0] + bx, P0[i][1]); c.strokeStyle = `rgba(255,110,90,${0.45 * strobe})`; c.lineWidth = 3.2; c.stroke(); c.strokeStyle = '#fff0e8'; c.lineWidth = 0.8; c.stroke(); shdGlow(c, P0[0][0] + bx, 12, 100, '255,130,120', 0.3 * strobe); } }
  thdPut(L.mt, ox(0.12), oy(0.12, -push * 2.5)); haze(214 + oy(0.16), 0.75 + 0.1 * sin(t * 0.3)); thdPut(L.cf, ox(0.2), oy(0.2, -push * 2)); haze(222 + oy(0.28), 0.7);
  const wins = f0 => { const wx = ox(f0), wy = oy(f0, f0 < 0.3 ? -push * 2 : -push * 1.5); for (const w of D.wins) if (w[5] === f0 && ti > TI.ring + 0.9 + w[4] * 0.3 && (toll > 0.3 || sin(t * 1.1 + w[4] * 7) > -0.72)) { const fk = sin(t * 8 + w[4] * 40); c.fillStyle = toll > 0.5 ? '#ffe8b4' : fk > 0.2 ? '#ffae5c' : '#f0702c'; c.fillRect(w[0] + wx, w[1] + wy, w[2], w[3]); if (f0 > 0.3) shdGlow(c, w[0] + wx + w[2] / 2, w[1] + wy + w[3] / 2, 3.4, '255,130,60', 0.3 + 0.1 * fk + 0.3 * toll); } };
  wins(0.2); thdPut(L.cn, ox(0.36), oy(0.36, -push * 1.5)); wins(0.36);
  { const rx = D.rose[0] + ox(0.36), ry = D.rose[1] + oy(0.36, -push * 1.5), pu = 0.6 + 0.4 * sin(t * 1.4) + toll; shdGlow(c, rx, ry, 9, '255,90,40', min(1, 0.35 * pu) * (ti > TI.ring + 1 ? 1 : 0)); if (ti > TI.ring + 1) { c.fillStyle = '#d2302a'; c.beginPath(); c.arc(rx, ry, 2.6, 0, T2); c.fill(); c.fillStyle = '#ffae5c'; c.beginPath(); c.arc(rx, ry, 1.5, 0, T2); c.fill(); c.strokeStyle = '#13060c'; c.lineWidth = 0.35; c.beginPath(); for (let q = 0; q < 4; q++) { c.moveTo(rx - cos(q * PI / 4) * 2.6, ry - sin(q * PI / 4) * 2.6); c.lineTo(rx + cos(q * PI / 4) * 2.6, ry + sin(q * PI / 4) * 2.6); } c.stroke(); } }
  // crows wheel round the bell tower; at the bell a flock bursts up
  { const cxr = 372 + ox(0.4), cyr = 150 + oy(0.4, -push * 1.5), bird = (x, y, s, fp) => { c.moveTo(x - 3 * s, y - fp * 2 * s); c.quadraticCurveTo(x - 1.2 * s, y - 1 * s - fp * s, x, y); c.quadraticCurveTo(x + 1.2 * s, y - 1 * s - fp * s, x + 3 * s, y - fp * 2 * s); }; c.strokeStyle = '#050207'; c.lineWidth = 0.75; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 9; i++) { const an = i * 2.4 + t * (0.3 + hash(i, 5) * 0.25) * (i % 2 ? 1 : -1), r = 14 + hash(i, 6) * 34; bird(cxr + cos(an) * r, cyr - 10 + hash(i, 7) * 30 + sin(an * 1.3) * 8 + sin(an) * r * 0.25, 0.7 + hash(i, 8) * 0.5, sin(t * 10 + i * 2)); }
    const bu = (t - T.burst) / 6; if (bu > 0 && bu < 1) for (let i = 0; i < 22; i++) { const an = -PI / 2 + (hash(i, 7) - 0.5) * 2.2 - 0.5, sp = 60 + hash(i, 8) * 110, y = cyr + 20 + sin(an) * sp * bu; if (y > -4) bird(cxr + (i % 2 ? 0 : -40) + cos(an) * sp * bu * (1.4 - bu * 0.4), y, 0.9, sin(t * 14 + i)); }
    for (let i = 0; i < 7; i++) { const u = (t * 0.011 + 0.3) % 1; bird(W * 0.66 - u * W * 0.9 + (i - 3) * 9 + ox(0.3), 76 + abs(i - 3) * 5 + sin(t * 0.4 + i) * 2 + u * 20, 0.6, sin(t * 7 + i * 1.7)); } c.stroke(); }
  thdPut(L.pl, ox(0.6), oy(0.6, push)); haze(232 + oy(0.5), 0.55 + 0.1 * sin(t * 0.23 + 1));
  if (strobe > 0.02) { c.globalCompositeOperation = 'lighter'; thdPut(L.cn, ox(0.36), oy(0.36, -push * 1.5), 0.5 * strobe); c.globalCompositeOperation = 'source-over'; }
  // the opening's darkness: total until the ring has closed, then the sky bleeds in from the ring outward; lightning tears it open
  if (sr < 1) { const r0 = sr * (470 + DX * 1.3), al = 1 - 0.85 * min(1, strobe * 1.4); c.fillStyle = uiRG(c, EX, EY, r0, r0 + 70, [0, 'rgba(2,1,4,0)', 0.5, `rgba(2,1,4,${0.6 * al})`, 1, `rgba(2,1,4,${al})`]); c.fillRect(0, 0, W, H); }
  // ---- the ring ----
  if (ti < TI.spark && ti > 0.12) { const u = ease(clamp((ti - 0.3) / (TI.spark - 0.3), 0, 1)), r = ER - 1, a0 = -2.2, sx = EX - cos(a0) * (1 - u) * (r * 2 + 3), sy = EY - sin(a0) * (1 - u) * (r * 2 + 3), q = u > 0.72;
    shdGlow(c, EX, EY, ER + 46, '255,150,70', 0.55 * (1 - u)); c.save(); c.beginPath(); c.arc(EX, EY, r, 0, T2); c.clip(); c.fillStyle = uiRG(c, EX, EY, 0, r, [0, q ? '#f0602c' : '#ffe8b4', 0.6, q ? '#d2302a' : '#ffae5c', 1, q ? '#821426' : '#f0602c']); c.fillRect(EX - r, EY - r, 2 * r, 2 * r); c.fillStyle = '#020103'; c.beginPath(); c.arc(sx, sy, r + 1, 0, T2); c.fill(); c.restore(); }
  if (ign > 0) { const k = ign * ign, sh = 0.88 + 0.12 * sin(t * 0.7), a0 = -2.2, pu = 0.7 + 0.3 * sin(t * 5);
    shdGlow(c, EX, EY, 170, '255,60,24', (0.34 + 0.1 * fl) * sr + 0.3 * ringF); shdGlow(c, EX, EY, ER + 34, '255,160,90', (0.34 + 0.12 * fl) * k + 0.4 * ringF);
    c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; for (const [Ly, sp, al] of [[L.r2, 0.012, 0.8 * sr], [L.r1, -0.021, k], [L.r1, 0.033, 0.55 * k]]) { c.save(); c.translate(EX, EY); c.rotate(t * sp + sp * 40); const s = 1 + 0.035 * sin(t * 0.9 + sp * 90); c.scale(s, s); c.globalAlpha = clamp(al * sh, 0, 1); c.drawImage(Ly.c, Ly.x0, Ly.y0, Ly.w, Ly.h); c.restore(); }
    c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false; c.globalAlpha = 1;
    c.fillStyle = '#020103'; c.beginPath(); c.arc(EX, EY, ER - 0.6, 0, T2); c.fill(); c.strokeStyle = 'rgba(130,14,24,0.4)'; c.lineWidth = 2.2; c.beginPath(); c.arc(EX, EY, ER - 2.4, 0, T2); c.stroke();
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,150,80,0.9)'; c.lineWidth = 1.3; c.beginPath(); c.arc(EX, EY, ER - 0.6, a0, a0 + ign * T2); c.stroke(); c.strokeStyle = '#fff2d6'; c.lineWidth = 0.45; c.stroke(); c.lineCap = 'butt';
    const ah = ign < 1 ? a0 + ign * T2 : a0 + 0.25 * sin((ti - TI.ring) * 0.17), hx = EX + cos(ah) * (ER - 0.6), hy = EY + sin(ah) * (ER - 0.6), ln = ign < 1 ? 7 : 8 + 10 * pu * sr;
    shdGlow(c, hx, hy, ign < 1 ? 11 : 10 + 4 * pu, '255,232,196', ign < 1 ? 0.9 : 0.6 + 0.25 * pu); c.fillStyle = 'rgba(255,236,206,0.8)'; c.beginPath(); c.moveTo(hx - ln, hy); c.lineTo(hx, hy - 0.5); c.lineTo(hx + ln, hy); c.lineTo(hx, hy + 0.5); c.closePath(); c.fill(); c.beginPath(); c.moveTo(hx, hy - ln * 0.6); c.lineTo(hx + 0.5, hy); c.lineTo(hx, hy + ln * 0.6); c.lineTo(hx - 0.5, hy); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(hx, hy, 1.1, 0, T2); c.fill();
    if (ign < 1) { const dur = TI.ring - TI.spark; for (let j = 0; j < 26; j++) { const b0 = j / 26, ag = (ign - b0) * dur; if (ag <= 0 || ag > 0.7) continue; const an = a0 + b0 * T2, sp = 26 + hash(j, 81) * 44, tx = -sin(an) * 14 * (hash(j, 82) - 0.2), ty = cos(an) * 14 * (hash(j, 82) - 0.2); c.fillStyle = ag < 0.2 ? '#ffffff' : ag < 0.45 ? '#ffae5c' : '#d2302a'; c.beginPath(); c.arc(EX + cos(an) * (ER + sp * ag) + tx * ag, EY + sin(an) * (ER + sp * ag) + ty * ag + ag * ag * 46, 0.55, 0, T2); c.fill(); } }
    if (ringF > 0) { const u = 1 - ringF; c.strokeStyle = `rgba(255,190,130,${ringF * 0.8})`; c.lineWidth = 1 + 3 * ringF; c.beginPath(); c.arc(EX, EY, ER + 4 + 60 * u, 0, T2); c.stroke(); } }
  if (sr > 0) tl(L.c2, t * 6 - camx * 0.24, oy(0.24, -push * 4), 0.6 * sr);
  // ---- near: the mound, banners and the two heroes: black shapes until the light reaches them ----
  const mx = ox(1), my = oy(1, push * 2), lit1 = hr >= 1, wind = clamp(gust * 0.8 + gustE * 0.5, 0, 1.6);
  if (!lit1 && L.mk) thdPut(L.mk, mx, my); else if (lit1 && L.mk && !intro) L.mk = null; if (hr > 0) thdPut(L.md, mx, my, lit1 ? 1 : hr);
  for (const [fx, fy, hh] of D.props) thdFlag(fx + mx, fy + my, hh * 0.62, hh * 0.3, fx, wind, wd, !lit1 && hr < 0.5);
  thdFigs(dt, 16 + 30 * wind, !lit1);
  c.imageSmoothingEnabled = abs(D.Z * n - Math.ceil(D.Z * n - 0.01)) > 0.01; for (const i of [1, 0]) { const F = D.fig[i]; if (!F) continue; const Z = D.Z, hx = (i ? T.PX : T.KX) + DX + D.HX[i] + mx, fy = T.KY + DY + my + 1.5, px = round((hx - D.BX * Z) * n) / n, py = round((fy - D.UP * Z) * n) / n, w = D.BX * 2 * Z, h = (D.UP + D.DN) * Z;
    if (!lit1 && F.k && F.kOk) { c.drawImage(F.k, px, py, w, h); if (hr > 0) { c.globalAlpha = hr; c.drawImage(F.c, px, py, w, h); c.globalAlpha = 1; } } else c.drawImage(F.c, px, py, w, h); } c.imageSmoothingEnabled = false;
  // ---- weather in depth ----
  if (hr > 0) for (let i = 0; i < 46; i++) { const sx0 = 380 + hash(i, 1) * 270, u = (t * (0.1 + 0.1 * hash(i, 2)) + hash(i, 3)) % 1, x = sx0 + mx + u * (16 + 50 * hash(i, 4)) * gust + sin(t * 2 + i) * 3 * u, y = thdMnd(sx0) + my - u * (100 + 70 * hash(i, 5)), al = sin(u * PI) * hr, r = 0.5 + 0.6 * hash(i, 6); if (inDisc(x, y)) continue; shdGlow(c, x, y, r * 3.2, '255,130,60', al * 0.5); c.globalAlpha = al; c.fillStyle = '#ffdca8'; c.beginPath(); c.arc(x, y, r * 0.5, 0, T2); c.fill(); } c.globalAlpha = 1;
  if (sr > 0.3) { c.fillStyle = 'rgba(206,160,160,0.36)'; c.beginPath(); for (let i = 0; i < 60; i++) { const z = hash(i, 14), x = ((hash(i, 11) * 720 + wd * (10 + 22 * z) + sin(t * 0.9 + i) * 6 - camx * (0.5 + z)) % 720 + 720) % 720 - 40, y = (hash(i, 12) * 400 + t * (7 + 12 * z)) % 390 - 15; if (inDisc(x, y)) continue; c.moveTo(x, y); c.arc(x, y, 0.35 + 0.55 * z, 0, T2); } c.fill(); }
  if (ti >= TI.b2) { c.strokeStyle = 'rgba(236,84,74,0.24)'; c.lineWidth = 0.45; c.beginPath(); for (let i = 0; i < 90; i++) { const v = 250 + 190 * hash(i, 21), ln = 6 + 9 * hash(i, 22), x = ((hash(i, 23) * 780 + t * v * 0.22 - camx * 1.2) % 780 + 780) % 780 - 70, y = (hash(i, 24) * 420 + t * v) % 410 - 25; if (inDisc(x, y) || inDisc(x + ln * 0.22, y + ln)) continue; c.moveTo(x, y); c.lineTo(x + ln * 0.22, y + ln); } c.stroke(); }
  c.imageSmoothingEnabled = true; c.globalAlpha = 0.92 - 0.06 * fl; c.drawImage(L.vig, 0, 0, W, H); c.globalAlpha = 1; c.imageSmoothingEnabled = false;
  if (strobe > 0.02 && sr > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(120,90,110,${0.05 * strobe})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
  tUI(ti, round(shx), round(shy), strobe); }
/* the menu tablet in the select screen's panel language, key caps from the kit */
function thdMenu(px, py, ti) { try { const c = main, t = time, { PW, PH } = TM, T2 = PI * 2;
    uiRR(c, px + 1.5, py + 2.5, PW, PH, 3); c.fillStyle = 'rgba(2,1,4,0.5)'; c.fill(); uiRR(c, px, py, PW, PH, 3); c.fillStyle = uiLG(c, 0, py, 0, py + PH, [0, '#1d1524', 1, '#0b080f']); c.fill(); c.strokeStyle = '#6a5470'; c.lineWidth = 0.8; c.stroke();
    uiRR(c, px + 2, py + 2, PW - 4, PH - 4, 1.8); c.strokeStyle = 'rgba(216,154,40,0.42)'; c.lineWidth = 0.4; c.stroke(); for (const [dx, dy] of [[0, 0], [PW, 0], [0, PH], [PW, PH]]) uiDia(c, px + dx + (dx ? -2 : 2), py + dy + (dy ? -2 : 2), 1.5, '#d89a28');
    { const ry = py + 5 + TM.y * 14, x0 = px + 4, w = PW - 8; c.save(); uiRR(c, x0, ry, w, 13, 1.6); c.clip(); c.fillStyle = uiLG(c, x0, 0, x0 + w, 0, [0, '#a4161f', 0.45, '#6c0e1a', 1, '#3a0a14']); c.fillRect(x0, ry, w, 13); c.fillStyle = 'rgba(255,128,104,0.85)'; c.fillRect(x0, ry, w, 0.5); c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(x0, ry + 12.4, w, 0.6); c.restore(); shdGlow(c, px + 11, ry + 6.5, 6.5, '255,150,60', 0.55 + 0.2 * sin(t * 5)); uiDia(c, px + 11, ry + 6.5, 2.3, '#ffd27a'); uiDia(c, px + 11, ry + 6.5, 1, '#fff6dc'); }
    for (let i = 0; i < TM.items.length; i++) { const on = TM.sel === i, hv = TM.hover === i, y = py + 5 + i * 14, it = TM.items[i]; uiText(c, it[0], px + (on ? 19 : 11), y + 9.3, 7.3, on ? '#fff0d0' : hv ? '#e0d0c0' : '#a4949a', { b: 1, tr: 0.09 }); const kw = max(11, uiW(c, it[1], 5.8, { b: 1 }) + 6); c.globalAlpha = on ? 1 : 0.7; uiKey(c, px + PW - 8 - kw, y + 1.6, kw, 9.8, it[1], 5.8); c.globalAlpha = 1; }
    /* the red ring on the top edge, a candle on each shoulder */
    { const ex = px + PW / 2, ey = py; shdGlow(c, ex, ey, 10, '255,90,40', 0.5 + 0.15 * sin(t * 2)); c.fillStyle = '#050308'; c.beginPath(); c.arc(ex, ey, 4.4, 0, T2); c.fill(); c.strokeStyle = '#6a5470'; c.lineWidth = 0.6; c.stroke(); c.strokeStyle = '#ff9a58'; c.lineWidth = 0.8; c.beginPath(); c.arc(ex, ey, 2.9, 0, T2); c.stroke(); }
    thdCandle(px + 5, py, 8, 0, ti >= TI.c1, clamp(1 - (ti - TI.c1) / 0.3, 0, 1)); thdCandle(px + PW - 5, py, 6, 2.1, ti >= TI.c2, clamp(1 - (ti - TI.c2) / 0.3, 0, 1)); }
  catch (e) { if (!THD.err) { THD.err = e; try { console.error('title HD menu:', e); } catch (x) { } } } return true; }
function tmEat(e) { try { if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation(); if (typeof e.preventDefault === 'function') e.preventDefault(); } catch (x) { } }

/* ---------- menu wiring: DOM buttons in #start are the click targets, the keyboard is read in the capture phase ---------- */
function tmSel(i) { if (TM.sel !== i) { TM.sel = i; try { sfx.ui(); } catch (e) { } } }
function tmHelp(v) { try { sfx.ui(); } catch (e) { } } // replaced by js/settings.js, which opens the key-binding panel
function tmBusy() { return state !== 'title' || (typeof charUI !== 'undefined' && charUI) || (typeof SET !== 'undefined' && SET.open) || (typeof NET !== 'undefined' && NET.open); }
function tmIntro() { return !(TT.ready || THD.ready) || TT.t0 == null || time - TT.t0 < TI.menu + 0.3; }
const TMK = /^(Enter|NumpadEnter|Space|Digit2|KeyK|KeyO)$/;
function tmNet() { try { if (typeof netView === 'function') { netView('menu'); if (typeof NUI !== 'undefined') NUI.kb = true; } } catch (e) { } }
function tmAct(c) { if (c === 'KeyK') { TM.sel = 2; return tmHelp(true); } if (c === 'KeyO') { TM.sel = 3; return tmNet(); } TM.sel = c === 'Digit2' ? 1 : 0; try { audio(); } catch (e) { } twoP = c === 'Digit2'; advance(); }
function tmSkip() { if (TT.t0 == null) TT.skipQ = 1; if (TT.t0 != null && time - TT.t0 < TI.end) TT.t0 = time - TI.end; try { audio(); } catch (e) { } }
function tmPick(i) { if (tmBusy()) return; if (tmIntro()) return tmSkip(); TM.sel = i; if (i === 2) return tmHelp(true); if (i === 3) return tmNet(); twoP = i === 1; advance(); }
{ const st = document.createElement('style'); st.textContent = '#start.tm{top:0;left:0;right:0;bottom:0;animation:none;font-size:1.6rem;letter-spacing:0;line-height:1;pointer-events:none;text-shadow:none}' +
    '#start.tm button{position:absolute;margin:0;padding:0;border:0;background:none;color:transparent;font:inherit;cursor:pointer;pointer-events:auto;outline:none;overflow:hidden;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '#sub.tm,#keys.tm{opacity:0;pointer-events:none;font-size:1rem;max-width:none}';
  document.head.appendChild(st);
  const S = $('start'), sub = $('sub'), keys = $('keys'); if (sub) sub.classList.add('tm'); if (keys) keys.classList.add('tm');
  if (S) { S.classList.add('tm'); S.innerHTML = ''; S.setAttribute('role', 'menu');
    TM.items.forEach((it, i) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = it[0]; b.setAttribute('role', 'menuitem'); const s = b.style; s.left = (TM.FX + 3) / W * 100 + '%'; s.top = (TM.FY + 4 + i * 14) / H * 100 + '%'; s.width = (TM.PW - 6) / W * 100 + '%'; s.height = 14.4 / H * 100 + '%';
      TM.btn.push(b);
      b.addEventListener('pointerenter', () => { TM.hover = i; if (!tmBusy()) tmSel(i); }); b.addEventListener('pointerleave', () => { if (TM.hover === i) TM.hover = -1; });
      b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); tmPick(i); }); S.appendChild(b); }); }
  addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); if (r.width) { TT.mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); TT.my = clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1); } });
  addEventListener('keydown', e => { if (tmBusy()) return; const c = e.code; if (TT.t0 == null) { if (!(e.repeat || e.ctrlKey || e.metaKey || e.altKey || c === 'Tab' || /^F\d/.test(c))) { TT.skipQ = 1; TT.actQ = TMK.test(c) ? c : null; tmEat(e); } return; }
    if (tmIntro()) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || c === 'Tab' || /^F\d/.test(c)) return; tmSkip(); // a menu key skips the opening and acts at once; any other key only skips
      if (!/^(Enter|NumpadEnter|Space|Digit2|KeyK|KeyO)$/.test(c)) { tmEat(e); return; } }
    if (c === 'ArrowUp' || c === 'KeyW') return tmSel((TM.sel + 3) % 4); if (c === 'ArrowDown' || c === 'KeyS') return tmSel((TM.sel + 1) % 4); if (e.repeat) return;
    if (c === 'KeyK') { TM.sel = 2; tmEat(e); return tmHelp(true); } if (c === 'Digit2') { TM.sel = 1; return; } // game.js starts two players on Digit2 itself
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (TM.sel >= 2) { tmEat(e); return TM.sel === 2 ? tmHelp(true) : tmNet(); }
      // game.js handles a plain Enter as "one player"; every other case is started here, after which its own advance() is a no-op in the select state
      if (TM.sel === 1 || c !== 'Enter') { try { audio(); } catch (er) { } twoP = TM.sel === 1; advance(); } } }, true);
  addEventListener('pointerdown', e => { if (tmBusy() || e.target !== cv) return; if (tmIntro()) { tmSkip(); e.stopPropagation(); return; } if (TM.sel >= 2) { e.stopPropagation(); return TM.sel === 2 ? tmHelp(true) : tmNet(); } twoP = TM.sel === 1; }, true); }
{ const baseRender = render; render = function () { if (state === 'title') drawTitle(); else { if (THD.L && state === 'play') thdFree(); baseRender(); } }; }
