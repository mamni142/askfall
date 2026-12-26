// Enemy and NPC sprites. Everything is drawn in local space: feet at (0,0), facing +x.
// ol outline, b* bone, f* dead flesh, g* gore, s* iron, z* bell bronze
const ENM = { ol: '#07050a', b0: '#474236', b1: '#746d5a', b2: '#a0987f', f0: '#33222a', f1: '#553a40', f2: '#7c5652', f3: '#a67c6c', b3: '#d8d0b8', c0: '#120e14', c1: '#221a22', c2: '#3a2e38', g0: '#3a0810', g1: '#74101a', g2: '#b3202a', s0: '#191822', s1: '#33313f', s2: '#565468', s3: '#9896b2', z0: '#1e1a12', z1: '#3a3222', z2: '#6a5a34', z3: '#9a8650', au: '#8a6a2c' };
// two-bone IK: returns [jointX, jointY, endX, endY]; dir -1 bends towards +x for a hanging limb
function enmIK(ax, ay, bx, by, l1, l2, dir) {
  let dx = bx - ax, dy = by - ay, d = max(0.01, hypot(dx, dy)); const m = l1 + l2 - 0.05;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = Math.atan2(dy, dx) + dir * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + cos(a) * l1, ay + sin(a) * l1, ax + dx, ay + dy];
}
// same pixels as line() with a w*w brush, but each straight run is one rect instead of one rect per pixel
function enmLn(x0, y0, x1, y1, c, w) {
  x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); w = w || 1; g.fillStyle = WH ? '#ffffff' : PM && PM[c] || c;
  const dx = abs(x1 - x0), dy = abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, xm = dx >= dy; let er = dx - dy, rx = x0, ry = y0;
  for (let i = 0; i < 400; i++) {
    const fin = x0 === x1 && y0 === y1; let nx = x0, ny = y0;
    if (!fin) { const e2 = er * 2; if (e2 > -dy) { er -= dy; nx += sx; } if (e2 < dx) { er += dx; ny += sy; } }
    if (fin || (xm ? ny !== y0 : nx !== x0)) { if (xm) g.fillRect(min(rx, x0), y0, abs(x0 - rx) + w, w); else g.fillRect(x0, min(ry, y0), w, abs(y0 - ry) + w); rx = nx; ry = ny; }
    if (fin) break; x0 = nx; y0 = ny;
  }
}
// outlined limb segment, centred on the line, with an optional highlight on the front edge
function enmSeg(x0, y0, x1, y1, w, c, hi) {
  const o = w >> 1; enmLn(x0 - o - 1, y0 - o - 1, x1 - o - 1, y1 - o - 1, ENM.ol, w + 2); enmLn(x0 - o, y0 - o, x1 - o, y1 - o, c, w);
  if (hi) enmLn(x0 - o + w - 1, y0 - o, x1 - o + w - 1, y1 - o, hi, 1);
}
// a hanging strand (hair, chain, tendril, drool): off(j) is the sideways offset of row j; equal rows merge into one rect
function enmDangle(x, y, n, off, c, w, tip) {
  let j0 = 0, o0 = round(off(0));
  for (let j = 1; j <= n; j++) { const o = j < n ? round(off(j)) : 1e9; if (o !== o0) { R(x + o0, y + j0, w || 1, j - j0, c); j0 = j; o0 = o; } }
  if (tip) R(x + round(off(n - 1)), y + n - 1, 1, 1, tip);
}
// cloth hanging behind a figure: columns run backwards from x0, a wave travels to the trailing edge
function enmCloth(x0, y0, n, len, stream, c0, c1, hem, taper, ph, torn, hi) {
  for (let i = 0; i < n; i++) {
    const a = time * 5 - i * 0.55 + ph, top = y0 + round(i * (0.8 - stream * 0.5)), hh = max(2, round(len - i * (taper + stream * 0.3) - stream * len * 0.3 + sin(a) * (0.6 + i * 0.2 * (0.5 + stream))) - (torn && i * 5 % 7 < 3 ? torn : 0));
    R(x0 - i, top, 1, hh, hi && cos(a) > 0.86 ? hi : cos(a) > 0.3 ? c1 : c0); R(x0 - i, top + hh - 1, 1, 1 + (i * 7 % 5 < 2 ? 1 + i % 3 : 0), hem);
  }
  R(x0 - n, y0 + round(n * (0.8 - stream * 0.5)), 1, max(2, round(len - n * taper - stream * len * 0.3) - 3), ENM.ol);
}
/* PAINTED PARTS. A part is a little pixel map: S.r rows of characters, S.p what colour each character is ('.' is empty),
   S.a the anchor [x, y] inside the map, S.g the tone ramps (dark to light) the map uses. Maps are painted lit from the
   upper BACK (local -x), which is the upper left when the creature faces right; when it faces left the canvas is mirrored,
   so enmMap is asked for lx > 0 and swaps the tones inside every run of one ramp: the light stays in the upper left. */
function enmMap(S, x, y, lx, sh) {
  const k = lx > 0 ? '_f' : '_n'; let L = S[k];
  if (!L) { L = S[k] = []; const rp = {}; (S.g || []).forEach((s, gi) => { for (const ch of s) rp[ch] = gi; });
    S.r.forEach((row, y0) => { const ch = row.split(''), n = ch.length;
      if (lx > 0) for (let i = 0; i < n;) { const r0 = rp[ch[i]]; if (r0 === undefined) { i++; continue; } let j = i; while (j < n && rp[ch[j]] === r0) j++; const sg = ch.slice(i, j).reverse(); for (let m = i; m < j; m++) ch[m] = sg[m - i]; i = j; }
      for (let i = 0; i < n;) { const c = ch[i]; let j = i + 1; while (j < n && ch[j] === c) j++; if (S.p[c]) L.push([i - S.a[0], y0 - S.a[1], j - i, S.p[c]]); i = j; } }); }
  x = round(x); y = round(y); if (sh) { const n = max(1, S.a[1]); for (const r of L) R(x + r[0] + round(sh * -r[1] / n), y + r[1], r[2], 1, r[3]); } else for (const r of L) R(x + r[0], y + r[1], r[2], 1, r[3]);
}
/* a limb segment in three tones: lit on the side (or the top, when it lies flat) that faces the light; ol is the colour
   of a 1 px edge round it, given only when it crosses the body in front (the shared finish outlines the silhouette) */
function enmLimb(x0, y0, x1, y1, w, cd, cm, cl, lx, ol) {
  const o = w >> 1, hz = abs(x1 - x0) > abs(y1 - y0); if (ol) enmLn(x0 - o - 1, y0 - o - 1, x1 - o - 1, y1 - o - 1, ol, w + 2); enmLn(x0 - o, y0 - o, x1 - o, y1 - o, cm, w); if (w < 2) return;
  if (hz) { enmLn(x0 - o, y0 - o, x1 - o, y1 - o, cl, 1); if (w > 2) enmLn(x0 - o, y0 - o + w - 1, x1 - o, y1 - o + w - 1, cd, 1); }
  else { const a = lx < 0 ? 0 : w - 1; enmLn(x0 - o + a, y0 - o, x1 - o + a, y1 - o, cl, 1); if (w > 2) enmLn(x0 - o + w - 1 - a, y0 - o, x1 - o + w - 1 - a, y1 - o, cd, 1); }
}
/* a blow lands: the pose snaps to its extreme, is HELD for a tenth of a second, then eases home */
function enmHitK(e) { return enmHitT(e) > 0 ? 1 : 0; }
function enmHold(st, t, raw) { return raw ? 1 : st !== 'hurt' ? 0 : t < 0.12 ? 1 : 1 - ease(min(1, (t - 0.12) / 0.2)); }
/* THE FINISH EVERY CREATURE GETS (also the six in js/monsters.js): the figure is drawn into a buffer the way it faces on
   screen, then put down with (1) a closed 1 px near-black outline, and (2) a 1 px lit edge in the act's rim colour (T.rim)
   on every edge that faces the key light, upper left. Whole pixels only: no scaling, no blur, no alpha ramps.
   fn draws the figure in its local space (feet at 0,0, facing +x). Returns false when it could not be done (then draw plainly). */
const ENM_BUF = { c: null, W: 168, H: 164, ox: 84, oy: 138, m: typeof WeakMap === 'function' ? new WeakMap() : null, fr: 0, ms: 0, n: 0 };
const ENM_SL = { husk: 20, lancer: 20, brute: 26, riddare: 16, pest: 12, bodel: 16, hund: 60 };   // ground covered by one full walk cycle, so a planted foot stays planted
/* Cost: the finished sprite of each creature is kept in its own small canvas (a side table keyed by the enemy object, so
   nothing is added to the enemy's data) and rebuilt on every second frame only, half the creatures on each frame; on the
   other frame it is one drawImage. The pose therefore animates at 30 per second, the position at 60.
   The rim is a light, not a halo: only edges that face up, and only where the 3 px above them are open air, so the gaps
   between limbs and the undersides stay dark. */
function enmLit(e, fn, rimCol, hot) {
  const B = ENM_BUF; if (typeof mk !== 'function' || !B.m) return false; const old = g, f = e.face < 0 ? -1 : 1;
  try { let K = B.m.get(e); if (!K) { K = { cv: mk(B.W, B.H), f: 0, fr: -9, k: (B.n++) & 1 }; try { K.cv.getContext('2d', { willReadFrequently: true }); } catch (x) { } B.m.set(e, K); }
    const fr = round(time * 60), hf = enmHitT(e); if (hf > (K.hf || 0) + 1e-6 || fr < K.hs) K.hs = fr; K.hf = hf; const imp = hf > 0 ? (fr - K.hs < 1 ? 2 : 1) : 0, key = e.st + (e.atk || '') + imp + (hot ? 'h' : '');
    if (K.f !== f || K.key !== key || fr - K.fr >= 2 || fr < K.fr || ((fr & 1) === K.k && fr !== K.fr)) {
      const hdE = typeof fxhdEnm === 'function' && fxhdEnm(); enmBuild(K.cv, f, fn, hot ? '#ffe6ae' : rimCol, imp === 1 || imp === 2 && hdE, hot, e); if (imp === 2 && !hdE) enmTwoTone(K.cv); K.f = f; K.fr = fr; K.key = key; if (e.elite === 'snabb') enmGhBuild(K); }
    g.save(); g.scale(f, 1); const ln = e.elite === 'snabb' && K.gh ? 1 : 0;
    if (e.elite === 'eld') enmAfxBack(e, f); else if (ln) { const sp = 5 + min(4, round(abs(e.vx) / 30)); for (let i = 3; i >= 1; i--) enmBlit(K.gh[i - 1], e, f, -f * sp * i, 0, 1); }
    enmBlit(K.cv, e, f, hf > 0 ? f * enmHitD(e) * 2 : 0, hf > 0, ln); if (hf > 0 && typeof fxhdEnmRim === 'function') fxhdEnmRim(e, K.cv, f, hf, enmHitD(e), f * enmHitD(e) * 2); g.restore(); return true;
  } catch (x) { g = old; B.bad = (B.bad | 0) + 1; if (B.bad > 3) enmLit = function () { return false; }; return false; }
}
/* BEING STRUCK (js/game.js sets e.hitF seconds left, e.hitD direction, e.hitW weight; until it does, e.flash and the
   knock-back stand in for them). Frame 1: the finished sprite cut down to two hard tones, a hot light and a deep dark,
   split at the body's own middle value. Then, while the moment lasts: every tone one flat step lighter with the outline
   kept, the sprite pushed 2 px along the blow and squashed 1 px (its upper half moved down one row), in a flinch pose
   chosen by the side the blow came from (q.hk how far, q.hd -1 thrown back / 1 folded forward). Never a white box. */
/* ELITE SILHOUETTES and WAITING (installs 18 and 19). One change of outline per affix, drawn here for every kind:
   eld: a mantle of licking flame behind the shoulders (three drawn frames) and a charred body; snabb: three hard-edged
   after-images and a 3 px forward lean in whole-pixel bands; skold: grown stone, a jagged crest behind the back and a slab on
   each shoulder, at the creature's true size. Drawing only: hit boxes and numbers are untouched. */
const AFX_SH = { husk: [5, -30, 5], lancer: [-1, -37, 5], wraith: [-1, -29, 6], brute: [0, -47, 12], hund: [4, -15, 9], riddare: [-1, -35, 6], hangd: [0, -30, 5], pest: [0, -29, 9], garg: [0, -19, 6], bodel: [-1, -39, 8] };   // shoulder line facing right [x, y] and how far behind it the back ends
function enmAfxSh(e) { if (AFX_SH[e.type]) return AFX_SH[e.type]; const o = typeof ENM_EL !== 'undefined' && ENM_EL[e.type], M = typeof MON !== 'undefined' && MON.def && MON.def[e.type], y = o ? o[1] + 12 : M && M.eye ? M.eye[1] + 6 : -round((e.h || 40) * 0.8); return [(o ? o[0] : M && M.eye ? M.eye[0] : 0) - 3, y]; }   // the shoulder line, facing right
/* the fire mantle. A frame is a row of tongues [place across the back -1..1, height, half width, lean]; every tongue is
   drawn as stacked rows that narrow and curl backwards: a near-black red edge, a red body, an orange inside, a pale root */
const AFX_FL = [
  [[-1, 9, 2, -3], [-0.45, 13, 3, -2], [0.1, 10, 2, -1], [0.6, 12, 3, -2], [1, 7, 2, -1]],
  [[-0.9, 12, 3, -4], [-0.3, 9, 2, -1], [0.2, 14, 3, -3], [0.75, 8, 2, -1], [1, 10, 2, -2]],
  [[-1, 7, 2, -2], [-0.55, 11, 2, -3], [-0.05, 13, 3, -2], [0.5, 9, 2, -2], [0.95, 12, 3, -3]]];
function enmAfxBack(e, f) { const S = enmAfxSh(e), w = (e.w || 10) + 2, x0 = f * S[0], base = S[1] + 4, F = AFX_FL[floor(time * 12 + e.ph * 7) % 3];
  const pass = (kh, dw, pad, col) => { for (const t of F) { const H = max(2, round(t[1] * kh)) + pad, cx = x0 + f * round((t[0] * 0.9 - 0.45) * w);
    for (let y = 0; y < H; y++) { const u = y / H, hw = max(0, round((t[2] + dw) * (1 - u * u))) + pad; if (t[2] + dw < 0 && y > 1) break; R(cx + f * round(t[3] * u * u) - hw, base - y, hw * 2 + 1, 1, col); } } };
  R(x0 - f * round(w * 0.45) - w - 1, base - 2, w * 2 + 3, 4, '#1a0806'); pass(1, 0, 1, '#1a0806'); R(x0 - f * round(w * 0.45) - w, base - 2, w * 2 + 1, 3, '#c8280e'); pass(1, 0, 0, '#c8280e'); pass(0.66, -1, 0, '#ff7a3a'); pass(0.3, -2, 0, '#ffe6ae');
  for (let i = 0; i < 5; i++) { const u = (time * 1.3 + i * 0.37 + e.ph) % 1, x = x0 + f * (((i * 29) % (w * 2 + 1)) - w - round(w * 0.45)) - f * round(u * 6), y = base - 9 - round(u * 15); R(x, y, 1, u < 0.5 ? 2 : 1, u < 0.35 ? '#ffe6ae' : u < 0.7 ? '#ff7a3a' : '#c8280e'); } }
/* stone, lit from the upper left of the screen whichever way the creature faces. cols = heights of a jagged shard, one per
   pixel column from left to right; painted light first so it can also be laid BEHIND a finished figure */
function enmAfxShard(ax, x, yb, cols) { const n = cols.length;
  for (let i = 0; i < n; i++) { const h = cols[i], up = i === 0 || h > cols[i - 1]; ax.fillStyle = up ? '#d0ceb8' : '#a6a492'; ax.fillRect(x + i, yb - h, 1, 1); if (i === 0 || cols[i - 1] < h - 2) { ax.fillStyle = '#a6a492'; ax.fillRect(x + i, yb - h + 1, 1, h - 1); } if (i === n - 1 || cols[i + 1] < h - 1) { ax.fillStyle = '#4a483e'; ax.fillRect(x + i, yb - h + 2, 1, max(1, h - 2)); } }
  ax.fillStyle = '#2e2c26'; ax.fillRect(x + (n >> 1), yb - cols[n >> 1] + 3, 1, 3); ax.fillStyle = '#7c7a6a'; for (let i = 0; i < n; i++) ax.fillRect(x + i, yb - cols[i], 1, cols[i]); }
const AFX_SLAB = [['..hhhhh..', '.hmmmmmd.', 'hlmmkmmdd', 'hlmmmkmdk', 'lmmmmmddk', '.mddddkk.', '..kkkk...'], ['.hhhhhh.', 'hlmmmmdd', 'hmmkmmdk', 'lmmmkddk', '.dddkkk.']], AFX_SC = { h: '#d0ceb8', l: '#a6a492', m: '#7c7a6a', d: '#4a483e', k: '#2e2c26' };
function enmAfxSlab(ax, M, x, y) { for (let j = 0; j < M.length; j++) { const r = M[j]; for (let i = 0; i < r.length;) { const c = r[i]; let n = i + 1; while (n < r.length && r[n] === c) n++; if (AFX_SC[c]) { ax.fillStyle = AFX_SC[c]; ax.fillRect(x + i, y + j, n - i, 1); } i = n; } } }
function enmAfxBody(ax, e, afx, f) { const B = ENM_BUF, h = e.h || 40, w = e.w || 10; ax.globalCompositeOperation = 'source-atop';
  if (afx === 'eld') { ax.fillStyle = 'rgba(22,9,6,0.5)'; ax.fillRect(0, 0, B.W, B.H); const fr = floor(time * 5);                                    // charred, with embers still alive in the cracks
    for (let i = 0; i < 9; i++) { const x = B.ox + ((i * 37 + fr * 13) % (w * 2 + 1)) - w, y = B.oy - 3 - ((i * 53 + fr * 7) % max(8, h - 6)); ax.fillStyle = i % 3 ? '#ff7a3a' : '#ffd070'; ax.fillRect(x, y, 1, 1 + (i & 1)); } }
  else if (afx === 'skold') { ax.fillStyle = 'rgba(128,124,110,0.34)'; ax.fillRect(0, 0, B.W, B.H); const S = enmAfxSh(e), bx = B.ox + f * S[0], by = B.oy + S[1], low = h < 24;   // stone-skinned
    ax.globalCompositeOperation = 'source-over';                                       // a slab grown over each shoulder, in front
    enmAfxSlab(ax, AFX_SLAB[0], bx - (S[2] || 6) - 3, by - 3); enmAfxSlab(ax, AFX_SLAB[1], bx + (S[2] || 6) - 5, by - 2);
    ax.globalCompositeOperation = 'destination-over';                                  // the crest: three shards standing up behind the back
    const bk = f > 0 ? [4, 7, 11, 13, 10, 8, 5] : [5, 8, 10, 13, 11, 7, 4], md = f > 0 ? [6, 10, 14, 11, 7] : [7, 11, 14, 10, 6], k = low ? 0.55 : 1, sc = a => a.map(v => max(2, round(v * k)));
    const bw = S[2] || 6; enmAfxShard(ax, bx - f * round(bw * 0.4) - 2, by + 3, sc(md)); enmAfxShard(ax, bx - f * bw - 3, by + 8, sc(bk)); }
  ax.globalCompositeOperation = 'source-over'; }
/* the fast one's after-images: its own sprite gone cold and dark, thinned through an ordered dither (three steps), inside a
   hard near-black edge that is never thinned, so they hold on a busy wall. Built when the sprite is, kept beside it. */
const ENM_GH = { m: null, s: null };
function enmGhBuild(K) { const B = ENM_BUF, G = ENM_GH;
  if (!G.m) { const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; G.m = [8, 4, 2].map(n => { const c = mk(B.W, B.H), x = c.getContext('2d'); x.fillStyle = '#ffffff'; for (let j = 0; j < 16; j++) if (BY[j] < n) x.fillRect(j & 3, j >> 2, 1, 1); for (let s = 4; s < B.W; s *= 2) x.drawImage(c, 0, 0, s, 4, s, 0, s, 4); for (let s = 4; s < B.H; s *= 2) x.drawImage(c, 0, 0, B.W, s, 0, s, B.W, s); return c; }); G.s = [mk(B.W, B.H), mk(B.W, B.H)]; }
  const s = G.s[0], r = G.s[1], sx = s.getContext('2d'), rx = r.getContext('2d');
  rx.globalCompositeOperation = 'copy'; rx.drawImage(K.cv, 0, 0); rx.globalCompositeOperation = 'destination-in'; rx.drawImage(K.cv, 1, 0); rx.drawImage(K.cv, -1, 0); rx.drawImage(K.cv, 0, 1); rx.drawImage(K.cv, 0, -1);
  sx.globalCompositeOperation = 'copy'; sx.drawImage(K.cv, 0, 0); sx.globalCompositeOperation = 'destination-out'; sx.drawImage(r, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#07050a'; sx.fillRect(0, 0, B.W, B.H);
  rx.globalCompositeOperation = 'copy'; rx.drawImage(K.cv, 0, 0); rx.globalCompositeOperation = 'source-atop'; rx.fillStyle = 'rgba(40,96,150,0.5)'; rx.fillRect(0, 0, B.W, B.H);
  if (!K.gh) K.gh = [mk(B.W, B.H), mk(B.W, B.H), mk(B.W, B.H)];
  for (let i = 0; i < 3; i++) { const x = K.gh[i].getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(r, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(G.m[i], 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(s, 0, 0); } }
/* puts a finished sprite down in whole-pixel bands: hit = the upper half one row lower (the squash of a blow),
   ln = the fast elite's lean, each quarter of its height one pixel further forward */
function enmBlit(cv, e, f, px, hit, ln) { const B = ENM_BUF; if (!hit && !ln) { g.drawImage(cv, -B.ox + px, -B.oy); return; }
  const h = max(16, e.h || 40), cut = B.oy - (e.h >> 1), L = [1, 2, 3].map(k => B.oy - round(h * k / 4)), ys = [0, B.H]; if (hit) ys.push(cut); if (ln) for (const y of L) ys.push(y); ys.sort((a, b) => a - b);
  for (let i = 0; i < ys.length - 1; i++) { const y0 = ys[i], y1 = ys[i + 1]; if (y1 <= y0) continue; let dx = 0; if (ln) for (const y of L) if (y >= y1) dx += f; g.drawImage(cv, 0, y0, B.W, y1 - y0, -B.ox + px + dx, -B.oy + y0 + (hit && y1 <= cut ? 1 : 0), B.W, y1 - y0); } }
/* THE WAITING FEINT. A husk, hound or lancer that waits its turn shows its teeth: the first fifth of its wind-up pose and
   back, 0.6 s. It must never read as an attack, so: one waiter at a time (one slot every 3.5 s, given to one creature when
   the slot opens), never inside its own reach of a hero (plus 12 px), never with a token, and the pose carries no reach
   mark, no glint, no brighter eye and no sound (q.fe tells the sprite). Drawing and its own feet only; nothing is sent. */
const ENM_FE = { slot: -1, who: null };
function enmFeOk(e) { const R = MON.role && MON.role[e.type]; if (!R || R.adv || !R.hold || R.cls !== 'm' || e.dead) return false;
  const st = MON.rend && e._st ? e._st : e.st; if (st !== 'mv' || e.go > 0 || e.tk || e.flee > 0 || e.hsT > 0 || enmHitT(e) > 0 || e.x < camX + 8 || e.x > camX + W - 8 || e.y < GY - 1) return false;
  const M = MON.def[e.type], D = EDEF[e.type], rch = (M ? max(M.reach || 0, M.reach2 || 0) : D.reach || 0) + 12;
  for (const h of heroes) if (h.st !== 'dead' && abs(h.x - e.x) < rch) return false; return true; }
function enmTaunt(e) { if (typeof MON === 'undefined' || !MON.role) return 0; const F = ENM_FE, P = 3.5, sl = floor(time / P), u = time - sl * P; if (u >= 0.6) return 0;
  if (F.slot !== sl) { F.slot = sl; F.who = null; const L = []; for (const o of ens) if (enmFeOk(o)) L.push(o); if (L.length) F.who = L[sl % L.length]; }
  if (F.who !== e) return 0; if (!enmFeOk(e)) { F.who = null; return 0; } return sin(u / 0.6 * PI); }
function enmTauntQ(e, q, wd, a) { if (q.raw || abs(e.vx) > 10) return; const tn = enmTaunt(e); if (tn <= 0) return; q.st = 'wind'; q.a = a; q.wl = 0.2 * tn; q.wu = ease(q.wl); q.mov = false; q.s = 0; q.c = 1; q.t = q.wl * wd; q.fe = 1; }
/* CONTACT SHADOW (install 21). A stepped ellipse on the floor under the creature: it shrinks and thins as the creature leaves
   the ground (a leaping hound, a stooping gargoyle, the hängling on its rope). js/fx.js lays exactly this shape under the
   four older kinds in its light map; the six kinds of js/monsters.js are masked from it while the picture is drawn (they
   wear the state it skips), so theirs is put down here, with fx.js's own disc when it is loaded so both families match.
   mine = 1: draw it here even when fx.js is loaded. Replaces the flat 2 px band. */
function enmShadow(e, X, D, mine) { const st = MON && MON.rend && e._st ? e._st : e.st; if (st === 'spawn') return; const fx = typeof finDisc === 'function' && typeof FINK !== 'undefined'; if (fx) return;   /* js/fx.js owns the shadow of all ten kinds from install 22 on; below is only the fallback without it */
  const lift = clamp((GY - e.y) / 64, 0, 1), r0 = max(3, round(clamp(round((D.w || 12) * 0.6), 6, 18) * (1 - 0.55 * lift))), al = g.globalAlpha, k = (D.fly ? 0.46 : 0.58) * (1 - 0.65 * lift);
  if (fx) { g.globalAlpha = al * k; g.drawImage(finDisc(r0, 2, FINK, 2, 0.7), X - r0, GY - 1); g.globalAlpha = al; return; }
  const c = 'rgba(0,0,0,' + (lift < 0.5 ? 0.5 : 0.32) + ')'; if (r0 > 4) { R(X - r0 + 2, GY - 1, r0 * 2 - 4, 1, c); R(X - r0 + 2, GY + 1, r0 * 2 - 4, 1, c); } R(X - r0, GY, r0 * 2, 1, c); }
function enmHitT(e) { return e.hitF > 0 ? e.hitF : e.hitF === undefined && e.flash > 0 ? e.flash : 0; }
function enmHitD(e) { return e.hitD || sign(e.vx) || -e.face; }
function enmTwoTone(cv) { const x = cv.getContext('2d'), I = x.getImageData(0, 0, cv.width, cv.height), d = I.data; let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; if (l > 24) { sum += l; n++; } }
  const th = n ? sum / n : 60; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40) { const hi = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 > th; d[i] = hi ? 255 : 42; d[i + 1] = hi ? 244 : 8; d[i + 2] = hi ? 214 : 22; d[i + 3] = 255; }
  x.putImageData(I, 0, 0); }
function enmBuild(out, f, fn, rimCol, struck, hot, el) { const B = ENM_BUF, old = g; {
      const S = B.c || (B.c = [0, 1, 2].map(() => { const c = mk(B.W, B.H); try { c.getContext('2d', { willReadFrequently: true }); } catch (x) { } return c; })), a = S[0], b = S[1], c = S[2], ax = a.getContext('2d'), bx = b.getContext('2d'), cx = c.getContext('2d'), kx = out.getContext('2d');
      ax.setTransform(1, 0, 0, 1, 0, 0); ax.globalAlpha = 1; ax.globalCompositeOperation = 'source-over'; ax.clearRect(0, 0, B.W, B.H); ax.translate(B.ox, B.oy); ax.scale(f, 1);
      g = ax; try { fn(); } finally { g = old; } ax.setTransform(1, 0, 0, 1, 0, 0); if (struck) { ax.globalCompositeOperation = 'source-atop'; ax.fillStyle = 'rgba(255,236,208,0.3)'; ax.fillRect(0, 0, B.W, B.H); ax.globalCompositeOperation = 'source-over'; } if (el && (el.elite === 'eld' || el.elite === 'skold')) enmAfxBody(ax, el, el.elite, f);
      bx.globalCompositeOperation = 'copy'; bx.drawImage(a, 0, 0); bx.globalCompositeOperation = 'source-in'; bx.fillStyle = ENM.ol; bx.fillRect(0, 0, B.W, B.H);
      cx.globalCompositeOperation = 'copy'; cx.drawImage(b, 0, -1); cx.globalCompositeOperation = 'destination-out'; cx.drawImage(b, 0, 0); cx.drawImage(b, 0, 0); cx.drawImage(b, 0, 1); cx.drawImage(b, 0, 2); cx.drawImage(b, 0, 3);
      cx.globalCompositeOperation = 'source-in'; cx.fillStyle = rimCol || (typeof T !== 'undefined' && T && T.rim) || '#a8c0d2'; cx.fillRect(0, 0, B.W, B.H);
      kx.globalCompositeOperation = 'copy'; kx.drawImage(b, 1, 0); kx.globalCompositeOperation = 'source-over'; kx.drawImage(b, 0, 1); kx.drawImage(b, -1, 0); kx.drawImage(b, 0, -1); if (hot) { kx.globalCompositeOperation = 'source-in'; kx.fillStyle = '#ffe6ae'; kx.fillRect(0, 0, B.W, B.H); kx.globalCompositeOperation = 'source-over'; } kx.drawImage(a, 0, 0); kx.drawImage(c, 0, 0); } }
/* FOR THE BODY CUTS (js/game.js). enmCutBody(e) returns a NEW canvas each call with the creature's finished body in its
   hurt pose, outline and lit edge included, and nothing else: no slash arcs, trails, glows, spawn dirt, elite fire or reach
   marks. { cv, ox, oy, face }: the feet are at (ox, oy) in cv and it already faces the way the creature does (face is for
   information). Returns null if it cannot be made. enmBody(e) is the cheap one: the sprite as last shown, effects included. */
function enmCutBody(e) { if (!e || typeof mk !== 'function') return null; const B = ENM_BUF, old = g, fl = e.flash, f = e.face < 0 ? -1 : 1;
  try { const cv = mk(B.W, B.H); try { cv.getContext('2d', { willReadFrequently: true }); } catch (x) { } e.flash = 0; enmBuild(cv, f, () => drawEnemy(e, true), e.type === 'wraith' ? '#9a5ae0' : null); return { cv, ox: B.ox, oy: B.oy, face: f }; } catch (x) { g = old; return null; } finally { e.flash = fl; WH = false; } }
/* Where and how each kind comes apart. Plain data, one entry per kind (enmCut(e) looks it up, with a fallback):
     at     heights where the body may split, as fractions of its height from the feet (0) to the top (1), best cut first
     kind   'flesh' | 'bone' | 'stone' | 'ecto' (ecto: no solid halves, it tears into rags)
     flesh  [dark, mid, light] of the cut surface      bone  colour of what shows in the middle of it ('' for none)
     blood  [dark, mid, light] of what it bleeds       spill 0..1.5 how much
     h      height of the body in pixels, feet to top */
const ENM_CUT = {
  husk:    { at: [0.5, 0.85, 0.25], kind: 'flesh', flesh: ['#5a0810', '#b01420', '#e02a2a'], bone: '#d8d0b8', blood: ['#5a0810', '#b01420', '#e02a2a'], spill: 1, h: 34 },
  hund:    { at: [0.55, 0.8], kind: 'flesh', flesh: ['#5a0810', '#b01420', '#e02a2a'], bone: '#d8d0b8', blood: ['#5a0810', '#b01420', '#e02a2a'], spill: 1, h: 18 },
  lancer:  { at: [0.45, 0.8, 0.2], kind: 'bone', flesh: ['#2a2018', '#5a5048', '#8a8474'], bone: '#f0e8d0', blood: ['#3a3430', '#8a8474', '#d8d0b8'], spill: 0.3, h: 48 },
  wraith:  { at: [0.6, 0.35], kind: 'ecto', flesh: ['#1a1024', '#5a2a9a', '#9a5ae0'], bone: '', blood: ['#3a1470', '#9a5ae0', '#e8d0ff'], spill: 0.6, h: 40 },
  brute:   { at: [0.5, 0.78, 0.3], kind: 'flesh', flesh: ['#5a0810', '#b01420', '#e02a2a'], bone: '#d8d0b8', blood: ['#5a0810', '#b01420', '#e02a2a'], spill: 1.5, h: 62 },
  riddare: { at: [0.5, 0.82], kind: 'bone', flesh: ['#14121c', '#383646', '#5e5c78'], bone: '#d8d0b8', blood: ['#14121c', '#5e5c78', '#a8a6c2'], spill: 0.3, h: 46 },
  hangd:   { at: [0.4, 0.8], kind: 'flesh', flesh: ['#3a0810', '#74101a', '#b3202a'], bone: '#d8d0b8', blood: ['#3a5a10', '#9ac83c', '#e0ff8a'], spill: 0.8, h: 44 },
  pest:    { at: [0.5, 0.8], kind: 'flesh', flesh: ['#3a5a10', '#7a9a2c', '#c8d25a'], bone: '#8a8474', blood: ['#3a5a10', '#9ac83c', '#e0ff8a'], spill: 1.5, h: 36 },
  garg:    { at: [0.5, 0.75], kind: 'stone', flesh: ['#3a3e4c', '#767c8c', '#c8ccd8'], bone: '', blood: ['#3a3e4c', '#767c8c', '#c8ccd8'], spill: 0.5, h: 30 },
  bodel:   { at: [0.55, 0.82, 0.3], kind: 'flesh', flesh: ['#5a0810', '#b01420', '#e02a2a'], bone: '#d8d0b8', blood: ['#5a0810', '#b01420', '#e02a2a'], spill: 1.5, h: 56 } };
function enmCut(e) { return ENM_CUT[e && e.type] || ENM_CUT.husk; }
/* for other teams (shadows, reflections): the finished body of a living creature as it was last drawn, without glows.
   Returns { cv, ox, oy } (draw cv at screenX - ox, screenY - oy; it already faces the way the creature does) or null. */
function enmBody(e) { const K = ENM_BUF.m && ENM_BUF.m.get(e); return K && K.fr >= 0 ? { cv: K.cv, ox: ENM_BUF.ox, oy: ENM_BUF.oy } : null; }
/* where a blow will land: a row of ticks on the ground from the attacker to the end of its reach, filling in as the wind-up
   runs and turning white for the last fifth. Local space. */
function enmReach(len, wl) { if (wl <= 0.12) return; const n = floor(len / 3), k = Math.ceil(n * min(1, wl * 1.3)), hot = wl > 0.8, tk = floor(time * 13);
  for (let i = 1; i <= k; i++) { const x = i * 3, jy = (i * 7 % 3) - 1, wd = i === k ? 2 : 3;
    R(x - 1, -2 + jy, wd + 2, 3, '#07050a'); R(x, -1 + jy, wd, 1, hot ? '#ffe6ae' : i > k - 3 ? '#ff7a3a' : '#c8280e');
    if (i % 2 === 0 || i === k) { const h = 4 + ((i * 5 + tk) % 4) + (hot ? 4 : 0) + (i === k ? 4 : 0); R(x, -2 + jy - h, 1, h, '#c8280e'); if (h > 2) R(x, -1 + jy - h + 2, 1, h - 2, '#ff7a3a'); if (hot || i === k) R(x, -2 + jy, 1, 1, '#ffe6ae'); if (i === k) { R(x - 1, -2 + jy - h + 2, 1, h - 2, '#c8280e'); R(x + 1, -2 + jy - h + 3, 1, h - 3, '#c8280e'); } } } }
function enmArc(cx, cy, r, a0, a1, col) { const n = max(2, round(abs(a1 - a0) * r / 3)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, w = 1 + round(2 * i / n); R(cx + cos(a) * r, cy + sin(a) * r, w, w, col); } }
// elites: tongues of affix-coloured fire rising behind the body and a burning sigil on the ground, then a floating crown in front
const ENM_EL = { husk: [9, -40], lancer: [2, -61], wraith: [2, -53], brute: [6, -67], boss: [1, -112] };
function enmEliteBack(e, D) {
  const c = AFX[e.elite || e.pack].p, n = e.elite ? 7 : 3, al = g.globalAlpha;
  for (let i = 0; i < n; i++) { const u = (time * 1.4 + i * 0.37 + e.ph) % 1, x = round((i / (n - 1) - 0.5) * D.w * 2.4 + sin(time * 6 + i * 2) * 1.5), y = -round(u * D.h * (0.75 + (i * 7 % 3) * 0.25)); g.globalAlpha = al * (1 - u) * 0.8; R(x, y - 4, 1, 5, c); R(x + (i & 1 ? 1 : -1), y - 2, 1, 3, c); R(x, y - 6, 1, 2, '#ffffff'); }
  if (e.elite) { g.globalAlpha = al * (0.55 + 0.35 * sin(time * 8)); const hw = D.w + 4; R(-hw, -1, hw * 2 + 1, 1, c); for (let i = -2; i <= 2; i++) R(round(i * hw / 2.4), -2 - (i & 1 ? 0 : 1), 1, 2, c); }
  g.globalAlpha = al;
}
function enmEliteCrown(e) {
  const c = AFX[e.elite].p, o = ENM_EL[e.type], x = o[0], y = o[1] + round(sin(time * 3 + e.ph) * 1.5);
  R(x - 5, y - 1, 11, 3, ENM.ol); R(x - 4, y, 9, 1, c); R(x - 4, y - 3, 1, 3, c); R(x, y - 5, 1, 5, c); R(x + 4, y - 3, 1, 3, c); R(x - 2, y - 1, 1, 1, c); R(x + 2, y - 1, 1, 1, c); R(x, y - 6, 1, 1, '#ffffff'); R(x, y, 1, 1, '#ffffff');
}

function drawEnemy(e, raw) {
  const ty = e.type, D = EDEF[ty], st = e.st, t = e.t, a = e.atk || '', boss = ty === 'boss';
  // the same speed-up the AI applies to wind-up and recovery, so the pose always lands on the frame the hit does
  const fast = (boss ? [1, 1.15, 1.4][(e.phase || 1) - 1] : 1) * (e.elite === 'snabb' ? 1.6 : 1);
  const wd = a === 'roar' ? 0.8 : a === 'pillars' ? 0.6 : D.wind / fast, sd = a === 'charge' ? 0.62 : a === 'pillars' ? 0.5 : a === 'roar' ? 0.6 : D.st;
  // 'mv' is the walking state the director in js/monsters.js keeps the four original kinds in; e.wo is wind-up time it added in front of the stock one
  const wo = boss ? 0 : e.wo || 0, vl = clamp(e.vx * e.face / 40, -3, 3), mov = (st === 'walk' || st === 'mv') && abs(e.vx) > 4, ph = ENM_SL[ty] && e.wd != null ? e.wd * 6.2832 / ENM_SL[ty] + e.ph : (time * (boss ? 5 : ty === 'brute' ? 6 : 8) + e.ph) * (vl < 0 ? -1 : 1), wl = st === 'wind' ? clamp((t + wo) / (wd + wo), 0, 1) : 0;
  const q = { st, t, a, raw, mov, ph, vl, wl, s: mov ? sin(ph) : 0, c: mov ? cos(ph) : 1, wu: ease(wl), su: st === 'strike' ? clamp(t / sd, 0, 1) : 0, hu: raw ? 1 : max(st === 'hurt' ? 1 - min(1, t / 0.32) : 0, enmHitK(e)), hk: max(enmHold(st, t, raw), enmHitK(e)), hd: (st === 'hurt' || enmHitT(e) > 0) && enmHitD(e) * e.face > 0 ? 1 : -1, rec: st === 'rec', ru: st === 'rec' ? clamp(t / (D.rec / fast), 0, 1) : 0,
    sp: st === 'spawn' ? 1 - clamp(t / 0.7, 0, 1) : 0, br: sin(time * 2.2 + e.ph), tw: sin(time * 1.7 + e.ph * 5) > 0.9 ? sin(time * 46) : 0, GL: [], lx: e.face < 0 ? 1 : -1, reach: D.reach || 0 };
  if (!boss) enmTauntQ(e, q, wd, '');
  let X = 0;
  if (!raw) {
    X = round(e.x - camX); if (X < -90 || X > W + 90) return; if (st === 'spawn' && e.t < 0) return;
    const u = 1 - q.sp;
    enmShadow(e, X, D, 0);
    g.save(); g.translate(X, round(e.y)); g.scale(e.face, 1);
    if (st === 'spawn') {
      if (D.fly) { // condenses out of the air: motes spiral inwards while the shade fades in and sinks into place
        for (let i = 0; i < 6; i++) { const an = time * 7 + i * 1.05, r = q.sp * 26 + 2; R(cos(an) * r, -22 + sin(an) * r * 0.8, 1, 1, i & 1 ? '#c880ff' : '#ffd0ff'); }
        g.globalAlpha = u * u; g.translate(0, round((1 - ease(u)) * -16));
      } else { // claw up out of a heaving mound of grave dirt, weapon first
        for (let i = 0; i < 7; i++) { const mh = round((1 - u) * (3 + 4 * abs(sin(i * 2.1 + e.ph))) + sin(time * 30 + i) * (1 - u)); if (mh > 0) R(-D.w + i * (D.w * 2 / 7), -mh, ceilW(D.w), mh, i & 1 ? '#0c0a10' : '#16121a'); }
        for (let i = 0; i < 4; i++) { const k = (time * 2.6 + i * 0.27 + e.ph) % 1; if (k < u + 0.2) R((i - 1.5) * D.w * 0.5 + (i - 1.5) * k * 10, -round(sin(k * PI) * (10 + i * 3)) * (1 - u) - 1, 2, 2, i & 1 ? '#16121a' : '#241c22'); }
        g.beginPath(); g.rect(-80, -140, 160, 140); g.clip(); g.translate(round(sin(time * 38) * (1 - u) * 1.5), round(D.h * (1 - ease(u))));
      }
    } else if (D.fly && st === 'hurt' && sin(time * 60) > 0) g.globalAlpha = 0.55;
    if (e.elite || e.pack) { const al0 = g.globalAlpha; glow(0, -D.h / 2, D.h * (e.elite ? 1 : 0.8), AFX[e.elite || e.pack].c, (e.elite ? 0.42 : 0.2) + 0.12 * sin(time * 8)); g.globalAlpha = al0; enmEliteBack(e, D); }
  }
  WH = false;
  const body = () => { if (ty === 'husk') enmHusk(e, q); else if (ty === 'lancer') enmLancer(e, q); else if (ty === 'wraith') enmWraith(e, q); else if (ty === 'brute') enmBrute(e, q); else enmBoss(e, q); };
  if (raw || WH || boss || !enmLit(e, body, ty === 'wraith' ? '#9a5ae0' : null, typeof monPoise === 'function' && monPoise(e))) body();   // the shade is lit by its own violet, not by the hall
  if (!raw && !boss) { e._wl = st === 'wind' && !D.fly && (a === '' || a === 'charge') ? wl : 0; e._rl = a === 'charge' ? 150 : D.reach || 0; e._rb = 0; }   // read by the reach marks in the front layer ('_' fields are never sent)
  const fl = WH; WH = false;
  if (!raw) { if (e.elite && st !== 'spawn') enmEliteCrown(e); g.restore(); if (!fl && st !== 'spawn') for (const G of q.GL) glow(X + e.face * round(G[0]), round(e.y) + round(G[1]), G[2], G[3], G[4]); }
}
function ceilW(w) { return round(w * 2 / 7) + 1; }

/* ASKHAMN, painted (install 20). A gaunt corpse bent double under its own hump, the head carried low in front of it, the
   chest torn open on a row of ribs, and one arm fused into a long bone scythe. Ash flesh in five tones (abcde, map lit from
   the upper back), bone wxyz, burial rags mno, the heart the only red. Family glint: the dead (bone white).
   slash: it rears, the blade cocked back over the hump, and whips it down through. pounce: coils low with the blade
   trailing, springs, comes down blade first. Two flinches: thrown back with the blade flung up, or folded over its knees. */
const ENM_BX = new Float32Array(32), ENM_BY = new Float32Array(32);
const HSK_P = { a: '#2c2228', b: '#50424a', c: '#7c6a6a', d: '#a89688', e: '#c8b8a8', w: '#5a5048', x: '#8a8474', y: '#d8d0b8', z: '#f0e8d0', k: '#0e0408', m: '#1a141c', n: '#30262e', o: '#4c3c44', g: '#74101a', G: '#b3202a' };
const HSK_TORSO = { p: HSK_P, g: ['abcde'], a: [6, 18], r: [
  '....dddc.....',
  '..eedddccb...',
  '.eeeddddccb..',
  '.eedddddcccb.',
  'eeddddddcccbb',
  'eedddddccccbb',
  'edddddcccccba',
  'eddddcccccbba',
  '.dddddccccbba',
  '.ddddccccbbaa',
  '..dddccccbba.',
  '..dddcccbbaa.',
  '...ddcccbba..',
  '...ddccbbaa..',
  '...dccbbba...',
  '...dccbbaa...',
  '..ddccbbbaa..',
  '..dcccbbbaa..',
  '..dccbbbaaa..'] };
const HSK_BK = HSK_TORSO.r.map(s => { let i = 0; while (s[i] === '.') i++; return i - 6; }), HSK_FR = HSK_TORSO.r.map(s => { let i = s.length - 1; while (s[i] === '.') i--; return i - 6; });
const HSK_SKULL = { p: HSK_P, g: ['wxyz'], a: [3, 3], r: [
  '.yzzzy..',
  'yzzzzyx.',
  'zzykkyyx',
  'zyykkxxw',
  '.yxxxxw.',
  '..xwxw..'] };
function enmHusk(e, q) {
  const P = HSK_P, { st, a, s, c, wl, wu, su, ru, mov, tw, vl, lx } = q, hk = q.hk || 0, fold = q.hd > 0, Lf = lx < 0, ol = ENM.ol;
  const v = (e.ph * 97 | 0) % 3, hunch = [0, -2, 2][v], bl = [18, 17, 19][v], hip0 = [-15, -17, -14][v];
  const wind = st === 'wind', strike = st === 'strike', pn = a === 'pounce', air = pn && strike, fall = air ? clamp(e.vy / 240, -1, 1) : 0, fe = q.fe;
  let crouch = 0, lean = 3 + q.br * 0.6, aa = 1.12 + s * 0.16 + tw * 0.05, jo = 1 + (tw > 0.4 ? 1 : 0), hf = 0, hup = 0, spread = 0, ram = 0;
  if (st === 'spawn') { aa = -1.5 + 2.62 * ease(1 - q.sp); jo = 1 + round(q.sp * 4); ram = q.sp > 0.3 ? 1 : 0; hup = -2 * q.sp; }
  else if (wind && pn) { const k = ease(min(1, wl * 2.5)); crouch = 6 * k; lean = 3 + 5 * k; aa = 1.12 + 1.55 * k + sin(time * 40) * 0.05 * wu; jo = 2 + round(wu * 3); hf = 2 * k; hup = -3 * k; spread = 3 * k; ram = 2; }
  else if (wind) { const k = ease(min(1, wl * 3)); crouch = 3 * wu; lean = 3 - 9 * wu; aa = 1.12 - 3.65 * k - 0.4 * wu + sin(time * 45) * 0.05 * wu; jo = 1 + round(wu * 4); hup = -3 * wu; hf = -2 * wu; spread = 2 * wu; ram = 1; }   // rears: the hump goes back, the head comes up, the blade is cocked over it
  else if (air) { const z = ease(clamp(fall * 1.4, 0, 1)); lean = 8 - 2 * z; aa = -2.75 + 3.75 * z; jo = 5; hf = 2; ram = 1; crouch = -1; }
  else if (strike) { const z = 1 - (1 - su) * (1 - su); lean = -6 + 14 * z; aa = -2.95 + 4.25 * z; crouch = 4 * z; jo = 5; hf = 3 * z; hup = 2 * z; spread = 5 * z; ram = 3; }   // the whole trunk whips down after the blade
  else if (q.rec) { const k = ease(ru); crouch = (pn ? 5 : 4) * (1 - k); lean = (pn ? 5 : 8) * (1 - k) + 3 * k; aa = 1.3 - 0.18 * k + (ru < 0.45 ? sin(time * 50) * 0.03 : 0); jo = 3 - round(k * 2); spread = 4 * (1 - k); hup = 2 * (1 - k); }
  else if (hk > 0 && fold) { lean = 3 + 7 * hk; crouch = 4 * hk; aa = 1.4 + 0.3 * hk; hf = 2 * hk; hup = 4 * hk; jo = 2; ram = 2; spread = 2 * hk; }   // struck from behind: folds over its knees, the free hand goes to the ground
  else if (hk > 0) { lean = 3 - 9 * hk; aa = 1.12 - 2.3 * hk; hf = -3 * hk; hup = -4 * hk; jo = 2 + round(hk * 3); ram = 3; spread = 2 * hk; }       // thrown back: the head whips up, the blade is flung up in front
  const by = round(max(0, s) * 2.5 + abs(s)), hipX = -2, hipY = hip0 + by + round(crouch), bre = mov ? 0 : round(q.br * 0.7), sh = round(hunch + lean), sway = round(sin(time * 5 + e.ph) - vl * 0.7), gnd = air ? 99 : 0;
  const fx = r => hipX + round(sh * r / 18), Sx = fx(15) + 4, Sy = hipY - 15 - bre;
  const legF = (bx, sg, nr) => { const D = nr ? P.b : P.a, M = nr ? P.c : P.b, Lt = nr ? P.d : P.c;
    const fxT = air ? bx + (nr ? 4 : -7 + fall * 2) : bx + sg * (s * 5 + spread) + (nr ? 1 : -1), fyT = air ? hipY + (nr ? 9 : 13) + round(max(0, fall) * 3) : -max(0, sg * c) * (nr ? 3 : 1);
    const [kx, ky, X, Y] = enmIK(bx, hipY, fxT, fyT, 8, 8.5, -1), X0 = round(X), Y0 = round(Y); enmLimb(bx, hipY, kx, ky, 3, D, M, Lt, lx, nr && ol); enmLimb(kx, ky, X, Y - 2, 2, D, M, Lt, lx, nr && ol); R(kx - 1, ky - 1, 2, 2, nr ? P.x : P.w);
    R(X0 - 1, Y0 - 2, 3, 2, M); R(X0 - 1, Y0 - 1, 5, 1, D); R(X0 - 1, Y0 - 2, 2, 1, Lt); R(X0 + 2, Y0 - 1, 1, 1, P.x); R(X0 + 4, Y0 - 1, 1, 1, P.y); };
  // far leg and the long far arm: knuckles drag, claw forward, plant like a sprinter, or fling back
  legF(hipX - 1, -1, 0);
  { const tX = ram === 1 ? Sx + 9 : ram === 2 ? Sx + 7 : ram === 3 ? Sx - 9 : Sx + 3 - s * 5, tY = ram === 1 ? Sy + 3 - wu * 4 : ram === 3 ? Sy + 1 - hk * 6 : min(gnd, 0) - (ram === 2 ? 1 : 4);
    const [ex, ey, hx, hy] = enmIK(Sx - 1, Sy + 1, tX, tY, 10, 11, ram === 3 ? -1 : 1); enmLimb(Sx - 1, Sy + 1, ex, ey, 2, P.a, P.b, P.c, lx); enmLimb(ex, ey, hx, hy, 2, P.a, P.b, P.c, lx); for (let i = 0; i < 3; i++) enmLn(hx, hy, hx + i * 2 - 1 + (ram === 1 ? 2 : 0), hy + (ram === 2 ? 1 : 3), P.x, 1); }
  // burial rags at the hips
  for (let i = 0; i < 4; i++) { const len = 3 + (i * 3 + v) % 3, lit = Lf ? i === 0 : i === 3; R(hipX - 4 + i * 2, hipY - 1, 2, len, lit ? P.o : i & 1 ? P.m : P.n); R(hipX - 4 + i * 2 + sway, hipY - 1 + len, 1, 1 + (i & 1), P.n); }
  legF(hipX + 2, 1, 1);
  // the trunk: one painted form that leans with the pose; then what is hard in it: spine, ribs, the heart
  enmMap(HSK_TORSO, hipX, hipY, lx, sh); R(hipX - 5, hipY - 1, 10, 2, P.n); R(hipX - 5, hipY - 1, 10, 1, P.o); R(hipX + 1, hipY - 1, 2, 2, P.w);
  for (let r = 3; r <= 16; r += 3) { const x = fx(r) + HSK_BK[18 - r] - 1, y = hipY - r; R(x, y, 2, 2, P.x); R(x, y, 2, 1, Lf ? P.z : P.y); }
  for (let r = 6; r <= 13; r++) { const x = fx(r) + HSK_FR[18 - r], y = hipY - r; R(x - 4, y, 4, 1, P.k); if (r & 1) { R(x - 4, y, 6, 1, P.x); R(x, y, 2, 1, P.y); R(x + 1, y, 1, 1, Lf ? P.y : P.z); } }
  { const px = fx(10) + HSK_FR[8] - 3, py = hipY - 10, beat = sin(time * (wind && !fe ? 18 : 7) + e.ph) > 0.2; R(px, py, 2, 2, beat ? P.G : P.g); if (beat) R(px, py, 1, 1, '#e02a2a'); if (beat && !q.raw) q.GL.push([px + 1, py + 1, 7 + (wind && !fe ? 4 : 0), 'rgba(255,40,40,0.9)', 0.35 + (wind && !fe ? 0.25 * wu : 0)]);
    const gx = fx(4) + HSK_FR[14]; enmLn(gx, hipY - 4, gx + 1 + sway, hipY + 2, P.g, 1); R(gx + 1 + sway, hipY + 3, 1, 2, P.G); }
  // scythe arm: drags its point along the ground, cocks back, whips through. The blade never sinks below the ground line.
  const ex = Sx + cos(aa + 0.4) * 6, ey = Sy + sin(aa + 0.4) * 6;
  if (strike && (!air || fall > 0) && !q.raw && su > 0.06 && su < 0.8) for (let i = 13; i >= 0; i--) { const an = aa - 0.12 - i * 0.09, rr = bl + 5 - (i >> 3); if (i < 15 - su * 13) R(Sx + cos(an) * rr - 1, min(gnd - 3, Sy + sin(an) * rr - 1), i < 9 ? 3 : 2, i < 9 ? 3 : 2, i < 4 ? '#ffffff' : i < 9 ? P.z : P.y); }   // the cut: three hard tones, newest brightest
  enmLimb(Sx, Sy, ex, ey, 3, P.b, P.c, P.d, lx, ol); R(Sx - 2, Sy - 2, 4, 4, P.x); R(Sx - 2, Sy - 2, 3, 1, P.y); R(Sx + 1, Sy + 1, 1, 1, P.w);
  { let px = ex, py = ey; for (let k = 0; k < bl; k++) { const a2 = aa + 0.3 - k * 0.062, wd = k < bl * 0.45 ? 3 : k < bl * 0.8 ? 2 : 1; px += cos(a2); py = min(py + sin(a2), gnd - wd - 1); ENM_BX[k] = px; ENM_BY[k] = py; }
    for (let k = 0; k < bl; k += 2) { const wd = k < bl * 0.45 ? 3 : k < bl * 0.8 ? 2 : 1; R(ENM_BX[k] - 1, ENM_BY[k] - 1, wd + 3, wd + 2, ol); }
    for (let k = 0; k < bl; k++) { const wd = k < bl * 0.45 ? 3 : k < bl * 0.8 ? 2 : 1, x = ENM_BX[k], y = ENM_BY[k]; R(x, y, wd, wd, P.y); if (wd > 1) { R(x, y, wd, 1, P.z); R(x, y + wd - 1, wd, 1, k % 4 === 3 ? P.w : P.x); } if (k > bl * 0.7 && (k & 1)) R(x, y + wd - 1, 1, 1, P.g); if (k % 6 === 4 && k < bl - 4) { const a2 = aa + 0.3 - k * 0.062; R(x + sin(a2) * 3, min(gnd - 1, y - cos(a2) * 3), 1, 1, P.y); R(x + sin(a2) * 2, min(gnd - 1, y - cos(a2) * 2), 1, 1, P.x); } }
    const tipX = ENM_BX[bl - 1], tipY = ENM_BY[bl - 1], dr = (time * 16 + e.ph * 9) % 12; if (tipY + dr < -4) R(tipX, tipY + 2 + dr, 1, 2, P.g); if (mov && tipY >= -3 && sin(time * 30 + e.ph) > 0) R(tipX - 3, -1, 2, 1, P.x);
    if (wind && !fe && sin(time * 30) > 0 && wl > 0.5) { R(tipX - 2, tipY, 5, 1, P.z); R(tipX, tipY - 2, 1, 5, P.z); R(tipX, tipY, 1, 1, '#ffffff'); } }
  // neck and the skull, carried low and forward (snaps on a twitch, comes up before a blow, whips back when struck)
  const hx = Sx + 6 + round(tw * 2 + hf), hy = Sy + 1 + round(abs(tw) + hup), lag = round(vl * 0.7 + hk * 2);
  enmLimb(Sx, Sy - 1, hx - 2, hy + 1, 3, P.a, P.b, P.c, lx, ol); R((Sx + hx) / 2, (Sy + hy) / 2 - 1, 1, 1, P.x);
  { const jy = hy + 3; R(hx - 1, jy, 4, jo, P.k); if (jo > 2) R(hx, jy, 2, jo - 1, P.g); enmLn(hx - 2, jy, hx + 3, jy + jo, ol, 3); enmLn(hx - 2, jy + 1, hx + 3, jy + 1 + jo, P.x, 2); enmLn(hx - 1, jy + 1, hx + 3, jy + 1 + jo, P.y, 1); R(hx + 1, jy - 1 + round(jo * 0.6), 1, 2, P.z); R(hx + 3, jy - 1 + jo, 1, 2, P.z); }
  enmMap(HSK_SKULL, hx, hy, lx); R(hx, hy + 3, 1, 2, P.z); R(hx + 2, hy + 3, 1, 1, P.y);
  if (v === 1) { R(hx + 1, hy - 3, 1, 3, P.k); R(hx + 1, hy - 2, 1, 1, P.G); }                                                          // skull cloven to the brow
  else if (v === 2) { R(hx - 3, hy - 2, 4, 1, P.o); R(hx - 3, hy - 1, 3, 1, P.n); enmDangle(hx - 4, hy - 1, 5 + (sway > 0 ? 1 : 0), j => -lag * j * 0.3, P.n, 1, P.m); }   // a strip of the shroud still tied round it
  else { R(hx - 3 - lag, hy - 1, 1, 5 + sway, P.m); R(hx - 4 - lag * 2, hy + 1, 1, 3, P.n); }                                             // a last hank of hair
  { const hot = wind && !fe && wu > 0.3; R(hx + 1, hy - 1, 1, 1, hot ? P.z : wind || sin(time * 3 + e.ph) > 0.3 ? P.G : P.k); if (hot) R(hx, hy - 1, 1, 1, P.z);
    if (wind && pn && !fe && !q.raw) q.GL.push([hx + 1, hy, 6 + wu * 7, 'rgba(240,232,208,0.9)', 0.3 + 0.4 * wu]); }
}
// bone lancer: a tall skeletal man-at-arms in rusted plate, narrow visored helm, tower shield, barbed spear
// thrust: shield swings aside, the spear is drawn back level and stabbed. throw: the spear goes up over the shoulder, point high, and is hurled; a fresh one is pulled from the back.
/* BENLANSIÄR, painted (install 20). A dead man-at-arms of the watch: a wide kettle helm over a bare skull, a blood-red
   surcoat (the only red on the wall), steel on the shins, a tall shield and a spear carried at the slope. Steel abcde,
   surcoat rst, brass uv, bone wxyz; maps are lit from the upper back. Family glint: the watch (cold steel).
   thrust: the spear comes down level and is drawn back behind the shield arm, then a long low lunge. throw: up over the
   shoulder, hurled, a fresh one pulled from the back. Two flinches: thrown back with the shield flung up, or doubled over it. */
const LAN_P = { a: '#191822', b: '#3a3848', c: '#62607a', d: '#a4a2c0', e: '#dcdaee', k: '#07050a', r: '#3a0a10', s: '#741018', t: '#b02630', u: '#7a5a20', v: '#c8963c', w: '#5a5048', x: '#8a8474', y: '#d8d0b8', z: '#f0e8d0', m: '#4a3626', n: '#80623e' }, LAN_G = ['abcde', 'rst', 'uv', 'wxyz'], LAN_EYE = '#a8c0d2';
const LAN_HELM = { p: LAN_P, g: LAN_G, a: [5, 5], r: [
  '...cddc....',
  '..deddccb..',
  '.deedddccb.',
  '.dedddcccb.',
  'eeddddccccb',
  '.bbaaaaaab.'] };
const LAN_FACE = { p: LAN_P, g: LAN_G, a: [2, 0], r: [
  'yzzzzy',
  'yzzkky',
  'yyykkx',
  '.yxxxx',
  '.xwxwx',
  '..xxxw'] };
const LAN_BODY = { p: LAN_P, g: LAN_G, a: [4, 19], r: [
  '..cddcb..',
  '.deddccb.',
  '.tttsssr.',
  'ttttsssrr',
  'ttttsssrr',
  'tttssssrr',
  'tttssssrr',
  'tttsssrrr',
  '.ttsssrrr',
  '.ttsssrr.',
  '.ttsssrr.',
  '.vvuuuuu.',
  '.ttsssrr.',
  '.ttsssrrr',
  'ttttsssrr',
  'tttssssrr',
  'tttssssrr',
  'tt.sss.rr',
  'tt.ss..rr',
  't...s...r'] };
function enmLancer(e, q) {
  const P = LAN_P, { st, a, s, c, wl, wu, su, ru, mov, vl, lx } = q, hk = q.hk || 0, fold = q.hd > 0, Lf = lx < 0, ol = ENM.ol, fe = q.fe;
  const wind = st === 'wind', strike = st === 'strike', th = a === 'throw';
  let lean = 1, sh = 0, off = s * 1.5, sa = -1.05, gx = 4, gy = -24, has = 1, spread = 0, shx = 0, shy = 0, crouch = 0, hdy = 0, hdx = 0;
  if (st === 'spawn') { sa = -1.05 - 0.5 * q.sp; gy = -24 - 6 * q.sp; }
  else if (wind && th) { const k = ease(min(1, wl * 2.2)); lean = 1 - 7 * k; sa = -1.05 + 0.46 * k; gx = 4 - 9 * k + sin(time * 50) * wu * 0.6; gy = -24 - 15 * k; spread = 3 * k; shx = 3 * k; hdx = -k; }
  else if (wind) { const k = ease(min(1, wl * 2.2)); lean = 1 - 6 * wu; sa = -1.05 + 1.02 * k; gx = 4 + k; gy = -24 - k; off = -13 * wu + sin(time * 50) * wu * 0.6; sh = wu; spread = 3 * wu; crouch = 2 * wu; hdx = -wu; }   // the point comes down level, the butt goes back, the shield opens
  else if (strike && th) { const k = min(1, su / 0.4), z = ease(k); has = su < 0.4; lean = -6 + 14 * z; sa = -0.59 + 0.35 * z; gx = -5 + 17 * z; gy = -39 + 6 * z + (su > 0.4 ? (su - 0.4) * 14 : 0); spread = 5 * z; shx = 3 - 5 * z; crouch = 2 * z; hdy = z; }
  else if (strike) { const z = min(1, su * 2.5); lean = -5 + 13 * z; sa = -0.03; gx = 5; gy = -25; off = -13 + 27 * z; sh = 1; spread = 6 * z; crouch = 4 * z; hdy = 2 * z; hdx = z; }                                 // a long low lunge: the back leg goes straight
  else if (q.rec && th) { // reaches over the shoulder and draws the next spear
    if (ru < 0.45) { const k = ease(ru / 0.45); has = 0; lean = 8 - 8 * k; gx = 12 - 17 * k; gy = -25 - 16 * k; spread = 5 * (1 - k); crouch = 2 * (1 - k); }
    else { const k = ease((ru - 0.45) / 0.55); lean = k; sa = -1.35 + 0.3 * k; gx = -5 + 9 * k; gy = -41 + 17 * k; off = -6 * (1 - k); } }
  else if (q.rec) { const k = ease(min(1, ru * 1.4)), k2 = ease(clamp((ru - 0.5) / 0.5, 0, 1)); off = 14 * (1 - k); sa = -0.03 - 1.02 * k2; gx = 5 - k2; gy = -25 + k2; lean = 1 + 7 * (1 - ease(ru)); sh = 1 - ease(ru); spread = 6 * (1 - k); crouch = 4 * (1 - k); hdy = 2 * (1 - k); }
  else if (hk > 0 && fold) { lean = 1 + 6 * hk; crouch = 3 * hk; hdy = 3 * hk; hdx = hk; shx = -2 * hk; shy = 4 * hk; sa = -1.05 + 0.45 * hk; gy = -24 + 3 * hk; spread = 2 * hk; }   // struck from behind: doubles over the shield, the helm dips
  else if (hk > 0) { lean = 1 - 7 * hk; hdx = -2 * hk; hdy = -hk; shx = 3 * hk; shy = -5 * hk; sa = -1.05 - 0.4 * hk; gx = 4 - 3 * hk; gy = -24 - 3 * hk; spread = 2 * hk; }                 // thrown back: the shield is flung up, the spear tips over
  const by = round(abs(s) * 1.4 + spread * 0.5 + crouch) + (mov ? 0 : round(q.br * 0.6 + 0.5)), hipY = -17 + by, L = round(lean), Y0 = hipY - 17;
  enmCloth(-3 + L, Y0 - 1, 7, 25, clamp(0.1 + abs(vl) * 0.25 + (strike ? 0.5 : 0), 0, 0.9), '#150c14', '#2a1622', P.r, 1.7, e.ph, 0, '#42203a');
  // spare spears slung across the back
  enmLn(-7 + L, hipY - 5, -11 + L, hipY - 33, P.m, 1); enmLn(-5 + L, hipY - 7, -7 + L, hipY - 35, P.n, 1); R(-12 + L, hipY - 36, 2, 3, P.c); R(-8 + L, hipY - 38, 2, 3, P.d);
  const leg = (bx, sg, nr) => { const D = nr ? P.b : P.a, M = nr ? P.c : P.b, Lt = nr ? P.d : P.c, [kx, ky, fx, fy] = enmIK(bx, hipY, bx + sg * (s * 5 + spread), -max(0, sg * c) * 3, 9, 9, -1), X = round(fx), Y = round(fy);
    enmLimb(bx, hipY, kx, ky, 3, P.w, P.x, nr ? P.y : P.x, lx, nr && ol); enmLimb(kx, ky, fx, fy - 2, 3, D, M, Lt, lx, nr && ol);                                             // bare thigh bone, a steel greave below the knee
    R(kx - 2, ky - 2, 4, 4, M); R(kx - 2, ky - 2, 4, 1, Lt); R(kx - 2, ky + 1, 4, 1, D); if (nr) R(Lf ? kx - 2 : kx + 1, ky - 2, 1, 1, P.e);
    R(X - 2, Y - 2, 7, 2, M); R(X - 2, Y - 2, 5, 1, Lt); R(X - 2, Y - 1, 6, 1, D); if (nr) R(Lf ? X - 2 : X + 4, Y - 2, 1, 1, P.e); };
  leg(-2, -1, 0); leg(1, 1, 1);
  enmMap(LAN_BODY, round(lean * 0.3), hipY + 2, lx, round(lean * 0.7));
  // the skull under its kettle helm: the jaw hangs, the socket holds one cold point
  const hx = L + round(hdx) + (strike ? 1 : 0), hy = Y0 - 6 + round(hdy) + (q.tw > 0.5 ? 1 : 0), cl = round(vl * 0.8 + hk * 2), hot = wind && !fe && wu > 0.3;
  enmMap(LAN_FACE, hx, hy, lx); R(hx + 1, hy + 6 + (wind || strike ? 1 : 0), 3, 1, P.x); R(hx + 3, hy + 6 + (wind || strike ? 1 : 0), 1, 1, P.y);
  R(hx + 2, hy + 1, 1, 1, hot ? '#ffffff' : LAN_EYE); if (hot) R(hx + 1, hy + 1, 1, 1, LAN_EYE);
  enmMap(LAN_HELM, hx, hy, lx); R(Lf ? hx - 3 : hx + 2, hy - 4, 1, 1, P.e); enmDangle(hx - 4, hy + 1, 5, j => -cl * j * 0.4 + sin(time * 4 + j * 0.5 + e.ph) * j * 0.15, P.s, 1, P.r);   // a red rag knotted under the brim
  if (!q.raw) q.GL.push([hx + 2, hy + 1, 5 + (fe ? 0 : wu * 4), 'rgba(168,192,210,0.9)', 0.3 + (fe ? 0 : 0.3 * wu)]);
  // tower shield: swings aside for a thrust, braces forward for a throw, is flung up or dropped when he is struck
  { const sx = 6 + L - round(sh * 8) + round(shx), sy = Y0 - 3 + round(sh * 3 + shy - s * 0.8), lit = Lf ? 0 : 1;
    for (let y = 0; y < 24; y++) { const w = y < 2 ? 7 + y : y < 15 ? 9 : max(1, 9 - floor((y - 14) * 0.9)), x = sx + ((9 - w) >> 1), yy = sy + y;
      R(x - 1, yy, w + 2, 1, ol); R(x, yy, w, 1, P.s); if (w > 4) { R(lit ? x + w - 3 : x + 1, yy, 2, 1, P.t); R(lit ? x + 1 : x + w - 3, yy, 2, 1, P.r); } R(x, yy, 1, 1, lit ? P.b : P.d); R(x + w - 1, yy, 1, 1, lit ? P.d : P.b); if (y === 0) R(x, yy, w, 1, P.d); }
    R(sx + 4, sy + 3, 1, 15, P.y); R(sx + 2, sy + 7, 5, 1, P.y); R(sx + 4, sy + 7, 1, 1, P.z); R(sx + 4, sy + 3, 1, 2, P.z); R(sx + 1, sy + 2, 1, 1, P.v); R(sx + 7, sy + 2, 1, 1, P.v); enmLn(sx + 2, sy + 12, sx + 3, sy + 15, P.r, 1); R(lit ? sx + 8 : sx, sy + 1, 1, 1, P.e); }
  // spear
  const ua = cos(sa), va = sin(sa), hX = gx + off * ua, hY = gy + by + off * va + 1;
  if (has) { const tX = hX + ua * 41, tY = hY + va * 41, bx = hX + ua * 30, by2 = hY + va * 30, flat = abs(va) < 0.3;
    if (strike && !th && !q.raw && su < 0.7) for (let i = 0; i < 3; i++) R(hX + 6 - i * 9 - 20 * (1 - min(1, su * 2.5)), hY - 2 + i * 2 - 1, 16 - i * 4, 1, i === 0 ? P.e : i === 1 ? P.d : P.c);   // three hard streaks behind the head
    enmLn(hX - ua * 15, hY - va * 15, bx, by2, P.m, 2); enmLn(hX - ua * 15 + (flat ? 0 : lx < 0 ? 0 : 1), hY - va * 15, bx + (flat ? 0 : lx < 0 ? 0 : 1), by2, P.n, 1); R(hX - ua * 16, hY - va * 16, 2, 2, P.c);
    enmLn(bx - 1, by2 - 1, bx + ua * 8 - 1, by2 + va * 8 - 1, ol, 5); enmLn(bx, by2 - 1, bx + ua * 7, by2 + va * 7 - 1, P.c, 3); enmLn(bx, by2 - 1, bx + ua * 8, by2 + va * 8 - 1, P.d, flat ? 1 : 2); enmLn(bx + ua * 7, by2 + va * 7, tX, tY, P.e, 1); R(bx - va * 2, by2 + ua * 2, 2, 1, P.d); R(bx + va * 2, by2 - ua * 2, 2, 1, P.d);
    enmDangle(hX + ua * 27 - 1, hY + va * 27 + 1, 5, j => -vl * j * 0.4 + (sin(time * 6 + e.ph) > 0 && j > 2 ? 1 : 0), P.s, 2, P.t);
    if (wind && !fe && wl > 0.5 && sin(time * 30) > 0) { R(tX - 2, tY, 5, 1, LAN_EYE); R(tX, tY - 2, 1, 5, LAN_EYE); R(tX, tY, 1, 1, '#ffffff'); if (!q.raw) q.GL.push([tX, tY, 9, 'rgba(168,192,210,0.9)', 0.45 * wu]); } }
  else if (strike && !q.raw) { const n = round(22 * (1 - su)); if (n > 2) { R(hX + 4, hY - 5, n, 1, P.e); R(hX + 2, hY - 3, n - 2, 1, P.c); } }
  { const [ex, ey, ax, ay] = enmIK(L + 1, Y0 + 3, hX, hY, 7, 8, 1); enmLimb(L + 1, Y0 + 3, ex, ey, 2, P.w, P.x, P.y, lx, ol); enmLimb(ex, ey, ax, ay, 3, P.b, P.c, P.d, lx, ol); R(ax - 1, ay - 1, 3, 3, P.c); R(ax - 1, ay - 1, 3, 1, P.d); }
}
// thorn shade: an empty hood crowned with thorns, a rib cage with a cold heart, robe shredded into streaming tendrils
// bolt: one hand gathers a single mote. volley: both arms open and three motes kindle in a fan, then both hands are thrown forward.
/* the shade's head: a deep cowl, and inside it the only pale thing on the creature, a death mask of bone */
const WRA_HOOD = { a: [5, 12], g: ['abcd', 'wxyz'], p: { a: '#141020', b: '#2e2550', c: '#55449a', d: '#8a74d0', k: '#06040c', w: '#5a5048', x: '#8a8474', y: '#d8d0b8', z: '#f0e8d0' }, r: [
  '....dcc....',
  '..ddccbbb..',
  '.ddccbbbbb.',
  '.dccbbkkkbb',
  'dccbbkzzykb',
  'dccbkzzyyxk',
  'dcbbkzkkyxk',
  'dcbbkyykyxk',
  'ccbbkkyyxwk',
  'cbbbakxkxk.',
  'cbbaakkkk..',
  '.cbbaaab...',
  '..cbbbb....'] };
function enmWraith(e, q) {
  const { b0, b1, b2 } = ENM, { st, a, wl, wu, su, ru, mov, vl } = q, hu = q.hk || 0, rim = q.lx < 0 ? '#9a5ae0' : '#1a1024', wind = st === 'wind', strike = st === 'strike', hot = wind || strike, vol = a === 'volley' && hot;
  const drift = 1.5 + abs(vl) * 1.4 + (mov ? 1 : 0), slump = q.rec ? round(3 * sin(min(1, ru * 1.6) * PI)) : 0, lift = vol && wind ? -round(wu * 3) : wind ? -round(wu * 2) : strike ? 1 : 0;
  /* the pose of the whole figure: B0 moves the hood, B1 the hem (px, + is forward), FL flares the robe. Gathering, it arches back and rises with the hem swinging
     forward; casting, it whips over the hand; spent, it hangs forward and straightens; thrown back, the robe flies open; struck from behind, it folds */
  const z5 = min(1, su * 5), er = q.rec ? ease(min(1, ru * 2.5)) : 1, B0 = wind ? -5 * wu : strike ? -5 + 11 * z5 : q.rec ? 6 * (1 - er) : 0, B1 = wind ? 4 * wu : strike ? 4 - 9 * z5 : q.rec ? -5 * (1 - er) : 0, FL = vol && wind ? 4 * wu : strike ? -2 : hu > 0 && !(q.hd > 0) ? 5 * hu : 0;
  const ox = k => round(sin(time * 2.6 + k * 4 + e.ph) * 2.5 * k - k * k * drift) + round(B0 * (1 - k) + B1 * k) + (q.hd || -1) * round(hu * 6 * (1 - k) - hu * 4 * k);
  const eyec = vol ? '#ffe0ff' : hot ? '#ff9aff' : '#b47aff', Y0 = lift + slump + (q.hd > 0 ? round(hu * 3) : 0);
  enmDangle(ox(1) - 1, -7 + Y0, 14, j => sin(time * 3 + j * 0.35 + e.ph) * j * 0.25 - j * drift * 0.1, b0, 2, b1);
  // rear arm: only raised while casting
  const armB = (tx, ty) => { const [ex, ey, ax, ay] = enmIK(ox(0.3) + 1, -24 + Y0, tx, ty, 8, 8, 1); enmLn(ox(0.3) + 1, -24 + Y0, ex, ey, b0, 1); enmLn(ex, ey, ax, ay, b0, 1); for (let i = -1; i <= 1; i++) enmLn(ax, ay, ax + 4, ay + i * 3 - 1, b0, 1); };
  if (vol) armB(strike ? 15 : 5 + wu * 3, strike ? -30 : -34 - wu * 9 + Y0); else if (hot) armB(9, -20 - wu * 7);
  // crown of thorns
  for (const [x0, y0, x1, y1] of [[-3, -36, -7, -42], [0, -38, -2, -46], [3, -38, 4, -45], [6, -36, 9, -41], [-5, -34, -10, -35]]) { const sw = round(sin(time * 2 + x0 + e.ph) - vl * 0.5 - hu * 2), o = ox(0.05); enmLn(x0 + o, y0 + Y0, x1 + o + sw, y1 + Y0 - (vol ? 1 : 0), '#3a2f52', 1); R(x1 + o + sw, y1 + Y0 - (vol ? 1 : 0), 1, 1, hot ? '#c8a8ff' : '#8a7ab8'); }
  // tendrils
  for (let i = 0; i < 6; i++) { const bx = -8 + i * 3 + ox(0.68), Ln = 8 + (i * 5 % 4) * 3 + round(sin(time * 2.5 + i * 1.9 + e.ph) * 2) + (q.rec ? 2 : 0), hf = Ln >> 1, f = j => sin(time * 4 + j * 0.45 + i * 1.3 + e.ph) * j * 0.22 - j * drift * 0.12, c = i & 1 ? '#221a3c' : '#2e2550';
    enmDangle(bx, -8 + Y0, hf, f, c, 2); enmDangle(bx, -8 + Y0 + hf, Ln - hf, j => f(j + hf), c, 1, '#8a74d0'); }
  // hood and robe
  for (let y = -28; y <= -8; y++) { const k = (y + 38) / 44, w = 12 + round(k * 4 + sin(time * 5 + y * 0.5 + e.ph) * 1.5 * k + FL * k), x0 = round(-w / 2) + ox(k), yy = y + Y0, le = q.lx < 0 ? x0 : x0 + w - 2, se = q.lx < 0 ? x0 + w - 3 : x0;
    R(x0, yy, w, 1, '#2e2550'); R(le, yy, 2, 1, y % 4 ? '#55449a' : '#8a74d0'); R(se, yy, 3, 1, '#141020');
    if (y > -26) R(x0 + 4 + round(sin(time * 3 + y * 0.3 + e.ph) * 1.5), yy, 2, 1, '#141020'); }
  { const cx0 = ox(0.4), beat = 0.5 + 0.5 * sin(time * (hot ? 16 : q.rec ? 3 : 5) + e.ph);
    R(cx0 + 2, -25 + Y0, 4, 10, '#040308'); R(cx0 + 1, -23 + Y0, 6, 6, '#040308'); for (let i = 1; i < 10; i += 2) { const wd = i > 8 ? 3 : i < 3 || i > 6 ? 5 : 6, xx = cx0 + 1 + ((6 - wd) >> 1); R(xx, -25 + i + Y0, wd - 1, 1, b0); R(xx + wd - 2, -25 + i + Y0, 1, 1, b1); }
    R(cx0 + 3, -22 + Y0, 2, 3, hot ? '#ff9aff' : beat > 0.5 ? '#9a5ae0' : '#5a2e96'); R(cx0 + 2, -15 + Y0, 1, 2, '#141020'); R(cx0 + 5, -15 + Y0, 1, 3, '#141020');
    if (!q.raw) q.GL.push([cx0 + 4, -21 + Y0, 9 + (hot ? 4 : 0), 'rgba(170,90,255,0.9)', (q.rec ? 0.12 : 0.25) + 0.25 * beat]); }
  { const fx = ox(0.1) + 1 - round(hu * 3), y = -27 + Y0 - (vol ? round(wu * 1.5) : 0) - round(hu), jd = hot ? 1 + round(wu) : hu > 0 ? 1 : 0;
    enmMap(WRA_HOOD, fx, y, q.lx); if (sin(time * 2.3 + e.ph) > -0.8) { R(fx + 1, y - 6, 2, 1, eyec); R(fx + 2, y - 6, 1, 1, hot ? '#ffffff' : '#e8d0ff'); }
    if (jd) { R(fx + 1, y - 2, 4, jd, '#06040c'); R(fx + 1, y - 2 + jd, 3, 1, '#d8d0b8'); R(fx + 2, y - 2, 2, jd, vol ? '#c85ae0' : '#7a3ac0'); }
    if (!q.raw) q.GL.push([fx + 2, y - 6, 6 + (vol ? 3 : 0), 'rgba(190,120,255,0.9)', 0.45]); }
  // casting arm and the gathered light
  { const sx = ox(0.3) + 4, tx = vol ? (strike ? 18 : 11 + wu * 2) : wind ? 12 : strike ? 17 : q.rec ? 10 + ru * 2 : 11 + sin(time * 1.7 + e.ph), ty = vol ? (strike ? -22 : -18 + wu * 5 + Y0) : wind ? -22 - wu * 9 : strike ? -19 : q.rec ? -9 - ease(ru) * 3 + Y0 : hu > 0 ? -22 - hu * 6 : -11 + sin(time * 2 + e.ph) * 1.5;
    const [ex, ey, ax, ay] = enmIK(sx, -23 + Y0, tx, ty, 8, 8, 1); enmLn(sx, -23 + Y0, ex, ey, b0, 1); enmLn(ex, ey, ax, ay, b1, 1); R(ex, ey, 1, 1, b2);
    for (let i = -1; i <= 1; i++) enmLn(ax, ay, ax + (hot ? 6 : 3 + abs(i)), ay + i * (hot ? 4 : 1) + (hot ? 0 : 4), b2, 1);
    if (vol) { // three motes in a fan; each kindles in turn, then all three streak away
      for (let i = 0; i < 3; i++) { const an = (i - 1) * 0.62, px = sx + 3 + cos(an) * 15, py = -25 + sin(an) * 17 + Y0, on = wind ? clamp(wl * 3.4 - i * 0.8, 0, 1) : 1; if (on <= 0) continue;
        if (wind && !WH) { const z = 1 + round(on * 1.5 + (wl > 0.8 ? sin(time * 40) * 0.6 : 0)); R(px - (z >> 1), py - (z >> 1), z, z, '#ffd0ff'); R(px + cos(time * 14 + i * 2) * 5 * (1.2 - on), py + sin(time * 14 + i * 2) * 5 * (1.2 - on), 1, 1, '#ff6ad0'); }
        if (strike && !WH) { const n = 14 * (1 - su), ca = cos((i - 1) * 0.28), sa = sin((i - 1) * 0.28); if (n > 1) { enmLn(px, py, px + ca * n, py + sa * n, '#ffd0ff', 1); R(px - 1, py - 1, 2, 2, '#ffffff'); } }
        if (!q.raw) q.GL.push([px, py, 4 + on * (5 + wu * 4), 'rgba(255,130,235,0.95)', 0.7 * on * (strike ? 1 - su * 0.6 : 1)]); }
    } else {
      if (wind && !WH) { for (let i = 0; i < 6; i++) { const an = time * 13 + i * 1.05, r = 11 - 9 * wu; R(ax + 4 + cos(an) * r, ay + sin(an) * r, 1, 1, i & 1 ? '#ff9aff' : '#c880ff'); } if (wu > 0.3) { const z = 2 + (wu > 0.65 ? 1 : 0); R(ax + 3, ay - 1, z, z, '#ffd0ff'); } }
      if (strike && !WH) { const n = round(12 * (1 - su)); if (n > 0) R(ax + 5, ay, n, 1, '#ffd0ff'); }
      if (hot && !q.raw) q.GL.push([ax + 4, ay, 6 + wu * 13, 'rgba(200,110,255,0.95)', 0.8]); } }
}

// the butcher: a swollen, stitched mass with a sack-hooded stump of a head, a toothed maw splitting its belly, and a cleaver
// chop: one-armed overhead arc. charge: paws the ground head down, then sprints with the cleaver streaming behind and skids. quake: both hands raise the cleaver straight up and plant it.
/* the butcher's trunk is modelled once as a swollen form lit from the upper back, four tones of sick flesh with a dithered
   turn between them, then dressed by hand: the autopsy seam and its staples, the fold under the chest, bruises, the apron */
const BRU_P = { a: '#3a2428', b: '#6a4448', c: '#9a6c68', d: '#c89c8c', p: '#1c1410', q: '#3a2a22', r: '#5a4434', k: '#160c10', z: '#b4aa90', m: '#5a2a4a', s: '#3a2c1c', t: '#6a5436', u: '#9a8052', v: '#c8ac78' };
const BRU = { hd: { p: BRU_P, g: ['stuv'], a: [0, 2], r: [
  '...vu....',
  '..vuut...',
  '.vuuuts..',
  'vuuukkts.',
  'vuutkkts.',
  'uuttttss.',
  'utzkzkzs.',
  '.ttssss..'] } };
function enmBruBody() { if (BRU.t) return BRU; const G = [];
  for (let y = 0; y < 33; y++) { const k = y / 32, w = 18 + round(12 * sin(k ** 1.3 * PI)), x0 = 16 - (w >> 1) + round(2 * sin(k * PI)), r = [];
    for (let x = 0; x < 34; x++) { if (x < x0 || x >= x0 + w) { r.push('.'); continue; } const nx = (x - x0 - w / 2 + 0.5) / (w / 2), ny = (k - 0.5) * 1.7, nz = sqrt(max(0, 1 - nx * nx - ny * ny * 0.5)), l = -0.55 * nx - 0.55 * ny + 0.6 * nz + ((x + y) & 1 ? 0.04 : -0.04);
      r.push(k > 0.8 ? (l > 0.45 ? 'r' : l > 0.05 ? 'q' : 'p') : l > 0.82 ? 'd' : l > 0.45 ? 'c' : l > 0.05 ? 'b' : 'a'); } G.push(r); }
  const put = (x, y, c) => { if (G[y] && G[y][x] && G[y][x] !== '.') G[y][x] = c; };
  for (let y = 2; y < 26; y++) { const x = 11 + round(y * 0.3); put(x, y, 'k'); if (y % 4 === 0) { put(x - 1, y, 'z'); put(x + 1, y, 'z'); } }          // the seam
  for (let x = 16; x < 31; x++) put(x, 11 + round(sin((x - 16) / 14 * PI) * 2), 'a');                                                               // fold under the chest
  for (const [x, y] of [[7, 8], [22, 6], [25, 17], [8, 19], [19, 22]]) { put(x, y, 'm'); put(x + 1, y, 'm'); put(x, y + 1, 'm'); put(x + 2, y + 1, 'm'); }
  for (let x = 0; x < 34; x++) { put(x, 26, 'k'); if (x % 5 === 2) put(x, 27, 'z'); }
  const R0 = G.map(r => r.join('')), g = ['abcd', 'pqr']; BRU.t = { p: BRU_P, g, a: [16, 0], r: R0.slice(0, 14) }; BRU.b = { p: BRU_P, g, a: [16, -14], r: R0.slice(14) }; return BRU; }
function enmBrute(e, q) {
  const { ol, b1, b2, f0, g0, g1, g2, s0, s1, s2, s3 } = ENM, { st, a, wl, wu, su, ru, mov, vl } = q, hu = q.hk || 0, stp = st === 'hurt';
  const wind = st === 'wind', strike = st === 'strike', ch = a === 'charge', qk = a === 'quake', run = ch && strike, s = run ? sin(time * 24) : stp ? sin(e.x * 0.24) : q.s, c = run ? cos(time * 24) : stp ? cos(e.x * 0.24) : q.c, step = run ? 8 : 5;
  let lean = 2, sqz = 0, aa = 0.95 + s * 0.2 + q.br * 0.04, mo = 1.6 + q.br * 0.6 + hu * 3, hd = 0, hook = 0, two = 0, paw = 0, plant = 0;
  if (st === 'spawn') { aa = -1.4 + 2.35 * ease(1 - q.sp); mo = 1.6 + q.sp * 4; }
  else if (wind && ch) { const k = ease(min(1, wl * 2)); lean = 2 + 8 * k; sqz = 3 * k; aa = 0.95 + 1.5 * k; mo = 2 + wu * 4 + sin(time * 40) * 0.5; hd = 3 * k; paw = k; }
  else if (wind && qk) { const k = ease(min(1, wl * 1.8)); lean = 2 - 4 * k; sqz = -3 * k; aa = 0.95 - 2.5 * k + sin(time * 40) * 0.04 * wu; mo = 2 + wu * 5; two = k; hd = -2 * k; }
  else if (wind) { const k = ease(min(1, wl * 2.5)); lean = 2 - 6 * wu; aa = 0.95 - 3.1 * k - 0.85 * wu + sin(time * 40) * 0.04 * wu; mo = 2 + wu * 5 + sin(time * 40) * 0.5 * wu; hook = wu; hd = -2 * wu; }
  else if (run) { const k = ease(min(1, su * 6)); lean = 10 + k * 2; sqz = 1 + round(abs(s)); aa = 2.45 + 0.75 * k + s * 0.08; mo = 7; hd = 3; hook = -0.5; }
  else if (strike && qk) { const z = min(1, su / 0.4), zz = z * z; lean = -2 + 6 * zz; sqz = -3 + 9 * zz; aa = -1.55 + 2.8 * zz; mo = 7; two = 1; plant = z >= 1 ? 1 : 0; hd = 3 * zz; }
  else if (strike) { const z = 1 - (1 - su) * (1 - su); lean = -4 + 7 * z; sqz = 3 * z; aa = -3 + 4.2 * z; mo = 7; hd = 2 * z; }
  else if (q.rec && ch) { const k1 = ease(min(1, ru / 0.3)), k2 = ease(clamp((ru - 0.3) / 0.7, 0, 1)); lean = 12 - 17 * k1 + 7 * k2; sqz = 4 * (1 - k2); aa = 3.2 - 2.9 * k1 + 0.65 * k2; mo = 5 - 3 * k2; paw = -1 + k2; }
  else if (q.rec && qk) { const k = ease(clamp((ru - 0.55) / 0.45, 0, 1)), tug = ru < 0.55 ? sin(time * 34) : 0; lean = 4 - 2 * k + tug; sqz = 6 - 6 * k; aa = 1.25 - 0.3 * k + tug * 0.03; mo = 4 - 2 * k; two = 1 - k; plant = 1 - k; hd = 3 * (1 - k); }
  else if (q.rec) { const k = ease(ru); lean = 3 + 3 * sin(min(1, ru * 3) * PI) * (1 - ru) - k; sqz = 3 * (1 - k); aa = 1.2 - 0.25 * k; mo = 4 - 2 * k; }
  else if (hu > 0 && q.hd > 0) { lean = 2 + 8 * hu; sqz = 5 * hu; aa = 1.6 + hu * 0.3; hook = hu; hd = 4 * hu; }   // struck from behind: buckles over its own belly, the cleaver drags
  else if (hu > 0) { lean = 2 - 7 * hu; sqz = hu; aa = 0.95 - 1.5 * hu; hd = -2 * hu; mo += 2 * hu; }   // staggers a step: the shoulder drops, the cleaver sags
  const by = round(abs(s) * 2), L = round(lean), Y = by + round(sqz) + (mov || run ? 0 : round(q.br * 0.6)), jig = mov || run ? round(sin(q.ph * 2 - 0.9) * (run ? 2 : 1)) : round(q.br * 0.7 + hu * 2);
  const F0 = BRU_P.a, F1 = BRU_P.b, F2 = BRU_P.c;
  const leg = (bx, sg, dark) => { const sc = wind && ch && sg < 0 ? sin(time * 13) * 5 * paw : 0, [kx, ky, fx, fy] = enmIK(bx, -18 + Y, bx + sg * s * step + sc - (paw < 0 ? paw * 5 : 0), -max(0, sg * c) * (run ? 6 : 3) - (sc > 2 ? 2 : 0), 10, 9.5, -1);
    enmSeg(bx, -18 + Y, kx, ky, 6, dark ? f0 : F0, dark ? 0 : F1); enmSeg(kx, ky, fx, fy - 3, 5, dark ? f0 : F0, dark ? 0 : F1); R(fx - 4, fy - 4, 10, 5, ol); R(fx - 3, fy - 3, 8, 3, dark ? '#1c1410' : '#2a1c18'); R(fx - 3, fy - 2, 8, 1, '#120c0a');
    if (sc < -2 && !WH) { R(fx - 8, -2, 3, 2, '#3a3038'); R(fx - 12, -4, 2, 2, '#2a2228'); } };
  if (run && !WH && !q.raw) for (let i = 0; i < 5; i++) { const n = 10 + round((sin(time * 31 + i * 2.3) + 1) * 8); R(-22 - n - i * 3 % 5, -50 + i * 10 + Y, n, 1, i & 1 ? 'rgba(225,225,235,0.3)' : 'rgba(180,30,40,0.3)'); }
  // cleaver arm geometry first: the rear hand may need to find the haft
  const sx = 7 + L, sy = -43 + Y, ca = cos(aa), sa = sin(aa), low = max(sa * 5, sa * 26) + max(0, ca * 12) + 3;
  const [ex, ey, hx, hy] = enmIK(sx, sy, sx + cos(aa - 0.15) * 18, min(sy + sin(aa - 0.15) * 18, -low), 10, 9, aa > 1.6 ? 1 : -1);
  // withered rear arm ending in an iron hook, then the legs
  { const tx = two > 0.5 ? hx - ca * 3 : -12 + L - s * 3 - hook * 3, ty = two > 0.5 ? hy - sa * 3 : -25 + Y - hook * 7, [jx, jy, ax, ay] = enmIK(-7 + L, -44 + Y, tx, ty, 11, 10, two > 0.5 ? -1 : 1);
    enmSeg(-7 + L, -44 + Y, jx, jy, 4, f0); enmSeg(jx, jy, ax, ay, 3, f0); if (two <= 0.5) { enmLn(ax, ay, ax, ay + 5, s3, 1); enmLn(ax, ay + 5, ax + 3, ay + 6, s3, 1); R(ax + 3, ay + 4, 1, 2, s3); } R(ax - 1, ay - 1, 3, 2, s1); }
  leg(-5, -1, 1); leg(5, 1, 0);
  // meat hook on a chain slung over the back: swings out behind when he moves
  { const f = j => -(sin(time * 3 + e.ph) * j * 0.3 + s * j * 0.3 + vl * j * 0.5 + hu * j * 0.4), cx = -12 + L + round(f(7)); enmDangle(-12 + L, -45 + Y, 22, j => f(j / 3), s1, 1); for (let j = 0; j < 7; j += 2) R(-12 + L + round(f(j)), -45 + Y + j * 3, 1, 2, s3);
    enmLn(cx, -23 + Y, cx - 3, -20 + Y, s3, 1); R(cx - 3, -22 + Y, 1, 2, s3); R(cx - 2, -19 + Y, 2, 3, g1); R(cx - 2, -16 + Y, 1, 2, g0); }
  // body: bruised, bloated, stitched; a leather apron torn away around the maw. Drawn in two-pixel bands.
  { const B = enmBruBody(); enmMap(B.b, round(lean * 0.25) + 2, -49 + Y, q.lx); enmMap(B.t, round(lean * 0.75) + 2, -49 + Y, q.lx); }
  for (let i = 0; i < 6; i++) R(-9 + i * 4 + round(lean * 0.1 - vl * (i & 1)), -16 + Y, 2, 2 + i * 5 % 4, i & 1 ? '#1c1410' : '#2a1c18');
  // belly maw
  { const o = mo, mx = 4 + round(lean * 0.5), my = -31 + Y, hotm = o > 2.5, fl = sin(time * 20) > 0;
    for (let j = -8; j <= 8; j++) { const hw = round(o * sqrt(1 - j * j / 64)), y = my + j; if (hw < 1) { R(mx - 1, y, 2, 1, g0); continue; }
      R(mx - hw - 1, y, hw * 2 + 2, 1, g1); R(mx - hw, y, hw * 2, 1, hw > 2 ? (fl ? '#8c1420' : '#5a0a14') : '#10030a'); if (hw > 4) R(mx - 1, y, 3, 1, fl ? g2 : '#8c1420');
      const tl = 1 + (hw > 2 ? 1 : 0) + (hw > 5 ? 1 : 0); if (j & 1) R(mx - hw, y, tl, 1, b2); else R(mx + hw - tl, y, tl, 1, b2); }
    if (hotm) { const tx = mx + (run ? -4 : 6 + o), ty = my + 8 + sin(time * (run ? 26 : 9)) * 1.5; enmLn(mx, my + 2, tx, ty, ol, 4); enmLn(mx, my + 3, tx, ty + 1, '#7a2a36', 2); R(tx, ty + 1, 2, 2, '#9a3a46'); if (!q.raw) q.GL.push([mx, my, 14 + o * 2, 'rgba(255,40,40,0.9)', 0.25 + 0.05 * o]); }
    if (wind && ch && !WH) for (let i = 0; i < 3; i++) { const u = (time * 3 + i * 0.33) % 1; R(mx + 6 + u * 12, my + 2 - u * 9 + i * 2, 2, 2, u < 0.5 ? '#6e5356' : '#473437'); }
    for (let i = 0; i < 2; i++) { const d = (time * 18 + e.ph * 5 + i * 7) % 14; if (my + 11 + d < 0) R(mx - 1 + i * 3 - round(vl * d * 0.2), my + 9 + d, 1, 2, i ? g1 : g2); } }
  // head: a small stump sunk between the shoulders, sewn into a burlap sack with one torn eyehole
  { const hx2 = 3 + L - round(hu * 4) + round(q.tw) + round(hd * 0.7), hy2 = -56 + Y + round(hd) + (hu > 0.5 ? -1 : 0);
    R(hx2 - 2, hy2 + 5, 11, 2, '#2a1c0e'); R(hx2 - 1, hy2 + 5, 9, 1, '#8a6a40'); enmMap(BRU.hd, hx2 - 1, hy2, q.lx);
    if (wind || run || sin(time * 2.7 + e.ph) > -0.5) R(hx2 + 4, hy2 + 1, 1, 1, wind || run ? '#ffe6ae' : '#ff9a3a'); R(hx2 + 3, hy2 + 5, 1, 2 + (sin(time * 3 + e.ph) > 0 ? 1 : 0), g1);
    if ((wind || run) && !q.raw) q.GL.push([hx2 + 4, hy2 + 1, 6 + wu * 5, 'rgba(255,210,120,0.9)', 0.3 + 0.4 * wu]); }
  // rusted nails driven into the shoulder hump
  for (let i = 0; i < 4; i++) { R(-10 + i * 3 + L, -50 + Y - (i & 1) * 2, 1, 4, s2); R(-11 + i * 3 + L, -51 + Y - (i & 1) * 2, 3, 1, s3); }
  // cleaver arm and blade
  if (strike && !run && !WH && !q.raw) { if (qk) { if (su < 0.6) { R(hx + ca * 16 - 5, hy - 26, 2, 26, 'rgba(225,225,235,0.4)'); R(hx + ca * 16 + 1, hy - 18, 2, 18, 'rgba(180,30,40,0.4)'); R(hx + ca * 16 + 6, hy - 22, 1, 22, 'rgba(225,225,235,0.25)'); } } else { enmArc(sx, sy, 38, aa - 1.4, aa - 0.15, 'rgba(225,225,235,0.45)'); enmArc(sx, sy, 31, aa - 1.1, aa - 0.15, 'rgba(180,30,40,0.4)'); enmArc(sx, sy, 24, aa - 0.8, aa - 0.15, 'rgba(225,225,235,0.25)'); } }
  if (q.rec && ch && ru < 0.35 && !WH && !q.raw) enmArc(sx, sy, 36, aa + 0.2, aa + 1.2, 'rgba(225,225,235,0.3)');
  enmSeg(sx, sy, ex, ey, 7, F1, F2); enmSeg(ex, ey, hx, hy, 6, F1, F2); R((ex + hx) / 2 - 3, (ey + hy) / 2 - 3, 6, 1, '#746d5a'); R((ex + hx) / 2 - 3, (ey + hy) / 2 - 1, 6, 1, '#474236');
  enmLn(hx - ca * 2 - 1, hy - sa * 2 - 1, hx + ca * 5 - 1, hy + sa * 5 - 1, '#3a2a1c', 2); R(hx - 3, hy - 3, 7, 7, ol); R(hx - 2, hy - 2, 5, 5, F0); R(hx - 2, hy - 2, 5, 1, F1); R(hx, hy + 1, 3, 2, g1);
  { const P = (k, d) => [hx + ca * k - sa * d, hy + sa * k + ca * d], ln = (k0, k1, d, col, w) => { const p = P(k0, d), r = P(k1, d); enmLn(p[0], p[1], r[0], r[1], col, w); };
    ln(5, 21, -1, ol, 5); ln(5, 24, 3, ol, 5); ln(5, 24, 7, ol, 5); ln(6, 21, 0, s0, 3); ln(6, 23, 3, s1, 3); ln(6, 23, 6, s2, 3); ln(14, 23, 6, g1, 3); ln(6, 23, 9, '#b9bcc8', 2); ln(11, 13, 9, ol, 2); ln(18, 19, 9, g1, 2);
    const hp = P(19, 3); R(hp[0], hp[1], 2, 2, ol); const rp = P(10, 4); R(rp[0], rp[1], 2, 2, '#5a3324');
    const d = (time * 14 + e.ph * 3) % 16, tp = P(18, 10); if (tp[1] + d < -5) R(tp[0], tp[1] + 3 + d, 1, 2, g1);
    if (wind && sin(time * 30) > 0 && wl > 0.5) { const gp = P(22, 9); R(gp[0] - 2, gp[1], 5, 1, '#ffffff'); R(gp[0], gp[1] - 2, 1, 5, '#ffffff'); }
    if (plant > 0 && !WH) { const px = round(hx + ca * 16); for (let i = 0; i < 5; i++) { const o = (i - 2) * 7 + (i * 5 % 3); R(px + o, -1 - (i & 1), 4, 1, '#07050a'); R(px + o + 1, -1, 2, 1, i & 1 ? '#ff6a2a' : g2); } if (!q.raw) q.GL.push([px, -2, 22, 'rgba(255,90,40,0.9)', 0.4 * plant]); } }
}

// the Grave Warden: a giant in tomb-plate, his head sealed inside a cracked bronze bell, wielding a headstone chained to a haft.
// Phase 1 intact. Phase 2: the front pauldron is gone, the bell is split and glowing, candles burn red. Phase 3: both pauldrons gone, the bell broken open on a burning skull, cape in tatters, the whole frame shaking.
function enmBoss(e, q) {
  const { ol, b1, b2, g1, g2, s0, s1, s2, s3, z0, z1, z2, z3, au } = ENM, { st, a, s, c, wl, wu, su, ru, mov } = q, rim = T.rim;
  const ph = q.raw ? 3 : e.phase || 1, wind = st === 'wind', strike = st === 'strike', roar = a === 'roar', brk = ph - (roar && wind ? 1 : 0), hot = ph > 1;
  const eye = ph > 2 ? '#ff3a2a' : hot ? '#ff8a2a' : T.ramp[11], eyeG = ph > 2 ? 'rgba(255,60,40,0.9)' : hot ? 'rgba(255,130,40,0.9)' : T.glowc + '0.9)', fire = hot ? (sin(time * 9) > 0 ? '#ff6a2a' : g2) : au;
  const gl = max(0, GY - e.y), air = a === 'leap' && strike && !q.raw, fall = air ? clamp(e.vy / 300, -1, 1) : 0, fln = clamp(e.flash / 0.1, 0, 1), rage = ph > 2 && !q.raw ? round(sin(time * 41) * 0.6) : 0;
  let ang = 0.55 + q.br * 0.03 + s * 0.05, lean = (ph > 2 ? 3 : hot ? 1 : 0) - fln * 3 - q.hu * 4, hx = 8, hy = -44, sq = 0, swing = 0, free = null, hdx = 0, hdy = 0, ring = 0, rune = hot ? 1 : 0;
  if (st === 'spawn') { ang = 0.55 - 2.1 * q.sp; hy = -44 - 10 * q.sp; ring = q.sp > 0.2 ? round(sin(time * 50)) : 0; }
  else if (wind) { const k = ease(min(1, wl * 3)); ring = wl > 0.5 ? round(sin(time * 60)) : 0; rune = sin(time * 30) > 0 ? 1 : rune;
    if (a === 'slam') { ang = 0.55 - 2.3 * k - 1.1 * wu; hx = 8 + 4 * k; hy = -44 - 8 * k - 14 * wu; lean += -5 * wu; sq = -2 * wu; hdy = -1; }
    else if (a === 'sweep') { ang = 0.55 + 2.25 * wu; hx = 8 - 14 * wu; hy = -44 + 5 * wu; lean += -4 * wu; sq = 3 * wu; hdx = -2 * wu; }
    else if (a === 'pillars') { ang = 0.55 + 1.02 * k; hx = 8 + 8 * k; hy = -44 - 14 * k; lean += -3 * k; free = [-14 - 2 * k, -70 - 34 * k - 4 * wu]; hdy = -2 * k; hdx = -2 * k; }
    else if (roar) { ang = 0.55 + 0.75 * k; hx = 8 + 2 * k; hy = -44 + 8 * k; lean += 10 * wu; sq = 11 * wu; free = [8 + sin(time * 50) * wu, -58 + 4 * wu]; hdy = 7 * wu; hdx = 4 * wu + sin(time * 55) * wu; ring = round(sin(time * 60) * wu * 1.4); }
    else { ang = 0.55 - 2.9 * k; hx = 8 - 2 * k; hy = -44 - 12 * k; sq = 9 * wu; lean += 2 * wu; hdy = 2 * wu; } }
  else if (strike) {
    if (air) { const z = ease(max(0, fall)); ang = -2.5 + 3.3 * z; hx = 6 + 8 * z; hy = -70 + 22 * z; lean += -3 + 11 * z; swing = fall > 0.15 ? 1 : 0; sq = -2; }
    else if (a === 'sweep') { const z = ease(min(1, su / 0.75)); ang = 2.8 - 3.25 * z; hx = -6 + 20 * z; hy = -39 + 3 * z; lean += -4 + 12 * z; sq = 3; swing = su < 0.8 ? -1 : 0; hdx = 2 * z; }
    else if (a === 'pillars') { const z = ease(min(1, su * 4)), stamp = sin(min(1, su * 2.6) * PI); ang = 1.57; hx = 16; hy = -58 - 9 * stamp; lean += -3 + 5 * z; free = [-16 + 12 * z, -108 + 52 * z]; sq = 4 * z; hdy = 2 * z; ring = su < 0.5 ? round(sin(time * 60)) : 0; rune = 1; }
    else if (roar) { const k = ease(min(1, su * 5)), hold = 1 - ease(clamp((su - 0.7) / 0.3, 0, 1)); ang = 1.3 - 1.9 * k * hold; hx = 10 + 12 * k * hold; hy = -36 - 18 * k * hold; lean += 10 - 18 * k * hold; sq = 11 - 14 * k * hold; free = [8 - 34 * k * hold, -54 - 30 * k * hold]; hdx = 4 - 9 * k * hold; hdy = 7 - 10 * k * hold; ring = round(sin(time * 70) * 1.5 * hold); rune = 1; }
    else { const z = min(1, su / 0.42), zz = z * z, bnc = su > 0.42 ? sin((su - 0.42) / 0.58 * PI) * 2 : 0; ang = -2.85 + 3.9 * zz; hx = 12 + 2 * zz; hy = -66 + 30 * zz - bnc; lean += -5 + 15 * zz; sq = -2 + 8 * zz - bnc; swing = z < 1 ? 1 : 0; hdy = 3 * zz; } }
  else if (q.rec) { const k = ease(max(0, ru * 2 - 1)), k0 = 1 - ease(min(1, ru * 2.5));
    if (a === 'sweep') { ang = -0.45 + 1.0 * k + 0.12 * k0; hx = 14 - 6 * k; hy = -42 - 2 * k; lean += 8 * (1 - k); sq = 3 * (1 - k); }
    else if (a === 'pillars' || roar) { ang = (roar ? 1.3 : 1.57) - (roar ? 0.75 : 1.02) * k; hx = (roar ? 10 : 16) - (roar ? 2 : 8) * k; hy = (roar ? -36 : -58) + (roar ? -8 : 14) * k; lean += (roar ? 10 : 2) * (1 - k); sq = (roar ? 11 : 4) * (1 - k); hdy = (roar ? 7 : 2) * (1 - k); }
    else { const tug = a !== 'leap' && ru > 0.3 && ru < 0.55 ? sin(time * 30) * 0.6 : 0; ang = 1.05 - 0.5 * k; hx = 14 - 6 * k + tug; hy = -36 - 8 * k; lean += 10 * (1 - k); sq = (a === 'leap' ? 9 : 6) * (1 - k) + 2 * k0; hdy = 3 * (1 - k); } }
  const by = round(abs(s) * 2) + (mov ? 0 : round(q.br * 0.8 + 0.5)), L = round(lean), Y = by + round(sq), hipY = -32 + Y;
  const ca = cos(ang), sa = sin(ang), K0 = 31, K1 = 49, HX = hx + lean, HY0 = hy + sq, HY = HY0 - max(0, HY0 + max(sa * K0, sa * K1) + abs(ca) * 12 + 4 - gl);
  // cape: burns shorter and more ragged with every phase, streams when he moves or leaps
  enmCloth(-6 + L, -72 + Y, ph > 2 ? 21 : 22, min(ph > 2 ? 54 : hot ? 58 : 64, 66 - Y + gl), air ? 0.9 : clamp(0.08 + abs(q.vl) * 0.3 + (strike ? 0.3 : 0), 0, 0.9), hot ? '#140a0e' : '#0c0a12', hot ? '#2a1014' : '#1a1622', ph > 2 ? '#ff6a2a' : hot ? g2 : '#5a121c', 2.4, e.ph, ph > 2 ? 14 : hot ? 4 : 0);
  if (hot && !WH) for (let i = 0; i < (ph > 2 ? 6 : 3); i++) R(-10 + L - i * 3, -12 - (time * 22 + i * 7 + e.ph * 3) % 16, 1, 1, i & 1 ? '#ff6a2a' : '#ffb84a');
  const arm = (sx, sy, tx, ty, dark, bare) => { const [ex, ey, ax, ay] = enmIK(sx, sy, tx, ty, 14, 14, 1); enmSeg(sx, sy, ex, ey, 7, bare ? '#473437' : dark ? s0 : s1, bare ? '#66494b' : dark ? s1 : s2); enmSeg(ex, ey, ax, ay, 6, dark ? s1 : s2, dark ? s2 : s3); R(ex - 3, ey - 3, 6, 6, ol); R(ex - 2, ey - 2, 4, 4, dark ? s1 : s2); R(ax - 4, ay - 4, 8, 8, ol); R(ax - 3, ay - 3, 6, 6, dark ? s1 : s2); R(ax - 3, ay - 3, 6, 1, dark ? s2 : s3); R(ax - 3, ay + 1, 6, 1, au); return [ax, ay]; };
  const leg = (bx, sg, dark) => { const tx = air ? bx - 4 + sg * 3 - fall * 3 : bx + sg * s * 7 + (strike || q.rec ? sg * 2 : 0), ty = air ? min(gl, hipY + 26 - sg * 3 + max(0, fall) * 6) : -max(0, sg * c) * 4, [kx, ky, fx, fy] = enmIK(bx, hipY, tx, ty, 17, 17, -1);
    enmSeg(bx, hipY, kx, ky, 8, dark ? s0 : s1, dark ? s1 : s2); enmSeg(kx, ky, fx, fy - 4, 7, dark ? s0 : s1, dark ? s2 : s3);
    R(kx - 4, ky - 4, 9, 8, ol); R(kx - 3, ky - 3, 7, 6, dark ? s1 : s2); R(kx - 3, ky - 3, 7, 1, dark ? s2 : s3); R(kx + 4, ky - 1, 2, 2, s3); R(kx - 3, ky + 2, 7, 1, au);
    R(fx - 5, fy - 5, 13, 6, ol); R(fx - 4, fy - 4, 11, 4, dark ? s0 : s1); R(fx + 1, fy - 3, 6, 2, dark ? s1 : s2); R(fx + 6, fy - 2, 1, 1, s3); R(fx - 3, fy - 6, 6, 1, au); };
  const rh = arm(-12 + L, -68 + Y, free ? free[0] + lean : HX - ca * 12, free ? free[1] + sq : HY - sa * 12, 1, brk > 2); leg(-7, -1, 1);
  // tabard skirt between the legs, in two-pixel bands
  for (let i = 0; i < 21; i += 2) { const k = i / 20, y = -34 + Y + i, hh = i < 20 ? 2 : 1; if (y > gl - 5) break; const w = 12 - round(k * 2), x = -6 + round((-s * 2 - q.vl) * k + lean * 0.2 * (1 - k)); R(x - 1, y, w + 2, hh, ol); R(x, y, w, hh, i % 6 === 4 ? '#1c080e' : '#2a0c14'); R(x + w - 2, y, 2, hh, '#4a1422'); R(x, y, 1, hh, au); R(x + (w >> 1), y, 1, i % 4 ? 2 : 1, au); if (i === 20) for (let j = 0; j < 4; j++) R(x + j * 3, y + 1, 2, 1 + j * 3 % 3, '#2a0c14'); }
  leg(7, 1, 0);
  // pauldrons with grave candles; a lost one leaves torn straps and a bare, burnt shoulder
  const paul = (px, py, w, dark, gone) => {
    if (gone) { R(px + 3, py + 3, w - 6, 7, ol); R(px + 4, py + 4, w - 8, 5, '#473437'); R(px + 4, py + 4, w - 8, 1, '#66494b'); R(px + 5, py + 6, 3, 1, fire); R(px + 9, py + 8, 2, 1, g2); enmDangle(px + 3, py + 8, 6, j => sin(time * 5 + j * 0.6 + px) * j * 0.3 - q.vl * j * 0.3, '#2a1a10', 1); enmDangle(px + w - 4, py + 7, 5, j => sin(time * 5 + j * 0.6 + px + 2) * j * 0.3 - q.vl * j * 0.3, '#2a1a10', 1); return; }
    const sh = roar && wind ? round(sin(time * 70 + px) * wu * 1.5) : 0; px += sh; R(px - 1, py - 1, w + 2, 14, ol); for (let j = 0; j < 3; j++) { R(px + j, py + j * 4, w - j * 2, 4, dark ? s1 : s2); R(px + j, py + j * 4, w - j * 2, 1, dark ? s2 : s3); R(px + j, py + j * 4 + 3, w - j * 2, 1, s0); } R(px + 1, py + 2, 1, 1, au); R(px + w - 2, py + 2, 1, 1, au);
    if (roar && wind) { R(px + 3, py + 1, 1, 9, fire); R(px + 4, py + 6, 5, 1, fire); }
    enmLn(px + 1, py - 1, px - 1, py - 6, dark ? s2 : s3, 2); enmLn(px + w - 3, py - 1, px + w - 2, py - 5, dark ? s2 : s3, 2);
    const f = sin(time * 17 + px) > 0 ? 1 : 0, fh = 3 + f + (hot ? 2 : 0), fx = round(-q.vl * 0.6); R(px + 5, py - 6, 4, 6, ol); R(px + 6, py - 5, 2, 5, '#8f8872'); R(px + 5, py - 1, 1, 2, '#8f8872'); R(px + 6 + fx, py - 5 - fh, 2, fh, hot ? '#ff3a2a' : '#ffb84a'); R(px + 6, py - 6, 1, 1, '#fff0c0'); if (!q.raw) q.GL.push([px + 7, py - 7, 12, hot ? 'rgba(255,60,40,0.9)' : 'rgba(255,180,90,0.9)', 0.4 + f * 0.1]); };
  paul(-24 + L, -78 + Y, 15, 1, brk > 2);
  // torso: layered plate with a gold bell sigil on a blood-dark tabard, in two-pixel bands; cracks burn through from phase 2
  for (let i = 0; i < 38; i += 2) { const k = i / 37, y = -70 + Y + i, w = round(28 - 9 * sin(min(1, k * 1.25) * PI / 2) + (k > 0.8 ? (k - 0.8) * 20 : 0)) + (i > 6 && i < 22 && q.br > 0.3 && !mov ? 1 : 0), x = round(-w / 2 + lean * (1 - k)), cx = x + (w >> 1) + 2;
    R(x - 1, y, w + 2, 2, ol); R(x, y, w, 2, s1); R(x, y, 3, 2, s0); R(x + w - 5, y, 4, 2, s2); R(x + w - 1, y, 1, 2, s3); R(x, y, 1, 2, rim); if (i % 8 === 6) R(x + 3, y + 1, w - 8, 1, s0); else if (i % 8 === 0) R(x + 3, y, w - 8, 1, s2);
    if (i > 4) { R(cx - 4, y, 8, 2, '#2a0c14'); R(cx + 3, y, 1, 2, '#4a1422'); if (i === 10) R(cx - 1, y, 2, 2, fire); else if (i > 10 && i < 17) R(cx - 2, y, 4, 2, fire); else if (i === 18) { R(cx - 3, y - 1, 6, 1, fire); R(cx - 1, y + 1, 2, 2, fire); } }
    if (hot && i % 6 === 2) { R(x + w - 7 + i % 3, y, 1, 2, '#ff3a2a'); R(x + 4 + i % 4, y + 1, 1, 1, g2); if (ph > 2) R(x + 5 + i % 5, y, 2, 1, '#ff6a2a'); } }
  { const bx = round(lean * 0.2); R(-13 + bx, -37 + Y, 26, 5, ol); R(-12 + bx, -36 + Y, 24, 3, '#2a1a10'); R(-12 + bx, -36 + Y, 24, 1, '#4a3018'); R(1 + bx, -37 + Y, 5, 5, au); R(2 + bx, -36 + Y, 3, 3, ol); }
  for (let i = 0; i < 3; i++) { const bx = -9 + i * 4, sw = round(sin(time * 4 + i * 2) - s * 1.5 - q.vl); R(bx, -33 + Y, 1, 3 + i, s2); R(bx - 1 + sw, -30 + i + Y, 3, 3, z2); R(bx - 1 + sw, -30 + i + Y, 3, 1, z3); R(bx + sw, -27 + i + Y, 1, 1, z3); }
  { const tx = 5 + round(lean * 0.3); R(tx, -34 + Y, 11, 12, ol); R(tx + 1, -33 + Y, 9, 10, s1); R(tx + 1, -33 + Y, 9, 1, s3); R(tx + 8, -32 + Y, 2, 8, s2); R(tx + 1, -24 + Y, 9, 1, au); }
  // fur mantle, neck, bell-helm
  for (let i = 0; i < 9; i++) R(-12 + L + i * 3, -74 + Y - i * 5 % 3 - (q.br > 0.3 && i & 1 ? 1 : 0), 3, 5, i & 1 ? '#1a141a' : '#0e0a10');
  const hcx = round(lean * 1.1 + hdx) + 1 + ring + rage, top = -99 + Y + round(hdy) + (q.br > 0.6 && !mov ? 1 : 0);
  R(hcx - 6, top + 21, 12, 4, '#050408'); { const cw = round(s * 2 + q.vl); enmLn(hcx - 5, top + 22, hcx - 6 - cw, top + 29, s2, 1); R(hcx - 7 - cw, top + 29, 3, 3, z2); }
  R(hcx - 3, top - 5, 6, 5, ol); R(hcx - 2, top - 4, 4, 4, z1); R(hcx - 1, top - 3, 2, 2, ol); R(hcx - 2, top - 4, 4, 1, z2);
  for (let i = 0; i < 22; i += i > 3 && i < 18 ? 2 : 1) { const hh = i > 3 && i < 18 ? 2 : 1, hw = round(i < 4 ? 3 + i * 1.3 : 8 + (i - 4) * 0.15 + (i > 17 ? (i - 17) * 1.1 : 0)), y = top + i, x = hcx - hw;
    R(x - 1, y, hw * 2 + 2, hh, ol); R(x, y, hw * 2, hh, i === 21 ? z2 : z1); R(x, y, round(hw * 0.6), hh, z0); R(x + hw * 2 - 4, y, 2, hh, z2); R(x + hw * 2 - 1, y, 1, 1, z3);
    if (i % 6 === 2) R(x + 3 + i * 3 % 5, y, 2, 1, '#2c4636'); if (i === 8 || i === 16) { R(x + 1, y, hw * 2 - 2, 1, z0); R(x + 1, y + 1, hw * 2 - 2, 1, au); } }
  // the crack: a hairline in phase 1, a burning split in phase 2, and in phase 3 the face of the bell is gone
  for (let i = 3; i < 21; i += 2) { const cx2 = hcx - 3 + round(sin(i * 1.7) * 1.5); R(cx2, top + i, hot && i % 4 === 1 ? 2 : 1, 2, hot ? (sin(time * 8 + i) > 0 ? '#ff6a2a' : g2) : '#0a0806'); }
  if (ph > 2) { R(hcx + 1, top + 8, 9, 12, '#0a0608'); R(hcx, top + 7, 2, 1, z3); R(hcx + 3, top + 7, 2, 1, z2); R(hcx + 7, top + 8, 2, 1, z3); R(hcx + 1, top + 19, 3, 1, z2);
    R(hcx + 2, top + 9, 7, 6, b1); R(hcx + 3, top + 9, 5, 1, b2); R(hcx + 8, top + 11, 1, 3, b2); R(hcx + 5, top + 11, 3, 3, '#040306'); R(hcx + 3, top + 15, 5, 2, b1); for (let i = 0; i < 3; i++) R(hcx + 4 + i * 2, top + 16 + (wind || strike ? 1 : 0), 1, 2, b2); R(hcx + 3, top + 15, 6, 1, '#1c080e');
    for (let i = 0; i < 5; i++) { const fh = 3 + round((sin(time * 13 + i * 2.1) + 1) * 2.5); R(hcx - 5 + i * 3 + round(-q.vl), top + 1 - fh - (i & 1) * 2, 2, fh, i & 1 ? '#ff6a2a' : '#ffb84a'); }
    R(hcx + 6, top + 12, 2, 2, eye); R(hcx + 7, top + 12, 1, 1, '#ffffff'); }
  else { R(hcx + 2, top + 10, 6, 6, '#030206'); if (hot) { R(hcx + 4, top + 15, 1, 1, b1); R(hcx + 6, top + 15, 1, 1, b1); R(hcx + 3, top + 14, 4, 1, '#1c080e'); } R(hcx + 5, top + 12, 3, 1, eye); R(hcx + 6, top + 12, 1, 1, '#ffffff'); }
  for (let j = 1; j < (hot ? 6 : 4); j++) R(hcx + 5 - j + round(sin(time * 9 + j) * 0.6), top + 12 - j, 1, 1, eye);
  if (!q.raw) { q.GL.push([hcx + 6, top + 12, (hot ? 14 : 10) + (roar && strike ? 12 : 0), eyeG, 0.6]); if (hot) q.GL.push([0, -48, 62, ph > 2 ? 'rgba(255,40,30,0.5)' : 'rgba(255,110,30,0.5)', (ph > 2 ? 0.2 : 0.1) + 0.05 * sin(time * 6)]); }
  // the roar: armour bursts off the shoulder and shock lines tear outwards
  if (roar && strike && !WH && !q.raw) { const tt = su * 0.6;
    for (let i = 0; i < 5; i++) { const vx = (i - 2.4) * 70 + 40, px = (ph > 2 ? -17 : 15) + L + vx * tt, py = -72 + Y - (130 + i * 22) * tt + 420 * tt * tt; if (py < gl - 3) { R(px - 1, py - 1, 6, 5, ol); R(px, py, 4, 3, i & 1 ? s2 : s3); R(px, py + 2, 4, 1, s0); } }
    for (let i = 0; i < 8; i++) { const an = i * 0.785 + 0.3, r0 = 34 + su * 60, r1 = r0 + 14 * (1 - su); if (-52 + sin(an) * r1 * 0.8 < gl - 2) enmLn(cos(an) * r0, -52 + sin(an) * r0 * 0.8, cos(an) * r1, -52 + sin(an) * r1 * 0.8, i & 1 ? '#ffd27a' : eye, 1); } }
  // maul: after-images first, then haft, front arm, headstone
  if (swing && !WH && !q.raw) for (let j = 1; j < 3; j++) { const a2 = ang - swing * 0.34 * j, c2 = cos(a2), s2g = sin(a2); for (let k = K0 + 3; k < K1; k += 6) for (let d = -10; d <= 10; d += 5) R(HX + c2 * k - s2g * d, min(gl - 6, HY + s2g * k + c2 * d), 6, 6, 'rgba(190,190,225,' + (0.3 / j) + ')'); }
  enmLn(HX - ca * 18 - 1, HY - sa * 18 - 1, HX + ca * (K0 + 3) - 1, HY + sa * (K0 + 3) - 1, ol, 4); enmLn(HX - ca * 18, HY - sa * 18, HX + ca * (K0 + 3), HY + sa * (K0 + 3), '#3a2a1c', 2); for (const k of [-16, 8, 26]) R(HX + ca * k - 1, HY + sa * k - 1, 3, 3, au); R(HX - ca * 20 - 1, HY - sa * 20 - 1, 2, 2, s3);
  enmDangle(HX + ca * 26, HY + sa * 26 + 2, 6, j => sin(time * 6 + j * 0.7) * j * 0.3 - q.vl * j * 0.4, s2, 1, s3);
  arm(12 + L, -68 + Y, HX, HY, 0, brk > 1); paul(8 + L, -77 + Y, 15, 0, brk > 1);
  for (let k = K0; k <= K1; k += 3) for (let d = -12; d <= 12; d += 3) { if (k === K1 && abs(d) === 12) continue; const ad = abs(d), edge = k === K0 || k === K1 || ad === 12;
    R(HX + ca * k - sa * d, HY + sa * k + ca * d, 4, 4, edge ? '#15141c' : (d === 0 && k > K0 + 3) || (k === K0 + 9 && ad <= 3) ? (rune ? eye : '#1c1a26') : (k + d + 99) % 9 === 0 ? '#55526c' : k >= K1 - 3 && ad === 6 ? g1 : d > 3 ? '#6a6880' : d < -3 ? '#262431' : '#3f3d4e'); }
  if (!q.raw) { if (wind && !roar && a !== 'pillars') q.GL.push([HX + ca * 40, HY + sa * 40, 26, eyeG, 0.4 + 0.3 * sin(time * 40)]); else if (ph > 2) q.GL.push([HX + ca * 40, HY + sa * 40, 18, eyeG, 0.3]); }
  // pillars: light gathers in the raised fist, then is driven down through the planted maul
  if (a === 'pillars' && free && (wind || strike)) { const px = rh[0], py = rh[1] - 5, on = wind ? wu : 1 - su;
    if (!WH) { if (wind) for (let i = 0; i < 6; i++) { const an = time * 11 + i * 1.05, r = 16 - 13 * wu; R(px + cos(an) * r, py + sin(an) * r, 1, 1 + (i & 1), i & 1 ? eye : '#ffffff'); } const z = 2 + round(on * 3); R(px - (z >> 1), py - (z >> 1), z, z, '#ffffff'); R(px - z, py, z * 2, 1, eye); R(px, py - z, 1, z * 2, eye);
      if (strike && su < 0.5) { R(px - 1, py - 26 * (1 - su * 2), 2, round(26 * (1 - su * 2)) + 1, 'rgba(255,255,255,0.5)'); for (let i = 0; i < 4; i++) R(HX + ca * 40 + (i - 1.5) * (8 + su * 40), gl - 2 - (i & 1), 3, 1, eye); } }
    if (!q.raw) q.GL.push([px, py, 10 + on * 16, eyeG, 0.5 + 0.4 * on]); }
}

// the Bell-ringer: a tall, stooped ghost in a dissolving robe, tolling a hand bell
function drawNpc() {
  if (!npc) return; const X = round(npc.x - camX), bobn = round(sin(time * 1.6) * 2), A = T.ramp, sw = sin(time * 2.2), bx = 11 + round(sw * 2), byy = -19 + round(abs(sw)), br = round(sin(time * 1.1) * 0.8), nod = round(max(0, sin(time * 0.7)) * 1.5);
  g.globalAlpha = npc.a * 0.85; g.save(); g.translate(X, GY - 6 + bobn); g.scale(-1, 1);
  // crooked staff with a hanging chain
  enmLn(-8, 4, -7, -50, A[4], 1); enmLn(-7, -50, -4, -54, A[4], 1); enmLn(-4, -54, -2, -51, A[4], 1); enmDangle(-2, -50, 8, j => sin(time * 2 + j * 0.5) * j * 0.2, A[4], 1, A[7]);
  // robe tails dissolving into mist
  for (let i = 0; i < 6; i++) { const Ln = 7 + (i * 5 % 4) * 2 + round(sin(time * 2 + i * 1.7) * 2), hf = Ln >> 1, f = j => sin(time * 3 + j * 0.4 + i) * j * 0.2; enmDangle(-8 + i * 3, -6, hf, f, A[i & 1 ? 3 : 4], 2); for (let j = hf; j < Ln; j += 2) R(-8 + i * 3 + round(f(j)), -6 + j, 1, 1, A[i & 1 ? 3 : 4]); }
  for (let y = -48; y <= -6; y++) { const k = (y + 48) / 42, hood = y < -38, w = hood ? 5 + round((y + 48) * 0.7) : 11 + round(k * 5 + sin(time * 3 + y * 0.4) * 1.5 * k) + (y > -36 && y < -26 ? br : 0), x0 = round(-w / 2 + (1 - k) * (1 - k) * (5 + nod) + sin(time * 1.6 + k * 3) * k);
    R(x0, y, w, 1, A[3]); R(x0, y, 2, 1, A[2]); R(x0 + w - 2, y, 2, 1, y % 3 ? A[8] : A[6]); if (!hood) { if (y & 1) R(x0 + 3 + round(sin(time * 2 + y * 0.3) * 1.5), y, 2, 2, A[2]); if (y % 9 === 0) R(x0 + 2, y, w - 5, 1, A[4]); } }
  // hood void, one faint light, a long thin beard of mist
  R(6 + nod, -46, 3, 1, '#030206'); R(5 + nod, -45, 5, 1, '#030206'); R(4 + nod, -44, 6, 4, '#030206'); R(5 + nod, -40, 5, 2, '#030206'); if (sin(time * 1.3) > -0.85) R(8 + nod, -42, 1, 1, A[11]); enmDangle(7 + nod, -38, 9, j => sin(time * 2.4 + j * 0.6) * j * 0.15, A[9], 1, A[6]);
  // chain and keys at the waist
  for (let i = 0; i < 6; i++) R(-3 + i * 2, -22 + (i & 1), 1, 1, i & 1 ? A[8] : A[5]); { const kw = round(sw * 0.8); R(6 + kw, -21, 1, 4, A[7]); R(5 + kw, -17, 3, 1, A[7]); }
  // skeletal arm and the swinging bell
  { const [ex, ey, hx, hy] = enmIK(5, -32, bx, byy - 3, 8, 8, 1); enmLn(5, -32, ex, ey, A[6], 2); enmLn(ex, ey, hx, hy, A[8], 1); R(hx, hy - 1, 2, 2, A[9]); }
  R(bx, byy - 3, 1, 4, A[4]); R(bx - 1, byy + 1, 3, 1, A[5]); R(bx - 2, byy + 2, 5, 4, A[4]); R(bx - 3, byy + 6, 7, 1, A[6]); R(bx + 1, byy + 2, 1, 4, A[8]); R(bx - 1 + round(sw * 2), byy + 7, 2, 2, A[12]);
  g.restore(); g.globalAlpha = 1; glow(X - bx, GY - 6 + bobn + byy + 5, 26, T.glowc + '0.9)', (0.4 + 0.15 * abs(sw)) * npc.a);
}
