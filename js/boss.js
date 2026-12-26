/* ASKFALL – giant bosses. Each act's last fight is a colossus that is part of the scenery: it rises behind the arena,
   fills the background and reaches into the play field with its limbs. Everything here extends the game by wrapping
   (update, render hooks, spawn, damage, say, startAct); nothing is redeclared, and every hook is guarded so a fault
   in a boss can never stop the frame loop. */
const GB = { on: false, stage: 'off', key: '', def: null, err: 0, rt: 0, lastT: 0, t: 0, spr: null, bake: null };
function gbErr(x) { if (GB.err++ < 3 && typeof console !== 'undefined') console.error('boss:', x); }
const gbLerp = (a, b, u) => a + (b - a) * u, gbSm = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };

/* ---------- sculpting kit: shapes are laid down as height fields and lit from one planned direction ---------- */
/* materials: 0 stone, 1 bronze, 2 bone, 3 iron, 4 shroud, 5 void */
const GBR = [
  ['#05060e', '#0c1022', '#161c36', '#222b4c', '#344064', '#4c5a80', '#6f7ea0', '#9aa8c4', '#c6d0e2'],
  ['#0e0806', '#22120a', '#3c2010', '#5e3616', '#865222', '#b07a34', '#d6a650', '#f4d688', '#fff6c8'],
  ['#100e16', '#26222e', '#443e4a', '#6a6068', '#928884', '#b8ae9c', '#dcd4bc', '#f4eeda'],
  ['#030306', '#090a12', '#12141f', '#1e2132', '#30354a', '#4a5068', '#6e7690'],
  ['#08040c', '#160a1a', '#2a1228', '#441a36', '#642444', '#863254'],
  ['#020206', '#020206']];
const GBTEX = [0.2, 0.12, 0.14, 0.1, 0.16, 0], GBDIT = [0.9, 0.7, 0.6, 0.5, 0.8, 0];
function gbScene(w, h) {
  const n = w * h, S = { w, h, mat: new Int8Array(n).fill(-1), z: new Float32Array(n), id: new Int16Array(n), k: 0 };
  /* sd(x,y) < 0 inside; the height is the distance from the edge up to bev (a bevel), or zf(x,y,d) when given */
  S.add = (m, x0, y0, x1, y1, sd, o = {}) => { const bev = o.bev ?? 4, zb = o.zb || 0, sl = o.sl ?? 1, zf = o.zf, id = o.id || ++S.k; if (sd.bb) { x0 = sd.bb[0]; y0 = sd.bb[1]; x1 = sd.bb[2]; y1 = sd.bb[3]; } x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(w, Math.ceil(x1)); y1 = min(h, Math.ceil(y1));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const d = sd(x + 0.5, y + 0.5); if (d < 0) { const i = y * w + x; if (o.over && S.mat[i] < 0) continue; S.mat[i] = m; S.id[i] = id; S.z[i] = zb + (zf ? zf(x + 0.5, y + 0.5, -d) : min(-d, bev) * sl); } } return S; };
  S.cut = (x0, y0, x1, y1, sd) => { x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(w, Math.ceil(x1)); y1 = min(h, Math.ceil(y1)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (sd(x + 0.5, y + 0.5) < 0) S.mat[y * w + x] = -1; return S; };
  return S;
}
const gbBB = (f, x0, y0, x1, y1) => { f.bb = [x0 - 1, y0 - 1, x1 + 2, y1 + 2]; return f; };
const gbBox = (cx, cy, hw, hh, r = 0) => gbBB((x, y) => { const dx = abs(x - cx) - hw + r, dy = abs(y - cy) - hh + r; return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - r; }, cx - hw, cy - hh, cx + hw, cy + hh);
const gbCirc = (cx, cy, r) => gbBB((x, y) => hypot(x - cx, y - cy) - r, cx - r, cy - r, cx + r, cy + r);
const gbEll = (cx, cy, rx, ry) => gbBB((x, y) => (hypot((x - cx) / rx, (y - cy) / ry) - 1) * min(rx, ry), cx - rx, cy - ry, cx + rx, cy + ry);
const gbCap = (ax, ay, bx, by, r0, r1 = r0) => { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, R = max(r0, r1); return gbBB((x, y) => { const u = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1); return hypot(x - ax - dx * u, y - ay - dy * u) - (r0 + (r1 - r0) * u); }, min(ax, bx) - R, min(ay, by) - R, max(ax, bx) + R, max(ay, by) + R); };
/* o: k light strength, amb base light, tf texture scale, lx/ly light direction (default upper left), head: lit from the front (for parts that get rotated),
   ul(x,y) underlight strength with colours o.ulc, edge: outline the canvas border too */
function gbShade(S, o = {}) {
  const { w, h, mat, z, id } = S, c = mk(w, h), X = c.getContext('2d'), im = X.createImageData(w, h), d = im.data, RM = (o.ramps || GBR).map(r => r.map(hex)), k = o.k ?? 0.2, amb = o.amb ?? 0.44, tf = o.tf || 0.11, lx = o.lx ?? 0.6, ly = o.ly ?? 0.75;
  const UL = (o.ulc || ['#2a1a58', '#5a34a8', '#9a6cf0']).map(hex), sx = o.sx || 0, sy = o.sy || 0;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const i = py * w + px, m = mat[i]; if (m < 0) continue; const zc = z[i], me = id[i], R = RM[m], n = R.length - 1;
    const L = px > 0 ? i - 1 : -1, Rr = px < w - 1 ? i + 1 : -1, U = py > 0 ? i - w : -1, D = py < h - 1 ? i + w : -1;
    const eL = L >= 0 && mat[L] < 0, eR = Rr >= 0 && mat[Rr] < 0, eU = U >= 0 && mat[U] < 0, eD = D >= 0 && mat[D] < 0;
    const gz = (j, e) => j < 0 ? zc : e ? zc - 2.5 : id[j] === me ? z[j] : zc + clamp(z[j] - zc, -1.2, 0);
    const zl = gz(L, eL), zr = gz(Rr, eR), zu = gz(U, eU), zd = gz(D, eD);
    let l;
    if (m === 5) l = 0;
    else { l = o.head ? amb + k * (zc - (o.z0 || 0)) : amb + k * (clamp(zr - zl, -3, 3) * lx + clamp(zd - zu, -3, 3) * ly);
      l += (fbm((px + sx) * tf, (py + sy) * tf) - 0.5) * GBTEX[m] * (o.tex ?? 1); if (o.grad) l += o.grad(px, py, m);
      /* a higher shape up and to the left throws a hard shadow onto this one */
      if ((L >= 0 && !eL && id[L] !== me && z[L] > zc + 0.6) || (U >= 0 && !eU && id[U] !== me && z[U] > zc + 0.6)) l -= 0.2;
      else { const L2 = px > 1 ? i - 2 : -1, U2 = py > 1 ? i - 2 * w : -1; if ((L2 >= 0 && mat[L2] >= 0 && id[L2] !== me && z[L2] > zc + 1.5) || (U2 >= 0 && mat[U2] >= 0 && id[U2] !== me && z[U2] > zc + 1.5)) l -= 0.1; } }
    let q = R[clamp(floor(l * n + (BAYER[(px & 3) + (py & 3) * 4] / 16 - 0.5) * GBDIT[m] * (o.dit ?? 1) + 0.5), m === 5 ? 0 : 1, n)];
    if (m !== 5 && (eL || eR || eU || eD || (o.edge && (L < 0 || Rr < 0 || U < 0)))) q = R[0];
    else if (o.ul && m !== 5) { const u = o.ul(px, py) * clamp((zu - zd) * 0.5 + (eD ? 0.5 : 0), 0, 1) + (BAYER[(px & 3) + (py & 3) * 4] / 16 - 0.5) * 0.3; if (u > 0.3) q = UL[u > 0.95 ? 2 : u > 0.6 ? 1 : 0]; }
    const j = i * 4; d[j] = q[0]; d[j + 1] = q[1]; d[j + 2] = q[2]; d[j + 3] = 255; }
  X.putImageData(im, 0, 0); return c;
}
const gbPx = (X, x, y, w, h, c) => { X.fillStyle = c; X.fillRect(round(x), round(y), w, h); };
/* a chain of oval links along a sagging line */
function gbChain(X, x0, y0, x1, y1, sag, big, R = GBR[3]) { const n = max(2, round(hypot(x1 - x0, y1 - y0 + sag) / (big ? 5 : 3)));
  for (let i = 0; i <= n; i++) { const u = i / n, x = round(x0 + (x1 - x0) * u), y = round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u));
    if (big) { if (i & 1) { gbPx(X, x - 1, y - 2, 3, 5, R[0]); gbPx(X, x, y - 1, 1, 3, R[4]); } else { gbPx(X, x - 2, y - 3, 5, 7, R[0]); gbPx(X, x - 1, y - 2, 3, 5, R[3]); gbPx(X, x - 1, y - 2, 1, 4, R[5]); gbPx(X, x, y - 1, 1, 3, R[0]); } }
    else if (i & 1) gbPx(X, x, y - 1, 1, 3, R[3]); else { gbPx(X, x - 1, y - 1, 3, 3, R[1]); gbPx(X, x - 1, y - 1, 1, 2, R[4]); } } }
/* the same chain drawn live on the game canvas between two moving points */
function gbChainLive(x0, y0, x1, y1, sag, big, sw) { const n = max(2, round(hypot(x1 - x0, y1 - y0 + sag) / (big ? 5 : 3))), R = GBR[3];
  for (let i = 0; i <= n; i++) { const u = i / n, b = 4 * u * (1 - u), x = round(x0 + (x1 - x0) * u + (sw || 0) * b), y = round(y0 + (y1 - y0) * u + sag * b);
    if (big) { if (i & 1) { g.fillStyle = R[0]; g.fillRect(x - 1, y - 2, 3, 5); g.fillStyle = R[4]; g.fillRect(x, y - 1, 1, 3); } else { g.fillStyle = R[0]; g.fillRect(x - 2, y - 3, 5, 7); g.fillStyle = R[3]; g.fillRect(x - 1, y - 2, 3, 5); g.fillStyle = R[5]; g.fillRect(x - 1, y - 2, 1, 4); g.fillStyle = R[0]; g.fillRect(x, y - 1, 1, 3); } }
    else { g.fillStyle = i & 1 ? R[4] : R[1]; if (i & 1) g.fillRect(x, y - 1, 1, 3); else { g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = R[5]; g.fillRect(x - 1, y - 1, 1, 2); } } } }
/* a little candle flame, three hard tones */
function gbFlame(x, y, s, ph, c0 = '#ff8a2a', c1 = '#ffd27a', c2 = '#fff6d8') { const t = GB.rt * 9 + ph, hh = s + round(sin(t) * 0.8 + sin(t * 1.7) * 0.6), lx = round(sin(t * 0.7) * 0.7); x = round(x); y = round(y);
  g.fillStyle = c0; g.fillRect(x - 1, y - hh, 3, hh); g.fillRect(x + lx, y - hh - 2, 1, 2); g.fillStyle = c1; g.fillRect(x, y - hh + 1, 1, hh - 1); g.fillStyle = c2; g.fillRect(x, y - 2, 1, 2); }

/* ---------- wear: a damaged copy of a baked part. Everything is painted inside the part's own outline; bites take the outline with them ---------- */
function gbWreck(img, fn) { const c = mk(img.width, img.height), X = c.getContext('2d'); X.drawImage(img, 0, 0); X.globalCompositeOperation = 'source-atop'; fn(X); X.globalCompositeOperation = 'source-over'; return c; }
/* a jagged crack with a lit lip and side branches */
function gbwCrack(X, x0, y0, x1, y1, seed, dark, lite, br) { const d = hypot(x1 - x0, y1 - y0), n = max(2, round(d / 5)), nx = -(y1 - y0) / d, ny = (x1 - x0) / d; let px = x0, py = y0; for (let i = 1; i <= n; i++) { const u = i / n, j = i < n ? (hash(i, seed) - 0.5) * 5 : 0, x = x0 + (x1 - x0) * u + nx * j, y = y0 + (y1 - y0) * u + ny * j; if (lite) line(X, px + 1, py + 1, x + 1, y + 1, lite, 1); line(X, px, py, x, y, dark, i < n * 0.6 ? 2 : 1);
    if (br !== 0 && i % 3 === 1 && i < n) { const s = hash(i, seed + 9) < 0.5 ? -1 : 1, l = 4 + hash(i, seed + 5) * 7; line(X, x, y, x + nx * s * l + (x1 - x0) / d * 3, y + ny * s * l + (y1 - y0) / d * 3, dark, 1); } px = x; py = y; } }
/* a tear in cloth or hide: a dark gash of uneven width, a pale frayed lip, loose threads */
function gbwRip(X, pts, w, dark, lip, seed) { for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], d = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d; for (let i = 0; i <= d; i++) { const u = i / d, tt = (k - 1 + u) / (pts.length - 1), ww = max(1, round(w * sin(tt * PI) * (0.7 + hash(i + k * 31, seed) * 0.6))), x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
      gbPx(X, x - nx * ww * 0.5 - 1, y - ny * ww * 0.5 - 1, 1, 1, lip); gbPx(X, x - nx * ww * 0.5, y - ny * ww * 0.5, max(1, abs(nx) * ww), max(1, abs(ny) * ww), dark); if (hash(i, seed + k) < 0.14) { const s = hash(i, seed + 2) < 0.5 ? -1 : 1; gbPx(X, x + nx * s * (ww * 0.5 + 1), y + ny * s * (ww * 0.5 + 1), 1, 1, lip); gbPx(X, x + nx * s * (ww * 0.5 + 2), y + ny * s * (ww * 0.5 + 2) + 1, 1, 1, lip); } } } }
function gbwBlob(X, x, y, rx, ry, seed, col) { X.fillStyle = col; for (let py = floor(y - ry - 2); py <= y + ry + 2; py++) for (let px = floor(x - rx - 2); px <= x + rx + 2; px++) { const a = Math.atan2(py - y, px - x), k = 0.74 + 0.36 * hash(floor((a + PI) * 2.6), seed); if (hypot((px - x) / rx, (py - y) / ry) < k) X.fillRect(px, py, 1, 1); } }
/* a hole worn through to what is underneath, with a lit upper rim */
function gbwHole(X, x, y, rx, ry, seed, dark, rim) { gbwBlob(X, x - 1, y - 1, rx + 1, ry + 1, seed, rim); gbwBlob(X, x, y, rx, ry, seed, dark); }
/* a piece broken clean off the edge */
function gbwBite(X, x, y, rx, ry, seed, edge) { gbwBlob(X, x, y, rx + 1.6, ry + 1.6, seed, edge); X.globalCompositeOperation = 'destination-out'; gbwBlob(X, x, y, rx, ry, seed, '#000'); X.globalCompositeOperation = 'source-atop'; }
/* cuts that pile up on a weak point with every hit: n of them, at fixed places inside the box (cx, cy, hw, hh) */
function gbwCuts(n, cx, cy, hw, hh, seed, dark, lite) { for (let i = 0; i < n; i++) { const x = round(cx + (hash(i, seed) - 0.5) * 2 * hw), y = round(cy + (hash(i, seed + 3) - 0.5) * 2 * hh), l = 3 + (i * 5) % 5, s = hash(i, seed + 6) < 0.5 ? -1 : 1; for (let k = 0; k < l; k++) { g.fillStyle = dark; g.fillRect(x + k * s, y + k, 2, 2); g.fillStyle = lite; g.fillRect(x + k * s + (s > 0 ? 2 : -1), y + k + 1, 1, 1); } g.fillStyle = lite; g.fillRect(x + s * (l - 1), y + l, 1, 1); g.fillRect(x - s, y - 1, 1, 1); } }

/* ================= GRAVVAKTEN: the bound bell-saint under the crypt =================
   The back wall of the last hall breaks away onto a burial vault, and the brother stands chest-deep in the pit behind the
   floor: a titan of tomb slabs and bone with a cracked bronze bell for a head, chapels for shoulder plates and the bell's
   clapper burning in his open chest. Light comes from the upper left; the pit and the clapper light him from below in violet. */
const gbBellPx = (X, x, y, s) => { const B = GBR[1], rows = s > 1 ? [4, 6, 6, 8, 8, 8, 10, 10, 12, 14] : [2, 4, 4, 6, 6, 8]; rows.forEach((w, i) => { const x0 = x - w / 2; gbPx(X, x0 - 1, y + i, w + 2, 1, B[0]); gbPx(X, x0, y + i, w, 1, B[i === rows.length - 1 ? 5 : 4]); gbPx(X, x0, y + i, max(1, w >> 2), 1, B[6]); gbPx(X, x0 + w - max(1, w >> 2), y + i, max(1, w >> 2), 1, B[2]); });
  gbPx(X, x - rows[rows.length - 1] / 2 - 1, y + rows.length, rows[rows.length - 1] + 2, 1, B[0]); gbPx(X, x - 1, y + rows.length, 2, 2, B[1]); gbPx(X, x - 1, y - 1, 2, 1, B[0]); };
function gbcVault() {
  const w = 472, h = 214, R = ['#020308', '#04050c', '#070916', '#0b0e20', '#10152c', '#18203c', '#222c50', '#2e3a66'];
  const c = paint(w, h, (x, y) => { const sx = x - 236; let v = 0.1 + 0.26 * (y / h) * (y / h) + (fbm(x * 0.03, y * 0.05) - 0.5) * 0.2;
    v += 0.4 * exp(-((sx / 200) ** 2) - ((y - 222) / 62) ** 2) + 0.2 * exp(-((sx / 110) ** 2) - ((y - 44) / 60) ** 2); return clamp(v, 0, 0.99); }, R), X = c.getContext('2d');
  /* three ranks of colossal pillars with ribs springing off the top of the picture, and tiers of burial galleries between them */
  for (const [px, pw, tone, cap] of [[64, 7, 3, 52], [126, 12, 4, 40], [188, 20, 5, 26]]) for (const s of [-1, 1]) { const x0 = 236 + s * px - pw / 2;
    gbPx(X, x0, cap, pw, h - cap, R[tone]); gbPx(X, x0, cap, max(1, pw >> 2), h - cap, R[tone + 1]); gbPx(X, x0 + pw - max(1, pw >> 2), cap, max(1, pw >> 2), h - cap, R[tone - 2]); gbPx(X, x0 - 2, cap - 4, pw + 4, 4, R[tone]); gbPx(X, x0 - 2, cap - 4, pw + 4, 1, R[tone + 1]); gbPx(X, x0 - 1, cap, pw + 2, 1, R[tone - 2]);
    for (let y = cap + 14; y < h; y += pw > 10 ? 22 : 16) gbPx(X, x0, y, pw, 1, R[tone - 2]);
    for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * PI / 2, x = 236 + s * (px - px * 0.92 * (1 - cos(a))), y = cap - 4 - (cap + 26) * sin(a), t = pw > 10 ? 3 : pw > 8 ? 2 : 1; gbPx(X, x - t / 2, y - t / 2, t + 1, t + 1, R[tone - 1]); gbPx(X, x - t / 2, y - t / 2, t, 1, R[tone + 1]); } }
  for (const [a, b] of [[74, 118], [136, 176]]) for (const s of [-1, 1]) for (let y = 58; y < 190; y += 22) { gbPx(X, 236 + s * (a + b) / 2 - (b - a) / 2 - 1, y + 9, b - a + 2, 2, R[a < 100 ? 3 : 4]); gbPx(X, 236 + s * (a + b) / 2 - (b - a) / 2 - 1, y + 9, b - a + 2, 1, R[a < 100 ? 4 : 5]);
      for (let x = a + 2; x < b - 4; x += 8) { const X0 = 236 + s * x - (s < 0 ? 5 : 0), r = hash(x * s, y); gbPx(X, X0, y, 5, 9, R[1]); gbPx(X, X0 + 1, y - 1, 3, 1, R[1]); if (r < 0.3) { gbPx(X, X0 + 2, y + 6, 1, 3, '#8a7a5a'); gbPx(X, X0 + 2, y + 5, 1, 1, '#ffb04a'); gbPx(X, X0 + 1, y + 4, 3, 3, 'rgba(255,150,60,0.22)'); } else if (r < 0.55) { gbPx(X, X0 + 1, y + 6, 3, 3, '#3a3644'); gbPx(X, X0 + 1, y + 7, 1, 1, R[0]); gbPx(X, X0 + 3, y + 7, 1, 1, R[0]); } } }
  /* the chains that hold him, and far bells that have not rung in a hundred nights */
  const far = ['#020308', '#04050c', '#070916', '#0e1226', '#161c36', '#202a4a', '#2c3860'];
  gbChain(X, 30, -4, 122, 96, 10, true, far); gbChain(X, 442, -4, 350, 96, 10, true, far); gbChain(X, 150, -4, 196, 70, 4, true, far); gbChain(X, 322, -4, 276, 70, 4, true, far);
  for (const [bx, by, s] of [[96, 46, 1], [158, 30, 0], [318, 34, 0], [384, 52, 1], [206, 16, 0]]) { gbChain(X, bx, -2, bx, by, 0, false, far); gbBellPx(X, bx, by, s ? 2 : 1); X.globalAlpha = 0.55; gbPx(X, bx - 8, by - 2, 16, 14, R[2]); X.globalAlpha = 1; }
  /* pit haze */
  for (let y = 150; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm(x * 0.02 + 5, y * 0.09) * ((y - 146) / 68); if (v > 0.3 + BAYER[(x & 3) + (y & 3) * 4] / 16 * 0.5) gbPx(X, x, y, 1, 1, v > 0.62 ? '#2a2060' : '#18183c'); }
  /* the breach: a jagged hole in the masonry, with the cut stone showing along its edge */
  const im = X.getImageData(0, 0, w, h), d = im.data, S = GBR[0].map(hex);
  for (let y = 0; y < h; y++) { const by = floor(y / 7); for (let x = 0; x < w; x++) { const s = x < 236 ? 0 : 1, sx = abs(x - 236), e = 214 - (6 + fbm(y * 0.06, 3.3 + s * 7) * 20 + hash(by, 1 + s) * 7) - (y > 176 ? (y - 176) * 0.45 : 0), tp = sx > 120 ? 2 + (sx - 120) * 0.42 + hash(floor(x / 9), 5) * 9 : -9, dd = min(e - sx, y - tp), i = (y * w + x) * 4;
      if (dd < 0) d[i + 3] = 0; else if (dd < 4) { const q = S[dd < 1 ? 0 : 3 + floor(hash(floor(x / 6) + by * 3, by) * 3) + (dd < 2 && x < 236 ? 1 : 0)]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; } else if (dd < 5) { d[i] = 2; d[i + 1] = 3; d[i + 2] = 8; } } }
  X.putImageData(im, 0, 0); /* the world's bell rope hangs in this column: the vault is left open above his crown */ X.clearRect(224, 0, 26, 64); return c;
}
function gbcRubble() { const w = 472, h = 18, c = mk(w, h), X = c.getContext('2d'), S = GBR[0];
  for (let x = 0; x < w; x++) { const sx = abs(x - 236), hg = round(3 + fbm(x * 0.07, 7) * 9 + (sx > 176 ? (sx - 176) * 0.22 : 0) + hash(floor(x / 5), 3) * 3);
    for (let y = h - hg; y < h; y++) { const bx = floor((x + (floor(y / 3) & 1) * 3) / 6), k = hash(bx, floor(y / 3)); gbPx(X, x, y, 1, 1, y === h - hg ? S[5 + (k > 0.6 ? 1 : 0)] : S[2 + floor(k * 3)]); } gbPx(X, x, h - hg - 1, 1, 1, S[0]); }
  for (let i = 0; i < 26; i++) { const x = 8 + floor(hash(i, 11) * (w - 20)), y = h - 5 - floor(hash(i, 12) * 3); gbPx(X, x - 1, y - 1, 5, 5, GBR[2][1]); gbPx(X, x, y, 3, 3, GBR[2][5]); gbPx(X, x, y, 3, 1, GBR[2][6]); gbPx(X, x, y + 1, 1, 1, GBR[2][0]); gbPx(X, x + 2, y + 1, 1, 1, GBR[2][0]); }
  return c; }
/* light through the broken roof once the grave is quiet */
function gbcShafts() { const w = 472, h = 214, c = mk(w, h), X = c.getContext('2d'), im = X.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = x + y * 0.42 - 60, b = floor(r / 13), k = hash(b, 9), sx = (x - 236) / 236; let a = k > 0.5 ? (k - 0.5) * 2 : 0; a *= (1 - y / h * 0.55) * (1 - sx * sx * 0.6) * (0.55 + 0.45 * (hash(b, 2) > 0.5 ? 1 : 0.4));
      const q = a + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.16, i = (y * w + x) * 4, lv = q > 0.62 ? 3 : q > 0.38 ? 2 : q > 0.16 ? 1 : 0; if (!lv) continue; d[i] = 255; d[i + 1] = [0, 214, 226, 240][lv]; d[i + 2] = [0, 150, 178, 214][lv]; d[i + 3] = [0, 46, 84, 130][lv]; }
  X.putImageData(im, 0, 0); return c; }

/* ---- the figure: built like a tomb, mass by mass, every joint shown. Key light from the upper left; the clapper's ember lights the vault of the ribs from inside ---- */
const GBC_WARM = ['#4a2410', '#8a4a1a', '#d08a3a'];
function gbcGlyphs(X, x0, x1, yf, c0, c1) { for (let x = x0; x < x1; x += 5) { const y = round(yf(x)), k = floor(hash(x, 3) * 7) + 1; gbPx(X, x, y, 1, 5, c0); if (k & 1) gbPx(X, x + 1, y, 2, 1, c0); if (k & 2) gbPx(X, x + 1, y + 2, 2, 1, c0); if (k & 4) gbPx(X, x + 1, y + 4, 2, 1, c0); gbPx(X, x + 1, y + 1, 1, 1, c1); } }
/* moss on the ledges that catch rain and dust */
function gbcMoss(X, S, seed, dens) { const { w, h, mat, id, z } = S; for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (mat[i] !== 0) continue; const up = i - w, top = mat[up] < 0 || (id[up] !== id[i] && z[up] < z[i] - 1); if (!top || fbm(x * 0.09 + seed, y * 0.2) < 1 - dens) continue; gbPx(X, x, y, 1, 1, hash(x, y + seed) < 0.5 ? '#2c5a44' : '#3f7a56'); if (hash(x + 9, y) < 0.4) gbPx(X, x, y + 1, 1, 1, '#1e4034'); } }
function gbcCandle(X, x, y, hh) { const Bn = GBR[2]; gbPx(X, x - 1, y - hh, 4, hh + 1, Bn[1]); gbPx(X, x, y - hh, 2, hh, Bn[5]); gbPx(X, x, y - hh, 1, hh, Bn[7]); gbPx(X, x - 1, y, 4, 1, Bn[4]); gbPx(X, x + 2, y + 1, 1, 2 + (x & 3), Bn[5]); }
const GBC_CANDLES = { torso: [[124, 49, 6], [132, 45, 8], [191, 46, 7], [199, 50, 5]], head: [[36, 25, 6], [45, 18, 8], [66, 18, 7], [75, 26, 5]], cap: [[24, 62, 5], [86, 62, 6]] };
function gbcTorso() {
  const S = gbScene(320, 180), cx = 160, m = (s, u) => cx + s * u, A = (mt, sd, o) => S.add(mt, 0, 0, 320, 180, sd, o), St = GBR[0], Bn = GBR[2];
  const archF = e => (x, y) => { const u = x - cx; return y >= 136 ? abs(u) - 30 - e : max(hypot(u + 22, y - 136) - 52 - e, hypot(u - 22, y - 136) - 52 - e); }, arch = e => gbBB(archF(e), cx - 31 - e, 87 - e, cx + 31 + e, 180);
  A(0, (x, y) => { const u = abs(x - cx), top = 36 + u * 0.16, hw = 128 - max(0, y - 74) * 0.3; return max(top - y, u - hw) * 0.92; }, { bev: 9 });
  [[27, 24], [24, 33], [28, 42]].forEach(([hw, y], i) => A(0, gbBox(cx, y, hw, 5, 2), { bev: 3, zb: 8 + i })); A(3, gbBox(cx, 28.5, 26, 1.3, 0), { bev: 1, zb: 10 }); A(3, gbBox(cx, 37.5, 27, 1.3, 0), { bev: 1, zb: 11 });
  for (const s of [-1, 1]) { A(0, gbBox(m(s, 66), 128, 34, 14, 3), { bev: 3, zb: 4 }); A(0, gbBox(m(s, 62), 160, 32, 16, 3), { bev: 3, zb: 4 }); }
  for (const s of [-1, 1]) A(0, gbCap(m(s, 8), 55, m(s, 106), 64, 8.5, 7), { bev: 4, zb: 12 });
  A(0, gbBox(cx - 53, 87, 38, 19, 3), { bev: 4, zb: 13 }); A(0, gbBox(cx + 51, 89, 35, 20, 3), { bev: 4, zb: 13 });
  A(0, gbBox(cx - 53, 87, 2.5, 13, 0), { bev: 1.5, zb: 17.5 }); A(0, gbBox(cx - 53, 82, 9, 2.5, 0), { bev: 1.5, zb: 17.5, id: S.k });
  A(0, (x, y) => abs(x - cx - 51) / 9 + abs(y - 89) / 13 - 1, { bev: 1.5, zb: 17.5 }); A(0, (x, y) => (abs(x - cx - 51) / 5 + abs(y - 89) / 8 - 1) * 3, { zf: () => 14 });
  for (const [x, y, r] of [[cx - 89, 70, 4], [cx + 84, 107, 5], [cx - 17, 104, 3.5], [cx + 20, 72, 3], [cx - 110, 120, 5], [cx + 118, 96, 4]]) A(0, gbCirc(x, y, r), { zf: () => 9 });
  A(0, (x, y) => max(abs(x - cx) - (11 - max(0, y - 60) * 0.08), 54 - y, y - 104), { bev: 3, zb: 18 });
  /* ribs curve out from the vault and tuck under the flank piers */
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const id = ++S.k, P = [[38, 113 + k * 16], [74, 103 + k * 16], [108, 124 + k * 16]], B = t => [(1 - t) * (1 - t) * P[0][0] + 2 * t * (1 - t) * P[1][0] + t * t * P[2][0], (1 - t) * (1 - t) * P[0][1] + 2 * t * (1 - t) * P[1][1] + t * t * P[2][1]];
      for (let i = 0; i < 8; i++) { const a = B(i / 8), b = B((i + 1) / 8); A(2, gbCap(m(s, a[0]), a[1], m(s, b[0]), b[1], 4.8 - i * 0.16, 4.8 - (i + 1) * 0.16), { bev: 3.5, zb: 14, id }); } }
  for (const s of [-1, 1]) { A(0, gbBox(m(s, 110), 146, 9, 46, 2), { bev: 3, zb: 19 }); A(0, gbBox(m(s, 110), 100, 11, 3, 1), { bev: 2, zb: 21 }); A(3, gbBox(m(s, 110), 132, 10, 1.5, 0), { bev: 1, zb: 21 }); }
  /* the vault of the chest: three arches stepping back into the dark, a yoke for the clapper */
  A(2, arch(13), { bev: 4, zb: 17 }); A(0, arch(8), { bev: 2, zb: 11 }); A(0, arch(4), { bev: 2, zb: 6 }); A(5, arch(0));
  A(3, gbBox(cx, 106, 19, 3.5, 1), { bev: 2, zb: 9 }); for (const s of [-1, 1]) A(3, gbCap(m(s, 19), 106, m(s, 24), 115, 2.5, 2), { bev: 2, zb: 8 });
  const af = archF(0), c = gbShade(S, { k: 0.24, amb: 0.43, ulc: GBC_WARM, ul: (x, y) => 1.7 * exp(-hypot(x - cx, y - 142) / 34), grad: (x, y, mt) => { const d = af(x, y); return -0.15 * gbSm((y - 112) / 66) - 0.1 * gbSm((abs(x - cx) - 100) / 40) + (d < 4 ? -0.22 : d < 8 ? -0.1 : 0) + (mt === 2 ? 0.05 : 0); } }), X = c.getContext('2d');
  /* carved lines, voussoirs, the dead set into him */
  gbcGlyphs(X, cx - 100, cx - 16, x => 52 + (cx - x) * 0.09 + 1, St[1], St[6]); gbcGlyphs(X, cx + 16, cx + 100, x => 52 + (x - cx) * 0.09 + 1, St[1], St[6]);
  for (let a = 0; a < 11; a++) { const an = -PI + a * PI / 10, r0 = 33, r1 = 43, ox = cx + cos(an) * 30 * 0.96, oy = 136 + sin(an) * 47; if (sin(an) > -0.08) continue; line(X, ox + cos(an) * 2, oy + sin(an) * 2, ox + cos(an) * 11, oy + sin(an) * 11, Bn[1]); } for (let y = 140; y < 180; y += 10) { gbPx(X, cx - 43, y, 12, 1, Bn[1]); gbPx(X, cx + 31, y + 4, 12, 1, Bn[1]); }
  for (const s of [-1, 1]) { line(X, m(s, 24), 66, m(s, 34), 76, St[0]); line(X, m(s, 96), 74, m(s, 118), 86, St[1]); line(X, m(s, 118), 86, m(s, 122), 110, St[1]); gbPx(X, m(s, 110) - 8, 116, 16, 1, St[1]); gbPx(X, m(s, 110) - 8, 150, 16, 1, St[1]); gbPx(X, m(s, 110) - 8, 166, 16, 1, St[1]); }
  /* a coffin end and a row of skulls bedded in the belly */
  { const bx = cx + 64, by = 160; for (const [dx, w2] of [[0, 8], [1, 12], [2, 14], [3, 14], [4, 12], [5, 10], [6, 9], [7, 8], [8, 7], [9, 6]]) { gbPx(X, bx - w2 / 2 - 1, by - 8 + dx * 2, w2 + 2, 2, St[0]); gbPx(X, bx - w2 / 2, by - 8 + dx * 2, w2, 2, '#2a1c16'); gbPx(X, bx - w2 / 2, by - 8 + dx * 2, 2, 2, '#4a3222'); } gbPx(X, bx - 1, by - 5, 2, 9, '#6a4a2a'); gbPx(X, bx - 3, by - 2, 6, 2, '#6a4a2a');
    for (let i = 0; i < 4; i++) { const x = cx - 84 + i * 11, y = 156 + (i & 1); gbPx(X, x - 1, y - 1, 7, 7, St[0]); gbPx(X, x, y, 5, 5, Bn[4]); gbPx(X, x, y, 5, 2, Bn[6]); gbPx(X, x + 1, y + 2, 1, 1, Bn[0]); gbPx(X, x + 3, y + 2, 1, 1, Bn[0]); gbPx(X, x + 1, y + 4, 3, 1, Bn[1]); } }
  gbChain(X, cx - 96, 66, cx - 12, 62, 9, true); gbChain(X, cx + 12, 62, cx + 96, 66, 9, true); gbBellPx(X, cx, 60, 2); gbBellPx(X, cx - 52, 73, 1); gbBellPx(X, cx + 56, 73, 1);
  GBC_CANDLES.torso.forEach(([x, y, hh]) => gbcCandle(X, x, y, hh)); gbcMoss(X, S, 1, 0.42);
  /* the light that spills between the ribs from inside, as its own layer so that it can pulse */
  const gl = mk(320, 180), G = gl.getContext('2d'), im = G.createImageData(320, 180), d = im.data;
  for (let y = 90; y < 180; y++) for (let x = 60; x < 260; x++) { const i = y * 320 + x, mt = S.mat[i]; if (mt < 0 || mt === 5) continue; const dd = af(x, y), below = S.mat[i + 320]; let v = 0; if (mt === 2 && S.id[i + 320] !== S.id[i] && dd > 13) v = 1.3 * exp(-dd / 46); else if (mt === 0 && dd > 13 && S.z[i] < 9) v = exp(-dd / 30); else if (dd <= 8) v = 0.9 - dd * 0.05; else continue;
      v += (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.22; const lv = v > 0.75 ? 3 : v > 0.48 ? 2 : v > 0.24 ? 1 : 0; if (!lv) continue; const j = i * 4; d[j] = 255; d[j + 1] = [0, 120, 160, 210][lv]; d[j + 2] = [0, 40, 70, 130][lv]; d[j + 3] = [0, 70, 120, 170][lv]; }
  G.putImageData(im, 0, 0); return { img: c, glow: gl };
}
/* a mausoleum grown out of each shoulder: the arm hangs from under it */
function gbcCap(s) { const S = gbScene(112, 104), px = 56, A = (mt, sd, o) => S.add(mt, 0, 0, 112, 104, sd, o), St = GBR[0];
  A(0, gbCirc(px, 74, 31), { zf: (x, y, d) => 3 + sqrt(max(0, 1 - (hypot(x - px, y - 74) / 33) ** 2)) * 11 });
  A(0, gbBox(px - s * 16, 84, 12, 9, 3), { bev: 3, zb: 12 }); A(0, gbBox(px + s * 14, 90, 10, 8, 3), { bev: 3, zb: 11 });
  for (const t of [-1, 1]) { A(0, gbBox(px + t * 37, 60, 7, 9, 1), { bev: 2, zb: 14 }); A(0, gbBox(px + t * 34, 46, 5, 12, 1), { bev: 2, zb: 15 }); A(0, (x, y) => max(abs(x - px - t * 34) - 5, 30 - y + abs(x - px - t * 34) * 0.9, y - 36), { bev: 1.5, zb: 15, id: S.k }); }
  A(0, gbBox(px, 46, 29, 17, 1), { bev: 3, zb: 17 }); A(0, gbBox(px, 64, 36, 3.2, 1), { bev: 2, zb: 20 }); A(0, gbBox(px, 68, 40, 2, 1), { bev: 1.5, zb: 19 });
  A(1, (x, y) => max((7 + abs(x - px) * 0.66 - y) * 0.83, y - 31, abs(x - px) - 35), { zf: (x, y) => 21 + ((y + abs(x - px) * 0.3) % 4 < 1.3 ? 0 : 1.6) });
  A(0, gbBox(px, 6, 4.5, 6, 1), { bev: 2, zb: 23 }); A(0, (x, y) => max((abs(x - px) * 1.1 - (y + 5)) * 0.7, y - 1, -y), { bev: 1, zb: 23, id: S.k });
  const c = gbShade(S, { k: 0.24, amb: 0.43, ul: (x, y) => 0.5 * max(0, (y - 70) / 30), ulc: GBC_WARM, grad: (x, y) => -0.1 * gbSm((y - 78) / 26) }), X = c.getContext('2d');
  /* lit windows, the little bell, courses of stone */
  const win = (x, y, w, h) => { gbPx(X, x - w / 2 - 1, y - 1, w + 2, h + 1, St[0]); gbPx(X, x - w / 2, y - 2, w, 1, St[0]); gbPx(X, x - w / 2, y, w, h, '#8a3c0c'); gbPx(X, x - w / 2 + 1, y + 1, w - 2, h - 1, '#e8902a'); gbPx(X, x - 1, y + 3, 2, h - 3, '#ffd88a'); gbPx(X, x - w / 2, y + round(h * 0.45), w, 1, St[0]); if (w > 5) gbPx(X, x, y, 1, h, St[0]); };
  win(px, 38, 8, 22); win(px - 17, 41, 5, 14); win(px + 17, 41, 5, 14); gbPx(X, px - 4, 20, 8, 8, St[0]); gbPx(X, px - 3, 21, 6, 6, '#e8902a'); gbPx(X, px - 1, 22, 2, 4, '#ffd88a'); gbPx(X, px - 3, 24, 6, 1, St[0]); gbPx(X, px, 21, 1, 6, St[0]);
  gbPx(X, px - 2, 3, 4, 5, St[0]); gbBellPx(X, px, 3, 1); for (let y = 35; y < 62; y += 7) for (let x = px - 28 + ((y / 7) & 1) * 5; x < px + 28; x += 11) if (abs(x - px) > 7 && abs(abs(x - px) - 17) > 4) gbPx(X, x, y, 1, 4, St[1]);
  line(X, px - 22, 62, px - 30, 80, St[1]); line(X, px + 8, 70, px + 2, 86, St[1]); line(X, px - 30, 80, px - 20, 92, St[1]); GBC_CANDLES.cap.forEach(([x, y, hh]) => gbcCandle(X, x, y, hh)); gbcMoss(X, S, 4 + s, 0.4);
  return c; }
/* the tomb of his chest comes apart: cracks cut into the stone from the arch outward, then pieces gone from the piers */
function gbcTorsoW(img, lv) { const D = '#05060e', L = '#6f7ea0'; return gbWreck(img, X => { const ang = lv > 1 ? [-2.75, -2.3, -1.95, -1.3, -0.95, -0.5, 3.45, -0.12] : [-2.3, -1.3, -0.5, 3.45];
    ang.forEach((a, i) => { const r0 = 46, r1 = r0 + (lv > 1 ? 44 : 30) + (i % 3) * 9, a1 = a + (hash(i, 61) - 0.5) * 0.5; gbwCrack(X, 160 + cos(a) * r0, 136 + sin(a) * r0 * 1.1, 160 + cos(a1) * r1, 136 + sin(a1) * r1 * 1.1, 20 + i, D, L); });
    gbwCrack(X, 70, 70, 86, 96, 31, D, L); gbwCrack(X, 250, 72, 236, 100, 32, D, L, 0);
    if (lv > 1) { gbwCrack(X, 44, 96, 62, 138, 33, D, L); gbwCrack(X, 282, 100, 262, 150, 34, D, L); gbwBite(X, 34, 118, 8, 10, 35, D); gbwBite(X, 290, 140, 9, 12, 36, D); gbwBite(X, 104, 44, 7, 5, 37, D); gbwHole(X, 222, 122, 6, 5, 38, D, L);
      for (const [x, y] of [[118, 112], [121, 116], [203, 108], [199, 113], [140, 92], [182, 90]]) { gbPx(X, x, y, 2, 2, '#a8300c'); gbPx(X, x, y, 1, 1, '#ff9a3a'); } } }); }
const GBC_HW = y => y < 18 ? 14 : y < 30 ? 16 + 8 * sqrt(max(0, 1 - ((30 - y) / 12) ** 2)) : y < 74 ? 24 + 7 * (y - 30) / 44 : 31 + 15 * ((min(y, 92) - 74) / 18) ** 1.6;
function gbcHead() {
  const S = gbScene(110, 112), cx = 55, hw = GBC_HW, A = (mt, sd, o) => S.add(mt, 0, 0, 110, 112, sd, o), cyl = (x, y) => sqrt(max(0, 1 - ((x - cx) / (hw(y) + 0.5)) ** 2)) * 15 + (y > 74 ? (y - 74) * 0.14 : 0) + (abs(y - 31) < 1.6 ? 1.3 : 0) + (y > 88 ? 1.5 : 0);
  const rot = (ex, ey, rx, ry, an) => { const ca = cos(an), sa = sin(an); return gbBB((x, y) => { const u = (x - ex) * ca + (y - ey) * sa, v = -(x - ex) * sa + (y - ey) * ca; return (hypot(u / rx, v / ry) - 1) * min(rx, ry); }, ex - rx - 2, ey - rx - 2, ex + rx + 2, ey + rx + 2); };
  A(3, gbBB((x, y) => abs(hypot(x - cx, y - 9) - 6) - 2.3, cx - 9, 0, cx + 9, 18), { bev: 2, zb: 8 });
  /* the mouth of the bell seen from below: rim, then darkness */
  A(1, (x, y) => max(((x - cx) / 46) ** 2 + ((y - 93) / 9) ** 2 - 1, 92 - y) * 8, { zf: (x, y) => 6 - (y - 92) * 0.8 });
  A(1, (x, y) => max((abs(x - cx) - hw(y)) * 0.95, 14 - y, y - 96), { zf: cyl });
  A(5, (x, y) => max(((x - cx) / 41) ** 2 + ((y - 95) / 6) ** 2 - 1, 94.5 - y) * 6);
  for (const s of [-1, 1]) A(3, gbBox(cx + s * 21, 21, 4, 4, 1.5), { bev: 2, zb: 17 });
  /* the face worked into the bronze: brow, sockets sunk deep, nose, cheeks, the swell above the teeth */
  for (const s of [-1, 1]) { A(1, rot(cx + s * 15, 60, 12.5, 9, s * 0.3), { zf: (x, y, d) => cyl(x, y) - min(d, 5) * 1.5 }); A(5, rot(cx + s * 15, 61, 8.6, 5.4, s * 0.3));
    A(1, gbCap(cx + s * 31, 46, cx + s * 5, 53, 3.8, 3.2), { bev: 3.5, zb: 17 }); A(1, gbCap(cx + s * 32, 67, cx + s * 18, 79, 3.3, 2.4), { bev: 3, zb: 15.5 }); A(1, gbCirc(cx + s * 28, 40, 3.5), { zf: (x, y, d) => cyl(x, y) - min(d, 3) }); }
  A(1, gbCirc(cx, 54, 4.4), { bev: 3.5, zb: 17 }); A(1, gbEll(cx, 73, 7, 7.5), { zf: (x, y, d) => cyl(x, y) - min(d, 3) * 1.3 }); A(5, gbCap(cx, 68, cx - 3, 76, 1.2, 2)); A(5, gbCap(cx, 68, cx + 3, 76, 1.2, 2));
  A(1, gbEll(cx, 86, 23, 6), { zf: (x, y, d) => cyl(x, y) + min(d, 3) * 0.8 }); A(1, gbCirc(cx - 24, 36, 3.6), { zf: (x, y, d) => cyl(x, y) - min(d, 2.5) }); A(1, gbCirc(cx + 33, 82, 3), { zf: (x, y, d) => cyl(x, y) - min(d, 2.5) });
  for (const s of [-1, 1]) A(3, gbCirc(cx + s * 41, 88, 5.2), { zf: (x, y, d) => 19 + min(d, 3) });
  const c = gbShade(S, { k: 0.4, amb: 0.4, tf: 0.16, ul: (x, y) => y > 76 ? 1.1 : 0.15, ulc: GBC_WARM }), X = c.getContext('2d'), B = GBR[1], Bn = GBR[2], I = GBR[3], ins = (x, y) => S.mat[y * 110 + x] === 1 && abs(x - cx) < hw(y) - 1.5;
  for (const y of [28, 33, 77]) for (let x = 0; x < 110; x++) if (ins(x, y)) gbPx(X, x, y, 1, 1, x - cx < -hw(y) * 0.2 ? B[3] : B[1]);
  for (let x = cx - 34; x < cx + 34; x += 5) if (abs(x - cx + 1) > 22) { const k = floor(hash(x, 4) * 7) + 1; gbPx(X, x, 80, 1, 5, B[1]); if (k & 1) gbPx(X, x + 1, 80, 2, 1, B[1]); if (k & 2) gbPx(X, x + 1, 82, 2, 1, B[1]); if (k & 4) gbPx(X, x + 1, 84, 2, 1, B[1]); gbPx(X, x + 1, 81, 1, 1, B[6]); }
  /* verdigris runs down from every ledge; more of it on the side away from the light */
  for (let x = 14; x < 100; x++) { const k = hash(x, 21); if (k > (x > cx ? 0.5 : 0.24)) continue; const y0 = [33, 34, 55, 78][floor(hash(x, 5) * 4)], L = 5 + floor(hash(x, 8) * 16); for (let y = y0; y < y0 + L; y++) if (ins(x, y) && S.id[y * 110 + x] === S.id[34 * 110 + cx]) gbPx(X, x, y, 1, 1, y - y0 > L * 0.55 ? '#1c4442' : x > cx + 6 ? '#245a54' : '#3a8270'); }
  const ck = [[69, 15], [71, 23], [68, 30], [72, 37], [70, 44], [74, 50], [72, 55]]; for (let i = 1; i < ck.length; i++) { line(X, ck[i - 1][0], ck[i - 1][1], ck[i][0], ck[i][1], '#020206', i < 4 ? 2 : 1); line(X, ck[i - 1][0] - 1, ck[i - 1][1], ck[i][0] - 1, ck[i][1], B[6]); } line(X, 71, 23, 78, 28, '#020206'); line(X, 72, 37, 66, 41, '#020206'); line(X, 68, 30, 63, 27, '#020206');
  for (const s of [-1, 1]) { gbPx(X, cx + s * 41 - 1, 87, 2, 2, I[6]); gbPx(X, cx + s * 21 - 1, 20, 2, 2, I[6]); }
  GBC_CANDLES.head.forEach(([x, y, hh], i) => { gbcCandle(X, x, y, hh); gbPx(X, x - 1, y + 1, 1, 4 + i * 2, Bn[5]); });
  /* upper teeth, each its own, one lost */
  let tx = cx - 31, i = 0; while (tx < cx + 28) { const w = 4 + floor(hash(i, 31) * 3), far = abs(tx + w / 2 - cx), hh = round(4 + hash(i, 32) * 4 + (far > 16 && far < 26 ? 4 : 0) - far * 0.06); if (i !== 6) { gbPx(X, tx, 95, w + 1, hh + 1, Bn[0]); gbPx(X, tx, 95, w, hh, Bn[4]); gbPx(X, tx, 95, max(1, w - 2), hh - 1, Bn[6]); gbPx(X, tx, 95, 1, hh - 2, Bn[7]); if (hash(i, 33) < 0.3) gbPx(X, tx + w - 2, 95 + hh - 2, 2, 2, Bn[0]); } tx += w + 1; i++; }
  return c;
}
const GBC_CRACK = [[69, 15], [71, 23], [68, 30], [72, 37], [70, 44], [74, 50]];
function gbcJaw() { const S = gbScene(100, 62), A = (mt, sd, o) => S.add(mt, 0, 0, 100, 62, sd, o), Bn = GBR[2];
  for (const s of [-1, 1]) A(2, gbCap(50 + s * 41, 4, 50 + s * 35, 38, 5.5, 7.5), { bev: 3.5, zb: 3 });
  A(2, (x, y) => { const hw = 41 - max(0, y - 34) * 0.95, dx = abs(x - 50) - hw + 6, dy = max(28 - y, y - 54) + 6; return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - 6; }, { bev: 5, zb: 6 });
  A(2, gbBox(50, 53, 10, 6, 3), { bev: 3, zb: 9 }); A(1, gbBox(50, 42, 3.2, 11, 1), { bev: 2, zb: 11 }); for (const s of [-1, 1]) A(1, gbBox(50 + s * 30, 40, 2.2, 8, 1), { bev: 1.5, zb: 10 });
  const c = gbShade(S, { k: 0.26, amb: 0.36, ul: (x, y) => y < 36 ? 1 : 0.3, ulc: GBC_WARM, grad: (x, y) => -0.08 * gbSm((y - 30) / 24) }), X = c.getContext('2d');
  let tx = 14, i = 0; while (tx < 84) { const w = 4 + floor(hash(i, 41) * 3), far = abs(tx + w / 2 - 50), hh = round(5 + hash(i, 42) * 4 + (far > 18 && far < 28 ? 4 : 0)); if (i !== 3 && i !== 9) { gbPx(X, tx - 1, 29 - hh - 1, w + 2, hh + 2, Bn[0]); gbPx(X, tx, 29 - hh, w, hh, Bn[4]); gbPx(X, tx, 29 - hh + 1, max(1, w - 2), hh - 1, Bn[6]); gbPx(X, tx, 29 - hh + 1, 1, hh - 2, Bn[7]); if (hash(i, 43) < 0.3) gbPx(X, tx + w - 2, 29 - hh, 2, 2, Bn[0]); } tx += w + 1; i++; }
  gbPx(X, 12, 30, 76, 1, Bn[1]); line(X, 24, 36, 31, 46, Bn[1]); line(X, 76, 36, 69, 46, Bn[1]); gbPx(X, 49, 34, 2, 2, GBR[1][7]); gbPx(X, 49, 48, 2, 2, GBR[1][7]); return c; }
/* the clapper's ball with the ember of his heart inside; its shaft is drawn live so nothing is turned as a picture */
function gbcCore() { const S = gbScene(28, 28), A = (mt, sd, o) => S.add(mt, 0, 0, 28, 28, sd, o);
  A(3, gbCirc(14, 14, 10.5), { zf: (x, y, d) => sqrt(max(0, 1 - (hypot(x - 14, y - 14) / 11.5) ** 2)) * 9 + min(d, 2) }); A(1, (x, y) => max(abs(y - 14) - 1.6, hypot(x - 14, y - 14) - 11.6), { bev: 1.5, zb: 9 });
  return gbShade(S, { k: 0.32, amb: 0.46, tf: 0.2, ramps: [GBR[0], GBR[1], GBR[2], ['#06060a', '#14141e', '#262838', '#3c4056', '#5a607a', '#8088a0', '#b0b8cc'], GBR[4], GBR[5]] }); }

/* Gravvakten coming apart: the bell cracks and loses a piece of its dome, the tombs on his shoulders lose roof and wall */
function gbcHeadW(img, lv) { const D = '#1c0e04', L = '#ffe6a0'; return gbWreck(img, X => {
    gbwCrack(X, 44, 10, 36, 44, 3, D, L); gbwBite(X, 13, 88, 5, 4, 4, D); gbPx(X, 34, 96, 4, 8, '#05060e'); gbwCrack(X, 86, 52, 96, 78, 5, D, L, 0);
    if (lv > 1) { gbwBite(X, 84, 24, 9, 10, 6, D); gbwCrack(X, 24, 50, 46, 84, 7, D, L); gbwCrack(X, 58, 12, 66, 40, 8, D, L); gbPx(X, 52, 96, 4, 8, '#05060e'); gbPx(X, 76, 96, 5, 8, '#05060e'); gbwBite(X, 98, 90, 6, 5, 9, D);
      for (let i = 0; i < 5; i++) gbPx(X, 72 + i * 3, 34 + (i * 7) % 5, 2, 2, '#ff9a3a'); } }); }
function gbcCapW(img, lv, s) { const D = '#05060e', L = '#8fa0d0', m = x => s < 0 ? x : 112 - x; return gbWreck(img, X => {
    gbwBlob(X, m(40), 22, 7, 4, 11, '#1c0e04'); gbwBlob(X, m(41), 23, 5, 3, 12, D); gbwCrack(X, m(30), 36, m(36), 60, 13, D, L, 0); gbPx(X, m(73) - 2, 42, 5, 12, D); gbPx(X, m(73) - 1, 50, 2, 3, '#a8480e');
    if (lv > 1) { gbwBite(X, m(84), 24, 10, 8, 14, '#1c0e04'); gbwCrack(X, m(64), 34, m(58), 66, 15, D, L); gbPx(X, m(39) - 2, 42, 5, 12, D); gbwBite(X, m(30), 92, 9, 8, 16, D); gbwCrack(X, m(50), 72, m(66), 96, 17, D, L); gbwBite(X, m(22), 40, 5, 6, 18, D); } }); }

/* ================= the shared machinery: one giant at a time =================
   A giant is one hidden entity that carries the health bar (GB.S, also bossRef) plus a few weak-point entities that sit in
   ens only while they can be hit. Hits on a weak point go through the game's own damage() for the feel, then the amount
   is moved onto the giant, capped per hit and held at each phase line so that no phase can be skipped. */
const GBDEF = {}, GBD3 = { blow: 0.45, hold: 1.5 };
function gbKey() { try { if (!T) return ''; const k = (T.boss && T.boss.key) || T.key; if (k) return k; return T.zones && T.zones.some(z => z.boss) && act === ACTS.length - 1 ? 'crypt' : ''; } catch (x) { return ''; } }
function gbZone() { const z = T && T.zones && T.zones[zoneI]; return z && z.boss && GBDEF[gbKey()] ? z : null; }
function gbReset() { try { if (GB.fore1 && fore === GB.fore1) fore = GB.fore0; } catch (x) { } GB.fore0 = GB.fore1 = null; try { if (GB.on && typeof BLD !== 'undefined' && GB.bld) delete BLD.boss; } catch (x) { } GB.on = false; GB.stage = 'off'; GB.def = null; GB.S = null; GB.parts = []; GB.pn = {}; GB.c = null; GB.t = 0; GB.bld = 0; GB.fin = 0; }
function gbMkEnt(name, w, h, mult) { return { type: 'boss', giant: 1, part: true, gname: name, x: GB.zx, y: GY, vx: 0, vy: 0, face: 1, st: 'spawn', t: -1e9, hp: 1e9, max: 1e9, w, h, flash: 0, cd: 9, ph: 0, atk: '', slot: 1, sp: 9, inv: 0, phase: 3, upT: 0, flee: 0, rt: 9, mult, open: false, px: GB.zx, py: GY }; }
/* the zone has locked: start painting the boss in small steps and dress the arena */
function gbBegin() { const z = gbZone(); if (!z || GB.on) return; gbReset(); const D = GBDEF[gbKey()]; GB.on = true; GB.def = D; GB.key = gbKey(); GB.stage = 'pre'; GB.t = 0; GB.zx = z.x; GB.lastT = time;
  if (!D.spr) { D.spr = {}; D.bi = 0; }
  const a = z.x - 236, b = z.x + 236; plats = plats.filter(p => p.x + p.w < a || p.x > b).concat((D.plats || []).map(p => ({ x: z.x + p[0], y: GY - p[1], w: p[2], gb: 1, noch: 1 }))); traps = traps.filter(t => t.x < a || t.x > b); rocks = []; rockT = 99;
  try { T = Object.assign({}, T, { lights: T.lights.filter(l => l[0] < a - 40 || l[0] > b + 40) }); } catch (x) { gbErr(x); }
  try { const off = clamp(z.x - W / 2, 0, L - W) * 1.6 + 60, fw = fore.width, c = mk(fw, fore.height), X = c.getContext('2d'); X.drawImage(fore, 0, 0); for (let sx = 20; sx < W - 20; sx++) X.clearRect(((floor(sx + off) % fw) + fw) % fw, 0, 1, GY + 6 + VY); GB.fore0 = fore; GB.fore1 = c; fore = c; } catch (x) { gbErr(x); }
  if (!BLD.boss) { BLD.boss = D.dust || ['#6f7ea0', '#c6d0e2', '#222b4c']; GB.bld = 1; } }
function gbBakeStep() { const D = GB.def; if (!D || D.bi >= D.bake.length) return true; const t0 = Date.now(); do { D.bake[D.bi++](D.spr); } while (D.bi < D.bake.length && Date.now() - t0 < 3); return D.bi >= D.bake.length; }
function gbStart() { const D = GB.def, hp = D.hp * (twoP ? 1.5 : 1), S = gbMkEnt('self', 20, 40, 0); S.hp = S.max = hp; S.phase = 1; GB.S = S; GB.parts = []; GB.pn = {}; ens.push(S); bossRef = S; bossLag = 1; GB.stage = 'intro'; GB.t = 0; cineT = D.introT + 0.2; rockT = 99;
  for (const p of props) if (!p.dead && p.x > GB.zx - 236 && p.x < GB.zx + 236) { try { hitProp(p, 99, p.x < GB.zx ? -1 : 1, true); } catch (x) { } }
  D.init(); }
function gbPart(name, w, h, mult) { const e = gbMkEnt(name, w, h, mult); GB.parts.push(e); GB.pn[name] = e; ens.push(e); return e; }
function gbPin() { const S = GB.S; if (!S) return; S.st = 'spawn'; S.t = -1e9; S.vx = S.vy = 0; S.inv = 0; if (!isFinite(S.hp)) S.hp = S.max; if (ens.indexOf(S) < 0 && GB.stage !== 'done') ens.push(S);
  /* every entity of the giant stays on the ground line or above it and inside the arena, open or not */
  const lo = (lock ? lock[0] : GB.zx - 236) + 6, hi = (lock ? lock[1] : GB.zx + 236) - 6; S.x = clamp(S.x, lo, hi); S.y = min(GY, S.y);
  for (const p of GB.parts) { const op = p.open && GB.stage === 'fight'; p.st = op ? 'gopen' : 'spawn'; p.t = op ? max(0, p.t) : -1e9; p.x = clamp(p.px, lo, hi); p.y = min(GY, p.py); p.vx = p.vy = 0; p.hp = p.max = 1e9; p.inv = 0; p.dead = false; p.elite = null; p.blink = 0; if (ens.indexOf(p) < 0 && GB.stage !== 'done') ens.push(p); } }
/* damage to a hero from the boss: never through a roll, a death or the grace after a hit; reports whether it landed */
function gbHurt(h, d, dir, why) { if (!h || h.st === 'dead' || h.inv > 0 || GB.stage !== 'fight') return false; const hp0 = h.hp, p = H0; H0 = h; try { hurtHero(d, dir || 1); } catch (x) { gbErr(x); } H0 = p && p.st !== 'dead' ? p : H0; if (GB.onHit) GB.onHit(h, why, hp0 - h.hp); return true; }
function gbPhaseLine() { const S = GB.S; return S.phase === 1 ? S.max * 0.66 : S.phase === 2 ? S.max * 0.33 : 0; }
function gbFinish() { GB.stage = 'done'; GB.fin = 1; const S = GB.S; S.dead = true; ens = []; shots = shots.filter(s => s.mine); hazards = []; lock = null; zoneI++; cineT = min(cineT, 0.2);
  for (const x of heroes) if (x.st === 'dead' && alive().length) { x.x = alive()[0].x; x.y = GY; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2; star(x.x, GY - 20, 60); }
  try { dmgNum(GB.zx, GY - 90, '+' + XPV.boss + ' XP', '#c8963c'); gainXp(XPV.boss); } catch (x) { gbErr(x); }
  if (act >= ACTS.length - 1) { clearTimeout(endTm); endTm = setTimeout(ending, 900); } else if (typeof bossDone === 'function') { flash = min(flash, 0.05); shake = min(shake, 2); try { bossDone(); } catch (x) { gbErr(x); gateOpen = true; } } else { const open = () => { if (gateOpen) return; gateOpen = true; banner('VÄGEN ÄR FRI', 'GÅ VIDARE ÖSTERUT'); }; if (T.boss && T.boss.after) say(T.boss.after, open); else open(); } }
function gbDie() { if (GB.stage !== 'fight') return; GB.stage = 'death'; GB.t = 0; const S = GB.S; S.hp = 0; for (const p of GB.parts) p.open = false;
  for (const o of ens) if (!o.giant && !o.dead) { o.dead = true; o.t = 0; star(o.x, o.y - 14, 40); } shots = shots.filter(s => s.mine); hazards = []; fires = [];
  for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 9); hs = max(hs, 0.22); slow = max(slow, 1); flash = max(flash, 0.22); try { if (typeof camPunch === 'function') camPunch(S.x, min(GY - 30, S.y - 30), 2); } catch (x) { } shake = max(shake, 14); sfx.boom(); sfx.roar(); sfx.thunder(); if (GB.def.die) GB.def.die(); }
function gbUpdate(dt) { if (!GB.on) return; const D = GB.def; rockT = 99;
  if (GB.stage === 'pre') { if (!lock) gbReset(); return; }
  if (GB.stage === 'done') return; const S = GB.S; if (!S) return; if (GB.hitT > 0) GB.hitT -= dt;
  if (GB.stage === 'intro') { if (D.bi < D.bake.length) return; GB.t += dt; cineT = max(cineT, min(1.2, D.introT - GB.t + 0.2)); for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 0.2); D.intro(GB.t, dt); if (GB.t >= D.introT) { GB.stage = 'fight'; GB.t = 0; /* nothing is begun while the name card still hangs over his face */ if (GB.c && GB.c.gap < 2.4) GB.c.gap = 2.4; } }
  else if (GB.stage === 'fight') { GB.t += dt; const p0 = S.phase; if (S.hp <= 0) gbDie(); else D.upd(dt); if (S.phase > p0) { try { if (typeof camPunch === 'function') camPunch(GB.zx, GY - 70, 1); } catch (x) { } } }
  else if (GB.stage === 'death') { GB.t += dt; cineT = max(cineT, 0.4); for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 1); if (GB.t > 0.9 && !S.dead) { S.dead = true; $('boss').classList.add('hide'); } const B0 = GBD3.blow, B1 = B0 + GBD3.hold; if (GB.t < B1) { /* the blow has landed: nothing falls yet, nothing sounds; he stands as he was struck and the light goes out of him */ if (GB.t >= B0) { shake = 0; if (typeof kickY === 'number') kickY = 0; } if (D.hush) D.hush(clamp((GB.t - B0) / GBD3.hold, 0, 1), dt); } else D.death(GB.t - B1, dt); if (GB.t >= D.deathT + B1) gbFinish(); }
  /* no white-outs and no colour fringing while a giant is on screen, whoever asked for them */
  if (flash > 0.3) flash = 0.3; if (typeof chromaT === "number" && chromaT > 0.04) chromaT = 0.04;
  ens = ens.filter(e => e.giant || !(e.dead && e.t > 2.5)); gbPin(); }

/* ---------- hooks: all wrap what is there, including the monster team's wrappers ---------- */
if (typeof say === 'function') { const s0 = say; say = function (lines, done) { try { if (!GB.on && state === 'play' && lock && gbZone() && lines && lines.length && !ens.length) { gbBegin(); if (GB.on && GB.def.talk) lines = GB.def.talk; } } catch (x) { gbErr(x); } return s0.call(this, lines, done); }; }
if (typeof spawnWave === 'function') { const w0 = spawnWave; spawnWave = function () { try { if (gbZone() && lock) { if (!GB.on) gbBegin(); if (GB.on && GB.stage === 'pre') { gbStart(); return; } if (GB.on) return; } } catch (x) { gbErr(x); gbReset(); } return w0.apply(this, arguments); }; }
if (typeof damage === 'function') { const d0 = damage; damage = function (e, d, dir, heavy) { if (!e || !e.giant) return d0.apply(this, arguments);
    try { const S = GB.S; if (!GB.on || GB.stage !== 'fight' || !S || e === S || !e.open || S.hp <= 0) return; const cap = S.max * 0.07; let dd = min(+d * (e.mult || 1), cap); if (!(dd > 0)) return;
      e.hp = e.max = 1e9; e.inv = 0; e.dead = false; e.st = 'gopen'; d0.call(this, e, dd, dir, heavy); const dealt = clamp(1e9 - e.hp, 0, cap); e.hp = 1e9; e.st = 'gopen'; e.vx = e.vy = 0; e.x = e.px; e.y = e.py; e.dead = false;
      if (dealt > 0) { S.hp = max(gbPhaseLine() - 0.01, S.hp - dealt); if (S.hp < 0.02) S.hp = 0; S.flash = 0.12; GB.hitT = 0.25; { const W = GB.c.wd || (GB.c.wd = {}); W[e.gname] = (W[e.gname] || 0) + 1; } if (GB.def.hit) GB.def.hit(e, dealt, dir, heavy); } } catch (x) { gbErr(x); } }; }
if (typeof drawEnemy === 'function') { const e0 = drawEnemy; drawEnemy = function (e, raw) { if (e && e.giant) return; return e0.apply(this, arguments); }; }
if (typeof update === 'function') { const u0 = update; update = function (dt) { try { gbPreBake(); if (GB.on) { rockT = 99; gbPin(); } } catch (x) { gbErr(x); } const r = u0.apply(this, arguments); try { gbUpdate(dt); } catch (x) { gbErr(x); if (GB.err > 40) gbPanic(); } return r; }; }
/* if the boss keeps failing, end the fight cleanly rather than trap the player */
function gbPanic() { try { if (GB.on && GB.S && GB.stage !== 'done') { GB.stage = 'death'; gbFinish(); } } catch (x) { } }
/* platforms: x is the centre. The level hides the list while it renders (WPL) and draws its ledges under the boss, so each boss draws the ones it owns */
function gbPL() { return (typeof WPL !== 'undefined' && WPL) || plats; }
function gbPlatDraw(cx) { const D = GB.def, sp = D.spr; for (const p of gbPL()) { if (!p.gb) continue; const x0 = round(p.x - p.w / 2 - cx), y = round(p.y); if (D.plat) { D.plat(p, x0, y, cx); continue; }
    const k = 'pl' + p.w; if (!(k in sp)) { let s = null; try { s = typeof bPlat === 'function' ? bPlat(p, WS) : null; } catch (e) { } sp[k] = s; }
    for (const sx of [x0 + 3, x0 + p.w - 4]) for (let yy = (y % 4) - 4; yy < y; yy += 4) { g.fillStyle = '#05060c'; g.fillRect(sx - 1, yy, 3, 4); g.fillStyle = (yy >> 2) & 1 ? '#8a93b0' : '#4a5270'; g.fillRect(sx, yy + 1, 1, 2); }
    if (sp[k]) g.drawImage(sp[k], x0 - 1, y); else { g.fillStyle = '#05060c'; g.fillRect(x0 - 1, y - 1, p.w + 2, 8); g.fillStyle = '#6f7ea0'; g.fillRect(x0, y, p.w, 2); g.fillStyle = '#2c3450'; g.fillRect(x0, y + 2, p.w, 4); } } }
function gbDraw(fn, cx) { if (!GB.on || !GB.def) return; const D = GB.def; g.save(); const sm = g.imageSmoothingEnabled; try { g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; D[fn](cx); if (fn === 'back') gbPlatDraw(cx); } catch (x) { gbErr(x); } g.restore(); g.imageSmoothingEnabled = sm; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
if (typeof drawBackFx === 'function') { const b0 = drawBackFx; drawBackFx = function (cx) { const r = b0.apply(this, arguments); try { if (GB.on) { GB.rt += clamp(time - GB.lastT, 0, 0.05); GB.lastT = time; if (gbBakeStep()) gbDraw('back', cx); } } catch (x) { gbErr(x); } return r; }; }
if (typeof drawFrontFx === 'function') { const f0 = drawFrontFx; drawFrontFx = function (cx) { const r = f0.apply(this, arguments); try { if (GB.on && GB.def && GB.def.bi >= GB.def.bake.length) { gbDraw('front', cx); gbBarrier(cx); gbBroken(cx); } } catch (x) { gbErr(x); } return r; }; }
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) { try { gbReset(); } catch (x) { gbErr(x); } return a0.apply(this, arguments); }; }
/* light sources for the game's darkness pass, replaced every frame */
function gbLights(list) { ACC = ACC.filter(a => !a.gb); for (const p of plats) if (p.gb) list.push([p.x, p.y + 4, 46, 0.85]); for (const a of list) { a.gb = 1; ACC.push(a); } }
function gbWeak(X, Y, w, h) { const t = GB.rt, f = floor(t * 12), q = floor(t * 6) & 1, x0 = round(X - w) - 3 - q, x1 = round(X + w) + 3 + q, y0 = round(Y - h) - 3 - q, y1 = min(GY - 1, round(Y) + 1 + q), L = 7;
  for (const [c, o] of [['#1c0e04', 1], [q ? '#fff6c8' : '#ffd27a', 0]]) { g.fillStyle = c; for (const [cx, sx] of [[x0, 1], [x1, -1]]) for (const [cy, sy] of [[y0, 1], [y1, -1]]) { const ax = sx > 0 ? cx : cx - L + 1, ay = sy > 0 ? cy : cy - L + 1; g.fillRect(ax - o, (sy > 0 ? cy : cy - 1) - o, L + o * 2, 2 + o * 2); g.fillRect((sx > 0 ? cx : cx - 1) - o, ay - o, 2 + o * 2, L + o * 2); } }
  for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i / 3) % 1, x = round(X + (hash(i, 5) - 0.5) * 2 * w + sin(t * 3 + i) * 2), y = round(Y - h * 0.2 - u * (h + 14)), s = u < 0.5 ? 2 : 1; g.fillStyle = '#3a1c04'; g.fillRect(x - 1, y - 1, s + 2, s + 2); g.fillStyle = (f + i) & 1 ? '#fff6c8' : '#ffd27a'; g.fillRect(x, y, s, s); } }

/* ---------- online: the whole fight is GB.c (plain data) plus a few numbers; the helper entities are rebuilt from it every frame ----------
   BOSS.snapshot() -> plain JSON-safe object or null; BOSS.restore(obj) -> true when applied; BOSS.seed(n) fixes the seed of the next fight. */
const BOSS = { v: 1,
  active() { return !!(GB.on && GB.S && GB.c && GB.stage !== 'off'); },
  seed(n) { GB.seed0 = n | 0; },
  snapshot() { try { if (!BOSS.active()) return null; const S = GB.S; return JSON.parse(JSON.stringify({ v: 1, key: GB.key, stage: GB.stage, t: GB.t, hp: S.hp, max: S.max, phase: S.phase, dead: !!S.dead, c: GB.c })); } catch (x) { gbErr(x); return null; } },
  restore(o) { try { if (!o || o.v !== 1) return false; if (!GB.on) gbBegin(); if (!GB.on || GB.key !== o.key) return false; if (GB.stage === 'pre') { if (o.stage === 'pre') return true; gbStart(); try { $('boss').textContent = GB.def.name; $('boss').classList.remove('hide'); } catch (x) { } }
      const S = GB.S; if (!S || GB.stage === 'done') return GB.stage === o.stage; if (o.stage === 'done') { GB.stage = 'death'; S.hp = 0; gbFinish(); return true; }
      if (o.stage === 'death' && GB.stage !== 'death') { GB.stage = 'fight'; gbDie(); }
      GB.stage = o.stage; GB.t = o.t; S.hp = o.hp; S.max = o.max; S.phase = o.phase; S.dead = !!o.dead; GB.c = JSON.parse(JSON.stringify(o.c)); if (GB.def.sync) GB.def.sync(); gbPin(); return true; } catch (x) { gbErr(x); return false; } } };
if (typeof window !== 'undefined') window.BOSS = BOSS;

/* the sprite of a part at its present state of wear: whole, then worn after each third of the fight */
function gbWl(k) { const sp = GB.def.spr, S = GB.S; return sp[k + (GB.stage === 'death' ? 2 : S ? S.phase - 1 : 0)] || sp[k]; }

/* words at a phase change: the story file may supply its own as T.boss.p2 and T.boss.p3 */
function gbLine(n, d) { try { const v = T.boss && T.boss['p' + n]; return typeof v === 'string' && v ? v : d; } catch (x) { return d; } }

/* ---------- the arena panel carried out to the edges of the frame ----------
   The baked scene is the width of the locked arena. Whatever the screen size, its surroundings are grown from it once: the
   outer columns are carried on to both sides as a reflection (walls, roofs and boughs continue without a seam) and the top is
   carried up into the dark in hard dithered steps. Sized from W, H and VY, nothing fixed. */
const gbVY = () => (typeof VY === 'number' ? VY : 0);
function gbExtBake(p) { const ey = gbVY() + 12, ex = max(0, Math.ceil((W - p.width) / 2)) + 16, w = p.width + ex * 2, h = p.height + ey, c = mk(w, h), X = c.getContext('2d'); X.imageSmoothingEnabled = false;
  for (let k = 0; k * p.width < ex; k++) { const n = min(p.width, ex - k * p.width); X.save(); X.translate(ex - k * p.width, ey); X.scale(-1, 1); X.drawImage(p, k & 1 ? p.width - n : 0, 0, n, p.height, k & 1 ? p.width - n - p.width + n : 0, 0, n, p.height); X.restore(); X.save(); X.translate(ex + p.width + k * p.width + n, ey); X.scale(-1, 1); X.drawImage(p, k & 1 ? 0 : p.width - n, 0, n, p.height, 0, 0, n, p.height); X.restore(); }
  X.drawImage(p, ex, ey);
  /* the top row of everything is drawn on upward, then sinks into the dark in four steps */
  X.drawImage(c, 0, ey, w, 1, 0, 0, w, ey); const st = Math.ceil(ey / 4); X.fillStyle = '#020206'; for (let y = 0; y < ey; y++) { const lvl = 3 + (3 - floor(y / st)) * 4, r = (y & 3) * 4; for (let x = 0; x < w; x++) if (BAYER[(x & 3) + r] < lvl) X.fillRect(x, y, 1, 1); }
  /* the sides fall back a step so the arena stays the lit stage */
  for (let y = ey; y < h; y++) { const r = (y & 3) * 4; for (let x = 0; x < ex; x++) { const lvl = 2 + floor((ex - x) / ex * 9); if (BAYER[(x & 3) + r] < lvl) { X.fillRect(x, y, 1, 1); } if (BAYER[((w - 1 - x) & 3) + r] < lvl) X.fillRect(w - 1 - x, y, 1, 1); } }
  X.clearRect(ex, ey, p.width, p.height); return { c, ex, ey }; }
function gbExtDraw(sp, key, X0, off) { const p = sp[key]; if (!p) return; const e = sp[key + 'X'] || (sp[key + 'X'] = gbExtBake(p)); g.drawImage(e.c, X0 - e.ex, (off || 0) - e.ey); }
function gbExtClip(X0) { const ex = max(0, Math.ceil((W - 472) / 2)) + 16; g.beginPath(); g.rect(X0 - ex, -gbVY() - 12, 472 + ex * 2, GY + gbVY() + 12); g.clip(); }

/* how far the picture reaches past the locked arena on each side */
const gbEx = () => max(0, Math.ceil((W - 472) / 2)) + 16;
/* the giant of this act is painted ahead of time, one step every few frames from the moment the act starts, so that walking into his
   room costs nothing and his entrance never waits on the picture */
function gbPreBake() { if (typeof state !== 'undefined' && state !== 'play') return; const D = GBDEF[gbKey()]; if (!D) return; if (!D.spr) { D.spr = {}; D.bi = 0; } if (D.bi >= D.bake.length) return; GB.pbN = (GB.pbN || 0) + 1; if (GB.on || GB.pbN % 6 === 0) { try { D.bake[D.bi++](D.spr); } catch (x) { gbErr(x); } } }
/* the ends of the locked room: a curtain of hanging chain at each, so nobody is held by nothing */
function gbBarrier(cx) { if (!lock || GB.stage === 'done' || GB.stage === 'off') return; let c = GB.barr; const hh = GY + gbVY();
  if (!c || c.height !== hh) { c = GB.barr = mk(22, hh); const X = c.getContext('2d'); for (const [x, y1, ph] of [[4, hh - 2, 0], [11, hh, 3], [17, hh - 5, 1]]) { gbChain(X, x, -2 - ph, x + (ph & 1 ? 1 : -1), y1, 0, true); gbPx(X, x - 3, y1 - 3, 7, 4, GBR[3][0]); gbPx(X, x - 2, y1 - 2, 5, 2, GBR[3][4]); gbPx(X, x - 2, y1 - 2, 2, 1, GBR[3][6]); } }
  const sw = floor(GB.rt * 1.3) & 1; g.drawImage(c, round(lock[0] - cx) - 21 + sw, -gbVY()); g.save(); g.translate(round(lock[1] - cx) + 21 - sw, -gbVY()); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); }

/* the word over a broken giant: held for as long as he is down */
function gbBroken(cx) { const C = GB.c; if (!C || GB.stage !== 'fight' || !(C.stagT > 0.7) || typeof hfText !== 'function' || typeof HF5 === 'undefined') return; if (C.stagT < 1.2 && (floor(GB.rt * 14) & 1)) return; g.save(); try { const m = g.getTransform(); g.translate(-m.e / (m.a || 1), -m.f / (m.d || 1)); g.globalAlpha = 1; hfText(HF5, 'BRUTEN', round(GB.zx - cx), 70, floor(GB.rt * 5) & 1 ? '#ffe08a' : '#fff6c8', 1, 3, 0, 2); } catch (e) { } g.restore(); }

/* ================= GRAVVAKTEN: the fight ================= */
const GBC = { EYE: ['#ffd27a', '#ffa03a', '#ff5a2a'], EYE2: ['#fff6d8', '#ffe08a', '#ffd0a0'], DK: ['#b8480e', '#a8300c', '#8a140a'], DECK: [['slam', 'sweepLo', 'debris', 'slam', 'sweepLo', 'beam'], ['slam', 'sweepLo', 'sweepHi', 'beam', 'debris', 'slam', 'sweepHi', 'sweepLo'], ['slam', 'toll', 'sweepHi', 'beam', 'slam', 'debris', 'sweepLo', 'toll']],
  LOCK: 0.5, GAP: [1.2, 0.9, 0.55], TK: [1, 0.85, 0.7], REST: [1.6, 1.4, 1.15], HY: 86 };
GBDEF.crypt = { name: 'GRAVVAKTEN', sub: 'HAN SOM HÅLLER REPET', hp: 1100, introT: 4.1, deathT: 6.8, talk: null, plats: [[-112, 44, 64], [112, 44, 64]], dust: ['#6f7ea0', '#c6d0e2', '#222b4c'],
  bake: [s => { s.vault = gbcVault(); }, s => { const t = gbcTorso(); s.torso = t.img; s.glow = t.glow; }, s => { s.head = gbcHead(); }, s => { s.jaw = gbcJaw(); s.core = gbcCore(); }, s => { s.capL = gbcCap(-1); }, s => { s.capR = gbcCap(1); }, s => { s.head1 = gbcHeadW(s.head, 1); s.head2 = gbcHeadW(s.head, 2); }, s => { for (const k of ['capL', 'capR']) { s[k + '1'] = gbcCapW(s[k], 1, k === 'capL' ? -1 : 1); s[k + '2'] = gbcCapW(s[k], 2, k === 'capL' ? -1 : 1); } }, s => { s.p32 = gflPal(GCP); },
    s => { s.hands = ghSkins(2); }, s => { s.rubble = gbcRubble(); }, s => { s.torso1 = gbcTorsoW(s.torso, 1); s.torso2 = gbcTorsoW(s.torso, 2); }, s => { s.shafts = gbcShafts(); }],
  init() { const mkH = s => ({ s, x: s * 196, y: GY + 90, tx: s * 196, ty: GY + 90, k: 5, pose: 'open', fl: s < 0, open: false, restT: 0, busy: 0, ctrl: false, floor: false, ca: 0, cv: 0, mvx: 0, jit: 0, lp: 'open', ct: 0, sl: 0, pn: gbPart(s < 0 ? 'handL' : 'handR', 22, 38, 1).gname });
    GB.c = { hands: [mkH(-1), mkH(1)], head: { x: 0, y: 96, vx: 0, vy: 0, tx: 0, ty: 96, jaw: 0, tj: 0, tilt: 0, tv: 0, pn: gbPart('head', 34, 70, 2).gname, down: 0, landed: 0 }, core: { low: 0, restT: 0, ang: 0, av: 0, pn: gbPart('core', 15, 34, 1.6).gname, gone: 0 },
      sway: 0, sv: 0, tsway: 0, dip: 0, dv: 0, rise: 170, eye: 0, eyeK: 0, teye: 0, atk: null, gap: 1.2, deck: [], di: 0, next: '', trans: null, stag: 0, need: GB.S.max * 0.14, stagT: 0, rocks: [], fire: 0, addCd: 6, lastH: 0, reveal: 0, sink: 0, shaft: 0, boomT: 0, tgtI: 0, last: '', decals: [], scorch: [], rings: [], toll: 0, out: null, smoke: 0, dustT: 1, trem: 0, seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.atk = null; C.rocks = []; C.fire = 0; C.trans = null; C.stagT = 0; C.out = null; for (const h of C.hands) { h.ctrl = false; h.restT = 0; h.open = false; } C.core.restT = 0; C.head.down = 0; },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n === 'handL' || n === 'handR') { C.stag += dealt; const h = C.hands[n === 'handL' ? 0 : 1]; h.jit = 0.14; for (let i = 0; i < (heavy ? 9 : 4); i++) part(e.px + rnd(-14, 14), e.py - rnd(8, 40), dir * rnd(20, 120), -rnd(20, 140), rnd(0.4, 0.9), GBR[0][3 + floor(random() * 5)], { g: 620, s: 1 + floor(random() * 2) }); }
    else if (n === 'head') { C.head.vy -= heavy ? 70 : 34; C.head.tv += dir * (heavy ? 1.6 : 0.8); sparks(e.px - dir * 8, e.py - 36, heavy ? 14 : 7, '#ffd27a'); tone(heavy ? 660 : 990, heavy ? 600 : 930, 0.5, 0.12, 'triangle'); tone(heavy ? 1320 : 1980, heavy ? 1240 : 1900, 0.35, 0.05, 'sine'); C.rings.push({ x: e.px - GB.zx, y: e.py - 40, t: 0, max: 0.3, r: 30, c: 1 }); }
    else { C.core.av += dir * (heavy ? 7 : 4); sparks(e.px, e.py - 17, heavy ? 12 : 6, '#ffb04a'); tone(220, 180, 0.3, 0.14, 'triangle'); }
    C.sv += dir * (heavy ? 60 : 24); C.dv += heavy ? 30 : 12; },
  sync() { const S = GB.S, zx = GB.zx; plats = plats.filter(p => !p.gb || !((S.phase >= 2 && p.x < zx) || (S.phase >= 3 && p.x > zx))); try { $('boss').textContent = S.phase > 1 ? gbcLabel(S.phase) : 'GRAVVAKTEN'; } catch (e) { } },
  hush(u, dt) { const C = GB.c; C.eye = max(0.3, 1 - u * 0.7); C.teye = -1; C.trem = 0; C.tsway = 0; C.head.tj = 4 + u * 5; C.head.ty = GBC.HY + 4 + u * 8; C.head.tx = 0; for (const h of C.hands) { h.pose = 'open'; h.tx = h.x; h.ty = min(GY, h.y + dt * 14); h.k = 3; } gbcMove(dt); },
  intro(t, dt) { gbcIntro(t, dt); }, upd(dt) { gbcUpd(dt); }, death(t, dt) { gbcDeath(t, dt); }, back(cx) { gbcBack(cx); }, front(cx) { gbcFront(cx); } };
GBDEF.brother = GBDEF.crypt;
/* gameplay randomness comes from a seed kept in the fight state, so two machines that share the state agree */
function gbR() { const C = GB.c; C.seed = (C.seed + 0x6D2B79F5) | 0; let t = Math.imul(C.seed ^ C.seed >>> 15, 1 | C.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const gbcLive = C => C.eye > 0.05 ? 1 : 0;
function gbcBreath(C, lag) { return sin(GB.rt * 1.25 - (lag || 0)) * gbcLive(C); }
function gbcShoulder(C, s) { return [GB.zx + s * 108 + C.sway, 128 + C.rise + C.dip + round(gbcBreath(C, 0.3) * 1.2)]; }
/* the name under the bar in his later phases: his own words from the story where it gives them */
function gbcLabel(n) { let v = ''; try { v = T.boss && T.boss['ph' + n]; } catch (x) { } return 'GRAVVAKTEN · ' + (typeof v === 'string' && v ? v : n === 2 ? 'JAG SLÄPPER INTE REPET' : 'TA HONOM INTE IFRÅN MIG IGEN'); }
function gbcHeadPos(C) { return [GB.zx + C.head.x + C.sway * 0.7, C.head.y + C.rise * 0.9 + C.dip * 0.6 + gbcBreath(C, 0.7) * 2.2]; }
function gbcMount(C) { return [GB.zx + C.sway, 164 + C.rise + C.dip + gbcBreath(C, 0.1) * 1.2]; }
function gbcCorePos(C) { const m = gbcMount(C), l = 26 + C.core.low * 14; return [m[0] + sin(C.core.ang) * l, m[1] + cos(C.core.ang) * l]; }
function gbcMouth(C) { const p = gbcHeadPos(C); return [p[0], p[1] + 44 + C.head.jaw * 0.4]; }
function gbcSpring(o, x, v, tg, dt, K, D) { o[v] += ((tg - o[x]) * K - o[v] * D) * dt; o[x] += o[v] * dt; }
/* common motion: springs give every mass its overshoot and settle; weak points follow the body; lights follow everything */
function gbcMove(dt) { const C = GB.c, S = GB.S, zx = GB.zx;
  for (const h of C.hands) { const x0 = h.x;
    if (h.restT > 0) { h.restT -= dt; if (h.restT <= 0) { if (h.floor) { const wx = zx + h.x; try { rubble(wx, GY - 2, GY - 14, 10, 0); } catch (e) { } dust(wx, 8); noise(0.25, 220, 0.4); C.decals.push({ x: h.x, t: 9 }); for (let i = 0; i < 10; i++) part(wx + rnd(-20, 20), GY - rnd(2, 20), rnd(-60, 60), -rnd(60, 190), rnd(0.5, 1), GBR[0][3 + floor(random() * 4)], { g: 640, s: 1 + floor(random() * 2) }); }
        h.open = false; h.floor = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = h.s * 196; h.ty = 140; h.k = 4; h.busy = 0.7; } } else if (h.busy > 0) h.busy -= dt;
    if (!h.ctrl) { h.x += (h.tx - h.x) * min(1, dt * h.k); h.y += (h.ty - h.y) * min(1, dt * h.k); } if (h.pose !== h.lp) { if (h.pose !== 'blade' && h.lp !== 'blade') h.ct = 0.1; h.lp = h.pose; } if (h.ct > 0) h.ct -= dt; if (h.floor && h.restT > 0 && !h.sl && h.y > GY - 3) { h.sl = 1; dust(zx + h.x, 6); gbcChips(zx + h.x, GY - 2, 5, 70); shake = max(shake, 4); } if (!h.floor) h.sl = 0; h.mvx = (h.x - x0) / max(dt, 0.004); gbcSpring(h, 'ca', 'cv', clamp(-h.mvx * 0.003, -1.2, 1.2), dt, 26, 2.6); if (h.jit > 0) h.jit -= dt;
    GB.pn[h.pn].open = h.open && h.restT > 0; GB.pn[h.pn].px = zx + h.x; GB.pn[h.pn].py = min(GY, h.y); }
  const hd = C.head; gbcSpring(hd, 'x', 'vx', hd.tx, dt, hd.down ? 110 : 46, hd.down ? 15 : 8.5); gbcSpring(hd, 'y', 'vy', hd.ty, dt, hd.down ? 110 : 46, hd.down ? 15 : 8.5); hd.jaw += (hd.tj - hd.jaw) * min(1, dt * 10);
  if (C.toll > 0) C.toll = max(0, C.toll - dt * 0.8); gbcSpring(hd, 'tilt', 'tv', clamp(hd.vx * 0.0035, -0.16, 0.16) + sin(GB.rt * 17) * 0.11 * C.toll, dt, 60, 7);
  const hp = gbcHeadPos(C); GB.pn.head.px = hp[0]; GB.pn.head.py = min(GY, hp[1] + 52); GB.pn.head.open = hd.down > 0 && hd.y > 140;
  if (hd.down && !hd.landed && hd.y + C.rise * 0.9 > GY - 62) { hd.landed = 1; gbcLandFx(hp[0], true); C.decals.push({ x: hp[0] - zx, t: 10 }); C.rings.push({ x: hp[0] - zx, y: GY - 30, t: 0, max: 0.4, r: 70, c: 1 }); C.dv += 90; tone(110, 90, 0.9, 0.3, 'triangle'); for (let i = 0; i < 16; i++) part(hp[0] + rnd(-40, 40), GY - rnd(2, 30), rnd(-90, 90), -rnd(40, 220), rnd(0.5, 1.1), i % 3 ? GBR[0][4 + floor(random() * 3)] : GBR[1][5], { g: 640, s: 1 + floor(random() * 2) }); }
  const co = C.core; if (co.restT > 0) co.restT -= dt; co.low += ((co.restT > 0 ? 1 : 0) - co.low) * min(1, dt * 5); co.av += (-co.ang * 20 - co.av * 0.9 - C.sv * 0.012 + sin(GB.rt * 1.9) * 2.2 * gbcLive(C)) * dt; co.ang = clamp(co.ang + co.av * dt, -0.7, 0.7);
  const cp = gbcCorePos(C); GB.pn.core.px = cp[0]; GB.pn.core.py = min(GY, cp[1] + 17); GB.pn.core.open = co.restT > 0.15 && co.low > 0.7;
  gbcSpring(C, 'sway', 'sv', C.tsway, dt, 34, 7); gbcSpring(C, 'dip', 'dv', C.stagT > 0.7 && C.head.down ? 26 : 0, dt, 90, 9); C.eyeK += (C.teye - C.eyeK) * min(1, dt * 12); S.x = cp[0]; S.y = cp[1] + 17; S.px = S.x; S.py = S.y;
  for (const d of C.decals) d.t -= dt; C.decals = C.decals.filter(d => d.t > 0); if (C.decals.length > 14) C.decals.shift(); for (const s of C.scorch) s.t += dt; C.scorch = C.scorch.filter(s => s.t < 4.5); for (const r of C.rings) r.t += dt; C.rings = C.rings.filter(r => r.t < r.max);
  if (C.out) { C.out.t -= dt; if (C.out.t <= 0) C.out = null; } C.trem = max(0, C.trem - dt * 3);
  if (C.smoke > 0) { C.smoke -= dt; const m = gbcMouth(C); if (random() < dt * 26) part(m[0] + rnd(-16, 16), m[1] + rnd(-2, 4), rnd(-10, 10), -rnd(14, 40), rnd(0.8, 1.6), random() < 0.5 ? '#3a3440' : '#5a5260', { s: 2 + floor(random() * 2), a: 0.5, dr: 1.2, g: -14 }); if (random() < dt * 14) part(m[0] + rnd(-14, 14), m[1], rnd(-20, 20), -rnd(10, 50), rnd(0.5, 1.2), GBC.EYE[S.phase - 1], { add: 1, g: -10 }); }
  /* stone that lives sheds dust at its joints */
  if (gbcLive(C)) { C.dustT -= dt; if (C.dustT <= 0) { C.dustT = rnd(0.7, 1.8); const s = random() < 0.5 ? -1 : 1, sh = gbcShoulder(C, s), spots = [[sh[0] + rnd(-20, 20), sh[1] + 18], [hp[0] + s * 40, hp[1] + 34], [zx + C.sway + s * rnd(20, 100), 118 + C.rise]], p = spots[floor(random() * 3)]; for (let i = 0; i < 4; i++) part(p[0] + rnd(-5, 5), p[1], rnd(-5, 5), rnd(6, 30), rnd(0.7, 1.4), GBR[0][5 + floor(random() * 2)], { g: 160, a: 0.8 }); } }
  const L = [[hp[0], hp[1], 64, 1], [cp[0], cp[1], 56, 1], [zx - 112 + C.sway, 104 + C.rise, 66, 0.8], [zx + 112 + C.sway, 104 + C.rise, 66, 0.8], [zx, 150, 90, 0.5]]; for (const h of C.hands) if (h.y < GY + 30) L.push([zx + h.x, h.y - 26, 40, 0.9]); gbLights(L); }
function gbcReach(h, x) { return clamp(x, h.s < 0 ? -212 : -90, h.s < 0 ? 90 : 212); }
function gbcFree(C) { return C.hands.filter(h => h.restT <= 0 && h.busy <= 0 && !h.ctrl); }
function gbcTarget(C) { const lv = alive(); if (!lv.length) return null; C.tgtI++; return lv[C.tgtI % lv.length]; }
function gbcChips(x, y, n, sp) { for (let i = 0; i < n; i++) part(x + rnd(-12, 12), y - rnd(0, 10), rnd(-sp, sp), -rnd(sp * 0.4, sp * 1.5), rnd(0.5, 1.1), GBR[0][3 + floor(random() * 5)], { g: 640, s: 1 + floor(random() * 2) }); }
function gbcQuake(p) { try { if (typeof wQuake === 'function') wQuake(GB.zx, p); } catch (e) { } }
function gbcLandFx(x, big) { if (big && GB.key !== 'hangman' && GB.key !== 'doctor') gbcQuake(1); shake = max(shake, big ? 11 : 6); kickY += big ? 5 : 2; sfx.boom(); dust(x, big ? 16 : 8); star(x, GY - 4, big ? 60 : 34, 1); shockRing(x, GY - 1, big ? 90 : 50, 1, 0.45); gbcChips(x, GY - 2, big ? 16 : 7, big ? 130 : 80); try { rubble(x, GY - 2, GY - 12, big ? 12 : 6, 0); } catch (e) { } }
/* the bell rings: hard rings of sound leave the head, the clapper kicks, the skull shudders on its chains */
function gbcToll(C, big) { const m = gbcHeadPos(C); C.toll = 1; C.core.av += 6; sfx.bell(); for (let i = 0; i < (big ? 3 : 2); i++) C.rings.push({ x: m[0] - GB.zx, y: m[1], t: -i * 0.14, max: 0.75, r: big ? 230 : 150, c: 0 }); shake = max(shake, big ? 12 : 8); for (let i = 0; i < 12; i++) part(m[0] + rnd(-40, 40), m[1] + rnd(-30, 40), rnd(-30, 30), rnd(10, 60), rnd(0.6, 1.2), GBR[1][3 + floor(random() * 3)], { g: 200 }); }
function gbcPick(C, ph) { const free = gbcFree(C); let name = C.next; C.next = '';
  if (!name) { if (C.di >= C.deck.length) { C.deck = GBC.DECK[ph].slice(); C.di = 0; for (let i = 0; i + 1 < C.deck.length; i += 2) if (gbR() < 0.4) { const t = C.deck[i]; C.deck[i] = C.deck[i + 1]; C.deck[i + 1] = t; } } name = C.deck[C.di++]; }
  const hand = name === 'slam' || name === 'sweepLo' || name === 'sweepHi'; if (hand && !free.length) name = C.last === 'debris' ? 'beam' : 'debris'; if (name === C.last && (name === 'beam' || name === 'debris')) name = free.length ? 'slam' : name === 'beam' ? 'debris' : 'beam';
  C.last = name; const tk = GBC.TK[ph]; let h = free.find(x => C.hands.indexOf(x) !== C.lastH) || free[0];
  if (name === 'slam') { const tg = gbcTarget(C); if (!tg) return; const rel = tg.x - GB.zx; h = free.slice().sort((a, b) => abs(a.s * 110 - rel) - abs(b.s * 110 - rel))[0]; C.atk = { type: 'slam', st: 'tele', t: 0, T: GBC.LOCK + [0.4, 0.3, 0.2][ph], hi: C.hands.indexOf(h), tgi: heroes.indexOf(tg), x: gbcReach(h, rel), n: [1, 2, 3][ph], hit: [] }; h.ctrl = true; h.pose = 'open'; h.fl = h.s < 0; tone(90, 60, 0.5, 0.25, 'sawtooth'); }
  else if (name === 'sweepLo' || name === 'sweepHi') { C.atk = { type: 'sweep', hi: name === 'sweepHi', st: 'tele', t: 0, T: max(0.55, 0.95 * tk), hi: C.hands.indexOf(h), dir: -h.s, v: [400, 440, 500][ph], hit: [] }; h.ctrl = true; h.pose = 'open'; h.fl = h.s < 0; tone(70, 110, 0.6, 0.25, 'sawtooth'); }
  else if (name === 'beam') { const lv = alive(), avg = lv.reduce((a, x) => a + x.x, 0) / max(1, lv.length) - GB.zx; C.atk = { type: 'beam', st: 'tele', t: 0, T: max(0.7, 1.1 * tk), dir: avg > 0 ? 1 : -1, x: 0, v: [150, 175, 215][ph], pass: ph > 1 ? 2 : 1 }; C.atk.x = -C.atk.dir * 216; tone(200, 700, C.atk.T, 0.2, 'sawtooth'); }
  else if (name === 'toll') { C.atk = { type: 'toll', st: 'tele', t: 0, T: 0.9 }; tone(120, 70, 0.9, 0.25, 'sawtooth'); }
  else { C.atk = { type: 'debris', st: 'tele', t: 0, T: 0.75, add: ph > 0 && C.addCd <= 0 && !ens.some(e => !e.giant && !e.dead) }; }
  if (h && hand) C.lastH = C.hands.indexOf(h); }
function gbcRocks(C, ph) { const n = 12, on = new Array(n).fill(0), want = [5, 6, 7][ph]; for (const x of alive()) on[clamp(round((x.x - GB.zx + 198) / 36), 0, n - 1)] = 1; let tries = 0; while (on.reduce((a, b) => a + b, 0) < want && tries++ < 60) on[floor(gbR() * n)] = 1;
  for (let i = 1; i < n - 1; i++) if (on[i - 1] && on[i] && on[i + 1]) on[i + 1] = 0; let j = 0; const ord = []; for (let i = 0; i < n; i++) if (on[i]) ord.push(i); for (let i = ord.length - 1; i > 0; i--) { const k = floor(gbR() * (i + 1)), t = ord[i]; ord[i] = ord[k]; ord[k] = t; }
  for (const i of ord) { C.rocks.push({ x: -198 + i * 36 + gbR() * 6 - 3, y: -16, vy: 0, warn: 0.7 + j * 0.13, w0: 0.7 + j * 0.13, r: gbR() * 9, sp: (4 + gbR() * 5) * (gbR() < 0.5 ? -1 : 1) }); j++; } }
function gbcBeamEnd(C, bx) { const m = gbcMouth(C), ex = GB.zx + bx; let end = [ex, GY], t = 1; for (const p of plats) { if (p.y <= m[1]) continue; const u = (p.y - m[1]) / (GY - m[1]), x = m[0] + (ex - m[0]) * u; if (abs(x - p.x) <= p.w / 2 && u < t) { t = u; end = [x, p.y]; } } return [m, end, t]; }
function gbcUpd(dt) { const C = GB.c, S = GB.S, ph = S.phase - 1, lv = alive(), nh = lv.length ? near({ x: GB.zx + C.head.x }) : null, HY = GBC.HY; C.addCd -= dt; C.eye = 1; C.rise += (0 - C.rise) * min(1, dt * 4); C.teye = 0;
  /* phase lines: the bell tolls, the arena breaks, the fallen rise */
  if (!C.trans && ((S.phase === 1 && S.hp <= S.max * 0.66) || (S.phase === 2 && S.hp <= S.max * 0.33))) { C.trans = { t: 0, to: S.phase + 1, did: 0 }; C.atk = null; C.out = null; C.rocks = []; C.stagT = 0; C.stag = 0; C.head.down = 0; C.head.landed = 0; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; if (h.restT > 0 || h.y > 150) h.restT = 0.01; } shots = shots.filter(s => s.mine); sfx.roar(); shake = max(shake, 10); slow = max(slow, 0.5); C.dv -= 80; }
  if (C.trans) { const tr = C.trans; tr.t += dt; C.head.ty = tr.t < 0.9 ? HY + 8 - tr.t * 22 : HY - 12; C.head.tx = 0; C.head.tj = tr.t < 2 ? 13 : 2; C.teye = 1; C.tsway = sin(tr.t * 20) * (tr.t < 1 ? 3 : 0); for (const x of lv) x.inv = max(x.inv, 0.15);
    for (const h of C.hands) if (!(h.restT > 0) && tr.t < 2) { h.tx = h.s * (190 - min(1, tr.t) * 30); h.ty = 150 - min(1, tr.t / 0.9) * 60; h.k = 6; h.pose = tr.t > 0.5 ? 'fist' : 'open'; } else if (tr.t >= 2 && h.pose === 'fist') { h.pose = 'open'; h.tx = h.s * 196; h.ty = 140; }
    if (tr.t > 0.9 && !tr.did) { tr.did = 1; S.phase = tr.to; gbcQuake(1); gbcToll(C, true); sfx.thunder(); flash = max(flash, 0.2); for (const k of [0.4, 0.6, 0.85]) shockRing(GB.zx, GY - 1, 240, tr.to > 2 ? 2 : 1, k); C.dv += 120;
      const side = tr.to === 2 ? -1 : 1, pl = plats.find(p => p.gb && (p.x - GB.zx) * side > 0); if (pl) { plats = plats.filter(p => p !== pl); try { rubble(pl.x, pl.y, pl.y + 10, 22, 0); } catch (e) { } for (let i = 0; i < 26; i++) part(pl.x + rnd(-pl.w / 2, pl.w / 2), pl.y + rnd(0, 6), rnd(-60, 60), -rnd(0, 120), rnd(0.5, 1.1), GBR[0][3 + floor(random() * 4)], { g: 620, s: 2 + floor(random() * 2) }); star(pl.x, pl.y, 50, 1); }
      for (const x of heroes) if (x.st === 'dead' && lv.length) { x.x = lv[0].x; x.y = GY; x.vx = x.vy = 0; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2.5; star(x.x, GY - 20, 60); }
      banner('', gbLine(tr.to, tr.to === 2 ? 'RES ER, FÖRSAMLING' : 'LJUSET JAG FICK SKALL BRÄNNA ER')); $('boss').textContent = gbcLabel(tr.to);
      if (tr.to === 2) { spawn('husk', GB.zx - 150); if (twoP) spawn('husk', GB.zx + 150); C.addCd = twoP ? 18 : 26; } else C.fire = 0.01; }
    if (tr.to === 3 && tr.did && C.fire > 0 && C.fire < 1) C.fire = min(1, C.fire + dt / 1.6);
    if (tr.t > 2.6) { C.trans = null; C.gap = 0.7; C.deck = []; C.di = 0; C.head.tj = 0; } gbcMove(dt); gbcWorld(dt, C); return; }
  /* stagger: enough harm to the hands and the head comes down within reach */
  if (C.stagT > 0) { C.stagT -= dt; C.teye = -1; C.tsway = C.stagT > 0.7 ? C.head.tx * 0.4 : 0; if (C.stagT <= 0.7 && C.head.down) { C.head.down = 0; C.head.landed = 0; C.head.ty = HY; C.head.tj = 0; gbcChips(GB.zx + C.head.x, GY - 6, 14, 110); dust(GB.zx + C.head.x, 10); C.head.vy -= 120; C.dv -= 70; C.toll = 0.6; sfx.roar(); shake = max(shake, 7); C.rings.push({ x: C.head.x, y: GY - 60, t: 0, max: 0.5, r: 110, c: 0 }); } if (C.stagT <= 0) C.gap = 0.5; }
  else if (C.stag >= C.need) { const m0 = gbcHeadPos(C); C.stag = 0; C.need *= 1.3; C.stagT = 4; C.atk = null; C.out = null; C.head.down = 1; C.head.landed = 0; C.head.tx = clamp(nh ? (nh.x - GB.zx) * 0.5 : 0, -70, 70); C.head.ty = GY - 52; C.head.tj = 12; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = clamp(h.x, -200, 200); if (abs(h.tx - C.head.tx) < 70) h.tx = C.head.tx + h.s * 90; h.ty = GY; h.k = 7; h.floor = true; h.open = true; h.restT = 3.4; }
    sfx.roar(); sfx.clang(); shake = max(shake, 12); slow = max(slow, 0.4); flash = max(flash, 0.15); C.toll = 1; C.dv += 140; for (const s of [-1, 1]) { sparks(m0[0] + s * 30, 20, 12, '#ffd27a'); for (let i = 0; i < 10; i++) part(m0[0] + s * rnd(20, 40), rnd(0, 60), rnd(-40, 40), rnd(20, 160), rnd(0.6, 1.2), GBR[3][4 + floor(random() * 3)], { g: 620, s: 2 }); } }
  else { /* idle look and the attack in hand */
    if (!C.atk) { C.head.tx = clamp(nh ? (nh.x - GB.zx) * 0.09 : 0, -18, 18); C.head.ty = HY; C.head.tj = 1 + max(0, sin(GB.rt * 0.9)) * max(0, sin(GB.rt * 7)) * 3; C.tsway = sin(GB.rt * 0.4) * 3; C.gap -= dt; if (C.gap <= 0 && lv.length) gbcPick(C, ph); }
    const a = C.atk; if (a) { a.t += dt; const h = C.hands[a.hi], atg = heroes[a.tgi]; if (a.st === 'tele') C.teye = a.t < a.T * 0.6 ? -0.7 : 1; else C.teye = 1;
      if (a.type === 'sweep') { const y0 = a.hi ? GY - 44 : GY, x0 = -a.dir * 236, x1 = a.dir * 214; C.tsway = a.dir * (a.st === 'tele' ? -18 : 30); C.head.tx = a.dir * (a.st === 'tele' ? -12 : 14); C.head.tj = a.st === 'tele' ? 2 : 8;
        if (a.st === 'tele') { const u = a.t / a.T; if (u > 0.3) { h.pose = 'blade'; h.fl = h.s > 0; } h.x += (x0 - a.dir * 16 * sin(u * PI) - h.x) * min(1, dt * 7); h.y += (y0 - sin(u * PI) * 10 - h.y) * min(1, dt * 7); if (a.t >= a.T) { a.st = 'go'; a.t = 0; h.x = x0; h.y = y0; noise(0.5, 300, 0.5, 0.7, 0, 1400); shake = max(shake, 5); C.dv += 50; } }
        else if (a.st === 'go') { h.x += a.dir * a.v * dt; h.y = y0; const wx = GB.zx + h.x; shake = max(shake, 3);
          if (!a.hi) { if (random() < dt * 60) dust(wx - a.dir * 20, 2); if (random() < dt * 70) sparksDir(wx - a.dir * 14, GY - 2, -a.dir, 2, '#ffd27a'); if (random() < dt * 30) gbcChips(wx - a.dir * 10, GY - 2, 1, 70); } else if (random() < dt * 40) part(wx - a.dir * 20, y0 - rnd(10, 50), -a.dir * rnd(20, 80), rnd(-10, 10), 0.4, GBR[0][6], { a: 0.7 });
          for (const x of lv) if (a.hit.indexOf(heroes.indexOf(x)) < 0 && abs(x.x - wx) < 25 && (a.hi ? x.y < GY - 12 : x.y > GY - 26)) { if (gbHurt(x, 18, a.dir, a.hi ? 'sweepHi' : 'sweepLo')) a.hit.push(heroes.indexOf(x)); }
          for (const p of props) if (!p.dead && abs(p.x - wx) < 22) { try { hitProp(p, 99, a.dir, true); } catch (e) { } }
          if ((h.x - x1) * a.dir >= 0) { h.x = x1; h.ctrl = false; h.tx = x1; h.ty = GY; h.k = 12; h.pose = 'open'; h.fl = h.s < 0; h.floor = true; h.open = true; h.restT = GBC.REST[ph]; gbcLandFx(GB.zx + x1, false); C.decals.push({ x: x1, t: 9 }); C.atk = null; C.gap = GBC.GAP[ph]; C.sv -= a.dir * 60;
            if (!a.hi && ph > 0 && (ph > 1 || gbR() < 0.55) && gbcFree(C).length) { C.next = 'sweepHi'; C.gap = 0.25; } } } }
      else if (a.type === 'slam') { const hy = GY - 118;
        if (a.st === 'tele') { const u = a.t / a.T; if (u > 0.3) h.pose = 'fist'; if (a.t < a.T - GBC.LOCK && atg && atg.st !== 'dead') a.x = gbcReach(h, atg.x + (atg.vx || 0) * 0.12 - GB.zx); h.x += (a.x - h.x) * min(1, dt * 9); h.y += (hy - h.y) * min(1, dt * 9); if (a.t >= a.T - GBC.LOCK) h.y -= dt * 40; C.tsway = a.x * 0.1; C.head.tx = clamp(a.x * 0.1, -16, 16); C.head.tj = 3; if (u > 0.5) C.dv -= dt * 120;
          if (a.t >= a.T) { a.st = 'drop'; a.t = 0; a.y0 = h.y; h.x = a.x; } }
        else if (a.st === 'drop') { const u = min(1, a.t / 0.11); h.y = a.y0 + (GY - a.y0) * u * u; if (u >= 1) { const wx = GB.zx + a.x; h.y = GY; gbcLandFx(wx, true); C.decals.push({ x: a.x, t: 10 }); C.dv += 150; C.head.vy += 60; for (const s of [-1, 1]) shots.push({ x: wx + s * 30, y: GY - 6, vx: s * 130, vy: 0, life: 1.25, wave: 1 });
            gbtHit(wx, GY, 33, 2); for (const x of lv) if (abs(x.x - wx) < 33 && x.y > GY - 130) gbHurt(x, 24, sign(x.x - wx) || 1, 'slam'); for (const p of props) if (!p.dead && abs(p.x - wx) < 40) { try { hitProp(p, 99, 1, true); } catch (e) { } }
            h.ctrl = false; h.tx = a.x; h.ty = GY; h.k = 20; h.floor = true; h.open = true; h.restT = GBC.REST[ph];
            if (--a.n > 0) { const fr = gbcFree(C), tg = gbcTarget(C); if (fr.length && tg) { a.st = 'wait'; a.t = 0; a.nhi = C.hands.indexOf(fr[0]); a.tgi = heroes.indexOf(tg); } else { C.atk = null; C.gap = GBC.GAP[ph]; } } else { C.atk = null; C.gap = GBC.GAP[ph]; } } }
        else if (a.st === 'wait') { if (a.t > 0.3) { const nh2 = C.hands[a.nhi]; if (nh2.restT > 0 || nh2.ctrl) { C.atk = null; C.gap = GBC.GAP[ph]; } else { a.hi = a.nhi; nh2.ctrl = true; nh2.pose = 'open'; nh2.fl = nh2.s < 0; a.st = 'tele'; a.t = 0; a.T = max(GBC.LOCK + 0.12, a.T * 0.9); a.x = gbcReach(nh2, atg ? atg.x - GB.zx : a.x); } } } }
      else if (a.type === 'beam') { const m = gbcMouth(C); C.tsway = -a.dir * 6;
        if (a.st === 'tele') { const u = a.t / a.T; C.head.tx = clamp(a.x * 0.05, -10, 10); C.head.ty = HY - 4 - u * 12; C.head.tj = 3 + u * 12; C.trem = max(C.trem, u * 0.6); if (random() < dt * (30 + u * 70)) { const an = rnd(0, PI), d = rnd(40, 90), sx = m[0] + cos(an) * d, sy = m[1] + sin(an) * d * 0.7 + 10, lf = rnd(0.25, 0.45); part(sx, sy, (m[0] - sx) / lf, (m[1] - sy) / lf, lf, random() < 0.5 ? GBC.EYE[ph] : '#ffffff', { add: 1, tr: 1 }); }
          if (a.t >= a.T) { a.st = 'go'; a.t = 0; sfx.bolt(); sfx.boom(); noise(1.2, 500, 0.5, 0.6, 0, 2400); C.head.vy -= 90; C.dv += 60; C.rings.push({ x: m[0] - GB.zx, y: m[1], t: 0, max: 0.3, r: 46, c: 1 }); shake = max(shake, 8); } }
        else { a.x += a.dir * a.v * dt; shake = max(shake, 3); C.trem = 1; C.head.tx = clamp(a.x * 0.07, -14, 14); C.head.ty = HY - 10; C.head.tj = 15; const B = gbcBeamEnd(C, a.x), e = B[1];
          if (random() < dt * 110) part(e[0] + rnd(-5, 5), e[1] - 1, rnd(-110, 110), -rnd(50, 240), rnd(0.2, 0.55), random() < 0.5 ? GBC.EYE[ph] : '#ffffff', { add: 1, g: 420, tr: 1 }); if (random() < dt * 40) gbcChips(e[0], e[1] - 1, 1, 110); if (e[1] >= GY) { if (random() < dt * 30) dust(e[0], 1); const sx = round((e[0] - GB.zx) / 3) * 3, ls = C.scorch[C.scorch.length - 1]; if (!ls || ls.x !== sx) C.scorch.push({ x: sx, t: 0 }); }
          if (random() < dt * 20) part(e[0] + rnd(-8, 8), e[1] - 4, rnd(-12, 12), -rnd(20, 50), rnd(0.6, 1.2), '#4a4450', { s: 3, a: 0.45, dr: 1.2, g: -14 });
          for (const x of lv) { const my = x.y - 20; if (my < m[1]) continue; const u = (my - m[1]) / (GY - m[1]); if (u > B[2] + 0.02) continue; if (abs(x.x - (m[0] + (GB.zx + a.x - m[0]) * u)) < 10) gbHurt(x, 20, a.dir, 'beam'); }
          if (a.x * a.dir >= 216) { if (--a.pass > 0) { a.dir = -a.dir; a.x = -a.dir * 216; } else { C.out = { x: a.x, t: 0.32, T: 0.32 }; C.smoke = 1.8; C.atk = null; C.gap = GBC.GAP[ph] + 0.4; C.core.restT = 2.6; C.head.tj = 5; C.head.ty = HY + 8; C.head.vy += 40; } } } }
      else if (a.type === 'toll') { C.head.tx = 0; if (a.st === 'tele') { const u = a.t / a.T; C.head.ty = HY + 8 - u * 26; C.head.tj = 2 + u * 10; C.trem = max(C.trem, u * 0.7); if (a.t >= a.T) { a.st = 'ring'; a.t = 0; gbcToll(C, true); gbcQuake(1); C.dv += 120; for (const s of [-1, 1]) shots.push({ x: GB.zx + s * 44, y: GY - 6, vx: s * 150, vy: 0, life: 1.4, wave: 1 }); gbtHit(GB.zx, GY, 44, 2); for (const x of lv) if (abs(x.x - GB.zx) < 44 && x.y > GY - 20) gbHurt(x, 16, sign(x.x - GB.zx) || 1, 'toll'); } } else { C.head.ty = HY - 10; C.head.tj = 12; if (a.t > 1.2) { C.atk = null; C.gap = GBC.GAP[ph] + 0.3; C.core.restT = 2.4; } } }
      else if (a.type === 'debris') { C.head.tx = 0; if (a.st === 'tele') { const u = a.t / a.T; C.head.ty = HY + 6 - u * 22; C.head.tj = 2 + u * 6; if (a.t >= a.T) { a.st = 'toll'; a.t = 0; gbcToll(C, false); sfx.thunder(); gbcRocks(C, ph); C.core.restT = 2.4; C.dv += 100; for (let i = 0; i < 30; i++) part(GB.zx + rnd(-220, 220), rnd(0, 20), rnd(-10, 10), rnd(20, 120), rnd(0.7, 1.5), GBR[0][4 + floor(random() * 3)], { g: 200, a: 0.8 });
              if (a.add) { C.addCd = twoP ? 18 : 26; if (twoP) spawn('husk', GB.zx - 170); spawn(ph > 1 ? 'wraith' : 'husk', GB.zx + 170); } } }
        else { C.head.ty = HY - 14; C.head.tj = 12; if (a.t > 1.1) { C.atk = null; C.gap = GBC.GAP[ph] + 0.3; } } } } }
  gbcMove(dt); gbcWorld(dt, C); }
/* things loose in the arena: falling masonry and the fire along the edges */
function gbcWorld(dt, C) { const lv = alive();
  for (const r of C.rocks) { if (r.warn > 0) { r.warn -= dt; if (random() < dt * 30) part(GB.zx + r.x + rnd(-5, 5), 0, 0, rnd(60, 150), 0.6, GBR[0][5], { fall: 1 }); continue; } r.vy += 900 * dt; r.y += r.vy * dt; r.r += r.sp * dt; const wx = GB.zx + r.x; if (random() < dt * 40) part(wx + rnd(-5, 5), r.y - 12, rnd(-8, 8), -rnd(0, 30), 0.4, GBR[0][5], { a: 0.7 });
    for (const x of lv) if (!r.dead && abs(x.x - wx) < 11 && r.y > x.y - 44 && r.y < x.y + 4) { if (gbHurt(x, 14, sign(x.x - wx) || 1, 'rock')) { r.dead = 1; gbcChips(wx, r.y, 8, 90); } }
    if (!r.dead && r.y >= GY - 3) { r.dead = 1; try { rubble(wx, GY - 2, GY - 10, 9, 0); } catch (e) { } gbcChips(wx, GY - 3, 8, 110); gbtHit(wx, GY, 12, 2); dust(wx, 6); shake = max(shake, 4); noise(0.25, 160, 0.5); C.decals.push({ x: r.x, t: 5, sm: 1 }); } }
  C.rocks = C.rocks.filter(r => !r.dead);
  if (C.fire >= 1) { for (const x of lv) if (abs(x.x - GB.zx) > 184 && x.y > GY - 10) gbHurt(x, 8, x.x > GB.zx ? -1 : 1, 'fire'); if (random() < dt * 40) { const s = random() < 0.5 ? -1 : 1; part(GB.zx + s * rnd(186, 232), GY - 2, rnd(-8, 8), -rnd(30, 90), rnd(0.4, 0.9), random() < 0.5 ? '#ffd27a' : '#ff7a3a', { add: 1 }); } } }
function gbcIntro(t, dt) { const C = GB.c, zx = GB.zx; C.reveal = gbSm(t / 1.3); C.rise = 170 * (1 - gbSm((t - 1.1) / 1.5)); C.eye = t > 2.9 ? min(1, (t - 2.9) * 4) : 0; C.teye = t > 2.9 ? 1 : 0; C.head.ty = t < 2.9 ? GBC.HY + 12 : GBC.HY - 8; C.head.tj = t > 2.9 && t < 3.7 ? 14 : 0;
  if (t < 1.4) { shake = max(shake, 7); if (random() < dt * 60) { const x = zx + rnd(-220, 220) * min(1, 0.3 + t); part(x, rnd(0, 150), rnd(-40, 40), rnd(-20, 60), rnd(0.6, 1.2), GBR[0][2 + floor(random() * 5)], { g: 520, s: 2 + floor(random() * 2) }); } if (random() < dt * 12) dust(zx + rnd(-220, 220), 5); if (random() < dt * 5) noise(0.3, 140, 0.6); } else if (t < 2.6) shake = max(shake, 3);
  if (!C.i0) { C.i0 = 1; sfx.thunder(); sfx.boom(); flash = max(flash, 0.15); }
  C.hands.forEach((h, i) => { const t0 = 2.0 + i * 0.45; if (t > t0 && !h.up) { h.up = 1; h.tx = h.s * 196; h.ty = 140; h.k = 7; } if (t > t0 + 0.32 && h.up === 1) { h.up = 2; gbcLandFx(zx + h.s * 196, false); C.dv += 60; gbcChips(zx + h.s * 196, 140, 12, 90); } });
  if (t > 2.9 && !C.i1) { C.i1 = 1; sfx.roar(); gbcToll(C, true); flash = max(flash, 0.2); for (const k of [0.5, 0.8, 1.1]) shockRing(zx, GY - 1, 230, 1, k); banner(GB.def.name, GB.def.sub); C.dv -= 60; }
  gbcMove(dt); }
function gbcDeath(t, dt) { const C = GB.c, zx = GB.zx; C.eye = max(0.06, 1 - max(0, t - 2.4) / 1.2); if (t > 3.8) C.eye = 0; C.teye = t < 2.4 ? 1 : -1; C.head.tj = 15; C.tsway = sin(t * 26) * (t < 3.6 ? 3 : 0); C.trem = t < 3.6 ? 1 : 0;
  C.hands.forEach((h, i) => { if (t > 0.5 + i * 0.8 && !h.fell) { h.fell = 1; h.pose = 'open'; h.tx = h.x; h.ty = GY + 110; h.k = 2.2; sfx.boom(); shake = max(shake, 9); const wx = zx + h.x; gbcChips(wx, h.y - 20, 20, 120); star(wx, h.y - 20, 60, 1); C.dv += 80; } });
  if (t < 3.8) { C.boomT -= dt; if (C.boomT <= 0) { C.boomT = 0.13; const bx = zx + rnd(-120, 120), by = rnd(60, 190); star(bx, by, rnd(30, 60), random() < 0.5 ? 1 : 3); sparks(bx, by, 10, '#ffd27a'); shake = max(shake, 7); if (random() < 0.4) sfx.boom(); gbcChips(bx, by, 6, 100); } }
  if (t > 2) { C.sink = 80 * gbSm((t - 2) / 2.2); C.rise = C.sink; } if (t > 2.6 && !C.d0) { C.d0 = 1; C.head.down = 1; C.head.landed = 0; C.head.tx = 14; sfx.clang(); const m = gbcHeadPos(C); for (const s of [-1, 1]) { sparks(m[0] + s * 21, m[1] - 34, 14, '#ffd27a'); for (let i = 0; i < 12; i++) part(zx + s * rnd(20, 36), rnd(0, m[1] - 30), rnd(-50, 50), rnd(0, 120), rnd(0.7, 1.3), GBR[3][4 + floor(random() * 3)], { g: 620, s: 2 }); } } if (C.d0) C.head.ty = GY - 46 - C.rise * 0.9;
  if (t > 3.8 && !C.d1) { C.d1 = 1; C.core.gone = 1; flash = max(flash, 0.3); gbcToll(C, true); sfx.boom(); shake = max(shake, 16); shockRing(zx, GY - 1, 240, 3, 0.9); star(zx, 170, 120, 3); for (let i = 0; i < 5; i++) beams.push({ x: zx + rnd(-180, 180), life: 0.5 + i * 0.1, max: 0.5 + i * 0.1, c: 1 }); setTimeout(() => { try { sfx.bell(); } catch (e) { } }, 1400); }
  if (t > 3.8) { C.shaft = gbSm((t - 3.8) / 1.4); if (random() < dt * 20) part(zx + rnd(-220, 220), rnd(20, GY), rnd(-4, 4), -rnd(4, 20), rnd(1, 2.4), random() < 0.5 ? '#ffe9a8' : '#fff6d8', { add: 1 }); }
  gbcMove(dt); }

/* ================= GRAVVAKTEN: drawing ================= */
function gbcAdd(f) { g.globalCompositeOperation = 'lighter'; f(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
function gbcBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt;
  if (!C) return;
  const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, St = GBR[0];
  gbExtClip(X0); gbExtDraw(sp, 'vault', X0, 0);
  if (rv >= 1) g.drawImage(sp.vault, X0, 0); else for (let c = 0; c < 59; c++) { const hh = round(214 * clamp((rv * 1.7 - abs(c * 8 + 4 - 236) / 236 * 0.55 - hash(c, 1) * 0.22) * 2.6, 0, 1)); if (hh > 0) g.drawImage(sp.vault, c * 8, 0, 8, hh, X0 + c * 8, 0, 8, hh); }
  if (rv < 0.4) return;
  /* the beam throws its light up the pillars nearest to where it lands */
  { const a = GB.stage === 'fight' ? C.atk : null; if (a && a.type === 'beam' && a.st === 'go') { const sx = round(236 + a.x); const E = sp.vaultX; gbcAdd(() => { for (const w of [150, 96, 44]) { const x0 = round(sx - w / 2), xa = max(0, x0), xb = min(472, x0 + w); g.globalAlpha = floor(t * 14) & 1 ? 0.2 : 0.14; if (xb > xa) g.drawImage(sp.vault, xa, 40, xb - xa, 174, X0 + xa, 40, xb - xa, 174); if (E && (x0 < 0 || x0 + w > 472)) g.drawImage(E.c, E.ex + x0, E.ey + 40, w, 174, X0 + x0, 40, w, 174); } }); } }
  const hp = gbcHeadPos(C), cp = gbcCorePos(C), mt = gbcMount(C), tr = C.trem > 0.05 ? C.trem : 0, hx = round(hp[0] - cx + (tr ? sin(t * 61) * 1.2 * tr : 0) + C.head.tilt * 34), hy = round(hp[1] + (tr ? sin(t * 47) * tr : 0)), tx = round(zx - 160 + C.sway - cx), ty = round(58 + C.rise + C.dip + gbcBreath(C, 0) * 1.5), lit = C.eye > 0.5, hot = GB.hitT > 0, col = GBC.EYE[ph], dead = GB.stage === 'death';
  const a0 = GB.stage === 'fight' ? C.atk : null, beam = a0 && a0.type === 'beam' ? (a0.st === 'tele' ? a0.t / a0.T : 1) : 0, firing = beam >= 1 && a0.st === 'go', fl = floor(t * 14) & 1;
  /* the bell hangs from the roof on two chains */
  for (const s of [-1, 1]) gbChainLive(zx + s * 34 - cx, -4, hx + s * 21, hy - 30, 3, true, sin(t * 0.9 + s) * 2);
  g.drawImage(gbWl('torso'), tx, ty);
  
  if (lit || dead) gbcAdd(() => { const pul = 0.5 + 0.5 * sin(t * (2.5 + ph * 1.5)); g.globalAlpha = firing ? (fl ? 1 : 0.8) : [0.45, 0.6, 0.75, 0.9][floor(pul * 3.99)]; g.drawImage(sp.glow, tx, ty); if (firing) g.drawImage(sp.glow, tx, ty); });
  if (lit) GBC_CANDLES.torso.forEach(([x, y, hh], i) => gbFlame(tx + x + 1, ty + y - hh - 1, 3, i * 1.7));
  /* arms: shoulder to elbow behind the chapels, elbow to wrist in front of everything */
  const arms = C.hands.map(h => { const a = gfArm('c', gbcShoulder(C, h.s), ghWrist(sp.hands, h), ghUp(h), h.s); /* the elbow is kept to its own side, so a forearm never lies across the face */ if ((a[2] - zx) * h.s < 96) a[2] = zx + h.s * 96; a[0] -= cx; a[2] -= cx; a[4] -= cx; a.push(h); return a; });
  for (const a of arms) gflLimb('cU' + a[6].s, a[0], a[1], a[2], a[3], 23, 20, 1, { sq: 4, pat: (al, s, r, len, t) => gbcMason(al, s, r, len + 99, t), dk: 1 }, sp.p32);
  for (const a of arms) { const s = a[6].s, X = round(a[0]) - 56, Y = round(a[1]) - 74; g.drawImage(gbWl(s < 0 ? 'capL' : 'capR'), X, Y);
    if (lit) { GBC_CANDLES.cap.forEach(([x, y, hh], i) => gbFlame(X + x + 1, Y + y - hh - 1, 3, i * 2.9 + s)); if (hash(floor(t * 9), s + 5) > 0.72) { g.fillStyle = 'rgba(40,10,0,0.4)'; g.fillRect(X + 52, Y + 38, 8, 22); g.fillRect(X + 37, Y + 41, 5, 14); g.fillRect(X + 71, Y + 41, 5, 14); } }
    else { g.fillStyle = 'rgba(6,6,14,0.8)'; g.fillRect(X + 52, Y + 38, 8, 22); g.fillRect(X + 37, Y + 41, 5, 14); g.fillRect(X + 71, Y + 41, 5, 14); g.fillRect(X + 53, Y + 21, 6, 6); } }
  /* the clapper swings on its yoke, the ember of his heart in the ball */
  if (!C.core.gone) { const X = round(cp[0] - cx), Y = round(cp[1]), pul = 0.5 + 0.5 * sin(t * (4 + ph * 2)), op = GB.pn.core.open, an = C.core.ang, sx = cp[0] - cx - sin(an) * 24, sy = cp[1] - cos(an) * 24;
    gbChainLive(mt[0] - cx, mt[1], sx, sy, 0, true, 0); gflLimb('cCl', sx, sy, X, Y, 3, 3, 6, { sq: 1 }, sp.p32, GB.pn.core.flash > 0); { const nx = round(X + sin(an) * 13), ny = round(Y + cos(an) * 13); g.fillStyle = '#06060a'; g.fillRect(nx - 3, ny - 3, 6, 6); g.fillStyle = '#3c4056'; g.fillRect(nx - 2, ny - 2, 4, 4); g.fillStyle = '#8088a0'; g.fillRect(nx - 2, ny - 2, 2, 1); }
    g.save(); g.translate(X, Y); g.drawImage(sp.core, -14, -14);
    if (GB.pn.core.flash > 0) gbcAdd(() => { g.drawImage(sp.core, -14, -14); g.drawImage(sp.core, -14, -14); });
    if (lit) { const c1 = op ? '#fff6d8' : '#ffd27a', c0 = op ? col : GBC.DK[ph]; g.fillStyle = '#2a0a04'; g.fillRect(-5, -6, 10, 12); g.fillStyle = c0; g.fillRect(-4, -5, 8, 10); g.fillRect(-8, -1, 16, 2); g.fillStyle = col; g.fillRect(-3, -4, 6, 8); g.fillStyle = c1; g.fillRect(-1, -3 - round(pul * 2), 3, 6 + round(pul * 3)); g.fillRect(-5, -1, 10, 1);
      g.fillStyle = c0; for (const [fx, fy, fw, fh] of [[-8, -8, 1, 4], [-7, -5, 2, 1], [7, 4, 1, 5], [5, 3, 2, 1], [-6, 6, 1, 3], [6, -7, 2, 1]]) g.fillRect(fx, fy, fw, fh); }
    g.restore(); if (lit) glow(X, Y, 26 + pul * 6 + (op ? 14 : 0), op ? 'rgba(255,220,150,0.9)' : 'rgba(255,150,70,0.9)', 0.35 + (op ? 0.25 : 0)); }
  /* neck of bone when the head hangs or falls */
  { const nx = tx + 160, ny = ty + 22, d = hypot(hx - nx, hy + 20 - ny); if (d > 40) { const n = floor(d / 9); for (let i = 1; i < n; i++) { const u = i / n, x = round(nx + (hx - nx) * u), y = round(ny + (hy + 20 - ny) * u + sin(u * PI) * 6); g.fillStyle = GBR[2][0]; g.fillRect(x - 9, y - 5, 18, 10); g.fillStyle = GBR[2][3]; g.fillRect(x - 8, y - 4, 16, 8); g.fillStyle = GBR[2][5]; g.fillRect(x - 8, y - 4, 14, 2); g.fillStyle = GBR[2][1]; g.fillRect(x - 1, y - 4, 2, 8); g.fillRect(x - 8, y + 3, 16, 1); } } }
  /* head: jaw on its hinges behind the rim, the bell over it */
  const jw = round(C.head.jaw), jx = round(C.head.tilt * 12), mg = beam > 0 ? beam : 0;
  g.save();
  g.fillStyle = '#07030a'; g.fillRect(hx - 37, hy + 42, 74, jw + 22);
  if (mg > 0 && lit) { const w = round(14 + mg * 50), hh = jw + 12; g.fillStyle = GBC.DK[ph]; g.fillRect(hx - w / 2 - 4, hy + 46, w + 8, hh); if (mg > 0.3) { g.fillStyle = col; g.fillRect(hx - w / 2, hy + 48, w, hh - 3); } if (mg > 0.45) { g.fillStyle = GBC.EYE2[ph]; g.fillRect(hx - round(w * 0.32), hy + 50, round(w * 0.64), hh - 6); } if (mg > 0.8) { g.fillStyle = '#ffffff'; g.fillRect(hx - round(w * 0.16) - (fl ? 2 : 0), hy + 51, round(w * 0.32) + (fl ? 4 : 0), hh - 8); } }
  g.drawImage(sp.jaw, hx - 50 + jx, hy + 34 + jw); g.drawImage(gbWl('head'), hx - 55, hy - 50);
  if (mg > 0.3 && lit) gbcAdd(() => { g.globalAlpha = firing ? (fl ? 0.55 : 0.4) : mg * 0.35; g.drawImage(sp.jaw, hx - 50 + jx, hy + 34 + jw); g.globalAlpha *= 0.5; g.drawImage(gbWl('head'), 0, 70, 110, 42, hx - 55, hy + 20, 110, 42); });
  if (GB.pn.head.flash > 0 || (hot && S.flash > 0)) gbcAdd(() => { g.globalAlpha = 0.55; g.drawImage(gbWl('head'), hx - 55, hy - 50); g.drawImage(sp.jaw, hx - 50 + jx, hy + 34 + jw); });
  /* light in the great crack */
  if (lit && (ph > 0 || beam > 0.3)) { const c = firing || ph > 1 ? '#ffd27a' : col; for (let i = 1; i < GBC_CRACK.length; i++) if (hash(i, floor(t * 10)) > 0.25) line(g, hx - 55 + GBC_CRACK[i - 1][0], hy - 50 + GBC_CRACK[i - 1][1], hx - 55 + GBC_CRACK[i][0], hy - 50 + GBC_CRACK[i][1], c, 1); }
  /* the eyes burn far back in the sockets: they narrow before a blow and flare with it */
  { const nh = alive().length ? near({ x: hp[0] }) : null, look = nh ? clamp((nh.x - hp[0]) / 40, -3, 3) : 0, e = C.eye, k = C.eyeK, c0 = hot ? '#ffffff' : col, c1 = hot ? '#ffffff' : GBC.EYE2[ph], bl = (t * 0.37 % 1) < 0.03 && !C.atk;
    for (const s of [-1, 1]) { const ex = hx + s * 15, ey = hy + 11; if (e <= 0.02) continue; if (e < 0.5 || bl || k < -0.85) { g.fillStyle = GBC.DK[ph]; g.fillRect(ex - 3 + round(look), ey, 6, 1); continue; }
      const hh = k < -0.3 ? 2 : k > 0.5 ? 6 : 4, w = k > 0.5 ? 12 : 10; g.fillStyle = GBC.DK[ph]; g.fillRect(ex - w / 2 + round(look * 0.6), ey - hh / 2, w, hh); g.fillStyle = c0; g.fillRect(ex - w / 2 + 2 + round(look * 0.8), ey - hh / 2 + (hh > 2 ? 1 : 0), w - 4, max(1, hh - 2)); g.fillStyle = c1; g.fillRect(ex - 1 + round(look), ey - 1 + (hh > 2 ? 0 : 1), 3, hh > 2 ? 2 : 1);
      if (k > 0.5) { gbFlame(ex + s * 6, ey - 3, 4 + ph, s * 2.2, GBC.DK[ph], c0, c1); gbFlame(ex + s * 2, ey - 3, 2 + ph, s * 1.3 + 2, GBC.DK[ph], c0, c1); } glow(ex, ey, 10 + ph * 3 + (k > 0.5 ? 6 : 0), ph > 1 ? 'rgba(255,90,40,0.9)' : 'rgba(255,190,110,0.9)', k > 0.5 ? 0.6 : 0.4); } }
  if (lit) GBC_CANDLES.head.forEach(([x, y, hh], i) => gbFlame(hx - 55 + x + 1, hy - 50 + y - hh - 1, 3, i * 2.3 + 1));
  g.restore();
  /* flare at the mouth while the beam burns */
  if (firing) { const m = gbcMouth(C), X = round(m[0] - cx), Y = round(m[1]) + 4; g.fillStyle = GBC.DK[ph]; g.fillRect(X - 20, Y - 6, 40, 12); g.fillRect(X - 14, Y - 10, 28, 20); g.fillStyle = col; g.fillRect(X - 16 - fl * 2, Y - 4, 32 + fl * 4, 8); g.fillRect(X - 10, Y - 8, 20, 16); g.fillStyle = '#ffffff'; g.fillRect(X - 9, Y - 3, 18, 6); g.fillRect(X - 5, Y - 6 - fl, 10, 12 + fl * 2); glow(X, Y, 44, 'rgba(255,170,80,0.9)', 0.55); }
  for (const a of arms) { const h = a[6]; gflLimb('cF' + h.s, a[2], a[3], a[4], a[5], 20, 16, 1, { sq: 4, pat: gbcMason }, sp.p32, GB.pn[h.pn].flash > 0);
    const ux = a[4] - a[2], uy = a[5] - a[3], d = hypot(ux, uy) || 1, wx = a[4] - ux / d * 12, wy = a[5] - uy / d * 12 + 12; gbChainLive(wx, wy, wx + sin(h.ca) * 18, wy + cos(h.ca) * 18, 0, false, 0); }
  /* what the fight leaves on the floor */
  for (const d of C.decals) { const X = round(zx + d.x - cx), n = d.sm ? 3 : 6; if (d.t < 1 && (floor(t * 10) & 1)) continue; g.fillStyle = '#05060e'; for (let i = 0; i < n; i++) { const k = hash(d.x | 0, i), s = i & 1 ? 1 : -1, l = round((d.sm ? 5 : 9) + k * (d.sm ? 6 : 16)); g.fillRect(X + (s > 0 ? 2 : -l - 2), GY - 1 - (i % 3), l, 1); g.fillRect(X + s * (l + 2) - 1, GY - 3 - (i % 3), 2, 2); } g.fillRect(X - 3, GY - 3, 6, 3); }
  for (const s of C.scorch) { g.fillStyle = s.t < 0.2 ? '#ffffff' : s.t < 0.7 ? '#ffd27a' : s.t < 1.5 ? '#ff7a2a' : s.t < 2.8 ? '#a8300c' : '#2a0a0a'; g.fillRect(round(zx + s.x - cx) - 1, GY - 2, 4, 2); if (s.t < 1.5 && hash(s.x | 0, floor(t * 12)) > 0.7) g.fillRect(round(zx + s.x - cx), GY - 4, 1, 2); }
  g.drawImage(sp.rubble, X0, GY - 18);
}
function gbcRock(X, Y, r) { const S = GBR[0]; X = round(X); Y = round(Y); g.fillStyle = S[0]; g.fillRect(X - 8, Y - 12, 16, 13); g.fillRect(X - 6, Y - 14, 11, 2); g.fillStyle = S[3]; g.fillRect(X - 7, Y - 11, 14, 11); g.fillRect(X - 5, Y - 13, 9, 2); g.fillStyle = S[5]; g.fillRect(X - 7, Y - 11, 8, 4); g.fillRect(X - 5, Y - 13, 6, 2); g.fillStyle = S[7]; g.fillRect(X - 6, Y - 11, 4, 1); g.fillStyle = S[1]; g.fillRect(X + 2, Y - 5, 5, 5); g.fillRect(X - 2 + (r | 0) % 3, Y - 8, 1, 5); }
/* the beam: a white core in a body of fire that narrows toward the floor, its edge torn and crackling */
function gbcBeam(m, e, cx, ph, k) { const t = GB.rt, f = floor(t * 30), col = GBC.EYE[ph], n = 9, mx = m[0] - cx, my = m[1] + 4, ex = e[0] - cx, ey = e[1], P = u => [mx + (ex - mx) * u, my + (ey - my) * u];
  for (const [c, w0, w1, j] of [[GBC.DK[ph], 17, 9, 3], [col, 11, 6, 2], [GBC.EYE2[ph], 7, 3, 1], ['#ffffff', 4, 2, 0]]) for (let i = 0; i < n; i++) { const a = P(i / n), b = P((i + 1) / n), w = max(1, round((w0 + (w1 - w0) * (i + 0.5) / n + (hash(i + j * 7, f) - 0.5) * j * 2) * k)); line(g, a[0], a[1], b[0], b[1], c, w); }
  if (k < 1) return; const dx = ex - mx, dy = ey - my, d = hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  for (let i = 0; i < 4; i++) { const u = hash(i, f) * 0.9, s = hash(i + 4, f) < 0.5 ? -1 : 1; let p = P(u), q; p = [p[0] + nx * s * 5, p[1] + ny * s * 5]; for (let j = 0; j < 3; j++) { q = [p[0] + dx / d * 7 + nx * s * (hash(i * 3 + j, f) - 0.3) * 9, p[1] + dy / d * 7 + ny * s * (hash(i * 3 + j, f) - 0.3) * 9]; line(g, p[0], p[1], q[0], q[1], j & 1 ? col : '#ffffff', 1); p = q; } } }
function gbcFront(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C) return; const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, on = floor(t * 12) & 1, col = GBC.EYE[ph];
  if (C.fire > 0) for (const s of [-1, 1]) for (let x = 186; x < 236; x += 5) { const k = hash(x, s + 3); if (C.fire < 1 && (floor(t * 10 + k * 7) & 1)) continue; flame(round(zx + s * x - cx), GY, round((1 + k * 2.5) * min(1, C.fire + 0.3)), '#a8300c', '#ffa03a', '#fff6d8'); }
  if (C.fire > 0 && C.fire < 1) for (const s of [-1, 1]) gbtRake(round(zx + (s < 0 ? -236 : 184) - cx), round(zx + (s < 0 ? -184 : 236) - cx), GY, -s, C.fire, 9, 0, 3);
  if (a && a.type === 'sweep') { const hxp = round(zx + C.hands[a.hi].x - cx), go_ = a.st === 'go', l = a.dir > 0 ? max(X0, go_ ? hxp : X0) : X0, r = a.dir > 0 ? X0 + 472 : min(X0 + 472, go_ ? hxp : X0 + 472), u = go_ ? 1 : a.t / a.T, rem = go_ ? 9 : a.T - a.t;
    if (r - l > 8) { if (a.hi) { gbtWind(l, r, GY - 100, GY - 44, a.dir, u, rem, 2, 5); for (const p of gbPL()) if (p.gb) gbtEmber(round(p.x - p.w / 2 - cx), p.y, p.w, 2); } else gbtRake(l, r, GY, a.dir, u, rem, 2, 5); } }
  if (a && a.type === 'slam' && (a.st === 'tele' || a.st === 'drop')) { const X = round(zx + a.x - cx), dr = a.st === 'drop'; gbtMark(X, GY, 33, dr ? 1 : a.t / a.T, dr ? 0 : a.T - a.t, 2, 9, { sh: 1 }); if (!dr) gbtGrit(X, C.hands[a.hi].y, GY, 26, 9, GBR[0][6]); }
  if (a && a.type === 'toll' && a.st === 'tele') { const u = a.t / a.T, rem = a.T - a.t, X = round(zx - cx); gbtMark(X, GY, 44, u, rem, 2, 14, { sh: 1 }); gbtRake(X + 44, X0 + 452, GY, 1, u, rem, 2, 15); gbtRake(X0 + 20, X - 44, GY, -1, u, rem, 2, 16); }
  if (a && a.type === 'beam') { const B = gbcBeamEnd(C, a.x), m = B[0], e = B[1];
    if (a.st === 'tele') { const u = a.t / a.T, rem = a.T - a.t, w = u < 0.4 ? 1 : u < 0.8 ? 2 : 3; gbtRake(X0 + 20, X0 + 452, GY, a.dir, u, rem, 2, 11); if (u > 0.12 && (u > 0.8 || on)) { line(g, m[0] - cx, m[1], e[0] - cx, e[1], GBT.P[2][0], w + 2); line(g, m[0] - cx, m[1], e[0] - cx, e[1], rem < GBT.NOW ? '#ffffff' : GBT.P[2][w], w); } gbtMark(round(e[0] - cx), e[1], 9, u, rem, 2, 12); }
    else { gbcBeam(m, e, cx, ph, 1); const ex = round(e[0] - cx), ey = e[1], f = floor(t * 30);
      /* where it lands: molten floor, a churning burst, light thrown along the stone */
      g.fillStyle = 'rgba(255,150,60,0.22)'; g.fillRect(ex - 64, ey - 1, 128, 2); g.fillStyle = 'rgba(255,190,110,0.3)'; g.fillRect(ex - 34, ey - 2, 68, 3);
      g.fillStyle = GBC.DK[ph]; g.fillRect(ex - 17, ey - 4, 35, 4); g.fillRect(ex - 9, ey - 12, 19, 12); g.fillStyle = col; g.fillRect(ex - 14, ey - 3, 29, 3); g.fillRect(ex - 7, ey - 10, 15, 10); g.fillStyle = '#ffffff'; g.fillRect(ex - 9, ey - 2, 19, 2); g.fillRect(ex - 3, ey - 7 - (on ? 3 : 0), 7, 7);
      for (let i = 0; i < 6; i++) { const an = -PI * (0.08 + 0.84 * hash(i, f)), l = 8 + hash(i + 9, f) * 16; line(g, ex + cos(an) * 6, ey - 3 + sin(an) * 6, ex + cos(an) * l, ey - 3 + sin(an) * l, i & 1 ? col : '#ffffff', 1); } glow(ex, ey - 4, 38, 'rgba(255,170,80,0.9)', 0.55); } }
  if (C.out && GB.stage === 'fight') { const B = gbcBeamEnd(C, C.out.x); gbcBeam(B[0], B[1], cx, ph, max(0.12, C.out.t / C.out.T) * 0.9); }
  for (const r of C.rocks) { const X = round(zx + r.x - cx), u = clamp(1 - r.warn / r.w0, 0, 1), w = round(5 + u * 7); gbtMark(X, GY, 12, u, r.warn > 0 ? r.warn + 0.4 : (r.y > GY - 46 ? 0 : 9), 2, 30 + (r.x | 0), { sh: 1 }); if (r.warn <= 0) { gbcRock(X, r.y, r.r); g.fillStyle = GBR[0][5]; g.fillRect(X - 3, round(r.y) - 24, 1, 8); g.fillRect(X + 3, round(r.y) - 30, 1, 10); } }
  /* the sound of the bell, seen */
  for (const r of C.rings) { if (r.t < 0) continue; const u = r.t / r.max; if (u > 0.7 && on) continue; gbcRing(zx + r.x - cx, r.y, 8 + r.r * (1 - (1 - u) * (1 - u)), r.c ? '#ffffff' : u < 0.4 ? '#fff6d8' : '#ffd27a', r.c ? '#ffd27a' : '#8a4a1a', u < 0.35 ? 44 : u < 0.7 ? 30 : 18); }
  /* the hands work in front of the heroes */
  g.save(); g.beginPath(); g.rect(X0 - 20, 0, 512, GY + 1); g.clip();
  ghDrawAll(C, sp.hands, cx, '#05060e', '#50aaff');
  g.restore();
  gbtFx(cx);
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) gbWeak(p.px - cx, p.py, p.w, p.h);
  if (C.shaft > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = C.shaft * (0.85 + 0.15 * sin(t * 1.1)); g.drawImage(sp.shafts, X0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}

/* Gravvakten's arms: coursed grave stone. Blocks with mortar between the courses, the upright joints staggered, a gold band at the wrist */
const GCP = [null, '#05060e', '#161c36', '#344064', '#6f7ea0', '#c6d0e2', '#1c0e04', '#7a5a20', '#c8963c', '#ffe6a0', '#ffffff'];
const gbcMason = (al, s, r, len, t) => { if (al > len - 13 && al < len - 5) return gfQ(6, al > len - 7 ? 1 : al < len - 11 ? 3 : t === 1 ? 1 : 2); const k = floor(al / 15), q = al - k * 15; if (q < 1.2) return gfQ(1, 0); if (q < 2.4 && t > 1) return gfQ(1, min(4, t + 1)); const j = s - ((k & 1) ? r * 0.3 : -r * 0.25); if (j > 0 && j < 1.2) return gfQ(1, 0); if (j >= 1.2 && j < 2.2 && t === 2) return gfQ(1, 3); return (k * 7 + floor(s / 5)) % 9 === 0 && t === 2 && q > 5 && q < 9 ? gfQ(1, 1) : -1; };

/* ================= HEDENS BÖDEL: the hangman of the moor. A hooded colossus grown together with the hanging oak;
   a gallows beam lies across his shoulders and the great blade swings from the tree on its chain ================= */
/* materials here: 0 burlap, 1 leather, 2 rope and bone, 3 iron, 4 oak wood, 5 void */
const GBM = [
  ['#07090a', '#12181a', '#222b2a', '#3a4640', '#566355', '#77836a', '#9aa382', '#bfc49e', '#e2e2c0'],
  ['#070504', '#140c08', '#24150d', '#3a2314', '#55351e', '#73492a', '#93643c', '#b58454', '#d8a878'],
  ['#0c0a08', '#221c14', '#40362a', '#665840', '#8e7c5a', '#b4a078', '#d6c69c', '#f0e6c4'],
  ['#030306', '#090a12', '#12141f', '#1e2132', '#30354a', '#4a5068', '#6e7690', '#9aa2b8', '#c8d0e0'],
  ['#040605', '#0a100e', '#141d19', '#212d26', '#324036', '#48584a', '#62725f', '#84927a'],
  ['#020206', '#020206']];
const GBM_HAND = [GBM[1], GBM[3], GBM[2], GBM[3], GBM[4], GBM[5]];
function gbmStitch(X, x0, y0, x1, y1, c0, c1) { const d = hypot(x1 - x0, y1 - y0), n = max(1, floor(d / 5)), nx = -(y1 - y0) / d, ny = (x1 - x0) / d; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; line(X, x - nx * 2, y - ny * 2, x + nx * 2, y + ny * 2, c0); gbPx(X, x - nx * 2, y - ny * 2, 1, 1, c1); } }
/* the lantern he hangs his victims by the light of: this is where he can be hurt */
function gbmLantern() { const S = gbScene(30, 44), A = (mt, sd, o) => S.add(mt, 0, 0, 30, 44, sd, o);
  A(3, gbBB((x, y) => abs(hypot(x - 15, y - 5) - 4) - 1.8, 8, 0, 22, 11), { bev: 2, zb: 4 }); A(3, (x, y) => max(abs(x - 15) - (2 + (y - 9) * 1.5), 9 - y, y - 16), { bev: 2.5, zb: 5 }); A(3, gbBox(15, 17, 12.5, 1.8, 1), { bev: 1.5, zb: 7 });
  A(5, gbBox(15, 28, 9.5, 10, 1)); for (const x of [5.5, 15, 24.5]) A(3, gbBox(x, 28, 1.5, 10.5, 0.5), { bev: 1.5, zb: 6 }); A(3, gbBox(15, 39.5, 12.5, 2.2, 1), { bev: 1.5, zb: 7 }); A(3, gbBox(15, 42.5, 6, 1.5, 0.5), { bev: 1, zb: 5 });
  return gbShade(S, { ramps: [GBM[0], GBM[1], GBM[2], ['#06060a', '#14141e', '#262838', '#3c4056', '#5a607a', '#8088a0', '#b0b8cc'], GBM[4], GBM[5]], k: 0.34, amb: 0.48, ulc: GBC_WARM, ul: () => 0.8 }); }
/* one of the hanged, for the ropes that sway */
function gbmHanged(v) { const c = mk(16, 34), X = c.getContext('2d'), Bu = GBM[0], Ro = GBM[2]; gbPx(X, 7, 0, 1, 6, Ro[3]); gbPx(X, 5, 5, 5, 6, Bu[0]); gbPx(X, 6, 5, 4, 5, Bu[v ? 4 : 3]); gbPx(X, 6, 5, 2, 2, Bu[6]); gbPx(X, 5, 10, 6, 1, Ro[4]);
  gbPx(X, 3, 11, 9, 13, Bu[0]); gbPx(X, 4, 11, 7, 12, Bu[v ? 3 : 2]); gbPx(X, 4, 11, 2, 10, Bu[5]); gbPx(X, 3, 12, 1, 9, Bu[0]); gbPx(X, 11, 12, 1, 10, Bu[0]); gbPx(X, 4, 23, 3, 9, Bu[0]); gbPx(X, 8, 23, 3, 8, Bu[0]); gbPx(X, 5, 23, 1, 8, Bu[3]); gbPx(X, 9, 23, 1, 7, Bu[2]); gbPx(X, 4, 31, 3, 2, Ro[1]); gbPx(X, 8, 30, 3, 2, Ro[1]); return c; }
/* the hill of the hanged behind the arena and the dead oak whose boughs fill the sky. Returns the picture and the places a bough can burn or hold a rope */
function gbmScene() { const w = 472, h = 214, c = mk(w, h), X = c.getContext('2d'), Wo = GBM[4], MO = typeof MOOR !== 'undefined' ? MOOR : ['#020507', '#050b0e', '#091416', '#0e1f21', '#14302f', '#1c4340', '#275a53', '#357466', '#4a917a'], pts = []; let sd = 23; const r = () => { sd = (sd * 16807 + 7) % 2147483647; return sd / 2147483647; };
  const limb = (x, y, an, len, wd, dep) => { const n = max(3, floor(len / 4)); for (let i = 0; i < n; i++) { const ww = max(1, wd * (1 - i / n * 0.45)), nx = x + cos(an) * 4, ny = y + sin(an) * 4, hw = ww / 2; gbPx(X, x - hw - 1, y - hw - 1, ww + 2, ww + 2, Wo[0]); x = nx; y = ny; an += (r() - 0.5) * 0.3 + (sin(an) > -0.2 ? -0.02 * sign(cos(an)) * 0 : 0); } };
  /* two passes so that outlines never cut across wood: first dark, then the lit body */
  const tree = pass => { sd = 23; const seg = (x, y, an, len, wd, dep) => { const n = max(3, floor(len / 4)); for (let i = 0; i < n; i++) { const ww = max(1, round(wd * (1 - i / n * 0.5))), hw = ww / 2; if (pass === 0) gbPx(X, x - hw - 1, y - hw - 1, ww + 2, ww + 2, Wo[0]); else { gbPx(X, x - hw, y - hw, ww, ww, Wo[dep > 1 ? 2 : 3]); if (ww > 2) { gbPx(X, x - hw, y - hw, max(1, ww - 2), max(1, round(ww * 0.4)), Wo[dep > 1 ? 4 : 5]); gbPx(X, x - hw, y - hw, max(1, round(ww * 0.4)), 1, Wo[6]); gbPx(X, x - hw + 1, y + hw - 1, ww - 1, 1, Wo[1]); } if (ww > 5 && r() < 0.3) gbPx(X, x - hw + 2 + r() * (ww - 4), y - hw + 2, 1, ww - 3, Wo[1]); else r(); if (pass === 1 && dep < 2 && i % 5 === 2 && y < 120) pts.push([round(x), round(y + hw)]); }
          x += cos(an) * 4; y += sin(an) * 4; an += (r() - 0.5) * 0.28; if (y < 6) an = abs(an) < PI / 2 ? 0.15 : PI - 0.15; }
        if (dep < 3 && wd > 2.5) { const k = dep === 0 ? 3 : 2; for (let j = 0; j < k; j++) seg(x, y, an + (j - (k - 1) / 2) * 0.75 + (r() - 0.5) * 0.3, len * (0.5 + r() * 0.25), wd * 0.6, dep + 1); } else if (pass === 1) { for (let j = 0; j < 3; j++) line(X, x, y, x + cos(an + (j - 1) * 0.7) * (6 + r() * 6), y + sin(an + (j - 1) * 0.7) * (6 + r() * 6), Wo[j ? 2 : 4]); } };
    for (let y = 214; y > 30; y -= 4) { const ww = 58 - (214 - y) * 0.08; if (pass === 0) gbPx(X, 236 - ww / 2 - 1, y, ww + 2, 4, Wo[0]); else { gbPx(X, 236 - ww / 2, y, ww, 4, Wo[2]); gbPx(X, 236 - ww / 2, y, ww * 0.3, 4, Wo[4]); gbPx(X, 236 - ww / 2, y, 2, 4, Wo[5]); } }
    seg(214, 60, PI + 0.42, 150, 20, 0); seg(258, 60, -0.42, 150, 20, 0); seg(220, 44, PI + 0.95, 90, 14, 1); seg(252, 44, -0.95, 90, 14, 1); seg(210, 90, PI + 0.1, 170, 13, 1); seg(262, 90, -0.1, 170, 13, 1); };
  tree(0); tree(1);
  /* the far hanged, small and still */
  for (let i = 0; i < 9; i++) { const p = pts[floor(r() * pts.length)]; if (!p || abs(p[0] - 236) < 110) continue; const L = 14 + r() * 26; gbPx(X, p[0], p[1], 1, L, GBM[2][2]); gbPx(X, p[0] - 2, p[1] + L, 5, 4, Wo[0]); gbPx(X, p[0] - 3, p[1] + L + 4, 7, 9, Wo[0]); gbPx(X, p[0] - 2, p[1] + L + 5, 2, 7, Wo[3]); gbPx(X, p[0] - 2, p[1] + L + 13, 2, 5, Wo[0]); gbPx(X, p[0] + 1, p[1] + L + 13, 2, 4, Wo[0]); }
  /* the ridge: a dark swell of ground with gallows and markers along its back, rim-lit by the storm */
  const top = x => 176 - 20 * exp(-(((x - 236) / 170) ** 2)) + sin(x * 0.05) * 3 + (fbm(x * 0.06, 2) - 0.5) * 10;
  for (let x = 0; x < w; x++) { const y0 = round(top(x)); gbPx(X, x, y0, 1, h - y0, MO[1]); gbPx(X, x, y0, 1, 1, MO[5]); gbPx(X, x, y0 + 1, 1, 2 + (hash(x, 9) < 0.4 ? 2 : 0), MO[3]); if (hash(x, 4) < 0.35) gbPx(X, x, y0 - 1 - floor(hash(x, 5) * 3), 1, 3, hash(x, 6) < 0.5 ? MO[4] : MO[2]); for (let y = y0 + 4; y < h; y++) if (fbm(x * 0.08, y * 0.16) > 0.56 + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.1) gbPx(X, x, y, 1, 1, MO[2]); }
  for (const [gx, hh, s] of [[40, 54, 1], [96, 40, -1], [382, 44, 1], [436, 58, -1]]) { const y0 = round(top(gx)); gbPx(X, gx - 2, y0 - hh, 5, hh + 2, Wo[0]); gbPx(X, gx - 1, y0 - hh, 2, hh, Wo[3]); gbPx(X, gx - 1, y0 - hh, 1, hh, Wo[5]); gbPx(X, s > 0 ? gx : gx - 22, y0 - hh - 1, 24, 5, Wo[0]); gbPx(X, s > 0 ? gx : gx - 21, y0 - hh, 22, 2, Wo[4]); line(X, gx, y0 - hh + 12, gx + s * 10, y0 - hh + 2, Wo[0], 2);
    const rx = gx + s * 18, L = 8 + (gx % 9); gbPx(X, rx, y0 - hh + 3, 1, L, GBM[2][3]); gbPx(X, rx - 2, y0 - hh + 3 + L, 5, 4, Wo[0]); gbPx(X, rx - 3, y0 - hh + 7 + L, 7, 10, Wo[0]); gbPx(X, rx - 2, y0 - hh + 8 + L, 2, 8, MO[4]); gbPx(X, rx - 2, y0 - hh + 17 + L, 2, 5, Wo[0]); gbPx(X, rx + 1, y0 - hh + 17 + L, 2, 4, Wo[0]); }
  for (let i = 0; i < 16; i++) { const gx = 14 + i * 29 + round(hash(i, 14) * 12); if (abs(gx - 236) < 80) continue; const y0 = round(top(gx)), t = hash(i, 15) < 0.5; gbPx(X, gx - 1, y0 - 10, 4, 11, Wo[0]); gbPx(X, gx, y0 - 9, 1, 9, MO[4]); if (t) { gbPx(X, gx - 4, y0 - 8, 10, 4, Wo[0]); gbPx(X, gx - 3, y0 - 7, 8, 1, MO[4]); } else gbPx(X, gx - 1, y0 - 12, 4, 3, MO[3]); }
  /* ground mist in hard bands */
  for (let y = 178; y < h; y++) for (let x = 0; x < w; x++) { const v = fbm(x * 0.03, y * 0.2 + 5) + (y - 178) / 90; if (v > 0.74 + (BAYER[(x & 3) + (y & 3) * 4] / 16) * 0.2) gbPx(X, x, y, 1, 1, v > 0.95 ? MO[4] : MO[3]); }
  const ropes = [-178, -122, 118, 184].map(rx => { let best = null; for (const p of pts) if (!best || abs(p[0] - 236 - rx) < abs(best[0] - 236 - rx)) best = p; return [best[0] - 236, best[1]]; });
  return { img: c, pts: pts.filter((p, i) => i % 2 === 0 && abs(p[0] - 236) > 30), ropes }; }



/* ================= HEDENS BÖDEL: the fight =================
   The blade is the heart of it: it swings as a true pendulum that has to be jumped (low) or stood under (high), and it falls like a guillotine.
   Nooses and lightning chase the heroes between the blade's passes. His hands and his lantern are where he can be hurt. */
const GBMC = { EYE: ['#8fe8b8', '#d8f08a', '#ff8a3a'], EYE2: ['#f0fff0', '#ffffd8', '#ffe0a0'], DK: ['#1c5a48', '#5a6a1a', '#8a2a0a'], TH: 1.15, LLO: 236, LHI: 192, PY: -30, HY: 94,
  DECK: [['pend', 'drop', 'noose', 'drop', 'pend', 'noose'], ['pend', 'drop', 'bolt', 'noose', 'pendHi', 'drop', 'bolt', 'pend'], ['pend', 'bolt', 'drop', 'pendHi', 'noose', 'bolt', 'drop', 'pend']],
  GAP: [1.2, 0.9, 0.6], TK: [1, 0.88, 0.75], REST: [1.7, 1.5, 1.25], NP: [2, 3, 4], ND: [1, 2, 2], NN: [3, 4, 5], NB: [3, 4, 5] };
GBDEF.hangman = GBDEF.moor = { name: 'HEDENS BÖDEL', sub: 'HAN SOM HÄNGDE DE SISTA LEVANDE', hp: 125, introT: 4.2, deathT: 6.6, talk: null, plats: [[119, 46, 70]],
  plat(p, x0, y) { const O = GBM[4], I = GBM[3], b = GY - y; for (const sx of [x0 + 5, x0 + p.w - 9]) { g.fillStyle = O[0]; g.fillRect(sx - 1, y + 5, 6, b - 5); g.fillStyle = '#5a3a22'; g.fillRect(sx, y + 5, 4, b - 5); g.fillStyle = '#b58454'; g.fillRect(sx, y + 5, 1, b - 5); g.fillStyle = O[1]; g.fillRect(sx + 3, y + 5, 1, b - 5); }
    line(g, x0 + 8, y + 9, x0 + p.w - 9, GY - 4, O[0], 4); line(g, x0 + 8, y + 9, x0 + p.w - 9, GY - 4, '#5a3a22', 2); line(g, x0 + p.w - 9, y + 9, x0 + 8, GY - 4, O[0], 4); line(g, x0 + p.w - 9, y + 9, x0 + 8, GY - 4, '#3c2616', 2);
    g.fillStyle = O[0]; g.fillRect(x0 - 3, y - 1, p.w + 6, 8); g.fillStyle = '#73492a'; g.fillRect(x0 - 2, y, p.w + 4, 6); g.fillStyle = '#d2a66e'; g.fillRect(x0 - 2, y, p.w + 4, 1); g.fillStyle = '#3c2616'; g.fillRect(x0 - 2, y + 4, p.w + 4, 2); for (let x = x0 + 6; x < x0 + p.w; x += 11) { g.fillStyle = O[1]; g.fillRect(x, y + 1, 1, 5); g.fillStyle = I[6]; g.fillRect(x + 3, y + 2, 1, 1); }
    g.fillStyle = O[0]; g.fillRect(x0 + p.w / 2 - 2, y + 6, 5, 9); g.fillStyle = GBM[2][5]; g.fillRect(x0 + p.w / 2 - 1, y + 6, 3, 8); g.fillRect(x0 + p.w / 2 - 3, y + 14, 7, 1); }, dust: ['#73492a', '#b58454', '#24150d'],
  bake: [s => { const sc = gbmScene(); s.scene = sc.img; s.pts = sc.pts; s.ropes = sc.ropes; s.p32 = gflPal(GMP); }, s => { s.gal = gbmGallows(); }, s => { s.torso = gbmTorso(); }, s => { s.head = gbmHead(); s.lan = gbmLan64(gbmLantern()); s.hang = [gbmHanged(0), gbmHanged(1)]; }, s => { s.hands = ghSkins(1); }, s => { s.head1 = gbmHeadW(s.head, 1); s.head2 = gbmHeadW(s.head, 2); }, s => { s.torso1 = gbmTorsoW(s.torso, 1); s.torso2 = gbmTorsoW(s.torso, 2); },
    s => { for (let k = -18; k <= -10; k++) s['bl' + k] = gbmBlade(k); }, s => { for (let k = -9; k <= -1; k++) s['bl' + k] = gbmBlade(k); }, s => { for (let k = 0; k <= 9; k++) s['bl' + k] = gbmBlade(k); }, s => { for (let k = 10; k <= 18; k++) s['bl' + k] = gbmBlade(k); }],
  init() { const mkH = s => ({ s, x: s * 196, y: GY + 90, tx: s * 196, ty: GY + 90, k: 5, pose: 'open', fl: s < 0, open: false, restT: 0, busy: 0, ctrl: false, floor: false, ca: 0, cv: 0, mvx: 0, jit: 0, lp: 'open', ct: 0, sl: 0, up: 0, fell: 0, pn: gbPart(s < 0 ? 'handL' : 'handR', 22, 38, 0.8).gname });
    GB.c = { hands: [mkH(-1), mkH(1)], head: { x: 0, y: 106, vx: 0, vy: 0, tx: 0, ty: 106, tilt: 0, tv: 0, down: 0, landed: 0, pn: gbPart('head', 34, 70, 2).gname }, core: { low: 0, restT: 0, ang: 0, av: 0, gone: 0, pn: gbPart('core', 14, 34, 1.6).gname },
      bl: { px: 0, L: 236, th: 1.12, side: 1, mode: 'rest', gone: 0 }, F: [], fires: [], sway: 0, sv: 0, tsway: 0, dip: 0, dv: 0, rise: 180, eye: 0, eyeK: 0, teye: 0, atk: null, gap: 1.2, deck: [], di: 0, next: '', trans: null, stag: 0, need: GB.S.max * 0.14, stagT: 0, burn: 0, zap: 0, addCd: 6, reveal: 0, sink: 0, boomT: 0, tgtI: 0, last: '',
      decals: [], rings: [], toll: 0, trem: 0, dustT: 1, i0: 0, i1: 0, d0: 0, d1: 0, seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.hang = null; C.atk = null; C.F = []; C.fires = []; C.trans = null; C.stagT = 0; C.bl.mode = 'rest'; for (const h of C.hands) { h.ctrl = false; h.restT = 0; h.open = false; } C.core.restT = 0; C.head.down = 0; },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n === 'handL' || n === 'handR') { C.stag += dealt; const h = C.hands[n === 'handL' ? 0 : 1]; h.jit = 0.14; for (let i = 0; i < (heavy ? 9 : 4); i++) part(e.px + rnd(-14, 14), e.py - rnd(8, 40), dir * rnd(20, 120), -rnd(20, 140), rnd(0.4, 0.9), GBM[1][3 + floor(random() * 4)], { g: 620, s: 1 + floor(random() * 2) }); noise(0.12, 300, 0.3); }
    else if (n === 'head') { C.head.vy -= heavy ? 60 : 30; C.head.tv += dir * (heavy ? 1.8 : 0.9); for (let i = 0; i < (heavy ? 12 : 6); i++) part(e.px + rnd(-20, 20), e.py - rnd(20, 70), dir * rnd(10, 90), -rnd(10, 90), rnd(0.5, 1.1), GBM[0][4 + floor(random() * 4)], { g: 300, s: 1 + floor(random() * 2) }); noise(0.15, 180, 0.35); }
    else { C.core.av += dir * (heavy ? 8 : 5); sparks(e.px, e.py - 18, heavy ? 12 : 6, '#ffb04a'); tone(520, 420, 0.25, 0.12, 'triangle'); for (let i = 0; i < 4; i++) part(e.px + rnd(-6, 6), e.py - 18, rnd(-50, 50), -rnd(20, 120), rnd(0.4, 0.8), '#ffd27a', { add: 1, g: 300 }); }
    C.sv += dir * (heavy ? 60 : 24); C.dv += heavy ? 30 : 12; },
  sync() { const S = GB.S; if (S.phase >= 2) plats = plats.filter(p => !p.gb); try { $('boss').textContent = S.phase === 2 ? 'HEDENS BÖDEL · STORMEN' : S.phase === 3 ? 'HEDENS BÖDEL · TRÄDET BRINNER' : 'HEDENS BÖDEL'; } catch (e) { } },
  hush(u, dt) { const C = GB.c; C.eye = max(0.3, 1 - u * 0.7); C.teye = -1; C.trem = 0; C.tsway = 0; C.head.tx = 0; C.head.ty = GBMC.HY + 6 + u * 10; for (const h of C.hands) { h.pose = 'open'; h.tx = h.x; h.ty = min(GY, h.y + dt * 14); h.k = 3; } gbmMove(dt); },
  intro(t, dt) { gbmIntro(t, dt); }, upd(dt) { gbmUpd(dt); }, death(t, dt) { gbmDeath(t, dt); }, back(cx) { gbmBack(cx); }, front(cx) { gbmFront(cx); } };
const gbmLive = C => C.eye > 0.05 ? 1 : 0;
function gbmBreath(C, lag) { return sin(GB.rt * 1.05 - (lag || 0)) * gbmLive(C); }
function gbmHeadPos(C) { return [GB.zx + C.head.x + C.sway * 0.7, C.head.y + C.rise * 0.9 + C.dip * 0.6 + gbmBreath(C, 0.7) * 2.4]; }
function gbmMount(C) { const p = gbmHeadPos(C); return [p[0] - 33, p[1] + 58]; }
function gbmCorePos(C) { const m = gbmMount(C), l = 22 + C.core.low * 22; return [m[0] + 33 * gbSm(C.core.low) + sin(C.core.ang) * l, min(GY - 22, m[1] + cos(C.core.ang) * l)]; }
/* where the blade's edge is right now: [x, y of the lowest point of the edge] in world space */
function gbmBladePos(C) { const b = C.bl; return [GB.zx + b.px + sin(b.th) * b.L, GBMC.PY + cos(b.th) * b.L]; }
function gbmMove(dt) { const C = GB.c, S = GB.S, zx = GB.zx, P = GB.pn, bl = C.bl; C.slump = (C.slump || 0) + ((C.head.down ? 1 : 0) - (C.slump || 0)) * min(1, dt * 7);
  for (const h of C.hands) { const x0 = h.x, hp_ = P[h.pn];
    if (h.restT > 0) { h.restT -= dt; if (h.restT <= 0) { if (h.floor) { const wx = zx + h.x; try { rubble(wx, GY - 2, GY - 14, 8, 0); } catch (e) { } dust(wx, 8); noise(0.25, 220, 0.4); C.decals.push({ x: h.x, t: 9 }); for (let i = 0; i < 10; i++) part(wx + rnd(-20, 20), GY - rnd(2, 20), rnd(-60, 60), -rnd(60, 190), rnd(0.5, 1), i & 1 ? '#1c4340' : '#0e1f21', { g: 640, s: 1 + floor(random() * 2) }); }
        h.open = false; h.floor = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = h.s * 196; h.ty = 140; h.k = 4; h.busy = 0.7; } } else if (h.busy > 0) h.busy -= dt;
    if (!h.ctrl) { h.x += (h.tx - h.x) * min(1, dt * h.k); h.y += (h.ty - h.y) * min(1, dt * h.k); }
    if (h.pose !== h.lp) { h.ct = 0.1; h.lp = h.pose; } if (h.ct > 0) h.ct -= dt; if (h.floor && h.restT > 0 && !h.sl && h.y > GY - 3) { h.sl = 1; dust(zx + h.x, 6); shake = max(shake, 4); noise(0.2, 160, 0.4); } if (!h.floor) h.sl = 0;
    h.mvx = (h.x - x0) / max(dt, 0.004); gbcSpring(h, 'ca', 'cv', clamp(-h.mvx * 0.003, -1.2, 1.2), dt, 26, 2.6); if (h.jit > 0) h.jit -= dt;
    hp_.open = h.open && h.restT > 0; hp_.px = zx + h.x; hp_.py = min(GY, h.y); }
  const hd = C.head; gbcSpring(hd, 'x', 'vx', hd.tx, dt, hd.down ? 100 : 40, hd.down ? 14 : 8); gbcSpring(hd, 'y', 'vy', hd.ty, dt, hd.down ? 100 : 40, hd.down ? 14 : 8);
  if (C.toll > 0) C.toll = max(0, C.toll - dt * 0.9); gbcSpring(hd, 'tilt', 'tv', clamp(hd.vx * 0.004, -0.2, 0.2) + sin(GB.rt * 15) * 0.09 * C.toll + (hd.down ? 0.16 : 0), dt, 50, 6);
  const hp = gbmHeadPos(C); P.head.px = hp[0]; P.head.py = min(GY, hp[1] + 56); P.head.open = hd.down > 0 && hd.y > 140;
  if (hd.down && !hd.landed && hd.y + C.rise * 0.9 > GY - 66) { hd.landed = 1; shake = max(shake, 10); kickY += 4; sfx.boom(); dust(hp[0], 14); C.decals.push({ x: hp[0] - zx, t: 10 }); C.rings.push({ x: hp[0] - zx, y: GY - 6, t: 0, max: 0.4, r: 80, c: 1 }); C.dv += 90; for (let i = 0; i < 16; i++) part(hp[0] + rnd(-40, 40), GY - rnd(2, 20), rnd(-90, 90), -rnd(40, 200), rnd(0.5, 1.1), i & 1 ? '#1c4340' : '#275a53', { g: 640, s: 1 + floor(random() * 2) }); }
  const co = C.core; if (co.restT > 0) co.restT -= dt; co.low += ((co.restT > 0 ? 1 : 0) - co.low) * min(1, dt * 5); co.av += (-co.ang * 16 - co.av * 0.8 - C.sv * 0.014 + sin(GB.rt * 1.7) * 2.4 * gbmLive(C)) * dt; co.ang = clamp(co.ang + co.av * dt, -0.8, 0.8);
  const cp = gbmCorePos(C); P.core.px = cp[0]; P.core.py = min(GY, cp[1] + 20); P.core.open = co.restT > 0.15 && co.low > 0.7 && !hd.down;
  gbcSpring(C, 'sway', 'sv', C.tsway, dt, 30, 6.5); gbcSpring(C, 'dip', 'dv', 0, dt, 80, 8.5); C.eyeK += (C.teye - C.eyeK) * min(1, dt * 12); S.x = cp[0]; S.y = cp[1] + 20; S.px = S.x; S.py = S.y;
  /* the blade at rest hangs hauled up at one side and sways in the wind */
  if (bl.mode === 'rest') { const k = min(1, dt * 3.5); bl.px += (0 - bl.px) * k; bl.L += (GBMC.LLO - bl.L) * k; bl.th += (bl.side * 1.12 + sin(GB.rt * 1.3) * 0.035 - bl.th) * k; }
  for (const d of C.decals) d.t -= dt; C.decals = C.decals.filter(d => d.t > 0); if (C.decals.length > 14) C.decals.shift(); for (const r of C.rings) r.t += dt; C.rings = C.rings.filter(r => r.t < r.max); C.trem = max(0, C.trem - dt * 3); if (C.zap > 0) C.zap -= dt;
  if (C.burn > 0 && C.burn < 1) C.burn = min(1, C.burn + dt / 2.5);
  /* breath in the cold, rain off his shoulders */
  if (gbmLive(C)) { C.dustT -= dt; if (C.dustT <= 0) { C.dustT = rnd(0.5, 1.1); if (sin(GB.rt * 1.05 - 0.7) > 0) for (let i = 0; i < 4; i++) part(hp[0] + rnd(-12, 10), hp[1] + 30 + rnd(-2, 3), rnd(-14, 14), rnd(4, 18), rnd(0.7, 1.3), i & 1 ? '#9ccfa8' : '#6fb090', { s: 2, a: 0.35, dr: 1.2, g: -8 }); const s = random() < 0.5 ? -1 : 1, sh = gbmShoulder(C, s); for (let i = 0; i < 3; i++) part(sh[0] + rnd(-26, 26), sh[1] - 20, rnd(-6, 6), rnd(30, 70), rnd(0.4, 0.8), '#9ccfa8', { g: 300, a: 0.6 }); } }
  const b = gbmBladePos(C), L = [[hp[0], hp[1], 62, 1], [cp[0], cp[1], 58, 1], [zx - 108 + C.sway, 110 + C.rise, 62, 0.8], [zx + 108 + C.sway, 110 + C.rise, 62, 0.8], [zx, 150, 90, 0.5], [b[0], b[1] - 20, 44, 0.8]]; for (const h of C.hands) if (h.y < GY + 30) L.push([zx + h.x, h.y - 26, 40, 0.9]); gbLights(L); }
function gbmPick(C, ph) { const free = gbcFree(C); let name = C.next; C.next = '';
  if (!name) { if (C.di >= C.deck.length) { C.deck = GBMC.DECK[ph].slice(); C.di = 0; for (let i = 0; i + 1 < C.deck.length; i += 2) if (gbR() < 0.4) { const t = C.deck[i]; C.deck[i] = C.deck[i + 1]; C.deck[i + 1] = t; } } name = C.deck[C.di++]; }
  if (name === 'noose' && !free.length) name = ph > 0 ? 'bolt' : 'pend'; if (name === C.last && name !== 'drop') name = name === 'pend' ? 'drop' : 'pend';
  C.last = name; const tk = GBMC.TK[ph], tg = gbcTarget(C); if (!tg) return; const rel = tg.x - GB.zx, bl = C.bl;
  if (name === 'pend' || name === 'pendHi') { C.atk = { type: 'pend', hi: name === 'pendHi', st: 'tele', t: 0, T: max(0.6, 0.95 * tk), n: GBMC.NP[ph], px: clamp(rel, -120, 120), side: bl.side, p: -1, hit: [] }; bl.mode = 'ctl'; tone(60, 90, 0.7, 0.25, 'sawtooth'); }
  else if (name === 'drop') { C.atk = { type: 'drop', st: 'tele', t: 0, T: 0.5 + [0.4, 0.3, 0.2][ph], x: clamp(rel, -206, 206), tgi: heroes.indexOf(tg), n: GBMC.ND[ph], hi: -1, L0: 0 }; bl.mode = 'ctl'; tone(140, 80, 0.5, 0.2, 'sawtooth'); }
  else { const h = name === 'noose' ? free[0] : null; C.atk = { type: name, st: 'tele', t: 0, T: 0.7, hi: h ? C.hands.indexOf(h) : -1 }; if (h) { h.ctrl = true; h.pose = 'open'; } if (name === 'bolt') sfx.thunder(); else tone(180, 240, 0.4, 0.15, 'triangle'); } }
function gbmUpd(dt) { const C = GB.c, S = GB.S, ph = S.phase - 1, lv = alive(), nh = lv.length ? near({ x: GB.zx + C.head.x }) : null, HY = GBMC.HY, bl = C.bl, zx = GB.zx; C.addCd -= dt; C.eye = 1; C.rise += (0 - C.rise) * min(1, dt * 4); C.teye = 0;
  /* phase lines: lightning takes the oak, the scaffold goes, the hanged rise */
  if (!C.trans && ((S.phase === 1 && S.hp <= S.max * 0.66) || (S.phase === 2 && S.hp <= S.max * 0.33))) { C.trans = { t: 0, to: S.phase + 1, did: 0 }; C.atk = null; C.F = []; C.stagT = 0; C.stag = 0; C.head.down = 0; C.head.landed = 0; C.core.restT = 0; bl.mode = 'rest'; for (const h of C.hands) { h.ctrl = false; if (h.restT > 0 || h.y > 150) h.restT = 0.01; } shots = shots.filter(s => s.mine); sfx.roar(); shake = max(shake, 10); slow = max(slow, 0.5); C.dv -= 80; }
  if (C.trans) { const tr = C.trans; tr.t += dt; C.head.ty = tr.t < 0.9 ? HY + 10 - tr.t * 24 : HY - 12; C.head.tx = 0; C.teye = 1; C.tsway = sin(tr.t * 20) * (tr.t < 1 ? 3 : 0); for (const x of lv) x.inv = max(x.inv, 0.15);
    for (const h of C.hands) if (!(h.restT > 0) && tr.t < 2) { h.tx = h.s * (128 - min(1, tr.t) * 20); h.ty = 150 - min(1, tr.t / 0.9) * 90; h.k = 6; h.pose = tr.t > 0.5 ? 'fist' : 'open'; } else if (tr.t >= 2 && h.pose === 'fist') { h.pose = 'open'; h.tx = h.s * 196; h.ty = 140; }
    if (tr.t > 0.9 && !tr.did) { tr.did = 1; S.phase = tr.to; C.zap = 0.5; C.toll = 1; sfx.thunder(); sfx.boom(); flash = max(flash, 0.22); shake = max(shake, 13); for (const k of [0.4, 0.6, 0.85]) shockRing(zx, GY - 1, 240, tr.to > 2 ? 2 : 1, k); C.dv += 120; if (C.burn <= 0) C.burn = 0.01;
      if (tr.to === 2) { for (const pl of plats.filter(p => p.gb)) { try { rubble(pl.x, pl.y, pl.y + 10, 22, 0); } catch (e) { } for (let i = 0; i < 26; i++) part(pl.x + rnd(-pl.w / 2, pl.w / 2), pl.y + rnd(0, 6), rnd(-60, 60), -rnd(0, 120), rnd(0.5, 1.1), GBM[4][3 + floor(random() * 4)], { g: 620, s: 2 + floor(random() * 2) }); star(pl.x, pl.y, 50, 1); } plats = plats.filter(p => !p.gb); }
      for (const x of heroes) if (x.st === 'dead' && lv.length) { x.x = lv[0].x; x.y = GY; x.vx = x.vy = 0; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2.5; star(x.x, GY - 20, 60); }
      banner('', gbLine(tr.to, tr.to === 2 ? 'TRÄDET HAR GRENAR KVAR' : 'DE RESTE SIG ÄNDÅ')); $('boss').textContent = tr.to === 2 ? 'HEDENS BÖDEL · STORMEN' : 'HEDENS BÖDEL · TRÄDET BRINNER';
      spawn('husk', zx - 150); spawn('husk', zx + 150); C.addCd = 18; }
    if (tr.t > 2.6) { C.trans = null; C.gap = 0.7; C.deck = []; C.di = 0; } gbmMove(dt); gbmWorld(dt, C); return; }
  /* stagger: hurt the hands enough and the hooded head sags to the ground */
  if (C.stagT > 0) { C.stagT -= dt; C.teye = -1; if (C.stagT <= 0.7 && C.head.down) { C.head.down = 0; C.head.landed = 0; C.head.ty = HY; dust(zx + C.head.x, 10); C.head.vy -= 120; C.dv -= 70; C.toll = 0.6; sfx.roar(); shake = max(shake, 7); } if (C.stagT <= 0) C.gap = 0.5; }
  else if (C.stag >= C.need) { C.stag = 0; C.need *= 1.3; C.stagT = 4; C.atk = null; C.F = []; bl.mode = 'rest'; C.head.down = 1; C.head.landed = 0; C.head.tx = clamp(nh ? (nh.x - zx) * 0.5 : 0, -70, 70); C.head.ty = GY - 54; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = clamp(h.x, -200, 200); if (abs(h.tx - C.head.tx) < 70) h.tx = C.head.tx + h.s * 90; h.ty = GY; h.k = 7; h.floor = true; h.open = true; h.restT = 3.4; }
    sfx.roar(); shake = max(shake, 12); slow = max(slow, 0.4); flash = max(flash, 0.15); C.toll = 1; C.dv += 140; }
  else {
    if (!C.atk) { C.head.tx = clamp(nh ? (nh.x - zx) * 0.1 : 0, -20, 20); C.head.ty = HY; C.tsway = sin(GB.rt * 0.4) * 3; C.gap -= dt; if (C.gap <= 0 && lv.length) gbmPick(C, ph); }
    const a = C.atk; if (a) { a.t += dt; if (a.st === 'tele') C.teye = a.t < a.T * 0.6 ? -0.7 : 1; else C.teye = 1;
      if (a.type === 'pend') { const L1 = a.hi ? GBMC.LHI : GBMC.LLO, TH = GBMC.TH;
        if (a.st === 'tele') { const k = min(1, dt * 6); bl.px += (a.px - bl.px) * k; bl.L += (L1 - bl.L) * k; bl.th += (a.side * (TH + 0.06 * sin(a.t * 30) * (a.t / a.T)) - bl.th) * k; C.tsway = a.side * 12; C.head.tx = a.side * 14; C.head.ty = HY - 6;
          if (a.t >= a.T) { a.st = 'go'; a.t = 0; bl.px = a.px; bl.L = L1; bl.th = a.side * TH; noise(0.5, 300, 0.5, 0.7, 0, 1400); C.dv += 40; } }
        else { const w = 2.9 + ph * 0.25, th0 = bl.th; bl.th = a.side * TH * cos(w * a.t); const p = floor(w * a.t / PI), b = gbmBladePos(C), dir = sign(bl.th - th0) || 1, act_ = a.hi ? b[1] > GY - 62 : b[1] > GY - 16; if (p !== a.p) { a.p = p; a.hit = []; }
          C.tsway = -bl.th * 14; C.head.tx = bl.th * 16; if (act_) { shake = max(shake, 3); if (!a.w) { a.w = 1; noise(0.3, 500, 0.5, 0.8, 0, 1800); } if (!a.hi) { if (random() < dt * 90) sparksDir(b[0], GY - 2, -dir, 2, '#ffd27a'); if (random() < dt * 60) dust(b[0], 1); } } else a.w = 0;
          if (act_) for (const x of lv) { const i = heroes.indexOf(x); if (a.hit.indexOf(i) < 0 && abs(x.x - b[0]) < 20 && (a.hi ? x.y < GY - 12 && x.y > GY - 110 : x.y > GY - 13)) { if (gbHurt(x, 20, dir, a.hi ? 'pendHi' : 'pend')) a.hit.push(i); } }
          if (w * a.t >= a.n * PI) { bl.th = a.side * TH * cos(a.n * PI); bl.side = sign(bl.th) || 1; bl.mode = 'rest'; C.atk = null; C.gap = GBMC.GAP[ph] + 0.3; C.core.restT = 2.6; C.sv += bl.side * 50; } } }
      else if (a.type === 'drop') { const atg = heroes[a.tgi];
        if (a.st === 'tele') { const u = a.t / a.T, k = min(1, dt * 7); if (a.t < a.T - 0.5 && atg && atg.st !== 'dead') a.x = clamp(atg.x + (atg.vx || 0) * 0.12 - zx, -206, 206); bl.px += (a.x - bl.px) * min(1, dt * 9); bl.th += (0 - bl.th) * k; bl.L += (74 - (a.t > a.T - 0.5 ? (a.t - a.T + 0.5) * 30 : 0) - bl.L) * k; C.tsway = a.x * 0.08; C.head.tx = clamp(a.x * 0.1, -18, 18); C.head.ty = HY - 4; if (u > 0.5) C.dv -= dt * 100;
          if (a.t >= a.T) { a.st = 'fall'; a.t = 0; a.L0 = bl.L; bl.px = a.x; bl.th = 0; } }
        else if (a.st === 'fall') { const u = min(1, a.t / 0.13); bl.L = a.L0 + (GY + 4 - GBMC.PY - a.L0) * u * u; if (u >= 1) { const wx = zx + a.x; gbcLandFx(wx, true); gbtHit(wx, GY, 28, 0); C.decals.push({ x: a.x, t: 10 }); C.dv += 150; C.head.vy += 60; for (const s of [-1, 1]) shots.push({ x: wx + s * 28, y: GY - 6, vx: s * 130, vy: 0, life: 1.25, wave: 1 });
            for (const x of lv) if (abs(x.x - wx) < 28 && x.y > GY - 120) gbHurt(x, 24, sign(x.x - wx) || 1, 'drop'); for (const p of props) if (!p.dead && abs(p.x - wx) < 40) { try { hitProp(p, 99, 1, true); } catch (e) { } }
            if (--a.n > 0 && gbcTarget(C)) { a.st = 'lift'; a.t = 0; a.tgi = heroes.indexOf(lv[C.tgtI % lv.length]); }
            else { const fr = gbcFree(C).sort((p, q) => abs(p.s * 100 - a.x) - abs(q.s * 100 - a.x)), h = fr[0]; a.st = 'stuck'; a.t = 0; if (h) { a.hi = C.hands.indexOf(h); h.tx = clamp(a.x + (a.x > h.s * 60 ? -46 : 46), h.s < 0 ? -212 : -90, h.s < 0 ? 90 : 212); h.ty = GY; h.k = 9; h.pose = 'fist'; h.floor = true; h.open = true; h.restT = GBMC.REST[ph] + 0.3; } } } }
        else if (a.st === 'lift') { if (a.t > 0.25) { bl.L += (74 - bl.L) * min(1, dt * 9); } if (a.t > 0.3 && !a.lf) { a.lf = 1; gbcChips(zx + a.x, GY - 2, 8, 90); } if (a.t > 0.7) { a.st = 'tele'; a.t = 0; a.lf = 0; a.T = max(0.62, a.T * 0.9); } }
        else if (a.st === 'stuck') { const h = C.hands[a.hi]; if ((h ? !(h.restT > 0) : a.t > 0.8) && a.t > 0.3) { gbcChips(zx + a.x, GY - 2, 12, 110); dust(zx + a.x, 8); noise(0.3, 200, 0.5); bl.side = a.x > 0 ? 1 : -1; bl.mode = 'rest'; C.atk = null; C.gap = GBMC.GAP[ph]; } } }
      else { const h = C.hands[a.hi]; C.head.tx = 0;
        if (a.st === 'tele') { const u = a.t / a.T; C.head.ty = HY + 6 - u * 20; if (h) { h.x += (h.s * 150 - h.x) * min(1, dt * 7); h.y += (70 - h.y) * min(1, dt * 7); if (u > 0.5) h.pose = 'fist'; } C.trem = max(C.trem, u * 0.5);
          if (a.t >= a.T) { a.st = 'go'; a.t = 0; const n = (a.type === 'noose' ? GBMC.NN : GBMC.NB)[ph]; for (let i = 0; i < n; i++) C.F.push({ k: a.type === 'noose' ? 'n' : 'b', d: i * (a.type === 'noose' ? 0.3 : 0.36), x: 0, warn: 0, w0: a.type === 'noose' ? 0.75 : 0.62, pl: 0, t: 0, sw: gbR() });
            C.dv += 90; if (h) { h.ctrl = false; h.tx = h.x; h.ty = GY; h.k = 14; h.floor = true; h.open = true; h.restT = GBMC.REST[ph] + n * 0.3; } else C.core.restT = 2.4 + n * 0.36; C.toll = 0.5; } }
        else { C.head.ty = HY - 12; if (!C.F.length && a.t > 0.6) { C.atk = null; C.gap = GBMC.GAP[ph] + 0.2; } } } } }
  gbmMove(dt); gbmWorld(dt, C); }
/* nooses and lightning that come down between the swings, and what the lightning leaves burning */
function gbmHang(dt, C) { if (C.hcut) { C.hcut.t += dt; if (C.hcut.t > 0.6) C.hcut = null; } const hg = C.hang; if (!hg) return; const h = heroes[hg.i], zx = GB.zx; if (!h || h.st === 'dead' || GB.stage !== 'fight' || C.trans || C.stagT > 0) { if (h && h.st !== 'dead') h.inv = max(h.inv, 0.6); C.hang = null; return; }
  hg.t += dt; const u = min(1, hg.t / 1.2); h.x = zx + hg.x; h.y = GY - 92 * gbSm(u); h.vx = 0; h.vy = 0; h.inv = max(h.inv, 0.1); hg.hp += 3 * dt; if (hg.hp >= 1) { hg.hp -= 1; if (h.hp > 2) h.hp -= 1; }
  const s = h.st === 'atk' || h.st === 'heavy' ? 1 : 0; if (s && (!hg.last || h.t < (hg.lt || 0))) hg.n += h.st === 'heavy' ? 2 : 1; hg.last = s; hg.lt = h.t;
  for (const o of alive()) if (o !== h && !hg.cut && (o.st === 'atk' || o.st === 'heavy') && abs(o.x - h.x) < 40) { hg.cut = 1; hg.n += 4; }
  if (hg.n >= 3 && u >= 0.6) { const S = GB.S, dealt = min(S.max * 0.07, 14 * (h.dmgM || 1) * 2); S.hp = max(gbPhaseLine() - 0.01, S.hp - dealt); C.stag += dealt; S.flash = 0.12; GB.hitT = 0.25; C.head.vy += 90; C.dv += 60; const m = gbmHeadPos(C); dmgNum(m[0], m[1] - 30, String(round(dealt)), '#ffe08a', 1); sparks(m[0], m[1] - 20, 12, '#ffd27a'); sfx.clang(); shake = max(shake, 7); h.vy = 140; h.inv = max(h.inv, 0.9); C.hcut = { x: h.x - zx, y: h.y - 30, t: 0 }; C.hang = null; }
  else if (hg.t > 3.6) { h.inv = 0; gbHurt(h, 10, 1, 'hang'); h.inv = max(h.inv, 0.6); C.hang = null; } }
function gbmWorld(dt, C) { const lv = alive(), zx = GB.zx, ph = GB.S.phase - 1; gbmHang(dt, C);
  for (const f of C.F) { if (!f.pl) { f.d -= dt; if (f.d <= 0) { const tg = gbcTarget(C); if (!tg) { f.dead = 1; continue; } f.pl = 1; f.x = clamp(tg.x - zx + (tg.vx || 0) * 0.22, -224, 224); f.warn = f.w0; if (f.k === 'b') tone(900, 1400, 0.3, 0.05, 'square'); } continue; }
    if (f.warn > 0) { f.warn -= dt; if (f.warn <= 0) { const wx = zx + f.x; f.t = 0.45;
        if (f.k === 'n') { gbtHit(wx, GY, 11, 0); noise(0.15, 700, 0.5, 0.5, 0, 2000); for (const x of lv) if (abs(x.x - wx) < 11 && x.y > GY - 34) { if (gbHurt(x, 6, sign(x.x - wx) || 1, 'noose') && !C.hang && x.st !== 'dead' && !C.trans) { C.hang = { i: heroes.indexOf(x), t: 0, n: 0, x: f.x, last: '', hp: 0, cut: 0 }; tone(240, 120, 0.4, 0.15, 'triangle'); } } for (let i = 0; i < 5; i++) part(wx + rnd(-4, 4), GY - rnd(10, 40), rnd(-20, 20), -rnd(40, 120), rnd(0.3, 0.6), GBM[2][5], { g: 300 }); }
        else { gbtHit(wx, GY, 13, 0); sfx.thunder(); sfx.boom(); shake = max(shake, 8); flash = max(flash, 0.12); star(wx, GY - 4, 50, 1); shockRing(wx, GY - 1, 40, 1, 0.35); C.decals.push({ x: f.x, t: 6, sm: 1 }); for (let i = 0; i < 14; i++) part(wx + rnd(-6, 6), GY - 2, rnd(-120, 120), -rnd(40, 240), rnd(0.25, 0.6), i & 1 ? '#ffffff' : '#bfe8ff', { add: 1, g: 420, tr: 1 });
          for (const x of lv) if (abs(x.x - wx) < 13) gbHurt(x, 18, sign(x.x - wx) || 1, 'bolt'); if (ph > 1) C.fires.push({ x: f.x, t: 3.5 }); } } }
    else { f.t -= dt; if (f.t <= 0) f.dead = 1; } }
  C.F = C.F.filter(f => !f.dead);
  for (const f of C.fires) { f.t -= dt; const wx = zx + f.x; if (f.t < 3.2) for (const x of lv) if (abs(x.x - wx) < 12 && x.y > GY - 8) gbHurt(x, 8, sign(x.x - wx) || 1, 'fire'); if (random() < dt * 14) part(wx + rnd(-8, 8), GY - 4, rnd(-8, 8), -rnd(30, 80), rnd(0.4, 0.8), random() < 0.5 ? '#ffd27a' : '#ff7a3a', { add: 1 }); } C.fires = C.fires.filter(f => f.t > 0); }
function gbmIntro(t, dt) { const C = GB.c, zx = GB.zx; C.reveal = gbSm(t / 1.4); C.rise = 180 * (1 - gbSm((t - 1.2) / 1.5)); C.eye = t > 3 ? min(1, (t - 3) * 4) : 0; C.teye = t > 3 ? 1 : 0; C.head.ty = t < 3 ? GBMC.HY + 14 : GBMC.HY - 8;
  if (t < 1.5) { shake = max(shake, 5); if (random() < dt * 12) dust(zx + rnd(-220, 220), 4); if (random() < dt * 5) noise(0.3, 140, 0.6); } else if (t < 2.7) shake = max(shake, 3);
  if (!C.i0) { C.i0 = 1; sfx.thunder(); C.zap = 0.4; flash = max(flash, 0.15); }
  C.hands.forEach((h, i) => { const t0 = 2.1 + i * 0.45; if (t > t0 && !h.up) { h.up = 1; h.tx = h.s * 196; h.ty = 140; h.k = 7; } if (t > t0 + 0.32 && h.up === 1) { h.up = 2; shake = max(shake, 6); sfx.boom(); dust(zx + h.s * 196, 8); C.dv += 60; } });
  if (t > 3 && !C.i1) { C.i1 = 1; sfx.roar(); sfx.thunder(); C.zap = 0.5; C.toll = 1; flash = max(flash, 0.2); for (const k of [0.5, 0.8, 1.1]) shockRing(zx, GY - 1, 230, 1, k); banner(GB.def.name, GB.def.sub); C.dv -= 60; }
  gbmMove(dt); }
function gbmDeath(t, dt) { const C = GB.c, zx = GB.zx, bl = C.bl; C.eye = max(0.06, 1 - max(0, t - 2.4) / 1.2); if (t > 3.8) C.eye = 0; C.teye = t < 2.4 ? 1 : -1; C.tsway = sin(t * 26) * (t < 3.6 ? 3 : 0); C.trem = t < 3.6 ? 1 : 0; if (C.burn <= 0) C.burn = 0.01;
  C.hands.forEach((h, i) => { if (t > 0.5 + i * 0.8 && !h.fell) { h.fell = 1; h.pose = 'open'; h.tx = h.x; h.ty = GY + 110; h.k = 2.2; sfx.boom(); shake = max(shake, 9); dust(zx + h.x, 10); C.dv += 80; } });
  if (t < 3.8) { C.boomT -= dt; if (C.boomT <= 0) { C.boomT = 0.16; const bx = zx + rnd(-120, 120), by = rnd(60, 190); star(bx, by, rnd(26, 50), 1); sparks(bx, by, 8, '#ffd27a'); shake = max(shake, 6); for (let i = 0; i < 5; i++) part(bx + rnd(-10, 10), by, rnd(-60, 60), -rnd(0, 120), rnd(0.5, 1), GBM[1][3 + floor(random() * 4)], { g: 500, s: 2 }); } }
  /* the chain parts and the blade comes down beside him for the last time */
  if (t > 1.4 && !C.d0) { C.d0 = 1; bl.mode = 'ctl'; bl.th = bl.side * 0.5; sfx.clang(); C.zap = 0.3; sfx.thunder(); } if (C.d0 && !bl.gone) { bl.L += 700 * dt * min(1, (t - 1.4) * 3); if (GBMC.PY + cos(bl.th) * bl.L > GY + 2) { bl.gone = 1; const b = gbmBladePos(C); gbcLandFx(b[0], true); C.decals.push({ x: b[0] - zx, t: 10 }); } }
  if (t > 2) { C.sink = 70 * gbSm((t - 2) / 2.2); C.rise = C.sink; } if (t > 2.6 && !C.d1) { C.d1 = 1; C.head.down = 1; C.head.landed = 0; C.head.tx = -16; } if (C.d1) C.head.ty = GY - 50 - C.rise * 0.9;
  if (t > 3.8 && !C.core.gone) { C.core.gone = 1; const cp = gbmCorePos(C); flash = max(flash, 0.3); sfx.boom(); shake = max(shake, 16); shockRing(zx, GY - 1, 240, 3, 0.9); star(cp[0], cp[1], 110, 3); sparks(cp[0], cp[1], 30, '#ffd27a'); for (let i = 0; i < 24; i++) part(cp[0] + rnd(-8, 8), cp[1] + rnd(-8, 8), rnd(-160, 160), -rnd(20, 220), rnd(0.6, 1.4), i & 1 ? '#ffd27a' : '#ff9a3a', { add: 1, g: 260, tr: 1 }); }
  if (t > 3.8 && random() < dt * 20) part(zx + rnd(-220, 220), rnd(20, GY), rnd(-4, 4), -rnd(4, 20), rnd(1, 2.4), random() < 0.5 ? '#ffe9a8' : '#ffb04a', { add: 1 });
  gbmMove(dt); }

/* ================= HEDENS BÖDEL: drawing ================= */
function gbmRope(x0, y0, x1, y1, w) { line(g, x0, y0, x1, y1, GBM[2][0], w + 2); line(g, x0, y0, x1, y1, GBM[2][3], w); line(g, x0 - 1, y0, x1 - 1, y1, GBM[2][5], 1); }
function gbmLoop(X, Y, rx, ry, c0, c1) { for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, x = round(X + cos(a) * rx), y = round(Y + sin(a) * ry); g.fillStyle = c0; g.fillRect(x - 1, y - 1, 3, 3); } for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, x = round(X + cos(a) * rx), y = round(Y + sin(a) * ry); g.fillStyle = c1; g.fillRect(x, y, 1, 1); } }
/* a bolt of lightning as hard jagged strokes; f picks the shape for this instant */
function gbmBolt(x0, y0, x1, y1, f, big) { let x = x0, y = y0; const n = 9, pts = [[x, y]]; for (let i = 1; i <= n; i++) { const u = i / n; x = x0 + (x1 - x0) * u + (i < n ? (hash(i, f) - 0.5) * (big ? 44 : 22) : 0); y = y0 + (y1 - y0) * u; pts.push([x, y]); }
  for (const [c, w] of [['#3a6aa8', big ? 7 : 5], ['#bfe8ff', big ? 4 : 3], ['#ffffff', big ? 2 : 1]]) for (let i = 1; i < pts.length; i++) line(g, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], c, w);
  for (let i = 2; i < n; i += 3) { const p = pts[i], d = hash(i + 20, f) < 0.5 ? -1 : 1, q = [p[0] + d * (14 + hash(i, f + 3) * 16), p[1] + 12 + hash(i, f + 5) * 14]; line(g, p[0], p[1], q[0], q[1], '#bfe8ff', 2); line(g, q[0], q[1], q[0] + d * 8, q[1] + 12, '#ffffff', 1); } }
/* the rope is cut: the long end whips back up to the beam with a frayed tip, the loop falls away, and the freed blow goes home in the hood
   (a short run of hard squares from where he hung to the crown, and a star where it lands). Display only; C.hcut is {x, y, t} */
function gbmCutDraw(cx, C) { const q = C.hcut, X = round(GB.zx + q.x - cx), u = min(1, q.t / 0.6), top = -4 - gbVY(), ye = round(q.y - u * (2 - u) * (q.y - top - 24)), wx = round(sin(q.t * 46) * 4 * (1 - u)), R = GBM[2];
  gbmRope(X + 1, top, X + wx, ye, 2); g.fillStyle = R[0]; g.fillRect(X + wx - 2, ye, 5, 5); g.fillStyle = R[5]; g.fillRect(X + wx - 1, ye, 1, 4); g.fillRect(X + wx + 1, ye, 1, 3); g.fillStyle = R[6] || R[5]; g.fillRect(X + wx, ye, 1, 5);
  gbmLoop(X + round(u * 10), round(q.y + 2 + u * u * 170), 6, 3, R[5], R[2]);
  const m = gbmHeadPos(C), hx = round(m[0] - cx), hy = round(m[1] - 34), k = q.t / 0.14;
  if (k < 1.4) { const n = 9; for (let i = 0; i < n; i++) { const v = i / (n - 1); if (v > k || v < k - 0.55) continue; const px = round(X + (hx - X) * v), py = round(q.y + (hy - q.y) * v - sin(v * PI) * 12), s = v > k - 0.2 ? 3 : 2; g.fillStyle = '#1a0806'; g.fillRect(px - s, py - s, s * 2, s * 2); g.fillStyle = v > k - 0.2 ? '#ffffff' : '#ffe08a'; g.fillRect(px - s + 1, py - s + 1, s * 2 - 2, s * 2 - 2); } }
  if (q.t > 0.12 && q.t < 0.36) { const w = (q.t - 0.12) / 0.24, r = 5 + round(w * 16), s = w < 0.5 ? 2 : 1; for (let i = 0; i < 8; i++) { const an = i * PI / 4 + 0.39, px = hx + round(cos(an) * r), py = hy + round(sin(an) * r * 0.8); g.fillStyle = '#1a0806'; g.fillRect(px - s, py - s, s * 2 + 1, s * 2 + 1); g.fillStyle = w < 0.35 ? '#ffffff' : '#ffe08a'; g.fillRect(px - s + 1, py - s + 1, s * 2 - 1, s * 2 - 1); }
    if (w < 0.4) { g.fillStyle = '#1a0806'; g.fillRect(hx - 5, hy - 2, 11, 5); g.fillRect(hx - 2, hy - 5, 5, 11); g.fillStyle = '#ffffff'; g.fillRect(hx - 4, hy - 1, 9, 3); g.fillRect(hx - 1, hy - 4, 3, 9); } } }
function gbmFront(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C || !sp.gal) return; if (C.hcut) gbmCutDraw(cx, C); if (C.hang && heroes[C.hang.i]) { const h = heroes[C.hang.i], X = round(h.x - cx), Y = round(h.y) - 30; gbmRope(X + 1, -4 - gbVY(), X, Y, 2); gbmLoop(X, Y + 2, 6, 3, GBM[2][5], GBM[2][2]); if (floor(GB.rt * 6) & 1) try { if (typeof hfText === 'function') hfText(HF5, 'SLÅ', X, Y - 22, '#ffe08a', 1, 3); } catch (e) { } } const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, on = floor(t * 12) & 1, f30 = floor(t * 30), bl = C.bl, P = GB.pn, rv = GB.stage === 'intro' ? C.reveal : 1;
  /* warnings on the floor: always red and gold, always before the blow */
  if (a && a.type === 'pend') { const X = round(zx + a.px - cx), tele = a.st === 'tele', dir = tele ? -a.side : (sign(-sin((2.9 + ph * 0.25) * a.t)) * a.side || 1), u = tele ? a.t / a.T : 1, rem = tele ? a.T - a.t : 9;
    if (!a.hi) gbtRake(X - 76, X + 76, GY, dir, u, rem, 0, 5); else { gbtWind(X - 92, X + 92, GY - 108, GY - 62, dir, u, rem, 0, 5); for (const p of gbPL()) if (p.gb) gbtEmber(round(p.x - p.w / 2 - cx), p.y, p.w, 0); } }
  if (a && a.type === 'drop' && (a.st === 'tele' || a.st === 'fall')) { const X = round(zx + a.x - cx), fall = a.st === 'fall'; gbtMark(X, GY, 28, fall ? 1 : a.t / a.T, fall ? 0 : a.T - a.t, 0, 7, { sh: 1 }); if (!fall) gbtGrit(X, GBMC.PY + bl.L, GY, 22, 7, GBM[3][5]); }
  for (const f of C.F) { if (!f.pl) continue; const X = round(zx + f.x - cx), u = clamp(1 - f.warn / f.w0, 0, 1), hw = f.k === 'n' ? 11 : 13;
    if (f.warn > 0) gbtMark(X, GY, hw, u, f.warn, 0, 20 + floor(f.sw * 90), { sh: 1 });
    if (f.k === 'n') { const ly = f.warn > 0 ? -14 + (GY - 30) * (1 - (1 - u) * (1 - u)) : GY - 44 - (1 - f.t / 0.45) * 300, sx = f.warn > 0 ? sin(t * 5 + f.sw * 6) * 3 * (1 - u) : 0; if (ly > -20) { gbmRope(X, -4, X + sx, ly - 9, 1); gbmLoop(X + sx, ly, f.warn > 0 ? 8 : 4, f.warn > 0 ? 10 : 12, GBM[2][0], f.warn > 0 || on ? GBM[2][6] : '#ffffff'); g.fillStyle = GBM[2][4]; g.fillRect(X + round(sx) - 2, round(ly) - 13, 4, 5); } }
    else if (f.warn > 0) gbtLeader(X, u, f.warn, floor(f.sw * 90));
    else if (f.t > 0.2 || (f30 & 1)) { gbmBolt(X + (hash(2, f30) - 0.5) * 60, -4, X, GY - 2, f30, false); g.fillStyle = '#bfe8ff'; g.fillRect(X - 14, GY - 4, 28, 4); g.fillRect(X - 7, GY - 12, 14, 12); g.fillStyle = '#ffffff'; g.fillRect(X - 9, GY - 2, 18, 2); g.fillRect(X - 3, GY - 9, 6, 9); glow(X, GY - 6, 40, 'rgba(190,232,255,0.9)', 0.5); } }
  for (const f of C.fires) { const X = round(zx + f.x - cx), k = min(1, f.t / 0.6); for (const d of [-8, -3, 2, 7]) flame(X + d, GY, round((1.5 + hash(d, 5) * 2) * k), '#a8300c', '#ffa03a', '#fff6d8'); }
  /* the blade on its chain */
  if (rv > 0.6) gbmBladeDraw(cx);
  for (const r of C.rings) { if (r.t < 0) continue; const u = r.t / r.max; if (u > 0.7 && on) continue; gbcRing(zx + r.x - cx, r.y, 8 + r.r * (1 - (1 - u) * (1 - u)), '#ffffff', GBM[2][5], u < 0.35 ? 44 : u < 0.7 ? 30 : 18); }
  /* the hands work in front of the heroes */
  g.save(); g.beginPath(); g.rect(X0 - gbEx(), -gbVY(), 472 + gbEx() * 2, GY + 1 + gbVY()); g.clip();
  ghDrawAll(C, sp.hands, cx, '#0a0304', '#d8482a');
  g.restore();
  gbtFx(cx);
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) gbWeak(p.px - cx, p.py, p.w, p.h);
}

/* ================= HEDENS BÖDEL, drawn again from nothing =================
   A hangman grown to the size of his gallows. He stands hunched under a timber yoke lashed across his shoulders, nooses at its
   ends; a peaked hood of stitched hide with an iron brow, his own noose round his neck with the lantern on its tail; a bare
   roped chest over a slaughterman's apron; jointed arms bound with cord. Behind him the gallows itself, whose beam carries
   the great blade on a running block. Palette: sinew, hemp, iron, old timber, oxblood hide; the moon rims him green. */
const GMP = [null, '#1a0806', '#3a2a2c', '#6a5446', '#9a8064', '#c8b48c', '#1a0806', '#4a3a22', '#7a6438', '#a89058', '#d8c890', '#050308', '#14121c', '#383646', '#5e5c78', '#a8a6c2', '#120a08', '#2a1a12', '#4a301c', '#73492a', '#a67a4a',
  '#0a0608', '#1e1616', '#34272a', '#4e3c3a', '#70584c', '#0c0808', '#221416', '#3a2022', '#562e2c', '#7a4438', '#050308', '#383646', '#5e5c78', '#a8a6c2', '#ffffff'];
const GM = { F: 1, R: 6, I: 11, W: 16, H: 21, A: 26, S: 31, RIM: '#9ccfa8' };
const gmRope = (al, s, r, len, t) => floor((al + s * 0.5) / 2) % 3 === 0 ? gfQ(GM.R, 1) : -1;
const gmGrain = (al, s, r, len, t) => { const b = (al + 30) % 84; if (b < 8) return gfQ(GM.I, b < 1 || b > 7 ? 0 : (b > 3 && b < 5 && abs(s) % 6 < 2) ? 4 : t); for (const q of [-6, -2, 3, 7]) if (abs(s - q) < 0.5 && (al * 0.11 + q * 3) % 6 > 1.2) return gfQ(GM.W, 1); return -1; };
function gbmTorso() { const w = 340, h = 196, cx = 170, S = gfNew(w, h), M = GM, sq = v => sqrt(max(0, v));
  /* the chest: a barrel of sinew, the breast muscles and the ribs drawn in */
  const cE = gfCurve([[44, 76], [74, 68], [112, 80], [150, 90], [196, 84]]);
  gfField(S, 60, 40, 280, 196, M.F, (x, y) => y > 44 && x > cE(y) && x < 2 * cx - cE(y), (x, y) => 24 * sq(1 - ((x - cx) / 112) ** 2) + 7 * sq(1 - ((abs(x - cx) - 44) / 46) ** 2 - ((y - 82) / 32) ** 2), { k: 1.2, dk: 1 });
  gfCrease(S, [[cx, 60], [cx - 1, 90], [cx, 118]], 1, 0); for (const s of [-1, 1]) { gfCrease(S, [[cx + s * 6, 112], [cx + s * 44, 118], [cx + s * 82, 100]], 1, s < 0 ? 4 : 0); for (let k = 0; k < 3; k++) gfCrease(S, [[cx + s * (60 + k * 4), 126 + k * 12], [cx + s * (74 + k * 3), 131 + k * 12], [cx + s * (84 + k * 2), 127 + k * 12]], 1, 0); }
  /* the slaughterman's apron and its shoulder straps */
  const aF = gfFolds([[150, 140, 6, 4, 1], [166, 164, 5, 3, 1], [186, 192, 6, 4, 1]], 120, 196);
  gfField(S, 110, 100, 230, 196, M.A, (x, y) => y > 104 + abs(x - cx) * 0.1 && abs(x - cx) < 44 + (y - 104) * 0.1, (x, y) => 22 * sq(1 - ((x - cx) / 100) ** 2) + aF(x, y), { k: 1.2 });
  for (const s of [-1, 1]) { gfStrap(S, [[cx + s * 40, 108], [cx + s * 52, 84], [cx + s * 58, 56]], 3.5, M.A, { sq: 1 }); gfStud(S, cx + s * 40 - 1, 107, M.I + 2); } for (let x = cx - 36; x < cx + 38; x += 6) gfTone(S, x, 109 + abs(x - cx) * 0.1, 4); gfBuckle(S, cx - 5, 124, 10, 10, M.I + 2);
  /* shoulders: the mass the yoke rides on */
  for (const s of [-1, 1]) { gfBone(S, cx + s * 22, 60, cx + s * 100, 54, 22, 27, M.F, { soft: 1, dk: 1 }); gfBone(S, cx + s * 110, 62, cx + s * 114, 78, 31, 27, M.F, { soft: 1, dk: 1 }); gfCrease(S, [[cx + s * 86, 78], [cx + s * 96, 92], [cx + s * 92, 104]], 1, 0); }
  /* hemp wound round him, each turn sagging a little lower */
  for (let k = 0; k < 4; k++) { const y0 = 128 + k * 13, P = []; for (let i = 0; i <= 8; i++) { const u = i / 8, xa = cE(y0) + 1; P.push([xa + (2 * cx - 2 * xa) * u, y0 + 7 * (1 - (2 * u - 1) ** 2) + (k & 1 ? 2 * u : -2 * u)]); } gfStrap(S, P, 4, M.R, { pat: (al, s, r, len, t) => floor((al + s * 0.6) / 2) % 3 === 0 ? gfQ(M.R, 1) : -1 }); }
  for (let y = 136; y < 176; y += 2) gfSet(S, cx + 58, y, (y >> 1) & 1 ? M.I + 1 : M.I + 3, 1);
  /* the yoke: one timber across both shoulders, iron-banded, lashed on with crossed cord */
  gfBone(S, 6, 30, 334, 34, 12, 12, M.W, { sq: 3, pat: gmGrain });
  for (const s of [-1, 1]) { gfStrap(S, [[cx + s * 84, 16], [cx + s * 104, 48]], 3, M.R, { pat: gmRope }); gfStrap(S, [[cx + s * 104, 16], [cx + s * 84, 48]], 3, M.R, { pat: gmRope }); gfRect(S, cx + s * 152 - 4, 44, 9, 9, M.I, 1); gfRect(S, cx + s * 152 - 3, 45, 7, 7, M.I + 3); gfRect(S, cx + s * 152 - 1, 47, 3, 3, M.I); gfSet(S, cx + s * 152 - 3, 45, M.I + 4); }
  return gfCanvas(S, GMP, GMP[1], GM.RIM); }
/* the hood. Canvas 120 x 156, the head's own point is (60, 96); the eyes sit at (45, 98) and (77, 99) */
function gbmHead() { const w = 120, h = 156, S = gfNew(w, h), M = GM, sq = v => sqrt(max(0, v));
  const L = gfCurve([[4, 70], [20, 60], [44, 44], [70, 29], [98, 25], [126, 29], [146, 22]]), R = gfCurve([[4, 76], [16, 80], [40, 86], [70, 92], [98, 95], [126, 91], [146, 98]]);
  const F = gfFolds([[66, 44, 5, 5, 1], [74, 78, 5, 5, 1], [70, 60, 4, 3, 1]], 4, 74);
  gfField(S, 0, 2, w, 148, M.H, (x, y) => y > 4 && y < 146 + sin(x * 0.7) * 2 && x > L(y) && x < R(y), (x, y) => 20 * sq(1 - ((x - (L(y) + R(y)) / 2) / ((R(y) - L(y)) / 2 + 2)) ** 2) + (y < 74 ? F(x, y) : 0), { k: 1.2 });
  /* the seam down the face with its cross stitches, the iron brow, the breathing slits */
  gfCrease(S, [[70, 8], [64, 40], [61, 76]], 1, 4); gfCrease(S, [[61, 108], [60, 144]], 1, 4); for (let y = 14; y < 144; y += 7) { if (y > 72 && y < 110) continue; const x = y < 76 ? 70 - (y - 8) * 0.13 : 60; gfRect(S, x - 3, y, 6, 1, M.R + 3, 1); gfSet(S, x - 3, y + 1, M.H, 1); gfSet(S, x + 2, y + 1, M.H, 1); }
  gfStrap(S, [[R(80) - 1, 84], [60, 78], [L(80) + 1, 80]], 5, M.I, { sq: 2 }); for (const x of [34, 48, 62, 76, 88]) gfStud(S, x, 79 + (x > 60 ? (x - 60) * 0.12 : 0), M.I + 2); gfRect(S, 58, 84, 5, 12, M.I, 1); gfRect(S, 59, 84, 3, 11, M.I + 2); gfRect(S, 59, 84, 1, 11, M.I + 3);
  for (const [x, y] of [[45, 98], [77, 99]]) { gfRect(S, x - 7, y - 4, 14, 8, M.H, 1); gfRect(S, x - 6, y - 3, 12, 6, 11); gfRect(S, x - 7, y - 5, 13, 1, M.H + 4, 1); gfRect(S, x - 6, y + 4, 12, 1, M.H + 1, 1); for (const q of [-8, 8]) gfRect(S, x + q, y - 1, 1, 3, M.R + 3, 1); }
  for (let i = 0; i < 5; i++) { const x = 49 + i * 6; gfRect(S, x, 116 + abs(i - 2), 2, 9 - abs(i - 2), 11, 1); gfSet(S, x - 1, 116 + abs(i - 2), M.H + 4, 1); }
  /* his own noose: two turns of hemp and the long knot under the ear, where the lantern's rope begins */
  gfStrap(S, [[L(134) - 1, 132], [60, 139], [R(134) + 1, 133]], 4.5, M.R, { pat: gmRope }); gfStrap(S, [[L(140), 141], [60, 147], [R(140), 141]], 4, M.R, { pat: gmRope });
  gfBone(S, 27, 136, 27, 154, 5.5, 4.5, M.R, { pat: (al, s, r, len, t) => floor(al / 3) & 1 ? gfQ(M.R, max(1, t - 1)) : -1 });
  return gfCanvas(S, GMP, GMP[21], GM.RIM); }
function gbmHeadW(img, lv) { const D = '#050308', C = GMP; return gbWreck(img, X => { gbwRip(X, [[40, 52], [46, 64], [40, 76]], 3, D, C[25], 3); gbwBite(X, 96, 24, 5, 5, 4, C[21]); gbwCrack(X, 84, 80, 76, 88, 5, D, C[15], 0);
    if (lv > 1) { gbwBite(X, 74, 6, 6, 7, 6, C[21]); gbwRip(X, [[82, 104], [88, 120], [80, 136]], 4, D, C[25], 7); gbwRip(X, [[34, 106], [30, 122], [36, 134]], 3, D, C[25], 8); gbwBite(X, 22, 96, 5, 6, 9, C[21]); gbwCrack(X, 36, 78, 28, 86, 10, D, C[15], 0); } }); }
function gbmTorsoW(img, lv) { const D = '#050308', C = GMP; return gbWreck(img, X => { gbwCrack(X, 250, 22, 262, 44, 11, D, C[20]); gbwRip(X, [[120, 96], [128, 110], [122, 124]], 3, D, C[5], 12); for (let i = 0; i < 4; i++) gbPx(X, 92 + i * 3, 133 + i * 2, 2, 5 + i * 3, C[9]);
    if (lv > 1) { gbwBite(X, 328, 32, 8, 9, 13, C[16]); gbwCrack(X, 70, 20, 60, 46, 14, D, C[20]); gbwRip(X, [[210, 70], [222, 90], [214, 110]], 4, D, C[5], 15); gbwRip(X, [[164, 130], [172, 156], [166, 180]], 4, D, C[30], 16); for (let i = 0; i < 5; i++) gbPx(X, 226 + i * 3, 148 + i * 2, 2, 6 + i * 4, C[9]); gbwBite(X, 96, 172, 6, 6, 17, C[1]); } }); }
/* the gallows he was cut from: the post behind him and the beam the blade runs along, baked for the whole frame */
function gbmGallows() { const ex = max(0, Math.ceil((W - 472) / 2)) + 16, w = 472 + ex * 2, h = 260, S = gfNew(w, h), M = GM, cx = w / 2;
  gfBone(S, cx + 6, 20, cx + 2, 259, 11, 13, M.W, { sq: 3, dk: 1, pat: gmGrain }); for (const s of [-1, 1]) gfBone(S, cx + 4 + s * 12, 62, cx + 4 + s * 70, 20, 6, 6, M.W, { sq: 2, dk: 1, pat: gmGrain });
  gfBone(S, 0, 14, w, 12, 10, 10, M.W, { sq: 3, pat: gmGrain }); gfRect(S, 0, 23, w, 3, M.I); gfRect(S, 0, 24, w, 1, M.I + 3); for (let x = 14; x < w; x += 42) { gfRect(S, x, 20, 3, 5, M.I); gfSet(S, x + 1, 21, M.I + 4); }
  const c = gfCanvas(S, GMP, GMP[16], null); c.ex = ex; return c; }
/* the blade: a great crescent on an iron stem, bevelled to a bright edge. k is its swing in steps of 0.08 radians */
function gbmBlade(k) { const N = 148, S = gfNew(N, N), M = GM, th = k * 0.08, c = cos(th), s = sin(th), loc = (x, y) => { const X = x - 74, Y = y - 74; return [X * c - Y * s, X * s + Y * c + 33]; };
  const cres = (u, v) => hypot(u, v - 10) < 56 && hypot(u, v + 14) > 56, d1 = (u, v) => 56 - hypot(u, v - 10);
  gfField(S, 0, 0, N, N, M.I, (x, y) => { const p = loc(x, y); return abs(p[0]) < 4.5 && p[1] > 0 && p[1] < 50; }, (x, y) => 3 * sqrt(max(0, 1 - (loc(x, y)[0] / 5) ** 2)), { k: 1.6, sh: 0 });
  gfField(S, 0, 0, N, N, M.I, (x, y) => { const p = loc(x, y); return cres(p[0], p[1]) && d1(p[0], p[1]) >= 7; }, (x, y) => { const p = loc(x, y); return -hypot(p[0], p[1] + 14) * 0.12; }, { k: 1, sh: 0 });
  gfField(S, 0, 0, N, N, M.S, (x, y) => { const p = loc(x, y); return cres(p[0], p[1]) && d1(p[0], p[1]) < 7; }, (x, y) => { const p = loc(x, y); return d1(p[0], p[1]) * 0.9; }, { k: 1.3, sh: 0, amb: 0.25 });
  const put = (u, v, val) => { const X = u * c + (v - 33) * s + 74, Y = -u * s + (v - 33) * c + 74; gfSet(S, X, Y, val, 1); };
  for (let a = -0.9; a <= 0.9; a += 0.02) { put(sin(a) * 44, 10 + cos(a) * 44, M.I + 1); } for (const u of [-30, -15, 15, 30]) { const v = 10 + sqrt(40 * 40 - u * u); for (const [i, j, t] of [[0, 0, 4], [1, 0, 3], [0, 1, 3], [1, 1, 1]]) put(u + i, v + j, M.I + t); }
  for (let v = 36; v < 46; v++) for (let u = -8; u <= 8; u++) put(u, v, v === 36 || v === 45 || abs(u) === 8 ? M.I : u < -3 ? M.I + 4 : u < 3 ? M.I + 3 : M.I + 1); for (let v = 2; v < 8; v++) for (let u = -3; u <= 3; u++) put(u, v, abs(u) === 3 || v === 2 || v === 7 ? M.I : M.I + 3);
  return gfCanvas(S, GMP, GMP[11], null); }
/* the lantern on a square, so it can swing in whole-pixel steps */
function gbmLan64(img) { const c = mk(64, 64); c.getContext('2d').drawImage(img, 32 - 15, 32 - 28); return c; }

function gbmShoulder(C, s) { return [GB.zx + s * 112 + C.sway, 92 + (C.slump || 0) * 40 + C.rise + C.dip + round(gbmBreath(C, 0) * 1.2)]; }
const gbmArmP = (al, s, r, len, t) => { const k = floor((al + s * 0.5) / 2); return al > len * 0.3 && al < len * 0.82 && k % 3 !== 0 ? gfQ(GM.R, k % 3 === 1 ? max(1, t - 1) : t) : -1; };
const gbmForeP = (al, s, r, len, t) => al > len - 20 && al < len - 9 ? gfQ(GM.I, al > len - 11 || al < len - 18 ? 1 : (abs(s) < 2 && al > len - 16 && al < len - 13 ? 4 : t)) : al > len * 0.3 && al < len * 0.6 && floor((al - s * 0.5) / 2) % 3 !== 0 ? gfQ(GM.R, max(1, t - 1)) : -1;
/* shoulder, elbow, wrist for any giant on the shared hand rig: a raised hand is entered from below, a low one reached down to */
function gfArm(key, sh, wr, up, s) { let tx, ty; if (up) { tx = wr[0] - s * 38; ty = wr[1] + 60; } else { tx = wr[0] + (sh[0] - wr[0]) * 0.46 + s * 20; ty = wr[1] + (sh[1] - wr[1]) * 0.46 - 6; } const e = gflElbow(key + s, tx - GB.zx, ty); return [sh[0], sh[1], e[0] + GB.zx, e[1], wr[0], wr[1]]; }
function gbmEye(hx, hy, s, a) { const x = s < 0 ? -15 : 17, y = (s < 0 ? 2 : 3) - 46; return [hx + round(x * cos(a) - y * sin(a)), hy + 46 + round(x * sin(a) + y * cos(a))]; }
function gbmBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt; if (!C || !sp.scene) return;
  const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, f30 = floor(t * 30);
  gbExtClip(X0);
  const off = round((1 - rv) * 120); gbExtDraw(sp, 'scene', X0, off); g.drawImage(sp.scene, X0, off);
  /* the hanged that still sway, the fire in the boughs once the lightning has been */
  sp.ropes.forEach((r, i) => { const L = [58, 44, 50, 66][i], an = sin(t * 1.1 + i * 1.7) * 0.11 + sin(t * 0.37 + i) * 0.06 + C.sv * 0.0008, x0 = X0 + 236 + r[0], y0 = r[1] + off, x1 = x0 + sin(an) * L, y1 = y0 + cos(an) * L; line(g, x0, y0, x1, y1, GBM[2][3], 1); g.drawImage(sp.hang[i & 1], round(x1) - 8, round(y1) - 2); });
  if (C.burn > 0) { const n = min(sp.pts.length, 26), k = floor(n * C.burn); for (let i = 0; i < k; i++) { const p = sp.pts[floor(i * sp.pts.length / n)], h1 = hash(i, 3); if (C.burn < 1 && hash(i, f30 >> 1) < 0.3) continue; flame(X0 + p[0], p[1] + off - 2, round(1 + h1 * 2.5), '#a8300c', '#ffa03a', '#fff6d8'); } }
  if (C.zap > 0 && (f30 & 1)) { gbmBolt(X0 + 236 + (hash(1, floor(C.zap * 20)) - 0.5) * 120, -gbVY(), X0 + 236, 34 + off, f30, true); g.fillStyle = 'rgba(190,232,255,0.12)'; g.fillRect(X0 - sp.gal.ex, -gbVY(), sp.gal.width, GY + gbVY()); }
  g.drawImage(sp.gal, X0 - sp.gal.ex, GBMC.PY - 30 + off * 2);
  if (rv < 0.4) return;
  const hp = gbmHeadPos(C), cp = gbmCorePos(C), tr = C.trem > 0.05 ? C.trem : 0, hx = round(hp[0] - cx + (tr ? sin(t * 61) * 1.2 * tr : 0)), hy = round(hp[1] + (tr ? sin(t * 47) * tr : 0)), bx = round(zx + C.sway - cx), ty = round(30 + (C.slump || 0) * 52 + C.rise + C.dip) + round(gbmBreath(C, 0) * 1.2), wl = GB.stage === 'death' ? 2 : ph, WK = C.wd || {}, lit = C.eye > 0.5, hot = GB.hitT > 0, col = GBMC.EYE[ph], P = GB.pn, p32 = sp.p32;
  const arms = C.hands.map(h => { const a = gfArm('m', gbmShoulder(C, h.s), ghWrist(sp.hands, h), ghUp(h), h.s); a.push(h); return a; });
  for (const a of arms) gflLimb('mU' + a[6].s, a[0] - cx, a[1], a[2] - cx, a[3], 27, 21, GM.F, { pat: gbmArmP, dk: 1 }, p32);
  g.drawImage(sp['torso' + wl] || sp.torso, bx - 170, ty);
  /* nooses that hang from the ends of the yoke */
  for (const s of [-1, 1]) { const x0 = bx + s * 152, y0 = ty + 52, an = sin(t * 1.3 + s) * 0.1 - C.sv * 0.002, x1 = x0 + sin(an) * 30, y1 = y0 + cos(an) * 30; gbmRope(x0, y0, x1, y1, 1); gbmLoop(x1 + sin(an) * 8, y1 + cos(an) * 8, 5, 8, GBM[2][0], GBM[2][5]); }
  /* when the hood hangs down the neck pays out after it */
  { const nx = bx, ny = ty + 58; if ((C.slump || 0) > 0.15 && hypot(hx - nx, hy + 30 - ny) > 26) gflLimb('mN', nx, ny, hx, hy + 30, 24, 20, GM.F, { dk: 1 }, p32); }
  /* the hood */
  const tk = clamp(round(C.head.tilt / 0.07), -3, 3), ta = tk * 0.07, hsp = gfTurn(sp, sp['head' + wl] ? 'head' + wl : 'head', tk, 0.07, 60, 142); g.drawImage(hsp, hx - 60, hy - 96);
  if (P.head.flash > 0) gbcAdd(() => { g.globalAlpha = 0.5; g.drawImage(hsp, hx - 60, hy - 96); });
  { const nh = alive().length ? near({ x: hp[0] }) : null, look = nh ? clamp((nh.x - hp[0]) / 40, -3, 3) : 0, e = C.eye, k = C.eyeK, c0 = hot ? '#ffffff' : col, c1 = hot ? '#ffffff' : GBMC.EYE2[ph], bl = (t * 0.31 % 1) < 0.03 && !C.atk;
    for (const s of [-1, 1]) { const E = gbmEye(hx, hy, s, ta), ex = E[0], ey = E[1], big = s < 0; if (e <= 0.02) continue; if (e < 0.5 || bl || k < -0.85) { g.fillStyle = GBMC.DK[ph]; g.fillRect(ex - 2 + round(look), ey, 5, 1); continue; }
      const hh = k < -0.3 ? 2 : k > 0.5 ? 6 : 4, w = (big ? 10 : 8) + (k > 0.5 ? 2 : 0); g.fillStyle = GBMC.DK[ph]; g.fillRect(ex - w / 2 + round(look * 0.6), ey - hh / 2, w, hh); g.fillStyle = c0; g.fillRect(ex - w / 2 + 2 + round(look * 0.8), ey - hh / 2 + (hh > 2 ? 1 : 0), w - 4, max(1, hh - 2)); g.fillStyle = c1; g.fillRect(ex - 1 + round(look), ey - 1 + (hh > 2 ? 0 : 1), 2, hh > 2 ? 2 : 1);
      if (k > 0.5) { gbFlame(ex + s * 4, ey - 3, 3 + ph, s * 2.2, GBMC.DK[ph], c0, c1); } glow(ex, ey, 10 + ph * 3 + (k > 0.5 ? 6 : 0), ph > 1 ? 'rgba(255,140,60,0.9)' : 'rgba(150,240,190,0.9)', k > 0.5 ? 0.55 : 0.35); } }
  /* the lantern on the tail of his noose */
  if (!C.core.gone) { const X = round(cp[0] - cx), Y = round(cp[1]), op = P.core.open, an = C.core.ang, kx = hx - 33, ky = hy + 55, pul = 0.5 + 0.5 * sin(t * (5 + ph * 2)), topx = X - sin(an) * 24, topy = Y - cos(an) * 24, lsp = gfTurn(sp, 'lan', clamp(round(-an / 0.1), -8, 8), 0.1, 32, 32), m = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(X + round(x * cos(an) + y * sin(an)), Y + round(-x * sin(an) + y * cos(an)), w, h); };
    gbmRope(kx, ky, topx, topy, 2); g.drawImage(lsp, X - 32, Y - 32);
    if (P.core.flash > 0) gbcAdd(() => { g.drawImage(lsp, X - 32, Y - 32); g.drawImage(lsp, X - 32, Y - 32); }); { const n = WK.core || 0, I = GBM[3]; if (n > 1) { m(-7, -6, 1, 5, '#e8f4ff'); m(-6, -2, 3, 1, '#e8f4ff'); } if (n > 4) { m(4, -8, 1, 6, '#e8f4ff'); m(2, -3, 3, 1, '#e8f4ff'); m(-9, 6, 4, 3, I[1]); } if (n > 7) { m(5, -11, 4, 4, I[1]); m(-2, 4, 5, 1, '#e8f4ff'); } }
    if (lit) { const hh = round(5 + pul * 3 + (op ? 3 : 0)); m(-4, 6 - hh, 8, hh + 3, '#a8300c'); m(-3, 7 - hh, 6, hh + 1, op ? '#ffd27a' : '#ff9a3a'); m(-1, 9 - hh, 3, hh - 2, op ? '#ffffff' : '#ffe6a0'); glow(X, Y, 30 + pul * 6 + (op ? 16 : 0), op ? 'rgba(255,220,150,0.9)' : 'rgba(255,150,70,0.9)', 0.4 + (op ? 0.25 : 0)); } }
  for (const a of arms) { const h = a[6]; gflLimb('mF' + h.s, a[2] - cx, a[3], a[4] - cx, a[5], 22, 14, GM.F, { pat: gbmForeP }, p32, P[h.pn].flash > 0); const wx = a[4] - cx, wy = a[5] - 8; gbmRope(wx, wy, wx + sin(h.ca) * 18, wy + cos(h.ca) * 18, 1); }
  /* behind the lane the heroes fight in he falls back two steps */
  g.fillStyle = 'rgba(2,5,7,0.25)'; g.fillRect(X0 - sp.gal.ex, 150, sp.gal.width, 14); g.fillStyle = 'rgba(2,5,7,0.42)'; g.fillRect(X0 - sp.gal.ex, 164, sp.gal.width, GY - 164);
  for (const d of C.decals) { const X = round(zx + d.x - cx), n = d.sm ? 3 : 6; if (d.t < 1 && (floor(t * 10) & 1)) continue; g.fillStyle = '#020507'; for (let i = 0; i < n; i++) { const k = hash(d.x | 0, i), s = i & 1 ? 1 : -1, l = round((d.sm ? 5 : 9) + k * (d.sm ? 6 : 16)); g.fillRect(X + (s > 0 ? 2 : -l - 2), GY - 1 - (i % 3), l, 1); g.fillRect(X + s * (l + 2) - 1, GY - 3 - (i % 3), 2, 2); } g.fillRect(X - 3, GY - 3, 6, 3); }
}
/* the blade on its chain, hung from a block that runs along the gallows beam */
function gbmBladeDraw(cx) { const C = GB.c, sp = GB.def.spr, bl = C.bl, px = round(GB.zx + bl.px - cx), py = GBMC.PY, th = bl.th, L = bl.L, w = (th - (GB.bth ?? th)), k = clamp(round(th / 0.08), -18, 18), ex = px + sin(th) * (L - 33), ey = py + cos(th) * (L - 33); GB.bth = th;
  if (abs(w) > 0.025) for (let q = 1; q <= 4; q++) { const t0 = th - w * q * 0.9, t1 = th - w * (q - 1) * 0.9; for (const [rr, c] of [[L - 1, q < 2 ? '#ffffff' : q < 3 ? '#c8d0e0' : '#6e7690'], [L - 5 - q * 2, q < 3 ? '#9aa2b8' : '#4a5068']]) line(g, px + sin(t0) * rr, py + cos(t0) * rr, px + sin(t1) * rr, py + cos(t1) * rr, c, q < 3 ? 2 : 1); }
  gbChainLive(px, py + 4, px + sin(th) * (L - 62), py + cos(th) * (L - 62), 0, true, 0);
  const I = GMP; g.fillStyle = I[11]; g.fillRect(px - 8, py - 6, 16, 12); g.fillStyle = I[13]; g.fillRect(px - 7, py - 5, 14, 10); g.fillStyle = I[14]; g.fillRect(px - 7, py - 5, 14, 2); g.fillStyle = I[12]; g.fillRect(px - 7, py + 2, 14, 3); g.fillStyle = I[11]; g.fillRect(px - 5, py - 8, 4, 4); g.fillRect(px + 2, py - 8, 4, 4); g.fillStyle = I[15]; g.fillRect(px - 4, py - 7, 2, 2); g.fillRect(px + 3, py - 7, 2, 2); g.fillRect(px - 6, py - 4, 1, 1);
  const img = sp['bl' + k] || (sp['bl' + k] = gbmBlade(k)); g.drawImage(img, round(ex) - 74, round(ey) - 74); }

/* ================= PESTDOKTORN: the plague doctor who drowned his town. He stands waist-deep before the sluice he locked,
   beak and brim over the street, censer in one long glove ================= */
/* materials: 0 waxed cloth, 1 mask leather, 2 brass, 3 iron, 4 glove hide, 5 void */
const GBD = [
  ['#020304', '#06080b', '#0c1014', '#141a1e', '#1e272a', '#2b3838', '#3d4e48', '#566a5a', '#768c70'],
  ['#0a0806', '#1c1610', '#32281c', '#4e3e2a', '#6e583a', '#8e744c', '#ae9462', '#ccb480', '#e6d4a4'],
  GBR[1], GBM[3],
  ['#0c0c0a', '#22221a', '#3e3e2e', '#5e5c44', '#807c5c', '#a29c76', '#c2bc94', '#e0dab4', '#f4f0d4'],
  ['#020206', '#020206']];
const GBD_SICK = ['#3a4a0e', '#8aa81e', '#d8f05a'];
/* what is left to stand on: the slate roof of a drowned shed (tall = 1, with its wall) or a sluice walkway hung on chains (tall = 0) */
function gbdRoof(tall) { const h = tall ? 46 : 14, c = mk(76, h), X = c.getContext('2d'), PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0];
  if (tall) { gbPx(X, 5, 12, 66, 34, PL[0]); gbPx(X, 6, 12, 64, 34, PL[3]); gbPx(X, 6, 12, 3, 34, PL[5]); gbPx(X, 62, 12, 8, 34, PL[2]); for (let y = 17; y < 46; y += 6) { gbPx(X, 6, y, 64, 1, PL[1]); for (let x = 10 + ((y / 6) & 1) * 6; x < 68; x += 12) gbPx(X, x, y - 5, 1, 5, PL[1]); } gbPx(X, 28, 20, 20, 26, PL[0]); gbPx(X, 30, 22, 16, 24, PL[1]); line(X, 30, 22, 45, 45, PL[4]); line(X, 45, 22, 30, 45, PL[4]); gbPx(X, 6, 12, 64, 2, PL[0]); }
  gbPx(X, 0, 1, 76, 12, PL[0]); gbPx(X, 1, 2, 74, 4, PL[7]); gbPx(X, 1, 2, 74, 1, PL[10]); gbPx(X, 1, 6, 74, 6, PL[4]); for (let x = 2; x < 74; x += 9) { gbPx(X, x, 3, 1, 3, PL[5]); gbPx(X, x + 4, 6, 1, 6, PL[2]); gbPx(X, x + 5, 6, 3, 1, PL[6]); } gbPx(X, 1, 11, 74, 1, PL[1]);
  if (tall) { gbPx(X, 54, 0, 9, 3, PL[2]); gbPx(X, 55, 0, 7, 1, PL[6]); for (const x of [10, 22, 40]) { gbPx(X, x, 1, 4, 2, PL[8]); gbPx(X, x + 1, 3, 2, 3, PL[6]); } } else for (const x of [3, 70]) { gbPx(X, x, 0, 3, 14, PL[0]); gbPx(X, x + 1, 1, 1, 12, PL[8]); }
  return c; }

/* the doctor coming apart: lv 1 after the first third, lv 2 after the second */
function gbdVialW(X, x, y, seed) { gbPx(X, x - 2, y - 6, 6, 11, '#05070a'); gbPx(X, x - 2, y + 2, 2, 3, '#cfe8d8'); gbPx(X, x + 2, y, 2, 5, '#8fb4a4'); gbPx(X, x, y + 3, 2, 2, '#9adf2a'); for (let i = 0; i < 3; i++) { const l = 6 + round(hash(i, seed) * 14); gbPx(X, x - 2 + i * 2, y + 5, 1, l, i & 1 ? '#5c8a14' : '#9adf2a'); gbPx(X, x - 2 + i * 2, y + 5 + l, 1, 1, '#d8ff6a'); } }
function gbdHeadW(img, lv) { const Ms = GBD[1], Cl = GBD[0], Br = GBD[2]; return gbWreck(img, X => {
    gbwBite(X, 121, 37, 6, 5, 3, Cl[0]); gbwRip(X, [[58, 8], [64, 17], [60, 27]], 3, '#05070a', Cl[7], 4); gbwCrack(X, 54, 64, 49, 80, 5, Ms[0], Ms[7], 0); for (let i = 0; i < 3; i++) gbPx(X, 30 + i * 9, 39 + (i & 1), 2, 3, '#05070a');
    if (lv > 1) { gbwBite(X, 9, 39, 9, 5, 7, Cl[0]); gbwBite(X, 58, 93, 3, 6, 8, Ms[0]); gbwCrack(X, 72, 64, 67, 100, 9, Ms[0], Ms[7]); gbwRip(X, [[78, 6], [84, 16], [79, 27]], 4, '#05070a', Cl[7], 10); gbwBite(X, 88, 6, 5, 4, 11, Cl[0]);
      for (let i = 0; i < 5; i++) { gbPx(X, 62 + (i & 1) * 3, 70 + i * 7, 1, 3, Ms[7]); gbPx(X, 61 + (i & 1) * 3, 73 + i * 7, 1, 2, Ms[1]); } gbPx(X, 60, 28, 9, 2, '#05070a'); gbPx(X, 66, 30, 4, 4, Br[1]); } }); }

/* ================= PESTDOKTORN, second drawing: every part placed by hand as flat pixel planes, no computed shading =================
   Light from the upper left. Ramps run outline, shadow, mid, light, edge. Shadows lean violet, lights lean sick olive. */
const GP = { C: ['#0c0a14', '#1a1824', '#2a2a32', '#3e4238', '#5c6248'], L: ['#1a0806', '#3a2418', '#5e4028', '#8a6a40', '#b89a5c'], B: ['#1a0806', '#7a5a20', '#c8963c', '#ffe6a0', '#ffffff'],
  G: ['#12041a', '#4a4038', '#7a705c', '#a8a084', '#d0cca8'], I: ['#050308', '#14121c', '#383646', '#5e5c78', '#a8a6c2'], RIM: '#8a9458' };
/* a hard-edged polygon, filled row by row; p is x,y,x,y,... */
function gpPoly(X, c, p) { let y0 = 1e9, y1 = -1e9; const n = p.length / 2; for (let i = 0; i < n; i++) { y0 = min(y0, p[i * 2 + 1]); y1 = max(y1, p[i * 2 + 1]); } X.fillStyle = c;
  for (let y = floor(y0); y <= y1; y++) { const xs = [], yy = y + 0.5; for (let i = 0; i < n; i++) { const ax = p[i * 2], ay = p[i * 2 + 1], j = (i + 1) % n, bx = p[j * 2], by = p[j * 2 + 1]; if ((ay <= yy) !== (by <= yy)) xs.push(ax + (yy - ay) / (by - ay) * (bx - ax)); } xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) { const a = round(xs[k]), b = round(xs[k + 1]); if (b > a) X.fillRect(a, y, b - a, 1); } } }
function gpDisc(X, c, cx, cy, r) { X.fillStyle = c; for (let y = -r; y <= r; y++) { const w = floor(sqrt(r * r - y * y + r * 0.8)); X.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
/* a fold of hanging cloth: a dark wedge with a lit lip on its left */
function gpFold(X, R, x0, y0, x1, y1, w) { gpPoly(X, R[1], [x0, y0, x1 - w, y1, x1 + w, y1]); line(X, x0 - 1, y0 + 2, x1 - w - 1, y1, R[4], 1); }
/* finish a part: a rim of light on the upper left edge, then a closed dark outline */
function gpOut(c, ink, rim) { const w = c.width, h = c.height, X = c.getContext('2d'), im = X.getImageData(0, 0, w, h), d = im.data, op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0, rr = rim ? [parseInt(rim.slice(1, 3), 16), parseInt(rim.slice(3, 5), 16), parseInt(rim.slice(5, 7), 16)] : null, e = [];
  if (rr) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (op(x, y) && !op(x, y - 1) && (x + y * 2 < (w + h) * 0.9)) e.push(x, y); for (let i = 0; i < e.length; i += 2) { const k = (e[i + 1] * w + e[i]) * 4; d[k] = rr[0]; d[k + 1] = rr[1]; d[k + 2] = rr[2]; } X.putImageData(im, 0, 0); }
  const o = mk(w, h), O = o.getContext('2d'), s = mk(w, h), Sx = s.getContext('2d'); Sx.drawImage(c, 0, 0); Sx.globalCompositeOperation = 'source-in'; Sx.fillStyle = ink; Sx.fillRect(0, 0, w, h); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) O.drawImage(s, x, y); O.drawImage(c, 0, 0); return o; }
function gpBuckle(X, x, y, w, h) { const B = GP.B; gbPx(X, x, y, w, h, B[1]); gbPx(X, x, y, w - 1, h - 1, B[2]); gbPx(X, x + 1, y + 1, w - 2, h - 2, '#0c0a14'); gbPx(X, x, y, 2, 1, B[3]); gbPx(X, x + (w >> 1), y + 1, 1, h - 2, B[2]); }
function gpVial(X, x, y, lv, tilt) { gbPx(X, x + 1, y - 3, 1, 3, GP.L[1]); gbPx(X, x - 1 + tilt, y, 5, 12, '#0c0a14'); gbPx(X, x + tilt, y + 1, 3, 10, '#2a3020'); gbPx(X, x + tilt, y + 11 - lv, 3, lv, '#8a9a2a'); gbPx(X, x + tilt, y + 11 - lv, 3, 1, '#c8d25a'); gbPx(X, x + tilt, y + 1, 1, 9, '#5c6248'); gbPx(X, x + tilt, y, 3, 2, GP.L[3]); }

function gbdHead() { const c = mk(130, 118), X = c.getContext('2d'), C = GP.C, L = GP.L, B = GP.B;
  /* straps round the back of the hood */
  gpPoly(X, L[1], [22, 46, 38, 46, 38, 54, 22, 55]); gpPoly(X, L[1], [92, 46, 106, 47, 106, 54, 92, 54]);
  /* the hood of the mask */
  gpPoly(X, L[2], [36, 40, 94, 40, 99, 58, 91, 72, 77, 79, 53, 79, 39, 72, 31, 58]); gpPoly(X, L[3], [36, 40, 54, 40, 47, 70, 39, 72, 31, 58]); gpPoly(X, L[1], [83, 40, 94, 40, 99, 58, 91, 72, 81, 76, 86, 58]); gpPoly(X, L[1], [34, 40, 96, 40, 96, 45, 34, 45]);
  line(X, 65, 41, 65, 62, L[1], 1); for (let y = 44; y < 62; y += 5) gbPx(X, 63, y, 5, 1, L[0]);
  /* the beak: two facets meeting on a stitched ridge, a brass ferrule on the tip */
  gpPoly(X, L[2], [51, 62, 79, 62, 75, 84, 69, 104, 65, 114, 61, 104, 55, 84]); gpPoly(X, L[3], [51, 62, 63, 62, 63, 104, 61, 104, 55, 84]); gpPoly(X, L[1], [71, 62, 79, 62, 75, 84, 69, 104, 67, 108, 69, 84]); gpPoly(X, L[4], [53, 63, 57, 63, 59, 84, 57, 84]);
  line(X, 64, 62, 65, 108, L[0], 1); for (let y = 66, i = 0; y < 100; y += 6, i++) { gbPx(X, 62 - (i & 1), y, 2, 1, L[4]); gbPx(X, 66 + (i & 1), y + 1, 2, 1, L[0]); }
  gbPx(X, 57, 78, 2, 1, L[0]); gbPx(X, 57, 82, 2, 1, L[0]); gbPx(X, 71, 80, 2, 1, L[0]);
  gpPoly(X, B[1], [61, 101, 69, 101, 67, 110, 65, 114, 63, 110]); gpPoly(X, B[2], [61, 101, 65, 101, 65, 112, 63, 110]); gbPx(X, 62, 102, 1, 3, B[3]); gbPx(X, 61, 100, 8, 1, B[0]);
  /* goggles: tarnished rings with a broken highlight, deep glass */
  gpPoly(X, L[1], [57, 46, 73, 47, 73, 52, 57, 52]); gbPx(X, 57, 46, 16, 1, L[3]); gbPx(X, 63, 49, 1, 2, L[4]); gbPx(X, 68, 49, 1, 2, L[4]);
  for (const ex of [48, 82]) { gpDisc(X, L[0], ex, 50, 15); gpDisc(X, L[1], ex, 50, 14); gpDisc(X, L[2], ex - 1, 49, 13); for (const a of [0.4, 1.3, 2.0, 2.9, 3.7, 4.4, 5.5]) gbPx(X, round(ex + cos(a + ex) * 13), round(50 + sin(a + ex) * 13), 1, 1, L[4]); gpDisc(X, B[0], ex, 50, 12); gpDisc(X, B[1], ex, 50, 11); X.save(); X.beginPath(); X.rect(ex - 12, 38, 14, 14); X.clip(); gpDisc(X, B[2], ex, 50, 11); X.restore(); gbPx(X, ex - 8, 41, 4, 1, B[3]); gbPx(X, ex - 10, 44, 1, 3, B[3]); gbPx(X, ex - 7, 42, 1, 1, B[4]); gpDisc(X, B[0], ex, 50, 8); gpDisc(X, '#0a0612', ex, 50, 7); gbPx(X, ex + 9, 55, 2, 2, B[0]); gbPx(X, ex - 11, 52, 2, 2, B[1]); }
  /* the hat: crown knocked askew, a wide brim that sags on the dark side */
  gpPoly(X, C[2], [43, 7, 79, 3, 88, 8, 91, 31, 39, 32, 40, 13]); gpPoly(X, C[3], [43, 7, 58, 5, 55, 31, 39, 32, 40, 13]); gpPoly(X, C[1], [77, 4, 88, 8, 91, 31, 80, 31]); gpPoly(X, C[1], [60, 5, 70, 10, 77, 4]); gpPoly(X, C[4], [43, 7, 48, 6, 46, 20, 42, 20]);
  gpPoly(X, L[2], [39, 25, 91, 24, 91, 31, 39, 32]); gpPoly(X, L[3], [39, 25, 56, 25, 56, 27, 39, 27]); gpPoly(X, L[1], [78, 24, 91, 24, 91, 31, 78, 31]); gpBuckle(X, 60, 22, 9, 11);
  gpPoly(X, C[2], [2, 41, 20, 32, 110, 31, 128, 40, 127, 47, 104, 41, 26, 41, 6, 46]); gpPoly(X, C[3], [20, 32, 72, 31, 72, 35, 20, 36, 6, 43, 4, 41]); gpPoly(X, C[1], [26, 41, 104, 41, 124, 46, 127, 47, 104, 45, 30, 45]); gpPoly(X, C[1], [96, 31, 110, 31, 128, 40, 118, 40]); gpPoly(X, C[4], [22, 32, 50, 32, 50, 33, 22, 33]);
  return gpOut(c, L[0], GP.RIM); }







/* ================= PESTDOKTORN: the fight =================
   He opens the sluice: the street floods and only the roofs are safe, and there his beak comes looking. Between floods he
   stabs with the beak (which then sticks: strike the mask) and throws vials that leave poison standing. The key round his neck is his heart. */
const GBDC = { EYE: ['#d8f05a', '#f0d040', '#ff7a2a'], EYE2: ['#fbffd8', '#fff6c0', '#ffe0a0'], DK: ['#5a6a0e', '#7a5a0e', '#8a2a0a'], HY: 102, TIP: 62,
  DECK: [['peck', 'vials', 'flood', 'peck', 'vials'], ['peck', 'flood', 'vials', 'peck', 'vials', 'flood'], ['vials', 'flood', 'peck', 'vials', 'peck', 'flood']],
  GAP: [1.2, 0.9, 0.6], TK: [1, 0.88, 0.76], REST: [1.8, 1.6, 1.35], NPK: [1, 2, 2], NV: [3, 4, 5], FPK: [1, 2, 3] };
GBDEF.doctor = GBDEF.plague = { name: 'PESTDOKTORN', sub: 'HAN SOM BEHÖLL SLUSSNYCKELN', hp: 480, introT: 4.2, deathT: 6.4, talk: null, plats: [[-140, 30, 72], [140, 30, 72], [-52, 62, 72]],
  plat(p, x0, y) { const sp = this.spr, PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0], X = x0 - 2; if (!sp.roof) return; if (p.y > GY - 50) g.drawImage(sp.roof, X, y - 2); else { for (const s of [8, 66]) { g.fillStyle = PL[0]; g.fillRect(X + s - 1, y + 10, 5, GY - y - 10); g.fillStyle = PL[5]; g.fillRect(X + s, y + 10, 3, GY - y - 10); g.fillStyle = PL[8]; g.fillRect(X + s, y + 10, 1, GY - y - 10); } line(g, X + 10, y + 14, X + 66, y + 36, PL[0], 3); line(g, X + 10, y + 14, X + 66, y + 36, PL[5], 1); line(g, X + 66, y + 14, X + 10, y + 36, PL[0], 3); line(g, X + 66, y + 14, X + 10, y + 36, PL[4], 1); g.drawImage(sp.walk, X, y - 2); } }, dust: ['#525e32', '#8a965a', '#12160e'],
  bake: [s => { s.scene = gbdScene(); s.roof = gbdRoof(1); s.walk = gbdRoof(0); s.p32 = gflPal(GDP); }, s => { s.back = gbdBack_(); s.back1 = gbdBackW(s.back, 1); s.back2 = gbdBackW(s.back, 2); }, s => { s.torso = gbdTorso(0); }, s => { s.head = gbdHead(); s.hands = ghSkins(0); s.cen = gbdCenser(); s.key = gbdKey(); }, s => { s.head1 = gbdHeadW(s.head, 1); s.head2 = gbdHeadW(s.head, 2); }, s => { s.torso1 = gbdTorsoW(s.torso, 1); s.torso2 = gbdTorsoW(s.torso, 2); },
    s => { s.torso0_1 = gbdTorso(-2); }, s => { s.torso0_2 = gbdTorso(2); }, s => { for (const k of [1, 2]) for (const f of [1, 2]) s['torso' + k + '_' + f] = gbdTorsoW(s['torso0_' + f], k); }],
  init() { const mkH = s => ({ s, x: s * 186, y: GY + 90, tx: s * 186, ty: GY + 90, k: 5, pose: 'open', fl: s < 0, open: false, restT: 0, busy: 0, ctrl: false, floor: false, ca: 0, cv: 0, mvx: 0, jit: 0, lp: 'open', ct: 0, sl: 0, up: 0, fell: 0, pn: gbPart(s < 0 ? 'handL' : 'handR', 20, 38, 1).gname });
    GB.c = { hands: [mkH(-1), mkH(1)], head: { x: 0, y: 110, vx: 0, vy: 0, tx: 0, ty: 110, tilt: 0, tv: 0, down: 0, landed: 0, fast: 0, pn: gbPart('head', 20, 60, 1.6).gname }, core: { low: 0, restT: 0, ang: 0, av: 0, gone: 0, pn: gbPart('core', 13, 36, 1.6).gname },
      wl: 0, wT: 0, wtk: 0, F: [], pools: [], sway: 0, sv: 0, tsway: 0, dip: 0, dv: 0, rise: 180, eye: 0, eyeK: 0, teye: 0, atk: null, gap: 1.2, deck: [], di: 0, next: '', trans: null, stag: 0, need: GB.S.max * 0.14, stagT: 0, addCd: 6, reveal: 0, sink: 0, boomT: 0, tgtI: 0, last: '',
      decals: [], rings: [], toll: 0, trem: 0, dustT: 1, i0: 0, i1: 0, d0: 0, d1: 0, seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.atk = null; C.F = []; C.pools = []; C.wT = 0; C.trans = null; C.stagT = 0; C.head.fast = 0; for (const h of C.hands) { h.ctrl = false; h.restT = 0; h.open = false; } C.core.restT = 0; C.head.down = 0; },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n === 'handL' || n === 'handR') { C.stag += dealt; C.hands[n === 'handL' ? 0 : 1].jit = 0.14; for (let i = 0; i < (heavy ? 8 : 4); i++) part(e.px + rnd(-12, 12), e.py - rnd(8, 40), dir * rnd(20, 120), -rnd(20, 140), rnd(0.4, 0.9), GBD[4][3 + floor(random() * 4)], { g: 620, s: 1 + floor(random() * 2) }); noise(0.12, 300, 0.3); }
    else if (n === 'head') { C.head.tv += dir * (heavy ? 1.6 : 0.8); sparks(e.px, e.py - 20, heavy ? 10 : 5, '#ffd27a'); tone(heavy ? 300 : 420, 260, 0.2, 0.1, 'square'); for (let i = 0; i < (heavy ? 8 : 4); i++) part(e.px + rnd(-10, 10), e.py - rnd(10, 60), dir * rnd(10, 90), -rnd(10, 110), rnd(0.5, 1), GBD[1][4 + floor(random() * 4)], { g: 500, s: 1 + floor(random() * 2) }); }
    else { C.core.av += dir * (heavy ? 8 : 5); sparks(e.px, e.py - 18, heavy ? 12 : 6, '#d8f05a'); tone(880, 700, 0.3, 0.12, 'triangle'); if (C.atk && C.atk.type === 'flood') { C.keyN = (C.keyN || 0) + 1; if (C.keyN % 3 === 0) { C.notch = (C.notch || 0) + 1; C.core.spin = 0.45; sparks(e.px, e.py - 30, 14, '#ffe6a0'); sfx.clang(); tone(300, 200, 0.3, 0.2, 'square'); shake = max(shake, 5); if (C.notch >= 3) C.sluice = 1; } } }
    C.sv += dir * (heavy ? 60 : 24); C.dv += heavy ? 30 : 12; },
  sync() { const S = GB.S; if (S.phase >= 2) plats = plats.filter(p => !p.gb || p.y > GY - 50); try { $('boss').textContent = S.phase === 2 ? 'PESTDOKTORN · VATTNET STIGER' : S.phase === 3 ? 'PESTDOKTORN · FEBERN' : 'PESTDOKTORN'; } catch (e) { } },
  hush(u, dt) { const C = GB.c; C.eye = max(0.3, 1 - u * 0.7); C.teye = -1; C.trem = 0; C.tsway = 0; C.head.fast = 0; C.head.tx = 0; C.head.ty = GBDC.HY + 6 + u * 10; for (const h of C.hands) { h.pose = 'open'; h.tx = h.x; h.ty = min(GY, h.y + dt * 14); h.k = 3; } gbdMove(dt); },
  intro(t, dt) { gbdIntro(t, dt); }, upd(dt) { gbdUpd(dt); }, death(t, dt) { gbdDeath(t, dt); }, back(cx) { gbdBack(cx); }, front(cx) { gbdFront(cx); } };
const gbdLive = C => C.eye > 0.05 ? 1 : 0;
function gbdBreath(C, lag) { return sin(GB.rt * 0.9 - (lag || 0)) * gbdLive(C); }
function gbdHeadPos(C) { return [GB.zx + C.head.x + C.sway * 0.5, C.head.y + C.rise * 0.9 + C.dip * 0.5 + gbdBreath(C, 0.7) * (C.head.fast ? 0 : 2)]; }
function gbdCorePos(C) { const o = C.core.out || 0, mx = GB.zx + C.sway + 24 + o, my = 142 + C.rise + C.dip, l = 22 + C.core.low * 30 - min(1, abs(o) / 70) * 46; const f = min(1, abs(o) / 70), y = min(GY - 20, my + cos(C.core.ang) * l); return [mx + sin(C.core.ang) * l, round(y + (GY - 112 - y) * f)]; }
/* the ground a hero would stand on at world x, near height y: a roof of this arena or the street */
function gbdFloor(x, y) { for (const p of plats) if (p.gb && abs(x - p.x) < p.w / 2 + 3 && abs(y - p.y) < 6) return p.y; return GY; }
function gbdMove(dt) { const C = GB.c, S = GB.S, zx = GB.zx, P = GB.pn;
  for (const h of C.hands) { const x0 = h.x, hp_ = P[h.pn];
    if (h.restT > 0) { h.restT -= dt; if (h.restT <= 0) { if (h.floor) { dust(zx + h.x, 6); noise(0.2, 220, 0.3); } h.open = false; h.floor = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = h.s * 186; h.ty = 150; h.k = 4; h.busy = 0.7; } } else if (h.busy > 0) h.busy -= dt;
    if (!h.ctrl) { h.x += (h.tx - h.x) * min(1, dt * h.k); h.y += (h.ty - h.y) * min(1, dt * h.k); }
    if (h.pose !== h.lp) { h.ct = 0.1; h.lp = h.pose; } if (h.ct > 0) h.ct -= dt; if (h.floor && h.restT > 0 && !h.sl && h.y > GY - 3) { h.sl = 1; dust(zx + h.x, 5); shake = max(shake, 3); noise(0.2, 160, 0.3); } if (!h.floor) h.sl = 0;
    h.mvx = (h.x - x0) / max(dt, 0.004); gbcSpring(h, 'ca', 'cv', clamp(-h.mvx * 0.004, -1.2, 1.2) + sin(GB.rt * 1.6 + h.s) * 0.12, dt, 22, 2.2); if (h.jit > 0) h.jit -= dt;
    hp_.open = h.open && h.restT > 0; hp_.px = zx + h.x; hp_.py = min(GY, h.y); }
  const hd = C.head, K = hd.fast || hd.down ? 170 : 36, Dm = hd.fast || hd.down ? 19 : 8; gbcSpring(hd, 'x', 'vx', hd.tx, dt, K, Dm); gbcSpring(hd, 'y', 'vy', hd.ty, dt, K, Dm);
  if (C.toll > 0) C.toll = max(0, C.toll - dt * 0.9); gbcSpring(hd, 'tilt', 'tv', clamp(hd.vx * 0.003, -0.2, 0.2) + sin(GB.rt * 15) * 0.07 * C.toll, dt, 50, 6);
  const hp = gbdHeadPos(C), a = C.atk, pk = a && a.pk, tipY = hp[1] + GBDC.TIP; P.head.px = hp[0]; P.head.py = min(GY, tipY); P.head.open = (hd.down > 0 && tipY > GY - 20) || !!(pk && pk.st === 'stuck' && pk.open);
  if (hd.down && !hd.landed && tipY > GY - 6) { hd.landed = 1; shake = max(shake, 9); kickY += 3; sfx.clang(); dust(hp[0], 10); sparks(hp[0], GY - 3, 10, '#ffd27a'); C.decals.push({ x: hp[0] - zx, t: 10 }); C.rings.push({ x: hp[0] - zx, y: GY - 6, t: 0, max: 0.4, r: 60, c: 1 }); C.dv += 90; }
  const co = C.core; { const fl = a && a.type === 'flood' && a.st === 'hold' && !hd.down, nh_ = fl && alive().length ? near({ x: zx + 24 }) : null, tg = nh_ ? (nh_.x < zx ? -92 : 92) - 24 : C.slT > 0 ? (co.out || 0) : 0; if (C.slT > 0) C.slT -= dt; if (fl && !co.outOn) { co.outOn = 1; tone(520, 1040, 0.35, 0.16, 'triangle'); sfx.clang(); } if (!fl) co.outOn = 0; if (co.spin > 0) co.spin -= dt; co.out = (co.out || 0) + (tg - (co.out || 0)) * min(1, dt * 3.5); if (fl) co.restT = max(co.restT, 0.4); } if (co.restT > 0) co.restT -= dt; co.low += ((co.restT > 0 ? 1 : 0) - co.low) * min(1, dt * 5); co.av += (-co.ang * 18 - co.av * 0.9 - C.sv * 0.014 + sin(GB.rt * 1.8) * 2 * gbdLive(C)) * dt; co.ang = clamp(co.ang + co.av * dt, -0.8, 0.8);
  const cp = gbdCorePos(C); P.core.px = cp[0]; P.core.py = min(GY, cp[1] + 22 + min(1, abs(co.out || 0) / 70) * 22); P.core.open = co.restT > 0.15 && co.low > 0.7 && !hd.down;
  gbcSpring(C, 'sway', 'sv', C.tsway, dt, 30, 6.5); gbcSpring(C, 'dip', 'dv', C.stagT > 0.7 && C.head.down ? 22 : 0, dt, 80, 8.5); C.eyeK += (C.teye - C.eyeK) * min(1, dt * 12); S.x = cp[0]; S.y = cp[1] + 22; S.px = S.x; S.py = S.y;
  C.wl += clamp(C.wT - C.wl, -dt / 0.6, dt / 0.45);
  for (const d of C.decals) d.t -= dt; C.decals = C.decals.filter(d => d.t > 0); if (C.decals.length > 14) C.decals.shift(); for (const r of C.rings) r.t += dt; C.rings = C.rings.filter(r => r.t < r.max); C.trem = max(0, C.trem - dt * 3);
  /* the censer smokes, his breath rattles in the beak */
  if (gbdLive(C)) { C.dustT -= dt; if (C.dustT <= 0) { C.dustT = rnd(0.12, 0.3); const h = C.hands[1]; if (h.pose !== 'fist' && h.y < GY - 20) { const x = zx + h.x + sin(h.ca) * 34, y = h.y + 4 + cos(h.ca) * 34; part(x + rnd(-3, 3), y - 8, rnd(-10, 10), -rnd(14, 34), rnd(0.9, 1.7), random() < 0.5 ? '#8a8e34' : '#52591f', { s: 2 + floor(random() * 2), a: 0.45, dr: 1.2, g: -10 }); } if (random() < 0.3) part(hp[0] + rnd(-4, 4), hp[1] + 60, rnd(-10, 10), rnd(6, 22), rnd(0.6, 1.1), '#c8c466', { s: 2, a: 0.3, dr: 1.2 }); } }
  const L = [[hp[0], hp[1], 60, 1], [cp[0], cp[1], 50, 1], [zx - 100 + C.sway, 110 + C.rise, 60, 0.8], [zx + 100 + C.sway, 110 + C.rise, 60, 0.8], [zx, 150, 90, 0.5]]; for (const h of C.hands) if (h.y < GY + 30) L.push([zx + h.x, h.y - 20, 40, 0.9]); gbLights(L); }
/* one stab of the beak. Returns true when it is over */
function gbdPeck(C, a, dt, ph, T, stuckT, open) { const zx = GB.zx, hd = C.head, lv = alive(); let pk = a.pk; if (!pk) { const tg = gbcTarget(C); if (!tg) return true; pk = a.pk = { st: 'aim', t: 0, T, x: clamp(tg.x - zx, -200, 200), y: GY, tgi: heroes.indexOf(tg), open: open ? 1 : 0, sT: stuckT }; tone(500, 300, 0.3, 0.12, 'square'); }
  pk.t += dt; const tg = heroes[pk.tgi];
  if (pk.st === 'aim') { const u = pk.t / pk.T; if (pk.t < pk.T - 0.42 && tg && tg.st !== 'dead') { pk.x = clamp(tg.x + (tg.vx || 0) * 0.1 - zx, -200, 200); pk.y = gbdFloor(tg.x, tg.y); } hd.fast = 0; hd.tx = pk.x; hd.ty = GBDC.HY - 22 - u * 8; C.tsway = pk.x * 0.22; C.teye = pk.t < pk.T - 0.42 ? -0.7 : 1; C.trem = max(C.trem, u * 0.4); if (pk.t >= pk.T) { pk.st = 'stab'; pk.t = 0; hd.fast = 1; hd.ty = pk.y - GBDC.TIP + 3; noise(0.2, 900, 0.4, 0.6, 0, 2400); } }
  else if (pk.st === 'stab') { C.teye = 1; if (pk.t >= 0.12) { const wx = zx + pk.x; pk.st = 'stuck'; pk.t = 0; gbtHit(wx, pk.y, 18, 1); shake = max(shake, 8); kickY += 3; sfx.clang(); sparks(wx, pk.y - 2, 12, '#ffd27a'); dust(wx, 8); gbcChips(wx, pk.y - 2, 8, 90); C.dv += 110; if (pk.y >= GY) C.decals.push({ x: pk.x, t: 8, sm: 1 }); C.rings.push({ x: pk.x, y: pk.y - 4, t: 0, max: 0.3, r: 36, c: 1 });
      for (const x of lv) if (abs(x.x - wx) < 18 && x.y > pk.y - 46 && x.y < pk.y + 30) gbHurt(x, 18, sign(x.x - wx) || 1, 'peck'); } }
  else { C.teye = pk.open ? -1 : 0.5; C.trem = max(C.trem, pk.open ? 0.5 : 0); if (pk.t >= pk.sT) { hd.fast = 0; hd.ty = GBDC.HY; hd.vy -= 60; gbcChips(zx + pk.x, pk.y - 2, 5, 70); a.pk = null; return true; } }
  return false; }
function gbdPick(C, ph) { const free = gbcFree(C); let name = C.next; C.next = '';
  if (!name) { if (C.di >= C.deck.length) { C.deck = GBDC.DECK[ph].slice(); C.di = 0; for (let i = 0; i + 1 < C.deck.length; i += 2) if (gbR() < 0.4) { const t = C.deck[i]; C.deck[i] = C.deck[i + 1]; C.deck[i + 1] = t; } } name = C.deck[C.di++]; }
  if (name === 'vials' && !free.length) name = 'peck'; if (name === C.last && name === 'flood') name = 'peck'; C.last = name;
  if (name === 'peck') C.atk = { type: 'peck', st: 'run', t: 0, n: GBDC.NPK[ph], pk: null };
  else if (name === 'vials') { const h = free[floor(gbR() * free.length)]; C.atk = { type: 'vials', st: 'tele', t: 0, T: 0.7, hi: C.hands.indexOf(h) }; h.ctrl = true; h.pose = 'curl'; tone(300, 500, 0.4, 0.12, 'triangle'); }
  else { C.atk = { type: 'flood', st: 'tele', t: 0, T: 1.5, n: GBDC.FPK[ph], w: 0, pk: null }; tone(90, 60, 1.4, 0.3, 'sawtooth'); noise(1.4, 300, 0.4, 0.4, 0, 900); } }
function gbdUpd(dt) { const C = GB.c, S = GB.S, ph = S.phase - 1, lv = alive(), nh = lv.length ? near({ x: GB.zx + C.head.x }) : null, HY = GBDC.HY, zx = GB.zx; C.addCd -= dt; C.eye = 1; C.rise += (0 - C.rise) * min(1, dt * 4); C.teye = 0;
  if (!C.trans && ((S.phase === 1 && S.hp <= S.max * 0.66) || (S.phase === 2 && S.hp <= S.max * 0.33))) { C.trans = { t: 0, to: S.phase + 1, did: 0 }; C.atk = null; C.F = []; C.wT = 0; C.stagT = 0; C.stag = 0; C.head.down = 0; C.head.landed = 0; C.head.fast = 0; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; if (h.restT > 0 || h.y > 160) h.restT = 0.01; } shots = shots.filter(s => s.mine); sfx.roar(); shake = max(shake, 10); slow = max(slow, 0.5); C.dv -= 80; }
  if (C.trans) { const tr = C.trans; tr.t += dt; C.head.ty = tr.t < 0.9 ? HY + 8 - tr.t * 30 : HY - 16; C.head.tx = 0; C.teye = 1; C.tsway = sin(tr.t * 20) * (tr.t < 1 ? 3 : 0); for (const x of lv) x.inv = max(x.inv, 0.15);
    for (const h of C.hands) if (!(h.restT > 0) && tr.t < 2) { h.tx = h.s * (150 - min(1, tr.t) * 30); h.ty = 150 - min(1, tr.t / 0.9) * 80; h.k = 6; h.pose = tr.t > 0.5 ? 'fist' : 'open'; } else if (tr.t >= 2 && h.pose === 'fist') { h.pose = 'open'; h.tx = h.s * 186; h.ty = 150; }
    if (tr.t > 0.9 && !tr.did) { tr.did = 1; S.phase = tr.to; C.toll = 1; sfx.thunder(); sfx.boom(); flash = max(flash, 0.2); shake = max(shake, 13); for (const k of [0.4, 0.6, 0.85]) shockRing(zx, GY - 1, 240, tr.to > 2 ? 2 : 1, k); C.dv += 120;
      if (tr.to === 2) { for (const pl of plats.filter(p => p.gb && p.y <= GY - 50)) { try { rubble(pl.x, pl.y, pl.y + 10, 22, 0); } catch (e) { } for (let i = 0; i < 26; i++) part(pl.x + rnd(-pl.w / 2, pl.w / 2), pl.y + rnd(0, 6), rnd(-60, 60), -rnd(0, 120), rnd(0.5, 1.1), GBD[0][3 + floor(random() * 4)], { g: 620, s: 2 + floor(random() * 2) }); star(pl.x, pl.y, 50, 1); } plats = plats.filter(p => !p.gb || p.y > GY - 50); }
      for (const x of heroes) if (x.st === 'dead' && lv.length) { x.x = lv[0].x; x.y = GY; x.vx = x.vy = 0; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2.5; star(x.x, GY - 20, 60); }
      banner('', gbLine(tr.to, tr.to === 2 ? 'VATTNET STIGER FÄRDIGT' : 'FEBERN GÅR ÖVER')); $('boss').textContent = tr.to === 2 ? 'PESTDOKTORN · VATTNET STIGER' : 'PESTDOKTORN · FEBERN';
      spawn('husk', zx - 150); if (twoP) spawn('husk', zx + 150); C.addCd = 20; }
    if (tr.t > 2.6) { C.trans = null; C.gap = 0.7; C.deck = []; C.di = 0; } gbdMove(dt); gbdWorld(dt, C); return; }
  if (C.sluice) { C.sluice = 0; C.notch = 0; C.keyN = 0; C.slT = 1.2; C.stag = C.need; C.long = 1; sfx.boom(); noise(1.2, 400, 0.6, 0.5, 0, 1200); }
  if (C.stagT > 0) { C.stagT -= dt; C.teye = -1; C.tsway = C.stagT > 0.7 ? C.head.tx * 0.4 : 0; if (C.stagT <= 0.7 && C.head.down) { C.head.down = 0; C.head.landed = 0; C.head.ty = HY; dust(zx + C.head.x, 8); C.dv -= 70; C.toll = 0.6; sfx.roar(); shake = max(shake, 7); } if (C.stagT <= 0) C.gap = 0.5; }
  else if (C.stag >= C.need) { C.stag = 0; if (!C.long) C.need *= 1.3; C.stagT = C.long ? 6.5 : 4; C.atk = null; C.F = []; C.wT = 0; C.head.fast = 0; C.head.down = 1; C.head.landed = 0; C.head.tx = clamp(nh ? (nh.x - zx) * 0.5 : 0, -70, 70); C.head.ty = GY - GBDC.TIP + 4; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = clamp(h.x, -200, 200); if (abs(h.tx - C.head.tx) < 60) h.tx = C.head.tx + h.s * 80; h.ty = GY; h.k = 7; h.floor = true; h.open = true; h.restT = C.long ? 5.9 : 3.4; }
    C.long = 0; sfx.roar(); shake = max(shake, 12); slow = max(slow, 0.4); flash = max(flash, 0.15); C.toll = 1; C.dv += 140; }
  else {
    if (!C.atk) { C.head.tx = clamp(nh ? (nh.x - zx) * 0.14 : 0, -30, 30); C.head.ty = HY; C.tsway = sin(GB.rt * 0.4) * 3; C.gap -= dt; if (C.gap <= 0 && lv.length) gbdPick(C, ph); }
    const a = C.atk; if (a) { a.t += dt;
      if (a.type === 'peck') { const last = a.n <= 1; if (gbdPeck(C, a, dt, ph, max(0.64, (a.first ? 0.72 : 0.9) * GBDC.TK[ph]), last ? GBDC.REST[ph] : 0.3, last)) { a.first = 1; if (--a.n <= 0) { C.atk = null; C.gap = GBDC.GAP[ph]; } } }
      else if (a.type === 'vials') { const h = C.hands[a.hi]; C.teye = 0.6; C.head.tx = h.s * 16;
        if (a.st === 'tele') { const u = a.t / a.T; h.x += (h.s * 150 - h.x) * min(1, dt * 7); h.y += (64 - h.y) * min(1, dt * 7); if (u > 0.5) h.pose = 'fist';
          if (a.t >= a.T) { a.st = 'go'; a.t = 0; const n = GBDC.NV[ph]; for (let i = 0; i < n; i++) C.F.push({ d: i * 0.26, x: 0, y: GY, sx: h.x, sy: h.y - 30, warn: 0, w0: 0.8, pl: 0, t: 0, k: gbR() }); h.pose = 'open'; } }
        else if (!C.F.some(f => !f.pl)) { if (!a.dn) { a.dn = 1; h.ctrl = false; h.tx = h.x; h.ty = GY; h.k = 9; h.floor = true; h.open = true; h.restT = GBDC.REST[ph] + 0.5; } if (!C.F.length) { C.atk = null; C.gap = GBDC.GAP[ph]; } } else { h.y += (64 + sin(a.t * 24) * 10 - h.y) * min(1, dt * 12); } }
      else { /* the flood */ C.head.tx = a.pk ? C.head.tx : 0; if (!a.pk) C.teye = 1;
        if (a.st === 'tele') { const u = a.t / a.T; C.head.ty = HY - 10 - u * 10; for (const h of C.hands) if (!(h.restT > 0)) { h.tx = h.s * 150; h.ty = 150 - u * 80; h.k = 5; h.pose = u > 0.6 ? 'fist' : 'open'; } C.trem = max(C.trem, u * 0.6); shake = max(shake, 2 + u * 3); if (a.t >= a.T) { a.st = 'hold'; a.t = 0; C.wT = 1; sfx.boom(); noise(1.2, 400, 0.6, 0.5, 0, 1200); C.dv += 100; for (const h of C.hands) if (!(h.restT > 0)) { h.ty = 150; h.pose = 'open'; h.tx = h.s * 186; } } }
        else if (a.st === 'hold') { if (a.t > 0.9 && a.n > 0 && a.w <= 0) { if (gbdPeck(C, a, dt, ph, max(0.62, 0.9 * GBDC.TK[ph]), 0.35, false)) { a.n--; a.w = 0.45; } } else { a.w -= dt; if (!a.pk) C.head.ty = HY; } if (a.n <= 0 && a.w <= 0 && a.t > 2.4) { a.st = 'drain'; a.t = 0; C.wT = 0; } }
        else if (C.wl < 0.05) { C.atk = null; C.gap = GBDC.GAP[ph] + 0.3; C.core.restT = 2.8; } } } }
  gbdMove(dt); gbdWorld(dt, C); }
function gbdWorld(dt, C) { const lv = alive(), zx = GB.zx, ph = GB.S.phase - 1;
  /* foul water over the street */
  if (C.wl > 0.6) { for (const x of lv) if (x.y > GY - 12) { let r = null; for (const p of plats) if (p.gb && p.y > GY - 50 && (!r || abs(p.x - x.x) < abs(r.x - x.x))) r = p; if (gbHurt(x, 7, r ? sign(r.x - x.x) || 1 : 1, 'water') && r && x.st === 'hurt') x.vx = clamp((r.x - x.x) * 2.3, -150, 150); } if (random() < dt * 30) part(zx + rnd(-230, 230), GY - 18 * C.wl, rnd(-10, 10), -rnd(10, 40), rnd(0.4, 0.8), random() < 0.5 ? '#aaa846' : '#52591f', { s: 1 + floor(random() * 2) }); }
  for (const f of C.F) { if (!f.pl) { f.d -= dt; if (f.d <= 0) { const tg = gbcTarget(C); if (!tg) { f.dead = 1; continue; } f.pl = 1; f.x = clamp(tg.x - zx + (tg.vx || 0) * 0.3 + (f.k - 0.5) * 16, -224, 224); f.y = gbdFloor(zx + f.x, tg.y); f.warn = f.w0; noise(0.08, 1200, 0.2); } continue; }
    f.warn -= dt; if (f.warn <= 0) { const wx = zx + f.x; f.dead = 1; gbtHit(wx, f.y, 16, 1); noise(0.2, 1800, 0.4, 0.5, 0, 3000); tone(1400, 600, 0.15, 0.08, 'triangle'); for (let i = 0; i < 12; i++) part(wx + rnd(-4, 4), f.y - 2, rnd(-90, 90), -rnd(30, 170), rnd(0.3, 0.7), i & 1 ? '#d8f05a' : '#8aa81e', { g: 420, add: i & 1 }); for (let i = 0; i < 6; i++) part(wx + rnd(-12, 12), f.y - 6, rnd(-14, 14), -rnd(10, 40), rnd(0.8, 1.5), '#8a8e34', { s: 3, a: 0.4, dr: 1.2, g: -10 });
      for (const x of lv) if (abs(x.x - wx) < 16 && abs(x.y - f.y) < 26) gbHurt(x, 14, sign(x.x - wx) || 1, 'vial'); C.pools.push({ x: f.x, y: f.y, t: ph > 1 ? 2.8 : 2.1 }); } }
  C.F = C.F.filter(f => !f.dead);
  for (const p of C.pools) { p.t -= dt; const wx = zx + p.x; if (p.y < GY && !plats.some(q => q.gb && abs(q.y - p.y) < 2)) p.t = 0; for (const x of lv) if (abs(x.x - wx) < 14 && abs(x.y - p.y) < 6) gbHurt(x, 5, sign(x.x - wx) || 1, 'pool'); if (random() < dt * 8) part(wx + rnd(-10, 10), p.y - 2, rnd(-6, 6), -rnd(14, 40), rnd(0.5, 1), '#d8f05a', { add: 1 }); } C.pools = C.pools.filter(p => p.t > 0); if (C.pools.length > 12) C.pools.shift(); }
function gbdIntro(t, dt) { const C = GB.c, zx = GB.zx; C.reveal = gbSm(t / 1.4); C.rise = 180 * (1 - gbSm((t - 1.2) / 1.5)); C.eye = t > 3 ? min(1, (t - 3) * 4) : 0; C.teye = t > 3 ? 1 : 0; C.head.ty = t < 3 ? GBDC.HY + 14 : GBDC.HY - 10; C.wT = t < 2.6 ? 0.45 : 0;
  if (t < 1.5) { shake = max(shake, 4); if (random() < dt * 5) noise(0.3, 140, 0.6); } else if (t < 2.7) shake = max(shake, 3); if (t > 1.2 && t < 2.8 && random() < dt * 40) part(zx + rnd(-110, 110), 176 + rnd(0, 20), rnd(-40, 40), -rnd(40, 160), rnd(0.4, 0.9), random() < 0.5 ? '#6c7228' : '#aaa846', { g: 500, s: 1 + floor(random() * 2) });
  if (!C.i0) { C.i0 = 1; sfx.boom(); noise(1.5, 300, 0.5, 0.5, 0, 1000); }
  C.hands.forEach((h, i) => { const t0 = 2.1 + i * 0.45; if (t > t0 && !h.up) { h.up = 1; h.tx = h.s * 186; h.ty = 150; h.k = 7; } });
  if (t > 3 && !C.i1) { C.i1 = 1; sfx.roar(); C.toll = 1; flash = max(flash, 0.15); for (const k of [0.5, 0.8, 1.1]) shockRing(zx, GY - 1, 230, 1, k); banner(GB.def.name, GB.def.sub); C.dv -= 60; }
  gbdMove(dt); }
function gbdDeath(t, dt) { const C = GB.c, zx = GB.zx; C.eye = max(0.06, 1 - max(0, t - 2.4) / 1.2); if (t > 3.8) C.eye = 0; C.teye = t < 2.4 ? 1 : -1; C.tsway = sin(t * 26) * (t < 3.6 ? 3 : 0); C.trem = t < 3.6 ? 1 : 0;
  C.hands.forEach((h, i) => { if (t > 0.5 + i * 0.8 && !h.fell) { h.fell = 1; h.pose = 'open'; h.tx = h.x; h.ty = GY + 110; h.k = 2.2; sfx.boom(); shake = max(shake, 8); C.dv += 80; for (let k = 0; k < 14; k++) part(zx + h.x + rnd(-20, 20), 180, rnd(-70, 70), -rnd(60, 200), rnd(0.5, 1), k & 1 ? '#6c7228' : '#aaa846', { g: 520, s: 2 }); } });
  if (t < 3.8) { C.boomT -= dt; if (C.boomT <= 0) { C.boomT = 0.17; const bx = zx + rnd(-110, 110), by = rnd(70, 180); for (let i = 0; i < 9; i++) part(bx + rnd(-6, 6), by, rnd(-90, 90), -rnd(20, 160), rnd(0.4, 0.9), i & 1 ? '#d8f05a' : '#8aa81e', { g: 420, add: i & 1 }); noise(0.15, 1800, 0.3, 0.5, 0, 3000); shake = max(shake, 5); } }
  if (t > 1.6 && !C.d0) { C.d0 = 1; C.wT = 0.5; sfx.boom(); } if (t > 2) { C.sink = 90 * gbSm((t - 2) / 2.4); C.rise = C.sink; } if (t > 2.6 && !C.d1) { C.d1 = 1; C.head.down = 1; C.head.landed = 0; C.head.tx = 20; } if (C.d1) C.head.ty = GY - GBDC.TIP + 4 - C.rise * 0.9;
  /* the key comes free: the sluice opens and the water goes */
  if (t > 3.8 && !C.core.gone) { C.core.gone = 1; C.wT = 0; const cp = gbdCorePos(C); flash = max(flash, 0.25); sfx.clang(); sfx.boom(); shake = max(shake, 14); shockRing(zx, GY - 1, 240, 3, 0.9); star(cp[0], cp[1], 90, 3); sparks(cp[0], cp[1], 26, '#d8f05a'); }
  gbdMove(dt); }
function gbdFront(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C || !sp.key) return; const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, on = floor(t * 12) & 1, P = GB.pn, PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0], rv = GB.stage === 'intro' ? C.reveal : 1; if (rv < 0.4) return;
  const pk = a && a.pk; if (pk && pk.st !== 'stuck') { const X = round(zx + pk.x - cx), aim = pk.st === 'aim'; gbtMark(X, pk.y, 18, aim ? pk.t / pk.T : 1, aim ? pk.T - pk.t : 0, 1, 14, { sh: 1 }); if (aim) gbtGrit(round(P.head.px - cx), P.head.py - 4, pk.y, 3, 14, GBT.P[1][2]); }
  /* the flood is announced along the whole street; the roofs light up as the way out */
  if (a && a.type === 'flood' && a.st === 'tele') gbtSeep(X0 - gbEx(), 472 + gbEx() * 2, GY, a.t / a.T, a.T - a.t, 1);
  for (const f of C.F) { if (!f.pl) continue; const X = round(zx + f.x - cx), u = clamp(1 - f.warn / f.w0, 0, 1); gbtMark(X, f.y, 16, u, f.warn, 1, 50 + floor(f.k * 90), { sh: 1 }); const sx = zx + f.sx - cx, vx = sx + (X - sx) * u, vy = f.sy + (f.y - f.sy) * u - sin(u * PI) * 70, sp_ = floor(t * 16 + f.k * 4) & 3; g.fillStyle = '#05070a'; g.fillRect(round(vx) - 4, round(vy) - 6, 8, 12); g.fillStyle = '#8aa81e'; g.fillRect(round(vx) - 3, round(vy) - 5, 6, 10); g.fillStyle = '#d8f05a'; g.fillRect(round(vx) - 3, round(vy) - 5 + sp_, 6, 4); g.fillStyle = '#f4ffb0'; g.fillRect(round(vx) - 3, round(vy) - 5, 1, 10); g.fillStyle = GBD[1][6]; g.fillRect(round(vx) - 2 + (sp_ & 1), round(vy) - 8, 4, 2); glow(vx, vy, 12, 'rgba(220,240,110,0.9)', 0.35); }
  for (const p of C.pools) { const X = round(zx + p.x - cx), k = min(1, p.t / 0.5), w = round(15 * k); g.fillStyle = '#3a4a0e'; g.fillRect(X - w - 1, p.y - 2, w * 2 + 2, 3); g.fillStyle = '#8aa81e'; g.fillRect(X - w, p.y - 2, w * 2, 2); g.fillStyle = '#d8f05a'; for (let i = 0; i < 4; i++) { const bx = X - w + 2 + ((i * 9 + floor(t * 6)) % max(1, w * 2 - 3)); g.fillRect(bx, p.y - 2 - ((floor(t * 9) + i) % 3), 2, 2); } }
  if (C.head.fast || C.head.down) gbdHeadDraw(cx, true);
  for (const r of C.rings) { if (r.t < 0) continue; const u = r.t / r.max; if (u > 0.7 && on) continue; gbcRing(zx + r.x - cx, r.y, 8 + r.r * (1 - (1 - u) * (1 - u)), '#ffffff', PL[9], u < 0.35 ? 40 : 24); }
  g.save(); g.beginPath(); g.rect(X0 - gbEx(), -gbVY(), 472 + gbEx() * 2, GY + 1 + gbVY()); g.clip();
  for (const h of C.hands) { const up = gbdUp(h), HH = ghPick(sp.hands, h, up, gbdFlex(h)), img = HH.img, X = round(zx + h.x - cx) + (h.jit > 0 ? (floor(t * 40) & 1 ? 1 : -1) : 0), Y = round(gbdHy(h)) - 58, pl = ghPlace(HH, Y + 58); if (h.y > GY + 70) continue;
    if (h.s > 0 && h.pose !== 'fist' && !(h.restT > 0)) { const x1 = X + sin(h.ca) * 34, y1 = Y + 62 + cos(h.ca) * 34; gbChainLive(X, Y + 44, x1, y1 - 14, 0, false, 0); g.drawImage(sp.cen, round(x1) - 17, round(y1) - 16); g.fillStyle = '#f4ffb0'; { const k = floor(t * 7) % 4; g.fillRect(round(x1) - 3 + (k & 1) * 4, round(y1) + 11 + (k >> 1) * 2, 2, 2); if (k === 3) g.fillRect(round(x1) - 7, round(y1) + 12, 2, 2); } }
    g.save(); g.translate(X, pl[1]); g.drawImage(img, pl[0], 0); gbwCuts(min(8, (C.wd && C.wd[h.pn] || 0) >> 1), 0, HH.p === 'rest' ? HH.bot - 26 : 40, 11, 8, h.s * 7 + 40, '#05070a', '#9adf2a'); if (P[h.pn].flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(img, pl[0], 0); } g.restore(); }
  g.restore();
  /* the flood in front of everything: a hard-edged sheet with a bright lip */
  if (C.wl > 0.02) gbdFlood(C, cx, X0, PL);
  gbdKeyDraw(cx);
  gbtFx(cx);
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) gbWeak(p.px - cx, p.py, p.w, p.h);
}
/* the sluice key out over the roofs, its plate and its three notches: drawn last of all his front layer, so neither the pecking head, a hand nor the water ever hides them */
/* out over a roof the key hangs this much lower than its chain point, so the picture sits inside the box a blow has to reach (display only) */
const GBD_KD = 14, gbdKeyDrop = o => round(GBD_KD * clamp((abs(o) - 30) / 40, 0, 1));
function gbdKeyDraw(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C || !sp.key) return; { const o = C.core.out || 0, a = GB.stage === 'fight' ? C.atk : null, sl = C.slT > 0 ? C.slT : 0, n = sl ? 3 : C.notch || 0;
    /* the tell: before the water is up, the place the key will swing to is marked on the side of whoever stands nearest */
    if (a && a.type === 'flood' && a.st === 'tele' && !C.head.down && alive().length && (floor(GB.rt * 8) & 1)) { const nh = near({ x: GB.zx + 24 }), X = round(GB.zx + (nh.x < GB.zx ? -92 : 92) - cx), Y = GY - 112 + GBD_KD; for (let k = 0; k < 16; k++) { const px = X + round(cos(k * PI / 8) * 19), py = Y + round(sin(k * PI / 8) * 19); g.fillStyle = '#050308'; g.fillRect(px - 2, py - 2, 4, 4); g.fillStyle = '#ffe08a'; g.fillRect(px - 1, py - 1, 2, 2); } for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillStyle = '#1a0806'; g.fillRect(X + dx * 13 - 3, Y + dy * 15 - 3, 7, 7); g.fillStyle = '#ffe08a'; g.fillRect(X + dx * 13 - (dx > 0 ? 2 : 2), Y + dy * 15 - 2, 5, 2); g.fillRect(X + dx * 13 + (dx > 0 ? 1 : -2), Y + dy * 15 - 2, 2, 5); } }
    if (abs(o) > 30 && !C.core.gone) { /* out over the roofs the key hangs on a dark iron plate with a gold rim, in front of everything, so it is never lost against his coat */ const cp = gbdCorePos(C), X = round(cp[0] - cx), Y = round(cp[1]) + gbdKeyDrop(o), an = C.core.ang + (C.core.spin > 0 ? sin(C.core.spin / 0.45 * PI) * 1.4 : 0), kk = clamp(round(-an / 0.1), -8, 8), R = 19; for (const [r, c] of [[R + 1, '#050308'], [R, floor(GB.rt * 4) & 1 ? '#ffe08a' : '#c8963c'], [R - 2, '#050308'], [R - 3, '#1c1a14']]) { g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = floor(sqrt(r * r - y * y)); g.fillRect(X - w, Y + y, 2 * w + 1, 1); } } g.drawImage(gfTurn(sp, 'key', kk, 0.1, 32, 32), X - 32, Y - 32); }
    if (abs(o) > 30 || n > 0) { const cp = gbdCorePos(C), sd = abs(o) > 30 ? (o > 0 ? -1 : 1) : 1, X = round(cp[0] - cx) + sd * 30 - 3, Y = round(cp[1]) - 10 + gbdKeyDrop(o), hot = C.core.spin > 0;
      /* the third notch: all three stand lit and blink while the sluice runs, and a ring of rivets flies off the plate */
      if (sl) { const u = 1 - sl / 1.2, R2 = 21 + round(u * 34), kx = round(cp[0] - cx), ky = round(cp[1]) + gbdKeyDrop(o); if (u < 0.6) for (let k = 0; k < 12; k++) { const px = kx + round(cos(k * PI / 6 + 0.26) * R2), py = ky + round(sin(k * PI / 6 + 0.26) * R2), s2 = u < 0.3 ? 2 : 1; g.fillStyle = '#050308'; g.fillRect(px - s2, py - s2, s2 * 2, s2 * 2); g.fillStyle = u < 0.15 ? '#ffffff' : '#ffe08a'; g.fillRect(px - s2 + 1, py - s2 + 1, s2 * 2 - 2 || 1, s2 * 2 - 2 || 1); } } /* the three notches on their own small plate, in the key plate's iron and gold */ for (const [dx, dy, w, h, c] of [[-4, -4, 15, 35, '#050308'], [-3, -3, 13, 33, floor(GB.rt * 4) & 1 ? '#ffe08a' : '#c8963c'], [-2, -2, 11, 31, '#050308'], [-1, -1, 9, 29, '#1c1a14']]) { g.fillStyle = c; g.fillRect(X + dx, Y + dy, w, h); } for (let i = 0; i < 3; i++) { const y = Y + i * 10, on = i < n; g.fillStyle = '#1a0806'; g.fillRect(X - 1, y - 1, 9, 9); g.fillStyle = on ? ((hot && i === n - 1) || (sl && (floor(GB.rt * 10) + i) % 3 === 0) ? '#ffffff' : '#ffe08a') : '#3a2a1a'; g.fillRect(X, y, 7, 7); g.fillStyle = on ? '#c8963c' : '#1a0806'; g.fillRect(X + 1, y + 5, 6, 2); g.fillRect(X + 5, y + 1, 2, 5); if (on) { g.fillStyle = '#ffffff'; g.fillRect(X + 1, y + 1, 2, 2); } else { g.fillStyle = '#5e4028'; g.fillRect(X + 2, y + 2, 3, 3); } } } } }


/* a hand held in the air is shown from below with its fingers up, and the two never hang at the same height */
function gbdUp(h) { return !h.floor && h.y < GY - 50; }
function gbdHy(h) { return h.y + (gbdUp(h) && h.s < 0 ? 16 : 0); }
const gbdFlex = h => h.ct > 0 || (h.pose === 'open' && !h.ctrl && !(h.restT > 0) && sin(GB.rt * 0.9 + h.s) > 0.9);
/* where the arm meets the hand, in world space */
function gbdWrist(h) { const HH = ghPick(GB.def.spr.hands, h, gbdUp(h), gbdFlex(h)), pl = ghPlace(HH, round(gbdHy(h))); return [GB.zx + h.x + pl[0] + HH.wx, pl[1] + HH.wy]; }

/* the flood in front of everything: a body of foul water in three hard bands under a bright travelling lip, foam where it meets
   a roof or a leg, pages of his ledger adrift on it */
function gbdFlood(C, cx, X0, PL) { const t = GB.rt, hh = round(20 * C.wl), y0 = GY - hh, sc = GB.def.spr.scene, xa = X0 - sc.ex, wd = sc.width, lip = x => y0 + (sin(x * 0.09 - t * 4) > 0.55 ? -1 : 0) + (sin(x * 0.031 + t * 1.7) > 0.7 ? -1 : 0);
  g.globalAlpha = 0.72; const B = ['#56661e', '#3c4a16', '#2a3410']; for (let k = 0; k < 3; k++) { const ya = y0 + round(hh * k / 3), yb = k === 2 ? GY + 2 : y0 + round(hh * (k + 1) / 3); g.fillStyle = B[k]; g.fillRect(xa, ya, wd, yb - ya); } g.globalAlpha = 1;
  for (let x = 0; x < wd; x += 2) { const X = xa + x, y = lip(x); g.fillStyle = '#c8d040'; g.fillRect(X, y, 2, 2); if (y < y0) { g.fillStyle = '#f0f4a8'; g.fillRect(X, y, 2, 1); } }
  g.fillStyle = '#6c7a28'; for (let i = 0; i < 18; i++) { const x = ((hash(i, 17) * wd + t * (26 + (i % 4) * 12) * (i & 1 ? 1 : -1)) % wd + wd) % wd; g.fillRect(xa + round(x), y0 + 4 + (i * 5) % max(1, hh - 4), 8 + (i % 3) * 5, 1); }
  if (hh > 8) for (let i = 0; i < 5; i++) { const x = ((hash(i, 31) * wd + t * (9 + i * 3) * (i & 1 ? 1 : -1)) % wd + wd) % wd, X = xa + round(x), y = lip(round(x)) - 1 + (floor(t * 2 + i) & 1); g.fillStyle = '#12160e'; g.fillRect(X - 1, y - 1, 9, 4); g.fillStyle = '#d8d4b0'; g.fillRect(X, y, 7, 2); g.fillStyle = '#8a8662'; g.fillRect(X + 1, y + 1, 4, 1); g.fillRect(X + 5, y, 1, 1); }
  const foam = (X, w) => { const f = floor(t * 8); g.fillStyle = '#f0f4a8'; g.fillRect(X - w - 3 - (f & 1), y0 - 1, 4, 2); g.fillRect(X + w + (f & 1), y0 - 1, 4, 2); g.fillRect(X - w - 7, y0, 3, 1); g.fillRect(X + w + 5, y0, 3, 1); g.fillStyle = '#c8d040'; g.fillRect(X - w - 1, y0 - 2 - (f & 1), 2, 1); g.fillRect(X + w, y0 - 2 - ((f >> 1) & 1), 2, 1); };
  for (const x of heroes) if (x.st !== 'dead' && x.y > y0) foam(round(x.x - cx), 6); for (const p of gbPL()) if (p.gb && p.y > GY - 50 && p.y <= y0 + 2) foam(round(p.x - cx), round(p.w / 2)); }

/* ================= PESTDOKTORN, the figure under the hat =================
   He stoops over the street: a humped back and a standing collar high behind the hat, a shoulder cape of waxed cloth falling in
   folds over the mass of his shoulders, the long coat belted below it, a strap of vials across the chest. Sleeves and neck are
   jointed and drawn live between their joints. Palette: waxed violet-grey cloth, brown leather, brass, sick glass. */
const GDP = [null, '#0c0a14', '#16141f', '#24232c', '#343832', '#4e5440', '#0e0c12', '#1e1d28', '#31333a', '#525a4a', '#7c8660', '#160a08', '#30201a', '#4a3426', '#6c5238', '#94794e', '#1a0806', '#7a5a20', '#c8963c', '#ffe6a0', '#ffffff',
  '#0c0a14', '#2a3020', '#8a9a2a', '#c8d25a', '#f4ffb0', '#08060e', '#12101a', '#1c1a24', '#2a2a30', '#3a3e36', '#050308', '#14121c', '#383646', '#5e5c78', '#a8a6c2', '#12041a', '#1c0c20', '#2a142c', '#3c2038', '#523048'];
const GD = { C: 1, K: 6, L: 11, B: 16, G: 21, D: 26, I: 31, V: 36 };
/* a vial in its loop on the strap: cork, dark glass, what is left of the dose, one hard light down its side */
function gfVial(S, x, y, lv, tl) { const G = GD.G, L = GD.L; gfRect(S, x - 4, y - 1, 9, 4, L); gfRect(S, x - 3, y, 7, 2, L + 3); gfRect(S, x - 3, y + 1, 7, 1, L + 1); x += tl; gfRect(S, x - 3, y + 3, 7, 14, G); gfRect(S, x - 2, y + 4, 5, 12, G + 1); gfRect(S, x - 2, y + 16 - lv, 5, lv, G + 2); gfRect(S, x - 2, y + 16 - lv, 5, 1, G + 3); gfRect(S, x - 2, y + 5, 1, 10, G + 4); gfSet(S, x + 1, y + 14, G + 3); gfRect(S, x - 1, y + 2, 3, 2, L + 4); gfSet(S, x + 1, y + 3, L + 2); }
function gbdTorso(sw) { return gfCanvas(gbdBody(sw || 0), GDP, GDP[1], GP.RIM); }
/* the doctor coming apart: tears in the cape, vials broken and running, the hem bitten */
function gbdTorsoW(img, lv) { const D = '#05070a', C = GDP; return gbWreck(img, X => { gbdVialW(X, 99, 111, 21); gbwRip(X, [[262, 70], [272, 96], [264, 120]], 4, D, C[10], 22); gbwRip(X, [[66, 132], [60, 150], [68, 166]], 3, D, C[5], 23); gbwBite(X, 300, 132, 6, 5, 24, C[6]);
    if (lv > 1) { gbdVialW(X, 241, 174, 25); gbdVialW(X, 75, 100, 26); gbwRip(X, [[86, 58], [98, 84], [90, 112]], 5, D, C[10], 28); gbwBite(X, 40, 130, 8, 6, 29, C[6]); gbwBite(X, 214, 118, 7, 5, 30, C[6]); gbwRip(X, [[228, 62], [240, 82], [232, 104]], 4, D, C[10], 31); gbwRip(X, [[250, 136], [258, 156], [250, 176]], 4, D, C[5], 32); gbwBite(X, 122, 120, 6, 5, 33, C[6]); gbwRip(X, [[30, 80], [36, 96], [28, 110]], 3, D, C[10], 34); } }); }
function gbdBackW(img, lv) { const D = '#05070a', C = GDP; return gbWreck(img, X => { gbwRip(X, [[262, 40], [270, 58], [264, 76]], 3, D, C[30], 41); gbwBite(X, 118, 4, 4, 5, 42, C[6]); if (lv > 1) { gbwRip(X, [[60, 46], [52, 66], [60, 84]], 4, D, C[30], 43); gbwBite(X, 226, 6, 5, 7, 44, C[6]); gbwBite(X, 20, 84, 6, 6, 45, C[26]); gbwRip(X, [[136, 12], [130, 30], [136, 44]], 3, D, C[30], 46); } }); }

/* a sprite turned by a small angle with three shears of whole pixels: every pixel of the result is a pixel of the drawing */
function gfRot(img, a, px, py) { const w = img.width, h = img.height, im = img.getContext('2d').getImageData(0, 0, w, h); let cur = new Uint32Array(im.data.buffer); const al = -Math.tan(a / 2), be = sin(a);
  const shx = () => { const o = new Uint32Array(w * h); for (let y = 0; y < h; y++) { const d = round(al * (y - py)); for (let x = 0; x < w; x++) { const sx = x - d; if (sx >= 0 && sx < w) o[y * w + x] = cur[y * w + sx]; } } cur = o; };
  const shy = () => { const o = new Uint32Array(w * h); for (let x = 0; x < w; x++) { const d = round(be * (x - px)); for (let y = 0; y < h; y++) { const sy = y - d; if (sy >= 0 && sy < h) o[y * w + x] = cur[sy * w + x]; } } cur = o; };
  shx(); shy(); shx(); const c = mk(w, h), X = c.getContext('2d'), o = X.createImageData(w, h); new Uint32Array(o.data.buffer).set(cur); X.putImageData(o, 0, 0); return c; }
function gfTurn(sp, key, k, step, px, py) { if (!k) return sp[key]; const n = key + 'r' + k; return sp[n] || (sp[n] = gfRot(sp[key], k * step, px, py)); }

/* the censer: a pierced brass globe under a spired cap, hung from three short chains on a ring */
function gbdCenser() { const S = gfNew(34, 46), B = GD.B, G = GD.G, cx = 17;
  gfRect(S, cx - 2, 0, 5, 5, B); gfRect(S, cx - 1, 1, 3, 3, B + 2); gfSet(S, cx, 2, B); gfSet(S, cx - 1, 1, B + 4);
  for (const s of [-1, 0, 1]) for (let y = 5; y < 15; y++) gfSet(S, cx + s * round((y - 5) * 0.75), y, y & 1 ? B + 1 : B + 3);
  gfBone(S, cx, 14, cx, 19, 2.6, 6.4, B); gfBone(S, cx - 9, 21, cx + 9, 21, 2.6, 2.6, B); gfBone(S, cx, 30, cx, 30, 11, 11, B); gfBone(S, cx - 4, 41, cx + 4, 41, 2.4, 2.4, B); gfRect(S, cx - 1, 11, 3, 3, B + 3); gfSet(S, cx - 1, 11, B + 4);
  /* the piercings: slots in two rows with the coals behind them */
  for (const [x, y, hh] of [[-7, 26, 5], [-3, 25, 7], [1, 25, 7], [5, 26, 5], [-5, 34, 3], [-1, 35, 3], [3, 34, 3]]) { gfRect(S, cx + x, y, 2, hh, B); gfRect(S, cx + x, y + 1, 2, hh - 2, G + 2); gfSet(S, cx + x, y + 1, G + 4); }
  gfRect(S, cx - 10, 31, 21, 1, B + 1); gfRect(S, cx - 9, 31, 6, 1, B + 3); return gfCanvas(S, GDP, GDP[16], null); }
/* the sluice key: a wrought bow of three lobes, a banded shank, a bit with worn wards. Drawn on a square so it can swing */
function gbdKey() { const S = gfNew(64, 64), I = GD.I, cx = 32, bone = (ax, ay, bx, by, r, o) => gfBone(S, ax, ay, bx, by, r, r, I, o);
  bone(cx, 14, cx, 14, 8, 0); bone(cx - 7, 19, cx - 7, 19, 4.4, { soft: 1 }); bone(cx + 7, 19, cx + 7, 19, 4.4, { soft: 1 }); for (const [x, y, r] of [[cx, 14, 3.4], [cx - 7, 19, 1.2], [cx + 7, 19, 1.2]]) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (hypot(i, j) < r) S.ix[(y + j) * 64 + x + i] = hypot(i, j) > r - 1.1 ? I : 0;
  bone(cx, 24, cx, 54, 2.8, { soft: 1 }); gfBone(S, cx - 5, 26, cx + 5, 26, 2.2, 2.2, I, { soft: 1 }); gfRect(S, cx - 3, 31, 7, 2, I + 3, 1); gfRect(S, cx - 3, 33, 7, 1, I + 1, 1);
  gfRect(S, cx + 2, 42, 9, 6, I); gfRect(S, cx + 3, 43, 7, 4, I + 2); gfRect(S, cx + 3, 43, 7, 1, I + 3); gfRect(S, cx + 2, 49, 7, 5, I); gfRect(S, cx + 3, 49, 5, 4, I + 2); gfRect(S, cx + 7, 45, 2, 2, I); gfRect(S, cx + 5, 51, 2, 2, I + 1);
  const c = gfCanvas(S, GDP, GDP[31], GP.RIM), X = c.getContext('2d'); X.globalCompositeOperation = 'source-atop'; for (const [x, y] of [[cx, 36], [cx + 6, 46], [cx - 8, 20], [cx + 1, 50]]) gbPx(X, x, y, 2, 2, '#7a3a1a'); return c; }

/* ---------- the drowned street, baked to the whole frame: sky, a far row of roofs and a clock tower, the near houses, black water ---------- */
function gbdScene() { const ex = max(0, Math.ceil((W - 472) / 2)) + 16, vy = gbVY() + 12, w = 472 + ex * 2, h = GY + vy, c = mk(w, h), X = c.getContext('2d'), PL = typeof PLAG !== 'undefined' ? PLAG : ['#040502', '#0a0c05', '#12150a', '#1c200e', '#2a2f12', '#3c4218', '#52591f', '#6c7228', '#8a8e34', '#aaa846', '#c8c466'], WL = 172, H0 = 214;
  /* the sky: three hard steps toward the roofs, long torn bars of cloud */
  { const im = X.createImageData(w, h), d = im.data, a = hex(PL[1]), b = hex(PL[2]); for (let y = 0; y < h; y++) { const lv = y < 40 ? 0 : y < 96 ? 1 + (y - 40) / 14 : 5 + (y - 96) / 10; for (let x = 0; x < w; x++) { const q = BAYER[(x & 3) + (y & 3) * 4] < lv ? b : a, i = (y * w + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; } } X.putImageData(im, 0, 0); }
  for (let i = 0; i < 26; i++) { const y = 10 + floor(hash(i, 71) * (vy + 70)), x = floor(hash(i, 72) * w) - 40, l = 40 + floor(hash(i, 73) * 110); gbPx(X, x, y, l, 2, PL[2]); gbPx(X, x + 8, y - 1, l - 30, 1, PL[3]); gbPx(X, x + 14, y + 2, l - 20, 1, PL[1]); gbPx(X, x + l * 0.3, y - 2, l * 0.3, 1, PL[2]); }
  X.save(); X.translate(ex, vy);
  /* the far row: gables, chimneys and the dead clock tower, one tone off the sky */
  let x = -ex - 8, i = 0; while (x < 472 + ex) { const wd = 26 + floor(hash(i, 51) * 30), top = 84 + floor(hash(i, 52) * 46), pk = floor(wd * (0.45 + hash(i, 53) * 0.35)); gbPx(X, x, top, wd, H0 - top, PL[2]); for (let k = 0; k < pk; k++) { const xa = x + round(k * wd / 2 / pk), wa = wd - round(k * wd / pk); gbPx(X, xa, top - k - 1, wa, 1, PL[2]); gbPx(X, xa, top - k - 1, 1, 1, PL[3]); } gbPx(X, x, top, 1, H0 - top, PL[3]);
    if (hash(i, 54) < 0.6) { const cxx = x + 4 + floor(hash(i, 55) * (wd - 12)); gbPx(X, cxx, top - pk - 6, 5, pk + 6, PL[2]); gbPx(X, cxx - 1, top - pk - 7, 7, 2, PL[3]); } if (hash(i, 56) < 0.45) { const wx = x + 5 + floor(hash(i, 57) * (wd - 12)); gbPx(X, wx, top + 8, 3, 4, PL[6]); gbPx(X, wx, top + 8, 3, 1, PL[8]); } x += wd - 2; i++; }
  { const tx = 300, tw = 34, tt = 4; gbPx(X, tx, tt, tw, H0 - tt, PL[2]); gbPx(X, tx, tt, 2, H0 - tt, PL[3]); gbPx(X, tx + tw - 5, tt, 5, H0 - tt, PL[1]); for (let k = 0; k < 46; k++) { const wa = round(tw + 6 - k * (tw + 6) / 46); gbPx(X, tx - 3 + ((tw + 6 - wa) >> 1), tt - k - 1, wa, 1, PL[2]); gbPx(X, tx - 3 + ((tw + 6 - wa) >> 1), tt - k - 1, 1, 1, PL[3]); } gbPx(X, tx - 3, tt, tw + 6, 3, PL[3]); gbPx(X, tx - 3, tt + 3, tw + 6, 1, PL[0]);
    for (let a = 0; a < 40; a++) gbPx(X, tx + tw / 2 + cos(a * 0.157) * 11, tt + 26 + sin(a * 0.157) * 11, 1, 1, PL[4]); gbPx(X, tx + tw / 2, tt + 18, 1, 9, PL[4]); gbPx(X, tx + tw / 2, tt + 26, 6, 1, PL[4]); for (const yy of [56, 84, 112]) { gbPx(X, tx + 13, tt + yy, 8, 14, PL[0]); gbPx(X, tx + 13, tt + yy, 1, 14, PL[3]); } gbPx(X, tx + tw / 2, tt - 54, 1, 9, PL[2]); gbPx(X, tx + tw / 2 - 2, tt - 51, 5, 1, PL[2]); }
  const house = (x0, wd, top, lean, lit) => { for (let y = top; y < H0; y++) { const dx = round((H0 - y) * lean); gbPx(X, x0 + dx - 1, y, wd + 2, 1, PL[0]); gbPx(X, x0 + dx, y, wd, 1, PL[2]); gbPx(X, x0 + dx, y, 3, 1, PL[4]); if ((y - top) % 9 === 0) gbPx(X, x0 + dx, y, wd, 1, PL[1]); }
    const dx = round((H0 - top) * lean); for (let i = 0; i < wd / 2 + 6; i++) { const yy = top - (wd / 2 + 6 - i); gbPx(X, x0 + dx - 6 + i, yy, 1, top - yy + 1, PL[1]); gbPx(X, x0 + dx + wd + 5 - i, yy, 1, top - yy + 1, PL[1]); gbPx(X, x0 + dx - 6 + i, yy, 1, 2, PL[4]); gbPx(X, x0 + dx + wd + 5 - i, yy - 1, 1, 1, PL[0]); }
    for (let k = 1; k < 3; k++) gbPx(X, x0 + dx + round(wd * k / 3), top, 2, H0 - top, PL[1]); line(X, x0 + dx, top + 4, x0 + dx + wd / 3, top + 26, PL[1], 2); line(X, x0 + dx + wd, top + 4, x0 + dx + wd * 2 / 3, top + 26, PL[1], 2);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { const wx = x0 + round((H0 - top - 16 - r * 28) * lean) + 8 + k * (wd - 26), wy = top + 14 + r * 28; if (wy > WL - 14) continue; gbPx(X, wx - 1, wy - 1, 12, 14, PL[0]); gbPx(X, wx, wy, 10, 12, lit && (r + k) % 2 === 0 ? PL[7] : PL[1]); if (lit && (r + k) % 2 === 0) { gbPx(X, wx + 1, wy + 1, 8, 10, PL[9]); gbPx(X, wx + 4, wy, 2, 12, PL[0]); gbPx(X, wx, wy + 5, 10, 1, PL[0]); } else { line(X, wx, wy, wx + 9, wy + 11, PL[3]); line(X, wx + 9, wy, wx, wy + 11, PL[3]); } }
    gbPx(X, x0 + dx + wd / 2 - 6, WL - 26, 12, 26, PL[0]); line(X, x0 + dx + wd / 2 - 5, WL - 24, x0 + dx + wd / 2 + 5, WL - 6, PL[10], 1); line(X, x0 + dx + wd / 2 + 5, WL - 24, x0 + dx + wd / 2 - 5, WL - 6, PL[10], 1); };
  house(-ex - 30, 70, 52, 0.03, 0); house(-ex + 34, 60, 80, -0.03, 1); house(-14, 78, 64, 0.04, 1); house(70, 62, 92, -0.03, 0); house(138, 66, 76, 0.02, 0); house(268, 68, 70, -0.02, 0); house(340, 64, 86, 0.03, 1); house(408, 80, 58, -0.04, 0); house(494, 62, 84, 0.03, 1); house(472 + ex - 36, 74, 50, -0.03, 0);
  /* black water with a hard shine */
  for (let y = WL; y < H0; y++) { gbPx(X, -ex, y, w, 1, y - WL < 2 ? PL[5] : PL[1]); for (let k = 0; k < 9; k++) { const xx = -ex + floor(hash(k, y * 7 + 1) * w), l = 4 + floor(hash(k, y + 40) * 14); gbPx(X, xx, y, l, 1, hash(k, y + 9) < 0.3 ? PL[6] : PL[3]); } }
  for (let k = 0; k < 34; k++) { const xx = -ex + hash(k, 91) * w, y = WL + 3 + hash(k, 92) * 34; gbPx(X, xx, y, 3 + hash(k, 93) * 9, 1, PL[4]); }
  X.restore(); c.ex = ex; c.vy = vy; return c; }

/* ---------- joints ---------- */
function gbdShoulder(C, s) { return [GB.zx + s * 104 + C.sway, 62 + C.rise + C.dip + round(gbdBreath(C, 0) * 1.2)]; }
const gbdSlvU = (al, s, r, len, t) => { if ((al < 30 || al > len - 24) && floor((al + s * 0.7) / 4) % 3 === 0) return gfQ(GD.C, max(1, t - 1)); const f = s + ((al * 0.045) % 2 < 1 ? 1 : -1), a = f - r * 0.2, b = f + r * 0.42; return a > 0 && a < 2.2 ? gfQ(GD.C, 1) : a > -1.2 && a <= 0 ? gfQ(GD.C, min(4, t + 1)) : b > 0 && b < 1.4 ? gfQ(GD.C, max(1, t - 1)) : -1; };
const gbdSlvF = (al, s, r, len, t) => al > len - 34 && al < len - 25 ? (abs(s) < 4.5 && al > len - 33 && al < len - 26 ? gfQ(GD.B, abs(s) < 2.5 && al > len - 31 && al < len - 28 ? 0 : t > 2 ? 3 : 2) : gfQ(GD.L, al > len - 27 ? 1 : t)) : al < 26 && floor((al - s * 0.7) / 4) % 3 === 0 ? gfQ(GD.C, max(1, t - 1)) : -1;
const gbdNeckP = (al, s, r, len, t) => { if (al > len - 9) return gfQ(GD.L, al < len - 7 ? 1 : max(1, t - 1)); const q = (al + abs(s) * 0.35) % 7; return q < 1.1 ? gfQ(GD.D, 1) : q < 2.2 ? gfQ(GD.D, min(4, t + 1)) : -1; };
/* shoulder, elbow, wrist of one arm in world space. A raised hand is entered from below, so its elbow hangs under it toward the body;
   a hand that hangs or lies on the street is reached down to */
function gbdArm2(C, h) { const sh = gbdShoulder(C, h.s), wr = gbdWrist(h), up = gbdUp(h); let tx, ty;
  if (up) { tx = wr[0] - h.s * 38; ty = wr[1] + 60; } else { tx = wr[0] + (sh[0] - wr[0]) * 0.46 + h.s * 20; ty = wr[1] + (sh[1] - wr[1]) * 0.46 - 6; }
  const e = gflElbow('d' + h.s, tx - GB.zx, ty); return [sh[0], sh[1], e[0] + GB.zx, e[1], wr[0], wr[1], h]; }
function gbdArmDraw(a, cx, fore, flash) { const P = GB.def.spr.p32, k = a[6].s; if (!fore) gflLimb('dU' + k, a[0] - cx, a[1], a[2] - cx, a[3], 26, 19, GD.C, { pat: gbdSlvU }, P); else gflLimb('dF' + k, a[2] - cx, a[3], a[4] - cx, a[5], 19, 13, GD.C, { pat: gbdSlvF }, P, flash); }

/* ---------------- drawing ---------------- */
function gbdEye(hx, hy, s, a) { const x = s * 17, y = 8; return [hx + round(x * cos(a) - y * sin(a)), hy - 10 + round(x * sin(a) + y * cos(a))]; }
function gbdHeadDraw(cx, front) { const C = GB.c, sp = GB.def.spr, t = GB.rt, S = GB.S, ph = S.phase - 1, hp = gbdHeadPos(C), tr = C.trem > 0.05 ? C.trem : 0, hx = round(hp[0] - cx + (tr ? sin(t * 61) * 1.2 * tr : 0)), hy = round(hp[1] + (tr ? sin(t * 47) * tr : 0)), hot = GB.hitT > 0, col = GBDC.EYE[ph], P = GB.pn;
  /* the neck: a ringed cowl that pays out after the head when it strikes */
  { const nx = round(GB.zx + C.sway - cx), ny = round(80 + C.rise + C.dip), ex = hx, ey = hy - 10; if (hypot(ex - nx, ey - ny) > 14) gflLimb('dN', nx, ny, ex, ey, 19, 16, GD.D, { pat: gbdNeckP }, sp.p32); }
  const wl = GB.stage === 'death' ? 2 : ph, tk = clamp(round(C.head.tilt / 0.07), -3, 3), ta = tk * 0.07, hsp = gfTurn(sp, sp['head' + wl] ? 'head' + wl : 'head', tk, 0.07, 65, 42); g.drawImage(hsp, hx - 65, hy - 52); if (P.head.flash > 0) gbcAdd(() => { g.globalAlpha = 0.5; g.drawImage(hsp, hx - 65, hy - 52); });
  { const nh = alive().length ? near({ x: hp[0] }) : null, look = nh ? clamp((nh.x - hp[0]) / 50, -3, 3) : 0, e = C.eye, k = C.eyeK, c0 = hot ? '#ffffff' : col, c1 = hot ? '#ffffff' : GBDC.EYE2[ph];
    for (const s of [-1, 1]) { const E = gbdEye(hx, hy, s, ta), ex = E[0], ey = E[1], lk = round(look * 0.8), sl = round(clamp(C.sway * 0.12 + sin(t * 0.7) * 0.8, -1, 1));
      /* domed glass: a dim crescent low in it for depth, one small light far back, a curved reflection that slides as he sways */
      if (e > 0.02) { g.fillStyle = GBDC.DK[ph]; g.fillRect(ex - 3, ey + 5, 7, 1); g.fillRect(ex + 3, ey + 3, 2, 2); g.fillRect(ex - 5, ey + 3, 2, 2);
        const dim = e < 0.5 || k < -0.85 || (s < 0 && k <= 0.5), big = k > 0.5, w = big ? 5 : dim ? 2 : 3, hh = big ? 4 : dim ? 1 : 2, px = ex - (w >> 1) + lk, py = ey + 1 - (hh >> 1); g.fillStyle = dim ? GBDC.DK[ph] : c0; g.fillRect(px, py, w, hh); if (!dim) { g.fillStyle = c1; g.fillRect(px + 1, py + (big ? 1 : 0), w - 2, big ? 2 : 1); } if (big) { g.fillStyle = c0; g.fillRect(px - 1, py + 1, w + 2, 2); g.fillStyle = '#ffffff'; g.fillRect(px + 2, py + 1, 1, 2); } }
      g.fillStyle = '#aab292'; for (const [x, y] of [[-5, -1], [-5, -2], [-4, -3], [-4, -4], [-3, -5], [-2, -5]]) g.fillRect(ex + x + sl, ey + y, 1, 1); g.fillStyle = '#f4f8e0'; g.fillRect(ex - 4 + sl, ey - 4, 1, 2); g.fillStyle = '#5a6448'; g.fillRect(ex + 4 - sl, ey + 4, 1, 1); g.fillRect(ex + 3 - sl, ey + 5, 1, 1);
      if (s < 0) { g.fillStyle = '#5c6248'; for (let y = 0; y < 6; y++) for (let x = -5; x < 6; x++) if (x * x + (y + 1) * (y + 1) < 40 && BAYER[((x + 8) & 3) + ((y & 3) << 2)] < 2 + y * 2) g.fillRect(ex + x, ey + y, 1, 1); g.fillStyle = '#d8e0c0'; g.fillRect(ex + 2, ey - 5, 1, 3); g.fillRect(ex + 1, ey - 2, 1, 2); g.fillRect(ex + 2, ey, 1, 2); } } }
  /* the lenses: one cracks, then the other breaks out of its ring */
  if (wl > 0) { const E = gbdEye(hx, hy, -1, ta), ex = E[0], ey = E[1]; g.fillStyle = '#eef8e0'; for (const [x, y, w, h] of [[-6, -5, 1, 3], [-5, -2, 3, 1], [-2, -1, 1, 3], [-1, 2, 3, 1], [2, 3, 1, 3], [-3, -1, 1, 1], [-4, 1, 1, 2], [0, -4, 1, 2], [1, -5, 2, 1]]) g.fillRect(ex + x, ey + y, w, h); }
  if (wl > 1) { const E = gbdEye(hx, hy, 1, ta), ex = E[0], ey = E[1], Br = GBD[2]; g.fillStyle = '#05070a'; g.fillRect(ex - 2, ey - 9, 10, 8); g.fillRect(ex + 3, ey - 2, 6, 7); g.fillStyle = Br[1]; g.fillRect(ex + 7, ey - 10, 3, 2); g.fillRect(ex + 9, ey - 3, 2, 4); g.fillStyle = '#eef8e0'; g.fillRect(ex - 3, ey - 7, 1, 3); g.fillRect(ex - 2, ey - 4, 2, 1); g.fillRect(ex + 2, ey + 1, 1, 3); g.fillRect(ex + 4, ey - 6, 2, 1); g.fillRect(ex - 6, ey + 2, 3, 1); } }
function gbdBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt; if (!C || !sp.scene) return; const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, P = GB.pn, PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0], AW = 472;
  { const sc = sp.scene, sx = X0 - sc.ex, sy = -sc.vy; if (rv >= 1) g.drawImage(sc, sx, sy); else for (let c = 0; c * 8 < sc.width; c++) { const hh = round(sc.height * clamp((rv * 1.7 - hash(c, 1) * 0.5) * 2, 0, 1)); if (hh > 0) g.drawImage(sc, c * 8, sc.height - hh, 8, hh, sx + c * 8, sy + sc.height - hh, 8, hh); } }
  if (rv < 0.4) return;
  const wl = GB.stage === 'death' ? 2 : ph, cp = gbdCorePos(C), bx = round(zx + C.sway - cx), by = round(C.rise + C.dip), b1 = round(gbdBreath(C, 0) * 1.2), b2 = round(gbdBreath(C, 0.6) * 1.2), lit = C.eye > 0.5, fr = gbdLive(C) ? [0, 1, 0, 2][floor(t * 1.1) & 3] : 0;
  const arms = C.hands.map(h => gbdArm2(C, h));
  g.drawImage(sp['back' + wl] || sp.back, bx - 170, by - 16 + b2);
  for (const a of arms) gbdArmDraw(a, cx, 0);
  g.drawImage(sp['torso' + wl + '_' + fr] || sp['torso' + wl] || sp.torso, bx - 170, by - 16 + b1);
  /* the sluice key on its chain */
  if (!C.core.gone) { const X = round(cp[0] - cx), Y = round(cp[1]) + gbdKeyDrop(C.core.out || 0), op = P.core.open, an = C.core.ang, mx = zx + C.sway + 24 - cx, my = 142 + C.rise + C.dip, pul = 0.5 + 0.5 * sin(t * 6), kk = clamp(round(-(an + (C.core.spin > 0 ? sin(C.core.spin / 0.45 * PI) * 1.4 : 0)) / 0.1), -8, 8), ksp = gfTurn(sp, 'key', kk, 0.1, 32, 32), rot = (x, y) => [X + round(x * cos(an) + y * sin(an)), Y + round(-x * sin(an) + y * cos(an))];
    gbChainLive(mx, my, X - sin(an) * 20, Y - cos(an) * 20, 0, false, 0); g.drawImage(ksp, X - 32, Y - 32);
    { const n = C.wd && C.wd.core || 0, m = (x, y, w, h, c) => { const p = rot(x, y); g.fillStyle = c; g.fillRect(p[0], p[1], w, h); }; if (n > 1) { m(-3, -12, 1, 5, '#05070a'); m(-2, -8, 3, 1, '#05070a'); } if (n > 4) { m(2, 0, 1, 6, '#05070a'); m(0, 5, 3, 1, '#05070a'); m(3, 1, 1, 2, '#d8ff6a'); } if (n > 7) { m(-6, 10, 5, 4, '#05070a'); m(4, -16, 4, 4, '#05070a'); } }
    if (op || P.core.flash > 0) gbcAdd(() => { g.globalAlpha = P.core.flash > 0 ? 1 : 0.35 + pul * 0.3; g.drawImage(ksp, X - 32, Y - 32); }); if (lit) glow(X, Y, op ? 34 + pul * 8 : 16, 'rgba(220,240,110,0.9)', op ? 0.5 : 0.2); }
  if (!(C.head.fast || C.head.down)) gbdHeadDraw(cx, false);
  for (const a of arms) gbdArmDraw(a, cx, 1, P[a[6].pn].flash > 0);
  /* everything of him behind the lane the heroes fight in falls back two steps, so they and the warnings are the brightest things there */
  g.fillStyle = 'rgba(4,5,2,0.24)'; g.fillRect(X0 - sp.scene.ex, 150, sp.scene.width, 14); g.fillStyle = 'rgba(4,5,2,0.42)'; g.fillRect(X0 - sp.scene.ex, 164, sp.scene.width, 12);
  /* the water he stands in: hard bright lines sliding across black, rings where his coat breaks it */
  { const y0 = 176 - round(C.wl * 6); g.fillStyle = 'rgba(4,5,2,0.72)'; g.fillRect(X0 - sp.scene.ex, y0, sp.scene.width, GY - y0); { const wt = GB.rt, wf = floor(wt * 5), n = Math.ceil(sp.scene.width / 8); for (let i = 0; i < n; i++) { const x = X0 - sp.scene.ex + i * 8, yy = y0 + (sin(wt * 2.2 + i * 0.7) > 0.3 ? -1 : 0); g.fillStyle = PL[3]; g.fillRect(x, yy, 8, 2); if (hash(i, wf >> 1) < 0.4) { g.fillStyle = PL[5]; g.fillRect(x + 1, yy, 5, 1); if (hash(i, wf + 9) < 0.35) { g.fillStyle = PL[6]; g.fillRect(x + 2, yy, 2, 1); } } } } for (let i = 0; i < 22; i++) { const y = y0 + 3 + (i * 7) % (GY - y0 - 3), x = ((hash(i, 7) * AW + t * (8 + (i % 5) * 6) * (i & 1 ? 1 : -1)) % AW + AW) % AW, w = 6 + (i * 5) % 16; g.fillStyle = i % 3 ? PL[4] : PL[7]; g.fillRect(X0 + round(x), y, w, 1); } for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1, w = round(90 + u * 90); if ((u > 0.7) && (floor(t * 10) & 1)) continue; g.fillStyle = u < 0.5 ? PL[8] : PL[5]; g.fillRect(bx - w, y0 + 2 + k * 2, round(w * 0.5), 1); g.fillRect(bx + round(w * 0.5), y0 + 2 + k * 2, round(w * 0.5), 1); } }
  for (const d of C.decals) { const X = round(zx + d.x - cx); if (d.t < 1 && (floor(t * 10) & 1)) continue; g.fillStyle = '#040502'; for (let i = 0; i < 4; i++) { const k = hash(d.x | 0, i), s = i & 1 ? 1 : -1, l = round(5 + k * 9); g.fillRect(X + (s > 0 ? 2 : -l - 2), GY - 1 - (i % 3), l, 1); } g.fillRect(X - 2, GY - 3, 4, 3); }
}
/* what stands behind his head: the hump of the back and the high collar, lined dark, its wings rolled outward */
function gbdBack_() { const w = 340, h = 150, cx = 170, S = gfNew(w, h), M = GD, sq = v => sqrt(max(0, v));
  const hT = gfCurve([[52, 84], [72, 52], [104, 32], [140, 22], [170, 19], [200, 22], [236, 32], [268, 52], [288, 84]]);
  gfField(S, 50, 10, 290, 120, M.D, (x, y) => y > hT(x) && y < 120, (x, y) => 22 * sq(1 - ((x - cx) / 124) ** 2) + 14 * sq(1 - ((y - 80) / 62) ** 2), { k: 0.8 });
  for (const [a, b] of [[[118, 30], [84, 92]], [[222, 30], [256, 92]], [[92, 44], [62, 90]], [[248, 44], [278, 90]]]) gfCrease(S, [a, [(a[0] + b[0]) / 2 + (a[0] < cx ? -4 : 4), (a[1] + b[1]) / 2 - 3], b], 1, a[0] < cx ? 4 : 0);
  { const hd = gfCurve([[120, 60], [136, 30], [154, 16], [170, 12], [186, 16], [204, 30], [220, 60]]); gfField(S, 118, 8, 222, 112, M.D, (x, y) => y > hd(x) && y < 112, (x, y) => 20 * sq(1 - ((x - cx) / 54) ** 2) + 12 * sq(1 - ((y - 62) / 54) ** 2), { k: 1.1, sh: 0 }); gfCrease(S, [[cx, 14], [cx - 1, 60], [cx, 108]], 1, 4); }
  const cO = gfCurve([[2, 74], [30, 68], [64, 66], [110, 76]]), cI = gfCurve([[2, 44], [26, 30], [60, 18], [110, 10]]);
  for (const s of [-1, 1]) { gfField(S, s < 0 ? 90 : 176, 0, s < 0 ? 164 : 250, 110, M.K, (x, y) => { const u = (x - cx) * s; return u < cO(y) && u > cI(y) && y > 8 + (76 - u) * 0.34 + max(0, u - cO(y) + 7) * 1.6; }, (x, y) => 22 * sq(1 - ((x - cx) / 80) ** 2) - y * 0.05, { k: 1.2 });
    for (let y = 4; y < 106; y++) { const x = cx + s * (cO(y) - (s < 0 ? 3 : 4)); gfTone(S, x, y, s < 0 ? 4 : 1); gfTone(S, x + s * 1, y, s < 0 ? 3 : 1); } for (let y = 16; y < 100; y += 17) gfStud(S, round(cx + s * (cO(y) - 9)), y, M.B); for (let y = 12; y < 108; y++) for (let q = 0; q < 5; q++) { const x = cx + s * (cI(y) + 1 + q); if (y > 10 + (76 - cI(y) - q) * 0.34) gfSet(S, x, y, M.V + (q === 0 ? 0 : s < 0 ? (q < 3 ? 1 : 2) : (q < 3 ? 3 : 2)), 1); } }
  return gfCanvas(S, GDP, GDP[26], GP.RIM); }
/* a strap laid along a curve: short straight runs through points */
function gfStrap(S, P, r, base, o) { for (let i = 1; i < P.length; i++) gfBone(S, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], r, r, base, Object.assign({ soft: 1 }, o)); }
function gbdBody(sw) { const w = 340, h = 236, cx = 170, S = gfNew(w, h), M = GD, sq = v => sqrt(max(0, v)), mir = f => x => f(x < cx ? x : 2 * cx - x);
  /* the coat: narrow in the chest, cinched at the belt, the skirts falling in deep folds to the street */
  const cE = gfCurve([[84, 82], [120, 78], [168, 88], [196, 74], [236, 58]]);
  const cU = gfFolds([[104, 100, 5, 4, 1], [124, 120, 5, 4, 1], [144, 142, 4, 3, 0], [198, 200, 4, 3, 0], [218, 222, 5, 4, 1], [238, 244, 5, 4, 1]], 96, 168);
  const cF = gfFolds([[96, 70 - sw, 9, 8, 2], [114, 98 - sw, 10, 9, 3], [134, 126, 9, 7, 2], [152, 148, 6, 5, 2], [190, 194, 6, 5, 2], [208, 216, 9, 7, 2], [228, 244 + sw, 10, 9, 3], [246, 272 + sw, 9, 8, 2]], 172, 236);
  gfField(S, 40, 84, 300, 236, M.C, (x, y) => y >= 84 && x > cE(y) && x < 2 * cx - cE(y), (x, y) => 20 * sq(1 - ((x - cx) / 116) ** 2) + (y < 170 ? cU(x, y) : cF(x, y)), { k: 1.3 });
  /* the front placket and its straps */
  gfBone(S, cx, 92, cx, 236, 8, 9, M.L, { sq: 2, dk: 1 }); gfCrease(S, [[cx, 96], [cx, 234]], 1, 0);
  for (const y of [120, 146, 206]) { gfBone(S, cx - 17, y, cx + 19, y + 1, 3.5, 3.5, M.L, { sq: 1, soft: 1 }); gfBuckle(S, cx - 9 + (y % 3) * 3, y - 4, 8, 9, M.B); gfSet(S, cx + 12, y, M.L); gfSet(S, cx + 15, y, M.L); }
  /* the shoulder cape: smooth over the shoulders, breaking into folds toward its hem, open at the throat */
  const kT = mir(gfCurve([[22, 112], [28, 90], [42, 72], [66, 60], [100, 52], [136, 44], [170, 38]])), kH = mir(gfCurve([[22, 106], [40, 124], [76, 120], [116, 108], [148, 99], [170, 96]]));
  const kF = gfFolds([[40, 30 - sw, 6, 6, 1], [56, 46 - sw, 8, 9, 2], [80, 70 - sw, 9, 10, 2], [104, 98, 8, 8, 3], [128, 124, 7, 7, 2], [150, 149, 5, 5, 1], [190, 191, 5, 5, 1], [212, 216, 7, 7, 2], [236, 242, 8, 8, 3], [260, 270 + sw, 9, 10, 2], [284, 294 + sw, 8, 9, 2], [300, 310 + sw, 6, 6, 1]], 64, 120);
  const hem = x => kH(x) + kF(x, 120) * 0.7 + (hash(floor(x / 7), 3) < 0.3 ? 1 : 0);
  gfField(S, 20, 34, 320, 140, M.K, (x, y) => x > 22 && x < 318 && y > kT(x) && y < hem(x), (x, y) => 22 * sq(1 - ((x - 66) / 58) ** 2 - ((y - 96) / 56) ** 2) + 22 * sq(1 - ((x - 274) / 58) ** 2 - ((y - 96) / 56) ** 2) + 8 * sq(1 - ((x - cx) / 160) ** 2) + kF(x, y), { k: 1.3, sh: 4, amb: (x, y) => 0.2 - (x - 40) * 0.0013 - (y - 50) * 0.003 });
  for (let x = 26; x < 316; x++) { const y = hem(x); if (y - kT(x) < 12) continue; gfTone(S, x, y - 3, 1); }
  gfCrease(S, [[cx, 46], [cx + 1, 76], [cx, 96]], 1, 4); gfCrease(S, [[66, 62], [56, 82], [42, 104]], 1, 4); gfCrease(S, [[274, 62], [284, 82], [298, 104]], 1, 0);
  /* the clasp at the throat: two brass plates and the chain between them */
  for (const s of [-1, 1]) { gfRect(S, cx + s * 16 - 4, 58, 9, 9, M.B, 1); gfRect(S, cx + s * 16 - 3, 59, 7, 7, M.B + 2); gfRect(S, cx + s * 16 - 3, 59, 6, 1, M.B + 3); gfRect(S, cx + s * 16 - 1, 61, 3, 3, M.B); gfSet(S, cx + s * 16 - 3, 59, M.B + 4); } for (let x = -11; x <= 11; x += 2) gfSet(S, cx + x, 64 + round(4 * (1 - (x / 11) ** 2)), x & 2 ? M.B + 3 : M.B + 1);
  /* the strap of vials over his shoulder, sagging across the chest */
  const sp = u => [gbLerp(gbLerp(74, 104, u), gbLerp(104, 262, u), u), gbLerp(gbLerp(62, 152, u), gbLerp(152, 172, u), u)], SP = []; for (let i = 0; i <= 10; i++) SP.push(sp(i / 10));
  gfStrap(S, SP, 4.5, M.L, { sq: 1.6, pat: (al, s, r, len, t) => abs(abs(s) - 2.6) < 0.5 && (floor(al / 3) & 1) ? gfQ(M.L, 4) : -1 }); gfBuckle(S, 76, 76, 9, 10, M.B);
  [[0.2, 9, 0], [0.31, 5, 1], [0.42, 11, 0], [0.72, 7, -1], [0.84, 10, 0], [0.95, 4, 1]].forEach(([u, lv, tl]) => { const p = sp(u); gfVial(S, round(p[0]), round(p[1]) + 3, lv, tl); });
  /* belt, buckle, purse, the hook the key hangs from */
  const BP = []; for (let i = 0; i <= 8; i++) { const u = i / 8; BP.push([84 + 172 * u, 162 + 12 * (1 - (2 * u - 1) ** 2)]); } gfStrap(S, BP, 4.5, M.L, { sq: 1.6, dk: 1, pat: (al, s, r, len, t) => abs(abs(s) - 2.6) < 0.5 && (floor(al / 3) & 1) ? gfQ(M.L, 1) : -1 });
  gfBuckle(S, 118, 164, 14, 15, M.B); for (const x of [138, 144, 150]) gfRect(S, x, 173, 2, 2, M.L); gfBone(S, 112, 174, 106, 190, 4, 3, M.L, { sq: 1, soft: 1 });
  gfField(S, 222, 170, 256, 204, M.L, (x, y) => { const dx = abs(x - 239) - 10, dy = abs(y - 187) - 9; return hypot(max(dx, 0), max(dy, 0)) < 5; }, (x, y) => 7 * sq(1 - ((x - 239) / 18) ** 2) + 5 * sq(1 - ((y - 187) / 17) ** 2), { k: 1 }); gfCrease(S, [[225, 183], [239, 189], [253, 183]], 1, 0); gfStud(S, 238, 189, M.B);
  gfRect(S, 191, 153, 8, 9, M.I, 1); gfRect(S, 192, 154, 6, 7, M.I + 3); gfRect(S, 194, 156, 2, 3, M.I); gfSet(S, 192, 154, M.I + 4); gfRect(S, 196, 155, 2, 6, M.I + 1);
  return S; }

/* ================= warnings: every blow is announced by the world itself, never by a marker =================
   One hue per giant (0 ember for the hangman, 1 sick green for the doctor, 2 cold blue for Gravvakten), dark ink under it so
   it holds on bright ground. Each sign grows over the wind-up, its two end tongues stand at the exact width of the blow from
   the first frame, and the last GBT.NOW seconds are a white snap: the same "now" beat for every attack. Drawing only. */
const GBT = { P: [['#1c0802', '#a8300c', '#ff8a2a', '#ffe6ae'], ['#10160a', '#5a7a12', '#b4dc32', '#f4ffb0'], ['#060e22', '#2a6ac8', '#6cc0ff', '#f0faff']], INK: '#07040a', NOW: 0.17, fx: [] };
function gbtDith(x0, y, w, lvl, c) { g.fillStyle = c; const r = (y & 3) * 4; for (let x = x0; x < x0 + w; x++) if (BAYER[(x & 3) + r] < lvl) g.fillRect(x, y, 1, 1); }
/* the shadow of what is about to land: it darkens and closes up as the thing nears */
function gbtShadow(X, Y, hw, k) { for (let dy = 0; dy < 3; dy++) { const w = round(hw * (1 - dy * 0.22)); gbtDith(X - w, Y + dy, w * 2, round(4 + k * 10) - dy * 2, '#04030a'); } if (k > 0.5) { g.fillStyle = '#04030a'; const w = round(hw * 0.6 * k); g.fillRect(X - w, Y, w * 2, 1); } }
/* one 3 px cell of a glowing fissure, with a tongue of light standing in it when h > 0 */
function gbtCell(x, yy, c, h, P, wide, s) { g.fillStyle = GBT.INK; g.fillRect(x, yy - 1, 3, 4); g.fillStyle = wide ? c : P[1]; g.fillRect(x, yy + 1, 3, 1); g.fillStyle = c; g.fillRect(x, yy, 3, 1); if (h > 0) gbtTongue(x + 1, yy, h, s || 1, P, wide); }
/* a tongue of flame or light at the edge of a blow */
function gbtTongue(x, Y, h, s, P, now) { const hh = max(1, round(h * 0.4)), h2 = max(hh, round(h * 0.75)), ux = x - s; g.fillStyle = GBT.INK; g.fillRect(x - 3, Y - hh - 1, 7, hh + 2); g.fillRect(x - 2, Y - h2 - 1, 5, h2 - hh + 1); g.fillRect(ux - 1, Y - h - 1, 3, h - h2 + 1);
  g.fillStyle = now ? P[2] : P[1]; g.fillRect(x - 2, Y - hh, 5, hh + 1); g.fillStyle = now ? P[3] : P[2]; g.fillRect(x - 1, Y - h2, 3, h2 + 1); g.fillRect(ux, Y - h, 1, h - h2); g.fillStyle = now ? '#ffffff' : P[3]; g.fillRect(x, Y - hh - 1, 1, hh + 2); if (now) g.fillRect(ux, Y - h, 1, h - h2); }
/* a blow that lands on one spot: the floor splits and glows from the middle outward to half-width hw */
function gbtMark(X, Y, hw, u, rem, pi, seed, o) { const P = GBT.P[pi], t = GB.rt, now = rem < GBT.NOW, f = floor(t * 12), reach = now ? hw : max(4, round(hw * min(1, 0.25 + u))); X = round(X); o = o || {}; u = clamp(u, 0, 1);
  if (o.sh) gbtShadow(X, Y, hw, now ? 1 : u);
  /* the wound in the floor: thick and white-hot in the middle, thin at its ends */
  for (let dx = -reach; dx < reach; dx++) { const d = abs(dx + 0.5) / reach, th = now ? 3 : 1 + round(2.4 * (1 - d) * (0.4 + 0.6 * u)), yy = Y + 1 - (th >> 1) + (hash((dx + 400) >> 2, seed) < 0.4 ? 1 : 0), x = X + dx; g.fillStyle = GBT.INK; g.fillRect(x, yy - 1, 1, th + 2); g.fillStyle = now ? P[3] : P[1]; g.fillRect(x, yy, 1, th); if (th > 1) { g.fillStyle = now ? '#ffffff' : d < 0.5 ? P[3] : P[2]; g.fillRect(x, yy + (th > 2 ? 1 : 0), 1, 1); } }
  for (let i = -3; i <= 3; i++) { const x = X + round(i * hw / 4 + (hash(i + 5, seed) - 0.5) * 4), k = hash(i + 9, f + seed); if (abs(x - X) > reach - 3 || k < (now ? 0.15 : 0.75 - u * 0.5)) continue; gbtTongue(x, Y, now ? 6 + round(k * 8) : 3 + round(k * (2 + u * 5)), i & 1 ? 1 : -1, P, now); }
  for (const s of [-1, 1]) gbtTongue(X + s * hw, Y + 1, now ? 15 : 6 + round(u * 5) + (hash(s + 2, f) < 0.5 ? 1 : 0), s, P, now);
  for (let i = 0; i < 3; i++) { const px = X + round((hash(i, seed + 11) - 0.5) * 1.6 * hw), q = (t * (2.2 + i * 0.7) + hash(i, seed)) % 1, py = Y - 2 - round(sin(q * PI) * (2 + u * 7)); g.fillStyle = GBT.INK; g.fillRect(px - 1, py - 1, 4, 4); g.fillStyle = o.peb || '#8a8474'; g.fillRect(px, py, 2, 2); g.fillStyle = P[3]; g.fillRect(px, py, 1, 1); } }
/* a blow that travels along the floor: a fissure races from where it starts to where it ends, and sparks keep running along it the way the blow will go */
function gbtRake(x0, x1, Y, dir, u, rem, pi, seed) { const P = GBT.P[pi], t = GB.rt, now = rem < GBT.NOW, f = floor(t * 12), n = floor((x1 - x0) / 3), head = now ? n : round(n * min(1, u / 0.6)); u = clamp(u, 0, 1);
  for (let j = 0; j < head; j++) { const i = dir > 0 ? j : n - 1 - j, x = x0 + i * 3, yy = Y + (hash(i + 40, seed) < 0.45 ? 1 : 0), dh = head - j, run = ((j * 3 - t * 260) % 90 + 90) % 90, hot = now || (dh < 4 && head < n) || run < 12, k = hash(i + 9, f + seed), up = (i % 3 === 0) && k > (now ? 0.25 : hot ? 0.2 : 0.8 - u * 0.3);
    gbtCell(x, yy, now ? '#ffffff' : hot ? P[3] : run < 30 || dh < 12 ? P[2] : P[1], up ? (now ? 6 + round(k * 6) : hot ? 5 + round(k * 4) : 3 + round(k * 3)) : 0, P, now || hot, dir); }
  if (!now && head < n && head > 1) { const hx = x0 + (dir > 0 ? head : n - head) * 3, D = ['#b8b0a0', '#7a7468']; for (let k = 0; k < 3; k++) { const x = hx - dir * (3 + k * 6) + (f & 1), hh = 7 - k * 2 - ((f + k) & 1); g.fillStyle = GBT.INK; g.fillRect(x - 3, Y - 3, 7, 3); g.fillRect(x - 2, Y - hh - 1, 4, hh); g.fillStyle = D[1]; g.fillRect(x - 2, Y - 2, 5, 2); g.fillRect(x - 1, Y - hh, 2, hh - 1); g.fillStyle = D[0]; g.fillRect(x - 1, Y - hh, 1, 2); g.fillRect(x - 2, Y - 2, 2, 1); } }
  gbtTongue(dir > 0 ? x0 : x1 - 1, Y + 1, now ? 15 : 7 + round(u * 5), dir > 0 ? -1 : 1, P, now); if (head >= n) gbtTongue(dir > 0 ? x1 - 1 : x0, Y + 1, now ? 15 : 7 + round(u * 5), dir > 0 ? 1 : -1, P, now); }
/* a blow that passes overhead: the air is torn in streaks at the height it will pass, flowing the way it goes */
function gbtWind(x0, x1, y0, y1, dir, u, rem, pi, seed) { const P = GBT.P[pi], t = GB.rt, now = rem < GBT.NOW, len = max(8, x1 - x0), n = 6 + round(clamp(u, 0, 1) * 6);
  for (let i = 0; i < n; i++) { const sp = 190 + hash(i, seed) * 170, px = (hash(i, seed + 1) * len + t * sp) % len, l = round((6 + u * 10 + hash(i, seed + 4) * 6) * (now ? 1.7 : 1)), xh = round(dir > 0 ? x0 + px : x1 - px), y = y0 + round(hash(i, seed + 2) * (y1 - y0)), xt = dir > 0 ? xh - l : xh + 1, e = min(1, min(px, len - px) / 24); if (e < 0.3) continue;
    const hx = dir > 0 ? xh - 4 : xh + 1; g.fillStyle = GBT.INK; g.fillRect(xt - 1, y - 1, l + 3, 3); g.fillRect(hx - 1, y - 2, 7, 5); g.fillStyle = P[1]; g.fillRect(xt, y, l, 1); g.fillStyle = now ? P[3] : P[2]; g.fillRect(dir > 0 ? xh - (l >> 1) : xh + 1, y, l >> 1, 1); g.fillRect(hx, y - 1, 5, 3); g.fillStyle = now ? '#ffffff' : P[3]; g.fillRect(hx + (dir > 0 ? 1 : 0), y, 4, 1); } }
/* grit shaken loose from the thing that hangs over the spot */
function gbtGrit(X, y0, y1, hw, seed, c) { const t = GB.rt, H = max(10, y1 - y0); for (let i = 0; i < 6; i++) { const x = round(X + (hash(i, seed + 21) - 0.5) * 2 * hw), q = (t * (1.1 + hash(i, seed + 22) * 0.8) + hash(i, seed + 23)) % 1, y = round(y0 + q * q * H); g.fillStyle = GBT.INK; g.fillRect(x - 1, y - 1, 3, 4); g.fillStyle = c; g.fillRect(x, y, 1, 2); } }
/* small flames along the top of a ledge that is about to be raked */
function gbtEmber(x0, y, w, pi) { const P = GBT.P[pi], f = floor(GB.rt * 12); for (let x = x0 + 2; x < x0 + w - 2; x += 5) { const k = hash(x - x0, f), h = 2 + round(k * 4); if (hash(x - x0, 7) < 0.25) continue; g.fillStyle = GBT.INK; g.fillRect(x - 1, y - h - 2, 4, h + 2); g.fillStyle = P[1]; g.fillRect(x, y - (h >> 1) - 1, 2, (h >> 1) + 1); g.fillStyle = P[2]; g.fillRect(x + (k > 0.5 ? 1 : 0), y - h - 1, 1, h); g.fillStyle = P[3]; g.fillRect(x, y - 2, 1, 1); } }
/* lightning feels its way down in steps before it strikes */
function gbtLeader(X, u, rem, seed) { const n = 8, now = rem < GBT.NOW, f = floor(GB.rt * 20), reach = now ? n : max(1, Math.ceil(n * u)); let px = X + (hash(0, seed) - 0.5) * 30, py = -4 - (typeof VY === 'number' ? VY : 0);
  for (let k = 1; k <= reach; k++) { const x = k === n ? X : X + (hash(k, seed) - 0.5) * 22, y = k / n * (GY - 3); if (k === reach && !now && (f & 1)) break; line(g, px, py, x, y, '#16264a', 3); line(g, px, py, x, y, now ? '#ffffff' : k === reach ? '#e8f6ff' : '#6c9ad8', 1); if (!now && k === reach) { g.fillStyle = '#ffffff'; g.fillRect(round(x) - 1, round(y) - 1, 3, 3); } px = x; py = y; }
  for (let i = 0; i < 3; i++) if (hash(i, f + seed) < 0.3 + u * 0.5) { const x = round(X + (hash(i, f + 5) - 0.5) * 22), h = 2 + round(hash(i, f + 2) * (2 + u * 5)); g.fillStyle = '#16264a'; g.fillRect(x - 1, GY - h - 1, 3, h + 1); g.fillStyle = '#e8f6ff'; g.fillRect(x, GY - h, 1, h); } }
/* the street starts to weep before the sluice goes: beads, spouts, then a rising skin of foul water */
function gbtSeep(X0, w, Y, u, rem, pi) { const P = GBT.P[pi], t = GB.rt, now = rem < GBT.NOW, f = floor(t * 12), hh = now ? 7 : 1 + floor(clamp(u, 0, 1) * 5.99);
  if (hh > 0) { g.fillStyle = GBT.INK; g.fillRect(X0, Y - hh - 1, w, 1); g.fillStyle = P[0]; g.fillRect(X0, Y - hh, w, hh); g.fillStyle = P[1]; g.fillRect(X0, Y - hh, w, max(1, hh >> 1)); for (let x = 0; x < w; x += 4) { const up = sin(x * 0.21 + t * 6) > 0.3; g.fillStyle = now ? '#ffffff' : up ? P[3] : P[2]; g.fillRect(X0 + x, Y - hh - (up ? 1 : 0), 4, 1); } }
  for (let i = 0; i < 52; i++) { if (hash(i, 9) > 0.2 + u * 0.8) continue; const x = X0 + 4 + i * 9 + round(hash(i, 4) * 5), q = (t * (1.1 + hash(i, 3)) + hash(i, 5)) % 1, y = Y - hh - 1 - round(q * (2 + u * 7));
    if (q > 0.82) { g.fillStyle = P[3]; g.fillRect(x - 2, y, 1, 1); g.fillRect(x + 2, y, 1, 1); g.fillRect(x, y - 2, 1, 1); } else { g.fillStyle = GBT.INK; g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = P[2]; g.fillRect(x, y, 2, 2); g.fillStyle = P[3]; g.fillRect(x, y, 1, 1); } }
  for (let i = 0; i < 9; i++) { const x = X0 + 22 + i * 52 + round(hash(i, 2) * 16), k = hash(i, f); if (hash(i, 8) > 0.35 + u) continue; gbtTongue(x, Y - hh, round((7 + 20 * u) * (0.6 + 0.4 * k) * (now ? 1.4 : 1)), i & 1 ? 1 : -1, P, now); g.fillStyle = P[3]; g.fillRect(x - 5 - (f & 1), Y - hh - 6 - (f & 3), 2, 2); g.fillRect(x + 4 + (f & 1), Y - hh - 9 + ((f + 2) & 3), 1, 1); } }
/* the pay-off: where the sign stood, the blow breaks out of the floor in four hard frames */
function gbtHit(wx, y, hw, pi) { try { GBT.fx.push({ x: wx, y, hw, pi, t0: GB.rt, s: floor(wx * 7 + GB.rt * 60) }); if (GBT.fx.length > 14) GBT.fx.shift(); } catch (e) { } }
function gbtFx(cx) { const F = GBT.fx; if (!F.length) return; for (let k = F.length - 1; k >= 0; k--) { const e = F[k], a = GB.rt - e.t0; if (a < 0 || a > 0.3) { F.splice(k, 1); continue; } const P = GBT.P[e.pi], X = round(e.x - cx), Y = e.y, hw = e.hw, fr = a < 0.05 ? 0 : a < 0.11 ? 1 : a < 0.19 ? 2 : 3, n = max(3, round(hw / 5));
    if (fr === 0) { g.fillStyle = GBT.INK; g.fillRect(X - hw - 1, Y - 6, hw * 2 + 2, 8); g.fillStyle = P[3]; g.fillRect(X - hw, Y - 5, hw * 2, 6); g.fillStyle = '#ffffff'; g.fillRect(X - hw + 2, Y - 3, hw * 2 - 4, 3); }
    else if (fr === 1) { g.fillStyle = GBT.INK; g.fillRect(X - hw - 5, Y - 3, hw * 2 + 10, 5); g.fillStyle = P[2]; g.fillRect(X - hw - 4, Y - 2, hw * 2 + 8, 3); g.fillStyle = P[3]; g.fillRect(X - hw, Y - 1, hw * 2, 1); }
    else if (fr === 2) { g.fillStyle = P[1]; for (let x = -hw - 6; x < hw + 6; x += 3) if (hash(x, e.s) < 0.6) g.fillRect(X + x, Y - 1, 2, 1); }
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, x = X + round(u * (hw - 1) * (1 + fr * 0.12)), h0 = round((10 + hash(i, e.s) * 12) * (1 - abs(u) * 0.45)), lean = round(u * fr * 2.5);
      if (fr === 0) { g.fillStyle = GBT.INK; g.fillRect(x - 2, Y - h0 - 6, 5, h0 + 2); g.fillStyle = '#ffffff'; g.fillRect(x - 1, Y - h0 - 5, 3, h0); }
      else if (fr === 1) { const h = round(h0 * 1.5); g.fillStyle = GBT.INK; g.fillRect(x - 2, Y - h - 3, 4, h + 1); g.fillRect(x + lean - 1, Y - h - 6, 3, 5); g.fillStyle = P[2]; g.fillRect(x - 1, Y - h - 2, 2, h); g.fillStyle = P[3]; g.fillRect(x - 1, Y - h - 2, 1, h >> 1); g.fillRect(x + lean, Y - h - 5, 1, 3); }
      else if (fr === 2) { const h = round(h0 * 1.9); g.fillStyle = GBT.INK; g.fillRect(x + lean - 1, Y - h - 1, 3, (h >> 1) - 2); g.fillStyle = P[1]; g.fillRect(x + lean, Y - h, 1, (h >> 1) - 4); g.fillStyle = P[2]; g.fillRect(x + lean, Y - h, 1, 3); g.fillStyle = P[1]; g.fillRect(x, Y - (h >> 2) - 2, 1, h >> 2); }
      else { const h = round(h0 * 2.2); g.fillStyle = i & 1 ? P[1] : P[2]; g.fillRect(x + lean + (i & 1), Y - h + ((i * 3) & 3), 1, 1); if (i & 1) g.fillRect(x + lean - 2, Y - (h >> 1), 1, 1); } } } }

/* ================= hands: one rig for all three giants =================
   A hand is built the way it is built in life: a wrist, four metacarpals fanning to the knuckles, four fingers of three bones
   each with their own length and bend, and a thumb set low on the side. Every bone is rasterised in depth order as a tapered
   limb and lit from the upper left in screen space, so a mirrored hand is still lit from the left. Poses are joint tables,
   not shapes. Index buffer: 0 empty, then five tones per material (edge, shadow, mid, light, glint). */
function ghNew(w, h, mx, fy) { return { w, h, mx, fy, ix: new Uint8Array(w * h) }; }
function ghP(S, x, y) { y += 6; return [S.mx ? S.w - x : x, S.fy ? S.h - y : y]; }
/* o.soft: where it lies on the hand its rim is a crease, not an outline; o.dk: a part further from the eye, one tone down; o.rope: bound with cord */
function ghBone(S, a, b, ra, rb, base, o) { o = o || {}; const A = ghP(S, a[0], a[1]), B = ghP(S, b[0], b[1]), ax = A[0], ay = A[1], dx = B[0] - ax, dy = B[1] - ay, l2 = dx * dx + dy * dy || 1, len = sqrt(l2), R = max(ra, rb) + 1, x0 = max(0, floor(min(ax, B[0]) - R)), x1 = min(S.w - 1, Math.ceil(max(ax, B[0]) + R)), y0 = max(0, floor(min(ay, B[1]) - R)), y1 = min(S.h - 1, Math.ceil(max(ay, B[1]) + R));
  if (o.sq) { const lap = o.lap ?? 1.5, mxl = -(dy * 0.62 - dx * 0.78) / len; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, al = (px * dx + py * dy) / len, s = (px * dy - py * dx) / len; if (al < -lap || al > len + lap) continue; const r = ra + (rb - ra) * clamp(al / len, 0, 1), e = min(r - abs(s), al + lap, len + lap - al); if (e < 0) continue; const i = y * S.w + x, lit = (s > 0 ? mxl : -mxl) > 0; let t = e < 1 ? 0 : r - abs(s) < o.sq ? (lit ? 3 : 1) : al > len + lap - 2.2 ? 1 : 2; if (t === 3 && r - abs(s) < 2) t = 4; if (!t && o.soft && S.ix[i]) { if (lit) continue; t = 1; } if (o.dk && t) t = max(1, t - o.dk); S.ix[i] = base + t; } return; }
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, u = clamp((px * dx + py * dy) / l2, 0, 1), vx = px - dx * u, vy = py - dy * u, d = hypot(vx, vy), r = ra + (rb - ra) * u; if (d > r) continue; const i = y * S.w + x; let t;
    if (d > r - 1) { if (o.soft && S.ix[i]) { if (-(vx * 0.62 + vy * 0.78) > 0) continue; t = 1; } else t = 0; }
    else { const l = -(vx * 0.62 + vy * 0.78) / r; t = l > 0.6 && d < r - 1.7 ? 4 : l > 0.12 ? 3 : l > -0.45 ? 2 : 1; if (o.dk) t = max(1, t - o.dk); }
    let bs = base; if (o.rope && u > 0.12 && u < 0.88) { const k = floor((u * len + (px * dy - py * dx) / len * 0.5) / 2); if (k % 3 !== 0) { bs = o.rope; if (k % 3 === 1 && t > 1) t--; } }
    S.ix[i] = bs + t; } }
function ghSet(S, x, y, v, only) { const p = ghP(S, x, y), X = floor(p[0]), Y = floor(p[1]); if (X < 0 || Y < 0 || X >= S.w || Y >= S.h) return; const i = Y * S.w + X; if (only && !S.ix[i]) return; S.ix[i] = v; }
function ghLine(S, a, b, v) { const n = Math.ceil(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) || 1; for (let i = 0; i <= n; i++) ghSet(S, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, v, 1); }
/* a finger: k knuckle, ang degrees (0 right, -90 up), L three lengths, r0 radius at the root, bend degrees added at each joint. Returns its joints */
function ghFinger(S, k, ang, L, r0, bend, base, o) { o = o || {}; const J = [k]; let a = ang * PI / 180, p = k, r = r0; const tp = o.taper || 0.86;
  for (let i = 0; i < L.length; i++) { const q = [p[0] + cos(a) * L[i], p[1] + sin(a) * L[i]], r1 = r * tp; ghBone(S, p, q, r, i === L.length - 1 ? r1 * 0.92 : r1, base, { soft: i > 0 || o.soft, dk: o.dk, rope: o.rope && i < 2 ? o.rope : 0, sq: o.sq, lap: i === L.length - 1 ? 0.5 : 1.5 }); J.push(q); p = q; r = r1; a += (Array.isArray(bend) ? bend[i] || 0 : bend) * PI / 180; }
  /* knuckles catch the light; a seam runs down the shaded side */
  if (!o.dk && !o.sq) for (let i = 0; i < J.length - 1; i++) { ghSet(S, J[i][0] - 1.5, J[i][1] - 1.5, base + 4, 1); ghSet(S, J[i][0] - 0.5, J[i][1] - 1.5, base + 3, 1); }
  if (o.seam) for (let i = 1; i < J.length; i++) { const dx = J[i][0] - J[i - 1][0], dy = J[i][1] - J[i - 1][1], d = hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, s = (nx * 0.62 + ny * 0.78) > 0 ? 1 : -1, off = r0 * 0.38 * s; ghLine(S, [J[i - 1][0] + nx * off + dx / d * 2, J[i - 1][1] + ny * off + dy / d * 2], [J[i][0] + nx * off - dx / d, J[i][1] + ny * off - dy / d], base + 1); }
  return J; }
function ghCanvas(S, pal) { const c = mk(S.w, S.h), X = c.getContext('2d', { willReadFrequently: true }), im = X.createImageData(S.w, S.h), d = im.data; for (let i = 0; i < S.ix.length; i++) { const v = S.ix[i]; if (!v) continue; const q = hex(pal[v]); d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = 255; } X.putImageData(im, 0, 0); return c; }
/* the poses. Drawn for a hand whose thumb is on the left, 64 x 64. Each returns the sprite and where the wrist joins the arm: [x, y, direction the arm leaves in, degrees] */
const GH_F = { /* knuckle, angle, lengths, root radius, bend per joint: index, middle, ring, little */
  open: [[[19, 34], -109, [11, 8, 7], 4.9, [10, 14]], [[28, 29], -95, [13, 9, 8], 5.1, [4, 8]], [[38, 29], -80, [12, 9, 7], 4.9, [-5, -9]], [[47, 34], -61, [9, 7, 5], 4.2, [-10, -14]]],
  curl: [[[19, 34], -106, [9, 7, 6], 4.9, [118, 34]], [[28, 29], -94, [10, 8, 6], 5.1, [126, 30]], [[38, 29], -82, [10, 7, 6], 4.9, [-128, -30]], [[47, 34], -64, [8, 6, 5], 4.2, [-120, -34]]],
  fist: [[[19, 33], -100, [5, 9, 4], 5.2, [168, 20]], [[28, 30], -93, [6, 10, 4], 5.4, [172, 10]], [[38, 30], -86, [6, 10, 4], 5.2, [-172, -10]], [[47, 33], -78, [5, 8, 3], 4.5, [-166, -20]]] };
function ghHand(pose, mx, sk) { const fy = pose === 'hang', P0 = fy ? 'open' : pose, S = ghNew(64, 72, mx, fy), B = 1, C = 6, o = { seam: sk.seam, rope: sk.rope, sq: sk.sq };
  if (pose === 'rest') { /* on the ground: heel of the palm and fingertips down, the palm arched, the knuckles the highest point */
    const W = [15, 37], K = [[39, 31], [41, 33], [43, 35], [41, 38]], An = [14, 20, 26, 33], Ln = [[9, 8, 7], [11, 9, 8], [12, 10, 8], [11, 9, 8]];
    ghBone(S, [20, 45], [38, 41], 4.5, 4, B, { dk: 2 });
    for (let i = 0; i < 4; i++) { ghBone(S, [W[0] + 3, W[1] + 1 + i], K[i], 6.4, 5.4, B, { soft: i > 0, dk: i < 2 ? 1 : 0 }); }
    for (let i = 0; i < 4; i++) ghFinger(S, K[i], An[i], Ln[i], 5 - (i === 0 ? 0.7 : 0), [44, 34], B, { dk: i < 1 ? 1 : 0, seam: o.seam && i > 1, rope: o.rope, soft: i < 1, sq: o.sq });
    ghBone(S, [15, 39], [15, 56], 6.6, 6, B, { soft: 1 }); ghFinger(S, [19, 48], 34, [10, 9], 5.2, [38], B, o);
    ghBone(S, [4, 30], [22, 26], 5.6, 5.6, C); ghBone(S, [5, 35], [23, 31], 3, 3, C, { soft: 1 }); for (const x of [8, 13, 19]) ghSet(S, x, 33 - (x - 5) * 0.22, C + 4, 1);
    for (const [x, y] of [[24, 33], [29, 31], [34, 30]]) ghSet(S, x, y, B + 1, 1);
    return { S, wr: [13, 27, -100] }; }
  const F = GH_F[P0], W = [33, 52];
  /* the palm: metacarpals fanning from the wrist, the heel, the ball of the thumb */
  for (let i = 3; i >= 0; i--) ghBone(S, [W[0] + (i - 1.5) * 2.6, W[1]], F[i][0], 7, 5.6, B, { soft: i < 3 });
  ghBone(S, [27, 53], [39, 53], 7.6, 7, B, { soft: 1 }); ghBone(S, [25, 50], [18, 43], 6.4, 5.6, B, { soft: 1 });
  if (!fy) { ghLine(S, [20, 41], [30, 37], B + 1); ghLine(S, [30, 37], [45, 39], B + 1); ghLine(S, [28, 40], [27, 52], B + 1); ghLine(S, [33, 43], [43, 46], B + 1); } /* palm lines */
  else for (let i = 0; i < 3; i++) ghLine(S, [W[0] + (i - 1) * 3, W[1] - 6], [(F[i][0][0] + F[i + 1][0][0]) / 2, (F[i][0][1] + F[i + 1][0][1]) / 2 + 4], B + 1); /* tendons on the back */
  const thumb = () => P0 === 'fist' ? ghFinger(S, [16, 45], -28, [11, 10], 5.6, [26], B, o) : P0 === 'curl' ? ghFinger(S, [15, 44], -128, [9, 8], 5.4, [62], B, o) : ghFinger(S, [15, 45], -152, [10, 9], 5.4, [30], B, o);
  if (P0 !== 'fist') thumb();
  for (const i of [3, 2, 1, 0]) ghFinger(S, F[i][0], F[i][1], F[i][2], F[i][3], F[i][4], B, o);
  if (P0 === 'fist') thumb();
  if (sk.seam) for (const [x, y] of [[21, 47], [22, 51], [25, 55], [43, 50], [44, 44]]) ghSet(S, x, y, B + 0, 1); /* stitches of the thumb gusset and the side seam */
  /* the turned cuff with its strap */
  ghBone(S, [22, 60], [44, 60], 5.4, 5.4, C); ghBone(S, [24, 57], [42, 57], 2.6, 2.6, C, { soft: 1 }); for (const x of [26, 31, 39]) ghSet(S, x, 62, C + 4, 1);
  for (let y = 58; y < 63; y++) for (let x = 33; x < 37; x++) ghSet(S, x, y, y === 58 || y === 62 || x === 33 || x === 36 ? 11 : 16, 1); ghSet(S, 33, 58, 13, 1);
  return { S, wr: [33, 63, 90] }; }
/* bake every pose for both hands of a giant. pal: [null, 5 skin, 5 cuff, 5 metal, deep]; rim: rim-light colour */
function ghSet5(sk, pal, ink, rim) { const out = {}; for (const mx of [0, 1]) for (const p of ['open', 'curl', 'fist', 'rest', 'hang']) { const r = ghHand(p, mx, sk), wr = ghP(r.S, r.wr[0], r.wr[1]); if (sk.post) sk.post(r.S, p); let bot = 0; for (let i = r.S.ix.length - 1; i >= 0; i--) if (r.S.ix[i]) { bot = floor(i / r.S.w) + 2; break; } out[p + mx] = { img: gpOut(ghCanvas(r.S, pal), ink, rim), wx: wr[0], wy: wr[1], bot, p }; } return out; }
/* which drawing a hand wears right now, and where to put it: the sprite's foot line sits on h.y when it is down, its heel hangs there when it is raised */
function ghPick(set, h, up, flex) { const mx = h.s < 0 ? 1 : 0, p = up ? (h.pose === 'fist' ? 'fist' : h.pose === 'curl' || flex ? 'curl' : 'open') : (h.floor || h.y > GY - 12) ? 'rest' : 'hang'; return set[p + mx] || set['open' + mx]; }
/* top-left corner of a hand's sprite on screen-space y and world x offset: [dx, y0] */
function ghPlace(H, hy) { return [-32, H.p === 'rest' ? hy - H.bot : H.p === 'hang' ? hy - 52 : hy - 82]; }
/* skins: 0 the doctor's waxed glove, 1 the hangman's rope-bound sinew, 2 Gravvakten's grave stone */
function ghSkins(k) { const D = '#0a0612';
  if (k === 1) return ghSet5({ rope: 6 }, [null, '#1a0806', '#3a2a2c', '#6a5446', '#9a8064', '#c8b48c', '#1a0806', '#4a3a22', '#7a6438', '#a89058', '#d8c890', '#050308', '#383646', '#5e5c78', '#a8a6c2', '#ffffff', D], '#1a0806', '#9ccfa8');
  if (k === 2) return ghSet5({ sq: 2 }, [null, '#05060e', '#161c36', '#344064', '#6f7ea0', '#c6d0e2', '#05060e', '#26222e', '#6a6068', '#b8ae9c', '#f4eeda', '#05060e', '#7a5a20', '#c8963c', '#ffe6a0', '#ffffff', D], '#05060e', '#50aaff');
  return ghSet5({ seam: 1 }, [null, '#12041a', '#3a2f40', '#7a725e', '#b4ae90', '#e4e0bc', '#1a0806', '#3a2418', '#5e4028', '#8a6a40', '#b89a5c', '#1a0806', '#7a5a20', '#c8963c', '#ffe6a0', '#ffffff', D], '#12041a', '#8a9458'); }
const ghUp = h => !h.floor && h.y < GY - 50, ghFlex = h => h.ct > 0 || (h.pose === 'open' && !h.ctrl && !(h.restT > 0) && sin(GB.rt * 0.9 + h.s) > 0.9);
function ghWrist(set, h) { const H = ghPick(set, h, ghUp(h), ghFlex(h)), pl = ghPlace(H, round(h.y)); return [GB.zx + h.x + pl[0] + H.wx, pl[1] + H.wy]; }
/* the hands work in front of the heroes */
function ghDrawAll(C, set, cx, cd, cl) { const P = GB.pn, t = GB.rt; for (const h of C.hands) { if (h.y > GY + 70) continue; const H = ghPick(set, h, ghUp(h), ghFlex(h)), X = round(GB.zx + h.x - cx) + (h.jit > 0 ? (floor(t * 40) & 1 ? 1 : -1) : 0), pl = ghPlace(H, round(h.y)); g.drawImage(H.img, X + pl[0], pl[1]);
    g.save(); g.translate(X, pl[1]); gbwCuts(min(8, (C.wd && C.wd[h.pn] || 0) >> 1), 0, H.p === 'rest' ? H.bot - 26 : 40, 11, 8, h.s * 7 + 40, cd, cl); g.restore(); if (P[h.pn].flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(H.img, X + pl[0], pl[1]); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } } }

/* ================= figure kit: bodies drawn the way the hands are =================
   Everything is laid into an index buffer (0 empty, then five tones per material: edge, shadow, mid, light, glint) and lit
   from the upper left in hard bands. No noise, no dither, no flat facets: limbs are tapered bones, cloth is a height field of
   folds, stone is squared blocks with mortar. Baked parts are finished with gpOut; arms and necks are rasterised live each
   frame between their joints, so nothing is ever rotated or stretched as a bitmap. */
function gfNew(w, h) { return { w, h, ix: new Uint8Array(w * h), k: 0 }; }
const gfB = m => 1 + m * 5, gfQ = (b, t) => b * 8 + t;
/* a curve through points [[t, v], ...] (Catmull-Rom), so outlines swell and tuck instead of running straight */
function gfCurve(P) { const n = P.length; return t => { if (t <= P[0][0]) return P[0][1]; if (t >= P[n - 1][0]) return P[n - 1][1]; let i = 1; while (P[i][0] < t) i++; const p1 = P[i - 1][1], p2 = P[i][1], p0 = i > 1 ? P[i - 2][1] : p1 * 2 - p2, p3 = i < n - 1 ? P[i + 1][1] : p2 * 2 - p1, u = (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u); }; }
/* a tapered limb from a to b. o.soft: its rim is a crease where it lies on something; o.dk: tones down; o.sq: squared section with a bevel
   of that many pixels (stone, straps); o.pat(along, across, r, len, tone) may return gfQ(base, tone) to redraw a pixel, or -1 */
function gfBone(S, ax, ay, bx, by, ra, rb, base, o) { o = o || {}; const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, len = sqrt(l2), R = max(ra, rb) + 1, w = S.w, x0 = max(0, floor(min(ax, bx) - R)), x1 = min(w - 1, Math.ceil(max(ax, bx) + R)), y0 = max(0, floor(min(ay, by) - R)), y1 = min(S.h - 1, Math.ceil(max(ay, by) + R)), pat = o.pat, sq = o.sq, ix = S.ix, mxl = -(dy * 0.62 - dx * 0.78) / len;
  const hwS = abs(dy) > 0.5 ? R * len / abs(dy) + 1 : 1e9; for (let y = y0; y <= y1; y++) { const xc = hwS < 1e8 ? ax + dx * (y + 0.5 - ay) / dy : 0, xa = hwS < 1e8 ? max(x0, floor(xc - hwS)) : x0, xb = hwS < 1e8 ? min(x1, Math.ceil(xc + hwS)) : x1; for (let x = xa; x <= xb; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, al = (px * dx + py * dy) / len, s = (px * dy - py * dx) / len, i = y * w + x; let t, u, r;
    if (sq) { if (al < 0 || al > len) continue; u = al / len; r = ra + (rb - ra) * u; const e = r - abs(s); if (e < 0) continue; t = e < 1 || al < 1 || al > len - 1 ? 0 : e < sq ? ((s > 0 ? mxl : -mxl) > 0 ? 3 : 1) : 2; if (t === 3 && e < 2) t = 4; if (!t && o.soft && ix[i]) t = 1; }
    else { u = al < 0 ? 0 : al > len ? 1 : al / len; const vx = px - dx * u, vy = py - dy * u, d = sqrt(vx * vx + vy * vy); r = ra + (rb - ra) * u; if (d > r) continue;
      if (d > r - 1) { if (o.soft && ix[i]) { if (-(vx * 0.62 + vy * 0.78) > 0) continue; t = 1; } else t = 0; }
      else { const l = -(vx * 0.62 + vy * 0.78) / r; t = l > 0.6 && d < r - 1.7 ? 4 : l > 0.12 ? 3 : l > -0.45 ? 2 : 1; } }
    if (o.dk && t) t = max(1, t - o.dk);
    let bs = base; if (pat && t) { const q = pat(u * len, s, r, len, t); if (q >= 0) { bs = q >> 3; t = q & 7; } }
    ix[i] = bs + t; } } }
/* a panel of cloth, hide or plate: ins(x, y) says where it is, zf(x, y) how high; the slope decides the tone. Where it laps over
   what is already drawn it gets a dark lower edge and throws a shadow down to the right */
function gfField(S, x0, y0, x1, y1, base, ins, zf, o) { o = o || {}; x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(S.w, Math.ceil(x1)); y1 = min(S.h, Math.ceil(y1)); const W = x1 - x0, H = y1 - y0, Z = new Float32Array(W * H), M = new Uint8Array(W * H), k = o.k ?? 1, af = typeof o.amb === 'function' ? o.amb : null, amb = af ? 0 : o.amb || 0, rim = o.rim ?? 2, ix = S.ix, w = S.w, sh = o.sh ?? 3;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ins(x + x0 + 0.5, y + y0 + 0.5)) { M[y * W + x] = 1; Z[y * W + x] = zf(x + x0 + 0.5, y + y0 + 0.5); }
  const m = (x, y) => x >= 0 && y >= 0 && x < W && y < H && M[y * W + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const j = y * W + x; if (!M[j]) continue; const zc = Z[j], i = (y + y0) * w + x + x0, L = m(x - 1, y), Rr = m(x + 1, y), U = m(x, y - 1), D = m(x, y + 1);
    const l = -(((Rr ? Z[j + 1] : zc - rim) - (L ? Z[j - 1] : zc - rim)) * 0.62 + ((D ? Z[j + W] : zc - rim) - (U ? Z[j - W] : zc - rim)) * 0.78) * 0.5 * k + (af ? af(x + x0, y + y0) : amb); let t = l > 0.95 ? 4 : l > 0.28 ? 3 : l > -0.34 ? 2 : 1;
    if ((!D && y + y0 + 1 < S.h && ix[i + w]) || (!Rr && x + x0 + 1 < w && ix[i + 1])) t = 0; if (o.dk && t) t = max(1, t - o.dk); ix[i] = base + t; }
  if (sh) for (let y = 0; y < H + sh; y++) for (let x = 0; x < W + sh; x++) { if (m(x, y)) continue; const X = x + x0, Y = y + y0; if (X >= w || Y >= S.h) continue; const v = ix[Y * w + X]; if (!v) continue; let hit = 0; for (let q = 1; q <= sh; q++) if (m(x - q, y - q) || (q < sh && m(x, y - q))) { hit = 1; break; } if (hit && (v - 1) % 5 > 1) ix[Y * w + X] = v - (v - 1) % 5 + 1; } }
/* folds of hanging cloth, each [x at the top, x at the hem, half width at the hem, depth, wander]: they open out as they fall from yt to yb */
function gfFolds(F, yt, yb) { return (x, y) => { const v = clamp((y - yt) / (yb - yt), 0, 1.2); let z = 0; for (const f of F) { const hw = 1.5 + (f[2] - 1.5) * v, d = (x - f[0] - (f[1] - f[0]) * v - sin(v * 3.4 + f[0]) * (f[4] || 0)) / hw; if (d > -1 && d < 1) z += f[3] * (0.25 + 0.75 * v) * (1 - d * d); } return z; }; }
function gfSet(S, x, y, v, only) { x = floor(x); y = floor(y); if (x < 0 || y < 0 || x >= S.w || y >= S.h) return; const i = y * S.w + x; if (only && !S.ix[i]) return; S.ix[i] = v; }
function gfRect(S, x, y, w, h, v, only) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) gfSet(S, x + i, y + j, v, only); }
function gfLine(S, ax, ay, bx, by, v, only) { const n = Math.ceil(max(abs(bx - ax), abs(by - ay))) || 1; for (let i = 0; i <= n; i++) gfSet(S, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, v, only ?? 1); }
/* change only the tone of what is there: a drawn crease, a seam, a worn edge */
function gfTone(S, x, y, t) { x = floor(x); y = floor(y); if (x < 0 || y < 0 || x >= S.w || y >= S.h) return; const i = y * S.w + x, v = S.ix[i]; if (v && (v - 1) % 5) S.ix[i] = v - (v - 1) % 5 + t; }
function gfCrease(S, P, t, lip) { for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], n = Math.ceil(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) || 1; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; gfTone(S, x, y, t); if (lip) gfTone(S, x - 1, y, lip); } } }
/* a buckle: brass frame, dark eye, the prong across it */
function gfBuckle(S, x, y, w, h, B) { gfRect(S, x - 1, y - 1, w + 2, h + 2, B, 1); gfRect(S, x, y, w, h, B + 2); gfRect(S, x, y, w - 1, 1, B + 3); gfRect(S, x, y, 1, h - 1, B + 3); gfRect(S, x + w - 1, y + 1, 1, h - 1, B + 1); gfRect(S, x + 1, y + h - 1, w - 1, 1, B + 1); gfRect(S, x + 2, y + 2, w - 4, h - 4, B); gfRect(S, x + 1, y + (h >> 1), w - 2, 1, B + 3); gfSet(S, x, y, B + 4); }
function gfStud(S, x, y, B) { gfRect(S, x - 1, y - 1, 4, 4, B, 1); gfRect(S, x, y, 2, 2, B + 2); gfSet(S, x, y, B + 4); gfSet(S, x + 1, y + 1, B + 1); }
function gfCanvas(S, pal, ink, rim) { return gpOut(ghCanvas(S, pal), ink, rim); }

/* ---------- live limbs: rasterised between their joints and put on the frame in whole pixels ----------
   Each limb keeps its own small buffer and is only drawn afresh when its shape changes; otherwise the same pixels are moved. */
const GFL = {};
function gflPal(pal) { const a = new Uint32Array(pal.length); for (let i = 1; i < pal.length; i++) { const q = hex(pal[i]); a[i] = (255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0; } return a; }
function gflLimb(slot, ax, ay, bx, by, ra, rb, base, o, p32, flash, extra) { ax = round(ax); ay = round(ay); bx = round(bx); by = round(by); const N = 320; let L = GFL[slot]; if (!L) { L = GFL[slot] = { c: mk(N, N), S: gfNew(N, N), key: '' }; L.X = L.c.getContext('2d'); L.im = L.X.createImageData(N, N); L.u = new Uint32Array(L.im.data.buffer); }
  const R = Math.ceil(max(ra, rb)) + 2, ox = min(ax, bx) - R, oy = min(ay, by) - R, w = min(N, abs(bx - ax) + 2 * R), h = min(N, abs(by - ay) + 2 * R), key = (bx - ax) + ',' + (by - ay) + ',' + base + ',' + ra;
  if (L.key !== key || L.p !== p32) { const S = L.S, ix = S.ix, u = L.u, W0 = max(w, L.w || 0), H0 = max(h, L.h || 0); L.key = key; L.p = p32; for (let y = 0; y < H0; y++) { ix.fill(0, y * N, y * N + W0); u.fill(0, y * N, y * N + W0); } gfBone(S, ax - ox, ay - oy, bx - ox, by - oy, ra, rb, base, o); if (extra) extra(S, ax - ox, ay - oy, bx - ox, by - oy);
    for (let y = 0; y < h; y++) { let i = y * N; for (const e = i + w; i < e; i++) { const v = ix[i]; if (v) u[i] = p32[v]; } } L.X.putImageData(L.im, 0, 0, 0, 0, W0, H0); L.w = w; L.h = h; }
  g.drawImage(L.c, 0, 0, w, h, ox, oy, w, h); if (flash) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; g.drawImage(L.c, 0, 0, w, h, ox, oy, w, h); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
/* where an elbow sits for a hand at W whose arm must leave it in direction (ex, ey): eased over time so a change of pose never snaps */
function gflElbow(key, tx, ty) { const V = GB.vis || (GB.vis = {}), e = V[key]; if (!e || abs(e[0] - tx) > 260 || !isFinite(e[0])) { V[key] = [tx, ty]; return V[key]; } const k = 0.3; e[0] += (tx - e[0]) * k; e[1] += (ty - e[1]) * k; return e; }

/* ---------- drawn impacts instead of dotted rings ---------- */
/* on the floor: two fronts of thrown grit running outward, each a stepped crest with a bright lip; in the air: broken arcs of a hard line */
function gbcRing(X, Y, r, c0, c1, n) { X = round(X); Y = round(Y); r = round(r);
  if (Y > GY - 14) { const hh = n > 30 ? 6 : n > 20 ? 4 : 2; for (const s of [-1, 1]) { const x = X + s * r; for (let k = 0; k < hh + 2; k++) { const w = (hh + 2 - k) * 2, yy = min(GY, Y + 4) - k - 1; g.fillStyle = k < hh ? c1 : c0; g.fillRect(s > 0 ? x - w : x, yy, w, 1); } g.fillStyle = c0; g.fillRect(s > 0 ? x - 1 : x, min(GY, Y + 4) - hh - 3, 1, hh + 2); g.fillRect(x + s * 3, min(GY, Y + 4) - 2 - (r & 3), 2, 2); g.fillStyle = c1; g.fillRect(x - s * (6 + (r & 7)), min(GY, Y + 4) - hh - 4 - (r % 5), 2, 2); g.fillRect(x - s * (14 + (r % 6)), min(GY, Y + 4) - 2, 3, 1); } return; }
  const N = 10; for (let k = 0; k < N; k++) { const a0 = (k + 0.18) / N * PI * 2, a1 = (k + (n > 30 ? 0.82 : n > 20 ? 0.6 : 0.4)) / N * PI * 2, st = 1.2 / max(8, r); let px = 1e9, py = 0; for (let a = a0; a <= a1; a += st) { const x = round(X + cos(a) * r), y = round(Y + sin(a) * r * 0.8); if (x === px && y === py) continue; px = x; py = y; if (y > GY) continue; g.fillStyle = c1; g.fillRect(x, y + 1, 1, 1); g.fillStyle = c0; g.fillRect(x, y, 1, 1); } } }

/* ================= KOMMENDANTEN: the sentinel frozen at his post in the keep gate =================
   He stands in the gate behind a heap of ice, three times its height: closed helm with a beard of icicles, a cloak frozen stiff
   as slate, the portcullis for a shield and a halberd as long as the room. Under clear ice on his breastplate lies the order
   with its red wax seal: the only red in the room and the only place he can be hurt. Two braziers stand in the arena. While
   one burns the ice over the seal thaws; his breath puts them out, any blow lights them again, and away from a fire the cold
   builds on a hero. Materials: 0 steel, 1 slate cloak, 2 brass, 3 ice, 4 iron, 5 void. */
const GBF = { R: [
    ['#03040a', '#0a0e18', '#141b2a', '#212c40', '#32425a', '#485c78', '#647c98', '#8aa2ba', '#b8ccdc'],
    ['#03040a', '#070a12', '#0c111c', '#121a28', '#1a2436', '#243248', '#32445c', '#445a74', '#5c7690'],
    ['#0e0806', '#22120a', '#3c2010', '#5e3616', '#865222', '#b07a34', '#d6a650', '#f4d688', '#fff6c8'],
    ['#0c1c30', '#16304c', '#24486c', '#3a688e', '#5a8cb0', '#84b2d0', '#b0d6ea', '#d8f0fa', '#ffffff'],
    ['#030306', '#090a12', '#12141f', '#1e2132', '#30354a', '#4a5068', '#6e7690', '#6e7690', '#6e7690'],
    ['#020206', '#020206']],
  PAL: [null, '#03040a', '#141b2a', '#32425a', '#647c98', '#b8ccdc', '#0a0604', '#2a1c12', '#4a3420', '#6e5234', '#96764e', '#0c1c30', '#24486c', '#5a8cb0', '#b0d6ea', '#ffffff'],
  FR: ['#03040a', '#070a12', '#0c111c', '#121a28', '#1a2436', '#243248', '#32445c', '#445a74', '#5c7690', '#7e98b0', '#a8c0d2', '#d4e4ee', '#f6fbff'],
  DECK: [['halt', 'gate', 'halt', 'kylan'], ['halt', 'kylan', 'horn', 'halt', 'kylan'], ['halt', 'kylan', 'gust', 'halt', 'horn', 'kylan']],
  GAP: [1.3, 1.0, 0.8], REST: [1.9, 1.6, 1.4], LO: 9, HI: 46, BX: 150, WALL: 116, SY: 166 };
GBF.PI = GBT.P.push(['#06121c', '#3a7ea8', '#9fdcff', '#f0fbff']) - 1;
function gbfIce(X, x0, x1, y, seed, len) { const I = GBF.R[3]; for (let x = x0; x < x1; x += 3) { const k = hash(x + seed, 7), l = k < 0.35 ? 0 : round(2 + k * len); if (!l) continue; gbPx(X, x - 1, y, 4, 1, I[1]); for (let i = 0; i < l; i++) { const w = i < l * 0.4 ? 2 : 1; gbPx(X, x - 1, y + i, w + 2, 1, I[0]); } for (let i = 0; i < l; i++) { const w = i < l * 0.4 ? 2 : 1; gbPx(X, x, y + i, w, 1, i < 1 ? I[8] : i < l * 0.5 ? I[6] : I[4]); } gbPx(X, x, y, 1, max(1, l - 2), I[8]); } }
/* snow lies on every edge that faces the sky */
function gbfSnow(X, S, th) { const { w, h, mat } = S; for (let x = 0; x < w; x++) for (let y = 1; y < h - 2; y++) { const i = y * w + x; if (mat[i] >= 0 && mat[i] !== 5 && mat[i - w] < 0 && hash(x >> 1, 3) < th) { gbPx(X, x, y, 1, 1, '#f6fbff'); if (hash(x, 9) < 0.5) gbPx(X, x, y + 1, 1, 1, '#a8c0d2'); break; } } }
function gbfTorso() { const w = 250, h = 150, S = gbScene(w, h), cx = 125, A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o), St = GBF.R[0];
  /* the cloak: one stiff sheet standing out behind him */
  A(1, (x, y) => max(abs(x - cx) - (86 + y * 0.26), 26 - y) * 0.9, { zf: (x, y) => 2 + sin(x * 0.21 + sin(y * 0.05) * 2) * 1.2 });
  A(0, (x, y) => max(abs(x - cx) - (60 - max(0, y - 84) * 0.22 + (y < 40 ? (y - 40) * 0.5 : 0)), 16 - y) * 0.9, { zf: (x, y) => 8 + sqrt(max(0, 1 - ((x - cx) / 64) ** 2)) * 12 + (abs(x - cx) < 2.5 ? 1.6 : 0) });
  for (let k = 0; k < 3; k++) A(0, (x, y) => max(abs(x - cx) - (52 - k * 3), abs(y - 116 - k * 11) - 5.5) * 0.9, { bev: 3, zb: 16 - k });
  A(0, gbBox(cx, 16, 30, 9, 5), { bev: 5, zb: 20 }); A(2, gbBox(cx, 24, 26, 1.6, 0), { bev: 1, zb: 24 });
  for (const s of [-1, 1]) { A(0, gbEll(cx + s * 88, 52, 30, 16), { zf: (x, y) => 12 + sqrt(max(0, 1 - ((x - cx - s * 88) / 31) ** 2 - ((y - 52) / 17) ** 2)) * 8 }); A(0, gbEll(cx + s * 86, 36, 35, 24), { zf: (x, y) => 16 + sqrt(max(0, 1 - ((x - cx - s * 86) / 36) ** 2 - ((y - 36) / 25) ** 2)) * 12 }); A(2, (x, y) => max(abs(hypot((x - cx - s * 86) / 35, (y - 36) / 24) - 0.86) * 24 - 1.3, 30 - y), { bev: 1, zb: 26 }); }
  A(4, gbBox(cx, 104, 58, 4, 1), { bev: 2, zb: 22 });
  const c = gbShade(S, { ramps: GBF.R, k: 0.22, amb: 0.42, tf: 0.14, grad: (x, y, m) => -0.12 * gbSm((y - 100) / 50) + (m === 1 ? -0.06 : 0) }), X = c.getContext('2d');
  for (const s of [-1, 1]) { for (let a = 0; a < 5; a++) { const an = -PI * (0.12 + a * 0.19), x = cx + s * 86 + cos(an) * 28 * s, y = 36 + sin(an) * 19; gbPx(X, x - 1, y - 1, 3, 3, St[0]); gbPx(X, x, y, 1, 1, GBF.R[2][7]); } gbfIce(X, cx + s * 88 - 28, cx + s * 88 + 28, 66, s * 5, 11); }
  for (let y = 44; y < 100; y += 14) for (const s of [-1, 1]) { gbPx(X, cx + s * 44 - 1, y - 1, 3, 3, St[0]); gbPx(X, cx + s * 44, y, 1, 1, St[8]); }
  for (let x = cx - 50; x <= cx + 50; x += 20) { gbPx(X, x - 1, 103, 3, 3, '#030306'); gbPx(X, x, 104, 1, 1, GBF.R[2][6]); }
  gbfIce(X, cx - 56, cx + 56, 109, 3, 7); gbfSnow(X, S, 0.8); return c; }
function gbfHead(open) { const q = 1.36, w = round(76 * q), h = round(104 * q), S = gbScene(w, h), cx = w / 2, A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o), hw = y => { y /= q; return q * (y < 30 ? 27 * sqrt(max(0, 1 - ((30 - y) / 24) ** 2)) : y < 58 ? 27 : 27 - (y - 58) * 0.85); }, cyl = (x, y) => 4 + sqrt(max(0, 1 - ((x - cx) / (hw(y) + 1)) ** 2)) * 16;
  A(0, (x, y) => max((abs(x - cx) - hw(y)) * 0.95, 6 * q - y, y - 76 * q), { zf: cyl }); A(0, gbBox(cx, 18 * q, 3.2, 15 * q, 1), { bev: 2, zb: 22 }); A(2, gbBox(cx, 36 * q, 28 * q, 3, 1), { bev: 1.5, zb: 21 });
  A(0, (x, y) => max(abs(x - cx) - q * (25 - max(0, y / q - 58) * 0.85), 40 * q - y, y - 78 * q) * 0.9, { zf: (x, y) => cyl(x, y) + 2.5 + (abs(x - cx) < 2.5 ? 1.5 : 0) });
  if (open) A(5, gbBox(cx, 52 * q, 17 * q, 13 * q, 5)); else A(5, gbBox(cx, 45 * q, 19 * q, 2.2, 0));
  for (const s of [-1, 1]) A(4, gbCirc(cx + s * 25 * q, 43 * q, 4.4), { bev: 2, zb: 22 });
  const c = gbShade(S, { ramps: GBF.R, k: 0.34, amb: 0.42, tf: 0.16 }), X = c.getContext('2d'), St = GBF.R[0];
  if (!open) { for (let x = -18; x <= 18; x += 5) for (let y = 57; y < 74; y += 6) if (abs(x) > 3 && abs(x) < 22 - (y - 56) * 0.6) { gbPx(X, cx + x, y * q, 2, 3, St[0]); gbPx(X, cx + x + 2, y * q, 1, 2, St[7]); } gbPx(X, cx - 19 * q, 45 * q - 1, 38 * q, 1, '#020206'); }
  else { gbPx(X, cx - 16, 78, 4, 4, St[2]); gbPx(X, cx + 11, 62, 3, 5, St[1]); }
  gbfIce(X, cx - 28, cx + 28, 76 * q, 11, 30); gbfIce(X, cx - 37, cx - 27, 58 * q, 4, 11); gbfIce(X, cx + 27, cx + 37, 58 * q, 6, 11); gbfSnow(X, S, 0.9); return c; }
/* the portcullis he carries: an iron lattice shod with spikes */
function gbfShield() { const w = 70, h = 128, S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o);
  for (let i = 0; i < 6; i++) { const x = 8 + i * 10.8; A(4, (px, py) => max(abs(px - x) - 3.3 + max(0, py - 110) * 0.22, 5 - py, py - 125), { bev: 1.6, zb: 2 }); }
  for (const [y, hh] of [[10, 5.5], [52, 4], [94, 4.5]]) { A(4, gbBox(35, y, 33, hh, 1), { bev: 2.5, zb: 5 }); A(0, gbBox(35, y - hh + 1.4, 33, 1, 0), { bev: 1, zb: 8 }); }
  A(2, gbBox(35, 52, 6, 7, 2), { bev: 3, zb: 9 }); A(3, gbEll(15, 78, 11, 8), { bev: 3, zb: 6 }); A(3, gbEll(54, 30, 10, 7), { bev: 3, zb: 6 });
  const c = gbShade(S, { ramps: GBF.R, k: 0.3, amb: 0.5, tf: 0.2 }), X = c.getContext('2d'); for (let i = 0; i < 6; i++) for (const y of [10, 52, 94]) { gbPx(X, 7 + i * 10.8, y - 1, 3, 3, '#030306'); gbPx(X, 8 + i * 10.8, y, 1, 1, GBF.R[0][8]); }
  gbfIce(X, 4, 66, 16, 2, 7); gbfIce(X, 4, 66, 99, 8, 9); gbfSnow(X, S, 0.9); return c; }
/* the halberd's head pointing left; the upright one is the same picture turned corner over corner, so the light keeps its side */
function gbfHal() { const w = 66, h = 46, S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o);
  A(0, gbCap(3, 23, 34, 23, 0.9, 3.6), { bev: 2.5, zb: 4 }); A(0, (x, y) => max(hypot(x - 42, y - 23) - 21, 16.5 - hypot(x - 56, y - 21), y - 21), { bev: 3, zb: 3 }); A(0, gbCap(46, 26, 37, 41, 3.4, 0.9), { bev: 2, zb: 3 });
  A(2, gbBox(52, 23, 11, 4.6, 1.5), { bev: 2, zb: 6 }); A(4, gbBox(44, 23, 2, 6, 0.5), { bev: 1, zb: 7 });
  const c = gbShade(S, { ramps: GBF.R, k: 0.34, amb: 0.5, tf: 0.2 }), X = c.getContext('2d'); for (let a = 0; a < 7; a++) { const an = -PI * (0.56 + a * 0.065), x = 42 + cos(an) * 19, y = 23 + sin(an) * 19; gbPx(X, x, y, 1, 1, '#ffffff'); } gbfIce(X, 24, 40, 27, 5, 6); return c; }
function gbfTurn(c) { const w = c.width, h = c.height, o = mk(h, w), a = c.getContext('2d').getImageData(0, 0, w, h), X = o.getContext('2d'), b = X.createImageData(h, w); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = (x * h + y) * 4; b.data[j] = a.data[i]; b.data[j + 1] = a.data[i + 1]; b.data[j + 2] = a.data[i + 2]; b.data[j + 3] = a.data[i + 3]; } X.putImageData(b, 0, 0); return o; }
function gbfBraz() { const S = gbScene(28, 36), A = (m, sd, o) => S.add(m, 0, 0, 28, 36, sd, o); for (const [a, b] of [[7, 3], [21, 25], [14, 14]]) A(4, gbCap(a, 16, b, 34, 1.8, 1.4), { bev: 1.5, zb: 1 }); A(4, (x, y) => max(hypot(x - 14, (y - 9) * 1.5) - 12.5, 8 - y), { bev: 3, zb: 4 }); A(4, gbBox(14, 8, 13.5, 1.8, 0.5), { bev: 1.5, zb: 7 }); A(4, gbBox(14, 26, 8, 1.2, 0), { bev: 1, zb: 2 });
  const c = gbShade(S, { ramps: GBF.R, k: 0.34, amb: 0.62, tf: 0.2 }), X = c.getContext('2d'); for (const x of [5, 10, 17, 22]) { gbPx(X, x, 11, 2, 3, '#020206'); } return c; }
function gbfClap() { const S = gbScene(14, 26), A = (m, sd, o) => S.add(m, 0, 0, 14, 26, sd, o); A(2, gbCap(7, 3, 7, 15, 2, 2.8), { bev: 2 }); A(2, gbCirc(7, 19, 5.6), { zf: (x, y) => 2 + sqrt(max(0, 1 - (hypot(x - 7, y - 19) / 6.4) ** 2)) * 6 }); return gbShade(S, { ramps: GBF.R, k: 0.34, amb: 0.5 }); }
/* the heap of ice and fallen stone he stands in: it hides where the man ends and the gate begins */
function gbfPost() { const w = 300, h = 60, S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o); for (let i = 0; i < 34; i++) { const x = 12 + hash(i, 71) * 276, ed = abs(x - 150) / 150, bw = 9 + hash(i, 72) * 14, bh = 7 + hash(i, 73) * 10, y = 60 - bh - (1 - ed * ed) * (8 + hash(i, 74) * 22); A(hash(i, 75) < 0.55 ? 3 : 1, gbBox(x, y + 2, bw, bh, 3), { bev: 4, zb: i * 0.2 }); }
  A(3, (x, y) => (46 + ((x - 150) / 150) ** 2 * 12 + sin(x * 0.2) * 1.5 - y) * 0.9, { bev: 5, zb: 9 });
  const c = gbShade(S, { ramps: GBF.R, k: 0.26, amb: 0.5, tf: 0.12 }), X = c.getContext('2d'); gbfSnow(X, S, 0.95); return c; }
/* the room: the inner face of the keep wall, the gate he fills, six niches with the watch frozen at attention, the beacon that was never lit */
function gbfScene() { const ex = gbEx(), vy = gbVY() + 12, w = 472 + ex * 2, h = GY + vy, c = mk(w, h), X = c.getContext('2d'), F = GBF.FR, I = GBF.R[3], mx = w / 2, top = vy - 26;
  gbPx(X, 0, 0, w, h, F[1]); for (let y = 0; y < top; y++) for (let x = 0; x < w; x++) if (fbm(x * 0.02, y * 0.06) + y / top * 0.3 > 0.62 + BAYER[(x & 3) + (y & 3) * 4] / 16 * 0.3) gbPx(X, x, y, 1, 1, F[2]);
  for (let y = top, r = 0; y < h; y += 12, r++) for (let x = -(r & 1) * 13 - 6; x < w; x += 26) { const k = hash(floor(x / 26) + 40, r), far = abs(x + 13 - mx) / (w / 2), t = 3 + floor(k * 2.4) - (far > 0.8 ? 1 : 0); gbPx(X, x, y, 25, 11, F[t]); gbPx(X, x, y, 25, 1, F[t + 1]); gbPx(X, x + 24, y, 1, 11, F[t - 1]); gbPx(X, x, y + 10, 25, 1, F[t - 1]); if (k < 0.16) { gbPx(X, x + 6, y + 4, 9, 1, F[1]); gbPx(X, x + 14, y + 5, 4, 1, F[1]); } if (k > 0.86) gbPx(X, x + 3, y + 3, 5, 4, F[t - 1]); }
  for (let x = -8; x < w; x += 34) { gbPx(X, x, top - 18, 20, 18, F[4]); gbPx(X, x, top - 18, 20, 1, '#f6fbff'); gbPx(X, x, top - 17, 20, 1, F[10]); gbPx(X, x + 19, top - 16, 1, 16, F[2]); gbPx(X, x, top - 2, 20, 1, F[3]); } gbPx(X, 0, top, w, 2, F[6]); gbPx(X, 0, top + 2, w, 1, F[2]);
  /* the gate */
  for (let y = top + 8; y < h; y++) for (let x = mx - 100; x < mx + 100; x++) { const u = (x - mx) / 88, v = y < top + 96 ? (top + 96 - y) / 82 : 0, d = hypot(u, v); if (d < 1) gbPx(X, x, y, 1, 1, d > 0.93 ? F[1] : y > h - 40 && BAYER[(x & 3) + (y & 3) * 4] < (y - h + 40) / 5 ? F[2] : '#020206'); else if (d < 1.13) gbPx(X, x, y, 1, 1, (floor(Math.atan2(v, u) * 7 + 50) & 1) || v === 0 && (floor(y / 14) & 1) ? F[6] : F[5]); else if (d < 1.16) gbPx(X, x, y, 1, 1, F[2]); }
  /* niches and the frozen watch */
  GBF.NX = [-248, -190, -132, 132, 190, 248]; for (const nx of GBF.NX) { const x0 = round(mx + nx - 15), y0 = vy + 96; gbPx(X, x0 - 2, y0 - 2, 34, 76, F[6]); gbPx(X, x0 - 2, y0 - 2, 34, 1, F[8]); gbPx(X, x0, y0, 30, 72, '#020206'); gbPx(X, x0 + 2, y0 - 6, 26, 6, F[6]); gbPx(X, x0 + 6, y0 - 9, 18, 3, F[6]); gbPx(X, x0 + 3, y0 - 4, 24, 4, '#020206'); gbPx(X, x0 - 4, y0 + 72, 38, 4, F[7]); gbPx(X, x0 - 4, y0 + 72, 38, 1, '#f6fbff'); gbfIce(X, x0 - 3, x0 + 34, y0 + 76, nx, 7); }
  /* the beacon up on the wall walk, cold */
  { const bx = round(mx + 206), by = top - 18; gbPx(X, bx - 2, by - 30, 4, 30, '#030306'); gbPx(X, bx - 1, by - 30, 1, 30, F[6]); gbPx(X, bx - 12, by - 40, 24, 11, '#030306'); gbPx(X, bx - 10, by - 38, 20, 8, F[3]); for (let k = -9; k < 10; k += 4) gbPx(X, bx + k, by - 38, 2, 8, '#030306'); gbPx(X, bx - 12, by - 41, 24, 1, '#f6fbff'); gbPx(X, bx - 8, by - 44, 15, 3, F[11]); gbPx(X, bx - 5, by - 46, 9, 2, '#f6fbff'); }
  for (let x = 0; x < w; x++) { const hh = round(2 + fbm(x * 0.05, 4) * 6); gbPx(X, x, h - hh, 1, hh, F[10]); gbPx(X, x, h - hh, 1, 1, '#f6fbff'); if (hash(x, 5) < 0.3) gbPx(X, x, h - hh + 2, 1, 1, F[8]); }
  return { c, ex, vy }; }
/* one of the watch in his niche, cased in ice; drawn 26 x 66 */
function gbfSentry() { const S = gbScene(26, 68), A = (m, sd, o) => S.add(m, 0, 0, 26, 68, sd, o); A(3, gbBox(13, 46, 7, 20, 2), { bev: 3 }); A(3, gbEll(13, 30, 10, 7), { bev: 3, zb: 2 }); A(3, gbEll(13, 17, 6, 7), { bev: 3, zb: 3 }); A(3, gbCap(13, 6, 13, 12, 1, 4), { bev: 2, zb: 4 }); A(3, gbBox(22, 34, 1, 32, 0), { bev: 1, zb: 1 }); A(3, gbCap(22, 0, 22, 6, 0.6, 2), { bev: 1, zb: 2 });
  const R = GBF.R.slice(); R[3] = ['#03040a', '#0c1c30', '#122840', '#16304c', '#24486c', '#3a688e', '#5a8cb0', '#84b2d0', '#b0d6ea']; const c = gbShade(S, { ramps: R, k: 0.3, amb: 0.36, tex: 0.5 }), X = c.getContext('2d'); gbPx(X, 10, 17, 6, 1, '#020206'); return c; }

GBDEF.commandant = { name: 'DEN FRUSNE KOMMENDANTEN', sub: 'HAN SOM VAKTAR TYSTNADEN', hp: 800, introT: 3.8, deathT: 3.8, talk: null, plats: [], dust: ['#5c7690', '#d4e4ee', '#121a28'],
  bake: [s => { s.scene = gbfScene(); }, s => { s.torso = gbfTorso(); }, s => { s.head = gbfHead(0); s.headO = gbfHead(1); }, s => { s.shield = gbfShield(); }, s => { s.hal = gbfHal(); s.halU = gbfTurn(s.hal); s.gaunt = gbfGaunt(); s.cout = gbfCout(); }, s => { s.braz = gbfBraz(); s.clap = gbfClap(); s.sentry = gbfSentry(); s.p32 = gflPal(GBF.PAL); }, s => { s.post = gbfPost(); s.boot = gbfBoot(); }],
  init() { gbPart('seal', 16, 40, 1); gbPart('hand', 18, 30, 0.5); gbPart('brL', 12, 28, 0.001); gbPart('brR', 12, 28, 0.001);
    GB.c = { atk: null, gap: 1.4, deck: [], di: 0, trans: null, stag: 0, stagT: 0, need: GB.S.max * 0.2, bow: 0, bowT: 0, bdir: 1, wake: 0, ice: 1, thawT: 0, cold: [0, 0], br: [{ x: -GBF.BX, lit: 1, gone: 0 }, { x: GBF.BX, lit: 1, gone: 0 }],
      sh: { x: -112, y: GY - 62, tx: -112, ty: GY - 62, pl: 0, gone: 0 }, hal: { m: 'up', x: 180, y: 0, rest: 0 }, spk: [], rime: [], nb: [], nn: 0, step: 0, sway: 0, sink: 0, dt: 0, vis: 0, sent: 0, clap: null, eye: 0, pant: 0, seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.atk = null; C.trans = null; C.stagT = 0; C.spk = []; C.thawT = 0; C.hal.rest = 0; C.sh.pl = 0; },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n === 'brL' || n === 'brR') { const b = C.br[n === 'brL' ? 0 : 1]; if (!b.lit && !b.gone) { b.lit = 1; try { sfx.holy(); } catch (x) { } sparks(e.px, GY - 30, 14, '#ffb04a'); for (let i = 0; i < 10; i++) part(e.px + rnd(-6, 6), GY - 30, rnd(-30, 30), -rnd(40, 140), rnd(0.4, 0.9), i & 1 ? '#ff7a3a' : '#ffe6ae', { add: 1 }); } return; }
    C.stag += dealt; if (n === 'seal') { sparks(e.px, e.py - 30, heavy ? 12 : 6, '#ff9a8a'); tone(heavy ? 300 : 420, 180, 0.25, 0.12, 'triangle'); for (let i = 0; i < (heavy ? 6 : 3); i++) part(e.px + rnd(-8, 8), e.py - rnd(20, 40), dir * rnd(20, 90), -rnd(20, 120), rnd(0.4, 0.8), i & 1 ? '#b3202a' : '#d8f0fa', { g: 500, s: 1 + (i & 1) }); }
    else { sparks(e.px, e.py - 14, heavy ? 10 : 5, '#b8ccdc'); try { sfx.clang(); } catch (x) { } } C.sway += dir * (heavy ? 3 : 1.5); },
  sync() { try { const S = GB.S; $('boss').textContent = gbfName() + (S.phase > 1 ? ' · ' + gbfLine(S.phase) : ''); } catch (e) { } },
  intro(t, dt) { const C = GB.c; C.wake = gbSm((t - 2.2) / 0.8); C.eye = C.wake; if (t < 2.2 && random() < dt * 30) part(GB.zx + rnd(-90, 90), rnd(40, 170), rnd(-10, 10), rnd(10, 70), rnd(0.6, 1.3), random() < 0.5 ? '#d8f0fa' : '#84b2d0', { g: 300, s: 1 + floor(random() * 2) }); if (t < 2.2) shake = max(shake, 2);
    if (t > 2.2 && !C.i1) { C.i1 = 1; try { sfx.roar(); sfx.boom(); } catch (x) { } shake = max(shake, 9); C.sway = 4; banner(gbfName(), (T.boss && T.boss.sub) || GB.def.sub); for (let i = 0; i < 40; i++) part(GB.zx + rnd(-110, 110), rnd(20, 190), rnd(-70, 70), rnd(-20, 120), rnd(0.6, 1.4), i % 3 ? '#d8f0fa' : '#5a8cb0', { g: 520, s: 1 + floor(random() * 2) }); } gbfMove(dt); },
  upd(dt) { gbfUpd(dt); }, hush(u, dt) { gbfDeath(u > 0 ? 0.5 + u * 2.09 : 0.25, dt); }, death(t, dt) { gbfDeath(2.6 + t, dt); }, back(cx) { gbfBack(cx); }, front(cx) { gbfFront(cx); } };
GBDEF.fortress = GBDEF.commandant;
const gbfName = () => { try { return (T.boss && T.boss.name) || GB.def.name; } catch (e) { return GB.def.name; } };
const gbfLine = n => n === 2 ? 'VAKTEN, TILL MIG' : 'POSTEN HÅLLS';
/* where things are (world x, game y) */
function gbfBody(C) { const b = gbSm(C.bow), s = round(C.sway); return { tx: GB.zx + s + round(b * 8) * C.bdir, ty: 78 + round(b * 20) + round(C.sink), hx: GB.zx + s + round(b * 22) * C.bdir, hy: -22 + round(b * 56) + round(C.sink * 1.2) + (C.wake > 0.9 && !C.still ? round(sin(GB.rt * 1.3) * 1.2) : 0) }; }
function gbfSeal(C) { const B = gbfBody(C); return [B.tx, B.ty + GBF.SY - 78]; }
function gbfGrip(C) { const H = C.hal; return H.m === 'up' ? [GB.zx + H.x, 122 + round(C.sink * 0.6)] : [GB.zx + clamp(H.x + 70, 24, 186), H.y]; }
function gbfMove(dt) { const C = GB.c, S = GB.S, zx = GB.zx, ph = S.phase - 1, lv = alive(), fight = GB.stage === 'fight'; if (!C.sh.gone && !C.still && random() < dt * 2.2) part(zx + C.sh.x + rnd(-14, 44), C.sh.y - 70 + rnd(0, 34), rnd(-5, 5), rnd(8, 30), rnd(0.6, 1.2), random() < 0.5 ? '#d8f0fa' : '#84b2d0', { g: 160, s: 1 });
  C.bow += (C.bowT - C.bow) * min(1, dt * (C.bowT > C.bow ? 9 : 3)); C.sway += (0 - C.sway) * min(1, dt * 5); if (C.pant > 0) C.pant -= dt;
  /* the fires, the ice on the seal, the cold on the heroes */
  let lit = 0; for (const b of C.br) if (b.lit && !b.gone) lit++;
  if (fight && !C.trans) { if (C.thawT > 0) { C.thawT -= dt; if (C.thawT <= 0) { C.ice = 1; const p = gbfSeal(C); for (let i = 0; i < 8; i++) part(p[0] + rnd(-9, 9), p[1] + rnd(-9, 9), rnd(-30, 30), rnd(-30, 30), 0.4, '#d8f0fa', { s: 1 }); tone(1400, 900, 0.2, 0.06, 'triangle'); } } else if (lit) { C.ice -= dt * lit * [0.1, 0.1, 0.17][ph]; if (C.ice <= 0) { C.ice = 0; C.thawT = 6; tone(500, 800, 0.3, 0.1, 'sine'); } } else C.ice = min(1, C.ice + dt * 0.1);
    heroes.forEach((h, i) => { if (h.st === 'dead') { C.cold[i] = 0; return; } const warm = C.br.some(b => b.lit && !b.gone && abs(h.x - zx - b.x) < 72); C.cold[i] = clamp((C.cold[i] || 0) + (warm ? -dt / 2.2 : dt / [16, 12, 10][ph]), 0, 1); if (C.cold[i] >= 1 && isFinite(h.vx)) h.x -= h.vx * dt * 0.25; }); }
  /* the planted portcullis is a wall; in the last third his boot holds the west end */
  const sh = C.sh; if (sh.pl > 0) { sh.pl -= dt; for (const h of lv) { const d = h.x - zx - sh.x; if (abs(d) < 30) { h.x = zx + sh.x + (d < 0 ? -30 : 30); } } if (sh.pl <= 0) { sh.tx = -112; sh.ty = GY - 62; dust(zx + sh.x, 6); } }
  if (!sh.gone && !(sh.pl > 0) && !(C.atk && C.atk.type === 'gate' && C.atk.st === 'drop')) { sh.x += (sh.tx - sh.x) * min(1, dt * 6); sh.y += (sh.ty - sh.y) * min(1, dt * 6); }
  if (C.step) for (const h of lv) if (h.x < zx - GBF.WALL + 8) h.x = zx - GBF.WALL + 8;
  for (const k of C.spk) k.t += dt; C.spk = C.spk.filter(k => k.t < 0.9); for (const r of C.rime) r.t += dt; C.rime = C.rime.filter(r => r.t < 5);
  const H = C.hal; if (H.rest > 0) { H.rest -= dt; if (H.rest <= 0) { H.m = 'up'; H.x = 180; } }
  /* weak points */
  const P = GB.pn, sp = gbfSeal(C), gr = gbfGrip(C); P.seal.px = sp[0]; P.seal.py = min(GY, sp[1] + 34 + round(gbSm(C.bow) * 10)); P.seal.open = fight && !C.trans && (C.thawT > 0 || C.stagT > 0); P.seal.mult = C.stagT > 0 ? 1.7 : 1;
  P.hand.px = gr[0]; P.hand.py = min(GY, gr[1] + 14); P.hand.open = fight && H.rest > 0 && H.m === 'lane';
  C.br.forEach((b, i) => { const p = P[i ? 'brR' : 'brL']; p.px = zx + b.x; p.py = GY; p.open = fight && !b.lit && !b.gone; });
  S.x = sp[0]; S.y = min(GY, sp[1] + 20); S.px = S.x; S.py = S.y;
  const L = [[zx, 40, 80, 0.7], [sp[0], sp[1], 40, C.thawT > 0 ? 1 : 0.5]]; for (const b of C.br) if (b.lit && !b.gone) L.push([zx + b.x, GY - 26, 84, 1]); gbLights(L); }
function gbfPick(C, ph) { if (C.di >= C.deck.length) { C.deck = GBF.DECK[ph].slice(); C.di = 0; if (gbR() < 0.5) { const t = C.deck[0]; C.deck[0] = C.deck[1]; C.deck[1] = t; } } let n = C.deck[C.di++]; const lv = alive(), zx = GB.zx;
  if (n === 'gate' && (C.sh.gone || C.sh.pl > 0)) n = 'halt'; if (n === 'horn' && ens.filter(e => !e.giant && !e.dead).length >= 2) n = 'halt'; if (n === 'halt' && C.hal.rest > 0) n = 'kylan';
  if (n === 'halt') { C.atk = { type: 'halt', st: 'tele', t: 0, T: 0.9, hi: gbR() < 0.5, end: ph > 0 ? -236 : -94, n: ph > 0 ? 2 : 1, hit: [] }; C.hal.m = 'lane'; C.hal.x = 150; C.hal.y = GY - (C.atk.hi ? GBF.HI : GBF.LO); tone(140, 90, 0.4, 0.2, 'sawtooth'); }
  else if (n === 'gate') { C.tg = (C.tg || 0) + 1; const h = lv[C.tg % lv.length]; let x = clamp(h.x - zx, -200, 200); if (abs(x) < 52) x = x < 0 ? -52 : 52; C.atk = { type: 'gate', st: 'tele', t: 0, T: 1.0, x }; C.sh.tx = x; C.sh.ty = GY - 124; tone(80, 60, 0.6, 0.25, 'sawtooth'); }
  else if (n === 'kylan') { const dir = ph > 0 && gbR() < 0.5 ? -1 : 1; C.atk = { type: 'kylan', st: 'tele', t: 0, T: 1.2, dir, x: -dir * 236, v: 295 }; tone(900, 300, 1.2, 0.08, 'sine'); }
  else if (n === 'horn') { C.atk = { type: 'horn', st: 'tele', t: 0, T: 0.8 }; tone(196, 196, 0.7, 0.25, 'sawtooth'); tone(294, 294, 0.7, 0.14, 'sawtooth'); }
  else { C.atk = { type: 'gust', st: 'tele', t: 0, T: 0.7 }; noise(0.7, 600, 0.3); } }
function gbfUpd(dt) { const C = GB.c, S = GB.S, ph = S.phase - 1, lv = alive(), zx = GB.zx; C.wake = 1; C.eye = 1;
  if (!C.trans && ((S.phase === 1 && S.hp <= S.max * 0.66) || (S.phase === 2 && S.hp <= S.max * 0.33))) { C.trans = { t: 0, to: S.phase + 1, did: 0 }; C.atk = null; C.stagT = 0; C.stag = 0; C.bowT = 0.45; C.spk = []; C.hal.m = 'up'; C.hal.x = 180; C.hal.rest = 0; shots = shots.filter(s => s.mine); try { sfx.roar(); } catch (x) { } shake = max(shake, 9); slow = max(slow, 0.5); }
  if (C.trans) { const tr = C.trans; tr.t += dt; for (const x of lv) x.inv = max(x.inv, 0.15); if (tr.t > 0.9) C.bowT = 0;
    if (tr.t > 0.9 && !tr.did) { tr.did = 1; S.phase = tr.to; try { sfx.thunder(); sfx.boom(); } catch (x) { } flash = max(flash, 0.18); shake = max(shake, 12); banner('', gbfLine(tr.to)); GB.def.sync();
      for (const x of heroes) if (x.st === 'dead' && lv.length) { x.x = lv[0].x; x.y = GY; x.vx = x.vy = 0; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2.5; star(x.x, GY - 20, 60); }
      if (tr.to === 2) { const sh = C.sh; sh.gone = 1; sh.pl = 0; for (let i = 0; i < 46; i++) part(zx + sh.x + rnd(-26, 26), sh.y - rnd(0, 120), rnd(-140, 140), -rnd(0, 200), rnd(0.6, 1.3), i % 3 ? GBF.R[4][3 + (i & 3)] : '#d8f0fa', { g: 640, s: 1 + (i & 1) * 2 }); try { sfx.clang(); rubble(zx + sh.x, GY - 2, GY - 14, 14, 0); } catch (x) { } gbfCall(C); }
      else { C.step = 1; C.br[0].gone = 1; C.br[0].lit = 0; gbtHit(zx - GBF.WALL - 30, GY, 60, GBF.PI); dust(zx - GBF.WALL, 16); for (const x of lv) if (x.x < zx - GBF.WALL + 20) { x.x = zx - GBF.WALL + 20; x.inv = max(x.inv, 0.6); } try { rubble(zx - GBF.WALL - 20, GY - 2, GY - 14, 16, 0); } catch (x) { } } }
    if (tr.t > 2.4) { C.trans = null; C.gap = 0.8; C.deck = []; C.di = 0; } gbfMove(dt); return; }
  if (C.stagT > 0) { C.stagT -= dt; C.bowT = C.stagT > 0.6 ? 1 : 0; if (C.stagT <= 0) { C.gap = 0.6; try { sfx.roar(); } catch (x) { } } }
  else if (C.stag >= C.need) { C.stag = 0; C.need *= 1.3; C.stagT = 4; C.atk = null; C.spk = []; C.bowT = 1; const nh = lv.length ? near({ x: zx }) : null; C.bdir = nh && nh.x < zx ? -1 : 1; if (C.hal.m === 'lane' && !(C.hal.rest > 0)) { C.hal.m = 'up'; C.hal.x = 180; } if (!C.sh.gone && !(C.sh.pl > 0)) { C.sh.tx = -112; C.sh.ty = GY - 62; }
    try { sfx.roar(); sfx.clang(); } catch (x) { } shake = max(shake, 12); slow = max(slow, 0.3); flash = max(flash, 0.12); try { if (typeof camPunch === 'function') camPunch(zx, GY - 70, 1); } catch (x) { } const p = gbfSeal(C);  for (let i = 0; i < 24; i++) part(zx + rnd(-90, 90), rnd(30, 150), rnd(-60, 60), rnd(0, 140), rnd(0.6, 1.2), i & 1 ? '#d8f0fa' : '#5a8cb0', { g: 560, s: 1 + (i & 1) }); }
  else { if (!C.atk) { C.gap -= dt; if (C.gap <= 0 && lv.length) gbfPick(C, ph); } if (C.atk) gbfAtk(dt, C, ph, lv); }
  gbfMove(dt); }
function gbfCall(C) { if (ens.filter(e => !e.giant && !e.dead).length >= 2) return; const i = [2, 3, 1, 4, 0, 5][C.nn++ % 6]; if (C.nb.indexOf(i) < 0) C.nb.push(i); const x = GB.zx + clamp(GBF.NX[i], -210, 210); try { spawn('lancer', x); } catch (e) { gbErr(e); } for (let k = 0; k < 16; k++) part(GB.zx + GBF.NX[i] + rnd(-12, 12), rnd(100, 170), rnd(-70, 70), rnd(-60, 80), rnd(0.5, 1), k & 1 ? '#d8f0fa' : '#5a8cb0', { g: 560, s: 1 + (k & 1) }); noise(0.3, 900, 0.4); }
function gbfAtk(dt, C, ph, lv) { const a = C.atk, zx = GB.zx, H = C.hal; a.t += dt;
  if (a.type === 'halt') { const ly = GY - (a.hi ? GBF.HI : GBF.LO);
    if (a.st === 'tele') { const u = a.t / a.T; H.m = 'lane'; H.y = ly; H.x += (104 + 30 * gbSm(u * 1.4) - H.x) * min(1, dt * 10); if (a.t >= a.T) { a.st = 'go'; a.t = 0; a.x0 = H.x; noise(0.3, 1200, 0.5); shake = max(shake, 5); } }
    else if (a.st === 'go') { const u = min(1, a.t / 0.15); H.x = a.x0 + (a.end - a.x0) * u; for (const x of lv) { const i = heroes.indexOf(x), rel = x.x - zx; if (a.hit.indexOf(i) < 0 && rel > H.x - 8 && (a.hi ? x.y < GY - 14 : x.y > GY - 20)) { if (gbHurt(x, 18, -1, a.hi ? 'haltHi' : 'haltLo')) a.hit.push(i); } }
      if (u >= 1) { a.st = 'stay'; a.t = 0; C.sway = -3; if (!a.hi) { dust(zx + a.end + 20, 5); for (let x = a.end; x < 230; x += 24) if (random() < 0.6) part(zx + x, GY - 3, rnd(-20, 20), -rnd(30, 90), rnd(0.4, 0.8), '#d8f0fa', { g: 400, s: 1 }); } gbtHit(zx + a.end + 14, a.hi ? GY - GBF.HI + 6 : GY, 14, GBF.PI); } }
    else if (a.st === 'stay') { if (a.t > 0.6) { if (--a.n > 0) { a.st = 'back'; a.t = 0; } else { H.rest = GBF.REST[ph]; C.atk = null; C.gap = GBF.GAP[ph] + GBF.REST[ph] * 0.5; } } }
    else { H.x += (134 - H.x) * min(1, dt * 9); if (a.t > 0.4) { a.st = 'tele'; a.t = 0; a.T = 0.75; a.hi = !a.hi; a.hit = []; tone(140, 90, 0.4, 0.2, 'sawtooth'); } } }
  else if (a.type === 'gate') { const sh = C.sh; if (a.st === 'tele') { if (a.t >= a.T) { a.st = 'drop'; a.t = 0; a.y0 = sh.y; sh.x = a.x; } }
    else { const u = min(1, a.t / 0.12); sh.y = a.y0 + (GY - a.y0) * u * u; if (u >= 1) { const wx = zx + a.x; sh.y = GY; sh.pl = 4; shake = max(shake, 11); kickY += 4; try { sfx.boom(); sfx.clang(); } catch (x) { } dust(wx, 14); gbtHit(wx, GY, 24, GBF.PI); try { if (typeof wQuake === 'function') wQuake(wx, 1); } catch (x) { }
        for (const x of lv) { const d = abs(x.x - wx); if (d < 24 && x.y > GY - 120) gbHurt(x, 22, sign(x.x - wx) || 1, 'gate'); else if (d < 114 && x.y > GY - 10) gbHurt(x, 12, sign(x.x - wx) || 1, 'spike'); }
        for (const s of [-1, 1]) for (let d = 34; d < 116; d += 12) C.spk.push({ x: a.x + s * d, t: -(d - 34) / 600, h: 12 + round(hash(d, s + 3) * 12) }); C.atk = null; C.gap = GBF.GAP[ph]; } } }
  else if (a.type === 'kylan') { const hp = gbfBody(C); if (a.st === 'tele') { if (random() < dt * 70) { const sx = zx + rnd(-230, 230), sy = rnd(20, GY - 6), lf = rnd(0.35, 0.6); part(sx, sy, (hp.hx - sx) / lf, (hp.hy + 62 - sy) / lf, lf, random() < 0.5 ? '#d8f0fa' : '#84b2d0', { s: 1 }); } if (a.t >= a.T) { a.st = 'go'; a.t = 0; noise(1.6, 1800, 0.35); } }
    else { a.x += a.dir * a.v * dt; const wx = zx + a.x; C.sway = a.x * 0.012; if (random() < dt * 90) part(wx + rnd(-16, 16), GY - rnd(0, 60), a.dir * rnd(20, 90), rnd(-20, 30), rnd(0.3, 0.7), random() < 0.5 ? '#ffffff' : '#b0d6ea', { s: 1 + floor(random() * 2) }); const lr = C.rime[C.rime.length - 1], rx = round(a.x / 8) * 8; if (!lr || lr.x !== rx) C.rime.push({ x: rx, t: 0 });
      const sh = C.sh; for (const x of lv) { const rel = x.x - zx; if (abs(rel - a.x) > 22 || x.y < GY - 70) continue; if (C.br.some(b => b.lit && !b.gone && abs(rel - b.x) < 28)) continue; if (sh.pl > 0 && (rel - sh.x) * a.dir > 0 && (rel - sh.x) * a.dir < 56) continue; if (gbHurt(x, 14, a.dir, 'kylan')) { const i = heroes.indexOf(x); C.cold[i] = min(1, (C.cold[i] || 0) + 0.4); } }
      for (const b of C.br) if (b.lit && !b.gone && (a.x - b.x) * a.dir > 8 && (a.x - b.x) * a.dir < 40) { b.lit = 0; for (let i = 0; i < 8; i++) part(zx + b.x + rnd(-5, 5), GY - 30, a.dir * rnd(10, 60), -rnd(10, 60), rnd(0.6, 1.2), '#5a6068', { s: 2, a: 0.6, g: -10 }); noise(0.2, 2000, 0.2); }
      if (a.x * a.dir >= 240) { C.atk = null; C.gap = GBF.GAP[ph] + 0.5; C.pant = 1.6; } } }
  else if (a.type === 'horn') { if (a.t >= a.T) { gbfCall(C); C.atk = null; C.gap = GBF.GAP[ph]; } }
  else if (a.type === 'gust') { if (a.st === 'tele') { if (a.t >= a.T) { a.st = 'go'; a.t = 0; noise(1.4, 900, 0.4); } } else { for (const x of lv) { if (!C.br.some(b => b.lit && !b.gone && abs(x.x - zx - b.x) < 28)) x.x -= 78 * dt; if (x.x < zx - GBF.WALL + 14 && x.y > GY - 30) gbHurt(x, 8, 1, 'boot'); } if (random() < dt * 60) part(zx + 240, rnd(GY - 90, GY - 4), -rnd(300, 460), rnd(-10, 10), 0.6, random() < 0.5 ? '#ffffff' : '#b0d6ea', { s: 1 }); if (a.t > 1.4) { C.atk = null; C.gap = GBF.GAP[ph]; } } } }
/* three beats: the blow, a held silence in which he sets the halberd upright, then he sits back into the gate and comes apart */
function gbfDeath(t, dt) { const C = GB.c, zx = GB.zx; C.dt = t; C.still = t > 0.5 && t < 2.6 ? 1 : 0; C.thawT = 0; C.hal.m = 'up'; C.hal.x = 180; C.hal.rest = 0; C.eye = max(0, 1 - max(0, t - 0.5) / 1.6); C.bowT = t < 0.5 ? 0.5 : t < 2.6 ? 0.18 : 0;
  if (t < 0.5 && random() < dt * 60) { const p = gbfSeal(C); part(p[0] + rnd(-10, 10), p[1] + rnd(-10, 10), rnd(-120, 120), -rnd(0, 160), rnd(0.4, 0.9), random() < 0.5 ? '#b3202a' : '#d8f0fa', { g: 500, s: 1 + floor(random() * 2) }); }
  if (t >= 0.5 && t < 2.6) { shake = 0; }
  if (t > 2.6) { C.sink = 44 * gbSm((t - 2.6) / 2.2); if (!C.d0) { C.d0 = 1; try { sfx.boom(); } catch (x) { } shake = max(shake, 8); try { if (typeof wQuake === 'function') wQuake(zx, 0.6); } catch (x) { } } if (t < 4.8 && random() < dt * 40) part(zx + rnd(-110, 110), rnd(60, 200), rnd(-30, 30), rnd(10, 90), rnd(0.6, 1.2), random() < 0.5 ? '#d8f0fa' : '#5a8cb0', { g: 520, s: 1 + floor(random() * 2) }); }
  if (t > 3.2 && !C.vis) { C.vis = 1; try { sfx.clang(); } catch (x) { } }
  if (t > 3.7 && !C.sent) { C.sent = 1; noise(0.5, 500, 0.5); for (const nx of GBF.NX) for (let i = 0; i < 8; i++) part(zx + nx + rnd(-10, 10), rnd(110, 175), rnd(-30, 30), rnd(0, 80), rnd(0.5, 1), i & 1 ? '#84b2d0' : '#d8f0fa', { g: 560, s: 1 + (i & 1) }); }
  if (t > 4.2 && !C.clap) C.clap = { x: 26, y: gbfBody(C).ty + 40, vy: 0, on: 0 };
  if (C.clap && !C.clap.on) { const k = C.clap; k.vy += 700 * dt; k.y += k.vy * dt; if (k.y >= GY - 12) { k.y = GY - 12; k.on = 1; dust(zx + k.x, 10); tone(70, 50, 0.35, 0.3, 'sine'); noise(0.2, 200, 0.5); shake = max(shake, 5); } }
  gbfMove(dt); }

/* ---------- drawing ---------- */
const gbfLame = (al, s, r, len, t) => { const q = al % 10; return q < 1.1 ? gfQ(1, 0) : q < 2.2 && t > 1 ? gfQ(1, 4) : (abs(s) < 1 && t === 2 ? gfQ(1, 3) : -1); };
function gbfHalDraw(C, cx, sp) { const H = C.hal, zx = GB.zx; if (H.m === 'up') { const X = round(zx + H.x - cx), y0 = 40 + round(C.sink * 0.6); gflLimb('fS', X, y0, X, GY, 3, 3, 6, { sq: 1 }, sp.p32); g.drawImage(sp.halU, X - 23, y0 - 54); }
  else { const X = round(zx + H.x - cx), Y = round(H.y); gflLimb('fS', X + 40, Y, min(X + 318, round(GB.zx - cx) + 318), Y, 3, 3, 6, { sq: 1 }, sp.p32); g.drawImage(sp.hal, X - 3, Y - 23); } }
function gbfShieldDraw(C, cx, sp) { const sh = C.sh; if (sh.gone) return; g.drawImage(sp.shield, round(GB.zx + sh.x - cx) - 35, round(sh.y) - 125); }
function gbfBrazDraw(C, cx, sp) { const t = GB.rt; for (const b of C.br) { if (b.gone) continue; const X = round(GB.zx + b.x - cx); g.drawImage(sp.braz, X - 14, GY - 34); if (b.lit) { flame(X, GY - 27, 6, '#c8280e', '#ff7a3a', '#ffe6ae'); gbFlame(X - 6, GY - 27, 5, 1.3); gbFlame(X + 6, GY - 27, 4, 2.9); } else { const f = floor(t * 6); g.fillStyle = '#30354a'; for (let i = 0; i < 4; i++) g.fillRect(X - 2 + ((f + i * 3) % 5), GY - 34 - i * 5 - (f % 5), 2, 2); g.fillStyle = '#1e2132'; g.fillRect(X - 8, GY - 29, 16, 2); } } }
function gbfSealDraw(C, X, Y) { const I = GBF.R[3], open = C.thawT > 0 || C.stagT > 0 || GB.stage === 'death', f = floor(GB.rt * 8);
  g.fillStyle = '#1c120a'; g.fillRect(X - 10, Y - 12, 20, 24); g.fillStyle = '#b8ae9c'; g.fillRect(X - 9, Y - 11, 18, 22); g.fillStyle = '#dcd4bc'; g.fillRect(X - 9, Y - 11, 16, 2); g.fillStyle = '#6a6068'; for (let y = -7; y < -1; y += 2) g.fillRect(X - 6, Y + y, 12 - (y & 2) * 2, 1);
  g.fillStyle = '#34060a'; g.fillRect(X - 5, Y + 1, 10, 9); g.fillRect(X - 4, Y, 8, 11); g.fillRect(X - 3, Y + 10, 2, 5); g.fillRect(X + 1, Y + 10, 2, 4); g.fillStyle = '#b3202a'; g.fillRect(X - 4, Y + 2, 8, 7); g.fillRect(X - 3, Y + 1, 6, 9); g.fillRect(X - 2, Y + 10, 1, 4); g.fillRect(X + 2, Y + 10, 1, 3); g.fillStyle = '#e06a54'; g.fillRect(X - 3, Y + 2, 2, 2); g.fillStyle = '#7a1018'; g.fillRect(X - 1, Y + 4, 3, 1); g.fillRect(X, Y + 3, 1, 3);
  if (open) { if (GB.stage !== 'death') { g.fillStyle = I[6]; g.fillRect(X - 11 + (f % 3) * 9, Y + 13 + ((f * 3) % 7), 1, 2); g.fillStyle = (f & 1) ? '#ffe6ae' : '#ff9a8a'; for (const [dx, dy] of [[-13, -14], [12, -14], [-13, 13], [12, 13]]) g.fillRect(X + dx, Y + dy, 2, 2); } return; }
  /* clear ice over it, thinning from the top as the fires work */
  const top = round(-14 + (1 - C.ice) * 16); g.fillStyle = I[0]; g.fillRect(X - 13, Y + top - 1, 26, 15 - top + 1); for (let y = top; y < 14; y++) for (let x = -12; x < 12; x++) { const k = (x + y * 2 + 40) % 11, red = abs(x) < 4 && y > 1 && y < 10; g.fillStyle = k < 1 ? I[8] : k < 4 ? I[6] : red ? '#5a4a6a' : (x + y) % 11 < 5 ? I[5] : I[4]; g.fillRect(X + x, Y + y, 1, 1); } g.fillStyle = I[7]; g.fillRect(X - 12, Y + top, 1, 14 - top); g.fillStyle = I[3]; g.fillRect(X + 11, Y + top, 1, 14 - top); g.fillRect(X - 12, Y + 13, 24, 1); g.fillStyle = I[8]; g.fillRect(X - 12, Y + top, 24, 1); g.fillRect(X - 10, Y + top + 2, 3, 1); if (C.ice < 1 && (f & 1)) { g.fillStyle = I[7]; g.fillRect(X - 6 + (f % 4) * 4, Y + 14, 1, 2 + (f % 3)); } }
function gbfBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, sc = sp.scene; if (!sc) return; const X0 = round(zx - 236 - cx), t = GB.rt; g.drawImage(sc.c, X0 - sc.ex, -sc.vy); if (!C) return;
  /* the watch in the niches: whole, called out, or fallen */
  GBF.NX.forEach((nx, i) => { const X = round(zx + nx - cx) - 13, Y = 100; if (C.nb.indexOf(i) >= 0) { g.fillStyle = GBF.R[3][3]; g.fillRect(X + 2, Y + 60, 8, 6); g.fillRect(X + 14, Y + 62, 6, 4); g.fillStyle = GBF.R[3][6]; g.fillRect(X + 2, Y + 60, 8, 1); g.fillRect(X + 14, Y + 62, 6, 1); } else if (C.sent) { g.save(); g.beginPath(); g.rect(X - 2, Y - 4, 30, 72); g.clip(); g.drawImage(sp.sentry, X, Y + 40); g.restore(); } else g.drawImage(sp.sentry, X, Y); });
  const B = gbfBody(C), S = GB.S, ph = S.phase - 1, tx = round(B.tx - cx), ty = B.ty, hx = round(B.hx - cx), hy = B.hy, dead = GB.stage === 'death', hot = GB.hitT > 0 && S.flash > 0;
  g.save(); g.beginPath(); g.rect(X0 - 100, -gbVY() - 12, 672, GY + gbVY() + 12); g.clip();
  g.drawImage(sp.torso, tx - 125, ty); if (hot) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4; g.drawImage(sp.torso, tx - 125, ty); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  { const sl = gbfSeal(C); gbfSealDraw(C, round(sl[0] - cx), sl[1]); }
  /* the clapper on its chain */
  if (!C.clap) { const sw = sin(t * 1.4) * 2 + C.sway * 2, kx = tx + 26 + round(sw), ky = ty + 44; gbChainLive(tx + 14, ty + 20, kx, ky, 2, false, 0); gbChainLive(tx + 34, ty + 22, kx, ky, 1, false, 0); g.drawImage(sp.clap, kx - 7, ky - 2); }
  /* arms */
  if (!C.sh.gone) { if (!(C.sh.pl > 0)) gbfShieldDraw(C, cx, sp); gbfArm('L', tx - 86, ty + 30, round(zx + C.sh.x - cx) + 4, round(C.sh.y) - 84, -1, sp); }
  else gbfStump(tx - 86, ty + 30, sp);
  if (C.hal.m === 'up') gbfHalDraw(C, cx, sp); { const gr = gbfGrip(C); gbfArm('R', tx + 86, ty + 30, round(gr[0] - cx), gr[1], 1, sp); }
  /* head */
  const open = C.vis, hd = open ? sp.headO : sp.head; g.drawImage(hd, hx - 52, hy); if (hot) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4; g.drawImage(hd, hx - 52, hy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (open) { const u = min(1, (C.dt - 3.2) / 0.5), vy = hy + 54 + round(u * u * (GY - 22 - hy - 54)); g.fillStyle = GBF.R[0][0]; g.fillRect(hx - 25, vy - 1, 50, 17); g.fillStyle = GBF.R[0][5]; g.fillRect(hx - 24, vy, 48, 15); g.fillStyle = GBF.R[0][7]; g.fillRect(hx - 24, vy, 48, 2); g.fillStyle = GBF.R[0][3]; g.fillRect(hx - 24, vy + 12, 48, 3); g.fillStyle = '#020206'; g.fillRect(hx - 20, vy + 5, 40, 3); }
  else if (C.eye > 0.05) { const a = C.atk, ky = a && a.type === 'kylan' ? (a.st === 'tele' ? a.t / a.T : 1) : 0, st = C.stagT > 0, c = st ? GBF.R[3][3] : ky > 0.5 || (a && a.st === 'tele') ? '#ffffff' : C.eye < 0.6 ? GBF.R[3][4] : '#9fe8ff'; g.fillStyle = GBF.R[3][1]; g.fillRect(hx - 25, hy + 59, 50, 4); g.fillStyle = c; const nh = alive().length ? near({ x: B.hx }) : null, lk = nh ? clamp(round((nh.x - B.hx) / 60), -3, 3) : 0; for (const s of [-1, 1]) g.fillRect(hx + s * 12 - 5 + lk, hy + 60, st ? 5 : 10, 2); if (ky > 0) { g.fillStyle = '#d8f0fa'; g.fillRect(hx - round(4 + ky * 18), hy + 59, round(8 + ky * 36), 1); g.fillRect(hx - round(ky * 12), hy + 62, round(ky * 24), 1); }
    /* the gust is his own breath: he draws the air of the hall in through the breaths of the helm (the tell), then lets it out along the floor */
    if (a && a.type === 'gust' && !dead) { const I = GBF.R[3], bx = hx, by = hy + 74;
      if (a.st === 'tele') { const u = a.t / a.T; for (let i = 0; i < 24; i++) { const ph2 = (u * 2.2 + hash(i, 61)) % 1, an = i * 0.262 + 0.3, r = round((1 - ph2) * (30 + hash(i, 62) * 34)) + 5, px = bx + round(cos(an) * r * 1.5), py = by + round(sin(an) * r * 0.8), s2 = ph2 < 0.5 ? 3 : 2; g.fillStyle = I[0]; g.fillRect(px - 1, py - 1, s2 + 2, s2 + 2); g.fillStyle = ph2 > 0.7 ? I[8] : I[6]; g.fillRect(px, py, s2, s2); }
        g.fillStyle = (floor(t * 12) & 1) ? '#ffffff' : I[6]; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) g.fillRect(hx + s * 15 - 6 + k * 5, hy + 70, 3, 2 + round(u * 4)); }
      else { for (let i = 0; i < 30; i++) { const ph2 = (a.t * 1.7 + hash(i, 63)) % 1, px = bx + 24 - round(ph2 * (170 + hash(i, 64) * 90)), py = by + round((hash(i, 65) - 0.4) * 18 + ph2 * ph2 * (70 + hash(i, 66) * 50)), w = 8 + round(hash(i, 67) * 12), th = ph2 < 0.35 ? 2 : 1; g.fillStyle = I[0]; g.fillRect(px - 1, py - 1, w + 2, th + 2); g.fillStyle = ph2 < 0.3 ? I[8] : ph2 < 0.7 ? I[6] : I[4]; g.fillRect(px, py, w, th); g.fillStyle = I[8]; g.fillRect(px, py, 2, th); } } }
    /* his breath falls instead of rising */
    if (!C.still && !dead) { const q = (t * 0.5) % 1, n = C.pant > 0 ? 5 : 3; g.fillStyle = '#b0d6ea'; for (let i = 0; i < n; i++) { const u = (q + i / n) % 1; g.fillRect(hx - 6 + round(sin(i * 2.1 + t) * 6), hy + 84 + round(u * 34), u < 0.5 ? 2 : 1, u < 0.5 ? 2 : 1); } } }
  g.drawImage(sp.post, round(zx - cx) - 150 + round(C.step ? -8 : 0), GY - 52); g.restore();
  if (C.clap) { const k = C.clap, X = round(zx + k.x - cx); if (k.on) { g.drawImage(sp.clap, X - 7, round(k.y) - 12); g.fillStyle = '#f6fbff'; g.fillRect(X - 9, GY - 2, 18, 2); g.fillRect(X - 6, GY - 4, 5, 2); } else g.drawImage(sp.clap, X - 7, round(k.y) - 12); }
  gbfBrazDraw(C, cx, sp);
  for (const r of C.rime) { const X = round(zx + r.x - cx); if (r.t > 4 && (floor(t * 10) & 1)) continue; g.fillStyle = '#d8f0fa'; g.fillRect(X - 3, GY - 1, 7, 1); g.fillStyle = '#84b2d0'; g.fillRect(X - 4, GY, 9, 1); if (hash(r.x, 3) < 0.5) { g.fillStyle = '#ffffff'; g.fillRect(X, GY - 3, 1, 2); } } }
function gbfFront(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C) return; const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, PI_ = GBF.PI, I = GBF.R[3], f = floor(t * 12);
  /* his boot and the ice it drove up hold the west end in the last third */
  if (C.step) { const x1 = round(zx - GBF.WALL - cx); g.drawImage(sp.boot, x1 - 146, GY - 108); }
  if (C.sh.pl > 0) gbfShieldDraw(C, cx, sp); if (C.hal.m === 'lane') gbfHalDraw(C, cx, sp);
  if (a && a.type === 'halt' && (a.st === 'tele' || a.st === 'go')) { const u = a.st === 'tele' ? a.t / a.T : 1, rem = a.st === 'tele' ? a.T - a.t : 0, l = round(zx + a.end - cx), r = X0 + 472; if (a.hi) { gbtWind(l, r, GY - GBF.HI - 12, GY - GBF.HI + 12, -1, u, rem, PI_, 5); g.fillStyle = rem < GBT.NOW ? '#ffffff' : GBT.P[PI_][2]; for (let x = l + ((f * 5) % 12); x < r; x += 12) g.fillRect(x, GY - GBF.HI, 6, 1); } else gbtRake(l, r, GY, -1, u, rem, PI_, 5);
    if (a.st === 'tele') { const X = round(zx + C.hal.x - cx); g.fillStyle = '#ffffff'; if (f & 1) { g.fillRect(X - 4, round(C.hal.y), 9, 1); g.fillRect(X, round(C.hal.y) - 4, 1, 9); } } }
  if (a && a.type === 'gate') { const X = round(zx + a.x - cx), dr = a.st === 'drop', u = dr ? 1 : a.t / a.T, rem = dr ? 0 : a.T - a.t; gbtMark(X, GY, 24, u, rem, PI_, 9, { sh: 1 }); gbtRake(X - 114, X - 26, GY, -1, u, rem + 0.2, PI_, 3); gbtRake(X + 26, X + 114, GY, 1, u, rem + 0.2, PI_, 4); if (!dr) gbtGrit(X, C.sh.y, GY, 20, 9, '#d8f0fa'); }
  for (const k of C.spk) { if (k.t < 0) continue; const X = round(zx + k.x - cx), u = k.t / 0.9, hh = round(k.h * (u < 0.12 ? u / 0.12 : u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1)); if (hh < 2) continue; for (let y = 0; y < hh; y++) { const w = max(1, round((hh - y) * 0.36)); g.fillStyle = I[0]; g.fillRect(X - w - 1, GY - y - 1, w * 2 + 2, 1); } for (let y = 0; y < hh - 1; y++) { const w = max(1, round((hh - y) * 0.36)); g.fillStyle = I[5]; g.fillRect(X - w, GY - y - 1, w * 2, 1); g.fillStyle = I[8]; g.fillRect(X - w, GY - y - 1, 1, 1); } }
  if (a && a.type === 'kylan') { const B = gbfBody(C), mx = round(B.hx - cx), my = B.hy + 64;
    if (a.st === 'tele') { const u = a.t / a.T, rem = a.T - a.t; gbtRake(X0 + 2, X0 + 470, GY, a.dir, u, rem, PI_, 13); const ex = round(zx + a.x - cx); if (u > 0.15 && (u > 0.8 || (f & 1))) { line(g, mx, my, ex, GY, GBT.P[PI_][0], 3); line(g, mx, my, ex, GY, rem < GBT.NOW ? '#ffffff' : GBT.P[PI_][2], 1); } for (const b of C.br) if (b.lit && !b.gone) { const bx = round(zx + b.x - cx); g.fillStyle = (f & 1) ? '#ffe6ae' : '#ff9a3a'; g.fillRect(bx - 28, GY + 2, 56, 1); g.fillRect(bx - 28, GY - 1, 1, 4); g.fillRect(bx + 27, GY - 1, 1, 4); } }
    else { const ex = round(zx + a.x - cx), n = 22; for (let i = 0; i <= n; i++) { const u = i / n, x = round(mx + (ex - mx) * u), y = round(my + (GY - my) * u), hw = round(3 + u * 21), lvl = 5 + ((i + f) & 3) * 2; for (let dy = 0; dy < 7 && y + dy <= GY; dy++) gbtDith(x - hw, y + dy, hw * 2, lvl, dy & 1 ? '#b0d6ea' : '#f0fbff'); g.fillStyle = '#ffffff'; g.fillRect(x - round(hw * 0.4) + ((i * 7 + f * 3) % 5) - 2, y, max(2, round(hw * 0.5)), 1); g.fillStyle = I[4]; g.fillRect(x - hw - 1, y + (i & 1), 1, 3); g.fillRect(x + hw, y + ((i + 1) & 1), 1, 3); }
      g.fillStyle = I[0]; g.fillRect(ex - 25, GY - 5, 50, 6); g.fillStyle = '#f0fbff'; g.fillRect(ex - 24, GY - 4, 48, 4); g.fillStyle = '#ffffff'; for (let i = -3; i <= 3; i++) g.fillRect(ex + i * 7 + (f & 1), GY - 8 - ((i + f) & 3) * 2, 2, 5); } }
  if (a && a.type === 'gust') { const u = a.st === 'tele' ? a.t / a.T : 1, rem = a.st === 'tele' ? a.T - a.t : 9; gbtWind(X0, X0 + 472, GY - 84, GY - 6, -1, u, rem, PI_, 21); gbtWind(X0, X0 + 472, GY - 50, GY - 20, -1, u, rem, PI_, 33); }
  if (a && a.type === 'horn') { const nx = GBF.NX[[2, 3, 1, 4, 0, 5][C.nn % 6]], X = round(zx + nx - cx); /* the niche he calls is marked by four ice-white corner irons that close in on it, and frost shakes loose from its sill */ { const u = a.t / a.T, o = round((1 - u) * 8), I = GBF.R[3], c = (f & 1) ? '#ffffff' : I[6]; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = X + sx * (17 + o), py = 135 + sy * (38 + o); g.fillStyle = I[0]; g.fillRect(sx < 0 ? px - 1 : px - 8, sy < 0 ? py - 1 : py - 2, 10, 4); g.fillRect(sx < 0 ? px - 1 : px - 2, sy < 0 ? py - 1 : py - 8, 4, 10); g.fillStyle = c; g.fillRect(sx < 0 ? px : px - 7, sy < 0 ? py : py - 1, 8, 2); g.fillRect(sx < 0 ? px : px - 1, sy < 0 ? py : py - 7, 2, 8); } for (let i = 0; i < 6; i++) { const q = (u * 2 + hash(i, 71)) % 1; g.fillStyle = q < 0.5 ? I[8] : I[6]; g.fillRect(X - 12 + round(hash(i, 72) * 24), 168 + round(q * q * 40), q < 0.4 ? 2 : 1, q < 0.4 ? 2 : 1); } } gbtMark(round(zx + clamp(nx, -210, 210) - cx), GY, 12, a.t / a.T, a.T - a.t, PI_, 17); }
  /* the cold on each hero: rime creeping up from the feet, and a small gauge over the head */
  heroes.forEach((h, i) => { const c = C.cold[i] || 0; if (h.st === 'dead' || c < 0.08 || GB.stage !== 'fight') return; const X = round(h.x - cx), Y = round(h.y), n = round(c * 14); for (let k = 0; k < n; k++) { const y = Y - 1 - k, lvl = c >= 1 ? 9 : 6 - (k > n - 4 ? 3 : 0); gbtDith(X - 7, y, 14, lvl, k === n - 1 ? '#ffffff' : '#b0d6ea'); }
    g.fillStyle = '#03040a'; g.fillRect(X - 9, Y - 50, 18, 5); for (let k = 0; k < 4; k++) { g.fillStyle = c > (k + 0.5) / 4 ? (c >= 1 && (f & 1) ? '#ffffff' : '#9fdcff') : '#24486c'; g.fillRect(X - 8 + k * 4, Y - 49, 3, 3); } });
  gbtFx(cx); if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) gbWeak(p.px - cx, p.py, p.w, p.h); }
/* ---------- Kommendanten: plate arms, gauntlets and the boot ---------- */
/* overlapping lames round the arm: a dark seam, a lit lip under it, a rivet either side, a bronze band at each end */
const gbfPlate = (al, s, r, len, t) => { if (al < 0.01 || al > len - 0.01) return -1; if ((al > 3 && al < 7) || (al > len - 7 && al < len - 3)) return gfQ(6, al < 4 || al > len - 4 ? 0 : min(4, t + 1)); const q = al % 11; if (q < 1.1) return gfQ(1, 0); if (q < 2.3) return gfQ(1, min(4, t + 1)); if (q > 9.7) return gfQ(1, max(1, t - 1)); const j = abs(s) - r * 0.5; if (q > 5 && q < 6.4 && j > 0 && j < 1.4) return gfQ(1, t > 2 ? 4 : 0); return -1; };
function gbfCout() { const S = gbScene(26, 26), A = (m, sd, o) => S.add(m, 0, 0, 26, 26, sd, o); A(0, gbEll(13, 13, 11.5, 11.5), { zf: (x, y) => 4 + sqrt(max(0, 1 - ((x - 13) / 12) ** 2 - ((y - 13) / 12) ** 2)) * 11 }); A(2, gbEll(13, 13, 3.2, 3.2), { zf: (x, y) => 17 + sqrt(max(0, 1 - ((x - 13) / 3.4) ** 2 - ((y - 13) / 3.4) ** 2)) * 4 });
  for (let k = 0; k < 6; k++) { const a = k * PI / 3 + 0.4; A(0, gbEll(13 + cos(a) * 8, 13 + sin(a) * 8, 1.2, 1.2), { zf: () => 16 }); } return gbShade(S, { ramps: GBF.R, k: 0.34, amb: 0.5, tf: 0.14 }); }
function gbfGaunt() { const D = '#03040a'; return ghSet5({ sq: 2 }, [null, D, '#141b2a', '#32425a', '#647c98', '#b8ccdc', D, '#0c111c', '#1a2436', '#32445c', '#5c7690', D, '#5e3616', '#b07a34', '#f4d688', '#ffffff', D], D, '#3a688e'); }
/* frost on the edge that faces the sky, icicles from the edge that faces the ground; counted from the limb's own root so they ride with it */
function gbfRime(ax, ay, bx, by, ra, rb, seed) { const dx = bx - ax, dy = by - ay, n = abs(dx), len = sqrt(dx * dx + dy * dy) || 1, I = GBF.R[3], sg = dx < 0 ? -1 : 1;
  if (n < 8) { const m = abs(dy); for (let i = 3; i < m - 3; i += 2) { const u = i / m, k = hash(i + seed, 5); if (k < 0.45) { g.fillStyle = k < 0.15 ? I[8] : I[6]; g.fillRect(round(ax + dx * u - (ra + (rb - ra) * u)), round(ay + (dy < 0 ? -i : i)), 1, 1); } } return; }
  for (let i = 3; i < n - 3; i++) { const u = i / n, x = ax + sg * i, yc = ay + dy * u, r = ra + (rb - ra) * u, hh = min(r * len / n, r * 1.45), top = round(yc - hh), bot = round(yc + hh), k = hash(i + seed, 5);
    if (k < 0.6) { g.fillStyle = I[7]; g.fillRect(x, top, 1, 1); if (k < 0.22) { g.fillStyle = I[8]; g.fillRect(x, top - 1, 1, 1); } }
    if (i % 4 === 0 && hash(i + seed, 11) < 0.7) { const L = 3 + floor(hash(i + seed, 9) * 8); g.fillStyle = I[0]; g.fillRect(x - 1, bot - 2, 3, L + 2); g.fillStyle = I[4]; g.fillRect(x, bot - 2, 1, L + 1); g.fillStyle = I[6]; g.fillRect(x, bot - 2, 1, max(1, L - 2)); g.fillStyle = I[8]; g.fillRect(x, bot - 2, 1, 2); } } }
function gbfArm(slot, sx, sy, wx, wy, s, sp) { const C = GB.c, idle = GB.stage !== 'death' && !(C && C.still), br = slot === 'L' && idle ? round(sin(GB.rt * 0.9) * 2) : 0, H = sp.gaunt[(slot === 'L' ? 'curl' : 'fist') + (s < 0 ? 1 : 0)], ry = wy + 20;
  sy += br; const mx = (sx + wx) / 2 + s * 14, my = max(sy, ry) + 20 - abs(wx - sx) * 0.06 + br, e = gflElbow('f' + slot, mx, min(my, GY - 20)), ex = round(e[0]), ey = round(e[1]);
  gflLimb('fU' + slot, sx, sy, ex, ey, 16, 14, 1, { pat: gbfPlate }, sp.p32); gbfRime(sx, sy, ex, ey, 16, 14, slot === 'L' ? 11 : 57);
  gflLimb('fF' + slot, ex, ey, wx, ry, 14, 11, 1, { pat: gbfPlate }, sp.p32); gbfRime(ex, ey, round(wx), round(ry), 14, 11, slot === 'L' ? 23 : 71);
  g.drawImage(sp.cout, ex - 13, ey - 13); { const I = GBF.R[3]; for (let k = 0; k < 3; k++) { const x = ex - 5 + k * 5, L = 4 + floor(hash(k + (slot === 'L' ? 3 : 9), 13) * 7); g.fillStyle = I[0]; g.fillRect(x - 1, ey + 10, 3, L + 1); g.fillStyle = I[5]; g.fillRect(x, ey + 10, 1, L); g.fillStyle = I[8]; g.fillRect(x, ey + 10, 1, 2); } }
  g.drawImage(H.img, round(wx) - H.wx, round(ry) - H.wy); }
function gbfBoot() { const w = 150, h = 110, S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o), dome = (cx, cy, rx, ry, b, k) => (x, y) => b + sqrt(max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)) * k;
  for (let i = 0; i < 9; i++) { const x = 8 + i * 13 + hash(i, 91) * 6, hh = 34 + hash(i, 92) * 50, ln = (hash(i, 93) - 0.5) * 14; A(3, gbCap(x, 108, x + ln, 108 - hh, 7.5, 0.8), { bev: 4, zb: i * 0.3 }); }
  A(4, gbBox(94, 106.5, 52, 2, 1), { bev: 1, zb: 5 }); A(0, gbBox(139, 99, 8, 8, 3), { bev: 4, zb: 7 });
  A(0, gbBox(118, 54, 24, 42, 9), { bev: 10, zb: 6 }); A(0, gbCap(118, 16, 118, 90, 2.6, 2.6), { bev: 2.4, zb: 17 });
  for (let k = 0; k < 5; k++) { const cx = 52 + k * 13; A(0, gbEll(cx, 98 - k * 0.6, 15 + k * 0.6, 8 + k * 1.3), { zf: dome(cx, 98 - k * 0.6, 15.5 + k * 0.6, 8.5 + k * 1.3, 9 + k * 2.2, 8) }); }
  A(0, gbCap(44, 101, 26, 105, 5, 1.4), { bev: 3, zb: 8 });
  for (let k = 0; k < 3; k++) A(0, gbBox(116 - k * 2, 72 + k * 8, 27 + k * 2, 4.6, 3), { bev: 3.4, zb: 15 + k * 2.5 });
  A(0, gbEll(118, 14, 28, 12), { zf: dome(118, 14, 29, 12.5, 14, 10) }); A(2, gbBox(118, 25, 27, 1.5, 0), { bev: 1, zb: 25 }); A(2, gbBox(100, 86, 20, 1.5, 0), { bev: 1, zb: 26 });
  for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) A(2, gbEll(116 - k * 2 + sx * (22 + k * 2), 72 + k * 8, 1.4, 1.4), { zf: () => 27 });
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) A(0, gbEll(118 + sx * 17, 34 + k * 10, 1.3, 1.3), { zf: () => 18 });
  for (let i = 0; i < 4; i++) { const x = 20 + i * 34, hh = 10 + hash(i, 95) * 14; A(3, gbCap(x, 109, x + (hash(i, 96) - 0.5) * 8, 109 - hh, 6, 0.8), { bev: 3.5, zb: 30 }); }
  const c = gbShade(S, { ramps: GBF.R, k: 0.34, amb: 0.5, tf: 0.14 }), X = c.getContext('2d'); gbfSnow(X, S, 0.7); gbfIce(X, 94, 144, 26, 77, 8); gbfIce(X, 124, 146, 93, 31, 5); return c; }

/* what is left when the shield arm goes with its shield: the same plated upper arm, torn open under its last band. The near wall ends
   in bent teeth, the hollow shows between them, and the ice that filled the arm has snapped off in spars. GBF_ST = plate left of the limb's length */
const GBF_ST = 26, gbfStumpPat = (al, s, r, len, t) => gbfPlate(al, s, r, len - GBF_ST - 9, t), gbfSpar = (al, s, r, len, t) => t > 1 && abs(s) < 0.8 ? gfQ(11, 4) : t > 1 && s > r * 0.45 ? gfQ(11, 1) : -1;
function gbfTear(S, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, len = sqrt(dx * dx + dy * dy) || 1, L = len - GBF_ST, ux = dx / len, uy = dy / len, w = S.w, ix = S.ix, R = 20, x0 = max(0, floor(min(ax, bx) - R)), x1 = min(w - 1, Math.ceil(max(ax, bx) + R)), y0 = max(0, floor(min(ay, by) - R)), y1 = min(S.h - 1, Math.ceil(max(ay, by) + R));
  const tooth = (s, sd, wd, lo, hi) => { const q = (s + 60) / wd, k = floor(q), f = q - k; return lo + (hi - lo) * hash(k, sd) * (1 - abs(f * 2 - 1)); }, near = s => L - 6 + tooth(s, 77, 6, 3, 15), far = s => L + 5 + tooth(s + 2, 31, 5, 0, 5);
  const at = (x, y) => { const px = x + 0.5 - ax, py = y + 0.5 - ay; return [px * ux + py * uy, px * uy - py * ux]; }, rad = al => 16 + (12.5 - 16) * min(1, al / len);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x, [al, s] = at(x, y); if (al < L - 10) continue; const r = rad(al), e = r - abs(s), n = near(s);
    if (al <= n) { if (ix[i] && e >= 1) { if (al > n - 1.1) ix[i] = 1; else if (al > n - 2.3 && ix[i] < 6) ix[i] = s < 0 ? 5 : 3; } continue; }
    ix[i] = 0; if (e < 0) continue; const f = far(s); if (al <= f) ix[i] = e < 1 || al > f - 1.1 ? 1 : al > f - 2.2 && s < 2 ? 3 : 2; }
  const keep = ix.slice(), P = (a, n) => [ax + ux * a + uy * n, ay + uy * a - ux * n], sp = (a0, n0, a1, n1, r0, r1) => { const p = P(L + a0, n0), q = P(L + a1, n1); gfBone(S, p[0], p[1], q[0], q[1], r0, r1, 11, { pat: gbfSpar }); };
  sp(-2, -7, 12, -9, 2.6, 0.8); sp(-3, -1, 24, -3, 4.6, 0.9); sp(-3, 5, 9, 6, 3.6, 3);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * w + x, [al, s] = at(x, y); if (al < L - 10) continue; if (al <= near(s) && keep[i]) ix[i] = keep[i]; } }
function gbfStump(sx, sy, sp) { const bx = sx - 36, by = sy + 65, I = GBF.R[3], ex = sx - 23, ey = sy + 42, t = GB.rt;
  gflLimb('fSt', sx, sy, bx, by, 16, 12.5, 1, { pat: gbfStumpPat }, sp.p32, 0, gbfTear); gbfRime(sx, sy, ex, ey, 16, 14, 11);
  /* the break still sheds: a crumb of ice lets go now and then and falls straight down */
  if (GB.stage !== 'death') for (let k = 0; k < 2; k++) { const q = (t * 0.45 + k * 0.5) % 1, n = floor(t * 0.45 + k * 0.5); if (q > 0.55) continue; const u = q / 0.55, x = ex - 10 + round(hash(n, 41 + k) * 14), y = ey + 12 + round(u * u * 70); if (y > GY - 4) continue; g.fillStyle = I[0]; g.fillRect(x - 1, y - 1, 3, 4); g.fillStyle = I[6]; g.fillRect(x, y, 1, 2); g.fillStyle = I[8]; g.fillRect(x, y, 1, 1); } }
/* ================= ÖVERSTEPRÄSTEN: the cathedral's giant, in the belfry at the top of the climb =================
   A gaunt figure in a pulpit. His cope falls like a tent and its hem is the congregation: twenty small hooded figures kneel along it and hold it up.
   Where the face should be: a gold sunburst with a glass heart. Behind him the rose window, lit from inside; above him the great bell, which has no
   clapper, and four bell ropes. HIT A ROPE: the bell swings without a sound, dust falls, the risen lie down and he bows under it for five seconds with
   the heart bare. Everything that decides the fight is plain data in GB.c; chance goes through gbR(). All x in GB.c are relative to GB.zx. */
const GBPR = { FY: 66, SY: 90, CY: 82, WY: 70, BY: -64, LANE: [-188, -94, 0, 94, 188], LHW: 44, RX: [-176, -112, 112, 176], WALL: 186, PANE: [-162, -126, -90, -54, -18, 18, 54, 90, 126, 162],
  DECK: [['ljus', 'cens'], ['ljus', 'res', 'cens', 'read'], ['ljus', 'read', 'cens', 'res', 'ljus', 'read']],
  RED: ['#050207', '#0b030a', '#14050e', '#1f0713', '#2e0918', '#440b1d', '#600e22', '#821426', '#a81c28', '#d2302a', '#f0602c', '#ffae5c', '#ffe8b4'],
  /* ramps for the sculpted parts: 0 bone cloth in a red room, 1 old gold, 2 the pulpit's red stone, 3 iron, 4 wine cloth, 5 nothing */
  R: [['#0e0608', '#24121a', '#3e2428', '#5e3c38', '#84604e', '#aa8a6a', '#cdb48c', '#eadbb4'], GBR[1], ['#0b030a', '#170610', '#240816', '#340a1a', '#480c1e', '#600e22', '#7a1426', '#94202a'], GBR[3], ['#07030a', '#12060e', '#200a14', '#32101c', '#481626', '#621e30'], GBR[5]],
  /* the congregation: ash robes, bone hands */
  RK: [['#08060a', '#1c1620', '#342a36', '#52444e', '#766468', '#9c8a86'], GBR[1], ['#0e0608', '#3e2428', '#84604e', '#cdb48c', '#eadbb4'], GBR[3], ['#07030a', '#12060e', '#200a14', '#32101c', '#481626', '#621e30'], GBR[5]],
  /* his light: the act's teal, and the white gold it turns to in the last third */
  LT: [['#04201f', '#0e7a8c', '#3fe0d8', '#e8fffa'], ['#2a1c04', '#c88a1c', '#ffd870', '#fff6d0']],
  PAL: [null, '#0e0608', '#3e2428', '#84604e', '#cdb48c', '#f4ead0'] };
GBPR.PI = GBT.P.push(GBPR.LT[0]) - 1; GBPR.PI3 = GBT.P.push(GBPR.LT[1]) - 1;

/* ---------- the rose window: ten petals round an eye. Petals 0..4 are the upper fan, one for each floor lane from west to east ---------- */
function gbpPane(dx, dy) { const d = hypot(dx, dy); if (d < 15.5) return 10; if (d < 21 || d > 58) return -1; const a = Math.atan2(dy, dx) * 180 / PI, j = clamp(floor((a + 180) / 36), 0, 9), off = (a - (-162 + 36 * j)) * PI / 180;
  if (d * sin(PI / 10 - abs(off)) < 1.7) return -1; if (d > 47 + 10 * cos(off * 5)) return -1; return j; }
/* the belfry wall behind him. Where the world has built its belfry (the strip the climb scrolls) that picture is kept, so the side arches, the eclipse and
   the way east stay exactly as the player found them; only the middle is rebuilt: the bell is hung higher, on a new beam, and the rose window takes the
   place of the middle arch. Without the world's picture a plain wall of the same brick is laid. */
function gbpScene() { const w = 520, h = GY + VY, c = mk(w, h), X = c.getContext('2d'), RD = GBPR.RED; let BC = [RD[2], RD[3], RD[4]], WD = ['#96764e', '#6e5234', '#2a1c12'], own = 1;
  try { const st = WF.tw.strip; X.drawImage(st, 0, 0, w, h, 0, 0, w, h); own = 0;
    const d = X.getImageData(184, VY + 36, 22, 130).data, cnt = {}; for (let i = 0; i < d.length; i += 4) { const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; cnt[k] = (cnt[k] || 0) + 1; }
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 3).map(Number), lum = k => (k >> 16) * 3 + ((k >> 8) & 255) * 6 + (k & 255), hx = k => '#' + ((1 << 24) | k).toString(16).slice(1);
    if (top.length === 3) { top.sort((a, b) => lum(a) - lum(b)); BC = top.map(hx); }
    const q = (x, y) => { const p = X.getImageData(x, y, 1, 1).data; return hx((p[0] << 16) | (p[1] << 8) | p[2]); }; WD = [q(200, VY + 14), q(200, VY + 18), q(200, VY + 22)]; } catch (e) { own = 1; }
  const im = X.getImageData(0, 0, w, h), D = im.data, HX = {}, px = (x, y, col) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const q = HX[col] || (HX[col] = hex(col)), i = (y * w + x) * 4; D[i] = q[0]; D[i + 1] = q[1]; D[i + 2] = q[2]; D[i + 3] = 255; };
  const brick = (x, y) => { const rw = floor(y / 12), o = (rw & 1) * 14, jx = (x + o) % 28, m = ((y % 12) + 12) % 12; return m === 11 || jx === 0 ? BC[0] : hash(floor((x + o) / 28), rw + 950) < 0.3 ? BC[2] : BC[1]; };
  for (let sy = 0; sy < h; sy++) { const y = sy - VY; for (let x = 0; x < w; x++) {
      if (own) px(x, sy, y < 196 ? brick(x, y) : y === 196 ? RD[7] : y === 197 ? RD[6] : RD[4]);
      else if ((y < 27 && x >= 60 && x < 460) || (y < 196 && x >= 182 && x < 338) || (y < 64 && ((x >= 148 && x < 182 && hypot(x - 130, y - 78) > 52) || (x >= 338 && x < 374 && hypot(x - 390, y - 78) > 52)))) px(x, sy, brick(x, y)); } }
  /* the new beam under the roof, its iron hangers, and the straps the ropes and the bell hang from */
  { const by = GBPR.BY - 8 + VY; for (let x = 44; x < 476; x++) { for (let k = 0; k < 8; k++) px(x, by + k, k === 0 ? WD[0] : k === 7 ? WD[2] : (hash(x >> 3, k) < 0.2 ? WD[2] : WD[1])); px(x, by + 8, RD[0]); }
    for (const hx of [96, 424]) for (let y = 0; y < by; y++) { px(hx, y, '#1e2132'); px(hx + 1, y, '#4a5068'); px(hx + 2, y, '#12141f'); }
    for (const rx of GBPR.RX.concat([-22, 22])) for (let k = -1; k < 9; k++) { px(260 + rx - 2, by + k, '#12141f'); px(260 + rx - 1, by + k, '#4a5068'); px(260 + rx, by + k, '#30354a'); px(260 + rx + 1, by + k, '#30354a'); px(260 + rx + 2, by + k, '#12141f'); } }
  /* the window, dark */
  const wx = 260, wy = GBPR.WY, bb = [], lead = (dx, dy) => (dx + dy * 2 + 700) % 7 === 0 || (dx * 2 - dy + 700) % 11 === 0;
  for (let dy = -70; dy <= 70; dy++) for (let dx = -70; dx <= 70; dx++) { const d = hypot(dx, dy); if (d > 69.5) continue; let col;
    if (d > 62) col = d > 68.5 ? RD[1] : d < 63.2 ? RD[2] : RD[clamp(round(5.4 - (dx + dy) / d * 1.5), 4, 7)];
    else { const p = gbpPane(dx, dy); if (p < 0) col = gbpPane(dx - 1, dy - 1) >= 0 ? RD[3] : gbpPane(dx + 1, dy + 1) >= 0 ? RD[7] : RD[5];
      else { col = lead(dx, dy) ? RD[0] : hash(dx >> 1, dy >> 1) < 0.16 ? RD[3] : hash(dx, dy + 40) < 0.03 ? '#0e3a44' : RD[1]; const b = bb[p] || (bb[p] = [1e9, 1e9, -1e9, -1e9]); b[0] = min(b[0], dx); b[1] = min(b[1], dy); b[2] = max(b[2], dx); b[3] = max(b[3], dy); } }
    px(wx + dx, wy + dy + VY, col); }
  X.putImageData(im, 0, 0);
  /* every pane once more, alight, in both of his lights */
  const panes = [0, 1].map(q => bb.map((b, p) => { const pc = mk(b[2] - b[0] + 1, b[3] - b[1] + 1), PX = pc.getContext('2d'), L = GBPR.LT[q], an = p < 10 ? GBPR.PANE[p] * PI / 180 : 0, ax = p < 10 ? cos(an) * 38 : 0, ay = p < 10 ? sin(an) * 38 : 0;
    for (let dy = b[1]; dy <= b[3]; dy++) for (let dx = b[0]; dx <= b[2]; dx++) { if (gbpPane(dx, dy) !== p) continue; const e = hypot(dx - ax, dy - ay) / (p < 10 ? 16 : 13) + (BAYER[(dx & 3) + (dy & 3) * 4] / 16 - 0.5) * 0.4; gbPx(PX, dx - b[0], dy - b[1], 1, 1, lead(dx, dy) ? L[0] : e < 0.3 ? L[3] : e < 0.85 ? L[2] : L[1]); }
    return { c: pc, x: b[0], y: b[1] }; }));
  return { c, panes }; }

/* ---------- the sculpted parts ---------- */
function gbpBell() { const w = 130, h = 70, S = gbScene(w, h), cx = 65, hw = y => { const t = y - 8; return t < 6 ? 9 + t * 1.6 : t < 40 ? 18.6 + (t - 6) * 0.2 : 25.4 + (t - 40) * 1.55; }, dome = b => (x, y) => b + sqrt(max(0, 1 - ((x - cx) / hw(y)) ** 2)) * 18;
  S.add(3, 0, 0, w, h, gbBox(cx, 4, 22, 4, 1), { zb: 3 });
  S.add(1, cx - 52, 8, cx + 52, 63, (x, y) => (y < 8 || y > 62) ? 1 : abs(x - cx) - hw(y), { zf: dome(3) });
  S.add(1, cx - 52, 14, cx + 52, 17, (x, y) => (y < 14 || y > 17) ? 1 : abs(x - cx) - hw(y), { zf: dome(5) });
  S.add(1, cx - 52, 44, cx + 52, 46, (x, y) => (y < 44 || y > 46) ? 1 : abs(x - cx) - hw(y), { zf: dome(5) });
  S.add(1, cx - 52, 55, cx + 52, 63, (x, y) => (y < 55 || y > 62) ? 1 : abs(x - cx) - hw(y), { zf: dome(5) });
  S.add(5, 0, 0, w, h, gbEll(cx, 63.5, 45, 3.2));
  return gbShade(S, { ramps: GBPR.R, k: 0.2, amb: 0.5, grad: (px, py) => -py / 70 * 0.1 }); }
/* half the width of the cope at height y: narrow shoulders, then a tent */
const gbpHw = y => y < GBPR.SY ? 18 + (y - GBPR.CY) * 1.1 : 27 + 183 * Math.pow((y - GBPR.SY) / (198 - GBPR.SY), 1.55);
/* where the twenty kneel along the hem, ten a side, counted outward from the pulpit */
const gbpKx = i => (i < 10 ? -1 : 1) * (46 + 17.8 * (i % 10));
function gbpCope() { const w = 440, h = 216 - GBPR.CY, S = gbScene(w, h), cx = 220, y0 = GBPR.CY, hb = 197 - y0, hem = x => { const a = abs(x - cx); return a < 40 ? hb + 1 : hb - 6 * abs(sin((a - 46) / 17.8 * PI)); };
  const sd = (x, y) => y < 0.5 ? 1 : max(abs(x - cx) - gbpHw(y + y0), y - hem(x));
  S.add(0, 0, 0, w, h, sd, { zf: (x, y) => { const hw = gbpHw(y + y0), xr = (x - cx) / hw; return 3 + (1 - abs(xr)) * 5 + (1.2 + hw / 36) * sin(xr * 11 * PI + y * 0.03); } });
  S.add(1, 0, 0, w, h, (x, y) => max(abs(x - cx) - 6.5, sd(x, y) + 1.5), { zb: 12, bev: 2 });
  S.add(1, 0, 0, w, h, (x, y) => max(sd(x, y) + 1, hem(x) - 5.5 - y), { zb: 10, bev: 2 });
  S.add(1, 0, 0, w, h, gbCirc(cx, 15, 5.5), { zb: 15, bev: 3 });
  const c = gbShade(S, { ramps: GBPR.R, k: 0.2, amb: 0.52, grad: (px, py, m) => -py / h * 0.27 - (m === 1 ? 0.08 : 0) }), X = c.getContext('2d');
  for (let y = 26; y < hb - 6; y += 12) { gbPx(X, cx - 1, y, 3, 1, '#3c2010'); gbPx(X, cx, y - 1, 1, 3, '#3c2010'); } gbPx(X, cx - 1, 14, 3, 3, '#0e7a8c'); gbPx(X, cx - 1, 14, 1, 1, '#e8fffa');
  return c; }
function gbpPulpit() { const w = 92, h = 76, S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o), cx = 46;
  A(2, gbBox(cx, 40, 31, 31, 2), { zf: (x, y) => 7 - max(0, abs(x - cx) - 19) * 0.55 });
  for (const ax of [27, 46, 65]) A(4, gbCap(ax, 29, ax, 55, 6.5), { zb: 1, bev: 3, sl: 0.5 });
  A(1, gbCirc(cx, 36, 3), { zb: 6, bev: 2 }); for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; A(1, gbCap(cx + cos(a) * 4.5, 36 + sin(a) * 4.5, cx + cos(a) * 7.5, 36 + sin(a) * 7.5, 0.8), { zb: 5, bev: 1 }); }
  A(2, gbBox(cx, 7, 42, 4.5, 2), { zb: 11 }); A(2, gbBox(cx, 13.5, 35, 2, 1), { zb: 9 }); A(2, gbBox(cx, 69, 39, 4.5, 1.5), { zb: 10 });
  A(2, gbCap(9, 60, 2, 73, 3, 1.5), { zb: 7 }); A(2, gbCap(83, 58, 90, 73, 3, 1.5), { zb: 7 }); A(2, gbCap(15, 22, 9, 3, 2.5, 1), { zb: 9 }); A(2, gbCap(78, 24, 84, 5, 2.5, 1), { zb: 9 });
  return gbShade(S, { ramps: GBPR.R, k: 0.22, amb: 0.5 }); }
/* mitre over a sunburst; the glass heart in its middle is put in live. crk: the last third, the glass gone and three rays broken off */
function gbpHead(crk) { const w = 76, h = 104, S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o), cx = 38, cy = 74, mh = y => 19 * (1 - Math.pow(clamp((58 - y) / 50, 0, 1), 1.8));
  for (const s of [-1, 1]) { A(0, gbBox(cx + s * 17, 82, 2.5, 20, 1), { zb: 1 }); A(1, gbBox(cx + s * 17, 99, 2.5, 3, 1), { zb: 2 }); }
  A(0, (x, y) => (y < 8 || y > 60) ? 1 : abs(x - cx) - mh(y), { zf: (x, y) => 3 + sqrt(max(0, 1 - ((x - cx) / max(1, mh(y))) ** 2)) * 5 });
  A(1, (x, y) => (y < 13 || y > 60) ? 1 : max(abs(x - cx) - 2.5, abs(x - cx) - mh(y) + 1.5), { zb: 9, bev: 1.5 });
  A(1, (x, y) => (y < 52 || y > 60) ? 1 : abs(x - cx) - mh(y) + 1, { zb: 9, bev: 2 });
  for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2 + PI / 16, br = crk && (k === 2 || k === 3 || k === 10), r1 = br ? 17 : k & 1 ? 21 : 28; A(1, gbCap(cx + cos(a) * 12, cy + sin(a) * 12, cx + cos(a) * r1, cy + sin(a) * r1, 2.4, br ? 1.8 : 0.7), { zb: 4, bev: 2 }); }
  A(1, gbCirc(cx, cy, 15), { zf: (x, y) => 8 + sqrt(max(0, 225 - (x - cx) ** 2 - (y - cy) ** 2)) * 0.5 });
  A(3, gbCirc(cx, cy, 9.5), { zb: 13, bev: 2 }); A(5, gbEll(cx, cy, 6, 6.5));
  if (crk) { A(5, (x, y) => hypot(x - cx, y - cy) - (8 + 2.4 * sin(Math.atan2(y - cy, x - cx) * 5 + 1))); for (const a of [0.5, 2.3, 3.6, 5.2]) A(5, gbCap(cx + cos(a) * 8, cy + sin(a) * 8, cx + cos(a + 0.2) * 15, cy + sin(a + 0.2) * 15, 0.8, 0.4)); }
  return gbShade(S, { ramps: GBPR.R, k: 0.2, amb: 0.56 }); }
/* long thin hands. bless: the wrist is at the bottom (13, 33); the others hang from the wrist at the top (13, 3) */
function gbpHand(kind) { const w = 26, h = 36, S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o), F = (ax, ay, bx, by, r = 1.7) => A(0, gbCap(ax, ay, bx, by, r, r * 0.8), { zb: 4, bev: 2 });
  if (kind === 'bless') { A(1, gbBox(13, 33, 5, 2.5, 1), { zb: 5 }); A(0, gbBox(13, 24, 6, 7, 3), { zb: 3 }); F(10, 19, 9, 3); F(14, 19, 14, 2); F(17, 20, 18, 14); F(19, 22, 21, 17, 1.5); F(7, 24, 3, 18, 1.8); }
  else if (kind === 'point') { A(1, gbBox(13, 3, 5, 2.5, 1), { zb: 5 }); A(0, gbBox(13, 12, 6, 7, 3), { zb: 3 }); F(11, 17, 10, 33); F(14, 18, 15, 24); F(17, 17, 18, 22, 1.5); F(8, 14, 5, 20, 1.8); }
  else { A(1, gbBox(13, 3, 5, 2.5, 1), { zb: 5 }); A(0, gbBox(13, 13, 6.5, 8, 3), { zb: 3 }); if (kind === 'fist') { for (let k = 0; k < 4; k++) F(8 + k * 3.3, 19, 8 + k * 3.3, 23, 1.9); F(6, 12, 5, 18, 1.8); } else { for (let k = 0; k < 4; k++) F(8 + k * 3.3, 19, 7 + k * 3.6, 31 - abs(k - 1.5) * 2, 1.6); F(6, 13, 3, 20, 1.7); } }
  return gbShade(S, { ramps: GBPR.R, k: 0.2, amb: 0.68 }); }
/* the censer, 38 x 44: its middle is at (19, 26), the chain takes it at (19, 4), it stands on (19, 43) */
function gbpCenser() { const w = 38, h = 44, S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o);
  A(1, gbCap(19, 5, 19, 15, 2, 7.5), { zb: 3 }); A(1, gbEll(19, 26, 13.5, 11), { zf: (x, y) => 3 + sqrt(max(0, 1 - ((x - 19) / 13.5) ** 2 - ((y - 26) / 11) ** 2)) * 8 }); A(1, gbBox(19, 40, 8, 3, 1.5), { zb: 3 }); A(1, gbBox(19, 17, 14.5, 2, 1), { zb: 11, bev: 1.5 }); A(1, gbBox(19, 35, 11, 1.5, 0.5), { zb: 9, bev: 1 });
  for (const hx of [10, 19, 28]) A(5, gbCap(hx, 23, hx, 29, 2.2)); return gbShade(S, { ramps: GBPR.R, k: 0.2, amb: 0.5 }); }
/* one of the congregation, facing east: kn kneeling with the hem held up, st0/st1 walking, hold clinging, lie laid down */
function gbpFig(kind) { const K = { kn: [16, 22], st0: [14, 28], st1: [14, 28], hold: [14, 28], lie: [26, 10] }[kind], w = K[0], h = K[1], S = gbScene(w, h), A = (m, sd, o) => S.add(m, 0, 0, w, h, sd, o);
  if (kind === 'kn') { A(0, gbCap(8, 11, 7, 17, 4.6, 5.2), { zb: 2 }); A(0, gbBox(9, 19.5, 5.5, 2, 1.5), { zb: 2 }); A(0, gbCirc(8.5, 6, 4.4), { zb: 4 }); A(5, gbEll(10.4, 6.6, 1.7, 2.2)); A(2, gbCap(10.5, 9, 13.5, 2, 1.2, 1), { zb: 6, bev: 1 }); A(2, gbCap(8.5, 9, 12, 1.5, 1.2, 1), { zb: 5, bev: 1 }); }
  else if (kind === 'lie') { A(0, gbCap(7, 6, 20, 6.5, 3.2, 2.8), { zb: 2 }); A(0, gbCirc(4.5, 5.5, 3.6), { zb: 4 }); A(2, gbCap(21, 7, 24, 7.5, 1, 0.8), { zb: 5, bev: 1 }); }
  else { const f = kind === 'st1' ? 1 : 0; A(0, gbBox(5.5 + f, 24, 2.2, 3.6, 1), { zb: 1 }); A(0, gbBox(9 - f, 24, 2.2, 3.6 - f, 1), { zb: 1 }); A(0, gbCap(7, 10, 7, 20, 3.8, 4.8), { zb: 2 }); A(0, gbCirc(7.5, 5, 4), { zb: 4 }); A(5, gbEll(9.4, 5.6, 1.6, 2));
    if (kind === 'hold') { A(2, gbCap(9, 10, 13, 5, 1.2, 1), { zb: 6, bev: 1 }); A(2, gbCap(9, 13, 13, 10, 1.2, 1), { zb: 6, bev: 1 }); } else A(2, gbCap(9.5, 11, 12.5, 14 - f * 2, 1.2, 1), { zb: 6, bev: 1 }); }
  return gbShade(S, { ramps: GBPR.RK, k: 0.25, amb: 0.62 }); }
function gbpFlip(c) { const o = mk(c.width, c.height), X = o.getContext('2d'); X.translate(c.width, 0); X.scale(-1, 1); X.drawImage(c, 0, 0); return o; }
function gbpTint(c, col, a) { const o = mk(c.width, c.height), X = o.getContext('2d'); X.drawImage(c, 0, 0); X.globalCompositeOperation = 'source-atop'; X.globalAlpha = a; X.fillStyle = col; X.fillRect(0, 0, c.width, c.height); return o; }
/* a bell rope down to its tassel, 6 x 264: k 0 ready, 1 pulled and slack */
function gbpRopeSpr(k) { const w = 12, h = 264, c = mk(w, h), X = c.getContext('2d'); for (let y = 0; y < h - 12; y++) { const bx = 5 + (k ? round(sin(y / (h - 12) * PI) * 3) : 0); gbPx(X, bx - 1, y, 4, 1, '#0e0608'); gbPx(X, bx, y, 2, 1, (y & 3) < 2 ? (k ? '#5e4a3a' : '#cdb48c') : (k ? '#3a2c24' : '#84604e')); if ((y & 3) === 0) gbPx(X, bx + 1, y, 1, 1, k ? '#3a2c24' : '#eadbb4'); }
  const y = h - 12; gbPx(X, 2, y - 1, 8, 12, '#0e0608'); gbPx(X, 3, y, 6, 3, k ? '#5e3616' : '#d6a650'); gbPx(X, 3, y, 6, 1, k ? '#865222' : '#fff6c8'); for (let x = 3; x < 9; x++) gbPx(X, x, y + 3, 1, 6 + (x & 1), x & 1 ? (k ? '#3a2c24' : '#84604e') : (k ? '#5e4a3a' : '#cdb48c')); return c; }
/* censer smoke lying on the floor: three thicknesses, dithered */
function gbpSmoke(k) { const w = 34, h = 16, c = mk(w, h), X = c.getContext('2d'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = 1 - hypot((x - 17) / 17, (y - 11) / 9) + (fbm(x * 0.2 + k * 9, y * 0.3) - 0.5) * 0.5; if (d * (0.5 + k * 0.25) > BAYER[(x & 3) + (y & 3) * 4] / 16 + 0.08) gbPx(X, x, y, 1, 1, d > 0.6 ? '#766468' : d > 0.3 ? '#52444e' : '#342a36'); } return c; }

GBDEF.priest = { name: 'ÖVERSTEPRÄSTEN', sub: 'HAN SOM LOVADE DEM LJUS', cardDY: 257, hp: 1250, introT: 4.0, deathT: 4.8, talk: null, plats: [], dust: ['#84604e', '#cdb48c', '#2e0918'],
  bake: [s => { const sc = gbpScene(); s.scene = sc.c; s.panes = sc.panes; }, s => { s.cope = gbpCope(); }, s => { s.head = gbpHead(0); s.headC = gbpHead(1); s.bell = gbpBell(); },
    s => { s.pulpit = gbpPulpit(); s.censer = gbpCenser(); s.hand = {}; for (const k of ['bless', 'point', 'fist', 'limp']) s.hand[k] = gbpHand(k); s.p32 = gflPal(GBPR.PAL); s.rope = [gbpRopeSpr(0), gbpRopeSpr(1)]; s.smoke = [gbpSmoke(0), gbpSmoke(1), gbpSmoke(2)]; },
    s => { s.figG = {}; const F = {}; for (const k of ['kn', 'st0', 'st1', 'hold', 'lie']) { const c = gbpFig(k), f = gbpFlip(c); F[k] = [c, f]; s.figG[k] = [gbpTint(c, '#3fe0d8', 0.55), gbpTint(f, '#3fe0d8', 0.55)]; } s.fig = F; }],
  init() { /* the climb hands the arena over with the zone parked far away for a moment: if the engine began in that moment, take the middle of the locked arena */
    if (lock && abs((lock[0] + lock[1]) / 2 - GB.zx) > 2) GB.zx = (lock[0] + lock[1]) / 2;
    gbPart('heart', 12, 30, 2); gbPart('hand', 12, 28, 1); gbPart('cens', 15, 40, 1); for (let i = 0; i < 4; i++) gbPart('rope' + i, 5, 50, 0.001);
    GB.c = { atk: null, gap: 1.4, deck: [], di: 0, trans: null, stag: 0, stagT: 0, need: GB.S.max * 0.1, bow: 1, bdir: 1, dip: 44, sway: 0, swv: 0, wake: 0, vis: 0, amb: 0, halo: 0, dark: 0, sink: 0, crack: 0, fireOn: 0, fire: 0, ring: 0, rcd: 0, wdm: 0, low: 0, i1: 0, d1: 0,
      hl: { x: -58, y: 146, vx: 0, vy: 0 }, hr: { x: 58, y: 146, vx: 0, vy: 0 }, pose: ['limp', 'limp'], cen: { m: 'hang', x: -58, y: 190 }, bell: { a: 0, v: 0 }, rope: [0, 1, 2, 3].map(() => ({ st: 0, y: 0, v: 0, cd: 0, bt: 0 })),
      lit: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], kn: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], hold: [], pin: [], smoke: [], seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.atk = null; C.trans = null; C.stagT = 0; C.ring = 0; C.low = 0; C.pin = []; C.fireOn = 0; C.cen.m = 'hang'; for (const o of C.hold) { o.st = 'lie'; o.t = 99; } },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n.slice(0, 4) === 'rope') { const i = +n.slice(4); if (C.rope[i].st === 0 && !C.trans && !(C.rcd > 0)) gbpRing(C, i); return; }
    if (n === 'hand') { C.stag += dealt; gbpBreak(C); sparks(e.px, e.py - 16, heavy ? 10 : 5, '#eadbb4'); try { sfx.clang(); } catch (x) { } }
    else if (n === 'cens') { C.stag += dealt; sparks(e.px, e.py - 10, heavy ? 10 : 5, '#f4d688'); try { sfx.clang(); } catch (x) { } }
    else { const L = GBPR.LT[GB.S.phase === 3 ? 1 : 0]; sparks(e.px, e.py - 16, heavy ? 12 : 6, L[3]);
      /* the heart bears an eleventh of him each time it is bared; then he tears himself upright, however much time was left */
      C.wdm += dealt; if (C.wdm >= GB.S.max * 0.09 && (C.ring > 0.3 || C.stagT > 0.3)) { if (C.ring > 0) C.ring = 0.3; if (C.stagT > 0) C.stagT = 0.3; shake = max(shake, 6); try { sfx.roar(); } catch (x) { } for (let i = 0; i < 12; i++) part(e.px + rnd(-10, 10), e.py - rnd(0, 30), rnd(-140, 140), -rnd(20, 160), rnd(0.4, 0.9), i & 1 ? L[2] : L[3], { g: 420, s: 1 + (i & 1) }); } tone(heavy ? 520 : 760, 300, 0.22, 0.1, 'triangle'); for (let i = 0; i < (heavy ? 6 : 3); i++) part(e.px + rnd(-6, 6), e.py - rnd(8, 24), dir * rnd(20, 90), -rnd(20, 120), rnd(0.4, 0.8), i & 1 ? L[2] : L[3], { g: 420, s: 1 + (i & 1) }); }
    C.swv += dir * (heavy ? 30 : 14); },
  sync() { gbpBarName(); },
  intro(t, dt) { const C = GB.c; C.vis = gbSm(t / 1.1); C.wake = t > 2.4 ? 1 : 0; C.amb = clamp((t - 1.2) / 1.2, 0, 1) * 0.35; C.halo = gbSm((t - 2.6) / 0.6);
    if (t > 2.4 && !C.i1) { C.i1 = 1; try { sfx.roar(); sfx.holy(); } catch (x) { } shake = max(shake, 6); C.bell.v = 1.1; banner(gbpName(), (T.boss && T.boss.sub) || GB.def.sub); for (let i = 0; i < 24; i++) part(GB.zx + rnd(-44, 44), GBPR.BY + 58, rnd(-10, 10), rnd(10, 80), rnd(0.8, 1.6), i % 3 ? '#84604e' : '#cdb48c', { g: 160, s: 1 }); } gbpMove(dt); },
  hush(u, dt) { const C = GB.c; C.dark = u; C.halo = max(0, C.halo - dt * 3); gbpMove(dt); },
  upd(dt) { gbpUpd(dt); }, death(t, dt) { gbpDeath(t, dt); }, back(cx) { gbpBack(cx); }, front(cx) { gbpFront(cx); } };
GBDEF.cathedral = GBDEF.priest;
/* his card hangs low, right over the health bar, so the bar keeps quiet about whatever the card is saying: no name under the name card,
   no phase line under the phase card. Read from the page's own banner element each frame; display only */
function gbpBarName() { try { const S = GB.S, be = $('ban'), el = $('boss'), html = be && be.style && +be.style.opacity > 0.5 ? String(be.innerHTML || '') : '', s = html ? (html.indexOf('<small>') > 0 ? '' : gbpName()) : gbpName() + (S.phase > 1 ? ' · ' + gbpLine(S.phase) : ''); if (el.textContent !== s) el.textContent = s; } catch (e) { } }
const gbpName = () => { try { return (T.boss && T.boss.name) || GB.def.name; } catch (e) { return GB.def.name; } };
const gbpLine = n => gbLine(n, n === 2 ? 'RES ER, FÖRSAMLING' : 'LJUSET JAG FICK SKALL BRÄNNA ER');
const gbpPi = () => GB.S && GB.S.phase === 3 ? GBPR.PI3 : GBPR.PI;
const gbpLane = rel => { for (let i = 0; i < 5; i++) if (abs(rel - GBPR.LANE[i]) < GBPR.LHW) return i; return -1; };
/* three lanes of five burn; the two that are spared are never neighbours, so no one stands more than half a lane from safety */
function gbpPat() { const P = [[0, 2], [0, 3], [1, 3], [1, 4], [2, 4]][floor(gbR() * 5)]; return [0, 1, 2, 3, 4].map(i => P.indexOf(i) < 0 ? 1 : 0); }
/* where his body is: bowed he hangs his face out over the front of the pulpit, within reach */
function gbpBody(C) { const b = gbSm(C.bow), sw = round(C.sway), dip = round(b * 44 + C.sink * 68); return { b, dip, tx: GB.zx + sw, hx: GB.zx + sw + round(b * 26) * C.bdir, hy: GBPR.FY + round(b * 92 * (1 - C.sink) + C.sink * 82) }; }

/* a rope is pulled: the bell swings and says nothing, and for five seconds everything he raised lies down */
function gbpRing(C, i) { const r = C.rope[i], zx = GB.zx, rx = GBPR.RX[i]; r.st = 1; r.v = 260; r.cd = GB.S.phase === 3 ? 12 : 0; C.bell.v += (rx < 0 ? -1 : 1) * 3.4; C.ring = 5; C.rcd = 13.2; C.wdm = 0; gbpBreak(C); C.atk = null; C.cen.m = 'hang'; C.gap = max(C.gap, 0.6); C.stagT = 0; C.low = 0;
  for (const o of C.hold) { o.st = 'lie'; o.t = 5; } const nh = alive().length ? near({ x: zx }) : null; C.bdir = nh && nh.x < zx ? -1 : 1;
  for (let k = 0; k < 44; k++) part(zx + rnd(-46, 46), GBPR.BY + 56 + rnd(0, 6), rnd(-14, 14), rnd(10, 90), rnd(0.9, 2), k % 3 ? '#aa8a6a' : '#eadbb4', { g: 150, s: 1 + (k % 4 === 0 ? 1 : 0) }); tone(64, 40, 0.9, 0.12, 'sine'); shake = max(shake, 4); dmgNum(zx + rx, GY - 84, 'RO', '#3fe0d8', 1); }
/* the reading is broken off */
function gbpBreak(C) { const a = C.atk; if (!a || a.type !== 'read' || a.st === 'end') return; C.atk = null; C.gap = 1.4; C.low = 1.2; C.stag += GB.S.max * 0.03; dmgNum(GB.zx + a.x, GY - 54, 'BRUTET', '#e8fffa', 1); sparks(GB.zx + a.x, GY - 14, 10, '#e8fffa'); }
function gbpPick(C, ph) { if (C.di >= C.deck.length) { C.deck = GBPR.DECK[ph].slice(); C.di = 0; if (gbR() < 0.5) { const t = C.deck[0]; C.deck[0] = C.deck[1]; C.deck[1] = t; } } let ty = C.deck[C.di++]; const lv = alive(), free = []; for (let i = 0; i < 20; i++) if (!C.kn[i]) free.push(i);
  if (ty === 'res' && (C.hold.length > 3 || free.length < 8)) ty = 'ljus';
  if (ty === 'ljus') { C.atk = { type: ty, st: 'tele', t: 0, T: 1, B: 0.8, pat: gbpPat(), n: ph === 1 ? 2 : 1, k: ph === 2 ? 2 : 0, dir: gbR() < 0.5 ? -1 : 1 }; try { sfx.holy(); } catch (x) { } }
  else if (ty === 'cens') { C.atk = { type: ty, st: 'tele', t: 0, T: 0.9, dir: gbR() < 0.5 ? -1 : 1, pass: 0, lx: 0 }; C.cen.m = 'swing'; try { sfx.clang(); } catch (x) { } }
  else if (ty === 'res') { const n = (ph === 2 ? 4 : 3) + (twoP ? 1 : 0), ids = []; for (let k = 0; k < n && free.length; k++) ids.push(free.splice(floor(gbR() * free.length), 1)[0]); C.atk = { type: ty, st: 'tele', t: 0, T: 1.2, ids }; try { sfx.roar(); } catch (x) { } }
  else { const h = lv[floor(gbR() * lv.length)]; C.atk = { type: 'read', st: 'tele', t: 0, T: 0.6, hi: heroes.indexOf(h), x: h.x - GB.zx }; tone(110, 90, 0.6, 0.1, 'sawtooth'); } }
function gbpAtk(dt, C, ph, lv) { const a = C.atk, zx = GB.zx; a.t += dt;
  if (a.type === 'ljus') {
    if (a.st === 'tele') { if (a.t >= a.T) { a.st = 'burn'; a.t = 0; a.B = a.T < 1 ? 0.6 : 0.8; for (let i = 0; i < 5; i++) if (a.pat[i]) gbtHit(zx + GBPR.LANE[i], GY, GBPR.LHW, gbpPi()); shake = max(shake, 4); try { sfx.boom(); } catch (x) { } } }
    else { for (const h of lv) { const i = gbpLane(h.x - zx); if (i >= 0 && a.pat[i]) gbHurt(h, 16, h.x < zx + GBPR.LANE[i] ? -1 : 1, 'ljuset'); }
      if (a.t >= a.B) { if (a.n > 1) { a.n--; a.pat = gbpPat(); a.st = 'tele'; a.t = 0; a.T = 1; } else if (a.k > 0) { a.k--; a.pat = a.dir > 0 ? [a.pat[4], a.pat[0], a.pat[1], a.pat[2], a.pat[3]] : [a.pat[1], a.pat[2], a.pat[3], a.pat[4], a.pat[0]]; a.st = 'tele'; a.t = 0; a.T = 0.6; } else { C.atk = null; C.gap = [1.3, 1.0, 0.8][ph]; C.low = 1.8; } } } }
  else if (a.type === 'cens') { const cn = C.cen, D = a.dir, X1 = 212, yy = x => GY - 18 - 26 * (x / X1) ** 2;
    if (a.st === 'tele') { cn.x += (-D * X1 - cn.x) * min(1, dt * 7); cn.y += (yy(X1) - 10 - cn.y) * min(1, dt * 7); if (a.t >= a.T) { a.st = 'go'; a.t = 0; a.pass = 0; a.lx = cn.x; noise(0.5, 500, 0.2, 1, 0, 200); } }
    else if (a.st === 'go') { const s = a.pass ? -D : D, xa = -s * X1, xb = a.pass ? s * 58 : s * X1, u = min(1, a.t / (a.pass ? 0.85 : 1.15)), e = u * u * (3 - 2 * u); cn.x = xa + (xb - xa) * e; cn.y = yy(cn.x);
      for (const h of lv) if (abs(h.x - zx - cn.x) < 16 && h.y > GY - 26) gbHurt(h, 16, s, 'karet');
      if (abs(cn.x - a.lx) > 26) { a.lx = cn.x; C.smoke.push({ x: cn.x, t: 3 }); if (C.smoke.length > 40) C.smoke.shift(); }
      if (u >= 1) { if (a.pass) { a.st = 'rest'; a.t = 0; cn.m = 'rest'; dust(zx + cn.x, 6); try { sfx.clang(); } catch (x) { } } else { a.st = 'turn'; a.t = 0; } } }
    else if (a.st === 'turn') { cn.y += (yy(X1) - 10 - cn.y) * min(1, dt * 7); if (a.t >= 0.5) { a.st = 'go'; a.t = 0; a.pass = 1; noise(0.4, 500, 0.2, 1, 0, 200); } }
    else { cn.y += (GY - 17 - cn.y) * min(1, dt * 12); if (a.t >= 2) { C.atk = null; cn.m = 'hang'; C.gap = [1.2, 0.9, 0.7][ph]; } } }
  else if (a.type === 'res') { if (a.t >= a.T) { for (const i of a.ids) { C.kn[i] = 1; C.hold.push({ i, x: gbpKx(i), st: 'walk', t: 0, life: 14, h: -1, off: (C.hold.length % 3 - 1) * 9 }); } C.atk = null; C.gap = 1.6; } }
  else { const h = heroes[a.hi], ok = h && h.st !== 'dead';
    if (a.st === 'tele') { if (ok) a.x = h.x - zx; if (a.t >= a.T) { a.st = 'read'; a.t = 0; a.T = 2.5; } }
    else if (a.st === 'read') { const rem = a.T - a.t; if (rem > 0.5) { if (ok) a.x = h.x - zx; else { C.atk = null; C.gap = 1; return; } } if (random() < dt * 5) tone(130 + floor(random() * 3) * 14, 120, 0.25, 0.05, 'sawtooth');
      if (a.t >= a.T) { for (const x of lv) if (abs(x.x - zx - a.x) < 14 && x.y > GY - 40 && gbHurt(x, 30, 0, 'smorjelsen')) C.pin.push({ h: heroes.indexOf(x), t: 1.5, x: x.x }); gbtHit(zx + a.x, GY, 14, gbpPi()); shake = max(shake, 5); a.st = 'end'; a.t = 0; } }
    else if (a.t >= 0.7) { C.atk = null; C.gap = [1.4, 1.2, 1.0][ph]; } } }

function gbpUpd(dt) { const C = GB.c, S = GB.S, ph = S.phase - 1, lv = alive(), zx = GB.zx; C.vis = 1; C.wake = 1;
  if (!C.trans && ((S.phase === 1 && S.hp <= S.max * 0.66) || (S.phase === 2 && S.hp <= S.max * 0.33))) { C.trans = { t: 0, to: S.phase + 1, did: 0 }; C.atk = null; C.cen.m = 'hang'; C.stagT = 0; C.stag = 0; C.ring = 0; C.low = 0; C.pin = []; for (const o of C.hold) { o.st = 'lie'; o.t = 9; o.life = 0; } shots = shots.filter(s => s.mine); try { sfx.roar(); } catch (x) { } shake = max(shake, 9); slow = max(slow, 0.5); }
  if (C.trans) { const tr = C.trans; tr.t += dt; for (const x of lv) x.inv = max(x.inv, 0.15);
    if (tr.t > 0.9 && !tr.did) { tr.did = 1; S.phase = tr.to; try { sfx.thunder(); sfx.boom(); } catch (x) { } flash = max(flash, 0.18); shake = max(shake, 12); banner('', gbpLine(tr.to)); GB.def.sync();
      for (const x of heroes) if (x.st === 'dead' && lv.length) { x.x = lv[0].x; x.y = GY; x.vx = x.vy = 0; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2.5; star(x.x, GY - 20, 60); }
      for (const r of C.rope) if (r.st === 1) { r.st = 0; r.cd = 0; } C.rcd = 0;
      if (tr.to === 3) { C.crack = 1; C.fireOn = 1; const keep = floor(gbR() * 4), B = gbpBody(C); C.rope.forEach((r, i) => { if (i !== keep) { r.st = 2; r.bt = 0; for (let k = 0; k < 12; k++) part(zx + GBPR.RX[i] + rnd(-2, 2), rnd(-40, GY - 40), rnd(-20, 20), -rnd(10, 60), rnd(0.5, 1.2), k & 1 ? '#ffd870' : '#fff6d0', { add: 1 }); } });
        for (let k = 0; k < 20; k++) part(B.hx + rnd(-6, 6), B.hy + rnd(-6, 6), rnd(-120, 120), -rnd(0, 160), rnd(0.5, 1.1), k & 1 ? '#3fe0d8' : '#e8fffa', { g: 500, s: 1 + (k & 1) });
        for (const x of lv) { const lim = GBPR.WALL - 12; if (abs(x.x - zx) > lim) { x.x = zx + sign(x.x - zx) * lim; x.inv = max(x.inv, 0.8); } } } }
    if (tr.t > 2.4) { C.trans = null; C.gap = 0.8; C.deck = []; C.di = 0; } gbpMove(dt); return; }
  if (C.ring > 0) { C.ring -= dt; if (C.ring <= 0) { C.gap = max(C.gap, 0.8); C.stag = 0; try { sfx.roar(); } catch (x) { } } }
  else if (C.stagT > 0) { C.stagT -= dt; if (C.stagT <= 0) { C.gap = 0.6; try { sfx.roar(); } catch (x) { } } }
  else if (C.stag >= C.need) { C.stag = 0; C.need *= 1.25; C.stagT = 4; C.wdm = 0; C.atk = null; C.cen.m = 'hang'; C.low = 0; const nh = lv.length ? near({ x: zx }) : null; C.bdir = nh && nh.x < zx ? -1 : 1; try { sfx.roar(); sfx.clang(); } catch (x) { } shake = max(shake, 10); slow = max(slow, 0.3); flash = max(flash, 0.12);  }
  else { if (!C.atk) { C.gap -= dt; if (C.gap <= 0 && lv.length) gbpPick(C, ph); } if (C.atk) gbpAtk(dt, C, ph, lv); }
  gbpMove(dt); }
/* everything that moves whatever he is doing: the bow, the hands, the bell, the ropes, the window, the risen, the fire */
function gbpMove(dt) { const C = GB.c, S = GB.S, zx = GB.zx, a = C.atk, fight = GB.stage === 'fight', dead = GB.stage === 'death' || GB.stage === 'done', lv = alive(), t = GB.rt;
  const down = fight ? (!C.trans && (C.ring > 0 || C.stagT > 0.5)) : !C.wake; if (!dead) { C.bow += ((down ? 1 : 0) - C.bow) * min(1, dt * (down ? 6 : 3.5)); C.dip = C.bow * 44; }
  /* the last two ledges of the climb are still platforms under the belfry, where the cope now hangs: nobody is to stand on what cannot be seen */
  if (plats.some(p => p.led)) plats = plats.filter(p => !p.led);
  if (C.rcd > 0 && fight) C.rcd -= dt;
  gbcSpring(C, 'sway', 'swv', 0, dt, 60, 7); gbcSpring(C.bell, 'a', 'v', 0, dt, 13, 0.55);
  for (const r of C.rope) { gbcSpring(r, 'y', 'v', 0, dt, 120, 9); if (r.st === 1 && r.cd > 0) { r.cd -= dt; if (r.cd <= 0) r.st = 0; } if (r.st === 2 && r.bt < 3) r.bt += dt; }
  if (fight) { C.amb += ((S.phase >= 2 ? 1 : 0.35) - C.amb) * min(1, dt * 2); C.halo += ((C.ring > 0 || C.stagT > 0 ? 0 : 1) - C.halo) * min(1, dt * 8); }
  /* hands */
  let lt = [-66, 112], rt = [62, 70], lp = 'fist', rp = 'bless';
  if (dead) { lt = [-36, 150 + C.sink * 30]; rt = [36, 150 + C.sink * 30]; lp = rp = 'limp'; }
  else if (C.trans) { lt = [-100, 56]; rt = [100, 48]; lp = 'fist'; }
  else if (C.bow > 0.5) { lt = [-58, 146]; rt = [58, 146]; lp = rp = 'limp'; }
  else if (a && a.type === 'ljus') rt = [72, 44];
  else if (a && a.type === 'cens') lt = a.st === 'rest' ? [clamp(C.cen.x * 0.6, -70, 20), 118] : [clamp(C.cen.x * 0.3, -84, 16), 96];
  else if (a && a.type === 'res') { lt = [-88, 70]; rt = [88, 58]; }
  else if (a && a.type === 'read') { rt = [56, GY - 62]; rp = 'point'; }
  else if (C.low > 0) { rt = [52, GY - 60]; rp = 'limp'; }
  if (C.low > 0 && !(a && a.type === 'read')) C.low -= dt;
  gbcSpring(C.hl, 'x', 'vx', lt[0], dt, 90, 13); gbcSpring(C.hl, 'y', 'vy', lt[1], dt, 90, 13); gbcSpring(C.hr, 'x', 'vx', rt[0], dt, 90, 13); gbcSpring(C.hr, 'y', 'vy', rt[1], dt, 90, 13); C.pose = [lp, rp];
  const cn = C.cen; if (dead) { cn.m = 'rest'; cn.y = min(GY - 17, cn.y + 260 * dt); } else if (cn.m === 'hang') { const k = min(1, dt * 8); cn.x += (C.hl.x + sin(t * 1.6) * 3 - cn.x) * k; cn.y += (C.hl.y + 58 - cn.y) * k; }
  if (!dead && random() < dt * 3) part(zx + cn.x + rnd(-4, 4), cn.y - 22, rnd(-4, 4), -rnd(8, 20), rnd(0.8, 1.6), '#52444e', { s: 1 });
  /* the window */
  for (let p = 0; p < 11; p++) { let tg = C.trans && fight ? 1 : 0; if (fight && a && a.type === 'ljus' && p < 5 && a.pat[p]) { let ord = 0; for (let k = 0; k < p; k++) ord += a.pat[k]; tg = a.st === 'burn' || a.T < 1 || a.t > ord * 0.14 ? 1 : 0; } C.lit[p] += (tg - C.lit[p]) * min(1, dt * 16); }
  for (const s of C.smoke) s.t -= dt; if (C.smoke.length && C.smoke[0].t <= 0) C.smoke = C.smoke.filter(s => s.t > 0);
  /* the pews burning inward in the last third */
  C.fire = C.fireOn ? min(1.2, C.fire + dt / 1.5) : max(0, C.fire - dt);
  if (fight && C.fire >= 1) for (const h of lv) if (abs(h.x - zx) > GBPR.WALL + 2) gbHurt(h, 9, h.x < zx ? 1 : -1, 'elden');
  /* the risen: they walk to a hero and hold on; each one slows by a fifth, and with three on him he cannot roll clear */
  if (fight) { const n = heroes.map(() => 0);
    for (const o of C.hold) { if (o.st === 'lie') { o.t -= dt; if (o.t <= 0) { if (o.life <= 0) o.st = 'gone'; else o.st = 'walk'; } continue; } o.life -= dt; if (o.life <= 0) { o.st = 'lie'; o.t = 1.2; continue; }
      let h = heroes[o.h]; if (!h || h.st === 'dead') { o.st = 'walk'; h = null; let bd = 1e9; heroes.forEach((x, k) => { if (x.st !== 'dead' && abs(x.x - zx - o.x) + (o.i + k & 1) * 60 < bd) { bd = abs(x.x - zx - o.x) + (o.i + k & 1) * 60; h = x; o.h = k; } }); if (!h) continue; }
      if (o.st === 'walk') { const dx = h.x - zx - o.x; o.x += sign(dx) * min(abs(dx), 46 * dt); if (abs(dx) < 10 && h.y > GY - 12) { o.st = 'hold'; tone(180, 120, 0.15, 0.06, 'square'); } }
      else { o.x = h.x - zx + o.off; n[o.h]++; } }
    if (C.hold.some(o => o.st === 'gone')) { for (const o of C.hold) if (o.st === 'gone') C.kn[o.i] = 0; C.hold = C.hold.filter(o => o.st !== 'gone'); }
    heroes.forEach((h, k) => { if (!n[k] || h.st === 'dead') return; const keep = Math.pow(0.8, n[k]); h.x -= h.vx * dt * (n[k] >= 3 && h.st === 'roll' ? 1 : 1 - keep); }); }
  /* read over: on his knees for a moment */
  for (const p of C.pin) { p.t -= dt; const h = heroes[p.h]; if (fight && h && h.st !== 'dead') { h.x = p.x; h.vx = 0; } } if (C.pin.length && C.pin.some(p => p.t <= 0)) C.pin = C.pin.filter(p => p.t > 0);
  /* what can be struck */
  const B = gbpBody(C), P = GB.pn, ok = fight && !C.trans;
  if (P.heart) { P.heart.px = B.hx; P.heart.py = B.hy + 15; P.heart.open = ok && (C.ring > 0 || C.stagT > 0) && C.bow > 0.75; }
  if (P.hand) { P.hand.px = zx + C.hr.x; P.hand.py = C.hr.y + 33; P.hand.open = ok && C.bow < 0.5 && C.hr.y > GY - 84 && ((a && a.type === 'read' && a.st !== 'end') || C.low > 0); }
  if (P.cens) { P.cens.px = zx + cn.x; P.cens.py = GY; P.cens.open = ok && cn.m === 'rest' && !!a && a.type === 'cens'; }
  C.rope.forEach((r, i) => { const p = P['rope' + i]; if (p) { p.px = zx + GBPR.RX[i]; p.py = GY - 22; p.open = ok && r.st === 0 && !(C.rcd > 0); } });
  S.x = B.hx; S.y = min(GY, B.hy + 20); S.px = S.x; S.py = S.y;
  const L = [[zx, GBPR.WY, 100, 0.2 + C.amb * 0.5 * (1 - C.dark)], [B.hx, B.hy, 44, 0.9 * (1 - C.dark)]]; if (fight && a && a.type === 'ljus' && a.st === 'burn') for (let i = 0; i < 5; i++) if (a.pat[i]) L.push([zx + GBPR.LANE[i], GY - 30, 60, 1]); if (C.fire > 0.3) { L.push([zx - GBPR.WALL - 20, GY - 10, 50, 0.8]); L.push([zx + GBPR.WALL + 20, GY - 10, 50, 0.8]); } gbLights(L); }
/* after the hush: the congregation lets go of the hem and lies down in rows, and the cope sinks empty over the pulpit */
function gbpDeath(t, dt) { const C = GB.c, zx = GB.zx; C.dark = 1; C.halo = 0;
  for (let i = 0; i < 20; i++) if (C.kn[i] === 0 && t > 0.1 + (9 - i % 10) * 0.1) { C.kn[i] = 2; if (i % 3 === 0) dust(zx + gbpKx(i), 3); }
  C.sink = gbSm((t - 1.3) / 2.2); if (t > 3.5 && !C.d1) { C.d1 = 1; dust(zx, 18); shake = max(shake, 5); try { sfx.boom(); } catch (x) { } for (let k = 0; k < 16; k++) part(zx + rnd(-50, 50), GY - 70 + rnd(-10, 10), rnd(-40, 40), -rnd(0, 40), rnd(0.8, 1.6), k & 1 ? '#84604e' : '#cdb48c', { g: 60, s: 1 + (k & 1) }); }
  gbpMove(dt); }

/* ---------- drawing ---------- */
function gbpHeart(X, Y, C, L, f) { const lit = C.dark < 0.5;
  if (C.crack) { if (lit) { g.fillStyle = L[3]; g.fillRect(X - 2, Y - 3, 4, 6); g.fillRect(X - 3, Y - 1, 6, 2); g.fillStyle = L[2]; for (let k = 0; k < 6; k++) { const an = k / 6 * PI * 2 + GB.rt * 0.7, r = 6 + ((f + k) & 1) * 2; g.fillRect(X + round(cos(an) * r), Y + round(sin(an) * r), 1, 1); } } }
  else { const R = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']; g.fillStyle = lit ? L[1] : '#1e2132'; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (R[r][c] === 'X') g.fillRect(X - 3 + c, Y - 3 + r, 1, 1);
    if (lit) { g.fillStyle = L[2]; g.fillRect(X - 2, Y - 2, 2, 2); g.fillRect(X + 1, Y - 2, 2, 1); g.fillRect(X - 1, Y, 3, 1); g.fillStyle = L[3]; g.fillRect(X - 2 + ((f >> 2) & 1), Y - 2, 1, 1); } }
  /* the halo that shields it: twelve small lights turning about the face */
  const n = round(12 * clamp(C.halo, 0, 1)); for (let k = 0; k < n; k++) { const an = k / 12 * PI * 2 + GB.rt * 0.5, x = X + round(cos(an) * 31), y = Y + round(sin(an) * 31); g.fillStyle = L[0]; g.fillRect(x - 2, y - 1, 5, 3); g.fillRect(x - 1, y - 2, 3, 5); g.fillStyle = L[2]; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); if ((k + f) % 4 === 0) { g.fillStyle = L[3]; g.fillRect(x, y, 1, 1); } } }
function gbpEmber(X, Y, L, f) { for (const dx of [-9, 0, 9]) { g.fillStyle = L[1]; g.fillRect(X + dx - 1, Y - 3, 3, 6); g.fillStyle = ((f + dx) & 1) ? L[2] : L[3]; g.fillRect(X + dx, Y - 1 - (f & 1), 1, 3); } }
function gbpBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx; if (!sp.scene || !sp.fig || !C) return; const X0 = round(zx - 260 - cx), Xc = round(zx - cx), t = GB.rt, S = GB.S, q = S.phase === 3 ? 1 : 0, L = GBPR.LT[q], f = floor(t * 12), fight = GB.stage === 'fight', a = fight ? C.atk : null, dead = GB.stage === 'death' || GB.stage === 'done';
  g.save(); if (C.vis < 1) { const hw = round(C.vis * 262); g.beginPath(); g.rect(Xc - hw, -VY, hw * 2, GY + VY); g.clip(); }
  g.drawImage(sp.scene, X0, -VY);
  /* the window */
  const wy = GBPR.WY, PN = sp.panes[q]; for (let p = 0; p < 11; p++) { if (!PN[p]) continue; const ord = p === 10 ? 10 : p < 5 ? 5 + p : p - 5, dk = clamp(C.dark * 11 - ord, 0, 1), lv = max(C.amb * 0.5, C.lit[p]) * (1 - dk), al = lv > 0.9 ? 1 : round(lv * 4) / 4; if (al <= 0) continue; g.globalAlpha = al; g.drawImage(PN[p].c, Xc + PN[p].x, wy + PN[p].y); } g.globalAlpha = 1;
  if (a && a.type === 'ljus') for (let i = 0; i < 5; i++) { if (!a.pat[i] || C.lit[i] < 0.5) continue; const an = GBPR.PANE[i] * PI / 180, sx = Xc + round(cos(an) * 40), sy = wy + round(sin(an) * 40), lx = Xc + GBPR.LANE[i], burn = a.st === 'burn', hw = GBPR.LHW; g.fillStyle = L[2]; g.globalAlpha = burn ? 0.34 : 0.22;
    for (let y = sy + (burn ? 0 : f & 1); y < GY; y += 2) { const u = (y - sy) / (GY - sy), xa = round(sx - 8 + (lx - hw - sx + 8) * u), xb = round(sx + 8 + (lx + hw - sx - 8) * u); g.fillRect(xa, y, xb - xa, 1); } g.globalAlpha = 1; }
  /* the bell */
  { const k = clamp(round(C.bell.a / 0.07), -5, 5); g.drawImage(gfTurn(sp, 'bell', k, 0.07, 65, 4), Xc - 65, GBPR.BY - 4); }
  const B = gbpBody(C), tx = round(B.tx - cx), dip = B.dip, hot = GB.hitT > 0 && S.flash > 0, sunk = C.sink > 0;
  const CY = GBPR.CY, cut = 150 - CY, upper = () => { const hh = max(0, min(cut + 2, GY - 20 - (CY + dip))); if (hh > 0) g.drawImage(sp.cope, 0, 0, 440, hh, tx - 220, CY + dip, 440, hh); };
  g.drawImage(sp.cope, 0, cut, 440, 216 - CY - cut, Xc - 220, 150, 440, 216 - CY - cut); if (!sunk) upper();
  /* light in the seams of the cope in the last third */
  if (C.crack && !dead) { g.fillStyle = L[2]; for (let k = 0; k < 8; k++) { const s = k < 4 ? -1 : 1, u = 0.25 + (k % 4) * 0.2, y = 106 + (k % 4) * 20 + dip * (1 - u), x = tx + s * round(gbpHw(y - dip * (1 - u)) * 0.55); if ((f + k) % 3) g.fillRect(x, round(y), 1, 6 + (k & 1) * 3); } }
  /* the congregation at the hem */
  for (let i = 0; i < 20; i++) { const st = C.kn[i]; if (st === 1) continue; const s = i < 10 ? 0 : 1, X = Xc + round(gbpKx(i)); if (st === 2) { g.drawImage(sp.fig.lie[s], X - 13, GY - 10); continue; }
    const gl = a && a.type === 'res' && a.ids.indexOf(i) >= 0, up = gl ? round(a.t / a.T * 5) : 0; g.drawImage((gl && ((f & 1) || a.t > a.T * 0.6) ? sp.figG : sp.fig).kn[s], X - 8, GY - 22 - up);
    if (gl) { g.fillStyle = GBT.INK; g.fillRect(X - 2, GY - 36 - up - (f & 1), 4, 8); g.fillStyle = L[3]; g.fillRect(X - 1, GY - 35 - up - (f & 1), 2, 4); g.fillRect(X - 1, GY - 30 - up - (f & 1), 2, 1); } }
  g.drawImage(sp.pulpit, Xc - 46, GY - 72); if (sunk) upper();
  /* arms and hands */
  if (!(dead && C.sink > 0.4)) for (const s of [-1, 1]) { const hd = s < 0 ? C.hl : C.hr, pose = C.pose[s < 0 ? 0 : 1], sx = tx + s * 22, sy = GBPR.SY + 8 + dip, wx = Xc + round(hd.x), wy0 = round(hd.y), e = gflElbow('p' + s, (sx + wx) / 2 + s * 13, wy0 < sy ? sy + 14 : (sy + wy0) / 2 + 6);
    gflLimb('pU' + s, sx, sy, e[0], e[1], 8, 6, 1, {}, sp.p32); gflLimb('pF' + s, e[0], e[1], wx, wy0, 6, 3.5, 1, { soft: 1 }, sp.p32); g.drawImage(sp.hand[pose], wx - 13, pose === 'bless' ? wy0 - 33 : wy0 - 3); }
  /* the censer where it hangs or lies */
  { const cn = C.cen; if (cn.m !== 'swing') { const X = Xc + round(cn.x), Y = round(cn.y); if (!(dead && C.sink > 0.4)) gbChainLive(Xc + round(C.hl.x), round(C.hl.y) + 10, X, Y - 22, cn.m === 'rest' ? 6 : 1, true, 0); g.drawImage(sp.censer, X - 19, Y - 26); if (!dead) gbpEmber(X, Y, L, f); } }
  /* the head: mitre, sunburst, heart */
  { const hx = round(B.hx - cx), hy = B.hy, hk = dead ? clamp(round(C.sink * 3), 0, 3) : 0, hs = gfTurn(sp, C.crack ? 'headC' : 'head', hk, 0.13, 38, 74); g.drawImage(hs, hx - 38, hy - 74); if (hot) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4; g.drawImage(hs, hx - 38, hy - 74); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (C.crack && !dead && C.dark < 0.5) { g.fillStyle = L[2]; g.globalAlpha = 0.35; for (let y = 8; y < 70; y += 2) { const w = round(y * 0.45); g.fillRect(hx - w + ((f + y) & 1), hy + y, w * 2, 1); } g.globalAlpha = 1; }
    gbpHeart(hx, hy, C, L, f); }
  /* the ropes */
  C.rope.forEach((r, i) => { const X = Xc + GBPR.RX[i], y1 = GY - 24 + round(r.y); if (r.st === 2) { const cut = GBPR.BY + 12 + round(min(1, r.bt) * 0); g.drawImage(sp.rope[1], 0, 0, 12, 16, X - 6, GBPR.BY, 12, 16); g.fillStyle = r.bt < 2.5 && (f & 1) ? '#ffd870' : '#1c0e04'; g.fillRect(X - 1, cut + 4, 3, 2); if (r.bt < 2.5) { g.fillStyle = '#fff6d0'; g.fillRect(X, cut + 5 + (f & 3), 1, 1); } return; }
    g.drawImage(sp.rope[r.st ? 1 : 0], X - 6, y1 - 264);
    if (fight && r.st === 0 && !C.trans && !(C.rcd > 0)) { const b = (f >> 1) & 3, y = y1 - 20 - (b === 3 ? 1 : b); g.fillStyle = GBT.INK; g.fillRect(X - 4, y - 1, 9, 5); g.fillStyle = b & 1 ? L[3] : L[2]; g.fillRect(X - 3, y, 7, 1); g.fillRect(X - 2, y + 1, 5, 1); g.fillRect(X - 1, y + 2, 3, 1); } });
  g.restore(); }
function gbpFront(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C || !sp.fig) return; if (GB.S) gbpBarName(); const zx = GB.zx, Xc = round(zx - cx), X0 = Xc - 236, t = GB.rt, S = GB.S, q = S.phase === 3 ? 1 : 0, PI_ = q ? GBPR.PI3 : GBPR.PI, L = GBPR.LT[q], f = floor(t * 12), fight = GB.stage === 'fight', a = fight ? C.atk : null;
  /* the fire that takes the ends of the floor */
  if (C.fire > 0) { const gr = min(1, C.fire); for (const s of [-1, 1]) { const xe = Xc + s * GBPR.WALL; if (gr < 1) gbtMark(xe + s * 25, GY, 25, gr, (1 - gr) * 1.5, GBPR.PI3, 31 + s, {}); g.fillStyle = '#1c0e04'; g.fillRect(s < 0 ? xe - 50 : xe, GY - 1, 50, 2);
      for (let k = 0; k < 17; k++) { const hh = round((10 + hash(k, 3 + s) * 20 + (k < 2 ? -6 : 0)) * gr); if (hh > 1) gbFlame(xe + s * (1 + k * 3), GY, hh, k * 1.7 + s, '#c88a1c', '#ffd870', '#fff6d0'); } g.fillStyle = (f & 1) ? '#fff6d0' : '#ffd870'; if (gr >= 1) g.fillRect(xe - (s < 0 ? 1 : 0), GY - 14, 1, 14); } }
  /* Ljuset */
  if (a && a.type === 'ljus') for (let i = 0; i < 5; i++) { if (!a.pat[i]) continue; const X = Xc + GBPR.LANE[i], hw = GBPR.LHW;
    if (a.st === 'tele') { if (C.lit[i] < 0.3) continue; const u = a.t / a.T, rem = a.T - a.t; const now = rem < GBT.NOW, top = round(20 + u * 26); g.fillStyle = now ? '#ffffff' : L[2]; g.globalAlpha = now ? 0.5 : 0.22; for (let y = GY - top + (f & 1); y < GY; y += 2) g.fillRect(X - hw, y, hw * 2, 1); g.globalAlpha = 1; gbtMark(X, GY, hw, u, rem, PI_, 40 + i, {});
      g.fillStyle = now ? '#ffffff' : L[1]; for (let y = 1; y <= 5; y++) for (let x = -hw + ((y + f) & 1); x < hw; x += 2) g.fillRect(X + x, GY + y, 1, 1); for (const s of [-1, 1]) { const ex = s < 0 ? X - hw : X + hw - 2; g.fillStyle = GBT.INK; g.fillRect(ex - 1, GY - top - 1, 4, top + 1); g.fillRect(s < 0 ? ex - 1 : ex - 5, GY - top - 1, 8, 4); g.fillStyle = now ? '#ffffff' : L[2]; g.fillRect(ex, GY - top, 2, top); g.fillRect(s < 0 ? ex : ex - 4, GY - top, 6, 2); } }
    else { g.globalAlpha = 0.24; g.fillStyle = L[2]; g.fillRect(X - hw, -VY, hw * 2, GY + VY); g.globalAlpha = 1; g.fillStyle = L[3]; g.fillRect(X - hw, GY - 3, hw * 2, 3); for (let y = -VY + ((f * 3) & 7); y < GY; y += 8) { g.fillRect(X - hw, y, 1, 5); g.fillRect(X + hw - 1, y + 3, 1, 5); }
      for (let k = 0; k < 9; k++) { const x = X + round((hash(k, i + 3) - 0.5) * 2 * (hw - 3)), y = GY - round(((t * (0.9 + hash(k, 9)) + hash(k, i)) % 1) * 150); g.fillStyle = k & 1 ? L[3] : L[2]; g.fillRect(x, y, 1 + (k & 1), 3); } } }
  /* the smoke the censer leaves */
  for (const s of C.smoke) { const k = s.t > 2 ? 2 : s.t > 1 ? 1 : 0; g.drawImage(sp.smoke[k], Xc + round(s.x) - 17, GY - 13 - round((3 - s.t) * 2)); }
  /* Rökelsekaret */
  if (a && a.type === 'cens') { const cn = C.cen, Dr = a.dir, cX = Xc + round(cn.x), cY = round(cn.y);
    if (a.st === 'tele') { const u = a.t / a.T; gbtRake(Xc - 228, Xc + 228, GY, Dr, u, a.T - a.t, PI_, 5); for (let x = -210; x <= 210; x += 6) { if ((x * Dr + 216) / 432 > u * 1.6) continue; const y = GY - 18 - round(26 * (x / 212) ** 2); g.fillStyle = GBT.INK; g.fillRect(Xc + x - 1, y - 1, 3, 3); g.fillStyle = ((x / 6 + f) & 1) ? '#9c8a86' : L[2]; g.fillRect(Xc + x, y, 1, 1); } }
    else if (a.st === 'turn') gbtRake(Dr > 0 ? Xc - 74 : Xc - 228, Dr > 0 ? Xc + 228 : Xc + 74, GY, -Dr, a.t / 0.5, 0.5 - a.t, PI_, 6);
    if (cn.m === 'swing') { gbChainLive(Xc + round(C.hl.x), round(C.hl.y) + 10, cX, cY - 22, 2, true, 0); g.drawImage(sp.censer, cX - 19, cY - 26); gbpEmber(cX, cY, L, f); if (a.st === 'go') { g.fillStyle = '#ffffff'; g.fillRect(cX - 16, cY + 18, 32, 1); } } }
  /* the risen */
  for (const o of C.hold) { const X = Xc + round(o.x), h = heroes[o.h], kx = Xc + round(gbpKx(o.i)); line(g, kx, GY - 4, X, GY - (o.st === 'lie' ? 4 : 16), '#5e3c38', 1);
    if (o.st === 'lie') g.drawImage(sp.fig.lie[o.i < 10 ? 0 : 1], X - 13, GY - 10);
    else if (o.st === 'hold') g.drawImage(sp.fig.hold[o.off > 0 ? 1 : 0], X - 7, (h ? round(h.y) : GY) - 28);
    else g.drawImage(sp.fig[(floor(t * 5 + o.i) & 1) ? 'st1' : 'st0'][h && h.x < zx + o.x ? 1 : 0], X - 7, GY - 28); }
  /* Sista smörjelsen: the ring of script */
  if (a && a.type === 'read' && a.st !== 'end') { const X = Xc + round(a.x), rd = a.st === 'read', u = rd ? a.t / a.T : 0, rem = rd ? a.T - a.t : 9, r = rd ? round(30 - 22 * u) : 34, n = 14, fx = Xc + round(C.hr.x) - 3, fy = round(C.hr.y) + 30;
    if ((f & 1) || rem < 0.5) { const m = max(abs(X - fx), abs(GY - 22 - fy)); for (let k = 0; k < m; k += 5) { const v = k / m; g.fillStyle = L[1]; g.fillRect(round(fx + (X - fx) * v), round(fy + (GY - 22 - fy) * v), 2, 1); } }
    for (const lay of [0, 1]) for (let k = 0; k < n; k++) { const an = k / n * PI * 2 + t * (rd ? 1.6 : 0.6) * (lay ? -1 : 1), x = X + round(cos(an) * r), y = GY - 10 - lay * 18 + round(sin(an) * r * 0.36), bk = sin(an) < 0; if (lay && !rd) continue; g.fillStyle = GBT.INK; g.fillRect(x - 2, y - 4, 6, 9); g.fillStyle = rem < GBT.NOW ? '#ffffff' : bk ? L[1] : lay ? L[2] : L[3]; g.fillRect(x - 1, y - 3, 1, 7); g.fillRect(x, y - 3 + (k % 3) * 2, 3, 1); if (k & 1) g.fillRect(x + 2, y, 1, 3); else g.fillRect(x + 1, y + 2, 2, 1); }
    if (rd && rem < 0.5) gbtMark(X, GY, 14, 1 - rem / 0.5, rem, PI_, 77, {}); }
  for (const p of C.pin) { const h = heroes[p.h]; if (!h) continue; const X = round(h.x - cx); for (const yy of [GY - 8, GY - 20]) for (let k = 0; k < 6; k++) { const an = k / 6 * PI * 2 + t * 2, x = X + round(cos(an) * 9), y = yy + round(sin(an) * 3); g.fillStyle = GBT.INK; g.fillRect(x - 1, y - 2, 3, 5); g.fillStyle = sin(an) < 0 ? L[1] : L[3]; g.fillRect(x, y - 1, 1, 3); } }
  if (fight) for (const p of GB.parts) if (p.open && p.mult >= 0.5) gbWeak(p.px - cx, p.py, p.w, p.h);
  gbtFx(cx); }
