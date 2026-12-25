/* Askfall title screen: an original composition, all of it painted in code.
   Pixel scene (480x270): two heroes on a mound of the fallen under the red eclipse. A dark greatsword
   warrior and a crowned paladin face into the wind; city, cathedral, clouds, crows, banners, chains,
   ash, embers, blood rain and lightning move in parallax around them.
   Sharp layer (own canvas at screen resolution): the dripping blackletter logo, the subtitle, the start
   menu and the controls panel. The menu's DOM buttons live in #start and are the click targets. */
const TT = { sky: null, EX: 322, EY: 78, ER: 44, KX: 372, KY: 206, PX: 292, PY: 219, M: 12, bolt: null, boltT: 2.5, last: 0, wins: [], crows: [], ash: [], emb: [], rain: [] };
const tMound = x => { const d = x - TT.KX, b = d < 0 ? (d / 170) ** 2 * 60 : (d / 112) ** 2 * 60, fl = min(1, abs(d) / 24, abs(x - TT.PX) / 18); return TT.KY + b + ((hash(floor(x / 3), 77) - 0.5) * 5 + sin(x * 0.23) * 1.4) * fl; };

/* ---------- sprite sculptor: shaded primitives -> light values -> material ramps, selective outline, rim light ---------- */
function tFig(w, h, ox, oy) {
  const n = w * h, mat = new Uint8Array(n), lum = new Float32Array(n), part = new Uint16Array(n), L = [0.5, -0.62, 0.6]; let pid = 0;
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
  F.box = (x, y, bw, bh, m, l) => { for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) F.px(x + i, y + j, m, l); };
  /* bake, mirrored (the heroes face left on screen). rimDirs = local directions that catch the eclipse */
  F.done = (ramps, rimDirs, rimCol, rimHot) => { const c = mk(w, h), x2 = c.getContext('2d'), im = x2.createImageData(w, h), d = im.data, c2 = mk(w, h), y2 = c2.getContext('2d'), im2 = y2.createImageData(w, h), d2 = im2.data, RP = ramps.map(r => r && r.map(hex)), RC = hex(rimCol), RH = hex(rimHot);
    const E = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !mat[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, m = mat[i]; if (!m) continue; const rp = RP[m], nR = rp.length - 1, p = part[i]; let q = floor(lum[i] * nR + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * 0.6 + 0.5), col;
      const edge = E(x + 1, y) || E(x - 1, y) || E(x, y + 1) || E(x, y - 1);
      if (!edge) { const P2 = (dx, dy) => part[(y + dy) * w + x + dx]; if (P2(1, 0) > p || P2(-1, 0) > p || P2(0, 1) > p || P2(0, -1) > p) q -= 2; else if (P2(0, -1) < p || P2(rimDirs[0][0], 0) < p) q += 1; }
      col = rp[clamp(q, 0, nR)];
      if (edge) { let r = 0; for (const [dx, dy] of rimDirs) if (E(x + dx, y + dy)) r++; col = r > 1 ? RH : r ? RC : [5, 3, 8]; }
      else { const [dx, dy] = rimDirs[0]; if (E(x + dx * 2, y + dy * 2) && lum[i] > 0.3) col = rp[clamp(q + 2, 0, nR)]; }
      const j = (y * w + (w - 1 - x)) * 4; d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 255;
      const lf = E(x + 1, y) || E(x, y - 1) ? 1 : E(x + 2, y) || E(x, y - 2) ? 0.45 : 0; if (lf) { d2[j] = 200; d2[j + 1] = 215; d2[j + 2] = 255; d2[j + 3] = 255 * lf; } }
    x2.putImageData(im, 0, 0); y2.putImageData(im2, 0, 0); return { img: c, mask: c2, dx: -(w - 1 - ox), dy: -oy }; };
  return F;
}
const TRAMP = {
  plate: ['#07060c', '#0d0c17', '#161827', '#22263b', '#323a54', '#4a5674', '#6f7d9e', '#a4b0cc', '#dde4f6'],
  steel: ['#0b0b14', '#191b2a', '#2b3046', '#444c68', '#66708e', '#8e98b4', '#bcc4da', '#eef0fa'],
  red: ['#17030a', '#2e0610', '#4c0a16', '#72101c', '#9c1824', '#c4282c', '#e85040'],
  hide: ['#0e0808', '#1e110c', '#342014', '#4e311e', '#6c462a', '#8e6238'],
  gold: ['#241204', '#4a2a0c', '#785014', '#a87a26', '#d0a23e', '#f0cc6a', '#fff2b8'],
  silver: ['#16141f', '#262436', '#3c3a52', '#585670', '#7a7892', '#a09eb6', '#c8c6d8', '#f2f0f8'],
  ivory: ['#261c22', '#44343a', '#66524e', '#8c7666', '#b29c82', '#d6c6a6', '#f2e8cc'],
  blade: ['#080a14', '#121626', '#232a40', '#3c4664', '#5e6c8e', '#909eba', '#d6def4'],
  void: ['#030206', '#030206'] };
/* the warrior: dark plate, spiked pauldron, crested helm, both hands resting on a planted greatsword */
function tWarrior() {
  const F = tFig(70, 130, 25, 122), far = { k: 0.6 }, mid = { k: 0.8 }, met = { spec: 0.45 }, P = 1, S = 2, C = 3, Lh = 4, G = 5, B = 6, V = 7;
  F.ell(10, -94, 7, 6, P, far); F.cap(10, -91, 4.5, 17, -80, 4, P, far);
  // far leg
  F.cap(-5, -57, 7.5, -10, -35, 6, P, far); F.ell(-10, -32.5, 5.5, 5.5, S, far); F.cap(-10, -28, 5.4, -12, -10, 4.2, P, far); F.poly([[-19, -10], [-7, -10], [-1, -3.5], [-1, 0], [-20, 0]], P, { k: 0.62 }); F.ln(-19, -1, -2, -1, P, 0.06);
  // torso
  F.poly([[-10, -78], [10, -78], [11.5, -65], [-11, -65]], P, { bev: 3, k: 0.85 }); F.ln(-9, -73, 10, -73, P, 0.06); F.ln(-9, -69, 10, -69, P, 0.06); F.ln(3, -72, 10, -72, P, 0.5); F.ln(3, -68, 10, -68, P, 0.42);
  F.ell(2, -86.5, 13, 10.5, P, met); F.ln(8, -95, 9, -79, P, 0.72); F.ln(-9, -80, 12, -80, P, 0.1); F.px(11, -86, G, 0.7); F.px(11, -90, G, 0.7); F.px(-3, -83, G, 0.45);
  F.ln(-8, -94, 12, -77, Lh, 0.34); F.ln(-8, -93, 12, -76, Lh, 0.2); F.box(4, -86, 2, 2, G, 0.75); // baldric strap
  F.poly([[-5, -99], [9, -99], [10.5, -93], [-6, -93]], S, { k: 0.8 }); F.ln(-4, -96, 9, -96, S, 0.12);
  // tabard between the legs, back tasset
  F.poly([[-5, -65], [8, -65], [10, -42], [6.5, -35], [3, -41], [-0.5, -34], [-5, -42]], C, { bev: 1.5, g: (x, y) => (y + 65) * -0.008 + (x > 4 ? 0.08 : -0.06) }); F.ln(-1, -64, -2, -38, C, 0.1); F.ln(4, -64, 5, -40, C, 0.62);
  F.poly([[-13.5, -64], [-3, -64], [-5, -47], [-14.5, -50]], P, { k: 0.7 });
  // near leg
  F.cap(4, -57, 8, 8, -35, 6.6, P, met); F.ln(7, -60, 11, -39, P, 0.66); F.ell(8.5, -32.5, 6.2, 6.2, S, met); F.poly([[13, -36], [19, -32.5], [13, -29]], S, { bev: 1 }); F.px(8, -33, G, 0.8);
  F.cap(8, -28, 6, 9, -10, 4.7, P, met); F.ln(11, -27, 12, -11, P, 0.7); F.ln(4, -18, 13, -18, P, 0.08); F.ln(5, -13, 13, -13, G, 0.5);
  F.poly([[2.5, -10.5], [13, -10.5], [22.5, -3.5], [22.5, 0], [1.5, 0]], P, { bev: 2.5 }); F.ln(8, -8, 15, -3, P, 0.08); F.ln(12, -8, 18, -3, P, 0.08); F.ln(2, -1, 22, -1, P, 0.06); F.px(21, -3, S, 0.8);
  F.poly([[1, -64], [13.5, -64], [16, -48], [5, -44.5]], P, met); F.ln(6, -46, 15, -49, G, 0.55); F.ln(2, -58, 14, -58, P, 0.08); F.px(9, -52, G, 0.7);
  F.poly([[-11.5, -68], [12.5, -68], [12.5, -62.5], [-11.5, -62.5]], Lh, { bev: 1.5 }); F.box(4, -68, 5, 5, G, 0.55); F.box(5, -67, 3, 3, G, 0.2); F.px(5, -67, G, 0.95); F.px(-5, -66, G, 0.6); F.px(-9, -66, G, 0.5);
  // helm: rounded skull, pointed face plate with a slit and breaths, swept crest
  F.ell(1, -106.5, 8, 9.2, P, met); F.poly([[2, -116], [9, -113.5], [13, -106], [12.5, -99.5], [8, -95], [1, -96]], P, { bev: 2.5, spec: 0.5, n: [0.25, -0.1, 1] });
  F.ln(7, -114, 12, -106, P, 0.8); F.ln(12, -105, 8, -96, P, 0.6); F.box(4, -106, 9, 2, V, 0); F.ln(4, -107, 12, -107, P, 0.78);
  for (const [x, y] of [[9, -101], [11, -102], [10, -99], [8, -98]]) F.px(x, y, V, 0);
  F.poly([[-8, -112.5], [1, -118.5], [8, -115.5], [3, -114], [-5, -109.5]], S, { bev: 1.2 }); F.ln(-6, -104, -1, -97, P, 0.08);
  // far forearm and hand, then the sword, then the near arm over it
  F.cap(17, -80, 4, 24, -86, 3.4, P, mid); F.ell(25, -86.5, 4, 3.6, S, mid);
  for (let y = -71; y <= 2; y++) { const hw = y > -4 ? max(0, 4.6 - (y + 4) * 0.78) : 4.6; for (let x = floor(25.5 - hw); x <= 25.5 + hw - 1; x++) { const e = x - 25; F.px(x, y, B, e === 0 ? 0.08 : e < 0 ? (e <= -4 ? 0.1 : 0.3 - (y + 71) * 0.0012) : e >= 4 ? 0.98 : 0.62 - (y + 71) * 0.002); } }
  for (let y = -66; y < -6; y += 9) { F.px(22, y, B, 0.62); F.px(28, y + 4, B, 0.2); }
  F.poly([[11.5, -76.5], [39.5, -76.5], [41.5, -73.5], [39.5, -70.5], [11.5, -70.5], [9.5, -73.5]], S, { bev: 2, spec: 0.5 }); F.box(10, -75, 2, 3, G, 0.7); F.box(39, -75, 2, 3, G, 0.85); F.box(24, -75, 3, 3, V, 0); F.ln(13, -76, 38, -76, S, 0.9);
  F.cap(25.5, -89, 2.1, 25.5, -77, 2.1, Lh, {}); for (let y = -88; y < -77; y += 3) F.ln(24, y, 27, y + 1, Lh, 0.08); F.ell(25.5, -92.5, 3.2, 3.2, G, { spec: 0.6 }); F.px(26, -94, G, 1);
  F.cap(-2, -88, 5.6, 9, -77.5, 5, P, met); F.ell(9.5, -77.5, 5.2, 5.2, S, met); F.px(9, -78, G, 0.8);
  F.cap(10, -77.5, 5, 21.5, -81.5, 4.1, P, met); F.ln(12, -81, 21, -84, P, 0.74); F.ln(15, -82, 14, -74, P, 0.08); F.ln(18, -83, 18, -77, G, 0.45);
  F.ell(24.5, -81.5, 4.6, 4.2, S, met); F.ln(22, -80, 28, -80, S, 0.1); F.ln(22, -83, 28, -83, S, 0.1); F.px(28, -82, S, 0.95); F.px(28, -85, S, 0.8);
  // near pauldron: two lames, gold edge, spike
  F.ell(-4, -86, 8.6, 6.2, P, met); for (let a = 0.2; a < 2.9; a += 0.1) F.px(-4 + cos(a) * 8.2, -86 + sin(a) * 5.6, G, 0.42 + 0.2 * cos(a));
  F.poly([[-10, -99], [-4, -101.5], [-12.5, -109]], S, { bev: 1.2 });
  F.ell(-3, -93.5, 10.6, 8, P, { spec: 0.6 }); for (let a = 0.25; a < 2.95; a += 0.07) F.px(-3 + cos(a) * 10.2, -93.5 + sin(a) * 7.5, G, 0.5 + 0.25 * cos(a)); F.px(-3, -95, G, 0.9); F.px(3, -93, G, 0.7); F.px(-9, -93, G, 0.4); F.ln(-1, -100, 4, -98, P, 0.86);
  return F.done([null, TRAMP.plate, TRAMP.steel, TRAMP.red, TRAMP.hide, TRAMP.gold, TRAMP.blade, TRAMP.void], [[1, 0], [0, -1]], '#ff7a44', '#ffd2a0');
}
/* the paladin: bright plate with gold, crowned winged helm, kite shield on the near arm, warhammer planted like a standard */
function tPaladin() {
  const F = tFig(64, 124, 24, 116), far = { k: 0.62 }, mid = { k: 0.82 }, met = { spec: 0.5 }, S = 1, G = 2, I = 3, Lh = 4, C = 5, V = 7;
  F.ell(9, -86, 6.5, 5.5, S, far);
  F.cap(-4, -53, 7, -7, -32, 5.8, S, far); F.ell(-7, -30, 5.2, 5.2, S, far); F.cap(-7, -26, 5.2, -8, -10, 4.2, S, far); F.poly([[-15, -10], [-4, -10], [1.5, -3.5], [1.5, 0], [-16, 0]], S, far);
  F.poly([[-9.5, -72], [9.5, -72], [10.5, -60], [-10.5, -60]], S, { bev: 3, k: 0.85 }); F.ln(-9, -67, 10, -67, S, 0.08); F.ln(2, -66, 9, -66, S, 0.6);
  F.ell(1, -80.5, 12.5, 10, S, met); F.ln(7, -89, 8, -74, S, 0.82); F.ln(-9, -74, 11, -74, G, 0.4); F.box(5, -84, 1, 7, G, 0.7); F.box(3, -82, 5, 1, G, 0.7);
  F.poly([[-5, -93], [8, -93], [9.5, -87.5], [-6, -87.5]], G, {});
  // near leg
  F.cap(3, -53, 7.5, 6, -32, 6, S, met); F.ell(6.5, -30, 5.7, 5.7, G, met); F.px(7, -31, G, 1); F.cap(6, -26, 5.6, 7, -10, 4.5, S, met); F.ln(9, -25, 10, -11, S, 0.84); F.ln(3, -15, 11, -15, G, 0.5);
  F.poly([[0.5, -10.5], [11, -10.5], [20, -3.5], [20, 0], [-0.5, 0]], S, { bev: 2.5 }); F.ln(6, -8, 13, -3, S, 0.1); F.ln(10, -8, 16, -3, S, 0.1); F.ln(0, -1, 19, -1, S, 0.08);
  // surcoat with a gold hem and the ring sigil
  F.poly([[-8, -61], [9.5, -61], [12.5, -35], [7.5, -28.5], [2.5, -34], [-2.5, -27.5], [-8.5, -35]], I, { bev: 1.5, g: (x, y) => (y + 61) * -0.006 + (x > 4 ? 0.1 : x < -2 ? -0.1 : 0) });
  F.ln(-2, -60, -3, -32, I, 0.16); F.ln(4, -60, 5, -36, I, 0.72); F.ln(12, -36, 7.5, -29.5, G, 0.6); F.ln(7, -29.5, 2.5, -35, G, 0.5); F.ln(2, -35, -2.5, -28.5, G, 0.55); F.ln(-3, -28.5, -8, -36, G, 0.4);
  for (let a = 0; a < 6.3; a += 0.4) F.px(3.5 + cos(a) * 3, -49 + sin(a) * 3, C, 0.6); F.box(3, -54, 1, 11, C, 0.5);
  F.poly([[-10.5, -64], [10.5, -64], [10.5, -59.5], [-10.5, -59.5]], G, { bev: 1.5 }); F.box(3, -64, 4, 4, G, 0.95); F.box(4, -63, 2, 2, C, 0.6);
  // helm with a cross slit, crown and a wing
  F.ell(1, -98.5, 7.6, 8.6, S, met); F.poly([[2, -107], [8, -105], [11.5, -99.5], [11, -93], [7, -89.5], [1, -90]], S, { bev: 2.5, spec: 0.5, n: [0.25, -0.1, 1] }); F.ln(7, -105, 11, -99, S, 0.92);
  F.box(4, -99, 8, 2, V, 0); F.box(8, -102, 1, 9, V, 0); F.ln(4, -100, 7, -100, S, 0.9);
  F.poly([[-4, -100], [-14, -110.5], [-10, -99.5], [-5.5, -95]], G, { bev: 1.2 }); F.ln(-6, -100, -12, -107, G, 0.9); F.ln(-6, -97, -10, -101, G, 0.2);
  F.poly([[-6.5, -106.5], [9.5, -106.5], [9.5, -103], [-6.5, -103]], G, { bev: 1.2, spec: 0.5 });
  for (const [x, hh] of [[-5, 5], [-1, 6], [3.5, 9], [8, 6]]) F.poly([[x - 1.8, -106], [x + 1.8, -106], [x, -106 - hh]], G, { bev: 1 }); F.px(3, -105, C, 0.75); F.px(-2, -105, C, 0.55); F.px(8, -105, C, 0.75);
  // far arm reaching to the shaft, the hammer, then the hand around it
  F.cap(8, -84, 4.5, 15, -73, 4, S, mid); F.cap(15, -73, 4.2, 21, -66, 3.6, S, mid);
  F.cap(22.5, -88, 1.7, 22.5, -1, 1.7, Lh, {}); for (const y of [-80, -58, -36, -14]) F.box(21, y, 3, 2, G, 0.7); F.box(21, -3, 3, 3, G, 0.5);
  F.poly([[10.5, -104.5], [34.5, -104.5], [36, -101], [36, -90.5], [34.5, -87.5], [10.5, -87.5], [9, -90.5], [9, -101]], S, { bev: 3, spec: 0.6 });
  F.box(13, -104, 2, 17, G, 0.6); F.box(30, -104, 2, 17, G, 0.8); F.ell(22.5, -96, 4, 4, G, { spec: 0.6 }); F.px(22, -96, C, 0.7); F.px(23, -96, C, 0.7); F.px(22, -97, C, 0.9); F.ln(16, -103, 29, -103, S, 0.95); F.ln(35, -100, 35, -91, S, 0.98);
  F.poly([[20.5, -104.5], [24.5, -104.5], [22.5, -112]], G, { bev: 1 });
  F.ell(22.5, -65.5, 4.4, 4.2, G, met); F.ln(20, -64, 26, -64, G, 0.15); F.ln(20, -67, 26, -67, G, 0.15); F.px(26, -66, G, 1);
  // kite shield: gold rim, steel field, ring and sword sigil
  const KS = [[-19, -71], [-6, -74.5], [6, -70], [7, -53], [2, -35], [-6, -22], [-13.5, -35], [-19, -53]], cx = -6, cy = -52;
  F.poly(KS, G, { bev: 2, spec: 0.5 }); F.poly(KS.map(p => [cx + (p[0] - cx) * 0.8, cy + (p[1] - cy) * 0.86]), S, { bev: 4, bevK: 0.7, spec: 0.5, g: (x, y) => (x + 19) * 0.006 });
  for (let a = 0; a < 6.3; a += 0.2) { F.px(-6 + cos(a) * 5.2, -55 + sin(a) * 5.2, G, 0.62 + 0.3 * cos(a)); F.px(-6 + cos(a) * 4.4, -55 + sin(a) * 4.4, C, 0.55); } F.box(-7, -64, 2, 30, G, 0.66); F.box(-6, -64, 1, 30, G, 0.9); F.box(-10, -46, 8, 1, G, 0.6);
  for (const [x, y] of [[-16, -68], [4, -67], [5, -54], [-17, -54], [-6, -26]]) F.px(x, y, G, 1);
  // near pauldron over the shield's shoulder
  F.ell(-6, -81.5, 8.2, 5.4, G, {}); F.ell(-5, -86.5, 9.8, 7.6, S, { spec: 0.6 }); for (let a = 0.3; a < 2.9; a += 0.08) F.px(-5 + cos(a) * 9.4, -86.5 + sin(a) * 7.1, G, 0.6 + 0.3 * cos(a)); F.px(-5, -88, G, 1); F.ln(-3, -93, 2, -91, S, 0.96);
  return F.done([null, TRAMP.silver, TRAMP.gold, TRAMP.ivory, TRAMP.hide, TRAMP.red, null, TRAMP.void], [[-1, 0], [0, -1]], '#ffb070', '#fff0c8');
}
/* cloth in the wind: columns streaming to the right, folds shaded per pixel and merged into runs */
function tCape(ax, ay, n, len, droop, lift, pal, rim, trim, ph, gust, boost, seed) {
  const t = time, np = pal.length - 1;
  for (let j = 0; j < n; j++) {
    const u = j / (n - 1), env = min(1, j / 8), a = 0.34 * j - 2.8 * t + ph, wob = (sin(a) * 3.4 * gust + sin(a * 0.43 + 1.7 + ph) * 2.6) * u * env;
    const top = ay + u * u * droop + wob - sin(u * PI) * 2.5 * gust, tr = hash(floor(j / 3), seed);
    let bot = ay + len - u ** 1.25 * lift * (0.7 + 0.3 * gust) + wob * 1.25 + sin(a + 2.2) * 3.2 * u * env - (tr < 0.34 ? (2 + tr * 16) * (0.3 + u) : 0) - ((j * 5 + seed) % 7 === 0 ? 2 : 0);
    if (j > n - 7) bot -= (j - (n - 7)) ** 2 * 0.6;
    const y0 = round(top), y1 = round(bot), hgt = y1 - y0, x = round(ax + j); if (hgt < 2) continue;
    let q0 = -1, ys = y0; const kf = 0.4 * (0.3 + 0.7 * env), b0 = 0.5 + 0.12 * (1 - u) + boost, w2 = 0.12 * j - 0.7 * t + ph * 1.3;
    for (let y = y0; y < y1; y++) { const s = (y - y0) / hgt; let q = (b0 + kf * cos(a + s * 2.3 + 1.2 * sin(w2 + s * 2.4)) - 0.2 * s) * np + (x & 1 ? 0.2 : -0.2); q = q < 0 ? 0 : q > np ? np : (q + 0.5) | 0;
      if (q !== q0) { if (q0 >= 0) R(x, ys, 1, y - ys, pal[q0]); q0 = q; ys = y; } }
    R(x, ys, 1, y1 - ys, pal[q0]); R(x, y0, 1, 1, rim); if (hgt > 5) R(x, y1 - 2, 1, 1, trim); R(x, y1 - 1, 1, 1, pal[0]);
  }
}
/* ---------- the pixel scene ---------- */
const TSPR = { skull: ['..bccc...', '.bcdddc..', 'bcdddddc.', 'bcadcadc.', 'bcadcadc.', '.bcdadc..', '.bcccccb.', '..babab..', '...bbb...'],
  helm: ['...cc....', '..cddc...', '.bcdddc..', '.bccdddc.', '.baaaadc.', '.bccdcdc.', '.bccdcc..', '..bbbb...'],
  shield: ['..bbbbb..', '.bcccccb.', 'bccdddccb', 'bcdcecdcb', 'bcdeeedcb', 'bcdcecdcb', 'bccdddccb', '.bcccccb.', '..bbbbb..'] };
function buildTitle() {
  const { EX, EY, ER, KX, PX, M } = TT, SW = W + M * 2; TT.PY = round(tMound(PX));
  TT.sky = paint(SW, H, (x0, y) => { const x = x0 - M, d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return 0; const hz = clamp((y - 50) / 160, 0, 1);
    return clamp(0.045 + 0.3 * hz * hz + (fbm(x * 0.012 + 2, y * 0.05) - 0.5) * 0.16 * (0.3 + hz) + (hash(x, y) > 0.9985 && y < 120 && d > 90 ? 0.3 : 0) + exp(-(d - ER) / 4) * 0.9 + exp(-(d - ER) / 22) * 0.5 * (0.7 + 0.3 * sin(a * 9 + sin(a * 3) * 2)) + exp(-(d - ER) / 80) * 0.3, 0, 1); }, RED);
  const cloud = (seed, h, dens, lo, hi, sc) => paint(512, h, (x, y) => { const nz = xx => fbm(xx * sc + seed, y * sc * 2.8 + seed) * 0.8 + fbm(xx * sc * 3.1, y * sc * 7 + seed) * 0.2, u = x / 512, v = (nz(x) * (1 - u) + nz(x - 512) * u - dens) * (1 - (abs(y - h / 2) / (h / 2)) ** 2); if (v < 0.02) return -1; return clamp(lo + v * 4 * (hi - lo) + (y / h) * 0.1, lo, hi); }, RED);
  TT.cl = [cloud(3, 90, 0.5, 0.17, 0.36, 0.014), cloud(11, 120, 0.52, 0.07, 0.3, 0.011), cloud(23, 84, 0.44, 0.02, 0.15, 0.009)];
  // skylines: hazy far city, darker near city with a twin-towered cathedral
  const sky = (seed, n, hmin, hmax, base) => { const h = new Float32Array(SW).fill(H); for (let k = 0; k < n; k++) { const cx = hash(k, seed) * SW, tw = 4 + hash(k, seed + 1) * 11, th = hmin + hash(k, seed + 2) * (hmax - hmin), roof = 8 + hash(k, seed + 3) * 26; for (let x = floor(cx - tw); x <= cx + tw; x++) if (x >= 0 && x < SW) { const q = abs(x - cx) / tw; h[x] = min(h[x], base - th - (1 - q) * roof * (q < 0.22 ? 2.2 : 1)); if (q > 0.8 && hash(k, seed + 4) < 0.5) h[x] = min(h[x], base - th - 6); } } for (let x = 0; x < SW; x++) h[x] = min(h[x], base - 12 + fbm(x * 0.03, seed) * 14); return h; };
  const f1 = sky(301, 30, 26, 84, 214), f2 = sky(401, 11, 20, 52, 228);
  for (const tx of [198, 236]) for (let x = tx - 10; x <= tx + 10; x++) { const q = abs(x - tx); f2[x + M] = min(f2[x + M], q < 8 ? 132 - (8 - q) * 4.6 : q > 8 ? 122 : 132); }
  for (let x = 176; x <= 258; x++) f2[x + M] = min(f2[x + M], x > 208 && x < 226 ? 142 + abs(x - 217) * 1.3 : x < 188 || x > 246 ? 176 - (x % 4 === 0 ? 6 : 0) : 156);
  TT.cityF = paint(SW, H, (x, y) => y >= f1[x] ? clamp(0.24 + (y - 110) / 300 + (y - f1[x] < 2 ? 0.12 : 0) + (hash(x, y) - 0.5) * 0.04, 0.2, 0.46) : -1, RED);
  TT.cityN = paint(SW, H, (x, y) => { if (y < f2[x]) return -1; const e = y - f2[x], rimR = x + 1 < SW && f2[x + 1] > y + 1; return clamp(0.07 + (y - 120) / 620 + (e < 1.5 ? 0.14 : 0) + (rimR ? 0.2 : 0) + ((x % 6 === 0) ? -0.025 : 0) + (hash(x, y) - 0.5) * 0.03, 0.04, 0.34); }, RED);
  for (let k = 0; k < 90; k++) { const x = floor(hash(k, 311) * SW), near = hash(k, 314) < 0.4, top = near ? f2[x] : f1[x]; if (top < 200) TT.wins.push([x - M, top + 7 + floor(hash(k, 312) * 24), hash(k, 313) * 6, near]); }
  for (const tx of [198, 236]) for (let i = 0; i < 3; i++) TT.wins.push([tx - 3 + i * 3, 140, i + tx, true], [tx - 3 + i * 3, 150, i + tx + 2, true]);
  // the mound of the fallen
  TT.hill = paint(SW, H, (x0, y) => { const x = x0 - M, e = y - tMound(x); if (e < 0) return -1; const lit = exp(-abs(x - EX) / 110); if (e < 1) return 0.34 + 0.4 * lit; if (e < 3) return 0.17 + 0.2 * lit; return clamp(0.1 + (fbm(x * 0.09, y * 0.12) - 0.5) * 0.17 - e * 0.0012 + 0.05 * lit, 0.02, 0.3); }, RED);
  { const c = TT.hill.getContext('2d'), F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x) + M, round(y), w, h); };
    const PALS = [['#0a0408', '#32141c', '#5e2a2c', '#96584a', '#d8a888'], ['#06050a', '#16121e', '#2a2436', '#48405a', '#8a7f9e']], DIM = [['#070308', '#1c0a12', '#32141c', '#4e2226', '#6c3a34'], ['#050409', '#0e0b14', '#1a1622', '#2a2436', '#3e3850']];
    const stamp = (map, x, y, pal, flip) => { for (let r = 0; r < map.length; r++) for (let q = 0; q < map[r].length; q++) { const ch = map[r][flip ? map[r].length - 1 - q : q]; if (ch !== '.') F(x + q, y + r, 1, 1, pal[ch.charCodeAt(0) - 97]); } };
    for (let k = 0; k < 110; k++) { const x = KX + (hash(k, 321) - 0.6) * 330, dp = hash(k, 322) ** 1.6 * 46, y = tMound(x) - 3 + dp; if (y > H || abs(x - KX) < 12 && dp < 6 || abs(x - PX) < 12 && dp < 6) continue; const ty = hash(k, 323), deep = dp > 9, bone = ty < 0.5;
      stamp(ty < 0.5 ? TSPR.skull : ty < 0.8 ? TSPR.helm : TSPR.shield, x, y, (deep ? DIM : PALS)[bone ? 0 : 1], hash(k, 324) < 0.5);
      if (k % 3 === 0) for (let i = 0; i < 5; i++) F(x + 10 + i * 2, y + 2 - (i % 2), 1, 5 - (i > 3), deep ? '#32141c' : '#7a4038'); if (k % 4 === 1) line(c, x + M + 9, y + 6, x + M + 22, y + 3 + (k % 3), deep ? '#1a1622' : '#3e3850', 2); }
    for (let k = 0; k < 16; k++) { const x = KX + (hash(k, 331) - 0.58) * 300, y = tMound(x), lean = (hash(k, 332) - 0.4) * 14, len = 14 + hash(k, 333) * 30; if (abs(x - KX) < 30 || abs(x - PX) < 30) continue; line(c, x + M, y + 3, x + M + lean, y - len, '#07030a', 2); line(c, x + M, y + 3, x + M + lean, y - len, '#8e1e24', 1);
      if (k % 2) { line(c, x + M + lean * 0.8 - 4, y - len * 0.8, x + M + lean * 0.8 + 5, y - len * 0.8 - 1, '#07030a', 2); F(x + lean * 0.8 - 4, y - len * 0.8 - 1, 9, 1, '#a04030'); } else { F(x + lean - 1, y - len - 5, 3, 6, '#16121e'); F(x + lean - 1, y - len - 5, 1, 6, '#d2302a'); } }
    c.fillStyle = 'rgba(3,1,6,0.55)'; for (let x = KX - 12; x < KX + 66; x++) c.fillRect(x + M, round(tMound(x)) + 1, 1, round(2 + 6 * (1 - (x - KX + 12) / 78)));
    for (let x = PX + 12; x > PX - 60; x--) c.fillRect(x + M, round(tMound(x)) + 1, 1, round(2 + 6 * (1 - (PX + 12 - x) / 72))); }
  // foreground silhouettes
  TT.fg = mk(SW, H); { const c = TT.fg.getContext('2d'), K = '#030104', E = '#3a0a16', F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(round(x) + M, round(y), w, h); };
    for (let x = -M; x < W + M; x++) { const hh = 3 + floor(fbm(x * 0.07, 3) * 11) + (hash(x, 9) < 0.07 ? 6 : 0) + (x > 400 ? (x - 400) * 0.16 : 0) + (x > 188 && x < 240 ? 8 - abs(x - 214) * 0.3 : 0); F(x, H - hh, 1, hh + 1, K); F(x, H - hh, 1, 1, E); }
    const pole = (x, y0, lean, len, kind) => { line(c, x + M, y0, x + M + lean, y0 - len, K, 2); line(c, x + M - 1, y0, x + M + lean - 1, y0 - len, E, 1); const tx = x + lean, ty = y0 - len; if (kind === 1) { F(tx - 5, ty + 8, 12, 2, K); F(tx - 5, ty + 8, 12, 1, E); } else if (kind === 2) { F(tx - 3, ty - 6, 7, 7, K); F(tx - 2, ty - 7, 5, 1, K); F(tx - 2, ty - 4, 2, 2, '#5a0c14'); F(tx + 1, ty - 4, 2, 2, '#5a0c14'); F(tx - 3, ty - 6, 1, 6, E); } else { F(tx - 1, ty - 6, 3, 7, K); F(tx - 1, ty - 6, 1, 6, E); } };
    pole(200, 270, -5, 34, 1); pole(214, 270, 4, 26, 0); pole(228, 270, -2, 18, 1); pole(452, 270, -4, 50, 2); pole(468, 270, 5, 38, 0); pole(438, 270, 3, 24, 1); pole(6, 270, 3, 22, 0); }
  TT.war = tWarrior(); TT.pal = tPaladin();
  for (let i = 0; i < 9; i++) TT.crows.push({ a: hash(i, 341) * 6.28, r: 50 + hash(i, 342) * 90, s: (0.1 + hash(i, 343) * 0.14) * (i % 2 ? 1 : -1), y: 30 + hash(i, 344) * 80, p: hash(i, 345) * 6, big: i < 3 });
  for (let i = 0; i < 80; i++) TT.ash.push({ x: hash(i, 351) * (W + 40), y: hash(i, 352) * H, v: 5 + hash(i, 353) * 20, w: 8 + hash(i, 354) * 34, p: hash(i, 355) * 6, z: i % 3 });
  for (let i = 0; i < 46; i++) TT.emb.push({ x: 200 + hash(i, 361) * 280, s: 10 + hash(i, 362) * 22, p: hash(i, 363), w: 6 + hash(i, 364) * 26 });
  for (let i = 0; i < 70; i++) TT.rain.push({ x: hash(i, 371) * (W + 90), y: hash(i, 372) * (H + 20), v: 230 + hash(i, 373) * 150, l: 4 + floor(hash(i, 374) * 6), z: i % 3 === 0 });
}
function drawTitle() {
  if (!TT.sky) buildTitle();
  const { M, ER, PY, KY } = TT, t = time, dt = clamp(t - TT.last, 0, 0.1), sway = sin(t * 0.2) * 4 + sin(t * 0.07) * 1.5, fl = 0.5 + 0.3 * sin(t * 0.9) + 0.12 * sin(t * 5.3), EX = TT.EX - sway * 0.3, EY = TT.EY, sx = -round(sway), KX = TT.KX + sx, PX = TT.PX + sx, gust = 0.62 + 0.38 * sin(t * 0.5) * sin(t * 0.17 + 1);
  TT.last = t;
  // lightning over the city: a new bolt now and then, a double strobe that decays
  TT.boltT -= dt; if (TT.boltT <= 0) { TT.boltT = 4 + random() * 6; let x = 20 + random() * 220, y = 0; const pts = [[x, y]]; while (y < 150) { y += 6 + random() * 12; x += (random() - 0.5) * 26; pts.push([x, y]); if (random() < 0.25) pts.push([x + (random() - 0.5) * 40, y + 14], [x, y]); } TT.bolt = { pts, life: 0.55 }; try { sfx.thunder(); } catch (e) { } }
  let strobe = 0; if (TT.bolt && TT.bolt.life > 0) { TT.bolt.life -= dt; const u = max(0, TT.bolt.life) / 0.55; strobe = u * u * (0.55 + 0.45 * cos(u * 19)); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(TT.sky, round(-M - sway * 0.3), 0);
  // slow turning rays behind everything
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + t * 0.04 + sin(i * 2.3) * 0.2, wd = 0.025 + 0.035 * hash(i, 5), len = 130 + 110 * hash(i, 6) + 24 * sin(t * 0.6 + i); g.fillStyle = `rgba(255,70,30,${0.03 + 0.03 * fl})`; g.beginPath(); g.moveTo(EX + cos(a - wd) * ER, EY + sin(a - wd) * ER); g.lineTo(EX + cos(a + wd) * ER, EY + sin(a + wd) * ER); g.lineTo(EX + cos(a + wd * 2.4) * len, EY + sin(a + wd * 2.4) * len); g.lineTo(EX + cos(a - wd * 2.4) * len, EY + sin(a - wd * 2.4) * len); g.fill(); }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.6; tile(TT.cl[0], -t * 2.5 - sway * 0.35, 22); g.globalAlpha = 1;
  if (strobe > 0.02) { g.fillStyle = `rgba(255,150,130,${0.3 * strobe})`; g.fillRect(0, 0, W, H); const P0 = TT.bolt.pts; if (TT.bolt.life > 0.3) for (let i = 0; i + 1 < P0.length; i++) { line(g, P0[i][0] + 1, P0[i][1], P0[i + 1][0] + 1, P0[i + 1][1], '#ff6a5a', 2); line(g, P0[i][0], P0[i][1], P0[i + 1][0], P0[i + 1][1], '#fff0e8', 1); } glow(P0[0][0], 20, 130, 'rgba(255,130,120,0.9)', 0.5 * strobe); }
  glow(EX, EY, 170, 'rgba(255,50,20,0.7)', 0.22 + 0.1 * fl); glow(EX, EY, ER + 26, 'rgba(255,170,90,0.9)', 0.16 + 0.1 * fl);
  // corona flames licking around the black disc, prominences, the diamond flare
  for (let i = 0; i < 72; i++) { const a = i / 72 * PI * 2, l = 3 + 5 * (sin(t * 2.3 + i * 1.7) * 0.5 + 0.5) + 8 * max(0, sin(t * 0.7 + i * 0.37)) ** 3, ca = cos(a + sin(t + i) * 0.04), sa = sin(a + sin(t + i) * 0.04); line(g, EX + ca * (ER - 1), EY + sa * (ER - 1), EX + ca * (ER + l), EY + sa * (ER + l), i % 3 ? '#ffae5c' : '#ffe8b4', 2); line(g, EX + ca * (ER + l), EY + sa * (ER + l), EX + ca * (ER + l * 1.7), EY + sa * (ER + l * 1.7), '#f0602c', 1); }
  g.fillStyle = '#040206'; g.beginPath(); g.arc(EX, EY, ER - 1, 0, PI * 2); g.fill();
  { const a = -2.4 + sin(t * 0.17) * 0.3, fx = EX + cos(a) * (ER - 1), fy = EY + sin(a) * (ER - 1), pu = 0.7 + 0.3 * sin(t * 5); glow(fx, fy, 15, 'rgba(255,245,210,0.95)', pu); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,220,180,${0.5 * pu})`; g.fillRect(round(fx - 30), round(fy), 60, 1); g.fillRect(round(fx), round(fy - 20), 1, 40); g.globalCompositeOperation = 'source-over'; }
  g.globalAlpha = 0.8; tile(TT.cl[1], -t * 6 - sway * 0.45, -8); g.globalAlpha = 1;
  // crows wheeling round the ring
  for (const c of TT.crows) { const a = c.a + t * c.s, x = EX + cos(a) * c.r * 1.6 - 30, y = c.y + sin(a * 1.3) * 16, fp = sin(t * 10 + c.p), K = '#040206', b = c.big ? 1 : 0; R(x - 1, y, 3 + b, 2, K); R(x + (sin(a) * c.s > 0 ? -2 : 3 + b), y, 1, 1, K); R(x - 4 - b, y - (fp > 0 ? 2 : -1), 3 + b, 1, K); R(x + 2 + b, y - (fp > 0 ? 2 : -1), 3 + b, 1, K); if (fp > 0.6) { R(x - 6 - b, y - 3, 2, 1, K); R(x + 5 + b * 2, y - 3, 2, 1, K); } }
  // far city in haze, near city and cathedral with lit windows
  { const c0 = round(-M - sway * 0.5), c1 = round(-M - sway * 0.75); g.drawImage(TT.cityF, c0, 0); if (fog) { g.globalAlpha = 0.55; tile(fog, -t * 4 + sway, 150); g.globalAlpha = 1; } g.drawImage(TT.cityN, c1, 0);
    if (strobe > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * strobe; g.drawImage(TT.cityF, c0, 0); g.drawImage(TT.cityN, c1, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const w of TT.wins) if (sin(t * 1.1 + w[2] * 7) > -0.75) R((w[3] ? c1 : c0) + M + w[0], w[1], 1, w[3] ? 3 : 2, sin(t * 8 + w[2]) > 0.2 ? '#ffae5c' : '#f0602c');
    const rx = c1 + M + 217, pu = 0.6 + 0.4 * sin(t * 1.4); for (let a = 0; a < 8; a++) R(rx + round(cos(a * PI / 4) * 3), 164 + round(sin(a * PI / 4) * 3), 1, 1, '#ffae5c'); R(rx - 1, 163, 3, 3, '#ffe8b4'); glow(rx, 164, 24, 'rgba(255,90,40,0.9)', 0.3 * pu); }
  g.globalAlpha = 0.95; tile(TT.cl[2], -t * 12 - sway * 0.6, -30); g.globalAlpha = 1;
  if (fog) { g.globalAlpha = 0.5; tile(fog, -t * 7 + sway * 2, 172); g.globalAlpha = 1; }
  g.drawImage(TT.hill, -M + sx, 0);
  const CR = ['#17030a', '#30060f', '#520a16', '#7c101c', '#aa1a26', '#d83434'], CI = ['#2a1e24', '#4c3a3c', '#746052', '#9c8870', '#c2b294', '#e6dabc'], bo = strobe * 0.25;
  // banners on the slope, in the same wind as the capes
  for (const [bx0, lean, hh, ph, n] of [[66, 5, 50, 0, 26], [92, 3, 36, 2, 20], [-142, -4, 40, 4, 22]]) { const bx = KX + bx0, by = tMound(TT.KX + bx0); line(g, bx, by + 2, bx + lean, by - hh, '#07030a', 2); R(bx + lean - 1, by - hh - 3, 3, 3, '#a87a26'); tCape(bx + lean + 1, by - hh + 1, n, 17, 4, 3, CR, '#e85040', '#72101c', ph, gust, bo, 7 + bx0); }
  // the paladin: cape, halo, body, glints
  { const X = PX, Y = PY, S = TT.pal; tCape(X + 3, Y - 90, 44, 70, 20, 30, CI, '#fff4d0', '#c8963c', 1.3, gust, bo, 3);
    const hx = X - 1, hy = Y - 99, pu = 0.6 + 0.4 * sin(t * 2.6); glow(hx, hy, 26, 'rgba(255,220,140,0.9)', 0.22 + 0.1 * pu); for (let i = 0; i < 40; i++) { const a2 = i / 40 * PI * 2 + t * 0.5; R(hx + round(cos(a2) * 13), hy + round(sin(a2) * 13), 1, 1, i % 5 === 0 ? '#fff6d8' : i % 2 ? '#ffd060' : '#c8963c'); }
    g.drawImage(S.img, X + S.dx, Y + S.dy); if (strobe > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, strobe * 1.3); g.drawImage(S.mask, X + S.dx, Y + S.dy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    R(X - 10, Y - 99, 5, 1, '#ffe08a'); R(X - 8, Y - 101, 1, 5, '#ffd060'); glow(X - 8, Y - 98, 9, 'rgba(255,215,110,0.9)', 0.45 + 0.1 * pu); glow(X - 22, Y - 96, 22, 'rgba(255,215,130,0.9)', 0.22 + 0.12 * sin(t * 3.1));
    for (let i = 0; i < 7; i++) { const u = (t * 0.3 + i / 7) % 1; g.globalAlpha = sin(u * PI) * 0.9; R(X - 22 + sin(t * 1.7 + i * 2.1) * 9, Y - 80 - u * 44, 1, 1, '#fff4c8'); } g.globalAlpha = 1; }
  // the warrior: cape, body, plume, runes along the blade, the eye slit
  { const X = KX, Y = KY, S = TT.war; tCape(X + 4, Y - 96, 58, 82, 24, 46, CR, '#ff8a5a', '#4c0a16', 0, gust, bo, 5);
    g.drawImage(S.img, X + S.dx, Y + S.dy); if (strobe > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, strobe * 1.3); g.drawImage(S.mask, X + S.dx, Y + S.dy); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (let i = 0; i < 22; i++) { const u = i / 22, y = Y - 118 + sin(t * 6.5 - i * 0.42) * u * 3.2 * (0.6 + 0.4 * gust) + u * u * 10 - sin(u * PI) * 3, th = i < 3 ? 2 + i : max(1, 5 - (i / 5 | 0)); R(X + 2 + i, y, 1, th, i % 4 === 1 ? '#d83434' : '#aa1a26'); R(X + 2 + i, y, 1, 1, '#ff8a5a'); if (th > 2) R(X + 2 + i, y + th - 1, 1, 1, '#520a16'); }
    for (let i = 0; i < 7; i++) { const on = sin(t * 2.4 - i * 0.8); R(X - 26, Y - 62 + i * 8, 1, 3, on > 0.2 ? '#9ff8e6' : on > -0.5 ? '#3fd0c0' : '#1a6a6a'); if (i % 2) R(X - 27, Y - 61 + i * 8, 3, 1, on > 0.2 ? '#5fe8d0' : '#1a6a6a'); }
    glow(X - 26, Y - 36, 22, 'rgba(60,220,200,0.8)', 0.16 + 0.07 * sin(t * 2.4)); R(X - 12, Y - 106, 7, 1, '#9ff8e6'); R(X - 13, Y - 105, 8, 1, '#3fd0c0'); glow(X - 9, Y - 105, 9, 'rgba(90,230,210,0.9)', 0.4 + 0.1 * sin(t * 3));
    R(X - 29, Y, 8, 2, '#17030a'); R(X - 28, Y - 1, 6, 1, '#72101c'); for (let i = 0; i < 3; i++) { const dl = (t * (7 + i * 3) + i * 23) % 60; R(X - 28 + i * 2, Y - 66 + dl, 1, 3, '#c4282c'); } }
  // embers from the mound, ground mist, ash at three depths, blood rain
  for (const e of TT.emb) { const u = (t * e.s / 150 + e.p) % 1, x = e.x + sx + u * e.w * 3 + sin(t * 2 + e.p * 40) * 4, y = tMound(e.x) - u * 150; if (u < 0.92) R(x, y, 1, e.s > 26 && u < 0.4 ? 2 : 1, u < 0.3 ? '#ffe8b4' : u < 0.6 ? '#ffae5c' : '#d2302a'); }
  if (fog) { g.globalAlpha = 0.5; tile(fog, -t * 10 + sway * 2.5, 200); g.globalAlpha = 0.4; tile(fog, -t * 16 + 200 + sway * 3, 222); g.globalAlpha = 1; }
  for (const a of TT.ash) { const x = ((a.x + t * a.w * (1 + a.z * 0.5) + sin(t * 0.9 + a.p) * 8) % (W + 40)) - 20, y = (a.y + t * a.v * (1 + a.z * 0.6)) % H; R(x, y, a.z === 2 ? 2 : 1, a.z === 2 ? 2 : 1, a.z ? (a.z === 2 ? '#8a7a80' : '#6a5a62') : '#3e3038'); }
  for (const r of TT.rain) { const y = (r.y + t * r.v) % (H + 20) - 10, x = ((r.x + t * r.v * 0.22) % (W + 90)) - 45; g.fillStyle = r.z ? 'rgba(230,60,60,0.55)' : 'rgba(190,36,48,0.38)'; g.fillRect(round(x), round(y), 1, r.l); if (r.z) g.fillRect(round(x) - 1, round(y) - r.l, 1, r.l); }
  g.drawImage(TT.fg, round(-M + sx * 1.6), 0);
  // a chain and gibbet in the top right corner
  { const cx1 = 462, len = 40, sw = sin(t * 0.9) * 5 * gust; let px = cx1, py = 0; for (let y = 0; y < len; y += 3) { px = cx1 + sw * (y / len) ** 1.4; py = y; R(px, y, 1, 2, (y / 3 | 0) % 2 ? '#260914' : '#040206'); } R(px - 5, py + 2, 11, 2, '#040206'); for (let i = -5; i <= 5; i += 2) R(px + i, py + 4, 1, 16, '#040206'); R(px - 5, py + 20, 11, 2, '#040206'); R(px - 2, py + 9, 4, 4, '#260914'); R(px - 1, py + 13, 2, 6, '#260914'); R(px - 5, py + 2, 1, 20, '#3a0a16'); }
  g.globalAlpha = 0.72; g.drawImage(vig, 0, 0); g.globalAlpha = 1;
  if (strobe > 0.02) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(120,90,110,${0.16 * strobe})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  TT.strobe = strobe;
}

/* ---------- the sharp layer: logo, subtitle, menu and controls at the screen's own resolution ---------- */
const TG = { A: { w: 12.2, s: [[[5.6, 16.9], [7.2, 15.4], [7.2, 1.5], [8.4, 0.2], [9.4, 1.2]], [[6.9, 15.6], [4.0, 11.5], [1.9, 6.8], [1.0, 3.2], [1.1, 1.6], [2.2, 0.3], [3.1, 1.2]], [[5.8, 16.8], [3.0, 17.5], [0.6, 16.6], [-0.9, 14.9], [-0.5, 13.6]], [[1.6, 6.4], [7.2, 7.4]]] },
  s: { w: 7.4, s: [[[5.7, 8.3], [4.5, 9.9], [2.4, 9.7], [1.3, 8.5], [1.5, 6.8], [4.7, 3.9], [5.1, 2.2], [4.1, 0.5], [1.9, 0.3], [0.5, 1.9]]] },
  k: { w: 7.8, s: [[[0.2, 16.6], [1.5, 15.3], [1.5, 1.5], [2.6, 0.3], [3.4, 1.1]], [[1.5, 6.2], [3.6, 9.2], [4.9, 9.9], [5.7, 8.8], [3.2, 5.7], [5.2, 1.5], [6.3, 0.3], [7.1, 1.1]]] },
  f: { w: 6.2, s: [[[5.9, 15.3], [4.7, 17.1], [3.0, 17.2], [1.7, 15.8], [1.7, 1.5], [2.8, 0.3], [3.6, 1.1]], [[-0.5, 9.3], [4.6, 10.1]]] },
  a: { w: 8.5, s: [[[1.0, 8.6], [2.6, 10.0], [5.7, 9.0], [5.7, 1.5], [6.8, 0.3], [7.6, 1.1]], [[5.7, 5.4], [2.9, 6.3], [1.5, 5.0], [1.5, 1.6], [2.6, 0.4], [5.7, 3.0]]] },
  l: { w: 4.6, s: [[[0.2, 16.6], [1.5, 15.3], [1.5, 1.5], [2.6, 0.3], [3.4, 1.1]], [[0.5, 9.7], [1.5, 8.7]]] } };
const TH = { cv: null, x: null, w: 0, h: 0, k: 0, logo: null, lk: 0, pad: 0, drips: [], szT: 0, U: 3.8, LX: 16, LY: 7, tw: new Map() };
const TM = { sel: 0, hover: -1, help: false, y: 0, MX: 34, MY: 131, IH: 25, MW: 148, items: [['EN SPELARE', 'ENTER'], ['TVÅ SPELARE', '2'], ['KONTROLLER', 'K']] };
const TFONT = "'Palatino Linotype','Book Antiqua',Palatino,Georgia,serif";
/* the word as broad-nib pen strokes, thresholded to hard pixels, bone above and blood below, bevelled and outlined */
function tLogoBuild(k) {
  const U = TH.U, S = U * k, pad = round(3 * k), nw = 2.5, na = 40 * PI / 180, nx = cos(na) * nw / 2, ny = sin(na) * nw / 2; let wu = 0; for (const ch of 'Askfall') wu += TG[ch].w + 0.7; wu -= 0.7;
  const cw = Math.ceil((wu + 2.2) * S) + pad * 2, chh = Math.ceil(18.4 * S) + pad * 2, m = mk(cw, chh), mx = m.getContext('2d'), X0 = pad + 1.8 * S, Y0 = pad + 17.9 * S; mx.fillStyle = '#fff'; TH.drips = []; let gx = 0;
  for (const ch of 'Askfall') { for (const st of TG[ch].s) { for (let i = 0; i + 1 < st.length; i++) { const p = st[i], q = st[i + 1]; mx.beginPath(); mx.moveTo(X0 + (gx + p[0] - nx) * S, Y0 - (p[1] - ny) * S); mx.lineTo(X0 + (gx + p[0] + nx) * S, Y0 - (p[1] + ny) * S); mx.lineTo(X0 + (gx + q[0] + nx) * S, Y0 - (q[1] + ny) * S); mx.lineTo(X0 + (gx + q[0] - nx) * S, Y0 - (q[1] - ny) * S); mx.fill(); }
      for (const p of st) if (p[1] < 0.6 && p[1] > 0.1) { const h1 = hash(gx + p[0], 5); TH.drips.push({ x: (1.8 + gx + p[0]) * U, y: 17.9 * U - 1, len: 5 + h1 * 16, T: 5 + hash(gx, p[0]) * 6, ph: hash(p[0], gx + 3), wd: 0.5 + h1 * 0.45 }); } }
    gx += TG[ch].w + 0.7; }
  TH.drips.push({ x: 1.2 * U, y: 4.6 * U, len: 9, T: 7.3, ph: 0.4, wd: 0.6 }, { x: (1.8 + 12.9 + 2.9) * U, y: 17.9 * U, len: 11, T: 6.1, ph: 0.8, wd: 0.7 }, { x: (1.8 + 12.9 + 8.1 + 8.5 - 0.4) * U, y: 9.4 * U, len: 7, T: 8.2, ph: 0.1, wd: 0.5 });
  const im = mx.getImageData(0, 0, cw, chh), d = im.data, Mk = (x, y) => x >= 0 && y >= 0 && x < cw && y < chh && d[(y * cw + x) * 4 + 3] > 127;
  const fc = mk(cw, chh), fx = fc.getContext('2d'), fi = fx.createImageData(cw, chh), o = fi.data, LR = ['#fff6e6', '#f2e4ce', '#dcc8b0', '#c8a890', '#b86452', '#c01c22', '#a01219', '#7a0a10', '#56060b'].map(hex), b = max(1, round(k * 0.45)), cs = max(1, round(k / 2));
  for (let y = 0; y < chh; y++) for (let x = 0; x < cw; x++) { if (!Mk(x, y)) continue; const v = (y - pad) / (18.4 * S) + (fbm(x / k * 0.1, y / k * 0.1) - 0.5) * 0.26, q = clamp(floor(v * 9 + (BAYER[(floor(x / cs) & 3) + (floor(y / cs) & 3) * 4] / 16 - 0.5) * 0.9), 0, 8); let c = LR[q];
    if (!Mk(x - b, y - b) || !Mk(x, y - b)) c = q < 4 ? [255, 255, 255] : [255, 140, 112]; else if (!Mk(x + b, y + b) || !Mk(x + b, y)) c = [c[0] * 0.5, c[1] * 0.45, c[2] * 0.5]; else if (q < 4 && hash(floor(x / cs), floor(y / cs)) < 0.07) c = LR[q + 1];
    const i = (y * cw + x) * 4; o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2]; o[i + 3] = 255; }
  fx.putImageData(fi, 0, 0);
  for (let i = 3; i < d.length; i += 4) { d[i] = d[i] > 127 ? 255 : 0; d[i - 1] = 6; d[i - 2] = 2; d[i - 3] = 12; } mx.putImageData(im, 0, 0);
  const out = mk(cw, chh), ox = out.getContext('2d'), ro = max(1.5, k * 0.85); ox.globalAlpha = 0.6; ox.drawImage(m, round(k * 1.1), round(k * 1.5)); ox.globalAlpha = 1;
  for (let a = 0; a < 16; a++) ox.drawImage(m, round(cos(a * PI / 8) * ro), round(sin(a * PI / 8) * ro)); ox.drawImage(fc, 0, 0);
  TH.logo = out; TH.lk = k; TH.pad = pad;
}
function tTxt(x, s, X, Y, px, sp, col, al) { const f = `${px.toFixed(2)}px ${TFONT}`; x.font = f; x.textBaseline = 'alphabetic'; let key = f + s, ws = TH.tw.get(key); if (!ws) { ws = []; for (const ch of s) ws.push(x.measureText(ch).width); if (TH.tw.size > 600) TH.tw.clear(); TH.tw.set(key, ws); }
  let tot = -sp * px; for (const w of ws) tot += w + sp * px; let cx = al === 'c' ? X - tot / 2 : al === 'r' ? X - tot : X, i = 0; x.fillStyle = col; for (const ch of s) { x.fillText(ch, cx, Y); cx += ws[i++] + sp * px; } return tot; }
function tFrame(x, k, x0, y0, x1, y1, a) { const X0 = round(x0 * k), Y0 = round(y0 * k), X1 = round(x1 * k), Y1 = round(y1 * k), gr = x.createLinearGradient(0, Y0, 0, Y1), l1 = max(1, round(k * 0.5)), l2 = max(1, round(k * 0.25)), in2 = round(k * 1.6);
  gr.addColorStop(0, `rgba(14,5,10,${a})`); gr.addColorStop(1, `rgba(4,2,6,${a})`); x.fillStyle = gr; x.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  x.strokeStyle = '#5a0c16'; x.lineWidth = l1; x.strokeRect(X0 + l1 / 2, Y0 + l1 / 2, X1 - X0 - l1, Y1 - Y0 - l1); x.strokeStyle = '#8a6a2c'; x.lineWidth = l2; x.strokeRect(X0 + in2 + l2 / 2, Y0 + in2 + l2 / 2, X1 - X0 - in2 * 2 - l2, Y1 - Y0 - in2 * 2 - l2);
  for (const [cx, cy] of [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1], [(X0 + X1) / 2, Y0], [(X0 + X1) / 2, Y1]]) tGem(x, cx, cy, k * 2.2); }
function tGem(x, cx, cy, r) { x.fillStyle = '#0a0406'; x.beginPath(); x.moveTo(cx, cy - r * 1.25); x.lineTo(cx + r * 1.25, cy); x.lineTo(cx, cy + r * 1.25); x.lineTo(cx - r * 1.25, cy); x.fill(); x.fillStyle = '#c8963c'; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.fill(); x.fillStyle = '#b01420'; x.beginPath(); x.moveTo(cx, cy - r * 0.5); x.lineTo(cx + r * 0.5, cy); x.lineTo(cx, cy + r * 0.5); x.lineTo(cx - r * 0.5, cy); x.fill(); }
function tHi() {
  if (!TH.cv) { const c = TH.cv = document.createElement('canvas'); c.id = 'thi'; c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;image-rendering:auto;background:none'; cv.after(c); TH.x = c.getContext('2d'); }
  const cw0 = cv.clientWidth || W, ch0 = cv.clientHeight || H, dp = min(window.devicePixelRatio || 1, 2, 2560 / max(1, cw0)), w = max(W, round(cw0 * dp)), h = max(H, round(ch0 * dp)), x = TH.x, t = time;
  if (w !== TH.w || h !== TH.h) { TH.w = TH.cv.width = w; TH.h = TH.cv.height = h; TH.szT = t; }
  const k = TH.k = w / W; if (TH.cv.style.display) TH.cv.style.display = '';
  if (!TH.logo || (abs(TH.lk - k) > 0.001 && abs(t - TH.szT) > 0.25)) tLogoBuild(k);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h);
  const P = v => round(v * k), hb = (t * 0.9) % 1, beat = exp(-hb * 9) + 0.6 * exp(-abs(hb - 0.22) * 14), stro = TT.strobe || 0, { LX, LY, U } = TH, rs = k / TH.lk, lcx = (LX + 28 * U) * k, lcy = (LY + 10 * U) * k;
  // heartbeat glow, the logo, a glint that crosses it now and then
  { const gr = x.createRadialGradient(lcx, lcy, 0, lcx, lcy, 150 * k); gr.addColorStop(0, `rgba(190,16,26,${0.3 + 0.2 * beat + 0.2 * stro})`); gr.addColorStop(0.5, `rgba(120,8,18,${0.12 + 0.08 * beat})`); gr.addColorStop(1, 'rgba(60,0,8,0)'); x.fillStyle = gr; x.fillRect(0, 0, 300 * k, 150 * k); }
  const lw = TH.logo.width * rs, lh = TH.logo.height * rs, lx = P(LX) - TH.pad * rs, ly = P(LY) - TH.pad * rs; x.imageSmoothingEnabled = rs !== 1; x.drawImage(TH.logo, lx, ly, lw, lh);
  x.globalCompositeOperation = 'lighter'; if (beat > 0.03) { x.globalAlpha = min(0.3, beat * 0.2); x.drawImage(TH.logo, lx, ly, lw, lh); }
  { const u = (t % 7) / 1.4; if (u < 1) { const gxp = lx + (u * 1.3 - 0.15) * lw; x.save(); x.beginPath(); x.moveTo(gxp, ly); x.lineTo(gxp + 16 * k, ly); x.lineTo(gxp - 8 * k, ly + lh); x.lineTo(gxp - 24 * k, ly + lh); x.clip(); x.globalAlpha = 0.5 * sin(u * PI); x.drawImage(TH.logo, lx, ly, lw, lh); x.restore(); } }
  x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = true;
  // blood: each run grows, lets go of a drop and creeps back, as a pure function of time
  for (const d of TH.drips) { const p = (t / d.T + d.ph) % 1, gr = p < 0.6 ? ease(p / 0.6) : 1 - 0.55 * ease((p - 0.6) / 0.4), len = d.len * (0.35 + 0.65 * gr) * k, wd = max(1, round(d.wd * k)), X = round((LX + d.x) * k - wd / 2), Y = round((LY + d.y) * k), g2 = x.createLinearGradient(0, Y, 0, Y + len);
    g2.addColorStop(0, '#56060b'); g2.addColorStop(1, '#c8161e'); x.fillStyle = g2; x.fillRect(X, Y, wd, len); x.fillStyle = '#e0222a'; x.beginPath(); x.arc(X + wd / 2, Y + len, wd * 0.95, 0, PI * 2); x.fill(); x.fillStyle = '#ff9a8a'; x.fillRect(X, round(Y + len - wd * 0.4), max(1, wd >> 1), max(1, wd >> 1));
    if (p > 0.6) { const q = (p - 0.6) / 0.4, fy = Y + d.len * k + q * q * 150 * k; x.globalAlpha = 1 - q * q; x.fillStyle = '#d81c24'; x.fillRect(X, fy, wd, wd * 2.4); x.beginPath(); x.arc(X + wd / 2, fy + wd * 2.4, wd * 0.8, 0, PI * 2); x.fill(); x.globalAlpha = 1; } }
  // subtitle
  { const sy = P(LY + 18.4 * U + 21), cx = P(LX + 29 * U); x.shadowColor = '#000'; x.shadowBlur = 3 * k; x.shadowOffsetY = k * 0.5; const tw = tTxt(x, 'EN ED UNDER DEN RÖDA RINGEN', cx, sy, 5.4 * k, 0.34, '#e6b8ac', 'c'); x.shadowBlur = 0; x.shadowOffsetY = 0; x.shadowColor = 'transparent';
    for (const s of [-1, 1]) { const x0 = cx + s * (tw / 2 + 5 * k), gr = x.createLinearGradient(x0, 0, x0 + s * 26 * k, 0); gr.addColorStop(0, '#c8963c'); gr.addColorStop(1, 'rgba(200,150,60,0)'); x.fillStyle = gr; x.fillRect(min(x0, x0 + s * 26 * k), sy - 2 * k, 26 * k, max(1, round(k * 0.3))); tGem(x, x0, sy - 1.9 * k, k * 1.1); } }
  // menu
  const { MX, MY, IH, MW } = TM, dim = TM.help ? 0.35 : 1; TM.y += (TM.sel - TM.y) * 0.3; if (abs(TM.sel - TM.y) < 0.004) TM.y = TM.sel;
  x.globalAlpha = dim; tFrame(x, k, MX - 12, MY - 10, MX + MW + 10, MY + IH * 3 + 18, 0.74);
  { const y0 = (MY + TM.y * IH + 1) * k, hh = (IH - 2) * k, x0 = (MX - 7) * k, x1 = (MX + MW + 5) * k, pu = 0.5 + 0.5 * sin(t * 3.2), gr = x.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, `rgba(${150 + 30 * pu},16,26,0.95)`); gr.addColorStop(0.55, 'rgba(96,8,18,0.7)'); gr.addColorStop(1, 'rgba(60,4,12,0.15)'); x.fillStyle = gr; x.fillRect(x0, y0, x1 - x0, hh);
    const g3 = x.createLinearGradient(x0, 0, x1, 0); g3.addColorStop(0, '#f0cc6a'); g3.addColorStop(0.7, 'rgba(200,150,60,0.5)'); g3.addColorStop(1, 'rgba(200,150,60,0)'); x.fillStyle = g3; const lh2 = max(1, round(k * 0.35)); x.fillRect(x0, y0, x1 - x0, lh2); x.fillRect(x0, y0 + hh - lh2, x1 - x0, lh2);
    tGem(x, (MX + 1) * k, y0 + hh / 2, k * (2.6 + 0.4 * pu)); }
  for (let i = 0; i < 3; i++) { const on = TM.sel === i, hv = TM.hover === i, by = P(MY + i * IH + IH / 2 + 3.4), it = TM.items[i]; x.shadowColor = on ? 'rgba(255,60,40,0.9)' : '#000'; x.shadowBlur = (on ? 5 : 2.5) * k; x.shadowOffsetY = k * 0.5;
    tTxt(x, it[0], P(MX + 10), by, 9.6 * k, 0.16, on ? '#fff2d6' : hv ? '#f0dcc8' : '#b49a94', 'l'); x.shadowBlur = 0; x.shadowOffsetY = 0; x.shadowColor = 'transparent';
    const kw = tTxt(x, it[1], P(MX + MW - 2), by - k * 1.2, 4.6 * k, 0.14, on ? '#f0cc6a' : '#7a6266', 'r'); x.strokeStyle = on ? '#c8963c' : '#4a3438'; x.lineWidth = max(1, round(k * 0.3)); x.strokeRect(P(MX + MW - 2) - kw - 2.4 * k, by - 6.2 * k, kw + 4.8 * k, 7.2 * k);
    if (!on && i < 2) { x.fillStyle = 'rgba(138,106,44,0.25)'; x.fillRect(P(MX + 8), P(MY + (i + 1) * IH), P(MW - 12), max(1, round(k * 0.25))); } }
  tTxt(x, '↑ ↓  VÄLJ    ·    ENTER  BEKRÄFTA', P(MX + MW / 2 - 1), P(MY + IH * 3 + 10.5), 4.3 * k, 0.16, '#8a7074', 'c'); x.globalAlpha = 1;
  // controls panel
  if (TM.help) { x.fillStyle = 'rgba(2,1,4,0.45)'; x.fillRect(0, 0, w, h); const x0 = 100, x1 = 380, y0 = 54, y1 = 238; tFrame(x, k, x0, y0, x1, y1, 0.93);
    tTxt(x, 'KONTROLLER', P(240), P(y0 + 19), 11 * k, 0.3, '#f0cc6a', 'c'); tTxt(x, 'SPELARE 1', P(262), P(y0 + 35), 5 * k, 0.24, '#e0281e', 'c'); tTxt(x, 'SPELARE 2', P(334), P(y0 + 35), 5 * k, 0.24, '#e0281e', 'c');
    const rows = [['GÅ', 'A / D', '← / →'], ['HOPPA', 'W / MELLANSLAG', '↑'], ['HOPPA NER', 'S', '↓'], ['HUGG', 'J', ','], ['TUNGT HUGG', 'K', '.'], ['RULLA', 'L', '-'], ['RUNBULT', 'U', 'M'], ['RUNSTÖT (FULL RUNMÄTARE)', 'I', 'N'], ['HJÄLTEBLAD', 'TAB', 'BACKSTEG']];
    rows.forEach((r, i) => { const ry = y0 + 49 + i * 13.4; if (i % 2 === 0) { x.fillStyle = 'rgba(120,16,26,0.16)'; x.fillRect(P(x0 + 8), P(ry - 8.6), P(x1 - x0 - 16), P(13.4)); } tTxt(x, r[0], P(x0 + 14), P(ry), 5.4 * k, 0.12, '#d8c8b8', 'l'); tTxt(x, r[1], P(262), P(ry), 5.6 * k, 0.1, '#f0cc6a', 'c'); tTxt(x, r[2], P(334), P(ry), 5.6 * k, 0.1, '#f0cc6a', 'c'); });
    tTxt(x, 'ENTER ELLER ESC STÄNGER', P(240), P(y1 - 8), 4.3 * k, 0.2, '#8a7074', 'c'); }
}
function tHiShow() { if (TH.cv) TH.cv.style.display = state === 'title' && !$('start').classList.contains('hide') ? '' : 'none'; }

/* ---------- menu wiring: DOM buttons in #start are the click targets, the keyboard is read in the capture phase ---------- */
function tmSel(i) { if (TM.sel !== i) { TM.sel = i; try { sfx.ui(); } catch (e) { } } }
function tmHelp(v) { TM.help = v; $('start').classList.toggle('help', v); try { sfx.ui(); } catch (e) { } }
function tmPick(i) { if (state !== 'title') return; try { audio(); } catch (e) { } TM.sel = i; if (i === 2) return tmHelp(!TM.help); if (TM.help) tmHelp(false); twoP = i === 1; advance(); }
{ const st = document.createElement('style'); st.textContent = '#start.tm{top:0;left:0;right:0;bottom:0;animation:none;font-size:1.6rem;letter-spacing:0;line-height:1;pointer-events:none;text-shadow:none;z-index:3}' +
    '#start.tm button{position:absolute;margin:0;padding:0;border:0;background:none;color:transparent;font:inherit;cursor:pointer;pointer-events:auto;outline:none;overflow:hidden;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '#start.tm .tmx{position:absolute;left:0;top:0;width:100%;height:100%;display:none;pointer-events:auto;cursor:pointer}#start.tm.help .tmx{display:block}#start.tm.help button{pointer-events:none}' +
    '#sub.tm,#keys.tm{opacity:0;pointer-events:none;font-size:1rem;max-width:none}';
  document.head.appendChild(st);
  const S = $('start'), sub = $('sub'), keys = $('keys'); if (sub) sub.classList.add('tm'); if (keys) keys.classList.add('tm');
  if (S) { S.classList.add('tm'); S.innerHTML = ''; S.setAttribute('role', 'menu');
    TM.items.forEach((it, i) => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.textContent = it[0]; b.setAttribute('role', 'menuitem'); const s = b.style; s.left = (TM.MX - 8) / W * 100 + '%'; s.top = (TM.MY + i * TM.IH) / H * 100 + '%'; s.width = (TM.MW + 14) / W * 100 + '%'; s.height = TM.IH / H * 100 + '%';
      b.addEventListener('pointerenter', () => { TM.hover = i; if (state === 'title' && !TM.help) tmSel(i); }); b.addEventListener('pointerleave', () => { if (TM.hover === i) TM.hover = -1; });
      b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); tmPick(i); }); S.appendChild(b); });
    const cl = document.createElement('div'); cl.className = 'tmx'; cl.addEventListener('pointerdown', e => { e.preventDefault(); if (TM.help) tmHelp(false); }); S.appendChild(cl);
    if (typeof MutationObserver === 'function') new MutationObserver(tHiShow).observe(S, { attributes: true, attributeFilter: ['class'] }); }
  addEventListener('keydown', e => { if (state !== 'title' || (typeof charUI !== 'undefined' && charUI)) return; const c = e.code;
    if (TM.help) { if (['Escape', 'Enter', 'NumpadEnter', 'KeyK', 'Space', 'Backspace'].includes(c) && !e.repeat) tmHelp(false); e.stopImmediatePropagation(); if (c !== 'F5' && c !== 'F11' && c !== 'F12') e.preventDefault(); return; }
    if (c === 'ArrowUp' || c === 'KeyW') return tmSel((TM.sel + 2) % 3); if (c === 'ArrowDown' || c === 'KeyS') return tmSel((TM.sel + 1) % 3); if (e.repeat) return;
    if (c === 'KeyK') { TM.sel = 2; return tmHelp(true); } if (c === 'Digit2') { TM.sel = 1; return; } // game.js starts two players on Digit2 itself
    if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (TM.sel === 2) { e.stopImmediatePropagation(); e.preventDefault(); return tmHelp(true); }
      // game.js handles a plain Enter as "one player"; every other case is started here, after which its own advance() is a no-op in the select state
      if (TM.sel === 1 || c !== 'Enter') { try { audio(); } catch (er) { } twoP = TM.sel === 1; advance(); } } }, true);
  addEventListener('pointerdown', e => { if (state !== 'title' || e.target !== cv) return; if (TM.help) { e.stopPropagation(); return tmHelp(false); } if (TM.sel === 2) { e.stopPropagation(); return tmHelp(true); } twoP = TM.sel === 1; }, true); }
{ const baseRender = render; render = function () { if (state === 'title') { drawTitle(); try { tHi(); } catch (e) { } } else { if (TM.help) tmHelp(false); if (TH.cv && !TH.cv.style.display) TH.cv.style.display = 'none'; baseRender(); } }; }
