/* Askfall: loot. Pick-ups (blood flask, rune ember, soul dew, whetstone, ward sigil, storm feather), items and armour in
   five rarities, the bag and the equipment screen. One file; everything else is reached by wrapping the game's globals.
   State both machines must agree on is plain data: LTG (things lying on the ground), heroes[i].lb* (buff clocks) and
   PROG[i].bag / .eq (what a hero owns). Only the host decides drops, pick-ups and equips. Every effect is local decoration
   that is driven by watching that state change, so it plays the same on the host, on the guest and offline. */
let LTG = [];
const LT = { errs: 0, spr: new Map(), seen: new WeakMap(), hw: new WeakMap(), fx: [], cd: 0, killN: 0, lastBlod: 0, planN: 0, netW: false };
try { const c = window.ASKFALL_NET = window.ASKFALL_NET || {}; c.roots = (c.roots || []).concat(['LTG']); } catch (e) { }
const ltHost = () => !(typeof netGuest === 'function' && netGuest());
function ltErr(e) { if (LT.errs++ < 8) console.error('loot:', e); }
const ltSlot = h => { const s = h.slot ?? heroes.indexOf(h); return s === 1 ? 1 : 0; };

/* ---------- the pick-ups ---------- */
const LPK = {
  blod: { n: 'BLODFLASKA', c: ['#8a0e16', '#e02a2a', '#ff8a7a'], gl: 'rgba(224,42,42,1)', w: 9, h: 13, life: 16 },
  glod: { n: 'RUNGLÖD', c: ['#c8280e', '#ff7a3a', '#ffe6ae'], gl: 'rgba(255,122,58,1)', w: 9, h: 11, life: 16 },
  dagg: { n: 'SJÄLSDAGG', c: ['#2636b0', '#5a72f0', '#e8eeff'], gl: 'rgba(90,114,240,1)', w: 7, h: 10, life: 16 },
  bryne: { n: 'BRYNSTEN', c: ['#c8741a', '#ffd27a', '#ffffff'], gl: 'rgba(255,210,122,1)', w: 12, h: 9, life: 26, dur: 12, f: 'lbD' },
  vard: { n: 'VÄKTARSIGILL', c: ['#c88a1c', '#ffd870', '#fff6d0'], gl: 'rgba(255,216,112,1)', w: 9, h: 11, life: 26, dur: 25, f: 'lbW' },
  hast: { n: 'STORMFJÄDER', c: ['#1a7a8a', '#3fd0c0', '#e8fff8'], gl: 'rgba(63,208,192,1)', w: 9, h: 12, life: 26, dur: 10, f: 'lbH' } };
const LBUF = [['lbD', 'bryne'], ['lbW', 'vard'], ['lbH', 'hast']], LBX = {};
const LHF = ['lbD', 'lbDm', 'lbW', 'lbWm', 'lbH', 'lbHm', 'lbWb', 'lbK', 'lbKt', 'lbKtm', 'lGh', 'lGhT', 'lEdT', 'lEdTm', 'lPgT', 'lKlT', 'lHit', 'lEk', 'lEkD', 'lEkX', 'lFxX', 'lFxY', 'lGnN', 'lEkN', 'lKlN', 'lGrN', 'lEdN', 'lSkN', 'lRiN', 'lToN', 'lTgN', 'lPgN', 'lOfN', 'lOfV', 'lOfR', 'lArm', 'lCrit', 'lRune', 'lLs'];
/* a small sprite painted once with rectangles, then closed with a one-pixel ink outline */
function ltSpr(key, w, h, paint, ink) {
  let c = LT.spr.get(key); if (c) return c; c = mk(w + 2, h + 2); const x = c.getContext('2d', { willReadFrequently: true });
  paint((px, py, pw, ph, col) => { x.fillStyle = col; x.fillRect(px + 1, py + 1, pw, ph); });
  const im = x.getImageData(0, 0, w + 2, h + 2), d = im.data, W2 = w + 2, H2 = h + 2, on = (X, Y) => X >= 0 && Y >= 0 && X < W2 && Y < H2 && d[(Y * W2 + X) * 4 + 3] > 0, edge = [];
  for (let Y = 0; Y < H2; Y++) for (let X = 0; X < W2; X++) if (!on(X, Y) && (on(X - 1, Y) || on(X + 1, Y) || on(X, Y - 1) || on(X, Y + 1))) edge.push(X, Y);
  x.fillStyle = ink || '#050308'; for (let i = 0; i < edge.length; i += 2) x.fillRect(edge[i], edge[i + 1], 1, 1);
  LT.spr.set(key, c); return c;
}
const LPKART = {
  blod: P => { P(3, 0, 3, 2, '#8a5a30'); P(3, 0, 2, 1, '#c89050'); P(5, 1, 1, 1, '#5a3418'); P(2, 2, 5, 1, '#d8d0b8'); P(2, 2, 1, 1, '#f0e8d0'); P(6, 2, 1, 1, '#8a8474');
    P(3, 3, 3, 1, '#5e5c78'); P(3, 3, 1, 1, '#a8a6c2'); P(2, 4, 5, 1, '#383646'); P(2, 4, 2, 1, '#5e5c78'); P(1, 5, 7, 1, '#e02a2a'); P(1, 5, 2, 1, '#ff8a7a');
    P(0, 6, 9, 4, '#b01420'); P(0, 6, 1, 3, '#e02a2a'); P(6, 8, 3, 2, '#8a0e16'); P(8, 6, 1, 2, '#8a0e16'); P(1, 10, 7, 1, '#8a0e16'); P(1, 10, 2, 1, '#b01420'); P(2, 11, 5, 1, '#5a0810'); P(2, 6, 1, 2, '#ffffff'); P(3, 6, 1, 1, '#ff8a7a'); },
  glod: P => { P(2, 4, 5, 1, '#5a1c14'); P(1, 5, 7, 1, '#3a1210'); P(0, 6, 9, 3, '#3a1210'); P(1, 9, 7, 1, '#1a0806'); P(3, 10, 3, 1, '#1a0806'); P(2, 4, 3, 1, '#8a3a22'); P(1, 5, 2, 1, '#5a1c14'); P(0, 6, 1, 2, '#5a1c14'); P(6, 7, 3, 2, '#1a0806');
    P(4, 5, 1, 5, '#ffe6ae'); P(5, 6, 1, 1, '#ff7a3a'); P(6, 7, 1, 1, '#ff7a3a'); P(3, 7, 1, 1, '#ff7a3a'); P(2, 8, 1, 1, '#c8280e'); P(4, 5, 1, 1, '#ffffff');
    P(3, 2, 1, 2, '#c8280e'); P(4, 1, 1, 3, '#ff7a3a'); P(5, 3, 1, 1, '#c8280e'); P(4, 3, 1, 1, '#ffe6ae'); },
  dagg: P => { P(3, 0, 1, 2, '#9ab0ff'); P(2, 2, 3, 2, '#5a72f0'); P(2, 2, 1, 2, '#9ab0ff'); P(1, 4, 5, 1, '#5a72f0'); P(0, 5, 7, 3, '#3a52e0'); P(0, 5, 2, 2, '#5a72f0'); P(4, 6, 3, 2, '#2636b0'); P(1, 8, 5, 1, '#2636b0'); P(2, 9, 3, 1, '#1c2a90'); P(1, 5, 1, 2, '#e8eeff'); P(2, 4, 1, 1, '#e8eeff'); P(5, 5, 1, 1, '#3a52e0'); },
  bryne: P => { for (let x = 0; x < 12; x++) { const y = round(5 - x * 0.42), band = x === 5 || x === 6; P(x, y, 1, 1, band ? '#e02a2a' : '#a8a6c2'); P(x, y + 1, 1, 1, band ? '#b01420' : '#5e5c78'); P(x, y + 2, 1, 1, band ? '#7a1420' : '#383646'); P(x, y + 3, 1, 1, band ? '#5a0810' : '#14121c'); }
    P(0, 5, 1, 1, '#5e5c78'); P(11, 0, 1, 1, '#ffffff'); P(10, 1, 1, 1, '#ffffff'); P(2, 5, 1, 1, '#383646'); P(8, 3, 1, 1, '#383646'); },
  vard: P => { P(0, 0, 9, 6, '#c8963c'); P(1, 6, 7, 2, '#c8963c'); P(2, 8, 5, 1, '#c8963c'); P(3, 9, 3, 1, '#7a5a20'); P(4, 10, 1, 1, '#7a5a20'); P(0, 0, 9, 1, '#ffe6a0'); P(0, 0, 1, 6, '#ffe6a0'); P(8, 1, 1, 5, '#7a5a20'); P(7, 6, 1, 2, '#7a5a20'); P(6, 8, 1, 1, '#7a5a20');
    P(1, 1, 7, 5, '#1c1a3a'); P(2, 6, 5, 2, '#1c1a3a'); P(3, 8, 3, 1, '#14121c'); P(5, 4, 3, 2, '#14121c'); P(4, 2, 1, 6, '#fff6d0'); P(2, 3, 5, 1, '#fff6d0'); P(4, 3, 1, 1, '#ffffff'); P(0, 0, 1, 1, '#ffffff'); },
  hast: P => { const hw = [1, 2, 2, 3, 3, 3, 3, 2, 2, 1]; for (let y = 0; y < 10; y++) { const cx = round(6.4 - y * 0.5), w = hw[y], nk = y === 3 || y === 6; P(cx - w, y, w, 1, '#e8fff8'); P(cx + 1, y, w - (nk ? 1 : 0), 1, '#3fd0c0'); if (w > 1 && !nk) P(cx + w, y, 1, 1, '#1a7a8a'); if (w > 2) P(cx - w, y, 1, 1, '#9fe8e0'); P(cx, y, 1, 1, '#ffffff'); }
    P(1, 10, 1, 1, '#d8d0b8'); P(0, 11, 1, 1, '#8a8474'); } };
const ltPkSpr = k => ltSpr('pk' + k, LPK[k].w, LPK[k].h, LPKART[k], k === 'blod' || k === 'glod' ? '#1a0806' : '#050308');

/* ---------- where things may lie ---------- */
function ltFloor(x, y) { let fy = GY; try { for (const q of plats) if (q && q.y >= y - 2 && q.y < fy && abs(x - q.x) <= q.w / 2 - 1) fy = q.y; } catch (e) { } return fy; }
/* a thing at rest stays on the ledge it lies on when the ledge moves (the tower climb): no falling and landing again every frame */
function ltRide(q) { try { for (const p of plats) if (p && p.y <= GY && abs(q.x - p.x) <= p.w / 2 - 1 && abs(p.y - q.y) <= 8) { q.y = p.y; return true; } } catch (e) { } return false; }
function ltClampX(x) { const a = lock ? lock[0] + 18 : 22, b = lock ? lock[1] - 18 : (typeof L === 'number' ? L : 9e9) - 70; return clamp(x, a, max(a, b)); }
function ltDropPk(k, x, y, o) { o = o || {}; if (!LPK[k]) return null; const q = { type: 'pk', id: LT.did = (LT.did | 0) % 1000000 + 1, k, x: ltClampX(x), y: min(y, GY - 4), vx: o.vx || 0, vy: o.vy ?? -150, t: 0, s: 0, b: 0, o: o.o ?? -1, to: -1, ct: 0, life: o.life || LPK[k].life, pl: o.pl ? 1 : 0 }; LTG.push(q); return q; }
const ltPkCount = () => { let n = 0; for (const q of LTG) if (q && q.type === 'pk' && q.s < 2) n++; return n; };

/* does this hero have a use for it right now? A flask nobody needs stays on the ground */
function ltWants(h, q) {
  const A = alive();
  if (q.k === 'blod') return A.some(x => x.hp < x.mhp - 1); if (q.k === 'glod') return A.some(x => x.rage < 100 && !(x.wrath > 0)); if (q.k === 'dagg') return A.some(x => x.mana < x.mmana - 8);
  return true;
}
function ltDur(h, k) { return LPK[k].dur * (typeof ltHasFx === 'function' && ltHasFx(h, 'runrist') ? 1.5 : 1); }
/* host: the hero takes it. Blood, rune glow and dew are shared by everyone alive; whetstone, sigil and feather are the taker's own */
function ltCollect(q, h) {
  const D = LPK[q.k], A = alive();
  if (q.k === 'blod') for (const x of A) x.hp = min(x.mhp, x.hp + round(x.mhp * 0.3));
  else if (q.k === 'glod') for (const x of A) x.rage = min(100, x.rage + 40);
  else if (q.k === 'dagg') for (const x of A) x.mana = x.mmana;
  else if (D.f) { h[D.f] = h[D.f + 'm'] = ltDur(h, q.k); applyStats(h); }
  q.s = 2; q.to = ltSlot(h); q.ct = 0; q.vx = q.vy = 0;
  if (typeof ltOnPick === 'function') ltOnPick(h, q);
}

/* ---------- drops: planned, never clutter ---------- */
function ltKillDrop(e, info, elite) {
  if (!ltHost() || state !== 'play' || !e) return; const x = e.x, y = e.y - (e.h || 30) * 0.5, A = alive(); if (!A.length) return;
  if (elite) { ltDropPk('glod', x, y, { vx: rnd(-30, 30) }); if (typeof ltItemDrops === 'function') ltItemDrops('elite', x, y); return; }
  LT.killN++; const low = A.some(h => h.hp < h.mhp * 0.4);
  if (typeof ltItemDrops === 'function') ltItemDrops('kill', x, y);
  if (LT.cd > 0 || ltPkCount() >= 3) return; const r = random(); let k = '';
  if (low && (r < 0.24 || LT.killN - LT.lastBlod >= 9)) k = 'blod'; else if (!low && r < 0.07 && A.some(h => h.hp < h.mhp * 0.8)) k = 'blod';
  else if (r > 0.94 && A.some(h => h.rage < 70 && !(h.wrath > 0))) k = 'glod'; else if (r > 0.9 && r <= 0.94 && A.some(h => h.mana < h.mmana * 0.5)) k = 'dagg';
  if (!k) return; if (k === 'blod') LT.lastBlod = LT.killN; LT.cd = 5; ltDropPk(k, x, y, { vx: rnd(-30, 30) });
}
function ltClearDrop(info) {
  if (!ltHost() || state !== 'play') return; const A = alive(); if (!A.length) return; const x = info && typeof info.x === 'number' ? info.x : A[0].x, two = heroes.length > 1;
  if (A.some(h => h.hp < h.mhp * 0.6)) ltDropPk('blod', x, GY - 70, { vy: 0, pl: 1, life: 30 });
  const k = ['bryne', 'vard', 'hast'][LT.planN++ % 3];
  for (const h of A) { const s = ltSlot(h); ltDropPk(k, x + (two ? (s ? 26 : -26) : 0) + (k === 'blod' ? 0 : 14), GY - 70, { vy: 0, pl: 1, life: 30, o: two ? s : -1 }); }
  if (typeof ltItemDrops === 'function') ltItemDrops('clear', x, GY - 70);
}
if (typeof ENC_HOOK === 'object' && ENC_HOOK) { ENC_HOOK.kill.push((e, info) => { try { ltKillDrop(e, info, false); } catch (x) { ltErr(x); } }); ENC_HOOK.elite.push((e, info) => { try { ltKillDrop(e, info, true); } catch (x) { ltErr(x); } }); ENC_HOOK.clear.push(info => { try { ltClearDrop(info); } catch (x) { ltErr(x); } }); }

/* ---------- update: weight, a bounce, rest, the pull of a near hero, the taking ---------- */
function ltUpdate(dt) {
  const host = ltHost(); LT.cd = max(0, LT.cd - dt); if (typeof ltNetInit === 'function') ltNetInit();
  for (const h of heroes) { for (const [f] of LBUF) if (h[f] > 0) { h[f] = h.st === 'dead' ? 0 : max(0, h[f] - dt); if (!(h[f] > 0)) { h[f] = 0; applyStats(h); } } if (typeof ltHeroTick === 'function') ltHeroTick(h, dt, host); }
  for (let i = LTG.length - 1; i >= 0; i--) { const q = LTG[i]; if (!q || typeof q !== 'object' || typeof q.x !== 'number') { if (host) LTG.splice(i, 1); continue; } q.t += dt;
    if (q.type === 'zn') { if (typeof ltZoneTick === 'function') ltZoneTick(q, dt, host); if (host && !(q.life > 0)) LTG.splice(i, 1); continue; }
    if (!host) continue; /* the guest never moves a drop itself: the host's place for it is the only one, and the picture eases to it (ltEase) */
    if (q.s === 0) { const y0 = q.y; q.vy += 640 * dt; q.x = ltClampX(q.x + q.vx * dt); q.y += q.vy * dt; const fy = ltFloor(q.x, y0); if (q.y >= fy && q.vy > 0) { q.y = fy; if (q.vy > 100 && !q.b) { q.vy = -q.vy * 0.3; q.vx *= 0.5; q.b = 1; } else { q.vy = q.vx = 0; q.s = 1; } } }
    else if (q.s === 1) { q.life -= dt; if (!ltRide(q) && ltFloor(q.x, q.y) > q.y + 1) { q.s = 0; q.vy = 0; q.b = 1; continue; }
      if (host) { if (!(q.life > 0)) { LTG.splice(i, 1); continue; }
        /* a fight closes its walls after the thing fell outside them: it slides in to where the heroes can reach it */
        if (lock) { const tx = ltClampX(q.x); if (tx !== q.x) q.x += sign(tx - q.x) * min(abs(tx - q.x), 150 * dt); }
        let best = null, bd = 1e9; for (const h of heroes) { if (h.st === 'dead' || (q.o >= 0 && ltSlot(h) !== q.o)) continue; if (q.type === 'it' ? !ltCanTake(h, q) : !ltWants(h, q)) continue; const d = hypot(h.x - q.x, (h.y - 12) - (q.y - 6)); if (d < bd) { bd = d; best = h; } }
        if (best && bd < 17) { if (q.type === 'it') ltTake(q, best); else ltCollect(q, best); }
        else if (best && bd < 46 && abs(best.y - q.y) < 30) q.x = ltClampX(q.x + sign(best.x - q.x) * min(abs(best.x - q.x), 110 * dt)); } }
    else { q.ct += dt; const h = heroes[q.to]; if (h) { const k = min(1, dt * 22); q.x += (h.x - q.x) * k; q.y += (h.y - 20 - q.y) * k; } if (host && q.ct > 0.16) LTG.splice(i, 1); }
  }
  try { ltWatch(dt); } catch (e) { ltErr(e); }
}
if (typeof update === 'function') { const u0 = update; update = function (dt) { const r = u0.apply(this, arguments); try { ltUpdate(dt); } catch (e) { ltErr(e); } return r; }; }
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) { try { if (typeof ltActEnd === 'function') ltActEnd(fresh); } catch (e) { ltErr(e); } LTG = []; LT.fx = []; LT.cd = 0; try { if (typeof ltIdFix === 'function') { for (const h of heroes) if (h && h.pg && typeof ltPg === 'function') ltPg(h); ltIdFix(); } } catch (e) { ltErr(e); } LT.killN = LT.lastBlod = 0; const r = a0.apply(this, arguments); try { if (typeof ltPg === 'function') for (const h of heroes) { ltPg(h); for (const k of LHF) if (typeof h[k] !== 'number') h[k] = 0; const m0 = h.mhp, full = h.hp >= m0; applyStats(h); if (full || !(h.hp <= h.mhp)) h.hp = h.mhp; h.hpLag = h.hp; } if (LT.ui) for (const u of LT.ui) u.open = false; } catch (e) { ltErr(e); } return r; }; }

/* ---------- stats: buffs (and equipment, further down) go through the same path as attributes and talents ---------- */
if (typeof applyStats === 'function') { const a0 = applyStats; applyStats = function (h) { a0.apply(this, arguments); try { if (typeof ltGear === 'function') ltGear(h); if (h.lbD > 0) h.dmgM *= 1.35; if (h.lbH > 0) { h.spdM += 0.25; h.atkM += 0.2; } if (h.hp > h.mhp) h.hp = h.mhp; if (h.hpLag > h.mhp) h.hpLag = h.mhp; if (h.mana > h.mmana) h.mana = h.mmana; } catch (e) { ltErr(e); } }; }
/* the sigil takes one blow whole (the host decides; a guard or the talent ward goes first) */
if (typeof hurtHero === 'function') { const h0 = hurtHero; hurtHero = function (d, dir) { const h = H0;
    try { if (h && ltHost() && h.st !== 'dead' && !(h.inv > 0)) { if (h.lbW > 0 && !(h.guard > 0 && dir === -h.face) && !(has(h, 'varn') && h.wardT <= 0)) { h.lbW = 0; h.lbWb = (h.lbWb | 0) + 1; h.inv = max(h.inv, 0.6); h.vx = dir * 60; return; } if (typeof ltHurt === 'function') { const r = ltHurt(h, d, dir); if (r === false) return; if (typeof r === 'number') d = r; } } } catch (e) { ltErr(e); }
    return h0.call(this, d, dir); }; }

/* ---------- local decoration: watch the state and answer every change with its effect ---------- */
function ltFx(k, x, y, d, o) { if (LT.fx.length > 60) LT.fx.shift(); LT.fx.push(Object.assign({ k, x, y, t: 0, d }, o)); }
function ltChime(a, b, v) { try { tone(a, b, 0.16, v || 0.1, 'triangle'); tone(a * 1.5, b * 1.5, 0.22, (v || 0.1) * 0.6, 'sine', 0.07); } catch (e) { } }
function ltPickFx(q) {
  const D = LPK[q.k], own = heroes[q.to], T2 = D.f ? (own ? [own] : []) : alive();
  for (const h of T2) { const x = h.x, y = h.y;
    if (q.k === 'blod') { ltFx('rise', x, y, 0.6, { h, c: D.c, n: 7 }); ltFx('ring', x, y, 0.36, { c: D.c }); dmgNum(x, y - 46, '+LIV', '#ff8a7a', 1); }
    else if (q.k === 'glod') { ltFx('rune', x, y - 50, 0.55, { h, c: D.c }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; part(x + cos(a) * 30, y - 20 + sin(a) * 24, -cos(a) * 120, -sin(a) * 96, 0.25, i % 2 ? '#ff7a3a' : '#ffe6ae', { add: 1 }); } dmgNum(x, y - 46, '+RUNA', '#ffb04a', 1); }
    else if (q.k === 'dagg') { ltFx('rise', x, y, 0.6, { h, c: D.c, n: 5 }); for (const dl of [0, 0.1, 0.2]) ltFx('ring', x, y, 0.36, { c: D.c, dl }); dmgNum(x, y - 46, '+MANA', '#9ab0ff', 1); }
    else if (q.k === 'bryne') { ltFx('hone', x, y, 0.32, { h, c: D.c }); sparksDir(x + h.face * 14, y - 26, h.face, 10, '#ffd27a'); dmgNum(x, y - 46, 'BRYNT', '#ffd27a', 1); try { sfx.clang(); } catch (e) { } }
    else if (q.k === 'vard') { ltFx('sigil', x, y - 20, 0.4, { h, c: D.c }); dmgNum(x, y - 46, 'SIGILL', '#ffe08a', 1); }
    else if (q.k === 'hast') { ltFx('gust', x, y, 0.36, { h, c: D.c }); dmgNum(x, y - 46, 'STORM', '#9fe8e0', 1); } }
  ltChime(q.k === 'blod' ? 392 : q.k === 'dagg' ? 523 : q.k === 'glod' ? 330 : 440, q.k === 'blod' ? 587 : q.k === 'dagg' ? 784 : q.k === 'glod' ? 660 : 880);
}
function ltWatch(dt) {
  for (const f of LT.fx) f.t += dt; if (LT.fx.length) LT.fx = LT.fx.filter(f => f.t < f.d + (f.dl || 0));
  for (const q of LTG) { if (!q || typeof q !== 'object') continue; let S = LT.seen.get(q);
    if (!S) { LT.seen.set(q, S = { s: q.s, b: q.b }); if (q.type === 'zn') continue; if (q.t < 0.25 && q.pl) ltFx('beam', q.x, q.y, 0.34, { c: q.type === 'it' ? ltRarC(q) : LPK[q.k].c }); if (q.type === 'it' && q.t < 0.25 && typeof ltItemSpawnFx === 'function') ltItemSpawnFx(q); continue; }
    if (q.type === 'zn') continue;
    if (S.b !== q.b) { S.b = q.b; ltFx('land', q.x, q.y, 0.2, {}); }
    if (S.s !== q.s) { const p = S.s; S.s = q.s; if (q.s === 1 && p === 0) { ltFx('land', q.x, q.y, 0.24, { big: 1 }); ltFx('glint', q.x + 2, q.y - 8, 0.3, {}); try { noise(0.03, 2600, 0.07, 2); } catch (e) { } } else if (q.s === 2) { if (q.type === 'it') { if (typeof ltItemPickFx === 'function') ltItemPickFx(q); } else ltPickFx(q); } } }
  for (const h of heroes) { let S = LT.hw.get(h); const wb = h.lbWb | 0; if (!S) { LT.hw.set(h, S = { wb, D: 0, H: 0, W: 0 }); }
    if (wb !== S.wb) { S.wb = wb; ltFx('break', h.x, h.y - 20, 0.4, { h, c: LPK.vard.c }); dmgNum(h.x, h.y - 46, 'SIGILLET BRAST', '#ffe08a', 1); try { sfx.clang(); sfx.holy(); } catch (e) { } shake = max(shake, 3); }
    for (const [f, k] of LBUF) { const v = h[f] > 0 ? h[f] : 0, key = f[2]; if (S[key] > 0 && v === 0) { if (!ltHost()) applyStats(h); if (f !== 'lbW' || wb === S.wb) ltFx('fade', h.x, h.y - 20, 0.3, { h, c: LPK[k].c }); } S[key] = v; }
    /* the feather leaves cut air behind a running hero; the whetstone sheds a spark from the edge now and then */
    if (h.lbH > 0 && h.st !== 'dead' && abs(h.vx) > 30 && random() < dt * 22) part(h.x - sign(h.vx) * rnd(4, 12), h.y - rnd(4, 34), -sign(h.vx) * rnd(40, 90), 0, rnd(0.12, 0.22), random() < 0.5 ? '#e8fff8' : '#3fd0c0', { tr: 1 });
    if (h.lbD > 0 && h.st !== 'dead' && h.tp && h.tp[0] === h.tp[0] && random() < dt * 9) part(h.tp[0] + rnd(-2, 2), h.tp[1] + rnd(-2, 2), rnd(-20, 20), -rnd(20, 60), rnd(0.2, 0.4), random() < 0.5 ? '#ffffff' : '#ffd27a', { add: 1, g: 160 });
    if (typeof ltHeroWatch === 'function') ltHeroWatch(h, S, dt); }
}
/* the six pick-ups, painted larger than a coin and smaller than a head: every one a different outline */
Object.assign(LPK.blod, { w: 11, h: 15 }); Object.assign(LPK.glod, { w: 11, h: 14 }); Object.assign(LPK.dagg, { w: 9, h: 13 }); Object.assign(LPK.bryne, { w: 15, h: 10 }); Object.assign(LPK.vard, { w: 11, h: 13 }); Object.assign(LPK.hast, { w: 11, h: 15 });
Object.assign(LPKART, {
  blod: P => { P(4, 0, 3, 2, '#8a5a30'); P(4, 0, 2, 1, '#c89050'); P(6, 1, 1, 1, '#5a3418'); P(3, 2, 5, 1, '#d8d0b8'); P(3, 2, 1, 1, '#f0e8d0'); P(7, 2, 1, 1, '#8a8474');
    P(4, 3, 3, 2, '#5e5c78'); P(4, 3, 1, 2, '#a8a6c2'); P(6, 3, 1, 2, '#383646'); P(3, 5, 5, 1, '#383646'); P(3, 5, 2, 1, '#5e5c78'); P(2, 6, 7, 1, '#383646'); P(2, 6, 2, 1, '#5e5c78');
    P(1, 7, 9, 1, '#e02a2a'); P(1, 7, 3, 1, '#ff8a7a'); P(0, 8, 11, 4, '#b01420'); P(0, 8, 1, 3, '#e02a2a'); P(1, 8, 1, 2, '#e02a2a'); P(8, 10, 3, 2, '#8a0e16'); P(10, 8, 1, 2, '#8a0e16');
    P(1, 12, 9, 1, '#8a0e16'); P(1, 12, 3, 1, '#b01420'); P(2, 13, 7, 1, '#5a0810'); P(3, 14, 5, 1, '#5e5c78'); P(3, 14, 1, 1, '#a8a6c2'); P(7, 14, 1, 1, '#383646');
    P(6, 7, 1, 7, '#2e2c3c'); P(6, 9, 1, 1, '#a8a6c2'); P(6, 12, 1, 1, '#5e5c78'); P(2, 9, 1, 2, '#ffffff'); P(3, 8, 1, 1, '#ffffff'); P(3, 10, 1, 1, '#ff8a7a'); },
  glod: P => { P(3, 6, 5, 1, '#5a1c14'); P(2, 7, 7, 1, '#5a1c14'); P(1, 8, 9, 1, '#3a1210'); P(0, 9, 11, 2, '#3a1210'); P(1, 11, 9, 1, '#3a1210'); P(2, 12, 7, 1, '#1a0806'); P(4, 13, 3, 1, '#1a0806');
    P(3, 6, 3, 1, '#8a3a22'); P(2, 7, 2, 1, '#8a3a22'); P(1, 8, 1, 1, '#5a1c14'); P(0, 9, 1, 1, '#5a1c14'); P(7, 10, 4, 1, '#1a0806'); P(6, 11, 4, 1, '#1a0806'); P(8, 8, 1, 2, '#1a0806');
    P(5, 7, 1, 6, '#ffe6ae'); P(6, 8, 1, 1, '#ff7a3a'); P(7, 9, 1, 1, '#ff7a3a'); P(4, 9, 1, 1, '#ff7a3a'); P(3, 10, 1, 1, '#ff7a3a'); P(5, 7, 1, 1, '#ffffff'); P(4, 8, 1, 1, '#c8280e'); P(6, 10, 1, 1, '#c8280e'); P(2, 11, 1, 1, '#c8280e');
    P(5, 4, 1, 2, '#ff7a3a'); P(5, 5, 1, 1, '#ffe6ae'); },
  dagg: P => { P(4, 0, 1, 1, '#a8a6c2'); P(3, 1, 3, 1, '#a8a6c2'); P(3, 1, 1, 1, '#ffffff'); P(5, 1, 1, 1, '#5e5c78'); P(2, 2, 5, 1, '#5e5c78'); P(2, 2, 2, 1, '#a8a6c2');
    P(3, 3, 3, 1, '#5a72f0'); P(2, 4, 5, 1, '#5a72f0'); P(1, 5, 7, 1, '#3a52e0'); P(0, 6, 9, 4, '#3a52e0'); P(1, 10, 7, 1, '#2636b0'); P(2, 11, 5, 1, '#1c2a90'); P(3, 12, 3, 1, '#1c2a90');
    P(3, 3, 1, 1, '#9ab0ff'); P(2, 4, 1, 1, '#9ab0ff'); P(1, 5, 2, 1, '#9ab0ff'); P(0, 6, 2, 3, '#5a72f0'); P(1, 6, 1, 2, '#9ab0ff'); P(6, 8, 3, 2, '#2636b0'); P(8, 6, 1, 2, '#2636b0');
    P(2, 6, 1, 2, '#e8eeff'); P(3, 5, 1, 1, '#e8eeff'); P(5, 7, 1, 2, '#9ab0ff'); P(4, 9, 1, 1, '#9ab0ff'); P(6, 6, 1, 1, '#5a72f0'); },
  bryne: P => { for (let x = 0; x < 15; x++) { const y = round(6 - x * 0.4), band = x >= 6 && x <= 8; P(x, y, 1, 1, band ? '#e02a2a' : '#c8c6da'); P(x, y + 1, 1, 1, band ? '#b01420' : '#807e98'); P(x, y + 2, 1, 1, band ? '#7a1420' : '#5e5c78'); P(x, y + 3, 1, 1, band ? '#5a0810' : '#2e2c3c'); }
    P(7, 4, 1, 1, '#ff8a7a'); P(3, 7, 1, 1, '#383646'); P(11, 3, 1, 1, '#383646'); P(2, 6, 1, 1, '#a8a6c2'); P(12, 2, 1, 1, '#a8a6c2'); P(0, 7, 1, 2, '#5e5c78'); P(14, 0, 1, 1, '#ffffff'); P(13, 0, 1, 1, '#ffffff'); },
  vard: P => { P(0, 0, 11, 7, '#c8963c'); P(1, 7, 9, 2, '#c8963c'); P(2, 9, 7, 1, '#c8963c'); P(3, 10, 5, 1, '#c8963c'); P(4, 11, 3, 1, '#7a5a20'); P(5, 12, 1, 1, '#7a5a20');
    P(0, 0, 11, 1, '#ffe6a0'); P(0, 0, 1, 7, '#ffe6a0'); P(1, 7, 1, 2, '#ffe6a0'); P(10, 1, 1, 6, '#7a5a20'); P(9, 7, 1, 2, '#7a5a20'); P(8, 9, 1, 1, '#7a5a20'); P(7, 10, 1, 1, '#7a5a20');
    P(1, 1, 9, 6, '#24224a'); P(2, 7, 7, 2, '#24224a'); P(3, 9, 5, 1, '#24224a'); P(4, 10, 3, 1, '#14122a'); P(6, 1, 4, 6, '#14122a'); P(6, 7, 3, 2, '#14122a'); P(6, 9, 2, 1, '#14122a');
    P(5, 2, 1, 8, '#fff6d0'); P(2, 4, 7, 1, '#fff6d0'); P(5, 4, 1, 1, '#ffffff'); P(5, 9, 1, 1, '#ffd870'); P(8, 4, 1, 1, '#ffd870'); P(1, 1, 1, 1, '#ffd870'); P(9, 1, 1, 1, '#c88a1c'); P(0, 0, 1, 1, '#ffffff'); },
  hast: P => { const hw = [1, 2, 2, 3, 3, 4, 4, 4, 3, 3, 2, 2, 1]; for (let y = 0; y < 13; y++) { const cx = round(7.6 - y * 0.5), w = hw[y], nk = y === 4 || y === 8; P(cx - w, y, w, 1, '#e8fff8'); if (w > 2) P(cx - w, y, 1, 1, '#9fe8e0'); P(cx + 1, y, w - (nk ? 2 : 0), 1, '#3fd0c0'); if (w > 1 && !nk) P(cx + w, y, 1, 1, '#1a7a8a'); if (w > 3) P(cx + 2, y, 1, 1, '#9fe8e0'); P(cx, y, 1, 1, '#ffffff'); }
    P(1, 13, 1, 1, '#d8d0b8'); P(0, 14, 1, 1, '#8a8474'); } });
/* a broken urn or crate gives something now and then: never two in a row, and only what somebody can use */
if (typeof WBRK_HOOK === 'object' && WBRK_HOOK && WBRK_HOOK.push) WBRK_HOOK.push((p, x, y) => { try { if (!ltHost() || state !== 'play' || LT.cd > 0 || ltPkCount() >= 3) return; const A = alive(); if (!A.length) return; LT.brkN = (LT.brkN || 0) + 1; if (LT.brkN % 4 !== 0 && random() > 0.12) return;
    const k = A.some(h => h.hp < h.mhp * 0.7) ? 'blod' : A.some(h => h.mana < h.mmana * 0.5) ? 'dagg' : A.some(h => h.rage < 70 && !(h.wrath > 0)) ? 'glod' : ''; if (k) { LT.cd = 4; ltDropPk(k, x, typeof y === 'number' ? y : GY - 14, { vx: rnd(-25, 25) }); } } catch (e) { ltErr(e); } });

/* ---------- drawing in the world (after the light pass: loot carries its own light) ---------- */
/* a flat ring on the floor: hw wide, squashed, th pixels thick at the flanks */
function ltEll(X, Y, rx, ry, th, c0, c1) { for (let dy = -ry; dy <= ry; dy++) { const hw = round(rx * sqrt(max(0, 1 - (dy / (ry + 0.5)) ** 2))), nw = round(rx * sqrt(max(0, 1 - ((abs(dy) + 1) / (ry + 0.5)) ** 2))), w = max(th, hw - nw + th - 1), c = dy < 0 ? c0 : c1; if (abs(dy) === ry) R(X - hw, Y + dy, hw * 2 + 1, 1, c); else { R(X - hw, Y + dy, w, 1, c); R(X + hw - w + 1, Y + dy, w, 1, c); } } }
/* eight plates of a ward standing round a hero: straight pieces only, the upper left ones lit */
function ltPlates(X, Y, rx, ry, ph, C, n) { const K = '#2a1204'; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 8; i++) { if (n && !(n >> i & 1)) continue; const a = (i + ph) * PI / 4, cs = cos(a), sn = sin(a), px = round(X + cs * rx), py = round(Y + sn * ry), c = cs + sn < -0.3 ? C[2] : cs + sn < 0.6 ? C[1] : C[0];
    if (abs(cs) > 0.92) { if (!pass) R(px - 1, py - 4, 4, 9, K); else { R(px, py - 3, 2, 7, c); R(px + (cs > 0 ? 0 : 1), py - 2, 1, 5, C[2]); } } else if (abs(sn) > 0.92) { if (!pass) R(px - 4, py - 1, 9, 4, K); else { R(px - 3, py, 7, 2, c); R(px - 2, py + (sn > 0 ? 0 : 1), 5, 1, C[2]); } }
    else { const sx = cs > 0 ? 1 : -1, sy = sn > 0 ? 1 : -1; for (let k = -1; k <= 1; k++) { if (!pass) R(px - k * sx - 1, py + k * sy - 1, 4, 4, K); else R(px - k * sx, py + k * sy, 2, 2, c); } } } }
/* the ward as it stands on a hero: two bowed blades of light, left and right, with a bright bead running down each */
function ltWard(X, Y, C, tq) { const K = '#2a1204'; for (let pass = 0; pass < 2; pass++) for (let dy = -13; dy <= 13; dy++) { const bow = round(sqrt(max(0, 1 - (dy / 14) ** 2)) * 5), bead = ((dy + 13 + tq * 3) % 27) < 3; for (const sd of [-1, 1]) { const x = X + sd * (11 + bow) - (sd < 0 ? 1 : 0); if (!pass) R(x - 1, Y + dy - 1, 4, 3, K); else { R(x, Y + dy, 2, 1, bead ? '#ffffff' : dy < -4 ? C[2] : dy < 6 ? C[1] : C[0]); if (!bead && sd < 0 && dy < 6) R(x, Y + dy, 1, 1, C[2]); } } }
  for (const sd of [-1, 1]) { R(X + sd * 11 - 1, Y - 16, 3, 3, K); R(X + sd * 11, Y - 15, 1, 1, C[2]); R(X + sd * 11 - 1, Y + 14, 3, 3, K); R(X + sd * 11, Y + 15, 1, 1, C[0]); } }
const LRUNE = [[0, 0, 1, 5], [1, 1, 1, 1], [2, 2, 1, 1], [-1, 2, 1, 1], [-2, 3, 1, 1]];
function ltFxDraw(f, cx) {
  const a = f.t - (f.dl || 0); if (a < 0) return; const u = clamp(a / f.d, 0, 0.999), h = f.h, X = round((h ? h.x : f.x) - cx), Y = round(h && f.k !== 'rune' ? h.y + (f.k === 'rise' || f.k === 'ring' || f.k === 'gust' || f.k === 'hone' ? 0 : -20) : f.y), C = f.c || ['#8a8474', '#d8d0b8', '#ffffff'];
  if (f.k === 'beam') { const st = floor(u * 4), fy = round(f.y), top = fy - [70, 54, 34, 16][st]; R(X - 1, top, 3, fy - top, st < 1 ? C[2] : st < 3 ? C[1] : C[0]); if (st < 2) R(X, top, 1, fy - top, '#ffffff'); if (st < 2) { R(X - 5 + st * 2, fy, 11 - st * 4, 1, '#ffffff'); R(X, fy - 4 + st * 2, 1, 9 - st * 4, '#ffffff'); } }
  else if (f.k === 'ring') { const st = floor(u * 5), r = round([7, 13, 18, 22, 25][st] * (f.R || 1)); ltEll(X, Y - 1, r, max(1, round(r * 0.24)), st < 2 ? 2 : 1, st < 1 ? '#ffffff' : st < 3 ? C[2] : C[1], st < 1 ? C[2] : st < 3 ? C[1] : C[0]); }
  else if (f.k === 'rise') { for (let i = 0; i < (f.n || 6); i++) { const ph = hash(i, 91) * 0.35, v = (u - ph) / (1 - ph); if (v < 0 || v > 1) continue; const px = X + round((hash(i, 92) - 0.5) * 26), py = Y - 2 - round(v * (26 + hash(i, 93) * 16)), ln = 3 + (i % 3); if (v > 0.75 && i % 2) continue; R(px, py, 1, ln, v > 0.6 ? C[0] : C[1]); R(px, py - 2, 1, 2, v > 0.6 ? C[1] : C[2]); } }
  else if (f.k === 'rune') { const st = floor(u * 5), c = st < 1 ? '#ffffff' : st < 3 ? C[2] : st < 4 ? C[1] : C[0], yy = Y - st; for (const [dx, dy, w, hh] of LRUNE) { R(X + dx * 2 - 1, yy + dy * 2 - 1, w * 2 + 2, hh * 2 + 2, '#1a0806'); } for (const [dx, dy, w, hh] of LRUNE) R(X + dx * 2, yy + dy * 2, w * 2, hh * 2, c); if (st < 2) { R(X - 8, yy + 4, 4, 1, C[2]); R(X + 6, yy + 4, 4, 1, C[2]); } }
  else if (f.k === 'hone') { const tp = h && h.tp, ok = tp && tp[0] === tp[0] && abs(tp[0] - h.x) < 120, x0 = X + (h ? h.face * 6 : 0), y0 = Y - 22, x1 = ok ? round(tp[0] - cx) : X + (h ? h.face * 26 : 20), y1 = ok ? round(tp[1]) : Y - 34, st = floor(u * 4);
    if (st < 3) { const q0 = st / 3, q1 = (st + 1.4) / 3; line(g, x0 + (x1 - x0) * q0, y0 + (y1 - y0) * q0, x0 + (x1 - x0) * min(1, q1), y0 + (y1 - y0) * min(1, q1), st ? C[1] : '#ffffff', 1); }
    const n = [2, 4, 3, 1][st]; R(x1 - n, y1, n * 2 + 1, 1, '#ffffff'); R(x1, y1 - n, 1, n * 2 + 1, '#ffffff'); if (st === 1) { R(x1 - 2, y1 - 2, 1, 1, C[1]); R(x1 + 2, y1 - 2, 1, 1, C[1]); R(x1 - 2, y1 + 2, 1, 1, C[1]); R(x1 + 2, y1 + 2, 1, 1, C[1]); } }
  else if (f.k === 'sigil') { const st = floor(u * 5), r = [30, 24, 19, 15, 15][st]; ltPlates(X, Y, r, round(r * 1.2), 0, st === 3 ? ['#ffffff', '#ffffff', '#ffffff'] : [C[2], C[1], C[0]]); }
  else if (f.k === 'break') { const st = floor(u * 4), r = [17, 23, 29, 34][st]; ltPlates(X, Y, r, round(r * 1.2), st * 0.3, st < 1 ? ['#ffffff', '#ffffff', '#ffffff'] : [C[2], C[1], C[0]], st < 2 ? 255 : st < 3 ? 0xdb : 0x55); }
  else if (f.k === 'fade') { const st = floor(u * 3); for (let i = 0; i < 4 - st; i++) { const px = X + round((hash(i, 71) - 0.5) * 22), py = Y - round(u * 10) + round((hash(i, 72) - 0.5) * 30); R(px, py, 1, 2 - (st > 1 ? 1 : 0), st ? C[0] : C[1]); } }
  else if (f.k === 'gust') { const d = h ? -h.face : -1, st = floor(u * 4); for (let i = 0; i < 5; i++) { const ln = [14, 10, 6, 3][st] + (i % 2) * 3, px = X + d * (6 + st * 7 + (i % 3) * 3), py = Y - 5 - i * 7; R(d > 0 ? px : px - ln, py, ln, 1, st < 1 ? '#ffffff' : st < 3 ? C[2] : C[1]); if (st < 2) R(d > 0 ? px + ln : px - ln - 2, py, 2, 1, C[0]); } }
  else if (f.k === 'glint') { const n = [1, 3, 2, 1][floor(u * 4)]; R(X - n, round(f.y), n * 2 + 1, 1, '#ffffff'); R(X, round(f.y) - n, 1, n * 2 + 1, '#ffffff'); }
  else if (f.k === 'land') { const st = floor(u * 3), d = 2 + st * 2 + (f.big ? 1 : 0), c = T && T.ramp ? T.ramp[5 + (st ? 0 : 1)] : '#8a8474'; R(X - d - 1, round(f.y) - 1 - st, 2, 2 - (st > 1 ? 1 : 0), c); R(X + d, round(f.y) - 1 - st, 2, 2 - (st > 1 ? 1 : 0), c); if (f.big && st < 2) { R(X - d - 3, round(f.y) - 1, 1, 1, c); R(X + d + 3, round(f.y) - 1, 1, 1, c); } }
  else if (typeof ltFxDraw2 === 'function') ltFxDraw2(f, cx, X, Y, u, C);
}
/* a pick-up on the ground: a stepped glow that breathes in two sizes, the sprite bobbing by whole pixels, a glint now and then */
function ltDrawPk(q, cx) {
  const D = LPK[q.k], X = round(q.x - cx), sp = ltPkSpr(q.k); if (X < -30 || X > W + 30) return;
  if (q.s === 1 && q.life < 3.2 && floor(time * (q.life < 1.2 ? 16 : 8)) % 2) return;
  const ph = hash(round(q.x), 5) * 4, bob = q.s === 1 ? [0, -1, -2, -1][floor(time * 3 + ph) % 4] : 0, by = round(q.y) - 3 + bob, sx = X - (sp.width >> 1), sy = by - sp.height + 1;
  if (q.s === 2) { if (q.ct < 0.09) g.drawImage(sp, sx, round(q.y) - (sp.height >> 1)); else { const n = q.ct < 0.13 ? 3 : 1, Yc = round(q.y); R(X - n, Yc, n * 2 + 1, 1, '#ffffff'); R(X, Yc - n, 1, n * 2 + 1, '#ffffff'); R(X - 1, Yc - 1, 3, 3, D.c[2]); R(X, Yc, 1, 1, '#ffffff'); } return; }
  if (q.s === 1) { R(X - 4, round(q.y), 9, 1, 'rgba(5,3,8,0.55)'); R(X - 2, round(q.y) + 1, 5, 1, 'rgba(5,3,8,0.4)'); }
  glow(X, by - (sp.height >> 1), floor(time * 2.5 + ph) % 2 ? 13 : 11, D.gl, q.s === 1 ? 0.5 : 0.3);
  g.drawImage(sp, sx, sy);
  if (q.k === 'glod') { const tq = floor(time * 12); for (let i = -2; i <= 2; i++) { const hh = 4 + ((tq + i * 3 + 9) % 3) - abs(i) * 2; if (hh > 0) { R(sx + 6 + i, sy + 7 - hh, 1, hh, i ? '#ff7a3a' : '#ffe6ae'); R(sx + 6 + i, sy + 6 - hh, 1, 1, '#c8280e'); } } }
  if (q.s === 1) { const gp = (time * 0.6 + ph) % 1; if (gp < 0.09) { const n = gp < 0.03 ? 1 : gp < 0.06 ? 2 : 1; R(sx + 2 - n, sy + 3, n * 2 + 1, 1, '#ffffff'); R(sx + 2, sy + 3 - n, 1, n * 2 + 1, '#ffffff'); } }
  /* two players: a small pennant in the owner's colour says whose it is */
  if (q.o >= 0 && heroes.length > 1) { const h = heroes[q.o], c = h && h.id ? ['#7a5a20', '#ffd870'] : ['#5a1470', '#e02a6a'], py = sy - 8; R(X - 3, py - 1, 7, 7, '#050308'); R(X - 2, py, 5, 4, c[0]); R(X - 2, py, 5, 1, c[1]); R(X - 1, py + 4, 3, 1, c[0]); if (typeof hfText === 'function') hfText(HF3, q.o ? '2' : '1', X, py, '#ffffff', 1, 3); }
}
/* what a buff looks like on the hero who carries it */
function ltDrawHeroFx(h, cx) {
  if (h.st === 'dead') return; const X = round(h.x - cx), Y = round(h.y), tq = floor(time * 8);
  if (h.lbW > 0 && !(h.lbW < 4 && tq % 2)) { const C = LPK.vard.c; ltWard(X, Y - 21, C, tq); }
  if (h.lbH > 0 && !(h.lbH < 3 && tq % 2)) { const C = LPK.hast.c, d = -h.face, mv = abs(h.vx) > 30; for (let i = 0; i < 2; i++) { const ph = (tq + i * 3) % 6, px = X + d * (5 + ph * 2), py = Y - 2 - i * 3; R(d > 0 ? px : px - 4 + ph / 2 | 0, py, max(1, 4 - (ph >> 1)), 1, ph < 2 ? C[2] : C[1]); } if (mv) for (let i = 0; i < 3; i++) { const ln = 9 - ((tq + i) % 3) * 3, px = X + d * (9 + ((tq + i * 2) % 4) * 3), py = Y - 12 - i * 9; R(d > 0 ? px : px - ln, py, ln, 1, i === 1 ? C[2] : C[1]); } }
  if (h.lbD > 0 && !(h.lbD < 3 && tq % 2)) { const tp = h.tp; if (tp && tp[0] === tp[0] && abs(tp[0] - h.x) < 140) { const px = round(tp[0] - cx), py = round(tp[1]), n = [1, 2, 3, 2][tq % 4]; R(px - n, py, n * 2 + 1, 1, '#ffd27a'); R(px, py - n, 1, n * 2 + 1, '#ffd27a'); R(px, py, 1, 1, '#ffffff'); } }
  if (typeof ltDrawHeroFx2 === 'function') ltDrawHeroFx2(h, cx, X, Y, tq);
}
/* guest: where a drop is shown glides toward where the host says it is; kept per drop number, beside the game's own data */
function ltEase() { if (ltHost()) return null; const now = performance.now(), dt = clamp((now - (LT.eT || now)) / 1000, 0, 0.1), M = LT.eM || (LT.eM = new Map()), sv = [], k = min(1, dt * 20); LT.eT = now; LT.eN = (LT.eN | 0) + 1;
  for (const q of LTG) { if (!q || q.type === 'zn' || typeof q.x !== 'number') continue; const key = q.type + q.id; let D = M.get(key); if (!D || hypot(q.x - D.x, q.y - D.y) > 140) M.set(key, D = { x: q.x, y: q.y }); else { D.x += (q.x - D.x) * k; D.y += (q.y - D.y) * k; if (abs(q.x - D.x) < 0.5) D.x = q.x; if (abs(q.y - D.y) < 0.5) D.y = q.y; } D.n = LT.eN; sv.push(q, q.x, q.y); q.x = D.x; q.y = D.y; }
  if (M.size > LTG.length + 8) for (const [key, D] of M) if (D.n !== LT.eN) M.delete(key); return sv; }
function ltDrawWorld(cx) { let sv = null; try { sv = ltEase(); } catch (e) { ltErr(e); } try { ltDrawWorld2(cx); } finally { if (sv) for (let i = 0; i < sv.length; i += 3) { sv[i].x = sv[i + 1]; sv[i].y = sv[i + 2]; } } }
function ltDrawWorld2(cx) {
  const sm = g.imageSmoothingEnabled, pm = PM, wh = WH; PM = null; WH = false; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  try {
    for (const q of LTG) if (q && q.type === 'zn' && typeof ltDrawZone === 'function') ltDrawZone(q, cx);
    LT.pl = []; for (const q of LTG) if (q && q.type === 'it' && typeof ltDrawItem === 'function') ltDrawItem(q, cx);
    for (const q of LTG) if (q && q.type === 'pk' && LPK[q.k]) ltDrawPk(q, cx);
    if (state === 'play') for (const h of heroes) ltDrawHeroFx(h, cx);
    for (const f of LT.fx) ltFxDraw(f, cx);
    if (typeof ltDrawPlates === 'function') ltDrawPlates();
  } finally { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; PM = pm; WH = wh; }
}
if (typeof drawFrontFx === 'function') { const f0 = drawFrontFx; drawFrontFx = function (cx) { f0.apply(this, arguments); try { if (state === 'play') ltDrawWorld(cx); } catch (e) { ltErr(e); } }; }

/* ---------- the status display: a socket per running buff under that hero's bar, its rim draining clockwise ---------- */
function ltRim(x, y, s, u, c0, c1) { const n = (s - 1) * 4, lit = round(n * clamp(u, 0, 1)); for (let i = 0; i < n; i++) { const k = (i + (s >> 1)) % n, e = s - 1, px = k < e ? k : k < 2 * e ? e : k < 3 * e ? 3 * e - k : 0, py = k < e ? 0 : k < 2 * e ? k - e : k < 3 * e ? e : 4 * e - k; g.fillStyle = i < lit ? c1 : c0; g.fillRect(x + px, y + py, 1, 1); } }
function ltHudBuffs(h, i) {
  const sl = ltSlot(h), right = sl === 1, y = 5 + (typeof HUDH === 'number' ? HUDH : 42) + 3; let n = 0;
  const list = LBUF.map(([f, k]) => [h[f], h[f + 'm'], k]); if (typeof ltHudBuffs2 === 'function') ltHudBuffs2(h, list);
  for (const [v, m, k, cnt] of list) { if (!(v > 0)) continue; const D = LPK[k] || LBX[k], x = right ? W - 34 - 17 - n * 19 : 34 + n * 19, sp = D.spr ? D.spr() : ltPkSpr(k), low = v < 3 && floor(time * 8) % 2; n++;
    g.fillStyle = '#050308'; g.fillRect(x - 1, y - 1, 19, 19); g.fillStyle = '#14121c'; g.fillRect(x + 1, y + 1, 15, 15); g.fillStyle = '#0c0a12'; g.fillRect(x + 2, y + 2, 13, 13); g.fillStyle = '#1c1a26'; g.fillRect(x + 2, y + 14, 13, 1);
    ltRim(x, y, 17, v / (m || v), '#383646', low ? '#ffffff' : D.c[1]); g.fillStyle = D.c[2]; g.fillRect(x + 8, y, 1, 1);
    g.drawImage(sp, x + 8 - (sp.width >> 1), y + 8 - (sp.height >> 1));
    if (cnt > 1 && typeof hfText === 'function') hfText(HF3, String(cnt), x + 15, y + 11, '#ffffff', 2, 0); }
}
if (typeof drawHud === 'function') { const d0 = drawHud; drawHud = function () { d0.apply(this, arguments); try { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = 1; for (let i = 0; i < heroes.length; i++) if (heroes[i] && heroes[i].st !== 'dead') ltHudBuffs(heroes[i], i); g.imageSmoothingEnabled = sm; } catch (e) { ltErr(e); } }; }

/* ====================================================================================================================
   ITEMS AND ARMOUR. Seven slots for each hero (weapon, helm, harness, gauntlets, boots, charm, and the shield for the
   paladin or the hilt for the warrior). Five rarities. An item is plain data:
   { id, s: slot, c: class (0 warrior, 1 paladin, -1 both), r: rarity 0..4, lv, n: name, b: [stat, value], a: [stat, value, stat, value ...] (one flat list of plain values: a list of lists is copied badly between two machines), fx: effect key }
   ==================================================================================================================== */
const LRAR = [{ n: 'VANLIG', c: '#a8a6b8', d: '#5e5c78', l: '#e6e4f0', rgb: '168,166,184' }, { n: 'OVANLIG', c: '#5fd06a', d: '#1e7a3a', l: '#c8ffc0', rgb: '95,208,106' }, { n: 'SÄLLSYNT', c: '#4aa0ff', d: '#1c4aa8', l: '#c0e4ff', rgb: '74,160,255' },
  { n: 'EPISK', c: '#b862ff', d: '#5a1ea0', l: '#ecc8ff', rgb: '184,98,255' }, { n: 'LEGENDARISK', c: '#ffb428', d: '#a85a08', l: '#fff0b0', rgb: '255,180,40' }];
const LSLOT = ['VAPEN', 'HJÄLM', 'HARNESK', 'HANDSKAR', 'STÖVLAR', 'AMULETT', ['FÄSTE', 'SKÖLD']], LBAG = 24;
const ltSlotName = (s, cls) => Array.isArray(LSLOT[s]) ? LSLOT[s][cls ? 1 : 0] : LSLOT[s];
/* b: size of a roll at item level 1, common; p: shown as per cent */
const LSTAT = { str: { n: 'STYRKA', b: 0.6 }, dex: { n: 'SMIDIGHET', b: 0.6 }, vit: { n: 'LIVSKRAFT', b: 0.7 }, ene: { n: 'ENERGI', b: 0.7 }, dmg: { n: 'SKADA', b: 4, p: 1 }, hp: { n: 'HÄLSA', b: 9 }, rune: { n: 'RUNLADDNING', b: 7, p: 1 },
  crit: { n: 'KRITISK TRÄFF', b: 3, p: 1 }, arm: { n: 'PANSAR', b: 3, p: 1 }, spd: { n: 'FART', b: 3, p: 1 }, atk: { n: 'HUGGTAKT', b: 4, p: 1 }, ls: { n: 'LIV PER DRÅP', b: 1 } };
const LBASE = [['dmg', 6], ['hp', 12], ['arm', 4], ['atk', 4], ['spd', 3], ['rune', 8], [['crit', 4], ['arm', 4]]], LRM = [1, 1.15, 1.35, 1.6, 1.9];
const LNOUN = [[['SLAGSVÄRD', 'BÖDELSKLINGA', 'ASKKLINGA'], ['KITTELHJÄLM', 'GRAVHJÄLM', 'VARGHJÄLM'], ['RINGBRYNJA', 'JÄRNHARNESK', 'ASKPANSAR'], ['STRIDSHANDSKAR', 'JÄRNNÄVAR'], ['RYTTARSTÖVLAR', 'JÄRNSKOR'], ['BENAMULETT', 'RUNSTEN', 'SOTRING'], ['LÄDERFÄSTE', 'KEDJEFÄSTE', 'BENFÄSTE']],
  [['STRIDSHAMMARE', 'KLOCKHAMMARE', 'DOMSHAMMARE'], ['TUNNHJÄLM', 'KORSHJÄLM', 'EDSHJÄLM'], ['PLÅTHARNESK', 'VAKTPANSAR', 'LJUSBRYNJA'], ['PLÅTHANDSKAR', 'EDSNÄVAR'], ['PLÅTSKOR', 'PILGRIMSSKOR'], ['RELIK', 'BÖNERING', 'LJUSKORS'], ['TORNSKÖLD', 'VAKTSKÖLD', 'GRYNINGSSKÖLD']]];
const LGEN = { str: 'BJÖRNENS', dex: 'VARGENS', vit: 'OXENS', ene: 'SIARENS', dmg: 'BÖDELNS', hp: 'VÄKTARENS', rune: 'RISTARENS', crit: 'KORPENS', arm: 'SMEDENS', spd: 'STORMENS', atk: 'JÄGARENS', ls: 'IGELNS' };
/* special effects: e = may roll on an epic; the rest belong to one legendary each */
const LFX = {
  runrist: { e: 1, n: 'RUNRISTAD', t: 'BRYNSTEN, SIGILL OCH FJÄDER VARAR HALVA TIDEN LÄNGRE' },
  tagg: { e: 1, n: 'TAGGAD', t: 'DEN SOM SLÅR DIG TAR SJÄLV SKADA' },
  torst: { e: 1, n: 'BLODTÖRST', t: 'VARJE DRÅP LÄKER 5 LIV' },
  gnista: { e: 1, n: 'GNISTREGN', t: 'VAR FEMTE TRÄFF SLÅR GNISTOR SOM SKADAR ALLA INTILL' },
  askbrand: { t: 'TUNGA HUGG LÄMNAR BRINNANDE MARK SOM SVEDER FIENDER' },
  blodsrus: { t: 'VARJE DRÅP GER 5% SKADA I 6 SEKUNDER, UPP TILL FEM GÅNGER' },
  glodhjarta: { t: 'UNDER EN TREDJEDEL LIV: 30% MER SKADA OCH EN GLÖD SOM BRÄNNER ALLA NÄRA' },
  eko: { t: 'VAR FJÄRDE TRÄFF EKAR: HUGGET FALLER EN GÅNG TILL' },
  gryning: { t: 'EN BLOCKERING SLÄPPER EN RING AV LJUS SOM SKADAR FIENDER OCH LÄKER DIG' },
  klockslag: { t: 'TUNGA SLAG RINGER: ALLA FIENDER RUNT MÅLET TAR EN DEL AV SLAGET' },
  edskrona: { t: 'UNDER EN TREDJEDEL LIV: EN PELARE AV LJUS LÄKER DIG OCH KASTAR FIENDER BAKÅT. EN GÅNG PER 45 SEKUNDER' },
  pilgrim: { t: 'DÄR EN RULLNING SLUTAR VIGS MARKEN I 4 SEKUNDER' },
  skarva: { t: 'ALLT DU PLOCKAR UPP RINGER I KLÄPPEN: RUNKRAFT, OCH FIENDER NÄRA VACKLAR' },
  ring: { t: 'RUNVREDEN LÄKER 30% LIV NÄR DEN VÄCKS OCH VARAR 3 SEKUNDER LÄNGRE' } };
/* the legendaries: hand-made, one effect each. c: class, s: slot, a: stats at item level 1 (scaled like any roll) */
const LLEG = [
  { u: 'askbrand', c: 0, s: 0, n: 'ASKBRAND', a: [['str', 1.2], ['crit', 4]] }, { u: 'blodsrus', c: 0, s: 3, n: 'BÖDELSGREPPET', a: [['dmg', 5], ['ls', 1.5]] },
  { u: 'glodhjarta', c: 0, s: 2, n: 'GLÖDHJÄRTAT', a: [['hp', 14], ['str', 1]] }, { u: 'eko', c: 0, s: 6, n: 'ÅTERKLANGEN', a: [['atk', 5], ['dmg', 4]] },
  { u: 'gryning', c: 1, s: 6, n: 'GRYNINGSVALLEN', a: [['hp', 14], ['vit', 1]] }, { u: 'klockslag', c: 1, s: 0, n: 'KLOCKSLAGET', a: [['str', 1.2], ['rune', 8]] },
  { u: 'edskrona', c: 1, s: 1, n: 'EDSKRONAN', a: [['vit', 1.2], ['arm', 3]] }, { u: 'pilgrim', c: 1, s: 4, n: 'PILGRIMSSTEGEN', a: [['dex', 1], ['hp', 10]] },
  { u: 'skarva', c: -1, s: 5, n: 'KLÄPPENS SKÄRVA', a: [['ene', 1.2], ['dmg', 4]] }, { u: 'ring', c: -1, s: 5, n: 'DEN RÖDA RINGEN', a: [['vit', 1], ['crit', 3]] }];
/* per cent: the small font's own sign is three pixels wide and reads as a stroke at 1x. The loot screens write theirs with a glyph of
   their own (two dots and a stroke, five wide), kept under a private character so nobody else's text changes */
const LPC = '\u066a';
try { for (const [f, w, rows] of [[HF3, 5, [0x11, 0x02, 0x04, 0x08, 0x11]], [HF5, 5, [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13]]]) if (f && !f.g[LPC]) { f.g[LPC] = { w, rows, acc: 0, i: f.list.length }; f.list.push(f.g[LPC]); f.cw = max(f.cw, w + 2); f.cache = [new Map(), new Map(), new Map(), new Map()]; } } catch (e) { }

function ltPg(h) { const p = h.pg; if (!p) return null; if (!Array.isArray(p.bag)) p.bag = []; if (!Array.isArray(p.eq) || p.eq.length !== 7) p.eq = [null, null, null, null, null, null, null]; if (typeof p.lp !== 'number') { p.lp = 0; p.lg = 0; p.lid = 1; } if (typeof p.la !== 'number') p.la = 0; return p; }
const ltRoll = (key, lv, r, k) => { const v = LSTAT[key].b * (k || 1) * (1 + (lv - 1) * 0.28) * LRM[r] * rnd(0.85, 1.15); return max(1, round(v)); };
/* host: make one item for this hero. Higher rarity: more lines and bigger rolls; an epic carries one effect; a legendary is one of the named ones */
/* every item in the game has its own number: one counter, kept by the host in the saved progress of both heroes (so it is sent and it survives) */
function ltItemId() { let n = 1; for (const p of PROG) if (p && p.lid > n) n = p.lid | 0; for (const p of PROG) if (p) p.lid = n + 1; return n; }
/* host, at each act start and before any request is answered by id: two items with one number (older saves, older builds) get new ones */
function ltIdFix() { if (!ltHost()) return 0; const seen = new Set(); let n = 0; const one = it => { if (!it || typeof it !== 'object') return; if (!(it.id > 0) || seen.has(it.id)) { let id = ltItemId(); while (seen.has(id)) id = ltItemId(); it.id = id; n++; } seen.add(it.id); };
  let top = 0; for (const p of PROG) if (p) for (const L2 of [p.eq, p.bag]) if (Array.isArray(L2)) for (const it of L2) if (it && it.id > top) top = it.id; for (const q of LTG) if (q && q.it && q.it.id > top) top = q.it.id; for (const p of PROG) if (p && !(p.lid > top)) p.lid = top + 1;
  for (const p of PROG) if (p) for (const L2 of [p.eq, p.bag]) if (Array.isArray(L2)) L2.forEach(one); for (const q of LTG) if (q && q.type === 'it') one(q.it); return n; }
function ltMakeItem(h, r, lv) {
  const p = ltPg(h), cls = h.id ? 1 : 0; lv = max(1, lv | 0);
  if (r >= 4) { const own = new Set(); for (const it of p.bag.concat(p.eq)) if (it && it.fx) own.add(it.fx); let pool = LLEG.filter(q => (q.c < 0 || q.c === cls) && !own.has(q.u)); if (!pool.length) pool = LLEG.filter(q => q.c < 0 || q.c === cls);
    const q = pool[floor(random() * pool.length)], B = LBASE[q.s], b = Array.isArray(B[0]) ? B[cls] : B; p.lg++; p.lp = 0;
    return { id: ltItemId(), s: q.s, c: q.c, r: 4, lv, n: q.n, b: [b[0], ltRoll(b[0], lv, 4, b[1] / LSTAT[b[0]].b)], a: q.a.flatMap(([k, v]) => [k, ltRoll(k, lv, 4, v / LSTAT[k].b)]), fx: q.u }; }
  /* a slot the hero has nothing in yet is favoured, so the first finds fill the doll */
  let s = floor(random() * 7); { const empty = []; for (let i = 0; i < 7; i++) if (!p.eq[i] && !p.bag.some(it => it && it.s === i)) empty.push(i); if (empty.length && random() < 0.7) s = empty[floor(random() * empty.length)]; }
  const B = LBASE[s], b = Array.isArray(B[0]) ? B[cls] : B, keys = Object.keys(LSTAT).filter(k => k !== b[0]), a = [];
  for (let i = 0; i < [0, 1, 2, 3][r]; i++) { const k = keys.splice(floor(random() * keys.length), 1)[0]; a.push(k, ltRoll(k, lv, r)); }
  const N = LNOUN[cls][s], noun = N[min(N.length - 1, floor((lv - 1) / 5 * N.length + random() * 0.6))], fx = r === 3 ? Object.keys(LFX).filter(k => LFX[k].e)[floor(random() * 4)] : '';
  return { id: ltItemId(), s, c: s === 5 ? -1 : cls, r, lv, n: (a.length ? LGEN[a[0]] + ' ' : '') + noun, b: [b[0], ltRoll(b[0], lv, r, b[1] / LSTAT[b[0]].b)], a, fx };
}
/* an item's extra lines as pairs */
function ltAff(it) { const a = it && it.a, o = []; if (Array.isArray(a)) for (let i = 0; i + 1 < a.length; i += 2) if (LSTAT[a[i]]) o.push([a[i], +a[i + 1] || 0]); return o; }
function ltItemSum(it, S) { if (!it || !Array.isArray(it.b) || !LSTAT[it.b[0]]) return S; S[it.b[0]] = (S[it.b[0]] || 0) + (+it.b[1] || 0); for (const [k, v] of ltAff(it)) S[k] = (S[k] || 0) + v; return S; }
function ltHasFx(h, k) { const p = h && h.pg; if (!p || !Array.isArray(p.eq)) return false; for (const it of p.eq) if (it && it.fx === k) return true; return false; }
/* equipment enters the hero's numbers right after attributes and talents (applyStats is wrapped above) */
function ltGear(h) {
  const p = h.pg; if (!p || !Array.isArray(p.eq)) { h.lArm = h.lCrit = h.lRune = h.lLs = 0; return; } const S = {}; for (const it of p.eq) ltItemSum(it, S); const v = k => S[k] || 0;
  h.dmgM += v('str') * 0.06 + v('dmg') / 100; h.spdM += v('dex') * 0.02 + v('spd') / 100; h.atkM += v('dex') * 0.03 + v('atk') / 100; h.rollM = max(0.4, h.rollM - v('dex') * 0.04);
  h.mhp += v('vit') * 12 + v('hp'); h.mmana += v('ene') * 12; h.regM += v('ene') * 0.1; h.lArm = min(0.6, v('arm') / 100); h.lCrit = min(0.6, v('crit') / 100); h.lRune = v('rune') / 100; h.lLs = v('ls');
  h.mhp += p.la | 0; /* ash of offered epics and legendaries: health for good */
  if (h.lbK > 0) h.dmgM += 0.05 * min(5, h.lbK); if (h.lGh > 0) h.dmgM += 0.3;
}

/* ---------- drops: every hero gets their own, rolled for their own class ---------- */
const LTAB = { kill: [56, 32, 10, 1.7, 0.3], clear: [28, 40, 23, 7.5, 1.5], elite: [0, 50, 34, 13, 3], boss: [0, 0, 58, 32, 10] };
function ltRarRoll(h, src) { const p = ltPg(h), T2 = LTAB[src].slice(); T2[4] += min(12, p.lp * 0.12); if (src === 'boss' && !p.lg && act >= 2) return 4; let s = 0; for (const v of T2) s += v; let r = random() * s; for (let i = 0; i < 5; i++) { r -= T2[i]; if (r < 0) return i; } return 1; }
function ltDropItem(it, x, y, o) { o = o || {}; const q = { type: 'it', id: LT.did = (LT.did | 0) % 1000000 + 1, x: ltClampX(x), y: min(y, GY - 4), vx: o.vx || 0, vy: o.vy ?? -170, t: 0, s: 0, b: 0, o: o.o ?? -1, to: -1, ct: 0, life: o.life || (it.r >= 2 ? 120 : 60), pl: o.pl ? 1 : 0, r: it.r, nh: o.nh ?? -1, it }; LTG.push(q); return q; }
function ltItemDrops(src, x, y) {
  const A = alive(), two = heroes.length > 1; let n = 0;
  for (const h of A) { const p = ltPg(h); if (!p) continue; if (src === 'kill' && random() > 0.065) continue; if (src === 'clear' && random() > 0.8) continue;
    const r = ltRarRoll(h, src); if (r < 4) p.lp += { kill: 1, clear: 3, elite: 5, boss: 12 }[src];
    const s = ltSlot(h), it = ltMakeItem(h, r, act + 1), ox = (two ? (s ? 20 : -20) : 0) + (src === 'clear' ? -16 : 0); ltDropItem(it, x + ox, y, { o: two ? s : -1, vx: src === 'kill' || src === 'elite' ? rnd(-40, 40) : 0, vy: src === 'clear' ? 0 : -190, pl: src === 'clear' || src === 'boss' }); n++; }
  return n;
}
/* the boss falls: an item of at least blue for every hero, and blood for the road */
if (typeof bossDone === 'function') { const b0 = bossDone; bossDone = function () { const first = T && !T._bossDone; try { if (first && ltHost() && state === 'play' && typeof ACTS !== 'undefined' && act < ACTS.length - 1) { const A = alive(), x = A.length ? A.reduce((a, h) => a + h.x, 0) / A.length : (H0 ? H0.x : 0); ltItemDrops('boss', x + 30, GY - 80); ltDropPk('blod', x - 30, GY - 80, { vy: 0, pl: 1, life: 60 }); } } catch (e) { ltErr(e); } return b0.apply(this, arguments); }; }
const ltCanTake = (h, q) => { const p = ltPg(h), it = q.it; if (!p || !it) return false; if (q.nh === ltSlot(h)) return false; if (it.c >= 0 && it.c !== (h.id ? 1 : 0)) return false; return !p.eq[it.s] || p.bag.length < LBAG; };
/* host: into the bag; a slot that is still bare is filled at once, so a find helps even before the bag is opened */
function ltTake(q, h) { const p = ltPg(h), it = q.it; if (!p.eq[it.s]) { p.eq[it.s] = it; q.au = 1; applyStats(h); } else p.bag.push(it); q.s = 2; q.to = ltSlot(h); q.ct = 0; q.vx = q.vy = 0; }
/* when an act ends, what still lies on the ground and belongs to somebody goes into their bag */
function ltActEnd(fresh) { if (fresh || !ltHost()) return; for (const q of LTG) { if (!q || q.type !== 'it' || q.s === 2 || !q.it) continue; for (const h of heroes) { if (q.o >= 0 && ltSlot(h) !== q.o) continue; q.nh = -1; if (ltCanTake(h, q)) { const p = ltPg(h); if (!p.eq[q.it.s]) p.eq[q.it.s] = q.it; else p.bag.push(q.it); break; } } } }

/* ---------- the bag: equip, take off, drop. Host only; the guest asks (see the net part) ---------- */
function ltDoEquip(h, i) { const p = ltPg(h), it = p.bag[i]; if (!it || h.st === 'dead') return false; if (it.c >= 0 && it.c !== (h.id ? 1 : 0)) return false; const old = p.eq[it.s]; p.eq[it.s] = it; if (old) p.bag[i] = old; else p.bag.splice(i, 1); applyStats(h); return true; }
function ltDoUnequip(h, s) { const p = ltPg(h), it = p.eq[s]; if (!it || p.bag.length >= LBAG) return false; p.eq[s] = null; p.bag.push(it); applyStats(h); return true; }
function ltDoDrop(h, where, i) { const p = ltPg(h); let it; if (where === 'eq') { it = p.eq[i]; if (!it) return false; p.eq[i] = null; applyStats(h); } else { it = p.bag[i]; if (!it) return false; p.bag.splice(i, 1); } ltDropItem(it, h.x + h.face * 18, h.y - 22, { vx: h.face * 50, vy: -120, nh: ltSlot(h), life: 90 }); return true; }
/* ---------- OFFRA: an item is burnt for experience. Grey gives little, gold much; a full bag of greys is about a third of a level in its act.
   An epic or a legendary also leaves ash: 2 or 5 health for good (PROG.la) ---------- */
const LOXP = [1, 2, 4, 8, 16], LOLV = [1, 5, 8, 11, 13], LOASH = [0, 0, 0, 2, 5];
function ltOfferXp(it) { return max(1, round((50 + LOLV[clamp((it.lv | 0) - 1, 0, 4)] * 30) / 72)) * LOXP[clamp(it.r | 0, 0, 4)]; }
/* experience for one hero alone, by the game's own rules of levelling */
function ltXp(h, v) { const p = h.pg; if (!p || !(v > 0)) return; p.xp += v; h.xpPop = 0.6; let n = 0; while (p.xp >= xpNeed(p.lvl) && n++ < 20) { p.xp -= xpNeed(p.lvl); p.lvl++; p.ap += 3; if (Object.keys(p.tal).length + p.tp < 9) p.tp++; levelUp(h); } }
function ltDoOffer(h, where, i) { const p = ltPg(h), L2 = where === 'eq' ? p.eq : p.bag, it = L2[i]; if (!it) return false; if (where === 'eq') p.eq[i] = null; else p.bag.splice(i, 1);
  const xp = ltOfferXp(it), r = clamp(it.r | 0, 0, 4); p.la = (p.la | 0) + LOASH[r]; h.lOfN = ((h.lOfN | 0) + 1) % 1000; h.lOfV = xp; h.lOfR = r; applyStats(h); ltXp(h, xp); return true; }
function ltDoOfferGrey(h) { const p = ltPg(h); let xp = 0; for (let i = p.bag.length - 1; i >= 0; i--) if (p.bag[i] && !(p.bag[i].r > 0)) { xp += ltOfferXp(p.bag[i]); p.bag.splice(i, 1); } if (!xp) return false; h.lOfN = ((h.lOfN | 0) + 1) % 1000; h.lOfV = xp; h.lOfR = 0; ltXp(h, xp); return true; }
const LACTS = ['eq', 'un', 'db', 'de', 'of', 'oe', 'og'], ltInBag = a => a === 'eq' || a === 'db' || a === 'of';
function ltCan(h, a, i) { const p = ltPg(h); if (!p || h.st === 'dead' || !LACTS.includes(a)) return false; if (a === 'og') return p.bag.some(it => it && !(it.r > 0)); const it = ltInBag(a) ? p.bag[i] : p.eq[i]; if (!it) return false; if (a === 'eq') return !(it.c >= 0 && it.c !== (h.id ? 1 : 0)); if (a === 'un') return p.bag.length < LBAG; return true; }
function ltRun(h, a, i) { return a === 'eq' ? ltDoEquip(h, i) : a === 'un' ? ltDoUnequip(h, i) : a === 'db' ? ltDoDrop(h, 'bag', i) : a === 'de' ? ltDoDrop(h, 'eq', i) : a === 'of' ? ltDoOffer(h, 'bag', i) : a === 'oe' ? ltDoOffer(h, 'eq', i) : a === 'og' ? ltDoOfferGrey(h) : false; }
function ltAct(h, a, i) { if (!h || state !== 'play') return false; i = i | 0; if (!ltCan(h, a, i)) return false;
  if (!ltHost()) { const p = ltPg(h), it = a === 'og' ? null : ltInBag(a) ? p.bag[i] : p.eq[i]; try { netSend({ t: 'loot', a, i, id: it ? it.id | 0 : 0 }); } catch (e) { } return true; }
  return ltRun(h, a, i); }
/* host: a request from the guest ({ t: 'loot', a: 'eq' | 'un' | 'db' | 'de' | 'of' | 'oe' | 'og', i: index, id: item id }). The id decides; the index is only where to look first */
function lootMsg(m) { try { if (!m || !ltHost() || state !== 'play' || !heroes[1] || !LACTS.includes(m.a)) return false; const h = heroes[1], p = ltPg(h), L2 = ltInBag(m.a) ? p.bag : p.eq, id = m.id | 0; let i = m.i | 0;
    if (m.a !== 'og' && id && !(L2[i] && L2[i].id === id)) { i = L2.findIndex(it => it && it.id === id); if (i < 0) return false; } if (!ltCan(h, m.a, i)) return false; return ltRun(h, m.a, i); } catch (e) { ltErr(e); return false; } }
/* the name js/net.js calls for a guest's { t: 'loot' } message */
function ltNetMsg(m) { return lootMsg(m); }

/* ---------- what the effects do (host) ---------- */
function ltQuiet(f) { const s = [hs, shake, kickX, kickY, chromaT, flash], h0 = H0; LT.inFx = (LT.inFx | 0) + 1; try { f(); } catch (e) { ltErr(e); } LT.inFx--; H0 = h0; hs = s[0]; shake = s[1]; kickX = s[2]; kickY = s[3]; chromaT = s[4]; flash = s[5]; }
function ltArea(h, x, r, d, skip) { let n = 0; ltQuiet(() => { for (const e of ens.slice()) { if (!e || e.dead || e === skip || e.st === 'spawn' || abs(e.x - x) > r + (e.w || 0)) continue; H0 = h; damage(e, d, sign(e.x - x) || h.face, false); n++; } }); return n; }
if (typeof damage === 'function') { const d0 = damage; damage = function (e, d, dir, heavy) {
    const h = H0, plain = !LT.inFx && h && e && !e.dead && heroes.includes(h); let r0 = 0;
    try { if (plain) { r0 = h.rage; if (h.lCrit > 0 && !critF && random() < h.lCrit) { d *= 1.75; critF = true; } } } catch (x) { ltErr(x); }
    const hp0 = e ? e.hp : 0, res = d0.call(this, e, d, dir, heavy);
    try { if (plain && e.hp < hp0) { H0 = h; if (h.lRune > 0 && h.rage > r0 && !(h.wrath > 0)) h.rage = min(100, h.rage + (h.rage - r0) * h.lRune); if (ltHost()) ltOnHit(h, e, d, dir, heavy); H0 = h; } } catch (x) { ltErr(x); }
    return res; }; }
function ltOnHit(h, e, d, dir, heavy) {
  const p = h.pg; if (!p || !Array.isArray(p.eq)) return; h.lHit = ((h.lHit | 0) + 1) % 1000;
  if (ltHasFx(h, 'gnista') && h.lHit % 5 === 0) { h.lGnN = (h.lGnN | 0) + 1; h.lFxX = round(e.x); h.lFxY = round(e.y - (e.h || 30) * 0.5); ltArea(h, e.x, 42, 1.2 * h.dmgM, null); }
  if (ltHasFx(h, 'eko') && h.lHit % 4 === 0 && !(h.lEk > 0)) { h.lEk = 0.26; h.lEkD = d * 0.6; h.lEkX = round(e.x); }
  if (heavy && ltHasFx(h, 'askbrand') && !LTG.some(q => q && q.type === 'zn' && abs(q.x - e.x) < 20)) LTG.push({ type: 'zn', k: 'burn', x: round(e.x), y: ltFloor(e.x, e.y - 4), t: 0, life: 3.6, tk: 0.3, o: ltSlot(h), r: 28 });
  if (heavy && ltHasFx(h, 'klockslag') && !(h.lKlT > 0)) { h.lKlT = 1.2; h.lKlN = (h.lKlN | 0) + 1; h.lFxX = round(e.x); h.lFxY = round(e.y - (e.h || 30) * 0.5); ltArea(h, e.x, 84, d * 0.4, e); }
}
if (typeof kill === 'function') { const k0 = kill; kill = function (e, dir, heavy) { const h = H0, was = e && e.dead, r = k0.apply(this, arguments);
    try { if (e && !was && e.dead && h && ltHost() && heroes.includes(h) && h.st !== 'dead' && e.type && !e.part) { if (h.lLs > 0) h.hp = min(h.mhp, h.hp + h.lLs); if (ltHasFx(h, 'torst')) { h.hp = min(h.mhp, h.hp + 5); h.lToN = (h.lToN | 0) + 1; h.lFxX = round(e.x); h.lFxY = round(e.y - (e.h || 30) * 0.5); } if (ltHasFx(h, 'blodsrus')) { h.lbK = min(5, (h.lbK | 0) + 1); h.lbKt = h.lbKtm = 6; applyStats(h); } } } catch (x) { ltErr(x); } return r; }; }
/* a blow lands on a hero: armour takes its share; thorns answer; the dawn wall answers a block */
function ltHurt(h, d, dir) {
  if (h.guard > 0 && dir === -h.face) { if (ltHasFx(h, 'gryning')) { h.lGrN = (h.lGrN | 0) + 1; h.hp = min(h.mhp, h.hp + 6); ltArea(h, h.x, 70, 2 * h.dmgM, null); } return; }
  if (has(h, 'varn') && h.wardT <= 0) return;
  if (ltHasFx(h, 'tagg')) { let best = null, bd = 70; for (const e of ens) if (e && !e.dead && e.st !== 'spawn' && abs(e.x - h.x) < bd && abs(e.y - h.y) < 60) { bd = abs(e.x - h.x); best = e; } if (best) { h.lTgN = (h.lTgN | 0) + 1; h.lFxX = round(best.x); h.lFxY = round(best.y - (best.h || 30) * 0.5); ltQuiet(() => { H0 = h; damage(best, 1.5 * h.dmgM, sign(best.x - h.x) || 1, false); }); } }
  return h.lArm > 0 ? d * (1 - h.lArm) : d;
}
if (typeof burstFx === 'function') { const b0 = burstFx; burstFx = function (h) { const r = b0.apply(this, arguments); try { if (h && ltHost() && ltHasFx(h, 'ring')) { h.wrath += 3; h.wrathMax = h.wrath; h.hp = min(h.mhp, h.hp + round(h.mhp * 0.3)); h.lRiN = (h.lRiN | 0) + 1; } } catch (e) { ltErr(e); } return r; }; }
function ltOnPick(h, q) { if (ltHasFx(h, 'skarva')) { h.lSkN = (h.lSkN | 0) + 1; h.rage = min(100, h.rage + 15); for (const e of ens) if (e && !e.dead && e.st !== 'spawn' && e.type !== 'boss' && !e.giant && !e.part && abs(e.x - h.x) < 90 && !(e.inv > 0)) { e.vx = (sign(e.x - h.x) || 1) * 120; e.st = 'hurt'; e.t = 0; } } }
function ltHeroTick(h, dt, host) {
  for (const f of ['lbKt', 'lEdT', 'lPgT', 'lKlT']) if (h[f] > 0) h[f] = max(0, h[f] - dt);
  if (h.lbK > 0 && !(h.lbKt > 0)) { h.lbK = 0; applyStats(h); }
  if (!host || h.st === 'dead') { if (h.st === 'dead' && host) { if (h.lbK) { h.lbK = 0; h.lbKt = 0; } if (h.lGh) { h.lGh = 0; } h.lEk = 0; } return; }
  const low = h.hp < h.mhp * 0.34;
  { const on = low && ltHasFx(h, 'glodhjarta') ? 1 : 0; if ((h.lGh | 0) !== on) { h.lGh = on; h.lGhT = 0.4; applyStats(h); } if (on) { h.lGhT = (h.lGhT || 0) - dt; if (h.lGhT <= 0) { h.lGhT = 1; ltArea(h, h.x, 46, 0.6 * h.dmgM, null); } } }
  if (low && !(h.lEdT > 0) && ltHasFx(h, 'edskrona')) { h.lEdT = h.lEdTm = 45; h.lEdN = (h.lEdN | 0) + 1; h.hp = min(h.mhp, h.hp + round(h.mhp * 0.35)); h.inv = max(h.inv, 0.8); for (const e of ens) if (e && !e.dead && e.st !== 'spawn' && e.type !== 'boss' && !e.giant && !e.part && abs(e.x - h.x) < 90) { e.vx = (sign(e.x - h.x) || 1) * 260; e.st = 'hurt'; e.t = 0; } }
  if (h.lEk > 0) { h.lEk -= dt; if (h.lEk <= 0) { h.lEk = 0; let best = null, bd = 46; for (const e of ens) if (e && !e.dead && e.st !== 'spawn' && abs(e.x - h.lEkX) < bd) { bd = abs(e.x - h.lEkX); best = e; } if (best) { h.lEkN = (h.lEkN | 0) + 1; h.lFxX = round(best.x); h.lFxY = round(best.y - (best.h || 30) * 0.5); ltQuiet(() => { H0 = h; damage(best, h.lEkD || 1, h.face, false); }); } } }
  { const st = h.st, pv = LT.pst.get(h); LT.pst.set(h, st); if (pv === 'roll' && st !== 'roll' && !(h.lPgT > 0) && h.onG && ltHasFx(h, 'pilgrim')) { h.lPgT = 5; if (holyZ.length > 3) holyZ.shift(); holyZ.push({ x: h.x, y: h.y, life: 4, max: 4, r: 38, own: h, tk: 0.55 }); h.lPgN = (h.lPgN | 0) + 1; } }
}
/* burning ground left by Askbrand: bites whoever of the enemy stands in it, twice a second */
function ltZoneTick(q, dt, host) { q.life -= dt; if (!host) return; q.tk -= dt; if (q.tk <= 0) { q.tk = 0.5; const h = heroes[q.o] || heroes[0]; if (h) ltArea(h, q.x, q.r, 0.8 * (h.dmgM || 1), null); } }
LT.pst = new WeakMap();

/* ---------- one function per change, by hero index, for the net code and anyone else (the host runs them; a guest's call becomes a request) ---------- */
function lootRoll(src, x, y) { return ltHost() ? ltItemDrops(src, x, y) : 0; }
function lootPick(i, dropId) { const h = heroes[i], q = LTG.find(o => o && o.id === dropId && o.s < 2); if (!h || !q || !ltHost() || h.st === 'dead') return false; if (q.type === 'it') { if (!ltCanTake(h, q)) return false; ltTake(q, h); } else if (q.type === 'pk') ltCollect(q, h); else return false; return true; }
function lootEquip(i, slot, itemId) { const h = heroes[i]; if (!h) return false; const p = ltPg(h), k = p.bag.findIndex(it => it && it.id === itemId); return k >= 0 ? ltAct(h, 'eq', k) : false; }
function lootUnequip(i, slot) { const h = heroes[i]; return h ? ltAct(h, 'un', slot | 0) : false; }
function lootDrop(i, itemId) { const h = heroes[i]; if (!h) return false; const p = ltPg(h), k = p.bag.findIndex(it => it && it.id === itemId), s = p.eq.findIndex(it => it && it.id === itemId); return k >= 0 ? ltAct(h, 'db', k) : s >= 0 ? ltAct(h, 'de', s) : false; }
function lootUse(i, itemId) { return lootEquip(i, -1, itemId); }
function lootOffer(i, itemId) { const h = heroes[i]; if (!h) return false; const p = ltPg(h), k = p.bag.findIndex(it => it && it.id === itemId), s = p.eq.findIndex(it => it && it.id === itemId); return k >= 0 ? ltAct(h, 'of', k) : s >= 0 ? ltAct(h, 'oe', s) : false; }

/* ---------- item pictures: one 16x16 drawing per slot and class, trimmed in the rarity's three tones ---------- */
const LMET = [['#14121c', '#383646', '#5e5c78', '#a8a6c2'], ['#383646', '#5e5c78', '#a8a6c2', '#e6e4f0']], LACC = [['#5a0810', '#b01420', '#e02a2a'], ['#7a5a20', '#c8963c', '#ffe6a0']], LBONE = ['#8a8474', '#d8d0b8', '#f0e8d0'];
const ltRarC = q => { const R2 = LRAR[clamp((q.it ? q.it.r : q.r) | 0, 0, 4)]; return [R2.d, R2.c, R2.l]; };
const LART = [
  /* weapon */ (P, M, A, R2, cls) => { if (!cls) { for (let i = 0; i < 10; i++) { const bx = 5 + i, by = 10 - i; P(bx, by - 1, 1, 1, M[3]); P(bx, by, 1, 1, M[2]); P(bx + 1, by, 1, 1, M[1]); P(bx + 1, by + 1, 1, 1, M[0]); } P(15, 0, 1, 1, '#ffffff'); P(14, 0, 1, 1, M[3]);
      for (const [gx, gy] of [[2, 8], [3, 9], [6, 12], [7, 13]]) { P(gx, gy, 2, 2, R2[1]); P(gx, gy, 1, 1, R2[2]); } P(4, 10, 2, 2, R2[2]); P(5, 11, 1, 1, R2[0]); P(3, 12, 2, 1, A[1]); P(2, 13, 2, 1, A[0]); P(3, 12, 1, 1, A[2]); P(0, 14, 2, 2, R2[1]); P(0, 14, 1, 1, R2[2]); P(9, 5, 1, 1, '#e02a6a'); P(11, 3, 1, 1, '#e02a6a'); P(10, 5, 1, 1, '#5a1470'); }
    else { P(7, 7, 2, 8, '#5a3418'); P(7, 7, 1, 8, '#8a5a30'); P(7, 10, 2, 1, A[1]); P(7, 13, 2, 1, A[1]); P(6, 15, 4, 1, A[0]); P(6, 15, 1, 1, A[1]);
      P(2, 1, 12, 6, M[2]); P(2, 1, 12, 1, M[3]); P(2, 5, 12, 1, M[1]); P(2, 6, 12, 1, M[0]); P(1, 0, 2, 8, M[1]); P(13, 0, 2, 8, M[1]); P(1, 0, 2, 1, M[3]); P(13, 0, 2, 1, M[2]); P(1, 1, 1, 6, M[2]); P(1, 7, 2, 1, M[0]); P(13, 7, 2, 1, M[0]); P(14, 1, 1, 6, M[0]);
      P(4, 1, 1, 6, A[1]); P(11, 1, 1, 6, A[1]); P(4, 1, 1, 1, A[2]); P(11, 1, 1, 1, A[2]); P(4, 6, 1, 1, A[0]); P(11, 6, 1, 1, A[0]); P(7, 2, 2, 3, R2[1]); P(7, 2, 1, 1, R2[2]); P(8, 4, 1, 1, R2[0]); P(6, 3, 1, 1, R2[0]); P(9, 3, 1, 1, R2[0]); } },
  /* helm */ (P, M, A, R2, cls) => { if (!cls) { P(5, 2, 6, 1, M[2]); P(4, 3, 8, 1, M[2]); P(3, 4, 10, 6, M[1]); P(4, 10, 3, 3, M[1]); P(9, 10, 3, 3, M[1]); P(5, 2, 3, 1, M[3]); P(4, 3, 2, 1, M[3]); P(3, 4, 2, 4, M[2]); P(3, 4, 1, 3, M[3]); P(11, 5, 2, 5, M[0]); P(11, 10, 1, 3, M[0]); P(4, 12, 3, 1, M[0]);
      P(4, 7, 8, 2, '#050308'); P(5, 7, 2, 1, '#e02a2a'); P(9, 7, 2, 1, '#e02a2a'); P(5, 7, 1, 1, '#ff8a7a'); P(3, 6, 10, 1, R2[1]); P(3, 6, 3, 1, R2[2]); P(11, 6, 2, 1, R2[0]); P(7, 7, 2, 5, M[2]); P(7, 7, 1, 5, M[3]); P(7, 0, 2, 2, A[1]); P(8, 0, 3, 1, A[2]); P(10, 1, 2, 1, A[1]); P(11, 2, 1, 2, A[0]); }
    else { P(5, 1, 6, 1, M[2]); P(4, 2, 8, 12, M[2]); P(4, 2, 2, 12, M[3]); P(10, 2, 2, 12, M[1]); P(11, 3, 1, 11, M[0]); P(5, 1, 3, 1, M[3]); P(4, 13, 8, 1, M[0]); P(4, 13, 2, 1, M[1]);
      P(7, 4, 2, 9, A[1]); P(5, 7, 6, 2, A[1]); P(7, 4, 1, 9, A[2]); P(5, 7, 6, 1, A[2]); P(8, 12, 1, 1, A[0]); P(4, 5, 3, 1, '#050308'); P(9, 5, 3, 1, '#050308'); P(5, 10, 1, 1, M[0]); P(5, 12, 1, 1, M[0]); P(10, 10, 1, 1, '#050308'); P(10, 12, 1, 1, '#050308');
      P(4, 2, 8, 1, R2[1]); P(4, 2, 3, 1, R2[2]); P(10, 2, 2, 1, R2[0]); P(7, 1, 2, 1, R2[2]); P(7, 0, 2, 1, R2[1]); } },
  /* harness */ (P, M, A, R2, cls) => { P(1, 2, 5, 4, M[2]); P(10, 2, 5, 4, M[1]); P(1, 2, 5, 1, M[3]); P(10, 2, 5, 1, M[2]); P(1, 5, 5, 1, M[0]); P(10, 5, 5, 1, M[0]); P(14, 3, 1, 3, M[0]); P(1, 3, 1, 2, M[3]);
    P(4, 3, 8, 8, M[1]); P(4, 3, 3, 8, M[2]); P(4, 4, 1, 5, M[3]); P(10, 5, 2, 6, M[0]); P(6, 2, 4, 1, A[0]); P(6, 3, 4, 1, '#050308'); P(5, 11, 6, 2, M[1]); P(5, 11, 2, 2, M[2]); P(9, 11, 2, 2, M[0]); P(4, 10, 8, 1, A[1]); P(4, 10, 3, 1, A[2]); P(10, 10, 2, 1, A[0]); P(5, 13, 6, 1, M[0]); P(5, 13, 2, 1, M[1]);
    P(2, 4, 3, 1, R2[1]); P(2, 4, 1, 1, R2[2]); P(11, 4, 3, 1, R2[0]);
    if (cls) { P(7, 5, 2, 5, A[1]); P(6, 6, 4, 1, A[1]); P(7, 5, 1, 5, A[2]); P(7, 6, 2, 1, R2[2]); } else { P(8, 5, 1, 5, M[0]); P(7, 6, 2, 2, R2[1]); P(7, 6, 1, 1, R2[2]); P(6, 8, 1, 1, M[0]); P(9, 8, 1, 1, '#050308'); } },
  /* gauntlets */ (P, M, A, R2) => { P(4, 1, 9, 4, M[1]); P(4, 1, 9, 1, M[3]); P(4, 2, 2, 3, M[2]); P(11, 2, 2, 3, M[0]); P(4, 4, 9, 1, R2[1]); P(4, 4, 3, 1, R2[2]); P(11, 4, 2, 1, R2[0]); P(5, 5, 7, 5, M[1]); P(5, 5, 2, 5, M[2]); P(10, 6, 2, 4, M[0]); P(5, 9, 7, 1, M[3]); P(10, 9, 2, 1, M[2]);
    for (let k = 0; k < 4; k++) { P(5 + k * 2, 10, 1, k === 3 ? 3 : 4, k < 2 ? M[2] : M[1]); P(5 + k * 2, k === 3 ? 12 : 13, 1, 1, M[0]); } P(3, 6, 2, 4, M[1]); P(3, 6, 1, 3, M[2]); P(3, 9, 2, 1, M[0]); P(6, 2, 1, 1, A[2]); P(9, 2, 1, 1, A[1]); P(7, 6, 2, 2, A[1]); P(7, 6, 1, 1, A[2]); },
  /* boots */ (P, M, A, R2) => { P(5, 1, 6, 9, M[1]); P(5, 1, 2, 9, M[2]); P(5, 3, 1, 6, M[3]); P(10, 2, 1, 8, M[0]); P(4, 1, 8, 2, R2[1]); P(4, 1, 3, 1, R2[2]); P(10, 2, 2, 1, R2[0]); P(5, 10, 7, 1, M[1]); P(5, 10, 2, 1, M[2]);
    P(5, 11, 9, 3, M[1]); P(5, 11, 9, 1, M[2]); P(12, 11, 2, 1, M[3]); P(13, 12, 2, 2, M[2]); P(14, 12, 1, 1, M[3]); P(4, 14, 12, 1, '#1a0806'); P(4, 13, 2, 1, M[0]); P(5, 6, 6, 1, A[1]); P(5, 6, 2, 1, A[2]); P(10, 6, 1, 1, A[0]); P(3, 11, 2, 1, A[1]); P(2, 10, 1, 1, A[2]); P(8, 12, 1, 1, M[0]); },
  /* charm */ (P, M, A, R2, cls) => { const B = cls ? A : LBONE; for (let i = 0; i < 5; i++) { P(3 + i, 1 + i, 1, 1, i % 2 ? M[2] : M[3]); P(12 - i, 1 + i, 1, 1, i % 2 ? M[1] : M[2]); }
    const rows = [[7, 2], [6, 4], [5, 6], [4, 8], [4, 8], [5, 6], [6, 4], [7, 2]]; rows.forEach(([x0, w], j) => { P(x0, 6 + j, w, 1, B[1]); P(x0, 6 + j, 1, 1, j < 4 ? B[2] : B[0]); P(x0 + w - 1, 6 + j, 1, 1, B[0]); if (j > 0 && j < 7) { P(x0 + 1, 6 + j, w - 2, 1, R2[1]); if (j < 4) P(x0 + 1, 6 + j, 1, 1, R2[2]); else P(x0 + w - 2, 6 + j, 1, 1, R2[0]); } });
    P(7, 8, 1, 1, '#ffffff'); P(6, 9, 1, 1, R2[2]); P(9, 10, 2, 1, R2[0]); P(7, 5, 2, 1, B[2]); },
  /* hilt | shield */ (P, M, A, R2, cls) => { if (!cls) { P(7, 0, 2, 3, M[2]); P(7, 0, 1, 3, M[3]); P(2, 3, 12, 2, M[1]); P(2, 3, 12, 1, M[3]); P(1, 2, 2, 4, R2[1]); P(13, 2, 2, 4, R2[1]); P(1, 2, 2, 1, R2[2]); P(13, 2, 1, 1, R2[2]); P(1, 5, 2, 1, R2[0]); P(14, 3, 1, 3, R2[0]);
      for (let y = 5; y < 12; y++) { P(6, y, 4, 1, y % 2 ? A[0] : A[1]); P(6 + ((y - 5) % 4), y, 1, 1, A[2]); } P(5, 12, 6, 3, M[1]); P(6, 15, 4, 1, M[0]); P(5, 12, 6, 1, M[3]); P(5, 13, 1, 2, M[2]); P(10, 13, 1, 2, M[0]); P(7, 13, 2, 1, R2[2]); P(7, 14, 2, 1, R2[1]); }
    else { P(3, 1, 10, 11, M[2]); P(4, 0, 8, 1, M[3]); P(4, 12, 8, 1, M[1]); P(5, 13, 6, 1, M[1]); P(6, 14, 4, 1, M[0]); P(7, 15, 2, 1, M[0]); P(3, 1, 2, 11, M[3]); P(11, 2, 2, 10, M[1]); P(12, 3, 1, 9, M[0]);
      P(5, 2, 6, 10, '#24224a'); P(6, 12, 4, 1, '#24224a'); P(8, 2, 3, 10, '#14122a'); P(8, 12, 2, 1, '#14122a'); P(7, 3, 2, 9, A[1]); P(5, 6, 6, 2, A[1]); P(7, 3, 1, 9, A[2]); P(5, 6, 6, 1, A[2]); P(7, 6, 2, 2, R2[1]); P(7, 6, 1, 1, R2[2]); P(4, 2, 1, 1, A[2]); P(11, 2, 1, 1, A[1]); P(4, 11, 1, 1, A[1]); P(11, 11, 1, 1, A[0]); } }];
function ltItemSpr(it, ghost) { const cls = it.c >= 0 ? it.c : (it.cl | 0), r = clamp(it.r | 0, 0, 4), key = 'it' + it.s + cls + (ghost ? 'g' : r); return ltSpr(key, 16, 16, P => { const G1 = ['#1c1a26', '#24222e', '#2e2c3c', '#383646']; ghost ? LART[it.s](P, G1, G1, G1, cls) : LART[it.s](P, LMET[cls], LACC[cls], [LRAR[r].d, LRAR[r].c, LRAR[r].l], cls); }, ghost ? '#0c0a12' : '#050308'); }
const LPOUCH = () => ltSpr('pouch', 11, 11, P => { P(4, 0, 3, 1, '#c8963c'); P(3, 1, 5, 1, '#8a5a30'); P(4, 2, 3, 1, '#5a3418'); P(2, 3, 7, 1, '#8a5a30'); P(1, 4, 9, 5, '#8a5a30'); P(2, 9, 7, 2, '#5a3418'); P(1, 4, 2, 4, '#c89050'); P(8, 5, 2, 4, '#5a3418'); P(4, 5, 3, 3, '#c8963c'); P(4, 5, 3, 1, '#ffe6a0'); P(5, 6, 1, 1, '#2a1204'); });
Object.assign(LBX, { rus: { c: ['#8a0e16', '#e02a2a', '#ff8a7a'], spr: () => ltItemSpr({ s: 3, c: 0, r: 4 }) }, ed: { c: ['#5e5c78', '#8a8474', '#d8d0b8'], spr: () => ltItemSpr({ s: 1, c: 1, r: 4 }) }, gh: { c: ['#c8280e', '#ff7a3a', '#ffe6ae'], spr: () => ltItemSpr({ s: 2, c: 0, r: 4 }) } });
function ltHudBuffs2(h, list) { if (h.lbK > 0) list.push([h.lbKt, h.lbKtm || 6, 'rus', h.lbK]); if (h.lGh > 0) list.push([9, 9, 'gh']); if (h.lEdT > 0) list.push([h.lEdT, h.lEdTm || 45, 'ed']); }

/* ---------- an item on the ground: a beam in its rarity's colour, taller for the rarer, the name above from blue up ---------- */
function ltBeam(X, Y, r, C, tq) {
  if (r < 1) return; const hgt = [0, 16, 28, 46, 72][r], w = r > 3 ? 5 : r > 1 ? 3 : 1;
  for (let y = 0; y < hgt; y++) { const yy = Y - y, top = hgt - y; if (top < 9 && ((y + (X & 1)) & 1)) continue; if (top < 4 && ((y >> 1) & 1)) continue; const lit = ((y + tq) % 7) === 0;
    if (w === 1) R(X, yy, 1, 1, lit ? C[2] : C[1]); else if (w === 3) { R(X - 1, yy, 3, 1, lit ? C[1] : C[0]); R(X, yy, 1, 1, lit ? '#ffffff' : C[2]); } else { R(X - 2, yy, 5, 1, C[0]); R(X - 1, yy, 3, 1, lit ? C[2] : C[1]); R(X, yy, 1, 1, '#ffffff'); } }
  if (r > 2) for (let i = 0; i < (r > 3 ? 5 : 3); i++) { const ph = (tq * 2 + i * 17) % 48, px = X + (i % 2 ? 1 : -1) * (4 + (i * 3) % 5), py = Y - 4 - ph; if (ph < hgt - 6) { R(px, py, 1, 2, C[2]); if (r > 3 && ph % 12 < 4) { R(px - 1, py, 3, 1, '#ffffff'); R(px, py - 1, 1, 3, '#ffffff'); } } }
  if (r > 3) { const k = tq % 4 < 2 ? 0 : 1; R(X - 9 - k, Y, 19 + k * 2, 1, C[1]); R(X - 5, Y - 1, 11, 1, C[2]); R(X - 2, Y - 2, 5, 1, '#ffffff'); } else if (r > 1) { R(X - 5, Y, 11, 1, C[0]); R(X - 2, Y - 1, 5, 1, C[1]); }
}
function ltDrawItem(q, cx) {
  const it = q.it; if (!it || typeof it.s !== 'number') return; const X = round(q.x - cx); if (X < -60 || X > W + 60) return; if (q.s === 1 && q.life < 4 && floor(time * (q.life < 1.5 ? 16 : 8)) % 2) return;
  const C = ltRarC(q), sp = ltItemSpr(it), tq = floor(time * 10), ph = hash(round(q.x), 7) * 4, bob = q.s === 1 ? [0, -1, -1, 0][floor(time * 2.5 + ph) % 4] : 0, by = round(q.y) - 2 + bob, sx = X - 9, sy = by - 17;
  if (q.s === 2) { if (q.ct < 0.09) g.drawImage(sp, sx, round(q.y) - 9); else { const n = q.ct < 0.13 ? 3 : 1, Yc = round(q.y); R(X - n, Yc, n * 2 + 1, 1, '#ffffff'); R(X, Yc - n, 1, n * 2 + 1, '#ffffff'); R(X - 1, Yc - 1, 3, 3, C[2]); } return; }
  if (q.s === 1) { ltBeam(X, round(q.y) - 1, it.r, C, tq); R(X - 6, round(q.y), 13, 1, 'rgba(5,3,8,0.55)'); R(X - 4, round(q.y) + 1, 9, 1, 'rgba(5,3,8,0.4)'); }
  if (it.r > 0) glow(X, by - 8, it.r > 2 ? (tq % 8 < 4 ? 17 : 15) : 12, 'rgba(' + LRAR[it.r].rgb + ',1)', q.s === 1 ? 0.3 + it.r * 0.06 : 0.2);
  g.drawImage(sp, sx, sy);
  if (it.r > 3 && q.s === 1) { const k = tq % 12; if (k < 3) { const n = [1, 2, 1][k]; R(sx + 3 - n, sy + 4, n * 2 + 1, 1, '#ffffff'); R(sx + 3, sy + 4 - n, 1, n * 2 + 1, '#ffffff'); } else if (k > 5 && k < 9) { const n = [1, 2, 1][k - 6]; R(sx + 14 - n, sy + 12, n * 2 + 1, 1, '#ffffff'); R(sx + 14, sy + 12 - n, 1, n * 2 + 1, '#ffffff'); } }
  let ty = sy - 9;
  if (q.o >= 0 && heroes.length > 1) { const h = heroes[q.o], c = h && h.id ? ['#7a5a20', '#ffd870'] : ['#5a1470', '#e02a6a'], py = sy - 8; R(X - 3, py - 1, 7, 7, '#050308'); R(X - 2, py, 5, 4, c[0]); R(X - 2, py, 5, 1, c[1]); R(X - 1, py + 4, 3, 1, c[0]); if (typeof hfText === 'function') hfText(HF3, q.o ? '2' : '1', X, py, '#ffffff', 1, 3); ty -= 9; }
  if (it.r >= 2 && q.s === 1 && typeof hfText === 'function') { let t0 = LT.plW.get(q); if (t0 === undefined) LT.plW.set(q, t0 = q.t < 1.5 ? time : -9); LT.pl.push({ q, X, ty, n: String(it.n || ''), C, a: time - t0, rr: it.r }); }
}
/* the names of what lies on the ground, laid out so no plate covers another: by age, each on the lowest row that is free where it stands */
LT.plW = new WeakMap(); /* when each plate was first shown: the picture's own memory, never the item's */
function ltDrawPlates() {
  const P = LT.pl; if (!P.length) return; P.sort((a, b) => a.q.id - b.q.id); const rows = [];
  for (const p of P) { const w = hfW(HF3, p.n) + 6, x0 = clamp(p.X - (w >> 1), 2, max(2, W - w - 2)); let r = 0; for (; r < 6; r++) { const L2 = rows[r] || (rows[r] = []); if (!L2.some(o => x0 < o[1] + 3 && x0 + w > o[0] - 3)) break; } (rows[r] || (rows[r] = [])).push([x0, x0 + w]); p.x0 = x0; p.w = w; p.y = p.ty - 2 - r * 10; p.r = r; }
  for (const p of P) { const cx2 = p.x0 + (p.w >> 1); if (p.r > 0) { const lx = clamp(p.X, p.x0 + 2, p.x0 + p.w - 3); R(lx, p.y + 9, 1, p.ty - 2 - p.y, p.C[0]); }
    /* a purple or golden name unrolls from its middle like a scroll, in steps; the rolls are the bright ends */
    const N = p.rr > 3 ? 6 : p.rr > 2 ? 3 : 0, st = N ? floor(p.a / 0.07) : 9;
    if (st < N) { const w = max(6, round(p.w * (st + 1) / (N + 1)) | 1), x1 = cx2 - (w >> 1); R(x1, p.y, w, 9, '#050308'); R(x1 + 1, p.y + 1, w - 2, 7, '#14121c'); R(x1 + 1, p.y + 1, w - 2, 1, p.C[0]); R(x1 - 1, p.y - 1, 3, 11, '#050308'); R(x1 + w - 2, p.y - 1, 3, 11, '#050308'); R(x1, p.y, 1, 9, p.C[2]); R(x1 + w - 1, p.y, 1, 9, p.C[2]); R(x1, p.y + 2, 1, 2, '#ffffff'); R(x1 + w - 1, p.y + 2, 1, 2, '#ffffff'); continue; }
    R(p.x0, p.y, p.w, 9, '#050308'); R(p.x0 + 1, p.y + 1, p.w - 2, 7, '#14121c'); R(p.x0 + 1, p.y + 1, p.w - 2, 1, p.C[0]); hfText(HF3, p.n, cx2, p.y + 3, st < N + 2 ? '#ffffff' : p.C[1], 1, 3);
    if (p.rr > 3) { R(p.x0, p.y, 1, 1, p.C[2]); R(p.x0 + p.w - 1, p.y, 1, 1, p.C[2]); R(p.x0, p.y + 8, 1, 1, p.C[1]); R(p.x0 + p.w - 1, p.y + 8, 1, 1, p.C[1]); } }
}
/* the moment it drops: blue glints, purple bursts, gold arrives like a struck bell (all shapes, no sound needed) */
function ltItemSpawnFx(q) {
  const r = q.it ? q.it.r : 0, C = ltRarC(q); if (r < 2) return;
  if (r === 2) { ltFx('glint', q.x, q.y - 10, 0.3, {}); return; }
  ltFx('pillar', q.x, q.y, r > 3 ? 1.1 : 0.5, { c: C, big: r > 3 ? 1 : 0, q });
  ltFx('burst', q.x, q.y - 8, r > 3 ? 0.6 : 0.42, { c: C, big: r > 3 ? 1 : 0, q }); for (let i = 0; i < (r > 3 ? 3 : 1); i++) ltFx('ring', q.x, ltFloor(q.x, q.y), 0.4, { c: C, dl: 0.25 + i * 0.12, R: r > 3 ? 1.6 + i * 0.5 : 1.2 });
  if (r > 3) { dmgNum(q.x, q.y - 46, 'LEGENDARISK', LRAR[4].c, 1); shake = max(shake, 3); try { if (typeof sfx.lootGold === 'function') { sfx.lootGold(); return; } tone(523, 523, 0.5, 0.1, 'triangle'); tone(659, 659, 0.5, 0.09, 'triangle', 0.1); tone(784, 784, 0.6, 0.09, 'triangle', 0.2); tone(1046, 1046, 0.9, 0.08, 'sine', 0.3); } catch (e) { } } else { try { if (typeof sfx.lootEpic === 'function') { sfx.lootEpic(); return; } } catch (e) { } ltChime(587, 880, 0.09); }
}
function ltItemPickFx(q) { const h = heroes[q.to], it = q.it; if (!h || !it) return; const C = ltRarC(q); ltFx('ring', h.x, h.y, 0.36, { h, c: C }); dmgNum(h.x, h.y - 46, String(it.n || ''), C[1], it.r > 1); if (it.r > 2) ltFx('rise', h.x, h.y, 0.6, { h, c: C, n: 6 }); ltChime(it.r > 2 ? 660 : 440, it.r > 2 ? 990 : 550, 0.07); const u = LT.ui && LT.ui[q.to]; if (u) u.fresh = time; }

/* ---------- burning ground (Askbrand): dark flame in ragged strips, a scorched line beneath ---------- */
function ltDrawZone(q, cx) { const X = round(q.x - cx), Y = round(q.y), r = q.r || 28, tq = floor(time * 13), end = q.life < 0.7; if (X < -60 || X > W + 60) return; R(X - r, Y, r * 2, 1, '#16041f'); R(X - r + 3, Y + 1, r * 2 - 6, 1, '#16041f');
  for (let i = -r; i < r; i += 2) { if (end && ((i >> 1) + tq) % 2) continue; const k = 1 - abs(i) / r, hh = round(2 + k * 9 * (0.5 + hash(i + tq * 3, 5)) + (hash(i, tq) > 0.8 ? 5 : 0)), ln = round(hash(i, 3) * 2) - 1; R(X + i, Y - hh, 2, hh, '#5a1470'); if (hh > 4) R(X + i + (ln > 0 ? 1 : 0), Y - hh + 2, 1, hh - 2, '#e02a6a'); if (hh > 8) R(X + i, Y - 3, 1, 3, '#ffb0d0'); R(X + i + ln, Y - hh - 2, 1, 2, '#16041f'); }
  glow(X, Y - 4, r, 'rgba(224,42,106,1)', 0.25); }
function ltFxDraw2(f, cx, X, Y, u, C) {
  /* the light that falls on a great find: a column from the top of the picture (gold) or a short one (purple), widening and thinning in steps */
  if (f.k === 'pillar') { const big = f.big, WS = big ? [3, 11, 17, 13, 9, 7, 5, 3, 1] : [1, 5, 7, 5, 3, 1], st = min(WS.length - 1, floor(u * WS.length)), w = WS[st], x0 = f.q ? round(f.q.x - cx) : X, yb = (f.q ? round(ltFloor(f.q.x, f.q.y)) : Y), yt = big ? 0 : yb - 74, hh = yb - yt;
    if (w >= 5) { R(x0 - (w >> 1) - 2, yt, 1, hh, C[0]); R(x0 + (w >> 1) + 2, yt, 1, hh, C[0]); for (let yy = yt + (st % 2); yy < yb; yy += 2) { R(x0 - (w >> 1) - 1, yy, 1, 1, C[0]); R(x0 + (w >> 1) + 1, yy, 1, 1, C[0]); } }
    R(x0 - (w >> 1), yt, w, hh, st < 2 ? C[2] : C[1]); if (w >= 5) R(x0 - (w >> 2), yt, (w >> 1) | 1, hh, st < 3 ? '#ffffff' : C[2]); else if (w >= 3) R(x0, yt, 1, hh, '#ffffff');
    if (!big) { for (let i = 0; i < 4; i++) { const ww = max(1, w - 2 - i * 2); if (ww > 0) R(x0 - (ww >> 1), yt - 3 - i * 3, ww, 3, i < 2 ? C[1] : C[0]); } }
    const fw = w * (big ? 4 : 3) + 4; R(x0 - (fw >> 1), yb, fw, 1, C[1]); R(x0 - (fw >> 2), yb - 1, (fw >> 1) | 1, 1, C[2]); if (st < 4) R(x0 - (w >> 1) - 1, yb - 2, w + 2, 1, '#ffffff');
    if (big) for (let i = 0; i < 6; i++) { const py = yb - 8 - ((st * 13 + i * 29) % max(20, hh - 10)), px = x0 + (i % 2 ? 1 : -1) * ((w >> 1) + 3 + (i * 5) % 7); R(px, py, 1, 3, C[2]); if (i % 3 === 0) R(px - 1, py + 1, 3, 1, '#ffffff'); }
    return; }
  if (f.k === 'burst') { const big = f.big, st = floor(u * 5), r = (big ? [5, 12, 18, 22, 24] : [4, 9, 13, 16, 17])[st], c = st < 1 ? '#ffffff' : st < 3 ? C[2] : st < 4 ? C[1] : C[0], x0 = f.q ? round(f.q.x - cx) : X, y0 = f.q ? round(f.q.y - 8) : Y, th = st < 2 ? 3 : 1, o = th >> 1;
    R(x0 - r, y0 - o, r * 2 + 1, th, c); R(x0 - o, y0 - r, th, r * 2 + 1, c); const d = round(r * 0.6); for (let k = (st < 3 ? 2 : d - 3); k <= d; k++) for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) R(x0 + sx * k, y0 + sy * k, 1 + (st < 2 ? 1 : 0), 1 + (st < 2 ? 1 : 0), c);
    if (big && st < 3) { R(x0 - 1, -VY, 3, y0 + VY, C[st < 1 ? 2 : 1]); R(x0, -VY, 1, y0 + VY, '#ffffff'); } }
  else if (f.k === 'pillar') { const st = floor(u * 5), w = [9, 7, 5, 3, 1][st]; R(X - w, -VY, w * 2, Y + VY, st < 1 ? '#ffffff' : C[st < 3 ? 1 : 0]); if (w > 4) R(X - w + 3, -VY, w * 2 - 6, Y + VY, st < 2 ? '#ffffff' : C[2]); for (let i = -5; i <= 5; i++) { const hh = round((6 - abs(i)) * (5 - st) * 0.8); if (hh > 0) R(X + i * 3, Y - hh, 3, hh, i % 2 ? C[1] : C[2]); } }
  else if (f.k === 'eclipse') { const st = floor(u * 6), r = [26, 22, 18, 13, 8, 4][st], yy = Y - 46 + st * 5; for (let dy = -r; dy <= r; dy++) { const hw = round(sqrt(r * r - dy * dy)), iw = r > 4 ? round(sqrt(max(0, (r - 3) * (r - 3) - dy * dy))) : 0; if (abs(dy) > r - 3 || !iw) R(X - hw, yy + dy, hw * 2 + 1, 1, st < 1 ? '#ffffff' : C[1]); else { R(X - hw, yy + dy, hw - iw + 1, 1, dy < 0 ? C[2] : C[1]); R(X + iw, yy + dy, hw - iw + 1, 1, C[0]); } } }
  else if (f.k === 'drain') { const h = f.h, x0 = round(f.x - cx), y0 = round(f.y), x1 = round(h.x - cx), y1 = round(h.y - 22); for (let i = 0; i < 5; i++) { const v = u * 1.5 - i * 0.1; if (v < 0 || v > 1) continue; const e2 = v * v * (3 - 2 * v), px = round(x0 + (x1 - x0) * e2), py = round(y0 + (y1 - y0) * e2 - sin(v * PI) * (10 + i * 3)); if (!i) { R(px - 2, py - 2, 5, 5, '#1a0806'); R(px - 1, py - 1, 3, 3, C[1]); R(px - 1, py - 1, 2, 1, C[2]); R(px, py, 1, 1, '#ffffff'); } else { R(px - 1, py - 1, 4 - (i > 2 ? 1 : 0), 4 - (i > 2 ? 1 : 0), '#1a0806'); R(px, py, 2 - (i > 2 ? 1 : 0), 2 - (i > 2 ? 1 : 0), i < 3 ? C[1] : C[0]); } } }
  else if (f.k === 'thorn') { const st = floor(u * 3), n = [9, 15, 19][st], d = f.dir > 0 ? 1 : -1; for (let i = -3; i <= 3; i++) { const ln = n - abs(i) * 3 + (i & 1) * 2, yy = Y + i * 4, x0 = X + d * 9; if (ln < 2) continue; R(d > 0 ? x0 - 1 : x0 - ln - 1, yy - 1, ln + 3, 3, '#050308'); R(d > 0 ? x0 : x0 - ln, yy, ln, 1, st < 1 ? '#ffffff' : C[2 - st]); R(d > 0 ? x0 + ln : x0 - ln - 1, yy, 1, 1, '#ffffff'); } }
  else if (f.k === 'rays') { const st = floor(u * 4), n = [14, 26, 34, 38][st]; for (let i = -2; i <= 2; i++) { const yy = Y - 20 + i * 7, ln = n - abs(i) * 5; for (const sd of [-1, 1]) { R(sd > 0 ? X + 10 + st * 6 : X - 10 - st * 6 - ln, yy, ln, 1 + (st < 2 && !i ? 1 : 0), st < 1 ? '#ffffff' : C[st < 3 ? 2 : 1]); } } }
}
const LWATCH = ['lOfN', 'lGnN', 'lEkN', 'lKlN', 'lGrN', 'lEdN', 'lSkN', 'lRiN', 'lToN', 'lTgN', 'lbK', 'lGh'];
function ltHeroWatch(h, S, dt) {
  const first = !S.w2; if (first) S.w2 = {}; const HO = LPK.vard.c, FI = LPK.glod.c, BL = LPK.blod.c, DK = ['#5a1470', '#e02a6a', '#ffb0d0'];
  for (const k of LWATCH) { const v = h[k] | 0, p = S.w2[k] | 0; if (v === p) continue; S.w2[k] = v; if (first) continue; const fx = h.lFxX || h.x, fy = h.lFxY || h.y - 20, gy = ltFloor(fx, fy);
    if (k === 'lGnN') { sparks(fx, fy, 16, '#ffd27a'); ltFx('ring', fx, gy, 0.36, { c: FI, R: 1.5 }); ltFx('burst', fx, fy, 0.3, { c: FI }); }
    else if (k === 'lEkN') { arcs.push({ cut: 1, x: fx, y: fy, a: rnd(-0.9, 0.9), life: 0.22, max: 0.22, len: 34 }); ltFx('burst', fx, fy, 0.3, { c: DK }); dmgNum(fx, fy - 24, 'EKO', '#ff6aa0', 0); try { sfx.swing(); } catch (e) { } }
    else if (k === 'lKlN') { for (let i = 0; i < 3; i++) ltFx('ring', fx, gy, 0.42, { c: HO, dl: i * 0.09, R: 3.2 }); ltFx('burst', fx, fy, 0.4, { c: HO, big: 0 }); try { sfx.bell(); } catch (e) { } shake = max(shake, 4); }
    else if (k === 'lGrN') { for (let i = 0; i < 2; i++) ltFx('ring', h.x, h.y, 0.4, { h, c: HO, dl: i * 0.1, R: 2.8 }); ltFx('rays', h.x, h.y, 0.34, { h, c: HO }); dmgNum(h.x, h.y - 56, 'GRYNING', '#ffe08a', 1); try { sfx.holy(); } catch (e) { } }
    else if (k === 'lEdN') { ltFx('pillar', h.x, h.y, 0.5, { h, c: HO }); for (let i = 0; i < 3; i++) ltFx('ring', h.x, h.y, 0.4, { h, c: HO, dl: 0.1 + i * 0.1, R: 3.4 }); ltFx('rise', h.x, h.y, 0.7, { h, c: HO, n: 8 }); dmgNum(h.x, h.y - 56, 'EDEN HÅLLER', '#ffe08a', 1); try { sfx.holy(); sfx.bell(); } catch (e) { } shake = max(shake, 5); }
    else if (k === 'lSkN') { for (let i = 0; i < 2; i++) ltFx('ring', h.x, h.y, 0.42, { h, c: HO, dl: i * 0.1, R: 3.4 }); try { tone(880, 440, 0.6, 0.08, 'sine'); tone(1320, 660, 0.5, 0.05, 'sine', 0.02); } catch (e) { } }
    else if (k === 'lRiN') { ltFx('eclipse', h.x, h.y, 0.6, { h, c: BL }); ltFx('rise', h.x, h.y, 0.7, { h, c: BL, n: 8 }); dmgNum(h.x, h.y - 56, 'RÖDA RINGEN', '#ff5a4a', 1); }
    else if (k === 'lToN') { ltFx('drain', fx, fy, 0.34, { h, c: BL }); ltFx('ring', h.x, h.y, 0.3, { h, c: BL, dl: 0.26, R: 0.7 }); ltFx('rise', h.x, h.y, 0.5, { h, c: BL, n: 6, dl: 0.26 }); dmgNum(h.x, h.y - 46, '+5', '#ff8a7a', 0); try { tone(294, 440, 0.12, 0.05, 'triangle', 0.2); } catch (e) { } }
    else if (k === 'lTgN') { sparksDir(fx, fy, sign(fx - h.x) || 1, 8, '#e8d8c8'); ltFx('thorn', h.x, h.y - 22, 0.24, { h, c: ['#5e5c78', '#a8a6c2', '#ffffff'], dir: sign(fx - h.x) || 1 }); }
    else if (k === 'lbK' && v > p) ltFx('rise', h.x, h.y, 0.4, { h, c: BL, n: 2 + v });
    else if (k === 'lOfN') { const r = clamp(h.lOfR | 0, 0, 4), AS = ['#5a5048', '#8a8474', '#d8d0b8']; ltFx('rise', h.x, h.y, 0.7, { h, c: AS, n: 5 + r * 2 }); ltFx('ring', h.x, h.y, 0.36, { h, c: r > 0 ? [LRAR[r].d, LRAR[r].c, LRAR[r].l] : AS, R: 0.8 + r * 0.3 }); dmgNum(h.x, h.y - 46, '+' + (h.lOfV | 0) + ' ERF', r > 0 ? LRAR[r].c : '#d8d0b8', r > 2); if (LOASH[r]) dmgNum(h.x, h.y - 58, 'ASKA +' + LOASH[r] + ' LIV', '#f0e8d0', 1); try { noise(0.18, 900, 0.08, 1); tone(196, 98, 0.3, 0.06, 'triangle'); if (r > 2) ltChime(392, 784, 0.07); } catch (e) { } const u = LT.ui && LT.ui[heroes.indexOf(h)]; if (u && !ltHost()) applyStats(h); }
    else if (k === 'lGh') { if (v) { ltFx('ring', h.x, h.y, 0.4, { h, c: FI, R: 1.8 }); dmgNum(h.x, h.y - 56, 'GLÖDHJÄRTA', '#ff7a3a', 1); } if (!ltHost()) applyStats(h); } }
  if (h.lGh > 0 && h.st !== 'dead' && random() < dt * 16) part(h.x + rnd(-12, 12), h.y - rnd(0, 8), rnd(-10, 10), -rnd(30, 80), rnd(0.25, 0.5), random() < 0.5 ? '#ff7a3a' : '#ffe6ae', { add: 1 });
}
function ltDrawHeroFx2(h, cx, X, Y, tq) {
  const p = h.pg; if (!p || !Array.isArray(p.eq)) return;
  if (h.lGh > 0) { for (let i = -6; i <= 6; i++) { if (abs(i) < 2) continue; const hh = 2 + ((tq + i * 5 + 40) % 4) + (abs(i) < 4 ? 2 : 0); R(X + i * 2, Y - hh, 2, hh, i % 2 ? '#c8280e' : '#ff7a3a'); if (hh > 4) R(X + i * 2, Y - 2, 1, 2, '#ffe6ae'); } const k = tq % 4 < 2 ? 1 : 0; R(X + h.face - 1 - k, Y - 27, 3 + k * 2, 1, '#ff7a3a'); R(X + h.face, Y - 28 - k, 1, 3 + k * 2, '#ff7a3a'); R(X + h.face, Y - 27, 1, 1, '#ffffff'); }
  if (h.lbK > 0) for (let i = 0; i < min(5, h.lbK); i++) { const px = X - (min(5, h.lbK) - 1) * 3 + i * 6, py = Y - 52 - ((tq + i) % 4 === 0 ? 1 : 0); R(px - 2, py - 1, 5, 3, '#1a0806'); R(px - 1, py - 2, 3, 5, '#1a0806'); R(px - 1, py, 3, 1, '#e02a2a'); R(px, py - 1, 1, 3, '#e02a2a'); R(px, py, 1, 1, '#ff8a7a'); }
  /* a rare weapon shows: a small tint at the tip in the rarity's colour, nothing more */
  const wp = p.eq[0], tp = h.tp; if (wp && wp.r >= 3 && tp && tp[0] === tp[0] && tp[1] === tp[1] && abs(tp[0] - h.x) < 140) { glow(round(tp[0] - cx), round(tp[1]), tq % 8 < 4 ? 9 : 8, 'rgba(' + LRAR[wp.r].rgb + ',1)', wp.r > 3 ? 0.34 : 0.24); if (wp.r > 3 && tq % 16 < 3) { const n = [1, 2, 1][tq % 16], px = round(tp[0] - cx), py = round(tp[1]); R(px - n, py, n * 2 + 1, 1, '#fff0b0'); R(px, py - n, 1, n * 2 + 1, '#fff0b0'); } }
}

/* ====================================================================================================================
   THE BAG SCREEN. Drawn on the game canvas in the status display's own language (ink, iron, bone, gold, bitmap fonts).
   One panel per player on this machine; two local players can both have theirs open, side by side. Offline the game
   stands still while a panel is open (the same pause the character screen uses); online it runs on underneath.
   ==================================================================================================================== */
LT.ui = [0, 1].map(() => ({ open: false, cx: 3, cy: 0, fresh: -9, seenT: -9, shk: 0, pop: 0, mx: -1, my: -1 }));
const LDOLL = { '1,0': 1, '2,0': 5, '0,1': 0, '1,1': 2, '2,1': 6, '0,2': 3, '1,2': 4 }, LPW = 304, LPH = 254;
const ltNetOn = () => typeof netGame === 'function' && netGame();
/* which heroes are played from this keyboard, and with which key layout */
function ltLocal() { if (ltNetOn()) return ltHost() ? [{ p: 0, km: heroes[0] ? heroes[0].km : KM[1] }] : [{ p: 1, km: KM[0] }]; return heroes.map((h, i) => ({ p: i, km: h.km })); }
function ltInvCode(km) { const used = new Set(); for (const k in km) for (const c of [].concat(km[k])) used.add(c); for (const c of km === KM[2] ? ['KeyC', 'KeyX', 'KeyH'] : ['KeyE', 'KeyQ', 'KeyR']) if (!used.has(c)) return c; return km === KM[2] ? 'KeyC' : 'KeyE'; }
const ltDownCode = km => km === KM[2] ? ['ArrowDown'] : km === KM[0] ? ['KeyS', 'ArrowDown'] : ['KeyS'];
const ltCell = (cx, cy) => cy === 4 ? (cx >= 3 ? { all: 1 } : null) : cx >= 3 ? { bag: (cx - 3) + cy * 6 } : LDOLL[cx + ',' + cy] !== undefined ? { eq: LDOLL[cx + ',' + cy] } : null;
const ltInvOpen = () => !!(charUI && charUI.inv);
/* a scene has the picture (dialogue, a boss arriving or falling, the ending, an act card, everybody down): no bag then */
function ltBusy() { try { return state !== 'play' || dlgQ.length > 0 || !alive().length || cineT > 0 || bossDie > 0 || (typeof finT === 'number' && finT > 0); } catch (e) { return false; } }
function ltInvSync() { if (!ltInvOpen()) { for (const u of LT.ui) u.open = false; return false; } if (!LT.ui.some(u => u.open)) { charUI = null; return false; } return true; }
const ltTabOn = () => { try { return !!(charUI && charUI.tab > 0 && typeof CHT !== 'undefined' && CHT[charUI.tab - 1] && CHT[charUI.tab - 1].id === 'loot'); } catch (e) { return false; } };
function ltInvToggle(p) { const u = LT.ui[p], h = heroes[p]; if (!u || !h) return; ltTabInit();
  if (LT.tab >= 0 && typeof charTabOpen === 'function' && !ltInvOpen()) { try { if (charUI && charUI.p === p && ltTabOn()) { charUI = null; try { sfx.ui(); } catch (e) { } return; } const was = !!charUI; if (charTabOpen('loot', p)) { u.seenT = time; ltPg(h); if (!was) for (const k in keys) keys[k] = false; try { sfx.ui(); } catch (e) { } } return; } catch (e) { ltErr(e); } } ltInvSync(); if (u.open) { u.open = false; if (!LT.ui.some(x => x.open)) charUI = null; else if (charUI) charUI.p = LT.ui[0].open ? 0 : 1; }
  else { u.open = true; u.seenT = time; ltPg(h); if (!ltInvOpen()) { charUI = { p, c: 0, r: 0, inv: 1 }; for (const k in keys) keys[k] = false; } } try { sfx.ui(); } catch (e) { } }
/* two players at one keyboard and both want their bags: the screen parts in two, one panel at each player's side. If the first player is
   in another tab (points, talents), the screen is theirs until they close it, and the one who asked is told so */
function ltSplit(p) { const o = charUI.p; if (!ltTabOn()) { LT.wait = { p, o, t: performance.now() }; try { sfx.no(); } catch (e) { } return; }
  charUI = { p: o, c: 0, r: 0, inv: 1 }; for (const q of [o, p]) { const u = LT.ui[q]; u.open = true; u.seenT = time; u.hold = null; if (heroes[q]) ltPg(heroes[q]); } try { sfx.ui(); } catch (e) { } }
function ltDrawWait() { const w = LT.wait; if (!w) return; if (!charUI || performance.now() - w.t > 1600) { LT.wait = null; return; } const s = 'SPELARE ' + (w.o + 1) + ' HAR SKÄRMEN', ww = hfW(HF3, s) + 10, x = w.p ? W - ww - 6 : 6, y = 4;
  g.fillStyle = '#050308'; g.fillRect(x - 1, y - 1, ww + 2, 13); g.fillStyle = '#5a0810'; g.fillRect(x, y, ww, 11); g.fillStyle = '#e02a2a'; g.fillRect(x, y, ww, 1); hfText(HF3, s, x + 5, y + 4, '#ffe6a0', 0, 3); }
function ltInvClose(quiet) { for (const u of LT.ui) u.open = false; if (ltInvOpen()) charUI = null; if (!quiet) try { sfx.ui(); } catch (e) { } }
function ltUiAct(p, drop, offer) {
  const u = LT.ui[p], h = heroes[p]; if (!h) return; const pg = ltPg(h), c = ltCell(u.cx, u.cy); if (!c) return; let ok = false; const burn = [];
  if (c.all) { if (!drop || offer) { pg.bag.forEach((it, i) => { if (it && !(it.r > 0)) burn.push({ cx: 3 + i % 6, cy: floor(i / 6), r: 0 }); }); ok = ltAct(h, 'og', 0); offer = 1; } }
  else if (c.bag !== undefined) { const it = pg.bag[c.bag]; if (it) { if (offer) burn.push({ cx: u.cx, cy: u.cy, r: it.r | 0 }); ok = ltAct(h, offer ? 'of' : drop ? 'db' : 'eq', c.bag); } }
  else if (pg.eq[c.eq]) { if (offer) burn.push({ cx: u.cx, cy: u.cy, r: pg.eq[c.eq].r | 0 }); ok = ltAct(h, offer ? 'oe' : drop ? 'de' : 'un', c.eq); }
  if (ok) { u.pop = 1; if (offer) { const t0 = performance.now(); u.burn = (u.burn || []).filter(b => t0 - b.t0 < 600).concat(burn.map(b => Object.assign(b, { t0 }))); } try { offer ? noise(0.2, 1400, 0.1, 1) : drop ? sfx.ui() : (sfx.ok(), sfx.clang()); } catch (e) { } } else { u.shk = 1; try { sfx.no(); } catch (e) { } }
}
/* the heavy key in the tab: a short press drops, half a second held offers. The clock is a timer, never the drawing */
const ltUiLive = p => !!(charUI && ((ltTabOn() && charUI.p === p) || (charUI.inv && LT.ui[p].open)));
function ltHoldDown(p) { const u = LT.ui[p]; if (u.hold) return; const H2 = u.hold = { t0: performance.now(), cx: u.cx, cy: u.cy, done: 0 }; H2.tm = setTimeout(() => { if (u.hold !== H2 || H2.done) return; H2.done = 1; if (u.cx === H2.cx && u.cy === H2.cy && ltUiLive(p)) ltUiAct(p, true, true); }, 500); }
function ltHoldUp(p) { const u = LT.ui[p], H2 = u.hold; if (!H2) return; u.hold = null; try { clearTimeout(H2.tm); } catch (e) { } if (!H2.done && u.cx === H2.cx && u.cy === H2.cy && ltUiLive(p) && !(ltCell(u.cx, u.cy) || {}).all) ltUiAct(p, true); }
function ltUiKey(p, km, code, tab) {
  const u = LT.ui[p]; let dx = 0, dy = 0;
  if (km.l.includes(code)) dx = -1; else if (km.r.includes(code)) dx = 1; else if (code !== 'Space' && km.jump.includes(code)) dy = -1; else if (ltDownCode(km).includes(code)) dy = 1;
  else if (code === km.atk || (code === 'Enter' && (tab || p === (LT.ui[0].open ? 0 : 1)))) return ltUiAct(p, false), true; else if (code === km.heavy) { /* in the tab my own key listener holds the heavy key; a press that reaches here was passed on by another file: a plain drop, once */ if (!tab) ltHoldDown(p); else if (!u.hold) ltUiAct(p, true); return true; } else return false;
  for (let n = 0; n < 12; n++) { u.cx = (u.cx + dx + 9) % 9; u.cy = (u.cy + dy + 5) % 5; if (ltCell(u.cx, u.cy)) break; } try { sfx.ui(); } catch (e) { } return true;
}
/* every key press passes here first. Returns true when the loot screen used it */
function ltKeyDown(e) {
  const c = e.code; if (state !== 'play' || !heroes.length || e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(c)) return false;
  if ((typeof SET !== 'undefined' && SET && SET.open) || (typeof NET !== 'undefined' && NET && NET.open)) return false;
  const loc = ltLocal(), open = ltInvSync();
  if (!open) { ltTabInit(); if (charUI && ltTabOn()) { const L2 = loc.find(q => q.p === charUI.p); if (L2 && c === L2.km.heavy) { if (!e.repeat) ltHoldDown(L2.p); return true; } } if (e.repeat || (charUI ? !(LT.tab >= 0) : ltBusy())) return false; for (const L2 of loc) if (c === ltInvCode(L2.km) && heroes[L2.p]) { if (charUI && charUI.p !== L2.p) { ltSplit(L2.p); return true; } ltInvToggle(L2.p); return true; } return false; }
  if (e.repeat) return true;
  if (c === 'Escape' || c === 'Tab' || c === 'Backspace') { ltInvClose(); return true; }
  for (const L2 of loc) { if (c === ltInvCode(L2.km)) { ltInvToggle(L2.p); return true; } }
  for (const L2 of loc) if (LT.ui[L2.p].open && ltUiKey(L2.p, L2.km, c)) return true;
  return true;
}
if (typeof addEventListener === 'function') addEventListener('keydown', e => { try { ltNetInit(); if (ltKeyDown(e)) { e.stopImmediatePropagation(); e.preventDefault(); } } catch (x) { ltErr(x); } }, true);
if (typeof addEventListener === 'function') addEventListener('keyup', e => { try { for (const L2 of ltLocal()) if (LT.ui[L2.p].hold && e.code === L2.km.heavy) { ltHoldUp(L2.p); e.stopImmediatePropagation(); } } catch (x) { ltErr(x); } }, true);
/* the character screen's own two hooks: while the bag is the open screen, it is drawn and it takes the keys */
if (typeof drawChar === 'function') { const d0 = drawChar; drawChar = function () { if (charUI && charUI.inv) { try { if (typeof CH !== 'undefined' && CH.on) { CH.on = false; $('chr').classList.add('hide'); } if (!LT.top) ltDrawInv(); } catch (e) { ltErr(e); ltInvClose(1); } return; } return d0.apply(this, arguments); }; }
/* the bag is the top layer: it is drawn after everything else that draws a frame (banners, name cards, found words) */
if (typeof render === 'function') { const r0 = render; render = function () { let r; LT.top = 1; try { r = r0.apply(this, arguments); } finally { LT.top = 0; }
    try { if (charUI && charUI.inv) { if (ltBusy()) ltInvClose(1); else ltDrawInv(); } ltDrawWait(); } catch (e) { ltErr(e); ltInvClose(1); } return r; }; }
if (typeof charKey === 'function') { const c0 = charKey; charKey = function (code) { if (charUI && charUI.inv) { try { ltKeyDown({ code, repeat: false }); } catch (e) { ltErr(e); } return; } return c0.apply(this, arguments); }; }

/* ---------- drawing ---------- */
function ltBox(x, y, w, h, sunk) { const B = (a, b, c, d, col) => { g.fillStyle = col; g.fillRect(a, b, c, d); };
  if (sunk) { B(x, y, w, h, '#050308'); B(x + 1, y + 1, w - 2, h - 2, '#0c0a12'); B(x + 1, y + h - 2, w - 2, 1, '#2e2c3c'); B(x + w - 2, y + 1, 1, h - 2, '#1c1a26'); return; }
  B(x - 1, y - 1, w + 2, h + 2, '#050308'); B(x, y, w, h, '#14121c'); B(x, y, w, 1, '#5e5c78'); B(x, y + 1, w, 1, '#383646'); B(x, y, 1, h, '#383646'); B(x, y + h - 2, w, 1, '#1c1a26'); B(x, y + h - 1, w, 1, '#0c0a12'); B(x + w - 1, y + 1, 1, h - 1, '#0c0a12'); }
function ltPanelBg(x, y) {
  let c = LT.spr.get('panel'); if (!c) { c = mk(LPW + 6, LPH + 6); const o = g; g = c.getContext('2d'); try { const X = 3, Y = 3; ltBox(X, Y, LPW, LPH);
      for (let py = 3; py < LPH - 3; py++) for (let px = 2 + (py & 1) * 2; px < LPW - 2; px += 4) if (hash(px, py + 40) > 0.6) { g.fillStyle = '#1c1a26'; g.fillRect(X + px, Y + py, 1, 1); }
      /* bone edging inside the iron, thorns along the top, gold studs in the corners */
      g.fillStyle = '#8a8474'; g.fillRect(X + 3, Y + 3, LPW - 6, 1); g.fillStyle = '#4a3c44'; g.fillRect(X + 3, Y + LPH - 4, LPW - 6, 1); g.fillRect(X + 3, Y + 3, 1, LPH - 6); g.fillRect(X + LPW - 4, Y + 3, 1, LPH - 6);
      for (let tx = 22; tx < LPW - 16; tx += 20) { g.fillStyle = '#050308'; g.fillRect(X + tx - 1, Y - 3, 3, 4); g.fillStyle = '#d8d0b8'; g.fillRect(X + tx, Y - 2, 1, 3); g.fillStyle = '#f0e8d0'; g.fillRect(X + tx, Y - 2, 1, 1); }
      for (const [cx2, cy2] of [[X - 2, Y - 2], [X + LPW - 3, Y - 2], [X - 2, Y + LPH - 3], [X + LPW - 3, Y + LPH - 3]]) { g.fillStyle = '#050308'; g.fillRect(cx2, cy2, 5, 5); g.fillStyle = '#c8963c'; g.fillRect(cx2 + 1, cy2 + 1, 3, 3); g.fillStyle = '#ffe6a0'; g.fillRect(cx2 + 1, cy2 + 1, 2, 1); g.fillStyle = '#7a5a20'; g.fillRect(cx2 + 3, cy2 + 3, 1, 1); }
      ltBox(X + 6, Y + 6, LPW - 12, 15, 1); ltBox(X + 6, Y + 144, LPW - 12, 94, 1); g.fillStyle = '#2e2c3c'; g.fillRect(X + 151, Y + 148, 1, 86); g.fillStyle = '#050308'; g.fillRect(X + 152, Y + 148, 1, 86);
    } finally { g = o; } LT.spr.set('panel', c); }
  g.drawImage(c, x - 3, y - 3);
}
function ltSlotBox(x, y, it, ghost, cur, tq) {
  g.fillStyle = '#050308'; g.fillRect(x, y, 22, 22); g.fillStyle = '#8a8474'; g.fillRect(x + 1, y + 1, 20, 1); g.fillRect(x + 1, y + 1, 1, 20); g.fillStyle = '#4a3c44'; g.fillRect(x + 1, y + 20, 20, 1); g.fillRect(x + 20, y + 1, 1, 20); g.fillStyle = '#d8d0b8'; g.fillRect(x + 1, y + 1, 1, 1); g.fillStyle = '#0c0a12'; g.fillRect(x + 2, y + 2, 18, 18);
  if (it) { const R2 = LRAR[clamp(it.r | 0, 0, 4)]; g.fillStyle = R2.d; g.fillRect(x + 2, y + 2, 18, 18); g.fillStyle = R2.c; g.fillRect(x + 2, y + 2, 18, 1); g.fillRect(x + 2, y + 2, 1, 18); g.fillStyle = R2.l; g.fillRect(x + 2, y + 2, 2, 1); g.fillStyle = '#100e18'; g.fillRect(x + 3, y + 3, 16, 16); g.fillStyle = '#1c1a26'; g.fillRect(x + 3, y + 3, 16, 1);
    g.drawImage(ltItemSpr(it), x + 2, y + 2); if (it.r > 3 && tq % 14 < 3) { const n = [1, 2, 1][tq % 14]; g.fillStyle = '#ffffff'; g.fillRect(x + 5 - n, y + 5, n * 2 + 1, 1); g.fillRect(x + 5, y + 5 - n, 1, n * 2 + 1); } }
  else if (ghost) g.drawImage(ltItemSpr(ghost, 1), x + 2, y + 2);
  if (cur) { const k = tq % 6 < 3 ? 0 : 1, c = '#ffe6a0', d = '#c8963c'; for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const px = x - 2 - k + sx * (25 + k * 2), py = y - 2 - k + sy * (25 + k * 2); g.fillStyle = '#050308'; g.fillRect(px - 1 + (sx ? -4 : 0), py - 1, 7, 3); g.fillRect(px - 1, py - 1 + (sy ? -4 : 0), 3, 7); g.fillStyle = sy ? d : c; g.fillRect(px + (sx ? -4 : 0), py, 5, 1); g.fillRect(px, py + (sy ? -4 : 0), 1, 5); } }
}
const ltStatTxt = (k, v) => (v >= 0 ? '+' : '-') + abs(v) + (LSTAT[k].p ? LPC + ' ' : ' ') + LSTAT[k].n;
function ltWrap(s, f, wmax) { const out = []; let ln = ''; for (const w of String(s).split(' ')) { const t = ln ? ln + ' ' + w : w; if (ln && hfW(f, t) > wmax) { out.push(ln); ln = w; } else ln = t; } if (ln) out.push(ln); return out; }
/* one item written out. cmp: the item it is measured against (what is worn in that slot), so every line can say better or worse */
function ltCard(x, y, w, it, cmp, head, cls) {
  let yy = y; if (head) { hfText(HF3, head, x, yy, '#8a8474', 0, 3); yy += 8; } if (!it) { hfText(HF3, 'TOMT', x, yy + 2, '#4a4858', 0, 3); return; }
  if (!Array.isArray(it.b) || !LSTAT[it.b[0]]) return; const R2 = LRAR[clamp(it.r | 0, 0, 4)], nm = String(it.n || ''), big = hfW(HF5, nm) <= w; if (big) { hfText(HF5, nm, x, yy, R2.c, 0, 0); yy += 11; } else { const L2 = ltWrap(nm, HF5, w); if (L2.length <= 2 && L2.every(s => hfW(HF5, s) <= w)) for (const s of L2) { hfText(HF5, s, x, yy, R2.c, 0, 0); yy += 10; } else { hfText(HF3, nm, x, yy + 1, R2.c, 0, 0); yy += 9; } yy += 1; }
  hfText(HF3, R2.n + ' ' + ltSlotName(it.s, it.c >= 0 ? it.c : cls), x, yy, R2.d === '#5e5c78' ? '#8a8474' : R2.c, 0, 3); hfText(HF3, 'NIVÅ ' + (it.lv | 0), x + w, yy, '#8a8474', 2, 3); yy += 7; g.fillStyle = R2.d; g.fillRect(x, yy, w, 1); yy += 4;
  const C = {}; if (cmp) ltItemSum(cmp, C); const mine = {}; ltItemSum(it, mine);
  const row = (k, v, col) => { hfText(HF3, ltStatTxt(k, v), x, yy, col, 0, 3); if (cmp && cmp !== it) { const d = v - (C[k] || 0); if (d) { const t = (d > 0 ? '+' : '-') + abs(d); hfText(HF3, t, x + w, yy, d > 0 ? '#5fd06a' : '#ff5a4a', 2, 3); g.fillStyle = d > 0 ? '#5fd06a' : '#ff5a4a'; const ax = x + w - hfW(HF3, t) - 6; if (d > 0) { g.fillRect(ax + 1, yy, 1, 1); g.fillRect(ax, yy + 1, 3, 1); g.fillRect(ax + 1, yy + 2, 1, 3); } else { g.fillRect(ax + 1, yy + 4, 1, 1); g.fillRect(ax, yy + 3, 3, 1); g.fillRect(ax + 1, yy, 1, 3); } } } yy += 7; };
  row(it.b[0], it.b[1], '#f0e8d0'); for (const [k, v] of ltAff(it)) row(k, v, '#b8c8e8');
  if (cmp && cmp !== it) for (const k in C) if (!mine[k]) { hfText(HF3, ltStatTxt(k, -C[k]), x, yy, '#ff5a4a', 0, 3); yy += 7; }
  if (it.fx && LFX[it.fx]) { yy += 2; const F = LFX[it.fx]; if (F.n) { hfText(HF3, F.n, x, yy, R2.l, 0, 3); yy += 7; } for (const s of ltWrap(F.t.replace(/%/g, LPC), HF3, w)) { hfText(HF3, s, x, yy, it.r > 3 ? '#ffd870' : '#d8a8ff', 0, 3); yy += 7; } }
}
function ltDrawPanel(p, x, y, km, R3) {
  const h = heroes[p], u = LT.ui[p]; if (!h) return; const pg = ltPg(h), cls = h.id ? 1 : 0, tq = floor(time * 10), sx = u.shk > 0 ? (tq % 2 ? 1 : -1) : 0; u.shk = max(0, u.shk - 0.12); u.pop = max(0, u.pop - 0.1); x += sx;
  /* inside the character screen's tab (R3: its content rectangle) the screen's own frame and heading stand; the parts spread over its width */
  const tab = !!R3, IW = tab ? R3.w : LPW - 12, cw = (IW - 24) >> 1, cby = y + 144, cbh = tab ? max(60, R3.y + R3.h - cby - 2) : 94;
  if (!tab) { ltPanelBg(x, y);
    hfText(HF5, cls ? 'PALADINEN' : 'KRIGAREN', x + 12, y + 10, '#ffe6a0', 0, 2); hfText(HF3, 'UTRUSTNING', x + 12 + hfW(HF5, cls ? 'PALADINEN' : 'KRIGAREN') + 8, y + 12, '#8a8474', 0, 3); hfText(HF3, 'NIVÅ ' + (pg.lvl | 0), x + LPW - 12, y + 12, '#d8d0b8', 2, 3); }
  else { if (typeof uiPanel === 'function') uiPanel(x + 6, cby, IW, cbh, 1); else ltBox(x + 6, cby, IW, cbh, 1); g.fillStyle = '#2e2c3c'; g.fillRect(x + 12 + cw + 5, cby + 4, 1, cbh - 8); g.fillStyle = '#050308'; g.fillRect(x + 12 + cw + 6, cby + 4, 1, cbh - 8); }
  /* the doll: seven sockets set out like a standing figure, joined by thin iron */
  const DX = [x + 14, x + 60, x + 106], DY = [y + 28, y + 58, y + 88]; g.fillStyle = '#2e2c3c'; g.fillRect(DX[1] + 10, DY[0] + 22, 2, 8); g.fillRect(DX[1] + 10, DY[1] + 22, 2, 8); g.fillRect(DX[0] + 22, DY[1] + 10, 24, 2); g.fillRect(DX[1] + 22, DY[1] + 10, 24, 2); g.fillRect(DX[0] + 10, DY[1] + 22, 2, 8); g.fillRect(DX[2] + 10, DY[0] + 22, 2, 8);
  g.fillStyle = '#050308'; g.fillRect(DX[1] + 12, DY[0] + 22, 1, 8); g.fillRect(DX[1] + 12, DY[1] + 22, 1, 8); g.fillRect(DX[0] + 22, DY[1] + 12, 24, 1); g.fillRect(DX[1] + 22, DY[1] + 12, 24, 1);
  const cur = ltCell(u.cx, u.cy) || {};
  for (const key in LDOLL) { const [cx2, cy2] = key.split(',').map(Number), s = LDOLL[key]; ltSlotBox(DX[cx2], DY[cy2], pg.eq[s], { s, c: cls, r: 0 }, cur.eq === s, tq); }
  hfText(HF3, ltSlotName(cur.eq !== undefined ? cur.eq : -1, cls) || '', x + 14, y + 30, '#8a8474', 0, 3);
  /* the hero's numbers as they stand with what is worn */
  const pc = v => (v >= 0 ? '+' : '-') + abs(round(v * 100)) + LPC, ST = [['HÄLSA', String(round(h.mhp))], ['SKADA', pc(h.dmgM - 1)], ['PANSAR', round((h.lArm || 0) * 100) + LPC], ['KRIT', round((h.lCrit || 0) * 100) + LPC], ['FART', pc(h.spdM - 1)], ['HUGG', pc(h.atkM - 1)]]; if (tab && pg.la > 0) ST.push(['ASKA', '+' + (pg.la | 0) + ' LIV']);
  ST.forEach(([n, v], i) => { const px = tab ? x + 146 : x + 12 + (i % 2) * 66, py = tab ? y + 40 + i * 12 : y + 117 + (i >> 1) * 8, vw = tab ? IW - 146 - 160 : 58; hfText(HF3, n, px, py, '#8a8474', 0, 3); hfText(HF3, v, px + vw, py, '#f0e8d0', 2, 3); if (tab) { g.fillStyle = '#1c1a26'; g.fillRect(px, py + 7, vw, 1); } });
  /* the bag */
  const BX = tab ? x + 6 + IW - 144 : x + 150, BY = y + 36; hfText(HF3, 'VÄSKA', BX, y + 27, '#d8d0b8', 0, 3); hfText(HF3, pg.bag.length + '/' + LBAG, BX + 142, y + 27, pg.bag.length >= LBAG ? '#ff5a4a' : '#8a8474', 2, 3);
  for (let i = 0; i < LBAG; i++) ltSlotBox(BX + (i % 6) * 24, BY + floor(i / 6) * 24, pg.bag[i], null, cur.bag === i, tq);
  /* one row for all the grey at once */
  { const ng = pg.bag.filter(it => it && !(it.r > 0)).length, on = !!cur.all, ry = BY + 97; g.fillStyle = '#050308'; g.fillRect(BX - 1, ry - 1, 144, 10); g.fillStyle = on ? '#5a0810' : '#14121c'; g.fillRect(BX, ry, 142, 8); g.fillStyle = on ? '#e02a2a' : '#383646'; g.fillRect(BX, ry, 142, 1); hfText(HF3, 'OFFRA ALLA GRÅ', BX + 4, ry + 2, on ? '#ffe6a0' : ng ? '#d8d0b8' : '#5e5c78', 0, 3); hfText(HF3, String(ng), BX + 138, ry + 2, ng ? '#f0e8d0' : '#5e5c78', 2, 3); }
  /* the hold fills a bar under the cursor; what was offered burns to ash in its socket, six frames */
  const cellXY = (cx2, cy2) => cx2 >= 3 ? [BX + (cx2 - 3) * 24, BY + cy2 * 24] : [DX[cx2], DY[cy2]];
  if (u.hold && !u.hold.done && !cur.all && (cur.bag !== undefined ? pg.bag[cur.bag] : pg.eq[cur.eq])) { const k = clamp((performance.now() - u.hold.t0) / 500, 0, 1), [hx, hy] = cellXY(u.cx, u.cy), w = round(22 * k); if (k > 0.24) { g.fillStyle = '#050308'; g.fillRect(hx - 1, hy + 22, 24, 4); g.fillStyle = '#c8280e'; g.fillRect(hx, hy + 23, w, 2); g.fillStyle = '#ffe6ae'; g.fillRect(hx + max(0, w - 2), hy + 23, min(2, w), 2); } }
  if (u.burn && u.burn.length) { const now = performance.now(); u.burn = u.burn.filter(b => now - b.t0 < 480); for (const b of u.burn) { const f = floor((now - b.t0) / 80), [bx, by] = cellXY(b.cx, b.cy), RC = LRAR[clamp(b.r, 0, 4)];
      g.fillStyle = '#0c0a12'; g.fillRect(bx + 2, by + 2, 18, 18); /* the socket stays empty under the fire, whatever moved into it */
      if (f === 0) { g.fillStyle = '#ffffff'; g.fillRect(bx + 3, by + 3, 16, 16); }
      else if (f < 4) { for (let i = 0; i < 8; i++) { const hh = round((16 - (f - 1) * 4) * (0.45 + hash(i + f * 7, b.cx + b.cy * 9) * 0.55)), px = bx + 3 + i * 2; g.fillStyle = '#c8280e'; g.fillRect(px, by + 19 - hh, 2, hh); if (hh > 4) { g.fillStyle = '#ff7a3a'; g.fillRect(px, by + 19 - hh + 2, 1, hh - 2); } if (hh > 8) { g.fillStyle = f === 1 ? RC.l : '#ffe6ae'; g.fillRect(px + 1, by + 16, 1, 3); } }
        g.fillStyle = '#8a8474'; g.fillRect(bx + 5, by + 18, 12, 1); }
      else { g.fillStyle = '#5a5048'; g.fillRect(bx + 5, by + 18, 12, 1); g.fillRect(bx + 7, by + 17, 8, 1); g.fillStyle = '#8a8474'; g.fillRect(bx + 8, by + 17, 5, 1); if (f === 4) { g.fillStyle = '#ff7a3a'; g.fillRect(bx + 9, by + 16, 1, 1); g.fillRect(bx + 13, by + 17, 1, 1); g.fillStyle = '#d8d0b8'; g.fillRect(bx + 6, by + 12, 1, 2); g.fillRect(bx + 14, by + 9, 1, 2); } else { g.fillStyle = '#d8d0b8'; g.fillRect(bx + 7, by + 8, 1, 1); g.fillRect(bx + 13, by + 5, 1, 1); } } } }
  /* what the cursor is on, and what it would replace */
  const it = cur.bag !== undefined ? pg.bag[cur.bag] : cur.eq !== undefined ? pg.eq[cur.eq] : null, worn = it && cur.bag !== undefined ? pg.eq[it.s] : null;
  if (it) { ltCard(x + 12, y + 150, cw, it, worn, cur.bag !== undefined ? '' : 'BUREN', cls); if (cur.bag !== undefined) ltCard(x + 24 + cw, y + 150, cw, worn, null, 'BUREN NU', cls); }
  else if (cur.all) { const G2 = pg.bag.filter(q => q && !(q.r > 0)); let xs = 0; for (const q of G2) xs += ltOfferXp(q); hfText(HF5, 'OFFRA ALLA GRÅ', x + 12, y + 150, '#ffe6a0', 0, 0); hfText(HF3, G2.length ? G2.length + ' VANLIGA FÖREMÅL BRINNER TILL ASKA' : 'INGA VANLIGA FÖREMÅL I VÄSKAN', x + 12, y + 163, '#d8d0b8', 0, 3); if (G2.length) hfText(HF3, 'DE GER ' + xs + ' ERFARENHET', x + 12, y + 171, '#ff7a3a', 0, 3); }
  else hfText(HF3, cur.eq !== undefined ? 'INGET BURET HÄR' : 'TOM PLATS', x + 12, y + 152, '#4a4858', 0, 3);
  /* what offering the chosen item would give, at the foot of its card */
  if (it && tab) { const ax = LOASH[clamp(it.r | 0, 0, 4)]; hfText(HF3, 'OFFRA: +' + ltOfferXp(it) + ' ERFARENHET' + (ax ? ', ASKA +' + ax + ' LIV FÖR ALLTID' : ''), x + 12, cby + cbh - 10, '#ff7a3a', 0, 3); }
  const kA = hudKey(km.atk), kH = hudKey(km.heavy), kI = hudKey(ltInvCode(km)); let fx2 = x + 12; const hint = (k, t, on) => { const w = hfW(HF3, k) + 4; g.fillStyle = '#050308'; g.fillRect(fx2 - 1, y + 241, w + 2, 9); g.fillStyle = on ? '#c8963c' : '#383646'; g.fillRect(fx2, y + 242, w, 7); g.fillStyle = on ? '#ffe6a0' : '#5e5c78'; g.fillRect(fx2, y + 242, w, 1); hfText(HF3, k, fx2 + 2, y + 243, on ? '#1a0806' : '#14121c', 0, 3); hfText(HF3, t, fx2 + w + 3, y + 243, on ? '#d8d0b8' : '#5e5c78', 0, 3); fx2 += w + hfW(HF3, t) + 12; };
  if (!tab) { hint(kA, cur.all ? 'OFFRA' : cur.bag !== undefined ? 'UTRUSTA' : 'TA AV', !!it || !!cur.all); hint(kH, 'SLÄNG', !!it); hint(kH, 'HÅLL: OFFRA', !!it); hint(kI, 'STÄNG', true); }
  u.rect = [x, y]; u.dx = DX; u.dy = DY; u.bx = BX; u.by = BY;
}
function ltDrawInv() {
  if (!ltInvSync()) return; const loc = ltLocal().filter(L2 => LT.ui[L2.p].open && heroes[L2.p]); if (!loc.length) { ltInvClose(); return; }
  const sm = g.imageSmoothingEnabled, cut = typeof FIN !== 'undefined' && FIN && FIN.cut > 0 ? FIN.cut : 0; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false;
  /* the world behind is put out in an ordered pattern over a flat dark tone: no soft veil */
  g.fillStyle = typeof charTabAdd === 'function' ? '#0a0810' : 'rgba(3,2,6,0.62)'; g.fillRect(0, 0, W, H); /* with the character screen in the game its picture lies beneath: a flat dark ground then */ g.fillStyle = '#050308'; for (let yy = 0; yy < H; yy += 2) g.fillRect(0, yy, W, 1);
  const y = max(6, round((H - cut - LPH) / 2)), two = heroes.length > 1 && !ltNetOn();
  for (const L2 of loc) ltDrawPanel(L2.p, two ? (L2.p ? W - LPW - 10 : 10) : round((W - LPW) / 2), y, L2.km);
  g.imageSmoothingEnabled = sm;
}
/* ---------- the mouse: point to look, click to equip or take off, right click to drop ---------- */
function ltMouse(e) { try { if (!ltInvOpen()) return null; const b = cv.getBoundingClientRect(); if (!b.width) return null; const mx = (e.clientX - b.left) / b.width * W, my = (e.clientY - b.top) / b.height * H;
    for (const L2 of ltLocal()) { const u = LT.ui[L2.p]; if (!u.open || !u.rect) continue; for (const key in LDOLL) { const [cx2, cy2] = key.split(',').map(Number); if (mx >= u.dx[cx2] && mx < u.dx[cx2] + 22 && my >= u.dy[cy2] && my < u.dy[cy2] + 22) return { p: L2.p, cx: cx2, cy: cy2 }; }
      const bx = floor((mx - u.bx) / 24), by = floor((my - u.by) / 24); if (bx >= 0 && bx < 6 && by >= 0 && by < 4 && mx - u.bx - bx * 24 < 22 && my - u.by - by * 24 < 22) return { p: L2.p, cx: bx + 3, cy: by }; } } catch (x) { } return null; }
if (typeof addEventListener === 'function') { addEventListener('pointermove', e => { const m = ltMouse(e); if (m) { LT.ui[m.p].cx = m.cx; LT.ui[m.p].cy = m.cy; } });
  addEventListener('pointerdown', e => { if (e.button === 2 && ltTabOn() && LT.tabHit) { try { const b = cv.getBoundingClientRect(), hh = heroes[charUI.p], c = b.width && hh ? LT.tabHit((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H, hh) : null; if (c) { const u = LT.ui[charUI.p]; u.cx = c[0]; u.cy = c[1]; ltUiAct(charUI.p, true); e.preventDefault(); } } catch (x) { ltErr(x); } return; } if (!ltInvOpen()) return; const m = ltMouse(e); try { e.stopImmediatePropagation(); e.preventDefault(); } catch (x) { } if (m) { LT.ui[m.p].cx = m.cx; LT.ui[m.p].cy = m.cy; ltUiAct(m.p, e.button === 2); } }, true);
  addEventListener('contextmenu', e => { if (ltInvOpen() || ltTabOn()) e.preventDefault(); }); }

/* ---------- the bag's mark under each hero's bar: its key, how full, and a gold blink when something new went in ---------- */
function ltHudBag(h) {
  const p = h.pg; if (!p || !Array.isArray(p.bag) || (!p.bag.length && !p.eq.some(Boolean))) return; const sl = ltSlot(h), i = heroes.indexOf(h), L2 = ltLocal().find(q => q.p === i), u = LT.ui[i] || {}, x = sl === 1 ? W - 9 - 17 : 9, y = 5 + (typeof HUDH === 'number' ? HUDH : 42) + 3, nw = time - (u.fresh || -9) < 6 && (u.seenT || -9) < (u.fresh || -9), bl = nw && floor(time * 6) % 2;
  g.fillStyle = '#050308'; g.fillRect(x - 1, y - 1, 19, 19); g.fillStyle = bl ? '#ffe6a0' : '#8a8474'; g.fillRect(x, y, 17, 1); g.fillRect(x, y, 1, 17); g.fillStyle = bl ? '#c8963c' : '#4a3c44'; g.fillRect(x, y + 16, 17, 1); g.fillRect(x + 16, y, 1, 17); g.fillStyle = '#0c0a12'; g.fillRect(x + 1, y + 1, 15, 15);
  const sp = LPOUCH(); g.drawImage(sp, x + 2, y + 2); if (p.bag.length) hfText(HF3, String(p.bag.length), x + 16, y + 11, p.bag.length >= LBAG ? '#ff5a4a' : '#ffffff', 2, 0);
  if (L2) { const k = hudKey(ltInvCode(L2.km)), w = hfW(HF3, k) + 4, kx = sl === 1 ? x - w - 3 : x + 20; if (nw) hfText(HF3, 'NYTT', sl === 1 ? x - 2 : x + 20, y + 11, '#ffe6a0', sl === 1 ? 2 : 0, 0); else { g.fillStyle = '#050308'; g.fillRect(kx - 1, y + 4, w + 2, 9); g.fillStyle = '#383646'; g.fillRect(kx, y + 5, w, 7); g.fillStyle = '#5e5c78'; g.fillRect(kx, y + 5, w, 1); hfText(HF3, k, kx + 2, y + 6, '#d8d0b8', 0, 3); } }
}
if (typeof drawHud === 'function') { const d1 = drawHud; drawHud = function () { d1.apply(this, arguments); try { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = 1; for (const h of heroes) if (h) ltHudBag(h); g.imageSmoothingEnabled = sm; } catch (e) { ltErr(e); } }; }

/* ---------- online: the guest asks, the host does. Until js/net.js knows the 'loot' message itself, it is caught here ---------- */
function ltNetInit() { if (LT.netW || typeof netMsg !== 'function') return; LT.netW = true; try { if (/case 'loot'/.test(String(netMsg))) return; } catch (e) { } const m0 = netMsg; netMsg = function (m) { try { if (m && m.t === 'loot') { if (NET.role === 'host' && NET.phase === 'game') lootMsg(m); return; } } catch (e) { ltErr(e); } return m0.apply(this, arguments); }; }

/* ---------- the character screen's tab strip (interface team): when it exists, the bag is its UTRUSTNING tab and my key opens it there ---------- */
function ltTabInit() {
  if (LT.tab !== undefined || typeof charTabAdd !== 'function') return; LT.tab = -1;
  const pOf = h => max(0, heroes.indexOf(h)), kmOf = h => { const L2 = ltLocal().find(q => q.p === pOf(h)); return L2 ? L2.km : (h.km || KM[0]); };
  const hit = (x, y, h) => { const u = LT.ui[pOf(h)]; if (!u.rect) return null; for (const key in LDOLL) { const [cx2, cy2] = key.split(',').map(Number); if (x >= u.dx[cx2] && x < u.dx[cx2] + 22 && y >= u.dy[cy2] && y < u.dy[cy2] + 22) return [cx2, cy2]; } const bx = floor((x - u.bx) / 24), by = floor((y - u.by) / 24); return bx >= 0 && bx < 6 && by >= 0 && (by < 4 || (by === 4 && y - u.by < 107)) ? [bx + 3, by] : null; };
  LT.tabHit = hit;
  try { LT.tab = charTabAdd({ id: 'loot', name: 'UTRUSTNING', order: 1,
      draw(R2, h) { const p = pOf(h); LT.ui[p].seenT = time; ltDrawPanel(p, R2.x - 6, R2.y - 24, kmOf(h), R2); },
      key(code, h) { const p = pOf(h), km = kmOf(h), u = LT.ui[p], hk = h.km || km; /* left of the leftmost socket in this row, right of the bag's last column: not mine, the strip walks on */
        if (km.l.includes(code) || (hk.l && hk.l.includes(code))) { let any = false; for (let c = u.cx - 1; c >= 0; c--) if (ltCell(c, u.cy)) any = true; if (!any) return false; code = km.l[0]; } else if (km.r.includes(code) || (hk.r && hk.r.includes(code))) { if (u.cx >= 8) return false; code = km.r[0]; } return ltUiKey(p, km, code, 1); },
      move(x, y, h) { const c = hit(x, y, h); if (c) { const u = LT.ui[pOf(h)]; u.cx = c[0]; u.cy = c[1]; } }, click(x, y, h) { const c = hit(x, y, h); if (c) { const u = LT.ui[pOf(h)]; u.cx = c[0]; u.cy = c[1]; ltUiAct(pOf(h), false); return true; } return false; },
      badge(h) { const u = LT.ui[pOf(h)]; return u && (u.fresh || -9) > (u.seenT || -9) ? 'NYTT' : ''; },
      hints(h) { const km = kmOf(h); return [[[hudKey(km.atk)], 'UTRUSTA'], [[hudKey(km.heavy)], 'SLÄNG'], [[hudKey(km.heavy)], 'HÅLL: OFFRA']]; } }); } catch (e) { ltErr(e); LT.tab = -1; }
}
/* the tab is in the strip from the first frame, not from the first press of the bag key */
try { ltTabInit(); } catch (e) { ltErr(e); }
