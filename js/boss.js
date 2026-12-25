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
function gbcHand(pose) { const S = gbScene(64, 58), A = (m, sd, o) => S.add(m, 0, 0, 64, 58, sd, o), dome = (x, y, r, zb) => A(0, gbCirc(x, y, r), { zf: (px, py) => zb + sqrt(max(0, 1 - (hypot(px - x, py - y) / (r + 1)) ** 2)) * 4 });
  if (pose === 'fist') { A(0, gbBox(32, 29, 26, 21, 9), { bev: 6 }); A(1, gbBox(32, 14, 18, 5.5, 3), { bev: 2, zb: 6 });
    for (let k = 0; k < 4; k++) { A(0, gbBox(11.5 + k * 13.7, 43, 6.2, 12, 4), { bev: 4, zb: 5 + (k === 1 || k === 2 ? 1 : 0) }); dome(11.5 + k * 13.7, 33, 6.6, 9); } A(0, gbCap(7, 30, 30, 27, 5.8, 4.6), { bev: 4, zb: 13 }); }
  else if (pose === 'open' || pose === 'curl') { A(0, gbBox(32, 22, 26, 15, 8), { bev: 6 }); A(1, gbBox(32, 18, 17, 6, 3), { bev: 2, zb: 6 });
    for (let k = 0; k < 4; k++) { const fx = 12 + k * 13.4, sp = (k - 1.5) * (pose === 'open' ? 0.9 : 0.2);
      if (pose === 'open') { A(0, gbCap(fx, 36, fx + sp, 46, 5.8, 5.2), { bev: 4, zb: 4 + (k & 1) }); A(0, gbCap(fx + sp, 47, fx + sp * 1.6, 54, 5, 4), { bev: 3.5, zb: 3 + (k & 1) }); }
      else { A(0, gbBox(fx, 47, 4.6, 4, 2), { bev: 2, zb: 1 }); A(0, gbCap(fx, 36, fx, 43, 5.9, 5.4), { bev: 4, zb: 5 + (k & 1) }); }
      dome(fx, 35, 6.4, 8); }
    if (pose === 'open') A(0, gbCap(7, 26, 3.5, 44, 5.2, 3.8), { bev: 3, zb: 2 }); else A(0, gbCap(7, 27, 12, 41, 5.2, 4.2), { bev: 3, zb: 9 }); }
  else { A(0, gbBox(30, 32, 13, 25, 6), { bev: 6 }); for (let k = 0; k < 4; k++) { A(0, gbCap(30 - k, 9 + k * 6.5, 47 - k * 0.6, 12 + k * 7.5, 5.2, 4.2), { bev: 4, zb: 4 + k }); dome(29 - k, 9 + k * 6.6, 5.6, 8 + k); } A(0, gbCap(32, 42, 49, 45, 5.4, 4.4), { bev: 4, zb: 9 }); A(1, gbBox(22, 34, 3.5, 20, 2), { bev: 2, zb: 7 }); }
  const c = gbShade(S, { k: 0.24, amb: 0.46, tf: 0.2, ul: (x, y) => y > 44 ? 0.6 : 0.15, ulc: GBC_WARM }), X = c.getContext('2d'), St = GBR[0], B = GBR[1], Bn = GBR[2];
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
  const a = z.x - 236, b = z.x + 236; plats = plats.filter(p => p.x + p.w < a || p.x > b).concat((D.plats || []).map(p => ({ x: z.x + p[0], y: GY - p[1], w: p[2], gb: 1 }))); traps = traps.filter(t => t.x < a || t.x > b); rocks = []; rockT = 99;
  try { T = Object.assign({}, T, { lights: T.lights.filter(l => l[0] < a - 40 || l[0] > b + 40) }); } catch (x) { gbErr(x); }
  try { const off = (z.x - 236) * 1.6 + 60, fw = fore.width, c = mk(fw, fore.height), X = c.getContext('2d'); X.drawImage(fore, 0, 0); for (let sx = 20; sx < 460; sx++) X.clearRect(((floor(sx + off) % fw) + fw) % fw, 0, 1, GY + 6); GB.fore0 = fore; GB.fore1 = c; fore = c; } catch (x) { gbErr(x); }
  if (!BLD.boss) { BLD.boss = D.dust || ['#6f7ea0', '#c6d0e2', '#222b4c']; GB.bld = 1; } }
function gbBakeStep() { const D = GB.def; if (!D || D.bi >= D.bake.length) return true; const t0 = Date.now(); do { D.bake[D.bi++](D.spr); } while (D.bi < D.bake.length && Date.now() - t0 < 3); return D.bi >= D.bake.length; }
function gbStart() { const D = GB.def, hp = D.hp * (twoP ? 1.5 : 1), S = gbMkEnt('self', 20, 40, 0); S.hp = S.max = hp; S.phase = 1; GB.S = S; GB.parts = []; GB.pn = {}; ens.push(S); bossRef = S; bossLag = 1; GB.stage = 'intro'; GB.t = 0; cineT = D.introT + 0.2; rockT = 99;
  for (const p of props) if (!p.dead && p.x > GB.zx - 236 && p.x < GB.zx + 236) { try { hitProp(p, 99, p.x < GB.zx ? -1 : 1, true); } catch (x) { } }
  D.init(); }
function gbPart(name, w, h, mult) { const e = gbMkEnt(name, w, h, mult); GB.parts.push(e); GB.pn[name] = e; ens.push(e); return e; }
function gbPin() { const S = GB.S; if (!S) return; S.st = 'spawn'; S.t = -1e9; S.vx = S.vy = 0; S.inv = 0; if (!isFinite(S.hp)) S.hp = S.max; if (ens.indexOf(S) < 0 && GB.stage !== 'done') ens.push(S);
  for (const p of GB.parts) { const op = p.open && GB.stage === 'fight'; p.st = op ? 'gopen' : 'spawn'; p.t = op ? max(0, p.t) : -1e9; p.x = p.px; p.y = p.py; p.vx = p.vy = 0; p.hp = p.max = 1e9; p.inv = 0; p.dead = false; p.elite = null; p.blink = 0; if (ens.indexOf(p) < 0 && GB.stage !== 'done') ens.push(p); } }
/* damage to a hero from the boss: never through a roll, a death or the grace after a hit; reports whether it landed */
function gbHurt(h, d, dir, why) { if (!h || h.st === 'dead' || h.inv > 0 || GB.stage !== 'fight') return false; const hp0 = h.hp, p = H0; H0 = h; try { hurtHero(d, dir || 1); } catch (x) { gbErr(x); } H0 = p && p.st !== 'dead' ? p : H0; if (GB.onHit) GB.onHit(h, why, hp0 - h.hp); return true; }
function gbPhaseLine() { const S = GB.S; return S.phase === 1 ? S.max * 0.66 : S.phase === 2 ? S.max * 0.33 : 0; }
function gbFinish() { GB.stage = 'done'; GB.fin = 1; const S = GB.S; S.dead = true; ens = []; shots = shots.filter(s => s.mine); hazards = []; lock = null; zoneI++; cineT = min(cineT, 0.2);
  for (const x of heroes) if (x.st === 'dead' && alive().length) { x.x = alive()[0].x; x.y = GY; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2; star(x.x, GY - 20, 60); }
  try { dmgNum(GB.zx, GY - 90, '+' + XPV.boss + ' XP', '#c8963c'); gainXp(XPV.boss); } catch (x) { gbErr(x); }
  if (act >= ACTS.length - 1) { clearTimeout(endTm); endTm = setTimeout(ending, 900); } else if (typeof bossDone === 'function') { try { bossDone(); } catch (x) { gbErr(x); gateOpen = true; } } else { const open = () => { if (gateOpen) return; gateOpen = true; banner('VÄGEN ÄR FRI', 'GÅ VIDARE ÖSTERUT'); }; if (T.boss && T.boss.after) say(T.boss.after, open); else open(); } }
function gbDie() { if (GB.stage !== 'fight') return; GB.stage = 'death'; GB.t = 0; const S = GB.S; S.hp = 0; for (const p of GB.parts) p.open = false;
  for (const o of ens) if (!o.giant && !o.dead) { o.dead = true; o.t = 0; star(o.x, o.y - 14, 40); } shots = shots.filter(s => s.mine); hazards = []; fires = [];
  for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 9); hs = max(hs, 0.22); slow = max(slow, 1); flash = max(flash, 0.8); zoom = max(zoom, 1.16); chromaT = max(chromaT, 0.5); shake = max(shake, 14); sfx.boom(); sfx.roar(); sfx.thunder(); if (GB.def.die) GB.def.die(); }
function gbUpdate(dt) { if (!GB.on) return; const D = GB.def; rockT = 99;
  if (GB.stage === 'pre') { if (!lock) gbReset(); return; }
  if (GB.stage === 'done') return; const S = GB.S; if (!S) return; if (GB.hitT > 0) GB.hitT -= dt;
  if (GB.stage === 'intro') { if (D.bi < D.bake.length) return; GB.t += dt; cineT = max(cineT, min(1.2, D.introT - GB.t + 0.2)); for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 0.2); D.intro(GB.t, dt); if (GB.t >= D.introT) { GB.stage = 'fight'; GB.t = 0; } }
  else if (GB.stage === 'fight') { GB.t += dt; if (S.hp <= 0) gbDie(); else D.upd(dt); }
  else if (GB.stage === 'death') { GB.t += dt; cineT = max(cineT, 0.4); for (const x of heroes) if (x.st !== 'dead') x.inv = max(x.inv, 1); if (GB.t > 0.9 && !S.dead) { S.dead = true; $('boss').classList.add('hide'); } D.death(GB.t, dt); if (GB.t >= D.deathT) gbFinish(); }
  ens = ens.filter(e => e.giant || !(e.dead && e.t > 2.5)); gbPin(); }

/* ---------- hooks: all wrap what is there, including the monster team's wrappers ---------- */
if (typeof say === 'function') { const s0 = say; say = function (lines, done) { try { if (!GB.on && state === 'play' && lock && gbZone() && lines && lines.length && !ens.length) { gbBegin(); if (GB.on && GB.def.talk) lines = GB.def.talk; } } catch (x) { gbErr(x); } return s0.call(this, lines, done); }; }
if (typeof spawnWave === 'function') { const w0 = spawnWave; spawnWave = function () { try { if (gbZone() && lock) { if (!GB.on) gbBegin(); if (GB.on && GB.stage === 'pre') { gbStart(); return; } if (GB.on) return; } } catch (x) { gbErr(x); gbReset(); } return w0.apply(this, arguments); }; }
if (typeof damage === 'function') { const d0 = damage; damage = function (e, d, dir, heavy) { if (!e || !e.giant) return d0.apply(this, arguments);
    try { const S = GB.S; if (!GB.on || GB.stage !== 'fight' || !S || e === S || !e.open || S.hp <= 0) return; const cap = S.max * 0.07; let dd = min(+d * (e.mult || 1), cap); if (!(dd > 0)) return;
      e.hp = e.max = 1e9; e.inv = 0; e.dead = false; e.st = 'gopen'; d0.call(this, e, dd, dir, heavy); const dealt = clamp(1e9 - e.hp, 0, cap); e.hp = 1e9; e.st = 'gopen'; e.vx = e.vy = 0; e.x = e.px; e.y = e.py; e.dead = false;
      if (dealt > 0) { S.hp = max(gbPhaseLine() - 0.01, S.hp - dealt); if (S.hp < 0.02) S.hp = 0; S.flash = 0.12; GB.hitT = 0.25; if (GB.def.hit) GB.def.hit(e, dealt, dir, heavy); } } catch (x) { gbErr(x); } }; }
if (typeof drawEnemy === 'function') { const e0 = drawEnemy; drawEnemy = function (e, raw) { if (e && e.giant) return; return e0.apply(this, arguments); }; }
if (typeof update === 'function') { const u0 = update; update = function (dt) { try { if (GB.on) { rockT = 99; gbPin(); } } catch (x) { gbErr(x); } const r = u0.apply(this, arguments); try { gbUpdate(dt); } catch (x) { gbErr(x); if (GB.err > 40) gbPanic(); } return r; }; }
/* if the boss keeps failing, end the fight cleanly rather than trap the player */
function gbPanic() { try { if (GB.on && GB.S && GB.stage !== 'done') { GB.stage = 'death'; gbFinish(); } } catch (x) { } }
function gbDraw(fn, cx) { if (!GB.on || !GB.def) return; const D = GB.def; g.save(); const sm = g.imageSmoothingEnabled; try { g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; D[fn](cx); } catch (x) { gbErr(x); } g.restore(); g.imageSmoothingEnabled = sm; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
if (typeof drawBackFx === 'function') { const b0 = drawBackFx; drawBackFx = function (cx) { const r = b0.apply(this, arguments); try { if (GB.on) { GB.rt += clamp(time - GB.lastT, 0, 0.05); GB.lastT = time; if (gbBakeStep()) gbDraw('back', cx); } } catch (x) { gbErr(x); } return r; }; }
if (typeof drawFrontFx === 'function') { const f0 = drawFrontFx; drawFrontFx = function (cx) { const r = f0.apply(this, arguments); try { if (GB.on && GB.def && GB.def.bi >= GB.def.bake.length) gbDraw('front', cx); } catch (x) { gbErr(x); } return r; }; }
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) { try { gbReset(); } catch (x) { gbErr(x); } return a0.apply(this, arguments); }; }
/* light sources for the game's darkness pass, replaced every frame */
function gbLights(list) { ACC = ACC.filter(a => !a.gb); for (const a of list) { a.gb = 1; ACC.push(a); } }
/* shared marks: danger on the floor is always red with white, and a weak point always wears a gold bracket */
function gbChev(x, y, dir, c) { g.fillStyle = c; for (let i = 0; i < 4; i++) g.fillRect(round(x - dir * i), round(y - i), 2, 1), g.fillRect(round(x - dir * i), round(y + i), 2, 1); }
function gbWeak(X, Y, w, h) { const t = GB.rt, k = round(2 + sin(t * 9) * 1.5), c = floor(t * 10) & 1 ? '#fff6c8' : '#ffd27a', x0 = round(X - w - k), x1 = round(X + w + k), y0 = round(Y - h - k), y1 = round(Y + k);
  g.fillStyle = '#1a0c02'; for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.fillRect(min(x, x + sx * 7) - 1, y - 1, 10, 4); g.fillRect(x - 1, min(y, y + sy * 7) - 1, 4, 10); }
  g.fillStyle = c; for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) { g.fillRect(min(x, x + sx * 7), y, 8, 2); g.fillRect(x, min(y, y + sy * 7), 2, 8); }
  for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1, sx = round(X + cos(a) * (w + 4)), sy = round(Y - h / 2 + sin(a * 1.3) * (h / 2 + 3)); g.fillStyle = '#fff6c8'; g.fillRect(sx - 2, sy, 5, 1); g.fillRect(sx, sy - 2, 1, 5); } }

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

/* ================= GRAVVAKTEN: the fight ================= */
const GBC = { EYE: ['#ffd27a', '#ffa03a', '#ff5a2a'], EYE2: ['#fff6d8', '#ffe08a', '#ffd0a0'], DK: ['#b8480e', '#a8300c', '#8a140a'], DECK: [['slam', 'sweepLo', 'debris', 'slam', 'sweepLo', 'beam'], ['slam', 'sweepLo', 'sweepHi', 'beam', 'debris', 'slam', 'sweepHi', 'sweepLo'], ['slam', 'sweepLo', 'sweepHi', 'beam', 'slam', 'debris', 'sweepLo', 'sweepHi']],
  GAP: [1.2, 0.9, 0.55], TK: [1, 0.85, 0.7], REST: [1.6, 1.4, 1.15], HY: 86 };
GBDEF.crypt = { name: 'GRAVVAKTEN', sub: 'DEN SOM BAD OM LJUS', hp: 200, introT: 4.1, deathT: 6.8, talk: null, plats: [[-144, 44, 64], [80, 44, 64]], dust: ['#6f7ea0', '#c6d0e2', '#222b4c'],
  bake: [s => { s.vault = gbcVault(); }, s => { const t = gbcTorso(); s.torso = t.img; s.glow = t.glow; }, s => { s.head = gbcHead(); }, s => { s.jaw = gbcJaw(); s.core = gbcCore(); s.elbow = gbcElbow(); }, s => { s.capL = gbcCap(-1); }, s => { s.capR = gbcCap(1); }, s => { s.ua = gbcArm(0); }, s => { s.fa = gbcArm(1); },
    s => { s.fist = gbcHand('fist'); s.open = gbcHand('open'); s.blade = gbcHand('blade'); s.curl = gbcHand('curl'); }, s => { s.rubble = gbcRubble(); s.cr1 = gbcCracks('#05060e', null, 9); }, s => { s.cr2 = gbcCracks('#a8480e', '#ffd27a', 11); s.cr3 = gbcCracks('#a0281a', '#ffb04a', 13); }, s => { s.shafts = gbcShafts(); }],
  init() { const mkH = s => ({ s, x: s * 196, y: GY + 90, tx: s * 196, ty: GY + 90, k: 5, pose: 'open', fl: s < 0, open: false, restT: 0, busy: 0, ctrl: false, floor: false, ca: 0, cv: 0, mvx: 0, jit: 0, lp: 'open', ct: 0, sl: 0, pn: gbPart(s < 0 ? 'handL' : 'handR', 22, 38, 1).gname });
    GB.c = { hands: [mkH(-1), mkH(1)], head: { x: 0, y: 96, vx: 0, vy: 0, tx: 0, ty: 96, jaw: 0, tj: 0, tilt: 0, tv: 0, pn: gbPart('head', 34, 70, 2).gname, down: 0, landed: 0 }, core: { low: 0, restT: 0, ang: 0, av: 0, pn: gbPart('core', 15, 34, 1.6).gname, gone: 0 },
      sway: 0, sv: 0, tsway: 0, dip: 0, dv: 0, rise: 170, eye: 0, eyeK: 0, teye: 0, atk: null, gap: 1.2, deck: [], di: 0, next: '', trans: null, stag: 0, need: GB.S.max * 0.14, stagT: 0, rocks: [], fire: 0, addCd: 6, lastH: 0, reveal: 0, sink: 0, shaft: 0, boomT: 0, tgtI: 0, last: '', decals: [], scorch: [], rings: [], toll: 0, out: null, smoke: 0, dustT: 1, trem: 0, seed: GB.seed0 != null ? GB.seed0 | 0 : floor(Math.random() * 2147483647) }; GB.seed0 = null; },
  die() { const C = GB.c; C.atk = null; C.rocks = []; C.fire = 0; C.trans = null; C.stagT = 0; C.out = null; for (const h of C.hands) { h.ctrl = false; h.restT = 0; h.open = false; } C.core.restT = 0; C.head.down = 0; },
  hit(e, dealt, dir, heavy) { const C = GB.c, n = e.gname; if (n === 'handL' || n === 'handR') { C.stag += dealt; const h = C.hands[n === 'handL' ? 0 : 1]; h.jit = 0.14; for (let i = 0; i < (heavy ? 9 : 4); i++) part(e.px + rnd(-14, 14), e.py - rnd(8, 40), dir * rnd(20, 120), -rnd(20, 140), rnd(0.4, 0.9), GBR[0][3 + floor(random() * 5)], { g: 620, s: 1 + floor(random() * 2) }); }
    else if (n === 'head') { C.head.vy -= heavy ? 70 : 34; C.head.tv += dir * (heavy ? 1.6 : 0.8); sparks(e.px - dir * 8, e.py - 36, heavy ? 14 : 7, '#ffd27a'); tone(heavy ? 660 : 990, heavy ? 600 : 930, 0.5, 0.12, 'triangle'); tone(heavy ? 1320 : 1980, heavy ? 1240 : 1900, 0.35, 0.05, 'sine'); C.rings.push({ x: e.px - GB.zx, y: e.py - 40, t: 0, max: 0.3, r: 30, c: 1 }); }
    else { C.core.av += dir * (heavy ? 7 : 4); sparks(e.px, e.py - 17, heavy ? 12 : 6, '#ffb04a'); tone(220, 180, 0.3, 0.14, 'triangle'); }
    C.sv += dir * (heavy ? 60 : 24); C.dv += heavy ? 30 : 12; },
  sync() { const S = GB.S, zx = GB.zx; plats = plats.filter(p => !p.gb || !((S.phase >= 2 && p.x + p.w / 2 < zx) || (S.phase >= 3 && p.x + p.w / 2 > zx))); try { $('boss').textContent = S.phase === 2 ? 'GRAVVAKTEN · VREDGAD' : S.phase === 3 ? 'GRAVVAKTEN · BRINNANDE' : 'GRAVVAKTEN'; } catch (e) { } },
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
function gbcBeamEnd(C, bx) { const m = gbcMouth(C), ex = GB.zx + bx; let end = [ex, GY], t = 1; for (const p of plats) { if (p.y <= m[1]) continue; const u = (p.y - m[1]) / (GY - m[1]), x = m[0] + (ex - m[0]) * u; if (x >= p.x && x <= p.x + p.w && u < t) { t = u; end = [x, p.y]; } } return [m, end, t]; }
function gbcUpd(dt) { const C = GB.c, S = GB.S, ph = S.phase - 1, lv = alive(), nh = lv.length ? near({ x: GB.zx + C.head.x }) : null, HY = GBC.HY; C.addCd -= dt; C.eye = 1; C.rise += (0 - C.rise) * min(1, dt * 4); C.teye = 0;
  /* phase lines: the bell tolls, the arena breaks, the fallen rise */
  if (!C.trans && ((S.phase === 1 && S.hp <= S.max * 0.66) || (S.phase === 2 && S.hp <= S.max * 0.33))) { C.trans = { t: 0, to: S.phase + 1, did: 0 }; C.atk = null; C.out = null; C.rocks = []; C.stagT = 0; C.stag = 0; C.head.down = 0; C.head.landed = 0; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; if (h.restT > 0 || h.y > 150) h.restT = 0.01; } shots = shots.filter(s => s.mine); sfx.roar(); shake = max(shake, 10); slow = max(slow, 0.5); C.dv -= 80; }
  if (C.trans) { const tr = C.trans; tr.t += dt; C.head.ty = tr.t < 0.9 ? HY + 8 - tr.t * 22 : HY - 12; C.head.tx = 0; C.head.tj = tr.t < 2 ? 13 : 2; C.teye = 1; C.tsway = sin(tr.t * 20) * (tr.t < 1 ? 3 : 0); for (const x of lv) x.inv = max(x.inv, 0.15);
    for (const h of C.hands) if (!(h.restT > 0) && tr.t < 2) { h.tx = h.s * (190 - min(1, tr.t) * 30); h.ty = 150 - min(1, tr.t / 0.9) * 60; h.k = 6; h.pose = tr.t > 0.5 ? 'fist' : 'open'; } else if (tr.t >= 2 && h.pose === 'fist') { h.pose = 'open'; h.tx = h.s * 196; h.ty = 140; }
    if (tr.t > 0.9 && !tr.did) { tr.did = 1; S.phase = tr.to; gbcToll(C, true); sfx.thunder(); flash = max(flash, 0.2); chromaT = max(chromaT, 0.3); for (const k of [0.4, 0.6, 0.85]) shockRing(GB.zx, GY - 1, 240, tr.to > 2 ? 2 : 1, k); C.dv += 120;
      const side = tr.to === 2 ? -1 : 1, pl = plats.find(p => p.gb && (p.x + p.w / 2 - GB.zx) * side > 0); if (pl) { plats = plats.filter(p => p !== pl); try { rubble(pl.x + pl.w / 2, pl.y, pl.y + 10, 22, 0); } catch (e) { } for (let i = 0; i < 26; i++) part(pl.x + rnd(0, pl.w), pl.y + rnd(0, 6), rnd(-60, 60), -rnd(0, 120), rnd(0.5, 1.1), GBR[0][3 + floor(random() * 4)], { g: 620, s: 2 + floor(random() * 2) }); star(pl.x + pl.w / 2, pl.y, 50, 1); }
      for (const x of heroes) if (x.st === 'dead' && lv.length) { x.x = lv[0].x; x.y = GY; x.vx = x.vy = 0; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2.5; star(x.x, GY - 20, 60); }
      banner('', tr.to === 2 ? 'RES ER, FÖRSAMLING' : 'LJUSET JAG FICK SKALL BRÄNNA ER'); $('boss').textContent = tr.to === 2 ? 'GRAVVAKTEN · VREDGAD' : 'GRAVVAKTEN · BRINNANDE';
      if (tr.to === 2) { spawn('husk', GB.zx - 150); spawn('husk', GB.zx + 150); C.addCd = 18; } else C.fire = 0.01; }
    if (tr.to === 3 && tr.did && C.fire > 0 && C.fire < 1) C.fire = min(1, C.fire + dt / 1.6);
    if (tr.t > 2.6) { C.trans = null; C.gap = 0.7; C.deck = []; C.di = 0; C.head.tj = 0; } gbcMove(dt); gbcWorld(dt, C); return; }
  /* stagger: enough harm to the hands and the head comes down within reach */
  if (C.stagT > 0) { C.stagT -= dt; C.teye = -1; if (C.stagT <= 0.7 && C.head.down) { C.head.down = 0; C.head.landed = 0; C.head.ty = HY; C.head.tj = 0; gbcChips(GB.zx + C.head.x, GY - 6, 14, 110); dust(GB.zx + C.head.x, 10); C.head.vy -= 120; C.dv -= 70; C.toll = 0.6; sfx.roar(); shake = max(shake, 7); C.rings.push({ x: C.head.x, y: GY - 60, t: 0, max: 0.5, r: 110, c: 0 }); } if (C.stagT <= 0) C.gap = 0.5; }
  else if (C.stag >= C.need) { const m0 = gbcHeadPos(C); C.stag = 0; C.need *= 1.3; C.stagT = 4; C.atk = null; C.out = null; C.head.down = 1; C.head.landed = 0; C.head.tx = clamp(nh ? (nh.x - GB.zx) * 0.5 : 0, -70, 70); C.head.ty = GY - 52; C.head.tj = 12; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = clamp(h.x, -200, 200); if (abs(h.tx - C.head.tx) < 70) h.tx = C.head.tx + h.s * 90; h.ty = GY; h.k = 7; h.floor = true; h.open = true; h.restT = 3.4; }
    sfx.roar(); sfx.clang(); shake = max(shake, 12); slow = max(slow, 0.4); flash = max(flash, 0.15); C.toll = 1; C.dv += 140; for (const s of [-1, 1]) { sparks(m0[0] + s * 30, 20, 12, '#ffd27a'); for (let i = 0; i < 10; i++) part(m0[0] + s * rnd(20, 40), rnd(0, 60), rnd(-40, 40), rnd(20, 160), rnd(0.6, 1.2), GBR[3][4 + floor(random() * 3)], { g: 620, s: 2 }); } const m = gbcHeadPos(C); dmgNum(m[0], m[1] - 40, 'BRUTEN', '#ffe08a', 1); }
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
            for (const x of lv) if (abs(x.x - wx) < 33 && x.y > GY - 130) gbHurt(x, 24, sign(x.x - wx) || 1, 'slam'); for (const p of props) if (!p.dead && abs(p.x - wx) < 40) { try { hitProp(p, 99, 1, true); } catch (e) { } }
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
              if (a.add) { C.addCd = 18; spawn('husk', GB.zx - 170); spawn(ph > 1 ? 'wraith' : 'husk', GB.zx + 170); } } }
        else { C.head.ty = HY - 14; C.head.tj = 12; if (a.t > 1.1) { C.atk = null; C.gap = GBC.GAP[ph] + 0.3; } } } } }
  gbcMove(dt); gbcWorld(dt, C); }
/* things loose in the arena: falling masonry and the fire along the edges */
function gbcWorld(dt, C) { const lv = alive();
  for (const r of C.rocks) { if (r.warn > 0) { r.warn -= dt; if (random() < dt * 30) part(GB.zx + r.x + rnd(-5, 5), 0, 0, rnd(60, 150), 0.6, GBR[0][5], { fall: 1 }); continue; } r.vy += 900 * dt; r.y += r.vy * dt; r.r += r.sp * dt; const wx = GB.zx + r.x; if (random() < dt * 40) part(wx + rnd(-5, 5), r.y - 12, rnd(-8, 8), -rnd(0, 30), 0.4, GBR[0][5], { a: 0.7 });
    for (const x of lv) if (!r.dead && abs(x.x - wx) < 11 && r.y > x.y - 44 && r.y < x.y + 4) { if (gbHurt(x, 14, sign(x.x - wx) || 1, 'rock')) { r.dead = 1; gbcChips(wx, r.y, 8, 90); } }
    if (!r.dead && r.y >= GY - 3) { r.dead = 1; try { rubble(wx, GY - 2, GY - 10, 9, 0); } catch (e) { } gbcChips(wx, GY - 3, 8, 110); dust(wx, 6); shake = max(shake, 4); noise(0.25, 160, 0.5); C.decals.push({ x: r.x, t: 5, sm: 1 }); } }
  C.rocks = C.rocks.filter(r => !r.dead);
  if (C.fire >= 1) { for (const x of lv) if (abs(x.x - GB.zx) > 184 && x.y > GY - 10) gbHurt(x, 8, x.x > GB.zx ? -1 : 1, 'fire'); if (random() < dt * 40) { const s = random() < 0.5 ? -1 : 1; part(GB.zx + s * rnd(186, 232), GY - 2, rnd(-8, 8), -rnd(30, 90), rnd(0.4, 0.9), random() < 0.5 ? '#ffd27a' : '#ff7a3a', { add: 1 }); } } }
function gbcIntro(t, dt) { const C = GB.c, zx = GB.zx; C.reveal = gbSm(t / 1.3); C.rise = 170 * (1 - gbSm((t - 1.1) / 1.5)); C.eye = t > 2.9 ? min(1, (t - 2.9) * 4) : 0; C.teye = t > 2.9 ? 1 : 0; C.head.ty = t < 2.9 ? GBC.HY + 12 : GBC.HY - 8; C.head.tj = t > 2.9 && t < 3.7 ? 14 : 0;
  if (t < 1.4) { shake = max(shake, 7); if (random() < dt * 60) { const x = zx + rnd(-220, 220) * min(1, 0.3 + t); part(x, rnd(0, 150), rnd(-40, 40), rnd(-20, 60), rnd(0.6, 1.2), GBR[0][2 + floor(random() * 5)], { g: 520, s: 2 + floor(random() * 2) }); } if (random() < dt * 12) dust(zx + rnd(-220, 220), 5); if (random() < dt * 5) noise(0.3, 140, 0.6); } else if (t < 2.6) shake = max(shake, 3);
  if (!C.i0) { C.i0 = 1; sfx.thunder(); sfx.boom(); flash = max(flash, 0.15); }
  C.hands.forEach((h, i) => { const t0 = 2.0 + i * 0.45; if (t > t0 && !h.up) { h.up = 1; h.tx = h.s * 196; h.ty = 140; h.k = 7; } if (t > t0 + 0.32 && h.up === 1) { h.up = 2; gbcLandFx(zx + h.s * 196, false); C.dv += 60; gbcChips(zx + h.s * 196, 140, 12, 90); } });
  if (t > 2.9 && !C.i1) { C.i1 = 1; sfx.roar(); gbcToll(C, true); flash = max(flash, 0.2); chromaT = max(chromaT, 0.3); for (const k of [0.5, 0.8, 1.1]) shockRing(zx, GY - 1, 230, 1, k); banner(GB.def.name, GB.def.sub); C.dv -= 60; }
  gbcMove(dt); }
function gbcDeath(t, dt) { const C = GB.c, zx = GB.zx; C.eye = max(0.06, 1 - max(0, t - 2.4) / 1.2); if (t > 3.8) C.eye = 0; C.teye = t < 2.4 ? 1 : -1; C.head.tj = 15; C.tsway = sin(t * 26) * (t < 3.6 ? 3 : 0); C.trem = t < 3.6 ? 1 : 0;
  C.hands.forEach((h, i) => { if (t > 0.5 + i * 0.8 && !h.fell) { h.fell = 1; h.pose = 'open'; h.tx = h.x; h.ty = GY + 110; h.k = 2.2; sfx.boom(); shake = max(shake, 9); const wx = zx + h.x; gbcChips(wx, h.y - 20, 20, 120); star(wx, h.y - 20, 60, 1); C.dv += 80; } });
  if (t < 3.8) { C.boomT -= dt; if (C.boomT <= 0) { C.boomT = 0.13; const bx = zx + rnd(-120, 120), by = rnd(60, 190); star(bx, by, rnd(30, 60), random() < 0.5 ? 1 : 3); sparks(bx, by, 10, '#ffd27a'); shake = max(shake, 7); if (random() < 0.4) sfx.boom(); gbcChips(bx, by, 6, 100); } }
  if (t > 2) { C.sink = 80 * gbSm((t - 2) / 2.2); C.rise = C.sink; } if (t > 2.6 && !C.d0) { C.d0 = 1; C.head.down = 1; C.head.landed = 0; C.head.tx = 14; sfx.clang(); const m = gbcHeadPos(C); for (const s of [-1, 1]) { sparks(m[0] + s * 21, m[1] - 34, 14, '#ffd27a'); for (let i = 0; i < 12; i++) part(zx + s * rnd(20, 36), rnd(0, m[1] - 30), rnd(-50, 50), rnd(0, 120), rnd(0.7, 1.3), GBR[3][4 + floor(random() * 3)], { g: 620, s: 2 }); } } if (C.d0) C.head.ty = GY - 46 - C.rise * 0.9;
  if (t > 3.8 && !C.d1) { C.d1 = 1; C.core.gone = 1; flash = max(flash, 0.3); gbcToll(C, true); sfx.boom(); chromaT = max(chromaT, 0.4); shake = max(shake, 16); shockRing(zx, GY - 1, 240, 3, 0.9); star(zx, 170, 120, 3); for (let i = 0; i < 5; i++) beams.push({ x: zx + rnd(-180, 180), life: 0.5 + i * 0.1, max: 0.5 + i * 0.1, c: 1 }); setTimeout(() => { try { sfx.bell(); } catch (e) { } }, 1400); }
  if (t > 3.8) { C.shaft = gbSm((t - 3.8) / 1.4); if (random() < dt * 20) part(zx + rnd(-220, 220), rnd(20, GY), rnd(-4, 4), -rnd(4, 20), rnd(1, 2.4), random() < 0.5 ? '#ffe9a8' : '#fff6d8', { add: 1 }); }
  gbcMove(dt); }

/* ================= GRAVVAKTEN: drawing ================= */
function gbcAdd(f) { g.globalCompositeOperation = 'lighter'; f(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
/* live light on a turning limb: lit edge toward the upper left, shade on the far side */
function gbcLit(ax, ay, bx, by, r0, r1, u0, u1) { const dx = bx - ax, dy = by - ay, d = hypot(dx, dy) || 1; let nx = -dy / d, ny = dx / d; const k = nx * -0.6 + ny * -0.8; if (k < 0) { nx = -nx; ny = -ny; } const St = GBR[0], P = (u, o) => [ax + dx * u + nx * o, ay + dy * u + ny * o], R = u => r0 + (r1 - r0) * u, L = (o0, o1, c, w) => { const a = P(u0, o0), b = P(u1, o1); line(g, a[0], a[1], b[0], b[1], c, w); };
  L(-(R(u0) - 2), -(R(u1) - 2), St[0], 2); L(-(R(u0) - 5), -(R(u1) - 5), St[1], 2); if (abs(k) > 0.25) { L(R(u0) - 4, R(u1) - 4, St[5], 2); L(R(u0) - 2, R(u1) - 2, St[6], 1); } }
function gbcRing(X, Y, r, c0, c1, n) { for (let i = 0; i < n; i++) { const a = i / n * PI * 2, x = round(X + cos(a) * r), y = round(Y + sin(a) * r * 0.8); if (y > GY) continue; g.fillStyle = c1; g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = c0; g.fillRect(x, y, 2, 2); } }
function gbcBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt;
  if (!C) { if (!sp.cr2) return; g.globalCompositeOperation = 'lighter'; g.globalAlpha = floor(t * 6) & 1 ? 0.5 : 0.3; g.drawImage(sp.cr2, round(zx - 160 - cx), 58); return; }
  const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1, St = GBR[0];
  g.beginPath(); g.rect(X0, 0, 472, GY); g.clip();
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
  const arms = C.hands.map(h => { const sh = gbcShoulder(C, h.s), wx = zx + h.x - h.s * 6, wy = h.y - 26, dx = wx - sh[0], w = gbSm((dx * h.s + 50) / 100), a = enmIK(sh[0], sh[1], wx, wy, 152, 152, h.s), b = enmIK(sh[0], sh[1], wx, wy, 152, 152, -h.s); return [sh[0] - cx, sh[1], gbLerp(b[0], a[0], w) - cx, gbLerp(b[1], a[1], w), wx - cx, wy, h]; });
  for (const a of arms) { gbLimb(sp.ua, a[0], a[1], a[2], a[3], a[6].s < 0, 20); gbcLit(a[0], a[1], a[2], a[3], 22, 18.5, 0.12, 0.92); }
  for (const a of arms) { const s = a[6].s, X = round(a[0]) - 56, Y = round(a[1]) - 74; g.drawImage(s < 0 ? sp.capL : sp.capR, X, Y);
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
  g.drawImage(sp.jaw, hx - 50, hy + 34 + jw); g.drawImage(sp.head, hx - 55, hy - 50);
  if (mg > 0.3 && lit) gbcAdd(() => { g.globalAlpha = firing ? (fl ? 0.55 : 0.4) : mg * 0.35; g.drawImage(sp.jaw, hx - 50, hy + 34 + jw); g.globalAlpha *= 0.5; g.drawImage(sp.head, 0, 70, 110, 42, hx - 55, hy + 20, 110, 42); });
  if (GB.pn.head.flash > 0 || (hot && S.flash > 0)) gbcAdd(() => { g.globalAlpha = 0.55; g.drawImage(sp.head, hx - 55, hy - 50); g.drawImage(sp.jaw, hx - 50, hy + 34 + jw); });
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
  if (C.fire > 0 && C.fire < 1) for (const s of [-1, 1]) gbcBand(round(zx + (s < 0 ? -236 : 184) - cx), round(zx + (s < 0 ? -184 : 236) - cx), GY, s, '#ff3a2a', '#ffd27a');
  if (a && a.type === 'sweep') { const hxp = round(zx + C.hands[a.hi].x - cx), l = a.dir > 0 ? max(X0, a.st === 'go' ? hxp : X0) : X0, r = a.dir > 0 ? X0 + 472 : min(X0 + 472, a.st === 'go' ? hxp : X0 + 472);
    if (a.hi) { for (const y of [GY - 44, GY - 100]) { g.fillStyle = '#1a0204'; g.fillRect(l, y - 1, r - l, 3); g.fillStyle = on ? '#ff3a2a' : '#ffd27a'; for (let x = l + (floor(t * 60) % 12); x < r; x += 12) g.fillRect(x, y, 7, 1); } for (let x = l + ((t * 140 * a.dir) % 28 + 28) % 28; x < r; x += 28) { gbChev(x + 1, GY - 72, a.dir, '#1a0204'); gbChev(x, GY - 72, a.dir, on ? '#ffd27a' : '#ff3a2a'); }
      for (const p of plats) if (p.gb) { g.fillStyle = on ? '#ff3a2a' : '#ffd27a'; g.fillRect(round(p.x - cx), p.y - 2, p.w, 2); } }
    else gbcBand(l, r, GY, a.dir, '#ff3a2a', '#ffd27a'); }
  if (a && a.type === 'slam' && (a.st === 'tele' || a.st === 'drop')) { const X = round(zx + a.x - cx), u = a.st === 'drop' ? 1 : a.t / a.T, w = round(33 * (1.5 - 0.5 * u)); g.fillStyle = '#1a0204'; g.fillRect(X - 34, GY - 4, 68, 5); g.fillStyle = on ? '#ff3a2a' : '#ffd27a'; g.fillRect(X - 33, GY - 3, 66, 3); g.fillStyle = '#ffffff'; g.fillRect(X - round(33 * u), GY - 2, round(66 * u), 1);
    g.fillStyle = on ? '#ffd27a' : '#ff3a2a'; for (const s of [-1, 1]) { g.fillRect(X + s * w - 1, GY - 12, 2, 10); g.fillRect(X + s * w - (s > 0 ? 6 : 0), GY - 12, 7, 2); for (let y = C.hands[a.hi].y + 2; y < GY - 14; y += 8) g.fillRect(X + s * 33, round(y), 1, 4); } }
  if (a && a.type === 'beam') { const B = gbcBeamEnd(C, a.x), m = B[0], e = B[1];
    if (a.st === 'tele') { gbcBand(X0, X0 + 472, GY, a.dir, '#ff3a2a', '#ffd27a'); if (on) line(g, m[0] - cx, m[1], e[0] - cx, e[1], col, 1); g.fillStyle = '#ffffff'; g.fillRect(round(e[0] - cx) - 3, e[1] - 3, 7, 3); }
    else { gbcBeam(m, e, cx, ph, 1); const ex = round(e[0] - cx), ey = e[1], f = floor(t * 30);
      /* where it lands: molten floor, a churning burst, light thrown along the stone */
      g.fillStyle = 'rgba(255,150,60,0.22)'; g.fillRect(ex - 64, ey - 1, 128, 2); g.fillStyle = 'rgba(255,190,110,0.3)'; g.fillRect(ex - 34, ey - 2, 68, 3);
      g.fillStyle = GBC.DK[ph]; g.fillRect(ex - 17, ey - 4, 35, 4); g.fillRect(ex - 9, ey - 12, 19, 12); g.fillStyle = col; g.fillRect(ex - 14, ey - 3, 29, 3); g.fillRect(ex - 7, ey - 10, 15, 10); g.fillStyle = '#ffffff'; g.fillRect(ex - 9, ey - 2, 19, 2); g.fillRect(ex - 3, ey - 7 - (on ? 3 : 0), 7, 7);
      for (let i = 0; i < 6; i++) { const an = -PI * (0.08 + 0.84 * hash(i, f)), l = 8 + hash(i + 9, f) * 16; line(g, ex + cos(an) * 6, ey - 3 + sin(an) * 6, ex + cos(an) * l, ey - 3 + sin(an) * l, i & 1 ? col : '#ffffff', 1); } glow(ex, ey - 4, 38, 'rgba(255,170,80,0.9)', 0.55); } }
  if (C.out && GB.stage === 'fight') { const B = gbcBeamEnd(C, C.out.x); gbcBeam(B[0], B[1], cx, ph, max(0.12, C.out.t / C.out.T) * 0.9); }
  for (const r of C.rocks) { const X = round(zx + r.x - cx), u = clamp(1 - r.warn / r.w0, 0, 1), w = round(5 + u * 7); g.fillStyle = '#1a0204'; g.fillRect(X - 13, GY - 4, 26, 5); g.fillStyle = on ? '#ff3a2a' : '#ffd27a'; g.fillRect(X - 12, GY - 3, 24, 3); g.fillStyle = '#ffffff'; g.fillRect(X - w, GY - 2, w * 2, 1); for (const s of [-1, 1]) g.fillRect(X + s * 12 - 1, GY - 9, 2, 6); if (r.warn <= 0) { gbcRock(X, r.y, r.r); g.fillStyle = GBR[0][5]; g.fillRect(X - 3, round(r.y) - 24, 1, 8); g.fillRect(X + 3, round(r.y) - 30, 1, 10); } }
  /* the sound of the bell, seen */
  for (const r of C.rings) { if (r.t < 0) continue; const u = r.t / r.max; if (u > 0.7 && on) continue; gbcRing(zx + r.x - cx, r.y, 8 + r.r * (1 - (1 - u) * (1 - u)), r.c ? '#ffffff' : u < 0.4 ? '#fff6d8' : '#ffd27a', r.c ? '#ffd27a' : '#8a4a1a', u < 0.35 ? 44 : u < 0.7 ? 30 : 18); }
  /* the hands work in front of the heroes */
  g.save(); g.beginPath(); g.rect(X0 - 20, 0, 512, GY + 1); g.clip();
  for (const h of C.hands) { const img = (h.ct > 0 || (h.pose === 'open' && !h.ctrl && !(h.restT > 0) && sin(t * 0.9 + h.s) > 0.9) ? sp.curl : sp[h.pose]) || sp.open, X = round(zx + h.x - cx) + (h.jit > 0 ? (floor(t * 40) & 1 ? 1 : -1) : 0), Y = round(h.y) - 58; if (h.y > GY + 58) continue; g.save(); g.translate(X, Y); if (h.fl) g.scale(-1, 1); g.drawImage(img, -32, 0); if (GB.pn[h.pn].flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(img, -32, 0); } g.restore();
    if (GB.pn[h.pn].open && GB.stage === 'fight') { g.fillStyle = on ? '#fff6c8' : '#ffd27a'; g.fillRect(X - 1, Y + 15, 2, 8); g.fillRect(X - 5, Y + 18, 10, 2); } }
  g.restore();
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) gbWeak(p.px - cx, p.py, p.w, p.h);
  if (C.shaft > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = C.shaft * (0.85 + 0.15 * sin(t * 1.1)); g.drawImage(sp.shafts, X0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}
