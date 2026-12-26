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
/* a small sprite painted once with rectangles, then closed with a one-pixel ink outline */
function ltSpr(key, w, h, paint, ink) {
  let c = LT.spr.get(key); if (c) return c; c = mk(w + 2, h + 2); const x = c.getContext('2d');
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
    if (q.s === 0) { const y0 = q.y; q.vy += 640 * dt; q.x = ltClampX(q.x + q.vx * dt); q.y += q.vy * dt; const fy = ltFloor(q.x, y0); if (q.y >= fy && q.vy > 0) { q.y = fy; if (q.vy > 100 && !q.b) { q.vy = -q.vy * 0.3; q.vx *= 0.5; q.b = 1; } else { q.vy = q.vx = 0; q.s = 1; } } }
    else if (q.s === 1) { q.life -= dt; if (ltFloor(q.x, q.y) > q.y + 1) { q.s = 0; q.vy = 0; q.b = 1; continue; }
      if (host) { if (!(q.life > 0)) { LTG.splice(i, 1); continue; }
        let best = null, bd = 1e9; for (const h of heroes) { if (h.st === 'dead' || (q.o >= 0 && ltSlot(h) !== q.o)) continue; if (q.type === 'it' ? !ltCanTake(h, q) : !ltWants(h, q)) continue; const d = hypot(h.x - q.x, (h.y - 12) - (q.y - 6)); if (d < bd) { bd = d; best = h; } }
        if (best && bd < 17) { if (q.type === 'it') ltTake(q, best); else ltCollect(q, best); }
        else if (best && bd < 46 && abs(best.y - q.y) < 30) q.x = ltClampX(q.x + sign(best.x - q.x) * min(abs(best.x - q.x), 110 * dt)); } }
    else { q.ct += dt; const h = heroes[q.to]; if (h) { const k = min(1, dt * 22); q.x += (h.x - q.x) * k; q.y += (h.y - 20 - q.y) * k; } if (host && q.ct > 0.16) LTG.splice(i, 1); }
  }
  try { ltWatch(dt); } catch (e) { ltErr(e); }
}
if (typeof update === 'function') { const u0 = update; update = function (dt) { const r = u0.apply(this, arguments); try { ltUpdate(dt); } catch (e) { ltErr(e); } return r; }; }
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) { try { if (typeof ltActEnd === 'function') ltActEnd(fresh); } catch (e) { ltErr(e); } LTG = []; LT.fx = []; LT.cd = 0; LT.killN = LT.lastBlod = 0; const r = a0.apply(this, arguments); try { if (typeof ltPg === 'function') for (const h of heroes) { ltPg(h); applyStats(h); if (!(h.hp <= h.mhp)) h.hp = h.mhp; h.hpLag = h.hp; } if (LT.ui) for (const u of LT.ui) u.open = false; } catch (e) { ltErr(e); } return r; }; }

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
function ltDrawWorld(cx) {
  const sm = g.imageSmoothingEnabled, pm = PM, wh = WH; PM = null; WH = false; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  try {
    for (const q of LTG) if (q && q.type === 'zn' && typeof ltDrawZone === 'function') ltDrawZone(q, cx);
    for (const q of LTG) if (q && q.type === 'it' && typeof ltDrawItem === 'function') ltDrawItem(q, cx);
    for (const q of LTG) if (q && q.type === 'pk' && LPK[q.k]) ltDrawPk(q, cx);
    if (state === 'play') for (const h of heroes) ltDrawHeroFx(h, cx);
    for (const f of LT.fx) ltFxDraw(f, cx);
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
