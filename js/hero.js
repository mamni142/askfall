const ATK = [null, { d: 0.27, a0: -2.7, a1: 1.0, act: [0.07, 0.17], dmg: 2, lunge: 70, r: 44 }, { d: 0.27, a0: 1.1, a1: -2.5, act: [0.07, 0.17], dmg: 2, lunge: 70, r: 44 }, { d: 0.45, a0: -4.0, a1: 1.3, act: [0.12, 0.27], dmg: 4, lunge: 150, r: 52 }];
function press1(code) {
  const h = H0, km = h.km; if (h.st === 'dead') return; if (km.drop ? km.drop.includes(code) : (code === 'KeyS' && (h.slot ?? h.id) !== 1 || code === 'ArrowDown' && ((h.slot ?? h.id) === 1 || !twoP))) { h.drop = 0.25; if (h.y < GY - 2) h.onG = false; }
  const free = h.st === 'idle' || h.st === 'run';
  if (km.jump.includes(code) && (h.onG || (h.jumps || 0) < 2) && (free || h.st === 'atk' && h.t > 0.1)) { if (h.onG) { h.vy = -335; h.jumps = 1; h.tk = 0.12; h.flip = 0; dust(h.x, 4); } else { h.vy = -295; h.jumps = 2; h.flip = 0.42; star(h.x, h.y - 2, 24, h.id ? 3 : 0); noise(0.1, 1200, 0.15); } h.onG = false; setSt('idle'); }
  { const dir = km.r.includes(code) ? 1 : km.l.includes(code) ? -1 : 0; // double-tap a direction: dash
    if (dir) { if (h.tapK === code && time - h.tapT < 0.25 && (free || h.st === 'atk' && h.t > 0.12) && h.stam >= 12 && (h.onG || !h.adash) && !(h.dcd > 0)) { h.tapK = null; h.stam -= 12; h.face = dir; if (!h.onG) h.adash = 1; setSt('dash'); h.sw++; h.inv = max(h.inv, 0.22); h.dcd = 0.4; h.gh = []; h.ghT = 0; h.buf = 0; if (h.onG) dust(h.x - dir * 4, 7); noise(0.16, 900, 0.22); noise(0.1, 2400, 0.1); capeKick(h, -dir * 4, -1); return; } h.tapK = code; h.tapT = time; } }
  if (code === km.atk) { if (free || !h.onG && h.st === 'idle' || h.st === 'dash' && h.t > 0.11) { h.combo = 1; h.sw++; setSt('atk'); sfx.swing(); } else if (h.st === 'atk') h.buf = 1; }
  if (code === km.heavy && free && h.onG && h.stam >= 25) { h.stam -= 25; h.sw++; setSt('heavy'); }
  if (code === km.roll && (free || h.st === 'atk') && h.onG && h.stam >= 22) { h.stam -= 22; const mv = mvOf(h); if (mv) h.face = mv; setSt('roll'); h.sw++; h.inv = 0.36; noise(0.2, 500, 0.2); }
  if (code === km.cast && free && h.mana >= 34) { h.mana -= 34; setSt('cast'); }
  if (code === km.burst && free && h.onG && h.rage >= 100) { h.rage = 0; setSt('burst'); }
}
function updHero(dt) {
  const h = H0, mv = mvOf(h);
  // render-only latches for the skill states that game.js drives (which facing a whirl started in, did a dive just land)
  if (h.st === 'skill' && h.psk !== h.skill) h.sf = h.face;
  if (h.psk === 'fall' && h.st === 'idle' && h.onG) h.slam = 0.42;
  h.psk = h.st === 'skill' ? h.skill : '';
  h.t += dt; h.inv -= dt; h.stam = min(100, h.stam + 30 * dt); h.mana = min(h.mmana || 100, h.mana + 9 * dt); h.hpLag += (h.hp - h.hpLag) * min(1, dt * 4); if (h.wrath > 0) h.wrath -= dt;
  const spd = h.wrath > 0 ? 152 : 130;
  switch (h.st) {
    case 'idle': case 'run': h.vx += (mv * spd - h.vx) * min(1, dt * (h.onG ? 20 : 11)); if (mv) h.face = mv; if (h.onG) { const r = abs(h.vx) > 12; if (r !== (h.st === 'run')) h.st = r ? 'run' : 'idle'; if (r) { h.ph += dt * 14; if (floor(h.ph / PI) !== floor((h.ph - dt * 14) / PI)) { dust(h.x, 1); noise(0.05, 300, 0.08); } } } break;
    case 'atk': { const A = ATK[h.combo]; h.vx += ((h.t < A.act[1] ? h.face * A.lunge : 0) - h.vx) * min(1, dt * 16);
      if (h.t > A.act[0] && !h.did) { h.did = true; arcs.push({ o: h, f: h.face, a0: A.a0, a1: A.a1, r: A.r, life: 0.2, max: 0.2, wide: h.combo === 3 }); { const d = A.a1 > A.a0 ? 1 : -1, m = h.combo === 3 ? 1.7 : 1; capeKick(h, h.face * d * 2.2 * m, d > 0 ? -1.3 * m : -2.4); } if (h.id && h.combo === 3) { star(h.x + h.face * 34, GY - 4, 50, 3); dust(h.x + h.face * 34, 6); shake = max(shake, 4); } }
      if (h.t > A.act[0] && h.t < A.act[1] + 0.03) heroHit(A.r + 4, A.dmg, h.combo === 3);
      if (h.t > A.d * 0.72 && h.buf && h.combo < 3) { h.buf = 0; h.combo++; h.sw++; setSt('atk'); if (mv) h.face = mv; sfx.swing(); } else if (h.t > A.d) { h.buf = 0; setSt('idle'); } break; }
    case 'heavy': h.vx *= 1 - min(1, dt * 12);
      if (h.t < 0.4) { zoom = 1 + h.t * 0.2; if (random() < 0.7) { const a = random() * PI * 2; part(h.x - h.face * 14 + cos(a) * 34, h.y - 50 + sin(a) * 34, -cos(a) * 80, -sin(a) * 80, 0.4, h.wrath > 0 ? '#ff7a3a' : h.id ? '#ffe9a8' : '#c0428a', { add: 1 }); } }
      else if (!h.did) { h.did = true; capeKick(h, h.face * 3.2, -3.6); const ix = h.x + h.face * 40; arcs.push({ o: h, f: h.face, a0: -3.0, a1: 1.45, r: 54, life: 0.26, max: 0.26, wide: 1 }); heroHit(64, 7, true); star(ix, GY - 4, 90, h.id ? 3 : h.wrath > 0 ? 1 : 0); if (h.id) for (const sg of [-1, 1]) shots.push({ x: ix, y: GY - 6, vx: sg * 210, vy: 0, life: 0.7, mine: 1, wave: 1, holy: 1, own: h }); shake = max(shake, 9); flash = max(flash, 0.2); sfx.boom(); dust(ix, 14);
        for (let i = 0; i < 16; i++) part(ix + rnd(-20, 20), GY - 1, rnd(-90, 90), -rnd(80, 240), rnd(0.5, 0.9), T.ramp[5], { g: 600, s: 2 }); hc.fillStyle = T.ramp[0]; for (let i = 0; i < 7; i++) { let x = ix, y = GY + 1; const a = rnd(0.2, PI - 0.2); for (let k = 0; k < 14; k++) { x += cos(a) * 1.6 + rnd(-1, 1); y += sin(a) * 0.9; hc.fillRect(round(x), round(y), 1, 1); } } }
      if (h.t > 0.85) setSt('idle'); break;
    case 'roll': if (h.id) { h.vx = h.face * (h.t < 0.2 ? 280 : 50); if (h.t < 0.22 && heroHit(20, 2, true)) { star(h.x + h.face * 16, h.y - 22, 40, 3); sfx.clang(); } } else h.vx = h.face * (h.t < 0.3 ? 280 : 110); if (random() < dt * 40) dust(h.x - h.face * 6, 1); if (h.t > 0.34) setSt('idle'); break;
    case 'cast': if (!h.ck) h.ck = h.did && h.t < 0.1 ? (typeof shots !== 'undefined' && shots && shots.some(s => s.ham && s.own === h && !(s.t > 0.1)) ? 'kast' : 'vigd') : 'bolt'; // game.js enters the paladin skills as an already-fired cast
      h.vx *= 1 - min(1, dt * 12); if (h.t > 0.16 && !h.did) { h.did = true; shots.push({ x: h.x + h.face * 16, y: h.y - 24, vx: h.face * 330, vy: 0, life: 1.1, mine: 1, own: h, holy: h.id }); sfx.bolt(); h.vx = -h.face * 60; } if (h.t > 0.36) setSt('idle'); break;
    case 'burst': h.vx *= 1 - min(1, dt * 12); h.inv = 0.3; if (h.t < 0.35) zoom = 1 + h.t * 0.4; else if (!h.did) { h.did = true; capeKick(h, -h.face * 2.5, -5.5); if (h.id) { star(h.x, GY - 6, 180, 3); for (const x of heroes) { if (x.st === 'dead') { x.st = 'idle'; x.t = 0; x.hp = 50; x.inv = 2; x.y = GY; star(x.x, GY - 20, 70, 3); } else x.hp = min(x.mhp || 100, x.hp + 30); } for (const e of ens) if (!e.dead && abs(e.x - h.x) < 200) beams.push({ x: e.x, life: 0.5 }); beams.push({ x: h.x, life: 0.6 }); } else { h.wrath = max(h.wrath, 7); star(h.x, GY - 6, 170, 0); star(h.x, GY - 6, 100, 1); } flash = 0.7; shake = 14; sfx.boom(); sfx.bell(); h.sw++; for (const e of ens) if (!e.dead && e.st !== 'spawn' && abs(e.x - h.x) < 150) damage(e, 6, sign(e.x - h.x) || 1, true); for (const p of props) if (!p.dead && abs(p.x - h.x) < 150) hitProp(p, 6, sign(p.x - h.x) || 1, true); } if (h.t > 0.8) setSt('idle'); break;
    case 'dash': { const u = min(1, h.t / 0.2), col = h.wrath > 0 ? '#ff8a3a' : h.id ? '#ffe9a8' : '#d05a9a'; h.vx = h.face * 400 * (1 - 0.7 * u * u); if (!h.onG) h.vy = 0;
      h.ghT -= dt; if (h.ghT <= 0) { h.ghT = 0.04; (h.gh || (h.gh = [])).push({ x: h.x, y: h.y, f: h.face, l: 0.26 }); }
      if (random() < dt * 90) part(h.x - h.face * rnd(0, 16), h.y - rnd(3, 42), -h.face * rnd(60, 200), 0, rnd(0.1, 0.22), random() < 0.3 ? '#ffffff' : col, { add: 1 });
      if (h.t > 0.2) { setSt('idle'); h.vx = h.face * 170; h.skid = 0.16; if (h.onG) { sparks(h.x + h.face * 8, h.y - 1, 5, col); dust(h.x + h.face * 6, 4); noise(0.08, 500, 0.15); } } break; }
    case 'hurt': if (h.t > 0.3 && h.onG) setSt('idle'); break;
    case 'dead': h.vx *= 1 - min(1, dt * 5); break;
  }
  if (h.st !== 'cast') h.ck = '';
  const vy0 = h.vy, air0 = !h.onG;
  h.vy += 760 * dt; if (h.vy < 0 && h.st !== 'hurt' && !h.km.jump.some(k => keys[k])) h.vy += 1000 * dt; h.x += h.vx * dt; const py0 = h.y; h.y += h.vy * dt; let on = null; if (h.drop > 0) h.drop -= dt; else if (h.vy >= 0) for (const q of plats) if (py0 <= q.y && h.y >= q.y && abs(h.x - q.x) < q.w / 2 + 3) on = q; if (on) { if (!h.onG && h.vy > 200) dust(h.x, 3); h.y = on.y; h.vy = 0; h.onG = true; h.jumps = 0; } else if (h.y < GY - 1) h.onG = false; if (h.y >= GY) { if (!h.onG && h.vy > 200) dust(h.x, 5); h.y = GY; h.vy = 0; h.onG = true; h.jumps = 0; }
  h.x = clamp(h.x, max(lock ? lock[0] + 12 : 14, twoP ? camX + 10 : -1e9), min(lock ? lock[1] - 12 : L - 14, twoP ? camX + W - 10 : 1e9)); h.stream += (clamp(abs(h.vx) / 90, 0, 1) - h.stream) * min(1, dt * 7);
  // animation timers (render-only state: landing squash, take-off stretch, double-jump flip, turn skid, dive recovery, hammer catch)
  if (air0 && h.onG && vy0 > 150) { h.land = 0.24; h.flip = 0; } if (h.land > 0) h.land -= dt; if (h.onG) h.adash = 0; if (h.dcd > 0) h.dcd -= dt; if (h.skid > 0) h.skid -= dt; if (h.gh && h.gh.length) { for (const q of h.gh) q.l -= dt; if (h.gh[0].l <= 0) h.gh.shift(); } if (h.tk > 0) h.tk -= dt; if (h.flip > 0) h.flip -= dt;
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
    else { blood(h.x, h.y - 26, h.face, 12, 0.8); blood(h.x, h.y - 26, -h.face, 12, 0.8); sparks(h.x, h.y - 26, 8, '#ff8a3a'); for (let i = 0; i < 20; i++) part(h.x + rnd(-9, 9), h.y - rnd(2, 40), rnd(-40, 40), -rnd(60, 220), rnd(0.35, 0.8), i % 3 ? '#ff7a2a' : '#ffd27a', { add: 1, g: -60, tr: 1 }); } }
  else if (!form && h.wOn) { h.wOn = 0; h.wOut = 0.9; h.wIn = 0; }
  if (h.wIn > 0) h.wIn -= dt;
  if (h.wOut > 0) { h.wOut -= dt; if (h.st !== 'dead' && random() < dt * 46 * h.wOut) part(h.x + rnd(-8, 8), h.y - rnd(22, 46), rnd(-10, 10), -rnd(18, 50), rnd(0.5, 1.1), h.id ? '#fff0c0' : random() < 0.25 ? '#ff7a3a' : '#a8a0aa', h.id ? { add: 1, g: -10 } : { s: 2, a: 0.4, dr: 1.5, g: -20 }); }
  if (h.wrath > 0 && h.st !== 'dead') {
    if (random() < dt * (h.id ? 40 : 9)) part(h.x + rnd(-8, 8), h.y - rnd(4, 40), rnd(-10, 10), -rnd(20, 60), rnd(0.3, 0.7), h.id ? (random() < 0.5 ? '#fff6d0' : '#ffc850') : random() < 0.5 ? '#ff7a3a' : '#ffd27a', { add: 1 });
    if (!h.id) { const e = h.cape && h.cape.b; if (e && random() < dt * 30) { const q = e[4 + floor(random() * (e.length - 4))]; part(q.x, q.y, rnd(-12, 12), -rnd(10, 40), rnd(0.3, 0.6), '#ff9a4a', { add: 1 }); }
      if (random() < dt * (5 + abs(h.vx) / 14)) part(h.x + rnd(-6, 6), h.y - rnd(8, 32), rnd(-12, 12) - h.vx * 0.15, rnd(0, 30), rnd(0.5, 0.9), random() < 0.5 ? '#8a0a12' : '#5a060c', { g: 520, stick: 1 }); } }
  // the warrior's blade sheds embers of its dark flame; they follow the blade (h.bw is where drawHero last put it)
  if (!h.id && h.bw && h.st !== 'dead') { const hot = h.st === 'atk' || h.st === 'heavy' || h.st === 'skill' ? 1 : 0, wr = h.wrath > 0;
    const lv = wr ? 1 : h.rl || 0; if (lv > 0.7 && !wr && random() < dt * 10 * lv) { const u = rnd(0.3, 1), b = h.bw; part(b[0] + (b[2] - b[0]) * u, b[1] + (b[3] - b[1]) * u, rnd(-30, 30), rnd(-20, 30), rnd(0.3, 0.6), random() < 0.3 ? '#ffffff' : '#ff6aa0', { add: 1, g: 300, tr: 1 }); }
    if (random() < dt * (wr ? (3 + h.stream * 9 + hot * 34) * 1.8 : (0.5 + h.stream * 4 + hot * 16) * (lv < 0.4 ? lv : 0.4 + (lv - 0.4) * 4))) { const u = rnd(0.25, 1), b = h.bw; part(b[0] + (b[2] - b[0]) * u, b[1] + (b[3] - b[1]) * u, rnd(-14, 14) - h.vx * 0.25, -rnd(14, 46), rnd(0.3, 0.75), wr ? (random() < 0.4 ? '#ffd27a' : '#ff6a1a') : random() < 0.45 ? '#e03464' : '#8a3ac8', { add: 1, g: -30 }); } }
}

// ───────────────────────── cape: two verlet strands (inner A / outer B) tied by a billowing width ─────────────────────────
const CN = 10, CS = 3.4;
const CAPEC = [['#040208', '#16040c', '#2e0812', '#4a0e1a', '#8a1a2a', '#6a2a1a'], ['#12131c', '#5e6078', '#a8a8b4', '#dcd8cc', '#ffffff', '#d89a28'], ['#050101', '#150403', '#260705', '#3a0b07', '#b83a14', '#ffb04a'], ['#3a2a10', '#b89a58', '#e8d49a', '#fff4d0', '#ffffff', '#ffe690']];
function capeInit(h, ax, ay) { const mkS = o => Array.from({ length: CN }, (_, i) => { const x = ax - h.face * (o + i * (0.3 + o * 0.25)), y = ay + i * CS; return { x, y, px: x, py: y }; }); h.cape = { a: mkS(0), b: mkS(3) }; }
function capeKick(h, kx, ky) { const c = h.cape; if (!c || !c.a) return; for (const S of [c.a, c.b]) for (let i = 1; i < CN; i++) { const w = i / (CN - 1) * (S === c.b ? 1 : 0.7); S[i].px -= kx * w; S[i].py -= ky * w; } }
function updCape(h, dt) {
  dt = min(dt, 1 / 30); if (!(dt > 0)) return;
  const f = h.face, ax = h.x + f * (h.cax ?? -5), ay = h.y + (h.cay ?? -32);
  if (!h.cape || !h.cape.a || abs(h.cape.a[0].x - ax) > 70 || abs(h.cape.a[0].y - ay) > 70) capeInit(h, ax, ay);
  const A = h.cape.a, B = h.cape.b, damp = exp(-dt * 4.4), dd = dt * dt, run = h.stream, dead = h.st === 'dead', wide = h.id ? 1.3 : 1.12;
  A[0].x = ax; A[0].y = ay; B[0].x = ax - f * 3; B[0].y = ay - 1;
  for (let s = 0; s < 2; s++) { const S = s ? B : A; for (let i = 1; i < CN; i++) { const q = S[i], w = i / (CN - 1), vx = (q.x - q.px) * damp, vy = (q.y - q.py) * damp; q.px = q.x; q.py = q.y;
    const fl = sin(time * (4.5 + run * 7) - i * 0.9 + s * 1.2) * (22 + run * 110) * w + sin(time * 1.9 + i * 0.45 + s) * 20 * w;
    q.x += vx + (-f * (30 + s * 55 + run * (120 + s * 110)) + fl * (1 - run * 0.7) * (s ? 1 : 0.5)) * dd;
    q.y += vy + (540 - run * (200 + s * 140) * w + fl * run * (s ? 1 : 0.6)) * dd; } }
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
    polyFill([M[i], M[i + 1], B[i + 1], B[i]], C[tone], 0);
    polyFill([A[i], A[i + 1], M[i + 1], M[i]], C[flip ? 1 : max(1, tone - 1)], 0); }
  for (let i = 1; i < n; i++) { const u = 0.72, x0 = A[i][0] + (B[i][0] - A[i][0]) * u, y0 = A[i][1] + (B[i][1] - A[i][1]) * u, x1 = A[i + 1][0] + (B[i + 1][0] - A[i + 1][0]) * u, y1 = A[i + 1][1] + (B[i + 1][1] - A[i + 1][1]) * u; seg(x0, y0, x1, y1, C[i % 3 ? 1 : 3]); }
  for (let i = 2; i < n; i++) seg(B[i][0], B[i][1], B[i + 1][0], B[i + 1][1], C[4]);
  // hem: a gold-edged straight hem for the paladin, long torn tatters for the warrior (longer and burning in wrath)
  const ea = A[n], eb = B[n], dx = (A[n][0] - A[n - 1][0] + B[n][0] - B[n - 1][0]) / 2, dy = (A[n][1] - A[n - 1][1] + B[n][1] - B[n - 1][1]) / 2, dl = hypot(dx, dy) || 1, T5 = h.id ? [1, 0, 1, 0, 1, 0, 1] : wr ? [5, 2, 7, 0, 4, 6, 2] : [3, 1, 5, 0, 2, 4, 1];
  seg(ea[0], ea[1], eb[0], eb[1], h.id ? C[5] : C[3]);
  for (let k = 0; k < 7; k++) { const u = k / 6, x = ea[0] + (eb[0] - ea[0]) * u, y = ea[1] + (eb[1] - ea[1]) * u, l = T5[k]; if (l) { seg(x, y, x + dx / dl * l, y + dy / dl * l, C[h.id ? 5 : k % 2 ? 2 : 1]); if (wr && !h.id && !WH && l > 3) R(x + dx / dl * l, y + dy / dl * l - 1, 1, 2, sin(time * 14 + k * 2) > 0 ? '#ffd27a' : '#ff6a1a'); } }
}

// ───────────────────────── sprites & palettes ─────────────────────────
const mkSpr = rows => { const o = []; rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const ch = r[x]; let n = 1; while (r[x + n] === ch) n++; if (ch !== '.') o.push([x, y, n, ch]); x += n; } }); return o; };
const spr = (S, x, y, p) => { for (const q of S) R(x + q[0], y + q[1], q[2], 1, p[q[3]]); };
// 0 warrior (blackened plate, crimson cloth) · 1 paladin (cold steel, gold, ivory) · 2 warrior in wrath (charred, molten) · 3 paladin in judgement (white-gold)
const HPAL = [
  { o: '#040307', 1: '#181624', 2: '#2c283c', 3: '#474262', 4: '#726c96', 5: '#b4aed6', k: '#020103', e: '#ff3a6a', E: '#ffb0c8', d: '#3a1208', g: '#9a4226', G: '#e08a50', c: '#96121f', C: '#d82c3a', n: '#4a0a14', r: '#a9b6e6', L: '#20131a', l: '#3e242a', w: '#c8bfae' },
  { o: '#0a0c18', 1: '#27304e', 2: '#4a5a84', 3: '#7d90b8', 4: '#b9c8e4', 5: '#f6f9ff', k: '#04050a', e: '#ffd060', E: '#fff6d0', d: '#7a4e12', g: '#d89a28', G: '#ffe690', i: '#e9e2c8', j: '#a69c80', I: '#fffdf0', b: '#2f4fb8', B: '#6f93f0', n: '#16235e', L: '#4a3018', l: '#8a6230', w: '#f4f0e0' },
  { o: '#010000', 1: '#090506', 2: '#110809', 3: '#1b0c0d', 4: '#2a1211', 5: '#4e2018', k: '#000000', e: '#ff8a2a', E: '#fff0c0', d: '#3a0c04', g: '#7a2410', G: '#e8641a', c: '#4a0806', C: '#8a160a', n: '#1a0303', r: '#4a1c12', L: '#140a08', l: '#2a120c', w: '#e8dcc0' },
  { o: '#3a2a10', 1: '#8a7a5a', 2: '#c2b282', 3: '#e6d8a8', 4: '#fff4d0', 5: '#ffffff', k: '#5a3a08', e: '#ffffff', E: '#ffffff', d: '#a06a10', g: '#f0b838', G: '#fff6b8', i: '#fffbe8', j: '#d8c890', I: '#ffffff', b: '#e0a020', B: '#ffe690', n: '#a06a10', L: '#7a5420', l: '#c89a48', w: '#ffffff' }];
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
  '....G..G..G.',
  '..ooGggGgGGo',
  '.o123445555o',
  'o1234445555o',
  'o123ggggGGGo',
  'or23kkkkkkko',
  'or2344gkg45o',
  'or2344gkg44o',
  'or2334gkg34o',
  '.o1233gkg3o.',
  '.o1223ggg2o.',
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
  '.o22334iiI45o',
  'o1233iiiiiI5o',
  'o123iiibiiI4o',
  'o123iibbbiI4o',
  'o123iiibiiI4o',
  'o1123iibiiI3o',
  '.o123jiiiiI3o',
  '.o112jjiiii2o',
  '.oLLlLLLgGLlo',
  '.oLLLLLLggLLo',
  '.o12jjiiiI3o.',
  '.o112jiiiI2o.',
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
  '...ooooo...',
  '.oo45554oo.',
  'o3445555g4o',
  'o2344555g5o',
  'ogggggGGGgo',
  'o233444554o',
  'o1233gg44o.',
  '.oo2334oo..',
  '...oooo....'])];
const SHLD = mkSpr([
  '.ooooooooo.',
  'oGGGGGGGGGo',
  'oGbbbGbbBGo',
  'oGbbbGbBBGo',
  'oGbbbGbBBGo',
  'oGGGGGGGGGo',
  'oGnbbGbbBGo',
  'oGnbbGbbBGo',
  'oGnbbGbbBGo',
  'ogGbbGbbGgo',
  '.oGnbGbBGo.',
  '.oGnbGbBGo.',
  '.ogGbGbGgo.',
  '..oGnGbGo..',
  '..oGnGbGo..',
  '..ogGGGgo..',
  '...oGgGo...',
  '...ogGgo...',
  '....ogo....',
  '.....o.....']);
const CRACKS = [[2, 3], [3, 4], [4, 4], [5, 5], [6, 5], [4, -2], [5, -3], [6, -2], [8, 1], [9, 2], [7, -1], [13, 2], [3, 0], [12, -2]];
function ik(ax, ay, bx, by, l1, l2, s) { let dx = bx - ax, dy = by - ay; const d = hypot(dx, dy) || 0.01, D = min(d, l1 + l2 - 0.01), a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), hh = sqrt(max(0, l1 * l1 - a * a)); dx /= d; dy /= d; return [ax + dx * a - dy * hh * s, ay + dy * a + dx * hh * s]; }
// pixel line of thickness w drawn as merged runs (a handful of rects instead of one per pixel)
function seg(x0, y0, x1, y1, c, w = 1) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); const o = w >> 1; let q;
  if (abs(x1 - x0) >= abs(y1 - y0)) { if (x1 < x0) { q = x0; x0 = x1; x1 = q; q = y0; y0 = y1; y1 = q; } const n = x1 - x0 || 1; let xs = x0, ys = y0;
    for (let x = x0 + 1; x <= x1; x++) { const y = round(y0 + (y1 - y0) * (x - x0) / n); if (y !== ys) { R(xs, ys - o, x - xs, w, c); xs = x; ys = y; } } R(xs, ys - o, x1 - xs + 1, w, c); }
  else { if (y1 < y0) { q = x0; x0 = x1; x1 = q; q = y0; y0 = y1; y1 = q; } const n = y1 - y0; let xs = x0, ys = y0;
    for (let y = y0 + 1; y <= y1; y++) { const x = round(x0 + (x1 - x0) * (y - y0) / n); if (x !== xs) { R(xs - o, ys, w, y - ys, c); xs = x; ys = y; } } R(xs - o, ys, w, y1 - ys + 1, c); } }
const limb = (x0, y0, x1, y1, c, w) => seg(x0, y0, x1, y1, c, w);
function swingAng(c, t) { const A = ATK[c], d = A.a1 > A.a0 ? 1 : -1; if (t < A.act[0]) return A.a0 - d * 0.5 * ease(max(0, t) / A.act[0]); const u = clamp((t - A.act[0]) / (A.act[1] - A.act[0]), 0, 1), v = clamp((t - A.act[1]) / (A.d - A.act[1]), 0, 1); return A.a0 + (A.a1 - A.a0) * (1 - (1 - u) ** 3) + d * (0.3 * ease(min(1, v * 3)) - 0.16 * ease(clamp(v * 1.5 - 0.5, 0, 1))); }
function heavyAng(t) { if (t < 0.4) { const w = ease(clamp(t / 0.3, 0, 1)); return -2.3 - 0.9 * w + sin(t * 80) * 0.025 * w; } if (t < 0.48) return -3.2 + 4.65 * (t - 0.4) / 0.08; const s = t - 0.48, rc = ease(clamp((t - 0.62) / 0.23, 0, 1)); return 1.45 + 0.14 * exp(-s * 16) * cos(s * 30) - 0.5 * rc * rc; }
function spinAng(t) { return t < 0.05 ? -0.8 * ease(t / 0.05) : -0.8 + (t - 0.05) * 30; } // whirlwind: a short coil, then a steady turn every 0.21 s

// ───────────────────────── weapons ─────────────────────────
const FIRE = { keen: ['#22062a', '#7a1458', '#e03464', '#ff9ac0'], roar: ['#4a0a3a', '#d02a5a', '#ff7aa8', '#ffffff'], dark: ['#12041c', '#3e0f56', '#8a1650', '#e03464'], hot: ['#3a0a04', '#a02408', '#f06a1a', '#ffd27a'], holy: ['#a06a10', '#e8a828', '#ffe690', '#ffffff'] };
// licking tongues of flame along a line: near-black at the root, brightening to the tip, leaning with `drift`
function tongues(x0, y0, x1, y1, n, k, C, drift, sd) { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, m = sin(time * 9 + i * 2.7 + sd) + sin(time * 5.3 - i * 1.23 + sd * 2), hgt = round(k * (2.3 + m * 1.5 + u * 1.5)); if (hgt < 1) continue;
    for (let j = 0; j < hgt; j++) { const v = j / hgt, w = v < 0.4 ? 3 : v < 0.75 ? 2 : 1; R(x - (w >> 1) + round(j * drift + sin(time * 11 + i + j * 0.8) * v * 1.2), y - j, w, 1, C[v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.85 ? 2 : 3]); } } }
// the warrior's greatsword: a dark slab longer than he is tall. (hx, hy) is the hand at the guard, L2 the blade length, cut < L2 buries the point
function blade(hx, hy, ang, L2, wr, k, cut, drift, lv = 1, beat = 0) { const ca = cos(ang), sa = sin(ang), e = ca >= 0 ? -1 : 1, O = '#030206', P = (t, q) => [round(hx + ca * t - sa * q * e), round(hy + sa * t + ca * q * e)];
  const full = !(cut < L2 - 10), c1 = full ? L2 - 10 : cut, body = full ? [P(8, 4), P(L2 - 10, 4), P(L2, -1), P(L2 - 4, -4), P(8, -4)] : [P(8, 4), P(cut, 4), P(cut, -4), P(8, -4)];
  { const a = P(-6, 0), b = P(3, 0), pm = P(-8, 0); seg(a[0], a[1], b[0], b[1], O, 4); seg(a[0], a[1], b[0], b[1], wr ? '#4a2014' : '#4a2630', 2); for (let t = -5; t < 2; t += 3) { const q = P(t, 0); R(q[0], q[1], 1, 1, wr ? '#a85a2a' : '#8a4654'); }
    R(pm[0] - 2, pm[1] - 2, 5, 5, O); R(pm[0] - 1, pm[1] - 1, 3, 3, wr ? '#4a1a14' : '#3a3650'); R(pm[0], pm[1], 1, 1, wr ? '#ffb04a' : '#e03464'); }
  polyFill([P(3, 3), P(9, 3), P(9, -3), P(3, -3)], O, 1); polyFill(body, O, 1);
  polyFill(body, wr ? '#100606' : '#1b1826', 0); polyFill([P(8, 2), P(c1, 2), P(c1, 4), P(8, 4)], wr ? '#2a0e0a' : '#454060', 0); polyFill([P(8, -4), P(c1 + (full ? 5 : 0), -4), P(c1 + (full ? 4 : 0), -3), P(8, -3)], wr ? '#0a0404' : '#0c0a14', 0);
  { const a = P(9, 4), b = P(c1, 4), f0 = P(11, 0), f1 = P(min(c1 - 2, L2 - 17), 0), r0 = P(4, 0), r1 = P(8, 0); seg(a[0], a[1], b[0], b[1], wr ? '#e8823a' : lv > 0.95 ? '#ffb0d0' : lv > 0.7 ? '#e85a94' : '#9892ba'); if (full) { const tp = P(L2, -1); seg(b[0], b[1], tp[0], tp[1], wr ? '#ffd27a' : lv > 0.7 ? '#ffd0e4' : '#c4bfe0'); }
    seg(f0[0], f0[1], f1[0], f1[1], wr ? '#050202' : '#07050c', 2); seg(r0[0], r0[1], r1[0], r1[1], wr ? '#221010' : '#2e2a40', 3); }
  for (const t of [19, 31, 42]) if (t < c1 - 2) { const q = P(t, 4); R(q[0], q[1], 2, 1, O); const s2 = P(t + 4, -2); R(s2[0], s2[1], 1, 1, wr ? '#7a2a14' : '#5a5478'); }
  { const lit = wr ? 9 : clamp(lv / 0.25, 0, 1) * 5.2, hot = wr || lv > 0.45; // runes wake one after another from the hilt, then start to pulse
    for (let t = 14, i = 0; t < min(c1 - 1, L2 - 17); t += 5, i++) { const on = i < lit, pu = on && hot ? sin(time * (4 + lv * 5) - t * 0.32) : on ? -0.2 : -1, q = P(t, i % 2 ? 0.6 : -0.6); R(q[0], q[1], on ? 2 : 1, on ? 2 : 1, wr ? (pu > 0.2 ? '#fff0c0' : pu > -0.5 ? '#ff8a2a' : '#8a2a0a') : pu > 0.2 ? (lv > 0.95 ? '#ffffff' : '#ff6aa0') : pu > -0.5 ? '#c0307a' : sin(time * 2 + i) > 0.6 ? '#6a2a8a' : '#3a1648'); } }
  // crossguard: a heavy bar with forward-swept tips and a stone that beats with the blade
  polyFill([P(2, -9), P(2, 9), P(5, 9), P(5, -9)], O, 1); polyFill([P(2, -9), P(2, 9), P(5, 9), P(5, -9)], wr ? '#1e0c0c' : '#2a2638', 0); { const a = P(2, 8), b = P(2, -8), c = P(7, 9), d = P(7, -9), m = P(3.5, 0); seg(a[0], a[1], b[0], b[1], wr ? '#4a1a10' : '#565070');
    R(c[0] - 1, c[1] - 1, 3, 3, O); R(d[0] - 1, d[1] - 1, 3, 3, O); R(c[0], c[1], 1, 1, wr ? '#ffb04a' : '#9690b6'); R(d[0], d[1], 1, 1, wr ? '#c8401a' : '#565070'); R(m[0] - 1, m[1] - 1, 3, 3, O); R(m[0], m[1], 2, 2, wr ? '#ffd27a' : sin(time * 5) > 0 ? '#ff6aa0' : '#c0286a'); }
  if (WH || !(k > 0)) return;
  const C = wr ? FIRE.hot : lv > 0.95 ? FIRE.roar : lv > 0.7 ? FIRE.keen : FIRE.dark, a = P(11, 4), b = P(c1 + (full ? 6 : 0), full ? 2 : 4), c = P(13, -4), d = P(c1, -4), n0 = max(2, round((c1 - 8) / 3.2)), n = wr ? n0 : round(n0 * clamp((lv - 0.1) / 0.32, 0, 1));
  if (!wr && lv < 0.2) { const u = (time * 0.6) % 1, q = P(12 + u * (c1 - 14), 4); R(q[0], q[1] - 1, 2, 1, '#7a3aa0'); } // dormant: one faint shimmer crawling the edge
  if (n > 0) { if (wr || lv > 0.45) tongues(c[0], c[1], d[0], d[1], n >> 1, k * 0.55, C, drift, 5); tongues(a[0], a[1], b[0], b[1], n, k * (1 + beat * 0.5), C, drift, 0); }
  if (!wr && lv > 0.95) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 + 0.5 * beat; seg(a[0], a[1] - 1, b[0], b[1] - 1, '#ff7aa8', 3); g.globalAlpha = 1; seg(a[0], a[1], b[0], b[1], '#ffffff'); g.globalCompositeOperation = 'source-over'; }
  if (!wr && lv > 0.7 && sin(time * 31) > 0.2) { g.globalCompositeOperation = 'lighter'; let t0 = 14 + 5 * floor(abs(sin(floor(time * 12) * 7.3)) * 5), p0 = P(t0, 0); for (let j = 1; j <= 3; j++) { const p1 = P(t0 + j * 4, (j % 2 ? 5 : -4) * sin(time * 40 + j)); seg(p0[0], p0[1], p1[0], p1[1], j === 2 ? '#ffffff' : '#c060ff'); p0 = p1; } g.globalCompositeOperation = 'source-over'; } // dark lightning between the runes
  if (wr) { glow(hx + ca * L2 * 0.4, hy + sa * L2 * 0.4, 14, 'rgba(255,90,30,0.9)', 0.3); glow(hx + ca * L2 * 0.85, hy + sa * L2 * 0.85, 13, 'rgba(255,120,40,0.9)', 0.28 + 0.08 * sin(time * 17)); }
  else if (lv > 0.1) glow(hx + ca * L2 * 0.6, hy + sa * L2 * 0.6, 12 + lv * 12 + beat * 4, lv > 0.95 ? 'rgba(255,90,160,0.9)' : 'rgba(190,40,120,0.9)', lv * (0.42 + 0.1 * beat) + 0.03 * sin(time * 6)); }
// the paladin's warhammer: banded oak shaft, a flared striking face, a back spike and a top spike
function hammer(hx, hy, ang, len, lit, lv = 0, beat = 0) { const ca = cos(ang), sa = sin(ang), O = '#0a0c18', k0 = len + 1, P = (t, q) => [round(hx + ca * t - sa * q), round(hy + sa * t + ca * q)];
  { const a = P(-5, 0), b = P(len - 3, 0), pm = P(-7, 0); seg(a[0], a[1], b[0], b[1], O, 4); seg(a[0], a[1], b[0], b[1], '#6a4a24', 2); seg(a[0], a[1], b[0], b[1], '#a07a3c');
    for (const t of [-3, 3, len - 6]) { const q = P(t, 0); R(q[0] - 1, q[1] - 1, 3, 3, '#d89a28'); R(q[0] - 1, q[1] - 1, 1, 1, '#ffe690'); } R(pm[0] - 2, pm[1] - 2, 5, 5, O); R(pm[0] - 1, pm[1] - 1, 3, 3, '#d89a28'); R(pm[0] - 1, pm[1] - 1, 1, 1, '#ffe690'); }
  const blk = [P(k0 - 4, -3), P(k0 - 5, 6), P(k0 + 5, 6), P(k0 + 4, -3)], cap = [P(k0 - 6, 6), P(k0 - 6, 8), P(k0 + 6, 8), P(k0 + 6, 6)], pick = [P(k0 - 3, -3), P(k0 + 3, -3), P(k0, -10)], top = [P(k0 + 4, -2), P(k0 + 4, 2), P(k0 + 9, 0)];
  polyFill(pick, O, 1); polyFill(top, O, 1); polyFill(blk, O, 1); polyFill(cap, O, 1);
  polyFill(pick, lit ? '#e6d8a8' : '#7d90b8', 0); polyFill(top, lit ? '#f0b838' : '#d89a28', 0); polyFill(blk, lit ? '#c2b282' : '#4a5a84', 0);
  { const up = P(k0 - 3, 1)[1] <= P(k0 + 3, 1)[1] ? -1 : 1; polyFill([P(k0 + up * 4.5, -3), P(k0 + up * 5, 6), P(k0 + up, 6), P(k0 + up, -3)], lit ? '#fff4d0' : '#7d90b8', 0); }
  polyFill(cap, lit ? '#ffffff' : '#b9c8e4', 0); { const a = P(k0 - 6, 8), b = P(k0 + 6, 8), c = P(k0 - 5, 3), d = P(k0 + 5, 3), e = P(k0 - 4, -3), f = P(k0 + 4, -3), m = P(k0, 0); seg(a[0], a[1], b[0], b[1], '#ffffff'); seg(c[0], c[1], d[0], d[1], '#d89a28'); seg(e[0], e[1], f[0], f[1], '#7a4e12');
    R(m[0] - 1, m[1] - 1, 3, 3, '#d89a28'); R(m[0], m[1], 1, 1, '#fff8d8'); }
  if (WH) return;
  if (lit) { const a = P(k0 - 6, -4), b = P(k0 + 7, -2); tongues(a[0], a[1], b[0], b[1], 4, 1.4, FIRE.holy, 0, 3); }
  else if (lv > 0.45) { const a = P(k0 - 5, -4), b = P(k0 + 6, -2); tongues(a[0], a[1], b[0], b[1], 3, 0.5 + lv * 0.8 + beat * 0.4, FIRE.holy, 0, 3); }
  const cx = hx + ca * k0, cy = hy + sa * k0;
  if (!lit && lv > 0.2) { g.globalCompositeOperation = 'lighter'; const m = P(k0, 2); g.globalAlpha = min(1, lv * 1.4); R(m[0] - 2, m[1] - 2, 5, 5, lv > 0.7 ? '#ffffff' : '#ffe690'); R(m[0] - 4, m[1], 9, 1, '#fff6d0'); R(m[0], m[1] - 4, 1, 9, '#fff6d0'); // the head's heart lights first, then rays, then a ringing halo of its own
    if (lv > 0.45) { const nr = lv > 0.95 ? 8 : lv > 0.7 ? 6 : 4; for (let i = 0; i < nr; i++) { const a = i / nr * PI * 2 + time * 1.4, r = 5 + 13 * lv + 4 * beat + 2 * sin(time * 8 + i * 2); g.globalAlpha = 0.25 + 0.6 * lv; seg(cx + cos(a) * 6, cy + sin(a) * 6, cx + cos(a) * r, cy + sin(a) * r, i % 2 ? '#ffe690' : '#ffffff'); } }
    if (lv > 0.95) { const u = (time * 1.1) % 1, r = round(7 + u * 12); g.globalAlpha = 0.7 * (1 - u); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; R(cx + cos(a) * r, cy + sin(a) * r, 2, 2, '#fff6d0'); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  glow(cx, cy, lit ? 17 : 11 + lv * 9 + beat * 3, 'rgba(255,214,120,0.9)', (lit ? 0.5 : 0.16 + lv * 0.4 + beat * 0.1) + 0.06 * sin(time * 6)); }
// weapon trail: a ribbon swept through the samples in h.tr (world space), dissolving row by row as it ages
function ribFill(P, col, thr, sd) { let y0 = 1e9, y1 = -1e9; const n = P.length, xs = []; for (const p of P) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  for (let y = y0; y <= y1; y++) { if (thr > 0 && ((y * 7 + sd * 5) % 9 + 9) % 9 < thr * 9) continue; xs.length = 0; const yc = y + 0.01; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[1] <= yc) !== (b[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((u, v) => u - v);
    for (let i = 0; i + 1 < xs.length; i += 2) { const xa = round(xs[i]), xb = round(xs[i + 1]); R(xa, y, xb - xa + 1, 1, col); } } }
function trailPush(h, F, hx, hy, a, b0, b1, life, m, dtd) { const S = h.tr || (h.tr = []); for (const s of S) s.l -= dtd; while (S.length && (S[0].l <= 0 || S.length > 18)) S.shift();
  const p = S[S.length - 1], s = { x: h.x, y: h.y, F, hx, hy, a, b0, b1, l: life, L: life, m };
  if (p && p.F === F && abs(a - p.a) < 3) { const n = min(4, Math.ceil(abs(a - p.a) / 0.22)) - 1; for (let i = 1; i <= n; i++) { const u = i / (n + 1), q = {}; for (const k in s) q[k] = p[k] + (s[k] - p[k]) * u; q.F = F; q.L = life; q.l = life - dtd * (1 - u); S.push(q); } }
  else s.cut = 1; S.push(s); }
function trailDraw(h, C) { const S = h.tr; if (!S || S.length < 3 || WH) return; let i0 = 0; for (let i = 0; i < S.length; i++) if (S[i].cut) i0 = i; const n = S.length - i0, m = S[S.length - 1].m; if (n < 3 || !(m > 0.03)) return;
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
function drawHero() {
  const h = H0, st = h.st, t = h.t, X = round(h.x - camX), Y = round(h.y), pal = !!h.id, dead = st === 'dead';
  const dtd = clamp(time - (h.pt ?? time), 0, 0.05); h.pt = time; PM = null;
  // form: wrath (warrior) / judgement (paladin); the armour flickers between both looks while it snaps shut
  const wIn = h.wIn > 0 ? h.wIn / 0.5 : 0, wOut = h.wOut > 0 ? min(1, h.wOut / 0.9) : 0, formOn = h.wrath > 0 || pal && h.rad > 0, wr = formOn && !(wIn > 0.55 && floor(time * 30) % 2) || wOut > 0.8 && floor(time * 30) % 2 === 0, wb = formOn ? 1 - wIn : 0;
  const p = HPAL[pal ? (wr ? 3 : 1) : wr ? 2 : 0], rim = wr ? (pal ? '#ffffff' : '#4a1c12') : pal ? '#e6f0ff' : '#a9b6e6', WL = pal ? 30 : 54;
  // ── target pose (local space, facing +x, origin at the feet) ──
  const air = !h.onG && !dead, free = st === 'idle' || st === 'run', br = sin(time * 2.3 + h.id * 1.7), fwd = clamp(h.vx * h.face / 130, -1, 1), skl = st === 'skill' ? h.skill : '', ck = st === 'cast' ? h.ck || '' : '';
  let F = h.face, by = 0, lean = 0, hpx = 0, chy = 0, f1x = -5, f1l = 0, f2x = 5, f2l = 0, hdx = 0, hdy = 0, tw = 0, rate = 20, two = false, ty = 0, q4 = 0, pvx = 0, pvy = -20, beh = false, bury = false, wlK = 1, spn = null, ring = null, snap = false, trl = 0, pose = 0;
  let ang = (pal ? -2.5 : -2.25) + br * 0.03, hx = pal ? 5 : 6, hy = pal ? -23 : -24, ox = pal ? 8 : 3, oy = pal ? -25 : -19;
  if (h.pf && h.pf !== h.face && free && h.onG) h.turn = 0.1; h.pf = h.face; if (!free) h.turn = 0; else if (h.turn > 0) h.turn -= dtd;
  if (free && !air) {
    if (st === 'run') { const s = sin(h.ph), c = cos(h.ph), push = max(0, -c) * abs(s); f1x = -s * 9 - 1; f1l = max(0, -c) * 6 + max(0, s) * 1.5; f2x = s * 9 + 1; f2l = max(0, c) * 6 + max(0, -s) * 1.5; by = abs(s) * 2.4 - 1.2; lean = 3 + c * 0.6; hpx = -s * 0.8; tw = s; hdx = 1; hdy = abs(c) * 0.8 + push;
      if (pal) { ang = -2.5 + c * 0.07 - abs(s) * 0.04; hx = 5 - s * 2; hy = -22 + abs(s) * 1.5; ox = 9 + s * 2; oy = -25 + abs(c); } else { ang = -2.25 + c * 0.06 + abs(s) * 0.04; hx = 6 - s * 1.5; hy = -23 + abs(s) * 1.6; ox = 3 + s * 6; oy = -20 - abs(s) * 2; } }
    else { const ws = sin(time * 0.8), fid = max(0, sin(time * 0.7 + h.id * 2) - 0.9) * 10; chy = br > 0.25 ? -1 : 0; hpx = ws * 0.9; lean = -ws * 0.6; hy += br > 0.6 ? -1 : 0; f2l = max(0, sin(time * 0.8 + 1) - 0.92) * 12; hdx = sin(time * 0.37 + h.id) > 0.93 ? -1 : 0;
      ang -= 0.22 * fid; hy -= 2 * fid; hx -= fid; if (pal) { ox = 8 + ws * 0.6; oy = -25 + (br > 0.4 ? -1 : 0); } else oy = -19 + (br > 0.5 ? -1 : 0);
      if (pal && h.catch > 0) { const e = ease(clamp(h.catch / 0.22, 0, 1)); hx += (9 - hx) * e; hy += (-31 - hy) * e; ang -= 2.6 * e * e; lean -= 2.5 * e; hdx = 1; rate = 50; }
      if (!pal && h.slam > 0) { const k = ease(clamp(h.slam / 0.2, 0, 1)); rate = 34; by += 8 * k; lean += 6 * k; f1x += (-9 - f1x) * k; f2x += (10 - f2x) * k; f2l *= 1 - k; hdx = 1; hdy = 2 * k; tw = k; ang += 3.95 * k; hx += (lean + 6 - hx) * k; hy += (-24 + by * 0.6 - hy) * k; bury = k > 0.5; two = k > 0.3; pose = 1; } }
    lean += fwd * (st === 'run' ? 0.6 : 2); if (fwd < -0.2) { const k = min(1, -fwd * 1.6); lean -= 4 * k; by += 2 * k; f2x = 8 * k + f2x * (1 - k); f2l *= 1 - k; f1x = -3 * k + f1x * (1 - k); f1l *= 1 - k; hdx = -1; } // skid on turn
    if (h.skid > 0) { const k = ease(min(1, h.skid / 0.12)); lean -= 5 * k; by += 3 * k; f2x = 9 * k + f2x * (1 - k); f2l *= 1 - k; f1x = -4 * k + f1x * (1 - k); f1l *= 1 - k; }
    if (h.land > 0 && !pose) { const u = h.land / 0.24, q = u > 0.7 ? (1 - u) / 0.3 : u / 0.7, sq = q * q * (3 - 2 * q); by += 5 * sq; lean += 1.5 * sq; f1x -= 3 * sq; f2x += 3 * sq; hy += 4 * sq; oy += 3 * sq; hdy += sq; }
    if (h.turn > 0.05) { F = -h.face; hdx = -1; tw = -1; lean -= 1; } else if (h.turn > 0) { tw = 1; hdx = 1; } // head leads the turn-around
    if (wb > 0 && !pal) { lean += 3 * wb; by += 2 * wb; hdx += wb; hdy += wb; f1x -= wb; f2x += 2 * wb; } // wrath: hunched and feral
    if (wOut > 0 && !formOn && st === 'idle') { const k = ease(wOut); by += 3 * k; lean += 3 * k; hdy += 2 * k; hy += 3 * k; chy = sin(time * 9) > 0 ? -1 : 0; } // the release: spent, heaving
  }
  if (air && free) { const v = clamp(h.vy / 240, -1, 1), up = max(0, -v), dn = max(0, v), ap = 1 - abs(v), tk = clamp((h.tk || 0) / 0.12, 0, 1);
    f1x = -5 - dn * 2 + ap * 2; f1l = up * 1 + ap * 8 + dn * 5; f2x = 3 + up * 2 + ap * 2 + dn * 2; f2l = up * 7 + ap * 11 + dn * 1.5; lean = 2 * up - 1.5 * dn + fwd; by = -1.5 * up + 2 * ap; hdx = up > 0.3 ? 1 : 0; hdy = dn > 0.4 ? 1 : 0;
    if (tk > 0) { f1l *= 1 - tk; f2l *= 1 - tk * 0.8; f1x = -3; by = -2 * tk; lean = 3 * tk; }
    if (pal) { ang = -2.4 + dn * 0.6; hx = 4 - up; hy = -26 - dn * 8 - ap * 2; ox = 9; oy = -26 - dn * 3; } else { ang = -2.45 + up * 0.25 + dn * 0.6; hx = 5 + dn; hy = -26 - dn * 8 - ap * 2 + up * 2; ox = 6 + dn * 2; oy = -25 - dn * 8 + up * 5; two = dn > 0.5; }
    if (h.flip > 0) { const u = clamp(1 - h.flip / 0.42, 0, 1), ph = min(4, floor(u * 5)); q4 = ph % 4; pvx = 2; pvy = -25; ring = [u * PI * 2, 17]; by = 4; lean = 4; f1x = -2; f1l = 9; f2x = 4; f2l = 12; hdx = 2; hdy = 3; hx = 6; hy = -22; ang = pal ? -2.3 : -2.5; wlK = 0.62; ox = 7; oy = -20; two = false; } }
  if (st === 'atk') { const A = ATK[h.combo], d = A.a1 > A.a0 ? 1 : -1, big = h.combo === 3 ? 1 : 0, w = ease(min(1, t / A.act[0])), u = clamp((t - A.act[0]) / (A.act[1] - A.act[0]), 0, 1), k = t < A.act[0] ? 0 : 1 - (1 - u) ** 3, v = clamp((t - A.act[1]) / (A.d - A.act[1]), 0, 1), rec = ease(v), m = 1 + 0.3 * wb;
    { const pv = d > 0 ? A.a0 : A.a1; ang = pv + (swingAng(h.combo, t) - pv) * (pal ? 0.92 : big ? 0.86 : 0.8); } rate = 70; two = !pal; trl = 1; const cr = pal || big ? 1 : 0.45;
    if (d > 0) { lean = (-(2.5 + big * 1.5) * w * (1 - k) + (7 + big * 2) * k - 2.5 * rec) * m; by = -(1 + big * 2) * w * (1 - k) - big * 3 * sin(u * PI) * (1 - u) + (3 + big * 3) * k * m * cr - 1.5 * rec * cr; f1x = -6 - 2 * k; f1l = big * 2 * w * (1 - k) + 1.5 * k * (1 - rec); f2x = 4 + (6 + big * 2) * k; f2l = sin(k * PI) * (2.5 + big * 2); hpx = 2 * k - rec; hdx = k > 0.5 ? 1 : -w * (1 - k); hdy = k * (1 + big); tw = -w + 2 * k; }
    else { lean = (5 - 2 * w * (1 - k) - 7 * k + 2 * rec) * m; by = (3 + w * (1 - k)) * cr - 5 * k * cr + rec; f1x = -8 + 2 * k; f2x = 9 - 2 * k; f1l = sin(k * PI) * 1.5; f2l = 1.5 * k * (1 - rec); hpx = 1 - 2 * k; hdx = k > 0.5 ? -1 : 1; hdy = -k * (1 - rec); tw = w - 2 * k; }
    if (air) { f1x = -5; f1l = 5 - 2 * k; f2x = 5; f2l = 8 - 5 * k; by = min(by, 2); }
    hx = lean + 2 + cos(ang * 0.6 - 0.2) * 8; hy = -30 + by + sin(ang * 0.6 - 0.2) * (pal ? 7 : 5);
    if (pal) { ox = lean + 6 - 4 * k + (d < 0 ? 3 : 0) + 2 * rec; oy = -26 + by * 0.5 + k * 3; } }
  if (st === 'heavy') { rate = 70; f1x = -8; f2x = 8; ang = heavyAng(t); two = !pal; trl = 1;
    if (t < 0.4) { const w = ease(min(1, t / 0.3)), r = ease(clamp((t - 0.27) / 0.13, 0, 1)); lean = -3.5 * w; by = 3 * w - 6 * r; hdx = -w; hdy = -r; tw = -w; f2l = r * 3; hpx = -w; }
    else if (t < 0.48) { const u = (t - 0.4) / 0.08; lean = -3.5 + 11 * u; by = -3 + 11 * u; f2x = 8 + 4 * u; f1x = -8 - u; f1l = 2 * u; hpx = 2 * u; hdx = 1; hdy = 2 * u; tw = 2 * u; }
    else { const s = t - 0.48, rc = ease(clamp((t - 0.62) / 0.23, 0, 1)); lean = 7.5 - 4 * rc; by = 8 * (1 - rc) + 1.5 * exp(-s * 12) * cos(s * 26); f2x = 12 - 3 * rc; f1x = -9 + 2 * rc; f1l = 2 * (1 - rc); hpx = 2 - 2 * rc; hdx = 1; hdy = 2 * (1 - rc); tw = 2 - 2 * rc; }
    hx = lean + 2 + cos(ang * 0.6 - 0.2) * 8; hy = -30 + by + sin(ang * 0.6 - 0.2) * 7; if (pal) { ox = lean + 4; oy = -25 + by * 0.6; } }
  if (st === 'cast') { rate = 70; f1x = -6;
    if (ck === 'kast') { const w = ease(min(1, t / 0.07)), rc = ease(clamp((t - 0.2) / 0.16, 0, 1)); lean = -3 + 9 * w - 3 * rc; by = 2 * w - rc; f1x = -8; f1l = 2 * w * (1 - rc); f2x = 5 + 5 * w - 2 * rc; hdx = w > 0.5 ? 1 : -1; hdy = w; tw = -1 + 2 * w; hpx = w; hx = lean - 6 + 17 * w - 3 * rc; hy = -41 + 13 * w + 3 * rc; ang = -2.3 + 2.2 * w; ox = lean + 6 - 6 * w + 3 * rc; oy = -25 + 2 * w; }
    else if (ck === 'vigd') { const w = ease(min(1, t / 0.07)), rc = ease(clamp((t - 0.28) / 0.08, 0, 1)), k = w * (1 - rc * 0.6); lean = 3 * k; by = 8 * k - 2 * (1 - w); f1x = -8; f2x = 7; hdx = 1; hdy = 2 * k; hpx = k; ang = -1.72 + 0.12 * w; hx = lean + 5 + 4 * w; hy = -40 + 26 * k + 12 * (w - k); ox = lean + 6; oy = -24 + by * 0.6; }
    else { const u = ease(clamp(t / 0.14, 0, 1)), k = ease(clamp((t - 0.14) / 0.1, 0, 1)), rc = ease(clamp((t - 0.26) / 0.1, 0, 1)); rate = 45; lean = -3 * u * (1 - k) + 4 * k - 3 * rc; by = 1.5 * u - k; f2x = 5 + 2 * k; hdx = k > 0.5 ? 1 : 0; tw = -u * (1 - k) + k;
      if (pal) { ang = -2.5 + 2.1 * k - 0.5 * rc; hx = lean + 2 + 8 * k; hy = -27 - 3 * k; ox = lean + 5; oy = -25; trl = k > 0 ? 0.6 : 0; } else { ang = -2.5 - 0.35 * k; hx = lean + 2 - 3 * k; hy = -25; ox = lean + 4 + 9 * k - 2 * rc; oy = -27 - 3 * k; } } }
  if (st === 'burst') { rate = 70; f1x = -7; f2x = 7; two = !pal;
    if (t < 0.35) { const u = ease(t / 0.35); ang = -1.57 - (1 - u) * 0.8 + sin(t * 70) * 0.02; hx = 3 + u; hy = -35 - 6 * u; by = 3 * sin(u * PI) - 2 * u; lean = 1 - 2 * u; hdx = -1; hdy = -u; if (pal) { ox = 8; oy = -27 - 4 * u; } }
    else { const s = t - 0.35, rc = ease(clamp((t - 0.6) / 0.2, 0, 1)); ang = 1.57 + 0.12 * exp(-s * 14) * cos(s * 28); hx = 8; hy = -26 + 2 * exp(-s * 12) + (pal ? 4 : 0); by = 7 - 4 * rc; lean = 4 - rc; hdx = 1; hdy = 2 - rc; f2x = 9; bury = true; trl = s < 0.1 ? 1 : 0; if (pal) { ox = 9; oy = -25; } } }
  if (st === 'dash') { const u = min(1, t / 0.2), e = sin(u * PI); rate = 70; lean = 6 + e; by = 3 + e; hpx = 1; f1x = -10 - e; f1l = 1 + e * 2; f2x = 8; f2l = 2 * (1 - u); hdx = 2; hdy = 2; tw = 1;
    if (pal) { ang = 2.75; hx = -3; hy = -22; ox = lean + 8; oy = -25; } else { ang = 2.95; hx = -4; hy = -20; ox = lean + 5; oy = -22; } if (air) { f1l += 3; f2l += 5; } }
  if (st === 'hurt') { const k = 1 - ease(min(1, t / 0.24)); rate = 50; lean = -2 - 5 * k; by = 1 + 2 * k; hdx = -1 - k; hdy = -1; hpx = -k; tw = -1; ang = -0.9 - 0.5 * k + sin(t * 22) * 0.1; hx = -3 - 2 * k; hy = -32 - 4 * k; f1x = -2 - 2 * k; f1l = 3; f2x = 7; f2l = 4 + 4 * k; ox = 6 + 2 * k; oy = -33 - 2 * k; if (pal) { ox = 5; oy = -29; ang = -1.3 - 0.4 * k; } }
  if (st === 'roll') { rate = 70;
    if (pal) { const u = min(1, t / 0.2), b = sin(u * PI), rc = ease(clamp((t - 0.2) / 0.14, 0, 1)); lean = 5 + 2 * b - 2 * rc; by = 3 + b - rc; f1x = -9; f1l = b * 2; f2x = 8 + 2 * b; f2l = b * 2; ang = 2.6; hx = -4; hy = -21; ox = lean + 9 + 4 * b - 3 * rc; oy = -27 - b; hdx = 1; hdy = 1; tw = 1; } // shield bash
    else { const u = min(1, t / 0.34), ph = min(4, floor(u * 5)), k = ph === 0 ? ease(u * 5) : ph === 4 ? 1 - 0.7 * ease(u * 5 - 4) : 1; q4 = ph % 4; pvx = 3; pvy = -18; ty = q4 % 2 ? 7 : 0; ring = [u * PI * 2, 16]; by = 10 * k; lean = 6 * k; f1x = -3; f1l = 2 * k; f2x = 4; f2l = 4 * k; hdx = 2; hdy = 3 * k; ang = -2.3; hx = 6; hy = -17 + 2 * k; wlK = 1 - 0.62 * k; ox = 7; oy = -16; snap = ph > 0 && ph < 4; } }
  if (skl === 'virvel') { rate = 90; two = true; trl = 1; const sf = h.sf || h.face;
    if (t < 0.64) { const th = spinAng(t), c = cos(th), s = sin(th), ac = abs(c), w = ease(min(1, t / 0.05)); F = c >= 0 ? sf : -sf; spn = { th, sg: sf * F }; beh = s < 0; by = 3; lean = 2 * ac * w - 3 * (1 - w); tw = s; hdx = ac > 0.4 ? 1 : 0; hdy = 1; f1x = -2 - 6 * ac; f2x = 2 + 6 * ac; f1l = max(0, s) * 2.5; f2l = max(0, -s) * 2.5; ang = 0.1 + 0.16 * s; hx = lean + 1 + 9 * ac; hy = -29 + by + 2 * s; wlK = max(0.26, ac); trl = 0; }
    else { const e = ease(clamp((t - 0.64) / 0.14, 0, 1)); by = 5 - 2 * e; lean = 6 - 3 * e; f1x = -9; f2x = 10 - 2 * e; hdx = 1; hdy = 1; tw = 1 - e; ang = 0.25 + 0.2 * e; hx = lean + 8; hy = -27 + by; } }
  if (skl === 'fall') { const up = clamp(-h.vy / 260, 0, 1), k = ease(clamp(h.vy / 170 + 0.15, 0, 1)); rate = 60; two = true; trl = k > 0.02 ? 1 : 0; lean = -2 * up + 6 * k; by = -2 * up + 2 * k; f1x = -4 - 5 * k; f1l = 7 + 4 * k; f2x = 4 - k; f2l = 11 - 6 * k; hdx = 1; hdy = 2 * k - up; tw = -up + 2 * k; hpx = k; ang = -2.15 - 0.3 * up + 3.6 * k; hx = lean - 2 + 7 * k; hy = -40 + by + 9 * k; }
  if (dead) { hdx = -1;
    if (t < 0.42) { const a = ease(min(1, t / 0.1)), b = ease(clamp((t - 0.16) / 0.24, 0, 1)); rate = 34; lean = -5 * a - 2 * b; by = 2 * a + 9 * b; hdx = -1 - a; hdy = -a + 2 * b; f1x = -3 - 3 * b; f2x = 6 + 2 * b; f2l = 4 * a * (1 - b); ang = -1.0 + 1.45 * b; hx = -2 + 7 * b; hy = -36 + 19 * b; ox = 6 - 2 * b; oy = -33 + 14 * b; hpx = -b; }
    else { const s = t - 0.42; q4 = 3; pvy = 0; ty = -6 - 4 * exp(-s * 9) * abs(cos(s * 15)); ang = 1.52; hx = -5; hy = -30; f1x = -4; f2x = 5; f2l = 3; lean = -1; ox = 5; oy = -23; } }
  // ── smoothing: every pose value eases toward its target so state changes blend instead of popping ──
  if (two) { ox = hx - cos(ang) * 4; oy = hy - sin(ang) * 4; }
  const tg = { by, lean, hpx, hx, hy, ang, f1x, f1l, f2x, f2l, ox, oy, tw }; let v = h.vp; if (!v || snap || h.pq !== q4) v = h.vp = tg; else { const k = 1 - exp(-rate * dtd); for (const q in tg) { let d = tg[q] - v[q]; if (q === 'ang') d = ((d + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI; v[q] += d * k; } } h.pq = q4;
  const BY = round(v.by), LEAN = round(v.lean), hipX = round(v.hpx), hipY = -19 + BY, shX = hipX + LEAN, shY = hipY - 15 + chy, TW = round(clamp(v.tw, -1, 1)), hX = shX + round(hdx), hY = shY + round(hdy), msx = shX - 2 - TW, msy = shY + 4;
  let HX = v.hx, HY = v.hy, OX = v.ox, OY = v.oy, ANG = v.ang;
  { const dx = HX - msx, dy = HY - msy, d = hypot(dx, dy); if (d > 14) { HX = msx + dx / d * 14; HY = msy + dy / d * 14; } HX = round(HX); HY = round(HY); } // the hand never leaves the arm
  { const sx = shX + 3 + TW, dx = OX - sx, dy = OY - msy, d = hypot(dx, dy); if (d > 14) { OX = sx + dx / d * 14; OY = msy + dy / d * 14; } OX = round(OX); OY = round(OY); }
  // weapon: length, burying, and the ground stops the swing instead of swallowing the blade
  const noW = pal && h.hamOut && !(st === 'atk' || st === 'heavy' || st === 'burst' || ck === 'bolt'), grounded = h.onG && !q4;
  let wl = WL * wlK, cut = 1e9;
  if (grounded && sin(ANG) > 0.05) { const lim = (pal ? -7 : 1) - HY, sa = sin(ANG); if (bury) { if (pal) wl = clamp(lim / sa, 10, wl); else cut = clamp((lim + 2) / sa, 14, wl); } else if (sa * wl > lim) { const a = Math.asin(clamp(lim / wl, -1, 1)); ANG = cos(ANG) >= 0 ? a : PI - a; } }
  { const c = cos(ANG), s = sin(ANG), r = v => { const x = v[0] - pvx, y = v[1] - pvy; return q4 === 1 ? [pvx - y, pvy + x] : q4 === 2 ? [pvx - x, pvy - y] : q4 === 3 ? [pvx + y, pvy - x] : v; }, a = r([shX - 5, shY + 2]), b0 = r([HX + c * 12, HY + s * 12]), b1 = r([HX + c * wl, HY + s * wl]);
    h.cax = a[0] * F * h.face; h.cay = a[1] + ty; if (spn) h.cax = 0; h.bw = [h.x + F * b0[0], h.y + b0[1] + ty, h.x + F * b1[0], h.y + b1[1] + ty]; }
  // weapon trail samples (world space)
  if (dtd > 0) { if (q4 || dead || noW || spn) { if (h.tr) h.tr.length = 0; } else { const pv = h.tp, tip = [h.x + F * (HX + cos(ANG) * wl), h.y + HY + sin(ANG) * wl], sp = pv ? hypot(tip[0] - pv[0], tip[1] - pv[1]) / dtd : 0; h.tp = tip;
      { const rl = formOn ? 1 : h.rl || 0; trailPush(h, F, HX, HY, ANG, pal ? wl - 5 : wl * (0.68 - (formOn ? 0.08 : 0.24 * rl)), pal ? wl + 8 : min(wl, cut), (trl ? 0.12 : 0.11) + (formOn ? 0.03 : 0.07 * rl), pal ? (trl || 0) * (0.55 + 0.45 * rl) : max(trl, clamp(sp / 260, 0, 0.75)) * (0.5 + 0.6 * rl), dtd); } } }
  const blink = h.inv > 0 && st !== 'roll' && st !== 'dash' && !dead && st !== 'burst' && st !== 'skill' && !(st === 'hurt' && t < 0.12) && floor(time * 24) % 2;
  if (blink) return;
  const flashW = st === 'hurt' && t < 0.06 || wIn > 0.8 && wIn < 0.9; if (flashW) WH = true;
  { const sy = h.onG ? Y : GY, w = round(clamp(26 - (sy - Y) / 5, 8, 26)); R(X - (w >> 1), sy, w, 1, 'rgba(0,0,0,0.5)'); R(X - (w >> 1) + 2, sy + 1, w - 4, 1, 'rgba(0,0,0,0.4)'); }
  if (pal && !dead && !WH) { const act = st === 'atk' || st === 'heavy' || st === 'burst' || st === 'roll' ? 1 : 0, pu = 0.5 + 0.5 * sin(time * 3); glow(X, Y - 24, 30 + pu * 4 + act * 8 + wb * 12, 'rgba(255,220,130,0.9)', 0.1 + pu * 0.03 + act * 0.1 + wb * 0.14); }
  if (!WH && (h.gh && h.gh.length || st === 'dash')) { const col = wr ? '#ff7a2a' : pal ? '#ffe2a0' : '#b03a8a'; g.globalCompositeOperation = 'lighter';
    if (h.gh) for (const q of h.gh) dashGhost(round(q.x - camX), round(q.y), q.f, max(0, q.l / 0.26) ** 1.5 * 0.3, col, pal);
    if (st === 'dash') { const fr = floor(time * 40); for (let i = 0; i < 7; i++) { const r1 = (sin(fr * 12.9 + i * 78.2) * 43758.5) % 1, r2 = (sin(fr * 3.1 + i * 41.7) * 2531.3) % 1, ln = 12 + abs(r2) * 26, yy = Y - 3 - round(abs(r1) * 42), x0 = X - h.face * (6 + abs(r2) * 18); g.globalAlpha = 0.25 + abs(r1) * 0.4; R(h.face > 0 ? x0 - ln : x0, yy, round(ln), 1, i % 3 ? col : '#ffffff'); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  drawCape(h);
  // paladin in judgement: wings of light sketched behind him, unfurling on the enter beat and folding on the release
  if (pal && !dead && !WH && (wb > 0 || wOut > 0)) { const k = formOn ? ease(clamp(wb * 1.6, 0, 1)) : ease(wOut), fl = sin(time * 3.2) * 0.07, wx = X + F * (shX - 4), wy = Y + shY + 4 + round(ty); g.globalCompositeOperation = 'lighter';
    for (let s2 = 0; s2 < 2; s2++) for (let i = 0; i < 5; i++) { const a = s2 ? -1.3 + i * 0.2 - fl : -1.8 - i * 0.24 + fl, ln = (s2 ? 30 : 42) * k * (1 - i * 0.11) * (0.94 + 0.06 * sin(time * 7 + i * 1.7)), x1 = wx + F * cos(a) * ln, y1 = wy + sin(a) * ln + i * i * 0.5;
      g.globalAlpha = (s2 ? 0.35 : 0.7) * k; seg(wx + F * cos(a) * 5, wy + sin(a) * 5, x1, y1, '#e8a020', 3); if (!s2) { g.globalAlpha = 0.95 * k; seg(wx + F * cos(a) * 7, wy + sin(a) * 7, x1, y1, i % 2 ? '#fff6d0' : '#ffffff'); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  trailDraw(h, wr ? (pal ? [null, '#ffc850', '#ffffff'] : ['#3a0a04', '#ff5a14', '#ffe0a0']) : pal ? [null, '#d89a28', '#fff6d0'] : ['#1c0626', '#a8163c', '#ff5a9a']);
  g.save(); g.translate(X, Y + round(ty)); g.scale(F, 1); if (q4) { const m = QM[q4]; g.translate(pvx, pvy); g.transform(m[0], m[1], m[2], m[3], 0, 0); g.translate(-pvx, -pvy); }
  const leg = (ox2, fx, fl, far) => { const ax = hipX + ox2, ay = hipY, b2 = -round(fl) - 4; let bx = round(fx); { const dy = b2 - ay, mx = sqrt(max(1, 17.6 * 17.6 - dy * dy)); bx = round(clamp(bx, ax - mx, ax + mx)); }
    const kn = ik(ax, ay, bx, b2, 9, 9, -1), kx = round(kn[0]), ky = round(kn[1]), fy = b2 + 4;
    if (!far) { seg(ax, ay, kx, ky, p.o, 7); seg(kx, ky, bx, b2, p.o, 6); }
    seg(ax, ay, kx, ky, far ? p[1] : p[2], 5); seg(kx, ky, bx, b2, far ? p[1] : p[3], 4);
    if (!far) { seg(ax + 1, ay, kx + 1, ky, p[3], 2); seg(kx + 1, ky + 1, bx + 1, b2, p[4]); seg(kx - 2, ky + 1, bx - 2, b2, rim); R(round((kx + bx) / 2) - 2, round((ky + b2) / 2), 4, 1, pal ? p.g : p[1]); }
    R(kx - 3, ky - 3, 6, 6, p.o); R(kx - 2, ky - 2, 4, 4, far ? p[2] : p[4]); if (!far) { R(kx - 1, ky - 2, 3, 1, p[5]); R(kx, ky, 2, 1, p.g); if (wb > 0.5 && !pal) { R(kx + 2, ky - 4, 2, 2, p.o); R(kx + 3, ky - 5, 1, 1, p[5]); } }
    R(bx - 3, fy - 5, 7, 5, p.o); R(bx + 3, fy - 3, 4, 3, p.o); R(bx - 2, fy - 4, 5, 3, far ? p[1] : p[3]); R(bx + 2, fy - 2, 4, 1, far ? p[1] : p[2]); if (!far) { R(bx - 1, fy - 4, 3, 1, p[5]); R(bx + 5, fy - 2, 1, 1, p[4]); R(bx - 2, fy - 4, 1, 3, rim); R(bx - 2, fy - 1, 7, 1, p[1]); } };
  const arm = (sx, sy, tx, ty2, far) => { const e = ik(sx, sy, tx, ty2, 7, 7.5, 1), ex = round(e[0]), ey = round(e[1]);
    if (!far) { seg(sx, sy, ex, ey, p.o, 6); seg(ex, ey, tx, ty2, p.o, 6); }
    seg(sx, sy, ex, ey, far ? p[1] : p[2], 4); seg(ex, ey, tx, ty2, far ? p[2] : p[3], 4); if (!far) { seg(ex, ey - 1, tx, ty2 - 1, p[4]); R(ex - 2, ey - 2, 5, 5, p.o); R(ex - 1, ey - 1, 3, 3, p[4]); R(ex - 1, ey - 1, 2, 1, p[5]); if (wb > 0.5 && !pal) { R(ex - 3, ey - 3, 2, 2, p.o); R(ex - 4, ey - 4, 1, 1, p[5]); } }
    R(tx - 3, ty2 - 3, 6, 6, p.o); R(tx - 2, ty2 - 2, 4, 4, far ? p[3] : p[4]); if (!far) { R(tx - 2, ty2 - 2, 3, 1, p[5]); R(tx - 2, ty2 + 1, 4, 1, p.g); R(tx + 1, ty2 - 1, 1, 2, p[2]); } };
  const rowX = r => hipX + round(LEAN * (1 - r / 14)), rowY = r => hipY - 14 + r + (r < 7 ? chy : 0);
  const wCol = wr ? (pal ? '#ffe9a8' : '#ff8a3a') : pal ? '#ffe9a8' : '#d05a9a', lvl = formOn ? 1 : clamp((h.rl || 0) + (h.surge > 0 ? h.surge * 0.5 : 0) + (h.flare > 0 ? h.flare * 0.6 : 0), 0, 1.2), beat = lvl > 0.95 && !formOn ? max(0, sin(time * 7.5)) ** 4 + 0.5 * max(0, sin(time * 7.5 - 1.1)) ** 6 : 0,
    fk = pal ? 0 : wr ? (0.55 + h.stream * 0.55 + (trl ? 0.6 : 0) + (st === 'heavy' && t < 0.4 ? t * 2.5 : 0)) * (1.9 + 0.5 * (1 - wb)) : 0.25 + lvl * 2.7 + h.stream * 0.4 * lvl + (trl ? 0.25 + 0.3 * lvl : 0) + (st === 'heavy' && t < 0.4 ? t * 2 : 0) + (h.surge > 0 ? h.surge * 3 : 0), drift = clamp(-h.vx * F / 260, -0.9, 0.9);
  const weapon = () => { if (noW) return; if (pal) hammer(HX, HY, ANG, wl, wr, formOn ? 0 : min(1, lvl), beat); else blade(HX, HY, ANG, wl, wr, fk, cut, drift, wr ? 1 : min(1, lvl), beat); };
  const sAng = sin(ANG), cAng = cos(ANG), wBack = !beh && cAng < 0.25 && sAng < 0.2 && !q4; // carried over the shoulder: the weapon passes behind the helm
  // whirlwind: the far half of the blade's ring, then the blade itself when it is on the far side
  const spinRing = front => { if (!spn || WH) return; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 22; i++) { const a = spn.th - i * 0.13, s = sin(a); if ((s >= 0) !== front) continue; const x = 1 + cos(a) * spn.sg * 50, y = -29 + BY + s * 6, f = (1 - i / 22) ** 1.3; g.globalAlpha = 0.7 * f; R(x - 4, y - 2, 9, 5, wr ? '#ff5a14' : '#a8163c'); g.globalAlpha = 0.6 * f; R(x - cos(a) * spn.sg * 16 - 4, y - 1, 9, 4, wr ? '#a02408' : '#5a1470'); if (i < 7) { g.globalAlpha = 0.9 * f; R(x - 1, y, 4, 1, wr ? '#ffe0a0' : '#ff7ab0'); } } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  spinRing(false);
  if (pal && !dead && !WH) { const hy2 = hY - 15 + round(sin(time * 2) * 0.6), c = wb > 0 || lvl > 0.7 ? '#ffffff' : lvl > 0.3 ? '#ffe690' : '#d8a838'; R(hX - 2, hy2 - 2, 7, 1, c); R(hX - 5, hy2 - 1, 3, 1, c); R(hX + 5, hy2 - 1, 3, 1, c); R(hX - 6, hy2, 1, 1, c); R(hX + 8, hy2, 1, 1, c); } // halo: far half of the ring
  leg(-2 - TW, v.f1x, v.f1l, true);
  if (beh) { weapon(); arm(msx, msy, HX, HY, true); }
  // torso: a shaded plate sprite sheared from hip to shoulder; the chest rows lift with the breath
  { const S = TORSO[pal ? 1 : 0], ty0 = hipY - 14; for (const q of S) { const r = q[1], x = rowX(r) - 6 + q[0]; if (r >= 7) R(x, ty0 + r, q[2], 1, p[q[3]]); if (r <= 7 && (r < 7 || chy)) R(x, ty0 + r + chy, q[2], 1, p[q[3]]); }
    for (let r = 2; r < 10; r++) R(rowX(r) - (r < 3 || r > 7 ? 5 : 6), rowY(r), 1, 1, rim); }
  leg(2 + TW, v.f2x, v.f2l, false);
  // tasset over the near thigh, then the cloth hanging from the belt (ivory tabard / crimson rag) swaying with the stride
  R(hipX - 4, hipY - 1, 8, 8, p.o); R(hipX - 3, hipY - 1, 6, 6, p[2]); R(hipX - 3, hipY - 1, 6, 1, p[4]); R(hipX, hipY, 3, 3, p[3]); R(hipX - 3, hipY + 4, 6, 1, p.g); R(hipX - 3, hipY, 1, 4, rim); R(hipX - 2, hipY + 6, 4, 1, p[1]);
  { const sw = clamp(-h.vx * F / 34, -5, 5) + sin(time * 2.3) * 0.8 + (st === 'run' ? sin(h.ph + 1) * 1.8 : 0) + (air ? clamp(-h.vy / 90, -3, 3) : 0), n = pal ? 13 : 12; for (let j = 0; j < n; j++) { const u = j / (n - 1), x = hipX + 3 + round(sw * u * u + sin(time * 5.5 - j * 0.7) * u * (0.5 + h.stream * 1.2)), y = hipY + 1 + j; if (y > -1) break;
      if (pal) { const o = j > n - 3 ? j - n + 3 : 0, w = 5 - o * 2; R(x - 1 + o, y, w + 2, 1, p.o); R(x + o, y, w, 1, j === n - 3 ? p.g : p.i); if (w > 2) { R(x + o, y, 1, 1, p.j); R(x + o + w - 1, y, 1, 1, p.I); } if (j > 2 && j < 8) R(x + 2, y, 1, 1, p.b); if (j === 4 || j === 5) R(x + 1, y, 3, 1, p.b); }
      else { const w = j > 9 ? 2 + (j & 1) : 4; R(x - 1, y, w + 2, 1, p.o); R(x, y, w, 1, p.c); R(x, y, 1, 1, p.n); if (w > 3) R(x + 3, y, 1, 1, p.C); if (j === 5 || j === 8) R(x + 1, y, 2, 1, p.n); } } }
  if (wBack) weapon();
  // crest: horsehair tail (warrior) / plume (paladin) trailing the head, reacting to speed and falls
  { const n = pal ? 8 : 10, px = hX - (pal ? 3 : 5), py = hY - (pal ? 11 : 9), C3 = pal ? [p.n, p.b, p.B] : [p.n, p.c, p.C]; let lx = px, ly = py;
    for (let i = 0; i < n; i++) { const yy = py + round(sin(time * 8 - i * 0.75) * (0.5 + h.stream * 1.1) * min(1, i / 3) + i * i * (0.12 - h.stream * 0.055) - (air ? clamp(h.vy / 90, -2, 4) * i * 0.3 : 0)); R(px - i - 1, yy - 1, 3, 4, p.o); R(px - i, yy, 2, 2, C3[i % 3 === 1 ? 1 : 2]); R(px - i, yy + 1, 2, 1, C3[0]); lx = px - i; ly = yy; }
    if (wr && !pal && !WH) R(lx - 1, ly - 1, 2, 2, sin(time * 15) > 0 ? '#ffd27a' : '#ff6a1a'); }
  spr(HELM[pal ? 1 : wr ? 2 : 0], hX - (pal ? 6 : 8), hY - 12, { ...p, r: rim });
  if (!pal) { R(hX - 6, hY - 8, 1, 6, rim); if (wOut > 0 && !formOn && !WH) R(hX + 1, hY - 5, 4, 1, sin(time * 20) > 0 ? '#ff8a2a' : p.e); }
  if (!WH && !dead) { const bl = !wr && sin(time * 0.9 + h.id) > 0.985; if (bl) R(hX - (pal ? 3 : 0), hY - 7 + (pal ? 0 : 2), 8, 1, p.k); else glow(hX + (pal ? 2 : 3), hY - (pal ? 7 : 5), wr ? 10 : 7, wr ? (pal ? 'rgba(255,255,220,0.9)' : 'rgba(255,120,40,0.9)') : pal ? 'rgba(255,215,110,0.9)' : 'rgba(255,50,100,0.9)', (wr ? 0.6 : 0.4) + 0.08 * br);
    if (wr && !pal) { const fl = floor(time * 14); R(hX + 6, hY - 6 - (fl & 1), 1, 2, '#ff8a2a'); R(hX + 3, hY - 6 - ((fl >> 1) & 1), 1, 2, '#ffd27a'); } } // eyes: a blink now and then; in wrath they burn
  if (pal && !dead && !WH) { const hy2 = hY - 15 + round(sin(time * 2) * 0.6), c = wb > 0 || lvl > 0.7 ? '#ffffff' : lvl > 0.3 ? '#ffe690' : '#d8a838'; R(hX - 5, hy2 + 1, 3, 1, c); R(hX + 5, hy2 + 1, 3, 1, c); R(hX - 2, hy2 + 2, 7, 1, c);
    if (!formOn && !(wb > 0) && lvl > 0.45) { glow(hX + 1, hy2, 9 + lvl * 5, 'rgba(255,240,170,0.9)', 0.3 * lvl + 0.15 * beat); if (lvl > 0.95) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + time * 0.8, r = 9 + 3 * beat + 2 * sin(time * 6 + i * 2); g.globalAlpha = 0.6; seg(hX + 1 + cos(a) * 5, hy2 + sin(a) * 3, hX + 1 + cos(a) * r, hy2 + sin(a) * r * 0.7, '#ffe690'); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } }
    if (wb > 0) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + time * 0.8, r = 9 + 3 * sin(time * 6 + i * 2); g.globalAlpha = 0.6 * wb; seg(hX + 1 + cos(a) * 5, hy2 + sin(a) * 3, hX + 1 + cos(a) * r, hy2 + sin(a) * r * 0.7, '#ffe690'); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; glow(hX + 1, hy2, 13, 'rgba(255,240,170,0.9)', 0.4 * wb); } }
  // off arm (+ kite shield for the paladin)
  if (!beh) arm(shX + 3 + TW, msy, OX, OY, true);
  if (pal) { const sx = OX - 4, sy = OY - 9; spr(SHLD, sx, sy, p); R(sx + 1, sy + 2, 1, 7, rim); R(sx + 4, sy + 4, 3, 3, p.o); R(sx + 5, sy + 4, 1, 3, p.G); R(sx + 4, sy + 5, 3, 1, p.G); if (!WH && (st === 'roll' || st === 'cast' && ck === 'bolt')) glow(sx + 5, sy + 7, 15, 'rgba(255,225,140,0.9)', 0.35); }
  else if (st === 'cast' && t > 0.1 && !WH) { glow(OX + 3, OY, 10, 'rgba(220,50,120,0.9)', 0.6); R(OX + 3, OY - 3, 1, 7, '#ffb0d0'); R(OX, OY, 7, 1, '#ffb0d0'); R(OX + 2, OY - 1, 3, 3, '#ffffff'); }
  if (!beh && !wBack) weapon();
  // main arm, pauldron (in wrath it grows spines)
  if (!beh) arm(msx, msy, HX, HY, false);
  if (pal) { spr(PAUL[1], shX - 8 - TW, shY - 1, { ...p, r: rim }); R(shX - 8 - TW, shY + 1, 1, 4, rim); }
  else { spr(PAUL[0], shX - 9 - TW, shY - 4, { ...p, r: rim }); R(shX - 9 - TW, shY + 1, 1, 3, rim); R(shX - 8 - TW, shY - 4, 1, 2, rim);
    if (wb > 0) { const l = round(5 * wb); seg(shX - 4 - TW, shY - 1, shX - 5 - TW, shY - 1 - l, p.o, 3); seg(shX - 4 - TW, shY - 1, shX - 5 - TW, shY - 1 - l, p[4]); seg(shX - 8 - TW, shY + 2, shX - 9 - l - TW, shY, p.o, 3); seg(shX - 8 - TW, shY + 2, shX - 8 - l - TW, shY, p[4]); seg(rowX(5) - 6, rowY(5), rowX(5) - 6 - l, rowY(5) - 2, p.o, 2); seg(rowX(8) - 5, rowY(8), rowX(8) - 4 - l, rowY(8) - 1, p.o, 2); } }
  spinRing(true);
  // skill and form effects in the hero's own space
  if (!WH) { g.globalCompositeOperation = 'lighter';
    if (wb > 0 && !pal) { CRACKS.forEach(([r, dx], i) => { const fl = sin(time * 18 + i * 2.3); R(rowX(r) + dx, rowY(r), 1, 1, fl > 0.2 ? '#ffd27a' : '#ff5a1a'); if (fl > 0.6) R(rowX(r) + dx - 1, rowY(r), 3, 1, '#7a1a08'); }); R(shX - 5 - TW, shY + 1, 1, 2, '#ff7a3a'); R(shX - 3 - TW, shY + 2, 2, 1, '#ffd27a'); R(hipX, hipY + 1, 1, 2, '#ff7a3a'); }
    if (wb > 0 && !pal) { g.globalCompositeOperation = 'source-over'; R(msx - 1, msy + 5, 1, 2 + (floor(time * 3) & 1), '#8a0a12'); R(hipX + 3, hipY + 7, 1, 2 + (floor(time * 2.3) & 1), '#8a0a12'); R(HX - 1, HY + 3, 1, 1 + (floor(time * 4) & 1), '#b0101a'); g.globalCompositeOperation = 'lighter'; }
    if (ck === 'kast' && t < 0.16) { const f = 1 - t / 0.16; for (let i = 0; i < 12; i++) { const a = -2.6 + i * 0.21; g.globalAlpha = 0.5 * f * (0.3 + i / 12); R(msx + cos(a) * 15 - 1, msy + sin(a) * 15 - 1, 3, 3, i > 8 ? '#ffffff' : '#ffe9a8'); } for (let i = 0; i < 3; i++) { g.globalAlpha = 0.6 * f; R(HX + 2, HY - 3 + i * 3, round(10 + 8 * f + i * 3), 1, '#fff6d0'); } }
    if (ck === 'vigd') { const u = clamp(t / 0.36, 0, 1), f = sin(u * PI), r = round(8 + 30 * ease(min(1, t / 0.14))); g.globalAlpha = 0.7 * f; R(-r, -1, r * 2, 1, '#ffe690'); R(-(r >> 1), -2, r, 1, '#fff6d0'); R(-1, -4, 3, 3, '#ffffff');
      for (let i = 0; i < 7; i++) { const x = round((i - 3) * 9 + sin(i * 5.1) * 3), hgt = round((14 + 22 * abs(sin(i * 2.3 + 1))) * f * (0.6 + 0.4 * sin(time * 20 + i))); g.globalAlpha = 0.34 * f; R(x - 1, -hgt, 3, hgt, '#ffc850'); g.globalAlpha = 0.6 * f; R(x, -hgt - 2, 1, hgt + 2, '#fff6d0'); } }
    if (!formOn && !dead && !noW && !q4 && lvl > 0.4) { const R2 = min(1, lvl), col = pal ? '#ffd060' : '#c0286a', mx = HX + cAng * wl * 0.6; // the weapon's light on the ground beneath it
      if (h.onG) { const w2 = round(8 + 14 * R2 + 4 * beat); g.globalAlpha = 0.25 + 0.5 * (R2 - 0.4) + 0.15 * beat; R(mx - w2, -1, w2 * 2, 1, col); R(mx - (w2 >> 1), -2, w2, 1, col); if (R2 > 0.95) { g.globalAlpha = 0.3 + 0.3 * beat; R(-16, -1, 32, 1, pal ? '#fff6d0' : '#ff6aa0'); } }
      if (R2 > 0.95) { // ready: an aura crackles round the weapon arm, and the weapon's spirit shows itself above it, forming and dissolving
        for (let k = 0; k < 2; k++) if (sin(time * 23 + k * 4) > -0.2) { let px = msx + rnd(-4, 4), py = msy + rnd(-3, 3); for (let j = 0; j < 3; j++) { const u = (j + 1) / 3, nx = msx + (HX - msx) * u + rnd(-4, 4), ny = msy + (HY - msy) * u + rnd(-4, 4); g.globalAlpha = 0.8; seg(px, py, nx, ny, j % 2 ? '#ffffff' : pal ? '#ffe690' : '#e060ff'); px = nx; py = ny; } }
        if (!pal) { const cyc = (time * 0.55) % 1, a = sin(cyc * PI) ** 0.7, ex = round(HX + cAng * wl * 0.62 + sin(time * 2.1) * 2), ey = round(min(HY + sAng * wl * 0.62, HY) - 17 - 5 * cyc), open = cyc > 0.25 && cyc < 0.8 ? 3 : 1, thr = cyc > 0.7 ? floor(time * 20) % 2 : -1;
          g.globalAlpha = 0.75 * a; for (let r = -open - 1; r <= open + 1; r++) { if ((r & 1) === thr) continue; const hw = 9 - abs(r) * 2 + (abs(r) > open ? -1 : 0); if (hw > 0) R(ex - hw, ey + r, hw * 2 + 1, 1, abs(r) > open ? '#7a1458' : '#e03464'); }
          g.globalAlpha = a; R(ex - 1, ey - open, 2, open * 2 + 1, '#ffffff'); R(ex - 3, ey, 6, 1, '#ffd0e4'); for (let j = 0; j < 3; j++) R(ex - 3 + j * 3 + round(sin(time * 5 + j * 2)), ey + open + 2 + j, 1, 2, '#c0286a'); } } }
    if (h.flare > 0 && !noW && !q4) { const f = h.flare / 0.45, tx = HX + cAng * wl, ty3 = HY + sAng * wl, r = round(4 + 12 * (1 - f)); g.globalAlpha = f; seg(HX + cAng * 9, HY + sAng * 9, tx, ty3, '#ffffff', 2); R(tx - r, ty3, r * 2 + 1, 1, '#ffffff'); R(tx, ty3 - r, 1, r * 2 + 1, '#ffffff'); R(tx - (r >> 1), ty3 - 1, r + 1, 3, wCol); R(tx - 1, ty3 - (r >> 1), 3, r + 1, wCol); } // a stage crossed: the weapon flares
    if (pal && h.catch > 0.1 && free) { g.globalAlpha = (h.catch - 0.1) / 0.12; R(HX - 6, HY, 13, 1, '#ffffff'); R(HX, HY - 6, 1, 13, '#ffffff'); R(HX - 2, HY - 2, 5, 5, '#ffe690'); }
    if (skl === 'fall' && h.vy > 120) { const f = clamp((h.vy - 120) / 200, 0, 1), tx = HX + cAng * wl, ty3 = HY + sAng * wl; for (let i = 0; i < 6; i++) { const x = round(tx - 8 + i * 5 + sin(i * 4.3) * 3 - cAng * 10), ln = round(10 + 18 * abs(sin(i * 2.9 + floor(time * 30)))); g.globalAlpha = 0.4 * f; R(x, ty3 - 26 - ln - i % 3 * 6, 1, ln, i % 2 ? wCol : '#ffffff'); } }
    // charge FX (heavy wind-up / burst raise)
    if (st === 'heavy' && t < 0.4 || st === 'burst' && t < 0.35) { const ch = t / 0.4, ln = pal ? wl + 6 : wl; g.globalAlpha = 0.35 + 0.5 * ch;
      if (random() < 0.4 + ch * 0.5) { let px = HX + cAng * rnd(10, ln - 4), py = HY + sAng * rnd(10, ln - 4); for (let k = 0; k < 4; k++) { const nx = px + rnd(-9, 9), ny = py + rnd(-9, 7); seg(px, py, nx, ny, k % 2 ? '#ffffff' : wCol); px = nx; py = ny; } }
      const tx = HX + cAng * (ln + 2), ty3 = HY + sAng * (ln + 2), r = round(2 + ch * 10 + sin(time * 50) * 2); R(tx - r, ty3, r * 2 + 1, 1, '#ffffff'); R(tx, ty3 - r, 1, r * 2 + 1, '#ffffff'); R(tx - (r >> 1), ty3 - 1, r + 1, 3, wCol); R(tx - 1, ty3 - (r >> 1), 3, r + 1, wCol); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (wb > 0 && !pal) glow(shX, shY + 8, 12, 'rgba(255,90,30,0.9)', (0.12 + 0.06 * sin(time * 20)) * wb); }
  g.restore();
  // tumbling: a curved smear follows the roll / flip so the stepped frames read as one motion
  if (ring && !WH) { const cx = X + F * pvx, cy = Y + round(ty) + pvy; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) for (let s2 = 0; s2 < 2; s2++) { const a = ring[0] - 1.2 - i * 0.24 + s2 * PI; g.globalAlpha = 0.3 * (1 - i / 9); R(cx + F * cos(a) * ring[1] - 1, cy + sin(a) * ring[1] - 1, 3, 3, i < 3 ? '#ffffff' : wCol); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (wb > 0 && !pal && !WH) glow(X, Y - 20, 30, 'rgba(255,80,30,0.8)', (0.1 + 0.04 * sin(time * 20)) * wb);
  if (flashW) WH = false;
}
