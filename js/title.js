/* Askfall title screen: an original composition. A knight stands on a mound of the fallen with a planted
   greatsword under the red eclipse. Layers drift in parallax; clouds, corona flames, lightning, cape, banners,
   crows, chains, embers, blood rain and the dripping gothic logo are all animated. */
const TT = { sky: null, city: null, hill: null, cloud: null, logo: null, drips: [], crows: [], emb: [], rainT: [], wins: [], bolt: null, boltT: 3, EX: 388, EY: 86, ER: 52, KX: 300, KY: 196 };
const ceil2 = v => max(1, Math.ceil(v));
const tMound = x => { const d = (x - TT.KX) / 100; return TT.KY + d * d * 60 + (hash(floor(x / 3), 77) - 0.5) * 5 * min(1, abs(d) * 3); };
function buildTitle() {
  const { EX, EY, ER, KX } = TT, SW = W + 16;
  TT.sky = paint(SW, H, (x0, y) => { const x = x0 - 8, d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return 0.01;
    return clamp(0.06 + 0.3 * (y / 214) ** 2 + (fbm(x * 0.011 + 2, y * 0.05) - 0.5) * 0.2 * (0.4 + y / 200) + exp(-(d - ER) / 4) * 0.95 + exp(-(d - ER) / 26) * 0.55 * (0.75 + 0.25 * sin(a * 11 + sin(a * 3) * 2) + 0.18 * sin(a * 27)) + exp(-(d - ER) / 95) * 0.3, 0, 1); }, RED);
  TT.cloud = paint(512, 150, (x, y) => { const v = fbm(x * 0.016, y * 0.045) * 0.55 + fbm((512 - x) * 0.016, y * 0.045 + 3) * 0.55 * (x / 512) + fbm(x * 0.016 + 8, y * 0.045) * 0.55 * (1 - x / 512) + fbm(x * 0.05, y * 0.12) * 0.2 - 0.62; if (v * (1 - (y / 150) ** 2) < 0.02) return -1; return clamp(0.1 + v * 1.6 + (y / 150) * 0.22, 0, 0.5); }, RED);
  // two skyline layers: hazy far city, darker near cathedral with a bell tower
  const mkSky = (seed, n, hmin, hmax, base) => { const h = new Float32Array(SW).fill(H); for (let k = 0; k < n; k++) { const cx = hash(k, seed) * SW, tw = 4 + hash(k, seed + 1) * 12, th = hmin + hash(k, seed + 2) * (hmax - hmin), roof = 8 + hash(k, seed + 3) * 26; for (let x = floor(cx - tw); x <= cx + tw; x++) if (x >= 0 && x < SW) { const q = abs(x - cx) / tw; h[x] = min(h[x], base - th - (1 - q) * roof * (q < 0.22 ? 2.2 : 1)); if (q > 0.8 && hash(k, seed + 4) < 0.5) h[x] = min(h[x], base - th - 6); } } for (let x = 0; x < SW; x++) h[x] = min(h[x], base - 12 + fbm(x * 0.03, seed) * 14); return h; };
  const f1 = mkSky(301, 26, 30, 90, 214), f2 = mkSky(401, 12, 26, 70, 226);
  for (let x = 96; x < 136; x++) { const q = abs(x - 116) / 20; f2[x] = min(f2[x], 226 - 118 - (q < 0.5 ? (0.5 - q) * 70 : 0) + (q > 0.8 ? 8 : 0)); }
  for (let x = 60; x < 172; x++) f2[x] = min(f2[x], 226 - 52 - max(0, 14 - abs(x - 116) * 0.25));
  TT.city = paint(SW, H, (x, y) => { if (y >= f2[x]) { const e = y - f2[x]; return clamp(0.1 + (y - 120) / 520 + (e < 2 ? 0.2 : 0) + ((x % 7 === 0) ? -0.03 : 0) + (hash(x, y) - 0.5) * 0.04, 0.05, 0.3); } if (y >= f1[x]) return clamp(0.24 + (y - 110) / 300 + (y - f1[x] < 2 ? 0.14 : 0) + (hash(x, y) - 0.5) * 0.04, 0.2, 0.46); return -1; }, RED);
  { const c = TT.city.getContext('2d'); c.fillStyle = '#040206'; for (let y = 0; y < 16; y++) { const hw = y < 6 ? round(sqrt(36 - (6 - y) ** 2)) : 6; c.fillRect(116 - hw, 132 + y, hw * 2, 1); } // belfry opening
    for (let k = 0; k < 70; k++) { const x = floor(hash(k, 311) * SW), top = hash(k, 314) < 0.5 ? f2[x] : f1[x]; if (top < 196) TT.wins.push([x, top + 6 + floor(hash(k, 312) * 26), hash(k, 313) * 6]); } }
  TT.hill = mk(SW, H); { const c = TT.hill.getContext('2d'), F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x) + 8, round(y), w, h); };
    for (let x = -8; x < W + 8; x++) { const m = tMound(x); if (m > H) continue; F(x, m, 1, H - m, '#07030a'); F(x, m, 1, 1, '#b83226'); F(x, m + 1, 1, 2, '#4f101e'); }
    for (let k = 0; k < 70; k++) { const x = KX + (hash(k, 321) - 0.5) * 250, y = tMound(x) + 3 + hash(k, 322) * 44; if (y > H - 4) continue; const lit = hash(k, 323) < 0.4; F(x, y, 5, 4, lit ? '#6c1622' : '#380c19'); F(x + 1, y - 1, 3, 1, lit ? '#b83226' : '#6c1622'); F(x + 1, y + 1, 1, 2, '#040206'); F(x + 3, y + 1, 1, 2, '#040206'); F(x + 1, y + 4, 3, 1, '#260914'); if (k % 3 === 0) for (let i = 0; i < 5; i++) F(x + 8 + i * 2, y - (i % 2), 1, 5, '#4f101e'); if (k % 4 === 1) { c.strokeStyle = '#380c19'; line(c, x + 8, y + 4, x + 22, y + 1 + (k % 3), '#380c19', 2); } }
    for (let k = 0; k < 12; k++) { const x = KX + (hash(k, 331) - 0.5) * 230, y = tMound(x), lean = (hash(k, 332) - 0.5) * 14, len = 16 + hash(k, 333) * 30; if (abs(x - KX) < 34) continue; line(c, x + 8, y + 3, x + 8 + lean, y - len, '#07030a', 2); line(c, x + 9, y + 3, x + 9 + lean, y - len, '#8e1e24', 1); if (k % 2) line(c, x + 8 + lean - 5, y - len + 7, x + 8 + lean + 6, y - len + 6, '#07030a', 2); else { F(x + lean - 1, y - len - 5, 3, 6, '#260914'); F(x + lean, y - len - 5, 1, 6, '#b83226'); } }
    for (let x = -8; x < W + 8; x++) { const hh = 3 + floor(fbm(x * 0.09, 3) * 9) + (hash(x, 9) < 0.08 ? 7 : 0); F(x, H - hh, 1, hh, '#030104'); } }
  // gothic logo rendered from a blackletter face, thresholded to hard pixels, then shaded and outlined
  { const tmp = mk(300, 96), tc = tmp.getContext('2d'); tc.font = "62px 'Old English Text MT','Blackadder ITC','Palatino Linotype',Georgia,serif"; tc.textBaseline = 'alphabetic'; tc.fillStyle = '#fff'; const word = 'Askfall', tw = min(288, ceil2(tc.measureText(word).width)); tc.fillText(word, 6, 66, 288);
    const lw = tw + 12, lh = 92, src = tc.getImageData(0, 0, lw, lh).data, M = (x, y) => x >= 0 && y >= 0 && x < lw && y < lh && src[(y * lw + x) * 4 + 3] > 105;
    TT.logo = mk(lw, lh); const lc = TT.logo.getContext('2d'), im = lc.createImageData(lw, lh), d = im.data, ramp = ['#ffb098', '#ff5a44', '#f02a2c', '#d8161e', '#bc0e18', '#a00a14', '#840810', '#68060c', '#4a0408'].map(hex); let y0 = lh, y1 = 0;
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) if (M(x, y)) { y0 = min(y0, y); y1 = max(y1, y); }
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const i = (y * lw + x) * 4; let c = null;
      if (M(x, y)) { const u = clamp((y - y0) / (y1 - y0 + 1), 0, 0.999), k = floor(u * 9 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.9); c = ramp[clamp(k, 0, 8)]; if (!M(x, y - 1)) c = [255, 214, 190]; else if (!M(x - 1, y)) c = ramp[max(0, clamp(k, 0, 8) - 2)]; else if (!M(x + 1, y) || !M(x, y + 1)) c = [48, 2, 8]; }
      else { let near = false; for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) if (M(x + dx, y + dy)) { near = true; break; } if (near) c = [12, 2, 6]; }
      if (c) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; } }
    lc.putImageData(im, 0, 0);
    for (let x = 2; x < lw - 2; x++) { let yb = -1; for (let y = lh - 1; y > 0; y--) if (M(x, y)) { yb = y; break; } if (yb > y1 - 20 && hash(x, 51) < 0.2) TT.drips.push({ x: 18 + x, y: 14 + yb + 1, len: 3 + hash(x, 52) * 17, ph: hash(x, 53) * 6, drop: -1 }); } }
  for (let i = 0; i < 8; i++) TT.crows.push({ a: hash(i, 341) * 6.28, r: 70 + hash(i, 342) * 100, s: 0.1 + hash(i, 343) * 0.16, y: 36 + hash(i, 344) * 80, p: hash(i, 345) * 6 });
  for (let i = 0; i < 90; i++) TT.emb.push({ x: random() * W, y: random() * H, s: 8 + random() * 26, p: random() * 6 });
  for (let i = 0; i < 50; i++) TT.rainT.push({ x: random() * (W + 80), y: random() * H, v: 210 + random() * 120, l: 4 + floor(random() * 5) });
}
function drawTitle() {
  if (!TT.sky) buildTitle();
  const { KY } = TT, t = time, sway = sin(t * 0.22) * 4, fl = 0.5 + 0.3 * sin(t * 0.9) + 0.12 * sin(t * 5.3), EX = TT.EX - sway * 0.3, EY = TT.EY, ER = TT.ER, KX = TT.KX - round(sway);
  // lightning far over the city
  TT.boltT -= 1 / 60; if (TT.boltT <= 0) { TT.boltT = 3 + random() * 5; let x = 30 + random() * 230, y = 0; const pts = [[x, y]]; while (y < 150) { y += 6 + random() * 12; x += (random() - 0.5) * 26; pts.push([x, y]); if (random() < 0.25) pts.push([x + (random() - 0.5) * 40, y + 14], [x, y]); } TT.bolt = { pts, life: 0.4 }; if (typeof noise === 'function') noise(1.4, 80, 0.35); }
  const bl = TT.bolt && TT.bolt.life > 0 ? (TT.bolt.life -= 1 / 60, TT.bolt.life / 0.4) : 0, strobe = bl > 0 ? (floor(t * 30) % 2 ? bl : bl * 0.4) : 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(TT.sky, round(-8 - sway * 0.3), 0);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + t * 0.05 + sin(i * 2.3) * 0.2, wd = 0.03 + 0.03 * hash(i, 5), len = 140 + 90 * hash(i, 6) + 24 * sin(t * 0.7 + i); g.fillStyle = `rgba(255,70,30,${0.035 + 0.03 * fl})`; g.beginPath(); g.moveTo(EX + cos(a - wd) * ER, EY + sin(a - wd) * ER); g.lineTo(EX + cos(a + wd) * ER, EY + sin(a + wd) * ER); g.lineTo(EX + cos(a + wd * 2.4) * len, EY + sin(a + wd * 2.4) * len); g.lineTo(EX + cos(a - wd * 2.4) * len, EY + sin(a - wd * 2.4) * len); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.75; tile(TT.cloud, t * 5 + sway, -6); g.globalAlpha = 0.5; tile(TT.cloud, -t * 9 + 200 + sway * 1.5, 30); g.globalAlpha = 1;
  if (bl > 0) { g.fillStyle = `rgba(255,140,120,${0.22 * strobe})`; g.fillRect(0, 0, W, H); const P0 = TT.bolt.pts; for (let i = 0; i + 1 < P0.length; i++) { line(g, P0[i][0] + 1, P0[i][1], P0[i + 1][0] + 1, P0[i + 1][1], '#ff6a5a', 2); line(g, P0[i][0], P0[i][1], P0[i + 1][0], P0[i + 1][1], '#fff0e8', 1); } glow(P0[0][0], 30, 120, 'rgba(255,120,110,0.9)', 0.4 * strobe); }
  glow(EX, EY, 160, 'rgba(255,50,20,0.7)', 0.22 + 0.1 * fl); glow(EX, EY, ER + 24, 'rgba(255,170,90,0.9)', 0.16 + 0.1 * fl);
  // corona flames licking around the black disc
  for (let i = 0; i < 64; i++) { const a = i / 64 * PI * 2, l = 3 + 5 * (sin(t * 2.3 + i * 1.7) * 0.5 + 0.5) + 6 * max(0, sin(t * 0.8 + i * 0.37)) ** 3, ca = cos(a + sin(t + i) * 0.04), sa = sin(a + sin(t + i) * 0.04); line(g, EX + ca * (ER - 1), EY + sa * (ER - 1), EX + ca * (ER + l), EY + sa * (ER + l), i % 3 ? '#ffae5c' : '#ffe6ae', 2); line(g, EX + ca * (ER + l), EY + sa * (ER + l), EX + ca * (ER + l * 1.7), EY + sa * (ER + l * 1.7), '#e2602a', 1); }
  g.fillStyle = '#040206'; g.beginPath(); g.arc(EX, EY, ER - 1, 0, PI * 2); g.fill();
  { const a = -0.6 + sin(t * 0.2) * 0.25, fx = EX + cos(a) * (ER - 1), fy = EY + sin(a) * (ER - 1), pu = 0.7 + 0.3 * sin(t * 6); glow(fx, fy, 14, 'rgba(255,245,210,0.95)', pu); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,220,180,${0.5 * pu})`; g.fillRect(round(fx - 26), round(fy), 52, 1); g.fillRect(round(fx), round(fy - 18), 1, 36); g.globalCompositeOperation = 'source-over'; }
  for (const c of TT.crows) { const a = c.a + t * c.s, x = EX + cos(a) * c.r * 1.5 - 40, y = c.y + sin(a * 1.3) * 16, fp = sin(t * 11 + c.p), dd = cos(a) > 0 ? -1 : 1; R(x, y, 3, 2, '#040206'); R(x + dd * 3, y, 1, 1, '#040206'); R(x - 3, y - (fp > 0 ? 2 : -1), 3, 1, '#040206'); R(x + 3, y - (fp > 0 ? 2 : -1), 3, 1, '#040206'); if (fp > 0.6) { R(x - 5, y - 3, 2, 1, '#040206'); R(x + 6, y - 3, 2, 1, '#040206'); } }
  // city with flickering windows and a swinging bell
  { const cx0 = round(-8 - sway * 0.6); g.drawImage(TT.city, cx0, 0); if (bl > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3 * strobe; g.drawImage(TT.city, cx0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const w of TT.wins) if (sin(t * 1.3 + w[2] * 7) > -0.7) R(cx0 + w[0], w[1], 1, 2, sin(t * 9 + w[2]) > 0.2 ? '#ffae5c' : '#e2602a');
    const bs = sin(t * 1.5) * 4; R(cx0 + 116 + bs - 3, 138, 7, 6, '#260914'); R(cx0 + 116 + bs - 4, 144, 9, 2, '#380c19'); R(cx0 + 116 + bs * 1.6, 146, 1, 3, '#b83226'); glow(cx0 + 116, 140, 22, 'rgba(255,90,40,0.9)', 0.25 + 0.15 * abs(sin(t * 1.5))); }
  g.globalAlpha = 0.5; if (typeof fog !== 'undefined' && fog) tile(fog, t * 6 + sway * 2, 168); g.globalAlpha = 1;
  g.drawImage(TT.hill, -8 - round(sway), 0);
  for (const [bx0, lean, hh, ph] of [[-150, -5, 40, 0], [80, 6, 40, 2], [118, 3, 30, 4]]) { const bx = KX + bx0, by = tMound(TT.KX + bx0); line(g, bx, by + 2, bx + lean, by - hh, '#07030a', 2); for (let i = 0; i < 24; i++) { const wv = sin(t * 3.2 - i * 0.42 + ph), x = bx + lean - 1 - i, y = by - hh + 2 + round(wv * (i / 24) * 4 + i * 0.25), len = 16 - (i > 16 ? (i - 16) * 2 : 0) - (i % 5 === 3 ? 4 : 0); if (len > 0) { R(x, y, 1, len, wv > 0.3 ? '#a81824' : wv > -0.4 ? '#6c1622' : '#3c0c18'); R(x, y, 1, 1, '#e03a40'); } } }
  // the paladin: stands a step below the knight, hammer grounded, kite shield on the arm, pale cape and a thin halo
  { const X = KX - 92, Y = round(tMound(TT.KX - 92)) + 1, br = sin(t * 1.3 + 1.4) * 1.2, K = '#2a2636', K2 = '#4c4860', K3 = '#7a7690', K4 = '#b4b0cc', RIM = '#ffd89a', HOT = '#fff4d0', GOLD = '#c8963c', gust = 0.6 + 0.4 * sin(t * 0.55 + 0.8);
    const P = (pts, col, dy = 0) => { let y0 = 1e9, y1 = -1e9; for (const q of pts) { y0 = min(y0, q[1]); y1 = max(y1, q[1]); } for (let y = floor(y0); y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b2 = pts[(i + 1) % pts.length]; if ((a[1] <= y && b2[1] > y) || (b2[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b2[1] - a[1]) * (b2[0] - a[0])); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) R(X + round(xs[i]), Y + y + round(dy), max(1, round(xs[i + 1]) - round(xs[i])), 1, col); } };
    const E = (x0, y0, x1, y1, col, dy = 0, w = 1) => line(g, X + x0, Y + y0 + dy, X + x1, Y + y1 + dy, col, w);
    glow(X, Y - 44, 46, 'rgba(255,215,130,0.8)', 0.16 + 0.06 * sin(t * 2.2));
    for (let j = 0; j < 62; j++) { const u = j / 62, wv = sin(t * 3.0 - j * 0.19 + 1) * u * 7 * gust + sin(t * 5.1 - j * 0.4) * u * 2, top = -70 + u * u * 22 + wv + br * (1 - u), bot = -5 - (u ** 1.4) * 36 + wv * 1.5 + sin(t * 4 - j * 0.33) * 3 * u - ((j * 7) % 5 === 0 ? 4 * u + 2 : 0) - (j > 54 ? (j - 54) * 2.5 : 0), x = X - 8 - j; if (bot - top < 2) continue;
      for (let y = top; y < bot; y += 3) { const fold = sin(j * 0.35 - (y - top) * 0.11 - t * 3); R(x, Y + y, 1, ceil2(min(3, bot - y)), fold > 0.55 ? '#e8dcc0' : fold > 0 ? '#b8a888' : fold > -0.6 ? '#86745e' : '#54443a'); }
      R(x, Y + top, 1, 1, HOT); R(x, Y + bot - 2, 1, 1, GOLD); R(x, Y + bot - 1, 1, 1, '#3a2c24'); }
    P([[-9, -38], [-2, -38], [-3, -20], [-4, 0], [-12, 0], [-11, -20]], K); P([[-13, -3], [-3, -3], [-1, 0], [-14, 0]], K2);
    P([[-2, -38], [8, -38], [9, -20], [8, 0], [1, 0], [0, -20]], K2); P([[1, -4], [9, -4], [14, 0], [0, 0]], K3); E(9, -37, 10, -20, RIM); E(10, -20, 9, -4, RIM); P([[0, -24], [9, -25], [10, -18], [0, -17]], K3); E(10, -25, 11, -18, HOT);
    P([[-3, -46], [5, -46], [6, -14], [1, -9], [-4, -14]], '#d8ccb0', br * 0.3); P([[-1, -46], [1, -46], [1, -12], [-1, -12]], GOLD, br * 0.3); P([[-11, -46], [9, -46], [12, -34], [-13, -34]], K2, br * 0.3); E(9, -46, 12, -34, RIM, br * 0.3); P([[-11, -48], [9, -48], [9, -44], [-11, -44]], GOLD, br * 0.4);
    P([[-12, -72], [8, -74], [12, -61], [9, -46], [-10, -46], [-13, -59]], K2, br); P([[-1, -70], [8, -72], [11, -61], [8, -50], [0, -50]], K3, br); E(8, -74, 12, -61, HOT, br); E(12, -61, 9, -46, RIM, br); E(1, -64, 9, -65, K4, br); E(1, -57, 10, -58, K, br);
    // crowned helm
    P([[-5, -89], [4, -91], [8, -86], [9, -80], [6, -75], [-4, -75], [-7, -82]], K2, br); P([[1, -89], [7, -86], [8, -80], [5, -76], [0, -76]], K3, br); E(4, -91, 8, -86, HOT, br); E(8, -86, 9, -80, RIM, br); R(X + 3, Y - 84 + round(br), 6, 2, '#1a1206'); R(X + 4, Y - 84 + round(br), 4, 1, '#ffe08a'); P([[-3, -75], [5, -75], [4, -72], [-4, -72]], K, br);
    for (let i = -5; i <= 6; i += 3) { R(X + i, Y - 94 + round(br) - (i === 1 ? 2 : 0), 2, 4 + (i === 1 ? 2 : 0), GOLD); R(X + i, Y - 94 + round(br) - (i === 1 ? 2 : 0), 1, 1, HOT); } R(X - 5, Y - 91 + round(br), 13, 2, GOLD);
    { const hy = Y - 101 + round(br + sin(t * 2) * 1), pu = 0.6 + 0.4 * sin(t * 2.6); g.globalAlpha = pu; for (let i = 0; i < 24; i++) { const a2 = i / 24 * PI * 2 + t * 0.8; R(X + 1 + cos(a2) * 10, hy + sin(a2) * 3, 1, 1, i % 2 ? HOT : '#ffe08a'); } g.globalAlpha = 1; glow(X + 1, hy, 16, 'rgba(255,225,150,0.9)', 0.35 * pu); }
    // warhammer grounded in front
    const hx = 22; E(12, -58, hx, -8, '#5a4028', 0, 3); E(13, -58, hx + 1, -8, '#8a6a3a', 0, 1); P([[hx - 9, -14], [hx + 10, -14], [hx + 12, -9], [hx + 10, 0], [hx - 9, 0], [hx - 11, -6]], K3); P([[hx - 9, -14], [hx + 10, -14], [hx + 11, -11], [hx - 10, -11]], K4); P([[hx + 6, -14], [hx + 10, -14], [hx + 12, -9], [hx + 10, 0], [hx + 6, 0]], '#d8d4ec'); R(X + hx - 10, Y - 15, 21, 1, GOLD); R(X + hx - 10, Y - 1, 21, 1, GOLD); R(X + hx - 1, Y - 12, 3, 10, GOLD); R(X + hx - 4, Y - 8, 9, 2, GOLD); E(hx + 12, -10, hx + 10, 0, HOT);
    glow(X + hx, Y - 8, 20, 'rgba(255,215,130,0.9)', 0.3 + 0.15 * sin(t * 3.1));
    // kite shield on the near arm
    P([[-8, -66], [6, -67], [9, -52], [6, -36], [-1, -27], [-8, -37], [-11, -52]], K3, br * 0.5); P([[-6, -64], [5, -65], [7, -52], [5, -38], [-1, -30], [-7, -38], [-9, -52]], '#c8c4dc', br * 0.5); P([[-2, -62], [1, -62], [1, -34], [-2, -34]], GOLD, br * 0.5); P([[-7, -54], [6, -54], [6, -50], [-7, -50]], GOLD, br * 0.5); E(-8, -66, 6, -67, HOT, br * 0.5); E(6, -67, 9, -52, RIM, br * 0.5); E(9, -52, 6, -36, RIM, br * 0.5); E(-11, -52, -8, -37, K, br * 0.5); R(X - 2, Y - 54 + round(br * 0.5), 3, 4, HOT);
    E(4, -68, 12, -60, K2, br * 0.6, 5); E(12, -60, 14, -56, K3, 0, 4); P([[10, -61], [16, -61], [16, -54], [10, -54]], K4);
    P([[-11, -74], [-6, -80], [4, -80], [8, -75], [7, -68], [-10, -68]], K3, br); P([[-4, -79], [4, -80], [8, -75], [7, -71], [-2, -73]], K4, br); E(-6, -80, 4, -80, HOT, br); E(4, -80, 8, -75, RIM, br); R(X - 2, Y - 75 + round(br), 3, 3, GOLD); }
  // the knight: side view facing the eclipse, both hands on the pommel of a planted greatsword
  { const X = KX, Y = KY, br = sin(t * 1.3) * 1.2, K = '#140a12', K2 = '#26121c', K3 = '#3a1a24', RIM = '#ff7a3a', HOT = '#ffc898', gust = 0.6 + 0.4 * sin(t * 0.55);
    const P = (pts, col, dy = 0) => { let y0 = 1e9, y1 = -1e9; for (const q of pts) { y0 = min(y0, q[1]); y1 = max(y1, q[1]); } for (let y = floor(y0); y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b2 = pts[(i + 1) % pts.length]; if ((a[1] <= y && b2[1] > y) || (b2[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b2[1] - a[1]) * (b2[0] - a[0])); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) R(X + round(xs[i]), Y + y + round(dy), max(1, round(xs[i + 1]) - round(xs[i])), 1, col); } };
    const E = (x0, y0, x1, y1, col, dy = 0, w = 1) => line(g, X + x0, Y + y0 + dy, X + x1, Y + y1 + dy, col, w);
    // cape: hangs behind the legs near the body and lifts into the wind further out
    for (let j = 0; j < 86; j++) { const u = j / 86, wv = sin(t * 3.1 - j * 0.17) * u * 9 * gust + sin(t * 5.3 - j * 0.4) * u * 2, top = -78 + u * u * 26 + wv + br * (1 - u), bot = -6 - (u ** 1.4) * 44 + wv * 1.5 + sin(t * 4.1 - j * 0.33) * 3 * u - ((j * 7) % 5 === 0 ? 4 * u + 2 : 0) - (j > 76 ? (j - 76) * 2.5 : 0), x = X - 9 - j; if (bot - top < 2) continue;
      for (let y = top; y < bot; y += 3) { const fold = sin(j * 0.33 - (y - top) * 0.11 - t * 3.1), seg = min(3, bot - y); R(x, Y + y, 1, ceil2(seg), fold > 0.55 ? '#a81824' : fold > 0 ? '#7a1020' : fold > -0.6 ? '#4e0a14' : '#2c060c'); }
      R(x, Y + top, 1, 1, '#e03a40'); R(x, Y + bot - 1, 1, 1, '#1c0408'); }
    // legs, boots
    P([[-10, -42], [-2, -42], [-3, -22], [-5, 0], [-14, 0], [-12, -22]], K); P([[-14, -3], [-4, -3], [-1, 0], [-15, 0]], K2);
    P([[-2, -42], [9, -42], [10, -22], [9, 0], [1, 0], [0, -22]], K2); P([[1, -4], [10, -4], [16, 0], [0, 0]], K3); E(10, -41, 11, -22, RIM); E(11, -22, 10, -4, RIM); E(10, -4, 16, -1, RIM); P([[0, -26], [10, -27], [11, -20], [0, -19]], K3); E(11, -27, 12, -20, HOT);
    // tassets and belt
    P([[-12, -50], [10, -50], [13, -36], [-14, -36]], K2, br * 0.3); E(10, -50, 13, -36, RIM, br * 0.3); P([[-12, -52], [10, -52], [10, -48], [-12, -48]], '#4a3420', br * 0.4); R(X + 2, Y - 52 + round(br * 0.4), 4, 4, '#c8963c');
    // torso with plate lines
    P([[-13, -78], [8, -80], [13, -66], [10, -50], [-11, -50], [-14, -64]], K, br); P([[-2, -76], [8, -78], [12, -66], [9, -54], [0, -54]], K2, br); E(8, -80, 13, -66, RIM, br); E(13, -66, 10, -50, RIM, br); E(1, -70, 10, -71, K3, br); E(1, -62, 11, -63, K3, br);
    // helm with crest and visor
    P([[-5, -96], [4, -98], [9, -93], [10, -86], [7, -81], [-4, -81], [-8, -88]], K, br); P([[2, -96], [8, -93], [9, -86], [6, -82], [1, -82]], K2, br); E(4, -98, 9, -93, HOT, br); E(9, -93, 10, -86, RIM, br); E(10, -86, 7, -81, RIM, br);
    R(X + 4, Y - 90 + round(br), 6, 2, '#0a0206'); R(X + 5, Y - 90 + round(br), 4, 1, '#ff8a4a'); P([[-3, -81], [6, -81], [5, -77], [-4, -77]], K, br);
    for (let i = 0; i < 22; i++) { const w2 = sin(t * 6.2 - i * 0.45) * (0.6 + i * 0.16) + i * i * 0.035; R(X + 1 - i, Y - 100 + round(br + w2), 2, max(1, 4 - (i >> 3)), i % 3 === 0 ? '#e03a40' : i % 3 === 1 ? '#a81824' : '#6a0c16'); }
    // sword planted in front
    const sx = 25; R(X + sx - 1, Y - 72, 3, 4, '#c8963c'); R(X + sx - 2, Y - 74, 5, 3, '#e8c060'); R(X + sx - 1, Y - 68, 3, 9, '#3a2416'); R(X + sx, Y - 68, 1, 9, '#6a4428');
    P([[sx - 12, -60], [sx + 13, -60], [sx + 15, -57], [sx + 13, -55], [sx - 12, -55], [sx - 14, -57]], '#4a4860'); E(sx - 12, -60, sx + 13, -60, '#c8d0e8'); R(X + sx - 2, Y - 61, 5, 7, '#6a6880'); R(X + sx - 14, Y - 59, 2, 4, '#c8963c'); R(X + sx + 13, Y - 59, 2, 4, '#c8963c');
    P([[sx - 5, -55], [sx + 6, -55], [sx + 5, 2], [sx + 1, 8], [sx - 4, 2]], '#3a4058'); P([[sx - 5, -55], [sx - 2, -55], [sx - 2, 3], [sx - 4, 2]], '#8a92ac'); P([[sx + 3, -55], [sx + 6, -55], [sx + 5, 2], [sx + 3, 4]], '#1e2234'); R(X + sx, Y - 54, 1, 50, '#161828'); E(sx + 6, -55, sx + 5, 2, HOT);
    for (let i = 0; i < 6; i++) R(X + sx, Y - 48 + i * 8, 1, 3, sin(t * 2.6 - i * 0.7) > 0.2 ? '#ff8a4a' : '#8e1e24');
    for (let i = 0; i < 5; i++) { const dl = (t * (9 + i * 2) + i * 17) % 56; R(X + sx - 4 + i * 2, Y - 52 + dl, 1, 4, '#d0141e'); } R(X + sx - 6, Y + 1, 13, 2, '#980a14');
    // arms reaching to the pommel, gauntlets
    E(-2, -74, 9, -64, K, br * 0.6, 6); E(9, -64, sx - 4, -69, K, 0, 5); E(4, -74, 14, -66, K2, br * 0.6, 5); E(14, -66, sx - 3, -71, K2, 0, 4); E(6, -76, 16, -68, RIM, br * 0.6); P([[sx - 6, -74], [sx + 2, -75], [sx + 3, -67], [sx - 5, -66]], K3); E(sx - 6, -75, sx + 2, -76, HOT);
    // pauldron over the shoulder
    P([[-12, -80], [-6, -87], [4, -87], [9, -81], [8, -73], [-11, -73]], K2, br); P([[-4, -86], [4, -87], [9, -81], [8, -76], [-2, -79]], K3, br); E(-6, -87, 4, -87, HOT, br); E(4, -87, 9, -81, RIM, br); E(-11, -73, 8, -73, '#0a0206', br); R(X - 2, Y - 80 + round(br), 3, 3, '#c8963c');
    glow(X + 7, Y - 89 + br, 10, 'rgba(255,110,50,0.9)', 0.5 + 0.2 * sin(t * 3)); glow(X + sx, Y - 30, 26, 'rgba(255,60,30,0.8)', 0.18 + 0.08 * sin(t * 2.6)); }
  // embers rising from the blade, mist, ash, blood rain
  for (let i = 0; i < 10; i++) { const u = (t * 0.5 + i * 0.1) % 1; R(KX + 25 + sin(t * 2 + i * 2.1) * (3 + u * 10), KY - u * 80, 1, 1 + (i % 2), u < 0.5 ? '#ffae5c' : '#b83226'); }
  if (typeof fog !== 'undefined' && fog) { g.globalAlpha = 0.5; tile(fog, t * 9, 196); g.globalAlpha = 0.4; tile(fog, -t * 14 + 200, 214); g.globalAlpha = 1; }
  for (const e of TT.emb) { const x = (e.x + sin(t * 0.8 + e.p) * 14 + t * 4) % W, y = H - ((e.y + t * e.s) % H); R(x, y, e.s > 28 ? 2 : 1, 1, e.s > 18 ? '#ffae5c' : '#b83226'); }
  g.fillStyle = 'rgba(210,40,50,0.4)'; for (const r of TT.rainT) { const y = (r.y + t * r.v) % (H + 20) - 10, x = ((r.x - t * r.v * 0.2) % (W + 80) + W + 80) % (W + 80) - 40; g.fillRect(round(x), round(y), 1, r.l); }
  // hanging chains with gibbet cages in the top corners
  for (const [cx1, len, ph] of [[26, 50, 0], [458, 34, 1.7]]) { const sw = sin(t * 0.9 + ph) * 5; let px = cx1, py = 0; for (let y = 0; y < len; y += 3) { px = cx1 + sw * (y / len) ** 1.4; py = y; R(px, y, 1, 2, (y / 3 | 0) % 2 ? '#260914' : '#040206'); } R(px - 5, py + 2, 11, 2, '#040206'); for (let i = -5; i <= 5; i += 2) R(px + i, py + 4, 1, 16, '#040206'); R(px - 5, py + 20, 11, 2, '#040206'); R(px - 2, py + 9, 4, 4, '#260914'); R(px - 1, py + 13, 2, 6, '#260914'); }
  // logo: heartbeat glow, light sweep, running drips
  const beat = max(0, sin(t * 2.2)) ** 6, lx = 18, ly = 14;
  glow(lx + TT.logo.width / 2, ly + 46, 180, 'rgba(200,20,30,0.8)', 0.22 + 0.18 * beat + 0.2 * strobe); g.drawImage(TT.logo, lx, ly);
  { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3; g.drawImage(TT.logo, lx, ly); const sx = lx + ((t * 70) % (TT.logo.width + 260)) - 60; g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.restore(); g.save(); g.beginPath(); g.moveTo(sx, ly); g.lineTo(sx + 14, ly); g.lineTo(sx - 16, ly + 92); g.lineTo(sx - 30, ly + 92); g.clip(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; g.drawImage(TT.logo, lx, ly); g.restore(); }
  for (const d of TT.drips) { const len = round(d.len * (0.5 + 0.5 * sin(t * 0.5 + d.ph) ** 2)); R(d.x, d.y, 1, len, '#980a14'); R(d.x, d.y + len, 1, 2, '#ff4a3a'); R(d.x - 1, d.y + len + 1, 3, 1, '#d0141e'); if (d.drop < 0 && random() < 0.005) d.drop = 0; if (d.drop >= 0) { d.drop += 1.6 + d.drop * 0.06; R(d.x, d.y + len + 2 + d.drop, 1, 2, '#e8202a'); if (d.y + len + d.drop > H) d.drop = -1; } }
  g.globalAlpha = 0.7 + 0.3 * beat; g.drawImage(vig, 0, 0); g.globalAlpha = 1;
}
{ const baseRender = render; render = function () { if (state === 'title') drawTitle(); else baseRender(); }; }
