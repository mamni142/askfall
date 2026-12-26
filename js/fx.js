/* Askfall: the finish over the whole picture. Everything in this file is drawn on the game's own 480x270 pixel grid:
   a light map of stepped, dithered light shapes multiplied over the scene (act-coloured shadow, full colour near the
   sources, contact shadows under everyone), stepped glows, a stepped vignette, a short two-step flash and a pixel-true
   hit kick. Nothing is blurred, nothing is drawn at the screen's resolution and no colour channels are split.
   All of it is local decoration: it reads the game state and never writes to it. */
const FIN = { sp: new Map(), cols: new Map(), lm: null, lx: null, acts: {}, fl: { v: 0, prev: 0, p: 0, t0: -9 }, kick: {}, n: 0, hi: null, hx: null, whole: true, errs: 0 };
const FINBAY = BAYER.map(v => (v + 0.5) / 16);
/* per act: sh = what the unlit picture is multiplied by (the shadow hue), lit = the same at full light, grade = the overlay tint */
const FINACT = {
  moor: { air: [64, 112, 106], floor: '#060a0b', wet: 1, sh: [160, 188, 194], lit: [255, 252, 240], grade: 'rgba(92,140,132,0.14)' },
  plague: { air: [112, 116, 72], floor: '#0a0a06', wet: 1, sh: [170, 168, 190], lit: [255, 255, 232], grade: 'rgba(150,146,86,0.14)' },
  fortress: { air: [92, 116, 158], floor: '#06080e', sh: [150, 172, 214], lit: [255, 248, 236], grade: 'rgba(96,124,170,0.14)' },
  cathedral: { air: [140, 62, 54], floor: '#0e0607', sh: [216, 172, 176], lit: [255, 246, 232], grade: 'rgba(170,92,80,0.12)' },
  crypt: { air: [56, 80, 146], floor: '#06070f', sh: [146, 158, 208], lit: [244, 252, 255], grade: 'rgba(84,112,176,0.14)' },
};
const finQ = r => { r = r < 3 ? 3 : r; return r < 16 ? round(r) : r < 40 ? round(r / 2) * 2 : r < 96 ? round(r / 4) * 4 : round(r / 8) * 8; };
/* a colour given as 'rgba(r,g,b,a)', 'rgba(r,g,b,' or '#rrggbb' */
function finCol(s) {
  let c = FIN.cols.get(s); if (c) return c; if (FIN.cols.size > 600) FIN.cols.clear();
  const m = /^#([0-9a-f]{6})$/i.exec(s), v = m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), 1] : (String(s).match(/[\d.]+/g) || [255, 255, 255, 1]).map(Number);
  c = { r: v[0] | 0, g: v[1] | 0, b: v[2] | 0, a: v[3] === undefined || v[3] !== v[3] ? 1 : v[3] }; c.k = c.r + ',' + c.g + ',' + c.b; FIN.cols.set(s, c); return c;
}
/* a light shape: an ellipse that falls off in lv flat steps, each step meeting the next in a narrow band of ordered dither */
function finDisc(rx, ry, c, lv, pw) {
  const key = rx + '|' + ry + '|' + c.k + '|' + lv + '|' + pw; let s = FIN.sp.get(key); if (s) return s; if (FIN.sp.size > 700) FIN.sp.clear();
  const w = rx * 2 + 1, h = ry * 2 + 1; s = mk(w, h); const x = s.getContext('2d'), im = x.createImageData(w, h), d = im.data, Z = clamp(3.2 * lv / max(rx, ry), 0.06, 0.36), E = 0.22;   // Z: share of a step that is dithered (about 3 px); E: where the rim starts
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const dx = (px - rx) / (rx + 0.5), dy = (py - ry) / (ry + 0.5), dd = sqrt(dx * dx + dy * dy); if (dd >= 1) continue;
    const q = (1 - dd) ** pw * lv, b = floor(q), f = q - b, /* flat steps; neighbours meet in a dithered band about 3 px wide, the rim included, so no area reads as a mesh when enlarged */
      L = min(lv, b + (b === 0 ? (f >= E + Z || f > E && FINBAY[(px & 3) + (py & 3) * 4] < (f - E) / Z ? 1 : 0) : f > 1 - Z && FINBAY[(px & 3) + (py & 3) * 4] < (f - (1 - Z)) / Z ? 1 : 0)); if (L <= 0) continue;
    const i = (py * w + px) * 4; d[i] = c.r; d[i + 1] = c.g; d[i + 2] = c.b; d[i + 3] = round(255 * L / lv); }
  x.putImageData(im, 0, 0); FIN.sp.set(key, s); return s;
}
/* the game's glow(), redrawn: a stepped pixel glow in three bands instead of a smooth gradient */
glow = function (x, y, r, col, a) {
  if (!(a > 0) || !(r >= 1) || x !== x || y !== y) return; const c = finCol(col), R = finQ(r), A = min(1, a * c.a * 0.78); if (A < 0.02) return;
  const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'lighter'; g.globalAlpha = A; g.drawImage(finDisc(R, R, c, 4, 1.6), round(x) - R, round(y) - R); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm;
};
/* the act's light set-up, built once: the shadow map every light is added to (darker towards the top of the picture and in the
   ground below the play line, in dithered steps), the colour a light adds, and a slanting window shaft */
function finAct() {
  const key = T.key || 'k' + act; let A = FIN.acts[key]; if (A) { if (T.grade !== A.grade) T.grade = A.grade; return A; }
  const D = FINACT[T.key] || FINACT[['moor', 'cathedral', 'crypt'][act] || 'moor'], sh = D.sh, lit = D.lit, add = { r: lit[0] - sh[0], g: lit[1] - sh[1], b: lit[2] - sh[2] }; add.k = add.r + ',' + add.g + ',' + add.b;
  const base = mk(W, H), x = base.getContext('2d'), im = x.createImageData(W, H), d = im.data, lv = 3, Z = 0.18;
  for (let y = 0; y < H; y++) { const v = max(clamp(1 - y / 64, 0, 1), clamp((y - (GY + VY + 8)) / 52, 0, 1) * 0.5) * lv,   /* the band under the floor darkens half as much as the sky */ b = floor(v), f = v - b;
    for (let px = 0; px < W; px++) { const L = min(lv, b + (f > 1 - Z && FINBAY[(px & 3) + (y & 3) * 4] < (f - (1 - Z)) / Z ? 1 : 0)), k = 1 - 0.26 * L / lv, i = (y * W + px) * 4; d[i] = sh[0] * k; d[i + 1] = sh[1] * k; d[i + 2] = sh[2] * k; d[i + 3] = 255; } }
  x.putImageData(im, 0, 0);
  /* window shaft: runs from the window down to the right, the way the hall's own shafts fall; two steps with dithered flanks */
  const sw = 150, shh = GY - 58, shaft = mk(sw, shh), sx = shaft.getContext('2d'), si = sx.createImageData(sw, shh), sd = si.data;
  for (let y = 0; y < shh; y++) { const u = y / shh, x0 = 4 + u * 44, x1 = 44 + u * 100, mid = (x0 + x1) / 2, hw = (x1 - x0) / 2;
    for (let px = 0; px < sw; px++) { const e = 1 - abs(px - mid) / hw; if (e <= 0) continue; const q = min(1, e * 2.2) * (1 - u * 0.55) * 2, b = floor(q), f = q - b, L = min(2, b + (f > 0.5 && FINBAY[(px & 3) + (y & 3) * 4] < (f - 0.5) * 2 ? 1 : 0)); if (!L) continue;
      const i = (y * sw + px) * 4; sd[i] = add.r; sd[i + 1] = add.g; sd[i + 2] = add.b; sd[i + 3] = L * 70; } }
  sx.putImageData(si, 0, 0);
  /* puddles for the rain acts: a strip of thin mirror streaks that repeats every 256 px and travels with the ground */
  let wet = null; if (D.wet) { wet = mk(W + 256, 22); const wx = wet.getContext('2d'); wx.fillStyle = '#fff'; for (let px = 0; px < W + 256; px++) { const u = px & 255; for (let p = 0; p < 7; p++) { const c = hash(p, 31) * 256, hw = 14 + hash(p, 32) * 30, dp = 6 + hash(p, 33) * 15, e = 1 - ((u - c) / hw) ** 2; if (e <= 0) continue; const hh = round(dp * e); for (let y = 0; y < hh; y++) if (y < 3 || (y & 1) === 0 && FINBAY[(px & 3) + (y & 3) * 4] > y / 30) wx.fillRect(px, y, 1, 1); } } }
  /* air between the backdrop and the play wall: a band of the horizon colour that thickens towards the ground in five flat steps (a 2 px dithered seam between them) */
  let haze = null; if (D.air) { haze = mk(W, 96); const hx = haze.getContext('2d'), hi2 = hx.createImageData(W, 96), hd = hi2.data, ar = D.air.map(v => min(255, round(v * 1.25 + 14)));
    for (let y = 0; y < 96; y++) { const q = (y / 95) ** 1.4 * 5, b = floor(q), f = q - b; for (let px = 0; px < W; px++) { const L = min(5, b + (f > 0.86 && FINBAY[(px & 3) + (y & 3) * 4] < (f - 0.86) / 0.14 ? 1 : 0)); if (!L) continue; const i = (y * W + px) * 4; hd[i] = ar[0]; hd[i + 1] = ar[1]; hd[i + 2] = ar[2]; hd[i + 3] = L * 18; } } hx.putImageData(hi2, 0, 0); }
  A = FIN.acts[key] = { base, add, shaft, wet, haze, air: D.air, floor: D.floor, grade: D.grade, warm: finCol('rgba(' + (T.ac && T.ac.rgb || '255,170,80') + ',1)'), acc: finCol((T.glowc || 'rgba(255,170,80,') + '1)') }; T.grade = A.grade; return A;
}
/* depth by air: each time an act's layers are built, the far layer is washed towards the act's horizon colour (lighter, flatter),
   the middle layer a little, and the near foreground silhouettes are pushed darker. Done once per layer, on the layer itself. */
function finAir(A) {
  if (!A.air) return; const wash = (c, col, a) => { if (!c || c._fin || !c.getContext) return; c._fin = 1; try { const x = c.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = a; x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.restore(); } catch (e) { } }, ac = 'rgb(' + A.air.join(',') + ')';
  if (typeof far !== 'undefined') wash(far, ac, 0.26); if (typeof mid !== 'undefined') wash(mid, ac, 0.11); if (typeof fore !== 'undefined') wash(fore, '#020106', 0.3);
}
/* called by game.js after the whole backdrop is drawn and before the hall wall: the haze lies on the far world, never on the fighters */
function fxBetween(cx) { try { if (!T) return; const A = finAct(); if (A.haze) { const a = g.globalAlpha; g.globalAlpha = 1; g.drawImage(A.haze, 0, GY - 92); g.globalAlpha = a; } } catch (e) { } }
/* what a stained window throws on the floor: hard-edged lozenges in four tones of the act's light, lying skewed along the shaft (66x10) */
function finLoz(A) { const w = 78, h = 10, c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, a = A.add, wm = A.warm, tn = [[a.r, a.g, a.b], [a.r * 0.7, a.g * 0.7, a.b * 0.7], [wm.r * 0.45, wm.g * 0.3, wm.b * 0.2], [a.r * 0.45, a.g * 0.4, a.b * 0.5]];
  for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) { const u = px - y * 1.2; if (u < 0 || u >= 66) continue; const gx = u / 6, gy = y / 2.5, ci = floor((gx + gy) / 2), cj = floor((gx - gy + 40) / 2), fu = (gx + gy) / 2 - ci, fv = (gx - gy + 40) / 2 - cj; if (fu < 0.14 || fv < 0.14) continue;   /* the lead between the panes stays dark */
    const t = tn[floor(hash(ci, cj + 7) * 4) % 4], e = min(u, 65 - u) < 3 || y === 0 || y === h - 1 ? 0.6 : 1, i = (y * w + px) * 4; d[i] = min(255, t[0] * e); d[i + 1] = min(255, t[1] * e); d[i + 2] = min(255, t[2] * e); d[i + 3] = 255; }
  x.putImageData(im, 0, 0); return c; }
const FINK = { r: 0, g: 0, b: 0, k: '0,0,0' }, FINW = { r: 255, g: 255, b: 255, k: '255,255,255' };
/* ---------- the light map: act shadow, stepped light from every source, contact shadows; multiplied over the scene ---------- */
function lightPass(cx) {
  if (!T) return; if (!FIN.lm) { FIN.lm = mk(W, H); FIN.lx = FIN.lm.getContext('2d'); }
  const A = finAct(); finAir(A); const HDL = fxhd(), x = FIN.lx, tq = floor(time * 8), fk = k => 1 + (hash(tq, k) - 0.5) * 0.12, play = state === 'play';
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; x.drawImage(A.base, 0, 0); x.globalCompositeOperation = 'lighter'; x.setTransform(1, 0, 0, 1, 0, VY);
  const L = (wx, y, rx, ry, a, c, pw) => { const X = round(wx - cx); rx = finQ(rx); ry = finQ(ry); if (X < -rx || X > W + rx || !(a > 0) || y !== y) return; x.globalAlpha = min(1, a); x.drawImage((HDL ? hdDisc : finDisc)(rx, ry, c || A.add, 4, pw || 1.2), X - rx, round(y) - ry); };
  for (let k = 0; k < ACC.length; k++) { const a = ACC[k], r = a[2] * 2.7 * fk(k); L(a[0], a[1], r, r, a[3] * 1.1); }
  const TL = T.lights || []; for (let k = 0; k < TL.length; k++) { const a = TL[k], r = (a[2] || 30) * 2.3 * fk(k + 40); L(a[0], a[1] - 10, r, r, 0.95); L(a[0], GY + 2, r * 0.8, 9, 0.5); }
  for (const wx of T.wins) { L(wx, 108, 104, 104, 0.8); L(wx + 62, GY + 3, 66, 11, 0.3); { const lz = A.loz || (A.loz = finLoz(A)), lx2 = round(wx - cx) + 30; if (lx2 > -80 && lx2 < W) { x.globalAlpha = 1; x.drawImage(lz, lx2, GY - 1); } } const X = round(wx - cx) - 24; if (X > -150 && X < W) { x.globalAlpha = 0.75 + 0.25 * (hash(floor(time * 3), wx) > 0.5); x.drawImage(A.shaft, X, 58); } }
  for (const f of fires) { const r = 74 * fk(f.x); L(f.x, (f.y ?? GY) - 8, r, r, 0.9); L(f.x, GY + 2, 56, 8, 0.6); }
  for (let k = 0; k < ACC.length; k++) { const a = ACC[k]; if (a[1] > GY - 110 && a[1] < GY) L(a[0], GY + 2, a[2] * 1.9, 8, 0.45 * a[3]); }
  for (const h of heroes) if (h.st !== 'dead') { const r = h.wrath > 0 ? 88 : h.id ? 80 : 68; L(h.x, h.y - 22, r, r, 1, null, 1.5);
    /* the weapon carries its own light, so a blade at full reach never leaves the lit circle */
    const tp = h.tp; if (tp && tp[0] === tp[0] && tp[1] === tp[1] && abs(tp[0] - h.x) < 140 && abs(tp[1] - h.y) < 140) { L((h.x + tp[0]) / 2, (h.y - 22 + tp[1]) / 2, 44, 44, 0.9, null, 1.5); L(tp[0], tp[1], 38, 38, 1, null, 1.5); } }
  for (const s of shots) L(s.x, s.y, 44, 44, 0.8);
  for (const e of ens) if (!e.dead && (e.elite || e.pack || e.type === 'boss')) L(e.x, e.y - 20, 56, 56, 0.5);
  for (const b of bursts) { const u = b.life / b.max; L(b.x, b.y, 40 + b.r * 0.5, 40 + b.r * 0.5, u * 1.4); }
  for (const b of beams) { const u = clamp(b.life / (b.max || 0.5), 0, 1); L(b.x, GY - 60, 70, 150, u * 1.5); }
  for (const z of holyZ) L(z.x, z.y - 6, z.r * 1.3, z.r * 0.7, min(1, z.life) * 0.9);
  for (const q of (typeof ufxH === 'function' ? ufxH() : typeof ufx !== 'undefined' && ufx || [])) if (q.k === 'pil' || q.k === 'sky' || q.k === 'ring') L(q.x, GY - 50, q.k === 'ring' ? 150 : 60, q.k === 'ring' ? 60 : 150, clamp(q.life / q.max, 0, 1) * 1.6);
  const big = max(FIN.fl.a || 0, lightning > 0.66 ? 0.5 : lightning > 0.3 ? 0.25 : 0); if (big > 0) { x.globalAlpha = min(1, big * 1.6); x.fillStyle = '#ffffff'; x.fillRect(0, -VY, W, H); }
  /* contact shadows: a small stepped ellipse on the floor under every hero and creature, shrinking as they leave the ground */
  FXH.sh = play && fxhd() ? [] : null; if (play) { x.globalCompositeOperation = 'source-over'; const PL = (typeof WPL !== 'undefined' && WPL) || plats;
    const LX = []; for (const a of ACC) LX.push(a[0]); for (const a of TL) LX.push(a[0]); for (const f of fires) LX.push(f.x); for (const wx of T.wins) LX.push(wx);
    /* the shadow grows long and leans away from the nearest strong light */
    const sh = (wx, y, w, k) => { const X = round(wx - cx); if (X < -40 || X > W + 40 || y !== y) return; let fy = GY, ld = 0, lk = 0; for (const lx of LX) { const d = abs(wx - lx); if (d < 170 && 1 - d / 170 > lk) { lk = 1 - d / 170; ld = wx >= lx ? 1 : -1; } } for (const q of PL) if (q.y >= y - 3 && q.y < fy && abs(wx - q.x) <= q.w / 2 + 2) fy = q.y;
      const lift = clamp((fy - y) / 64, 0, 1), r0 = max(3, round(w * (1 - 0.55 * lift))), rx = round(r0 * (1 + 0.9 * lk)); if (FXH.sh) { FXH.sh.push(X + ld * (rx - r0), fy, rx, k * (1 - 0.65 * lift), lift); return; } x.globalAlpha = k * (1 - 0.65 * lift); x.drawImage(finDisc(rx, 3, FINK, 2, 0.7), X - rx + round(ld * (rx - r0)), fy - 2); };
    for (const h of heroes) if (h.st !== 'dead') sh(h.x, h.y, 12, 1);
    for (const e of ens) if (!e.dead && (e._st || e.st) !== 'spawn' && e.type !== 'boss' && !e.gb) { const D = typeof EDEF !== 'undefined' && EDEF[e.type], fly = D && D.fly; sh(e.x, e.y, clamp(round((e.w || (e.h || 30) * 0.5) * 1.2), 8, 18), fly ? 0.75 : 1); } }
  x.globalAlpha = 1; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = HDL; g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.drawImage(FIN.lm, 0, -VY); g.globalCompositeOperation = 'source-over'; if (FXH.sh) fxhdShadows();
  /* wet ground: the lit scene just above the ground line stands mirrored in thin puddle streaks */
  if (A.wet && A.mirror && g.canvas && play) { /* the wet-ground mirror showed the hero reflected in dry earth: off unless an act sets FINACT.<act>.mirror for real water */ const R = FIN.rf || (FIN.rf = mk(W, 22)), rx = R.getContext('2d'); rx.setTransform(1, 0, 0, -1, 0, 22); rx.globalCompositeOperation = 'copy'; rx.imageSmoothingEnabled = false; { const n = g.canvas === cv ? HIRES_NOW : 1; rx.drawImage(g.canvas, 0, (GY - 22 + VY) * n, W * n, 22 * n, 0, 0, W, 22); } rx.setTransform(1, 0, 0, 1, 0, 0); rx.globalCompositeOperation = 'destination-in'; rx.drawImage(A.wet, -(((cx % 256) + 256) % 256), 0); g.globalAlpha = 0.42; g.drawImage(R, 0, GY + 3); g.globalAlpha = 1; }
  /* bounce: the ground under a fire takes the fire's colour */
  if (fires.length) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16; const bd = finDisc(36, 5, A.warm, 3, 1.2); for (const f of fires) { const X = round(f.x - cx); if (X > -40 && X < W + 40) g.drawImage(bd, X - 36, GY - 3); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  /* a hard glint runs out on the weapon's tip now and then while it is held still */
  if (play) for (const h of heroes) { const tp = h.tp; if (h.st === 'dead' || !tp || tp[0] !== tp[0] || tp[1] !== tp[1] || (h.st !== 'idle' && h.st !== 'run')) continue; const ph = (time * 0.38 + (h.id ? 0.5 : 0)) % 1; if (ph > 0.1) continue; const n = ph < 0.025 ? 1 : ph < 0.05 ? 3 : ph < 0.075 ? 2 : 1, X = round(tp[0] - cx), Y = round(tp[1]); g.fillStyle = '#ffffff'; g.fillRect(X - n, Y, n * 2 + 1, 1); g.fillRect(X, Y - n, 1, n * 2 + 1); }
  /* wrath and the weapons carry a small stepped tint of their own; the flames need none: taking the shadow off is their light */
  for (const h of heroes) if (h.st !== 'dead' && h.wrath > 0) glow(h.x - cx, h.y - 22, 34 + (tq & 1) * 2, h.id ? 'rgba(255,215,130,1)' : 'rgba(255,80,50,1)', 0.16);
  for (const h of heroes) { const tp = h.tp; if (h.st !== 'dead' && tp && tp[0] === tp[0] && tp[1] === tp[1] && abs(tp[0] - h.x) < 140 && abs(tp[1] - h.y) < 140) glow(tp[0] - cx, tp[1], 15 + (tq & 1), h.id ? 'rgba(255,205,110,1)' : 'rgba(200,44,110,1)', h.wrath > 0 ? 0.26 : 0.17); }
  g.imageSmoothingEnabled = sm;
}
{ const f0 = drawFrontFx; drawFrontFx = function (cx) { f0(cx); try { lightPass(cx); } catch (e) { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (FIN.errs++ < 5) console.error('fx:', e); } }; }

/* ---------- the screen pass's own tools, redrawn in place: vignettes in dithered steps ---------- */
function finVig(c, rgb, d0, d1, amax, lv) {
  const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data, Z = 0.1;
  for (let y = 0; y < H; y++) for (let px = 0; px < W; px++) { const dx = (px - W / 2 + 0.5) / (W / 2), dy = (y - H * 0.52 + 0.5) / (H * 0.56), q = clamp((sqrt(dx * dx + dy * dy) - d0) / (d1 - d0), 0, 1) * lv, b = floor(q), f = q - b, L = min(lv, b + (f > 1 - Z && FINBAY[(px & 3) + (y & 3) * 4] < (f - (1 - Z)) / Z ? 1 : 0)); if (!L) continue;
    const i = (y * W + px) * 4; d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = round(255 * amax * L / lv); }
  x.clearRect(0, 0, W, H); x.putImageData(im, 0, 0);
}
finVig(vig, [4, 2, 10], 0.84, 1.36, 0.5, 4);
/* the game's red frame is emptied: hurt, low health and wrath are shown by finEdge and finWrath below, from bloomPass */
vigR.getContext('2d').clearRect(0, 0, W, H);
/* a red screen edge in dithered steps, three strengths (1 faint: low health; 2: its heartbeat, the tail of a hit; 3: the hit itself).
   Flat rows and columns of ordered dither, densest at the very edge; the foot follows the rows the window cuts off (FIN.cut). */
const FINED = [null, [[2, 8], [5, 4], [8, 2]], [[3, 12], [6, 8], [10, 4], [14, 2]], [[2, 16], [5, 12], [9, 8], [14, 4], [18, 2]]];
function finEdge(lv) {
  const E = FIN.edge || (FIN.edge = []); let c = E[lv]; if (!c) { c = E[lv] = mk(W, H); const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data, B = FINED[lv], D = B[B.length - 1][0];
    for (let y = 0; y < H; y++) for (let px = 0; px < W; px++) { const e = min(px, W - 1 - px, y, H - 1 - y); if (e >= D) continue; let n = 0; for (const b of B) if (e < b[0]) { n = b[1]; break; } if (BAYER[(px & 3) + (y & 3) * 4] >= n) continue; const i = (y * W + px) * 4; d[i] = 176; d[i + 1] = 14; d[i + 2] = 24; d[i + 3] = 255; }
    x.putImageData(im, 0, 0); c._d = D; }
  const cut = (FIN.cut | 0) & ~3, D = c._d; main.globalAlpha = 0.6; main.drawImage(c, 0, 0, W, H - D - cut, 0, 0, W, H - D - cut); main.drawImage(c, 0, H - D, W, D, 0, H - D - cut, W, D); main.globalAlpha = 1;
}
/* wrath: fire stands in the lower corners of the screen and climbs the side edges, in the hero's own flame (dark flame for the warrior,
   holy gold for the paladin): one-pixel strips with stepped tops, four heights that sink as the wrath runs out. One player has both
   corners; with two, each hero has the corner under his own bar. */
const FINWF = [['#16041f', '#5a1470', '#e02a6a', '#ffb0d0'], ['#7a5a20', '#c88a1c', '#ffd870', '#fff6d0']];
function finWrath() {
  const tq = floor(time * 13), yb = H - (FIN.cut | 0);
  for (let i = 0; i < heroes.length; i++) { const h = heroes[i]; if (!h || h.st === 'dead' || !(h.wrath > 0)) continue; if (h.wrath < 2 && floor(time * 8) % 2) continue;
    const C = FINWF[h.id ? 1 : 0], top = 14 + round(clamp(h.wrath / (h.wrathMax || 8), 0, 1) * 3) * 8, n = top * 2, sl = (h.slot ?? i) ? 1 : 0;
    for (let sd = 0; sd < 2; sd++) { if (heroes.length > 1 && sd !== sl) continue;
      for (let k = 0; k < n; k++) { const u = 1 - k / n, tg = (0.4 + 0.6 * (sin(k * 0.41 + tq * 1.3 + sd * 3) * 0.5 + 0.5) * (0.65 + 0.35 * sin(k * 0.13 - tq * 0.7))) , wob = hash(tq + (k >> 1) * 3, sd + 11) * 3 | 0;
        /* along the foot: columns, tallest in the corner */
        const fh = round(top * u * tg + wob * u) & ~1, x = sd ? W - 1 - k : k; if (fh > 0) { main.fillStyle = C[0]; main.fillRect(x, yb - fh - 1, 1, fh + 1); main.fillStyle = C[1]; main.fillRect(x, yb - fh, 1, fh); if (fh > 4) { main.fillStyle = C[2]; main.fillRect(x, yb - (fh >> 1), 1, fh >> 1); } if (fh > 10) { main.fillStyle = C[3]; main.fillRect(x, yb - (fh >> 2), 1, fh >> 2); } }
        /* up the side: rows, widest in the corner */
        const fw = round(top * 0.5 * u * tg + wob * 0.5 * u), y = yb - 1 - k; if (fw > 0 && k > 2) { const xa = sd ? W - fw : 0; main.fillStyle = C[0]; main.fillRect(sd ? xa - 1 : xa, y, fw + 1, 1); main.fillStyle = C[1]; main.fillRect(xa, y, fw, 1); if (fw > 3) { main.fillStyle = C[2]; main.fillRect(sd ? W - (fw >> 1) : 0, y, fw >> 1, 1); } if (fw > 7) { main.fillStyle = C[3]; main.fillRect(sd ? W - (fw >> 2) : 0, y, fw >> 2, 1); } } } } }
}
function finScreen() {
  if (state !== 'play' || !heroes.length) return; let lv = 0; const beat = (time * 1.25) % 1, hb = beat < 0.12 || (beat > 0.24 && beat < 0.36);
  for (const h of heroes) if (h.st !== 'dead' && h.hp < (h.mhp || 100) * 0.3) lv = max(lv, hb ? 2 : 1);
  const ht = typeof hurtT === 'number' ? hurtT : 0, ft = typeof finT === 'number' ? finT : 0; if (ht > 0.05) lv = max(lv, ht > 0.7 ? 3 : ht > 0.4 ? 2 : 1); if (ft > 0.1) lv = max(lv, ft > 0.5 ? 2 : 1);
  if (!fxhdScreen(lv) && lv) finEdge(lv); if (!fxhdWrath()) finWrath();
}
if (typeof GRADE !== 'undefined') { GRADE[0] = FINACT.moor.grade; GRADE[1] = FINACT.cathedral.grade; GRADE[2] = FINACT.crypt.grade; }
/* the game calls this at the head of its screen pass. There is no bloom any more (it was a blurred copy of the picture laid
   over itself); the stepped glows carry the light. The flash is drawn here instead: two frames of light, two short steps down, gone. */
bloomPass = function () {
  main.imageSmoothingEnabled = false; const a = FIN.fl.a;
  /* the darkest values are lifted to a tinted near-black, so forms never crush to pure black */
  if (T) { const A = finAct(); if (A.floor) { main.globalCompositeOperation = 'lighten'; main.fillStyle = A.floor; main.fillRect(0, 0, W, H); main.globalCompositeOperation = 'source-over'; } }
  if (a > 0) { main.globalCompositeOperation = 'lighter'; main.fillStyle = `rgba(255,244,228,${a})`; main.fillRect(0, 0, W, H); main.globalCompositeOperation = 'source-over'; }
  try { finScreen(); } catch (e) { main.globalAlpha = 1; if (FIN.errs++ < 5) console.error('fx screen:', e); }
};
/* the hit kick: no colour split. A thin frame of the act's light presses in from the screen edges in hard dithered steps and
   pulls back out over a few frames. */
/* hit kick: no frame round the picture. A heavy blow (the camera kick is at least 2 px) lights only the screen edge it travels
   toward, for three frames, 6 then 4 then 2 px deep: a flat strip with a 1 px broken inner edge. Light hits show nothing. */
const FINKK = { last: 0, f: 9, dir: 0 };
chromaPass = function (k) {
  if (!T) return; const A = finAct(), K = FINKK, ct = typeof chromaT === 'number' ? chromaT : 0;
  if (ct > K.last + 0.01) { const kx = typeof kickX === 'number' ? kickX : 0; K.dir = abs(kx) >= 2 ? (kx > 0 ? 1 : -1) : 0; K.f = 0; } K.last = ct;
  if (!K.dir || K.f > 2) { K.f++; return; } const dp = 6 - K.f * 2, c = A.acc, x0 = K.dir > 0 ? W - dp : 0, hh = H - (FIN.cut | 0); K.f++;
  main.globalCompositeOperation = 'lighter'; main.globalAlpha = 0.55; main.fillStyle = 'rgb(' + c.k + ')'; main.fillRect(K.dir > 0 ? x0 + 1 : 0, 0, dp - 1, hh);
  const ex = K.dir > 0 ? x0 : dp - 1; for (let y = (K.f & 1) * 2; y < hh; y += 4) main.fillRect(ex, y, 1, 2);
  main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'
};

/* ---------- presentation: whole pixels on the display ----------
   The canvas is shown at an exact whole multiple of 480x270 in device pixels (see finFit). Only in a window too small for 3x is the
   picture first enlarged by a whole number with hard pixels onto the #hi canvas and that fitted to the window, so every game pixel
   keeps the same size, never 3-then-4 stripes. Title, hero select, lobby and character screen share the one canvas, so all follow. */
const HI = { cv: null, x: null, n: 0 };
function finFit() {
  const dpr = window.devicePixelRatio || 1, dw = round(innerWidth * dpr), dh = round(innerHeight * dpr), s = min(dw / W, dh / H), n = max(1, floor(s + 0.001)), st = $('stage') && $('stage').style; if (!st) return;
  /* hard pixels always from 2x up. The next multiple up is taken when the window is at most 2.5% too narrow and at most 13% too
     short for it: the picture is then pinned to the top, fills the width, and its last rows (FIN.cut of them, all in the dark band
     under the floor) fall below the window; the interface lifts itself by FIN.cut. Otherwise the multiple below, with borders.
     Only a window smaller than 2x takes the enlarged copy. (640x360: 2x at 720p, 3x at 1080p and 1920x950, 4x at 1440p, 6x at 4K.) */
  const kc = n + 1, up = s >= 1 && W * kc <= dw * 1.025 && H * kc - dh <= 0.13 * H * kc, k = s < 1 ? 1 : up ? kc : n >= 2 || n / s >= 0.94 ? n : 0, over = k && s >= 1 ? max(0, H * k - dh) : 0, wr = $('wrap');
  FIN.whole = k > 0; FIN.k = k; FIN.cut = over ? Math.ceil(over / k) : 0; if (wr) wr.style.alignItems = over ? 'flex-start' : '';
  /* HTML hints anchored to the foot of the stage follow the cut */
  { let e = document.getElementById && document.getElementById('finCut'); if (!e && over && document.createElement && document.head) { e = document.createElement('style'); e.id = 'finCut'; document.head.appendChild(e); } if (e) e.textContent = over ? '#keys{bottom:calc(4% + ' + over / dpr + 'px)!important}#selk{bottom:calc(1.5% + ' + over / dpr + 'px)!important}' : ''; }
  if (k) { st.width = cv.style.width = W * k / dpr + 'px'; st.height = cv.style.height = H * k / dpr + 'px'; st.marginLeft = (dw - W * k) & 1 ? 1 / dpr + 'px' : '0'; st.marginTop = !over && (dh - H * k) & 1 ? 1 / dpr + 'px' : '0'; HI.n = 0; if (HI.cv) HI.cv.style.display = 'none'; }
  else { const sc = max(1, min(innerWidth / W, innerHeight / H)); st.width = cv.style.width = floor(W * sc) + 'px'; st.height = cv.style.height = floor(H * sc) + 'px'; st.marginLeft = st.marginTop = '0'; HI.n = min(8, Math.ceil(s)); }
}
function finPresent() {
  if (!HI.n) return; if (!HI.cv) { HI.cv = document.createElement('canvas'); HI.cv.id = 'hi'; cv.after(HI.cv); HI.x = HI.cv.getContext('2d'); }
  const w = W * HI.n, h = H * HI.n; if (HI.cv.width !== w || HI.cv.height !== h) { HI.cv.width = w; HI.cv.height = h; } if (HI.cv.style.display) HI.cv.style.display = '';
  HI.x.imageSmoothingEnabled = false; HI.x.globalCompositeOperation = 'copy'; HI.x.drawImage(cv, 0, 0, w, h);
}
addEventListener('resize', finFit); finFit();
/* whatever draws a frame, the enlarged copy is refreshed right after it */
if (typeof window !== 'undefined' && typeof requestAnimationFrame === 'function') { const raf0 = requestAnimationFrame; window.requestAnimationFrame = function (f) { return raf0.call(window, function (t) { try { f(t); } finally { if (HI.n) try { finPresent(); } catch (e) { } } }); }; }

/* ---------- hook-up: hard pixels for everything the frame draws, the flash taken out of the game's hands, text size for the page ---------- */
let REMH = 0;
{ const r2 = render; render = function () {
    const F = FIN.fl, v = flash; if (v > F.prev + 0.02) { F.p = v; F.t0 = time; } F.prev = v; const age = time - F.t0;
    F.a = !(v > 0) ? 0 : age < 0.036 ? min(0.6, F.p * 0.8) : age < 0.09 ? min(0.3, F.p * 0.4) : age < 0.15 ? min(0.12, F.p * 0.16) : 0;
    main.imageSmoothingEnabled = false; flash = 0; try { r2(); } finally { flash = v; }
    const ch = cv.clientHeight; if (ch && ch !== REMH) { REMH = ch; document.documentElement.style.fontSize = ch / 100 + 'px'; } }; }

/* ====================================================================================================================
   FXHD: the hi-res effect path. While the canvas runs at 2x or 3x (HIRES_NOW > 1, js/game.js) the combat effects are drawn
   as smooth shapes at the display's own resolution, to sit with the smooth 3D figures: tapered ribbons with a hot core,
   round droplets with a dark edge, soft glows, clean flame tongues. At scale 1, or with FXHD off (F8, saved as
   'askfall.fxhd'), every old pixel effect is drawn exactly as before. Timing, hit-stop, shake and gameplay are untouched:
   this block only draws, from the same plain effect records the pixel path reads.
   ==================================================================================================================== */
var FXHD = true; try { if (localStorage.getItem('askfall.fxhd') === '0') FXHD = false; } catch (e) { }
const FXH = { sp: new Map(), dec: [], drips: [], pools: [], poolOf: new WeakMap(), key: null, lab: '', labT: 0, rc: null, rx: null, vg: null, errs: 0, pm: new Map(), pa: new Map(), cl: new Map() };
function fxhdOn() { return !!FXHD && HIRES_NOW > 1; }
function fxhd() { return !!FXHD && HIRES_NOW > 1 && g === main; }
addEventListener('keydown', e => { if (e && e.code === 'F8' && !e.repeat) { if (e.preventDefault) e.preventDefault(); FXHD = !FXHD; try { localStorage.setItem('askfall.fxhd', FXHD ? '1' : '0'); } catch (x) { } FXH.lab = FXHD ? 'EFFEKTER MJUKA' : 'EFFEKTER PIXEL'; FXH.labT = performance.now() + 1200; } }, true);
const hdIn = () => { g.imageSmoothingEnabled = true; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
const hdOut = () => { g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
const hdErr = e => { try { hdOut(); } catch (x) { } if (FXH.errs++ < 5) console.error('fxhd:', e); };
/* a soft round light: one cached radial sprite per colour, stretched to the wanted radius */
function hdSp(col) { let c = FXH.sp.get(col); if (c) return c; c = mk(64, 64); const x = c.getContext('2d'), k = finCol(col).k, gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(' + k + ',1)'); gr.addColorStop(0.25, 'rgba(' + k + ',0.62)'); gr.addColorStop(0.55, 'rgba(' + k + ',0.2)'); gr.addColorStop(1, 'rgba(' + k + ',0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); FXH.sp.set(col, c); return c; }
function hdGlow(x, y, rx, col, a, ry, op) { if (!(a > 0.01) || !(rx > 0.2) || x !== x || y !== y) return; ry = ry || rx; const o0 = g.globalCompositeOperation; g.globalCompositeOperation = op || 'lighter'; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(hdSp(col), x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = 1; g.globalCompositeOperation = o0; }
/* a spindle from a to b, widest (w across) at share pk of the way: the base shape of every streak, cut line and spark */
function hdLens(x0, y0, x1, y1, w, pk) { const dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, k = pk == null ? 0.5 : pk, mx = x0 + dx * k, my = y0 + dy * k; g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx, my + ny, x1, y1); g.quadraticCurveTo(mx - nx, my - ny, x0, y0); }
const hdProf = e => e <= 0 || e >= 1 ? 0 : e ** 0.85 * (e > 0.86 ? (1 - e) / 0.14 : 1);
/* a crescent along an arc: the cutting edge runs on radius r from share k0 to k1 of the sweep, the body tapers from nothing at the tail to wd behind the head.
   side 0 / 1 keeps only the far / near half of a level sweep (sq < 1). Adds sub-paths to the current path. */
function hdCres(q, k0, k1, wd, dr, side) { if (!(k1 - k0 > 0.004)) return; const sp = q.a1 - q.a0, n = max(6, Math.ceil(abs(sp) * (k1 - k0) * q.r / 2.4)), sq = q.sq || 1, tl = q.tl || 0, O = [], I = [];
  const flush = () => { if (O.length >= 4) { g.moveTo(O[0], O[1]); for (let i = 2; i < O.length; i += 2) g.lineTo(O[i], O[i + 1]); for (let i = I.length - 2; i >= 0; i -= 2) g.lineTo(I[i], I[i + 1]); g.closePath(); } O.length = I.length = 0; };
  for (let i = 0; i <= n; i++) { const e = i / n, an = q.a0 + sp * (k0 + (k1 - k0) * e), s = sin(an), c = cos(an); if (side != null && side >= 0 && (s >= 0 ? 1 : 0) !== side) { flush(); continue; }
    const ro = q.r + dr, ri = ro - wd * hdProf(e) - (dr > 0 ? dr * 2 * min(1, e * 6, (1 - e) * 6) : 0); O.push(q.x + c * q.f * ro, q.y + s * ro * sq + c * ro * tl); I.push(q.x + c * q.f * ri, q.y + s * ri * sq + c * ri * tl); }
  flush(); }
/* the crescent in its tones: a dark under-shape, body, hot middle, white cutting edge and a soft light round it. C = [dark, deep, mid, light] */
function hdCresDraw(q, k0, k1, wd, C, al, side) { if (!(al > 0.02) || !(wd > 0.3)) return;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * 0.16; g.fillStyle = C[2]; g.beginPath(); hdCres(q, k0, k1, wd * 1.5, 3.2, side); g.fill();
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = al * 0.6; g.fillStyle = C[0]; g.beginPath(); hdCres(q, k0, k1, wd, 0.9, side); g.fill();
  g.globalAlpha = al * 0.92; g.fillStyle = C[1]; g.beginPath(); hdCres(q, k0, k1, wd, 0, side); g.fill();
  g.globalAlpha = al; g.fillStyle = C[2]; g.beginPath(); hdCres(q, k0, k1, wd * 0.62, 0, side); g.fill();
  g.fillStyle = C[3]; g.beginPath(); hdCres(q, k0, k1, wd * 0.34, 0, side); g.fill();
  g.fillStyle = '#ffffff'; g.beginPath(); hdCres(q, k0, k1, max(0.9, wd * 0.12), 0, side); g.fill(); g.globalAlpha = 1; }
/* everything a hero's own shape draws stays in the play field and above his floor line (the pixel path's uxR and gy rule) */
function hdClip(gy) { const x0 = camX + 4, y0 = UXT + 26, y1 = gy != null && gy < 1e8 ? gy - 1 : GY + 40; g.save(); g.beginPath(); g.rect(x0, y0, W - 8, y1 - y0); g.clip(); }
/* one flame tongue: a leaning, curling leaf in four tones, breathing on the clock. hot 0..1 turns its heart white */
function hdTongue(x, y, hg, w, lean, ph, C, hot, al, lays) { if (hg < 1.5 || !(al > 0.02)) return; const t = time, o0 = g.globalCompositeOperation, fd = (lays || 4) < 4 ? ((lays || 4) < 3 ? 0.45 : 0.75) : 1; al *= fd;
  hdGlow(x + lean * 0.3, y - hg * 0.42, w * 1.5 + hg * 0.2, C[2], 0.26 * al, hg * 0.62);
  for (let lay = 0; lay < 3; lay++) { const hh = hg * [1, 0.93, 0.56][lay], v = hh / hg, bw = w * [1, 0.8, 0.36][lay] * 0.72 + (lay ? 0 : 1.2), cu = sin(t * 5.1 + ph * 1.7) * w * 0.3 + lean * 0.35, tx = x + (lean + cu) * v ** 1.7, ty = y - hh, bl = lean * 0.3 * v, e1 = sin(t * 13 + ph * 3.1) * bw * 0.22, e2 = sin(t * 17 + ph * 2.3 + 2) * bw * 0.22;
    if (lay === 0) { g.fillStyle = C[0]; g.globalAlpha = al * 0.55; }
    else { const gr = g.createLinearGradient(0, y, 0, ty); if (lay === 1) { gr.addColorStop(0, hot > 0.5 ? '#ffffff' : C[3]); gr.addColorStop(0.3, C[2]); gr.addColorStop(0.75, C[1]); gr.addColorStop(1, C[0]); } else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, C[3]); gr.addColorStop(1, C[2]); } g.fillStyle = gr; g.globalAlpha = al * (lay === 2 ? 0.9 : 1); }
    g.beginPath(); g.moveTo(x - bw * 0.8, y); g.bezierCurveTo(x - bw * 1.7 + bl + e1, y - hh * 0.22, x - bw * 0.9 + bl * 2 - cu * 0.5 * v - e2, y - hh * 0.62, tx, ty); g.bezierCurveTo(x + bw * 0.5 + bl * 2 + cu * 0.2 * v + e1, y - hh * 0.6, x + bw * 1.7 + bl - e2, y - hh * 0.2, x + bw * 0.8, y); g.closePath(); g.fill(); }
  { const em = fd < 1 ? 1 : 0.55, base = al / fd; for (let k = 0; k < 4; k++) { const q = (t * 1.15 + ph * 0.37 + k * 0.25) % 1, ex = x + lean * (0.5 + q * 0.6) + sin(q * 7 + ph + k * 2) * w * 0.5, ey = y - hg * (0.45 + 0.75 * q) / fd ** 0.5; hdGlow(ex, ey, 1.6 + 1.4 * (1 - q), q < 0.4 ? C[3] : C[2], em * (1 - q) * min(1, base * 1.5)); } }
  g.globalAlpha = 1; g.globalCompositeOperation = o0; }
/* a bed of fire along the floor between x0 and x1: one low rolling shape that ties the tongues standing in it together */
function hdBed(x0, x1, y, hg, C, al, ph) { if (!(x1 - x0 > 4) || !(hg > 0.5) || !(al > 0.02)) return; const K = [1, 0.74, 0.44], n = Math.ceil((x1 - x0) / 2.5);
  for (let lay = 0; lay < 3; lay++) { g.globalAlpha = lay ? al : al * 0.9; g.fillStyle = C[lay]; g.beginPath(); g.moveTo(x0, y + 1); for (let i = 0; i <= n; i++) { const e = i / n, x = x0 + (x1 - x0) * e, ed = min(1, e * 5, (1 - e) * 5) ** 0.7; g.lineTo(x, y + 1 - hg * K[lay] * ed * (0.62 + 0.22 * sin(x * 0.31 + time * 8 + ph) + 0.16 * sin(x * 0.83 - time * 13 + ph * 2))); } g.lineTo(x1, y + 1); g.closePath(); g.fill(); } g.globalAlpha = 1; }

/* ---------- arcs: the cut left in the air, and the old weapon crescents ---------- */
function fxhdArcs() { if (!fxhd()) return false; try { hdIn();
    for (const a of arcs) { const u = 1 - a.life / a.max;
      if (a.cut) { /* the cut: a white needle on an edge of the striker's colour; it holds through the stop, then thins away from both ends */
        const age = a.max - a.life, hold = a.hold || a.max * 0.3, k = age < hold ? 1 : max(0, 1 - (age - hold) / min(0.1, max(0.02, a.max - hold))), l = min(17, a.len * 0.6) * (0.6 + 0.4 * min(1, age / 0.03)) * (0.55 + 0.45 * k), ca = cos(a.a), sa = sin(a.a), x0 = a.x - ca * l, y0 = a.y - sa * l, x1 = a.x + ca * l, y1 = a.y + sa * l, uc = a.uc || '#b01420';
        if (k > 0.03) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.75 * k; g.fillStyle = '#12040a'; g.beginPath(); hdLens(x0, y0 + 0.7, x1, y1 + 0.7, 5 * k + 2); g.fill(); g.globalAlpha = min(1, k * 1.3); g.fillStyle = uc; g.beginPath(); hdLens(x0, y0, x1, y1, 4.6 * k + 1.4); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); hdLens(x0 + ca * 2, y0 + sa * 2, x1 - ca * 2, y1 - sa * 2, 2.4 * k + 0.8); g.fill(); hdGlow(a.x, a.y, a.len * 0.7, uc, 0.22 * k, 6);
          if (age < hold + 0.05) hdGlow(a.x, a.y, a.len * 0.5, uc, 0.3 * k); } continue; }
      const o = a.o, A0 = a.a1 < a.a0 && a.a0 > 1.1 ? 1.1 : a.a0, head = min(1, u * 2.3), tail = max(0, u * 2.3 - 0.95), fy = o.y >= GY - 1 || o.onG ? o.y : 1e9, C = o.wrath > 0 && !o.id ? UXW : o.id ? UXP : UXD;
      hdClip(fy + 1); hdCresDraw({ x: o.x, y: o.y - 26, r: a.r, f: a.f, a0: A0, a1: a.a1 }, tail, head, a.wide ? 16 : 10, C, min(1, (1 - u) * 1.9), -1); g.restore(); }
    hdOut(); hdWhirl(1, 0); g.globalCompositeOperation = 'lighter'; } catch (e) { hdErr(e); } return true; }

/* ---------- bursts: impact marks, blood sheets, stars ---------- */
/* a hit mark of dark flame: a white-hot flash, one long streak along the cut and two short ones off it; gone in a quarter second */
function hdMarkW(x, y, a, S, C, u, n) { u = min(1, u * 1.5); const k = (1 - u) ** 2.4, gr = min(1, u / 0.12), big = S >= 16;
  hdGlow(x, y, S * (1.1 + u * 0.6), C[2], 0.55 * k); if (u < 0.32) { const f = 1 - u / 0.32; hdGlow(x, y, S * (0.55 + 0.5 * u), '#ffffff', f); } g.globalCompositeOperation = 'source-over';
  for (let pass = 0; pass < 3; pass++) { g.fillStyle = pass === 0 ? C[1] : pass === 1 ? C[2] : u < 0.4 ? '#ffffff' : C[3]; g.globalAlpha = min(1, k * 2.4) * (pass ? 1 : 0.85); g.beginPath();
    for (let i = 0; i < (big ? 2 : 1); i++) { const an = a + (i ? 0.5 : big ? -0.12 : 0), l = min(i ? 16 : 24, S * (i ? 0.9 : 1.3)) * (0.45 + 0.55 * gr), w = max([2.6, 1.9, 1.1][pass], S * (i ? 0.34 : 0.46) * (0.2 + 0.8 * k) * [1.3, 0.85, 0.34][pass]), c2 = cos(an), s2 = sin(an), st = S * u * 0.35; hdLens(x - c2 * (l * 0.45 - st), y - s2 * (l * 0.45 - st), x + c2 * (l * 0.55 + st), y + s2 * (l * 0.55 + st), w, 0.55); }
    g.fill(); } g.globalAlpha = 1; }
/* blood torn out along the cut: a few heavy curved ropes with a dark edge that stretch, sag, part from the wound and thin into the drops that follow */
function hdSheet(x, y, a, S, C, u, n, sp) { const k = 1 - u, N = 7, OFF = [0, -0.2, 0.17, -0.42, 0.36, -0.62, 0.55], SPD = [1, 0.82, 0.9, 0.66, 0.74, 0.5, 0.56], tt = 0.25 * u * 4; g.globalCompositeOperation = 'source-over';
  for (let pass = 0; pass < 3; pass++) { g.fillStyle = C[pass === 0 ? 0 : pass === 1 ? 2 : 3]; g.globalAlpha = pass === 2 ? 0.85 * min(1, k * 2) : min(1, k * 2.6); g.beginPath();
    for (let i = 0; i < N; i++) { if (pass === 2 && i > 1) continue; const an = a + OFF[i] * (sp || 1) * 1.5, v = S * 5.2 * SPD[i], ca = cos(an), sa = sin(an), P = t => [x + ca * v * t, y + sa * v * t + 260 * t * t], t1 = tt * 0.25, t0 = max(0, t1 - 0.035 - 0.03 * SPD[i]) + max(0, u - 0.45) * 0.03, p1 = P(t1), p0 = P(t0), w = max(0.4, min(2.2, S * 0.075) * (i < 3 ? 1.15 : 0.8) * (0.4 + 0.6 * k)) * [1, 0.62, 0.2][pass] + (pass ? 0 : 0.55), o = pass === 2 ? -w * 0.9 : 0;
      hdLens(p0[0], p0[1] + o, p1[0], p1[1] + o, w * 2, 0.78); if (pass < 2) { g.moveTo(p1[0] + w * 0.75, p1[1]); g.arc(p1[0], p1[1], w * 0.75, 0, PI * 2); } }
    g.fill(); } g.globalAlpha = 1; }
/* the paladin's mark: a clean four-point glint of gold light and one thin ring that opens; nothing stays over the feet */
function hdMarkP(x, y, S, u) { const k = (1 - u) ** 2, gr = min(1, u / 0.1), l = min(10, S * (0.3 + 0.3 * gr)), w = max(3.2, S * 0.5 * k);
  hdGlow(x, y, S * (1.1 + u * 0.8), '#ffd870', 0.55 * k); if (u < 0.35) hdGlow(x, y, S * 0.7, '#ffffff', 0.9 * (1 - u / 0.35)); const o0 = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter';
  for (let pass = 0; pass < 2; pass++) { g.fillStyle = pass ? '#fff6d0' : '#ffd870'; g.globalAlpha = min(1, k * 2) * (pass ? 1 : 0.7); g.beginPath(); const m = pass ? 0.45 : 1; hdLens(x - l * 1.15, y, x + l * 1.15, y, w * m); hdLens(x, y - l, x, y + l * 0.7, w * m * 0.9); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = o0; }
/* a burst of flame out of a blow (star): a few tongues standing up out of a white-hot heart */
function hdStarW(x, y, S, C, u, n) { const k = 1 - u, gk = u < 0.16 ? 0.4 + 0.6 * u / 0.16 : u < 0.5 ? 1 : 1 - (u - 0.5) * 1.1, OFF = [0, -0.62, 0.58, -1.2, 1.15], LEN = [1.5, 1.0, 1.12, 0.6, 0.66];
  hdGlow(x, y, S * 1.6, C[2], 0.5 * k); if (u < 0.3) hdGlow(x, y, S * 0.9, '#ffffff', 0.9 * (1 - u / 0.3)); g.globalCompositeOperation = 'source-over';
  for (let i = (n || 3) - 1; i >= 0; i--) hdTongue(x + OFF[i] * S * 0.3, y + 1, S * LEN[i] * gk * 1.25, S * (i ? 0.42 : 0.56) * (0.5 + 0.5 * k), OFF[i] * S * 0.55 * gk, i * 2.3, C, u < 0.14 ? 1 : 0, u < 0.3 ? 1 : max(0, 1 - (u - 0.3) / 0.4), u > 0.45 ? 3 : 4); }
function hdBloom(x, y, S, C, u) { const k = (1 - u) ** 2, l = min(9, S * 0.55) * (0.5 + 0.5 * min(1, u / 0.1)), w = max(2.6, S * 0.3 * k);
  hdGlow(x, y, S * (0.9 + u * 0.5), C[2], 0.5 * k); if (u < 0.3) hdGlow(x, y, S * 0.5, '#ffffff', 0.8 * (1 - u / 0.3)); const o0 = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter';
  for (let pass = 0; pass < 2; pass++) { g.fillStyle = pass ? '#ffffff' : C[3]; g.globalAlpha = min(1, k * 2) * (pass ? 0.9 : 0.7); g.beginPath(); const m = pass ? 0.45 : 1; hdLens(x - l, y - l * 0.6, x + l, y + l * 0.6, w * m); hdLens(x - l * 0.6, y + l * 0.8, x + l * 0.6, y - l * 0.8, w * m * 0.8); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = o0; }
function fxhdBursts() { if (!fxhd()) return false; try { hdIn();
    for (const L2 of [sheets, bursts]) for (const b of L2) { const age = b.max - b.life, S = b.sz || clamp(round(b.r * 0.4), 8, 40), u = age / (!b.k && S >= 30 ? 0.36 : 0.25); if (u >= 1 || u < 0) continue;
      if (b.k === 'p' || !b.k && b.col === 3) hdMarkP(b.x, b.y, S, u); else if (b.k === 'b') hdSheet(b.x, b.y, b.a, S, b.C, u, b.n, b.sp);
      else if (b.k && b.a === -PI / 2) hdBloom(b.x, b.y, S, FXW[b.col] || FXW[0], u); else if (b.k) hdMarkW(b.x, b.y, b.a != null ? b.a : -PI / 2, S, FXW[b.col] || FXW[0], u, b.n || (S > 22 ? 5 : S > 14 ? 4 : 3));
      else hdStarW(b.x, b.y, S, FXW[b.col] || FXW[0], u, S > 22 ? 5 : S > 14 ? 4 : 3); }
    hdOut(); g.globalCompositeOperation = 'lighter'; } catch (e) { hdErr(e); } return true; }
/* shock rings: one clean ellipse that opens fast and thins as it goes, white when born */
function fxhdRings() { if (!fxhd()) return false; try { hdIn();
    for (const r of fxRings) { const u = 1 - r.life / r.max, rad = max(3, r.r * (1 - (1 - u) ** 2.6)), c = FXT[r.col] || FXT[0], ry = max(1, rad * r.flat), k = (1 - u) ** 1.6, lw = 1.7 + 3 * k; hdGlow(r.x, r.y, rad * 1.05, c[1], 0.16 * k, ry * 1.05); if (r.r < 44) { hdGlow(r.x, r.y, rad * 1.1, c[2], 0.34 * k, max(2, ry * 1.2)); continue; }
      g.globalCompositeOperation = 'lighter'; for (const [m, al, col] of [[3.2, 0.1, c[1]], [1.9, 0.2, c[1]], [1, 0.5, u < 0.2 ? '#ffffff' : c[2]], [0.5, 0.5, u < 0.3 ? '#ffffff' : c[2]]]) { g.globalAlpha = al * k; g.strokeStyle = col; g.lineWidth = lw * m; g.beginPath(); g.ellipse(r.x, r.y, rad, ry, 0, 0, PI * 2); g.stroke(); }
      g.globalCompositeOperation = 'source-over'; }
    hdOut(); } catch (e) { hdErr(e); } return true; }
/* ---------- particles ---------- */
/* blood and wet things are drops stretched along their flight with a dark rim; sparks and embers are small lights with a tail; dust is a soft puff;
   stone is a turning chip. Shapes of one colour are filled together. */
function fxhdParts() { if (!fxhd()) return false; try { hdIn(); const M = FXH.pm, A = FXH.pa, x0 = camX - 30, x1 = camX + W + 30; for (const v of M.values()) v.length = 0; for (const v of A.values()) v.length = 0; const RP = FXH.rp || (FXH.rp = []); RP.length = 0; let pv = null, pvL = null, pvIn = false;
    for (const p of parts) { const pp = pv, ppL = pvL, ppIn = pvIn; pv = p; pvL = null; pvIn = false; if (p._s === undefined) { p._s = 1; if (FXH.kl && FXH.kl.length) fxhdSeen(p); } if (p.x < x0 || p.x > x1 || p._cap || p._cut && time > p._cut) continue; const q = p.life / p.max;
      if (p.add) { let on = false; for (const h of heroes) if (abs(p.x - h.x) < 11 && p.y > h.y - 44 && p.y < h.y + 2 && h.st !== 'dead') { on = true; break; } if (on) continue; }
      else if (p.stick) { if (pp && pp.stick && pp.dc === p.dc && abs(p.max - p.life - pp.max + pp.life) < 1e-4 && (p.x - pp.x) ** 2 + (p.y - pp.y) ** 2 < 90) { if (ppIn) { if (ppL && ppL[ppL.length - 1] === pp) ppL.pop(); RP.push(p); } else RP.push(null, pp, p); pvIn = true; } else { /* loose drops shed by a flying body: one in three is kept, so a death is a few drops and not a storm of dots */ if (p._h === undefined) p._h = (FXH.pc = (FXH.pc | 0) + 1) % 3; if (p._h) continue; } }
      else if (p.a >= 1 && !p.cl && !p.tr) { if (p._h === undefined) p._h = (FXH.pc = (FXH.pc | 0) + 1) & 1; if (p._h) continue; }
      if (p.a < 1) { const r = (p.s + 1.5) * (1.1 + (1 - q) * 1.5); hdGlow(p.x, p.y, r, p.c, p.a * min(1, q * 1.8) * 0.9, r * 0.8, 'source-over'); continue; }
      const key = p.add ? (q > 0.8 ? '#ffffff' : q > 0.3 ? p.c : (p.dc || fxDark(p.c))) : p.c, m = p.add ? A : M; let L3 = m.get(key); if (!L3) m.set(key, L3 = []); L3.push(p); pvL = L3; }
    const shape = (p, gr) => { const q = p.life / p.max, vl = hypot(p.vx, p.vy), s = p.s * (q < 0.2 ? 0.6 : 1);
      if (p.stick || p.cl || p.tr) { const st = min(p.cl ? 2.4 : 3.4, 0.5 + vl / 110) * (p.tr || p.cl ? 1 : 0.5), ry = min(1.1, s * 0.3 + 0.22) + gr, rx = ry + min(2.6, st) * (0.6 + 0.4 * q); g.moveTo(p.x + rx, p.y); g.ellipse(p.x - (vl ? p.vx / vl : 0) * st * 0.5, p.y - (vl ? p.vy / vl : 0) * st * 0.5, rx, ry, Math.atan2(p.vy, p.vx), 0, PI * 2); }
      else { const r = (s * 0.42 + 0.2) * min(1, q * 2.4) + gr, an = p.x * 0.21 + p.y * 0.13, c = cos(an) * r, sn = sin(an) * r; g.moveTo(p.x + c * 1.25, p.y + sn * 1.25); g.lineTo(p.x - sn * 0.75 - c * 0.5, p.y + c * 0.75 - sn * 0.5); g.lineTo(p.x + sn * 0.6 - c * 0.7, p.y - c * 0.6 - sn * 0.7); g.closePath(); } };
    if (RP.length) { g.lineCap = 'round'; g.lineJoin = 'round'; for (let pass = 0; pass < 2; pass++) { let i = 0; while (i < RP.length) { let j = i + 1; while (j < RP.length && RP[j]) j++; const n = j - i - 1, P0 = RP[i + 1]; if (n >= 3) { g.strokeStyle = pass ? P0.c === P0.dc ? RP[i + 2].c : P0.c : fxDark(P0.dc || P0.c); g.lineWidth = pass ? 1.3 : 2.4; g.beginPath(); g.moveTo((P0.x * 2 + RP[i + 2].x) / 3, (P0.y * 2 + RP[i + 2].y) / 3); for (let k = i + 2; k < j - 1; k++) g.lineTo((RP[k - 1].x + RP[k].x + RP[k + 1].x) / 3, (RP[k - 1].y + RP[k].y + RP[k + 1].y) / 3); g.lineTo(RP[j - 1].x, RP[j - 1].y); g.stroke(); } i = j; } } }
    for (const [col, L3] of M) { if (!L3.length) continue; g.fillStyle = L3[0].dc ? fxDark(L3[0].dc) : fxDark(col); g.beginPath(); for (const p of L3) shape(p, 0.55); g.fill(); { const wet = L3[0].stick || L3[0].cl; g.fillStyle = col; g.globalAlpha = wet ? 1 : 0.55; } g.beginPath(); for (const p of L3) shape(p, 0); g.fill(); g.globalAlpha = 1; }
    g.globalCompositeOperation = 'lighter';
    for (const [col, L3] of A) { if (!L3.length) continue; g.fillStyle = col; g.beginPath(); for (const p of L3) { const q = p.life / p.max, vl = hypot(p.vx, p.vy) || 1, l = p.tr ? min(7, 1.5 + vl / 45) * (0.4 + 0.6 * q) : 0.8, w = (p.s * 0.5 + 0.7) * (0.5 + 0.5 * q); hdLens(p.x + p.vx / vl * 0.6, p.y + p.vy / vl * 0.6, p.x - p.vx / vl * l, p.y - p.vy / vl * l, w * 1.5, 0.22); } g.fill();
      for (const p of L3) { const q = p.life / p.max; if (q > 0.3) hdGlow(p.x, p.y, 2.2 + p.s, p.c, 0.3 * q); } }
    hdOut(); } catch (e) { hdErr(e); } return true; }

/* ---------- the ground answering a wave, speed streaks, rain, drifting embers ---------- */
function fxhdGmark(m) { if (!fxhd()) return false; try { hdIn(); const u = m.life / m.max, c = FXW[m.c] || FXW[0], age = m.max - m.life;
    /* a scorch: a thin glowing seam on the floor that cools and goes */
    { const k = min(1, u * 1.6), hot = u > 0.6 ? 1 : 0; g.globalAlpha = 0.75 * k; g.fillStyle = hot ? c[3] : c[2]; g.beginPath(); hdLens(m.x - 11, m.y + 0.6, m.x + 11, m.y + 0.6, 1.5); g.fill(); hdGlow(m.x, m.y, 12, c[2], 0.22 * k, 3); }
    if (m.sp) { const b = age - (m.dl || 0), sz = clamp(m.sp * 0.62, 7, 24); if (b >= 0 && b < 0.32) { const v = b / 0.32, k = 1 - v, gk = v < 0.2 ? v / 0.2 : 1 - (v - 0.2) * 0.9, sd = floor(m.x);
        if (m.c === 3) { /* holy light: one straight blade of light out of the floor */ const hg = sz * 2.1 * gk; g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, k * 1.6); g.fillStyle = '#ffd870'; g.beginPath(); hdLens(m.x, m.y, m.x, m.y - hg, sz * 0.3 * k + 0.5, 0.25); g.fill(); g.fillStyle = '#fff6d0'; g.beginPath(); hdLens(m.x, m.y, m.x, m.y - hg * 0.8, sz * 0.12 * k + 0.3, 0.25); g.fill(); hdGlow(m.x, m.y - 1, sz * 0.9, '#ffd870', 0.45 * k, sz * 0.4); }
        else { g.globalCompositeOperation = 'source-over'; hdTongue(m.x, m.y, sz * 1.9 * gk, sz * 0.55, (sd % 2 ? 1 : -1) * sz * 0.25, sd, c, v < 0.18 ? 1 : 0, min(1, k * 2.2), v > 0.6 ? 3 : 4); hdGlow(m.x, m.y - 1, sz * 0.9, c[2], 0.35 * k, sz * 0.4); } } }
    hdOut(); } catch (e) { hdErr(e); } return true; }
/* the accent of a heavy blow: a short burst of tapered streaks thrown on through the victim, along the blow. (The soft pulse at the screen edge is drawn in fxhdScreen.) */
function fxhdSpd(q, a) { if (!fxhd()) return false; try { hdIn(); const v = a / q.max, k = 1 - v, C = FXT[q.c] || FXT[0], d = q.d || 1; g.globalCompositeOperation = 'lighter';
    hdGlow(q.x, q.y, 26 + 30 * v, C[1], 0.4 * k * k);
    for (let pass = 0; pass < 2; pass++) { g.fillStyle = pass ? '#ffffff' : C[2]; g.globalAlpha = min(1, k * 1.8) * (pass ? 0.95 : 0.8); g.beginPath();
      for (let i = 1; i < 6; i++) { const an = [-0.62, -0.34, -0.14, 0.02, 0.2, 0.42, 0.7][i] * 0.8, len = [34, 58, 44, 92, 52, 70, 30][i], st = 10 + [6, 2, 12, 0, 9, 4, 14][i] + len * 1.5 * ease(min(1, v * 1.2)), l = len * (0.3 + 0.7 * min(1, v * 5)) * (1 - 0.6 * v), c2 = cos(an) * d, s2 = sin(an), w = (i === 3 ? 4.6 : 3) * (0.3 + 0.7 * k) * (pass ? 0.4 : 1) + 0.3;
        hdLens(q.x + c2 * st, q.y + s2 * st, q.x + c2 * (st + l), q.y + s2 * (st + l), w, 0.75); } g.fill(); }
    hdOut(); } catch (e) { hdErr(e); } return true; }
/* rain: the same drops, moved the same way (the same dice in the same order), drawn as fine slanting lines; a drop ends in a small crown on the floor */
function fxhdRain() { if (!fxhd()) return false; try { hdIn(); g.strokeStyle = g.fillStyle = T.rain; g.lineCap = 'round'; g.lineWidth = 0.55; g.globalAlpha = 0.8; g.beginPath(); const S = [];
    for (const r of rain) { r.y += r.v / 60; r.x -= r.v * 0.22 / 60; if (r.y > GY - r.l) { S.push(r.x); r.y = -VY - 8 - (round(r.x) * 7) % 40; r.x = random() * (W + 60); continue; } g.moveTo(r.x + 0.5, r.y); g.lineTo(r.x + 0.5 - (r.l + 2) * 0.22, r.y + r.l + 2); }
    g.stroke(); if (S.length) { g.lineWidth = 0.5; g.beginPath(); for (const x of S) { g.moveTo(x - 2.2, GY - 0.4); g.quadraticCurveTo(x - 1.6, GY - 2.2, x - 0.5, GY - 0.5); g.moveTo(x + 2.4, GY - 0.4); g.quadraticCurveTo(x + 1.6, GY - 2.6, x + 0.6, GY - 0.5); g.moveTo(x, GY - 2.2); g.lineTo(x, GY - 3); } g.stroke(); }
    hdOut(); } catch (e) { hdErr(e); } return true; }
function fxhdDrift(e, x, y) { if (!fxhd()) return false; const big = e.s > 14, col = e.s > 12 ? T.drift : T.ramp[8], sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.fillStyle = col; g.globalAlpha = 0.9; g.beginPath(); g.arc(x + 0.5, y - VY + 0.5, big ? 0.8 : 0.5, 0, PI * 2); g.fill(); if (e.s > 12) hdGlow(x + 0.5, y - VY + 0.5, big ? 2.6 : 1.8, col, 0.2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; return true; }

/* ---------- blood on the ground and the wall: the pixel path bakes its marks into the hall picture as before; here the same marks are kept as a short list
   and drawn smooth over the baked ones (a little larger, so nothing square shows): pools as lying lenses with a dark edge and a wet light, splats as drops, drips as beads on a thread ---------- */
function hdDecReset() { const k = typeof soakD !== 'undefined' ? soakD : null; if (FXH.key !== k) { FXH.key = k; FXH.dec.length = 0; FXH.drips.length = 0; FXH.pools.length = 0; FXH.poolOf = new WeakMap(); } }
{ const rec = { r: null, c: '#000', set fillStyle(v) { this.c = v; this.r.fillStyle = v; }, get fillStyle() { return this.c; }, fillRect(x, y, w, h) { this.r.fillRect(x, y, w, h); if (FXH.dec.length > 260) FXH.dec.splice(0, 40); FXH.dec.push({ x: x + w / 2, y: y + h / 2, w, h, c: this.c }); } };
  const wrapRec = f0 => function () { hdDecReset(); const real = hc; if (!real || real === rec) return f0.apply(this, arguments); rec.r = real; hc = rec; try { return f0.apply(this, arguments); } finally { hc = real; } };
  if (typeof gore === 'function') gore = wrapRec(gore);
  if (typeof soakAt === 'function') { const s0 = soakAt; soakAt = function () { const cur = hc; if (cur === rec) hc = rec.r; try { return s0.apply(this, arguments); } finally { hc = cur; } }; }
  if (typeof poolDraw === 'function') { const p0 = poolDraw; poolDraw = function (bp, dry) { hdDecReset(); let r = FXH.poolOf.get(bp); if (!r) { r = { x: bp.x, w: 0, dry: 0 }; FXH.poolOf.set(bp, r); if (FXH.pools.length > 60) FXH.pools.shift(); FXH.pools.push(r); } r.w = bp.w; r.dry = dry ? 1 : 0; return p0.apply(this, arguments); }; }
  if (typeof dripAdd === 'function') { const d0 = dripAdd; dripAdd = function (x, y, len, c, h) { const n0 = drips.length, r = d0.apply(this, arguments); if (drips.length > n0) { hdDecReset(); const d = drips[drips.length - 1]; if (FXH.drips.length > 110) FXH.drips.shift(); FXH.drips.push({ x: d.x, y: d.y, len: d.len, t0: time, c: d.c, h: d.h }); } return r; }; } }
function fxGround(cx) { if (!fxhd() || state !== 'play') return; hdWhirl(0, cx); try { hdDecReset(); const D = FXH.dec, P = FXH.pools, DR = FXH.drips, x0 = cx - 20, x1 = cx + W + 20; if (!D.length && !P.length && !DR.length && !(typeof soak !== 'undefined' && soak)) return; hdIn(); g.save(); g.translate(-cx, 0);
    /* soaked earth: a wet dark band along the floor edge where blood has run in */
    if (typeof soak !== 'undefined' && soak) { const a = max(0, floor(x0)), b = min(soak.length - 1, Math.ceil(x1)); for (let pass = 0; pass < 2; pass++) { g.fillStyle = pass ? '#a81420' : '#4a060c'; g.beginPath(); let run = -1;
          for (let px = a; px <= b + 1; px++) { const on = px <= b && (soak[px] >= 0.25 || soak[px - 1] >= 0.25 || soak[px + 1] >= 0.25 || soak[px - 2] >= 0.25 || soak[px + 2] >= 0.25); if (on && run < 0) run = px; else if (!on && run >= 0) { const e = px, gr = pass ? 0 : 0.5; g.moveTo(run - 1 - gr, GY - 0.35 - gr * 0.6); g.lineTo(e + 1 + gr, GY - 0.35 - gr * 0.6); for (let k = e; k >= run; k--) { const kk = min(b, k), v = max(soak[kk] || 0, soak[kk - 1] || 0, soak[kk + 1] || 0), d = 1 + min(2, 1 + floor(v)) + 0.45 + gr * 0.8, ed = min(1, (k - run + 1) / 2.5, (e - k + 0.5) / 2.5); g.lineTo(k + 0.5, GY + d * (0.4 + 0.6 * ed)); } g.closePath(); run = -1; } }
          g.fill(); } }
    /* pools */
    for (let pass = 0; pass < 4; pass++) { let any = 0; for (const p of P) { if (p.x < x0 - 40 || p.x > x1 + 40 || p.w < 2 || (pass === 3 && p.dry)) continue; const rx = p.w / 2 + 1.6, ry = 1.7 + min(1.1, p.w / 26); if (!any) { g.beginPath(); any = 1; }
        if (pass === 0) { g.moveTo(p.x + rx + 0.7, GY + 1); g.ellipse(p.x, GY + 1, rx + 0.7, ry + 0.6, 0, 0, PI * 2); } else if (pass === 1) { g.moveTo(p.x + rx, GY + 1); g.ellipse(p.x, GY + 1, rx, ry, 0, 0, PI * 2); } else if (pass === 2) { g.moveTo(p.x + rx * 0.82, GY + 0.8); g.ellipse(p.x - rx * 0.04, GY + 0.8, rx * 0.82, ry * 0.6, 0, 0, PI * 2); } else { g.moveTo(p.x - rx * 0.2, GY + 0.35); g.ellipse(p.x - rx * 0.36, GY + 0.35, max(0.8, rx * 0.16), 0.32, 0, 0, PI * 2); } }
      if (any) { g.fillStyle = pass === 0 ? '#240206' : pass === 1 ? '#6a0a12' : pass === 2 ? '#a81420' : '#ff8a78'; g.globalAlpha = pass === 3 ? 0.8 : 1; g.fill(); g.globalAlpha = 1; } }
    for (const p of P) if (p.dry && p.x > x0 - 40 && p.x < x1 + 40 && p.w >= 2) { g.fillStyle = '#1c0306'; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(p.x, GY + 1, p.w / 2 + 1.6, 1.7 + min(1.1, p.w / 26), 0, 0, PI * 2); g.fill(); g.globalAlpha = 1; }
    /* splats and smears */
    if (D.length) { const M = FXH.cl; for (const v of M.values()) v.length = 0; for (const d of D) { if (d.x < x0 || d.x > x1) continue; let L3 = M.get(d.c); if (!L3) M.set(d.c, L3 = []); L3.push(d); }
      for (let pass = 0; pass < 2; pass++) for (const [col, L3] of M) { if (!L3.length) continue; g.fillStyle = pass ? col : fxDark(col); g.beginPath(); for (const d of L3) { const rx = d.w * 0.72 + 0.25 + (pass ? 0 : 0.5), ry = d.h * 0.72 + 0.25 + (pass ? 0 : 0.5); g.moveTo(d.x + rx, d.y); g.ellipse(d.x, d.y, rx, ry, 0, 0, PI * 2); } g.fill(); } }
    /* drips: a thread that grows with a bright bead leading */
    if (DR.length) { g.lineCap = 'round'; for (let pass = 0; pass < 3; pass++) { g.beginPath(); let col = null; for (const d of DR) { if (d.x < x0 || d.x > x1) continue; const n = min(d.len, (time - d.t0) / 0.045 + 1); if (n < 1) continue; if (pass < 2) { g.moveTo(d.x + 0.5, d.y + 0.2); g.lineTo(d.x + 0.5, d.y + n - 0.4); } else { g.moveTo(d.x + 1.35, d.y + n - 0.5); g.arc(d.x + 0.5, d.y + n - 0.5, 0.85, 0, PI * 2); } col = d; }
        if (col) { if (pass < 2) { g.strokeStyle = pass ? col.c : fxDark(col.c); g.lineWidth = pass ? 1.25 : 2.2; g.stroke(); } else { g.fillStyle = col.h; g.fill(); } } } }
    g.restore(); hdOut(); } catch (e) { try { g.restore(); } catch (x) { } hdErr(e); } }

/* ---------- the heroes' own shapes: light-cut smears, heavy crescents, the ultimate's mantle and eruption, the paladin's light ---------- */
{ const o = { arc: UXF.arc, thr: UXF.thr, cut: UXF.cut, aurB: UXB.aur, cutB: UXB.cut, aur: UXF.aur, gey: UXF.gey, sky: UXF.sky, ring: UXF.ring, lit: UXF.lit };
  const pal = (q, h) => q.p ? UXP : h && h.wrath > 0 ? UXW : UXD, guard = (f0, f1) => function (q, a, u, pass, h) { if (!fxhd()) return f0 ? f0(q, a, u, pass, h) : undefined; try { hdIn(); f1(q, a, u, pass, h); hdOut(); } catch (e) { try { g.restore(); } catch (x) { } hdErr(e); } };
  UXF.arc = guard(o.arc, (q, a, u, pass, h) => { if (!pass) return; const s = wClock(q, h), p = s - q.ct; if (p > 0.15) return; const hd = clamp(ease(clamp(s / q.ct, 0, 1)) + 0.12, 0, 1), v = max(0, p / 0.15);
    hdClip(q.gy); hdCresDraw(q, hd * ease(v) * 0.9, hd, q.w * (1 - 0.45 * v), pal(q, h), 1 - v * v, -1); g.restore(); });
  UXF.thr = guard(o.thr, (q, a, u, pass, h) => { if (!pass) return; const s = wClock(q, h), p = s - q.ct; if (p > 0.12) return; const C = pal(q, h), hd = clamp(ease(clamp(s / q.ct, 0, 1)) + 0.1, 0, 1), v = max(0, p / 0.12), k = 1 - v, L = q.r * hd, x0 = q.x + q.f * L * 0.75 * v, x1 = q.x + q.f * L, y = q.y;
    hdClip(q.gy); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16 * k; g.fillStyle = C[2]; g.beginPath(); hdLens(x0, y, x1 + q.f * 3, y, 13, 0.8); g.fill(); g.globalCompositeOperation = 'source-over';
    for (let pass2 = 0; pass2 < 4; pass2++) { g.globalAlpha = k * (pass2 ? 1 : 0.6); g.fillStyle = pass2 === 3 ? '#ffffff' : C[pass2 === 0 ? 0 : pass2 + 1]; g.beginPath(); const w = [7.5, 6, 3.4, 1.3][pass2] * (0.5 + 0.5 * k); hdLens(x0, y, x1, y, w, 0.82); if (pass2 === 1 || pass2 === 2) { hdLens(x0 + q.f * L * 0.2, y - 5, x1 - q.f * 14, y - 5, w * 0.3, 0.8); hdLens(x0 + q.f * L * 0.2, y + 5, x1 - q.f * 14, y + 5, w * 0.3, 0.8); } g.fill(); } g.restore(); });
  const cut = (q, a, u, pass) => { const sq = q.sq || 1; if (sq === 1 && !pass) return; const hd = min(1, (a + 0.017) / 0.05), v = clamp((a - 0.1) / 0.2, 0, 1); hdClip(q.gy); hdCresDraw(q, hd * ease(v) * 0.92, hd, (sq < 1 ? 22 : 19) * (1 - 0.5 * v), q.p ? UXP : UXD, a < 0.14 ? 1 : max(0, 1 - ((a - 0.14) / 0.16) ** 1.5), sq < 1 ? pass : -1); g.restore(); };
  UXF.cut = guard(o.cut, cut); UXB.cut = guard(o.cutB, cut);
  /* the mantle: five tall tongues of dark flame at his back, climbing, burning, flaring before the last blow, sinking; in front only the light on the blade */
  const MT = [[0, 98, 30, 3], [-21, 70, 24, -17], [22, 74, 24, 19], [-40, 40, 17, -20], [41, 43, 17, 21]];
  const aur = (q, a, u, pass, h) => { const C = UXD, X = h.x, Y = q.y; a = h.st === 'burst' ? h.t - 0.5 : max(1.02, a - 0.6); if (a < 0 || a > 1.4) return;
    if (!pass) { const gk = a < 0.1 ? 0.3 + 7 * a : a < 0.7 ? 1 : a < 0.8 ? 1 + (a - 0.7) * 2.2 : a < 0.9 ? 1.22 : a < 1.0 ? 1.22 - (a - 0.9) * 2.2 : max(0.1, 1 - (a - 1.0) * 2.6), al = a > 1.15 ? max(0, 1 - (a - 1.15) / 0.25) : 1;
      hdClip(null); hdGlow(X, Y - 2, 70 * gk, C[2], 0.3 * al, 10); for (let i = MT.length - 1; i >= 0; i--) { const m = MT[i]; hdTongue(X + m[0], Y + 1, m[1] * gk * (0.94 + 0.06 * sin(time * 11 + i * 2.1)), m[2], m[3] * gk, i * 1.9, C, 0, al, a > 1.2 ? 2 : a > 1.02 ? 3 : 4); }
      hdBed(X - 56 * min(1, gk), X + 56 * min(1, gk), Y, 13 * gk, C, al, 1); g.restore(); return; }
    const b = h.bw; if (!b || h.st !== 'burst' || a > 1.25) return; const dx = b[2] - b[0], dy = b[3] - b[1], fl = a > 0.74 && a < 0.92 ? 1 : 0;
    if (a < 0.14) { const e = min(1, a / 0.1); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#ffffff'; g.globalAlpha = 0.9; g.beginPath(); hdLens(b[0], b[1], b[0] + dx * e, b[1] + dy * e, 2.2, 0.8); g.fill(); hdGlow(b[0] + dx * e, b[1] + dy * e, 9, '#ffb0d0', 0.9); }
    for (let k = 0; k < 5; k++) { const t = (k + 0.5) / 5; hdGlow(b[0] + dx * t, b[1] + dy * t, 7 + fl * 5 + 1.5 * sin(time * 13 + k), fl ? '#ffb0d0' : '#e02a6a', 0.2 + fl * 0.3); } };
  UXB.aur = guard(o.aurB, aur); UXF.aur = guard(o.aur, aur);
  /* the floor tears open: three tongues where the blade went in, then single tongues running out along the seam, ahead and behind */
  const gey = (q, a, u, pass) => { if (pass) return; const C = UXD, f = q.f, Y = q.y, env = b => b < 0.07 ? ease((b + 0.017) / 0.087) : b < 0.3 ? 1 : b < 0.6 ? 1 - (b - 0.3) * 1.5 : 0.55 - (b - 0.6) * 0.6, fade = b => b < 0.55 ? 1 : max(0, 1 - (b - 0.55) / 0.4);
    hdClip(null); const reach = min(1, a / 0.25), bal = fade(a * 0.9); hdGlow(q.x + f * 40 * reach, Y - 2, 150 * reach, C[2], 0.3 * bal, 11);
    for (let i = 7; i >= 0; i -= 1) { const bk = i > 4, j = bk ? i - 5 : i; if (!bk && j % 2 === 1 && j < 4) continue; const x = q.x + (bk ? -f * (74 + j * 28) : f * (40 + j * 30)), Hm = bk ? [50, 38, 26][j] : [86, 72, 58, 46, 34][j], w = bk ? [13, 11, 8][j] : [20, 18, 15, 12, 10][j], b = a - (bk ? 0.03 + j * 0.05 : j * 0.045); if (b < 0) continue; const gk = env(b), al = fade(b); if (!(al > 0.02)) continue;
      hdTongue(x, Y + 1 - max(0, b - 0.55) * 60, Hm * gk, w * 1.5 * (b < 0.3 ? 1 : 0.8), (bk ? -f : f) * Hm * gk * 0.22, i * 5.3, C, b < 0.07 ? 1 : 0, al, b > 0.55 ? 3 : 4); }
    { const gk = env(a), al = fade(a); if (a < 0.12) hdGlow(q.x, Y - 6, 36, '#ffffff', 0.8 * (1 - a / 0.12), 17);
      for (const m of [[-17 * f, 70, 24, -18], [17 * f, 78, 24, 20], [0, 106, 34, 5]]) hdTongue(q.x + m[0], Y + 1 - max(0, a - 0.6) * 50, m[1] * gk, m[2] * (a < 0.3 ? 1 : 0.8), m[3] * f * gk, m[0] * 0.3, C, a < 0.08 ? 1 : 0, al, a > 0.6 ? 3 : 4); }
    { const xa = q.x - f * 130 * reach, xb = q.x + f * 190 * reach; hdBed(min(xa, xb), max(xa, xb), Y, 12 * env(a * 0.8), C, bal, 2); }
    g.restore(); };
  UXB.gey = guard(null, gey); UXF.gey = guard(o.gey, () => { });
  /* the paladin's judgement: a shaft of light that opens and closes, a ring running out over the floor, straight blades of light standing up from it */
  UXF.sky = guard(o.sky, (q, a, u) => { const X = q.x, op = a < 0.45 ? ease(a / 0.45) : u < 0.22 ? ease(u / 0.22) : 1, y0 = UXT + 26, cool = u < 0.22 ? 0.6 : 1, hw = y => (14 + (y - UXT) * 0.17) * op; if (!(op > 0.14)) return;
    hdClip(null); g.globalCompositeOperation = 'lighter'; for (const [k, al, col] of [[1, 0.16, '#c88a1c'], [0.62, 0.2, '#ffd870'], [0.26, 0.34, '#fff6d0'], [0.1, 0.22, '#ffffff'], [0.05, 0.3, '#ffffff']]) { g.globalAlpha = al * cool * (0.4 + 0.6 * op); g.fillStyle = col; g.beginPath(); g.moveTo(X - hw(y0) * k, y0); g.lineTo(X + hw(y0) * k, y0); g.lineTo(X + hw(GY) * k, GY); g.lineTo(X - hw(GY) * k, GY); g.closePath(); g.fill(); }
    for (let k = -3; k <= 3; k++) { if (!k) continue; const dx = k * 9; for (let y = GY - 14 - (time * 46 + k * k * 11) % 44; y > y0 + 16; y -= 44) if (abs(dx) < hw(y) - 3) hdGlow(X + dx, y, 1.7, '#fff6d0', 0.5 * op * cool * min(1, (GY - y) / 40), 5.5); }
    hdGlow(X, GY - 1, hw(GY) * 1.7, '#ffd870', 0.55 * op * cool, 7); hdGlow(X, y0 + 2, 34 * op, '#fff6d0', 0.5 * op * cool, 5); g.restore(); });
  UXF.ring = guard(o.ring, (q, a, u) => { const X = q.x, Y = q.y, rx = 26 + 150 * ease(min(1, a / 0.5)), ry = rx * 0.15, al = u > 0.2 ? 1 : u / 0.2, lw = a < 0.5 ? 4.5 - 5 * a : 2 * al + 0.4;
    hdClip(null); g.globalCompositeOperation = 'lighter'; if (a < 0.1) { g.globalAlpha = 1 - a / 0.1; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, PI * 2); g.fill(); }
    g.globalAlpha = 0.3 * al; g.strokeStyle = '#c88a1c'; g.lineWidth = lw + 3; g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, PI * 2); g.stroke(); g.globalAlpha = al; g.strokeStyle = a < 0.5 ? '#fff6d0' : '#ffd870'; g.lineWidth = lw; g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, PI * 2); g.stroke();
    if (a > 0.08) { g.fillStyle = '#fff6d0'; g.globalAlpha = 0.85 * al; g.beginPath(); for (let i = 0; i < 8; i++) { const an = i / 8 * PI * 2 + 0.26, px = X + cos(an) * rx * 0.94, py = Y + sin(an) * ry * 0.94, hg = (a < 0.5 ? 6 : 12 + 2 * sin(time * 9 + i)) * al; hdLens(px, py, px, py - hg, 1.5, 0.3); } g.fill(); } g.restore(); });
  UXF.lit = guard(o.lit, (q, a, u, pass) => { if (!pass) return; const Y = q.y; hdClip(null); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) { const j = i >> 1, s = i & 1 ? -1 : 1, x = q.x + (s > 0 ? 34 + j * 36 : -q.f * [28, 100, 136, 172][j]), b = a - j * 0.05, Hm = [74, 58, 44, 30][j], w = [7, 6, 5, 4][j]; if (b < 0) continue; const hg = Hm * (b < 0.06 ? (b + 0.017) / 0.077 : 1), k = b < 0.34 ? 1 : b < 0.6 ? 1 - (b - 0.34) * 2.4 : 0.38, al = b < 0.6 ? 1 : max(0, 1 - (b - 0.6) / 0.45);
      for (const [m, c, aa] of [[1, '#c88a1c', 0.3], [0.6, '#ffd870', 0.5], [0.2, b < 0.06 ? '#ffffff' : '#fff6d0', 0.9]]) { g.globalAlpha = aa * al; g.fillStyle = c; g.beginPath(); hdLens(x, Y, x, Y - hg - 6, w * 2.2 * m * k + 0.3, 0.22); g.fill(); } hdGlow(x, Y - 1, w * 2.4, '#ffd870', 0.5 * al * k, 3.5); }
    g.restore(); }); }
/* the old figure's weapon trail: the path of the tip as one tapering ribbon of light */
if (typeof trailDraw === 'function') { const t0 = trailDraw; trailDraw = function (h, C) { if (!fxhd()) return t0.apply(this, arguments); const S = h.tr; if (!S || S.length < 3 || WH || BO) return; let i0 = 0; for (let i = 0; i < S.length; i++) if (S[i].cut) i0 = i; const n = S.length - i0, m = S[S.length - 1].m; if (n < 3 || !(m > 0.45)) return;
    try { const P = []; for (let i = i0; i < S.length; i++) { const s = S[i]; P.push(s.x + s.F * (s.hx + cos(s.a) * (s.b1 - 1)) - camX, s.y + s.hy + sin(s.a) * (s.b1 - 1)); } if (abs(P[0] - P[n * 2 - 2]) + abs(P[1] - P[n * 2 - 1]) < 8) return; hdIn(); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
      for (let i = 1; i < n; i++) { const v = i / (n - 1); for (const [w, c, al] of [[5, C[1], 0.16], [2.6, C[1], 0.5], [1, C[2], 0.9]]) { g.globalAlpha = al * v * min(1, m); g.strokeStyle = c; g.lineWidth = w * (0.25 + 0.75 * v); g.beginPath(); g.moveTo(P[i * 2 - 2], P[i * 2 - 1]); g.lineTo(P[i * 2], P[i * 2 + 1]); g.stroke(); } } hdOut(); } catch (e) { hdErr(e); } }; }

/* ---------- the rim flash: instead of turning a struck hero into a white cut-out, a hard light runs along the edge of his own picture on the side the
   blow came from, over a short lift of the whole figure. fxhdRim(h, picture, source rect, place on the canvas) is called by whoever has just drawn him. ---------- */
function fxhdRimK(h, wIn) { if (!fxhd() || !h) return 0; return h.st === 'hurt' && h.t < 0.1 ? 1 - h.t / 0.1 : wIn > 0.8 && wIn < 0.9 ? 1 : 0; }
function fxhdRim(h, src, sx, sy, sw, sh, dx, dy, dw, dh, k, col, dir) { if (!(k > 0.02) || !(sw > 0) || !(sh > 0)) return; try { const pd = 4, cw = Math.ceil(sw) + pd * 2, chh = Math.ceil(sh) + pd * 2, sc = sw / dw; let c = FXH.rc; if (!c || c.width < cw || c.height < chh) { c = FXH.rc = mk(max(cw, c ? c.width : 0), max(chh, c ? c.height : 0)); FXH.rx = c.getContext('2d'); }
    const x = FXH.rx, th = 1.7 * sc, d = dir || (h.st === 'hurt' ? (h.vx > 0 ? -1 : 1) : (h.face || 1)); if (!col) col = h.st === 'hurt' ? '#ffe4dc' : h.id ? '#fff6d0' : '#ffb0d0'; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'copy'; x.globalAlpha = 1; x.drawImage(src, sx, sy, sw, sh, pd, pd, sw, sh); x.globalCompositeOperation = 'source-in'; x.fillStyle = col || '#ffe4dc'; x.fillRect(0, 0, cw, chh);
    const sm = g.imageSmoothingEnabled, ga = g.globalAlpha, go = g.globalCompositeOperation; g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18 * k; g.drawImage(c, 0, 0, cw, chh, dx - pd / sc, dy - pd / sc, cw / sc, chh / sc);
    x.globalCompositeOperation = 'destination-out'; x.drawImage(src, sx, sy, sw, sh, pd - d * th, pd + th * 0.7, sw, sh); g.globalAlpha = min(1, k * 1.5); g.drawImage(c, 0, 0, cw, chh, dx - pd / sc, dy - pd / sc, cw / sc, chh / sc);
    g.globalAlpha = ga; g.globalCompositeOperation = go; g.imageSmoothingEnabled = sm; } catch (e) { hdErr(e); } }
/* the old pixel figures get the same rim from their own body picture (the 3D figures call fxhdRim themselves, right after they draw) */
if (typeof drawHero === 'function' && typeof heroBody === 'function') { const d0 = drawHero; drawHero = function (hh, bodyOnly) { const r = d0.apply(this, arguments); if (bodyOnly || !fxhd()) return r; const h = hh && hh.st ? hh : H0; if (!h || (h.id ? window.P3D : window.W3D)) return r;
    const k = h.st === 'hurt' && h.t < 0.1 ? 1 - h.t / 0.1 : 0; if (k > 0) try { const e = heroBody(h); fxhdRim(h, e.c, 0, 0, e.c.width, e.c.height, e.x, e.y, e.c.width, e.c.height, k); } catch (e) { hdErr(e); } return r; }; }

/* ---------- screen: the hurt edge, low health and the finisher's pulse as soft vignettes instead of dithered frames ---------- */
function hdVig(col) { let c = FXH.vg && FXH.vg[col]; if (c) return c; c = mk(160, 90); const x = c.getContext('2d'), k = finCol(col).k, gr = x.createRadialGradient(80, 46, 30, 80, 46, 98); gr.addColorStop(0, 'rgba(' + k + ',0)'); gr.addColorStop(0.55, 'rgba(' + k + ',0.16)'); gr.addColorStop(1, 'rgba(' + k + ',0.95)'); x.fillStyle = gr; x.fillRect(0, 0, 160, 90); (FXH.vg || (FXH.vg = {}))[col] = c; return c; }
function fxhdScreen(lv) { if (!FXHD || HIRES_NOW <= 1) return false; try { const sm = main.imageSmoothingEnabled, hh = H - (FIN.cut | 0); main.imageSmoothingEnabled = true; main.globalCompositeOperation = 'source-over';
    if (lv) { main.globalAlpha = [0, 0.3, 0.46, 0.66][lv]; main.drawImage(hdVig('#b00e18'), 0, 0, W, hh); }
    let fp = 0, fc = 0; if (typeof ufx !== 'undefined') for (const q of ufx) if (q.k === 'spd') { const k = q.life / q.max; if (k > fp) { fp = k; fc = q.c; } }
    if (fp > 0) { main.globalAlpha = 0.5 * fp; main.drawImage(hdVig('#04020a'), 0, 0, W, hh); main.globalCompositeOperation = 'lighter'; main.globalAlpha = 0.16 * fp; main.drawImage(hdVig(fc === 3 ? '#c88a1c' : '#a01450'), 0, 0, W, hh); main.globalCompositeOperation = 'source-over'; }
    main.globalAlpha = 1; main.imageSmoothingEnabled = sm; } catch (e) { hdErr(e); } return true; }
function fxhdWrath() { if (!FXHD || HIRES_NOW <= 1) return false; try { const yb = H - (FIN.cut | 0), sm = main.imageSmoothingEnabled; let any = 0;
    for (let i = 0; i < heroes.length; i++) { const h = heroes[i]; if (!h || h.st === 'dead' || !(h.wrath > 0)) continue; const C = FINWF[h.id ? 1 : 0], sh = clamp(h.wrath / (h.wrathMax || 8), 0, 1), sl = (h.slot ?? i) ? 1 : 0, pu = h.wrath < 2 ? 0.55 + 0.45 * sin(time * 14) : 0.85 + 0.15 * sin(time * 3.1 + i), r = 80 + 60 * sh;
      if (!any) { any = 1; main.imageSmoothingEnabled = true; main.globalCompositeOperation = 'lighter'; }
      for (let sd = 0; sd < 2; sd++) { if (heroes.length > 1 && sd !== sl) continue; const x = sd ? W : 0; main.globalAlpha = 0.62 * pu; main.drawImage(hdSp(C[2]), x - r * 1.5, yb - r * 0.9, r * 3, r * 1.8); main.globalAlpha = 0.5 * pu; main.drawImage(hdSp(C[3]), x - r * 0.8, yb - r * 0.5, r * 1.6, r); } }
    if (any) { main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; main.imageSmoothingEnabled = sm; } } catch (e) { hdErr(e); } return true; }
/* the F8 label, under the F3 one */
{ const r3 = render; render = function () { const r = r3.apply(this, arguments);
    if (FXH.lab) { if (performance.now() >= FXH.labT) FXH.lab = ''; else if (typeof hfText === 'function' && typeof HF5 !== 'undefined') try { const og = g; g = main; main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; const w = hfW(HF5, FXH.lab) + 12, x = (W - w) >> 1; main.fillStyle = '#050308'; main.fillRect(x, 76, w, 15); main.fillStyle = '#c8963c'; main.fillRect(x, 76, w, 1); main.fillRect(x, 90, w, 1); hfText(HF5, FXH.lab, W >> 1, 80, '#ffe6a0', 1, 3); main.restore(); g = og; } catch (e) { } }
    return r; }; }
{ const b0 = drawBursts, r0 = drawRings, p0 = drawParts; drawBursts = function () { if (!fxhdBursts()) return b0.apply(this, arguments); }; drawRings = function () { if (!fxhdRings()) return r0.apply(this, arguments); }; drawParts = function () { if (!fxhdParts()) return p0.apply(this, arguments); }; }
/* soft contact shadows: the light pass hands its shadow list over (FXH.sh) instead of stamping stepped black ellipses; drawn after the light map, lighter and falling off, smaller and fainter with height */
function fxhdShadows() { const S = FXH.sh; FXH.sh = null; if (!S || !S.length) return; try { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; for (let i = 0; i < S.length; i += 5) { const rx = S[i + 2] * 1.25, lift = S[i + 4]; hdGlow(S[i], S[i + 1] + 0.6, rx, '#000000', S[i + 3] * 0.5, 2.4 + rx * 0.08 * (1 - lift), 'source-over'); hdGlow(S[i], S[i + 1] + 0.4, rx * 0.55, '#000000', S[i + 3] * 0.34 * (1 - lift), 1.5, 'source-over'); } g.imageSmoothingEnabled = sm; } catch (e) { hdErr(e); } }
function fxhdSoul(s) { if (!fxhd()) return false; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; hdGlow(s.x, s.y, 7, '#6ee6d2', 0.6); hdGlow(s.x, s.y, 2.6, '#ffffff', 0.95); g.imageSmoothingEnabled = sm; g.globalCompositeOperation = 'source-over'; return true; }
/* damage numbers (js/hud.js hudNums, swapped in at the first frame because that file loads later): smooth numerals with a dark edge that punch in, drift and fade */
function fxhdNums() { if (!fxhdOn() || typeof HUD === 'undefined') return false; HUD.numsDone = true; const N = HUD.nums; if (!N || !N.length) return true; try { const cx = round(camX) + round(kickX), zy = round(kickY) + VY, sm = g.imageSmoothingEnabled, rc = FXH.nrc || (FXH.nrc = []); rc.length = 0; g.imageSmoothingEnabled = true; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) for (const n of N) { let s = n._s; if (s === undefined) { s = n._s = String(n.v).toUpperCase(); n._k = s.indexOf('XP') >= 0 ? 2 : /^[0-9+\-!]+$/.test(s) ? 1 : 0; } if ((n._k === 2) !== (pass === 1)) continue;
      const age = n.max - n.life, u = age / n.max, xp = n._k === 2, big = !!n.big, px = xp ? 6.5 : big ? 12.5 : n._k === 1 ? 9.5 : 7.5, pop = age < 0.1 ? 1 + 0.4 * (1 - age / 0.1) : 1, X = n.x - cx; let Y = n.y + zy; if (X < -40 || X > W + 40 || Y < -20 || Y > H + 10) continue;
      g.font = '800 ' + (px * pop).toFixed(2) + 'px "Trebuchet MS", "Segoe UI", Verdana, sans-serif'; const bw = s.length * px * 0.62 + 2, bh = px + 2; if (pass) for (let t = 0; t < 7; t++) { let hit = false; for (let j = 0; j < rc.length; j += 4) if (abs(X - rc[j]) * 2 < bw + rc[j + 2] && abs(Y - bh / 2 - rc[j + 1]) * 2 < bh + rc[j + 3]) { hit = true; break; } if (!hit) break; Y -= 8; } rc.push(X, Y - bh / 2, bw, bh);
      const oc = big && n._k === 1 ? '#3a0408' : '#050308';
      if (u > 0.72) { const sc = max(1, HIRES_NOW | 0), w = Math.ceil(bw + 12), hh = Math.ceil(bh + 10); let cv = n._cv; if (!cv || n._sc !== sc) { cv = n._cv = mk(w * sc, hh * sc); n._sc = sc; const x = cv.getContext('2d'); x.setTransform(sc, 0, 0, sc, 0, 0); x.font = '800 ' + px.toFixed(2) + 'px "Trebuchet MS", "Segoe UI", Verdana, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.strokeStyle = oc; x.lineWidth = px * 0.3; x.strokeText(s, w / 2, hh - 5.6); x.fillStyle = n.c; x.fillText(s, w / 2, hh - 6); }
        const k = max(0, 1 - (u - 0.72) / 0.28); g.globalAlpha = k * k; g.drawImage(cv, X - w / 2, Y - (hh - 6) - (1 - k) * 3, w, hh); continue; }
      g.globalAlpha = 1; g.strokeStyle = oc; g.lineWidth = px * 0.3; g.strokeText(s, X, Y + 0.4); g.fillStyle = age < (big ? 0.13 : 0.08) ? '#ffffff' : n.c; g.fillText(s, X, Y); }
    g.globalAlpha = 1; g.imageSmoothingEnabled = sm; } catch (e) { hdErr(e); } return true; }
{ const r4 = render; render = function () { if (!FXH.hn && typeof hudNums === 'function') { FXH.hn = 1; const n0 = hudNums; hudNums = function () { if (!fxhdNums()) return n0.apply(this, arguments); }; } return r4.apply(this, arguments); }; }
function hdWhirl(pass, cx) { if (typeof VIRV === 'undefined' || typeof spinAng !== 'function') return; for (const h of heroes) { if (h.id || h.st !== 'skill' || h.skill !== 'virvel' || h.t < VIRV.coil || h.t > VIRV.end + 0.1) continue; try { hdIn(); g.save(); if (cx) g.translate(-cx, 0);
      const th = spinAng(min(h.t, VIRV.end)), q = virvAt(th), f = h.sf || h.face || 1, C = h.wrath > 0 ? UXW : UXD, al = h.t > VIRV.end ? max(0, 1 - (h.t - VIRV.end) / 0.1) : min(1, (h.t - VIRV.coil) / 0.06), cy = h.y + q[0] * 0.55 - 14;
      for (let k = 0; k < 2; k++) hdCresDraw({ x: h.x, y: cy, r: 54 - k * 6, f, a0: th + k * PI - 2.3, a1: th + k * PI + 0.1, sq: 0.27 }, 0, 1, k ? 8 : 13, C, al * (k ? 0.55 : 1), pass);
      if (pass && h.onG) for (let k = 0; k < 5; k++) { const an = th - 0.5 - k * 0.55, s2 = sin(an); hdGlow(h.x + cos(an) * f * (46 + k * 3), h.y - 2 - k * 1.2 + s2 * 3, 6 + k * 1.6, T.ramp[6], 0.2 * al * (1 - k / 6), 3 + k, 'source-over'); }
      g.restore(); hdOut(); } catch (e) { try { g.restore(); } catch (x) { } hdErr(e); } } }
/* loot (js/loot.js loads later: swapped in at the first frame): the glint on a pick-up and the landing glint as a soft four-point star */
function hdStar4(x, y, r, a) { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; hdGlow(x, y, r * 1.5, '#fff6d0', 0.6 * a); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = '#ffffff'; g.beginPath(); hdLens(x - r, y, x + r, y, r * 0.32); hdLens(x, y - r, x, y + r, r * 0.32); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; }
{ const r6 = render; render = function () { if (!FXH.lt && typeof ltFxDraw === 'function' && typeof ltDrawPk === 'function') { FXH.lt = 1; const f0 = ltFxDraw, p0 = ltDrawPk;
      ltFxDraw = function (f, cx) { if (f && f.k === 'glint' && fxhd()) { const a = f.t - (f.dl || 0); if (a < 0) return; const u = clamp(a / f.d, 0, 0.999); hdStar4(f.x - cx, f.y, 2 + 5 * sin(u * PI), sin(u * PI)); return; } return f0.apply(this, arguments); };
      ltDrawPk = function (q, cx) { const r = p0.apply(this, arguments); try { if (fxhd() && q && q.s === 1 && typeof ltPkSpr === 'function') { const ph = hash(round(q.x), 5) * 4, gp = (time * 0.6 + ph) % 1; if (gp < 0.14 && !(q.life < 3.2 && floor(time * (q.life < 1.2 ? 16 : 8)) % 2)) { const sp = ltPkSpr(q.k), bob = [0, -1, -2, -1][floor(time * 3 + ph) % 4], k = sin(gp / 0.14 * PI); hdStar4(round(q.x - cx) - (sp.width >> 1) + 2.5, round(q.y) - 3 + bob - sp.height + 1 + 3.5, 2.5 + 3.5 * k, k); } } } catch (e) { hdErr(e); } return r; }; }
    return r6.apply(this, arguments); }; }
/* the thrown hammer's wake: soft gold light behind it instead of loose squares (the hammer itself is drawn by its owner as before) */
function fxhdHam(s) { if (!fxhd()) return false; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; const d = sign(s.vx || 1); for (let i = 5; i > 0; i--) hdGlow(s.x - s.vx * i * 0.012, s.y, 13 - i * 1.4, i < 3 ? '#fff6d0' : '#ffd060', 0.34 - i * 0.05, 9 - i); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.fillStyle = '#ffd870'; g.beginPath(); hdLens(s.x - d * 46, s.y, s.x, s.y, 9, 0.85); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; return true; }
/* the light map's discs without steps (hi-res path only): the same fall-off as finDisc, as a smooth ramp */
function hdDisc(rx, ry, c, lv, pw) { const key = rx + '|' + ry + '|' + c.k + '|' + pw, M = FXH.ld || (FXH.ld = new Map()); let s = M.get(key); if (s) return s; if (M.size > 500) M.clear();
  const w = rx * 2 + 1, h = ry * 2 + 1; s = mk(w, h); const x = s.getContext('2d'), im = x.createImageData(w, h), d = im.data;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const dx = (px - rx) / (rx + 0.5), dy = (py - ry) / (ry + 0.5), dd = sqrt(dx * dx + dy * dy); if (dd >= 1) continue; const i = (py * w + px) * 4; d[i] = c.r; d[i + 1] = c.g; d[i + 2] = c.b; d[i + 3] = round(255 * min(1, (1 - dd) ** pw * 1.06)); }
  x.putImageData(im, 0, 0); M.set(key, s); return s; }
/* N3: loose stone as a turned chip with a lit face (called inside the piece's own transform; the caller snapped the turn to quarter turns) */
function fxhdStone(q) { if (!fxhd()) return false; const z = q.sz * 0.62 + 0.6, a = q.rot - round(q.rot / (PI / 2)) * (PI / 2), k = (q.sz * 7 + (q.c === q.c2 ? 1 : 0)) % 3; g.rotate(a);
  g.fillStyle = q.c3 || '#050308'; g.beginPath(); g.moveTo(-z - 0.5, z * 0.5 + 0.5); g.lineTo(-z * 0.5 - 0.3, -z - 0.5); g.lineTo(z * (0.7 + k * 0.15) + 0.5, -z * 0.6 - 0.4); g.lineTo(z + 0.6, z * 0.5); g.lineTo(z * 0.1, z + 0.5); g.closePath(); g.fill();
  g.fillStyle = q.c; g.beginPath(); g.moveTo(-z, z * 0.5); g.lineTo(-z * 0.5, -z); g.lineTo(z * (0.7 + k * 0.15), -z * 0.6); g.lineTo(z, z * 0.4); g.lineTo(z * 0.1, z); g.closePath(); g.fill();
  g.fillStyle = q.c2; g.globalAlpha *= 0.7; g.beginPath(); g.moveTo(-z * 0.5, -z); g.lineTo(z * (0.7 + k * 0.15), -z * 0.6); g.lineTo(z * 0.1, -z * 0.1); g.closePath(); g.fill(); return true; }
/* where an ultimate broke the floor: a tapered seam that cools, a few tilted slabs, embers while it is hot (same data, same life as gsDraw) */
if (typeof gsDraw === 'function') { const gs0 = gsDraw; gsDraw = function (h, front) { if (!fxhd()) return gs0.apply(this, arguments); const S = h.gs; if (!S) return; try { hdIn();
    for (let n = S.length - 1; n >= 0; n--) { const q = S[n], a = time - q.t; if (!(a >= 0 && a < q.d)) { if (!front) S.splice(n, 1); continue; }
      const X = q.x - camX, Y = q.y, sd = floor(abs(q.x)) % 97, C = GSC[q.p ? 1 : 0], reach = q.L * ease(min(1, a / 0.3)), heat = a < 0.5 ? 0 : min(4, 1 + (a - 0.5) / 1.5), al = min(1, (q.d - a) / 1.2), ra = q.r != null ? time - q.r : -1, hot = max(0, 1 - heat / 3.4);
      if (reach < 4) continue; g.globalCompositeOperation = 'source-over';
      if (!front) { g.globalAlpha = al * 0.9; g.fillStyle = GST[3]; g.beginPath(); hdLens(X - reach, Y + 2, X + reach, Y + 2, 3.2 + 2 * hot, 0.5); g.fill();
        for (let k = 0; k < 6; k++) { const sg = k & 1 ? -1 : 1, bx = X + sg * reach * (0.18 + 0.14 * k), l = 5 + 6 * hash(k, sd); g.beginPath(); hdLens(bx, Y + 2, bx + sg * l * 0.6, Y + 3 + l * 0.7, 1.6, 0.3); g.fill(); }
        if (hot > 0.02) { g.globalAlpha = al * hot; g.fillStyle = C[2]; g.beginPath(); hdLens(X - reach * 0.92, Y + 2, X + reach * 0.92, Y + 2, 1.8 + 1.4 * hot, 0.5); g.fill(); g.fillStyle = heat < 1 ? C[0] : C[1]; g.globalAlpha = al * hot * hot; g.beginPath(); hdLens(X - reach * 0.7, Y + 2, X + reach * 0.7, Y + 2, 0.9 + 0.5 * hot, 0.5); g.fill(); hdGlow(X, Y + 1, reach * 0.9, C[2], 0.3 * hot * al, 9); g.globalCompositeOperation = 'source-over'; }
        for (let k = 0; k < 6; k++) { const sg = k & 1 ? -1 : 1, i = k >> 1, cx = sg * (22 + i * 36 + hash(k, sd) * 8); if (abs(cx) > reach) continue; const w = 9 + 5 * hash(k + 3, sd), tl = (hash(k, sd + 5) > 0.5 ? 1 : -1) * (0.16 + 0.12 * hash(k, 7)), jump = ra >= 0 ? (ra < 0.1 ? ra / 0.1 : max(0, 1 - (ra - 0.1) / 0.35)) : 0, lift = 1.5 + 2 * hash(k, 9) + (ra >= 0 ? 3 : 0) + jump * (20 + 12 * hash(k, sd + 1)) * (1 - i * 0.15);
          g.save(); g.translate(X + cx, Y - lift + 2); g.rotate(tl); g.globalAlpha = al; g.fillStyle = GST[3]; g.beginPath(); g.moveTo(-w - 1, -3); g.lineTo(w + 1, -3.6); g.lineTo(w * 0.8, 3.6); g.lineTo(-w * 0.7, 4); g.closePath(); g.fill(); g.fillStyle = GST[2]; g.beginPath(); g.moveTo(-w, -2.2); g.lineTo(w, -2.8); g.lineTo(w * 0.75, 2.8); g.lineTo(-w * 0.65, 3); g.closePath(); g.fill(); g.fillStyle = GST[1]; g.beginPath(); hdLens(-w * 0.9, -2, w * 0.9, -2.5, 1.5, 0.5); g.fill(); g.restore(); } }
      else if (hot > 0.05) for (let k = 0; k < 7; k++) { const u = (time * 0.7 + hash(k, sd) + k * 0.143) % 1, ex = X + (hash(k, sd + 2) * 2 - 1) * reach * 0.85 + sin(u * 5 + k) * 3; hdGlow(ex, Y - u * (16 + 14 * hash(k, 5)), 1.4 + 1.2 * (1 - u), u < 0.4 ? C[1] : C[2], hot * (1 - u) * al * 0.9); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    hdOut(); } catch (e) { hdErr(e); } }; }
/* the paladin's great hammer of light (same fall, same moment of impact as uxHam): one clean shape of gold light, fading out instead of sinking in steps */
if (typeof UXF !== 'undefined' && UXF.ham) { const ham0 = UXF.ham; UXF.ham = function (q, a, u) { if (!fxhd()) return ham0.apply(this, arguments); try { hdIn();
    const d = min(1, a / 0.2), y1 = q.y - 94, yh = UXT - 150 + (y1 - UXT + 150) * d * d, al = u > 0.18 ? 1 : max(0, u / 0.18), X = q.x, hit = a >= 0.2 ? max(0, 1 - (a - 0.2) / 0.25) : 0, hb = yh + 94, ht = hb - 40;
    hdGlow(X, hb - 20, 70, '#ffd870', 0.4 * al, 46); if (hit > 0) hdGlow(X, hb, 60 + 60 * (1 - hit), '#ffffff', 0.9 * hit, 22);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = al * 0.95;
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); };
    let gr = g.createLinearGradient(X - 6, 0, X + 6, 0); gr.addColorStop(0, '#c88a1c'); gr.addColorStop(0.45, '#fff6d0'); gr.addColorStop(1, '#a86c14'); g.fillStyle = '#5a3a0a'; rr(X - 6, yh - 1, 12, 62, 3); g.fill(); g.fillStyle = gr; rr(X - 4.5, yh, 9, 60, 2.5); g.fill();
    g.fillStyle = '#5a3a0a'; rr(X - 35, ht - 1.5, 70, 43, 7); g.fill(); gr = g.createLinearGradient(0, ht, 0, hb); gr.addColorStop(0, '#fff6d0'); gr.addColorStop(0.35, '#ffd870'); gr.addColorStop(1, '#c88a1c'); g.fillStyle = gr; rr(X - 33, ht, 66, 40, 6); g.fill();
    g.fillStyle = '#fff6d0'; g.globalAlpha = al * 0.8; rr(X - 29, ht + 3, 58, 5, 2.5); g.fill(); g.globalAlpha = al; g.fillStyle = '#5a3a0a'; rr(X - 39, ht - 4, 15, 48, 4); g.fill(); rr(X + 24, ht - 4, 15, 48, 4); g.fill(); gr = g.createLinearGradient(0, ht - 3, 0, hb + 3); gr.addColorStop(0, '#ffd870'); gr.addColorStop(1, '#8a5a10'); g.fillStyle = gr; rr(X - 37.5, ht - 2.5, 12, 45, 3); g.fill(); rr(X + 25.5, ht - 2.5, 12, 45, 3); g.fill(); g.fillStyle = '#8a5a10'; g.beginPath(); g.moveTo(X, ht + 10); g.lineTo(X + 9, ht + 21); g.lineTo(X, ht + 32); g.lineTo(X - 9, ht + 21); g.closePath(); g.fill(); g.fillStyle = '#fff6d0'; g.beginPath(); g.moveTo(X, ht + 14); g.lineTo(X + 5.5, ht + 21); g.lineTo(X, ht + 28); g.lineTo(X - 5.5, ht + 21); g.closePath(); g.fill();
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * (0.06 + 0.6 * hit); g.fillStyle = '#fff6d0'; rr(X - 37, ht - 2, 74, 44, 6); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    hdOut(); } catch (e) { hdErr(e); } }; }
function fxhdEnm() { return fxhd(); }
function fxhdEnmRim(e, cv, f, hf, dir, px) { if (!(hf > 0) || !fxhd()) return; const B = ENM_BUF, k = min(1, hf / 0.07), cut = clamp(B.oy - (e.h >> 1), 1, B.H - 1), d = -(dir || 1) * f, x = -B.ox + (px || 0); fxhdRim(e, cv, 0, 0, B.W, cut, x, -B.oy + 1, B.W, cut, k, '#fff0d8', d); fxhdRim(e, cv, 0, cut, B.W, B.H - cut, x, -B.oy + cut, B.W, B.H - cut, k, '#fff0d8', d); }
function fxhdWarm() { try { if (typeof T === 'undefined' || !T) return; finAct(); for (const c of ['#ffffff', '#000000', '#ffd870', '#fff6d0', '#ffb0d0', '#e02a6a', '#6ee6d2', '#ffd060', '#c88a1c']) hdSp(c); for (const P of [FXW, FXT]) if (P) for (const k in P) { const C = P[k]; if (C && C.length) for (const c of C) if (typeof c === 'string') hdSp(c); } for (const C of [UXD, UXW, UXP]) for (const c of C) hdSp(c); for (const C of FINWF) { hdSp(C[2]); hdSp(C[3]); } if (T.ramp) hdSp(T.ramp[6]); hdVig('#b00e18'); hdVig('#04020a'); hdVig('#c88a1c'); hdVig('#a01450'); if (!FXH.rc) { FXH.rc = mk(180, 176); FXH.rx = FXH.rc.getContext('2d'); }
    if (!FXH.fw) { FXH.fw = 1; const c = mk(8, 8), x = c.getContext('2d'); x.font = '800 9.5px "Trebuchet MS", "Segoe UI", Verdana, sans-serif'; x.strokeText('0123456789', 0, 8); x.fillText('+-!XP', 0, 8); } } catch (e) { hdErr(e); } }
if (typeof startAct === 'function') { const s0 = startAct; startAct = function () { const r = s0.apply(this, arguments); fxhdWarm(); return r; }; }
/* the burst of an ultimate's start (burstS: five frames of pixel spikes): a white-hot bloom and tapered rays that open and thin */
if (typeof burstS === 'function') { const b0 = burstS; burstS = function (h) { if (!fxhd()) return b0.apply(this, arguments); const b = h.bst; if (!b) return; const a = time - b.t, u = a / 0.22; if (!(u >= 0 && u < 1)) { h.bst = null; return; }
    try { hdIn(); const x = b.x - camX, y = b.y, C = b.p ? UXP : UXD, k = (1 - u) ** 1.6, R = 20 + 34 * ease(min(1, u * 1.6)); hdGlow(x, y, R * 1.5, C[2], 0.5 * k); hdGlow(x, y, R * 0.6, '#ffffff', 0.85 * k); g.globalCompositeOperation = 'lighter';
      for (let pass = 0; pass < 2; pass++) { g.fillStyle = pass ? '#ffffff' : C[3]; g.globalAlpha = min(1, k * 1.8) * (pass ? 0.9 : 0.75); g.beginPath(); for (let i = 0; i < 8; i++) { const an = i / 8 * PI * 2 + (b.p ? 0 : 0.42), l = R * (i & 1 ? 0.62 : 1), c2 = cos(an), s2 = sin(an) * 0.8; hdLens(x + c2 * R * 0.22, y + s2 * R * 0.22, x + c2 * l, y + s2 * l, max(2.8, 6 * k) * (pass ? 0.4 : 1), 0.3); } g.fill(); }
      hdOut(); } catch (e) { hdErr(e); } }; }
/* for the 3D figures' own weapon trails: fxhdRibbon(P, C, al, w) draws the tip's path as one tapering ribbon of light. P = [x0, y0, x1, y1, ...] in the
   coordinates g is drawing in, oldest point first; C = [dark, deep, mid, light]; al 0..1; w = width at the head in game px (default 5).
   Returns false (and draws nothing) when the hi-res effect path is off: the caller then draws its own pixel trail as before. */
function fxhdRibbon(P, C, al, w) { if (!fxhd()) return false; const n = P.length >> 1; if (n < 3 || !(al > 0.02)) return true; try { hdIn(); w = w || 5; const L = [], R = [];
    for (let i = 0; i < n; i++) { const a = max(0, i - 1), b = min(n - 1, i + 1), dx = P[b * 2] - P[a * 2], dy = P[b * 2 + 1] - P[a * 2 + 1], l = hypot(dx, dy) || 1, v = i / (n - 1), hw = w * 0.5 * v ** 0.8 * (v > 0.9 ? (1 - v) / 0.1 * 0.6 + 0.4 : 1); L.push(P[i * 2] - dy / l * hw, P[i * 2 + 1] + dx / l * hw); R.push(P[i * 2] + dy / l * hw, P[i * 2 + 1] - dx / l * hw); }
    const fill = (k, col, a) => { g.globalAlpha = a * al; g.fillStyle = col; g.beginPath(); g.moveTo(P[0], P[1]); for (let i = 1; i < n; i++) g.lineTo(P[i * 2] + (L[i * 2] - P[i * 2]) * k, P[i * 2 + 1] + (L[i * 2 + 1] - P[i * 2 + 1]) * k); for (let i = n - 1; i >= 1; i--) g.lineTo(P[i * 2] + (R[i * 2] - P[i * 2]) * k, P[i * 2 + 1] + (R[i * 2 + 1] - P[i * 2 + 1]) * k); g.closePath(); g.fill(); };
    g.globalCompositeOperation = 'lighter'; fill(2.2, C[1], 0.16); fill(1, C[2], 0.55); fill(0.5, C[3], 0.8); fill(0.2, '#ffffff', 0.85); hdOut(); } catch (e) { hdErr(e); } return true; }
/* the thrown hammer itself in hi-res: the same turn, drawn as a smooth shaded hammer (shaft, double head, bevel) instead of the 1x sprite */
/* the thrown hammer = the paladin's own war hammer (sizes of js/hero3d_pal.js: pommel -10.5, head centre 32, head half 11.6, spike tip 42.5): wrapped haft, gold pommel and collar,
   a banded steel head with gold rims and bright faces, a lit rune boss, a steel spike. Local x runs along the haft toward the head, 0 = the grip. s._hk (0..1) = how far it has homed into the
   hand: the pivot slides from the balance point to the head, the spin slows into the hand's own hammer angle and the length takes the figure's foreshortening, so the catch is one object */
function hdHammer() { const ol = '#07050a', B = (u0, w0, u1, w1, c) => { g.fillStyle = c; g.fillRect(u0, w0, u1 - u0, w1 - w0); }, GR = (w0, w1, c0, c1, c2) => { const q = g.createLinearGradient(0, w0, 0, w1); q.addColorStop(0, c0); q.addColorStop(0.45, c1); q.addColorStop(1, c2); return q; }, GU = (u0, u1, c0, c1, c2) => { const q = g.createLinearGradient(u1, 0, u0, 0); q.addColorStop(0, c0); q.addColorStop(0.4, c1); q.addColorStop(1, c2); return q; };
  /* outline */
  B(-11.4, -3.3, -6.9, 3.3, ol); B(-9, -2.3, 27, 2.3, ol); B(21.8, -3.5, 27, 3.5, ol); B(26.4, -12.5, 37.6, 12.5, ol); B(24.7, -4.1, 39.3, 4.1, ol); g.fillStyle = ol; g.beginPath(); g.moveTo(37, -3.9); g.lineTo(44.2, 0); g.lineTo(37, 3.9); g.closePath(); g.fill();
  /* haft: wood, a wrapped grip, gold pommel and collar */
  B(-8.6, -1.45, 26, 1.45, GR(-1.45, 1.45, '#9a7a4a', '#5a4630', '#2a1c12')); B(-7.8, -1.45, 13, 1.45, GR(-1.45, 1.45, '#7a5a3a', '#4a3220', '#1c120c')); g.fillStyle = 'rgba(12,8,6,0.75)'; for (let u = -6.6; u < 12.6; u += 2.6) g.fillRect(u, -1.45, 0.7, 2.9);
  const gold = GR(-2.6, 2.6, '#fff0b0', '#c88a1c', '#5a3a0c'); B(-10.5, -2.5, -7.7, 2.5, gold); B(22.7, -2.6, 26.2, 2.6, gold); B(-10.5, -2.5, -7.7, -1.7, '#fff6d0'); B(22.7, -2.6, 26.2, -1.8, '#fff6d0');
  /* head: light on the far (spike) side of every band */
  const st = GU(27.3, 36.7, '#a2aece', '#4c5676', '#1c2236'), fc = GU(27.3, 36.7, '#eef2ff', '#7884a8', '#323a56'), gd = GU(27.3, 36.7, '#fff0b0', '#c88a1c', '#5a3a0c');
  for (const sd of [-1, 1]) { const W = (w0, w1, u0, u1, c) => B(u0, min(sd * w0, sd * w1), u1, max(sd * w0, sd * w1), c); W(3.1, 6.5, 28, 36, st); W(6.5, 9, 27.3, 36.7, gd); W(9, 11.6, 27.8, 36.2, fc); W(11.1, 11.6, 27.8, 36.2, '#eef2ff'); W(6.2, 6.6, 27.3, 36.7, ol); W(8.9, 9.25, 27.3, 36.7, ol); }
  B(25.6, -3.2, 38.4, 3.2, GU(25.6, 38.4, '#c8d0e8', '#6a7698', '#2a3350')); B(37.5, -3.2, 38.4, 3.2, '#e6ebfa');
  /* spike */
  g.fillStyle = '#4c5676'; g.beginPath(); g.moveTo(38.2, -2.9); g.lineTo(43, 0); g.lineTo(38.2, 2.9); g.closePath(); g.fill(); g.fillStyle = '#c8d0e8'; g.beginPath(); g.moveTo(38.2, -2.9); g.lineTo(43, 0); g.lineTo(38.2, -0.4); g.closePath(); g.fill();
  /* the rune in the boss */
  g.fillStyle = '#ffd870'; g.beginPath(); g.moveTo(32, -2.6); g.lineTo(34.4, 0); g.lineTo(32, 2.6); g.lineTo(29.6, 0); g.closePath(); g.fill(); g.fillStyle = '#fffbe6'; g.beginPath(); g.moveTo(32, -1.3); g.lineTo(33.2, 0); g.lineTo(32, 1.3); g.lineTo(30.8, 0); g.closePath(); g.fill(); }
function fxhdHamDraw(s, a) { if (!fxhd()) return false; try { hdIn(); const o = s.own, k = s._hk || 0, dir = sign(s.vx || (o ? -o.face : 1)) || 1; let pv = 21 + 11 * k, fs = 1;
    if (k > 0 && o) { try { const tp = P3D_API.tip(o), hn = P3D_API.hand(o), dx = tp[0] - hn[0], dy = tp[1] - hn[1], l = hypot(dx, dy); if (l > 4 && l < 60) { a = atan2(dy, dx) - dir * pow(1 - k, 1.5) * PI * 2.5; fs = 1 + (clamp(l / 32, 0.5, 1.1) - 1) * k; } } catch (e) { } }
    const hx = s.x + cos(a) * (32 - pv) * fs, hy = s.y + sin(a) * (32 - pv) * fs; hdGlow(hx, hy, 15, '#ffd870', 0.3);
    g.save(); g.translate(s.x, s.y); g.rotate(a); g.scale(fs, 1); g.translate(-pv, 0); const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; hdHammer(); g.imageSmoothingEnabled = sm; g.restore();
    hdGlow(hx, hy, 7, '#fff6d0', 0.55 + 0.2 * sin(time * 30)); hdOut(); } catch (e) { try { g.restore(); } catch (x) { } hdErr(e); } return true; }
/* the hero put back on top of his own back effects during an ultimate (uxHero stamps the old 1x body picture): a 3D figure is drawn again by its own drawing, at full resolution */
function fxhdHero(h) { if (!fxhd() || !(h.id ? window.P3D : window.W3D) || h.st === 'dead') return false; try { g.save(); g.translate(camX, 0); drawHero(h, true); g.restore(); hdOut(); } catch (e) { try { g.restore(); } catch (x) { } hdErr(e); } return true; }

/* ====================================================================================================================
   FXHD, round 7: what was still drawn as 1x blocks in a hi-res picture: the spawn tell of the monsters (the crack, slabs,
   stones and bone hand a creature rises from), brazier flames, the arena barrier, every shot (bolts, spears, ground waves,
   the heavy blows' crescent waves), hallowed ground, and the thrown hammer's last stretch into the hand.
   Drawing only, from the same records; scale 1 and F8 off never reach this code.
   ==================================================================================================================== */
const hdKeep = f => { const a0 = g.globalAlpha, o0 = g.globalCompositeOperation, sm = g.imageSmoothingEnabled, lc = g.lineCap, lj = g.lineJoin; try { hdIn(); g.save(); try { f(); } finally { g.restore(); } } catch (e) { hdErr(e); } g.globalAlpha = a0; g.globalCompositeOperation = o0; g.imageSmoothingEnabled = sm; g.lineCap = lc; g.lineJoin = lj; };
const hdFill = (col, al) => { g.globalAlpha = al == null ? 1 : al; g.fillStyle = col; g.fill(); };
const hdDot = (x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, PI * 2); };
/* a chip of stone: a turned four-sided piece with a dark edge and a lit top */
function hdChip(x, y, s, an, col, lit, al) { const c = cos(an), sn = sin(an), P = [[-1.1, 0.5], [0.2, -1.2], [1.1, 0.8]].map(p => [x + (p[0] * c - p[1] * sn) * s, y + (p[0] * sn + p[1] * c) * s]); const path = k => { g.beginPath(); P.forEach((p, i) => { const px = x + (p[0] - x) * k, py = y + (p[1] - y) * k; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); };
  g.globalCompositeOperation = 'source-over'; path(1.45); hdFill('#07050a', al * 0.85); path(1); hdFill(col, al); const top = P.slice().sort((a, b) => a[1] - b[1]); g.beginPath(); g.moveTo(top[0][0], top[0][1]); g.lineTo(top[1][0], top[1][1]); g.lineTo(x, y); g.closePath(); hdFill(lit, al * 0.9); }
/* ---------- the spawn tell (js/monsters.js monTellDraw) ---------- */
function fxhdTell(e) { if (!fxhd()) return false; hdKeep(() => { const u = clamp((e.t + 1.2) / 1.2, 0, 1), X = e.x, ty = e.type, w = MON.def[ty] ? MON.def[ty].w : EDEF[ty].w, rim = T && T.rim || '#a8c0d2', ol = '#07050a', t = time, ph = e.ph || 0, RA = T.ramp; g.lineCap = 'round'; g.lineJoin = 'round';
    if (ty === 'hangd') { const n = 10 + u * 34, sw = sin(t * 5 + ph) * (1 + u * 3); for (const [lw, c] of [[3, ol], [1.3, '#8a7648']]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(X, -2); g.quadraticCurveTo(X, n * 0.6, X + sw, n); g.stroke(); g.beginPath(); g.ellipse(X + sw, n + 4.5, 2.6, 4, sw * 0.05, 0, PI * 2); g.stroke(); }
      g.strokeStyle = '#c8b070'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(X + sw, n + 4.5, 2.6, 4, sw * 0.05, PI * 1.05, PI * 1.6); g.stroke(); if (u > 0.3) { const d = (t * 34 + ph * 9) % 16; g.beginPath(); g.ellipse(X + sw, n + 11 + d, 1, 2, 0, 0, PI * 2); hdFill('#9ac83c', 1 - d / 22); hdGlow(X + sw, n + 10 + d, 2.4, '#e0ff8a', 0.5); } return; }
    if (EDEF[ty].fly) { const cy = (ty === 'garg' ? GY - 64 : GY - 34) - 14, c0 = ty === 'garg' ? '#767c8c' : '#8a3ad0', c1 = ty === 'garg' ? '#e0e4f0' : '#ffd0ff', r = 34 - 24 * u, tw = t * 2.6;
      hdGlow(X, cy, r * 1.15, c0, 0.1 + 0.16 * u, r * 0.95); for (let i = 0; i < 8; i++) { const an = i * 0.7854 + tw, px = X + cos(an) * r, py = cy + sin(an) * r * 0.8; g.globalCompositeOperation = 'source-over'; g.beginPath(); hdLens(px - sin(an) * 4.5, py + cos(an) * 3.6, px + sin(an) * 1.5, py - cos(an) * 1.2, 2.6, 0.75); hdFill(ol, 0.5); hdGlow(px, py, 3.4, i & 1 ? c0 : c1, 0.95); hdGlow(px, py, 1.4, '#ffffff', 0.8 * u); }
      const k = 2.5 + u * 8; hdGlow(X, cy, k * 1.5, c1, 0.5 + 0.3 * u); g.globalCompositeOperation = 'source-over'; g.beginPath(); for (let i = 0; i < 4; i++) { const an = i * PI / 2 + PI / 4 * (1 - u); hdLens(X, cy, X + cos(an) * k, cy + sin(an) * k, 1.5 + u, 0.12); } hdFill(c1, 0.95); g.beginPath(); hdDot(X, cy, 1 + u * 0.8); hdFill('#ffffff', 1); return; }
    /* the ground tell: light breaks out of a widening crack (a soft column that beats faster toward the rising), the turf heaves up as two low wedges on each side, motes climb in the light */
    const hw = 7 + u * (w + 7), beat = 0.78 + 0.22 * sin(t * (7 + 13 * u) + ph), lh = 12 + 46 * u;
    hdGlow(X, GY - 1, hw * 2.3, rim, (0.22 + 0.3 * u) * beat, 7);
    g.globalCompositeOperation = 'source-over'; g.beginPath(); hdLens(X - hw - 3, GY - 0.2, X + hw + 3, GY - 0.2, 4.6); hdFill(ol, 0.95); g.beginPath(); hdLens(X - hw + 1, GY + 0.2, X + hw - 1, GY + 0.2, 2.2); hdFill('#2a0a10', 1);
    hdGlow(X, GY - lh * 0.42, hw * 1.05, rim, (0.34 + 0.4 * u) * beat, lh * 0.62); hdGlow(X, GY - lh * 0.22, hw * 0.55, '#ffffff', (0.2 + 0.4 * u) * beat, lh * 0.34);
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const rx = X + (i - 1) * hw * 0.55 + sin(t * 3 + i * 2 + ph) * 1.2, rh = lh * (0.7 + 0.3 * sin(t * 5 + i * 2.1 + ph)); g.beginPath(); hdLens(rx, GY, rx + (i - 1) * 2.5, GY - rh, 1.1 + u * 0.9, 0.25); hdFill(rim, (0.3 + 0.35 * u) * beat); }
    g.globalCompositeOperation = 'source-over'; g.beginPath(); hdLens(X - hw * 0.8, GY - 0.6, X + hw * 0.8, GY - 0.6, 1 + u * 0.6); hdFill(rim, 0.95); g.beginPath(); hdLens(X - hw * 0.5, GY - 0.6, X + hw * 0.5, GY - 0.6, 0.5 + u * 0.4); hdFill('#ffffff', 0.6 + 0.4 * u * beat);
    for (const sd of [-1, 1]) for (let j = 0; j < 2; j++) { const bx = X + sd * (hw + 1.5 + j * 6.5), hg = (2.4 + u * 4.6) * (j ? 0.55 : 1), bw = (6.5 + u * 2.5) * (j ? 0.75 : 1), sh = sin(t * 19 + ph + sd + j * 2) * 0.35 * u, P = [[bx - sd * 1.5, GY + 0.6], [bx + sd * bw, GY + 0.6], [bx + sd * (bw * 0.25) + sh, GY - hg]];
      const poly = (k) => { const cx0 = (P[0][0] + P[1][0] + P[2][0]) / 3, cy0 = (P[0][1] + P[1][1] + P[2][1]) / 3; g.beginPath(); P.forEach((p, i) => { const px = cx0 + (p[0] - cx0) * k, py = cy0 + (p[1] - cy0) * k; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.closePath(); };
      g.lineJoin = 'round'; poly(1); g.strokeStyle = ol; g.lineWidth = 1.7; g.globalAlpha = 0.95; g.stroke(); g.globalAlpha = 1; poly(1); hdFill(RA[2] || RA[3], 1); g.beginPath(); g.moveTo(P[0][0], P[0][1]); g.lineTo(P[2][0], P[2][1]); g.lineTo(bx + sd * bw * 0.3, GY + 0.6); g.closePath(); hdFill(RA[4] || RA[5], 0.95); g.strokeStyle = rim; g.lineWidth = 0.8; g.globalAlpha = 0.55 + 0.4 * u * beat; g.beginPath(); g.moveTo(P[0][0], P[0][1] - 0.3); g.lineTo(P[2][0], P[2][1]); g.stroke(); g.globalAlpha = 1; }
    for (let i = 0; i < 4; i++) { const k = (t * 1.1 + i * 0.25 + ph) % 1, py = GY - 4 - k * lh * 1.05, px = X + (i - 1.5) * hw * 0.42 + sin(k * 6 + i) * 1.6, al = min(1, k * 6) * (1 - k); hdGlow(px, py, 2.6, rim, 0.6 * al); g.globalCompositeOperation = 'source-over'; g.beginPath(); hdDot(px, py, 0.6); hdFill('#ffffff', al); }
    if (u > 0.45) { const k = (u - 0.45) / 0.55, hh = 5 + k * 13, hx = X + sin(t * 9 + ph) * 1.1, lean = sin(t * 4 + ph) * 1.4; g.globalCompositeOperation = 'source-over'; const arm = (lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(hx, GY + 0.5); g.quadraticCurveTo(hx - lean * 0.5, GY - hh * 0.5, hx + lean, GY - hh); g.stroke(); };
      g.globalAlpha = 1; arm(5, ol); arm(3, '#746d5a'); g.save(); g.translate(-0.7, 0); arm(1.1, '#d8d0b8'); g.restore();
      for (const pass of [0, 1]) for (let f = 0; f < 3; f++) { const fa = -PI / 2 + (f - 1) * 0.5 + sin(t * 8 + f * 2 + ph) * 0.25, bx = hx + lean + (f - 1) * 1.2, by = GY - hh, l = 4.2 - abs(f - 1) * 0.6; g.strokeStyle = pass ? (f ? '#a0987f' : '#d8d0b8') : ol; g.lineWidth = pass ? 1.1 : 2.6; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + cos(fa) * l * 0.6, by + sin(fa) * l * 0.6, bx + cos(fa + 0.5 * (f - 1)) * l, by + sin(fa) * l); g.stroke(); } } }); return true; }
/* ---------- brazier and floor flames (js/game.js flame) ---------- */
function fxhdFlame(x, y, wd, c0, c1, c2) { if (!fxhd()) return false; hdKeep(() => { const C = ['#0c0a08', c0, c1, c2], hg = wd * 2.3 + 3, ph = x * 0.37; hdTongue(x - wd * 0.5, y, hg * 0.62, wd * 0.5, -1, ph + 2.1, C, 0, 1, 3); hdTongue(x + wd * 0.5, y, hg * 0.56, wd * 0.5, 1.2, ph + 4.4, C, 0, 1, 3); hdTongue(x, y, hg, wd * 0.85, sin(time * 2.7 + ph) * 1.6, ph, C, 0.4, 1, 4); }); return true; }
/* ---------- the arena barrier (js/game.js render) ---------- */
function fxhdLock(x, bx, c0, c1) { if (!fxhd()) return false; hdKeep(() => { const y0 = -80, y1 = GY, t = time; hdGlow(x, (y0 + y1) / 2, 9, c1, 0.2, (y1 - y0) * 0.56);
    for (const [ph, lw, al, col] of [[0, 3.4, 0.55, c0], [0, 1.3, 0.95, c1], [2.4, 2.4, 0.4, c0], [2.4, 0.9, 0.8, c1]]) { g.globalCompositeOperation = ph ? 'lighter' : 'source-over'; g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); for (let y = y0; y <= y1; y += 3) { const a = sin(t * 6 + y * 0.3 + bx + ph) * (ph ? 3.2 : 2.2); y === y0 ? g.moveTo(x + a, y) : g.lineTo(x + a, y); } g.stroke(); }
    for (let i = 0; i < 5; i++) { const k = (t * 0.7 + i * 0.2 + bx * 0.13) % 1, y = y1 - k * (y1 - y0); hdGlow(x + sin(t * 6 + y * 0.3 + bx) * 2.2, y, 2.6, '#ffffff', 0.55 * sin(k * PI)); } hdGlow(x, GY - 1, 12, c1, 0.3, 3); }); return true; }
/* ---------- shots ---------- */
/* a bolt: a soft light with a hot core, a tapered tail behind it and a few motes shed along the way */
function hdBolt(x, y, ux, uy, C, len, wd, seed) { hdGlow(x, y, wd * 3.4, C[1], 0.55); g.globalCompositeOperation = 'source-over'; g.beginPath(); hdLens(x - ux * len, y - uy * len, x + ux * wd, y + uy * wd, wd * 1.55, 0.84); hdFill(C[0], 0.8); g.beginPath(); hdLens(x - ux * len * 0.8, y - uy * len * 0.8, x + ux * wd * 0.8, y + uy * wd * 0.8, wd, 0.86); hdFill(C[1], 1); g.beginPath(); hdLens(x - ux * len * 0.42, y - uy * len * 0.42, x + ux * wd * 0.6, y + uy * wd * 0.6, wd * 0.5, 0.8); hdFill(C[2], 1); hdGlow(x, y, wd * 1.5, '#ffffff', 0.85);
  for (let i = 0; i < 3; i++) { const q = (time * 2.6 + i * 0.33 + seed) % 1, d = len * (0.35 + q * 0.9), o = sin(i * 2.4 + seed * 7 + q * 5) * wd * 1.1; hdGlow(x - ux * d - uy * o, y - uy * d + ux * o, wd * 0.8 * (1 - q) + 0.5, C[1], 0.8 * (1 - q)); } }
/* a wave running along the floor: a standing crescent blade leaning into its run, dark edge, body, hot inner half and a white cutting edge */
function hdWave(X, Y, sg, hh, bow, wf, C, al) { const n = 14, F = [], Bk = []; for (let i = 0; i <= n; i++) { const q = i / n, b = bow(q), w = wf(q) * (q > 0.86 ? (1 - q) / 0.14 : 1); F.push([X + sg * (b + 1), Y - q * hh]); Bk.push([X + sg * (b - w), Y - q * hh]); }
  const path = k => { g.beginPath(); F.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); for (let i = n; i >= 0; i--) g.lineTo(F[i][0] + (Bk[i][0] - F[i][0]) * k, F[i][1]); g.closePath(); };
  g.globalCompositeOperation = 'source-over'; g.lineJoin = 'round'; path(1); g.globalAlpha = al * 0.9; g.strokeStyle = C[0]; g.lineWidth = 2.2; g.stroke(); hdFill(C[1], al); path(0.62); hdFill(C[2], al); path(0.3); hdFill(C[3], al); path(0.1); g.globalAlpha = al; g.strokeStyle = '#ffffff'; g.lineWidth = 0.9; g.stroke(); hdFill('#ffffff', al); }
function fxhdShot(s) { if (!fxhd()) return false; hdKeep(() => { const v = hypot(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v, sg = sign(s.vx) || 1, sd = (s.x0 || 0) * 0.01 + (s.life || 0) * 0;
    if (s.wbolt) return hdBolt(s.x, s.y, sg, 0, ['#5a1470', '#e02a6a', '#ffd0e4'], 34, 3.2, 0.2);
    if (s.spear) { g.lineCap = 'round'; g.strokeStyle = '#1a1208'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(s.x - ux * 15, s.y - uy * 15); g.lineTo(s.x, s.y); g.stroke(); g.strokeStyle = '#7a6040'; g.lineWidth = 1.2; g.stroke(); g.beginPath(); hdLens(s.x - ux * 1.5, s.y - uy * 1.5, s.x + ux * 8, s.y + uy * 8, 3.6, 0.3); hdFill('#1a1208', 1); g.beginPath(); hdLens(s.x - ux, s.y - uy, s.x + ux * 7, s.y + uy * 7, 2.2, 0.3); hdFill('#e6eaf4', 1); hdGlow(s.x + ux * 4, s.y + uy * 4, 7, '#ff4632', 0.4); return; }
    if (s.pw) { const fall = 1 - 0.62 * min(1, abs(s.x - s.x0) / s.rng), hh = 16 + 30 * fall, Y = s.y + 6; hdGlow(s.x, Y - hh * 0.4, 20 + 14 * fall, '#ffdc78', 0.2 + 0.2 * fall); for (let i = 1; i < 4; i++) hdGlow(s.x - sg * i * 8, Y - hh * (0.3 - i * 0.05), 7 - i, '#ffe690', 0.3 - i * 0.07, hh * (0.5 - i * 0.1));
      hdWave(s.x, Y, sg, hh, q => sin(q * PI * 0.85 + 0.2) * (7 + 8 * fall), q => (1 - q) * (8 + 6 * fall) + 3, ['#5a3a0c', '#c88a1c', '#f0b030', '#ffe690'], 1); g.beginPath(); hdLens(s.x - sg * 34, Y - 0.6, s.x + sg * 4, Y - 0.6, 2, 0.85); hdFill('#ffe690', 0.8); return; }
    if (s.dk) { hdGlow(s.x, GY - 12, 26, '#ff3c8c', 0.45); hdWave(s.x, GY, sg, 30, q => sin(q * PI * 0.8 + 0.3) * 9, q => (1 - q) * 12 + 2, ['#16041f', '#5a1470', '#c02a78', '#ff6aa0'], 1); g.beginPath(); hdLens(s.x - sg * 26, GY - 0.6, s.x + sg * 3, GY - 0.6, 1.8, 0.85); hdFill('#ff6aa0', 0.7); return; }
    if (s.wave) { const C = s.holy ? UXP : ['#0c0a08', T.ramp[6], T.ramp[10], T.ramp[12]]; hdGlow(s.x, GY - 8, 24, C[2], 0.4); for (const [dx, k, ln] of [[-7, 0.55, -2], [7, 0.6, 2], [0, 1, 0]]) hdTongue(s.x + dx, GY, 21 * k, 5.5 * (0.6 + 0.4 * k), ln + sg * 2, s.x * 0.1 + dx, C, s.holy ? 0.6 : 0.2, 1, dx ? 3 : 4); return; }
    if (s.holy) { hdBolt(s.x, s.y, ux, uy, ['#7a4c08', '#ffd060', '#fff8dc'], 26, 3, 0.5); g.globalCompositeOperation = 'lighter'; g.beginPath(); for (let i = 0; i < 4; i++) { const an = i * PI / 2; hdLens(s.x, s.y, s.x + cos(an) * 8, s.y + sin(an) * 8, 1.6, 0.15); } hdFill('#fff8dc', 0.85); return; }
    hdBolt(s.x, s.y, ux, uy, s.mine ? ['#0e4a56', '#3fd0c0', '#e8fffa'] : ['#3c1c78', '#c880ff', '#ffffff'], 15, 2.6, 0.7); }); return true; }
{ const b0 = boltDraw; boltDraw = function () { if (fxhd()) { for (const s of shots) if (s.wbolt) fxhdShot(s); return; } return b0.apply(this, arguments); }; }
/* ---------- hallowed ground ---------- */
function fxhdHoly(zn) { if (!fxhd()) return false; hdKeep(() => { const age = zn.max - zn.life, u = min(1, zn.life), X = zn.x, Y = zn.y, k = ease(min(1, age / 0.25)), rx = max(1, zn.r * k), ry = max(1, zn.r * 0.2), ig = (age - 0.15) / 0.5 * 12, pu = zn.tk > 0.38 && age > 0.8 ? 1 : 0, al = u * (0.72 + 0.28 * pu);
    hdGlow(X, Y, rx * 1.12, '#ffd870', 0.3 * al, ry * 1.5); g.globalCompositeOperation = 'lighter'; for (const [lw, a, c] of [[4.2, 0.16, '#c88a1c'], [2.2, 0.3, '#ffd870'], [1, 0.75, '#fff0c0']]) { g.globalAlpha = a * al; g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.ellipse(X, Y, rx, ry, 0, 0, PI * 2); g.stroke(); }
    for (let i = 0; i < 12 && i < ig; i++) { const a = i / 12 * PI * 2 - PI / 2 + time * 0.25, px = X + cos(a) * rx * 0.82, py = Y + sin(a) * ry * 0.82, fr = ig - i; hdGlow(px, py, 2.6, '#fff6d0', 0.9 * al, 1.5);
      if (fr < 2.4) { const hh = 28 * sin(fr / 2.4 * PI) ** 0.7; if (hh > 1) { const gr = g.createLinearGradient(0, py, 0, py - hh); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(255,216,112,0.8)'); gr.addColorStop(1, 'rgba(232,160,32,0)'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al; g.fillStyle = gr; g.beginPath(); hdLens(px, py + 1, px, py - hh, 4.4, 0.2); g.fill(); hdGlow(px, py - 2, 5, '#ffd870', 0.6 * al, 3); } }
      else if (pu || (i + floor(time * 3)) % 4 === 0) { const q = (time * 1.4 + i * 0.37) % 1; hdGlow(px, py - 3 - q * (6 + pu * 5), 1.5 + pu * 0.8, '#ffe690', 0.8 * al * (1 - q), 2.6 + pu * 2); } }
    if (ig > 12) for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 - time * 0.4; for (const q of [0.22, 0.42, 0.6]) hdGlow(X + cos(a) * rx * q, Y + sin(a) * ry * q, 2.2, '#ffe08a', 0.6 * al, 1.1); } }); return true; }
/* ---------- the thrown hammer comes home into the hand, not to a point beside him ---------- */
function hdHamHome(s) { if (!s.back || !s.own) return null; const o = s.own, d = hypot(o.x - s.x, o.y - 24 - s.y); if (d > 64) return null; let tp = null; try { if (typeof P3D_API !== 'undefined' && P3D_API && P3D_API.tip && o.id === 1) tp = P3D_API.tip(o); } catch (e) { tp = null; } if (!tp || !(abs(tp[0] - o.x) < 90) || !(abs(tp[1] - o.y) < 120)) return null;
  let k = clamp((64 - d) / 50, 0, 1); k = k * k * (3 - 2 * k); return [s.x + (tp[0] - s.x) * k, s.y + (tp[1] - s.y) * k, k]; }
{ const wrapHam = f0 => function (s, a) { const p = fxhd() ? hdHamHome(s) : null; if (!p) return f0.apply(this, arguments); const sx = s.x, sy = s.y; s.x = p[0]; s.y = p[1]; s._hk = p[2]; try { return f0.apply(this, arguments); } finally { s.x = sx; s.y = sy; s._hk = 0; } }; fxhdHam = wrapHam(fxhdHam); const hd0 = wrapHam(fxhdHamDraw); fxhdHamDraw = function (s, a) { const r = hd0.apply(this, arguments); if (r && s && s.own) FXH.hg = { o: s.own, a, t: time }; return r; };
  /* the frame between the hammer's arrival and the catch (the shot is gone, the hand is still empty): the hammer is drawn once more, at the hand */
  const arcs7 = fxhdArcs; fxhdArcs = function () { const r = arcs7.apply(this, arguments); const G = FXH.hg; if (r && G && time - G.t < 0.12) { const o = G.o; if (o && o.hamOut && !(o.catch > 0) && o.st !== 'dead' && !shots.some(s => s.ham && s.own === o && s.life > 0)) hdKeep(() => { let tp = null; try { if (typeof P3D_API !== 'undefined' && P3D_API && P3D_API.tip && o.id === 1) tp = P3D_API.tip(o); } catch (e) { tp = null; } if (!tp || !(abs(tp[0] - o.x) < 90) || !(abs(tp[1] - o.y) < 120)) tp = [o.x + o.face * 8, o.y - 28]; hd0({ x: tp[0], y: tp[1], vx: -o.face, vy: 0, own: o, _hk: 1 }, G.a); }); } return r; }; }
/* the monsters' spawn tell is theirs (js/monsters.js, loaded later): swapped in at the first frame */
/* a kill of one of the smooth creatures (js/enemies3d.js plays its own collapse): a dozen drops that are gone in a third of a second and no loose 1x scraps, instead of the pixel creatures' long red rain. Decoration only: the kill itself is untouched */
/* a drop first seen near such a kill and soon after it belongs to it: the first twelve live a third of a second, the rest are not drawn */
function fxhdSeen(p) { const K = FXH.kl; while (K.length && time - K[0].t > 0.7) K.shift(); if (p.add || p.a < 1) return; for (const k of K) if (abs(p.x - k.x) < 60 && abs(p.y - k.y) < 60) { if (++k.n > 12) p._cap = 1; else p._cut = time + 0.34; return; } }
function fxhdKillWrap() { if (typeof kill !== 'function') return; const k7 = kill; kill = function (e, dir, heavy) { let hd = false, g0 = 0; try { hd = !!(e && !e.dead && !e.giant && e.type !== 'boss' && fxhdOn() && window.E3D && window.E3D_DBG && E3D_DBG.TYPES && E3D_DBG.TYPES[e.type]); g0 = gibs.length; } catch (x) { hd = false; }
    const r = k7.apply(this, arguments);
    if (hd) try { const K = FXH.kl || (FXH.kl = []); K.push({ x: e.x, y: e.y - (e.h || 30) / 2, t: time, n: 0 }); if (K.length > 8) K.shift(); for (let i = gibs.length - 1; i >= g0; i--) { const q = gibs[i]; if (q && !q.stone && !q.cv) gibs.splice(i, 1); } } catch (x) { hdErr(x); } return r; }; }
{ const r7 = render; render = function () { if (!FXH.kw) { FXH.kw = 1; fxhdKillWrap(); } if (!FXH.tl && typeof monTellDraw === 'function') { FXH.tl = 1; const m0 = monTellDraw; monTellDraw = function (e) { if (!fxhdTell(e)) return m0.apply(this, arguments); }; } return r7.apply(this, arguments); }; }
/* the hammer of light gets weight: a shaded underside, a rim of light along its top edge and its glow thrown on the floor under it */
if (typeof UXF !== 'undefined' && UXF.ham) { const ham1 = UXF.ham; UXF.ham = function (q, a, u) { const r = ham1.apply(this, arguments); if (!fxhd()) return r; hdKeep(() => { const d = min(1, a / 0.2), y1 = q.y - 94, yh = UXT - 150 + (y1 - UXT + 150) * d * d, al = u > 0.18 ? 1 : max(0, u / 0.18), X = q.x, hb = yh + 94, ht = hb - 40, near = clamp(1 - (q.y - hb) / 120, 0, 1);
      let gr = g.createLinearGradient(0, ht + 18, 0, hb + 3); gr.addColorStop(0, 'rgba(90,50,6,0)'); gr.addColorStop(1, 'rgba(70,36,4,0.6)'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = al; g.fillStyle = gr; g.beginPath(); g.rect(X - 37.5, ht + 18, 75, 24.5); g.fill();
      gr = g.createLinearGradient(X - 34, 0, X + 34, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.62, 'rgba(255,246,208,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); hdLens(X - 34, ht + 1.6, X + 34, ht + 1.6, 2.4, 0.35); g.fill();
      g.fillStyle = 'rgba(60,30,4,0.5)'; g.beginPath(); g.rect(X - 25, ht + 1, 1.3, 38); g.rect(X + 23.7, ht + 1, 1.3, 38); g.fill();
      hdGlow(X, q.y, 40 + 60 * near, '#ffd870', 0.34 * al * near, 5 + 5 * near); hdGlow(X, q.y, 22 + 26 * near, '#fff6d0', 0.3 * al * near, 3 + 2 * near); }); return r; }; }
