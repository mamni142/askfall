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
  const A = finAct(); finAir(A); const x = FIN.lx, tq = floor(time * 8), fk = k => 1 + (hash(tq, k) - 0.5) * 0.12, play = state === 'play';
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; x.drawImage(A.base, 0, 0); x.globalCompositeOperation = 'lighter'; x.setTransform(1, 0, 0, 1, 0, VY);
  const L = (wx, y, rx, ry, a, c, pw) => { const X = round(wx - cx); rx = finQ(rx); ry = finQ(ry); if (X < -rx || X > W + rx || !(a > 0) || y !== y) return; x.globalAlpha = min(1, a); x.drawImage(finDisc(rx, ry, c || A.add, 4, pw || 1.2), X - rx, round(y) - ry); };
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
  if (play) { x.globalCompositeOperation = 'source-over'; const PL = (typeof WPL !== 'undefined' && WPL) || plats;
    const LX = []; for (const a of ACC) LX.push(a[0]); for (const a of TL) LX.push(a[0]); for (const f of fires) LX.push(f.x); for (const wx of T.wins) LX.push(wx);
    /* the shadow grows long and leans away from the nearest strong light */
    const sh = (wx, y, w, k) => { const X = round(wx - cx); if (X < -40 || X > W + 40 || y !== y) return; let fy = GY, ld = 0, lk = 0; for (const lx of LX) { const d = abs(wx - lx); if (d < 170 && 1 - d / 170 > lk) { lk = 1 - d / 170; ld = wx >= lx ? 1 : -1; } } for (const q of PL) if (q.y >= y - 3 && q.y < fy && abs(wx - q.x) <= q.w / 2 + 2) fy = q.y;
      const lift = clamp((fy - y) / 64, 0, 1), r0 = max(3, round(w * (1 - 0.55 * lift))), rx = round(r0 * (1 + 0.9 * lk)); x.globalAlpha = k * (1 - 0.65 * lift); x.drawImage(finDisc(rx, 3, FINK, 2, 0.7), X - rx + round(ld * (rx - r0)), fy - 2); };
    for (const h of heroes) if (h.st !== 'dead') sh(h.x, h.y, 12, 1);
    for (const e of ens) if (!e.dead && (e._st || e.st) !== 'spawn' && e.type !== 'boss' && !e.gb) { const D = typeof EDEF !== 'undefined' && EDEF[e.type], fly = D && D.fly; sh(e.x, e.y, clamp(round((e.w || (e.h || 30) * 0.5) * 1.2), 8, 18), fly ? 0.75 : 1); } }
  x.globalAlpha = 1; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.drawImage(FIN.lm, 0, -VY); g.globalCompositeOperation = 'source-over';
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
  if (lv) finEdge(lv); finWrath();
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
