/* Askfall: new monster types. This file extends the game from the outside: it registers the types in the
   stat tables and wraps spawn / update / damage / kill / drawEnemy / render, so the five original kinds are untouched.
   Every sprite is drawn in local space like js/enemies.js: feet at (0,0), facing +x, light from the upper front. */

/* ---------- switch: mix the new monsters into the later waves of acts that were authored without them ---------- */
var MON_MIX = true;

/* ---------- bestiary: read by the level builder. places: moor, cathedral, crypt, plague, fortress ---------- */
const MONSTERS = [
  { key: 'hund', name: 'LIKHUND', tier: 1, places: ['moor', 'plague', 'crypt'], pack: [2, 3], like: 'husk',
    desc: 'Flådd gravhund i bruten kedja. Jagar i flock, kretsar, hoppar över dig och biter bakifrån.' },
  { key: 'riddare', name: 'GRAVRIDDARE', tier: 2, places: ['cathedral', 'crypt', 'fortress'], pack: [1, 2], like: 'lancer',
    desc: 'Död riddare bakom ett kistlock. Lätta hugg framifrån studsar; bryt garden med ett tungt slag eller ta honom i ryggen.' }];

/* real numbers of each kind. EDEF gets an inert copy (no speed, no range, endless phases) so the stock AI never moves them. */
const MON = { fx: [], errs: {}, rend: false, atkN: 0,
  def: {
    hund: { hp: 4, spd: 84, w: 13, h: 17, range: 30, dmg: 9, reach: 19, xp: 12, eye: [15, -15],
      atk: { bett: { wind: 0.34, st: 0.2, rec: 0.5 }, bak: { wind: 0.3, st: 0.2, rec: 0.55 }, hopp: { wind: 0.42, st: 9, rec: 0.4 }, sprang: { wind: 0.44, st: 9, rec: 0.6 } } },
    riddare: { hp: 14, spd: 21, w: 13, h: 44, range: 44, dmg: 18, dmg2: 8, reach: 46, xp: 30, turn: 0.5, eye: [3, -40],
      atk: { hugg: { wind: 0.7, st: 0.2, rec: 1.0 }, stot: { wind: 0.36, st: 0.18, rec: 0.55 } } } },
  pal: { ol: '#07050a', h0: '#1d1719', h1: '#3a2d2e', h2: '#5a4644', h3: '#7a6258', b0: '#474236', b1: '#746d5a', b2: '#a0987f', tt: '#d8d0b8', g0: '#3a0810', g1: '#74101a', g2: '#b3202a',
    s0: '#191822', s1: '#2f2d3b', s2: '#4d4b60', s3: '#7d7b94', p0: '#14141c', p1: '#2a2b38', p2: '#454759', p3: '#6f728a', p4: '#a9acc4', r1: '#5a3020', r2: '#8a4a2a', au: '#8a6a2c',
    c0: '#15101a', c1: '#261c2a', c2: '#3a2a3c', l0: '#5a534e', l1: '#8a8074', l2: '#b4aa98', w0: '#1a1210', w1: '#2e2018', w2: '#4a3424', w3: '#6a4c30', x0: '#a89c80', x1: '#d8d0b8', k0: '#0a0a10' } };
function monErr(x) { const k = String(x && x.stack || x).slice(0, 300); if (!MON.errs[k]) { MON.errs[k] = 1; try { console.error('[monsters]', x); } catch (_) { } } else MON.errs[k]++; }

/* ---------- registration ---------- */
try {
  for (const k in MON.def) { const M = MON.def[k]; M.key = k;
    EDEF[k] = { hp: M.hp, spd: 0, w: M.w, h: M.h, range: -1e9, wind: 1e9, st: 1e9, rec: 1e9, dmg: M.dmg, reach: 0, mon: 1 }; if (M.fly) EDEF[k].fly = 1;
    if (typeof XPV !== 'undefined') XPV[k] = M.xp; }
  if (typeof ENM_EL !== 'undefined') { ENM_EL.hund = [14, -27]; ENM_EL.riddare = [1, -57]; }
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

/* ---------- shared sprite frame: shadow, spawn, elite fire, hit flash, crown, tell glint, eye glows ---------- */
function monDraw(e, raw) {
  const M = MON.def[e.type], st = MON.rend && e._st ? e._st : e.st, t = e.t, a = e.atk || '', A = M.atk[a], fast = monFast(e);
  const wd = (A ? A.wind : 0.5) / fast, sd = A ? min(A.st, 0.6) : 0.2, rd = (A ? A.rec : 0.5) / fast;
  const vl = clamp(e.vx * e.face / 40, -3, 3), mov = st === 'mv' && abs(e.vx) > 4, ph = (time * (M.rate || 8) + e.ph) * (vl < 0 ? -1 : 1), wl = st === 'wind' ? clamp(t / wd, 0, 1) : 0;
  const q = { st, t, a, raw, mov, ph, vl, wl, s: mov ? sin(ph) : 0, c: mov ? cos(ph) : 1, wu: ease(wl), su: st === 'strike' ? clamp(t / sd, 0, 1) : 0, hu: raw ? 1 : st === 'hurt' ? 1 - min(1, t / 0.32) : 0, rec: st === 'rec', ru: st === 'rec' ? clamp(t / rd, 0, 1) : 0,
    sp: st === 'spawn' ? 1 - clamp(t / 0.7, 0, 1) : 0, br: sin(time * 2.2 + e.ph), tw: sin(time * 1.7 + e.ph * 5) > 0.9 ? sin(time * 46) : 0, GL: [], TG: null };
  let X = 0, saved = false;
  try {
    if (!raw) {
      X = round(e.x - camX); if (X < -90 || X > W + 90) return; if (st === 'spawn' && t < 0) return;
      const u = 1 - q.sp;
      if (!M.fly) { const sw = round(M.w * (1 - min(0.5, max(0, GY - e.y) / 110))) + (e.elite ? 3 : 0); R(X - sw, GY, sw * 2, 2, 'rgba(0,0,0,0.5)'); }
      g.save(); saved = true; g.translate(X, round(e.y)); g.scale(e.face, 1);
      if (st === 'spawn') { // claws up out of a heaving mound of grave dirt, like everything else that rises here
        for (let i = 0; i < 7; i++) { const mh = round((1 - u) * (3 + 4 * abs(sin(i * 2.1 + e.ph))) + sin(time * 30 + i) * (1 - u)); if (mh > 0) R(-M.w + i * (M.w * 2 / 7), -mh, round(M.w * 2 / 7) + 1, mh, i & 1 ? '#0c0a10' : '#16121a'); }
        for (let i = 0; i < 4; i++) { const k = (time * 2.6 + i * 0.27 + e.ph) % 1; if (k < u + 0.2) R((i - 1.5) * M.w * 0.5 + (i - 1.5) * k * 10, -round(sin(k * PI) * (10 + i * 3)) * (1 - u) - 1, 2, 2, i & 1 ? '#16121a' : '#241c22'); }
        g.beginPath(); g.rect(-80, -140, 160, 140); g.clip(); g.translate(round(sin(time * 38) * (1 - u) * 1.5), round(M.h * (1 - ease(u))));
      }
      if ((e.elite || e.pack) && typeof AFX !== 'undefined' && AFX[e.elite || e.pack]) { const al0 = g.globalAlpha; glow(0, -M.h / 2, max(22, M.h) * (e.elite ? 1 : 0.8), AFX[e.elite || e.pack].c, (e.elite ? 0.42 : 0.2) + 0.12 * sin(time * 8)); g.globalAlpha = al0; if (typeof enmEliteBack === 'function') enmEliteBack(e, M); }
    }
    WH = e.flash > 0;
    M.draw(e, q);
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
function monHund(e, q) {
  const P = MON.pal, { ol, h0, h1, h2, h3, b0, b1, b2, tt, g1, g2, s1, s2, s3 } = P, { st, a, wl, wu, su, hu, ru, raw, vl, ph } = q;
  const run = st === 'mv' && abs(e.vx) > 46, walk = st === 'mv' && !run && abs(e.vx) > 5, wind = st === 'wind', strike = st === 'strike';
  const jump = a === 'hopp' || a === 'sprang', air = strike && jump, k = air ? clamp(e.vy / 220, -1, 1) * 0.5 + 0.5 : 0, s = sin(ph), c = cos(ph);
  let hipX = -9, hipY = -12, shX = 6, shY = -13 + round(q.br * 0.6), hdX = 14, hdY = -15 + round(sin(time * 1.5 + e.ph) * 0.8), jaw = q.tw > 0 ? 1 : 0, arch = 0, ta = -2.2, hack = 0, earB = 0, eye = '#ff3a2a';
  let FN = [shX + 2, 0], FF = [shX - 1, 0], HN = [hipX - 1, 0], HF = [hipX + 2, 0];
  if (st === 'spawn') { const u = q.sp; shY = -13 + round(3 * u); hdY = -17 - round(2 * u); jaw = 1 + round(u * 3); FN = [shX + 4, -3 * u]; ta = -1.7; hack = 1; }
  else if (wind && jump) { const kk = ease(min(1, wl * 2.5)); hipY = -12 + round(4 * kk); shY = -13 - round(2 * kk); hdX = 13; hdY = -17 - round(3 * kk); jaw = 1; ta = 2.7; HN = [hipX + 1, 0]; HF = [hipX + 4, 0]; FN = [shX + 1, 0]; FF = [shX - 2, 0]; eye = wu > 0.6 ? '#ffd0a0' : eye; }
  else if (wind) { const kk = ease(min(1, wl * 2.5)); shY = -13 + round(4 * kk); hipY = -12 - round(kk); hdX = 14 - round(3 * kk) + round(sin(time * 50) * 0.6 * wu); hdY = -12 + round(2 * kk); jaw = 1 + round(wu * 3); hack = 1 + round(wu * 2); ta = -1.6; FN = [shX + 4, 0]; FF = [shX + 1, 0]; HN = [hipX - 2, 0]; HF = [hipX + 1, 0]; eye = wu > 0.6 ? '#ffd0a0' : eye; }
  else if (air) { shY = -13 + round((k - 0.5) * 9); hipY = -12 - round((k - 0.5) * 5); FN = [shX + 5 + 2 * k, shY + 7 + 5 * k]; FF = [shX + 3 + 2 * k, shY + 8 + 4 * k]; HN = [hipX - 7 + 5 * k, hipY + 7 + 2 * k]; HF = [hipX - 5 + 5 * k, hipY + 8 + k]; hdX = 15; hdY = shY - 2 + round(k * 3); jaw = a === 'sprang' ? 4 : 2; ta = -3.0 + (k - 0.5) * 0.8; earB = 1; }
  else if (strike) { hipX = -11; shX = 8; shY = -11; hipY = -11; hdX = 17; hdY = -12; jaw = su < 0.55 ? 5 : 0; FN = [shX + 7, -2]; FF = [shX + 5, -1]; HN = [hipX - 6, 0]; HF = [hipX - 4, -1]; ta = -3.0; earB = 1; hack = 2; eye = '#ffd0a0'; }
  else if (q.rec) { hdY = -11 + round(sin(time * 14) * 0.8); hdX = 14; jaw = 2; shY = -12; ta = -2.0 + sin(time * 9) * 0.2; FN = [shX + 3, 0]; }
  else if (hu > 0) { arch = 3 * hu; hdX = 13 - round(2 * hu); hdY = -16 - round(3 * hu); jaw = 3; FN = [shX + 4, -2 * hu]; HN = [hipX - 4, 0]; ta = 2.4; hipY = -12 + round(hu); earB = 1; }
  else if (run) { const g2p = ph - 2.2; shY = -13 + round(s * 1.5); hipY = -12 + round(sin(g2p) * 1.5); hdX = 15; hdY = -14 + round(s); earB = 1; ta = e.flee > 0 ? 1.9 : -2.9; jaw = e.flee > 0 ? 0 : 1;
    FN = [shX + 3 + s * 7, -max(0, c) * 4]; FF = [shX + 1 + sin(ph - 0.5) * 7, -max(0, cos(ph - 0.5)) * 4]; HN = [hipX - 1 + sin(g2p) * 7, -max(0, cos(g2p)) * 4]; HF = [hipX + 1 + sin(g2p - 0.5) * 7, -max(0, cos(g2p - 0.5)) * 4]; }
  else if (walk) { hdY = -13 + round(s * 0.6); hipY = -12 + round(abs(s) * 0.8); ta = -2.4;
    FN = [shX + 2 + s * 4, -max(0, c) * 2]; FF = [shX - 1 - s * 4, -max(0, -c) * 2]; HN = [hipX - 1 - s * 4, -max(0, -c) * 2]; HF = [hipX + 2 + s * 4, -max(0, c) * 2]; }
  const leg = (ax, ay, F, l1, l2, col, hi) => { const [jx, jy, fx, fy] = monIK(ax, ay, F[0], F[1], l1, l2, 1); monSeg(ax, ay, jx, jy, 2, col); monSeg(jx, jy, fx, fy - 1, 2, col, hi); R(fx - 1, fy - 2, 4, 3, ol); R(fx, fy - 1, 2, 1, col); R(fx + 2, fy - 1, 1, 1, b1); };
  if ((strike || air) && !WH && !raw) for (let i = 0; i < 3; i++) R(hipX - 14 - i * 3, hipY - 1 + i * 3, 11 - i * 2, 1, i & 1 ? 'rgba(255,90,70,0.28)' : 'rgba(215,205,180,0.25)');
  // far legs, then the tail: a string of bare vertebrae that lashes on its own
  leg(shX - 1, shY + 5, FF, 6.5, 6.8, h0); leg(hipX + 1, hipY + 3, HF, 7, 8, h0);
  { let px = hipX - 3, py = hipY + 1; const tx = [], ty = []; for (let i = 0; i < 6; i++) { const an = ta + i * 0.16 * (ta > 0 ? -1 : 1) + sin(time * 7 + e.ph - i * 0.7) * 0.22; px += cos(an) * 2; py += sin(an) * 2; tx.push(round(px)); ty.push(min(-1, round(py))); }
    for (let i = 0; i < 6; i++) R(tx[i] - 1, ty[i] - 1, 3, 3, ol); for (let i = 0; i < 6; i++) R(tx[i], ty[i], 1, 1, i & 1 ? b0 : b1); }
  // body: deep chest, tucked waist, mangy hide over a ridge of spine knobs, ribs showing through the flank
  for (let x = hipX - 3; x <= shX + 3; x++) {
    const u = clamp((x - hipX) / (shX - hipX), 0, 1); let top = round(hipY + (shY - hipY) * u - arch * sin(u * PI)), d = round(5 + 3 * u * u - (u > 0.15 && u < 0.5 ? 1 : 0));
    if (x < hipX) { d = 5 - (hipX - x); top += hipX - x - 1; } else if (x > shX) { d = 8 - (x - shX) * 2; top += x - shX > 1 ? 1 : 0; }
    R(x, top - 1, 1, d + 2, ol); R(x, top, 1, d, h1); R(x, top, 1, 1, x * 7 % 5 < 2 ? h2 : h3); if (d > 3) R(x, top + d - 2, 1, 2, h0);
    if (u > 0.5 && u < 0.97 && (x & 1)) { R(x, top + 2, 1, max(1, d - 4), b1); R(x, top + d - 2, 1, 1, b0); }
    if (x >= hipX && x <= shX + 1 && ((x - hipX) & 1) === 0) { const hk = u > 0.55 ? hack : 0; R(x, top - 3 - hk, 1, 1, ol); R(x, top - 2 - hk, 1, 1 + hk, b2); }
    if (x >= hipX + 3 && x <= hipX + 5) R(x, top + 2, 1, 2, x === hipX + 4 ? g2 : g1);
  }
  // neck and the iron collar with its snapped chain
  monSeg(shX + 2, shY + 2, hdX - 2, hdY + 2, 4, h1, h3);
  { const nx = round((shX + hdX) / 2) + 1, ny = round((shY + hdY) / 2); R(nx - 1, ny - 1, 3, 7, ol); R(nx, ny, 1, 5, s2); R(nx, ny, 1, 1, s3);
    for (let j = 0; j < 5; j++) { const o = round(sin(time * 6 + e.ph + j * 0.5) * j * 0.35 - vl * j * 0.5); R(nx + o, ny + 5 + j, 1, 1, j & 1 ? s1 : s3); } }
  leg(hipX - 1, hipY + 3, HN, 7, 8, h1, h2); leg(shX + 2, shY + 5, FN, 6.5, 6.8, h1, h3);
  // head: a bare skull with a long jaw; the eye is the only warm thing on it
  { const hx = hdX, hy = hdY;
    if (earB) { R(hx - 6, hy - 4, 4, 3, ol); R(hx - 5, hy - 3, 3, 1, h2); } else { R(hx - 4, hy - 7, 3, 5, ol); R(hx - 3, hy - 6, 1, 3, h2); R(hx - 3, hy - 6, 1, 1, h3); }
    if (jaw > 1) monLn(hx + 2, hy + 3, hx + 6, hy + 2 + jaw * 0.6, g1, 2);
    monSeg(hx, hy + 3, hx + 6, hy + 3 + jaw, 1, b0); R(hx + 5, hy + 2 + jaw, 1, 1, tt); R(hx + 3, hy + 2 + round(jaw * 0.5), 1, 1, tt);
    R(hx - 3, hy - 3, 6, 6, ol); R(hx - 2, hy - 2, 4, 4, b1); R(hx - 2, hy - 2, 4, 1, b2); R(hx - 2, hy + 1, 4, 1, b0);
    R(hx + 2, hy - 1, 7, 4, ol); R(hx + 2, hy, 6, 2, b1); R(hx + 2, hy, 5, 1, b2); R(hx + 7, hy, 1, 1, '#12080c'); R(hx + 4, hy + 2, 1, 1, tt); R(hx + 6, hy + 2, 1, 2, tt);
    R(hx, hy - 1, 2, 2, '#12080c'); R(hx + 1, hy - 1, 1, 1, eye);
    if (jaw > 2 && !WH && !raw && sin(time * 9 + e.ph) > 0) R(hx + 5, hy + 4 + jaw, 1, 2, 'rgba(200,190,170,0.6)');
    q.GL.push([hx + 1, hy - 1, 6, 'rgba(255,60,40,0.9)', 0.5 + wu * 0.35]); q.TG = [hx + 3, hy, a === 'hopp' ? '#ffb04a' : '#ffffff']; }
}
function monHundAI(e, dt, h, X) {
  const M = MON.def.hund, dx = h.x - e.x, ad = abs(dx), A = M.atk[e.atk] || M.atk.bett;
  switch (e.st) {
    case 'mv': {
      e.cd -= dt; e.sp -= dt; e.face = dx >= 0 ? 1 : -1; e.upT = h.y < GY - 30 ? (e.upT || 0) + dt : 0; if (e.flee > 0) e.flee -= dt;
      e.rt -= dt; if (!(e.rt > 0)) { e.rt = rnd(1.2, 2.4); let l = 0, r = 0; for (const o of ens) if (!o.dead && o !== e && o.type === 'hund') { if (o.x < h.x) l++; else r++; } const mine = e.x < h.x ? -1 : 1; e.slot = (mine < 0 ? l - r : r - l) >= 1 && random() < 0.7 ? -mine : mine; }
      let tx = e.x, k = 1;
      if (X.ok) { if (e.flee > 0) { tx = e.x - e.face * 60; k = 1.15; } else if (e.go > 0) { tx = h.x - e.face * 22; k = 1.1; }
        else { tx = h.x + (e.slot || 1) * (58 + (e.ph % 1) * 26) + sin(time * 1.1 + e.ph * 3) * 16; if ((e.x < h.x ? -1 : 1) !== e.slot) k = 1.2; else if (abs(tx - e.x) < 30) k = 0.45; } }
      tx = clamp(tx, X.lo + 4, X.hi - 4); const want = abs(tx - e.x) > 4 ? sign(tx - e.x) : 0;
      e.vx += (want * M.spd * X.fast * k - e.vx) * min(1, dt * 9);
      if (X.ok && !(e.flee > 0) && e.y >= GY - 1) {
        const free = MON.atkN < X.atkMax;
        if (e.go > 0) { e.go -= dt;
          if (e.upT > 0.3) { if (ad < 110 && free) monBegin(e, 'sprang'); }
          else if (ad < M.range && abs(h.y - e.y) < 30) { if (free) monBegin(e, 'bett'); else { e.go = 0; e.cd = rnd(0.3, 0.7); } }
          if (e.st === 'mv' && e.go <= 0) { e.go = 0; e.cd = rnd(0.4, 1); } }
        else if (e.cd <= 0 && free) { const land = h.x + (dx >= 0 ? 1 : -1) * 46;
          if (e.upT > 0.4) { if (ad < 120) monBegin(e, 'sprang'); else e.go = 1.5; }
          else if (h.y < GY - 12) e.cd = 0.25;
          else if (e.sp <= 0 && ad > 40 && ad < 130 && land > X.lo + 6 && land < X.hi - 6) { e.sp = rnd(2.5, 5); monBegin(e, 'hopp'); }
          else e.go = 1.6; } }
      break; }
    case 'wind': if (e.t > A.wind / X.fast) { e.st = 'strike'; e.t = 0; e.did = false; e.snap = 0;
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
    case 'rec': e.go = 0; if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = rnd(0.9, 2) / X.fast; if (!e.elite && e.hp < e.max * 0.5 && random() < 0.5) e.flee = rnd(0.5, 0.9); } break;
  }
}

/* ================= GRAVRIDDARE: a dead knight behind a coffin lid, grave candles guttering on his helm =================
   the lid stops light blows from the front; a heavy blow breaks his guard, his back is open, and his own overhead leaves the sword stuck */
function monRidd(e, q) {
  const P = MON.pal, { ol, p0, p1, p2, p3, p4, r1, r2, au, c0, c1, c2, l0, l1, l2, w1, w2, w3, s2, s3, b1, b2, x0, x1, k0 } = P, { st, a, wl, wu, su, hu, ru, raw, mov, s, c } = q;
  const hugg = a === 'hugg', wind = st === 'wind', strike = st === 'strike', rec = st === 'rec', gb = e.gb > 0 && !wind && !strike && !rec ? min(1, e.gb * 3) : 0, tu = sin(clamp((e.turn || 0) / 0.5, 0, 1) * PI);
  let lean = 1 + q.br * 0.4, crouch = 0, spread = 0, shx = 9, shy = -37, shw = 1, ax = -5, ay = 8, sa = -1.95, swF = 0, headB = 0;
  if (wind && hugg) { const k1 = ease(min(1, wl * 2)); lean = 1 - 4 * wu; ax = -5 + 2 * k1; ay = 8 - 17 * k1; sa = -1.95 - 0.75 * k1 + sin(time * 40) * 0.03 * wu; shx = 9 - 2 * wu; shy = -37 + 4 * wu; crouch = wu; }
  else if (strike && hugg) { const z = 1 - (1 - su) ** 3; lean = -3 + 9 * z; ax = -3 + 13 * z; ay = -9 + 21 * z; sa = -2.7 + 3.5 * z; crouch = 3 * z; shx = 7 - 2 * z; shy = -33 + 3 * z; swF = 1; spread = 3 * z; }
  else if (rec && hugg) { const k = ease(clamp((ru - 0.55) / 0.45, 0, 1)); lean = 6 - 5 * k; ax = 10 - 15 * k; ay = 12 - 4 * k; sa = 0.8 - 2.75 * k + (ru < 0.5 ? sin(time * 30) * 0.04 : 0); crouch = 3 * (1 - k); shx = 5 + 4 * k; shy = -30 - 7 * k; swF = k < 0.6 ? 1 : 0; spread = 3 * (1 - k); }
  else if (wind) { const k1 = ease(min(1, wl * 2.2)); lean = 1 - 3 * k1; shx = 9 - 6 * k1; shy = -36; crouch = 2 * k1; }
  else if (strike) { const z = 1 - (1 - su) ** 3; lean = -2 + 8 * z; shx = 3 + 15 * z; shy = -36; crouch = 2; spread = 4 * z; }
  else if (rec) { const k = ease(ru); lean = 6 - 5 * k; shx = 18 - 9 * k; shy = -34 - 3 * k; spread = 4 * (1 - k); crouch = 2 * (1 - k); }
  else if (hu > 0) { lean = 1 - 6 * hu; headB = 2 * hu; shx = 9 + 3 * hu; shy = -37 - 4 * hu; ax = -6; ay = 9; sa = -1.95 - hu * 1.1; }
  else if (gb > 0) { lean = 4 * gb + sin(time * 3 + e.ph) * 1.2; shx = 11; shy = -37 + 11 * gb; crouch = 2 * gb; sa = -1.95 - 1.85 * gb; ax = -6; ay = 10; headB = -gb; }
  else if (tu > 0) { shw = 1 - 0.6 * tu; shx = 9 - 6 * tu; lean = 1 - tu; }
  if (e.blk > 0) { shx -= 2; lean -= 1; }
  const by = mov ? round(max(0, s) * 1.5) : 0, hipX = -1, hipY = -18 + by + round(crouch), SX = hipX + round(lean), SY = hipY - 14, st8 = clamp(abs(e.vx) / 60, 0, 1);
  const leg = (bx, sg, fr) => { const fxT = bx + sg * (s * 4 + spread) + (fr ? 2 : -2), fyT = -max(0, sg * c) * (mov ? 2 : 0), [kx, ky, fx, fy] = monIK(bx, hipY, fxT, fyT, 9, 9.5, -1);
    monSeg(bx, hipY, kx, ky, 3, fr ? p1 : p0, fr ? p2 : 0); monSeg(kx, ky, fx, fy - 2, 3, fr ? p2 : p1, fr ? p3 : 0); R(kx - 1, ky - 1, 3, 3, fr ? p3 : p2); R(kx, ky, 1, 1, fr ? p4 : p3);
    R(fx - 2, fy - 2, 7, 3, ol); R(fx - 1, fy - 1, 5, 1, fr ? p2 : p1); R(fx + 3, fy - 1, 1, 1, p3); };
  const sword = () => { const hx = SX - 2 + ax, hy = SY + 1 + ay, [ex, ey] = monIK(SX - 2, SY + 2, hx, hy, 7, 7, 1), cs = cos(sa), sn = sin(sa);
    if (strike && hugg && !WH && !raw) for (let i = 0; i < 9; i++) { const an = sa - 0.12 - i * 0.14, w = 3 - (i / 3 | 0); R(hx + cos(an) * 24, hy + sin(an) * 24, w, w, i < 3 ? 'rgba(235,240,255,0.7)' : 'rgba(170,190,240,0.35)'); }
    monSeg(SX - 2, SY + 2, ex, ey, 3, swF ? p1 : p0, swF ? p2 : 0); monSeg(ex, ey, hx, hy, 3, swF ? p2 : p1, swF ? p3 : 0);
    monSeg(hx - cs * 4, hy - sn * 4, hx, hy, 1, '#3a2416'); R(hx - cs * 5 - 1, hy - sn * 5 - 1, 3, 3, ol); R(hx - cs * 5, hy - sn * 5, 1, 1, au);
    monSeg(hx + cs * 2, hy + sn * 2, hx + cs * 25, hy + sn * 25, 2, s3, '#c8cce0'); monLn(hx + cs * 9, hy + sn * 9, hx + cs * 14, hy + sn * 14, r1, 1); R(hx + cs * 26, hy + sn * 26, 1, 1, '#ffffff');
    monLn(hx + cs - sn * 3 - 1, hy + sn + cs * 3 - 1, hx + cs + sn * 3 - 1, hy + sn - cs * 3 - 1, ol, 3); monLn(hx + cs - sn * 3, hy + sn + cs * 3, hx + cs + sn * 3, hy + sn - cs * 3, au, 1);
    R(hx - 1, hy - 1, 3, 3, ol); R(hx, hy, 2, 2, p3); if (hugg && wind) q.TG = [hx + cs * 24, hy + sn * 24, '#ffffff']; };
  // burial cloak, then (at rest) the sword arm behind the body
  monCloth(SX - 3, SY + 2, 7, 25, st8, c0, c1, c2, 1.3, e.ph, 3);
  if (!swF) sword();
  leg(hipX - 1, -1, 0);
  // a strip of winding sheet hangs from the belt
  for (let i = 0; i < 3; i++) { const len = 9 - i * 2 + round(sin(time * 4 + e.ph + i) * 0.7), sw = round(sin(time * 3 + e.ph) * 0.6 - q.vl * 0.8); R(hipX + 1 + i + (i ? sw : 0), hipY + 1, 1, len, i === 1 ? l1 : l0); R(hipX + 1 + i + sw, hipY + len, 1, 1, l0); }
  leg(hipX + 2, 1, 1);
  // cuirass: fauld, belt, chest; a sash of grave linen crosses the breastplate
  for (let i = 0; i < 14; i++) { const kq = i / 13, y = hipY - i, w = i < 3 ? 9 : i < 6 ? 7 : 9, x0 = hipX + round(lean * kq) - (w >> 1);
    R(x0 - 1, y, w + 2, 1, ol); R(x0, y, w, 1, p1); R(x0 + w - 3, y, 2, 1, p2); R(x0 + w - 1, y, 1, 1, i >= 6 ? p3 : p2); R(x0, y, 1, 1, p0);
    if (i === 3) { R(x0, y, w, 1, r1); R(x0 + w - 2, y, 1, 1, au); } else if (i < 3) R(x0 + 4, y, 1, 1, p0); else if (i >= 6) { R(x0 + 13 - i, y, 2, 1, i & 1 ? l1 : l2); if (i > 7 && i < 11) R(x0 + 1, y, 1, 1, r1); }
    if (i === 13) R(x0 - 1, y - 1, w + 2, 1, ol); }
  // great helm with a breathing slit; two grave candles are stuck to the crown with their own wax
  { const HX = SX + 1 - round(headB), HY = SY - 1, lit = !(e.gb > 0) && st !== 'hurt', fk = sin(time * 17 + e.ph) > 0 ? 1 : 0;
    R(HX - 4, HY - 9, 9, 10, ol); R(HX - 3, HY - 8, 7, 8, p1); R(HX + 1, HY - 7, 3, 7, p2); R(HX + 3, HY - 7, 1, 6, p3); R(HX - 3, HY - 7, 1, 7, p0); R(HX - 3, HY - 8, 7, 1, p3); R(HX + 1, HY - 8, 3, 1, p4);
    R(HX, HY - 5, 4, 1, k0); R(HX + 1, HY - 5, 3, 1, lit ? '#bfe0ff' : '#5a7088'); R(HX + 2, HY - 4, 1, 3, k0); R(HX - 1, HY - 3, 1, 1, p3); R(HX - 2, HY - 1, 5, 1, p0);
    R(HX - 3, HY - 12, 4, 4, ol); R(HX - 2, HY - 11, 1, 3, x0); R(HX - 1, HY - 11, 1, 3, x1); R(HX - 2, HY - 8, 1, 2 + (e.ph * 3 & 1), x1); R(HX + 1, HY - 11, 3, 3, ol); R(HX + 2, HY - 10, 1, 2, x1); R(HX + 3, HY - 8, 1, 2, x0);
    if (lit) { R(HX - 2 + fk, HY - 14, 1, 3, '#ffb04a'); R(HX - 1, HY - 13, 1, 1, '#ffe6ae'); R(HX + 2, HY - 12 - fk, 1, 2 + fk, '#ffb04a'); R(HX + 2, HY - 11, 1, 1, '#ffe6ae'); q.GL.push([HX, HY - 13, 10, 'rgba(255,170,80,0.9)', 0.45 + 0.1 * fk]); }
    else if (!WH && !raw) R(HX - 1, HY - 14 - round((time * 6 + e.ph) % 4), 1, 2, 'rgba(160,150,150,0.5)');
    q.GL.push([HX + 2, HY - 5, 6, 'rgba(150,205,255,0.9)', lit ? 0.5 + wu * 0.3 : 0.2]); }
  // shield arm, the striking sword in front of the body, then the coffin lid over everything
  monSeg(SX + 2, SY + 3, shx - 1, shy + 11, 3, p1, p2);
  if (swF) sword();
  { const cx = round(shx), top = round(min(shy, -26)), hwOf = r => max(1, round((r < 6 ? 2.4 + r * 0.45 : 5.1 - (r - 6) * 0.13) * shw));
    R(cx - hwOf(0), top - 1, hwOf(0) * 2, 1, ol); for (let r = 0; r < 26; r += 2) { const hw = hwOf(r); R(cx - hw - 1, top + r, hw * 2 + 2, 2, ol); } R(cx - hwOf(24), top + 26, hwOf(24) * 2, 1, ol);
    for (let r = 0; r < 26; r += 2) { const hw = hwOf(r), y = top + r; R(cx - hw, y, hw, 2, w1); R(cx, y, hw, 2, w2); R(cx + hw - 1, y, 1, 2, w3); if (r === 4 || r === 18) { R(cx - hw, y, hw * 2, 1, s2); R(cx + hw - 2, y, 1, 1, s3); R(cx - hw + 1, y, 1, 1, s3); } }
    R(cx - 1, top + 1, 1, 24, '#241812'); R(cx, top + 7, 1, 11, b1); R(cx, top + 7, 1, 1, b2); if (shw > 0.7) { R(cx - 2, top + 10, 5, 1, b1); R(cx + 2, top + 10, 1, 1, b2); } R(cx + hwOf(14) - 1, top + 14, 1, 2, ol); R(cx - 2, top + 22, 1, 1, r2);
    if (e.blk > 0 && !WH && !raw) { g.globalAlpha *= 0.55; for (let r = 0; r < 26; r += 2) { const hw = hwOf(r); R(cx - hw, top + r, hw * 2, 2, '#ffffff'); } g.globalAlpha /= 0.55; }
    if (strike && !hugg && !WH && !raw) for (let i = 0; i < 4; i++) R(cx - 8 - round(su * 10) - i * 2, top + 4 + i * 6, 6 + round(su * 8), 1, i & 1 ? 'rgba(255,200,120,0.3)' : 'rgba(215,205,180,0.3)');
    if (!(hugg && wind)) q.TG = [cx + 2, top + 10, '#ffb04a']; }
  // pauldron on the shield shoulder
  R(SX - 1, SY, 7, 5, ol); R(SX, SY + 1, 5, 3, p2); R(SX, SY + 1, 5, 1, p3); R(SX + 3, SY + 1, 2, 1, p4); R(SX + 2, SY - 1, 1, 1, p3); R(SX, SY + 3, 5, 1, p1);
  if (gb > 0 && !WH && !raw) for (let i = 0; i < 3; i++) { const an = time * 5 + i * 2.1; R(SX + 1 + cos(an) * 7, SY - 16 + sin(an) * 2, 1, 1, i & 1 ? '#ffe6ae' : '#ffffff'); }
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
      e.turn = 0; e.vx += ((ad > 110 ? e.face * 1.7 : ad > 32 ? e.face : ad < 20 ? -e.face * 0.5 : 0) * M.spd * X.fast - e.vx) * min(1, dt * 6);
      if (e.cd <= 0 && MON.atkN < X.atkMax && e.y >= GY - 1) {
        if (h.y > GY - 30 && ad < 30 && abs(h.y - e.y) < 30 && (e.blkN >= 2 || random() < 0.4)) { e.blkN = 0; monBegin(e, 'stot'); noise(0.2, 300, 0.12, 1, 0, 700); }
        else if (ad < M.range && h.y > e.y - 64) { monBegin(e, 'hugg'); noise(0.5, 1800, 0.05, 4, 0, 3200); } }
      break; }
    case 'wind': e.turn = 0; if (e.t > A.wind / X.fast) { e.st = 'strike'; e.t = 0; e.did = false; if (e.atk === 'stot') { e.vx = e.face * 210; noise(0.14, 500, 0.25, 0.8, 0, 1400); } else noise(0.16, 800, 0.25, 0.8, 0, 2400); } break;
    case 'strike': {
      if (e.atk === 'stot') { if (e.t > 0.1) e.vx *= 1 - min(1, dt * 12);
        if (!e.did && e.t > 0.03 && e.t < 0.15) { const f = dx * e.face; if (f > -4 && f < 27 && abs(h.y - e.y) < 30) { e.did = true; if (monHit(e, h, M.dmg2, e.face)) { h.vx = e.face * 270; sfx.clang(); shake = max(shake, 5); kickX += e.face * 4; } } } }
      else if (!e.did && e.t > A.st * 0.45) { e.did = true; const f = dx * e.face, ix = e.x + e.face * 31; if (f > -4 && f < M.reach && h.y > e.y - 66) monHit(e, h, M.dmg, e.face);
        dust(ix, 8); sparks(ix, GY - 2, 8); shake = max(shake, 5); kickY += 3; sfx.clang(); noise(0.2, 140, 0.5, 0.8, 0, 60);
        for (const p of props) if (!p.dead && abs(p.x - ix) < 16) hitProp(p, 5, e.face, true);
        if (e.elite === 'skold') shots.push({ x: e.x + e.face * 26, y: GY - 6, vx: e.face * 130, vy: 0, life: 0.6, wave: 1 }); }
      if (e.t > A.st) { e.st = 'rec'; e.t = 0; } break; }
    case 'rec': if (e.t > A.rec / X.fast) { e.st = 'mv'; e.t = 0; e.cd = rnd(0.6, 1.3) / X.fast; } break;
  }
}
/* frontal light blows ring off the lid; a heavy one from the front lands at half strength but breaks the guard */
function monRiddPre(e, d, dir, heavy) {
  if (!monRiddGuard(e, dir)) return;
  const hx = e.x - dir * 9, hy = e.y - 24, h = H0;
  if (heavy) { e.gb = 1.5; e.blkN = 0; sparks(hx, hy, 14); sfx.clang(); dmgNum(hx, hy - 20, 'GARDEN BRUTEN', '#ffe08a', 1); for (let i = 0; i < 5; i++) part(e.x + rnd(-3, 3), e.y - 56, rnd(-12, 12), -rnd(8, 26), rnd(0.5, 1), '#8a8088', { s: 2, a: 0.45, dr: 1.5, g: -14 }); return d * 0.5; }
  critF = false; e.blk = 0.16; e.blkN = (e.blkN || 0) + 1; e.vx = dir * 45; sparks(hx, hy, 10); impact(hx, hy, 11, 3); sfx.clang(); hs = max(hs, 0.04); shake = max(shake, 2); kickX -= dir * 2; if (h && h.st !== 'dead') h.vx = -dir * 70;
  dmgNum(hx, hy - 14, 'BLOCKAD', '#b8b6d0'); return false;
}

MON.def.hund.draw = monHund; MON.def.hund.ai = monHundAI; MON.def.hund.rate = 10;
MON.def.hund.post = (e, hp0) => { if (e.hp < hp0 && e.hp > 0) { e.go = 0; tone(900, 500, 0.12, 0.05, 'triangle'); } };
MON.def.riddare.draw = monRidd; MON.def.riddare.ai = monRiddAI; MON.def.riddare.rate = 5; MON.def.riddare.pre = monRiddPre;
MON.def.riddare.post = (e, hp0) => { if (e.hp < hp0 && e.st === 'hurt') e.vx *= 0.45; e.turn = 0; };
MON.def.riddare.gibs = (e, dir) => { for (let i = 0; i < 3; i++) mkGib('plate', e, dir, { bl: 0, bnc: 0.45 }); };

/* ---------- shared AI plumbing ---------- */
function monBegin(e, a) { e.st = 'wind'; e.t = 0; e.atk = a; e.did = false; e.go = 0; MON.atkN++; }
/* the only way a monster hurts a hero: never a dead, rolling or invulnerable one */
function monHit(e, h, d, dir) { if (!h || h.st === 'dead' || h.st === 'roll' || h.inv > 0) return false; const hp0 = h.hp; H0 = h; hurtHero(d, dir || 1); return h.hp < hp0; }
const MON_ST = { spawn: 1, hurt: 1, mv: 1, wind: 1, strike: 1, rec: 1 };
function monUpdate(dt) {
  let any = false, n = 0; for (const e of ens) { if (MON.def[e.type]) any = true; if (!e.dead && e.type !== 'boss' && (e.st === 'wind' || e.st === 'strike')) n++; }
  monFxUpd(dt); if (!any) return;
  MON.atkN = n; const H = H0, lo = (lock ? lock[0] : 0) + 10, hi = (lock ? lock[1] : L) - 10, atkMax = twoP ? 3 : 2;
  for (const e of ens) { const M = MON.def[e.type]; if (!M || e.dead) continue;
    try {
      if (!isFinite(e.x)) e.x = clamp(H && isFinite(H.x) ? H.x + 60 : lo + 20, lo, hi); if (!isFinite(e.y)) e.y = GY; if (!isFinite(e.vx)) e.vx = 0; if (!isFinite(e.vy)) e.vy = 0; if (!isFinite(e.t)) e.t = 0; if (!isFinite(e.cd)) e.cd = 0.5;
      e.x = clamp(e.x, lo, hi); if (!M.fly) { if (e.y > GY) { e.y = GY; e.vy = 0; } if (e.y < GY - 170) { e.y = GY - 170; e.vy = max(0, e.vy); } }
      if (e.st === 'walk') { e.st = 'mv'; e.t = 0; e.go = 0; }                                   // the stock states hand back to 'walk': that is ours to take
      else if (e.st === 'hurt') { if (e.t > 1.4 && e.y >= GY - 1) { e.st = 'mv'; e.t = 0; } }    // staggers are driven by game.js; this is only a net under it
      else if (!MON_ST[e.st]) { e.fT = (e.fT || 0) + dt; if (e.fT > 3) { e.fT = 0; e.st = 'mv'; e.t = 0; } continue; } // a state we do not know (a launch, a stun): leave it alone, but never for ever
      e.fT = 0; if (e.st === 'spawn' || e.st === 'hurt') continue;
      const h = near(e); if (!h) continue;
      M.ai(e, dt, h, { fast: monFast(e), ok: h.st !== 'dead', lo, hi, atkMax });
    } catch (x) { monErr(x); e.st = 'mv'; e.t = 0; }
  }
  H0 = H;
}

/* ---------- things monsters leave in the world (clouds, sigils, spit); all of it dies with the act and with its owner ---------- */
function monFxUpd(dt) { if (!MON.fx.length) return; for (const f of MON.fx) { f.t += dt; f.life -= dt; if (f.own && (f.own.dead || ens.indexOf(f.own) < 0) && f.tied) f.life = min(f.life, 0.3); try { if (f.upd) f.upd(f, dt); } catch (x) { monErr(x); f.life = 0; } } MON.fx = MON.fx.filter(f => f.life > 0); if (MON.fx.length > 60) MON.fx.splice(0, MON.fx.length - 60); }
function monFront(cx) {
  let any = MON.fx.length > 0; if (!any) for (const e of ens) if (MON.def[e.type] && !e.dead && e.elite) { any = true; break; } if (!any) return;
  g.save();
  try { g.translate(-cx, 0);
    for (const f of MON.fx) if (f.draw) f.draw(f);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.font = '8px monospace'; g.textAlign = 'center';
    for (const e of ens) if (MON.def[e.type] && !e.dead && e.elite && (e._st || e.st) !== 'spawn' && AFX[e.elite]) { const y = round(e.y - e.h - 12), n = AFX[e.elite].n, c = AFX[e.elite].p, f = round(28 * clamp(e.hp / e.max, 0, 1)); g.fillStyle = '#000'; g.fillText(n, round(e.x) + 1, y + 1); g.fillStyle = c; g.fillText(n, round(e.x), y);
      R(e.x - 15, y + 1, 30, 5, '#050308'); R(e.x - 14, y + 2, 28, 3, '#1a0a10'); R(e.x - 14, y + 2, f, 3, c); R(e.x - 14, y + 2, f, 1, '#ffffff'); R(e.x - 16, y, 1, 7, '#c8963c'); R(e.x + 15, y, 1, 7, '#c8963c'); }
  } finally { g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}

/* ---------- MON_MIX: a few of the new monsters in the later waves of acts authored without them ----------
   Zone counts, positions and boss zones are never touched; the authored waves are kept in z.w0 and restored when the flag is off. */
function monMix(i) {
  const Z = typeof ACTS !== 'undefined' && ACTS[i] && ACTS[i].zones; if (!Z) return;
  for (const z of Z) if (z.w0) z.w = z.w0;
  if (!MON_MIX || Z.some(z => z.w.some(wv => wv.some(p => MON.def[p[0]])))) return;
  Z.forEach((z, zi) => { if (z.boss || (i === 0 && zi === 0)) return; z.w0 = z.w;
    z.w = z.w0.map((wv, wi) => { if (wi < z.w0.length - 1 && !(i > 0 && zi > 0)) return wv; const out = wv.map(p => p.slice()); let ch = false;
      for (const p of out) { if (p[0] === 'husk' && p[1] >= 3) { p[1] -= 2; out.push(['hund', 2]); ch = true; break; } }
      for (const p of out) { if (p[0] === 'lancer' && p[1] >= 2 && i > 0) { p[1] -= 1; out.push(['riddare', 1]); ch = true; break; } }
      if (!ch) out.push(['hund', 2]); return out; }); });
}

/* ---------- hooks ---------- */
if (typeof spawn === 'function') { const s0 = spawn; spawn = function (type, x) { const e = s0.apply(this, arguments);
    try { const M = e && MON.def[e.type]; if (M) { e.mon = 1; e.y = M.fly ? e.y : GY; e.go = 0; e.turn = 0; e.gb = 0; e.blk = 0; e.blkN = 0; e.snap = 0; e.fT = 0; if (e.type === 'hund') e.sp = rnd(0.3, 2.5); if (!isFinite(e.x)) e.x = H0 ? H0.x + 80 : 100; } } catch (x) { monErr(x); } return e; }; }
if (typeof update === 'function') { const u0 = update; update = function (dt) { const r = u0.apply(this, arguments); try { monUpdate(dt); } catch (x) { monErr(x); } return r; }; }
if (typeof damage === 'function') { const d0 = damage; damage = function (e, d, dir, heavy) {
    let M = null; try { M = e && !e.dead && !(e.inv > 0) && MON.def[e.type]; } catch (_) { } if (!M) return d0.apply(this, arguments);
    const args = Array.prototype.slice.call(arguments), hp0 = e.hp;
    try { if (M.pre) { const r = M.pre(e, d, dir, heavy); if (r === false) return; if (typeof r === 'number' && isFinite(r)) args[1] = r; } } catch (x) { monErr(x); }
    const r = d0.apply(this, args); try { if (M.post) M.post(e, hp0, dir, heavy); } catch (x) { monErr(x); } return r; }; }
if (typeof kill === 'function') { const k0 = kill; kill = function (e, dir, heavy) { const r = k0.apply(this, arguments); try { const M = e && MON.def[e.type]; if (M && M.gibs) M.gibs(e, dir, heavy); } catch (x) { monErr(x); } return r; }; }
if (typeof drawEnemy === 'function') { const d0 = drawEnemy; drawEnemy = function (e, raw) { if (e && MON.def[e.type]) { try { monDraw(e, raw); } catch (x) { monErr(x); } return; } return d0.apply(this, arguments); }; }
/* render() looks every living enemy up in a fixed table of eye glows; while it runs, ours wear the one state it skips */
if (typeof render === 'function') { const r0 = render; render = function () { let m = null;
    try { for (const e of ens) if (MON.def[e.type] && !e.dead) { (m || (m = [])).push(e); e._st = e.st; e.st = 'spawn'; } } catch (x) { monErr(x); }
    MON.rend = !!m; try { return r0.apply(this, arguments); } finally { MON.rend = false; if (m) for (const e of m) { e.st = e._st; e._st = null; } } }; }
if (typeof drawFrontFx === 'function') { const f0 = drawFrontFx; drawFrontFx = function (cx) { try { monFront(cx); } catch (x) { monErr(x); } return f0.apply(this, arguments); }; }
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) { try { MON.fx = []; monMix(i); } catch (x) { monErr(x); } return a0.apply(this, arguments); }; }
