/* Askfall: character screen (attributes and talent tree). */
/* ---------- character screen: attributes and talent tree as a crisp gothic panel over the game ---------- */
const CH = { sig: '', on: false };
const TICO = { blod: '♥', virvel: '❂', bodel: '☠', steg: '➶', fall: '⚔', skarp: '✦', hunger: '☾', glod: '✹', vrede: '♨', tyngd: '⚒', kast: '⚔', dom: '☩', hud: '⛨', varn: '❖', torn: '✴', nad: '✚', vigd: '☼', gryn: '☀' };
function charHtml(s, h) {
  const p = h.pg, cls = h.id ? 1 : 0, p2 = twoP && (h.slot ?? h.id) === 1, need = xpNeed(p.lvl), sk = p2 ? ['B', 'V'] : ['O', 'P'], pct = v => (v >= 0 ? '+' : '') + round(v * 100) + '%';
  let a = ''; ATTR.forEach((A, r) => { a += `<div class="at${s.c === 0 && s.r === r ? ' cur' : ''}" data-c="0" data-r="${r}"><b>${A[1]}</b><i>${A[2]}</i><em>${p[A[0]]}</em>${p.ap > 0 ? '<u>+</u>' : ''}</div>`; });
  let tr = '', tip = ['', '', ''];
  TAL[cls].forEach((B, c) => { tr += `<div class="br"><h5>${B.n}</h5>`; B.t.forEach((t, r) => { const own = !!p.tal[t[0]], av = canLearn(h, c, r), cur = s.c === c + 1 && s.r === r; if (cur) tip = [t[1], t[2].replace('{1}', sk[0]).replace('{2}', sk[1]), own ? 'INLÄRD' : av ? 'TRYCK HUGG FÖR ATT LÄRA' : p.lvl < TREQ[r] ? 'KRÄVER NIVÅ ' + TREQ[r] : r > 0 && !p.tal[B.t[r - 1][0]] ? 'KRÄVER ' + B.t[r - 1][1].toUpperCase() : 'INGA TALANGPOÄNG'];
      tr += (r ? `<div class="ln${p.tal[B.t[r - 1][0]] ? ' on' : ''}"></div>` : '') + `<div class="nd${own ? ' own' : av ? ' av' : ''}${cur ? ' cur' : ''}${t[3] ? ' act' : ''}" data-c="${c + 1}" data-r="${r}"><span data-c="${c + 1}" data-r="${r}">${TICO[t[0]] || '✦'}</span><small>${TREQ[r]}</small></div><div class="nm${own ? ' own' : ''}">${t[1]}</div>`; }); tr += '</div>'; });
  if (s.c === 0) { const long = ['Styrka ökar all skada du gör med vapnet, sex procent per poäng.', 'Smidighet gör dig snabbare, ökar huggtakten och gör rullningen billigare.', 'Livskraft ger tolv mer i maximal hälsa per poäng.', 'Energi ger tolv mer mana per poäng och snabbare återhämtning.']; tip = [ATTR[s.r][1], long[s.r], p.ap > 0 ? 'TRYCK HUGG FÖR ATT LÄGGA EN POÄNG' : 'INGA POÄNG ATT LÄGGA']; }
  return `<div class="fr"><i class="co a"></i><i class="co b"></i><i class="co c"></i><i class="co d"></i>
<a class="x" data-x="1">✕</a><i class="sk">☠</i><header><h2>${cls ? 'Paladinen' : 'Krigaren'}</h2><div class="lv"><span>NIVÅ</span><b>${p.lvl}</b></div><div class="xp"><label>ERFARENHET ${floor(p.xp)} / ${need}</label><div><s style="width:${clamp(p.xp / need * 100, 0, 100)}%"></s></div></div></header>
<section class="l"><h4>EGENSKAPER<span class="${p.ap > 0 ? 'has' : ''}">${p.ap} POÄNG</span></h4>${a}
<dl><dt>Hälsa</dt><dd>${round(h.mhp)}</dd><dt>Mana</dt><dd>${round(h.mmana)}</dd><dt>Skada</dt><dd>${pct(h.dmgM - 1)}</dd><dt>Fart</dt><dd>${pct(h.spdM - 1)}</dd><dt>Huggtakt</dt><dd>${pct(h.atkM - 1)}</dd><dt>Återhämtning</dt><dd>${pct(h.regM - 1)}</dd></dl><div class="emb">${cls ? '☩' : '⚔'}</div></section>
<section class="r"><h4>TALANGER<span class="${p.tp > 0 ? 'has' : ''}">${p.tp} POÄNG</span></h4><div class="tree">${tr}</div></section>
<footer><b>${tip[0]}</b><em>${tip[2]}</em><p>${tip[1]}</p></footer>
<div class="hint">${p2 ? 'PILAR' : 'W A S D'} FLYTTAR &nbsp;·&nbsp; KLICKA, ${p2 ? ',' : 'J'} ELLER ENTER VÄLJER &nbsp;·&nbsp; ${p2 ? 'BACKSTEG' : 'TAB'} STÄNGER</div></div>`;
}
drawChar = function () { const s = charUI, h = heroes[s.p]; if (!h) { charUI = null; return; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(2,1,4,0.78)'; g.fillRect(0, 0, W, H);
  const sig = JSON.stringify([s.p, s.c, s.r, h.pg, h.id]); if (sig !== CH.sig) { CH.sig = sig; chrDeco(); $('chrin').innerHTML = charHtml(s, h); } if (!CH.on) { CH.on = true; $('chr').classList.remove('hide'); } };
{ const r1 = render; render = function () { r1(); if (CH.on && (!charUI || state !== 'play')) { CH.on = false; $('chr').classList.add('hide'); } }; }
/* ---------- character screen: blood decoration, mouse control and click effects ---------- */
function chrDeco() { const d = $('chrdeco'); if (d.childElementCount) return; let h = '';
  for (let i = 0; i < 18; i++) h += `<i class="drip" style="left:${(3 + hash(i, 61) * 94).toFixed(1)}%;--h:${(2 + hash(i, 62) * 9).toFixed(1)}rem;--d:${(5 + hash(i, 63) * 9).toFixed(1)}s;animation-delay:-${(hash(i, 64) * 9).toFixed(1)}s;width:${(0.3 + hash(i, 65) * 0.5).toFixed(2)}rem"></i>`;
  for (const [cx, cy, n, sp] of [[4, 96, 26, 9], [97, 92, 22, 8], [96, 6, 14, 6], [38, 99, 16, 7], [2, 40, 10, 4], [70, 1, 12, 5]]) for (let i = 0; i < n; i++) { const a = hash(i, cx) * 6.28, r = hash(i, cy) ** 1.6 * sp, sz = 0.3 + hash(i, cx + cy) ** 3 * 3.2; h += `<i class="spl" style="left:${(cx + cos(a) * r).toFixed(1)}%;top:${(cy + sin(a) * r * 1.6).toFixed(1)}%;width:${sz.toFixed(2)}rem;height:${(sz * (0.7 + hash(i, 9) * 0.6)).toFixed(2)}rem"></i>`; }
  d.innerHTML = h; }
function bloodBurst(x, y, n, gold) { const f = $('chrfx'); let h = `<i class="ring${gold ? ' g' : ''}" style="left:${x}px;top:${y}px"></i>`; for (let i = 0; i < n; i++) { const a = random() * 6.28, r = (2 + random() * (gold ? 16 : 9)), sz = 0.3 + random() * 0.9; h += `<i class="bl${gold && i % 3 === 0 ? ' g' : ''}" style="left:${x}px;top:${y}px;width:${sz}rem;height:${sz}rem;--dx:${(cos(a) * r).toFixed(1)}rem;--dy:${(sin(a) * r * 0.8 + 3 + random() * 6).toFixed(1)}rem"></i>`; }
  const w = document.createElement('div'); w.innerHTML = h; f.appendChild(w); setTimeout(() => w.remove(), 900); }
{ const C = $('chr'), tgt = e => e.target.closest && e.target.closest('[data-c],[data-x]');
  C.addEventListener('mousemove', e => { const t = tgt(e); if (!t || !charUI || t.dataset.x) return; const c = +t.dataset.c, r = +t.dataset.r; if (charUI.c !== c || charUI.r !== r) { charUI.c = c; charUI.r = r; } });
  C.addEventListener('pointerdown', e => { if (!charUI) return; const t = tgt(e), b = C.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; e.preventDefault(); if (!t) { bloodBurst(x, y, 5, false); return; }
    if (t.dataset.x) { charKey('Tab'); return; } const h = heroes[charUI.p]; if (!h) return; charUI.c = +t.dataset.c; charUI.r = +t.dataset.r; const before = JSON.stringify(h.pg); charKey('Enter'); const ok = JSON.stringify(h.pg) !== before;
    if (ok) { bloodBurst(x, y, charUI.c ? 34 : 16, !!charUI.c); if (charUI.c) { C.classList.remove('fl'); void C.offsetWidth; C.classList.add('fl'); } } else { C.classList.remove('shk'); void C.offsetWidth; C.classList.add('shk'); bloodBurst(x, y, 4, false); } }); }


/* ---------- dialogue box: steady layout while the text types out ----------
   The game writes the typed part into #dlg span. Here the whole line is laid out from the start, with the
   part not yet typed invisible, so words never jump to the next row and the box never changes size mid-line. */
{
  const d = $('dlg'), src = d && d.querySelector('span');
  if (src) {
    const st = document.createElement('style'); st.textContent = '#dlg span{display:none}#dlg p{margin:0;font-size:2.5rem;line-height:1.45;color:#e8dcd0;min-height:2.9em;padding-right:9rem;overflow-wrap:break-word}#dlg p u{text-decoration:none;visibility:hidden}#dlg i{position:absolute;right:2.6rem;bottom:1.4rem;float:none}'; document.head.appendChild(st);
    const p = document.createElement('p'), a = document.createElement('span'), b = document.createElement('u'); a.style.display = 'inline'; p.append(a, b); src.after(p);
    const sync = () => { const shown = src.textContent || ''; let full = shown; try { if (dlgQ.length && typeof dlgQ[0][1] === 'string' && dlgQ[0][1].startsWith(shown)) full = dlgQ[0][1]; } catch (e) { } a.textContent = shown; b.textContent = full.slice(shown.length); };
    new MutationObserver(sync).observe(src, { childList: true, characterData: true, subtree: true }); sync();
  }
}
