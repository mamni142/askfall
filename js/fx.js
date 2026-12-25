/* Askfall: light passes and full-resolution atmosphere over the pixel canvas. */
/* ---------- heavy gothic light: a darkness layer with holes burnt by every light source ---------- */
const LITE = { cv: null, x: null, top: null };
function lightPass(cx) {
  if (!T) return; if (!LITE.cv) { LITE.cv = mk(W / 2, H / 2); LITE.x = LITE.cv.getContext('2d'); LITE.top = mk(1, H); const tc = LITE.top.getContext('2d'), gr = tc.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(2,1,6,0.42)'); gr.addColorStop(0.3, 'rgba(2,1,6,0.08)'); gr.addColorStop(0.78, 'rgba(2,1,6,0)'); gr.addColorStop(1, 'rgba(2,1,6,0.38)'); tc.fillStyle = gr; tc.fillRect(0, 0, 1, H); }
  const x = LITE.x, dark = (T && T.key && { moor: 0.3, plague: 0.34, fortress: 0.3, cathedral: 0.42, crypt: 0.46 }[T.key]) || (act === 0 ? 0.3 : act === 1 ? 0.42 : 0.46); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W / 2, H / 2); x.fillStyle = `rgba(3,1,8,${dark})`; x.fillRect(0, 0, W / 2, H / 2); x.globalCompositeOperation = 'destination-out';
  const hole = (wx, y, r, a) => { const X = (wx - cx) / 2; if (X < -r || X > W / 2 + r) return; const gr = x.createRadialGradient(X, y / 2, 0, X, y / 2, r / 2); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.5, `rgba(0,0,0,${a * 0.55})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(X - r / 2, y / 2 - r / 2, r, r); };
  const fk = k => 0.86 + 0.14 * sin(time * 9 + k * 3.7) * sin(time * 5.1 + k);
  ACC.forEach((a, k) => hole(a[0], a[1], a[2] * 3.2 * fk(k), min(1, a[3] * 1.15)));
  (T.lights || []).forEach((a, k) => hole(a[0], a[1] - 10, a[2] * 2.6 * fk(k + 40), 0.9));
  for (const wx of T.wins) { hole(wx, 110, 150, 0.8); hole(wx - 40, GY, 120, 0.55); }
  for (const f of fires) hole(f.x, (f.y ?? GY) - 8, 90 * fk(f.x), 0.9);
  for (const h of heroes) if (h.st !== 'dead') hole(h.x, h.y - 20, h.wrath > 0 ? 170 : h.id ? 150 : 120, h.wrath > 0 || h.id ? 0.95 : 0.85);
  for (const s of shots) hole(s.x, s.y, 60, 0.8); for (const e of ens) if (e.elite || e.pack || e.type === 'boss') hole(e.x, e.y - 20, 80, 0.5); if (flash > 0 || lightning > 0) { x.fillStyle = `rgba(0,0,0,${min(1, max(flash, lightning) * 1.5)})`; x.fillRect(0, 0, W / 2, H / 2); }
  g.imageSmoothingEnabled = false; g.drawImage(LITE.cv, 0, 0, W, H); g.drawImage(LITE.top, 0, 0, W, H);
  // warm bloom on the sources and slanting shafts from the windows
  ACC.forEach((a, k) => { const X = a[0] - cx; if (X > -80 && X < W + 80) glow(X, a[1], a[2] * 1.6, T.glowc ? T.glowc + '0.9)' : 'rgba(255,170,80,0.9)', 0.16 * a[3] * fk(k)); });
  g.globalCompositeOperation = 'lighter'; for (const wx of T.wins) { const X = wx - cx; if (X < -160 || X > W + 160) continue; const a = 0.06 + 0.025 * sin(time * 0.6 + wx); g.fillStyle = (T.glowc || 'rgba(255,90,60,') + a + ')'; g.beginPath(); g.moveTo(X - 20, 46); g.lineTo(X + 20, 46); g.lineTo(X - 30, GY); g.lineTo(X - 110, GY); g.fill(); } g.globalCompositeOperation = 'source-over';
}
{ const f0 = drawFrontFx; drawFrontFx = function (cx) { f0(cx); lightPass(cx); }; }
/* ---------- full-resolution light layer: smooth bloom and vignette drawn at the screen's own pixel density ---------- */
const HI = { cv: null, x: null, w: 0, h: 0 };
function hiPass() {
  if (!HI.cv) { HI.cv = document.createElement('canvas'); HI.cv.id = 'hi'; cv.after(HI.cv); HI.x = HI.cv.getContext('2d'); }
  const d = min(window.devicePixelRatio || 1, 2, 2560 / max(1, cv.clientWidth)), w = round(cv.clientWidth * d), h = round(cv.clientHeight * d); if (!w || !h) return; if (w !== HI.w || h !== HI.h) { HI.w = HI.cv.width = w; HI.h = HI.cv.height = h; }
  const x = HI.x, k = w / W; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); if (state !== 'play' || !T) return;
  const cx = camX; x.globalCompositeOperation = 'lighter';
  const gl = (wx, y, r, rgb, a) => { const X = (wx - cx) * k, Y = y * k, R2 = r * k; if (X < -R2 || X > w + R2 || a <= 0) return; const gr = x.createRadialGradient(X, Y, 0, X, Y, R2); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.4, `rgba(${rgb},${a * 0.35})`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(X - R2, Y - R2, R2 * 2, R2 * 2); };
  const ac = (T.glowc || 'rgba(255,170,80,').replace('rgba(', '').replace(/,\s*$/, ''), fk = i => 0.85 + 0.15 * sin(time * 8 + i * 3.1) * sin(time * 4.7 + i);
  ACC.forEach((a, i) => gl(a[0], a[1], a[2] * 2.2, ac, 0.22 * a[3] * fk(i)));
  (T.lights || []).forEach((a, i) => gl(a[0], a[1] - 12, a[2] * 2, ac, 0.2 * fk(i + 30)));
  for (const wx of T.wins) gl(wx, 108, 110, ac, 0.1);
  for (const f of fires) gl(f.x, (f.y ?? GY) - 10, 70, '255,140,60', 0.3 * fk(f.x));
  for (const h of heroes) { if (h.st === 'dead') continue; if (h.wrath > 0) gl(h.x, h.y - 24, 90, '255,90,40', 0.32); else if (h.id) gl(h.x, h.y - 26, 70, '255,215,130', 0.2 + 0.05 * sin(time * 3)); }
  for (const s of shots) gl(s.x, s.y, 44, '255,230,190', 0.4);
  for (const e of ens) if (e.elite || e.type === 'boss') gl(e.x, e.y - 22, 60, '255,70,50', 0.16);
  hiAtmos(x, k, w, h, cx, ac);
  x.globalCompositeOperation = 'source-over'; const vg = x.createRadialGradient(w / 2, h * 0.52, h * 0.42, w / 2, h * 0.52, h * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); x.fillStyle = vg; x.fillRect(0, 0, w, h);
  if (typeof hiNums === 'function') hiNums(x, k, cx);
}
let REMH = 0;
{ const r2 = render; render = function () { r2(); const ch = cv.clientHeight; if (ch && ch !== REMH) { REMH = ch; document.documentElement.style.fontSize = ch / 100 + 'px'; } try { hiPass(); } catch (e) { } }; }

/* ---------- full-resolution atmosphere: light shafts, drifting ground fog, depth-of-field motes, fine rain, film grain ---------- */
const ATM = { fog: null, grain: null };
function hiAtmos(x, k, w, h, cx, ac) {
  if (!ATM.fog) { ATM.fog = mk(256, 64); const c = ATM.fog.getContext('2d'), im = c.createImageData(256, 64); for (let yy = 0; yy < 64; yy++) for (let xx = 0; xx < 256; xx++) { const u = xx / 256, n = fbm(xx * 0.035, yy * 0.09) * (1 - u) + fbm((xx - 256) * 0.035, yy * 0.09) * u, a = clamp((n - 0.36) * 2.4, 0, 1) * sin(yy / 64 * PI) ** 1.5, i = (yy * 256 + xx) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } c.putImageData(im, 0, 0);
    ATM.grain = mk(192, 192); const gc = ATM.grain.getContext('2d'), gi = gc.createImageData(192, 192); for (let i = 0; i < gi.data.length; i += 4) { const v = random() < 0.5 ? 0 : 255; gi.data[i] = gi.data[i + 1] = gi.data[i + 2] = v; gi.data[i + 3] = random() * 9; } gc.putImageData(gi, 0, 0); }
  const t = time; x.globalCompositeOperation = 'lighter';
  // slanting shafts of light
  const shaft = (X, top, wd, a) => { if (a <= 0 || X < -200 || X > W + 260) return; const gr = x.createLinearGradient(0, top * k, 0, GY * k); gr.addColorStop(0, `rgba(${ac},${a})`); gr.addColorStop(1, `rgba(${ac},0)`); x.fillStyle = gr; x.beginPath(); x.moveTo((X - wd / 2) * k, top * k); x.lineTo((X + wd / 2) * k, top * k); x.lineTo((X - 70 + wd) * k, GY * k); x.lineTo((X - 70 - wd) * k, GY * k); x.fill(); };
  if (T.wins.length) for (const wx of T.wins) shaft(wx - cx, 50, 34, 0.09 + 0.03 * sin(t * 0.7 + wx)); else for (let i = 0; i < 5; i++) shaft((((i * 173 + 60 - cx * 0.5) % 760) + 760) % 760 - 140, 0, 16 + i * 5, 0.035 + 0.025 * sin(t * 0.4 + i * 1.9));
  // ground fog in two drifting sheets
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  for (const [sp, y0, hh, a, par] of [[7, 176, 50, 0.06, 0.7], [-11, 198, 68, 0.1, 1.15]]) { const tw = 420 * k, off = (((t * sp - cx * par) * k) % tw + tw) % tw; x.globalAlpha = a; for (let X = off - tw; X < w; X += tw) x.drawImage(ATM.fog, X, y0 * k, tw + 1, hh * k); } x.globalAlpha = 1;
  // out-of-focus motes close to the lens
  for (let i = 0; i < 7; i++) { const r = (3 + hash(i, 71) * 8) * k, X = ((((hash(i, 72) * 900 + t * (4 + hash(i, 73) * 9) - cx * 1.4) % 700) + 700) % 700 - 110) * k, Y = ((hash(i, 74) * 300 - t * (3 + hash(i, 75) * 7)) % 300 + 300) % 300 * k - 15 * k, a = 0.035 + 0.045 * (0.5 + 0.5 * sin(t * 1.3 + i)); const gr = x.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, `rgba(${ac},${a})`); gr.addColorStop(0.7, `rgba(${ac},${a * 0.8})`); gr.addColorStop(1, `rgba(${ac},0)`); x.fillStyle = gr; x.fillRect(X - r, Y - r, r * 2, r * 2); }
  // fine rain in three depths, with splashes on the ground
  if (T.rain) { x.lineCap = 'round'; for (let L2 = 0; L2 < 3; L2++) { const sp = 300 + L2 * 130, len = 9 + L2 * 7; x.lineWidth = max(1, (0.35 + L2 * 0.3) * k); x.strokeStyle = `rgba(190,225,225,${0.1 + L2 * 0.05})`; x.beginPath(); for (let i = 0; i < 34; i++) { const yy = (hash(i, 80 + L2) * 340 + t * sp) % 340 - 30, xx = (((hash(i, 90 + L2) * 620 - yy * 0.24 - cx * (0.4 + L2 * 0.4)) % 620) + 620) % 620 - 60; x.moveTo(xx * k, yy * k); x.lineTo((xx - len * 0.24) * k, (yy + len) * k); } x.stroke(); }
    x.strokeStyle = 'rgba(200,235,235,0.3)'; x.lineWidth = max(1, 0.5 * k); x.beginPath(); for (let i = 0; i < 14; i++) { const ph = (t * 2.2 + hash(i, 97)) % 1, X = ((((hash(i + floor(t * 2.2 + hash(i, 97)) * 7, 98) * 560 - cx) % 560) + 560) % 560 - 40) * k, r = (1 + ph * 5) * k; x.moveTo(X + r, GY * k); x.ellipse(X, (GY + 1) * k, r, r * 0.3, 0, 0, PI, true); } x.stroke(); }
  // film grain
  x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = false; const gs = 192 * max(1, round(k / 2)), ox = -floor(random() * gs), oy = -floor(random() * gs); for (let Y = oy; Y < h; Y += gs) for (let X = ox; X < w; X += gs) x.drawImage(ATM.grain, X, Y, gs, gs);
}
