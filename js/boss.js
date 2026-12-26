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
/* a sprite drawn from one joint to another, stretched to fit and optionally mirrored across its length */
function gbLimb(img, ax, ay, bx, by, flip, pad) { const dx = bx - ax, dy = by - ay, d = hypot(dx, dy) || 1, len = img.width - pad * 2; g.save(); g.translate(round(ax), round(ay)); g.rotate(Math.atan2(dy, dx)); g.scale(d / len, flip ? -1 : 1); g.drawImage(img, -pad, -img.height / 2); g.restore(); }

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
  X.putImageData(im, 0, 0); return c;
}
function gbcRubble() { const w = 472, h = 18, c = mk(w, h), X = c.getContext('2d'), S = GBR[0];
  for (let x = 0; x < w; x++) { const sx = abs(x - 236), hg = round(3 + fbm(x * 0.07, 7) * 9 + (sx > 176 ? (sx - 176) * 0.22 : 0) + hash(floor(x / 5), 3) * 3);
    for (let y = h - hg; y < h; y++) { const bx = floor((x + (floor(y / 3) & 1) * 3) / 6), k = hash(bx, floor(y / 3)); gbPx(X, x, y, 1, 1, y === h - hg ? S[5 + (k > 0.6 ? 1 : 0)] : S[2 + floor(k * 3)]); } gbPx(X, x, h - hg - 1, 1, 1, S[0]); }
  for (let i = 0; i < 26; i++) { const x = 8 + floor(hash(i, 11) * (w - 20)), y = h - 5 - floor(hash(i, 12) * 3); gbPx(X, x - 1, y - 1, 5, 5, GBR[2][1]); gbPx(X, x, y, 3, 3, GBR[2][5]); gbPx(X, x, y, 3, 1, GBR[2][6]); gbPx(X, x, y + 1, 1, 1, GBR[2][0]); gbPx(X, x + 2, y + 1, 1, 1, GBR[2][0]); }
  return c; }
function gbcHand(pose, RR) { const R = RR || GBR; const S = gbScene(64, 58), A = (m, sd, o) => S.add(m, 0, 0, 64, 58, sd, o), dome = (x, y, r, zb) => A(0, gbCirc(x, y, r), { zf: (px, py) => zb + sqrt(max(0, 1 - (hypot(px - x, py - y) / (r + 1)) ** 2)) * 4 });
  if (pose === 'fist') { A(0, gbBox(32, 29, 26, 21, 9), { bev: 6 }); A(1, gbBox(32, 14, 18, 5.5, 3), { bev: 2, zb: 6 });
    for (let k = 0; k < 4; k++) { A(0, gbBox(11.5 + k * 13.7, 43, 6.2, 12, 4), { bev: 4, zb: 5 + (k === 1 || k === 2 ? 1 : 0) }); dome(11.5 + k * 13.7, 33, 6.6, 9); } A(0, gbCap(7, 30, 30, 27, 5.8, 4.6), { bev: 4, zb: 13 }); }
  else if (pose === 'open' || pose === 'curl') { A(0, gbBox(32, 22, 26, 15, 8), { bev: 6 }); A(1, gbBox(32, 18, 17, 6, 3), { bev: 2, zb: 6 });
    for (let k = 0; k < 4; k++) { const fx = 12 + k * 13.4, sp = (k - 1.5) * (pose === 'open' ? 0.9 : 0.2);
      if (pose === 'open') { A(0, gbCap(fx, 36, fx + sp, 46, 5.8, 5.2), { bev: 4, zb: 4 + (k & 1) }); A(0, gbCap(fx + sp, 47, fx + sp * 1.6, 54, 5, 4), { bev: 3.5, zb: 3 + (k & 1) }); }
      else { A(0, gbBox(fx, 47, 4.6, 4, 2), { bev: 2, zb: 1 }); A(0, gbCap(fx, 36, fx, 43, 5.9, 5.4), { bev: 4, zb: 5 + (k & 1) }); }
      dome(fx, 35, 6.4, 8); }
    if (pose === 'open') A(0, gbCap(7, 26, 3.5, 44, 5.2, 3.8), { bev: 3, zb: 2 }); else A(0, gbCap(7, 27, 12, 41, 5.2, 4.2), { bev: 3, zb: 9 }); }
  else { A(0, gbBox(30, 32, 13, 25, 6), { bev: 6 }); for (let k = 0; k < 4; k++) { A(0, gbCap(30 - k, 9 + k * 6.5, 47 - k * 0.6, 12 + k * 7.5, 5.2, 4.2), { bev: 4, zb: 4 + k }); dome(29 - k, 9 + k * 6.6, 5.6, 8 + k); } A(0, gbCap(32, 42, 49, 45, 5.4, 4.4), { bev: 4, zb: 9 }); A(1, gbBox(22, 34, 3.5, 20, 2), { bev: 2, zb: 7 }); }
  const c = gbShade(S, { k: 0.24, amb: 0.46, tf: 0.2, ul: (x, y) => y > 44 ? 0.6 : 0.15, ulc: GBC_WARM, ramps: R }), X = c.getContext('2d'), St = R[0], B = R[1], Bn = R[2];
  if (pose === 'fist') { for (let k = 0; k < 4; k++) { gbPx(X, 7 + k * 13.7, 46, 9, 1, St[1]); gbPx(X, 7 + k * 13.7, 47, 9, 1, St[6]); } gbPx(X, 31, 11, 2, 7, B[1]); gbPx(X, 27, 13, 10, 2, B[1]); line(X, 14, 18, 20, 24, St[1]); line(X, 46, 22, 52, 18, St[1]); }
  else if (pose === 'open') { for (let k = 0; k < 4; k++) { const fx = 12 + k * 13.4 + (k - 1.5) * 1.4; gbPx(X, fx - 3, 52, 6, 3, Bn[3]); gbPx(X, fx - 3, 52, 2, 2, Bn[5]); } gbPx(X, 31, 14, 2, 8, B[1]); gbPx(X, 27, 17, 10, 2, B[1]); line(X, 12, 12, 18, 20, St[1]); line(X, 50, 26, 56, 20, St[1]); }
  else if (pose === 'curl') { gbPx(X, 31, 14, 2, 8, B[1]); gbPx(X, 27, 17, 10, 2, B[1]); for (let k = 0; k < 4; k++) gbPx(X, 9 + k * 13.4, 44, 7, 1, St[1]); }
  else { for (let k = 0; k < 4; k++) { gbPx(X, 44 - k * 0.6, 9 + k * 7.5, 3, 5, Bn[3]); gbPx(X, 44 - k * 0.6, 9 + k * 7.5, 2, 2, Bn[5]); } gbPx(X, 21, 20, 1, 28, B[7]); }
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
function gbcCracks(c0, c1, n0) { const c = mk(320, 180), X = c.getContext('2d'); let sd = 7; const r = () => { sd = (sd * 16807 + 11) % 2147483647; return sd / 2147483647; };
  const crawl = (x, y, a, n) => { for (let i = 0; i < n; i++) { const l = 4 + r() * 7, nx = x + cos(a) * l, ny = y + sin(a) * l; line(X, x, y, nx, ny, c0, i < n / 3 ? 2 : 1); if (c1) line(X, x, y, nx, ny, c1); x = nx; y = ny; a += (r() - 0.5) * 1.5; if (r() < 0.22 && n > 4) crawl(x, y, a + (r() < 0.5 ? 0.9 : -0.9), n >> 1); } };
  for (const a of [-2.7, -2.2, -1.9, -1.25, -0.95, -0.45, 3.4, -0.1]) crawl(160 + cos(a) * 44, 136 + sin(a) * 50, a, n0); crawl(70, 70, 0.9, 7); crawl(250, 72, 2.3, 7); return c; }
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
/* limbs are stacked drums; they are baked in even light and get their lit and shaded edge drawn live, so the light keeps its direction as they turn */
function gbcArm(fore) { const w = 192, h = fore ? 46 : 54, cy = h / 2, r0 = fore ? 17.5 : 22, r1 = fore ? 15 : 18.5, S = gbScene(w, h), rr = x => r0 + (r1 - r0) * clamp((x - 20) / 152, 0, 1), cyl = (x, y, r) => sqrt(max(0, 1 - ((y - cy) / (r + 2)) ** 2)) * 5, A = (mt, sd, o) => S.add(mt, 0, 0, w, h, sd, o), nd = 5, x1 = fore ? 160 : 172, dl = (x1 - 20) / nd, tone = [];
  for (let i = 0; i < nd; i++) { const xa = 20 + i * dl, r = rr(xa + dl / 2) + (i & 1 ? -1.4 : 0.6); tone[S.k + 1] = (hash(i, fore ? 2 : 1) - 0.5) * 0.09; A(0, gbBox(xa + dl / 2, cy, dl / 2 + 0.6, r, 3), { zf: (x, y) => cyl(x, y, r) }); if (hash(i, 7 + fore) < 0.6) A(0, gbCirc(xa + dl * 0.5 + (hash(i, 3) - 0.5) * 12, cy + (hash(i, 4) < 0.5 ? -1 : 1) * (r - 1.5), 3.8), { zf: () => -1 }); }
  if (fore) { for (const bx of [76, 132]) A(1, gbBox(bx, cy, 3.4, rr(bx) + 2, 1), { zf: (x, y) => cyl(x, y, rr(x) + 2) + 2.5 }); A(1, gbBox(104, cy, 9, 7, 2), { bev: 2, zb: 7 }); A(3, gbBox(163, cy, 6, rr(163) + 3, 2), { zf: (x, y) => cyl(x, y, rr(x) + 3) + 3 }); A(0, gbBox(171, cy, 4, rr(171) - 1, 2), { zf: (x, y) => cyl(x, y, 14) }); }
  else for (const i of [1, 3]) { const bx = 20 + i * dl; A(3, gbBox(bx, cy, 2.6, rr(bx) + 1.8, 1), { zf: (x, y) => cyl(x, y, rr(x) + 2) + 2 }); }
  const c = gbShade(S, { head: 1, k: 0.03, amb: 0.36, dit: 0.6, tex: 0.9, grad: (x, y) => tone[S.id[y * w + x]] || 0 }), X = c.getContext('2d'), St = GBR[0], B = GBR[1]; for (let i = 1; i < nd; i++) gbPx(X, round(20 + i * dl), cy - rr(20 + i * dl) + 2, 1, round(rr(20 + i * dl) * 2 - 4), St[1]);
  if (fore) { for (const bx of [76, 132]) for (let y = cy - 12; y <= cy + 12; y += 8) { gbPx(X, bx - 1, y, 2, 2, B[7]); gbPx(X, bx, y + 1, 1, 1, B[2]); } gbPx(X, 103, cy - 5, 2, 10, B[1]); gbPx(X, 100, cy - 2, 8, 2, B[1]); gbPx(X, 161, cy - 3, 4, 6, GBR[3][0]); gbPx(X, 162, cy - 2, 2, 4, GBR[3][5]); line(X, 112, cy + 10, 122, cy + 1, St[1]); line(X, 86, cy - 13, 92, cy - 4, St[1]); line(X, 40, cy - 12, 52, cy - 2, St[1]); line(X, 52, cy - 2, 48, cy + 9, St[1]); }
  else { gbChain(X, 60, cy - 19, 112, cy + 18, 0, false); gbChain(X, 64, cy + 19, 108, cy - 18, 0, false); line(X, 128, cy - 14, 138, cy - 3, St[1]); line(X, 138, cy - 3, 134, cy + 10, St[1]); line(X, 30, cy + 6, 40, cy + 15, St[1]); }
  return c; }
function gbcElbow() { const S = gbScene(50, 50), A = (mt, sd, o) => S.add(mt, 0, 0, 50, 50, sd, o); A(0, gbCirc(25, 25, 22), { zf: (x, y) => sqrt(max(0, 1 - (hypot(x - 25, y - 25) / 23) ** 2)) * 12 });
  A(3, (x, y) => max(hypot(x - 25, y - 25) - 23, abs(y - 25) - 3), { zf: (x, y) => sqrt(max(0, 1 - (hypot(x - 25, y - 25) / 24) ** 2)) * 12 + 2 }); A(3, (x, y) => max(hypot(x - 25, y - 25) - 23, abs(x - 25) - 3), { zf: (x, y) => sqrt(max(0, 1 - (hypot(x - 25, y - 25) / 24) ** 2)) * 12 + 2, id: S.k }); A(1, gbCirc(25, 25, 5), { bev: 3, zb: 15 });
  const c = gbShade(S, { k: 0.3, amb: 0.42 }), X = c.getContext('2d'); for (const [x, y] of [[25, 10], [25, 40], [10, 25], [40, 25]]) { gbPx(X, x - 1, y - 1, 2, 2, GBR[3][6]); gbPx(X, x, y, 1, 1, GBR[3][1]); } return c; }
/* the clapper: an iron shaft and a heavy ball with the ember of his heart inside */
function gbcCore() { const S = gbScene(28, 42), A = (mt, sd, o) => S.add(mt, 0, 0, 28, 42, sd, o); A(3, gbBox(14, 9, 2.4, 9, 1), { bev: 2, zb: 2 }); A(3, gbBox(14, 3, 5, 2.4, 1), { bev: 1.5, zb: 4 }); A(3, gbCap(14, 32, 14, 38, 3.6, 2.4), { bev: 2, zb: 1 });
  A(3, (x, y) => min(gbCirc(14, 24, 10.5)(x, y), gbCap(14, 12, 14, 18, 3, 7)(x, y)), { zf: (x, y, d) => sqrt(max(0, 1 - (hypot(x - 14, y - 24) / 11.5) ** 2)) * 9 + min(d, 2) }); A(1, (x, y) => max(abs(y - 24) - 1.6, hypot(x - 14, y - 24) - 11.6), { bev: 1.5, zb: 9 });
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
const GBDEF = {};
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
  for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 9); hs = max(hs, 0.22); slow = max(slow, 1); flash = max(flash, 0.22); zoom = max(zoom, 1.16); shake = max(shake, 14); sfx.boom(); sfx.roar(); sfx.thunder(); if (GB.def.die) GB.def.die(); }
function gbUpdate(dt) { if (!GB.on) return; const D = GB.def; rockT = 99;
  if (GB.stage === 'pre') { if (!lock) gbReset(); return; }
  if (GB.stage === 'done') return; const S = GB.S; if (!S) return; if (GB.hitT > 0) GB.hitT -= dt;
  if (GB.stage === 'intro') { if (D.bi < D.bake.length) return; GB.t += dt; cineT = max(cineT, min(1.2, D.introT - GB.t + 0.2)); for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 0.2); D.intro(GB.t, dt); if (GB.t >= D.introT) { GB.stage = 'fight'; GB.t = 0; } }
  else if (GB.stage === 'fight') { GB.t += dt; if (S.hp <= 0) gbDie(); else D.upd(dt); }
  else if (GB.stage === 'death') { GB.t += dt; cineT = max(cineT, 0.4); for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 1); if (GB.t > 0.9 && !S.dead) { S.dead = true; $('boss').classList.add('hide'); } D.death(GB.t, dt); if (GB.t >= D.deathT) gbFinish(); }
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
if (typeof update === 'function') { const u0 = update; update = function (dt) { try { if (GB.on) { rockT = 99; gbPin(); } } catch (x) { gbErr(x); } const r = u0.apply(this, arguments); try { gbUpdate(dt); } catch (x) { gbErr(x); if (GB.err > 40) gbPanic(); } return r; }; }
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
if (typeof drawFrontFx === 'function') { const f0 = drawFrontFx; drawFrontFx = function (cx) { const r = f0.apply(this, arguments); try { if (GB.on && GB.def && GB.def.bi >= GB.def.bake.length) gbDraw('front', cx); } catch (x) { gbErr(x); } return r; }; }
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) { try { gbReset(); } catch (x) { gbErr(x); } return a0.apply(this, arguments); }; }
/* light sources for the game's darkness pass, replaced every frame */
function gbLights(list) { ACC = ACC.filter(a => !a.gb); for (const p of plats) if (p.gb) list.push([p.x, p.y + 4, 46, 0.85]); for (const a of list) { a.gb = 1; ACC.push(a); } }
/* shared marks: danger on the floor is always red with white, and a weak point always wears a gold bracket */
function gbChev(x, y, dir, c) { g.fillStyle = c; for (let i = 0; i < 4; i++) g.fillRect(round(x - dir * i), round(y - i), 2, 1), g.fillRect(round(x - dir * i), round(y + i), 2, 1); }
function gbWeak(X, Y, w, h) { const t = GB.rt, f = floor(t * 12); for (let i = 0; i < 7; i++) { const u = (t * 0.9 + i / 7) % 1, x = round(X + (hash(i, 5) - 0.5) * 2 * w + sin(t * 3 + i) * 2), y = round(Y - h * 0.2 - u * (h + 14)), s = u < 0.5 ? 2 : 1; g.fillStyle = '#3a1c04'; g.fillRect(x - 1, y - 1, s + 2, s + 2); g.fillStyle = (f + i) & 1 ? '#fff6c8' : '#ffd27a'; g.fillRect(x, y, s, s); } }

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

/* ================= GRAVVAKTEN: the fight ================= */
const GBC = { EYE: ['#ffd27a', '#ffa03a', '#ff5a2a'], EYE2: ['#fff6d8', '#ffe08a', '#ffd0a0'], DK: ['#b8480e', '#a8300c', '#8a140a'], DECK: [['slam', 'sweepLo', 'debris', 'slam', 'sweepLo', 'beam'], ['slam', 'sweepLo', 'sweepHi', 'beam', 'debris', 'slam', 'sweepHi', 'sweepLo'], ['slam', 'sweepLo', 'sweepHi', 'beam', 'slam', 'debris', 'sweepLo', 'sweepHi']],
  GAP: [1.2, 0.9, 0.55], TK: [1, 0.85, 0.7], REST: [1.6, 1.4, 1.15], HY: 86 };
GBDEF.crypt = { name: 'GRAVVAKTEN', sub: 'DEN SOM BAD OM LJUS', hp: 185, introT: 4.1, deathT: 6.8, talk: null, plats: [[-112, 44, 64], [112, 44, 64]], dust: ['#6f7ea0', '#c6d0e2', '#222b4c'],
  bake: [s => { s.vault = gbcVault(); }, s => { const t = gbcTorso(); s.torso = t.img; s.glow = t.glow; }, s => { s.head = gbcHead(); }, s => { s.jaw = gbcJaw(); s.core = gbcCore(); s.elbow = gbcElbow(); }, s => { s.capL = gbcCap(-1); }, s => { s.capR = gbcCap(1); }, s => { s.head1 = gbcHeadW(s.head, 1); s.head2 = gbcHeadW(s.head, 2); }, s => { for (const k of ['capL', 'capR']) { s[k + '1'] = gbcCapW(s[k], 1, k === 'capL' ? -1 : 1); s[k + '2'] = gbcCapW(s[k], 2, k === 'capL' ? -1 : 1); } }, s => { s.ua = gbcArm(0); }, s => { s.fa = gbcArm(1); },
    s => { s.hands = ghSkins(2);s.curl = gbcHand('curl'); }, s => { s.rubble = gbcRubble(); s.cr1 = gbcCracks('#05060e', null, 9); }, s => { s.cr2 = gbcCracks('#a8480e', '#ffd27a', 11); s.cr3 = gbcCracks('#a0281a', '#ffb04a', 13); }, s => { s.shafts = gbcShafts(); }],
  init() { const mkH = s => ({ s, x: s * 196, y: GY + 90, tx: s * 196, ty: GY + 90, k: 5, pose: 'open', fl: s < 0, open: false, restT: 0, busy: 0, ctrl: false, floor: false, ca: 0, cv: 0, mvx: 0, jit: 0, lp: 'open', ct: 0, sl: 0, pn: gbPart(s < 0 ? 'handL' : 'handR', 22, 38, 1).gname });
    GB.c = { hands: [mkH(-1), mkH(1)], head: { x: 0, y: 96, vx: 0, vy: 0, tx: 0, ty: 96, jaw: 0, tj: 0, tilt: 0, tv: 0, pn: gbPart('head', 34, 70, 2).gname, down: 0, landed: 0 }, core: { low: 0, restT: 0, ang: 0, av: 0, pn: gbPart('core', 15, 34, 1.6).gname, gone: 0 },
      sway: 0, sv: 0, tsway: 0, dip: 0, dv: 0, rise: 170, eye: 0, eyeK: 0, teye: 0, atk: null, gap: 1.2, deck: [], di: 0, next: '', trans: null, stag: 0, need: GB.S.max * 0.14, stagT: 0, rocks: [], fire: 0, addCd: 6, lastH: 0, reveal: 0, sink: 0, shaft: 0, boomT: 0, tgtI: 0, last: '', decals: [], scorch: [], rings: [], toll: 0, out: null, smoke: 0, dustT: 1, trem: 0, seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.atk = null; C.rocks = []; C.fire = 0; C.trans = null; C.stagT = 0; C.out = null; for (const h of C.hands) { h.ctrl = false; h.restT = 0; h.open = false; } C.core.restT = 0; C.head.down = 0; },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n === 'handL' || n === 'handR') { C.stag += dealt; const h = C.hands[n === 'handL' ? 0 : 1]; h.jit = 0.14; for (let i = 0; i < (heavy ? 9 : 4); i++) part(e.px + rnd(-14, 14), e.py - rnd(8, 40), dir * rnd(20, 120), -rnd(20, 140), rnd(0.4, 0.9), GBR[0][3 + floor(random() * 5)], { g: 620, s: 1 + floor(random() * 2) }); }
    else if (n === 'head') { C.head.vy -= heavy ? 70 : 34; C.head.tv += dir * (heavy ? 1.6 : 0.8); sparks(e.px - dir * 8, e.py - 36, heavy ? 14 : 7, '#ffd27a'); tone(heavy ? 660 : 990, heavy ? 600 : 930, 0.5, 0.12, 'triangle'); tone(heavy ? 1320 : 1980, heavy ? 1240 : 1900, 0.35, 0.05, 'sine'); C.rings.push({ x: e.px - GB.zx, y: e.py - 40, t: 0, max: 0.3, r: 30, c: 1 }); }
    else { C.core.av += dir * (heavy ? 7 : 4); sparks(e.px, e.py - 17, heavy ? 12 : 6, '#ffb04a'); tone(220, 180, 0.3, 0.14, 'triangle'); }
    C.sv += dir * (heavy ? 60 : 24); C.dv += heavy ? 30 : 12; },
  sync() { const S = GB.S, zx = GB.zx; plats = plats.filter(p => !p.gb || !((S.phase >= 2 && p.x < zx) || (S.phase >= 3 && p.x > zx))); try { $('boss').textContent = S.phase === 2 ? 'GRAVVAKTEN · VREDGAD' : S.phase === 3 ? 'GRAVVAKTEN · BRINNANDE' : 'GRAVVAKTEN'; } catch (e) { } },
  intro(t, dt) { gbcIntro(t, dt); }, upd(dt) { gbcUpd(dt); }, death(t, dt) { gbcDeath(t, dt); }, back(cx) { gbcBack(cx); }, front(cx) { gbcFront(cx); } };
GBDEF.brother = GBDEF.crypt;
/* gameplay randomness comes from a seed kept in the fight state, so two machines that share the state agree */
function gbR() { const C = GB.c; C.seed = (C.seed + 0x6D2B79F5) | 0; let t = Math.imul(C.seed ^ C.seed >>> 15, 1 | C.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const gbcLive = C => C.eye > 0.05 ? 1 : 0;
function gbcBreath(C, lag) { return sin(GB.rt * 1.25 - (lag || 0)) * gbcLive(C); }
function gbcShoulder(C, s) { return [GB.zx + s * 108 + C.sway, 128 + C.rise + C.dip + gbcBreath(C, 0.3) * 2 + s * sin(GB.rt * 0.55) * gbcLive(C)]; }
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
  gbcSpring(C, 'sway', 'sv', C.tsway, dt, 34, 7); gbcSpring(C, 'dip', 'dv', 0, dt, 90, 9); C.eyeK += (C.teye - C.eyeK) * min(1, dt * 12); S.x = cp[0]; S.y = cp[1] + 17; S.px = S.x; S.py = S.y;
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
function gbcLandFx(x, big) { shake = max(shake, big ? 11 : 6); kickY += big ? 5 : 2; sfx.boom(); dust(x, big ? 16 : 8); star(x, GY - 4, big ? 60 : 34, 1); shockRing(x, GY - 1, big ? 90 : 50, 1, 0.45); gbcChips(x, GY - 2, big ? 16 : 7, big ? 130 : 80); try { rubble(x, GY - 2, GY - 12, big ? 12 : 6, 0); } catch (e) { } }
/* the bell rings: hard rings of sound leave the head, the clapper kicks, the skull shudders on its chains */
function gbcToll(C, big) { const m = gbcHeadPos(C); C.toll = 1; C.core.av += 6; sfx.bell(); for (let i = 0; i < (big ? 3 : 2); i++) C.rings.push({ x: m[0] - GB.zx, y: m[1], t: -i * 0.14, max: 0.75, r: big ? 230 : 150, c: 0 }); shake = max(shake, big ? 12 : 8); for (let i = 0; i < 12; i++) part(m[0] + rnd(-40, 40), m[1] + rnd(-30, 40), rnd(-30, 30), rnd(10, 60), rnd(0.6, 1.2), GBR[1][3 + floor(random() * 3)], { g: 200 }); }
function gbcPick(C, ph) { const free = gbcFree(C); let name = C.next; C.next = '';
  if (!name) { if (C.di >= C.deck.length) { C.deck = GBC.DECK[ph].slice(); C.di = 0; for (let i = 0; i + 1 < C.deck.length; i += 2) if (gbR() < 0.4) { const t = C.deck[i]; C.deck[i] = C.deck[i + 1]; C.deck[i + 1] = t; } } name = C.deck[C.di++]; }
  const hand = name === 'slam' || name === 'sweepLo' || name === 'sweepHi'; if (hand && !free.length) name = C.last === 'debris' ? 'beam' : 'debris'; if (name === C.last && (name === 'beam' || name === 'debris')) name = free.length ? 'slam' : name === 'beam' ? 'debris' : 'beam';
  C.last = name; const tk = GBC.TK[ph]; let h = free.find(x => C.hands.indexOf(x) !== C.lastH) || free[0];
  if (name === 'slam') { const tg = gbcTarget(C); if (!tg) return; const rel = tg.x - GB.zx; h = free.slice().sort((a, b) => abs(a.s * 110 - rel) - abs(b.s * 110 - rel))[0]; C.atk = { type: 'slam', st: 'tele', t: 0, T: max(0.55, 0.9 * tk), hi: C.hands.indexOf(h), tgi: heroes.indexOf(tg), x: gbcReach(h, rel), n: [1, 2, 3][ph], hit: [] }; h.ctrl = true; h.pose = 'open'; h.fl = h.s < 0; tone(90, 60, 0.5, 0.25, 'sawtooth'); }
  else if (name === 'sweepLo' || name === 'sweepHi') { C.atk = { type: 'sweep', hi: name === 'sweepHi', st: 'tele', t: 0, T: max(0.55, 0.95 * tk), hi: C.hands.indexOf(h), dir: -h.s, v: [400, 440, 500][ph], hit: [] }; h.ctrl = true; h.pose = 'open'; h.fl = h.s < 0; tone(70, 110, 0.6, 0.25, 'sawtooth'); }
  else if (name === 'beam') { const lv = alive(), avg = lv.reduce((a, x) => a + x.x, 0) / max(1, lv.length) - GB.zx; C.atk = { type: 'beam', st: 'tele', t: 0, T: max(0.7, 1.1 * tk), dir: avg > 0 ? 1 : -1, x: 0, v: [150, 175, 215][ph], pass: ph > 1 ? 2 : 1 }; C.atk.x = -C.atk.dir * 216; tone(200, 700, C.atk.T, 0.2, 'sawtooth'); }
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
    if (tr.t > 0.9 && !tr.did) { tr.did = 1; S.phase = tr.to; gbcToll(C, true); sfx.thunder(); flash = max(flash, 0.2); for (const k of [0.4, 0.6, 0.85]) shockRing(GB.zx, GY - 1, 240, tr.to > 2 ? 2 : 1, k); C.dv += 120;
      const side = tr.to === 2 ? -1 : 1, pl = plats.find(p => p.gb && (p.x - GB.zx) * side > 0); if (pl) { plats = plats.filter(p => p !== pl); try { rubble(pl.x, pl.y, pl.y + 10, 22, 0); } catch (e) { } for (let i = 0; i < 26; i++) part(pl.x + rnd(-pl.w / 2, pl.w / 2), pl.y + rnd(0, 6), rnd(-60, 60), -rnd(0, 120), rnd(0.5, 1.1), GBR[0][3 + floor(random() * 4)], { g: 620, s: 2 + floor(random() * 2) }); star(pl.x, pl.y, 50, 1); }
      for (const x of heroes) if (x.st === 'dead' && lv.length) { x.x = lv[0].x; x.y = GY; x.vx = x.vy = 0; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2.5; star(x.x, GY - 20, 60); }
      banner('', gbLine(tr.to, tr.to === 2 ? 'RES ER, FÖRSAMLING' : 'LJUSET JAG FICK SKALL BRÄNNA ER')); $('boss').textContent = tr.to === 2 ? 'GRAVVAKTEN · VREDGAD' : 'GRAVVAKTEN · BRINNANDE';
      if (tr.to === 2) { spawn('husk', GB.zx - 150); if (twoP) spawn('husk', GB.zx + 150); C.addCd = twoP ? 18 : 26; } else C.fire = 0.01; }
    if (tr.to === 3 && tr.did && C.fire > 0 && C.fire < 1) C.fire = min(1, C.fire + dt / 1.6);
    if (tr.t > 2.6) { C.trans = null; C.gap = 0.7; C.deck = []; C.di = 0; C.head.tj = 0; } gbcMove(dt); gbcWorld(dt, C); return; }
  /* stagger: enough harm to the hands and the head comes down within reach */
  if (C.stagT > 0) { C.stagT -= dt; C.teye = -1; if (C.stagT <= 0.7 && C.head.down) { C.head.down = 0; C.head.landed = 0; C.head.ty = HY; C.head.tj = 0; gbcChips(GB.zx + C.head.x, GY - 6, 14, 110); dust(GB.zx + C.head.x, 10); C.head.vy -= 120; C.dv -= 70; C.toll = 0.6; sfx.roar(); shake = max(shake, 7); C.rings.push({ x: C.head.x, y: GY - 60, t: 0, max: 0.5, r: 110, c: 0 }); } if (C.stagT <= 0) C.gap = 0.5; }
  else if (C.stag >= C.need) { const m0 = gbcHeadPos(C); C.stag = 0; C.need *= 1.3; C.stagT = 4; C.atk = null; C.out = null; C.head.down = 1; C.head.landed = 0; C.head.tx = clamp(nh ? (nh.x - GB.zx) * 0.5 : 0, -70, 70); C.head.ty = GY - 52; C.head.tj = 12; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = clamp(h.x, -200, 200); if (abs(h.tx - C.head.tx) < 70) h.tx = C.head.tx + h.s * 90; h.ty = GY; h.k = 7; h.floor = true; h.open = true; h.restT = 3.4; }
    sfx.roar(); sfx.clang(); shake = max(shake, 12); slow = max(slow, 0.4); flash = max(flash, 0.15); C.toll = 1; C.dv += 140; for (const s of [-1, 1]) { sparks(m0[0] + s * 30, 20, 12, '#ffd27a'); for (let i = 0; i < 10; i++) part(m0[0] + s * rnd(20, 40), rnd(0, 60), rnd(-40, 40), rnd(20, 160), rnd(0.6, 1.2), GBR[3][4 + floor(random() * 3)], { g: 620, s: 2 }); } const m = gbcHeadPos(C); dmgNum(m[0], max(74, m[1] - 40), 'BRUTEN', '#ffe08a', 1); }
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
        if (a.st === 'tele') { const u = a.t / a.T; if (u > 0.3) h.pose = 'fist'; if (u < 0.62 && atg && atg.st !== 'dead') a.x = gbcReach(h, atg.x + (atg.vx || 0) * 0.12 - GB.zx); h.x += (a.x - h.x) * min(1, dt * 9); h.y += (hy - h.y) * min(1, dt * 9); if (u > 0.62) h.y -= dt * 46; C.tsway = a.x * 0.1; C.head.tx = clamp(a.x * 0.1, -16, 16); C.head.tj = 3; if (u > 0.5) C.dv -= dt * 120;
          if (a.t >= a.T) { a.st = 'drop'; a.t = 0; a.y0 = h.y; h.x = a.x; } }
        else if (a.st === 'drop') { const u = min(1, a.t / 0.11); h.y = a.y0 + (GY - a.y0) * u * u; if (u >= 1) { const wx = GB.zx + a.x; h.y = GY; gbcLandFx(wx, true); C.decals.push({ x: a.x, t: 10 }); C.dv += 150; C.head.vy += 60; for (const s of [-1, 1]) shots.push({ x: wx + s * 22, y: GY - 6, vx: s * 170, vy: 0, life: 1.05, wave: 1 });
            gbtHit(wx, GY, 33, 2); for (const x of lv) if (abs(x.x - wx) < 33 && x.y > GY - 130) gbHurt(x, 24, sign(x.x - wx) || 1, 'slam'); for (const p of props) if (!p.dead && abs(p.x - wx) < 40) { try { hitProp(p, 99, 1, true); } catch (e) { } }
            h.ctrl = false; h.tx = a.x; h.ty = GY; h.k = 20; h.floor = true; h.open = true; h.restT = GBC.REST[ph];
            if (--a.n > 0) { const fr = gbcFree(C), tg = gbcTarget(C); if (fr.length && tg) { a.st = 'wait'; a.t = 0; a.nhi = C.hands.indexOf(fr[0]); a.tgi = heroes.indexOf(tg); } else { C.atk = null; C.gap = GBC.GAP[ph]; } } else { C.atk = null; C.gap = GBC.GAP[ph]; } } }
        else if (a.st === 'wait') { if (a.t > 0.3) { const nh2 = C.hands[a.nhi]; if (nh2.restT > 0 || nh2.ctrl) { C.atk = null; C.gap = GBC.GAP[ph]; } else { a.hi = a.nhi; nh2.ctrl = true; nh2.pose = 'open'; nh2.fl = nh2.s < 0; a.st = 'tele'; a.t = 0; a.T = max(0.55, a.T * 0.85); a.x = gbcReach(nh2, atg ? atg.x - GB.zx : a.x); } } } }
      else if (a.type === 'beam') { const m = gbcMouth(C); C.tsway = -a.dir * 6;
        if (a.st === 'tele') { const u = a.t / a.T; C.head.tx = clamp(a.x * 0.05, -10, 10); C.head.ty = HY - 4 - u * 12; C.head.tj = 3 + u * 12; C.trem = max(C.trem, u * 0.6); if (random() < dt * (30 + u * 70)) { const an = rnd(0, PI), d = rnd(40, 90), sx = m[0] + cos(an) * d, sy = m[1] + sin(an) * d * 0.7 + 10, lf = rnd(0.25, 0.45); part(sx, sy, (m[0] - sx) / lf, (m[1] - sy) / lf, lf, random() < 0.5 ? GBC.EYE[ph] : '#ffffff', { add: 1, tr: 1 }); }
          if (a.t >= a.T) { a.st = 'go'; a.t = 0; sfx.bolt(); sfx.boom(); noise(1.2, 500, 0.5, 0.6, 0, 2400); C.head.vy -= 90; C.dv += 60; C.rings.push({ x: m[0] - GB.zx, y: m[1], t: 0, max: 0.3, r: 46, c: 1 }); shake = max(shake, 8); } }
        else { a.x += a.dir * a.v * dt; shake = max(shake, 3); C.trem = 1; C.head.tx = clamp(a.x * 0.07, -14, 14); C.head.ty = HY - 10; C.head.tj = 15; const B = gbcBeamEnd(C, a.x), e = B[1];
          if (random() < dt * 110) part(e[0] + rnd(-5, 5), e[1] - 1, rnd(-110, 110), -rnd(50, 240), rnd(0.2, 0.55), random() < 0.5 ? GBC.EYE[ph] : '#ffffff', { add: 1, g: 420, tr: 1 }); if (random() < dt * 40) gbcChips(e[0], e[1] - 1, 1, 110); if (e[1] >= GY) { if (random() < dt * 30) dust(e[0], 1); const sx = round((e[0] - GB.zx) / 3) * 3, ls = C.scorch[C.scorch.length - 1]; if (!ls || ls.x !== sx) C.scorch.push({ x: sx, t: 0 }); }
          if (random() < dt * 20) part(e[0] + rnd(-8, 8), e[1] - 4, rnd(-12, 12), -rnd(20, 50), rnd(0.6, 1.2), '#4a4450', { s: 3, a: 0.45, dr: 1.2, g: -14 });
          for (const x of lv) { const my = x.y - 20; if (my < m[1]) continue; const u = (my - m[1]) / (GY - m[1]); if (u > B[2] + 0.02) continue; if (abs(x.x - (m[0] + (GB.zx + a.x - m[0]) * u)) < 10) gbHurt(x, 20, a.dir, 'beam'); }
          if (a.x * a.dir >= 216) { if (--a.pass > 0) { a.dir = -a.dir; a.x = -a.dir * 216; } else { C.out = { x: a.x, t: 0.32, T: 0.32 }; C.smoke = 1.8; C.atk = null; C.gap = GBC.GAP[ph] + 0.4; C.core.restT = 2.6; C.head.tj = 5; C.head.ty = HY + 8; C.head.vy += 40; } } } }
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
/* live light on a turning limb: lit edge toward the upper left, shade on the far side */
function gbcLit(ax, ay, bx, by, r0, r1, u0, u1, RR) { const dx = bx - ax, dy = by - ay, d = hypot(dx, dy) || 1; let nx = -dy / d, ny = dx / d; const k = nx * -0.6 + ny * -0.8; if (k < 0) { nx = -nx; ny = -ny; } const St = RR || GBR[0], P = (u, o) => [ax + dx * u + nx * o, ay + dy * u + ny * o], R = u => r0 + (r1 - r0) * u, L = (o0, o1, c, w) => { const a = P(u0, o0), b = P(u1, o1); line(g, a[0], a[1], b[0], b[1], c, w); };
  L(-(R(u0) - 2), -(R(u1) - 2), St[0], 2); L(-(R(u0) - 5), -(R(u1) - 5), St[1], 2); if (abs(k) > 0.25) { L(R(u0) - 4, R(u1) - 4, St[5], 2); L(R(u0) - 2, R(u1) - 2, St[6], 1); } }
function gbcRing(X, Y, r, c0, c1, n) { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, x = round(X + cos(a) * r), y = round(Y + sin(a) * r * 0.8); if (y > GY) continue; g.fillStyle = c1; g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = c0; g.fillRect(x, y, 2, 2); } }
function gbcBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt;
  if (!C) { if (!sp.cr2) return; g.globalCompositeOperation = 'lighter'; g.globalAlpha = floor(t * 6) & 1 ? 0.5 : 0.3; g.drawImage(sp.cr2, round(zx - 160 - cx), 58); return; }
  const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, St = GBR[0];
  gbExtClip(X0); gbExtDraw(sp, 'vault', X0, 0);
  if (rv >= 1) g.drawImage(sp.vault, X0, 0); else for (let c = 0; c < 59; c++) { const hh = round(214 * clamp((rv * 1.7 - abs(c * 8 + 4 - 236) / 236 * 0.55 - hash(c, 1) * 0.22) * 2.6, 0, 1)); if (hh > 0) g.drawImage(sp.vault, c * 8, 0, 8, hh, X0 + c * 8, 0, 8, hh); }
  if (rv < 0.4) return;
  /* the beam throws its light up the pillars nearest to where it lands */
  { const a = GB.stage === 'fight' ? C.atk : null; if (a && a.type === 'beam' && a.st === 'go') { const sx = round(236 + a.x); gbcAdd(() => { for (const w of [150, 96, 44]) { const x0 = clamp(sx - w / 2, 0, 472 - w); g.globalAlpha = floor(t * 14) & 1 ? 0.2 : 0.14; g.drawImage(sp.vault, x0, 40, w, 174, X0 + x0, 40, w, 174); } }); } }
  const hp = gbcHeadPos(C), cp = gbcCorePos(C), mt = gbcMount(C), tr = C.trem > 0.05 ? C.trem : 0, hx = round(hp[0] - cx + (tr ? sin(t * 61) * 1.2 * tr : 0)), hy = round(hp[1] + (tr ? sin(t * 47) * tr : 0)), tx = round(zx - 160 + C.sway - cx), ty = round(58 + C.rise + C.dip + gbcBreath(C, 0) * 1.5), lit = C.eye > 0.5, hot = GB.hitT > 0, col = GBC.EYE[ph], dead = GB.stage === 'death';
  const a0 = GB.stage === 'fight' ? C.atk : null, beam = a0 && a0.type === 'beam' ? (a0.st === 'tele' ? a0.t / a0.T : 1) : 0, firing = beam >= 1 && a0.st === 'go', fl = floor(t * 14) & 1;
  /* the bell hangs from the roof on two chains */
  for (const s of [-1, 1]) gbChainLive(zx + s * 34 - cx, -4, hx + s * 21, hy - 30, 3, true, sin(t * 0.9 + s) * 2);
  g.drawImage(sp.torso, tx, ty);
  if (S.hp < S.max * 0.85 || dead) g.drawImage(sp.cr1, tx, ty);
  if (lit || dead) gbcAdd(() => { const pul = 0.5 + 0.5 * sin(t * (2.5 + ph * 1.5)); g.globalAlpha = firing ? (fl ? 1 : 0.8) : [0.45, 0.6, 0.75, 0.9][floor(pul * 3.99)]; g.drawImage(sp.glow, tx, ty); if (firing) g.drawImage(sp.glow, tx, ty); });
  if (ph > 0 || dead) gbcAdd(() => { g.globalAlpha = dead ? 1 : [0.5, 0.7, 0.9][floor((0.5 + 0.5 * sin(t * (ph > 1 ? 7 : 4))) * 2.99)]; g.drawImage(ph > 1 || dead ? sp.cr3 : sp.cr2, tx, ty); });
  if (lit) GBC_CANDLES.torso.forEach(([x, y, hh], i) => gbFlame(tx + x + 1, ty + y - hh - 1, 3, i * 1.7));
  /* arms: shoulder to elbow behind the chapels, elbow to wrist in front of everything */
  const arms = C.hands.map(h => { const sh = gbcShoulder(C, h.s), wr = ghWrist(sp.hands, h), wx = wr[0], wy = wr[1], dx = wx - sh[0], w = gbSm((dx * h.s + 50) / 100), a = enmIK(sh[0], sh[1], wx, wy, 152, 152, h.s), b = enmIK(sh[0], sh[1], wx, wy, 152, 152, -h.s); return [sh[0] - cx, sh[1], gbLerp(b[0], a[0], w) - cx, gbLerp(b[1], a[1], w), wx - cx, wy, h]; });
  for (const a of arms) { gbLimb(sp.ua, a[0], a[1], a[2], a[3], a[6].s < 0, 20); gbcLit(a[0], a[1], a[2], a[3], 22, 18.5, 0.12, 0.92); }
  for (const a of arms) { const s = a[6].s, X = round(a[0]) - 56, Y = round(a[1]) - 74; g.drawImage(gbWl(s < 0 ? 'capL' : 'capR'), X, Y);
    if (lit) { GBC_CANDLES.cap.forEach(([x, y, hh], i) => gbFlame(X + x + 1, Y + y - hh - 1, 3, i * 2.9 + s)); if (hash(floor(t * 9), s + 5) > 0.72) { g.fillStyle = 'rgba(40,10,0,0.4)'; g.fillRect(X + 52, Y + 38, 8, 22); g.fillRect(X + 37, Y + 41, 5, 14); g.fillRect(X + 71, Y + 41, 5, 14); } }
    else { g.fillStyle = 'rgba(6,6,14,0.8)'; g.fillRect(X + 52, Y + 38, 8, 22); g.fillRect(X + 37, Y + 41, 5, 14); g.fillRect(X + 71, Y + 41, 5, 14); g.fillRect(X + 53, Y + 21, 6, 6); } }
  /* the clapper swings on its yoke, the ember of his heart in the ball */
  if (!C.core.gone) { const X = round(cp[0] - cx), Y = round(cp[1]), pul = 0.5 + 0.5 * sin(t * (4 + ph * 2)), op = GB.pn.core.open, an = C.core.ang, sx = cp[0] - cx - sin(an) * 24, sy = cp[1] - cos(an) * 24;
    gbChainLive(mt[0] - cx, mt[1], sx, sy, 0, true, 0); g.save(); g.translate(X, Y); g.rotate(-an); g.drawImage(sp.core, -14, -24);
    if (GB.pn.core.flash > 0) gbcAdd(() => { g.drawImage(sp.core, -14, -24); g.drawImage(sp.core, -14, -24); });
    if (lit) { const c1 = op ? '#fff6d8' : '#ffd27a', c0 = op ? col : GBC.DK[ph]; g.fillStyle = '#2a0a04'; g.fillRect(-5, -6, 10, 12); g.fillStyle = c0; g.fillRect(-4, -5, 8, 10); g.fillRect(-8, -1, 16, 2); g.fillStyle = col; g.fillRect(-3, -4, 6, 8); g.fillStyle = c1; g.fillRect(-1, -3 - round(pul * 2), 3, 6 + round(pul * 3)); g.fillRect(-5, -1, 10, 1);
      g.fillStyle = c0; for (const [fx, fy, fw, fh] of [[-8, -8, 1, 4], [-7, -5, 2, 1], [7, 4, 1, 5], [5, 3, 2, 1], [-6, 6, 1, 3], [6, -7, 2, 1]]) g.fillRect(fx, fy, fw, fh); }
    g.restore(); if (lit) glow(X, Y, 26 + pul * 6 + (op ? 14 : 0), op ? 'rgba(255,220,150,0.9)' : 'rgba(255,150,70,0.9)', 0.35 + (op ? 0.25 : 0)); }
  /* neck of bone when the head hangs or falls */
  { const nx = tx + 160, ny = ty + 22, d = hypot(hx - nx, hy + 20 - ny); if (d > 40) { const n = floor(d / 9); for (let i = 1; i < n; i++) { const u = i / n, x = round(nx + (hx - nx) * u), y = round(ny + (hy + 20 - ny) * u + sin(u * PI) * 6); g.fillStyle = GBR[2][0]; g.fillRect(x - 9, y - 5, 18, 10); g.fillStyle = GBR[2][3]; g.fillRect(x - 8, y - 4, 16, 8); g.fillStyle = GBR[2][5]; g.fillRect(x - 8, y - 4, 14, 2); g.fillStyle = GBR[2][1]; g.fillRect(x - 1, y - 4, 2, 8); g.fillRect(x - 8, y + 3, 16, 1); } } }
  /* head: jaw on its hinges behind the rim, the bell over it */
  const jw = round(C.head.jaw), tl = abs(C.head.tilt) > 0.012 ? C.head.tilt : 0, mg = beam > 0 ? beam : jw > 8 ? 0.2 : 0;
  g.save(); if (tl) { g.translate(hx, hy - 40); g.rotate(tl); g.translate(-hx, -(hy - 40)); }
  g.fillStyle = '#07030a'; g.fillRect(hx - 37, hy + 42, 74, jw + 22);
  if (mg > 0 && lit) { const w = round(14 + mg * 50), hh = jw + 12; g.fillStyle = GBC.DK[ph]; g.fillRect(hx - w / 2 - 4, hy + 46, w + 8, hh); if (mg > 0.3) { g.fillStyle = col; g.fillRect(hx - w / 2, hy + 48, w, hh - 3); } if (mg > 0.45) { g.fillStyle = GBC.EYE2[ph]; g.fillRect(hx - round(w * 0.32), hy + 50, round(w * 0.64), hh - 6); } if (mg > 0.8) { g.fillStyle = '#ffffff'; g.fillRect(hx - round(w * 0.16) - (fl ? 2 : 0), hy + 51, round(w * 0.32) + (fl ? 4 : 0), hh - 8); } }
  g.drawImage(sp.jaw, hx - 50, hy + 34 + jw); g.drawImage(gbWl('head'), hx - 55, hy - 50);
  if (mg > 0.3 && lit) gbcAdd(() => { g.globalAlpha = firing ? (fl ? 0.55 : 0.4) : mg * 0.35; g.drawImage(sp.jaw, hx - 50, hy + 34 + jw); g.globalAlpha *= 0.5; g.drawImage(gbWl('head'), 0, 70, 110, 42, hx - 55, hy + 20, 110, 42); });
  if (GB.pn.head.flash > 0 || (hot && S.flash > 0)) gbcAdd(() => { g.globalAlpha = 0.55; g.drawImage(gbWl('head'), hx - 55, hy - 50); g.drawImage(sp.jaw, hx - 50, hy + 34 + jw); });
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
  for (const a of arms) { const h = a[6]; gbLimb(sp.fa, a[2], a[3], a[4], a[5], h.s < 0, 20); gbcLit(a[2], a[3], a[4], a[5], 17.5, 15, 0.06, 0.9); if (GB.pn[h.pn].flash > 0) gbcAdd(() => { g.globalAlpha = 0.5; gbLimb(sp.fa, a[2], a[3], a[4], a[5], h.s < 0, 20); });
    g.drawImage(sp.elbow, round(a[2]) - 25, round(a[3]) - 25); const ux = a[4] - a[2], uy = a[5] - a[3], d = hypot(ux, uy) || 1, wx = a[4] - ux / d * 12, wy = a[5] - uy / d * 12 + 12; gbChainLive(wx, wy, wx + sin(h.ca) * 18, wy + cos(h.ca) * 18, 0, false, 0); }
  /* what the fight leaves on the floor */
  for (const d of C.decals) { const X = round(zx + d.x - cx), n = d.sm ? 3 : 6; if (d.t < 1 && (floor(t * 10) & 1)) continue; g.fillStyle = '#05060e'; for (let i = 0; i < n; i++) { const k = hash(d.x | 0, i), s = i & 1 ? 1 : -1, l = round((d.sm ? 5 : 9) + k * (d.sm ? 6 : 16)); g.fillRect(X + (s > 0 ? 2 : -l - 2), GY - 1 - (i % 3), l, 1); g.fillRect(X + s * (l + 2) - 1, GY - 3 - (i % 3), 2, 2); } g.fillRect(X - 3, GY - 3, 6, 3); }
  for (const s of C.scorch) { g.fillStyle = s.t < 0.2 ? '#ffffff' : s.t < 0.7 ? '#ffd27a' : s.t < 1.5 ? '#ff7a2a' : s.t < 2.8 ? '#a8300c' : '#2a0a0a'; g.fillRect(round(zx + s.x - cx) - 1, GY - 2, 4, 2); if (s.t < 1.5 && hash(s.x | 0, floor(t * 12)) > 0.7) g.fillRect(round(zx + s.x - cx), GY - 4, 1, 2); }
  g.drawImage(sp.rubble, X0, GY - 18);
}
function gbcRock(X, Y, r) { const S = GBR[0]; X = round(X); Y = round(Y); g.fillStyle = S[0]; g.fillRect(X - 8, Y - 12, 16, 13); g.fillRect(X - 6, Y - 14, 11, 2); g.fillStyle = S[3]; g.fillRect(X - 7, Y - 11, 14, 11); g.fillRect(X - 5, Y - 13, 9, 2); g.fillStyle = S[5]; g.fillRect(X - 7, Y - 11, 8, 4); g.fillRect(X - 5, Y - 13, 6, 2); g.fillStyle = S[7]; g.fillRect(X - 6, Y - 11, 4, 1); g.fillStyle = S[1]; g.fillRect(X + 2, Y - 5, 5, 5); g.fillRect(X - 2 + (r | 0) % 3, Y - 8, 1, 5); }
function gbcBand(x0, x1, y, dir, c0, c1) { const t = GB.rt, on = floor(t * 12) & 1; g.fillStyle = '#1a0204'; g.fillRect(x0, y - 4, x1 - x0, 5); g.fillStyle = on ? c0 : c1; g.fillRect(x0, y - 3, x1 - x0, 3); g.fillStyle = on ? c1 : '#ffffff'; g.fillRect(x0, y - 2, x1 - x0, 1);
  for (let x = x0 + ((t * 140 * dir) % 28 + 28) % 28; x < x1; x += 28) { gbChev(x + 1, y - 9, dir, '#1a0204'); gbChev(x, y - 9, dir, on ? '#ffd27a' : '#ff3a2a'); } }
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
  if (a && a.type === 'beam') { const B = gbcBeamEnd(C, a.x), m = B[0], e = B[1];
    if (a.st === 'tele') { const u = a.t / a.T, rem = a.T - a.t, w = u < 0.4 ? 1 : u < 0.8 ? 2 : 3; gbtRake(X0, X0 + 472, GY, a.dir, u, rem, 2, 11); if (u > 0.12 && (u > 0.8 || on)) { line(g, m[0] - cx, m[1], e[0] - cx, e[1], GBT.P[2][0], w + 2); line(g, m[0] - cx, m[1], e[0] - cx, e[1], rem < GBT.NOW ? '#ffffff' : GBT.P[2][w], w); } gbtMark(round(e[0] - cx), e[1], 9, u, rem, 2, 12); }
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
function gbmTorso() {
  const S = gbScene(320, 170), cx = 160, m = (s, u) => cx + s * u, A = (mt, sd, o) => S.add(mt, 0, 0, 320, 170, sd, o), Bu = GBM[0], Le = GBM[1], Ro = GBM[2], Ir = GBM[3], Wo = GBM[4];
  A(0, (x, y) => { const u = abs(x - cx), top = 44 + u * 0.2, hw = 124 - max(0, y - 80) * 0.22; return max(top - y, u - hw) * 0.92; }, { zf: (x, y, d) => min(d, 9) + sin(x * 0.42 + sin(y * 0.1) * 1.6) * 0.8 });
  A(0, gbBox(cx, 34, 24, 14, 5), { zf: (x, y, d) => 6 + min(d, 5) + sin(x * 0.7) * 0.7 });
  /* the gallows beam across his shoulders, bracketed and lashed on */
  A(4, gbBox(cx, 42, 152, 7.5, 2), { zf: (x, y, d) => 9 + min(d, 3) + (fbm(x * 0.05, y * 0.9) - 0.5) * 2.2 }); for (const s of [-1, 1]) { A(3, gbBox(m(s, 62), 42, 4, 9.5, 1), { bev: 2, zb: 13 }); A(2, gbBox(m(s, 118), 42, 7, 9.5, 3), { zf: (x, y, d) => 13 + min(d, 3) + ((x + y * 0.5) % 4 < 2 ? 0.9 : 0) }); A(4, gbCap(m(s, 150), 42, m(s, 132), 60, 4, 3.5), { bev: 3, zb: 6 }); }
  /* leather mantle and apron */
  for (const s of [-1, 1]) A(1, gbCap(m(s, 22), 58, m(s, 112), 72, 14, 12), { bev: 6, zb: 11 });
  A(1, (x, y) => max(abs(x - cx) - (60 - (y - 66) * 0.13), 66 - y, y - 171), { zf: (x, y, d) => 13 + min(d, 4) + sin(y * 0.3 + x * 0.05) * 0.5 });
  A(2, gbCap(m(-1, 58), 68, m(1, 42), 156, 3.6, 3.6), { bev: 2.5, zb: 18 }); A(2, gbCap(m(1, 58), 68, m(-1, 42), 156, 3.6, 3.6), { bev: 2.5, zb: 18.5 });
  A(3, gbBB((x, y) => abs(hypot(x - cx, y - 112) - 8) - 2.6, cx - 11, 101, cx + 11, 123), { bev: 2, zb: 21 });
  /* oak roots grip the flanks like ribs */
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const id = ++S.k, P = [[124 - k * 5, 92 + k * 22], [96, 84 + k * 22], [58, 100 + k * 22]], B = t => [(1 - t) * (1 - t) * P[0][0] + 2 * t * (1 - t) * P[1][0] + t * t * P[2][0], (1 - t) * (1 - t) * P[0][1] + 2 * t * (1 - t) * P[1][1] + t * t * P[2][1]];
      for (let i = 0; i < 8; i++) { const a = B(i / 8), b = B((i + 1) / 8); A(4, gbCap(m(s, a[0]), a[1], m(s, b[0]), b[1], 6.5 - i * 0.55, 6.5 - (i + 1) * 0.55), { bev: 4, zb: 15, id }); } if (k < 2) A(4, gbCirc(m(s, 100 + k * 6), 88 + k * 22, 4.5), { bev: 3, zb: 18 }); }
  A(2, gbBox(cx, 160, 74, 3.6, 2), { zf: (x, y, d) => 19 + min(d, 2.5) + ((x + y) % 4 < 2 ? 0.8 : 0) });
  const c = gbShade(S, { ramps: GBM, k: 0.26, amb: 0.42, tf: 0.14, ulc: GBC_WARM, ul: (x, y) => 1.5 * exp(-hypot(x - cx, y - 128) / 34), grad: (x, y, mt) => -0.14 * gbSm((y - 100) / 70) - 0.08 * gbSm((abs(x - cx) - 96) / 40) + (mt === 1 ? (fbm(x * 0.06 + 9, y * 0.06) - 0.5) * 0.22 : 0) }), X = c.getContext('2d');
  gbmStitch(X, cx - 57, 70, cx - 47, 166, Ro[2], Ro[5]); gbmStitch(X, cx + 57, 70, cx + 47, 166, Ro[2], Ro[5]);
  for (const s of [-1, 1]) { for (let x = 26; x < 112; x += 9) { const y = 66 + (x - 22) * 0.16 + 13; gbPx(X, m(s, x) - 1, y, 3, 3 + (x * 7 % 5), Le[1]); gbPx(X, m(s, x), y - 3, 2, 2, Ir[6]); } gbPx(X, m(s, 62) - 1, 37, 2, 2, Ir[7]); gbPx(X, m(s, 62) - 1, 46, 2, 2, Ir[7]); }
  for (let x = 18; x < 302; x += 23) { gbPx(X, x, 37 + (x % 3), 1, 9, Wo[1]); gbPx(X, x + 9, 44, 5, 1, Wo[1]); }
  /* trophies on the belt: skulls of the ones he hanged */
  for (let i = 0; i < 5; i++) { const x = cx - 62 + i * 29 + (i & 1) * 3, y = 164; gbPx(X, x + 2, 160, 1, 4, Ro[2]); gbPx(X, x - 1, y - 1, 7, 7, Ro[0]); gbPx(X, x, y, 5, 5, Ro[5]); gbPx(X, x, y, 5, 2, Ro[7]); gbPx(X, x + 1, y + 2, 1, 1, Ro[0]); gbPx(X, x + 3, y + 2, 1, 1, Ro[0]); }
  return c;
}
function gbmHead() {
  const S = gbScene(110, 116), cx = 55, A = (mt, sd, o) => S.add(mt, 0, 0, 110, 116, sd, o), Bu = GBM[0], Ro = GBM[2], Le = GBM[1];
  const body = (x, y) => min(gbEll(cx, 50, 38, 42)(x, y), gbBox(cx, 74, 34, 26, 15)(x, y)), drape = (x, y) => sqrt(max(0, 1 - ((x - cx) / 41) ** 2)) * 15 + sin(x * 0.5 + sin(y * 0.11) * 1.7) * 1.1 + sin(x * 0.21 + y * 0.07) * 0.8;
  const rot = (ex, ey, rx, ry, an) => { const ca = cos(an), sa = sin(an); return gbBB((x, y) => { const u = (x - ex) * ca + (y - ey) * sa, v = -(x - ex) * sa + (y - ey) * ca; return (hypot(u / rx, v / ry) - 1) * min(rx, ry) + (fbm(x * 0.5, y * 0.5) - 0.5) * 1.6; }, ex - rx - 3, ey - rx - 3, ex + rx + 3, ey + rx + 3); };
  /* the tied corners of the sack */
  A(0, gbCap(cx - 24, 18, cx - 40, 3, 6.5, 3), { bev: 3.5, zb: 2 }); A(0, gbCap(cx + 22, 16, cx + 42, 6, 6.5, 3), { bev: 3.5, zb: 2 }); A(2, gbBox(cx - 28, 15, 5, 2.6, 1.5), { bev: 2, zb: 8 }); A(2, gbBox(cx + 27, 14, 5, 2.6, 1.5), { bev: 2, zb: 8 });
  A(0, gbBB(body, 14, 6, 96, 102), { zf: drape });
  A(0, gbCap(cx - 31, 43, cx + 31, 41, 5.5, 5.5), { zf: (x, y, d) => drape(x, y) + min(d, 4) * 0.9 });
  A(0, rot(cx - 15, 57, 12, 9, 0.25), { zf: (x, y, d) => drape(x, y) - min(d, 5) * 1.3 }); A(5, rot(cx - 15, 58, 8.5, 5.4, 0.25));
  A(0, rot(cx + 17, 58, 10, 7.5, -0.2), { zf: (x, y, d) => drape(x, y) - min(d, 4) * 1.3 }); A(5, rot(cx + 17, 59, 6.4, 4.2, -0.2));
  A(1, gbBox(cx + 24, 30, 9, 8, 1), { zf: (x, y, d) => drape(x, y) + 1.2 }); A(1, gbBox(cx - 26, 78, 7, 9, 1), { zf: (x, y, d) => drape(x, y) + 1.2 });
  A(5, gbCap(cx - 19, 84, cx + 15, 82, 1.5, 2.3));
  /* the noose that holds the hood on: three turns of rope and the knot */
  for (let i = 0; i < 3; i++) A(2, gbBox(cx, 98 + i * 5.2, 36 - i * 2, 3.6, 3.5), { zf: (x, y, d) => 18 + i + min(d, 3) + ((x + y * 1.4) % 5 < 2.2 ? 0.9 : 0) });
  A(2, gbBox(cx - 33, 103, 7, 10, 3), { zf: (x, y, d) => 22 + min(d, 3) + (y % 4 < 2 ? 0.9 : 0) });
  const c = gbShade(S, { ramps: GBM, k: 0.34, amb: 0.43, tf: 0.2, ulc: GBC_WARM, ul: (x, y) => y > 84 ? 0.9 : 0.12, grad: (x, y, mt) => mt === 0 ? (fbm(x * 0.07 + 3, y * 0.05) - 0.5) * 0.16 - 0.1 * gbSm((y - 66) / 40) : 0 }), X = c.getContext('2d');
  const ins = (x, y) => S.mat[round(y) * 110 + round(x)] === 0;
  /* weave, seam, stitches, old stains */
  for (let y = 10; y < 96; y += 3) for (let x = 16 + (y % 6 ? 0 : 2); x < 96; x += 4) if (ins(x, y) && hash(x, y) < 0.3) gbPx(X, x, y, 1, 1, Bu[2]);
  for (let y = 10; y < 96; y++) { const x = cx + 5 + round(sin(y * 0.13) * 2); if (ins(x, y)) { gbPx(X, x, y, 1, 1, Bu[1]); if (y % 5 === 0) { gbPx(X, x - 2, y, 5, 1, Ro[5]); gbPx(X, x - 2, y + 1, 1, 1, Ro[2]); } } }
  for (let x = cx - 19; x < cx + 16; x += 5) { gbPx(X, x, 79, 1, 8, Ro[5]); gbPx(X, x + 1, 80, 1, 6, Ro[2]); }
  gbmStitch(X, cx + 15, 22, cx + 33, 22, Ro[2], Ro[5]); gbmStitch(X, cx + 15, 38, cx + 33, 38, Ro[2], Ro[5]); gbmStitch(X, cx - 33, 70, cx - 19, 70, Ro[2], Ro[5]);
  for (let i = 0; i < 70; i++) { const x = cx - 30 + hash(i, 61) * 40, y = 62 + hash(i, 62) * 34; if (ins(x, y) && fbm(x * 0.12, y * 0.12) > 0.52) gbPx(X, x, y, 1, 1 + (i & 1), i % 3 ? '#3a1410' : '#5a1c14'); }
  for (let y = 62; y < 96; y++) for (const ex of [cx - 15, cx + 17]) { const x = ex + round(sin(y * 0.3) * 1.2); if (y < 62 + 10 + hash(ex, 5) * 22 && ins(x, y)) gbPx(X, x, y, 1, 1, Bu[1]); }
  return c;
}
/* shoulder: a studded leather pauldron with the stump of a gallows post lashed to it */
function gbmCap(s) { const S = gbScene(104, 100), px = 52, A = (mt, sd, o) => S.add(mt, 0, 0, 104, 100, sd, o), Ir = GBM[3], Ro = GBM[2], Wo = GBM[4];
  A(4, gbCap(px - s * 2, 60, px - s * 12, 6, 6.5, 5), { zf: (x, y, d) => 4 + min(d, 4) + (fbm(x * 0.9, y * 0.06) - 0.5) * 2 }); A(4, gbCap(px - s * 11, 12, px + s * 22, 9, 4, 3.2), { bev: 3, zb: 5 }); A(4, gbCap(px - s * 9, 30, px + s * 10, 11, 2.6, 2.6), { bev: 2, zb: 3 });
  A(1, gbCirc(px, 70, 31), { zf: (x, y) => 6 + sqrt(max(0, 1 - (hypot(x - px, y - 70) / 33) ** 2)) * 12 });
  A(1, gbBB((x, y) => max(abs(hypot(x - px, y - 70) - 22) - 5, 66 - y), px - 29, 64, px + 29, 100), { zf: (x, y) => 9 + sqrt(max(0, 1 - (hypot(x - px, y - 70) / 33) ** 2)) * 12 });
  A(3, gbBB((x, y) => max(abs(hypot(x - px, y - 70) - 29.5) - 2, 52 - y), px - 33, 50, px + 33, 100), { zf: (x, y) => 10 + sqrt(max(0, 1 - (hypot(x - px, y - 70) / 34) ** 2)) * 10 });
  A(1, gbBB((x, y) => max(hypot(x - px, y - 70) - 31, abs(y - 58 - abs(x - px) * 0.25) - 4), px - 31, 44, px + 31, 70), { zf: (x, y) => 9.5 + sqrt(max(0, 1 - (hypot(x - px, y - 70) / 33) ** 2)) * 12 });
  const c = gbShade(S, { ramps: GBM, k: 0.26, amb: 0.43, ulc: GBC_WARM, ul: (x, y) => 0.4 * max(0, (y - 74) / 26), grad: (x, y, mt) => -0.1 * gbSm((y - 74) / 26) + (mt === 1 ? (fbm(x * 0.07, y * 0.07 + 4) - 0.5) * 0.2 : 0) }), X = c.getContext('2d');
  for (let a = -2.9; a < -0.2; a += 0.34) { const x = px + cos(a) * 25, y = 70 + sin(a) * 25; gbPx(X, x - 1, y - 1, 3, 3, Ir[1]); gbPx(X, x - 1, y - 1, 2, 2, Ir[7]); }
  gbPx(X, px + s * 20, 8, 3, 3, Ir[5]); line(X, px - s * 12, 8, px - s * 9, 3, Wo[6]); line(X, px - s * 14, 9, px - s * 16, 4, Wo[5]); line(X, px - s * 10, 9, px - s * 6, 5, Wo[4]);
  if (s < 0) { /* a crow that will not leave */ const bx = px + 6, by = 0; gbPx(X, bx, by + 2, 7, 5, '#05060a'); gbPx(X, bx + 5, by, 4, 4, '#05060a'); gbPx(X, bx + 9, by + 2, 3, 1, '#3a4640'); gbPx(X, bx - 3, by + 4, 4, 2, '#05060a'); gbPx(X, bx + 7, by + 1, 1, 1, '#ffd27a'); gbPx(X, bx + 1, by + 3, 4, 1, '#1e2132'); }
  return c; }
function gbmArm(fore) { const w = 192, h = fore ? 46 : 54, cy = h / 2, r0 = fore ? 17.5 : 22, r1 = fore ? 15 : 18.5, S = gbScene(w, h), rr = x => r0 + (r1 - r0) * clamp((x - 20) / 152, 0, 1), cyl = (x, y, r) => sqrt(max(0, 1 - ((y - cy) / (r + 2)) ** 2)) * 5, A = (mt, sd, o) => S.add(mt, 0, 0, w, h, sd, o), nd = 5, x1 = fore ? 160 : 172, dl = (x1 - 20) / nd, tone = [];
  for (let i = 0; i < nd; i++) { const xa = 20 + i * dl, r = rr(xa + dl / 2) + (i & 1 ? -1.2 : 0.8); tone[S.k + 1] = (hash(i, fore ? 12 : 11) - 0.5) * 0.1; A(fore ? 1 : 0, gbBox(xa + dl / 2, cy, dl / 2 + 0.6, r, 4), { zf: (x, y) => cyl(x, y, r) + (fore ? 0 : sin(x * 0.6 + sin(y * 0.3) * 1.5) * 1.6) }); }
  for (const i of fore ? [] : [1, 2, 4]) { const bx = 20 + i * dl; A(fore ? 3 : 2, gbBox(bx, cy, fore ? 3.2 : 2.6, rr(bx) + 1.4, 1.5), { zf: (x, y) => cyl(x, y, rr(x) + 2) + 2 + (fore ? 0 : ((x * 2 + y) % 4 < 2 ? 0.8 : 0)) }); }
  if (fore) { for (let k = 0; k < 7; k++) A(2, gbCap(30 + k * 19, cy - rr(30 + k * 19) - 1, 41 + k * 19, cy + rr(41 + k * 19) + 1, 2.3, 2.3), { zf: (x, y) => cyl(x, y, rr(x) + 2) + 2 + ((x + y) % 4 < 2 ? 0.7 : 0) }); for (let k = 0; k < 3; k++) A(2, gbBox(160 + k * 4.6, cy, 2.5, rr(165) + 2.5 - k * 0.6, 2), { zf: (x, y) => cyl(x, y, rr(x) + 3) + 3 + (y % 4 < 2 ? 0.8 : 0) }); A(0, gbBox(22, cy, 5, r0 + 2, 2), { zf: (x, y) => cyl(x, y, r0 + 2) + 1.5 + sin(y * 0.9) * 0.8 }); }
  const c = gbShade(S, { ramps: GBM, head: 1, k: fore ? 0.03 : 0.05, amb: fore ? 0.37 : 0.27, dit: 0.6, tex: 0.9, grad: (x, y) => tone[S.id[y * w + x]] || 0 }), X = c.getContext('2d'), M = GBM[fore ? 1 : 0];
  for (let i = 1; i < nd; i++) if (!fore && i === 3) gbPx(X, round(20 + i * dl), cy - rr(20 + i * dl) + 2, 1, round(rr(20 + i * dl) * 2 - 4), M[1]);
  if (fore) { gbmStitch(X, 50, cy - 3, 150, cy + 2, GBM[2][1], GBM[2][4]); }
  else { gbmStitch(X, 46, cy - 16, 46, cy + 16, GBM[2][2], GBM[2][5]); gbPx(X, 132, cy - 8, 12, 10, M[1]); gbPx(X, 133, cy - 7, 10, 8, GBM[1][4]); gbPx(X, 133, cy - 7, 10, 1, GBM[1][6]); line(X, 150, cy - 14, 158, cy - 4, M[1]); line(X, 28, cy + 4, 36, cy + 14, M[1]); }
  return c; }
function gbmElbow() { const S = gbScene(50, 50), A = (mt, sd, o) => S.add(mt, 0, 0, 50, 50, sd, o), dome = k => (x, y) => sqrt(max(0, 1 - (hypot(x - 25, y - 25) / (23 + k)) ** 2)) * 12 + k * 2; A(1, gbCirc(25, 25, 22), { zf: dome(0) });
  A(2, (x, y) => max(hypot(x - 25, y - 25) - 23, abs(y - 25 - (x - 25) * 0.3) - 3), { zf: (x, y) => dome(1)(x, y) + ((x + y) % 4 < 2 ? 0.8 : 0) }); A(2, (x, y) => max(hypot(x - 25, y - 25) - 23, abs(y - 25 + (x - 25) * 0.3) - 3), { zf: (x, y) => dome(1)(x, y) + 0.4 + ((x - y + 40) % 4 < 2 ? 0.8 : 0) }); A(3, gbCirc(25, 25, 5.5), { bev: 3, zb: 16 });
  const c = gbShade(S, { ramps: GBM, k: 0.3, amb: 0.42 }), X = c.getContext('2d'); gbPx(X, 24, 24, 2, 2, GBM[3][8]); return c; }
/* the blade: a crescent of pitted iron under an oak yoke, hung on a chain. Its top centre is the point the chain holds */
function gbmBladeSpr() { const w = 96, h = 70, cx = 48, S = gbScene(w, h), A = (mt, sd, o) => S.add(mt, 0, 0, w, h, sd, o), Ir = GBM[3], Wo = GBM[4];
  A(3, (x, y) => max(hypot(x - cx, y + 2) - 68, -(hypot(x - cx, y + 34) - 66), 26 - y, abs(x - cx) - 46), { zf: (x, y, d) => 2 + min(d, 7) * 0.9 + (fbm(x * 0.3, y * 0.3) - 0.5) * 1.2 });
  A(4, gbBox(cx, 27, 32, 7, 2), { zf: (x, y, d) => 9 + min(d, 3) + (fbm(x * 0.05, y * 0.9) - 0.5) * 2 }); for (const s of [-1, 1]) A(3, gbBox(cx + s * 22, 27, 3.5, 9, 1), { bev: 2, zb: 13 });
  A(3, gbBox(cx, 13, 4.5, 9, 1.5), { bev: 2.5, zb: 8 }); A(3, gbBB((x, y) => abs(hypot(x - cx, y - 6) - 5) - 2.2, cx - 8, 0, cx + 8, 14), { bev: 2, zb: 10 });
  const c = gbShade(S, { ramps: GBM, head: 1, k: 0.045, amb: 0.3, dit: 0.7, tex: 1.3 }), X = c.getContext('2d');
  /* the edge, honed bright; notches; old blood */
  for (let x = 2; x < w - 2; x++) { const dy = 68 * 68 - (x - cx) * (x - cx); if (dy <= 0) continue; const y = floor(sqrt(dy) - 2) - 1; if (S.mat[y * w + x] !== 3) continue; const nt = hash(x, 71) < 0.08; gbPx(X, x, y - 1, 1, 2, nt ? Ir[1] : Ir[8]); gbPx(X, x, y - 3, 1, 2, Ir[6]); if (hash(x, 72) < 0.5) gbPx(X, x, y - 5, 1, 1, Ir[5]); }
  for (let i = 0; i < 160; i++) { const x = 10 + hash(i, 73) * 44, y = 36 + hash(i, 74) * 30; if (S.mat[floor(y) * w + floor(x)] === 3 && fbm(x * 0.1, y * 0.1 + 7) > 0.48) gbPx(X, x, y, 1, 1 + (i & 1), i % 3 ? '#4a1410' : '#7a2018'); }
  for (let i = 0; i < 50; i++) { const x = 50 + hash(i, 75) * 40, y = 34 + hash(i, 76) * 30; if (S.mat[floor(y) * w + floor(x)] === 3) gbPx(X, x, y, 1, 1, '#5a3a20'); }
  for (const s of [-1, 1]) { gbPx(X, cx + s * 22 - 1, 22, 2, 2, Ir[8]); gbPx(X, cx + s * 22 - 1, 31, 2, 2, Ir[8]); } for (let x = cx - 28; x < cx + 28; x += 11) gbPx(X, x, 23 + (x % 3), 1, 8, Wo[1]);
  return c; }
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

/* his hands: stitched hide mitts bound with rope, iron studs on the knuckles, the dead fingertips bare */
function gbmHand(pose) { const S = gbScene(64, 58), A = (m, sd, o) => S.add(m, 0, 0, 64, 58, sd, o), dome = (m, x, y, r, zb) => A(m, gbCirc(x, y, r), { zf: (px, py) => zb + sqrt(max(0, 1 - (hypot(px - x, py - y) / (r + 1)) ** 2)) * 4 }), tw = (x, y, d) => min(d, 2.5) + ((x + y) % 4 < 2 ? 0.8 : 0);
  A(1, gbBox(32, 6, 20, 5, 2), { zf: (x, y, d) => 5 + min(d, 3) + sin(x * 0.9) * 0.8 });
  if (pose === 'fist') { A(1, (x, y) => gbBox(32, 29, 27 - (y < 22 ? (22 - y) * 0.5 : 0), 20, 9)(x, y), { zf: (x, y, d) => min(d, 6) + sin(x * 0.5 + y * 0.2) * 0.5 }); A(2, gbCap(7, 19, 57, 23, 2.8, 2.8), { zf: (x, y, d) => 9 + tw(x, y, d) }); A(2, gbCap(6, 27, 58, 30, 2.8, 2.8), { zf: (x, y, d) => 9.5 + tw(x, y, d) });
    for (let k = 0; k < 4; k++) { const fx = 11.5 + k * 13.7; A(1, gbBox(fx, 44, 6.2, 11, 4), { bev: 4, zb: 5 + (k === 1 || k === 2 ? 1 : 0) }); dome(1, fx, 35, 6.4, 10); dome(3, fx, 35, 2.6, 15); } A(1, gbCap(6, 37, 22, 43, 5.6, 4.8), { bev: 4, zb: 14 }); A(2, gbCap(24, 44, 30, 45, 3.8, 3), { bev: 3, zb: 14 }); }
  else { A(1, (x, y) => gbBox(32, 22, 22 + (y - 10) * 0.2, 14, 7)(x, y), { zf: (x, y, d) => min(d, 6) + sin(x * 0.5 + y * 0.2) * 0.5 }); for (const [x0, x1] of [[9, 25], [23, 41], [39, 56]]) A(2, gbCap(x0, 11, x1, 33, 2.5, 2.5), { zf: (x, y, d) => 8 + tw(x, y, d) });
    for (let k = 0; k < 4; k++) { const fx = 11 + k * 14, sp = (k - 1.5) * (pose === 'open' ? 1.3 : 0.2);
      if (pose === 'open') { A(1, gbCap(fx, 36, fx + sp, 44, 5.4, 4.8), { bev: 4, zb: 4 + (k & 1) }); A(2, gbCap(fx + sp, 46, fx + sp * 1.8, 55, 3.6, 2.2), { bev: 3, zb: 2 + (k & 1) }); }
      else { A(2, gbBox(fx, 47, 3.8, 3.6, 2), { bev: 2, zb: 1 }); A(1, gbCap(fx, 36, fx, 42.5, 5.6, 5.2), { bev: 4, zb: 5 + (k & 1) }); }
      dome(1, fx, 35, 6, 9); dome(3, fx, 35, 2.4, 14); }
    if (pose === 'open') { A(1, gbCap(6, 25, 3.5, 36, 5, 4.2), { bev: 3, zb: 2 }); A(2, gbCap(3.5, 38, 2.5, 46, 3.2, 2), { bev: 2.5, zb: 1.5 }); } else { A(1, gbCap(6, 26, 10, 37, 5, 4.4), { bev: 3, zb: 9 }); A(2, gbCap(11, 39, 14, 44, 3.2, 2.4), { bev: 2.5, zb: 9 }); } }
  const c = gbShade(S, { ramps: GBM, k: 0.26, amb: 0.44, tf: 0.2, ul: (x, y) => y > 44 ? 0.6 : 0.15, ulc: GBC_WARM, grad: (x, y, m) => m === 1 ? (fbm(x * 0.09, y * 0.09 + 2) - 0.5) * 0.2 : m === 2 && y > 44 ? -0.12 : 0 }), X = c.getContext('2d'), Le = GBM[1], Ro = GBM[2];
  gbmStitch(X, 14, 6, 50, 6, Ro[2], Ro[5]); if (pose === 'open') for (let k = 0; k < 4; k++) { const fx = 11 + k * 14 + (k - 1.5) * 2.3; gbPx(X, fx - 1, 54, 3, 2, '#12100c'); gbPx(X, fx - 2, 45, 5, 1, Le[1]); } else if (pose === 'fist') { for (let k = 0; k < 4; k++) gbPx(X, 7 + k * 13.7, 47, 9, 1, Le[1]); gbmStitch(X, 12, 12, 52, 12, Ro[2], Ro[4]); } else for (let k = 0; k < 4; k++) gbPx(X, 8 + k * 14, 44, 7, 1, Le[1]);
  return c; }

/* the executioner coming apart: lv 1 after the first third, lv 2 after the second */
function gbmHeadW(img, lv) { const B = GBM[0], Bo = GBM[2]; return gbWreck(img, X => {
    gbwRip(X, [[24, 18], [31, 33], [27, 50], [33, 62]], 4, '#05070a', B[7], 3); for (const [x, y] of [[44, 84], [52, 86], [66, 85]]) { gbPx(X, x, y, 2, 3, '#05070a'); gbPx(X, x - 1, y + 3, 1, 2, Bo[6]); }
    gbwCrack(X, 80, 16, 92, 40, 5, B[1], B[6], 0);
    if (lv > 1) { gbwHole(X, 73, 60, 13, 11, 7, '#05070a', B[7]); for (let a = 0; a < 7; a++) gbPx(X, 73 + round(cos(a * 0.9 + 2.4) * 11), 60 + round(sin(a * 0.9 + 2.4) * 9), 2, 2, Bo[a & 1 ? 5 : 7]);
      gbwRip(X, [[40, 78], [52, 90], [66, 92], [76, 82]], 6, '#05070a', B[7], 11); for (let i = 0; i < 6; i++) { gbPx(X, 46 + i * 5, 85 + (i & 1), 3, 4, Bo[7]); gbPx(X, 46 + i * 5, 85 + (i & 1), 1, 4, Bo[4]); }
      for (let i = 0; i < 46; i++) { const x = 20 + hash(i, 61) * 70, y = 8 + hash(i, 62) * 30; gbPx(X, x, y, 1 + (hash(i, 63) < 0.3), 1, hash(i, 64) < 0.2 ? '#c8642a' : '#0a0c0a'); } } }); }
function gbmTorsoW(img, lv) { const L = GBM[1], B = GBM[0], Ro = GBM[2]; return gbWreck(img, X => {
    gbwRip(X, [[118, 96], [132, 118], [128, 140]], 4, '#05070a', L[7], 21); gbwRip(X, [[196, 88], [186, 104], [192, 124]], 3, '#05070a', L[7], 22); gbwCrack(X, 60, 98, 84, 130, 23, B[1], B[6]);
    for (let i = 0; i < 7; i++) { const x = 122 + i * 12 + (i & 1) * 3, l = 5 + round(hash(i, 24) * 9); gbPx(X, x, 74, 1, l, Ro[6]); gbPx(X, x + 1, 74, 1, l - 2, Ro[3]); gbPx(X, x - 1, 74 + l, 3, 1, Ro[7]); }
    if (lv > 1) { gbwRip(X, [[150, 100], [164, 124], [158, 150], [168, 166]], 6, '#05070a', L[7], 25); gbwRip(X, [[236, 96], [250, 120], [244, 148]], 4, '#05070a', B[7], 26); gbwRip(X, [[72, 120], [60, 140], [70, 160]], 4, '#05070a', B[7], 27);
      for (const [x, y, r] of [[100, 132, 7], [216, 140, 6], [142, 156, 5]]) { gbwHole(X, x, y, r, r - 1, x, '#05070a', '#3a1c0c'); gbPx(X, x - r + 1, y + r - 2, 2, 1, '#ff7a2a'); gbPx(X, x + r - 3, y - r + 2, 1, 1, '#ffb04a'); gbPx(X, x + 1, y + r - 1, 1, 1, '#c8642a'); } } }); }
function gbmCapW(img, lv, s) { const L = GBM[1], I = GBM[3]; return gbWreck(img, X => { gbwCrack(X, 52 - s * 20, 34, 52 + s * 8, 70, 31 + s, L[0], L[7]); for (let i = 0; i < 3; i++) gbPx(X, 30 + i * 17, 40 + (i & 1) * 9, 3, 3, L[1]);
    if (lv > 1) { gbwBite(X, 52 + s * 30, 38, 13, 12, 33 + s, L[0]); gbwCrack(X, 52 + s * 14, 40, 52 - s * 14, 84, 35 + s, L[0], L[7]); gbwRip(X, [[40, 78], [56, 86], [70, 80]], 3, '#05070a', L[7], 36); } }); }

/* ================= HEDENS BÖDEL: the fight =================
   The blade is the heart of it: it swings as a true pendulum that has to be jumped (low) or stood under (high), and it falls like a guillotine.
   Nooses and lightning chase the heroes between the blade's passes. His hands and his lantern are where he can be hurt. */
const GBMC = { EYE: ['#8fe8b8', '#d8f08a', '#ff8a3a'], EYE2: ['#f0fff0', '#ffffd8', '#ffe0a0'], DK: ['#1c5a48', '#5a6a1a', '#8a2a0a'], TH: 1.15, LLO: 236, LHI: 192, PY: -30, HY: 94,
  DECK: [['pend', 'drop', 'noose', 'drop', 'pend', 'noose'], ['pend', 'drop', 'bolt', 'noose', 'pendHi', 'drop', 'bolt', 'pend'], ['pend', 'bolt', 'drop', 'pendHi', 'noose', 'bolt', 'drop', 'pend']],
  GAP: [1.2, 0.9, 0.6], TK: [1, 0.88, 0.75], REST: [1.7, 1.5, 1.25], NP: [2, 3, 4], ND: [1, 2, 2], NN: [3, 4, 5], NB: [3, 4, 5] };
GBDEF.hangman = GBDEF.moor = { name: 'HEDENS BÖDEL', sub: 'HAN SOM HÄNGDE DE SISTA LEVANDE', hp: 190, introT: 4.2, deathT: 6.6, talk: null, plats: [[119, 46, 70]],
  plat(p, x0, y) { const O = GBM[4], I = GBM[3], b = GY - y; for (const sx of [x0 + 5, x0 + p.w - 9]) { g.fillStyle = O[0]; g.fillRect(sx - 1, y + 5, 6, b - 5); g.fillStyle = '#5a3a22'; g.fillRect(sx, y + 5, 4, b - 5); g.fillStyle = '#b58454'; g.fillRect(sx, y + 5, 1, b - 5); g.fillStyle = O[1]; g.fillRect(sx + 3, y + 5, 1, b - 5); }
    line(g, x0 + 8, y + 9, x0 + p.w - 9, GY - 4, O[0], 4); line(g, x0 + 8, y + 9, x0 + p.w - 9, GY - 4, '#5a3a22', 2); line(g, x0 + p.w - 9, y + 9, x0 + 8, GY - 4, O[0], 4); line(g, x0 + p.w - 9, y + 9, x0 + 8, GY - 4, '#3c2616', 2);
    g.fillStyle = O[0]; g.fillRect(x0 - 3, y - 1, p.w + 6, 8); g.fillStyle = '#73492a'; g.fillRect(x0 - 2, y, p.w + 4, 6); g.fillStyle = '#d2a66e'; g.fillRect(x0 - 2, y, p.w + 4, 1); g.fillStyle = '#3c2616'; g.fillRect(x0 - 2, y + 4, p.w + 4, 2); for (let x = x0 + 6; x < x0 + p.w; x += 11) { g.fillStyle = O[1]; g.fillRect(x, y + 1, 1, 5); g.fillStyle = I[6]; g.fillRect(x + 3, y + 2, 1, 1); }
    g.fillStyle = O[0]; g.fillRect(x0 + p.w / 2 - 2, y + 6, 5, 9); g.fillStyle = GBM[2][5]; g.fillRect(x0 + p.w / 2 - 1, y + 6, 3, 8); g.fillRect(x0 + p.w / 2 - 3, y + 14, 7, 1); }, dust: ['#73492a', '#b58454', '#24150d'],
  bake: [s => { const sc = gbmScene(); s.scene = sc.img; s.pts = sc.pts; s.ropes = sc.ropes; }, s => { s.torso = gbmTorso(); }, s => { s.head = gbmHead(); }, s => { s.capL = gbmCap(-1); s.capR = gbmCap(1); }, s => { s.ua = gbmArm(0); }, s => { s.fa = gbmArm(1); },
    s => { s.elbow = gbmElbow(); s.blade = gbmBladeSpr(); s.lan = gbmLantern(); s.hang = [gbmHanged(0), gbmHanged(1)]; }, s => { s.hands = ghSkins(1); }, s => { s.head1 = gbmHeadW(s.head, 1); s.head2 = gbmHeadW(s.head, 2); }, s => { s.torso1 = gbmTorsoW(s.torso, 1); s.torso2 = gbmTorsoW(s.torso, 2); }, s => { for (const k of ['capL', 'capR']) { s[k + '1'] = gbmCapW(s[k], 1, k === 'capL' ? -1 : 1); s[k + '2'] = gbmCapW(s[k], 2, k === 'capL' ? -1 : 1); } }],
  init() { const mkH = s => ({ s, x: s * 196, y: GY + 90, tx: s * 196, ty: GY + 90, k: 5, pose: 'open', fl: s < 0, open: false, restT: 0, busy: 0, ctrl: false, floor: false, ca: 0, cv: 0, mvx: 0, jit: 0, lp: 'open', ct: 0, sl: 0, up: 0, fell: 0, pn: gbPart(s < 0 ? 'handL' : 'handR', 22, 38, 1).gname });
    GB.c = { hands: [mkH(-1), mkH(1)], head: { x: 0, y: 106, vx: 0, vy: 0, tx: 0, ty: 106, tilt: 0, tv: 0, down: 0, landed: 0, pn: gbPart('head', 34, 70, 2).gname }, core: { low: 0, restT: 0, ang: 0, av: 0, gone: 0, pn: gbPart('core', 14, 34, 1.6).gname },
      bl: { px: 0, L: 236, th: 1.12, side: 1, mode: 'rest', gone: 0 }, F: [], fires: [], sway: 0, sv: 0, tsway: 0, dip: 0, dv: 0, rise: 180, eye: 0, eyeK: 0, teye: 0, atk: null, gap: 1.2, deck: [], di: 0, next: '', trans: null, stag: 0, need: GB.S.max * 0.14, stagT: 0, burn: 0, zap: 0, addCd: 6, reveal: 0, sink: 0, boomT: 0, tgtI: 0, last: '',
      decals: [], rings: [], toll: 0, trem: 0, dustT: 1, i0: 0, i1: 0, d0: 0, d1: 0, seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.atk = null; C.F = []; C.fires = []; C.trans = null; C.stagT = 0; C.bl.mode = 'rest'; for (const h of C.hands) { h.ctrl = false; h.restT = 0; h.open = false; } C.core.restT = 0; C.head.down = 0; },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n === 'handL' || n === 'handR') { C.stag += dealt; const h = C.hands[n === 'handL' ? 0 : 1]; h.jit = 0.14; for (let i = 0; i < (heavy ? 9 : 4); i++) part(e.px + rnd(-14, 14), e.py - rnd(8, 40), dir * rnd(20, 120), -rnd(20, 140), rnd(0.4, 0.9), GBM[1][3 + floor(random() * 4)], { g: 620, s: 1 + floor(random() * 2) }); noise(0.12, 300, 0.3); }
    else if (n === 'head') { C.head.vy -= heavy ? 60 : 30; C.head.tv += dir * (heavy ? 1.8 : 0.9); for (let i = 0; i < (heavy ? 12 : 6); i++) part(e.px + rnd(-20, 20), e.py - rnd(20, 70), dir * rnd(10, 90), -rnd(10, 90), rnd(0.5, 1.1), GBM[0][4 + floor(random() * 4)], { g: 300, s: 1 + floor(random() * 2) }); noise(0.15, 180, 0.35); }
    else { C.core.av += dir * (heavy ? 8 : 5); sparks(e.px, e.py - 18, heavy ? 12 : 6, '#ffb04a'); tone(520, 420, 0.25, 0.12, 'triangle'); for (let i = 0; i < 4; i++) part(e.px + rnd(-6, 6), e.py - 18, rnd(-50, 50), -rnd(20, 120), rnd(0.4, 0.8), '#ffd27a', { add: 1, g: 300 }); }
    C.sv += dir * (heavy ? 60 : 24); C.dv += heavy ? 30 : 12; },
  sync() { const S = GB.S; if (S.phase >= 2) plats = plats.filter(p => !p.gb); try { $('boss').textContent = S.phase === 2 ? 'HEDENS BÖDEL · STORMEN' : S.phase === 3 ? 'HEDENS BÖDEL · TRÄDET BRINNER' : 'HEDENS BÖDEL'; } catch (e) { } },
  intro(t, dt) { gbmIntro(t, dt); }, upd(dt) { gbmUpd(dt); }, death(t, dt) { gbmDeath(t, dt); }, back(cx) { gbmBack(cx); }, front(cx) { gbmFront(cx); } };
const gbmLive = C => C.eye > 0.05 ? 1 : 0;
function gbmBreath(C, lag) { return sin(GB.rt * 1.05 - (lag || 0)) * gbmLive(C); }
function gbmShoulder(C, s) { return [GB.zx + s * 104 + C.sway, 132 + (C.slump || 0) * 40 + C.rise + C.dip + gbmBreath(C, 0.3) * 2.2 + s * sin(GB.rt * 0.5) * gbmLive(C)]; }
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
  else if (name === 'drop') { C.atk = { type: 'drop', st: 'tele', t: 0, T: max(0.6, 0.95 * tk), x: clamp(rel, -206, 206), tgi: heroes.indexOf(tg), n: GBMC.ND[ph], hi: -1, L0: 0 }; bl.mode = 'ctl'; tone(140, 80, 0.5, 0.2, 'sawtooth'); }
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
    sfx.roar(); shake = max(shake, 12); slow = max(slow, 0.4); flash = max(flash, 0.15); C.toll = 1; C.dv += 140; const m = gbmHeadPos(C); dmgNum(m[0], max(74, m[1] - 40), 'BRUTEN', '#ffe08a', 1); }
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
        if (a.st === 'tele') { const u = a.t / a.T, k = min(1, dt * 7); if (u < 0.62 && atg && atg.st !== 'dead') a.x = clamp(atg.x + (atg.vx || 0) * 0.12 - zx, -206, 206); bl.px += (a.x - bl.px) * min(1, dt * 9); bl.th += (0 - bl.th) * k; bl.L += (74 - (u > 0.62 ? (u - 0.62) * 40 : 0) - bl.L) * k; C.tsway = a.x * 0.08; C.head.tx = clamp(a.x * 0.1, -18, 18); C.head.ty = HY - 4; if (u > 0.5) C.dv -= dt * 100;
          if (a.t >= a.T) { a.st = 'fall'; a.t = 0; a.L0 = bl.L; bl.px = a.x; bl.th = 0; } }
        else if (a.st === 'fall') { const u = min(1, a.t / 0.13); bl.L = a.L0 + (GY + 4 - GBMC.PY - a.L0) * u * u; if (u >= 1) { const wx = zx + a.x; gbcLandFx(wx, true); gbtHit(wx, GY, 28, 0); C.decals.push({ x: a.x, t: 10 }); C.dv += 150; C.head.vy += 60; for (const s of [-1, 1]) shots.push({ x: wx + s * 26, y: GY - 6, vx: s * 170, vy: 0, life: 1.05, wave: 1 });
            for (const x of lv) if (abs(x.x - wx) < 28 && x.y > GY - 120) gbHurt(x, 24, sign(x.x - wx) || 1, 'drop'); for (const p of props) if (!p.dead && abs(p.x - wx) < 40) { try { hitProp(p, 99, 1, true); } catch (e) { } }
            if (--a.n > 0 && gbcTarget(C)) { a.st = 'lift'; a.t = 0; a.tgi = heroes.indexOf(lv[C.tgtI % lv.length]); }
            else { const fr = gbcFree(C).sort((p, q) => abs(p.s * 100 - a.x) - abs(q.s * 100 - a.x)), h = fr[0]; a.st = 'stuck'; a.t = 0; if (h) { a.hi = C.hands.indexOf(h); h.tx = clamp(a.x + (a.x > h.s * 60 ? -46 : 46), h.s < 0 ? -212 : -90, h.s < 0 ? 90 : 212); h.ty = GY; h.k = 9; h.pose = 'fist'; h.floor = true; h.open = true; h.restT = GBMC.REST[ph] + 0.3; } } } }
        else if (a.st === 'lift') { if (a.t > 0.25) { bl.L += (74 - bl.L) * min(1, dt * 9); } if (a.t > 0.3 && !a.lf) { a.lf = 1; gbcChips(zx + a.x, GY - 2, 8, 90); } if (a.t > 0.7) { a.st = 'tele'; a.t = 0; a.lf = 0; a.T = max(0.55, a.T * 0.85); } }
        else if (a.st === 'stuck') { const h = C.hands[a.hi]; if ((h ? !(h.restT > 0) : a.t > 0.8) && a.t > 0.3) { gbcChips(zx + a.x, GY - 2, 12, 110); dust(zx + a.x, 8); noise(0.3, 200, 0.5); bl.side = a.x > 0 ? 1 : -1; bl.mode = 'rest'; C.atk = null; C.gap = GBMC.GAP[ph]; } } }
      else { const h = C.hands[a.hi]; C.head.tx = 0;
        if (a.st === 'tele') { const u = a.t / a.T; C.head.ty = HY + 6 - u * 20; if (h) { h.x += (h.s * 150 - h.x) * min(1, dt * 7); h.y += (70 - h.y) * min(1, dt * 7); if (u > 0.5) h.pose = 'fist'; } C.trem = max(C.trem, u * 0.5);
          if (a.t >= a.T) { a.st = 'go'; a.t = 0; const n = (a.type === 'noose' ? GBMC.NN : GBMC.NB)[ph]; for (let i = 0; i < n; i++) C.F.push({ k: a.type === 'noose' ? 'n' : 'b', d: i * (a.type === 'noose' ? 0.3 : 0.36), x: 0, warn: 0, w0: a.type === 'noose' ? 0.75 : 0.62, pl: 0, t: 0, sw: gbR() });
            C.dv += 90; if (h) { h.ctrl = false; h.tx = h.x; h.ty = GY; h.k = 14; h.floor = true; h.open = true; h.restT = GBMC.REST[ph] + n * 0.3; } else C.core.restT = 2.4 + n * 0.36; C.toll = 0.5; } }
        else { C.head.ty = HY - 12; if (!C.F.length && a.t > 0.6) { C.atk = null; C.gap = GBMC.GAP[ph] + 0.2; } } } } }
  gbmMove(dt); gbmWorld(dt, C); }
/* nooses and lightning that come down between the swings, and what the lightning leaves burning */
function gbmWorld(dt, C) { const lv = alive(), zx = GB.zx, ph = GB.S.phase - 1;
  for (const f of C.F) { if (!f.pl) { f.d -= dt; if (f.d <= 0) { const tg = gbcTarget(C); if (!tg) { f.dead = 1; continue; } f.pl = 1; f.x = clamp(tg.x - zx + (tg.vx || 0) * 0.22, -224, 224); f.warn = f.w0; if (f.k === 'b') tone(900, 1400, 0.3, 0.05, 'square'); } continue; }
    if (f.warn > 0) { f.warn -= dt; if (f.warn <= 0) { const wx = zx + f.x; f.t = 0.45;
        if (f.k === 'n') { gbtHit(wx, GY, 11, 0); noise(0.15, 700, 0.5, 0.5, 0, 2000); for (const x of lv) if (abs(x.x - wx) < 11 && x.y > GY - 34) gbHurt(x, 16, sign(x.x - wx) || 1, 'noose'); for (let i = 0; i < 5; i++) part(wx + rnd(-4, 4), GY - rnd(10, 40), rnd(-20, 20), -rnd(40, 120), rnd(0.3, 0.6), GBM[2][5], { g: 300 }); }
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
function gbmBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt; if (!C || !sp.scene) return;
  const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, f30 = floor(t * 30), fl = floor(t * 14) & 1;
  gbExtClip(X0);
  const off = round((1 - rv) * 120); gbExtDraw(sp, 'scene', X0, off); g.drawImage(sp.scene, X0, off);
  /* the hanged that still sway, the fire in the boughs once the lightning has been */
  sp.ropes.forEach((r, i) => { const L = [58, 44, 50, 66][i], an = sin(t * 1.1 + i * 1.7) * 0.11 + sin(t * 0.37 + i) * 0.06 + C.sv * 0.0008, x0 = X0 + 236 + r[0], y0 = r[1] + off, x1 = x0 + sin(an) * L, y1 = y0 + cos(an) * L; line(g, x0, y0, x1, y1, GBM[2][3], 1); g.drawImage(sp.hang[i & 1], round(x1) - 8, round(y1) - 2); });
  if (C.burn > 0) { const n = min(sp.pts.length, 26), k = floor(n * C.burn); for (let i = 0; i < k; i++) { const p = sp.pts[floor(i * sp.pts.length / n)], h1 = hash(i, 3); if (C.burn < 1 && hash(i, f30 >> 1) < 0.3) continue; flame(X0 + p[0], p[1] + off - 2, round(1 + h1 * 2.5), '#a8300c', '#ffa03a', '#fff6d8'); } }
  if (C.zap > 0 && (f30 & 1)) { gbmBolt(X0 + 236 + (hash(1, floor(C.zap * 20)) - 0.5) * 120, -4, X0 + 236, 34 + off, f30, true); g.fillStyle = 'rgba(190,232,255,0.12)'; g.fillRect(X0, 0, 472, GY); }
  if (rv < 0.4) return;
  const hp = gbmHeadPos(C), cp = gbmCorePos(C), tr = C.trem > 0.05 ? C.trem : 0, hx = round(hp[0] - cx + (tr ? sin(t * 61) * 1.2 * tr : 0)), hy = round(hp[1] + (tr ? sin(t * 47) * tr : 0)), tx = round(zx - 160 + C.sway - cx), ty = round(68 + (C.slump || 0) * 52 + C.rise + C.dip + gbmBreath(C, 0) * 1.6), wl = GB.stage === 'death' ? 2 : ph, WK = C.wd || {}, lit = C.eye > 0.5, hot = GB.hitT > 0, col = GBMC.EYE[ph], P = GB.pn;
  g.drawImage(sp['torso' + wl] || sp.torso, tx, ty);
  /* nooses that hang from the ends of the beam */
  for (const s of [-1, 1]) { const x0 = tx + 160 + s * 144, y0 = ty + 50, an = sin(t * 1.3 + s) * 0.1 - C.sv * 0.002, x1 = x0 + sin(an) * 26, y1 = y0 + cos(an) * 26; gbmRope(x0, y0, x1, y1, 1); gbmLoop(x1 + sin(an) * 7, y1 + cos(an) * 7, 5, 7, GBM[2][0], GBM[2][5]); }
  const arms = C.hands.map(h => { const sh = gbmShoulder(C, h.s), wr = ghWrist(sp.hands, h), wx = wr[0], wy = wr[1], dx = wx - sh[0], w = gbSm((dx * h.s + 50) / 100), a = enmIK(sh[0], sh[1], wx, wy, 152, 152, h.s), b = enmIK(sh[0], sh[1], wx, wy, 152, 152, -h.s); return [sh[0] - cx, sh[1], gbLerp(b[0], a[0], w) - cx, gbLerp(b[1], a[1], w), wx - cx, wy, h]; });
  for (const a of arms) { gbLimb(sp.ua, a[0], a[1], a[2], a[3], a[6].s < 0, 20); gbcLit(a[0], a[1], a[2], a[3], 22, 18.5, 0.12, 0.92, GBM[0]); }
  for (const a of arms) { const s = a[6].s, X = round(a[0]) - 52, Y = round(a[1]) - 70; g.drawImage(sp[(s < 0 ? 'capL' : 'capR') + wl] || (s < 0 ? sp.capL : sp.capR), X, Y); const x0 = X + 52 + s * 21, y0 = Y + 11, an = sin(t * 1.5 + s * 2) * 0.14 - C.sv * 0.003, x1 = x0 + sin(an) * 20, y1 = y0 + cos(an) * 20; gbmRope(x0, y0, x1, y1, 1); gbmLoop(x1 + sin(an) * 6, y1 + cos(an) * 6, 4, 6, GBM[2][0], GBM[2][5]); }
  /* the hood */
  const tl = abs(C.head.tilt) > 0.012 ? C.head.tilt : 0; g.save(); if (tl) { g.translate(hx, hy + 46); g.rotate(tl); g.translate(-hx, -(hy + 46)); }
  /* when the hood hangs down the sack stretches into a neck */
  { const nx = tx + 160, ny = ty + 44, d = hypot(hx - nx, hy + 30 - ny); if ((C.slump || 0) > 0.15 && d > 26) { const n = floor(d / 8), B = GBM[0]; for (let i = 1; i < n; i++) { const u = i / n, x = round(nx + (hx - nx) * u), y = round(ny + (hy + 30 - ny) * u), w = round(30 - 7 * sin(u * PI)); g.fillStyle = B[0]; g.fillRect(x - w - 1, y - 5, w * 2 + 2, 10); g.fillStyle = B[i & 1 ? 4 : 3]; g.fillRect(x - w, y - 4, w * 2, 8); g.fillStyle = B[6]; g.fillRect(x - w, y - 4, 5, 8); g.fillStyle = B[1]; g.fillRect(x + w - 7, y - 4, 7, 8); g.fillStyle = B[2]; for (let k = -w + 6; k < w - 6; k += 7) g.fillRect(x + k, y - 4, 1, 8); } } }
  const hsp = sp['head' + wl] || sp.head; g.drawImage(hsp, hx - 55, hy - 56);
  if (P.head.flash > 0) gbcAdd(() => { g.globalAlpha = 0.5; g.drawImage(hsp, hx - 55, hy - 56); });
  { const nh = alive().length ? near({ x: hp[0] }) : null, look = nh ? clamp((nh.x - hp[0]) / 40, -3, 3) : 0, e = C.eye, k = C.eyeK, c0 = hot ? '#ffffff' : col, c1 = hot ? '#ffffff' : GBMC.EYE2[ph], bl = (t * 0.31 % 1) < 0.03 && !C.atk;
    for (const s of [-1, 1]) { const ex = hx + (s < 0 ? -15 : 17), ey = hy + (s < 0 ? 2 : 3), big = s < 0; if (e <= 0.02) continue; if (e < 0.5 || bl || k < -0.85) { g.fillStyle = GBMC.DK[ph]; g.fillRect(ex - 2 + round(look), ey, 5, 1); continue; }
      const hh = k < -0.3 ? 2 : k > 0.5 ? (big ? 6 : 5) : 4, w = (big ? 10 : 8) + (k > 0.5 ? 2 : 0); g.fillStyle = GBMC.DK[ph]; g.fillRect(ex - w / 2 + round(look * 0.6), ey - hh / 2, w, hh); g.fillStyle = c0; g.fillRect(ex - w / 2 + 2 + round(look * 0.8), ey - hh / 2 + (hh > 2 ? 1 : 0), w - 4, max(1, hh - 2)); g.fillStyle = c1; g.fillRect(ex - 1 + round(look), ey - 1 + (hh > 2 ? 0 : 1), 2, hh > 2 ? 2 : 1);
      if (k > 0.5) { gbFlame(ex + s * 4, ey - 3, 3 + ph, s * 2.2, GBMC.DK[ph], c0, c1); } glow(ex, ey, 10 + ph * 3 + (k > 0.5 ? 6 : 0), ph > 1 ? 'rgba(255,140,60,0.9)' : 'rgba(150,240,190,0.9)', k > 0.5 ? 0.55 : 0.35); } }
  g.restore();
  /* the lantern on the tail of his noose */
  if (!C.core.gone) { const X = round(cp[0] - cx), Y = round(cp[1]), op = P.core.open, an = C.core.ang, kx = hx - 33, ky = hy + 55, pul = 0.5 + 0.5 * sin(t * (5 + ph * 2)), topx = X - sin(an) * 24, topy = Y - cos(an) * 24;
    gbmRope(kx, ky, topx, topy, 2); g.save(); g.translate(X, Y); g.rotate(-an); g.drawImage(sp.lan, -15, -28);
    if (P.core.flash > 0) gbcAdd(() => { g.drawImage(sp.lan, -15, -28); g.drawImage(sp.lan, -15, -28); }); { const n = WK.core || 0, I = GBM[3]; if (n > 1) { g.fillStyle = '#e8f4ff'; g.fillRect(-7, -6, 1, 5); g.fillRect(-6, -2, 3, 1); g.fillRect(-4, -1, 1, 4); } if (n > 4) { g.fillStyle = '#e8f4ff'; g.fillRect(4, -8, 1, 6); g.fillRect(2, -3, 3, 1); g.fillRect(6, 0, 1, 5); g.fillStyle = I[1]; g.fillRect(-9, 6, 4, 3); } if (n > 7) { g.fillStyle = I[1]; g.fillRect(5, -11, 4, 4); g.fillStyle = '#e8f4ff'; g.fillRect(-2, 4, 5, 1); } }
    if (lit) { const hh = round(5 + pul * 3 + (op ? 3 : 0)); g.fillStyle = '#a8300c'; g.fillRect(-4, 6 - hh, 8, hh + 3); g.fillStyle = op ? '#ffd27a' : '#ff9a3a'; g.fillRect(-3, 7 - hh, 6, hh + 1); g.fillStyle = op ? '#ffffff' : '#ffe6a0'; g.fillRect(-1, 9 - hh, 3, hh - 2); g.fillStyle = GBM[3][1]; g.fillRect(-10, -10, 1, 20); g.fillRect(0, -10, 1, 5); g.fillRect(9, -10, 1, 20); }
    g.restore(); if (lit) glow(X, Y, 30 + pul * 6 + (op ? 16 : 0), op ? 'rgba(255,220,150,0.9)' : 'rgba(255,150,70,0.9)', 0.4 + (op ? 0.25 : 0)); }
  for (const a of arms) { const h = a[6]; gbLimb(sp.fa, a[2], a[3], a[4], a[5], h.s < 0, 20); gbcLit(a[2], a[3], a[4], a[5], 17.5, 15, 0.06, 0.9, GBM[1]); if (P[h.pn].flash > 0) gbcAdd(() => { g.globalAlpha = 0.5; gbLimb(sp.fa, a[2], a[3], a[4], a[5], h.s < 0, 20); });
    g.drawImage(sp.elbow, round(a[2]) - 25, round(a[3]) - 25); const ux = a[4] - a[2], uy = a[5] - a[3], d = hypot(ux, uy) || 1, wx = a[4] - ux / d * 12, wy = a[5] - uy / d * 12 + 12; gbmRope(wx, wy, wx + sin(h.ca) * 20, wy + cos(h.ca) * 20, 1); }
  for (const d of C.decals) { const X = round(zx + d.x - cx), n = d.sm ? 3 : 6; if (d.t < 1 && (floor(t * 10) & 1)) continue; g.fillStyle = '#020507'; for (let i = 0; i < n; i++) { const k = hash(d.x | 0, i), s = i & 1 ? 1 : -1, l = round((d.sm ? 5 : 9) + k * (d.sm ? 6 : 16)); g.fillRect(X + (s > 0 ? 2 : -l - 2), GY - 1 - (i % 3), l, 1); g.fillRect(X + s * (l + 2) - 1, GY - 3 - (i % 3), 2, 2); } g.fillRect(X - 3, GY - 3, 6, 3); }
}
function gbmFront(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C || !sp.blade) return; const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, on = floor(t * 12) & 1, f30 = floor(t * 30), bl = C.bl, P = GB.pn, rv = GB.stage === 'intro' ? C.reveal : 1;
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
  if (rv > 0.6) { const px = zx + bl.px - cx, py = GBMC.PY, th = bl.th, L = bl.L, w = (th - (GB.bth ?? th)); GB.bth = th;
    if (abs(w) > 0.025) for (let k = 1; k <= 4; k++) { const t0 = th - w * k * 0.9, t1 = th - w * (k - 1) * 0.9; for (const [rr, c] of [[L - 1, k < 2 ? '#ffffff' : k < 3 ? '#c8d0e0' : '#6e7690'], [L - 5 - k * 2, k < 3 ? '#9aa2b8' : '#4a5068']]) line(g, px + sin(t0) * rr, py + cos(t0) * rr, px + sin(t1) * rr, py + cos(t1) * rr, c, k < 3 ? 2 : 1); }
    g.save(); g.translate(round(px), py); g.rotate(-th); const Ir = GBM[3]; for (let y = (L - 66) % 6; y < L - 62; y += 6) { const o = (round(y / 6) & 1); g.fillStyle = Ir[0]; g.fillRect(o ? -2 : -3, y - 1, o ? 4 : 6, 7); g.fillStyle = Ir[o ? 4 : 5]; g.fillRect(o ? -1 : -2, y, o ? 2 : 4, 5); g.fillStyle = Ir[7]; g.fillRect(o ? -1 : -2, y, 1, 2); }
    g.drawImage(sp.blade, -48, round(L) - 66); g.restore(); }
  for (const r of C.rings) { if (r.t < 0) continue; const u = r.t / r.max; if (u > 0.7 && on) continue; gbcRing(zx + r.x - cx, r.y, 8 + r.r * (1 - (1 - u) * (1 - u)), '#ffffff', GBM[2][5], u < 0.35 ? 44 : u < 0.7 ? 30 : 18); }
  /* the hands work in front of the heroes */
  g.save(); g.beginPath(); g.rect(X0 - 20, 0, 512, GY + 1); g.clip();
  ghDrawAll(C, sp.hands, cx, '#0a0304', '#d8482a');
  g.restore();
  gbtFx(cx);
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) gbWeak(p.px - cx, p.py, p.w, p.h);
}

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
function gbdTorso() { const S = gbScene(320, 170), cx = 160, m = (s, u) => cx + s * u, A = (mt, sd, o) => S.add(mt, 0, 0, 320, 170, sd, o), Cl = GBD[0], Br = GBD[2], fold = (x, y) => sin(x * 0.3 + sin(y * 0.07) * 2.2) * 1.3 + sin(x * 0.11 + y * 0.05) * 1.1;
  /* the long coat: narrow sloping shoulders, falling straight into the water */
  A(0, (x, y) => { const u = abs(x - cx), top = 50 + u * 0.34, hw = 112 + max(0, y - 90) * 0.1; return max(top - y, u - hw) * 0.9; }, { zf: (x, y, d) => min(d, 8) + fold(x, y) });
  /* the capelet over the shoulders with its scalloped hem */
  A(0, (x, y) => { const u = abs(x - cx), top = 44 + u * 0.3, bot = 88 + u * 0.12 + abs(sin(x * 0.19)) * 5; return max(top - y, y - bot, u - 122) * 0.9; }, { zf: (x, y, d) => 9 + min(d, 5) + fold(x + 40, y) * 0.8 });
  /* high collar: two stiff wings either side of the neck */
  for (const s of [-1, 1]) A(0, (x, y) => { const u = (x - cx) * s; return max(u - 46 + (y - 18) * 0.25, 14 - u, 20 + (46 - u) * 0.5 - y, y - 62); }, { zf: (x, y, d) => 14 + min(d, 4) });
  A(1, gbBox(cx, 46, 15, 18, 5), { zf: (x, y, d) => 6 + min(d, 5) + sin(y * 0.8) * 0.8 });
  /* the front: a buttoned plastron, a bandolier of vials, the belt */
  A(0, (x, y) => max(abs(x - cx) - 20, 62 - y, y - 171), { zf: (x, y, d) => 13 + min(d, 3) });
  A(1, gbCap(m(-1, 84), 72, m(1, 66), 150, 5.5, 5.5), { bev: 3, zb: 15 });
  A(1, gbBox(cx, 152, 108, 6, 2), { bev: 3, zb: 16 }); A(2, gbBox(cx, 152, 9, 8, 2), { bev: 2.5, zb: 19 }); A(5, gbBox(cx, 152, 4.5, 4, 1));
  A(1, gbBox(cx - 62, 162, 13, 9, 3), { bev: 3, zb: 18 });
  const c = gbShade(S, { ramps: GBD, k: 0.26, amb: 0.4, tf: 0.12, ulc: GBD_SICK, ul: (x, y) => y > 140 ? 0.8 : 0.1, grad: (x, y, mt) => -0.12 * gbSm((y - 110) / 60) - 0.07 * gbSm((abs(x - cx) - 90) / 40) + (mt === 0 ? (fbm(x * 0.05, y * 0.03 + 3) - 0.5) * 0.14 : 0) }), X = c.getContext('2d');
  for (let y = 70; y < 146; y += 13) for (const s of [-1, 1]) { gbPx(X, m(s, 12) - 2, y - 2, 5, 5, Br[0]); gbPx(X, m(s, 12) - 1, y - 1, 3, 3, Br[5]); gbPx(X, m(s, 12) - 1, y - 1, 2, 1, Br[8]); if (s > 0) gbPx(X, cx - 9, y, 18, 1, Cl[1]); }
  /* vials on the bandolier: glass, cork, something that glows */
  for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, x = round(m(-1, 84) + (150) * u * 1), y = round(72 + 78 * u); if (abs(x - cx) < 24) continue; gbPx(X, x - 3, y - 2, 6, 12, '#05070a'); gbPx(X, x - 2, y, 4, 9, i % 3 ? '#5a7a14' : '#7a3a1a'); gbPx(X, x - 2, y + 3, 4, 6, i % 3 ? '#a8d02a' : '#c8642a'); gbPx(X, x - 2, y, 1, 9, '#e8f8c0'); gbPx(X, x - 2, y - 2, 4, 2, GBD[1][6]); }
  for (let x = 40; x < 282; x += 15) gbPx(X, x, 148, 1, 8, GBD[1][1]); gbmStitch(X, cx - 72, 156, cx - 52, 156, GBD[4][2], GBD[4][6]);
  for (const s of [-1, 1]) for (let x = 20; x < 120; x += 14) { const yy = 88 + x * 0.12 + abs(sin(m(s, x) * 0.19)) * 5; gbPx(X, m(s, x), yy - 5, 2, 2, Br[6]); }
  return c; }
/* hat, hood, goggles and the beak. Canvas centre x 65; the tip of the beak is at (65, 114) */
function gbdHead() { const w = 130, h = 118, cx = 65, S = gbScene(w, h), A = (mt, sd, o) => S.add(mt, 0, 0, w, h, sd, o), Br = GBD[2], Ms = GBD[1];
  const round_ = (x, y) => sqrt(max(0, 1 - ((x - cx) / 34) ** 2)) * 13;
  A(1, gbEll(cx, 50, 31, 30), { zf: (x, y, d) => round_(x, y) + sin(x * 0.5 + y * 0.1) * 0.6 });
  /* the beak: long, seamed, brass at the tip */
  const bw = y => 15 - (y - 60) * 0.24, bk = (x, y) => max(abs(x - cx - sin((y - 60) * 0.03) * 3) - bw(y), 58 - y, y - 114);
  A(1, bk, { zf: (x, y, d) => 14 + sqrt(max(0, 1 - ((x - cx) / (bw(y) + 1)) ** 2)) * 7 });
  A(2, (x, y) => max(bk(x, y), 104 - y), { zf: (x, y, d) => 16 + sqrt(max(0, 1 - ((x - cx) / (bw(y) + 1)) ** 2)) * 6 });
  /* goggles: brass rims round dark glass */
  for (const s of [-1, 1]) { A(2, gbCirc(cx + s * 17, 50, 11.5), { zf: (x, y, d) => round_(x, y) + 3 + min(d, 2.5) }); A(5, gbCirc(cx + s * 17, 50, 8)); A(1, gbBox(cx + s * 31, 50, 4, 3, 1), { bev: 2, zb: 9 }); }
  A(2, gbBox(cx, 49, 6, 2.2, 1), { bev: 1.5, zb: 16 });
  /* the hat: broad brim, low crown, buckled band */
  A(0, gbBox(cx, 17, 27, 13, 6), { zf: (x, y, d) => 10 + sqrt(max(0, 1 - ((x - cx) / 30) ** 2)) * 10 + min(d, 3) });
  A(1, gbBox(cx, 25, 27.5, 3.4, 1), { zf: (x, y, d) => 14 + sqrt(max(0, 1 - ((x - cx) / 30) ** 2)) * 10 }); A(2, gbBox(cx, 25, 5.5, 5, 1), { bev: 2, zb: 26 }); A(5, gbBox(cx, 25, 2.5, 2.2, 0.5));
  A(0, (x, y) => { const u = (x - cx) / 63, yy = 33 + u * u * 6 + sin(x * 0.2) * 0.8; return max(abs(y - yy) - 4.2, abs(x - cx) - 63); }, { zf: (x, y, d) => 16 + min(d, 3) * 1.2 + sqrt(max(0, 1 - ((x - cx) / 66) ** 2)) * 6 });
  const c = gbShade(S, { ramps: GBD, k: 0.34, amb: 0.42, tf: 0.2, ulc: GBD_SICK, ul: (x, y) => y > 86 ? 0.7 : 0.1, grad: (x, y, mt) => mt === 1 ? (fbm(x * 0.08, y * 0.06 + 1) - 0.5) * 0.16 : 0 }), X = c.getContext('2d');
  for (let y = 62; y < 104; y += 5) { const x = cx + round(sin((y - 60) * 0.03) * 3); gbPx(X, x, y, 1, 3, Ms[1]); gbPx(X, x - 2, y + 1, 5, 1, GBD[4][6]); }
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) gbPx(X, cx + s * (5 + i * 3), 76 + i * 5, 2, 2, '#05060a'); for (let a = 0; a < 6; a++) gbPx(X, cx + s * 17 + round(cos(a * 1.05) * 10), 50 + round(sin(a * 1.05) * 10), 1, 1, Br[8]); }
  gbPx(X, cx - 1, 110, 2, 4, Br[8]); for (let x = 8; x < 122; x += 9) gbPx(X, x, 36 + round(((x - cx) / 63) ** 2 * 6), 1, 2, GBD[0][1]); gbPx(X, cx + 36, 30, 2, 3, GBD[0][6]); line(X, cx - 50, 31, cx - 40, 29, GBD[0][7]);
  return c; }
function gbdCap(s) { const S = gbScene(104, 100), px = 52, A = (mt, sd, o) => S.add(mt, 0, 0, 104, 100, sd, o), Br = GBD[2];
  A(0, (x, y) => max(gbEll(px, 66, 34, 28)(x, y), 44 - y), { zf: (x, y) => 5 + sqrt(max(0, 1 - (hypot((x - px) / 36, (y - 66) / 30)) ** 2)) * 12 + sin(x * 0.4) * 0.8 });
  for (let i = 0; i < 3; i++) A(0, (x, y) => max(gbEll(px, 58 + i * 9, 35 - i * 2, 12)(x, y), 56 + i * 9 - y), { zf: (x, y, d) => 12 - i + min(d, 3) + sin(x * 0.5 + i) * 0.7 });
  A(2, gbBox(px, 50, 22, 3, 1.5), { bev: 2, zb: 18 });
  const c = gbShade(S, { ramps: GBD, k: 0.26, amb: 0.41, ulc: GBD_SICK, ul: (x, y) => 0.3 * max(0, (y - 74) / 20), grad: (x, y) => -0.1 * gbSm((y - 70) / 26) }), X = c.getContext('2d');
  for (let i = 0; i < 6; i++) { const x = px - 20 + i * 8; gbPx(X, x, 53, 1, 5 + (i & 1) * 2, Br[3]); gbPx(X, x - 1, 58 + (i & 1) * 2, 3, 3, Br[6]); } for (let x = px - 18; x < px + 20; x += 9) gbPx(X, x, 49, 2, 2, Br[8]);
  return c; }
/* sleeves of waxed cloth; the forearm ends in a buttoned cuff and a long glove */
function gbdArm(fore) { const w = 192, h = fore ? 40 : 48, cy = h / 2, r0 = fore ? 14 : 19, r1 = fore ? 11 : 15, S = gbScene(w, h), rr = x => r0 + (r1 - r0) * clamp((x - 20) / 152, 0, 1), cyl = (x, y, r) => sqrt(max(0, 1 - ((y - cy) / (r + 2)) ** 2)) * 5, A = (mt, sd, o) => S.add(mt, 0, 0, w, h, sd, o);
  A(0, (x, y) => max(abs(y - cy) - rr(x) - sin(x * 0.23) * 1.2, 18 - x, x - (fore ? 132 : 174)), { zf: (x, y) => cyl(x, y, rr(x)) + sin(x * 0.42 + sin(y * 0.3) * 1.4) * 1.5 });
  if (fore) { A(0, gbBox(128, cy, 9, rr(128) + 3, 2), { zf: (x, y) => cyl(x, y, rr(x) + 3) + 3 }); A(4, (x, y) => max(abs(y - cy) - (rr(x) - 1.5), 136 - x, x - 174), { zf: (x, y) => cyl(x, y, rr(x)) + sin(x * 0.7) * 0.6 }); }
  else A(1, gbBox(96, cy, 4, rr(96) + 1.5, 1.5), { zf: (x, y) => cyl(x, y, rr(x) + 2) + 2 });
  const c = gbShade(S, { ramps: GBD, head: 1, k: 0.055, amb: 0.26, dit: 0.6, tex: 0.9 }), X = c.getContext('2d');
  if (fore) { for (let y = cy - 9; y <= cy + 9; y += 6) { gbPx(X, 126, y, 3, 3, GBD[2][1]); gbPx(X, 126, y, 2, 2, GBD[2][7]); } gbmStitch(X, 140, cy, 172, cy, GBD[4][2], GBD[4][6]); } else { gbPx(X, 94, cy - 2, 4, 4, GBD[2][6]); line(X, 40, cy - 12, 60, cy + 10, GBD[0][1]); line(X, 130, cy - 10, 146, cy + 8, GBD[0][1]); }
  return c; }
function gbdElbow() { const S = gbScene(44, 44); S.add(0, 0, 0, 44, 44, gbCirc(22, 22, 18), { zf: (x, y) => sqrt(max(0, 1 - (hypot(x - 22, y - 22) / 19) ** 2)) * 10 + sin(x * 0.6 + y * 0.3) * 1.2 }); S.add(1, 0, 0, 44, 44, gbBox(22, 22, 7, 6, 2), { bev: 2, zb: 12 });
  const c = gbShade(S, { ramps: GBD, k: 0.3, amb: 0.4 }), X = c.getContext('2d'); gbmStitch(X, 16, 22, 28, 22, GBD[4][2], GBD[4][6]); return c; }
/* a surgeon's hands: long, thin, gloved, each finger jointed like an instrument */
function gbdHand(pose) { const S = gbScene(64, 58), A = (m, sd, o) => S.add(m, 0, 0, 64, 58, sd, o), Gl = GBD[4];
  A(0, gbBox(32, 5, 15, 5, 2), { zf: (x, y, d) => 5 + min(d, 3) }); A(4, (x, y) => gbBox(32, 20, 15 + (y - 8) * 0.22, 13, 6)(x, y), { zf: (x, y, d) => min(d, 5) + sin(x * 0.45) * 0.5 });
  for (let k = 0; k < 4; k++) { const fx = 15 + k * 11.4, sp = (k - 1.5) * (pose === 'open' ? 3.2 : pose === 'curl' ? 1.4 : 0.2), L = [20, 24, 23, 17][k];
    if (pose === 'open') { A(4, gbCap(fx, 31, fx + sp, 31 + L * 0.5, 3.6, 3.1), { bev: 3, zb: 3 + (k & 1) }); A(4, gbCap(fx + sp, 32 + L * 0.5, fx + sp * 1.7, 31 + L, 2.9, 1.6), { bev: 2.5, zb: 2 + (k & 1) }); A(4, gbCirc(fx + sp, 31 + L * 0.5, 3.8), { bev: 3, zb: 5 }); }
    else if (pose === 'curl') { A(4, gbCap(fx + sp, 41, fx + sp * 0.6, 49, 2.8, 2), { bev: 2.5, zb: 1 }); A(4, gbCap(fx, 31, fx + sp, 40, 3.8, 3.3), { bev: 3, zb: 4 + (k & 1) }); A(4, gbCirc(fx + sp, 41, 3.8), { bev: 3, zb: 6 }); }
    else { A(4, gbBox(fx, 43, 4.6, 9, 3), { bev: 3, zb: 5 + (k === 1 || k === 2 ? 1 : 0) }); A(4, gbCirc(fx, 34, 4.8), { bev: 3.5, zb: 8 }); }
    A(4, gbCirc(fx, 31, 4.4), { bev: 3, zb: 7 }); }
  if (pose === 'open') A(4, gbCap(13, 22, 3, 38, 4, 2), { bev: 3, zb: 2 }); else if (pose === 'curl') A(4, gbCap(13, 23, 12, 40, 4, 2.6), { bev: 3, zb: 8 }); else A(4, gbCap(11, 38, 30, 46, 4.2, 3.2), { bev: 3, zb: 12 });
  const c = gbShade(S, { ramps: GBD, k: 0.28, amb: 0.42, tf: 0.2, ul: (x, y) => y > 44 ? 0.5 : 0.12, ulc: GBD_SICK }), X = c.getContext('2d');
  gbmStitch(X, 22, 10, 22, 28, Gl[2], Gl[7]); gbmStitch(X, 42, 10, 42, 28, Gl[2], Gl[7]); for (let x = 20; x < 46; x += 6) { gbPx(X, x, 3, 2, 2, GBD[2][7]); } return c; }
/* censer and sluice key */
function gbdCenser() { const S = gbScene(30, 34), A = (mt, sd, o) => S.add(mt, 0, 0, 30, 34, sd, o); A(2, gbBB((x, y) => abs(hypot(x - 15, y - 4) - 3) - 1.6, 9, 0, 21, 9), { bev: 2, zb: 4 }); A(2, (x, y) => max(abs(x - 15) - (3 + (y - 7) * 0.9), 7 - y, y - 16), { bev: 2.5, zb: 5 }); A(2, gbEll(15, 22, 12, 9), { zf: (x, y) => 6 + sqrt(max(0, 1 - (hypot((x - 15) / 13, (y - 22) / 10)) ** 2)) * 8 }); A(2, gbBox(15, 16.5, 12.5, 1.6, 1), { bev: 1.5, zb: 12 }); A(2, gbBox(15, 32, 5, 1.6, 0.5), { bev: 1, zb: 6 });
  for (const x of [8, 15, 22]) A(5, gbBox(x, 22, 1.6, 3.2, 1)); for (const x of [11.5, 18.5]) A(5, gbBox(x, 12, 1, 1.8, 0.5));
  return gbShade(S, { ramps: GBD, k: 0.36, amb: 0.46, ulc: GBD_SICK, ul: () => 0.5 }); }
function gbdKey() { const S = gbScene(26, 48), A = (mt, sd, o) => S.add(mt, 0, 0, 26, 48, sd, o); A(3, gbBB((x, y) => abs(hypot(x - 13, y - 11) - 7.5) - 3, 0, 0, 26, 23), { bev: 2.5, zb: 3 }); A(3, gbBox(13, 31, 2.6, 13, 1), { bev: 2, zb: 3 }); A(3, gbBox(18, 38, 4, 2, 0.5), { bev: 1.5, zb: 3 }); A(3, gbBox(19, 43, 5, 2, 0.5), { bev: 1.5, zb: 3 }); A(3, gbBox(13, 21, 5, 1.8, 0.5), { bev: 1.5, zb: 5 });
  return gbShade(S, { ramps: [GBD[0], GBD[1], GBD[2], ['#06060a', '#14141e', '#262838', '#3c4056', '#5a607a', '#8088a0', '#b0b8cc', '#d8e0ec'], GBD[4], GBD[5]], k: 0.34, amb: 0.5 }); }
/* the drowned street behind him: leaning houses, the sluice arch with its wheel and bars, black water. Also the roofs he leaves you to stand on */
function gbdScene() { const w = 472, h = 214, c = mk(w, h), X = c.getContext('2d'), PL = typeof PLAG !== 'undefined' ? PLAG : ['#040502', '#0a0c05', '#12150a', '#1c200e', '#2a2f12', '#3c4218', '#52591f', '#6c7228', '#8a8e34', '#aaa846', '#c8c466'], WL = 172;
  const house = (x0, wd, top, lean, lit) => { for (let y = top; y < h; y++) { const dx = round((h - y) * lean); gbPx(X, x0 + dx - 1, y, wd + 2, 1, PL[0]); gbPx(X, x0 + dx, y, wd, 1, PL[2]); gbPx(X, x0 + dx, y, 3, 1, PL[4]); if ((y - top) % 9 === 0) gbPx(X, x0 + dx, y, wd, 1, PL[1]); }
    const dx = round((h - top) * lean); for (let i = 0; i < wd / 2 + 6; i++) { const yy = top - (wd / 2 + 6 - i); gbPx(X, x0 + dx - 6 + i, yy, 1, top - yy + 1, PL[1]); gbPx(X, x0 + dx + wd + 5 - i, yy, 1, top - yy + 1, PL[1]); gbPx(X, x0 + dx - 6 + i, yy, 1, 2, PL[4]); gbPx(X, x0 + dx + wd + 5 - i, yy - 1, 1, 1, PL[0]); }
    for (let k = 1; k < 3; k++) gbPx(X, x0 + dx + round(wd * k / 3), top, 2, h - top, PL[1]); line(X, x0 + dx, top + 4, x0 + dx + wd / 3, top + 26, PL[1], 2); line(X, x0 + dx + wd, top + 4, x0 + dx + wd * 2 / 3, top + 26, PL[1], 2);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { const wx = x0 + round((h - top - 16 - r * 28) * lean) + 8 + k * (wd - 26), wy = top + 14 + r * 28; if (wy > WL - 14) continue; gbPx(X, wx - 1, wy - 1, 12, 14, PL[0]); gbPx(X, wx, wy, 10, 12, lit && (r + k) % 2 === 0 ? PL[7] : PL[1]); if (lit && (r + k) % 2 === 0) { gbPx(X, wx + 1, wy + 1, 8, 10, PL[9]); gbPx(X, wx + 4, wy, 2, 12, PL[0]); gbPx(X, wx, wy + 5, 10, 1, PL[0]); } else { line(X, wx, wy, wx + 9, wy + 11, PL[3]); line(X, wx + 9, wy, wx, wy + 11, PL[3]); } }
    gbPx(X, x0 + dx + wd / 2 - 6, WL - 26, 12, 26, PL[0]); line(X, x0 + dx + wd / 2 - 5, WL - 24, x0 + dx + wd / 2 + 5, WL - 6, PL[10], 1); line(X, x0 + dx + wd / 2 + 5, WL - 24, x0 + dx + wd / 2 - 5, WL - 6, PL[10], 1); };
  house(-14, 78, 64, 0.04, 1); house(70, 62, 92, -0.03, 0); house(340, 64, 86, 0.03, 1); house(408, 80, 58, -0.04, 0);
  /* the sluice */
  for (let y = 40; y < h; y++) { gbPx(X, 132, y, 208, 1, PL[1]); gbPx(X, 132, y, 4, 1, PL[3]); if (y % 12 === 0) gbPx(X, 132, y, 208, 1, PL[0]); } for (let y = 46; y < h; y += 12) for (let x = 138 + ((y / 12) & 1) * 14; x < 338; x += 28) gbPx(X, x, y, 1, 11, PL[0]);
  gbPx(X, 126, 34, 220, 8, PL[0]); gbPx(X, 127, 35, 218, 3, PL[4]); gbPx(X, 127, 38, 218, 3, PL[2]); for (let x = 130; x < 344; x += 16) gbPx(X, x, 26, 9, 9, PL[1]), gbPx(X, x, 26, 9, 2, PL[3]);
  for (let x = 176; x < 298; x++) { const u = (x - 236) / 60, top = round(96 - sqrt(max(0, 1 - u * u)) * 44); gbPx(X, x, top, 1, h - top, PL[0]); if ((x - 176) % 12 < 3) gbPx(X, x, top + 2, 1, h - top, PL[3]); gbPx(X, x, top - 3, 1, 3, PL[4]); } for (let y = 70; y < WL; y += 16) gbPx(X, 180, y, 114, 2, PL[2]);
  for (const s of [-1, 1]) { const wx = 236 + s * 84, wy = 70; for (let a = 0; a < 24; a++) { const x = wx + cos(a * 0.262) * 15, y = wy + sin(a * 0.262) * 15; gbPx(X, x - 1, y - 1, 3, 3, PL[0]); } for (let a = 0; a < 24; a++) gbPx(X, wx + cos(a * 0.262) * 15, wy + sin(a * 0.262) * 15, 1, 1, PL[6]); for (let a = 0; a < 4; a++) line(X, wx - cos(a * 0.785) * 14, wy - sin(a * 0.785) * 14, wx + cos(a * 0.785) * 14, wy + sin(a * 0.785) * 14, PL[4]); gbPx(X, wx - 2, wy - 2, 4, 4, PL[7]); for (let y = wy + 16; y < WL; y += 5) gbPx(X, wx - 1 + ((y / 5) & 1), y, 2, 4, PL[3]); }
  /* black water with a hard shine */
  for (let y = WL; y < h; y++) { gbPx(X, 0, y, w, 1, y - WL < 2 ? PL[5] : PL[1]); for (let x = 0; x < w; x++) { const v = fbm(x * 0.05, y * 0.5 + 9); if (v > 0.62 && (x + y) % 3) gbPx(X, x, y, 1, 1, v > 0.72 ? PL[6] : PL[3]); } }
  for (let i = 0; i < 26; i++) { const x = hash(i, 91) * w, y = WL + 3 + hash(i, 92) * 34; gbPx(X, x, y, 3 + hash(i, 93) * 9, 1, PL[4]); }
  return c; }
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
function gbdTorsoW(img, lv) { const Cl = GBD[0], Ms = GBD[1]; return gbWreck(img, X => {
    gbdVialW(X, 117, 97, 21); gbwRip(X, [[240, 108], [250, 128], [244, 148]], 4, '#05070a', Cl[7], 22); gbwRip(X, [[70, 104], [62, 126], [70, 144]], 3, '#05070a', Cl[7], 23); gbwBite(X, 262, 97, 5, 5, 24, Cl[0]);
    if (lv > 1) { gbdVialW(X, 84, 79, 25); gbdVialW(X, 183, 130, 26); gbdVialW(X, 217, 148, 27); gbwRip(X, [[150, 78], [162, 100], [152, 126]], 5, '#05070a', Ms[7], 28); gbwBite(X, 46, 99, 7, 6, 29, Cl[0]); gbwBite(X, 204, 24, 8, 7, 30, Cl[0]); gbwRip(X, [[200, 70], [214, 90], [206, 112]], 4, '#05070a', Cl[7], 31); gbwRip(X, [[100, 120], [92, 140], [102, 158]], 4, '#05070a', Cl[7], 32);
      for (let i = 0; i < 5; i++) gbPx(X, 96 + i * 30, 100 + (i & 1) * 2, 2, 4 + (i * 3) % 5, '#05070a'); } }); }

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

function gbdTorso() { const c = mk(320, 170), X = c.getContext('2d'), C = GP.C, L = GP.L, B = GP.B;
  /* the coat: a heavy bell of waxed cloth, lit plane on his right shoulder, the far side in violet shadow */
  gpPoly(X, C[2], [38, 62, 108, 38, 150, 30, 172, 30, 214, 40, 286, 66, 294, 170, 26, 170]); gpPoly(X, C[3], [38, 62, 108, 38, 150, 30, 146, 64, 124, 170, 58, 170, 32, 112]); gpPoly(X, C[1], [214, 40, 286, 66, 294, 170, 232, 170, 224, 92]);
  for (const [x0, x1, w] of [[60, 52, 4], [88, 84, 5], [112, 118, 3], [204, 200, 5], [228, 236, 4], [252, 250, 6], [274, 282, 4]]) gpFold(X, C, x0, 96, x1, 170, w);
  gpPoly(X, C[0], [232, 104, 244, 170, 236, 170]); gpPoly(X, C[4], [42, 112, 46, 112, 40, 170, 36, 170]);
  /* the shoulder cape with its ragged hem, and the shadow it throws on the coat */
  const hem = [36, 92, 52, 101, 70, 93, 86, 104, 104, 95, 120, 106, 138, 97, 152, 108, 168, 97, 182, 105, 196, 95, 214, 104, 232, 93, 250, 102, 268, 91, 288, 98], rev = (h, dy) => { const a = []; for (let i = h.length - 2; i >= 0; i -= 2) a.push(h[i], h[i + 1] + dy); return a; };
  gpPoly(X, C[0], [34, 66, 290, 70].concat(rev(hem, 3))); gpPoly(X, C[2], [34, 62, 108, 36, 160, 28, 214, 38, 290, 66].concat(rev(hem, 0)));
  gpPoly(X, C[3], [34, 62, 108, 36, 160, 28, 150, 60, 138, 97, 120, 106, 104, 95, 86, 104, 70, 93, 52, 101, 36, 92]); gpPoly(X, C[1], [228, 44, 290, 66, 288, 98, 268, 91, 250, 102, 240, 97]);
  for (const [x0, y0, x1, y1, w] of [[112, 42, 96, 98, 3], [138, 40, 132, 100, 3], [70, 58, 62, 94, 2], [192, 40, 204, 98, 4], [236, 52, 256, 98, 3]]) gpFold(X, C, x0, y0, x1, y1, w);
  gpPoly(X, C[4], [40, 62, 108, 38, 108, 40, 42, 64]);
  /* the plastron, strapped shut */
  gpPoly(X, L[2], [146, 46, 177, 46, 182, 170, 141, 170]); gpPoly(X, L[3], [146, 46, 156, 46, 153, 170, 141, 170]); gpPoly(X, L[1], [170, 46, 177, 46, 182, 170, 173, 170]);
  for (const [y, bx] of [[66, 150], [92, 166], [118, 152], [144, 164]]) { gpPoly(X, L[1], [138, y, 184, y + 1, 184, y + 7, 138, y + 6]); gbPx(X, 138, y, 46, 1, L[3]); gpBuckle(X, bx, y - 1, 8, 9); gbPx(X, bx + 12, y + 3, 2, 2, L[0]); gbPx(X, bx + 17, y + 3, 2, 2, L[0]); }
  /* the collar: one wing standing, one folded over */
  gpPoly(X, C[0], [128, 30, 194, 30, 186, 50, 134, 50]); gpPoly(X, C[3], [116, 36, 131, 3, 150, 30, 147, 52, 126, 50]); gpPoly(X, C[4], [118, 34, 131, 3, 134, 8, 122, 36]); gpPoly(X, C[2], [136, 14, 150, 30, 147, 52, 140, 50]);
  gpPoly(X, C[2], [172, 30, 200, 22, 212, 40, 196, 54, 174, 50]); gpPoly(X, C[1], [186, 26, 200, 22, 212, 40, 196, 54, 198, 38]); gpPoly(X, C[3], [172, 30, 186, 26, 180, 34, 174, 36]);
  /* the strap of vials over his shoulder */
  gpPoly(X, L[0], [84, 51, 94, 44, 244, 158, 234, 166]); gpPoly(X, L[2], [84, 48, 94, 42, 242, 155, 232, 162]); line(X, 93, 43, 240, 155, L[3], 1); line(X, 86, 49, 232, 161, L[1], 2);
  [[0.1, 7, 0], [0.27, 4, 1], [0.44, 9, 0], [0.65, 6, -1], [0.83, 3, 0]].forEach(([t, lv, tl]) => gpVial(X, round(88 + 148 * t - 6), round(46 + 116 * t + 5), lv, tl));
  /* belt, purse and the ring the key hangs from */
  gpPoly(X, L[1], [30, 146, 292, 150, 292, 160, 30, 156]); gpPoly(X, L[3], [30, 146, 150, 148, 150, 149, 30, 147]); gpPoly(X, L[0], [30, 156, 292, 160, 292, 162, 30, 158]); gpBuckle(X, 120, 143, 15, 17);
  gpPoly(X, L[2], [64, 152, 90, 153, 92, 170, 62, 170]); gpPoly(X, L[3], [64, 152, 90, 153, 88, 162, 77, 165, 66, 161]); gbPx(X, 76, 161, 3, 3, B[2]);
  const I = GP.I; gpDisc(X, I[0], 214, 163, 6); gpDisc(X, I[3], 214, 163, 5); gpDisc(X, L[1], 214, 163, 3); gbPx(X, 210, 159, 2, 2, I[4]); gbPx(X, 212, 152, 4, 6, I[2]);
  return gpOut(c, C[0], GP.RIM); }

function gbdCap(s) { const c = mk(104, 100), X = c.getContext('2d'), C = GP.C, L = GP.L, B = GP.B;
  gpPoly(X, C[2], [16, 40, 52, 26, 88, 40, 93, 82, 72, 98, 32, 98, 11, 82]); gpPoly(X, C[3], [16, 40, 52, 26, 46, 98, 32, 98, 11, 82]); gpPoly(X, C[1], [74, 34, 88, 40, 93, 82, 72, 98, 78, 70]);
  if (s < 0) { /* his lit shoulder: three lames of boiled leather, each lapping the next */
    for (let k = 2; k >= 0; k--) { const y = 22 + k * 17, i = k * 4; gpPoly(X, L[0], [16 + i, y + 14, 52, y - 1, 90 - i, y + 14, 86 - i, y + 31, 52, y + 23, 20 + i, y + 31]); gpPoly(X, L[2], [17 + i, y + 13, 52, y, 89 - i, y + 13, 85 - i, y + 28, 52, y + 20, 21 + i, y + 28]); gpPoly(X, L[3], [17 + i, y + 13, 52, y, 50, y + 20, 21 + i, y + 28]); gpPoly(X, L[4], [19 + i, y + 13, 50, y + 1, 50, y + 3, 21 + i, y + 15]); gpPoly(X, L[1], [70, y + 7, 89 - i, y + 13, 85 - i, y + 28, 66, y + 23]); gbPx(X, 24 + i, y + 20, 3, 3, B[2]); gbPx(X, 24 + i, y + 20, 1, 1, B[3]); }
    gpPoly(X, L[1], [44, 14, 60, 14, 62, 26, 42, 26]); gpPoly(X, L[3], [44, 14, 52, 14, 51, 26, 42, 26]); gpBuckle(X, 47, 15, 10, 9); }
  else { /* his dark shoulder: the cape bunched under a strap */
    gpPoly(X, C[3], [18, 38, 52, 22, 86, 38, 80, 48, 52, 36, 24, 48]); gpPoly(X, C[4], [20, 38, 52, 23, 52, 25, 22, 40]); gpPoly(X, C[1], [66, 28, 86, 38, 80, 48, 62, 40]);
    for (const [x0, x1, w] of [[30, 26, 3], [48, 50, 4], [66, 72, 3]]) gpFold(X, C, x0, 48, x1, 96, w);
    gpPoly(X, L[0], [18, 46, 28, 38, 92, 74, 84, 84]); gpPoly(X, L[2], [20, 44, 28, 39, 90, 73, 84, 80]); line(X, 28, 40, 89, 73, L[3], 1); gpBuckle(X, 50, 53, 9, 10); }
  return gpOut(c, C[0], s < 0 ? GP.RIM : null); }

function gbdArm(fore) { const w = 192, h = fore ? 40 : 48, cy = h / 2, c = mk(w, h), X = c.getContext('2d'), C = GP.C, L = GP.L, G = GP.G, r = x => fore ? 13 - x * 0.012 : 19 - x * 0.022, band = (R, x0, x1, ra, rb) => { gpPoly(X, R[2], [x0, cy - ra, x1, cy - rb, x1, cy + rb, x0, cy + ra]); gpPoly(X, R[3], [x0, cy - ra, x1, cy - rb, x1, cy - rb + 4, x0, cy - ra + 5]); gpPoly(X, R[1], [x0, cy + ra - 6, x1, cy + rb - 5, x1, cy + rb, x0, cy + ra]); };
  const xe = fore ? 118 : 188; band(C, 4, xe, r(4), r(xe));
  /* creases where the sleeve bunches, never evenly spaced */
  for (const x of fore ? [16, 37, 52, 81, 99] : [18, 34, 61, 78, 104, 121, 150, 169]) { if (x > xe - 6) continue; const rr = r(x), d = (x * 7) % 9 - 4; gpPoly(X, C[1], [x, cy - rr, x + 4, cy - rr, x + 8 + d, cy + rr - 4, x + 5 + d, cy + rr - 4]); line(X, x - 1, cy - rr + 1, x + 4 + d, cy + rr - 5, C[4], 1); }
  if (fore) { /* the gauntlet: a flared cuff with a buckled strap, then the wrist of the glove */
    band(L, 110, 152, 17, 13); gbPx(X, 110, cy - 17, 3, 34, L[4]); gbPx(X, 113, cy - 17, 1, 34, L[0]); for (let y = cy - 13; y < cy + 14; y += 4) gbPx(X, 117, y, 1, 2, L[4]);
    gpPoly(X, L[1], [130, cy - 16, 137, cy - 15, 137, cy + 15, 130, cy + 16]); gbPx(X, 130, cy - 16, 1, 32, L[0]); gpBuckle(X, 129, cy - 9, 9, 10);
    band(G, 150, 190, 11, 10); for (const x of [158, 166, 177]) line(X, x, cy - 9, x + 2, cy + 8, G[1], 1); }
  return gpOut(c, C[0], null); }
function gbdElbow() { const c = mk(44, 44), X = c.getContext('2d'), C = GP.C; gpDisc(X, C[2], 22, 22, 17); gpPoly(X, C[3], [8, 14, 22, 5, 26, 8, 14, 22, 10, 30]); gpPoly(X, C[1], [30, 16, 38, 24, 32, 36, 22, 39, 28, 28]); gpFold(X, C, 20, 10, 16, 34, 2); gpFold(X, C, 28, 12, 30, 36, 2); return gpOut(c, C[0], null); }

/* a finger of the glove: segments that narrow, a crease at each joint, the light on its left side */
function gpFinger(X, x, y, segs, w, dx, G) { for (let i = 0; i < segs.length; i++) { const hh = segs[i], ww = w - i, x0 = round(x - ww / 2 + dx * i); gbPx(X, x0, y, ww, hh, G[2]); gbPx(X, x0, y, 2, hh, G[3]); gbPx(X, x0 + ww - 2, y, 2, hh, G[1]); gbPx(X, x0, y, ww, 1, G[3]); gbPx(X, x0 + 1, y + hh - 1, ww - 1, 1, G[1]); if (i === segs.length - 1) { X.clearRect(x0, y + hh - 1, 1, 1); X.clearRect(x0 + ww - 1, y + hh - 1, 1, 1); gbPx(X, x0 + 2, y + hh - 4, ww - 4, 2, G[4]); } y += hh + 1; } }
function gbdHand(pose) { const c = mk(64, 58), X = c.getContext('2d'), G = GP.G, fx = [13, 25, 37, 49];
  if (pose === 'fist') { gpPoly(X, G[2], [10, 4, 54, 4, 59, 18, 57, 32, 7, 32, 5, 18]); gpPoly(X, G[3], [10, 4, 34, 4, 28, 30, 7, 32, 5, 18]); gpPoly(X, G[1], [46, 4, 54, 4, 59, 18, 57, 32, 48, 32]);
    for (const [a, b] of [[20, 15], [32, 31], [44, 48]]) line(X, a, 7, b, 27, G[1], 1);
    fx.forEach((x, k) => { const y = 28 + (k === 0 || k === 3 ? 2 : 0); gbPx(X, x - 6, y + 9, 12, 14 - (k === 3 ? 2 : 0), G[1]); gbPx(X, x - 5, y + 9, 3, 12, G[2]); gbPx(X, x - 6, y, 12, 9, G[2]); gbPx(X, x - 6, y, 12, 2, G[4]); gbPx(X, x - 6, y + 2, 3, 5, G[3]); gbPx(X, x + 3, y + 2, 3, 7, G[1]); });
    gpPoly(X, G[0], [3, 38, 30, 41, 36, 47, 30, 53, 6, 51, 1, 44]); gpPoly(X, G[3], [4, 39, 30, 42, 34, 47, 29, 51, 7, 49, 3, 44]); gpPoly(X, G[2], [6, 46, 32, 47, 29, 51, 7, 49]); gbPx(X, 18, 41, 1, 9, G[1]); gbPx(X, 27, 44, 5, 3, G[4]); }
  else { const curl = pose === 'curl'; gpPoly(X, G[2], [14, 1, 50, 1, 57, 13, 55, 27, 9, 27, 7, 13]); gpPoly(X, G[3], [14, 1, 34, 1, 29, 25, 9, 27, 7, 13]); gpPoly(X, G[1], [44, 1, 50, 1, 57, 13, 55, 27, 47, 27]);
    for (const [a, b] of [[21, 15], [32, 31], [43, 48]]) line(X, a, 4, b, 23, G[1], 1); for (let x = 16; x < 50; x += 5) gbPx(X, x, 2, 2, 1, G[0]);
    /* the thumb stands off to the side */
    gpPoly(X, G[2], [9, 11, 3, 19, 1, 31, 4, 38, 8, 36, 9, 26, 13, 16]); gpPoly(X, G[3], [9, 11, 3, 19, 1, 31, 3, 31, 6, 20, 10, 13]); gbPx(X, 3, 25, 6, 1, G[1]); gbPx(X, 3, 33, 3, 3, G[4]);
    fx.forEach((x, k) => { const y = 24 + [2, 0, 0, 3][k], Ls = [[8, 6, 5], [10, 8, 7], [9, 8, 6], [7, 5, 4]][k]; gbPx(X, x - 5, y, 10, 5, G[3]); gbPx(X, x - 5, y, 10, 1, G[4]); gbPx(X, x + 2, y + 1, 3, 4, G[1]);
      if (curl) { gpFinger(X, x, y + 5, [Ls[0] - 1], 9, 0, G); gbPx(X, x - 4, y + 5 + Ls[0], 8, 5, G[1]); gbPx(X, x - 4, y + 5 + Ls[0], 8, 1, G[0]); gbPx(X, x - 3, y + 8 + Ls[0], 5, 2, G[2]); }
      else gpFinger(X, x + (k - 1.5) * 0.6, y + 5, Ls, 9, (k - 1.5) * 0.8, G); }); }
  return gpOut(c, G[0], GP.RIM); }

/* the sluice key: wrought iron gone brown, a trefoil bow, a worn bit */
function gbdKey() { const c = mk(26, 48), X = c.getContext('2d'), I = GP.I; gpDisc(X, I[2], 13, 8, 7); gpDisc(X, I[2], 6, 13, 3); gpDisc(X, I[2], 20, 13, 3); X.save(); X.beginPath(); X.rect(0, 0, 13, 9); X.clip(); gpDisc(X, I[3], 13, 8, 7); X.restore();
  X.globalCompositeOperation = 'destination-out'; gpDisc(X, '#000', 13, 8, 3); gpDisc(X, '#000', 6, 13, 1); gpDisc(X, '#000', 20, 13, 1); X.globalCompositeOperation = 'source-over';
  gbPx(X, 8, 3, 3, 1, I[4]); gbPx(X, 11, 15, 4, 29, I[2]); gbPx(X, 11, 15, 1, 29, I[3]); gbPx(X, 14, 15, 1, 29, I[1]); gbPx(X, 9, 17, 8, 2, I[3]); gbPx(X, 9, 19, 8, 1, I[1]); gbPx(X, 9, 22, 8, 2, I[2]);
  gbPx(X, 15, 33, 7, 4, I[2]); gbPx(X, 15, 33, 7, 1, I[3]); gbPx(X, 15, 39, 5, 4, I[2]); gbPx(X, 20, 35, 2, 2, I[1]); gbPx(X, 11, 44, 4, 2, I[1]); gbPx(X, 12, 27, 2, 3, '#7a3a1a'); gbPx(X, 17, 40, 2, 2, '#7a3a1a'); gbPx(X, 5, 12, 1, 2, '#7a3a1a');
  return gpOut(c, I[0], GP.RIM); }

/* wear for the second drawing */
function gbdTorsoW(img, lv) { const C = GP.C; return gbWreck(img, X => { gbdVialW(X, 132, 92, 21); gbwRip(X, [[246, 108], [256, 130], [250, 152]], 4, '#05070a', C[4], 22); gbwRip(X, [[72, 106], [64, 128], [72, 146]], 3, '#05070a', C[4], 23); gbwBite(X, 268, 94, 6, 5, 24, C[0]);
    if (lv > 1) { gbdVialW(X, 98, 66, 25); gbdVialW(X, 180, 130, 26); gbwRip(X, [[150, 76], [164, 100], [154, 128]], 5, '#05070a', GP.L[4], 28); gbwBite(X, 52, 100, 7, 6, 29, C[0]); gbwBite(X, 204, 24, 7, 6, 30, C[0]); gbwRip(X, [[204, 70], [216, 92], [208, 114]], 4, '#05070a', C[4], 31); gbwRip(X, [[100, 122], [92, 142], [102, 160]], 4, '#05070a', C[4], 32); gbwBite(X, 120, 105, 6, 5, 33, C[0]); } }); }

/* ================= PESTDOKTORN: the fight =================
   He opens the sluice: the street floods and only the roofs are safe, and there his beak comes looking. Between floods he
   stabs with the beak (which then sticks: strike the mask) and throws vials that leave poison standing. The key round his neck is his heart. */
const GBDC = { EYE: ['#d8f05a', '#f0d040', '#ff7a2a'], EYE2: ['#fbffd8', '#fff6c0', '#ffe0a0'], DK: ['#5a6a0e', '#7a5a0e', '#8a2a0a'], HY: 102, TIP: 62,
  DECK: [['peck', 'vials', 'flood', 'peck', 'vials'], ['peck', 'flood', 'vials', 'peck', 'vials', 'flood'], ['vials', 'flood', 'peck', 'vials', 'peck', 'flood']],
  GAP: [1.2, 0.9, 0.6], TK: [1, 0.88, 0.76], REST: [1.8, 1.6, 1.35], NPK: [1, 2, 2], NV: [3, 4, 5], FPK: [1, 2, 3] };
GBDEF.doctor = GBDEF.plague = { name: 'PESTDOKTORN', sub: 'HAN SOM BEHÖLL SLUSSNYCKELN', hp: 175, introT: 4.2, deathT: 6.4, talk: null, plats: [[-140, 30, 72], [140, 30, 72], [-52, 62, 72]],
  plat(p, x0, y) { const sp = this.spr, PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0], X = x0 - 2; if (!sp.roof) return; if (p.y > GY - 50) g.drawImage(sp.roof, X, y - 2); else { for (const s of [8, 66]) { g.fillStyle = PL[0]; g.fillRect(X + s - 1, y + 10, 5, GY - y - 10); g.fillStyle = PL[5]; g.fillRect(X + s, y + 10, 3, GY - y - 10); g.fillStyle = PL[8]; g.fillRect(X + s, y + 10, 1, GY - y - 10); } line(g, X + 10, y + 14, X + 66, y + 36, PL[0], 3); line(g, X + 10, y + 14, X + 66, y + 36, PL[5], 1); line(g, X + 66, y + 14, X + 10, y + 36, PL[0], 3); line(g, X + 66, y + 14, X + 10, y + 36, PL[4], 1); g.drawImage(sp.walk, X, y - 2); } }, dust: ['#525e32', '#8a965a', '#12160e'],
  bake: [s => { s.scene = gbdScene(); s.roof = gbdRoof(1); s.walk = gbdRoof(0); }, s => { s.torso = gbdTorso(); }, s => { s.head = gbdHead(); }, s => { s.capL = gbdCap(-1); s.capR = gbdCap(1); }, s => { s.ua = gbdArm(0); s.fa = gbdArm(1); s.elbow = gbdElbow(); }, s => { s.hands = ghSkins(0); s.cen = gbdCenser(); s.key = gbdKey(); }, s => { s.head1 = gbdHeadW(s.head, 1); s.head2 = gbdHeadW(s.head, 2); }, s => { s.torso1 = gbdTorsoW(s.torso, 1); s.torso2 = gbdTorsoW(s.torso, 2); }],
  init() { const mkH = s => ({ s, x: s * 186, y: GY + 90, tx: s * 186, ty: GY + 90, k: 5, pose: 'open', fl: s < 0, open: false, restT: 0, busy: 0, ctrl: false, floor: false, ca: 0, cv: 0, mvx: 0, jit: 0, lp: 'open', ct: 0, sl: 0, up: 0, fell: 0, pn: gbPart(s < 0 ? 'handL' : 'handR', 20, 38, 1).gname });
    GB.c = { hands: [mkH(-1), mkH(1)], head: { x: 0, y: 110, vx: 0, vy: 0, tx: 0, ty: 110, tilt: 0, tv: 0, down: 0, landed: 0, fast: 0, pn: gbPart('head', 20, 60, 1.6).gname }, core: { low: 0, restT: 0, ang: 0, av: 0, gone: 0, pn: gbPart('core', 13, 36, 1.6).gname },
      wl: 0, wT: 0, wtk: 0, F: [], pools: [], sway: 0, sv: 0, tsway: 0, dip: 0, dv: 0, rise: 180, eye: 0, eyeK: 0, teye: 0, atk: null, gap: 1.2, deck: [], di: 0, next: '', trans: null, stag: 0, need: GB.S.max * 0.14, stagT: 0, addCd: 6, reveal: 0, sink: 0, boomT: 0, tgtI: 0, last: '',
      decals: [], rings: [], toll: 0, trem: 0, dustT: 1, i0: 0, i1: 0, d0: 0, d1: 0, seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.atk = null; C.F = []; C.pools = []; C.wT = 0; C.trans = null; C.stagT = 0; C.head.fast = 0; for (const h of C.hands) { h.ctrl = false; h.restT = 0; h.open = false; } C.core.restT = 0; C.head.down = 0; },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n === 'handL' || n === 'handR') { C.stag += dealt; C.hands[n === 'handL' ? 0 : 1].jit = 0.14; for (let i = 0; i < (heavy ? 8 : 4); i++) part(e.px + rnd(-12, 12), e.py - rnd(8, 40), dir * rnd(20, 120), -rnd(20, 140), rnd(0.4, 0.9), GBD[4][3 + floor(random() * 4)], { g: 620, s: 1 + floor(random() * 2) }); noise(0.12, 300, 0.3); }
    else if (n === 'head') { C.head.tv += dir * (heavy ? 1.6 : 0.8); sparks(e.px, e.py - 20, heavy ? 10 : 5, '#ffd27a'); tone(heavy ? 300 : 420, 260, 0.2, 0.1, 'square'); for (let i = 0; i < (heavy ? 8 : 4); i++) part(e.px + rnd(-10, 10), e.py - rnd(10, 60), dir * rnd(10, 90), -rnd(10, 110), rnd(0.5, 1), GBD[1][4 + floor(random() * 4)], { g: 500, s: 1 + floor(random() * 2) }); }
    else { C.core.av += dir * (heavy ? 8 : 5); sparks(e.px, e.py - 18, heavy ? 12 : 6, '#d8f05a'); tone(880, 700, 0.3, 0.12, 'triangle'); }
    C.sv += dir * (heavy ? 60 : 24); C.dv += heavy ? 30 : 12; },
  sync() { const S = GB.S; if (S.phase >= 2) plats = plats.filter(p => !p.gb || p.y > GY - 50); try { $('boss').textContent = S.phase === 2 ? 'PESTDOKTORN · VATTNET STIGER' : S.phase === 3 ? 'PESTDOKTORN · FEBERN' : 'PESTDOKTORN'; } catch (e) { } },
  intro(t, dt) { gbdIntro(t, dt); }, upd(dt) { gbdUpd(dt); }, death(t, dt) { gbdDeath(t, dt); }, back(cx) { gbdBack(cx); }, front(cx) { gbdFront(cx); } };
const gbdLive = C => C.eye > 0.05 ? 1 : 0;
function gbdBreath(C, lag) { return sin(GB.rt * 0.9 - (lag || 0)) * gbdLive(C); }
function gbdShoulder(C, s) { return [GB.zx + s * 98 + C.sway, 130 + C.rise + C.dip + gbdBreath(C, 0.3) * 2 + s * sin(GB.rt * 0.5) * gbdLive(C)]; }
function gbdHeadPos(C) { return [GB.zx + C.head.x + C.sway * 0.5, C.head.y + C.rise * 0.9 + C.dip * 0.5 + gbdBreath(C, 0.7) * (C.head.fast ? 0 : 2)]; }
function gbdCorePos(C) { const mx = GB.zx + C.sway + 24, my = 142 + C.rise + C.dip, l = 22 + C.core.low * 30; return [mx + sin(C.core.ang) * l, min(GY - 20, my + cos(C.core.ang) * l)]; }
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
  const co = C.core; if (co.restT > 0) co.restT -= dt; co.low += ((co.restT > 0 ? 1 : 0) - co.low) * min(1, dt * 5); co.av += (-co.ang * 18 - co.av * 0.9 - C.sv * 0.014 + sin(GB.rt * 1.8) * 2 * gbdLive(C)) * dt; co.ang = clamp(co.ang + co.av * dt, -0.8, 0.8);
  const cp = gbdCorePos(C); P.core.px = cp[0]; P.core.py = min(GY, cp[1] + 22); P.core.open = co.restT > 0.15 && co.low > 0.7 && !hd.down;
  gbcSpring(C, 'sway', 'sv', C.tsway, dt, 30, 6.5); gbcSpring(C, 'dip', 'dv', 0, dt, 80, 8.5); C.eyeK += (C.teye - C.eyeK) * min(1, dt * 12); S.x = cp[0]; S.y = cp[1] + 22; S.px = S.x; S.py = S.y;
  C.wl += clamp(C.wT - C.wl, -dt / 0.6, dt / 0.45);
  for (const d of C.decals) d.t -= dt; C.decals = C.decals.filter(d => d.t > 0); if (C.decals.length > 14) C.decals.shift(); for (const r of C.rings) r.t += dt; C.rings = C.rings.filter(r => r.t < r.max); C.trem = max(0, C.trem - dt * 3);
  /* the censer smokes, his breath rattles in the beak */
  if (gbdLive(C)) { C.dustT -= dt; if (C.dustT <= 0) { C.dustT = rnd(0.12, 0.3); const h = C.hands[1]; if (h.pose !== 'fist' && h.y < GY - 20) { const x = zx + h.x + sin(h.ca) * 34, y = h.y + 4 + cos(h.ca) * 34; part(x + rnd(-3, 3), y - 8, rnd(-10, 10), -rnd(14, 34), rnd(0.9, 1.7), random() < 0.5 ? '#8a8e34' : '#52591f', { s: 2 + floor(random() * 2), a: 0.45, dr: 1.2, g: -10 }); } if (random() < 0.3) part(hp[0] + rnd(-4, 4), hp[1] + 60, rnd(-10, 10), rnd(6, 22), rnd(0.6, 1.1), '#c8c466', { s: 2, a: 0.3, dr: 1.2 }); } }
  const L = [[hp[0], hp[1], 60, 1], [cp[0], cp[1], 50, 1], [zx - 100 + C.sway, 110 + C.rise, 60, 0.8], [zx + 100 + C.sway, 110 + C.rise, 60, 0.8], [zx, 150, 90, 0.5]]; for (const h of C.hands) if (h.y < GY + 30) L.push([zx + h.x, h.y - 20, 40, 0.9]); gbLights(L); }
/* one stab of the beak. Returns true when it is over */
function gbdPeck(C, a, dt, ph, T, stuckT, open) { const zx = GB.zx, hd = C.head, lv = alive(); let pk = a.pk; if (!pk) { const tg = gbcTarget(C); if (!tg) return true; pk = a.pk = { st: 'aim', t: 0, T, x: clamp(tg.x - zx, -200, 200), y: GY, tgi: heroes.indexOf(tg), open: open ? 1 : 0, sT: stuckT }; tone(500, 300, 0.3, 0.12, 'square'); }
  pk.t += dt; const tg = heroes[pk.tgi];
  if (pk.st === 'aim') { const u = pk.t / pk.T; if (u < 0.45 && tg && tg.st !== 'dead') { pk.x = clamp(tg.x + (tg.vx || 0) * 0.1 - zx, -200, 200); pk.y = gbdFloor(tg.x, tg.y); } hd.fast = 0; hd.tx = pk.x; hd.ty = GBDC.HY - 22 - u * 8; C.tsway = pk.x * 0.22; C.teye = u < 0.45 ? -0.7 : 1; C.trem = max(C.trem, u * 0.4); if (pk.t >= pk.T) { pk.st = 'stab'; pk.t = 0; hd.fast = 1; hd.ty = pk.y - GBDC.TIP + 3; noise(0.2, 900, 0.4, 0.6, 0, 2400); } }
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
  if (C.stagT > 0) { C.stagT -= dt; C.teye = -1; if (C.stagT <= 0.7 && C.head.down) { C.head.down = 0; C.head.landed = 0; C.head.ty = HY; dust(zx + C.head.x, 8); C.dv -= 70; C.toll = 0.6; sfx.roar(); shake = max(shake, 7); } if (C.stagT <= 0) C.gap = 0.5; }
  else if (C.stag >= C.need) { C.stag = 0; C.need *= 1.3; C.stagT = 4; C.atk = null; C.F = []; C.wT = 0; C.head.fast = 0; C.head.down = 1; C.head.landed = 0; C.head.tx = clamp(nh ? (nh.x - zx) * 0.5 : 0, -70, 70); C.head.ty = GY - GBDC.TIP + 4; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = clamp(h.x, -200, 200); if (abs(h.tx - C.head.tx) < 60) h.tx = C.head.tx + h.s * 80; h.ty = GY; h.k = 7; h.floor = true; h.open = true; h.restT = 3.4; }
    sfx.roar(); shake = max(shake, 12); slow = max(slow, 0.4); flash = max(flash, 0.15); C.toll = 1; C.dv += 140; const m = gbdHeadPos(C); dmgNum(m[0], max(74, m[1] - 40), 'BRUTEN', '#ffe08a', 1); }
  else {
    if (!C.atk) { C.head.tx = clamp(nh ? (nh.x - zx) * 0.14 : 0, -30, 30); C.head.ty = HY; C.tsway = sin(GB.rt * 0.4) * 3; C.gap -= dt; if (C.gap <= 0 && lv.length) gbdPick(C, ph); }
    const a = C.atk; if (a) { a.t += dt;
      if (a.type === 'peck') { const last = a.n <= 1; if (gbdPeck(C, a, dt, ph, max(0.6, (a.first ? 0.72 : 0.9) * GBDC.TK[ph]), last ? GBDC.REST[ph] : 0.3, last)) { a.first = 1; if (--a.n <= 0) { C.atk = null; C.gap = GBDC.GAP[ph]; } } }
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
/* ---------------- drawing ---------------- */
function gbdHeadDraw(cx, front) { const C = GB.c, sp = GB.def.spr, t = GB.rt, S = GB.S, ph = S.phase - 1, hp = gbdHeadPos(C), tr = C.trem > 0.05 ? C.trem : 0, hx = round(hp[0] - cx + (tr ? sin(t * 61) * 1.2 * tr : 0)), hy = round(hp[1] + (tr ? sin(t * 47) * tr : 0)), hot = GB.hitT > 0, col = GBDC.EYE[ph], P = GB.pn, Cl = GBD[0];
  /* the cowl stretches after the head when it strikes */
  { const nx = GB.zx + C.sway - cx, ny = 106 + C.rise + C.dip, d = hypot(hx - nx, hy - 6 - ny); if (d > 24) { const n = floor(d / 8); for (let i = 1; i < n; i++) { const u = i / n, x = round(nx + (hx - nx) * u), y = round(ny + (hy - 6 - ny) * u), w = round(17 - 4 * sin(u * PI)); g.fillStyle = Cl[0]; g.fillRect(x - w - 1, y - 5, w * 2 + 2, 10); g.fillStyle = Cl[i & 1 ? 3 : 2]; g.fillRect(x - w, y - 4, w * 2, 8); g.fillStyle = Cl[5]; g.fillRect(x - w, y - 4, 4, 8); g.fillStyle = Cl[1]; g.fillRect(x + w - 5, y - 4, 5, 8); } } }
  const tl = abs(C.head.tilt) > 0.012 ? C.head.tilt : 0; g.save(); if (tl) { g.translate(hx, hy - 10); g.rotate(tl); g.translate(-hx, -(hy - 10)); }
  const wl = GB.stage === 'death' ? 2 : ph, hsp = sp['head' + wl] || sp.head; g.drawImage(hsp, hx - 65, hy - 52); if (P.head.flash > 0) gbcAdd(() => { g.globalAlpha = 0.5; g.drawImage(hsp, hx - 65, hy - 52); });
  { const nh = alive().length ? near({ x: hp[0] }) : null, look = nh ? clamp((nh.x - hp[0]) / 50, -3, 3) : 0, e = C.eye, k = C.eyeK, c0 = hot ? '#ffffff' : col, c1 = hot ? '#ffffff' : GBDC.EYE2[ph];
    for (const s of [-1, 1]) { const ex = hx + s * 17, ey = hy - 2, lk = round(look * 0.8), sl = round(clamp(C.sway * 0.12 + sin(t * 0.7) * 0.8, -1, 1));
      /* domed glass: a dim crescent low in it for depth, one small light far back, a curved reflection that slides as he sways */
      if (e > 0.02) { g.fillStyle = GBDC.DK[ph]; g.fillRect(ex - 3, ey + 5, 7, 1); g.fillRect(ex + 3, ey + 3, 2, 2); g.fillRect(ex - 5, ey + 3, 2, 2);
        const dim = e < 0.5 || k < -0.85 || (s < 0 && k <= 0.5), big = k > 0.5, w = big ? 5 : dim ? 2 : 3, hh = big ? 4 : dim ? 1 : 2, px = ex - (w >> 1) + lk, py = ey + 1 - (hh >> 1); g.fillStyle = dim ? GBDC.DK[ph] : c0; g.fillRect(px, py, w, hh); if (!dim) { g.fillStyle = c1; g.fillRect(px + 1, py + (big ? 1 : 0), w - 2, big ? 2 : 1); } if (big) { g.fillStyle = c0; g.fillRect(px - 1, py + 1, w + 2, 2); g.fillStyle = '#ffffff'; g.fillRect(px + 2, py + 1, 1, 2); } }
      g.fillStyle = '#aab292'; for (const [x, y] of [[-5, -1], [-5, -2], [-4, -3], [-4, -4], [-3, -5], [-2, -5]]) g.fillRect(ex + x + sl, ey + y, 1, 1); g.fillStyle = '#f4f8e0'; g.fillRect(ex - 4 + sl, ey - 4, 1, 2); g.fillStyle = '#5a6448'; g.fillRect(ex + 4 - sl, ey + 4, 1, 1); g.fillRect(ex + 3 - sl, ey + 5, 1, 1);
      if (s < 0) { g.fillStyle = '#5c6248'; for (let y = 0; y < 6; y++) for (let x = -5; x < 6; x++) if (x * x + (y + 1) * (y + 1) < 40 && BAYER[((x + 8) & 3) + ((y & 3) << 2)] < 2 + y * 2) g.fillRect(ex + x, ey + y, 1, 1); g.fillStyle = '#d8e0c0'; g.fillRect(ex + 2, ey - 5, 1, 3); g.fillRect(ex + 1, ey - 2, 1, 2); g.fillRect(ex + 2, ey, 1, 2); } } }
  /* the lenses: one cracks, then the other breaks out of its ring */
  if (wl > 0) { const ex = hx - 17, ey = hy - 2; g.fillStyle = '#eef8e0'; for (const [x, y, w, h] of [[-6, -5, 1, 3], [-5, -2, 3, 1], [-2, -1, 1, 3], [-1, 2, 3, 1], [2, 3, 1, 3], [-3, -1, 1, 1], [-4, 1, 1, 2], [0, -4, 1, 2], [1, -5, 2, 1]]) g.fillRect(ex + x, ey + y, w, h); }
  if (wl > 1) { const ex = hx + 17, ey = hy - 2, Br = GBD[2]; g.fillStyle = '#05070a'; g.fillRect(ex - 2, ey - 9, 10, 8); g.fillRect(ex + 3, ey - 2, 6, 7); g.fillStyle = Br[1]; g.fillRect(ex + 7, ey - 10, 3, 2); g.fillRect(ex + 9, ey - 3, 2, 4); g.fillStyle = '#eef8e0'; g.fillRect(ex - 3, ey - 7, 1, 3); g.fillRect(ex - 2, ey - 4, 2, 1); g.fillRect(ex + 2, ey + 1, 1, 3); g.fillRect(ex + 4, ey - 6, 2, 1); g.fillRect(ex - 6, ey + 2, 3, 1); }
  g.restore(); }
function gbdBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt; if (!C || !sp.scene) return; const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, P = GB.pn, PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0];
  gbExtClip(X0); gbExtDraw(sp, 'scene', X0, 0);
  if (rv >= 1) g.drawImage(sp.scene, X0, 0); else for (let c = 0; c < 59; c++) { const hh = round(214 * clamp((rv * 1.7 - hash(c, 1) * 0.5) * 2, 0, 1)); if (hh > 0) g.drawImage(sp.scene, c * 8, 214 - hh, 8, hh, X0 + c * 8, 214 - hh, 8, hh); }
  if (rv < 0.4) return;
  const cp = gbdCorePos(C), tx = round(zx - 160 + C.sway - cx), ty = round(70 + C.rise + C.dip + gbdBreath(C, 0) * 1.6), lit = C.eye > 0.5, col = GBDC.EYE[ph];
  g.drawImage(sp['torso' + (GB.stage === 'death' ? 2 : GB.S.phase - 1)] || sp.torso, tx, ty);
  const arms = C.hands.map(h => { const sh = gbdShoulder(C, h.s), wr = gbdWrist(h), wx = wr[0], wy = wr[1], dx = wx - sh[0], w = gbSm((dx * h.s + 50) / 100), a = enmIK(sh[0], sh[1], wx, wy, 152, 152, h.s), b = enmIK(sh[0], sh[1], wx, wy, 152, 152, -h.s); return [sh[0] - cx, sh[1], gbLerp(b[0], a[0], w) - cx, gbLerp(b[1], a[1], w), wx - cx, wy, h]; });
  for (const a of arms) { gbLimb(sp.ua, a[0], a[1], a[2], a[3], a[6].s < 0, 20); gbcLit(a[0], a[1], a[2], a[3], 19, 15, 0.12, 0.92, GBD[0]); }
  for (const a of arms) g.drawImage(a[6].s < 0 ? sp.capL : sp.capR, round(a[0]) - 52, round(a[1]) - 66);
  /* the sluice key on its chain */
  if (!C.core.gone) { const X = round(cp[0] - cx), Y = round(cp[1]), op = P.core.open, an = C.core.ang, mx = zx + C.sway + 24 - cx, my = 142 + C.rise + C.dip, pul = 0.5 + 0.5 * sin(t * 6); gbChainLive(mx, my, X - sin(an) * 22, Y - cos(an) * 22, 0, false, 0); g.save(); g.translate(X, Y); g.rotate(-an); g.drawImage(sp.key, -13, -22); { const n = C.wd && C.wd.core || 0; if (n > 1) { g.fillStyle = '#05070a'; g.fillRect(-3, -12, 1, 5); g.fillRect(-2, -8, 3, 1); } if (n > 4) { g.fillStyle = '#05070a'; g.fillRect(2, 0, 1, 6); g.fillRect(0, 5, 3, 1); g.fillStyle = '#d8ff6a'; g.fillRect(3, 1, 1, 2); } if (n > 7) { g.fillStyle = '#05070a'; g.fillRect(-6, 10, 5, 4); g.fillRect(4, -16, 4, 4); } } if (op || P.core.flash > 0) gbcAdd(() => { g.globalAlpha = P.core.flash > 0 ? 1 : 0.35 + pul * 0.3; g.drawImage(sp.key, -13, -22); }); g.restore(); if (lit) glow(X, Y, op ? 34 + pul * 8 : 16, 'rgba(220,240,110,0.9)', op ? 0.5 : 0.2); }
  if (!(C.head.fast || C.head.down)) gbdHeadDraw(cx, false);
  for (const a of arms) { const h = a[6]; gbLimb(sp.fa, a[2], a[3], a[4], a[5], h.s < 0, 20); gbcLit(a[2], a[3], a[4], a[5], 14, 11, 0.06, 0.6, GBD[0]); if (P[h.pn].flash > 0) gbcAdd(() => { g.globalAlpha = 0.5; gbLimb(sp.fa, a[2], a[3], a[4], a[5], h.s < 0, 20); }); g.drawImage(sp.elbow, round(a[2]) - 22, round(a[3]) - 22); }
  /* the water he stands in: hard bright lines sliding across black, rings where his coat breaks it */
  { const y0 = 176 - round(C.wl * 6); g.fillStyle = 'rgba(4,5,2,0.72)'; g.fillRect(X0, y0, 472, GY - y0); { const wt = GB.rt, wf = floor(wt * 5); for (let i = 0; i < 59; i++) { const x = X0 + i * 8, yy = y0 + (sin(wt * 2.2 + i * 0.7) > 0.3 ? -1 : 0); g.fillStyle = PL[3]; g.fillRect(x, yy, 8, 2); if (hash(i, wf >> 1) < 0.4) { g.fillStyle = PL[5]; g.fillRect(x + 1, yy, 5, 1); if (hash(i, wf + 9) < 0.35) { g.fillStyle = PL[6]; g.fillRect(x + 2, yy, 2, 1); } } } } for (let i = 0; i < 22; i++) { const y = y0 + 3 + (i * 7) % (GY - y0 - 3), x = ((hash(i, 7) * 472 + t * (8 + (i % 5) * 6) * (i & 1 ? 1 : -1)) % 472 + 472) % 472, w = 6 + (i * 5) % 16; g.fillStyle = i % 3 ? PL[4] : PL[7]; g.fillRect(X0 + round(x), y, w, 1); } for (let k = 0; k < 3; k++) { const u = (t * 0.5 + k / 3) % 1, w = round(70 + u * 90); if ((u > 0.7) && (floor(t * 10) & 1)) continue; g.fillStyle = u < 0.5 ? PL[8] : PL[5]; g.fillRect(tx + 160 - w, y0 + 2 + k * 2, round(w * 0.5), 1); g.fillRect(tx + 160 + round(w * 0.5), y0 + 2 + k * 2, round(w * 0.5), 1); } }
  for (const d of C.decals) { const X = round(zx + d.x - cx); if (d.t < 1 && (floor(t * 10) & 1)) continue; g.fillStyle = '#040502'; for (let i = 0; i < 4; i++) { const k = hash(d.x | 0, i), s = i & 1 ? 1 : -1, l = round(5 + k * 9); g.fillRect(X + (s > 0 ? 2 : -l - 2), GY - 1 - (i % 3), l, 1); } g.fillRect(X - 2, GY - 3, 4, 3); }
}
function gbdFront(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C || !sp.key) return; const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, on = floor(t * 12) & 1, P = GB.pn, PL = typeof PLAG !== 'undefined' ? PLAG : GBD[0], rv = GB.stage === 'intro' ? C.reveal : 1; if (rv < 0.4) return;
  const pk = a && a.pk; if (pk && pk.st !== 'stuck') { const X = round(zx + pk.x - cx), aim = pk.st === 'aim'; gbtMark(X, pk.y, 18, aim ? pk.t / pk.T : 1, aim ? pk.T - pk.t : 0, 1, 14, { sh: 1 }); if (aim) gbtGrit(round(P.head.px - cx), P.head.py - 4, pk.y, 3, 14, GBT.P[1][2]); }
  /* the flood is announced along the whole street; the roofs light up as the way out */
  if (a && a.type === 'flood' && a.st === 'tele') gbtSeep(X0, 472, GY, a.t / a.T, a.T - a.t, 1);
  for (const f of C.F) { if (!f.pl) continue; const X = round(zx + f.x - cx), u = clamp(1 - f.warn / f.w0, 0, 1); gbtMark(X, f.y, 16, u, f.warn, 1, 50 + floor(f.k * 90), { sh: 1 }); const sx = zx + f.sx - cx, vx = sx + (X - sx) * u, vy = f.sy + (f.y - f.sy) * u - sin(u * PI) * 70, sp_ = floor(t * 16 + f.k * 4) & 3; g.fillStyle = '#05070a'; g.fillRect(round(vx) - 4, round(vy) - 6, 8, 12); g.fillStyle = '#8aa81e'; g.fillRect(round(vx) - 3, round(vy) - 5, 6, 10); g.fillStyle = '#d8f05a'; g.fillRect(round(vx) - 3, round(vy) - 5 + sp_, 6, 4); g.fillStyle = '#f4ffb0'; g.fillRect(round(vx) - 3, round(vy) - 5, 1, 10); g.fillStyle = GBD[1][6]; g.fillRect(round(vx) - 2 + (sp_ & 1), round(vy) - 8, 4, 2); glow(vx, vy, 12, 'rgba(220,240,110,0.9)', 0.35); }
  for (const p of C.pools) { const X = round(zx + p.x - cx), k = min(1, p.t / 0.5), w = round(15 * k); g.fillStyle = '#3a4a0e'; g.fillRect(X - w - 1, p.y - 2, w * 2 + 2, 3); g.fillStyle = '#8aa81e'; g.fillRect(X - w, p.y - 2, w * 2, 2); g.fillStyle = '#d8f05a'; for (let i = 0; i < 4; i++) { const bx = X - w + 2 + ((i * 9 + floor(t * 6)) % max(1, w * 2 - 3)); g.fillRect(bx, p.y - 2 - ((floor(t * 9) + i) % 3), 2, 2); } }
  if (C.head.fast || C.head.down) gbdHeadDraw(cx, true);
  for (const r of C.rings) { if (r.t < 0) continue; const u = r.t / r.max; if (u > 0.7 && on) continue; gbcRing(zx + r.x - cx, r.y, 8 + r.r * (1 - (1 - u) * (1 - u)), '#ffffff', PL[9], u < 0.35 ? 40 : 24); }
  g.save(); g.beginPath(); g.rect(X0 - 20, 0, 512, GY + 1); g.clip();
  for (const h of C.hands) { const up = gbdUp(h), HH = ghPick(sp.hands, h, up, gbdFlex(h)), img = HH.img, X = round(zx + h.x - cx) + (h.jit > 0 ? (floor(t * 40) & 1 ? 1 : -1) : 0), Y = round(gbdHy(h)) - 58, pl = ghPlace(HH, Y + 58); if (h.y > GY + 70) continue;
    if (h.s > 0 && h.pose !== 'fist' && !(h.restT > 0)) { const x1 = X + sin(h.ca) * 34, y1 = Y + 62 + cos(h.ca) * 34; gbChainLive(X, Y + 44, x1, y1 - 14, 0, false, 0); g.drawImage(sp.cen, round(x1) - 15, round(y1) - 16); g.fillStyle = on ? '#d8f05a' : '#8aa81e'; g.fillRect(round(x1) - 8, round(y1) + 3, 2, 5); g.fillRect(round(x1) - 1, round(y1) + 3, 2, 5); g.fillRect(round(x1) + 6, round(y1) + 3, 2, 5); }
    g.save(); g.translate(X, pl[1]); g.drawImage(img, pl[0], 0); gbwCuts(min(8, (C.wd && C.wd[h.pn] || 0) >> 1), 0, HH.p === 'rest' ? HH.bot - 26 : 40, 11, 8, h.s * 7 + 40, '#05070a', '#9adf2a'); if (P[h.pn].flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(img, pl[0], 0); } g.restore(); }
  g.restore();
  /* the flood in front of everything: a hard-edged sheet with a bright lip */
  if (C.wl > 0.02) { const hh = round(20 * C.wl), y0 = GY - hh; g.fillStyle = 'rgba(42,47,18,0.62)'; g.fillRect(X0, y0, 472, hh + 2); g.fillStyle = PL[9]; for (let x = 0; x < 472; x += 4) g.fillRect(X0 + x, y0 + round(sin(x * 0.11 + t * 5) * 1.3), 4, 1); g.fillStyle = PL[6]; for (let i = 0; i < 16; i++) { const x = ((hash(i, 17) * 472 + t * (30 + (i % 4) * 14) * (i & 1 ? 1 : -1)) % 472 + 472) % 472; g.fillRect(X0 + round(x), y0 + 3 + (i * 5) % max(1, hh - 2), 8 + (i % 3) * 5, 1); }
    for (const x of heroes) if (x.st !== 'dead' && x.y > y0) { g.fillStyle = PL[11] || '#e4e09a'; const X = round(x.x - cx); g.fillRect(X - 9, y0, 5, 1); g.fillRect(X + 5, y0, 5, 1); g.fillRect(X - 12, y0 + 1, 3, 1); g.fillRect(X + 10, y0 + 1, 3, 1); } }
  gbtFx(cx);
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) gbWeak(p.px - cx, p.py, p.w, p.h);
}

/* a hand held in the air is shown from below with its fingers up, and the two never hang at the same height */
function gbdUp(h) { return !h.floor && h.y < GY - 50; }
function gbdHy(h) { return h.y + (gbdUp(h) && h.s < 0 ? 16 : 0); }
const gbdFlex = h => h.ct > 0 || (h.pose === 'open' && !h.ctrl && !(h.restT > 0) && sin(GB.rt * 0.9 + h.s) > 0.9);
/* where the arm meets the hand, in world space */
function gbdWrist(h) { const HH = ghPick(GB.def.spr.hands, h, gbdUp(h), gbdFlex(h)), pl = ghPlace(HH, round(gbdHy(h))); return [GB.zx + h.x + pl[0] + HH.wx, pl[1] + HH.wy]; }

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
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5 - ax, py = y + 0.5 - ay, u = clamp((px * dx + py * dy) / l2, 0, 1), vx = px - dx * u, vy = py - dy * u, d = hypot(vx, vy), r = ra + (rb - ra) * u; if (d > r) continue; const i = y * S.w + x; let t;
    if (d > r - 1) { if (o.soft && S.ix[i]) { if (-(vx * 0.62 + vy * 0.78) > 0) continue; t = 1; } else t = 0; }
    else { const l = -(vx * 0.62 + vy * 0.78) / r; t = l > 0.6 && d < r - 1.7 ? 4 : l > 0.12 ? 3 : l > -0.45 ? 2 : 1; if (o.dk) t = max(1, t - o.dk); }
    let bs = base; if (o.rope && u > 0.12 && u < 0.88) { const k = floor((u * len + (px * dy - py * dx) / len * 0.5) / 2); if (k % 3 !== 0) { bs = o.rope; if (k % 3 === 1 && t > 1) t--; } }
    S.ix[i] = bs + t; } }
function ghSet(S, x, y, v, only) { const p = ghP(S, x, y), X = floor(p[0]), Y = floor(p[1]); if (X < 0 || Y < 0 || X >= S.w || Y >= S.h) return; const i = Y * S.w + X; if (only && !S.ix[i]) return; S.ix[i] = v; }
function ghLine(S, a, b, v) { const n = Math.ceil(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) || 1; for (let i = 0; i <= n; i++) ghSet(S, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, v, 1); }
/* a finger: k knuckle, ang degrees (0 right, -90 up), L three lengths, r0 radius at the root, bend degrees added at each joint. Returns its joints */
function ghFinger(S, k, ang, L, r0, bend, base, o) { o = o || {}; const J = [k]; let a = ang * PI / 180, p = k, r = r0; const tp = o.taper || 0.86;
  for (let i = 0; i < L.length; i++) { const q = [p[0] + cos(a) * L[i], p[1] + sin(a) * L[i]], r1 = r * tp; ghBone(S, p, q, r, i === L.length - 1 ? r1 * 0.92 : r1, base, { soft: i > 0 || o.soft, dk: o.dk, rope: o.rope && i < 2 ? o.rope : 0 }); J.push(q); p = q; r = r1; a += (Array.isArray(bend) ? bend[i] || 0 : bend) * PI / 180; }
  /* knuckles catch the light; a seam runs down the shaded side */
  if (!o.dk) for (let i = 0; i < J.length - 1; i++) { ghSet(S, J[i][0] - 1.5, J[i][1] - 1.5, base + 4, 1); ghSet(S, J[i][0] - 0.5, J[i][1] - 1.5, base + 3, 1); }
  if (o.seam) for (let i = 1; i < J.length; i++) { const dx = J[i][0] - J[i - 1][0], dy = J[i][1] - J[i - 1][1], d = hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, s = (nx * 0.62 + ny * 0.78) > 0 ? 1 : -1, off = r0 * 0.38 * s; ghLine(S, [J[i - 1][0] + nx * off + dx / d * 2, J[i - 1][1] + ny * off + dy / d * 2], [J[i][0] + nx * off - dx / d, J[i][1] + ny * off - dy / d], base + 1); }
  return J; }
function ghCanvas(S, pal) { const c = mk(S.w, S.h), X = c.getContext('2d'), im = X.createImageData(S.w, S.h), d = im.data; for (let i = 0; i < S.ix.length; i++) { const v = S.ix[i]; if (!v) continue; const q = hex(pal[v]); d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = 255; } X.putImageData(im, 0, 0); return c; }
/* the poses. Drawn for a hand whose thumb is on the left, 64 x 64. Each returns the sprite and where the wrist joins the arm: [x, y, direction the arm leaves in, degrees] */
const GH_F = { /* knuckle, angle, lengths, root radius, bend per joint: index, middle, ring, little */
  open: [[[19, 34], -109, [11, 8, 7], 4.9, [10, 14]], [[28, 29], -95, [13, 9, 8], 5.1, [4, 8]], [[38, 29], -80, [12, 9, 7], 4.9, [-5, -9]], [[47, 34], -61, [9, 7, 5], 4.2, [-10, -14]]],
  curl: [[[19, 34], -106, [9, 7, 6], 4.9, [118, 34]], [[28, 29], -94, [10, 8, 6], 5.1, [126, 30]], [[38, 29], -82, [10, 7, 6], 4.9, [-128, -30]], [[47, 34], -64, [8, 6, 5], 4.2, [-120, -34]]],
  fist: [[[19, 33], -100, [5, 9, 4], 5.2, [168, 20]], [[28, 30], -93, [6, 10, 4], 5.4, [172, 10]], [[38, 30], -86, [6, 10, 4], 5.2, [-172, -10]], [[47, 33], -78, [5, 8, 3], 4.5, [-166, -20]]] };
function ghHand(pose, mx, sk) { const fy = pose === 'hang', P0 = fy ? 'open' : pose, S = ghNew(64, 72, mx, fy), B = 1, C = 6, o = { seam: sk.seam, rope: sk.rope };
  if (pose === 'rest') { /* on the ground: heel of the palm and fingertips down, the palm arched, the knuckles the highest point */
    const W = [15, 37], K = [[39, 31], [41, 33], [43, 35], [41, 38]], An = [14, 20, 26, 33], Ln = [[9, 8, 7], [11, 9, 8], [12, 10, 8], [11, 9, 8]];
    ghBone(S, [20, 45], [38, 41], 4.5, 4, B, { dk: 2 });
    for (let i = 0; i < 4; i++) { ghBone(S, [W[0] + 3, W[1] + 1 + i], K[i], 6.4, 5.4, B, { soft: i > 0, dk: i < 2 ? 1 : 0 }); }
    for (let i = 0; i < 4; i++) ghFinger(S, K[i], An[i], Ln[i], 5 - (i === 0 ? 0.7 : 0), [44, 34], B, { dk: i < 1 ? 1 : 0, seam: o.seam && i > 1, rope: o.rope, soft: i < 1 });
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
  if (k === 2) return ghSet5({}, [null, '#05060e', '#161c36', '#344064', '#6f7ea0', '#c6d0e2', '#05060e', '#26222e', '#6a6068', '#b8ae9c', '#f4eeda', '#05060e', '#7a5a20', '#c8963c', '#ffe6a0', '#ffffff', D], '#05060e', '#50aaff');
  return ghSet5({ seam: 1 }, [null, '#12041a', '#3a2f40', '#7a725e', '#b4ae90', '#e4e0bc', '#1a0806', '#3a2418', '#5e4028', '#8a6a40', '#b89a5c', '#1a0806', '#7a5a20', '#c8963c', '#ffe6a0', '#ffffff', D], '#12041a', '#8a9458'); }
const ghUp = h => !h.floor && h.y < GY - 50, ghFlex = h => h.ct > 0 || (h.pose === 'open' && !h.ctrl && !(h.restT > 0) && sin(GB.rt * 0.9 + h.s) > 0.9);
function ghWrist(set, h) { const H = ghPick(set, h, ghUp(h), ghFlex(h)), pl = ghPlace(H, round(h.y)); return [GB.zx + h.x + pl[0] + H.wx, pl[1] + H.wy]; }
/* the hands work in front of the heroes */
function ghDrawAll(C, set, cx, cd, cl) { const P = GB.pn, t = GB.rt; for (const h of C.hands) { if (h.y > GY + 70) continue; const H = ghPick(set, h, ghUp(h), ghFlex(h)), X = round(GB.zx + h.x - cx) + (h.jit > 0 ? (floor(t * 40) & 1 ? 1 : -1) : 0), pl = ghPlace(H, round(h.y)); g.drawImage(H.img, X + pl[0], pl[1]);
    g.save(); g.translate(X, pl[1]); gbwCuts(min(8, (C.wd && C.wd[h.pn] || 0) >> 1), 0, H.p === 'rest' ? H.bot - 26 : 40, 11, 8, h.s * 7 + 40, cd, cl); g.restore(); if (P[h.pn].flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(H.img, X + pl[0], pl[1]); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } } }
