/* Askfall: status display and damage numbers. */
/* ---------- status display: blood trough, medallion, rune gem; chunky pixel shapes at full screen resolution ---------- */
const HUD = { els: [], seen: false, on: false };
function hudMake(sl) { const e = document.createElement('div'); e.className = 'hd p' + sl;
  e.innerHTML = '<div class="med"><i></i><span class="t"></span></div><div class="lv t">1</div><div class="hpb"><u class="spk"></u><div class="lag"></div><div class="fill"><b class="dr"></b><b class="dr d2"></b></div><s class="seg"></s><em class="cap"></em></div><div class="mnb"><div></div></div><div class="stb"><div></div></div><div class="xpb"><div></div></div><div class="gem"><i></i></div><div class="sk"><b class="t"></b><b class="t"></b></div><div class="pts t"></div><div class="ch t"><b></b><i></i><s><u></u></s></div>';
  $('hud').appendChild(e); const q = s => e.querySelector(s); return { e, med: q('.med'), em: q('.med span'), lv: q('.lv'), lag: q('.lag'), fill: q('.fill'), mn: q('.mnb div'), st: q('.stb div'), xp: q('.xpb div'), gem: q('.gem'), sk: [...e.querySelectorAll('.sk b')], pts: q('.pts'), ch: q('.ch'), chn: q('.ch b'), chr: q('.ch i'), cht: q('.ch u'), c: {} }; }
drawHud = function () { HUD.seen = true; const used = [];
  heroes.forEach((h, idx) => { const sl = h.slot ?? idx, E = HUD.els[sl] || (HUD.els[sl] = hudMake(sl)), c = E.c, p = h.pg || PROG[0], mhp = h.mhp || 100; used[sl] = 1;
    const set = (k, v, fn) => { if (c[k] !== v) { c[k] = v; fn(v); } }, pc = v => round(clamp(v, 0, 1) * 1000) / 10;
    const hp = pc(h.hp / mhp); if (c.hp !== undefined && hp < c.hp - 0.5) { E.e.classList.remove('hit'); void E.e.offsetWidth; E.e.classList.add('hit'); }
    set('hp', hp, v => E.fill.style.width = v + '%'); set('lag', pc(h.hpLag / mhp), v => E.lag.style.width = v + '%');
    set('mn', pc(h.mana / (h.mmana || 100)), v => E.mn.style.width = v + '%'); set('st', pc(h.stam / 100), v => E.st.style.width = v + '%'); set('xp', pc(p.xp / xpNeed(p.lvl)), v => E.xp.style.width = v + '%');
    set('lvl', p.lvl, v => E.lv.textContent = v); set('cls', h.id ? 1 : 0, v => { E.em.textContent = v ? '☩' : '⚔'; E.e.classList.toggle('pal', !!v); });
    set('flags', (hp < 35 && h.st !== 'dead' ? 'low ' : '') + (h.wrath > 0 ? 'wr ' : '') + (h.st === 'dead' ? 'dead ' : '') + (h.rage >= 100 ? 'full ' : '') + (h.lvlT > 0 ? 'up' : ''), v => { for (const k of ['low', 'wr', 'dead', 'full', 'up']) E.e.classList.toggle(k, v.includes(k)); });
    set('rage', round(clamp(h.rage / 100, 0, 1) * 20) * 5, v => E.gem.style.setProperty('--f', v + '%'));
    const SK = SKILLS[h.id] || [], p2 = twoP && sl === 1, keys2 = p2 ? ['B', 'V'] : ['O', 'P'];
    for (let i = 0; i < 2; i++) { const own = has(h, SK[i]), ok = own && (SK[i] === 'virvel' ? h.stam >= 30 : h.mana >= (SK[i] === 'vigd' ? 40 : 25)); set('sk' + i, own ? (ok ? 2 : 1) : 0, v => { E.sk[i].className = 't' + (v ? ' own' : '') + (v === 2 ? ' ok' : ''); E.sk[i].textContent = v ? keys2[i] : ''; }); }
    set('pts', (p.ap || p.tp) && h.st !== 'dead' ? (p2 ? 'BACKSTEG' : 'TAB') + ' · NYA POÄNG' : '', v => E.pts.textContent = v);
    const chOn = h.chain >= 3 && h.chainT > 0, rk = chOn ? RANKS.filter(r => h.chain >= r[0]).pop() : null;
    set('ch', chOn ? h.chain : 0, v => { E.ch.classList.toggle('on', v > 0); E.chn.textContent = v ? v + ' träffar' : ''; if (v) { E.ch.classList.remove('pop'); void E.ch.offsetWidth; E.ch.classList.add('pop'); } });
    set('rk', rk ? rk[1] : '', v => { E.chr.textContent = v; if (rk) E.chr.style.color = rk[2]; }); if (chOn) set('cht', round(h.chainT / 2.8 * 20) * 5, v => E.cht.style.width = v + '%'); });
  HUD.els.forEach((E, i) => { if (E) E.e.style.display = used[i] ? '' : 'none'; }); };
{ const r3 = render; render = function () { HUD.seen = false; r3(); const on = HUD.seen && !charUI && state === 'play'; if (on !== HUD.on) { HUD.on = on; $('hud').classList.toggle('hide', !on); } }; }

/* ---------- damage numbers: drawn sharp on the light layer, with a punch-in, a tilt and a bleeding fade ---------- */
function hiNums(x, k, cx) { const N = HI.nums; if (!N || !N.length) return; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  for (const n of N) { const u = 1 - n.life / n.max, xp = String(n.v).includes('XP'), sz = (xp ? 5.5 : n.big ? 11 : 7.5) * k, pin = u < 0.14 ? 1 + (1 - u / 0.14) * (n.big ? 1.3 : 0.7) : 1 + max(0, 0.22 - u) * 0.6, a = u < 0.6 ? 0.92 : 0.92 * (1 - (u - 0.6) / 0.4), X = (n.x - cx) * k, Y = n.y * k;
    x.save(); x.translate(X, Y); x.rotate(clamp(n.vx / 14, -1, 1) * 0.16 * (1 - u)); x.scale(pin, pin); x.globalAlpha = max(0, a); x.font = (xp ? '' : 'bold ') + sz + "px 'Old English Text MT',Georgia,serif"; if (xp) x.letterSpacing = 0.12 * sz + 'px';
    x.strokeStyle = 'rgba(8,2,6,0.85)'; x.lineWidth = max(2, sz * 0.22); x.strokeText(n.v, 0, 0);
    if (n.big) { x.shadowColor = n.c === '#ffe08a' ? 'rgba(255,170,40,0.9)' : 'rgba(224,32,44,0.9)'; x.shadowBlur = sz * 0.7; }
    const gr = x.createLinearGradient(0, -sz * 0.5, 0, sz * 0.5); gr.addColorStop(0, u < 0.1 ? '#ffffff' : n.c); gr.addColorStop(0.55, n.c); gr.addColorStop(1, xp ? '#8a5a14' : n.big ? '#c01c20' : '#8a2a2a'); x.fillStyle = gr; x.fillText(n.v, 0, 0); x.shadowBlur = 0; if (xp) x.letterSpacing = '0px';
    if (n.big && u > 0.25) { const d = min(1, (u - 0.25) / 0.5); x.fillStyle = 'rgba(192,20,30,0.9)'; x.fillRect(-sz * 0.18, sz * 0.42, max(1, sz * 0.09), sz * 0.7 * d); x.fillRect(sz * 0.22, sz * 0.42, max(1, sz * 0.07), sz * 0.4 * d); }
    x.restore(); } x.globalAlpha = 1; }
{ const r4 = render; render = function () { HI.nums = fxNums; fxNums = []; try { r4(); } finally { fxNums = HI.nums; } }; }
