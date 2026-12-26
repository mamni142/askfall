/* Askfall: new monster types. This file extends the game from the outside: it registers the types in the
   stat tables and wraps spawn / update / damage / kill / drawEnemy / render, so the five original kinds are untouched.
   Every sprite is drawn in local space like js/enemies.js: feet at (0,0), facing +x, light from the upper front. */

/* Since the encounter pass this file also owns WHAT fights you and HOW it takes turns:
   - ENC (further down) is the encounter plan: every zone of every act, wave by wave, who comes from which side and when;
   - the director (monAsk, monRanks, monUpdate) hands out attack tokens, keeps the pack spaced out and gives every spawn a tell;
   - the four original kinds (husk, lancer, wraith, brute) keep their stock wind-up, strike and recovery in js/game.js,
     but what they decide to do between attacks is decided here (state 'mv'), by the same rules as the six new kinds. */

/* kept only so older test scripts that set it still run: the waves are no longer mixed at random, they are planned in ENC */
var MON_MIX = false;

/* ---------- bestiary: read by the level builder. places: moor, cathedral, crypt, plague, fortress ---------- */
const MONSTERS = [
  { key: 'hund', name: 'LIKHUND', tier: 1, places: ['moor', 'plague', 'crypt'], pack: [2, 3], like: 'husk',
    desc: 'Flådd gravhund i bruten kedja. Jagar i flock, kretsar, hoppar över dig och biter bakifrån.' },
  { key: 'riddare', name: 'GRAVRIDDARE', tier: 2, places: ['cathedral', 'crypt', 'fortress'], pack: [1, 2], like: 'lancer',
    desc: 'Död riddare bakom ett kistlock. Lätta hugg framifrån studsar; bryt garden med ett tungt slag eller ta honom i ryggen.' },
  { key: 'hangd', name: 'HÄNGLING', tier: 2, places: ['plague', 'crypt', 'moor'], pack: [1, 2], like: 'wraith',
    desc: 'Hängd som aldrig togs ner. Firar sig ner ur mörkret, spyr galla och svingar sig genom dig som en klockkläpp. Hugg när den klättrar.' },
  { key: 'pest', name: 'PESTBÄRARE', tier: 2, places: ['plague', 'moor'], pack: [1, 2], like: 'lancer',
    desc: 'Uppsvälld dränkt med pestklocka. Spricker i ett moln som hänger kvar; svårt sårad tänder den sin egen stubin och vaggar mot dig.' },
  { key: 'garg', name: 'STENGAST', tier: 2, places: ['fortress', 'cathedral'], pack: [1, 3], like: 'wraith',
    desc: 'Vattenkastare som vaknat. Kretsar utom räckhåll, störtdyker i en båge och måste efter två dyk landa och stelna till sten.' },
  { key: 'bodel', name: 'BÖDEL', tier: 3, places: ['fortress', 'cathedral'], pack: [1, 1], like: 'brute',
    desc: 'Fästningens skarprättare. Lätta hugg rubbar honom inte. Hoppa över eller rulla genom hans långa snurr och slå medan han vacklar.' }];

/* real numbers of each kind. EDEF gets an inert copy (no speed, no range, endless phases) so the stock AI never moves them. */
const MON = { fx: [], fxDef: {}, errs: {}, rend: false, atkN: 0,
  /* live state of the director and of the running encounter: plain numbers only, so the net code can carry it */
  dir: { last: -9, hit: [-9, -9], hp: [0, 0], blk: [0, 0], rkT: 0 }, enc: { on: 0, a: -1, z: -1, w: -1, t: 0, r0: 0, tok: [1, 1], fl: 0 },
  def: {
    hund: { hp: 4, spd: 84, w: 13, h: 17, range: 30, dmg: 9, reach: 19, xp: 12, eye: [15, -15],
      atk: { bett: { wind: 0.34, st: 0.2, rec: 0.5 }, bak: { wind: 0.3, st: 0.2, rec: 0.55 }, hopp: { wind: 0.42, st: 9, rec: 0.4 }, sprang: { wind: 0.44, st: 9, rec: 0.6 } } },
    riddare: { hp: 14, spd: 21, w: 13, h: 44, range: 44, dmg: 18, dmg2: 8, reach: 46, xp: 30, turn: 0.5, eye: [3, -40],
      atk: { hugg: { wind: 0.7, st: 0.2, rec: 1.0 }, stot: { wind: 0.36, st: 0.18, rec: 0.55 } } },
    hangd: { hp: 7, spd: 46, w: 10, h: 40, range: 150, dmg: 12, dmg2: 8, reach: 72, xp: 20, fly: 1, spawnFx: 'drop', eye: [3, -37],
      atk: { slang: { wind: 0.65, st: 0.6, rec: 1.3 }, spott: { wind: 0.6, st: 0.25, rec: 0.8 } } },
    pest: { hp: 12, spd: 17, w: 15, h: 32, range: 34, dmg: 12, dmg2: 16, reach: 42, xp: 26, eye: [8, -33],
      atk: { spy: { wind: 0.6, st: 0.4, rec: 0.9 } } },
    garg: { hp: 6, spd: 72, w: 12, h: 24, range: 170, dmg: 12, reach: 14, xp: 22, fly: 1, eye: [7, -22],
      atk: { dyk: { wind: 0.55, st: 0.75, rec: 0.7 }, sitta: { wind: 0.1, st: 0.1, rec: 2.0 } } },
    bodel: { hp: 24, spd: 19, w: 17, h: 52, range: 52, dmg: 20, dmg2: 14, reach: 56, reach2: 42, xp: 45, eye: [3, -44],
      atk: { klyv: { wind: 0.8, st: 0.22, rec: 1.0 }, snurr: { wind: 0.9, st: 2.0, rec: 1.5 } } } },
  pal: { ol: '#07050a', h0: '#261a20', h1: '#4c383a', h2: '#735652', h3: '#a08070', b0: '#474236', b1: '#746d5a', b2: '#a0987f', tt: '#d8d0b8', g0: '#3a0810', g1: '#74101a', g2: '#b3202a',
    s0: '#191822', s1: '#2f2d3b', s2: '#4d4b60', s3: '#7d7b94', p0: '#1c1d28', p1: '#383a4c', p2: '#5a5d76', p3: '#8a8ea8', p4: '#c4c8dc', r1: '#5a3020', r2: '#8a4a2a', au: '#8a6a2c',
    c0: '#15101a', c1: '#261c2a', c2: '#3a2a3c', l0: '#5a534e', l1: '#8a8074', l2: '#b4aa98', w0: '#1a1210', w1: '#2e2018', w2: '#4a3424', w3: '#6a4c30', x0: '#a89c80', x1: '#d8d0b8', k0: '#0a0a10',
    v0: '#1c221f', v1: '#34423a', v2: '#566a56', v3: '#869878', bi0: '#9ac83c', bi1: '#d8f070', rp0: '#6a5a3a', rp1: '#9a8a5a', z1: '#3a3222', z2: '#6a5a34', z3: '#9a8650',
    t0: '#16171d', t1: '#2c2f3a', t2: '#4a4f5e', t3: '#767c8c', t4: '#a8aebc', m0: '#150f17', m1: '#2a1d2a', m2: '#4a3446', q0: '#2e2226', q1: '#4e3a3a', q2: '#6e5450', q3: '#8e7064', a0: '#1e140f', a1: '#3a281c', a2: '#5a3e2c', d0: '#141218', d1: '#24202a' } };
function monErr(x) { const k = String(x && x.stack || x).slice(0, 300); if (!MON.errs[k]) { MON.errs[k] = 1; try { console.error('[monsters]', x); } catch (_) { } } else MON.errs[k]++; }

/* ---------- registration ---------- */
try {
  for (const k in MON.def) { const M = MON.def[k]; M.key = k;
    EDEF[k] = { hp: M.hp, spd: 0, w: M.w, h: M.h, range: -1e9, wind: 1e9, st: 1e9, rec: 1e9, dmg: M.dmg, reach: 0, mon: 1 }; if (M.fly) EDEF[k].fly = 1;
    if (typeof XPV !== 'undefined') XPV[k] = M.xp; }
  if (typeof ENM_EL !== 'undefined') { ENM_EL.hund = [14, -27]; ENM_EL.riddare = [1, -57]; ENM_EL.hangd = [2, -52]; ENM_EL.pest = [6, -43]; ENM_EL.garg = [5, -36]; ENM_EL.bodel = [2, -66]; }
  for (const m of MONSTERS) { const M = MON.def[m.key]; m.hp = M.hp; m.dmg = M.dmg; m.spd = M.spd; m.reach = M.reach; m.xp = M.xp; }
} catch (x) { monErr(x); }

/* ---------- drawing helpers (own copies, so nothing here depends on the helpers of another file) ---------- */
function monIK(ax, ay, bx, by, l1, l2, dir) {
  let dx = bx - ax, dy = by - ay, d = max(0.01, hypot(dx, dy)); const m = l1 + l2 - 0.05;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const a = Math.atan2(dy, dx) + dir * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + cos(a) * l1, ay + sin(a) * l1, ax + dx, ay + dy];
}
function monLn(x0, y0, x1, y1, c, w) {
  x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); w = w || 1; g.fillStyle = WH ? '#ffffff' : PM && PM[c] || c;
  const dx = abs(x1 - x0), dy = abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, xm = dx >= dy; let er = dx - dy, rx = x0, ry = y0;
  for (let i = 0; i < 300; i++) {
    const fin = x0 === x1 && y0 === y1; let nx = x0, ny = y0;
    if (!fin) { const e2 = er * 2; if (e2 > -dy) { er -= dy; nx += sx; } if (e2 < dx) { er += dx; ny += sy; } }
    if (fin || (xm ? ny !== y0 : nx !== x0)) { if (xm) g.fillRect(min(rx, x0), y0, abs(x0 - rx) + w, w); else g.fillRect(x0, min(ry, y0), w, abs(y0 - ry) + w); rx = nx; ry = ny; }
    if (fin) break; x0 = nx; y0 = ny;
  }
}
function monSeg(x0, y0, x1, y1, w, c, hi) {
  const o = w >> 1; monLn(x0 - o - 1, y0 - o - 1, x1 - o - 1, y1 - o - 1, MON.pal.ol, w + 2); monLn(x0 - o, y0 - o, x1 - o, y1 - o, c, w);
  if (hi) monLn(x0 - o + w - 1, y0 - o, x1 - o + w - 1, y1 - o, hi, 1);
}
function monCloth(x0, y0, n, len, stream, c0, c1, hem, taper, ph, torn) {
  for (let i = 0; i < n; i++) {
    const a = time * 5 - i * 0.55 + ph, top = y0 + round(i * (0.8 - stream * 0.5)), hh = max(2, round(len - i * (taper + stream * 0.3) - stream * len * 0.3 + sin(a) * (0.6 + i * 0.2 * (0.5 + stream))) - (torn && i * 5 % 7 < 3 ? torn : 0));
    R(x0 - i, top, 1, hh, cos(a) > 0.3 ? c1 : c0); R(x0 - i, top + hh - 1, 1, 1 + (i * 7 % 5 < 2 ? 1 + i % 3 : 0), hem);
  }
  R(x0 - n, y0 + round(n * (0.8 - stream * 0.5)), 1, max(2, round(len - n * taper - stream * len * 0.3) - 3), MON.pal.ol);
}
const monFast = e => e.elite === 'snabb' ? 1.6 : 1;
/* a STORMJAGARE moves and recovers 1.6 times as fast, but its wind-up is only shortened to 1/1.25: every attack keeps a readable tell */
const monWF = e => e.elite === 'snabb' ? 1.25 : 1;
/* seeded choice: every enemy carries its own little generator in e.rs (a plain integer), so what the pack decides is the same on every run and on both machines */
function monR(e, a, b) { e.rs = (Math.imul(e.rs | 0, 1664525) + 1013904223) | 0; return a + ((e.rs >>> 8) / 16777216) * (b - a); }

/* ---------- shared sprite frame: shadow, spawn, elite fire, hit flash, crown, tell glint, eye glows ---------- */
/* a thin cold rim on the lit side (up and forward) so the dark hides read against dark places */
MON.rim = { hund: 'rgba(150,160,196,0.8)', riddare: 'rgba(150,158,190,0.7)', hangd: 'rgba(176,196,150,0.85)', pest: 'rgba(170,200,110,0.8)', garg: 'rgba(170,178,204,0.8)', bodel: 'rgba(196,150,130,0.75)' };
function monRim(e, q, M) { return typeof enmLit === 'function' && enmLit(e, () => M.draw(e, q), null, typeof monPoise === 'function' && monPoise(e)); }
function monDraw(e, raw) {
  const M = MON.def[e.type], st = MON.rend && e._st ? e._st : e.st, t = e.t, a = e.atk || '', A = M.atk[a], fast = monFast(e);
  const wd = (A ? A.wind : 0.5) / monWF(e), sd = A ? min(A.st, 0.6) : 0.2, rd = (A ? A.rec : 0.5) / fast;
  const vl = clamp(e.vx * e.face / 40, -3, 3), mov = st === 'mv' && abs(e.vx) > 4, ph = typeof ENM_SL !== 'undefined' && ENM_SL[e.type] && e.wd != null ? e.wd * 6.2832 / ENM_SL[e.type] + e.ph : (time * (M.rate || 8) + e.ph) * (vl < 0 ? -1 : 1), wl = st === 'wind' ? clamp(t / wd, 0, 1) : 0;
  const q = { st, t, a, raw, mov, ph, vl, wl, s: mov ? sin(ph) : 0, c: mov ? cos(ph) : 1, wu: ease(wl), su: st === 'strike' ? clamp(t / sd, 0, 1) : 0, hu: raw ? 1 : max(st === 'hurt' ? 1 - min(1, t / 0.32) : 0, enmHitK(e)), hk: max(enmHold(st, t, raw), enmHitK(e)), hd: (st === 'hurt' || enmHitT(e) > 0) && enmHitD(e) * e.face > 0 ? 1 : -1, rec: st === 'rec', ru: st === 'rec' ? clamp(t / rd, 0, 1) : 0,
    sp: st === 'spawn' ? 1 - clamp(t / 0.7, 0, 1) : 0, br: sin(time * 2.2 + e.ph), tw: sin(time * 1.7 + e.ph * 5) > 0.9 ? sin(time * 46) : 0, GL: [], TG: null, lx: e.face < 0 ? 1 : -1 };
  if (typeof enmTauntQ === 'function') enmTauntQ(e, q, wd, e.type === 'hund' ? 'bett' : '');
  let X = 0, saved = false;
  try {
    if (!raw) {
      X = round(e.x - camX); if (X < -90 || X > W + 90) return; if (st === 'spawn' && t < 0) return;
      const u = 1 - q.sp;
      if (typeof enmShadow === 'function') enmShadow(e, X, M, 1);
      g.save(); saved = true; g.translate(X, round(e.y)); g.scale(e.face, 1);
      if (st === 'spawn' && M.fly) { if (M.spawnFx !== 'drop') { for (let i = 0; i < 6; i++) { const an = time * 7 + i * 1.05, r = q.sp * 26 + 2; R(cos(an) * r, -14 + sin(an) * r * 0.8, 1, 1, i & 1 ? '#767c8c' : '#c8ccd8'); } g.globalAlpha = u * u; g.translate(0, round((1 - ease(u)) * -16)); } }
      else if (st === 'spawn') { // claws up out of a heaving mound of grave dirt, like everything else that rises here
        for (let i = 0; i < 7; i++) { const mh = round((1 - u) * (3 + 4 * abs(sin(i * 2.1 + e.ph))) + sin(time * 30 + i) * (1 - u)); if (mh > 0) R(-M.w + i * (M.w * 2 / 7), -mh, round(M.w * 2 / 7) + 1, mh, i & 1 ? '#0c0a10' : '#16121a'); }
        for (let i = 0; i < 4; i++) { const k = (time * 2.6 + i * 0.27 + e.ph) % 1; if (k < u + 0.2) R((i - 1.5) * M.w * 0.5 + (i - 1.5) * k * 10, -round(sin(k * PI) * (10 + i * 3)) * (1 - u) - 1, 2, 2, i & 1 ? '#16121a' : '#241c22'); }
        g.beginPath(); g.rect(-80, -140, 160, 140); g.clip(); g.translate(round(sin(time * 38) * (1 - u) * 1.5), round(M.h * (1 - ease(u))));
      }
      if ((e.elite || e.pack) && typeof AFX !== 'undefined' && AFX[e.elite || e.pack]) { const al0 = g.globalAlpha; glow(0, -M.h / 2, max(22, M.h) * (e.elite ? 1 : 0.8), AFX[e.elite || e.pack].c, (e.elite ? 0.42 : 0.2) + 0.12 * sin(time * 8)); g.globalAlpha = al0; if (typeof enmEliteBack === 'function') enmEliteBack(e, M); }
    }
    if (!raw && M.under) M.under(e, q);
    WH = false;
    if (!raw) { const rl = !M.fly && st === 'wind' ? (a === 'snurr' ? M.reach2 : a === 'bett' || a === 'bak' || a === 'hugg' || a === 'spy' || a === 'klyv' ? M.reach : 0) : 0; e._wl = rl ? wl : 0; e._rl = rl || 0; e._rb = a === 'snurr' ? 1 : 0; }   // read by the reach marks in the front layer
    if (raw || WH || !MON.rim[e.type] || !monRim(e, q, M)) M.draw(e, q);
    const fl = WH; WH = false;
    if (!raw) {
      if (e.elite && st !== 'spawn' && typeof enmEliteCrown === 'function' && ENM_EL[e.type]) enmEliteCrown(e);
      if (st === 'wind' && q.TG) { const left = wd - t; if (left < 0.22 && left > 0) { const r = round(2 + (0.22 - left) * 40), gx = round(q.TG[0]), gy = round(q.TG[1]); g.globalCompositeOperation = 'lighter'; g.fillStyle = q.TG[2] || '#ffffff'; g.fillRect(gx - r, gy, r * 2 + 1, 1); g.fillRect(gx, gy - r, 1, r * 2 + 1); g.fillRect(gx - 1, gy - 1, 3, 3); g.globalCompositeOperation = 'source-over'; } }
      g.restore(); saved = false;
      if (!fl && st !== 'spawn') for (const G of q.GL) glow(X + e.face * round(G[0]), round(e.y) + round(G[1]), G[2], G[3], G[4]);
    }
  } finally { WH = false; if (saved) { try { g.restore(); } catch (_) { } } if (!raw) { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
}

/* ================= LIKHUND: a flayed grave hound on a snapped chain =================
   prowls at a distance, then either darts in for a bite or vaults clean over the hero, skids round and bites from behind */
/* LIKHUND, painted (install 20). A flayed grave hound: raw muscle in five tones (abcde), and everything hard on it is bare
   bone (wxyz): the long skull, the knobs of the spine, three ribs, the claws. Iron collar s t u. Family glint: the dead
   (bone white). Bite: it sits back on its haunches, head drawn back and jaws wide, then snaps forward. Leap: chest to the
   ground, rump up; full stretch in the air; it lands tucked. Two flinches: reared back, or chest slammed down. */
const HUN_P = { a: '#2a1016', b: '#56242a', c: '#8a4640', d: '#b87864', e: '#e0b49a', k: '#07050a', w: '#5a5048', x: '#8a8474', y: '#d8d0b8', z: '#f0e8d0', g: '#74101a', G: '#b3202a', s: '#33313f', t: '#5e5c78', u: '#a8a6c2' };
const HUN_SKULL = { p: HUN_P, g: ['wxyz'], a: [4, 4], r: [
  '..zzzy........',
  '.zzzyyyx......',
  'zzyykkyyyxx...',
  'zyyxkkxyyyyxxk',
  'yyxxxxxxyyxxxw',
  '.xxxwwxxxxxxw.'] };
function monHundBulge(cx, cy, r, Lf) { const T = [HUN_P.a, HUN_P.b, HUN_P.c, HUN_P.d, HUN_P.e]; cx = round(cx); cy = round(cy);
  for (let dy = -r; dy <= r; dy++) { const hw = round(sqrt(r * r - dy * dy) + 0.3), t = dy < -r * 0.5 ? 4 : dy < 0 ? 3 : dy < r * 0.55 ? 2 : 1, n = hw * 2 + 1, lit = max(1, round(n * 0.35));
    R(cx - hw, cy + dy, n, 1, T[t]); R(Lf ? cx - hw : cx + hw - lit + 1, cy + dy, lit, 1, T[min(4, t + 1)]); R(Lf ? cx + hw : cx - hw, cy + dy, 1, 1, T[t - 1]); } }
function monHund(e, q) {
  const P = HUN_P, { st, a, wl, wu, su, ru, raw, vl, ph, lx } = q, hk = q.hk || 0, fold = q.hd > 0, Lf = lx < 0;
  const run = st === 'mv' && abs(e.vx) > 46, walk = st === 'mv' && !run && abs(e.vx) > 5, wind = st === 'wind', strike = st === 'strike';
  const jump = a === 'hopp' || a === 'sprang', air = strike && jump, k = air ? clamp(e.vy / 220, -1, 1) * 0.5 + 0.5 : 0, s = sin(ph), c = cos(ph);
  let hipX = -9, hipY = -12, shX = 6, shY = -13 + round(q.br * 0.6), hdX = 14, hdY = -15 + round(sin(time * 1.5 + e.ph) * 0.8), jaw = q.tw > 0 ? 1 : 0, arch = 0, ta = -2.2, hack = 0, earB = 0, eye = '#ff3a2a';
  let FN = [shX + 2, 0], FF = [shX - 1, 0], HN = [hipX - 1, 0], HF = [hipX + 2, 0];
  const tuck = t => { hipY = -12 + round(3 * t); shY = -13 + round(4 * t); hdY = -13 + round(3 * t); hdX = 13; FN = [shX + 1, 0]; FF = [shX - 2, 0]; HN = [hipX + 3, 0]; HF = [hipX + 5, 0]; ta = -2.8; earB = 1; };
  if (st === 'spawn') { const u = q.sp; shY = -13 + round(3 * u); hdY = -17 - round(2 * u); jaw = 1 + round(u * 3); FN = [shX + 4, -3 * u]; ta = -1.7; hack = 1; }
  else if (wind && jump) { const kk = ease(min(1, wl * 2.2)), late = clamp((wl - 0.62) / 0.3, 0, 1), wig = late > 0 && late < 1 ? round(sin(time * 34)) : 0;   // chest to the ground, then the rump comes up and settles
    shY = -13 + round(4 * kk); hipY = -12 + round(kk) - round(3 * late); hipX = -9 + wig; hdX = 13; hdY = -12 + round(2 * kk) - round(2 * late); jaw = 1; ta = -1.2 - late * 0.5; HN = [hipX + 1, 0]; HF = [hipX + 4, 0]; FN = [shX + 5, 0]; FF = [shX + 3, 0]; earB = late > 0.5 ? 1 : 0; eye = wu > 0.6 && !q.fe ? '#f0e8d0' : eye; }
  else if (wind) { const tk = a === 'bak' ? 1 - clamp(wl / 0.35, 0, 1) : 0, kk = ease(clamp((wl - (a === 'bak' ? 0.3 : 0)) * 2.5, 0, 1));                               // sits back, head drawn back and up, jaws opening
    if (tk > 0) tuck(tk); else { hipY = -12 + round(2 * kk); shY = -13 - round(2 * kk); hdX = 14 - round(4 * kk) + round(sin(time * 50) * 0.6 * wu); hdY = -16 - round(2 * kk); jaw = 1 + round(wu * 4); hack = 1 + round(wu * 2); ta = -1.6; FN = [shX + 5, 0]; FF = [shX + 2, 0]; HN = [hipX + 1, 0]; HF = [hipX + 3, 0]; eye = wu > 0.6 && !q.fe ? '#f0e8d0' : eye; } }
  else if (air) { const sx = k < 0.75 ? 1 : 1 - (k - 0.75) * 4, dn = clamp((k - 0.6) / 0.4, 0, 1);                                                                    // full stretch; the forelegs reach down for the ground as it falls
    shX = 6 + round(3 * sx); shY = -13 + round((k - 0.5) * 9); hipY = -12 - round((k - 0.5) * 5); FN = [shX + 12 - 5 * dn, shY + 6 + 8 * dn]; FF = [shX + 10 - 5 * dn, shY + 8 + 6 * dn]; HN = [hipX - 13 + 8 * dn, hipY + 5 + 6 * dn]; HF = [hipX - 11 + 8 * dn, hipY + 7 + 4 * dn]; hdX = shX + 9; hdY = shY - 2 + round(k * 3); jaw = a === 'sprang' ? 4 : 2; ta = -3.05 + (k - 0.5) * 0.6; earB = 1; }
  else if (strike) { hipX = -11; shX = 8; shY = -11; hipY = -11; hdX = 17; hdY = -12; jaw = su < 0.55 ? 5 : 0; FN = [shX + 7, -2]; FF = [shX + 5, -1]; HN = [hipX - 6, 0]; HF = [hipX - 4, -1]; ta = -3.0; earB = 1; hack = 2; eye = '#f0e8d0'; }
  else if (q.rec) { const tk = jump ? 1 - clamp(ru / 0.4, 0, 1) : 0; if (tk > 0) tuck(tk); else { hdY = -11 + round(sin(time * 14) * 0.8); hdX = 14; jaw = 2; shY = -12; ta = -2.0 + sin(time * 9) * 0.2; FN = [shX + 3, 0]; } }
  else if (hk > 0 && fold) { shY = -13 + round(5 * hk); hipY = -12 - round(2 * hk); hdX = 15; hdY = -9 + round(hk); jaw = 1; FN = [shX + 5, 0]; FF = [shX + 3, 0]; HN = [hipX - 3, 0]; ta = -1.1; earB = 1; }       // struck from behind: the chest is slammed down, the rump kicks up
  else if (hk > 0) { arch = 2 * hk; shY = -13 - round(4 * hk); hipY = -12 + round(2 * hk); hdX = 13 - round(3 * hk); hdY = -17 - round(5 * hk); jaw = 3; FN = [shX + 5, -5 * hk]; FF = [shX + 2, -3 * hk]; HN = [hipX + 1, 0]; ta = 2.4; earB = 1; }   // thrown back: rears, forepaws off the ground
  else if (run) { const g2p = ph - 2.2; shY = -13 + round(s * 1.5); hipY = -12 + round(sin(g2p) * 1.5); hdX = 15; hdY = -14 + round(s); earB = 1; ta = e.flee > 0 ? 1.9 : -2.9; jaw = e.flee > 0 ? 0 : 1;
    FN = [shX + 3 + s * 7, -max(0, c) * 4]; FF = [shX + 1 + sin(ph - 0.5) * 7, -max(0, cos(ph - 0.5)) * 4]; HN = [hipX - 1 + sin(g2p) * 7, -max(0, cos(g2p)) * 4]; HF = [hipX + 1 + sin(g2p - 0.5) * 7, -max(0, cos(g2p - 0.5)) * 4]; }
  else if (walk) { hdY = -13 + round(s * 0.6); hipY = -12 + round(abs(s) * 0.8); ta = -2.4;
    FN = [shX + 2 + s * 4, -max(0, c) * 2]; FF = [shX - 1 - s * 4, -max(0, -c) * 2]; HN = [hipX - 1 - s * 4, -max(0, -c) * 2]; HF = [hipX + 2 + s * 4, -max(0, c) * 2]; }
  const leg = (ax, ay, F, l1, l2, nr) => { const [jx, jy, fx, fy] = monIK(ax, ay, F[0], F[1], l1, l2, 1), D = nr ? P.b : P.a, M = nr ? P.c : P.b, Lt = nr ? P.d : P.c, X = round(fx), Y = round(fy);
    enmLimb(ax, ay, jx, jy, nr ? 3 : 2, D, M, Lt, lx, nr && P.k); enmLimb(jx, jy, fx, fy - 2, 2, D, M, Lt, lx, nr && P.k); if (nr) R(jx - 1, jy - 1, 2, 2, Lt);
    R(X - 1, Y - 2, 4, 2, M); R(X - 1, Y - 2, 3, 1, Lt); R(X + 2, Y - 1, 2, 1, P.y); R(X + 3, Y - 1, 1, 1, P.z); };
  // far legs, then the tail: a string of bare vertebrae that lashes on its own
  leg(shX - 1, shY + 5, FF, 6.5, 6.8, 0); leg(hipX + 1, hipY + 3, HF, 7, 8, 0);
  { let px = hipX - 3, py = hipY + 1; for (let i = 0; i < 6; i++) { const an = ta + i * 0.16 * (ta > 0 ? -1 : 1) + sin(time * 7 + e.ph - i * 0.7) * 0.22; px += cos(an) * 2; py += sin(an) * 2; R(round(px), min(-2, round(py)), 2, 2, i & 1 ? P.x : P.y); R(round(px), min(-2, round(py)), 1, 1, i & 1 ? P.y : P.z); } }
  // trunk: a deep chest and a tucked waist, lit along the back; fibres of muscle, three ribs laid bare, the knobs of the spine
  const BL = shX - hipX;
  for (let x = hipX - 3; x <= shX + 3; x++) {
    const u = clamp((x - hipX) / BL, 0, 1); let top = round(hipY + (shY - hipY) * u - arch * sin(u * PI)), d = round(5 + 5 * u * u - 2.2 * sin(clamp((u - 0.12) / 0.5, 0, 1) * PI));
    if (x < hipX) { d = 5 - (hipX - x); top += hipX - x - 1; } else if (x > shX) { d = 9 - (x - shX) * 2; top += x - shX > 1 ? 1 : 0; } d = max(2, d);
    const lit = Lf ? u < 0.3 : u > 0.72, n1 = max(1, round(d * 0.25)) + (lit ? 1 : 0), n3 = max(1, round(d * 0.3)), rx = x - hipX;
    R(x, top, 1, d, P.c); R(x, top + 1, 1, n1, P.d); R(x, top, 1, 1, P.e); R(x, top + d - n3, 1, n3, P.b); R(x, top + d - 1, 1, 1, P.a);
    if (rx > 1 && x < shX && rx % 3 === 1 && d > 5) R(x, top + 2 + (rx & 1), 1, 2, P.b);
    if (rx === round(BL * 0.6) || rx === round(BL * 0.76) || rx === round(BL * 0.92)) { R(x, top + 2, 1, max(1, d - 4), P.x); R(x, top + 2, 1, 1, P.z); R(x + 1, top + 3, 1, max(1, d - 5), P.a); }
    if (rx >= 1 && x <= shX + 1 && rx % 3 === 0) { const hh = u > 0.55 ? hack : 0; R(x, top - 1 - hh, 2, 1 + hh, P.y); R(Lf ? x : x + 1, top - 1 - hh, 1, 1, P.z); }
    if (x >= hipX + 4 && x <= hipX + 6) R(x, top + 3, 1, 2, x === hipX + 5 ? P.G : P.g);
  }
  monHundBulge(hipX, hipY + 3, 3, Lf); monHundBulge(shX + 1, shY + 4, 3, Lf);
  // neck and the iron collar with its snapped chain
  enmLimb(shX + 2, shY + 2, hdX - 2, hdY + 2, 4, P.b, P.c, P.d, lx);
  { const nx = round((shX + hdX) / 2) + 1, ny = round((shY + hdY) / 2); R(nx - 1, ny - 1, 3, 7, P.k); R(nx, ny, 1, 5, P.t); R(nx, ny, 1, 1, P.u);
    for (let j = 0; j < 5; j++) { const o = round(sin(time * 6 + e.ph + j * 0.5) * j * 0.35 - vl * j * 0.5); R(nx + o, ny + 5 + j, 1, 1, j & 1 ? P.s : P.u); } }
  leg(hipX - 1, hipY + 3, HN, 7, 8, 1); leg(shX + 2, shY + 5, FN, 6.5, 6.8, 1);
  // head: the bare skull, a long jaw on a hinge; the eye is the only live thing in it
  { const hx = hdX, hy = hdY, jy = hy + 2;
    if (earB) { R(hx - 7, hy - 3, 4, 2, P.c); R(hx - 7, hy - 3, 3, 1, P.d); } else { R(hx - 3, hy - 7, 2, 4, P.c); R(Lf ? hx - 3 : hx - 2, hy - 7, 1, 3, P.d); R(hx - 4, hy - 4, 1, 2, P.b); }
    if (jaw > 1) { R(hx + 1, jy, 6, max(1, jaw - 1), P.g); R(hx + 2, jy, 3, max(1, jaw - 2), '#3a0810'); }
    enmLn(hx - 1, jy, hx + 7, jy + jaw, P.k, 3); enmLn(hx - 1, jy + 1, hx + 7, jy + 1 + jaw, P.x, 2); enmLn(hx, jy + 1, hx + 7, jy + 1 + jaw, P.y, 1); R(hx + 6, jy - 1 + jaw, 1, 2, P.z); R(hx + 4, jy - 1 + round(jaw * 0.6), 1, 2, P.z); R(hx + 2, jy + round(jaw * 0.3), 1, 1, P.y);
    enmMap(HUN_SKULL, hx, hy, lx); R(hx + 4, hy + 2, 1, 2, P.z); R(hx + 6, hy + 2, 1, 1, P.y); R(hx + 8, hy + 2, 1, 3, P.z);
    R(hx + 1, hy - 2, 1, 1, eye); if (eye !== '#ff3a2a') R(hx, hy - 2, 1, 1, eye);
    q.GL.push([hx + 1, hy - 2, 6, 'rgba(255,60,40,0.9)', 0.5 + (q.fe ? 0 : wu * 0.35)]); q.TG = [hx + 3, hy, a === 'hopp' ? '#ffb04a' : '#f0e8d0']; }
}
function monHundAI(e, dt, h, X) {
  const M = MON.def.hund, dx = h.x - e.x, ad = abs(dx), A = M.atk[e.atk] || M.atk.bett;
  switch (e.st) {
    case 'mv': {
      e.cd -= dt; e.sp -= dt; e.face = dx >= 0 ? 1 : -1; e.upT = h.y < GY - 30 ? (e.upT || 0) + dt : 0; if (e.flee > 0) e.flee -= dt;
      /* prowls at its place in the ring (monSlot), pacing a few steps to and fro; only the hound that holds a token runs in */
      let tx = e.x, k = 1;
      if (X.ok) { if (e.flee > 0) { tx = e.x - e.face * 60; k = 1.15; } else if (e.go > 0) { tx = h.x - e.face * 22; k = 1.1; }
        else { tx = monSlot(e, h, X); if (abs(tx - e.x) < 40) k = 0.6; if (enmTaunt(e) > 0) tx = e.x; } }
      tx = clamp(tx, X.lo + 4, X.hi - 4); const want = abs(tx - e.x) > 4 ? sign(tx - e.x) : 0;
      e.vx += (want * M.spd * X.fast * k - e.vx) * min(1, dt * 9);
      if (X.ok && !(e.flee > 0) && e.y >= GY - 1) {
        if (e.go > 0) { e.go -= dt;                                            // token in hand: run in and bite, or leap at a hero on a ledge
          if (e.upT > 0.3) { if (ad < 110) monBegin(e, 'sprang'); }
          else if (ad < M.range && abs(h.y - e.y) < 30) monBegin(e, 'bett');
          if (e.st === 'mv' && e.go <= 0) { e.go = 0; e.tk = ''; e.cd = monR(e, 0.5, 0.9); } }
        else if (e.cd <= 0) { const land = h.x + (dx >= 0 ? 1 : -1) * 46;
          if (e.upT > 0.4) { if (ad < 120) { if (monAsk(e, h, 'm')) monBegin(e, 'sprang'); else e.cd = 0.25; } else if (monAsk(e, h, 'm')) e.go = 1.5; else e.cd = 0.25; }
          else if (h.y < GY - 12) e.cd = 0.25;
          else if (e.sp <= 0 && ad > 40 && ad < 130 && land > X.lo + 6 && land < X.hi - 6) { if (monAsk(e, h, 'm')) { e.sp = monR(e, 3.5, 5.5); monBegin(e, 'hopp'); } else e.cd = 0.25; }
          else if (monAsk(e, h, 'm')) e.go = 1.6; else e.cd = 0.25; } }
      break; }
    case 'wind': if (e.t > A.wind / X.wf) { e.st = 'strike'; e.t = 0; e.did = false; e.snap = 0;
        if (e.atk === 'hopp') { const tx = clamp(h.x + (dx >= 0 ? 1 : -1) * 46, X.lo + 4, X.hi - 4), T = 2 * 275 / 760; e.vy = -275; e.y = min(e.y, GY - 1); e.vx = clamp((tx - e.x) / T, -300, 300); e.face = sign(e.vx) || e.face; noise(0.12, 700, 0.14, 0.8, 0, 1600); }
        else if (e.atk === 'sprang') { const hgt = clamp(e.y - (h.y - 14) + 12, 26, 110); e.vy = -sqrt(2 * 760 * hgt); e.y = min(e.y, GY - 1); e.vx = clamp(dx / (-e.vy / 760 * 1.5), -240, 240); e.face = dx >= 0 ? 1 : -1; noise(0.12, 700, 0.14, 0.8, 0, 1600); }
        else { e.vx = e.face * 215; noise(0.1, 1100, 0.14, 0.8, 0, 2200); } } break;
    case 'strike': {
      const down = (e.t > 0.1 && e.y >= GY - 0.5) || e.t > 1.6;
      if (e.atk === 'hopp') { if (down) { e.vx *= 0.2; dust(e.x, 4); e.face = dx >= 0 ? 1 : -1; e.st = 'wind'; e.t = 0; e.atk = 'bak'; e.did = false; tone(95, 60, 0.28, 0.12, 'sawtooth'); } }
      else if (e.atk === 'sprang') { if (!e.did && e.t > 0.08 && ad < 13 && abs((h.y - 18) - (e.y - 9)) < 22) { e.did = true; monHit(e, h, M.dmg, sign(e.vx) || e.face); }
        if (down) { dust(e.x, 4); e.vx *= 0.3; e.st = 'rec'; e.t = 0; } }
      else { if (e.t > A.st * 0.5) e.vx *= 1 - min(1, dt * 14);
        if (!e.did && e.t > 0.04 && e.t < A.st * 0.8) { const f = dx * e.face; if (f > -6 && f < M.reach && abs(h.y - e.y) < 26) { e.did = true; if (monHit(e, h, M.dmg, e.face)) kickX += e.face * 2; } }
        if (!e.snap && e.t > A.st * 0.55) { e.snap = 1; noise(0.04, 2600, 0.2, 3); }
        if (e.t > A.st) { e.st = 'rec'; e.t = 0; } }
      break; }
    case 'rec': e.go = 0; if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = monR(e, 1.3, 2.2) / X.fast; if (!e.elite && !e.fl1 && e.hp < e.max * 0.5) { e.fl1 = 1; e.flee = 0.75; } } break; // a wounded hound yelps and backs off, once
  }
}

/* ================= GRAVRIDDARE: a dead knight behind a coffin lid, grave candles guttering on his helm =================
   the lid stops light blows from the front; a heavy blow breaks his guard, his back is open, and his own overhead leaves the sword stuck */
/* GRAVRIDDARE, painted (install 13). Parts are maps lit from the upper back; enmMap turns the light when he faces left.
   Steel abcde, coffin wood wxyz, grave linen lmn; brass u v and the leather belt r s are fixed. Family glint: the watch. */
const RID_P = { a: '#14121c', b: '#383646', c: '#5e5c78', d: '#a8a6c2', e: '#e4e2f2', k: '#07050a', w: '#22140e', x: '#472c1a', y: '#70492a', z: '#a47a44', u: '#7a5a20', v: '#c8963c', l: '#5a5048', m: '#8a8474', n: '#d8d0b8', r: '#2a1a12', s: '#5a3a24' }, RID_G = ['abcde', 'wxyz', 'lmn'], RID_EYE = '#a8c0d2';
/* cuirass: gorget, a breast that swells to the front, a waist, the belt, two lames of fauld */
const RID_BODY = { p: RID_P, g: RID_G, a: [5, 14], r: [
  '...cddcb....',
  '..deddccb...',
  '.deeedddcb..',
  '.deedddddcba',
  '.deeddddccba',
  '.ddedddcccba',
  '.dddddccccba',
  '..ddddcccbba',
  '..cdddccbbba',
  '..cddccbbba.',
  '...cccbbaa..',
  '..rssssrrr..',
  '..cdccbbbba.',
  '.cddccbbbbaa',
  '.cdcccbbbaaa'] };
/* great helm: a flat-topped barrel, the sight cut right through to the front edge, one breathing slit under it */
const RID_HELM = { p: RID_P, g: RID_G, a: [4, 11], r: [
  '..ddddcc.',
  '.eeeeddcb',
  '.eddddccb',
  '.edddcccb',
  '.edckkkkk',
  '.eddccbcb',
  '.edccbkbb',
  '.edccbkba',
  '.eddcbbba',
  '.edccbbba',
  '..dccbba.',
  '..abbbaa.'] };
const RID_PAUL = { p: RID_P, g: RID_G, a: [3, 0], r: [
  '..eedc..',
  '.eeddccb',
  'eedddccb',
  'eddddcbb',
  'dddccbba',
  '.ccbbaa.'] };
/* the coffin lid he carries for a shield: shouldered planks, narrow at the head, tapering to the foot */
const RID_LID = { p: RID_P, g: RID_G, a: [6, 0], r: [6, 6, 8, 8, 10, 10, 12, 12, 12, 12, 10, 10, 10, 10, 10, 10, 8, 8, 8, 8, 8, 8, 6, 6, 6, 6, 6].map(w => { const y = Math.round((w - 2) * 0.45); return '.'.repeat((12 - w) / 2) + 'z' + 'y'.repeat(y) + 'x'.repeat(w - 2 - y) + 'w' + '.'.repeat((12 - w) / 2); }) };
const RID_LW = RID_LID.r.map(s => { let a = 0, b = s.length - 1; while (s[a] === '.') a++; while (s[b] === '.') b--; return [a - 6, b - a + 1]; });
function monRidd(e, q) {
  const P = RID_P, { st, a, wl, wu, su, ru, raw, mov, s, c, lx } = q, hk = q.hk || 0, fold = q.hd > 0, L = lx < 0;
  const hugg = a === 'hugg', wind = st === 'wind', strike = st === 'strike', rec = st === 'rec', gb = e.gb > 0 && !wind && !strike && !rec ? min(1, e.gb * 3) : 0, tu = sin(clamp((e.turn || 0) / 0.5, 0, 1) * PI);
  let lean = 1, crouch = 0, spread = 0, shx = 9, shy = -37, shw = 1, ax = -5, ay = 8, sa = -1.95, swF = 0, headB = 0, headD = q.br > 0.55 ? -1 : 0, eye = RID_EYE;
  if (wind && hugg) { const k1 = ease(min(1, wl * 2));                               // the sword goes up and back over the helm, the lid sinks, he leans away from the blow he is about to give
    lean = 1 - 5 * wu; ax = -5 + k1; ay = 8 - 21 * k1; sa = -1.95 - 0.5 * k1 + (wl > 0.5 ? sin(time * 40) * 0.03 : 0); shx = 9 - wu; shy = -37 + 5 * wu; crouch = 1.5 * wu; headB = wu; headD = 0; eye = wu > 0.6 ? '#ffffff' : eye; }
  else if (strike && hugg) { const z = 1 - (1 - su) ** 3; lean = -4 + 11 * z; ax = -4 + 15 * z; ay = -13 + 25 * z; sa = -2.45 + 3.3 * z; crouch = 3 * z; shx = 8 - 3 * z; shy = -32 + 2 * z; swF = 1; spread = 3 * z; headD = round(z); }
  else if (rec && hugg) { const k = ease(clamp((ru - 0.55) / 0.45, 0, 1)), tug = ru < 0.5 ? (sin(time * 30) > 0 ? 1 : 0) : 0;   // the blade is in the floor: two tugs, then he hauls it home
    lean = 7 - 6 * k - tug; ax = 11 - 16 * k; ay = 12 - 4 * k; sa = 0.85 - 2.8 * k; crouch = 3 * (1 - k); shx = 5 + 4 * k; shy = -30 - 7 * k; swF = k < 0.6 ? 1 : 0; spread = 3 * (1 - k); headD = k < 0.5 ? 1 : 0; }
  else if (wind) { const k1 = ease(min(1, wl * 2.2)); lean = 1 - 3 * k1; shx = 9 - 7 * k1; shy = -36; crouch = 2 * k1; sa = -1.95 - 0.5 * k1; headD = 0; eye = wu > 0.6 ? '#ffffff' : eye; }   // the lid is drawn back to the chest
  else if (strike) { const z = 1 - (1 - su) ** 3; lean = -2 + 9 * z; shx = 2 + 17 * z; shy = -36; crouch = 2; spread = 4 * z; sa = -2.45 + 0.3 * z; }
  else if (rec) { const k = ease(ru); lean = 7 - 6 * k; shx = 19 - 10 * k; shy = -34 - 3 * k; spread = 4 * (1 - k); crouch = 2 * (1 - k); }
  else if (hk > 0 && fold) { lean = 1 + 5 * hk; headB = -hk; headD = round(2 * hk); shx = 10 + 2 * hk; shy = -37 + 7 * hk; crouch = 3 * hk; sa = -1.95 + 1.1 * hk; ay = 8 + 2 * hk; spread = 2 * hk; }   // struck from behind: folds over the lid
  else if (hk > 0) { lean = 1 - 6 * hk; headB = 2 * hk; headD = 0; shx = 9 + 4 * hk; shy = -37 - 5 * hk; ax = -6; ay = 9; sa = -1.95 - 1.1 * hk; spread = 2 * hk; }                                 // thrown back, lid flung up
  else if (gb > 0) { lean = 4 * gb + sin(time * 3 + e.ph) * 1.2; shx = 11; shy = -37 + 11 * gb; crouch = 2 * gb; sa = -1.95 - 1.85 * gb; ax = -6; ay = 10; headB = -gb; headD = round(gb); }
  else if (tu > 0) { shw = 1 - 0.6 * tu; shx = 9 - 6 * tu; lean = 1 - tu; }
  if (e.blk > 0) { shx -= 2; lean -= 1; }
  const by = mov ? round(max(0, s) * 1.5) : 0, hipX = -1, hipY = -18 + by + round(crouch), LN = round(lean), SX = hipX + LN, SY = hipY - 14, st8 = clamp(abs(e.vx) / 60, 0, 1);
  const leg = (bx, sg, fr) => { const fxT = bx + sg * (s * 4 + spread) + (fr ? 2 : -2), fyT = -max(0, sg * c) * (mov ? 2 : 0), [kx, ky, fx, fy] = monIK(bx, hipY, fxT, fyT, 9, 9.5, -1), D = fr ? P.b : P.a, Mi = fr ? P.c : P.b, Li = fr ? P.d : P.c, X = round(fx), Y = round(fy);
    enmLimb(bx, hipY, kx, ky, 4, D, Mi, Li, lx, fr && P.k); enmLimb(kx, ky, fx, fy - 3, 3, D, Mi, Li, lx, fr && P.k);
    R(kx - 2, ky - 2, 4, 4, Mi); R(kx - 2, ky - 2, 4, 1, Li); R(kx + (L ? -2 : 1), ky - 1, 1, 2, Li); R(kx - 2, ky + 1, 4, 1, D); if (fr) R(kx + (L ? -2 : 1), ky - 2, 1, 1, P.e);          // knee cop
    R(X - 2, Y - 3, 4, 1, Li); R(X - 2, Y - 2, 7, 2, Mi); R(X - 2, Y - 2, 5, 1, Li); R(X + 3, Y - 1, 2, 1, D); R(X - 2, Y - 1, 5, 1, D); if (fr) R(X + (L ? -2 : 4), Y - 2, 1, 1, P.e); };   // sabaton
  const sword = () => { const hx = SX - 2 + ax, hy = SY + 1 + ay, [ex, ey] = monIK(SX - 2, SY + 2, hx, hy, 7, 7, 1), cs = cos(sa), sn = sin(sa), D = swF ? P.b : P.a, Mi = swF ? P.c : P.b, Li = swF ? P.d : P.c;
    if (strike && hugg && !raw) for (let i = 17; i >= 0; i--) { const an = sa - 0.1 - i * 0.07, rr = 26 - (i >> 3); if (su > 0.08 && su < 0.75 && i < 18 - su * 16 && an > -2.6) R(hx + cos(an) * rr - 1, hy + sin(an) * rr - 1, i < 12 ? 3 : 2, i < 12 ? 3 : 2, i < 5 ? '#ffffff' : i < 11 ? P.e : P.d); }   // the cut: three hard tones, newest brightest
    enmLimb(SX - 2, SY + 2, ex, ey, 3, D, Mi, Li, lx, swF && P.k); enmLimb(ex, ey, hx, hy, 3, D, Mi, Li, lx, swF && P.k); R(ex - 1, ey - 1, 3, 3, Mi); R(ex - 1, ey - 1, 2, 1, Li);
    enmLn(hx - cs * 5, hy - sn * 5, hx - cs * 2, hy - sn * 2, P.s, 1); R(hx - cs * 6 - 1, hy - sn * 6 - 1, 2, 2, P.v); R(hx - cs * 6 - 1, hy - sn * 6 - 1, 1, 1, '#ffe6a0');                   // grip and pommel
    { const bx0 = hx + cs * 2, by0 = hy + sn * 2, bx1 = hx + cs * 24, by1 = hy + sn * 24, up = abs(cs) < abs(sn);                                                                              // blade: lit edge, flat, dark fuller side
      enmLn(bx0 - 1, by0 - 1, bx1 - 1, by1 - 1, P.c, 3); if (up) { enmLn(bx0 + (L ? -1 : 1), by0 - 1, bx1 + (L ? -1 : 1), by1 - 1, P.e, 1); enmLn(bx0, by0 - 1, bx1, by1 - 1, P.d, 1); } else { enmLn(bx0 - 1, by0 - 1, bx1 - 1, by1 - 1, P.e, 1); enmLn(bx0 - 1, by0, bx1 - 1, by1, P.d, 1); }
      enmLn(bx1, by1, hx + cs * 27, hy + sn * 27, P.d, 2); R(hx + cs * 28, hy + sn * 28, 1, 1, '#ffffff'); enmLn(hx + cs * 8, hy + sn * 8, hx + cs * 12, hy + sn * 12, '#6a3a26', 1); }              // an old stain near the guard
    enmLn(hx + cs - sn * 4 - 1, hy + sn + cs * 4 - 1, hx + cs + sn * 4 - 1, hy + sn - cs * 4 - 1, P.k, 3); enmLn(hx + cs - sn * 4, hy + sn + cs * 4, hx + cs + sn * 4, hy + sn - cs * 4, P.v, 1); R(hx + cs - sn * 4, hy + sn + cs * 4, 1, 1, P.u); // crossguard
    R(hx - 1, hy - 1, 3, 3, Mi); R(hx - 1, hy - 1, 2, 1, Li); if (hugg && wind) q.TG = [hx + cs * 26, hy + sn * 26, '#ffffff']; };
  // burial cloak, then (at rest) the sword arm behind the body
  enmCloth(SX - 4, SY + 2, 8, 27, st8, '#17111c', '#2a1f30', '#40304a', 1.3, e.ph, 3, '#5a4666');
  if (!swF) sword();
  leg(hipX - 1, -1, 0);
  // a strip of winding sheet hangs from the belt
  for (let i = 0; i < 3; i++) { const len = 9 - i * 2 + round(sin(time * 4 + e.ph + i) * 0.7), sw = round(sin(time * 3 + e.ph) * 0.6 - q.vl * 0.8); R(hipX + 1 + i + (i ? sw : 0), hipY + 1, 1, len, i === 1 ? P.n : P.m); R(hipX + 1 + i + sw, hipY + len, 1, 1, P.l); }
  leg(hipX + 2, 1, 1);
  // cuirass, with a sash of grave linen across the breast and three rivets down the lit side
  enmMap(RID_BODY, hipX, hipY, lx, LN);
  { const sh = d => hipX + round(LN * d / 14); for (let i = 0; i < 7; i++) { const d = 12 - i, x = sh(d) - 3 + i; R(x, hipY - d, 2, 1, i & 1 ? P.m : P.n); R(x + 2, hipY - d, 1, 1, P.l); }
    R(sh(3) + 2, hipY - 3, 2, 2, P.v); R(sh(3) + 2, hipY - 3, 1, 1, '#ffe6a0'); }
  // great helm; two grave candles are stuck to the crown with their own wax
  { const HX = SX + 1 - round(headB), HY = SY - 1 + headD, lit = !(e.gb > 0) && st !== 'hurt' && !(hk > 0), fk = floor(time * 13 + e.ph * 7) % 3;
    enmMap(RID_HELM, HX, HY, lx); R(HX + 2, HY - 7, 2, 1, eye); R(HX - 3, HY - 10, 8, 1, P.v); R(HX + (L ? 3 : -3), HY - 10, 2, 1, '#ffe6a0');                                  // sight glint; a riveted band round the collar
    R(HX - 3, HY, 7, 1, P.a); R(HX - 2, HY - 14, 2, 3, P.n); R(HX - 2 + (L ? 0 : 1), HY - 14, 1, 3, P.m); R(HX - 3, HY - 11, 1, 2, P.n); R(HX + 2, HY - 12, 2, 1, P.n); R(HX + 2 + (L ? 0 : 1), HY - 12, 1, 1, P.m); R(HX + 4, HY - 11, 1, 2, P.n);
    if (lit) { R(HX - 2 + (L ? 1 : 0), HY - 17 - (fk === 1 ? 1 : 0), 1, 3 + (fk === 1 ? 1 : 0), '#ff7a3a'); R(HX - 2 + (L ? 1 : 0), HY - 16, 1, 2, '#ffe6ae'); R(HX + 2 + (L ? 1 : 0), HY - 15 - (fk === 2 ? 1 : 0), 1, 3 + (fk === 2 ? 1 : 0), '#ff7a3a'); R(HX + 2 + (L ? 1 : 0), HY - 14, 1, 2, '#ffe6ae'); q.GL.push([HX, HY - 15, 10, 'rgba(255,170,80,0.9)', 0.45 + 0.1 * (fk & 1)]); }
    else if (!raw) { const u = floor(time * 6 + e.ph) % 4; R(HX - 2 + (u & 1), HY - 16 - u, 1, 2, '#8a8474'); R(HX + 3 - (u & 1), HY - 14 - u, 1, 2, '#5a5048'); }
    q.GL.push([HX + 3, HY - 7, 6, 'rgba(168,192,210,0.9)', lit ? 0.5 + wu * 0.3 : 0.2]); }
  // shield arm, the striking sword in front of the body, then the coffin lid over everything
  { const [ex, ey, hx, hy] = monIK(SX + 2, SY + 3, shx - 1, shy + 12, 6, 6, -1); enmLimb(SX + 2, SY + 3, ex, ey, 3, P.b, P.c, P.d, lx, P.k); enmLimb(ex, ey, hx, hy, 3, P.b, P.c, P.d, lx, P.k); }
  if (swF) sword();
  { const cx = round(shx), top = round(min(shy, -26)), bl = e.blk > 0 && !raw;
    if (shw > 0.8) { for (let r = 0; r < 27; r++) R(cx + RID_LW[r][0] - 1, top + r, RID_LW[r][1] + 2, 1, P.k); R(cx - 3, top - 1, 6, 1, P.k); R(cx - 3, top + 27, 6, 1, P.k); enmMap(RID_LID, cx, top, lx);
      R(cx - 2, top + 1, 1, 25, P.x); R(cx + 2, top + 1, 1, 25, P.w);
      for (const r of [7, 21]) { const [x0, w] = RID_LW[r]; R(cx + x0, top + r, w, 1, P.b); R(cx + x0 + (L ? 0 : w - 3), top + r, 3, 1, P.c); R(cx + x0 + 1, top + r, 1, 1, P.e); R(cx + x0 + w - 2, top + r, 1, 1, P.d); }   // iron straps, riveted
      R(cx - 1, top + 10, 2, 9, P.u); R(cx - 3, top + 12, 6, 2, P.u); R(cx + (L ? -1 : 0), top + 10, 1, 9, P.v); R(cx - 3, top + 12, 6, 1, P.v); R(cx + (L ? -1 : 0), top + 10, 1, 1, '#ffe6a0');                             // the brass cross
      R(cx + (L ? -4 : 3), top + 2, 2, 1, P.w); R(cx + (L ? 3 : -4), top + 23, 1, 3, P.w); }                                                                                                                            // two splits in the planks
    else for (let r = 0; r < 27; r++) { const hw = max(2, round(RID_LW[r][1] * shw / 2)); R(cx - hw - 1, top + r, hw * 2 + 2, 1, P.k); R(cx - hw, top + r, hw * 2, 1, r === 7 || r === 21 ? P.c : P.y); R(cx + (L ? -hw : hw - 1), top + r, 1, 1, r === 7 || r === 21 ? P.d : P.z); R(cx + (L ? hw - 1 : -hw), top + r, 1, 1, P.w); }
    if (bl) for (let r = 0; r < 27; r += 2) { const [x0, w] = RID_LW[r]; R(cx + x0, top + r, w, 1, '#fff6d0'); }                                                   // a blow rings off it: hard bright bars, one frame language with the hit
    if (strike && !hugg && !raw) for (let i = 0; i < 3; i++) R(cx - 9 - round(su * 9) - i * 3, top + 5 + i * 8, 7 + round(su * 6) - i * 2, 1, i & 1 ? P.z : P.n);
    if (!(hugg && wind)) q.TG = [cx + 2, top + 10, '#ffe6a0']; }
  // pauldron on the shield shoulder
  enmMap(RID_PAUL, SX + 1, SY - 1, lx); R(SX + (L ? 3 : 0), SY - 1, 1, 1, '#ffffff');
  if (gb > 0 && !raw) for (let i = 0; i < 3; i++) { const an = time * 5 + i * 2.1; R(SX + 1 + cos(an) * 7, SY - 16 + sin(an) * 2, 1, 1, i & 1 ? '#ffe6ae' : '#ffffff'); }
}
function monRiddGuard(e, dir) { return !(e.gb > 0) && e.face === -dir && (e.st === 'mv' || e.st === 'wind' || (e.st === 'strike' && e.atk === 'stot')); }
function monRiddAI(e, dt, h, X) {
  const M = MON.def.riddare, dx = h.x - e.x, ad = abs(dx), want = dx >= 0 ? 1 : -1, A = M.atk[e.atk] || M.atk.hugg;
  if (e.blk > 0) e.blk -= dt;
  if (e.gb > 0) { e.gb -= dt; if (e.gb <= 0 && e.st === 'mv') { tone(700, 1100, 0.12, 0.06, 'triangle'); for (let i = 0; i < 4; i++) part(e.x + rnd(-3, 3), e.y - 56, rnd(-10, 10), -rnd(10, 30), 0.4, '#ffb04a', { add: 1 }); } }
  switch (e.st) {
    case 'mv': { e.cd -= dt; e.upT = h.y < GY - 30 ? (e.upT || 0) + dt : 0;
      if (e.gb > 0 || !X.ok) { e.vx -= e.vx * min(1, dt * 8); e.turn = 0; break; }
      if (want !== e.face) { e.turn = (e.turn || 0) + dt * X.fast; e.vx -= e.vx * min(1, dt * 8); if (e.turn > M.turn) { e.face = want; e.turn = 0; noise(0.08, 500, 0.08); } break; }
      { const stop = e.rd || 32; e.turn = 0; e.vx += ((ad > stop + 78 ? e.face * 1.7 : ad > stop ? e.face : ad < stop - 12 ? -e.face * 0.5 : 0) * M.spd * X.fast - e.vx) * min(1, dt * 6); }
      if (e.cd <= 0 && e.y >= GY - 1) {
        if (h.y > GY - 30 && ad < 30 && abs(h.y - e.y) < 30 && (e.blkN >= 2 || (e.an & 1))) { if (monAsk(e, h, 'm')) { e.blkN = 0; monBegin(e, 'stot'); noise(0.2, 300, 0.12, 1, 0, 700); } else e.cd = 0.25; }
        else if (ad < M.range && h.y > e.y - 64) { if (monAsk(e, h, 'm')) { monBegin(e, 'hugg'); noise(0.5, 1800, 0.05, 4, 0, 3200); } else e.cd = 0.25; } }
      break; }
    case 'wind': e.turn = 0; if (e.t > A.wind / X.wf) { e.st = 'strike'; e.t = 0; e.did = false; if (e.atk === 'stot') { e.vx = e.face * 210; noise(0.14, 500, 0.25, 0.8, 0, 1400); } else noise(0.16, 800, 0.25, 0.8, 0, 2400); } break;
    case 'strike': {
      if (e.atk === 'stot') { if (e.t > 0.1) e.vx *= 1 - min(1, dt * 12);
        if (!e.did && e.t > 0.03 && e.t < 0.15) { const f = dx * e.face; if (f > -4 && f < 27 && abs(h.y - e.y) < 30) { e.did = true; if (monHit(e, h, M.dmg2, e.face)) { h.vx = e.face * 270; sfx.clang(); shake = max(shake, 5); kickX += e.face * 4; } } } }
      else if (!e.did && e.t > A.st * 0.45) { e.did = true; const f = dx * e.face, ix = e.x + e.face * 31; if (f > -4 && f < M.reach && h.y > e.y - 66) monHit(e, h, M.dmg, e.face);
        dust(ix, 8); sparks(ix, GY - 2, 8); shake = max(shake, 5); if (typeof wQuake === 'function') wQuake(ix, 0.4); kickY += 3; sfx.clang(); noise(0.2, 140, 0.5, 0.8, 0, 60);
        for (const p of props) if (!p.dead && abs(p.x - ix) < 16) hitProp(p, 5, e.face, true);
        if (e.elite === 'skold') shots.push({ x: e.x + e.face * 26, y: GY - 6, vx: e.face * 130, vy: 0, life: 0.6, wave: 1 }); }
      if (e.t > A.st) { e.st = 'rec'; e.t = 0; } break; }
    case 'rec': if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = monR(e, 1.0, 1.7) / X.fast; } break;
  }
}
/* frontal light blows ring off the lid; a heavy one from the front lands at half strength but breaks the guard */
function monRiddPre(e, d, dir, heavy) {
  if (!monRiddGuard(e, dir)) return;
  const hx = e.x - dir * 9, hy = e.y - 24, h = H0;
  if (heavy) { e.gb = 1.5; e.blkN = 0; sparks(hx, hy, 14); sfx.clang(); dmgNum(hx, hy - 20, 'GARDEN BRUTEN', '#ffe08a', 1); for (let i = 0; i < 5; i++) part(e.x + rnd(-3, 3), e.y - 56, rnd(-12, 12), -rnd(8, 26), rnd(0.5, 1), '#8a8088', { s: 2, a: 0.45, dr: 1.5, g: -14 }); return d * 0.5; }
  critF = false; e.blk = 0.16; e.blkN = (e.blkN || 0) + 1; e.blkT = (e.blkT || 0) + 1;
  if (e.blkT >= (e.elite === 'skold' ? 3 : 5)) { e.blkT = 0; e.gb = 1.5; e.blkN = 0; dmgNum(hx, hy - 24, 'GARDEN BRUTEN', '#ffe08a', 1); sparks(hx, hy, 12); shake = max(shake, 4); } e.vx = dir * 45; sparks(hx, hy, 10); impact(hx, hy, 11, 3); sfx.clang(); hs = max(hs, 0.04); shake = max(shake, 2); kickX -= dir * 2; if (h && h.st !== 'dead') h.vx = -dir * 70;
  dmgNum(hx, hy - 14, 'BLOCKAD', '#b8b6d0'); return false;
}

MON.def.hund.draw = monHund; MON.def.hund.ai = monHundAI; MON.def.hund.rate = 10;
MON.def.hund.post = (e, hp0) => { if (e.hp < hp0 && e.hp > 0) { e.go = 0; tone(900, 500, 0.12, 0.05, 'triangle'); } };
MON.def.riddare.draw = monRidd; MON.def.riddare.ai = monRiddAI; MON.def.riddare.rate = 5; MON.def.riddare.pre = monRiddPre;
MON.def.riddare.post = (e, hp0) => { if (e.hp < hp0 && e.st === 'hurt') e.vx *= 0.45; e.turn = 0; };
MON.def.riddare.gibs = null;   // its pieces are cut from its own picture (monOwn)

function monPoly(P, col, gr) { let y0 = 1e9, y1 = -1e9; const n = P.length, xs = []; for (const p of P) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } y0 = round(y0); y1 = round(y1);
  for (let y = y0; y <= y1; y++) { xs.length = 0; const yc = y + 0.01; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((u, v) => u - v);
    for (let i = 0; i + 1 < xs.length; i += 2) { const xa = round(xs[i]), xb = round(xs[i + 1]); R(xa - gr, y - gr, xb - xa + 1 + gr * 2, 1 + gr * 2, col); } } }
function monFlies(x, y, e, n) { if (WH) return; for (let i = 0; i < n; i++) { const an = time * (5 + i * 1.7) + e.ph * (i + 1); R(x + cos(an) * (5 + i * 2), y + sin(an * 1.3) * 4, 1, 1, i & 1 ? '#0c0a10' : '#2a2a20'); } }

/* ================= HÄNGLING: a hanged corpse that never came down =================
   it rides its rope above the fight, lets itself down to retch bile, or drops low, hauls back and swings through like a bell clapper.
   Hitting it sets it swinging; after a swing it has to climb the rope hand over hand, and that is when it can be cut down. */
const HANG_P = { f: '#1a2824', g: '#3a584c', h: '#6a8e76', i: '#a6c8a0', l: '#3c362e', m: '#70665a', n: '#a89e88', p: '#dcd4bc', s: '#4a3a28', t: '#7c6442', u: '#ac9060', v: '#d6be88', k: '#0a0806', o: '#141a18' }, HANG_G = ['fghi', 'lmnp', 'stuv'];
/* the head: a burlap sack tied off at the crown, one torn eyehole, a slit sawn for the mouth */
const HANG_HEAD = { p: HANG_P, g: HANG_G, a: [4, 9], r: [
  '...vu....',
  '..vvuut..',
  '.vvuuuts.',
  'vvuuuttts',
  'vuuutkkts',
  'vuuttkkts',
  'uutttttss',
  'uttskskss',
  '.ttttsss.',
  '..sssss..'] };
/* the trunk: a winding sheet rotted open over the ribs, shoulders dragged up by the rope */
const HANG_BODY = { p: HANG_P, g: HANG_G, a: [5, 13], r: [
  '...pnmhh...',
  '..ppnmhihg.',
  '.ppnmmgihgf',
  '.pnnmkhihgf',
  '.pnnmmkgggf',
  '.ppnmmkhihf',
  '..pnnmmkggf',
  '..pnnmmkhif',
  '..ppnmmmkgf',
  '...pnnmmkf.',
  '...pnnmmml.',
  '...ppnmmll.',
  '..ppnnmmll.',
  '.pppnnmmmll'] };
function monHang(e, q) {
  const P = HANG_P, { st, a, wl, wu, su, raw, lx } = q, hk = q.hk || 0, BI0 = '#9ac83c', BI1 = '#e0ff8a';
  const wind = st === 'wind', strike = st === 'strike', rec = st === 'rec', sl = a === 'slang', sk = -sin(e.ang || 0) * e.face, lg = clamp(-(e.av || 0) * e.face * 3, -4, 4), xo = h => round(sk * h);
  const tw = q.tw > 0.3 ? 1 : 0, hpx = xo(20), shx = xo(31);
  let hdx = 2, hdy = q.br > 0.4 ? 0 : 1, tlx = 0, jaw = 0, bulge = 0, spew = 0, up1 = 0, up2 = 0, eye = '#d8f070';
  let F = [hpx + 1 + lg * 0.8 + sin(time * 1.3 + e.ph) * 0.8, -4], H1 = [shx + 6 + lg + tw, -15 - tw], H2 = [shx - 6 + lg, -16];
  if (wind && sl) { const k = ease(min(1, wl * 2.2)), tr = wl > 0.45 ? round(sin(time * 34)) : 0;           // hauls itself up the rope and curls: knees to the chest
    F = [hpx + 5 * k, -4 - 6 * k]; H1 = [xo(42) + 3, -36 - 9 * k + tr]; H2 = [xo(42), -35 - 6 * k]; up1 = up2 = 1; hdx = 2 - round(2 * k); hdy = 1 - round(k); tlx = -k; eye = wu > 0.6 ? '#ffffff' : eye; }
  else if (strike && sl) { const z = sin(min(1, su * 1.4) * PI), o = ease(min(1, su * 5));                     // the clapper: legs lash out in front, arms and rags stream behind
    F = [hpx + 5 + 10 * z, -6 - 11 * z]; H1 = [shx + 3 - 14 * o, -36 + 9 * o]; H2 = [shx - 12 * o, -35 + 12 * o]; hdx = 3; hdy = 1; tlx = 1; jaw = 2; }
  else if (wind) { const k = ease(min(1, wl * 2.4)), tr = wl > 0.4 ? round(sin(time * 30)) : 0;               // rears back, the sack swells, both hands at the throat
    hdx = 2 - round(4 * k); hdy = -round(k); bulge = wu > 0.3 ? 1 + (sin(time * 22) > 0 ? 1 : 0) : 0; H1 = [shx + 4 - k, -33 + tr]; H2 = [shx + 2 - k, -31]; up1 = up2 = 1; F = [hpx - 3 * k, -4]; tlx = -k; eye = wu > 0.6 ? '#ffffff' : eye; }
  else if (strike) { const z = ease(min(1, su * 4));                                                          // the head snaps forward and it retches
    hdx = -2 + round(7 * z); hdy = 1; jaw = 3; spew = 1; H1 = [shx - 5 * z, -22]; H2 = [shx - 8 * z, -20]; F = [hpx - 4, -5]; tlx = z; }
  else if (rec) { const cl = sin(time * 6 + e.ph);                                                             // climbs the rope hand over hand, legs pedalling
    H1 = [xo(44) + 2, -44 - 3 * cl]; H2 = [xo(44), -43 + 3 * cl]; up1 = up2 = 1; hdy = 0; F = [hpx + 2 + 2 * cl, -5 - (cl > 0 ? 2 : 0)]; }
  else if (hk > 0 && q.hd > 0) { hdx = 2 + round(3 * hk); hdy = 1; tlx = hk; H1 = [shx + 6 + 5 * hk, -15 - 4 * hk]; H2 = [shx - 6 + 9 * hk, -16 - 2 * hk]; F = [hpx + 1 - 7 * hk, -4 - 2 * hk]; jaw = 2; }   // struck from behind: folds forward
  else if (hk > 0) { hdx = 2 - round(5 * hk); hdy = -round(hk); tlx = -hk; H1 = [shx + 3 + 9 * hk, -14 - 17 * hk]; H2 = [shx - 2 - 8 * hk, -15 - 14 * hk]; F = [hpx + 1 + 8 * hk, -4 - 4 * hk]; jaw = 2; }
  const TX = xo(21) + round(tlx), NX = xo(33) + round(tlx), HX = NX + round(hdx), HY = -33 + round(hdy);
  const arm = (sx, H, dir, near, up) => { const [ex, ey, hx, hy] = monIK(sx, -31, H[0], H[1], 9, 9, dir); enmLimb(sx, -31, ex, ey, 2, P.f, near ? P.h : P.g, near ? P.i : P.h, lx, near && P.o); enmLimb(ex, ey, hx, hy, 2, P.f, near ? P.h : P.g, near ? P.i : P.h, lx, near && P.o);
    R(ex, ey, 1, 1, near ? P.i : P.h); for (let i = 0; i < 3; i++) monLn(hx, hy, hx + i - 1 + (up ? 1 : 0), hy + (up ? -2 : 3), near ? '#e6dcc0' : '#a89e88', 1); };
  arm(TX - 1, H2, -1, 0, up2);
  // the bound legs: one limb, roped at thigh and shin, a snapped shackle still on the ankle
  { const [kx, ky, fx, fy] = monIK(hpx, -20, F[0], F[1], 8, 8.4, -1), flat = abs(fx - kx) > abs(fy - ky), X = round(fx), Y = round(fy);
    enmLimb(hpx, -20, kx, ky, 4, P.f, P.g, P.h, lx); enmLimb(kx, ky, fx, fy, 3, P.f, P.g, P.h, lx); R(kx - 1, ky - 1, 2, 2, P.i);
    for (const [mx, my] of [[(hpx + kx) / 2, (-20 + ky) / 2], [(kx + fx) / 2, (ky + fy) / 2]]) { R(mx - 3, my - 1, 6, 2, '#4e3a20'); R(mx - 3, my - 1, 5, 1, '#c8aa6a'); R(mx + (lx < 0 ? -3 : 2), my - 1, 1, 1, '#f0dca0'); }
    if (flat) { R(X + 1, Y - 4, 3, 6, P.g); R(X + 1, Y - 5, 2, 2, P.h); R(X + 1, Y - 4, 3, 1, P.i); R(X + 3, Y + 1, 1, 1, P.f); }
    else { R(X - 2, Y + 1, 5, 2, P.g); R(X - 1, Y + 3, 4, 1, P.g); R(X + 1, Y + 4, 3, 1, P.h); R(X - 2, Y + 1, 1, 3, lx < 0 ? P.i : P.f); R(X + 2, Y + 1, 1, 2, lx < 0 ? P.f : P.i); }
    R(X - 3, Y - 1, 6, 2, '#383646'); R(X - 3, Y - 1, 4, 1, '#a8a6c2'); R(X - 3, Y - 1, 1, 1, '#ffffff');
    for (let j = 0; j < 5; j++) R(X - 3 + round(sin(time * 5 + e.ph + j * 0.6) * j * 0.4 - (F[0] - hpx) * j * 0.12), Y + 1 + j, 1, 1, j & 1 ? '#5e5c78' : '#a8a6c2'); }
  // the rotted hem of the sheet: strips that trail after the legs
  for (let i = 0; i < 5; i++) { const x = TX - 4 + i * 2, len = 5 + (i * 5 + 2) % 4, sh = round(sin(time * 4 + e.ph + i * 1.3) * 0.7 + lg * 0.5 + (F[0] - hpx) * 0.2 - (strike && sl ? 2 : 0)), lit = lx < 0 ? i === 0 : i === 4, c = lit ? P.p : i & 1 ? P.m : P.n, w = i === 4 ? 1 : 2;
    R(x, -21, w, len >> 1, c); R(x + sh, -21 + (len >> 1), w, len - (len >> 1), c); R(x + sh, -21 + len - 1, w, 1, P.l); }
  enmMap(HANG_BODY, TX, -21, lx);
  // the noose, its knot behind the ear
  R(NX - 4, -35, 8, 3, '#2a1c0e'); R(NX - 3, -35, 7, 1, '#967840'); R(NX + (lx < 0 ? -3 : 1), -35, 3, 1, '#c8aa6a'); R(NX - 5, -38, 2, 4, '#967840'); R(NX - 5, -38, 1, 2, '#c8aa6a');
  enmMap(HANG_HEAD, HX, HY, lx);
  if (bulge && !WH) { R(HX + 1, HY - 3, 4, 2 + bulge, BI0); R(HX + 2, HY - 3, 2, 1, BI1); }
  if (sin(time * 2.3 + e.ph) > -0.85 || wind) R(HX + 2, HY - 5, 1, 1, eye);
  if (jaw) { R(HX, HY - 2, 4, 1 + jaw, P.k); R(HX + 1, HY - 2, 2, jaw, spew ? BI1 : '#5a0810'); }
  else { const d = (time * 9 + e.ph * 7) % 16; R(HX + 2, HY - 2, 1, 1, BI0); if (d < 10 && !WH && !raw) R(HX + 2, HY - 1 + d, 1, 2, d < 2 ? BI1 : BI0); }
  if (spew && !WH && !raw) { const n = 3 + round(su * 3); for (let i = 0; i < n; i++) { const x = HX + 4 + i * 3, y = HY - 2 + round(i * i * 0.35) + (floor(time * 14) + i & 1); R(x - 1, y - 1, 4, 4, '#1c2a10'); R(x, y, 2, 2, i & 1 ? BI0 : BI1); } R(HX + 3, HY - 2, 2, 2, '#ffffff'); }
  q.GL.push([HX + 2, HY - 5, 6, 'rgba(190,230,90,0.9)', 0.45 + wu * 0.4]); q.TG = sl ? [H1[0], H1[1], '#ffffff'] : [HX + 3, HY - 3, '#d8f070']; if (!raw) monFlies(HX, HY - 8, e, 3);
  arm(TX + 2, H1, 1, 1, up1);
  // the smear of the swing: three hard bars in its wake, gone after the first half
  if (strike && sl && su < 0.6 && !WH && !raw) for (let i = 0; i < 3; i++) { const n = 14 - i * 3 - round(su * 10); if (n > 0) R(F[0] - 6 - n - i * 2, F[1] - 3 + i * 4, n, 2 - (i >> 1), i & 1 ? P.h : P.p); }
}
/* the rope, drawn behind the lit body and all the way up out of the picture */
function monHangRope(e, q) { const sk = -sin(e.ang || 0) * e.face, nx = round(sk * 36) - 5, tx = round((e.ax - e.x) * e.face), ty = -round(e.y) - (typeof VY === 'number' ? VY : 0) - 4; if (!isFinite(tx) || !isFinite(ty)) return;
  monLn(nx - 1, -38, tx - 1, ty, '#07050a', 3); monLn(nx, -38, tx, ty, '#967840', 1); for (let i = 1; i < 12; i++) { const k = i / 12; R(nx + (tx - nx) * k, -38 + (ty + 38) * k, 1, 2, '#c8aa6a'); } }
function monHangInit(e) { e.ax = e.x; e.ang = 0; e.av = 0; e.len = -20; e.y = -20; e.sd = 1; e.sp = 1.5; }
function monHangHi(h) { return min(GY - 52, clamp(h.y, GY - 90, GY) - 44); }
function monHangPhys(e, dt, h, X) {
  if (!isFinite(e.len)) e.len = e.y; if (!isFinite(e.ang)) e.ang = 0; if (!isFinite(e.av)) e.av = 0; if (!isFinite(e.ax)) e.ax = e.x;
  if (e.vx) { e.av = clamp(e.av + e.vx * 0.012, -4, 4); e.vx = 0; } e.vy = 0;
  const up = clamp(h.y, GY - 90, GY), sl = e.atk === 'slang', hiL = monHangHi(h); let tl = hiL, ta = null, scr = false;
  if (e.st === 'wind' && sl) { tl = up - 6; ta = e.sd * 0.36; } else if (e.st === 'strike' && sl) { tl = up - 6; scr = true; }
  else if ((e.st === 'wind' || e.st === 'strike') && e.atk === 'spott') tl = up - 30; else if (e.st === 'rec') tl = max(hiL, e.len - 22 * dt * X.fast); else if (e.st === 'hurt') tl = max(hiL, e.len);
  e.len += clamp(tl - e.len, -110 * dt, 190 * dt);
  if (scr) { const u = clamp(e.t / 0.55, 0, 1); e.ang = e.sd * 0.36 * cos(u * PI); e.av = 0; }
  else if (ta !== null) { e.ang += (ta - e.ang) * min(1, dt * 5); e.av = 0; } else { e.av += (-e.ang * 22 - e.av * 1.6) * dt; e.ang = clamp(e.ang + e.av * dt, -0.6, 0.6); }
  e.ax = clamp(e.ax, X.lo + 16, X.hi - 16); e.x = clamp(e.ax + sin(e.ang) * max(40, e.len), X.lo, X.hi); e.y = min(GY - 2, cos(e.ang) * e.len);
}
function monHangAI(e, dt, h, X) {
  const M = MON.def.hangd, dx = h.x - e.x, ad = abs(dx), A = M.atk[e.atk] || M.atk.slang;
  switch (e.st) {
    case 'mv': { e.cd -= dt; e.sp -= dt; e.face = dx >= 0 ? 1 : -1; if (!X.ok) break;
      /* the first of them hangs over the hero; a second keeps its rope a good step to one side and spits from there, so two never share a rope */
      const rk = e.rk || 0, tx = clamp(h.x + (rk ? (rk & 1 ? 1 : -1) * 52 * ((rk + 1) >> 1) : 0), X.lo + 40, X.hi - 40); e.ax += clamp(tx - e.ax, -M.spd * X.fast * dt, M.spd * X.fast * dt);
      if (e.cd <= 0 && e.len < monHangHi(h) + 14) {
        if (abs(h.x - e.ax) < 44 && abs(e.ang) < 0.2) { if (monAsk(e, h, 'm')) { e.sd = e.x > h.x ? 1 : e.x < h.x ? -1 : (e.an & 1 ? 1 : -1); if (e.ax + e.sd * 80 > X.hi - 4 || e.ax + e.sd * 80 < X.lo + 4) e.sd = -e.sd; monBegin(e, 'slang'); tone(160, 90, 0.5, 0.1, 'sawtooth'); noise(0.5, 300, 0.1, 6, 0, 180); } else e.cd = 0.25; }
        else if (e.sp <= 0 && ad > 40 && ad < 200) { if (monAsk(e, h, 'r')) { e.sp = monR(e, 3.2, 4.6); monBegin(e, 'spott'); noise(0.5, 500, 0.12, 5, 0, 260); } else e.cd = 0.25; }
        else if (e.sp <= -3) e.sp = 0; }
      break; }
    case 'wind': if (e.atk === 'slang') e.face = -e.sd; else e.face = dx >= 0 ? 1 : -1;
      if (e.t > A.wind / X.wf) { e.st = 'strike'; e.t = 0; e.did = false;
        if (e.atk === 'spott') { const sx = e.x + e.face * 5, sy = e.y - 35, tt = clamp(ad / 220, 0.4, 0.85); monGlob(sx, sy, (h.x - sx) / tt, (h.y - 18 - sy) / tt - 210 * tt, M.dmg2); noise(0.18, 900, 0.3, 3, 0, 300); tone(240, 90, 0.18, 0.12, 'sawtooth'); }
        else noise(0.4, 500, 0.3, 0.8, 0, 1500); } break;
    case 'strike': if (e.atk === 'slang') { if (!e.did && e.t > 0.1 && e.t < 0.5 && ad < 18 && h.y > e.y - 46 && h.y - 40 < e.y + 4) { e.did = true; if (monHit(e, h, M.dmg, -e.sd)) { kickX -= e.sd * 3; shake = max(shake, 4); } } if (e.t > 0.58) { e.st = 'rec'; e.t = 0; e.av = e.sd * 1.2; } }
      else if (e.t > A.st) { e.st = 'rec'; e.t = 0; } break;
    case 'rec': e.face = dx >= 0 ? 1 : -1; if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = monR(e, 1.3, 2.1) / X.fast; } break;
  }
}
/* bile: an arcing glob that bursts on the first hero or on the floor */
function monGlob(x, y, vx, vy, dmg) { MON.fx.push({ k: 'glob', t: 0, life: 2.6, x, y, vx, vy, dmg, type: 'hangd', st: 'strike', atk: 'galla' }); }
MON.fxDef.glob = {
  upd(f, dt) { f.vy += 420 * dt; f.x += f.vx * dt; f.y += f.vy * dt; let hit = f.y >= GY - 2 || (lock && (f.x < lock[0] || f.x > lock[1]));
    for (const h of heroes) if (!hit && h.st !== 'dead' && abs(h.x - f.x) < 8 && abs(f.y - (h.y - 18)) < 18) { hit = true; monHit(f, h, f.dmg, sign(f.vx) || 1); }
    if (random() < dt * 40) part(f.x, f.y, rnd(-10, 10), rnd(0, 30), 0.35, '#9ac83c', { g: 200 });
    if (hit && f.life > 0) { f.life = 0; for (let i = 0; i < 10; i++) part(f.x, min(f.y, GY - 2), rnd(-70, 70), -rnd(20, 130), rnd(0.3, 0.7), i & 1 ? '#9ac83c' : '#d8f070', { g: 420 }); noise(0.1, 600, 0.2, 4, 0, 200); } },
  draw(f) { const X = round(f.x), Y = round(f.y), sx = sign(f.vx) || 1; R(X - 3, Y - 3, 6, 6, '#1c2a10'); R(X - 2, Y - 2, 4, 4, '#9ac83c'); R(X - 1, Y - 2, 2, 2, '#d8f070'); R(X - sx * 4, Y - 1 - sign(f.vy), 2, 2, '#5a7a24'); R(X - sx * 6, Y - 2 * sign(f.vy), 1, 1, '#5a7a24'); glow(X, Y, 10, 'rgba(170,220,70,0.9)', 0.5); } };

/* ================= PESTBÄRARE: a drowned, gas-swollen corpse that still rings its bell =================
   slow and soft, it retches a short cone of bile. Killing it bursts it into a cloud that hangs for seconds; badly hurt it lights its own fuse and waddles at you. */
/* PESTBÄRARE, painted (install 16). A drowned man swollen like a wineskin: pale corpse flesh abcde (violet shadow, sick light)
   so he stands off the olive town, rags mno, the plague bell in bronze wxyz. Family colour: bile, in the eyes and the boils.
   The belly stays a computed form because it swells (wind-up, lit fuse): a sphere in five hard tones, lit from the upper back. */
const PES_P = { a: '#2e2438', b: '#5a5068', c: '#8e8a96', d: '#c2c6b4', e: '#e8eed2', m: '#1c1622', n: '#32283a', o: '#4c3e54', w: '#3a2e16', x: '#6e5a2c', y: '#a88c48', z: '#dcc880', K: '#07050a' }, PES_G = ['abcde', 'mno', 'wxyz'];
const PES_HEAD = { p: PES_P, g: PES_G, a: [3, 8], r: [
  '.mmmmm..',
  'mmdddcc.',
  'mdeddccb',
  'mdddccbb',
  'mdKKcKKb',
  'mdKKcKKa',
  '.dcccbba',
  '.ccbbbaa',
  '..bbaa..'] };
const PES_HUMP = { p: PES_P, g: PES_G, a: [6, 5], r: [
  '...deddccb...',
  '.deeddddccbb.',
  'deedddcccbbba',
  'dddddccccbbaa',
  'ddddccccbbbaa',
  '.dcccbbbbaaa.'] };
const PES_BELL = { p: PES_P, g: PES_G, a: [3, 0], r: [
  '..zy...',
  '.yzzyx.',
  '.yzzyx.',
  'yzzyyxw',
  'yzzyyxw',
  'yzyyxxw',
  'zzyyxxw'] };
function monPestBelly(cx, cy, rx, ry, lx, hot) { const T = hot ? [PES_P.b, PES_P.c, PES_P.d, PES_P.e, '#ffffff'] : [PES_P.a, PES_P.b, PES_P.c, PES_P.d, PES_P.e], Lx = lx < 0 ? -0.62 : 0.62, Ly = -0.74, H = Math.ceil(ry);
  for (let y = -H; y <= H; y++) { const hw = round(rx * sqrt(max(0, 1 - (y / ry) * (y / ry)))); if (hw < 1) continue; let r0 = -hw, t0 = -1;
    for (let x = -hw; x <= hw; x++) { let t = -1; if (x < hw) { const d = (x / rx) * Lx + (y / ry) * Ly; t = d > 0.74 ? 4 : d > 0.4 ? 3 : d > -0.08 ? 2 : d > -0.56 ? 1 : 0; }
      if (t !== t0) { if (t0 >= 0) R(cx + r0, cy + y, x - r0, 1, T[t0]); r0 = x; t0 = t; } } } }
function monPest(e, q) {
  const P = PES_P, { st, wu, su, ru, raw, mov, s, c, lx } = q, hk = q.hk || 0, L = lx < 0, BI0 = '#9ac83c', BI1 = '#d8f070';
  const wind = st === 'wind', strike = st === 'strike', rec = st === 'rec', fz = e.fuse > 0 ? 1 - clamp(e.fuse / 1.8, 0, 1) : 0, hot = fz > 0 && sin(time * (18 + fz * 30)) > 0 && !raw;
  let lean = 0, sw = 1 + q.br * 0.02 + fz * 0.28, hdY = 0, hdX = 0, jaw = 1, spew = 0, bell = 0, bellX = 0, eye = BI1, sag = 0;
  if (wind) { const k = ease(min(1, q.wl * 2)); lean = -4 * k; sw = 1 + 0.18 * wu + (q.wl > 0.5 ? (sin(time * 40) > 0 ? 0.02 : 0) : 0); hdY = -3 * k; hdX = -2 * k; jaw = 0; bell = -9 * k; bellX = -5 * k; eye = wu > 0.6 ? '#ffffff' : eye; }   // rears back, swells, the bell arm thrown up behind
  else if (strike) { const z = min(1, su * 3); lean = -4 + 10 * z; sw = 1.18 - 0.3 * su; hdY = 3 * z; hdX = 3 * z; jaw = 4; spew = su < 0.85 ? 1 : 0; bell = -9 + 14 * z; bellX = 4 * z; sag = su; }
  else if (rec) { const k = ease(ru); lean = 6 - 6 * k; sw = 0.88 + 0.12 * k; hdY = 4 * (1 - k); hdX = 3 * (1 - k); jaw = 2; bell = 5 * (1 - k); sag = 1 - k; }                          // emptied: he hangs over his own belly
  else if (hk > 0 && q.hd > 0) { lean = 6 * hk; hdY = 4 * hk; hdX = 3 * hk; jaw = 3; bell = 5 * hk; bellX = 3 * hk; sw += 0.04 * hk; }                                                // struck in the back: doubles over
  else if (hk > 0) { lean = -5 * hk; hdY = -3 * hk; hdX = -2 * hk; jaw = 3; bell = -8 * hk; bellX = -3 * hk; sw += (sin(time * 50) > 0 ? 0.05 : -0.02) * hk; }                       // thrown back, the belly quakes
  const wob = mov ? round(s * 1.2) : 0, by = mov ? round(abs(c) * 1.5) : 0, rx = 11 * sw, ry = 10 * (sw - (mov ? cos(q.ph * 2) * 0.05 : 0)), cx = 1 + wob + round(lean * 0.4), cy = -8 - round(ry) + by + round(sag), sy0 = cy - round(ry) + 2;
  const leg = (bx, sg, fr) => { const hy0 = cy + round(ry * 0.5), fx = round(bx + sg * s * 3 + (fr ? 1 : -2)), fy = round(-max(0, sg * c) * (mov ? 2 : 0)), [kx, ky] = monIK(bx, hy0, fx, fy - 3, 6.5, 6.5, -1), D = fr ? P.b : P.a, Mi = fr ? P.c : P.b, Li = fr ? P.d : P.c, KX = round(kx), KY = round(ky), mx = round((kx + fx) / 2), my = round((ky + fy - 3) / 2);
    enmLimb(bx, hy0, kx, ky, 6, D, Mi, Li, lx, fr && P.K); enmLimb(kx, ky, fx, fy - 3, 4, D, Mi, Li, lx, fr && P.K); R(KX - 2, KY - 2, 5, 4, Mi); R(KX - 2, KY - 2, 4, 1, Li); R(KX + 2, KY + 1, 1, 1, D);                                                 // the thigh, the shin, a swollen knee
    R(mx - 2, my - 1, 5, 1, fr ? P.o : P.n); R(mx - 2, my + 1, 5, 1, fr ? P.n : P.m); R(mx + 2, my, 1, 1, P.m);                                                                                                      // rags wound round the shin
    R(fx - 3, fy - 3, 9, 3, P.K); R(fx - 2, fy - 3, 7, 2, Mi); R(fx - 2, fy - 3, 5, 1, Li); R(fx - 2, fy - 1, 8, 1, D); R(fx + 5, fy - 2, 1, 1, Li); R(fx + 3, fy - 1, 1, 1, P.K); R(fx + 1, fy - 1, 1, 1, P.K); };                                        // a bare foot, splayed, three toes
  if (fz > 0 && !raw) for (const sx of [-1, 1]) { R(sx * 38 - 1, -1, 3, 1, hot ? BI1 : '#5a7a24'); R(sx * 30, -1, 2, 1, '#5a7a24'); R(sx * 22, -1, 1, 1, '#5a7a24'); }
  // far arm hangs, far leg, the rags of a shirt under the belly, near leg
  enmLimb(cx - 5, sy0 + 1, cx - 9, sy0 + 10 + round(s), 3, P.a, P.b, P.c, lx); leg(cx - 4, -1, 0);
  for (let i = 0; i < 6; i++) { const len = 4 + (i * 3) % 3 + round(sin(time * 4 + e.ph + i) * 0.7), x = cx - 7 + i * 3, y = cy + round(ry * 0.7); R(x, y, 2, len, i === (L ? 0 : 5) ? P.o : i & 1 ? P.n : P.m); R(x, y + len, 1, 1 + (i & 1), P.m); }
  leg(cx + 3, 1, 1);
  // hunched shoulders, the head sunk between them
  enmMap(PES_HUMP, cx - 1 + round(lean * 0.5), sy0 + 3, lx);
  // the belly: stitched shut down the front, cinched by a rope it has long outgrown, boils that glow
  monPestBelly(cx, cy, rx, ry, lx, hot);
  { const RX = round(rx); for (let x = -RX + 1; x < RX; x++) { const y = cy + 1 + round(2.5 * (1 - (x / rx) * (x / rx))); R(cx + x, y, 1, 2, (x + RX) % 5 < 2 ? '#a08c5a' : '#5e4e30'); R(cx + x, y + 2, 1, 1, P.a); }
    R(cx + (L ? -RX + 1 : RX - 3), cy + 1, 2, 2, '#d8c890');
    for (let j = 0; j < 4; j++) { const y = cy - round(ry) + 4 + j * 4, x = cx + round(rx * 0.42 * sqrt(max(0, 1 - ((y - cy) / ry) ** 2)) + rx * 0.2); R(x, y, 1, 3, P.a); R(x - 1, y + 1, 3, 1, '#a08c5a'); }
    const B = [[0.5, -0.4], [-0.25, 0.05], [0.68, 0.38], [0.05, -0.7], [-0.6, -0.35], [0.25, 0.62]];
    for (let i = 0; i < 6; i++) { const bx = cx + round(B[i][0] * rx), byy = cy + round(B[i][1] * ry), on = hot || sin(time * 3 + i * 1.9 + e.ph) > 0.2; R(bx, byy + 1, 3, 2, P.a); R(bx + (L ? 1 : -1), byy, 3, 2, P.a); R(bx, byy, 2, 2, on ? BI1 : BI0); R(bx + (L ? 0 : 1), byy, 1, 1, on ? '#ffffff' : BI1); if (i < 2) q.GL.push([bx + 1, byy + 1, 6 + fz * 8, 'rgba(170,220,70,0.9)', 0.3 + fz * 0.5]); }
    R(cx - 3, cy - 4, 1, 3, '#6a3a5a'); R(cx - 4, cy - 1, 2, 1, '#6a3a5a'); R(cx + 7, cy - 6, 1, 3, '#6a3a5a'); R(cx + 6, cy - 3, 1, 2, '#6a3a5a'); }                                    // drowned veins
  { const hx = cx + 6 + round(lean * 0.6 + hdX), hy = sy0 - 1 + round(hdY); enmMap(PES_HEAD, hx, hy + 3, lx);
    for (let j = 0; j < 3; j++) R(hx - 4 - (j & 1), hy - 3 + j * 2, 1, 3, j & 1 ? P.n : P.m);                                                                                    // wet hair down the back of the neck
    if (wind) { R(hx + 3, hy, 2, 3, P.d); R(hx + 3, hy, 2, 1, P.e); }                                                                                                              // the cheek bulges before it comes
    R(hx + 2, hy - 3, 2, 3, P.K); R(hx - 1, hy - 3, 2, 2, P.K); R(hx + 1, hy - 4, 4, 1, P.b); R(hx + 2, hy - 2, 2, 1, eye); R(hx + 3, hy - 2, 1, 1, wind && wu > 0.6 ? '#ffffff' : BI1); R(hx + 2, hy - 3, 1, 1, BI0); R(hx, hy - 2, 1, 1, BI0);   // sunken sockets under a brow; the near eye burns, the far one is a point
    R(hx - 1, hy + 2, 5, 1 + jaw, P.K); if (jaw > 1) { R(hx, hy + 2, 1, 1, '#d8d0b8'); R(hx + 2, hy + 1 + jaw, 1, 1, '#d8d0b8'); R(hx, hy + 3, 3, jaw - 1, spew ? BI1 : '#5a1420'); }
    R(hx + 1, hy + 3 + jaw, 1, 2 + (sin(time * 2.5 + e.ph) > 0 ? 1 : 0), BI0);
    if (spew && !raw) { const fl = floor(time * 14) & 1; for (let i = 0; i < 11; i++) { const k = i / 10, x = hx + 4 + i * 3, y = hy + 3 + round(k * k * 9) + ((i + fl) & 1); R(x - 1, y - 1, 5, 4 + round(k * 3), '#1c2a10'); R(x, y, 3, 2 + round(k * 3), i % 3 ? BI0 : BI1); } R(hx + 3, hy + 2, 2, 2, '#ffffff'); }
    q.TG = [hx + 3, hy + 2, '#d8f070']; q.GL.push([hx + 3, hy - 2, 5, 'rgba(190,230,90,0.9)', 0.35 + wu * 0.4]); if (!raw) monFlies(hx - 4, hy - 7, e, 4); }
  // the bell arm in front: he rings his own coming
  { const bx = cx + 12 + round(lean * 0.5 + bellX), byy = sy0 + 8 + round(bell) + (mov ? round(c * 1.5) : 0), cl = round(sin(time * (mov ? 9 : 2) + e.ph) * 1.6), ex = cx + 9 + round(bellX * 0.5), ey = sy0 + 5 + round(bell * 0.5);
    enmLimb(cx + 5, sy0 + 1, ex, ey, 3, P.b, P.c, P.d, lx, P.a); enmLimb(ex, ey, bx, byy, 3, P.b, P.c, P.d, lx, P.a); R(bx - 2, byy - 1, 4, 3, P.c); R(bx - 2, byy - 1, 3, 1, P.d);
    R(bx - 4, byy + 1, 9, 9, P.K); enmMap(PES_BELL, bx, byy + 2, lx); R(bx - 3, byy + 9, 7, 1, P.x); R(bx + (L ? -3 : 2), byy + 9, 2, 1, P.z); R(bx + cl, byy + 10, 2, 2, P.y); R(bx + cl, byy + 10, 1, 1, P.z); }
}
function monPestAI(e, dt, h, X) {
  const M = MON.def.pest, dx = h.x - e.x, ad = abs(dx), A = M.atk.spy;
  switch (e.st) {
    case 'mv': { e.cd -= dt; e.face = dx >= 0 ? 1 : -1; const k = e.fuse > 0 ? 2.8 : ad > 120 ? 1.5 : 1;
      e.vx += ((X.ok && ad > (e.fuse > 0 ? 6 : e.rd || 26) ? e.face : 0) * M.spd * X.fast * k - e.vx) * min(1, dt * 6);
      e.bt = (e.bt || 0) - dt * (abs(e.vx) > 4 ? 1 : 0); if (e.bt <= 0) { e.bt = 0.9; if (abs(e.x - camX - W / 2) < W / 2 + 40) { tone(1320, 1300, 0.5, 0.035, 'triangle'); tone(1975, 1960, 0.3, 0.015, 'sine'); } }
      if (X.ok && !(e.fuse > 0) && e.cd <= 0 && ad < M.range && abs(h.y - e.y) < 30 && e.y >= GY - 1) { if (monAsk(e, h, 'm')) { monBegin(e, 'spy'); noise(0.55, 300, 0.14, 5, 0, 500); } else e.cd = 0.25; }
      break; }
    case 'wind': if (e.t > A.wind / X.wf) { e.st = 'strike'; e.t = 0; e.did = false; noise(0.35, 700, 0.3, 2, 0, 250); } break;
    case 'strike': if (!e.did && e.t > 0.06 && e.t < 0.3) { const f = dx * e.face; if (f > -2 && f < M.reach && abs(h.y - e.y) < 28) { e.did = true; monHit(e, h, M.dmg, e.face); } }
      if (random() < dt * 60) part(e.x + e.face * rnd(12, 38), e.y - rnd(8, 24), e.face * rnd(20, 80), rnd(10, 60), 0.4, random() < 0.5 ? '#9ac83c' : '#d8f070', { g: 300 });
      if (e.t > A.st) { e.st = 'rec'; e.t = 0; } break;
    case 'rec': if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = monR(e, 1.2, 1.9) / X.fast; } break;
  }
}
function monPestPhys(e, dt, h, X) {
  const M = MON.def.pest; if (!(e.fuse > 0)) { if (!e.fused && !e.elite && e.hp < e.max * 0.4 && e.st !== 'spawn') { e.fused = 1; e.fuse = 1.8; e.bp = 0; } return; }
  e.fuse -= dt; e.bp -= dt; if (e.bp <= 0) { e.bp = 0.08 + e.fuse * 0.14; tone(500 + (1.8 - e.fuse) * 500, 400, 0.05, 0.08, 'square'); }
  if (e.st === 'wind' || e.st === 'strike' || e.st === 'rec') { e.st = 'mv'; e.t = 0; e.tk = ''; }
  if (e.fuse <= 0) { e.fuse = 0; for (const x of heroes) if (abs(x.x - e.x) < 38 && abs(x.y - e.y) < 46) monHit({ type: 'pest', st: 'strike', atk: 'small' }, x, M.dmg2, sign(x.x - e.x) || 1); H0 = h; e.inv = 0; kill(e, e.face, true); }
}
/* the cloud a burst plague-bearer leaves: half a second of swelling warning, then it hurts whoever stands in it */
function monCloud(x) { MON.fx.push({ k: 'cloud', t: 0, life: 4.6, x, tk: 0.6, type: 'pest', st: 'strike', atk: 'moln' }); }
MON.fxDef.cloud = {
  upd(f, dt) { f.tk -= dt; if (f.tk <= 0 && f.life > 0.5) { f.tk = 0.5; for (const h of heroes) if (h.st !== 'dead' && abs(h.x - f.x) < 34 && h.y > GY - 44) monHit(f, h, 4, sign(h.x - f.x) || 1); }
    if (random() < dt * 26) part(f.x + rnd(-32, 32), GY - rnd(0, 30), rnd(-8, 8), -rnd(8, 30), rnd(0.5, 1.1), random() < 0.5 ? '#9ac83c' : '#5a7a24', { s: 2, a: 0.5, dr: 1, g: -8 }); },
  draw(f) { const u = min(1, f.t / 0.6) * min(1, f.life / 0.8), X = round(f.x), al = g.globalAlpha;
    for (let i = 0; i < 9; i++) { const an = time * (0.5 + i * 0.07) + i * 2.4, r = 34 * u, px = X + cos(an) * r * (0.35 + (i % 3) * 0.3), py = GY - 9 - (i % 4) * 7 * u + sin(an * 1.7) * 3, w = round((7 + (i * 5) % 6) * u); if (w < 1) continue;
      g.globalAlpha = al * 0.34; R(px - w, py - (w >> 1), w * 2, w, i & 1 ? '#5a7a24' : '#3c5418'); g.globalAlpha = al * 0.4; R(px - w + 2, py - (w >> 1) - 1, max(1, w * 2 - 4), 1, '#9ac83c'); }
    g.globalAlpha = al; for (let i = 0; i < 5; i++) { const k = (time * 0.6 + i * 0.23) % 1; R(X + round(sin(i * 4.1) * 28 * u), GY - 2 - round(k * 30), 1, 1, k < 0.5 ? '#d8f070' : '#9ac83c'); }
    for (const sx of [-1, 1]) R(X + sx * 34 * u - 1, GY - 1, 3, 1, f.t < 0.6 ? '#d8f070' : '#5a7a24'); glow(X, GY - 12, 40 * u + 2, 'rgba(150,210,60,0.9)', 0.3 * u); } };

/* ================= STENGAST: a waterspout imp that wakes when something warm walks under it =================
   it circles out of reach, stoops in a long arc through the hero and out the other side, and after two stoops it must land and turn back to stone for a breath */
/* STENGAST, painted (install 17). Cold cathedral stone abcde against the red nave, wing skin in bruised violet mno,
   one ember of an eye. Perched and asleep he goes one flat, lighter, mossy grey: a statue. */
const GAR_P = { a: '#161824', b: '#343a50', c: '#646e86', d: '#a2aebc', e: '#dfe8e6', m: '#221a30', n: '#43334f', o: '#6c5676', K: '#07050a' }, GAR_S = { a: '#3a3c40', b: '#5c5e60', c: '#86888a', d: '#aeb0ae', e: '#d2d4cc', m: '#3a3c40', n: '#5c5e60', o: '#86888a', K: '#1c1c20' }, GAR_G = ['abcde', 'mno'];
const GAR_HR = [
  '.cddcb....',
  'cdedccb...',
  'cddccbbcb.',
  'cdccbbcdcb',
  '.ccbbbbccb',
  '..bbaabba.',
  '...aa.....'], GAR_HEAD = { p: GAR_P, g: GAR_G, a: [3, 3], r: GAR_HR }, GAR_HEAD_S = { p: GAR_S, g: GAR_G, a: [3, 3], r: GAR_HR };
function monGarg(e, q) {
  const { st, a, wl, wu, su, raw, lx } = q, hk = q.hk || 0, M = MON.def.garg;
  const wind = st === 'wind', strike = st === 'strike', rec = st === 'rec', perch = a === 'sitta' && rec, down = perch ? ease(clamp(q.t / 0.4, 0, 1)) : 0, wake = perch && q.t > M.atk.sitta.rec / monFast(e) - 0.4, stone = perch && down >= 1 && !wake;
  const P = stone ? GAR_S : GAR_P, ember = stone ? P.b : wind && wu > 0.6 ? '#ffe6ae' : '#ff8a2a', tt = stone ? P.d : '#e8e0c8';
  const f = sin(time * (rec && !perch ? 8 : 11) + e.ph), jit = wake ? round(sin(time * 60)) : 0;
  let hip = [-3, -8], sh = [2, -17], hd = [6, -21], wa = -2.4 + f * 0.9, fold = 0, F1 = [-1, 0], F2 = [-4, -1], A1 = [7, -11], A2 = [5, -9], tl = -2.9, jaw = 0;
  if (perch) { hip = [-2 + jit, -6]; sh = [2 + jit, -14 + round(2 * (1 - down))]; hd = [5 + jit, -17 + round(2 * (1 - down)) + 1]; fold = down; wa = -2.0; F1 = [3, 0]; F2 = [0, 0]; A1 = [5, -1]; A2 = [3, -1]; tl = 0.25; }
  else if (wind) { const k = ease(min(1, wl * 2.2)); sh = [1 - round(k), -18 - round(2 * k)]; hd = [5 - round(2 * k), -23 - round(3 * k)]; wa = -1.75 + 0.25 * k + (wl > 0.45 ? sin(time * 34) * 0.05 : 0); A1 = [9, -16 - round(4 * k)]; A2 = [6, -15 - round(4 * k)]; tl = -2.2; jaw = 1 + round(wu * 2); F1 = [2, -3]; F2 = [-1, -4]; }   // rears up in the air: wings thrown high, claws spread, jaw dropping
  else if (strike) { hip = [-6, -9]; sh = [3, -10]; hd = [8, -9]; wa = -3.05; fold = 0.45; A1 = [13, -4]; A2 = [11, -2]; F1 = [-12, -6]; F2 = [-13, -9]; tl = -3.2; jaw = 3; }                                                                                    // the stoop: a wedge, claws first
  else if (hk > 0 && q.hd > 0) { wa = -2.9; fold = 0.6 * hk; sh = [3, -15]; hd = [8, -17 + round(2 * hk)]; A1 = [8, -8]; A2 = [6, -7]; jaw = 2; tl = -2.4; F1 = [-3, -1]; }                                                                                         // struck from behind: pitched forward, wings clapped shut
  else if (hk > 0) { wa = -1.5 + sin(time * 30) * 0.2; hd = [4 - round(2 * hk), -23]; sh = [1, -17]; A1 = [8, -17]; A2 = [6, -16]; jaw = 2; F1 = [2, -2]; F2 = [0, -3]; tl = -2.5; }                                                                             // thrown back: wings flung open, limbs loose
  const wing = (ox, oy, far) => { const S = [sh[0] - 2 + ox, sh[1] + 1 + oy], sp = 1 - fold * 0.75, L = (1 - fold * 0.35) * 1.15, w = far ? wa - 0.12 : wa, W2 = [S[0] + cos(w) * 9 * L, S[1] + sin(w) * 9 * L], d = [0.25 * sp + fold * 1.9, 1.1 * sp + fold * 2.1, 1.9 * sp + fold * 2.3], Ln = [13, 14, 11];
    const T = d.map((dd, i) => [W2[0] + cos(w - dd) * Ln[i] * L, W2[1] + sin(w - dd) * Ln[i] * L]), mid = (p, r, k) => [(p[0] + r[0]) / 2 * k + W2[0] * (1 - k), (p[1] + r[1]) / 2 * k + W2[1] * (1 - k)], B = [hip[0] + ox, hip[1] - 3 + oy];
    const Pg = [S, W2, T[0], mid(T[0], T[1], 0.72), T[1], mid(T[1], T[2], 0.72), T[2], mid(T[2], B, 0.72), B]; monPoly(Pg, P.K, 1); monPoly(Pg, far ? P.m : P.n, 0);
    if (!far && stone) monPoly([W2, T[0], mid(T[0], T[1], 0.72), T[1]], P.o, 0); else if (!far) { monPoly([W2, T[0], mid(T[0], T[1], 0.72), T[1]], P.o, 0); monPoly([S, W2, T[2], mid(T[2], B, 0.5)], P.m, 0); monPoly([W2, T[1], mid(T[1], T[2], 0.72), T[2]], P.n, 0); }                 // the first panel takes the light, the root sinks into shadow
    for (let i = 0; i < 3; i++) monLn(W2[0], W2[1], T[i][0], T[i][1], far ? P.b : P.c, 1); monLn(S[0], S[1], W2[0], W2[1], far ? P.b : P.c, 2); if (!far) { monLn(S[0], S[1] - 1, W2[0], W2[1] - 1, P.d, 1); for (let i = 0; i < 3; i++) R(T[i][0], T[i][1], 1, 1, P.e); }
    R(W2[0] - 1, W2[1] - 3, 2, 3, far ? P.c : P.d); R(W2[0] - 1, W2[1] - 3, 1, 1, far ? P.c : P.e); };                                                                                                // the thumb claw
  if (strike && !raw) for (let i = 0; i < 4; i++) R(-24 - i * 3, -16 + i * 4, 12 - i * 2, 1, i & 1 ? 'rgba(255,150,60,0.3)' : 'rgba(200,205,220,0.28)');
  wing(-3, 1, 1);
  // tail with a spade tip
  { let px = hip[0] - 1, py = hip[1] + 1; const tx = [], ty = []; for (let i = 0; i < 8; i++) { const an = tl + (perch ? i * 0.12 : sin(time * 5 + e.ph - i * 0.6) * 0.3 - i * 0.12); px += cos(an) * 2; py = min(-1, py + sin(an) * 2); tx.push(round(px)); ty.push(round(py)); }
    for (let i = 0; i < 8; i++) R(tx[i] - 1, ty[i] - 1, 3, 3, P.K); for (let i = 0; i < 8; i++) { R(tx[i], ty[i], i < 3 ? 2 : 1, i < 3 ? 2 : 1, P.b); R(tx[i], ty[i], 1, 1, i & 1 ? P.c : P.d); } R(tx[7] - 2, ty[7] - 2, 5, 5, P.K); R(tx[7] - 1, ty[7] - 1, 3, 3, P.c); R(tx[7] - 1, ty[7] - 1, 2, 1, P.e); }
  const limb = (ax, ay, T, l1, l2, dir, fr, claw) => { const [jx, jy, fx, fy] = monIK(ax, ay, T[0], T[1], l1, l2, dir), D = P.a, Mi = fr ? P.c : P.b, Li = fr ? P.d : P.c; enmLimb(ax, ay, jx, jy, 3, D, Mi, Li, lx, fr && P.K); enmLimb(jx, jy, fx, fy, 2, D, Mi, Li, lx, fr && P.K);
    for (let i = 0; i < 3; i++) enmLn(fx, fy, fx + i + (claw ? 1 : 0), fy + (claw ? (wind ? -1 + i : 1) : 2) - (i & 1), fr ? tt : P.c, 1); };
  limb(hip[0] - 1, hip[1], F2, 6, 6, -1, 0, 0); limb(sh[0], sh[1] + 3, A2, 5, 6, 1, 0, 1);
  // torso: a barrel of weathered stone, deep chest, cracked across with the fire that moves him
  { const dx = sh[0] - hip[0], dy = sh[1] + 2 - (hip[1] - 1); enmLimb(hip[0], hip[1] - 1, sh[0], sh[1] + 2, 7, P.a, P.c, P.d, lx, P.K); const cxx = round(hip[0] + dx * 0.7), cyy = round(hip[1] - 1 + dy * 0.7);
    R(cxx - 3, cyy - 2, 7, 5, P.c); R(cxx - 3, cyy - 2, 6, 1, P.e); R(cxx - 3, cyy - 1, 3, 2, P.d); R(cxx + 2, cyy + 1, 2, 2, P.b); R(hip[0] - 3, hip[1] - 3, 6, 4, P.b); R(hip[0] - 3, hip[1] - 3, 4, 1, P.c); R(hip[0] - 2, hip[1], 5, 1, P.a);
    R(cxx - 1, cyy - 1, 1, 2, ember); R(cxx, cyy + 1, 1, 2, ember); R(cxx + 1, cyy + 3, 1, 1, ember); R(cxx - 2, cyy + 4, 3, 1, P.a); R(cxx - 1, cyy + 6, 3, 1, P.a);                                 // the crack, then two ribs
    if (stone) { R(hip[0], hip[1] - 4, 3, 1, '#4e7044'); R(sh[0] - 3, sh[1] + 2, 2, 2, '#4e7044'); R(cxx + 1, cyy - 2, 2, 1, '#6a8c54'); } else q.GL.push([cxx, cyy + 1, 5, 'rgba(255,120,40,0.9)', 0.25 + wu * 0.35]); }
  limb(hip[0] + 1, hip[1], F1, 6, 6, -1, 1, 0);
  // head: two horns swept back, a blunt muzzle, one ember of an eye
  { const hx = hd[0], hy = hd[1]; enmLn(sh[0], sh[1] + 1, hx - 1, hy + 2, P.K, 5); enmLn(sh[0], sh[1] + 1, hx - 1, hy + 2, P.c, 3); enmLn(sh[0], sh[1], hx - 1, hy + 1, P.d, 1);
    enmLn(hx - 1, hy - 3, hx - 6, hy - 5, P.K, 3); enmLn(hx - 1, hy - 3, hx - 6, hy - 5, P.b, 1); R(hx - 7, hy - 6, 1, 1, P.c);
    enmLn(hx - 2, hy - 3, hx - 6, hy - 8, P.K, 3); enmLn(hx - 2, hy - 3, hx - 6, hy - 8, P.d, 1); R(hx - 7, hy - 9, 2, 2, P.K); R(hx - 7, hy - 9, 1, 1, P.e);
    enmMap(stone ? GAR_HEAD_S : GAR_HEAD, hx, hy, lx);
    if (jaw) { R(hx, hy + 3, 7, jaw + 2, P.K); R(hx + 1, hy + 3, 4, jaw, stone ? P.b : '#8a1420'); R(hx + 1, hy + 3 + jaw, 5, 1, P.c); R(hx + 5, hy + 3 + jaw, 1, 1, P.d); R(hx + 2, hy + 2 + jaw, 1, 1, tt); }
    R(hx + 5, hy + 2, 1, 2, tt); R(hx + 3, hy + 2, 1, 1, tt);
    R(hx, hy - 2, 3, 1, P.a); R(hx, hy - 1, 2, 2, P.K); R(hx + 1, hy - 1, 1, 1, ember); if (!stone) R(hx, hy - 1, 1, 1, '#c8501a');
    if (!stone) q.GL.push([hx + 1, hy - 1, 6, 'rgba(255,140,40,0.9)', 0.5 + wu * 0.4]); q.TG = [hx + 2, hy, '#ffffff']; }
  limb(sh[0] + 1, sh[1] + 3, A1, 5, 6, 1, 1, 1);
  wing(0, 0, 0);
  if (wake && !raw) for (let i = 0; i < 4; i++) R(-7 + i * 5, -2 - ((time * 40 + i * 5) % 8), 1 + (i & 1), 1, i & 1 ? P.d : P.e);
}
function monGargInit(e) { e.dn = 0; e.y = GY - 64; e.py = null; }
function monGargPhys(e, dt, h, X) { if (e.st === 'hurt' || !MON_ST[e.st]) { e.vy = (e.vy || 0) + 300 * dt; e.y += e.vy * dt * 0.5; } else e.vy = 0; e.y = clamp(e.y, max(GY - 150, min(GY - 40, h.y - 110)), GY); }
function monGargAI(e, dt, h, X) {
  const M = MON.def.garg, dx = h.x - e.x, ad = abs(dx), A = M.atk[e.atk] || M.atk.dyk, hov = min(GY - 50, h.y - 42) + sin(time * 2 + e.ph) * 5;
  switch (e.st) {
    case 'mv': { e.cd -= dt; e.face = dx >= 0 ? 1 : -1;
      /* circles on the side it is on (a stoop always carries it across), a wing-width further out for every other gargoyle already there */
      e.slot = e.x < h.x ? -1 : 1; let tx = h.x + e.slot * (84 + (e.rk || 0) * 26); if (tx < X.lo + 6 || tx > X.hi - 6) tx = h.x - e.slot * (84 + (e.rk || 0) * 26);
      tx = clamp(tx, X.lo + 6, X.hi - 6); const want = X.ok && abs(tx - e.x) > 6 ? sign(tx - e.x) : 0;
      e.vx += (want * M.spd * X.fast - e.vx) * min(1, dt * 5); e.y += (hov - e.y) * min(1, dt * 3);
      if (X.ok && e.cd <= 0 && abs(e.y - hov) < 14) {
        if (e.dn >= 2) { e.dn = 0; e.st = 'rec'; e.t = 0; e.atk = 'sitta'; e.py = e.y; e.vx *= 0.3; }
        else if (ad > 46 && ad < 170) { if (monAsk(e, h, 'r')) { monBegin(e, 'dyk'); tone(300, 520, 0.4, 0.08, 'sawtooth'); noise(0.4, 1400, 0.08, 6, 0, 2600); } else e.cd = 0.25; } }
      break; }
    case 'wind': e.vx -= e.vx * min(1, dt * 8); e.y -= 12 * dt; if (e.t > A.wind / X.wf) { e.st = 'strike'; e.t = 0; e.did = false; const sd = dx >= 0 ? 1 : -1; e.face = sd; e.x0 = e.x; e.y0 = e.y; e.px = h.x; e.py = min(GY - 6, h.y - 8); e.x1 = clamp(e.x + 2 * (h.x - e.x), X.lo + 4, X.hi - 4); e.y1 = min(GY - 40, h.y - 30); if (abs(e.x1 - e.x0) < 40) e.x1 = clamp(e.x0 + sd * 90, X.lo + 4, X.hi - 4); noise(0.5, 900, 0.22, 0.8, 0, 2600); } break;
    case 'strike': { const u = clamp(e.t / A.st, 0, 1), v = 1 - u; e.vx = 0; e.x = e.x0 + (e.x1 - e.x0) * u; e.y = min(GY - 2, v * v * e.y0 + 2 * u * v * (2 * e.py - (e.y0 + e.y1) / 2) + u * u * e.y1);
      if (!e.did && e.t > 0.12 && ad < 14 && abs((e.y - 10) - (h.y - 18)) < 22) { e.did = true; if (monHit(e, h, M.dmg, e.face)) kickX += e.face * 3; }
      if (u >= 1) { e.st = 'rec'; e.t = 0; e.atk = 'dyk'; e.dn = (e.dn || 0) + 1; } break; }
    case 'rec': if (e.atk === 'sitta') { const fl = GY; e.vx -= e.vx * min(1, dt * 8); if (e.t < 0.4) e.y = e.py + (fl - e.py) * ease(e.t / 0.4); else { if (e.y < fl) { e.y = fl; dust(e.x, 5); noise(0.1, 240, 0.3); if (typeof wQuake === 'function') wQuake(e.x, 0.3); } } if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = monR(e, 0.6, 1); for (let i = 0; i < 6; i++) part(e.x + rnd(-8, 8), e.y - rnd(2, 20), rnd(-40, 40), -rnd(20, 80), 0.5, '#767c8c', { g: 400 }); } }
      else { e.vx -= e.vx * min(1, dt * 4); if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = monR(e, 1.0, 1.7) / X.fast; } } break;
  }
}

/* ================= BÖDEL: the fortress headsman, hooded, with an axe meant for the block =================
   light blows do not stop him. His chop is slow and leaves the axe buried; his long spin sweeps knee-high across the floor: jump it or roll through, then punish while he reels */
/* BÖDEL, painted (install 15). Flesh fghi, hood cloth cde, apron leather pqr, steel from the knight's ramp. Fixed: K eye holes,
   t the hood's red hem, s belt. Family glint (the watch) sits on the axe edge; the ember eyes are his own accent. */
const BOD_P = { f: '#3a2226', g: '#66423c', h: '#946856', i: '#c09478', c: '#1c1218', d: '#38222c', e: '#5c3848', p: '#2a1b13', q: '#52382a', r: '#7c5a3c', K: '#07050a', t: '#8a1a22', s: '#160e0a', B: '#74101a' }, BOD_G = ['fghi', 'cde', 'pqr'];
const BOD_FRONT = { p: BOD_P, g: BOD_G, a: [6, 19], r: [
  '..hiiihhhgg...',
  '.hiiihhhhggf..',
  '.iiihhhhhgggf.',
  'hiihhhhhgggff.',
  'hiihhhhggggff.',
  'hihhhhgghggff.',
  'hihhhggrrqqqp.',
  '.hhhhgrrrqqqp.',
  '.hhhggrrqqqpp.',
  '.hhhggrrqqqpp.',
  '.hhgggrrqqqqpp',
  '.hhgggrrqqqqpp',
  '.hhgggrrqqqqpp',
  '.ssssssssssss.',
  '.hggggrrqqqpp.',
  '.hgggfrrqqqpp.',
  '..ggffrrqqqpp.',
  '..gfffrrqqpp..',
  '..gffrrqqqpp..',
  '...ff.rqqqp...'] };
const bodRow = (w, W, back) => { let s = ''; for (let x = 0; x < w; x++) { const u = x / (w - 1); s += back && x === (w >> 1) ? 'g' : u < 0.1 ? 'h' : u < 0.34 ? 'i' : u < 0.6 ? 'h' : u < 0.84 ? 'g' : 'f'; } const l = (W - w) >> 1; return '.'.repeat(l) + s + '.'.repeat(W - w - l); };
const BOD_BACK = { p: BOD_P, g: BOD_G, a: [6, 19], r: [10, 12, 13, 14, 14, 14, 13, 12, 12, 12, 13, 13, 13, 0, 12, 12, 11, 10, 10, 8].map(w => w ? bodRow(w, 14, 1) : '.ssssssssssss.') };
const BOD_SIDE = { p: BOD_P, g: BOD_G, a: [4, 19], r: [6, 8, 9, 9, 9, 9, 9, 8, 8, 8, 9, 9, 9, 0, 8, 8, 8, 7, 7, 6].map(w => w ? bodRow(w, 9, 0) : 'sssssssss') };
/* the hood: a pointed sack, its tip fallen back, two burnt holes to see through */
const BOD_HOOD = { p: BOD_P, g: BOD_G, a: [4, 14], r: [
  '.ee......',
  'eedd.....',
  '.eedd....',
  '..eedc...',
  '..eeddc..',
  '.eeeddcc.',
  '.eeddddcc',
  'eeedddccc',
  'eeeddKcKc',
  'eeddcKcKc',
  'eeddddccc',
  'eedddcccc',
  '.edddccc.',
  '.eddcccc.',
  '..ddccc..'] };
const BOD_MANT_S = { p: BOD_P, g: BOD_G, a: [5, 0], r: [   // the mantle seen from the side, in the spin
  '..eeeddcc..',
  '.eeedddccc.',
  'eeeddddcccc',
  'ttttttttttt'] };
const BOD_MANT = { p: BOD_P, g: BOD_G, a: [8, 0], r: [
  '...eeeeddddcc....',
  '.eeeeedddddcccc..',
  'eeeeddddddccccccc',
  'ttttttttttttttttt'] };
function monBodel(e, q) {
  const P = BOD_P, S = RID_P, { st, a, wl, wu, su, ru, raw, mov, s, c, lx } = q, hk = q.hk || 0, L = lx < 0;
  const wind = st === 'wind', strike = st === 'strike', rec = st === 'rec', sn = a === 'snurr', spin = strike && sn, sp = spin ? q.t * 14 : 0, cs = cos(sp), dz = rec && sn ? 1 - ease(ru) : 0;
  let lean = 1, crouch = 0, spread = 0, G = [4, 9], aa = -2.25, bs = -1, front = 0, view = 0, headD = q.br > 0.5 ? -1 : 0, hold = 0;
  if (wind && sn) { const k = ease(min(1, wl / 0.45)), k2 = ease(clamp((wl - 0.45) / 0.55, 0, 1)); hold = wl > 0.45 ? 1 : 0;          // the axe goes up over the back shoulder and STAYS there, the highest thing on him, while he sinks and coils
    lean = 1 - 3 * k - 2 * k2; crouch = 2 * k + 3 * k2; spread = 3 * k + 2 * k2; G = [4 - 7 * k, 9 - 14 * k + 2 * k2]; aa = -2.25 + 0.5 * k - 0.12 * k2 + (hold ? sin(time * 36) * 0.025 : 0); headD = round(k2); }
  else if (spin) { view = abs(cs) < 0.45 ? 1 : cs < 0 ? 2 : 0; crouch = 2; spread = 3; lean = cs * 2; }
  else if (rec && sn) { lean = 3 + sin(time * 5) * 3 * dz; crouch = 2; G = [9, 11]; aa = 1.2 + sin(time * 5) * 0.06 * dz; front = 1; spread = 2; headD = 1; }
  else if (wind) { const k = ease(min(1, wl * 2)); lean = 1 - 6 * wu; G = [2, 9 - 19 * k]; aa = -2.25 + 0.3 * k - 0.5 * wu + (wl > 0.5 ? sin(time * 40) * 0.03 : 0); crouch = wu; headD = -round(wu); }          // both fists over the hood, back arched
  else if (strike) { const z = 1 - (1 - su) ** 3; lean = -5 + 13 * z; G = [2 + 11 * z, -10 + 24 * z]; aa = -2.45 + 3.35 * z; crouch = 4 * z; spread = 4 * z; front = 1; headD = round(2 * z); }
  else if (rec) { const k = ease(clamp((ru - 0.5) / 0.5, 0, 1)), tug = ru < 0.45 && sin(time * 28) > 0 ? 1 : 0; lean = 8 - 7 * k - tug; G = [13 - 9 * k, 14 - 5 * k]; aa = 0.9 - 3.15 * k; crouch = 4 * (1 - k); spread = 4 * (1 - k); front = k < 0.6 ? 1 : 0; headD = k < 0.5 ? 2 : 0; }
  else if (hk > 0 && q.hd > 0) { lean = 1 + 6 * hk; crouch = 3 * hk; G = [7, 12]; aa = -2.25 + 0.9 * hk; headD = round(2 * hk); spread = 2 * hk; }   // struck in the back: buckles over the haft
  else if (hk > 0) { lean = 1 - 7 * hk; G = [1, 10 - 3 * hk]; aa = -2.25 - 0.7 * hk; headD = -round(hk); spread = 2 * hk; }
  const by = mov ? round(max(0, s) * 2) : 0, hipX = 0, hipY = -19 + by + round(crouch), LN = round(lean), SX = hipX + LN, SY = hipY - 19, vl = q.vl, face = view === 0;
  const leg = (bx, sg, fr) => { const [kx, ky, fx, fy] = monIK(bx, hipY, bx + sg * (s * 4 + spread) + (fr ? 2 : -2), -max(0, sg * c) * (mov ? 2 : 0), 9.5, 10, -1), X = round(fx), Y = round(fy), D = fr ? '#1c1620' : '#120e16', Mi = fr ? '#332a38' : '#221b28', Li = fr ? '#514456' : '#332a38';
    enmLimb(bx, hipY, kx, ky, 5, D, Mi, Li, lx, fr && P.K); enmLimb(kx, ky, fx, fy - 4, 4, D, Mi, Li, lx, fr && P.K);
    R(X - 3, Y - 5, 6, 2, P.q); R(X - 3, Y - 5, 6, 1, fr ? P.r : P.q); R(X - 3, Y - 3, 8, 3, P.q); R(X - 3, Y - 3, 6, 1, fr ? P.r : P.q); R(X - 3, Y - 1, 8, 1, P.p); R(X + 3, Y - 2, 2, 1, P.p); };     // boot with a turned-down cuff
  const axe = (part) => { let gx = SX + G[0], gy = SY + 3 + G[1], an = aa, hx2, hy2;
    if (spin) { gx = hipX + cs * 9; gy = -25 + round(sin(sp) * 1.5); an = cs >= 0 ? 0.04 : PI - 0.04; }
    const ca = cos(an), sa = sin(an), ext = spin ? max(0.25, abs(cs)) : 1, pt = (u, v) => [gx + ca * u * ext - sa * v * bs, gy + sa * u * ext + ca * v * bs];
    hx2 = gx - ca * 9 * ext; hy2 = gy - sa * 9 * ext;
    const low = !spin && !front && hy2 > SY + 5;                                                    // the near hand is below the mantle: that arm is drawn in front of the body (part 2), everything else behind it (part 1)
    for (const [sx0, nr] of [[SX - 3, 0], [SX + 3, 1]]) { if (part === 1 && nr && low) continue; if (part === 2 && !(nr && low)) continue; const butt = spin ? !nr : !!nr, tx = butt ? hx2 : gx, ty = butt ? hy2 : gy, dd = hypot(tx - sx0, ty - SY - 3), al = spin ? 10 : clamp(dd / 2 + 1.5, 5, 10), [ex, ey] = monIK(sx0, SY + 3, tx, ty, al, al, 1), D = nr ? P.g : P.f, Mi = nr ? P.h : P.g, Li = nr ? P.i : P.h;
      enmLimb(sx0, SY + 3, ex, ey, 4, D, Mi, Li, lx, nr && P.K); enmLimb(ex, ey, tx, ty, 3, D, Mi, Li, lx, nr && P.K); R(ex - 2, ey - 2, 4, 4, Mi); R(ex - 2, ey - 2, 3, 1, Li);
      R(tx - 2, ty - 2, 4, 4, P.q); R(tx - 2, ty - 2, 4, 1, P.r); R(tx - 2, ty + 1, 4, 1, P.p); }                                                                                  // fists in leather wraps
    if (part === 2) return;
    const b = pt(-12, 0), t = pt(27, 0); enmLn(b[0] - 1, b[1] - 1, t[0] - 1, t[1] - 1, '#3a2416', 3); enmLn(b[0] - 1, b[1] - 1, t[0] - 1, t[1] - 1, '#7a5632', 1); R(b[0] - 1, b[1] - 1, 3, 3, S.c); R(b[0] - 1, b[1] - 1, 2, 1, S.d);
    const flat = spin && abs(cs) < 0.45, Pg = flat ? [[gx - 5, gy - 8], [gx + 5, gy - 8], [gx + 7, gy], [gx + 5, gy + 7], [gx - 5, gy + 7], [gx - 7, gy]] : [pt(16, 1), pt(17, 9), pt(22, 15), pt(32, 14), pt(28, 7), pt(31, 1)];
    monPoly(Pg, P.K, 1); monPoly(Pg, S.b, 0);
    if (!flat) { monPoly([pt(18, 5), pt(18, 9), pt(22, 14), pt(31, 13), pt(27, 8)], S.c, 0); monPoly([pt(19, 9), pt(22, 13), pt(30, 12), pt(26, 10)], S.d, 0);          // cheek, then the ground bevel
      const e1 = pt(17, 9), e2 = pt(22, 15), e3 = pt(32, 14), r1 = pt(22, -1), r2 = pt(25, -6); enmLn(e1[0], e1[1], e2[0], e2[1], S.e, 1); enmLn(e2[0], e2[1], e3[0], e3[1], S.e, 1);
      const bl = pt(27, 13); R(bl[0] - 1, bl[1] - 1, 3, 2, '#b3202a'); R(bl[0], bl[1] + 1, 1, 2, P.B); enmLn(r1[0], r1[1], r2[0], r2[1], S.c, 2); R(r2[0], r2[1], 1, 1, S.e);                      // old blood on the heel; the back spike
      const m = pt(22, 5); R(m[0] - 1, m[1] - 1, 2, 2, S.a);
      if (hold || (wind && !sn && wl > 0.5)) { R(e2[0] - 1, e2[1], 2, 1, RID_EYE); R(e2[0], e2[1] - 1, 1, 1, '#ffffff'); }                                                                        // the glint that sits on the edge while it is held
      if (wind) q.TG = [e2[0], e2[1], '#ffffff']; }
    else { R(gx - 4, gy - 7, 8, 1, S.e); R(gx - 5, gy + 6, 10, 1, S.d); R(gx - 2, gy - 1, 4, 3, S.c); R(gx - 1, gy + 4, 3, 2, '#b3202a'); } };
  // the sweep of the axe: a hard ribbon in front of him, a darker one behind, and grit kicked off the floor
  if (spin && !raw) { for (let i = 1; i < 10; i++) { const an = sp - i * 0.22, x = cos(an) * 38, fr = sin(an) > 0; R(x - 3, -25 + round(sin(an) * 3), 7, fr ? 2 : 1, fr ? (i < 4 ? '#ffffff' : S.e) : S.c); }
    for (let i = 0; i < 4; i++) R(-40 + i * 26 + round(sin(sp + i) * 4), -2 - ((i * 3 + round(q.t * 20)) % 4), 2, 2, i & 1 ? '#5a5048' : '#8a8474'); }
  // hood tail and mantle behind, the axe at rest behind the body
  enmCloth(SX - 4, SY + 3, 6, 15, clamp(abs(e.vx) / 60, 0, 1) + (spin ? 0.8 : 0), P.c, P.d, P.t, 1.6, e.ph, 2, P.e);
  if (!front && !(spin && sin(sp) > 0)) axe(1);
  leg(hipX - 2, -1, 0); leg(hipX + 3, 1, 1);
  // torso: a slab of scarred flesh; from the front a butcher's apron stiff with old blood, from behind the bare back
  { const T0 = view === 1 ? BOD_SIDE : view === 2 ? BOD_BACK : BOD_FRONT, sh = d => hipX + round(LN * d / 19); enmMap(T0, hipX, hipY, lx, LN);
    if (view === 0) { R(sh(11) + 2, hipY - 11, 3, 1, P.B); R(sh(8) + 1, hipY - 8, 2, 2, P.B); R(sh(8) + 1, hipY - 8, 1, 1, '#b3202a'); R(sh(16) - 4, hipY - 16, 3, 1, P.f); R(sh(15) - 3, hipY - 15, 1, 1, P.f); R(sh(6) + 1, hipY - 6, 2, 2, '#c8963c'); R(sh(6) + 1, hipY - 6, 1, 1, '#ffe6a0'); }   // stains, an old scar, the buckle
    else if (view === 2) { R(hipX - 4, hipY - 15, 4, 1, P.f); R(hipX - 3, hipY - 14, 4, 1, P.f); R(hipX + 1, hipY - 10, 3, 1, P.f); } }
  if (face) for (let i = 0; i < 7; i++) { const len = 9 - (i === 0 || i === 6 ? 2 : 0) + round(sin(time * 4 + e.ph + i * 0.7) * 0.8 - vl * 0.3), x = hipX + i + round(-vl * 0.5); R(x, hipY + 1, 1, len, i === (L ? 0 : 6) ? P.r : i & 1 ? P.q : P.p); R(x, hipY + len, 1, 1, i & 1 ? P.B : P.p); }
  if (!front && !spin) axe(2);
  // ring of keys at the hip
  if (view !== 1) { const kx = hipX - 5, ky = hipY - 5; R(kx - 1, ky, 3, 3, '#7a5a20'); R(kx, ky + 1, 1, 1, P.K); R(kx - 1, ky, 2, 1, '#c8963c'); for (let j = 0; j < 4; j++) R(kx + round(sin(time * 5 + e.ph + j * 0.6) * j * 0.4 - vl * j * 0.4), ky + 3 + j, 1, 1, j & 1 ? S.c : S.d); }
  // mantle over the shoulders, then the hood
  { const HX = SX + 1, HY = SY - 1 + headD; if (view === 1) { enmMap(BOD_MANT_S, SX, SY - 1, lx); for (let i = 0; i < 4; i++) R(SX - 5 + i * 3, SY + 3, 2, 1 + (i & 1), i & 1 ? P.c : P.d); } else { enmMap(BOD_MANT, SX, SY - 1, lx); for (let i = 0; i < 6; i++) R(SX - 8 + i * 3, SY + 3, 2, 1 + (i & 1), i & 1 ? P.c : P.d); }
    enmMap(BOD_HOOD, HX, HY, lx);
    if (face) { const ec = dz > 0 ? '#7a3a20' : wind && wu > 0.6 ? '#ffe6ae' : '#ff7a3a'; R(HX + 1, HY - 6, 1, 2, ec); R(HX + 3, HY - 6, 1, 2, ec); R(HX, HY - 2, 4, 1, P.c); if (dz <= 0) q.GL.push([HX + 2, HY - 5, 7, 'rgba(255,90,40,0.9)', 0.45 + wu * 0.4]); }
    else { R(HX + 1, HY - 6, 1, 2, P.d); R(HX + 3, HY - 6, 1, 2, P.c); }
    if (dz > 0 && !raw) for (let i = 0; i < 3; i++) { const an = time * 5 + i * 2.1; R(HX + cos(an) * 8, HY - 16 + sin(an) * 2, 1, 1, i & 1 ? '#ffe6ae' : '#ffffff'); } }
  if (front || (spin && sin(sp) > 0)) axe(0);
}
function monBodelAI(e, dt, h, X) {
  const M = MON.def.bodel, dx = h.x - e.x, ad = abs(dx), A = M.atk[e.atk] || M.atk.klyv;
  switch (e.st) {
    case 'mv': { e.cd -= dt; e.sp -= dt; e.face = dx >= 0 ? 1 : -1;
      e.vx += ((X.ok && ad > (e.rd || 34) ? e.face : 0) * M.spd * X.fast * (ad > 120 ? 1.6 : 1) - e.vx) * min(1, dt * 6);
      if (X.ok && e.cd <= 0 && e.y >= GY - 1) {                                 // the spin takes the whole floor: nobody else may strike while it turns (cost 2)
        if (e.sp <= 0 && ad < 120 && h.y > GY - 30) { if (monAsk(e, h, 'm', 2)) { e.sp = monR(e, 6, 8); monBegin(e, 'snurr'); tone(70, 110, 0.9, 0.3, 'sawtooth'); noise(0.9, 200, 0.14, 2, 0, 900); } else e.cd = 0.25; }
        else if (ad < M.range && h.y > e.y - 70) { if (monAsk(e, h, 'm')) { monBegin(e, 'klyv'); tone(90, 60, 0.6, 0.2, 'sawtooth'); } else e.cd = 0.25; } }
      break; }
    case 'wind': if (e.t > A.wind / X.wf) { e.st = 'strike'; e.t = 0; e.did = false; e.lh = -9; e.nh = 0; e.wh = 0; noise(0.2, 600, 0.3, 0.8, 0, 2000); } break;
    case 'strike': if (e.atk === 'snurr') { const dir = dx >= 0 ? 1 : -1; e.vx += ((X.ok && ad > 8 ? dir : 0) * 64 * X.fast - e.vx) * min(1, dt * 3);
        e.wh -= dt; if (e.wh <= 0) { e.wh = 0.225; noise(0.16, 700, 0.2, 0.8, 0, 2200); if (e.y >= GY - 1) dust(e.x + rnd(-30, 30), 2); }
        if (e.t > 0.12 && e.t - e.lh > 0.8 && e.nh < 1 && ad < M.reach2 && h.y > GY - 20 && e.y >= GY - 6) { if (monHit(e, h, M.dmg2, sign(h.x - e.x) || 1)) { e.lh = e.t; e.nh++; shake = max(shake, 5); } }
        if (e.t > A.st) { e.st = 'rec'; e.t = 0; e.face = dx >= 0 ? 1 : -1; } }
      else { if (!e.did && e.t > A.st * 0.45) { e.did = true; const f = dx * e.face, ix = e.x + e.face * 38; if (f > -6 && f < M.reach && h.y > e.y - 70) { if (monHit(e, h, M.dmg, e.face)) kickX += e.face * 5; }
          dust(ix, 12); sparks(ix, GY - 2, 10); shake = max(shake, 8); if (typeof wQuake === 'function') wQuake(ix, 1); kickY += 4; sfx.boom(); star(ix, GY - 4, 40, 1); shockRing(ix, GY - 1, 40, 1); for (const p of props) if (!p.dead && abs(p.x - ix) < 22) hitProp(p, 9, e.face, true);
          if (e.elite === 'skold') shots.push({ x: e.x + e.face * 30, y: GY - 6, vx: e.face * 130, vy: 0, life: 0.6, wave: 1 }); }
        if (e.t > A.st) { e.st = 'rec'; e.t = 0; } } break;
    case 'rec': if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = monR(e, 1.0, 1.6) / X.fast; } break;
  }
}
/* poise: only a heavy blow staggers him, and nothing stops the spin once it turns */
function monBodelPre(e) { e._sv = [e.st, e.t, e.atk, e.did, e.vx]; }
function monBodelPost(e, hp0, dir, heavy) { const sv = e._sv; e._sv = null; if (!sv || e.hp <= 0 || e.st !== 'hurt') return; const spin = sv[0] === 'strike' && sv[2] === 'snurr';
  if (sv[0] !== 'spawn' && sv[0] !== 'hurt' && (!heavy || spin)) { e.st = sv[0]; e.t = sv[1]; e.atk = sv[2]; e.did = sv[3]; e.vx = sv[4] + (e.vx - sv[4]) * 0.15; e.vy = 0; } else e.vx *= 0.4; }

/* the hound's own skull for the head that flies off */
function monSkullCv() { if (MON.skull) return MON.skull; const c = mk(16, 10), old = g; g = c.getContext('2d'); try { const P = MON.pal; R(1, 1, 7, 7, P.ol); R(2, 2, 5, 5, P.b1); R(2, 2, 5, 1, P.b2); R(2, 6, 5, 1, P.b0); R(7, 3, 8, 4, P.ol); R(7, 4, 7, 2, P.b1); R(7, 4, 6, 1, P.b2); R(14, 4, 1, 1, '#12080c'); R(9, 6, 1, 1, P.tt); R(12, 6, 1, 2, P.tt); R(4, 3, 2, 2, '#12080c'); R(5, 3, 1, 1, '#ff3a2a'); R(1, 0, 3, 2, P.ol); R(2, 0, 1, 1, P.h2); R(3, 8, 8, 2, P.ol); R(4, 8, 6, 1, P.b0); R(0, 5, 2, 3, P.g1); } finally { g = old; } return MON.skull = c; }
MON.def.hund.gibs = e => { for (let i = gibs.length - 1; i >= 0 && i > gibs.length - 30; i--) { const q = gibs[i]; if (q.kind === 'head' && q.sk === 'hund' && !q.cv) { q.cv = monSkullCv(); q.px = 8; q.py = 5; q.sc = 0; q.flip = e.face; break; } } };

MON.def.hangd.draw = monHang; MON.def.hangd.ai = monHangAI; MON.def.hangd.phys = monHangPhys; MON.def.hangd.init = monHangInit; MON.def.hangd.under = monHangRope;
MON.def.pest.draw = monPest; MON.def.pest.ai = monPestAI; MON.def.pest.phys = monPestPhys; MON.def.pest.rate = 6; MON.def.pest.init = e => { e.fuse = 0; e.fused = 0; };
MON.def.pest.gibs = e => { monCloud(e.x); for (let i = 0; i < 26; i++) part(e.x + rnd(-10, 10), e.y - rnd(4, 28), rnd(-140, 140), -rnd(20, 200), rnd(0.4, 0.9), i % 3 ? '#9ac83c' : '#d8f070', { g: 380, s: 1 + (i & 1) }); noise(0.4, 300, 0.5, 2, 0, 80); shockRing(e.x, GY - 1, 40, 0, 0.5); };
MON.def.garg.draw = monGarg; MON.def.garg.ai = monGargAI; MON.def.garg.phys = monGargPhys; MON.def.garg.init = monGargInit;
MON.def.garg.post = (e, hp0, dir, heavy) => { if (e.hp < hp0 && e.st === 'hurt') { e.vy = heavy ? 220 : 60; if (heavy) e.dn = 2; } };
MON.def.garg.gibs = (e, dir) => { for (let i = 0; i < 6; i++) gibs.push({ x: e.x + rnd(-6, 6), y: e.y - rnd(2, 22), vx: dir * rnd(10, 150) + rnd(-60, 60), vy: -rnd(40, 260), rot: 0, vr: rnd(-14, 14), life: rnd(3, 6), stone: 1, hh: 1, sz: 2 + floor(random() * 3), c: MON.pal.t2, c2: MON.pal.t4 }); };
MON.def.bodel.draw = monBodel; MON.def.bodel.ai = monBodelAI; MON.def.bodel.rate = 5; MON.def.bodel.pre = monBodelPre; MON.def.bodel.post = monBodelPost;
MON.def.bodel.gibs = null;   // its pieces are cut from its own picture (monOwn)

/* =====================================================================================================================
   ROLES. Every kind has one job in a fight, and the plan below is written in these jobs.
     cls   which attack budget its normal attack draws on: 'm' close combat, 'r' ranged or from the air
     hold  where it waits while it has no token, in pixels from the hero (0 for kinds that are not kept in the ring)
     near  how close the one holding the token walks before it winds up
     adv   1: a body that keeps coming and stands in its own range (it still needs a token to strike)
     w     weight: when two stand on the same spot the lighter one makes room
     wx    seconds added to the stock wind-up of the original kinds, so the shortest tell in the game is 0.42 s
   ===================================================================================================================== */
MON.role = {
  husk:    { job: 'rusher',  cls: 'm', hold: 66, near: 26, w: 1, wx: 0.05 },   // ASKHAMN: runs in for one slash, or pounces from the ring
  hund:    { job: 'flanker', cls: 'm', hold: 80, near: 22, w: 1 },             // LIKHUND: prowls, darts in, vaults over you and bites from behind
  lancer:  { job: 'poker',   cls: 'm', hold: 94, near: 52, w: 2 },             // BENLANSIÄR: shield up while it walks; long thrust, or a thrown spear from range
  wraith:  { job: 'ranged',  cls: 'r', hold: 126, w: 0 },                      // TÖRNESKUGGA: floats out of reach and shoots
  hangd:   { job: 'denial',  cls: 'r', hold: 0, w: 0 },                        // HÄNGLING: owns the air over one spot; swings through it or spits at you
  pest:    { job: 'denial',  cls: 'm', hold: 28, near: 26, adv: 1, w: 3 },     // PESTBÄRARE: slow, bursts into a cloud that takes floor away
  riddare: { job: 'blocker', cls: 'm', hold: 32, near: 32, adv: 1, w: 3 },     // GRAVRIDDARE: a wall that walks; heavy blow or his back
  garg:    { job: 'flyer',   cls: 'r', hold: 84, w: 0 },                       // STENGAST: circles, stoops twice, then has to land
  brute:   { job: 'heavy',   cls: 'm', hold: 38, near: 40, adv: 1, w: 4 },     // SLAKTAREN: slow chop, long charge, quake against ledges
  bodel:   { job: 'heavy',   cls: 'm', hold: 40, near: 44, adv: 1, w: 4 } };   // BÖDEL: cannot be staggered by light blows; long spin
for (const m of MONSTERS) if (MON.role[m.key]) m.job = MON.role[m.key].job;

/* =====================================================================================================================
   THE DIRECTOR
   Attack tokens. An enemy may only begin an attack (or begin walking in for one) after monAsk() says yes. The rules:
     1. budget: [close, ranged] attackers at once, set by the wave (default 1 + 1; two players get one more close attacker);
        a floor-filling move (the headsman's spin, the butcher's charge and quake) costs 2 and so runs alone;
     2. turn gap: at least 0.45 s (0.3 s with two players) between two attacks beginning, so two blows never land together;
     3. mercy: nobody begins an attack on a hero for 1 s after that hero was hurt, 1.5 s when that hero is below a third of
        its life (no stun-locks; the hero without a shield is the one who needs the longer breath);
     4. only what is on screen may begin an attack; nothing begins while someone is talking;
     5. one close attacker per hero while the two heroes stand apart;
     6. the flood: nothing that walks begins an attack while it stands in rising water (the water is the attacker then).
   The token is e.tk ('m' or 'r', '' when it has none), its cost e.tc and its target e.tg (hero index): plain fields.
   ===================================================================================================================== */
function monOnScr(x) { return x > camX + 8 && x < camX + W - 8; }
function monWet(x) { try { const X = typeof WX !== 'undefined' ? WX : null; return X && X.k === 'flood' && typeof wFloodAt === 'function' ? wFloodAt(X, x) || 0 : 0; } catch (_) { return 0; } }
/* QA B1: from the plague town on two melee attackers may work at once, from the cathedral on two ranged ones as well; two players add one more melee turn */
function monBudget() { const E = MON.enc; let t = E.on ? E.tok : [1, 1]; if (E.on && E.a >= 1) t = [max(t[0], 2), max(t[1], E.a >= 3 ? 2 : 1)]; return twoP && alive().length > 1 ? [t[0] + 1, t[1]] : t; }
/* health by act in the planned arenas (x1.8 instead of x1.5 for two players), and the old engine boss of the fortress and the cathedral */
MON.hpA = [1, 1.3, 1.7, 2.1, 2.5]; MON.hpB = { fortress: 320, cathedral: 380 };
function monHp(e) { try { const D = EDEF[e.type]; if (!D || e.giant || e.part) return;
    if (e.type === 'boss') { const b = MON.hpB[ACTS[act] && ACTS[act].key]; if (b && e.max === D.hp * (twoP ? 1.5 : 1)) e.hp = e.max = b * (twoP ? 1.5 : 1); return; }
    if (lock && MON.role[e.type] && encPlan(act, zoneI)) e.hp = e.max = D.hp * (MON.hpA[act] || 1) * (twoP ? 1.8 : 1); } catch (x) { monErr(x); } }
function monAsk(e, h, cls, cost) {
  const D = MON.dir; cost = cost || 1; if (!h || h.st === 'dead' || dlgQ.length || !monOnScr(e.x)) return false;
  const hi = max(0, heroes.indexOf(h)); if (time - D.hit[hi] < (h.hp < (h.mhp || 100) * 0.34 ? 1.5 : 1) || time - D.last < (MON.enc.on && MON.enc.a >= 1 ? (twoP ? 0.2 : 0.25) : twoP ? 0.3 : 0.45)) return false;
  if (!EDEF[e.type].fly && monWet(e.x) > 0.45) return false;
  const B = monBudget(); let nm = 0, nr = 0, onH = 0;
  for (const o of ens) { if (o === e || o.dead || !o.tk) continue; if (o.tk === 'm') { nm += o.tc || 1; if (o.tg === hi) onH++; } else nr++; }
  if (cls === 'm') { if (B[0] < 1 || nm + cost > max(B[0], cost)) return false; if (onH > 0 && B[0] > 1 && heroes.length > 1 && abs(heroes[0].x - heroes[1].x) > 70) return false; }
  else if (nr >= B[1]) return false;
  e.tk = cls; e.tc = cost; e.tg = hi; D.last = time; return true;
}
/* The ring. Every 0.35 s the walking enemies around each hero are ranked on each side by distance, and each gets a
   place: e.rd pixels from the hero, never closer than 24 px to the one in front of it. Flyers are ranked per kind. */
function monRanks() {
  const fl = {}; for (let hi = 0; hi < heroes.length; hi++) { const h = heroes[hi]; if (h.st === 'dead') continue;
    for (const sd of [-1, 1]) { const L = []; for (let i = 0; i < ens.length; i++) { const e = ens[i], R = MON.role[e.type]; if (!R || e.dead || e.st === 'spawn' || EDEF[e.type].fly || near(e) !== h || (e.x < h.x ? -1 : 1) !== sd) continue; L.push(e); }
      L.sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x) || ens.indexOf(a) - ens.indexOf(b)); let prev = -99;
      for (let k = 0; k < L.length; k++) { const e = L[k], R = MON.role[e.type]; e.rk = k; prev = max(R.hold, prev + 32); e.rd = prev + (R.adv ? 0 : round(sin(time * 0.8 + hi * 2 + sd) * (10 + (k % 3) * 2))); } } }   // 32 apart, pacing 20 to 28 px together: never closer than 28
  for (const e of ens) { const R = MON.role[e.type]; if (!R || e.dead || !EDEF[e.type].fly) continue; const h = near(e), k = e.type + heroes.indexOf(h); e.rk = fl[k] | 0; fl[k] = e.rk + 1; }
}
/* where a waiting walker wants to stand. Against a wall there is no room behind the hero: then it takes the open side. */
function monSlot(e, h, X) {
  const R = MON.role[e.type], sd = e.x < h.x ? -1 : 1, d = e.rd || R.hold; let tx = h.x + sd * d;
  if (tx < X.lo + 6 || tx > X.hi - 6) { const room = sd > 0 ? X.hi - 6 - h.x : h.x - X.lo - 6; tx = room >= (R.near || 30) + 16 ? clamp(tx, X.lo + 6, X.hi - 6) : clamp(h.x - sd * d, X.lo + 6, X.hi - 6); }
  return tx;
}

/* =====================================================================================================================
   THE ORIGINAL FOUR between attacks. js/game.js still plays their wind-up, strike and recovery (those are tied frame for
   frame to the sprites in js/enemies.js); here is only what they do in between, in state 'mv', under the same director.
   ===================================================================================================================== */
function monBaseBegin(e, a, cls, cost) { const D = EDEF[e.type], R = MON.role[e.type], f = monFast(e);
  e.wo = (R.wx || 0) + (f > 1 ? D.wind / monWF(e) - D.wind / f : 0); e.st = 'wind'; e.t = -e.wo; e.atk = a; e.did = false; e.go = 0; e.an = (e.an | 0) + 1; if (!e.tk) { e.tk = cls || R.cls; e.tc = cost || 1; } }
function monBaseAI(e, dt, h, X) {
  const ty = e.type, D = EDEF[ty], R = MON.role[ty], dx = h.x - e.x, ad = abs(dx), up = h.y < GY - 30;
  e.face = dx >= 0 ? 1 : -1; e.cd -= dt; e.sp -= dt; e.upT = up ? (e.upT || 0) + dt : 0; e.flee = 0;
  if (D.fly) {                                                                   // the thorn shade: keeps its distance and its height, one above the other
    const sd = e.x < h.x ? -1 : 1, d = R.hold + (e.rk || 0) * 28; let tx = h.x + sd * d; if (tx < X.lo + 8 || tx > X.hi - 8) { tx = clamp(tx, X.lo + 8, X.hi - 8); if (abs(tx - h.x) < 84) tx = clamp(h.x - sd * d, X.lo + 8, X.hi - 8); }
    const want = X.ok && abs(tx - e.x) > 8 ? sign(tx - e.x) : 0; e.vx += (want * D.spd * X.fast - e.vx) * min(1, dt * 5);
    e.y += (min(GY - 40, h.y - 26) - (e.rk || 0) * 11 + sin(time * 2 + e.ph) * 6 - e.y) * min(1, dt * 3);
    if (X.ok && e.cd <= 0 && ad < D.range + 8) { if (monAsk(e, h, 'r')) monBaseBegin(e, e.elite || (e.an | 0) % 3 === 2 ? 'volley' : '', 'r'); else e.cd = 0.25; }
    return; }
  let tx = R.adv ? h.x - e.face * (e.rd || R.hold) : monSlot(e, h, X), k = 1; const inR = ad < D.range + 8 && abs(h.y - e.y) < 34, gnd = e.y >= GY - 1;
  if (e.go > 0) { e.go -= dt; tx = h.x - e.face * (R.near - 4); k = 1.3;          // token in hand: walk in and strike
    if (inR && gnd) { monBaseBegin(e, ''); return; }
    if (e.go <= 0 || up) { e.go = 0; e.tk = ''; e.cd = monR(e, 0.4, 0.8); } }
  else if (X.ok && e.cd <= 0 && gnd) { let ok = false;
    if (ty === 'husk') { if (up) { if (e.upT > 0.4 && ad < 125 && monAsk(e, h, 'm')) { monBaseBegin(e, 'pounce'); return; } }
      else if (inR) { if (monAsk(e, h, 'm')) { monBaseBegin(e, ''); return; } }
      else if (e.sp <= 0 && ad > 54 && ad < 125) { if (monAsk(e, h, 'm')) { e.sp = monR(e, 4, 6); monBaseBegin(e, 'pounce'); return; } }
      else if (monAsk(e, h, 'm')) { e.go = 1.6; ok = true; } }
    else if (ty === 'lancer') { if (ad > 66 && ad < 240 && (up ? e.upT > 0.4 : e.sp <= 0) && monAsk(e, h, 'r')) { e.sp = monR(e, 3.5, 5); monBaseBegin(e, 'throw', 'r'); return; }
      if (up) { }
      else if (inR) { if (monAsk(e, h, 'm')) { monBaseBegin(e, ''); return; } }
      else if (monAsk(e, h, 'm')) { e.go = 1.8; ok = true; } }
    else { if (up) { if (e.upT > 0.5 && ad < 160 && monAsk(e, h, 'm', 2)) { monBaseBegin(e, 'quake'); return; } }
      else if (inR) { if (monAsk(e, h, 'm')) { monBaseBegin(e, ''); return; } }
      else if (e.sp <= 0 && ad > 80 && ad < 230) { if (monAsk(e, h, 'm', 2)) { e.sp = monR(e, 5.5, 7.5); monBaseBegin(e, 'charge'); return; } } }
    if (!ok) e.cd = 0.25; }
  if (!(e.go > 0) && !R.adv) { if (abs(tx - e.x) < 40) k = 0.6; if (enmTaunt(e) > 0) tx = e.x; }
  let want = abs(tx - e.x) > 5 ? sign(tx - e.x) : 0; if (ty === 'lancer' && ad < 38 && !(e.go > 0)) want = -e.face;
  e.vx += ((X.ok ? want : 0) * D.spd * X.fast * k - e.vx) * min(1, dt * 6);
}

/* ---------- shared AI plumbing ---------- */
function monBegin(e, a) { e.st = 'wind'; e.t = 0; e.atk = a; e.did = false; e.go = 0; e.an = (e.an | 0) + 1; MON.atkN++; if (!e.tk) { e.tk = MON.role[e.type] ? MON.role[e.type].cls : 'm'; e.tc = 1; } }
/* the only way a monster hurts a hero: never a dead, rolling or invulnerable one */
function monHit(e, h, d, dir) { if (!h || h.st === 'dead' || h.st === 'roll' || h.inv > 0) return false; const hp0 = h.hp; H0 = h; hurtHero(d, dir || 1); return h.hp < hp0; }
const MON_ST = { spawn: 1, hurt: 1, mv: 1, wind: 1, strike: 1, rec: 1 };
function monUpdate(dt) {
  const D = MON.dir, E = MON.enc, H = H0, lo = (lock ? lock[0] : 0) + 10, hi = (lock ? lock[1] : L) - 10;
  monFxUpd(dt); monEncTick(dt);
  /* what happened to the heroes this frame: a hit starts the mercy second; a blocked blow (the paladin's shield) throws the attacker back */
  for (let i = 0; i < heroes.length && i < 2; i++) { const h = heroes[i]; if (h.hp < D.hp[i] - 0.01) D.hit[i] = time; D.hp[i] = h.hp;
    if ((h.blk || 0) > D.blk[i] + 0.05) { let b = null, bd = 80; for (const e of ens) { const R = MON.role[e.type]; if (!R || e.dead || e.st !== 'strike' || R.w >= 4 || EDEF[e.type].fly || e.y < GY - 2) continue; const d = (e.x - h.x) * h.face; if (d > -6 && d < bd) { bd = d; b = e; } }
      if (b) { b.st = 'rec'; b.t = -0.45; b.did = true; b.tk = ''; b.vx = -b.face * 90; } }
    D.blk[i] = h.blk || 0; }
  if (time < D.last) D.last = time - 1; for (let i = 0; i < 2; i++) if (time < D.hit[i]) D.hit[i] = time - 2;
  D.rkT -= dt; if (D.rkT <= 0) { D.rkT = 0.35; monRanks(); }
  let n = 0; for (const e of ens) if (!e.dead && e.type !== 'boss' && (e.st === 'wind' || e.st === 'strike')) n++; MON.atkN = n;
  for (let i = 0; i < ens.length; i++) { const e = ens[i], M = MON.def[e.type], R = MON.role[e.type]; if (!R || e.dead || e.hsT > 0) continue;
    try {
      if (M) { if (!isFinite(e.x)) e.x = clamp(H && isFinite(H.x) ? H.x + 60 : lo + 20, lo, hi); if (!isFinite(e.y)) e.y = GY; if (!isFinite(e.vx)) e.vx = 0; if (!isFinite(e.vy)) e.vy = 0; if (!isFinite(e.t)) e.t = 0; if (!isFinite(e.cd)) e.cd = 0.5;
        e.x = clamp(e.x, lo, hi); if (e.y > GY) { e.y = GY; e.vy = 0; } if (!M.fly && e.y < GY - 170) { e.y = GY - 170; e.vy = max(0, e.vy); } }
      const h = near(e) || H; if (!h) continue; const X = { fast: monFast(e), wf: monWF(e), ok: h.st !== 'dead' && !dlgQ.length, lo, hi, atkMax: 2 };
      if (e.st === 'spawn') { e.ps = 'spawn';
        if (e.t < 0) { if (!e.tl && e.t > -1.25) { if (!EDEF[e.type].fly && monWet(e.x) > 0.25) e.t = -1.25; else { e.tl = 1; monTellFx(e); } } continue; } // waiting its turn, then 0.8 s of tell
        if (M && M.phys) M.phys(e, dt, h, X); continue; }
      if (M && M.phys) { M.phys(e, dt, h, X); if (e.dead) continue; }
      if (e.st === 'walk') {                                                      // the stock states hand back to 'walk': from there on the enemy is ours
        e.cd = e.ps === 'rec' ? monR(e, 1.3, 2.2) / X.fast : e.ps === 'spawn' ? (e.cd0 > 0 ? e.cd0 : 0.6) : max(e.cd || 0, 0.45); e.st = 'mv'; e.t = 0; e.go = 0; e.tk = ''; e.wo = 0; }
      else if (e.st === 'hurt') { e.tk = ''; e.go = 0; e.wo = 0; if (!EDEF[e.type].fly && e.y >= GY - 1 && abs(e.vx) > 50 && typeof dust === 'function') { e._sk = (e._sk || 0) + dt; if (e._sk > 0.07) { e._sk = 0; dust(e.x - sign(e.vx) * 4, 1); } } if (M && e.t > 1.4 && e.y >= GY - 1) { e.st = 'mv'; e.t = 0; } } // staggers are driven by game.js; this is only a net under it
      else if (e.st === 'rec') e.tk = '';                                          // the blow is over: the next one may begin while this one recovers
      else if (!MON_ST[e.st]) { e.fT = (e.fT || 0) + dt; if (e.fT > 3) { e.fT = 0; e.st = 'mv'; e.t = 0; e.tk = ''; } e.ps = e.st; continue; } // a state we do not know (a launch, a stun): leave it alone, but never for ever
      if (e.type === 'brute') { if (e.st !== 'strike') e._qk = 0; else if (e.did && !e._qk && e.atk !== 'charge') { e._qk = 1; if (typeof wQuake === 'function') wQuake(e.x + e.face * 28, e.atk === 'quake' ? 1 : 0.5); } }
      e.fT = 0; e.ps = e.st; if (e.st === 'mv' && e.y >= GY - 1) e.wd = ((e.wd || 0) + e.vx * e.face * dt) % 7200;   // ground covered, for the walk cycle
      if (e.st === 'hurt') continue;
      if (E.on && E.a >= 1 && e.st === 'mv' && e.cd > 0) e.cd -= dt * 0.43;                 // from the plague town on, the pause between one creature's attacks is 0.7 of what it was
      if (M) M.ai(e, dt, h, X); else if (e.st === 'mv') monBaseAI(e, dt, h, X);
      if (e.st === 'mv') {
        if (!(e.go > 0) && e.tk) e.tk = '';
        if (!EDEF[e.type].fly) { const wet = monWet(e.x); if (wet > 0.3) { const lim = (M ? M.spd : EDEF[e.type].spd) * 0.5; e.vx = clamp(e.vx, -lim, lim); } // wading
          /* two bodies never share a spot: the lighter one (or the later one) steps aside */
          if (!(e.go > 0)) for (let j = 0; j < ens.length; j++) { const o = ens[j], Q = MON.role[o.type]; if (j === i || !Q || o.dead || o.st === 'spawn' || EDEF[o.type].fly || abs(o.x - e.x) >= 13 || abs(o.y - e.y) > 20) continue;
            if (Q.w > R.w || (Q.w === R.w && j < i)) { e.x = clamp(e.x + (e.x > o.x || (e.x === o.x && i > j) ? 1 : -1) * 34 * dt, lo, hi); break; } } } }
    } catch (x) { monErr(x); e.st = 'mv'; e.t = 0; e.tk = ''; }
  }
  H0 = H;
}

/* ---------- things monsters leave in the world (clouds, spit). Each is a plain record { k, t, life, x, ... }; what it
   does and how it looks is looked up in MON.fxDef[k], so the list itself holds no functions and can be sent as it is ---------- */
function monFxUpd(dt) { if (!MON.fx.length) return; for (const f of MON.fx) { f.t += dt; f.life -= dt; const F = MON.fxDef[f.k]; try { if (F && F.upd) F.upd(f, dt); else if (!F) f.life = 0; } catch (x) { monErr(x); f.life = 0; } } MON.fx = MON.fx.filter(f => f.life > 0); if (MON.fx.length > 60) MON.fx.splice(0, MON.fx.length - 60); }
/* the spawn tell: for 0.8 s before anything rises, the place it will rise from shows it */
function monTellFx(e) { if (!monOnScr(e.x) && abs(e.x - camX - W / 2) > W) return; const fly = EDEF[e.type].fly;
  if (!fly) { for (let i = 0; i < 5; i++) part(e.x + rnd(-6, 6), GY - 1, rnd(-26, 26), -rnd(20, 70), rnd(0.3, 0.6), T.ramp[i & 1 ? 5 : 7], { g: 300 }); noise(0.5, 140, 0.16, 1.2, 0, 60); }
  else if (e.type === 'hangd') noise(0.5, 420, 0.07, 7, 0, 160); else tone(520, 760, 0.5, 0.035, 'triangle'); }
function monTellDraw(e) { const u = clamp((e.t + 1.2) / 1.2, 0, 1), X = round(e.x), ty = e.type, w = MON.def[ty] ? MON.def[ty].w : EDEF[ty].w, rim = T && T.rim || '#a8c0d2', ol = '#07050a';
  if (ty === 'hangd') { // the rope comes down first, a noose swinging on its end, and bile drips from it
    const n = round(10 + u * 34), sw = round(sin(time * 5 + e.ph) * (1 + u * 3)); R(X - 1, 0, 3, n, ol); R(X, 0, 1, n, '#8a7648'); for (let j = 3; j < n; j += 4) R(X, j, 1, 1, '#c8b070');
    R(X + sw - 3, n, 7, 8, ol); R(X + sw - 2, n + 1, 5, 6, '#8a7648'); R(X + sw - 1, n + 2, 3, 4, ol); R(X + sw - 2, n + 1, 2, 1, '#c8b070'); if (u > 0.3) { const d = round((time * 34 + e.ph * 9) % 16); R(X + sw, n + 9 + d, 1, 3, '#9ac83c'); R(X + sw, n + 9 + d, 1, 1, '#e0ff8a'); } return; }
  if (EDEF[ty].fly) { // the air knots itself: a ring of sparks closing on a hard little star
    const cy = (ty === 'garg' ? GY - 64 : GY - 34) - 14, c0 = ty === 'garg' ? '#767c8c' : '#8a3ad0', c1 = ty === 'garg' ? '#e0e4f0' : '#ffd0ff', r = round(34 - 24 * u), st8 = floor(time * 12) % 8;
    for (let i = 0; i < 8; i++) { const an = (i + st8 * 0.5) * 0.7854, px = X + round(cos(an) * r), py = cy + round(sin(an) * r * 0.8); R(px - 1, py - 1, 5, 5, ol); R(px, py, 3, 3, i & 1 ? c0 : c1); }
    const k = round(2 + u * 7); R(X - k - 1, cy - 1, k * 2 + 3, 3, ol); R(X - 1, cy - k - 1, 3, k * 2 + 3, ol); R(X - k, cy, k * 2 + 1, 1, c1); R(X, cy - k, 1, k * 2 + 1, c1); R(X, cy, 1, 1, '#ffffff'); return; }
  /* the ground splits where it will come up: a black crack with a lit lip that widens, slabs tilting out of it, stones
     thrown up, and for the last half a bone hand feeling its way out */
  const hw = round(7 + u * (w + 7)), jt = floor(time * 14 + e.ph) % 3;
  R(X - hw - 1, GY - 2, hw * 2 + 3, 4, ol); R(X - hw, GY - 2, hw * 2 + 1, 1, rim); R(X - hw + 2, GY, max(1, hw * 2 - 3), 1, '#2a0a10');
  for (const sd of [-1, 1]) { const bx = X + sd * (hw + 1), hgt = round(4 + u * 9); R(bx - 2, GY - 2 - hgt, 5, hgt + 2, ol); R(bx - 1, GY - 1 - hgt, 3, hgt, T.ramp[5]); R(bx - 1, GY - 1 - hgt, sd < 0 ? 3 : 1, 1, rim); R(bx + (sd < 0 ? 1 : -1), GY - hgt, 1, hgt - 1, T.ramp[3]); }
  for (let i = 0; i < 5; i++) { const k = (time * 2.2 + i * 0.21 + e.ph) % 1, px = X + round((i - 2) * hw * 0.5 + (i - 2) * k * 5), py = GY - 3 - round(sin(k * PI) * (12 + i * 3 + u * 16)); R(px - 1, py - 1, 5, 5, ol); R(px, py, 3, 3, T.ramp[6]); R(px, py, 3, 1, rim); }
  for (let i = 0; i < 3; i++) { const k = (time * 1.3 + i * 0.33 + e.ph) % 1, py = GY - 6 - round(k * (22 + u * 22)), px = X + (i - 1) * round(hw * 0.6); R(px - 1, py - 1, 4, 6, ol); R(px, py, 2, 4, rim); R(px, py, 2, 1, '#ffffff'); }
  if (u > 0.45) { const k = (u - 0.45) / 0.55, hh = round(5 + k * 13), hx = X + (jt - 1); R(hx - 2, GY - hh - 3, 6, hh + 3, ol); R(hx - 1, GY - hh, 3, hh, '#746d5a'); R(hx - 1, GY - hh, 1, hh, '#d8d0b8');
    for (let f = 0; f < 3; f++) { const fy = GY - hh - 2 - ((f + jt) % 2); R(hx - 3 + f * 2, fy - 1, 3, 4, ol); R(hx - 2 + f * 2, fy, 1, 3, f ? '#a0987f' : '#d8d0b8'); } }
}
function monFront(cx) {
  let any = MON.fx.length > 0; if (!any) for (const e of ens) if (!e.dead && (e._wl > 0 || (MON.def[e.type] && e.elite) || ((e._st || e.st) === 'spawn' && e.t < 0 && e.tl))) { any = true; break; } if (!any) return;
  g.save();
  try { g.translate(-cx, 0);
    for (const e of ens) if (!e.dead && (e._st || e.st) === 'spawn' && e.t < 0 && e.tl && MON.role[e.type] && e.x > cx - 40 && e.x < cx + W + 40) monTellDraw(e);
    for (const f of MON.fx) { const F = MON.fxDef[f.k]; if (F && F.draw) F.draw(f); }
    if (typeof enmReach === 'function') for (const e of ens) if (!e.dead && e._wl > 0 && e._rl > 0 && (e._st || e.st) === 'wind') { g.save(); g.translate(round(e.x), GY); g.scale(e.face, 1); enmReach(e._rl, e._wl); if (e._rb) { g.scale(-1, 1); enmReach(e._rl, e._wl); } g.restore(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.font = '8px monospace'; g.textAlign = 'center';
    for (const e of ens) if (MON.def[e.type] && !e.dead && e.elite && (e._st || e.st) !== 'spawn' && AFX[e.elite]) { const y = round(e.y - e.h - 12), n = AFX[e.elite].n, c = AFX[e.elite].p, f = round(28 * clamp(e.hp / e.max, 0, 1)); if (typeof hfText === 'function' && typeof HF3 !== 'undefined') { hfText(HF3, n, round(e.x) + 1, y - 5, '#050308', 1); hfText(HF3, n, round(e.x), y - 6, c, 1); } else { g.fillStyle = '#000'; g.fillText(n, round(e.x) + 1, y + 1); g.fillStyle = c; g.fillText(n, round(e.x), y); }
      R(e.x - 15, y + 1, 30, 5, '#050308'); R(e.x - 14, y + 2, 28, 3, '#1a0a10'); R(e.x - 14, y + 2, f, 3, c); R(e.x - 14, y + 2, f, 1, '#ffffff'); R(e.x - 16, y, 1, 7, '#c8963c'); R(e.x + 15, y, 1, 7, '#c8963c'); }
  } finally { g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}

/* =====================================================================================================================
   THE ENCOUNTER PLAN. One entry per zone of every act, in the order of ACTS[..].zones (null: the zone belongs to a boss
   or to a set piece of the level). Zone positions are the level's own and are not touched; only what fights there is.
   A wave:  { why, tok: [close, ranged], rest, g: [...], g2: [...], el: [affix, group, member] }
     g    groups: [kind, count, side, at, d, gap]
            side 'E' ahead (east) or 'W' behind (west) · at seconds after the wave begins · d pixels from the middle of the
            arena · gap pixels between the members of the group (they rise 0.35 s apart, nearest first)
     g2   groups added when two heroes play: another JOB for the second hero to answer, not just more of the same
     tok  how many may attack at once (see the director); two players get one more close attacker
     rest seconds of quiet before the wave (the first wave of a zone starts at once)
     el   the one elite of the wave and its affix, always the same one
   Every act teaches, then tests: a new kind first appears alone, then beside a kind you know, then in the mix before the boss.
   ===================================================================================================================== */
const ENC = {
  /* AKT I, heden: askhamnar (rusher), likhundar (flanker), en hängling (air). Budget 1 until the last wave. */
  moor: [
    { name: 'DE FÖRSTA SOM RESTE SIG', beat: 'HEDEN TIGER. FÖR EN STUND.', waves: [
      { why: 'teach the basic turn: one husk at a time, wind-up, slash, recovery', tok: [1, 0], g: [['husk', 1, 'E', 0, 150], ['husk', 1, 'E', 3, 175]], g2: [['husk', 1, 'W', 1.5, 160]] },
      { why: 'test it: three husks, one of them from behind', tok: [1, 0], g: [['husk', 2, 'E', 0, 140, 34], ['husk', 1, 'W', 1.6, 170]], g2: [['husk', 1, 'W', 2.4, 200]] },
      { why: 'NEW likhund, alone: learn the vault and the bite from behind', tok: [1, 0], rest: 1.6, g: [['hund', 1, 'E', 0, 170]], g2: [['hund', 1, 'W', 1, 170]] }] },
    { name: 'HÄNGTRÄDET', beat: 'TRÄDET VÄNTAR LÄNGRE FRAM.', waves: [
      { why: 'combine: hounds ahead, husks rising behind', tok: [1, 0], g: [['hund', 2, 'E', 0, 150, 40], ['husk', 2, 'W', 1.4, 160, 34]], g2: [['husk', 1, 'E', 2.5, 200]] },
      { why: 'NEW hängling, alone: learn the swing and the spit, cut it down while it climbs', tok: [1, 1], rest: 1.6, g: [['hangd', 1, 'E', 0, 60]], g2: [['hangd', 1, 'W', 1.5, 90]] },
      { why: 'the test before the boss: all three kinds, led by a burning husk', tok: [1, 1], rest: 2, el: ['eld', 1, 0], g: [['hangd', 1, 'E', 0, 40], ['husk', 2, 'E', 0.6, 150, 34], ['hund', 2, 'W', 2.2, 170, 40]], g2: [['hangd', 1, 'W', 3, 100]] }] },
    null],
  /* AKT II, den dränkta staden: pestbärare (area denial) among what you know; the last fight stands in the flood. */
  plague: [
    { name: 'KLOCKGRÄNDEN', beat: 'PESTKLOCKAN TYSTNAR.', waves: [
      { why: 'warm-up with known kinds', tok: [1, 0], g: [['husk', 2, 'E', 0, 140, 34], ['hund', 1, 'W', 1.5, 170]], g2: [['hund', 1, 'W', 2.2, 200]] },
      { why: 'NEW pestbärare, alone: learn the cone, the cloud it leaves and the lit fuse', tok: [1, 0], rest: 1.6, g: [['pest', 1, 'E', 0, 170]], g2: [['pest', 1, 'W', 2.5, 180]] }] },
    { name: 'NEDRE TORGET', beat: 'VATTNET STIGER I GRÄNDERNA.', waves: [
      { why: 'combine: husks behind you herd you toward the bearer ahead', tok: [1, 0], g: [['pest', 1, 'E', 0, 120], ['husk', 3, 'W', 1, 150, 32]], g2: [['hund', 2, 'E', 3, 190, 40]] },
      { why: 'the test: bearers closing from both sides take the floor, a fast pack leader hunts across it, a hängling takes the air', tok: [1, 1], rest: 2, el: ['snabb', 2, 0],
        g: [['pest', 1, 'E', 0, 150], ['pest', 1, 'W', 0.8, 150], ['hund', 2, 'E', 2.5, 190, 40], ['hangd', 1, 'E', 4.5, 10]], g2: [['husk', 2, 'W', 3.5, 200, 32]] }] },
    { name: 'SLUSSGATAN', beat: 'SLUSSEN LIGGER FRAMFÖR ER.', flood: 1, waves: [
      { why: 'built on the flood: what walks cannot strike from rising water, what hangs can reach the landings', tok: [1, 1], g: [['hangd', 1, 'E', 0, 70], ['hund', 2, 'W', 1.2, 180, 40]], g2: [['hangd', 1, 'W', 2.5, 120]] },
      { why: 'the same lesson, harder: two ropes over the landings, a bearer wading in below', tok: [1, 1], rest: 1.5, g: [['hangd', 1, 'E', 0, 110], ['hangd', 1, 'W', 1, 110], ['pest', 1, 'E', 0.5, 190], ['husk', 2, 'W', 3, 170, 34]], g2: [['hund', 2, 'E', 4, 200, 40]] }] },
    null],
  /* AKT III, frostfästet: the watch. Lansiärer (shield and spear), gravriddare (blocker), stengastar (flyer), and the headsman. */
  fortress: [
    { name: 'PORTVAKTEN', beat: 'PORTVAKTEN HAR FALLIT.', waves: [
      { why: 'NEW lansiär: one, then a second. Its shield turns light blows while it walks; strike after the thrust', tok: [1, 1], g: [['lancer', 1, 'E', 0, 150], ['lancer', 1, 'E', 3, 190]], g2: [['lancer', 1, 'W', 2, 180]] },
      { why: 'NEW gravriddare, alone: break the guard with a heavy blow or get behind him', tok: [1, 0], rest: 1.6, g: [['riddare', 1, 'E', 0, 150]], g2: [['riddare', 1, 'W', 2, 170]] },
      { why: 'combine: the knight walls you in from the front, spears come from behind, led by a stone-skinned captain', tok: [1, 1], rest: 1.6, el: ['skold', 1, 0], g: [['riddare', 1, 'E', 0, 110], ['lancer', 2, 'W', 1.2, 170, 36]], g2: [['husk', 2, 'E', 3, 200, 32]] }] },
    { name: 'BORGGÅRDEN', beat: 'VÅRDKASEN STÅR OTÄND.', waves: [
      { why: 'NEW stengast, two of them and nothing else: they stoop one at a time and must land after two stoops', tok: [0, 1], g: [['garg', 1, 'E', 0, 120], ['garg', 1, 'W', 1, 120]], g2: [['garg', 1, 'E', 2.5, 180]] },
      { why: 'combine air and ground: a gargoyle over a knight and two husks', tok: [1, 1], rest: 1.4, g: [['garg', 1, 'W', 0, 130], ['riddare', 1, 'E', 0.5, 140], ['husk', 2, 'E', 1.5, 190, 30]], g2: [['lancer', 1, 'W', 3, 190]] },
      { why: 'NEW bödel, the test of the act: read the spin while two spears wait their turn', tok: [1, 1], rest: 2.2, g: [['bodel', 1, 'E', 0, 150], ['lancer', 2, 'W', 2.5, 180, 36]], g2: [['riddare', 1, 'W', 4, 200]] }] },
    null],
  /* AKT IV, den röda katedralen: törneskuggor (ranged) and the butcher (heavy); knights and gargoyles return. Then the tower. */
  cathedral: [
    { name: 'LÅNGHUSET', beat: 'LÅNGHUSET ÄR TYST.', waves: [
      { why: 'NEW törneskugga, two of them alone: they shoot one at a time, every third cast is a fan of three', tok: [0, 1], g: [['wraith', 1, 'E', 0, 150], ['wraith', 1, 'E', 1.5, 200]], g2: [['wraith', 1, 'W', 2.5, 170]] },
      { why: 'combine: the congregation keeps you busy while one shade shoots from behind', tok: [1, 1], rest: 1.4, g: [['husk', 3, 'E', 0, 120, 30], ['wraith', 1, 'W', 1.5, 170]], g2: [['wraith', 1, 'E', 3, 200]] }] },
    { name: 'KORSMITTEN', beat: 'KORET LIGGER ÖPPET.', waves: [
      { why: 'NEW slaktaren, alone: learn the chop, the charge and the quake', tok: [1, 0], g: [['brute', 1, 'E', 0, 160]], g2: [['husk', 2, 'W', 2, 170, 32]] },
      { why: 'combine: a knight shields two shades', tok: [1, 1], rest: 2, g: [['riddare', 1, 'E', 0, 100], ['wraith', 2, 'E', 0.8, 180, 34]], g2: [['riddare', 1, 'W', 3, 150]] }] },
    { name: 'KORET', beat: 'TORNET VÄNTAR.', waves: [
      { why: 'air and floor together: two gargoyles over three husks', tok: [1, 1], g: [['garg', 1, 'E', 0, 130], ['garg', 1, 'W', 1, 130], ['husk', 3, 'E', 1.8, 150, 30]], g2: [['lancer', 1, 'W', 3.5, 190]] },
      { why: 'the test before the tower: the burning butcher and his flock, one shade over them', tok: [1, 1], rest: 2.2, el: ['eld', 0, 0], g: [['brute', 1, 'E', 0, 150], ['husk', 3, 'W', 1.5, 150, 30], ['wraith', 1, 'E', 3.5, 200]], g2: [['riddare', 1, 'W', 4.5, 200]] }] },
    null, null],
  /* AKT V, kryptan: no new kinds. The last guard, four waves in one hall: executioners and elites. */
  crypt: [
    { name: 'DEN SISTA VAKTEN', beat: 'GRAVVAKTEN ÄR ENSAM NU.', waves: [
      { why: 'a fast opening with kinds from the first acts', tok: [1, 1], g: [['hund', 2, 'E', 0, 150, 40], ['hund', 1, 'W', 1.2, 170], ['lancer', 1, 'E', 2, 200]], g2: [['lancer', 1, 'W', 3, 200]] },
      { why: 'the headsman with two shades behind you: read the spin and the bolts together', tok: [1, 1], rest: 1.6, g: [['bodel', 1, 'E', 0, 150], ['wraith', 2, 'W', 2, 170, 40]], g2: [['garg', 1, 'E', 3, 150]] },
      { why: 'walled in: knights on both sides (one stone-skinned), gargoyles above', tok: [1, 1], rest: 2, el: ['skold', 0, 0], g: [['riddare', 1, 'E', 0, 130], ['riddare', 1, 'W', 0.8, 130], ['garg', 2, 'E', 2.5, 100, 60]], g2: [['wraith', 1, 'W', 4, 200]] },
      { why: 'the last test of the game before the grave warden: the burning headsman, hounds at your back, a shade above', tok: [1, 1], rest: 2.4, el: ['eld', 0, 0], g: [['bodel', 1, 'E', 0, 140], ['hund', 2, 'W', 2, 170, 40], ['wraith', 1, 'E', 4, 200]], g2: [['riddare', 1, 'W', 5, 200]] }] },
    null] };
/* SIGNALS. Push a function into ENC_HOOK.clear to be called once when a planned arena is won:  f({ act, zone, x, y, heroes })
   (x is the middle of the arena, y the ground). Push into ENC_HOOK.elite to be called when an elite dies:  f(e, { act, zone, x, y, affix })
   and into ENC_HOOK.kill for every ordinary creature that dies:  f(e, { act, zone, x, y }).
   They are called on every machine that runs the kill or the clear itself (the host, and a guest that simulates it too), so
   anything that must happen once (a drop) should be decided by the host only. The same facts as plain data, for polling:
   MON.enc.cl = [act, zone, time] of the last arena won, MON.enc.el = [kind, x, y, time, affix] of the last elite that died. */
/* QA B1: one or two more bodies per wave, late and from the other side (kinds the player already knows). Appended to each wave's g. */
const ENC_ADD = {'moor':[[[['husk',1,'W',5,170]],[['husk',1,'E',3.5,200]],[['husk',1,'W',4,180]]],[[['husk',1,'E',3.5,210]],[['husk',2,'W',3.5,170,34]],[['husk',1,'W',4.5,210],['husk',1,'E',5,215]]]],'plague':[[[['husk',1,'W',3,205],['hund',1,'E',4,190]],[['husk',1,'W',3.5,170],['husk',1,'E',5,200]]],[[['hund',1,'E',3,190],['husk',1,'E',4.5,215]],[['husk',1,'W',5.5,200],['husk',1,'E',6,210]]],[[['husk',1,'E',3,180],['husk',1,'W',4,200]],[['hund',1,'E',5,205],['husk',1,'W',5.5,215]]]],'fortress':[[[['husk',1,'W',4,180],['husk',1,'W',6,205]],[['husk',1,'W',3.5,180],['lancer',1,'W',6,200]],[['husk',1,'E',3.5,190],['husk',1,'W',5,215]]],[[['husk',2,'E',3,170,34],['lancer',1,'W',5,200]],[['lancer',1,'W',3.5,200],['husk',1,'W',5,220]],[['husk',1,'E',4,200],['husk',1,'W',5.5,220]]]],'cathedral':[[[['husk',1,'W',3,170],['husk',1,'E',4.5,190]],[['lancer',1,'W',3.5,205],['husk',1,'W',5,220]]],[[['husk',1,'W',4,180],['husk',1,'W',6,205]],[['husk',1,'W',3,170],['husk',1,'E',4.5,215]]],[[['lancer',1,'W',4,200],['husk',1,'W',5.5,220]],[['lancer',1,'E',5,215],['husk',1,'W',5.5,200]]]],'crypt':[[[['husk',1,'W',3.5,200],['husk',1,'E',4.5,215]],[['hund',1,'E',4,190],['husk',1,'W',5,205]],[['lancer',1,'W',4.5,200],['husk',1,'E',5.5,200]],[['husk',1,'E',5.5,205],['lancer',1,'W',6.5,215]]]]};
for (const k in ENC_ADD) ENC_ADD[k].forEach((z, zi) => z.forEach((g, wi) => { const wv = ENC[k] && ENC[k][zi] && ENC[k][zi].waves[wi]; if (wv) wv.g = wv.g.concat(g.map(q => { q = q.slice(); q[3] = Math.round(q[3] * 5.5) / 10; return q; })); }));
const ENC_HOOK = { clear: [], elite: [], kill: [] };
function encEmit(k, a, b) { for (const f of ENC_HOOK[k]) { try { f(a, b); } catch (x) { monErr(x); } } }
function encPlan(a, zi) { try { const A = ACTS[a], P = A && ENC[A.key], z = A && A.zones[zi]; return P && z && !z.boss && !z.climb && P[zi] || null; } catch (_) { return null; } }
/* write the plan into the acts: the level only needs to know how many waves a zone has (and older code reads kind and count) */
function encApply() { if (typeof ACTS === 'undefined') return; ACTS.forEach((A, a) => A.zones.forEach((z, zi) => { const P = encPlan(a, zi); if (!P) return; const w = P.waves.map(wv => wv.g.map(q => [q[0], q[1]])); z.wA = w; z.w = w; })); }
/* begin wave waveI of the zone the arena has locked on: everything is placed by the plan, nothing by chance */
function encWave() {
  const z = T && T.zones[zoneI], P = encPlan(act, zoneI), wv = P && P.waves[waveI]; if (!wv || !lock) return false;
  const E = MON.enc, rest = waveI === 0 || E.ea ? 0.2 : max(0.2, (wv.rest != null ? wv.rest : 1.2) - 1.1), G = wv.g.concat(twoP && wv.g2 ? wv.g2 : []), lo = lock[0] + 16, hi = lock[1] - 16, made = []; let n = 0;
  E.on = 1; E.a = act; E.z = zoneI; E.w = waveI; E.t = 0; E.r0 = rest + 1.2; E.tok = wv.tok || [1, 1]; E.fl = P.flood ? 1 : 0; if (waveI === 0) E.cof = 0;
  const wide = clamp((lock[1] - lock[0]) / 472, 1, 1.6);
  G.forEach((q, gi) => { const kind = EDEF[q[0]] ? q[0] : typeof WFALL !== 'undefined' && WFALL[q[0]] || 'husk', cnt = q[1], at = (q[3] || 0) * (act >= 1 ? 0.6 : 1), d = round((q[4] == null ? 150 : q[4]) * (q[0] === 'hangd' ? 1 : wide)), gap = q[5] || 30;
    for (let i = 0; i < cnt; i++) { let sg = q[2] === 'W' ? -1 : 1, x = clamp(z.x + sg * (d + i * gap), lo, hi);
      for (let k = 0; k < 8 && heroes.some(h => h.st !== 'dead' && abs(h.x - x) < 84); k++) { x += sg * 28; if (x > hi || x < lo) { sg = -sg; x = clamp(H0.x + sg * (96 + k * 12), lo, hi); } }   // never rise beside a hero
      for (let k = 0; k < 6 && made.some(m => abs(m.x - x) < 18 && !!EDEF[m.type].fly === !!EDEF[kind].fly); k++) x = x + sg * 20 > hi || x + sg * 20 < lo ? x - sg * 20 * (k + 1) : x + sg * 20;                                         // nor on top of each other
      const p0 = parts.length, r0 = fxRings.length, e = spawn(kind, x); parts.length = min(parts.length, p0); fxRings.length = min(fxRings.length, r0);                                  // the burst comes with the tell, not now
      e.t = -(rest + 1.2 + at + i * 0.35); e.tl = 0; e.cd = e.cd0 = 0.5 + (n % 4) * 0.5; e.wv = 1; e.gi = gi; e.mi = i; if (e.ax != null) e.ax = e.x; made.push(e); n++; } });
  if (wv.el && AFX[wv.el[0]]) { const k = wv.el[0], e = made.find(m => m.gi === wv.el[1] && m.mi === wv.el[2]) || made[0];
    if (e) { e.elite = k; e.hp = e.max = e.max * 2.6; for (const m of made) if (m !== e && (m.type === 'husk' || m.type === 'hund')) m.pack = k; banner('', 'ELITFLOCK: ' + AFX[k].n); sfx.bell(); } }
  return made.length > 0;
}
/* once a frame: keep the running encounter in step with the engine */
function monEncTick(dt) { const E = MON.enc; if (!E.on) return;
  if (state !== 'play' || act !== E.a || !T) { E.on = 0; return; }
  if (!lock || zoneI !== E.z) { E.on = 0; if (zoneI > E.z) encClear(E.a, E.z); return; }
  E.t += dt;
  /* reinforcements do not keep an empty floor waiting: when the last one standing falls, the next group begins its tell at once */
  let live = 0, mx = -1e9; for (const e of ens) { if (e.dead) continue; if (e.st === 'spawn' && e.t < -1.2) mx = max(mx, e.t); else live++; }
  if (!live && mx > -1e9 && E.t > E.r0 + 0.4) { const sh = -1.2 - mx; for (const e of ens) if (!e.dead && e.st === 'spawn' && e.t < -1.2) e.t += sh; }
  /* QA B1: the next wave does not wait for an empty floor: it begins its tell when ONE of this wave is left (three, from the plague town on; four with two players) (the host decides; a guest is told) */
  if (!(typeof NET !== 'undefined' && NET && NET.role === 'guest') && !dlgQ.length && waveI === E.w && E.t > E.r0 + 1.5) { const P = encPlan(act, zoneI); let n = 0; for (const e of ens) if (!e.dead) n++;
    if (P && n >= 1 && n <= (E.a >= 1 ? (twoP ? 4 : 3) : 1) && waveI + 1 < P.waves.length) { waveI++; E.ea = 1; if (!encWave()) waveI--; E.ea = 0; } }
}
/* a zone is won: a breath, a little life back, one line. E.cl is left for whoever wants to hang a story beat on it */
function encClear(a, zi) { const P = encPlan(a, zi), E = MON.enc; E.cl = [a, zi, round(time * 10) / 10]; if (!P) return;
  for (const h of heroes) if (h.st !== 'dead') { h.hp = min(h.mhp || 100, h.hp + 12); star(h.x, h.y - 18, 26, 3); dmgNum(h.x, h.y - 46, '+12', '#9ad88a'); }
  { let bt = P.beat; if (bt && /OTÄND/.test(bt) && typeof WF !== 'undefined' && WF && WF.beacon && WF.beacon.st > 0) bt = 'VÅRDKASEN BRINNER.';   // the line about the cold beacon is only true while it is cold
    if (bt && !dlgQ.length) banner('', bt); }
  const z = ACTS[a] && ACTS[a].zones[zi]; encEmit('clear', { act: a, zone: zi, x: z ? z.x : (H0 ? H0.x : 0), y: GY, heroes: heroes.length }); }

/* ---------- hooks ---------- */
if (typeof spawn === 'function') { const s0 = spawn; spawn = function (type, x) { const e = s0.apply(this, arguments);
    try { const M = e && MON.def[e.type], R = e && MON.role[e.type]; if (e) monHp(e);
      if (R) { /* nothing an enemy decides is left to Math.random: its own seed comes from where and when it was made */
        e.rs = (((act | 0) + 1) * 7919 + ((zoneI | 0) + 1) * 613 + ((waveI | 0) + 1) * 97 + ens.length * 31 + round(x)) | 0; monR(e, 0, 1);
        e.ph = monR(e, 0, 6); e.cd = 0.6 + (ens.length % 3) * 0.45; e.cd0 = e.cd; e.sp = monR(e, 1.5, 3.5); e.rt = 1e9; e.an = 0; e.tk = ''; e.tc = 1; e.tg = 0; e.rk = 0; e.rd = R.hold; e.ps = 'spawn'; e.tl = 0; e.wo = 0; e.go = 0; e.fl1 = 0; }
      if (M) { e.mon = 1; e.y = M.fly ? e.y : GY; e.go = 0; e.turn = 0; e.gb = 0; e.blk = 0; e.blkN = 0; e.snap = 0; e.fT = 0; e.blkT = 0; if (M.init) M.init(e); if (e.type === 'hund') e.sp = monR(e, 0.8, 2.5); if (!isFinite(e.x)) e.x = H0 ? H0.x + 80 : 100; } } catch (x) { monErr(x); } return e; }; }
if (typeof spawnWave === 'function') { const w0 = spawnWave; spawnWave = function () { let did = false; try { did = encWave(); } catch (x) { monErr(x); did = ens.some(e => !e.dead); } if (did) return; return w0.apply(this, arguments); }; }
if (typeof update === 'function') { const u0 = update; update = function (dt) { const r = u0.apply(this, arguments); try { monUpdate(dt); } catch (x) { monErr(x); } return r; }; }
if (typeof damage === 'function') { const d0 = damage; damage = function (e, d, dir, heavy) {
    /* the lancer's shield: up while it walks (state 'mv'), open while it winds up, strikes and recovers. The stock rule also parried during recovery, which closed the one opening the thrust leaves */
    try { if (e && e.type === 'lancer' && !e.dead && !(e.inv > 0)) {
        if (!heavy && e.face === -dir && e.st === 'mv') { const hx = e.x - dir * 3, hy = e.y - e.h * 0.55, h = H0; critF = false; hitM = null; sparks(hx, hy, 12); impact(hx, hy, 12, 3); sfx.clang(); e.vx = dir * 60; hs = max(hs, 0.05); if (h) h.vx = -dir * 80; shake = max(shake, 2); kickX -= dir * 2; dmgNum(hx, hy - 12, 'PARERAD', '#b8b6d0'); return; }
        if (e.st === 'rec') { e.st = 'rec_'; try { return d0.apply(this, arguments); } finally { if (e.st === 'rec_') e.st = 'rec'; } } } } catch (x) { monErr(x); }
    let M = null; try { M = e && !e.dead && !(e.inv > 0) && MON.def[e.type]; } catch (_) { } if (!M) return d0.apply(this, arguments);
    const args = Array.prototype.slice.call(arguments), hp0 = e.hp;
    try { if (M.pre) { const r = M.pre(e, d, dir, heavy); if (r === false) return; if (typeof r === 'number' && isFinite(r)) args[1] = r; } } catch (x) { monErr(x); }
    const r = d0.apply(this, args); try { if (M.post) M.post(e, hp0, dir, heavy); } catch (x) { monErr(x); } return r; }; }
/* the STORMJAGARE's blink behind the hero was a coin toss on every hit: now it is every third hit it survives */
if (typeof damage === 'function') { const d1 = damage; damage = function (e, d, dir, heavy) { const sn = e && e.elite === 'snabb' && !e.dead, hp0 = sn ? e.hp : 0, r = d1.apply(this, arguments);
    if (sn) { if (e.hp < hp0 && e.hp > 0) { e.bn = (e.bn | 0) + 1; e.blink = e.bn % 3 === 0 ? 1 : 0; } else if (e.hp >= hp0) e.blink = 0; } return r; }; }
/* a coffin smashed inside a locked arena let a husk out three times in ten, by dice. Now it is a rule the player can learn:
   the first coffin broken in each planned zone holds one, and it rises with the same tell as everything else */
if (typeof breakProp === 'function') { const b0 = breakProp; breakProp = function (p, dir) { const n0 = ens.length, r = b0.apply(this, arguments);
    try { if (ens.length > n0) ens.length = n0; const E = MON.enc; if (p && p.type === 'coffin' && lock && E.on && !E.cof) { E.cof = 1; const p0 = parts.length, e = spawn('husk', p.x); parts.length = min(parts.length, p0); e.t = -1.25; e.cd = e.cd0 = 0.8; } } catch (x) { monErr(x); } return r; }; }
/* DESIGNED DEATHS. A blade kill is a cut (js/game.js). A kill that is not a blade (the paladin's hammer; e.blunt when game.js
   sets it) gets no cut halves: the body collapses in on itself (flesh), crumbles block by block (stone, bone and plate) or
   tears upwards into nothing (the shade). The record in MON.fx is plain data; the picture of the body is kept beside it,
   keyed by the record, and is simply made again from the record on a machine that does not have it. */
/* OWN PIECES (install 23). js/game.js cuts a body along the blow and then adds stock pieces that belong to no creature in
   particular (a skull, dark bars, grey plates, a second scythe or spear although the cut halves still hold theirs, purple
   squares and a white mask for the shade). Here those stock pieces are taken out again and what flies is made from the
   creature's own picture: the butcher is hewn into four (six on a heavy blow), the lancer, the knight and the headsman lose
   a third piece from the upper half, and the shade tears into its hood and three strips of its own shroud. Blood scraps,
   ribs and stone crumbs stay. No dice are thrown here, so the game's own random numbers run as before. */
const MON_GEN = { head: 1, limb: 1, plate: 1, scy: 1, spear: 1, rag: 1, mask: 1 }, MON_3RD = { lancer: 1, riddare: 1, bodel: 1 };
function monChop(q, n, fn, edge) { const W = q.cv.width, H = q.cv.height, d = q.cv.getContext('2d').getImageData(0, 0, W, H).data, id = new Int8Array(W * H).fill(-1), st = [], out = [], E = edge && typeof hex === 'function' ? hex(edge) : null;
  for (let i = 0; i < n; i++) st.push([0, 0, 0, W, -1]);
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) { if (d[p * 4 + 3] < 128) continue; const k = clamp(fn(x, y) | 0, 0, n - 1), s = st[k]; id[p] = k; s[0] += x; s[1] += y; s[2]++; if (x < s[3]) s[3] = x; if (x > s[4]) s[4] = x; }
  for (let k = 0; k < n; k++) { const s = st[k]; if (s[2] < 12) continue; const c = mk(W, H), cx = c.getContext('2d'), im = cx.createImageData(W, H), o = im.data;
    for (let p = 0; p < W * H; p++) { if (id[p] !== k) continue; const x = p % W, cutF = E && ((x + 1 < W && id[p + 1] > k) || (p + W < W * H && id[p + W] > k) || (x > 0 && id[p - 1] > k) || (p >= W && id[p - W] > k)), i = p * 4; o[i] = cutF ? E[0] : d[i]; o[i + 1] = cutF ? E[1] : d[i + 1]; o[i + 2] = cutF ? E[2] : d[i + 2]; o[i + 3] = 255; }
    cx.putImageData(im, 0, 0); const px = round(s[0] / s[2]), py = round(s[1] / s[2]), lw = max(3, min(9, (s[4] - s[3]) >> 1));
    out.push(Object.assign({}, q, { cv: c, px, py, x: q.x + (px - q.px) * (q.flip < 0 ? -1 : 1), y: q.y + (py - q.py), hh: lw, lw, pk: k })); }
  return out; }
function monOwn(e, dir, heavy, n0) { if (typeof gibs === 'undefined' || typeof mk !== 'function' || typeof enmCut !== 'function' || !e || !ENM_CUT[e.type]) return;
  const C = enmCut(e), cut = [], hs = i => ((i * 7919 + round((e.ph || 0) * 977)) % 17) / 17, zig = v => abs(((v + 12) % 6) - 3) - 1;
  for (let i = gibs.length - 1; i >= n0; i--) { const q = gibs[i]; if (!q) continue; if (q.cv) { if (!q.flat) cut.unshift(q); } else if (MON_GEN[q.kind]) gibs.splice(i, 1); }
  if (C.kind === 'ecto') { const b = enmCutBody(e); if (!b) return; const W = b.cv.width, H = b.cv.height, d = b.cv.getContext('2d').getImageData(0, 0, W, H).data; let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0, p = 3; y < H; y++) for (let x = 0; x < W; x++, p += 4) if (d[p] >= 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 < 0) return;
    const hy = y0 + round((y1 - y0) * 0.4), sw = max(4, Math.ceil((x1 - x0 + 1) / 3)), bh = C.h || 40;
    const base = { cv: b.cv, px: b.ox, py: b.oy - round(bh * 0.5), flip: 1, x: e.x, y: e.y - bh * 0.5, vx: 0, vy: 0, rot: 0, vr: 0, life: 5, bl: 0, ecto: 1, bc: C.blood, hh: 3, lw: 3, gr: 0.22, sk: e.type };
    for (const q of monChop(base, 4, (x, y) => y < hy + zig(x) ? 0 : 1 + clamp(floor((x - x0 + zig(y)) / sw), 0, 2), C.flesh[2])) { const k = q.pk;
      q.vx = k === 0 ? dir * 40 : dir * (30 + 30 * hs(k)) + (k - 2) * 80; q.vy = k === 0 ? -150 : -(20 + 70 * hs(k + 5)); q.vr = k === 0 ? 0 : (hs(k + 9) - 0.5) * 1.6; q.life = k === 0 ? 4 : 2.6 + 0.6 * hs(k + 2); if (k === 0) q.gr = 0.5; gibs.push(q); } return; }
  if (cut.length < 2 || !(e.type === 'brute' || MON_3RD[e.type])) return;                         // thrown or crushed whole, or a kind whose two halves are the whole story
  let top = cut[0]; for (const q of cut) if (q.py < top.py) top = q;
  for (const q of e.type === 'brute' ? cut : [top]) { const P = monChop(q, 2, (x, y) => x + zig(y) * 2 > q.px ? 1 : 0, C.flesh[1]); if (P.length < 2) continue; const i = gibs.indexOf(q); if (i < 0) continue;
    P.forEach((p, j) => { const s = p.pk ? 1 : -1; p.vx = q.vx + s * (40 + 30 * hs(j + cut.indexOf(q) * 3)); p.vy = q.vy - 40 - 70 * hs(j + 7 + cut.indexOf(q)); p.vr = (q.vr || 2) * (j ? -0.8 : 1); if (j) p.gey = 0; }); gibs.splice(i, 1, P[0], P[1]); } }
const MON_DIE = typeof WeakMap === 'function' ? new WeakMap() : null;
function monDie(e, dir) { const C = enmCut(e), f = { k: 'die', t: 0, life: C.kind === 'ecto' ? 1.0 : 2.4, x: round(e.x), y: round(e.y), vy: 0, face: e.face < 0 ? -1 : 1, type: e.type, ph: e.ph || 0, dir: dir || 1, kd: C.kind, h: e.h || 30, st: 'dead', atk: '' };
  MON.fx.push(f); try { const b = enmCutBody(e); if (b && MON_DIE) MON_DIE.set(f, b); } catch (x) { monErr(x); } }
MON.fxDef.die = {
  upd(f, dt) { if (f.y < GY) { f.vy += 700 * dt; f.y = min(GY, f.y + f.vy * dt); if (f.y >= GY && !f.ld) { f.ld = 1; if (typeof dust === 'function') dust(f.x, 4); } } },
  draw(f) { let b = MON_DIE && MON_DIE.get(f); if (!b) { b = enmCutBody({ type: f.type, x: f.x, y: f.y, face: f.face, ph: f.ph, st: 'hurt', t: 0.1, vx: 0, vy: 0, atk: '', hp: 0, max: 1, flash: 0, h: f.h, cd: 0, wd: 0, ang: 0, av: 0, ax: f.x, len: f.y }); if (!b) return; if (MON_DIE) MON_DIE.set(f, b); }
    const X = round(f.x) - b.ox, Y = round(f.y), u = f.t, H = f.h + 10, top = b.oy - H, Wd = b.cv.width, hs = i => ((i * 7919 + round(f.ph * 97)) % 13) / 13;
    g.save(); g.beginPath(); g.rect(X, Y - 160, Wd, 161); g.clip(); const sink = f.kd === 'ecto' ? 0 : round(max(0, u - (f.life + u - 0.5)) * 0) + round(max(0, 0.5 - f.life) * 30);
    if (f.kd === 'flesh') { const N = 5, bh = Math.ceil(H / N);                                   // knees first: each slice of the body settles on the one below
      for (let i = 0; i < N; i++) { const k = ease(clamp((u - 0.06 * (N - 1 - i)) / 0.4, 0, 1)), dy = round(k * (N - 1 - i) * bh * 0.6), dx = round(sin(i * 2.1 + f.ph) * 3 * k) + round(f.dir * k * (N - 1 - i) * 1.5);
        g.drawImage(b.cv, 0, top + i * bh, Wd, bh, X + dx, Y - H + i * bh + dy + sink, Wd, bh); } g.drawImage(b.cv, 0, b.oy, Wd, 6, X, Y + sink, Wd, 6); }
    else if (f.kd === 'ecto') { for (let r = 0; r < H; r += 2) { if (BAYER[(r >> 1) & 15] / 16 < u * 1.1) continue; g.drawImage(b.cv, 0, top + r, Wd, 2, X + round(sin(r * 1.7 + u * 9) * u * 7), Y - H + r - round(u * 12 * (1 + (r >> 1) % 3)), Wd, 2); } }
    else { const S = 6, cols = Math.ceil(64 / S), rows = Math.ceil(H / S);                        // stone and bone: block by block from the top, each to its own place in the heap
      for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) { const i = r * cols + c, tt = u - r * 0.035 - hs(i) * 0.12, sx = b.ox - 32 + c * S, sy = top + r * S, rest = (rows - 1 - r) * S - round(hs(i + 3) * 5) - (rows - 1 - r > 2 ? round((rows - 1 - r) * 1.2) : 0);
        const fall = tt > 0 ? min(max(0, (rows - 1 - r) * S - min(8, (rows - 1 - r) * 2) - round(hs(i + 3) * 3)), round(350 * tt * tt)) : 0, dx = tt > 0 ? round(f.dir * hs(i + 1) * 14 * min(tt, 0.4) + (hs(i + 2) - 0.5) * 16 * min(tt, 0.4)) : 0;
        g.drawImage(b.cv, sx, sy, S, S, X + sx + dx, Y - H + r * S + fall + sink + (b.oy - top - H), S, S); } }
    g.restore(); } };
if (typeof kill === 'function') { const k0 = kill; kill = function (e, dir, heavy) { const was = e && !e.dead, n0 = typeof gibs !== 'undefined' ? gibs.length : 0, soft = was && MON.role[e.type] && e.type !== 'boss' && typeof enmCutBody === 'function' && (e.blunt !== undefined ? !!e.blunt : !!(H0 && H0.id === 1));
    if (was && e.type === 'hund' && e.cutA == null) e.cutA = PI / 2 + (dir > 0 ? -0.3 : 0.3);   // the hound is cut across its length, front from hind, not into a top and a bottom
    const r = k0.apply(this, arguments); if (was) try { monOwn(e, dir, heavy, n0); } catch (x) { monErr(x); } try { const M = e && MON.def[e.type]; if (M && M.gibs) M.gibs(e, dir, heavy);
      if (soft && e.dead) { for (let i = gibs.length - 1; i >= n0; i--) if (gibs[i] && gibs[i].cv) gibs.splice(i, 1); monDie(e, dir); }
      if (was && e.dead && MON.role[e.type]) { const info = { act, zone: zoneI, x: round(e.x), y: round(e.y), affix: e.elite || '' }; if (e.elite) { MON.enc.el = [e.type, info.x, info.y, round(time * 10) / 10, e.elite]; encEmit('elite', e, info); } else encEmit('kill', e, info); } } catch (x) { monErr(x); } return r; }; }
if (typeof drawEnemy === 'function') { const d0 = drawEnemy; drawEnemy = function (e, raw) { if (e && MON.def[e.type]) { try { monDraw(e, raw); } catch (x) { monErr(x); } return; } return d0.apply(this, arguments); }; }
/* render() looks every living enemy up in a fixed table of eye glows; while it runs, ours wear the one state it skips */
if (typeof render === 'function') { const r0 = render; render = function () { let m = null;
    try { for (const e of ens) if (MON.def[e.type] && !e.dead) { (m || (m = [])).push(e); e._st = e.st; e.st = 'spawn'; } } catch (x) { monErr(x); }
    MON.rend = !!m; try { return r0.apply(this, arguments); } finally { MON.rend = false; if (m) for (const e of m) { e.st = e._st; e._st = null; } } }; }
if (typeof drawFrontFx === 'function') { const f0 = drawFrontFx; drawFrontFx = function (cx) { try { monFront(cx); } catch (x) { monErr(x); } return f0.apply(this, arguments); }; }
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) { try { MON.fx = []; MON.enc.on = 0; MON.enc.a = -1; MON.dir.last = -9; MON.dir.hit = [-9, -9]; encApply(); } catch (x) { monErr(x); } return a0.apply(this, arguments); }; }
try { encApply(); } catch (x) { monErr(x); }

(function () { const up = c => { if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) return c; const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); if (max(v[0], v[1], v[2]) < 0x1c) return c;
    return '#' + v.map(x => min(255, round(x * 1.14 + 14)).toString(16).padStart(2, '0')).join(''); };
  try { for (const k in MON.pal) if (k !== 'ol') MON.pal[k] = up(MON.pal[k]); if (typeof ENM !== 'undefined') for (const k in ENM) if (k !== 'ol') ENM[k] = up(ENM[k]); } catch (x) { monErr(x); } })();

/* POISE (lead's decision after QA B1). From the plague town on, the heavy kinds and every elite cannot be stopped by a LIGHT
   hit once 60 per cent of a wind-up has run: the blow still hurts them, but the attack goes on. Heavy blows, chain finishers,
   skills, ultimates and anything that staggers still interrupt. It is shown: while a wind-up cannot be stopped the creature's
   lit edge turns hard and hot (MON.poiseRim, used by the shared finish), and the hit that fails leaves a dull grey chip
   (MON.fx 'poise', plain data) instead of a stagger. e.pz is the time of the last such hit (a plain number). */
MON.poise = { brute: 1, riddare: 1, bodel: 1, pest: 1, garg: 1 }; MON.poiseAt = 0.6; MON.poiseRim = '#ffd890';
function monPoise(e) { try { if (!e || e.dead || (MON.rend && e._st ? e._st : e.st) !== 'wind' || act < 1 || !(MON.poise[e.type] || e.elite) || e.type === 'boss') return false;
    const M = MON.def[e.type], a = e.atk || ''; let k;
    if (M) { const A = M.atk[a]; if (!A) return false; k = e.t / (A.wind / monWF(e)); }
    else { const D = EDEF[e.type], wo = e.wo || 0, wd = D.wind / monFast(e); k = (e.t + wo) / (wd + wo); }
    return k >= MON.poiseAt; } catch (_) { return false; } }
MON.fxDef.poise = { draw(f) { const x = round(f.x), y = round(f.y), d = f.d, u = f.t / 0.22, s = floor(f.t * 30);
    if (s < 2) { R(x - 4, y - 2, 8, 4, '#07050a'); R(x - 3, y - 1, 6, 2, '#8a8474'); R(x - 3, y - 1, 6, 1, '#a89e88'); }                       // a flat dull slab where the blow stopped
    for (let i = 0; i < 3; i++) { const cx = x - d * round(u * (9 + i * 5)), cy = y + round((i - 1) * 5 * u + u * u * 9); R(cx - 1, cy - 1, 3, 3, '#07050a'); R(cx, cy, 1, 1, i & 1 ? '#8a8474' : '#5a5048'); } } };
if (typeof damage === 'function') { const dp = damage; damage = function (e, d, dir, heavy) {
    let sv = null; try { const hm = typeof hitM !== 'undefined' ? hitM : null;
      if (e && !e.dead && !(e.inv > 0) && !heavy && !(hm && (hm.stag || hm.fin || hm.kb >= 150)) && monPoise(e)) sv = { st: e.st, t: e.t, atk: e.atk, did: e.did, vx: e.vx, vy: e.vy, tk: e.tk, tc: e.tc, tg: e.tg, wo: e.wo, go: e.go, hp: e.hp, pz: e.pz || 0 }; if (sv) e.pz = round(time * 100) / 100; } catch (x) { monErr(x); }   // set BEFORE the inner damage(): js/game.js reads it to shorten its hit stop and draw only its smallest mark
    const r = dp.apply(this, arguments);
    try { if (sv && !e.dead && e.hp > 0 && e.hp < sv.hp && e.st === 'hurt') { e.st = sv.st; e.t = sv.t; e.atk = sv.atk; e.did = sv.did; e.vx = sv.vx; e.vy = sv.vy; e.tk = sv.tk; e.tc = sv.tc; e.tg = sv.tg; e.wo = sv.wo; e.go = sv.go; e.pz = round(time * 100) / 100;
        MON.fx.push({ k: 'poise', t: 0, life: 0.22, x: round(e.x - dir * (e.w || 10)), y: round(e.y - (e.h || 30) * 0.55), d: dir || 1 }); tone(150, 90, 0.07, 0.07, 'square'); } } catch (x) { monErr(x); }
    try { if (sv && !(e.st === sv.st && !e.dead && e.hp < sv.hp)) e.pz = sv.pz; } catch (x) { monErr(x); }
    return r; }; }
