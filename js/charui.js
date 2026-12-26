/* Askfall: the interface kit and the character screen.
   Everything here is pixel art drawn in code on the game canvas, in the status display's own language (js/hud.js): ink outline,
   iron and bone bodies in four tones, gold for what the player may act on, blood red for danger, bitmap fonts only.
   The kit (ui...) is free for every team to call. The screen itself is drawn by charDraw(), which js/settings.js calls after the
   whole frame is finished, so nothing of the game (banners, lighting, numbers) lands on top of it.
   Hero progress stays plain data (h.pg); the game's own charKey() still does every purchase, so online play is untouched. */
const UI = { t: 0, hits: [], pan: new Map(), ico: new Map(), dim: [], mx: -1, my: -1, err: 0 };
const UIK = '#050308';
const UIPAL = { k: '#050308', 1: '#383646', 2: '#5e5c78', 3: '#a8a6c2', w: '#ffffff', a: '#5a5048', b: '#8a8474', c: '#d8d0b8', d: '#f0e8d0', g: '#7a5a20', h: '#c8963c', i: '#ffe6a0',
  r: '#5a0810', s: '#b01420', t: '#e02a2a', u: '#ff8a7a', p: '#5a1470', q: '#e02a6a', v: '#ffb0d0', f: '#c8280e', o: '#ff7a3a', y: '#ffe6ae', x: '#1a7a8a', z: '#3fd0c0', e: '#e8fff8', m: '#3a2418', n: '#6a4428', B: '#2636b0', M: '#5a72f0', L: '#9ab0ff' };
/* 14 x 14 drawings; the ink outline is laid under them when they are built, which makes them 16 x 16 */
const UIICO = {
  /* warrior */
  blod: ['......t.......', '......t.......', '.....ttt......', '.....tts......', '....tttss.....', '....tutss.....', '...tuttsss....', '...tuttsss.t..', '...ttttssr.t..', '...tttsssr.ts.', '...sttsssr.ss.', '....sssrr..r..', '.....rrr......', '..............'],
  virvel: ['....3333......', '..33wwww33....', '.33333..333...', '.333......33..', '333........3..', '33....tt...3.2', '33...tuts....2', '2....tsss...22', '2.3...ss....22', '..3........222', '..33......222.', '...333..22222.', '....33222222..', '......2222....'],
  bodel: ['......3333....', '....33w3222...', '...3w332222n..', '..3w3322222n..', '..3332222.nn..', '..t3222..nn...', '..tt22..nn....', '...ts..nn.....', '...t..nn......', '.....nn.......', '....nm........', '...nm.........', '..nm..........', '.mm...........'],
  steg: ['..............', '......nnnn....', '......nnnm....', 'c.....nnnm....', '......nnnm....', '.cc...nhhm....', '......nnnnm...', 'ccc...nnnnnn..', '......nnnnnnn.', '.cc...nnnnnnnm', '......mmmmmmmm', 'c.....aaaaaaaa', '..............', '..............'],
  fall: ['hh............', 'hgh..h........', '.hgih.........', '..ihi.........', '.hi3w3........', '....3w3.......', '.....3w3......', '......3w3....y', '.......3w3..y.', '........3w3y..', '.......y.3w...', '..o.oyy.yy3y.o', '.oooooyyyyooo.', '..f.ff.ff.f.f.'],
  skarp: ['......w.......', '......w.......', '..............', '....ccccc.....', '..ccdddddcc...', '.cddtuttdddc..', 'cdddtkktddddb.', 'cdddtkktddddb.', '.cddsttsdddb..', '..bbdddddbb...', '....bbbbb.....', '..............', '......w.......', '......w.......'],
  hunger: ['......e.......', '.....eze......', '....ezzze.....', '...ezzxzzx....', '..ezzzxzzzx...', '.ezzxzxzxzzx..', 'ezzzzxxxzzzzx.', '.zzzzzxzzzzx..', '..zzzzxzzzx...', '...zzzxzzx....', '....zzxzx.....', '.....zxx......', '......x.......', '..............'],
  glod: ['.........ooo..', '........oyyyo.', '.......oyyeyo.', '.......oyyyyo.', '......ooyyyo..', '.....foooooo..', '....ffooo.....', '...ffoof......', '..f.ffo.......', '.f..ff..f.....', '....f.........', '..f..f........', '..............', '..............'],
  vrede: ['.......q......', '......qq......', '......qq..q...', '..q..qqvq.q...', '..q..qvvq.qq..', '.qq.qqvvqqqq..', '.qqqqvvvvqqq..', '.pqqvvwwvvqq..', '.pqqvwwwwvqqp.', '.pqqvwwwwvqqp.', '.ppqqvwwvqqpp.', '..ppqqvvqqpp..', '...pppqqppp...', '.....pppp.....'],
  /* paladin */
  tyngd: ['..............', '.h3333333332h.', '.h3www333322h.', '.h3333333222h.', '.h3333332222h.', '.g2222222221g.', '.....hnnh.....', '......nn......', '......nn......', '......nn......', '......nm......', '......nm......', '.....hggh.....', '..............'],
  kast: ['..........ii..', '.......3...ii.', '......3w3...i.', '.....3w332..h.', '....3w3322..h.', '.....33222n.h.', '......222nn.h.', '.......2.nn.g.', '..........nng.', '...........nm.', '.g..........m.', '..gg.......g..', '....ggghhgg...', '..............'],
  dom: ['.....iwwi.....', '.....iwwi.....', '.h...iwwi...h.', '.....iwwi.....', '...h.iwwi.h...', '.....iwwi.....', '.h...iwwi...h.', '.....iwwi.....', '...h.iwwi.h...', '.....iwwi.....', '....hiwwih....', '..hhiiwwiihh..', 'ghhhhhhhhhhhhg', '..............'],
  hud: ['..............', '.333333333332.', '.3w3333333322.', '.3333hh333322.', '.3333hh333222.', '.33hhhhhh2222.', '.33hhhhhg2222.', '.3333hg322221.', '..333hg32221..', '..333hg22221..', '...332222211..', '....3222211...', '.....22211....', '......211.....'],
  varn: ['....hhhhhh....', '..hhi....ihh..', '.hi...ii...ih.', '.h....ii....h.', 'h...i.ii.i...h', 'h....iiii....h', 'h.....ii.....h', 'h.....ii.....g', 'h....iiii....g', 'h...i.ii.i...g', '.h....ii....g.', '.hh...ii...gg.', '..hhg....ggg..', '....gggggg....'],
  torn: ['......i.......', '......i.......', '.h....i....h..', '..h..iii..h...', '...h.iwi.h....', '....iiwii.....', 'iiiiwwwwwiiii.', '....iiwii.....', '...h.iwi.h....', '..h..iii..h...', '.h....i....h..', '......i.......', '......i.......', '..............'],
  nad: ['......z.......', '.....zz.......', '.....zez......', '....zzez......', '...zzeezz.....', '...zeeeezz....', '..zzeeeeezz...', '..zeeeeeezx...', '..zeeeeeezx.i.', '..zzeeeezzx.i.', '...zzeezzx.iii', '....xzzxx...i.', '.....xxx....i.', '..............'],
  vigd: ['......i.......', '......i.......', '....iiiii.....', '......i.......', '......i.......', '..h...i...h...', '..h...i...h...', '..h.......h...', '...hhhhhhh....', '.hhiiiiiiihh..', 'hiiiwwwwwiiih.', '.hhiiiiiiihg..', '...ggggggg....', '..............'],
  gryn: ['......i.......', '.i....i....i..', '..i.......i...', '...i.hhh.i....', '....hiiih.....', '...hiiwiih....', 'i.hiiwwwiih.i.', '..hiiwwwiih...', 'ggggggggggggg.', '..............', '..hhhhhhhhh...', '..............', '....ggggg.....', '..............'],
  /* the four attributes */
  str: ['..............', '..........3w..', '.........332..', '........332...', '.......332....', '......332.....', '..h..332......', '...h332.......', '....hh........', '...n.hh.......', '..n....h......', '.m............', '..............', '..............'],
  dex: ['..............', '.........ccd..', '.......cccdc..', '......cccdcc..', '.....cccdccb..', '.....ccdccb...', '....ccdccb....', '....cdcbb.....', '...cdbb.......', '...db.........', '..a...........', '.a............', '..............', '..............'],
  vit: ['..............', '..............', '..tt....tt....', '.tuttttttst...', '.tuttttssss...', '.tttttsssss...', '.ttttssssss...', '..tttsssssr...', '...tsssssr....', '....sssrr.....', '.....srr......', '......r.......', '..............', '..............'],
  ene: ['..............', '......L.......', '.....LM.......', '.....LMM......', '....LMMMB.....', '....LwMMB.....', '...LwMMMMB....', '...LMMMMBB....', '...MMMMMBB....', '....MMBBB.....', '.....BBB......', '..............', '..............', '..............'],
  _: ['..............', '..............', '......i.......', '.....iii......', '....ihhhi.....', '...ihhhhhi....', '..ihhhhhhhg...', '...hhhhhhg....', '....hhhgg.....', '.....hgg......', '......g.......', '..............', '..............', '..............'] };

/* ---------- the kit ---------- */
function uiR(x, y, w, h, c) { if (w <= 0 || h <= 0) return; g.fillStyle = c; g.fillRect(x, y, w, h); }
/* rows the crop mode hides at the foot of the picture: layouts stay clear of them */
function uiCut() { try { const c = typeof FIN !== 'undefined' && FIN ? +FIN.cut : 0; return c > 0 ? min(40, Math.ceil(c)) : 0; } catch (e) { return 0; } }
/* interface text: capitals of the bitmap fonts, typographic marks folded to what the fonts hold */
function uiS(s) { return String(s == null ? '' : s).toUpperCase().replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').replace(/[\u201c\u201d\u201e\u00ab\u00bb\u00a8]/g, '"').replace(/[\u2018\u2019`\u00b4]/g, "'").replace(/[\u00c9\u00c8]/g, 'E').replace(/\u00dc/g, 'U').replace(/\u00a7/g, 'S').replace(/\s+/g, ' '); }
function uiWrap(s, f, wmax) { const out = []; let cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && hfW(f, t) > wmax) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }
/* the world behind an open screen, darkened in three hard steps: a flat tone and an ordered dither of ink */
function uiDim(lv) {
  lv = clamp(lv | 0, 1, 3); let c = UI.dim[lv];
  if (!c) { c = UI.dim[lv] = mk(W, H); const x = c.getContext('2d'), n = [0, 3, 5, 7][lv]; x.fillStyle = 'rgba(5,3,8,' + [0, 0.28, 0.44, 0.56][lv] + ')'; x.fillRect(0, 0, W, H); x.fillStyle = UIK;
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const e = min(px, W - 1 - px, py, H - 1 - py), b = BAYER[(px & 3) + (py & 3) * 4]; if (b < n || (e < 22 && b < 15 - e * 0.6)) x.fillRect(px, py, 1, 1); } }
  g.drawImage(c, 0, 0);
}
/* panels, painted once per size: 0 the great iron frame with thorns and a skull, 1 a sunken well, 2 a plate with a blood edge
   (the dialogue box's sister), 3 a raised iron button, 4 the chosen row in blood and gold, 5 a raised gold-edged tab */
function uiPanel(x, y, w, h, kind) {
  kind = kind | 0; w = max(8, w | 0); h = max(6, h | 0); const key = w + '|' + h + '|' + kind; let c = UI.pan.get(key);
  if (!c) { if (UI.pan.size > 90) UI.pan.clear(); c = mk(w + 8, h + 14); const X = c.getContext('2d'), P = (px, py, pw, ph, col) => { if (pw > 0 && ph > 0) { X.fillStyle = col; X.fillRect(px + 4, py + 10, pw, ph); } };
    const stud = (cx, cy) => { P(cx - 3, cy - 3, 7, 7, UIK); P(cx - 2, cy - 2, 5, 5, '#c8963c'); P(cx - 2, cy - 2, 5, 1, '#ffe6a0'); P(cx - 2, cy - 2, 1, 4, '#ffe6a0'); P(cx - 1, cy + 2, 4, 1, '#7a5a20'); P(cx + 2, cy - 1, 1, 3, '#7a5a20'); P(cx - 2, cy - 2, 1, 1, '#ffffff'); P(cx, cy, 1, 1, '#7a5a20'); };
    if (kind === 0) {
      P(-1, -1, w + 2, h + 2, UIK); P(0, 0, w, h, '#383646'); P(0, 0, w, 1, '#5e5c78'); P(0, 0, 1, h, '#5e5c78'); P(1, h - 1, w - 1, 1, '#14121c'); P(w - 1, 1, 1, h - 1, '#14121c'); P(1, 1, w - 2, 1, '#4a4858'); P(2, 2, w - 4, h - 4, '#2e2c3c'); P(3, 3, w - 6, h - 6, '#1c1a26'); P(4, 4, w - 8, h - 8, UIK); P(5, 5, w - 10, h - 10, '#100c16');
      P(5, 5, w - 10, 1, '#08060c'); P(5, 5, 1, h - 10, '#08060c'); P(6, h - 6, w - 11, 1, '#1c1a26');
      for (let py = 8; py < h - 7; py += 2) for (let px = 8 + (py & 2); px < w - 7; px += 4) if (hash(px, py) > 0.8) P(px, py, 1, 1, '#1a1622');
      for (let px = 26; px < w - 20; px += 28) { P(px, 1, 2, 2, '#a8a6c2'); P(px, 3, 2, 1, '#14121c'); P(px, h - 3, 2, 2, '#5e5c78'); }
      for (let py = 26; py < h - 20; py += 28) { P(1, py, 2, 2, '#a8a6c2'); P(1, py + 2, 2, 1, '#14121c'); P(w - 3, py, 2, 2, '#5e5c78'); }
      /* thorns of bone along the upper edge, as on the action bar; none where the skull sits */
      for (let px = 20; px < w - 16; px += 14) { if (abs(px - (w >> 1)) < 16) continue; P(px - 1, -4, 3, 4, UIK); P(px, -5, 1, 1, UIK); P(px, -4, 1, 3, '#d8d0b8'); P(px, -1, 1, 1, '#f0e8d0'); }
      if (typeof HUDSKULL !== 'undefined') { const ox = (w >> 1) - 4, oy = -6; for (let pass = 0; pass < 2; pass++) HUDSKULL.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { if (!pass) P(ox + i - 1, oy + j - 1, 3, 3, UIK); else P(ox + i, oy + j, 1, 1, HUDPAL[r[i]]); } }); }
      stud(1, 1); stud(w - 2, 1); stud(1, h - 2); stud(w - 2, h - 2);
    } else if (kind === 1) { P(-1, -1, w + 2, h + 2, UIK); P(0, 0, w, h, '#0a0810'); P(0, 0, w, 1, '#050308'); P(0, h - 1, w, 1, '#2e2c3c'); P(w - 1, 1, 1, h - 2, '#1c1a26'); P(0, 1, 1, h - 2, '#07050a');
      for (let py = 3; py < h - 2; py += 2) for (let px = 3 + (py & 2); px < w - 2; px += 4) if (hash(px + 7, py) > 0.84) P(px, py, 1, 1, '#120e18');
    } else if (kind === 2) { P(-1, -1, w + 2, h + 2, UIK); P(0, 0, w, h, '#100c16'); P(0, 0, w, 1, '#5e5c78'); P(0, 1, w, 1, '#383646'); P(0, h - 2, w, 1, '#1c1a26'); P(0, h - 1, w, 1, '#2e2c3c'); P(0, 2, 3, h - 4, '#8a0e16'); P(0, 2, 1, h - 4, '#e02a2a'); P(w - 3, 2, 3, h - 4, '#1c1a26');
      for (let py = 4; py < h - 3; py += 2) for (let px = 6 + (py & 2); px < w - 5; px += 4) if (hash(px, py) > 0.8) P(px, py, 1, 1, '#1a1622');
      for (const [cx, cy] of [[-2, -2], [w - 3, -2], [-2, h - 3], [w - 3, h - 3]]) { P(cx, cy, 5, 5, UIK); P(cx + 1, cy + 1, 3, 3, '#c8963c'); P(cx + 1, cy + 1, 2, 1, '#ffe6a0'); }
    } else if (kind === 3) { P(-1, -1, w + 2, h + 2, UIK); P(0, 0, w, h, '#1c1a26'); P(0, 0, w, 1, '#5e5c78'); P(0, 1, w, 1, '#383646'); P(0, 1, 1, h - 2, '#383646'); P(0, h - 2, w, 1, '#14121c'); P(0, h - 1, w, 1, '#0c0a12'); P(w - 1, 1, 1, h - 2, '#14121c');
    } else if (kind === 4) { P(-1, -1, w + 2, h + 2, UIK); P(0, 0, w, h, '#2a0c12'); P(0, 0, w, 1, '#ffe6a0'); P(0, 1, w, 1, '#c8963c'); P(0, h - 2, w, 1, '#5a0810'); P(0, h - 1, w, 1, '#7a5a20'); P(0, 2, 3, h - 4, '#8a0e16'); P(0, 2, 1, h - 4, '#e02a2a'); P(w - 3, 2, 3, h - 4, '#8a0e16'); P(w - 1, 2, 1, h - 4, '#5a0810');
      for (let py = 3; py < h - 2; py += 2) for (let px = 5 + (py & 2); px < w - 4; px += 4) if (hash(px, py + 3) > 0.78) P(px, py, 1, 1, '#3a1018');
    } else { P(-1, -1, w + 2, h + 1, UIK); P(0, 0, w, h, '#1c1a26'); P(0, 0, w, 1, '#ffe6a0'); P(0, 1, w, 1, '#c8963c'); P(0, 2, 1, h - 2, '#5e5c78'); P(w - 1, 2, 1, h - 2, '#14121c'); }
    UI.pan.set(key, c); }
  g.drawImage(c, x - 4, y - 10);
}
/* a 16 x 16 icon: mode 0 in colour, 1 locked (cold greys), 2 white (the frame it is struck) */
function uiIcon(name, x, y, mode) {
  const rows = UIICO[name] || UIICO._, key = (UIICO[name] ? name : '_') + (mode | 0); let c = UI.ico.get(key);
  if (!c) { c = mk(16, 16); const X = c.getContext('2d'), grey = col => { const v = hex(col), l = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; return l < 50 ? '#1c1a26' : l < 110 ? '#2e2c3c' : l < 180 ? '#383646' : '#5e5c78'; };
    for (let pass = 0; pass < 2; pass++) rows.forEach((r, j) => { for (let i = 0; i < r.length && i < 14; i++) { const ch = r[i]; if (ch === '.' || !UIPAL[ch]) continue; if (!pass) { X.fillStyle = mode === 1 ? '#07050a' : UIK; X.fillRect(i, j, 3, 3); } else { X.fillStyle = mode === 2 ? '#ffffff' : mode === 1 ? (ch === 'k' ? UIK : grey(UIPAL[ch])) : UIPAL[ch]; X.fillRect(i + 1, j + 1, 1, 1); } } });
    UI.ico.set(key, c); }
  g.drawImage(c, x, y);
}
/* a key cap with its sign: st 0 bone, 1 gold (chosen), 2 blood (waiting for a key), 3 dark iron (a second key); small caps carry the 3x5 font */
const UICAP = [['#f0e8d0', '#d8d0b8', '#8a8474', '#5a5048', '#14121c'], ['#ffffff', '#ffe6a0', '#c8963c', '#7a5a20', '#2a1204'], ['#ff8a7a', '#e02a2a', '#8a0e16', '#5a0810', '#ffffff'], ['#5e5c78', '#383646', '#1c1a26', '#14121c', '#a8a6c2']];
function uiCapW(s, small) { return max(small ? 9 : 13, hfW(small ? HF3 : HF5, s) + (small ? 4 : 6)); }
function uiCap(x, y, s, st, small, wmin) {
  const f = small ? HF3 : HF5, tw = hfW(f, s), w = max(uiCapW(s, small), wmin | 0), hh = small ? 9 : 13, C = UICAP[st | 0] || UICAP[0];
  if (typeof uihdCap === 'function' && uihdCap(x, y, w, hh, s, C, f, tw, small)) return w;
  uiR(x, y - 1, w, hh + 2, UIK); uiR(x - 1, y, w + 2, hh, UIK); uiR(x, y, w, hh - 3, C[1]); uiR(x + 1, y, w - 2, 1, C[0]); uiR(x, y + 1, 1, hh - 5, C[0]); uiR(x, y + hh - 3, w, 2, C[2]); uiR(x + 1, y + hh - 1, w - 2, 1, C[3]); uiR(x + w - 1, y + 1, 1, hh - 4, C[2]);
  hfText(f, s, x + ((w - tw) >> 1), y + (small ? 1 : 2), C[4], 0, 3); return w;
}
/* the sign of a key code as it is printed on a Swedish keyboard */
function uiKeyName(c) { if (Array.isArray(c)) c = c[0]; let s = ''; try { s = typeof setName === 'function' ? setName(c) : String(c || '').replace(/^Key|^Digit/, ''); } catch (e) { s = String(c || ''); } return uiS(s); }
/* a row of "caps and a word" groups, centred on cx: [[['A','D'],'SPALT'], ...] */
function uiHints(list, cx, y, col) {
  let w = -14; for (const [caps, word] of list) { for (const k of caps) w += uiCapW(k) + 3; w += hfW(HF5, word) + 15; } let x = round(cx - w / 2);
  for (const [caps, word] of list) { for (const k of caps) x += uiCap(x, y, k, 0) + 3; hfText(HF5, word, x + 1, y + 3, col || '#8a8474', 0, 3); x += hfW(HF5, word) + 15; }
}
/* text mixed with key caps on one line: parts are strings or { k: 'J' }; al 0 left, 1 centred, 2 right */
function uiLine(parts, x, y, col, al, st) {
  let w = 0; for (const p of parts) w += typeof p === 'string' ? hfW(HF5, p) + 4 : uiCapW(p.k) + 4; w -= 4; if (al === 2) x -= w; else if (al === 1) x -= w >> 1;
  for (const p of parts) { if (typeof p === 'string') { hfText(HF5, p, x, y, col, 0, st | 0); x += hfW(HF5, p) + 4; } else x += uiCap(x, y - 3, p.k, 1) + 4; } return w;
}
/* a place the mouse may touch this frame; fn gets 'move' or 'down' and the canvas point */
function uiHit(x, y, w, h, fn) { UI.hits.push({ x, y, w, h, fn }); }
function uiPt(e) { const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return null; return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
/* gold brackets round the chosen thing; they breathe one pixel in two held frames */
function uiBrackets(x, y, w, h, c1, c2) {
  const o = floor(UI.t * 3) & 1, L = 4; x -= o; y -= o; w += o * 2; h += o * 2; const Q = [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]];
  for (const [cx, cy, sx, sy] of Q) { const hx = sx > 0 ? cx : cx - L + 1, vy = sy > 0 ? cy : cy - L + 1; uiR(hx - 1, cy - 1, L + 2, 3, UIK); uiR(cx - 1, vy - 1, 3, L + 2, UIK); }
  for (const [cx, cy, sx, sy] of Q) { const hx = sx > 0 ? cx : cx - L + 1, vy = sy > 0 ? cy : cy - L + 1; uiR(hx, cy, L, 1, c1 || '#ffe6a0'); uiR(cx, vy, 1, L, c1 || '#ffe6a0'); uiR(cx, cy, 1, 1, c2 || '#ffffff'); }
}
/* a candle flame of one-pixel strips with stepped tops, twelve frames a second */
function uiFlame(x, y, seed) {
  const f = floor(UI.t * 12), hgt = [3, 5, 6, 4, 2];
  for (let i = 0; i < 5; i++) { const hh = max(1, hgt[i] + floor(hash(f + i * 3, seed) * 3) - 1), px = x - 2 + i; uiR(px, y - hh, 1, hh, '#c8280e'); if (hh > 2) uiR(px, y - hh + 2, 1, hh - 2, '#ff7a3a'); if (i > 0 && i < 4 && hh > 3) uiR(px, y - hh + 3, 1, hh - 3, '#ffe6ae'); }
  uiR(x, y - 2, 1, 2, '#ffffff');
}

/* ---------- the character screen ---------- */
const CH = { sig: '', on: false, cur: null, t0: -9, last: '', lastH: null, fx: [], no: -9, hit: -9, cx: 0, cy: 0, alc: {}, err: 0 };
const CHT = []; /* extra tabs registered by other files */
/* Other teams add a tab with charTabAdd({ id, name, order, draw(R, h, s), key(code, h, s), click(x, y, h, s), move(x, y, h, s), badge(h), hints(h) }).
   name is shown in the tab strip (capitals). draw gets the content rectangle R = { x, y, w, h } on the canvas with the global g set and
   must stay inside it. key returns true when it used the key; left and right it did not use move to the neighbouring tab. badge
   returns a number or string for a small red marker on the tab, or nothing. hints returns groups for uiHints. Returns the tab's index. */
function charTabAdd(t) { if (!t || !t.id || !t.name) return -1; const i = CHT.findIndex(q => q.id === t.id); if (i >= 0) CHT[i] = t; else CHT.push(t); CHT.sort((a, b) => (a.order || 0) - (b.order || 0)); return CHT.indexOf(t); }
/* open the character screen on a tab ('attr', 'tal' or a registered id) for the hero in slot p */
function charTabOpen(id, p) { p = p | 0; if (state !== 'play' || !heroes[p] || (typeof dlgQ !== 'undefined' && dlgQ.length)) return false; const i = CHT.findIndex(q => q.id === id), s = charUI && charUI.p === p ? charUI : (charUI = { p, c: 0, r: 0 });
  if (i >= 0) { s.tab = i + 1; s.c = 0; s.r = 8; } else { s.tab = 0; s.c = id === 'tal' ? 1 : 0; s.r = 0; } return true; }
function charSig(h) { const p = h.pg; return p ? p.ap + '|' + p.tp + '|' + p.str + '|' + p.dex + '|' + p.vit + '|' + p.ene + '|' + Object.keys(p.tal).length : ''; }
/* the keys this player really holds: online the guest plays its hero with the one-player layout */
function charKm(h) { try { if (typeof netGuest === 'function' && netGuest()) return KM[0]; } catch (e) { } return h.km || KM[0]; }
const CHLONG = ['Styrka ökar all skada du gör med vapnet, sex procent per poäng.', 'Smidighet gör dig snabbare, ökar huggtakten och gör rullningen billigare.', 'Livskraft ger tolv mer i maximal hälsa per poäng.', 'Energi ger tolv mer mana per poäng och snabbare återhämtning.'];
/* the niche the hero stands in, painted once per class and size */
function charAlcove(cls, w, h) {
  const key = cls + '|' + w + '|' + h; if (CH.alc[key]) return CH.alc[key];
  const c = mk(w, h), X = c.getContext('2d'), P = (px, py, pw, ph, col) => { if (pw > 0 && ph > 0) { X.fillStyle = col; X.fillRect(px, py, pw, ph); } }, cx = w >> 1, R = (w >> 1) - 9, fy = h - 20;
  P(0, 0, w, h, UIK); P(1, 1, w - 2, h - 2, '#2e2c3c'); P(1, 1, w - 2, 1, '#5e5c78'); P(1, 1, 1, h - 2, '#5e5c78'); P(2, h - 2, w - 3, 1, '#14121c'); P(w - 2, 2, 1, h - 3, '#14121c'); P(3, 3, w - 6, h - 6, UIK); P(4, 4, w - 8, h - 8, '#1c1a26');
  /* masonry in the spandrels and beside the niche */
  for (let py = 4; py < h - 4; py += 8) { P(4, py + 7, w - 8, 1, '#14121c'); for (let px = 4 + ((py >> 3) & 1) * 9; px < w - 4; px += 18) P(px, py, 1, 7, '#14121c'); P(4, py, w - 8, 1, '#262432'); }
  /* the niche: an arch, three hard bands of depth, a lit left rim and a dark right one */
  for (let py = 8; py < fy; py++) { const t = py - 8, hw = t >= R ? R : round(sqrt(R * R - (R - t) * (R - t))); if (hw < 1) continue;
    P(cx - hw - 1, py, hw * 2 + 2, 1, UIK); P(cx - hw, py, hw * 2, 1, '#0a0810'); const h2 = hw - 7, h3 = hw - 16; if (h2 > 0) P(cx - h2, py, h2 * 2, 1, '#0e0b15'); if (h3 > 0 && py > 22) P(cx - h3, py, h3 * 2, 1, '#131019');
    P(cx - hw - 2, py, 1, 1, '#5e5c78'); P(cx + hw + 1, py, 1, 1, '#14121c'); }
  /* the sign of the class on the back wall, low in value so the hero reads in front of it */
  const C2 = cls ? ['#2a2210', '#3a3018'] : ['#2a0c1e', '#3a1030'], sy = 34;
  if (cls) { P(cx - 2, sy - 16, 4, 62, C2[0]); P(cx - 16, sy, 32, 4, C2[0]); P(cx - 1, sy - 15, 2, 60, C2[1]); P(cx - 15, sy + 1, 30, 2, C2[1]); for (let a = 0; a < 40; a++) { const an = a / 40 * PI * 2, rx = round(cx + cos(an) * 24), ry = round(sy + 2 + sin(an) * 24); P(rx, ry, 2, 2, C2[0]); } }
  else for (let i = -3; i <= 3; i++) { const fh = [22, 38, 30, 54, 34, 42, 20][i + 3], fx = cx + i * 7; for (let k = 0; k < fh; k++) { const ww = max(1, round((1 - k / fh) * 5)), sl = round(k * 0.22); P(fx - (ww >> 1) + sl, fy - 26 - k, ww, 1, k < fh * 0.5 ? C2[1] : C2[0]); } }
  /* the plinth */
  P(10, fy - 1, w - 20, 16, UIK); P(11, fy, w - 22, 1, '#a8a6c2'); P(11, fy + 1, w - 22, 2, '#5e5c78'); P(11, fy + 3, w - 22, 8, '#383646'); P(11, fy + 11, w - 22, 3, '#1c1a26'); P(11, fy, 1, 3, '#ffffff');
  for (let px = 16; px < w - 14; px += 13) P(px, fy + 4, 1, 7, '#2e2c3c'); P(cx - 22, fy + 5, 44, 5, UIK); P(cx - 21, fy + 6, 42, 3, cls ? '#c8963c' : '#8a0e16'); P(cx - 21, fy + 6, 42, 1, cls ? '#ffe6a0' : '#e02a2a');
  /* two brackets for the candles */
  for (const bx of [15, w - 16]) { P(bx - 4, 60, 9, 4, UIK); P(bx - 3, 61, 7, 1, '#5e5c78'); P(bx - 3, 62, 7, 1, '#383646'); P(bx - 2, 52, 5, 9, UIK); P(bx - 1, 53, 3, 8, '#d8d0b8'); P(bx - 1, 53, 1, 8, '#f0e8d0'); P(bx + 1, 54, 1, 7, '#8a8474'); P(bx - 1, 64, 3, 5, UIK); P(bx, 64, 1, 4, '#383646'); }
  return CH.alc[key] = { c, fy, cx };
}
function charBurst(x, y, gold) { for (let i = 0; i < (gold ? 16 : 10); i++) { const a = hash(i, floor(UI.t * 60)) * PI * 2, v = 30 + hash(i, 7) * 60; CH.fx.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 40, t0: UI.t, c: gold ? ['#ffffff', '#ffe6a0', '#c8963c'][i % 3] : ['#ff8a7a', '#e02a2a', '#b01420'][i % 3], s: i % 4 ? 1 : 2 }); } if (CH.fx.length > 80) CH.fx.splice(0, CH.fx.length - 80); }
function charDraw() {
  const s = charUI; if (!s) return; const h = heroes[s.p]; if (!h || !h.pg) return; charWords();
  if (CH.cur !== s) { CH.cur = s; CH.t0 = UI.t; CH.last = charSig(h); CH.lastH = h; CH.fx = []; }
  const p = h.pg, cls = h.id ? 1 : 0, cut = uiCut(), age = UI.t - CH.t0, oy = age < 0.05 ? 4 : age < 0.1 ? 2 : 0, km = charKm(h), slot = (h.slot ?? s.p) ? 1 : 0;
  const X0 = 24, Y0 = 16 + oy, PW = W - 48, PH = H - 30 - cut, LX = X0 + 12, LW = 160, RX = X0 + 184, RW = PW - 196, ty = Y0 + 9, CY = ty + 21, BOT = Y0 + PH - 27, TH = 60, TY = BOT - TH, tabN = s.tab | 0;
  const extra = tabN ? CHT[tabN - 1] : null, page = tabN ? 2 : s.c === 0 ? 0 : 1;
  uiDim(age < 0.05 ? 1 : age < 0.1 ? 2 : 3); uiPanel(X0, Y0, PW, PH, 0);
  /* a purchase shows at once, whoever made it (the host makes the guest's): sparks from the chosen thing and a struck frame */
  { const sg = charSig(h); if (CH.lastH === h && sg !== CH.last) { CH.hit = UI.t; charBurst(CH.cx, CH.cy, page === 1); } CH.last = sg; CH.lastH = h; }
  const bad = UI.t - CH.no < 0.18, jx = bad ? (floor(UI.t * 30) & 1 ? 1 : -1) : 0, struck = UI.t - CH.hit < 0.07;

  /* ----- the tab strip ----- */
  { const tabs = [['EGENSKAPER', p.ap > 0 ? p.ap : 0], ['TALANGER', p.tp > 0 ? p.tp : 0]]; for (const t of CHT) { let b = 0; try { b = t.badge ? t.badge(h) : 0; } catch (e) { } tabs.push([uiS(t.name), b]); }
    const act = tabN ? tabN + 1 : page; let x = RX; uiR(RX - 2, ty + 16, RW + 4, 1, '#5e5c78'); uiR(RX - 2, ty + 17, RW + 4, 1, UIK);
    tabs.forEach(([nm, bd], i) => { const on = i === act, tw = hfW(HF5, nm), w = tw + 14 + (bd ? 11 : 0), yy = on ? ty : ty + 2, hh = on ? 16 : 13;
      if (on) uiPanel(x, yy, w, hh + 1, 5); else { uiR(x - 1, yy - 1, w + 2, hh + 2, UIK); uiR(x, yy, w, hh, '#0c0a12'); uiR(x, yy, w, 1, '#383646'); uiR(x, yy + 1, 1, hh - 1, '#1c1a26'); }
      hfText(HF5, nm, x + 7, yy + (on ? 5 : 4), on ? '#ffe6a0' : '#8a8474', 0, on ? 2 : 3);
      if (bd) { const bx = x + tw + 11, by = yy + (on ? 5 : 4), bs = uiS(bd).slice(0, 4), bw = max(7, hfW(HF3, bs) + 4); uiR(bx - 1, by - 1, bw + 2, 9, UIK); uiR(bx, by, bw, 7, floor(UI.t * 2.5) & 1 ? '#e02a2a' : '#b01420'); uiR(bx, by, bw, 1, '#ff8a7a'); hfText(HF3, bs, bx + ((bw - hfW(HF3, bs)) >> 1), by + 1, '#ffffff', 0, 3); }
      const ti = i; uiHit(x, ty, w, 16, k => { if (k !== 'down') return; if (ti < 2) { if (s.tab || (ti === 0) !== (s.c === 0)) { s.tab = 0; s.c = ti; s.r = 0; try { sfx.ui(); } catch (e) { } } } else if (s.tab !== ti - 1) { s.tab = ti - 1; s.c = 0; s.r = 8; try { sfx.ui(); } catch (e) { } } });
      x += w + 4; });
    /* close */
    const cxx = X0 + PW - 24; uiPanel(cxx, ty, 13, 13, 3); for (let i = 0; i < 7; i++) { uiR(cxx + 3 + i, ty + 3 + i, 1, 1, '#d8d0b8'); uiR(cxx + 9 - i, ty + 3 + i, 1, 1, '#d8d0b8'); } uiHit(cxx - 2, ty - 2, 17, 17, k => { if (k === 'down') charKey('Tab'); }); }

  /* ----- the hero in the alcove ----- */
  { const AW = LW, AH = clamp(PH - 150, 96, 176), ax = LX, ay = Y0 + 10, A = charAlcove(cls, AW, AH); g.drawImage(A.c, ax, ay);
    uiFlame(ax + 15, ay + 52, 3); uiFlame(ax + AW - 16, ay + 52, 8);
    if (typeof uihd === 'function' && uihd() && typeof charFigHD === 'function' && charFigHD(h, ax, ay, AW, AH, A)) { } else if (typeof heroBody === 'function') { let e = null; try { e = heroBody(h); } catch (er) { e = null; }
      if (e && e.c) { g.save(); g.beginPath(); g.rect(ax + 4, ay + 4, AW - 8, AH - 8); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(e.c, 0, 0, HB_W, HB_H, ax + A.cx - HB_X * 2, ay + A.fy - HB_Y * 2, HB_W * 2, HB_H * 2); g.restore(); } }
    if (twoP) { const tg = 'SPELARE ' + (slot + 1), w = hfW(HF5, tg) + 8; uiR(ax + 5, ay + 5, w + 2, 13, UIK); uiR(ax + 6, ay + 6, w, 11, slot ? '#7a5a20' : '#8a0e16'); uiR(ax + 6, ay + 6, w, 1, slot ? '#ffe6a0' : '#e02a2a'); hfText(HF5, tg, ax + 10, ay + 8, '#ffffff', 0, 3); }
    let y = ay + AH + 6; const nm = cls ? 'PALADINEN' : 'KRIGAREN'; hfText(HF5, nm, LX + (LW >> 1), y, cls ? '#ffe6a0' : '#f0dcc0', 1, cls ? 2 : 1, 0, 2); y += 21;
    /* the level on a gold shield, experience in a channel beside it */
    { const sx = LX + 1, sy = y, fill = cls ? '#1c1a3a' : '#2a060c'; uiR(sx - 1, sy - 1, 23, 15, UIK); for (let i = 0; i < 7; i++) { const o = (i * 1.5) | 0; uiR(sx - 1 + o, sy + 14 + i, 23 - o * 2, 1, UIK); }
      uiR(sx, sy, 21, 1, '#ffe6a0'); uiR(sx, sy + 1, 1, 13, '#c8963c'); uiR(sx + 20, sy + 1, 1, 13, '#7a5a20'); uiR(sx + 1, sy + 1, 19, 13, fill);
      for (let i = 0; i < 6; i++) { const o = ((i * 1.5) | 0) + 1, ww = 21 - o * 2; if (ww < 1) break; uiR(sx + o, sy + 14 + i, ww, 1, i < 5 && ww > 2 ? fill : '#7a5a20'); uiR(sx + o, sy + 14 + i, 1, 1, '#c8963c'); uiR(sx + 20 - o, sy + 14 + i, 1, 1, '#7a5a20'); } uiR(sx, sy, 1, 1, '#ffffff');
      hfText(HF7, String(p.lvl), sx + 11, sy + 4, '#ffe6a0', 1, 0);
      const bx = LX + 30, bw = LW - 31, need = xpNeed(p.lvl), fw = round((bw - 2) * clamp(p.xp / need, 0, 1)); hfText(HF5, 'NIVÅ ' + p.lvl, bx, sy, '#c8963c', 0, 3); hfText(HF5, floor(p.xp) + ' / ' + need, bx + bw, sy, '#b8a48a', 2, 3);
      uiR(bx - 1, sy + 11, bw + 2, 8, UIK); uiR(bx, sy + 12, bw, 6, '#1c1408'); uiR(bx, sy + 12, bw, 1, '#0c0804'); uiR(bx + 1, sy + 13, fw, 4, '#c8963c'); uiR(bx + 1, sy + 13, fw, 1, '#ffe6a0'); uiR(bx + 1, sy + 16, fw, 1, '#7a5a20'); if (fw > 1) uiR(bx + fw, sy + 13, 1, 4, '#ffffff'); for (const q of [0.25, 0.5, 0.75]) uiR(bx + round(bw * q), sy + 12, 1, 6, UIK);
      y += 27; }
    /* what the points have made of the hero */
    const pct = v => (v >= 0 ? '+' : '') + round(v * 100) + '%', D = [['HÄLSA', String(round(h.mhp))], ['MANA', String(round(h.mmana))], ['SKADA', pct(h.dmgM - 1)], ['FART', pct(h.spdM - 1)], ['HUGGTAKT', pct(h.atkM - 1)], ['ÅTERHÄMTNING', pct(h.regM - 1)]], room = BOT + 2 - y, lh = clamp(floor(room / D.length), 10, 12);
    D.forEach(([a, b], i) => { const yy = y + i * lh; if (yy + 8 > BOT + 4) return; if (i) uiR(LX, yy - 2, LW, 1, '#1c1a26'); hfText(HF5, a, LX + 2, yy, '#8a8474', 0, 3); hfText(HF5, b, LX + LW - 2, yy, i < 2 ? '#f0dcc0' : b[0] === '+' && b !== '+0%' ? '#ffe6a0' : '#b8a48a', 2, 3); }); }

  /* ----- the pages ----- */
  let tip = null; /* [name, description, status parts, status colour, cost line] */
  if (page === 0) {
    hfText(HF5, 'POÄNG ATT LÄGGA', RX + 2, CY, '#b8a48a', 0, 3); hfText(HF7, String(p.ap), RX + RW - 4, CY - 1, p.ap > 0 ? '#ffe6a0' : '#5e5c78', 2, 0);
    const top = CY + 15, sp = clamp(floor((TY - 4 - top) / 4), 30, 50), rh = sp - 6, rr = clamp(s.r | 0, 0, 3);
    ATTR.forEach((A, r) => { const sel = rr === r, x = RX + (sel ? jx : 0), y = top + r * sp, v = p[A[0]] | 0, mid = y + (rh >> 1);
      uiPanel(x, y, RW, rh, sel ? 4 : 1);
      /* socket and icon */
      const ix = x + 9, iy = mid - 11; uiR(ix - 1, iy - 1, 24, 24, UIK); uiR(ix, iy, 22, 22, '#8a8474'); uiR(ix, iy, 22, 1, '#d8d0b8'); uiR(ix, iy, 1, 21, '#d8d0b8'); uiR(ix + 1, iy + 21, 21, 1, '#5a5048'); uiR(ix + 21, iy + 1, 1, 21, '#5a5048'); uiR(ix + 2, iy + 2, 18, 18, '#0c0a12'); uiIcon(A[0], ix + 3, iy + 3, sel && struck ? 2 : 0);
      hfText(HF5, A[1], x + 40, mid - 10, sel ? '#ffe6a0' : '#e8dcd0', 0, sel ? 2 : 0); hfText(HF5, uiS(A[2]), x + 40, mid + 3, sel ? '#d8d0b8' : '#8a8474', 0, 3);
      /* pips: fifteen sockets, gold where a point is laid */
      const px0 = x + 198; for (let i = 0; i < 15; i++) { const px = px0 + i * 7, on = i < v, fresh = on && i === min(v, 15) - 1 && sel && UI.t - CH.hit < 0.25; uiR(px, mid - 5, 6, 10, UIK); if (on) { uiR(px + 1, mid - 4, 4, 8, fresh ? '#ffffff' : '#c8963c'); if (!fresh) { uiR(px + 1, mid - 4, 4, 2, '#ffe6a0'); uiR(px + 1, mid + 2, 4, 2, '#7a5a20'); uiR(px + 1, mid - 4, 1, 1, '#ffffff'); } } else { uiR(px + 1, mid - 4, 4, 8, '#14121c'); uiR(px + 1, mid + 3, 4, 1, '#2e2c3c'); } }
      hfText(HF7, String(v), x + RW - 44, mid - 4, sel ? '#ffe6a0' : '#d8d0b8', 2, 0);
      /* the spend button */
      const bx = x + RW - 34, by = mid - 9, can = p.ap > 0; uiPanel(bx, by, 24, 18, can ? 3 : 1); const pc = can ? (sel ? '#ffe6a0' : '#c8963c') : '#383646'; uiR(bx + 8, by + 8, 8, 2, pc); uiR(bx + 11, by + 5, 2, 8, pc); if (can && sel) { uiR(bx + 11, by + 5, 2, 1, '#ffffff'); uiR(bx + 8, by + 9, 8, 1, '#c8963c'); }
      if (sel) { CH.cx = px0 + min(v, 14) * 7 + 3; CH.cy = mid; uiBrackets(x - 2, y - 2, RW + 4, rh + 4, bad ? '#e02a2a' : '#ffe6a0', bad ? '#ff8a7a' : '#ffffff'); }
      uiHit(RX, y, RW, rh, k => { if (s.tab) return; s.c = 0; s.r = r; if (k === 'down') charKey('Enter'); }); });
    tip = [ATTR[rr][1], CHLONG[rr] || '', p.ap > 0 ? ['TRYCK', { k: uiKeyName(km.atk) }, 'FÖR ATT LÄGGA EN POÄNG'] : ['INGA POÄNG ATT LÄGGA'], p.ap > 0 ? '#ffe6a0' : '#8a8474', p.ap > 0 ? 'KOSTAR 1 POÄNG' : 'DU FÅR TRE POÄNG PER NIVÅ'];
  } else if (page === 1) {
    hfText(HF5, 'TALANGPOÄNG', RX + 2, CY, '#b8a48a', 0, 3); hfText(HF7, String(p.tp), RX + RW - 4, CY - 1, p.tp > 0 ? '#ffe6a0' : '#5e5c78', 2, 0);
    const top = CY + 15, colH = TY - 5 - top, cw = floor((RW - 12) / 3), sp = clamp(floor((colH - 20) / 3), 40, 62), TR = TAL[cls], sk = [uiKeyName(km.sk1), uiKeyName(km.sk2)];
    TR.forEach((B, c) => { const x = RX + c * (cw + 6), on = s.c === c + 1; uiPanel(x, top, cw, colH, 1);
      /* the branch's name on a hanging plate */
      uiR(x + 5, top - 1, cw - 10, 15, UIK); uiR(x + 6, top, cw - 12, 13, on ? '#5a0810' : '#1c1a26'); uiR(x + 6, top, cw - 12, 1, on ? '#e02a2a' : '#383646'); uiR(x + 6, top + 12, cw - 12, 1, on ? '#2a0408' : '#0c0a12'); for (const rx of [x + 8, x + cw - 10]) { uiR(rx, top + 5, 2, 2, on ? '#ffe6a0' : '#5e5c78'); uiR(rx, top + 7, 2, 1, UIK); }
      hfText(HF5, uiS(B.n), x + (cw >> 1), top + 3, on ? '#ffe6a0' : '#b8a48a', 1, on ? 2 : 3);
      B.t.forEach((t, r) => { const own = !!p.tal[t[0]], av = canLearn(h, c, r), sel = on && s.r === r, ncx = x + (cw >> 1) + (sel ? jx : 0), sy = top + 22 + r * sp, sx = ncx - 13;
        /* the chain down to the next talent: gold links once this one is taken */
        if (r < 2) { const y0 = sy + 42, y1 = top + 22 + (r + 1) * sp - 2, lx = x + (cw >> 1) - 2; if (y1 > y0) { uiR(lx - 1, y0, 5, y1 - y0, UIK); for (let yy = y0; yy < y1; yy++) { const k = (yy - y0) % 4; if (k === 3) continue; uiR(lx, yy, 3, 1, own ? (k === 0 ? '#ffe6a0' : k === 1 ? '#c8963c' : '#7a5a20') : (k === 0 ? '#383646' : k === 1 ? '#2e2c3c' : '#1c1a26')); } } }
        /* the socket: gold when taken, bone when it can be taken, cold iron when locked */
        const F = own ? ['#ffe6a0', '#c8963c', '#7a5a20'] : av ? ['#f0e8d0', '#d8d0b8', '#5a5048'] : ['#383646', '#2e2c3c', '#14121c'];
        uiR(sx - 1, sy - 1, 28, 28, UIK); uiR(sx, sy, 26, 26, F[1]); uiR(sx, sy, 26, 1, F[0]); uiR(sx, sy, 1, 25, F[0]); uiR(sx + 1, sy + 25, 25, 1, F[2]); uiR(sx + 25, sy + 1, 1, 25, F[2]); uiR(sx + 2, sy + 2, 22, 22, UIK); uiR(sx + 3, sy + 3, 20, 20, own ? (cls ? '#1a1608' : '#1c060e') : '#0c0a12'); if (own) uiR(sx, sy, 1, 1, '#ffffff');
        uiIcon(t[0], sx + 5, sy + 5, sel && struck ? 2 : own || av ? 0 : 1);
        if (av && !sel && floor(UI.t * 2) & 1) { for (const [qx, qy] of [[sx - 2, sy - 2], [sx + 26, sy - 2], [sx - 2, sy + 26], [sx + 26, sy + 26]]) { uiR(qx - 1, qy - 1, 4, 4, UIK); uiR(qx, qy, 2, 2, '#ffe6a0'); } }
        /* a tick on what is yours, a lock on what is not yet */
        if (own) { const bx = sx + 20, by = sy - 3, TK = [[5, 0], [4, 1], [0, 2], [3, 2], [1, 3], [2, 3], [2, 4]]; for (const [qx, qy] of TK) uiR(bx + qx - 1, by + qy - 1, 3, 3, UIK); for (const [qx, qy] of TK) uiR(bx + qx, by + qy, 1, 1, qy < 2 ? '#ffffff' : '#ffe6a0'); }
        else if (!av) { const bx = sx + 20, by = sy - 3; uiR(bx - 1, by - 1, 7, 9, UIK); uiR(bx + 1, by, 3, 1, '#a8a6c2'); uiR(bx, by + 1, 1, 2, '#a8a6c2'); uiR(bx + 4, by + 1, 1, 2, '#5e5c78'); uiR(bx + 1, by + 1, 3, 2, '#0c0a12'); uiR(bx, by + 3, 5, 4, '#5e5c78'); uiR(bx, by + 3, 5, 1, '#a8a6c2'); uiR(bx + 2, by + 4, 1, 2, UIK); }
        /* a talent that gives a new ability carries its key */
        if (t[3]) uiCap(sx + 31, sy + 9, sk[t[0] === SKILLS[cls][1] ? 1 : 0], own ? 1 : av ? 0 : 3, true);
        hfText(HF5, 'NIVÅ ' + TREQ[r], sx - 6, sy + 10, p.lvl >= TREQ[r] ? '#5e5c78' : '#b01420', 2, 3);
        hfText(HF5, uiS(t[1]), x + (cw >> 1) + (sel ? jx : 0), sy + 31, own ? '#ffe6a0' : av ? '#e8dcd0' : '#8a8474', 1, 3);
        if (sel) { CH.cx = sx + 13; CH.cy = sy + 13; uiBrackets(sx - 4, sy - 4, 34, 34, bad ? '#e02a2a' : '#ffe6a0', bad ? '#ff8a7a' : '#ffffff');
          const prev = r > 0 && !p.tal[B.t[r - 1][0]] ? B.t[r - 1][1] : '';
          tip = [t[1], t[2].replace(/\[?\{1\}\]?/, sk[0]).replace(/\[?\{2\}\]?/, sk[1]), own ? ['INLÄRD'] : av ? ['TRYCK', { k: uiKeyName(km.atk) }, 'FÖR ATT LÄRA'] : p.lvl < TREQ[r] ? ['KRÄVER NIVÅ ' + TREQ[r]] : prev ? ['KRÄVER ' + uiS(prev)] : ['INGA TALANGPOÄNG'], own ? '#3fd0c0' : av ? '#ffe6a0' : '#e02a2a', own ? '' : 'KOSTAR 1 TALANGPOÄNG · NIVÅ ' + TREQ[r] + (r ? ' · EFTER ' + uiS(B.t[r - 1][1]) : '')]; }
        uiHit(x + 2, sy - 6, cw - 4, min(sp, 46), k => { if (s.tab) return; s.c = c + 1; s.r = r; if (k === 'down') charKey('Enter'); }); }); });
  } else {
    const R = { x: RX, y: CY, w: RW, h: BOT - CY }; g.save(); try { if (extra && extra.draw) extra.draw(R, h, s); else hfText(HF5, 'TOMT', RX + (RW >> 1), CY + 40, '#5e5c78', 1, 3); } catch (e) { if (CH.err++ < 5) console.error('char tab:', e); } g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (extra) uiHit(R.x, R.y, R.w, R.h, (k, x, y) => { try { if (k === 'down' && extra.click) extra.click(x, y, h, s); else if (k === 'move' && extra.move) extra.move(x, y, h, s); } catch (e) { } });
  }
  /* ----- the plate that explains the chosen thing ----- */
  if (tip) { uiPanel(RX, TY, RW, TH, 2); hfText(HF5, uiS(tip[0]), RX + 10, TY + 6, '#ffe6a0', 0, 2); uiLine(tip[2], RX + RW - 9, TY + 6, bad ? '#e02a2a' : tip[3], 2, 3); uiR(RX + 9, TY + 16, RW - 18, 1, '#5a1420');
    const L = uiWrap(uiS(tip[1]), HF5, RW - 22); L.slice(0, 3).forEach((ln, i) => hfText(HF5, ln, RX + 11, TY + 21 + i * 10, '#e8dcd0', 0, 3)); if (tip[4] && L.length < 3) hfText(HF5, tip[4], RX + 11, TY + TH - 12, '#8a8474', 0, 3); }
  /* ----- which keys do what, as caps ----- */
  { const J = km.jump, up = uiKeyName(Array.isArray(J) ? J[0] : J), guest = km === KM[0] && twoP, dn = guest ? uiKeyName((km.drop || ['KeyS'])[0] || 'KeyS') : slot && twoP ? uiKeyName('ArrowDown') : 'S';
    let list = [[[uiKeyName(km.l), uiKeyName(km.r)], 'SPALT'], [[up, dn], 'RAD'], [[uiKeyName(km.atk), 'ENTER'], page === 1 ? 'LÄR' : 'LÄGG POÄNG'], [[guest ? 'ESC' : slot && twoP ? 'BACKSTEG' : 'TAB'], 'STÄNG']];
    if (extra && extra.hints) try { const q = extra.hints(h); if (Array.isArray(q)) list = q.concat([list[3]]); } catch (e) { }
    uiHints(list, X0 + (PW >> 1), Y0 + PH - 21); }
  /* sparks */
  if (CH.fx.length) { CH.fx = CH.fx.filter(f => UI.t - f.t0 < 0.5); for (const f of CH.fx) { const a = floor((UI.t - f.t0) * 30) / 30; if (a > 0.36 && (floor(a * 30) & 1)) continue; uiR(round(f.x + f.vx * a), round(f.y + f.vy * a + 160 * a * a), f.s, f.s, f.c); } }
  if (struck) { uiR(CH.cx - 9, CH.cy - 1, 18, 2, '#ffffff'); uiR(CH.cx - 1, CH.cy - 9, 2, 18, '#ffffff'); }
}
/* the game calls drawChar() in the middle of its own frame; the screen is drawn later, on top of the finished picture (see js/settings.js) */
drawChar = function () { CH.on = !!charUI; };

/* keys: the game's own charKey() keeps doing the work. Here: registered tabs are reached by walking past the last column, a
   choice that points at nothing is ignored, and a refused purchase is shown. */
{ const ck0 = charKey; charKey = function (code) {
    const s = charUI; if (!s) return; const h = heroes[s.p];
    if (!h || code === 'Tab' || code === 'Backspace' || code === 'Escape') return ck0.apply(this, arguments);
    const km = h.km || {}, ok = code === km.atk || code === 'Enter', L = Array.isArray(km.l) && km.l.includes(code), R = Array.isArray(km.r) && km.r.includes(code);
    if (s.tab) { const T = CHT[s.tab - 1]; let used = false; if (T && T.key) try { used = !!T.key(code, h, s); } catch (e) { }
      if (!used && (L || R || !T)) { const n = T ? s.tab + (R ? 1 : -1) : 0; if (n < 1) { s.tab = 0; s.c = 3; s.r = 0; } else if (n > CHT.length) { s.tab = 0; s.c = 0; s.r = 0; } else s.tab = n; try { sfx.ui(); } catch (e) { } } return; }
    if (s.c < 0 || s.c > 3 || s.r < 0 || (s.c === 0 ? s.r > 3 : s.r > 2)) { if (ok) return; s.c = clamp(s.c | 0, 0, 3); s.r = 0; }
    if (CHT.length && ((R && s.c === 3) || (L && s.c === 0))) { s.tab = R ? 1 : CHT.length; s.c = 0; s.r = 8; try { sfx.ui(); } catch (e) { } return; }
    const sg = ok ? charSig(h) : '', r = ck0.apply(this, arguments); if (ok && s === CH.cur && sg === charSig(h)) CH.no = UI.t; return r; }; }

/* mouse: whatever screen of the kit is open gets the pointer; the game underneath does not */
function uiOpen() { try { if (typeof NET !== 'undefined' && NET.open) return false; if (typeof SET !== 'undefined' && SET.open) return true; return !!charUI && state === 'play' && !dlgQ.length; } catch (e) { return false; } }
function uiPointer(kind, e) {
  if (!uiOpen()) return false; const pt = uiPt(e); if (!pt) return false; UI.mx = pt[0]; UI.my = pt[1];
  for (let i = UI.hits.length - 1; i >= 0; i--) { const b = UI.hits[i]; if (pt[0] >= b.x && pt[0] < b.x + b.w && pt[1] >= b.y && pt[1] < b.y + b.h) { try { b.fn(kind, pt[0], pt[1]); } catch (er) { if (UI.err++ < 5) console.error('ui pointer:', er); } return true; } }
  return true;
}
addEventListener('pointermove', e => { if (e.movementX === 0 && e.movementY === 0) return; uiPointer('move', e); }, true);
addEventListener('pointerdown', e => { if (e.button || !uiOpen()) return; const t = e.target; if (t && t.id && /^net/.test(t.id)) return; e.stopImmediatePropagation(); e.preventDefault(); try { audio(); } catch (er) { } uiPointer('down', e); }, true);

/* ---------- FUNNA ORD: the texts found along the road, kept by js/story.js (stFoundList), one act at a time ---------- */
function charWords() {
  if (CH.words || typeof stFoundList !== 'function') return; CH.words = 1;
  const list = () => { try { const L = stFoundList(); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
  charTabAdd({ id: 'ord', name: 'FUNNA ORD', order: 2,
    draw(R, h, s) { const L = list(), n = L.length; if (!n) { hfText(HF5, 'INGA ORD FUNNA ÄN', R.x + (R.w >> 1), R.y + 40, '#5e5c78', 1, 3); return; } const cur = s.fo = clamp(s.fo | 0, 0, n - 1), lw = 174;
      let got = 0, tot = 0; for (const A of L) { got += A.got | 0; tot += A.total | 0; } hfText(HF5, 'FUNNA ORD', R.x + 2, R.y, '#b8a48a', 0, 3); hfText(HF5, got + ' / ' + tot, R.x + R.w - 4, R.y, got ? '#ffe6a0' : '#5e5c78', 2, 3);
      L.forEach((A, i) => { const y = R.y + 16 + i * 22, sel = i === cur; uiPanel(R.x, y, lw, 17, sel ? 4 : 1); hfText(HF5, uiS(A.name).slice(0, 22), R.x + 8, y + 5, sel ? '#ffe6a0' : A.got ? '#e8dcd0' : '#8a8474', 0, sel ? 2 : 3); hfText(HF5, (A.got | 0) + '/' + (A.total | 0), R.x + lw - 7, y + 5, A.got ? '#c8963c' : '#5e5c78', 2, 3); if (sel) uiBrackets(R.x - 2, y - 2, lw + 4, 21);
        uiHit(R.x, y - 2, lw, 21, k => { if (k === 'down' && s.fo !== i) { s.fo = i; try { sfx.ui(); } catch (e) { } } }); });
      const px = R.x + lw + 10, pw = R.w - lw - 10, A = L[cur]; uiPanel(px, R.y + 16, pw, R.h - 18, 2); let y = R.y + 24; const bot = R.y + R.h - 8;
      if (!A.texts || !A.texts.length) hfText(HF5, 'HÄR FINNS INGET ATT LÄSA', px + 12, y, '#5e5c78', 0, 3);
      for (const t of A.texts || []) { if (y + 9 > bot) break; if (!t.got) { hfText(HF5, '· · ·', px + 12, y, '#5e5c78', 0, 3); hfText(HF5, 'EJ FUNNET ÄN', px + 40, y, '#5e5c78', 0, 3); y += 16; continue; }
        if (t.head) { hfText(HF5, uiS(t.head), px + 12, y, '#ffe6a0', 0, 2); y += 12; }
        for (const raw of Array.isArray(t.lines) ? t.lines : [t.lines]) for (const ln of uiWrap(uiS(raw), HF5, pw - 26)) { if (y + 9 > bot) break; hfText(HF5, ln, px + 12, y, '#e8dcd0', 0, 3); y += 10; }
        y += 4; if (y + 4 < bot) uiR(px + 12, y, pw - 24, 1, '#5a1420'); y += 7; } },
    key(code, h, s) { const km = h.km || {}, n = list().length; if (!n) return false; const p2 = twoP && (h.slot ?? 0) === 1; if (code !== 'Space' && Array.isArray(km.jump) && km.jump.includes(code)) { s.fo = ((s.fo | 0) + n - 1) % n; try { sfx.ui(); } catch (e) { } return true; }
      if (code === (p2 ? 'ArrowDown' : 'KeyS') || (!twoP && code === 'ArrowDown') || (Array.isArray(km.drop) && km.drop.includes(code))) { s.fo = ((s.fo | 0) + 1) % n; try { sfx.ui(); } catch (e) { } return true; } return false; },
    hints(h) { const km = charKm(h), J = km.jump; return [[[uiKeyName(km.l), uiKeyName(km.r)], 'FLIK'], [[uiKeyName(Array.isArray(J) ? J[0] : J), 'S'], 'AKT']]; } });
}
