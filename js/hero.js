/* ---------- move tables: every strike has its own timing, reach, arc, weight and feel ----------
   d length · act [first, last] active second · a0 -> a1 weapon arc (0 forward, -PI/2 up, PI/2 down) · arc the crescent drawn · r reach · dmg
   kb knockback · up launch · hs hit-stop · sk shake · kx screen kick · lunge forward speed while winding and striking · rg rune gain
   can when a buffered strike may take over · hv a heavy hit · stag staggers even brutes · grd guard window · slam ground-impact time · cut slash angle */
const MOVES = [
  { l: [null, // warrior: wide, committed, sweeping
      { n: 'rising cut', d: 0.34, act: [0.10, 0.19], a0: 2.3, a1: -2.0, ant: 0.3, arc: [1.5, -2.0], r: 56, dmg: 2.2, kb: 80, up: 70, hs: 0.06, sk: 3, kx: 2, lunge: 60, rg: 6, can: 0.25, cut: -0.95,
        fx: (h, f) => { if (h.onG) { sparksDir(h.x + f * 8, h.y - 2, f, 7, '#ff9ac0'); dust(h.x + f * 4, 4); noise(0.08, 1800, 0.12, 2); } } },
      { n: 'cleave', d: 0.36, act: [0.11, 0.21], a0: -2.4, a1: 0.75, arc: [-2.4, 0.9], r: 58, dmg: 2.6, kb: 120, up: 0, hs: 0.07, sk: 4, kx: 3, lunge: 150, rg: 7, can: 0.27, cut: 0.85 },
      { n: 'spinning backhand', d: 0.40, act: [0.12, 0.26], spin: 1, r: 60, dmg: 3, kb: 160, up: 0, hs: 0.075, sk: 4, kx: 4, lunge: 90, rg: 8, can: 0.30, cut: 0.05,
        fx: h => { shockRing(h.x, h.y - 1, 44, 0, 0.24); if (h.onG) dust(h.x, 3); } },
      { n: 'burial', d: 0.62, act: [0.20, 0.30], a0: -2.9, a1: 1.02, ant: 0.3, ft: 0, arc: [-2.9, 1.45], r: 64, dmg: 5.6, kb: 210, up: 170, hs: 0.13, sk: 8, kx: 5, lunge: 110, rg: 12, hv: 1, fin: 1, slam: 0.265, sx: 46, cut: 1.35 }],
    h: { min: 0.28, lv: [0.75, 1.15], auto: 1.35, sw: 0.13, rec: [0.45, 0.5, 0.58], dmg: [7, 10, 14], r: [70, 78, 90], kb: [210, 260, 320], up: [150, 190, 230], hs: [0.12, 0.15, 0.19], sk: [9, 11, 14], kx: [5, 6, 8], rg: [9, 12, 16] } },
  { l: [null, // paladin: compact, rhythmic, weighty, the shield is a weapon
      { n: 'shield bash', d: 0.24, act: [0.06, 0.14], thrust: 1, r: 30, dmg: 1.3, kb: 180, up: 0, hs: 0.055, sk: 3, kx: 3, lunge: 130, rg: 6, can: 0.18, stag: 1, grd: 0.17, cut: 0,
        fx: (h, f) => { noise(0.07, 420, 0.3, 0.9); shockRing(h.x + f * 22, h.y - 24, 16, 3, 0.2, 1); }, hit: h => sfx.clang() },
      { n: 'hammer jab', d: 0.22, act: [0.06, 0.12], thrust: 1, r: 38, dmg: 1.7, kb: 60, up: 0, hs: 0.045, sk: 2, kx: 2, lunge: 60, rg: 6, can: 0.165, cut: 0 },
      { n: 'two-handed swing', d: 0.34, act: [0.11, 0.20], a0: -2.7, a1: 0.95, arc: [-2.6, 1.0], r: 42, dmg: 2.9, kb: 150, up: 0, hs: 0.08, sk: 5, kx: 4, lunge: 80, rg: 8, can: 0.25, cut: 0.9 },
      { n: 'rising judgement', d: 0.50, act: [0.15, 0.24], a0: 1.3, a1: -1.75, ant: 0.3, arc: [1.2, -1.8], r: 42, dmg: 4.5, kb: 60, up: 270, hs: 0.12, sk: 7, kx: 3, lunge: 50, rg: 12, hv: 1, fin: 1, slam: 0.19, sx: 30, cut: -1.3 }],
    h: { min: 0.28, lv: [0.75, 1.15], auto: 1.35, sw: 0.13, rec: [0.45, 0.5, 0.58], dmg: [7, 9.5, 12.5], r: [58, 64, 72], kb: [210, 250, 300], up: [150, 180, 210], hs: [0.13, 0.16, 0.2], sk: [9, 11, 14], kx: [4, 5, 7], rg: [9, 12, 16], wave: [3, 4.2, 5.6], rng: [165, 205, 245] } }];
{ const X = (c, i, o) => ({ ...MOVES[c].l[i], fx: null, hit: null, grd: 0, fin: 0, ...o }), W = MOVES[0].l, P = MOVES[1].l;
  W[5] = X(0, 2, { n: 'running cleave', ps: 2, d: 0.4, lunge: 240, dmg: 3.2, kb: 200, r: 62, rg: 8, can: 0.3, nx: 3 });
  W[6] = X(0, 2, { n: 'air cut', ps: 2, d: 0.34, lunge: 60, dmg: 2.6, kb: 120, can: 0.26, nx: 0 });
  W[7] = X(0, 4, { n: 'plunge', ps: 7, plg: 1, both: 1, act: [0.16, 0.26], slam: 0.165, sx: 10, d: 0.56, lunge: 0, dmg: 5, kb: 200, up: 150, hs: 0.12, sk: 9, r: 56, rg: 10, fin: 1 });
  W[8] = X(0, 1, { n: 'rising from the roll', ps: 1, lunge: 120, dmg: 3, up: 150, kb: 110, nx: 2 });
  W[9] = X(0, 1, { n: 'launcher', ps: 1, d: 0.42, dmg: 3.6, up: 330, kb: 40, hs: 0.1, sk: 6, lunge: 40, rg: 9, hv: 1, fin: 1 });
  W[10] = X(0, 4, { n: 'ground slam', ps: 4, d: 0.66, dmg: 6.4, r: 68, kb: 260, up: 200, hs: 0.15, sk: 10, rg: 12, sx: 50, fin: 1 });
  P[5] = X(1, 1, { n: 'shield rush', ps: 1, d: 0.36, act: [0.05, 0.26], lunge: 250, dmg: 2.4, kb: 260, r: 32, rg: 7, can: 0.3, nx: 2, grd: 0.28 });
  P[6] = X(1, 3, { n: 'air swing', ps: 3, d: 0.36, lunge: 40, nx: 0 });
  P[7] = X(1, 4, { n: 'hammerfall', ps: 7, plg: 1, both: 1, act: [0.16, 0.26], slam: 0.165, sx: 8, d: 0.6, lunge: 0, dmg: 5, kb: 200, up: 170, hs: 0.13, sk: 10, r: 44, rg: 10, fin: 1 });
  P[8] = X(1, 4, { n: 'rising from the roll', ps: 4, d: 0.4, act: [0.1, 0.19], slam: 0.14, dmg: 3.2, up: 220, fin: 1 });
  P[9] = X(1, 1, { n: 'shield charge', ps: 1, d: 0.5, act: [0.06, 0.36], lunge: 300, dmg: 3.4, kb: 380, up: 60, r: 34, hs: 0.09, sk: 6, rg: 9, hv: 1, fin: 1, grd: 0.4, stag: 1 });
  P[10] = X(1, 3, { n: 'spinning hammer', ps: 10, spin: 1, both: 1, d: 0.52, act: [0.1, 0.36], dmg: 5.2, kb: 260, up: 120, r: 46, hs: 0.12, sk: 8, rg: 12, hv: 1, fin: 1, lunge: 60 }); }
/* ---------- the warrior's strikes (w3datk): each is a different cut on a different line, and each begins where the one before it ended ----------
   ty  how the blade travels: 'arc' in the picture plane round the shoulder (a0 -> a1) · 'flat' a level sweep round him (a0 -> a1 is the turn: 0 ahead, PI/2 the near side,
       PI behind) · 'thr' a thrust · 'circ' a full wheel round his own middle
   top, bot  the cut reaches no higher / lower than this, measured from his feet · fy the height of a level cut · K key poses for the old figure (see WKF) · kq their time scale
   np the place in the five-strike chain the next press continues from · br lays an Askbrand · lift carries him upward when begun in the air · dn spikes an airborne victim down
   trip a low cut takes the legs from light creatures and shoves the heavy ones · va where the drawn smear begins when that is not a0 */
/* key poses: time, blade angle (or the turn of a level cut), hand x y, lean, body drop (negative: off the ground), feet x x, foot lifts, head drop, twist. Equal neighbours are held frames */
const WKF = {
  c1: [[0, -2.25, 6, -24, 0, 0, -5, 5, 0, 0, 0, 0], [0.066, -2.7, 1, -41, -3, -2, -6, 3, 0, 3, -1, -1], [0.083, -2.72, 1, -41, -3, -2, -6, 3, 0, 3, -1, -1], [0.15, 0.38, 12, -21, 7, 4, -9, 12, 0, 0, 1, 1], [0.2, 0.44, 12, -19, 8, 5, -9, 12, 0, 0, 2, 1], [0.34, 0.36, 10, -21, 5, 3, -8, 10, 0, 0, 0, 1]],
  c2: [[0, 0.36, 10, -21, 5, 3, -8, 10, 0, 0, 0, 1], [0.066, 0.3, 4, -17, 7, 6, -9, 9, 0, 0, 2, -1], [0.083, 0.3, 4, -17, 7, 6, -9, 9, 0, 0, 2, -1], [0.15, -2.0, 7, -43, 0, -3, -2, 11, 2, 0, -1, 1], [0.21, -2.3, 4, -43, -2, -3, -3, 10, 0, 0, -1, 1], [0.36, -2.15, 5, -40, -1, -1, -4, 9, 0, 0, 0, 0]],
  c3: [[0, 2.9, 9, -30, -2, 2, -7, 7, 0, 0, 0, -1], [0.08, 2.75, 9, -29, -4, 4, -8, 8, 0, 0, 1, -1], [0.1, 2.75, 9, -29, -4, 4, -8, 8, 0, 0, 1, -1], [0.183, -0.6, 9, -29, 5, 3, -9, 11, 0, 0, 0, 1], [0.3, -2.5, 8, -28, 2, 3, -8, 9, 0, 0, 1, 1], [0.4, -2.7, 8, -27, 2, 3, -8, 8, 0, 0, 1, 1]],
  c4: [[0, 3.05, -6, -27, 2, 3, -8, 8, 0, 0, 1, 1], [0.1, 2.8, -9, -18, 6, 7, -10, 9, 0, 0, 2, -1], [0.117, 2.8, -9, -18, 6, 7, -10, 9, 0, 0, 2, -1], [0.183, -1.75, 5, -43, -2, -4, -6, 6, 0, 3, -1, 1], [0.24, -2.1, 3, -44, -3, -5, -6, 5, 0, 4, -2, 1], [0.42, -1.95, 3, -42, -2, -3, -6, 6, 0, 1, -1, 0]],
  c5: [[0, -1.95, 3, -42, -2, -3, -6, 6, 0, 1, -1, 0], [0.11, -2.6, -1, -46, -4, -9, -5, 5, 6, 8, -2, -1], [0.185, -2.75, -2, -49, -5, -13, -4, 4, 10, 12, -2, -1], [0.2, -2.75, -2, -49, -5, -13, -4, 4, 10, 12, -2, -1], [0.267, 1.05, 9, -22, 9, 9, -11, 12, 0, 0, 2, 1], [0.31, 1.12, 9, -21, 9, 10, -11, 12, 0, 0, 3, 1], [0.5, 1.08, 8, -23, 7, 8, -10, 11, 0, 0, 2, 0], [0.62, 0.9, 8, -25, 3, 4, -8, 9, 0, 0, 1, 0]],
  up: [[0, 0.9, 5, -17, 5, 6, -9, 8, 0, 0, 2, -1], [0.066, 1.0, 3, -15, 7, 8, -10, 8, 0, 0, 2, -1], [0.083, 1.0, 3, -15, 7, 8, -10, 8, 0, 0, 2, -1], [0.15, -2.3, 3, -46, -3, -7, -5, 5, 3, 5, -2, 1], [0.21, -2.6, 1, -46, -4, -7, -5, 5, 2, 4, -2, 1], [0.38, -2.25, 4, -40, -1, -2, -5, 5, 0, 0, -1, 0]],
  low: [[0, 2.8, 9, -14, 3, 8, -9, 8, 0, 0, 2, -1], [0.08, 2.6, 9, -13, 2, 9, -10, 9, 0, 0, 2, -1], [0.1, 2.6, 9, -13, 2, 9, -10, 9, 0, 0, 2, -1], [0.167, -0.6, 10, -12, 7, 9, -10, 12, 0, 0, 2, 1], [0.28, -2.3, 8, -13, 4, 8, -9, 10, 0, 0, 2, 1], [0.38, -2.5, 8, -14, 3, 6, -8, 9, 0, 0, 1, 1]],
  thr: [[0, -0.12, -5, -27, -3, 2, -7, 5, 0, 0, 0, -1], [0.07, -0.2, -14, -26, -8, 4, -9, 1, 0, 2.5, -1, -1], [0.133, -0.22, -14, -26, -8, 4, -9, 1, 0, 2.5, -1, -1], [0.2, 0, 14, -28, 9, 4, -11, 13, 0, 0, 1, 1], [0.27, 0, 13, -28, 8, 4, -11, 13, 0, 0, 1, 1], [0.4, -0.25, 8, -27, 4, 2, -8, 9, 0, 0, 0, 0]],
  lp: [[0, 0.9, 5, -17, 5, 6, -9, 8, 0, 0, 2, -1], [0.066, 1.05, 3, -14, 8, 9, -10, 8, 0, 0, 3, -1], [0.083, 1.05, 3, -14, 8, 9, -10, 8, 0, 0, 3, -1], [0.15, -2.3, 3, -46, -3, -2, -3, 4, 1, 6, -2, 1], [0.21, -2.6, 1, -46, -4, -1, -2, 5, 2, 9, -2, 1], [0.38, -2.3, 3, -42, -1, 0, -4, 5, 5, 9, -1, 0]] };
{ const W = MOVES[0].l, P7 = W[7], B = { fx: null, hit: null, grd: 0, fin: 0, hv: 0, up: 0, bot: 14 };
  const dirt = (h, f) => { if (h.onG) { sparksDir(h.x - f * 6, h.y - 2, f, 7, '#ff9ac0'); dust(h.x - f * 10, 4); noise(0.08, 1800, 0.12, 2); } };
  W.length = 0; W.push(null,
    { ...B, n: 'shoulder cut', ty: 'arc', K: WKF.c1, d: 0.34, act: [0.083, 0.15], can: 0.23, a0: -2.35, a1: 0.4, r: 56, top: -62, dmg: 2.0, kb: 70, hs: 0.05, sk: 3, kx: 2, lunge: 80, rg: 6, cut: 0.9 },
    { ...B, n: 'rising return', ty: 'arc', K: WKF.c2, d: 0.36, act: [0.083, 0.15], can: 0.24, a0: 0.4, a1: -2.0, r: 58, top: -66, dmg: 2.3, kb: 60, up: 80, hs: 0.055, sk: 3, kx: 2, lunge: 150, rg: 6, cut: -0.95 },
    { ...B, n: 'girdle sweep', ty: 'flat', K: WKF.c3, d: 0.4, act: [0.1, 0.183], can: 0.29, a0: 2.75, a1: -0.6, r: 60, top: -38, bot: -21, fy: -29, dmg: 2.8, kb: 170, hs: 0.07, sk: 4, kx: 4, lunge: 90, rg: 8, cut: 0.05 },
    { ...B, n: 'furrow cut', ty: 'arc', K: WKF.c4, bur: 1, d: 0.42, act: [0.117, 0.183], can: 0.3, a0: 1.7, a1: -1.75, va: 2.8, r: 60, top: -72, dmg: 3.0, kb: 40, up: 200, hs: 0.07, sk: 5, kx: 2, lunge: 60, rg: 8, cut: -1.3, fx: dirt },
    { ...B, n: 'gravestroke', ty: 'arc', K: WKF.c5, bur: 2, d: 0.62, act: [0.2, 0.267], a0: -2.6, a1: 1.05, r: 64, top: -76, dmg: 5.5, kb: 210, up: 160, dn: 340, hs: 0.13, sk: 8, kx: 5, lunge: 110, rg: 12, hv: 1, fin: 1, slam: 0.25, sx: 46, cut: 1.35 },
    { ...B, n: 'skyward cut', ty: 'arc', K: WKF.lp, d: 0.38, act: [0.083, 0.15], can: 0.26, a0: 1.0, a1: -2.3, r: 62, top: -104, bot: 4, dmg: 2.4, kb: 30, up: 250, lift: 270, hs: 0.06, sk: 4, kx: 1, lunge: 30, rg: 6, cut: -1.25 });
  W[7] = { ...P7, br: 1 }; /* the plunge: unchanged until the air attacks are redone */
  W[8] = { ...W[6], K: WKF.up, n: 'rising from the roll', np: 2, r: 60, top: -84, dmg: 3, up: 150, kb: 110, lunge: 120, lift: 0, br: 1 };
  W[9] = { ...W[6], K: WKF.up, n: 'launcher', kq: 0.38 / 0.42, d: 0.42, act: [0.092, 0.166], can: 0, r: 60, dmg: 3.6, up: 330, kb: 40, hs: 0.1, sk: 6, lunge: 40, rg: 9, hv: 1, fin: 1, lift: 0, br: 1 };
  W[10] = { ...W[5], n: 'ground slam', kq: 0.62 / 0.66, d: 0.66, act: [0.213, 0.284], slam: 0.266, r: 68, dmg: 6.4, kb: 260, up: 200, hs: 0.15, sk: 10, rg: 12, sx: 50, br: 1 };
  W[11] = { ...W[3], n: 'running sweep', np: 3, lunge: 240, dmg: 3.2, kb: 200, r: 62, can: 0.3, br: 1 };
  W[12] = { ...W[3], n: 'air slash', nx: 0, d: 0.34, act: [0.083, 0.167], can: 0.26, top: -42, bot: 4, dmg: 2.6, kb: 120, lunge: 60, br: 1 };
  W[13] = { ...B, n: 'falling wheel', ty: 'circ', nx: 0, d: 0.44, act: [0.1, 0.3], a0: -0.9, a1: -0.9 + PI * 2, r: 54, top: -84, bot: 34, dmg: 3.0, kb: 90, dn: 300, hs: 0.06, sk: 4, kx: 2, lunge: 50, rg: 7, cut: 1.2, br: 1 };
  W[14] = { ...B, n: 'reaping sweep', ty: 'flat', K: WKF.low, d: 0.38, act: [0.1, 0.167], can: 0.27, a0: 2.6, a1: -0.6, r: 58, top: -15, bot: 8, fy: -6, sy: 16, trip: 1, dmg: 2.2, kb: 190, hs: 0.055, sk: 3, kx: 3, lunge: 40, rg: 6, cut: 0.08 };
  W[15] = { ...B, n: 'long thrust', ty: 'thr', K: WKF.thr, d: 0.4, act: [0.133, 0.2], can: 0.29, a0: 0, a1: 0, r: 76, top: -36, bot: -21, fy: -28, dmg: 2.6, kb: 150, hs: 0.06, sk: 3, kx: 4, lunge: 170, rg: 6, cut: 0 }; }
const WVID = { up: 6, low: 14, thrust: 15 };
/* which way the stick points when the attack key goes down: '' · 'up' (an up key held) · 'low' (a down key held) · 'thrust' (away, then toward, then the key) */
function wVar(h) { const d = mvOf(h) || h.face; if (edKeys(h).some(c => keys[c])) return 'low'; if (h.km.jump.some(c => c !== 'Space' && keys[c])) return 'up';
  return h.dk1 === d && h.dk0 === -d && mvOf(h) === d && time - h.dt1 < 0.35 && h.dt1 - h.dt0 < 0.35 ? 'thrust' : ''; }
/* the strike a press begins: [move, place in the chain, name of the variant] */
function wStart(h, from) { if (from === 'dash') return h.onG ? [11, 3, 'run'] : [12, 0, 'air']; if (from === 'roll') return [8, 2, 'rise']; const v = wVar(h);
  if (!h.onG) return v === 'low' ? [13, 0, 'airspin'] : v === 'up' && h.vy < 0 ? [6, 0, 'up'] : [12, 0, 'air'];
  return [WVID[v] || 1, 1, v]; }
/* the strike a buffered press chains into: the next place of the five, taken by a variant if the stick asked for one; the fifth is always the gravestroke */
function wNext(h, M) { const v = h.bufV || ''; if (M.nx === 0 || M.fin) return null; if (!h.onG) return h.combo === 6 ? (v === 'low' ? [13, 0, 'airspin'] : [12, 0, 'air']) : null;
  const np = (M.np || h.atkN || 0) + 1; if (np < 2 || np > 5) return null; return np === 5 ? [5, 5, ''] : [WVID[v] || np, np, v]; }
/* THE HIT. The blade is tested where it really travels: between the last tested moment of the cut and this one it is laid out as a few straight lines (shoulder to point for a
   swing, a level line for a sweep or a thrust) and each creature's box, cut down to the heights this cut reaches, is tried against them. One hit per creature and swing (e.hitId).
   The damage rules are heroHit's own (js/game.js): keep the two in step. */
function wSeg(x0, y0, x1, y1, bx0, by0, bx1, by1) { let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
  if (dx === 0) { if (x0 < bx0 || x0 > bx1) return false; } else { let a = (bx0 - x0) / dx, b = (bx1 - x0) / dx; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false; }
  if (dy === 0) { if (y0 < by0 || y0 > by1) return false; } else { let a = (by0 - y0) / dy, b = (by1 - y0) / dy; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false; }
  return true; }
function wCut(h, M, u0, u1) { const f = h.face, R = M.r + 2, circ = M.ty === 'circ', spin = M.ty === 'spin', mid = circ || spin || M.ty === 'wave', px = h.x + (mid ? 0 : f * 4), py = h.y - (circ ? 24 : 29), top = h.y + M.top, bot = h.y + M.bot, wr = h.wrath > 0, e0 = spin ? u0 : ease(u0), e1 = spin ? u1 : ease(u1), sp = M.a1 - M.a0, fy = h.y + (M.fy || -29);
  const n = M.ty === 'thr' ? 1 : max(1, Math.ceil(abs(sp) * (e1 - e0) / 0.16)); let any = false;
  for (const e of ens) { if (e.dead || e.st === 'spawn' || e.hitId === h.sw) continue; const ew = e.w + 3, ddx = e.x - h.x; if (abs(ddx) > R + ew + 8) continue;
    const bx0 = e.x - ew, bx1 = e.x + ew, by0 = max(e.y - e.h - 3, top), by1 = min(e.y + 3, bot); if (by0 > by1) continue;
    let hit = !mid && !M.ng && bx1 > h.x - 9 && bx0 < h.x + 9 && M.ty !== 'thr' || M.ty === 'thr' && bx1 > h.x - 9 && bx0 < px + f * 20 && ddx * f > -9; /* inside his guard: the blade passes through where he stands */
    for (let i = 0; i <= n && !hit; i++) { const a = M.a0 + sp * (e0 + (e1 - e0) * i / n);
      if (M.ty === 'arc' || circ) hit = wSeg(px + cos(a) * f * 6, py + sin(a) * 6, px + cos(a) * f * R, py + sin(a) * R, bx0, by0, bx1, by1);
      else if (M.ty === 'flat') { const c = cos(a); hit = wSeg(px, fy, px + f * R * (c < 0 ? c * 0.6 : c), fy, bx0, by0, bx1, by1); }
      else if (spin) { const q = (M.hf || virvAt)(a), c = cos(a) * f, cp = cos(q[1]); hit = wSeg(px + c * 6, h.y + q[0], px + c * cp * R, h.y + q[0] - sin(q[1]) * R, bx0 - 3, by0 - 3, bx1 + 3, by1 + 3); } /* the whirl: the blade as it lies at this point of the turn, seen from the side */
      else if (M.ty === 'wave') hit = wSeg(px - R, fy, px + R, fy, bx0, by0, bx1, by1);
      else hit = wSeg(px, fy, px + f * (20 + (R - 20) * e1), fy, bx0, by0, bx1, by1); }
    if (!hit) continue; e.hitId = h.sw; any = true; const dir = ddx * f < -8 ? -f : f, heavy = !!M.hv, D = EDEF[e.type], light = D && !D.fly && D.hp <= 8 && e.type !== 'brute' && e.type !== 'boss';
    let d = M.dmg * (h.dmgM || 1) * (wr ? 2 : 1), crit = false; if (heavy && has(h, 'tyngd')) d *= 1.35; if (has(h, 'skarp') && random() < 0.25) { d *= 2; crit = true; } if (heavy && has(h, 'bodel') && e.type !== 'boss' && e.hp - d < e.max * 0.25) { d = max(d, e.hp + 1); crit = true; }
    const air = e.y < GY - 3; critF = crit; hitM = M.trip && light ? WTRIP : M; hitMelee = true; damage(e, d, dir, heavy); hitM = null; hitMelee = false; if (has(h, 'blod') && h.st !== 'dead') h.hp = min(h.mhp, h.hp + 1);
    if (M.dn && air && !e.dead && D && !D.fly && e.type !== 'brute' && e.type !== 'boss' && e.elite !== 'skold') e.vy = M.dn; /* struck out of the air: driven into the ground */ }
  for (const p of props) { if (p.dead || p.hitId === h.sw) continue; const dx = mid ? abs(p.x - h.x) : (p.x - h.x) * f; if (dx > -10 && dx < R + 2 + p.w && h.y > GY - p.h - 30) { p.hitId = h.sw; any = true; hitProp(p, M.dmg, mid ? sign(p.x - h.x) || f : f, !!M.hv); } } return any; }
const WPLF = { n: 'falling point', ty: 'arc', a0: PI / 2, a1: PI / 2, r: 50, top: -30, bot: 30, dmg: 5, hv: 0, hs: 0.04, sk: 5, kx: 0, kb: 40, up: 0, rg: 6, cut: 1.57, dn: 420, act: [0, 1], d: 1 };
const WTRIP = { n: 'trip', hs: 0.055, sk: 3, kx: 2, kb: 30, up: 130, rg: 6, cut: 0.08, stag: 1 };
/* the smear of a light cut, for the old figure: a crescent along the blade's own line, its head keeping pace with the blade (it runs on the strike's own clock, so a hit stop holds it
   too), white on the cutting edge; then it thins, breaks into shards and the last slivers lift off. kind 'arc'; a thrust ('thr') leaves straight streaks instead. */
function wClock(q, h) { if ((h.st === 'atk' || q.sk && h.st === 'skill') && h.sw === q.sw) { const s = h.t - q.h0; q.ls = s; q.lt = time; if (s < q.ct || q.fol) { q.x = h.x + q.ox; q.y = h.y + q.oy; q.gy = h.onG ? h.y : 1e9; } return s; } return (q.ls || 0) + (time - (q.lt || q.t)); }
function uxArc(q, a, u, pass, h) { if (!pass) return; const s = wClock(q, h), p = s - q.ct; if (p > 0.15) return; const C = q.p ? UXP : h.wrath > 0 ? UXW : UXD, f = q.f, sp = q.a1 - q.a0, hd = clamp(ease(clamp(s / q.ct, 0, 1)) + 0.12, 0, 1), fr = p < 0 ? 0 : p < 0.05 ? 1 : p < 0.1 ? 2 : 3, TH = q.w * [1, 1, 0.6, 0.3][fr], n = Math.ceil(abs(sp) * q.r / 2), dr = fr === 3 ? 3 : 0, tq = floor(time * 12);
  for (let i = 0; i <= n * hd; i++) { const k = i / n, e = k / hd, an = q.a0 + sp * k, sn = sin(an), c = cos(an) * f, sg = i >> 2; if (fr === 2 && hash(sg, 3) < 0.26 || fr === 3 && hash(sg, 3) < 0.6) continue;
    const th = max(2, TH * e ** 1.3 * (e > 0.92 ? (1 - e) / 0.08 : 1) * (0.78 + 0.44 * hash(sg, 5)));
    for (let rr = -2; rr <= th + 1.5; rr += 1.5) { const rad = q.r - rr + dr, px = round(q.x + c * rad), py = round(q.y + sn * rad); if (py > q.gy - 2) continue; const v = rr / th;
      uxR(px, py, 2, 2, rr < 0 || rr > th ? C[0] : fr === 0 ? (v < 0.4 ? '#ffffff' : v < 0.7 ? C[3] : C[2]) : fr === 1 ? (rr < 2.5 ? '#ffffff' : v < 0.34 ? C[3] : v < 0.68 ? C[2] : C[1]) : fr === 2 ? (v < 0.3 ? C[3] : v < 0.6 ? C[2] : C[1]) : v < 0.5 ? C[2] : C[1]); }
    if (fr > 0 && fr < 3 && i % 7 === 3 && e > 0.25) { const rad = q.r - th - 5 - ((tq + sg) & 1) * 2; uxR(round(q.x + c * rad), round(q.y + sn * rad), 2, 2, C[1]); } } }
function uxThr(q, a, u, pass, h) { if (!pass) return; const s = wClock(q, h), p = s - q.ct; if (p > 0.12) return; const C = q.p ? UXP : h.wrath > 0 ? UXW : UXD, f = q.f, hd = clamp(ease(clamp(s / q.ct, 0, 1)) + 0.1, 0, 1), fr = p < 0 ? 0 : p < 0.04 ? 1 : p < 0.08 ? 2 : 3, X = round(q.x), Y = round(q.y);
  for (let j = -1; j <= 1; j++) { const L = round((q.r - abs(j) * 14) * hd), x0 = abs(j) * 10 + (fr > 1 ? (fr - 1) * 10 : 0), y = Y + j * 5 - 1; if (L <= x0) continue;
    for (let x = x0; x < L; x += 2) { if (fr === 2 && hash(x >> 3, j + 4) < 0.3 || fr === 3 && hash(x >> 3, j + 4) < 0.65) continue; const e = x / L, px = f > 0 ? X + x : X - x - 2;
      if (!j) { uxR(px, y - 1, 2, 4, C[0]); uxR(px, y, 2, 2, fr < 2 ? (e > 0.45 ? '#ffffff' : C[3]) : C[2]); } else { uxR(px, y, 2, 1, fr < 2 && e > 0.6 ? C[3] : e > 0.3 ? C[2] : C[1]); } } } }
const UXW = ['#16041f', '#8a1a58', '#ff5a94', '#ffd0e4'];
/* what a warrior's strike throws off as its cut begins (the old figure's smear is not pushed while the new figure draws him: it has its own ribbon) */
function wStrikeFx(h, M) { const f = h.face, up = M.ty === 'arc' && M.a1 < M.a0, m = M.fin ? 1.7 : 1, ct = M.act[1] - M.act[0]; capeKick(h, f * (up ? -1 : 1) * 2.2 * m, up ? -2.4 : -1.3 * m); if (M.fx) M.fx(h, f);
  if (M.lift && !h.aup) { h.aup = 1; h.vy = min(h.vy, -M.lift); if (h.onG) { h.onG = false; h.jumps = max(h.jumps || 0, 1); dust(h.x, 4); } } /* the skyward cut carries him up with it, from the ground too: up + attack is a leaping cut */
  if (typeof W3D !== 'undefined' && W3D && typeof W3D_CLIPS !== 'undefined') return;
  if (M.ty === 'arc') uxPush(h, { k: 'arc', ox: f * 4, oy: -29, f, a0: M.va ?? M.a0, a1: M.a1 + (up ? -0.12 : 0.12), r: M.r + 8, w: M.fin ? 17 : 11, ct, sw: h.sw, h0: M.act[0], d: 0.7 });
  else if (M.ty === 'circ') uxPush(h, { k: 'arc', ox: 0, oy: -24, f, a0: M.a0, a1: M.a1, r: M.r + 6, w: 10, ct, sw: h.sw, h0: M.act[0], fol: 1, d: 0.8 });
  else if (M.ty === 'thr') uxPush(h, { k: 'thr', ox: f * 2, oy: -28, f, r: M.r + 6, ct, sw: h.sw, h0: M.act[0], d: 0.6 }); }
/* ---------- the paladin's blows (patk): weight, the shield and holy light. Five blows, each on its own line, each beginning where the one before it ended ----------
   ty  'arc' the hammer swings in the picture plane round the shoulder (a0 -> a1) · 'flat' a level sweep round him (a0 -> a1 is the turn: 0 ahead, PI/2 the near side, PI behind;
       bk how far of the reach it keeps behind him) · 'shd' the shield face driven forward · 'wave' a shock along the ground, both ways
   top, bot  the blow reaches no higher / lower than this, measured from his feet · fy the height of a level blow · K key poses for the old figure (PKF) · kq their time scale
   np the place in the chain the next press continues from · shk the ground shock a finisher throws when its head lands [reach, damage, lift] · trip as the warrior's low cut
   key poses: time, hammer angle (or the turn of a level sweep), hand x y, lean, body drop, feet x x, foot lifts, head drop, twist, shield hand x y, both hands on the shaft,
   near-side pass (the head swings past his near leg, toward the viewer: drawn shortened and allowed below the ground line). Equal neighbours are held frames */
const PKF = {
  c1: [[0, -2.5, 5, -23, 0, 0, -5, 5, 0, 0, 0, 0, 8, -25, 0, 0], [0.07, -2.9, -1, -42, -3, -1, -6, 3, 0, 2.5, -1, -1, 7, -27, 0, 0], [0.1, -2.92, -1, -42, -3, -1, -6, 4, 0, 2.5, -1, -1, 7, -27, 0, 0], [0.17, 0.3, 12, -20, 7, 4, -9, 12, 0, 0, 1, 1, 16, -25, 0, 0], [0.22, 0.38, 12, -19, 8, 5, -9, 12, 0, 0, 2, 1, 17, -24, 0, 0], [0.36, 0.3, 10, -21, 5, 3, -8, 10, 0, 0, 0, 1, 14, -25, 0, 0]],
  c2: [[0, 0.3, 10, -21, 5, 3, -8, 10, 0, 0, 0, 1, 14, -25, 0, 0], [0.06, 0.24, 6, -17, 7, 6, -9, 9, 0, 0, 2, 1, 15, -22, 0, 0], [0.09, 0.24, 6, -17, 7, 6, -9, 9, 0, 0, 2, 1, 15, -22, 0, 0], [0.16, -2.05, 4, -42, -1, -2, -4, 10, 1.5, 0, -1, -1, 9, -26, 0, 0], [0.22, -2.4, 1, -42, -3, -2, -4, 9, 0, 0, -1, -1, 9, -27, 0, 0], [0.36, -2.3, 2, -41, -2, -1, -5, 8, 0, 0, 0, -1, 9, -27, 0, 0]],
  c3: [[0, -2.3, 2, -41, -2, -1, -5, 8, 0, 0, 0, -1, 9, -27, 0, 0], [0.05, -2.55, -2, -40, -4, 2, -6, 4, 0, 2, 0, -1, 3, -26, 0, 0], [0.07, -2.55, -2, -40, -4, 2, -6, 4, 0, 2, 0, -1, 3, -26, 0, 0], [0.14, -2.75, -5, -37, 9, 3, -10, 13, 0, 0, 1, 1, 24, -27, 0, 0], [0.19, -2.8, -5, -36, 10, 4, -10, 13, 0, 0, 1, 1, 25, -26, 0, 0], [0.32, -2.6, -3, -38, 5, 2, -8, 10, 0, 0, 0, 0, 16, -26, 0, 0]],
  c4: [[0, -2.6, -3, -38, 5, 2, -8, 10, 0, 0, 0, 0, 16, -26, 0, 0], [0.09, -3.38, -12, -20, -2, 5, -9, 7, 0, 0, 1, -1, 8, -25, 0, 0], [0.13, -3.4, -13, -19, -3, 6, -9, 7, 0, 0, 1, -1, 8, -25, 0, 1], [0.2, -7.7, 8, -40, 2, -3, -5, 9, 0, 3, -2, 1, 11, -25, 0, 1], [0.26, -8, 6, -42, 0, -4, -5, 8, 0, 3, -2, 1, 9, -25, 0, 0], [0.44, -8.05, 4, -42, -1, -2, -5, 7, 0, 1, -1, 0, 8, -25, 0, 0]],
  c5: [[0, -1.77, 4, -42, -1, -2, -5, 7, 0, 1, -1, 0, 8, -25, 0, 0], [0.12, -2.3, 0, -44, -4, -6, -5, 5, 3, 5, -2, -1, 2, -40, 1, 0], [0.2, -2.55, -2, -45, -5, -8, -4, 4, 5, 7, -2, -1, 0, -41, 1, 0], [0.22, -2.55, -2, -45, -5, -8, -4, 4, 5, 7, -2, -1, 0, -41, 1, 0], [0.29, 0.3, 12, -17, 9, 9, -11, 12, 0, 0, 2, 1, 8, -18, 1, 0], [0.33, 0.34, 12, -16, 9, 10, -11, 12, 0, 0, 3, 1, 8, -17, 1, 0], [0.5, 0.3, 12, -17, 8, 9, -10, 11, 0, 0, 2, 0, 8, -18, 1, 0], [0.64, 0.2, 10, -20, 4, 4, -8, 9, 0, 0, 1, 0, 6, -21, 1, 0]],
  up: [[0, -2.5, 5, -23, 0, 0, -5, 5, 0, 0, 0, 0, 8, -25, 0, 0], [0.07, 0.4, 8, -17, 6, 7, -8, 8, 0, 0, 2, 1, 4, -18, 1, 0], [0.1, 0.4, 8, -17, 6, 7, -8, 8, 0, 0, 2, 1, 4, -18, 1, 0], [0.17, -1.8, 3, -45, -2, -5, -5, 5, 2, 4, -2, 0, 4, -40, 1, 0], [0.23, -2, 2, -45, -3, -5, -5, 5, 1, 3, -2, 0, 4, -40, 1, 0], [0.4, -2.2, 3, -40, -1, -1, -5, 5, 0, 0, -1, 0, 5, -36, 1, 0]],
  low: [[0, 2.8, 9, -14, 3, 8, -9, 8, 0, 0, 2, -1, 12, -19, 0, 0], [0.08, 2.6, 9, -13, 2, 9, -10, 9, 0, 0, 2, -1, 11, -18, 0, 0], [0.1, 2.6, 9, -13, 2, 9, -10, 9, 0, 0, 2, -1, 11, -18, 0, 0], [0.17, -0.6, 10, -12, 7, 9, -10, 12, 0, 0, 2, 1, 16, -18, 0, 0], [0.28, -2.3, 8, -13, 4, 8, -9, 10, 0, 0, 2, 1, 13, -19, 0, 0], [0.4, -2.5, 8, -14, 3, 6, -8, 9, 0, 0, 1, 1, 12, -20, 0, 0]],
  run: [[0, 2.9, 9, -30, -2, 2, -7, 7, 0, 0, 0, -1, 8, -25, 0, 0], [0.08, 2.75, 9, -29, -4, 4, -8, 8, 0, 0, 1, -1, 7, -24, 0, 0], [0.1, 2.75, 9, -29, -4, 4, -8, 8, 0, 0, 1, -1, 7, -24, 0, 0], [0.18, -0.6, 9, -29, 6, 3, -9, 12, 0, 0, 0, 1, 15, -24, 0, 0], [0.3, -2.5, 8, -28, 3, 3, -8, 9, 0, 0, 1, 1, 12, -25, 0, 0], [0.4, -2.7, 8, -27, 2, 3, -8, 8, 0, 0, 1, 1, 11, -25, 0, 0]],
  thr: [[0, -2.5, 5, -23, 0, 0, -5, 5, 0, 0, 0, 0, 8, -25, 0, 0], [0.08, -3.3, -6, -22, -4, 3, -8, 3, 0, 1.5, 1, -1, 5, -27, 0, 0], [0.12, -3.32, -6, -22, -4, 3, -8, 3, 0, 1.5, 1, -1, 5, -27, 0, 0], [0.18, -3.42, -7, -21, 10, 4, -11, 12, 0, 0, 2, 1, 24, -26, 0, 0], [0.24, -3.42, -7, -21, 10, 5, -8, 13, 2, 0, 2, 1, 25, -26, 0, 0], [0.3, -3.42, -7, -21, 10, 4, -12, 11, 0, 2, 2, 1, 25, -26, 0, 0], [0.46, -3.2, -5, -22, 4, 2, -8, 9, 0, 0, 0, 0, 14, -26, 0, 0]] };
{ const P = MOVES[1].l, P7 = P[7], B = { fx: null, hit: null, grd: 0, fin: 0, hv: 0, up: 0, bot: 14 };
  const clang = h => sfx.clang(), shove = (h, f) => { noise(0.07, 420, 0.3, 0.9); };
  P.length = 0; P.push(null,
    { ...B, n: 'oath stroke', ty: 'arc', K: PKF.c1, d: 0.36, act: [0.1, 0.17], can: 0.24, a0: -2.5, a1: 0.45, r: 38, top: -58, dmg: 2.3, kb: 90, hs: 0.055, sk: 3, kx: 2, lunge: 80, rg: 6, cut: 0.9 },
    { ...B, n: 'backhand return', ty: 'arc', K: PKF.c2, d: 0.36, act: [0.09, 0.16], can: 0.23, a0: 0.45, a1: -2.1, r: 38, top: -60, dmg: 2.4, kb: 70, up: 70, hs: 0.055, sk: 3, kx: 2, lunge: 110, rg: 6, cut: -0.95 },
    { ...B, n: 'shield bash', ty: 'shd', K: PKF.c3, d: 0.32, act: [0.07, 0.14], can: 0.2, a0: 0, a1: 0, r: 26, top: -44, bot: -8, fy: -27, dmg: 1.8, kb: 200, hs: 0.06, sk: 3, kx: 3, lunge: 150, rg: 6, cut: 0, stag: 1, grd: 0.2, fx: shove, hit: clang },
    { ...B, n: 'lifting blow', ty: 'arc', K: PKF.c4, d: 0.44, act: [0.13, 0.2], can: 0.29, a0: 2.4, a1: -1.45, r: 38, top: -72, dmg: 3.1, kb: 40, up: 230, hs: 0.075, sk: 5, kx: 2, lunge: 60, rg: 8, cut: -1.3 },
    { ...B, n: 'bell stroke', ty: 'arc', K: PKF.c5, d: 0.64, act: [0.22, 0.29], a0: -2.55, a1: 0.5, r: 40, top: -76, dmg: 5.2, kb: 200, up: 150, dn: 340, hs: 0.13, sk: 8, kx: 5, lunge: 90, rg: 12, hv: 1, fin: 1, slam: 0.31, sx: 48, shk: [36, 2, 110], cut: 1.35 },
    { ...B, n: 'sunward blow', ty: 'arc', K: PKF.up, d: 0.4, act: [0.1, 0.17], can: 0.28, a0: 0.5, a1: -1.9, r: 40, top: -104, bot: 4, dmg: 2.5, kb: 30, up: 240, hs: 0.06, sk: 4, kx: 1, lunge: 20, rg: 6, cut: -1.3 });
  P[7] = { ...P7, n: 'hammerfall', ty: 'wave', a0: 0, a1: 0, top: -30, bot: 8, fy: -8, mk: 44 }; /* the plunge: its landing is a shock both ways */
  P[8] = { ...P[4], n: 'rising from the roll', np: 2, dmg: 3.2, up: 220, lunge: 120 };
  P[9] = { ...P[4], n: 'launcher', kq: 0.44 / 0.46, d: 0.46, act: [0.136, 0.209], can: 0, r: 40, dmg: 3.4, up: 320, kb: 40, hs: 0.1, sk: 6, lunge: 40, rg: 9, hv: 1, fin: 1 };
  P[10] = { ...P[5], n: 'ground slam', kq: 0.64 / 0.68, d: 0.68, act: [0.234, 0.308], slam: 0.33, r: 42, dmg: 5.4, kb: 260, up: 190, hs: 0.15, sk: 10, rg: 12, sx: 50, shk: [58, 3, 160] };
  P[11] = { ...B, n: 'running blow', ty: 'flat', K: PKF.run, np: 2, d: 0.4, act: [0.1, 0.18], can: 0.29, a0: 2.75, a1: -0.6, r: 38, top: -40, bot: -18, fy: -29, dmg: 2.6, kb: 220, hs: 0.07, sk: 4, kx: 4, lunge: 240, rg: 7, cut: 0.05 };
  P[12] = { ...P[1], n: 'air blow', nx: 0, d: 0.36, can: 0.26, top: -48, bot: 16, dmg: 2.9, kb: 130, dn: 260, lunge: 50 };
  P[13] = { ...B, n: 'hammer drop', ty: 'wave', ps: 7, nx: 0, plg: 1, drp: 1, d: 0.4, act: [0.12, 0.2], a0: 0, a1: 0, r: 26, top: -30, bot: 8, fy: -8, dmg: 3.0, kb: 120, up: 90, hs: 0.07, sk: 5, kx: 0, lunge: 0, rg: 7, cut: 1.5, slam: 0.125, sx: 6 };
  P[14] = { ...B, n: 'low sweep', ty: 'flat', K: PKF.low, d: 0.4, act: [0.1, 0.17], can: 0.28, a0: 2.6, a1: -0.6, r: 38, top: -15, bot: 8, fy: -6, sy: 16, trip: 1, dmg: 2.2, kb: 190, hs: 0.055, sk: 3, kx: 3, lunge: 40, rg: 6, cut: 0.08 };
  P[15] = { ...B, n: 'shield charge', ty: 'shd', K: PKF.thr, d: 0.46, act: [0.12, 0.3], can: 0.34, a0: 0, a1: 0, r: 28, top: -46, bot: -6, fy: -26, dmg: 2.6, kb: 300, up: 40, hs: 0.07, sk: 4, kx: 4, lunge: 280, rg: 7, cut: 0, stag: 1, grd: 0.34, fx: shove, hit: clang }; }
/* the landing of a plunge: crouched over the head on the ground, held, then he rises */
const PLK = [[0, 0.3, 11, -15, 9, 11, -11, 12, 0, 0, 3, 1, 15, -17, 0, 0], [0.04, 0.34, 11, -14, 9, 12, -11, 12, 0, 0, 3, 1, 15, -16, 0, 0], [0.2, 0.3, 11, -15, 9, 11, -11, 12, 0, 0, 3, 1, 15, -17, 0, 0], [0.44, 0.1, 9, -21, 3, 3, -8, 8, 0, 0, 1, 0, 10, -24, 0, 0]];
const PVID = { up: 6, low: 14, thrust: 15 };
/* the blow a press begins and the blow a buffered press chains into: [move, place in the chain, name of the variant] (the stick is read by wVar, as for the warrior) */
function pStart(h, from) { if (from === 'dash') return h.onG ? [11, 2, 'run'] : [12, 0, 'air']; if (from === 'roll') return [8, 2, 'rise']; const v = wVar(h);
  if (!h.onG) return v === 'low' ? [13, 0, 'drop'] : [12, 0, 'air']; return [PVID[v] || 1, 1, v]; }
function pNext(h, M) { const v = h.bufV || ''; if (M.nx === 0 || M.fin || !h.onG) return null; const np = (M.np || h.atkN || 0) + 1; if (np < 2 || np > 5) return null; return np === 5 ? [5, 5, ''] : [PVID[v] || np, np, v]; }
/* THE HIT, for the paladin. The hammer is tested where its head really travels: between the last tested moment of the blow and this one the outer part of the shaft and the head
   are laid out as a few straight lines from the shoulder, and each creature's box, cut down to the heights this blow reaches, is tried against them. The shield strikes with its
   face: everything between him and where the face has got to, at the shield's height. One hit per creature and swing (e.hitId). The damage rules are heroHit's own (js/game.js). */
function pCut(h, M, u0, u1) { const f = h.face, R = M.r + 2, ty = M.ty, mid = ty === 'wave', px = h.x + (mid ? 0 : f * 4), py = h.y - 29, top = h.y + M.top, bot = h.y + M.bot, wr = h.wrath > 0, e0 = ease(u0), e1 = ease(u1), sp = M.a1 - M.a0, fy = h.y + (M.fy || -29), bk = M.bk ?? 0.6;
  const n = ty === 'arc' || ty === 'flat' ? max(1, Math.ceil(abs(sp) * (e1 - e0) / 0.16)) : 1; let any = false;
  for (const e of ens) { if (e.dead || e.st === 'spawn' || e.hitId === h.sw) continue; const ew = e.w + 3, ddx = e.x - h.x; if (abs(ddx) > R + ew + 8) continue;
    const bx0 = e.x - ew, bx1 = e.x + ew, by0 = max(e.y - e.h - 5, top), by1 = min(e.y + 5, bot); if (by0 > by1) continue;
    let hit = ty === 'arc' && !M.ng && bx1 > h.x - 9 && bx0 < h.x + 9; /* inside his guard: the shaft passes through where he stands */
    if (ty === 'shd') { const d = 8 + (R - 8) * e1, fa = px + f * d, y0 = fy - 14, y1 = fy + 13; hit = by1 >= y0 && by0 <= y1 && (f > 0 ? bx1 > h.x - 6 && bx0 < fa : bx0 < h.x + 6 && bx1 > fa); }
    else if (mid) hit = wSeg(px - R, fy, px + R, fy, bx0, by0, bx1, by1);
    else for (let i = 0; i <= n && !hit; i++) { const a = M.a0 + sp * (e0 + (e1 - e0) * i / n), c = cos(a);
      if (ty === 'arc') hit = wSeg(px + c * f * R * 0.4, py + sin(a) * R * 0.4, px + c * f * R, py + sin(a) * R, bx0, by0, bx1, by1);
      else hit = wSeg(px, fy, px + f * R * (c < 0 ? c * bk : c), fy, bx0, by0, bx1, by1); }
    if (!hit) continue; e.hitId = h.sw; any = true; const dir = mid ? sign(ddx) || f : ddx * f < -8 ? -f : f, heavy = !!M.hv, D = EDEF[e.type], light = D && !D.fly && D.hp <= 8 && e.type !== 'brute' && e.type !== 'boss';
    let d = M.dmg * (h.dmgM || 1) * (wr ? 1.5 : 1), crit = false; if (heavy && has(h, 'tyngd')) d *= 1.35; if (has(h, 'skarp') && random() < 0.25) { d *= 2; crit = true; } if (heavy && has(h, 'bodel') && e.type !== 'boss' && e.hp - d < e.max * 0.25) { d = max(d, e.hp + 1); crit = true; }
    const air = e.y < GY - 3; critF = crit; hitM = M.trip && light ? WTRIP : M; hitMelee = true; damage(e, d, dir, heavy); hitM = null; hitMelee = false; if (has(h, 'blod') && h.st !== 'dead') h.hp = min(h.mhp, h.hp + 1);
    if (M.dn && air && !e.dead && D && !D.fly && e.type !== 'brute' && e.type !== 'boss' && e.elite !== 'skold') e.vy = M.dn; }
  for (const p of props) { if (p.dead || p.hitId === h.sw) continue; const dx = mid ? abs(p.x - h.x) : (p.x - h.x) * f; if (dx > -10 && dx < R + 2 + p.w && h.y > GY - p.h - 30) { p.hitId = h.sw; any = true; hitProp(p, M.dmg, mid ? sign(p.x - h.x) || f : f, !!M.hv); } } return any; }
/* the falling head of the plunge and of the hammer drop: it strikes what it meets on the way down (same swing as the landing, so nothing is struck twice) */
const PPLF = { n: 'falling head', ty: 'arc', ng: 1, a0: PI / 2, a1: PI / 2, r: 30, top: -24, bot: 26, dmg: 5, hv: 0, hs: 0.04, sk: 5, kx: 0, kb: 40, up: 0, rg: 6, cut: 1.57, dn: 420, act: [0, 1], d: 1 }, PDRF = { ...PPLF, dmg: 3, sk: 3, rg: 5 };
/* true while the new 3D figure draws the paladin (its file sets P3D and P3D_CLIPS): the old figure's smears are then not pushed */
const p3On = () => typeof P3D !== 'undefined' && P3D && typeof P3D_CLIPS !== 'undefined';
/* what a paladin's blow throws off as its head starts to travel: cloth, its own sound, and for the old figure a gold smear along the head's path (straight streaks for the shield) */
function pStrikeFx(h, M) { const f = h.face, up = M.ty === 'arc' && M.a1 < M.a0, m = M.fin ? 1.7 : 1, ct = M.act[1] - M.act[0]; capeKick(h, f * (up ? -1 : 1) * 2.2 * m, up ? -2.4 : -1.3 * m); if (M.fx) M.fx(h, f);
  if (p3On()) return;
  if (M.ty === 'arc') uxPush(h, { k: 'arc', p: 1, ox: f * 4, oy: -29, f, a0: M.a0, a1: M.a1 + (up ? -0.1 : 0.1), r: M.r + 12, w: M.fin ? 15 : 10, ct, sw: h.sw, h0: M.act[0], d: 0.7 });
  else if (M.ty === 'shd') uxPush(h, { k: 'thr', p: 1, ox: f * 12, oy: M.fy + 1, f, r: M.r + 10, ct: min(ct, 0.09), sw: h.sw, h0: M.act[0], fol: 1, d: 0.6 }); }
/* a finisher's head lands: the ground answers. A shock runs out both ways (it strikes what the hammer itself did not), light stands up along it, the floor cracks under the head */
function pSlam(h, M) { if (!h.onG) return; const f = h.face, ix = h.x + f * (M.sx || 40), gy = h.y, S = M.shk;
  sfx.holy(); sfx.heavy(); noise(0.3, 140, 0.5, 0.8, 0, 60); shake = max(shake, S ? 5 + S[0] / 12 : 4); dust(ix, S ? 9 : 5); kickY += S ? 3 : 1;
  for (let i = 0; i < 10; i++) part(ix + rnd(-6, 6), gy - rnd(2, 30), rnd(-20, 20), -rnd(60, 200), rnd(0.4, 0.8), i % 2 ? '#fff6d0' : '#ffc850', { add: 1, g: -40, tr: 1 });
  const mk = S ? S[0] : M.mk || 0; if (S) pCut(h, { n: 'shock', ty: 'wave', a0: 0, a1: 0, r: S[0], top: -24, bot: 8, fy: -8, dmg: S[1], hv: 0, hs: 0.05, sk: 4, kx: 0, kb: 150, up: S[2], rg: 4, cut: -1.2, stag: 1 }, 0, 1);
  if (!mk) return; const n = max(2, round(mk / 15)); for (let i = 1; i <= n; i++) for (const s of [1, -1]) gmarks.push({ x: ix + s * i * 13 - f * (M.sx || 40) * (i / n), y: gy, life: 1.1, max: 1.1, c: 3, sp: 26 - i * 4, dl: i * 0.04 }); if (gmarks.length > 40) gmarks.splice(0, gmarks.length - 40);
  if (gy >= GY - 2) { fxCrack(ix); rubble(ix, GY - 1, GY - 5, mk > 40 ? 4 : 2, f); } if (mk > 40) quake(h.x, 0.6); }
/* the pose the old figure shows (for the 3D figure to fall back on): from the key table while a blow runs, else the last pose drawn */
function palPose(h) { if (!h || !h.id) return null; const M = h.st === 'atk' ? MV(h) : null;
  if (M && M.K) { const q = ukf(M.K, h.t * (M.kq || 1)), fl = M.ty === 'flat'; return { ang: fl ? 0.1 : q[1], hx: q[2], hy: q[3], lean: q[4], by: q[5], f1x: q[6], f2x: q[7], f1l: q[8], f2l: q[9], hdy: q[10], tw: q[11], ox: q[12], oy: q[13], two: q[14] > 0.5 ? 1 : 0, th: fl ? q[1] : null }; }
  const v = h.vp; return v ? { ang: v.ang, hx: v.hx, hy: v.hy, lean: v.lean, by: v.by, f1x: v.f1x, f2x: v.f2x, f1l: v.f1l, f2l: v.f2l, hdy: 0, tw: v.tw, ox: v.ox, oy: v.oy, two: 0, th: null } : null; }
const MV = h => { const t = MOVES[h.id ? 1 : 0].l; return t[h.combo] || t[1]; };
const ULT = [{ end: 2.0, b: [[0.5, 'spirit'], [0.66, 'sl'], [0.78, 'sl'], [0.9, 'sl'], [1.02, 'sl'], [1.14, 'sl'], [1.4, 'rise'], [1.5, 'rain']] }, { end: 2.2, b: [[0.5, 'sky'], [0.72, 'ring'], [1.22, 'drop'], [1.42, 'fall'], [1.55, 'bless']] }];
// everything on screen takes it; a boss loses a fixed share of its full health instead
function ultAll(h, dmg, pct, M) { const un = ufx.length; ultAll0(h, dmg, pct, M); for (let i = ufx.length - 1; i >= un; i--) if (ufx[i].k === 'spd') ufx.splice(i, 1); } // no speed-line fans over an ultimate: its own shapes carry the blow
function ultAll0(h, dmg, pct, M) { const gb = typeof GB !== 'undefined' && GB.on && GB.S ? GB.S : null; let gbHit = false; // the giant: one open part takes the share of the giant's own health (its own code caps a hit and holds phase lines), its other parts take nothing
  for (const e of ens) { if (e.dead || e.st === 'spawn') continue; const part = gb && e !== gb && (e.open !== undefined || e.max > 1e8); if (gb && (e === gb || part)) { if (e === gb || !e.open || gbHit) continue; gbHit = true; H0 = h; hitM = M; damage(e, gb.max * pct / (e.mult || 1), sign(e.x - h.x) || h.face, true); hitM = null; continue; }
    if (abs(e.x - camX - W / 2) > W / 2 + 40) continue; const boss = e === bossRef || e.type === 'boss' || !!e.boss; H0 = h; hitM = M; damage(e, boss ? min(e.max, 1e6) * pct : dmg, sign(e.x - h.x) || h.face, true); hitM = null; } H0 = h; }
function ultBeat(h, k, n) { const f = h.face, c = 0, gy = h.y, tx = h.x + f * 70; h.sw++;
  if (!h.id && ultBeatW(h, k, n)) return;
  if (k === 'spirit') { uxPush(h, { k: 'pil', x: h.x + f * 8, d: 0.9, c, w: 15 }); for (let i = 1; i <= 5; i++) for (const s of [1, -1]) gmarks.push({ x: h.x + s * i * 18, y: gy, life: 1.2, max: 1.2, c, sp: 42 - i * 5, dl: i * 0.04 }); gsPush(h, { x: h.x + f * 8, y: gy, L: 190, p: 0 }); shake = max(shake, 10); hs = max(hs, 0.1); h.bst = { x: h.x + f * 8, y: gy - 30, t: time, p: 0 }; sfx.thunder(); capeKick(h, -f * 3, -7); }
  else if (k === 'sl') { const i = n - 1, a = [0.42, -0.5, 0.18, -0.3, 0.6][i % 5]; uxPush(h, { k: 'sl', x: camX + W / 2 + [-70, 60, -20, 90, 0][i % 5], y: GY - 70 + [10, -20, 30, 0, -10][i % 5], a, d: 0.34, c }); ultAll(h, 2.2, 0.014, { hs: 0.03, sk: 5, kx: i % 2 ? -3 : 3, kb: 50, up: 70, rg: 0, cut: a, stag: 1 }); shake = max(shake, 7); sfx.swing(); capeKick(h, (i % 2 ? 4 : -4), -2); }
  else if (k === 'rise') { uxPush(h, { k: 'pil', x: h.x + f * 34, d: 0.85, c, w: 30 }); uxPush(h, { k: 'sl', x: h.x + f * 34, y: GY - 110, a: -0.22 * f, v: 1, d: 0.45, c }); ultAll(h, 8, 0.05, { hs: 0.16, sk: 14, kx: 0, kb: 220, up: 320, rg: 0, cut: -1.3, stag: 1 }); h.bst = { x: h.x + f * 34, y: gy - 40, t: time, p: 0 }; { const q = h.gs && h.gs[h.gs.length - 1]; if (q) q.r = time; gsDebris(h.x + f * 8, gy, 14, 100); } hs = max(hs, 0.14); shake = max(shake, 16); chromaT = max(chromaT, 0.05); kickY -= 8; slow = max(slow, 0.25); sfx.boom(); sfx.heavy(); capeKick(h, -f * 5, -9); gmarks.push({ x: h.x + f * 34, y: gy, life: 1.6, max: 1.6, c }); }
  else if (k === 'rain') { for (let i = 0; i < 70; i++) part(camX + rnd(0, W), rnd(-30, 60) - VY, rnd(-25, 25), rnd(110, 260), rnd(0.9, 1.6), i % 3 ? '#a8163c' : i % 2 ? '#ff7a3a' : '#e03464', { g: 220, s: i % 4 ? 1 : 2, add: i % 3 ? 0 : 1, stick: i % 3 ? 1 : 0 }); }
  else if (k === 'sky') { uxPush(h, { k: 'sky', x: tx, d: 1.5 }); sfx.holy(); }
  else if (k === 'ring') { uxPush(h, { k: 'ring', x: tx, y: gy, d: 1.5 }); sfx.bell(); shake = max(shake, 4); }
  else if (k === 'drop') { uxPush(h, { k: 'ham', x: tx, y: gy, d: 0.75 }); sfx.swing(); }
  else if (k === 'fall') { ultAll(h, 12, 0.11, { hs: 0.2, sk: 16, kx: 0, kb: 260, up: 280, rg: 0, cut: 1.3, stag: 1 }); h.bst = { x: tx, y: gy - 30, t: time, p: 1 }; gsPush(h, { x: tx, y: gy, L: 190, p: 1 }).r = time; gsDebris(tx, gy, 14, 110); hs = max(hs, 0.16); shake = max(shake, 18); chromaT = max(chromaT, 0.05); kickY += 9; slow = max(slow, 0.3); sfx.boom(); sfx.bell(); sfx.heavy(); shockRing(tx, gy - 1, 150, 3, 0.5); uxPush(h, { k: 'lit', x: tx, y: gy, f, d: 1.1 });
    for (const x of heroes) { if (x.st === 'dead') { x.st = 'idle'; x.t = 0; x.hp = 50; x.inv = 2; x.y = GY; star(x.x, GY - 20, 70, 3); } else x.hp = min(x.mhp || 100, x.hp + 12); } }
  else if (k === 'bless') { for (let i = 0; i < 26; i++) part(tx + rnd(-150, 150), rnd(0, 90), rnd(-12, 12), rnd(20, 60), rnd(1, 1.8), i % 2 ? '#fff6d0' : '#ffd870', { add: 1, g: 14, s: i % 3 ? 1 : 2 }); } }
/* the warrior's ultimate, staged: he coils over the blade dragged behind him, rips it upright and it ignites with a mantle of dark flame at his back (spirit); a falling cut, a rising
   backhand, two turns of a level cut and a rising cut that lifts him off the floor (the five sl beats); he hangs, then buries the blade and the floor tears open ahead of him (rise); embers (rain) */
function ultBeatW(h, k, n) { const f = h.face, gy = h.y;
  if (k === 'spirit') { uxPush(h, { k: 'aur', x: h.x, y: gy, d: 3 }); shake = max(shake, 8); hs = max(hs, 0.06); sfx.thunder(); capeKick(h, -f * 3, -7); return 1; }
  if (k === 'sl') { const i = (n - 1) % 5, D = [[-2.3, 0.9, 78, 1, -30], [1.0, -2.5, 84, 1, -30], [3.6, -0.4, 92, 0.2, -21], [3.6, -0.4, 104, 0.3, -31, 0.4], [1.9, -1.75, 88, 1, -32]][i]; // five cuts: down across the front, back up, a low level turn, a second turn on a tilted plane (high behind, low in front), the rising cut
    uxPush(h, { k: 'cut', x: h.x + f * 4, y: gy + D[4], gy, f, a0: D[0], a1: D[1], r: D[2], sq: D[3], tl: D[5] || 0, d: 0.3 }); ultAll(h, 2.2, 0.014, { hs: 0.03, sk: 5, kx: i % 2 ? -3 : 3, kb: 50, up: 70, rg: 0, cut: [0.9, -0.9, 0.05, -0.05, -1.2][i], stag: 1 }); shake = max(shake, 6); sfx.swing(); capeKick(h, (i % 2 ? 4 : -4), -2); return 1; }
  if (k === 'rise') { const ix = h.x + f * 48; uxPush(h, { k: 'gey', x: ix, y: gy, f, d: 1.0 }); ultAll(h, 8, 0.05, { hs: 0.16, sk: 14, kx: 0, kb: 220, up: 320, rg: 0, cut: 1.3, stag: 1 }); h.bst = { x: ix, y: gy - 10, t: time, p: 0 }; gsPush(h, { x: ix, y: gy, L: 200, p: 0 }).r = time; gsDebris(ix, gy, 14, 100);
    hs = max(hs, 0.14); shake = max(shake, 16); chromaT = max(chromaT, 0.05); kickY += 8; slow = max(slow, 0.25); sfx.boom(); sfx.heavy(); capeKick(h, -f * 5, -9); return 1; }
  if (k === 'rain') { for (let i = 0; i < 16; i++) part(h.x + f * 48 + (i - 7.5) * 24 + rnd(-3, 3), gy - 2, rnd(-6, 6), -rnd(30, 80), rnd(0.9, 1.6), i % 3 ? '#e02a6a' : '#ffb0d0', { add: 1, g: -12, s: i % 4 ? 1 : 2 }); return 1; }
  return 0; }
// key poses of the warrior's ultimate: time, blade angle, hand x y, lean, body drop, feet x x, foot lifts, head drop, twist. Equal neighbours are held frames
const UKW = [[0, -2.25, 6, -24, 0, 0, -5, 5, 0, 0, 0, 0], [0.14, -3.38, -8, -17, 7, 7, -11, 10, 0, 0, 2, -1], [0.34, -3.42, -8, -17, 8, 8, -12, 10, 0, 0, 2, -1], [0.4, -1.57, 5, -37, -1, -2, -7, 7, 0, 0, -1, 0], [0.6, -1.62, 5, -38, -2, -2, -7, 7, 0, 0, -1, 0], [0.64, -2.3, 2, -37, -3, -1, -7, 6, 0, 0, -1, -1],
  [0.69, 0.75, 10, -24, 8, 4, -9, 13, 0, 0, 1, 1], [0.76, 0.85, 10, -23, 8, 5, -9, 13, 0, 0, 1, 1], [0.81, -2.4, 1, -38, -3, -2, -8, 9, 0, 3, -1, -1], [0.87, -2.5, 1, -38, -3, -2, -8, 9, 0, 0, -1, -1], [1.11, 2.3, -6, -20, 5, 6, -10, 9, 0, 0, 1, -1], [1.13, 2.3, -6, -20, 5, 6, -10, 9, 0, 0, 1, -1],
  [1.18, -1.75, 3, -39, -2, -9, -5, 5, 6, 9, -1, 1], [1.3, -2.35, 0, -40, -4, -12, -4, 4, 8, 11, -2, -1], [1.36, -2.45, 0, -40, -4, -11, -4, 4, 8, 11, -2, -1], [1.41, 1.3, 9, -22, 9, 9, -11, 12, 0, 0, 2, 1], [1.66, 1.3, 9, -22, 9, 9, -11, 12, 0, 0, 2, 1], [1.9, 1.38, 8, -23, 6, 7, -10, 11, 0, 0, 3, 0], [2.0, 1.2, 8, -25, 3, 4, -8, 9, 0, 0, 1, 0]];
function ukf(K, t) { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = ease(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)); return a.map((v, j) => v + (b[j] - v) * u); }
const VIRV = { coil: 0.14, end: 0.8, d: 1.02 }; // whirlwind: coil, the turns, the planted stop
// the two turns of the warrior's ultimate, by blade angle (0.5 down to 0.5 - 4 PI): hand height, blade pitch, crouch. The first turn is low and level, the second stands up into a tilted plane
function ultAt(th) { const u = (0.5 - th) / (PI * 4), k = ease(clamp((u - 0.42) / 0.16, 0, 1)); return [-22 - 7 * k, k * (0.1 - 0.5 * cos(th)), 6 - 4 * k]; }
/* ---------- the paladin's two skills and his ultimate, staged (patk). js/game.js used to fire both skills on the press; from here the press only pays and starts the motion, and the
   hammer leaves the hand (kast, at PSKT.kast[0]) or the ground is hallowed (vigd, at PSKT.vigd[0]) when the motion gets there. What is thrown or laid down is exactly what game.js
   made (same shot, same zone, same costs). If he is knocked out of the motion before that moment the mana comes back (h.skP holds it until then).
   PSK: key poses as PKF. PUK: the ultimate on its own clock: hammer raised, planted (the burst), the shield thrust up at the opened sky (ring), the hammer hauled out of the ground
   and overhead in both hands, arched back under it as the great one drops, and down with it (fall) ---------- */
const PSKT = { kast: [0.14, 0.4], vigd: [0.16, 0.44] };
const PSK = {
  kast: [[0, -1.2, 6, -30, 0, 0, -7, 7, 0, 0, 0, 0, 9, -26, 0, 0], [0.1, -3.5, -9, -37, -5, 1, -8, 4, 0, 2, -1, -1, 14, -29, 0, 0], [0.14, -1.1, 6, -42, 3, 1, -9, 9, 0, 0, 0, 0, 10, -26, 0, 0], [0.19, 0.5, 12, -24, 8, 4, -10, 12, 2, 0, 2, 1, 4, -22, 0, 0], [0.3, 0.5, 12, -24, 7, 4, -10, 12, 1, 0, 2, 1, 4, -22, 0, 0], [0.4, 0.2, 9, -27, 2, 1, -8, 8, 0, 0, 0, 0, 9, -26, 0, 0]],
  vigd: [[0, -1.4, 6, -32, 0, 0, -7, 7, 0, 0, 0, 0, 9, -26, 0, 0], [0.09, -1.57, 5, -45, -2, -3, -7, 6, 0, 0, -2, 0, 9, -27, 1, 0], [0.16, 1.5, 10, -36, 5, 9, -10, 9, 0, 0, 3, 0, 10, -24, 1, 0], [0.34, 1.5, 10, -36, 5, 9, -10, 9, 0, 0, 3, 0, 10, -24, 1, 0], [0.44, -1.2, 7, -30, 1, 1, -8, 8, 0, 0, 0, 0, 9, -26, 0, 0]] };
const PUK = [[0, -2.37, 3, -35, 1, 0, -7, 7, 0, 0, 0, 0, 8, -27, 0, 0], [0.35, -1.57, 4, -41, -1, -2, -7, 7, 0, 0, -1, 0, 8, -31, 0, 0], [0.4, 1.57, 8, -22, 4, 7, -7, 9, 0, 0, 2, 0, 9, -25, 0, 0], [0.5, 1.57, 8, -22, 4, 7, -7, 9, 0, 0, 2, 0, 9, -25, 0, 0],
  [0.62, 1.5, 7, -24, 2, 6, -7, 9, 0, 0, 1, 0, 12, -30, 0, 0], [0.72, 1.45, 6, -25, 0, 4, -7, 8, 0, 0, -2, 0, 13, -44, 0, 0], [0.95, 1.45, 6, -25, 0, 4, -7, 8, 0, 0, -2, 0, 13, -44, 0, 0], [1.12, -1.57, 5, -45, -2, -3, -7, 6, 0, 0, -2, 0, 9, -27, 1, 0],
  [1.22, -2.6, -2, -45, -5, -4, -6, 5, 2, 4, -2, -1, 0, 0, 1, 0], [1.34, -2.95, -5, -44, -6, -5, -5, 4, 5, 7, -2, -1, 0, 0, 1, 0], [1.42, 0.32, 12, -16, 10, 10, -12, 13, 0, 0, 3, 1, 0, 0, 1, 0], [1.8, 0.3, 12, -17, 9, 9, -11, 12, 0, 0, 2, 1, 0, 0, 1, 0], [2.15, 0.1, 9, -22, 3, 3, -8, 8, 0, 0, 1, 0, 9, -25, 1, 0]];
function pSkillStart(h, slot) { const k = typeof SKILLS !== 'undefined' && SKILLS[1] && SKILLS[1][slot]; if (k !== 'kast' && k !== 'vigd') return false; if (!has(h, k) || !(h.st === 'idle' || h.st === 'run')) return true;
  const c = k === 'vigd' ? 40 : 25; if (h.mana < c) { sfx.no(); return true; } h.mana -= c; h.st = 'cast'; h.t = 0; h.did = false; h.rel = null; h.hv = ''; h.hitOk = 0; h.cl = 0; h.ck = k; h.skP = c; if (k === 'kast') tone(200, 320, 0.12, 0.1, 'triangle'); return true; }
function pSkill(h, dt) { const T = PSKT[h.ck]; h.vx *= 1 - min(1, dt * 12);
  if (!h.did && h.t >= T[0]) { h.did = true; h.skP = 0;
    if (h.ck === 'kast') { shots.push({ x: h.x + h.face * 14, y: h.y - 24, vx: h.face * 300, vy: 0, life: 2.4, mine: 1, own: h, ham: 1, t: 0, hit: new Set() }); sfx.swing(); tone(300, 520, 0.2, 0.15, 'triangle'); capeKick(h, -h.face * 3, -3); }
    else { if (holyZ.length > 3) holyZ.shift(); holyZ.push({ x: h.x, y: h.y, life: 7, max: 7, r: 52, own: h, tk: 0.55 }); sfx.holy(); star(h.x, h.y - 4, 60, 3); shockRing(h.x, h.y - 2, 60, 3, 0.55); kickY += 3; shake = max(shake, 4); gmarks.push({ x: h.x + h.face * 9, y: h.y, life: 1.6, max: 1.6, c: 3 }); dust(h.x + h.face * 9, 5); noise(0.12, 200, 0.2); capeKick(h, -h.face * 2, -4); } }
  return h.t > T[1]; }
/* ---------- the warrior's two skills (w3datk). js/game.js starts them (useSkill: key, cost, state) and used to strike a box on both sides of him; from here the blade itself is
   tested, where it lies (wCut), and the old box code in js/game.js no longer runs for the warrior (updSkill is wrapped below).
   VIRVELHUGG (virvel): he coils, then turns three and a half times and the blade changes height on the way round: a LOW pass at the ankles, a LEVEL pass at the belt, a RISING pass
   that climbs to the heads, and a last FALLING turn from high behind him down into the ground ahead, where he stops planted. He drifts forward (or where the stick says).
   One hit per creature and pass, on whichever side the blade is, at the height it is at. WVK: the turn (0 ahead, PI behind), the hands' height, the blade's pitch, his crouch.
   FALLHUGG (fall): a RISING cut rips up as he springs (it lifts what it catches), the blade wheels back over his head in flight, a FALLING cleave comes down through the air
   in front of him, and the landing throws a low wave both ways. h.skT counts the progress (plain number). */
const WVK = [[-2.7, -15, -0.2, 9], [0.8, -15, -0.2, 9], [2.6, -26, 0, 4], [7.0, -26, 0, 3], [11.6, -27, 0.3, 0], [13.4, -28, 0.3, -1], [15.7, -36, 0.9, -2], [18.85, -19, -0.42, 7]];
function virvAt(th) { const K = WVK; let i = 0; while (i < K.length - 2 && th >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = ease(clamp((th - a[0]) / (b[0] - a[0]), 0, 1)); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; }
const WVP = (() => { const B = { ty: 'spin', r: 54, top: -140, bot: 16, hv: 0, hs: 0.02, sk: 2, kx: 1, kb: -45, up: 0 };
  return [{ ...B, n: 'whirl: low pass', a0: -2.7, a1: PI / 2, dmg: 3.0, rg: 7, cut: 0.1 }, { ...B, n: 'whirl: level pass', a0: PI / 2, a1: PI * 2.5, dmg: 3.2, rg: 7, cut: 0.05 }, { ...B, n: 'whirl: rising pass', a0: PI * 2.5, a1: PI * 4.5, dmg: 3.4, rg: 8, cut: -0.3 },
    { ...B, n: 'whirl: falling stop', a0: PI * 4.5, a1: PI * 6, dmg: 4.0, hs: 0.06, sk: 5, kx: 3, kb: 250, up: 130, rg: 8, cut: 0.9, stag: 1 }]; })();
const WDIVE = [{ n: 'dive: rising cut', ty: 'arc', a0: 1.0, a1: -2.3, r: 58, top: -100, bot: 8, dmg: 1.5, hv: 0, hs: 0.04, sk: 3, kx: 1, kb: 30, up: 210, rg: 3, cut: -1.25 },
  { n: 'dive: falling cleave', ty: 'arc', ng: 1, a0: -2.6, a1: 1.3, r: 60, top: -96, bot: 34, dmg: 3.5, hv: 1, hs: 0.07, sk: 6, kx: 3, kb: 120, up: 0, dn: 380, rg: 3, cut: 1.3, stag: 1 },
  { n: 'dive: landing wave', ty: 'wave', a0: 0, a1: 0, r: 62, top: -34, bot: 8, fy: -8, dmg: 3.5, hv: 1, hs: 0.12, sk: 11, kx: 0, kb: 240, up: 210, rg: 3, cut: 1.3, stag: 1 }];
function wSkSmear(h, M, ct) { if (typeof W3D !== 'undefined' && W3D && typeof W3D_CLIPS !== 'undefined') return; const f = h.face; uxPush(h, { k: 'arc', ox: f * 4, oy: -29, f, a0: M.a0, a1: M.a1 + (M.a1 < M.a0 ? -0.12 : 0.12), r: M.r + 8, w: M.hv ? 16 : 11, ct, sw: h.sw, h0: h.t, sk: 1, d: 0.7 }); }
function wSkill(h, dt) { const mv = mvOf(h), c = h.wrath > 0 ? 1 : 0, f = h.face;
  if (h.skill === 'virvel') { const V = VIRV, spin = h.t >= V.coil && h.t < V.end, th = spinAng(h.t), q = virvAt(th), cp = cos(q[1]), bx = h.x + cos(th) * f * 52 * cp, tipY = h.y + q[0] - sin(q[1]) * 52, col = c ? '#ff5a94' : '#e03464';
    h.vx += ((spin ? (mv ? mv * 110 : f * 60) : mv * 30) - h.vx) * min(1, dt * 10);
    if (h.t >= V.coil) { const p1 = th + 2.7, p0 = min(h.skT, p1); if (p1 > h.skT) { for (const P of WVP) { const b0 = P.a0 + 2.7, b1 = P.a1 + 2.7; if (p1 <= b0 || p0 >= b1) continue; if (p0 <= b0) { h.sw++; sfx.swing(); } wCut(h, P, (max(p0, b0) - b0) / (b1 - b0), (min(p1, b1) - b0) / (b1 - b0)); } h.skT = p1; } }
    if (spin) { if (h.onG && tipY > h.y - 9) { if (random() < dt * 60) part(bx, h.y - 1, -sin(th) * f * rnd(60, 150), -rnd(10, 60), rnd(0.3, 0.6), T.ramp[4 + floor(random() * 3)], { s: 2, g: 200 }); if (sin(th) > 0.93 && random() < dt * 90) sparksDir(bx, h.y - 2, cos(th) > 0 ? 1 : -1, 2, col); }
      if (random() < dt * 50) part(bx, tipY, -sin(th) * f * 30, -rnd(20, 70), rnd(0.25, 0.5), random() < 0.5 ? col : c ? '#ffd0e4' : '#8a3ac8', { add: 1, g: -30 }); }
    else if (h.t >= V.end && !h.did) { h.did = true; const ix = h.x + f * 46; shockRing(ix, h.y - 1, 60, c, 0.4); dust(ix, 9); dust(h.x - f * 8, 5); shake = max(shake, 6); kickX += f * 3; kickY += 2; sfx.heavy(); capeKick(h, f * 7, -5); if (h.onG && h.y >= GY - 2) { fxCrack(ix); rubble(ix, GY - 1, GY - 5, 2, f); } }
    if (h.t > V.d) { if (mv) h.face = mv; setSt('idle'); } }
  else { const land = h.onG && h.t > 0.12; if (random() < dt * 70) part(h.x + rnd(-5, 5), h.y - rnd(8, 30), -h.vx * 0.2, rnd(-20, 20), 0.35, c ? '#ffb0d0' : '#e02a6a', { add: 1, tr: 1 });
    if (h.skT < 1 && h.t >= 0.04) { const u1 = clamp((h.t - 0.04) / 0.12, 0.001, 1); if (!h.skT) wSkSmear(h, WDIVE[0], 0.12); wCut(h, WDIVE[0], h.skT, u1); h.skT = u1; }
    if (h.vy > 20 || land) { if (h.skT < 2) { h.skT = 2; h.sw++; sfx.swing(); wSkSmear(h, WDIVE[1], 0.26); } const u1 = land ? 1 : clamp((h.vy - 20) / 200, 0, 1); if (u1 > h.skT - 2 || land) { wCut(h, WDIVE[1], h.skT - 2, u1); h.skT = 2 + u1; } }
    if (land) { h.sw++; wCut(h, WDIVE[2], 0, 1); if (h.ux) for (const q of h.ux) if (q.sk) q.gy = h.y; h.vx = 0; /* planted: the landing pose is held unless he is steered out of it */ for (let i = 1; i <= 4; i++) for (const s of [1, -1]) gmarks.push({ x: h.x + s * i * 15, y: h.y, life: 1.2, max: 1.2, c, sp: 30 - i * 4, dl: i * 0.045 }); if (gmarks.length > 40) gmarks.splice(0, gmarks.length - 40);
      capeKick(h, 0, -8); star(h.x + f * 30, h.y - 4, 90, c); shockRing(h.x + f * 20, h.y - 1, 90, c, 0.45); quake(h.x, 0.9); shake = max(shake, 11); kickY += 5; flash = max(flash, 0.08); chromaT = max(chromaT, 0.05); sfx.boom(); dust(h.x + f * 30, 16); rubble(h.x + f * 36, GY - 1, GY - 6, 4, 0); setSt('idle'); }
    else if (h.t > 1.6) setSt('idle'); } }
if (typeof updSkill === 'function' && !updSkill._w) { const u0 = updSkill; updSkill = function (h, dt) { if (h.id || h.st !== 'skill' || h.skill !== 'virvel' && h.skill !== 'fall') return u0(h, dt); wSkill(h, dt); }; updSkill._w = 1; }
if (typeof useSkill === 'function' && !useSkill._w) { const u0 = useSkill; useSkill = function (h, slot) { if (h.id && pSkillStart(h, slot)) return; const s0 = h.st; u0(h, slot); if (!h.id && h.st === 'skill' && s0 !== 'skill') { h.skT = 0; h.sw++; } }; useSkill._w = 1; }
// what a strike throws off as it starts (crescent, cloth, its own sparks), and what the ground does when a finisher lands
function strikeFx(h, M) { if (!h.id && M.ty) return wStrikeFx(h, M); if (h.id && M.ty) return pStrikeFx(h, M); const f = h.face, d = M.spin || M.thrust ? 1 : M.a1 > M.a0 ? 1 : -1, m = M.fin ? 1.7 : 1;
  if (M.arc) arcs.push({ o: h, f, a0: M.arc[0], a1: M.arc[1], r: M.r, life: M.fin ? 0.24 : 0.19, max: M.fin ? 0.24 : 0.19, wide: M.fin ? 1 : 0 });
  capeKick(h, f * d * 2.2 * m, d > 0 ? -1.3 * m : -2.4); if (M.fx) M.fx(h, f); }
function slamFx(h, M) { if (h.id && M.ty) return pSlam(h, M); if (!h.onG) return; const f = h.face, ix = h.x + f * M.sx, gy = h.y, c = h.id ? 3 : 0;
  if (h.id) { sfx.holy(); shake = max(shake, 4); for (let i = 0; i < 10; i++) part(ix + rnd(-6, 6), gy - rnd(2, 30), rnd(-20, 20), -rnd(60, 200), rnd(0.4, 0.8), i % 2 ? '#fff6d0' : '#ffc850', { add: 1, g: -40, tr: 1 }); return; }
  dust(ix, 10); shake = max(shake, 6); sfx.heavy(); noise(0.3, 140, 0.5, 0.8, 0, 60);
  for (let i = 0; i < 12; i++) part(ix + rnd(-16, 16), gy - 1, rnd(-90, 90), -rnd(80, 230), rnd(0.5, 0.9), T.ramp[5], { g: 600, s: 2 });
  for (let i = 0; i < 8; i++) part(ix + rnd(-10, 10), gy - 2, rnd(-40, 40), -rnd(60, 190), rnd(0.3, 0.7), i % 2 ? '#e03464' : '#8a3ac8', { add: 1, g: 80, tr: 1 });
  if (gy >= GY - 1) { hc.fillStyle = T.ramp[0]; for (let i = 0; i < 5; i++) { let x = ix, y = GY + 1; const a = rnd(0.2, PI - 0.2); for (let k = 0; k < 11; k++) { x += cos(a) * 1.6 + rnd(-1, 1); y += sin(a) * 0.9; hc.fillRect(round(x), round(y), 1, 1); } } } }
// the charged heavy lands: the warrior's great slash (a travelling cut at full charge), the paladin's slam and its judgement wave
/* the warrior's charged blows, one cut for each level: 0 the headsman's cleave (overhead, down in front), 1 the wide reap (a level sweep that also takes what stands behind him),
   2 the sundering wheel (from the ground behind him, over the head and into the ground in front; it also sends the travelling cut). Hit along the blade's line by wCut */
/* the wide reap's plane is tilted: the blade starts high behind him on the near side, comes down round the front at shin height and climbs away behind on the far side */
function reapAt(th) { return [-22, 0.05 - 0.3 * cos(th), 5]; }
const WHVS = [{ n: 'headsman', ty: 'arc', a0: -2.5, a1: 1.15, top: -84, bot: 16, cut: 1.2 }, { n: 'wide reap', ty: 'spin', hf: reapAt, a0: 2.9, a1: -0.5, top: -120, bot: 16, cut: 0.12 }, { n: 'sundering wheel', ty: 'arc', a0: -3.9, a1: 1.2, top: -112, bot: 16, cut: 1.3 }];
function wHeavy(C, lv) { return { ...WHVS[lv], act: [0, C.sw], d: C.rec[lv], r: C.r[lv] - 6, dmg: C.dmg[lv], hv: 1, hs: C.hs[lv], sk: C.sk[lv], kx: C.kx[lv], kb: C.kb[lv], up: lv === 1 ? 110 : C.up[lv], rg: C.rg[lv], stag: 1 }; }
/* the paladin's charged blows, one for each level: 0 the crush (overhead, down in front) · 1 the wide sweep (a level blow right round him: it takes what stands behind him too)
   · 2 the quake blow (from a full wind-up into the ground: the hammer in front, a shock along the ground both ways at six tenths of its damage, and his wave as before).
   PHK: key poses on the clock of the release (as PKF; for the sweep the second number is the turn) */
const PHVS = [{ n: 'crush', ty: 'arc', a0: -2.5, a1: 0.5, top: -84, bot: 16, cut: 1.2 }, { n: 'wide sweep', ty: 'flat', bk: 1, a0: 2.9, a1: -3.4, top: -50, bot: 8, fy: -14, cut: 0.1 }, { n: 'quake blow', ty: 'arc', a0: -2.9, a1: 0.5, top: -112, bot: 16, cut: 1.3 }];
function pHeavy(C, lv) { return { ...PHVS[lv], act: [0, C.sw], d: C.rec[lv], r: C.r[lv] - 9, dmg: C.dmg[lv], hv: 1, hs: C.hs[lv], sk: C.sk[lv], kx: C.kx[lv], kb: C.kb[lv], up: lv === 1 ? 110 : C.up[lv], rg: C.rg[lv], stag: 1 }; }
const PHK = [
  [[0, -1.72, 3, -43, -2, -2, -8, 7, 0, 0, -1, 0, 0, 0, 1, 0], [0.05, -2.25, 0, -45, -4, -5, -7, 5, 0, 3, -2, -1, 0, 0, 1, 0], [0.13, 0.3, 12, -17, 9, 9, -11, 12, 0, 0, 2, 1, 0, 0, 1, 0], [0.17, 0.34, 12, -16, 9, 10, -11, 12, 0, 0, 3, 1, 0, 0, 1, 0], [0.3, 0.3, 12, -17, 8, 9, -10, 11, 0, 0, 2, 1, 0, 0, 1, 0], [0.45, 0.15, 9, -21, 3, 3, -8, 8, 0, 0, 1, 0, 0, 0, 1, 0]],
  [[0, 2.9, 9, -27, 3, 4, -8, 8, 0, 0, 1, -1, 0, 0, 1, 0], [0.13, -3.4, 9, -26, 6, 4, -9, 11, 0, 0, 1, 1, 0, 0, 1, 0], [0.24, -3.95, 8, -26, 4, 3, -8, 10, 0, 0, 1, 1, 0, 0, 1, 0], [0.5, -4.05, 8, -27, 2, 2, -7, 8, 0, 0, 0, 0, 0, 0, 1, 0]],
  [[0, -2.6, -3, -45, -5, -3, -7, 6, 0, 0, -2, -1, 0, 0, 1, 0], [0.06, -2.95, -5, -44, -6, -9, -4, 4, 6, 8, -2, -1, 0, 0, 1, 0], [0.13, 0.3, 12, -16, 10, 10, -12, 13, 0, 0, 3, 1, 0, 0, 1, 0], [0.18, 0.36, 12, -15, 10, 11, -12, 13, 0, 0, 3, 1, 0, 0, 1, 0], [0.38, 0.3, 12, -16, 9, 10, -11, 12, 0, 0, 2, 1, 0, 0, 1, 0], [0.58, 0.15, 9, -21, 3, 3, -8, 8, 0, 0, 1, 0, 0, 0, 1, 0]]];
function heavyHit(h, C, lv) { const f = h.face, ix = h.x + f * 40, gy = h.y, wr = h.wrath > 0; capeKick(h, f * 3.2, -3.6);
  if (h.id) { const M = pHeavy(C, lv), r2 = C.r[lv] - 9; pCut(h, M, 0, 1); if (lv > 1) { pCut(h, { ...M, n: 'quake', ty: 'wave', top: -30, bot: 8, fy: -8, dmg: M.dmg * 0.6, cut: -1.2 }, 0, 1); for (let i = 1; i <= 4; i++) for (const s of [1, -1]) gmarks.push({ x: h.x + s * i * (r2 / 4), y: gy, life: 1.2, max: 1.2, c: 3, sp: 30 - i * 4, dl: i * 0.045 }); if (gmarks.length > 40) gmarks.splice(0, gmarks.length - 40); quake(h.x, 0.9); if (gy >= GY - 2) { fxCrack(ix); rubble(ix, GY - 1, GY - 6, 4, 0); } } } else wCut(h, wHeavy(C, lv), 0, 1);
  shake = max(shake, 9 + lv * 2); flash = max(flash, 0.06 + lv * 0.03); sfx.boom(); dust(ix, h.id ? 6 : 14);
  if (h.id) { shots.push({ x: ix, y: gy - 6, x0: ix, vx: f * 360, vy: 0, life: 0.95, rng: C.rng[lv], dmg: C.wave[lv], mine: 1, pw: 1, own: h, hit: new Set() }); sfx.holy(); }
  else if (lv > 1) shots.push({ x: ix + f * 20, y: GY - 6, vx: f * 300, vy: 0, life: 0.55, mine: 1, wave: 1, dk: 1, own: h });
  for (let i = 0; i < 16 + lv * 6; i++) part(ix + rnd(-20, 20), gy - 1, rnd(-90, 90), -rnd(80, 240 + lv * 40), rnd(0.5, 0.9), T.ramp[5], { g: 600, s: 2 });
  if (gy >= GY - 1) { hc.fillStyle = T.ramp[0]; for (let i = 0; i < 7 + lv * 2; i++) { let x = ix, y = GY + 1; const a = rnd(0.2, PI - 0.2); for (let k = 0; k < 14 + lv * 4; k++) { x += cos(a) * 1.6 + rnd(-1, 1); y += sin(a) * 0.9; hc.fillRect(round(x), round(y), 1, 1); } } } }
function press1(code) {
  const h = H0, km = h.km; if (h.st === 'dead') return; if (km.drop ? km.drop.includes(code) : (code === 'KeyS' && (h.slot ?? h.id) !== 1 || code === 'ArrowDown' && ((h.slot ?? h.id) === 1 || !twoP))) { h.drop = 0.25; if (h.y < GY - 2) h.onG = false; }
  const free = h.st === 'idle' || h.st === 'run', M = h.st === 'atk' ? MV(h) : null, rec = M ? h.t > M.act[1] + 0.02 : h.st === 'heavy' && h.did && h.rel != null && h.t > h.rel + 0.22; // rec: in recovery, where roll and dash may cancel
  if (km.jump.includes(code) && (h.onG || (h.jumps || 0) < 2) && (free || M && (h.t > (M.can || M.d * 0.8) || h.hitOk && h.t > M.act[0] + 0.03))) { if (h.onG) { h.vy = -335; h.jumps = 1; h.tk = 0.12; h.flip = 0; dust(h.x, 4); } else { h.vy = -295; h.jumps = 2; h.flip = 0.42; star(h.x, h.y - 2, 24, h.id ? 3 : 0); noise(0.1, 1200, 0.15); } h.onG = false; setSt('idle'); }
  { const dir = km.r.includes(code) ? 1 : km.l.includes(code) ? -1 : 0; // double-tap a direction: dash
    if (dir) { h.dk0 = h.dk1 || 0; h.dt0 = h.dt1 ?? -9; h.dk1 = dir; h.dt1 = time; if (h.tapK === code && time - h.tapT < 0.25 && (free || rec) && h.stam >= 12 && (h.onG || !h.adash) && !(h.dcd > 0)) { h.tapK = null; h.stam -= 12; h.face = dir; if (!h.onG) h.adash = 1; setSt('dash'); h.sw++; h.inv = max(h.inv, 0.22); h.dcd = 0.4; h.gh = []; h.ghT = 0; h.buf = 0; if (h.onG) dust(h.x - dir * 4, 7); noise(0.16, 900, 0.22); noise(0.1, 2400, 0.1); capeKick(h, -dir * 4, -1); return; } h.tapK = code; h.tapT = time; } }
  const go = (n, pos, v) => { h.combo = n; h.atkN = pos || 0; h.atkVar = v || ''; h.atkU = 0; h.bufV = ''; h.sw++; setSt('atk'); h.plT = 0; sfx.swing(); }, gw = s => go(s[0], s[1], s[2]);
  if (code === km.atk) { const S = h.id ? pStart : wStart; if (h.st === 'dash' && h.t > 0.11) gw(S(h, 'dash')); else if (h.st === 'roll' && h.t > 0.2 && h.onG) gw(S(h, 'roll')); else if (free) gw(S(h, '')); else if (M) { h.buf = 1; h.bufV = wVar(h); } }
  if (code === km.heavy && !free && M && h.atkN >= 1 && h.atkN <= 4 && h.stam >= 15) h.buf = 2;
  if (code === km.heavy && free && !h.onG && h.stam >= 15) { h.stam -= 15; go(7, 0, 'plunge'); }
  if (code === km.heavy && free && h.onG && h.stam >= 25) { h.stam -= 25; h.sw++; setSt('heavy'); h.cl = 0; }
  if (code === km.roll && (free || rec) && h.onG && h.stam >= 22 && !(h.rollAt > time)) { h.rollAt = time + 1.0; h.stam -= 22; const mv = mvOf(h); if (mv) h.face = mv; setSt('roll'); h.sw++; h.inv = 0.36; noise(0.2, 500, 0.2); }
  if (code === km.cast && free && h.mana >= 34) { h.mana -= 34; setSt('cast'); }
  if (code === km.burst && free && h.onG && h.rage >= 100) { h.rage = 0; setSt('burst'); }
}
// game.js throws eight full-height beams and three wide rings when wrath starts: keep every other beam and halve their life (drawing only)
if (typeof burstFx === 'function' && !burstFx._h) { const b0 = burstFx; burstFx = function (h) { const n = beams.length, c0 = chromaT, pn = parts.length; b0(h); chromaT = max(c0, min(chromaT, 0.05)); if (!h.id) for (let i = pn; i < parts.length; i++) { parts[i].c = i % 2 ? '#e02a6a' : '#ffb0d0'; parts[i].dc = '#5a1470'; } let k = n; for (let i = n; i < beams.length; i++) if (0) { const b = beams[i]; b.max = b.max || b.life; b.life *= 0.45; beams[k++] = b; } beams.length = k; }; burstFx._h = 1; }
let BOLTC = null; const BOLTS = () => BOLTC || (BOLTC = [mkSpr(['.....oo...ooo...', '..oo.o1ooo221oo.', '.o11o1222223321o', 'o1222233333ww32o', '.o1122222233321o', '...oo11oo1221oo.', '.....oo..ooo....']), mkSpr(['...oo.....oo....', '.oo11oo.oo21ooo.', 'o1122211122332o.', '.o122333333ww31o', 'o11222222333321o', '.oo1o1122o221oo.', '...o.ooo..ooo...'])]), BOLTP = { o: '#16041f', 1: '#5a1470', 2: '#e02a6a', 3: '#ffb0d0', w: '#ffffff' };
function boltDraw() { const tq = floor(time * 12); for (const s of shots) { if (!s.wbolt) continue; const sg = sign(s.vx) || 1, x = round(s.x), y = round(s.y), S = BOLTS()[tq & 1]; if (sg > 0) spr(S, x - 9, y - 3, BOLTP); else sprM(S, x + 9, y - 3, BOLTP);
    for (let i = 0; i < 3; i++) { const z = i < 2 ? 2 : 1; R(x - sg * (12 + i * 5 + ((tq + i) & 1)) - (sg > 0 ? z - 1 : 0), y + [-2, 1, -1][i] + (((tq >> 1) + i) & 1), z, z, i ? '#5a1470' : '#e02a6a'); } } }
function updHero(dt) {
  const h = H0; if (h.hsT > 0) { h.hsT = max(0, h.hsT - dt); return; } /* game.js's per-actor hit stop: his pose is held */ const mv = mvOf(h); edUpd(h, dt);
  // render-only latches for the skill states that game.js drives (which facing a whirl started in, did a dive just land)
  if (h.st === 'skill' && h.psk !== h.skill) h.sf = h.face;
  if (h.psk === 'fall' && h.st === 'idle' && h.onG) h.slam = 0.42;
  h.psk = h.st === 'skill' ? h.skill : '';
  h.t += dt; h.inv -= dt; h.spA = h.st === 'skill' && h.skill === 'virvel' && h.t < VIRV.end + 0.06 ? spinAng(h.t) - 2.1 : null; h.stam = min(100, h.stam + 30 * dt); h.mana = min(h.mmana || 100, h.mana + 9 * dt); h.hpLag += (h.hp - h.hpLag) * min(1, dt * 4); if (h.wrath > 0) h.wrath -= dt; if (h.guard > 0) h.guard -= dt; if (h.blk > 0) h.blk -= dt;
  const spd = h.wrath > 0 ? 152 : 130;
  switch (h.st) {
    case 'idle': case 'run': h.vx += (mv * spd - h.vx) * min(1, dt * (h.onG ? 20 : 11)); if (mv) h.face = mv; if (h.onG) { const r = abs(h.vx) > 12; if (r !== (h.st === 'run')) h.st = r ? 'run' : 'idle'; if (r) { h.ph += dt * 14; if (floor(h.ph / PI) !== floor((h.ph - dt * 14) / PI)) { dust(h.x, 1); noise(0.05, 300, 0.08); } } } break;
    case 'atk': { const M = MV(h), A0 = M.act[0], A1 = M.act[1];
      if (M.plg) { if (!h.onG) { h.plT = (h.plT || 0) + dt; if (h.plT > 2.5) { setSt('idle'); break; } h.t = min(h.t, A0 - 0.01); if (h.t > 0.09) { h.vy = max(h.vy, 470); if (h.id) { if (M.ty) pCut(h, M.drp ? PDRF : PPLF, 0, 1); } else wCut(h, WPLF, 0, 1); /* the falling point strikes what it meets on the way down */ } else h.vy = min(h.vy, -30); h.vx *= 1 - min(1, dt * 6); break; } else if (h.t < A0) { h.t = A0; h.vx = 0; } } // the plunge hangs a beat, then drops; it strikes when it lands
      h.vx += ((h.t < A1 ? h.face * M.lunge * (h.t < A0 * 0.6 ? 0.25 : 1) : 0) - h.vx) * min(1, dt * 16);
      if (M.grd && h.t < M.grd) h.guard = 0.05;
      if (h.t > A0 && !h.did) { h.did = true; strikeFx(h, M); }
      if (M.slam && h.t > M.slam && h.fxId !== h.sw) { h.fxId = h.sw; slamFx(h, M); }
      if (h.id && M.ty) { if (h.t > A0 && h.t < A1 + 0.034) { const u1 = clamp((h.t - A0) / (A1 - A0), 0, 1), u0 = min(h.atkU || 0, u1); h.atkU = u1; if (pCut(h, M, u0, u1)) { if (!h.hitOk && M.hit) M.hit(h); h.hitOk = 1; } } }
      else if (!h.id && M.ty) { if (M.ty === 'circ') { if (h.onG) { if (h.t < A1) { h.t = A1; h.atkU = 1; } } else if (h.t < A0 + 0.12) h.vy = min(h.vy, 60); else if (h.t < A1 + 0.1) h.vy = max(h.vy, 300); } /* the wheel hangs while it turns, then drops; if the ground comes first the turn is over */ if (h.t > A0 && h.t < A1 + 0.034) { const u1 = clamp((h.t - A0) / (A1 - A0), 0, 1), u0 = min(h.atkU || 0, u1); h.atkU = u1; if (wCut(h, M, u0, u1)) h.hitOk = 1; } }
      else if (h.t > A0 && h.t < A1 + 0.03) { const f0 = h.face; let hit = heroHit(M.r + 4, M.dmg, !!M.hv, M); if (M.both) { h.face = -f0; hit = heroHit(M.r + 4, M.dmg, !!M.hv, M) || hit; h.face = f0; } if (hit) { if (!h.hitOk && M.hit) M.hit(h); h.hitOk = 1; } }
      if (!h.id || M.ty) { const fu = h.buf === 2 && h.atkN >= 1 && h.atkN <= 4 && h.onG && h.stam >= 15, nx = fu ? (h.atkN < 4 ? [9, 0, 'launch'] : [10, 0, 'slam']) : h.buf ? (h.id ? pNext : wNext)(h, M) : null; if (h.t > (M.can || M.d) && nx) { if (fu) h.stam -= 15; h.buf = 0; h.bufV = ''; h.combo = nx[0]; h.atkN = nx[1]; h.atkVar = nx[2]; h.atkU = 0; h.sw++; setSt('atk'); if (mv) h.face = mv; sfx.swing(); break; } }
      else { const fu = h.buf === 2 && h.combo <= 3 && h.onG && h.stam >= 15, nx = fu ? (h.combo < 3 ? 9 : 10) : h.buf && !M.fin ? M.nx ?? (h.combo < 4 ? h.combo + 1 : 0) : 0; if (h.t > (M.can || M.d) && nx) { if (fu) h.stam -= 15; h.buf = 0; h.combo = nx; h.sw++; setSt('atk'); if (mv) h.face = mv; sfx.swing(); break; } }
      if (0) { } else if (h.t > M.d) { h.buf = 0; setSt('idle'); } break; }



    case 'heavy': { const C = MOVES[h.id ? 1 : 0].h, wr = h.wrath > 0; h.vx *= 1 - min(1, dt * 12);
      if (h.rel != null && !h.did && h.t < h.rel) h.rel = null; // a release left over from an earlier swing
      if (h.rel == null) { const lv = h.t >= C.lv[1] ? 2 : h.t >= C.lv[0] ? 1 : 0; // hold to charge: two levels, each announced on the weapon
        if (lv > (h.cl || 0)) { h.cl = lv; h.flare = 0.45; shake = max(shake, 2 + lv); tone(lv > 1 ? 520 : 390, lv > 1 ? 1040 : 780, 0.14, 0.12, 'triangle'); noise(0.1, 2400, 0.12, 2); if (h.bw) sparks((h.bw[0] + h.bw[2]) / 2, (h.bw[1] + h.bw[3]) / 2, 6 + lv * 5, lv > 1 ? '#ffffff' : h.id ? '#ffe9a8' : '#ff6aa0'); shockRing(h.x, h.y - 1, 26 + lv * 14, h.id ? 3 : 0, 0.3); capeKick(h, -h.face * 2, -3); }
        zoom = max(zoom, 1 + min(h.t, 0.5) * 0.2 + (h.cl || 0) * 0.02);
        if (random() < 0.7) { const a = random() * PI * 2, r = 34 + lv * 8, b = h.bw || [h.x, h.y - 40, h.x, h.y - 40]; part(b[2] + cos(a) * r, b[3] + sin(a) * r, -cos(a) * 90, -sin(a) * 90, 0.36, h.id ? '#ffe9a8' : lv > 1 || wr ? '#ffb0d0' : '#c0428a', { add: 1 }); }
        if (h.t >= C.min && (!keys[h.km.heavy] || h.t >= C.auto)) h.rel = h.t; }
      else { const s = h.t - h.rel, lv = h.cl || 0; if (!h.did) { h.vx = h.face * 46; if (s >= 0.045 && h.hvc !== h.sw) { h.hvc = h.sw; if (lv !== 1 && !(h.id ? p3On() : typeof W3D !== 'undefined' && W3D && typeof W3D_CLIPS !== 'undefined')) uxPush(h, { k: 'cut', x: h.x + h.face * 6, y: h.y - 30, gy: h.y, f: h.face, a0: lv > 1 ? (h.id ? -2.9 : -3.9) : -2.5, a1: 1.15, r: C.r[lv] - 8, sq: 1, p: h.id ? 1 : 0, d: 0.3 }); } } /* a step in, and the swing's drawn smear */ if (s >= C.sw && !h.did) { h.did = true; heavyHit(h, C, lv); } if (s > C.rec[lv]) setSt('idle'); }
      break; }




    case 'roll': if (h.id) { h.vx = h.face * (h.t < 0.2 ? 280 : 50); if (h.t < 0.22 && heroHit(20, 2, true)) { star(h.x + h.face * 16, h.y - 22, 40, 3); sfx.clang(); } } else h.vx = h.face * (h.t < 0.3 ? 280 : 110); if (random() < dt * 40) dust(h.x - h.face * 6, 1); if (h.t > 0.34) setSt('idle'); break;
    case 'cast': if (h.id && (h.ck === 'kast' || h.ck === 'vigd') && h.skP != null) { if (pSkill(h, dt)) setSt('idle'); break; }
      if (!h.ck) h.ck = h.did && h.t < 0.1 ? (typeof shots !== 'undefined' && shots && shots.some(s => s.ham && s.own === h && !(s.t > 0.1)) ? 'kast' : 'vigd') : 'bolt'; // game.js enters the paladin skills as an already-fired cast
      h.vx *= 1 - min(1, dt * 12); if (h.t > 0.16 && !h.did) { h.did = true; shots.push({ x: h.x + h.face * 16, y: h.y - 24, vx: h.face * 330, vy: 0, life: 1.1, mine: 1, own: h, holy: h.id, wbolt: h.id ? 0 : 1 }); sfx.bolt(); h.vx = -h.face * 60; } if (h.t > 0.36) setSt('idle'); break;
    case 'burst': h.vx *= 1 - min(1, dt * 12); h.inv = 0.3; if (h.t < 0.35) zoom = 1 + h.t * 0.4; else if (!h.did) { h.did = true; capeKick(h, -h.face * 2.5, -5.5); if (h.id) { for (const x of heroes) { if (x.st === 'dead') { x.st = 'idle'; x.t = 0; x.hp = 50; x.inv = 2; x.y = GY; star(x.x, GY - 20, 70, 3); } else x.hp = min(x.mhp || 100, x.hp + 30); } } else h.wrath = max(h.wrath, 7); flash = 0; shake = 14; sfx.boom(); sfx.bell(); h.sw++; for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - h.x) < 150) damage(e, 6, sign(e.x - h.x) || 1, true); for (const p of props) if (!p.dead && abs(p.x - h.x) < 150) hitProp(p, 6, sign(p.x - h.x) || 1, true); } if (h.t < 0.3) h.ub = 0; { const U = ULT[h.id ? 1 : 0], n = h.ub | 0; if (h.t > 0.45 && h.t < U.end - 0.35) zoom = max(zoom, 1.1); if (n < U.b.length && h.t >= U.b[n][0]) { h.ub = n + 1; ultBeat(h, U.b[n][1], n); } if (h.t > U.end) setSt('idle'); } break;
    case 'dash': { const u = min(1, h.t / 0.2), col = h.id ? '#ffe9a8' : h.wrath > 0 ? '#ff5a94' : '#d05a9a'; h.vx = h.face * 400 * (1 - 0.7 * u * u); if (!h.onG) h.vy = 0;
      h.ghT -= dt; if (h.ghT <= 0) { h.ghT = 0.04; (h.gh || (h.gh = [])).push({ x: h.x, y: h.y, f: h.face, l: 0.26 }); }
      if (random() < dt * 90) part(h.x - h.face * rnd(0, 16), h.y - rnd(3, 42), -h.face * rnd(60, 200), 0, rnd(0.1, 0.22), random() < 0.3 ? '#ffffff' : col, { add: 1 });
      if (h.t > 0.2) { setSt('idle'); h.vx = h.face * 170; h.skid = 0.16; if (h.onG) { sparks(h.x + h.face * 8, h.y - 1, 5, col); dust(h.x + h.face * 6, 4); noise(0.08, 500, 0.15); } } break; }
    case 'hurt': if (h.t > 0.3 && h.onG) setSt('idle'); break;
    case 'dead': h.vx *= 1 - min(1, dt * 5); break;
  }
  if (h.st !== 'cast') { if (h.skP) h.mana += h.skP; if (h.skP != null) h.skP = null; h.ck = ''; }
  if (h.st === 'atk') { const M = MV(h); h.atkT = clamp(h.t / M.d, 0, 1); h.atkK = clamp((h.t - M.act[0]) / (M.act[1] - M.act[0]), 0, 1); h.atkA0 = M.a0 || 0; h.atkA1 = M.a1 || 0; h.atkDir = M.cut || 0; } else if (h.st === 'heavy' && h.rel != null && h.t >= h.rel) { const C = MOVES[h.id ? 1 : 0].h; h.atkN = 0; h.atkVar = 'h' + (h.cl || 0); h.atkT = clamp((h.t - h.rel) / C.rec[h.cl || 0], 0, 1); h.atkK = clamp((h.t - h.rel) / C.sw, 0, 1); } else if (h.atkN || h.atkVar || h.atkT) { h.atkN = 0; h.atkVar = ''; h.atkT = 0; h.atkK = 0; }
  const vy0 = h.vy, air0 = !h.onG;
  h.vy += 760 * dt; if (h.vy < 0 && h.st !== 'hurt' && !h.km.jump.some(k => keys[k])) h.vy += 1000 * dt; h.x += h.vx * dt; const py0 = h.y; h.y += h.vy * dt; let on = null; if (h.drop > 0) h.drop -= dt; else if (h.vy >= 0) for (const q of plats) if (py0 <= q.y && h.y >= q.y && abs(h.x - q.x) < q.w / 2 + 3) on = q; if (on) { if (!h.onG && h.vy > 200) dust(h.x, 3); h.y = on.y; h.vy = 0; h.onG = true; h.jumps = 0; } else if (h.y < GY - 1) h.onG = false; if (h.y >= GY) { if (!h.onG && h.vy > 200) dust(h.x, 5); h.y = GY; h.vy = 0; h.onG = true; h.jumps = 0; }
  h.x = clamp(h.x, max(lock ? lock[0] + 12 : 14, twoP ? camX + 10 : -1e9), min(lock ? lock[1] - 12 : L - 14, twoP ? camX + W - 10 : 1e9)); h.stream += (clamp(abs(h.vx) / 90, 0, 1) - h.stream) * min(1, dt * 7);
  // animation timers (render-only state: landing squash, take-off stretch, double-jump flip, turn skid, dive recovery, hammer catch)
  if (air0 && h.onG && vy0 > 150) { h.land = 0.24; h.flip = 0; } if (h.land > 0) h.land -= dt; if (h.onG) { h.adash = 0; h.aup = 0; } if (h.dcd > 0) h.dcd -= dt; if (h.skid > 0) h.skid -= dt; if (h.gh && h.gh.length) { for (const q of h.gh) q.l -= dt; if (h.gh[0].l <= 0) h.gh.shift(); } if (h.tk > 0) h.tk -= dt; if (h.flip > 0) h.flip -= dt;
  // the weapon wakes with the rune meter: h.rl is the eased level (0..1), h.surge a kick on every gain, h.flare a burst when a quarter is crossed
  { const tg = clamp((h.rage || 0) / 100, 0, 1); h.rl = (h.rl || 0) + (tg - (h.rl || 0)) * min(1, dt * (tg > (h.rl || 0) ? 3.5 : 1.6)); if (tg > (h.pr || 0) + 0.001) h.surge = 0.3; h.pr = tg; const sg = h.wrath > 0 ? 0 : floor(h.rl * 4 + 0.02);
    if (sg > (h.rs || 0) && h.st !== 'dead') { h.flare = 0.45; if (h.bw) { const b = h.bw, c = h.id ? '#ffe9a8' : '#ff6aa0'; sparks((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 4 + sg * 3, c); if (sg === 4) { sparks(b[2], b[3], 10, '#ffffff'); capeKick(h, -h.face * 2, -3); } } }
    h.rs = sg; if (h.surge > 0) h.surge -= dt; if (h.flare > 0) h.flare -= dt; }
  if (h.slam > 0) { h.slam -= dt; if (h.st !== 'idle') h.slam = 0; } if (h.catch > 0) h.catch -= dt; if (h.rad > 0) h.rad -= dt;
  if (h.id) { const out = typeof shots !== 'undefined' && !!shots && shots.some(s => s.ham && s.own === h && s.life > 0); if (h.hamOut && !out && h.st !== 'dead') { h.catch = 0.22; sparks(h.x + h.face * 8, h.y - 28, 4, '#ffe9a8'); } h.hamOut = out; }
  if (h.st === 'skill' && h.skill === 'virvel') capeKick(h, 0, -16 * dt);
  if (h.st === 'dead' && h.t >= 0.42 && h.t - dt < 0.42) { capeKick(h, h.face * 2, -3); if (h.onG) dust(h.x - h.face * 12, 8); }
  if (h.onG && (h.st === 'idle' || h.st === 'run') && h.vx * h.face < -30 && random() < dt * 30) dust(h.x + h.face * 6, 1);
  updCape(h, dt);
  // ── wrath / judgement form: enter and leave beats, and what bleeds and burns off the hero while it lasts ──
  const form = h.wrath > 0 || h.id && h.rad > 0;
  if (form && !h.wOn) { h.wOn = 1; h.wIn = 0.5; h.wOut = 0; capeKick(h, -h.face * 3, -6);
    if (h.id) { sparks(h.x, h.y - 30, 12, '#ffe9a8'); for (let i = 0; i < 18; i++) part(h.x + rnd(-10, 10), h.y - rnd(4, 44), rnd(-30, 30), -rnd(40, 160), rnd(0.4, 0.9), i % 2 ? '#fff6d0' : '#ffc850', { add: 1, g: -40, tr: 1 }); }
    else { blood(h.x, h.y - 26, h.face, 12, 0.8); blood(h.x, h.y - 26, -h.face, 12, 0.8); sparks(h.x, h.y - 26, 8, '#ff5a94'); for (let i = 0; i < 20; i++) part(h.x + rnd(-9, 9), h.y - rnd(2, 40), rnd(-40, 40), -rnd(60, 220), rnd(0.35, 0.8), i % 3 ? '#e02a6a' : '#ffb0d0', { add: 1, g: -60, tr: 1 }); } }
  else if (!form && h.wOn) { h.wOn = 0; h.wOut = 0.9; h.wIn = 0; }
  if (h.wIn > 0) h.wIn -= dt;
  if (h.wOut > 0) { h.wOut -= dt; if (h.st !== 'dead' && random() < dt * 46 * h.wOut) part(h.x + rnd(-8, 8), h.y - rnd(22, 46), rnd(-10, 10), -rnd(18, 50), rnd(0.5, 1.1), h.id ? '#fff0c0' : random() < 0.25 ? '#e02a6a' : '#a8a0aa', h.id ? { add: 1, g: -10 } : { s: 2, a: 0.4, dr: 1.5, g: -20 }); }
  if (h.wrath > 0 && h.st !== 'dead') {
    if (random() < dt * (h.id ? 40 : 9)) part(h.x + rnd(-8, 8), h.y - rnd(4, 40), rnd(-10, 10), -rnd(20, 60), rnd(0.3, 0.7), h.id ? (random() < 0.5 ? '#fff6d0' : '#ffc850') : random() < 0.5 ? '#e02a6a' : '#ffb0d0', { add: 1 });
    if (!h.id) { const e = h.cape && h.cape.b; if (e && random() < dt * 30) { const q = e[4 + floor(random() * (e.length - 4))]; part(q.x, q.y, rnd(-12, 12), -rnd(10, 40), rnd(0.3, 0.6), '#ff5a94', { add: 1 }); }
      if (random() < dt * (5 + abs(h.vx) / 14)) part(h.x + rnd(-6, 6), h.y - rnd(8, 32), rnd(-12, 12) - h.vx * 0.15, rnd(0, 30), rnd(0.5, 0.9), random() < 0.5 ? '#8a0a12' : '#5a060c', { g: 520, stick: 1 }); } }
  // the warrior's blade sheds embers of its dark flame; they follow the blade (h.bw is where drawHero last put it)
  if (!h.id && h.bw && h.st !== 'dead') { const hot = h.st === 'atk' || h.st === 'heavy' || h.st === 'skill' ? 1 : 0, wr = h.wrath > 0;
    const lv = wr ? 1 : h.rl || 0; if (lv > 0.7 && !wr && random() < dt * 10 * lv) { const u = rnd(0.3, 1), b = h.bw; part(b[0] + (b[2] - b[0]) * u, b[1] + (b[3] - b[1]) * u, rnd(-30, 30), rnd(-20, 30), rnd(0.3, 0.6), random() < 0.3 ? '#ffffff' : '#ff6aa0', { add: 1, g: 300, tr: 1 }); }
    if (random() < dt * (wr ? (3 + h.stream * 9 + hot * 34) * 1.8 : (0.5 + h.stream * 4 + hot * 16) * (lv < 0.4 ? lv : 0.4 + (lv - 0.4) * 4))) { const u = rnd(0.25, 1), b = h.bw; part(b[0] + (b[2] - b[0]) * u, b[1] + (b[3] - b[1]) * u, rnd(-14, 14) - h.vx * 0.25, -rnd(14, 46), rnd(0.3, 0.75), wr ? (random() < 0.4 ? '#ffb0d0' : '#e02a6a') : random() < 0.45 ? '#e03464' : '#8a3ac8', { add: 1, g: -30 }); } }
}

// ───────────────────────── cape: two verlet strands (inner A / outer B) tied by a billowing width ─────────────────────────
const CN = 10, CS = 3.4;
const CAPEC = [['#040208', '#16040c', '#2e0812', '#4a0e1a', '#8a1a2a', '#6a2a1a'], ['#040408', '#14121e', '#201c30', '#322c48', '#b0a078', '#c88a1c'], ['#040208', '#1a040e', '#360a16', '#5a1020', '#e02a6a', '#ffb0d0'], ['#3a2a10', '#b89a58', '#e8d49a', '#fff4d0', '#ffffff', '#ffe690']];
function capeInit(h, ax, ay) { const mkS = o => Array.from({ length: CN }, (_, i) => { const x = ax - h.face * (o + i * (0.3 + o * 0.25)), y = ay + i * CS; return { x, y, px: x, py: y }; }); h.cape = { a: mkS(0), b: mkS(3) }; }
function capeKick(h, kx, ky) { const c = h.cape; if (!c || !c.a) return; for (const S of [c.a, c.b]) for (let i = 1; i < CN; i++) { const w = i / (CN - 1) * (S === c.b ? 1 : 0.7); S[i].px -= kx * w; S[i].py -= ky * w; } }
function updCape(h, dt) {
  dt = min(dt, 1 / 30); if (!(dt > 0)) return;
  const f = h.face, ax = h.x + f * (h.cax ?? -5), ay = h.y + (h.cay ?? -32);
  if (!h.cape || !h.cape.a || abs(h.cape.a[0].x - ax) > 70 || abs(h.cape.a[0].y - ay) > 70) capeInit(h, ax, ay);
  const A = h.cape.a, B = h.cape.b, damp = exp(-dt * 4.4), dd = dt * dt, run = h.stream, dead = h.st === 'dead', wide = h.id ? 1.45 : 1.12;
  A[0].x = ax; A[0].y = ay; B[0].x = ax - f * 3; B[0].y = ay - 1;
  for (let s = 0; s < 2; s++) { const S = s ? B : A; for (let i = 1; i < CN; i++) { const q = S[i], w = i / (CN - 1), vx = (q.x - q.px) * damp, vy = (q.y - q.py) * damp; q.px = q.x; q.py = q.y;
    const fl = sin(time * (4.5 + run * 7) - i * 0.9 + s * 1.2) * (22 + run * 110) * w + sin(time * 1.9 + i * 0.45 + s) * 20 * w;
    q.x += vx + (-f * (30 + s * 55 + run * (120 + s * 110)) + fl * (1 - run * 0.7) * (s ? 1 : 0.5)) * dd;
    q.y += vy + (540 - run * (200 + s * 140) * w + fl * run * (s ? 1 : 0.6)) * dd;
    if (h.spA != null) { const sg = (h.sf || f), tx = ax + cos(h.spA) * sg * i * 3.1, ty = ay + s * 1.5 + i * 1.1 + sin(h.spA) * i * 0.6; q.x += (tx - q.x) * 0.34; q.y += (ty - q.y) * 0.34; } } }
  const gy = (h.onG ? h.y : GY) - 1, bx = h.x - f * 5;
  for (let k = 0; k < 4; k++) {
    for (let s = 0; s < 2; s++) { const S = s ? B : A; for (let i = 1; i < CN; i++) { const p = S[i - 1], q = S[i], dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy) || 1, e = (d - CS) / d; q.x -= dx * e; q.y -= dy * e; } }
    for (let i = 1; i < CN; i++) { const p = A[i], q = B[i], wt = (2.6 + i * 0.95) * wide * (1 + 0.16 * sin(time * 2.4 - i * 0.7) + run * 0.25); let dx = q.x - p.x, dy = q.y - p.y, d = hypot(dx, dy); if (d < 0.01) { dx = -f; dy = -0.2; d = 1; } const e = (d - wt) / d * 0.22; p.x += dx * e * 0.4; p.y += dy * e * 0.4; q.x -= dx * e * 0.6; q.y -= dy * e * 0.6;
      if (!dead) for (const n of [p, q]) { const o = (n.x - bx) * f; if (o > 0 && n.y > h.y - 36) n.x -= o * f * 0.4; }
      for (const n of [p, q]) if (n.y > gy) { n.y = gy; n.px += (n.x - n.px) * 0.4; } }
  }
}
function polyFill(P, col, gr) { let y0 = 1e9, y1 = -1e9; const n = P.length, xs = []; for (const p of P) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  for (let y = y0; y <= y1; y++) { xs.length = 0; const yc = y + 0.01; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((u, v) => u - v);
    for (let i = 0; i + 1 < xs.length; i += 2) { const xa = round(xs[i]), xb = round(xs[i + 1]); R(xa - gr, y - gr, xb - xa + 1 + gr * 2, 1 + gr * 2, col); } } }
function drawCape(h) { const c = h.cape; if (!c || !c.a) return; const wr = h.wrath > 0, C = CAPEC[h.id ? (wr || h.rad > 0 ? 3 : 1) : wr ? 2 : 0], f = h.face, n = CN - 1;
  const A = c.a.map(q => [round(q.x - camX), round(q.y)]), B = c.b.map(q => [round(q.x - camX), round(q.y)]), M = A.map((p, i) => [round((p[0] + B[i][0]) / 2), round((p[1] + B[i][1]) / 2)]);
  const all = A.concat(B.slice().reverse());
  polyFill(all, C[0], 1);
  for (let i = 0; i < n; i++) { // per-segment shading: folds from the bend of the cloth, shadowed inside toward the body, lining when the cloth flips over
    const tx = M[i + 1][0] - M[i][0], ty = M[i + 1][1] - M[i][1], cx = B[i + 1][0] - A[i + 1][0], cy = B[i + 1][1] - A[i + 1][1], flip = (tx * cy - ty * cx) * f < -2;
    const j = max(1, i), bend = ((M[j][0] - M[j - 1][0]) * ty - (M[j][1] - M[j - 1][1]) * tx) * f, tone = flip ? 1 : bend > 1.2 ? 3 : bend < -1.2 ? 1 : 2;
    polyFill([M[i], M[i + 1], B[i + 1], B[i]], C[flip && h.id ? 4 : tone], 0);
    polyFill([A[i], A[i + 1], M[i + 1], M[i]], C[flip ? 1 : max(1, tone - 1)], 0); }
  for (let i = 1; i < n; i++) { const u = 0.72, x0 = A[i][0] + (B[i][0] - A[i][0]) * u, y0 = A[i][1] + (B[i][1] - A[i][1]) * u, x1 = A[i + 1][0] + (B[i + 1][0] - A[i + 1][0]) * u, y1 = A[i + 1][1] + (B[i + 1][1] - A[i + 1][1]) * u; seg(x0, y0, x1, y1, C[i % 3 ? 1 : 3]); }
  for (let i = 2; i < n; i++) seg(B[i][0], B[i][1], B[i + 1][0], B[i + 1][1], C[4]);
  // hem: a gold-edged straight hem for the paladin, long torn tatters for the warrior (longer and burning in wrath)
  const ea = A[n], eb = B[n], dx = (A[n][0] - A[n - 1][0] + B[n][0] - B[n - 1][0]) / 2, dy = (A[n][1] - A[n - 1][1] + B[n][1] - B[n - 1][1]) / 2, dl = hypot(dx, dy) || 1, T5 = h.id ? [3, 0, 4, 1, 0, 5, 2] : wr ? [5, 2, 7, 0, 4, 6, 2] : [3, 1, 5, 0, 2, 4, 1];
  seg(ea[0], ea[1], eb[0], eb[1], h.id ? C[5] : C[3]);
  for (let k = 0; k < 7; k++) { const u = k / 6, x = ea[0] + (eb[0] - ea[0]) * u, y = ea[1] + (eb[1] - ea[1]) * u, l = T5[k]; if (l) { seg(x, y, x + dx / dl * l, y + dy / dl * l, C[k % 2 ? 2 : 1]); if (wr && !h.id && !WH && l > 3) R(x + dx / dl * l, y + dy / dl * l - 1, 1, 2, sin(time * 14 + k * 2) > 0 ? '#ffb0d0' : '#e02a6a'); } }
}

// ───────────────────────── sprites & palettes ─────────────────────────
const mkSpr = rows => { const o = []; rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const ch = r[x]; let n = 1; while (r[x + n] === ch) n++; if (ch !== '.') o.push([x, y, n, ch]); x += n; } }); return o; };
const spr = (S, x, y, p) => { for (const q of S) R(x + q[0], y + q[1], q[2], 1, p[q[3]]); };
// 0 warrior (blackened plate, crimson cloth) · 1 paladin (cold steel, gold, ivory) · 2 warrior in wrath (charred, molten) · 3 paladin in judgement (white-gold)
const HPAL = [
  { o: '#040307', 1: '#181624', 2: '#2c283c', 3: '#4e496c', 4: '#7e78a4', 5: '#c4bee4', k: '#020103', e: '#ff3a6a', E: '#ffb0c8', d: '#3a1208', g: '#9a4226', G: '#e08a50', c: '#96121f', C: '#d82c3a', n: '#4a0a14', r: '#a9b6e6', L: '#20131a', l: '#3e242a', w: '#c8bfae' },
  { o: '#05060c', 1: '#141824', 2: '#262d40', 3: '#434c66', 4: '#727c98', 5: '#c4cce0', k: '#020306', e: '#9fdcff', E: '#ffffff', d: '#5a3a0c', g: '#c88a1c', G: '#ffd870', i: '#3a3040', j: '#211a26', I: '#564a5c', b: '#8a90a0', B: '#d8dce8', n: '#3a3e4c', L: '#2a1c12', l: '#4a3220', w: '#d8d0c0' },
  { o: '#040307', 1: '#181624', 2: '#2c283c', 3: '#4e496c', 4: '#7e78a4', 5: '#c4bee4', k: '#020103', e: '#ffb0d0', E: '#ffffff', d: '#4a0a2c', g: '#b81e62', G: '#ff5a94', c: '#b0142a', C: '#ff3a5a', n: '#5a0a1c', r: '#e02a6a', L: '#20131a', l: '#3e242a', w: '#e8dcd0' },
  { o: '#1a1004', 1: '#4e3810', 2: '#86641c', 3: '#c2942c', 4: '#ecc858', 5: '#fff4c0', k: '#120a02', e: '#ffffff', E: '#ffffff', d: '#6a4208', g: '#ffd24a', G: '#fffbe0', i: '#efe4bc', j: '#a8905a', I: '#fffdf0', b: '#d89a1c', B: '#ffe690', n: '#6a4a10', L: '#3e2a0c', l: '#7a5a20', w: '#fffdf0' }];
const HELM = [mkSpr([ // warrior: horned barbute, one swept horn, a narrow burning slit
  '.oo...........',
  'or5o..........',
  'or44o...ooo...',
  '.or34oorr455o.',
  '..or34r334455o',
  '..oor22334445o',
  '..or223ggggGGo',
  '..or22kkeeeeko',
  '..or223344k45o',
  '..o122334k4k4o',
  '...o12334k45o.',
  '....o112234o..',
  '.....oooooo...']), mkSpr([ // paladin: crowned great helm, gold nasal bar and brow, visor slit
  'o....o...o..',
  'oo...oo..oo.',
  'o4o..o4o.o4o',
  '.o4ooo45oo4o',
  '.o123445555o',
  'o1234445555o',
  'o12gggggGGGo',
  'or23kkeeEEko',
  'or2344gk445o',
  '.o1233gk33o.',
  '.o1223gk23o.',
  '..o112233o..',











  '...oooooo...']), mkSpr([ // warrior in wrath: the visor shut into a snarl of teeth, a second spine through the crown
  'oo............',
  'oro...........',
  'or5o.....o....',
  '.or4oo..oroo..',
  '..or4r2344455o',
  '..oor23344445o',
  '..or22kggggGGo',
  '..o12kkeEkeEko',
  '..o122k3344k5o',
  '..o12wkwkwkwko',
  '...o1kwkwkwko.',
  '....o112234o..',
  '.....oooooo...'])];
const HELMF = mkSpr(['o...........o', 'oro.......oro', 'or4o.ooo.o4ro', '.or4o445o4ro.', '..or3344554o.', '..or2334455o.', '..orgggGGGgo.', '..o2eek4keeo.', '..o223k4k34o.', '..o123k4k34o.', '...o12k4k3o..', '....o1234o...', '.....oooo....']),
  HELMB = mkSpr(['o...........o', 'oro.......oro', 'or4o.ooo.o4ro', '.or4o445o4ro.', '..or3344554o.', '..or2334455o.', '..or2233344o.', '..o122c3344o.', '..o122c3344o.', '..o112c334o..', '...o12c33o...', '....o1234o...', '.....oooo....']),
  sprM = (S, x, y, p) => { for (const q of S) R(x - q[0] - q[2] + 1, y + q[1], q[2], 1, p[q[3]]); };
const TORSO = [mkSpr([
  '....o1111o...',
  '..oo223344oo.',
  '.o1223344445o',
  'o112233444g5o',
  'o11223344g44o',
  'o1122334g444o',
  'o112233g3344o',
  'o11122g33334o',
  '.o1112233334o',
  '.o11o222333o.',
  '.oLLlLLLwwLlo',
  '.oLLLLLLwkLLo',
  '.o112ccCC23o.',
  '.o111ccCC2o..',
  '..o11ccCCo...']), mkSpr([
  '....o1111o...',
  '..oo233445oo.',
  '.o2233444g45o',
  'o12334gGg445o',
  'o1233444g455o',
  'o123g3445g44o',
  'o1233gGGg344o',
  'o11233gg3344o',
  '.o12233g344o.',
  '.o1122334432o',
  '.oLLlLLLgGLlo',
  '.oLLLLLLggLLo',
  '.o12jjiij23o.',
  '.o112jiij2o..',













  '..o1jjiiiIo..'])];
const PAUL = [mkSpr([ // warrior: one heavy spiked pauldron
  '.o..........',
  '.oro........',
  '..oro.ooo...',
  '..or4orr45o.',
  '.or33444455o',
  'or2334444g5o',
  'or223344gg4o',
  'o11223gggg4o',
  '.o1122334oo.',
  '..ooooooo...']), mkSpr([ // paladin: broad layered pauldron with a gold band
  '..o.ooooo..',
  '.o4o45554o.',
  'o34455555go',
  'o2344555g5o',
  'oGGGGGGGGgo',
  'o123344454o',
  'oggggggGGo.',
  '.o1233442o.',







  '..ooooooo..'])];
const SHLD = mkSpr([
  '..ooooooooo..',
  '.o555555544o.',
  'o54444444441o',
  'o4G222222G21o',
  'o4222gGg2221o',
  'o422g222G221o',
  'o422g2G2G221o',
  'o422g222G221o',
  'o4222gGG2221o',
  'o42222G22221o',
  'o42222G22221o',
  'o4222kG22221o',
  'o4G22kG22G21o',
  'o42222g22221o',
  '.o422222221o.',
  '.o422222221o.',
  '.o4222k2221o.',
  '..o4222k21o..',
  '..o4222221o..',
  '...o42221o...',
  '...o42221o...',
  '....o421o....',
  '.....o2o.....',
  '......o......']);




















const CRACKS = [[2, 3], [3, 4], [4, 4], [5, 5], [6, 5], [4, -2], [5, -3], [6, -2], [8, 1], [9, 2], [7, -1], [13, 2], [3, 0], [12, -2]];
function ik(ax, ay, bx, by, l1, l2, s) { let dx = bx - ax, dy = by - ay; const d = hypot(dx, dy) || 0.01, D = min(d, l1 + l2 - 0.01), a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), hh = sqrt(max(0, l1 * l1 - a * a)); dx /= d; dy /= d; return [ax + dx * a - dy * hh * s, ay + dy * a + dx * hh * s]; }
// pixel line of thickness w drawn as merged runs (a handful of rects instead of one per pixel)
function seg(x0, y0, x1, y1, c, w = 1) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); const o = w >> 1; let q;
  if (abs(x1 - x0) >= abs(y1 - y0)) { if (x1 < x0) { q = x0; x0 = x1; x1 = q; q = y0; y0 = y1; y1 = q; } const n = x1 - x0 || 1; let xs = x0, ys = y0;
    for (let x = x0 + 1; x <= x1; x++) { const y = round(y0 + (y1 - y0) * (x - x0) / n); if (y !== ys) { R(xs, ys - o, x - xs, w, c); xs = x; ys = y; } } R(xs, ys - o, x1 - xs + 1, w, c); }
  else { if (y1 < y0) { q = x0; x0 = x1; x1 = q; q = y0; y0 = y1; y1 = q; } const n = y1 - y0; let xs = x0, ys = y0;
    for (let y = y0 + 1; y <= y1; y++) { const x = round(x0 + (x1 - x0) * (y - y0) / n); if (x !== xs) { R(xs - o, ys, w, y - ys, c); xs = x; ys = y; } } R(xs - o, ys, w, y1 - ys + 1, c); } }
const limb = (x0, y0, x1, y1, c, w) => seg(x0, y0, x1, y1, c, w);
// weapon angle through a strike: pulled back past a0 in anticipation, a fast eased cut to a1, a follow-through that overshoots and settles
function mvAng(M, t) { const d = M.a1 > M.a0 ? 1 : -1, w0 = M.act[0], w1 = M.act[1]; if (t < w0) return M.a0 - d * (M.ant ?? 0.4) * ease(max(0, t) / w0);
  const u = clamp((t - w0) / (w1 - w0), 0, 1), v = clamp((t - w1) / (M.d - w1), 0, 1), ft = M.ft ?? 0.3; return M.a0 + (M.a1 - M.a0) * (1 - (1 - u) ** 3) + d * ft * (ease(min(1, v * 3)) - 0.55 * ease(clamp(v * 1.5 - 0.5, 0, 1))); }

function spinAng(t) { const V = VIRV; if (t < V.coil) return -2.7 * ease(max(0, t) / V.coil); const u = min(t, V.end) - V.coil; return -2.7 + 24 * u + 13.108 * u * u; } // whirlwind: coil back, then 3.43 turns that quicken, ending dead ahead (6 PI)

// ───────────────────────── weapons ─────────────────────────
const FIRE = { dark: ['#3a1250', '#8a1a58', '#e03464'], keen: ['#4a1670', '#b81e62', '#ff5a94', '#ffd0e4'], roar: ['#5a1c8a', '#e02a6a', '#ff8ab8', '#ffffff'], hot: ['#5a1006', '#d8400e', '#ff9a2a', '#fff0c0'], holy: ['#a06a10', '#f0b030', '#ffe690', '#ffffff'] };
/* pixel fire along an edge. A height field of tongues ripples from (x0, y0) to (x1, y1): each rises fast, falls slowly, is wide at the root and curls at the tip, in three
   hard layers (outer body, middle, core on the edge), stepped ten times a second. wx leans it with the wind, small bits split off the peaks. nx: the side a steep edge burns toward */
function flameEdge(x0, y0, x1, y1, Hm, C, wx, sd, nxv, nyv) { if (!(Hm >= 1)) return; const dx = x1 - x0, dy = y1 - y0, len = hypot(dx, dy), tq = floor(time * 10), bw = clamp(round(Hm * 0.55), 2, 7), NT = max(2, len / (bw * 1.5 + 1)), bh = max(1, round(Hm * 0.16)); { const m = max(1, round(len / 8)); for (let i = 0; i < m; i++) { const s = (i + 0.5) / m, o = (i + tq) % 3 === 0 ? 1 : 0; R(round(x0 + dx * s + nxv * (bh + o) * 0.5) - 3, round(y0 + dy * s + nyv * (bh + o) * 0.5) - ((bh + o + 1) >> 1) - 1, 7, bh + o + 1, C[0]); } }
  let Dx = nxv * 0.5, Dy = nyv * 0.5 - 1; { const d = hypot(Dx, Dy) || 1; Dx /= d; Dy /= d; }
  for (let c2 = floor(sd - tq * 0.3), e2 = c2 + NT + 1; c2 <= e2; c2++) { const s = (c2 + 0.5 + tq * 0.3 - sd) / NT; if (s < 0 || s > 1) continue;
    const r = hash(c2 + sd * 7, 3), env = min(1, s * 5 + 0.35) * min(1, (1 - s) * 4 + 0.5), ph = (tq + floor(r * 40)) % 4, Lh = Hm * env * (0.3 + 0.9 * r) * [0.7, 1, 0.85, 0.55][ph], cs = wx > 0.3 ? 1 : wx < -0.3 ? -1 : r > 0.5 ? 1 : -1, bx = x0 + dx * s, by = y0 + dy * s; if (Lh < 1) continue;
    for (let j = 0; j < Lh; j += 2) { const v = j / Lh, w = max(1, round(bw * (1 - v) ** 0.8)), px = round(bx + Dx * j + cs * v * v * Lh * 0.3 + j * wx * 0.5), py = round(by + Dy * j), mw = w >= 3 ? w - 2 : w === 2 && v < 0.4 ? 1 : 0;
      R(px - (w >> 1), py - 2, w, 2, C[0]); if (mw && v < 0.62) R(px - (w >> 1) + (w >= 3 ? 1 : 0), py - 2, mw, 2, C[1]); if (v < 0.3 && w >= 4) R(px - (w >> 1) + 1, py - 2, w - 2, 2, C[2]); if (j === 0 && w >= 5 && C[3]) R(px - (w >> 1) + 2, py - 1, w - 4, 1, C[3]); }
    if (ph === 3 && Hm >= 3 && r < 0.6) { const j = Lh + 3, px = round(bx + Dx * j + cs * Lh * 0.3 + j * wx * 0.5), py = round(by + Dy * j); R(px, py - 2, 2, 2, C[1]); R(px + cs, py - 5, 1, 1, C[0]); } } }
// licking tongues of flame along a line: near-black at the root, brightening to the tip, leaning with `drift`
function tongues(x0, y0, x1, y1, n, k, C, drift, sd) { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, m = sin(time * 9 + i * 2.7 + sd) + sin(time * 5.3 - i * 1.23 + sd * 2), hgt = round(k * (2.3 + m * 1.5 + u * 1.5)); if (hgt < 1) continue;
    for (let j = 0; j < hgt; j++) { const v = j / hgt, w = v < 0.4 ? 3 : v < 0.75 ? 2 : 1; R(x - (w >> 1) + round(j * drift + sin(time * 11 + i + j * 0.8) * v * 1.2), y - j, w, 1, C[v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.85 ? 2 : 3]); } } }
// ───────────────────────── baked weapons ─────────────────────────
/* A weapon is designed once in its own space (t along it from the hand, q across it) as parts and tones, then baked per direction into pixel runs: every part gets a lit
   rim on the side that faces the light (upper left) and a shade rim on the other, and the whole a closed outline. The 64 directions all have slopes of whole eighths, so every
   edge is a regular pixel stair; a weapon only ever turns as a whole, from one clean drawing to the next, and never bends or shears. */
const WDIR = (() => { const o = []; for (let i = -8; i < 8; i++) { o.push([8, i], [-i, 8], [-8, -i], [i, -8]); } return o.map(v => { const d = hypot(v[0], v[1]); return [Math.atan2(v[1], v[0]), v[0] / d, v[1] / d]; }).sort((a, b) => a[0] - b[0]); })();
const WLUT = (() => { const o = []; for (let i = 0; i < 720; i++) { const a = -PI + (i + 0.5) / 720 * PI * 2; let b = 0, bd = 9; WDIR.forEach((D, j) => { let d = abs(D[0] - a); if (d > PI) d = PI * 2 - d; if (d < bd) { bd = d; b = j; } }); o.push(b); } return o; })();
const wIdx = a => WLUT[clamp(floor(((a + PI) % (PI * 2) + PI * 2) % (PI * 2) / (PI * 2) * 720), 0, 719)];
const WRIM = [{ b: 'Ed', p: '40', g: 'z1', c: 'z1' }, { f: '41', F: '41', n: '30', c: '30', k: '41', p: '41', a: 'G0' }];
// greatsword: faceted pommel, wrapped two-hand grip, a bar guard with forward prongs round a stone, a short ricasso and a straight slab with a fuller, tapering evenly to the point
function swdShape(t, q, L) { const a = abs(q);
  if (t < -8.5) return t >= -9.5 ? (a <= 1.5 ? 'p1' : '') : t >= -12.5 ? (a <= (t < -11.5 ? 1.5 : 2.5) ? (q > 0.5 ? 'p3' : a <= 0.5 ? 'p2' : 'p1') : '') : '';
  if (t < 3.5) return a <= 1.5 ? ((floor(t + 9) % 3 === 2) ? 'hL' : q > 0.5 ? 'hm' : q < -0.5 ? 'hL' : 'hl') : '';
  if (t < 7.5 && a <= 2.5) return t >= 4.5 && t < 6.5 && a <= 1 ? 'jj' : (q > 0.5 ? 'cy' : 'cx');
  if (t < 6.5) return a <= 11.5 ? (q > 0 ? 'gy' : 'gx') : '';
  if (t < 9.5 && a > 9.5 && a <= 11.5) return q > 0 ? 'gy' : 'gx';
  if (t < 10.5) return t >= 7.5 && a <= 3 ? (q > 0 ? 'b2' : 'b1') : '';
  const tip = min(13, L - 15), hw = (t < 12.5 ? 3 + (t - 10.5) * 1.25 : t > L - tip ? 5.5 * (L + 0.6 - t) / (tip + 0.6) : 5.5) + max(0, 2.6 - abs(t - 16) * 1.7); if (t > L + 0.5 || a > hw) return ''; // a broad slab with two parrying lugs above the ricasso
  if (a <= 0.75 && t > 13.5 && t < L - tip - 3) return 'bk'; return q > 2.8 ? 'b3' : q > 0 ? 'b2' : q > -2.8 ? 'b1' : 'b0'; }
// warhammer: a straight banded shaft with a butt cap and a gold collar; the head is one block set square across it: socket, two necks with gold bands, two flared faces, a top spike
function hamShape(t, q, L) { const a = abs(q), k0 = L - 3, u = t - k0, sd = q > 0 ? 'f' : 'F';
  if (abs(u) <= 6.5 && a <= 12.5) { const T = HAMT * u; // T > 0: the long side of the head that faces the light
    if (a <= 3.5) return abs(u) <= 5.5 ? (abs(u) <= 2.5 && a <= 2.5 ? (abs(u) <= 1 && a <= 1 ? 'aR' : 'ag') : T > 2 ? 'c2' : 'c1') : '';
    if (a <= 5.5) return abs(u) <= 4.5 ? (a > 4.5 ? 'ag' : T > 1.5 ? 'n2' : 'n1') : '';
    if (abs(u) > min(6.5, 4.5 + (a - 5.5) * 0.7)) return '';
    if (a > 9.5 && a <= 10.5) return 'ag';
    if (a > 10.5) return sd + (T > 2.5 ? '4' : T > -2.5 ? '3' : '2');
    if (abs(u) <= 0.5 && a >= 6.5 && a <= 9.5 || abs(u) <= 1.5 && a > 7.5 && a <= 8.5) return sd + 'R';
    return sd + (T > 2.5 ? '3' : T > -2.5 ? '2' : '1'); }
  if (u > 6.5) return u <= 14.5 && a <= 3 * (14.8 - u) / 8.3 ? (q > 0.5 ? 'k3' : 'k2') : '';
  if (u > 5.5 && a <= 2.5) return 'k2';
  if (t < -6.5) return t >= -9.5 && a <= (t < -8.5 ? 1.5 : 2.5) ? (q > 0.5 ? 'p3' : 'p2') : '';
  if (u >= -9.5 && u < -7.5) return a <= 2.5 ? 'ag' : '';
  if (a > 1.5 || u > 0) return '';
  if (t < 9.5 && t > -5.5) return 's' + (floor(t + 6) % 3 === 0 ? 'L' : q > 0.5 ? 'm' : q < -0.5 ? 'L' : 'l');
  return 's' + (q > 0.5 ? 'w' : q < -0.5 ? 'V' : 'v'); }
let HAMT = 1; const WCACHE = new Map();
function wBake(kind, ai, L) { const key = kind * 16384 + ai * 128 + L; let B = WCACHE.get(key); if (B) return B; if (WCACHE.size > 900) WCACHE.clear();
  const D = WDIR[ai], c = D[1], s = D[2], sg = s * 0.6 - c * 0.8 >= 0 ? 1 : -1, shape = kind === 2 ? (t, q, l) => hamShape(t / 3, q / 3, l / 3) : kind ? hamShape : swdShape, R0 = L + (kind === 2 ? 44 : 16), n = R0 * 2 + 1, PT = new Array(n * n).fill(''), CL = new Array(n * n).fill(''), rim = WRIM[min(kind, 1)]; HAMT = -c * 0.6 - s * 0.8 >= 0 ? 1 : -1;
  for (let y = -R0 + 3; y <= R0 - 3; y++) for (let x = -R0 + 3; x <= R0 - 3; x++) { const v = shape(x * c + y * s, (y * c - x * s) * sg, L); if (v) { const i = (y + R0) * n + x + R0; PT[i] = v[0]; CL[i] = v[1]; } }
  const OUT = CL.slice();
  for (let y = 3; y < n - 3; y++) for (let x = 3; x < n - 3; x++) { const i = y * n + x, p = PT[i];
    if (!p) { if (PT[i - 1] || PT[i + 1] || PT[i - n] || PT[i + n]) OUT[i] = 'o'; continue; }
    const r = rim[p]; if (!r || CL[i] === 'R' || CL[i] === 'j' || (PT[i - 1] === p && PT[i + 1] === p && PT[i - n] === p && PT[i + n] === p)) continue;
    let nx = 0, ny = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (PT[i + dy * n + dx] !== p) { nx += dx; ny += dy; } // which way this edge faces, from the part's own outline
    const d = (-nx * 0.6 - ny * 0.8) / (hypot(nx, ny) || 1); if (d > 0.08) OUT[i] = r[0]; else if (d < -0.08) OUT[i] = r[1]; }
  if (!kind) for (let y = 3; y < n - 3; y++) for (let x = 3; x < n - 3; x++) { const i = y * n + x; if (OUT[i] !== 'E') continue; const t = (x - R0) * c + (y - R0) * s; // the edge's highlight is broken: two nicks, and a brighter run where the light sits
      if (abs(t - 20) < 1 || abs(t - 37) < 1) OUT[i] = 'd'; else if (t > 24 && t < 33 || t > L - 9) OUT[i] = 'W'; }
  B = []; for (let y = 0; y < n; y++) for (let x = 0; x < n;) { const ch = OUT[y * n + x]; if (!ch) { x++; continue; } let m = 1; while (OUT[y * n + x + m] === ch) m++; B.push([x - R0, y - R0, m, ch]); x += m; }
  WCACHE.set(key, B); return B; }
const wDraw = (B, x, y, p, yMax) => { for (const q of B) { if (y + q[1] > yMax) break; R(x + q[0], y + q[1], q[2], 1, p[q[3]]); } };
const SWP = [{ o: '#030206', 0: '#12101a', 1: '#1c1a28', 2: '#2c2a3c', 3: '#444058', 4: '#8a86a8', d: '#0a0810', k: '#07050c', L: '#22101a', l: '#4a2630', m: '#8a4654', x: '#3c3850', y: '#5e5a7c', z: '#b0acd0' },
  { o: '#030206', 0: '#12101a', 1: '#1c1a28', 2: '#2c2a3c', 3: '#4a3058', 4: '#b05a8c', d: '#0a0810', k: '#07050c', L: '#22101a', l: '#4a2630', m: '#8a4654', x: '#3c3850', y: '#5e5a7c', z: '#ff8ab8' }];
const HMP = [{ o: '#05060c', 0: '#141824', 1: '#262d40', 2: '#434c66', 3: '#727c98', 4: '#a8b0c8', 5: '#e4e8f4', g: '#c88a1c', G: '#ffd870', w: '#6a4c30', v: '#4a3220', V: '#2a1c12', L: '#1c1410', l: '#5a4630', m: '#9a7a4a' },
  { o: '#1a1004', 0: '#4e3810', 1: '#86641c', 2: '#c2942c', 3: '#ecc858', 4: '#fff4c0', 5: '#ffffff', g: '#f0b838', G: '#fffbe0', w: '#8a6a30', v: '#6a4a20', V: '#3e2a0c', L: '#3e2a0c', l: '#7a5a20', m: '#c89a40' }];
// gauntlets closed round a grip: five plated fingers side by side, knuckles to the light; one drawing for an upright grip, one for a level one
const FIST = [mkSpr(['.ooooo.', 'o34455o', 'o23344o', 'o34455o', 'o23344o', 'o34455o', '.ooooo.']), mkSpr(['.ooooo.', 'o54545o', 'o54545o', 'o43434o', 'o43434o', 'o32323o', '.ooooo.'])];
const KNEE = mkSpr(['.oooo.', 'o4554o', 'o3445o', 'o2gg4o', '.o23o.', '..oo..']), ELBW = mkSpr(['.ooo.', 'o455o', 'o344o', 'o233o', '.ooo.']);
// sabaton: ankle plate, articulated instep, a pointed toe, a dark sole flat on the ground
const BOOT = mkSpr(['.ooooo.....', 'or5443o....', 'or4332ooo..', 'orgggg443oo', 'or3322g345o', 'o1111111111']);
// the warrior's greatsword. (hx, hy) is the hand at the guard, ai the direction index, L2 the blade length, yMax the ground row a buried point stops at
function blade(hx, hy, ai, L2, wr, k, yMax, drift, lv = 1, beat = 0) { const D = WDIR[ai], ca = D[1], sa = D[2], L = max(18, round(L2)), e = ca >= 0 ? -1 : 1, P = (t, q) => [round(hx + ca * t - sa * q * e), round(hy + sa * t + ca * q * e)], pl = SWP[wr ? 1 : 0];
  const c1 = min(L - 10, yMax < 1e8 && sa > 0.05 ? (yMax - hy) / sa : 1e9), full = c1 >= L - 10;
  pl.E = wr ? '#ff8ab8' : lv > 0.95 ? '#f4f0ff' : lv > 0.45 ? '#c8c2e0' : '#9a94b8'; pl.W = wr ? '#ffffff' : lv > 0.7 ? '#ffffff' : '#e0dcf2'; pl.j = wr ? '#ffd0e4' : sin(time * 5) > 0 ? '#ff6aa0' : '#c0286a';
  wDraw(wBake(0, ai, L), hx, hy, pl, yMax);
  { const lit = wr ? 9 : clamp(lv / 0.25, 0, 1) * 5.2, hot = wr || lv > 0.45; // runes wake one after another from the hilt, then start to pulse
    for (let t = 16, i = 0; t < min(c1 - 1, L - 17); t += 5, i++) { const on = i < lit, pu = on && hot ? sin(time * (4 + lv * 5) - t * 0.32) : on ? -0.2 : -1, q = P(t, 0); if (!on && !(i % 2)) continue; R(q[0], q[1], 1, 1, wr ? (pu > 0.2 ? '#ffffff' : pu > -0.5 ? '#ff5a94' : '#5a1470') : pu > 0.2 ? (lv > 0.95 ? '#ffffff' : '#ff6aa0') : pu > -0.5 ? '#c0307a' : '#4a1c5c'); } }
  if (WH || BO) return;
  const C = wr ? FIRE.roar : lv > 0.95 ? FIRE.roar : lv > 0.6 ? FIRE.keen : FIRE.dark, a = P(10, 6), b = P(c1 + (full ? 3 : 0), 6);
  { const tq = floor(time * 10); for (let i = 0; i < 4; i++) { const cyc = tq + i * 3, ph = (cyc % 12) / 12, t0 = 15 + (i * 13 + floor(cyc / 12) * 7) % max(1, L - 22); if (t0 > c1) continue; const q = P(t0, 0), y = q[1] - 7 - round(ph * 13), x = q[0] + round(sin(ph * 5 + i) * 2 - drift * ph * 3), z = ph < 0.45 ? 2 : 1; R(x, y, z, z, ph < 0.3 ? '#3a1250' : ph < 0.7 ? '#2e2440' : '#221c30'); if (ph > 0.2 && ph < 0.6) R(x + 1, y - 2, 1, 1, '#2e2440'); } } // smoke lifting off the blade, always
  if (!wr && lv < 0.2) { const u = (floor(time * 10) / 16) % 1, q = P(12 + u * (c1 - 14), 5); R(q[0], q[1], 2, 1, '#7a3aa0'); R(q[0], q[1] - 1, 1, 1, '#4a1670'); } // nearly out: one ember crawling the edge
  if (k >= 1) { if (wr) { const c = P(13, -6), d = P(c1, -6); flameEdge(c[0], c[1], d[0], d[1], k * 0.4, C, drift, 5, sa * e, -ca * e); } flameEdge(a[0], a[1], b[0], b[1], k * (1 + beat * 0.2), C, drift, 0, -sa * e, ca * e); }
  if (!wr && lv > 0.7 && sin(time * 31) > 0.2) { g.globalCompositeOperation = 'lighter'; let t0 = 14 + 5 * floor(abs(sin(floor(time * 12) * 7.3)) * 5), p0 = P(t0, 0); for (let j = 1; j <= 3; j++) { const p1 = P(t0 + j * 4, (j % 2 ? 5 : -4) * sin(time * 40 + j)); seg(p0[0], p0[1], p1[0], p1[1], j === 2 ? '#ffffff' : '#c060ff'); p0 = p1; } g.globalCompositeOperation = 'source-over'; } // dark lightning between the runes
  if (wr) { glow(hx + ca * L2 * 0.4, hy + sa * L2 * 0.4, 14, 'rgba(255,60,140,0.9)', 0.3); glow(hx + ca * L2 * 0.85, hy + sa * L2 * 0.85, 13, 'rgba(255,60,140,0.9)', 0.28 + 0.08 * sin(time * 17)); }
  else if (lv > 0.1) glow(hx + ca * L2 * 0.6, hy + sa * L2 * 0.6, 12 + lv * 12 + beat * 4, lv > 0.95 ? 'rgba(255,90,160,0.9)' : 'rgba(190,40,120,0.9)', lv * (0.42 + 0.1 * beat) + 0.03 * sin(time * 6)); }
// the paladin's warhammer: banded oak shaft, a flared striking face, a back spike and a top spike
// impact burst: five held frames that change shape, not opacity. The warrior's is a slanted, ragged tear of dark flame; the paladin's a straight cross with a ring of rays
function burstS(h) { const b = h.bst, fr = floor((time - b.t) / 0.04); if (!(fr >= 0 && fr < 5)) { h.bst = null; return; } const x = round(b.x - camX), y = round(b.y), C = b.p ? ['#3a2606', '#c88a1c', '#ffd870', '#fff6d0'] : ['#16041f', '#5a1470', '#e02a6a', '#ffb0d0'], sk = b.p ? 0 : 0.42,
    dia = (r, c, k = 0.62) => polyFill([[x - r, y + round(r * sk * 0.5)], [x + round(r * sk), y - round(r * k)], [x + r, y - round(r * sk * 0.5)], [x - round(r * sk), y + round(r * k)]], c, 0),
    ray = (a, r0, r1, c, w) => seg(x + cos(a) * r0, y + sin(a) * r0 * 0.8, x + cos(a) * r1, y + sin(a) * r1 * 0.8, c, w), N = 8, A = i => i / N * PI * 2 + (b.p ? 0 : 0.42 + (hash(i, 7) - 0.5) * 0.5), K = i => b.p ? (i % 2 ? 0.7 : 1) : 0.55 + hash(i, 3) * 0.6;
  if (fr === 0) { dia(11, C[0]); dia(8, C[2]); dia(4, '#ffffff'); for (let i = 0; i < N; i += 2) ray(A(i), 6, 15 * K(i), C[3], 2); }
  else if (fr === 1) { for (let i = 0; i < N; i++) { ray(A(i), 8, 34 * K(i), C[0], 4); ray(A(i), 8, 32 * K(i), i % 2 ? C[1] : C[2], 2); } dia(18, C[0]); dia(15, C[2]); dia(9, C[3]); dia(5, '#ffffff'); }
  else if (fr === 2) { for (let i = 0; i < N; i++) { ray(A(i), 16 * K(i), 42 * K(i), C[0], 3); ray(A(i), 18 * K(i), 40 * K(i), i % 2 ? C[2] : C[3], 1); } dia(10, C[0]); dia(7, C[1]); dia(3, C[3]); }
  else if (fr === 3) { for (let i = 0; i < N; i++) { const k = K(i); ray(A(i), 32 * k, 46 * k, C[i % 2 ? 1 : 2], 2); R(round(x + cos(A(i)) * 50 * k), round(y + sin(A(i)) * 40 * k), 2, 2, C[3]); } }
  else for (let i = 0; i < N; i += 2) { const k = K(i); R(round(x + cos(A(i)) * 54 * k), round(y + sin(A(i)) * 43 * k + 2), 2, 2, C[1]); } }
// the paladin's warhammer
function hammer(hx, hy, ang, len, lit, lv, beat, wx) { hammerI(hx, hy, wIdx(ang), len, lit, lv, beat, wx); } // by angle (game.js draws the ultimate's hammer through this)
function hammerI(hx, hy, ai, len, lit, lv = 0, beat = 0, wx = 0) { const D = WDIR[ai], ca = D[1], sa = D[2], L = max(10, round(len)), k0 = L - 3, pl = HMP[lit ? 1 : 0], hot = lit ? 1 : max(0.25, lv), cx = hx + ca * k0, cy = hy + sa * k0;
  { const bq = floor((sin(time * 2.6) * 0.5 + 0.5) * 2.99); pl.R = (hot > 0.9 ? ['#ffe690', '#fff6d0', '#ffffff'] : hot > 0.5 ? ['#e8a020', '#ffd870', '#ffe690'] : ['#a06a10', '#c88a1c', '#e8a020'])[bq]; } /* the runes breathe */ wDraw(wBake(1, ai, L), hx, hy, pl, 1e9);
  if (WH || BO) return;
  const ext = abs(sa) * 7 + abs(ca) * 13, Hm = lit ? 6 : hot > 0.3 ? 2 + hot * 6 + beat * 2 : 0; flameEdge(cx - 7, cy - ext + 1, cx + 7, cy - ext + 1, Hm, FIRE.holy, wx, 3, 0, -1);
  { const tq = floor(time * 10); for (let i = 0; i < 3; i++) { const u = ((tq + i * 5) % 14) / 14, x = round(cx + (hash(i, floor((tq + i * 5) / 14)) - 0.5) * 20 + wx * u * 8), y = round(cy - ext - u * (10 + hot * 10)), z = u < 0.5 ? 2 : 1; R(x, y, z, z, u < 0.3 ? '#ffffff' : u < 0.7 ? '#ffe690' : '#c88a1c'); } } // embers of light
  if (!lit && lv > 0.7) { g.globalCompositeOperation = 'lighter'; const nr = lv > 0.95 ? 8 : 6; for (let i = 0; i < nr; i++) { const a = i / nr * PI * 2 + floor(time * 10) * 0.14, r = 17 + 6 * lv + 4 * beat + 2 * sin(time * 8 + i * 2); g.globalAlpha = 0.25 + 0.5 * lv; seg(cx + cos(a) * 14, cy + sin(a) * 14, cx + cos(a) * r, cy + sin(a) * r, i % 2 ? '#ffe690' : '#ffffff'); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  glow(cx, cy, lit ? 15 : 13 + lv * 9 + beat * 3, 'rgba(255,214,120,0.9)', (lit ? 0.24 : 0.14 + lv * 0.4 + beat * 0.1) + 0.06 * sin(time * 6)); }

















// weapon trail: a ribbon swept through the samples in h.tr (world space), dissolving row by row as it ages
function ribFill(P, col, thr, sd) { let y0 = 1e9, y1 = -1e9; const n = P.length, xs = []; for (const p of P) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  for (let y = y0; y <= y1; y++) { if (thr > 0 && ((y * 7 + sd * 5) % 9 + 9) % 9 < thr * 9) continue; xs.length = 0; const yc = y + 0.01; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((u, v) => u - v);
    for (let i = 0; i + 1 < xs.length; i += 2) { const xa = round(xs[i]), xb = round(xs[i + 1]); R(xa, y, xb - xa + 1, 1, col); } } }
function trailPush(h, F, hx, hy, a, b0, b1, life, m, dtd) { const S = h.tr || (h.tr = []); for (const s of S) s.l -= dtd; while (S.length && (S[0].l <= 0 || S.length > 18)) S.shift();
  { const q = S[S.length - 1]; if (q && (abs(q.x - h.x) > 40 || abs(q.y - h.y) > 60 || !(time - h.trT < 0.2))) S.length = 0; h.trT = time; }
  const p = S[S.length - 1], s = { x: h.x, y: h.y, F, hx, hy, a, b0, b1, l: life, L: life, m };
  if (p && p.F === F && abs(a - p.a) < 3) { const n = min(4, Math.ceil(abs(a - p.a) / 0.22)) - 1; for (let i = 1; i <= n; i++) { const u = i / (n + 1), q = {}; for (const k in s) q[k] = p[k] + (s[k] - p[k]) * u; q.F = F; q.L = life; q.l = life - dtd * (1 - u); S.push(q); } }
  else s.cut = 1; S.push(s); }
function trailDraw(h, C) { const S = h.tr; if (!S || S.length < 3 || WH || BO) return; let i0 = 0; for (let i = 0; i < S.length; i++) if (S[i].cut) i0 = i; const n = S.length - i0, m = S[S.length - 1].m; if (n < 3 || !(m > 0.45)) return;
  { const pt = s => [round(s.x + s.F * (s.hx + cos(s.a) * (s.b1 - 1)) - camX), round(s.y + s.hy + sin(s.a) * (s.b1 - 1))], T = []; for (let i = i0; i < S.length; i++) T.push(pt(S[i])); if (abs(T[0][0] - T[n - 1][0]) + abs(T[0][1] - T[n - 1][1]) < 8) return;
    // only the path of the tip: the newest third 3 px with a pale core, the middle 2 px, the oldest 1 px and broken into dashes
    for (let i = 1; i < n; i++) { const u = i / (n - 1), a = T[i - 1], b = T[i]; if (u < 0.34) { if (i % 2) seg(a[0], a[1], b[0], b[1], C[0]); } else if (u < 0.67) seg(a[0], a[1], b[0], b[1], C[1], 2); else { seg(a[0], a[1], b[0], b[1], C[1], 3); seg(a[0], a[1], b[0], b[1], C[2]); } } return; }
  const pt = (s, d) => [round(s.x + s.F * (s.hx + cos(s.a) * d) - camX), round(s.y + s.hy + sin(s.a) * d)], T1 = [], T0 = []; for (let i = i0; i < S.length; i++) { T1.push(pt(S[i], S[i].b1)); T0.push(pt(S[i], S[i].b0)); }
  if (abs(T1[0][0] - T1[n - 1][0]) + abs(T1[0][1] - T1[n - 1][1]) < 4) return;
  g.globalCompositeOperation = 'lighter'; // three bands from old to new: the oldest is already breaking up into streaks
  for (let k = 0; k < 3; k++) { const a = floor(n * k / 3), b = k === 2 ? n : floor(n * (k + 1) / 3) + 1; if (b - a < 2) continue; g.globalAlpha = min(1, [0.14, 0.28, 0.46][k] * m); ribFill(T1.slice(a, b).concat(T0.slice(a, b).reverse()), C[1], [0.56, 0.23, 0][k], k); }
  for (let i = 1; i < n; i++) { g.globalAlpha = min(1, m * (i / n) ** 2); seg(T1[i - 1][0], T1[i - 1][1], T1[i][0], T1[i][1], C[2], 2); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }

// ───────────────────────── hero ─────────────────────────
function dashGhost(x, y, f, a, col, pal) { if (a <= 0.01) return; g.globalAlpha = a; const r = (dx, dy, w, hh) => R(f > 0 ? x + dx : x - dx - w, y + dy, w, hh, col);
  r(4, -45, 10, 4); r(3, -41, 12, 6); r(-3, -35, 14, 5); r(-4, -30, 14, 6); r(-6, -24, 13, 5); r(-7, -19, 11, 4); // helm, shoulders, torso, hips
  r(2, -15, 6, 5); r(5, -10, 5, 6); r(5, -4, 8, 4); r(-11, -15, 7, 4); r(-15, -11, 7, 4); r(-19, -7, 7, 4); r(-20, -3, 7, 3); // legs
  r(-16, -33, 12, 3); r(-26, -31, 13, 4); r(-35, -28, 12, 3); // cape
  if (pal) { r(9, -34, 9, 16); r(-12, -24, 10, 2); r(-22, -28, 10, 2); r(-32, -35, 9, 11); } else for (let k = 0; k < 7; k++) r(-12 - k * 8, -19 + k, 9, k < 5 ? 4 : 2); }
const QM = [null, [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]]; // exact quarter turns: tumbling frames stay pixel-crisp
let BO = false; // body only: no glow, no additive effects, no trail
function drawHero(hh, bodyOnly) { if (hh && hh.st) H0 = hh; BO = !!bodyOnly; try { if (!BO) { gsDraw(H0, false); } drawHero0(); if (!BO) gsDraw(H0, true); } finally { BO = false; } }
function drawHero0() {
  const h = H0, st = h.st, t = h.t, X = round(h.x - camX), Y = round(h.y), pal = !!h.id, dead = st === 'dead';
  const dtd = clamp(time - (h.pt ?? time), 0, 0.05); h.pt = time; PM = null;
  // form: wrath (warrior) / judgement (paladin); the armour flickers between both looks while it snaps shut
  const wIn = h.wIn > 0 ? h.wIn / 0.5 : 0, wOut = h.wOut > 0 ? min(1, h.wOut / 0.9) : 0, formOn = h.wrath > 0 || pal && h.rad > 0, wr = formOn && !(wIn > 0.55 && floor(time * 30) % 2) || wOut > 0.8 && floor(time * 30) % 2 === 0, wb = formOn ? 1 - wIn : 0;
  let rim = null; const p = HPAL[pal ? (wr ? 3 : 1) : wr ? 2 : 0], rim0 = wr ? (pal ? '#ffffff' : '#e02a6a') : pal ? '#e6f0ff' : '#a9b6e6', WL = pal ? 38 : 62;
  // ── target pose (local space, facing +x, origin at the feet) ──
  const air = !h.onG && !dead, free = st === 'idle' || st === 'run', br = sin(time * 2.3 + h.id * 1.7), fwd = clamp(h.vx * h.face / 130, -1, 1), skl = st === 'skill' ? h.skill : '', ck = st === 'cast' ? h.ck || '' : '';
  let F = h.face, by = 0, lean = 0, hpx = 0, chy = 0, f1x = -5, f1l = 0, f2x = 5, f2l = 0, hdx = 0, hdy = 0, tw = 0, rate = 20, two = false, ty = 0, q4 = 0, pvx = 0, pvy = -20, beh = false, bury = false, wlK = 1, spn = null, ring = null, snap = false, trl = 0, pose = 0, nsP = false;
  let ang = (pal ? -2.5 : -2.25) + br * 0.03, hx = pal ? 5 : 6, hy = pal ? -23 : -24, ox = pal ? 8 : 3, oy = pal ? -25 : -19;
  if (h.pf && h.pf !== h.face && free && h.onG) h.turn = 0.15; h.pf = h.face; if (!free) h.turn = 0; else if (h.turn > 0) h.turn -= dtd;
  if (free && !air) {
    if (st === 'run') { const p8 = round(h.ph / (PI / 4)) * (PI / 4), s = sin(p8), c = cos(p8), push = max(0, -c) * abs(s); rate = 38; /* eight held phases: contact, down, pass, up, for each leg */ f1x = -s * 11 - 1; f1l = max(0, -c) * 8 + max(0, s) * 1.5; f2x = s * 11 + 1; f2l = max(0, c) * 8 + max(0, -s) * 1.5; by = abs(sin(p8 - PI / 4)) * 4 - 1.5; lean = 5.8 + c * 1.1; hpx = -s * 0.8; tw = s; hdx = 1; hdy = abs(c) * 0.8 + push;
      if (pal) { { const l = abs(sin(h.ph - 1.25)); ang = -2.5 + cos(h.ph - 1.4) * 0.12 - l * 0.09; hx = 5 - s * 2; hy = -22 + l * 3.4; ox = 9 + s * 2; oy = -25 + abs(sin(h.ph - 0.4)) * 1.8; } } else { { const l = abs(sin(h.ph - 1.25)); ang = -2.25 + cos(h.ph - 1.4) * 0.11 + l * 0.1; hx = 6 - s * 2; hy = -23 + l * 3.4; ox = 3 + s * 6; oy = -20 - abs(s) * 2; } } }
    else { const ws = sin(time * 0.8), fid = max(0, sin(time * 0.7 + h.id * 2) - 0.9) * 10; chy = br > 0.25 ? -1 : 0; hpx = ws * 0.9; lean = -ws * 0.6; hy += br > 0.6 ? -1 : 0; f2l = max(0, sin(time * 0.8 + 1) - 0.92) * 12; hdx = sin(time * 0.37 + h.id) > 0.93 ? -1 : 0;
      ang -= 0.22 * fid; hy -= 2 * fid; hx -= fid; if (pal) { const sh = min(1, max(0, sin(time * 0.45 + 1.3) - 0.8) * 8), gl = sin(time * 0.31) > 0.9 ? 1 : 0; ox = 8 + ws * 0.6 + round(sh * 2); oy = -25 + (br > 0.4 ? -1 : 0) - round(sh * 3); f2x += sh * 2; lean += sh; hdx = gl ? 1 : hdx; hdy = gl; ang += 0.06 * sin(time * 1.1); /* he resets the tower shield, glances down the road, lets the hammer's weight roll */ } else oy = -19 + (br > 0.5 ? -1 : 0);
      if (pal && h.edOn) { ox = 12; oy = -9; by += 4; lean += 2; f2x += 3; f1x -= 2; hdy = 1; hdx = 1; rate = 40; } /* Edsvärn: the tower shield planted on the ground, he braces behind it */
      if (pal && h.catch > 0) { const e = ease(clamp(h.catch / 0.22, 0, 1)); hx += (9 - hx) * e; hy += (-31 - hy) * e; ang -= 2.6 * e * e; lean -= 2.5 * e; hdx = 1; rate = 50; }
      if (!pal && h.slam > 0) { const k = ease(clamp(h.slam / 0.2, 0, 1)); rate = 34; by += 8 * k; lean += 6 * k; f1x += (-9 - f1x) * k; f2x += (10 - f2x) * k; f2l *= 1 - k; hdx = 1; hdy = 2 * k; tw = k; ang += 3.7 * k; hx += (lean + 6 - hx) * k; hy += (-24 + by * 0.6 - hy) * k; bury = k > 0.5; two = k > 0.3; pose = 1; } }
    lean += fwd * (st === 'run' ? 0.6 : 2); if (fwd < -0.2) { const k = min(1, -fwd * 1.6); lean -= 4 * k; by += 2 * k; f2x = 8 * k + f2x * (1 - k); f2l *= 1 - k; f1x = -3 * k + f1x * (1 - k); f1l *= 1 - k; hdx = -1; } // skid on turn
    if (h.skid > 0) { const k = ease(min(1, h.skid / 0.12)); lean -= 5 * k; by += 3 * k; f2x = 9 * k + f2x * (1 - k); f2l *= 1 - k; f1x = -4 * k + f1x * (1 - k); f1l *= 1 - k; }
    if (h.land > 0 && !pose) { const u = h.land / 0.24, q = u > 0.7 ? (1 - u) / 0.3 : u / 0.7, sq = q * q * (3 - 2 * q); by += 7 * sq; lean += 2.5 * sq; f1x -= 4 * sq; f2x += 4 * sq; hy += 6 * sq; oy += 4 * sq; hdy += 1.5 * sq; ang += (pal ? 0.25 : 0.3) * sq; }
    if (h.turn > 0.1) { F = -h.face; hdx = -1; tw = -1; lean -= 1; } else if (h.turn > 0.05) { tw = -1; hdx = 0; lean -= 3; by += 2; f1x += 2; f2x -= 2; } else if (h.turn > 0) { tw = 1; hdx = 1; } /* three frames: head back, hips through low, shoulders follow */ // head leads the turn-around
    if (wb > 0 && !pal) { lean += 3 * wb; by += 2 * wb; hdx += wb; hdy += wb; f1x -= wb; f2x += 2 * wb; } // wrath: hunched and feral
    if (wOut > 0 && !formOn && st === 'idle') { const k = ease(wOut); by += 3 * k; lean += 3 * k; hdy += 2 * k; hy += 3 * k; chy = sin(time * 9) > 0 ? -1 : 0; } // the release: spent, heaving
  }
  if (air && free) { const v = clamp(h.vy / 240, -1, 1), up = max(0, -v), dn = max(0, v), ap = 1 - abs(v), tk = clamp((h.tk || 0) / 0.12, 0, 1);
    f1x = -5 - dn * 2 + ap * 2; f1l = up * 1 + ap * 8 + dn * 5; f2x = 3 + up * 2 + ap * 2 + dn * 2; f2l = up * 7 + ap * 11 + dn * 1.5; lean = 2 * up - 1.5 * dn + fwd; by = -1.5 * up + 2 * ap; hdx = up > 0.3 ? 1 : 0; hdy = dn > 0.4 ? 1 : 0;
    if (tk > 0) { f1l *= 1 - tk; f2l *= 1 - tk * 0.8; f1x = -3; by = -2 * tk; lean = 3 * tk; }
    if (pal) { ang = -2.4 + dn * 0.6; hx = 4 - up; hy = -26 - dn * 8 - ap * 2; ox = 9; oy = -26 - dn * 3; } else { ang = -2.45 + up * 0.25 + dn * 0.6; hx = 5 + dn; hy = -26 - dn * 8 - ap * 2 + up * 2; ox = 6 + dn * 2; oy = -25 - dn * 8 + up * 5; two = dn > 0.5; }
    if (h.flip > 0) { const u = clamp(1 - h.flip / 0.42, 0, 1), ph = min(4, floor(u * 5)); q4 = ph % 4; pvx = 2; pvy = -25; const sub = (u * 5 - ph) > 0.5 ? 1 : 0; ring = [u * PI * 2, 17]; by = 5; lean = 5; f1x = -2 + sub; f1l = 9 + sub; f2x = 4 - sub; f2l = 12 - 2 * sub; hdx = 2; hdy = 3; hx = 6; hy = -22; ang = pal ? -2.3 : -2.5; wlK = 0.62; ox = 7; oy = -20; two = false; } }
  if (st === 'atk') { const M = MV(h), A0 = M.act[0], A1 = M.act[1], w = ease(clamp(t / A0, 0, 1)), u = clamp((t - A0) / (A1 - A0), 0, 1), k = t < A0 ? 0 : 1 - (1 - u) ** 3, v = clamp((t - A1) / (M.d - A1), 0, 1), rec = ease(v), m = 1 + 0.3 * wb, cb = M.ps || clamp(h.combo | 0, 1, 4),
      B = (b, a, c, s) => k > 0 ? a + (c + (s - c) * rec - a) * k : b + (a - b) * w, HD = (dx, dy) => { hx = lean - 2 + dx; hy = -30 + by + dy; }, OD = (dx, dy) => { ox = lean + 3 + dx; oy = -30 + by + dy; }; // B: rest -> anticipation -> contact -> settle
    rate = 70; trl = 1; two = !pal;
    if (!pal && M.ty === 'circ' && h.onG) { rate = 240; trl = 0; lean = 6; by = 8 - 5 * rec; f1x = -9; f2x = 10; hdx = 1; hdy = 2; tw = 1; ang = 1.15 + 0.08 * exp(-max(0, t - A1) * 14) * cos(max(0, t - A1) * 28); HD(8, -3); bury = true; } /* the wheel has landed: crouched over the blade driven in ahead */
    else if (!pal && M.ty === 'circ') { const uu = clamp((t - 0.06) / 0.26, 0, 1), ph = min(4, floor(uu * 4)); q4 = ph % 4; pvx = 2; pvy = -24; by = 4; lean = 4; f1x = -2; f1l = 8; f2x = 4; f2l = 10; hdx = 2; hdy = 3; hx = 8; hy = -27; ang = -0.9; snap = uu > 0 && uu < 1; } /* falling wheel: tucked, the blade held out, turning forward in exact quarters */
    else if (!pal && M.K) { const q = ukf(M.K, t * (M.kq || 1)); rate = 240; trl = 0; lean = q[4] * m; by = q[5]; f1x = q[6]; f2x = q[7]; f1l = q[8]; f2l = q[9]; hdy = q[10]; tw = q[11]; hpx = q[11]; hdx = 1;
      if (M.ty === 'flat') { const th = q[1], c = cos(th), s = sin(th), tl = 0.08 + 0.14 * s; ang = c >= 0 ? tl : PI - tl; hx = lean + 1 + q[2] * c; hy = q[3] + 2 * s; wlK = max(0.26, abs(c)); beh = s < 0; trl = 0; spn = { th, sg: 1, dr: -1, sw: k > 0 ? (M.a0 - th) * (1 - min(1, v * 1.7)) : 0, vw: 0, r: M.r - 2, y: M.sy || 0 }; } /* a level sweep: the blade goes round him, near side first */
      else { ang = q[1]; hx = q[2]; hy = q[3]; bury = M.bur === 2 ? k > 0.5 : M.bur === 1 ? k > 0 && k < 1 && sin(ang) > 0.25 : false; } }
    else if (!pal) switch (cb) {
      case 1: ang = mvAng(M, t); lean = B(0, 4, -2, 0) * m; by = B(0, 6, -2, 0); f1x = B(-5, -9, -6, -5); f2x = B(5, 8, 9, 6); f1l = B(0, 0, 2.5, 0); hpx = B(0, -1, 2, 0); hdx = k > 0.4 ? 0 : 1; hdy = B(0, 2, -1, 0); tw = B(0, -1, 1, 0); HD(B(8, -6, 6, 5), B(6, 11, -9, -4)); bury = k > 0 && sin(ang) > 0.25; break; // rising cut: coiled over the blade dragging behind, it tears through the ground and up
      case 2: ang = mvAng(M, t); lean = B(-1, -3, 8, 2) * m; by = B(0, -1.5, 4, 0); f1x = B(-5, -6, -9, -6); f2x = B(5, 3, 11, 6); f2l = sin(k * PI) * 3.5; f1l = k * (1 - rec) * 1.5; hpx = B(0, -1, 2, 0); hdx = k > 0.5 ? 1 : -w; hdy = B(0, -1, 1.5, 0); tw = B(0, -1, 1, 0); HD(B(5, -2, 11, 8), B(-8, -12, 4, 2)); break; // cleave: a long step under a falling diagonal
      case 3: { const th = t < A0 ? 0.5 * w : 0.5 - PI * 2 * (0.5 * u + 0.5 * ease(u)) - 0.25 * ease(min(1, v * 3)), c = cos(th), s = sin(th), ac = abs(c), vw = ac > 0.5 ? 0 : s > 0 ? 1 : 2; // spinning backhand: he turns his back and the blade comes all the way round
        F = c >= 0 ? h.face : -h.face; spn = { th, sg: h.face * F, dr: -1, sw: 0.5 - th, vw }; beh = s < 0; by = 3 + 1.5 * w * (1 - k); lean = vw ? 0 : 2 * ac + 2 * k * (1 - rec); tw = s; hdx = vw ? 0 : 1; hdy = 1; f1x = -2 - 6 * ac; f2x = 2 + 6 * ac + 2 * k * (1 - rec); f1l = max(0, s) * 2.5; f2l = max(0, -s) * 2.5; ang = 0.1 + 0.16 * s; hx = lean + 1 + 9 * ac; hy = -29 + by + 2 * s; wlK = max(0.26, ac); trl = 0; break; }
      case 7: { const ld = t >= A0 ? 1 : 0; ang = ld ? 1.2 + 0.08 * exp(-(t - A0) * 14) * cos((t - A0) * 28) : 1.5; lean = ld ? 6 : 1; by = ld ? 8 - 5 * rec : -2; f1x = ld ? -9 : -4; f2x = ld ? 10 : 4; hdx = 1; hdy = ld ? 2 : 1; tw = ld ? 1 : 0; HD(ld ? 8 : 4, ld ? -3 : -10); bury = !!ld; break; } // plunge: the blade held point-down under him, driven in on landing
      default: { const s2 = max(0, t - A1), bo = v > 0 ? exp(-s2 * 13) * cos(s2 * 28) : 0; ang = mvAng(M, t) + 0.1 * bo; lean = B(0, -4, 9, 4) * m; by = B(0, -6, 9, 3) + 1.5 * bo; f1x = B(-5, -5, -10, -7); f2x = B(5, 4, 12, 8); f1l = B(0, 4, 0, 0); f2l = B(0, 6, 0, 0); hpx = B(0, -1, 2, 1); hdx = k > 0.4 ? 1 : -1; hdy = B(0, -1, 3, 1); tw = B(0, -1, 2, 0); HD(B(5, -3, 9, 7), B(-8, -13, -1, -2)); bury = k > 0.5; } } // burial: a short leap, then the whole weight drives the blade into the ground
    else if (M.K) { const q = ukf(M.K, t * (M.kq || 1)); rate = 240; trl = 1; lean = q[4]; by = q[5]; f1x = q[6]; f2x = q[7]; f1l = q[8]; f2l = q[9]; hdy = q[10]; tw = q[11]; hpx = q[11]; hdx = 1; ox = q[12]; oy = q[13]; two = q[14] > 0.5; /* the paladin's blows: key poses (PKF) */
      if (M.ty === 'flat') { const th = q[1], c = cos(th), s = sin(th), tl = 0.06 + 0.1 * s; ang = c >= 0 ? tl : PI - tl; hx = lean + 1 + q[2] * c; hy = q[3] + 2 * s; wlK = max(0.3, abs(c)); beh = s < 0; trl = 0; spn = { th, sg: 1, dr: -1, sw: k > 0 ? (M.a0 - th) * (1 - min(1, v * 1.7)) : 0, vw: 0, r: M.r + 6, y: M.sy || 0 }; }
      else { ang = q[1]; hx = q[2]; hy = q[3]; if (q[15] > 0) { wlK = 1 - 0.55 * q[15] * max(0, sin(ang)) ** 2; nsP = q[15] > 0.3; } } }
    else switch (cb) {
      case 1: trl = 0; rate = 30; ang = B(-2.5, -2.75, -2.95, -2.6); lean = B(0, -2, 7, 2); by = B(0, 2, 3, 1); f1x = B(-6, -6, -10, -7); f2x = B(6, 4, 11, 7); f2l = sin(k * PI) * 2; hpx = B(0, -1, 1, 0); hdx = 1; hdy = B(0, 0, 1, 0); tw = B(0, -1, 1, 0); HD(B(7, 2, -3, 3), B(7, 5, 6, 6)); OD(B(5, 1, 14, 8), B(5, 5, 2, 4)); break; // shield bash: the shield punches out from a guard
      case 2: ang = B(-2.5, -0.6, 0.06, -0.25); lean = B(0, -1, 6, 1); by = B(0, 2, 2, 1); f1x = B(-6, -6, -9, -7); f2x = B(6, 5, 10, 7); hdx = 1; tw = B(0, -1, 1, 0); HD(B(7, -6, 13, 7), B(7, 3, 2, 4)); OD(B(5, 7, 3, 5), B(5, 4, 6, 5)); break; // jab: a short thrust of the hammer head
      case 3: two = true; ang = mvAng(M, t); lean = B(0, -4, 7, 2); by = B(0, 0, 4, 1); f1x = B(-6, -7, -10, -7); f2x = B(6, 5, 11, 7); f2l = sin(k * PI) * 2; hpx = B(0, -1, 2, 0); hdx = k > 0.5 ? 1 : 0; hdy = B(0, -1, 1, 0); tw = B(0, -1, 1, 0); HD(B(7, -4, 10, 7), B(7, -11, 5, 3)); break; // both hands on the shaft, a wide falling swing
      case 7: { const dr = !!M.drp, pt = h.plT || 0; two = !dr; hdx = 1; rate = 240; /* hammerfall (both hands) and the hammer drop (one hand, tucked behind the shield): he hangs with the hammer hauled up, it comes over and leads him down head first, and the landing is a deep crouch over the head on the ground */
        if (t < A0) { const e = ease(clamp((pt - 0.07) / 0.09, 0, 1)), w0 = ease(clamp(pt / 0.07, 0, 1)); ang = -2.5 + (dr ? 0.35 : 0.72) * w0 + (dr ? 3.6 : 3.2) * e; lean = -3 * w0 + 7 * e; by = -2 * w0; hx = lean + 3 * w0 + 3 * e; hy = -23 - 20 * w0 + (dr ? 22 : 26) * e; f1x = -5 - e; f1l = 5 * w0 + 4 * e; f2x = 4 - 2 * e; f2l = 9 * w0 - 4 * e; hdy = -w0 + 3 * e; tw = -w0 + 2 * e; ox = lean + 8 + 2 * e; oy = -26 + 6 * e; trl = e > 0 ? 1 : 0; }
        else { const q = ukf(PLK, (t - A0) / (M.d - A0) * 0.44); ang = q[1]; hx = q[2]; hy = q[3]; lean = q[4]; by = q[5]; f1x = q[6]; f2x = q[7]; hdy = q[10]; tw = q[11]; ox = q[12]; oy = q[13]; } break; }
      case 10: { const th = t < A0 ? -0.6 * w : -0.6 + PI * 4 * (0.4 * u + 0.6 * ease(u)) + 0.5 * ease(min(1, v * 3)), c = cos(th), s = sin(th), ac = abs(c); two = true; trl = 0; F = c >= 0 || t < A0 ? h.face : -h.face; spn = { th, sg: h.face * F, sw: t < A0 ? 0 : th + 0.6, vw: 0, r: 34 }; beh = s < 0; by = 2 + 2 * w * (1 - k); lean = 2 * ac; tw = s; hdx = 1; f1x = -3 - 5 * ac; f2x = 3 + 5 * ac; ang = 0.05 + 0.12 * s; hx = lean + 1 + 8 * (t < A0 ? c : ac); hy = -27 + by + 2 * s; wlK = max(0.3, ac); break; } // spinning hammer: two full turns with the head at arm's length
      default: ang = mvAng(M, t); lean = B(0, 5, -2, 0); by = B(0, 7, -4, 0); f1x = B(-6, -9, -5, -6); f2x = B(6, 9, 7, 6); f1l = B(0, 0, 3, 0); f2l = B(0, 0, 2, 0); hdx = k > 0.4 ? 0 : 1; hdy = B(0, 2, -2, 0); tw = B(0, 1, -1, 0); HD(B(7, 5, 5, 4), B(7, 12, -13, -6)); OD(B(5, 6, 2, 5), B(5, 7, 3, 5)); } // rising judgement: from a deep crouch the hammer rips upward and light follows it
    if (air && !q4) { f1x = -5; f1l = 5 - 2 * k; f2x = 5; f2l = 8 - 5 * k; by = min(by, 2); } }






  if (st === 'heavy') { const C = MOVES[pal ? 1 : 0].h, rl = h.rel != null && t >= h.rel ? h.rel : null, cl = h.cl || 0, HD = (dx, dy) => { hx = lean - 2 + dx; hy = -30 + by + dy; }; rate = 70; two = true; trl = rl != null ? 1 : 0;
    if (rl == null) { const w = ease(min(1, t / 0.3)), bz = sin(t * 5) > 0.3 ? 1 : 0, tr = sin(t * 80) * (0.02 + 0.012 * cl) * w + bz * 0.035; chy = -bz; /* the hold breathes */ // the hold: the paladin towers with the hammer overhead, the warrior coils over a blade trailing behind him
      if (pal) { ang = -2.5 + 0.78 * w + tr; lean = -2 * w; by = -2.5 * w + cl; f1x = -6 - 2 * w; f2x = 6 + w; hdy = -w; HD(7 - 4 * w, 7 - 20 * w); if (cl === 1) { ang = -3.38 + tr; lean = 3; by = 4; f1x = -8; f2x = 8; tw = -1; hpx = -1; hdy = 1; HD(-7, 4); } else if (cl > 1) { ang = -2.6 + tr; lean = -5; by = -3 + bz; f1x = -7; f2x = 6; hdy = -2; tw = -1; HD(0, -12); } } /* level 1: coiled round, the hammer level behind him; level 2: arched back under it */
      else { ang = -2.25 - 1.28 * w + tr; lean = 5 * w; by = 6 * w + cl; f1x = -5 - 5 * w; f2x = 5 + 4 * w; tw = -w; hpx = -w; hdx = 1; hdy = w; HD(8 - 15 * w, 6 + 3 * w); } }
    else { const s = t - rl, u = clamp(s / C.sw, 0, 1), e = u < 0.34 ? 0.22 : u < 0.67 ? 0.6 : 1, rc = ease(clamp((s - C.sw - 0.12) / 0.22, 0, 1)), s2 = s - C.sw - 0.05, bo = s2 > 0 ? exp(-s2 * 14) * cos(s2 * 28) : 0; /* three blade positions: overhead, forward, buried; the buried pose is held before it settles */
      if (pal) { const q = ukf(PHK[cl], s); rate = 240; trl = cl === 1 ? 0 : 1; lean = q[4]; by = q[5] + (s > C.sw ? 1.5 * bo : 0); f1x = q[6]; f2x = q[7]; f1l = q[8]; f2l = q[9]; hdy = q[10]; tw = q[11]; hpx = q[11]; hdx = 1;
        if (cl === 1) { const th = q[1], c = cos(th), sn = sin(th), tl = 0.06 + 0.1 * sn; ang = c >= 0 ? tl : PI - tl; hx = lean + 1 + q[2] * c; hy = q[3] + 2 * sn; wlK = max(0.3, abs(c)); beh = sn < 0; spn = { th, sg: 1, dr: -1, sw: min(2.9 - th, 4.2) * (1 - clamp((s - C.sw - 0.08) / 0.16, 0, 1)), vw: 0, r: C.r[1] - 6 }; }
        else { ang = q[1] + (s > C.sw ? 0.06 * bo : 0); hx = q[2]; hy = q[3]; } }
      else if (pal) { ang = -1.72 + 2.92 * e + 0.12 * bo - 0.45 * rc * rc; lean = -2 + 10 * e - 4 * rc; by = -2.5 + 11.5 * e - 6 * rc + 1.5 * bo; f1x = -8 - 2 * e + 2 * rc; f2x = 7 + 5 * e - 3 * rc; f1l = 2 * e * (1 - rc); hpx = 2 * e - 2 * rc; hdx = 1; hdy = 2 * e * (1 - rc); tw = 2 * e - 2 * rc; HD(3 + 7 * e - 2 * rc, -13 + 18 * e - 3 * rc); bury = u >= 1; }
      else { ang = -3.53 + 4.48 * e + 0.1 * bo - 0.4 * rc * rc; lean = 5 + 5 * e - 5 * rc; by = 6 - 4 * sin(u * PI) * (1 - u) + 3 * e - 6 * rc + 1.5 * bo; f1x = -10 + 2 * rc; f2x = 9 + 4 * e - 3 * rc; f1l = 2 * e * (1 - rc); hpx = -1 + 3 * e - 2 * rc; hdx = 1; hdy = 1 + e - rc; tw = -1 + 3 * e - 2 * rc; HD(-7 + 17 * e - 3 * rc, 9 - 10 * e - 18 * sin(e * PI) - 2 * rc); bury = u >= 1 && rc < 0.9;
        if (cl === 1) { const th = s < C.sw ? 2.9 - 3.4 * ease(u) : -0.5 - 2.3 * (1 - (1 - clamp((s - C.sw) / 0.22, 0, 1)) ** 2), q = reapAt(th), c1 = cos(th), s1 = sin(th), cp = cos(q[1]), dy = -sin(q[1]) + s1 * cp * 0.32; ang = Math.atan2(dy, c1 * cp); lean = 3 + 4 * ease(u) - 4 * rc; by = 5 - 3 * rc; hx = lean + 1 + 8 * c1; hy = q[0] + 3 * s1; wlK = max(0.26, hypot(c1 * cp, dy)); beh = s1 < 0; bury = false; trl = 0; rate = 240; tw = s < C.sw ? -1 + 2 * u : 1;
          spn = { th, sg: 1, dr: -1, sw: (2.9 - th) * (1 - clamp((s - C.sw - 0.1) / 0.16, 0, 1)), vw: 0, r: C.r[1] - 8, hf: reapAt, op: 0.32 }; } /* level 1: the wide reap. The blade goes right round him on a tilted plane: down across the near side (drawn over him), low through the front, up and away behind him on the far side (drawn behind him); its wake is the same tilted ring in two parts */
        else if (cl === 2) { ang = -3.9 + 5.05 * ease(u) + 0.1 * bo - 0.4 * rc * rc; rate = 160; } /* level 2: the wheel, begun lower behind him and carried right over */ } } }




  if (st === 'cast') { rate = 70; f1x = -6;
    if (ck === 'kast' && h.skP != null) { const q = ukf(PSK.kast, t); rate = 240; trl = t > 0.1 && t < 0.15 ? 1 : 0; lean = q[4]; by = q[5]; f1x = q[6]; f2x = q[7]; f1l = q[8]; f2l = q[9]; hdy = q[10]; tw = q[11]; hpx = q[11]; hdx = 1; ang = q[1]; hx = q[2]; hy = q[3]; two = q[14] > 0.5; if (!two) { ox = q[12]; oy = q[13]; } } /* wound back over the shoulder with the shield out as a counterweight, thrown overhand off the front foot, the empty hand following through */
    else if (ck === 'kast') { const w = ease(min(1, t / 0.07)), rc = ease(clamp((t - 0.2) / 0.16, 0, 1)); lean = -3 + 9 * w - 3 * rc; by = 2 * w - rc; f1x = -8; f1l = 2 * w * (1 - rc); f2x = 5 + 5 * w - 2 * rc; hdx = w > 0.5 ? 1 : -1; hdy = w; tw = -1 + 2 * w; hpx = w; hx = lean - 6 + 17 * w - 3 * rc; hy = -41 + 13 * w + 3 * rc; ang = -2.3 + 2.2 * w; ox = lean + 6 - 6 * w + 3 * rc; oy = -25 + 2 * w; }
    else if (ck === 'vigd' && h.skP != null) { const q = ukf(PSK.vigd, t); rate = 240; trl = t > 0.09 && t < 0.17 ? 1 : 0; lean = q[4]; by = q[5]; f1x = q[6]; f2x = q[7]; f1l = q[8]; f2l = q[9]; hdy = q[10]; tw = q[11]; hpx = q[11]; hdx = 1; ang = q[1]; hx = q[2]; hy = q[3]; two = q[14] > 0.5; if (!two) { ox = q[12]; oy = q[13]; } bury = t >= 0.15 && t < 0.38; } /* lifted in both hands, driven head first into the ground on one knee, held while the ground takes the light */
    else if (ck === 'vigd') { const w = ease(min(1, t / 0.07)), rc = ease(clamp((t - 0.28) / 0.08, 0, 1)), k = w * (1 - rc * 0.6); lean = 3 * k; by = 8 * k - 2 * (1 - w); f1x = -8; f2x = 7; hdx = 1; hdy = 2 * k; hpx = k; ang = -1.72 + 0.12 * w; hx = lean + 5 + 4 * w; hy = -40 + 26 * k + 12 * (w - k); ox = lean + 6; oy = -24 + by * 0.6; }
    else { const u = ease(clamp(t / 0.14, 0, 1)), k = ease(clamp((t - 0.14) / 0.1, 0, 1)), rc = ease(clamp((t - 0.26) / 0.1, 0, 1)); rate = 45; lean = -3 * u * (1 - k) + 4 * k - 3 * rc; by = 1.5 * u - k; f2x = 5 + 2 * k; hdx = k > 0.5 ? 1 : 0; tw = -u * (1 - k) + k;
      if (pal) { ang = -2.5 + 2.1 * k - 0.5 * rc; hx = lean + 2 + 8 * k; hy = -27 - 3 * k; ox = lean + 5; oy = -25; trl = k > 0 ? 0.6 : 0; } else { ang = -2.5 - 0.35 * k; hx = lean + 2 - 3 * k; hy = -25; ox = lean + 4 + 9 * k - 2 * rc; oy = -27 - 3 * k; } } }
  if (st === 'burst') { rate = 70; f1x = -7; f2x = 7; two = !pal;
    if (t < 0.35) { const u = ease(t / 0.35); ang = -1.57 - (1 - u) * 0.8 + sin(t * 70) * 0.02; hx = 3 + u; hy = -35 - 6 * u; by = 3 * sin(u * PI) - 2 * u; lean = 1 - 2 * u; hdx = -1; hdy = -u; if (pal) { ox = 8; oy = -27 - 4 * u; } }
    else { const s = t - 0.35, rc = ease(clamp((t - 0.6) / 0.2, 0, 1)); ang = 1.57 + 0.12 * exp(-s * 14) * cos(s * 28); hx = 8; hy = -26 + 2 * exp(-s * 12) + (pal ? 4 : 0); by = 7 - 4 * rc; lean = 4 - rc; hdx = 1; hdy = 2 - rc; f2x = 9; bury = true; trl = s < 0.1 ? 1 : 0; if (pal) { ox = 9; oy = -25; }
      if (pal && t > 0.5) { const q = ukf(PUK, t); rate = 240; lean = q[4]; by = q[5]; f1x = q[6]; f2x = q[7]; f1l = q[8]; f2l = q[9]; hdy = q[10]; tw = q[11]; hpx = q[11]; hdx = 1; ang = q[1]; hx = q[2]; hy = q[3]; two = q[14] > 0.5; if (!two) { ox = q[12]; oy = q[13]; } bury = ang > 1.2 || t >= 1.42; trl = t > 1.34 && t < 1.46 ? 1 : 0; } // hammer raised to the opened sky, then brought down with the great one
      else if (!pal && t > 0.6) { bury = false; trl = 1;
        if (t < 1.2) { const q = (t - 0.6) / 0.12, i = floor(q), u = ease(q - i), d = i % 2 ? -1 : 1; ang = d > 0 ? -2.6 + 3.5 * u : 0.9 - 3.5 * u; lean = 3 + 4 * sin(u * PI); by = 3 + 2 * sin(u * PI); hx = lean + 2 + 8 * cos(ang); hy = -31 + by + 9 * sin(ang); f1x = -9; f2x = 10; hdx = 1; hdy = 1; tw = d * (u * 2 - 1); } // five cuts, alternating
        else if (t < 1.4) { const w = ease((t - 1.2) / 0.2); ang = 0.9 + 1.7 * w; lean = 4 * w; by = 3 + 5 * w; hx = lean + 6 - 14 * w; hy = -24 + by + 4 * w; f1x = -9; f2x = 8; hdx = 1; hdy = 2 * w; tw = -w; trl = 0; } // coiled low for the last one
        else { const u = ease(clamp((t - 1.4) / 0.1, 0, 1)), rc = ease(clamp((t - 1.65) / 0.3, 0, 1)); ang = 2.6 - 4.5 * u + 0.5 * rc; lean = 4 - 6 * u + 2 * rc; by = 8 - 11 * u + 3 * rc; hx = lean - 8 + 14 * u - 2 * rc; hy = -20 + by - 19 * u + 7 * rc; f1x = -9 + 3 * u; f2x = 8; f1l = 3 * u * (1 - rc); hdx = 1; hdy = 2 - 3 * u + rc; tw = -1 + 2 * u; bury = u < 1 && sin(ang) > 0.25; trl = rc < 0.5 ? 1 : 0; } } } }
  if (st === 'burst' && !pal) { rate = 80; two = true; trl = 0; bury = false; spn = null; F = h.face; beh = false; wlK = 1; f1l = f2l = 0; hpx = 0; hdx = 1;
    if (t >= 0.87 && t < 1.11) { const u = (t - 0.87) / 0.24, th = 0.5 - PI * 4 * u, c = cos(th), s = sin(th), ac = abs(c), vw = ac > 0.5 ? 0 : s > 0 ? 1 : 2; F = c >= 0 ? h.face : -h.face; const q = ultAt(th), cp = cos(q[1]), dy = -sin(q[1]) * (c >= 0 ? 1 : -1) + 0.12 * s; spn = { th, sg: h.face * F, dr: -1, sw: 0, vw }; beh = s < 0; by = q[2]; lean = vw ? 0 : 2 * ac; tw = s; hdx = vw ? 0 : 1; hdy = 1; f1x = -2 - 6 * ac; f2x = 2 + 6 * ac; f1l = max(0, s) * 2.5; f2l = max(0, -s) * 2.5; ang = Math.atan2(dy, max(0.2, ac * cp)); hx = lean + 1 + 9 * ac; hy = q[0] + 2 * s; wlK = max(0.26, hypot(ac * cp, dy)); } // two turns: the first low and level, the second on a tilted plane
    else { const k = ukf(UKW, t); ang = k[1] + (t < 0.34 ? sin(t * 70) * 0.012 : 0); hx = k[2]; hy = k[3]; lean = k[4]; by = k[5]; f1x = k[6]; f2x = k[7]; f1l = k[8]; f2l = k[9]; hdy = k[10]; tw = k[11]; bury = t >= 1.4; } }
  if (st === 'dash') { const u = min(1, t / 0.2), e = sin(u * PI); rate = 70; lean = 6 + e; by = 3 + e; hpx = 1; f1x = -10 - e; f1l = 1 + e * 2; f2x = 8; f2l = 2 * (1 - u); hdx = 2; hdy = 2; tw = 1;
    if (pal) { ang = 2.75; hx = -3; hy = -22; ox = lean + 8; oy = -25; } else { ang = 2.95; hx = -4; hy = -20; ox = lean + 5; oy = -22; } if (air) { f1l += 3; f2l += 5; } }
  if (st === 'hurt') { const k = 1 - ease(min(1, t / 0.24)); rate = 50; lean = -2 - 5 * k; by = 1 + 2 * k; hdx = -1 - k; hdy = -1; hpx = -k; tw = -1; ang = -0.9 - 0.5 * k + sin(t * 22) * 0.1; hx = -3 - 2 * k; hy = -32 - 4 * k; f1x = -2 - 2 * k; f1l = 3; f2x = 7; f2l = 4 + 4 * k; ox = 6 + 2 * k; oy = -33 - 2 * k; if (pal) { ox = 5; oy = -29; ang = -1.3 - 0.4 * k; } }
  if (st === 'roll') { rate = 70;
    if (pal) { const u = min(1, t / 0.2), b = sin(u * PI), rc = ease(clamp((t - 0.2) / 0.14, 0, 1)); lean = 5 + 2 * b - 2 * rc; by = 3 + b - rc; f1x = -9; f1l = b * 2; f2x = 8 + 2 * b; f2l = b * 2; ang = 2.6; hx = -4; hy = -21; ox = lean + 9 + 4 * b - 3 * rc; oy = -27 - b; hdx = 1; hdy = 1; tw = 1; } // shield bash
    else { const u = min(1, t / 0.34), ph = min(4, floor(u * 5)), k = ph === 0 ? ease(u * 5) : ph === 4 ? 1 - 0.7 * ease(u * 5 - 4) : 1; const sub = (u * 5 - ph) > 0.5 ? 1 : 0; q4 = ph % 4; pvx = 3; pvy = -16; ty = q4 % 2 ? 6 : q4 ? 2 : 0; ring = [u * PI * 2, 15]; by = 9 * k; lean = 7 * k; f1x = -1 + sub; f1l = (7 + sub) * k; f2x = 5 - sub; f2l = (10 - 2 * sub) * k; hdx = 3; hdy = 4 * k; tw = 1; /* a tight tuck: knees to the chest, chin down, two limb shapes per quarter */ { const wd = [[-5, -7], [-7, 5], [5, 7], [7, -5]][q4]; ang = -2.3 - 0.44 * k - q4 * PI / 2; if (q4) { hx = pvx + wd[0]; hy = pvy + wd[1]; } else { hx = 6 - 8 * k; hy = -17 - 8 * k; } wlK = 1 - 0.22 * k; } ox = 7; oy = -16; snap = ph > 0 && ph < 4; } }
  if (skl === 'virvel') { rate = 90; two = true; trl = 1; const sf = h.sf || h.face, V = VIRV; /* the whirl: coil, a low pass, a level pass, a rising pass, and the last turn falls into the ground ahead */
    if (t < V.end) { const th = spinAng(t), q = virvAt(th), c = cos(th), s = sin(th), ac = abs(c), cp = cos(q[1]), sn = sin(q[1]), w = ease(min(1, t / V.coil)), sp = t >= V.coil ? 1 : 0, vw = !sp || ac > 0.5 ? 0 : s > 0 ? 1 : 2, fin = th > 14.14 ? ease(clamp((th - 15.7) / 3.15, 0, 1)) : 0;
      F = c >= 0 || !sp ? sf : -sf; spn = { th, sg: sf * F, sw: sp ? th + 2.7 : 0, vw, r: 54, hf: virvAt }; beh = s < 0; by = sp ? q[2] : 3 + (q[2] - 3) * w; lean = vw ? 0 : sp ? 2.5 * ac + 4 * fin : -3 * w; tw = s; hdx = vw ? 0 : 1; hdy = 1; f1x = -2 - (6 + 2 * fin) * ac; f2x = 2 + (6 + 3 * fin) * ac; f1l = max(0, s) * 2.5; f2l = max(0, -s) * 2.5;
      ang = Math.atan2(-sn, max(0.02, (sp ? ac : c) * cp)) + 0.14 * s * cp; hx = lean + 1 + 9 * (sp ? ac : c); hy = (sp ? q[0] : -24 + (q[0] + 24) * w) + 2 * s; wlK = max(0.26, hypot(ac * cp, sn)); trl = 0; bury = fin > 0.9; if (!sp) { tw = -w; hpx = -w; } }

    else { const s = t - V.end, e = ease(clamp((s - 0.1) / 0.12, 0, 1)), bo = exp(-s * 14) * cos(s * 28); by = 7 - 3 * e + 1.5 * bo; lean = 6.5 - 3 * e; f1x = -10 + e; f2x = 11 - 2 * e; hdx = 1; hdy = 2 - e; tw = 1 - e; hpx = 1; ang = 0.44 + 0.08 * bo - 0.5 * e; hx = lean + 9 - e; hy = -19 + by - 7 + 0 * e - 3 * e; bury = e < 0.6; } } // the planted stop: the blade bites the ground ahead of his front foot, the pose is held a beat, then it is drawn out


  if (skl === 'fall') { rate = 90; two = true; trl = 0; hdx = 1; /* the dive: a rising cut as he springs, the blade wheels back over the head, a falling cleave comes down in front (the same angles the hit is tested on: WDIVE) */
    if (h.vy <= 20 && !(h.onG && t > 0.12)) { const e = ease(clamp((t - 0.04) / 0.12, 0, 1)), w = ease(clamp(t / 0.04, 0, 1)), tv = ease(clamp((t - 0.16) / 0.1, 0, 1)); ang = 1.0 + 0.15 * w * (1 - e) - 3.3 * e - 0.3 * tv; lean = 5 - 8 * e - tv; by = 6 * (1 - e) - 3 * e; f1x = -7 + 3 * e; f1l = 7 * e + 2 * tv; f2x = 7 - 3 * e; f2l = 4 * e + 7 * tv; hdy = 1 - 2 * e; tw = 1 - 2 * e; hpx = -e; }
    else { const e = ease(clamp((h.vy - 20) / 200, 0, 1)); ang = -2.6 + 3.9 * e; lean = -4 + 11 * e; by = -3 + 6 * e; f1x = -3 - 6 * e; f1l = 9 + 1 * e; f2x = 3 + 3 * e; f2l = 11 - 7 * e; hdy = -1 + 3 * e; tw = -1 + 2 * e; hpx = e; }
    hx = lean + 2 + 8 * cos(ang); hy = -31 + by + 9 * sin(ang); }
  if (dead) { hdx = -1;
    if (t < 0.42) { const a = ease(min(1, t / 0.1)), b = ease(clamp((t - 0.16) / 0.24, 0, 1)); rate = 34; lean = -5 * a - 2 * b; by = 2 * a + 9 * b; hdx = -1 - a; hdy = -a + 2 * b; f1x = -3 - 3 * b; f2x = 6 + 2 * b; f2l = 4 * a * (1 - b); ang = -1.0 + 1.45 * b; hx = -2 + 7 * b; hy = -36 + 19 * b; ox = 6 - 2 * b; oy = -33 + 14 * b; hpx = -b; }
    else { const s = t - 0.42; q4 = 3; pvy = 0; ty = -6 - 4 * exp(-s * 9) * abs(cos(s * 15)); ang = 1.52; hx = -5; hy = -30; f1x = -4; f2x = 5; f2l = 3; lean = -1; ox = 5; oy = -23; } }
  // ── smoothing: every pose value eases toward its target so state changes blend instead of popping ──
  if (!pal && free && !(h.flip > 0) && !pose) two = true; // the greatsword is carried in both hands
  if (two) { ox = hx - cos(ang) * 5; oy = hy - sin(ang) * 5; }
  { const sk = h.st + (h.st === 'atk' ? h.combo : ''); if (h.bk !== sk) { h.bk = sk; h.bT = h.st === 'atk' ? 0.05 : 0.12; } if (h.bT > 0) { h.bT -= dtd; if (!snap) rate = min(rate, h.st === 'idle' || h.st === 'run' || h.st === 'hurt' ? 15 : h.st === 'atk' ? 60 : 32); } }
  const tg = { by, lean, hpx, hx, hy, ang, f1x, f1l, f2x, f2l, ox, oy, tw }; let v = h.vp; if (!v || snap || h.pq !== q4) v = h.vp = tg; else { const k = 1 - exp(-rate * dtd); for (const q in tg) { let d = tg[q] - v[q]; if (q === 'ang') { d = ((d + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI; if ((h.st === 'idle' || h.st === 'run') && !q4) { const w = a => ((a - PI / 2) % (PI * 2) - PI * 2) % (PI * 2) + PI / 2, a0 = w(v.ang), a1 = w(tg.ang); if (abs(a1 - a0) > 0.02) d = a1 - a0; } } v[q] += d * k; } } h.pq = q4;
  const BY = round(v.by), LEAN = round(v.lean), hipX = round(v.hpx), hipY = -19 + BY, shX = hipX + LEAN, shY = hipY - 15 + chy, TW = round(clamp(v.tw, -1, 1)), hX = shX + round(hdx), hY = shY + round(hdy), msx = shX - 2 - TW, msy = shY + 4;
  let HX = v.hx, HY = v.hy, OX = v.ox, OY = v.oy, ANG = v.ang;
  { const dx = HX - msx, dy = HY - msy, d = hypot(dx, dy); if (d > 14) { HX = msx + dx / d * 14; HY = msy + dy / d * 14; } HX = round(HX); HY = round(HY); } // the hand never leaves the arm
  { const sx = shX + 3 + TW, dx = OX - sx, dy = OY - msy, d = hypot(dx, dy); if (d > 14) { OX = sx + dx / d * 14; OY = msy + dy / d * 14; } OX = round(OX); OY = round(OY); }
  // weapon: length, burying, and the ground stops the swing instead of swallowing the blade
  const noW = pal && h.hamOut && !(st === 'atk' || st === 'heavy' || st === 'burst' || ck === 'bolt'), grounded = h.onG && !q4;
  let wl = WL * wlK, cut = 1e9;
  if (grounded && !nsP && sin(ANG) > 0.05) { const lim = (pal ? -12 : 1) - HY, sa = sin(ANG); if (bury) { if (pal) wl = clamp(lim / sa, 10, wl); else cut = clamp((lim + 2) / sa, 14, wl); } else if (sa * wl > lim) { const a = Math.asin(clamp(lim / wl, -1, 1)); ANG = cos(ANG) >= 0 ? a : PI - a; } }
  { const c = cos(ANG), s = sin(ANG), r = v => { const x = v[0] - pvx, y = v[1] - pvy; return q4 === 1 ? [pvx - y, pvy + x] : q4 === 2 ? [pvx - x, pvy - y] : q4 === 3 ? [pvx + y, pvy - x] : v; }, a = r([shX - 5, shY + 2]), b0 = r([HX + c * 12, HY + s * 12]), b1 = r([HX + c * wl, HY + s * wl]);
    h.cax = a[0] * F * h.face; h.cay = a[1] + ty; if (spn) h.cax = 0; h.bw = [h.x + F * b0[0], h.y + b0[1] + ty, h.x + F * b1[0], h.y + b1[1] + ty]; }
  // weapon trail samples (world space)
  if (dtd > 0) { if (q4 || dead || noW || spn) { if (h.tr) h.tr.length = 0; } else { const pv = h.tpc && time - h.tpT < 0.2 && abs(h.tpc[0] - h.x) < 120 ? h.tpc : null, tip = [h.x + F * (HX + cos(ANG) * wl), h.y + HY + sin(ANG) * wl], sp = (h.tpT = time, pv) ? hypot(tip[0] - pv[0], tip[1] - pv[1]) / dtd : 0; h.tpc = tip; { const tg = pv && dtd > 0 ? clamp(-(tip[0] - pv[0]) / dtd * F / 240, -2.2, 2.2) : 0; h.fv = (h.fv || 0) + ((tg - (h.fw || 0)) * 120 - (h.fv || 0) * 10) * dtd; h.fw = clamp((h.fw || 0) + h.fv * dtd, -2.4, 2.4); if (!(h.fw === h.fw && h.fv === h.fv && abs(h.fv) < 1e4)) h.fw = h.fv = 0; }
      { const rl = formOn ? 1 : h.rl || 0; trailPush(h, F, HX, HY, ANG, pal ? wl - 5 : wl * (0.68 - (formOn ? 0.08 : 0.24 * rl)), pal ? wl + 8 : min(wl, cut), (trl ? 0.12 : 0.11) + (formOn ? 0.03 : 0.07 * rl), pal ? (trl || 0) * (0.55 + 0.45 * rl) : max(trl, clamp(sp / 400, 0, 0.4)) * (0.5 + 0.6 * rl), dtd); } } }
  // the drawn weapon: the nearest of 64 baked directions (lifted a step if that would put it through the floor); hands and effects follow the drawn one
  let AI = wIdx(ANG); if (grounded && !bury && !nsP) { const lim = (pal ? -12 : 1) - HY; for (let i = 0; i < 4 && WDIR[AI][2] * wl > lim + 1.5; i++) AI = (AI + (WDIR[AI][1] >= 0 ? 63 : 1)) % 64; }
  ANG = WDIR[AI][0]; const cAng = WDIR[AI][1], sAng = WDIR[AI][2], yCut = cut < 1e8 ? 2 - HY + HY : 1e9, fz = abs(cAng) > abs(sAng) ? 1 : 0; if (pal && bury && grounded && sAng > 0.05) wl = clamp((-12 - HY) / sAng, 10, WL * wlK);
  if (two && !noW) { const sx = shX + 3 + TW; let bt = -5; if (pal) { let bd = 1e9; for (const tt of [8, 6, 5, -5]) { const d = hypot(HX + cAng * tt - sx, HY + sAng * tt - msy); if (d < bd) { bd = d; bt = tt; } if (d <= 14.5) break; } } OX = HX + round(cAng * bt); OY = HY + round(sAng * bt); }
  { const r = (x, y) => { x -= pvx; y -= pvy; const v = q4 === 1 ? [pvx - y, pvy + x] : q4 === 2 ? [pvx - x, pvy - y] : q4 === 3 ? [pvx + y, pvy - x] : [pvx + x, pvy + y]; return [h.x + F * v[0], h.y + v[1] + ty]; }; h.hand = r(HX, HY); h.tp = r(HX + round(cAng * wl), HY + round(sAng * wl)); }
  const blink = h.inv > 0 && st !== 'roll' && st !== 'dash' && !dead && st !== 'burst' && st !== 'skill' && !(st === 'hurt' && t < 0.12) && floor(time * 15) % 2;
  rim = blink ? (pal ? '#ffe690' : '#ff6aa0') : rim0;
  const flashW = (st === 'hurt' && t < 0.06 || wIn > 0.8 && wIn < 0.9) && !(typeof fxhd === 'function' && fxhd()); if (flashW) WH = true;
  if (!BO) { const sy = h.onG ? Y : GY, w = round(clamp(26 - (sy - Y) / 5, 8, 26)); R(X - (w >> 1), sy, w, 1, 'rgba(0,0,0,0.5)'); R(X - (w >> 1) + 2, sy + 1, w - 4, 1, 'rgba(0,0,0,0.4)'); }
  if (pal && !dead && !(WH || BO)) { const gyS = h.onG ? Y : Y + (GY - h.y), af = h.onG ? 1 : clamp(1 - (GY - h.y) / 90, 0.25, 1), sl = formOn ? 1 : min(1, h.rl || 0), ac2 = st === "atk" || st === "heavy" || st === "burst" ? 1 : 0, a = (0.3 + 0.4 * sl + 0.3 * ac2 + 0.06 * sin(time * 3)) * af, rot = time * 0.5, rx = 19 + 3 * sl + 2 * ac2, ry = 5, S = h.sgl || (h.sgl = []);
    g.globalCompositeOperation = 'lighter';
    if (h.onG && (!S.length || abs(S[S.length - 1].x - h.x) > 26)) S.push({ x: h.x, y: h.y, t: 0 });
    for (let i = S.length - 1; i >= 0; i--) { const m = S[i]; m.t += dtd; if (m.t > 0.7 || S.length - i > 3) { S.splice(i, 1); continue; } if (abs(m.x - h.x) < 14) continue; g.globalAlpha = 0.5 * (1 - m.t / 0.7); for (let j = 0; j < 6; j++) { const an = j / 6 * PI * 2 + 0.3; R(round(X + m.x - h.x + cos(an) * 17) - 1, round(Y + m.y - h.y + sin(an) * 4), 3, 1, '#c88a1c'); } }
    g.globalAlpha = min(1, a);
    { let pw = 0; for (let dy = -ry; dy <= ry; dy++) { const hw = round(rx * sqrt(1 - (dy / (ry + 0.5)) ** 2)), nw = dy < 0 ? pw : round(rx * sqrt(max(0, 1 - ((dy + 1) / (ry + 0.5)) ** 2))), w = max(1, hw - (dy === -ry || dy === ry ? 0 : nw) + 1); if (dy === -ry || dy === ry) R(X - hw, gyS + dy, hw * 2 + 1, 1, '#c88a1c'); else { R(X - hw, gyS + dy, w, 1, '#c88a1c'); R(X + hw - w + 1, gyS + dy, w, 1, '#c88a1c'); } pw = hw; } }
    for (let i = 0; i < 6; i++) { const an = i / 6 * PI * 2 + rot, x = round(X + cos(an) * rx), y = round(gyS + sin(an) * ry); R(x - 1, y, 3, 1, '#fff6d0'); if (sl > 0.3) R(x, y - 1, 1, 2, '#ffd870'); }
    for (let i = 0; i < 6; i++) { const an = i / 6 * PI * 2 - rot * 1.6; R(round(X + cos(an) * rx * 0.58) - 1, round(gyS + sin(an) * ry * 0.58), 3, 1, '#ffd870'); }
    for (let i = 0; i < 4; i++) { const an = i / 4 * PI * 2 + rot; R(round(X + cos(an) * rx * 0.8) - 1, round(gyS + sin(an) * ry * 0.8), 3, 1, '#fff6d0'); }
    R(X - 2, gyS, 5, 1, '#ffffff'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (h.onG) glow(X, gyS - 5, 15 + ac2 * 4, 'rgba(255,214,120,0.9)', 0.1 + 0.16 * sl + 0.1 * ac2);
    const act = st === 'atk' || st === 'heavy' || st === 'burst' || st === 'roll' ? 1 : 0, pu = 0.5 + 0.5 * sin(time * 3); glow(X, Y - 24, 30 + pu * 4 + act * 8 + wb * 12, 'rgba(255,220,130,0.9)', 0.1 + pu * 0.03 + act * 0.1 + wb * 0.14); }
  if (!(WH || BO) && (h.gh && h.gh.length || st === 'dash')) { const col = pal ? '#ffe2a0' : wr ? '#e02a6a' : '#b03a8a'; g.globalCompositeOperation = 'lighter';
    if (h.gh) for (const q of h.gh) dashGhost(round(q.x - camX), round(q.y), q.f, max(0, q.l / 0.26) ** 1.5 * 0.3, col, pal);
    if (st === 'dash') { const fr = floor(time * 40); for (let i = 0; i < 7; i++) { const r1 = (sin(fr * 12.9 + i * 78.2) * 43758.5) % 1, r2 = (sin(fr * 3.1 + i * 41.7) * 2531.3) % 1, ln = 12 + abs(r2) * 26, yy = Y - 3 - round(abs(r1) * 42), x0 = X - h.face * (6 + abs(r2) * 18); g.globalAlpha = 0.25 + abs(r1) * 0.4; R(h.face > 0 ? x0 - ln : x0, yy, round(ln), 1, i % 3 ? col : '#ffffff'); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  const capeF = h.spA != null && sin(h.spA) > 0.25 || spn && spn.vw === 2; if (!capeF) drawCape(h);
  // paladin in judgement: wings of light sketched behind him, unfurling on the enter beat and folding on the release
  if (pal && !dead && !(WH || BO) && (wb > 0 || wOut > 0)) { const k = formOn ? ease(clamp(wb * 1.6, 0, 1)) : ease(wOut), ac2 = st === 'atk' || st === 'heavy' ? 1 : 0, bt = sin(time * 2.1), wx = X + F * (shX - 5), wy = Y + shY + 5 + round(ty), tq = floor(time * 10);
    const wing = (ox, oy, db, sc, lay) => { const be = -0.3 + 1.35 * k + bt * 0.09 + ac2 * 0.14 + db, bl = 25 * sc * min(1, k * 1.6), bx = -F * cos(be), by2 = -sin(be), x0 = wx + ox, y0 = wy + oy; // an arm bone rising from the shoulder, primaries hanging off it, the longest at the tip
      for (let L2 = 0; L2 < lay; L2++) for (let i = 0; i < 7; i++) { if (lay === 1 && i % 3) continue; const u0 = i / 6, op = ease(clamp(k * 5 - i * 0.55, 0, 1)); if (op <= 0) continue; const th = be - 1.9 + 1.4 * u0 + 0.06 * sin(time * 2.1 - i * 0.6) - (1 - op) * 0.6, ln = (15 + 21 * u0) * sc * op * (1 + ac2 * 0.1), cx = -F * cos(th), cy = -sin(th), hz = abs(cx) > abs(cy), rx = x0 + bx * bl * (0.25 + 0.75 * u0), ry = y0 + by2 * bl * (0.25 + 0.75 * u0);
        for (let j = 0; j < ln; j += 5) { const u = j / ln, w = (u > 0.85 ? 2 : u > 0.6 ? 4 : 5) - L2 * 2, x = round(rx + cx * j), y = round(ry + cy * j + u * u * 4); if (w < 1 || L2 === 2 && (u < 0.4 || i < 4)) continue; const c = L2 === 0 ? '#b86a10' : L2 === 1 ? '#ffd058' : '#ffffff'; if (hz) R(x - 2, y - (w >> 1), 5, w, c); else R(x - (w >> 1), y - 2, w, 5, c); } }
      if (lay > 1) for (let j = 0; j < 4; j++) { const x = round(x0 + bx * bl * j / 3.4), y = round(y0 + by2 * bl * j / 3.4); R(x - 3, y - 3, 7, 7, '#b86a10'); R(x - 2, y - 2, 4, 4, '#fff6d0'); } };
    g.globalAlpha = 0.5 * min(1, k * 2); wing(F * 6, -2, 0.22, 0.82, 1); g.globalAlpha = 0.94 * min(1, k * 2); wing(0, 0, 0, 1, 3);
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const u = (time * 0.35 + i * 0.27) % 1, x = round(wx - F * (10 + i * 9 + sin(time * 2 + i) * 3)), y = round(wy - 30 + u * 46 + i * 3); g.globalAlpha = (1 - u) * k; R(x, y, 2, 1, '#ffffff'); R(x + ((tq + i) & 1), y + 1, 1, 1, '#ffd870'); } // feather-motes drifting down
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }



  trailDraw(h, pal ? ['#c88a1c', '#ffd870', wr ? '#ffffff' : '#fff6d0'] : wr ? ['#8a1a58', '#ff5a94', '#ffffff'] : ['#5a1470', '#e02a6a', '#ffb0d0']);
  g.save(); g.translate(X, Y + round(ty)); g.scale(F, 1); if (q4) { const m = QM[q4]; g.translate(pvx, pvy); g.transform(m[0], m[1], m[2], m[3], 0, 0); g.translate(-pvx, -pvy); }
  const pF = { ...p, 5: p[3], 4: p[2], 3: p[2], 2: p[1], r: p[1], g: p.d }, PR = { ...p, r: rim };
  const leg = (ox2, fx, fl, far) => { const ax = hipX + ox2, ay = hipY, b2 = -round(fl) - 4; let bx = round(fx); { const dy = b2 - ay, mx = sqrt(max(1, 17.6 * 17.6 - dy * dy)); bx = round(clamp(bx, ax - mx, ax + mx)); }
    const kn = ik(ax, ay, bx, b2, 9, 9, -1), kx = round(kn[0]), ky = round(kn[1]), fy = b2 + 4;
    if (!far) { seg(ax, ay, kx, ky, p.o, 7); seg(kx, ky, bx, b2, p.o, 6); }
    seg(ax, ay, kx, ky, far ? p[1] : p[2], 5); seg(kx, ky, bx, b2, far ? p[1] : p[3], 4);
    if (!far) { seg(ax + 1, ay, kx + 1, ky, p[3], 2); seg(kx + 1, ky + 1, bx + 1, b2, p[4]); seg(kx - 2, ky + 1, bx - 2, b2, rim); R(round((kx + bx) / 2) - 2, round((ky + b2) / 2), 4, 1, pal ? p.g : p[1]); }
    spr(KNEE, kx - 3, ky - 3, far ? pF : p); if (!far) { if (wb > 0.5 && !pal) { R(kx + 2, ky - 4, 2, 2, p.o); R(kx + 3, ky - 5, 1, 1, p[5]); } }
    spr(BOOT, bx - 3, fy - 6, far ? pF : PR); };
  const arm = (sx, sy, tx, ty2, far, lv2) => { const e = ik(sx, sy, tx, ty2, 7, 7.5, 1), ex = round(e[0]), ey = round(e[1]);
    if (!far) { seg(sx, sy, ex, ey, p.o, 6); seg(ex, ey, tx, ty2, p.o, 6); }
    seg(sx, sy, ex, ey, far ? p[1] : p[2], 4); seg(ex, ey, tx, ty2, far ? p[2] : p[3], 4); if (!far) { seg(ex, ey - 1, tx, ty2 - 1, p[4]); spr(ELBW, ex - 2, ey - 2, p); if (wb > 0.5 && !pal) { R(ex - 3, ey - 3, 2, 2, p.o); R(ex - 4, ey - 4, 1, 1, p[5]); } }
    spr(FIST[lv2 ? 1 : 0], tx - 3, ty2 - 3, far ? pF : p); };
  const rowX = r => hipX + round(LEAN * (1 - r / 14)), rowY = r => hipY - 14 + r + (r < 7 ? chy : 0);
  const wCol = pal ? '#ffe9a8' : wr ? '#ff5a94' : '#d05a9a', lvl = formOn ? 1 : clamp((h.rl || 0) + (h.surge > 0 ? h.surge * 0.5 : 0) + (h.flare > 0 ? h.flare * 0.6 : 0), 0, 1.2), beat = lvl > 0.95 && !formOn ? max(0, sin(time * 7.5)) ** 4 + 0.5 * max(0, sin(time * 7.5 - 1.1)) ** 6 : 0,
    lvC = st === 'heavy' ? max(lvl, [0.45, 0.8, 1.05][h.cl || 0] * min(1, t / 0.3)) : lvl, drift = h.fw || 0, vw = spn && !pal ? spn.vw || 0 : 0,
    fk = pal ? 0 : (wr ? (9 + h.stream * 2 + (trl ? 2 : 0)) * (1.2 - 0.2 * wb) : max(3.2, min(17, 1 + lvC * lvC * 12))) * (1 + min(1, abs(drift)) * 0.3);
  const weapon = () => { if (noW) return; if (pal) hammerI(HX, HY, AI, wl, wr, formOn ? 0 : min(1, lvC), beat, drift); else blade(HX, HY, AI, wl, wr, fk, yCut, drift, wr ? 1 : min(1, lvC), beat); };
  const wBack = !beh && cAng < 0.25 && sAng < 0.2 && !q4; // carried over the shoulder: the weapon passes behind the helm
  // whirlwind: the far half of the blade's ring, then the blade itself when it is on the far side
  // the wake of a turning blade: one tilted ribbon round him, thick and white-edged at the blade, ragged and breaking toward its tail; its far half is drawn behind him, its near half in front
  const spinRing = front => { if (!spn || WH || BO || spn.sw != null && spn.sw < 0.5) return; const C3 = pal ? UXP : wr ? ['#16041f', '#8a1a58', '#ff5a94', '#ffd0e4'] : UXD, d = spn.dr || 1, r = spn.r || WL - 6, span = min(spn.sw == null ? 4.2 : spn.sw, 4.2), n = Math.ceil(span * r / 2);
    for (let i = 0; i <= n; i++) { const k = i / n, a = spn.th - span * k * d, s = sin(a); if ((s >= 0) !== front) continue; const s4 = i >> 2; if (k > 0.5 && hash(s4, 3) < (k - 0.5) * 1.7) continue;
      const th = max(1, 10 * (1 - k) ** 0.8 * (0.75 + 0.5 * hash(s4, 5))), c = cos(a) * spn.sg;
      const hq = spn.hf ? spn.hf(a) : null, rk = hq ? cos(hq[1]) : 1, y0 = hq ? hq[0] : -29 + BY + (spn.y || 0); for (let rr = -1.5; rr <= th + 1; rr += 1.5) { const rad = r - rr, v = rr / th, py = round(y0 - (hq ? sin(hq[1]) * rad : 0) + s * rad * rk * (spn.op || 0.2) - c * 3); if (hq && py > 0) continue; R(round(1 + c * rad * rk), py, 2, 2, rr < 0 || rr > th ? C3[0] : k < 0.12 && v < 0.5 ? '#ffffff' : v < 0.3 ? C3[3] : v < 0.65 ? C3[2] : C3[1]); } } };
  const spinRingOld = front => { if (!spn || WH || BO || spn.sw != null && spn.sw < 0.5) return; const C3 = pal ? ['#a06a10', '#f0b030', '#ffe690'] : wr ? ['#8a1a58', '#ff5a94', '#ffd0e4'] : ['#5a1c8a', '#d02a5a', '#ff9ac0'], d = spn.dr || 1, N = 20, tq = floor(time * 10); // the blade's wake: a layered ribbon round the ellipse, breaking up at the tail, dark flame streaming off it
    for (let i = 0; i < N; i++) { const da = i * 0.115; if (spn.sw != null && da > spn.sw) break; const a = spn.th - da * d, s = sin(a); if ((s >= 0) !== front) continue; if (i > 12 && (i + tq) % 3 === 0) continue;
      const f = 1 - i / N, x = round(1 + cos(a) * spn.sg * (spn.r || 50)), y = round(-29 + BY + s * 7), hgt = round(1 + 6 * f); R(x - 3, y - (hgt >> 1) - 1, 7, hgt + 2, C3[0]); if (hgt > 2) R(x - 3, y - (hgt >> 1), 7, hgt, C3[1]); if (i < 8) R(x - 3, y, 7, hgt > 4 ? 2 : 1, i < 3 ? '#ffffff' : C3[2]);
      if (i % 3 === 1 && f > 0.3) { const fh = 2 + ((i * 7 + tq) % 4); R(x, y - (hgt >> 1) - 1 - fh, 2, fh, C3[0]); R(x, y - (hgt >> 1) - fh + 1, 1, max(1, fh - 2), C3[1]); } } };
  spinRing(false);

  leg(-2 - TW, v.f1x, v.f1l, true);
  if (beh) { weapon(); arm(msx, msy, HX, HY, true, fz); }
  // torso: a shaded plate sprite sheared from hip to shoulder; the chest rows lift with the breath
  { const S = TORSO[pal ? 1 : 0], ty0 = hipY - 14; for (const q of S) { const r = q[1], x = rowX(r) - 6 + q[0]; if (r >= 7) R(x, ty0 + r, q[2], 1, p[q[3]]); if (r <= 7 && (r < 7 || chy)) R(x, ty0 + r + chy, q[2], 1, p[q[3]]); }
    for (let r = 2; r < 10; r++) R(rowX(r) - (r < 3 || r > 7 ? 5 : 6), rowY(r), 1, 1, rim);
    if (vw === 2) { const C = CAPEC[wr ? 2 : 0]; for (let r = 1; r < 14; r++) R(rowX(r) - 5, rowY(r), 11, 1, C[r % 4 === 1 ? 3 : r % 2 ? 2 : 1]); } }
  leg(2 + TW, v.f2x, v.f2l, false);
  // tasset over the near thigh, then the cloth hanging from the belt (ivory tabard / crimson rag) swaying with the stride
  R(hipX - 4, hipY - 1, 8, 8, p.o); R(hipX - 3, hipY - 1, 6, 6, p[2]); R(hipX - 3, hipY - 1, 6, 1, p[4]); R(hipX, hipY, 3, 3, p[3]); R(hipX - 3, hipY + 4, 6, 1, p.g); R(hipX - 3, hipY, 1, 4, rim); R(hipX - 2, hipY + 6, 4, 1, p[1]);
  { const sw = clamp(-h.vx * F / 34, -5, 5) + sin(time * 2.3) * 0.8 + (st === 'run' ? sin(h.ph + 1) * 1.8 : 0) + (air ? clamp(-h.vy / 90, -3, 3) : 0) + (spn ? 5 * cos(spn.th - 2.1 * (spn.dr || 1)) * spn.sg : 0), n = pal ? 10 : 12; for (let j = 0; j < n; j++) { const u = j / (n - 1), x = hipX + 3 + round(sw * u * u + sin(time * 5.5 - j * 0.7) * u * (0.5 + h.stream * 1.2)), y = hipY + 1 + j; if (y > -1) break;
      if (pal) { const o = j > n - 3 ? j - n + 3 : 0, w = 5 - o * 2; R(x - 1 + o, y, w + 2, 1, p.o); R(x + o, y, w, 1, j === n - 3 ? p.g : p.i); if (w > 2) { R(x + o, y, 1, 1, p.j); R(x + o + w - 1, y, 1, 1, p.I); } if (j > 2 && j < 8) R(x + 2, y, 1, 1, p.b); if (j === 4 || j === 5) R(x + 1, y, 3, 1, p.b); }
      else { const w = j > 9 ? 2 + (j & 1) : 4; R(x - 1, y, w + 2, 1, p.o); R(x, y, w, 1, p.c); R(x, y, 1, 1, p.n); if (w > 3) R(x + 3, y, 1, 1, p.C); if (j === 5 || j === 8) R(x + 1, y, 2, 1, p.n); } } }
  if (wBack) weapon();
  // crest: horsehair tail (warrior) / plume (paladin) trailing the head, reacting to speed and falls
  if (vw !== 1) { const n = pal ? 8 : 10, px = hX - (pal ? 3 : vw ? 0 : 5), py = hY - (pal ? 11 : 9), C3 = pal ? [p.n, p.b, p.B] : [p.n, p.c, p.C]; let lx = px, ly = py;
    for (let i = 0; i < n; i++) { const yy = py + round(sin(time * 8 - i * 0.75) * (0.5 + h.stream * 1.1) * min(1, i / 3) + i * i * (0.12 - h.stream * 0.055) - (air ? clamp(h.vy / 90, -2, 4) * i * 0.3 : 0)); R(px - i - 1, yy - 1, 3, 4, p.o); R(px - i, yy, 2, 2, C3[i % 3 === 1 ? 1 : 2]); R(px - i, yy + 1, 2, 1, C3[0]); lx = px - i; ly = yy; }
    if (wr && !pal && !(WH || BO)) R(lx - 1, ly - 1, 2, 2, sin(time * 15) > 0 ? '#ffb0d0' : '#e02a6a'); }
  if (vw) spr(vw > 1 ? HELMB : HELMF, hX - 6, hY - 12, { ...p, r: rim }); else spr(HELM[pal ? 1 : wr ? 2 : 0], hX - (pal ? 6 : 8), hY - 12, { ...p, r: rim });
  if (!pal && !vw) { R(hX - 6, hY - 8, 1, 6, rim); if (wOut > 0 && !formOn && !(WH || BO)) R(hX + 1, hY - 5, 4, 1, sin(time * 20) > 0 ? '#ffb0d0' : p.e); }
  if (!(WH || BO) && !dead) { const bl = !wr && sin(time * 0.9 + h.id) > 0.985; if (bl) R(hX - (pal ? 3 : 0), hY - 7 + (pal ? 0 : 2), 8, 1, p.k); else glow(hX + (pal ? 2 : 3), hY - (pal ? 7 : 5), wr ? 10 : 7, wr ? (pal ? 'rgba(255,255,220,0.9)' : 'rgba(255,60,140,0.9)') : pal ? 'rgba(255,215,110,0.9)' : 'rgba(255,50,100,0.9)', (wr ? 0.6 : 0.4) + 0.08 * br);
    if (wr && !pal) { const fl = floor(time * 14); R(hX + 6, hY - 6 - (fl & 1), 1, 2, '#e02a6a'); R(hX + 3, hY - 6 - ((fl >> 1) & 1), 1, 2, '#ffb0d0'); } } // eyes: a blink now and then; in wrath they burn



  // off arm (+ kite shield for the paladin)
  if (!beh) arm(shX + 3 + TW, msy, OX, OY, true, two && fz);
  if (pal) { const slg = two && !noW, sx = (slg ? round((shX + 3 + TW + OX) / 2) : OX) - 5, sy = (slg ? round((msy + OY) / 2) + 2 : OY) - 11, fl = max(h.blk > 0 ? 1 : 0, h.guard > 0 ? 0.8 : 0, st === 'atk' && MV(h).ty === 'shd' && t < MV(h).act[1] + 0.06 ? 0.6 : 0, st === 'burst' && t > 0.68 && t < 1.0 ? 1 : 0); spr(SHLD, sx, sy, p); R(sx + 1, sy + 2, 1, 11, rim); { const bq = floor((sin(time * 2.6 + 1) * 0.5 + 0.5) * 2.99), rc = ['#c88a1c', '#ffd870', '#fff6d0'][bq]; R(sx + 6, sy + 5, 1, 8, rc); R(sx + 4, sy + 7, 5, 1, rc); R(sx + 2, sy + 3, 1, 1, p.G); R(sx + 10, sy + 3, 1, 1, p.g); R(sx + 3, sy + 15, 1, 1, p.G); R(sx + 9, sy + 15, 1, 1, p.g); }
    if (!(WH || BO)) { if (fl || lvl > 0.5) glow(sx + 6, sy + 8, 10 + fl * 10, 'rgba(255,225,140,0.9)', 0.12 + fl * 0.45); if (fl) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = fl; R(sx + 4, sy + 4, 5, 5, '#ffd870'); R(sx + 6, sy + 2, 1, 14, '#ffffff'); R(sx + 2, sy + 6, 9, 1, '#fff6d0'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (st === 'roll' || st === 'cast' && ck === 'bolt') glow(sx + 6, sy + 8, 15, 'rgba(255,225,140,0.9)', 0.35); } }
  else if (st === 'cast' && t > 0.1 && !(WH || BO)) { glow(OX + 3, OY, 10, 'rgba(220,50,120,0.9)', 0.6); R(OX + 3, OY - 3, 1, 7, '#ffb0d0'); R(OX, OY, 7, 1, '#ffb0d0'); R(OX + 2, OY - 1, 3, 3, '#ffffff'); }
  if (!beh && !wBack) { weapon(); if (two && !noW) spr(FIST[fz], OX - 3, OY - 3, pF); }
  // main arm, pauldron (in wrath it grows spines)
  if (!beh) arm(msx, msy, HX, HY, false, fz);
  if (pal) { const fx = shX - 8 - TW; R(fx + 1, shY - 3, 4, 3, '#2a2420'); R(fx + 5, shY - 4, 4, 3, '#3a322c'); R(fx + 9, shY - 3, 4, 3, '#2a2420'); R(fx + 3, shY - 4, 1, 1, '#6a5c4c'); R(fx + 7, shY - 5, 1, 1, '#6a5c4c'); R(fx + 11, shY - 4, 1, 1, '#6a5c4c'); spr(PAUL[1], fx, shY - 1, { ...p, r: rim }); R(fx, shY + 1, 1, 4, rim); }
  else { if (vw) sprM(PAUL[0], shX + 12, shY - 4, { ...p, r: rim }); spr(PAUL[0], shX - 9 - TW - (vw ? 3 : 0), shY - 4, { ...p, r: rim }); R(shX - 9 - TW, shY + 1, 1, 3, rim); R(shX - 8 - TW, shY - 4, 1, 2, rim);
    if (wb > 0) { const l = round(5 * wb); seg(shX - 4 - TW, shY - 1, shX - 5 - TW, shY - 1 - l, p.o, 3); seg(shX - 4 - TW, shY - 1, shX - 5 - TW, shY - 1 - l, p[4]); seg(shX - 8 - TW, shY + 2, shX - 9 - l - TW, shY, p.o, 3); seg(shX - 8 - TW, shY + 2, shX - 8 - l - TW, shY, p[4]); seg(rowX(5) - 6, rowY(5), rowX(5) - 6 - l, rowY(5) - 2, p.o, 2); seg(rowX(8) - 5, rowY(8), rowX(8) - 4 - l, rowY(8) - 1, p.o, 2); } }
  spinRing(true);
  // skill and form effects in the hero's own space
  if (!(WH || BO)) { g.globalCompositeOperation = 'lighter';
    if (0) { CRACKS.forEach(([r, dx], i) => { const fl = sin(time * 18 + i * 2.3); R(rowX(r) + dx, rowY(r), 1, 1, fl > 0.2 ? '#ffd27a' : '#ff5a1a'); if (fl > 0.6) R(rowX(r) + dx - 1, rowY(r), 3, 1, '#7a1a08'); }); R(shX - 5 - TW, shY + 1, 1, 2, '#ff7a3a'); R(shX - 3 - TW, shY + 2, 2, 1, '#ffd27a'); R(hipX, hipY + 1, 1, 2, '#ff7a3a'); }
    if (0) { g.globalCompositeOperation = 'source-over'; R(msx - 1, msy + 5, 1, 2 + (floor(time * 3) & 1), '#8a0a12'); R(hipX + 3, hipY + 7, 1, 2 + (floor(time * 2.3) & 1), '#8a0a12'); R(HX - 1, HY + 3, 1, 1 + (floor(time * 4) & 1), '#b0101a'); g.globalCompositeOperation = 'lighter'; }
    if (ck === 'kast' && (h.skP == null ? t < 0.16 : t >= 0.14 && t < 0.3)) { const f = 1 - (h.skP == null ? t : t - 0.14) / 0.16; for (let i = 0; i < 12; i++) { const a = -2.6 + i * 0.21; g.globalAlpha = 0.5 * f * (0.3 + i / 12); R(msx + cos(a) * 15 - 1, msy + sin(a) * 15 - 1, 3, 3, i > 8 ? '#ffffff' : '#ffe9a8'); } for (let i = 0; i < 3; i++) { g.globalAlpha = 0.6 * f; R(HX + 2, HY - 3 + i * 3, round(10 + 8 * f + i * 3), 1, '#fff6d0'); } }
    if (ck === 'vigd' && (h.skP == null || t >= 0.16)) { const t0 = h.skP == null ? t : t - 0.16, u = clamp(t0 / (h.skP == null ? 0.36 : 0.28), 0, 1), f = sin(u * PI), r = round(8 + 30 * ease(min(1, t0 / 0.14))); g.globalAlpha = 0.7 * f; R(-r, -1, r * 2, 1, '#ffe690'); R(-(r >> 1), -2, r, 1, '#fff6d0'); R(-1, -4, 3, 3, '#ffffff');
      for (let i = 0; i < 7; i++) { const x = round((i - 3) * 9 + sin(i * 5.1) * 3), hgt = round((14 + 22 * abs(sin(i * 2.3 + 1))) * f * (0.6 + 0.4 * sin(time * 20 + i))); g.globalAlpha = 0.34 * f; R(x - 1, -hgt, 3, hgt, '#ffc850'); g.globalAlpha = 0.6 * f; R(x, -hgt - 2, 1, hgt + 2, '#fff6d0'); } }
    if (!formOn && !dead && !noW && !q4 && lvl > 0.4) { const R2 = min(1, lvl), col = pal ? '#ffd060' : '#c0286a', mx = HX + cAng * wl * 0.6; // the weapon's light on the ground beneath it
      if (h.onG) { const w2 = round(8 + 14 * R2 + 4 * beat); g.globalAlpha = 0.25 + 0.5 * (R2 - 0.4) + 0.15 * beat; R(mx - w2, -1, w2 * 2, 1, col); R(mx - (w2 >> 1), -2, w2, 1, col); if (R2 > 0.95) { g.globalAlpha = 0.3 + 0.3 * beat; R(-16, -1, 32, 1, pal ? '#fff6d0' : '#ff6aa0'); } }
      if (R2 > 0.95) { // ready: an aura crackles round the weapon arm, and the weapon's spirit shows itself above it, forming and dissolving
        for (let k = 0; k < 2; k++) if (sin(time * 23 + k * 4) > -0.2) { let px = msx + rnd(-4, 4), py = msy + rnd(-3, 3); for (let j = 0; j < 3; j++) { const u = (j + 1) / 3, nx = msx + (HX - msx) * u + rnd(-4, 4), ny = msy + (HY - msy) * u + rnd(-4, 4); g.globalAlpha = 0.8; seg(px, py, nx, ny, j % 2 ? '#ffffff' : pal ? '#ffe690' : '#e060ff'); px = nx; py = ny; } }
        if (!pal) { const fr = floor(time * 8) % 14, ph = fr < 4 ? fr : fr < 10 ? 3 + (fr & 1) : 13 - fr, ex = round(HX + cAng * wl * 0.62), ey = round(min(HY + sAng * wl * 0.62, HY) - 22), hh = [0, 4, 7, 10, 9][ph], hm = [0, 0, 1, 2, 3][ph];
          if (hh) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
            for (let r = -hh; r <= hh; r++) { const q = abs(r) / hh, hw = round(hm * (1 - q * q)), sx = ex - round(r * 0.45) + (((r * 7 + fr * 3) % 5 + 5) % 5 === 0 ? 1 : 0); R(sx - hw - 1, ey + r, hw * 2 + 3, 1, '#16041f'); if (abs(r) < hh) R(sx - hw, ey + r, hw * 2 + 1, 1, hw > 1 ? '#e02a6a' : '#5a1470'); if (hw >= 1 && abs(r) < hh - 2) R(sx, ey + r, 1, 1, abs(r) < hh * 0.45 ? '#ffffff' : '#ffb0d0'); }
            if (ph >= 3) for (let j = 0; j < 3; j++) { const u = (fr + j * 2) % 4; R(ex + [-6, 5, -3][j] + round(hh * 0.45), ey - hh - 1 - u * 2, u < 2 ? 2 : 1, 2, u < 2 ? '#e02a6a' : '#5a1470'); } g.globalCompositeOperation = 'lighter'; } }
        if (0) { const cyc = (time * 0.55) % 1, a = sin(cyc * PI) ** 0.7, ex = round(HX + cAng * wl * 0.62 + sin(time * 2.1) * 2), ey = round(min(HY + sAng * wl * 0.62, HY) - 17 - 5 * cyc), open = cyc > 0.25 && cyc < 0.8 ? 3 : 1, thr = cyc > 0.7 ? floor(time * 20) % 2 : -1;
          g.globalAlpha = 0.75 * a; for (let r = -open - 1; r <= open + 1; r++) { if ((r & 1) === thr) continue; const hw = 9 - abs(r) * 2 + (abs(r) > open ? -1 : 0); if (hw > 0) R(ex - hw, ey + r, hw * 2 + 1, 1, abs(r) > open ? '#7a1458' : '#e03464'); }
          g.globalAlpha = a; R(ex - 1, ey - open, 2, open * 2 + 1, '#ffffff'); R(ex - 3, ey, 6, 1, '#ffd0e4'); for (let j = 0; j < 3; j++) R(ex - 3 + j * 3 + round(sin(time * 5 + j * 2)), ey + open + 2 + j, 1, 2, '#c0286a'); } } }
    if (h.flare > 0 && !noW && !q4) { const f = h.flare / 0.45, tx = HX + cAng * wl, ty3 = HY + sAng * wl, r = round(4 + 12 * (1 - f)); g.globalAlpha = f; if (!pal) seg(HX + cAng * 9, HY + sAng * 9, tx, ty3, '#ffffff', 2); R(tx - r, ty3, r * 2 + 1, 1, '#ffffff'); R(tx, ty3 - r, 1, r * 2 + 1, '#ffffff'); R(tx - (r >> 1), ty3 - 1, r + 1, 3, wCol); R(tx - 1, ty3 - (r >> 1), 3, r + 1, wCol); } // a stage crossed: the weapon flares
    if (pal && h.catch > 0.1 && free) { g.globalAlpha = (h.catch - 0.1) / 0.12; R(HX - 6, HY, 13, 1, '#ffffff'); R(HX, HY - 6, 1, 13, '#ffffff'); R(HX - 2, HY - 2, 5, 5, '#ffe690'); }
    if (skl === 'fall' && h.vy > 120) { const f = clamp((h.vy - 120) / 200, 0, 1), tx = HX + cAng * wl, ty3 = HY + sAng * wl; for (let i = 0; i < 6; i++) { const x = round(tx - 8 + i * 5 + sin(i * 4.3) * 3 - cAng * 10), ln = round(10 + 18 * abs(sin(i * 2.9 + floor(time * 30)))); g.globalAlpha = 0.4 * f; R(x, ty3 - 26 - ln - i % 3 * 6, 1, ln, i % 2 ? wCol : '#ffffff'); } }
    // charge FX (heavy wind-up / burst raise)
    if (st === 'heavy' && !(h.rel != null && t >= h.rel) || st === 'burst' && t < 0.35) { const ch = min(1.5, t / 0.4), ln = pal ? wl + 6 : wl; g.globalAlpha = 0.35 + 0.5 * ch;
      if (random() < 0.4 + ch * 0.5) { let px = HX + cAng * rnd(10, ln - 4), py = HY + sAng * rnd(10, ln - 4); for (let k = 0; k < 4; k++) { const nx = px + rnd(-9, 9), ny = py + rnd(-9, 7); seg(px, py, nx, ny, k % 2 ? '#ffffff' : wCol); px = nx; py = ny; } }
      const tx = HX + cAng * (ln + 2), ty3 = HY + sAng * (ln + 2), r = round(2 + ch * 10 + sin(time * 50) * 2); R(tx - r, ty3, r * 2 + 1, 1, '#ffffff'); R(tx, ty3 - r, 1, r * 2 + 1, '#ffffff'); R(tx - (r >> 1), ty3 - 1, r + 1, 3, wCol); R(tx - 1, ty3 - (r >> 1), 3, r + 1, wCol); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (wb > 0 && !pal) glow(shX, shY + 8, 12, 'rgba(255,60,140,0.9)', (0.12 + 0.06 * sin(time * 20)) * wb); }
  g.restore(); if (capeF) drawCape(h); if (h.bst && !BO) burstS(h);
  // tumbling: a curved smear follows the roll / flip so the stepped frames read as one motion
  if (ring && !(WH || BO)) { const cx = X + F * pvx, cy = Y + round(ty) + pvy; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) for (let s2 = 0; s2 < 2; s2++) { const a = ring[0] - 1.2 - i * 0.24 + s2 * PI; g.globalAlpha = 0.3 * (1 - i / 9); R(cx + F * cos(a) * ring[1] - 1, cy + sin(a) * ring[1] - 1, 3, 3, i < 3 ? '#ffffff' : wCol); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (wb > 0 && !pal && !(WH || BO)) glow(X, Y - 20, 30, 'rgba(255,60,140,0.8)', (0.1 + 0.04 * sin(time * 20)) * wb);
  if (flashW) WH = false;
}

const HB_W = 200, HB_H = 150, HB_X = 100, HB_Y = 126, HBC = [];
function heroBody(h) { const i = h.slot | 0, e = HBC[i] || (HBC[i] = { c: mk(HB_W, HB_H), t: -1, x: 0, y: 0 }); e.x = round(h.x - camX) - HB_X; e.y = round(h.y) - HB_Y; if (e.t === time && e.h === h) return e; e.t = time; e.h = h;
  const og = g, oc = camX, oh = H0, x = e.c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, HB_W, HB_H); x.translate(0, HB_Y - round(h.y)); g = x; camX = h.x - HB_X;
  try { drawHero(h, true); } finally { g = og; camX = oc; H0 = oh; x.setTransform(1, 0, 0, 1, 0, 0); } return e; }

// ───────────────────────── ultimate shapes ─────────────────────────
/* The big shapes of the ultimates are plain data on the hero (h.ux: kind, place, start time, duration) and drawn here, above the dimmed scene: each has three or four held
   forms that change shape and cool in colour instead of fading. Warrior: slanted, ragged dark flame. Paladin: straight gold lines, rings and crosses. */
function uxPush(h, o) { o.t = time; if (o.ox != null) { o.x = h.x + o.ox; o.y = h.y + o.oy; o.gy = h.onG ? h.y : 1e9; } (h.ux || (h.ux = [])).push(o); if (h.ux.length > 14) h.ux.shift(); }
function ufxH() { const o = []; for (const h of heroes) for (const q of h.ux || []) { const a = time - q.t; if (a >= 0 && a < q.d) o.push({ k: q.k, x: q.x, y: q.y, life: q.d - a, max: q.d }); } return o; } // for the light pass: the live shapes in the old ufx form
const UXT = typeof VY === 'number' ? -VY : 0, UXH = GY - UXT; // top row of the screen in world space, and the height from there to the ground
const UXD = ['#16041f', '#5a1470', '#e02a6a', '#ffb0d0'], UXG = ['#c88a1c', '#ffd870', '#fff6d0'];
// a cut across the whole screen: a white hairline, then it tears open into flame, breaks into shards, and the last slivers lift away
function uxSlash(q, a, u) { const C = UXD, sl = Math.tan(q.a), fr = a < 0.05 ? 0 : u > 0.55 ? 1 : u > 0.28 ? 2 : 3, HL = round(W * 0.7), LN = fr === 0 ? round(HL * a / 0.05) : HL, tq = floor(time * 14), up = fr === 3 ? round((1 - u / 0.28) * 7) : 0;
  const col = (d, th, c, off = 0) => { if (th < 1) return; if (q.v) R(round(q.x + d * sl) - (th >> 1) + off, round(q.y + d), th, 3, c); else R(round(q.x + d), round(q.y + d * sl) - (th >> 1) + off, 3, th, c); };
  for (let d = -LN; d < LN; d += 3) { const e = 1 - (abs(d) / HL) ** 2, i = floor(d / 3), r = hash(i, 5), r2 = hash(i + tq, 9);
    if (fr === 0) { col(d, 2, '#ffffff'); continue; }
    if (fr === 1) { const th = round(24 * e * (0.75 + 0.25 * r)), lick = r2 > 0.7 ? round(7 * e) : 0; col(d, th + 4 + lick, C[0], -(lick >> 1)); col(d, th, C[2]); col(d, round(th * 0.45), C[3]); col(d, max(1, round(th * 0.15)), '#ffffff'); }
    else if (fr === 2) { if (hash(floor(i / 5), 3) < 0.22) continue; const th = round(15 * e * (0.6 + 0.4 * r)), lick = r2 > 0.6 ? round(8 * e) : 0; col(d, th + 4 + lick, C[0], -(lick >> 1)); col(d, th, C[1]); col(d, round(th * 0.4), C[2], -1); }
    else { if (hash(floor(i / 4), 3) < 0.5) continue; const th = round(7 * e * r); col(d, th + 2, C[0], -up); col(d, th, C[1], -up); } } }
// a pillar of dark flame out of the ground: it climbs in a few frames, sways and licks sideways, then thins, loses its core and breaks into rising strands
function uxPillar(q, a, u) { const C = UXD, X = round(q.x), tq = floor(time * 12), top = round(GY - (UXH + 10) * min(1, a / 0.12)), fr = u > 0.45 ? 0 : u > 0.25 ? 1 : 2, Wd = q.w * [1, 0.7, 0.4][fr];
  for (let y = GY; y > top; y -= 3) { const hgt = (GY - y) / UXH, i = floor(y / 3), sway = round((hash(floor(i / 4) + tq, 3) - 0.5) * (3 + 7 * hgt)), w = max(1, round(Wd * (1 - 0.35 * hgt) * (0.8 + 0.4 * hash(i + tq, 7)))), base = y > GY - 12 ? round((12 - (GY - y)) * 1.2) : 0;
    if (fr === 2 && (i + tq) % 4 < 2) continue;
    const tl = (i + tq) % 5 === 0 ? 4 + round(hash(i, tq) * 6) : 0, sd = hash(i, 2) > 0.5 ? 1 : -1, hw = w + base;
    R(X - hw - 2 + sway, y - 3, hw * 2 + 4, 3, C[0]); if (tl) { R(X + sway + (sd > 0 ? hw + 2 : -hw - 2 - tl), y - 6, tl, 3, C[0]); R(X + sway + (sd > 0 ? hw + tl : -hw - tl - 2), y - 9, 2, 3, C[1]); }
    R(X - hw + sway, y - 3, hw * 2, 3, C[1]); if (fr < 2) { const m = round(w * 0.6); R(X - m + sway, y - 3, m * 2, 3, C[2]); } if (fr === 0 && w > 5) { const m = round(w * 0.25); R(X - m + sway, y - 3, m * 2, 3, i % 7 === 0 ? '#ffffff' : C[3]); } } }
// the sky opens: a seam of light widens in three steps into a shaft of straight falling lines under a stepped ring, then closes the same way, cooled to dull gold
function uxSky(q, a, u) { const X = round(q.x), tq = floor(time * 14), st = a < 0.1 ? 0 : a < 0.25 ? 1 : a < 0.45 ? 2 : u < 0.1 ? 0 : u < 0.22 ? 1 : 3, op = [0.06, 0.35, 0.7, 1][st], cool = u < 0.22, y0 = UXT + 26, hw = y => max(2, round((14 + (y - UXT) * 0.17) * op)), E = cool ? '#7a5a20' : UXG[0];
  // a body of light, not a frame: an ordered checker of dull gold, a denser band inside it, a solid core, hard edges; straight streaks fall through it
  for (let y = y0; y < GY; y += 2) { const w = hw(y), m = max(1, round(w * 0.55)), c = max(1, round(w * 0.2)), o = (y >> 1) & 1;
    if (st > 0) { for (let x = -w + o * 2; x < w; x += 4) uxR(X + x, y, 2, 2, '#7a5a20'); for (let x = -m + o; x < m; x += 2) uxR(X + x, y, 1, 2, E); }
    uxR(X - w - 1, y, 2, 2, E); uxR(X + w - 1, y, 2, 2, E); if (st > 1) uxR(X - c, y, c * 2, 2, cool ? UXG[0] : UXG[1]); }
  uxR(X - 1, y0, 3, GY - y0, cool ? UXG[1] : UXG[2]);
  if (st > 0) for (let k = -5; k <= 5; k++) { if (!k) continue; const dx = k * 7; for (let y = y0 + 10 + abs(k) * 12 + (tq * 5 + k * k * 7) % 22; y < GY - 8; y += 22) if (abs(dx) < hw(y) - 2) uxR(X + dx, y, 1, 9, UXG[2]); }
  { const w = round(30 * op); uxR(X - w, y0, w * 2, 2, UXG[1]); uxR(X - round(w * 0.6), y0 + 2, round(w * 1.2), 1, UXG[0]); if (st === 3) { uxR(X - w - 4, y0, 3, 4, UXG[2]); uxR(X + w + 1, y0, 3, 4, UXG[2]); } }
  { const w = hw(GY); uxR(X - w - 4, GY - 2, w * 2 + 8, 2, UXG[1]); if (st === 3) uxR(X - (w >> 1), GY - 3, w, 1, '#ffffff'); } }
// light through the floor: straight pillars stand up one after another outward from the blow, each with a capital and a cross; they thin to three lines, then to falling dashes
function uxLit(q, a, u, pass) { if (!pass) return; const Y = round(q.y), tq = floor(time * 14);
  for (let i = 0; i < 8; i++) { const j = i >> 1, s = i & 1 ? -1 : 1, x = round(q.x + (s > 0 ? 34 + j * 36 : -q.f * [28, 100, 136, 172][j])), b = a - j * 0.05, Hm = [74, 58, 44, 30][j], w = [7, 6, 5, 4][j]; if (b < 0) continue; const fr = b < 0.06 ? 0 : b < 0.34 ? 1 : b < 0.6 ? 2 : 3, hg = round(Hm * (fr === 0 ? (b + 0.017) / 0.077 : 1));
    if (fr === 3) { for (let y = Y - hg + (tq + i) % 4 * 2; y < Y; y += 8) uxR(x, y, 1, 4, UXG[0]); continue; }
    if (fr === 2) { uxR(x - w, Y - hg, 1, hg, UXG[0]); uxR(x + w - 1, Y - hg, 1, hg, UXG[0]); uxR(x, Y - hg - 4, 1, hg + 4, UXG[1]); continue; }
    uxR(x - w - 1, Y - hg, w * 2 + 2, hg, '#7a5a20'); uxR(x - w, Y - hg, w * 2, hg, UXG[0]); uxR(x - w + 2, Y - hg, w * 2 - 4, hg, UXG[1]); uxR(x - 1, Y - hg - 3, 2, hg + 3, fr ? UXG[2] : '#ffffff'); uxR(x - w - 2, Y - hg, w * 2 + 4, 2, UXG[2]);
    uxR(x - 3, Y - hg - 7, 7, 1, UXG[2]); uxR(x, Y - hg - 10, 1, 7, UXG[2]); uxR(x - w - 3, Y - 2, w * 2 + 6, 2, UXG[1]); } }
function uxSkyOld(q, a, u) { const X = round(q.x), tq = floor(time * 14), st = a < 0.1 ? 0 : a < 0.25 ? 1 : a < 0.45 ? 2 : u < 0.1 ? 0 : u < 0.22 ? 1 : 3, op = [0.06, 0.35, 0.7, 1][st], cool = u < 0.22, E = cool ? UXG[0] : UXG[1], I = cool ? UXG[1] : UXG[2], hw = y => max(2, round((16 + (y - UXT) * 0.2) * op));
  for (let y = UXT; y < GY; y += 4) { const w = hw(y); R(X - w - 2, y, 2, 4, '#7a5a20'); R(X + w, y, 2, 4, '#7a5a20'); R(X - w, y, 2, 4, E); R(X + w - 2, y, 2, 4, E); }
  if (st > 0) for (let k = -12; k <= 12; k++) { if (!k) continue; const dx = k * 6, y0 = UXT + max(0, Math.ceil(((abs(dx) + 4) / op - 16) / 0.2)); for (let y = y0 + (tq * 4 + k * k * 5) % 14; y < GY - 6; y += 14) R(X + dx, y, 1, 8, k % 2 ? E : I); }
  R(X - 1, UXT, 3, UXH, I); if (st === 3) { R(X - 4, UXT, 1, UXH, E); R(X + 4, UXT, 1, UXH, E); }
  for (let r = -4; r <= 4; r++) { const w = round(46 * op * sqrt(1 - (r / 4.5) ** 2)), n = round(46 * op * sqrt(max(0, 1 - ((abs(r) + 1) / 4.5) ** 2))), t = abs(r) === 4 ? w * 2 + 1 : max(2, w - n + 1); if (abs(r) === 4) R(X - w, UXT + 6 + r, t, 1, E); else { R(X - w, UXT + 6 + r, t, 1, r < 0 ? E : I); R(X + w - t + 1, UXT + 6 + r, t, 1, r < 0 ? E : I); } }
  { const w = hw(GY); R(X - w, GY - 1, w * 2, 1, I); if (st === 3) R(X - (w >> 1), GY - 2, w, 1, '#ffffff'); } }
// the ring of judgement: a white disc on the ground, a thick bright band running outward, then a thin ring with crosses of light standing on it, then dull broken dashes
function uxRing(q, a, u) { const X = round(q.x), Y = round(q.y), tq = floor(time * 14), rx = 26 + 150 * ease(min(1, a / 0.5)), ry = round(rx * 0.15), fr = a < 0.08 ? 0 : a < 0.5 ? 1 : u > 0.2 ? 2 : 3, th = [0, 5, 3, 2][fr], C = fr === 3 ? ['#7a5a20', UXG[0], UXG[0]] : UXG;
  for (let dy = -ry; dy <= ry; dy++) { const hw = round(rx * sqrt(1 - (dy / (ry + 0.5)) ** 2)); if (fr === 0) { R(X - hw, Y + dy, hw * 2 + 1, 1, abs(dy) > ry - 2 ? C[1] : '#ffffff'); continue; }
    if (fr === 3 && (dy + tq) & 1) continue; const nw = round(rx * sqrt(max(0, 1 - ((abs(dy) + 1) / (ry + 0.5)) ** 2))), w = max(th, hw - nw + th), c = C[dy < 0 ? 0 : 1];
    if (abs(dy) === ry) R(X - hw, Y + dy, hw * 2 + 1, 1, c); else { R(X - hw, Y + dy, w, 1, c); R(X + hw - w + 1, Y + dy, w, 1, c); if (fr === 1) { R(X - hw + 1, Y + dy, 2, 1, C[2]); R(X + hw - 2, Y + dy, 2, 1, C[2]); } } }
  if (fr === 1 || fr === 2) for (let i = 0; i < 12; i++) { const an = i / 12 * PI * 2 + 0.26, px = round(X + cos(an) * rx * 0.92), py = round(Y + sin(an) * ry * 0.92), hg = fr === 1 ? 5 : 9 + ((i + tq) % 3 === 0 ? 2 : 0); R(px, py - hg, 1, hg, C[2]); R(px - 2, py - hg + 2, 5, 1, C[1]); R(px - 1, py, 3, 1, C[1]); } }
// the great hammer of light: the paladin's own hammer drawn large and whole, falling under straight streaks; planted, it cools and comes apart row by row
const UXC = { ...HMP[1], 5: '#ecc858', 4: '#c2942c', 3: '#86641c', 2: '#86641c', G: '#ecc858', g: '#c2942c', R: '#fff4c0' };
function uxHam(q, a, u) { const X = round(q.x), d = min(1, a / 0.2), L = 66, y1 = q.y - 94, fr = a < 0.3 ? 0 : u > 0.35 ? 1 : u > 0.18 ? 2 : 3, yh = round(UXT - 150 + (y1 - UXT + 150) * d * d) + (fr === 3 ? 24 * (1 + floor((0.18 - u) / 0.045)) : 0), tq = floor(time * 14), pl = fr < 2 ? HMP[1] : UXC; HMP[1].R = '#ffffff';
  for (const r of wBake(2, wIdx(PI / 2), L)) { const yy = yh + r[1]; if (yy > q.y + 1) break; R(X + r[0], yy, r[2], 1, pl[r[3]]); } // planted, it cools and then sinks into the floor in steps
  if (d < 1) for (let i = 0; i < 8; i++) R(X - 42 + i * 12, yh - 34 - i % 3 * 16, 2, 50, i % 2 ? UXG[2] : UXG[0]); }
// ultimate shapes stay inside the play field: never in the top band, never past the picture's sides
const uxR = (x, y, w, hh, c) => { if (y < UXT + 26 || x < camX + 4 || x + w > camX + W - 4) return; R(x, y, w, hh, c); };
// one tongue of dark flame: stacked 2 px rows, wide at the root, leaning and curling to its tip. lay 0 the under-shape .. 3 the core
function uxTongue(x, y, hgt, w, lean, sd, tq, C, lay) { if (hgt < 2) return; const k = [1, 0.8, 0.52, 0.26][lay], hh = hgt * [1, 0.93, 0.6, 0.3][lay], gr = lay ? 0 : 1; for (let j = 0; j < hh; j += 2) { const v = j / hgt, ww = round(w * k * (1 - v ** 1.7) * (0.85 + 0.3 * hash(sd + (j >> 2), tq))), cx = x + lean * v * v + sin(v * 5 + sd + tq * 1.3) * 3 * v; if (ww < 1) { if (lay) continue; } uxR(round(cx - ww / 2) - gr, round(y - j - 2), max(1, ww) + gr * 2, 2, C[lay]); } }
// the mantle: a crown of seven tongues at his back. It climbs in three steps, burns, flares while he hangs before the last blow, then sinks in steps. In front of him: the blade's own fire
const UXP = ['#3a2606', '#c88a1c', '#ffd870', '#fff6d0'], UXM = [[0, 96, 28, 0], [-17, 70, 20, -14], [17, 70, 20, 14], [-31, 44, 15, -20], [31, 44, 15, 20], [-9, 54, 13, -5], [9, 54, 13, 5]], UXE = [[0, 104, 28, 5], [-13, 74, 19, -16], [13, 80, 19, 18], [-26, 46, 13, -24], [27, 52, 13, 26]];
function uxAur(q, a, u, pass, h) { const C = UXD, tq = floor(time * 12), X = round(h.x), Y = round(q.y); a = h.st === 'burst' ? h.t - 0.5 : max(1.02, a - 0.6); if (a < 0 || a > 1.4) return; // keyed on the attack's own clock, so hit-stop and slow motion cannot pull it out of step
  if (!pass) { const gk = a < 0.04 ? 0.35 : a < 0.08 ? 0.7 : a < 0.7 ? 1 : a < 0.9 ? 1.22 : a < 1.0 ? 1 : a < 1.1 ? 0.8 : a < 1.2 ? 0.55 : a < 1.3 ? 0.3 : 0.14;
    for (let lay = 0; lay < (a > 1.2 ? 2 : a > 1.0 ? 3 : 4); lay++) UXM.forEach((m, i) => uxTongue(X + m[0], Y, m[1] * gk * (0.9 + 0.2 * hash(i, tq)), m[2], m[3] * gk, i * 3.7, tq, C, lay));
    if (a < 1.2) UXM.forEach((m, i) => { const ph = (tq + i * 2) % 6; if (ph < 3) { const y = Y - m[1] * gk - 6 - ph * 5, x = X + m[0] + m[3] * gk + (i % 2 ? 2 : -2); uxR(x, y, 2, 2, ph ? C[1] : C[2]); if (!ph) uxR(x, y - 4, 1, 2, C[1]); } }); // bits torn off the tips
    for (let i = -3; i <= 3; i++) { const w = 12 - abs(i) * 2; uxR(X + i * 12 - (w >> 1), Y - 2, w, 2, a < 1 ? C[2] : C[1]); } return; }
  const b = h.bw; if (!b || h.st !== 'burst' || a > 1.25) return; const dx = b[2] - b[0], dy = b[3] - b[1], l = hypot(dx, dy) || 1; let nx = -dy / l, ny = dx / l; if (ny > 0) { nx = -nx; ny = -ny; }
  flameEdge(b[0], b[1], b[2], b[3], a < 0.1 ? 3 + a * 50 : a > 0.7 && a < 0.92 ? 11 : 8, FIRE.roar, 0, 0, nx, ny);
  if (a < 0.14) { const e = min(1, a / 0.1); seg(b[0], b[1], b[0] + dx * e, b[1] + dy * e, C[3], 3); seg(b[0], b[1], b[0] + dx * e, b[1] + dy * e, '#ffffff'); R(round(b[0] + dx * e) - 2, round(b[1] + dy * e) - 2, 5, 5, '#ffffff'); } // the fire runs up the blade
  else if (a > 0.74 && a < 0.92 && tq % 2) seg(b[0], b[1], b[2], b[3], '#ffffff', 2); }
// a heavy cut: a crescent swept out in three frames, white on its cutting edge; it thins and breaks into shards, then the last slivers drift off. A level cut passes behind him and in front
function uxCut(q, a, u, pass) { const sq = q.sq || 1; if (sq === 1 && !pass) return; const C = q.p ? UXP : UXD, f = q.f, sp = q.a1 - q.a0, hd = min(1, (a + 0.017) / 0.05), fr = a < 0.05 ? 0 : a < 0.14 ? 1 : a < 0.22 ? 2 : 3, TH = (sq < 1 ? 26 : 22) * [1, 1, 0.62, 0.3][fr], n = Math.ceil(abs(sp) * q.r / 2), dr = fr === 3 ? 4 : 0, tq = floor(time * 12);
  for (let i = 0; i <= n * hd; i++) { const k = i / n, e = k / hd, an = q.a0 + sp * k, s = sin(an), c = cos(an) * f; if (sq < 1 && (s >= 0 ? 1 : 0) !== pass) continue; const sg = i >> 2; if (fr === 2 && hash(sg, 3) < 0.26 || fr === 3 && hash(sg, 3) < 0.6) continue;
    const th = max(2, TH * e ** 0.9 * (e > 0.9 ? (1 - e) / 0.1 : 1) * (0.78 + 0.44 * hash(sg, 5)));
    for (let rr = -2; rr <= th + 1.5; rr += 1.5) { const rad = q.r - rr + dr, px = round(q.x + c * rad), py = round(q.y + s * rad * sq + cos(an) * rad * (q.tl || 0)); if (py > q.gy - 2) continue; const v = rr / th;
      uxR(px, py, 2, 2, rr < 0 || rr > th ? C[0] : fr === 0 ? (v < 0.5 ? '#ffffff' : C[3]) : fr === 1 ? (rr < 2.5 ? '#ffffff' : v < 0.34 ? C[3] : v < 0.68 ? C[2] : C[1]) : fr === 2 ? (v < 0.3 ? C[3] : v < 0.6 ? C[2] : C[1]) : v < 0.5 ? C[2] : C[1]); }
    if (fr > 0 && fr < 3 && i % 7 === 3 && e > 0.25) for (let j = 1; j <= 2; j++) { const rad = q.r - th - 2 - j * 4 - ((tq + sg) & 1) * 2; uxR(round(q.x + c * rad), round(q.y + s * rad * sq + cos(an) * rad * (q.tl || 0)), 2, 2, C[j]); } } }
// the floor tears open: tongues of dark flame burst out of the seam one after another, away from the blade (five ahead, three behind), thin to strands and lift off
function uxGey(q, a, u, pass) { if (!pass) return; const C = UXD, tq = floor(time * 12), f = q.f, Y = round(q.y);
  { const fr = a < 0.07 ? 0 : a < 0.34 ? 1 : a < 0.6 ? 2 : 3, gk = fr === 0 ? (a + 0.017) / 0.087 : [1, 1, 0.8, 0.45][fr]; // where the blade went in: one fan of five, white-hot for its first frames
    for (let lay = 0; lay < [4, 4, 3, 2][fr]; lay++) UXE.forEach((m, i) => uxTongue(round(q.x) + m[0] * f, fr === 3 ? Y - round((a - 0.6) * 60) : Y, m[1] * gk * (0.92 + 0.16 * hash(i, tq)), m[2] * [1, 1, 0.7, 0.4][fr], m[3] * f * gk, i * 2.9, tq, fr === 0 && lay > 1 ? [0, 0, '#ffb0d0', '#ffffff'] : C, lay)); }
  for (let i = 0; i < 8; i++) { const bk = i > 4, j = bk ? i - 5 : i, x = round(q.x + (bk ? -f * (74 + j * 28) : f * (40 + j * 30))), Hm = bk ? [50, 38, 26][j] : [86, 72, 58, 46, 34][j], w = bk ? [13, 11, 8][j] : [20, 18, 15, 12, 10][j], b = a - (bk ? 0.03 + j * 0.05 : j * 0.045); if (b < 0) continue;
    const fr = b < 0.07 ? 0 : b < 0.3 ? 1 : b < 0.55 ? 2 : 3, hg = Hm * (fr === 0 ? (b + 0.017) / 0.087 : fr === 1 ? 0.92 + 0.12 * hash(i, tq) : fr === 2 ? 0.7 : 0.3), ww = w * [1, 1, 0.7, 0.5][fr], y0 = fr === 3 ? Y - round((b - 0.55) * 70) : Y, ln = (bk ? -f : f) * hg * 0.2;
    for (let lay = 0; lay < [4, 4, 3, 2][fr]; lay++) uxTongue(x, y0, hg, ww, ln, i * 5.3, tq, fr === 0 && lay === 3 ? [0, 0, 0, '#ffffff'] : C, lay);
    if (fr === 0) uxR(x - w, Y - 3, w * 2, 3, '#ffffff'); else if (fr < 3) { uxR(x - round(ww) - 1, Y - 2, round(ww) * 2 + 2, 2, C[2]); if (fr === 1) uxR(x - (round(ww) >> 1), Y - 2, round(ww), 2, C[3]); } } }
// the hero drawn again, unlit by the scene's dimming, between what burns behind him and what cuts in front
function uxHero(h) { const m = g.getTransform ? g.getTransform() : null; if (!m || h.st === 'dead') return; const e = heroBody(h); g.save(); g.setTransform(1, 0, 0, 1, 0, m.f); g.drawImage(e.c, e.x, e.y); g.restore(); }
const UXB = { aur: uxAur, cut: uxCut }, UXF = { sl: uxSlash, pil: uxPillar, sky: uxSky, ring: uxRing, ham: uxHam, aur: uxAur, cut: uxCut, gey: uxGey, lit: uxLit, arc: uxArc, thr: uxThr };
// --- Edsvärn (paladin) and Askbrand (warrior): plain numbers on heroes (edH, edOn, edT, edN, edCd, edArm, brW, brI) and on creatures (br: [[angle, time]], brI) ---
function edKeys(h) { const sl = h.slot ?? heroes.indexOf(h), d = h.km && h.km.drop; return d ? (Array.isArray(d) ? d : [d]) : sl === 1 ? ['ArrowDown'] : twoP ? ['KeyS'] : ['KeyS', 'ArrowDown']; }
function edUpd(h, dt) { for (const e of ens) if (e.br && e.br.length && time - e.br[0][1] > 8) e.br.shift();
  if (!h.id) { if (!(h.wrath > 0)) h.brW = 0; return; } if (h.edCd > 0) h.edCd -= dt;
  if (h.edArm > 0) { h.edArm -= dt; if (h.st === 'heavy') { if (h.rel == null) { if (h.t < 1.15) h.t = 1.15; } else h.edArm = 0; } }
  let dn = false; for (const c of edKeys(h)) if (keys[c]) dn = true;
  const near = typeof ST !== 'undefined' && ST && ST.rd && ST.rd.near; /* a found text is in reach: the down key reads it, the shield stays up */
  if (dn && !near && h.st === 'idle' && h.onG && !(h.edCd > 0) && state === 'play') { h.edH = (h.edH || 0) + dt; if (h.edH >= 0.12) { if (!h.edOn) { h.edOn = 1; h.edT = 0; h.edN = 0; sfx.clang(); dust(h.x + h.face * 12, 4); } else h.edT += dt; h.vx = 0; } } else { h.edH = 0; h.edOn = 0; } }
const hurtHero0 = hurtHero;
hurtHero = function (d, dir) { const h = H0; if (!h || h.inv > 0 || h.st === 'dead') return hurtHero0(d, dir);
  let p = null; for (const q of heroes) if (q.id && q.edOn && q.st !== 'dead' && q.face === -dir && (q === h || (h.x - q.x) * q.face < 0 && abs(h.x - q.x) < 70 && abs(h.y - q.y) < 40)) { p = q; break; }
  if (!p) return hurtHero0(d, dir);
  const perfect = p.edT < 0.14, sx = p.x + p.face * 14, sy = p.y - 16;
  h.inv = max(h.inv, 0.3); p.blk = 0.3; p.rage = min(100, p.rage + 4); p.edN = (p.edN || 0) + 1; sfx.clang(); sparksDir(sx, sy, p.face, perfect ? 16 : 8, '#ffe9a8'); shockRing(sx, sy, perfect ? 34 : 20, 3, 0.3, 1); hs = max(hs, perfect ? 0.1 : 0.05); shake = max(shake, perfect ? 5 : 3); dmgNum(p.x, p.y - 44, perfect ? 'EDSVÄRN' : 'BLOCKERAD', '#ffe08a', 1);
  if (perfect) { p.edArm = 4; sfx.holy(); let b = null, bd = 90; for (const e of ens) { const dx = (e.x - p.x) * p.face, D = EDEF[e.type]; if (!e.dead && e.st !== 'spawn' && dx > 0 && dx < bd && e.type !== 'brute' && !e.boss && !(D && D.boss)) { b = e; bd = dx; } } if (b) { b.st = 'hurt'; b.t = 0; b.vx = p.face * 90; } }
  if (p.edN >= 3) { p.edOn = 0; p.edH = 0; p.edCd = 1.2; p.vx = -p.face * 60; } };
const damage0 = damage;
damage = function (e, d, dir, heavy) { const h = H0; if (!h || h.id || !e || e.dead || e.inv > 0 || h.brI) return damage0(e, d, dir, heavy);
  const lay = heavy || h.st === 'heavy' || h.st === 'atk' && (h.atkN >= 4 || !!MV(h).br), ign = h.st === 'heavy' && (h.cl || 0) >= 1, wf = h.wrath > 0 && !h.brW;
  damage0(e, d, dir, heavy); if (wf) h.brW = 1;
  const burn = x => { const n = x.br ? x.br.length : 0; if (!n || x.dead) return; x.br = []; x.brI = time; h.brI = 1; try { damage(x, d * 0.3 * n, dir, false); } /* through the other files' wrappers; h.brI makes this one pass it on */ finally { h.brI = 0; } };
  if (wf) { for (const x of ens.slice()) burn(x); } else if (ign) burn(e); else if (lay && !e.dead) { const B = e.br || (e.br = []); if (B.length < 3) B.push([e.cutA || 0, time]); } };
function brDraw() { const tq = floor(time * 10);
  for (const h of heroes) if (h.id && h.edArm > 0 && h.st !== 'dead') { const x = round(h.x), y = round(h.y) - 60 - (tq & 2 ? 1 : 0); R(x - 1, y - 1, 3, 9, '#3a2606'); R(x - 3, y + 1, 7, 3, '#3a2606'); R(x, y, 1, 7, '#ffd870'); R(x - 2, y + 2, 5, 1, '#fff6d0'); }
  for (const e of ens) { if (e.dead) continue; const cx = round(e.x), cy = round(e.y - (e.h || 30) * 0.55);
    if (e.br) for (let i = 0; i < e.br.length; i++) { const a = e.br[i][0], c = cos(a), s = sin(a), L = 7, oy = (i - 1) * 4; for (let k = -L; k <= L; k++) { const x = cx + round(c * k), y = cy + oy + round(s * k); R(x, y, 2, 2, abs(k) > L - 2 ? '#5a1470' : '#e02a6a'); if (abs(k) < 3) R(x, y, 1, 1, '#ffb0d0'); } const fk = (tq + i * 3) % 4; R(cx + round(c * (fk * 3 - 5)), cy + oy + round(s * (fk * 3 - 5)) - 2 - (fk & 1), 1, 2, '#e02a6a'); }
    if (e.brI != null) { const a = time - e.brI; if (a >= 0 && a < 0.36) { const st = floor(a / 0.06); for (let j = -2; j <= 2; j++) { const hgt = max(2, 22 - abs(j) * 5 - st * 3 + ((j + st) & 1) * 3), x = cx + j * 5; R(x - 2, cy + 6 - hgt, 5, hgt, '#16041f'); R(x - 1, cy + 7 - hgt, 3, hgt - 1, '#5a1470'); if (hgt > 6) R(x, cy + 10 - hgt, 2, hgt - 5, '#e02a6a'); if (hgt > 12) R(x, cy + 14 - hgt, 1, hgt - 10, '#ffb0d0'); } } } } }
function heroFx() { brDraw(); for (const h of heroes) { const U = h.ux; if (!U || !U.length) continue; for (let i = U.length - 1; i >= 0; i--) { const a = time - U[i].t; if (!(a >= 0 && a < U[i].d)) U.splice(i, 1); } let re = h.st === 'burst' && h.t > 0.42 && h.t < ULT[h.id ? 1 : 0].end - 0.3; for (const q of U) { const a = time - q.t, f = UXB[q.k]; if (f) { f(q, a, 1 - a / q.d, 0, h); re = re || (q.k !== 'cut' || q.sq < 1) && q.k !== 'arc' && q.k !== 'thr'; } } if (re && typeof fxhdHero === 'function' && fxhdHero(h)) { } else if (re) uxHero(h);
    for (const q of U) { const a = time - q.t, f = UXF[q.k]; if (f) f(q, a, 1 - a / q.d, 1, h); } } }
{ const d0 = drawArcs; drawArcs = function () { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; try { boltDraw(); heroFx(); } finally { g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; } return d0.apply(this, arguments); }; }

// ───────────────────────── broken ground ─────────────────────────
/* Where an ultimate lands the floor breaks: plain data in h.gs (place, start, reach, palette, the moment the slabs jump). Drawn in two layers round the hero: under him the
   seam tearing outward with its heat cooling in steps and the loose slabs that jump, tilt and stay tilted; in front the dust of the break and what rises from the seam after. */
function gsPush(h, o) { o.t = time; o.d = 7.5; (h.gs || (h.gs = [])).push(o); if (h.gs.length > 3) h.gs.shift(); return o; }
const GSC = [['#ffffff', '#ffb0d0', '#e02a6a', '#5a1470'], ['#ffffff', '#fff6d0', '#ffd870', '#c88a1c']], GST = ['#8a86a0', '#44404f', '#211e2a', '#07050a'];
function gsDebris(x, y, n, w) { for (let i = 0; i < n; i++) part(x + rnd(-w, w), y - 3, rnd(-70, 70), rnd(-300, -140), rnd(0.7, 1.2), i % 3 ? GST[1] : GST[0], { g: 640, s: i % 4 ? 2 : 3 }); }
function gsDraw(h, front) { const S = h.gs; if (!S) return; for (let n = S.length - 1; n >= 0; n--) { const q = S[n], a = time - q.t; if (!(a >= 0 && a < q.d)) { if (!front) S.splice(n, 1); continue; }
    const X = round(q.x - camX), Y = round(q.y), sd = floor(abs(q.x)) % 97, C = GSC[q.p ? 1 : 0], reach = round(q.L * ease(min(1, a / 0.3))), heat = a < 0.5 ? 0 : a < 1.6 ? 1 : a < 3.2 ? 2 : a < 5 ? 3 : 4, ra = q.r != null ? time - q.r : -1, tq = floor(time * 12), end = a > q.d - 1;
    if (!front) {
      for (let dx = -reach; dx <= reach; dx += 2) { const i = floor(dx / 6), e = 1 - abs(dx) / q.L, th = max(1, round(6 * e * (0.6 + 0.6 * hash(i + sd, 4)))), yo = round(hash(i + sd, 8) * 3); if (end && (i + tq) % 3 === 0) continue;
        R(X + dx, Y + yo, 2, th + 1, GST[3]); if (heat < 4 && th > 1 && (heat < 3 || (i & 1))) { R(X + dx, Y + yo + 1, 2, th > 3 && heat < 2 ? th - 2 : 1, C[min(3, heat + (th > 2 ? 0 : 1))]); if (heat < 2 && th > 3) R(X + dx, Y + yo - 1, 2, 1, C[3]); if (heat === 0 && e > 0.3) R(X + dx, Y + yo - 2 - round(hash(i + tq, 3) * 9 * e), 2, 2, C[1 + (i & 1)]); }
        if (dx % 18 === 0 && e > 0.2) { const bl = round(3 + 5 * hash(i, sd)), sg = hash(i, 2) > 0.5 ? 1 : -1; for (let j = 0; j < bl; j++) R(X + dx + sg * (j >> 1), Y + yo + th + j, 1, 1, GST[3]); } }
      for (let k = 0; k < 8; k++) { const s = k & 1 ? -1 : 1, i = k >> 1, cx = s * (20 + i * 34 + round(hash(k, sd) * 8)); if (abs(cx) > reach) continue; const w = 16 + 2 * round(hash(k + 3, sd) * 5), tl = (hash(k, sd + 5) > 0.5 ? 1 : -1) * (1 + (k % 3 === 0 ? 1 : 0)),
          jump = ra >= 0 ? (ra < 0.1 ? ra / 0.1 : max(0, 1 - (ra - 0.1) / 0.35)) : 0, lift = round(2 + 2 * hash(k, 9) + (ra >= 0 ? 6 : 0) + jump * (22 + 14 * hash(k, sd + 1)) * (1 - i * 0.15)), x0 = X + cx - (w >> 1), yA = c => Y - lift - round(tl * (c - w / 2) / 2);
        for (let c = 0; c < w; c += 2) { const yT = yA(c), x = x0 + c; R(x, yT - 1, 2, 1, '#050308'); R(x, yT, 2, 1, GST[0]); R(x, yT + 1, 2, 4, GST[1]); if (c % 6 === 4) R(x, yT + 2, 1, 3, GST[2]); R(x, yT + 5, 2, 2, GST[2]); if (Y + 3 > yT + 7) R(x, yT + 7, 2, Y + 3 - yT - 7, GST[3]); if (heat < 3 && Y + 1 > yT + 7) R(x, Y - 1, 2, 2, C[min(3, heat + 1 + (c & 2 ? 0 : 1))]); }
        R(x0 - 1, yA(0), 1, 7, '#050308'); R(x0 + w, yA(w - 2), 1, 7, '#050308'); R(x0, yA(0), 1, 2, typeof T !== 'undefined' && T && T.rim || '#a9b6e6'); }
      continue; }
    if (ra >= 0 && ra < 0.48) { const fr = floor(ra / 0.12), r = [5, 8, 10, 11][fr], up = [0, 2, 5, 9][fr]; // the dust of the break: four held mounds, the last one torn open
      for (let k = 0; k < 6; k++) { const px = X + (k - 2.5) * 34 + round(hash(k, sd) * 10); for (let j = 0; j < 4; j++) { const w = round(r * (1 - j * 0.22)); if (fr === 3 && (j + k) % 2) continue; R(px - w, Y - up - j * 3 - 3, w * 2, 3, j < 2 ? '#3c3846' : '#5a5666'); if (j === 3 || fr === 3) R(px - w + 2, Y - up - j * 3 - 3, 2, 1, '#8a8698'); } } }
    if (ra >= 0) for (let k = 0; k < 9; k++) { if (end && (k + tq) % 2) continue; const s = k & 1 ? -1 : 1, vx = s * (24 + 90 * hash(k, sd + 2)), vy = -(190 + 150 * hash(k, sd + 3)), tL = -vy / 320, tt = min(ra, tL), fly = ra < tL, tu = fly && floor(ra / 0.08) % 2; let w = 4 + (k % 3) * 2, hg = 3 + (k % 2) * 2; if (tu) { const z = w; w = hg; hg = z; }
        const px = round(X + s * (10 + k * 9) + vx * tt), py = fly ? round(Y + vy * tt + 320 * tt * tt) - hg : Y - hg; R(px - 1, py - 1, w + 2, hg + 2, '#050308'); R(px, py, w, hg, GST[1]); R(px, py, w, 1, GST[0]); R(px + w - 1, py + 1, 1, hg - 1, GST[2]); }
    if (ra > 0.2 && ra < 1.7) for (let k = 0; k < 6; k++) { const b = ra - 0.2 - (k % 3) * 0.12; if (b < 0) continue; const fr = floor(b / 0.2), r = [3, 4, 5, 5, 4, 3, 2][min(6, fr)], px = X + round((k - 2.5) * q.L / 3.2 + hash(k, sd + 6) * 12) + (k & 1 ? fr : -fr), py = Y - 7 - round(b * 30); // smoke rolling off the seam: hard clumps that open into a checker
      for (let j = -r; j <= r; j++) { const hw = round(sqrt(r * r - j * j)); if (fr > 3) { for (let i = -hw; i <= hw; i++) if ((i + j) & 1) R(px + i, py + j, 1, 1, '#2c2436'); } else { R(px - hw, py + j, hw * 2 + 1, 1, j < -r / 3 ? '#4a4258' : '#2c2436'); if (j === r) R(px - hw, py + j, hw * 2 + 1, 1, '#16121e'); } } }
    if (q.p) { if (heat < 3) for (let k = 0; k < 9; k++) { const px = X + round((k - 4) * q.L / 5 + hash(k, sd) * 8); if (abs(px - X) > reach) continue; const hg = round((12 + 22 * hash(k, sd) + 4 * ((k + tq) % 3)) * [1, 0.8, 0.45][heat]); R(px - 2, Y - 3, 5, 3, C[2]); R(px - 1, Y - hg, 2, hg, C[heat + 1]); if (heat === 0) { R(px - 2, Y - (hg >> 1), 4, hg >> 1, C[1]); R(px - 2, Y - hg, 4, 1, C[1]); } } } // light pours from the cracks in straight blades
    else if (a > 1.1 && a < 6.2) { const n = a < 4 ? 9 : 5; for (let k = 0; k < 6; k++) { const px = X + round((k - 2.5) * q.L / 3.4 + hash(k, sd) * 10); for (let j = 0; j < n; j++) { const y = Y - 2 - j * 3 - (tq + k) % 3, x = px + round(sin(j * 0.8 + (tq + k * 3) * 0.35) * (1 + j * 0.3)); if (j > n - 3 && (j + tq) & 1) continue; R(x, y - 2, j < 3 ? 2 : 1, 2, j < 2 && heat < 3 ? C[3] : j < 5 ? '#2c2436' : '#3e3650'); } } } } } // thin smoke climbing off the seam
