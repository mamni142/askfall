/* Askfall: the hero select. A ruined crypt chapel seen straight on, all of it pixel art on the 480x270 canvas: the far wall
   with the rose window of the red ring, hooded saints and two deep side arches; a mid layer of piers, ribs, gargoyles, torn
   banners and swinging censers; the two daises; and a foreground of thorns, bones and candles. Each layer is painted once
   (base stone plus "lit" copies in fire, blood and gold ramps, faded in where light falls) and drifts in parallax.
   The heroes are the game's own drawHero/updHero, boxed in so nothing leaks into the real game. All text uses the bitmap
   fonts of js/hud.js; there is no DOM text here. */
const STONE = ['#030206', '#07050c', '#0c0912', '#120e1a', '#1a1422', '#231a2c', '#2e2236', '#3a2c42', '#48384e', '#5a485e', '#70606e', '#8c7c86', '#b0a2a6'];
const SELR = {
  fire: ['#070304', '#120606', '#1e0a08', '#2e100a', '#44180c', '#5e2410', '#7c3414', '#9c4818', '#bc6220', '#d8822c', '#eca544', '#f8c868', '#ffe9a8'],
  blood: ['#060204', '#0e0306', '#18050a', '#26070e', '#380a12', '#4e0e16', '#68121a', '#861820', '#a62028', '#c42e30', '#dc4a3c', '#f07250', '#ffa878'],
  gold: ['#060508', '#0e0c0e', '#181416', '#241e1e', '#342a26', '#483a2e', '#5e4e38', '#786644', '#948052', '#b29c64', '#d0ba7c', '#e8d69a', '#fff4c8'] };
const SEL = { bg: null, pick: [0, 1], ready: [false, false], dh: [], just: false, t0: 0, px: null, NX: [160, 320], M: 20, M2: 30, FOOT: 203, PX: [4, 398],
  lit: [0, 0], pul: [0, 0], was: [0, 0], selT: [-9, -9], beam0: [240, 240], wing: -9, cam: 0, kick: 0, fl: 0, out: -1, shk: 0, last: 0, hp: [], ha: [], hfx: [], L: null, steps: null, bolt: -9, boltN: -1 };
const CLS = [
  { name: 'KRIGAREN', kind: 'TVÅHANDSSVÄRD · VREDE', st: [9, 6, 7, 3], col: '255,60,40', ink: '#f04a36', hi: '#ff7a3a', lo: '#8a1a1c', field: '#2a060a', el: ['#ff9a5a', '#e02a2a', '#7a1030', '#b03cff'] },
  { name: 'PALADINEN', kind: 'HAMMARE OCH SKÖLD · LJUS', st: [6, 4, 8, 8], col: '255,205,110', ink: '#ffe08a', hi: '#ffe08a', lo: '#8a6a24', field: '#0e1430', el: ['#ffffff', '#fff0b0', '#ffc850', '#e0a030'] }];
const SELATTR = ['STYRKA', 'SMIDIGHET', 'LIVSKRAFT', 'ENERGI'];
const SELBMP = {
  sword: ['....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '..#####..', '....#....', '....#....', '...###...'],
  hammer: ['.#######.', '.#######.', '.#######.', '.#######.', '....#....', '....#....', '....#....', '....#....', '....#....', '....#....', '...###...'],
  skull: ['..#####..', '.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '.#.#.#.#.', '.#.#.#.#.'],
  garg: ['......##....', '.#...####...', '###..#####..', '###########.', '.###########', '..#########.', '...##.###...', '..##...#....'],
  bat: [['#...#', '.###.', '..#..'], ['.....', '#####', '.#.#.']],
  t: [[['...#...', '...#...', '..###..', '.#####.', '.#####.', '.#####.', '..###..'], ['...####', '....###', '...#.##', '..#...#', '.#.....', '#......', '.......'], ['...#...', '..##...', '..###..', '.##.##.', '.#...#.', '.##.##.', '..###..']],
    [['.#####.', '.#####.', '.#####.', '...#...', '...#...', '...#...', '...#...'], ['#######', '#######', '#######', '#######', '.#####.', '..###..', '...#...'], ['...#...', '.#...#.', '..###..', '#.###.#', '..###..', '.#...#.', '...#...']]] };
/* bitmap text from js/hud.js (loaded after this file, present at run time); cx draws into another canvas */
function selTxt(big, s, x, y, col, al, st, sc, cx) { const k = g; if (cx) g = cx; try { hfText(big ? HF5 : HF3, s, round(x), round(y), col, al || 0, st || 0, 0, sc || 1); } catch (e) { } g = k; }

/* ---------- building the chapel (once, in steps so the title screen never hitches) ---------- */
function selSteps() {
  const M = SEL.M, LW = W + M * 2, HX = SEL.NX, L = SEL.L = { cand: [] }, A = {}, ops = { far: [], mid: [], stage: [] };
  const B4 = (x, y) => BAYER[(x & 3) + (y & 3) * 4] / 16;
  const arch = (dx, y, hw, sp) => y >= sp ? abs(dx) < hw : hypot(abs(dx) + hw, y - sp) < 2 * hw;
  const wall = (x, y, bw, bh, base) => { const row = floor(y / bh), X = x + 520 + (row & 1) * (bw >> 1), bx = X % bw, by = y % bh; if (by === 0 || bx === 0) return base * 0.42; return base + hash(floor(X / bw), row + bw) * 0.06 + (by === 1 ? 0.03 : 0) + (bx === 1 ? 0.012 : 0) - (by === bh - 1 ? 0.02 : 0); };
  /* the rose: the red ring at the heart, eight petals, foils between their tips; null where the tracery is stone */
  const rose = (dx, dy) => { const r = hypot(dx, dy), a = Math.atan2(dy, dx), k = ((a / PI * 4) % 1 + 1) % 1, ak = abs(k - 0.5), LEAD = '#08050a';
    if (r < 5.2) return '#05030a'; if (r < 6.5) return '#fff0b0'; if (r < 8) return '#ff9a3a'; if (r < 9) return LEAD;
    for (let j = 0; j < 8; j++) { const fa = (j + 0.5) * PI / 4, d = hypot(dx - cos(fa) * 21.5, dy - sin(fa) * 21.5); if (d < 3.2) return d > 2.3 ? LEAD : d < 1 ? '#fff0b0' : '#e0a830'; }
    if (r < 24.5) { const tip = r > 17 ? (r - 17) / 7.5 : 0, hw = 0.44 - tip * tip * 0.44; if (ak > 0.46 || r > 23.6) return ak < hw + 0.05 || r < 17 ? LEAD : null; if (ak > hw) return ak < hw + 0.045 ? LEAD : null;
      const pet = floor(a / PI * 4 + 8) & 1, cell = hash(floor(r / 4), floor(a * 5) + 9); if (abs(r % 5 - 2.5) > 2.1) return LEAD; return (pet ? ['#5a0a12', '#8c141a', '#b02420', '#d0442a'] : ['#74101a', '#a01c1e', '#c8341e', '#e8702c'])[clamp(floor(cell * 2 + (1 - r / 24) * 2.6), 0, 3)]; }
    return null; };
  const lanc = (id, x, y) => { const lx = x - (id ? 248.5 : 231.5), al = abs(lx), LEAD = '#08050a';
    if (!arch(lx - 1, y, 7.5, 112) || !arch(lx + 1, y, 7.5, 112) || !arch(lx, y - 1, 7.5, 112) || y > 158) return LEAD;
    if (!id) { if ((al < 1 && y >= 124 && y <= 152) || (al < 4 && (y === 127 || y === 128)) || (al < 2 && y >= 121 && y <= 123)) return '#f4eee0'; } else if ((al < 4 && y >= 121 && y <= 127) || (al < 1 && y > 127 && y <= 152)) return '#fff4c8';
    if ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) return LEAD;
    return (id ? ['#5a3c0c', '#7e5a14', '#a27a20', '#c49c34', '#e0be58'] : ['#4a0810', '#6a0c14', '#8c141a', '#b02420', '#cc3c26'])[clamp(floor(hash(floor((x + y) / 6) + id * 31, floor((x - y + 600) / 6)) * 2.4 + (1 - abs(y - 132) / 34) * 2.8), 0, 4)]; };
  const saint = (dx, y, top, lt, sw) => { const hy = y - top; if (hy < 0 || hy > 54) return -1; const side = dx * lt > 0 ? 0.08 : -0.04;
    if (hy >= 48) return abs(dx) <= 9 ? (hy === 48 ? 0.4 : 0.24) : -1;
    if (hypot(dx, hy - 6) < 5.3) return abs(dx) < 2.2 && hy > 4 && hy < 9 ? 0.04 : 0.3 + side + (hy < 3 ? 0.06 : 0);
    if (hy >= 10) { const hw = 5 + min(3.5, (hy - 10) * 0.2); if (abs(dx) <= hw) { if (sw && abs(dx) < 1 && hy > 17) return 0.5; if (sw && abs(dx) < 4 && hy === 19) return 0.5; if (!sw && abs(dx) < 3 && hy > 16 && hy < 24) return 0.42; return 0.22 + side - ((dx + 12) % 3 === 0 ? 0.06 : 0) + (hy < 13 ? 0.05 : 0); } }
    return -1; };
  const far = (x, y) => {
    if (y >= 198) return 0.03;
    const dx = x - 240, adx = abs(dx);
    if (arch(dx, y, 46, 96)) {                                                         // the centre bay
      if (!arch(dx, y, 42, 96)) return arch(dx, y, 44, 96) ? 0.2 : 0.36;
      const rr = hypot(dx, y - 66); if (rr < 29) return rr >= 27.5 ? 0.2 : rr >= 24.5 ? 0.38 - (rr - 24.5) * 0.04 : rose(dx, y - 66) ? 9 : 0.27;
      for (const s of [-1, 1]) if (y < 160 && arch(dx - s * 8.5, y, 7.5, 112)) return 9;
      if (y < 162 && arch(dx, y, 19, 112)) return 0.3;
      for (const s of [-1, 1]) { const nx = dx - s * 32; if (y < 184 && arch(nx, y, 10.5, 126)) { const v = saint(nx, y, 128, -s, s < 0); return v >= 0 ? v : 0.05 + clamp((y - 150) / 60, 0, 1) * 0.04; } if (y < 186 && arch(nx, y, 12.5, 126)) return 0.31; }
      if (adx <= 20 && y >= 168 && y < 172) return y === 168 ? 0.52 : 0.34;
      if (adx <= 17 && y >= 172) return adx < 14 && y > 175 && y < 194 ? 0.13 + (hash(x, y) - 0.5) * 0.03 : 0.24;
      if (y >= 186) return y === 186 ? 0.34 : 0.2;
      return clamp((wall(x, y, 14, 7, 0.17) + (fbm(x * 0.07, y * 0.07) - 0.5) * 0.08) * (0.55 + 0.6 * y / 190), 0.03, 1); }
    for (const hx of HX) { const nx = x - hx, an = abs(nx); if (arch(nx, y, 36, 104)) {       // a deep side arch behind each hero: three receding arches and a slit of sky
      if (!arch(nx, y, 32, 104)) return 0.24 + (nx * (240 - hx) < 0 ? 0.09 : -0.05) + (arch(nx, y, 34, 104) ? -0.05 : 0.03) + (hash(x >> 1, y >> 2) - 0.5) * 0.04;
      if (y >= 186) return 0.05 + (y - 186) * 0.006 + (an < 12 ? 0.03 : 0);
      if (!arch(nx, y, 24, 100)) return 0.035 + wall(x, y, 14, 7, 0.03) * 0.5;
      if (!arch(nx, y, 22, 100)) return 0.12;
      if (!arch(nx, y, 15, 98)) return 0.07 + (fbm(x * 0.1, y * 0.1) - 0.5) * 0.03;
      if (!arch(nx, y, 13.5, 98)) return 0.16;
      if (y < 134 && arch(nx, y, 4, 92)) return 9;
      return 0.105 + (fbm(x * 0.1, y * 0.1) - 0.5) * 0.04 + (y > 160 ? 0.02 : 0); } }
    let v = wall(x, y, 26, 10, 0.16) + (fbm(x * 0.045 + 3, y * 0.06) - 0.5) * 0.11;
    v -= max(0, fbm(x * 0.09 + 7, y * 0.013) - 0.5) * 0.4;
    if (hash(floor((x + 520 + (floor(y / 10) & 1) * 13) / 26), floor(y / 10) + 99) > 0.93) v *= 0.45;
    v *= 0.42 + 0.78 * (y / 196); if (y >= 188) v = y === 188 ? 0.32 : 0.2;
    return clamp(v, 0.02, 1); };
  const AX = [-48, 240, 528], AR = 182.4, AY = 176.4, COL = [96, 384];
  const mid = (x, y) => {
    for (const cx of COL) { const dx = x - cx, a = abs(dx), lt = cx < 240 ? 1 : -1;
      if (y >= 48 && y < 52 && a <= 13) return y === 48 ? 0.38 : 0.22;
      if (y >= 52 && y < 64) { const hw = 8 + (63 - y) * 0.45; if (a <= hw) return 0.2 + 0.14 * max(0, 1 - (dx / hw - lt * 0.5) ** 2) + ((x + y * 2) % 5 === 0 ? -0.07 : 0) + (y === 52 ? 0.08 : 0); }
      if (y >= 64 && y < 184 && a <= 8) { const n = dx / 8.5; let v = 0.07 + 0.25 * max(0, 1 - (n - lt * 0.5) ** 2 * 1.1); const j = (y - 64) % 26; if (j === 0) v *= 0.45; else if (j === 1) v += 0.04; if (a === 3 || a === 8) v -= 0.05; if (a === 4) v += 0.03; return max(0.03, v + (hash(x, y) - 0.5) * 0.03 - max(0, fbm(x * 0.2, y * 0.05) - 0.62) * 0.4); }
      if (y >= 184 && y < 197) { const hw = y >= 192 ? 13 : y >= 188 ? 11 : 9; if (a <= hw) return (y === 184 || y === 188 || y === 192 ? 0.36 : 0.2) + lt * dx / hw * 0.07; } }
    if (y < 72) { const c = x < COL[0] ? AX[0] : x <= COL[1] ? AX[1] : AX[2], d = hypot(x - c, y - AY) - AR;
      if (d >= 0) { if (d < 8) { const q = Math.atan2(y - AY, x - c) * AR / 12; return (d < 1.3 ? 0.38 : d > 6.7 ? 0.13 : d > 3 && d < 4.2 ? 0.16 : 0.26) * (q - floor(q) < 0.09 ? 0.55 : 1) + (hash(x, y) - 0.5) * 0.03; }
        return wall(x, y + 3, 22, 9, 0.1) * (0.5 + 0.55 * y / 72); }
      for (const cx of COL) for (const [rr, cy] of [[70, 62], [118, 62]]) { const s = cx < 240 ? 1 : -1, dd = hypot(x - (cx + s * rr), y - cy) - rr; if ((x - cx) * s > 8 && (x - cx) * s < rr && abs(dd) < 1.6) return dd < -0.4 ? 0.3 : 0.17; } }   // vault ribs fanning from the capitals
    return -1; };
  const stage = (x, y) => {
    for (const hx of HX) { const a = abs(x - hx);
      if (y >= 198 && y <= 206 && a <= 34 + (y - 198) * 0.5) return (y === 198 ? 0.26 : 0.36) + hash(floor(a / 13) + hx, 7) * 0.05 - (a % 13 === 12 ? 0.12 : 0) + (hash(x, y) - 0.5) * 0.03;
      if (y >= 207 && y <= 211 && a <= 38) return y === 207 ? 0.52 : y === 209 && (x & 3) < 2 ? 0.1 : 0.2 - (a > 36 ? 0.06 : 0);
      if (y >= 212 && y <= 217 && a <= 44 + (y - 212) * 0.6) return (y === 212 ? 0.2 : 0.31) - (a % 15 === 14 ? 0.1 : 0) + (hash(x, y) - 0.5) * 0.03;
      if (y >= 218 && y <= 223 && a <= 48) return y === 218 ? 0.44 : 0.16 + (hash(x >> 2, y) - 0.5) * 0.04 - (hash(x >> 1, 9 + hx) > 0.9 ? 0.06 : 0); }
    if (y < 196) return -1;
    const py = y - 160, iz = floor(2400 / py / 5), o = (iz & 1) * 0.5, ix = floor((x - 240) / py * 60 / 22 + o);
    let v = 0.2 + hash(ix + 40, iz) * 0.08 + (fbm(x * 0.06, y * 0.12) - 0.5) * 0.07;
    if (floor(2400 / (py - 1) / 5) !== iz || floor((x - 241) / py * 60 / 22 + o) !== ix) v *= 0.45;
    if (hash(ix + 7, iz + 3) > 0.8) { const cr = fbm(x * 0.21 + ix, y * 0.21); if (abs(cr - 0.5) < 0.012) v *= 0.3; }      // cracked flags
    v *= 1.1 - 0.34 * (y - 196) / 74;
    v += exp(-abs(x - 240) / 26) * 0.12 * exp(-(y - 196) / 30);
    for (const hx of HX) if (y >= 224 && y < 228 && abs(x - hx) < 51) v *= 0.55;
    return clamp(v, 0.02, 1); };
  const field = fn => { const F = new Float32Array(LW * H); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < LW; x++) F[i++] = fn(x - M, y); return F; };
  const P = (k, x, y, w, h, c) => ops[k].push([x, y, w, h, c]), P2 = (k, x, y, w, h, c) => { P(k, x, y, w, h, c); P(k, W - x - w, y, w, h, c); };
  const S = (k, x, y, v) => { if (x >= -M && x < W + M && y >= 0 && y < H) A[k][y * LW + x + M] = v; }, S2 = (k, x, y, v) => { S(k, x, y, v); S(k, W - 1 - x, y, v); };
  const bake = k => { const F = A[k]; for (const o of ops[k]) for (let y = max(0, o[1]); y < min(H, o[1] + o[3]); y++) for (let x = max(-M, o[0]); x < min(W + M, o[0] + o[2]); x++) F[y * LW + x + M] = 9;
    const c = paint(LW, H, (x, y) => { const v = F[y * LW + x]; return v > 1 ? 0 : v; }, STONE), cx = c.getContext('2d'); for (const o of ops[k]) { cx.fillStyle = o[4]; cx.fillRect(o[0] + M, o[1], o[2], o[3]); } return c; };
  const spot = (x, y, cx, cy, rx, ry) => { const d = hypot((x - cx) / rx, (y - cy) / ry); return d >= 1 ? 0 : (1 - d) * (1 - d); };
  const Ffire = (x, y) => min(1, spot(x, y, 108, 160, 64, 80) + spot(x, y, 372, 160, 64, 80) + spot(x, y, 240, 166, 40, 40) * 0.8 + spot(x, y, 240, 236, 60, 34) * 0.9 + spot(x, y, 36, 250, 70, 40) * 0.7 + spot(x, y, 444, 250, 70, 40) * 0.7);
  const Fhero = i => (x, y) => spot(x, y, HX[i], 176, 92, 118);
  const lit = (k, F, ramp, gain) => { const V = A[k]; return paint(LW, H, (x, y) => { const v = V[y * LW + x]; if (v < 0 || v > 1) return -1; const f = F(x - M, y); if (f * 3.2 < B4(x, y) + 0.07) return -1; return clamp(v * (1 + gain * f) + 0.1 * f * f, 0, 1); }, ramp); };
  const cand = (k, x, y, h, f) => { P(k, x, y - h, 2, h, '#b0a088'); P(k, x + 1, y - h, 1, h, '#6e6258'); P(k, x, y - h, 2, 1, '#e8d8b0'); if (h > 3) P(k, x - 1, y - 2, 1, 2, '#8c8070'); L.cand.push([x + 1, y - h - 1, f]); };
  const skullAt = (k, x, y) => { P(k, x, y, 6, 4, '#8c8478'); P(k, x + 1, y - 1, 4, 1, '#b0a698'); P(k, x + 1, y + 1, 1, 2, '#120e1a'); P(k, x + 4, y + 1, 1, 2, '#120e1a'); P(k, x + 1, y + 4, 4, 1, '#5a5048'); };
  const GL = [], gmask = col => { const c = mk(LW, H), x = c.getContext('2d'); x.fillStyle = col; for (const p of GL) x.fillRect(p[0] + M, p[1], 1, 1); return c; };
  const decor = () => {
    for (let y = 36; y < 96; y++) for (let x = 210; x < 271; x++) { const c = hypot(x - 240, y - 66) < 24.5 ? rose(x - 240, y - 66) : null; if (c) { P('far', x, y, 1, 1, c); if (c !== '#08050a' && c !== '#05030a') GL.push([x, y]); } }
    for (let y = 98; y < 160; y++) for (let x = 222; x < 259; x++) for (const s of [-1, 1]) if (arch(x - 240 - s * 8.5, y, 7.5, 112)) { const c = lanc(s < 0 ? 0 : 1, x, y); P('far', x, y, 1, 1, c); if (c !== '#08050a') GL.push([x, y]); }
    for (const hx of HX) for (let y = 84; y < 134; y++) for (let x = hx - 4; x < hx + 4; x++) if (arch(x - hx, y, 4, 92)) { const ld = (x + y) % 5 === 0 || x === hx; P('far', x, y, 1, 1, ld ? '#0a0810' : y < 100 ? '#1c2444' : '#141a34'); if (!ld) GL.push([x, y]); }
    P('far', 232, 168, 17, 22, '#2c060c'); P('far', 232, 168, 1, 22, '#1a0408'); P('far', 248, 168, 1, 22, '#44101a'); P('far', 232, 187, 17, 1, '#8a6a24'); P('far', 240, 173, 1, 10, '#8a6a24'); P('far', 237, 176, 7, 1, '#8a6a24'); for (let x = 232; x < 249; x += 2) P('far', x, 190, 1, 2, '#5a4418');
    for (const [x, h] of [[222, 6], [226, 10], [252, 9], [256, 5], [247, 4]]) cand('far', x, 168, h, 0.35); skullAt('far', 237, 163);
    for (const s of [0, 1]) for (const [x, h] of [[200, 4], [215, 6]]) cand('far', s ? W - x - 2 : x, 176, h, 0.35);
    /* gargoyles under the capitals, cobwebs in the springing, iron for the banners */
    SELBMP.garg.forEach((r, j) => { for (let p = 0; p < r.length; p++) if (r[p] === '#') S2('mid', 104 + p, 66 + j, j < 2 ? 0.34 : j > 5 ? 0.1 : 0.22 - (p % 3 === 0 ? 0.05 : 0)); }); S2('mid', 113, 69, 0.02);
    for (let k = 0; k < 5; k++) { const a = -0.25 - k * 0.3; for (let r = 3; r < 20 - k; r++) if ((r + k) % 3) S2('mid', round(105 + cos(a) * r), round(64 + sin(a) * r), 0.3); } for (const r of [8, 14]) for (let a = -0.25; a > -1.45; a -= 0.07) if (hash(round(a * 50), r) > 0.3) S2('mid', round(105 + cos(a) * (r - sin((a + 0.25) * 10.5) * 1.5)), round(64 + sin(a) * (r - sin((a + 0.25) * 10.5) * 1.5)), 0.26);
    P2('mid', 122, 22, 22, 1, '#2a2432'); P2('mid', 122, 23, 22, 1, '#08060a'); P2('mid', 121, 21, 2, 4, '#1a1620'); P2('mid', 143, 21, 2, 4, '#1a1620');
    /* braziers by the piers, bones and wax on the flags, blood by the warrior's steps, thorn roots through the paving */
    for (const s of [0, 1]) { const q = (x, y, w, h, c) => P('stage', s ? W - x - w : x, y, w, h, c); q(101, 171, 15, 1, '#5a4a58'); q(102, 172, 13, 3, '#15121a'); q(103, 175, 11, 1, '#0a080e'); q(104, 172, 1, 3, '#2e2836'); q(107, 176, 3, 16, '#15121a'); q(108, 176, 1, 16, '#2e2836'); for (let k = 0; k < 6; k++) { q(106 - k, 192 + k, 2, 1, '#15121a'); q(110 + k, 192 + k, 2, 1, '#15121a'); } q(103, 170, 11, 1, '#c8501c'); q(105, 170, 3, 1, '#ffae5c'); q(110, 170, 1, 1, '#ffd27a'); }
    for (const [x, y] of [[224, 240], [232, 236], [241, 239], [250, 235], [256, 241], [236, 243], [246, 244], [228, 246], [253, 247]]) skullAt('stage', x, y);
    for (const [x, y, w] of [[220, 249, 14], [243, 250, 16], [231, 233, 9]]) { P('stage', x, y, w, 2, '#8c8478'); P('stage', x, y, w, 1, '#b0a698'); P('stage', x - 1, y - 1, 2, 4, '#a89c8c'); P('stage', x + w - 1, y - 1, 2, 4, '#a89c8c'); }
    for (const [x, y, h] of [[229, 236, 9], [238, 233, 13], [247, 236, 7], [258, 243, 6], [221, 244, 5]]) cand('stage', x, y, h, 1);
    for (const s of [0, 1]) for (const [x, y, h] of [[114, 230, 7], [119, 233, 4], [205, 228, 6], [22, 252, 9], [30, 256, 6], [40, 250, 12], [50, 257, 5]]) cand('stage', s ? W - x - 2 : x, y, h, 1);
    for (const [x, y, w] of [[126, 224, 9], [140, 229, 5], [151, 225, 3], [118, 221, 4], [172, 226, 7], [133, 234, 3]]) { P('stage', x, y, w, 2, '#5a0810'); P('stage', x + 1, y, max(1, w - 3), 1, '#8a0e16'); } for (const [x, y, h] of [[131, 208, 4], [149, 207, 5], [170, 208, 3], [139, 219, 5], [163, 219, 4]]) { P('stage', x, y, 1, h, '#8a0e16'); P('stage', x, y + h, 1, 1, '#c8141e'); }
    for (const [x, y, w] of [[304, 232, 3], [338, 229, 2], [196, 219, 3], [283, 222, 2], [88, 236, 4], [392, 240, 3]]) { P('stage', x, y, w, 2, '#2e2236'); P('stage', x, y, w, 1, '#48384e'); P('stage', x, y + 2, w + 1, 1, '#07050c'); } };
  const shaft = i => { const c = mk(LW, H), x = c.getContext('2d'), cl = 240 + (i ? 6 : -6), hx = HX[i], a0 = i ? hx - 30 : hx - 40, a1 = i ? hx + 40 : hx + 30; x.fillStyle = i ? '#ffe9a8' : '#ff5a3c';
    for (let y = 68; y < 222; y++) { const t = (y - 68) / 154, xl = cl - 8 + (a0 - cl + 8) * t, xr = cl + 8 + (a1 - cl - 8) * t; for (let p = floor(xl); p <= xr; p++) { const u = (p - xl) / (xr - xl); if (u < 0 || u > 1) continue; if ((0.6 - 0.34 * t) * (1 - (2 * u - 1) ** 2) * (0.72 + 0.45 * sin(u * 13 + i * 2)) > B4(p, y) * 0.9 + 0.08) x.fillRect(p + M, y, 1, 1); } } return c; };
  const fog = () => { const fw = 256, fh = 44, c = mk(fw, fh), x = c.getContext('2d'); x.fillStyle = '#3a3048'; for (let y = 0; y < fh; y++) for (let p = 0; p < fw; p++) { const u = p / fw, n = fbm(p * 0.035, y * 0.11) * (1 - u) + fbm((p - fw) * 0.035, y * 0.11) * u; if ((n * 1.7 - 0.5) * sin(PI * y / fh) > B4(p, y) * 0.8 + 0.1) x.fillRect(p, y, 1, 1); } return c; };
  const vine = (F, pts, c0, c1) => { for (let j = 0; j < pts.length - 1; j++) { const [x0, y0] = pts[j], [x1, y1] = pts[j + 1], n = ceilN(hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const x = round(x0 + (x1 - x0) * k / n), y = round(y0 + (y1 - y0) * k / n); F(x, y, 2, 2, c0); F(x, y, 1, 1, c1); if ((k + j * 3) % 5 === 0) { const d = (k + j) & 1 ? 1 : -1; F(x + d * 2, y - 1, 1, 1, c1); F(x + d * 3, y - 2, 1, 1, c0); } } } }, ceilN = v => max(1, Math.ceil(v));
  const front = () => { const M2 = SEL.M2, c = mk(W + M2 * 2, 84), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px + M2, py - 186, w, h); };
    for (const s of [0, 1]) { const q = (px, py, w, h, col) => F(s ? W - px - w : px, py, w, h, col), V = pts => vine(q, pts, '#0c120c', '#2a3a24');
      V([[-20, 268], [4, 252], [10, 236], [24, 226], [30, 210], [44, 204], [52, 192]]); V([[10, 236], [-6, 222], [2, 206], [-4, 196]]); V([[-10, 270], [26, 262], [48, 266], [70, 256], [92, 262], [108, 254]]); V([[70, 256], [78, 244], [90, 240]]); V([[24, 226], [40, 228], [54, 222]]);
      for (const [rx, ry] of [[52, 191], [90, 239], [-4, 195], [108, 253], [54, 221]]) { q(rx - 1, ry - 1, 4, 3, '#7a0c14'); q(rx, ry - 2, 2, 5, '#7a0c14'); q(rx, ry - 1, 2, 2, '#d0281e'); q(rx, ry - 1, 1, 1, '#ff8a6a'); }
      q(-30, 262, 70, 8, '#040307'); q(-30, 262, 70, 1, '#1c1624'); q(4, 258, 14, 4, '#040307'); q(4, 258, 14, 1, '#231a2c'); }
    return c; };
  const banner = (i, lit2) => { const bw = 14, bh = 46, c = mk(bw + 8, bh), x = c.getContext('2d'), R0 = i ? ['#070a1c', '#0e1430', '#18204a', '#243068', '#e0be58'] : ['#16040a', '#2c060c', '#4a0a12', '#6e1018', '#d8b46a'], bmp = i ? SELBMP.hammer : SELBMP.sword;
    for (let y = 0; y < bh; y++) for (let p = 0; p < bw; p++) { const rag = y > bh - 14 && hash(p >> 1, i + 3) * 14 < y - (bh - 14), tear = hash(p >> 1, (y >> 1) + i * 9) > 0.92 && y > 10 || hash(p, y + i * 40) > 0.98; if (rag || tear) continue; const fold = sin(p * 1.05 + i) * 0.5 + 0.5, trim = y < 2 || y === 4; let k = fold > 0.72 ? 2 : fold > 0.3 ? 1 : 0; if (lit2) k++; if (p === 0 || p === bw - 1) k = max(0, k - 1); x.fillStyle = trim ? R0[4] : R0[min(3, k)]; x.globalAlpha = trim ? (lit2 ? 0.9 : 0.5) : 1; x.fillRect(p + 4, y, 1, 1); }
    x.globalAlpha = lit2 ? 1 : 0.6; x.fillStyle = R0[4]; bmp.forEach((r, y) => { for (let p = 0; p < r.length; p++) if (r[p] === '#') x.fillRect(6 + p, 9 + y * 2, 1, 2); }); x.globalAlpha = 1; return c; };
  /* a slab of carved stone with a bevel, chisel marks, iron corners and rivets */
  const slab = (w, h, top, gable) => paint(w, h, (x, y) => { const cx = (w - 1) / 2, g2 = gable ? max(0, round(abs(x - cx) * 0.3) - 2) : 0, y0 = top + g2, e = min(x, w - 1 - x, y - y0, h - 1 - y); if (y < y0 || e < 0) return -1; if (e === 0) return 0.02;
    if (e < 4) return (x < 4 || y - y0 < 4 ? (e === 1 ? 0.5 : 0.34) : e === 1 ? 0.1 : 0.17) + (hash(x, y) - 0.5) * 0.06; if (e === 4) return 0.03; return 0.085 + (fbm(x * 0.15, y * 0.15) - 0.5) * 0.05 + (hash(x >> 1, y) > 0.94 ? 0.03 : 0) + (e === 5 ? -0.03 : 0); }, STONE);
  const iron = (F, w, y0, h) => { for (const [cx2, cy, sx, sy] of [[0, y0, 1, 1], [w - 1, y0, -1, 1], [0, h - 1, 1, -1], [w - 1, h - 1, -1, -1]]) { for (let k = 0; k < 9; k++) { F(cx2 + sx * k - (sx < 0 ? 0 : 0), cy, 1, 1, '#15121a'); F(cx2, cy + sy * k, 1, 1, '#15121a'); F(cx2 + sx * k, cy + sy, 1, 1, k < 7 ? '#2e2836' : '#15121a'); F(cx2 + sx, cy + sy * k, 1, 1, k < 7 ? '#2e2836' : '#15121a'); } F(cx2 + sx * 2, cy + sy * 2, 2, 2, '#0a080e'); F(cx2 + sx * 2 + (sx < 0 ? 1 : 0), cy + sy * 2 + (sy < 0 ? 1 : 0), 1, 1, '#8c7c86'); F(cx2 + sx * 7, cy + sy, 1, 1, '#8c7c86'); F(cx2 + sx, cy + sy * 7, 1, 1, '#8c7c86'); } };
  const panel = (i, on) => { const C = CLS[i], pw = 78, ph = 196, c = mk(pw, ph), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); }, bit = (b, px, py, col) => b.forEach((r, y) => { for (let p = 0; p < r.length; p++) if (r[p] === '#') F(px + p, py + y, 1, 1, col); });
    const tr = on ? '#c8963c' : '#6a5230', tr2 = on ? '#6a4a1c' : '#3a2c1c', acc = on ? C.hi : C.lo, tx = on ? '#e8d8c0' : '#a8989a', K = '#020104';
    for (const cx2 of [16, pw - 17]) for (let y = 0; y < 30; y++) { F(cx2, y, 1, 1, '#1c1824'); if (y % 4 === 0) F(cx2 - 1, y, 3, 1, '#3a3442'); }
    x.drawImage(slab(pw, ph - 8, 22, 1), 0, 0); iron(F, pw, 33, ph - 8);
    for (let k = 0; k < 4; k++) F(6, 40 + k * 8, pw - 12, 8, `rgba(${C.col},${(on ? 0.07 : 0.03) * (1 - k / 4)})`);
    bit(SELBMP.skull, 35, 14, '#020104'); bit(SELBMP.skull.map(r => r), 34, 13, on ? '#d8d0b8' : '#8a8474'); F(37, 16, 2, 2, '#0a0408'); F(40, 16, 2, 2, '#0a0408'); F(39, 18, 1, 1, '#0a0408');
    for (let dy = -9; dy <= 9; dy++) for (let dx = -9; dx <= 9; dx++) { const r = hypot(dx, dy); if (r > 9.4) continue; F(39 + dx, 36 + dy, 1, 1, r > 8.3 ? K : r > 6.6 ? (dy < -1 ? (on ? '#e8c060' : tr) : tr2) : r > 5.9 ? K : C.field); }
    bit((i ? SELBMP.hammer : SELBMP.sword).slice(1, 10), 35, 32, on ? '#f4e6c8' : '#9a8c7c');
    const div = y => { F(9, y, pw - 18, 1, K); F(9, y + 1, pw - 18, 1, tr2); F(pw / 2 - 3, y - 1, 6, 4, K); F(pw / 2 - 2, y, 4, 2, tr); F(pw / 2 - 1, y, 2, 2, acc); F(8, y, 2, 2, tr); F(pw - 10, y, 2, 2, tr); };
    div(62); div(119); div(172);
    C.st.forEach((v, r) => { const y = 68 + r * 13; selTxt(0, SELATTR[r], 9, y, tx, 0, 0, 1, x); selTxt(0, String(v), pw - 9, y, on ? '#fff0c8' : '#b8a890', 2, 0, 1, x); F(8, y + 6, 62, 5, K);
      for (let k = 0; k < 10; k++) { const px = 9 + k * 6, f = k < v; F(px, y + 7, 5, 3, f ? acc : '#17121c'); if (f) { F(px, y + 7, 5, 1, on ? '#fff0c8' : C.hi); F(px, y + 9, 5, 1, C.lo); } else F(px, y + 7, 5, 1, '#0a080e'); } });
    selTxt(0, 'TALANGVÄGAR', pw / 2, 125, on ? '#d8b060' : '#8a7448', 1, 0, 1, x);
    for (let r = 0; r < 3; r++) { const y = 133 + r * 13, br = typeof TAL !== 'undefined' && TAL[i] && TAL[i][r]; F(7, y, 11, 11, K); F(8, y + 1, 9, 9, tr2); F(9, y + 2, 7, 7, on ? C.field : '#0c0a10'); F(8, y + 1, 9, 1, tr); bit(SELBMP.t[i][r], 9, y + 2, acc); if (br) selTxt(1, br.n, 21, y + 2, on ? (i ? '#f0dca0' : '#f0a890') : '#a09090', 0, 0, 1, x); }
    /* wax seal with ribbons, and what clings to the stone: blood for the warrior, a spray of thorns for both */
    F(33, 181, 3, 12, i ? '#18204a' : '#4a0a12'); F(42, 181, 3, 14, i ? '#243068' : '#6e1018'); for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const r = hypot(dx, dy); if (r < 5.5) F(39 + dx, 180 + dy, 1, 1, r > 4.6 ? '#3a060a' : dx + dy < -3 ? '#e04a3a' : r > 3 ? '#8a0e16' : '#b01420'); } F(38, 178, 3, 1, '#3a060a'); F(39, 177, 1, 5, '#3a060a');
    if (!i) for (const [bx, bl] of [[12, 9], [13, 5], [27, 13], [52, 7], [61, 16], [62, 8], [68, 5]]) { F(bx, 36, 1, bl, '#8a0e16'); F(bx, 36 + bl, 1, 1, '#c8141e'); if (bl > 8) F(bx + 1, 37, 1, bl >> 1, '#5a0810'); }
    const q = (px, py, w, h, col) => F(i ? pw - px - w : px, py, w, h, col); vine(q, [[-2, 190], [3, 176], [1, 160], [5, 146], [2, 134]], '#0c120c', '#2a3a24'); vine(q, [[3, 176], [10, 184], [22, 187]], '#0c120c', '#2a3a24'); q(1, 132, 3, 3, '#7a0c14'); q(2, 132, 1, 2, '#d0281e'); q(22, 185, 3, 3, '#7a0c14'); q(23, 185, 1, 2, '#d0281e');
    return c; };
  const plate = () => { const pw = 200, c = mk(pw, 30), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    for (const cx2 of [28, pw - 29]) for (let y = 0; y < 6; y++) { F(cx2, y, 1, 1, '#1c1824'); if (y % 4 === 0) F(cx2 - 1, y, 3, 1, '#3a3442'); }
    x.drawImage(slab(pw, 26, 3, 0), 0, 0); iron(F, pw, 3, 26); for (const px of [14, pw - 17]) { F(px, 13, 3, 3, '#c02a24'); F(px + 1, 12, 1, 5, '#c02a24'); F(px + 1, 14, 1, 1, '#ffb080'); }
    for (const [bx, bl] of [[40, 3], [77, 4], [121, 2], [158, 4]]) F(bx, 26, 1, bl, '#8a0e16');
    selTxt(1, 'VÄLJ DIN HJÄLTE', pw / 2, 9, '#ecdcc8', 1, 0, 2, x); return c; };
  const plaque = (i, on) => { const C = CLS[i], pw = 110, c = mk(pw, 34), x = c.getContext('2d'), F = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    x.drawImage(slab(pw, 23, 0, 0), 0, 0); iron(F, pw, 0, 23); selTxt(1, C.name, pw / 2, 5, on ? C.ink : (i ? '#a89460' : '#a05048'), 1, on ? (i ? 2 : 1) : 0, 2, x); selTxt(0, C.kind, pw / 2, 27, on ? '#e8d8c0' : '#a8989c', 1, 0, 1, x); return c; };
  const wings = () => { const c = mk(120, 70), x = c.getContext('2d'); for (const s of [-1, 1]) for (let f = 0; f < 7; f++) { const a = -0.15 - f * 0.2, len = 54 - f * 5; for (let r = 6; r < len; r++) { const bend = r * r * 0.0035, px = 60 + s * (cos(a) * r), py = 62 + sin(a) * r + bend, w = r > len - 6 ? 1 : 3; x.fillStyle = r > len - 10 ? '#ffc850' : (r + f) % 5 === 0 ? '#ffe9a8' : '#ffffff'; x.globalAlpha = 0.9 - f * 0.06; x.fillRect(round(px), round(py), 1, w); } } return c; };
  const shadow = () => { const c = mk(60, 9), x = c.getContext('2d'); x.fillStyle = '#020104'; for (let y = 0; y < 9; y++) for (let p = 0; p < 60; p++) { const d = hypot((p - 29.5) / 30, (y - 4) / 4.5); if (d < 1 && (1 - d) * 2.4 > B4(p, y) + 0.1) x.fillRect(p, y, 1, 1); } return c; };
  const edge = () => { const c = mk(1, H), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(2,1,5,0.55)'); gr.addColorStop(0.14, 'rgba(2,1,5,0)'); gr.addColorStop(0.9, 'rgba(2,1,5,0)'); gr.addColorStop(1, 'rgba(2,1,5,0.6)'); x.fillStyle = gr; x.fillRect(0, 0, 1, H); return c; };
  return [
    () => { A.far = field(far); }, () => { A.mid = field(mid); }, () => { A.stage = field(stage); decor(); },
    () => { L.far = bake('far'); L.mid = bake('mid'); L.stage = bake('stage'); },
    () => { L.farL = [lit('far', Ffire, SELR.fire, 2.2), lit('far', Fhero(0), SELR.blood, 2.0), lit('far', Fhero(1), SELR.gold, 2.0)]; },
    () => { L.midL = [lit('mid', Ffire, SELR.fire, 3), lit('mid', Fhero(0), SELR.blood, 2.4), lit('mid', Fhero(1), SELR.gold, 2.4)]; },
    () => { L.stageL = [lit('stage', Ffire, SELR.fire, 2.4), lit('stage', Fhero(0), SELR.blood, 2.6), lit('stage', Fhero(1), SELR.gold, 2.6)]; },
    () => { L.shaft = [shaft(0), shaft(1)]; L.fog = fog(); L.front = front(); L.shadow = shadow(); L.edge = edge(); L.wings = wings(); L.glass = [gmask('#ff5a3c'), gmask('#ffd27a'), gmask('#ff9a5a'), gmask('#9aa8ff')]; },
    () => { L.ban = [[banner(0, 0), banner(0, 1)], [banner(1, 0), banner(1, 1)]]; L.pan = [[panel(0, 0), panel(0, 1)], [panel(1, 0), panel(1, 1)]]; L.plq = [[plaque(0, 0), plaque(0, 1)], [plaque(1, 0), plaque(1, 1)]]; L.plate = plate();
      SEL.off = mk(220, 150); SEL.ox = SEL.off.getContext('2d'); SEL.off2 = mk(220, 150); SEL.ox2 = SEL.off2.getContext('2d');
      for (let i = 0; i < 2; i++) { const h = mkHero0(0); h.id = i; h.slot = 0; h.km = { l: [], r: [], jump: [] }; h.face = i ? -1 : 1; h.hx = h.x = -6000 - i * 900; h.y = GY; try { h.pg = mkProg(); applyStats(h); } catch (e) { } SEL.dh[i] = h; }
      A.far = A.mid = A.stage = null; SEL.bg = L.far; }];
}
function buildSel() { if (SEL.bg) return; if (!SEL.steps) SEL.steps = selSteps(); while (SEL.steps.length) SEL.steps.shift()(); }
function selWarm() { if (SEL.bg) return; try { if (!SEL.steps) SEL.steps = selSteps(); if (SEL.steps.length) SEL.steps.shift()(); if (SEL.steps.length) setTimeout(selWarm, 60); } catch (e) { SEL.steps = null; } }
function selDom() { const e = $('sel'); if (e && !SEL.dom) { e.innerHTML = ''; SEL.dom = true; } }

/* ---------- flow ---------- */
function selOpen() { buildSel(); state = 'select'; SEL.just = true; SEL.t0 = SEL.last = time; SEL.out = -1; SEL.ready = [false, false]; SEL.lit = [0, 0]; SEL.pul = [0, 0]; SEL.was = [0, 0]; SEL.selT = [-9, -9]; SEL.beam0 = [240, 240]; SEL.wing = -9; SEL.hp = []; SEL.ha = []; SEL.hfx = []; SEL.shk = 0; SEL.kick = 0; SEL.fl = 0; SEL.px = null;
  if (!twoP) SEL.pick[1] = 1 - SEL.pick[0]; SEL.cam = 0;
  SEL.dh.forEach((h, i) => { h.st = 'idle'; h.t = 0; h.wrath = 0; h.x = h.hx; h.y = GY; h.vx = h.vy = 0; h.cape = null; h.next = time + 6 + i * 2; h.pd = false; h.chainN = 0; h.go = -1; });
  for (const id of ['sub', 'start', 'keys']) $(id).classList.add('hide'); selDom(); $('sel').classList.remove('hide'); }
function selGo() { SEL.out = -1; $('sel').classList.add('hide'); state = 'title'; advance0(); flash = 0.5; }
function selConfirm() { if (SEL.out >= 0) { if (time - SEL.out > 0.12) selGo(); return; } const tok = SEL.out = time; SEL.ready = [true, true];
  for (let i = 0; i < 2; i++) if (SEL.pick[0] === i || (twoP && SEL.pick[1] === i)) selPose(i, 'burst');
  try { sfx.swing(); tone(70, 38, 0.6, 0.3, 'sawtooth'); sfx.bell(); } catch (e) { }
  setTimeout(() => { if (state === 'select' && SEL.out === tok) selGo(); }, 1500); }
function selTick(i) { try { noise(0.05, 900, 0.12); tone(i ? 520 : 140, i ? 780 : 90, 0.16, 0.1, i ? 'triangle' : 'sawtooth'); } catch (e) { } }
/* a hero's moment: the beam finds them, the sigil lights ring by ring, they answer with their flourish */
function selCall(i) { SEL.selT[i] = time; SEL.pul[i] = 1; const o = 1 - i; SEL.beam0[i] = SEL.lit[o] > 0.3 ? SEL.NX[o] : 240; const h = SEL.dh[i]; if (h) h.go = time + 0.1; }
function selKey(code) {
  if (SEL.out >= 0) { if (['Enter', 'KeyJ', 'Space', 'Comma'].includes(code)) selConfirm(); return; }
  if (code === 'Escape' || code === 'Backspace') { $('sel').classList.add('hide'); for (const id of ['sub', 'start', 'keys']) $(id).classList.remove('hide'); state = 'title'; return; }
  const set = (p, i) => { if (SEL.pick[p] !== i) { SEL.pick[p] = i; selTick(i); if (twoP) selCall(i); } }, rdy = p => { SEL.ready[p] = !SEL.ready[p]; selTick(SEL.pick[p]); if (SEL.ready[p]) { const i = SEL.pick[p]; SEL.pul[i] = 1; SEL.hfx.push({ i, k: 1, t: time }); SEL.fl = max(SEL.fl, 0.5); try { i ? sfx.holy() : sfx.clang(); } catch (e) { } } };
  if (!twoP) { if (['KeyA', 'ArrowLeft'].includes(code)) set(0, 0); else if (['KeyD', 'ArrowRight'].includes(code)) set(0, 1); else if (['Enter', 'KeyJ', 'Space'].includes(code)) return selConfirm(); }
  else { if (!SEL.ready[0]) { if (code === 'KeyA') set(0, 0); if (code === 'KeyD') set(0, 1); } if (!SEL.ready[1]) { if (code === 'ArrowLeft') set(1, 0); if (code === 'ArrowRight') set(1, 1); }
    if (code === 'KeyJ') rdy(0); if (code === 'Comma') rdy(1); if (code === 'Enter') SEL.ready = [true, true]; if (SEL.ready[0] && SEL.ready[1]) return selConfirm(); }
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
function selPose(i, kind) { const h = SEL.dh[i]; if (!h) return; h.t = 0; h.did = false; h.pd = false; h.sw = (h.sw || 0) + 1; h.buf = 0; h.vx = 0; h.chainN = 0;
  if (kind === 'burst') h.st = 'burst'; else if (kind === 'heavy') { h.st = 'heavy'; h.t = 0.2; h.call = 1; } else { h.st = 'atk'; h.combo = 1; h.chainN = i ? 1 : 2; }
  h.next = time + 7 + hash(i, floor(time)) * 4; }
function selHero(i, dt, hx, fy, l, dim) {
  const h = SEL.dh[i], C = CLS[i], ox = SEL.ox, tx = SEL.ox2; if (!h) return;
  h.hp = h.hpLag = h.mhp || 100; h.inv = 0; h.stam = 100; h.mana = 100; h.y = GY; h.vy = 0; h.onG = true; h.face = i ? -1 : 1; if (h.st === 'atk' && h.combo < h.chainN) h.buf = 1;
  if (h.go > 0 && time >= h.go) { h.go = -1; selPose(i, 'heavy'); }
  if (dt > 0) selBox(h, () => { const t0 = h.t; updHero(dt); if (h.t === t0) h.t += dt; });
  if (!['idle', 'atk', 'heavy', 'burst'].includes(h.st)) { h.st = 'idle'; h.t = 0; }
  h.y = GY; h.onG = true; h.x = h.hx + clamp((h.x - h.hx) * 0.7, -4, 4); h.face = i ? -1 : 1;
  if (h.did && !h.pd && (h.st === 'heavy' || h.st === 'burst')) { const big = h.st === 'burst'; SEL.hfx.push({ i, k: big ? 2 : 1, t: time }); SEL.shk = max(SEL.shk, big ? 8 : 3); SEL.kick = (i ? 1 : -1) * (big ? 6 : 4); SEL.fl = max(SEL.fl, big ? 1 : 0.6);
    if (!i && !big) h.wrath = max(h.wrath || 0, 1.5); if (i) SEL.wing = time; if (h.call || big) { h.call = 0; try { if (!big) { i ? sfx.holy() : sfx.heavy(); } } catch (e) { } } } h.pd = !!h.did;
  ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalAlpha = 1; ox.globalCompositeOperation = 'source-over'; ox.clearRect(0, 0, 220, 150); ox.imageSmoothingEnabled = false;
  selBox(h, () => { g = ox; camX = h.x - 110; ox.translate(0, 140 - GY); drawHero(); });
  ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalAlpha = 1;
  /* presentation light: a rim from the window side, a warm bounce from the brazier side; the unchosen one greys and dims but stays readable */
  const rim = (sx, sy, col, a) => { tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalAlpha = 1; tx.globalCompositeOperation = 'copy'; tx.drawImage(SEL.off, 0, 0); tx.globalCompositeOperation = 'destination-out'; tx.drawImage(SEL.off, sx, sy); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = col; tx.fillRect(0, 0, 220, 150); tx.globalCompositeOperation = 'source-over'; SEL.rimA = a; };
  const d = i ? 1 : -1, u = 1 - l; ox.globalCompositeOperation = 'source-atop';
  if (u > 0.01) { ox.fillStyle = `rgba(46,42,66,${(0.42 * u).toFixed(3)})`; ox.fillRect(0, 0, 220, 150); ox.fillStyle = `rgba(4,3,10,${(0.3 * u + dim).toFixed(3)})`; ox.fillRect(0, 0, 220, 150); } else if (dim > 0.01) { ox.fillStyle = `rgba(4,3,10,${dim.toFixed(3)})`; ox.fillRect(0, 0, 220, 150); }
  rim(d, 1, l > 0.5 ? (i ? '#fff0c0' : '#ff9a7a') : '#8a86b0', 0.35 + 0.5 * l); ox.globalAlpha = SEL.rimA; ox.drawImage(SEL.off2, 0, 0);
  rim(-d, -1, '#ff8a3a', 0.3 + 0.2 * l); ox.globalAlpha = SEL.rimA; ox.drawImage(SEL.off2, 0, 0);
  ox.globalAlpha = 1; ox.globalCompositeOperation = 'source-over';
  const X = round(hx + (h.x - h.hx) * 2) - 220; main.imageSmoothingEnabled = false;
  main.save(); main.beginPath(); main.rect(0, fy + 1, W, 22); main.clip(); main.globalAlpha = 0.1 + 0.1 * l; main.translate(0, fy + 1); main.scale(1, -0.4); main.drawImage(SEL.off, X, -280, 440, 300); main.restore();
  main.globalAlpha = 1; main.drawImage(SEL.off, X, fy - 280, 440, 300);
}

/* ---------- the picture ---------- */
function drawSel() {
  buildSel(); g = main;
  const L = SEL.L, M = SEL.M, t = time, dt = clamp(t - SEL.last, 0, 0.05), tin = t - SEL.t0, out = SEL.out >= 0 ? t - SEL.out : -1, HX = SEL.NX; SEL.last = t;
  const on = i => SEL.pick[0] === i || (twoP && SEL.pick[1] === i), F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x), round(y), w, h); };
  for (let i = 0; i < 2; i++) { const tg = on(i) ? 1 : 0; SEL.lit[i] += (tg - SEL.lit[i]) * min(1, dt * (tg ? 5 : 8)); SEL.pul[i] = max(0, SEL.pul[i] - dt * 2.6); if (tg && !SEL.was[i] && out < 0 && t - SEL.selT[i] > 0.05) selCall(i); SEL.was[i] = tg;
    const h = SEL.dh[i]; if (h && tg && out < 0 && h.st === 'idle' && t > h.next && SEL.lit[i] > 0.9) selPose(i, 'atk'); }
  SEL.cam += (((on(1) ? 1 : 0) - (on(0) ? 1 : 0)) * 8 - SEL.cam) * min(1, dt * 3.2); SEL.shk = max(0, SEL.shk - dt * 22); SEL.kick *= max(0, 1 - dt * 9); SEL.fl = max(0, SEL.fl - dt * 3.5);
  /* lightning beyond the glass, now and then */
  { const n = floor(t / 13); if (n !== SEL.boltN) { SEL.boltN = n; SEL.bolt = n * 13 + 3 + hash(n, 77) * 8; SEL.boltS = 0; } }
  const bt = t - SEL.bolt, bolt = out >= 0 ? 0 : bt >= 0 && bt < 0.08 ? 1 : bt >= 0.14 && bt < 0.5 ? max(0, 0.8 - (bt - 0.14) * 2.4) : 0; if (bolt && !SEL.boltS) { SEL.boltS = 1; try { noise(0.9, 110, 0.14, 0.6, 0.25); } catch (e) { } }
  const cam = SEL.cam + sin(t * 0.23) * 2 + SEL.kick, sk = SEL.shk > 0.3 ? round((hash(floor(t * 60), 3) - 0.5) * SEL.shk * 2) : 0, sky = SEL.shk > 0.3 ? round((hash(floor(t * 60), 8) - 0.5) * SEL.shk) : 0, off = f => -round(cam * f) + sk;
  const lit = SEL.lit, fl = round((0.82 + 0.18 * sin(t * 11.3) * sin(t * 6.1) + (hash(floor(t * 14), 1) < 0.12 ? -0.12 : 0)) * 16) / 16, intro = ease(clamp(tin / 0.9, 0, 1));
  const cf = out >= 0 ? ease(clamp(out / 0.35, 0, 1)) : 0, la = i => clamp((lit[i] * (0.86 + 0.08 * sin(t * (i ? 1.3 : 2.4) + i)) + SEL.pul[i] * 0.3) * intro * (out >= 0 && !on(i) ? 1 - cf : 1), 0, 1), lay = (c, f) => g.drawImage(c, off(f) - M, sky);
  const lits = (arr, f, k) => { const a = [fl * intro * k * (1 - cf * 0.6), la(0), la(1)]; for (let j = 0; j < 3; j++) if (a[j] > 0.01) { g.globalAlpha = min(1, a[j]); lay(arr[j], f); } g.globalAlpha = 1; };
  const step = (v, n) => round(v * n) / n, pos = [];
  for (let i = 0; i < 2; i++) pos[i] = [HX[i] + off(1) + (i ? -1 : 1) * round(3 * ease(lit[i])), SEL.FOOT + round(2 * ease(lit[i])) + sky];
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; g.fillStyle = '#020104'; g.fillRect(0, 0, W, H);
  /* far wall: the rose, the lancets, the saints, the altar; haze lifts it away from the piers */
  lay(L.far, 0.35); lits(L.farL, 0.35, 0.9);
  { const wx = 240 + off(0.35), blaze = out >= 0.3 ? step(clamp(1 - (out - 0.3) / 0.9, 0, 1), 6) : 0;
    g.globalCompositeOperation = 'lighter';
    if (bolt > 0) { g.globalAlpha = 0.4 * bolt; lay(L.far, 0.35); g.globalAlpha = bolt; lay(L.glass[3], 0.35); }
    if (blaze > 0) { g.globalAlpha = blaze; lay(L.glass[on(0) && on(1) ? 2 : on(1) ? 1 : 0], 0.35); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    glow(wx, 100, 80, 'rgba(255,96,60,0.9)', (0.1 + 0.04 * sin(t * 0.7) + 0.3 * bolt) * intro); glow(wx, 66 + sky, 22, 'rgba(255,170,80,0.9)', (0.32 + 0.12 * sin(t * 1.9)) * intro);
    for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2 + t * 0.12, r = 8.5 + 3 * (0.5 + 0.5 * sin(t * 2.3 + k * 2.1)); F(wx + cos(a) * r, 66 + sky + sin(a) * r, 1, 1, k & 1 ? '#ffd27a' : '#ff7a3a'); } }
  for (const c of L.cand) if (c[2] < 0.5) selCandle(c[0] + off(0.35), c[1] + sky, t, c[0]);
  g.fillStyle = 'rgba(52,40,78,0.13)'; g.fillRect(0, 0, W, 198);
  g.globalAlpha = 0.5; for (let x = -(((t * 5) % 256 + 256) % 256) + off(0.45); x < W; x += 256) g.drawImage(L.fog, round(x), 158 + sky); g.globalAlpha = 1;
  /* bats, sometimes */
  { const n = floor(t / 9), u = (t - n * 9) / 3.2, d = hash(n, 5) > 0.5 ? 1 : -1; if (u < 1 && hash(n, 6) > 0.35) for (let k = 0; k < 4; k++) { const x = (d > 0 ? -20 : W + 20) + d * (u * (W + 60) - k * 14 - hash(k, n) * 10), y = 34 + hash(k, n + 2) * 50 + sin(t * 5 + k * 2) * 5 - u * 14, fr = SELBMP.bat[floor(t * 9 + k) & 1]; fr.forEach((r, j) => { for (let p = 0; p < 5; p++) if (r[p] === '#') F(x + p, y + j, 1, 1, '#07050c'); }); } }
  /* piers, ribs and gargoyles; torn banners; censers swinging on their chains */
  lay(L.mid, 0.6); lits(L.midL, 0.6, 1);
  for (let i = 0; i < 2; i++) { const bx = (i ? W - 126 - 14 : 126) + off(0.6) - 4, by = 24 + sky, B = L.ban[i], a = clamp(max(0.25, la(i)), 0, 1);
    for (let y = 0; y < 46; y += 2) { const sx = round(sin(t * 1.15 + y * 0.13 + i * 2) * (y / 46) * 2.4); g.drawImage(B[0], 0, y, 22, 2, bx + sx, by + y, 22, 2); g.globalAlpha = a; g.drawImage(B[1], 0, y, 22, 2, bx + sx, by + y, 22, 2); g.globalAlpha = 1; } }
  for (let s = 0; s < 2; s++) { const ax = (s ? 284 : 196) + off(0.6), len = s ? 50 : 60, th = sin(t * 1.25 + s * 2.1) * 0.11 + sin(t * 0.53 + s) * 0.04, ex = ax + sin(th) * len, ey = cos(th) * len + sky;
    for (let k = 0; k < len; k += 2) F(ax + sin(th) * k, cos(th) * k + sky, 1, 1, (k >> 1) & 1 ? '#3a3442' : '#1c1824');
    F(ex - 1, ey, 3, 2, '#3a3442'); F(ex - 3, ey + 2, 7, 5, '#15121a'); F(ex - 2, ey + 7, 5, 1, '#15121a'); F(ex - 3, ey + 2, 7, 1, '#6a5230'); F(ex - 2, ey + 4, 1, 1, '#ff8a3a'); F(ex, ey + 4, 1, 1, '#ffd27a'); F(ex + 2, ey + 4, 1, 1, '#ff8a3a'); F(ex, ey + 8, 1, 2, '#3a3442');
    for (let k = 0; k < 9; k++) { const u = (t * 0.22 + k / 9 + s * 0.4) % 1, x = ex + sin(t * 0.9 + k * 1.9 + u * 5) * (2 + u * 7), y = ey - u * 40, z = u < 0.3 ? 1 : 2; if ((k + floor(t * 6)) % 3 || u < 0.5) { g.globalAlpha = (1 - u) * 0.5; F(x, y, z, z, '#6a6078'); } } g.globalAlpha = 1; }
  /* light through the rose, with dust turning in it; the sweeping beam of a new choice */
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { g.globalAlpha = clamp((0.08 + 0.32 * la(i) + 0.25 * bolt) * intro * (0.9 + 0.1 * sin(t * 0.9 + i * 3)), 0, 1); lay(L.shaft[i], 0.8); }
  for (let i = 0; i < 2; i++) for (let k = 0; k < 18; k++) { const u = (hash(k, i + 20) + t * 0.02 * (0.5 + hash(k, i + 30))) % 1, y = 72 + u * 140, c0 = 240 + (HX[i] - 240) * u, x = c0 + (hash(k, i + 40) - 0.5) * (16 + 54 * u) + sin(t * 0.5 + k) * 3, a = (0.25 + 0.6 * lit[i]) * (0.5 + 0.5 * sin(t * 1.3 + k * 1.7)) * intro; if (a > 0.08) { g.globalAlpha = min(1, a); F(x + off(0.8), y + sky, 1, 1, i ? '#fff0c0' : '#ff9a7a'); } }
  for (let i = 0; i < 2; i++) { const s = t - SEL.selT[i]; if (s < 0 || s > 0.75 || tin < 0.2) continue; const u = ease(clamp(s / 0.3, 0, 1)), bx = SEL.beam0[i] + off(1) + (pos[i][0] - SEL.beam0[i] - off(1)) * u, a = s < 0.45 ? 1 : step(1 - (s - 0.45) / 0.3, 4), wx = 240 + off(0.35);
    for (let y = 66; y < pos[i][1] + 6; y += 2) { const q = (y - 66) / (pos[i][1] - 60), cx = wx + (bx - wx) * q, w = 4 + q * 30; g.globalAlpha = a * 0.34; g.fillStyle = `rgb(${CLS[i].col})`; g.fillRect(round(cx - w), y + sky, round(w * 2), 2); g.globalAlpha = a * 0.5; g.fillStyle = '#fff4d8'; g.fillRect(round(cx - w * 0.3), y + sky, max(1, round(w * 0.6)), (y >> 1) & 1 ? 2 : 1); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  /* the floor and the two daises; the sigil rings; name plaques at the foot of the steps */
  lay(L.stage, 1); lits(L.stageL, 1, 0.85);
  for (const c of L.cand) if (c[2] >= 0.5) selCandle(c[0] + off(1), c[1] + sky, t, c[0]);
  for (const s of [0, 1]) { const fx = (s ? W - 108 : 108) + off(1), fy = 171 + sky; try { flame(fx, fy, 5, '#c8281e', '#ff8a3a', '#ffe8b4'); } catch (e) { }
    for (let k = 0; k < 8; k++) { const u = (t * (0.5 + hash(k, s) * 0.5) + hash(k, s + 4)) % 1; F(fx + (hash(k, s + 9) - 0.5) * 10 + sin(t * 3 + k * 2) * 3 * u, fy - 8 - u * 40, 1, 1, u < 0.4 ? '#ffd27a' : u < 0.7 ? '#ff7a3a' : '#a81c28'); }
    glow(fx, fy - 6, 46, 'rgba(255,120,50,0.9)', 0.2 * fl * intro); glow(fx, fy - 5, 12, 'rgba(255,220,150,0.9)', 0.4 * fl * intro); }
  for (let i = 0; i < 2; i++) { const px = HX[i] + off(1) - 55, py = 225 + sky; g.drawImage(L.plq[i][0], px, py); if (la(i) > 0.02) { g.globalAlpha = la(i); g.drawImage(L.plq[i][1], px, py); g.globalAlpha = 1; } }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) { const s = t - SEL.selT[i], C = CLS[i]; if (lit[i] < 0.03) continue; for (let r = 0; r < 3; r++) { const ig = s - 0.18 - r * 0.12; if (ig < 0) continue; const rr = 42 + r * 11, fl2 = max(0, 1 - ig * 3), n = 40 + r * 10, spin = t * (r & 1 ? -0.25 : 0.25);
      for (let k = 0; k < n; k++) { const a = k / n * PI * 2 + spin; if (sin(a) < -0.55) continue; const dash = (k + r) % 5; if (dash === 4 && fl2 < 0.3) continue; g.globalAlpha = lit[i] * (0.35 + 0.65 * fl2) * (dash ? 1 : 0.6); g.fillStyle = fl2 > 0.5 ? '#fff4d8' : dash ? C.el[1] : C.el[0]; g.fillRect(round(pos[i][0] + cos(a) * rr), round(pos[i][1] + 9 + sin(a) * rr * 0.26), fl2 > 0.4 ? 2 : 1, 1); } } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (out >= 0) { g.fillStyle = `rgba(3,2,7,${(0.62 * cf).toFixed(3)})`; g.fillRect(0, 0, W, H); }
  /* wings of light behind the paladin's answer; heroes: the one in shadow first, the chosen one over it */
  { const w = t - SEL.wing; if (w >= 0 && w < 0.8 && pos[1]) { const op = step(min(1, w / 0.12), 3), a = w < 0.45 ? 1 : step(1 - (w - 0.45) / 0.35, 4), ww = round(120 * (0.5 + 0.5 * op)); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * 0.85; g.drawImage(L.wings, pos[1][0] - ww, pos[1][1] - 150, ww * 2, 140); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
  const ord = lit[0] <= lit[1] ? [0, 1] : [1, 0];
  for (const i of ord) { const l = lit[i], hx = pos[i][0], fy = pos[i][1];
    g.globalAlpha = 0.55 + 0.35 * l; g.drawImage(L.shadow, hx - 30, fy - 4); g.globalAlpha = 1;
    try { selHero(i, dt, hx, fy, clamp(l, 0, 1), out >= 0 && !on(i) ? 0.5 * cf : 0); } catch (e) { SEL.err = e; } g = main; }
  selFx(dt, pos, out);
  /* embers and dripping blood on the warrior's side, descending motes on the paladin's */
  g.globalCompositeOperation = 'lighter';
  if (lit[0] > 0.03) { for (let k = 0; k < 34; k++) { const sp = 0.16 + hash(k, 51) * 0.3, u = (t * sp + hash(k, 52)) % 1, x = pos[0][0] + (hash(k, 53) - 0.5) * 96 + sin(t * 1.7 + k * 1.3) * 5 * u, y = pos[0][1] + 18 - u * (80 + hash(k, 54) * 100), s = k % 7 === 0 ? 2 : 1; g.globalAlpha = lit[0] * (1 - u) * (k % 3 ? 1 : 0.6); F(x, y, s, s, u < 0.25 ? '#ffd27a' : u < 0.5 ? '#ff7a3a' : u < 0.75 ? '#d0281e' : k & 1 ? '#8a2ad0' : '#6a0c14'); }
    g.globalCompositeOperation = 'source-over'; for (let k = 0; k < 6; k++) { const per = 2.2 + hash(k, 81) * 2, u = ((t + hash(k, 82) * 9) % per) / per, x = HX[0] + off(1) + (hash(k, 83) - 0.5) * 84, y0 = 40 + hash(k, 84) * 16, yf = (k & 1 ? 205 : 226) + sky; g.globalAlpha = lit[0];
      if (u < 0.35) F(x, y0, 1, 1 + round(u * 8), '#8a0e16'); else if (u < 0.8) { const q = (u - 0.35) / 0.45, y = y0 + q * q * (yf - y0); F(x, y, 1, 3, '#c8141e'); F(x, y + 2, 1, 1, '#ff6a5a'); } else { const q = (u - 0.8) / 0.2, r = round(1 + q * 4); g.globalAlpha = lit[0] * (1 - q); F(x - r, yf, 1, 1, '#c8141e'); F(x + r, yf, 1, 1, '#c8141e'); F(x, yf - round(q * 3), 1, 1, '#e02a2a'); } } g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; }
  if (lit[1] > 0.03) for (let k = 0; k < 26; k++) { const u = (t * (0.05 + hash(k, 61) * 0.08) + hash(k, 62)) % 1, x = pos[1][0] + (hash(k, 63) - 0.5) * 90 + sin(t * 0.8 + k) * 4, y = pos[1][1] - 136 + u * 150, tw = 0.5 + 0.5 * sin(t * 3.1 + k * 2.4); g.globalAlpha = lit[1] * sin(u * PI) * (0.35 + 0.65 * tw); F(x, y, 1, 1, k & 1 ? '#fff0c0' : '#ffc850'); if (tw > 0.86 && k % 3 === 0) { F(x - 1, y, 3, 1, '#fff0c0'); F(x, y - 1, 1, 3, '#fff0c0'); } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  /* ground mist, thorn roots in the corners, falling ash */
  g.globalAlpha = 0.4; for (let x = -(((-t * 7) % 256 + 256) % 256) + off(1.2); x < W; x += 256) g.drawImage(L.fog, round(x), 204 + sky); g.globalAlpha = 1;
  g.drawImage(L.front, off(1.5) - SEL.M2, 186 + sky);
  g.globalAlpha = 0.26; for (let x = -(((t * 11) % 256 + 256) % 256) + off(1.7); x < W; x += 256) g.drawImage(L.fog, round(x), 238 + sky); g.globalAlpha = 1;
  for (let k = 0; k < 60; k++) { const big = k % 6 === 0, v = (big ? 20 : 9) + hash(k, 71) * 12, y = (hash(k, 72) * 290 + t * v) % 290 - 10, x = ((hash(k, 73) * 560 + sin(t * 0.5 + k) * 9 + t * 4 + (big ? off(1.8) : off(0.9))) % 560 + 560) % 560 - 40; g.globalAlpha = big ? 0.5 : 0.3 + 0.4 * hash(k, 74); F(x, y, big ? 2 : 1, big ? 2 : 1, big ? '#4a4050' : k % 5 === 0 ? '#ff7a3a' : k & 1 ? '#8c7e88' : '#6a5e6c'); }
  g.globalAlpha = 0.55; g.drawImage(vig, 0, 0); g.globalAlpha = 1; g.drawImage(L.edge, 0, 0, W, H);
  /* carved frames: the hanging title slab and the two reliquary tablets, text and all in pixels */
  const pin = ease(clamp(tin / 0.5, 0, 1)), pa = step(clamp(tin / 0.3, 0, 1) * (out >= 0 ? 1 - clamp(out / 0.25, 0, 1) : 1), 5), py = round((1 - pin) * -34);
  g.globalAlpha = pa; g.drawImage(L.plate, 140, py);
  for (let i = 0; i < 2; i++) { const px = SEL.PX[i] + round((1 - pin) * (i ? 90 : -90)), l = lit[i], sw = round(sin(t * 0.8 + i * 2) * 1), X = px + sw; g.globalAlpha = pa; g.drawImage(L.pan[i][0], X, 2); if (l > 0.02) { g.globalAlpha = pa * step(l, 6); g.drawImage(L.pan[i][1], X, 2); }
    g.globalAlpha = pa; const a = twoP && SEL.pick[0] === i, b = twoP && SEL.pick[1] === i, ty = 54;
    if (!twoP) { if (SEL.pick[0] === i) selTxt(0, 'DITT VAL', X + 39, ty + 2, '#ffd27a', 1); else selTxt(0, i ? 'D ELLER PIL' : 'A ELLER PIL', X + 39, ty + 2, '#8a7c80', 1); }
    else { if (a) selTxt(0, 'SPELARE 1 ' + (SEL.ready[0] ? 'REDO' : 'VÄLJER'), X + 39, b ? ty - 1 : ty + 2, SEL.ready[0] ? '#fff0b0' : '#c8a86c', 1, SEL.ready[0] ? 2 : 0); if (b) selTxt(0, 'SPELARE 2 ' + (SEL.ready[1] ? 'REDO' : 'VÄLJER'), X + 39, a ? ty + 5 : ty + 2, SEL.ready[1] ? '#fff0b0' : '#c8a86c', 1, SEL.ready[1] ? 2 : 0); if (!a && !b) selTxt(0, 'LEDIG', X + 39, ty + 2, '#7a6c70', 1); }
    if (!i && l > 0.5) { const u = (t * 0.35) % 1, bx = X + 27, y = 15 + round(u * u * 60); g.globalAlpha = pa * (1 - u); F(bx, 38 + y, 1, 2, '#c8141e'); } }
  g.globalAlpha = pa; selTxt(0, twoP ? 'S1: A/D VÄLJER · J REDO     S2: PILAR VÄLJER · , REDO     ENTER BÅDA REDO · ESC TILLBAKA' : 'A / D ELLER PILAR VÄLJER  ·  ENTER BÖRJAR  ·  ESC TILLBAKA', 240, 263, '#b8a8ac', 1); g.globalAlpha = 1;
  /* who holds which hero */
  if (out < 0) for (let i = 0; i < 2; i++) { const who = twoP ? [0, 1].filter(p => SEL.pick[p] === i) : SEL.pick[0] === i ? [-1] : [], y0 = pos[i][1] - 148 + round(sin(t * 3.2 + i) * 1.5);
    who.forEach((p, n) => { const x = pos[i][0] + (who.length > 1 ? (n ? 8 : -8) : 0) - 4, rd = p >= 0 && SEL.ready[p]; g.globalAlpha = clamp(tin / 0.5, 0, 1);
      if (p < 0) { F(x - 1, y0 + 4, 11, 1, '#020104'); for (let k = 0; k < 5; k++) { F(x + k - 1, y0 + 5 + k, 11 - k * 2, 1, '#020104'); if (k < 4) F(x + k, y0 + 5 + k, 9 - k * 2, 1, k ? '#ffd27a' : '#fff0c0'); } return; }
      F(x - 1, y0 - 1, 11, 9, '#020104'); F(x, y0 + 8, 9, 2, '#020104'); F(x + 2, y0 + 10, 5, 1, '#020104'); F(x, y0, 9, 8, rd ? '#ffd27a' : '#2a2030'); F(x + 1, y0 + 8, 7, 1, rd ? '#e0a830' : '#2a2030'); F(x + 3, y0 + 9, 3, 1, rd ? '#e0a830' : '#2a2030'); F(x, y0, 9, 1, rd ? '#fff4c8' : '#8a7a90');
      const ink = rd ? '#3a1404' : '#e8d8c8'; if (p) { F(x + 2, y0 + 2, 1, 5, ink); F(x + 6, y0 + 2, 1, 5, ink); F(x + 1, y0 + 2, 7, 1, ink); F(x + 1, y0 + 6, 7, 1, ink); } else { F(x + 4, y0 + 2, 1, 5, ink); F(x + 3, y0 + 2, 3, 1, ink); F(x + 3, y0 + 6, 3, 1, ink); }
      if (rd && floor(t * 8) % 3) { F(x - 3, y0 + 4, 2, 1, '#ffd27a'); F(x + 10, y0 + 4, 2, 1, '#ffd27a'); F(x + 4, y0 - 3, 1, 2, '#ffd27a'); } }); g.globalAlpha = 1; }
  /* transitions: the brief flash of a choice, the oath's pillar, flood and darkness, the chapel fading up */
  if (SEL.fl > 0.05 && out < 0) { const i = lit[1] > lit[0] ? 1 : 0; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${CLS[i].col},${(step(SEL.fl, 5) * 0.22).toFixed(3)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  if (out >= 0) { const e = out - 0.35, both = on(0) && on(1), c = both ? '255,150,90' : CLS[on(1) ? 1 : 0].col;
    if (e >= 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${c},${(0.7 * exp(-e * 5)).toFixed(3)})`; g.fillRect(0, 0, W, H); g.fillStyle = `rgba(255,255,255,${(0.7 * exp(-e * 16)).toFixed(3)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      const k = clamp((e - 0.45) / 0.45, 0, 1.2); if (k > 0) for (let x = 0; x < W; x += 8) { const hgt = round(clamp(k * 1.25 - hash(x, 31) * 0.25, 0, 1) ** 2 * H / 4) * 4, i = both ? (x < 240 ? 0 : 1) : on(1) ? 1 : 0; if (hgt <= 0) continue; if (i) { F(x, H - hgt, 8, hgt, '#000'); F(x, H - hgt - 4, 8, 4, '#ffe9a8'); F(x + 2, H - hgt - 10, 4, 6, '#c8963c'); } else { F(x, 0, 8, hgt, '#000'); F(x, hgt, 8, 4, '#8a0e16'); F(x + 2, hgt + 4, 4, 5, '#c8141e'); F(x + 3, hgt + 9, 2, 3, '#e02a2a'); } } }
    if (out > 1.3) selGo(); }
  const fi = clamp(1 - tin / 0.55, 0, 1); if (fi > 0) { g.fillStyle = `rgba(0,0,0,${step(fi * fi, 8).toFixed(3)})`; g.fillRect(0, 0, W, H); }
}
function selCandle(x, y, t, seed) { const f = sin(t * 17 + seed) * sin(t * 7.3 + seed * 2), dx = f > 0.5 ? 1 : f < -0.6 ? -1 : 0; x = round(x); g.fillStyle = '#ff8a3a'; g.fillRect(x - 1, y - 2, 3, 2); g.fillRect(x + dx, y - 4, 1, 2); g.fillStyle = '#fff0b0'; g.fillRect(x, y - 2, 1, 2); glow(x, y - 2, 10, 'rgba(255,170,80,0.9)', 0.3 + 0.1 * f); }
/* weapon trails and sparks caught from the boxed heroes, plus the screen's own flourish and oath effects */
function selFx(dt, pos, out) {
  g.globalCompositeOperation = 'lighter';
  SEL.ha = SEL.ha.filter(a => (a.life -= dt) > 0); for (const a of SEL.ha) { const i = SEL.dh.indexOf(a.own), p = pos[i]; if (!p) continue; const u = 1 - a.life / a.max, n = 48, C = CLS[i];
    for (let k = 0; k <= n; k++) { const q = k / n, ang = a.a0 + (a.a1 - a.a0) * q; if (q > u * 3 + 0.35) break; g.globalAlpha = (1 - u) * (0.15 + 0.85 * q * q); g.fillStyle = q > 0.75 ? '#ffffff' : i ? C.hi : (k & 1 ? '#b03cff' : '#ff5a3c'); const s = (a.wide ? 4 : 3) - (q < 0.4 ? 1 : 0); for (const rr of [a.r * 2, a.r * 2 - 5]) g.fillRect(round(p[0] + (a.f || 1) * cos(ang) * rr - s / 2), round(p[1] - 54 + sin(ang) * rr - s / 2), s, s); } }
  SEL.hp = SEL.hp.filter(q => (q.life -= dt) > 0); for (const q of SEL.hp) { const i = SEL.dh.indexOf(q.own), p = pos[i]; if (!p) continue; q.vy += (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; const s = (q.s || 1) * 2; g.globalAlpha = clamp(q.life / q.max * 1.6, 0, 1) * (0.3 + 0.7 * SEL.lit[i]); g.fillStyle = q.c; g.fillRect(round(p[0] + (q.x - q.own.hx) * 2), round(p[1] + (q.y - GY) * 2 - s), s, s); }
  SEL.hfx = SEL.hfx.filter(f => time - f.t < 1.4); for (const f of SEL.hfx) { const p = pos[f.i]; if (!p) continue; const e = time - f.t, C = CLS[f.i], big = f.k === 2, cx = p[0], cy = p[1] + 6, life = big ? 1.4 : 0.6, a = clamp(1 - e / life, 0, 1), a4 = round(a * 4) / 4;
    /* pixel shockwave: two stepped rings racing over the flags */
    for (const [dl, sp] of big ? [[0, 420], [0.08, 300], [0.18, 200]] : [[0, 260], [0.07, 170]]) { const ee = e - dl; if (ee < 0) continue; const rr = round((14 + ee * sp) / 2) * 2, n = round(rr * 0.9) + 16; for (let k = 0; k < n; k++) { const an = k / n * PI * 2; g.globalAlpha = a4 * a4; g.fillStyle = k % 3 ? C.el[1] : '#fff4d8'; g.fillRect(round(cx + cos(an) * rr), round(cy + sin(an) * rr * 0.26), 2, big ? 2 : 1); } }
    for (let k = 0; k < (big ? 60 : 30); k++) { const an = -PI * hash(k, f.i + 5), v = (big ? 90 : 60) + hash(k, 6) * (big ? 260 : 150), x = cx + cos(an) * v * e, y = cy - 6 + sin(an) * v * e + (f.i ? (e < 0.25 ? -60 : 120) : 240) * e * e, s = k % 4 === 0 ? 2 : 1; g.globalAlpha = a4; g.fillStyle = f.i ? (k & 1 ? '#fff0c0' : '#ffc850') : (k % 3 === 0 ? '#ffb080' : k % 3 === 1 ? '#e02a2a' : '#b03cff'); g.fillRect(round(x), round(y), s, s + (!f.i && e > 0.2 ? 1 : 0)); }
    if (!f.i) { g.globalCompositeOperation = 'source-over'; for (let k = 0; k < 7; k++) { const x = cx + (hash(k, 95) - 0.5) * 66, run = round(min(1, e * 2.2 - hash(k, 96) * 0.4) * (k & 1 ? 12 : 21)); if (run > 0) { g.globalAlpha = min(1, a * 2); g.fillStyle = '#8a0e16'; g.fillRect(round(x), cy, 1, run); g.fillStyle = '#e02a2a'; g.fillRect(round(x), cy + run - 1, 1, 2); } } g.globalCompositeOperation = 'lighter'; }      // blood down the steps
    else for (let k = 0; k < 30; k++) { const q = (e * 0.9 + hash(k, 97)) % 1, x = cx + (hash(k, 98) - 0.5) * 110, y = cy - 150 + q * 150; g.globalAlpha = a4 * (1 - q * 0.5); g.fillStyle = k & 1 ? '#fff0c0' : '#ffc850'; g.fillRect(round(x), round(y), 1, 2 + (k % 3)); }                                    // gold rain
    if (big) { const grow = min(1, e * 6), w = (round(22 * grow * (0.6 + 0.4 * a)) >> 1) * 2 + 2, hgt = round(min(1, e * 5) * cy / 4) * 4;                                                                                      // the pillar, floor to vault
      for (let b = 0; b < 4; b++) { const ww = round(w * (1.5 - b * 0.4)); g.globalAlpha = min(1, a * 1.6) * (0.3 + b * 0.2); g.fillStyle = C.el[3 - b]; for (let y = cy - hgt; y < cy; y += 4) g.fillRect(cx - ww + round(sin(y * 0.2 + time * 14 + b) * (3 - b)), y, ww * 2, 4); }
      for (let k = 0; k < 26; k++) { const q = (time * (1.2 + hash(k, 41)) + hash(k, 42)) % 1; g.globalAlpha = a; g.fillStyle = C.el[k & 1]; g.fillRect(round(cx + (hash(k, 43) - 0.5) * w * 4), round(cy - q * cy), 2, 4 + (k % 3) * 2); } } }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
/* ---------- hooks ---------- */
const mkHero0 = mkHero, advance0 = advance;
mkHero = function (i) { const h = mkHero0(i); h.slot = i; h.id = SEL.pick[i] ?? i; return h; };
advance = function () { if (state === 'title') return selOpen(); if (state === 'select') { if (SEL.just) return; if (SEL.out >= 0) return selConfirm(); if (SEL.px != null) { const i = SEL.px < 0.5 ? 0 : 1; SEL.px = null; if (SEL.pick[0] !== i && !SEL.ready[0]) { SEL.pick[0] = i; selTick(i); if (twoP) selCall(i); return; } } if (!twoP) selConfirm(); return; } advance0(); };
addEventListener('pointerdown', e => { SEL.px = e.target === cv ? e.offsetX / cv.clientWidth : null; }, true);
addEventListener('keydown', e => { if (e.repeat || state !== 'select') return; if (SEL.just) { SEL.just = false; return; } selKey(e.code); });
addEventListener('pointerup', () => { SEL.just = false; });
{ const r0 = render; render = function () { if (state === 'select') drawSel(); else r0(); }; }
setTimeout(selWarm, 700);
