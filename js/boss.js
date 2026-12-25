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
  S.add = (m, x0, y0, x1, y1, sd, o = {}) => { const bev = o.bev ?? 4, zb = o.zb || 0, sl = o.sl ?? 1, zf = o.zf; S.k++; x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(w, Math.ceil(x1)); y1 = min(h, Math.ceil(y1));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const d = sd(x + 0.5, y + 0.5); if (d < 0) { const i = y * w + x; if (o.over && S.mat[i] < 0) continue; S.mat[i] = m; S.id[i] = S.k; S.z[i] = zb + (zf ? zf(x + 0.5, y + 0.5, -d) : min(-d, bev) * sl); } } return S; };
  S.cut = (x0, y0, x1, y1, sd) => { x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(w, Math.ceil(x1)); y1 = min(h, Math.ceil(y1)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (sd(x + 0.5, y + 0.5) < 0) S.mat[y * w + x] = -1; return S; };
  return S;
}
const gbBox = (cx, cy, hw, hh, r = 0) => (x, y) => { const dx = abs(x - cx) - hw + r, dy = abs(y - cy) - hh + r; return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - r; };
const gbCirc = (cx, cy, r) => (x, y) => hypot(x - cx, y - cy) - r;
const gbEll = (cx, cy, rx, ry) => (x, y) => (hypot((x - cx) / rx, (y - cy) / ry) - 1) * min(rx, ry);
const gbCap = (ax, ay, bx, by, r0, r1 = r0) => { const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1; return (x, y) => { const u = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1); return hypot(x - ax - dx * u, y - ay - dy * u) - (r0 + (r1 - r0) * u); }; };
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
function gbcTorso() {
  const S = gbScene(300, 170), cx = 150, m = (s, u) => cx + s * u;
  const trap = (x, y) => { const hw = 124 - max(0, y - 76) * 0.34, dx = abs(x - cx) - hw + 26, dy = 40 - y + 26; return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - 26; };
  S.add(0, 0, 0, 300, 170, trap, { bev: 10 });
  S.add(0, 100, 14, 200, 56, gbBox(cx, 36, 42, 18, 6), { bev: 5, zb: 7 });
  for (const s of [-1, 1]) { S.add(0, 0, 0, 300, 170, gbCirc(m(s, 108), 58, 25), { zf: (x, y, d) => 2 + min(d, 12) * 0.9 });
    S.add(0, 0, 0, 300, 170, gbBox(m(s, 46), 84, 40, 25, 5), { bev: 4, zb: 13 });
    S.add(0, 0, 0, 300, 170, gbBox(m(s, 64), 124, 24, 12, 3), { bev: 3, zb: 12 }); S.add(0, 0, 0, 300, 170, gbBox(m(s, 60), 151, 21, 12, 3), { bev: 3, zb: 12 }); }
  /* the reliquary arch in his chest and its frame of bone */
  const arch = e => (x, y) => { const u = x - cx; return y >= 118 ? abs(u) - 28 - e : max(hypot(u + 22, y - 118) - 50 - e, hypot(u - 22, y - 118) - 50 - e); };
  S.add(2, 100, 50, 200, 170, arch(6), { bev: 3, zb: 15 }); S.add(5, 100, 50, 200, 170, arch(0));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) S.add(2, 0, 0, 300, 170, gbCap(m(s, 104 - k * 5), 99 + k * 17, m(s, 38), 110 + k * 17, 3.6, 2.6), { bev: 3, zb: 17 });
  /* chapels on the shoulders */
  for (const s of [-1, 1]) { const px = m(s, 114);
    S.add(0, 0, 0, 300, 170, gbBox(px, 57, 35, 15, 2), { bev: 3, zb: 16 }); S.add(0, 0, 0, 300, 170, gbBox(px, 72, 38, 3, 1), { bev: 2, zb: 19 });
    S.add(1, 0, 0, 300, 170, (x, y) => max((18 + abs(x - px) * 0.56 - y) * 0.87, y - 43, abs(x - px) - 41), { zf: (x, y) => 20 + ((y * 0.5 + abs(x - px) * 0.28) % 4 < 1.2 ? 0 : 1.5) + (41 - abs(x - px)) * 0.05 });
    S.add(3, 0, 0, 300, 170, gbBox(px, 13, 1.6, 6, 0), { bev: 1, zb: 22 }); S.add(3, 0, 0, 300, 170, gbBox(px, 11, 4.5, 1.6, 0), { bev: 1, zb: 22 });
    for (let k = 0; k < 3; k++) { const L = [24, 36, 28][s < 0 ? k : 2 - k], x0 = px - 24 + k * 24; S.add(4, 0, 0, 300, 170, (x, y) => max(abs(x - x0) - 9 + max(0, y - 90) * 0.06, 74 - y, y - (75 + L - hash(floor(x / 2), k + s) * 7)), { zf: (x, y) => 9 + sin(x * 1.1 + k) * 1.3 }); } }
  const c = gbShade(S, { k: 0.2, amb: 0.42, ul: (x, y) => 1.5 * exp(-hypot(x - cx, y - 132) / 46) + 0.5 * max(0, (y - 60) / 110), grad: (x, y, mt) => -0.16 * gbSm((y - 96) / 70) - 0.1 * gbSm((abs(x - cx) - 96) / 50) + (mt === 2 ? 0.06 : 0) }), X = c.getContext('2d'), St = GBR[0], Bn = GBR[2];
  /* engraving, seams, candles and bells */
  for (const s of [-1, 1]) { const lx = m(s, 46); gbPx(X, lx - 1, 66, 2, 34, St[1]); gbPx(X, lx - 10, 76, 20, 2, St[1]); gbPx(X, lx + 1, 66, 1, 34, St[5]); gbPx(X, lx - 10, 78, 20, 1, St[5]); gbPx(X, lx - 34, 63, 68, 1, St[6]);
    line(X, m(s, 20), 62, m(s, 30), 74, St[0]); line(X, m(s, 30), 74, m(s, 27), 86, St[0]); line(X, m(s, 70), 104, m(s, 78), 92, St[0]); line(X, m(s, 78), 92, m(s, 74), 82, St[0]);
    const px = m(s, 114); for (let k = -1; k <= 1; k++) { const wx = px + k * 20; gbPx(X, wx - 4, 48, 8, 19, St[0]); gbPx(X, wx - 3, 47, 6, 1, St[0]); gbPx(X, wx - 3, 49, 6, 17, '#7a3a10'); gbPx(X, wx - 2, 51, 4, 15, '#e08a2a'); gbPx(X, wx - 1, 55, 2, 11, '#ffd27a'); gbPx(X, wx, 48, 1, 18, St[0]); gbPx(X, wx - 3, 57, 6, 1, St[0]); }
    gbPx(X, px - 35, 68, 70, 1, St[1]); for (let k = 0; k < 6; k++) gbPx(X, px - 35 + k * 13 + 6, 69, 1, 2, St[1]); }
  for (let k = 0; k < 5; k++) { gbPx(X, cx - 42, 26 + k * 6, 84, 1, St[k & 1 ? 1 : 2]); for (let j = 0; j < 6; j++) gbPx(X, cx - 36 + j * 15 + (k & 1) * 7, 26 + k * 6, 1, 6, St[1]); }
  for (let y = 122; y < 170; y += 9) { gbPx(X, cx - 34, y, 6, 1, Bn[1]); gbPx(X, cx + 28, y, 6, 1, Bn[1]); }
  gbChain(X, cx - 70, 44, cx + 70, 44, 6, true); gbBellPx(X, cx, 66, 2); gbBellPx(X, cx - 30, 62, 1); gbBellPx(X, cx + 30, 62, 1); gbBellPx(X, cx - 52, 55, 1); gbBellPx(X, cx + 52, 55, 1);
  for (const [x, y, hh] of [[cx - 38, 20, 5], [cx - 30, 18, 7], [cx + 33, 19, 6], [cx + 40, 21, 4], [38, 40, 5], [262, 40, 5]]) { gbPx(X, x - 1, y - hh, 3, hh + 1, Bn[1]); gbPx(X, x, y - hh, 2, hh, Bn[5]); gbPx(X, x, y - hh, 1, hh, Bn[7]); gbPx(X, x, y, 1, 3 + (x & 3), Bn[4]); }
  return c;
}
const GBC_CANDLES = { torso: [[112, 14], [120, 10], [183, 12], [190, 16], [38, 34], [262, 34]], head: [[20, 3], [32, 1], [46, 2], [61, 1], [74, 3]] };
/* glowing fissures that open in the stone as he is worn down */
function gbcCracks(c0, c1) { const c = mk(300, 170), X = c.getContext('2d'); let sd = 7; const r = () => { sd = (sd * 16807 + 11) % 2147483647; return sd / 2147483647; };
  const crawl = (x, y, a, n) => { for (let i = 0; i < n; i++) { const l = 4 + r() * 7, nx = x + cos(a) * l, ny = y + sin(a) * l; line(X, x, y, nx, ny, c0, i < n / 3 ? 2 : 1); line(X, x, y, nx, ny, c1); x = nx; y = ny; a += (r() - 0.5) * 1.5; if (r() < 0.22 && n > 4) crawl(x, y, a + (r() < 0.5 ? 0.9 : -0.9), n >> 1); } };
  for (const a of [-2.7, -2.2, -1.9, -1.25, -0.95, -0.45, 3.4, -0.1]) crawl(150 + cos(a) * 36, 124 + sin(a) * 40, a, 11); crawl(60, 60, 0.9, 7); crawl(238, 62, 2.3, 7); return c; }
function gbcHead() {
  const S = gbScene(96, 104), cx = 48, hw = y => { const t = clamp((y - 18) / 76, 0, 1); return 20 + 9 * t + 13 * t * t * t - max(0, 0.1 - t) * 60; };
  S.add(1, 0, 18, 96, 95, (x, y) => max((abs(x - cx) - hw(y)) * 0.95, 18 - y, y - 94), { zf: (x, y) => sqrt(max(0, 1 - ((x - cx) / hw(y)) ** 2)) * 13 + (y > 86 ? 1.6 : 0) + (abs(y - 30) < 1.5 || abs(y - 82) < 1.2 ? 1.2 : 0) });
  S.add(3, 0, 0, 96, 30, gbBox(cx, 8, 36, 5.5, 2), { bev: 3, zb: 14 }); for (const s of [-1, 1]) { S.add(3, 0, 0, 96, 40, gbCap(cx + s * 24, 12, cx + s * 21, 26, 3, 2.4), { bev: 2, zb: 15 }); S.add(3, 0, 0, 96, 40, gbCap(cx + s * 8, 12, cx + s * 8, 21, 3, 2.6), { bev: 2, zb: 15 }); }
  for (const s of [-1, 1]) { const ex = cx + s * 15, ey = 55, ca = cos(s * 0.34), sa = sin(s * 0.34); S.add(5, 0, 30, 96, 80, (x, y) => { const u = (x - ex) * ca + (y - ey) * sa, v = -(x - ex) * sa + (y - ey) * ca; return (hypot(u / 9.5, v / 5.6) - 1) * 5; });
    S.add(1, 0, 30, 96, 70, gbCap(cx + s * 27, 43, cx + s * 5, 51, 3, 2.4), { bev: 3, zb: 15 }); }
  S.add(5, 0, 50, 96, 80, gbCap(cx, 62, cx - 3, 70, 1.2, 1.7)); S.add(5, 0, 50, 96, 80, gbCap(cx, 62, cx + 3, 70, 1.2, 1.7));
  const c = gbShade(S, { k: 0.4, amb: 0.4, tf: 0.16, ul: (x, y) => y > 72 ? 1.1 : 0, ulc: ['#4a2a10', '#8a4a1a', '#c8843a'] }), X = c.getContext('2d'), B = GBR[1], Bn = GBR[2], I = GBR[3];
  for (const y of [27, 33, 79, 85]) for (let x = 0; x < 96; x++) if (abs(x - cx) < hw(y) - 1.2) gbPx(X, x, y, 1, 1, x - cx < -hw(y) * 0.2 ? B[3] : B[1]);
  for (let x = cx - 30; x < cx + 30; x += 5) { const k = floor(hash(x, 4) * 5); gbPx(X, x, 73, 1, 5, B[1]); gbPx(X, x + 1, 73 + k % 3, 2, 1, B[1]); gbPx(X, x + 1 + (k & 1), 77, 2, 1, B[1]); gbPx(X, x + 1, 74, 1, 1, B[6]); }
  /* verdigris in the shadowed flank, the old crack, wax */
  for (let y = 22; y < 92; y++) for (let x = 0; x < 96; x++) { const u = x - cx; if (abs(u) < hw(y) - 2 && S.mat[y * 96 + x] === 1 && S.id[y * 96 + x] === 1 && fbm(x * 0.19, y * 0.13 + 4) > (u > 4 ? 0.57 : 0.7) && hash(x, y) < 0.6) gbPx(X, x, y, 1, 1, u > 4 ? '#1c3e40' : '#2e6a60'); }
  const ck = [[61, 19], [63, 26], [60, 32], [64, 38], [62, 44], [65, 49]]; for (let i = 1; i < ck.length; i++) { line(X, ck[i - 1][0], ck[i - 1][1], ck[i][0], ck[i][1], '#020206', i < 3 ? 2 : 1); line(X, ck[i - 1][0] - 1, ck[i - 1][1], ck[i][0] - 1, ck[i][1], B[6]); } line(X, 63, 26, 70, 31, '#020206'); line(X, 64, 38, 58, 41, '#020206');
  for (let i = 0; i < 9; i++) { gbPx(X, 14 + i * 8, 4, 1, 8, I[1]); gbPx(X, 16 + i * 8, 6, 1, 1, I[6]); } gbPx(X, 13, 3, 70, 1, I[5]);
  GBC_CANDLES.head.forEach(([x, y], i) => { const hh = 4 + (i * 3) % 4; gbPx(X, x - 1, y - hh + 4, 4, hh + 1, Bn[1]); gbPx(X, x, y - hh + 4, 2, hh, Bn[5]); gbPx(X, x, y - hh + 4, 1, hh, Bn[7]); gbPx(X, x + (i & 1 ? 2 : -1), y + 4, 1, 5 + i % 3 * 3, Bn[5]); gbPx(X, x, y + 4, 1, 3 + (i & 1) * 9, Bn[4]); });
  /* upper teeth hang inside the mouth of the bell */
  for (let x = cx - 26; x < cx + 26; x += 6) { gbPx(X, x, 95, 5, 6 + (abs(x - cx + 3) < 9 ? 1 : 0), Bn[0]); gbPx(X, x + 1, 95, 3, 5 + (abs(x - cx + 3) < 9 ? 1 : 0), Bn[5]); gbPx(X, x + 1, 95, 1, 4, Bn[7]); }
  return c;
}
function gbcJaw() { const S = gbScene(64, 26); S.add(2, 0, 0, 64, 26, (x, y) => max(gbBox(32, 10, 27 - max(0, y - 10) * 0.9, 13, 5)(x, y), 5 - y), { bev: 4, zb: 2 }); S.add(2, 0, 0, 64, 26, gbBox(32, 21, 6, 4, 2), { bev: 2, zb: 5 });
  const c = gbShade(S, { k: 0.2, amb: 0.4, ul: () => 0.9, ulc: ['#4a2a10', '#8a4a1a', '#c8843a'] }), X = c.getContext('2d'), Bn = GBR[2];
  for (let x = 8; x < 56; x += 6) { gbPx(X, x, 0, 5, 7, Bn[0]); gbPx(X, x + 1, 1, 3, 6, Bn[5]); gbPx(X, x + 1, 1, 1, 5, Bn[7]); } gbPx(X, 6, 7, 52, 1, Bn[1]); line(X, 20, 12, 26, 18, Bn[1]); line(X, 44, 12, 38, 18, Bn[1]); return c; }
function gbcHalo() { const S = gbScene(150, 150), cx = 75;
  S.add(3, 0, 0, 150, 150, (x, y) => abs(hypot(x - cx, y - cx) - 58) - 3, { bev: 2, zb: 2 });
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 - PI / 2, r1 = i & 1 ? 67 : 73; S.add(3, 0, 0, 150, 150, gbCap(cx + cos(a) * 58, cx + sin(a) * 58, cx + cos(a) * r1, cx + sin(a) * r1, 2.6, 0.7), { bev: 2, zb: 3 }); if (!(i & 1)) S.add(1, 0, 0, 150, 150, gbCirc(cx + cos(a) * 58, cx + sin(a) * 58, 3.2), { bev: 2, zb: 5 }); }
  S.cut(0, 0, 150, 150, (x, y) => { const a = Math.atan2(y - cx, x - cx); return abs(a - 2.45) < 0.16 ? -1 : 1; });
  const c = gbShade(S, { k: 0.26, amb: 0.5 }), X = c.getContext('2d'); for (let i = 0; i < 120; i++) { const a = i / 120 * PI * 2; if (abs(a - 2.45) < 0.2 || (i % 10 > 6)) continue; gbPx(X, cx + cos(a) * 49, cx + sin(a) * 49, 1, 1, GBR[3][4]); } return c; }
/* limbs are lit from the front so that they can turn freely */
function gbcArm(fore) { const w = 192, h = fore ? 40 : 46, cy = h / 2, r0 = fore ? 16 : 19, r1 = fore ? 13 : 16, S = gbScene(w, h), rr = x => r0 + (r1 - r0) * clamp((x - 20) / 152, 0, 1), cyl = (x, y, e = 0) => sqrt(max(0, 1 - ((y - cy + 3) / (rr(x) + e + 3)) ** 2)) * 9;
  S.add(0, 0, 0, w, h, gbCap(20, cy, 172, cy, r0, r1), { zf: (x, y) => cyl(x, y) });
  if (fore) { S.add(1, 60, 0, 150, h, (x, y) => max(abs(y - cy) - rr(x) - 1.5, 64 - x, x - 146), { zf: (x, y) => cyl(x, y, 1.5) + 1.5 + (abs(x - 70) < 2 || abs(x - 140) < 2 ? 1.2 : 0) });
    S.add(3, 150, 0, 172, h, (x, y) => max(abs(y - cy) - rr(x) - 2.5, 154 - x, x - 166), { zf: (x, y) => cyl(x, y, 2.5) + 2.5 }); }
  else { for (const bx of [62, 112]) S.add(3, bx - 4, 0, bx + 4, h, (x, y) => max(abs(y - cy) - rr(x) - 1.5, abs(x - bx) - 3), { zf: (x, y) => cyl(x, y, 1.5) + 2 }); }
  S.add(fore ? 1 : 0, 0, 0, 44, h, gbCirc(20, cy, fore ? 17 : 20.5), { zf: (x, y, d) => 4 + sqrt(max(0, 1 - (hypot(x - 20, y - cy + 3) / 22) ** 2)) * 9 });
  const c = gbShade(S, { k: 0.34, amb: 0.4, lx: 0.15, ly: 0.9, dit: 0.5, tex: 0.8 }), X = c.getContext('2d'), St = GBR[0], B = GBR[1];
  if (fore) { for (let x = 76; x < 140; x += 10) { gbPx(X, x, cy - 9, 2, 2, B[7]); gbPx(X, x + 1, cy - 8, 1, 1, B[2]); gbPx(X, x, cy + 8, 2, 2, B[5]); } gbPx(X, 96, cy - 5, 2, 12, B[1]); gbPx(X, 90, cy - 1, 14, 2, B[1]); gbPx(X, 98, cy - 5, 1, 12, B[6]); gbPx(X, 28, cy - 10, 1, 22, St[1]); gbPx(X, 46, cy - 12, 1, 24, St[1]); gbPx(X, 28, cy + 2, 18, 1, St[1]); }
  else { for (const x of [38, 84, 136]) gbPx(X, x, cy - 15, 1, 30, St[1]); gbPx(X, 38, cy - 2, 46, 1, St[1]); gbPx(X, 84, cy + 5, 52, 1, St[1]); gbChain(X, 64, cy - 16, 110, cy + 15, 0, false); gbChain(X, 66, cy + 16, 108, cy - 15, 0, false); gbPx(X, 18, cy - 2, 4, 4, B[7]); gbPx(X, 19, cy - 1, 3, 3, B[3]); }
  return c; }
function gbcHand(pose) { const S = gbScene(64, 58);
  if (pose === 'fist') { S.add(0, 0, 0, 64, 58, gbBox(32, 31, 26, 23, 9), { bev: 6 }); S.add(1, 0, 0, 64, 58, gbBox(32, 14, 18, 5.5, 3), { bev: 2, zb: 6 });
    for (let k = 0; k < 4; k++) S.add(0, 0, 0, 64, 58, gbBox(11.5 + k * 13.7, 42, 6.4, 13, 4), { bev: 4, zb: 5 }); S.add(0, 0, 0, 64, 58, gbCap(8, 29, 30, 25, 5.5, 4.5), { bev: 4, zb: 10 }); }
  else if (pose === 'open') { S.add(0, 0, 0, 64, 58, gbBox(32, 24, 26, 15, 8), { bev: 6 }); S.add(1, 0, 0, 64, 58, gbBox(32, 19, 17, 6, 3), { bev: 2, zb: 6 });
    for (let k = 0; k < 4; k++) S.add(0, 0, 0, 64, 58, gbCap(12 + k * 13.4, 35, 11.4 + k * 13.8, 53, 5.6, 4.6), { bev: 4, zb: 3 + (k & 1) }); S.add(0, 0, 0, 64, 58, gbCap(7, 27, 4.5, 45, 5, 3.6), { bev: 3, zb: 2 }); }
  else { S.add(0, 0, 0, 64, 58, gbBox(30, 32, 13, 25, 6), { bev: 6 }); for (let k = 0; k < 4; k++) S.add(0, 0, 0, 64, 58, gbCap(30 - k, 9 + k * 6.5, 47 - k * 0.6, 12 + k * 7.5, 5.2, 4.2), { bev: 4, zb: 4 + k }); S.add(0, 0, 0, 64, 58, gbCap(32, 42, 49, 45, 5.4, 4.4), { bev: 4, zb: 9 }); S.add(1, 0, 0, 64, 58, gbBox(22, 34, 3.5, 20, 2), { bev: 2, zb: 7 }); }
  const c = gbShade(S, { k: 0.2, amb: 0.5, tf: 0.2, ul: (x, y) => y > 40 ? 0.7 : 0.25 }), X = c.getContext('2d'), St = GBR[0], B = GBR[1];
  if (pose === 'fist') { for (let k = 0; k < 4; k++) { gbPx(X, 7 + k * 13.7, 40, 9, 1, St[1]); gbPx(X, 7 + k * 13.7, 41, 9, 1, St[6]); } gbPx(X, 31, 11, 2, 7, B[1]); gbPx(X, 27, 13, 10, 2, B[1]); }
  else if (pose === 'open') { for (let k = 0; k < 4; k++) { gbPx(X, 8 + k * 13.5, 43, 8, 1, St[1]); gbPx(X, 9 + k * 13.6, 51, 6, 2, GBR[2][3]); } gbPx(X, 31, 15, 2, 8, B[1]); gbPx(X, 27, 18, 10, 2, B[1]); }
  else { for (let k = 0; k < 4; k++) gbPx(X, 44 - k * 0.6, 9 + k * 7.5, 3, 5, GBR[2][3]); gbPx(X, 21, 20, 1, 28, B[7]); }
  return c; }
function gbcCore() { const S = gbScene(36, 46); S.add(3, 0, 0, 36, 20, gbBox(18, 8, 2.6, 9, 1), { bev: 2, zb: 2 }); S.add(3, 0, 0, 36, 10, gbBox(18, 3, 5, 2.4, 1), { bev: 1, zb: 4 });
  S.add(1, 0, 0, 36, 46, (x, y) => min(gbCirc(18, 29, 13.5)(x, y), gbCap(18, 14, 18, 24, 4, 9)(x, y)), { zf: (x, y, d) => sqrt(max(0, 1 - (hypot(x - 18, y - 29) / 14) ** 2)) * 9 + min(d, 3) });
  S.add(1, 0, 0, 36, 46, (x, y) => max(abs(y - 29) - 2, hypot(x - 18, y - 29) - 15), { bev: 2, zb: 8 });
  return gbShade(S, { k: 0.2, amb: 0.42, tf: 0.2 }); }
/* light through the broken roof once the grave is quiet */
function gbcShafts() { const w = 472, h = 214, c = mk(w, h), X = c.getContext('2d'), im = X.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = x + y * 0.42 - 60, b = floor(r / 13), k = hash(b, 9), sx = (x - 236) / 236; let a = k > 0.5 ? (k - 0.5) * 2 : 0; a *= (1 - y / h * 0.55) * (1 - sx * sx * 0.6) * (0.55 + 0.45 * (hash(b, 2) > 0.5 ? 1 : 0.4));
      const q = a + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.16, i = (y * w + x) * 4, lv = q > 0.62 ? 3 : q > 0.38 ? 2 : q > 0.16 ? 1 : 0; if (!lv) continue; d[i] = 255; d[i + 1] = [0, 214, 226, 240][lv]; d[i + 2] = [0, 150, 178, 214][lv]; d[i + 3] = [0, 46, 84, 130][lv]; }
  X.putImageData(im, 0, 0); return c; }

/* ================= the shared machinery: one giant at a time =================
   A giant is one hidden entity that carries the health bar (GB.S, also bossRef) plus a few weak-point entities that sit in
   ens only while they can be hit. Hits on a weak point go through the game's own damage() for the feel, then the amount
   is moved onto the giant, capped per hit and held at each phase line so that no phase can be skipped. */
const GBDEF = {};
function gbKey() { try { if (!T) return ''; const k = (T.boss && T.boss.key) || T.key; if (k) return k; return T.zones && T.zones.some(z => z.boss) && act === ACTS.length - 1 ? 'crypt' : ''; } catch (x) { return ''; } }
function gbZone() { const z = T && T.zones && T.zones[zoneI]; return z && z.boss && GBDEF[gbKey()] ? z : null; }
function gbReset() { try { if (GB.fore1 && fore === GB.fore1) fore = GB.fore0; } catch (x) { } GB.fore0 = GB.fore1 = null; try { if (GB.on && typeof BLD !== 'undefined' && GB.bld) delete BLD.boss; } catch (x) { } GB.on = false; GB.stage = 'off'; GB.def = null; GB.S = null; GB.parts = []; GB.c = null; GB.t = 0; GB.bld = 0; GB.fin = 0; }
function gbMkEnt(name, w, h, mult) { return { type: 'boss', giant: 1, gname: name, x: GB.zx, y: GY, vx: 0, vy: 0, face: 1, st: 'spawn', t: -1e9, hp: 1e9, max: 1e9, w, h, flash: 0, cd: 9, ph: 0, atk: '', slot: 1, sp: 9, inv: 0, phase: 3, upT: 0, flee: 0, rt: 9, mult, open: false, px: GB.zx, py: GY }; }
/* the zone has locked: start painting the boss in small steps and dress the arena */
function gbBegin() { const z = gbZone(); if (!z || GB.on) return; gbReset(); const D = GBDEF[gbKey()]; GB.on = true; GB.def = D; GB.key = gbKey(); GB.stage = 'pre'; GB.t = 0; GB.zx = z.x; GB.lastT = time;
  if (!D.spr) { D.spr = {}; D.bi = 0; }
  const a = z.x - 236, b = z.x + 236; plats = plats.filter(p => p.x + p.w < a || p.x > b).concat((D.plats || []).map(p => ({ x: z.x + p[0], y: GY - p[1], w: p[2], gb: 1 }))); traps = traps.filter(t => t.x < a || t.x > b); rocks = []; rockT = 99;
  try { T = Object.assign({}, T, { lights: T.lights.filter(l => l[0] < a - 40 || l[0] > b + 40) }); } catch (x) { gbErr(x); }
  try { const off = (z.x - 236) * 1.6 + 60, fw = fore.width, c = mk(fw, fore.height), X = c.getContext('2d'); X.drawImage(fore, 0, 0); for (let sx = 20; sx < 460; sx++) X.clearRect(((floor(sx + off) % fw) + fw) % fw, 0, 1, GY + 6); GB.fore0 = fore; GB.fore1 = c; fore = c; } catch (x) { gbErr(x); }
  if (!BLD.boss) { BLD.boss = D.dust || ['#6f7ea0', '#c6d0e2', '#222b4c']; GB.bld = 1; } }
function gbBakeStep() { const D = GB.def; if (!D || D.bi >= D.bake.length) return true; const t0 = Date.now(); do { D.bake[D.bi++](D.spr); } while (D.bi < D.bake.length && Date.now() - t0 < 3); return D.bi >= D.bake.length; }
function gbStart() { const D = GB.def, hp = D.hp * (twoP ? 1.5 : 1), S = gbMkEnt('self', 20, 40, 0); S.hp = S.max = hp; S.phase = 1; GB.S = S; GB.parts = []; ens.push(S); bossRef = S; bossLag = 1; GB.stage = 'intro'; GB.t = 0; cineT = D.introT + 0.2; rockT = 99;
  for (const p of props) if (!p.dead && p.x > GB.zx - 236 && p.x < GB.zx + 236) { try { hitProp(p, 99, p.x < GB.zx ? -1 : 1, true); } catch (x) { } }
  D.init(); }
function gbPart(name, w, h, mult) { const e = gbMkEnt(name, w, h, mult); GB.parts.push(e); ens.push(e); return e; }
function gbPin() { const S = GB.S; if (!S) return; S.st = 'spawn'; S.t = -1e9; S.vx = S.vy = 0; S.inv = 0; if (!isFinite(S.hp)) S.hp = S.max; if (ens.indexOf(S) < 0 && GB.stage !== 'done') ens.push(S);
  for (const p of GB.parts) { const op = p.open && GB.stage === 'fight'; p.st = op ? 'gopen' : 'spawn'; p.t = op ? max(0, p.t) : -1e9; p.x = p.px; p.y = p.py; p.vx = p.vy = 0; p.hp = p.max = 1e9; p.inv = 0; p.dead = false; p.elite = null; p.blink = 0; if (ens.indexOf(p) < 0 && GB.stage !== 'done') ens.push(p); } }
/* damage to a hero from the boss: never through a roll, a death or the grace after a hit; reports whether it landed */
function gbHurt(h, d, dir, why) { if (!h || h.st === 'dead' || h.inv > 0 || GB.stage !== 'fight') return false; const hp0 = h.hp, p = H0; H0 = h; try { hurtHero(d, dir || 1); } catch (x) { gbErr(x); } H0 = p && p.st !== 'dead' ? p : H0; if (GB.onHit) GB.onHit(h, why, hp0 - h.hp); return true; }
function gbPhaseLine() { const S = GB.S; return S.phase === 1 ? S.max * 0.66 : S.phase === 2 ? S.max * 0.33 : 0; }
function gbFinish() { GB.stage = 'done'; GB.fin = 1; const S = GB.S; S.dead = true; ens = []; shots = shots.filter(s => s.mine); hazards = []; lock = null; zoneI++; cineT = min(cineT, 0.2);
  for (const x of heroes) if (x.st === 'dead' && alive().length) { x.x = alive()[0].x; x.y = GY; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2; star(x.x, GY - 20, 60); }
  try { dmgNum(GB.zx, GY - 90, '+' + XPV.boss + ' XP', '#c8963c'); gainXp(XPV.boss); } catch (x) { gbErr(x); }
  if (act >= ACTS.length - 1) { clearTimeout(endTm); endTm = setTimeout(ending, 900); } else { gateOpen = true; banner('VÄGEN ÄR FRI', 'GÅ VIDARE ÖSTERUT'); } }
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

/* ================= GRAVVAKTEN: the fight ================= */
const GBC = { EYE: ['#ffe6ae', '#ffb04a', '#ff5a2a'], EYE2: ['#fff6d8', '#ffe08a', '#ffc070'], DECK: [['slam', 'sweepLo', 'debris', 'slam', 'sweepLo', 'beam'], ['slam', 'sweepLo', 'sweepHi', 'beam', 'debris', 'slam', 'sweepHi', 'sweepLo'], ['slam', 'sweepLo', 'sweepHi', 'beam', 'slam', 'debris', 'sweepLo', 'sweepHi']],
  GAP: [1.2, 0.9, 0.55], TK: [1, 0.85, 0.7], REST: [1.6, 1.4, 1.15] };
GBDEF.crypt = { name: 'GRAVVAKTEN', sub: 'DEN SOM BAD OM LJUS', hp: 230, introT: 4.1, deathT: 6.8, talk: null, plats: [[-144, 44, 64], [80, 44, 64]], dust: ['#6f7ea0', '#c6d0e2', '#222b4c'],
  bake: [s => { s.vault = gbcVault(); }, s => { s.torso = gbcTorso(); }, s => { s.head = gbcHead(); s.jaw = gbcJaw(); }, s => { s.halo = gbcHalo(); }, s => { s.ua = gbcArm(0); }, s => { s.fa = gbcArm(1); },
    s => { s.fist = gbcHand('fist'); s.open = gbcHand('open'); s.blade = gbcHand('blade'); }, s => { s.core = gbcCore(); s.rubble = gbcRubble(); }, s => { s.cr2 = gbcCracks('#5a34a8', '#c8a0ff'); s.cr3 = gbcCracks('#a0281a', '#ffb04a'); }, s => { s.shafts = gbcShafts(); }],
  init() { const mkH = s => ({ s, x: s * 214, y: GY + 90, tx: s * 214, ty: GY + 90, k: 5, pose: 'open', fl: s < 0, open: false, restT: 0, busy: 0, ctrl: false, floor: false, part: gbPart(s < 0 ? 'handL' : 'handR', 22, 38, 1) });
    GB.c = { hands: [mkH(-1), mkH(1)], head: { x: 0, y: 66, tx: 0, ty: 66, jaw: 0, tj: 0, part: gbPart('head', 34, 70, 2), down: 0 }, core: { low: 0, restT: 0, sw: 0, part: gbPart('core', 15, 34, 1.6), gone: 0 }, sway: 0, tsway: 0, rise: 170, eye: 0, atk: null, gap: 1.2, deck: [], di: 0, next: '', trans: null, stag: 0, need: GB.S.max * 0.14, stagT: 0, rocks: [], fire: 0, addCd: 6, lastH: 0, reveal: 0, sink: 0, shaft: 0, boomT: 0, tgtI: 0, last: '' }; },
  die() { const C = GB.c; C.atk = null; C.rocks = []; C.fire = 0; C.trans = null; C.stagT = 0; for (const h of C.hands) { h.ctrl = false; h.restT = 0; h.open = false; } C.core.restT = 0; C.head.down = 0; },
  hit(e, dealt) { const C = GB.c; if (e.gname === 'handL' || e.gname === 'handR') C.stag += dealt; },
  intro(t, dt) { gbcIntro(t, dt); }, upd(dt) { gbcUpd(dt); }, death(t, dt) { gbcDeath(t, dt); }, back(cx) { gbcBack(cx); }, front(cx) { gbcFront(cx); } };
GBDEF.brother = GBDEF.crypt;
function gbcShoulder(C, s) { return [GB.zx + s * 104 + C.sway, 108 + C.rise + sin(GB.rt * 1.3 - 0.3) * 1.2]; }
function gbcHeadPos(C) { return [GB.zx + C.head.x + C.sway * 0.7, C.head.y + C.rise * 0.9 + sin(GB.rt * 1.3 - 0.7) * 1.8]; }
function gbcCorePos(C) { return [GB.zx + C.sway * 0.5 + sin(GB.rt * 1.7) * (2 + C.core.low * 5), 164 + C.core.low * 26 + C.rise + sin(GB.rt * 1.3) * 1.5]; }
function gbcMouth(C) { const p = gbcHeadPos(C); return [p[0], p[1] + 46]; }
/* common motion: limbs ease to their targets, weak points follow the body, lights follow everything */
function gbcMove(dt) { const C = GB.c, S = GB.S, ph = S.phase - 1;
  for (const h of C.hands) { if (h.restT > 0) { h.restT -= dt; if (h.restT <= 0) { h.open = false; h.floor = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = h.s * 214; h.ty = 140; h.k = 4; h.busy = 0.7; } } else if (h.busy > 0) h.busy -= dt;
    if (!h.ctrl) { h.x += (h.tx - h.x) * min(1, dt * h.k); h.y += (h.ty - h.y) * min(1, dt * h.k); } h.part.open = h.open && h.restT > 0; h.part.px = GB.zx + h.x; h.part.py = min(GY, h.y); }
  const hd = C.head; hd.x += (hd.tx - hd.x) * min(1, dt * 5); hd.y += (hd.ty - hd.y) * min(1, dt * (hd.down ? 9 : 4)); hd.jaw += (hd.tj - hd.jaw) * min(1, dt * 9); const hp = gbcHeadPos(C); hd.part.px = hp[0]; hd.part.py = min(GY, hp[1] + 50); hd.part.open = hd.down > 0 && hd.y > 140;
  const co = C.core; if (co.restT > 0) co.restT -= dt; co.low += ((co.restT > 0 ? 1 : 0) - co.low) * min(1, dt * 5); const cp = gbcCorePos(C); co.part.px = cp[0]; co.part.py = min(GY, cp[1] + 20); co.part.open = co.restT > 0.15 && co.low > 0.7;
  C.sway += (C.tsway - C.sway) * min(1, dt * 3); S.x = cp[0]; S.y = cp[1] + 20; S.px = S.x; S.py = S.y;
  const L = [[hp[0], hp[1], 62, 1], [cp[0], cp[1], 54, 1], [GB.zx - 112 + C.sway, 104 + C.rise, 66, 0.8], [GB.zx + 112 + C.sway, 104 + C.rise, 66, 0.8], [GB.zx, 150, 90, 0.5]]; for (const h of C.hands) if (h.y < GY + 30) L.push([GB.zx + h.x, h.y - 26, 40, 0.9]); gbLights(L); }
function gbcReach(h, x) { return clamp(x, h.s < 0 ? -212 : -90, h.s < 0 ? 90 : 212); }
function gbcFree(C) { return C.hands.filter(h => h.restT <= 0 && h.busy <= 0 && !h.ctrl); }
function gbcTarget(C) { const lv = alive(); if (!lv.length) return null; C.tgtI++; return lv[C.tgtI % lv.length]; }
function gbcLandFx(x, big) { shake = max(shake, big ? 11 : 6); kickY += big ? 5 : 2; sfx.boom(); dust(x, big ? 16 : 8); star(x, GY - 4, big ? 70 : 40, 1); shockRing(x, GY - 1, big ? 90 : 50, 1, 0.45); try { rubble(x, GY - 2, GY - 12, big ? 12 : 6, 0); } catch (e) { } }
function gbcPick(C, ph) { const free = gbcFree(C); let name = C.next; C.next = '';
  if (!name) { if (C.di >= C.deck.length) { C.deck = GBC.DECK[ph].slice(); C.di = 0; for (let i = 0; i + 1 < C.deck.length; i += 2) if (random() < 0.4) { const t = C.deck[i]; C.deck[i] = C.deck[i + 1]; C.deck[i + 1] = t; } } name = C.deck[C.di++]; }
  const hand = name === 'slam' || name === 'sweepLo' || name === 'sweepHi'; if (hand && !free.length) name = C.last === 'debris' ? 'beam' : 'debris'; if (name === C.last && (name === 'beam' || name === 'debris')) name = free.length ? 'slam' : name === 'beam' ? 'debris' : 'beam';
  C.last = name; const tk = GBC.TK[ph]; let h = free.find(x => C.hands.indexOf(x) !== C.lastH) || free[0];
  if (name === 'slam') { const tg = gbcTarget(C); if (!tg) return; const rel = tg.x - GB.zx; h = free.slice().sort((a, b) => abs(a.s * 110 - rel) - abs(b.s * 110 - rel))[0]; C.atk = { type: 'slam', st: 'tele', t: 0, T: max(0.55, 0.9 * tk), h, tg, x: gbcReach(h, rel), n: [1, 2, 3][ph], hit: new Set() }; h.ctrl = true; h.pose = 'fist'; h.fl = h.s < 0; sfx.bolt && tone(90, 60, 0.5, 0.25, 'sawtooth'); }
  else if (name === 'sweepLo' || name === 'sweepHi') { C.atk = { type: 'sweep', hi: name === 'sweepHi', st: 'tele', t: 0, T: max(0.55, 0.95 * tk), h, dir: -h.s, v: [400, 440, 500][ph], hit: new Set() }; h.ctrl = true; h.pose = 'blade'; h.fl = h.s > 0; tone(70, 110, 0.6, 0.25, 'sawtooth'); }
  else if (name === 'beam') { const lv = alive(), avg = lv.reduce((a, x) => a + x.x, 0) / max(1, lv.length) - GB.zx; C.atk = { type: 'beam', st: 'tele', t: 0, T: max(0.7, 1.1 * tk), dir: avg > 0 ? 1 : -1, x: 0, v: [150, 175, 215][ph], pass: ph > 1 ? 2 : 1 }; C.atk.x = -C.atk.dir * 216; tone(200, 700, C.atk.T, 0.2, 'sawtooth'); }
  else { C.atk = { type: 'debris', st: 'tele', t: 0, T: 0.75, add: ph > 0 && C.addCd <= 0 && !ens.some(e => !e.giant && !e.dead) }; }
  if (h && hand) C.lastH = C.hands.indexOf(h); }
function gbcRocks(C, ph) { const n = 12, on = new Array(n).fill(0), want = [5, 6, 7][ph]; for (const x of alive()) on[clamp(round((x.x - GB.zx + 198) / 36), 0, n - 1)] = 1; let tries = 0; while (on.reduce((a, b) => a + b, 0) < want && tries++ < 60) on[floor(random() * n)] = 1;
  for (let i = 1; i < n - 1; i++) if (on[i - 1] && on[i] && on[i + 1]) on[i + 1] = 0; let j = 0; const ord = []; for (let i = 0; i < n; i++) if (on[i]) ord.push(i); ord.sort(() => random() - 0.5);
  for (const i of ord) C.rocks.push({ x: -198 + i * 36 + rnd(-3, 3), y: -16, vy: 0, warn: 0.7 + (j++) * 0.13, w0: 0.7 + j * 0.13, r: random() * 9 }); }
function gbcBeamEnd(C, bx) { const m = gbcMouth(C), ex = GB.zx + bx; let end = [ex, GY], t = 1; for (const p of plats) { if (p.y <= m[1]) continue; const u = (p.y - m[1]) / (GY - m[1]), x = m[0] + (ex - m[0]) * u; if (x >= p.x && x <= p.x + p.w && u < t) { t = u; end = [x, p.y]; } } return [m, end, t]; }
function gbcUpd(dt) { const C = GB.c, S = GB.S, ph = S.phase - 1, lv = alive(), nh = lv.length ? near({ x: GB.zx + C.head.x }) : null; C.addCd -= dt; C.eye = 1; C.rise += (0 - C.rise) * min(1, dt * 4);
  /* phase lines: the bell tolls, the arena breaks, the fallen rise */
  if (!C.trans && ((S.phase === 1 && S.hp <= S.max * 0.66) || (S.phase === 2 && S.hp <= S.max * 0.33))) { C.trans = { t: 0, to: S.phase + 1, did: 0 }; C.atk = null; C.rocks = []; C.stagT = 0; C.stag = 0; C.head.down = 0; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; if (h.restT > 0 || h.y > 150) h.restT = 0.01; } shots = shots.filter(s => s.mine); sfx.roar(); shake = max(shake, 10); slow = max(slow, 0.5); }
  if (C.trans) { const tr = C.trans; tr.t += dt; C.head.ty = 56; C.head.tx = 0; C.head.tj = tr.t < 2 ? 12 : 0; C.tsway = sin(tr.t * 20) * (tr.t < 1 ? 3 : 0); for (const x of lv) x.inv = max(x.inv, 0.15);
    if (tr.t > 0.9 && !tr.did) { tr.did = 1; S.phase = tr.to; sfx.bell(); sfx.thunder(); flash = max(flash, 0.5); chromaT = max(chromaT, 0.5); shake = max(shake, 14); const m = gbcHeadPos(C); star(m[0], m[1], 170, tr.to > 2 ? 2 : 1); for (const k of [0.4, 0.6, 0.85]) shockRing(GB.zx, GY - 1, 240, tr.to > 2 ? 2 : 1, k);
      const side = tr.to === 2 ? -1 : 1, pl = plats.find(p => p.gb && (p.x + p.w / 2 - GB.zx) * side > 0); if (pl) { plats = plats.filter(p => p !== pl); try { rubble(pl.x + pl.w / 2, pl.y, pl.y + 10, 22, 0); } catch (e) { } for (let i = 0; i < 26; i++) part(pl.x + rnd(0, pl.w), pl.y + rnd(0, 6), rnd(-60, 60), -rnd(0, 120), rnd(0.5, 1.1), GBR[0][3 + floor(random() * 4)], { g: 620, s: 2 + floor(random() * 2) }); star(pl.x + pl.w / 2, pl.y, 60, 1); }
      for (const x of heroes) if (x.st === 'dead' && lv.length) { x.x = lv[0].x; x.y = GY; x.vx = x.vy = 0; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2.5; star(x.x, GY - 20, 60); }
      banner('', tr.to === 2 ? 'RES ER, FÖRSAMLING' : 'LJUSET JAG FICK SKALL BRÄNNA ER'); $('boss').textContent = tr.to === 2 ? 'GRAVVAKTEN · VREDGAD' : 'GRAVVAKTEN · BRINNANDE';
      if (tr.to === 2) { spawn('husk', GB.zx - 150); spawn('husk', GB.zx + 150); C.addCd = 18; } else C.fire = 0.01; }
    if (tr.to === 3 && tr.did && C.fire > 0 && C.fire < 1) C.fire = min(1, C.fire + dt / 1.6);
    if (tr.t > 2.6) { C.trans = null; C.gap = 0.7; C.deck = []; C.di = 0; C.head.tj = 0; } gbcMove(dt); gbcWorld(dt, C); return; }
  /* stagger: enough harm to the hands and the head comes down within reach */
  if (C.stagT > 0) { C.stagT -= dt; if (C.stagT <= 0.7 && C.head.down) { C.head.down = 0; C.head.ty = 66; C.head.tj = 0; } if (C.stagT <= 0) C.gap = 0.5; }
  else if (C.stag >= C.need) { C.stag = 0; C.need *= 1.3; C.stagT = 4; C.atk = null; C.head.down = 1; C.head.tx = clamp(nh ? (nh.x - GB.zx) * 0.5 : 0, -70, 70); C.head.ty = GY - 50; C.head.tj = 10; C.core.restT = 0; for (const h of C.hands) { h.ctrl = false; h.pose = 'open'; h.fl = h.s < 0; h.tx = clamp(h.x, -200, 200); if (abs(h.tx - C.head.tx) < 70) h.tx = C.head.tx + h.s * 90; h.ty = GY; h.k = 7; h.floor = true; h.open = true; h.restT = 3.4; }
    sfx.roar(); sfx.clang(); shake = max(shake, 12); slow = max(slow, 0.4); flash = max(flash, 0.3); const m = gbcHeadPos(C); dmgNum(m[0], m[1] - 40, 'BRUTEN', '#ffe08a', 1); }
  else { /* idle look and the attack in hand */
    if (!C.atk) { C.head.tx = clamp(nh ? (nh.x - GB.zx) * 0.07 : 0, -14, 14); C.head.ty = 66; C.head.tj = 0; C.tsway = 0; C.gap -= dt; if (C.gap <= 0 && lv.length) gbcPick(C, ph); }
    const a = C.atk; if (a) { a.t += dt; const h = a.h;
      if (a.type === 'sweep') { const y0 = a.hi ? GY - 44 : GY, x0 = -a.dir * 236, x1 = a.dir * 214; C.tsway = a.dir * (a.st === 'tele' ? -14 : 30);
        if (a.st === 'tele') { h.x += (x0 - h.x) * min(1, dt * 7); h.y += (y0 - h.y) * min(1, dt * 7); if (a.t >= a.T) { a.st = 'go'; a.t = 0; h.x = x0; h.y = y0; noise(0.5, 300, 0.5, 0.7, 0, 1400); shake = max(shake, 5); } }
        else if (a.st === 'go') { h.x += a.dir * a.v * dt; h.y = y0; const wx = GB.zx + h.x; if (!a.hi && random() < dt * 60) dust(wx - a.dir * 20, 2); shake = max(shake, 3);
          for (const x of lv) if (!a.hit.has(x) && abs(x.x - wx) < 25 && (a.hi ? x.y < GY - 12 : x.y > GY - 26)) { if (gbHurt(x, 18, a.dir, a.hi ? 'sweepHi' : 'sweepLo')) a.hit.add(x); }
          for (const p of props) if (!p.dead && abs(p.x - wx) < 22) { try { hitProp(p, 99, a.dir, true); } catch (e) { } }
          if ((h.x - x1) * a.dir >= 0) { h.x = x1; h.ctrl = false; h.tx = x1; h.ty = GY; h.k = 12; h.pose = 'open'; h.fl = h.s < 0; h.floor = true; h.open = true; h.restT = GBC.REST[ph]; gbcLandFx(GB.zx + x1, false); C.atk = null; C.gap = GBC.GAP[ph]; C.tsway = 0;
            if (!a.hi && ph > 0 && (ph > 1 || random() < 0.55) && gbcFree(C).length) { C.next = 'sweepHi'; C.gap = 0.25; } } } }
      else if (a.type === 'slam') { const hy = GY - 118;
        if (a.st === 'tele') { if (a.t < a.T * 0.62 && a.tg && a.tg.st !== 'dead') a.x = gbcReach(h, a.tg.x + (a.tg.vx || 0) * 0.12 - GB.zx); h.x += (a.x - h.x) * min(1, dt * 9); h.y += (hy - min(1, a.t / a.T) * 0 - h.y) * min(1, dt * 9); if (a.t > a.T * 0.62) h.y -= dt * 30; C.tsway = a.x * 0.08;
          if (a.t >= a.T) { a.st = 'drop'; a.t = 0; a.y0 = h.y; h.x = a.x; } }
        else if (a.st === 'drop') { const u = min(1, a.t / 0.11); h.y = a.y0 + (GY - a.y0) * u * u; if (u >= 1) { const wx = GB.zx + a.x; h.y = GY; gbcLandFx(wx, true); for (const s of [-1, 1]) shots.push({ x: wx + s * 22, y: GY - 6, vx: s * 170, vy: 0, life: 1.05, wave: 1 });
            for (const x of lv) if (abs(x.x - wx) < 33 && x.y > GY - 130) gbHurt(x, 24, sign(x.x - wx) || 1, 'slam'); for (const p of props) if (!p.dead && abs(p.x - wx) < 40) { try { hitProp(p, 99, 1, true); } catch (e) { } }
            h.ctrl = false; h.tx = a.x; h.ty = GY; h.k = 20; h.floor = true; h.open = true; h.restT = GBC.REST[ph];
            if (--a.n > 0) { const fr = gbcFree(C), tg = gbcTarget(C); if (fr.length && tg) { a.st = 'wait'; a.t = 0; a.nh = fr[0]; a.tg = tg; } else { C.atk = null; C.gap = GBC.GAP[ph]; } } else { C.atk = null; C.gap = GBC.GAP[ph]; } } }
        else if (a.st === 'wait') { if (a.t > 0.3) { const nh2 = a.nh; if (nh2.restT > 0 || nh2.ctrl) { C.atk = null; C.gap = GBC.GAP[ph]; } else { a.h = nh2; nh2.ctrl = true; nh2.pose = 'fist'; nh2.fl = nh2.s < 0; a.st = 'tele'; a.t = 0; a.T = max(0.55, a.T * 0.85); a.x = gbcReach(nh2, a.tg.x - GB.zx); } } } }
      else if (a.type === 'beam') { C.head.tx = clamp(a.x * 0.05, -10, 10); C.head.ty = 60; C.head.tj = 13; C.tsway = 0;
        if (a.st === 'tele') { if (a.t >= a.T) { a.st = 'go'; a.t = 0; sfx.bolt(); noise(1.2, 500, 0.5, 0.6, 0, 2400); } }
        else { a.x += a.dir * a.v * dt; shake = max(shake, 3); const B = gbcBeamEnd(C, a.x), m = B[0], e = B[1]; if (random() < dt * 90) part(e[0] + rnd(-4, 4), e[1] - 1, rnd(-80, 80), -rnd(40, 200), rnd(0.2, 0.5), random() < 0.5 ? GBC.EYE[ph] : '#ffffff', { add: 1, g: 300, tr: 1 }); if (e[1] >= GY && random() < dt * 30) dust(e[0], 1);
          for (const x of lv) { const my = x.y - 20; if (my < m[1]) continue; const u = (my - m[1]) / (GY - m[1]); if (u > B[2] + 0.02) continue; if (abs(x.x - (m[0] + (GB.zx + a.x - m[0]) * u)) < 10) gbHurt(x, 20, a.dir, 'beam'); }
          if (a.x * a.dir >= 216) { if (--a.pass > 0) { a.dir = -a.dir; a.x = -a.dir * 216; } else { C.atk = null; C.gap = GBC.GAP[ph] + 0.4; C.core.restT = 2.6; C.head.tj = 0; C.head.ty = 72; } } } }
      else if (a.type === 'debris') { C.head.ty = 54; C.head.tj = a.st === 'tele' ? 6 : 12; if (a.st === 'tele') { if (a.t >= a.T) { a.st = 'toll'; a.t = 0; sfx.bell(); sfx.thunder(); shake = max(shake, 9); const m = gbcHeadPos(C); shockRing(m[0], m[1], 120, 1, 0.5, 1); star(m[0], m[1], 90, 1); gbcRocks(C, ph); C.core.restT = 2.4;
              if (a.add) { C.addCd = 18; spawn('husk', GB.zx - 170); spawn(ph > 1 ? 'wraith' : 'husk', GB.zx + 170); } } }
        else if (a.t > 1.1) { C.atk = null; C.gap = GBC.GAP[ph] + 0.3; } } } }
  gbcMove(dt); gbcWorld(dt, C); }
/* things loose in the arena: falling masonry and the fire along the edges */
function gbcWorld(dt, C) { const lv = alive();
  for (const r of C.rocks) { if (r.warn > 0) { r.warn -= dt; if (random() < dt * 30) part(GB.zx + r.x + rnd(-5, 5), 0, 0, rnd(60, 150), 0.6, GBR[0][5], { fall: 1 }); continue; } r.vy += 900 * dt; r.y += r.vy * dt; const wx = GB.zx + r.x;
    for (const x of lv) if (!r.dead && abs(x.x - wx) < 11 && r.y > x.y - 44 && r.y < x.y + 4) { if (gbHurt(x, 14, sign(x.x - wx) || 1, 'rock')) { r.dead = 1; try { rubble(wx, r.y, r.y - 6, 8, 0); } catch (e) { } } }
    if (!r.dead && r.y >= GY - 3) { r.dead = 1; try { rubble(wx, GY - 2, GY - 10, 9, 0); } catch (e) { } dust(wx, 6); shake = max(shake, 4); noise(0.25, 160, 0.5); } }
  C.rocks = C.rocks.filter(r => !r.dead);
  if (C.fire >= 1) { for (const x of lv) if (abs(x.x - GB.zx) > 184 && x.y > GY - 10) gbHurt(x, 8, x.x > GB.zx ? -1 : 1, 'fire'); if (random() < dt * 40) { const s = random() < 0.5 ? -1 : 1; part(GB.zx + s * rnd(186, 232), GY - 2, rnd(-8, 8), -rnd(30, 90), rnd(0.4, 0.9), random() < 0.5 ? '#c890ff' : '#ff7a3a', { add: 1 }); } } }
function gbcIntro(t, dt) { const C = GB.c, zx = GB.zx; C.reveal = gbSm(t / 1.3); C.rise = 170 * (1 - gbSm((t - 1.1) / 1.5)); C.eye = t > 2.9 ? min(1, (t - 2.9) * 4) : 0; C.head.ty = t < 2.9 ? 76 : 60; C.head.tj = t > 2.9 && t < 3.7 ? 12 : 0;
  if (t < 1.4) { shake = max(shake, 7); if (random() < dt * 60) { const x = zx + rnd(-220, 220) * min(1, 0.3 + t); part(x, rnd(0, 150), rnd(-40, 40), rnd(-20, 60), rnd(0.6, 1.2), GBR[0][2 + floor(random() * 5)], { g: 520, s: 2 + floor(random() * 2) }); } if (random() < dt * 12) dust(zx + rnd(-220, 220), 5); if (random() < dt * 5) noise(0.3, 140, 0.6); } else if (t < 2.6) shake = max(shake, 3);
  if (!C.i0) { C.i0 = 1; sfx.thunder(); sfx.boom(); flash = max(flash, 0.35); }
  C.hands.forEach((h, i) => { const t0 = 2.0 + i * 0.45; if (t > t0 && !h.up) { h.up = 1; h.tx = h.s * 214; h.ty = 140; h.k = 7; } if (t > t0 + 0.32 && h.up === 1) { h.up = 2; gbcLandFx(zx + h.s * 214, false); for (let k = 0; k < 14; k++) part(zx + h.s * rnd(196, 232), rnd(120, 150), -h.s * rnd(10, 90), -rnd(0, 80), rnd(0.5, 1), GBR[0][3 + floor(random() * 4)], { g: 600, s: 2 }); } });
  if (t > 2.9 && !C.i1) { C.i1 = 1; sfx.roar(); sfx.bell(); flash = max(flash, 0.5); chromaT = max(chromaT, 0.5); shake = max(shake, 13); const m = gbcHeadPos(C); star(m[0], m[1], 160, 1); for (const k of [0.5, 0.8, 1.1]) shockRing(zx, GY - 1, 230, 1, k); banner(GB.def.name, GB.def.sub); }
  gbcMove(dt); }
function gbcDeath(t, dt) { const C = GB.c, zx = GB.zx; C.eye = max(0, 1 - max(0, t - 2.4) / 1.2); C.head.tj = 14; C.tsway = sin(t * 26) * (t < 3.6 ? 3 : 0);
  C.hands.forEach((h, i) => { if (t > 0.5 + i * 0.8 && !h.fell) { h.fell = 1; h.pose = 'open'; h.tx = h.x; h.ty = GY + 110; h.k = 2.2; sfx.boom(); shake = max(shake, 9); const wx = zx + h.x; for (let k = 0; k < 20; k++) part(wx + rnd(-20, 20), h.y - rnd(0, 40), rnd(-90, 90), -rnd(20, 160), rnd(0.5, 1.1), GBR[0][3 + floor(random() * 4)], { g: 600, s: 2 }); star(wx, h.y - 20, 80, 1); } });
  if (t < 3.8) { C.boomT -= dt; if (C.boomT <= 0) { C.boomT = 0.13; const bx = zx + rnd(-120, 120), by = rnd(40, 190); star(bx, by, rnd(40, 90), random() < 0.5 ? 1 : 3); sparks(bx, by, 10, '#ffd27a'); shake = max(shake, 7); if (random() < 0.4) sfx.boom(); for (let k = 0; k < 6; k++) part(bx, by, rnd(-80, 80), -rnd(0, 120), rnd(0.5, 1), GBR[0][3 + floor(random() * 4)], { g: 600, s: 2 }); } }
  if (t > 2) { C.sink = 80 * gbSm((t - 2) / 2.2); C.rise = C.sink; } if (t > 2.6) { C.head.ty = 66 + 60 * gbSm((t - 2.6) / 1.2); C.head.tx = 18 * gbSm((t - 2.6) / 1.2); }
  if (t > 3.8 && !C.d1) { C.d1 = 1; C.core.gone = 1; flash = 1; sfx.bell(); sfx.boom(); chromaT = max(chromaT, 0.6); shake = max(shake, 16); shockRing(zx, GY - 1, 240, 3, 0.9); star(zx, 150, 200, 3); for (let i = 0; i < 5; i++) beams.push({ x: zx + rnd(-180, 180), life: 0.5 + i * 0.1, max: 0.5 + i * 0.1, c: 1 }); setTimeout(() => { try { sfx.bell(); } catch (e) { } }, 1400); }
  if (t > 3.8) { C.shaft = gbSm((t - 3.8) / 1.4); if (random() < dt * 20) part(zx + rnd(-220, 220), rnd(20, GY), rnd(-4, 4), -rnd(4, 20), rnd(1, 2.4), random() < 0.5 ? '#ffe9a8' : '#fff6d8', { add: 1 }); }
  gbcMove(dt); }

/* ================= GRAVVAKTEN: drawing ================= */
function gbcBack(cx) { const D = GB.def, sp = D.spr, C = GB.c, zx = GB.zx, X0 = round(zx - 236 - cx), t = GB.rt;
  if (!C) { /* before he shows himself: light leaks through the wall where his chest will be */ g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35 + 0.25 * sin(t * 5); g.drawImage(sp.cr2, round(zx - 150 - cx), 40); return; }
  const S = GB.S, ph = S.phase - 1, rv = GB.stage === 'intro' ? C.reveal : 1;
  g.beginPath(); g.rect(X0, 0, 472, GY); g.clip();
  if (rv >= 1) g.drawImage(sp.vault, X0, 0); else for (let c = 0; c < 59; c++) { const hh = round(214 * clamp((rv * 1.7 - abs(c * 8 + 4 - 236) / 236 * 0.55 - hash(c, 1) * 0.22) * 2.6, 0, 1)); if (hh > 0) g.drawImage(sp.vault, c * 8, 0, 8, hh, X0 + c * 8, 0, 8, hh); }
  if (rv < 0.4) return;
  const hp = gbcHeadPos(C), cp = gbcCorePos(C), hx = round(hp[0] - cx), hy = round(hp[1]), br = sin(t * 1.3) * 1.5 * (C.eye > 0.05 ? 1 : 0), tx = round(zx - 150 + C.sway - cx), ty = round(58 + C.rise + br), lit = C.eye > 0.5, hot = GB.hitT > 0;
  g.drawImage(sp.halo, hx - 75, hy - 82);
  for (const s of [-1, 1]) gbChainLive(zx + s * 196 - cx, -4, tx + 150 + s * 120, ty + 30, 12, true, sin(t * 0.9 + s) * 3);
  g.drawImage(sp.torso, tx, ty);
  if (ph > 0 || GB.stage === 'death') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = GB.stage === 'death' ? 1 : 0.55 + 0.3 * sin(t * (ph > 1 ? 7 : 4)); g.drawImage(ph > 1 || GB.stage === 'death' ? sp.cr3 : sp.cr2, tx, ty); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (lit) GBC_CANDLES.torso.forEach(([x, y], i) => gbFlame(tx + x + 1, ty + y, 3, i * 1.7));
  /* arms: shoulder to elbow behind the clapper, elbow to wrist in front of everything */
  const arms = C.hands.map(h => { const sh = gbcShoulder(C, h.s), wx = zx + h.x - h.s * 6, wy = h.y - 26, dx = wx - sh[0], w = gbSm((dx * h.s + 50) / 100), a = enmIK(sh[0], sh[1], wx, wy, 152, 152, h.s), b = enmIK(sh[0], sh[1], wx, wy, 152, 152, -h.s); return [sh[0] - cx, sh[1], gbLerp(b[0], a[0], w) - cx, gbLerp(b[1], a[1], w), wx - cx, wy, h]; });
  for (const a of arms) gbLimb(sp.ua, a[0], a[1], a[2], a[3], a[6].s < 0, 20);
  if (!C.core.gone) { const X = round(cp[0] - cx), Y = round(cp[1]), col = GBC.EYE[ph], pul = 0.5 + 0.5 * sin(t * (4 + ph * 2)), op = C.core.part.open;
    gbChainLive(tx + 150, ty + 76, X, Y - 28, 0, true); g.drawImage(sp.core, X - 18, Y - 29);
    if (lit) { g.fillStyle = '#3a1a70'; g.fillRect(X - 4, Y - 5, 9, 11); g.fillStyle = op ? col : '#9a6cf0'; g.fillRect(X - 3, Y - 4, 7, 9); g.fillRect(X - 9, Y - 1, 19, 2); g.fillStyle = op ? '#ffffff' : '#e0c8ff'; g.fillRect(X - 1, Y - 3 - round(pul * 2), 3, 7 + round(pul * 3)); g.fillRect(X - 6, Y - 1, 13, 1);
      for (const [fx, fy, fw, fh] of [[-8, -9, 1, 4], [-7, -6, 2, 1], [7, 5, 1, 5], [5, 4, 2, 1], [-6, 7, 1, 3], [6, -8, 2, 1]]) { g.fillStyle = op ? col : '#9a6cf0'; g.fillRect(X + fx, Y + fy, fw, fh); }
      glow(X, Y, 30 + pul * 8 + (op ? 14 : 0), op ? 'rgba(255,220,150,0.9)' : 'rgba(170,100,255,0.9)', 0.4 + (op ? 0.25 : 0)); }
    if (C.core.part.flash > 0) { g.globalCompositeOperation = 'lighter'; g.drawImage(sp.core, X - 18, Y - 29); g.drawImage(sp.core, X - 18, Y - 29); g.globalCompositeOperation = 'source-over'; } }
  /* neck of bone when the head hangs or falls */
  { const nx = tx + 150, ny = ty + 34, d = hypot(hx - nx, hy - 30 - ny); if (d > 26) { const n = floor(d / 9); for (let i = 1; i < n; i++) { const u = i / n, x = round(nx + (hx - nx) * u), y = round(ny + (hy - 30 - ny) * u + sin(u * PI) * 6); g.fillStyle = GBR[2][0]; g.fillRect(x - 8, y - 4, 16, 8); g.fillStyle = GBR[2][3]; g.fillRect(x - 7, y - 3, 14, 6); g.fillStyle = GBR[2][5]; g.fillRect(x - 7, y - 3, 14, 2); g.fillStyle = GBR[2][1]; g.fillRect(x - 1, y - 3, 2, 6); } } }
  const jw = round(C.head.jaw), mg = C.atk && C.atk.type === 'beam' ? (C.atk.st === 'tele' ? C.atk.t / C.atk.T : 1) : jw > 6 ? 0.5 : 0;
  g.fillStyle = '#07030a'; g.fillRect(hx - 25, hy + 40, 50, jw + 10); if (mg > 0 && lit) { g.fillStyle = GBC.EYE[ph]; const w = round(8 + mg * 30); g.fillRect(hx - w / 2, hy + 46, w, max(1, jw - 2)); g.fillStyle = '#ffffff'; g.fillRect(hx - w / 4, hy + 47, round(w / 2), max(1, jw - 5)); glow(hx, hy + 48, 22 + mg * 16, 'rgba(255,170,80,0.9)', 0.5 * mg); }
  g.drawImage(sp.jaw, hx - 32, hy + 42 + jw); g.drawImage(sp.head, hx - 48, hy - 52);
  if (C.head.part.flash > 0 || (hot && S.flash > 0)) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(sp.head, hx - 48, hy - 52); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  /* the eyes burn in the slits and follow whoever is nearest */
  { const nh = alive().length ? near({ x: hp[0] }) : null, look = nh ? clamp((nh.x - hp[0]) / 36, -3, 3) : 0, e = C.eye, c0 = hot ? '#ffffff' : GBC.EYE[ph], c1 = hot ? '#ffffff' : GBC.EYE2[ph], bl = (t * 0.37 % 1) < 0.03 && !C.atk;
    for (const s of [-1, 1]) { const ex = hx + s * 15, ey = hy + 3; if (e <= 0.02) continue; if (e < 0.5 || bl) { g.fillStyle = '#8a3a10'; g.fillRect(ex - 2, ey, 4, 1); continue; }
      g.fillStyle = ph > 1 ? '#7a140a' : '#6a3008'; g.fillRect(ex - 7, ey - 2, 14, 5); g.fillStyle = c0; g.fillRect(ex - 5 + round(look * 0.5), ey - 1 - (s * (ex - hx) > 0 ? 1 : 0), 10, 3); g.fillRect(ex + s * 5, ey - 3, 2, 2); g.fillStyle = c1; g.fillRect(ex - 2 + round(look), ey - 1, 4, 2);
      gbFlame(ex + s * 6, ey - 2, 3 + ph, s * 2.2, ph > 1 ? '#ff3a1a' : '#ff8a2a', c0, c1); glow(ex, ey, 12 + ph * 3, ph > 1 ? 'rgba(255,90,40,0.9)' : 'rgba(255,190,110,0.9)', 0.5); } }
  if (lit) GBC_CANDLES.head.forEach(([x, y], i) => gbFlame(hx - 48 + x + 1, hy - 52 + y + 4 - (4 + (i * 3) % 4), 3, i * 2.3 + 1));
  for (const a of arms) { gbLimb(sp.fa, a[2], a[3], a[4], a[5], a[6].s < 0, 20); if (a[6].part.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5; gbLimb(sp.fa, a[2], a[3], a[4], a[5], a[6].s < 0, 20); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
  g.drawImage(sp.rubble, X0, GY - 18);
}
function gbcRock(X, Y, r) { const S = GBR[0]; X = round(X); Y = round(Y); g.fillStyle = S[0]; g.fillRect(X - 8, Y - 12, 16, 13); g.fillRect(X - 6, Y - 14, 11, 2); g.fillStyle = S[3]; g.fillRect(X - 7, Y - 11, 14, 11); g.fillRect(X - 5, Y - 13, 9, 2); g.fillStyle = S[5]; g.fillRect(X - 7, Y - 11, 8, 4); g.fillRect(X - 5, Y - 13, 6, 2); g.fillStyle = S[7]; g.fillRect(X - 6, Y - 11, 4, 1); g.fillStyle = S[1]; g.fillRect(X + 2, Y - 5, 5, 5); g.fillRect(X - 2 + (r | 0) % 3, Y - 8, 1, 5); }
function gbcBand(x0, x1, y, dir, c0, c1) { const t = GB.rt, on = floor(t * 12) & 1; g.fillStyle = '#1a0204'; g.fillRect(x0, y - 4, x1 - x0, 5); g.fillStyle = on ? c0 : c1; g.fillRect(x0, y - 3, x1 - x0, 3); g.fillStyle = on ? c1 : '#ffffff'; g.fillRect(x0, y - 2, x1 - x0, 1);
  for (let x = x0 + ((t * 140 * dir) % 28 + 28) % 28; x < x1; x += 28) { gbChev(x + 1, y - 9, dir, '#1a0204'); gbChev(x, y - 9, dir, on ? '#ffd27a' : '#ff3a2a'); } }
function gbcFront(cx) { const D = GB.def, sp = D.spr, C = GB.c; if (!C) return; const zx = GB.zx, t = GB.rt, S = GB.S, ph = S.phase - 1, X0 = round(zx - 236 - cx), a = GB.stage === 'fight' ? C.atk : null, on = floor(t * 12) & 1;
  if (C.fire > 0) for (const s of [-1, 1]) for (let x = 186; x < 236; x += 5) { const k = hash(x, s + 3); if (C.fire < 1 && (floor(t * 10 + k * 7) & 1)) continue; flame(round(zx + s * x - cx), GY, round((1 + k * 2.5) * min(1, C.fire + 0.3)), '#5a2ab0', '#c890ff', '#fff0ff'); }
  if (C.fire > 0 && C.fire < 1) for (const s of [-1, 1]) gbcBand(round(zx + (s < 0 ? -236 : 184) - cx), round(zx + (s < 0 ? -184 : 236) - cx), GY, s, '#ff3a2a', '#ffd27a');
  if (a && a.type === 'sweep') { const hxp = round(zx + a.h.x - cx), l = a.dir > 0 ? max(X0, a.st === 'go' ? hxp : X0) : X0, r = a.dir > 0 ? X0 + 472 : min(X0 + 472, a.st === 'go' ? hxp : X0 + 472);
    if (a.hi) { for (const y of [GY - 44, GY - 100]) { g.fillStyle = '#1a0204'; g.fillRect(l, y - 1, r - l, 3); g.fillStyle = on ? '#ff3a2a' : '#ffd27a'; for (let x = l + (floor(t * 60) % 12); x < r; x += 12) g.fillRect(x, y, 7, 1); } for (let x = l + ((t * 140 * a.dir) % 28 + 28) % 28; x < r; x += 28) { gbChev(x + 1, GY - 72, a.dir, '#1a0204'); gbChev(x, GY - 72, a.dir, on ? '#ffd27a' : '#ff3a2a'); }
      for (const p of plats) if (p.gb) { g.fillStyle = on ? '#ff3a2a' : '#ffd27a'; g.fillRect(round(p.x - cx), p.y - 2, p.w, 2); } }
    else gbcBand(l, r, GY, a.dir, '#ff3a2a', '#ffd27a'); }
  if (a && a.type === 'slam' && (a.st === 'tele' || a.st === 'drop')) { const X = round(zx + a.x - cx), u = a.st === 'drop' ? 1 : a.t / a.T, w = round(33 * (1.5 - 0.5 * u)); g.fillStyle = '#1a0204'; g.fillRect(X - 34, GY - 4, 68, 5); g.fillStyle = on ? '#ff3a2a' : '#ffd27a'; g.fillRect(X - 33, GY - 3, 66, 3); g.fillStyle = '#ffffff'; g.fillRect(X - round(33 * u), GY - 2, round(66 * u), 1);
    g.fillStyle = on ? '#ffd27a' : '#ff3a2a'; for (const s of [-1, 1]) { g.fillRect(X + s * w - 1, GY - 12, 2, 10); g.fillRect(X + s * w - (s > 0 ? 6 : 0), GY - 12, 7, 2); for (let y = a.h.y + 2; y < GY - 14; y += 8) g.fillRect(X + s * 33, round(y), 1, 4); } }
  if (a && a.type === 'beam') { const B = gbcBeamEnd(C, a.x), m = B[0], e = B[1], col = GBC.EYE[ph];
    if (a.st === 'tele') { gbcBand(X0, X0 + 472, GY, a.dir, '#ff3a2a', '#ffd27a'); if (on) line(g, m[0] - cx, m[1], e[0] - cx, e[1], col, 1); g.fillStyle = '#ffffff'; g.fillRect(round(e[0] - cx) - 3, e[1] - 3, 7, 3); }
    else { line(g, m[0] - cx - 3, m[1], e[0] - cx - 4, e[1], ph > 1 ? '#c8281a' : '#e0701a', 9); line(g, m[0] - cx - 2, m[1], e[0] - cx - 2, e[1], col, 5); line(g, m[0] - cx, m[1], e[0] - cx, e[1], '#ffffff', 2 + (on ? 1 : 0)); const ex = round(e[0] - cx), ey = e[1]; g.fillStyle = col; g.fillRect(ex - 12, ey - 3, 25, 3); g.fillRect(ex - 6, ey - 9, 13, 9); g.fillStyle = '#ffffff'; g.fillRect(ex - 8, ey - 2, 17, 2); g.fillRect(ex - 3, ey - 6 - (on ? 3 : 0), 7, 6); glow(ex, ey - 4, 34, 'rgba(255,170,80,0.9)', 0.6); } }
  for (const r of C.rocks) { const X = round(zx + r.x - cx), u = clamp(1 - r.warn / r.w0, 0, 1), w = round(5 + u * 7); g.fillStyle = '#1a0204'; g.fillRect(X - 13, GY - 4, 26, 5); g.fillStyle = on ? '#ff3a2a' : '#ffd27a'; g.fillRect(X - 12, GY - 3, 24, 3); g.fillStyle = '#ffffff'; g.fillRect(X - w, GY - 2, w * 2, 1); for (const s of [-1, 1]) g.fillRect(X + s * 12 - 1, GY - 9, 2, 6); if (r.warn <= 0) { gbcRock(X, r.y, r.r); g.fillStyle = GBR[0][5]; g.fillRect(X - 3, round(r.y) - 24, 1, 8); g.fillRect(X + 3, round(r.y) - 30, 1, 10); } }
  /* the hands work in front of the heroes */
  g.save(); g.beginPath(); g.rect(X0 - 20, 0, 512, GY + 1); g.clip();
  for (const h of C.hands) { const img = sp[h.pose] || sp.open, X = round(zx + h.x - cx), Y = round(h.y) - 58; if (h.y > GY + 58) continue; g.save(); g.translate(X, Y); if (h.fl) g.scale(-1, 1); g.drawImage(img, -32, 0); if (h.part.flash > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(img, -32, 0); } g.restore();
    if (h.part.open && GB.stage === 'fight') { g.fillStyle = on ? '#fff6c8' : '#ffd27a'; g.fillRect(X - 1, Y + 15, 2, 8); g.fillRect(X - 5, Y + 18, 10, 2); } }
  g.restore();
  if (GB.stage === 'fight') for (const p of GB.parts) if (p.open) gbWeak(p.px - cx, p.py, p.w, p.h);
  if (C.shaft > 0) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = C.shaft * (0.85 + 0.15 * sin(t * 1.1)); g.drawImage(sp.shafts, X0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}
