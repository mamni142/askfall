/* ---------- settings: rebindable controls for both players ----------
   Opens from the title menu (Kontroller / K) and with Escape during play (which also pauses).
   Choices are stored in localStorage and written straight into the KM key maps that the game reads. */
const SET = { open: false, p: 0, r: 0, listen: false, el: null, store: 'askfall.keys.v1' };
const SACT = [['l', 'GÅ VÄNSTER'], ['r', 'GÅ HÖGER'], ['jump', 'HOPPA'], ['drop', 'HOPPA NER'], ['atk', 'HUGG'], ['heavy', 'TUNGT HUGG'], ['roll', 'RULLA'], ['cast', 'RUNBULT'], ['burst', 'RUNSTÖT · VREDE'], ['sk1', 'FÖRMÅGA 1'], ['sk2', 'FÖRMÅGA 2']];
const SDEF = [{ l: 'KeyA', r: 'KeyD', jump: 'KeyW', drop: 'KeyS', atk: 'KeyJ', heavy: 'KeyK', roll: 'KeyL', cast: 'KeyU', burst: 'KeyI', sk1: 'KeyO', sk2: 'KeyP' },
  { l: 'ArrowLeft', r: 'ArrowRight', jump: 'ArrowUp', drop: 'ArrowDown', atk: 'Comma', heavy: 'Period', roll: 'Slash', cast: 'KeyM', burst: 'KeyN', sk1: 'KeyB', sk2: 'KeyV' }];
const SBAN = ['Enter', 'NumpadEnter', 'Escape', 'Tab', 'Backspace', 'MetaLeft', 'MetaRight', 'ContextMenu', 'F5', 'F11', 'F12'];
const SLIST = ['l', 'r', 'jump', 'drop'];
let SKEY = [{ ...SDEF[0] }, { ...SDEF[1] }];
const SNAME = { Space: 'MELLANSLAG', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Comma: ',', Period: '.', Slash: '-', Minus: '+', Equal: '´', Semicolon: 'Ö', Quote: 'Ä', BracketLeft: 'Å', BracketRight: '¨', Backslash: "'", IntlBackslash: '<', Backquote: '§', ShiftLeft: 'V. SKIFT', ShiftRight: 'H. SKIFT', ControlLeft: 'V. CTRL', ControlRight: 'H. CTRL', AltLeft: 'ALT', AltRight: 'ALT GR', CapsLock: 'CAPS LOCK' };
function setName(c) { if (!c) return '–'; if (SNAME[c]) return SNAME[c]; if (c.startsWith('Key')) return c.slice(3); if (c.startsWith('Digit')) return c.slice(5); if (c.startsWith('Numpad')) return 'NUM ' + c.slice(6).toUpperCase(); return c.toUpperCase(); }
function setIsDef() { return [0, 1].every(p => SACT.every(([a]) => SKEY[p][a] === SDEF[p][a])); }

/* write the chosen keys into the maps the game uses: KM[0] one player, KM[1] and KM[2] the two players */
function setApply() {
  for (const [a] of SACT) {
    const k1 = SKEY[0][a], k2 = SKEY[1][a], list = SLIST.includes(a);
    KM[1][a] = list ? [k1] : k1; KM[2][a] = list ? [k2] : k2;
    if (!list) KM[0][a] = k1;
    else { /* alone at the keyboard the second player's movement keys work too, unless player one uses them for something else */
      const used = Object.values(SKEY[0]), ex = a === 'jump' ? [k2, 'Space'] : [k2];
      KM[0][a] = [k1, ...ex.filter(k => k !== k1 && !used.includes(k))]; }
  }
}
function setSave() { try { if (setIsDef()) localStorage.removeItem(SET.store); else localStorage.setItem(SET.store, JSON.stringify(SKEY)); } catch (e) { } }
function setLoad() { try { const v = JSON.parse(localStorage.getItem(SET.store) || 'null'); if (Array.isArray(v) && v.length === 2) for (const p of [0, 1]) for (const [a] of SACT) if (typeof v[p][a] === 'string') SKEY[p][a] = v[p][a]; } catch (e) { } setApply(); }

function setCss() {
  const s = document.createElement('style'); s.textContent = `
#set{inset:0;z-index:12;pointer-events:auto;text-shadow:none;background:radial-gradient(ellipse at 50% 40%,#12060aee,#040205f6);display:flex;align-items:center;justify-content:center;font-family:Georgia,'Times New Roman',serif;cursor:default}
#set.hide{display:none}
#set .bx{position:relative;width:118rem;padding:3.2rem 4rem 2.6rem;border:.25rem solid #5a1418;outline:.15rem solid #c8963c55;outline-offset:.5rem;background:linear-gradient(#1a090c,#0a0406);box-shadow:0 0 6rem #000,inset 0 0 5rem #000}
#set h3{margin:0;font:400 3.6rem 'Old English Text MT','UnifrakturCook',Georgia,serif;letter-spacing:.5rem;color:#e8c070;text-shadow:0 .25rem 0 #3a0608,0 0 1.6rem #a01818}
#set .sb{margin:.6rem 0 1.8rem;font-size:1.55rem;letter-spacing:.25rem;color:#8a6a52;font-style:italic}
#set table{width:100%;border-collapse:collapse}
#set th{font:400 1.5rem Georgia,serif;letter-spacing:.35rem;color:#c0303a;padding:0 0 .9rem}
#set th:first-child,#set td:first-child{text-align:left;width:40%}
#set td{padding:.28rem 0;font-size:1.65rem;letter-spacing:.2rem;color:#b8a48a;border-top:.1rem solid #2a1014}
#set .k{display:inline-block;min-width:15rem;padding:.42rem 1rem;border:.15rem solid #3a1a1e;background:#0c0507;color:#e8d8b8;letter-spacing:.2rem;cursor:pointer;transition:background .12s,border-color .12s,box-shadow .12s}
#set .k:hover{border-color:#8a3a30;background:#1a0a0c}
#set .k.on{border-color:#c8963c;background:#2a0c10;box-shadow:0 0 1.2rem #a01818,inset 0 0 .8rem #5a0c10;color:#ffe6a0}
#set .k.ls{border-color:#ff5a4a;background:#5a0c10;color:#fff;animation:setp .7s infinite}
#set .k.ch{color:#ffd060}
@keyframes setp{50%{box-shadow:0 0 2rem #ff2a2a,inset 0 0 1rem #a01818}}
#set .ft{display:flex;justify-content:space-between;align-items:center;margin-top:1.8rem}
#set .bt{padding:.55rem 1.8rem;border:.15rem solid #5a1418;background:#12060a;color:#c8963c;font-size:1.5rem;letter-spacing:.3rem;cursor:pointer}
#set .bt:hover{background:#3a0c10;color:#ffe6a0;border-color:#c8963c}
#set .ms{font-size:1.45rem;letter-spacing:.15rem;color:#8a6a52;font-style:italic;flex:1;text-align:center;padding:0 2rem}
#set .ms.w{color:#ff7a5a;font-style:normal}`;
  document.head.appendChild(s);
}
function setDraw(msg, warn) {
  const el = SET.el; if (!el) return;
  let h = `<div class="bx"><h3>${state === 'play' ? 'Paus' : 'Kontroller'}</h3><div class="sb">${state === 'play' ? 'Spelet väntar på dig · Kontroller: välj' : 'Välj'} en ruta och tryck den tangent du vill använda</div><table><tr><th></th><th>SPELARE 1</th><th>SPELARE 2</th></tr>`;
  SACT.forEach(([a, nm], r) => { h += `<tr><td>${nm}</td>`; for (const p of [0, 1]) { const on = SET.p === p && SET.r === r; h += `<td><span class="k${on ? (SET.listen ? ' on ls' : ' on') : ''}${SKEY[p][a] !== SDEF[p][a] ? ' ch' : ''}" data-p="${p}" data-r="${r}">${on && SET.listen ? 'TRYCK EN TANGENT' : setName(SKEY[p][a])}</span></td>`; } h += '</tr>'; });
  h += `</table><div class="ft"><span class="bt" data-b="def">ÅTERSTÄLL</span>${typeof MUS !== 'undefined' ? `<span class="bt" data-b="mus" style="margin-left:1.2rem">MUSIK: ${MUS.nm[MUS.vol]}</span>` : ''}<span class="ms${warn ? ' w' : ''}">${msg || (SET.listen ? 'ESC avbryter' : '↑ ↓ ← → väljer · ENTER byter tangent · ESC stänger')}</span><span class="bt" data-b="x">STÄNG</span></div></div>`;
  el.innerHTML = h;
}
function setBeep(ok) { try { ok ? sfx.ok() : sfx.ui(); } catch (e) { } }
function setShow(v) {
  if (v === SET.open) return; SET.open = v; SET.listen = false;
  if (v) { SET.p = 0; SET.r = 0; try { for (const k in keys) keys[k] = false; } catch (e) { } }
  SET.el.classList.toggle('hide', !v); if (v) setDraw(); setBeep(false);
}
function setBind(code) {
  const a = SACT[SET.r][0], p = SET.p, me = SKEY[p];
  if (SBAN.includes(code)) return setDraw('Den tangenten är upptagen av spelet – välj en annan', true);
  let msg = '';
  for (const q of [0, 1]) for (const [b, nm] of SACT) if (SKEY[q][b] === code && !(q === p && b === a)) { SKEY[q][b] = me[a]; msg = `${setName(code)} användes för ${nm.toLowerCase()} (spelare ${q + 1}) – de bytte plats`; }
  me[a] = code; SET.listen = false; setApply(); setSave(); setBeep(true); setDraw(msg);
}
function setKey(e) {
  const c = e.code;
  if (SET.listen) { if (c === 'Escape') { SET.listen = false; setDraw(); } else setBind(c); return; }
  if (c === 'Escape') return setShow(false);
  if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { SET.listen = true; return setDraw(); }
  const n = SACT.length;
  if (c === 'ArrowUp' || c === 'KeyW') SET.r = (SET.r + n - 1) % n; else if (c === 'ArrowDown' || c === 'KeyS') SET.r = (SET.r + 1) % n;
  else if (c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowRight' || c === 'KeyD') SET.p = 1 - SET.p; else return;
  setBeep(false); setDraw();
}
{
  setCss(); const el = SET.el = document.createElement('div'); el.id = 'set'; el.className = 'ov hide'; ($('stage') || document.body).appendChild(el);
  setLoad();
  /* capture phase on the document, so the game never sees keys pressed while the panel is open */
  const stop = e => { e.stopImmediatePropagation(); e.preventDefault(); };
  document.addEventListener('keydown', e => {
    if (SET.open) { stop(e); if (!e.repeat) setKey(e); return; }
    if (e.code === 'Escape' && !e.repeat && state === 'play' && !(typeof charUI !== 'undefined' && charUI)) { stop(e); setShow(true); }
  }, true);
  document.addEventListener('keyup', e => { if (SET.open) stop(e); }, true);
  el.addEventListener('pointerdown', e => {
    e.stopPropagation(); e.preventDefault(); const t = e.target.closest('[data-p],[data-b]'); if (!t) return;
    if (t.dataset.b === 'x') return setShow(false);
    if (t.dataset.b === 'mus') { mVol((MUS.vol + 1) % 3); setBeep(false); return setDraw(); }
    if (t.dataset.b === 'def') { SKEY = [{ ...SDEF[0] }, { ...SDEF[1] }]; SET.listen = false; setApply(); setSave(); setBeep(true); return setDraw('Alla tangenter är återställda'); }
    SET.p = +t.dataset.p; SET.r = +t.dataset.r; SET.listen = true; setDraw();
  });
  for (const ev of ['mousedown', 'click', 'pointerup']) el.addEventListener(ev, e => e.stopPropagation());
  /* the title menu's Kontroller entry (and K) opens this panel instead of the fixed table */
  if (typeof tmHelp === 'function') tmHelp = function (v) { if (v) setShow(true); };
  /* pause the game while the panel is open */
  const upd0 = update; update = function (dt) { if (SET.open) return; upd0(dt); };
}
