/* Askfall: the hero select. A ruined crypt chapel seen straight on: the far wall with its ring window, a mid layer of
   columns, vault arches, banners and chains, the two daises, and a foreground of silhouettes. Every layer is painted once
   (base stone plus "lit" copies in fire, blood and gold ramps that are faded in where light falls) and drifts in parallax.
   The heroes are the game's own drawHero/updHero, run in a sandbox so nothing leaks into the real game. Text is DOM. */
const STONE = ['#030206', '#07050c', '#0c0912', '#120e1a', '#1a1422', '#231a2c', '#2e2236', '#3a2c42', '#48384e', '#5a485e', '#70606e', '#8c7c86', '#b0a2a6'];
const SELR = {
  fire: ['#070304', '#120606', '#1e0a08', '#2e100a', '#44180c', '#5e2410', '#7c3414', '#9c4818', '#bc6220', '#d8822c', '#eca544', '#f8c868', '#ffe9a8'],
  blood: ['#060204', '#0e0306', '#18050a', '#26070e', '#380a12', '#4e0e16', '#68121a', '#861820', '#a62028', '#c42e30', '#dc4a3c', '#f07250', '#ffa878'],
  gold: ['#060508', '#0e0c0e', '#181416', '#241e1e', '#342a26', '#483a2e', '#5e4e38', '#786644', '#948052', '#b29c64', '#d0ba7c', '#e8d69a', '#fff4c8'] };
const SEL = { bg: null, pick: [0, 1], ready: [false, false], dh: [], just: false, t0: 0, px: null, NX: [186, 294], M: 20, M2: 36, FOOT: 190,
  lit: [0, 0], pul: [0, 0], was: [0, 0], cam: 0, out: -1, shk: 0, last: 0, hp: [], ha: [], hfx: [], L: null, steps: null, items: [], els: {}, css: null, sty: {}, PX: [5, 365] };
const CLS = [
  { name: 'KRIGAREN', kind: 'TVÅHANDSSVÄRD · VREDE', text: 'En ärrad svärdsman med en klinga större än han själv. Tunga hugg, lång räckvidd och en vrede som sätter stålet i brand.', oath: '”Askan minns. Det gör jag också.”', st: [9, 6, 7, 3], col: '255,60,40', ink: '#ee4030', soft: '#e8907c', hi: '#ff7a3a', lo: '#7a1418', field: '#2a060a' },
  { name: 'PALADINEN', kind: 'HAMMARE OCH SKÖLD · LJUS', text: 'En edsvuren riddare av ljuset. Krossar med stridshammaren, stöter med skölden och helar sin vapenbroder med helig eld.', oath: '”Ljuset dömer. Jag bär domen.”', st: [6, 4, 8, 8], col: '255,205,110', ink: '#f6d680', soft: '#ecd9a4', hi: '#ffe08a', lo: '#7a5a1c', field: '#0e1430' }];
const SELATTR = ['STYRKA', 'SMIDIGHET', 'LIVSKRAFT', 'ENERGI'];
const SELBMP = {
  sword: ['....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '..#####..', '....#....', '....#....', '...###...'],
  hammer: ['.#######.', '.#######.', '.#######.', '.#######.', '....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '...###...'],
  t: [[['...#...', '...#...', '..###..', '.#####.', '.#####.', '.#####.', '..###..'], ['...####', '....###', '...#.##', '..#...#', '.#.....', '#......', '.......'], ['...#...', '..##...', '..###..', '.##.##.', '.#...#.', '.##.##.', '..###..']],
    [['.#####.', '.#####.', '.#####.', '...#...', '...#...', '...#...', '...#...'], ['#######', '#######', '#######', '#######', '.#####.', '..###..', '...#...'], ['...#...', '.#...#.', '..###..', '#.###.#', '..###..', '.#...#.', '...#...']]] };

/* ---------- building the chapel (once, in steps so the title screen never hitches) ---------- */
function selSteps() {
  const M = SEL.M, LW = W + M * 2, HX = SEL.NX, L = SEL.L = { cand: [] }, A = {}, ops = { far: [], mid: [], stage: [] };
  const B4 = (x, y) => BAYER[(x & 3) + (y & 3) * 4] / 16;
  const arch = (dx, y, hw, sp) => y >= sp ? abs(dx) < hw : hypot(abs(dx) + hw, y - sp) < 2 * hw;
  const wall = (x, y, bw, bh, base) => { const row = floor(y / bh), X = x + 520 + (row & 1) * (bw >> 1), bx = X % bw, by = y % bh; if (by === 0 || bx === 0) return base * 0.42; return base + hash(floor(X / bw), row + bw) * 0.06 + (by === 1 ? 0.03 : 0) + (bx === 1 ? 0.012 : 0) - (by === bh - 1 ? 0.02 : 0); };
  const glassId = (x, y) => { const dx = x - 240; if (hypot(dx, y - 61) < 11.5) return 2; if (y < 147) for (const s of [-1, 1]) if (arch(dx - s * 13.5, y, 10.5, 97)) return s < 0 ? 0 : 1; return -1; };
  const GR = ['#2c040a', '#4a0810', '#6a0c14', '#8c141a', '#b02420', '#cc3c26'], GG = ['#3a2408', '#5a3c0c', '#7e5a14', '#a27a20', '#c49c34', '#e0be58'];
  const glassCol = (id, x, y) => { const dx = x - 240;
    if (id === 2) { const r = hypot(dx, y - 61), a = Math.atan2(y - 61, dx); if (r < 5) return '#05030a'; if (r < 6.3) return '#fff0b0'; if (r < 7.7) return '#ff9a3a'; if (r > 10.4) return '#0a060c'; return abs(((a / PI * 4) % 1 + 1) % 1 - 0.5) > 0.4 ? '#0a060c' : r < 9.4 ? '#c02c20' : '#74101a'; }
    if (glassId(x - 1, y) !== id || glassId(x + 1, y) !== id || glassId(x, y - 1) !== id || glassId(x, y + 1) !== id) return '#0a060c';
    const lx = x - (id ? 253.5 : 226.5), al = abs(lx);
    if (!id) { if ((al < 1 && y >= 108 && y <= 139) || (al < 5 && (y === 111 || y === 112)) || (al < 2 && y >= 104 && y <= 107)) return y > 134 ? '#c8ccd8' : '#f4eee0'; }
    else if ((al < 5 && y >= 105 && y <= 111) || (al < 1 && y > 111 && y <= 139) || (al < 2 && y >= 138 && y <= 139)) return '#fff4c8';
    if ((x + y) % 7 === 0 || (x - y + 700) % 7 === 0) return '#0a060c';
    return (id ? GG : GR)[clamp(floor(hash(floor((x + y) / 7) + id * 31, floor((x - y + 700) / 7)) * 2.6 + (1 - abs(y - 114) / 46) * 3.4), 0, 5)]; };
  const far = (x, y) => {
    if (y >= 192) return 0.03;
    const dx = x - 240, adx = abs(dx);
    if (y < 154 && arch(dx, y, 31, 80)) {
      if (y >= 150) return y === 150 ? 0.46 : 0.28;
      if (!arch(dx, y, 27, 80)) return arch(dx, y, 29, 80) ? 0.22 : 0.36;
      if (glassId(x, y) >= 0) return 9;
      return 0.2 + (hash(x, y) - 0.5) * 0.05; }
    if (adx <= 21 && y >= 157 && y < 161) return y === 157 ? 0.5 : 0.34;
    if (adx <= 18 && y >= 161) return adx < 15 && y > 164 && y < 186 ? 0.14 + (hash(x, y) - 0.5) * 0.03 : 0.24;
    for (const hx of HX) { const nx = x - hx; if (y < 184 && arch(nx, y, 29, 100)) { const inward = nx * (240 - hx) < 0;
      if (!arch(nx, y, 26, 100)) return 0.25 + (inward ? 0.08 : -0.06) + (y < 100 ? 0.03 : 0) + (hash(x >> 1, y >> 2) - 0.5) * 0.04;
      let v = 0.03 + wall(x, y, 16, 8, 0.07) * 0.55 + clamp((y - 130) / 60, 0, 1) * 0.05; v *= 0.45 + 0.55 * clamp((26 - abs(nx)) / 8, 0, 1); if (y < 100) v *= 0.7;
      const k = hypot(abs(nx) + 20, y - 106); if (y < 106 ? abs(k - 40) < 0.6 : abs(abs(nx) - 20) < 0.6 && y < 176) v += 0.05;
      return v; } }
    if (y >= 180) return y === 180 ? 0.34 : 0.21 - (y - 180) * 0.01 + (hash(x >> 2, 3) > 0.8 ? -0.03 : 0);
    let v = wall(x, y, 26, 10, 0.16) + (fbm(x * 0.045 + 3, y * 0.06) - 0.5) * 0.11;
    v -= max(0, fbm(x * 0.09 + 7, y * 0.013) - 0.5) * 0.4;
    if (hash(floor((x + 520 + (floor(y / 10) & 1) * 13) / 26), floor(y / 10) + 99) > 0.93) v *= 0.45;
    v *= 0.42 + 0.78 * (y / 186);
    v += exp(-max(0, adx - 31) / 24) * 0.08 * (y > 30 && y < 165 ? 1 : 0.4);
    return clamp(v, 0.02, 1); };
  const AX = [4, 240, 476], AR = 148.2, AY = 156.2, COL = [122, 358];
  const mid = (x, y) => {
    for (const cx of COL) { const dx = x - cx, a = abs(dx), lt = cx < 240 ? 1 : -1;
      if (y >= 46 && y < 50 && a <= 12) return y === 46 ? 0.36 : 0.22;
      if (y >= 50 && y < 60) { const hw = 7 + (59 - y) * 0.55; if (a <= hw) return 0.2 + 0.14 * max(0, 1 - (dx / hw - lt * 0.5) ** 2) + ((x + y * 2) % 5 === 0 ? -0.07 : 0) + (y === 50 ? 0.08 : 0); }
      if (y >= 60 && y < 172 && a <= 7) { const n = dx / 7.5; let v = 0.07 + 0.25 * max(0, 1 - (n - lt * 0.5) ** 2 * 1.1); const j = (y - 60) % 26; if (j === 0) v *= 0.45; else if (j === 1) v += 0.04; if ((dx + 8) % 4 === 0) v -= 0.03; return max(0.03, v + (hash(x, y) - 0.5) * 0.03 - max(0, fbm(x * 0.2, y * 0.05) - 0.62) * 0.4); }
      if (y >= 172 && y < 187) { const hw = y >= 181 ? 12 : y >= 176 ? 10 : 8; if (a <= hw) return (y === 172 || y === 176 || y === 181 ? 0.34 : 0.19) + lt * dx / hw * 0.07; } }
    if (y < 64) { const c = x < COL[0] ? AX[0] : x <= COL[1] ? AX[1] : AX[2], d = hypot(x - c, y - AY) - AR;
      if (d >= 0) { if (d < 9) { const q = Math.atan2(y - AY, x - c) * AR / 12; return (d < 1.3 ? 0.36 : d > 7.7 ? 0.13 : 0.25 - d * 0.006) * (q - floor(q) < 0.09 ? 0.55 : 1) + (hash(x, y) - 0.5) * 0.03; }
        return wall(x, y + 3, 22, 9, 0.105) * (0.55 + 0.5 * y / 64); } }
    return -1; };
  const stage = (x, y) => {
    for (const hx of HX) { const a = abs(x - hx);
      if (y >= 187 && y <= 193 && a <= 30 + (y - 187) * 0.5) return (y === 187 ? 0.26 : 0.36) + hash(floor(a / 13) + hx, 7) * 0.05 - (a % 13 === 12 ? 0.12 : 0) + (hash(x, y) - 0.5) * 0.03;
      if (y >= 194 && y <= 198 && a <= 33) return y === 194 ? 0.5 : y === 196 && (x & 3) < 2 ? 0.1 : 0.2 - (a > 31 ? 0.06 : 0);
      if (y >= 199 && y <= 203 && a <= 38 + (y - 199) * 0.6) return (y === 199 ? 0.2 : 0.3) - (a % 15 === 14 ? 0.1 : 0) + (hash(x, y) - 0.5) * 0.03;
      if (y >= 204 && y <= 209 && a <= 41) return y === 204 ? 0.42 : 0.15 + (hash(x >> 2, y) - 0.5) * 0.04 - (hash(x >> 1, 9 + hx) > 0.9 ? 0.06 : 0); }
    if (y < 186) return -1;
    const py = y - 150, iz = floor(2600 / py / 5), o = (iz & 1) * 0.5, ix = floor((x - 240) / py * 64 / 22 + o);
    let v = 0.19 + hash(ix + 40, iz) * 0.07 + (fbm(x * 0.06, y * 0.12) - 0.5) * 0.07;
    if (floor(2600 / (py - 1) / 5) !== iz || floor((x - 241) / py * 64 / 22 + o) !== ix) v *= 0.5;
    v *= 1.12 - 0.62 * (y - 186) / 84;
    v += exp(-abs(x - 240) / 20) * 0.13 * exp(-(y - 186) / 24);
    for (const hx of HX) if (y >= 210 && y < 214 && abs(x - hx) < 44) v *= 0.55;
    return clamp(v, 0.02, 1); };
  const field = fn => { const F = new Float32Array(LW * H); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < LW; x++) F[i++] = fn(x - M, y); return F; };
  const P = (k, x, y, w, h, c) => ops[k].push([x, y, w, h, c]), P2 = (k, x, y, w, h, c) => { P(k, x, y, w, h, c); P(k, W - x - w, y, w, h, c); };
  const bake = k => { const F = A[k]; for (const o of ops[k]) for (let y = max(0, o[1]); y < min(H, o[1] + o[3]); y++) for (let x = max(-M, o[0]); x < min(W + M, o[0] + o[2]); x++) F[y * LW + x + M] = 9;
    const c = paint(LW, H, (x, y) => { const v = F[y * LW + x]; return v > 1 ? 0 : v; }, STONE), cx = c.getContext('2d'); for (const o of ops[k]) { cx.fillStyle = o[4]; cx.fillRect(o[0] + M, o[1], o[2], o[3]); } return c; };
  const spot = (x, y, cx, cy, rx, ry) => { const d = hypot((x - cx) / rx, (y - cy) / ry); return d >= 1 ? 0 : (1 - d) * (1 - d); };
  const Ffire = (x, y) => min(1, spot(x, y, 141, 122, 62, 84) + spot(x, y, 339, 122, 62, 84) + spot(x, y, 240, 150, 30, 34) * 0.7);
  const Fhero = i => (x, y) => spot(x, y, HX[i], 168, 84, 112);
  const lit = (k, F, ramp, gain) => { const V = A[k]; return paint(LW, H, (x, y) => { const v = V[y * LW + x]; if (v < 0 || v > 1) return -1; const f = F(x - M, y); if (f * 3.2 < B4(x, y) + 0.07) return -1; return clamp(v * (1 + gain * f) + 0.1 * f * f, 0, 1); }, ramp); };
  const decor = () => {
    for (let y = 46; y < 148; y++) for (let x = 210; x < 271; x++) { const id = glassId(x, y); if (id >= 0) P('far', x, y, 1, 1, glassCol(id, x, y)); }
    P('far', 232, 157, 17, 23, '#2c060c'); P('far', 232, 157, 1, 23, '#1a0408'); P('far', 248, 157, 1, 23, '#44101a'); P('far', 232, 177, 17, 1, '#8a6a24'); P('far', 240, 162, 1, 10, '#8a6a24'); P('far', 237, 165, 7, 1, '#8a6a24'); for (let x = 232; x < 249; x += 2) P('far', x, 180, 1, 2, '#5a4418');
    for (const [x, h] of [[224, 6], [228, 10], [251, 9], [255, 5], [246, 4]]) { P('far', x, 157 - h, 2, h, '#b0a088'); P('far', x + 1, 157 - h, 1, h, '#6e6258'); P('far', x, 157 - h, 2, 1, '#e8d8b0'); L.cand.push([x + 1, 156 - h, 0.35, 0]); }
    P('far', 237, 152, 6, 5, '#8c8478'); P('far', 238, 151, 4, 1, '#a89c8c'); P('far', 238, 154, 1, 2, '#120e1a'); P('far', 241, 154, 1, 2, '#120e1a'); P('far', 238, 157, 4, 1, '#5a5048');
    P2('mid', 129, 64, 25, 1, '#2a2432'); P2('mid', 129, 65, 25, 1, '#08060a'); P2('mid', 153, 62, 2, 5, '#1a1620'); for (let k = 0; k < 7; k++) P2('mid', 129 + k, 72 - k, 1, 1, '#141018');
    P2('mid', 129, 131, 8, 1, '#2a2432'); P2('mid', 129, 132, 8, 1, '#0a080e'); for (let k = 0; k < 5; k++) P2('mid', 129 + k, 137 - k, 1, 1, '#141018');
    P2('mid', 135, 124, 13, 1, '#4a3c4a'); for (let k = 0; k < 7; k++) P2('mid', 135 + k * 2, 125, 1, 6, k & 1 ? '#0c0a10' : '#1c1622'); P2('mid', 136, 131, 11, 1, '#0c0a10'); P2('mid', 137, 123, 9, 1, '#c8501c'); P2('mid', 139, 123, 2, 1, '#ffae5c'); P2('mid', 143, 123, 1, 1, '#ffd27a');
    const chain = (x, y0, y1) => { for (let y = y0; y < y1; y++) { P('mid', x, y, 1, 1, '#1c1824'); if (y % 4 === 0) P('mid', x - 1, y, 3, 1, '#2e2836'); } };
    chain(203, 12, 62); P('mid', 201, 62, 5, 1, '#2e2836'); P('mid', 201, 63, 1, 6, '#141018'); P('mid', 205, 63, 1, 6, '#141018'); P('mid', 203, 63, 1, 6, '#0a080e'); P('mid', 201, 69, 5, 1, '#2e2836'); P('mid', 202, 70, 3, 1, '#141018');
    chain(283, 11, 44); P('mid', 283, 44, 2, 1, '#2e2836'); P('mid', 284, 45, 1, 2, '#141018'); chain(169, 20, 38); chain(318, 19, 52); P('mid', 317, 52, 3, 2, '#2e2836');
    for (const [x, y, w] of [[213, 215, 3], [262, 221, 4], [236, 232, 2], [152, 222, 3], [330, 216, 2], [249, 212, 2]]) { P('stage', x, y, w, 2, '#2e2236'); P('stage', x, y, w, 1, '#48384e'); P('stage', x, y + 2, w + 1, 1, '#07050c'); } };
  const shaft = i => { const c = mk(LW, H), x = c.getContext('2d'), cl = i ? 253.5 : 226.5, hx = HX[i], a0 = i ? hx - 34 : hx - 40, a1 = i ? hx + 40 : hx + 34; x.fillStyle = i ? '#ffe9a8' : '#ff5a3c';
    for (let y = 80; y < 208; y++) { const t = (y - 80) / 128, xl = cl - 9 + (a0 - cl + 9) * t, xr = cl + 9 + (a1 - cl - 9) * t; for (let p = floor(xl); p <= xr; p++) { const u = (p - xl) / (xr - xl); if (u < 0 || u > 1) continue; if ((0.6 - 0.36 * t) * (1 - (2 * u - 1) ** 2) * (0.72 + 0.45 * sin(u * 13 + i * 2)) > B4(p, y) * 0.9 + 0.08) x.fillRect(p + M, y, 1, 1); } } return c; };
  const fog = () => { const fw = 256, fh = 44, c = mk(fw, fh), x = c.getContext('2d'); x.fillStyle = '#342a40'; for (let y = 0; y < fh; y++) for (let p = 0; p < fw; p++) { const u = p / fw, n = fbm(p * 0.035, y * 0.11) * (1 - u) + fbm((p - fw) * 0.035, y * 0.11) * u; if ((n * 1.7 - 0.5) * sin(PI * y / fh) > B4(p, y) * 0.8 + 0.1) x.fillRect(p, y, 1, 1); } return c; };
  const front = () => { const M2 = SEL.M2, c = mk(W + M2 * 2, 64), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px + M2, py - 206, w, h); }, K = '#040307', RIM = '#1c1624';
    for (const s of [0, 1]) { const q = (px, py, w, h, col) => F(s ? W - px - w : px, py, w, h, col);
      q(125, 231, 22, 39, K); q(127, 227, 18, 4, K); q(130, 223, 12, 4, K); q(133, 219, 6, 4, K); q(135, 215, 2, 4, K); q(146, 231, 1, 39, RIM); q(144, 227, 1, 4, RIM); q(141, 223, 1, 4, RIM); q(138, 219, 1, 4, RIM); q(136, 215, 1, 4, RIM); q(133, 237, 6, 1, '#100c16'); q(135, 235, 2, 5, '#100c16'); q(110, 240, 16, 30, K); q(110, 240, 16, 1, '#120e18'); }
    for (let px = -30; px < W + 30; px += 12) { const hs2 = hash(px, 5), lean = hs2 > 0.9 ? 1 : 0, sh = hs2 < 0.12 ? 9 : 0, rim = px < 240 ? 1 : 0; if (hs2 > 0.82 && hs2 < 0.9) continue;
      F(px + lean, 247 + sh, 2, 23 - sh, K); F(px + rim + lean, 247 + sh, 1, 23 - sh, '#130f1a'); if (!sh) { F(px - 1 + lean, 244, 4, 3, K); F(px + lean, 241, 2, 3, K); F(px + rim + lean, 241, 1, 2, RIM); } }
    F(-40, 251, W + 80, 2, K); F(-40, 251, W + 80, 1, '#17121e'); F(-40, 265, W + 80, 2, K);
    for (const [sx, sy] of [[196, 263], [205, 258], [213, 264], [207, 266], [199, 267], [217, 267], [190, 267], [222, 266]]) { F(sx, sy, 6, 5, '#0b0810'); F(sx + 1, sy - 1, 4, 1, '#241c2c'); F(sx + 1, sy + 2, 1, 2, '#000'); F(sx + 4, sy + 2, 1, 2, '#000'); F(sx + 1, sy + 5, 4, 1, '#07050a'); }
    for (const [cx2, cy, h] of [[201, 262, 8], [210, 257, 11], [216, 263, 6]]) { F(cx2, cy - h, 2, h, '#4a4040'); F(cx2, cy - h, 2, 2, '#c8b490'); F(cx2 + 1, cy - h + 2, 1, h - 2, '#2a2428'); L.cand.push([cx2 + 1, cy - h - 1, 1.7, 1]); }
    F(276, 240, 2, 30, '#0a0810'); F(277, 240, 1, 30, '#2a2434'); F(271, 247, 12, 2, '#0a0810'); F(271, 247, 12, 1, '#2a2434'); F(275, 236, 4, 4, '#0a0810'); F(262, 263, 9, 7, K); F(262, 263, 9, 1, RIM); F(284, 260, 7, 10, K); F(284, 260, 7, 1, RIM); F(292, 266, 10, 4, K);
    return c; };
  const banner = (i, lit2) => { const bw = 16, bh = 44, c = mk(bw + 8, bh), x = c.getContext('2d'), R0 = i ? ['#070a1c', '#0e1430', '#18204a', '#243068', '#e0be58'] : ['#16040a', '#2c060c', '#4a0a12', '#6e1018', '#d8b46a'], bmp = i ? SELBMP.hammer : SELBMP.sword;
    for (let y = 0; y < bh; y++) for (let p = 0; p < bw; p++) { const tail = y > bh - 9 && abs(p - 7.5) < (y - (bh - 9)) * 0.9, tear = hash(p >> 1, (y >> 1) + i * 9) > 0.93 && y > 12 || hash(p, y + i * 40) > 0.985; if (tail || tear) continue; const fold = sin(p * 0.95 + i) * 0.5 + 0.5, trim = y < 2 || y === 5; let k = fold > 0.72 ? 2 : fold > 0.3 ? 1 : 0; if (lit2) k++; if (p === 0 || p === bw - 1) k = max(0, k - 1); x.fillStyle = trim ? R0[4] : R0[min(3, k)]; x.globalAlpha = trim ? (lit2 ? 0.9 : 0.5) : 1; x.fillRect(p + 4, y, 1, 1); }
    x.globalAlpha = lit2 ? 1 : 0.6; x.fillStyle = R0[4]; bmp.forEach((r, y) => { for (let p = 0; p < r.length; p++) if (r[p] === '#') x.fillRect(8 + p, 12 + y * 2, 1, 2); }); x.globalAlpha = 1; return c; };
  const panel = (i, on) => { const C = CLS[i], pw = 110, ph = 208, c = mk(pw, ph), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); }, box = (px, py, w, h, col) => { F(px, py, w, 1, col); F(px, py + h - 1, w, 1, col); F(px, py, 1, h, col); F(px + w - 1, py, 1, h, col); };
    const tr = on ? '#c8963c' : '#4a3a24', tr2 = on ? '#6a4a1c' : '#2a2018', acc = on ? C.hi : C.lo, K = '#020104', bit = (b, px, py, col) => b.forEach((r, y) => { for (let p = 0; p < r.length; p++) if (r[p] === '#') F(px + p, py + y, 1, 1, col); });
    F(1, 5, pw - 2, 201, 'rgba(7,5,11,0.88)'); for (let k = 0; k < 5; k++) F(3, 7 + k * 9, pw - 6, 9, `rgba(${C.col},${(on ? 0.05 : 0.02) * (1 - k / 5)})`);
    box(0, 4, pw, 203, K); box(1, 5, pw - 2, 201, tr); box(2, 6, pw - 4, 199, K); box(4, 8, pw - 8, 195, tr2);
    for (const [cx2, cy] of [[3, 7], [pw - 4, 7], [3, 203], [pw - 4, 203]]) { F(cx2 - 2, cy - 1, 5, 3, K); F(cx2 - 1, cy - 2, 3, 5, K); F(cx2 - 1, cy, 3, 1, tr); F(cx2, cy - 1, 1, 3, tr); F(cx2, cy, 1, 1, acc); }
    for (let dy = -11; dy <= 11; dy++) for (let dx = -11; dx <= 11; dx++) { const r = hypot(dx, dy); if (r > 11.4) continue; F(55 + dx, 14 + dy, 1, 1, r > 10.2 ? K : r > 8.4 ? (dy < -2 && on ? '#e8c060' : tr) : r > 7.6 ? K : C.field); }
    bit(i ? SELBMP.hammer : SELBMP.sword, 51, 9, on ? '#f4e6c8' : '#6a5c50'); F(43, 13, 1, 3, tr); F(67, 13, 1, 3, tr); F(41, 14, 1, 1, acc); F(69, 14, 1, 1, acc);
    for (const y of [52, 81, 125, 188]) { F(12, y, pw - 24, 1, tr2); F(pw / 2 - 2, y - 1, 5, 3, K); F(pw / 2 - 1, y, 3, 1, tr); F(pw / 2, y - 1, 1, 3, tr); F(11, y, 1, 1, tr); F(pw - 12, y, 1, 1, tr); }
    C.st.forEach((v, r) => { const y = round(86.5 + r * 9.5); for (let k = 0; k < 10; k++) { const px = 46 + k * 5, f = k < v; F(px + 1, y, 1, 3, f ? acc : '#1c1620'); F(px, y + 1, 3, 1, f ? acc : '#1c1620'); if (f && on) F(px + 1, y + 1, 1, 1, '#fff4d8'); } });
    for (let r = 0; r < 3; r++) { const y = 137 + r * 17; box(8, y, 11, 11, tr); F(9, y + 1, 9, 9, on ? C.field : '#0a080e'); bit(SELBMP.t[i][r], 10, y + 2, acc); }
    return c; };
  const plate = () => { const pw = 172, c = mk(pw, 24), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); }, K = '#020104', tr = '#a07a30';
    for (let k = 0; k < 9; k++) { F(k, 11 - k, 1, 2 * k + 1, k === 8 ? K : '#0a070e'); F(pw - 1 - k, 11 - k, 1, 2 * k + 1, k === 8 ? K : '#0a070e'); }
    F(9, 2, pw - 18, 19, 'rgba(8,6,12,0.92)'); F(9, 2, pw - 18, 1, K); F(9, 20, pw - 18, 1, K); F(9, 3, pw - 18, 1, tr); F(9, 19, pw - 18, 1, '#5a4018'); for (let k = 1; k < 9; k++) { F(k, 11 - k, 1, 1, tr); F(pw - 1 - k, 11 - k, 1, 1, tr); F(k, 11 + k, 1, 1, '#5a4018'); F(pw - 1 - k, 11 + k, 1, 1, '#5a4018'); }
    F(12, 5, pw - 24, 1, '#2a2018'); F(12, 17, pw - 24, 1, '#2a2018'); for (const px of [4, pw - 7]) { F(px, 10, 3, 3, '#c02a24'); F(px + 1, 9, 1, 5, '#c02a24'); F(px + 1, 11, 1, 1, '#ffb080'); }
    F(pw / 2 - 2, 21, 5, 1, tr); F(pw / 2 - 1, 22, 3, 1, tr); F(pw / 2, 23, 1, 1, '#c02a24'); F(30, 0, 2, 3, '#1c1824'); F(pw - 32, 0, 2, 3, '#1c1824'); return c; };
  const shadow = () => { const c = mk(52, 9), x = c.getContext('2d'); x.fillStyle = '#020104'; for (let y = 0; y < 9; y++) for (let p = 0; p < 52; p++) { const d = hypot((p - 25.5) / 26, (y - 4) / 4.5); if (d < 1 && (1 - d) * 2.4 > B4(p, y) + 0.1) x.fillRect(p, y, 1, 1); } return c; };
  const edge = () => { const c = mk(1, H), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(2,1,5,0.6)'); gr.addColorStop(0.16, 'rgba(2,1,5,0)'); gr.addColorStop(0.84, 'rgba(2,1,5,0)'); gr.addColorStop(0.94, 'rgba(2,1,5,0.7)'); gr.addColorStop(1, 'rgba(2,1,5,0.88)'); x.fillStyle = gr; x.fillRect(0, 0, 1, H); return c; };
  return [
    () => { A.far = field(far); }, () => { A.mid = field(mid); }, () => { A.stage = field(stage); decor(); },
    () => { L.far = bake('far'); L.mid = bake('mid'); L.stage = bake('stage'); },
    () => { L.farL = [lit('far', Ffire, SELR.fire, 2.2), lit('far', Fhero(0), SELR.blood, 2.0), lit('far', Fhero(1), SELR.gold, 2.0)]; },
    () => { L.midL = [lit('mid', Ffire, SELR.fire, 3), lit('mid', Fhero(0), SELR.blood, 2.4), lit('mid', Fhero(1), SELR.gold, 2.4)]; },
    () => { L.stageL = [lit('stage', Ffire, SELR.fire, 2.2), lit('stage', Fhero(0), SELR.blood, 2.6), lit('stage', Fhero(1), SELR.gold, 2.6)]; },
    () => { L.shaft = [shaft(0), shaft(1)]; L.fog = fog(); L.front = front(); L.shadow = shadow(); L.edge = edge(); },
    () => { L.ban = [[banner(0, 0), banner(0, 1)], [banner(1, 0), banner(1, 1)]]; L.pan = [[panel(0, 0), panel(0, 1)], [panel(1, 0), panel(1, 1)]]; L.plate = plate(); SEL.off = mk(220, 150); SEL.ox = SEL.off.getContext('2d');
      for (let i = 0; i < 2; i++) { const h = mkHero0(0); h.id = i; h.slot = 0; h.km = { l: [], r: [], jump: [] }; h.face = i ? -1 : 1; h.hx = h.x = -6000 - i * 900; h.y = GY; try { h.pg = mkProg(); applyStats(h); } catch (e) { } SEL.dh[i] = h; }
      A.far = A.mid = A.stage = null; SEL.bg = L.far; }];
}
function buildSel() { if (SEL.bg) return; if (!SEL.steps) SEL.steps = selSteps(); while (SEL.steps.length) SEL.steps.shift()(); }
function selWarm() { if (SEL.bg) return; try { if (!SEL.steps) SEL.steps = selSteps(); if (SEL.steps.length) SEL.steps.shift()(); if (SEL.steps.length) setTimeout(selWarm, 60); } catch (e) { SEL.steps = null; } }

/* ---------- DOM text: every line is placed in picture coordinates over the pixel frames ---------- */
function selLayout() { const it = [], add = o => { it.push(o); return o; };
  add({ k: 'h', g: 'top', x: 154, y: 8.6, w: 172, s: 2.5, a: 'c', ls: 0.42, c: '#ecdcc8', t: 'VÄLJ DIN HJÄLTE' });
  for (let i = 0; i < 2; i++) { const C = CLS[i], x0 = SEL.PX[i], tx = x0 + 9, tw = 92, g = 'pn' + i;
    add({ k: 'a' + i, g, x: x0 + 8, y: 12.5, w: 32, s: 1.08, a: 'c', ls: 0.06, c: '#ffd27a', t: '' }); add({ k: 'A' + i, g, x: x0 + 8, y: 17, w: 32, s: 1.08, a: 'c', ls: 0.1, c: '#ffd27a', t: '' });
    add({ k: 'b' + i, g, x: x0 + 70, y: 12.5, w: 32, s: 1.08, a: 'c', ls: 0.06, c: '#ffd27a', t: '' }); add({ k: 'B' + i, g, x: x0 + 70, y: 17, w: 32, s: 1.08, a: 'c', ls: 0.1, c: '#ffd27a', t: '' });
    add({ k: 'tag' + i, g, x: tx, y: 33.2, w: tw, s: 1.2, a: 'c', ls: 0.3, c: '#ffd27a', t: '' });
    add({ g, x: tx, y: 39.4, w: tw, s: 3.5, a: 'c', ls: 0.16, c: C.ink, t: C.name, glow: C.col });
    add({ g, x: tx, y: 51.6, w: tw, s: 1.22, a: 'c', ls: 0.14, c: '#a4949a', t: C.kind });
    add({ g, x: tx, y: 62.2, w: tw, s: 1.4, a: 'c', c: '#cbbbb0', t: C.text, it: 1, wrap: 1.3 });
    SELATTR.forEach((n, r) => { const y = 92 + r * 9.5; add({ g, x: tx, y, w: 36, s: 1.25, a: 'l', ls: 0.1, c: '#b8a8a0', t: n }); add({ g, x: x0 + 96, y: y - 0.3, w: 7, s: 1.45, a: 'r', c: '#f0e2c8', t: String(C.st[r]) }); });
    add({ g, x: tx, y: 135.4, w: tw, s: 1.1, a: 'c', ls: 0.36, c: '#b09058', t: 'TALANGVÄGAR' });
    for (let r = 0; r < 3; r++) { const y = 143 + r * 17, br = typeof TAL !== 'undefined' && TAL[i] && TAL[i][r]; if (!br) continue; add({ g, x: x0 + 23, y: y + 0.6, w: 80, s: 1.72, a: 'l', ls: 0.14, c: C.soft, t: br.n }); add({ g, x: x0 + 23, y: y + 7.2, w: 80, s: 1.12, a: 'l', c: '#94868a', t: br.t.map(q => q[1]).join(' · '), it: 1 }); }
    add({ g, x: tx, y: 199.2, w: tw, s: 1.3, a: 'c', c: '#a09094', t: C.oath, it: 1 }); }
  add({ k: 'hint', g: 'hint', x: 0, y: 260.6, w: W, s: 1.25, a: 'c', ls: 0.14, c: '#a89098', t: '' });
  return it; }
function selBuildDom() {
  if (!SEL.css) { const s = document.createElement('style'); s.textContent = `#sel{inset:0;background:none;text-shadow:0 .14rem 0 #000,0 0 .3rem #000,0 0 .8rem #000}
#sel .sqg{position:absolute;left:0;top:0;right:0;bottom:0;width:auto;height:auto;margin:0;padding:0;opacity:1;transition:none;text-align:left;font-size:1rem;letter-spacing:0;color:inherit;will-change:opacity,transform}
#sel .sq{position:absolute;display:block;margin:0;padding:0;border:0;height:auto;background:none;font:normal 1.3rem/1 Georgia,'Times New Roman',serif;white-space:nowrap;text-decoration:none;letter-spacing:0;animation:none;opacity:1}
#sel .sq.w{white-space:normal}#sel .sq.i{font-style:italic}`; document.head.appendChild(s); SEL.css = s; }
  const it = SEL.items = selLayout(), grp = { top: '', pn0: '', pn1: '', hint: '' }, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), n = v => +v.toFixed(3);
  it.forEach((o, j) => { grp[o.g] += `<span class="sq${o.wrap ? ' w' : ''}${o.it ? ' i' : ''}" data-j="${j}" style="left:${n(o.x / W * 100)}%;top:${n(o.y / H * 100)}%;width:${n(o.w / W * 100)}%;font-size:${o.s}rem;${o.wrap ? 'line-height:' + o.wrap + ';' : ''}text-align:${o.a === 'c' ? 'center' : o.a === 'r' ? 'right' : 'left'};${o.ls ? `letter-spacing:${o.ls}em;` + (o.a === 'c' ? `text-indent:${o.ls}em;` : '') : ''}color:${o.c};${o.glow ? `text-shadow:0 .16rem 0 #000,0 0 .4rem #000,0 0 1.6rem rgba(${o.glow},.55);` : ''}">${esc(o.t)}</span>`; });
  const e = $('sel'); e.innerHTML = `<div class="sqg" id="selh">${grp.top}</div><div class="sqg" id="pn0">${grp.pn0}</div><div class="sqg" id="pn1">${grp.pn1}</div><div class="sqg" id="selk">${grp.hint}</div>`;
  SEL.els = {}; SEL.sty = {}; try { e.querySelectorAll('.sq').forEach(el => { const o = it[+el.getAttribute('data-j')]; if (o && o.k) SEL.els[o.k] = el; }); } catch (err) { }
  SEL.dom = true; }
function selSet(k, t, c) { const o = SEL.items.find(q => q.k === k); if (!o) return; const el = SEL.els[k]; if (c && o.c !== c) { o.c = c; if (el) el.style.color = c; } if (o.t === t) return; o.t = t; if (el) el.textContent = t; }
function selStyle(id, op, tf) { const key = op.toFixed(2) + tf; if (SEL.sty[id] === key) return; SEL.sty[id] = key; const el = $(id); if (!el) return; el.style.opacity = op.toFixed(2); el.style.transform = tf; }
function selDom() { if (!SEL.dom) selBuildDom(); const two = twoP, RD = '#fff0b0', CH = '#b89c6c';
  for (let i = 0; i < 2; i++) { const a = two && SEL.pick[0] === i, b = two && SEL.pick[1] === i;
    selSet('a' + i, a ? 'SPELARE 1' : '', SEL.ready[0] ? RD : CH); selSet('A' + i, a ? (SEL.ready[0] ? 'REDO' : 'VÄLJER') : '', SEL.ready[0] ? RD : CH);
    selSet('b' + i, b ? 'SPELARE 2' : '', SEL.ready[1] ? RD : CH); selSet('B' + i, b ? (SEL.ready[1] ? 'REDO' : 'VÄLJER') : '', SEL.ready[1] ? RD : CH);
    selSet('tag' + i, !two && SEL.pick[0] === i ? 'DITT VAL' : two && a && b ? 'SIDA VID SIDA' : ''); }
  selSet('hint', two ? 'SPELARE 1:  A / D väljer · J redo          SPELARE 2:  pilar väljer · , redo          ENTER båda redo · ESC tillbaka' : 'A / D eller pilar väljer   ·   ENTER börjar   ·   ESC tillbaka'); }

/* ---------- flow ---------- */
function selOpen() { buildSel(); state = 'select'; SEL.just = true; SEL.t0 = SEL.last = time; SEL.out = -1; SEL.ready = [false, false]; SEL.lit = [0, 0]; SEL.pul = [0, 0]; SEL.was = [0, 0]; SEL.hp = []; SEL.ha = []; SEL.hfx = []; SEL.shk = 0; SEL.px = null;
  if (!twoP) SEL.pick[1] = 1 - SEL.pick[0]; SEL.cam = 0;
  SEL.dh.forEach((h, i) => { h.st = 'idle'; h.t = 0; h.wrath = 0; h.x = h.hx; h.y = GY; h.vx = h.vy = 0; h.cape = null; h.next = time + 3.5 + i; h.pd = false; h.chainN = 0; });
  for (const id of ['sub', 'start', 'keys']) $(id).classList.add('hide'); selDom(); for (const id of ['selh', 'pn0', 'pn1', 'selk']) selStyle(id, 0, ''); $('sel').classList.remove('hide'); }
function selGo() { SEL.out = -1; $('sel').classList.add('hide'); state = 'title'; advance0(); flash = 0.5; }
function selConfirm() { if (SEL.out >= 0) { if (time - SEL.out > 0.12) selGo(); return; } const tok = SEL.out = time; SEL.ready = [true, true]; selDom();
  for (let i = 0; i < 2; i++) if (SEL.pick[0] === i || (twoP && SEL.pick[1] === i)) selPose(i, 'burst');
  try { sfx.swing(); tone(70, 38, 0.5, 0.3, 'sawtooth'); } catch (e) { }
  setTimeout(() => { if (state === 'select' && SEL.out === tok) selGo(); }, 1100); }
function selTick(i) { try { noise(0.05, 900, 0.12); tone(i ? 520 : 140, i ? 780 : 90, 0.16, 0.1, i ? 'triangle' : 'sawtooth'); } catch (e) { } }
function selKey(code) {
  if (SEL.out >= 0) { if (['Enter', 'KeyJ', 'Space', 'Comma'].includes(code)) selConfirm(); return; }
  if (code === 'Escape' || code === 'Backspace') { $('sel').classList.add('hide'); for (const id of ['sub', 'start', 'keys']) $(id).classList.remove('hide'); state = 'title'; return; }
  const set = (p, i) => { if (SEL.pick[p] !== i) { SEL.pick[p] = i; selTick(i); } };
  if (!twoP) { if (['KeyA', 'ArrowLeft'].includes(code)) set(0, 0); else if (['KeyD', 'ArrowRight'].includes(code)) set(0, 1); else if (['Enter', 'KeyJ', 'Space'].includes(code)) return selConfirm(); }
  else { if (!SEL.ready[0]) { if (code === 'KeyA') set(0, 0); if (code === 'KeyD') set(0, 1); } if (!SEL.ready[1]) { if (code === 'ArrowLeft') set(1, 0); if (code === 'ArrowRight') set(1, 1); }
    if (code === 'KeyJ') { SEL.ready[0] = !SEL.ready[0]; selTick(SEL.pick[0]); } if (code === 'Comma') { SEL.ready[1] = !SEL.ready[1]; selTick(SEL.pick[1]); } if (code === 'Enter') SEL.ready = [true, true]; if (SEL.ready[0] && SEL.ready[1]) return selConfirm(); }
  selDom();
}

/* ---------- the display heroes: the game's own update and draw, boxed in so nothing reaches the real game ---------- */
function selBox(h, fn) {
  const k = [H0, camX, heroes, ens, props, plats, lock, shake, flash, zoom, hs, slow, AC, g, lightning], k2 = typeof kickX !== 'undefined' ? [kickX, kickY, chromaT] : null;
  const arr = [arcs, parts, shots, bursts, beams, gibs]; if (typeof fxRings !== 'undefined') arr.push(fxRings, fxNums, hazards, holyZ, bloodPools); const n = arr.map(a => a.length);
  try { H0 = h; heroes = [h]; ens = []; props = []; plats = []; lock = [h.hx - 900, h.hx + 900]; camX = h.hx - 240; AC = null; fn();
    for (let j = n[0]; j < arcs.length; j++) if (arcs[j] && arcs[j].o === h && SEL.ha.length < 12) SEL.ha.push(Object.assign({}, arcs[j], { o: null, own: h }));
    for (let j = n[1]; j < parts.length; j++) if (parts[j] && parts[j].add && SEL.hp.length < 260) SEL.hp.push(Object.assign({}, parts[j], { own: h })); }
  catch (e) { SEL.err = e; }
  finally { [H0, camX, heroes, ens, props, plats, lock, shake, flash, zoom, hs, slow, AC, g, lightning] = k; if (k2) [kickX, kickY, chromaT] = k2; arr.forEach((a, j) => { if (a.length > n[j]) a.length = n[j]; }); }
}
function selPose(i, kind) { const h = SEL.dh[i]; if (!h) return; h.t = 0; h.did = false; h.pd = false; h.sw = (h.sw || 0) + 1; h.buf = 0; h.vx = 0;
  if (kind === 'burst') { h.st = 'burst'; h.chainN = 0; } else if (kind === 'heavy') { h.st = 'heavy'; h.chainN = 0; } else { h.st = 'atk'; h.combo = 1; h.chainN = kind === 'combo' ? 3 : i ? 1 : 2; }
  h.next = time + 5 + hash(i, floor(time)) * 3; }
function selHero(i, dt, hx, fy, dark, lite) {
  const h = SEL.dh[i], C = CLS[i], ox = SEL.ox; if (!h) return;
  h.hp = h.hpLag = h.mhp || 100; h.inv = 0; h.stam = 100; h.mana = 100; h.y = GY; h.vy = 0; h.onG = true; h.face = i ? -1 : 1; if (h.st === 'atk' && h.combo < h.chainN) h.buf = 1;
  if (dt > 0) selBox(h, () => { const t0 = h.t; updHero(dt); if (h.t === t0) h.t += dt; });
  if (!['idle', 'atk', 'heavy', 'burst'].includes(h.st)) { h.st = 'idle'; h.t = 0; }
  h.y = GY; h.onG = true; h.x = h.hx + clamp((h.x - h.hx) * 0.7, -5, 5); h.face = i ? -1 : 1;
  if (h.did && !h.pd && (h.st === 'heavy' || h.st === 'burst' || (h.st === 'atk' && h.combo === 3))) { SEL.hfx.push({ i, k: h.st === 'burst' ? 2 : 1, t: time }); SEL.shk = max(SEL.shk, h.st === 'burst' ? 7 : 3); } h.pd = !!h.did;
  ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalAlpha = 1; ox.globalCompositeOperation = 'source-over'; ox.clearRect(0, 0, 220, 150); ox.imageSmoothingEnabled = false;
  selBox(h, () => { g = ox; camX = h.x - 110; ox.translate(0, 140 - GY); drawHero(); });
  ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalAlpha = 1; ox.globalCompositeOperation = 'source-atop';
  if (dark > 0.01) { ox.fillStyle = `rgba(5,3,11,${dark.toFixed(3)})`; ox.fillRect(0, 0, 220, 150); }
  if (lite > 0.01) for (let k = 0; k < 3; k++) { ox.fillStyle = `rgba(${C.col},${(lite * (0.13 - k * 0.04)).toFixed(3)})`; ox.fillRect(0, 40 + k * 22, 220, k < 2 ? 22 : 30); }
  ox.globalCompositeOperation = 'source-over';
  main.imageSmoothingEnabled = false; main.drawImage(SEL.off, round(hx + (h.x - h.hx) * 2) - 220, fy - 280, 440, 300);
}

/* ---------- the picture ---------- */
function drawSel() {
  buildSel(); g = main;
  const L = SEL.L, M = SEL.M, t = time, dt = clamp(t - SEL.last, 0, 0.05), tin = t - SEL.t0, out = SEL.out >= 0 ? t - SEL.out : -1, HX = SEL.NX; SEL.last = t;
  const on = i => SEL.pick[0] === i || (twoP && SEL.pick[1] === i), F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x), round(y), w, h); };
  for (let i = 0; i < 2; i++) { const tg = on(i) ? 1 : 0; SEL.lit[i] += (tg - SEL.lit[i]) * min(1, dt * 7); SEL.pul[i] = max(0, SEL.pul[i] - dt * 3); if (tg && !SEL.was[i]) { SEL.pul[i] = 1; if (out < 0) selPose(i, 'pick'); } SEL.was[i] = tg;
    const h = SEL.dh[i]; if (h && tg && out < 0 && h.st === 'idle' && t > h.next && SEL.lit[i] > 0.9) selPose(i, i ? 'heavy' : 'combo'); }
  SEL.cam += (((on(1) ? 1 : 0) - (on(0) ? 1 : 0)) * 10 - SEL.cam) * min(1, dt * 3.2); SEL.shk = max(0, SEL.shk - dt * 22);
  const cam = SEL.cam + sin(t * 0.23) * 2, sk = SEL.shk > 0.3 ? round((hash(floor(t * 60), 3) - 0.5) * SEL.shk * 2) : 0, sky = SEL.shk > 0.3 ? round((hash(floor(t * 60), 8) - 0.5) * SEL.shk) : 0, off = f => -round(cam * f) + sk;
  const lit = SEL.lit, fl = round((0.82 + 0.18 * sin(t * 11.3) * sin(t * 6.1) + (hash(floor(t * 14), 1) < 0.12 ? -0.12 : 0)) * 16) / 16, intro = ease(clamp(tin / 0.9, 0, 1));
  const la = i => clamp((lit[i] * (0.86 + 0.08 * sin(t * (i ? 1.3 : 2.4) + i)) + SEL.pul[i] * 0.3) * intro, 0, 1), lay = (c, f) => g.drawImage(c, off(f) - M, sky);
  const lits = (arr, f, k) => { const a = [fl * intro * k, la(0), la(1)]; for (let j = 0; j < 3; j++) if (a[j] > 0.01) { g.globalAlpha = min(1, a[j]); lay(arr[j], f); } g.globalAlpha = 1; };
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.fillStyle = '#020104'; g.fillRect(0, 0, W, H);
  /* far wall, the ring window and the altar */
  lay(L.far, 0.35); lits(L.farL, 0.35, 0.9);
  { const wx = 240 + off(0.35), sh = 0.5 + 0.5 * sin(t * 0.7); glow(wx, 104, 74, 'rgba(255,96,60,0.9)', (0.1 + 0.04 * sh) * intro); glow(wx, 61 + sky, 20, 'rgba(255,170,80,0.9)', (0.3 + 0.12 * sin(t * 1.9)) * intro);
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2 + t * 0.12, r = 8 + 3 * (0.5 + 0.5 * sin(t * 2.3 + k * 2.1)); F(wx + cos(a) * r, 61 + sky + sin(a) * r, 1, 1, k & 1 ? '#ffd27a' : '#ff7a3a'); } }
  for (const c of L.cand) if (!c[3]) selCandle(c[0] + off(0.35), c[1] + sky, t, c[0]);
  /* back mist, then columns, vault, iron and banners */
  g.globalAlpha = 0.5; for (let x = -(((t * 5) % 256 + 256) % 256) + off(0.45); x < W; x += 256) g.drawImage(L.fog, round(x), 150 + sky); g.globalAlpha = 1;
  lay(L.mid, 0.6); lits(L.midL, 0.6, 1);
  for (let i = 0; i < 2; i++) { const bx = (i ? W - 136 - 16 : 136) + off(0.6) - 4, by = 66 + sky, B = L.ban[i], a = clamp(max(fl * 0.55, la(i)), 0, 1);
    for (let y = 0; y < 44; y += 2) { const sx = round(sin(t * 1.15 + y * 0.13 + i * 2) * (y / 44) * 2.2); g.drawImage(B[0], 0, y, 24, 2, bx + sx, by + y, 24, 2); if (a > 0.02) { g.globalAlpha = a; g.drawImage(B[1], 0, y, 24, 2, bx + sx, by + y, 24, 2); g.globalAlpha = 1; } } }
  for (const s of [0, 1]) { const fx = (s ? W - 141 : 141) + off(0.6), fy = 124 + sky; try { flame(fx, fy, 5, '#c8281e', '#ff8a3a', '#ffe8b4'); } catch (e) { }
    for (let k = 0; k < 7; k++) { const u = (t * (0.5 + hash(k, s) * 0.5) + hash(k, s + 4)) % 1; F(fx + (hash(k, s + 9) - 0.5) * 10 + sin(t * 3 + k * 2) * 3 * u, fy - 8 - u * 34, 1, 1, u < 0.4 ? '#ffd27a' : u < 0.7 ? '#ff7a3a' : '#a81c28'); }
    glow(fx, fy - 6, 46, 'rgba(255,120,50,0.9)', 0.2 * fl * intro); glow(fx, fy - 5, 12, 'rgba(255,220,150,0.9)', 0.4 * fl * intro); }
  /* light through the two lancets, with dust turning in it */
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { g.globalAlpha = clamp((0.1 + 0.3 * la(i)) * intro * (0.9 + 0.1 * sin(t * 0.9 + i * 3)), 0, 1); lay(L.shaft[i], 0.8); }
  for (let i = 0; i < 2; i++) for (let k = 0; k < 16; k++) { const u = (hash(k, i + 20) + t * 0.02 * (0.5 + hash(k, i + 30))) % 1, y = 84 + u * 118, cl = i ? 253.5 : 226.5, c0 = cl + (HX[i] - cl) * u, x = c0 + (hash(k, i + 40) - 0.5) * (16 + 54 * u) + sin(t * 0.5 + k) * 3, a = (0.25 + 0.6 * lit[i]) * (0.5 + 0.5 * sin(t * 1.3 + k * 1.7)) * intro; if (a > 0.08) { g.globalAlpha = min(1, a); F(x + off(0.8), y + sky, 1, 1, i ? '#fff0c0' : '#ff9a7a'); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  /* the floor and the two daises */
  lay(L.stage, 1); lits(L.stageL, 1, 0.8);
  if (out >= 0) { g.fillStyle = `rgba(3,2,7,${(0.6 * ease(clamp(out / 0.3, 0, 1))).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  /* heroes: the one in shadow first, the chosen one over it */
  const ord = lit[0] <= lit[1] ? [0, 1] : [1, 0], pos = [];
  for (const i of ord) { const l = lit[i], hx = HX[i] + off(1) + (i ? -1 : 1) * round(3 * ease(l)), fy = SEL.FOOT + round(2 * ease(l)) + sky; pos[i] = [hx, fy];
    g.globalAlpha = 0.5 + 0.4 * l; g.drawImage(L.shadow, hx - 26, fy - 4); g.globalAlpha = 1;
    if (l > 0.02) glow(hx, fy - 44, 64, `rgba(${CLS[i].col},0.9)`, (0.2 * l + 0.25 * SEL.pul[i]) * intro);
    try { selHero(i, dt, hx, fy, clamp(0.72 * (1 - l) + (out >= 0 && !on(i) ? 0.2 : 0), 0, 0.92), l * (0.8 + 0.6 * SEL.pul[i])); } catch (e) { SEL.err = e; } g = main; }
  selFx(dt, pos);
  /* embers of wrath, motes of light */
  g.globalCompositeOperation = 'lighter';
  if (lit[0] > 0.03) for (let k = 0; k < 30; k++) { const sp = 0.16 + hash(k, 51) * 0.3, u = (t * sp + hash(k, 52)) % 1, x = pos[0][0] + (hash(k, 53) - 0.5) * 84 + sin(t * 1.7 + k * 1.3) * 5 * u, y = pos[0][1] + 16 - u * (70 + hash(k, 54) * 90), s = k % 7 === 0 ? 2 : 1; g.globalAlpha = lit[0] * (1 - u) * (k % 3 ? 1 : 0.6); F(x, y, s, s, u < 0.25 ? '#ffd27a' : u < 0.55 ? '#ff7a3a' : u < 0.8 ? '#d0281e' : '#6a0c14'); }
  if (lit[1] > 0.03) for (let k = 0; k < 22; k++) { const u = (t * (0.05 + hash(k, 61) * 0.08) + hash(k, 62)) % 1, x = pos[1][0] + (hash(k, 63) - 0.5) * 76 + sin(t * 0.8 + k) * 4, y = pos[1][1] - 118 + u * 128, tw = 0.5 + 0.5 * sin(t * 3.1 + k * 2.4); g.globalAlpha = lit[1] * sin(u * PI) * (0.35 + 0.65 * tw); F(x, y, 1, 1, k & 1 ? '#fff0c0' : '#ffc850'); if (tw > 0.86 && k % 3 === 0) { F(x - 1, y, 3, 1, '#fff0c0'); F(x, y - 1, 1, 3, '#fff0c0'); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  /* ground mist, then the foreground silhouettes */
  g.globalAlpha = 0.42; for (let x = -(((-t * 7) % 256 + 256) % 256) + off(1.2); x < W; x += 256) g.drawImage(L.fog, round(x), 196 + sky); g.globalAlpha = 1;
  g.drawImage(L.front, off(1.7) - SEL.M2, 206 + sky); for (const c of L.cand) if (c[3]) selCandle(c[0] + off(1.7), c[1] + sky, t, c[0]);
  g.globalAlpha = 0.3; for (let x = -(((t * 11) % 256 + 256) % 256) + off(1.9); x < W; x += 256) g.drawImage(L.fog, round(x), 236 + sky); g.globalAlpha = 1;
  /* falling ash */
  for (let k = 0; k < 54; k++) { const big = k % 6 === 0, v = (big ? 20 : 9) + hash(k, 71) * 12, y = (hash(k, 72) * 290 + t * v) % 290 - 10, x = ((hash(k, 73) * 560 + sin(t * 0.5 + k) * 9 + t * 4 + (big ? off(1.8) : off(0.9))) % 560 + 560) % 560 - 40; g.globalAlpha = big ? 0.5 : 0.3 + 0.4 * hash(k, 74); F(x, y, big ? 2 : 1, big ? 2 : 1, big ? '#4a4050' : k & 1 ? '#8c7e88' : '#6a5e6c'); }
  g.globalAlpha = 0.75; g.drawImage(vig, 0, 0); g.globalAlpha = 1; g.drawImage(L.edge, 0, 0, W, H);
  /* frames: the keystone plate and the two reliquary panels; the sharp text sits on these */
  const pin = ease(clamp(tin / 0.5, 0, 1)), pa = clamp(tin / 0.3, 0, 1) * (out >= 0 ? 1 - clamp(out / 0.25, 0, 1) : 1), py = round((1 - pin) * -26);
  g.globalAlpha = pa; g.drawImage(L.plate, 154, 1 + py); selStyle('selh', pa, `translateY(${(py / 2.7).toFixed(2)}rem)`);
  for (let i = 0; i < 2; i++) { const px = SEL.PX[i] + round((1 - pin) * (i ? 30 : -30)), l = lit[i]; g.globalAlpha = pa; g.drawImage(L.pan[i][0], px, 6); if (l > 0.02) { g.globalAlpha = pa * l; g.drawImage(L.pan[i][1], px, 6); }
    selStyle('pn' + i, pa * (0.5 + 0.5 * l), `translateX(${((px - SEL.PX[i]) / 2.7).toFixed(2)}rem)`); }
  g.globalAlpha = 1; selStyle('selk', pa, '');
  /* who holds which hero */
  if (out < 0) for (let i = 0; i < 2; i++) { if (!pos[i]) continue; const who = twoP ? [0, 1].filter(p => SEL.pick[p] === i) : SEL.pick[0] === i ? [-1] : [], y0 = pos[i][1] - 122 + round(sin(t * 3.2 + i) * 1.5);
    who.forEach((p, n) => { const x = pos[i][0] + (who.length > 1 ? (n ? 8 : -8) : 0) - 4, rd = p >= 0 && SEL.ready[p]; g.globalAlpha = clamp(tin / 0.5, 0, 1);
      if (p < 0) { for (let k = 0; k < 4; k++) F(x + k, y0 + 6 + k, 9 - k * 2, 1, k ? '#ffd27a' : '#fff0c0'); F(x, y0 + 5, 9, 1, '#5a3c10'); return; }
      F(x - 1, y0 - 1, 11, 9, '#020104'); F(x, y0 + 8, 9, 2, '#020104'); F(x + 2, y0 + 10, 5, 1, '#020104'); F(x, y0, 9, 8, rd ? '#ffd27a' : '#2a2030'); F(x + 1, y0 + 8, 7, 1, rd ? '#e0a830' : '#2a2030'); F(x + 3, y0 + 9, 3, 1, rd ? '#e0a830' : '#2a2030'); F(x, y0, 9, 1, rd ? '#fff4c8' : '#8a7a90');
      const ink = rd ? '#3a1404' : '#e8d8c8'; if (p) { F(x + 2, y0 + 2, 1, 5, ink); F(x + 6, y0 + 2, 1, 5, ink); F(x + 1, y0 + 2, 7, 1, ink); F(x + 1, y0 + 6, 7, 1, ink); } else { F(x + 4, y0 + 2, 1, 5, ink); F(x + 3, y0 + 2, 3, 1, ink); F(x + 3, y0 + 6, 3, 1, ink); }
      if (rd) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25 + 0.25 * sin(t * 6 + p); F(x - 3, y0 + 4, 15, 1, '#ffd27a'); F(x + 4, y0 - 3, 1, 15, '#ffd27a'); g.globalCompositeOperation = 'source-over'; } }); g.globalAlpha = 1; }
  /* transitions: the chapel fading up, the pulse of a new choice, the burst of an oath sworn */
  for (let i = 0; i < 2; i++) if (SEL.pul[i] > 0.02 && pos[i] && tin > 0.3) { const p = SEL.pul[i], w = round(3 + (1 - p) * 30); g.globalCompositeOperation = 'lighter'; g.globalAlpha = p * p * 0.5; F(pos[i][0] - w, 0, w * 2, pos[i][1] + 4, `rgb(${CLS[i].col})`); g.globalAlpha = p * 0.8; F(pos[i][0] - w - 1, 0, 1, pos[i][1] + 4, '#fff0d8'); F(pos[i][0] + w, 0, 1, pos[i][1] + 4, '#fff0d8'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (out >= 0) { const e = out - 0.35; if (e >= 0) { const c = on(0) && on(1) ? '255,150,90' : CLS[on(1) ? 1 : 0].col; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${c},${(0.85 * exp(-e * 6)).toFixed(3)})`; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(255,255,255,${(0.7 * exp(-e * 16)).toFixed(3)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    const k = clamp((out - 0.55) / 0.3, 0, 1); if (k > 0) { g.fillStyle = `rgba(0,0,0,${k.toFixed(3)})`; g.fillRect(0, 0, W, H); } if (out > 0.88) selGo(); }
  const fi = clamp(1 - tin / 0.55, 0, 1); if (fi > 0) { g.fillStyle = `rgba(0,0,0,${(fi * fi).toFixed(3)})`; g.fillRect(0, 0, W, H); }
}
function selCandle(x, y, t, seed) { const f = sin(t * 17 + seed) * sin(t * 7.3 + seed * 2), dx = f > 0.5 ? 1 : f < -0.6 ? -1 : 0; x = round(x); g.fillStyle = '#ff8a3a'; g.fillRect(x - 1, y - 2, 3, 2); g.fillRect(x + dx, y - 4, 1, 2); g.fillStyle = '#fff0b0'; g.fillRect(x, y - 2, 1, 2); glow(x, y - 2, 9, 'rgba(255,170,80,0.9)', 0.28 + 0.08 * f); }
/* weapon trails and sparks caught from the boxed heroes, plus the select screen's own slam and oath bursts */
function selFx(dt, pos) {
  g.globalCompositeOperation = 'lighter';
  SEL.ha = SEL.ha.filter(a => (a.life -= dt) > 0); for (const a of SEL.ha) { const i = SEL.dh.indexOf(a.own), p = pos[i]; if (!p) continue; const u = 1 - a.life / a.max, n = 48, C = CLS[i];
    for (let k = 0; k <= n; k++) { const q = k / n, ang = a.a0 + (a.a1 - a.a0) * q; if (q > u * 3 + 0.35) break; g.globalAlpha = (1 - u) * (0.15 + 0.85 * q * q); g.fillStyle = q > 0.75 ? '#ffffff' : C.hi; const s = (a.wide ? 4 : 3) - (q < 0.4 ? 1 : 0); for (const rr of [a.r * 2, a.r * 2 - 5]) g.fillRect(round(p[0] + (a.f || 1) * cos(ang) * rr - s / 2), round(p[1] - 54 + sin(ang) * rr - s / 2), s, s); } }
  SEL.hp = SEL.hp.filter(q => (q.life -= dt) > 0); for (const q of SEL.hp) { const i = SEL.dh.indexOf(q.own), p = pos[i]; if (!p) continue; q.vy += (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; const s = (q.s || 1) * 2; g.globalAlpha = clamp(q.life / q.max * 1.6, 0, 1) * (0.3 + 0.7 * SEL.lit[i]); g.fillStyle = q.c; g.fillRect(round(p[0] + (q.x - q.own.hx) * 2), round(p[1] + (q.y - GY) * 2 - s), s, s); }
  SEL.hfx = SEL.hfx.filter(f => time - f.t < 0.9); for (const f of SEL.hfx) { const p = pos[f.i]; if (!p) continue; const e = time - f.t, C = CLS[f.i], big = f.k === 2, d = f.i ? -1 : 1, cx = p[0] + (big ? 0 : d * 62), cy = p[1] + 3, life = big ? 0.9 : 0.5, a = clamp(1 - e / life, 0, 1), rr = (big ? 30 : 12) + e * (big ? 420 : 150), nr = big ? 56 : 26;
    for (let k = 0; k < nr; k++) { const an = k / nr * PI * 2; g.globalAlpha = a * a; g.fillStyle = k & 1 ? C.hi : '#fff4d8'; g.fillRect(round(cx + cos(an) * rr), round(cy + sin(an) * rr * 0.24), 2, big ? 2 : 1); }
    for (let k = 0; k < (big ? 44 : 14); k++) { const an = -PI * hash(k, f.i + 5), v = (big ? 90 : 50) + hash(k, 6) * (big ? 260 : 110), x = cx + cos(an) * v * e, y = cy - 4 + sin(an) * v * e + (f.i ? -40 : 260) * e * e, s = big && k % 4 === 0 ? 2 : 1; g.globalAlpha = a; g.fillStyle = f.i ? (k & 1 ? '#fff0c0' : '#ffc850') : (k % 3 ? '#e02a2a' : '#ffb080'); g.fillRect(round(x), round(y), s, s + (!f.i && e > 0.2 ? 1 : 0)); }
    if (big && f.i) { const w = round(26 * a * a) + 2; g.globalAlpha = a * 0.7; g.fillStyle = '#ffe9a8'; g.fillRect(cx - w, 0, w * 2, cy); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.fillRect(cx - (w >> 1), 0, w, cy); }
    if (big && !f.i) for (let k = 0; k < 9; k++) { const x = cx + (hash(k, 91) - 0.5) * 70, hgt = round((30 + hash(k, 92) * 70) * min(1, e * 5) * a); g.globalAlpha = a * 0.8; g.fillStyle = k & 1 ? '#ff7a3a' : '#d0281e'; g.fillRect(round(x), cy - hgt, 2, hgt); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
/* ---------- hooks ---------- */
const mkHero0 = mkHero, advance0 = advance;
mkHero = function (i) { const h = mkHero0(i); h.slot = i; h.id = SEL.pick[i] ?? i; return h; };
advance = function () { if (state === 'title') return selOpen(); if (state === 'select') { if (SEL.just) return; if (SEL.out >= 0) return selConfirm(); if (SEL.px != null) { const i = SEL.px < 0.5 ? 0 : 1; SEL.px = null; if (SEL.pick[0] !== i && !SEL.ready[0]) { SEL.pick[0] = i; selTick(i); selDom(); return; } } if (!twoP) selConfirm(); return; } advance0(); };
addEventListener('pointerdown', e => { SEL.px = e.target === cv ? e.offsetX / cv.clientWidth : null; }, true);
addEventListener('keydown', e => { if (e.repeat || state !== 'select') return; if (SEL.just) { SEL.just = false; return; } selKey(e.code); });
addEventListener('pointerup', () => { SEL.just = false; });
{ const r0 = render; render = function () { if (state === 'select') drawSel(); else r0(); }; }
setTimeout(selWarm, 700);
