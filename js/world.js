/* ---------- the five acts ---------- */
const RED = ['#050207', '#0b030a', '#14050e', '#1f0713', '#2e0918', '#440b1d', '#600e22', '#821426', '#a81c28', '#d2302a', '#f0602c', '#ffae5c', '#ffe8b4'];
const MOOR = ['#020507', '#050b0e', '#091416', '#0e1f21', '#14302f', '#1c4340', '#275a53', '#357466', '#4a917a', '#6fb090', '#9ccfa8', '#d0ecc4', '#f4fbe2'];
const BLUE = ['#020309', '#040712', '#070c1e', '#0a142e', '#0e1f44', '#142e5e', '#1c427c', '#28599e', '#3a7abc', '#58a2d8', '#8fd0f0', '#ccf0fc', '#f4fdff'];
const PLAG = ['#040502', '#0a0c05', '#12150a', '#1c200e', '#2a2f12', '#3c4218', '#52591f', '#6c7228', '#8a8e34', '#aaa846', '#c8c466', '#e4e09a', '#f8f6d4'];
const FROST = ['#03040a', '#070a12', '#0c111c', '#121a28', '#1a2436', '#243248', '#32445c', '#445a74', '#5c7690', '#7e98b0', '#a8c0d2', '#d4e4ee', '#f6fbff'];
/* The story in five places. The oath-sworn comes too late to Askfall and walks east: over the moor, through the drowned
   lower town, up to the pass where the watch fled with the clapper of the great bell, back down to the cathedral and up
   its bell tower, and at last down the stair under the bell, where the brother who prayed loudest holds the rope.
   Every act has: key (stable name; the order in this table is the order of play, never test the index), sty (which
   painter in this file draws it), a second accent colour (ac), a colour grade, the zones with their waves, a boss zone
   last, and boss { key, name, sub, intro, after }. Waves may name any monster in EDEF; unknown names fall back (WFALL).
   Every act names at least one monster of js/monsters.js, so that file's own mix (which goes by index) stays out. */
const ACTS = [
  { key: 'moor', sty: 0, name: 'ASKHEDEN', sub: 'AKT I', len: 2040, amb: 0.68, ramp: MOOR, sky: 'storm', wins: [], lights: [[300, 196, 44, 0.8], [900, 196, 44, 0.8], [1480, 196, 44, 0.8]], rim: '#8fc4a8', fogc: ['#16302f', '#234a46', '#33645a'], rain: 'rgba(190,225,212,0.35)', drift: '#c22a2a', ruin: 1, glowc: 'rgba(120,210,170,',
    ac: { rgb: '255,150,50', f: ['#b8480e', '#ff9a3a', '#ffe6a0'] }, grade: 'rgba(40,96,84,0.2)', pad: 0,
    zones: [{ x: 540, w: [[['husk', 3]], [['husk', 4]]] }, { x: 1180, w: [[['husk', 3], ['wraith', 1]], [['lancer', 1], ['hund', 3]]] }, { x: 1720, boss: 1, w: [[['boss', 1]]] }],
    boss: { key: 'hangman', name: 'HEDENS BÖDEL', sub: 'HAN SOM HÄNGDE DE SISTA LEVANDE',
      intro: [['HEDENS BÖDEL', 'Ännu en som vill österut. Trädet har grenar kvar.'], ['HEDENS BÖDEL', 'Jag hängde dem för att de inte skulle resa sig. De reste sig ändå.']],
      after: [['KLOCKAREN', 'Han gjorde det han trodde var barmhärtigt. Minns det, när du möter de andra.'], ['KLOCKAREN', 'Vägen till katedralen går genom nedre staden. Håll dig ovanför vattnet.']] },
    talk: [['KLOCKAREN', 'Du kom för sent, edsvuren. Askfall har redan brunnit.'], ['KLOCKAREN', 'Men klockan i katedralen har inte slagit sitt sista slag. Någon håller den tyst.'], ['KLOCKAREN', 'Gå österut över heden. De som reser sig ur askan minns inte längre vad de var.']],
    card: 'Solen dog över Askfall. Under den röda ringen reste sig de döda, och klockorna tystnade. Du svor en gång att skydda staden. Nu återstår bara eden, och svärdet.' },
  { key: 'plague', sty: 3, name: 'DEN DRÄNKTA STADEN', sub: 'AKT II', len: 2360, amb: 0.6, ramp: PLAG, sky: 'miasma', wins: [], lights: [[300, 196, 44, 0.8], [820, 196, 44, 0.8], [1236, 196, 40, 0.8], [2200, 196, 44, 0.9]], rim: '#c8c466', fogc: ['#22260e', '#343a14', '#4a521c'], rain: 'rgba(200,205,140,0.3)', drift: '#c8d040', glowc: 'rgba(200,210,90,',
    ac: { rgb: '215,235,90', f: ['#5a6a0e', '#c8e63a', '#f4ffb0'] }, grade: 'rgba(120,118,20,0.17)', pad: 0,
    zones: [{ x: 520, w: [[['husk', 3]], [['hund', 2], ['hangd', 1]]] },
      { x: 1060, w: [[['husk', 3], ['wraith', 1]], [['hund', 2], ['pest', 1]]] },
      { x: 1640, w: [[['husk', 3], ['pest', 1]], [['hund', 3], ['hangd', 1]]] },
      { x: 2040, boss: 1, w: [[['boss', 1]]] }],
    boss: { key: 'doctor', name: 'PESTDOKTORN', sub: 'HAN SOM BEHÖLL SLUSSNYCKELN',
      intro: [['PESTDOKTORN', 'Stilla. Febern går över när vattnet har stigit färdigt.'], ['PESTDOKTORN', 'Jag låste slussen själv. En dränkt stad smittar ingen.']],
      after: [['KLOCKAREN', 'Nyckeln satt i hans bälte hela tiden. Nu sjunker vattnet, för de få som finns kvar att märka det.'], ['KLOCKAREN', 'Kläppen är uppe i passet, hos vakten. Klä dig varmt, edsvuren.']] },
    flood: { x0: 1392, x1: 1800, talk: [['KLOCKAREN', 'Slussen brister. Upp ur vattnet när det stiger, det bär pesten med sig.']] },
    talk: [['KLOCKAREN', 'De ringde pestklockan tills repet ruttnade. Sedan kom vattnet.'], ['KLOCKAREN', 'Vakten tog kläppen ur den stora klockan och flydde upp mot passet. Utan den är klockan stum.']],
    card: 'När klockorna tystnade öppnade ingen slussarna. Nedre staden drunknade i sitt eget vatten, och pesten tog dem som floden lämnade kvar.' },
  { key: 'fortress', sty: 4, name: 'FROSTFÄSTET', sub: 'AKT III', len: 2020, amb: 0.56, ramp: FROST, sky: 'storm', wins: [], lights: [[300, 196, 44, 0.8], [900, 196, 44, 0.9], [1480, 196, 44, 0.8]], rim: '#a8c0d2', fogc: ['#1a2436', '#2a3a50', '#3e5068'], rain: 'rgba(225,235,250,0.4)', drift: '#ffffff', glowc: 'rgba(255,130,70,',
    ac: { rgb: '255,110,50', f: ['#8a1c0c', '#ff5a2a', '#ffd890'] }, grade: 'rgba(40,70,120,0.2)', pad: 2,
    zones: [{ x: 520, w: [[['lancer', 2], ['garg', 1]], [['riddare', 1], ['husk', 3]]] },
      { x: 1080, w: [[['garg', 2], ['lancer', 1]], [['bodel', 1], ['riddare', 1]]] },
      { x: 1700, boss: 1, w: [[['boss', 1]]] }],
    boss: { key: 'commandant', name: 'DEN FRUSNE KOMMENDANTEN', sub: 'HAN SOM VAKTAR TYSTNADEN',
      intro: [['KOMMENDANTEN', 'Halt. Ingen passerar förrän avlösningen kommer.'], ['KOMMENDANTEN', 'Så länge klockan tiger ligger de döda stilla. Jag släpper den inte.']],
      after: [['KLOCKAREN', 'Han höll sin post längre än någon bad honom om. Ta kläppen, den är tyngre än den ser ut.'], ['KLOCKAREN', 'Bär den ner till katedralen. Klockan väntar i tornet.']] },
    beacon: { x: 1400, talk: [['KLOCKAREN', 'Den sista vårdkasen tändes aldrig. Nu ser dalen att någon kom. Det är mer än de fick.']] },
    talk: [['KLOCKAREN', 'De svor samma ed som du. Se vad kylan gjorde av den.'], ['KLOCKAREN', 'Kläppen ligger i kärntornet. Kommendanten släpper den inte, han tror att tystnaden håller de döda stilla.']],
    card: 'Uppe i passet tände vakten sina vårdkasar och väntade på hjälp som aldrig kom. Elden brinner än. De som tände den gör det inte.' },
  { key: 'cathedral', sty: 1, name: 'DEN RÖDA KATEDRALEN', sub: 'AKT IV', len: 2440, amb: 0.36, ramp: RED, sky: 'eclipse', wins: [140, 350, 560, 770, 980, 1190, 1400, 1610], lights: [[452, 196, 46, 0.9], [868, 196, 40, 0.8], [1290, 196, 46, 0.9], [1720, 196, 40, 0.8]], rim: '#d2302a', fogc: ['#2e0a16', '#440e1c', '#5e1220'], rain: 'rgba(210,120,130,0.3)', drift: '#ffae5c', ruinFrom: 1500, glowc: 'rgba(255,60,30,',
    ac: { rgb: '60,230,220', f: ['#0e7a8c', '#3fe0d8', '#e8fffa'] }, grade: 'rgba(150,24,10,0.16)', pad: 1,
    /* the bell tower at the east end: its arena is climbed while the nave burns below (see wTower*); rise is the height in pixels */
    tower: { x: 2120, rise: 800, talk: [['KLOCKAREN', 'Bär kläppen upp i tornet. Skynda dig, de har tänt eld på bänkarna.']] },
    zones: [{ x: 520, w: [[['lancer', 2]], [['husk', 3], ['wraith', 2]]] }, { x: 1060, w: [[['brute', 1]], [['riddare', 1], ['garg', 1], ['wraith', 2]]] }, { x: 1560, w: [[['brute', 1], ['husk', 4]]] },
      { x: 2120, climb: 1, w: [[], [], [], [], [], [], [], [], [], []] }, // the climb holds this zone itself; the empty waves keep the arena locked meanwhile
      { x: 2120, boss: 1, w: [[['boss', 1]]] }],
    boss: { key: 'priest', name: 'ÖVERSTEPRÄSTEN', sub: 'HAN SOM LOVADE DEM LJUS',
      intro: [['ÖVERSTEPRÄSTEN', 'Du bär järn in i Guds hus, edsvuren. Lägg ner det.'], ['ÖVERSTEPRÄSTEN', 'Vi bad om ljus och vi fick det. Det är inte min skuld att det brinner.']],
      after: [['KLOCKAREN', 'Kläppen hänger där den ska, och ändå tiger klockan.'], ['KLOCKAREN', 'Repet löper ner genom tornet, ända ner i kryptan. Någon håller i det.']] },
    talk: [['KLOCKAREN', 'Här bad de om ljus när solen slocknade. Något annat svarade.'], ['KLOCKAREN', 'Din bror stod längst fram. Han bad högst av dem alla.']],
    card: 'Glaset i katedralen glöder ännu, fast ingen sol lyser genom det. Under valven vandrar de som en gång var församlingen.' },
  { key: 'crypt', sty: 2, name: 'KRYPTAN UNDER KLOCKAN', sub: 'AKT V', len: 1310, amb: 0.46, ramp: BLUE, sky: 'none', wins: [150, 360, 570, 780, 990, 1200], lights: [[260, 196, 44, 0.8], [680, 196, 44, 0.8], [1100, 196, 44, 0.8]], rim: '#58a2d8', fogc: ['#0c1a38', '#142a56', '#1e3e74'], rain: null, drift: '#96d0e6', glowc: 'rgba(80,170,255,',
    ac: { rgb: '170,100,255', f: ['#5a2a9a', '#b070ff', '#f0dcff'] }, grade: 'rgba(24,56,150,0.22)', pad: 2,
    zones: [{ x: 430, w: [[['wraith', 3]], [['riddare', 1], ['lancer', 1], ['hund', 2]]] }, { x: 990, boss: 1, w: [[['boss', 1]]] }],
    boss: { key: 'brother', name: 'GRAVVAKTEN', sub: 'DEN SOM BAD OM LJUS' },
    talk: [['KLOCKAREN', 'Här nere vaktar han graven han själv grävde åt staden.'], ['KLOCKAREN', 'Jag kan inte följa dig längre. Slå klockan åt mig när det är över.']],
    card: 'Under klocktornet finns en trappa som ingen präst talade om. Kylan där nere kommer inte från stenen.' }];
const WACT = key => ACTS.findIndex(a => a.key === key), WFALL = { hund: 'husk', riddare: 'lancer', hangd: 'husk', pest: 'lancer', garg: 'wraith', bodel: 'brute' };
let T = null, L = 0, act = 0, WS = 0, sky, far, mid, hall, hc, fore, fog, topEdge;
let ACC = [], WF = null; // accent light sources [[x,y,radius,strength]] and the live-world state
const SPR = 74, BASE = 172, GSPR = {};
const inWin = (dx, y, grow = 0) => { const a = abs(dx), hw = 23 + grow; if (y > BASE + grow || a > hw) return false; if (y >= SPR) return true; return (a + hw) ** 2 + (SPR - y) ** 2 <= (2 * hw) ** 2; };
function wallLight(x, y) { let l = T.amb || 0.3; for (const cx of T.wins) { const dx = max(0, abs(x - cx) - 23); if (dx > 150) continue; const dy = y < 40 ? 40 - y : y > BASE ? (y - BASE) * 0.55 : 0; l += exp(-hypot(dx, dy) / 34) * 1.05; } for (const [lx, ly, r, s] of T.lights) { if (abs(x - lx) > 200) continue; l += exp(-hypot(x - lx, (y - ly) * 1.2) / r) * s; } for (const [lx, ly, r, s] of ACC) { if (abs(x - lx) > 130) continue; l += exp(-hypot(x - lx, y - ly) / r) * s; } return l * (0.45 + 0.55 * min(1, y / 70)); }

/* ---------- pixel-art toolkit ----------
   Nothing here is dithered. Every object is drawn as tones 0..5 of a material (0 outline, 1 deep shadow, 2 shadow, 3 mid,
   4 light, 5 highlight) into an index buffer; lit() then brightens the edges that face the light (always up and to the right)
   and darkens the ones that face away, and edge() closes the shape with a dark outline. One colour table per act. */
const WNT = 6, MWALL = 0, MSTONE = 6, MBONE = 12, MWOOD = 18, MIRON = 24, MRAG = 30, MBLO = 36, MGOLDM = 42, MMOSS = 48, MWAX = 54, MFIRE = 60, MGLS = 66, MGL2 = 72, MFARM = 78, MMIDM = 84, MDRK = 90, MEARTH = 96, MFLESH = 102, MSKYM = 108, MNCOL = 120;
let WCT = [], WCU = null; // colour table as strings and as packed pixels, in three light variants: plain, accent-lit, candle-lit
const w_mixc = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, k) => round(v + (q[k] - v) * t).toString(16).padStart(2, '0')).join(''); };
const WWMAT = { [MBONE]: ['#0e0b0c', '#3a342c', '#6a614e', '#9c9276', '#cbc19e', '#efe8cc'], [MWOOD]: ['#070504', '#1b120b', '#2c1e12', '#40301c', '#5a442a', '#7c603c'], [MIRON]: ['#040508', '#11141b', '#1d222c', '#2e3542', '#485262', '#72808f'],
  [MRAG]: ['#080607', '#1e1718', '#302526', '#483736', '#644c48', '#876a60'], [MBLO]: ['#140306', '#30050a', '#500810', '#780c14', '#a41420', '#d4242a'], [MGOLDM]: ['#120a04', '#3a2408', '#6a4510', '#9a6c1c', '#c8963c', '#ffe08a'],
  [MWAX]: ['#1a140c', '#6a5e48', '#9a8c6c', '#c8bc98', '#e8dfc0', '#fff8e0'], [MFLESH]: ['#0a0808', '#2a2622', '#4a4238', '#6e6250', '#94866c', '#b8aa8c'] };
const WWPAL = [
  { tint: '#2a5a50', [MWALL]: ['#04080a', '#0b1513', '#13221d', '#1c3229', '#284638', '#3a604a'], [MSTONE]: ['#050809', '#111d1c', '#1e322d', '#2f4c43', '#48705f', '#74a084'], [MMOSS]: ['#050a06', '#0f2114', '#1a3a1e', '#2a5628', '#427a34', '#6ea048'],
    [MGLS]: ['#0a0604', '#5a2408', '#b8480e', '#ff9a3a', '#ffc870', '#ffe6a0'], [MGL2]: ['#0a0604', '#5a2408', '#b8480e', '#ff9a3a', '#ffc870', '#ffe6a0'], [MFARM]: ['#173635', '#1a3b3a', '#1e4341', '#234c48', '#2a5850', '#ffd27a'], [MMIDM]: ['#07110f', '#0b1a1c', '#102528', '#163237', '#1e4347', '#2e5f5c'],
    [MDRK]: ['#010203', '#020506', '#040a0a', '#081413', '#0f2220', '#1c3a35'], [MEARTH]: ['#040605', '#0a100c', '#111a13', '#1a2619', '#263423', '#384a31'],
    [MSKYM]: ['#071215', '#0a191c', '#0d2124', '#112a2c', '#163535', '#1b403e', '#214c47', '#295a51', '#32695c', '#3f7c69', '#cfe6c0', '#f2f9df'] },
  { tint: '#7a1420', [MWALL]: ['#070308', '#12060c', '#1c0911', '#290d17', '#3a1320', '#521b29'], [MSTONE]: ['#080408', '#1c0c12', '#30161c', '#4a242a', '#6c3a3c', '#986058'], [MMOSS]: ['#0a0406', '#220a10', '#3a0e16', '#5a141e', '#7e1c26', '#a82c30'],
    [MGLS]: ['#0b030a', '#3a0812', '#6a0e18', '#a01a20', '#d2302a', '#f0602c'], [MGL2]: ['#0b030a', '#7a3010', '#c05a1c', '#f0902c', '#ffc060', '#ffe8b4'], [MFARM]: ['#26091a', '#2c0a17', '#340c19', '#400f1d', '#4e1323', '#ffae5c'], [MMIDM]: ['#0a0307', '#12050b', '#1a0710', '#260a16', '#360e1d', '#521426'],
    [MDRK]: ['#030104', '#060208', '#0a030a', '#12050e', '#1f0713', '#3a0e1c'], [MEARTH]: ['#050206', '#0e050a', '#17080f', '#220c15', '#30111c', '#431826'],
    [MSKYM]: ['#070209', '#0b030a', '#10040c', '#16050f', '#1f0713', '#2a0917', '#380a1a', '#4a0c1e', '#600e22', '#821426', '#f0602c', '#ffe8b4'] },
  { tint: '#28508e', [MWALL]: ['#030409', '#070b18', '#0b1226', '#101b38', '#17274c', '#213865'], [MSTONE]: ['#04050a', '#0e1424', '#1a243a', '#2a3854', '#425474', '#6680a0'], [MMOSS]: ['#040608', '#0c1418', '#142428', '#1e383a', '#2c5250', '#44766c'],
    [MGLS]: ['#040712', '#0e1f44', '#1c427c', '#3a7abc', '#8fd0f0', '#f4fdff'], [MGL2]: ['#040712', '#142e5e', '#28599e', '#58a2d8', '#ccf0fc', '#ffffff'], [MFARM]: ['#0a142e', '#0c1834', '#0e1f44', '#12274e', '#182f5c', '#ccf0fc'], [MMIDM]: ['#030510', '#050816', '#080c1e', '#0c1228', '#111a36', '#1a284c'],
    [MDRK]: ['#010206', '#02040a', '#040812', '#081020', '#0e1a34', '#16284c'], [MEARTH]: ['#02030a', '#060a14', '#0a1020', '#0f182e', '#16223e', '#203054'],
    [MSKYM]: ['#020309', '#03050d', '#040712', '#060a18', '#070c1e', '#0a142e', '#0e1f44', '#142e5e', '#1c427c', '#28599e', '#8fd0f0', '#f4fdff'] },
  /* the plague town: ochre plaster, green-grey stone, algae; MGLS is sulphur light, MGL2 is canal water */
  { tint: '#5a5a22', [MWALL]: ['#070704', '#17160c', '#262414', '#3a361e', '#524b2a', '#70663a'], [MSTONE]: ['#070806', '#161a12', '#262c1e', '#3a422c', '#566040', '#7e8a5c'], [MMOSS]: ['#050804', '#0f1c08', '#1a300c', '#2a4a12', '#42701a', '#6a9e2a'],
    [MGLS]: ['#0a0a04', '#3a3a08', '#7a7a10', '#c8c832', '#e8e870', '#f8f8c0'], [MGL2]: ['#030604', '#07100a', '#0d1b11', '#16291b', '#24402a', '#5c7c4c'], [MFARM]: ['#33360f', '#3a3d11', '#424514', '#4b4e17', '#56591b', '#f0ec80'], [MMIDM]: ['#0a0c06', '#10130a', '#171b0c', '#1f240f', '#2a3012', '#3c421a'],
    [MDRK]: ['#020302', '#040603', '#080a05', '#0e1208', '#181e0c', '#283014'], [MEARTH]: ['#050604', '#0c0e08', '#14170c', '#1e2212', '#2a301a', '#3c4426'],
    [MSKYM]: ['#12140a', '#1a1d0c', '#24270e', '#303310', '#3e4112', '#4e5016', '#60611a', '#767520', '#8e8c28', '#aaa432', '#dcd478', '#f6f2c0'] },
  /* the fortress: slate and iron-grey stone, hoarfrost; MGLS is ice, MGL2 is snow */
  { tint: '#5a6a80', [MWALL]: ['#05060a', '#0e1118', '#181d28', '#252c3a', '#363f50', '#4e596c'], [MSTONE]: ['#06070a', '#141920', '#242c36', '#384450', '#566676', '#8496a6'], [MMOSS]: ['#080a0c', '#1c2630', '#30404c', '#4c6270', '#7890a0', '#a8c0cc'],
    [MGLS]: ['#0a1018', '#1c3448', '#346080', '#5c94b4', '#a0d0e4', '#e8f8ff'], [MGL2]: ['#1a2230', '#56667c', '#8494aa', '#b0bece', '#d6e0ea', '#ffffff'], [MFARM]: ['#1c2430', '#222c3a', '#2a3644', '#34424f', '#40505e', '#ff8a4a'], [MMIDM]: ['#080a10', '#0d1118', '#131822', '#1a212e', '#242e3c', '#364252'],
    [MDRK]: ['#020305', '#040609', '#070a10', '#0c1018', '#141a24', '#222c3a'], [MEARTH]: ['#06080c', '#10141c', '#1a2029', '#262e3a', '#36404e', '#4c5868'],
    [MSKYM]: ['#05070c', '#080b12', '#0b0f18', '#0f141f', '#141a27', '#1a2230', '#222c3c', '#2c384a', '#38465a', '#48586c', '#c8d4e0', '#f4f8ff'] }];
function buildPal(i) {
  const P = WWPAL[i], AC = T.ac, cs = new Array(MNCOL).fill('#ff00ff'), lum = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  for (const k in WWMAT) WWMAT[k].forEach((c, t) => cs[+k + t] = w_mixc(c, P.tint, +k === MBLO || +k === MGOLDM || +k === MWAX ? 0.05 : 0.15));
  for (const k in P) if (k !== 'tint') P[k].forEach((c, t) => cs[+k + t] = c);
  ['#0a0604', w_mixc(AC.f[0], '#000000', 0.5), AC.f[0], AC.f[1], w_mixc(AC.f[1], AC.f[2], 0.5), AC.f[2]].forEach((c, t) => cs[MFIRE + t] = c);
  const lit = (c, rgb, t) => { const p = hex(c), s = (lum(p) * 1.35 + 9) / max(1, lum(rgb)); return '#' + p.map((v, k) => clamp(round(v + (rgb[k] * s - v) * t), 0, 255).toString(16).padStart(2, '0')).join(''); };
  WCT = cs.concat(cs.map(c => lit(c, AC.rgb.split(',').map(Number), 0.6)), cs.map(c => lit(c, [255, 186, 96], 0.6)));
  WCU = new Uint32Array(WCT.length); WCT.forEach((c, k) => { const p = hex(c); WCU[k] = (0xff000000 | p[2] << 16 | p[1] << 8 | p[0]) >>> 0; });
}
let WPBK = 0;
function WPB(w, h, vy = 0) {
  const d = new Int16Array(w * h).fill(-1), B = { w, h, d, vy,
    p(x, y, c) { x = round(x); y = round(y) + vy; if (x >= 0 && x < w && y >= 0 && y < h) d[y * w + x] = c; },
    g(x, y) { y += vy; return x >= 0 && x < w && y >= 0 && y < h ? d[y * w + x] : -1; },
    r(x, y, ww, hh, c) { x = round(x); y = round(y) + vy; for (let j = max(0, y); j < min(h, y + hh); j++) for (let k = max(0, x); k < min(w, x + ww); k++) d[j * w + k] = c; },
    row(xa, xb, y, c) { for (let x = round(xa); x < round(xb); x++) B.p(x, y, c); },
    l(x0, y0, x1, y1, c, wd = 1) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); const dx = abs(x1 - x0), dy = abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy; for (let n = 0; n < 900; n++) { B.r(x0, y0, wd, wd, c); if (x0 === x1 && y0 === y1) break; const e2 = e * 2; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } } },
    e(cx, cy, rx, ry, c) { for (let j = floor(cy - ry); j <= cy + ry; j++) for (let k = floor(cx - rx); k <= cx + rx; k++) if (((k - cx) / (rx + 0.3)) ** 2 + ((j - cy) / (ry + 0.3)) ** 2 <= 1) B.p(k, j, c); },
    /* a round form shaded in flat bands by how much its surface faces the light */
    ball(cx, cy, rx, ry, m, lo = 1, hi = 5) { for (let j = floor(cy - ry); j <= cy + ry; j++) for (let k = floor(cx - rx); k <= cx + rx; k++) { const nx = (k - cx) / (rx + 0.3), ny = (j - cy) / (ry + 0.3), q = nx * nx + ny * ny; if (q > 1) continue; const v = (nx - ny) * 0.707 + (1 - q) * 0.25; B.p(k, j, m + clamp(v > 0.62 ? 5 : v > 0.28 ? 4 : v > -0.2 ? 3 : v > -0.55 ? 2 : 1, lo, hi)); } },
    /* an upright shaft shaded as a cylinder */
    cyl(x, y, ww, hh, m, lo = 1) { for (let k = 0; k < ww; k++) { const q = (k + 0.5) / ww, t = ww < 4 ? [2, 3, 4][min(2, k + 3 - ww)] : q < 0.16 ? 1 : q < 0.42 ? 2 : q < 0.64 ? 3 : q < 0.9 ? (ww > 6 && abs(q - 0.76) < 0.5 / ww ? 5 : 4) : 3; B.r(x + k, y, 1, hh, m + max(lo, t)); } },
    f(x0, y0, x1, y1, fn) { for (let j = max(0, y0 + vy); j < min(h, y1 + vy); j++) for (let k = max(0, x0); k < min(w, x1); k++) { const c = fn(k, j - vy); if (c >= 0) d[j * w + k] = c; else if (c === -2) d[j * w + k] = -1; } },
    /* rows of characters: a digit is a tone of material m, a letter is looked up in lg, a dot is empty */
    s(rows, x, y, m, lg, flip) { for (let j = 0; j < rows.length; j++) { const rw = rows[j], n = rw.length; for (let k = 0; k < n; k++) { const ch = rw[k]; if (ch === '.') continue; B.p(x + (flip ? rows[0].length - 1 - k : k), y + j, ch >= '0' && ch <= '9' ? m + (+ch) : lg[ch]); } } },
    lit(x0 = 0, y0 = -vy, x1 = w, y1 = h - vy) { x0 = max(0, x0); y0 = max(0, y0 + vy); x1 = min(w, x1); y1 = min(h, y1 + vy); const o = d.slice(), op = (x, y) => x < 0 || x >= w || y < 0 || y >= h || o[y * w + x] < 0;
      for (let j = y0; j < y1; j++) for (let k = x0; k < x1; k++) { const c = o[j * w + k]; if (c < 0) continue; let t = c % WNT; if (!t) continue; const u = op(k, j - 1), r = op(k + 1, j); if (u && r) t += 2; else if (u || r) t++; else if (op(k, j + 1) || op(k - 1, j)) t--; d[j * w + k] = c - c % WNT + clamp(t, 1, 5); } return B; },
    edge(oc, x0 = 0, y0 = -vy, x1 = w, y1 = h - vy) { x0 = max(0, x0); y0 = max(0, y0 + vy); x1 = min(w, x1); y1 = min(h, y1 + vy); const add = [];
      for (let j = y0; j < y1; j++) for (let k = x0; k < x1; k++) { if (d[j * w + k] >= 0) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = B.g(k + a, j + b - vy); if (c >= 0 && c % WNT) { add.push(j * w + k, oc === undefined ? c - c % WNT : oc); break; } } }
      for (let k = 0; k < add.length; k += 2) d[add[k]] = add[k + 1]; return B; },
    /* copy another buffer in; lean shears it sideways row by row around its foot */
    put(S, x, y, flip, lean = 0) { x = round(x); y = round(y); for (let j = 0; j < S.h; j++) { const o = round(lean * (S.h - 1 - j)); for (let k = 0; k < S.w; k++) { const c = S.d[j * S.w + (flip ? S.w - 1 - k : k)]; if (c >= 0) B.p(x + k + o, y + j, c); } } return B; },
    crop() { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) if (d[j * w + k] >= 0) { if (k < x0) x0 = k; if (k > x1) x1 = k; if (j < y0) y0 = j; if (j > y1) y1 = j; } const S = WPB(max(1, x1 - x0 + 1), max(1, y1 - y0 + 1)); S.put(B, -x0, -y0 + vy); S.ox = x0; S.oy = y0 - vy; return S; },
    cv(v = 0) { const c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), u = new Uint32Array(im.data.buffer), o = v * MNCOL; for (let k = 0; k < d.length; k++) if (d[k] >= 0) u[k] = WCU[d[k] + o]; x.putImageData(im, 0, 0); if (WPBK) c.wIm = im; return c; } };
  return B;
}

/* ---------- the stock of hand-drawn pieces ---------- */
const WSK9 = ['..00000..', '.0344140.', '034441550', '034414550', '030040040', '020040040', '023404430', '.0244440.', '.0313130.', '..00000..'];
const WSK7 = ['.00000.', '0344550', '0344150', '0004000', '0004000', '0340430', '.03130.', '..000..'];
const WSKJ = ['.00000.', '0344550', '0341450', '0004000', '0104000', '0340430', '.00000.']; // jawless, lying on the ground
const WSK5 = ['.344.', '34454', '30403', '.343.', '.3.3.'];
const WSAINT = ['.00000.', '0345540', '0322240', '0304030', '0344430', '0341430', '.03330.'];
const WGARG = ['......0.........0..', '.....020.......030.', '....02320.....0340.', '....023320...03440.', '000002333200003440.', '0344023333333334400', '0e34433333333334450', '0334443333334444400', '.00034433334440000.', '...0233300344000...', '..023300.0233440...', '..0000...000000....'];
const WCROW = { sit: ['.......000..', '......02330.', '.....023e3bB', '....0223300.', '..002333320.', '.0223344320.', '02233443200.', '0122333200..', '.00122200...', '...0f0f0....'],
  peck: ['............', '............', '....0000....', '..002233000.', '.02233443330', '0223344332e0', '0122333200bB', '.0012220.0b.', '...00000....', '...0f0f0....'],
  up: ['00........00', '0220....0220', '.02320.02320', '..0233023330', '...02333e3bB', '....0233300.', '.....0220...', '......00....'],
  dn: ['............', '....000.000.', '...02330e3bB', '.002333330..', '0233333320..', '0233002320..', '.020..02320.', '..0....0220.', '........00..'] };
const WRAT = [['.........00.', '...00000020.', '.002333332e0', '023333333330', '0.0220.0220.'], ['.........00.', '...00000020.', '.002333332e0', '02333333330.', '.020...020..']];
function w_skull(B, x, y, n = 7, flip, dim) { B.s(n === 9 ? WSK9 : n === 5 ? WSK5 : n === 6 ? WSKJ : WSK7, x, y, MBONE, null, flip); if (dim) B.f(x, y, x + 9, y + 10, (k, j) => { const c = B.g(k, j); return c >= MBONE + 2 && c < MBONE + WNT ? c - 1 : -1; }); }
/* a long bone with knuckled ends */
function w_bone(B, x0, y0, x1, y1, t = 3) { B.l(x0, y0, x1, y1, MBONE + t); for (const [x, y, s] of [[x0, y0, x0 < x1 ? -1 : 1], [x1, y1, x0 < x1 ? 1 : -1]]) { B.p(x, y, MBONE + t + 1); if (abs(x1 - x0) >= abs(y1 - y0)) { B.p(x + s, y - 1, MBONE + t + 1); B.p(x + s, y + 1, MBONE + t - 1); } else { B.p(x - 1, y, MBONE + t - 1); B.p(x + 1, y, MBONE + t + 1); } } }
/* a hanging skeleton, built bone by bone; o: tilt of the head, missing limbs, rags */
function w_skeleton(B, cx, top, o = {}) {
  const tl = o.tilt || 0, h = o.seed || 1;
  for (let y = 0; y < 15; y++) B.p(cx, top + 8 + y, MBONE + (y % 2 ? 2 : 3)); // the spine
  B.r(cx - 3, top + 10, 7, 8, MBONE); B.r(cx - 4, top + 11, 9, 5, MBONE); // the dark hollow of the chest
  B.r(cx - 5, top + 9, 11, 1, MBONE + 3); B.r(cx + 1, top + 9, 5, 1, MBONE + 4); B.p(cx - 6, top + 9, MBONE + 4); B.p(cx + 6, top + 9, MBONE + 5); // collar bones and shoulders
  [5, 5, 4, 3].forEach((rw, k) => { const y = top + 11 + k * 2; for (let q = 1; q <= rw; q++) { const yy = y - (q === 1 ? 1 : 0) + (q === rw ? 1 : 0); B.p(cx - q, yy, MBONE + (q === rw ? 2 : 3)); B.p(cx + q, yy, MBONE + (q === rw ? 3 : 4)); } }); // four curved pairs of ribs, tips hooking down
  B.r(cx, top + 10, 1, 5, MBONE + 4); // breastbone
  B.s(['.33.3.44.', '332333345', '.32.3.34.', '..3...4..'], cx - 4, top + 22, MBONE); B.p(cx - 2, top + 23, MBONE); B.p(cx + 2, top + 23, MBONE); // pelvis
  for (const s of [-1, 1]) { if (s < 0 ? o.noL : o.noR) { B.p(cx + s * 6, top + 10, MBONE + 2); B.p(cx + s * 6, top + 11, MBONE + 1); continue; } const ax = cx + s * 6, sw = s * (hash(h, s + 5) < 0.5 ? 1 : 0), t = s > 0 ? 4 : 3;
    B.r(ax, top + 10, 1, 7, MBONE + t); B.r(ax - (s < 0 ? 1 : 0), top + 16, 2, 2, MBONE + t + 1); B.r(ax + sw, top + 18, 1, 6, MBONE + t); if (s > 0) B.r(ax + sw + 1, top + 19, 1, 4, MBONE + 2);
    B.r(ax + sw - (s < 0 ? 1 : 0), top + 24, 2, 2, MBONE + 3); B.p(ax + sw, top + 26, MBONE + 2); B.p(ax + sw + s, top + 26, MBONE + 3); } // arms: upper arm, elbow, forearm, hand
  for (const s of [-1, 1]) { const lx = cx + s * 3 - (s > 0 ? 1 : 0), cut = s < 0 ? o.cutL : o.cutR, kn = top + 33;
    B.r(lx, top + 26, 2, 7, MBONE + 3); B.r(lx + 1, top + 26, 1, 7, MBONE + 4); B.r(lx - 1, top + 25, 3, 1, MBONE + 4); B.r(lx - (s < 0 ? 1 : 0), kn, 3, 2, MBONE + (s > 0 ? 5 : 4));
    if (cut) { B.p(lx, kn + 2, MBONE + 2); continue; } B.r(lx, kn + 2, 1, 8, MBONE + 3); B.r(lx + 1, kn + 2, 1, 7, MBONE + 4); B.r(lx, kn + 10, 2, 1, MBONE + 4); B.r(lx - (s < 0 ? 1 : 0), kn + 11, 2, 3, MBONE + 3); B.p(lx + (s < 0 ? -1 : 1), kn + 13, MBONE + 4); } // legs: thigh, knee cap, shin, dangling foot
  if (o.rag !== 0) { for (let k = -5; k <= 5; k++) { const hh = 2 + floor(hash(h, k) * 5) - (abs(k) < 2 ? 2 : 0); if (hash(k, h + 3) < 0.75 && hh > 0) B.r(cx + k, top + 9, 1, hh, MRAG + (k > 2 ? 4 : k < -3 ? 2 : 3)); }
    for (let k = -4; k <= 4; k++) { const hh = 3 + floor(hash(h + 1, k) * 7); B.r(cx + k, top + 22, 1, hh, MRAG + (k > 1 ? 4 : k < -2 ? 2 : 3)); if (k % 3 === 0) B.r(cx + k, top + 23, 1, hh - 1, MRAG + 1); } B.r(cx - 4, top + 22, 9, 1, MRAG + 4); }
  w_skull(B, cx - 3 + tl, top, 7, tl < 0); if (tl) B.p(cx + (tl > 0 ? 1 : -1), top + 8, MBONE + 3);
}
/* a hanged body sewn into sackcloth: hooded head sunk on the chest, bound arms, bare feet */
function w_hanged(B, cx, top, h = 1) {
  const tl = hash(h, 1) < 0.5 ? 1 : -1, len = 20 + floor(hash(h, 2) * 5);
  B.ball(cx + tl, top + 3, 3, 3.4, MRAG, 2, 5); B.p(cx + tl - 1, top + 6, MRAG + 1); B.p(cx + tl + 1, top + 5, MRAG + 1);
  for (let y = 0; y < len; y++) { const hw = y < 3 ? 3 + y * 0.6 : y < len * 0.6 ? 4.6 : 4.6 - (y - len * 0.6) * 0.16, x0 = round(cx - hw), x1 = round(cx + hw); for (let x = x0; x <= x1; x++) { const q = (x - x0) / max(1, x1 - x0); B.p(x, top + 7 + y, MRAG + (q < 0.22 ? 2 : q < 0.6 ? 3 : q < 0.9 ? 4 : 3)); } }
  for (let k = 0; k < 3; k++) { const fx = cx - 3 + k * 3 + (hash(h, k + 9) < 0.5 ? 0 : 1); B.r(fx, top + 10 + k, 1, len - 6 - k * 2, MRAG + 2); }
  B.r(cx - 4, top + 13, 9, 1, MWOOD + 4); B.r(cx - 4, top + 14, 9, 1, MWOOD + 2); B.r(cx - 4, top + 20, 9, 1, MWOOD + 4); B.p(cx + 4, top + 13, MWOOD + 5);
  for (let k = -4; k <= 4; k++) if (hash(h + 2, k) < 0.6) B.r(cx + k, top + 7 + len, 1, 1 + floor(hash(k, h) * 3), MRAG + (k > 0 ? 3 : 2));
  for (const s of [-1, 1]) { const fx = cx + s * 2 - (s > 0 ? 1 : 0); B.r(fx, top + 7 + len, 2, 5, MFLESH + (s > 0 ? 4 : 3)); B.r(fx, top + 12 + len, 2 + (s > 0 ? 1 : 0), 2, MFLESH + (s > 0 ? 4 : 3)); B.p(fx, top + 13 + len, MFLESH + 2); }
  B.r(cx - 1, top + 16, 2, 6, MBLO + 2); B.r(cx - 1, top + 16, 1, 3, MBLO + 3); B.p(cx, top + 22, MBLO + 3);
}
/* rope with a twist, chain with links seen flat and edge-on, a noose */
function w_rope(B, x, y0, y1) { for (let y = y0; y < y1; y++) B.p(x, y, MWOOD + ((y & 3) < 2 ? 4 : 2)); }
function w_chain(B, x, y0, y1) { for (let y = y0; y < y1; y++) { const q = (y - y0) & 3; if (q < 2) B.p(x, y, MIRON + (q ? 3 : 5)); else { B.p(x - 1, y, MIRON + 2); B.p(x + 1, y, MIRON + 4); } } }
function w_noose(B, x, y) { B.r(x - 2, y, 1, 4, MWOOD + 3); B.r(x + 2, y, 1, 4, MWOOD + 4); B.r(x - 1, y + 4, 3, 1, MWOOD + 3); B.r(x - 1, y - 1, 3, 1, MWOOD + 4); B.r(x, y - 3, 1, 2, MWOOD + 5); }
/* a candle: lit side, shaded side, runs of wax and a pool at its foot; returns where the flame sits */
function w_candle(B, x, yb, h) { B.r(x, yb - h, 2, h, MWAX + 3); B.r(x + 1, yb - h, 1, h, MWAX + 4); B.p(x + 1, yb - h, MWAX + 5); B.p(x, yb - h - 1, MWAX); if (h > 3) { B.r(x - 1, yb - h + 1, 1, 2 + (h & 1), MWAX + 4); B.p(x - 1, yb - h + 3 + (h & 1), MWAX + 5); } if (h > 6) B.r(x + 2, yb - h + 2, 1, 3, MWAX + 2); B.r(x - 1, yb - 1, 4, 1, MWAX + 2); B.p(x + 2, yb - 1, MWAX + 3); return [x, yb - h - 1]; }
/* gravestones: 0 rounded head, 1 cross, 2 ringed cross, 3 obelisk, 4 broken stub; bevelled, chipped, mossy, carved */
function w_grave(kind, w, h, sd) {
  const S = WPB(w + 8, h + 4), x0 = 4, yb = h + 2, m = MSTONE, cx = x0 + (w >> 1);
  if (kind === 0 || kind === 4) { for (let y = 0; y < h; y++) { const hw = y < w / 2 ? sqrt(max(0, (w / 2) ** 2 - (w / 2 - y) ** 2)) : w / 2; S.row(cx - hw, cx + hw, yb - h + y, m + 3); }
    if (kind === 4) S.f(0, 0, S.w, S.h, (x, y) => y < yb - h * 0.45 + (x - cx) * 0.5 + (hash(x, sd) - 0.5) * 3 ? -2 : -1); }
  else if (kind === 1 || kind === 2) { const aw = w >> 1, ay = yb - h + max(5, round(h * 0.3)); S.r(cx - 2, yb - h, 4, h, m + 3); S.r(cx - aw, ay - 2, aw * 2, 4, m + 3); S.r(cx - 3, yb - h, 6, 2, m + 3); S.r(cx - aw, ay - 3, 2, 6, m + 3); S.r(cx + aw - 2, ay - 3, 2, 6, m + 3);
    if (kind === 2) for (let a = 0; a < 6.3; a += 0.08) { const px = cx + cos(a) * (aw - 2), py = ay + sin(a) * (aw - 2); if (abs(px - cx) > 2 && abs(py - ay) > 2) S.r(px - 0.5, py - 0.5, 2, 2, m + 3); } S.r(cx - 4, yb - 3, 8, 3, m + 3); }
  else { for (let y = 0; y < h; y++) { const hw = y < 5 ? y * 0.6 + 0.5 : 2.5 + (y / h) * (w / 2 - 3); S.row(cx - hw, cx + hw, yb - h + y, m + 3); } S.r(cx - (w >> 1), yb - 4, w, 4, m + 3); S.r(cx - (w >> 1) + 1, yb - 6, w - 2, 2, m + 3); }
  for (let k = 0; k < 3; k++) if (hash(sd, k + 20) < 0.6) { const px = x0 + floor(hash(sd, k + 23) * w), py = yb - h + floor(hash(sd, k + 26) * h * 0.5); if (S.g(px, py) >= 0 && (S.g(px + 1, py) < 0 || S.g(px - 1, py) < 0 || S.g(px, py - 1) < 0)) { S.p(px, py, -1); if (k) S.p(px, py + 1, -1); } } // chips
  S.f(0, 0, S.w, S.h, (x, y) => S.g(x, y) < 0 ? -1 : m + (x < cx - w * 0.2 ? 2 : 3)); S.lit();
  if (kind === 0 && w > 9) { S.f(x0 + 2, yb - h + 3, x0 + w - 2, yb - 2, (x, y) => S.g(x - 2, y) >= 0 && S.g(x + 2, y) >= 0 && S.g(x, y - 2) >= 0 && (S.g(x - 3, y) < 0 || S.g(x, y - 3) < 0) ? m + 1 : -1); // the sunk panel
    const gl = floor(hash(sd, 30) * 3), gy = yb - h + (w >> 1) + 1; if (gl === 0) { S.r(cx, gy - 2, 1, 7, m + 1); S.r(cx - 2, gy, 5, 1, m + 1); S.r(cx + 1, gy - 1, 1, 6, m + 5); } else if (gl === 1) { S.s(['.111.', '11111', '1.1.1', '.111.', '.1.1.'], cx - 2, gy - 2, m); S.r(cx - 2, gy + 4, 5, 1, m + 4); } else for (let k = 0; k < 3; k++) { S.r(cx - 3 + (k & 1), gy - 1 + k * 3, 5 - (k & 1), 1, m + 1); S.r(cx - 3 + (k & 1), gy + k * 3, 5 - (k & 1), 1, m + 4); } }
  if (hash(sd, 31) < 0.5) { let px = cx + round((hash(sd, 32) - 0.5) * w * 0.5), py = yb - h + 2; for (let k = 0; k < h * 0.6; k++) { if (S.g(px, py) > 0) S.p(px, py, m + 1); py++; if (hash(sd + k, 33) < 0.4) px += hash(sd, k) < 0.5 ? 1 : -1; } } // a crack
  for (let x = x0 - 1; x <= x0 + w; x++) { const hh = floor(hash(sd + x, 34) * 4 * (x < cx ? 1.4 : 0.6)); for (let y = 0; y < hh; y++) if (S.g(x, yb - 1 - y) >= 0) S.p(x, yb - 1 - y, MMOSS + (y === hh - 1 ? 4 : 2 + (x & 1))); } // moss creeping up from the foot
  if (hash(sd, 35) < 0.6) for (let x = x0; x < cx; x++) for (let y = yb - h; y < yb - h + 6; y++) if (S.g(x, y) >= 0 && S.g(x, y - 1) < 0 && hash(x, sd + 36) < 0.7) { S.p(x, y, MMOSS + 4); if (hash(x, sd) < 0.5) S.p(x, y + 1, MMOSS + 2); }
  return S.edge();
}
/* a dead tree: trunk and forking limbs with bark furrows, a knot, snapped stubs; m is the material (wood up close, haze far off) */
function w_deadTree(B, x, yb, h, sd, m = MWOOD, wd0 = 5, o = {}) {
  const tips = [], S = WPB(B.w, B.h);
  const br = (px, py, a, len, wd, dep) => { const ex = px + cos(a) * len, ey = py + sin(a) * len; S.l(px - wd / 2, py, ex - wd / 2, ey, m + 2, max(1, round(wd)));
    if (len < 7 || dep > 6) { tips.push([round(ex), round(ey)]); return; } const hh = hash(px * 0.37 + dep, py * 0.61 + sd), sn = hash(py + sd, px) < 0.5 ? -1 : 1;
    if (hh < 0.14 && dep > 0) { S.r(ex - wd / 2 - 1, ey - 1, round(wd) + 2, 2, m + 2); return; } // snapped off
    br(ex, ey, a + sn * (0.18 + hh * 0.45), len * (0.7 + hh * 0.12), max(1, wd - 1), dep + 1); br(ex, ey, a - sn * (0.35 + hash(px + sd, py) * 0.6), len * (0.55 + hash(ex, ey) * 0.2), max(1, wd - 1.6), dep + 1);
    if (wd > 3 && hash(ex, sd) < 0.5) br(px + cos(a) * len * 0.55, py + sin(a) * len * 0.55, a + sn * 1.1, len * 0.42, 1.4, dep + 3); };
  for (let k = 0; k < wd0 + 4; k++) S.r(x - (wd0 >> 1) - 2 + k, yb - (k < 2 || k > wd0 + 1 ? 2 : 5), 1, 5, m + 2); // root flare
  br(x, yb - 3, -PI / 2 + (o.lean || 0), h * 0.36, wd0, 0); S.lit();
  if (wd0 > 3) { for (let y = yb - round(h * 0.4); y < yb; y++) { let a = -1, b = -1; for (let px = x - wd0 - 3; px < x + wd0 + 4; px++) if (S.g(px, y) >= 0) { if (a < 0) a = px; b = px; } if (b - a < 3) continue; const f1 = a + 1 + round((b - a - 2) * (0.3 + 0.12 * sin(y * 0.3 + sd))), f2 = a + round((b - a) * 0.72); if ((y + sd) % 7) S.p(f1, y, m + 1); if ((y * 3 + sd) % 11 > 2) S.p(f2, y, m + 4); }
    const ky = yb - round(h * 0.22); S.e(x, ky, 1.2, 1.8, m); S.p(x + 1, ky - 2, m + 4); S.p(x + 2, ky, m + 4); }
  B.put(S.edge(o.oc), 0, 0); return tips;
}

/* ---------- parallax layers: flat tone bands, hazier and lighter the farther away ---------- */
function bSky(i) { return wRunG(bSkyG(i)); }
function* bSkyG(i) {
  if (wPreT(0)) yield 0; if (T.sky === 'none') return null; if (WSKB && WSKB.k === T.key) return WSKB.B.cv(); if (i > 2) return yield* WLV[i].skyG(); const B = WPB(W, H, VY), EX = 318, EY = 78, ER = 30;
  if (wPreT(1)) yield 0; if (i === 0) yield* wFS(B, 0, -VY, W, HW, (x, y) => { const d = hypot(x - 340, y - 64), cl = fbm(x * 0.011 + 3, y * 0.045), c2 = fbm(x * 0.03 + 9, y * 0.11);
    if (d < 0 && cl + c2 * 0.3 < 0.74) return MSKYM + (hypot(x - 336, y - 60) < 2.6 || hypot(x - 345, y - 69) < 2 || hypot(x - 334, y - 69) < 1.5 || hypot(x - 344, y - 58) < 1.2 ? 9 : (x - 340) - (y - 64) > -5 ? 11 : 10);
    return MSKYM + clamp(floor((0.2 + 0.52 * ((y + VY) / (215 + VY)) + (cl - 0.5) * 0.85 + (c2 - 0.5) * 0.16 + (d < 24 ? 0.2 : d < 40 ? 0.12 : d < 62 ? 0.06 : 0) + (y > 196 ? 0.08 : 0)) * 10), 0, 9); });
  else yield* wFS(B, 0, -VY, W, HW, (x, y) => { const d = hypot(x - EX, y - EY), a = Math.atan2(y - EY, x - EX); if (d < ER - 1) return MSKYM; if (d < ER + 1.5) return MSKYM + 11; if (d < ER + 3.5 + sin(a * 9 + sin(a * 3) * 2) * 1.5) return MSKYM + 10;
    if (y < 150 && d > ER + 30 && hash(x * 1.3, y * 0.7) > 0.9975) return MSKYM + 9;
    return MSKYM + clamp(floor((0.04 + 0.42 * (y / 215) ** 2 + (fbm(x * 0.012 + 3, y * 0.06) - 0.5) * 0.36 * (0.4 + y / 200) + exp(-(d - ER) / 26) * 0.55 * (0.75 + 0.25 * sin(a * 9 + sin(a * 3) * 2)) + exp(-(d - ER) / 80) * 0.25) * 10), 0, 9); });
  if (wPreT(2)) yield 0; WSKB = { k: T.key, B }; return B.cv();
}
function bFar(i) { return wRunG(bFarG(i)); }
function* bFarG(i) {
  if (wPreT(3)) yield 0; if (i > 2) return yield* WLV[i].farG();
  if (wPreT(4)) yield 0; const w = 560, B = WPB(w, H, VY), h1 = new Float32Array(w).fill(HW), h2 = new Float32Array(w).fill(HW), lit = [];
  if (wPreT(5)) yield 0; const put = (ht, x, y) => { const xi = ((floor(x) % w) + w) % w; if (y < ht[xi]) ht[xi] = y; }, per = (x, f, s) => sin(x / w * 6.283 * f + s);
  if (wPreT(6)) yield 0; for (let k = 0; k < (i === 0 ? 5 : 12); k++) { const cx = hash(k, 21 + i) * w, tw = 9 + hash(k, 22) * 16, th = (i === 0 ? 50 : 80) + hash(k, 23 + i) * 80, roof = 24 + hash(k, 24) * 40;
    for (let x = floor(cx - tw); x <= cx + tw; x++) { const q = abs(x - cx) / tw; put(h1, x, 204 - th - max(0, 1 - q / 0.4) * roof - (q > 0.78 ? 9 - (q - 0.78) * 30 : 0)); }
    put(h1, cx, 204 - th - roof - 7); if (i > 0) for (let b = 1; b < 26; b++) { put(h1, cx + tw + b, 204 - th * 0.55 + b * 1.6); put(h1, cx - tw - b, 204 - th * 0.55 + b * 1.6); } }
  if (wPreT(7)) yield 0; if (i === 0) { for (const s of [-1, 1]) { const cx = 300 + s * 17; for (let x = cx - 8; x <= cx + 8; x++) { const q = abs(x - cx) / 8; put(h1, x, 96 - max(0, 1 - q / 0.5) * 26 - (q > 0.7 ? 6 : 0)); } put(h1, cx, 62); } for (let x = 291; x < 310; x++) put(h1, x, 118 - max(0, 8 - abs(x - 300)) * 2.4); for (let b = 1; b < 40; b++) { put(h1, 325 + b, 126 + (b % 12 < 3 ? -7 : 0)); put(h1, 275 - b, 136 + (b % 10 < 3 ? -6 : 0)); } } // the cathedral of Askfall, far ahead
  if (wPreT(8)) yield 0; for (let x = 0; x < w; x++) h1[x] = floor(min(h1[x], 178 + per(x, 2, 1) * 9 + per(x, 5, 3) * 5));
  if (wPreT(9)) yield 0; for (let k = 0; k < 26; k++) { const cx = hash(k, 1 + i) * w, tw = 5 + hash(k, 2) * 14, th = (i === 0 ? 22 : 36) + hash(k, 3 + i) * (i === 0 ? 60 : 84), roof = 10 + hash(k, 4) * 26;
    for (let x = floor(cx - tw); x <= cx + tw; x++) { const q = abs(x - cx) / tw; put(h2, x, 208 - th - (1 - q) * roof * (q < 0.25 ? 1.8 : 1) - (q > 0.8 && k % 3 === 0 ? 6 : 0)); }
    if (k % 4 === 0) { put(h2, cx, 208 - th - roof * 1.8 - 6); put(h2, cx - 1, 208 - th - roof * 1.8 - 3); put(h2, cx + 1, 208 - th - roof * 1.8 - 3); }
    if (hash(k, 5) < 0.75) lit.push([floor(cx), 208 - th + 8 + floor(hash(k, 6) * 30), k]); }
  if (wPreT(10)) yield 0; for (let x = 0; x < w; x++) h2[x] = floor(min(h2[x], 190 + per(x, 3, 2) * 7 + per(x, 8, 5) * 3));
  if (wPreT(11)) yield 0; yield* wFS(B, 0, -VY, w, HW, (x, y) => { const xr = (x + 1) % w; if (y >= h2[x]) return MFARM + (y < h2[xr] || y - h2[x] < 1 ? 3 : y > 214 ? 1 : 2); if (y >= h1[x]) return MFARM + (y < h1[xr] ? 5 - 1 : 4) - (y - h1[x] > 40 ? 0 : 0); return -1; });
  if (wPreT(12)) yield 0; for (const [lx, ly, k] of lit) if (ly > h2[lx] + 2) { B.r(lx, ly, 1, 2, k % 3 === 0 ? MFIRE + 3 : MFARM + 5); if (k % 5 === 0) B.r(lx + 2, ly, 1, 2, MFARM + 5); }
  if (wPreT(13)) yield 0; if (i === 0) { B.r(299, 84, 3, 4, MFARM + 5); B.r(283, 100, 1, 3, MFARM + 5); B.r(317, 100, 1, 3, MFARM + 5); }
  if (wPreT(14)) yield 0; return B.cv();
}
function bMid(i) { return wRunG(bMidG(i)); }
function* bMidG(i) {
  if (wPreT(15)) yield 0; if (i > 2) return yield* WLV[i].midG();
  if (wPreT(16)) yield 0; const w = 720, B = WPB(w, H, VY), m = MMIDM, gy = x => 207 + round(sin(x / w * 6.283 * 3) * 2 + sin(x / w * 6.283 * 7 + 1) * 1.5);
  if (wPreT(17)) yield 0; const arcade = (x0, n, top, span, pw, brk) => { const x1 = x0 + n * span + pw, yd = top - 12; B.r(x0, yd, x1 - x0, 216 - yd, m + 3); B.r(x0 - 2, yd - 3, x1 - x0 + 4, 3, m + 3);
    for (let k = 0; k < n; k++) { const cx = x0 + pw + k * span + (span - pw) / 2, r = (span - pw) / 2; B.f(floor(cx - r), top - 8, round(cx + r), 216, (x, y) => y > top + r * 0.9 || ((x - cx) / r) ** 2 + ((y - top - r * 0.9) / (r * 0.9 + 4)) ** 2 < 1 ? -2 : -1); }
    if (brk) B.f(x0, 0, x1 + 4, 216, (x, y) => (x - x0) > brk - (y - yd) * 0.35 + (hash(floor(y / 5), x0) - 0.5) * 14 + (y > top + 30 ? 14 : 0) && !(x > x0 + brk + 30 && y > top + 70 - (hash(floor(x / 4), 7) * 14)) ? -2 : -1); };
  if (wPreT(18)) yield 0; if (i < 2) { arcade(34, 3, 104, 62, 13, i === 0 ? 150 : 0); arcade(492, 1, 128, 54, 11, 0); B.f(480, 100, 570, 150, (x, y) => y < 122 + (hash(floor(x / 6), 3) - 0.5) * 16 ? -2 : -1); }
  if (wPreT(19)) yield 0; if (i === 0) { // gallows with two hanged, a chapel with one lit window, grave crosses
    B.r(330, 118, 4, 98, m + 3); B.r(322, 116, 50, 4, m + 3); for (let t = 0; t < 14; t++) B.r(334 + t, 134 - t, 2, 1, m + 3); B.r(324, 204, 16, 3, m + 3);
    for (const [hx, ln] of [[352, 14], [366, 20]]) { B.r(hx, 120, 1, ln, m + 2); B.e(hx, 122 + ln, 1.6, 1.8, m + 3); B.r(hx - 2, 124 + ln, 4, 10, m + 3); B.r(hx - 1, 134 + ln, 3, 5, m + 3); B.r(hx - 1, 139 + ln, 1, 3, m + 3); B.r(hx + 1, 139 + ln, 1, 2, m + 3); }
    B.r(628, 170, 22, 46, m + 3); for (let t = 0; t < 14; t++) B.r(625 + t, 170 - t, 28 - t * 2, 1, m + 3); B.r(637, 144, 4, 14, m + 3); B.r(634, 148, 10, 3, m + 3);
    for (let k = 0; k < 9; k++) { const cx = 24 + floor(hash(k, 44) * 670), hh = 9 + floor(hash(k, 45) * 13), ln = round((hash(k, 46) - 0.5) * 4); B.l(cx + ln, gy(cx) - hh, cx, gy(cx) + 3, m + 3, 2); B.r(cx + round(ln * 0.6) - 3, gy(cx) - hh + 4, 8, 2, m + 3); } }
  else if (i === 1) for (const hx of [300, 420, 640]) { B.r(hx - 4, 96, 8, 120, m + 3); B.r(hx - 7, 92, 14, 5, m + 3); B.r(hx - 3, 72, 6, 20, m + 3); B.e(hx, 68, 3, 3.5, m + 3); B.r(hx - 6, 78, 12, 3, m + 3); } // saints on their columns
  if (wPreT(20)) yield 0; for (let x = 0; x < w; x++) B.r(x, gy(x), 1, 24, m + 2);
  if (wPreT(21)) yield 0; B.lit(); if (wPreT(WPLN)) yield 0; yield* wFS(B, 0, -VY, w, HW, (x, y) => { const c = B.g(x, y); return c === m + 3 && y % 8 === 3 && B.g(x, y - 1) === m + 3 ? m + 2 : -1; }); // courses of masonry
  if (wPreT(22)) yield 0; for (let k = 0; k < (i === 0 ? 5 : 2); k++) { if (wPreT(WPLN)) yield 0; const tx = [270, 430, 590, 16, 700][k] + (i ? 90 : 0); w_deadTree(B, tx, gy(tx) + 2, 96 + hash(k, 33 + i) * 70, k * 7 + i, m, 4 + (k % 3), { lean: (hash(k, 32) - 0.5) * 0.3, oc: m + 1 }); }
  if (wPreT(23)) yield 0; if (i === 0) { B.r(636, 184, 5, 9, MFIRE + 3); B.r(637, 183, 3, 1, MFIRE + 3); B.r(638, 184, 1, 9, m); B.r(636, 188, 5, 1, m); B.p(637, 186, MFIRE + 5); }
  if (wPreT(24)) yield 0; return B.cv();
}
function bFore(i) { return wRunG(bForeG(i)); }
function* bForeG(i) {
  if (wPreT(25)) yield 0; if (i > 2) return WLV[i].fore();
  if (wPreT(26)) yield 0; const w = 1400, B = WPB(w, H, VY), m = MDRK;
  /* moor (round 31): the near trees have no trunk in the picture (wForeClear takes anything that stands in the fight out whole, which left their boughs floating with a sawn edge):
     their boughs now reach in from above the top edge of the frame, so each one is held by something the eye accepts, and nothing of them comes near the fighters */
  if (wPreT(27)) yield 0; if (i < 1) for (const [tx, dr] of [[70, 1], [700, -1], [1150, 1]]) { const br = (px, py, s0, len, wd, d) => { const an = dr > 0 ? s0 : PI - s0; let ex = px + cos(an) * len, ey = py + sin(an) * len; if (ey > 104) { if (py > 96) return; const q = (104 - py) / (ey - py); ex = px + (ex - px) * q; ey = 104; len *= q; } B.l(px, py, ex, ey, m + 2, max(1, round(wd)));
      if (len > 9) { const nl = len * 0.74, lim = nl > 16 ? 0.8 : 1.35; br(ex, ey, clamp(s0 - 0.2 - hash(px + d, py) * 0.6, -lim, lim), nl, max(1, wd - 1.2), d + 1); br(ex, ey, clamp(s0 + 0.25 + hash(py, px + d) * 0.6, -lim, lim), len * 0.7, max(1, wd - 1.5), d + 1); } };
    br(tx - dr * 30, -VY - 22, 0.5, 74, 8, 0); br(tx + dr * 40, -VY - 14, 0.72, 40, 5, 1); }
  if (wPreT(28)) yield 0; for (const [tx, lean] of i < 1 ? [] : [[70, 0.25], [700, -0.2], [1250, 0.2]]) { for (let y = -VY; y < HW; y++) { const ww = i >= 1 ? 11 + (y < 30 - VY ? (30 - VY - y) * 0.4 : y > HW - 34 ? (y - HW + 34) * 0.5 : 0) : 22 + (y / HW) * 14 + sin(y * 0.11) * 3, ox = i >= 1 ? tx : tx + sin(y * 0.03) * 8 + (270 - y) * lean * 0.3; B.row(ox - ww / 2, ox + ww / 2, y, m + 2); }
    if (i < 1) for (const [bx, by, a, ln, wd] of [[tx + 16, 80, -0.5, 46, 6], [tx - 12, 50, -2.3, 40, 5], [tx + 12, 20, -0.2, 52, 5]]) { const br = (px, py, an, len, wdd, d) => { const ex = px + cos(an) * len, ey = py + sin(an) * len; B.l(px, py, ex, ey, m + 2, max(1, round(wdd))); if (len > 6) { br(ex, ey, an - 0.2 - hash(px + d, py) * 0.6, len * 0.74, max(1, wdd - 1), d + 1); br(ex, ey, an + 0.25 + hash(py, px + d) * 0.6, len * 0.7, max(1, wdd - 1), d + 1); } }; br(bx, by, a, ln, wd, 0); } }
  if (wPreT(29)) yield 0; for (let k = 0; k < 12; k++) { const fx = floor(hash(k, 110 + i) * w), len = 14 + floor(hash(k, 111) * 46); if (i === 2) for (let y = 0; y < len; y++) { const wd = Math.ceil((len - y) / len * 5); B.r(fx - wd, y - VY, wd * 2, 1, m + 2); } else { for (let y = 0; y < len; y++) B.p(fx + ((y >> 1) & 1), y - VY, m + 2); B.r(fx - 2, len - VY, 1, 5, m + 2); B.r(fx + 3, len - VY, 1, 5, m + 2); B.r(fx - 1, len + 5 - VY, 4, 1, m + 2); B.r(fx - 1, len - 1 - VY, 4, 1, m + 2); } } // stalactites, or nooses left on the bough
  if (wPreT(30)) yield 0; for (let fx = 0; fx < w; fx += 7) if ((fx > 250 && fx < 560) || (fx > 860 && fx < 1120)) { const hh = 26 + (fx % 21 === 0 ? 8 : 0); B.r(fx, HW - hh, 2, hh, m + 2); B.r(fx - 1, HW - hh - 2, 4, 2, m + 2); B.r(fx, HW - hh - 5, 2, 3, m + 2); }
  if (wPreT(31)) yield 0; for (const [a, b] of [[250, 560], [860, 1120]]) { B.r(a, HW - 20, b - a, 2, m + 2); B.r(a, HW - 8, b - a, 3, m + 2); }
  if (wPreT(32)) yield 0; for (let fx = 0; fx < w; fx++) B.r(fx, HW - 5 - round(sin(fx / w * 6.283 * 9) * 2 + sin(fx / w * 6.283 * 23) * 1.5 + 2), 1, 14, m + 2);
  if (wPreT(33)) yield 0; B.lit(); { const o = B.d.slice(), og = (x, y) => x >= 0 && x < w && y + VY >= 0 && y + VY < H ? o[(y + VY) * w + x] : -1, ed = c => c === m + 3 || c === m + 4;
    B.f(0, -VY, w, HW, (x, y) => { const c = og(x, y); const th = og(x - 1, y) >= 0 && og(x, y + 1) >= 0 && og(x - 1, y + 1) >= 0; return c === m + 4 ? (th ? MMIDM + 5 : m + 1) : c === m + 3 ? (th ? m + 5 : m + 1) : c === m + 1 ? m : c === m + 2 ? (ed(og(x + 1, y)) || ed(og(x, y - 1)) || ed(og(x + 1, y - 1)) || ed(og(x + 2, y)) || ed(og(x, y - 2)) ? m + 3 : m + 1) : -1; }); } return B.cv();
}

/* ---------- the ground in section, under the floor line (round 31) ----------
   wSec(key) gives the painter of everything from the floor line down: f(x, yy), yy = 0 on the floor line, a colour index back. Every act is the
   same sentence in its own stone: a lit top edge to stand on, a made floor (turf, cobbles, snow on ashlar, flagstones), what it rests on, and
   then the body going down into the dark in flat steps (a one-row checker at each seam, nothing softer). All placement is by hash on the
   world x, so nothing repeats inside a screen except what a mason would repeat. Nothing here is gameplay: the floor line itself is GY as before. */
function wSec(key) {
  const ck = (x, y) => ((x + y) & 1) === 0, cl = (m, t) => m + clamp(t, 0, 5);
  /* the joints of a course of uneven stones: cells of cw, each joint pushed 0..jit px; gives [px right of the joint, width to the next joint, cell] */
  const jn = (x, cw, jit, sd) => { let c = floor(x / cw), a = c * cw + floor(hash(c, sd) * jit); if (x < a) { c--; a = c * cw + floor(hash(c, sd) * jit); } return [x - a, (c + 1) * cw + floor(hash(c + 1, sd) * jit) - a, c]; };
  /* a field stone bedded in earth, one per cell at most and wholly inside its cell: 0 no stone, -1 the dark line of earth under one, 1..5 its tone
     (lit along the top, a mid body, the underside in shade) */
  const stn = (x, yy, cw, ch, y0, sd, dens) => { if (yy < y0) return 0; const c = floor(x / cw), r = floor((yy - y0) / ch); if (hash(c + r * 57, sd) > dens) return 0;
    const rx = 3 + floor(hash(c, r + sd + 9) * (cw / 2 - 4.5)), ry = 2 + floor(hash(r + sd, c) * (ch / 2 - 3.2)), mx = c * cw + rx + 1 + floor(hash(c + 3, r + sd) * (cw - 2 * rx - 2)), my = y0 + r * ch + ry + 1 + floor(hash(c, r * 3 + sd + 1) * (ch - 2 * ry - 3)), dx = x - mx, dy = yy - my,
      inn = (u, v) => (abs(u) / (rx + 0.5)) ** 2.6 + (abs(v) / (ry + 0.5)) ** 2.6 <= 1;
    if (!inn(dx, dy)) return inn(dx, dy - 1) ? -1 : 0; if (!inn(dx, dy - 1)) return dx < -rx * 0.2 ? 5 : 4; if (!inn(dx, dy + 1)) return 1; if (!inn(dx + 1, dy)) return 2; if (!inn(dx - 1, dy)) return 4; return dy < 0 && dx < 1 ? 4 : 3; };
  /* the moor: a turf lip, topsoil, a seam of peat, clay, and the dark; field stones all the way down, dimmer the deeper */
  if (key === 'moor') return (x, yy) => { const lip = 3 + (hash(x >> 2, 701) < 0.4 ? 1 : 0) + (hash(x >> 3, 702) < 0.25 ? 1 : 0);
    if (yy === 0) return MMOSS + (hash(x, 703) < 0.3 ? 4 : 5); if (yy < lip) return MMOSS + (yy === 1 ? 3 : hash(x, yy + 704) < 0.35 ? 3 : 2); if (yy === lip) return MEARTH;
    const d = yy + round(sin(x * 0.045) * 1.5 + sin(x * 0.013 + 2) * 2.5), s = yy < 60 ? stn(x, yy, 19, 11, 7, 711, 0.42) : 0; if (s > 0) { const dm = yy > 40 ? 2 : yy > 22 ? 1 : 0; return MSTONE + max(s > 3 ? 2 : 1, s - dm); }
    let m = MEARTH, t;
    if (d < 15) t = d === 14 && ck(x, yy) ? -1 : d === 9 && hash(x >> 1, 705) < 0.6 ? 3 : 4; else if (d < 30) t = -1; else if (d < 45) t = d === 44 && ck(x, yy) ? 1 : d === 37 && hash(x >> 1, 707) < 0.5 ? 3 : 2; else if (d < 58) t = d === 57 && ck(x, yy) ? 0 : 1; else t = 0;
    if (t < 0) { m = MWOOD; t = d === 29 && ck(x, yy) ? -2 : (d === 21 || d === 22) && hash(x >> 2, d + 706) < 0.55 ? 3 : 2; if (t === -2) { m = MEARTH; t = 2; } }
    const f = hash(x >> 1, yy * 3 + 708); if (f < (t ? 0.045 : 0.02)) t++; else if (f > 0.965) t--; if (s < 0) t--; return cl(m, t); };
  /* the plague town: a course of cobbles, their sand bed, then the sewer's brick with a culvert mouth now and then */
  if (key === 'plague') return (x, yy) => {
    if (yy < 8) { const [lx, w, c] = jn(x, 10, 4, 720), v = hash(c, 721) < 0.3 ? 1 : 0, e = lx === 1 || lx === w - 1;
      if (yy === 0) return MSTONE + (lx === 0 ? 3 : hash(x, 722) < 0.25 ? 4 : 5); if (lx === 0) return MEARTH; if (yy === 1) return e ? MEARTH + 1 : MSTONE + 4 - v;
      if (yy < 6) return MSTONE + (lx === 1 ? 4 : lx === w - 1 ? 2 : 3) - v; if (yy === 6) return e ? MEARTH : MSTONE + 2 - v; return lx < 3 || lx > w - 3 ? MEARTH : MSTONE + 1; }
    if (yy < 14) { const f = hash(x >> 1, yy + 723); return MWALL + (yy === 8 ? 1 : yy === 13 ? 2 : f < 0.12 ? 4 : f > 0.86 ? 2 : 3); }
    { const cc = floor(x / 240), ax = cc * 240 + 70 + floor(hash(cc, 724) * 100), R0 = 15, cy = 44, dx = x - ax; if (abs(dx) <= R0 + 5 && yy >= cy - R0 - 5) { const rr = yy < cy ? hypot(dx, yy - cy) : abs(dx);
        if (rr <= R0) return yy >= 56 ? MGL2 + (yy === 56 ? (hash(x >> 1, 725) < 0.5 ? 4 : 3) : yy < 60 ? 2 : 1) : MEARTH + (dx < -R0 + 3 && yy > cy - 6 ? 1 : 0);
        if (rr <= R0 + 5) { const q = yy < cy ? Math.atan2(cy - yy, dx) * 9 / PI : -1, jt = yy < cy ? q - floor(q) < 0.15 : (yy - cy) % 6 === 5; if (jt) return MEARTH; return MSTONE + (yy > 54 ? 1 : 2) + (rr > R0 + 4 && dx <= 2 && yy < cy ? 2 : rr <= R0 + 1 ? 0 : 1); } } }
    const yb = yy - 14, r = floor(yb / 6), ly = yb % 6, sx = x + (r & 1) * 7, lx = sx % 14, base = [4, 3, 3, 2, 2, 1, 1, 1, 0, 0][min(9, r)];
    if (hash(x >> 1, 727) < 0.07 && yb < 3 + hash(x >> 1, 728) * 16) return MMOSS + (ly === 0 ? 3 : 2);
    if (lx === 0 || ly === 5) return MEARTH + max(0, base - 3); return cl(MEARTH, base - (hash(floor(sx / 14), r + 726) < 0.3 ? 1 : 0) + (ly === 0 ? 1 : 0) - (lx === 13 && base > 1 ? 1 : 0)); };
  /* the fortress: a lip of snow with icicles, then dressed blocks, each with a lit top and left arris and a shaded bed */
  if (key === 'fortress') return (x, yy) => { const s1 = 1 + fbm(x * 0.05, 7) * 2.5; if (yy < s1) return MGL2 + (yy === 0 ? 5 : 4); if (yy < s1 + 1) return MGL2 + 2;
    { const ih = hash(x, 730); if (ih < 0.08) { const le = Math.ceil(s1 + 1), n = 2 + floor(hash(x, 731) * 5); if (yy - le < n) return MGLS + (yy - le === n - 1 ? 3 : ih < 0.03 ? 5 : 4); } }
    const yb = yy - 2, r = floor(yb / 12), ly = yb % 12, [lx, w, c] = jn(x + r * 13, 27, 8, 732 + r), base = [4, 3, 2, 2, 1, 0][min(5, r)] - (r < 4 && hash(c, r + 733) < 0.3 ? 1 : 0);
    if (lx === 0 || ly === 11) return r > 3 ? MSTONE : MWALL + (r > 1 ? 0 : 1); if (r === 1 && ly === 0 && hash(x >> 1, 735) < 0.25) return MGL2 + 1;
    let t = base; if (ly === 0) t++; else if (ly === 10 || lx === w - 1) t--; else if (lx === 1 && base > 1) t++; else if (ly > 2 && ly < 9 && lx > 2 && lx < w - 3 && hash(x >> 1, ly + c * 3 + 734) < 0.07) t--; return cl(MSTONE, t); };
  /* the cathedral: flagstones on a mortar bed over a course of brick relieving arches (one in five walled up), a footing, the foundation.
     the crypt: the slab over packed bone (skulls, a tier of long-bone ends, skulls), a ledge, rough blocks */
  const cr = key === 'crypt', KN = ['.44.', '4553', '3432', '.22.'];
  return (x, yy) => {
    if (yy < 7) { const [lx, w, c] = jn(x, 34, 10, 740), v = hash(c, 741) < 0.35 ? 1 : 0, o = cr ? 0 : 1;
      if (yy === 0) return MSTONE + (lx === 0 ? 3 : 5) - o; if (lx === 0) return MWALL; if (yy === 1) return MSTONE + 4 - o; if (yy === 2) return MSTONE + (lx === 1 ? 4 : 3) - o; if (yy === 6) return MSTONE + 1;
      return MSTONE + (lx === 1 ? 4 : lx === w - 1 ? 2 : 3 - v) - o; }
    if (yy === 7) return MWALL;
    if (cr) {
      if (yy < 32) { const t = floor((yy - 8) / 8), ly = (yy - 8) % 8;
        if (t !== 1) { const sx = x + t * 4, cc = floor(sx / 9), lx = sx % 9, fl = hash(cc, 751 + t) < 0.5; if (hash(cc, 750 + t) < 0.14) return lx === 8 || ly === 7 ? MSTONE : MSTONE + (ly === 0 ? 2 : 1); const ch = lx < 7 ? WSK7[ly][fl ? 6 - lx : lx] : '.'; return ch === '.' ? MSTONE : ch === '0' ? MBONE : MBONE + max(1, +ch - 2 - (t >> 1)); }
        const ly2 = ly % 4, lx = (x + (ly >= 4 ? 2 : 0)) % 5, ch = lx < 4 ? KN[ly2][lx] : '.'; return ch === '.' ? MSTONE : MBONE + max(1, +ch - 2 - (hash(floor((x + (ly >= 4 ? 2 : 0)) / 5), 753 + (ly >> 2)) < 0.3 ? 1 : 0)); }
      if (yy < 35) return MSTONE + (yy === 32 ? 3 : yy === 33 ? 2 : 1);
      const yb = yy - 35, r = floor(yb / 10), ly = yb % 10, [lx, w, c] = jn(x + r * 9, 24, 9, 754 + r), base = [2, 1, 1, 0][min(3, r)] - (r < 2 && hash(c, r + 755) < 0.3 ? 1 : 0);
      if (lx === 0 || ly === 9) return MSTONE; return cl(MSTONE, base + (ly === 0 ? 1 : 0) - (lx === w - 1 && base > 1 ? 1 : 0)); }
    if (yy < 10) return MWALL + (yy === 8 ? (hash(x >> 1, 742) < 0.18 ? 3 : 2) : 1);
    if (yy < 36) { const P = 28, k = floor(x / P), dx = x % P - 14, a = abs(dx), yv = yy - 23, rr = yv < 0 ? hypot(dx, yv) : a;
      if (rr <= 10) { if (hash(k, 743) < 0.2) { const by = yy - 12, rw = floor(by / 4), bx = (x + (rw & 1) * 4) % 8; return by % 4 === 3 || bx === 0 ? MWALL : MSTONE + 1; } return MWALL + (yy > 32 ? 1 : dx < -6 && yv > -4 ? 1 : 0); }
      if (rr <= 13) { if (yv < 0) { const q = Math.atan2(-yv, dx) * 7 / PI; if (q - floor(q) < 0.17) return MWALL; return MSTONE + (rr > 12 ? 4 : 3) - (dx > 3 ? 1 : 0); } return yv % 4 === 3 ? MWALL : MSTONE + (dx < 0 ? 3 : 2); }
      const by = yy - 10, rw = floor(by / 4), sx = x + (rw & 1) * 5; if (by % 4 === 3 || sx % 10 === 0) return MWALL + 1; return MSTONE + (hash(floor(sx / 10), rw + 744) < 0.3 ? 1 : 2); }
    if (yy < 39) { const [lx] = jn(x, 40, 12, 745); return lx === 0 ? MWALL : MSTONE + (yy === 36 ? 3 : yy === 37 ? 2 : 1); }
    const yb = yy - 39, r = floor(yb / 5), ly = yb % 5, sx = x + (r & 1) * 8, base = [3, 3, 2, 2, 1, 1, 0][min(6, r)];
    if (sx % 16 === 0 || ly === 4) return MWALL + (base > 2 ? 1 : 0); return cl(MWALL, base - (hash(floor(sx / 16), r + 746) < 0.3 ? 1 : 0) + (ly === 0 && base > 0 ? 1 : 0)); };
}

/* ---------- the playfield wall and the ground, as clean courses of stone lit block by block ---------- */
function bWall(C) { return wRunG(bWallG(C)); }
function* bWallG(C) {
  if (wPreT(34)) yield 0; const { i, HB, wall, PILS, slots, HOLES, ROSE } = C, hasW = T.wins.length > 0, BW = i === 2 ? 34 : 28, BH = i === 2 ? 16 : 12;
  if (wPreT(35)) yield 0; const wdxA = new Int16Array(L).fill(999), wiA = new Int8Array(L).fill(-1), pilA = new Int8Array(L).fill(99), nwA = new Int16Array(L).fill(999), hoA = new Int8Array(L).fill(99);
  if (wPreT(36)) yield 0; T.wins.forEach((wx, k) => { const hw = ROSE[k] ? 42 : 33; for (let x = max(0, wx - hw); x <= min(L - 1, wx + hw); x++) { wdxA[x] = x - wx; wiA[x] = k; } });
  if (wPreT(37)) yield 0; for (const px of PILS) for (let x = max(0, px - 16); x <= min(L - 1, px + 16); x++) pilA[x] = x - px;
  if (wPreT(38)) yield 0; for (const hx of HOLES) for (let x = max(0, hx - 14); x <= min(L - 1, hx + 14); x++) hoA[x] = x - hx;
  if (wPreT(39)) yield 0; for (let x = 0; x < L; x++) for (const cx of T.wins) if (abs(x - cx) < abs(nwA[x])) nwA[x] = x - cx;
  /* light in three flat steps */
  if (wPreT(40)) yield 0; const lum = (x, y) => { let l = 0; for (const cx of T.wins) { const dx = max(0, abs(x - cx) - 23); if (dx < 150) l += exp(-hypot(dx, y < 40 ? 40 - y : y > BASE ? (y - BASE) * 0.55 : 0) / 30) * 0.8; } for (const [lx, ly, r, s] of T.lights) if (abs(x - lx) < 200) l += exp(-hypot(x - lx, (y - ly) * 1.2) / r) * s; for (const [lx, ly, r, s] of ACC) if (abs(x - lx) < 130) l += exp(-hypot(x - lx, y - ly) / r) * s; return l; };
  if (wPreT(41)) yield 0; const lv = C.lv = (x, y) => { const l = lum(x, y); return l > 0.62 ? 2 : l > 0.22 ? 1 : 0; };
  if (wPreT(42)) yield 0; const flv = new Int8Array(L); for (let x = 0; x < L; x++) flv[x] = lv(floor(x / 8) * 8 + 4, GY - 4);
  if (wPreT(43)) yield 0; const bt = new Map(), brk = T.wins.map((wx, k) => i === 1 && hash(k, 77) < 0.45);
  if (wPreT(44)) yield 0; const arch = (dx, y, hw, spr, base) => { const a = abs(dx); if (y > base || a > hw) return false; if (y >= spr) return true; return (a + hw) ** 2 + (spr - y) ** 2 <= (2 * hw) ** 2; };
  if (wPreT(45)) yield 0; const SEC = wSec(T.key), ground = (x, yy) => { const l = flv[x];
    /* indoors the top three rows step up two tones (crypt: into the pale stone ramp), so the fighters stand on a lit edge */
    if (i > 0 && yy < 3) return yy === 0 ? (i === 2 ? MSTONE + 5 : MWALL + 5) : yy === 1 ? (i === 2 ? MSTONE + 4 : MWALL + (l ? 5 : 4)) : i === 2 ? MSTONE + 3 : MWALL + 4;
    if (yy < 6) { const jt = hash(floor(x / 3), 91 + i) < 0.1 && x % 3 === 0; return yy === 0 ? MWALL + (l ? 5 : 4) : yy === 1 ? MWALL + (l > 1 ? 4 : 3) : yy === 5 ? MWALL + 1 : jt ? MWALL + 1 : MWALL + (l > 1 ? 3 : 2) + (yy === 2 && jt ? 0 : 0); }
    if (yy === 6) return MWALL;
    if (i === 0) { if (yy < 9) return MEARTH + 1; const cx = floor(x / 13), cy = floor(yy / 9), h = hash(cx, cy + 40); if (h < 0.3 && yy < 44) { const rx = 2 + h * 12, ry = 1.5 + h * 6, dx = x - cx * 13 - 6, dy = yy - cy * 9 - 4, q = (dx / rx) ** 2 + (dy / ry) ** 2; if (q < 1) return q > 0.55 && dy - dx * 0.4 < 0 ? MWALL + (l ? 4 : 3) : MWALL + 2; if (q < 1.5 && dy > 0) return MEARTH; }
      return MEARTH + (yy > 40 ? 0 : yy > 24 ? 1 : (hash(floor(x / 5), floor(yy / 3)) < 0.14 ? 3 : 2)); }
    if (yy < 9) return x % 6 < 3 ? MWALL + (yy === 7 ? 3 + min(1, l) : 2) : MWALL;
    const fl = (x + 12) % 24, fy = yy - 9;
    if (fy < 16) { const a = abs(fl - 12); if (a < 7 && fy > 2 + max(0, 6 - (7 - a) * 2.4)) return fl - 12 === -6 ? MWALL + 2 : MWALL; if (a < 8 && fy > 1 + max(0, 6 - (8 - a) * 2.4)) return MWALL + (fl > 12 ? 4 : 1); return fy === 0 ? MWALL + 3 + min(1, l) : a > 10 && fy > 3 && fy < 13 ? MWALL + 1 : MWALL + 2 + (l > 1 ? 1 : 0); }
    if (fy < 18) return fy === 16 ? MWALL + 3 : MWALL;
    const row = floor(yy / 9), ox = (row % 2) * 11, lx2 = (x + ox) % 22, ly2 = yy % 9; return lx2 === 0 || ly2 === 0 ? MWALL : MWALL + (yy > 48 ? 1 : ly2 === 1 ? 2 : hash(row, floor((x + ox) / 22)) < 0.3 ? 2 : 1); };
  /* the top of the hall: over the blind arcade a clerestory in every bay, and the wall arch of the vault springing from capital to capital */
  if (wPreT(46)) yield 0; const clr = (x, y) => { const dx = ((nwA[x] + 105) % 210 + 210) % 210 - 105, a = abs(dx), ln = -VY + 4 + (a / 105) ** 2 * 40, v = y - ln;
    if (a >= 92 && y >= -37 && y < -31) return y === -37 ? MSTONE + 5 : y === -32 ? MSTONE + 1 : (y === -35 && a % 3 === 0) ? MSTONE + 1 : MSTONE + (a > 102 ? 3 : dx > 0 ? 4 : 2);
    if (pilA[x] === 99 && a > 92 && y >= -31 && y < -22 && a >= 92 + (y + 31) * 1.4) return a - (92 + (y + 31) * 1.4) < 1 ? MSTONE : MSTONE + (a > 102 ? 3 : dx > 0 ? 4 : 2);
    if (v < 0) { const s2 = y - (-32 - (105 - a) * 1.7), s3 = y - (-32 - (105 - a) * 0.8); if (a > 58 && abs(s2) < 1.6) return MSTONE + (s2 < -0.5 ? 1 : dx > 0 ? 3 : 2); if (a > 30 && abs(s3) < 1.3 && v < -4) return MSTONE + (s3 < 0 ? 1 : 2);
      const k = floor(-v); return y < -VY + 5 ? MWALL : k % 7 === 6 || (x + (floor(k / 7) % 2) * 9) % 18 === 0 ? MWALL : MWALL + 1; }
    if (v < 4) return MSTONE + (v < 1 ? 2 : v < 2 ? (dx > 0 ? 5 : 4) : v < 3 ? 3 : 1);
    if (v < 6) return MWALL;
    if (y >= -3) return MSTONE + (y === -3 ? 5 : y === -2 ? 3 : 1);
    if (y >= -6 && a < 20) return MSTONE + (y === -6 ? 5 : y === -4 ? 1 : 3);
    const glass = (d, yy, big) => { if (i === 2) { if (yy === -20 || yy === -21) return MIRON + 2; if ((d + 60) % 5 === 0) return MIRON + (yy > -14 ? 3 : 1); const hz = fbm(d * 0.1 + x * 0.01, yy * 0.08); return yy > -15 - hz * 6 ? MGLS + 3 : yy > -26 - hz * 8 ? MGLS + 2 : yy > -42 - hz * 8 ? MGLS + 1 : MGLS; }
      if (big) { const rd = hypot(d, yy + 42); if (abs(rd - 6) < 1.1 || (abs(d) < 1 && yy > -35)) return MSTONE + 3; if (rd < 5) return rd < 2 ? MGLS : MGL2 + (rd < 3.6 ? 5 : 3); }
      const u = d + yy + 400, w2 = d - yy + 400; if (u % 6 === 0 || w2 % 6 === 0) return MGLS; const hq = hash(floor(u / 6) + floor(x / 210) * 7, floor(w2 / 6)); return MGLS + (hq < 0.35 ? 2 : hq < 0.8 ? 3 : 4); };
    if (arch(dx, y, 12, -36, -7)) return glass(dx, y, 1); if (arch(dx, y, 15, -36, -7)) return MSTONE + (arch(dx, y, 13, -36, -7) ? 1 : dx < 0 || y < -48 ? 4 : 3); if (arch(dx, y, 16, -36, -7)) return MWALL;
    const d2 = a - 34; if (arch(d2, y, 5, -26, -7)) return glass(d2, y, 0); if (arch(d2, y, 7, -26, -7)) return MSTONE + (arch(d2, y, 6, -26, -7) ? 1 : (dx < 0 ? -d2 : d2) < 0 || y < -32 ? 4 : 3);
    return -9; };
  if (wPreT(47)) yield 0; yield* wFS(HB, 0, -VY, L, HW, (x, y) => {
    if (y >= GY) return SEC(x, y - GY);
    const te = topEdge[x]; if (y < te) return -1;
    if (hoA[x] !== 99) { const dx = hoA[x]; if (arch(dx, y, 8, 86, 128)) return abs(dx) < 1 && y > 104 + hash(x, 3) * 9 || (y > 122 && abs(dx) > 5) ? MSTONE + 2 : -1; if (arch(dx, y, 11, 86, 131)) return MSTONE + (y > 128 ? 5 : dx > 0 ? 4 : arch(dx, y, 10, 86, 130) ? 2 : 3); if (y > 131 && y < 135 && abs(dx) < 14) return MSTONE + (y === 132 ? 5 : 2); }
    if (hasW && i > 0 && y < 0) { const v = clr(x, y); if (v !== -9) return v; }
    const wi = wiA[x], wdx = wdxA[x];
    if (wi >= 0) {
      if (ROSE[wi]) { const dy = y - 98, r = hypot(wdx, dy), a = Math.atan2(dy, wdx); if (r < 40) { if (r >= 36) return MSTONE + (r > 39 ? 1 : wdx - dy > 8 ? 4 : wdx - dy < -30 ? 2 : 3); if (r >= 34) return MSTONE + 1;
          const sec = ((a / (PI / 4)) % 1 + 1) % 1, sn = floor((a + PI) / (PI / 4)), sp = abs(sec - 0.5) > 0.5 - 1.1 / max(4, r * PI / 4);
          if (r < 4) return MGLS; if (r < 7) return MGL2 + 5; if (r < 9.5) return MGLS + 2; if (r < 11.5) return MSTONE + (wdx - dy > 0 ? 4 : 2);
          if (sp || abs(r - 23) < 1.2) return MSTONE + (abs(r - 23) < 1.2 ? 3 : 2); if (brk[wi] && fbm(wdx * 0.11 + wi * 5.3, y * 0.09) > 0.66) return MWALL;
          if (r > 30) return hypot(r - 29.5, (sec - 0.5) * r * 0.78) < 3 ? MGL2 + 4 : MGLS + 1; if (r > 23) return abs(sec - 0.5) < 0.16 && r < 28 ? MGL2 + 3 : (sn & 1 ? MGLS + 3 : MGLS + 4) - (floor(r / 3) & 1 ? 1 : 0) + (abs(sec - 0.5) > 0.36 ? -1 : 0);
          return (sn & 1 ? MGL2 + 2 : MGLS + 4) + (r < 16 ? 1 : 0) - (abs(sec - 0.5) < 0.12 ? 1 : 0); }
        if (r < 42) return MWALL + 1; }
      else if (inWin(wdx, y)) { const a = abs(wdx), rd = hypot(wdx, y - (SPR - 6));
        if (!inWin(wdx, y, -2)) return MSTONE + (inWin(wdx - 1, y - 1, -2) ? 1 : 2);
        if (i === 2) { if (y === 100 || y === 140 || y === 101 || y === 141) return MIRON + 2; if ((wdx + 21) % 6 === 0) return MIRON + (y > 150 ? 3 : 1);
          /* behind the bars: an ossuary arch under the bell's foundation. Roots through the crown, bones stacked on three ledges, water seeping down, a cold glow from below */
          const hz = fbm(wdx * 0.09 + wi * 3, y * 0.05), rt = hash(wdx >> 1, wi + 300); if (rt > 0.45 && (wdx & 1) === 0 && y < SPR + 2 + rt * 44) return MEARTH + (rt > 0.8 ? 3 : 2);
          for (const sy of [98, 126, 154]) { const d = sy - y; if (d === 0) return MSTONE + 3; if (d === -1) return MSTONE + 1; if (d > 0 && d < 9) { const q = wdx + 27 + (sy % 7), cx = q % 9 - 4, r = hypot(cx, d - 4.5); if (r < 3.7 && hash(floor(q / 9), sy + wi) < 0.82) return d === 5 && abs(cx) === 1 ? MDRK : d === 2 && cx === 0 ? MDRK + 1 : MBONE + (cx > 1 ? 4 : cx < -1 ? 2 : 3) - (sy < 120 ? 1 : 0); } }
          if (hash(wi, 310) < 0.7 && abs(wdx - 9 + (wi % 3) * 8) < 1 && y > SPR && (y + wi) % 11 > 2) return MGLS + 3;
          return y > 170 - hz * 14 ? MGLS + 3 : y > 150 - hz * 16 ? MGLS + 2 : y > 118 - hz * 22 ? MGLS + 1 : y > 76 - hz * 10 ? MGLS : MDRK + 1; }
        if (a < 1.5 && y > SPR + 6 || abs(rd - 10.5) < 1.3 && y < SPR + 8 || abs(y - 126) < 1.5 || (y > SPR + 4 && y < SPR + 8 && a > 2)) return MSTONE + (wdx > 0 || y < SPR ? 3 : 2);
        if (brk[wi] && fbm(wdx * 0.11 + wi * 5.3, y * 0.07) > 0.64) return MWALL;
        if (rd < 9.2) return rd < 3 ? MGLS : rd < 5.6 ? MGL2 + 5 : (floor((Math.atan2(y - SPR + 6, wdx) + PI) / (PI / 4)) & 1 ? MGLS + 3 : MGL2 + 3);
        if (y < SPR + 4) return (wdx + y) % 7 === 0 || (wdx - y + 700) % 7 === 0 ? MGLS : MGLS + 2 + (hash(floor((wdx + y) / 7), floor((wdx - y + 700) / 7) + wi) < 0.4 ? 1 : 0);
        const dx = a - 10.5, ft = y - (y > 126 ? 132 : 84); // a mourner under a halo in each light, in dark glass on a ground of red quarries
        if (y < 126 || y < 168) { const top = y > 126 ? 134 : 86, hy = top + 6; if (hypot(dx, y - hy) < 2.3) return MGL2 + 5; if (hypot(dx, y - hy) < 4.6) return hypot(dx, y - hy) < 3.5 ? MGLS + 1 : MGL2 + 4; if (y > hy + 2 && y < top + (y > 126 ? 34 : 37) && abs(dx) < 2.2 + (y - hy) * 0.11) return abs(dx) < 0.6 || (y - hy) % 9 === 8 ? MGLS + 1 : MGLS + (dx > 0 ? 3 : 2) - (wi & 1 ? 0 : 0) + (wi % 3 === 0 ? 0 : 0); }
        if (a > 19 || a < 3.2 || abs(ft) < 0) return (y % 6 === 0) ? MGLS : MGL2 + (hash(floor(y / 6), wi + (wdx > 0 ? 1 : 0)) < 0.5 ? 3 : 2);
        const u = wdx + y, v = wdx - y + 700; if (u % 6 === 0 || v % 6 === 0) return MGLS; const hq = hash(floor(u / 6) + wi * 9, floor(v / 6)); return hq < 0.08 ? MGL2 + 3 : hq < 0.1 ? MFIRE + 3 : MGLS + (hq < 0.4 ? 2 : hq < 0.8 ? 3 : 4); }
      else { if (inWin(wdx, y, 3)) return MSTONE + (inWin(wdx, y, 1) ? 2 : wdx > 0 || y < SPR - 8 ? 4 : 3); if (inWin(wdx, y, 4)) return MWALL + 1;
        if (y > BASE + 5 && y < BASE + 11 && abs(wdx) < 31) return MSTONE + (y === BASE + 6 ? 5 : y === BASE + 10 ? 1 : abs(wdx) === 30 ? 1 : 3); if (y >= BASE + 11 && y < BASE + 13 && abs(wdx) < 28) return MWALL; } }
    const d = pilA[x];
    if (d !== 99 && (i > 0 || te < 60)) { const cap = y > 44 && y < 58, base = y > 196, hw = cap ? round(15 - (57 - y) * 0.0 - (y > 50 ? (y - 50) * 0.6 : 0)) : base ? round(12 + (y - 196) * 0.25) : 10;
      if (abs(d) <= hw) { if (abs(d) === hw) return MSTONE; const q = (d + hw) / (2 * hw); let t = q < 0.14 ? 1 : q < 0.4 ? 2 : q < 0.62 ? 3 : q < 0.9 ? 4 : 3; if (!cap && !base && abs(q - 0.76) < 0.03) t = 5;
        if (cap) return y === 45 ? MSTONE + 5 : y < 48 ? MSTONE + min(5, t + 1) : y === 48 ? MSTONE + 1 : MSTONE + t - ((d + 40) % 5 < 2 && y < 56 ? 1 : 0); if (base) return y === 197 || y === 205 ? MSTONE + min(5, t + 1) : y === 198 || y === 206 ? MSTONE + 1 : MSTONE + t;
        if ((y + 380) % 38 === 0) return MSTONE + 1; if ((y + 380) % 38 === 1) return MSTONE + min(5, t + 1); return MSTONE + max(1, t - (i === 1 && (d + 20) % 5 === 0 ? 1 : 0)); } }
    if (hasW && y >= 0 && y < 31) { if (y >= 27) return y === 27 ? MSTONE + 4 : y === 30 ? MWALL : x % 4 < 2 ? MSTONE + 3 : MWALL;
      const ax = (x % 16) - 8, a = abs(ax); if (y > 3 && y < 25) { if (a < 5 && y > 8 + a * 1.7) return ax === -4 ? MWALL + 3 : y === 24 ? MWALL + 1 : MWALL; if (a < 6 && y > 6 + a * 1.7) return MSTONE + (ax > 0 ? 3 : 2); if (a >= 7) return MSTONE + (ax > 0 ? 2 : 3); } return y === 25 || y === 3 ? MWALL + 1 : MWALL + 2; }
    if (y >= 186) { const l = lv(floor(x / 30) * 30 + 15, 198);
      if (y < 190) return y === 186 ? MSTONE + (l ? 4 : 3) : y === 189 ? MWALL : MWALL + 3;
      if (i === 2 && y < 210) { const ry = (y - 190) % 7, rw = floor((y - 190) / 7), sx = (x + rw * 3) % 6, sk = WSK5[ry < 5 ? ry : 0][min(4, sx)], hq = hash(floor((x + rw * 3) / 6), rw + 7); if (ry >= 5) return ry === 5 ? MBONE + 1 : MWALL; if (sx === 5 || sk === '.') return MWALL; return sk === '0' ? MWALL : MBONE + clamp((+sk) - 3 + l - (hq < 0.3 ? 1 : 0), 1, 3); }
      const px = (x + 7) % 30; if (y >= 210) return y === 210 ? MWALL + 4 : MWALL + 2; if (px === 0) return MWALL + 1;
      if (px >= 4 && px <= 26 && y >= 194 && y <= 207) { if (y === 194 || px === 4) return MWALL; if (y === 207 || px === 26) return MWALL + 3 + min(1, l); return MWALL + 1; } return MWALL + 2 + min(1, l); }
    if (i === 2 && wi < 0 && y >= 60 && y <= 115) { const u = abs(nwA[x]); if (u >= 42 && u <= 82) { const ry = (y - 61) % 20; if (y >= 61 && ry <= 13 && u > 42 && u < 82 && y < 115) return ry === 13 ? MSTONE + 4 : ry === 12 ? MWALL + 1 : nwA[x] === -81 || nwA[x] === 43 ? MWALL + 2 : MWALL; if (ry === 19 || ry === 14 || u === 42 || u === 82 || y === 60) return MSTONE + (ry === 19 || u === (nwA[x] > 0 ? 42 : 82) ? 1 : 2); } }
    // open edges of a ruin: a pale rim to the right and on top, a dark one to the left
    if (te > 0) { if (y - te < 2) return MWALL + (y === te ? 5 : 4); if (x + 1 < L && topEdge[x + 1] > y) return MWALL + 5; if (x > 0 && topEdge[x - 1] > y) return MWALL + 1; }
    const row = floor(y / BH), ox = (row % 2) * (BW >> 1) + floor(hash(row, 1) * 8), col = floor((x + ox) / BW), lx = (x + ox) - col * BW, ly = y - row * BH, key = row * 4096 + col;
    let b = bt.get(key); if (b === undefined) { const h = hash(row * 7 + 1, col + i * 13), l = lv(col * BW - ox + BW / 2, row * BH + BH / 2); b = (h < 0.035 ? 16 : 0) | (h > 0.5 && h < 0.56 ? 32 : 0) | (h > 0.6 && h < 0.68 ? 64 : 0) | clamp(2 + l + (h < 0.16 ? -1 : h > 0.9 ? 1 : 0) - (y < 46 ? 1 : 0), 1, 4); bt.set(key, b); }
    const t = b & 7; if (lx === 0 || ly === 0) return MWALL + (t > 2 ? 1 : 0);
    if (b & 16) return ly === BH - 1 || lx === 1 ? MWALL + t : ly === BH - 2 && lx > 2 ? MWALL + 1 : MWALL; // a stone fallen out: dark hole, lit lower lip
    if (b & 32 && abs(lx - BW / 2 - (ly - BH / 2) * 0.9 - (ly & 2)) < 0.8) return MWALL + max(0, t - 2); // a crack
    if (b & 64 && lx > BW - 4 && ly < 4 && lx - ly > BW - 5) return MWALL + (t > 2 ? 1 : 0); // a chipped corner
    return MWALL + (ly === 1 ? t + 1 : hash(x, y) > 0.988 ? t - 1 : t); });
}

/* ---------- things that hang and sway: built once as a sprite, sheared a pixel at a time when drawn ---------- */
function cageArt(S, cx, y, sd) {
  w_skull(S, cx - 4 + (sd & 1), y + 7, 7, sd & 1); for (let k = 0; k < 3; k++) { S.r(cx - 3, y + 16 + k * 2, 7, 1, MBONE + (k ? 3 : 4)); S.p(cx - 4, y + 17 + k * 2, MBONE + 2); S.p(cx + 4, y + 17 + k * 2, MBONE + 3); } S.r(cx, y + 15, 1, 8, MBONE + 2);
  for (const dx of [-7, -4, 0, 4, 7]) { S.r(cx + dx, y + 5, 1, 20, MIRON + (dx < -5 ? 2 : dx > 5 ? 5 : dx > 0 ? 4 : 3)); S.l(cx + dx, y + 5, cx + sign(dx), y + 1, MIRON + (dx > 0 ? 4 : 2)); }
  S.r(cx - 7, y + 5, 15, 1, MIRON + 4); S.r(cx - 7, y + 14, 15, 1, MIRON + 2); S.p(cx + 7, y + 14, MIRON + 4); S.r(cx - 8, y + 24, 17, 2, MIRON + 3); S.r(cx - 8, y + 24, 17, 1, MIRON + 4); S.p(cx + 8, y + 24, MIRON + 5); S.r(cx - 1, y, 3, 2, MIRON + 4);
  S.r(cx + 8, y + 18, 2, 1, MBONE + 4); S.r(cx + 9, y + 19, 1, 6, MBONE + 3); S.r(cx + 9, y + 25, 2, 2, MBONE + 4); S.p(cx + 10, y + 27, MBONE + 2); // an arm through the bars
  for (const dx of [-3, 2]) { S.r(cx + dx, y + 26, 1, 7 + (dx > 0 ? 2 : 0), MBONE + 3); S.r(cx + dx + 1, y + 26, 1, 6, MBONE + 4); S.r(cx + dx, y + 33 + (dx > 0 ? 2 : 0), 2, 2, MBONE + 3); } S.r(cx - 5, y + 26, 1, 3, MBLO + 3); S.p(cx - 5, y + 29, MBLO + 4);
}
function mkHang(kind, len, sd, o = {}) {
  const S = WPB(31, len + 56), cx = 15; let fl = null;
  if (kind === 'hanged' || kind === 'skel') { w_rope(S, cx, 0, len + 3); if (kind === 'skel') w_skeleton(S, cx, len, { tilt: sd & 1 ? 1 : -1, seed: sd, noL: sd % 3 === 0, cutR: sd % 4 === 1 }); else w_hanged(S, cx, len, sd); w_noose(S, cx + (kind === 'skel' ? (sd & 1 ? 1 : -1) : 0), len + 6); }
  else { w_chain(S, cx, 0, len);
    if (kind === 'cage') cageArt(S, cx, len, sd);
    else if (kind === 'chand') { fl = []; for (const dx of [-12, 12, -6, 6, 0]) S.l(cx, len, cx + dx, len + 9 + (abs(dx) < 9 ? 3 : 0), MIRON + (dx > 0 ? 3 : 2)); for (let a = 0; a < 6.3; a += 0.05) S.p(cx + cos(a) * 13, len + 11 + sin(a) * 3, MIRON + (sin(a) > 0.2 ? 4 : 2)); S.r(cx - 13, len + 11, 27, 1, MIRON + 3); S.r(cx - 1, len + 12, 3, 4, MIRON + 3); S.p(cx, len + 16, MIRON + 5);
      for (const dx of [-12, -6, 0, 6, 12]) { const yy = len + 11 + (abs(dx) < 9 ? 3 : 0); S.r(cx + dx - 1, yy, 3, 1, MIRON + 4); S.r(cx + dx, yy - 4, 1, 4, MWAX + 4); S.p(cx + dx, yy - 1, MWAX + 2); fl.push([dx, yy - 5]); } }
    else { S.r(cx, len, 1, 4, MIRON + 4); S.r(cx - 2, len + 4, 3, 1, MIRON + 4); S.r(cx - 3, len + 2, 1, 2, MIRON + 3); // a meat hook
      if (o.meat) { S.ball(cx, len + 11, 4, 7, MBLO, 1, 4); for (let k = 0; k < 4; k++) { S.r(cx - 2, len + 6 + k * 3, 5, 1, MBONE + (k & 1 ? 2 : 3)); } S.r(cx - 1, len + 18, 1, 4, MBONE + 3); S.p(cx - 1, len + 22, MBONE + 4); S.r(cx + 1, len + 18, 1, 2, MBLO + 3); } } }
  const Cc = S.edge(kind === 'hanged' || kind === 'skel' ? undefined : MIRON).crop(); { const cv0 = Cc.cv(); if (kind === 'hanged') { const x2 = cv0.getContext('2d'); x2.globalCompositeOperation = 'source-atop'; x2.fillStyle = 'rgba(0,0,0,0.4)'; x2.fillRect(0, 0, cv0.width, cv0.height); x2.globalCompositeOperation = 'source-over'; } return { s: cv0, px: cx - Cc.ox, fl }; };
}

/* ---------- everything that stands on, hangs from or is carved into the wall and the ground ---------- */
function bDecor(C) { return wRunG(bDecorG(C)); }
function* bDecorG(C) {
  if (wPreT(48)) yield 0; const { i, HB, F, wall, PILS, slots, landY, spots, perch, HOLES } = C, goldC = i !== 1, cv = goldC ? 2 : 1, DC = ['#9cc8c0', '#c8141e', '#96d0e6'][i], lightAt = x => T.lights.some(l => abs(l[0] - x) < 26);
  if (wPreT(49)) yield 0; const res = x => C.RES.some(r => x > r[0] && x < r[1]);
  if (wPreT(50)) yield 0; const drip = (x, y, col, lo, hi) => F.drips.push({ x, y, c: col, lo, hi, t: rnd(0, hi), ye: landY(x, y) });
  if (wPreT(51)) yield 0; const obj = (w, h, fn) => { const S = WPB(w, h); fn(S); return S; };
  if (wPreT(52)) yield 0; const cand = (x, yb, h) => { const S = WPB(8, h + 6), p = w_candle(S, 3, h + 4, h); HB.put(S.edge(), x - 3, yb - h - 4); F.cand.push({ x: x + p[0] - 3, y: yb - h - 4 + p[1] + 1, k: goldC ? 1 : 0, p: hash(x, yb) * 6 }); };
  if (wPreT(53)) yield 0; const glow = (x, y, r, a) => { F.gl.push({ x, y, r, a, k: goldC ? 1 : 0 }); spots.push([x, y, r * 0.9, cv]); ACC.push([x, y, r * 0.8, min(0.8, a * 1.6)]); };
  if (wPreT(54)) yield 0; const streak = (x, y, len, w2) => { if (!wall(x, y) || !wall(x, y + len)) return; HB.r(x, y, 1, len, MBLO + 2); HB.r(x, y, 1, min(3, len), MBLO + 3); HB.p(x, y + len, MBLO + 3); if (w2) { HB.r(x + 1, y, 1, len >> 1, MBLO + 1); HB.r(x - 1, y, 3, 1, MBLO + 3); } };
  if (wPreT(55)) yield 0; const pool = (x, w) => { HB.r(x - (w >> 1), GY, w, 1, MBLO + 3); HB.r(x - (w >> 1) + 1, GY + 1, w - 2, 1, MBLO + 2); HB.r(x - (w >> 2), GY, 2, 1, MBLO + 5); for (let k = 0; k < w / 5; k++) { const px = x - (w >> 1) + 1 + floor(hash(x, k) * (w - 2)), ln = 1 + floor(hash(k, x) * 3); HB.r(px, GY + 1, 1, ln, MBLO + 2); HB.p(px, GY + ln, MBLO + 1); } };
  if (wPreT(56)) yield 0; const hang = (kind, x, y0, len, sd, o) => { if (y0 <= 0) { y0 -= VY; len += VY; } const h = mkHang(kind, len, sd, o), c = { x, y0, len, kind, s: h.s, px: h.px, fl: h.fl, ph: hash(x, 9) * 6, sp: 1 + hash(x, 10) * 0.6, amp: kind === 'chand' ? 0.025 : 0.04 + hash(x, 11) * 0.04, kick: 0 }; F.cages.push(c); return c; };
  if (wPreT(57)) yield 0; const bonePile = (x, sd) => { const S = WPB(30, 14); w_bone(S, 3, 11, 15, 9); w_bone(S, 9, 12, 24, 11, 2); if (sd & 1) w_bone(S, 17, 6, 22, 11); for (let k = 0; k < 4; k++) if (sd & 2) { S.r(4 + k * 3, 6, 1, 5, MBONE + 3); S.p(5 + k * 3, 5, MBONE + 4); S.p(6 + k * 3, 6, MBONE + 2); } w_skull(S, sd & 2 ? 17 : 6, 4, sd & 4 ? 6 : 7, sd & 1); if (sd & 8) w_skull(S, 1, 6, 6, 1, 1); S.f(0, 13, 30, 14, () => -2); HB.put(S.edge(), x - 15, GY - 13); };

  /* ----- blood: dried runs down the wall faces, and over the front edge of the ground along the whole level ----- */
  if (wPreT(58)) yield 0; for (let k = 0; k < L / 34; k++) { const x = 20 + floor(hash(k, 140 + i) * (L - 40)), te = max(0, topEdge[x]), y = i === 0 ? te + 2 : 32 + floor(hash(k, 141) * 110); if (te < 170 && hash(k, 142) < (i === 1 ? 0.9 : 0.55)) streak(x, y, 6 + floor(hash(k, 143) * 30), hash(k, 144) < 0.3); }
  if (wPreT(59)) yield 0; if (i === 1) for (const wx of T.wins) for (let k = 0; k < 4; k++) { const x = wx - 26 + floor(hash(wx, k) * 52), len = 4 + floor(hash(k, wx) * 20); HB.r(x, BASE + 11, 1, len, MBLO + 2); HB.r(x, BASE + 11, 1, 3, MBLO + 3); HB.p(x, BASE + 11 + len, MBLO + 4); }
  if (wPreT(60)) yield 0; for (let x = 6; x < L - 6; x += (i === 1 ? 9 : 14) + floor(hash(x, 150) * (i === 1 ? 24 : 40))) { const h = hash(x, 151), ln = 1 + floor(h * h * 3), w2 = h > 0.7 ? 2 : 1; HB.r(x - 1, GY, w2 + 2, 1, MBLO + 3); HB.r(x, GY + 1, w2, ln, MBLO + 2); HB.p(x, GY + ln, MBLO + 1); if (h > 0.85) { HB.r(x - 3, GY, 9, 1, MBLO + 2); HB.p(x + 1, GY, MBLO + 5); HB.r(x - 2, GY + 1, 6, 1, MBLO + 2); } }

  /* ----- pillars: gargoyles with dripping maws, cobwebs under the capitals ----- */
  if (wPreT(61)) yield 0; const web = (ox, oy, s, r) => { for (const [dx, dy] of [[1, 0], [0.83, 0.45], [0.45, 0.83], [0.05, 1]]) HB.l(ox, oy, ox + s * dx * r, oy + dy * r, MIRON + 4); for (const q of [0.45, 0.75, 1]) { let px = ox + s * r * q, py = oy; for (const [dx, dy] of [[0.83, 0.45], [0.45, 0.83], [0.05, 1]]) { const nx = ox + s * dx * r * q * 0.92, ny = oy + dy * r * q * 0.92; HB.l(px, py, nx, ny, MIRON + 3); px = nx; py = ny; } } };
  if (wPreT(62)) yield 0; PILS.forEach((px, n) => { if (px < 30 || px > L - 60 || (i === 0 && topEdge[px] > 40)) return; const G = obj(21, 14, S => { S.s(WGARG, 1, 1, MSTONE, { e: MFIRE + 3 }); S.edge(); });
    if (wall(px + 22, 40) && n % 2 === 0) { HB.put(G, px + 9, 40); drip(px + 29, 53, DC, 1.2, 4); if (i > 0) streak(px + 28, 54, 14 + (n % 3) * 6); }
    if (wall(px - 22, 40) && n % 3 !== 1) { HB.put(G, px - 30, 40, true); if (n % 2) drip(px - 29, 53, DC, 2, 6); }
    for (const s of [-1, 1]) if (wall(px + s * 26, 60) && hash(px, s + 3) < 0.7) web(px + s * 11, 59, s, 19); });

  /* ----- growth: moss and ivy on the moor ruins, roots through the crypt vault ----- */
  if (wPreT(63)) yield 0; if (i === 0) { for (let x = 2; x < L - 2; x++) { const te = topEdge[x]; if (te > 0 && te < GY - 2 && hash(x, 99) < 0.4) { HB.p(x, te, MMOSS + 3); if (hash(x, 98) < 0.5) HB.p(x, te - 1, MMOSS + 4); if (hash(x, 97) < 0.3) HB.r(x, te + 1, 1, 1 + floor(hash(x, 96) * 3), MMOSS + 2); } }
    for (let k = 0; k < L / 30; k++) { const x = 4 + floor(hash(k, 100) * (L - 8)), te = topEdge[x]; if (te < 12 || te > 180) continue; const len = 8 + floor(hash(k, 101) * 34); for (let t = 0; t < len && te + t < GY - 2; t++) { const px = x + round(sin(t * 0.45 + k) * 1.6); HB.p(px, te + t, MMOSS + 2); if (t % 3 === 1) { const s = (t / 3 | 0) & 1 ? 1 : -1; HB.p(px + s, te + t, MMOSS + 4); HB.p(px + s, te + t + 1, MMOSS + 3); } } } }
  if (wPreT(64)) yield 0; if (i === 2) for (let k = 0; k < L / 30; k++) { const x = 6 + floor(hash(k, 100) * (L - 12)); if (abs(C.nw(x)) < 40) continue; const len = 12 + floor(hash(k, 101) * 40); for (let t = 0; t < len; t++) { const px = x + round(sin(t * 0.3 + k) * 2.2); HB.r(px, t, t < len * 0.4 ? 2 : 1, 1, MMOSS + 2); if (t < len * 0.4) HB.p(px + 1, t, MMOSS + 4); HB.p(px - 1, t, MWALL); if (t === floor(len * 0.6) && k % 2) for (let q = 1; q < 9; q++) HB.p(px + (k % 4 ? q : -q), t + q, MMOSS + (q & 1 ? 2 : 3)); } if (k % 3 === 0) drip(x, len, DC, 2, 7); }

  /* ----- signature pieces ----- */
  if (wPreT(65)) yield 0; if (i === 0) {
    { // the hanging tree: a giant dead oak, its limbs heavy with the hanged
      const TX = 432, S = WPB(280, 222), cxy = y => 140 + sin(y * 0.021) * 6, limbs = [[70, 150, 64, 12, 30, 8], [52, 134, 44, 262, 22, 7], [112, 146, 104, 214, 84, 5], [30, 140, 26, 96, 4, 5]], br = (px, py, a, len, wd, d) => { const ex = px + cos(a) * len, ey = py + sin(a) * len; S.l(px, py, ex, ey, MWOOD + 2, max(1, round(wd))); if (len > 7 && d < 5) { br(ex, ey, a - 0.3 - hash(px + d, py) * 0.5, len * 0.7, wd - 1, d + 1); if (hash(py, px + d) < 0.7) br(ex, ey, a + 0.35 + hash(py, px) * 0.5, len * 0.6, wd - 1.4, d + 1); } };
      for (const [y0, x0, ya, xb, yb, wd] of limbs) { S.l(x0 - wd / 2, y0, (x0 + xb) / 2, ya - 6, MWOOD + 2, wd); S.l((x0 + xb) / 2, ya - 6 + (wd >> 1), xb, yb, MWOOD + 2, wd - 2); br(xb, yb, Math.atan2(yb - ya, xb - x0), 22, 3, 1); br((x0 + xb) / 2, ya - 6, -PI / 2 + (xb > x0 ? 0.5 : -0.5), 26, 3, 2); }
      S.lit();
      for (let y = 0; y < 222; y++) { const hw = 12 + (y > 168 ? (y - 168) ** 1.5 * 0.1 : 0) + sin(y * 0.05) * 2 + (y < 40 ? -(40 - y) * 0.12 : 0), c = cxy(y), x0 = round(c - hw), x1 = round(c + hw); for (let x = x0; x <= x1; x++) { const q = (x - x0) / (x1 - x0), fr = (x + round(sin(y * 0.09 + x * 0.7) * 1.3)) % 5; S.p(x, y, MWOOD + (q < 0.1 ? 1 : q < 0.36 ? 2 : q < 0.6 ? 3 : q < 0.92 ? (fr === 0 ? 2 : fr === 1 && q > 0.66 ? 5 : 4) : 3) - (fr === 0 && q < 0.6 && q > 0.1 ? 1 : 0)); } }
      for (const [rx, ln, s] of [[-14, 30, -1], [12, 34, 1], [-4, 16, -1]]) for (let t = 0; t < ln; t++) { const hh = max(1, round(7 * (1 - t / ln))); S.r(140 + rx + s * t, 221 - hh - (t < 6 ? 6 - t : 0), 1, hh + (t < 6 ? 6 - t : 0), MWOOD + (s > 0 ? 3 : 2)); S.p(140 + rx + s * t, 221 - hh - (t < 6 ? 6 - t : 0), MWOOD + (s > 0 ? 5 : 4)); } // roots
      S.e(137, 150, 5, 9, MWOOD); for (let a = 1.2; a < 3.6; a += 0.1) S.p(137 + cos(a) * 6, 150 + sin(a) * 10, MWOOD + 4); for (const [kx, ky] of [[146, 100], [133, 190]]) { S.e(kx, ky, 2, 3, MWOOD + 1); S.p(kx + 2, ky - 3, MWOOD + 5); S.p(kx + 3, ky, MWOOD + 4); }
      S.edge(); for (const [nx, ny] of [[88, 60], [196, 34]]) { w_rope(S, nx, ny, ny + 14); w_noose(S, nx, ny + 16); } w_rope(S, 232, 30, 41); HB.put(S, TX - 140, GY - 217);
      F.eyes.push({ x: TX - 3, y: GY - 67, p: 2.2 });
      [[-88, 52, 'hanged', 30], [-44, 62, 'skel', 18], [50, 46, 'hanged', 40], [96, 36, 'skel', 26]].forEach(([dx, y0, kind, len], k) => { hang(kind, TX + dx, GY - 217 + y0, len, k + 3); pool(TX + dx, 9 + k * 2); if (k & 1) drip(TX + dx, GY - 217 + y0 + len + 44, '#c8141e', 3, 8); perch.push([TX + dx + 14, GY - 217 + y0 - 2]); });
    }
    { // the fallen head of a crowned colossus, sunk to the lip in the heath, eyes shut, weeping
      const X = 774, S = WPB(66, 62), cx = 32;
      S.ball(cx, 44, 26, 30, MSTONE);
      [6, 12, 4, 13, 7].forEach((hh, k) => { const sx = 10 + k * 11; for (let t = 0; t <= hh; t++) { const hw = t * 0.3 + 0.5, y = 18 - hh + t + (abs(k - 2) === 2 ? 3 : abs(k - 2)); S.row(sx - hw, sx + 1, y, MSTONE + 3); S.row(sx + 1, sx + hw + 1.5, y, MSTONE + 4); } });
      S.f(0, 17, 66, 26, (x, y) => { const c = S.g(x, y), yy = y - (abs(x - cx) > 20 ? 2 : abs(x - cx) > 11 ? 1 : 0); if (c < 0 || yy < 17 || yy > 24) return -1; return yy === 17 ? MSTONE + 5 : yy === 24 ? MSTONE + 1 : x % 9 === 5 && yy > 19 && yy < 23 ? MSTONE : MSTONE + (x < 14 ? 2 : x > 38 ? 4 : 3); });
      S.lit(0, 0, 66, 17);
      for (const s of [-1, 1]) { S.e(cx + s * 11, 38, 6, 3, MSTONE + 2);
        for (let d = 4; d < 18; d++) { const y = 33 - round(sin((d - 4) / 13 * PI) * 3) + (d > 13 ? d - 13 : 0); S.r(cx + s * d, y, 1, 2, MSTONE + 1); S.p(cx + s * d, y - 1, MSTONE + (s > 0 ? 5 : 4)); }
        for (let d = 5; d < 17; d++) { const y = 40 + round(sin((d - 5) / 11 * PI) * 2); S.p(cx + s * d, y, MSTONE); S.p(cx + s * d, y + 1, MSTONE + (s > 0 ? 5 : 4)); } }
      S.r(31, 32, 3, 20, MSTONE + 4); S.r(33, 32, 1, 20, MSTONE + 5); S.r(29, 36, 2, 16, MSTONE + 2); S.e(cx, 52, 4, 2.6, MSTONE + 4); S.r(34, 50, 2, 3, MSTONE + 5); S.p(29, 54, MSTONE); S.p(30, 54, MSTONE); S.p(35, 54, MSTONE); S.r(28, 56, 9, 1, MSTONE + 1);
      { let px = 47, py = 8; for (let k = 0; k < 52 && py < 60; k++) { if (S.g(px, py) >= 0) { S.p(px, py, MSTONE); S.p(px - 1, py, MSTONE + 5); } py++; if (hash(k, 61) < 0.5) px += hash(k, 62) < 0.7 ? -1 : 1; } }
      S.r(37, 42, 1, 14, MBLO + 2); S.r(37, 42, 1, 4, MBLO + 3); S.r(38, 45, 1, 7, MBLO + 1); S.p(37, 56, MBLO + 4); S.r(36, 41, 4, 1, MBLO + 2);
      for (let x = 4; x < 30; x++) for (let y = 4; y < 44; y++) if (S.g(x, y) >= 0 && (S.g(x - 1, y) < 0 || S.g(x, y - 1) < 0) && hash(x, y + 64) < 0.7) { S.p(x, y, MMOSS + 4); S.p(x + 1, y + 1, MMOSS + 3); if (hash(x, y) < 0.3) for (let t = 2; t < 3 + hash(y, 67) * 10; t++) if (S.g(x + 1, y + t) >= 0) S.p(x + 1 + round(sin(t * 0.6 + x)), y + t, MMOSS + (t % 3 ? 2 : 4)); }
      S.f(0, 58, 66, 62, () => -2); S.edge(); HB.put(S, X - 38, GY - 58, false, 0.13); perch.push([X + 22, GY - 55]);
      for (const [dx, w2, h2] of [[38, 11, 7], [52, 6, 4], [-52, 9, 6]]) HB.put(obj(w2 + 2, h2 + 2, R => { R.ball(1 + w2 / 2, 1 + h2 / 2, w2 / 2, h2 / 2, MSTONE); R.f(0, h2, w2 + 2, h2 + 2, () => -2); R.edge(); }), X + dx, GY - h2);
    }
    { // a broken aqueduct: one pier whole with half its arch, the next a stump
      const X = 1052, S = WPB(134, 152), inA = (x, y) => { const r = hypot(x - 62, y - 62); return y <= 62 && r >= 39 && r < 49 && Math.atan2(62 - y, 62 - x) < 1.85 + hash(floor(r / 3), 71) * 0.25; };
      S.f(0, 0, 134, 152, (x, y) => { const st = (x < 23 && y > 6) || (y < 16 && y > 2 && x < 70 - (y < 9 ? 6 : 0) + hash(floor(y / 4), 72) * 8) || inA(x, y) || (x < 62 && y < 62 && y > 10 && hypot(x - 62, y - 62) >= 49 && x < 50 + hash(floor(y / 8), 73) * 10) || (x >= 100 && x < 123 && y > 84 + hash(floor(x / 6), 74) * 12);
        if (!st) return -1; if (inA(x, y)) { const a = Math.atan2(62 - y, 62 - x); return MSTONE + (floor(a * 7.5) % 2 ? 3 : 2) - ((a * 7.5) % 1 < 0.12 ? 1 : 0); } const rw = floor(y / 8), bx = (x + (rw & 1) * 6) % 12; return y % 8 === 0 || bx === 0 ? MSTONE + 1 : MSTONE + (hash(rw, floor((x + (rw & 1) * 6) / 12) + 75) < 0.25 ? 2 : 3); });
      S.r(-1, 1, 76, 2, MSTONE + 4); S.r(0, 16, 60, 1, MSTONE + 1); S.lit(); S.edge();
      for (let x = 2; x < 66; x++) if (hash(x, 76) < 0.5 && S.g(x, 1) >= 0) { S.p(x, 1, MMOSS + 4); if (hash(x, 77) < 0.3) for (let t = 0; t < 4 + hash(x, 78) * 22; t++) S.p(x + round(sin(t * 0.5 + x)), 2 + t, MMOSS + (t % 3 ? 2 : 4)); }
      HB.put(S, X, GY - 151); perch.push([X + 40, GY - 150]); for (const [dx, w2, h2, ln] of [[58, 13, 8, 0.1], [76, 10, 7, -0.15], [44, 8, 6, 0]]) HB.put(obj(w2 + 2, h2 + 2, R => { R.r(1, 1, w2, h2, MSTONE + 3); R.r(1, 1, 3, h2, MSTONE + 2); R.lit(); R.edge(); }), X + dx, GY - h2 - 1, false, ln);
    }
    { // a breaking wheel on its pole, the broken man still on it
      const X = 1392, S = WPB(40, 92); S.cyl(18, 18, 4, 74, MWOOD); for (let y = 30; y < 90; y += 13) S.r(18, y, 4, 1, MWOOD + 1); for (let a = 0; a < 6.3; a += 0.04) for (const r of [14, 16]) S.p(20 + cos(a) * r, 14 + sin(a) * r * 0.42, MWOOD + (sin(a) < -0.2 ? 4 : cos(a) > 0.5 ? 3 : 2)); for (let a = 0; a < 3.2; a += 0.52) S.l(20 - cos(a) * 14, 14 - sin(a) * 6, 20 + cos(a) * 14, 14 + sin(a) * 6, MWOOD + 3); S.r(18, 12, 5, 4, MWOOD + 4);
      w_skull(S, 24, 4, 7); for (let k = 0; k < 4; k++) { S.r(12 + k * 3, 9, 1, 4, MBONE + 3); S.p(13 + k * 3, 8, MBONE + 4); } w_bone(S, 8, 13, 3, 24); w_bone(S, 30, 16, 34, 30); w_bone(S, 13, 17, 11, 31, 2); S.r(11, 14, 14, 2, MRAG + 3); S.r(14, 16, 3, 7, MRAG + 2); S.r(21, 16, 2, 5, MRAG + 3); S.r(17, 20, 1, 9, MBLO + 2);
      HB.put(S.edge(), X - 20, GY - 92); perch.push([X + 10, GY - 86]); pool(X, 11);
    }
  }
  if (wPreT(66)) yield 0; if (i === 1) { // the great bell of Askfall, fallen and split, its yoke under it
    const X = 716, S = WPB(60, 58), cx = 30, hwf = y => y < 6 ? 8 + y * 1.3 : y < 34 ? 16 + (y - 6) * 0.16 : 20.5 + (y - 34) ** 1.5 * 0.2;
    for (let y = 0; y < 46; y++) { const hw = hwf(y), x0 = round(cx - hw), x1 = round(cx + hw), band = y === 8 || y === 31 || y === 41; for (let x = x0; x <= x1; x++) { const q = (x - x0) / (x1 - x0); S.p(x, 10 + y, MGOLDM + (band ? 1 : (y === 9 || y === 32 || y === 42) && q > 0.3 ? 4 : q < 0.12 ? 1 : q < 0.44 ? 2 : q < 0.7 ? 3 : q < 0.78 ? (y % 2 ? 5 : 4) : q < 0.93 ? 3 : 2)); } }
    S.r(cx - 25, 54, 51, 2, MGOLDM + 1); S.r(cx - 6, 55, 12, 1, MGOLDM); S.r(cx + 4, 54, 18, 1, MGOLDM + 3); // the lip
    for (const dx of [-7, -1, 5]) { S.r(cx + dx, 4, 3, 6, MIRON + 3); S.r(cx + dx, 4, 3, 1, MIRON + 5); S.p(cx + dx + 1, 6, MIRON); S.p(cx + dx + 1, 7, MIRON); } S.r(cx - 9, 2, 19, 2, MIRON + 3); S.r(cx - 9, 2, 19, 1, MIRON + 5); // the crown loops
    for (let x = cx - 12; x < cx + 13; x += 3) { S.r(x, 26, 1, 4 + (x & 1), MGOLDM + 1); if (x % 2) S.r(x + 1, 27, 1, 2, MGOLDM + 1); } // worn letters round the waist
    { let px = cx + 9, py = 55; for (let k = 0; k < 34; k++) { S.p(px, py, MGOLDM); S.p(px + 1, py, MGOLDM); S.p(px - 1, py, MGOLDM + 5); py--; if (hash(k, 81) < 0.5) px += hash(k, 82) < 0.7 ? -1 : 1; } S.f(cx + 8, 48, cx + 16, 58, (x, y) => S.g(x, y) >= 0 && (x - cx - 8) + (y - 48) * 0.9 > 7 + hash(y, 83) * 2 && x < cx + 15 ? -2 : -1); } // the split, and the shard gone from the lip
    S.edge(); HB.put(S, X - 36, GY - 55, false, 0.2);
    HB.put(obj(40, 12, R => { R.r(1, 4, 36, 5, MWOOD + 3); R.r(1, 4, 36, 1, MWOOD + 5); R.r(1, 8, 36, 1, MWOOD + 1); for (let x = 5; x < 36; x += 8) R.r(x, 5, 1, 3, MWOOD + 2); R.r(8, 3, 3, 7, MIRON + 3); R.r(8, 3, 3, 1, MIRON + 5); R.r(26, 3, 3, 7, MIRON + 3); R.r(26, 3, 3, 1, MIRON + 5); R.f(32, 0, 40, 12, (x, y) => R.g(x, y) >= 0 && x - y * 0.5 > 34 + hash(y, 84) * 2 ? -2 : -1); R.edge(); }), X - 64, GY - 10, false, -0.2); // its yoke
    HB.put(obj(10, 9, R => { R.ball(5, 5, 3.4, 3.4, MIRON); R.r(1, 2, 3, 2, MIRON + 3); R.f(0, 8, 10, 9, () => -2); R.edge(); }), X + 26, GY - 8); // and the clapper
    T.wins.forEach((wx, k) => { if (k % 3 === 0 && topEdge[wx] <= 0) { const c = hang('chand', wx + 46, 0, 26 + (k % 2) * 10, k); spots.push([wx + 46, c.y0 + c.len + 8, 20, 1]); } });
  }
  if (wPreT(67)) yield 0; if (i === 2) for (const px of [465, 885]) { // two hooded bell-wardens of stone carry the vault
    const S = WPB(34, 118), fold = (x, y) => (x + round(sin(y * 0.06 + x * 0.3) * 1.5)) % 5;
    for (let y = 16; y < 106; y++) { const hw = y < 26 ? 8 + (y - 16) * 0.5 : 12 + (y > 80 ? (y - 80) * 0.12 : 0), x0 = round(17 - hw), x1 = round(17 + hw); for (let x = x0; x <= x1; x++) { const q = (x - x0) / (x1 - x0), f = fold(x, y); S.p(x, y, MSTONE + clamp((q < 0.14 ? 1 : q < 0.42 ? 2 : q < 0.64 ? 3 : q < 0.92 ? 4 : 3) + (y > 34 ? (f === 0 ? -1 : f === 1 ? 1 : 0) : 0), 1, 5)); } }
    S.ball(17, 11, 8, 10, MSTONE); S.e(17, 13, 4, 6, MSTONE); S.r(15, 16, 5, 3, MSTONE + 2); S.r(16, 16, 3, 1, MSTONE + 3); S.p(17, 18, MSTONE);
    for (const s of [-1, 1]) for (let t = 0; t < 14; t++) { S.r(17 + s * (12 - t * 0.7) - 1, 28 + t, 3, 2, MSTONE + (s > 0 ? 4 : 2)); S.p(17 + s * (12 - t * 0.7) - 1, 30 + t, MSTONE + 1); } // sleeves meeting at the chest
    S.r(13, 41, 9, 3, MSTONE + 5); S.r(13, 44, 9, 1, MSTONE + 1); S.r(16, 45, 3, 2, MGOLDM + 3); S.ball(17, 50, 4, 4, MGOLDM, 1, 4); S.r(12, 53, 11, 2, MGOLDM + 3); S.r(12, 53, 11, 1, MGOLDM + 4); S.r(17, 55, 1, 2, MIRON + 3);
    S.r(2, 106, 30, 12, MSTONE + 3); S.r(2, 106, 30, 1, MSTONE + 5); S.r(2, 112, 30, 1, MSTONE + 1); S.r(2, 107, 3, 11, MSTONE + 2); S.r(4, 0, 26, 5, MSTONE + 3); S.r(4, 0, 26, 1, MSTONE + 5); S.r(4, 4, 26, 1, MSTONE + 1);
    HB.put(S.edge(), px - 17, 79); F.eyes.push({ x: px, y: 93, p: px * 0.1 });
  }

  /* ----- the slots between windows and pillars ----- */
  if (wPreT(68)) yield 0; for (const s of slots) { const x = s.x, k = s.kind; if (i === 0 && abs(x - 200) < 30) continue; /* the milestone stands here (wMoorInit) */
    if (k === 'sconce') { const y = 150; HB.put(obj(15, 20, S => { S.r(6, 5, 3, 11, MIRON + 2); S.r(7, 4, 1, 13, MIRON + 3); S.r(4, 10, 7, 2, MIRON + 3); S.r(2, 6, 11, 1, MIRON + 4); S.p(12, 6, MIRON + 5); S.r(3, 7, 9, 1, MIRON + 3); S.r(4, 8, 7, 1, MIRON + 2); S.r(2, 3, 1, 3, MIRON + 3); S.r(12, 3, 1, 3, MIRON + 4); S.r(7, 17, 1, 2, MIRON + 3); S.r(5, 6, 5, 1, MFIRE + 2); S.edge(); }), x - 7, y - 6); F.sc.push({ x, y }); }
    else if (k === 'niche') { const yb = 168, v = s.n % 3;
      for (let yy = 0; yy < 38; yy++) { const hw = yy < 11 ? round(sqrt(1 - ((11 - yy) / 11) ** 2) * 11) : 11, y = yb - 38 + yy; if (hw < 1) { HB.r(x - 2, y, 4, 1, MSTONE + 4); continue; } HB.r(x - hw, y, hw * 2, 1, MWALL); HB.p(x - hw, y, MWALL + 2); if (yy > 10) HB.p(x - hw + 1, y, MWALL + 1); HB.p(x - hw - 1, y, MSTONE + 2); HB.p(x - hw - 2, y, MSTONE + 3); HB.p(x + hw, y, MSTONE + 4); HB.p(x + hw + 1, y, MSTONE + 3); if (yy < 11) { HB.p(x - hw - 1, y - 1, MSTONE + 3); HB.p(x + hw, y - 1, MSTONE + 4); } }
      HB.r(x - 2, yb - 41, 4, 4, MSTONE + 4); HB.r(x - 2, yb - 41, 4, 1, MSTONE + 5); HB.r(x - 2, yb - 38, 4, 1, MSTONE + 1); HB.r(x - 15, yb, 30, 3, MSTONE + 3); HB.r(x - 15, yb, 30, 1, MSTONE + 5); HB.r(x - 15, yb + 2, 30, 1, MSTONE + 1); HB.r(x - 13, yb + 3, 26, 1, MWALL); HB.p(x - 16, yb + 1, MSTONE); HB.p(x + 15, yb + 1, MSTONE);
      if (v === 0) { w_skull(HB, x - 10, yb - 8, 7, 0, 1); w_skull(HB, x + 4, yb - 8, 7, 1, 1); w_skull(HB, x - 3, yb - 8, 7); w_skull(HB, x - 7, yb - 15, 7, 1); w_skull(HB, x, yb - 15, 7, 0, 1); w_skull(HB, x - 4, yb - 22, 7); cand(x + 12, yb, 5); cand(x - 13, yb, 3); }
      else if (v === 1) { HB.put(obj(18, 36, S => { for (let a = 0; a < 6.3; a += 0.1) S.p(9 + cos(a) * 5.4, 6 + sin(a) * 5.4, MGOLDM + (cos(a) - sin(a) > 0.3 ? 4 : 2)); for (let y = 10; y < 32; y++) { const hw = y < 13 ? 3 + (y - 10) : 5 + (y - 13) * 0.08, x0 = round(9 - hw), x1 = round(9 + hw); for (let px = x0; px <= x1; px++) { const q = (px - x0) / (x1 - x0); S.p(px, y, MSTONE + (q < 0.2 ? 2 : q < 0.65 ? 3 : 4) - (y > 17 && (px === 7 || px === 11) ? 1 : 0)); } }
          S.l(4, 13, 8, 17, MSTONE + 2); S.l(14, 13, 10, 17, MSTONE + 5); S.r(8, 15, 3, 3, MSTONE + 5); S.r(8, 18, 3, 1, MSTONE + 1); S.s(WSAINT, 6, 3, MSTONE); S.r(3, 32, 13, 3, MSTONE + 3); S.r(3, 32, 13, 1, MSTONE + 5); S.r(3, 34, 13, 1, MSTONE + 1); S.edge(); }), x - 9, yb - 35); cand(x - 13, yb, 4); cand(x + 12, yb, 6); }
      else { F.eyes.push({ x, y: yb - 16, p: x * 0.37 }); HB.put(obj(24, 9, S => { w_bone(S, 2, 6, 12, 5); w_bone(S, 10, 7, 21, 6, 2); w_skull(S, 14, 0, 6, 1); S.f(0, 8, 24, 9, () => -2); S.edge(); }), x - 12, yb - 8); HB.l(x - 10, yb - 32, x - 2, yb - 24, MIRON + 3); HB.l(x - 10, yb - 25, x - 5, yb - 33, MIRON + 3); HB.l(x - 9, yb - 28, x - 4, yb - 27, MIRON + 4); }
      if (v < 2) glow(x, yb - 6, 22, 0.35); }
    else if (k === 'cage' || k === 'chain') { const y0 = max(0, topEdge[x] + 2), len = k === 'cage' ? 46 + floor(hash(x, 3) * 30) - (i === 2 ? 14 : 0) : 56 + floor(hash(x, 4) * 40), meat = hash(x, 12) < 0.6; if (y0 > 0) { HB.r(x - 8, y0 + 1, 12, 3, MIRON + 2); HB.r(x - 8, y0 + 1, 12, 1, MIRON + 4); HB.r(x - 9, y0, 2, 9, MIRON + 1); HB.p(x + 3, y0 + 1, MIRON + 5); }
      hang(k, x, y0 + (y0 > 0 ? 3 : 0), len, s.n, { meat }); if (k === 'cage' || meat) { drip(x, y0 + len + (k === 'cage' ? 28 : 22), '#c8141e', 1.5, 5); pool(x, 9); }
      if (k === 'chain') hang('chain', x + 13, y0 + (y0 > 0 ? 3 : 0), len - 22, s.n + 1, {}); }
    else if (k === 'impale') { const ln = s.n % 2 ? 0.05 : -0.05; HB.put(obj(26, 66, S => { S.r(12, 0, 2, 66, MWOOD + 2); S.r(13, 2, 1, 64, MWOOD + 4); S.p(12, 0, -1); S.p(12, 1, -1); S.r(12, 2, 2, 20, MBLO + 2); S.r(13, 3, 1, 12, MBLO + 3); for (let y = 30; y < 62; y += 9) S.p(12, y, MWOOD + 1);
        w_skeleton(S, 13, 8, { tilt: s.n & 1 ? 1 : -1, seed: s.n + 2, noR: s.n % 3 === 1, cutL: s.n % 4 === 2 }); S.r(13, 3, 1, 5, MWOOD + 4); S.r(13, 17, 1, 14, MWOOD + 3); S.r(12, 30, 2, 3, MBLO + 3); S.r(12, 54, 2, 12, MBLO + 1); S.edge(); }), x - 13 - (ln > 0 ? 3 : 0), GY - 66, false, ln);
      pool(x, 15); if (s.n % 3 === 0) drip(x + 3, GY - 22, '#c8141e', 2, 6); perch.push([x + (ln > 0 ? 3 : -3), GY - 67]); }
    else if (k === 'sarc') { const open = s.n % 2 === 0; HB.put(obj(52, 30, S => { S.r(3, 25, 46, 4, MSTONE + 2); S.r(3, 25, 46, 1, MSTONE + 4); S.r(5, 13, 42, 12, MSTONE + 3); S.r(5, 13, 3, 12, MSTONE + 2); S.r(44, 13, 3, 12, MSTONE + 4);
        for (let q = 9; q < 42; q += 7) { S.r(q, 16, 4, 8, MSTONE); S.p(q + 1, 15, MSTONE); S.p(q + 2, 15, MSTONE); S.r(q + 4, 16, 1, 8, MSTONE + 4); S.p(q + 1, 20, MSTONE + 2); S.p(q + 2, 19, MSTONE + 2); }
        const lx = open ? 5 : 0; S.r(3 + lx, 9, 46, 4, MSTONE + 3); S.r(3 + lx, 9, 46, 1, MSTONE + 5); S.r(3 + lx, 12, 46, 1, MSTONE + 1); if (open) S.r(5, 12, 5, 2, MSTONE);
        for (let px = 8; px < 44; px++) { const hh = px < 12 ? 2 + (px - 8) * 0.5 : px > 36 ? 4 : px > 20 && px < 27 ? 5 : 4; S.r(px + lx, 9 - round(hh), 1, round(hh), MSTONE + 3); S.p(px + lx, 9 - round(hh), MSTONE + 5); S.p(px + lx, 8, MSTONE + 2); } // the effigy: feet, folded hands, head on a pillow
        S.ball(41 + lx, 4, 3, 3, MSTONE); S.r(37 + lx, 7, 9, 2, MSTONE + 2); S.r(37 + lx, 7, 9, 1, MSTONE + 4); S.p(40 + lx, 4, MSTONE); S.p(42 + lx, 4, MSTONE); S.r(8 + lx, 5, 2, 3, MSTONE + 4); S.edge(); }), x - 26, GY - 29);
      if (!open) { cand(x - 24, GY - 4, 4); cand(x + 22, GY - 4, 3); glow(x, GY - 16, 22, 0.3); } else F.eyes.push({ x: x - 19, y: GY - 16, p: x * 0.2 }); }
    else if (k === 'post') { HB.put(obj(24, 72, S => { S.cyl(4, 8, 3, 62, MWOOD); for (let y = 18; y < 66; y += 11) S.r(4, y, 3, 1, MWOOD + 1); S.r(2, 66, 7, 4, MSTONE + 3); S.r(2, 66, 7, 1, MSTONE + 5); S.r(1, 69, 9, 2, MSTONE + 2); for (let a = 0; a < 3.2; a += 0.15) S.p(10 - cos(a) * 5, 8 - sin(a) * 5, MIRON + (a > 1.3 ? 4 : 2)); S.r(4, 5, 3, 4, MIRON + 3); S.edge(); }), x - 5, GY - 70);
        /* the lantern itself is not baked: it hangs from the hook as its own sprite (drawBackFx) */
        const LS = obj(13, 20, S => { S.r(6, 0, 1, 3, MIRON + 4); S.r(4, 3, 5, 1, MIRON + 4); S.r(3, 4, 7, 1, MIRON + 3); S.p(9, 4, MIRON + 5); S.r(3, 5, 7, 9, MFIRE + 2); S.r(4, 6, 5, 7, MFIRE + 3); S.r(3, 5, 1, 9, MIRON + 2); S.r(9, 5, 1, 9, MIRON + 4); S.r(6, 5, 1, 9, MIRON + 2); S.r(2, 14, 9, 2, MIRON + 3); S.r(2, 14, 9, 1, MIRON + 5); S.r(6, 16, 1, 2, MIRON + 3); S.edge(); });
        F.sc.push({ x: x + 10, y: GY - 50, lan: 1, spr: LS.cv(1), px: 6, py: GY - 62 }); }
    else if (k === 'gibbet') { const d = s.n % 2 ? 1 : -1; HB.put(obj(40, 112, S => { S.cyl(18, 4, 4, 106, MWOOD); for (let y = 16; y < 104; y += 17) S.r(18, y, 4, 1, MWOOD + 1); S.r(8, 6, 32, 4, MWOOD + 3); S.r(8, 6, 32, 1, MWOOD + 5); S.r(8, 9, 32, 1, MWOOD + 1); for (let t = 0; t < 14; t++) S.r(22 + t, 24 - t, 2, 2, MWOOD + (t & 1 ? 3 : 4)); S.r(17, 4, 6, 3, MIRON + 3); S.r(17, 4, 6, 1, MIRON + 5); S.r(35, 5, 2, 6, MIRON + 3); S.r(15, 106, 10, 5, MSTONE + 3); S.r(15, 106, 10, 1, MSTONE + 5); S.edge(); }), d > 0 ? x - 20 : x - 20, GY - 111, d < 0);
      const hx = x + d * 16; hang(s.n % 3 === 0 ? 'cage' : s.n % 3 === 1 ? 'hanged' : 'skel', hx, GY - 101, 12 + floor(hash(x, 3) * 10), s.n + 5); drip(hx, GY - 46, '#c8141e', 2, 6); pool(hx, 13); perch.push([x - d * 8, GY - 107]); }
    else if (k === 'cairn') { HB.put(obj(26, 18, S => { for (const [bx, by, rx, ry] of [[6, 14, 5, 3], [15, 14, 6, 3.4], [22, 15, 3.4, 2.6], [10, 9, 5, 3], [18, 9, 4, 2.6], [14, 5, 4, 2.4]]) { S.ball(bx, by, rx, ry, MSTONE); S.p(bx - rx, by + 1, MSTONE); } S.f(0, 17, 26, 18, () => -2); S.edge(); }), x - 13, GY - 17); w_skull(HB, x - 2, GY - 23, 7); cand(x - 11, GY, 4); cand(x + 9, GY, 3); glow(x, GY - 8, 22, 0.4); }
    else if (k === 'web') { web(x - 14, 136, 1, 22); web(x + 14, 136, -1, 18); HB.r(x - 3, 149, 2, 2, MIRON); HB.p(x - 4, 148, MIRON + 1); HB.p(x - 1, 148, MIRON + 1); } }

  /* ----- ground dressing: growth, flowers, bones, graves, candles ----- */
  if (wPreT(69)) yield 0; for (let k = 0; k < L / (i === 0 ? 5 : 16); k++) { const x = floor(hash(k, 60 + i) * L), h = 2 + floor(hash(k, 61) * (i === 0 ? 8 : 4)), l = C.lv(x, GY - 2); for (let q = 0; q < 3; q++) HB.l(x + q, GY - 1, x + q + (q - 1) * 2, GY - h + abs(q - 1), MMOSS + (q === 2 ? 3 + min(1, l) : q ? 2 : 1 + min(1, l))); }
  if (wPreT(70)) yield 0; for (let k = 0; k < L / 24; k++) { const x = floor(hash(k, 70 + i) * L), y = GY - 3 - floor(hash(k, 71) * 4); HB.r(x, y + 1, 1, GY - y - 1, MMOSS + 2); HB.r(x - 1, y, 3, 1, MBLO + 4); HB.r(x, y - 1, 1, 3, MBLO + 4); HB.p(x, y, MGOLDM + 5); HB.p(x + 1, y - 1, MBLO + 5); }
  if (wPreT(71)) yield 0; for (let k = 0; k < L / 100; k++) { const x = 60 + floor(hash(k, 80 + i) * (L - 120)); if (!lightAt(x) && !res(x)) bonePile(x, floor(hash(x, 1) * 16)); }
  /* (round 31: the loose skulls under the indoor floors are gone; the section painter wSec packs its own bone) */
  if (wPreT(72)) yield 0; if (i === 0) { const st = (x, y) => { const c = HB.g(x, y); return c >= MSTONE && c < MSTONE + WNT; }; /* what lies under the heath: roots let down from the turf (they stop at a stone), and a few bones and skulls half out of the soil, inked like every other thing */
    for (let k = 0; k < L / 64; k++) { const x = 16 + floor(hash(k, 83) * (L - 32)), len = 9 + floor(hash(k, 84) * 20); let px = x; for (let t = 0; t < len; t++) { const y = GY + 3 + t, wd = t < len * 0.55 ? 2 : 1; if (t % 3 === 2) px += hash(k, t + 85) < 0.5 ? -1 : 1; if (t > 2 && (st(px, y) || st(px + wd - 1, y))) break; HB.r(px, y, wd, 1, MWOOD + (t < len * 0.7 ? 5 : 4)); if (wd === 2) HB.p(px + 1, y, MWOOD + 3); else if (!st(px + 1, y)) HB.p(px + 1, y, MWOOD + 1); if (t === floor(len * 0.45) && len > 14) for (let q = 1; q < 7; q++) { const bx = px + (k & 1 ? q + wd - 1 : -q), by = y + (q >> 1) + 1; if (st(bx, by)) break; HB.p(bx, by, MWOOD + 4); } } }
    for (let k = 0; k < L / 150; k++) { const x = 30 + floor(hash(k, 86) * (L - 70)), y = GY + 13 + floor(hash(k, 87) * 22), sk = hash(k, 88) < 0.4; let hit = 0; for (let q = 0; q < 16; q += 3) for (let r = 0; r < 9; r += 2) if (st(x + q, y + r)) hit = 1; if (hit) continue;
      if (sk) HB.put(obj(9, 10, S => { w_skull(S, 1, 1, 7, k & 1); S.f(0, 6, 9, 10, (px, py) => py > 7 || (py === 7 ? hash(px, k + 89) < 0.6 : hash(px, k + 90) < 0.25) ? -2 : -1); }), x, y);
      else HB.put(obj(18, 8, S => { w_bone(S, 2, 4 + (k & 1), 15, 3 - (k & 1), 3); const cut = 10 + (k % 4); S.f(cut, 0, 18, 8, (px, py) => px > cut + (py & 1) ? -2 : -1); S.edge(); }), x, y); } }
  if (wPreT(73)) yield 0; for (let k = 0; k < L / 130; k++) { const x = 70 + floor(hash(k, 85 + i) * (L - 180)), w = 9 + floor(hash(k, 86) * 14), m = i === 1 ? MBLO : i === 0 ? MSTONE : MGLS; HB.r(x, GY, w, 1, m + 3); HB.r(x + 2, GY + 1, w - 4, 1, m + 2); HB.r(x + 1, GY, 2, 1, m + 5); HB.p(x + w - 3, GY, m + 4); }
  if (wPreT(74)) yield 0; for (let k = 0; k < L / (i === 0 ? 95 : 150); k++) { const x = 80 + floor(hash(k, 90 + i) * (L - 200)), w = 9 + floor(hash(k, 91) * 6), h = 14 + floor(hash(k, 92) * (i === 0 ? 20 : 11)), kind = floor(hash(k, 94 + i) * 5), ln = (hash(k, 93) - 0.5) * 0.3; if (lightAt(x) || res(x)) continue;
    const S = w_grave(kind, kind === 1 || kind === 2 ? w + 4 : w, kind === 4 ? h * 0.8 | 0 : h, k * 13 + i); HB.put(S, x - (S.w >> 1), GY - S.h + 2, false, ln); perch.push([x + round(ln * h) + 1, GY - S.h + 3]); if (hash(k, 95) < 0.4) { HB.r(x - 8, GY - 1, 5, 1, MEARTH + 3); HB.r(x - 7, GY - 2, 3, 1, MEARTH + 4); } }
  if (wPreT(75)) yield 0; for (let x = 150; x < L - 130; x += 120 + floor(hash(x, 14) * 90)) { if (lightAt(x) || res(x) || slots.some(s => abs(s.x - x) < 26 && (s.kind === 'impale' || s.kind === 'sarc' || s.kind === 'cairn'))) continue; const n = 3 + floor(hash(x, 15) * 3); HB.r(x - 6, GY - 1, 6 + n * 4, 1, MWAX + 2); HB.r(x - 4, GY - 1, 3, 1, MWAX + 3); for (let q = 0; q < n; q++) cand(x - 4 + q * 4 + (q % 2), GY, 2 + floor(hash(x, q) * 6)); glow(x + n, GY - 6, 24, 0.4); }
  /* braziers under the fires, and the gate out */
  if (wPreT(76)) yield 0; wGateFires(HB, F);
  if (wPreT(77)) yield 0; if (i === 2) for (const wx of T.wins) for (const sg of [-1, 1]) for (let r = 0; r < 3; r++) { const x = wx + sg * 62, y = 61 + r * 20, h = hash(wx + sg, r); if (x < 30 || x > L - 30) continue; // what lies in the burial slots
    if (h < 0.36) HB.put(obj(40, 12, S => { w_skull(S, 1, 2, 6, 1); S.r(8, 8, 26, 1, MBONE + 2); for (let q = 0; q < 5; q++) { S.r(10 + q * 2, 5, 1, 3, MBONE + 3); S.p(10 + q * 2, 4, MBONE + 4); } w_bone(S, 22, 7, 36, 8, 2); w_bone(S, 21, 9, 34, 9, 2); S.r(19, 6, 3, 2, MBONE + 3); S.f(0, 10, 40, 12, () => -2); S.edge(MWALL); }), x - 19, y + 3);
    else if (h < 0.58) { w_skull(HB, x - 12, y + 5, 7, 0, 1); w_skull(HB, x - 5, y + 5, 7, 1); w_skull(HB, x - 9, y - 1, 6, 0, 1); w_skull(HB, x + 3, y + 5, 7, 0, 1); cand(x + 13, y + 13, 4); glow(x + 13, y + 6, 14, 0.25); }
    else if (h < 0.74) HB.put(obj(34, 11, S => { S.r(1, 3, 32, 7, MWOOD + 2); S.r(1, 3, 32, 1, MWOOD + 4); S.r(1, 9, 32, 1, MWOOD + 1); for (const q of [6, 16, 26]) { S.r(q, 3, 2, 7, MIRON + 2); S.p(q, 4, MIRON + 5); } S.r(29, 5, 3, 3, MGOLDM + 3); S.edge(MWALL); }), x - 17, y + 3);
    else if (h < 0.86) F.eyes.push({ x: x + round((h - 0.8) * 100), y: y + 7, p: h * 40 }); }
}

function wGateFires(HB, F) { const obj = (w, h, fn) => { const S = WPB(w, h); fn(S); return S; };
  for (const [bx] of T.lights) HB.put(obj(21, 22, S => { S.r(2, 3, 17, 1, MIRON + 4); S.p(18, 3, MIRON + 5); S.r(3, 4, 15, 1, MIRON + 3); S.r(4, 5, 13, 2, MIRON + 2); for (let q = 5; q < 16; q += 3) S.r(q, 5, 1, 2, MFIRE + 2); S.r(6, 7, 9, 1, MIRON + 2); S.r(8, 8, 5, 1, MIRON + 1); S.r(4, 2, 13, 1, MFIRE + 1); S.p(7, 2, MFIRE + 3); S.p(12, 2, MFIRE + 3);
    S.r(9, 9, 3, 4, MIRON + 2); S.r(10, 9, 1, 4, MIRON + 4); S.r(8, 11, 5, 1, MIRON + 3); S.l(10, 13, 4, 20, MIRON + 2); S.l(10, 13, 16, 20, MIRON + 4); S.r(10, 13, 1, 8, MIRON + 3); S.r(6, 17, 9, 1, MIRON + 2); S.r(3, 20, 3, 1, MIRON + 3); S.r(15, 20, 3, 1, MIRON + 4); S.edge(); }), bx - 10, 193);
  { const gx = L - 46; for (let y = 0; y < 78; y++) { const hw = y < 22 ? round(sqrt(max(0, 400 - (20 - min(20, y)) ** 2)) * 0.9) : 18, yy = GY - 78 + y, jt = y > 20 && y % 9 === 0; if (y < 2) { HB.r(gx - hw - 5, yy, hw * 2 + 10, 1, MSTONE); continue; }
      HB.r(gx - hw - 5, yy, 5, 1, MSTONE + (jt ? 1 : 2)); HB.r(gx + hw, yy, 5, 1, MSTONE + (jt ? 1 : 4)); HB.p(gx - hw - 6, yy, MSTONE); HB.p(gx + hw + 5, yy, MSTONE); HB.p(gx + hw + 4, yy, MSTONE + 5); HB.p(gx - hw - 5, yy, MSTONE + 3); HB.r(gx - hw, yy, hw * 2, 1, MWALL); HB.p(gx - hw, yy, MWALL + 2); HB.p(gx - hw + 1, yy, MWALL + 1);
      if (y < 22) for (let px = gx - hw - 5; px < gx + hw + 5; px++) if (HB.g(px, yy - 1) !== MWALL && abs(px - gx) < hw + 5 && hypot(px - gx, (y - 20) / 0.9) > 19.5) HB.p(px, yy, MSTONE + (px > gx ? 4 : (px + y) % 9 === 0 ? 1 : 3)); }
    HB.r(gx - 6, GY - 90, 13, 13, MSTONE + 3); HB.r(gx - 6, GY - 90, 13, 1, MSTONE + 5); HB.r(gx - 7, GY - 90, 1, 13, MSTONE); HB.r(gx + 7, GY - 90, 1, 13, MSTONE); HB.r(gx - 6, GY - 78, 13, 1, MSTONE + 1); w_skull(HB, gx - 4, GY - 88, 9);
    HB.r(gx - 27, GY - 3, 54, 3, MSTONE + 3); HB.r(gx - 27, GY - 3, 54, 1, MSTONE + 5); HB.r(gx - 28, GY - 3, 1, 3, MSTONE); HB.r(gx + 27, GY - 3, 1, 3, MSTONE); F.eyes.push({ x: gx - 6, y: GY - 34, p: 1.7 }, { x: gx + 8, y: GY - 22, p: 4.1 }); }
}

/* ---------- breakable props and platform slabs, baked as sprites ---------- */
function bProps(i) { return wRunG(bPropsG(i)); }
function* bPropsG(i) {
  if (wPreT(123)) yield 0; const fin = S => { S.edge(); S.f(0, S.h - 1, S.w, S.h, () => -2); return S.cv(); }, rub = (S, x0, x1, yb, m, sd) => { for (let x = x0; x < x1; x++) { const hh = 2 + floor(hash(x, sd) * 7); S.r(x, yb - hh, 1, hh, m + (x > (x0 + x1) / 2 + 2 ? 4 : hash(x, sd + 1) < 0.4 ? 2 : 3)); } };
  if (wPreT(124)) yield 0; const P = {};
  if (wPreT(125)) yield 0; { const S = WPB(16, 19); S.ball(8, 10, 5, 5.5, MSTONE); S.r(6, 3, 5, 2, MSTONE + 3); S.r(9, 3, 2, 2, MSTONE + 4); S.r(5, 2, 7, 1, MSTONE + 4); S.p(11, 2, MSTONE + 5); S.r(6, 16, 5, 1, MSTONE + 2); S.r(5, 17, 7, 1, MSTONE + 3); S.p(11, 17, MSTONE + 4); S.r(3, 9, 11, 1, MGOLDM + 3); S.r(9, 9, 3, 1, MGOLDM + 5); S.r(4, 10, 9, 1, MSTONE + 1); S.r(2, 6, 1, 4, MSTONE + 2); S.p(3, 5, MSTONE + 2); S.r(14, 6, 1, 4, MSTONE + 4); S.p(13, 5, MSTONE + 4); for (let k = 5; k < 12; k += 2) S.p(k, 12, MSTONE + 1);
    const D = WPB(16, 8); D.r(2, 5, 11, 1, MSTONE + 2); D.r(3, 3, 3, 3, MSTONE + 3); D.p(4, 2, MSTONE + 4); D.r(8, 2, 4, 4, MSTONE + 3); D.p(11, 1, MSTONE + 5); D.r(9, 3, 2, 1, MSTONE + 1); D.p(13, 5, MGOLDM + 5); D.p(6, 5, MGOLDM + 4); P.urn = { a: fin(S), d: fin(D) }; }
  if (wPreT(126)) yield 0; { const S = WPB(20, 40), D = WPB(20, 14); for (let y = 0; y < 37; y++) { const w = round(y < 9 ? 8 + y * 0.7 : 14 - (y - 9) * 0.15), x0 = 9 - (w >> 1), band = y === 6 || y === 22 || y === 32; for (let x = 0; x < w; x++) { const q = x / (w - 1); S.p(x0 + x, 1 + y, band ? MIRON + (q > 0.6 ? 4 : 2) : MWOOD + (x0 + x === 7 || x0 + x === 11 ? 1 : q < 0.2 ? 2 : q < 0.7 ? 3 : 4)); } if (band) { S.p(x0 + 1, 1 + y, MIRON + 5); S.p(x0 + w - 2, 1 + y, MIRON + 5); } }
    S.r(4, 1, 9, 1, MWOOD + 5); S.r(8, 10, 2, 13, MGOLDM + 3); S.r(9, 10, 1, 13, MGOLDM + 5); S.r(5, 14, 8, 2, MGOLDM + 3); S.r(5, 14, 8, 1, MGOLDM + 5); S.r(7, 28, 4, 4, MWOOD); S.r(8, 29, 2, 2, MGOLDM + 4); S.r(15, 12, 1, 18, MWOOD); S.r(16, 19, 2, 1, MBONE + 4); S.r(17, 20, 1, 3, MBONE + 3); S.p(18, 22, MBONE + 4); S.p(16, 21, MBONE + 2);
    rub(D, 2, 17, 12, MWOOD, 5); D.r(1, 11, 17, 1, MWOOD + 2); w_bone(D, 5, 10, 13, 9); w_skull(D, 11, 5, 6); D.p(3, 11, MGOLDM + 5); P.coffin = { a: fin(S), d: fin(D) }; }
  if (wPreT(127)) yield 0; { const S = WPB(30, 56), D = WPB(30, 22), base = B => { const o = B.h - 11; B.r(4, o, 22, 9, MSTONE + 3); B.r(4, o, 22, 1, MSTONE + 5); B.r(4, o + 1, 2, 8, MSTONE + 2); B.r(22, o + 1, 4, 8, MSTONE + 4); B.r(3, o + 7, 24, 2, MSTONE + 2); B.r(3, o + 7, 24, 1, MSTONE + 4); B.r(10, o + 2, 10, 4, MSTONE); B.r(11, o + 3, 8, 1, MGOLDM + 3); B.p(18, o + 3, MGOLDM + 5); };
    for (const s of [-1, 1]) for (let y = 0; y < 24; y++) { const ww = max(1, round(8 - abs(y - 7) * 0.45)), x0 = s < 0 ? 11 - ww : 19; for (let x = 0; x < ww; x++) S.p(x0 + x, 6 + y, MSTONE + (y % 4 === 3 ? 1 : s > 0 ? (x === ww - 1 ? 5 : 4) : (x === 0 ? 3 : 2))); } // wings, feather by feather
    for (let y = 0; y < 32; y++) { const w = round(y < 5 ? 7 + y * 0.6 : 10 + y * 0.12), x0 = 15 - (w >> 1); for (let x = 0; x < w; x++) { const q = x / (w - 1); S.p(x0 + x, 13 + y, MSTONE + (q < 0.2 ? 2 : q < 0.66 ? 3 : 4) - (y > 8 && (x === 2 || x === w - 3) ? 1 : 0)); } }
    S.s(WSAINT, 12, 6, MSTONE); S.l(9, 17, 13, 22, MSTONE + 2); S.l(21, 17, 17, 22, MSTONE + 5); S.r(13, 21, 5, 3, MSTONE + 5); S.r(13, 24, 5, 1, MSTONE + 1); S.r(11, 25, 9, 1, MSTONE + 5); S.r(15, 24, 1, 21, MSTONE + 5); S.r(16, 26, 1, 19, MSTONE + 2); base(S); base(D); rub(D, 9, 21, 11, MSTONE, 7); D.r(5, 9, 4, 2, MSTONE + 3); D.p(8, 8, MSTONE + 5);
    P.statue = { a: fin(S), d: fin(D) }; }
  if (wPreT(128)) yield 0; { const S = WPB(26, 104), D = WPB(26, 30), base = B => { const o = B.h - 10; B.r(3, o + 2, 20, 6, MSTONE + 3); B.r(3, o + 2, 20, 1, MSTONE + 5); B.r(3, o + 3, 2, 5, MSTONE + 2); B.r(19, o + 3, 4, 5, MSTONE + 4); B.r(5, o, 16, 2, MSTONE + 3); B.r(5, o, 16, 1, MSTONE + 4); B.r(2, o + 7, 22, 1, MSTONE + 2); };
    S.cyl(7, 10, 12, 86, MSTONE); for (const x of [9, 12, 15]) S.r(x, 12, 1, 82, MSTONE + (x < 12 ? 1 : x < 15 ? 2 : 3)); for (const y of [40, 68]) { S.r(6, y, 14, 3, MSTONE + 3); S.r(6, y, 14, 1, MSTONE + 5); S.r(6, y + 2, 14, 1, MSTONE + 1); S.r(15, y + 1, 4, 1, MSTONE + 4); }
    S.r(5, 8, 16, 2, MSTONE + 3); S.r(3, 3, 20, 5, MSTONE + 3); S.r(3, 3, 20, 1, MSTONE + 5); S.r(17, 4, 6, 4, MSTONE + 4); S.r(3, 4, 3, 4, MSTONE + 2); S.r(2, 1, 22, 2, MSTONE + 4); S.r(2, 1, 22, 1, MSTONE + 5); S.r(10, 5, 6, 2, MSTONE); S.r(11, 5, 4, 1, MGOLDM + 3); S.e(4, 6, 1.5, 1.5, MSTONE + 1); S.e(21, 6, 1.5, 1.5, MSTONE + 2);
    base(S); base(D); for (let x = 7; x < 19; x++) { const hh = 5 + floor(hash(x, 9) * 14), q = (x - 7) / 11; D.r(x, 20 - hh, 1, hh, MSTONE + (q < 0.16 ? 1 : q < 0.42 ? 2 : q < 0.64 ? 3 : 4)); D.p(x, 20 - hh, MSTONE + 5); } P.pillar = { a: fin(S), d: fin(D) }; }
  /* the loose things of each act: whole, struck, and what is left of them */
  if (wPreT(129)) yield 0; { const mkc = dm => { const S = WPB(22, 20); S.r(1, 2, 20, 17, MWOOD + 3); for (const x of [6, 11, 16]) S.r(x, 5, 1, 11, MWOOD + 1); S.r(1, 2, 20, 3, MWOOD + 4); S.r(1, 2, 20, 1, MWOOD + 5); S.r(1, 4, 20, 1, MWOOD + 2); S.r(1, 16, 20, 3, MWOOD + 3); S.r(1, 16, 20, 1, MWOOD + 4); S.r(1, 18, 20, 1, MWOOD + 1); S.r(1, 5, 1, 11, MWOOD + 4); S.r(20, 5, 1, 11, MWOOD + 2);
      S.l(3, 6, 18, 14, MWOOD + 4, 2); S.l(3, 7, 18, 15, MWOOD + 2); for (const [x, y] of [[1, 2], [18, 2], [1, 16], [18, 16]]) { S.r(x, y, 3, 3, MIRON + (y < 9 ? 3 : 2)); S.p(x + 1, y + 1, MIRON + 5); }
      if (dm) { S.r(12, 3, 9, 7, MWOOD); S.r(13, 4, 7, 5, MDRK + 1); S.p(12, 2, MWOOD + 5); S.l(11, 10, 14, 5, MWOOD + 4); S.l(15, 10, 17, 6, MWOOD + 3); S.p(19, 9, MWOOD + 4); S.l(5, 8, 8, 17, MWOOD); S.p(6, 9, MWOOD + 5); S.f(18, 1, 22, 3, () => -2); } return S; };
    const D = WPB(26, 9); D.r(2, 6, 15, 2, MWOOD + 3); D.r(2, 6, 15, 1, MWOOD + 5); D.l(9, 6, 21, 2, MWOOD + 4, 2); D.l(10, 7, 22, 3, MWOOD + 2); D.r(16, 6, 8, 2, MWOOD + 2); D.r(16, 6, 8, 1, MWOOD + 4); D.r(4, 4, 3, 3, MIRON + 3); D.p(5, 5, MIRON + 5); D.l(6, 5, 3, 1, MWOOD + 4); D.p(13, 4, MWOOD + 5); D.p(23, 5, MWOOD + 3);
    P.crate = { a: fin(mkc(0)), m: fin(mkc(1)), d: fin(D), mat: MWOOD }; }
  if (wPreT(130)) yield 0; { const mkb = dm => { const S = WPB(18, 24); for (let y = 0; y < 21; y++) { const bw = round(12 + 3 * sin((y + 0.5) / 21 * PI)), x0 = 9 - (bw >> 1), hoop = y === 3 || y === 4 || y === 16 || y === 17; for (let x = 0; x < bw; x++) { const q = x / (bw - 1), X = x0 + x; S.p(X, 2 + y, hoop ? MIRON + (q < 0.2 ? 4 : q < 0.6 ? 3 : 2) : MWOOD + ((X % 3 === 0) ? 1 : q < 0.18 ? 4 : q < 0.6 ? 3 : 2)); } }
      S.r(4, 1, 10, 1, MWOOD + 5); S.r(4, 2, 10, 1, MWOOD + 2); S.p(6, 5, MIRON + 5); S.p(6, 18, MIRON + 5); S.r(8, 10, 2, 2, MWOOD); S.p(8, 10, MIRON + 4);
      if (dm) { S.r(9, 5, 5, 10, MDRK + 1); S.l(9, 5, 11, 14, MWOOD); S.l(14, 4, 12, 9, MWOOD + 5); S.l(8, 15, 10, 11, MWOOD + 4); S.r(3, 5, 12, 1, MIRON + 1); S.l(2, 6, 15, 9, MIRON + 3); S.p(15, 9, MIRON + 5); } return S; };
    const D = WPB(26, 10); for (let k = 0; k < 6; k++) { const x0 = 3 + k * 3; D.l(x0, 8, x0 + 2 + (k % 3), 4 - (k % 2) * 2, MWOOD + 2 + (k % 3)); } D.r(2, 8, 21, 1, MWOOD + 1); for (let a = 0; a < 6.3; a += 0.2) D.p(round(18 + cos(a) * 5), round(6 + sin(a) * 2.4), MIRON + (sin(a) < 0 ? 4 : 2)); D.r(6, 7, 6, 1, MWOOD + 4);
    P.barrel = { a: fin(mkb(0)), m: fin(mkb(1)), d: fin(D), mat: MWOOD }; }
  if (wPreT(131)) yield 0; { const mkg = dm => { const S = WPB(18, 27); for (let y = 0; y < 24; y++) { const hw = y < 6 ? round(sqrt(max(0, 36 - (6 - y) * (6 - y)))) : 6; for (let x = -hw; x <= hw; x++) { const q = (x + hw) / (2 * hw + 0.01); S.p(9 + x, 2 + y, MSTONE + (q < 0.14 ? 4 : q < 0.6 ? 3 : q < 0.86 ? 2 : 1)); } } S.r(8, 6, 2, 12, MSTONE + 1); S.r(5, 9, 8, 2, MSTONE + 1); S.r(10, 7, 1, 11, MSTONE + 5); S.r(5, 11, 8, 1, MSTONE + 5); for (let x = 4; x < 14; x += 2) S.p(x, 20, MSTONE + 1); S.r(2, 23, 14, 3, MSTONE + 2); S.r(2, 23, 14, 1, MSTONE + 4);
      for (let x = 3; x < 15; x++) if (hash(x, 61) < 0.5) S.r(x, 21 + (x % 2), 1, 2, MMOSS + 2 + (x % 2)); S.p(4, 4, MMOSS + 3); S.p(5, 3, MMOSS + 2);
      if (dm) { S.f(7, 0, 18, 13, (x, y) => (x - 9) + (8 - y) * 1.1 > 1.5 + (hash(x, y) < 0.35 ? 1 : 0) ? -2 : -1); S.r(8, 10, 3, 1, MSTONE + 5); S.p(11, 11, MSTONE + 5); S.l(12, 8, 7, 14, MSTONE); S.l(7, 14, 9, 21, MSTONE); S.l(13, 9, 8, 15, MSTONE + 5); S.p(6, 16, MSTONE); } return S; };
    const D = WPB(24, 11); D.r(5, 5, 13, 5, MSTONE + 3); D.f(5, 2, 18, 6, (x, y) => y - 2 > 3 - hash(x >> 1, 63) * 4 ? MSTONE + (x > 12 ? 2 : 3) : -1); D.r(5, 9, 13, 1, MSTONE + 1); D.r(5, 5, 1, 4, MSTONE + 4); D.r(1, 8, 4, 2, MSTONE + 3); D.p(1, 8, MSTONE + 5); D.r(19, 7, 4, 3, MSTONE + 2); D.r(19, 7, 3, 1, MSTONE + 4); D.p(9, 3, MSTONE + 5);
    P.grave = { a: fin(mkg(0)), m: fin(mkg(1)), d: fin(D), mat: MSTONE }; }
  if (wPreT(132)) yield 0; { const mks = dm => { const S = WPB(16, 42); S.r(7, 12, 2, 26, MIRON + 3); S.r(7, 12, 1, 26, MIRON + 4); S.r(6, 22, 4, 2, MIRON + 2); S.p(6, 22, MIRON + 5); S.r(3, 38, 10, 2, MIRON + 3); S.r(3, 38, 10, 1, MIRON + 5); S.r(2, 40, 3, 1, MIRON + 2); S.r(11, 40, 3, 1, MIRON + 2); S.r(1, 11, 14, 1, MIRON + 4); S.r(1, 12, 14, 1, MIRON + 1);
      for (const [cx, ch] of dm ? [[2, 4], [12, 6]] : [[2, 5], [7, 8], [12, 6]]) { S.r(cx, 11 - ch, 2, ch, MWAX + 4); S.r(cx, 11 - ch, 1, ch, MWAX + 5); S.p(cx + 1, 11 - ch + 2, MWAX + 2); S.p(cx, 10, MWAX + 3); }
      if (dm) { S.l(7, 12, 9, 4, MIRON + 2); S.r(6, 9, 3, 2, MWAX + 3); S.p(10, 30, MIRON + 5); } return S; };
    const D = WPB(26, 7); D.l(2, 5, 20, 3, MIRON + 3, 2); D.l(2, 4, 20, 2, MIRON + 5); D.r(19, 1, 2, 5, MIRON + 2); D.r(4, 5, 3, 1, MWAX + 4); D.r(12, 5, 4, 1, MWAX + 5); D.r(22, 5, 3, 1, MWAX + 3); D.p(9, 5, MWAX + 5);
    P.cstand = { a: fin(mks(0)), m: fin(mks(1)), d: fin(D), mat: MIRON, fl: [[-5, -36], [0, -39], [5, -37]], flm: [[-5, -35], [5, -37]] }; }
  if (wPreT(133)) yield 0; { const mkn = (n, sd) => { const S = WPB(26, 15); for (let k = 0; k < n; k++) { const x0 = 2 + floor(hash(k, sd) * 14), y0 = 12 - floor(hash(k, sd + 1) * (n > 6 ? 7 : 3)); w_bone(S, x0, y0, x0 + 6 + (k % 3) * 2, y0 - 2 + (k % 3)); } if (n > 6) { w_skull(S, 8, 4, 6); w_skull(S, 15, 7, 5); w_skull(S, 3, 9, 5); } else if (n > 3) w_skull(S, 12, 9, 5); S.r(1, 13, 24, 1, MBONE + 1); return S; };
    P.bones = { a: fin(mkn(12, 71)), m: fin(mkn(6, 73)), d: fin(mkn(3, 75)), mat: MBONE }; }
  if (wPreT(134)) yield 0; { const mkp = dm => { const S = WPB(34, 24); S.r(2, 13, 30, 3, MWOOD + 3); S.r(2, 13, 30, 1, MWOOD + 5); S.r(2, 15, 30, 1, MWOOD + 1); for (const x of [3, 15, 28]) { S.r(x, 16, 3, 7, MWOOD + 2); S.r(x, 16, 1, 7, MWOOD + 4); }
      if (!dm) { S.r(2, 3, 30, 8, MWOOD + 2); S.r(2, 3, 30, 1, MWOOD + 4); for (let x = 6; x < 30; x += 6) S.r(x, 4, 1, 7, MWOOD + 1); S.r(2, 10, 30, 1, MWOOD + 1); } else { S.r(2, 3, 13, 8, MWOOD + 2); S.r(2, 3, 13, 1, MWOOD + 4); S.r(8, 4, 1, 7, MWOOD + 1); S.l(15, 3, 17, 10, MWOOD + 5); S.p(16, 2, MWOOD + 4); S.l(20, 12, 29, 7, MWOOD + 3, 2); S.p(30, 6, MWOOD + 5); }
      S.r(1, 1, 3, 22, MWOOD + 3); S.r(1, 1, 1, 22, MWOOD + 5); S.r(3, 2, 1, 21, MWOOD + 1); S.r(0, 0, 5, 2, MWOOD + 4); S.p(2, 5, MGOLDM + 4); if (!dm) { S.r(30, 1, 3, 22, MWOOD + 2); S.r(30, 1, 1, 22, MWOOD + 4); S.r(29, 0, 5, 2, MWOOD + 3); } else S.r(30, 13, 3, 10, MWOOD + 2); return S; };
    const D = WPB(34, 9); D.r(2, 6, 18, 2, MWOOD + 3); D.r(2, 6, 18, 1, MWOOD + 5); D.l(12, 6, 28, 2, MWOOD + 4, 2); D.l(13, 7, 29, 3, MWOOD + 1); D.r(22, 6, 10, 2, MWOOD + 2); D.r(1, 2, 3, 6, MWOOD + 3); D.r(1, 2, 1, 6, MWOOD + 5); D.p(8, 4, MWOOD + 4); D.p(19, 4, MWOOD + 5);
    P.pew = { a: fin(mkp(0)), m: fin(mkp(1)), d: fin(D), mat: MWOOD }; }
  if (wPreT(135)) yield 0; { const mkf = dm => { const S = WPB(18, 48); S.r(8, 3, 2, 42, MWOOD + 3); S.r(8, 3, 1, 42, MWOOD + 5); S.r(5, 44, 8, 2, MSTONE + 3); S.r(5, 44, 8, 1, MSTONE + 5); S.r(4, 46, 10, 1, MSTONE + 2); S.r(2, 5, 14, 2, MWOOD + 4); S.r(2, 5, 14, 1, MWOOD + 5); S.e(9, 2, 1.6, 1.6, MGOLDM + 4);
      const len = dm ? 12 : 24; for (let y = 0; y < len; y++) for (let x = 3; x < 15; x++) { const tail = y > len - 5 && abs(x - 8.5) < (y - (len - 5)) * 1.2 + (dm ? hash(x, 81) * 3 : 0); if (tail) continue; S.p(x, 7 + y, MBLO + (x === 3 ? 4 : x > 12 ? 1 : (x + (y >> 2)) % 5 === 0 ? 2 : 3)); } if (!dm) { S.r(8, 13, 2, 9, MGOLDM + 4); S.r(6, 15, 6, 2, MGOLDM + 4); S.p(8, 13, MGOLDM + 5); } else { S.p(5, 20, MBLO + 2); S.p(11, 21, MBLO + 3); S.l(8, 20, 9, 30, MWOOD + 1); } return S; };
    const D = WPB(22, 9); D.r(9, 2, 2, 6, MWOOD + 3); D.r(9, 2, 1, 6, MWOOD + 5); D.p(10, 1, MWOOD + 4); D.r(6, 6, 10, 2, MSTONE + 3); D.r(6, 6, 10, 1, MSTONE + 5); D.f(1, 4, 10, 8, (x, y) => y - 4 > 2 - sin(x * 0.9) * 1.5 ? MBLO + (x < 3 ? 4 : (x % 3) ? 3 : 2) : -1); D.r(13, 7, 7, 1, MBLO + 2);
    P.banner = { a: fin(mkf(0)), m: fin(mkf(1)), d: fin(D), mat: MWOOD }; }
  if (wPreT(136)) yield 0; { const mki = dm => { const S = WPB(18, 29); for (const [cx, hh, hw] of dm ? [[5, 12, 3], [10, 15, 4], [14, 9, 2]] : [[5, 17, 3], [10, 26, 4], [14, 12, 2]]) for (let y = 0; y < hh; y++) { const ww = max(1, round(hw * (0.25 + 0.75 * y / hh))), jag = dm && y < 2; for (let x = -ww; x <= ww; x++) { if (jag && hash(x + cx, y + 91) < 0.5) continue; S.p(cx + x, 27 - hh + y, MGL2 + (x === -ww ? 5 : x < 0 ? 4 : x === ww ? 2 : 3)); } if (y % 6 === 3) S.p(cx - 1, 27 - hh + y, MGL2 + 5); }
      S.r(1, 26, 16, 2, MGL2 + 4); S.r(1, 26, 16, 1, MGL2 + 5); S.p(2, 25, MGL2 + 5); S.p(15, 25, MGL2 + 4); if (dm) { S.l(9, 14, 11, 24, MGL2 + 2); S.p(12, 18, MGL2 + 2); } return S; };
    const D = WPB(24, 8); for (let k = 0; k < 7; k++) { const x0 = 2 + k * 3, hh = 2 + floor(hash(k, 93) * 4); D.r(x0, 7 - hh, 2 + (k % 2), hh, MGL2 + 3 + (k % 2)); D.p(x0, 7 - hh, MGL2 + 5); } D.r(1, 6, 22, 1, MGL2 + 4);
    P.ice = { a: fin(mki(0)), m: fin(mki(1)), d: fin(D), mat: MGL2 }; }
  if (wPreT(137)) yield 0; P.urn.mat = P.statue.mat = P.pillar.mat = MSTONE; P.coffin.mat = MWOOD;
  if (wPreT(138)) yield 0; return P;
}
function bPlat(q, i) {
  const w = q.w, S = WPB(w + 2, 22);
  for (let x = 0; x < w; x++) { const jt = hash(floor(x / 3) + q.x, 5) < 0.14 && x % 3 === 0 && x > 2 && x < w - 3; S.p(x + 1, 0, MSTONE + 5); S.p(x + 1, 1, MSTONE + 4); S.r(x + 1, 2, 1, 3, MSTONE + (jt ? 1 : x > w - 4 ? 4 : 3)); S.p(x + 1, 5, MSTONE + 1); if (x % 9 > 2 && x % 9 < 6) S.r(x + 1, 6, 1, 2 + ((x * 7) % 3), MSTONE + (x % 9 === 5 ? 3 : 2)); }
  S.r(0, 0, 1, 6, MSTONE); S.r(w + 1, 0, 1, 6, MSTONE); for (const sx of [3, w - 4]) { S.r(sx, 0, 3, 2, MIRON + 3); S.p(sx + 2, 0, MIRON + 5); S.p(sx + 1, 1, MIRON); }
  for (let k = 0; k < 2 + w / 22; k++) { const x = 3 + floor(hash(q.x, k + 20) * (w - 5)), ln = 3 + floor(hash(k, q.x + 21) ** 2 * 13); S.r(x - 1, 0, 3, 1, MBLO + 3); S.r(x, 1, 1, ln, MBLO + 2); S.r(x, 1, 1, min(3, ln), MBLO + 3); S.p(x, 1 + ln, MBLO + 4); if (k === 0) S.r(x + 1, 1, 1, ln >> 1, MBLO + 1); }
  if (q.wood) { for (let x = 0; x < w; x++) { const pl = x % 11 === 10; S.p(x + 1, 0, MWOOD + 5); S.p(x + 1, 1, MWOOD + 4); S.r(x + 1, 2, 1, 2, MWOOD + (pl ? 1 : x > w - 4 ? 4 : 3)); S.p(x + 1, 4, MWOOD + 2); S.p(x + 1, 5, MWOOD + 1); if (x % 11 === 4) S.p(x + 1, 2, MIRON + 4); } for (const sx of [1, w - 5]) { S.r(sx, 6, 6, 3, MSTONE + 3); S.r(sx, 6, 6, 1, MSTONE + 4); S.r(sx + 1, 9, 4, 3, MSTONE + 2); S.r(sx + 2, 12, 2, 2, MSTONE + 1); S.p(sx + 5, 6, MSTONE + 5); } S.r(0, 0, 1, 6, MWOOD); S.r(w + 1, 0, 1, 6, MWOOD); return S.cv(); }
  if (q.boat) return WLV[3].boat(q);
  if (i === 4) for (let x = 0; x < w + 2; x++) { const hh = 1 + (hash(x >> 2, q.x + 30) < 0.5 ? 1 : 0); S.r(x, 0, 1, hh, MGL2 + (x > w - 6 ? 5 : 4)); S.p(x, hh, MGL2 + 2); if (hash(x, q.x + 31) < 0.16) { const ln = 2 + floor(hash(x, 32) * 6); S.r(x, 6, 1, ln, MGLS + 4); S.p(x, 6 + ln, MGLS + 5); } }
  if (i === 0 || i === 3) for (let x = 2; x < w - 1; x++) if (hash(x, q.x + 30) < 0.3) { S.p(x, 0, MMOSS + 4); if (hash(x, q.x) < 0.4) S.r(x, 1, 1, 1 + floor(hash(x, 31) * 3), MMOSS + 2); }
  return S.cv();
}

function* wBuildG(ai) {
  if (wPreT(202)) yield 0; act = ai; T = ACTS[ai]; L = T.len; ACC = []; const i = WS = T.sty, V = WLV[i] || null; buildPal(i); WX = null;
  if (wPreT(203)) yield 0; const hasW = T.wins.length > 0, goldC = i !== 1, DC = ['#9cc8c0', '#c8141e', '#96d0e6', '#8a9a3a', '#cfe6f4'][i];
  if (wPreT(204)) yield 0; const F = { cand: [], gl: [], sc: [], cages: [], crows: [], rats: [], eyes: [], drips: [], drops: [], wisps: [], mist: [], ratT: 3, lp: 0, bolt: null, wisp: null, ps: new Map(), spr: {} };

  /* ---- layout first: platforms in hop-able groups, traps, so the decoration can react to them ---- */
  if (wPreT(205)) yield 0; soak = new Float32Array(L); mists = []; beams = []; plats = []; traps = []; rocks = []; rockT = 5;
  if (wPreT(206)) yield 0; if (V && V.layout) V.layout(); else { let x = 290; const add = (px, hi, w) => { if (px < L - 175) plats.push({ x: round(px), y: hi ? GY - 86 : GY - 44, w }); };
    while (x < L - 220) { const r = random(), w0 = 44 + floor(random() * 22);
      if (r < 0.28) { add(x, 0, w0 + 8); x += rnd(150, 200); }
      else if (r < 0.6) { add(x, 0, w0); add(x + rnd(56, 72), 1, 40); x += rnd(190, 240); }
      else if (r < 0.84) { const s = rnd(58, 68); add(x, 0, w0); add(x + s, 1, 44); add(x + s * 2, 0, w0); x += s * 2 + rnd(130, 170); }
      else { const s = rnd(56, 66), s2 = rnd(70, 82); add(x, 0, w0); add(x + s, 1, 38); add(x + s + s2, 1, 38); add(x + s * 2 + s2, 0, w0); x += s * 2 + s2 + rnd(130, 170); } } }
  /* (ground traps were removed from the game) */
  if (wPreT(207)) yield 0; if (T.tower) { const a = T.tower.x - 250; plats = plats.filter(q => q.x + q.w / 2 < a - 20); }
  if (wPreT(208)) yield 0; const landY = (x, y0) => { let ye = GY; for (const q of plats) if (abs(x - q.x) < q.w / 2 && q.y > y0 && q.y < ye) ye = q.y; return ye; };

  if (wPreT(209)) yield 0; yield 0;
  /* ---- the layers behind ---- */
  if (wPreT(210)) yield 0; sky = yield* bSkyG(i); yield 0; if (sky) { far = yield* bFarG(i); yield 0; mid = yield* bMidG(i); } else far = mid = mk(2, 2); yield 0;

  /* ---- playfield wall: where it stands, its pillars, its windows, and the free slots between them ---- */
  if (wPreT(211)) yield 0; topEdge = new Float32Array(L);
  if (wPreT(212)) yield 0; if (!V) for (let x = 0; x < L; x++) { let k = T.ruin ? min(1, 1 - clamp((fbm(x * 0.007, 5) - 0.42) * 5, 0, 1) * 0.86 + (T.key === 'moor' ? 0.4 * clamp((760 - x) / 260, 0, 1) + (abs(x - 400) < 150 ? 1 : 0) : 0)) : T.ruinFrom ? clamp((x - T.ruinFrom) / 330, 0, 1) ** 1.3 * 0.72 : 0; topEdge[x] = k <= 0 ? -VY - 5 : min(GY, floor((k * 208 + (fbm(x * 0.05, 2) - 0.5) * 50 * k) / 12) * 12 + (hash(floor(x / 9), 5) < 0.5 ? 0 : 6)); }
  if (wPreT(213)) yield 0; if (T.tower) for (let x = T.tower.x - 262; x < L; x++) topEdge[x] = -VY - 5; // the bell tower stands whole at the east end
  if (wPreT(214)) yield 0; const wall = (x, y) => x >= 2 && x < L - 2 && topEdge[floor(x)] <= y && topEdge[floor(x) - 2] <= y && topEdge[floor(x) + 2] <= y;
  if (wPreT(215)) yield 0; const PILS = []; if (hasW) { PILS.push(T.wins[0] - 105); for (const wx of T.wins) PILS.push(wx + 105); } else for (let x = 35; x < L; x += 210) PILS.push(x + floor(hash(x, 8) * 60));
  if (wPreT(216)) yield 0; const RES = i === 0 ? [[392, 472], [706, 846], [1040, 1196], [1370, 1414]] : i === 1 ? [[640, 770]] : [];
  if (wPreT(217)) yield 0; if (i === 0) for (const [a, b] of [RES[1], RES[2]]) for (let x = a + 4; x < b - 4; x++) topEdge[x] = GY; // the fallen head and the aqueduct stand free of the wall
  if (wPreT(218)) yield 0; const HOLES = [], ROSE = i === 1 ? { 2: 1, 5: 1 } : {}, nw = x => { let b = 999; for (const cx of T.wins) if (abs(x - cx) < abs(b)) b = x - cx; return b; };
  if (wPreT(219)) yield 0; if (i === 0) for (let x = 60; x < L - 90; x += 12) { let ok = !PILS.some(p => abs(p - x) < 30) && !HOLES.some(h => abs(h - x) < 90); for (let d = -18; d <= 18 && ok; d += 3) if (topEdge[x + d] > 44) ok = false; if (ok) HOLES.push(x); }
  if (wPreT(220)) yield 0; const slots = [], KIND = [['sconce', 'impale', 'niche', 'sconce', 'cage', 'niche', 'sconce', 'web'], ['sconce', 'cage', 'niche', 'impale', 'sconce', 'chain', 'niche', 'sconce'], ['sconce', 'sarc', 'niche', 'sconce', 'chain', 'sarc', 'niche', 'cage']][i];
  if (wPreT(221)) yield 0; if (!V) { const xs = []; if (hasW) for (const wx of T.wins) xs.push(wx - 61, wx + 61); else for (let x = 96; x < L - 120; x += 84 + floor(hash(x, 3) * 40)) if (!PILS.some(p => abs(p - x) < 30)) xs.push(x);
    xs.forEach((x, n) => { if (x < 40 || x > L - 112 || (T.tower && x > T.tower.x - 290) || HOLES.some(h => abs(h - x) < 28)) return; let kind = KIND[n % 8]; const nearL = d => T.lights.some(l => abs(l[0] - x) < d);
      if (RES.some(r => x > r[0] - 18 && x < r[1] + 18)) return;
      if (kind === 'sconce' && nearL(40)) kind = 'niche'; if (kind === 'sconce' && !wall(x, 126)) kind = i === 0 ? 'post' : 'niche'; if (kind === 'niche' && !wall(x, 116)) kind = i === 0 ? 'cairn' : 'impale'; if ((kind === 'cage' || kind === 'chain') && !wall(x, 44)) kind = i === 0 ? 'gibbet' : 'impale'; if (kind === 'web' && !wall(x, 150)) kind = i === 0 ? 'cairn' : 'impale'; if (kind !== 'sconce' && kind !== 'niche' && kind !== 'web' && kind !== 'cage' && kind !== 'chain' && nearL(30)) return;
      slots.push({ x, kind, n }); if (kind === 'sconce') ACC.push([x, 146, 30, 0.75]); if (kind === 'post') ACC.push([x + 10, GY - 50, 34, 0.8]); }); }
  if (wPreT(222)) yield 0; const HB = WPB(L, H, VY), spots = [], perch = [], C = { i, HB, F, wall, PILS, slots, landY, spots, perch, HOLES, ROSE, nw, RES }; F.whd = { slots, RES, PILS, HOLES };
  if (wPreT(223)) yield 0; if (V) { if (V.hallG) yield* V.hallG(C); else V.hall(C); } else { yield* bWallG(C); if (C.i > 0) yield* wBayVarG(C); yield 0; yield* bDecorG(C); if (T.key === 'cathedral') wSootPews(C); if (T.tower) yield* wTowerBaseG(C); } yield 0;

  /* ---- accent light baked into the stone: a hard-edged pool of the accent colour round every flame ---- */
  if (wPreT(224)) yield 0; { const VM = new Uint8Array(L * H), st = (sx, sy, r, v) => { sy += VY; for (let y = max(0, floor(sy - r)); y < min(GY + VY + 2, sy + r); y++) for (let x = max(0, floor(sx - r)); x < min(L, sx + r); x++) { const d = hypot(x - sx, (y - sy) * 1.15); if (d < r) VM[y * L + x] = v; } };
    for (const [ax, ay, r] of ACC) st(ax, ay, min(14, r * 0.4), 1); for (const s of spots) st(s[0], s[1], s[2], s[3]);
    hall = mk(L, H); hc = hall.getContext('2d'); const im = hc.createImageData(L, H), u = new Uint32Array(im.data.buffer), d = HB.d; for (let k = 0; k < d.length; k++) if (d[k] >= 0) u[k] = WCU[d[k] + VM[k] * MNCOL]; hc.putImageData(im, 0, 0); hc.translate(0, VY); }
  if (wPreT(225)) yield 0; WPBK = 1; try { fore = bFore(i); } finally { WPBK = 0; } fore = wForeClear(fore);
  if (wPreT(226)) yield 0; yield 0;
  if (wPreT(227)) yield 0; fog = yield* wPaintG(512, 90, (x, y) => { const v = fbm(x * 0.03, y * 0.09) * 0.6 + fbm((512 - x) * 0.03, y * 0.09 + 7) * 0.6 * (x / 512) + fbm(x * 0.03 + 16, y * 0.09) * 0.6 * (1 - x / 512) - 0.62; return v * (1 - abs(y - 45) / 45) > 0.03 ? 0.5 : -1; }, T.fogc);
  if (wPreT(228)) yield 0; F.wisp = paint(120, 30, (x, y) => { const dx = (x - 60) / 60, dy = (y - 15) / 15, v = fbm(x * 0.06 + i * 3, y * 0.16) * 1.3 - (dx * dx + dy * dy) * 0.9 - 0.3; return v > 0.04 ? (v > 0.22 ? (y % 2 === 0 ? 1 : -1) : (y % 4 === 0 && (x + y) % 7 < 4 ? 1 : -1)) : -1; }, T.fogc);
  if (wPreT(229)) yield 0; F.wisp2 = paint(220, 44, (x, y) => { const dx = (x - 110) / 110, dy = (y - 22) / 22, v = fbm(x * 0.04 + i * 5, y * 0.12 + 3) * 1.3 - (dx * dx + dy * dy) * 0.9 - 0.3; return v > 0.04 ? (v > 0.22 ? (y % 2 === 0 ? 1 : -1) : (y % 4 === 0 && (x + y) % 7 < 4 ? 1 : -1)) : -1; }, T.fogc);
  if (wPreT(230)) yield 0; if (T.tower && !(WTWA && WTWA.k === T.key)) { WTWA = yield* wTowerArtG(); yield 0; }
  if (wPreT(231)) yield 0; if (T.key === 'moor') { WMOP = { sky, A: yield* wMoorPreG() }; yield 0; }
  if (wPreT(232)) yield 0; F.pspr = yield* bPropsG(i); yield 0; for (const q of plats) F.ps.set(q, bPlat(q, i)); yield 0;
  if (wPreT(233)) yield 0; if (T.key === 'fortress') { WAPR = { k: T.key, D: null, bk: null }; { const A = { k: T.key }; wDepthInit(A); WAPR.D = A; } yield 0; if (T.beacon) { const o = {}; wBeaconArt(o); WAPR.bk = o; yield 0; } } else if (T.key === 'crypt') { WAPR = { k: T.key, pit: null }; const w0 = WF; WF = {}; try { WAPR.pit = wCryptPitArt(); } finally { WF = w0; } yield 0; } else WAPR = null;
  if (wPreT(234)) yield 0; yield 1; /* everything above can be made ahead of time (wPreStart); what follows belongs to the moment the act starts */

  /* ---- breakable props ---- */
  if (wPreT(235)) yield 0; props = []; for (let x = 230; x < L - 120; x += rnd(70, 130)) { if (T.lights.some(l => abs(l[0] - x) < 26) || (T.tower && x > T.tower.x - 260) || (V && V.noProp && V.noProp(x))) continue; const r = random(), KT = WPK[T.key] || WPK.moor; let type = 'pillar'; for (let q = 0; q < KT.length; q += 2) if (r < KT[q + 1]) { type = KT[q]; break; } const P = PDEF[type] || WPD[type]; props.push({ x: round(x), type, hp: P.hp, max: P.hp, w: P.w, h: P.h }); }

  /* ---- living things ---- */
  if (wPreT(236)) yield 0; { const lg = { e: MFIRE + 3, b: MBONE + 2, B: MBONE + 3, f: MBONE + 1 }, two = (rows, m) => [0, 1].map(fl => { const S = WPB(rows[0].length, rows.length); S.s(rows, 0, 0, m, lg, fl); return S.cv(); });
    for (const k in WCROW) F.spr[k] = two(WCROW[k], MIRON); F.spr.rat = WRAT.map(r => two(r, MRAG)); }
  if (wPreT(237)) yield 0; for (let k = 0; k < 7; k++) F.mist.push({ x: rnd(-100, W + 100), y: GY - 6 - rnd(0, 46), v: rnd(5, 16) * (k % 2 ? 1 : -1), a: rnd(0.16, 0.34), s: k % 3 === 0 ? 2 : 1 });
  if (wPreT(238)) yield 0; if (i !== 2) { for (let x = 210; x < L - 150; x += 46) { const te = topEdge[floor(x)]; if (te > 96 && te < 186 && abs(topEdge[floor(x) + 4] - te) < 1 && hash(x, 31) < 0.5) perch.push([x + 2, te]); } for (const q of plats) if (hash(q.x, 32) < 0.4) perch.push([q.x + round((hash(q.x, 33) - 0.5) * q.w * 0.6), q.y]); }
  else { perch.length = 0; for (const q of plats) if (hash(q.x, 32) < 0.7) perch.push([q.x + round((hash(q.x, 33) - 0.5) * q.w * 0.5), q.y + 7]); }
  if (wPreT(239)) yield 0; perch.sort((a, b) => hash(a[0], 38) - hash(b[0], 38));
  if (wPreT(240)) yield 0; for (const [px, py] of perch) if (px > 190 && F.crows.length < 16 && !F.crows.some(c => abs(c.hx - px) < 14)) F.crows.push({ x: px, y: py, hx: px, hy: py, st: 0, t: 0, vx: 0, vy: 0, f: hash(px, 34) < 0.5 ? 1 : -1, p: hash(px, 35) * 6, bat: i === 2, ht: rnd(1, 6), hp: 0, hd: 1 });
  if (wPreT(241)) yield 0; for (const q of plats) if (hash(q.x, 36) < 0.55) { const dx = q.x + round((hash(q.x, 37) - 0.5) * (q.w - 10)); F.drips.push({ x: dx, y: q.y + 7, c: DC, lo: 1.5, hi: 6, t: rnd(0, 5), ye: landY(dx, q.y + 8) }); }
  if (wPreT(242)) yield 0; for (let k = 0, n = i === 2 ? 8 : 4; k < n; k++) F.wisps.push({ x: 160 + (L - 320) * (k + 0.5) / n + rnd(-40, 40), y: i === 0 || i === 3 ? GY - rnd(14, 40) : rnd(70, 160), p: rnd(0, 6), s: rnd(0.35, 0.7) });
  if (wPreT(243)) yield 0; if (V && V.live) V.live(F, C);
  if (wPreT(244)) yield 0; WF = F; if (T.tower) wTowerInit(); if (T.flood) wFloodInit();
}

/* An act is built in pieces. wPreStart(ai) starts the build behind the act card (and behind the death screen, for the retry): one piece per timer
   tick, each piece run with the world's globals swapped to the act being made and swapped back afterwards, so the game on screen never sees a
   half-built world. buildAct(ai) takes that work if it is there, finishes whatever is left at once, and builds from nothing otherwise. */
let WPRE = null, WSKB = null, WAPR = null;
const wGl = () => [act, T, L, ACC, WS, WX, WCT, WCU, soak, mists, beams, plats, traps, rocks, rockT, sky, far, mid, topEdge, hall, hc, fore, fog, WF, WSKB, WBFAR, WBTOW, WTWA, WAPR];
const wGs = a => { [act, T, L, ACC, WS, WX, WCT, WCU, soak, mists, beams, plats, traps, rocks, rockT, sky, far, mid, topEdge, hall, hc, fore, fog, WF, WSKB, WBFAR, WBTOW, WTWA, WAPR] = a; };
function wPreStep(P) { const keep = wGl(); let r = null; wGs(P.st); try { r = P.g.next(); } catch (e) { P.bad = 1; } P.st = wGl(); wGs(keep); if (P.bad || r.done || r.value === 1) P.ready = 1; }
/* the prebuild in slices: wPreT() is true once the running slice has used its time (only the timer-driven prebuild sets a deadline, so every
   other caller runs straight through); wFS = a fill done in strips of rows; wRunG runs a builder to its end; WHD_READY() = the act on the card is built
   (or nothing is being built, or it has taken over 5 s): game.js may hold Enter on the card until it is true; the card's ENTER line is hidden meanwhile */
let WPDL = Infinity, WPLN = -1; const wPreT = n => { WPLN = n; return performance.now() > WPDL; };
function wRunG(G) { let r; while (!(r = G.next()).done); return r.value; }
/* game.js paint(), the same pixels in the same order, eight rows at a time */
function* wPaintG(w, h, fn, ramp) { const c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, R = ramp.map(hex), n = R.length - 1;
  for (let py = 0; py < h; py++) { for (let px = 0; px < w; px++) { const v = fn(px, py); if (v < 0) continue; const q = R[clamp(floor(v * n + (BAYER[(px & 3) + (py & 3) * 4] / 16 - 0.5) * 0.95 + 0.5), 0, n)], i = (py * w + px) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; } if ((py & 7) === 7 && wPreT(WPLN)) yield 0; }
  x.putImageData(im, 0, 0); return c; }
function* wFS(B, x0, y0, x1, y1, fn) { for (let y = y0; y < y1; y += 6) { B.f(x0, y, x1, Math.min(y1, y + 6), fn); if (wPreT(WPLN)) yield 0; } }
function wPreShow(on) { try { const sm = document.getElementById('card').querySelector('small'); if (sm) sm.style.visibility = on ? '' : 'hidden'; } catch (e) { } }
function WHD_READY() { const P = WPRE; return !P || !!P.ready || !!P.bad || performance.now() - P.t0 > 5000; }
function wPreDrop() { if (WPRE && WPRE.tm) clearTimeout(WPRE.tm); if (WPRE && WPRE.hid) wPreShow(1); WPRE = null; }
function wPreStart(ai) { if (WPRE && WPRE.ai === ai && WPRE.two === twoP && !WPRE.bad) return; wPreDrop(); if (!ACTS[ai]) return;
  const P = WPRE = { ai, two: twoP, g: wBuildG(ai), st: wGl(), ready: 0, bad: 0, tm: 0 }, tick = () => { P.tm = 0; if (WPRE !== P || P.ready) return; WPDL = performance.now() + WPSL; try { do wPreStep(P); while (!P.ready && performance.now() < WPDL); } finally { WPDL = Infinity; } if (!P.ready) P.tm = setTimeout(tick, 5); else if (P.hid) { P.hid = 0; wPreShow(1); } }; P.t0 = performance.now(); P.hid = typeof state !== 'undefined' && state === 'card' ? 1 : 0; if (P.hid) wPreShow(0); P.tm = setTimeout(tick, 50); }
let WPSL = 9;
function buildAct(ai) {
  /* boot.js builds "act 1" behind the title and means the cathedral; the acts are found by key now */
  if (ai === 1 && typeof state !== 'undefined' && state === 'title') ai = WACT('cathedral');
  let P = WPRE; wPreDrop(); if (P && (P.ai !== ai || P.two !== twoP)) P = null;
  if (P) { while (!P.ready) wPreStep(P); if (P.bad) P = null; }
  if (P) wGs(P.st); const G = P ? P.g : wBuildG(ai); while (!G.next().done); }
if (typeof card === 'function') { const c0 = card; card = function (title, text, next) { const r = c0.apply(this, arguments); try { const k = ACTS.findIndex(a => a.card === text); if (k >= 0 && (k === 0 || title === ACTS[k].name)) wPreStart(k); } catch (e) { } return r; }; }

/* the near layer never stands in the fight: any trunk, post or column that reaches into the band the fighters occupy (world rows GY-90 .. GY+14) is taken out whole;
   what hangs overhead and the low fringe at the foot of the frame stay */
function wForeClear(c) { try { const w = c.width, h = c.height, x = c.getContext('2d'), im = c.wIm || x.getImageData(0, 0, w, h), d = im.data, y0 = GY - 90 + VY, y1 = GY + 14 + VY, keep = h - 40, bad = new Uint8Array(w);
    for (let px = 0; px < w; px++) for (let y = y0; y < y1; y++) if (d[(y * w + px) * 4 + 3] > 0) { bad[px] = 1; break; }
    for (let px = 0; px < w; px++) if (!bad[px]) { let run = 0; for (let y = 0; y < y1; y++) { if (d[(y * w + px) * 4 + 3] > 0) { if (++run >= 26) { bad[px] = 1; break; } } else run = 0; } }
    const wide = new Uint8Array(w); for (let px = 0; px < w; px++) if (bad[px]) for (let q = -7; q <= 7; q++) { const k = (px + q + w) % w, v = 8 - abs(q); if (v > wide[k]) wide[k] = v; }
    for (let px = 0; px < w; px++) if (wide[px]) { let end = keep; for (let y = h - 1; y >= y1; y--) if (d[(y * w + px) * 4 + 3] === 0) { end = max(keep, y + 1); break; } if (bad[px]) for (let y = 0; y < end; y++) d[(y * w + px) * 4 + 3] = 0; else for (let y = 0; y < y1; y++) if (hash(px >> 1, (y >> 1) + 77) < (wide[px] - 1) / 8) d[(y * w + px) * 4 + 3] = 0; if (bad[px]) for (let y = keep; y < h; y++) if (y < h - 14 - ((px * 7) % 5)) d[(y * w + px) * 4 + 3] = 0; }
    x.putImageData(im, 0, 0); } catch (e) {} c.wIm = null; return c; }
/* while an arena is locked the near layer thins out in three dithered steps over 0.4 s and comes back the same way */
{ const r1 = render; render = function () { const A = WF && WF.amb; if (!A || !T || A.k !== T.key || state === 'title' || typeof fore === 'undefined' || !fore || WHDS.on) return r1.apply(this, arguments);
    if (!A.nfD || A.nfD[0] !== fore && !A.nfD.includes(fore)) { if (A.nfD && fore.width < 8) return r1.apply(this, arguments); const src = fore, w = src.width, h = src.height; A.nfD = [src]; for (let k = 1; k <= 3; k++) { const c = mk(w, h), x = c.getContext('2d'); if (k < 3) { x.drawImage(src, 0, 0); const pc = mk(2, 2), px = pc.getContext('2d'); px.fillStyle = '#000'; px.fillRect(0, 0, 2, 1); if (k === 2) px.fillRect(1, 1, 1, 1); x.globalCompositeOperation = 'destination-out'; x.fillStyle = x.createPattern(pc, 'repeat'); x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; } A.nfD.push(c); } A.nfK = 0; A.nfT = time; }
    const dt = clamp(time - A.nfT, 0, 0.1); A.nfT = time; A.nfK = clamp(A.nfK + (lock ? dt : -dt) / 0.4, 0, 1); const lv = A.nfK <= 0 ? 0 : A.nfK < 0.4 ? 1 : A.nfK < 0.8 ? 2 : 3;
    if (fore !== A.nfD[0] || !lv) return r1.apply(this, arguments); const f0 = fore; fore = A.nfD[lv]; try { return r1.apply(this, arguments); } finally { fore = f0; } }; }
/* a run of blood stops in the floor's lip: nothing trails down the section under the floor line (round 31) */
if (typeof dripAdd === 'function') { const d0 = dripAdd; dripAdd = function (x, y, len, c, h) { return d0(x, y, min(len, max(0, GY + 4 - round(y))), c, h); }; }
/* ---------- breakable props ---------- */
const WPD = { crate: { hp: 2, w: 9, h: 17 }, barrel: { hp: 2, w: 7, h: 21 }, grave: { hp: 3, w: 7, h: 23 }, cstand: { hp: 2, w: 5, h: 38 }, bones: { hp: 2, w: 10, h: 11 }, pew: { hp: 3, w: 14, h: 20 }, banner: { hp: 2, w: 5, h: 44 }, ice: { hp: 2, w: 6, h: 25 } };
const WPK = { moor: ['urn', 0.18, 'grave', 0.48, 'crate', 0.6, 'coffin', 0.74, 'statue', 0.9], plague: ['barrel', 0.3, 'crate', 0.56, 'urn', 0.66, 'coffin', 0.8, 'statue', 0.9], fortress: ['ice', 0.26, 'barrel', 0.44, 'crate', 0.6, 'banner', 0.72, 'statue', 0.88],
  cathedral: ['cstand', 0.22, 'pew', 0.44, 'urn', 0.56, 'banner', 0.66, 'coffin', 0.76, 'statue', 0.9], crypt: ['bones', 0.28, 'cstand', 0.45, 'urn', 0.58, 'coffin', 0.78, 'statue', 0.9] };
function drawProp(p, cx) { if (WHDS.on && wHdProp(p, cx)) return; const S0 = WF && WF.pspr && WF.pspr[p.type]; if (S0 && S0.m) { const X = round(p.x - cx) + (p.sh > 0 ? round(sin(time * 70) * 1.4) : 0); if (X < -40 || X > W + 40) return; const hurt = !p.dead && p.hp < p.max, c = p.dead ? S0.d : hurt ? S0.m : S0.a; g.drawImage(c, X - (c.width >> 1), GY + 1 - c.height);
    const fl = p.dead ? null : hurt ? S0.flm : S0.fl; if (fl) { const q = WF.qs || 0; for (const [dx, dy] of fl) { const k = floor(time * 9 + dx + p.x) & 3, hh = 3 + (k === 1 ? 1 : 0) + (q > 0.1 ? 2 : 0), ox = k === 2 ? 1 : 0; R(X + dx, GY + dy - hh + 3, 2, hh, T.ac.f[1]); R(X + dx + ox, GY + dy - hh + 2, 1, 2, T.ac.f[2]); R(X + dx, GY + dy + 1, 2, 2, T.ac.f[2]); R(X + dx, GY + dy + 3, 2, 1, T.ac.f[0]); } } return; }
  wDrawProp0(p, cx); }
function wDrawProp0(p, cx) { const X = round(p.x - cx) + (p.sh > 0 ? round(rnd(-1.5, 1.5)) : 0); if (X < -30 || X > W + 30) return; const S = WF && WF.pspr && WF.pspr[p.type]; if (!S) return; const c = p.dead ? S.d : S.a; g.drawImage(c, X - (c.width >> 1), GY + 1 - c.height); if (p.dead) return;
  if (p.type === 'statue' && p.hp < p.max) { R(X - 1, GY - 45, 1, 1, T.ac.f[2]); R(X + 1, GY - 45, 1, 1, T.ac.f[2]); }
  if (p.hp < p.max) for (let i = 0; i < (p.max - p.hp) * 3; i++) { const dx = round((hash(i, p.x) - 0.5) * p.w * 1.3), dy = round(GY - 6 - hash(p.x, i) * (p.h - 10)); R(X + dx, dy, 1, 2 + (i % 3), WCT[MSTONE]); R(X + dx + 1, dy + 1, 1, 1, WCT[MSTONE + 5]); } }

/* ---------- the living world ---------- */
/* a halo round a small flame (round 24): three flat steps with an ordered-dither band between them, baked at its real size per colour and
   radius, never a gradient and never stretched; fx.js lights the wall, this is only the glare round the wick */
function gspr(rgb, R) { const key = rgb + ':' + R; let s = GSPR[key]; if (!s) { s = GSPR[key] = mk(R * 2, R * 2); const x = s.getContext('2d'), im = x.createImageData(R * 2, R * 2), d = im.data, c = rgb.split(',').map(Number), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], st = [[0.3, 110], [0.62, 52], [1, 22]];
    for (let py = 0; py < R * 2; py++) for (let px = 0; px < R * 2; px++) { const u = hypot(px - R + 0.5, py - R + 0.5) / R; let a = 0; for (let k = 0; k < 3; k++) { if (u < st[k][0]) { const nx = k < 2 ? st[k + 1][1] : 0; a = (st[k][0] - u) * R < 2 && B4[(px & 3) + (py & 3) * 4] < 8 ? nx : st[k][1]; break; } } if (!a) continue; const q = (py * R * 2 + px) * 4; d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2]; d[q + 3] = a; }
    x.putImageData(im, 0, 0); } return s; }
function wglow(x, y, r, rgb, a) { if (a <= 0.01) return; const R = max(4, round(r * 0.31) * 2); g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, a * 1.3); g.drawImage(gspr(rgb, R), round(x) - R, round(y) - R); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
const GOLD = '255,200,90';
/* a hanging sprite drawn sheared about its top, one whole pixel at a time, so it sways without blurring */
function w_sway(s, X, Y, sa) { const h = s.height, w = s.width; if (abs(sa) * h < 0.5) { g.drawImage(s, X, Y); return; } let y0 = 0; while (y0 < h) { const o = round(sa * y0); let y1 = y0 + 1; while (y1 < h && round(sa * y1) === o) y1++; g.drawImage(s, 0, y0, w, y1 - y0, X + o, Y + y0, w, y1 - y0); y0 = y1; } }
/* hooks called by game.js: updWorld once per update, drawBackFx behind characters, drawFrontFx in front (screen x = world x - cx) */
function updWorld(dt) {
  /* every hero is down: the only way on is the retry, so the act is rebuilt behind the death screen */
  if (!WPRE && state === 'play' && heroes.length > 0 && !heroes.some(h => h.st !== 'dead')) wPreStart(act);
  const F = WF; if (!F || !T || !(dt > 0)) return; const mx = camX + W / 2; wMech(dt);
  for (const c of F.crows) {
    if (c.st === 0) { let fled = false; for (const h of heroes) if (h.st !== 'dead' && abs(h.x - c.x) < 62 && abs(h.y - 18 - c.y) < 120) { c.st = 1; c.t = 0; c.f = h.x < c.x ? 1 : -1; c.vx = c.f * rnd(45, 95); c.vy = c.bat ? rnd(10, 40) : -rnd(40, 80); for (let k = 0; k < 3; k++) part(c.x + rnd(-3, 3), c.y - 3, rnd(-20, 20), rnd(-10, 25), rnd(0.7, 1.3), k ? '#0a0a12' : T.ramp[5], { g: 50 }); if (!c.bat && typeof tone === 'function') tone(rnd(480, 560), 300, 0.13, 0.05, 'sawtooth'); fled = true; break; }
      if (!fled && !c.bat) { if (c.hp > 0) { c.hp -= dt; c.x += c.hd * 16 * dt; if (c.hp <= 0) c.x = round(c.x); } else if ((c.ht -= dt) <= 0) { c.ht = rnd(2, 7); c.hd = c.x - c.hx > 4 ? -1 : c.x - c.hx < -4 ? 1 : random() < 0.5 ? 1 : -1; if (random() < 0.6) { c.hp = 0.2; c.f = c.hd; } else c.f = -c.f; } } }
    else if (c.st === 1) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.bat) c.vy += (sin(c.t * 9 + c.p) * 260 - (c.y > 60 ? 70 : 0)) * dt; else c.vy -= 70 * dt; if (c.y < -24 || c.t > 5 || abs(c.x - mx) > W / 2 + 60) { c.st = 2; c.t = rnd(14, 28); } }
    else if (c.st === 2) { c.t -= dt; if (c.t <= 0 && abs(c.hx - mx) > W / 2 + 50) { c.st = 0; c.x = c.hx; c.y = c.hy; c.hp = 0; } } }
  F.ratT -= dt; if (F.ratT <= 0) { F.ratT = WS === 3 ? rnd(0.6, 2.2) : rnd(3, 8); if (F.rats.length < (WS === 3 ? 7 : 2)) { const d = random() < 0.5 ? 1 : -1; F.rats.push({ x: camX + (d > 0 ? -14 : W + 14), d, v: rnd(70, 115), p: 0, t: rnd(0.6, 2) }); } }
  for (const r of F.rats) { r.t -= dt; if (r.p > 0) r.p -= dt; else { r.x += r.d * r.v * dt; if (r.t <= 0) { r.p = rnd(0.3, 0.9); r.t = rnd(0.8, 2.2); } }
    for (const h of heroes) if (h.st !== 'dead' && abs(h.x - r.x) < 38 && h.y > GY - 30) { r.d = sign(r.x - h.x) || 1; r.v = 175; r.p = 0; }
    if (abs(r.x - mx) > W / 2 + 70 || r.x < -20 || r.x > L + 20) r.dead = 1; }
  if (F.rats.some(r => r.dead)) F.rats = F.rats.filter(r => !r.dead);
  for (const s of F.drips) { if (abs(s.x - mx) > W / 2 + 30) continue; s.t -= dt; if (s.t <= 0) { s.t = rnd(s.lo, s.hi); if (F.drops.length < 40) F.drops.push({ x: s.x, y: s.y, vy: 0, ye: s.ye, c: s.c }); } }
  for (const d of F.drops) { d.vy += 520 * dt; d.y += d.vy * dt; if (d.y >= d.ye) { d.dead = 1; for (let k = 0; k < 3; k++) part(d.x, d.ye - 1, rnd(-26, 26), -rnd(20, 60), rnd(0.18, 0.36), d.c, { g: 320 }); } }
  if (F.drops.some(d => d.dead)) F.drops = F.drops.filter(d => !d.dead);
  for (const s of F.sc) if (!s.lan && abs(s.x - mx) < W / 2 + 20 && random() < dt * 1.2) part(s.x + rnd(-2, 2), s.y - 6, rnd(-6, 6), -rnd(14, 34), rnd(0.5, 1), T.ac.f[1], { add: 1 });
  for (const m of F.mist) { m.x += m.v * dt; if (m.x < camX - 150) m.x += W + 300; else if (m.x > camX + W + 150) m.x -= W + 300; }
  for (const c of F.cages) { if (c.kick > 0) c.kick = max(0, c.kick - dt * 0.25); if (abs(c.x - mx) < W / 2) for (const h of heroes) if (h.st !== 'dead' && abs(h.x - c.x) < 16 && h.y - 30 < c.y0 + c.len + 24) c.kick = 0.3; }
  if (typeof lightning !== 'undefined') { if (lightning > F.lp + 0.5) { let x = camX + rnd(50, W - 50), y = 0; const pts = []; while (y < 196) { pts.push([round(x), y]); y += 2; x += rnd(-2.5, 2.5) + (random() < 0.1 ? rnd(-9, 9) : 0); } F.bolt = pts; } F.lp = lightning; }
}
function drawBackFx(cx) {
  const F = WF; if (!F || !T) return; if (WHDS.on) return wHdBackFx(cx); const A = T.ramp, AC = T.ac, on = x => x > cx - 50 && x < cx + W + 50;
  if (F.bolt && WLT > 0.5) { for (const [px, py] of F.bolt) if (px >= 0 && px < L && topEdge[px] > py) { R(px - cx - 1, py, 3, 2, 'rgba(190,240,225,0.3)'); R(px - cx, py, 1, 2, '#f4fbe2'); }
    for (let sx = 0; sx < W; sx += 2) { const wx = sx + cx; if (wx >= 0 && wx < L) { const te = topEdge[wx]; if (te > 0 && te < GY) R(sx, te, 2, 1, A[11]); } } }
  wMechBack(cx); wPlats(cx);
  for (const e of F.eyes) { if (!on(e.x) || sin(time * 0.33 + e.p) < -0.25) continue; let nr = false; for (const h of heroes) if (abs(h.x - e.x) < 44) nr = true; if (nr) continue; const bl = (time * 0.6 + e.p) % 1, shut = bl < 0.09 && hash(floor(time * 0.6 + e.p), 3) < 0.6, X = round(e.x - cx); if (shut) continue; R(X - 2, e.y, 1, 1, AC.f[1]); R(X + 1, e.y, 1, 1, AC.f[1]); if (bl > 0.5) { R(X - 2, e.y, 1, 1, AC.f[2]); R(X + 1, e.y, 1, 1, AC.f[2]); } }
  /* candle flames in three colours: a dark foot, a body, a white tip that leans as it flickers */
  const fl3 = (X, y, k, p) => { const f = sin(time * 15 + p) + sin(time * 23 + p * 2), hh = f > 0.6 ? 3 : 2, ln = f < -1.1 ? 1 : f > 1.3 ? -1 : 0; R(X, y - 1, 1, 1, k ? '#c8501a' : AC.f[0]); R(X, y - hh, 1, hh - 1, k ? '#ffb040' : AC.f[1]); R(X + ln, y - hh - 1, 1, 1, k ? '#fff8dc' : AC.f[2]); };
  const qf = (F.qs || 0) > 0.05; for (const q of F.cand) if (on(q.x)) { const X = round(q.x - cx); fl3(X, q.y, q.k, q.p); if (qf) { R(X, q.y - 5, 1, 3, AC.f[1]); R(X, q.y - 6, 1, 1, AC.f[2]); } }
  for (const s of F.sc) { if (!on(s.x)) continue; const X = round(s.x - cx); if (qf) { const o = s.lan ? 3 : 6; R(X - 1, s.y - o - 5, 3, 5, AC.f[1]); R(X, s.y - o - 8, 1, 5, AC.f[2]); R(X - 2, s.y - o - 2, 1, 2, AC.f[0]); R(X + 2, s.y - o - 3, 1, 2, AC.f[0]); wglow(X, s.y - 4, 48, AC.rgb, 0.35); } if (s.lan) { const f = sin(time * 14 + s.x) + sin(time * 21 + s.x * 2), X0 = X; let LX = X; if (s.spr) { const tq = floor(time * 8) / 8, gv = max(0, wGust(s.x)), hh = s.spr.height, sa = round((sin(tq * 1.9 + s.x) * 0.06 + sin(tq * 3.3 + s.x * 0.5) * 0.03 + gv * 0.11 * sin(tq * 4.3 + s.x)) * hh) / hh; w_sway(s.spr, X0 - s.px, s.py, sa); LX = X0 + round(sa * (s.y - 3 - s.py)); } { const X = LX; R(X - 1, s.y - 3, 3, 3, AC.f[1]); R(X, s.y - 5 - (f > 0.5 ? 1 : 0), 1, 3, AC.f[1]); R(X + (f < -1 ? 1 : 0), s.y - 3, 1, 2, AC.f[2]); } wglow(LX, s.y - 3, 30 + sin(time * 10 + s.x) * 3, AC.rgb, 0.5 + 0.1 * sin(time * 17 + s.x)); } else { flame(X, s.y, 3, AC.f[0], AC.f[1], AC.f[2]); wglow(X, s.y - 4, 34 + sin(time * 10 + s.x) * 3, AC.rgb, 0.5 + 0.1 * sin(time * 17 + s.x)); } }
  for (const c of F.cages) { if (!on(c.x)) continue; const tq = floor(time * 10) / 10, hh = c.s.height, sa = round(sin(sin(tq * c.sp + c.ph) * c.amp + c.kick * sin(tq * 5.5 + c.ph)) * hh) / hh, X = round(c.x - cx) - c.px; w_sway(c.s, X, c.y0, sa); if (c.fl) for (const [dx, dy] of c.fl) fl3(X + c.px + dx + round(sa * dy), c.y0 + dy, 1, dx + c.x); }
  for (const s of F.drips) if (on(s.x) && s.t < 0.7) R(s.x - cx, s.y, 1, s.t < 0.3 ? 2 : 1, s.c);
  for (const d of F.drops) R(d.x - cx, d.y - 2, 1, 3, d.c);
  for (const w of F.wisps) { const fx = t => w.x + sin(t * w.s + w.p) * 46 + sin(t * w.s * 2.3 + w.p) * 9, fy = t => w.y + sin(t * w.s * 1.7 + w.p * 2) * 13; const wx = fx(time); if (!on(wx)) continue; const X = round(wx - cx), Y = round(fy(time)), pulse = 0.6 + 0.4 * sin(time * 3 + w.p);
    for (let q = 1; q < 5; q++) R(round(fx(time - q * 0.09) - cx), round(fy(time - q * 0.09)) + q, 1, 1, q < 3 ? AC.f[1] : AC.f[0]); R(X - 1, Y - 1, 3, 3, AC.f[1]); R(X, Y - 2, 1, 5, AC.f[1]); R(X, Y - 1, 1, 2, AC.f[2]); wglow(X, Y, 13, AC.rgb, 0.45 * pulse + 0.2); }
  for (const r of F.rats) { const X = round(r.x - cx), mv = r.p <= 0, s = F.spr.rat[mv ? floor(time * 14) & 1 : 0][r.d > 0 ? 0 : 1]; g.drawImage(s, X - 6, GY - 5); for (let q = 0; q < 5; q++) R(X - r.d * (6 + q), GY - 2 + round(sin(time * 14 + q) * (mv ? 0.9 : 0.4)), 1, 1, WCT[MRAG + 4]); }
  for (const c of F.crows) { if (c.st === 2 || !on(c.x)) continue; const X = round(c.x - cx), Y = round(c.y), fi = c.f > 0 ? 0 : 1;
    if (c.st === 1 || c.st === 3) g.drawImage(F.spr[sin(time * (c.bat ? 26 : 17) + c.p) > 0 ? 'up' : 'dn'][fi], X - 6, Y - 6);
    else if (c.bat) { const K = '#07060c'; R(X - 1, Y, 3, 5, K); R(X - 2, Y + 1, 5, 3, K); R(X - 1, Y + 5, 1, 1, K); R(X + 1, Y + 5, 1, 1, K); R(X - 2, Y + 1, 1, 2, A[4]); R(X + 2, Y + 1, 1, 2, A[5]); if (sin(time * 0.9 + c.p) > 0.3) { R(X - 1, Y + 4, 1, 1, AC.f[1]); R(X + 1, Y + 4, 1, 1, AC.f[1]); } }
    else g.drawImage(F.spr[c.hp <= 0 && hash(floor(time * 1.6 + c.p), c.hx) > 0.78 ? 'peck' : 'sit'][fi], X - 6, Y - 10 - (c.hp > 0 ? round(sin(c.hp / 0.2 * PI) * 3) : 0)); }
}
function drawFrontFx(cx) {
  const F = WF; if (!F || !T) return; if (WHDS.on) return wHdFrontFx(cx); const AC = T.ac; wMechFront(cx);
  if (F.wisp) for (const m of F.mist) { const X = round(m.x - cx); if (X < -260 || X > W + 20) continue; /* the old scaled mist bitmaps are gone: every act has its own fog banks with a lit edge now */ } g.globalAlpha = 1;
  if (WS !== 1 && WS !== 4) { g.globalCompositeOperation = 'source-over'; /* light through the cloud breaks: hard-stepped bands falling down and to the right, the same way as the engine's window light */
  if (WS === 0 || WS === 3) { g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const x = round((((k * 290 + 120 - cx * 0.85) % 1160) + 1160) % 1160 - 340), ph = sin(time * 0.35 + k * 2.1), a = ph > 0.3 ? 0.05 : ph > -0.5 ? 0.035 : 0, w = 22 + k * 7; if (!a || x > W + 20 || x < -200) continue; g.fillStyle = T.glowc + a + ')'; for (let y = -78; y < GY; y += 6) { const o = round(y * 96 / GY / 4) * 4; g.fillRect(x + o, y, w + round(y * 26 / GY / 4) * 4, 6); } g.fillStyle = T.glowc + (a * 0.8) + ')'; for (let y = -78; y < GY; y += 6) { const o = round(y * 96 / GY / 4) * 4; g.fillRect(x + o + 6, y, max(4, (w >> 1) - 2), 6); } } g.globalCompositeOperation = 'source-over'; } }
  const n = WS === 1 ? 16 : WS === 4 ? 46 : 12;
  if (WS > 2) { WLV[WS].motes(cx, n); } else
  for (let k = 0; k < n; k++) { const sp = (WS === 2 ? 6 : 16) + hash(k, 3) * 24, ph = hash(k, 4) * 6.28, x = round((((hash(k, 1) * 997 - cx * 0.9 + sin(time * 0.9 + ph) * 14) % (W + 40)) + W + 40) % (W + 40) - 20), yy = (hash(k, 2) * (H + 30) + time * sp) % (H + 30) - 15, y = round(WS === 1 ? H - yy : yy) - VY;
    if (WS === 0) { const col = k % 3 === 0 ? '#e08a2a' : k % 3 === 1 ? '#8a5a1e' : '#c2561a', tw = floor(time * 5 + ph) % 3; if (tw === 0) R(x, y, 2, 1, col); else if (tw === 1) R(x, y, 1, 2, col); else { R(x, y, 1, 1, col); R(x + 1, y + 1, 1, 1, col); } }
    else if (WS === 1) { if (sin(time * 6 + ph) > -0.4) R(x, y, 1, 1, k % 4 === 0 ? AC.f[1] : k % 2 ? '#ff7a3a' : '#ffd060'); }
    else if (sin(time * 2 + ph) > -0.2) R(x, y, 1, 1, k % 3 === 0 ? AC.f[1] : k % 3 === 1 ? '#96d0e6' : '#f0dcff'); }
  if (typeof lightning !== 'undefined' && lightning > 0 && T.sky === 'storm') { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(170,225,205,${min(1, lightning) * 0.16})`; g.fillRect(0, -VY, W, H); g.globalCompositeOperation = 'source-over'; }
}

/* ---------- the two new places: the drowned plague town (sty 3) and the frozen fortress (sty 4) ----------
   Each is an entry in WLV with its own sky, far, mid and fore layers, its own playfield painter (hall) and motes. */
let WX = null, WPL = null; const WNOPL = [];
const w_obj = (w, h, fn) => { const S = WPB(w, h); fn(S); return S; };
const w_foreFin = (B, m) => { B.lit(); B.f(0, 0, B.w, B.h, (x, y) => { const c = B.g(x, y); return c === m + 2 ? m + 1 : c === m + 1 ? m : c === m + 3 ? m + 3 : c === m + 4 ? m + 4 : -1; }); return B.cv(); };
const w_top = HB => { for (let x = 0; x < L; x++) { let y = -VY; while (y < GY && HB.d[(y + VY) * L + x] < 0) y++; topEdge[x] = y; } };
/* brighten the stone round every brazier by one tone, in a hard-edged pool */
const w_pool = HB => { for (const [lx, ly, r] of T.lights) for (let y = max(-VY, ly - r * 2); y < GY + 2; y++) for (let x = max(0, lx - r * 2); x < min(L, lx + r * 2); x++) { const c = HB.d[(y + VY) * L + x], t = c % WNT, m = c - t; if (c < 0 || t < 1 || t > 3 || (m !== MWALL && m !== MSTONE && m !== MEARTH)) continue; const d = hypot(x - lx, (y - ly) * 1.2); if (d < r * 1.7) HB.d[(y + VY) * L + x] = c + (d < r * 0.8 && t < 3 ? 2 : 1); } };
const w_shroud = (S, x, y, sd) => { S.r(x + 2, y + 2, 19, 4, MRAG + 3); S.r(x + 3, y + 1, 16, 1, MRAG + 4); S.ball(x + 3, y + 3, 2.6, 2.4, MRAG, 2, 5); S.r(x + 19, y + 1, 3, 2, MRAG + 4); S.p(x + 21, y, MRAG + 5); for (const q of [7, 12, 17]) { S.r(x + q, y + 1, 1, 5, MWOOD + 2); S.p(x + q, y + 1, MWOOD + 4); } S.r(x + 2, y + 5, 19, 1, MRAG + 2); if (hash(sd, 7) < 0.5) { S.r(x + 9, y + 3, 3, 2, MBLO + 3); S.p(x + 10, y + 5, MBLO + 2); } };

const WLV = {
  /* ================= the drowned town ================= */
  3: {
    sky() { return wRunG(this.skyG()); },
    *skyG() { const B = WPB(W, H, VY);
      if (wPreT(139)) yield 0; yield* wFS(B, 0, -VY, W, HW, (x, y) => { const mx = round(W * 0.72), my = 14, d = hypot(x - mx, y - my), cl = fbm(x * 0.009 + 5, y * 0.05), c2 = fbm(x * 0.028 + 2, y * 0.12), bar = cl + c2 * 0.3;
        /* a whole sick moon high over the roofs, a bank of cloud across its lower third */
        if (d < 13.5) return y - my > 4 + round(sin(x * 0.5) * 1.5) && y - my < 8 ? MSKYM + 7 : MSKYM + (d > 12.3 ? 9 : hypot(x - mx + 3, y - my + 4) < 2.6 || hypot(x - mx - 5, y - my - 1) < 2 ? 9 : hypot(x - mx + 3, y - my + 3) < 11 ? 11 : 10);
        return MSKYM + clamp(floor((0.14 + 0.58 * ((y + VY) / (215 + VY)) + (cl - 0.5) * 0.8 + (c2 - 0.5) * 0.14 + (d < 30 ? 0.16 : d < 52 ? 0.09 : d < 80 ? 0.04 : 0)) * 10), 0, 9); });
      if (wPreT(140)) yield 0; WSKB = { k: T.key, B }; return B.cv(); },
    far() { return wRunG(this.farG()); },
    *farG() { const w = 560, B = WPB(w, H, VY), h1 = new Float32Array(w).fill(HW), h2 = new Float32Array(w).fill(HW), lit = [];
      if (wPreT(141)) yield 0; const put = (ht, x, y) => { const xi = ((floor(x) % w) + w) % w; if (y < ht[xi]) ht[xi] = y; };
      if (wPreT(142)) yield 0; for (let k = 0; k < 15; k++) { const cx = hash(k, 301) * w, hw = 8 + hash(k, 302) * 13, base = 150 + hash(k, 303) * 24, sp = k % 5 === 0; for (let x = floor(cx - hw); x <= cx + hw; x++) { const q = abs(x - cx) / hw; put(h1, x, base - (1 - q) * hw * (sp ? 3.4 : 1.25)); } if (sp) { put(h1, cx, base - hw * 3.4 - 9); for (let x = cx - 3; x <= cx + 3; x++) put(h1, x, base - hw * 3.4 - 4); } }
      if (wPreT(143)) yield 0; for (let k = 0; k < 20; k++) { const cx = hash(k, 311) * w, hw = 9 + hash(k, 312) * 13, base = 170 + hash(k, 313) * 16; for (let x = floor(cx - hw); x <= cx + hw; x++) { const q = abs(x - cx) / hw; put(h2, x, base - (1 - q) * hw * 1.15); } if (k % 2) for (let x = 0; x < 4; x++) put(h2, cx + hw * 0.45 + x, base - hw * 0.95 - 6); if (hash(k, 314) < 0.6) lit.push([floor(cx + (hash(k, 315) - 0.5) * hw), floor(base + 4 + hash(k, 316) * 8), k]); }
      if (wPreT(144)) yield 0; for (let x = 0; x < w; x++) { h1[x] = floor(min(h1[x], 184)); h2[x] = floor(min(h2[x], 197)); }
      if (wPreT(145)) yield 0; yield* wFS(B, 0, -VY, w, HW, (x, y) => { const xr = (x + 1) % w;
        if (y >= 200) { const rf = y - 200 < (200 - h2[x]) * 0.5; return MGL2 + (hash(floor(x / 9) + y * 7, y) < 0.22 && y % 2 === 0 ? 5 : rf ? 2 : 3); }
        if (y >= h2[x]) return MFARM + (y < h2[xr] || y - h2[x] < 1 ? 3 : y > 190 ? 0 : 1); if (y >= h1[x]) return MFARM + (y < h1[xr] ? 4 : 3) + (y - h1[x] > 30 ? -1 : 0) + 1 - 1; return -1; });
      if (wPreT(146)) yield 0; for (const [lx, ly, k] of lit) if (ly > h2[((lx % w) + w) % w] + 3 && ly < 196) { B.r(lx, ly, 1, 2, MFARM + 5); if (k % 4 === 0) B.r(lx, 201 + (ly - 190), 1, 1, MFARM + 5); }
      if (wPreT(147)) yield 0; return B.cv(); },
    mid() { return wRunG(this.midG()); },
    *midG() { const w = 720, B = WPB(w, H, VY), m = MMIDM, wy = 207;
      /* a humpback bridge of three arches, houses on the far quay, a hoist with a net of the dead, mooring posts */
      if (wPreT(148)) yield 0; for (let x = 40; x < 300; x++) { const q = (x - 170) / 130, top = 168 - round((1 - q * q) * 16); B.r(x, top, 1, 216 - top, m + 3); if (x % 14 === 4) B.r(x, top - 9, 2, 9, m + 3); } B.f(40, 150, 300, 164, (x, y) => { const q = (x - 170) / 130, top = 168 - round((1 - q * q) * 16); return y === top - 9 || y === top - 8 ? m + 3 : -1; });
      if (wPreT(149)) yield 0; for (const [cx, r] of [[92, 30], [170, 36], [248, 30]]) B.f(cx - r, 160, cx + r, 216, (x, y) => ((x - cx) / r) ** 2 + ((y - 214) / (r * 0.9)) ** 2 < 1 ? -2 : -1);
      if (wPreT(150)) yield 0; for (let k = 0; k < 5; k++) { const x0 = 350 + k * 70 + floor(hash(k, 321) * 12), hw = 22 + floor(hash(k, 322) * 12), top = 120 + floor(hash(k, 323) * 34), ln = (hash(k, 324) - 0.5) * 0.12; for (let y = top - hw; y < 216; y++) { const o = round((216 - y) * ln), half = y < top ? max(0, hw - (top - y)) : hw; B.r(x0 + o - half, y, half * 2, 1, m + 3); } B.r(x0 + round((216 - top) * ln) + hw - 8, top - hw * 0.55 - 9, 4, 12, m + 3);
        for (let q = 0; q < 3; q++) if (hash(k, 325 + q) < 0.5) B.r(x0 - hw + 6 + q * ((hw * 2 - 14) >> 1), top + 12 + floor(hash(k, q) * 20), 3, 4, hash(k, 330 + q) < 0.4 ? MGLS + 3 : m + 1); }
      if (wPreT(151)) yield 0; B.r(316, 96, 4, 120, m + 3); B.l(318, 98, 352, 110, m + 3, 3); B.l(318, 126, 340, 104, m + 3, 2); B.r(350, 110, 1, 22, m + 2); B.e(350, 140, 7, 9, m + 3); for (const q of [-4, 0, 4]) B.r(350 + q, 148, 1, 5, m + 3);
      if (wPreT(152)) yield 0; for (let x = 0; x < w; x++) B.r(x, wy + round(sin(x / w * 6.283 * 5) * 0.6), 1, 24, m + 2);
      if (wPreT(153)) yield 0; for (let k = 0; k < 9; k++) { const px = 20 + floor(hash(k, 340) * 680); B.r(px, wy - 10 - (k % 3) * 3, 3, 14, m + 3); B.r(px - 1, wy - 8 - (k % 3) * 3, 5, 1, m + 3); }
      if (wPreT(154)) yield 0; B.lit(); B.f(0, wy + 2, w, 216, (x, y) => hash(floor(x / 11) + y * 3, y) < 0.3 && y % 2 === 1 ? MGL2 + 4 : MGL2 + 2);
      if (wPreT(155)) yield 0; return B.cv(); },
    fore() { return wRunG(this.foreG()); },
    *foreG() { const w = 1400, B = WPB(w, H, VY), m = MDRK;
      if (wPreT(156)) yield 0; for (const tx of [90, 640, 1180]) { for (let y = 60; y < HW; y++) B.row(tx - 7 - (y > HW - 20 ? 3 : 0), tx + 7 + (y > HW - 20 ? 3 : 0), y, m + 2); B.r(tx - 10, 56, 20, 5, m + 2); B.r(tx - 4, 30, 2, 26, m + 2); B.r(tx - 9, 16, 12, 15, m + 2); B.r(tx - 6, 12, 6, 4, m + 2); for (let k = 0; k < 30; k++) B.p(tx + 8 + k, 80 + round(k * k * 0.03), m + 2); }
      /* (the lines of square shrouds that hung across the top are gone: in front of the sky they read as a crenellated bar) */
      if (wPreT(157)) yield 0; for (let fx = 0; fx < w; fx += 5) { const hh = 10 + floor(hash(fx, 351) * 22); if (hash(fx, 352) < 0.55) { B.l(fx, HW, fx + round((hash(fx, 353) - 0.5) * 8), HW - hh, m + 2); if (hh > 22) B.r(fx + round((hash(fx, 353) - 0.5) * 8) - 1, HW - hh - 4, 2, 6, m + 2); } }
      if (wPreT(158)) yield 0; for (let fx = 0; fx < w; fx++) B.r(fx, HW - 4 - round(sin(fx / w * 6.283 * 11) * 1.5 + 1), 1, 8, m + 2);
      if (wPreT(159)) yield 0; return w_foreFin(B, m); },
    /* one leaning timber house, drawn upright in a buffer of its own */
    house(w, st, n) { const roofH = 18 + floor(hash(n, 510) * 16), wt = GY - 44 - (st - 1) * 36, S = WPB(w + 14, GY), X0 = 7, gable = hash(n, 511) < 0.55, lit = [];
      /* the ground storey of stone */
      S.f(X0, GY - 44, X0 + w, GY, (x, y) => { const yy = y - (GY - 44), rw = floor(yy / 8), bx = floor((x - X0 + (rw % 2) * 7) / 14), jx = (x - X0 + (rw % 2) * 7) % 14; if (yy % 8 === 7 || jx === 0) return MSTONE + 1; return MSTONE + 2 + (hash(bx + n * 7, rw) < 0.3 ? 1 : 0) + (yy % 8 === 0 && jx > 1 ? 1 : 0); });
      const dx = X0 + 10 + floor(hash(n, 512) * (w - 40)); S.r(dx - 2, GY - 34, 20, 34, MSTONE + 3); S.r(dx - 2, GY - 34, 20, 1, MSTONE + 5); S.r(dx, GY - 32, 16, 32, MWOOD); for (let q = 0; q < 4; q++) { S.r(dx + 1 + q * 4, GY - 31, 3, 31, MWOOD + (q === 3 ? 3 : 2)); S.p(dx + 1 + q * 4, GY - 31, MWOOD + 4); } S.r(dx, GY - 25, 16, 1, MIRON + 3); S.r(dx, GY - 9, 16, 1, MIRON + 3); S.p(dx + 13, GY - 17, MIRON + 5);
      if (hash(n, 513) < 0.7) { S.r(dx + 7, GY - 23, 2, 12, MBLO + 4); S.r(dx + 3, GY - 20, 10, 2, MBLO + 4); S.p(dx + 7, GY - 10, MBLO + 3); S.p(dx + 8, GY - 9, MBLO + 2); } // the plague cross
      if (hash(n, 514) < 0.45) { S.l(dx - 3, GY - 14, dx + 18, GY - 20, MWOOD + 4, 2); S.l(dx - 3, GY - 27, dx + 18, GY - 24, MWOOD + 3, 2); S.p(dx - 2, GY - 14, MIRON + 5); S.p(dx + 17, GY - 20, MIRON + 5); } // boarded shut
      const cw = dx > X0 + w / 2 ? X0 + 8 : X0 + w - 20; S.r(cw, GY - 14, 12, 8, MSTONE); S.r(cw + 1, GY - 13, 10, 6, MDRK + 1); for (let q = 2; q < 10; q += 3) S.r(cw + q, GY - 13, 1, 6, MIRON + 3);
      /* the storeys above: plaster panels in a timber frame, each storey jutting out over the one below */
      for (let s = 1; s < st; s++) { const y0 = GY - 44 - s * 36, j = s, xa = X0 - j, xb = X0 + w + j, np = max(3, round((xb - xa) / 19)), pw = (xb - xa) / np;
        S.r(xa, y0, xb - xa, 36, MWALL + 3);
        for (let p = 0; p < np; p++) { const px = round(xa + p * pw), pe = round(xa + (p + 1) * pw), tn = hash(n * 5 + p, s) < 0.3 ? 2 : hash(n * 5 + p, s + 9) < 0.4 ? 4 : 3; S.r(px, y0, pe - px, 36, MWALL + tn);
          for (let q = 0; q < 5; q++) { const sx = px + 2 + floor(hash(p * 3 + q, n + s) * (pe - px - 4)), sl = 3 + floor(hash(q, p + n) * 12); if (hash(q + p, n * 3 + s) < 0.45) S.r(sx, y0 + 4, 1, sl, MWALL + tn - 1); }
          const kind = hash(n * 3 + p, s * 7), brace = (p === 0 || p === np - 1) && kind > 0.4;
          if (brace) S.l(p === 0 ? px + 2 : pe - 3, y0 + 33, p === 0 ? pe - 2 : px + 2, y0 + 5, MWOOD + 2, 2);
          else if (kind < 0.62 && pe - px > 12) { const wx = px + ((pe - px - 9) >> 1), wy = y0 + 10, on = hash(n * 11 + p, s * 13) < 0.2; if (!on && kind >= 0.3) (S.sw || (S.sw = [])).push([wx, wy]); S.r(wx - 1, wy - 1, 11, 15, MWOOD + 1); S.r(wx, wy, 9, 13, on ? MGLS + 3 : MDRK + 1); if (on) { S.r(wx + 1, wy + 1, 7, 5, MGLS + 4); lit.push([wx + 4, wy + 6]); } else { S.p(wx + 6, wy + 2, MSTONE + 4); S.p(wx + 7, wy + 3, MSTONE + 3); }
            S.r(wx + 4, wy, 1, 13, MWOOD + 1); S.r(wx, wy + 6, 9, 1, MWOOD + 1); S.r(wx - 2, wy + 13, 13, 2, MWOOD + 3); S.r(wx - 2, wy + 13, 13, 1, MWOOD + 5);
            if (kind < 0.2) { S.r(wx - 5, wy - 1, 4, 15, MWOOD + 3); S.r(wx - 5, wy - 1, 1, 15, MWOOD + 2); S.r(wx - 5, wy + 4, 4, 1, MWOOD + 1); } else if (kind < 0.3) { S.l(wx - 1, wy + 3, wx + 9, wy + 9, MWOOD + 4, 2); S.l(wx - 1, wy + 11, wx + 9, wy + 5, MWOOD + 3, 2); } }
          S.r(px, y0, 2, 36, MWOOD + 2); S.p(px + 1, y0 + 2, MWOOD + 4); }
        S.r(xb - 2, y0, 2, 36, MWOOD + 3); S.r(xa, y0 + 33, xb - xa, 3, MWOOD + 2); S.r(xa, y0 + 33, xb - xa, 1, MWOOD + 4); S.r(xa, y0, xb - xa, 2, MWOOD + 2);
        for (let x = xa + 2; x < xb - 1; x += 6) { S.r(x, y0 + 36, 3, 2, MWOOD + 3); S.p(x + 2, y0 + 36, MWOOD + 5); } S.r(xa + 1, y0 + 38, xb - xa - 2, 1, s === 1 ? MSTONE : MWALL + 1); }
      /* the roof: tiles in courses, a gable to the street or a long slope with a dormer, and a chimney */
      const j = st - 1, xa = X0 - j - 3, xb = X0 + w + j + 3, mid = (xa + xb) >> 1, tile = (x, y) => { const rw = floor(y / 3), o = (x + (rw % 2) * 2) % 4; return MRAG + (y % 3 === 2 ? 1 : o === 0 ? 2 : 3 + (hash(floor((x + (rw % 2) * 2) / 4) + n, rw) < 0.2 ? -1 : 0)); };
      if (gable) { const hh = min(wt - 4, round((xb - xa) * 0.42)); for (let y = 0; y < hh; y++) { const half = round((xb - xa) / 2 * (y + 1) / hh), yy = wt - hh + y; for (let x = mid - half; x < mid + half; x++) S.p(x, yy, x - (mid - half) < 3 || mid + half - x <= 3 ? MWOOD + (x > mid ? 4 : 2) : y > hh - 3 ? MWOOD + 2 : MWALL + (x > mid ? 3 : 2)); }
        S.l(mid, wt - hh + 8, mid, wt - 3, MWOOD + 2, 2); S.l(mid - round((xb - xa) * 0.2), wt - 3, mid, wt - hh * 0.55, MWOOD + 2, 2); S.l(mid + round((xb - xa) * 0.2), wt - 3, mid, wt - hh * 0.55, MWOOD + 3, 2); S.e(mid, wt - hh * 0.3, 3, 3, MDRK + 1); S.p(mid + 1, wt - hh * 0.3 - 2, MSTONE + 4); S.r(mid - 1, wt - hh - 6, 2, 7, MIRON + 3); S.r(mid - 3, wt - hh - 4, 6, 1, MIRON + 3); }
      else { for (let y = 0; y < roofH; y++) { const ins = round((roofH - y) * 0.35), yy = wt - roofH + y; for (let x = xa + ins; x < xb - ins; x++) S.p(x, yy, y === 0 ? MRAG + 4 : tile(x, y)); } const dxx = xa + 12 + floor(hash(n, 515) * (xb - xa - 40)); S.r(dxx, wt - 15, 14, 13, MWALL + 3); S.r(dxx + 3, wt - 12, 8, 8, MDRK + 1); S.r(dxx + 6, wt - 12, 1, 8, MWOOD + 2); for (let q = 0; q < 6; q++) S.r(dxx - 2 + q, wt - 16 - q, 18 - q * 2, 1, MRAG + (q ? 3 : 4)); }
      { const cx2 = xa + 8 + floor(hash(n, 516) * (xb - xa - 24)), ct = wt - (gable ? round((xb - xa) * 0.42 * (1 - abs(cx2 + 4 - mid) / ((xb - xa) / 2))) : roofH) - 10; S.r(cx2, ct, 8, 14, MSTONE + 2); S.r(cx2 + 5, ct, 3, 14, MSTONE + 3); S.r(cx2 - 1, ct, 10, 2, MSTONE + 4); S.r(cx2 + 2, ct - 3, 4, 3, MSTONE + 2); S.r(cx2, ct + 5, 8, 1, MSTONE + 1); S.ch = [cx2 + 4, ct - 3]; }
      S.lit(); S.edge();
      /* the high-water mark: algae up the stone, ragged at the top, weed below the sills */
      for (let x = X0; x < X0 + w; x++) { const hh = 7 + floor(fbm(x * 0.09 + n, 3) * 12); for (let y = 0; y < hh; y++) { const c = S.g(x, GY - 1 - y); if (c >= MSTONE && c < MSTONE + 6) S.p(x, GY - 1 - y, MMOSS + (y === hh - 1 ? 4 : hash(x, y + n) < 0.3 ? 3 : 2)); } }
      S.lw = lit; S.wt = wt; return S; },
    hall(C) { return wRunG(this.hallG(C)); },
    *hallG(C) { const { HB, F, spots } = C, me = WLV[3], put = (S, x, y) => HB.put(S.edge ? S : S, x, y);
      /* the quay: a kerb, then cobbles in offset courses, darker toward the front */
      if (wPreT(160)) yield 0; { const SEC = wSec('plague'); yield* wFS(HB, 0, GY, L, HW, (x, y) => SEC(x, y - GY)); }
      /* the street front: leaning houses, and between some of them an alley down to the water behind a low parapet */
      if (wPreT(161)) yield 0; let x = -30, n = 0; const gaps = [], fronts = [];
      while (x < L) { if (wPreT(WPLN)) yield 0; const w = 84 + floor(hash(n, 501) * 58), st = 2 + floor(hash(n, 502) * 2.6), gap = n > 0 && hash(n, 503) < 0.45 ? 30 + floor(hash(n, 504) * 22) : 0, ln = (hash(n, 505) - 0.5) * 0.075, S = me.house(w, st, n); HB.put(S, x - 7, 0, false, ln); fronts.push([x, w, st, S.wt, ln]); { const tx = (lx, ly) => x - 7 + lx + round(ln * (GY - ly)); (F.chim || (F.chim = [])).push([tx(S.ch[0], S.ch[1]), S.ch[1]]); for (const [wx, wy] of S.sw || []) (F.shut || (F.shut = [])).push([tx(wx, wy), wy]); if (n % 2 === 0 && w > 96) (F.signs || (F.signs = [])).push([tx(w - 12, GY - 42), GY - 43, n]); }
        for (const [lx, ly] of S.lw) { const gx = x - 7 + lx + round(ln * (GY - ly)); F.gl.push({ x: gx, y: ly, r: 15, a: 0.3, k: 0 }); spots.push([gx, ly, 12, 1]); ACC.push([gx, ly, 12, 0.5]); }
        x += w; if (gap) { gaps.push([x, gap, n]); for (let px = x - 2; px < x + gap + 2; px++) { const yy = 184 + (hash(px >> 4, 6) < 0.3 ? 1 : 0); HB.r(px, yy, 1, GY - yy, MSTONE + ((px >> 3) % 2 ? 3 : 2)); HB.p(px, yy, MSTONE + 5); HB.p(px, yy + 1, MSTONE + 4); HB.p(px, yy + 8, MSTONE + 1); if (px % 8 === 0) HB.r(px, yy + 2, 1, 6, MSTONE + 1); if (hash(px, 507) < 0.3) HB.r(px, GY - 1 - floor(hash(px, 508) * 9), 1, 9, MMOSS + 2 + (px % 2)); } x += gap; } n++; }
      if (wPreT(162)) yield 0; F.gaps = gaps;
      /* in the alleys: a beam with a hanged body, or a line of shrouds strung across */
      if (wPreT(163)) yield 0; for (const [gx, gw, k] of gaps) { if (gx < 120 || gx > L - 120) continue; const cx = gx + (gw >> 1);
        if (k % 2) { HB.r(gx - 4, 74, gw + 8, 3, MWOOD + 3); HB.r(gx - 4, 74, gw + 8, 1, MWOOD + 5); HB.r(gx - 4, 77, gw + 8, 1, MWOOD + 1); const len = 34 + floor(hash(k, 520) * 26), h = mkHang(k % 4 === 1 ? 'hanged' : 'skel', len, k * 7 + 3, {}); F.cages.push({ x: cx, y0: 77, len, kind: 'hanged', s: h.s, px: h.px, fl: h.fl, ph: hash(cx, 9) * 6, sp: 1 + hash(cx, 10) * 0.6, amp: 0.05 + hash(cx, 11) * 0.04, kick: 0 }); }
        else { for (let px = gx - 3; px < gx + gw + 3; px++) { const q = (px - gx + 3) / (gw + 6), y = 96 + round(sin(q * PI) * 6); HB.p(px, y, MWOOD + 4); } for (let q = 0; q < 2; q++) { const sx = gx + 4 + q * ((gw - 8) >> 1), sw = 9 + (k % 3) * 2, sh = 22 + floor(hash(k, 521 + q) * 14), y0 = 99 + round(sin((sx - gx + 3 + sw / 2) / (gw + 6) * PI) * 6); for (let yy = 0; yy < sh; yy++) for (let xx = 0; xx < sw; xx++) if (!(yy > sh - 5 && hash(xx + k, yy) < 0.45)) HB.p(sx + xx, y0 + yy, MRAG + (xx === 0 ? 2 : xx > sw - 3 ? 4 : hash(xx >> 1, k + q) < 0.3 ? 2 : 3)); HB.r(sx + 2, y0 + 8, sw - 4, 3, MBLO + 2); HB.r(sx + 3, y0 + 11, 1, 5, MBLO + 2); } }
        HB.r(cx - 3, 190, 6, 1, MIRON + 2); HB.r(cx - 2, 191, 1, 4, MIRON + 3); HB.r(cx + 1, 191, 1, 4, MIRON + 4); HB.r(cx - 1, 195, 2, 1, MIRON + 3); }
      /* lanterns on brackets along the fronts, burning sulphur against the miasma */
      if (wPreT(164)) yield 0; for (let lx = 150; lx < L - 120; lx += 168 + floor(hash(lx, 530) * 40)) { if (T.lights.some(l => abs(l[0] - lx) < 60) || gaps.some(g => lx > g[0] - 12 && lx < g[0] + g[1] + 12)) continue; HB.r(lx - 9, 138, 10, 1, MIRON + 3); HB.l(lx - 9, 146, lx - 2, 139, MIRON + 2); F.sc.push({ x: lx, y: 149, lan: 1, px: 4, py: 138, spr: w_obj(9, 14, S => { S.r(4, 0, 1, 4, MIRON + 2); S.r(1, 4, 7, 1, MIRON + 4); S.r(1, 5, 1, 7, MIRON + 2); S.r(7, 5, 1, 7, MIRON + 4); S.r(1, 12, 7, 1, MIRON + 2); S.r(2, 5, 5, 7, MGLS + 1); }).cv() }); ACC.push([lx, 146, 30, 0.75]); }
      /* --- signature pieces --- */
      /* the dead-cart: tipped on a broken wheel, its load of shrouded bodies sliding off */
      if (wPreT(165)) yield 0; HB.put(w_obj(62, 36, S => { for (let a = 0; a < 6.3; a += 0.05) { S.p(16 + cos(a) * 9, 25 + sin(a) * 9, MWOOD + (sin(a) < 0 ? 4 : 2)); S.p(16 + cos(a) * 8, 25 + sin(a) * 8, MWOOD + 2); } for (let a = 0; a < 3.1; a += 0.52) S.l(16 - cos(a) * 8, 25 - sin(a) * 8, 16 + cos(a) * 8, 25 + sin(a) * 8, MWOOD + 3); S.e(16, 25, 2, 2, MIRON + 4);
        for (let q = 0; q < 44; q++) { const y = 20 - round(q * 0.16); S.r(8 + q, y, 1, 4, MWOOD + (q % 9 === 0 ? 1 : 3)); S.p(8 + q, y, MWOOD + 5); } S.l(8, 12, 8, 20, MWOOD + 3, 2); S.l(50, 6, 50, 14, MWOOD + 4, 2); S.l(8, 13, 50, 7, MWOOD + 2); S.l(50, 14, 61, 33, MWOOD + 3, 2); S.l(40, 17, 46, 34, MWOOD + 2, 2);
        w_shroud(S, 12, 12, 1); w_shroud(S, 24, 8, 2); w_shroud(S, 16, 5, 3); S.r(36, 14, 2, 7, MFLESH + 3); S.r(36, 21, 3, 2, MFLESH + 4); S.r(30, 28, 22, 6, -1); w_shroud(S, 30, 29, 4); S.lit(); S.edge(); }), 398, GY - 35);
      /* the plague bell on its frame: they rang it until the rope rotted */
      if (wPreT(166)) yield 0; HB.put(w_obj(50, 64, S => { for (const px of [6, 40]) { S.cyl(px, 8, 4, 56, MWOOD); S.l(px + 2, 40, px + (px < 20 ? 12 : -10), 62, MWOOD + 2, 2); } S.r(2, 4, 46, 5, MWOOD + 3); S.r(2, 4, 46, 1, MWOOD + 5); S.r(2, 8, 46, 1, MWOOD + 1); S.r(1, 2, 48, 2, MRAG + 3); S.r(22, 9, 6, 3, MIRON + 3);
        for (let y = 0; y < 17; y++) { const hw = y < 3 ? 4 + y : y < 13 ? 7 + (y - 3) * 0.25 : 9.5 + (y - 13) * 1.2; for (let xx = round(25 - hw); xx < round(25 + hw); xx++) S.p(xx, 12 + y, MGOLDM + (xx - 25 > hw * 0.3 ? 4 : xx - 25 < -hw * 0.5 ? 1 : y === 13 ? 2 : 3)); } S.r(29, 15, 1, 8, MGOLDM + 5); S.r(13, 28, 24, 1, MGOLDM + 2); S.r(24, 29, 3, 4, MIRON + 3); S.p(25, 33, MIRON + 5); w_rope(S, 25, 34, 41); S.p(24, 41, MWOOD + 3); S.p(26, 42, MWOOD + 2);
        for (let a = 0; a < 6.3; a += 0.2) S.p(30 + cos(a) * 6, 60 + sin(a) * 2, MWOOD + (sin(a) < 0 ? 4 : 2)); S.l(34, 60, 44, 62, MWOOD + 3); S.lit(8, 0, 40, 30); S.edge(); }), 975, GY - 63);
      /* the sluice: a stone arch, the great gate of oak and iron, the wheel that nobody turned */
      /* the sluice house (round 20): two buttress piers, a jettied timber loft with the windlass drum in its open bay, a steep roof: the tallest thing in the lower town */
      if (wPreT(167)) yield 0; HB.put(w_obj(116, 172, S => { const tim = (x, y, w, h) => { S.r(x, y, w, h, MWOOD + 2); if (w > h) { S.r(x, y, w, 1, MWOOD + 4); S.r(x, y + h - 1, w, 1, MWOOD); } else { S.r(x, y, 1, h, MWOOD + 4); S.r(x + w - 1, y, 1, h, MWOOD); } };
          for (const px of [0, 100]) { S.f(px, 50, px + 16, 172, (x, y) => { const rw = floor(y / 9), q = x - px, jx = (q + (rw % 2) * 5) % 10; return y % 9 === 8 || jx === 0 ? MSTONE + 1 : MSTONE + (q < 3 ? 4 : q > 12 ? 2 : 3); }); S.r(px - 0, 46, 16, 4, MSTONE + 4); S.r(px, 46, 16, 1, MSTONE + 5); S.r(px, 49, 16, 1, MSTONE + 1); S.r(px + 2, 42, 12, 4, MSTONE + 3); S.r(px + 2, 42, 12, 1, MSTONE + 5); for (let y = 70; y < 170; y += 36) { S.r(px, y, 16, 2, MSTONE + 4); S.r(px, y + 2, 16, 1, MSTONE + 1); } }
          /* the loft: plaster between oak posts, a rail, braces; the middle bay stands open on the dark */
          S.f(10, 26, 106, 64, (x, y) => MBONE + ((x * 7 + y * 3) % 11 === 0 ? 2 : hash(x >> 2, (y >> 2) + 70) < 0.3 ? 2 : 3)); S.f(40, 30, 76, 62, (x, y) => MDRK + (y > 56 ? 1 : 0));
          for (const px of [10, 37, 76, 103]) tim(px, 26, 3, 38); tim(10, 26, 96, 3); tim(10, 43, 30, 2); tim(76, 43, 30, 2); S.l(14, 62, 35, 46, MWOOD + 2, 2); S.l(102, 62, 81, 46, MWOOD + 2, 2); S.r(20, 31, 9, 9, MDRK + 1); S.r(24, 31, 1, 9, MWOOD + 3); S.r(20, 35, 9, 1, MWOOD + 3); S.r(87, 31, 9, 9, MDRK + 1); S.r(91, 31, 1, 9, MWOOD + 3); S.r(87, 35, 9, 1, MWOOD + 3);
          /* the windlass: an oak drum on iron trunnions, chain wound on it and dropping to the gate, a spoked hand wheel green with verdigris */
          S.r(42, 42, 32, 10, MWOOD + 3); S.r(42, 42, 32, 2, MWOOD + 5); S.r(42, 50, 32, 2, MWOOD + 1); for (let x = 46; x < 72; x += 4) { S.r(x, 42, 2, 10, MIRON + 3); S.p(x, 43, MIRON + 5); } S.r(40, 44, 2, 6, MIRON + 4); S.r(74, 44, 2, 6, MIRON + 2);
          for (let a = 0; a < 6.3; a += 0.05) { const lt = sin(a) - cos(a) < 0; S.p(58 + cos(a) * 13, 46 + sin(a) * 13, MMOSS + (lt ? 5 : 2)); S.p(58 + cos(a) * 12, 46 + sin(a) * 12, MMOSS + (lt ? 4 : 1)); } for (let a = 0.3; a < 3.2; a += 0.785) S.l(58 - cos(a) * 12, 46 - sin(a) * 12, 58 + cos(a) * 12, 46 + sin(a) * 12, MMOSS + 3); S.e(58, 46, 2.5, 2.5, MIRON + 5); S.p(58, 46, MIRON + 2);
          w_chain(S, 47, 52, 70); w_chain(S, 69, 52, 70);
          /* the jetty beam with its joist ends, and the roof: shingle courses, a lit ridge, an iron finial */
          tim(6, 64, 104, 5); for (let x = 10; x < 108; x += 9) { S.r(x, 66, 3, 3, MWOOD + 1); S.p(x, 66, MWOOD + 3); }
          for (let y = 0; y < 24; y++) { const hw = round(14 + y * 2); for (let x = 58 - hw; x < 58 + hw; x++) S.p(x, 2 + y, y === 0 ? MWOOD + 5 : y % 4 === 3 ? MWOOD : MWOOD + ((x + (y >> 2) * 3) % 6 === 0 ? 1 : x < 58 - hw + 4 ? 4 : x > 58 + hw - 6 ? 1 : (y >> 2) % 2 ? 3 : 2)); } S.r(4, 25, 108, 2, MWOOD + 1); S.r(4, 25, 108, 1, MWOOD + 4);
          S.r(57, 0, 2, 3, MIRON + 4); S.lit(0, 0, 116, 60); S.edge(); }), 1280, GY - 171);
      if (wPreT(168)) yield 0; { const sx = 1296; HB.put(w_obj(84, 104, S => { S.f(0, 0, 84, 104, (x, y) => { const a = abs(x - 42), arch = y < 30 ? hypot(a, (30 - y) * 1.1) < 40 : a < 40; if (!arch) return -1; const inn = y < 34 ? hypot(a, (34 - y) * 1.1) < 28 : a < 28; if (!inn) { const rw = floor(y / 9), jx = (x + (rw % 2) * 7) % 14; return y % 9 === 8 || jx === 0 ? MSTONE + 1 : MSTONE + 2 + (hash(floor((x + (rw % 2) * 7) / 14), rw + 60) < 0.35 ? 1 : 0); }
            const pl = (x - 14) % 8; return y > 96 - (hash(x >> 2, 61) < 0.4 ? 3 : 0) ? MMOSS + 2 : pl === 0 ? MWOOD : MWOOD + 2 + (hash((x - 14) >> 3, 62) < 0.4 ? 1 : 0); });
          for (const y of [26, 52, 78]) { S.r(15, y, 54, 3, MIRON + 3); S.r(15, y, 54, 1, MIRON + 5); S.r(15, y + 3, 54, 1, MIRON + 1); for (let q = 18; q < 68; q += 8) S.p(q, y + 1, MIRON + 5); }
          for (let a = 0; a < 6.3; a += 0.04) { S.p(42 + cos(a) * 11, 44 + sin(a) * 11, MIRON + (sin(a) - cos(a) < 0 ? 5 : 2)); S.p(42 + cos(a) * 10, 44 + sin(a) * 10, MIRON + 3); } for (let a = 0; a < 3.1; a += 0.785) S.l(42 - cos(a) * 10, 44 - sin(a) * 10, 42 + cos(a) * 10, 44 + sin(a) * 10, MIRON + 3); S.e(42, 44, 2.5, 2.5, MIRON + 5); w_chain(S, 54, 46, 96);
          S.r(34, 8, 16, 9, MSTONE + 3); S.r(34, 8, 16, 1, MSTONE + 5); S.r(39, 10, 2, 5, MSTONE + 1); S.r(43, 10, 2, 5, MSTONE + 1); S.r(37, 12, 10, 1, MSTONE + 1);
          for (const q of [20, 31, 47, 60]) { const ln = 20 + floor(hash(q, 63) * 40); S.r(q, 100 - ln, 1, ln, MGL2 + 4); S.r(q + 1, 100 - ln + 2, 1, ln - 4, MGL2 + 5); S.r(q - 1, 97, 4, 2, MGL2 + 5); } S.lit(0, 0, 84, 30); S.edge(); }), sx, GY - 103);
        for (const q of [20, 31, 47, 60]) F.drips.push({ x: sx + q, y: GY - 6, c: WCT[MGL2 + 5], lo: 0.2, hi: 0.7, t: rnd(0, 1), ye: GY }); }
      /* coffins stacked for a burial that never came, and a pit of lime */
      if (wPreT(169)) yield 0; HB.put(w_obj(60, 34, S => { const cof = (x, y, t) => { S.r(x, y, 26, 7, MWOOD + t); S.r(x, y, 26, 1, MWOOD + 5); S.r(x, y + 6, 26, 1, MWOOD + 1); S.r(x + 22, y + 1, 4, 5, MWOOD + t + 1); S.r(x + 6, y + 1, 1, 5, MWOOD + 1); S.r(x + 10, y + 2, 1, 4, MBLO + 3); S.r(x + 8, y + 3, 5, 1, MBLO + 3); }; cof(2, 26, 2); cof(30, 26, 3); cof(16, 19, 3); cof(8, 12, 2); S.l(34, 12, 56, 25, MWOOD + 3, 3); S.r(40, 10, 9, 3, MRAG + 3); S.r(38, 13, 3, 6, MFLESH + 3); S.lit(); S.edge(); }), 1546, GY - 33);
      if (wPreT(170)) yield 0; for (let px = 1620; px < 1670; px++) { const d = abs(px - 1645) / 25, hh = round((1 - d * d) * 3); HB.r(px, GY - hh, 1, hh + 2, MBONE + (px > 1650 ? 4 : 3)); if (hash(px, 70) < 0.2) HB.p(px, GY - hh, MBONE + 5); } w_skull(HB, 1636, GY - 8, 7); HB.r(1650, GY - 5, 6, 2, MFLESH + 3);
      /* the dead laid out along the fronts, puddles, weed, a few skulls washed up against the kerb */
      if (wPreT(171)) yield 0; for (let k = 0; k < L / 150; k++) { const px = 90 + floor(hash(k, 540) * (L - 220)); if (abs(px - 420) < 60 || abs(px - 1000) < 50 || abs(px - 1338) < 70 || abs(px - 1590) < 90 || T.lights.some(l => abs(l[0] - px) < 30) || px > L - 120) continue; HB.put(w_obj(26, 9, S => { w_shroud(S, 1, 1, k); S.edge(); }), px, GY - 7); if (k % 3 === 0) HB.put(w_obj(26, 9, S => { w_shroud(S, 1, 1, k + 50); S.edge(); }), px + 6, GY - 12); }
      /* (round 31: the pale lenses that floated in the band under the street are gone) */
      if (wPreT(172)) yield 0; for (let k = 0; k < L / 90; k++) { const px = 40 + floor(hash(k, 560) * (L - 90)); if (k % 2 === 0) for (let q = 0; q < 4; q++) HB.l(px + q * 2, GY + 1, px + q * 2 + round((hash(k, q) - 0.5) * 6), GY - 3 - floor(hash(q, k) * 6), MMOSS + 2 + (q % 2)); }
      if (wPreT(173)) yield 0; w_pool(HB); wGateFires(HB, F); w_top(HB);
      if (wPreT(174)) yield 0; for (const [fx, fw, st, wt] of fronts) if (st === 2 && fx > 200 && fx < L - 200) C.perch.push([fx + (fw >> 1) + 9, 188]); },
    live(F) { F.wisps.length = 2; },
    motes(cx, n) { const AC = T.ac; for (let k = 0; k < n + 6; k++) { const sp = 5 + hash(k, 3) * 12, ph = hash(k, 4) * 6.28, x = round((((hash(k, 1) * 997 - cx * 0.9 + sin(time * 0.7 + ph) * 18) % (W + 40)) + W + 40) % (W + 40) - 20), y = round(H - ((hash(k, 2) * (H + 30) + time * sp) % (H + 30)) + sin(time * 1.3 + ph) * 5) - VY;
        if (k % 3 === 0) { if (sin(time * 2.2 + ph) > 0.1) R(x, y, 1, 1, AC.f[1]); } else R(x, y, 1, 1, k % 3 === 1 ? '#6c7228' : '#aaa846'); }
      /* flies over the dead-cart and the coffins */
      for (const fx of [428, 1576]) { const X = fx - cx; if (X < -30 || X > W + 30) continue; for (let k = 0; k < 7; k++) R(round(X + sin(time * (3 + k * 0.7) + k * 2) * (10 + k * 2)), round(GY - 30 + cos(time * (4.1 + k * 0.5) + k) * 9 - k), 1, 1, '#0a0c05'); } },
    boat() { return null; }
  },
  /* ================= the frozen fortress (first pass) ================= */
  4: {
    sky() { return wRunG(this.skyG()); },
    *skyG() { const B = WPB(W, H, VY);
      if (wPreT(175)) yield 0; yield* wFS(B, 0, -VY, W, HW, (x, y) => { const mx = round(W * 0.66), my = 18, d = hypot(x - mx, y - my), cl = fbm(x * 0.008 + 11 + y * 0.004, y * 0.04), c2 = fbm(x * 0.03 + 4, y * 0.1), bar = cl + c2 * 0.35;
        /* the moon: a whole round disc, lit from the upper right, with its seas; kept clear of the hero bars in the top corners */
        if (d < 13.5) return MSKYM + (d > 12.2 ? 9 : hypot(x - mx + 4, y - my + 3) < 3.2 || hypot(x - mx - 4, y - my - 5) < 2.4 || hypot(x - mx + 6, y - my - 6) < 1.8 || hypot(x - mx - 6, y - my + 5) < 1.4 ? 9 : hypot(x - mx - 4, y - my + 4) < 11.5 ? 11 : 10); if (y < 120 && bar < 0.5 && hash(x * 1.7, y * 0.9) > 0.9965) return MSKYM + (hash(x, y) < 0.3 ? 10 : 8);
        const up = fbm(x * 0.006 + 40, y * 0.05 + 7), v = 0.2 + 0.42 * ((y + VY) / (215 + VY)) + (cl - 0.5) * 1.15 + (c2 - 0.5) * 0.2 + (y < 40 ? (up - 0.5) * 0.5 * min(1, (40 - y) / 50) : 0) + (d < 26 ? 0.2 : d < 48 ? 0.1 : d < 84 ? 0.04 : 0);
        return MSKYM + clamp(floor(v * 10), 0, 9); });
      if (wPreT(176)) yield 0; WSKB = { k: T.key, B }; return B.cv(); },
    far() { return wRunG(this.farG()); },
    *farG() { const w = 560, B = WPB(w, H, VY), r1 = new Float32Array(w), r2 = new Float32Array(w), per = (x, f, s) => sin(x / w * 6.283 * f + s);
      if (wPreT(177)) yield 0; for (let x = 0; x < w; x++) { r1[x] = floor(116 + per(x, 1, 0.5) * 26 + per(x, 3, 2) * 16 + abs(per(x, 7, 1)) * 12 + abs(per(x, 17, 3)) * 5); r2[x] = floor(160 + per(x, 2, 4) * 16 + abs(per(x, 5, 0)) * 14 + abs(per(x, 13, 2)) * 5); }
      if (wPreT(178)) yield 0; yield* wFS(B, 0, -VY, w, HW, (x, y) => { const xr = (x + 1) % w, xl = (x + w - 1) % w;
        if (y >= r2[x]) { const dd = y - r2[x], sun = r2[xr] > r2[x] || (r2[xr] === r2[x] && r2[xl] > r2[x]); return dd < 5 + (hash(x >> 1, 400) * 5) ? MFARM + (sun ? 4 : 3) : MFARM + (sun && dd < 16 ? 2 : 1); }
        if (y >= r1[x]) { const dd = y - r1[x], sun = r1[xr] > r1[x]; return dd < 7 + hash(x >> 1, 401) * 7 ? (sun ? MSKYM + 9 : MFARM + 4) : MFARM + (sun ? 3 : 2); } return -1; });
      if (wPreT(179)) yield 0; WBFAR = [0, 1, 2].map(k => { let bx = 0, m = 999; for (let x = k * 186 + 20; x < k * 186 + 166; x++) if (r1[x] < m) { m = r1[x]; bx = x; } return [bx, m]; }); WBTOW = []; for (const tx of [130, 410]) { const by = r2[tx]; WBTOW.push([tx, by - 22]); B.r(tx - 4, by - 16, 8, 18, MFARM + 1); B.r(tx - 5, by - 18, 2, 3, MFARM + 1); B.r(tx - 1, by - 18, 2, 3, MFARM + 1); B.r(tx + 3, by - 18, 2, 3, MFARM + 1); B.r(tx - 1, by - 22, 2, 3, MFARM + 5); B.p(tx, by - 23, MFARM + 5); } // watch towers with their beacons lit
      if (wPreT(180)) yield 0; return B.cv(); },
    mid() { return wRunG(this.midG()); },
    *midG() { const w = 720, B = WPB(w, H, VY), m = MMIDM;
      if (wPreT(181)) yield 0; for (let x = 0; x < w; x++) { const top = 176 + (floor(x / 9) % 2 ? 0 : 7); B.r(x, top, 1, 40, m + 3); }
      if (wPreT(182)) yield 0; for (const [tx, tw, th, cone] of [[110, 40, 92, 1], [330, 54, 120, 0], [560, 36, 80, 1], [660, 30, 60, 0]]) { const top = 216 - th; B.r(tx, top, tw, th, m + 3); B.r(tx - 3, top - 6, tw + 6, 7, m + 3); if (cone) for (let y = 0; y < tw * 0.9; y++) B.row(tx - 4 + y * 0.56, tx + tw + 4 - y * 0.56, top - 7 - y, m + 3); else for (let q = tx - 3; q < tx + tw + 3; q += 8) B.r(q, top - 12, 5, 6, m + 3);
        B.r(tx + (tw >> 1) - 1, top + 16, 2, 9, m + 1); B.r(tx + (tw >> 1) - 1, top + 50, 2, 9, m + 1); if (!cone) { B.r(tx + (tw >> 1), top - 40, 1, 30, m + 3); for (let y = 0; y < 14; y++) B.r(tx + (tw >> 1) + 1, top - 39 + y, 12 - (y >> 1) + (y % 3 === 0 ? 2 : 0), 1, m + 3); } }
      if (wPreT(183)) yield 0; B.l(214, 180, 262, 118, m + 3, 3); B.l(226, 180, 240, 146, m + 3, 2); B.l(252, 180, 240, 146, m + 3, 2); B.r(259, 118, 1, 22, m + 2); B.r(255, 140, 9, 7, m + 3); // a trebuchet, its arm frozen at the top of the throw
      if (wPreT(184)) yield 0; B.lit(); B.f(0, -VY, w, HW, (x, y) => { const c = B.g(x, y); return c === m + 3 && y % 9 === 4 && B.g(x, y - 1) === m + 3 ? m + 2 : -1; });
      if (wPreT(185)) yield 0; yield* wFS(B, 0, -VY, w, HW, (x, y) => { const c = B.g(x, y); return c >= 0 && B.g(x, y - 1) < 0 && hash(x >> 1, 410) < 0.8 ? MGL2 + 2 : -1; }); // snow on every ledge
      if (wPreT(186)) yield 0; return B.cv(); },
    fore() { return wRunG(this.foreG()); },
    *foreG() { const w = 1400, B = WPB(w, H, VY), m = MDRK;
      if (wPreT(187)) yield 0; for (let x = 0; x < w; x++) { const up = floor(x / 34) % 2 === 0; B.r(x, HW - (up ? 34 : 12), 1, 40, m + 2); }
      if (wPreT(188)) yield 0; for (const tx of [150, 760, 1210]) { B.r(tx, 20, 3, HW, m + 2); for (let y = 0; y < 44; y++) B.row(tx + 3, tx + 3 + 30 - (y >> 1) + (y % 5 === 0 ? 3 : 0), 24 + y, m + 2); B.r(tx - 2, 14, 7, 6, m + 2); }
      if (wPreT(189)) yield 0; for (let k = 0; k < 16; k++) { const fx = floor(hash(k, 420) * w), len = 10 + floor(hash(k, 421) * 34); for (let y = 0; y < len; y++) { const wd = Math.ceil((len - y) / len * 3); B.r(fx - wd, y - VY, wd * 2, 1, m + 2); } }
      if (wPreT(190)) yield 0; return w_foreFin(B, m); },
    hall(C) { return wRunG(this.hallG(C)); },
    *hallG(C) { const { HB, F } = C, TW = [150, 760, 1380], inT = x => TW.some(t => x >= t && x < t + 150);
      /* the wall-walk: flagstones under trodden snow */
      if (wPreT(191)) yield 0; { const SEC = wSec('fortress'); yield* wFS(HB, 0, GY, L, HW, (x, y) => SEC(x, y - GY)); }
      /* the parapet with its merlons; between the towers the storm and the mountains show over it */
      if (wPreT(192)) yield 0; const blk = (x, y, bw, bh, m, sd) => { const rw = floor(y / bh), jx = (x + (rw % 2) * (bw >> 1)) % bw; if (y % bh === bh - 1 || jx === 0) return m + 1; return m + 2 + (hash(floor((x + (rw % 2) * (bw >> 1)) / bw) + sd, rw) < 0.34 ? 1 : 0) + (y % bh === 0 && jx > 1 ? 1 : 0); };
      if (wPreT(193)) yield 0; yield* wFS(HB, 0, 140, L, GY, (x, y) => { if (inT(x)) return -1; const mer = (x % 30) < 16, top = mer ? 148 : 172; if (y < top) return -1; if (y === 190) return MSTONE + 1; return blk(x, y, 16, 8, MSTONE, 0); });
      /* the breach (x 980..1200): the parapet torn down in block steps to two courses, rubble at its foot, a hoarding beam hanging by one end, a drift blown in.
         Through it the pass shows (wDepthActs, the 'pass' layer): the far cliff, the frozen fall, the road */
      if (wPreT(194)) yield 0; { const G0 = 980, G1 = 1200, brk = x => { const u = min(x - G0, G1 - x), st = floor(u / 9) + (hash(floor(x / 8), 977) < 0.35 ? 1 : 0); return min(GY - 16 + (hash(floor(x / 16), 978) < 0.4 ? 8 : 0), 148 + st * 8); };
        HB.f(G0, 140, G1, GY, (x, y) => y < brk(x) ? -2 : -1);
        for (let k = 0; k < 9; k++) { const bx = G0 + 14 + k * 23 + (hash(k, 979) * 10 | 0), bw = 7 + (hash(k, 980) * 6 | 0), bh = 4 + (hash(k, 981) * 3 | 0); HB.r(bx, GY - bh, bw, bh, MSTONE + 2); HB.r(bx, GY - bh, bw, 1, MSTONE + 4); HB.r(bx + bw - 1, GY - bh + 1, 1, bh - 1, MSTONE + 1); if (k % 3 === 0) HB.r(bx + bw + 1, GY - 2, 3, 2, MSTONE + 3); }
        /* the beam: one end still pinned to the west stub, the other down in the breach */
        HB.l(G0 + 26, 166, G0 + 74, 199, MWOOD + 2, 3); HB.l(G0 + 26, 165, G0 + 74, 198, MWOOD + 4, 1); HB.r(G0 + 23, 163, 6, 5, MIRON + 3); HB.r(G0 + 23, 163, 6, 1, MIRON + 5); for (const q of [38, 52, 63]) HB.r(G0 + q, 166 + round((q - 26) * 0.69) + 3, 1, 3 + (q % 3), MGLS + 4);
        /* the drift */
        for (let x = 0; x < 86; x++) { const u = x / 86 * 2 - 1, hh = round(9 * (1 - u * u) ** 0.7 + sin(x * 0.4)); if (hh > 0) { HB.r(G0 + 104 + x, GY - 14 - hh, 1, hh + 14, MGL2 + 4); HB.r(G0 + 104 + x, GY - 14 - hh, 1, 1, MGL2 + 5); if (u > 0.35) HB.r(G0 + 104 + x, GY - 12 - hh + 2, 1, hh + 10, MGL2 + 3); } } }
      /* the towers: big blocks, arrow slits, a dark doorway, corbels under the crown, a banner stiff with ice */
      if (wPreT(195)) yield 0; for (const tx of TW) { HB.f(tx, 0, tx + 150, GY, (x, y) => { const c = blk(x - tx, y, 22, 11, MWALL, tx); return y > 56 && y < 64 ? ((x - tx) % 15 < 9 ? MSTONE + (y < 59 ? 3 : 2) : MWALL + 1) : y === 64 ? MWALL + 1 : c; });
        for (const sx of [34, 112]) for (const sy of [84, 138]) { HB.r(tx + sx - 2, sy - 1, 7, 26, MSTONE + 2); HB.r(tx + sx, sy + 1, 3, 22, MDRK); HB.r(tx + sx - 2, sy - 1, 7, 1, MSTONE + 4); HB.r(tx + sx + 1, sy + 14, 1, 9, MGLS + 3); }
        for (let y = 0; y < 62; y++) { const hw = y < 18 ? round(sqrt(max(0, 324 - (18 - y) ** 2)) * 0.95) : 17, yy = GY - 62 + y; HB.r(tx + 75 - hw - 4, yy, hw * 2 + 8, 1, MSTONE + (y % 9 === 0 ? 1 : 3)); HB.r(tx + 75 - hw, yy, hw * 2, 1, MDRK); HB.p(tx + 75 + hw + 3, yy, MSTONE + 5); if (y > 20 && (hw * 2) > 8) { HB.p(tx + 75 - hw, yy, MDRK + 2); } }
        HB.r(tx + 22, 66, 2, 70, MWOOD + 3); /* the cloth is live (wFrostBack): only the pole is baked */ if (!F.bnS) F.bnS = w_obj(20, 58, S => { for (let y = 0; y < 58; y++) { const ww = 20 - (y > 48 ? (y - 48) : 0); for (let x = 0; x < ww; x++) S.p(x, y, x > ww - 3 || y < 2 ? MGL2 + 3 : MBLO + (x % 7 === 3 ? 1 : x > 12 ? 3 : 2)); } S.r(6, 16, 8, 8, MGOLDM + 3); S.r(9, 12, 2, 16, MGOLDM + 4); S.r(6, 16, 8, 1, MGOLDM + 5); S.r(6, 23, 8, 1, MGOLDM + 1); }).cv(); (F.bn || (F.bn = [])).push({ x: tx + 24, y: 68 });
        for (const [sx, k] of [[56, 0], [94, 1]]) { HB.r(tx + sx - 1, 142, 3, 9, MIRON + 3); HB.r(tx + sx - 3, 140, 7, 2, MIRON + 4); F.sc.push({ x: tx + sx, y: 139 }); ACC.push([tx + sx, 136, 30, 0.75]); } }
      if (wPreT(196)) yield 0; HB.lit(0, 0, L, GY);
      /* snow lying on every ledge, icicles under the sills and the corbels */
      if (wPreT(197)) yield 0; for (let x = 0; x < L; x++) for (let y = 1 - VY; y < GY; y++) { const c = HB.d[(y + VY) * L + x]; if (c < 0 || HB.d[(y + VY - 1) * L + x] >= 0) continue; const m = c - c % WNT; if (m !== MSTONE && m !== MWALL) continue; const hh = 1 + (fbm(x * 0.15, y) > 0.5 ? 1 : 0); HB.r(x, y - hh + 1, 1, hh, MGL2 + (hash(x >> 2, y) < 0.5 ? 5 : 4)); HB.p(x, y + 1, MGL2 + 2); }
      if (wPreT(198)) yield 0; for (let x = 4; x < L - 4; x += 3 + floor(hash(x, 430) * 9)) { const y = inT(x) ? 65 : (x % 30) < 16 || (x > 976 && x < 1204) ? -1 : 191; if (y < 0) continue; const ln = 3 + floor(hash(x, 431) ** 2 * 12); if (ln >= 6) { (F.ici || (F.ici = [])).push({ x, y, ln, st: 0 }); continue; } HB.r(x, y, 1, ln, MGLS + 4); HB.p(x, y + ln, MGLS + 5); }
      /* the watch, frozen where it stood: spears grounded, heads bowed, hoarfrost on helm and shoulder */
      if (wPreT(199)) yield 0; for (let k = 0, px = 240; px < L - 140; px += 96 + floor(hash(k, 440) * 70), k++) { if (inT(px) || (px > 960 && px < 1204) || T.lights.some(l => abs(l[0] - px) < 34)) continue; const kn = k % 4 === 3, fl = k % 2 === 0;
        HB.put(w_obj(22, 46, S => { const by = kn ? 12 : 0; S.r(15, 0, 1, 46, MWOOD + 3); S.r(14, 0, 3, 5, MIRON + 4); S.p(15, 0, MIRON + 5); S.ball(8, 9 + by, 3.4, 3.6, MIRON, 2, 5); S.r(5, 11 + by, 7, 2, MIRON + 1); S.r(6, 12 + by, 4, 1, MFLESH + 2); S.r(4, 14 + by, 10, kn ? 12 : 16, MIRON + 3); S.r(3, 14 + by, 12, 3, MIRON + 4); S.r(11, 16 + by, 3, 10, MIRON + 2); S.r(13, 18 + by, 3, 2, MIRON + 4); S.r(4, kn ? 38 : 30, 10, kn ? 4 : 10, MRAG + 2); S.r(4, kn ? 38 : 30, 3, kn ? 4 : 10, MRAG + 1);
          if (kn) { S.r(3, 42, 12, 4, MIRON + 2); S.r(12, 40, 6, 3, MIRON + 3); } else { S.r(5, 40, 3, 6, MIRON + 2); S.r(10, 40, 3, 6, MIRON + 3); S.r(4, 45, 5, 1, MIRON + 2); S.r(10, 45, 5, 1, MIRON + 3); }
          S.r(5, 5 + by, 6, 1, MGL2 + 5); S.r(3, 13 + by, 5, 1, MGL2 + 5); S.r(10, 13 + by, 5, 1, MGL2 + 4); S.p(7, 6 + by, MGL2 + 4); for (const q of [5, 9, 12]) S.r(q, 26 + by, 1, 3 + (q % 3), MGLS + 4); S.lit(); S.edge(); }), px, GY - 45, fl);
        F.eyes.push({ x: px + (fl ? 14 : 8), y: GY - 34 + (kn ? 12 : 0), p: px * 0.21 }); }
      /* the dead of the last night's watch under the snow, broken spears, a shield */
      if (wPreT(200)) yield 0; for (let k = 0; k < L / 110; k++) { const px = 60 + floor(hash(k, 450) * (L - 160)), pw = 22 + floor(hash(k, 451) * 18); for (let xx = 0; xx < pw; xx++) { const q = abs(xx - pw / 2) / (pw / 2), hh = round((1 - q * q) * (3 + (k % 3))); HB.r(px + xx, GY - hh, 1, hh + 1, MGL2 + (xx > pw * 0.6 ? 5 : 4)); if (hh > 0) HB.p(px + xx, GY - hh, MGL2 + 5); } if (k % 2) { HB.r(px + 6, GY - 3, 5, 2, MIRON + 3); HB.r(px + pw - 6, GY - 5, 2, 4, MFLESH + 2); } else HB.l(px + 4, GY - 2, px + pw + 6, GY - 12, MWOOD + 3); }
      if (wPreT(201)) yield 0; w_pool(HB); wGateFires(HB, F); w_top(HB); },
    live(F) { F.wisps.length = 0; for (const m of F.mist) m.v *= 3; },
    motes(cx, n) { for (let k = 0; k < n; k++) { const sp = 46 + hash(k, 3) * 60, x = round((((hash(k, 1) * 997 - cx * 0.9 - time * sp * 1.7) % 520) + 520) % 520 - 20), y = round((hash(k, 2) * 300 + time * sp + sin(time * 2 + k) * 6) % 300 - 15); R(x, y, k % 5 === 0 ? 2 : 1, 1, k % 3 ? '#f6fbff' : '#a8c0d2'); } }
  }
};

/* ---------- platforms: chains and slabs, drawn behind the characters so a hero jumping up through one stays in view ----------
   render() is wrapped below so that game.js finds no platforms to draw its own flat slabs over these. */
/* what an outdoor slab stands on: a timber frame to the ground. v 0 moor gallows frame (posts, one long brace), 1 plague trestle (crossed braces, a tie), 2 fortress hoarding (knee struts, snow and ice) */
function wSupport(w, hh, v) { const S = WPB(w + 2, hh + 2), xa = 5, xb = w - 5, post = x => { S.r(x - 1, 0, 3, hh + 1, MWOOD + 3); S.r(x - 1, 0, 1, hh + 1, MWOOD + 4); S.r(x + 1, 0, 1, hh + 1, MWOOD + 1); for (let y = 6; y < hh; y += 9) S.p(x, y, MWOOD + 1); S.r(x - 2, hh - 1, 5, 2, MSTONE + 2); S.r(x - 2, hh - 1, 5, 1, MSTONE + 4); };
  if (v === 1) { const yb = min(hh - 3, 34); S.l(xa, 3, xb, yb, MWOOD + 2, 2); S.l(xb, 3, xa, yb, MWOOD + 2, 2); S.l(xa, 3, xb, yb, MWOOD + 4); S.r(xa, yb + 1, xb - xa, 2, MWOOD + 3); S.r(xa, yb + 1, xb - xa, 1, MWOOD + 5); }
  else if (v === 2) { const k = min(14, hh - 4, (xb - xa) >> 1); S.l(xa, k, xa + k, 0, MWOOD + 3, 2); S.l(xa, k - 1, xa + k - 1, 0, MWOOD + 5); S.l(xb, k, xb - k, 0, MWOOD + 2, 2); if (hh > 30) { S.r(xa, 22, xb - xa, 2, MWOOD + 3); S.r(xa, 21, xb - xa, 1, MGL2 + 5); for (let x = xa + 4; x < xb - 2; x += 5) S.r(x, 24, 1, 2 + floor(hash(x, w + hh) * 5), MGLS + 4); } }
  else { const k = min(hh - 4, 30, xb - xa); S.l(xa, k, xa + k, 0, MWOOD + 3, 2); S.l(xa, k - 1, xa + k - 1, 0, MWOOD + 5); S.l(xb, 10, xb - 8, 0, MWOOD + 2, 2); if (hh > 40) { S.r(xa, 30, 3, 1, MRAG + 3); S.r(xa + 1, 31, 1, 7, MRAG + 2); } }
  post(xa); post(xb); S.r(xa - 2, 0, 5, 2, MIRON + 3); S.r(xb - 2, 0, 5, 2, MIRON + 3); S.p(xa - 1, 0, MIRON + 5); S.p(xb - 1, 0, MIRON + 5); S.edge(); return S.cv(); }
function wPlats(cx) { const F = WF, P = WPL || plats; if (!F) return;
  if (!F.chain) { const S = WPB(3, GY + VY); w_chain(S, 1, 0, GY + VY); F.chain = S.cv(); }
  for (const q of P) { if (q.led) continue; const x0 = round(q.x - q.w / 2 - cx); if (x0 > W || x0 + q.w < 0) continue; let s = F.ps.get(q); if (!s) F.ps.set(q, s = bPlat(q, WS)); const y = round(q.y);
    if (!q.noch && y > 0) { if (T.wins.length) { /* indoors: chains from brackets under the gallery, in shade */
        if (!F.chainD) { const c = mk(3, GY + VY), x = c.getContext('2d'); x.drawImage(F.chain, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 0, 3, GY + VY); F.chainD = c; }
        const top = 31; if (y > top + 8) for (const sx of [x0 + 3, x0 + q.w - 4]) { g.drawImage(F.chainD, 0, GY - y, 3, y - top - 3, sx - 1, top + 3, 3, y - top - 3); R(sx - 3, top, 7, 1, WCT[MIRON + 3]); R(sx - 2, top + 1, 5, 1, WCT[MIRON + 1]); R(sx - 1, top + 2, 3, 2, WCT[MIRON + 2]); R(sx, top + 3, 1, 1, WCT[MDRK]); } }
      else { const hh = GY - y - 5; if (hh > 6) { const key = T.key + q.w + '_' + hh, SP = F.sup || (F.sup = {}); let c = SP[key]; if (!c) c = SP[key] = wSupport(q.w, hh, T.key === 'plague' ? 1 : T.key === 'fortress' ? 2 : 0); g.drawImage(c, x0 - 1, y + 5); } } }
    g.drawImage(s, x0 - 1, y); } }

/* ---------- five acts on an engine written for three: everything below goes through the act's key ---------- */
if (typeof GRADE !== 'undefined') ACTS.forEach((a, n) => { GRADE[n] = a.grade; });
if (typeof AMB !== 'undefined') { const o = AMB.slice(); ACTS.forEach((a, n) => { AMB[n] = o[a.pad] || o[0]; }); }
if (typeof render === 'function') { const r0 = render; render = function () { const P = plats; WPL = P; plats = WNOPL; try { return r0.apply(this, arguments); } finally { plats = P; WPL = null; } }; }
/* waves may name monsters from files that are not loaded; those fall back to a kind the engine has */
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) { try { const A = ACTS[i]; if (A && typeof EDEF !== 'undefined') for (const z of A.zones) { if (!z.wA) z.wA = z.w; z.w = z.wA.map(wv => wv.map(p => EDEF[p[0]] ? p : [WFALL[p[0]] || 'husk', p[1]])); } } catch (e) { } return a0.apply(this, arguments); }; }
/* Until every act has its own giant (js/boss.js), the engine's one boss stands in under the act's name and lines; and the
   death of a boss ends the game only in the last act: before that the watcher speaks and the way east opens. */
/* These stand-ins step aside by themselves once game.js reads T.boss on its own (nothing is wrapped then), and the gate
   is never opened twice nor the closing lines played over a dialogue that is already running. */
const wEngineBoss = (() => { try { return /T\.boss/.test(String(ending) + String(update) + String(spawnWave)); } catch (e) { return false; } })();
const wBossOwn = () => wEngineBoss || !T || !T.boss || T.boss.key === 'brother';
if (typeof say === 'function') { const s0 = say; say = function (lines, done) { if (!wBossOwn() && lines && lines[0] && lines[0][0] === 'GRAVVAKTEN' && T.boss.intro) lines = T.boss.intro; return s0.call(this, lines, done); }; }
if (typeof banner === 'function') { const b0 = banner; banner = function (a, b) { if (!wBossOwn() && a === 'GRAVVAKTEN') { a = T.boss.name; b = T.boss.sub; } return b0.call(this, a, b); }; }
if (typeof ending === 'function' && !wEngineBoss) { const e0 = ending; ending = function () { if (act >= ACTS.length - 1) return e0.apply(this, arguments); if (state !== 'play' || gateOpen) return; if (dlgQ.length) { setTimeout(ending, 800); return; }
    const open = () => { if (gateOpen) return; gateOpen = true; banner('VÄGEN ÄR FRI', 'GÅ VIDARE ÖSTERUT'); }; if (T.boss && T.boss.after) say(T.boss.after, open); else open(); }; }
if (typeof update === 'function') { const u0 = update; update = function (dt) { const r = u0.apply(this, arguments);
    if (!wBossOwn() && typeof bossRef !== 'undefined' && bossRef && typeof $ === 'function') { const el = $('boss'); if (el && el.textContent && el.textContent.indexOf('GRAVVAKTEN') === 0) el.textContent = T.boss.name + el.textContent.slice(10); } return r; }; }

/* ---------- the bell tower: climbing while the nave burns below ----------
   The tower is the last arena of the cathedral. Nothing really moves up: the shaft (a tall painted strip) scrolls down
   behind the arena, the ledges ride down with it and burn away at the floor, and new ones come in at the top, so the
   heroes must keep climbing to stay where they are. The floor is on fire for as long as the climb lasts.
   How it sits on the engine, all from this file:
   - the climb zone has only empty waves, so the engine locks the arena and never finds a wave to finish;
   - the ledges are ordinary entries in plats (the hero code reads that list live), carried down a whole pixel at a time
     together with whoever stands on them;
   - the fire hurts through hurtHero, the same door the traps use, and only after a few seconds of warning;
   - ordinary platforms, traps, props and candles are kept out of the arena when the act is built;
   - at the top the engine's own boss zone takes over in the same arena.
   STATE. Everything that decides the climb is in one plain object, WF.climb (also reachable as WX): numbers only, no
   canvases, no closures: { k:'tower', st, t, s, acc, fire, drop, seed, zi, XT, R, x0 }.
     st   0 waiting for the arena to lock, 1 the watcher speaks, 2 the floor takes fire (warning), 3 climbing,
          4 the top is reached (waiting for the boss zone to lock), 5 handed over to the boss zone
     t    seconds spent in st 2          s     pixels climbed so far, 0..R (whole numbers)      acc  fraction of the next pixel
     fire 0..1, how high the fire stands   drop  how many of the two drop-in groups have been sent
     seed kept for anything that must be drawn the same on two machines
     zi   index of the climb zone   XT  centre of the arena   R  height of the climb   x0  left edge of the strip
   Everything else follows from it: wClimbSync() rebuilds the ledges in plats (each carries led: its number + 1), the
   fire light in ACC and the rain switch from st and s alone, so a second machine that copies WF.climb and calls
   wClimbSync() stands in the same tower. Sparks, smoke and sound are decoration and use the ordinary random(). */
const wPier = (q, y) => { if (y % 38 < 3) return MSTONE + (y % 38 === 2 ? 1 : 4); const u = q / 26; return MSTONE + (u < 0.16 ? 1 : u < 0.42 ? 2 : u < 0.64 ? 3 : u < 0.9 ? 4 : 3); };
/* where the pews burned: two or three charred benches against the wall (one fallen), ash under them, and on the wall behind a fan of soot widening upward:
   the stone goes down two tones in the core and one at the edge, the edge cut in 4 px blocks with one dithered row, never blended */
function wSootPews(C) { const { HB } = C, W0 = T.wins; for (let k = 0; k + 1 < W0.length; k++) { const px = W0[k] + 58; if (k % 2 === 0 || px < 260 || px > T.tower.x - 330 || T.lights.some(l => abs(l[0] - px) < 40)) continue;
    const H0 = 96 + (hash(k, 1801) * 30 | 0), by = GY - 10;
    HB.f(px - 50, by - H0, px + 50, by + 1, (x, y) => { const c = HB.g(x, y); if (c < 0) return -1; const m = c - c % WNT, t = c % WNT; if (m !== MWALL && m !== MSTONE) return -1; const h = by - y, hw = 9 + h * 0.3 + (hash((x - px) >> 2, (y >> 2) + k) - 0.5) * 9 - (h > H0 - 16 ? (h - H0 + 16) * 1.6 : 0), a = abs(x - px - round(h * 0.08));
      if (a > hw) return -1; const core = a < hw * 0.5 - 2, rim = a > hw - 2; if (rim && ((x + y) & 1)) return -1; if (core) return t > 1 ? MDRK + 1 : MDRK; return m + max(0, t - (a < hw - 5 ? 2 : 1)); });
    /* streaks of deeper black licking up from the bench ends */
    for (const dx of [-17, -4, 9, 20]) for (let y = 0; y < 30 + (hash(dx, k) * 26 | 0); y++) { const x = px + dx + round(sin(y * 0.2 + dx) * 1.5), c = HB.g(x, by - y); if (c >= 0 && (c - c % WNT === MWALL || c - c % WNT === MSTONE) && (y < 20 || (y & 1))) HB.p(x, by - y, MDRK + 1); }
    const pew = (x, tip) => HB.put(w_obj(30, 22, S => { /* bench end, seat, what is left of the back: scorched wood with a pale ash edge where the light catches, char eaten into it, two embers still alive */ S.r(1, 4, 4, 17, MWOOD + 1); S.r(1, 4, 1, 17, MWOOD + 3); S.r(2, 2, 2, 2, MWOOD + 1); S.p(2, 1, MWOOD + 3); S.r(3, 9, 2, 6, MDRK + 1); S.r(24, 7, 4, 14, MWOOD + 1); S.r(24, 7, 1, 14, MWOOD + 3); S.r(26, 12, 2, 9, MDRK + 1); S.r(4, 12, 21, 3, MWOOD + 1); S.r(4, 12, 21, 1, MSTONE + 4); S.r(4, 15, 21, 1, MDRK); S.r(11, 13, 5, 2, MDRK + 1); S.r(19, 12, 3, 2, MDRK + 1);
        for (let q = 6; q < 23; q += 4) { const hh = 3 + (hash(q, 1802 + x) * 7 | 0); S.r(q, 12 - hh, 2, hh, MWOOD + 1); S.r(q + 1, 12 - hh + 1, 1, hh - 1, MDRK + 1); S.p(q, 12 - hh, MSTONE + 4); } S.r(5, 6, 9, 2, MWOOD + 1); S.r(5, 6, 9, 1, MWOOD + 3);
        S.r(7, 19, 16, 2, MSTONE + 2); S.r(9, 18, 10, 1, MSTONE + 4); S.r(13, 20, 2, 1, MFIRE + 3); S.r(18, 19, 2, 1, MFIRE + 4); S.p(8, 11, MFIRE + 3); S.edge(MDRK); }), x, GY - 21, false, tip);
    pew(px - 31, 0); pew(px + 2, k % 4 === 0 ? 0.18 : 0); } }
/* no two bays alike: the wall between each window and its pillar gets one of three marks (or none), chosen by hash so every machine builds the same.
   A crack with blocks fallen out of it, a damp stain, or an old niche bricked up. Only wall pixels are touched; decor is drawn over afterwards */
function wBayVar(C) { return wRunG(wBayVarG(C)); }
function* wBayVarG(C) { const { HB, i } = C, isW = c => c >= MWALL && c < MWALL + WNT, W0 = T.wins;
  if (wPreT(109)) yield 0; W0.forEach((wx, k) => { for (const sd of [-1, 1]) { const px = wx + sd * 62, ty = floor(hash(k * 2 + (sd > 0 ? 1 : 0), 1901 + i) * 4); if (px < 40 || px > L - 40 || ty === 3 || (T.tower && px > T.tower.x - 300) || (i === 1 && sd > 0 && k % 2 === 1)) continue;
      if (ty === 0) { let x = px + round((hash(k, 1902) - 0.5) * 10); for (let y = 26 + (hash(k, 1903) * 20 | 0); y < 152; y++) { if ((y & 3) === 0) x += hash(y, k + 1904) < 0.4 ? -1 : hash(y, k + 1905) < 0.4 ? 1 : 0; if (isW(HB.g(x, y))) { HB.p(x, y, MWALL); if (isW(HB.g(x + 1, y)) && y % 5) HB.p(x + 1, y, MWALL + 4); } if (y % 37 === 20) for (let b = 0; b < 2; b++) { const bx = x + (b ? 2 : -13), by = y + b * 9 - 4; for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 12; xx++) if (isW(HB.g(bx + xx, by + yy))) HB.p(bx + xx, by + yy, yy === 0 || xx === 0 ? MWALL : yy === 7 ? MWALL + 3 : MWALL + 1); } } }
      else if (ty === 1) HB.f(px - 22, 20, px + 22, 150, (x, y) => { const c = HB.g(x, y); if (!isW(c)) return -1; const v = fbm(x * 0.07 + k, y * 0.035 + sd) - abs(x - px) / 30 - max(0, 60 - y) / 60; if (v < 0.12) return -1; if (v < 0.2 && ((x + y) & 1)) return -1; return MWALL + max(c - MWALL ? 1 : 0, c - MWALL - (v > 0.34 ? 2 : 1)); });
      else { const cy = 104, ar = (x, y, r) => abs(x - px) <= r && y <= 140 && (y >= cy || (x - px) ** 2 + (y - cy) ** 2 <= r * r); HB.f(px - 14, cy - 14, px + 15, 141, (x, y) => { if (!isW(HB.g(x, y)) || !ar(x, y, 12)) return -1; if (!ar(x, y, 10)) return x - px > 3 || (y < cy && x >= px) ? MWALL + 4 : MWALL; const bx = (x + ((y >> 2) & 1) * 3) % 7, by = y % 4; return by === 0 || bx === 0 ? MWALL + 1 : MWALL + (hash(floor((x + ((y >> 2) & 1) * 3) / 7), y >> 2) < 0.3 ? 2 : 3); }); HB.r(px - 13, 141, 27, 2, MWALL + 4); HB.r(px - 13, 143, 27, 1, MWALL); } } }); }
function wTowerBase(C) { return wRunG(wTowerBaseG(C)); }
function* wTowerBaseG(C) { const { HB } = C, XT = T.tower.x;
  if (wPreT(110)) yield 0; for (const px of [XT - 260, XT + 234]) HB.f(px, 0, px + 26, GY, (x, y) => wPier(x - px, y));
  /* the tower base opens upward into the shaft. THE bell hangs in the belfry at the top of the climb; down here is only its empty lower frame:
     a timber cradle with iron straps, two bare hangers, counterweights on chains, and the two ropes running up into the dark. Either side a doorway to the stair */
  if (wPreT(111)) yield 0; yield* wFS(HB, XT - 68, -VY, XT + 68, 86, (x, y) => { const a = abs(x - XT); if (y > 76) return y === 77 ? MSTONE + 5 : y > 83 ? MSTONE + 1 : (x - XT + 68) % 17 === 0 ? MSTONE + 1 : MSTONE + 3; if (a >= 60) return a >= 67 ? MSTONE + 1 : MSTONE + (y % 19 === 0 ? 1 : x < XT ? 4 : 2);
    const d = 60 - a, yy = y + 200, rw = floor(yy / 12); if (d < 9) return yy % 12 === 0 ? MWALL : MWALL + (x < XT ? 1 : 2); return yy % 12 === 0 || (x + (rw % 2) * 10) % 20 === 0 ? MDRK : MDRK + (hash(floor((x + (rw % 2) * 10) / 20), rw + 1400) < 0.3 ? 2 : 1); });
  if (wPreT(112)) yield 0; for (let k = 0; k < 7; k++) { const bx = XT - 54 + k * 18; HB.r(bx, 70, 4, 7, MWOOD + 2); HB.r(bx, 70, 1, 7, MWOOD + 4); } HB.r(XT - 60, 67, 120, 3, MWOOD + 2); HB.r(XT - 60, 67, 120, 1, MWOOD + 4);
  if (wPreT(113)) yield 0; { const wd = (x, y, w, h) => { HB.r(x, y, w, h, MWOOD + 3); HB.r(x, y, w, 1, MWOOD + 5); HB.r(x, y + 1, w, 1, MWOOD + 4); HB.r(x, y + h - 1, w, 1, MWOOD + 1); for (let q = x + 9; q < x + w - 4; q += 23) HB.r(q, y + 3, 5, 1, MWOOD + 2); },
      post = (x, y0, y1) => { HB.r(x, y0, 6, y1 - y0, MWOOD + 2); HB.r(x, y0, 1, y1 - y0, MWOOD + 4); HB.r(x + 5, y0, 1, y1 - y0, MWOOD + 1); for (let y = y0 + 5; y < y1; y += 11) HB.p(x + 2, y, MWOOD + 1); },
      strap = (x, y, h) => { HB.r(x, y, 8, h, MIRON + 2); HB.r(x, y, 8, 1, MIRON + 4); HB.r(x, y, 1, h, MIRON + 3); HB.p(x + 2, y + 2, MIRON + 5); HB.p(x + 5, y + h - 3, MIRON + 5); },
      cw = (cx, yc) => { w_chain(HB, cx, 10, yc); HB.r(cx - 1, yc, 3, 3, MIRON + 3); HB.p(cx - 1, yc, MIRON + 5); HB.r(cx - 3, yc + 3, 7, 1, MIRON + 3); HB.r(cx - 5, yc + 4, 11, 1, MIRON + 3); HB.r(cx - 6, yc + 5, 13, 15, MIRON + 2); HB.r(cx - 6, yc + 5, 2, 15, MIRON + 4); HB.r(cx - 5, yc + 5, 11, 1, MIRON + 5); HB.r(cx + 5, yc + 5, 2, 15, MIRON + 1); HB.r(cx - 6, yc + 19, 13, 1, MIRON + 1); HB.r(cx - 6, yc + 11, 13, 1, MIRON + 1); HB.r(cx - 4, yc + 12, 9, 1, MIRON + 3); HB.p(cx - 3, yc + 8, MIRON + 5); HB.p(cx + 2, yc + 15, MIRON + 3); };
    /* the shaft goes up into the dark in three steps */
    HB.f(XT - 51, -VY, XT + 52, -40, (x, y) => { const c = HB.g(x, y); if (c < MDRK || c > MDRK + 5) return -1; return y < -58 ? MDRK : (x + y) & 1 ? MDRK : -1; });
    post(XT - 40, -VY, 4); post(XT + 34, -VY, 4); HB.l(XT + 33, -22, XT - 34, 0, MWOOD + 1, 2); HB.l(XT - 34, -22, XT + 33, 0, MWOOD + 2, 2); HB.l(XT - 34, -23, XT + 33, -1, MWOOD + 4, 1);
    wd(XT - 56, -30, 112, 7); wd(XT - 56, 2, 112, 8); strap(XT - 41, -30, 7); strap(XT + 33, -30, 7); strap(XT - 41, 2, 8); strap(XT + 33, 2, 8);
    /* the hangers the yoke was pinned to: bare, the pin holes empty */
    HB.r(XT - 5, 10, 3, 11, MIRON + 3); HB.r(XT - 5, 10, 1, 11, MIRON + 5); HB.p(XT - 4, 18, MDRK); HB.r(XT + 3, 10, 3, 11, MIRON + 2); HB.r(XT + 3, 10, 1, 11, MIRON + 4); HB.p(XT + 4, 18, MDRK);
    cw(XT - 27, 30); cw(XT + 24, 43); }
  if (wPreT(114)) yield 0; for (const dx of [-172, 172]) { const ax = XT + dx; HB.f(ax - 36, GY - 122, ax + 36, GY, (x, y) => { const a = abs(x - ax), yy = y - (GY - 122), out = yy < 40 ? hypot(a, (40 - yy) * 0.9) < 35 : a < 35, inn = yy < 42 ? hypot(a, (42 - yy) * 0.9) < 29 : a < 29; if (!out) return -1; if (!inn) return MSTONE + (yy % 13 === 0 ? 1 : x < ax ? 4 : 2);
      /* the stair inside: treads climbing round a newel, lit from the nave side */
      if (a < 3) return MSTONE + (x < ax ? 3 : 1); const st = floor((GY - y) / 9), sx = dx < 0 ? x - ax : ax - x, edge = -26 + ((st * 11) % 52), on = (GY - y) % 9; if (st < 12 && sx > edge && sx < edge + 22 && on > 5) return MSTONE + (on === 8 ? 4 : 2); return MDRK + (yy < 30 ? 0 : (x + y) % 23 === 0 ? 2 : 1); }); HB.r(ax - 36, GY - 3, 72, 3, MSTONE + 3); HB.r(ax - 36, GY - 3, 72, 1, MSTONE + 5); }
  if (wPreT(115)) yield 0; for (const [rx, ry] of [[XT - 10, 168], [XT + 10, 150]]) { w_rope(HB, rx, -VY, ry); w_rope(HB, rx + 1, 1 - VY, ry); HB.r(rx - 1, ry, 4, 5, MWOOD + 3); HB.r(rx - 1, ry, 4, 1, MWOOD + 5); /* an iron eye on the cradle where each rope passes */ HB.r(rx - 1, 4, 4, 1, MIRON + 5); HB.r(rx - 1, 5, 1, 3, MIRON + 3); HB.r(rx + 2, 5, 1, 3, MIRON + 2); HB.r(rx - 1, 8, 4, 1, MIRON + 2); } }

/* ---------- fire ----------
   wFlames(w, h, n, cols, sd, dens) bakes a row of fire w wide as n frames that loop. The row is a crowd of tongues, each
   with its own width, height, lean and phase, so no two move together: a tongue tapers to a point, leans and curls as it
   climbs, swells and sinks over the loop, and at its tallest tears off a lick that rises and thins out above the tip.
   Tones go by depth into the flame: cols[0] is the dark skin where fire meets smoke, then crimson, orange, yellow and a
   white-hot heart low in the widest tongues. Nothing is blended; every pixel is one of cols.
   WFIRE holds the three rows the game uses (back: dim and tall; main; fore: bright, sparse, big tongues) and is baked
   once. wFireRow() draws one of them with a surface that surges and settles; braziers, arenas and burning props can call
   it with any width. */
const WFB = ['#1c0408', '#4a0a0c', '#7a140c', '#a82a0e', '#c8481a', '#d86a24'], WFM = ['#3a0608', '#8a120c', '#d02c12', '#ff6a1e', '#ffb030', '#ffe890', '#fffbe0'], WFN = ['#4a0808', '#a81c0c', '#e8441a', '#ff8a2a', '#ffc848', '#fff0a8', '#ffffff'];
let WFIRE = null;
function wFlames(w, h, n, cols, sd, dens, ws = 1) { const out = [], tg = [], top = cols.length - 1, pk = cols.map(c => { const p = hex(c); return (0xff000000 | p[2] << 16 | p[1] << 8 | p[0]) >>> 0; });
  for (let k = 0; k < floor(w / dens); k++) { const big = hash(k, sd + 6) < 0.3; tg.push({ x: (k + 0.15 + hash(k, sd) * 0.7) * dens, w: ((big ? 7 : 3.5) + hash(k, sd + 1) * 5) * ws, h: (h - 12) * (big ? 0.7 + hash(k, sd + 2) * 0.3 : 0.3 + hash(k, sd + 2) * 0.4), p: hash(k, sd + 3) * 6.283, m: 1 + floor(hash(k, sd + 4) * 2), s: (hash(k, sd + 5) - 0.5) * 22, c: (hash(k, sd + 7) - 0.5) * 9 }); }
  for (let f = 0; f < n; f++) { const a = f / n * 6.283, v = new Float32Array(w * h), set = (x, y, b) => { x = round(x); y = h - 1 - floor(y); if (x >= 0 && x < w && y >= 0 && y < h && b > v[y * w + x]) v[y * w + x] = b; };
    for (const t of tg) { const ph = t.p + a * t.m, hh = t.h * (0.58 + 0.42 * sin(ph)), sw = t.s * sin(t.p * 1.7 + a), wide = t.w * (0.85 + 0.15 * cos(ph));
      for (let y = 0; y < hh; y += 0.5) { const u = y / hh, cx = t.x + sw * u * u + t.c * sin(u * 4.2 + a * 2 + t.p) * u, hw = wide * (1 - u) ** 0.8 * (1 + 0.25 * sin(u * 9 - a * 3 + t.p) * u) + 0.4; for (let x = floor(cx - hw); x <= cx + hw; x++) { const e = abs(x - cx) / (hw + 0.5); set(x, y + 3, (1 - u) ** 0.9 * (1 - e * e) * min(1, wide / 6) + 0.08); } }
      /* the lick that tears loose: it leaves the tip, rises, shrinks and is gone */
      const lk = (ph / 6.283 + 0.5) % 1; if (lk < 0.5) { const r = lk / 0.5, ly = t.h + 4 + r * 16, lx = t.x + sw + t.c * 0.6 + sin(r * 5 + t.p) * 3, ln = round((1 - r) * 5) + 1; for (let q = 0; q < ln; q++) { const ww = q === 0 || q === ln - 1 ? 0 : 1; for (let dx = -ww; dx <= ww; dx++) set(lx + dx + round(sin((q + f) * 0.9) * 0.8), ly + q, r < 0.5 && q && q < ln - 1 && !dx ? 0.42 : 0.2); } } }
    for (let x = 0; x < w; x++) { const bh = 4 + round(1.5 * sin(x * 0.21 + a) + 1.2 * sin(x * 0.53 - a * 2)); for (let y = 0; y < bh; y++) set(x, y, 0.5 + 0.34 * (1 - y / bh) + 0.1 * sin(x * 0.9 + a * 3)); }
    const c = mk(w, h), cx2 = c.getContext('2d'), im = cx2.createImageData(w, h), u32 = new Uint32Array(im.data.buffer);
    for (let k = 0; k < v.length; k++) { const b = v[k]; if (b > 0.01) u32[k] = pk[min(top, b < 0.14 ? 0 : b < 0.27 ? 1 : b < 0.42 ? 2 : b < 0.58 ? 3 : b < 0.74 ? 4 : b < 0.9 ? 5 : 6)]; } cx2.putImageData(im, 0, 0); out.push(c); }
  return out; }
function wFireInit() { if (!WFIRE) WFIRE = { back: wFlames(520, 84, 8, WFB, 31, 12), main: wFlames(520, 60, 8, WFM, 57, 7), fore: wFlames(520, 72, 8, WFN, 83, 22) }; return WFIRE; }
/* one row of fire: frames f0.. of row, from source x sx0, wd wide, standing on screen line yb at screen x X0; li 0..1 is how
   far it has risen (a function of the slice, so a fire can spread), and the surface heaves slice by slice */
function wFireRow(row, X0, yb, wd, sx0, li, ph) { const fr = floor(time * 11), h = row[0].height; for (let sl = 0; sl * 26 < wd; sl++) { const l = typeof li === 'function' ? li(sl * 26 / wd) : li; if (l <= 0.02) continue;
    const sg = round(3 * sin(time * 2.3 + sl * 0.7 + ph) + 2 * sin(time * 4.1 - sl * 1.9 + ph)), vis = max(2, round(h * l) + sg), ww = min(26, wd - sl * 26); g.drawImage(row[(fr + ((sl * 5 + (ph | 0)) >> 2)) & 7], (sx0 + sl * 26) % (520 - 26), 0, ww, min(h, vis), X0 + sl * 26, yb - min(h, vis), ww, min(h, vis)); } }

/* ---------- the tower fire (round 18) ----------
   One wall of fire across the whole picture, built back to front: a dim tall row behind the climbers (the dark under-shape),
   then in front of them the wall itself (a row of large tongues standing on a body whose cells rise and whose tone falls
   from pale yellow under the tongues to near black at the bottom of the frame), then a few big bright tongues nearest the
   eye. All of it is baked FW wide (the picture plus a margin, FO to the left of the shaft) so it never shows an end, and it
   is baked a piece per frame while the heroes walk to the tower (F.tw.fq), so the act start does not pay for it. */
const WB4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function wFireBody(w, h, n, st) { const out = [], BP = ['#1c0408', '#4a0a0c', '#8a120c', '#d02c12', '#ff6a1e', '#ffb030', '#ffe890'].map(c => { const p = hex(c); return (0xff000000 | p[2] << 16 | p[1] << 8 | p[0]) >>> 0; }), P = n * st, fh = h + 2 * P, fld = new Float32Array(w * fh);
  for (let y = 0; y < fh; y++) for (let x = 0; x < w; x++) fld[y * w + x] = fbm(x * 0.05 + 7, y * 0.031 + 3) - 0.5;
  for (let f = 0; f < n; f++) { const s = f / n, nm = 1 / sqrt((1 - s) * (1 - s) + s * s), c = mk(w, h), cx2 = c.getContext('2d'), im = cx2.createImageData(w, h), u32 = new Uint32Array(im.data.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const tp = round(6 + 3.5 * sin(x * 0.13 + s * 6.283) + 2.5 * sin(x * 0.31 - s * 12.566 + 1) + 2 * sin(x * 0.047 + 2)), dt = y - tp; if (dt < 0) continue; const nn = (fld[(y + f * st + P) * w + x] * (1 - s) + fld[(y + f * st) * w + x] * s) * nm, v = (0.97 - 0.86 * (max(0, y - 12) / h) ** 0.8 + nn * 1.5) * 6; let q = min(floor(v), 2 + dt); const fr = v - q; if (fr > 0.72 && WB4[(x & 3) + (y & 3) * 4] < (fr - 0.72) * 57) q++; u32[y * w + x] = BP[clamp(q, dt < 1 ? 1 : 0, 6)]; }
    cx2.putImageData(im, 0, 0); out.push(c); } return out; }
/* smoke: a hard-edged clump, near black, its underside lit by the fire; lv thins it by ordered dither as it climbs */
function wSmokeSpr(r, lv) { const w = r * 4 + 4, h = r * 3 + 2, c = mk(w, h), x2 = c.getContext('2d'), bl = [[0.3, 0.6, 1], [0.55, 0.42, 1.15], [0.74, 0.62, 0.9], [0.45, 0.74, 0.8]], dd = (x, y) => { let m = 9; for (const [bx, by, br] of bl) m = min(m, hypot(x - bx * w, (y - by * h) * 1.15) / (br * r)); return m; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = dd(x, y); if (m >= 1) continue; if (lv && WB4[(x & 3) + (y & 3) * 4] < (lv === 1 ? 5 : 10)) continue;
      x2.fillStyle = dd(x, y + 1) >= 1 ? (lv ? '#3a0c0c' : '#6a1a0e') : dd(x, y + 3) >= 1 ? '#2a090b' : dd(x - 2, y - 2) >= 1 ? '#070205' : '#13060a'; x2.fillRect(x, y, 1, 1); } return c; }
/* draw one baked layer with its top at yt; where the fire has not risen yet (li < 1) it stands D lower. a..b: source columns */
function wFireLay(im, X0, yt, li, D, a, b, F0) { a = a || 0; b = b || im.width; if (typeof li !== 'function') { if (li <= 0.02) return; g.drawImage(im, a, 0, b - a, im.height, X0 + a, yt + round((1 - li) * D), b - a, im.height); return; }
  for (let x = a; x < b; x += 4) { const l = li((x + 2 - F0) / 520); if (l <= 0.02) continue; const ww = min(4, b - x); g.drawImage(im, x, 0, ww, im.height, X0 + x, yt + round((1 - l) * D), ww, im.height); } }
function wTwFire(all) { const tw = WF.tw; if (!tw) return; if (!tw.fq) { const FW = tw.FW = 704; tw.FO = 92; tw.fq = [() => { tw.fb = wFlames(FW, 84, 8, WFB, 31, 12, 1.2); }, () => { tw.fw = wFlames(FW, 85, 8, WFM, 57, 13, 1.5).map(c => { const d = mk(FW, 80); d.getContext('2d').drawImage(c, 0, 0); return d; }); /* without the flat bed at its foot: the body is its foot */ }, () => { tw.ff = wFlames(FW, 72, 8, WFN, 83, 27, 1.5); }, () => { tw.body = wFireBody(FW, HW - GY - 2, 16, 3); }, () => { tw.smk = [wSmokeSpr(5, 0), wSmokeSpr(8, 0), wSmokeSpr(11, 0), wSmokeSpr(11, 2)]; }]; }
  while (tw.fq.length) { tw.fq.shift()(); if (!all) break; } }

/* a landing of scaffold timber: deck planks on a heavy beam, iron straps, rope lashings, knee braces into the wall.
   v: 0 sound, 1 charred and smoking, 2 alight (embers in the cracks) */
function wLedgeSpr(w, v) { const S = WPB(w + 2, 24), em = MGL2;
  for (let x = 0; x < w; x++) { const gap = x % 13 === 12; S.p(x + 1, 0, gap ? MWOOD + 1 : MBONE + 4); S.p(x + 1, 1, MWOOD + (gap ? 0 : 4)); S.p(x + 1, 2, MWOOD + (gap ? 0 : 3)); if (x % 13 === 3 || x % 13 === 9) S.p(x + 1, 1, MIRON + 5);
    for (let y = 3; y < 10; y++) S.p(x + 1, y, MWOOD + (y === 3 ? 1 : y === 9 ? 1 : y === 4 ? (hash(x >> 2, w) < 0.6 ? 4 : 3) : 3 - (hash(x >> 2, y + w) < 0.34 ? 1 : 0) + (x > w - 6 && y < 8 ? 1 : 0))); }
  S.r(1, 4, 2, 5, MWOOD + 4); S.p(1, 6, MWOOD + 2); S.r(w - 1, 4, 2, 5, MWOOD + 5); S.p(w, 6, MWOOD + 3);
  for (const sx of [6, w - 9]) { S.r(sx, 2, 4, 9, MIRON + 3); S.r(sx, 2, 4, 1, MIRON + 5); S.r(sx + 3, 3, 1, 7, MIRON + 4); S.r(sx, 10, 4, 1, MIRON + 1); S.p(sx + 1, 4, MIRON + 5); S.p(sx + 1, 8, MIRON + 5);
    const rx = sx < w / 2 ? sx + 6 : sx - 4; for (let y = 1; y < 11; y++) { S.p(rx, y, MRAG + ((y & 1) ? 4 : 2)); S.p(rx + 1, y, MRAG + ((y & 1) ? 3 : 5)); }
    const d = sx < w / 2 ? -1 : 1, ex = sx < w / 2 ? 9 : w - 8; for (let k = 0; k < 11; k++) { const bx = round(ex + d * k * 0.75); S.r(bx - 1, 10 + k, 3, 1, MWOOD + (k < 2 ? 3 : 2)); S.p(bx + (d > 0 ? 1 : -1), 10 + k, MWOOD + (d > 0 ? 4 : 1)); } S.r(round(ex + d * 8) - 2, 20, 5, 3, MSTONE + 3); S.r(round(ex + d * 8) - 2, 20, 5, 1, MSTONE + 5); }
  { const kx = (w >> 1) + 5; for (let y = 10; y < 17; y++) S.p(kx, y, MRAG + ((y & 1) ? 4 : 2)); S.r(kx - 1, 17, 3, 2, MRAG + 3); S.p(kx, 19, MRAG + 2); }
  if (v) S.f(0, 0, w + 2, 24, (x, y) => { const c = S.g(x, y); if (!((c >= MWOOD && c < MWOOD + 6) || (c >= MRAG && c < MRAG + 6))) return -1; const hsh = hash(x >> 1, y * 3 + w);
      if (v === 2) return hsh < 0.13 ? em + 4 : hsh < 0.3 ? em + 2 : MDRK + (hsh < 0.6 ? 1 : 2); return hsh < 0.55 || x < 8 || x > w - 8 ? MDRK + (hsh < 0.25 ? 1 : 3) : hsh < 0.6 ? em + 2 : c - (c % WNT > 1 ? 1 : 0); });
  S.edge(); return S.cv(); }
/* the tower's own pictures (the climbing strip, the walls either side, the smoke puffs) depend on nothing but the act: they are made once, ahead of time when the act is prebuilt */
let WTWA = null;
function wTowerArt() { return wRunG(wTowerArtG()); }
function* wTowerArtG() { const RS = T.tower.rise, B = WPB(520, RS + VY, VY);
  /* the shaft: coursed stone between two piers, darker toward the corners and sooty toward the bottom */
  if (wPreT(78)) yield 0; yield* wFS(B, 0, -VY, 520, RS, (x, y) => { if (x < 26) return wPier(x, y + 4 + 380); if (x >= 494) return wPier(x - 494, y + 4 + 380);
    const rw = floor(y / 12), o = (rw & 1) * 14, jx = (x + o) % 28; if ((y + 1200) % 12 === 11 || jx === 0) return MWALL + 1;
    let t = 2 + (hash(floor((x + o) / 28), rw + 900) < 0.3 ? 1 : 0) + (hash(floor((x + o) / 28), rw + 902) < 0.28 ? 1 : 0); if (x < 64 || x > 456) t--; if (y > RS - 150 && hash(floor((x + o) / 28), rw + 901) < (y - RS + 150) / 200) t--; return MWALL + max(1, t) + ((y + 1200) % 12 === 0 && jx > 1 && t > 1 ? 1 : 0); });
  /* ribs up the wall and a string course on corbels every storey, so the height can be counted as it passes */
  if (wPreT(79)) yield 0; for (const rx of [150, 364]) { B.r(rx, 214, 6, RS - 214, MSTONE + 2); B.r(rx + 4, 214, 2, RS - 214, MSTONE + 3); B.r(rx, 214, 1, RS - 214, MSTONE + 1); }
  if (wPreT(80)) yield 0; for (let y = 300; y < RS - 20; y += 196) { B.r(26, y, 468, 5, MSTONE + 3); B.r(26, y, 468, 1, MSTONE + 5); B.r(26, y + 5, 468, 2, MSTONE + 1); for (let x = 40; x < 486; x += 26) { B.r(x, y + 7, 7, 3, MSTONE + 2); B.r(x + 1, y + 10, 5, 2, MSTONE + 2); B.p(x + 6, y + 7, MSTONE + 4); B.r(x + 2, y + 12, 3, 2, MSTONE + 1); } }
  /* tall windows on the red sky, with a mullion, a pointed head and light spilling on the stone round them; the eclipse stands in one */
  if (wPreT(81)) yield 0; for (let k = 0, y = 330; y < RS - 110; k++, y += 196) { const wx = k % 2 ? 420 : 100;
    B.f(wx - 46, y - 10, wx + 46, y + 98, (x, yy) => { const a = abs(x - wx), dy = yy - y, ins = dy < 22 ? hypot(a, (22 - dy) * 0.8) < 16 : a < 16 && dy < 84, rim = dy < 22 ? hypot(a, (22 - dy) * 0.8) < 20 : a < 20 && dy < 89;
      if (ins) { if (a < 1 || (dy > 20 && dy % 28 === 0)) return MSTONE + 1; if (k === 1) { const d = hypot(x - wx - 6, dy - 44); if (d < 7) return MSKYM; if (d < 9) return MSKYM + 11; if (d < 10.5) return MSKYM + 10; } return MSKYM + clamp(4 + floor(dy / 18 + (fbm(x * 0.08, yy * 0.08) - 0.5) * 3), 3, 9); }
      if (rim) return MSTONE + (dy >= 84 ? 5 : x > wx ? 4 : 2); const c = B.g(x, yy); return c >= MWALL + 1 && c < MWALL + 4 && hypot(a, dy - 44) < 44 ? c + 1 : -1; }); }
  /* the stair that winds round the wall: stone treads let into the masonry, flight after flight, a rope for a rail */
  if (wPreT(82)) yield 0; for (let k = 0, y = 236; y < RS - 70; k++, y += 98) { const a = k % 2 ? 462 : 58, b = k % 2 ? 58 : 462; for (let q = 0; q < 26; q++) { const u = (q + 0.5) / 26, sx = round(a + (b - a) * u), sy = round(y + 90 - 90 * u); if (hash(q, k + 910) < 0.1 || B.g(sx, sy) >= MSKYM) continue; B.r(sx - 7, sy, 14, 2, MSTONE + 4); B.r(sx - 7, sy, 14, 1, MSTONE + 5); B.r(sx - 7, sy + 2, 14, 2, MSTONE + 2); B.r(sx - 6, sy + 4, 12, 2, MWALL); B.p(sx + (b > a ? 6 : -7), sy + 1, MSTONE + 3); }
    for (let q = 0; q < 400; q++) { const u = q / 400, sx = round(a + (b - a) * u), sy = round(y + 74 - 90 * u + sin(u * 40) * 1.5); if (B.g(sx, sy) < MSKYM) B.p(sx, sy, MWOOD + ((q >> 1) & 1 ? 4 : 2)); } }
  /* beams across the shaft with the lesser bells hung from them, and banners left to burn */
  if (wPreT(83)) yield 0; for (let k = 0, y = 410; y < RS - 90; k++, y += 196) { B.r(26, y, 468, 6, MWOOD + 2); B.r(26, y, 468, 1, MWOOD + 4); B.r(26, y + 5, 468, 1, MWOOD); for (let x = 60; x < 480; x += 47) { B.r(x, y, 2, 6, MIRON + 3); B.p(x, y + 1, MIRON + 5); }
    for (const bx of k % 2 ? [200, 330] : [120, 300, 410]) { w_chain(B, bx, y + 6, y + 14); for (let r = 0; r < 12; r++) { const hw = r < 2 ? 2 + r : r < 9 ? 4 + (r - 2) * 0.15 : 5 + (r - 9) * 1.3; for (let x = round(bx - hw); x <= round(bx + hw); x++) B.p(x, y + 14 + r, MGOLDM + (r === 9 ? 2 : x - bx > hw * 0.3 ? 4 : x - bx < -hw * 0.4 ? 1 : 3)); } B.p(bx + 2, y + 18, MGOLDM + 5); B.r(bx, y + 26, 1, 3, MIRON + 3); }
    const nx = k % 2 ? 70 : 440; B.r(nx - 1, y + 6, 20, 2, MIRON + 3); for (let r = 0; r < 54; r++) for (let x = 0; x < 18; x++) { if (r > 40 && hash(x, r + k) < (r - 40) / 16) continue; B.p(nx + x, y + 8 + r, r > 46 && hash(x + 3, r) < 0.4 ? MGL2 + 3 + (x % 2) : x === 0 ? MBLO + 1 : x > 14 ? MBLO + 4 : x % 6 === 2 ? MBLO + 2 : MBLO + 3); } B.r(nx + 6, y + 18, 6, 6, MGOLDM + 3); B.r(nx + 8, y + 15, 2, 12, MGOLDM + 4); }
  /* the belfry at the top: three open arches on the eclipse, the timber frame, and the great bell with no clapper in it */
  if (wPreT(84)) yield 0; yield* wFS(B, 26, 0, 494, 214, (x, y) => { for (const cx of [130, 260, 390]) { const a = abs(x - cx), ins = y < 78 ? hypot(a, 78 - y) < 46 : a < 46 && y < 176; if (ins) { const d = hypot(x - 398, y - 92); if (d < 15) return MSKYM; if (d < 17) return MSKYM + 11; if (d < 19 + sin(Math.atan2(y - 92, x - 398) * 9) * 1.5) return MSKYM + 10; return MSKYM + clamp(3 + floor(y / 34 + (fbm(x * 0.02, y * 0.06) - 0.5) * 3 + exp(-(d - 16) / 30) * 3), 2, 9); }
      const rim = y < 78 ? hypot(a, 78 - y) < 51 : a < 51 && y < 181; if (rim) return MSTONE + (y >= 176 ? 5 : x > cx ? 4 : 2); }
    const rw = floor(y / 12), o = (rw % 2) * 14, jx = (x + o) % 28; return y % 12 === 11 || jx === 0 ? MWALL + 1 : MWALL + 2 + (hash(floor((x + o) / 28), rw + 950) < 0.3 ? 1 : 0); });
  if (wPreT(85)) yield 0; B.r(26, 196, 468, 18, MSTONE + 2); B.r(26, 196, 468, 1, MSTONE + 5); B.r(26, 197, 468, 1, MSTONE + 4); for (let x = 40; x < 490; x += 22) B.r(x, 198, 1, 16, MSTONE + 1);
  if (wPreT(86)) yield 0; B.r(120, 14, 280, 9, MWOOD + 3); B.r(120, 14, 280, 1, MWOOD + 5); B.r(120, 22, 280, 1, MWOOD + 1); for (const px of [150, 362]) { B.r(px, -VY, 8, 14 + VY, MWOOD + 2); B.l(px + 4, 23, px + (px < 260 ? 40 : -36), 60, MWOOD + 2, 3); } B.r(246, 23, 28, 8, MIRON + 3); B.r(246, 23, 28, 1, MIRON + 5); B.r(252, 31, 16, 6, MIRON + 2);
  if (wPreT(87)) yield 0; for (let y = 0; y < 70; y++) { const hw = y < 8 ? 12 + y * 1.6 : y < 52 ? 25 + (y - 8) * 0.22 : 34.7 + (y - 52) * 1.5; for (let x = round(260 - hw); x < round(260 + hw); x++) { const u = (x - 260) / hw; B.p(x, 37 + y, MGOLDM + (y > 66 ? 1 : y === 52 || y === 12 ? 2 : u > 0.72 ? 3 : u > 0.38 ? 4 : u > 0.2 ? (y % 23 < 16 ? 5 : 4) : u < -0.6 ? 1 : u < -0.2 ? 2 : 3)); } B.p(round(260 - hw) - 1, 37 + y, MGOLDM); B.p(round(260 + hw), 37 + y, MGOLDM); }
  if (wPreT(88)) yield 0; yield* wFS(B, 200, 100, 320, 114, (x, y) => ((x - 260) / 56) ** 2 + ((y - 107) / 5) ** 2 < 1 ? MDRK + (y > 107 ? 2 : 0) : -1); B.r(259, 96, 3, 5, MIRON + 4); // the hook where the clapper hung
  if (wPreT(89)) yield 0; for (let y = 150; y < 214; y++) { const hw = y < 168 ? round(sqrt(max(0, 324 - (168 - y) ** 2))) : 18; B.r(475 - hw - 3, y, hw * 2 + 6, 1, MSTONE + 3); B.r(475 - hw, y, hw * 2, 1, MDRK); B.p(475 + hw + 2, y, MSTONE + 5); } // the way on, east
  /* the recess over the tower base (wTowerBase), where the strip takes over from the hall: the dark shaft, the posts of the empty cradle, and its stone head with two holes for the ropes */
  if (wPreT(90)) yield 0; { const y1 = RS - VY, y0 = y1 - 64; B.f(192, y0, 328, y1, (x, y) => { const a = abs(x - 260); if (y < y0 + 8) return MSTONE + (y === y0 ? 5 : y > y0 + 5 ? 1 : (x - 192) % 17 === 0 ? 1 : 3); if (a >= 60) return a >= 67 ? MSTONE + 1 : MSTONE + ((y - RS) % 19 === 0 ? 1 : x < 260 ? 4 : 2);
      const d = 60 - a, yy = y - RS + 200, rw = floor(yy / 12); if (d < 9) return yy % 12 === 0 ? MWALL : MWALL + (x < 260 ? 1 : 2); return MDRK; });
    for (const px of [220, 294]) { B.r(px, y0 + 8, 6, 56, MWOOD + 2); B.r(px, y0 + 8, 1, 56, MWOOD + 4); B.r(px + 5, y0 + 8, 1, 56, MWOOD + 1); for (let y = y0 + 12; y < y1; y += 11) B.p(px + 2, y, MWOOD + 1); }
    B.r(204, y0 + 8, 112, 6, MWOOD + 3); B.r(204, y0 + 8, 112, 1, MWOOD + 5); B.r(204, y0 + 13, 112, 1, MWOOD + 1); for (const ix of [219, 293]) { B.r(ix, y0 + 8, 8, 6, MIRON + 2); B.r(ix, y0 + 8, 8, 1, MIRON + 4); B.p(ix + 2, y0 + 10, MIRON + 5); } B.r(249, y0, 4, 8, MDRK); B.r(269, y0, 4, 8, MDRK); }
  if (wPreT(91)) yield 0; for (const rx of [250, 270]) { w_rope(B, rx, 108, RS); w_rope(B, rx + 1, 109, RS); }
  if (wPreT(92)) yield 0; const puff = [1, 2, 3].map(t => w_obj(22, 16, S => { S.e(7, 9, 6, 5, MDRK + t); S.e(14, 7, 6, 6, MDRK + t); S.e(11, 11, 8, 4, MDRK + max(1, t - 1)); S.e(15, 4, 3, 2, MDRK + min(4, t + 1)); S.e(5, 6, 2, 2, MDRK + min(4, t + 1)); }).cv());
  /* either side of the shaft: the tower wall cut through, heavy ashlar in shade with a string course and a slit now and then */
  if (wPreT(93)) yield 0; const SW = 72, SH = RS + H, sB = WPB(SW, SH); sB.f(0, 0, SW, SH, (x, y) => { const q = SW - 1 - x; if (q < 2) return MSTONE + (q ? 2 : 1); if (q < 5) return MWALL; const yy = y + 7, cs = yy % 380; if (cs < 4) return MSTONE + (cs === 0 ? 4 : cs === 3 ? 1 : 2);
    const row = floor(yy / 20), qq = q + (row % 2) * 18, bx = qq % 36, by = yy % 20, sl = yy % 190; if (q > 25 && q < 32 && sl > 58 && sl < 86) return q === 26 || q === 31 || sl === 59 || sl === 85 ? MSTONE + (sl === 85 ? 4 : 2) : MDRK; if (by === 0 || bx === 0) return MWALL;
    const h = hash(row, floor(qq / 36) + 900); return MWALL + (by === 1 ? (h < 0.5 ? 3 : 2) : h < 0.22 ? 1 : by > 16 ? 1 : 2); });
  if (wPreT(94)) yield 0; const sideL = sB.cv(), sideR = mk(SW, SH); { const c = sideR.getContext('2d'); c.translate(SW, 0); c.scale(-1, 1); c.drawImage(sideL, 0, 0); }
  if (wPreT(95)) yield 0; return { k: T.key, bc: B.cv(), puff, sideL, sideR, SW }; }
function wTowerInit() {
  const XT = T.tower.x, RS = T.tower.rise, x0 = XT - 260, F = WF, zi = T.zones.findIndex(z => z.climb), TA = WTWA && WTWA.k === T.key ? WTWA : (WTWA = wTowerArt()), { puff, sideL, sideR, SW } = TA;
  if (T.rain0 !== undefined) T.rain = T.rain0; T.rain0 = T.rain;
  const strip = mk(520, GY + RS + VY), sx = strip.getContext('2d'); sx.drawImage(TA.bc, 0, 0); sx.drawImage(hall, x0, 0, 520, GY + VY, 0, RS, 520, GY + VY);
  for (const k of ['cand', 'gl', 'sc', 'eyes', 'cages', 'drips']) F[k] = F[k].filter(o => o.x < x0 - 4); F.crows = F.crows.filter(c => c.hx < x0 - 4);
  T.zones[zi + 1].x = XT; wFireInit();
  F.tw = { strip, sideL, sideR, SW, led: wLedgeDefs(XT, RS), lsp: {}, puff, lit: null, rt: 0 };
  F.climb = WX = { k: 'tower', st: 0, t: 0, s: 0, acc: 0, fire: 0, drop: 0, seed: 7, zi, XT, R: RS, x0, fy: GY + 2 }; // fy: the flame line (world y), for whoever lights the shaft
}
/* the ledges, bottom to top: a zigzag of landings one easy jump apart, now and then a second one on the other side */
function wLedgeDefs(XT, RS) { const led = [], wd = twoP ? 80 : 62; for (let k = 0, h = 44; h <= RS + 90; k++, h += 40) { const u = (k * 72 + 72) % 720, tri = u < 360 ? u : 720 - u, x = XT - 180 + tri; led.push({ x, h, w: wd }); if ((twoP ? k % 2 === 1 : k % 3 === 1) && abs(2 * XT - x - x) > wd + 30) led.push({ x: 2 * XT - x, h, w: wd - 10 }); } return led; }
/* fire thrown up where something falls into it */
function wFireBurst(x, n) { for (let k = 0; k < n; k++) part(x + rnd(-10, 10), GY - rnd(0, 10), rnd(-90, 90), -rnd(60, 220), rnd(0.4, 1.2), k % 3 === 0 ? '#fff0a8' : k % 3 === 1 ? '#ffb030' : '#ff6a1e', { add: 1, g: 160 }); for (let k = 0; k < 5; k++) part(x + rnd(-12, 12), GY - 8, rnd(-30, 30), -rnd(40, 90), rnd(0.8, 1.5), '#1c0a0c', { s: 2 }); if (typeof star === 'function') star(x, GY - 10, 46, 1); if (typeof noise === 'function') noise(0.35, 260, 0.3, 0.8, 0, 90); }
/* make plats, the fire light and the rain agree with WF.climb; safe to call at any time, on either machine */
function wClimbSync() { const X = WX, F = WF; if (!X || X.k !== 'tower' || !F.tw) return; const D = F.tw.led, on = X.st >= 1;
  for (let k = 0; k < D.length; k++) { const d = D[k], y = GY - d.h + X.s, want = on && X.st < 4 && y > -14 - VY && y < GY - 9; /* at the top (st 4, 5) no climb ledge stays as a platform: the belfry floor is the arena */ let q = d.q && plats.includes(d.q) ? d.q : null;
    if (want) { if (!q) { q = d.q = { x: d.x, y, w: d.w, noch: 1, led: k + 1, id: 'ld' + k }; plats.push(q); } q.y = y; }
    else if (q) { d.q = null; plats = plats.filter(p => p !== q); if (X.st === 3) { wFireBurst(q.x - 14, 9); wFireBurst(q.x + 14, 9); for (let n = 0; n < 5; n++) part(q.x + rnd(-q.w / 2, q.w / 2), q.y, rnd(-40, 40), -rnd(0, 60), rnd(0.8, 1.4), '#2a1416', { g: 300, s: 2 }); } } }
  const lit = X.st === 2 || X.st === 3; if (lit && !F.tw.lit) { F.tw.lit = [-232, -116, 0, 116, 232].map(d => [X.XT + d, GY + 6, 74, 0]); ACC.push(...F.tw.lit); } if (lit) for (const a of F.tw.lit) a[3] = 0.95 * clamp(X.fire, 0, 1); if (lit && !F.tw.lit) { } else if (!lit && F.tw.lit) { const l = F.tw.lit; ACC = ACC.filter(a => !l.includes(a)); F.tw.lit = null; }
  T.rain = on ? null : T.rain0;
  /* the level's foreground dressing has no place in front of the shaft */
  const hide = X.st >= 1 && X.st <= 3; if (hide && fore !== F.tw.nofore) { F.tw.fore0 = fore; fore = F.tw.nofore || (F.tw.nofore = mk(fore.width, fore.height)); } else if (!hide && F.tw.fore0 && fore === F.tw.nofore) fore = F.tw.fore0; }
function wMech(dt) { const X = WX; if (!X || X.k !== 'tower') return; const h0 = H0, F = WF;
  if ((F.tw.fq === undefined || F.tw.fq.length) && (X.st > 0 || (heroes.some(h => h.x > X.XT - 900) && (F.tw.fc = (F.tw.fc | 0) + 1) % 12 === 1))) wTwFire(X.st > 0); // baked a piece at a time on the way to the tower
  if (X.st === 0) { if (lock && zoneI === X.zi) { X.st = 1; clearTimeout(talkTm); WCKP = act; wClimbSync(); say(T.tower.talk, () => { X.st = 2; X.t = 0; banner('KLOCKTORNET', 'KLÄTTRA. ELDEN STIGER'); if (typeof noise === 'function') noise(1.2, 300, 0.4, 0.6, 0, 80); }); } return; }
  wClimbSync(); if (X.st === 1 || X.st > 4) return;
  if (X.st === 4) { X.fire = max(0, X.fire - dt * 1.5); return; }
  if (X.st === 2) { X.t += dt; X.fire = min(1, X.t / 3.5); if (X.t >= 3.5) X.st = 3; }
  else { const v = 13 + 5 * min(1, X.s / X.R); X.acc += v * dt; let n = floor(X.acc); X.acc -= n; n = min(n, X.R - X.s);
    if (n > 0) { for (const q of plats) if (q.led) for (const h of heroes) if (h.st !== 'dead' && h.onG && abs(h.y - q.y) < 0.6 && abs(h.x - q.x) < q.w / 2 + 3) h.y = q.y + n; X.s += n; wClimbSync(); }
    X.fire = min(1, (X.R - X.s) / 40);
    if (X.drop < 2 && X.s > [200, 500][X.drop]) { X.drop++; for (let i = 0; i < (twoP ? 2 : 1); i++) spawn(X.drop === 2 && EDEF.garg ? 'garg' : 'wraith', X.XT + (i ? -150 : 150)); }
    if (X.fire >= 0.9) for (const h of heroes) if (h.st !== 'dead' && h.y > GY - 9 && !(h.inv > 0)) { /* burnt, and thrown up by the heat toward the nearest low ledge, with a moment's grace to get back on */
        let nx = X.XT, bd = 1e9; for (const q of plats) if (q.led && q.y > GY - 76 && abs(q.x - h.x) < bd) { bd = abs(q.x - h.x); nx = q.x; } const hp = h.hp; H0 = h; hurtHero(5, bd < 10 ? 0 : nx > h.x ? 1 : -1); if (h.hp < hp) { wFireBurst(h.x, 16); if (h.st !== 'dead') { h.vy = -320; h.vx = clamp((nx - h.x) * 1.3, -170, 170); h.inv = max(h.inv, 1.7); } } } H0 = h0;
    if (X.s >= X.R) { /* the top: the fire is shut out under the belfry floor, the fallen rise, and the boss zone takes the same arena */
      X.st = 4; banner('KLOCKSTAPELN', 'UNDER DEN STORA KLOCKAN'); if (typeof sfx !== 'undefined' && sfx.bell) sfx.bell();
      for (const x of heroes) if (x.st === 'dead' && alive().length) { x.x = alive()[0].x; x.y = GY; x.st = 'idle'; x.t = 0; x.hp = 40; x.inv = 2; star(x.x, GY - 20, 60); }
      lock = null; zoneI = X.zi + 1; waveI = 0; T.zones[zoneI].x = X.XT - LKB; /* the west wall of the arena, so game.js starts the boss zone in this same update wherever the heroes stand (h.x > z.x - 30) and nothing ever reads a far-off x; the update wrap below puts zone and lock on XT at the end of that update */ wClimbSync(); } }
  /* decoration: burning scraps coming down, smoke off the ledges about to go, the roar growing with the height */
  const f = X.fire, p = X.s / X.R;
  if (X.st === 3 && random() < dt * 3) part(X.x0 + 40 + random() * 440, -4 - VY, rnd(-20, 20), rnd(40, 90), 3, random() < 0.5 ? '#ff8a2a' : '#e8441a', { g: 120, s: 2, add: 1 });
  for (const q of plats) if (q.led && q.y > GY - 62 && random() < dt * (q.y > GY - 36 ? 26 : 9)) part(q.x + rnd(-q.w / 2, q.w / 2), q.y - 1, rnd(-8, 8), -rnd(20, 60), rnd(0.5, 1.1), q.y > GY - 36 && random() < 0.5 ? '#ff8a2a' : '#2a1416', {});
  F.tw.rt -= dt; if (F.tw.rt <= 0 && f > 0.2) { F.tw.rt = rnd(0.45, 0.8); if (typeof noise === 'function') noise(0.8, 110 + 160 * p, (0.05 + 0.13 * p) * f, 0.5, 0, 60);
    for (const q of plats) if (q.led && q.y > GY - 40 && !q.crk) { q.crk = 1; if (typeof tone === 'function') tone(140, 70, 0.3, 0.12, 'sawtooth'); } }
}
/* the walls either side of the shaft shut like a portcullis when the door closes: seven held steps, each 70 ms, falling faster, then they strike the floor.
   Local decoration on the wall clock (the game may be standing still in a dialogue); someone who arrives with the climb already running sees them shut. */
function wTwShut(tw, X) { const now = performance.now(); if (tw.sw0 === undefined) { tw.sw0 = X.st >= 2 ? now - 9999 : now; if (X.st >= 2) tw.swL = 1; } const k = floor((now - tw.sw0) / 70), HS = [26, 62, 110, 170, 242, 318, H];
  if (k >= 6 && !tw.swL) { tw.swL = 1; shake = max(shake, 5); try { if (typeof noise === 'function') noise(0.3, 300, 0.5); if (typeof dust === 'function') { dust(X.x0 - 30, 8); dust(X.x0 + 550, 8); } } catch (e) { } } return HS[clamp(k, 0, 6)]; }
function wMechBack(cx) { const X = WX, F = WF; if (!X || X.k !== 'tower' || !F.tw) return; const tw = F.tw, x0 = round(X.x0 - cx), f = X.fire, FI = WFIRE, li = f /* the fire rises as one sea, level from wall to wall */;
  if (X.s > 0) g.drawImage(tw.strip, 0, X.R - X.s, 520, GY + VY, x0, -VY, 520, GY + VY);
  /* the tower wall in section either side of the shaft, solid to the edges and to the bottom of the picture, from the moment the door shuts */
  if (X.st >= 1) { const sh = wTwShut(tw, X), sy = X.R - X.s + H - sh; for (let k = 1; k <= 3 && x0 - tw.SW * (k - 1) > 0; k++) { const xl = x0 - tw.SW * k, xr = x0 + 520 + tw.SW * (k - 1); g.drawImage(tw.sideL, 0, sy, tw.SW, sh, xl, -VY, tw.SW, sh); g.drawImage(tw.sideR, 0, sy, tw.SW, sh, xr, -VY, tw.SW, sh);
      /* while it falls: an iron-shod foot with teeth leads the stone down */
      if (sh < H) for (const xx of [xl, xr]) { const yb = sh - VY; R(xx, yb - 6, tw.SW, 6, '#14121c'); R(xx, yb - 6, tw.SW, 1, '#5e5c78'); R(xx, yb - 5, tw.SW, 1, '#383646'); R(xx, yb - 1, tw.SW, 1, '#050308'); for (let q = 4; q < tw.SW - 4; q += 12) { R(xx + q, yb - 4, 2, 2, '#a8a6c2'); R(xx + q + 5, yb, 3, 3, '#14121c'); R(xx + q + 6, yb + 3, 1, 2, '#14121c'); R(xx + q + 5, yb, 1, 3, '#383646'); } } } }
  if (X.st >= 4 && gateOpen) { const gx = round(L - 46 - cx); for (let i = -14; i <= 14; i += 2) { const hh = round(40 + sin(time * 6 + i) * 14); R(gx + i, GY - hh, 2, hh, i % 4 ? T.ramp[9] : T.ramp[11]); } }
  if (f > 0) { if (!tw.smk) wTwFire(1); const fr = floor(time * 11), jt = floor(time * 9);
    /* the piers take the fire on their inner faces: three stepped tones that jump with the flames, hottest low down */
    if (f > 0.3) for (const [px, ex] of [[x0 + 23, x0 + 25], [x0 + 494, x0 + 494]]) { const h1 = round((50 + 10 * hash(jt, px)) * f), h2 = round((104 + 12 * hash(jt, px + 1)) * f), h3 = round((170 + 14 * hash(jt, px + 2)) * f);
      R(px, GY - h3, 3, h3 - h2, '#600e22'); R(px, GY - h2, 3, h2 - h1, '#821426'); R(px, GY - h1, 3, h1, '#a82a0e'); R(ex, GY - h1, 1, h1, '#d86a24'); }
    /* heat on the masonry: four flat warm steps up the wall between the piers, their edges cut in 4 px stairs that roll with the flames */
    g.globalCompositeOperation = 'lighter'; for (const [hh, a] of [[190, 0.06], [140, 0.07], [96, 0.08], [60, 0.1]]) { g.fillStyle = 'rgba(255,96,32,' + (a * f).toFixed(3) + ')'; const jp = hash(jt, hh) < 0.3 ? 4 : 0; for (let c = 26; c < 494; c += 12) { const hc2 = (round(hh * (0.72 + 0.2 * sin(c * 0.027 + time * 1.3 + hh) + 0.08 * sin(c * 0.11 - time * 2.1 + hh)) / 4) * 4 + jp) * f | 0; g.fillRect(x0 + c, GY - hc2, 12, hc2); } } g.globalCompositeOperation = 'source-over';
    /* birds that roosted in the shaft, fleeing upward past the climbers */
    if (X.st === 3 && F.spr.up) for (let k = 0; k < 5; k++) { const ph = k * 1.9 + X.seed, cyc = (time * 0.11 + k * 0.23) % 1; if (cyc > 0.55) continue; const y = round(GY - 30 - cyc / 0.55 * 230), x = x0 + 70 + round(hash(k + floor(time * 0.11 + k * 0.23), 5) * 380 + sin(time * 3 + ph) * 16); g.drawImage(F.spr[sin(time * 24 + ph) > 0 ? 'up' : 'dn'][k & 1], x - 6, y - 6); }
    /* smoke: dense clumps leaving the tips, larger and thinner (dithered, never faded) as they climb the shaft */
    for (let k = 0; k < 12; k++) { const c0 = time * (0.1 + (k % 3) * 0.03) + k * 0.37, cyc = c0 % 1; if (cyc > f) continue; const sm = tw.smk[cyc < 0.25 ? 0 : cyc < 0.55 ? 1 : cyc < 0.86 ? 2 : 3], y = round(GY - 40 - cyc * 215), x = x0 + 46 + round(hash(k, floor(c0) + 9) * 420 + sin(time * 0.8 + k * 2) * 10 + cyc * 24); g.drawImage(sm, x - (sm.width >> 1), y - (sm.height >> 1)); }
    /* the far row of the fire, dim and tall, behind everyone and between the piers */
    wFireLay(tw.fb[fr & 7], x0 - tw.FO, GY + 3 - 84, li, 150, tw.FO + 26, tw.FO + 494, tw.FO); }
  /* the ledges: sound, then charred, then alight and shaking before they go */
  for (const q of WPL || plats) { if (!q.led) continue; const v = f > 0 && q.y > GY - 36 ? 2 : f > 0 && q.y > GY - 62 ? 1 : 0, key = q.w * 4 + v, s = tw.lsp[key] || (tw.lsp[key] = wLedgeSpr(q.w, v)), X1 = round(q.x - q.w / 2 - cx) + (v === 2 ? round(sin(time * 43 + q.x)) : 0), y = round(q.y);
    g.drawImage(s, X1 - 1, y);
    if (f > 0) { const ul = 0.5 + 0.5 * sin(time * 13 + q.x); R(X1 + 2, y + 9, q.w - 4, 1, ul > 0.6 ? '#ff8a2a' : '#c8481a'); if (q.y > GY - 110) R(X1 + 8, y + 10, q.w - 16, 1, '#a82a0e'); }
    if (v === 2) wFireRow(FI.main, X1 + 2, y + 2, q.w - 4, q.led * 53, 0.55, q.led); } }
function wMechFront(cx) { const X = WX, F = WF; if (!X || X.k !== 'tower' || !F.tw) return; const f = X.fire, x0 = round(X.x0 - cx), FI = WFIRE, fr = floor(time * 11), li = f /* the fire rises as one sea, level from wall to wall */;
  /* the foot of the tower wall, over the nave floor either side */
  if (X.st >= 1 && F.tw.swL) for (let k = 1; k <= 3 && x0 - F.tw.SW * (k - 1) > 0; k++) { g.drawImage(F.tw.sideL, 0, X.R - X.s + GY + VY, F.tw.SW, HW - GY, x0 - F.tw.SW * k, GY, F.tw.SW, HW - GY); g.drawImage(F.tw.sideR, 0, X.R - X.s + GY + VY, F.tw.SW, HW - GY, x0 + 520 + F.tw.SW * (k - 1), GY, F.tw.SW, HW - GY); }
  if (f > 0) { const tw = F.tw, o = x0 - tw.FO; if (!tw.smk) wTwFire(1);
    /* the wall of fire in front of the feet, from edge to edge of the picture: body, tongues, and the big near tongues */
    wFireLay(tw.fw[fr & 7], o, GY + 18 - 80, li, 136, 0, 0, tw.FO); wFireLay(tw.body[floor(time * 7) & 15], o, GY + 2, li, 136, 0, 0, tw.FO); wFireLay(tw.ff[(fr + 3) & 7], o, HW + 8 - 72, li, 136, 0, 0, tw.FO);
    /* embers streaming up on curved paths: white-hot as they leave the fire, orange, then a dull red before they go out */
    for (let k = 0; k < 40; k++) { const sp = 0.22 + hash(k, 71) * 0.3, cyc = (time * sp + hash(k, 72)) % 1; if (cyc > f) continue; const bx = hash(k + floor(time * sp + hash(k, 72)), 73) * (W - 12) + 6, y = round(GY - 16 - cyc * (120 + hash(k, 74) * 110)), x = round(bx + sin(cyc * (5 + hash(k, 75) * 6) + k) * (6 + 22 * cyc) + cyc * cyc * (hash(k, 76) - 0.5) * 60);
      if (cyc > 0.7 && ((fr + k) & 1)) continue; R(x, y, cyc < 0.25 && k % 3 === 0 ? 2 : 1, 1, cyc < 0.22 ? '#fff0a8' : cyc < 0.5 ? '#ffb030' : cyc < 0.75 ? '#ff6a1e' : '#a81c0c'); if (cyc < 0.4 && k % 4 === 0) R(x, y + 1, 1, 1, '#ff6a1e'); }
    /* glowing ash, drifting down slowly through it all */
    for (let k = 0; k < 10; k++) { const cyc = (time * 0.09 + hash(k, 81)) % 1, x = x0 + 30 + round(hash(k, 82) * 460 + sin(time * 0.9 + k) * 10), y = round(cyc * GY); if ((fr + k * 3) % 5) R(x, y, 1, 1, k % 2 ? '#d02c12' : '#ffb030'); }
 }
  /* how far there is to go: a mark on the left pier, the bell at the top of it, the fire at the foot */
  if (X.st >= 2 && X.st <= 3) { const gx = x0 + 34, top = 34, bot = 150, my = round(bot - (bot - top) * X.s / X.R); R(gx, top, 1, bot - top, '#2e0918'); for (let y = top; y <= bot; y += 29) R(gx - 1, y, 3, 1, '#600e22');
    R(gx - 3, top - 9, 7, 2, '#c8963c'); R(gx - 2, top - 11, 5, 2, '#c8963c'); R(gx - 4, top - 7, 9, 2, '#ffe08a'); R(gx, top - 5, 1, 2, '#9a6c1c');
    R(gx - 2, bot + 3, 5, 3, '#e8441a'); R(gx - 1, bot + 1, 3, 2, '#ff8a2a'); R(gx, bot - 1 - (fr & 1), 1, 2, '#ffc848'); R(gx - 3, my - 1, 7, 3, '#050207'); R(gx - 2, my, 5, 1, '#ffe8b4'); } }
/* the engine side of the climb: keep the arena locked on the climb zone while it lasts, then hand the same arena to the boss zone */
if (typeof update === 'function') { const u0 = update; update = function (dt) { const r = u0.apply(this, arguments), X = WX;
    if (X && X.k === 'tower') { if (X.st >= 1 && X.st <= 3) { if (!lock) lock = [X.XT - LKB, X.XT + LKB]; zoneI = X.zi; if (waveI > T.zones[X.zi].w.length - 3) waveI = 0; }
      else if (X.st === 4 && lock) { lock = [X.XT - LKB, X.XT + LKB]; T.zones[X.zi + 1].x = X.XT; X.st = 5; } } return r; }; }
/* nothing but the tower's own words may open a dialogue while the climb runs: a dialogue would freeze the heroes over the fire */
if (typeof say === 'function') { const s0 = say; say = function (lines, cb) { const X = WX; if (X && X.k === 'tower' && X.st >= 2 && X.st <= 3) { if (cb) cb(); return; } return s0.apply(this, arguments); }; }
/* checkpoint: once the tower has been reached, a death starts again at its foot instead of at the cathedral door */
let WCKP = -1;
if (typeof startAct === 'function') { const a1 = startAct; startAct = function (i, fresh) { const ck = fresh && i === WCKP; if (!ck) WCKP = -1; const r = a1.apply(this, arguments), X = WX;
    if (ck && X && X.k === 'tower') { clearTimeout(talkTm); if (npc) npc.leave = true; zoneI = X.zi; waveI = 0; heroes.forEach((h, k) => { h.x = X.XT - 150 - k * 18; h.y = GY; }); camX = clamp(X.XT - 150 - W / 2, 0, L - W); banner('KLOCKTORNET', 'VID TORNETS FOT'); } return r; }; }

/* ---------- the plague town: the sluice gives way ----------
   When the heroes pass the sluice its gate bursts, and from then on the canal comes down the street in surges. Each
   surge is announced (a rumble, foam running ahead over the cobbles, the water creeping up), then a wave front rolls in
   from the sluice and the street is under water for a few seconds; whoever stands in it is hurt and swept along. The
   lamp-lit landings along the houses are dry. It ends when the boss arena locks.
   STATE: one plain object, WF.flood (also WX in this act), numbers only: { k:'flood', st, t, lvl, n, dr, x0, x1 }.
     st 0 not yet reached, 1 the watcher speaks, 2 running, 3 draining (the boss arena has locked), 4 over
     t  seconds into the current cycle (st 2)   n  surges so far   dr 1..0 while draining   x0,x1  the stretch
     lvl  the water level in the middle of the stretch, for whoever wants one number
   The height of the water at any x is a pure function of the state: wFloodAt(X, x). The cycle is WFLT: calm, warning,
   the front rolling in, high water, fall. Landings are plats tagged fl:1, rebuilt by wFloodSync(). Everything floating,
   foaming and sounding is decoration. */
const WFLM = '#33421a', WFLT = [5, 2.6, 1.1, 2.2, 1.2], WFLP = 12.1, WFLH = 22, WFLC = ['#141a0c', '#2a3416', '#465820', '#74862e', '#b4c050', '#f0f4c4'];
function wFloodAt(X, x) { if (X.st < 2 || X.st > 3) return 0; const [a, b, c, d, e] = WFLT, t = X.t, ed = clamp((x - (X.x0 - 36)) / 30, 0, 1) * clamp((X.x1 + 16 - x) / 24, 0, 1); let l;
  if (t < a) l = 0.08; else if (t < a + b) l = 0.08 + 0.16 * (t - a) / b;
  else if (t < a + b + c) { const q = X.x0 - 40 + (X.x1 - X.x0 + 130) * (t - a - b) / c - x; l = q < 0 ? 0.24 : 0.24 + 0.76 * min(1, q / 22) + 0.4 * exp(-(((q - 12) / 9) ** 2)); }
  else if (t < a + b + c + d) l = 1; else l = max(0.08, 1 - 0.92 * (t - a - b - c - d) / e);
  return l * ed * X.dr; }
function wFloodVis(X, x) { const l = wFloodAt(X, x); if (x < X.x1 - 12 || X.st < 2 || X.st > 3) return l; const u = (x - (X.x1 - 12)) / 170; return u >= 1 ? 0 : max(l, wFloodAt(X, X.x1 - 12) * (1 - u) * (1 - u) * (0.7 + 0.3 * (1 - u))); }
function wFloodInit() { const D = T.flood, F = WF; plats = plats.filter(q => q.x + q.w / 2 < D.x0 - 118 || q.x - q.w / 2 > D.x1 + 10); // and nothing hides the sluice house props = props.filter(p => p.x < D.x0 - 104 || p.x > D.x0 - 4); // nothing stands in front of the sluice gate
  F.fl = { lsp: {}, rt: 0, warned: -1, ft: 0 }; F.flood = WX = { k: 'flood', st: 0, t: 0, lvl: 0, n: 0, dr: 1, x0: D.x0, x1: D.x1 }; wFloodSync();
  for (const q of plats) if (q.fl) ACC.push([q.x + q.w / 2 - 7, q.y - 14, 30, 0.8]);
  /* what the water carries: a barrel, a plank, a swimming rat, a shrouded body, a crate */
  F.fl.deb = [w_obj(11, 9, S => { S.e(5, 4, 5, 4, MWOOD + 3); S.r(1, 2, 9, 1, MIRON + 4); S.r(1, 6, 9, 1, MIRON + 3); S.r(3, 1, 5, 1, MWOOD + 5); S.p(8, 3, MWOOD + 4); S.edge(); }),
    w_obj(14, 3, S => { S.r(0, 1, 14, 2, MWOOD + 3); S.r(1, 0, 12, 1, MWOOD + 5); S.p(4, 1, MIRON + 4); S.p(10, 1, MIRON + 4); }),
    w_obj(10, 4, S => { S.r(2, 1, 5, 2, MDRK + 3); S.r(6, 0, 3, 2, MDRK + 3); S.p(9, 1, MFLESH + 3); S.p(7, 0, MBLO + 4); S.r(0, 2, 2, 1, MFLESH + 2); }),
    w_obj(20, 6, S => { S.e(10, 3, 9, 2.6, MRAG + 4); S.r(4, 1, 11, 1, MRAG + 5); S.e(17, 3, 2.4, 2.4, MRAG + 5); S.r(6, 2, 1, 3, MRAG + 2); S.r(12, 2, 1, 3, MRAG + 2); S.p(1, 3, MRAG + 3); S.edge(); }),
    w_obj(9, 8, S => { S.r(0, 0, 9, 8, MWOOD + 3); S.r(0, 0, 9, 1, MWOOD + 5); S.r(0, 7, 9, 1, MWOOD + 1); S.l(1, 1, 7, 6, MWOOD + 2, 1); S.r(8, 1, 1, 6, MWOOD + 4); })].map(S => S.cv());
  /* the gate after it has burst: a torn hole in the oak, splinters round it */
  F.fl.gate = w_obj(84, 104, S => S.f(14, 30, 70, 102, (x, y) => { const r = ((x - 42) / 21) ** 2 + ((y - 74) / 30) ** 2 + (hash(x >> 1, y >> 2) - 0.5) * 0.4; return r < 1 ? MDRK + (r < 0.6 ? 0 : 1) : r < 1.22 && hash(x, y + 7) < 0.45 ? MWOOD + (hash(x, y) < 0.5 ? 5 : 4) : -1; })).cv(); }
function wFloodSync() { const X = WX; if (!X || X.k !== 'flood') return; if (plats.some(q => q.fl)) return; for (let x = X.x0 + 44, k = 0; x < X.x1 - 20; x += 88, k++) plats.push({ x, y: GY - (k % 2 ? 50 : 40), w: 54, noch: 1, led: -1, fl: 1, id: 'fl' + k }); } // id: the same landing has the same name on every machine
function wFlood(dt) { const X = WX; if (!X || X.k !== 'flood') return; const F = WF, h0 = H0, C = WFLC; wFloodSync();
  if (X.st === 0) { if (heroes.some(h => h.st !== 'dead' && h.x > X.x0)) { X.st = 1; say(T.flood.talk, () => { X.st = 2; X.t = WFLT[0] - 1.5; banner('SLUSSEN BRISTER', 'UPP UR VATTNET');
        /* the gate goes: oak and iron thrown down the street, the first water behind it */
        const gx = X.x0 - 54; if (typeof rubble === 'function') rubble(gx, GY - 6, GY - 66, 14, 1); for (let k = 0; k < 40; k++) part(gx + rnd(-16, 16), GY - rnd(8, 70), rnd(30, 260), -rnd(20, 200), rnd(0.6, 1.5), k % 4 === 0 ? C[5] : k % 4 === 1 ? C[4] : k % 2 ? '#6a4628' : '#3e2816', { g: 420, s: k % 4 < 2 ? 1 : 3 });
        shake = max(shake, 7); if (typeof noise === 'function') { noise(0.5, 500, 0.5, 0.7, 0, 60); noise(2, 110, 0.35, 0.4, 0, 60); } if (typeof tone === 'function') tone(90, 40, 0.7, 0.2, 'sawtooth'); }); } return; }
  if (X.st === 1 || X.st === 4) return;
  if (X.st === 2) { const z = T.zones[zoneI]; if (lock && z && z.boss) X.st = 3; else { X.t += dt; if (X.t >= WFLP) { X.t -= WFLP; X.n++; } } }
  if (X.st === 3) { X.dr = max(0, X.dr - dt * 0.7); if (X.dr <= 0) { X.st = 4; X.lvl = 0; return; } }
  X.lvl = wFloodAt(X, (X.x0 + X.x1) / 2);
  for (const h of heroes) if (h.st !== 'dead' && h.x > X.x0 - 20 && h.x < X.x1 + 10 && !(h.inv > 0)) { const l = wFloodAt(X, h.x), wy = GY - l * WFLH; if (l <= 0.8 || h.y <= wy + 8) continue; const hp = h.hp; H0 = h; hurtHero(7, 1);
      if (h.hp < hp) { for (let k = 0; k < 14; k++) part(h.x + rnd(-8, 8), wy, rnd(-70, 90), -rnd(60, 190), rnd(0.4, 0.9), k % 3 ? C[4] : C[5], { g: 420 }); if (h.st !== 'dead') h.inv = max(h.inv, 1.1); } } H0 = h0;
  /* decoration and sound */
  const [a, b, c] = WFLT, warn = X.st === 2 && X.t > a && X.t < a + b, roll = X.st === 2 && X.t >= a + b && X.t < a + b + c;
  if (warn && F.fl.warned !== X.n) { F.fl.warned = X.n; if (typeof noise === 'function') noise(2.4, 90, 0.3, 0.3, 0, 60); if (typeof tone === 'function') tone(70, 50, 1.2, 0.14, 'sawtooth'); shake = max(shake, 2); }
  if (warn) shake = max(shake, 0.8);
  if (roll) { const xf = X.x0 - 40 + (X.x1 - X.x0 + 130) * (X.t - a - b) / c; shake = max(shake, 2.5); if (xf < X.x1) for (let k = 0; k < 3; k++) part(xf - rnd(4, 18), GY - rnd(14, 34), rnd(40, 200), -rnd(40, 170), rnd(0.3, 0.8), k ? C[5] : C[4], { g: 420 }); }
  if (X.lvl > 0.3) { F.fl.rt -= dt; if (F.fl.rt <= 0) { F.fl.rt = 0.5; if (typeof noise === 'function') noise(0.6, 160, 0.14 * min(1, X.lvl), 0.5, 0, 70); } }
}
/* the water from screen x a to b: a broken wave line with foam on the crests, a lit band under the surface, moving
   glints, shadow at the bed. dim: the far side, drawn behind everyone a little higher */
function wWater(X, cx, a, b, dim) { const C = WFLC, tm = time, gl = floor(tm * 28); const wt = WF.fl.wt || (WF.fl.wt = [0, 1].map(p => { const c = mk(2, 5), q = c.getContext('2d'); q.fillStyle = C[3]; q.fillRect(0, 0, 2, 1); for (let y = 1; y < 4; y++) q.fillRect((y + p) & 1, y, 1, 1); q.fillStyle = C[2]; q.fillRect((p + 1) & 1, 3, 1, 1); q.fillRect(0, 4, 2, 1); return c; }));
  for (let x = a & ~1; x < b; x += 2) { const wx = x + cx, l = wFloodVis(X, wx); if (l < 0.03) continue; const am = min(1, l * 1.6), sp = tm * (2 + 3 * am),
      s = (sin(wx * 0.09 - sp * 2 + (dim ? 2 : 0)) * 1.8 + sin(wx * 0.23 - sp * 3.1) * 1.2 + sin(wx * 0.045 + sp) * 2) * am, y = round(GY - l * WFLH - s - (dim ? 4 : 0)), bot = GY + 2; if (y >= bot) continue;
    if (dim) { R(x, y, 2, bot - y, C[1]); R(x, y, 2, 1, C[3]); continue; }
    const crest = s > 1.5 * am || l > 1.06, deep = bot - y > 9; /* the top rows are every other pixel, so legs and the far water show through the surface */
    if (deep) { g.drawImage(wt[(y + (x >> 1)) & 1], x, y + 1); const d1 = y + 10 + round(sin(wx * 0.07 - tm * 2.2) * 1.4), ut = bot - 6 + round(sin(wx * 0.05 + tm * 1.3) * 1.2);
      /* under the lit skin: olive, then a darker green a step down (one dithered row between), then the undertow, a broken near-black line dragging east over the bed's shadow */
      R(x, y + 6, 2, bot - y - 6, C[2]); if (d1 < ut) { R(x, d1, 2, ut - d1, WFLM); R(x + ((d1 + (x >> 1)) & 1), d1 - 1, 1, 1, WFLM); } if (ut > y + 6) { R(x, ut, 2, bot - ut, C[1]); if (((wx - floor(tm * 46)) >> 2) % 7 > 1) R(x, ut, 2, 1, C[0]); if (((wx - floor(tm * 30)) >> 3) % 5 === 0) R(x, ut + 2, 2, 1, C[0]); } }
    else R(x, y, 2, bot - y, C[2]); R(x, y, 2, 1, crest ? C[5] : C[4]);
    if (bot - y > 3) { if (!deep || crest) R(x, y + 1, 2, crest ? 2 : 1, C[3]); if (l > 1.06 && hash(wx >> 1, gl >> 1) < 0.6) R(x, y - 2 - (hash(wx, gl) < 0.4 ? 1 : 0), 2, 2, C[5]); }
    if (bot - y > 8) { if (((wx + gl) >> 2) % 5 < 2) R(x, y + 4 + ((wx >> 4) & 1), 2, 1, C[3]); if (((wx * 3 + gl * 2) >> 3) % 7 === 0) R(x, y + 8 + ((wx >> 3) % 3) * 2, 2, 1, C[3]); } } }
const wFloodY = (X, wx) => GY - wFloodAt(X, wx) * WFLH;
function wFloodBack(cx) { const X = WX, F = WF; if (!X || X.k !== 'flood') return; const C = WFLC, a = max(0, round(X.x0 - 40 - cx)), b = min(W, round(X.x1 + 160 - cx)), gx = round(X.x0 - 96 - cx);
  /* before the gate goes: water forcing the seams. Two sprays (a third while the watcher speaks), each an arc in three frames, and the wet it leaves at the foot */
  if (X.st < 2 && gx > -90 && gx < W) { const fr = floor(time * 9) % 3, hot = X.st === 1;
    for (const [jx, jy, dir, ln, k] of [[30, 58, -1, 15, 0], [55, 44, 1, 19, 1], [43, 70, 1, 12, 2]]) { if (k === 2 && !hot) continue; const n = ln + fr * 2 + (hot ? 5 : 0), ox = gx + jx, oy = GY - 104 + jy;
      for (let q = 0; q < n; q++) { const u = q / n, px = ox + dir * round(q * (0.9 + 0.12 * fr)), py = oy + round(u * u * (GY - oy - 2) * (0.55 + 0.1 * ((fr + k) % 3))) - (q < 4 ? 1 : 0); if (py > GY) break; const th = q < n * 0.35 ? 3 : 2; R(px, py, 2, th, q < n * 0.6 ? C[4] : C[3]); if (q < n * 0.7 && (q + fr) % 4 !== 3) R(px, py, 1 + (q < 4 ? 1 : 0), 1, C[5]); if (q > n * 0.45 && (q + fr + k) % 3 === 0) R(px + dir * 2, py + 3 + (q & 1), 1, 2, C[4]); }
      R(ox - 1, oy - 1, 3, 3, C[5]); { const sx = ox + dir * round(n * 0.95); R(sx - 4 + fr, GY - 1, 9 + fr, 2, C[4]); R(sx - 2, GY - 3 - (fr & 1), 2, 2, C[5]); R(sx + 2 - fr, GY - 2, 2, 1, C[5]); R(sx - 5 - fr, GY - 2 - fr, 1, 1, C[5]); R(sx + 5 + fr, GY - 3, 1, 1, C[4]); } }
    for (let k = 0; k < 6; k++) R(gx + 22 + k * 8 + ((fr + k) % 3), GY + (k & 1), 4, 1, k % 2 ? C[3] : C[2]); }
  /* the burst gate and the water pouring through it */
  if (X.st >= 2 && gx > -90 && gx < W) { g.drawImage(F.fl.gate, gx, GY - 104); const p = X.st === 2 ? clamp(wFloodAt(X, X.x0 + 60) + 0.3, 0.3, 1) : X.dr * 0.3, d = floor(time * 80);
    if (X.st < 4) for (let k = 0; k < 17; k++) { if (hash(k, 40) > p) continue; const x = gx + 26 + k * 2, top = GY - 104 + 50 + round(abs(k - 8) * 1.6 + hash(k, 41) * 8); R(x, top, 2, GY + 1 - top, hash(k, 44) < 0.5 ? C[3] : C[2]); for (let y = top + (d + k * 7) % 22 - 8; y < GY - 2; y += 22) if (y >= top) { R(x, y, 2, 7, C[4]); R(x, y + 5, 2, 2, C[5]); } }
    if (X.st < 4) for (let k = 0; k < 26; k++) { const fr = floor(time * 12 + k * 0.4), x = gx + 20 + round(hash(k, 42) * 50), y = GY - round(hash(k, 43 + fr) * 14 * p); R(x, y, 1 + (k & 1), 1 + ((k >> 1) & 1), hash(k, fr) < 0.4 ? C[5] : C[4]); } }
  if (X.st >= 2 && X.st < 4 && b > a) wWater(X, cx, a, b, 1);
  /* the landings along the houses: pale scrubbed decks on posts, each with its lamp: the dry places */
  for (const q of WPL || plats) { if (!q.fl) continue; const X1 = round(q.x - q.w / 2 - cx), y = round(q.y); if (X1 > W + 8 || X1 + q.w < -8) continue; const s = F.fl.lsp[q.w] || (F.fl.lsp[q.w] = wLedgeSpr(q.w, 0)), py = y + 10;
    for (const px of [X1 + 5, X1 + q.w - 8]) { R(px, py, 4, GY - py, '#241a14'); R(px + 3, py, 1, GY - py, '#4a3826'); R(px, py, 1, GY - py, '#120c0a'); for (let yy = py + 6; yy < GY; yy += 11) R(px, yy, 4, 1, '#5a5a62'); }
    g.drawImage(s, X1 - 1, y); R(X1, y, q.w, 1, '#d8d0a8'); R(X1, y + 1, q.w, 1, '#a8a07c'); for (let x = X1 + 6; x < X1 + q.w; x += 13) R(x, y, 1, 2, '#6a644c');
    const lx = X1 + q.w - 8, fl = sin(time * 9 + q.x) > -0.7; R(lx, y - 16, 2, 16, '#2a2018'); R(lx + 1, y - 16, 1, 16, '#5a4630'); R(lx - 4, y - 17, 6, 1, '#2a2018'); R(lx - 5, y - 16, 4, 6, '#1a140e'); R(lx - 4, y - 15, 2, 4, fl ? '#fff2a0' : '#e8c850'); R(lx - 4, y - 12, 2, 1, '#e8a030');
    wglow(lx - 3, y - 13, 20, '240,220,110', 0.3 + 0.05 * sin(time * 11 + q.x)); } }
function wFloodFront(cx) { const X = WX, F = WF; if (!X || X.k !== 'flood' || X.st < 2) return; const C = WFLC, [ta, tb, tc, td, te] = WFLT, a = max(0, round(X.x0 - 40 - cx)), b = min(W, round(X.x1 + 160 - cx)), warn = X.st === 2 && X.t > ta && X.t < ta + tb, span = X.x1 - X.x0 + 40;
  if (b <= a) return;
  /* wet shine left on the cobbles once the water has been through */
  if (X.n > 0 || X.t > ta + tb + tc || X.st > 2) for (let k = 0; k < 46; k++) { const wx = X.x0 - 10 + hash(k, 88) * span, x = round(wx - cx); if (x < a || x >= b || hash(k, floor(time * 2.5 + k * 0.3)) < 0.35) continue; if (X.st < 4 && wFloodAt(X, wx) > 0.3) continue; R(x, GY + 1 + (k % 4), 3 + (k % 3) * 2, 1, k % 5 === 0 ? '#a8c8b0' : '#4e6e62'); }
  /* the warning: foam running ahead over the cobbles, and a mark that fills as the surge comes */
  if (warn) { const u = (X.t - ta) / tb; for (let k = 0; k < 26; k++) { const wx = (hash(k, 95) * 460 + time * (120 + hash(k, 96) * 90)) % 460, x = round(X.x0 - 20 + wx - cx), y = GY - 1 + (k % 4); if (x >= a && x < b) { R(x, y, 4 + (k % 3) * 2, 1, k % 3 ? C[4] : C[5]); if (k % 4 === 0) R(x + 2, y - 1, 2, 1, C[5]); } }
    if ((floor(time * 6) & 1) || u < 0.5) { const mx = W >> 1, my = 40; R(mx - 26, my, 52, 5, '#050207'); R(mx - 25, my + 1, round(50 * u), 3, u > 0.7 ? C[5] : C[4]); for (let k = -1; k <= 1; k++) { R(mx + k * 14 - 3, my - 7, 2, 2, C[4]); R(mx + k * 14 - 1, my - 9, 2, 2, C[5]); R(mx + k * 14 + 1, my - 7, 2, 2, C[4]); } } }
  if (X.st === 4) return;
  /* the gate's planks: thrown out when it bursts (seen here in the first moments of st 2, so every machine throws its own), they fall, strike the cobbles once, and the water takes them */
  { const fl = F.fl, dtm = clamp(time - (fl.gt0 || time), 0, 0.05); fl.gt0 = time; if (!fl.gd && X.st === 2 && X.n === 0 && X.t < WFLT[0] - 1.1) { fl.gd = 1; fl.gib = []; for (let k = 0; k < 9; k++) fl.gib.push({ x: X.x0 - 54 + (hash(k, 1701) - 0.5) * 24, y: GY - 20 - hash(k, 1702) * 44, vx: 70 + hash(k, 1703) * 190, vy: -60 - hash(k, 1704) * 170, a: k, sp: 5 + hash(k, 1705) * 9, t: 0, b: 0, w: k % 3 === 0 ? 14 : 10 }); }
    if (fl.gib) { for (const p of fl.gib) { p.t += dtm; const l = wFloodAt(X, p.x), sy = GY - l * WFLH; p.vy += 420 * dtm; p.x += p.vx * dtm; p.y += p.vy * dtm; const fy = l > 0.3 ? sy + 1 : GY - 1; if (p.y > fy) { p.y = fy; if (!p.b && l <= 0.3) { p.b = 1; p.vy = -p.vy * 0.35; p.vx *= 0.6; } else { p.vy = 0; p.vx = l > 0.3 ? max(p.vx * 0.9, 46) : p.vx * (1 - 3 * dtm); p.sp = l > 0.3 ? 1.2 : 0; } }
        const x = round(p.x - cx), y = round(p.y), o = floor(p.a + p.t * p.sp) & 3, w = p.w; if (x < -20 || x > W + 20) continue;
        if (o === 0) { R(x - (w >> 1), y - 2, w, 3, '#3e2816'); R(x - (w >> 1), y - 2, w, 1, '#8a6238'); R(x - (w >> 1) + 2, y - 1, 1, 1, '#5e5c78'); R(x + (w >> 1) - 3, y - 1, 1, 1, '#5e5c78'); }
        else if (o === 2) { R(x - 1, y - w + 1, 3, w, '#3e2816'); R(x - 1, y - w + 1, 1, w, '#8a6238'); R(x, y - w + 3, 1, 1, '#5e5c78'); }
        else for (let q = 0; q < w - 2; q++) { const px = x - (w >> 1) + 1 + q, py = y - 1 - (o === 1 ? q : w - 3 - q) * 0.7 | 0; R(px, py, 1, 3, '#3e2816'); R(px, py, 1, 1, '#8a6238'); } }
      fl.gib = fl.gib.filter(p => p.t < 9 && p.x < X.x1 + 150); if (!fl.gib.length) fl.gib = null; } }
  /* what the water carries east, riding the surface */
  for (let k = 0; k < 7; k++) { const s = F.fl.deb[k % 5], wx = X.x0 - 20 + (time * (34 + k * 9) + k * 137) % span, l = wFloodAt(X, wx); if (l < 0.5) continue; const x = round(wx - cx); if (x < -24 || x > W + 4) continue; g.drawImage(s, x - (s.width >> 1), round(GY - l * WFLH - s.height + 4 + sin(time * 3.1 + k * 2))); }
  wWater(X, cx, a, b, 0);
  /* under the surface: planks, a shoe, rags, turning over as the current drags them east faster than what floats */
  for (let k = 0; k < 9; k++) { const wx = X.x0 - 20 + (time * (58 + k * 13) + k * 97) % span, l = wFloodAt(X, wx); if (l < 0.72) continue; const x = round(wx - cx); if (x < a - 8 || x > b) continue; const fr = floor(time * 5 + k * 1.7) & 3, y = round(GY - 3 - (k % 3) * 3 - l * 3 + sin(time * 2.3 + k) * 1.5), c0 = k % 4 === 0 ? C[1] : C[0];
    if (k % 3 === 0) { if (fr & 1) { R(x, y, 7, 1, c0); R(x + 1, y + 1, 5, 1, C[1]); } else { R(x + 2, y - 2, 2, 5, c0); R(x + 3, y - 1, 1, 3, C[1]); } } else if (k % 3 === 1) { R(x, y, 4, 2, c0); R(x + (fr > 1 ? 3 : 0), y - 1, 2, 1, c0); R(x + 1, y, 1, 1, C[1]); } else { R(x, y, 5, 1, c0); R(x + 1 + (fr & 1), y + 1, 3, 1, c0); R(x + 4, y - 1 + (fr >> 1), 2, 1, c0); } }
  /* the head of the surge: a curling front with foam on its lip, rolling east ahead of the hump behind it */
  if (X.st === 2 && X.t >= ta + tb && X.t < ta + tb + tc) { const xf = X.x0 - 40 + (X.x1 - X.x0 + 130) * (X.t - ta - tb) / tc; if (xf < X.x1 - 6 && wFloodAt(X, xf - 12) > 1.05) { const hd = F.fl.head || (F.fl.head = [0, 1, 2].map(v => { const c = mk(34, 40), q = c.getContext('2d'), P = (x, y, w, h, col) => { q.fillStyle = col; q.fillRect(x, y, w, h); };
          for (let x = 0; x < 34; x++) { const top = x < 22 ? round(9 - 5 * sin(x / 22 * 1.571)) : round(4 + (x - 22) * (x - 22) * 0.28), cap = x < 10 ? 1 : x < 18 ? 2 : 3; if (top >= 40) continue; P(x, top, 1, 40 - top, C[2]); P(x, top, 1, cap, C[5]); P(x, top + cap, 1, 2, C[4]); P(x, top + cap + 2, 1, x > 12 ? 3 : 1, C[3]); if (x > 17 && x < 31) P(x, top + cap + 5 + ((31 - x) >> 2), 1, 4 + ((x - 17) >> 2), C[1]); if (x > 23 && (x + v) % 3 === 0) P(x, top + cap + 2, 1, 5 + ((x * 3 + v) % 4), C[4]); }
          for (let k = 0; k < 9; k++) { const fx = 27 + ((k * 5 + v * 3) % 7), fy = 14 + ((k * 7 + v * 4) % 20); P(fx, fy, k % 2 + 1, 1, k % 3 ? C[5] : C[4]); } for (let k = 0; k < 5; k++) P(28 + ((k * 3 + v) % 6), 1 + ((k * 5 + v * 2) % 6), 1, 1, C[5]); for (let k = 0; k < 6; k++) P(3 + k * 3, 16 + ((k + v) % 3) * 5, 2, 1, C[3]); return c; })); g.drawImage(hd[floor(time * 10) % 3], round(xf - cx) - 22, GY + 2 - 40); } }
  /* lamp light lying broken on the water, spray where it breaks on the posts, and the run-off from the landings as it falls */
  const fall = X.st === 3 || (X.st === 2 && (X.t > ta + tb + tc + td || (X.n > 0 && X.t < 1.6))), d = floor(time * 70);
  for (const q of WPL || plats) { if (!q.fl) continue; const X1 = round(q.x - q.w / 2 - cx); if (X1 > W + 8 || X1 + q.w < -8) continue; const lxw = q.x + q.w / 2 - 11, l = wFloodAt(X, lxw), sy = round(GY - l * WFLH);
    if (l > 0.15) for (let r = 0; r < 7 && sy + 3 + r * 2 < GY + 1; r++) R(round(lxw - cx) - 2 + round(sin(time * 5 + r * 1.3 + q.x) * 2), sy + 3 + r * 2, 5 - (r >> 1), 1, r < 3 ? '#f0e078' : '#b89c38');
    if (l > 0.5) for (const px of [X1 + 5, X1 + q.w - 8]) for (let k = 0; k < 6; k++) { const fr = floor(time * 12 + k); R(px - 3 + round(hash(k, fr + px) * 9), sy - round(hash(k + 9, fr) * 5), 1 + (k & 1), 1, k % 3 ? C[5] : C[4]); }
    if (fall) for (const ex of [X1 + 2, X1 + 17, X1 + q.w - 15]) { const top = round(q.y) + 10; for (let y = top; y < sy; y += 2) { const m = (y + d + ex * 3) % 10; if (m < 6) R(ex + (m < 2 ? 1 : 0), y, 1, 2, m < 2 ? C[5] : C[4]); } R(ex - 1, sy - 1, 3, 1, C[5]); } }
  for (const lt of T.lights) { if (lt[0] < X.x0 - 30 || lt[0] > X.x1 + 10) continue; const l = wFloodAt(X, lt[0]), sy = round(GY - l * WFLH); if (l > 0.15) for (let r = 0; r < 6 && sy + 3 + r * 2 < GY + 1; r++) R(round(lt[0] - cx) - 3 + round(sin(time * 5 + r * 1.3 + lt[0]) * 2), sy + 3 + r * 2, 6 - (r >> 1), 1, r < 3 ? '#f0e078' : '#b89c38'); } }
{ const m0 = wMech, b0 = wMechBack, f0 = wMechFront; wMech = function (dt) { m0(dt); wFlood(dt); }; wMech = function (dt) { m0(dt); wFlood(dt); wBeacon(dt); /* no rain under the cathedral's roof: it starts where the roof is gone */ if (T.key === 'cathedral' && T.rain0 !== undefined && (!WX || WX.st === 0)) T.rain = camX + W * 0.7 > (T.ruinFrom || 0) ? T.rain0 : null; }; wMechBack = function (cx) { b0(cx); wFloodBack(cx); if (T.key === 'fortress') { wBraziers(cx); wBeaconDraw(cx); } }; wMechFront = function (cx) { f0(cx); wFloodFront(cx); }; }
/* ---------- the fortress: its fires ----------
   The braziers burn with the same fire as the tower. The engine would draw its own flame and glow at T.lights in the
   act's pale ramp; in this act the list is kept from it while it updates and renders (WBL holds it) and drawn here. */
let WBL = null;
for (const nm of ['render', 'update']) { const f0 = globalThis[nm] || (nm === 'render' ? render : update), w = function () { if (!T || T.key !== 'fortress' || !T.lights.length) return f0.apply(this, arguments); const l = WBL = T.lights; T.lights = []; try { return f0.apply(this, arguments); } finally { T.lights = l; } }; if (nm === 'render') render = w; else update = w; }
/* a single standing flame for a brazier or torch: a teardrop that leans, pinches and throws a lick, in n looping frames */
function wTorchFlames(w, h, n, cols, sd) { const out = [], top = cols.length - 1; for (let f = 0; f < n; f++) { const a = f / n * 6.283, c = mk(w, h), x = c.getContext('2d'), v = new Float32Array(w * h), set = (px, py, b) => { px = round(px); py = h - 1 - floor(py); if (px >= 0 && px < w && py >= 0 && py < h && b > v[py * w + px]) v[py * w + px] = b; };
    for (const [ox, sc, ph] of [[0, 1, 0], [-0.22 * w, 0.55, 2.1], [0.2 * w, 0.62, 4.0]]) { const hh = (h - 6) * sc * (0.8 + 0.2 * sin(a + ph + sd)), lean = sin(a + ph * 1.3 + sd) * w * 0.16, bw = w * 0.34 * (0.6 + 0.4 * sc);
      for (let y = 0; y < hh; y += 0.5) { const u = y / hh, cxp = w / 2 + ox * (1 - u * 0.5) + lean * u * u + sin(u * 5 - a * 2 + ph) * 1.1 * u, hw = bw * (u < 0.25 ? 0.7 + u * 1.2 : (1 - u) ** 0.75 * 1.33) + 0.3; for (let px = floor(cxp - hw); px <= cxp + hw; px++) { const e = abs(px - cxp) / (hw + 0.5); set(px, y, (1 - u) ** 0.8 * (1 - e * e) * (0.55 + 0.45 * sc) + 0.1); } } }
    { const lk = (f / n + hash(sd, 7)) % 1; if (lk < 0.6) { const r = lk / 0.6, ly = h - 9 + r * 7, lx = w / 2 + sin(a + sd) * w * 0.16 + sin(r * 4) * 2; set(lx, ly, 0.3); set(lx, ly + 1, 0.3); if (r < 0.5) { set(lx, ly - 1, 0.45); set(lx + 1, ly, 0.3); } } }
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const b = v[py * w + px]; if (b <= 0) continue; x.fillStyle = cols[min(top, floor(b * (top + 0.999)))]; x.fillRect(px, py, 1, 1); } out.push(c); } return out; }
function wBraziers(cx) { const FI = wFireInit(), B = FI.braz || (FI.braz = [0, 1, 2].map(v => wTorchFlames(18, 30, 8, ['#5a0a08', '#a81c0c', '#e8441a', '#ff7a1e', '#ffa030', '#ffcc50', '#fff0a0'], 120 + v * 9))), fr = floor(time * 11); (WBL || T.lights).forEach((l, k) => { const X1 = round(l[0] - cx); if (X1 < -70 || X1 > W + 70) return; wglow(X1, l[1] - 8, 58 + round(sin(time * 11 + l[0]) * 3), '255,130,60', 0.34); g.drawImage(B[k % 3][(fr + k * 3) & 7], X1 - 9, l[1] + 3 - 30);
    for (let n = 0; n < 5; n++) { const cyc = (time * (0.5 + n * 0.13) + hash(n, k + 60)) % 1; R(X1 + round(sin(cyc * 6 + n + k) * 5), round(l[1] - 22 - cyc * 34), 1, 1, cyc < 0.4 ? '#ffe890' : cyc < 0.7 ? '#ff6a1e' : '#8a120c'); } }); }
/* the last beacon: a tall iron cresset on a stepped stone platform, taller than a man, that was never lit. Whoever
   reaches it lights it: it mends them a little, roars for the rest of the act, pushes the blue back, melts the snow at
   its foot, and the watch fires on the far mountains answer one by one.
   STATE: WF.beacon (WX in this act): { k:'beacon', st, t, x }, st 0 cold, 1 catching, 2 burning; t seconds since it
   was lit (the watcher speaks at 1.4; everything drawn follows from t). */
let WBFAR = [];
function wBeaconArt(F) {
    F.bk = [0, 1].map(v => w_obj(84, 86, S => { const sn = (x, y, w) => { if (!v) { S.r(x, y, w, 1, MGL2 + 5); S.r(x + 2, y - 1, w - 5, 1, MGL2 + 4); } };
        /* three steps and the platform */
        for (let k = 0; k < 3; k++) { const x0 = 4 + k * 8, y0 = 78 - k * 5; S.r(x0, y0, 76 - k * 16, 5, MSTONE + 2); S.r(x0, y0, 76 - k * 16, 1, MSTONE + 5); S.r(x0 + 76 - k * 16 - 2, y0 + 1, 2, 4, MSTONE + 4); S.r(x0, y0 + 1, 1, 4, MSTONE + 1); for (let x = x0 + 9; x < x0 + 70 - k * 16; x += 13) S.r(x, y0 + 2, 1, 3, MSTONE + 1); sn(x0 + 1, y0, k === 2 ? 14 : 7); sn(x0 + 76 - k * 16 - (k === 2 ? 15 : 8), y0, k === 2 ? 14 : 7); }
        S.r(30, 60, 24, 8, MSTONE + 3); S.r(30, 60, 24, 1, MSTONE + 5); S.r(52, 61, 2, 7, MSTONE + 4); S.r(34, 63, 16, 1, MSTONE + 1);
        /* the iron stem: a twisted bar between two braces, a collar half way */
        for (let y = 26; y < 60; y++) { S.r(40, y, 4, 1, MIRON + 3); S.p(40 + ((y >> 2) & 3), y, MIRON + 5); S.p(40, y, MIRON + 1); } S.r(38, 40, 8, 3, MIRON + 4); S.r(38, 40, 8, 1, MIRON + 5); S.r(38, 42, 8, 1, MIRON + 1);
        S.l(41, 46, 30, 60, MIRON + 2, 2); S.l(42, 46, 53, 60, MIRON + 3, 2); S.l(41, 30, 31, 22, MIRON + 2, 2); S.l(42, 30, 52, 22, MIRON + 4, 2);
        /* the basket: a wide iron cage of bars and three hoops */
        for (let k = 0; k < 9; k++) S.l(27 + k * 3.6, 26, 21 + k * 5.2, 8, MIRON + (k > 5 ? 4 : k < 2 ? 1 : 3), 1); S.r(20, 8, 44, 2, MIRON + 3); S.r(20, 8, 44, 1, MIRON + 5); S.r(23, 16, 38, 1, MIRON + 3); S.r(26, 25, 32, 2, MIRON + 2); S.r(26, 25, 32, 1, MIRON + 4); for (const hx of [20, 62]) { S.r(hx, 5, 2, 4, MIRON + 4); S.p(hx, 4, MIRON + 5); }
        /* the logs */
        for (const [lx, ly, ln] of [[24, 6, 30], [30, 3, 26], [27, 1, 18], [36, 7, 24], [22, 10, 20]]) { S.r(lx, ly, ln, 3, v ? MDRK + 2 : MWOOD + 2); S.r(lx, ly, ln, 1, v ? MGOLDM + 4 : MWOOD + 4); S.r(lx + ln - 2, ly, 2, 3, v ? MDRK + 3 : MBONE + 3); }
        if (!v) { S.r(28, 0, 16, 1, MGL2 + 5); S.r(30, 2, 26, 1, MGL2 + 5); S.r(22, 5, 10, 1, MGL2 + 4); S.r(44, 6, 14, 1, MGL2 + 4); S.r(20, 7, 6, 1, MGL2 + 5); S.r(56, 7, 8, 1, MGL2 + 5); S.r(38, 39, 8, 1, MGL2 + 5); S.r(30, 59, 24, 1, MGL2 + 5); for (const ix of [24, 31, 39, 47, 55, 60]) S.r(ix, 27, 1, 3 + (ix % 4), MGLS + 4); for (const ix of [39, 44]) S.r(ix, 43, 1, 3, MGLS + 4); } S.edge(); }).cv());
    F.bfl = [wFlames(60, 96, 8, WFB, 160, 7), wFlames(46, 78, 8, WFM, 150, 6), wFlames(40, 50, 8, WFN, 170, 9)];
    F.bpuff = [1, 2, 3].map(t => w_obj(22, 16, S => { S.e(7, 9, 6, 5, MDRK + t); S.e(14, 7, 6, 6, MDRK + t); S.e(11, 11, 8, 4, MDRK + max(1, t - 1)); S.e(15, 4, 3, 2, MDRK + min(4, t + 1)); }).cv());
}
function wBeacon(dt) { if (!T || !T.beacon) return; const F = WF; let X = WX; if (!F) return;
  if (!X || X.k !== 'beacon') { X = F.beacon = WX = { k: 'beacon', st: 0, t: 0, x: T.beacon.x }; props = props.filter(p => abs(p.x - X.x) > 50);
    if (WAPR && WAPR.k === T.key && WAPR.bk) { Object.assign(F, WAPR.bk); WAPR.bk = null; } else wBeaconArt(F);
    /* where the hall leaves the far mountains open, so an answering fire is never drawn across a wall */
    F.bfar = WBFAR.map(([tx, by]) => ({ tx, by, a: null })); }
  if (X.st === 0) { const h = heroes.find(h => h.st !== 'dead' && abs(h.x - X.x) < 30 && h.y > GY - 30); if (!h) return; X.st = 1; X.t = 0; ACC.push([X.x, GY - 84, 150, 1]);
    for (let k = 0; k < 70; k++) part(X.x + rnd(-18, 18), GY - rnd(74, 96), rnd(-110, 110), -rnd(60, 300), rnd(0.5, 1.6), k % 3 === 0 ? '#fff0a8' : k % 3 === 1 ? '#ffb030' : '#ff6a1e', { add: 1, g: 120 });
    if (typeof star === 'function') star(X.x, GY - 86, 110, 1); shake = max(shake, 5); flash = max(flash, 0.25); if (typeof noise === 'function') { noise(1.4, 200, 0.5, 0.6, 0, 80); noise(0.3, 600, 0.4, 0.8, 0, 90); } if (typeof sfx !== 'undefined' && sfx.bell) sfx.bell(); banner('VÅRDKASEN BRINNER', 'DALEN SER ER');
    for (const q of heroes) if (q.st !== 'dead') { q.hp = min(q.mhp, q.hp + 25); if (typeof star === 'function') star(q.x, q.y - 16, 30); } return; }
  X.t = min(600, X.t + dt); if (X.st === 1 && X.t >= 1.4) { X.st = 2; if (!lock) say(T.beacon.talk); }
  if (random() < dt * 34) part(X.x + rnd(-16, 16), GY - rnd(80, 120), rnd(-22, 22), -rnd(60, 190), rnd(0.8, 2.2), random() < 0.3 ? '#fff0a8' : random() < 0.5 ? '#ffb030' : '#ff6a1e', { add: 1 });
  F.brt = (F.brt || 0) - dt; if (F.brt <= 0) { F.brt = rnd(0.5, 0.9); const d = min(...heroes.map(h => abs(h.x - X.x))); if (d < 260 && typeof noise === 'function') noise(0.8, 130, 0.12 * (1 - d / 260), 0.5, 0, 60); } }
function wBeaconDraw(cx) { const X = WX, F = WF; if (!X || X.k !== 'beacon' || !F.bk) return; const X1 = round(X.x - cx), lit = X.st > 0, t = X.t, up = lit ? min(1, t / 1.2) : 0, fr = floor(time * 11) & 7, by = GY - 78;
  /* the mountains answer, one fire after another */
  if (lit && typeof far !== 'undefined' && far) { const w = far.width, off = ((camX * 0.15) % w + w) % w; F.bfar.forEach((b, i) => { if (t < 2.2 + i * 1.6) return; for (let x = b.tx - off; x < W; x += w) { if (x < 2 || x > W - 2) continue; const sx = round(x), wx = sx + round(cx); if (wx >= 0 && wx < L && topEdge[wx] <= b.by) continue;
        const nw = t < 2.6 + i * 1.6, f2 = (fr + i * 3) & 3; R(sx - 2, b.by, 5, 2, '#d02c12'); R(sx - 1, b.by - 2 - (f2 & 1), 3, 3, '#ff6a1e'); R(sx - (f2 > 1 ? 1 : 0), b.by - 4 - (f2 >> 1), 2, 3, '#ffb030'); R(sx, b.by - 1, 1, 2, '#fff0a8'); wglow(sx, b.by - 2, nw ? 22 : 12, '255,140,60', nw ? 0.6 : 0.35); } }); }
  if (X1 < -170 || X1 > W + 170) return;
  if (lit) { /* warm light in hard steps over the wall and the ground, wide enough to push the blue back */
    const fl = 0.8 + 0.2 * sin(time * 15) * sin(time * 6.1); g.globalCompositeOperation = 'lighter'; for (const [r, a] of [[150, 0.09], [108, 0.11], [70, 0.13], [38, 0.16]]) { const rr = round(r * up * (0.94 + 0.06 * sin(time * 8 + r))); g.fillStyle = `rgba(255,120,50,${a * fl})`; for (let y = -rr; y < rr; y += 6) { const hw = round(sqrt(rr * rr - y * y) / 4) * 4; if (by + y < GY + 8) g.fillRect(X1 - hw, by + y, hw * 2, min(6, GY + 8 - by - y)); } } g.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 8; k++) { const cyc = (time * (0.16 + (k % 3) * 0.04) + k * 0.37) % 1, y = round(by - 60 - cyc * 150), x = X1 + round(sin(time * 0.7 + k * 2) * 12 + cyc * 34 - 6), sc = cyc < 0.35 ? 1 : 2; g.globalAlpha = (cyc < 0.3 ? 0.65 : cyc < 0.65 ? 0.4 : 0.2) * up; g.drawImage(F.bpuff[cyc < 0.3 ? 0 : cyc < 0.65 ? 1 : 2], x - 11 * sc, y - 8 * sc, 22 * sc, 16 * sc); } g.globalAlpha = 1;
    const hh = round(96 * up); if (hh > 0) g.drawImage(F.bfl[0][(fr + 3) & 7], 0, 96 - hh, 60, hh, X1 - 30, by + 6 - hh, 60, hh); }
  g.drawImage(F.bk[lit ? 1 : 0], X1 - 42, GY - 84);
  if (lit) { const h1 = round(78 * up), h2 = round(50 * up), ul = sin(time * 15) > 0; if (h1 > 0) g.drawImage(F.bfl[1][fr], 0, 78 - h1, 46, h1, X1 - 23, by + 4 - h1, 46, h1); if (h2 > 0) g.drawImage(F.bfl[2][(fr + 5) & 7], 0, 50 - h2, 40, h2, X1 - 20, by + 8 - h2, 40, h2);
    R(X1 - 16, GY - 59, 32, 1, ul ? '#ff8a2a' : '#c8481a'); R(X1 - 12, GY - 24, 24, 1, ul ? '#c8481a' : '#a82a0e'); R(X1 - 30, GY - 16, 60, 1, '#7a140c');
    /* the snow lets go round the foot: dark wet stone spreading, meltwater running off the steps */
    const mw = round(min(70, t * 9)); R(X1 - mw, GY, mw * 2, 2, '#141c28'); R(X1 - mw + 3, GY, max(0, mw * 2 - 6), 1, '#2a3648'); for (let k = 0; k < 6; k++) { const dx = round((hash(k, 77) - 0.5) * 2 * mw); if ((floor(time * 3) + k) % 3) R(X1 + dx, GY, 3, 1, '#ff8a2a'); }
    if (t < 14) for (let k = 0; k < 5; k++) { const dx = -34 + k * 17, cyc = (time * 1.4 + k * 0.3) % 1; R(X1 + dx, GY - 14 + round(cyc * 14), 1, 2, '#a8c8e8'); } }
  else if (floor(time * 1.5) & 1) { R(X1 - 1, GY - 100, 2, 6, '#eaf2ff'); R(X1 - 1, GY - 92, 2, 2, '#eaf2ff'); } }

/* ---------- living backgrounds ----------
   Everything here is decoration: it reads the game but never changes it, and uses time and position only, so nothing
   needs to be the same on two machines. Frames are baked once per act (WF.amb); per frame it is a few dozen blits.
   The engine's sky pass (a still sky, and a white veil for lightning) is replaced from here: while the engine renders,
   `sky` is one of the baked sky frames and `lightning` is 0; the real value is in WLT. */
let WLT = 0;
const wGust = wx => sin(wx * 0.012 - time * 1.6) + 0.5 * sin(wx * 0.031 - time * 2.7) + 0.3 * sin(time * 0.37);
function wAmbInit() { const F = WF, A = F.amb = { k: T.key }; /* the story team's found texts stand at fixed spots: nudge the level's loose props aside so nothing lands on them */
  try { const S = typeof stS === 'function' ? stS(T.key) : null; for (const f of (S && S.found) || []) for (const q of props) { const d = q.x - f.x; if (abs(d) < 32) q.x = clamp(f.x + (d >= 0 ? 32 : -32), 20, L - 20); } } catch (e) {}
  if (T.key === 'moor') wMoorInit(A); else if (T.key === 'plague') wPlagueInit(A); else if (T.key === 'fortress') wFrostInit(A); else if (T.key === 'cathedral') wCathInit(A); else if (T.key === 'crypt') wCryptInit(A); if (WAPR && WAPR.k === T.key && WAPR.D) { const D = WAPR.D; WAPR.D = null; for (const k in D) if (k !== 'k') A[k] = D[k]; } else wDepthInit(A); wFoundInit(A); wOpenInit(A); return A; }
/* the moor's own pictures (sun ring, lit skies, living far layer, grass, fog, trees, the two story props) need only the sky and the far layer: made ahead of time when the act is prebuilt */
let WMOP = null;
function wMoorPre() { return wRunG(wMoorPreG()); }
function* wMoorPreG() { const A = {};
  /* the sky: the dead sun's red ring breathing in four frames, in a faint and a strong set (it grows toward the east),
     and two lit skies for lightning, repainted two and four tones up, so a strike lights the clouds in steps */
  if (wPreT(96)) yield 0; const ring = (src, k, strong) => { const c = mk(W, H), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.translate(0, VY); const cols = strong ? ['#5a0c12', '#a81a18', '#e0341e', '#ff7a3a'] : ['#4a0a12', '#8a1418', '#c02a1c', '#e8482a'];
    /* the dead sun: a black disc, a blood-red corona that breathes in four frames, eight broken rays; the bell tower of Askfall stands in front of it (wDepthInit) */
    const RX = 250, RY = 60; x.fillStyle = '#03070a'; for (let dy = -26; dy <= 26; dy++) { const hw = floor(sqrt(26 * 26 - dy * dy)); x.fillRect(RX - hw, RY + dy, hw * 2 + 1, 1); }
    for (let q = 0; q < 8; q++) { const a = q * 0.7854 + 0.26, st = 31, len = (strong ? 30 : 18) + ((q * 5 + k) % 4) * (strong ? 8 : 5); for (let r = st; r < st + len; r++) { if (r > st + 7 && (r + q * 3) % 9 < 3 + (r > st + 20 ? 2 : 0)) continue; x.fillStyle = r < st + 6 ? cols[2] : r < st + 16 ? cols[1] : cols[0]; x.fillRect(round(RX + cos(a) * r), round(RY + sin(a) * r), 1, 1); if (r < st + 10) x.fillRect(round(RX + cos(a) * r + sin(a)), round(RY + sin(a) * r - cos(a)), 1, 1); } }
    for (let a = 0; a < 6.2832; a += 0.007) { const fl = sin(a * 7 + k * 1.57) * 0.9 + sin(a * 3 - k * 0.8) * 0.6, r0 = 25.5 + (k === 1 || k === 3 ? 0.5 : k === 2 ? 1 : 0), ca = cos(a), sa = sin(a);
      for (let r = r0 - 1; r <= r0 + 3.4 + max(0, fl) * (strong ? 3.4 : 2); r += 0.5) { const d = r - r0, px = round(RX + ca * r), py = round(RY + sa * r); x.fillStyle = cols[d < 0 ? 1 : d < 1 ? 3 : d < 2 ? (k === 2 || (sa > 0.2 && ca < 0) ? 3 : 2) : d < 3 ? 1 : 0]; x.fillRect(px, py, 1, 1); } }
    return c; };
  if (wPreT(97)) yield 0; A.ring = [0, 1].map(st => [0, 1, 2, 3].map(k => ring(sky, k, st)));
  if (wPreT(98)) yield 0; const o = WCT.slice(MSKYM, MSKYM + 12), ou = WCU.slice(MSKYM, MSKYM + 12); A.lit = [2, 4].map(s => { for (let k = 0; k < 10; k++) { WCT[MSKYM + k] = o[min(k < 3 ? k + s - 1 : 9, k + s)]; WCU[MSKYM + k] = ou[min(k < 3 ? k + s - 1 : 9, k + s)]; } return ring(bSky(0), 2, 1); });
  if (wPreT(99)) yield 0; for (let k = 0; k < 12; k++) { WCT[MSKYM + k] = o[k]; WCU[MSKYM + k] = ou[k]; }
  /* the far layer, alive: a gallows hill with a breaking wheel that turns, and two watch fires, in four frames */
  if (wPreT(100)) yield 0; A.far = [0, 1, 2, 3].map(k => { const c = mk(far.width, far.height), x = c.getContext('2d'), P = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(round(px), round(py), w, h); }; x.drawImage(far, 0, 0); x.translate(0, VY);
    for (let px = 0; px < 96; px++) { const u = px / 96 * 2 - 1, hh = round(26 * (1 - u * u) ** 0.8 + 2 * sin(px * 0.4)); P(150 + px, 178 - hh, 1, hh + 6, '#0a1614'); P(150 + px, 178 - hh, 1, 1, '#24443c'); }
    P(196, 118, 2, 36, '#0a1614'); P(197, 118, 1, 36, '#24443c'); for (let a = 0; a < 6.283; a += 0.08) P(197 + cos(a) * 9, 116 + sin(a) * 5, 1, 1, sin(a) < 0 ? '#3a6a5c' : '#0a1614'); for (let q = 0; q < 4; q++) { const a = q * 0.785 + k * 0.196; for (let r = -9; r <= 9; r++) P(197 + cos(a) * r, 116 + sin(a) * r * 0.55, 1, 1, '#16302a'); } P(196, 115, 3, 3, '#3a6a5c');
    { const a = k * 0.196 + 0.4; P(197 + cos(a) * 8 - 1, 116 + sin(a) * 4.4, 2, 6, '#0a1614'); P(197 - cos(a) * 8, 116 - sin(a) * 4.4, 2, 5, '#0a1614'); }
    P(172, 132, 1, 24, '#0a1614'); P(172, 132, 12, 1, '#0a1614'); P(183, 133, 1, 5 + (k & 1), '#16302a'); P(182, 138 + (k & 1), 3, 5, '#0a1614');
    for (let px = 0; px < 56; px++) { const u = px / 56 * 2 - 1, hh = round(13 * (1 - u * u) ** 0.8); P(366 + px, 180 - hh, 1, hh + 4, '#0a1614'); P(366 + px, 180 - hh, 1, 1, '#24443c'); }
    for (const [fx, fy, s] of [[226, 160, 0], [394, 165, 2]]) { const f = (k + s) & 3; P(fx - 2, fy, 5, 2, '#8a1c0c'); P(fx - 1, fy - 2 - (f & 1), 3, 3, '#ff5a2a'); P(fx - (f > 1 ? 1 : 0), fy - 4 - (f >> 1), 2, 3, '#ffb040'); P(fx, fy - 1, 1, 1, '#ffe8a0'); P(fx + (f & 1 ? 2 : -2), fy - 6 - f, 1, 1, '#ff5a2a'); P(fx - 5, fy + 2, 11, 1, '#3a1410'); }
    return c; });
  /* grass: a strip of blades in five leans, a tall row with lit tips for behind the fight and a short dark one for in front */
  if (wPreT(101)) yield 0; const grass = (hi, lo, m, t0, sd) => [-2, 0, 2, 4, 7].map(ln => w_obj(96, hi + 2, S => { for (let x = 0; x < 96; x++) { const hsh = hash(x, sd); if (hsh < 0.3) continue; const h = lo + floor(hash(x, sd + 1) * (hi - lo + 1)), st = hash(x, sd + 2); for (let j = 0; j < h; j++) { const u = j / h; S.p(x + round(ln * (0.6 + st * 0.6) * u * u), hi + 1 - j, m + t0 + (j >= h - 2 ? 3 : u > 0.5 ? 2 : u > 0.25 ? 1 : 0)); } if (st > 0.86 && h > hi - 3) S.p(x + round(ln * 1.1), hi - h, MBONE + 3); } }).cv());
  if (wPreT(102)) yield 0; A.gb = grass(13, 6, MMOSS, 1, 700); A.gf = grass(3, 1, MMOSS, 0, 720);
  if (wPreT(103)) yield 0; A.fog = wFogs('#2c4c42', '#74b09a', '#16302a'); A.fogF = wFogs(T.fogc[0], T.fogc[1], T.fogc[0]);
  if (wPreT(104)) yield 0; A.fk = [...Array(64)].map((_, k) => ({ s: hash(k, 801), y: hash(k, 802), v: 50 + hash(k, 803) * 100, p: hash(k, 804) * 6.28, n: k % 3 === 0 }));
  /* dead trees that stand in the wind: three shapes, drawn each frame in bands that lean more the higher they are */
  if (wPreT(105)) yield 0; A.tree = [0, 1, 2].map(v => { const B = WPB(110, 112); w_deadTree(B, 55, 111, 84 + v * 10, 900 + v * 7, MWOOD, 6); B.lit(); B.edge(); return B.cv(); });
  /* two fixed things the story hangs texts on: the milestone at x 200 and the gallows post with a nailed note at x 862.
     WF.found says which found-text ids the world draws itself, so the story layer can leave its own prop out */
  if (wPreT(106)) yield 0; A.ms = w_obj(28, 42, S => { /* plinth */ S.r(2, 33, 24, 8, MSTONE + 2); S.r(2, 33, 24, 1, MSTONE + 4); S.r(2, 34, 1, 7, MSTONE + 3); S.r(22, 34, 4, 7, MSTONE + 1); S.r(2, 40, 24, 1, MSTONE + 1); S.r(8, 36, 5, 1, MSTONE + 1); S.r(16, 38, 4, 1, MSTONE + 1);
    /* shaft: lit face, bright left edge, shaded right side, rounded head */
    S.r(6, 7, 13, 26, MSTONE + 4); S.r(19, 7, 4, 26, MSTONE + 2); S.r(6, 7, 1, 26, MSTONE + 5); S.r(22, 8, 1, 25, MSTONE + 1); S.r(7, 5, 15, 2, MSTONE + 4); S.r(8, 4, 13, 1, MSTONE + 4); S.r(10, 3, 9, 1, MSTONE + 5); S.r(8, 4, 2, 1, MSTONE + 5); S.r(7, 5, 1, 2, MSTONE + 5); S.r(19, 5, 3, 2, MSTONE + 2); S.r(19, 4, 2, 1, MSTONE + 3); S.r(6, 32, 17, 1, MSTONE + 1);
    /* cut into the face: the dead sun with its rays, and three lines of a way-mark */
    S.r(11, 11, 4, 4, MSTONE + 1); S.r(12, 10, 2, 6, MSTONE + 1); S.r(10, 12, 6, 2, MSTONE + 1); S.r(12, 12, 2, 2, MSTONE + 2); S.p(12, 8, MSTONE + 2); S.p(13, 17, MSTONE + 2); S.p(8, 12, MSTONE + 2); S.p(17, 13, MSTONE + 2); S.p(9, 9, MSTONE + 2); S.p(16, 16, MSTONE + 2); S.p(16, 9, MSTONE + 2); S.p(9, 16, MSTONE + 2);
    S.r(8, 20, 9, 1, MSTONE + 1); S.r(8, 21, 9, 1, MSTONE + 5); S.r(8, 24, 5, 1, MSTONE + 1); S.r(14, 24, 3, 1, MSTONE + 1); S.r(8, 28, 7, 1, MSTONE + 1); S.p(16, 28, MSTONE + 1);
    /* a crack, lichen on the shaded side, moss only at the foot */
    S.l(20, 8, 17, 15, MSTONE + 1, 1); S.p(18, 16, MSTONE + 2); S.r(20, 22, 2, 3, MMOSS + 2); S.p(21, 21, MMOSS + 3); S.r(2, 39, 6, 2, MMOSS + 1); S.r(3, 38, 3, 1, MMOSS + 3); S.r(19, 39, 6, 2, MMOSS + 1); S.p(22, 38, MMOSS + 2); S.p(7, 32, MMOSS + 2); S.edge(); }).cv();
  if (wPreT(107)) yield 0; A.gpost = w_obj(30, 84, S => { S.r(8, 6, 5, 78, MWOOD + 3); S.r(8, 6, 1, 78, MWOOD + 1); S.r(12, 6, 1, 78, MWOOD + 5); for (let y = 12; y < 80; y += 9) S.p(10, y, MWOOD + 1); S.r(8, 6, 20, 4, MWOOD + 3); S.r(8, 6, 20, 1, MWOOD + 5); S.r(8, 9, 20, 1, MWOOD + 1); S.l(13, 20, 22, 10, MWOOD + 2, 2); for (let y = 10; y < 22; y++) S.p(24 + (y > 18 ? (y & 1) : 0), y, MBONE + 2); S.r(23, 21, 3, 2, MBONE + 1);
    S.r(6, 40, 9, 11, MBONE + 4); S.r(6, 40, 9, 1, MBONE + 5); S.r(14, 41, 1, 10, MBONE + 2); S.p(14, 50, -1); S.p(6, 50, -1); for (let y = 43; y < 49; y += 2) S.r(8, y, 5 - (y % 4 ? 1 : 0), 1, MBONE + 1); S.p(10, 41, MIRON + 5); S.r(5, 80, 11, 4, MEARTH + 2); S.edge(); }).cv();
  if (wPreT(108)) yield 0; return A; }
function wMoorInit(A) { const F = WF; Object.assign(A, WMOP && WMOP.sky === sky ? WMOP.A : wMoorPre()); WMOP = null;
  F.found = { sten: 200, lapp: 1 }; // 1: at the story's old spot; above 1: the world draws it at that x
  A.tp = []; for (let x = 180, k = 0; x < L - 260; x += 190 + floor(hash(k, 905) * 120), k++) if (!T.lights.some(l => abs(l[0] - x) < 50) && abs(x - 862) > 70 && abs(x - 200) > 60 && (x > 760 || k % 3 === 0)) A.tp.push({ x, v: k % 3, p: hash(k, 906) * 6.28 }); A.crk = 0; }
/* a tree rooted at (X, Y) leaning by sa pixels at its top: rows move in bands, the crown most */
function wSwayUp(s, X, Y, sa) { const h = s.height, w = s.width; if (abs(sa) < 0.5) { g.drawImage(s, X - (w >> 1), Y - h); return; } for (let y0 = 0; y0 < h;) { const u = 1 - y0 / h, o = round(sa * u * u); let y1 = y0 + 2; while (y1 < h && round(sa * (1 - y1 / h) ** 2) === o) y1 += 2; y1 = min(h, y1); g.drawImage(s, 0, y0, w, y1 - y0, X - (w >> 1) + o, Y - h + y0, w, y1 - y0); y0 = y1; } }
/* light from a lamp lying on the ground: a pool in hard steps that gutters with the flame */
function wLampPools(cx, rgb) { const F = WF; g.globalCompositeOperation = 'lighter'; for (const s of F.sc) { if (!s.lan || s.x < cx - 60 || s.x > cx + W + 60) continue; const X = round(s.x - cx), f = sin(time * 14 + s.x) + sin(time * 21 + s.x * 2), k = f > 0.8 ? 1.14 : f < -1 ? 0.78 : 1; for (const [hw, a] of [[46, 0.08], [32, 0.1], [19, 0.13], [9, 0.17]]) { g.fillStyle = `rgba(${rgb},${a})`; const w2 = round(hw * k); g.fillRect(X - w2, GY, w2 * 2, hw > 30 ? 1 : 2); } } g.globalCompositeOperation = 'source-over'; }
function wAmb(dt) { const F = WF; if (!F || !T) return; const A = F.amb && F.amb.k === T.key ? F.amb : wAmbInit(); if (A.k !== 'moor') return; const mx = camX + W / 2;
  /* crows come back: one that has been away long enough flies in to its perch if the perch is in view */
  for (const c of F.crows) { if (c.bat) continue; if (c.st === 2 && c.t <= 0 && abs(c.hx - mx) < W / 2 - 20 && !heroes.some(h => abs(h.x - c.hx) < 90)) { c.st = 3; c.t = 0; c.f = hash(c.hx, floor(time)) < 0.5 ? 1 : -1; c.sx = c.hx - c.f * rnd(110, 170); c.sy = c.hy - rnd(70, 110); }
    if (c.st === 3) { c.t += dt; const u = min(1, c.t / 1.7), e = 1 - (1 - u) * (1 - u); c.x = c.sx + (c.hx - c.sx) * e; c.y = c.sy + (c.hy - 6 - c.sy) * e + sin(u * PI) * -10; if (u >= 1) { c.st = 0; c.x = c.hx; c.y = c.hy; c.hp = 0; c.ht = rnd(1, 3); } } }
  /* the hanged and their ropes swing wider when a gust comes through; a tree creaks now and then */
  for (const c of F.cages) if (abs(c.x - mx) < W / 2 + 40) { const gv = wGust(c.x); if (gv > 0.6) c.kick = max(c.kick, min(0.3, 0.2 * gv)); }
  A.crk -= dt; if (A.crk <= 0) { A.crk = rnd(4, 9); if (wGust(mx) > 0.5 && A.tp.some(t => abs(t.x - mx) < W / 2) && typeof tone === 'function') tone(rnd(90, 120), rnd(60, 80), 0.5, 0.05, 'sawtooth'); } }
function wAmbBack(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'moor') return; const fr = floor(time * 7);
  /* a far flight of birds crossing the sky now and then */
  { const cyc = (time / 23) % 1; if (cyc < 0.42) { const u = cyc / 0.42, bx = W + 30 - u * (W + 90), by0 = 34 + floor(time / 23) % 3 * 9; for (let k = 0; k < 6; k++) { const x = round(bx + (k % 2 ? k : -k) * 4 + k * 5), y = round(by0 + k * 3 + sin(time * 2 + k) * 2), f = (fr + k) % 4, wy = f === 0 ? -2 : f === 2 ? 1 : 0; if (x < -6 || x > W + 6) continue; R(x, y, 2, 1, '#05070a'); R(x - 2, y + wy, 2, 1, '#05070a'); R(x + 2, y + wy, 2, 1, '#05070a'); if (f !== 1 && f !== 3) { R(x - 3, y + wy * 2, 1, 1, '#05070a'); R(x + 4, y + wy * 2, 1, 1, '#05070a'); } } } }
  /* the dead trees, leaning and springing back as the gusts pass */
  for (const t of A.tp) { const X = round(t.x - cx); if (X < -60 || X > W + 60) continue; const gv = wGust(t.x); wSwayUp(A.tree[t.v], X, GY + 1, 1.2 * sin(time * 1.9 + t.p) + 3.2 * max(-0.4, gv)); }
  /* a murder of crows going over low, every half minute or so */
  { const cyc = (time / 31 + 0.3) % 1; if (cyc < 0.16 && F.spr.up) { const u = cyc / 0.16; for (let k = 0; k < 9; k++) { const x = round(-40 + u * (W + 160) - k * 13 - hash(k, 921) * 20), y = round(70 + hash(k, 922) * 70 + sin(time * 3 + k * 1.7) * 6 - u * 20); if (x < -12 || x > W + 12) continue; g.drawImage(F.spr[sin(time * 17 + k * 2.1) > 0 ? 'up' : 'dn'][0], x - 6, y - 6); } } }
  { const X2 = round(862 - cx); if (X2 > -30 && X2 < W + 30) g.drawImage(A.gpost, X2 - 10, GY - 82); }
  wLampPools(cx, '230,170,70');
  /* ground fog rolling through the middle distance with its top edge lit, thickest over the graves mid-act */
  for (let k = 0; k < 13; k++) { const wx = ((k * 189 + time * (9 + (k % 3) * 5)) % (L + 300)) - 150, X = round(wx - cx); if (X < -160 || X > W + 10) continue; const mid = 1 - abs(wx / L - 0.5) * 1.2; if (hash(k, 811) > 0.5 + mid * 0.6) continue; g.drawImage(A.fog[k % 3], X, GY - 16 + (k % 2) * 3 + round(sin(time * 0.5 + k) * 1.5)); }
  /* the tall grass, bowing as each gust passes */
  for (let sx = -(((cx % 16) + 16) % 16); sx < W; sx += 16) { const wx = sx + cx; if (wx < 0 || wx >= L - 16) continue; const gv = wGust(wx), fi = gv < -0.7 ? 0 : gv < 0 ? 1 : gv < 0.6 ? 2 : gv < 1.1 ? 3 : 4; g.drawImage(A.gb[fi], ((wx % 96) + 96) % 96, 0, 16, 15, sx, GY - 14, 16, 15); }
  /* the milestone stands in front of the grass, clear of it */
  { const X = round(200 - cx); if (X > -20 && X < W + 20) g.drawImage(A.ms, X - 14, GY - 40); } }
function wAmbFront(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'moor') return; const east = clamp(camX / max(1, L - W), 0, 1);
  for (let sx = -((((cx + 5) % 16) + 16) % 16); sx < W; sx += 16) { const wx = sx + cx + 5; if (wx < 0 || wx >= L - 16) continue; const gv = wGust(wx + 40), fi = gv < -0.7 ? 0 : gv < 0 ? 1 : gv < 0.6 ? 2 : gv < 1.1 ? 3 : 4; g.drawImage(A.gf[fi], ((wx * 7 % 96) + 96) % 96 & ~15, 0, 16, 5, sx, GY - 2, 16, 5); }
  /* what the wind carries: ash and dead leaves, slow in the lulls, many and streaking in the gusts; more toward the east */
  const gs = wGust(cx + W / 2), n = round((18 + 22 * east) * (gs > 0.5 ? 1.6 : 1)); for (let k = 0; k < min(64, n); k++) { const f = A.fk[k], gv = wGust(cx + f.s * W), sp = f.v * (1 + 0.7 * max(0, gv)), x = round(((f.s * (W + 60) + time * sp - cx * (f.n ? 1.3 : 0.6)) % (W + 60) + W + 60) % (W + 60)) - 30, y = round(20 + f.y * (GY - 10) + sin(time * 1.3 + f.p) * 8 + sin(time * 3.1 + f.p * 2) * 3);
    if (f.n) { const fr = floor(time * 8 + k) % 4; R(x, y, fr & 1 ? 3 : 4, fr & 1 ? 2 : 1, '#4a2c1a'); R(x + (fr > 1 ? 1 : 0), y + (fr & 1 ? 0 : -1), 2, 1, '#9a5a24'); if (fr === 2) R(x + 2, y + 1, 1, 1, '#c8843a'); } else { R(x, y, gv > 0.8 ? 4 : 2, 1, k % 3 ? '#a8b4a4' : '#e0642a'); if (gv > 0.8) R(x - 3, y, 2, 1, k % 3 ? '#5a665a' : '#8a2c14'); } }
  /* (nothing is drawn over the ground line in front of the fighters any more: it hid the warning rings) */ }
{ const m0 = wMech, b0 = wMechBack, f0 = wMechFront; wMech = function (dt) { m0(dt); wAmb(dt); }; wMechBack = function (cx) { wAmbBack(cx); wPlagueBack(cx); wFrostBack(cx); wCathBack(cx); wCryptBack(cx); b0(cx); }; wMechFront = function (cx) { f0(cx); wAmbFront(cx); wPlagueFront(cx); wFrostFront(cx); wCathFront(cx); wCryptFront(cx); };
 }
/* low fog banks for any act: body, a clearly lit upper edge, a shadow foot */
function wFogs(body, top, foot) { return [0, 1, 2].map(v => { const w = 150, c = mk(w, 18), x = c.getContext('2d'); for (let px = 0; px < w; px++) { const e = min(1, px / 26, (w - px) / 26), hh = round((6 + 4 * sin(px * 0.09 + v * 2) + 3 * sin(px * 0.23 + v) + 2 * sin(px * 0.51 + v * 5)) * e); if (hh < 1) continue; x.fillStyle = body; x.fillRect(px, 18 - hh, 1, hh); x.fillStyle = top; x.fillRect(px, 18 - hh, 1, hh > 6 ? 2 : 1); if (hh > 6 && (px + v * 3) % 11 < 6) x.fillRect(px, 18 - hh + 5, 1, 1); if (hh > 3) { x.fillStyle = foot; x.fillRect(px, 16, 1, 2); } } return c; }); }
/* ---------- the plague town ---------- */
function wPlagueInit(A) { const F = WF;
  const blob = (w, h, sd) => { const c = mk(w, h), x = c.getContext('2d'); for (let px = 0; px < w; px++) { const u = (px + 0.5) / w * 2 - 1, hh = round(h * sqrt(max(0, 1 - u * u)) * (0.72 + 0.28 * sin(px * 1.3 + sd))), y0 = round((h - hh) / 2 - sin(px * 0.9 + sd) * 0.8); if (hh < 1) continue; x.fillStyle = '#5c6044'; x.fillRect(px, y0, 1, hh); x.fillStyle = '#b0b47c'; x.fillRect(px, y0, 1, max(1, hh >> 2)); x.fillStyle = '#34362a'; x.fillRect(px, y0 + hh - max(1, hh >> 2), 1, max(1, hh >> 2)); if (px > w * 0.55 && hh > 3) { x.fillStyle = '#7c8058'; x.fillRect(px, y0 + (hh >> 2), 1, 1); } } return c; };
  A.puff = [blob(7, 5, 1), blob(12, 8, 2), blob(17, 11, 3), blob(21, 12, 4), blob(13, 7, 5), blob(8, 4, 6)];
  A.sign = [0, 1, 2].map(k => w_obj(16, 24, S => { for (const cx of [3, 12]) for (let y = 0; y < 7; y++) S.p(cx + (y & 1), y, MIRON + ((y & 1) ? 4 : 2)); S.r(0, 7, 16, 15, MWOOD + 3); S.r(0, 7, 16, 1, MWOOD + 5); S.r(0, 21, 16, 1, MWOOD + 1); S.r(0, 7, 1, 15, MWOOD + 2); S.r(15, 7, 1, 15, MWOOD + 4); S.r(1, 8, 14, 13, MWOOD + 2);
      if (k === 0) { S.r(5, 10, 6, 10, MBONE + 4); S.r(6, 9, 4, 1, MBONE + 4); S.r(7, 12, 2, 6, MWOOD + 1); S.r(6, 13, 4, 1, MWOOD + 1); } else if (k === 1) { S.r(4, 14, 8, 5, MBONE + 4); S.r(5, 19, 6, 1, MBONE + 3); S.l(9, 14, 12, 9, MBONE + 5, 1); S.r(4, 13, 8, 1, MBONE + 5); } else { S.e(7, 14, 5, 3, MBONE + 4); S.r(11, 12, 3, 5, MBONE + 4); S.p(13, 14, MWOOD + 2); S.p(4, 13, MDRK); S.l(5, 16, 9, 16, MBONE + 2, 1); } S.edge(); }).cv());
  A.fog = wFogs('#4c5632', '#a4ac60', '#2c3420');
  /* the sky moves: two decks of miasma in hard bands, the low one quicker, lit from under by the town's sulphur light */
  const deck = (w, h, n, sd, t) => { const c = mk(w, h), x = c.getContext('2d'); for (let k = 0; k < n; k++) { const cx0 = floor(hash(k, sd) * w), cy = 6 + floor(hash(k, sd + 1) * (h - 14)), hw = 22 + floor(hash(k, sd + 2) * 44), hh = 3 + floor(hash(k, sd + 3) * 5); for (let px = -hw; px <= hw; px++) { const u = px / hw, e = round(hh * sqrt(1 - u * u) * (0.7 + 0.3 * sin(px * 0.35 + k))), up = round(e * 0.6); if (e < 1) continue; for (const ox of [0, -w, w]) { const X = cx0 + px + ox; if (X < 0 || X >= w) continue; x.fillStyle = WCT[MSKYM + t]; x.fillRect(X, cy - up, 1, up + e); x.fillStyle = WCT[MSKYM + t + 2]; x.fillRect(X, cy + e - 1, 1, 1); if ((px + k) % 5 < 3) x.fillRect(X, cy + e - 2, 1, 1); x.fillStyle = WCT[MSKYM + max(0, t - 1)]; x.fillRect(X, cy - up, 1, max(1, up >> 1)); } } } return c; };
  A.cl = [[deck(W, 70, 12, 881, 2), 2, -62], [deck(W, 70, 12, 861, 2), 3, 4], [deck(W, 60, 9, 871, 3), 7, 44]]; A.ring = [[sky, sky, sky, sky], [sky, sky, sky, sky]]; A.lit = [sky, sky];
  /* the far town, alive: two pyres burning on the far bank with their smoke standing up in the still air, windows that go dark and light, the water catching it */
  A.far = [0, 1, 2, 3].map(k => { const c = mk(far.width, far.height), x = c.getContext('2d'), P = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(round(px), round(py), w, h); }; x.drawImage(far, 0, 0); x.translate(0, VY);
    for (const [fx, fy, s] of [[96, 197, 0], [318, 196, 1], [470, 197, 3]]) { const f = (k + s) & 3; P(fx - 4, fy, 9, 2, '#8a2c0c'); P(fx - 3, fy - 2 - (f & 1), 6, 3, '#ff6a1e'); P(fx - 1 - (f > 1 ? 1 : 0), fy - 5 - (f >> 1), 3, 4, '#ffb040'); P(fx, fy - 2, 2, 2, '#fff0a0'); P(fx + (f & 1 ? 3 : -4), fy - 7 - f, 1, 1, '#ff6a1e'); P(fx - 6, fy + 2, 13, 1, '#1a1c10');
      for (let r = 0; r < 4; r++) P(fx - 3 + ((r + f) & 1) * 2 - r, 203 + r * 2, 6 + r - ((r + f) & 1) * 2, 1, r < 2 ? '#ffb040' : '#a8501a');
      for (let j = 0; j < 22; j++) { const y = fy - 10 - j * 4, wv = round(sin((j - k) * 1.5708 * 0.5 + s) * (1 + j * 0.16)), wd = 3 + (j >> 2); P(fx - (wd >> 1) + wv + (j >> 1), y, wd, 4, j % 4 === (k + s) % 4 ? '#5a5e3a' : '#3a3e2a'); P(fx - (wd >> 1) + wv + (j >> 1), y, 1, 4, '#70744a'); } }
    for (let q = 0; q < 26; q++) { const wx = floor(hash(q, 881) * far.width), wy = 200 + floor(hash(q, 882) * 12); if ((q + k) % 4 === 0) P(wx, wy, 3 + (q % 3), 1, '#b8b450'); }
    return c; });
  A.sh = (F.shut || []).filter((s, k) => k % 2 === 0); A.ch = F.chim || []; A.sg = F.signs || []; A.gp = F.gaps || []; }
function wPlagueBack(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'plague') return; const on = (x, m) => x > cx - m && x < cx + W + m, C = WFLC, fr8 = floor(time * 8);
  /* carrion birds wheeling over the roofs */
  for (let k = 0; k < 7; k++) { const a = time * (0.5 + (k % 3) * 0.07) + k * 0.9, wxc = ((floor((cx + W / 2) / 700) * 700 + 350) | 0), x = round(wxc - cx * 0.7 - (wxc * 0.3) + cos(a) * (70 + k * 9)), y = round(34 + sin(a) * (12 + k * 2) + k * 2), f = floor(time * 6 + k * 1.7) % 4, wy = f === 0 ? -2 : f === 2 ? 2 : 0; if (x < -8 || x > W + 8) continue; R(x - 1, y, 3, 1, '#0a0c08'); R(x - 4, y + wy, 3, 1, '#0a0c08'); R(x + 2, y + wy, 3, 1, '#0a0c08'); if (wy) { R(x - 5, y + wy * 2, 2, 1, '#0a0c08'); R(x + 4, y + wy * 2, 2, 1, '#0a0c08'); } }
  /* the canal in the alleys: dark water behind the parapet, lapping, with the sulphur light lying broken on it and something floating by */
  for (const [gx, gw, k] of A.gp) { if (!on(gx, gw + 10)) continue; const X = round(gx - cx); R(X, 170, gw, 14, C[1]); R(X, 170, gw, 1, C[3]);
    for (let r = 0; r < 5; r++) { const y = 172 + r * 2 + (r > 2 ? 1 : 0); for (let q = 0; q < 3; q++) { const sx = (((q * 17 + r * 7 + floor(time * (5 + r * 2))) % (gw + 8)) + gw + 8) % (gw + 8) - 4, ln = 4 + ((q + r) % 3) * 2, a = max(0, sx), b = min(gw, sx + ln); if (b > a) R(X + a, y, b - a, 1, r < 2 ? C[4] : C[3]); } }
    { const mx = X + (gw >> 1) + round(sin(time * 1.1 + k) * 2); for (let r = 0; r < 5; r++) R(mx - 2 + round(sin(time * 4 + r * 1.4 + k) * 1.5), 172 + r * 2, 4 - (r >> 1), 1, r < 2 ? '#e8e070' : '#a8a040'); }
    { const px = (time * 6 + k * 13) % (gw + 24) - 12, a = max(0, round(px)), b = min(gw, round(px) + 9); if (b > a) { R(X + a, 177 + (fr8 >> 2 & 1), b - a, 2, '#5a4226'); R(X + a, 177 + (fr8 >> 2 & 1), b - a, 1, '#8a6a3c'); } }
    for (let q = 0; q < gw; q += 7) if ((q + fr8) % 3 === 0) R(X + q, 183, 3, 1, C[5]); }
  /* smoke from the chimneys of the houses where someone still burns something: thick puffs rising, leaning with the wind, breaking up */
  A.ch.forEach(([x, y], k) => { if (k % 3 === 2 || !on(x, 70)) return; const X = round(x - cx); for (let j = 0; j < 7; j++) { const cyc = (time * 0.21 + j / 7 + hash(k, 831)) % 1, gv = wGust(x), px = X + round(cyc * cyc * (34 + 14 * gv) + sin(time * 1.3 + j * 2 + k) * 2 * cyc), py = round(y - 2 - cyc * 58), s = A.puff[cyc < 0.1 ? 0 : cyc < 0.28 ? 1 : cyc < 0.5 ? 2 : cyc < 0.72 ? 3 : cyc < 0.88 ? 4 : 5]; if (py < -12) continue; g.drawImage(s, px - (s.width >> 1), py - (s.height >> 1)); if (cyc > 0.8) { R(px + 6, py - 4, 2, 1, '#5a5e42'); R(px - 7, py + 2, 2, 1, '#3e4230'); } }
    if ((fr8 + k) % 5 < 3) R(X - 1, y, 2, 1, '#c8a040'); });
  /* shutters banging in the wind: flat against the wall, edge on, then slammed over the window */
  for (const [x, y] of A.sh) { if (!on(x, 20)) continue; const X = round(x - cx), ph = sin(time * 2.3 + hash(x, y) * 6.28) + 0.8 * wGust(x), f = ph > 1.1 ? 2 : ph > 0.55 ? 1 : 0;
    if (f === 0) { R(X + 10, y, 5, 13, '#5a4026'); R(X + 10, y, 5, 1, '#8a6a3c'); R(X + 14, y, 1, 13, '#7a5a34'); R(X + 10, y, 1, 13, '#2a1c12'); for (let q = 3; q < 13; q += 3) R(X + 11, y + q, 3, 1, '#2a1c12'); }
    else if (f === 1) { R(X + 9, y, 2, 13, '#7a5a34'); R(X + 9, y, 1, 13, '#2a1c12'); R(X + 9, y, 2, 1, '#a88a50'); }
    else { R(X + 4, y, 5, 13, '#4a3420'); R(X + 4, y, 5, 1, '#7a5a34'); R(X + 4, y, 1, 13, '#2a1c12'); for (let q = 3; q < 13; q += 3) R(X + 5, y + q, 3, 1, '#2a1c12'); R(X + 9, y + 6, 1, 2, '#a8a8b0'); } }
  /* signs on iron brackets, swinging */
  for (const [x, y, n] of A.sg) { if (!on(x, 30)) continue; const X = round(x - cx), sa = sin(time * 2.4 + n) * 0.1 + wGust(x) * 0.09; R(X - 10, y - 2, 21, 2, '#1c1c22'); R(X - 10, y - 2, 21, 1, '#5a5a66'); R(X - 10, y, 2, 7, '#1c1c22'); R(X - 9, y + 4, 1, 1, '#5a5a66'); for (let q = 0; q < 6; q++) R(X - 8 + q, y + 5 - q, 1, 1, '#3a3a44'); w_sway(A.sign[n % 3], X - 6, y, sa); }
  /* lamp light lying on the wet cobbles: a pool in hard steps that gutters with the flame, and its broken reflection */
  g.globalCompositeOperation = 'lighter'; for (const s of F.sc) { if (!s.lan || !on(s.x, 60)) continue; const X = round(s.x - cx), f = sin(time * 14 + s.x) + sin(time * 21 + s.x * 2), k = f > 0.8 ? 1.12 : f < -1 ? 0.8 : 1; for (const [hw, a] of [[46, 0.07], [32, 0.09], [19, 0.12], [9, 0.16]]) { g.fillStyle = `rgba(210,200,70,${a})`; const w2 = round(hw * k); g.fillRect(X - w2, GY, w2 * 2, hw > 30 ? 1 : 2); } } g.globalCompositeOperation = 'source-over';
  /* (round 31: the lamps' rippling reflections under the street are gone: below the floor line is the street in section, not water) */
  /* fog off the canal, drifting through the street behind the fight; thicker toward the sluice */
  for (let k = 0; k < 11; k++) { const wx = ((k * 241 + time * (6 + (k % 3) * 4)) % (L + 300)) - 150, X = round(wx - cx); if (X < -160 || X > W + 10) continue; if (hash(k, 812) > 0.45 + 0.6 * wx / L) continue; g.drawImage(A.fog[k % 3], X, GY - 15 + (k % 2) * 3 + round(sin(time * 0.5 + k) * 1.5)); } }
function wPlagueFront(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'plague') return;
  /* rain strikes the cobbles: a drop, then two beads thrown up, then two flung wide, all on the floor's top edge (round 31: the rings used to open in the section below it) */
  if (T.rain) for (let k = 0; k < 22; k++) { const cyc = (time * (1.1 + hash(k, 841) * 0.6) + hash(k, 842)) % 1, n = floor(time * (1.1 + hash(k, 841) * 0.6) + hash(k, 842)), wx = floor(cx / W) * W + hash(k + n * 3, 843) * W * 2, x = round(wx - cx); if (x < -8 || x > W + 8 || cyc > 0.45) continue; if (cyc < 0.15) R(x, GY - 1, 1, 1, '#e0ecc0'); else if (cyc < 0.3) { R(x - 1, GY - 2, 1, 1, '#b8c898'); R(x + 1, GY - 2, 1, 1, '#b8c898'); } else { R(x - 2, GY - 1, 1, 1, '#6a7a5a'); R(x + 2, GY - 1, 1, 1, '#6a7a5a'); } } }
/* ---------- the frozen fortress ---------- */
let WBTOW = [];
function wFrostInit(A) { const F = WF;
  /* lightning in steps, as on the moor: two lit skies repainted up the ramp */
  const o = WCT.slice(MSKYM, MSKYM + 12), ou = WCU.slice(MSKYM, MSKYM + 12); A.lit = [2, 4].map(s => { for (let k = 0; k < 10; k++) { WCT[MSKYM + k] = o[min(9, k + s)]; WCU[MSKYM + k] = ou[min(9, k + s)]; } return bSky(WS); });
  for (let k = 0; k < 12; k++) { WCT[MSKYM + k] = o[k]; WCU[MSKYM + k] = ou[k]; } A.ring = [[sky, sky, sky, sky], [sky, sky, sky, sky]];
  /* the far watch towers: their fires burn and gutter in four frames */
  A.far = [0, 1, 2, 3].map(k => { const c = mk(far.width, far.height), x = c.getContext('2d'), P = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(round(px), round(py), w, h); }; x.drawImage(far, 0, 0); x.translate(0, VY);
    WBTOW.forEach(([fx, fy], i) => { const f = (k + i * 2) & 3; P(fx - 2, fy + 1, 5, 2, '#8a1c0c'); P(fx - 1, fy - 1 - (f & 1), 3, 3, '#ff5a2a'); P(fx - (f > 1 ? 1 : 0), fy - 3 - (f >> 1), 2, 3, '#ffb040'); P(fx, fy, 1, 1, '#ffe8a0'); P(fx + (f & 1 ? 2 : -2), fy - 5 - f, 1, 1, '#ff5a2a'); P(fx - 4, fy + 4, 9, 1, '#5a2418'); P(fx - 3, fy + 6, 7, 1, '#3a1c18'); }); return c; });
  /* pennants on the wall: six frames of a long swallow-tail running with the wind */
  A.pen = [0, 1, 2, 3, 4, 5].map(f => w_obj(34, 18, S => { for (let x = 0; x < 30; x++) { const u = x / 30, y0 = 5 + round(sin(u * 7 - f * 1.047) * (0.6 + 3.2 * u)), hh = round(9 - 4 * u), cut = x > 22 ? round((x - 22) * 0.5) : 0; for (let y = 0; y < hh; y++) { if (cut && abs(y - (hh - 1) / 2) < cut) continue; const fold = cos(u * 7 - f * 1.047); S.p(x, y0 + y, MBLO + (y === 0 ? 4 : y === hh - 1 ? 1 : fold > 0.4 ? 4 : fold < -0.4 ? 2 : 3)); } if (x > 3 && x < 12) S.p(x, y0 + (hh >> 1), MGOLDM + 4); if (x === 7) { S.p(x, y0 + (hh >> 1) - 1, MGOLDM + 4); S.p(x, y0 + (hh >> 1) + 1, MGOLDM + 3); } } S.edge(); }).cv());
  A.pp = []; for (let x = 210, k = 0; x < L - 200; x += 150 + floor(hash(k, 931) * 110), k++) { const te = topEdge[x]; if (te > 60 && te < GY - 30 && abs(x - (T.beacon ? T.beacon.x : -999)) > 60) A.pp.push({ x, y: te, p: hash(k, 932) * 6 }); }
  A.drift = wFogs('#8496b0', '#eef4fc', '#566880');
  A.sn = [...Array(150)].map((_, k) => ({ s: hash(k, 941), y: hash(k, 942), v: hash(k, 943), p: hash(k, 944) * 6.28 })); }
function wFrostBack(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'fortress') return; const east = clamp(camX / max(1, L - W), 0, 1), gs = wGust(cx + W / 2);
  /* far snow, small and slow, behind everything on the wall */
  for (let k = 0; k < 60; k++) { const f = A.sn[k], x = round(((f.s * (W + 20) + time * (14 + f.v * 16) - cx * 0.3) % (W + 20) + W + 20) % (W + 20)) - 10, y = round((f.y * H + time * (16 + f.v * 12)) % (GY + VY + 10)) - VY; R(x, y, 1, 1, k % 3 ? '#7a8ca8' : '#a8b8d0'); }
  /* the tower banners: a wave runs out along the cloth from the pole, two columns at a time, a whole pixel up or down, nine steps a second; the troughs take a flat shade */
  if (F.bn) for (const b of F.bn) { const X = round(b.x - cx); if (X < -30 || X > W + 10) continue; const gv = wGust(b.x), tq = floor(time * 9) / 9, am = gv > 0.5 ? 4 : gv > -0.2 ? 3 : 2;
    for (let c = 0; c < 20; c += 2) { const ph = c * 0.55 - tq * (5 + 2 * max(0, gv)), dy = round(am * (c / 20) * sin(ph)); g.drawImage(F.bnS, c, 0, 2, 58, X + c, b.y + dy, 2, 58); if (c > 3 && cos(ph) < -0.5) R(X + c, b.y + dy + 2, 2, min(54, 64 - c), 'rgba(4,6,14,0.3)'); } }
  /* pennants snapping on their poles */
  for (const p of A.pp) { const X = round(p.x - cx); if (X < -40 || X > W + 10) continue; const gv = wGust(p.x), f = floor(time * (7 + 5 * max(0, gv)) + p.p) % 6; R(X, p.y - 30, 2, 30, '#1a1c24'); R(X + 1, p.y - 30, 1, 30, '#5a6478'); R(X - 1, p.y - 32, 4, 2, '#8a94a8'); g.drawImage(A.pen[f], X + 2, p.y - 31 - (gv > 0.9 ? 1 : 0)); }
  /* spindrift tearing off the top of the wall when a gust goes over */
  for (let sx = -(((cx % 12) + 12) % 12); sx < W; sx += 12) { const wx = sx + cx; if (wx < 0 || wx >= L) continue; const te = topEdge[wx], gv = wGust(wx); if (te <= 4 || te > GY - 20 || gv < 0.55) continue; const n = gv > 1.1 ? 3 : 2, ph = floor(time * 14 + wx * 0.3); for (let q = 0; q < n; q++) { const d = (ph + q * 3) % 9; R(sx + d * 2 + q, te - 1 - (d >> 1) - q, 4 - (d >> 2), 1, d < 4 ? '#eef4fc' : '#a8b8d0'); } if (gv > 1) R(sx + 2, te - 1, 6, 1, '#eef4fc'); }
  /* drift running along the ground behind the fight */
  for (let k = 0; k < 12; k++) { const wx = ((k * 211 + time * (26 + (k % 3) * 12) * (1 + 0.5 * max(0, gs))) % (L + 300)) - 150, X = round(wx - cx); if (X < -160 || X > W + 10) continue; if (hash(k, 951) > 0.45 + 0.5 * wx / L) continue; g.drawImage(A.drift[k % 3], 0, 6, 150, 12, X, GY - 9 + (k % 2) * 2, 150, 12); } }
function wFrostFront(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'fortress') return;
  /* the engine has drawn its part by now: give the brazier list back so the light map that runs after this sees the fires */
  if (WBL && T.lights.length === 0) T.lights = WBL; const east = clamp(camX / max(1, L - W), 0, 1), gs = wGust(cx + W / 2), g1 = max(0, gs);
  /* middle snow: two-pixel flakes on a slant, more of them toward the keep */
  const nm = round(30 + 30 * east); for (let k = 60; k < 60 + nm; k++) { const f = A.sn[k], x = round(((f.s * (W + 30) + time * (40 + f.v * 40) * (1 + 0.8 * g1) - cx * 0.9) % (W + 30) + W + 30) % (W + 30)) - 15, y = round((f.y * H + time * (46 + f.v * 30) + sin(time * 2 + f.p) * 4) % (H + 6)) - 3 - VY; R(x, y, 2, 1, '#dfe8f6'); R(x, y + 1, 1, 1, '#a8b8d0'); }
  /* near snow: big flakes going past the eye, streaking in the gusts */
  for (let k = 120; k < 138; k++) { const f = A.sn[k], x = round(((f.s * (W + 60) + time * (90 + f.v * 70) * (1 + g1) - cx * 1.5) % (W + 60) + W + 60) % (W + 60)) - 30, y = round((f.y * H + time * (80 + f.v * 40)) % (H + 10)) - 5 - VY; if (g1 > 0.6) { R(x - 5, y - 2, 4, 1, '#a8b8d0'); R(x - 2, y - 1, 3, 1, '#dfe8f6'); R(x, y, 3, 2, '#ffffff'); } else { R(x, y, 3, 2, '#f4f8ff'); R(x + 1, y - 1, 1, 1, '#dfe8f6'); R(x + 1, y + 2, 1, 1, '#a8b8d0'); } }
  /* a white-out band sweeping through at the height of a gust: thin hard streaks, never a veil */
  if (g1 > 0.9) for (let k = 0; k < 16; k++) { const y = 18 + k * 12 + (k % 3) * 3, x = round(((time * 420 + k * 97) % (W + 120)) - 60); R(x, y, 22 + (k % 4) * 6, 1, k % 2 ? '#dfe8f6' : '#a8b8d0'); }
  /* (nothing is drawn over the ground line in front of the fighters any more: it hid the warning rings) */ }
/* ---------- the red cathedral ---------- */
function wBlob(w, h, sd, body, top, foot) { const c = mk(w, h), x = c.getContext('2d'); for (let px = 0; px < w; px++) { const u = (px + 0.5) / w * 2 - 1, hh = round(h * sqrt(max(0, 1 - u * u)) * (0.72 + 0.28 * sin(px * 1.3 + sd))), y0 = round((h - hh) / 2 - sin(px * 0.9 + sd) * 0.8); if (hh < 1) continue; x.fillStyle = body; x.fillRect(px, y0, 1, hh); x.fillStyle = top; x.fillRect(px, y0, 1, max(1, hh >> 2)); x.fillStyle = foot; x.fillRect(px, y0 + hh - max(1, hh >> 2), 1, max(1, hh >> 2)); } return c; }
function wCathInit(A) { const F = WF;
  /* a censer on its chain: iron links, a pierced brass bowl with embers showing through, a finial */
  A.cen = w_obj(15, 92, S => { for (let y = 0; y < 72; y++) S.p(7 + ((y >> 1) & 1 ? 0 : (y & 1)), y, MIRON + ((y % 4) < 2 ? 4 : 2)); for (const dx of [-3, 3]) for (let q = 0; q < 8; q++) S.p(7 + round(dx * q / 7), 70 + q, MIRON + 3);
    S.r(4, 77, 7, 2, MGOLDM + 4); S.r(6, 75, 3, 2, MGOLDM + 3); S.p(7, 74, MGOLDM + 5); S.e(7, 83, 6, 5, MGOLDM + 3); S.r(2, 80, 11, 1, MGOLDM + 5); S.r(3, 84, 9, 1, MGOLDM + 1); for (const hx of [4, 7, 10]) { S.p(hx, 82, MFIRE + 4); S.p(hx, 83, MFIRE + 3); } S.r(5, 86, 5, 1, MGOLDM + 2); S.r(6, 88, 3, 2, MGOLDM + 3); S.p(7, 90, MGOLDM + 5); S.edge(); }).cv();
  A.cp = T.wins.filter(wx => wx + 52 < (T.ruinFrom || L) - 30).map((wx, k) => ({ x: wx + 52, p: hash(k, 961) * 6.28, len: 0 }));
  A.puff = [wBlob(5, 4, 1, '#6a4a4a', '#b89088', '#3a2224'), wBlob(8, 6, 2, '#6a4a4a', '#b89088', '#3a2224'), wBlob(12, 8, 3, '#5a3c3e', '#9a7670', '#30191c'), wBlob(15, 8, 4, '#4a3034', '#7a5a58', '#28141a'), wBlob(9, 5, 5, '#3e262c', '#5e4246', '#241018')];
  /* smoke rolling under the vault: a bank of round billows lit along the top by the fire, a darker belly, and an underside that breaks up in a checker instead of ending in a line */
  const smk = (w, h, sd, body, top, belly) => { const c = mk(w, h), x = c.getContext('2d'), n = max(3, round(w / 8)), cs = [...Array(n)].map((_, k) => { const u = (k + 0.5) / n, e = 1 - abs(u * 2 - 1) ** 2; return [4 + u * (w - 8), h * 0.5 + (hash(k, sd) - 0.5) * 3, max(2.5, (h * 0.3 + hash(k, sd + 1) * h * 0.2) * (0.45 + 0.55 * e))]; }), ins = (px, py) => cs.some(([a, b, r]) => (px - a) ** 2 + ((py - b) * 1.25) ** 2 < r * r);
    for (let px = 0; px < w; px++) for (let py = 0; py < h; py++) { if (!ins(px, py)) continue; const up = !ins(px, py - 1), dn = !ins(px, py + 1) || !ins(px, py + 2), low = py > h * 0.55; if (dn && ((px + py) & 1)) continue; x.fillStyle = up ? top : low ? belly : !ins(px, py - 2) && (px + sd) % 5 < 3 ? top : body; x.fillRect(px, py, 1, 1); } return c; };
  A.smk = [smk(28, 12, 6, '#2a1418', '#6a3426', '#180a0e'), smk(44, 15, 7, '#2a1418', '#6a3426', '#180a0e'), smk(62, 18, 8, '#241014', '#5a2c22', '#14080c')];
  /* banners left to burn where the roof is gone: cloth eaten from the bottom, in three states of ruin */
  A.ban = [0, 1, 2].map(v => w_obj(18, 46, S => { S.r(0, 0, 18, 2, MWOOD + 3); S.r(0, 0, 18, 1, MWOOD + 5); const len = 40 - v * 9; for (let x = 2; x < 16; x++) { const e = len - floor(hash(x, 971 + v) * 7) - (x % 5 === 2 ? 5 : 0); for (let y = 2; y < e; y++) S.p(x, y, y > e - 3 ? MDRK : MBLO + (x < 4 ? 2 : x > 13 ? 4 : (x + (y >> 3)) % 6 < 2 ? 2 : 3)); } if (!v) { S.r(8, 8, 2, 12, MGOLDM + 4); S.r(5, 12, 8, 2, MGOLDM + 4); } S.edge(); }).cv());
  A.bfl = [0, 1].map(v => wFlames(20, 28, 8, WFM, 981 + v * 7, 4)); A.bp = [];
  for (let x = (T.ruinFrom || L) + 70, k = 0; x < (T.tower ? T.tower.x - 290 : L - 200); x += 96 + floor(hash(k, 983) * 40), k++) { A.bp.push({ x, y: 66 + (k % 2) * 10, v: k % 3 }); ACC.push([x + 9, 108 + (k % 2) * 10, 26, 0.8]); }
  A.em = [...Array(70)].map((_, k) => ({ s: hash(k, 991), y: hash(k, 992), v: hash(k, 993), p: hash(k, 994) * 6.28 })); }
function wCathBack(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'cathedral') return; const C = F.climb, inT = C && C.st >= 1 && C.st <= 3; if (inT) return;
  const near = clamp((cx + W / 2 - 700) / 1000, 0, 1), fr = floor(time * 11);
  /* the fire in the tower throws its light down the nave: hard bands low on the wall that grow as you go east */
  if (near > 0.05) { g.globalCompositeOperation = 'lighter'; const fk = hash(floor(time * 9), 3) > 0.5 ? 2 : 0; for (const [hh, a] of [[58, 0.045], [36, 0.06], [18, 0.08]]) { g.fillStyle = `rgba(255,96,32,${a * near})`; g.fillRect(0, GY - round(hh * (0.5 + 0.5 * near)) - fk, W, round(hh * (0.5 + 0.5 * near)) + fk); } g.globalCompositeOperation = 'source-over'; }
  /* smoke coming down the nave under the vault, thicker the nearer the tower */
  if (near > 0.15) for (let k = 0; k < 9; k++) { if (hash(k, 995) > near * 1.2) continue; const s = A.smk[k % 3], x = round(W + 60 - ((time * (11 + (k % 3) * 5) + k * 97 + cx * 0.2) % (W + 140))), y = 8 + (k * 13) % 44 + round(sin(time * 0.6 + k) * 2); g.drawImage(s, x, y); }
  /* glass light on the floor: bands of colour lying down and to the right of each window, sliding as the clouds pass outside */
  g.globalCompositeOperation = 'lighter'; T.wins.forEach((wx, i) => { const X = round(wx - cx) + 30; if (X < -110 || X > W + 20 || wx > (T.ruinFrom || L)) return; const fl = 0.5 + 0.25 * sin(time * 1.7 + i * 2.1), a = fl > 0.62 ? 0.55 : fl > 0.42 ? 0.42 : 0.3, sl = round(sin(time * 0.23 + i) * 3) * 2; for (let r = 0; r < 7; r++) { const y = GY - 2 + r * 2, o = X + sl + r * 2; ['255,150,40', '200,40,24', '255,190,60', '150,30,90', '255,100,40', '200,40,24'].forEach((c, q) => { g.fillStyle = `rgba(${c},${a * (r < 3 ? 1 : 0.55)})`; g.fillRect(o + q * 11 + (q & 1), y, 9 + (q % 3), 2); }); } });
  g.globalCompositeOperation = 'source-over';
  /* censers swinging on long chains, each trailing its smoke */
  for (const c of A.cp) { const X = round(c.x - cx); if (X < -40 || X > W + 40) continue; const sw = t => sin(t * 1.55 + c.p) * 0.13, sa = sw(time); w_sway(A.cen, X - 7, 14, sa);
    R(X - 3, 10, 7, 4, '#1a1014'); R(X - 3, 10, 7, 1, '#5a3a34');
    for (let j = 0; j < 6; j++) { const cyc = (time * 0.42 + j / 6 + c.p) % 1, tp = time - cyc * 2.4, bx = X + round(sw(tp) * 86), s = A.puff[cyc < 0.12 ? 0 : cyc < 0.3 ? 1 : cyc < 0.55 ? 2 : cyc < 0.8 ? 3 : 4]; g.drawImage(s, bx - (s.width >> 1), round(14 + 80 - cyc * 46) - (s.height >> 1)); }
    { const bx = X + round(sa * 84), by = 14 + 83; if ((fr + (c.x | 0)) % 3) R(bx - 1, by, 3, 1, '#ffb040'); } }
  /* banners burning: the cloth, the fire eating up it, sparks falling off */
  for (const b of A.bp) { const X = round(b.x - cx); if (X < -30 || X > W + 30) continue; const s = A.ban[b.v], len = 40 - b.v * 9; g.drawImage(s, X, b.y + round(sin(time * 2 + b.x) * 0.6)); g.drawImage(A.bfl[b.v & 1][(fr + (b.x | 0)) & 7], X - 1, b.y + len - 24); for (let q = 0; q < 3; q++) { const cyc = (time * 0.9 + q / 3 + b.x * 0.01) % 1; R(X + 4 + q * 4 + round(sin(time * 3 + q) * 2), round(b.y + len + cyc * 60), 1, cyc < 0.5 ? 2 : 1, cyc < 0.4 ? '#ffe890' : cyc < 0.7 ? '#ff6a1e' : '#8a120c'); } }
  /* bats shaken out of the vault now and then, a ragged flight going west away from the fire */
  { const cyc = (time / 19 + 0.2) % 1; if (cyc < 0.2) { const u = cyc / 0.2; for (let k = 0; k < 9; k++) { const x = round(W + 30 - u * (W + 150) + k * 14 + sin(time * 5 + k * 2) * 6), y = round(26 + hash(k, 996) * 70 + sin(time * 7 + k * 1.3) * 7), f = floor(time * 14 + k) % 4, wy = f === 0 ? -3 : f === 1 ? -1 : f === 2 ? 2 : 0; if (x < -8 || x > W + 8) continue; R(x - 1, y, 3, 2, '#0c0408'); R(x - 4, y + wy, 3, 1, '#0c0408'); R(x + 2, y + wy, 3, 1, '#0c0408'); R(x - 6, y + wy + (wy < 0 ? 1 : -1), 2, 1, '#0c0408'); R(x + 5, y + wy + (wy < 0 ? 1 : -1), 2, 1, '#0c0408'); R(x - 1, y - 1, 1, 1, '#0c0408'); R(x + 1, y - 1, 1, 1, '#0c0408'); } } } }
function wCathFront(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'cathedral') return; const C = F.climb, inT = C && C.st >= 1 && C.st <= 3; if (inT) return; const near = clamp((cx + W / 2 - 700) / 1000, 0, 1);
  /* dust hanging in the window light: slow motes that catch the colour as they turn */
  T.wins.forEach((wx, i) => { const X = round(wx - cx); if (X < -140 || X > W + 20 || wx > (T.ruinFrom || L)) return; for (let k = 0; k < 12; k++) { const t = (time * (0.04 + hash(k, i) * 0.04) + hash(i, k + 20)) % 1, x = X - 14 + round(hash(k, i + 40) * 44 + t * 84 + sin(time * 0.8 + k) * 3), y = round(64 + t * 146), tw = sin(time * 2.2 + k * 1.9 + i); if (tw > 0.2) R(x, y, tw > 0.85 ? 2 : 1, 1, tw > 0.85 ? '#ffe8b0' : k % 3 ? '#e8a060' : '#c85a3a'); } });
  /* embers and ash carried from the tower: few at the west door, a steady stream by the end */
  const n = round(70 * near); for (let k = 0; k < n; k++) { const f = A.em[k], x = round(((W + 40 - (time * (30 + f.v * 50) + f.s * (W + 40) + cx * 1.2)) % (W + 40) + W + 40) % (W + 40)) - 20, y = round(GY + 20 - ((time * (22 + f.v * 30) + f.y * 240) % 240) + sin(time * 2 + f.p) * 5), hot = k % 3; if (hot) { R(x, y, f.v > 0.7 ? 2 : 1, f.v > 0.7 ? 2 : 1, sin(time * 9 + f.p) > 0 ? '#ffb040' : '#ff5a1e'); if (f.v > 0.7) R(x + 2, y + 1, 2, 1, '#8a120c'); } else R(x, y, 2, 1, '#5a4a4a'); } }
/* ---------- the crypt under the bell ---------- */
/* the grave he dug for the city (round 23): behind the last arena the ossuary wall is broken open on a pit, coffins stacked in three
   receding tiers, and the bell rope comes down into it through a shaft of pale light, the only light here that is not blue */
function wCryptPitArt() { return wRunG(wCryptPitArtG()); }
function* wCryptPitArtG() { const PX = 990, w = 212, hh = GY + VY, x0 = PX - (w >> 1), S = WPB(w, hh), cof = (x, y, cw, ch, m, t, cr) => { S.r(x, y, cw, ch, m + t); S.r(x, y, cw, 1, m + t + 1); S.r(x, y + ch - 1, cw, 1, m + max(0, t - 1)); S.r(x, y, 1, ch, m + t + 1); if (cr) { S.r(x + (cw >> 1), y + 2, 1, ch - 4, m + t + 2); S.r(x + (cw >> 1) - 2, y + 3, 5, 1, m + t + 2); } };
  if (wPreT(116)) yield 0; const edge = (y, sd) => 6 + round(4 * sin(y * 0.11 + sd) + 3 * sin(y * 0.37 + sd * 2) + 2 * (hash(y >> 3, sd + 1500) - 0.5) * 4);
  if (wPreT(117)) yield 0; S.f(0, 0, w, hh, (x, y) => { const l = edge(y, 1), r = w - 1 - edge(y, 4); if (x < l - 3 || x > r + 3) return -1; if (x < l || x > r) return MSTONE + ((y + (x < l ? 0 : 5)) % 9 === 0 ? 1 : x < l ? 2 : 4); if (x === l || x === r) return MSTONE + 1; return MDRK; });
  /* far, middle and near tiers: each a ledge with coffins end-on, larger and darker toward the eye */
  if (wPreT(118)) yield 0; for (const [ty, ins, cw, ch, m, t, rows] of [[170, 50, 9, 5, MWALL, 3, 4], [214, 30, 13, 7, MWALL, 2, 4], [258, 12, 19, 10, MSTONE, 2, 3]]) { const a = ins, b = w - ins; S.r(a, ty, b - a, 2, m + t + 1); S.r(a, ty, b - a, 1, m + t + 2);
    for (let r = 0; r < rows; r++) for (let x = a + 2 + (r % 2) * (cw >> 1), k = 0; x + cw < b - 1; x += cw + 2, k++) { if (hash(k + r * 31, ty) < (r > 1 ? 0.5 : r ? 0.22 : 0.08)) continue; const y = ty - (r + 1) * (ch + 1); if (S.g(x, y) !== MDRK || S.g(x + cw, y) !== MDRK) continue; cof(x, y, cw, ch, m, max(1, t - (r === rows - 1 ? 0 : 1)), ch > 6 && hash(k, r + ty) < 0.5); }
    for (let x = a; x < b; x += 3) if (hash(x, ty + 3) < 0.3 && S.g(x, ty + 3) === MDRK) S.p(x, ty + 2, m + 1); }
  if (wPreT(119)) yield 0; S.f(0, 268, w, hh, (x, y) => S.g(x, y) === MDRK ? MDRK + 1 : -1);
  /* the shaft of light: two hard steps, lifting whatever lies in it; and the rope with its loop */
  if (wPreT(120)) yield 0; S.f(86, 0, 126, 262, (x, y) => { const a = abs(x - 106), c = S.g(x, y), wd = 13 + (y > 200 ? (y - 200) >> 4 : 0); if (a > wd + 5 || c < 0) return -1; const inn = a <= wd - 4 || (a <= wd && ((x + y) & 1)); if (a > wd && !((x + y) & 1 && a <= wd + 3 && (y & 2))) return -1;
    if (c === MDRK || c === MDRK + 1) return inn ? MBONE + 2 : MBONE + 1; return c % WNT < WNT - 2 && inn ? c + 2 : c % WNT < WNT - 1 ? c + 1 : c; });
  if (wPreT(121)) yield 0; { const Rp = WPB(16, 240); for (let y = 0; y < 222; y++) { Rp.p(7, y, MBONE + (y % 4 < 2 ? 5 : 3)); Rp.p(8, y, MRAG + (y % 4 < 2 ? 2 : 4)); Rp.p(6, y, MDRK); Rp.p(9, y, MDRK); } for (let a = 0; a < 6.3; a += 0.2) { Rp.p(7.5 + cos(a) * 4, 228 + sin(a) * 6, MBONE + (cos(a) < 0 ? 5 : 3)); Rp.p(7.5 + cos(a) * 5, 228 + sin(a) * 7, MDRK); } Rp.r(6, 220, 4, 3, MBONE + 4);
    WF.rope = { s: Rp.cv(), x: x0 + 99, j: 0, jt: 0, d: [], t0: 0, b: 0, lk: 0 }; } /* the rope and the dust in the light are live (wCryptBack) */
  if (wPreT(122)) yield 0; return { c: S.cv(), rope: WF.rope }; }
function wCryptPit() { const PX = 990, w = 212, x0 = PX - (w >> 1); let R0 = WAPR && WAPR.k === T.key && WAPR.pit; if (R0) { WAPR.pit = null; WF.rope = R0.rope; } else R0 = wCryptPitArt();
  const x2 = hall.getContext('2d'); x2.save(); x2.setTransform(1, 0, 0, 1, 0, 0); x2.drawImage(R0.c, x0, 0); x2.restore();
  for (const k of ['cand', 'gl', 'sc', 'eyes', 'cages', 'drips']) if (WF[k]) WF[k] = WF[k].filter(o => abs(o.x - PX) > (w >> 1) + 4); if (WF.crows) WF.crows = WF.crows.filter(c => abs(c.hx - PX) > (w >> 1) + 4);
  ACC.push([PX, 70, 34, 0.9], [PX, GY - 30, 30, 0.7]); for (const q of props) if (abs(q.x - PX) < 22) q.x = PX + (q.x >= PX ? 22 : -22); }
function wCryptInit(A) { const F = WF; wCryptPit(); A.wn = T.wins.slice();
  /* the arches glow by themselves: each gets a light of its own in the light map, which the draw code makes breathe */
  A.al = A.wn.map(wx => { const a = [wx, 112, 36, 0.7]; ACC.push(a); return a; });
  /* roots that have come down through the vault, three shapes, and iron chains with a hook */
  A.root = [0, 1, 2].map(v => w_obj(28, 64, S => { const br = (x, y, a, len, wd, dep) => { let px = x, py = y; for (let k = 0; k < len; k++) { const nx = px + sin(a + sin(k * 0.5 + v + dep) * 0.5) * 1, ny = py + 1; S.r(round(nx), round(ny), wd, 1, MWOOD + (wd > 1 ? 3 : 2)); if (wd > 1) { S.p(round(nx), round(ny), MWOOD + 1); S.p(round(nx) + wd - 1, round(ny), MWOOD + 4); } px = nx; py = ny; if (dep < 2 && k > 5 && k % (7 + dep * 3) === 0) br(px, py, a + (k % 2 ? 0.7 : -0.7), floor(len * 0.4), 1, dep + 1); } S.p(round(px), round(py) + 1, MWOOD + 4); };
      br(13, 0, 0.1 * (v - 1), 44 + v * 8, 3, 0); br(8 + v * 4, 0, -0.2, 22 + v * 5, 2, 1); br(19 - v * 2, 0, 0.25, 16 + v * 7, 1, 1); S.edge(); }).cv());
  A.chain = [0, 1].map(v => w_obj(9, 70 + v * 18, S => { const n = 62 + v * 18; for (let y = 0; y < n; y++) S.p(4 + ((y >> 1) & 1 ? 0 : (y & 1)), y, MIRON + ((y % 4) < 2 ? 4 : 2)); S.r(3, n, 3, 2, MIRON + 3); S.r(4, n + 2, 1, 3, MIRON + 4); S.r(4, n + 5, 4, 1, MIRON + 4); S.r(7, n + 2, 1, 3, MIRON + 2); S.p(6, n + 1, MIRON + 5); S.edge(); }).cv());
  A.hp = []; for (let k = 0; k < A.wn.length; k++) { const wx = A.wn[k]; A.hp.push({ x: wx + 72, t: 0, v: k % 3, p: hash(k, 1001) * 6.28 }); A.hp.push({ x: wx + 128, t: 1, v: k % 2, p: hash(k, 1002) * 6.28 }); if (k % 2) A.hp.push({ x: wx - 62, t: 0, v: (k + 1) % 3, p: hash(k, 1003) * 6.28 }); }
  /* wisps: a cold flame in six frames */
  A.wf = wFlames(9, 14, 6, ['#0a1c3a', '#16407a', '#2a78c8', '#5ab8f0', '#a8e8ff', '#f0fcff'], 1011, 3);
  A.wp = [...Array(5)].map((_, k) => ({ x0: 140 + k * (L - 280) / 4, p: hash(k, 1012) * 6.28, r: 50 + hash(k, 1013) * 50 }));
  /* seeps: where water comes through the wall and runs down it */
  A.seep = []; for (let k = 0; k < A.wn.length; k++) A.seep.push({ x: A.wn[k] + 40 + floor(hash(k, 1021) * 20), y0: 34 + floor(hash(k, 1022) * 30), p: hash(k, 1023) });
  A.fog = wFogs('#12264a', '#3a6aa8', '#0a1630');
  /* the open grave the story hangs its last text on (x 706; a second beside it for two players): a cut stone, the heap of earth, a spade left in it */
  A.grave = w_obj(44, 34, S => { S.r(4, 6, 14, 24, MSTONE + 3); S.r(5, 4, 12, 2, MSTONE + 3); S.r(7, 2, 8, 2, MSTONE + 3); S.r(4, 6, 2, 24, MSTONE + 2); S.r(16, 5, 2, 25, MSTONE + 4); S.r(7, 2, 8, 1, MSTONE + 5); S.r(10, 7, 2, 9, MSTONE + 1); S.r(8, 10, 6, 2, MSTONE + 1); for (let y = 19; y < 27; y += 3) S.r(7, y, 8 - (y % 2), 1, MSTONE + 1);
    for (let x = 22; x < 44; x++) { const u = (x - 33) / 11, hh = round(9 * (1 - u * u) + sin(x * 1.3) * 1); for (let y = 0; y < hh; y++) S.p(x, 29 - y, MEARTH + (y === hh - 1 ? 4 : y > hh - 4 ? 3 : (x + y) % 5 === 0 ? 1 : 2)); } S.p(30, 24, MBONE + 4); S.p(37, 26, MBONE + 3);
    S.l(38, 4, 34, 22, MWOOD + 3, 2); S.r(36, 3, 5, 2, MWOOD + 4); S.r(31, 21, 6, 5, MIRON + 3); S.r(31, 21, 6, 1, MIRON + 5); S.r(1, 30, 42, 4, MEARTH + 1); S.r(2, 30, 20, 1, MEARTH + 3); S.edge(); }).cv();
  F.found = { grav: 1 };
  A.dust = [...Array(90)].map((_, k) => ({ s: hash(k, 1031), y: hash(k, 1032), v: hash(k, 1033) })); A.toll = 0; }
/* the bell rope in its shaft of light. It hangs from the top of the picture and bends more the lower it is: an idle sway of a pixel or two held ten times a
   second; a jerk (j, 0..1.2) set by wQuake or by the toll, swinging wide and dying away, with the rope snatched up two pixels on alternate steps while it is strong.
   Dust comes down the light all the time, one or two motes, and in a burst when the rope jerks. All local decoration. */
function wCryptRope(cx, Rp, A) { const dtm = clamp(time - (Rp.t0 || time), 0, 0.05); Rp.t0 = time; Rp.j = max(0, Rp.j - dtm * 0.55); if (A.toll > 0.9 && Rp.j < 0.45) { Rp.j = 0.45; Rp.jt = time; }
  const X = round(Rp.x - cx), on = X > -60 && X < W + 60, tq = floor(time * 10) / 10, tj = floor((time - Rp.jt) * 12) / 12, amp = round(1.6 * sin(tq * 0.8) + Rp.j * 9 * sin(tj * 8)), up = Rp.j > 0.4 && (floor(time * 12) & 1) ? 2 : 0, h = 240;
  if (on) for (let y0 = 0; y0 < h;) { const o = round(amp * (y0 / h) ** 1.4); let y1 = y0 + 4; while (y1 < h && round(amp * (y1 / h) ** 1.4) === o) y1 += 4; y1 = min(h, y1); g.drawImage(Rp.s, 0, y0, 16, y1 - y0, X + o, y0 - VY - up, 16, y1 - y0); y0 = y1; }
  if (Rp.j > 0.4 && !Rp.b) { Rp.b = 1; for (let k = 0; k < 26; k++) Rp.d.push({ x: Rp.x + 8 + (hash(k, floor(time * 7)) - 0.5) * 30, y: -VY - hash(k, floor(time * 7) + 3) * 60, v: 30 + hash(k, 1603) * 46, s: k % 4 === 0 ? 2 : 1, p: k }); } if (Rp.j < 0.15) Rp.b = 0;
  { const q = floor(time * 2.5); if (q !== Rp.lk) { Rp.lk = q; if (hash(q, 1601) < 0.45 && Rp.d.length < 60) Rp.d.push({ x: Rp.x + 8 + (hash(q, 1602) - 0.5) * 24, y: -VY - 2, v: 14 + hash(q, 1604) * 18, s: 1, p: q }); } }
  for (const d of Rp.d) { d.y += d.v * dtm; d.x += sin(d.y * 0.06 + d.p) * 5 * dtm; } Rp.d = Rp.d.filter(d => d.y < 176);
  if (on) for (const d of Rp.d) R(round(d.x - cx), round(d.y), d.s, d.s, WCT[MBONE + (d.s > 1 ? 3 : d.y > 120 ? 4 : 5)]); }
function wCryptBack(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'crypt') return; const fr = floor(time * 10);
  /* the cold glow in the ossuary arches: it swells from the bones up in hard steps, each arch on its own slow breath */
  g.globalCompositeOperation = 'lighter'; A.wn.forEach((wx, i) => { const ph = sin(time * 0.9 + i * 1.7), lv = ph > 0.5 ? 3 : ph > -0.1 ? 2 : ph > -0.7 ? 1 : 0; A.al[i][3] = 0.45 + lv * 0.14; const X = round(wx - cx); if (X < -40 || X > W + 40) return;
    for (let q = 0; q <= lv; q++) { const hh = 34 + q * 26, hw = 18 - q * 2; g.fillStyle = 'rgba(70,150,255,0.1)'; g.fillRect(X - hw, 174 - hh, hw * 2, hh); }
    g.fillStyle = 'rgba(150,220,255,0.16)'; for (let q = 0; q < 5; q++) { const cyc = (time * 0.25 + q / 5 + i * 0.13) % 1; g.fillRect(X - 14 + ((q * 7 + i * 3) % 28), round(170 - cyc * (50 + lv * 20)), 1, 2 + (lv > 1 ? 1 : 0)); } });
  g.globalCompositeOperation = 'source-over';
  /* water coming through the wall: a wet track, a bead running down it, a drop let go at the bottom, a ring on the floor */
  for (const s of A.seep) { const X = round(s.x - cx); if (X < -10 || X > W + 10) continue; const len = 150 - s.y0; for (let y = s.y0; y < 150; y += 2) R(X + ((y * 7 + (s.x | 0)) % 13 === 0 ? 1 : 0), y, 1, 2, (y >> 2) % 3 ? '#0c1a34' : '#122444');
    for (let b = 0; b < 2; b++) { const cyc = (time * 0.22 + s.p + b * 0.5) % 1, by = round(s.y0 + min(1, cyc / 0.7) * len); if (cyc < 0.7) { R(X, by, 1, 3, '#8ad0ff'); R(X, by - 4, 1, 3, '#2a78c8'); R(X, by + 2, 1, 1, '#e8fbff'); } else if (cyc < 0.86) { const u = (cyc - 0.7) / 0.16; R(X, round(150 + u * u * (GY - 150)), 1, 3, '#8ad0ff'); } else { const u = (cyc - 0.86) / 0.14, r = 1 + floor(u * 5); R(X - r, GY + 1, r * 2 + 1, 1, u < 0.5 ? '#8ad0ff' : '#2a78c8'); if (u < 0.4) { R(X - 2, GY - 2 - floor(u * 6), 1, 1, '#e8fbff'); R(X + 2, GY - 1 - floor(u * 8), 1, 1, '#e8fbff'); } } }
    R(X - 1, s.y0 - 2, 3, 2, '#05080f'); }
  for (let q = 0; q < (twoP ? 2 : 1); q++) { const X = round(706 + q * 52 - cx); if (X > -50 && X < W + 50) { g.drawImage(A.grave, X - 22, GY - 29); R(X - 2, GY + 1, 24, 5, '#03050a'); R(X - 2, GY + 1, 24, 1, '#0c1a34'); R(X - 3, GY, 1, 6, '#2a3c5a'); R(X + 22, GY, 1, 6, '#16243e'); } }
  if (F.rope) wCryptRope(cx, F.rope, A);
  /* roots and chains hanging from the vault, stirring in the draught; they jump when the great bell above is struck */
  const jolt = A.toll > 0 ? sin(A.toll * 9) * A.toll * 0.05 : 0;
  for (const h of A.hp) { const X = round(h.x - cx); if (X < -30 || X > W + 30) continue; if (h.t) w_sway(A.chain[h.v], X - 4, 12, sin(time * 1.3 + h.p) * 0.06 + jolt * 1.4); else w_sway(A.root[h.v], X - 14, 12, sin(time * 0.8 + h.p) * 0.03 + sin(time * 2.1 + h.p * 2) * 0.012 + jolt); }
  /* wisps wandering between the arches: a cold flame, a hard halo, sparks falling off behind */
  for (const w of A.wp) { const t = time * 0.35 + w.p, wx = w.x0 + sin(t) * w.r + sin(t * 2.3) * 14, wy = 96 + sin(t * 1.7 + w.p) * 30 + sin(t * 4.1) * 5, X = round(wx - cx), Y = round(wy); if (X < -30 || X > W + 30) continue;
    g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(60,140,255,0.1)'; const pr = (fr + (w.x0 | 0)) % 5 < 2 ? 1 : 0; g.fillRect(X - 9 - pr, Y - 7 - pr, 18 + pr * 2, 14 + pr * 2); g.fillRect(X - 6, Y - 10 - pr, 12, 20 + pr * 2); g.fillRect(X - 5, Y - 5, 10, 10); g.globalCompositeOperation = 'source-over';
    g.drawImage(A.wf[(fr + (w.x0 | 0)) % 6], X - 4, Y - 10);
    for (let q = 1; q < 6; q++) { const tq = t - q * 0.05, qx = w.x0 + sin(tq) * w.r + sin(tq * 2.3) * 14, qy = 96 + sin(tq * 1.7 + w.p) * 30 + sin(tq * 4.1) * 5 + q * 2; if ((q + fr) % 2) R(round(qx - cx), round(qy), 1, 1, q < 3 ? '#a8e8ff' : '#2a78c8'); } }
  /* cold mist lying on the floor behind the fight */
  for (let k = 0; k < 8; k++) { const wx = ((k * 201 + time * (5 + (k % 3) * 3)) % (L + 300)) - 150, X = round(wx - cx); if (X < -160 || X > W + 10) continue; g.drawImage(A.fog[k % 3], X, GY - 21 + (k % 2) * 2 + round(sin(time * 0.4 + k) * 1.5)); } }
function wCryptFront(cx) { const F = WF, A = F && F.amb; if (!A || A.k !== 'crypt') return;
  /* the bell above is struck now and then: everything hanging jumps and bone dust comes down from the vault in curtains */
  const cyc = (time / 17 + 0.35) % 1; A.toll = cyc < 0.14 ? 1 - cyc / 0.14 : 0; const n = A.toll > 0 ? 90 : 14;
  for (let k = 0; k < n; k++) { const d = A.dust[k], col = floor(d.s * 24), x = round(((col * 37 + d.v * 9 - cx * 1.1) % (W + 40) + W + 40) % (W + 40)) - 20, fall = (time * (40 + d.v * 50) + d.y * 300) % 300; if (fall > GY + 10) continue; const y = round(10 + fall); R(x + round(sin(time * 2 + k) * 1.5), y, 1, d.v > 0.6 ? 2 : 1, d.v > 0.6 ? '#d8d0b8' : '#8a8a8a'); if (A.toll > 0.5 && k % 6 === 0) R(x, 10, 3, 1, '#d8d0b8'); }
  /* (nothing is drawn over the ground line in front of the fighters any more: it hid the warning rings) */ }
/* underground there is no window light: keep the list from the engine's slanting shafts and from the light map's window shafts while the frame is drawn */
{ const r1 = render; render = function () { if (!T || T.key !== 'crypt' || !T.wins.length || state === 'title') return r1.apply(this, arguments); const w = T.wins; T.wins = []; try { return r1.apply(this, arguments); } finally { T.wins = w; } }; }
/* ---------- depth: extra parallax planes composed behind the hall ----------
   The engine draws sky, far (0.15), fog, mid (0.5), fog. While a frame is drawn this file hands the engine one composed
   picture as its sky and blank far, mid and fog tiles; the picture holds sky, clouds and every plane of A.dp, each at
   its own rate, with dithered fog bands between them instead of the engine's translucent fog. */
function wMix(a, b, t) { const p = hex(a), q = hex(b), h = v => ('0' + round(v).toString(16)).slice(-2); return '#' + h(p[0] + (q[0] - p[0]) * t) + h(p[1] + (q[1] - p[1]) * t) + h(p[2] + (q[2] - p[2]) * t); }
/* a silhouette plane: top(x) gives the skyline; three flat tones (body, the edge that faces the light at upper left, shade) */
function wSil(w, top, cols, deco) { const c = mk(w, H), x = c.getContext('2d'), tp = new Int16Array(w); x.translate(0, VY); for (let px = 0; px < w; px++) { tp[px] = round(top(px)); if (tp[px] <= 0) tp[px] = -VY; }
  for (let px = 0; px < w; px++) { const t = tp[px], l = tp[(px + w - 1) % w], r = tp[(px + 1) % w]; if (t >= H) continue; x.fillStyle = cols[0]; x.fillRect(px, t, 1, H - t); if (l > t) { x.fillStyle = cols[1]; x.fillRect(px, t, 1, min(H - t, l - t + 1)); } else if (r > t + 1) { x.fillStyle = cols[2]; x.fillRect(px, t + 1, 1, min(H - t, r - t)); } x.fillStyle = cols[1]; x.fillRect(px, t, 1, 1); }
  if (deco) deco(x, tp); return c; }
/* a fog band: ordered dither, thin at its waving top and solid at the foot, never translucent */
function wFogBand(col, sd, hh = 46) { const w = 448, c = mk(w, hh), x = c.getContext('2d'), rim = wMix(col, '#ffffff', 0.14), TAU = 6.283, top = px => 12 + 5 * sin(px / w * TAU * 2 + sd) + 3 * sin(px / w * TAU * 5 + sd * 2) - 4 * max(0, sin(px / w * TAU * 9 + sd * 3)) ** 2 - 2 * max(0, sin(px / w * TAU * 17 + sd));
  for (let px = 0; px < w; px++) { const t0 = round(top(px)), tl = round(top((px + w - 1) % w)), tr = round(top((px + 1) % w)); x.fillStyle = col; x.fillRect(px, t0, 1, hh - t0); x.fillStyle = rim; x.fillRect(px, t0, 1, 1 + max(0, tl - t0, tr - t0)); }
  /* a few loose banks riding above the main one */
  for (let k = 0; k < 5; k++) { const cx0 = floor(hash(k, sd * 7 + 1) * w), hw = 8 + floor(hash(k, sd * 7 + 2) * 12), cy = 3 + floor(hash(k, sd * 7 + 3) * 5); for (let d = -hw; d <= hw; d++) { const e = round(2.5 * sqrt(1 - (d / hw) ** 2)); if (e < 1) continue; const X = ((cx0 + d) % w + w) % w; x.fillStyle = col; x.fillRect(X, cy - e + 1, 1, e * 2 - 1); x.fillStyle = rim; x.fillRect(X, cy - e + 1, 1, 1); } }
  return c; }
function wTileTo(x, c, off, y) { const w = c.width; let X = -(((round(off) % w) + w) % w); for (; X < W; X += w) x.drawImage(c, X, y); }
function wDepthInit(A) { A.skc = A.skc || mk(W, H); A.skx = A.skc.getContext('2d'); A.blank = mk(W, 2); const Hz = WCT[MSKYM + 5], D = T.ramp[0], tone = (t) => [wMix(Hz, D, t), wMix(Hz, D, max(0, t - 0.2)), wMix(Hz, D, min(1, t + 0.14))];
  const P = (x, px, py, w, h, col) => { x.fillStyle = col; x.fillRect(round(px), round(py), w, h); };
  if (A.k === 'moor') {
    /* the city of Askfall on its ridge, far off: the wall, the roofs, and the cathedral whose bell tower stands the whole height of the sky */
    const w1 = 640, city = wSil(w1, px => { let t = 176 + 5 * sin(px / w1 * 6.283) + 3 * sin(px / w1 * 6.283 * 3 + 1); const u = px - 250;
        if (px > 120 && px < 500) { t = min(t, 160 - ((px >> 3) % 2) * 2); const hx = (px - 120) % 26, hk = floor((px - 120) / 26); t = min(t, 150 - (hash(hk, 1101) * 16 | 0) - max(0, 7 - abs(hx - 13) * (0.6 + hash(hk, 1102) * 0.5))); }
        if (u > -46 && u < 46) t = min(t, 122 - max(0, 14 - abs(u) * 0.5)); /* nave */
        if (abs(u) < 13) t = min(t, 44 + (abs(u) > 10 ? 4 : 0) - max(0, (7 - abs(u)) * 4)); /* the bell tower and its spire */
        if (abs(u - 34) < 5) t = min(t, 96 - max(0, (5 - abs(u - 34)) * 5)); if (abs(u + 34) < 5) t = min(t, 100 - max(0, (5 - abs(u + 34)) * 5));
        if (abs(px - 150) < 7) t = min(t, 128 - max(0, (5 - abs(px - 150)) * 3)); if (abs(px - 452) < 8) t = min(t, 120 - max(0, (6 - abs(px - 452)) * 3)); return t; }, tone(0.56), (x, tp) => { const sk = WCT[MSKYM + 6];
        for (const bx of [243, 253]) { x.clearRect(bx, 53, 4, 18); x.clearRect(bx + 1, 51, 2, 2); } for (let y = 47; y < 112; y++) if (y % 9 !== 3) { P(x, 238, y, 1, 1, '#a81a18'); if (y < 90) P(x, 262, y, 1, 1, '#8a1418'); } /* the belfry: sky through the openings */
        for (let y = 78; y < 118; y += 9) P(x, 249, y, 2, 5, wMix(Hz, D, 0.62)); for (let k = 0; k < 26; k++) { const lx = 126 + floor(hash(k, 1111) * 370), ly = tp[lx] + 5 + floor(hash(k, 1112) * 14); if (ly < 172) P(x, lx, ly, 1, 2, k % 3 ? '#c8843a' : '#8a5a2a'); }
        for (let px = 120; px < 500; px += 4) P(x, px, 160, 2, 2, wMix(Hz, D, 0.56)); });
    /* near background: standing stones, a broken arch and far gallows with their dead, sparse, on a low rise */
    const w2 = 760, near = wSil(w2, px => { let t = 200 + 4 * sin(px / w2 * 6.283 * 2) + 2 * sin(px / w2 * 6.283 * 5 + 2); for (let k = 0; k < 6; k++) { const sx = 60 + k * 124 + (hash(k, 1121) * 30 | 0), sw = 7 + (hash(k, 1122) * 6 | 0), sh = 40 + (hash(k, 1123) * 44 | 0), d = abs(px - sx); if (d < sw) t = min(t, 200 - sh + (d > sw - 3 ? (d - sw + 3) * 3 : 0) + (px > sx ? 4 : 0)); }
  return t; }, [wMix(Hz, D, 0.62), wMix(Hz, D, 0.3), wMix(Hz, D, 0.76)], (x, tp) => { for (let px = 0; px < w2; px++) { const t = tp[px]; if (t < 190) { for (let y = t + 6 + (px * 7) % 5; y < 198; y += 11) if ((px + y) % 9 < 6) P(x, px, y, 1, 1, wMix(Hz, D, 0.76)); if (tp[(px + w2 - 1) % w2] > t + 6) P(x, px + 1, t + 2, 1, 196 - t, wMix(Hz, D, 0.44)); } else if (px % 3 === 0 && hash(px, 1131) < 0.5) P(x, px, t - 2 - (px % 2), 1, 3, wMix(Hz, D, 0.5)); }
        
        const b = wMix(Hz, D, 0.66); for (const gx of [236, 440, 610, 700]) { P(x, gx, 128, 2, 76, b); P(x, gx, 128, 22, 2, b); P(x, gx + 2, 134, 1, 1, b); P(x, gx + 3, 133, 1, 1, b); P(x, gx + 4, 132, 1, 1, b); P(x, gx + 17, 130, 1, 9, wMix(Hz, D, 0.6)); P(x, gx + 16, 139, 3, 4, b); P(x, gx + 16, 143, 3, 9, b); P(x, gx + 15, 144, 1, 5, b); P(x, gx + 19, 144, 1, 5, b); } });
    A.fb = [wFogBand(wMix(Hz, D, 0.2), 1), wFogBand(wMix(Hz, D, 0.4), 4)];
    A.dp = [{ c: city, r: 0.05, y: 0, o: -8 }, { c: 'far', r: 0.1, y: 0 }, { c: A.fb[0], r: 0.2, v: 3, y: 150 }, { c: 'mid', r: 0.36, y: 0 }, { c: A.fb[1], r: 0.5, v: -5, y: 168 }, { c: near, r: 0.66, y: 0 }]; }
  wDepthActs(A, Hz, D, tone, P);
  /* every other case: the two old layers with dithered fog bands between them, so no act keeps the translucent fog */
  if (!A.dp && far && mid) { A.fb = [wFogBand(wMix(Hz, D, 0.25), 1), wFogBand(wMix(Hz, D, 0.45), 4)]; A.dp = [{ c: 'far', r: 0.1, y: 0 }, { c: A.fb[0], r: 0.2, v: 3, y: 150 }, { c: 'mid', r: 0.42, y: 0 }, { c: A.fb[1], r: 0.55, v: -5, y: 168 }]; } }
function wDepthActs(A, Hz, D, tone, P) { const fb = (a, b) => (A.fb = [wFogBand(wMix(Hz, D, a), 1), wFogBand(wMix(Hz, D, b), 4)]), TAU = 6.283;
  if (A.k === 'fortress') {
    /* behind the old peaks: a range twice as high and paler, so the pass has a far side */
    const w1 = 600, giant = wSil(w1, px => { const u = px / w1 * TAU; return 122 + 18 * sin(u + 1) + 10 * sin(u * 2 + 4) - abs(sin(u * 5 + 2)) * 18 - abs(sin(u * 11 + 1)) * 8 - abs(sin(u * 23)) * 4; }, [wMix(Hz, '#a8b8d0', 0.2), wMix(Hz, '#e8f0ff', 0.5), wMix(Hz, '#a8b8d0', 0.08)], (x, tp) => { for (let px = 0; px < w1; px++) { const t = tp[px]; if (tp[(px + w1 - 1) % w1] >= t && hash(px >> 1, 1201) < 0.55) P(x, px, t + 1, 1, 3 + (hash(px, 1202) * 9 | 0), wMix(Hz, '#e8f0ff', 0.3)); if (px % 4 === 1) P(x, px, t + 8 + (hash(px, 1203) * 20 | 0), 1, 14, wMix(Hz, '#a8b8d0', 0.12)); } });
    /* the valley below the wall: black pine ridges, a village with a few lamps still lit, and a watch tower on a crag standing against the peaks */
    const w2 = 700, valley = wSil(w2, px => { const u = px / w2 * TAU; let t = 172 + 8 * sin(u * 2 + 1) + 4 * sin(u * 5) - ((px * 7) % 6 < 3 ? ((px * 7) % 6) * 1.6 : (6 - (px * 7) % 6) * 1.6); const d = 999; if (d < 46) t = min(t, 118 + d * 1.2 + 4 * sin(px * 0.4)); if (d < 7) t = min(t, 72 + (d > 5 ? 3 : 0)); if (d < 9 && d >= 7) t = min(t, 80); return t; }, tone(0.52), (x, tp) => {
        for (let k = 0; k < 9; k++) { const hx = 150 + k * 17 + (hash(k, 1211) * 8 | 0), hy = tp[hx] - 2; P(x, hx, hy, 9, 8, tone(0.6)[0]); for (let q = 0; q < 5; q++) P(x, hx - 1 + q, hy - q, 11 - q * 2, 1, wMix(Hz, '#e8f0ff', 0.25)); if (k % 3 !== 1) P(x, hx + 3, hy + 3, 2, 2, k % 2 ? '#ffb040' : '#c8843a'); if (k === 4) { P(x, hx + 3, hy - 16, 3, 16, tone(0.6)[0]); P(x, hx + 4, hy - 20, 1, 4, tone(0.6)[0]); } } });
    /* the keep (round 21): the tower the watch fled to, on its crag across the pass, running off the top of the picture, one window still lit;
       and on the road up to it the relief that never came: a column frozen where it stood, spears and three leaning standards */
    const w3 = 900, kc = [wMix(Hz, '#a8b8d0', 0.1), wMix(Hz, '#e8f0ff', 0.4), wMix(Hz, D, 0.3)], kd = wMix(Hz, D, 0.74), ks = wMix(Hz, '#e8f0ff', 0.6), keep = wSil(w3, px => { let t = 186; const d = abs(px - 500); if (px < 500 && d < 150) t = min(t, 112 + d * 0.2 - 2 * abs(sin(px * 0.23)) - 2 * abs(sin(px * 0.71))); if (px >= 500 && d < 80) t = min(t, 110 + d * 0.95 - 4 * abs(sin(px * 0.31)));
        if (d < 31) t = min(t, 34); if (d < 24) t = 0; if (px > 530 && px < 542) t = min(t, 70 + abs(px - 536) * 2); return t; }, kc, (x, tp) => {
        /* set-back ledge and the corbelled gallery high up, snow lying on both, icicles under them */
        P(x, 469, 34, 62, 1, ks); P(x, 469, 35, 62, 2, kc[2]); P(x, 473, -38, 54, 7, kc[0]); P(x, 473, -38, 54, 1, ks); P(x, 473, -37, 1, 6, kc[1]); for (let k = 0; k < 9; k++) { P(x, 474 + k * 6, -31, 3, 3, kc[0]); P(x, 477 + k * 6, -31, 3, 2, kd); } for (let k = 0; k < 14; k++) { const ix = 471 + k * 4 + (k % 3), il = 2 + (hash(k, 1231) * 5 | 0); P(x, ix, 37, 1, il, ks); if (k % 2) P(x, 474 + k * 4, -28, 1, 1 + (il >> 1), ks); }
        /* the lit side (left) and the shaded side of the shaft, arrow slits, the one warm window, a frozen banner, the gate */
        P(x, 477, -VY, 2, VY + 34, kc[1]); P(x, 520, -VY, 4, VY + 34, kc[2]); P(x, 470, 37, 2, 70, kc[1]); P(x, 526, 37, 4, 76, kc[2]);
        for (let y = -66; y < 96; y += 27) { if (y > -40 && y < -26) continue; P(x, 489, y, 1, 6, kd); P(x, 510, y + 9, 1, 6, kd); } P(x, 498, -20, 4, 7, kd); P(x, 499, -19, 2, 5, '#ffb040'); P(x, 499, -19, 2, 1, '#ffe6a0');
        P(x, 513, 40, 1, 20, kd); for (let y = 0; y < 16; y++) P(x, 514, 41 + y, 5 - (y > 12 ? y - 12 : 0), 1, wMix(Hz, y % 5 === 4 ? '#5a1010' : '#a02424', 0.55)); P(x, 494, 100, 12, 14, kd); P(x, 496, 97, 8, 3, kd); P(x, 498, 95, 4, 2, kd); P(x, 497, 104, 1, 10, kc[0]); P(x, 500, 104, 1, 10, kc[0]); P(x, 503, 104, 1, 10, kc[0]);
        P(x, 536, 66, 1, 4, kd); for (let px = 530; px < 543; px++) P(x, px, 70 + abs(px - 536) * 2, 1, 1, ks);
        /* the road: a pale line along the crag, and the column on it */
        for (let px = 352; px < 470; px++) { P(x, px, tp[px], 1, 1, ks); if (px % 7 < 4) P(x, px, tp[px] + 1, 1, 1, kc[1]); }
        { const red = wMix(Hz, '#a02424', 0.5), red2 = wMix(Hz, '#5a1010', 0.5), man = (px, v) => { const y = tp[px] + 1; /* legs caught mid-stride, cloak, head; snow on helm and the weather shoulder; a lit edge toward the moon */
            P(x, px, y - 3, 1, 3, kd); P(x, px + 2 + (v & 1), y - 3, 1, 3, kd); P(x, px - 1, y - 8, 4, 5, kd); P(x, px - 1, y - 4, 5, 1, kd); P(x, px + (v > 1 ? 1 : 0), y - 10, 2, 2, kd); P(x, px + (v > 1 ? 1 : 0), y - 11, 2, 1, ks); P(x, px - 1, y - 8, 2, 1, ks); P(x, px - 1, y - 7, 1, 3, kc[1]);
            if (v === 1) { P(x, px + 4, y - 15, 1, 13, kd); P(x, px + 4, y - 16, 1, 1, ks); } if (v === 2) { P(x, px + 2, y - 7, 2, 4, kc[0]); P(x, px + 2, y - 7, 2, 1, ks); } if (v === 3) { P(x, px - 3, y - 14, 1, 12, kd); P(x, px - 3, y - 15, 1, 1, ks); } },
          std = (px, ln, hh) => { const y = tp[px] + 1; for (let q = 0; q < hh; q++) P(x, px + round(q * ln / hh), y - 2 - q, 1, 1, kd); const fx = px + ln + (ln < 0 ? -7 : 1), fy = y - 2 - hh; P(x, fx, fy, 7, 5, red); P(x, fx, fy, 7, 1, ks); P(x, fx, fy + 3, 7, 2, red2); P(x, fx + (ln < 0 ? 0 : 5), fy + 5, 2, 2, red2); P(x, fx + 3, fy + 2, 1, 1, ks); P(x, px + ln, fy - 1, 1, 1, ks); };
          /* rear knot, one man down in the snow behind it; the main body round the upright standard; the van nearest the gate */
          P(x, 364, tp[364] - 1, 7, 2, kd); P(x, 364, tp[364] - 2, 6, 1, ks); P(x, 371, tp[371] - 3, 2, 2, kd);
          std(383, -5, 19); man(378, 0); man(386, 2); man(393, 1);
          std(418, 1, 24); man(408, 3); man(414, 2); man(422, 0); man(428, 1); man(435, 2);
          std(455, 4, 20); man(448, 1); man(453, 0); man(461, 3); } });
    /* the pass, seen through the breach in the parapet (hall, x 980..1200) and between the merlons near it: the far cliff in strata with snow on its ledges, falling away into shadow;
       the frozen waterfall in three tiers with ice lips and icicle fringes; the road up to the keep in four legs; pines for scale. 1100 wide so it never repeats along the act */
    const pc = [wMix(Hz, D, 0.3), wMix(Hz, '#e8f0ff', 0.35), wMix(Hz, D, 0.52)], ic = [wMix(Hz, '#3c6c8e', 0.6), wMix(Hz, '#6aa4c4', 0.7), wMix(Hz, '#a4d8e8', 0.8), '#dcf4f8'], rd = wMix(Hz, '#e8f0ff', 0.5), dk = wMix(Hz, D, 0.72), pass = wSil(1100, px => { const u = min(px - 236, 918 - px); if (u < 0) return H; return 147 + round(2 * sin(px * 0.05) + 1.5 * sin(px * 0.13)) + (abs(px - 575) < 16 ? 4 : 0) + max(0, 30 - u) * 2.6; }, pc, (x, tp) => {
        for (let px = 240; px < 916; px++) { const t = tp[px]; if (t > 212) continue; for (let y = max(t + 2, 194); y < 216; y++) if (y > 198 || ((px + y) & 1)) P(x, px, y, 1, 1, dk);
          for (let ly = 158; ly < 214; ly += 13) { const y = ly + round(3 * sin(px * 0.021 + ly)); if (y > t + 3 && hash(px >> 3, ly) < 0.72) { P(x, px, y, 1, 1, y > 196 ? pc[0] : pc[1]); P(x, px, y + 1, 1, 1 + (hash(px >> 2, ly + 1) < 0.4 ? 2 : 0), pc[2]); } }
          if (hash(px, 1291) < 0.07) P(x, px, t + 4 + (hash(px, 1292) * 30 | 0), 1, 6 + (hash(px, 1293) * 14 | 0), pc[2]); }
        /* pines on the ledges */
        for (let k = 0; k < 15; k++) { const px = 262 + k * 43 + (hash(k, 1294) * 20 | 0); if (abs(px - 577) < 30 || (px > 600 && px < 730)) continue; const y = 158 + (k % 4) * 13 + round(3 * sin(px * 0.021 + 158 + (k % 4) * 13)); if (y < tp[px] + 10) continue; for (let r = 0; r < 8; r++) P(x, px - (r >> 1), y - 8 + r, 1 + (r >> 1) * 2, 1, dk); P(x, px, y - 9, 1, 1, rd); P(x, px - 1, y - 5, 1, 1, rd); }
        /* the road */
        { const pts = [[606, 216], [704, 198], [640, 181], [716, 165], [672, 151]]; for (let q = 0; q < 4; q++) { const [ax, ay] = pts[q], [bx, by] = pts[q + 1], n = abs(bx - ax); for (let k = 0; k <= n; k++) { const px = round(ax + (bx - ax) * k / n), y = round(ay + (by - ay) * k / n); if (y < tp[px] + 1) continue; P(x, px, y, 2, 1, rd); P(x, px, y + 1, 2, 1, dk); } P(x, bx - 1, by - 1, 3, 3, dk); P(x, bx - 1, by - 2, 3, 1, rd); } }
        /* the frozen fall */
        for (let tr = 0; tr < 3; tr++) { const ya = [0, 166, 189][tr], yb = [166, 189, 217][tr], hw = 15 + tr * 3;
          for (let c = -hw; c < hw; c += 2) { const px = 576 + c, u = c / hw, a = tr ? ya : tp[px] - 1 + round(abs(u) * 3), ln = yb - a - (tr < 2 ? (hash(c, 1302 + tr) * 5 | 0) : 0); if (hash(c + 40, 1305 + tr) < 0.1) continue; P(x, px, a, 2, ln, ic[u < -0.4 ? 2 : u > 0.45 ? 0 : 1]); if (((c + hw) >> 1) % 5 === 1) P(x, px, a + 1, 1, ln - 2, ic[3]); if (((c + hw) >> 1) % 7 === 4) P(x, px + 1, a + 3, 1, ln - 6, ic[0]); if (tr < 2) P(x, px, a + ln, 1, 2 + (hash(c, 1309 + tr) * 5 | 0), ic[3]); }
          if (tr) { P(x, 576 - hw - 1, ya - 1, hw * 2 + 2, 2, ic[3]); P(x, 576 - hw, ya + 1, hw * 2, 1, ic[0]); } }
        for (let c = -13; c < 14; c += 3) P(x, 576 + c, tp[576 + c] - 2, 2, 2, ic[3]); });
    fb(0.22, 0.42); A.dp = [{ c: giant, r: 0.04, y: 0 }, { c: 'far', r: 0.09, y: 0 }, { c: A.fb[0], r: 0.12, v: 2, y: 132 }, { c: keep, r: 0.14, y: 0, o: 30 }, { c: valley, r: 0.2, y: 0 }, { c: A.fb[1], r: 0.26, v: -4, y: 158 }, { c: 'mid', r: 0.42, y: 0 }, { c: pass, r: 0.3, y: 0, o: 25 }]; }
  else if (A.k === 'cathedral') {
    /* outside the nave, seen wherever the wall is down: the bell tower, as wide as a house and taller than the picture, with its flying buttresses */
    const w1 = 900, tower = wSil(w1, px => { const d = abs(px - 520); let t = H + 4; if (d < 34) t = -2; else if (d < 40) t = 30 + (d - 34) * 3; else if (d < 120) { const a = (d - 40) / 80; t = 96 + a * a * 110 - (abs(d - 80) < 5 ? 40 - abs(d - 80) * 5 : 0); } const d2 = abs(px - 170); if (d2 < 16) t = min(t, 60 - max(0, (9 - d2) * 5)); else if (d2 < 60) t = min(t, 150 + (d2 - 16) * 0.5); return t; }, tone(0.5), (x, tp) => { const dk = wMix(Hz, D, 0.72), lt = wMix(Hz, D, 0.3);
        for (let y = 10; y < 200; y += 34) { for (const ox of [-18, 0, 18]) { P(x, 516 + ox, y, 8, 20, dk); P(x, 518 + ox, y - 2, 4, 2, dk); P(x, 516 + ox, y, 1, 20, lt); } P(x, 486, y + 26, 68, 2, lt); P(x, 486, y + 28, 68, 1, dk); }
        for (let y = 20; y < 150; y += 44) { P(x, 520, y + 6, 2, 3, '#ff8a2a'); } for (let d = 44; d < 118; d += 6) { const a = (d - 40) / 80, yy = 104 + a * a * 110; P(x, 520 + d, yy + 6, 2, 10, dk); P(x, 520 - d, yy + 6, 2, 10, dk); }
        for (let y = 80; y < 140; y += 20) P(x, 167, y, 6, 10, dk); });
    fb(0.3, 0.5); A.dpx = (T.ruinFrom || 0) - 60; A.dp = [{ c: 'far', r: 0.08, y: 0 }, { c: A.fb[0], r: 0.12, v: 2, y: 150 }, { c: tower, r: 0.2, y: 0 }, { c: 'mid', r: 0.42, y: 0 }, { c: A.fb[1], r: 0.55, v: -5, y: 170 }]; }
  else if (A.k === 'plague') {
    /* over the roofs: the old aqueduct that fed the town, broken in one place, and the mill of Kvarngränd with its dead sails */
    const w1 = 820, aq = wSil(w1, px => { let t = H + 4; const sp = px % 82, k = floor(px / 82); if (k !== 6) { t = 96; if (sp > 12 && sp < 70) { const a = (sp - 12) / 58; t = 96 + 14; t = 110 + 0; t = min(H + 4, 110 + (1 - sin(a * 3.1416)) * 0 ); } } if (k !== 6 && sp > 12 && sp < 70) { const a = (sp - 12) / 58; t = 96; } if (k === 6) t = sp < 20 ? 96 + sp * 2 : sp > 66 ? 96 + (82 - sp) * 3 : H + 4; const d = abs(px - 300); if (d < 12) t = min(t, 40 + (d > 9 ? 4 : 0)); return t; }, tone(0.3), (x, tp) => { const dk = wMix(Hz, D, 0.5), lt = wMix(Hz, D, 0.12);
        /* cut the arches out */
        x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (let k = 0; k < 10; k++) { if (k === 6) continue; for (let sp = 14; sp < 68; sp++) { const a = (sp - 14) / 54, yt = 116 + round((1 - sin(a * 3.1416)) * 26); x.fillRect(k * 82 + sp, yt, 1, H - yt); } } x.globalCompositeOperation = 'source-over';
        for (let px = 0; px < w1; px += 1) if (tp[px] === 96) { P(x, px, 100, 1, 1, dk); if (px % 9 === 0) P(x, px, 97, 1, 3, dk); } for (let k = 0; k < 10; k++) if (k !== 6) P(x, k * 82 + 2, 104, 1, H, lt);
        /* the mill: cap and four sails, two of them stripped to the ribs */
        for (let q = 0; q < 10; q++) P(x, 290 + q, 40 - q, 20 - q * 2, 1, tone(0.3)[0]); for (const [dx, dy, full] of [[1, -1, 1], [1, 1, 0], [-1, 1, 1], [-1, -1, 0]]) for (let r = 2; r < 34; r++) { P(x, 300 + dx * r, 46 + dy * r * 0.8, 2, 2, dk); if (full && r > 8 && r % 2) P(x, 300 + dx * r + (dx > 0 ? 0 : -5 * dy) , 46 + dy * r * 0.8 + (dy > 0 ? 0 : 0), 5, 2, tone(0.3)[0]); else if (!full && r % 6 === 0) P(x, 300 + dx * r - 3, 46 + dy * r * 0.8, 7, 1, dk); }
        P(x, 299, 60, 3, 4, '#c8b450'); P(x, 296, 78, 2, 3, dk); P(x, 303, 90, 2, 3, dk); });
    fb(0.25, 0.45); A.dp = [{ c: 'far', r: 0.08, y: 0 }, { c: A.fb[0], r: 0.12, v: 2, y: 150 }, { c: aq, r: 0.22, y: 0, dy: -46 }, { c: 'mid', r: 0.42, y: 0 }, { c: A.fb[1], r: 0.55, v: -5, y: 170 }]; }
  else if (A.k === 'crypt' && WOPEN) {
    /* the vault goes on: a second row of piers and arches far back, pale with distance, and the feet of something enormous between them */
    const Hc = WCT[MWALL + 4] || Hz, w1 = 660, back = wSil(w1, px => { const sp = px % 110, a = (sp - 18) / 92; return sp < 18 ? 0 : 30 + (1 - sin(a * 3.1416)) * 70 > 100 ? 0 : 0; }, [wMix(Hc, '#4a86c8', 0.22), wMix(Hc, '#4a86c8', 0.5), wMix(Hc, D, 0.25)], (x, tp) => { x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (let k = 0; k < 6; k++) for (let sp = 20; sp < 108; sp++) { const a = (sp - 20) / 88, yt = 44 + round((1 - sin(a * 3.1416)) ** 0.6 * 60); x.fillRect(k * 110 + sp, yt, 1, 196 - yt); } x.globalCompositeOperation = 'source-over';
        const lt = wMix(Hc, '#4a86c8', 0.5), dk = wMix(Hc, D, 0.25); for (let k = 0; k < 6; k++) { P(x, k * 110 + 1, 30, 1, H, lt); P(x, k * 110 + 16, 30, 2, H, dk); for (let y = 36; y < 196; y += 16) P(x, k * 110 + 2, y, 14, 1, dk); P(x, k * 110 - 2, 26, 24, 4, lt); P(x, k * 110 - 2, 30, 24, 1, dk); } P(x, 0, 196, w1, H - 196, wMix(Hc, D, 0.2)); P(x, 0, 196, w1, 1, lt); });
    const w0 = 520, deep = wSil(w0, px => { const sp = px % 65; return sp < 9 ? 20 : 200; }, [wMix(Hc, '#4a86c8', 0.42), wMix(Hc, '#4a86c8', 0.6), wMix(Hc, '#4a86c8', 0.3)], (x, tp) => { x.fillStyle = wMix(Hc, '#4a86c8', 0.42); for (let k = 0; k < 8; k++) for (let sp = 9; sp < 65; sp++) { const a = (sp - 9) / 56, yb = 20 + round((1 - sin(a * 3.1416)) ** 0.6 * 30); x.fillRect(k * 65 + sp, 0, 1, yb); } for (let k = 0; k < 8; k += 3) { P(x, k * 65 + 34, 150, 3, 4, '#5ab8f0'); P(x, k * 65 + 35, 148, 1, 2, '#a8e8ff'); } });
    A.bg = wMix(Hc, '#4a86c8', 0.55); A.fb = [wFogBand(wMix(Hc, '#4a86c8', 0.5), 1), wFogBand(wMix(Hc, D, 0.5), 4)]; A.dp = [{ c: deep, r: 0.1, y: 0 }, { c: A.fb[0], r: 0.14, v: 2, y: 160 }, { c: back, r: 0.3, y: 0 }]; } }
/* the frame: compose, hand over, give back */
{ const r0 = render; render = function () { const A = WF && WF.amb, lt = typeof lightning === 'number' ? lightning : 0; if (WHDS.on) return r0.apply(this, arguments); WLT = lt; if (!A || !T || A.k !== T.key || state === 'title' || !(A.ring || A.dp || A.cl || A.far)) return r0.apply(this, arguments);
    const s0 = sky, f0 = far, m0 = mid, g0 = fog; let sk = sky, fr = far; if (A.ring) { const east = camX / max(1, L - W) > 0.5 ? 1 : 0, dbl = lt > 0.4 && lt < 0.52; sk = lt > 0.72 || dbl ? A.lit[1] : lt > 0.3 ? A.lit[0] : A.ring[east][floor(time * 2.2) & 3]; lightning = 0; } if (A.far) fr = A.far[floor(time * 5) & 3];
    if (A.dpx && camX + W < A.dpx) { far = mid = fog = A.blank; } else if (A.cl || A.dp) { const x = A.skx; if (sk) x.drawImage(sk, 0, 0); else { x.fillStyle = A.bg || T.ramp[0]; x.fillRect(0, 0, W, H); } if (A.cl) for (const [c, v, y] of A.cl) wTileTo(x, c, time * v + camX * 0.04, y + VY);
      if (A.dp) { for (const p of A.dp) { const c = p.c === 'far' ? fr : p.c === 'mid' ? m0 : p.c; if (c) wTileTo(x, c, camX * p.r + (p.o || 0) + (p.v ? time * p.v : 0), p.y ? p.y + VY : p.dy || 0); } far = mid = fog = A.blank; } else far = fr; sky = A.skc; } else { sky = sk; far = fr; }
    try { return r0.apply(this, arguments); } finally { sky = s0; far = f0; mid = m0; fog = g0; lightning = lt; } }; }
/* ---------- the things the story's found texts hang on, in the acts that had none yet ----------
   WF.found lists the found-text ids the world draws itself; story.js leaves its own prop out for those. */
function wFoundInit(A) { const F = WF, add = (id, x, s, y) => { (A.fp || (A.fp = [])).push({ x, s, y }); (F.found || (F.found = {}))[id] = 1; };
  const carve = (n) => w_obj(26, 14, S => { S.r(0, 0, 26, 14, MSTONE + 3); S.r(0, 0, 26, 1, MSTONE + 5); S.r(0, 13, 26, 1, MSTONE + 1); S.r(0, 0, 1, 14, MSTONE + 4); S.r(25, 0, 1, 14, MSTONE + 2); for (let r = 0; r < 3; r++) { let x = 3; for (let k = 0; x < 22; k++) { const wl = 2 + floor(hash(k + n, r + 1300) * 4); S.r(x, 3 + r * 4, wl, 1, MSTONE + 1); S.r(x, 4 + r * 4, wl, 1, MSTONE + 5); if (hash(k, r + n) < 0.4) S.p(x, 2 + r * 4, MSTONE + 1); x += wl + 2; } } S.edge(); }).cv();
  if (A.k === 'plague') {
    /* the doctor's ledger: a thick book left open on a barrel, a quill still in it */
    add('liggare', 790, w_obj(22, 30, S => { S.cyl ? 0 : 0; S.r(3, 12, 16, 18, MWOOD + 3); S.r(3, 12, 2, 18, MWOOD + 2); S.r(16, 12, 3, 18, MWOOD + 4); S.r(2, 14, 18, 2, MIRON + 3); S.r(2, 25, 18, 2, MIRON + 3); S.r(2, 14, 18, 1, MIRON + 5); S.r(3, 11, 16, 1, MWOOD + 5); for (let x = 6; x < 16; x += 3) S.r(x, 16, 1, 9, MWOOD + 2);
      S.r(1, 7, 20, 4, MBONE + 4); S.r(1, 7, 20, 1, MBONE + 5); S.r(10, 6, 2, 5, MBONE + 2); S.r(1, 10, 20, 1, MWOOD + 1); S.r(0, 8, 1, 3, MBLO + 3); S.r(21, 8, 1, 3, MBLO + 3); for (let x = 3; x < 9; x += 2) S.p(x, 8, MDRK); for (let x = 13; x < 19; x += 2) S.p(x, 9, MDRK); S.l(15, 7, 19, 0, MBONE + 5, 1); S.p(19, 0, MBONE + 3); S.edge(); }).cv(), GY - 29);
    /* chalk on the sluice gate: tally strokes and a few lines of writing */
    { const c = mk(30, 18), x = c.getContext('2d'); x.fillStyle = '#d8d8c0'; for (let k = 0; k < 9; k++) { x.fillRect(1 + k * 3 + (k > 4 ? 2 : 0), 0, 1, 6); } x.fillRect(0, 3, 14, 1); x.fillStyle = '#a8a890'; for (let r = 0; r < 3; r++) { let px = 1; for (let k = 0; px < 27; k++) { const wl = 2 + floor(hash(k, r + 1310) * 4); x.fillRect(px, 9 + r * 3, wl, 1); px += wl + 2; } } x.fillStyle = '#d8d8c0'; x.fillRect(22, 1, 1, 5); x.fillRect(20, 3, 5, 1); add('krita', 1336, c, GY - 62); } }
  else if (A.k === 'fortress') {
    /* the watch log, frozen fast to a crate: a book under a skin of ice with icicles off the edge */
    add('logg', 800, w_obj(26, 26, S => { S.r(2, 10, 22, 16, MWOOD + 3); S.r(2, 10, 22, 1, MWOOD + 5); S.r(2, 10, 1, 16, MWOOD + 2); S.r(23, 10, 1, 16, MWOOD + 4); S.r(2, 17, 22, 1, MWOOD + 1); S.l(3, 11, 22, 25, MWOOD + 2, 1); S.l(22, 11, 3, 25, MWOOD + 2, 1); S.p(3, 11, MIRON + 5); S.p(22, 11, MIRON + 5);
      S.r(5, 6, 16, 4, MBLO + 2); S.r(6, 5, 14, 1, MBONE + 4); S.r(5, 6, 16, 1, MBLO + 4); S.r(12, 6, 2, 4, MGOLDM + 3); S.r(3, 4, 20, 2, MGL2 + 4); S.r(4, 3, 17, 1, MGL2 + 5); S.r(3, 6, 2, 4, MGL2 + 3); S.r(21, 6, 2, 4, MGL2 + 3); S.r(2, 9, 22, 1, MGL2 + 4); for (const [ix, il] of [[4, 5], [9, 3], [15, 6], [20, 4]]) S.r(ix, 10, 1, il, MGL2 + 5); S.edge(); }).cv(), GY - 25);
    add('rist', 1338, carve(1), GY - 58); }
  else if (A.k === 'cathedral') {
    /* the sermon, left lying on a pew */
    add('predikan', 800, w_obj(34, 24, S => { S.r(0, 12, 34, 3, MWOOD + 3); S.r(0, 12, 34, 1, MWOOD + 5); S.r(1, 15, 3, 9, MWOOD + 2); S.r(30, 15, 3, 9, MWOOD + 2); S.r(1, 20, 32, 1, MWOOD + 1); S.r(0, 0, 3, 12, MWOOD + 3); S.r(31, 0, 3, 12, MWOOD + 3); S.r(0, 0, 34, 2, MWOOD + 4); S.r(0, 0, 34, 1, MWOOD + 5); S.r(3, 4, 28, 1, MWOOD + 2); S.e ? 0 : 0; S.p(1, 1, MGOLDM + 4); S.p(32, 1, MGOLDM + 4);
      S.r(12, 9, 11, 3, MBONE + 4); S.r(12, 9, 11, 1, MBONE + 5); S.p(22, 11, MBONE + 2); for (let x = 14; x < 21; x += 2) S.p(x, 10, MDRK); S.edge(); }).cv(), GY - 23);
    add('troskel', 1846, carve(2), GY - 60); }
  /* loose props keep clear of these spots whether or not the story layer is live for the act */
  for (const fp of A.fp || []) for (const q of props) { const d = q.x - fp.x; if (abs(d) < 32) q.x = clamp(fp.x + (d >= 0 ? 32 : -32), 20, L - 20); } }
function wFoundDraw(cx) { const A = WF && WF.amb; if (!A || !A.fp || A.k !== T.key) return; const C = WF.climb; if (C && C.st >= 1 && C.st <= 3) return; for (const p of A.fp) { const X = round(p.x - cx); if (X > -40 && X < W + 40) g.drawImage(p.s, X - (p.s.width >> 1), p.y); } }
{ const b1 = wMechBack; wMechBack = function (cx) { b1(cx); wFoundDraw(cx); }; }
/* ---------- openings in the indoor walls, so the planes behind them can be seen ----------
   Cut out of the built hall canvas once per act build; each opening gets a dark reveal on the side away from the light
   and a light edge toward it, so it reads as a hole through thick stone and not as a sticker. */
function wOpen(x0, x1, top, bot, lite, dark) { const hc2 = hall.getContext('2d'), tp = []; hc2.globalCompositeOperation = 'destination-out'; hc2.fillStyle = '#000'; for (let x = x0; x < x1; x++) { const t = round(top(x)), b = round(bot(x)); tp.push([t, b]); if (b > t) hc2.fillRect(x, t, 1, b - t); } hc2.globalCompositeOperation = 'source-over';
  for (let x = x0; x < x1; x++) { const [t, b] = tp[x - x0]; if (b <= t) continue; const pl = tp[x - x0 - 1], pr = tp[x - x0 + 1]; hc2.fillStyle = dark; hc2.fillRect(x, t, 1, min(3, b - t)); if (!pl || pl[1] <= pl[0]) hc2.fillRect(x, t, 3, b - t); else if (pl[0] > t) hc2.fillRect(x, t, 2, pl[0] - t + 2); hc2.fillStyle = lite; hc2.fillRect(x, b - 1, 1, 1); if (!pr || pr[1] <= pr[0]) hc2.fillRect(x, t + 2, 1, b - t - 2); } }
function wOpenInit(A) { if (!WOPEN || !hall || hall.wOpened) return; hall.wOpened = 1; const lite = WCT[MWALL + 5], dark = WCT[MWALL + 0] || T.ramp[0];
  if (A.k === 'cathedral') { /* unglazed lancets between the piers: the side of the nave is open to the night and the tower */
    for (const wx of T.wins) for (const ox of [108, 122, 136]) { const x0 = wx + ox, c = x0 + 5; if (x0 > (T.tower ? T.tower.x - 280 : L) || x0 + 10 >= L) continue; wOpen(x0, x0 + 10, x => GY - 150 + abs(x + 0.5 - c) * 2.2, x => GY - 52, lite, dark); } }
  else if (A.k === 'crypt') { /* bays where the wall has come down: a ragged hole in stepped courses, the far vault through it */
    T.wins.forEach((wx, k) => { const x0 = wx + 84, x1 = min(L - 4, wx + 128); if (x1 - x0 < 20) return; wOpen(x0, x1, x => GY - 132 + floor(hash(floor(x / 6), k + 1401) * 3) * 6 + (abs(x - (x0 + x1) / 2) > 15 ? 12 : 0), x => GY - 70 - floor(hash(floor(x / 8), k + 1402) * 2) * 6, lite, dark); }); } }

/* the cut openings are switched off: as plain holes they read as flat patches; real arcades belong in the hall painters */
var WOPEN = false;

/* ---------- the world answers a blow ----------
   wHit(x, y, r, power, dir): a blow landed at world (x, y) with reach r; power is the damage to loose props (1 light, 3 heavy, 9 breaks anything), dir -1/1.
   wQuake(x, power): something heavy hit the floor at world x; power 0.3 (heavy landing) .. 1 (ultimate, boss slam) .. 1.5.
   Both only touch props (plain data, already in the net snapshot) and pictures; no damage to fighters, nothing blocks. The pictures use their own
   number generator, so the game's random() sequence is the same whether or not anyone is looking. */
let WRS = 9301; const wRn = () => (WRS = (WRS * 1664525 + 1013904223) >>> 0) / 4294967296;
function wBrk() { const F = WF; if (!F) return null; if (!F.brk || F.brk.k !== T.key) { const chips = {}; for (const m of [MWOOD, MSTONE, MBONE, MIRON, MGL2]) chips[m] = [[4, 3], [5, 4], [3, 3], [m === MWOOD || m === MIRON || m === MBONE ? 9 : 5, 3], [4, 5]].map(([w, h]) => { const a = w_obj(w, h, S => { S.r(0, 0, w, h, m + 4); S.r(0, 0, w, 1, m + 5); S.r(0, h - 1, w, 1, m + 2); S.r(w - 1, 0, 1, h, m + 2); S.p(0, 0, m + 5); S.p(w - 1, h - 1, m + 1); }).cv(), b = w_obj(h, w, S => { S.r(0, 0, h, w, m + 4); S.r(0, 0, 1, w, m + 5); S.r(h - 1, 0, 1, w, m + 2); S.r(0, w - 1, h, 1, m + 1); }).cv(); return [a, b]; });
    const puff = [0, 1, 2, 3, 4].map(k => w_obj(40, 22, S => { for (let q = 0; q < 7; q++) { const a = q / 7 * 6.283 + 0.4, rr = 3 + k * 3.2, br = 4.6 - k * 0.8, cx = 20 + cos(a) * rr * 1.25, cy = 15 - abs(sin(a)) * rr * 0.75 - k; if (br > 0.8) { S.e(cx, cy, br, br * 0.8, MSTONE + 2); S.e(cx - 0.6, cy - 0.6, br * 0.6, br * 0.5, MSTONE + 3); if (br > 2.4) S.p(round(cx - 1), round(cy - 1), MSTONE + 4); } } }).cv());
    const crack = [0, 1, 2].map(v => w_obj(56, 9, S => { let y = 3; for (let x = 0; x < 56; x++) { const d = abs(x - 28) / 28; if (hash(x, 130 + v) < 0.42) y = clamp(y + (hash(x, 140 + v) < 0.5 ? 1 : -1), 1, 5); const th = d < 0.3 ? 3 : d < 0.7 ? 2 : 1; if (d > 0.9 && hash(x, 9 + v) < 0.5) continue; S.r(x, y, 1, th, MDRK); S.p(x, y + th, MWALL + 5); if (th > 1) S.p(x, y - 1, MWALL + 1); if (hash(x, 150 + v) < 0.07 && d < 0.8) { const up = hash(x, 151) < 0.5 ? -1 : 1; for (let q = 1; q < 4; q++) { S.p(x + q, y + up * q, MWALL); if (up > 0) S.p(x + q, y + q + 1, MWALL + 3); } } } }).cv());
    F.brk = { k: T.key, chips, puff, crack, deb: [], crk: [], pf: [], ifl: [], st: new Map(), lq: -9, lx: 0 }; F.qs = 0; }
  return F.brk; }
function wChips(B, x, y0, y1, n, mat, dir, pw) { const set = B.chips[mat] || B.chips[MSTONE]; for (let k = 0; k < n; k++) { if (B.deb.length > 110) B.deb.shift(); B.deb.push({ x: x + (wRn() - 0.5) * 10, y: y1 + wRn() * (y0 - y1), vx: dir * (30 + wRn() * 120) * pw + (wRn() - 0.5) * 70, vy: -(60 + wRn() * 190) * pw, s: set[floor(wRn() * set.length)], t: 0, r: 0, b: 0, gy: GY + 1 + floor(wRn() * 4), ph: floor(wRn() * 8) }); } }
function wHit(x, y, r, power, dir) { const B = wBrk(); if (!B || state === 'title') return 0; let n = 0; dir = dir || 1; for (const p of props) if (!p.dead && abs(p.x - x) < r + p.w && y > GY - p.h - r) { hitProp(p, power, dir, power >= 3); n++; }
  for (const c of WF.cages || []) if (abs(c.x - x) < r + 20) c.kick = max(c.kick || 0, 0.2);
  if (WF.ici) for (const c of WF.ici) if (!c.st && abs(c.x - x) < r && abs(c.y + c.ln / 2 - y) < r + 10) { c.st = 1; B.ifl.push({ x: c.x, y: c.y, ln: c.ln, vy: 0, d: 0 }); } return n; }
function wQuake(x, power) { const B = wBrk(); if (!B || state === 'title' || !(power > 0)) return; if (time - B.lq < 0.1 && abs(x - B.lx) < 40) return; B.lq = time; B.lx = x; power = min(1.5, power); const F = WF; F.qs = max(F.qs || 0, power); if (F.rope) { const k = min(1.2, power * clamp(1.25 - abs(x - 990) / 700, 0.35, 1)); if (k > F.rope.j) { F.rope.j = k; F.rope.jt = time; } }
  for (const c of F.cages || []) if (abs(c.x - x) < 300) c.kick = max(c.kick || 0, min(0.45, 0.12 + 0.3 * power));
  if (power >= 0.5 && !(WX && WX.k === 'tower' && WX.s > 0)) { if (B.crk.length > 5) B.crk.shift(); B.crk.push({ x: round(x), v: floor(wRn() * 3), t: 0, w: min(1, 0.5 + power * 0.5), fl: wRn() < 0.5 }); wChips(B, x, GY, GY - 3, round(3 + 4 * power), T.key === 'fortress' ? MGL2 : MSTONE, wRn() < 0.5 ? -1 : 1, 0.75); B.pf.push({ x, t: 0 }); }
  for (const s2 of F.sc || []) if (abs(s2.x - x) < 300) for (let q = 0; q < 5; q++) wPart(s2.x + (wRn() - 0.5) * 4, s2.y - 4, (wRn() - 0.5) * 50, -20 - wRn() * 50, 0.5 + wRn() * 0.5, T.ac.f[1 + (q & 1)], { add: 1, g: 260 });
  if (F.ici) for (const c of F.ici) if (!c.st && abs(c.x - x) < 70 + 120 * power) { c.st = 1; if (B.ifl.length < 60) B.ifl.push({ x: c.x, y: c.y, ln: c.ln, vy: 0, d: abs(c.x - x) * 0.0022 }); }
  for (const p of props) if (!p.dead && abs(p.x - x) < 26 + 34 * power) hitProp(p, power >= 1 ? 3 : 1, sign(p.x - x) || 1, true);
  /* what was resting overhead comes down: mortar dust out of the vault indoors, snow off the ledges in the fortress, grit elsewhere */
  const ind = T.wins.length > 0, snow = T.key === 'fortress', col = snow ? ['#ffffff', '#c8d8f0'] : [WCT[MSTONE + 5], WCT[MSTONE + 3]], n = round((ind || snow ? 26 : 8) * power);
  for (let k = 0; k < n; k++) { const px = x + (wRn() - 0.5) * 260, col0 = floor(px / 14) * 14 + 5, top = ind ? -VY : snow ? (topEdge[clamp(round(col0), 0, L - 1)] || 0) : GY - 60 - wRn() * 40; if (top > GY - 20) continue; for (let q = 0; q < 5; q++) wPart(col0 + (wRn() - 0.5) * 4, top + q * 6 + wRn() * 6, (wRn() - 0.5) * 8, 30 + wRn() * 40, 1.1 + wRn() * 0.9, col[q % 2], { g: 190, s: q < 2 ? 3 : 2 }); } }
function wBrkUpd(dt) { const B = wBrk(); if (!B) return; const F = WF; if (F.qs > 0) F.qs = max(0, F.qs - dt * 1.6);
  /* props that changed state since last look (here or on the host): throw the pieces */
  for (const p of props) { const cur = p.dead ? 2 : p.hp < p.max ? 1 : 0, key = p.x, was = B.st.get(key); if (was === undefined) { B.st.set(key, cur); continue; } if (cur > was) { B.st.set(key, cur); const S = F.pspr && F.pspr[p.type], mat = S && S.mat !== undefined ? S.mat : MSTONE; let dir = 1, bd = 1e9; for (const h of heroes) if (abs(h.x - p.x) < bd) { bd = abs(h.x - p.x); dir = sign(p.x - h.x) || 1; }
      wChips(B, p.x, GY - 2, GY - p.h, cur === 2 ? 10 + min(10, p.h >> 2) : 5, mat, dir, cur === 2 ? 1 : 0.7); if (cur === 2) { B.pf.push({ x: p.x, t: 0 }); if (S && S.fl) for (let q = 0; q < 6; q++) wPart(p.x + (wRn() - 0.5) * 12, GY - p.h + 4, (wRn() - 0.5) * 60, -30 - wRn() * 60, 0.5 + wRn() * 0.4, T.ac.f[1 + (q & 1)], { g: 200, add: 1 }); } } else if (cur < was) B.st.set(key, cur); }
  for (const d of B.deb) { d.t += dt; if (d.r) continue; d.vy += 560 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y >= d.gy) { d.y = d.gy; if (!d.b && d.vy > 150) { d.b = 1; d.vy *= -0.32; d.vx *= 0.45; } else { d.r = 1; d.t = 0; } } }
  B.deb = B.deb.filter(d => !d.r || d.t < 9); for (const c of B.crk) c.t += dt; B.crk = B.crk.filter(c => c.t < 14); for (const q of B.pf) q.t += dt; B.pf = B.pf.filter(q => q.t < 0.45);
  for (const c of B.ifl) { if (c.d > 0) { c.d -= dt; continue; } c.vy += 620 * dt; c.y += c.vy * dt; if (c.y + c.ln >= GY) { c.dead = 1; wChips(B, c.x, GY, GY - 4, 2 + (c.ln > 9 ? 2 : 0), MGL2, wRn() < 0.5 ? -1 : 1, 0.5); } } B.ifl = B.ifl.filter(c => !c.dead); }
function wBrkDraw(cx) { const A0 = WF && WF.amb, k0 = A0 && A0.nfK > 0 ? (A0.nfK < 0.4 ? 0.05 : A0.nfK < 0.8 ? 0.1 : 0.15) : 0; if (k0) { g.fillStyle = 'rgba(0,0,0,' + k0 + ')'; g.fillRect(0, -VY, W, GY + VY); }
  const B = WF && WF.brk; if (!B || B.k !== T.key) return;
  for (const c of B.crk) { const X = round(c.x - cx); if (X < -40 || X > W + 40) continue; const s = B.crack[c.v], k = min(1, c.t / 0.12) * c.w * (c.t > 13 ? 14 - c.t : 1), hw = max(1, round(28 * k)); g.drawImage(s, 28 - hw, 0, hw * 2, 9, X - hw, GY + 2, hw * 2, 9); }
  for (const d of B.deb) { const X = round(d.x - cx); if (X < -10 || X > W + 10) continue; const s = d.s[d.r ? d.ph & 1 : floor(d.t * 14 + d.ph) & 1], sink = d.r && d.t > 8 ? round((d.t - 8) * s.height) : 0; if (sink >= s.height) continue; g.drawImage(s, 0, 0, s.width, s.height - sink, X - (s.width >> 1), round(d.y) - s.height + sink, s.width, s.height - sink); }
  for (const q of B.pf) { const X = round(q.x - cx), s = B.puff[min(4, floor(q.t / 0.09))]; g.drawImage(s, X - 20, GY - 18); }
  if (WF.ici) { const c4 = WCT[MGLS + 4], c5 = WCT[MGLS + 5], c3 = WCT[MGLS + 3], ic = (X, y, ln) => { R(X, y, 1, ln, c4); R(X, y + ln, 1, 1, c5); if (ln > 7) R(X + 1, y, 1, ln >> 1, c3); }; for (const c of WF.ici) { const X = c.x - cx; if (X < -4 || X > W + 4) continue; if (c.st) { R(X, c.y, 1, 2, c3); if (c.ln > 7) R(X + 1, c.y, 1, 1, c3); } else ic(X, c.y, c.ln); } for (const c of B.ifl) ic(c.x - cx, round(c.y) + (c.d > 0 ? (floor(time * 30) & 1) : 0), c.ln); } }
/* WBRK_HOOK: functions called once as fn(prop, x, y) when a loose prop breaks, on the deciding side only (never on an online guest) */
const WBRK_HOOK = [];
{ const k0 = breakProp; breakProp = function (p, dir) { const was = p && p.dead, v = k0.apply(this, arguments); if (p && !was && p.dead && !(typeof netGuest === 'function' && netGuest())) for (const fn of WBRK_HOOK) try { fn(p, p.x, GY - p.h / 2); } catch (e) {} return v; }; }
{ const m0 = wMech, b0 = wMechBack; wMech = function (dt) { m0(dt); wBrkUpd(dt); if (!wBrk.hk) { wBrk.hk = 1; const q0 = quakeAt; quakeAt = function (x, r) { const v = q0.apply(this, arguments); try { wQuake(x, min(1.5, (r || 120) / 150)); } catch (e) {} return v; };
      if (typeof ultBeat === 'function') { const u0 = ultBeat; ultBeat = function (h) { const v = u0.apply(this, arguments); try { if (h) wQuake(h.x + (h.face || 1) * 70, 0.8); } catch (e) {} return v; }; } } };
  wMechBack = function (cx) { b0(cx); wBrkDraw(cx); }; }

/* =====================================================================================================================
   THE WORLD AT DISPLAY RESOLUTION (hi-res path, act I "Askheden" so far)
   When the canvas runs at 2x or 3x (HIRES_NOW > 1, js/game.js) and window.WHD is on (F7, saved as 'askfall.whd'), the
   moor is not the 640x360 pixel picture enlarged: every layer is drawn again as smooth shapes at the canvas's own
   resolution. Nothing of the game changes: W, H, GY, platforms, props, camera and all logic stay in 640x360 units, and
   the pixel path above is what runs at scale 1, with the flag off, and in every other act.
   How it sits on the engine, all from this file:
   - the outermost render wrapper (end of this block) decides per frame; when the hi-res path is on it hands the engine
     blank sky / far / mid / hall / fore canvases, no rain colour and no engine flames, and takes fxBetween (the one call
     game.js makes between the backdrop and the hall) to draw sky, planes, haze and the baked hall sections itself;
   - drawBackFx / drawFrontFx / drawProp / wPlats branch to the wHd* versions while WHDS.on is set;
   - static art is baked into offscreen canvases at the canvas scale (coordinates still in game units): the sky, the
     parallax planes, and the playfield in sections of WHD_SW units, each drawn a few items per frame (wHdWork) and
     kept in a small cache; until a section is ready the pixel hall is shown in its place;
   - everything here is decoration: it reads the world (topEdge, WF, plats, props) and writes nothing the game reads.
   ===================================================================================================================== */
var WHD = true; try { const v = localStorage.getItem('askfall.whd'); if (v === '0') WHD = false; } catch (e) { }
if (typeof window !== 'undefined') window.WHD = WHD;
const WHDA = {}; const WHD_SW = 256, WHD_KEEP = 6, WHD_BUD = 2.2;
const WHDS = { fresh: [], on: false, s: 0, k: '', ep: 0, sec: new Map(), bk: null, sky: null, cl: null, pl: null, fg: null, fo: null, spr: new Map(), items: null, lab: '', labT: 0, bl: null, nf: 0, nfT: 0, disc: new Map(), base: null, ms: 0, n: 0 };
if (typeof addEventListener === 'function') addEventListener('keydown', e => { if (e && e.code === 'F7' && !e.repeat) { if (e.preventDefault) e.preventDefault(); WHD = window.WHD = !WHD; try { localStorage.setItem('askfall.whd', WHD ? '1' : '0'); } catch (x) { } WHDS.lab = WHD ? 'VÄRLD SKARP' : 'VÄRLD PIXEL'; WHDS.labT = performance.now() + 1300; } }, true);

/* ---------- small tools ---------- */
const wHdMk = (w, h) => { const c = mk(max(1, Math.ceil(w)), max(1, Math.ceil(h))); WHDS.fresh.push(c); return c; };
function wHdSettle(c0) { const S = WHDS, a = c0 ? [c0] : S.fresh.splice(0); for (const c of a) { if (!c || c.width < 2) continue; try { if (typeof main !== 'undefined') { main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; main.drawImage(c, 0, 0, 1, 1, 0, 0, 1, 1); main.restore(); } } catch (e) { } } }
const wHdA = (c, a) => { const p = hex(c); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; };
const wHdC = (m, t) => WCT[m + t];
const wHdLg = (X, x0, y0, x1, y1, st) => { const gr = X.createLinearGradient(x0, y0, x1, y1); for (let k = 0; k < st.length; k += 2) gr.addColorStop(st[k], st[k + 1]); return gr; };
const wHdRg = (X, x, y, r0, r1, st) => { const gr = X.createRadialGradient(x, y, r0, x, y, r1); for (let k = 0; k < st.length; k += 2) gr.addColorStop(st[k], st[k + 1]); return gr; };
/* a closed smooth blob through points (Catmull-Rom as beziers) */
function wHdBlob(P, pts, t = 0.5) { const n = pts.length; P.moveTo(pts[0][0], pts[0][1]); for (let k = 0; k < n; k++) { const p0 = pts[(k + n - 1) % n], p1 = pts[k], p2 = pts[(k + 1) % n], p3 = pts[(k + 2) % n]; P.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3, p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3, p2[0], p2[1]); } P.closePath(); return P; }
/* an open smooth line through points, appended to path P (first point is a moveTo unless cont) */
function wHdCurve(P, pts, cont, t = 0.5) { const n = pts.length; if (cont) P.lineTo(pts[0][0], pts[0][1]); else P.moveTo(pts[0][0], pts[0][1]); for (let k = 0; k < n - 1; k++) { const p0 = pts[max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[min(n - 1, k + 2)]; P.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * t / 3, p1[1] + (p2[1] - p0[1]) * t / 3, p2[0] - (p3[0] - p1[0]) * t / 3, p2[1] - (p3[1] - p1[1]) * t / 3, p2[0], p2[1]); } return P; }
/* a limb: a tapering body round a centre line [[x, y, width], ...], added to path P as one closed outline */
function wHdLimb(P, pts) { const n = pts.length, L0 = [], R0 = []; for (let k = 0; k < n; k++) { const a = pts[max(0, k - 1)], b = pts[min(n - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, hw = pts[k][2] / 2; L0.push([pts[k][0] + nx * hw, pts[k][1] + ny * hw]); R0.push([pts[k][0] - nx * hw, pts[k][1] - ny * hw]); }
  wHdCurve(P, L0); const e = pts[n - 1], tip = pts[n - 1][2] / 2; if (tip > 0.3) { P.lineTo(R0[n - 1][0], R0[n - 1][1]); } wHdCurve(P, R0.reverse(), true); P.closePath(); return P; }
/* toon shading of a closed shape: body tone, a shade band along the lower right, a light band along the upper left (only where the shape is thick enough to carry one) */
function wHdToon(X, P, base, lite, dark, rw = 0.7, sw = 1.5, ink = 0, k = 0) {
  X.save(); if (ink) { X.strokeStyle = typeof ink === 'string' ? ink : '#03070a'; X.lineWidth = 1; X.lineJoin = 'round'; X.stroke(P); }
  X.fillStyle = dark || base; X.fill(P);
  if (dark && sw > 0) { X.save(); X.clip(P); X.translate(-sw, -sw); X.fillStyle = base; X.fill(P); X.restore(); }
  if (lite && rw > 0) { const kk = k || rw + sw + 0.4; X.save(); X.clip(P); X.translate(-kk, -kk); X.clip(P); X.fillStyle = lite; X.fillRect(-4000, -4000, 9000, 9000); X.translate(kk + rw, kk + rw); X.clip(P); X.translate(-rw - sw, -rw - sw); X.fillStyle = base; X.fill(P); X.restore(); }
  X.restore(); }
/* a soft tint laid inside a shape (volume, grime, haze): fill style st over the box [x0,y0,x1,y1], clipped to P */
function wHdIn(X, P, st, x0, y0, x1, y1, op) { X.save(); X.clip(P); if (op) X.globalCompositeOperation = op; X.fillStyle = st; X.fillRect(x0, y0, x1 - x0, y1 - y0); X.restore(); }
const wHdRR = (P, x, y, w, h, r) => { r = min(r, w / 2, h / 2); P.moveTo(x + r, y); P.lineTo(x + w - r, y); P.quadraticCurveTo(x + w, y, x + w, y + r); P.lineTo(x + w, y + h - r); P.quadraticCurveTo(x + w, y + h, x + w - r, y + h); P.lineTo(x + r, y + h); P.quadraticCurveTo(x, y + h, x, y + h - r); P.lineTo(x, y + r); P.quadraticCurveTo(x, y, x + r, y); P.closePath(); return P; };
/* a dead tree as limbs: the same forking as w_deadTree, as tapering curves. Returns { P (all limbs), tips } */
function wHdTree(x, yb, h, sd, wd0, lean = 0, dmax = 6) { const P = new Path2D(), tips = [];
  const br = (px, py, a, len, wd, dep) => { const hh = hash(px * 0.37 + dep, py * 0.61 + sd), sn = hash(py + sd, px) < 0.5 ? -1 : 1, bend = (hash(px + dep * 3, sd + py) - 0.5) * 0.5, mx = px + cos(a + bend * 0.5) * len * 0.5, my = py + sin(a + bend * 0.5) * len * 0.5, ex = px + cos(a) * len, ey = py + sin(a) * len, w1 = max(0.35, wd - (dep > 3 ? 0.5 : 1.1));
    wHdLimb(P, [[px, py, wd], [mx, my, (wd + w1) / 2], [ex, ey, len < 7 || dep > dmax ? 0.25 : w1]]);
    if (len < 7 || dep > dmax) { tips.push([ex, ey]); return; }
    if (hh < 0.14 && dep > 0) return;
    br(ex, ey, a + sn * (0.18 + hh * 0.45), len * (0.7 + hh * 0.12), max(0.5, wd - 1), dep + 1); br(ex, ey, a - sn * (0.35 + hash(px + sd, py) * 0.6), len * (0.55 + hash(ex, ey) * 0.2), max(0.4, wd - 1.6), dep + 1);
    if (wd > 3 && hash(ex, sd) < 0.5) br(px + cos(a) * len * 0.55, py + sin(a) * len * 0.55, a + sn * 1.1, len * 0.42, 1.2, dep + 3); };
  /* root flare */
  wHdBlob(P, [[x - wd0 * 1.5, yb + 1], [x - wd0 * 0.6, yb - 5], [x, yb - 8], [x + wd0 * 0.6, yb - 5], [x + wd0 * 1.5, yb + 1]], 0.4);
  br(x, yb - 3, -PI / 2 + lean, h * 0.36, wd0, 0); return { P, tips }; }

/* ---------- when the hi-res path runs ---------- */
function wHdWant() { if (typeof hiresWant !== 'function') return 1; if (typeof HIRES_FORCE !== 'undefined' && HIRES_FORCE) return HIRES_FORCE; const st = state; let n = 1; try { state = 'play'; n = hiresWant(); } catch (e) { } finally { state = st; } return n; }
function wHdOk() { return !!(WHD && typeof Path2D === 'function' && T && (T.key === 'moor' || WHDA[T.key]) && WF && WF.whd && WF.amb && WF.amb.k === T.key && topEdge); }
/* the sprites that are otherwise made the first time they are drawn (platforms, one prop of each kind): made here, one job each, so the first smooth frame makes nothing */
function wHdWarmJobs() { const J = [() => { try { (WHDA[T.key] ? WHDA[T.key].plats : wHdPlats)(camX); } catch (e) { } return true; }], seen = {}; for (const p of typeof props !== 'undefined' && props ? props : []) { if (seen[p.type]) continue; seen[p.type] = 1; J.push(() => { try { wHdProp(p, camX); } catch (e) { } return true; }); } return J; }
function wHdSync(s) { const S = WHDS, k = T.key + ':' + s + ':' + L; if (S.k === k) return; wHdFree(); S.k = k; S.s = s; S.ep++; S.fo = S.plgi = S.plwg = null; S.ready = false; S.bk = wHdJobs().concat(wHdWarmJobs()); }
/* background baking: a queue of small jobs, a few ms per frame */
function wHdWork(ms) { const S = WHDS, t0 = performance.now(); let n = 0; while (S.bk && S.bk.length) { const j = S.bk[0]; let done = true; try { done = j(t0 + ms); } catch (e) { done = true; if (!S.err) { S.err = 1; console.error('whd bake:', e); } } if (done) S.bk.shift(); n++; wHdSettle(); break; }
  /* the playfield sections round the camera */
  if (performance.now() - t0 < ms && S.items) { const c0 = floor((camX - 150) / WHD_SW), c1 = floor((camX + W + 150) / WHD_SW), vis0 = floor(camX / WHD_SW), vis1 = floor((camX + W - 1) / WHD_SW); const ord = []; for (let k = vis0; k <= vis1; k++) ord.push(k); for (let k = c0; k <= c1; k++) if (!ord.includes(k)) ord.push(k);
    for (const k of ord) { if (k < 0 || k * WHD_SW >= L) continue; const sc = wHdSec(k); if (!sc.done) { wHdSecStep(sc, t0 + ms, 1); break; } } } }

/* ---------- the backdrop: sky, drifting cloud, the dead sun, four planes with fog between them ---------- */
const wHdK = k => WCT[MSKYM + k];
/* a cloud mass: billowed top, a ragged underside that thins into the air, inner tiers of billows, and a lip of light on the side that faces (lx, ly) */
function wHdCloud(X, cx, cy, w, h, sd, top, body, rim, a = 1, o = {}) { const n0 = max(4, round(w / (h * 1.2))), pf = [], pb = [], mk = (row, sc, dy, nar, n = n0) => { const out = []; for (let k = 0; k <= n; k++) { const u = k / n, e = sin(u * PI) ** 0.6, r = h * (0.5 + 0.5 * hash(k + row * 17, sd)) * (0.3 + 0.7 * e) * sc; out.push([cx + (u - 0.5) * w * nar + (hash(sd + row * 5, k + 7) - 0.5) * h * 0.5, r * 1.5, r * (0.75 + 0.25 * hash(k + 3, sd + row)), dy]); } return out; };
  pf.push(...mk(0, 1, 0, 1)); pb.push(...(o.deck ? mk(3, 0.6, 0, 0.8, max(2, round(n0 / 3))) : mk(3, 0.42, 0, 0.9)));
  const x0 = cx - w / 2 - h, x1 = cx + w / 2 + h, env = (L2, x) => { let t = 0; for (const p of L2) { const d = (x - p[0]) / p[1]; if (d > -1 && d < 1) t = max(t, p[2] * sqrt(1 - d * d)); } return t; };
  const path = (L2, dy, close) => { const P = new Path2D(); P.moveTo(x0, cy + dy); for (let x = x0; x <= x1; x += 0.4) P.lineTo(x, cy + dy - env(L2, x)); if (close) { for (let x = x1; x >= x0; x -= 0.5) { const u = clamp((x - x0) / (x1 - x0), 0, 1); P.lineTo(x, cy + h * 0.22 * sin(u * PI) ** 0.7 + env(pb, x)); } } else { P.lineTo(x1, cy + h * 2); P.lineTo(x0, cy + h * 2); } P.closePath(); return P; };
  const P = path(pf, 0, true), y0 = cy - h * 1.05, y1 = cy + h * 0.7, lx = o.lx === undefined ? -0.65 : o.lx, ly = o.ly === undefined ? -0.76 : o.ly, lip = (Pt, wd, col) => { const Q = new Path2D(); Q.rect(x0 - 9, y0 - 9, x1 - x0 + 18, h * 4); Q.addPath(Pt, new DOMMatrix().translate(-lx * wd, -ly * wd)); X.fillStyle = col; X.fill(Q, 'evenodd'); };
  X.save(); X.globalAlpha = a; X.fillStyle = wHdLg(X, 0, y0, 0, y1, [0, top, 0.42, body, 0.7, wHdA(body, 0.92), 1, wHdA(body, o.fade === undefined ? 0.3 : o.fade)]); X.fill(P); X.clip(P);
  /* billows inside the mass: each tier a shade darker below its own lit lip */
  for (let j = 1; j <= (o.tiers === undefined ? 2 : o.tiers); j++) { const Tj = path(mk(j, 0.8 - j * 0.12, 0, 0.92 - j * 0.14), h * 0.3 * j, false); X.save(); X.clip(Tj); X.fillStyle = wHdA(body, 0.3); X.fillRect(x0, y0, x1 - x0, h * 3); if (rim) { X.globalAlpha = a * 0.5; lip(Tj, 1.1, rim); } X.restore(); }
  if (rim) lip(P, 1.4, rim);
  X.restore(); }
function wHdSkyBake() { const s = WHDS.s, c = wHdMk(W * s, H * s), X = c.getContext('2d'), K = wHdK, SX = 250, SY = 136; X.setTransform(s, 0, 0, s, 0, 0);
  X.fillStyle = wHdLg(X, 0, 0, 0, H, [0, wMix('#03090c', K(0), 0.6), 0.2, K(1), 0.42, K(3), 0.58, K(5), 0.7, K(6), 0.8, wMix(K(7), K(8), 0.5), 0.9, K(7), 1, K(5)]); X.fillRect(0, 0, W, H);
  /* the red light of the dead sun in the air round it: round, wide, fading to nothing; and a pale break in the cloud low in the east */
  X.fillStyle = wHdRg(X, SX, SY, 18, 230, [0, 'rgba(170,40,26,0.5)', 0.22, 'rgba(140,34,26,0.3)', 0.55, 'rgba(96,28,26,0.12)', 1, 'rgba(60,20,20,0)']); X.fillRect(0, 0, W, H);
  X.fillStyle = wHdRg(X, 470, 238, 10, 230, [0, 'rgba(120,190,160,0.22)', 1, 'rgba(120,190,160,0)']); X.fillRect(0, 0, W, H);
  const cloud = (cx, cy, w, h, sd, dep, al) => { const dx = SX - cx, dy = SY - cy, d = hypot(dx, dy) || 1, warm = clamp(1 - d / 250, 0, 1) ** 1.3, top = wMix(wMix(K(3), K(6), dep), '#5a2a24', warm * 0.55), body = wMix(wMix(K(1), K(4), dep), '#1c0e10', warm * 0.5), rim = wHdA(wMix(wMix(K(7), K(9), dep * 0.5), '#f0643a', warm), (0.45 + 0.45 * warm) * (cy < 40 ? 0.3 : 1));
    wHdCloud(X, cx, cy, w, h, sd, top, body, rim, al, { lx: dx / d, ly: dy / d, fade: 0.2, deck: cy < 100 ? 1 : 0 }); };
  /* far banks low over the horizon, paler the lower they lie */
  for (let k = 0; k < 8; k++) { const u = hash(k, 1501), cy = 172 + u * 60, w = 150 + hash(k, 1502) * 220, cx = hash(k, 1503) * (W + 200) - 100, h = 8 + (1 - u) * 10; if (abs(cx - SX) < w / 2 + 40 && cy < 180) continue; cloud(cx, cy, w, h, 40 + k, 0.75 + u * 0.25, 0.7); }
  /* the storm itself: masses that stand round the sun and leave it bare; their sides toward it burn */
  for (const [cx, cy, w, h, sd] of [[60, 132, 230, 30, 71], [452, 124, 250, 32, 72], [610, 150, 200, 24, 73], [-20, 78, 260, 38, 74], [150, 62, 240, 34, 75], [352, 58, 260, 36, 76], [560, 70, 280, 40, 77], [250, 24, 360, 34, 78], [40, 16, 300, 30, 79], [520, 10, 320, 32, 80]]) cloud(cx, cy, w, h, sd, cy > 100 ? 0.45 : cy > 40 ? 0.2 : 0, 0.96);
  return { c }; }
/* drifting cloud: one high deck of torn dark masses that tiles sideways and passes slowly over everything */
function wHdCloudBake(v) { const s = WHDS.s, w = 800, hh = 104, c = wHdMk(w * s, hh * s), X = c.getContext('2d'), K = wHdK; X.setTransform(s, 0, 0, s, 0, 0);
  for (const o of [-w, 0, w]) { X.save(); X.translate(o, 0); for (let k = 0; k < 5; k++) { const cx = (k + 0.5) / 5 * w + (hash(k, 1511) - 0.5) * 90, cy = 30 + hash(k, 1513) * 34, bw = 170 + hash(k, 1514) * 130, bh = 18 + hash(k, 1516) * 14;
      wHdCloud(X, cx, cy, bw, bh, 60 + k, wMix(K(2), K(4), 0.5), wMix('#03090c', K(1), 0.7), null, 0.9, { fade: 0.12, tiers: 2, deck: 1 }); } X.restore(); }
  return { c, w, h: hh, y: -12, v: 5, r: 0.03 }; }
/* a silhouette given form: a shaded far side, a lip of light on the side toward the dead sun at sx (warm near it, pale far from it) */
function wHdForm(X, P, sx, shade, sw = 4, sy = 60) { X.save(); X.clip(P); const lit = wHdRg(X, sx, sy, 20, 300, [0, 'rgba(236,100,56,0.8)', 0.16, 'rgba(200,104,70,0.42)', 0.4, 'rgba(150,200,180,0.3)', 1, 'rgba(150,200,180,0.24)']);
  for (const d of [-1, 1]) { X.save(); X.beginPath(); if (d > 0) X.rect(sx, -400, 4000, 900); else X.rect(sx - 4000, -400, 4000, 900); X.clip();
    let Q = new Path2D(); Q.rect(-4000, -400, 9000, 900); Q.addPath(P, new DOMMatrix().translate(-d * sw, 0)); X.fillStyle = shade; X.fill(Q, 'evenodd');
    Q = new Path2D(); Q.rect(-4000, -400, 9000, 900); Q.addPath(P, new DOMMatrix().translate(d * 1.1, 1)); X.fillStyle = lit; X.fill(Q, 'evenodd'); X.restore(); }
  X.restore(); }
/* a skyline as a closed path: top(px) sampled finer than a game pixel, closed along the bottom yb */
function wHdSkyline(top, w, yb, x0 = 0, st = 0.34) { const P = new Path2D(); P.moveTo(x0, yb); for (let px = x0; px <= x0 + w + 0.001; px += st) P.lineTo(px, top(px)); P.lineTo(x0 + w, yb); P.closePath(); return P; }
function wHdPlane(w, y0, y1, r, o, draw) { const s = WHDS.s, c = wHdMk(w * s, (y1 - y0) * s), X = c.getContext('2d'); X.setTransform(s, 0, 0, s, 0, -y0 * s); for (const dx of [-w, 0, w]) { X.save(); X.translate(dx, 0); draw(X); X.restore(); } return { c, w, y: y0, h: y1 - y0, r, o: o || 0 }; }
/* a hanged shape for the planes: rope, head, body, feet, in one flat tone */
function wHdFarHanged(X, x, y, ln, col, sc = 1) { X.fillStyle = col; X.fillRect(x - 0.25 * sc, y, 0.5 * sc, ln); const P = new Path2D(); P.ellipse(x, y + ln + 1.6 * sc, 1.5 * sc, 1.8 * sc, 0, 0, 6.2832); wHdBlob(P, [[x - 2 * sc, y + ln + 3.4 * sc], [x + 2 * sc, y + ln + 3.4 * sc], [x + 2.2 * sc, y + ln + 12 * sc], [x + 1 * sc, y + ln + 18 * sc], [x - 1 * sc, y + ln + 17 * sc], [x - 2.2 * sc, y + ln + 12 * sc]], 0.6); X.fill(P); }
function wHdCityBake() { const K = wHdK, w1 = 640, TAU = 6.2832;
  const top = p => { const px = ((p % w1) + w1) % w1; let t = 176 + 5 * sin(px / w1 * TAU) + 3 * sin(px / w1 * TAU * 3 + 1); const u = px - 250;
    if (px > 120 && px < 500) { t = min(t, 160 - (floor(px / 8) % 2) * 2); const hx = (px - 120) % 26, hk = floor((px - 120) / 26); t = min(t, 150 - (hash(hk, 1101) * 16 | 0) - max(0, 7 - abs(hx - 13) * (0.6 + hash(hk, 1102) * 0.5))); }
    if (u > -46 && u < 46) t = min(t, 122 - max(0, 14 - abs(u) * 0.5));
    if (abs(u) < 13) t = min(t, 44 + (abs(u) > 10 ? 4 : 0) - max(0, (7 - abs(u)) * 4));
    if (abs(u - 34) < 5) t = min(t, 96 - max(0, (5 - abs(u - 34)) * 5)); if (abs(u + 34) < 5) t = min(t, 100 - max(0, (5 - abs(u + 34)) * 5));
    if (abs(px - 150) < 7) t = min(t, 128 - max(0, (5 - abs(px - 150)) * 3)); if (abs(px - 452) < 8) t = min(t, 120 - max(0, (6 - abs(px - 452)) * 3)); return t; };
  const c0 = wMix(K(6), '#3c6f7c', 0.42), c1 = wMix(K(8), '#5f96a0', 0.35);
  return wHdPlane(w1, 8, 224, 0.05, -8, X => { const P = wHdSkyline(top, w1, 226);
    X.fillStyle = wHdLg(X, 0, 30, 0, 200, [0, wMix(c0, '#0c2226', 0.25), 0.45, c0, 1, c1]); X.fill(P);
    /* the belfry: the sky and the ring stand in its openings; the edges that face the sun take its red */
    X.save(); X.globalCompositeOperation = 'destination-out'; for (const bx of [243.2, 253.2]) { const Q = new Path2D(); Q.moveTo(bx, 71); Q.lineTo(bx, 54); Q.quadraticCurveTo(bx + 1.8, 50.4, bx + 3.6, 54); Q.lineTo(bx + 3.6, 71); Q.closePath(); X.fill(Q); } X.restore();
    wHdForm(X, P, 268, wHdA(wMix(c0, '#0a1c22', 0.7), 0.5), 3.4);
    /* roofs a shade darker than their walls, and mist lying at the foot of the town */
    X.save(); X.clip(P); const Rf = wHdSkyline(p => top(p) + 5 + 3 * hash(floor(p / 13), 1105), w1, 226); const Qr = new Path2D(); Qr.rect(-10, 0, w1 + 20, 230); Qr.addPath(Rf); X.fillStyle = wHdA(wMix(c0, '#0a1c22', 0.6), 0.32); X.fill(Qr, 'evenodd'); X.fillStyle = wHdLg(X, 0, 150, 0, 200, [0, wHdA(c1, 0), 1, wHdA(wMix(c1, '#9fd0bc', 0.3), 0.75)]); X.fillRect(0, 150, w1, 80); X.restore();
    X.fillStyle = wMix(c0, '#0c2226', 0.4); for (let y = 78; y < 118; y += 9) X.fillRect(249.2, y, 1.6, 5); for (let px = 120; px < 500; px += 4) X.fillRect(px, 160, 2, 1.6);
    for (let k = 0; k < 44; k++) { const lx = 126 + floor(hash(k, 1111) * 370), ly = top(lx) + 7 + floor(hash(k, 1112) * 16); if (ly < 160) { X.fillStyle = k % 3 ? 'rgba(244,164,76,0.95)' : 'rgba(190,120,60,0.85)'; X.fillRect(lx, ly, 1, 1.9); if (k % 4 === 0) X.fillRect(lx + 1.8, ly, 1, 1.9); if (k % 7 === 0) { X.fillStyle = 'rgba(255,170,80,0.16)'; X.fillRect(lx - 2, ly - 2, 5.6, 6); } } } }); }
function wHdFarBake() { const K = wHdK, w = 560, TAU = 6.2832, per = (x, f, s) => sin(x / w * TAU * f + s);
  /* two ridges of the dead town beyond the heath: towers and the far cathedral, then lower roofs */
  const T1 = [], T2 = []; for (let k = 0; k < 5; k++) T1.push([hash(k, 21) * w, 9 + hash(k, 22) * 16, 50 + hash(k, 23) * 80, 24 + hash(k, 24) * 40]);
  for (let k = 0; k < 26; k++) T2.push([hash(k, 1) * w, 5 + hash(k, 2) * 14, 22 + hash(k, 3) * 60, 10 + hash(k, 4) * 26, k]);
  const wr = (px, cx) => { let d = px - cx; d -= round(d / w) * w; return d; };
  const h1 = p => { const px = ((p % w) + w) % w; let t = 178 + per(px, 2, 1) * 9 + per(px, 5, 3) * 5; for (const [cx, tw, th, roof] of T1) { const d = abs(wr(px, cx)); if (d <= tw) { const q = d / tw; t = min(t, 204 - th - max(0, 1 - q / 0.4) * roof - (q > 0.78 ? 9 - (q - 0.78) * 30 : 0)); } if (d < 0.6) t = min(t, 204 - th - roof - 7); }
    for (const sg of [-1, 1]) { const d = abs(px - (300 + sg * 17)); if (d <= 8) { const q = d / 8; t = min(t, 96 - max(0, 1 - q / 0.5) * 26 - (q > 0.7 ? 6 : 0)); } if (d < 0.6) t = min(t, 62); }
    if (px > 291 && px < 310) t = min(t, 118 - max(0, 8 - abs(px - 300)) * 2.4); if (px > 325 && px < 365) t = min(t, 126 + ((px - 325) % 12 < 3 ? -7 : 0)); if (px < 275 && px > 235) t = min(t, 136 + ((275 - px) % 10 < 3 ? -6 : 0)); return t; };
  const h2 = p => { const px = ((p % w) + w) % w; let t = 190 + per(px, 3, 2) * 7 + per(px, 8, 5) * 3; for (const [cx, tw, th, roof, k] of T2) { const d = abs(wr(px, cx)); if (d <= tw) { const q = d / tw; t = min(t, 208 - th - (1 - q) * roof * (q < 0.25 ? 1.8 : 1) - (q > 0.8 && k % 3 === 0 ? 6 : 0)); } if (k % 4 === 0 && d < 1.2) t = min(t, 208 - th - roof * 1.8 - (d < 0.5 ? 6 : 3)); }
    /* the gallows hill and the low mound east of it */
    { const u = (px - 198) / 48; if (abs(u) < 1) t = min(t, 178 - 26 * (1 - u * u) ** 0.8); const u2 = (px - 394) / 28; if (abs(u2) < 1) t = min(t, 180 - 13 * (1 - u2 * u2) ** 0.8); } return t; };
  const a0 = wMix(K(5), '#2f5c66', 0.4), a1 = wMix(K(7), '#4c8088', 0.3), b0 = wMix(K(3), '#1c3c44', 0.4), b1 = wMix(K(6), '#3a6a6c', 0.3), dk = wMix(K(1), '#0a1c20', 0.5);
  return wHdPlane(w, 50, 224, 0.1, 0, X => { const P1 = wHdSkyline(h1, w, 226), P2 = wHdSkyline(h2, w, 226);
    X.fillStyle = wHdLg(X, 0, 60, 0, 205, [0, a0, 1, a1]); X.fill(P1);
    wHdForm(X, P1, 300, wHdA(wMix(a0, '#0a1c22', 0.7), 0.5), 3.6); X.save(); X.clip(P1); X.fillStyle = wHdLg(X, 0, 150, 0, 205, [0, wHdA(a1, 0), 1, wHdA(wMix(a1, '#9fd0bc', 0.3), 0.6)]); X.fillRect(0, 150, w, 80); X.restore();
    X.fillStyle = 'rgba(240,170,90,0.85)'; X.fillRect(299.4, 84, 2.2, 4); X.fillRect(283, 100, 0.9, 3); X.fillRect(317, 100, 0.9, 3);
    /* the wheel on its pole and the gibbet on the hill, dark against the pale ridge behind */
    X.fillStyle = dk; X.fillRect(196.2, 118, 1.6, 36); X.save(); X.translate(197, 116); X.strokeStyle = dk; X.lineWidth = 1.1; X.beginPath(); X.ellipse(0, 0, 9, 5, 0, 0, TAU); X.stroke(); X.lineWidth = 0.7; X.beginPath(); for (let q = 0; q < 4; q++) { const a = q * 0.785 + 0.3; X.moveTo(cos(a) * 9, sin(a) * 5); X.lineTo(-cos(a) * 9, -sin(a) * 5); } X.stroke(); X.fillRect(5, 1, 1.6, 6); X.fillRect(-8, -3, 1.6, 5); X.restore();
    X.fillRect(171.6, 132, 1.3, 24); X.fillRect(171.6, 132, 12, 1.2); wHdFarHanged(X, 183, 133.2, 5, dk, 0.45);
    X.fillStyle = wHdLg(X, 0, 120, 0, 215, [0, b0, 1, b1]); X.fill(P2);
    wHdForm(X, P2, 300, wHdA(wMix(b0, '#06141a', 0.7), 0.55), 3);
    for (const [cx, tw, th, roof, k] of T2) if (hash(k, 5) < 0.75) { const lx = floor(cx), ly = 208 - th + 8 + floor(hash(k, 6) * 30); if (ly > h2(lx) + 2 && ly < 205) { X.fillStyle = k % 3 === 0 ? 'rgba(255,160,70,0.9)' : 'rgba(150,200,170,0.5)'; X.fillRect(lx, ly, 0.9, 1.8); if (k % 5 === 0) X.fillRect(lx + 2, ly, 0.9, 1.8); } } }); }
function wHdMidBake() { const K = wHdK, w = 720, TAU = 6.2832, gy = x => 207 + sin(x / w * TAU * 3) * 2 + sin(x / w * TAU * 7 + 1) * 1.5;
  const c0 = wMix(K(2), '#102a30', 0.5), c1 = wMix(K(5), '#2c5a5c', 0.45), cl = wHdA(K(8), 0.55), cd = wMix(K(0), '#06141a', 0.5);
  /* a ruined arcade: piers, round arches, a broken end */
  const arcade = (x0, n, top, span, pw, brk) => { const P = new Path2D(), x1 = x0 + n * span + pw, yd = top - 12, r = (span - pw) / 2;
    if (brk) { P.moveTo(x0, 216); P.lineTo(x0, yd); P.lineTo(x0 - 2, yd); P.lineTo(x0 - 2, yd - 3); P.lineTo(x0 + brk - 34, yd - 3); P.lineTo(x0 + brk - 28, yd + 5); P.lineTo(x0 + brk - 20, yd + 7); P.lineTo(x0 + brk - 16, yd + 18); P.lineTo(x0 + brk - 6, yd + 22); P.lineTo(x0 + brk - 2, yd + 38); P.lineTo(x0 + brk + 6, yd + 44); P.lineTo(x0 + brk + 10, yd + 70); P.lineTo(x0 + brk + 18, yd + 78); P.lineTo(x0 + brk + 22, 216); }
    else { P.moveTo(x0, 216); P.lineTo(x0, yd); P.lineTo(x0 - 2, yd); P.lineTo(x0 - 2, yd - 3); P.lineTo(x1 + 2, yd - 3); P.lineTo(x1 + 2, yd); P.lineTo(x1, yd); P.lineTo(x1, 216); } P.closePath();
    const Hh = new Path2D(); for (let k = 0; k < n; k++) { const cx = x0 + pw + k * span + r; Hh.moveTo(cx - r, 218); Hh.lineTo(cx - r, top + r * 0.9); Hh.ellipse(cx, top + r * 0.9, r, r * 0.9 + 4, 0, PI, TAU); Hh.lineTo(cx + r, 218); Hh.closePath(); }
    return { P, Hh, x0, x1, yd }; };
  return wHdPlane(w, 16, 224, 0.36, 0, X => { const body = wHdLg(X, 0, 60, 0, 214, [0, c0, 1, c1]);
    for (const A of [arcade(34, 3, 104, 62, 13, 150), arcade(492, 1, 128, 54, 11, 0)]) { const c = wHdMk(1, 1); X.save(); /* arches cut out of the wall: clip to wall minus openings */ const Q = new Path2D(); Q.rect(A.x0 - 6, 0, A.x1 - A.x0 + 30, 230); Q.addPath(A.Hh); X.clip(Q, 'evenodd'); X.fillStyle = body; X.fill(A.P); X.clip(A.P);
      X.strokeStyle = wHdA(cd, 0.35); X.lineWidth = 0.5; X.beginPath(); for (let y = A.yd + 5; y < 214; y += 8) { X.moveTo(A.x0 - 4, y); X.lineTo(A.x1 + 24, y); } X.stroke();
      X.strokeStyle = cl; X.lineWidth = 1.1; X.translate(0.6, 0.7); X.stroke(A.P); X.stroke(A.Hh); X.restore(); }
    /* gallows with two hanged, a chapel with one lit window, grave crosses */
    X.fillStyle = body; const G = new Path2D(); G.rect(330, 118, 4, 98); G.rect(322, 116, 50, 4); G.moveTo(334, 135); G.lineTo(348, 120); G.lineTo(350, 121.4); G.lineTo(334, 138.5); G.closePath(); G.rect(324, 204, 16, 4); X.fill(G); X.save(); X.clip(G); X.strokeStyle = cl; X.lineWidth = 1; X.translate(0.5, 0.6); X.stroke(G); X.restore();
    wHdFarHanged(X, 352.5, 120, 14, body, 0.95); wHdFarHanged(X, 366.5, 120, 20, body, 0.95);
    const Ch = new Path2D(); Ch.moveTo(628, 216); Ch.lineTo(628, 170); Ch.lineTo(625, 170); Ch.lineTo(639, 156); Ch.lineTo(653, 170); Ch.lineTo(650, 170); Ch.lineTo(650, 216); Ch.closePath(); Ch.rect(637.4, 144, 3.2, 14); Ch.rect(634, 148, 10, 2.6); X.fill(Ch); X.save(); X.clip(Ch); X.strokeStyle = cl; X.lineWidth = 1; X.translate(0.5, 0.6); X.stroke(Ch); X.restore();
    { const Wd = new Path2D(); Wd.moveTo(636, 193); Wd.lineTo(636, 186); Wd.quadraticCurveTo(638.5, 181, 641, 186); Wd.lineTo(641, 193); Wd.closePath(); X.fillStyle = wHdRg(X, 638.5, 187, 0, 6, [0, '#ffe6a0', 0.5, '#ff9a3a', 1, '#b8480e']); X.fill(Wd); X.fillStyle = c0; X.fillRect(638.2, 183.5, 0.6, 9.5); X.fillRect(636, 188, 5, 0.6); X.fillStyle = wHdRg(X, 638.5, 188, 2, 22, [0, 'rgba(255,154,58,0.28)', 1, 'rgba(255,154,58,0)']); X.fillRect(616, 166, 45, 44); }
    X.fillStyle = body; for (let k = 0; k < 9; k++) { const cx = 24 + floor(hash(k, 44) * 670), hh = 9 + floor(hash(k, 45) * 13), ln = (hash(k, 46) - 0.5) * 4; X.save(); X.translate(cx, gy(cx) + 3); X.rotate(ln * 0.05); X.fillRect(-1, -hh - 3, 2, hh + 3); X.fillRect(-4, -hh + 1, 8, 2); X.restore(); }
    /* the dead trees of the middle distance */
    for (let k = 0; k < 5; k++) { const tx = [270, 430, 590, 16, 700][k], Tr = wHdTree(tx, gy(tx) + 2, 132 + hash(k, 33) * 50, k * 7, 8 + (k % 3) * 1.5, (hash(k, 32) - 0.5) * 0.3, 6), tb = wHdLg(X, 0, 40, 0, 214, [0, wMix(cd, c0, 0.35), 1, wMix(c0, c1, 0.35)]); X.fillStyle = tb; X.fill(Tr.P); X.save(); X.clip(Tr.P); const Q = new Path2D(); Q.rect(tx - 200, -20, 400, 260); Q.addPath(Tr.P, new DOMMatrix().translate(1.3, 1.1)); X.fillStyle = cl; X.fill(Q, 'evenodd'); const Q2 = new Path2D(); Q2.rect(tx - 200, -20, 400, 260); Q2.addPath(Tr.P, new DOMMatrix().translate(-2.2, -0.6)); X.fillStyle = wHdA(cd, 0.5); X.fill(Q2, 'evenodd'); X.restore(); }
    /* the ground they stand on */
    const Gd = wHdSkyline(gy, w, 232); X.fillStyle = wHdLg(X, 0, 203, 0, 226, [0, wMix(c1, c0, 0.4), 1, c1]); X.fill(Gd); X.save(); X.clip(Gd); X.strokeStyle = wHdA(K(8), 0.4); X.lineWidth = 0.9; X.translate(0, 0.5); X.stroke(Gd); X.restore(); }); }
function wHdNearBake() { const K = wHdK, w2 = 760, TAU = 6.2832, ST = []; for (let k = 0; k < 6; k++) ST.push([60 + k * 124 + (hash(k, 1121) * 30 | 0), 7 + (hash(k, 1122) * 6 | 0), 40 + (hash(k, 1123) * 44 | 0), k]);
  const gy = px => 200 + 4 * sin(px / w2 * TAU * 2) + 2 * sin(px / w2 * TAU * 5 + 2), c0 = wMix(K(0), '#06161a', 0.5), c1 = wMix(K(3), '#17393c', 0.5), cl = wHdA(K(8), 0.6), cm = wMix(K(2), '#0e2a2e', 0.5);
  return wHdPlane(w2, 104, 226, 0.66, 0, X => { const body = wHdLg(X, 0, 110, 0, 216, [0, c0, 0.7, cm, 1, c1]);
    /* standing stones: leaning slabs with a struck-off top, lit on the upper left */
    for (const [sx, sw, sh, k] of ST) { const P = new Path2D(), yb = gy(sx) + 4, ln = (hash(k, 1124) - 0.5) * 5, t = yb - sh; wHdBlob(P, [[sx - sw, yb], [sx - sw + 1 + ln * 0.3, yb - sh * 0.5], [sx - sw + 3 + ln, t + 4], [sx - 1 + ln, t], [sx + sw - 3 + ln, t + 5], [sx + sw - 1 + ln * 0.4, yb - sh * 0.45], [sx + sw, yb]], 0.35);
      X.fillStyle = body; X.fill(P); X.save(); X.clip(P); X.fillStyle = wHdA(c0, 0.5); X.beginPath(); X.moveTo(sx + ln + 1, t - 2); X.lineTo(sx + sw + 4, t - 2); X.lineTo(sx + sw + 4, yb); X.lineTo(sx + 2, yb); X.closePath(); X.fill(); X.strokeStyle = cl; X.lineWidth = 1.4; X.translate(0.7, 0.8); X.stroke(P); X.restore(); }
    /* far gallows with their dead */
    for (const gx of [236, 440, 610, 700]) { const G = new Path2D(); G.rect(gx, 128, 2.2, 78); G.rect(gx, 128, 22, 2.2); G.moveTo(gx + 2, 136); G.lineTo(gx + 8, 130); G.lineTo(gx + 9.4, 130); G.lineTo(gx + 2, 138.4); G.closePath(); X.fillStyle = body; X.fill(G); X.save(); X.clip(G); X.strokeStyle = cl; X.lineWidth = 0.9; X.translate(0.5, 0.5); X.stroke(G); X.restore(); wHdFarHanged(X, gx + 17.5, 130, 8, c0, 0.8); }
    const Gd = wHdSkyline(gy, w2, 232); X.fillStyle = wHdLg(X, 0, 196, 0, 226, [0, cm, 1, c1]); X.fill(Gd);
    /* heather along the rise */
    X.strokeStyle = cm; X.lineWidth = 0.7; X.beginPath(); for (let px = 0; px < w2; px += 2.4) if (hash(floor(px), 1131) < 0.6) { const hh = 2 + hash(floor(px), 1132) * 4.5, ln = (hash(floor(px), 1133) - 0.5) * 3; X.moveTo(px, gy(px) + 0.5); X.quadraticCurveTo(px + ln * 0.3, gy(px) - hh * 0.6, px + ln, gy(px) - hh); } X.stroke();
    X.save(); X.clip(Gd); X.strokeStyle = cl; X.lineWidth = 0.9; X.translate(0, 0.5); X.stroke(Gd); X.restore(); }); }
/* fog: a long soft bank with a lit top, tiling sideways */
function wHdFogBake(col, top, sd, hh, w = 448) { const s = WHDS.s, c = wHdMk(w * s, hh * s), X = c.getContext('2d'), TAU = 6.2832; X.setTransform(s, 0, 0, s, 0, 0);
  const tp = px => 12 + 5 * sin(px / w * TAU * 2 + sd) + 3 * sin(px / w * TAU * 5 + sd * 2) - 4 * max(0, sin(px / w * TAU * 9 + sd * 3)) ** 2;
  const P = wHdSkyline(tp, w, hh + 2, 0, 1); X.fillStyle = wHdLg(X, 0, 2, 0, hh, [0, wHdA(top, 0.0), 0.22, wHdA(top, 0.5), 0.5, wHdA(col, 0.82), 1, wHdA(col, 0.96)]); X.fill(P);
  /* loose banks riding above */
  for (const o of [-w, 0, w]) for (let k = 0; k < 5; k++) { const cx = floor(hash(k, sd * 7 + 1) * w) + o, hw = 16 + floor(hash(k, sd * 7 + 2) * 22), cy = 5 + floor(hash(k, sd * 7 + 3) * 5); X.fillStyle = wHdRg(X, cx, cy, 0, hw, [0, wHdA(top, 0.34), 1, wHdA(top, 0)]); X.save(); X.translate(cx, cy); X.scale(1, 0.2); X.translate(-cx, -cy); X.fillRect(cx - hw, cy - hw, hw * 2, hw * 2); X.restore(); }
  return { c, w, h: hh }; }
/* the dead sun, drawn live: a black disc, a corona that breathes, eight broken rays */
function wHdSun(east, lt) { const RX = 250, RY = 60, t = time, TAU = 6.2832, k = east ? 1 : 0.72;
  g.save(); g.globalCompositeOperation = 'lighter'; { const sp = wHdSpr('sunglow', 240, 240, X => { X.fillStyle = wHdRg(X, 120, 120, 20, 119, [0, 'rgba(255,70,34,0.42)', 0.25, 'rgba(210,44,26,0.2)', 0.6, 'rgba(150,26,22,0.06)', 1, 'rgba(120,20,20,0)']); X.fillRect(0, 0, 240, 240); }); g.globalAlpha = clamp(k * (0.92 + 0.08 * sin(t * 0.8)), 0, 1); g.drawImage(sp.c, RX - 120, RY - 120, 240, 240); g.globalAlpha = 1; }
  for (let q = 0; q < 8; q++) { const a = q * 0.7854 + 0.26 + 0.02 * sin(t * 0.3 + q), len = (east ? 34 : 20) + ((q * 5) % 4) * (east ? 8 : 5) + 4 * sin(t * 1.1 + q * 2.4), r0 = 30, ca = cos(a), sa = sin(a), nx = -sa, ny = ca;
    for (const [u0, u1, w0] of [[0, 0.42, 1.5], [0.5, 0.72, 0.9], [0.8, 1, 0.5]]) { const a0 = r0 + len * u0, a1 = r0 + len * u1; g.fillStyle = u0 < 0.3 ? 'rgba(230,64,34,0.5)' : u0 < 0.6 ? 'rgba(176,36,26,0.38)' : 'rgba(120,20,22,0.28)'; g.beginPath(); g.moveTo(RX + ca * a0 + nx * w0, RY + sa * a0 + ny * w0); g.lineTo(RX + ca * a1 + nx * w0 * 0.35, RY + sa * a1 + ny * w0 * 0.35); g.lineTo(RX + ca * a1 - nx * w0 * 0.35, RY + sa * a1 - ny * w0 * 0.35); g.lineTo(RX + ca * a0 - nx * w0, RY + sa * a0 - ny * w0); g.closePath(); g.fill(); } }
  g.globalCompositeOperation = 'source-over';
  const ring = (rb, amp, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, fl = max(0, sin(a * 7 + t * 1.3) * 0.9 + sin(a * 3 - t * 0.7) * 0.6 + sin(a * 13 + t * 2.1) * 0.3), r = rb + fl * amp; if (i) g.lineTo(RX + cos(a) * r, RY + sin(a) * r); else g.moveTo(RX + cos(a) * r, RY + sin(a) * r); } g.closePath(); g.fill(); };
  ring(28.6, 2.6 * k + 0.6, '#6a0e14'); ring(27.8, 1.9 * k + 0.4, '#b01f1a'); ring(27.1, 1.1 * k + 0.3, '#e8482a'); ring(26.5, 0.5, '#ff9a4a');
  g.fillStyle = '#03070a'; g.beginPath(); g.arc(RX, RY, 26, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,200,140,0.55)'; g.lineWidth = 0.5; g.beginPath(); g.arc(RX, RY, 26.2, PI * 0.55, PI * 1.25); g.stroke(); g.restore(); }
function wHdTile(p, off, y) { const s = WHDS.s, w = p.w; let X = -(((off % w) + w) % w); X = round(X * s) / s; for (; X < W; X += w) g.drawImage(p.c, X, y, w, p.h); }
/* everything behind the playfield, then the playfield itself; called in place of fx.js's fxBetween */
function wHdBetween(cx) { if (WHDA[T.key]) return WHDA[T.key].between(cx); const S = WHDS, s = S.s, east = camX / max(1, L - W) > 0.5, lt = S.lt || 0;
  if (S.sky) g.drawImage(S.sky.c, 0, -VY, W, H); else { g.fillStyle = wHdK(2); g.fillRect(0, -VY, W, H); }
  wHdSun(east, lt);
  if (S.cl && S.cl[0]) { const c = S.cl[0]; wHdTile(c, time * c.v + camX * c.r, c.y - VY); }
  if (lt > 0.02) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(150,215,195,' + min(0.5, lt * 0.42) + ')'; g.fillRect(0, -VY, W, H); g.globalCompositeOperation = 'source-over'; }
  const P = S.pl; if (P) { if (P.city) wHdTile(P.city, camX * 0.05 - 8, P.city.y); if (P.far) { wHdTile(P.far, camX * 0.1, P.far.y); wHdFarFires(camX * 0.1); }
    if (P.mid) wHdTile(P.mid, camX * 0.36, P.mid.y); if (S.fg) wHdTile(S.fg[1], camX * 0.5 - time * 5, 168); if (P.near) wHdTile(P.near, camX * 0.66, P.near.y); }
  /* air between the backdrop and the playfield */
  g.fillStyle = S.hz || (S.hz = wHdLg(g, 0, GY - 96, 0, GY + 2, [0, 'rgba(94,154,144,0)', 0.6, 'rgba(94,154,144,0.16)', 1, 'rgba(110,170,156,0.34)'])); g.fillRect(0, GY - 96, W, 98);
  wHdHall(cx); }
/* the two watch fires on the far ridge */
function wHdFarFires(off) { const w = 560; for (const [fx, fy, sd] of [[226, 160, 0], [394, 165, 2]]) { let X = fx - (((off % w) + w) % w); for (; X < W + 20; X += w) { if (X < -20) continue; const f = 0.75 + 0.25 * sin(time * 9 + sd) * sin(time * 5.3 + sd * 2); g.globalCompositeOperation = 'lighter'; g.fillStyle = wHdRg(g, X, fy - 2, 0, 11, [0, 'rgba(255,140,50,' + 0.5 * f + ')', 1, 'rgba(255,90,40,0)']); g.fillRect(X - 11, fy - 13, 22, 22); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ff7a3a'; g.beginPath(); g.moveTo(X - 1.6, fy); g.quadraticCurveTo(X - 1.8, fy - 2.5, X + 0.4 * sin(time * 7 + sd), fy - 4.2 - 1.2 * f); g.quadraticCurveTo(X + 1.8, fy - 2.5, X + 1.6, fy); g.closePath(); g.fill(); g.fillStyle = '#ffe6a0'; g.fillRect(X - 0.5, fy - 1.6, 1, 1.4); } } }
function wHdJobs() { if (WHDA[T.key]) return WHDA[T.key].jobs(); const S = WHDS, K = wHdK, Hz = K(5); return [
  () => { S.sky = wHdSkyBake(); return true; }, () => { S.cl = [wHdCloudBake(0)]; return true; },
  () => { S.pl = { city: wHdCityBake() }; return true; }, () => { S.pl.far = wHdFarBake(); return true; }, () => { S.pl.mid = wHdMidBake(); return true; }, () => { S.pl.near = wHdNearBake(); return true; },
  () => { /* the far fog lies at the foot of the far ridge and is baked into it; the nearer bank drifts */ const f0 = wHdFogBake(wMix(Hz, '#3f7a70', 0.5), '#8fc4a8', 1, 46, S.pl.far.w), fp = S.pl.far, X = fp.c.getContext('2d'); X.setTransform(S.s, 0, 0, S.s, 0, -fp.y * S.s); X.drawImage(f0.c, 0, 150, f0.w, f0.h); f0.c.width = f0.c.height = 1; S.fg = [null, wHdFogBake(wMix(Hz, '#2c5a56', 0.4), '#74b09a', 4, 46)]; return true; },
  () => { S.items = wHdItems(); return true; }, ...[() => wHdGrassSpr(0), () => wHdGrassSpr(1), wHdLantern, wHdFence, ...[0, 1, 2].flatMap(v => [() => wHdSwayTree(v), () => wHdFogSpr(v), () => wHdBough(v)]), ...WF.cages.map(c => () => wHdHang(c))].map(f => () => { f(); return true; })]; }

/* ---------- the playfield: ruin walls, the set pieces, what stands on the heath, the ground in section ---------- */
const wHdM = m => t => WCT[m + t];
/* bone things */
function wHdSkull(X, x, y, r, fl = 1, dim = 0) { const bn = wHdM(MBONE), P = new Path2D(); P.ellipse(x, y, r, r * 0.92, 0, 0, 6.2832); wHdRR(P, x - r * 0.62, y + r * 0.3, r * 1.24, r * 0.95, r * 0.3);
  wHdToon(X, P, bn(dim ? 2 : 3), bn(dim ? 4 : 5), bn(1), r * 0.22, r * 0.3, 1);
  X.fillStyle = '#080a0a'; X.beginPath(); X.ellipse(x - r * 0.38 * fl, y + r * 0.12, r * 0.27, r * 0.33, 0, 0, 6.2832); X.ellipse(x + r * 0.36 * fl, y + r * 0.12, r * 0.24, r * 0.3, 0, 0, 6.2832); X.fill(); X.beginPath(); X.moveTo(x, y + r * 0.45); X.lineTo(x - r * 0.14, y + r * 0.78); X.lineTo(x + r * 0.14, y + r * 0.78); X.closePath(); X.fill();
  X.strokeStyle = '#080a0a'; X.lineWidth = r * 0.09; X.beginPath(); for (const d of [-0.3, 0, 0.3]) { X.moveTo(x + d * r, y + r * 0.95); X.lineTo(x + d * r, y + r * 1.22); } X.stroke(); }
function wHdBone(X, x0, y0, x1, y1, w = 1.3, t = 3) { const bn = wHdM(MBONE), a = Math.atan2(y1 - y0, x1 - x0); X.save(); X.lineCap = 'round'; X.strokeStyle = '#060909'; X.lineWidth = w + 1; X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke(); X.strokeStyle = bn(t); X.lineWidth = w; X.stroke(); X.strokeStyle = bn(min(5, t + 1)); X.lineWidth = w * 0.4; X.beginPath(); X.moveTo(x0 + sin(a) * w * 0.25, y0 - cos(a) * w * 0.25); X.lineTo(x1 + sin(a) * w * 0.25, y1 - cos(a) * w * 0.25); X.stroke();
  X.fillStyle = bn(t); for (const [px, py] of [[x0, y0], [x1, y1]]) { X.beginPath(); X.arc(px + sin(a) * w * 0.5, py - cos(a) * w * 0.5, w * 0.62, 0, 6.2832); X.arc(px - sin(a) * w * 0.5, py + cos(a) * w * 0.5, w * 0.62, 0, 6.2832); X.fill(); } X.restore(); }
/* a hanging or impaled skeleton, 42 units from crown to toe; o: { tilt, noL, noR, legs: 0 none } */
function wHdSkel(X, cx, top, o = {}) { const bn = wHdM(MBONE), tl = o.tilt || 0, sx = cx + tl * 1.2;
  /* legs and arms behind the ribs */
  if (o.legs !== 0) { wHdBone(X, cx - 2, top + 25, cx - 3, top + 33, 1.2, 2); wHdBone(X, cx - 3, top + 33, cx - 2.4, top + 41, 1.1, 2); wHdBone(X, cx + 2, top + 25, cx + 3.4, top + 33, 1.2, 3); wHdBone(X, cx + 3.4, top + 33, cx + 2.6, top + 41.5, 1.1, 3); }
  if (!o.noL) { wHdBone(X, cx - 4.6, top + 10.5, cx - 6.4, top + 18, 1.1, 2); wHdBone(X, cx - 6.4, top + 18, cx - 5.6, top + 25, 1, 2); }
  if (!o.noR) { wHdBone(X, cx + 4.6, top + 10.5, cx + 6.6, top + 18, 1.1, 3); wHdBone(X, cx + 6.6, top + 18, cx + 6, top + 25.5, 1, 3); }
  /* spine, ribs, pelvis */
  X.save(); X.lineCap = 'round'; X.strokeStyle = '#060909'; X.lineWidth = 2.6; X.beginPath(); X.moveTo(sx, top + 7); X.lineTo(cx, top + 24); X.stroke(); X.strokeStyle = bn(2); X.lineWidth = 1.5; X.stroke(); X.setLineDash([1.1, 0.7]); X.strokeStyle = bn(4); X.lineWidth = 1; X.stroke(); X.setLineDash([]);
  const Rb = new Path2D(); wHdBlob(Rb, [[cx - 4.8, top + 10], [cx, top + 8.6], [cx + 4.8, top + 10], [cx + 4.4, top + 17], [cx + 2, top + 20], [cx - 2, top + 20], [cx - 4.4, top + 17]], 0.7); X.fillStyle = '#060909'; X.strokeStyle = '#060909'; X.lineWidth = 1; X.fill(Rb); X.stroke(Rb); X.clip(Rb); X.strokeStyle = bn(4); X.lineWidth = 1.05; for (let k = 0; k < 5; k++) { const y = top + 10.6 + k * 2.1; X.beginPath(); X.moveTo(cx - 5, y + 0.8); X.quadraticCurveTo(cx, y - 0.9, cx + 5, y + 0.8); X.stroke(); } X.strokeStyle = bn(2); X.lineWidth = 1.1; X.beginPath(); X.moveTo(cx, top + 9); X.lineTo(cx, top + 20); X.stroke(); X.restore();
  const Pv = new Path2D(); wHdBlob(Pv, [[cx - 4.4, top + 23], [cx, top + 22], [cx + 4.4, top + 23], [cx + 3, top + 26.6], [cx, top + 25.4], [cx - 3, top + 26.6]], 0.6); wHdToon(X, Pv, bn(3), bn(5), bn(1), 0.5, 0.6, 1);
  wHdSkull(X, sx + tl * 0.6, top + 3.4, 3.5, tl < 0 ? -1 : 1); }
/* a hanged one in a shroud bound with cord, bare feet; 36 units from the noose down */
function wHdShroud(X, cx, top, sd) { const rg = wHdM(MRAG), tl = hash(sd, 1) < 0.5 ? 1 : -1, len = 22 + hash(sd, 2) * 5, P = new Path2D();
  wHdBlob(P, [[cx + tl, top + 0.2], [cx + tl + 3.3, top + 2.6], [cx + 4.6, top + 9], [cx + 5, top + 7 + len * 0.6], [cx + 3.4, top + 7 + len], [cx + 1.5, top + 9.5 + len], [cx - 1.5, top + 8.4 + len], [cx - 3.6, top + 7 + len], [cx - 5, top + 7 + len * 0.6], [cx - 4.6, top + 9], [cx + tl - 3.3, top + 2.6]], 0.55);
  /* feet */
  const fl = wHdM(MFLESH); for (const s of [-1, 1]) { const F = new Path2D(); wHdBlob(F, [[cx + s * 1.6 - 1, top + 6.5 + len], [cx + s * 1.6 + 1, top + 6.5 + len], [cx + s * 1.8 + 1.1, top + 12 + len], [cx + s * 2.2 + (s > 0 ? 2 : 0.8), top + 14 + len], [cx + s * 1.6 - 1, top + 13.6 + len]], 0.5); wHdToon(X, F, fl(s > 0 ? 3 : 2), fl(4), fl(1), 0.4, 0.5, 1); }
  wHdToon(X, P, rg(2), rg(4), rg(1), 0.8, 1.5, 1);
  X.save(); X.clip(P); X.strokeStyle = wHdA(rg(0), 0.7); X.lineWidth = 0.6; X.beginPath(); for (let k = 0; k < 3; k++) { const fx = cx - 2.6 + k * 2.6; X.moveTo(fx, top + 10 + k); X.quadraticCurveTo(fx + (hash(sd, k + 9) - 0.5) * 2, top + 16 + len * 0.4, fx + (k - 1) * 0.7, top + 5 + len); } X.stroke();
  const wdc = wHdM(MWOOD); for (const yy of [top + 13.5, top + 20.5]) { X.strokeStyle = wdc(1); X.lineWidth = 1.6; X.beginPath(); X.moveTo(cx - 6, yy); X.quadraticCurveTo(cx, yy + 1.4, cx + 6, yy); X.stroke(); X.strokeStyle = wdc(4); X.lineWidth = 0.7; X.beginPath(); X.moveTo(cx - 6, yy - 0.3); X.quadraticCurveTo(cx, yy + 1.1, cx + 6, yy - 0.3); X.stroke(); }
  const bl = wHdM(MBLO); X.fillStyle = wHdA(bl(2), 0.85); X.beginPath(); X.moveTo(cx - 1.2, top + 15.6); X.quadraticCurveTo(cx + 1.8, top + 16, cx + 1, top + 19); X.quadraticCurveTo(cx + 0.6, top + 24, cx, top + 26); X.quadraticCurveTo(cx - 1.4, top + 21, cx - 1.2, top + 15.6); X.fill(); X.restore(); }
function wHdRope(X, x, y0, y1, w = 0.9) { const wdc = wHdM(MWOOD); X.save(); X.strokeStyle = '#080807'; X.lineWidth = w + 0.7; X.beginPath(); X.moveTo(x, y0); X.lineTo(x, y1); X.stroke(); X.strokeStyle = wdc(3); X.lineWidth = w; X.stroke(); X.strokeStyle = wdc(5); X.lineWidth = w * 0.5; X.setLineDash([1.2, 1.2]); X.stroke(); X.restore(); }
function wHdChain(X, x, y0, y1) { const ir = wHdM(MIRON); X.save(); X.lineWidth = 0.7; for (let y = y0, k = 0; y < y1 - 0.5; y += 2.6, k++) { X.strokeStyle = '#05090b'; X.lineWidth = 1.5; X.beginPath(); if (k & 1) { X.moveTo(x, y - 0.4); X.lineTo(x, min(y1, y + 3)); } else X.ellipse(x, y + 1.3, 1.15, 1.75, 0, 0, 6.2832); X.stroke(); X.strokeStyle = ir(k & 1 ? 3 : 4); X.lineWidth = 0.7; X.stroke(); } X.restore(); }
function wHdNoose(X, x, y) { const wdc = wHdM(MWOOD); X.save(); X.strokeStyle = '#080807'; X.lineWidth = 1.7; X.beginPath(); X.ellipse(x, y + 2.6, 2.3, 3, 0, 0, 6.2832); X.stroke(); X.strokeStyle = wdc(4); X.lineWidth = 0.9; X.stroke(); X.fillStyle = wdc(3); X.fillRect(x - 0.9, y - 1.6, 1.8, 2.4); X.restore(); }

/* ---------- ruin walls ---------- */
function wHdWallPath(xa, xb) { /* the silhouette of the wall between xa and xb as one path (several closed pieces), with chipped corners; null if there is none */
  const P = new Path2D(); let any = false, open = false, lastT = GY, x0 = 0; const a = max(0, floor(xa)), b = min(L - 1, Math.ceil(xb)), te = x => { const v = topEdge[x]; return v >= GY - 1 ? GY + 2 : v < -VY ? -VY - 6 : v; };
  for (let x = a; x <= b + 1; x++) { const t = x <= b ? te(x) : GY + 2;
    if (!open) { if (t < GY) { open = true; any = true; x0 = x; P.moveTo(x, GY + 2); lastT = GY + 2; } else continue; }
    if (t !== lastT) { const up = t < lastT, ch = min(2.2, abs(t - lastT) * 0.3) * (hash(x, 1601) < 0.6 ? 1 : 0.3);
      if (lastT > GY) { P.lineTo(x, t + ch); P.lineTo(x + ch * 0.8, t); }
      else if (t > GY) { P.lineTo(x - ch * 0.8, lastT); P.lineTo(x, lastT + ch); P.lineTo(x, GY + 2); P.closePath(); open = false; lastT = GY + 2; continue; }
      else if (up) { P.lineTo(x, lastT); P.lineTo(x, t + ch); P.lineTo(x + ch * 0.8, t); } else { P.lineTo(x - ch * 0.8, lastT); P.lineTo(x, lastT + ch); P.lineTo(x, t); }
      lastT = t; } }
  if (open) { P.lineTo(b + 1, lastT); P.lineTo(b + 1, GY + 2); P.closePath(); }
  return any ? P : null; }
function wHdWall(X, xa, xb) { const P = wHdWallPath(xa - 30, xb + 30); if (!P) return; const wl = wHdM(MWALL), BW = 28, BH = 12, RIM = T.rim;
  X.save(); X.fillStyle = wHdLg(X, 0, -VY, 0, GY, [0, wMix(wl(1), wl(2), 0.5), 0.35, wMix(wl(2), wl(3), 0.55), 0.8, wMix(wl(2), wl(3), 0.2), 1, wl(2)]); X.fill(P); X.clip(P);
  /* courses of ashlar: single stones a shade off, joints as a dark line with a lit lip under it, a few stones fallen out, a few cracks */
  const r0 = floor(-VY / BH), r1 = floor(GY / BH);
  for (let row = r0; row <= r1; row++) { const ox = (row % 2 ? BW >> 1 : 0) + floor(hash(row, 1) * 8), y = row * BH, c0 = floor((xa - 30 + ox) / BW), c1 = floor((xb + 30 + ox) / BW);
    for (let col = c0; col <= c1; col++) { const bx = col * BW - ox, h = hash(row * 7 + 1, col);
      if (h < 0.035) { const Q = new Path2D(); wHdRR(Q, bx + 1, y + 1, BW - 2, BH - 2, 1.5); X.fillStyle = wl(0); X.fill(Q); X.fillStyle = wHdA(wl(4), 0.8); X.fillRect(bx + 2, y + BH - 2.2, BW - 4, 1); }
      else if (h < 0.2) { X.fillStyle = wHdA(wl(0), 0.22); X.fillRect(bx, y, BW, BH); } else if (h > 0.86) { X.fillStyle = wHdA(wl(5), 0.16); X.fillRect(bx, y, BW, BH); }
      if (h > 0.5 && h < 0.56) { X.strokeStyle = wHdA(wl(0), 0.8); X.lineWidth = 0.6; X.beginPath(); X.moveTo(bx + BW * 0.4, y + 0.5); X.lineTo(bx + BW * 0.5, y + BH * 0.4); X.lineTo(bx + BW * 0.46, y + BH * 0.62); X.lineTo(bx + BW * 0.58, y + BH); X.stroke(); } } }
  X.lineWidth = 0.7; for (const [dy, col] of [[0, wHdA(wl(0), 0.75)], [0.75, wHdA(wl(5), 0.2)]]) { X.strokeStyle = col; X.beginPath(); for (let row = r0; row <= r1; row++) { const ox = (row % 2 ? BW >> 1 : 0) + floor(hash(row, 1) * 8), y = row * BH + dy; X.moveTo(xa - 30, y); X.lineTo(xb + 30, y); for (let col2 = floor((xa - 30 + ox) / BW); col2 <= floor((xb + 30 + ox) / BW); col2++) { const bx = col2 * BW - ox + dy; X.moveTo(bx, y); X.lineTo(bx, y + BH - dy); } } X.stroke(); }
  /* damp at the foot, and the air of the heath lying against the lower courses */
  X.fillStyle = wHdLg(X, 0, GY - 60, 0, GY, [0, 'rgba(4,10,10,0)', 1, 'rgba(4,10,10,0.42)']); X.fillRect(xa - 30, GY - 60, xb - xa + 60, 62);
  /* broken edge: a pale lip on top and on the side that faces the light, shade on the other */
  X.save(); X.translate(-1.6, -1.2); const Q2 = new Path2D(); Q2.rect(-4000, -4000, 9000, 9000); Q2.addPath(P); X.fillStyle = wHdA(wl(0), 0.55); X.fill(Q2, 'evenodd'); X.restore();
  X.save(); X.translate(1.1, 1.5); const Q3 = new Path2D(); Q3.rect(-4000, -4000, 9000, 9000); Q3.addPath(P); X.fillStyle = wMix(wl(5), RIM, 0.35); X.fill(Q3, 'evenodd'); X.restore();
  X.restore(); }
function wHdWallTop(X, xa, xb) { /* moss on the broken tops, ivy let down over the face */ const ms = wHdM(MMOSS);
  for (let x = max(2, floor(xa) - 8); x < min(L - 2, xb + 8); x += 3) { const te = topEdge[x]; if (!(te > -VY && te < GY - 2) || hash(x, 99) > 0.55) continue; const w = 3 + hash(x, 98) * 5, P = new Path2D(); wHdBlob(P, [[x - w, te + 0.6], [x - w * 0.5, te - 1.6 - hash(x, 97)], [x + w * 0.4, te - 1.9], [x + w, te + 0.6], [x + w * 0.3, te + 1.6 + hash(x, 96) * 2], [x - w * 0.4, te + 1.3]], 0.6); if (topEdge[min(L - 1, floor(x + w))] > te + 1 || topEdge[max(0, floor(x - w))] > te + 1) continue; wHdToon(X, P, ms(2), ms(4), ms(1), 0.5, 0.6); }
  for (let k = 0; k < L / 30; k++) { const x = 4 + floor(hash(k, 100) * (L - 8)), te = topEdge[x]; if (x < xa - 12 || x > xb + 12 || te < 12 || te > 180) continue; const len = 8 + floor(hash(k, 101) * 34), pts = []; for (let t = 0; t <= len && te + t < GY - 2; t += 3) pts.push([x + sin(t * 0.45 + k) * 1.8, te + t]); if (pts.length < 2) continue;
    X.save(); X.lineCap = 'round'; const P = wHdCurve(new Path2D(), pts); X.strokeStyle = ms(1); X.lineWidth = 1.3; X.stroke(P); X.strokeStyle = ms(2); X.lineWidth = 0.7; X.stroke(P);
    for (let q = 1; q < pts.length; q++) { const [px, py] = pts[q], sd = q & 1 ? 1 : -1; const Lf = new Path2D(); Lf.moveTo(px, py); Lf.quadraticCurveTo(px + sd * 2.4, py - 1.6, px + sd * 3, py + 0.8); Lf.quadraticCurveTo(px + sd * 1.2, py + 1.4, px, py); X.fillStyle = ms(q % 3 ? 3 : 4); X.fill(Lf); } X.restore(); } }
function wHdStreaks(X, xa, xb) { const bl = wHdM(MBLO); for (let k = 0; k < L / 34; k++) { const x = 20 + floor(hash(k, 140) * (L - 40)); if (x < xa - 4 || x > xb + 4) continue; const te = max(0, topEdge[x]), y = te + 2; if (!(te < 170 && hash(k, 142) < 0.55)) continue; const len = 6 + floor(hash(k, 143) * 30); if (topEdge[x] > y || topEdge[min(L - 1, x + 2)] > y) continue;
    const gr = wHdLg(X, 0, y, 0, y + len, [0, wHdA(bl(3), 0.9), 0.3, wHdA(bl(2), 0.85), 1, wHdA(bl(1), 0.5)]); X.fillStyle = gr; X.beginPath(); X.moveTo(x - 1.2, y); X.lineTo(x + 1.4, y); X.quadraticCurveTo(x + 0.8, y + len * 0.5, x + 0.5, y + len); X.arc(x, y + len, 0.6, 0, PI); X.quadraticCurveTo(x - 0.6, y + len * 0.5, x - 1.2, y); X.fill(); } }
function wHdPillar(X, px) { const st = wHdM(MSTONE), P = new Path2D(), y0 = 44; P.moveTo(px - 15, y0); P.lineTo(px + 15, y0); P.lineTo(px + 15, y0 + 4); P.quadraticCurveTo(px + 13, y0 + 12, px + 10, y0 + 14); P.lineTo(px + 10, 196); P.quadraticCurveTo(px + 12, 198, px + 13, 204); P.lineTo(px + 14.5, GY + 1); P.lineTo(px - 14.5, GY + 1); P.lineTo(px - 13, 204); P.quadraticCurveTo(px - 12, 198, px - 10, 196); P.lineTo(px - 10, y0 + 14); P.quadraticCurveTo(px - 13, y0 + 12, px - 15, y0 + 4); P.closePath();
  X.save(); X.strokeStyle = '#04080a'; X.lineWidth = 1.2; X.stroke(P); X.fillStyle = wHdLg(X, px - 15, 0, px + 15, 0, [0, st(4), 0.16, st(5), 0.3, st(4), 0.62, st(3), 0.86, st(2), 1, st(1)]); X.fill(P); X.clip(P);
  X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.7; X.beginPath(); for (let y = y0 + 14 + 24; y < 196; y += 38) { X.moveTo(px - 12, y); X.lineTo(px + 12, y); } X.moveTo(px - 16, y0 + 4.4); X.lineTo(px + 16, y0 + 4.4); X.moveTo(px - 12, y0 + 14.4); X.lineTo(px + 12, y0 + 14.4); X.moveTo(px - 13, 196.4); X.lineTo(px + 13, 196.4); X.moveTo(px - 15, 204.4); X.lineTo(px + 15, 204.4); X.stroke();
  X.strokeStyle = wHdA(st(5), 0.35); X.beginPath(); for (let y = y0 + 14 + 24.8; y < 196; y += 38) { X.moveTo(px - 12, y); X.lineTo(px + 6, y); } X.moveTo(px - 16, y0 + 0.5); X.lineTo(px + 16, y0 + 0.5); X.stroke();
  X.fillStyle = wHdLg(X, 0, 150, 0, GY, [0, 'rgba(4,10,10,0)', 1, 'rgba(4,10,10,0.35)']); X.fillRect(px - 16, 150, 32, 66); X.restore(); }
function wHdHole(X, hx) { /* an arched opening through the wall: the backdrop shows through, a mullion stands in it */ const st = wHdM(MSTONE), arch = (hw, spr, base) => { const P = new Path2D(); P.moveTo(hx - hw, base); P.lineTo(hx - hw, spr); P.quadraticCurveTo(hx - hw, spr - hw * 1.3, hx, spr - hw * 1.75); P.quadraticCurveTo(hx + hw, spr - hw * 1.3, hx + hw, spr); P.lineTo(hx + hw, base); P.closePath(); return P; };
  const O = arch(11.5, 86, 131), I = arch(8, 86, 128); wHdToon(X, O, st(3), st(5), st(1), 0.8, 1.2); X.save(); X.globalCompositeOperation = 'destination-out'; X.fill(I); X.restore();
  X.save(); X.clip(I); X.fillStyle = 'rgba(4,9,10,0.5)'; X.fillRect(hx - 9, 60, 5, 70); X.fillStyle = st(2); X.fillRect(hx - 0.8, 104 + hash(hx, 3) * 9, 1.6, 30); X.restore();
  const Sl = new Path2D(); wHdRR(Sl, hx - 14, 131, 28, 3.4, 0.8); wHdToon(X, Sl, st(3), st(5), st(1), 0.6, 0.8); }
function wHdGate(X) { const st = wHdM(MSTONE), wl = wHdM(MWALL), gx = L - 46, yb = GY, P = new Path2D(), I = new Path2D();
  P.moveTo(gx - 24, yb); P.lineTo(gx - 24, yb - 58); P.quadraticCurveTo(gx - 24, yb - 80, gx, yb - 82); P.quadraticCurveTo(gx + 24, yb - 80, gx + 24, yb - 58); P.lineTo(gx + 24, yb); P.closePath();
  I.moveTo(gx - 18, yb + 1); I.lineTo(gx - 18, yb - 58); I.quadraticCurveTo(gx - 18, yb - 76, gx, yb - 77); I.quadraticCurveTo(gx + 18, yb - 76, gx + 18, yb - 58); I.lineTo(gx + 18, yb + 1); I.closePath();
  wHdToon(X, P, st(3), st(5), st(1), 0.9, 1.4, 1);
  X.save(); X.clip(P); X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.6; X.beginPath(); for (let y = yb - 9; y > yb - 58; y -= 9) { X.moveTo(gx - 25, y); X.lineTo(gx - 17, y); X.moveTo(gx + 17, y); X.lineTo(gx + 25, y); } for (let a = 0.35; a < PI - 0.3; a += 0.3) { X.moveTo(gx - cos(a) * 17, yb - 58 - sin(a) * 18); X.lineTo(gx - cos(a) * 26, yb - 58 - sin(a) * 25); } X.stroke(); X.restore();
  X.fillStyle = wHdLg(X, 0, yb - 78, 0, yb, [0, '#020405', 1, wl(0)]); X.fill(I); X.save(); X.clip(I); X.strokeStyle = wHdA(wl(3), 0.5); X.lineWidth = 1.2; X.translate(1, 1); X.stroke(I); X.restore();
  /* the keystone with its skull, the threshold */
  const Kb = new Path2D(); wHdRR(Kb, gx - 7, yb - 91, 14, 14, 1); wHdToon(X, Kb, st(3), st(5), st(1), 0.7, 1, 1); wHdSkull(X, gx, yb - 85.5, 3.6);
  const Th = new Path2D(); wHdRR(Th, gx - 28, yb - 3, 56, 4, 0.8); wHdToon(X, Th, st(3), st(5), st(1), 0.7, 0.9, 1); }
function wHdNiche(X, x, n) { const st = wHdM(MSTONE), wl = wHdM(MWALL), yb = 168, v = n % 3, P = new Path2D(); P.moveTo(x - 11, yb); P.lineTo(x - 11, yb - 27); P.quadraticCurveTo(x - 11, yb - 38, x, yb - 38.5); P.quadraticCurveTo(x + 11, yb - 38, x + 11, yb - 27); P.lineTo(x + 11, yb); P.closePath();
  X.save(); X.strokeStyle = st(4); X.lineWidth = 3.4; X.stroke(P); X.strokeStyle = st(2); X.lineWidth = 1; X.translate(0.9, 0.9); X.stroke(P); X.restore(); X.fillStyle = wHdLg(X, x - 11, 0, x + 11, 0, [0, wl(0), 0.6, wl(1), 1, wl(2)]); X.fill(P);
  const Kb = new Path2D(); wHdRR(Kb, x - 2.4, yb - 42, 4.8, 5, 0.6); wHdToon(X, Kb, st(4), st(5), st(1), 0.5, 0.6);
  if (v === 0) { for (const [dx, dy, fl, dm] of [[-7, -4, 1, 1], [7, -4, -1, 1], [0, -4, 1, 0], [-3.5, -10.6, -1, 0], [3.5, -10.6, 1, 1], [0, -17, 1, 0]]) wHdSkull(X, x + dx, yb + dy - 0.6, 3.3, fl, dm); }
  else if (v === 1) { /* a small saint, hands together, under a ring of worn gold */ const S2 = new Path2D(); wHdBlob(S2, [[x - 5.5, yb - 1], [x - 5, yb - 14], [x - 3.2, yb - 21], [x, yb - 22.5], [x + 3.2, yb - 21], [x + 5, yb - 14], [x + 5.5, yb - 1]], 0.5); S2.ellipse(x, yb - 26, 3, 3.3, 0, 0, 6.2832); wHdToon(X, S2, st(3), st(5), st(1), 0.7, 1, 1); X.strokeStyle = WCT[MGOLDM + 3]; X.lineWidth = 0.8; X.beginPath(); X.arc(x, yb - 26.4, 5.2, 0, 6.2832); X.stroke(); X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.6; X.beginPath(); X.moveTo(x - 3.6, yb - 17); X.lineTo(x, yb - 13); X.lineTo(x + 3.6, yb - 17); X.moveTo(x - 2, yb - 12); X.lineTo(x - 2.4, yb - 1); X.moveTo(x + 2, yb - 12); X.lineTo(x + 2.4, yb - 1); X.stroke(); }
  else { wHdBone(X, x - 9, yb - 2.4, x + 1, yb - 3.4); wHdBone(X, x - 1, yb - 1.4, x + 9, yb - 2.2, 1.2, 2); wHdSkull(X, x + 4.6, yb - 5.6, 3, -1); }
  const Sl = new Path2D(); wHdRR(Sl, x - 15, yb, 30, 3.2, 0.7); wHdToon(X, Sl, st(3), st(5), st(1), 0.6, 0.8); }
function wHdSconce(X, x) { const ir = wHdM(MIRON), y = 150, P = new Path2D(); P.moveTo(x - 1.4, y - 2); P.lineTo(x + 1.4, y - 2); P.lineTo(x + 1.2, y + 11); P.lineTo(x, y + 13.4); P.lineTo(x - 1.2, y + 11); P.closePath(); wHdRR(P, x - 5.4, y - 0.4, 10.8, 2.4, 0.6); P.moveTo(x - 5.6, y - 3.6); P.lineTo(x + 5.6, y - 3.6); P.lineTo(x + 3.6, y); P.lineTo(x - 3.6, y); P.closePath(); wHdToon(X, P, ir(3), ir(5), ir(1), 0.5, 0.7, 1); }
function wHdWeb(X, ox, oy, s, r) { X.save(); X.strokeStyle = 'rgba(150,180,180,0.34)'; X.lineWidth = 0.4; X.beginPath(); const D = [[1, 0], [0.83, 0.45], [0.45, 0.83], [0.05, 1]]; for (const [dx, dy] of D) { X.moveTo(ox, oy); X.lineTo(ox + s * dx * r, oy + dy * r); } for (const q of [0.45, 0.75, 1]) { X.moveTo(ox + s * r * q, oy); for (let k = 1; k < 4; k++) { const [dx, dy] = D[k], [ex, ey] = D[k - 1]; X.quadraticCurveTo(ox + s * (dx + ex) * r * q * 0.44, oy + (dy + ey) * r * q * 0.44, ox + s * dx * r * q * 0.94, oy + dy * r * q * 0.94); } } X.stroke(); X.restore(); }
function wHdBracket(X, x, y0) { const ir = wHdM(MIRON), P = new Path2D(); wHdRR(P, x - 9, y0, 2.4, 9.6, 0.5); wHdRR(P, x - 8.4, y0 + 1, 13, 2.6, 0.6); P.moveTo(x - 7, y0 + 8.6); P.lineTo(x + 1, y0 + 3.4); P.lineTo(x + 2.4, y0 + 3.6); P.lineTo(x - 7, y0 + 9.8); P.closePath(); wHdToon(X, P, ir(2), ir(4), ir(1), 0.5, 0.7, 1); }

/* ---------- the set pieces of the heath ---------- */
function wHdBigTree(X) { const TX = 432, wd = wHdM(MWOOD), ms = wHdM(MMOSS), RIM = T.rim; X.save(); X.translate(TX - 140, GY - 217);
  const cxy = y => 140 + sin(y * 0.021) * 6, hwf = y => 12 + (y > 168 ? (y - 168) ** 1.5 * 0.1 : 0) + sin(y * 0.05) * 2 + (y < 40 ? -(40 - y) * 0.12 : 0), P = new Path2D(), TR = new Path2D();
  /* the trunk: snapped top, a swelling waist, roots that take hold of the ground */
  { const Lp = [], Rp = []; for (let y = 2; y <= 216; y += 6) { Lp.push([cxy(y) - hwf(y), y]); Rp.push([cxy(y) + hwf(y), y]); }
    TR.moveTo(Lp[0][0], Lp[0][1]); TR.lineTo(cxy(0) - 6, -2); TR.lineTo(cxy(0) - 2.4, 1.6); TR.lineTo(cxy(0) + 2, -5); TR.lineTo(cxy(0) + 5, -0.6); TR.lineTo(cxy(0) + 8, -3); TR.lineTo(Rp[0][0], Rp[0][1]); wHdCurve(TR, Rp, true);
    TR.bezierCurveTo(176, 214, 188, 217, 198, 221); TR.lineTo(170, 221); TR.quadraticCurveTo(160, 216, 152, 221); TR.lineTo(134, 221); TR.quadraticCurveTo(126, 215, 118, 221); TR.lineTo(92, 221); TR.bezierCurveTo(102, 217, 112, 213, Lp[Lp.length - 1][0], Lp[Lp.length - 1][1]); wHdCurve(TR, Lp.reverse(), true); TR.closePath(); }
  /* the great limbs, and their twigs */
  const limb = pts => wHdLimb(P, pts), tw = (px, py, a, len, w0, d) => { const ex = px + cos(a) * len, ey = py + sin(a) * len, b = (hash(px + d, py) - 0.5) * 0.4; wHdLimb(P, [[px, py, w0], [px + cos(a + b) * len * 0.5, py + sin(a + b) * len * 0.5, w0 * 0.75], [ex, ey, max(0.3, w0 * 0.5)]]); if (len > 7 && d < 5) { tw(ex, ey, a - 0.3 - hash(px + d, py) * 0.5, len * 0.7, max(0.5, w0 - 1), d + 1); if (hash(py, px + d) < 0.7) tw(ex, ey, a + 0.35 + hash(py, px) * 0.5, len * 0.6, max(0.4, w0 - 1.4), d + 1); } };
  limb([[150, 74, 13], [128, 62, 10], [100, 57, 8.4], [72, 50, 7.4], [44, 41, 6], [12, 28, 4]]); tw(12, 28, -2.75, 22, 3, 1); tw(81, 53, -1.9, 26, 3, 2);
  limb([[132, 56, 12], [160, 46, 9], [198, 36, 7.6], [232, 27, 6.4], [262, 19, 4]]); tw(262, 19, -0.3, 22, 3, 1); tw(198, 36, -1.1, 26, 3, 2);
  limb([[146, 116, 9], [166, 108, 6.6], [190, 96, 5.4], [214, 84, 3.4]]); tw(214, 84, -0.5, 22, 3, 1); tw(180, 101, -1.05, 26, 3, 2);
  limb([[140, 34, 8], [128, 24, 6], [112, 14, 4.6], [96, 4, 3]]); tw(96, 4, -2.3, 22, 3, 1); tw(118, 18, -2.05, 24, 2.6, 2);
  X.lineJoin = 'round';
  /* the boughs: dark, a soft lit upper side, a pale lip where the dead light catches them */
  X.strokeStyle = '#05090a'; X.lineWidth = 1.3; X.stroke(P); X.fillStyle = wd(1); X.fill(P);
  X.save(); X.clip(P); X.translate(0, -2.2); X.fillStyle = wd(2); X.fill(P); X.restore();
  X.save(); X.clip(P); X.translate(0.5, 1.1); { const Q = new Path2D(); Q.rect(-400, -400, 1200, 1200); Q.addPath(P); X.fillStyle = wMix(wd(4), RIM, 0.4); X.fill(Q, 'evenodd'); } X.restore();
  /* the shade the trunk throws on the roots of the boughs */
  X.save(); X.clip(P); X.strokeStyle = 'rgba(3,7,7,0.5)'; X.lineWidth = 9; X.stroke(TR); X.restore();
  /* the trunk: round, lit from the upper left */
  X.strokeStyle = '#05090a'; X.lineWidth = 1.3; X.stroke(TR); X.fillStyle = wd(1); X.fill(TR); X.save(); X.clip(TR);
  X.fillStyle = wHdLg(X, 122, 0, 160, 0, [0, wd(3), 0.22, wMix(wd(3), wd(2), 0.5), 0.5, wd(2), 0.8, wd(1), 1, wMix(wd(0), wd(1), 0.5)]); X.fillRect(60, -20, 180, 250);
  X.save(); X.translate(1.3, 0.6); { const Q = new Path2D(); Q.rect(-400, -400, 1200, 1200); Q.addPath(TR); X.fillStyle = wMix(wd(5), RIM, 0.45); X.fill(Q, 'evenodd'); } X.restore();
  /* bark: long furrows down the trunk, knots, the hollow */
  X.lineCap = 'round'; for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9 - 0.5, y0 = 20 + hash(k, 1611) * 60, y1 = y0 + 50 + hash(k, 1612) * 90, pts = []; for (let y = y0; y <= min(214, y1); y += 10) pts.push([cxy(y) + u * 2 * hwf(y) * 0.86 + sin(y * 0.09 + k) * 1.2, y]); if (pts.length < 2) continue; const F = wHdCurve(new Path2D(), pts); X.strokeStyle = wHdA(wd(0), u > 0 ? 0.6 : 0.42); X.lineWidth = 0.9 + hash(k, 1613) * 0.6; X.stroke(F); if (u < 0.1) { X.save(); X.translate(-0.8, 0); X.strokeStyle = wHdA(wd(5), 0.3); X.lineWidth = 0.5; X.stroke(F); X.restore(); } }
  X.fillStyle = wHdLg(X, 0, 150, 0, 221, [0, 'rgba(4,8,8,0)', 1, 'rgba(4,8,8,0.5)']); X.fillRect(80, 150, 130, 72);
  X.restore();
  { const Hl = new Path2D(); Hl.ellipse(137, 150, 5, 9.4, 0.08, 0, 6.2832); X.fillStyle = '#030605'; X.fill(Hl); X.strokeStyle = wHdA(wd(5), 0.6); X.lineWidth = 0.9; X.beginPath(); X.ellipse(137, 150, 6, 10.4, 0.08, PI * 0.9, PI * 1.75); X.stroke(); X.strokeStyle = wd(0); X.lineWidth = 0.8; X.beginPath(); X.ellipse(137, 150, 6.2, 10.6, 0.08, -0.4, PI * 0.8); X.stroke();
    for (const [kx, ky] of [[146, 100], [133, 190]]) { X.fillStyle = wd(0); X.beginPath(); X.ellipse(kx, ky, 2, 3, 0, 0, 6.2832); X.fill(); X.strokeStyle = wHdA(wd(5), 0.55); X.lineWidth = 0.6; X.beginPath(); X.ellipse(kx, ky, 2.9, 3.9, 0, PI * 0.9, PI * 1.8); X.stroke(); } }
  /* moss where the roots take hold; nooses left on the boughs */
  for (const [mx, mw] of [[104, 9], [128, 7], [160, 8], [184, 7]]) { const Mo = new Path2D(); wHdBlob(Mo, [[mx - mw, 221.5], [mx - mw * 0.5, 217.6], [mx + mw * 0.3, 216.8], [mx + mw, 221.5]], 0.6); wHdToon(X, Mo, ms(2), ms(4), ms(1), 0.5, 0.6); }
  for (const [nx, ny] of [[88, 58], [196, 39]]) { wHdRope(X, nx, ny, ny + 15); wHdNoose(X, nx, ny + 16); } wHdRope(X, 232, 29, 41);
  X.restore(); }
function wHdHead(X) { /* the fallen head of a crowned colossus, sunk to the lip in the heath, eyes shut, weeping */ const st = wHdM(MSTONE), ms = wHdM(MMOSS), bl = wHdM(MBLO), RIM = T.rim; X.save(); X.translate(774 - 38, GY - 58); X.rotate(0.02); const cx = 32, P = new Path2D();
  wHdBlob(P, [[6, 62], [5, 40], [8, 26], [16, 18.6], [32, 16.4], [48, 18.6], [56, 26], [59, 40], [58, 62]], 0.6);
  const Cr = new Path2D(); [6, 12, 4, 13, 7].forEach((hh, k) => { const sx = 10 + k * 11, y = 19 + (abs(k - 2) === 2 ? 3 : abs(k - 2)); Cr.moveTo(sx - hh * 0.34 - 1, y); Cr.lineTo(sx + (k === 2 ? 0.4 : 0), y - hh); Cr.lineTo(sx + hh * 0.34 + 1.6, y); Cr.closePath(); });
  wHdToon(X, Cr, st(3), st(5), st(1), 0.7, 0.9, 1); wHdToon(X, P, st(3), wMix(st(5), RIM, 0.4), st(1), 1.3, 3.2, 1);
  X.save(); X.clip(P); X.fillStyle = wHdLg(X, 6, 0, 60, 0, [0, wHdA(st(5), 0.22), 0.4, wHdA(st(4), 0), 0.7, wHdA(st(0), 0), 1, wHdA(st(0), 0.5)]); X.fillRect(0, 0, 66, 64);
  /* the band of the crown across the brow */
  const Bd = new Path2D(); Bd.moveTo(4, 19.4); Bd.quadraticCurveTo(32, 15, 60, 19.4); Bd.lineTo(60, 26.4); Bd.quadraticCurveTo(32, 22, 4, 26.4); Bd.closePath(); X.fillStyle = st(3); X.fill(Bd); X.fillStyle = wHdLg(X, 4, 0, 60, 0, [0, st(4), 0.5, st(3), 1, st(1)]); X.fill(Bd); X.strokeStyle = st(5); X.lineWidth = 0.7; X.beginPath(); X.moveTo(4, 19.8); X.quadraticCurveTo(32, 15.4, 60, 19.8); X.stroke(); X.strokeStyle = st(0); X.beginPath(); X.moveTo(4, 26.4); X.quadraticCurveTo(32, 22, 60, 26.4); X.stroke(); X.fillStyle = st(0); for (let q = 14; q < 56; q += 9) { X.beginPath(); X.ellipse(q, 22.4 - sin((q - 4) / 56 * PI) * 2.2, 1.3, 1.6, 0, 0, 6.2832); X.fill(); }
  /* brows, shut lids, the nose, the mouth */
  X.lineCap = 'round'; for (const s of [-1, 1]) { X.strokeStyle = st(0); X.lineWidth = 1.5; X.beginPath(); X.moveTo(cx + s * 4, 32.6); X.quadraticCurveTo(cx + s * 11, 28.4, cx + s * 18.5, 34.6); X.stroke(); X.strokeStyle = wHdA(st(5), 0.7); X.lineWidth = 0.6; X.beginPath(); X.moveTo(cx + s * 4, 31.4); X.quadraticCurveTo(cx + s * 11, 27.2, cx + s * 18.5, 33.4); X.stroke();
    X.fillStyle = st(2); X.beginPath(); X.ellipse(cx + s * 11, 38.4, 6, 3, 0, 0, 6.2832); X.fill(); X.strokeStyle = st(0); X.lineWidth = 0.9; X.beginPath(); X.moveTo(cx + s * 5, 39.4); X.quadraticCurveTo(cx + s * 11, 42.6, cx + s * 17, 39.4); X.stroke(); X.strokeStyle = wHdA(st(5), 0.6); X.lineWidth = 0.6; X.beginPath(); X.moveTo(cx + s * 5.4, 40.6); X.quadraticCurveTo(cx + s * 11, 43.8, cx + s * 16.6, 40.6); X.stroke(); }
  const Ns = new Path2D(); Ns.moveTo(30.4, 32); Ns.lineTo(33.8, 32); Ns.lineTo(36.6, 51); Ns.quadraticCurveTo(32, 55.6, 27.6, 51); Ns.closePath(); wHdToon(X, Ns, st(3), st(5), st(1), 0.8, 1.4); X.strokeStyle = st(0); X.lineWidth = 1; X.beginPath(); X.moveTo(26, 57.4); X.quadraticCurveTo(32, 55.6, 38, 57.4); X.stroke();
  /* the crack, the tear of old blood, moss on the weather side */
  X.strokeStyle = st(0); X.lineWidth = 0.9; X.beginPath(); let px = 47, py = 16; X.moveTo(px, py); for (let k = 0; k < 16; k++) { py += 3; px += (hash(k, 61) < 0.5 ? (hash(k, 62) < 0.7 ? -1.7 : 1.7) : 0); X.lineTo(px, py); } X.stroke(); X.strokeStyle = wHdA(st(5), 0.5); X.lineWidth = 0.4; X.translate(-0.7, 0); X.stroke(); X.translate(0.7, 0);
  X.fillStyle = wHdLg(X, 0, 41, 0, 58, [0, bl(3), 1, bl(1)]); X.beginPath(); X.moveTo(36, 41); X.lineTo(39.6, 41); X.quadraticCurveTo(38.4, 50, 38, 57); X.lineTo(37, 57); X.quadraticCurveTo(37, 48, 36, 41); X.fill();
  for (let k = 0; k < 7; k++) { const a = 3.5 + k * 0.2, mx = 32 + cos(a) * 26 + hash(k, 64) * 3, my = 44 + sin(a) * 27 + 2, Mo = new Path2D(); Mo.ellipse(mx, my, 2.6 + hash(k, 65) * 2, 1.5 + hash(k, 66), a + 1.2, 0, 6.2832); X.fillStyle = ms(k % 2 ? 3 : 2); X.fill(Mo); }
  X.restore(); X.restore();
  for (const [dx, w2, h2] of [[38, 11, 7], [52, 6, 4], [-52, 9, 6]]) { const R2 = new Path2D(); wHdBlob(R2, [[774 + dx, GY + 1], [774 + dx + 1, GY - h2 * 0.7], [774 + dx + w2 * 0.5, GY - h2], [774 + dx + w2, GY - h2 * 0.6], [774 + dx + w2 + 1, GY + 1]], 0.5); wHdToon(X, R2, st(3), st(5), st(1), 0.6, 1, 1); } }
function wHdAqueduct(X) { /* a broken aqueduct: one pier whole with half its arch, the next a stump */ const st = wHdM(MSTONE), ms = wHdM(MMOSS), RIM = T.rim, X0 = 1052, Y0 = GY - 151; X.save(); X.translate(X0, Y0); const P = new Path2D();
  /* pier, the channel on top, the arch springing to its broken crown */
  P.moveTo(0, 152); P.lineTo(0, 16); P.lineTo(-1, 16); P.lineTo(-1, 2); P.lineTo(60, 2); P.lineTo(62, 5); P.lineTo(66, 6); P.lineTo(68, 10); P.lineTo(73, 12); P.lineTo(74, 16.5);
  /* outer curve of the arch ring back down to the pier: centre (62,62), r 49 -> inner r 39 */
  { const a1 = 1.9; P.lineTo(62 - cos(a1) * 49, 62 - sin(a1) * 49); P.lineTo(62 - cos(a1 - 0.06) * 44, 62 - sin(a1 - 0.06) * 44); P.lineTo(62 - cos(a1 - 0.14) * 39, 62 - sin(a1 - 0.14) * 39); for (let a = a1 - 0.2; a > 0.0; a -= 0.1) P.lineTo(62 - cos(a) * 39, 62 - sin(a) * 39); P.lineTo(23, 62); P.lineTo(23, 152); P.closePath(); }
  const Sp = new Path2D(); Sp.moveTo(100, 152); Sp.lineTo(100, 96); Sp.lineTo(104, 92); Sp.lineTo(108, 94); Sp.lineTo(110, 88); Sp.lineTo(116, 90); Sp.lineTo(118, 96); Sp.lineTo(123, 97); Sp.lineTo(123, 152); Sp.closePath();
  for (const Q of [P, Sp]) { wHdToon(X, Q, st(3), wMix(st(5), RIM, 0.4), st(1), 1.2, 2.4, 1); X.save(); X.clip(Q);
    X.fillStyle = wHdLg(X, 0, 0, 0, 152, [0, wHdA(st(5), 0.14), 0.5, wHdA(st(3), 0), 1, wHdA(st(0), 0.45)]); X.fillRect(-4, 0, 140, 154);
    X.strokeStyle = wHdA(st(0), 0.6); X.lineWidth = 0.6; X.beginPath(); for (let y = 24; y < 152; y += 8) { const rw = floor(y / 8); X.moveTo(-2, y); X.lineTo(130, y); for (let bx = -6 + (rw & 1) * 6; bx < 130; bx += 12) { X.moveTo(bx, y); X.lineTo(bx, y + 8); } } X.stroke(); X.restore(); }
  /* the voussoirs of the arch and the lip of the channel */
  X.save(); X.clip(P); X.strokeStyle = wHdA(st(0), 0.75); X.lineWidth = 0.7; X.beginPath(); for (let a = 0.12; a < 1.9; a += 0.133) { X.moveTo(62 - cos(a) * 38, 62 - sin(a) * 38); X.lineTo(62 - cos(a) * 50, 62 - sin(a) * 50); } X.stroke(); X.strokeStyle = wHdA(st(1), 0.9); X.lineWidth = 1; X.beginPath(); X.arc(62, 62, 49.4, PI, PI + 1.9); X.stroke(); X.fillStyle = st(4); X.fillRect(-1, 2, 76, 1.6); X.fillStyle = wHdA(st(0), 0.7); X.fillRect(-1, 15.6, 62, 0.9); X.restore();
  /* moss and ivy off the channel */
  for (let x = 2; x < 66; x += 4) if (hash(x, 76) < 0.6) { const Mo = new Path2D(); wHdBlob(Mo, [[x - 3, 2.4], [x - 1, 0.4], [x + 2, 0.2], [x + 4, 2.4], [x + 1, 4 + hash(x, 77) * 3], [x - 1, 3.4]], 0.6); wHdToon(X, Mo, ms(2), ms(4), ms(1), 0.5, 0.6); if (hash(x, 77) < 0.4) { const len = 6 + hash(x, 78) * 22, pts = []; for (let t = 0; t <= len; t += 3) pts.push([x + sin(t * 0.5 + x) * 1.4, 3 + t]); const Iv = wHdCurve(new Path2D(), pts); X.strokeStyle = ms(1); X.lineWidth = 1.2; X.stroke(Iv); X.strokeStyle = ms(3); X.lineWidth = 0.6; X.stroke(Iv); for (let q = 1; q < pts.length; q++) { const [px, py] = pts[q], sd = q & 1 ? 1 : -1; X.fillStyle = ms(q % 3 ? 3 : 4); X.beginPath(); X.moveTo(px, py); X.quadraticCurveTo(px + sd * 2.2, py - 1.4, px + sd * 2.8, py + 0.8); X.quadraticCurveTo(px + sd, py + 1.3, px, py); X.fill(); } } }
  X.restore();
  /* fallen blocks */
  for (const [dx, w2, h2, ln] of [[58, 13, 8, 0.1], [76, 10, 7, -0.15], [44, 8, 6, 0]]) { X.save(); X.translate(X0 + dx + w2 / 2, GY + 0.5); X.rotate(ln); const B = new Path2D(); wHdRR(B, -w2 / 2, -h2, w2, h2 + 1, 1); wHdToon(X, B, st(3), st(5), st(1), 0.7, 1.2, 1); X.restore(); } }
function wHdWheel(X) { /* a breaking wheel on its pole, the broken man still on it */ const wd = wHdM(MWOOD), X0 = 1392 - 20, Y0 = GY - 92, rg = wHdM(MRAG), bl = wHdM(MBLO); X.save(); X.translate(X0, Y0);
  const Po = new Path2D(); Po.moveTo(18, 93); Po.lineTo(18.3, 18); Po.lineTo(21.7, 18); Po.lineTo(22.2, 93); Po.closePath(); wHdToon(X, Po, wd(3), wd(5), wd(1), 0.6, 1, 1); X.strokeStyle = wHdA(wd(0), 0.7); X.lineWidth = 0.6; X.beginPath(); for (let y = 30; y < 90; y += 13) { X.moveTo(18.4, y); X.lineTo(22, y + 0.6); } X.stroke();
  /* the wheel seen from below: a rim, a hub, eight spokes */
  X.save(); X.translate(20, 14); X.strokeStyle = '#060808'; X.lineWidth = 3.6; X.beginPath(); X.ellipse(0, 0, 15, 6.4, 0, 0, 6.2832); X.stroke(); X.strokeStyle = wd(2); X.lineWidth = 2.4; X.stroke(); X.strokeStyle = wd(4); X.lineWidth = 0.8; X.beginPath(); X.ellipse(0, -0.7, 15, 6.4, 0, PI, 6.2832); X.stroke();
  X.strokeStyle = '#060808'; X.lineWidth = 1.7; X.beginPath(); for (let a = 0; a < 3.2; a += 0.524) { X.moveTo(-cos(a) * 14, -sin(a) * 6); X.lineTo(cos(a) * 14, sin(a) * 6); } X.stroke(); X.strokeStyle = wd(3); X.lineWidth = 0.9; X.stroke(); X.fillStyle = wd(4); X.strokeStyle = '#060808'; X.lineWidth = 0.6; X.beginPath(); X.ellipse(0, 0, 2.8, 1.8, 0, 0, 6.2832); X.fill(); X.stroke(); X.restore();
  /* the man: ribs and skull on the rim, limbs let down through the spokes, a rag */
  wHdBone(X, 8, 13, 3, 24, 1.2, 3); wHdBone(X, 30, 15, 34, 30, 1.2, 3); wHdBone(X, 13, 17, 11, 31, 1.1, 2);
  const Rg = new Path2D(); wHdBlob(Rg, [[11, 13.4], [25, 13], [24, 16.4], [23, 21], [21.4, 17], [17, 23.4], [14, 16.6]], 0.4); wHdToon(X, Rg, rg(3), rg(4), rg(1), 0.5, 0.7, 1);
  X.strokeStyle = WCT[MBONE + 3]; X.lineWidth = 0.9; X.lineCap = 'round'; X.beginPath(); for (let k = 0; k < 4; k++) { X.moveTo(12.5 + k * 3, 12.6); X.lineTo(12.5 + k * 3, 8.6); } X.stroke(); wHdSkull(X, 27.4, 7.4, 3.4);
  X.fillStyle = wHdA(bl(2), 0.9); X.fillRect(19.6, 20, 0.9, 9); X.restore(); }
function wHdMilestone(X) { const st = wHdM(MSTONE), ms = wHdM(MMOSS), RIM = T.rim; X.save(); X.translate(200 - 14, GY - 40);
  const Pl = new Path2D(); wHdRR(Pl, 2, 33, 24, 9, 1.2); wHdToon(X, Pl, st(2), st(4), st(1), 0.7, 1.2, 1);
  const Sh = new Path2D(); Sh.moveTo(6, 33.4); Sh.lineTo(6, 9); Sh.quadraticCurveTo(6, 3, 14.5, 3); Sh.quadraticCurveTo(23, 3, 23, 9); Sh.lineTo(23, 33.4); Sh.closePath(); wHdToon(X, Sh, st(3), wMix(st(5), RIM, 0.4), st(1), 1, 2.6, 1);
  X.save(); X.clip(Sh); X.fillStyle = wHdLg(X, 6, 0, 23, 0, [0, wHdA(st(5), 0.25), 0.6, wHdA(st(4), 0), 1, wHdA(st(0), 0.3)]); X.fillRect(4, 0, 22, 36);
  /* cut into the face: the dead sun with its rays, three lines of a way-mark */
  X.strokeStyle = st(1); X.lineWidth = 0.8; X.beginPath(); X.arc(13, 13, 2.4, 0, 6.2832); for (let q = 0; q < 8; q++) { const a = q * 0.785 + 0.3; X.moveTo(13 + cos(a) * 3.6, 13 + sin(a) * 3.6); X.lineTo(13 + cos(a) * 5.4, 13 + sin(a) * 5.4); } X.stroke(); X.fillStyle = st(1); X.beginPath(); X.arc(13, 13, 1.5, 0, 6.2832); X.fill();
  for (const [yy, a, b] of [[20.6, 8.4, 17.6], [24.4, 8.4, 15], [28.2, 8.4, 16.6]]) { X.strokeStyle = st(1); X.lineWidth = 0.8; X.beginPath(); X.moveTo(a, yy); X.lineTo(b, yy); X.stroke(); X.strokeStyle = wHdA(st(5), 0.6); X.lineWidth = 0.4; X.beginPath(); X.moveTo(a, yy + 0.7); X.lineTo(b, yy + 0.7); X.stroke(); }
  X.strokeStyle = st(1); X.lineWidth = 0.6; X.beginPath(); X.moveTo(20.6, 7); X.lineTo(19, 11); X.lineTo(19.6, 13); X.lineTo(17.6, 16); X.stroke(); X.restore();
  for (const [mx, mw] of [[5, 4.6], [22, 4]]) { const Mo = new Path2D(); wHdBlob(Mo, [[mx - mw, 42], [mx - mw * 0.4, 38.4], [mx + mw * 0.4, 38], [mx + mw, 42]], 0.6); wHdToon(X, Mo, ms(2), ms(4), ms(1), 0.5, 0.6); } X.restore(); }
function wHdNotePost(X) { /* the gallows post with a nailed note at x 862 */ const wd = t => wMix(WCT[MWOOD + max(0, t - 1)], '#17302f', 0.42), bn = wHdM(MBONE), X0 = 862 - 10, Y0 = GY - 82; X.save(); X.translate(X0, Y0); const P = new Path2D(); wHdRR(P, 8, 6, 5, 79, 0.6); wHdRR(P, 8, 6, 20.4, 4, 0.6); P.moveTo(13, 21.6); P.lineTo(22.6, 10); P.lineTo(24.6, 10); P.lineTo(13, 24.6); P.closePath(); wHdToon(X, P, wd(3), wd(5), wd(1), 0.7, 1.3, 1);
  X.strokeStyle = wHdA(wd(0), 0.6); X.lineWidth = 0.5; X.beginPath(); for (let y = 14; y < 82; y += 9) { X.moveTo(9, y); X.lineTo(12.4, y + 1); } X.stroke(); wHdRope(X, 24.4, 10, 21); wHdNoose(X, 24.4, 21.6);
  X.save(); X.translate(10.5, 45.5); X.rotate(-0.06); const N = new Path2D(); N.moveTo(-4.5, -5.5); N.lineTo(4.5, -5.5); N.lineTo(4.5, 4.4); N.lineTo(3.4, 5.5); N.lineTo(-3.6, 5.5); N.lineTo(-4.5, 4.6); N.closePath(); wHdToon(X, N, bn(4), bn(5), bn(2), 0.4, 0.8, 1); X.strokeStyle = wHdA(bn(1), 0.9); X.lineWidth = 0.5; X.beginPath(); for (let y = -2.4; y < 4; y += 2) { X.moveTo(-2.8, y); X.lineTo(2.6 - (y > 2 ? 1.6 : 0), y); } X.stroke(); X.fillStyle = WCT[MIRON + 5]; X.beginPath(); X.arc(0, -4.2, 0.6, 0, 6.2832); X.fill(); X.restore(); X.restore(); }

/* ---------- what stands in the slots ---------- */
function wHdPost(X, x) { /* a lantern post with its hook; the lantern itself hangs live */ const wd = t => wMix(WCT[MWOOD + max(0, t - 1)], '#17302f', 0.42), st = wHdM(MSTONE), ir = wHdM(MIRON), P = new Path2D(); P.moveTo(x - 1.2, GY - 62); P.lineTo(x + 1.6, GY - 62); P.lineTo(x + 2.2, GY - 3); P.lineTo(x - 1.8, GY - 3); P.closePath(); wHdToon(X, P, wd(3), wd(5), wd(1), 0.6, 1, 1);
  X.strokeStyle = wHdA(wd(0), 0.6); X.lineWidth = 0.5; X.beginPath(); for (let y = GY - 52; y < GY - 6; y += 11) { X.moveTo(x - 1.4, y); X.lineTo(x + 1.8, y + 0.7); } X.stroke();
  const Ft = new Path2D(); wHdRR(Ft, x - 3.6, GY - 4.4, 7.6, 3, 0.7); wHdRR(Ft, x - 4.6, GY - 1.8, 9.6, 2.6, 0.7); wHdToon(X, Ft, st(3), st(5), st(1), 0.5, 0.8, 1);
  X.save(); X.lineCap = 'round'; const Hk = new Path2D(); Hk.moveTo(x + 0.2, GY - 63); Hk.quadraticCurveTo(x + 0.6, GY - 69.4, x + 5.6, GY - 68.6); Hk.quadraticCurveTo(x + 10, GY - 67.6, x + 10, GY - 63.4); X.strokeStyle = '#05090b'; X.lineWidth = 2.2; X.stroke(Hk); X.strokeStyle = ir(3); X.lineWidth = 1.2; X.stroke(Hk); X.strokeStyle = ir(5); X.lineWidth = 0.4; X.translate(-0.3, -0.3); X.stroke(Hk); X.restore();
  const Cp = new Path2D(); wHdRR(Cp, x - 2, GY - 65, 4.4, 4, 0.6); wHdToon(X, Cp, ir(3), ir(5), ir(1), 0.4, 0.6, 1); }
function wHdGibbet(X, x, d) { const wd = t => wMix(WCT[MWOOD + max(0, t - 1)], '#17302f', 0.42), st = wHdM(MSTONE), ir = wHdM(MIRON); X.save(); X.translate(x, 0); X.scale(d, 1); const P = new Path2D();
  P.moveTo(-2.2, GY - 4); P.lineTo(-1.8, GY - 107); P.lineTo(2, GY - 107); P.lineTo(2.4, GY - 4); P.closePath(); wHdRR(P, -12, GY - 105.4, 32, 4.2, 0.6); P.moveTo(2, GY - 88); P.lineTo(15, GY - 101.4); P.lineTo(17.4, GY - 101.4); P.lineTo(2, GY - 84.6); P.closePath();
  wHdToon(X, P, wd(3), wd(5), wd(1), 0.7, 1.3, 1); X.strokeStyle = wHdA(wd(0), 0.6); X.lineWidth = 0.5; X.beginPath(); for (let y = GY - 95; y < GY - 8; y += 17) { X.moveTo(-1.9, y); X.lineTo(2.2, y + 0.8); } for (let q = -8; q < 18; q += 9) { X.moveTo(q, GY - 105); X.lineTo(q + 0.6, GY - 101.6); } X.stroke();
  const Ir = new Path2D(); wHdRR(Ir, -3.2, GY - 108, 6.6, 3.2, 0.5); wHdRR(Ir, 15, GY - 106.4, 2.4, 6.4, 0.5); wHdToon(X, Ir, ir(3), ir(5), ir(1), 0.4, 0.6, 1);
  const Ft = new Path2D(); wHdRR(Ft, -5.4, GY - 5.4, 11, 6, 0.9); wHdToon(X, Ft, st(3), st(5), st(1), 0.6, 1, 1); X.restore(); }
function wHdImpale(X, x, n) { const wd = wHdM(MWOOD), bl = wHdM(MBLO), ln = n % 2 ? 0.05 : -0.05; X.save(); X.translate(x, GY); X.rotate(ln); const P = new Path2D(); P.moveTo(-1.3, 1); P.lineTo(-1.1, -60); P.lineTo(0, -66.5); P.lineTo(1.1, -60); P.lineTo(1.3, 1); P.closePath();
  wHdToon(X, P, wd(3), wd(5), wd(1), 0.5, 0.8, 1); X.fillStyle = wHdLg(X, 0, -66, 0, -40, [0, bl(3), 1, wHdA(bl(1), 0)]); X.fill(P);
  wHdSkel(X, 0, -58, { tilt: n & 1 ? 1 : -1, noR: n % 3 === 1, noL: n % 4 === 2 });
  X.fillStyle = wd(4); X.fillRect(-0.5, -64, 1, 6.6); X.fillStyle = wHdA(bl(2), 0.9); X.fillRect(-1, -36, 2, 3.4); X.restore(); }
function wHdCairn(X, x) { const st = wHdM(MSTONE); for (const [bx, by, rx, ry, k] of [[6, 14, 5, 3, 0], [15, 14, 6, 3.4, 1], [22, 15, 3.4, 2.6, 2], [10, 9, 5, 3, 3], [18, 9, 4, 2.6, 4], [14, 5, 4, 2.4, 5]]) { const P = new Path2D(), X0 = x - 13 + bx, Y0 = GY - 17 + by; wHdBlob(P, [[X0 - rx, Y0 + ry * 0.4], [X0 - rx * 0.7, Y0 - ry * 0.8], [X0 + rx * 0.2, Y0 - ry], [X0 + rx, Y0 - ry * 0.2], [X0 + rx * 0.8, Y0 + ry], [X0 - rx * 0.5, Y0 + ry]], 0.6); wHdToon(X, P, st(k % 2 ? 3 : 2), st(5), st(1), 0.6, 1, 1); } wHdSkull(X, x + 1.4, GY - 20.6, 3.4); }
function wHdCandle(X, x, yb, h) { const wx = wHdM(MWAX), P = new Path2D(); wHdRR(P, x - 0.2, yb - h, 2.2, h + 0.4, 0.5); P.ellipse(x + 0.9, yb, 2.2, 0.8, 0, 0, 6.2832); wHdToon(X, P, wx(3), wx(5), wx(1), 0.4, 0.6, 1); X.fillStyle = '#1a140c'; X.fillRect(x + 0.7, yb - h - 1, 0.4, 1.1); }
function wHdBrazier(X, bx) { /* an iron fire bowl on three legs; the flame is live */ const ir = wHdM(MIRON), P = new Path2D(); P.moveTo(bx - 9, 196); P.lineTo(bx + 9, 196); P.quadraticCurveTo(bx + 7.4, 201.6, bx + 2.6, 202.4); P.lineTo(bx + 1.6, 206); P.lineTo(bx + 7.6, GY + 0.6); P.lineTo(bx + 5.6, GY + 0.6); P.lineTo(bx + 0.6, 208.4); P.lineTo(bx + 0.6, GY + 0.6); P.lineTo(bx - 0.6, GY + 0.6); P.lineTo(bx - 0.6, 208.4); P.lineTo(bx - 5.6, GY + 0.6); P.lineTo(bx - 7.6, GY + 0.6); P.lineTo(bx - 1.6, 206); P.lineTo(bx - 2.6, 202.4); P.quadraticCurveTo(bx - 7.4, 201.6, bx - 9, 196); P.closePath(); wHdRR(P, bx - 10, 194.6, 20, 2.2, 0.8);
  wHdToon(X, P, ir(2), ir(4), ir(1), 0.6, 0.9, 1); X.fillStyle = WCT[MFIRE + 2]; for (let q = -6; q <= 6; q += 3) X.fillRect(bx + q - 0.5, 197.6, 1, 2); X.fillStyle = WCT[MFIRE + 1]; X.fillRect(bx - 8, 193.8, 16, 1); }
function wHdBonePile(X, x, sd) { wHdBone(X, x - 12, GY - 2, x, GY - 4); wHdBone(X, x - 6, GY - 1, x + 9, GY - 2, 1.2, 2); if (sd & 1) wHdBone(X, x + 2, GY - 7, x + 7, GY - 2); if (sd & 2) { X.strokeStyle = WCT[MBONE + 3]; X.lineWidth = 0.9; X.lineCap = 'round'; X.beginPath(); for (let k = 0; k < 4; k++) { X.moveTo(x - 11 + k * 3, GY - 2); X.quadraticCurveTo(x - 12 + k * 3, GY - 7, x - 9.6 + k * 3, GY - 8.4); } X.stroke(); } wHdSkull(X, x + (sd & 2 ? 3 : -8), GY - 6, 3.3, sd & 1 ? -1 : 1); if (sd & 8) wHdSkull(X, x - 13, GY - 3.6, 2.8, -1, 1); }
/* a grave: 0 round-headed slab, 1 cross, 2 ringed cross, 3 obelisk, 4 a broken slab; stands at x, leans by ln */
function wHdGrave(X, x, kind, w, h, ln, sd) { const st = wHdM(MSTONE), ms = wHdM(MMOSS), RIM = T.rim; X.save(); X.translate(x, GY + 1.5); X.rotate(Math.atan(ln)); const P = new Path2D(), hw = w / 2;
  if (kind === 0 || kind === 4) { if (kind === 4) { const t = -h * 0.55; P.moveTo(-hw, 0); P.lineTo(-hw, t - 2); P.lineTo(-hw * 0.4, t + 1.4); P.lineTo(0, t - 3); P.lineTo(hw * 0.5, t + 2.4); P.lineTo(hw, t + 5); P.lineTo(hw, 0); P.closePath(); } else { P.moveTo(-hw, 0); P.lineTo(-hw, -h + hw); P.quadraticCurveTo(-hw, -h, 0, -h); P.quadraticCurveTo(hw, -h, hw, -h + hw); P.lineTo(hw, 0); P.closePath(); } }
  else if (kind === 1 || kind === 2) { const aw = hw + 2, ay = -h + max(5, h * 0.3); wHdRR(P, -2.1, -h, 4.2, h, 0.6); wHdRR(P, -aw, ay - 2.1, aw * 2, 4.2, 0.6); if (kind === 2) { P.moveTo(aw - 1.6, ay); P.arc(0, ay, aw - 1.6, 0, 6.2832); P.moveTo(aw - 3.8, ay); P.arc(0, ay, aw - 3.8, 0, 6.2832, true); } wHdRR(P, -4.2, -3, 8.4, 3.4, 0.6); }
  else { P.moveTo(-hw, 0); P.lineTo(-hw, -4); P.lineTo(-hw + 1.4, -4); P.lineTo(-hw + 1.4, -6); P.lineTo(-hw + 2.6, -6); P.lineTo(-2.4, -h + 5); P.lineTo(0, -h); P.lineTo(2.4, -h + 5); P.lineTo(hw - 2.6, -6); P.lineTo(hw - 1.4, -6); P.lineTo(hw - 1.4, -4); P.lineTo(hw, -4); P.lineTo(hw, 0); P.closePath(); }
  wHdToon(X, P, st(3), wMix(st(5), RIM, 0.45), st(1), 0.9, kind === 1 || kind === 2 ? 1.1 : 1.8, 1);
  X.save(); X.clip(P, kind === 2 ? 'nonzero' : 'nonzero'); X.fillStyle = wHdLg(X, 0, -h, 0, 0, [0, wHdA(st(5), 0.16), 0.5, wHdA(st(3), 0), 1, wHdA(st(0), 0.4)]); X.fillRect(-hw - 6, -h - 2, w + 12, h + 4);
  if (kind === 0 && w > 9) { /* the sunk panel and a sign cut in it */ const Q = new Path2D(); Q.moveTo(-hw + 2.2, -2.4); Q.lineTo(-hw + 2.2, -h + hw + 0.6); Q.quadraticCurveTo(-hw + 2.2, -h + 2.4, 0, -h + 2.4); Q.quadraticCurveTo(hw - 2.2, -h + 2.4, hw - 2.2, -h + hw + 0.6); Q.lineTo(hw - 2.2, -2.4); Q.closePath(); X.strokeStyle = st(1); X.lineWidth = 0.7; X.stroke(Q); X.save(); X.translate(0.6, 0.6); X.strokeStyle = wHdA(st(5), 0.5); X.lineWidth = 0.4; X.stroke(Q); X.restore();
    const gl = floor(hash(sd, 30) * 3), gy = -h + hw + 1.5; X.strokeStyle = st(1); X.lineWidth = 0.9; X.beginPath(); if (gl === 0) { X.moveTo(0, gy - 2.6); X.lineTo(0, gy + 4.6); X.moveTo(-2.4, gy); X.lineTo(2.4, gy); } else if (gl === 1) { X.arc(0, gy, 2, 0, 6.2832); X.moveTo(-1.6, gy + 3.6); X.lineTo(1.6, gy + 3.6); } else for (let k = 0; k < 3; k++) { X.moveTo(-2.6, gy - 1 + k * 2.6); X.lineTo(2.6 - (k & 1), gy - 1 + k * 2.6); } X.stroke(); }
  if (hash(sd, 31) < 0.5 && kind !== 1 && kind !== 2) { X.strokeStyle = wHdA(st(0), 0.85); X.lineWidth = 0.6; X.beginPath(); let px = (hash(sd, 32) - 0.5) * w * 0.5, py = -h + 2; X.moveTo(px, py); for (let k = 0; k < 5; k++) { py += h * 0.11; px += (hash(sd + k, 33) - 0.5) * 2.4; X.lineTo(px, py); } X.stroke(); }
  X.restore();
  /* moss creeping up from the foot on the weather side */
  const Mo = new Path2D(), mh = 2.5 + hash(sd, 34) * 3.5; wHdBlob(Mo, [[-hw - 1.4, 0.6], [-hw - 0.6, -mh], [-hw * 0.3, -mh * 0.5], [hw * 0.2, -1.4], [hw * 0.6, 0.6]], 0.6); X.save(); if (kind !== 1 && kind !== 2) X.clip(P); wHdToon(X, Mo, ms(2), ms(4), ms(1), 0.5, 0.6); X.restore(); X.restore(); }

/* ---------- the ground in section ---------- */
function wHdGround(X, xa, xb) { const er = wHdM(MEARTH), ms = wHdM(MMOSS), st = wHdM(MSTONE), wd = wHdM(MWOOD), RIM = T.rim, B = H - VY + 2, x0 = xa - 2, x1 = xb + 2;
  /* soil going down into the dark */
  X.fillStyle = wHdLg(X, 0, GY, 0, B, [0, wMix(wd(5), er(5), 0.25), 0.12, wMix(wd(4), er(4), 0.2), 0.34, wMix(wd(3), er(3), 0.3), 0.62, wMix(wd(2), er(2), 0.45), 1, wMix(wd(1), er(1), 0.5)]); X.fillRect(x0, GY, x1 - x0, B - GY);
  /* a peat seam and a clay seam: long soft bands that rise and fall */
  const seam = (yy, th, col, sd) => { const P = new Path2D(), f = x => yy + sin(x * 0.011 + sd) * 2.6 + sin(x * 0.031 + sd * 2) * 1.2; P.moveTo(x0, f(x0)); for (let x = x0; x <= x1 + 6; x += 6) P.lineTo(x, f(x)); for (let x = x1 + 6; x >= x0; x -= 6) P.lineTo(x, f(x) + th + sin(x * 0.02 + sd) * 1.1); P.closePath(); X.fillStyle = col; X.fill(P); };
  /* strata: a dark peat seam, a pale clay seam, a gravel seam, each with a lit upper edge */
  seam(GY + 13, 3.6, wHdA(wd(1), 0.7), 1.3); seam(GY + 12.3, 0.7, wHdA(wd(5), 0.4), 1.3); seam(GY + 24, 2.2, wHdA(wMix(wd(5), st(4), 0.4), 0.2), 2.6); seam(GY + 23.4, 0.6, wHdA(wd(5), 0.3), 2.6); seam(GY + 36, 6, 'rgba(3,6,6,0.4)', 4.1); seam(GY + 35.4, 0.6, wHdA(wd(4), 0.3), 4.1);
  /* field stones, few and large, each a little deeper in shade */
  for (let cx = floor(x0 / 17) - 1; cx <= floor(x1 / 17) + 1; cx++) for (let cy = 0; cy < 4; cy++) { const h = hash(cx, cy + 40); if (h > 0.5 - cy * 0.07) continue; const sx = cx * 17 + 3 + hash(cx, cy + 41) * 10, sy = GY + 10.5 + cy * 10.6 + sin(sx * 0.011 + 1.3 + cy) * 2.2 + hash(cx, cy + 42) * 2.4, rx = 2.6 + h * 9.5, ry = rx * (0.42 + hash(cx, cy + 43) * 0.14), a = (hash(cx, cy + 44) - 0.5) * 0.3, P = new Path2D(), dp = cy / 4;
    X.save(); X.translate(sx, sy); X.rotate(a); wHdBlob(P, [[-rx, ry * 0.2], [-rx * 0.7, -ry * 0.8], [rx * 0.1, -ry], [rx * 0.9, -ry * 0.5], [rx, ry * 0.3], [rx * 0.4, ry], [-rx * 0.5, ry * 0.9]], 0.75);
    X.fillStyle = 'rgba(2,4,4,0.4)'; X.beginPath(); X.ellipse(0.6, ry * 0.7, rx * 1.05, ry * 0.7, 0, 0, 6.2832); X.fill(); X.fillStyle = wMix(st(4), wd(2), 0.1 + dp * 0.5); X.fill(P); X.save(); X.clip(P); X.fillStyle = wMix(st(2), '#030504', 0.1 + dp * 0.3); X.beginPath(); X.ellipse(rx * 0.2, ry * 1.1, rx * 1.3, ry * 1.1, 0, 0, 6.2832); X.fill(); X.fillStyle = wMix(wMix(st(5), RIM, 0.4), wd(3), dp * 0.6); X.beginPath(); X.ellipse(-rx * 0.15, -ry * 1.02, rx * 0.8, ry * 0.42, -0.1, 0, 6.2832); X.fill(); X.restore(); X.restore(); }
  /* roots let down from the turf */
  for (let k = 0; k < L / 64; k++) { const x = 16 + floor(hash(k, 83) * (L - 32)); if (x < x0 - 10 || x > x1 + 10) continue; const len = 10 + floor(hash(k, 84) * 22), pts = []; let px = x; for (let t = 0; t <= len; t += 4) { pts.push([px, GY + 3 + t, max(0.5, 2.2 * (1 - t / len))]); px += (hash(k, t + 85) - 0.5) * 3.4; }
    const P = wHdLimb(new Path2D(), pts); if (len > 14) { const m = pts[2], sd = k & 1 ? 1 : -1; wHdLimb(P, [[m[0], m[1], 1.1], [m[0] + sd * 3.6, m[1] + 2.4, 0.8], [m[0] + sd * 7, m[1] + 4.2, 0.4]]); } X.fillStyle = wd(1); X.fill(P); X.save(); X.clip(P); X.translate(-0.5, 0); X.strokeStyle = wHdA(wd(5), 0.55); X.lineWidth = 0.5; X.stroke(P); X.restore(); }
  /* a few bones half out of the soil */
  for (let k = 0; k < L / 150; k++) { const x = 30 + floor(hash(k, 86) * (L - 70)), y = GY + 16 + floor(hash(k, 87) * 22); if (x < x0 - 20 || x > x1 + 20) continue; if (hash(k, 88) < 0.4) { X.save(); X.beginPath(); X.rect(x - 6, y - 6, 14, 9.6); X.clip(); wHdSkull(X, x + 1, y, 3.4, k & 1 ? 1 : -1, 1); X.restore(); } else wHdBone(X, x, y + (k & 1), x + 11, y - (k & 1) + 1, 1.2, 2); }
  X.fillStyle = wHdLg(X, 0, GY + 34, 0, B, [0, 'rgba(2,4,4,0)', 1, 'rgba(2,4,4,0.45)']); X.fillRect(x0, GY + 30, x1 - x0, B - GY - 30);
  /* the sod: a dark turf with a ragged underside, and on top of it the lip the fighters stand on */
  { const P = new Path2D(); P.moveTo(x0, GY - 0.4); P.lineTo(x1, GY - 0.4); for (let x = x1; x >= x0 - 4; x -= 4) { const xi = round(x / 4) * 4; P.lineTo(xi, GY + 5.4 + hash(xi, 1621) * 3 + (hash(xi, 1622) < 0.16 ? 3 : 0)); } P.closePath();
    X.fillStyle = wHdLg(X, 0, GY, 0, GY + 9, [0, ms(3), 0.4, wMix(ms(2), er(3), 0.4), 1, wMix(ms(1), er(2), 0.6)]); X.fill(P);
    X.fillStyle = 'rgba(2,5,4,0.45)'; X.save(); X.translate(0, 1.6); const Q = new Path2D(); Q.rect(x0 - 4, GY + 2, x1 - x0 + 8, 16); Q.addPath(P); X.clip(Q, 'evenodd'); X.fillRect(x0, GY + 2, x1 - x0, 13); X.restore();
    X.fillStyle = wMix(ms(5), RIM, 0.5); X.fillRect(x0, GY - 0.4, x1 - x0, 1.2); X.fillStyle = ms(4); X.fillRect(x0, GY + 0.8, x1 - x0, 0.9); X.fillStyle = ms(3); X.fillRect(x0, GY + 1.7, x1 - x0, 0.9); X.fillStyle = wHdA(ms(1), 0.6); X.fillRect(x0, GY + 2.6, x1 - x0, 0.6); }
  /* flat stones set in the lip, and old blood over its edge */
  for (let k = 0; k < L / 130; k++) { const x = 70 + floor(hash(k, 85) * (L - 180)), w = 9 + floor(hash(k, 86) * 14); if (x + w < x0 || x > x1) continue; const P = new Path2D(); wHdRR(P, x, GY - 0.6, w, 2.6, 1); wHdToon(X, P, st(3), wMix(st(5), RIM, 0.4), st(1), 0.5, 0.7); }
  const bl = wHdM(MBLO); for (let x = 6; x < L - 6; x += 14 + floor(hash(x, 150) * 40)) { if (x < x0 - 6 || x > x1 + 6) continue; const h = hash(x, 151), ln = 1 + h * h * 3, w2 = h > 0.7 ? 2 : 1.2; X.fillStyle = wHdA(bl(3), 0.9); X.beginPath(); X.moveTo(x - 1.6, GY - 0.4); X.lineTo(x + w2 + 1.4, GY - 0.4); X.quadraticCurveTo(x + w2 + 0.6, GY + 0.8, x + w2, GY + 1 + ln); X.arc(x + w2 / 2, GY + 1 + ln, w2 / 2, 0, PI); X.quadraticCurveTo(x - 0.6, GY + 0.8, x - 1.6, GY - 0.4); X.fill(); if (h > 0.85) { X.fillStyle = wHdA(bl(2), 0.8); X.beginPath(); X.ellipse(x + 1, GY + 0.4, 5, 0.9, 0, 0, 6.2832); X.fill(); } } }
function wHdPool(X, x, w) { const bl = wHdM(MBLO); X.fillStyle = wHdA(bl(2), 0.92); X.beginPath(); X.ellipse(x, GY + 0.5, w / 2, 1.1, 0, 0, 6.2832); X.fill(); X.fillStyle = wHdA(bl(4), 0.8); X.beginPath(); X.ellipse(x - w * 0.14, GY + 0.2, w * 0.16, 0.36, 0, 0, 6.2832); X.fill(); X.fillStyle = wHdA(bl(2), 0.9); for (let k = 0; k < w / 5; k++) { const px = x - w / 2 + 1 + hash(x, k) * (w - 2), ln = 1 + hash(k, x) * 3; X.fillRect(px, GY + 0.8, 0.8, ln); } }

/* ---------- the loose things that can be broken: whole, struck, and what is left of them ---------- */
function wHdRubble(X, mat, wd, hh, n, sd) { const m = wHdM(mat); for (let k = 0; k < n; k++) { const u = (k + 0.5) / n - 0.5, x = u * wd * 0.9 + (hash(k, sd) - 0.5) * 3, rx = wd / n * (0.55 + hash(k, sd + 1) * 0.5), ry = hh * (0.35 + hash(k, sd + 2) * 0.65) * (1 - abs(u) * 0.9), a = (hash(k, sd + 3) - 0.5) * 0.7, P = new Path2D(); X.save(); X.translate(x, 0); X.rotate(a * 0.3);
    P.moveTo(-rx, 0.5); P.lineTo(-rx * 0.8, -ry * 0.6); P.lineTo(-rx * 0.1, -ry); P.lineTo(rx * 0.7, -ry * 0.7); P.lineTo(rx, 0.5); P.closePath(); wHdToon(X, P, m(k % 2 ? 3 : 2), m(5), m(1), 0.5, 0.8, 1); X.restore(); } }
const WHD_PROPA = {}; const WHD_PROP = {
  urn: { w: 18, h: 21, a(X) { const st = wHdM(MSTONE), P = new Path2D(); P.ellipse(0, -9, 5.8, 6.2, 0, 0, 6.2832); wHdRR(P, -2.6, -16.6, 5.2, 3, 0.4); wHdRR(P, -3.8, -18.2, 7.6, 1.8, 0.6); wHdRR(P, -3.6, -3, 7.2, 3.2, 0.7);
      X.save(); X.lineCap = 'round'; for (const s of [-1, 1]) { X.strokeStyle = '#05090a'; X.lineWidth = 1.9; X.beginPath(); X.moveTo(s * 3, -15.6); X.quadraticCurveTo(s * 7.6, -15, s * 5.6, -10.4); X.stroke(); X.strokeStyle = st(s < 0 ? 4 : 2); X.lineWidth = 0.9; X.stroke(); } X.restore();
      wHdToon(X, P, st(3), st(5), st(1), 0.8, 1.5, 1); X.save(); X.clip(P); X.fillStyle = WCT[MGOLDM + 3]; X.fillRect(-7, -10.4, 14, 1.3); X.fillStyle = WCT[MGOLDM + 5]; X.fillRect(-1, -10.4, 3.4, 0.6); X.fillStyle = wHdA(st(0), 0.7); X.fillRect(-7, -9.1, 14, 0.6); X.restore(); },
    d(X) { wHdRubble(X, MSTONE, 12, 5.4, 4, 21); X.fillStyle = WCT[MGOLDM + 4]; X.fillRect(-3, -1.4, 1.4, 0.8); X.fillRect(4, -1, 1, 0.7); } },
  coffin: { w: 22, h: 42, a(X) { const wd = wHdM(MWOOD), ir = wHdM(MIRON), P = new Path2D(); P.moveTo(-4.2, -39); P.lineTo(4.2, -39); P.lineTo(7.2, -30); P.lineTo(4.8, 0.4); P.lineTo(-4.8, 0.4); P.lineTo(-7.2, -30); P.closePath();
      wHdBone(X, 6.6, -21, 9, -17.4, 0.9, 3); wHdToon(X, P, wd(3), wd(5), wd(1), 0.8, 1.6, 1); X.save(); X.clip(P);
      X.strokeStyle = wHdA(wd(0), 0.7); X.lineWidth = 0.6; X.beginPath(); for (const x of [-2.2, 2.2]) { X.moveTo(x, -39); X.lineTo(x * 1.1, 0); } X.stroke();
      for (const y of [-33.4, -17, -7.4]) { X.fillStyle = ir(2); X.fillRect(-8, y, 16, 1.6); X.fillStyle = ir(4); X.fillRect(-8, y, 9, 0.5); }
      X.fillStyle = WCT[MGOLDM + 3]; X.fillRect(-1, -30.4, 2, 12.4); X.fillRect(-4, -26.6, 8, 2); X.fillStyle = WCT[MGOLDM + 5]; X.fillRect(-1, -30.4, 0.7, 12.4); X.fillRect(-4, -26.6, 8, 0.6); X.restore();
      X.fillStyle = '#05090a'; X.fillRect(-1.8, -11.6, 3.6, 3.6); X.fillStyle = WCT[MGOLDM + 4]; X.fillRect(-0.9, -10.7, 1.8, 1.8); },
    d(X) { const wd = wHdM(MWOOD); for (const [x, a, l] of [[-6, -0.5, 9], [-1, 0.25, 8], [4, -0.2, 7], [7, 0.6, 6]]) { X.save(); X.translate(x, 0); X.rotate(a); const P = new Path2D(); P.moveTo(-1, 0.5); P.lineTo(-0.9, -l); P.lineTo(0.2, -l - 1.5); P.lineTo(1, -l + 0.6); P.lineTo(1, 0.5); P.closePath(); wHdToon(X, P, wd(3), wd(5), wd(1), 0.4, 0.6, 1); X.restore(); }
      const B = new Path2D(); wHdRR(B, -9, -1.6, 18, 2.2, 0.6); wHdToon(X, B, wd(2), wd(4), wd(1), 0.4, 0.6, 1); wHdBone(X, -5, -3, 3.4, -4.4, 1.1, 3); wHdSkull(X, 2.4, -6.4, 2.9); } },
  statue: { w: 34, h: 58, base(X) { const st = wHdM(MSTONE), P = new Path2D(); wHdRR(P, -11, -11.4, 22, 9.4, 0.8); wHdRR(P, -12.4, -3.4, 24.8, 3.8, 0.7); wHdToon(X, P, st(3), st(5), st(1), 0.8, 1.6, 1); X.fillStyle = st(0); X.fillRect(-5, -9.2, 10, 4); X.fillStyle = WCT[MGOLDM + 3]; X.fillRect(-4, -8.2, 8, 1); X.fillStyle = WCT[MGOLDM + 5]; X.fillRect(2.4, -8.2, 1.6, 1); },
    a(X) { const st = wHdM(MSTONE), RIM = T.rim;
      /* wings folded behind, three rows of feathers each */
      for (const s of [-1, 1]) { const Wg = new Path2D(); Wg.moveTo(s * 2.5, -47); Wg.bezierCurveTo(s * 9, -54, s * 13.4, -46, s * 11.4, -38); Wg.lineTo(s * 12.4, -32); Wg.lineTo(s * 9.6, -34); Wg.lineTo(s * 9.8, -27); Wg.lineTo(s * 7, -30); Wg.lineTo(s * 6.4, -24.4); Wg.lineTo(s * 3, -30); Wg.closePath(); wHdToon(X, Wg, st(s < 0 ? 3 : 2), st(5), st(1), 0.7, 1.1, 1);
        X.save(); X.clip(Wg); X.strokeStyle = wHdA(st(0), 0.65); X.lineWidth = 0.6; X.beginPath(); for (const q of [0.4, 0.62, 0.84]) { X.moveTo(s * 3, -47 + q * 16); X.quadraticCurveTo(s * 8, -50 + q * 20, s * 12.6, -42 + q * 14); } X.stroke(); X.restore(); }
      /* the robed figure, head bowed in its hood, hands on the hilt of a sword set point down */
      const B = new Path2D(); wHdBlob(B, [[-3.6, -44.6], [0, -45.6], [3.6, -44.6], [5.6, -38], [6.2, -24], [7.4, -11], [-7.4, -11], [-6.2, -24], [-5.6, -38]], 0.5); wHdToon(X, B, st(3), wMix(st(5), RIM, 0.4), st(1), 1, 2.2, 1);
      X.save(); X.clip(B); X.strokeStyle = wHdA(st(0), 0.6); X.lineWidth = 0.7; X.beginPath(); for (const [x0, x1] of [[-3.4, -5], [3.4, 5], [-1.6, -2.4], [1.8, 2.6]]) { X.moveTo(x0, -30); X.quadraticCurveTo(x0 * 1.1, -20, x1, -11); } X.stroke(); X.restore();
      const Hd = new Path2D(); Hd.moveTo(-3.6, -44); Hd.quadraticCurveTo(-4.4, -51.4, 0, -52.2); Hd.quadraticCurveTo(4.4, -51.4, 3.6, -44); Hd.closePath(); wHdToon(X, Hd, st(3), wMix(st(5), RIM, 0.4), st(1), 0.8, 1.2, 1); X.fillStyle = st(0); X.beginPath(); X.ellipse(0.2, -47.2, 2, 2.5, 0, 0, 6.2832); X.fill(); X.fillStyle = st(2); X.beginPath(); X.ellipse(0.2, -46.4, 1.3, 1.6, 0, 0, 6.2832); X.fill();
      const Sw = new Path2D(); wHdRR(Sw, -0.8, -36, 1.6, 25, 0.3); wHdRR(Sw, -3.4, -36.8, 6.8, 1.5, 0.4); wHdRR(Sw, -0.7, -40.4, 1.4, 3.8, 0.4); wHdToon(X, Sw, st(4), st(5), st(1), 0.3, 0.4, 1);
      const Ar = new Path2D(); wHdBlob(Ar, [[-5.4, -41], [-3.6, -42], [-0.8, -37.4], [0.8, -37.4], [3.6, -42], [5.4, -41], [2.4, -34.4], [-2.4, -34.4]], 0.4); wHdToon(X, Ar, st(4), st(5), st(1), 0.5, 0.7, 1);
      this.base(X); },
    d(X) { this.base(X); X.save(); X.translate(0, -11); wHdRubble(X, MSTONE, 14, 9, 4, 31); X.restore(); X.save(); X.translate(-10, 0); wHdRubble(X, MSTONE, 6, 3, 2, 33); X.restore(); } },
  pillar: { w: 28, h: 106, base(X) { const st = wHdM(MSTONE), P = new Path2D(); wHdRR(P, -8, -10.4, 16, 2.6, 0.6); wHdRR(P, -10, -8.2, 20, 6.4, 0.7); wHdRR(P, -11.2, -2, 22.4, 2.4, 0.6); wHdToon(X, P, st(3), st(5), st(1), 0.8, 1.5, 1); },
    a(X) { const st = wHdM(MSTONE), RIM = T.rim, Sh = new Path2D(); Sh.rect(-6, -95, 12, 85.4); X.strokeStyle = '#04080a'; X.lineWidth = 1.2; X.stroke(Sh); X.fillStyle = wHdLg(X, -6, 0, 6, 0, [0, wMix(st(5), RIM, 0.3), 0.14, st(4), 0.4, st(3), 0.75, st(2), 1, st(1)]); X.fill(Sh);
      X.strokeStyle = wHdA(st(0), 0.5); X.lineWidth = 0.6; X.beginPath(); for (const x of [-3.4, -0.6, 2.4]) { X.moveTo(x, -93); X.lineTo(x, -11); } X.stroke(); X.strokeStyle = wHdA(st(5), 0.3); X.beginPath(); for (const x of [-2.7, 0.1]) { X.moveTo(x, -93); X.lineTo(x, -11); } X.stroke();
      const Bd = new Path2D(); for (const y of [-66, -38]) wHdRR(Bd, -7.2, y, 14.4, 3.2, 0.6); wHdToon(X, Bd, st(3), st(5), st(1), 0.6, 1, 1);
      const Cp = new Path2D(); wHdRR(Cp, -8.4, -97, 16.8, 2.6, 0.5); wHdRR(Cp, -10.4, -102, 20.8, 5.4, 0.7); wHdRR(Cp, -11.4, -104, 22.8, 2.4, 0.6); wHdToon(X, Cp, st(3), st(5), st(1), 0.8, 1.4, 1); X.fillStyle = st(0); X.fillRect(-3.2, -100.4, 6.4, 2.2); X.fillStyle = WCT[MGOLDM + 3]; X.fillRect(-2.2, -100, 4.4, 1); this.base(X); },
    d(X) { const st = wHdM(MSTONE), P = new Path2D(); P.moveTo(-6, -10); P.lineTo(-6, -22); P.lineTo(-3.4, -27); P.lineTo(-1, -21.6); P.lineTo(1.6, -29); P.lineTo(4, -23); P.lineTo(6, -25.4); P.lineTo(6, -10); P.closePath(); wHdToon(X, P, st(3), st(5), st(1), 0.8, 1.6, 1); this.base(X); X.save(); X.translate(9, 0); wHdRubble(X, MSTONE, 7, 4, 2, 41); X.restore(); } },
  crate: { w: 28, h: 22, box(X, dm) { const wd = wHdM(MWOOD), ir = wHdM(MIRON), P = new Path2D(); wHdRR(P, -10, -17.6, 20, 18, 0.7); wHdToon(X, P, wd(3), wd(5), wd(1), 0.7, 1.4, 1); X.save(); X.clip(P);
      X.strokeStyle = wHdA(wd(0), 0.7); X.lineWidth = 0.6; X.beginPath(); for (const x of [-5, 0, 5]) { X.moveTo(x, -14.4); X.lineTo(x, -3.4); } X.stroke();
      X.lineCap = 'butt'; X.strokeStyle = wd(1); X.lineWidth = 3; X.beginPath(); X.moveTo(-8.4, -13.6); X.lineTo(8.4, -4.4); X.stroke(); X.strokeStyle = wd(4); X.lineWidth = 1.7; X.stroke();
      for (const y of [-17.6, -3.4]) { X.fillStyle = wd(4); X.fillRect(-10, y, 20, 3.2); X.fillStyle = wd(5); X.fillRect(-10, y, 20, 0.6); X.fillStyle = wd(1); X.fillRect(-10, y + 2.6, 20, 0.6); }
      if (dm) { X.fillStyle = '#04080a'; X.beginPath(); X.moveTo(1.6, -18); X.lineTo(11, -18); X.lineTo(11, -8.4); X.lineTo(6.4, -10.6); X.lineTo(5, -7.4); X.lineTo(2.6, -11); X.closePath(); X.fill(); X.strokeStyle = wd(5); X.lineWidth = 0.6; X.beginPath(); X.moveTo(1.6, -18); X.lineTo(2.6, -11); X.lineTo(5, -7.4); X.moveTo(-5.4, -10); X.lineTo(-3.6, -2); X.stroke(); }
      X.restore(); for (const [x, y] of dm ? [[-10.4, -18], [-10.4, -3.2], [7.6, -3.2]] : [[-10.4, -18], [7.6, -18], [-10.4, -3.2], [7.6, -3.2]]) { const C = new Path2D(); wHdRR(C, x, y, 2.8, 2.8, 0.4); wHdToon(X, C, ir(3), ir(5), ir(1), 0.4, 0.5, 1); } },
    a(X) { this.box(X, 0); }, m(X) { this.box(X, 1); },
    d(X) { const wd = wHdM(MWOOD); for (const [x, a, l, t] of [[-10, 0, 15, 3], [4, 0, 8, 2], [-2, -0.34, 13, 3]]) { X.save(); X.translate(x, -0.2); X.rotate(a); const P = new Path2D(); wHdRR(P, 0, -2, l, 2.2, 0.4); wHdToon(X, P, wd(t), wd(5), wd(1), 0.4, 0.6, 1); X.restore(); } const ir = wHdM(MIRON), C = new Path2D(); wHdRR(C, -8.4, -4.6, 2.8, 2.8, 0.4); wHdToon(X, C, ir(3), ir(5), ir(1), 0.4, 0.5, 1); } },
  barrel: { w: 22, h: 26, body(X, dm) { const wd = wHdM(MWOOD), ir = wHdM(MIRON), P = new Path2D(); P.moveTo(-5.4, -22); P.lineTo(5.4, -22); P.quadraticCurveTo(9.4, -11, 5.8, 0.4); P.lineTo(-5.8, 0.4); P.quadraticCurveTo(-9.4, -11, -5.4, -22); P.closePath(); wHdToon(X, P, wd(3), wd(5), wd(1), 0.8, 1.6, 1); X.save(); X.clip(P);
      X.strokeStyle = wHdA(wd(0), 0.6); X.lineWidth = 0.6; X.beginPath(); for (const x of [-3.4, 0, 3.4]) { X.moveTo(x, -22); X.quadraticCurveTo(x * 1.5, -11, x, 0); } X.stroke(); for (const y of [-19, -5.4]) { X.fillStyle = ir(2); X.fillRect(-9, y, 18, 2.2); X.fillStyle = ir(4); X.fillRect(-9, y, 8, 0.6); }
      if (dm) { X.fillStyle = '#04080a'; X.beginPath(); X.moveTo(0, -17); X.lineTo(5, -18); X.lineTo(6.4, -8); X.lineTo(2.4, -10); X.lineTo(0.6, -6.4); X.closePath(); X.fill(); X.strokeStyle = wd(5); X.lineWidth = 0.6; X.beginPath(); X.moveTo(0, -17); X.lineTo(0.6, -6.4); X.stroke(); } X.restore(); },
    a(X) { this.body(X, 0); }, m(X) { this.body(X, 1); }, d(X) { const wd = wHdM(MWOOD), ir = wHdM(MIRON); for (let k = 0; k < 6; k++) { X.save(); X.translate(-9 + k * 3.4, 0); X.rotate(-0.5 + (k % 3) * 0.3); const P = new Path2D(); wHdRR(P, -0.9, -6 - (k % 2) * 2, 1.8, 6.4 + (k % 2) * 2, 0.4); wHdToon(X, P, wd(2 + k % 3), wd(5), wd(1), 0.3, 0.5, 1); X.restore(); } X.strokeStyle = '#05090b'; X.lineWidth = 1.6; X.beginPath(); X.ellipse(6, -2.6, 5, 2.3, 0, 0, 6.2832); X.stroke(); X.strokeStyle = ir(3); X.lineWidth = 0.8; X.stroke(); } },
  bones: { w: 30, h: 17, a(X) { wHdBone(X, -11, -1.4, -1, -3); wHdBone(X, -4, -1, 9, -2.4, 1.2, 2); wHdBone(X, 2, -6, 10, -2); wHdBone(X, -9, -5, 0, -6.4, 1.1, 2); wHdSkull(X, -5, -8.4, 3.1); wHdSkull(X, 3, -5.6, 2.8, -1); wHdSkull(X, -10, -3.6, 2.6, 1, 1); },
    m(X) { wHdBone(X, -9, -1.4, 1, -2.6); wHdBone(X, -2, -1, 9, -2, 1.2, 2); wHdBone(X, 0, -5, 7, -2); wHdSkull(X, 1, -4.6, 2.8, -1); }, d(X) { wHdBone(X, -7, -1.2, 2, -2); wHdBone(X, 1, -1, 9, -1.6, 1.1, 2); } },
  grave: { w: 26, h: 29, a(X) { X.translate(0, -GY - 1.5 + 0.4); wHdGrave(X, 0, 0, 13, 24.6, 0, 7); }, m(X) { X.save(); X.translate(0, -GY - 1.5 + 0.4); wHdGrave(X, 0, 4, 13, 26, 0, 7); X.restore(); X.save(); X.translate(8.6, 0); wHdRubble(X, MSTONE, 6, 4, 2, 51); X.restore(); },
    d(X) { const st = wHdM(MSTONE), P = new Path2D(); P.moveTo(-6.5, 0.4); P.lineTo(-6.5, -4.4); P.lineTo(-3.4, -6.4); P.lineTo(-0.6, -3.6); P.lineTo(2.4, -5.6); P.lineTo(6.5, -3); P.lineTo(6.5, 0.4); P.closePath(); wHdToon(X, P, st(3), st(5), st(1), 0.7, 1.2, 1); X.save(); X.translate(-10, 0); wHdRubble(X, MSTONE, 5, 3, 2, 53); X.restore(); X.save(); X.translate(9.4, 0); wHdRubble(X, MSTONE, 6, 3.6, 2, 55); X.restore(); } } };
function wHdProp(p, cx) { const D = (WHD_PROPA[T.key] && WHD_PROPA[T.key][p.type]) || WHD_PROP[p.type]; if (!D) return false; if (WHDA[T.key] && WHDA[T.key].prop && !WHDS.pg) { WHDS.pg = 1; try { if (WHDA[T.key].prop(p, cx)) return true; } finally { WHDS.pg = 0; } } const hurt = !p.dead && p.hp < p.max, st = p.dead ? 'd' : hurt && D.m ? 'm' : 'a', sp = wHdSpr('pr_' + p.type + st, D.w, D.h + 2, X => { X.translate(D.w / 2, D.h); D[st](X); });
  const X = p.x - cx + (p.sh > 0 ? sin(time * 70) * 1.4 : 0); if (X < -40 || X > W + 40) return true; g.drawImage(sp.c, round((X - D.w / 2) * WHDS.s) / WHDS.s, GY + 1 - D.h, sp.w, sp.h); return true; }
/* a rat: a low body, a round ear, a tail that whips as it runs */
function wHdRat(X, d, mv, ph) { const rg = wHdM(MRAG); g.save(); g.translate(X, GY); g.scale(d, 1); const bob = mv ? sin(time * 28 + ph) * 0.4 : 0;
  g.strokeStyle = rg(4); g.lineWidth = 0.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-4.4, -1.6); g.quadraticCurveTo(-8, -2 + sin(time * 14 + ph) * (mv ? 1.4 : 0.5), -10.6, -1 + sin(time * 14 + ph + 1) * (mv ? 1.2 : 0.4)); g.stroke();
  g.fillStyle = '#0a0d0c'; g.beginPath(); g.ellipse(-0.4, -2.3 + bob, 4.6, 2.5, 0, 0, 6.2832); g.ellipse(3.6, -2 + bob, 2.4, 1.7, 0.2, 0, 6.2832); g.fill();
  g.fillStyle = rg(2); g.beginPath(); g.ellipse(-0.6, -2.5 + bob, 4, 2, 0, 0, 6.2832); g.ellipse(3.6, -2.1 + bob, 2, 1.3, 0.2, 0, 6.2832); g.fill(); g.fillStyle = rg(3); g.beginPath(); g.ellipse(-1, -3.3 + bob, 2.8, 0.8, 0, 0, 6.2832); g.fill();
  g.fillStyle = rg(4); g.beginPath(); g.arc(2.6, -3.6 + bob, 0.9, 0, 6.2832); g.fill(); g.fillStyle = '#e0c8a0'; g.fillRect(4.4, -2.6 + bob, 0.5, 0.5); g.fillStyle = WCT[MFLESH + 3]; g.fillRect(5.6, -1.9 + bob, 0.6, 0.5);
  if (mv) { g.fillStyle = '#0a0d0c'; const q = floor(time * 14) & 1; g.fillRect(q ? -3 : -2, -0.6, 1, 0.8); g.fillRect(q ? 2 : 3, -0.6, 1, 0.8); } g.restore(); }
/* what a breaking blow leaves: cracks in the lip of the ground, chips that fly and come to rest, a puff of dust */
function wHdBrk(cx) { wHdParts(cx); const A0 = WF.amb, S = WHDS; if (S.nf > 0.01) { g.fillStyle = 'rgba(0,0,0,' + (0.15 * S.nf).toFixed(3) + ')'; g.fillRect(0, -VY, W, GY + VY); } if (A0) { A0.nfK = S.nf; A0.nfT = time; }
  const B = WF.brk; if (!B || B.k !== T.key) return;
  if (!B.hdm) { B.hdm = new Map(); for (const m in B.chips) for (const s of B.chips[m]) B.hdm.set(s, +m); }
  for (const c of B.crk) { const X = c.x - cx; if (X < -40 || X > W + 40) continue; const k = min(1, c.t / 0.12) * c.w * (c.t > 13 ? 14 - c.t : 1), hw = 28 * k; if (hw < 1) continue; g.save(); g.beginPath(); g.rect(X - hw, GY, hw * 2, 12); g.clip(); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [col, lw, oy] of [['#020403', 0.9, 0], ['rgba(140,170,140,0.35)', 0.4, 0.6]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (const sg of [-1, 1]) { let px = X, py = GY + 1.6 + oy; g.moveTo(px, py); for (let i = 1; i <= 7; i++) { px += sg * (3 + hash(c.v * 9 + i, sg + 2) * 2.6); py = GY + 2 + oy + hash(i, c.v * 5 + sg + 7) * 5.4 * (i / 7 + 0.3); g.lineTo(px, py); if (i % 3 === 1) { g.lineTo(px + sg * 1.6, py + 2.6); g.moveTo(px, py); } } g.moveTo(X, GY + 1.6 + oy); g.lineTo(X + (c.fl ? 1.4 : -1.4), GY + 7 + oy); } g.stroke(); } g.restore(); }
  for (const d of B.deb) { const X = d.x - cx; if (X < -10 || X > W + 10) continue; const s = d.s[0] || d.s, m = B.hdm.get(d.s), mt = m === undefined ? MSTONE : m, sz = max(1.2, (s.width || 4) * 0.5), al = d.r && d.t > 8 ? clamp(1 - (d.t - 8), 0, 1) : 1; if (al <= 0) continue; const a = d.r ? d.ph * 0.8 : d.t * 9 + d.ph;
    g.save(); g.globalAlpha = al; g.translate(X, d.y - sz * 0.6); g.rotate(a); g.fillStyle = '#04080a'; g.beginPath(); g.moveTo(-sz - 0.4, sz * 0.5 + 0.4); g.lineTo(-sz * 0.4 - 0.2, -sz * 0.7 - 0.4); g.lineTo(sz + 0.4, -sz * 0.3 - 0.3); g.lineTo(sz * 0.6 + 0.3, sz * 0.7 + 0.4); g.closePath(); g.fill();
    g.fillStyle = WCT[mt + 3]; g.beginPath(); g.moveTo(-sz, sz * 0.5); g.lineTo(-sz * 0.4, -sz * 0.7); g.lineTo(sz, -sz * 0.3); g.lineTo(sz * 0.6, sz * 0.7); g.closePath(); g.fill(); g.fillStyle = WCT[mt + 5]; g.beginPath(); g.moveTo(-sz, sz * 0.5); g.lineTo(-sz * 0.4, -sz * 0.7); g.lineTo(sz * 0.2, -sz * 0.5); g.lineTo(-sz * 0.5, sz * 0.3); g.closePath(); g.fill(); g.restore(); }
  for (const q of B.pf) { const X = q.x - cx, u = clamp(q.t / 0.45, 0, 1); for (let k = 0; k < 4; k++) { const ox = (k - 1.5) * 7 * (0.5 + u), r = 4 + u * (9 + k * 2); g.fillStyle = 'rgba(132,150,136,' + ((1 - u) * 0.32).toFixed(3) + ')'; g.beginPath(); g.ellipse(X + ox, GY - 3 - u * (5 + k * 2), r, r * 0.7, 0, 0, 6.2832); g.fill(); } } }

/* ---------- the list of things in the playfield (built once per act and scale), and the sections they are baked into ---------- */
function wHdItems() { const I = [], F = WF, D = F.whd, add = (x0, x1, f) => I.push({ x0, x1, f }), S = WHDS, cd = S.cand = [];
  const lightAt = x => T.lights.some(l => abs(l[0] - x) < 26), res = x => D.RES.some(r => x > r[0] && x < r[1]), wallAt = (x, y) => x >= 2 && x < L - 2 && topEdge[floor(x)] <= y && topEdge[floor(x) - 2] <= y && topEdge[floor(x) + 2] <= y;
  const cand = (x, yb, h) => { cd.push({ x: x + 0.9, y: yb - h - 1, p: hash(x, yb) * 6, s: 1 }); return [x, yb, h]; };
  add(0, L, (X, xa, xb) => wHdWall(X, xa, xb));
  for (const hx of D.HOLES) add(hx - 16, hx + 16, X => wHdHole(X, hx));
  for (const px of D.PILS) if (px >= 16 && px < L - 16 && topEdge[px] < 44) add(px - 18, px + 18, X => wHdPillar(X, px));
  add(0, L, (X, xa, xb) => { wHdWallTop(X, xa, xb); wHdStreaks(X, xa, xb); });
  add(L - 80, L, X => wHdGate(X));
  /* on the wall */
  for (const s of D.slots) { const x = s.x, k = s.kind; if (abs(x - 200) < 30) continue;
    if (k === 'sconce') add(x - 8, x + 8, X => wHdSconce(X, x));
    else if (k === 'niche') { const v = s.n % 3, cs = v === 0 ? [cand(x + 12, 168, 5), cand(x - 13, 168, 3)] : v === 1 ? [cand(x - 13, 168, 4), cand(x + 12, 168, 6)] : []; add(x - 18, x + 18, X => { wHdNiche(X, x, s.n); for (const c of cs) wHdCandle(X, c[0], c[1], c[2]); }); }
    else if (k === 'cage' || k === 'chain') { const y0 = max(0, topEdge[x] + 2); if (y0 > 0) add(x - 12, x + 8, X => wHdBracket(X, x, y0)); }
    else if (k === 'web') add(x - 40, x + 40, X => { wHdWeb(X, x - 14, 136, 1, 22); wHdWeb(X, x + 14, 136, -1, 18); }); }
  for (const px of D.PILS) if (px >= 30 && px <= L - 60 && topEdge[px] <= 40) for (const sg of [-1, 1]) if (wallAt(px + sg * 26, 60) && hash(px, sg + 3) < 0.7) add(px - 40, px + 40, X => wHdWeb(X, px + sg * 11, 59, sg, 19));
  /* the set pieces */
  add(1040, 1200, X => wHdAqueduct(X)); add(700, 850, X => wHdHead(X)); add(290, 580, X => wHdBigTree(X)); add(1360, 1420, X => wHdWheel(X));
  for (const s of D.slots) { const x = s.x, k = s.kind; if (abs(x - 200) < 30) continue;
    if (k === 'post') add(x - 8, x + 14, X => wHdPost(X, x));
    else if (k === 'gibbet') { const d = s.n % 2 ? 1 : -1; add(x - 24, x + 24, X => wHdGibbet(X, x, d)); }
    else if (k === 'impale') add(x - 14, x + 14, X => wHdImpale(X, x, s.n));
    else if (k === 'cairn') { const cs = [cand(x - 11, GY, 4), cand(x + 9, GY, 3)]; add(x - 16, x + 16, X => { wHdCairn(X, x); for (const c of cs) wHdCandle(X, c[0], c[1], c[2]); }); } }
  add(840, 890, X => wHdNotePost(X));
  /* graves, bones, candles left burning, the fire bowls */
  for (let k = 0; k < L / 95; k++) { const x = 80 + floor(hash(k, 90) * (L - 200)), w = 9 + floor(hash(k, 91) * 6), h = 14 + floor(hash(k, 92) * 20), kind = floor(hash(k, 94) * 5), ln = (hash(k, 93) - 0.5) * 0.3; if (lightAt(x) || res(x)) continue; add(x - 16, x + 16, X => wHdGrave(X, x, kind, w, kind === 4 ? h * 0.8 | 0 : h, ln, k * 13)); }
  for (let k = 0; k < L / 100; k++) { const x = 60 + floor(hash(k, 80) * (L - 120)); if (!lightAt(x) && !res(x)) add(x - 18, x + 18, X => wHdBonePile(X, x, floor(hash(x, 1) * 16))); }
  for (let x = 150; x < L - 130; x += 120 + floor(hash(x, 14) * 90)) { if (lightAt(x) || res(x) || D.slots.some(s => abs(s.x - x) < 26 && (s.kind === 'impale' || s.kind === 'sarc' || s.kind === 'cairn'))) continue; const n = 3 + floor(hash(x, 15) * 3), cs = []; for (let q = 0; q < n; q++) cs.push(cand(x - 4 + q * 4 + (q % 2), GY, 2 + floor(hash(x, q) * 6))); const x0 = x;
    add(x - 10, x + 30, X => { const wx = wHdM(MWAX), P = new Path2D(); P.ellipse(x0 - 3 + n * 2, GY + 0.2, 4 + n * 2.2, 1, 0, 0, 6.2832); X.fillStyle = wx(2); X.fill(P); X.fillStyle = wx(4); X.beginPath(); X.ellipse(x0 - 3 + n * 1.4, GY - 0.1, 2 + n, 0.45, 0, 0, 6.2832); X.fill(); for (const c of cs) wHdCandle(X, c[0], c[1], c[2]); }); }
  for (const [bx] of T.lights) add(bx - 12, bx + 12, X => wHdBrazier(X, bx));
  add(180, 220, X => wHdMilestone(X));
  add(0, L, (X, xa, xb) => wHdGround(X, xa, xb));
  /* blood under the hanged, flowers of the heath */
  F.cages.forEach((c, k) => { if (c.kind !== 'chain' || c.len > 0) add(c.x - 10, c.x + 10, X => wHdPool(X, c.x, 9 + (k % 4) * 2)); });
  for (const s of D.slots) if (s.kind === 'impale') add(s.x - 10, s.x + 10, X => wHdPool(X, s.x, 15));
  add(1380, 1404, X => wHdPool(X, 1392, 11));
  add(0, L, (X, xa, xb) => { const ms = wHdM(MMOSS), bl = wHdM(MBLO); for (let k = 0; k < L / 24; k++) { const x = floor(hash(k, 70) * L), y = GY - 3 - floor(hash(k, 71) * 4); if (x < xa - 4 || x > xb + 4) continue; X.strokeStyle = ms(2); X.lineWidth = 0.6; X.beginPath(); X.moveTo(x + 0.5, GY); X.quadraticCurveTo(x + 1.2, (GY + y) / 2, x + 0.5, y); X.stroke(); X.fillStyle = bl(3); X.beginPath(); X.ellipse(x - 0.6, y, 1.2, 0.9, -0.4, 0, 6.2832); X.ellipse(x + 1.6, y - 0.1, 1.2, 0.9, 0.4, 0, 6.2832); X.ellipse(x + 0.5, y - 1, 1, 1.1, 0, 0, 6.2832); X.fill(); X.fillStyle = bl(5); X.beginPath(); X.ellipse(x + 0.2, y - 0.9, 0.5, 0.5, 0, 0, 6.2832); X.fill(); X.fillStyle = WCT[MGOLDM + 5]; X.fillRect(x + 0.25, y - 0.25, 0.5, 0.5); } });
  return I; }
function wHdSec(k) { const S = WHDS; let sc = S.sec.get(k); if (!sc) { const s = S.s, c = wHdMk(WHD_SW * s, H * s), X = c.getContext('2d'), xa = k * WHD_SW, xb = xa + WHD_SW; X.setTransform(s, 0, 0, s, -xa * s, VY * s);
    sc = { k, c, X, i: 0, done: false, xa, xb, list: S.items.filter(it => it.x1 > xa - 2 && it.x0 < xb + 2) }; S.sec.set(k, sc);
    if (S.sec.size > WHD_KEEP) { const ck = (camX + W / 2) / WHD_SW - 0.5; let far = null; for (const q of S.sec.values()) if (q !== sc && (!far || abs(q.k - ck) > abs(far.k - ck))) far = q; if (far) { S.sec.delete(far.k); far.c.width = far.c.height = 1; } } }
  return sc; }
function wHdSecStep(sc, tEnd, lim = 99) { while (sc.i < sc.list.length) { const it = sc.list[sc.i++], X = sc.X; X.save(); try { it.f(X, sc.xa, sc.xb); } catch (e) { if (!WHDS.err) { WHDS.err = 1; console.error('whd item:', e); } } X.restore(); if (performance.now() >= tEnd || --lim <= 0) break; } wHdSettle(sc.c); if (sc.i >= sc.list.length) { sc.done = true; sc.X = null; sc.list = null; } }
function wHdHall(cx) { const S = WHDS; for (let k = floor(cx / WHD_SW); k * WHD_SW < cx + W; k++) { if (k < 0 || k * WHD_SW >= L) continue; const sc = S.sec.get(k), sx = k * WHD_SW;
    if (sc && sc.done) g.drawImage(sc.c, sx - cx, -VY, WHD_SW, H); else if (S.h0) { const w = min(WHD_SW, L - sx); g.drawImage(S.h0, sx, 0, w, H, sx - cx, -VY, w, H); } } }

/* ---------- sprites for what moves: baked at the canvas scale, drawn sheared, turned or sliding ---------- */
function wHdSpr(key, w, h, draw) { const S = WHDS; let sp = S.spr.get(key); if (sp) return sp; const s = S.s, c = wHdMk(w * s, h * s), X = c.getContext('2d'); X.setTransform(s, 0, 0, s, 0, 0); draw(X); sp = { c, w, h }; S.spr.set(key, sp); return sp; }
function wHdSlab(q) { const w = q.w; return wHdSpr('slab' + w + '_' + round(q.x), w + 4, 22, X => { const st = wHdM(MSTONE), ms = wHdM(MMOSS), ir = wHdM(MIRON), bl = wHdM(MBLO), RIM = T.rim; X.translate(2, 1);
    const P = new Path2D(); P.moveTo(0.6, 0); P.lineTo(w - 0.6, 0); P.lineTo(w, 0.8); P.lineTo(w, 5); P.lineTo(w - 1.4, 6.2); P.lineTo(1.2, 6.2); P.lineTo(0, 5); P.lineTo(0, 0.8); P.closePath();
    X.strokeStyle = '#04080a'; X.lineWidth = 1.1; X.lineJoin = 'round'; X.stroke(P); X.fillStyle = wHdLg(X, 0, 0, 0, 6.2, [0, st(5), 0.35, st(4), 1, st(3)]); X.fill(P); X.save(); X.clip(P);
    X.fillStyle = wMix('#eef6e2', RIM, 0.35); X.fillRect(0, 0, w, 1.1); X.fillStyle = st(2); X.fillRect(0, 5.2, w, 1.2); X.fillStyle = wHdLg(X, 0, 0, w, 0, [0, wHdA(st(5), 0.2), 0.5, wHdA(st(5), 0), 0.8, wHdA(st(0), 0), 1, wHdA(st(0), 0.4)]); X.fillRect(0, 1, w, 4.4);
    X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.5; X.beginPath(); for (let x = 3; x < w - 3; x += 3) if (hash(floor(x / 3) + q.x, 5) < 0.2) { X.moveTo(x, 1.2); X.lineTo(x + 0.4, 5.2); } X.stroke(); X.restore();
    /* iron clamps, moss on the weather side, blood over the edge */
    for (const sx of [2.4, w - 5.4]) { const C = new Path2D(); wHdRR(C, sx, -0.5, 3, 2.6, 0.5); wHdToon(X, C, ir(3), ir(5), ir(1), 0.4, 0.5, 1); }
    for (let x = 6; x < w - 8; x += 4) if (hash(x, q.x + 30) < 0.45) { const mw = 2 + hash(x, q.x) * 3.4, M = new Path2D(); wHdBlob(M, [[x - mw, 0.5], [x - mw * 0.4, -1.3], [x + mw * 0.5, -1.1], [x + mw, 0.5], [x + mw * 0.2, 1.4 + hash(x, 31) * 1.6], [x - mw * 0.5, 1.2]], 0.6); wHdToon(X, M, ms(2), ms(4), ms(1), 0.4, 0.5); }
    for (let k = 0; k < 2 + w / 22; k++) { const x = 3 + floor(hash(q.x, k + 20) * (w - 5)), ln = 3 + hash(k, q.x + 21) ** 2 * 13; X.fillStyle = wHdLg(X, 0, 0, 0, ln + 1, [0, bl(3), 0.4, bl(2), 1, wHdA(bl(1), 0.7)]); X.beginPath(); X.moveTo(x - 1.4, 0.2); X.lineTo(x + 1.6, 0.2); X.quadraticCurveTo(x + 0.7, 1.4, x + 0.5, 1 + ln); X.arc(x, 1 + ln, 0.55, 0, PI); X.quadraticCurveTo(x - 0.6, 1.4, x - 1.4, 0.2); X.fill(); } }); }
function wHdTrestle(w, hh) { return wHdSpr('tr' + w + '_' + hh, w + 6, hh + 4, X => { const wd = t => wMix(WCT[MWOOD + min(5, t + 1)], '#c8b07a', t > 3 ? 0.3 : 0.08), st = wHdM(MSTONE), ir = wHdM(MIRON), rg = wHdM(MRAG), xa = 5, xb = w - 5; X.translate(3, 0);
    const k = min(hh - 4, 30, xb - xa), Br = new Path2D(); Br.moveTo(xa + 0.6, k + 1.4); Br.lineTo(xa + k, 0.4); Br.lineTo(xa + k + 2.4, 0.4); Br.lineTo(xa + 0.6, k + 4.2); Br.closePath(); Br.moveTo(xb - 0.6, 11.4); Br.lineTo(xb - 8, 0.4); Br.lineTo(xb - 10, 0.4); Br.lineTo(xb - 0.6, 14); Br.closePath(); wHdToon(X, Br, wd(2), wd(4), wd(1), 0.5, 0.8, 1);
    if (hh > 40) { const R = new Path2D(); wHdBlob(R, [[xa - 0.6, 29.6], [xa + 3.4, 29.6], [xa + 3, 33], [xa + 2.2, 38.6], [xa + 1.4, 34.6], [xa + 0.4, 37], [xa - 0.4, 32.6]], 0.4); wHdToon(X, R, rg(3), rg(4), rg(1), 0.4, 0.5, 1); }
    for (const x of [xa, xb]) { const P = new Path2D(); P.moveTo(x - 1.5, 0); P.lineTo(x + 1.5, 0); P.lineTo(x + 1.7, hh); P.lineTo(x - 1.7, hh); P.closePath(); wHdToon(X, P, wd(3), wd(5), wd(1), 0.6, 0.9, 1); X.strokeStyle = wHdA(wd(0), 0.6); X.lineWidth = 0.5; X.beginPath(); for (let y = 6; y < hh - 3; y += 9) { X.moveTo(x - 1.2, y); X.lineTo(x + 1.3, y + 0.7); } X.stroke();
      const C = new Path2D(); wHdRR(C, x - 2.6, -0.4, 5.2, 2.4, 0.5); wHdToon(X, C, ir(3), ir(5), ir(1), 0.4, 0.5, 1); const Ft = new Path2D(); wHdRR(Ft, x - 3.2, hh - 1.6, 6.4, 3.4, 0.8); wHdToon(X, Ft, st(2), st(4), st(1), 0.5, 0.7, 1); } }); }
function wHdHang(c) { const kind = c.kind, len = c.len, key = 'hg' + kind + '_' + len + '_' + round(c.x); return wHdSpr(key, 34, len + 58, X => { const cx = 17, sd = round(c.x) % 7 + 3, ir = wHdM(MIRON);
    if (kind === 'hanged') { wHdRope(X, cx, 0, len + 2); wHdShroud(X, cx, len, sd); wHdNoose(X, cx + (hash(sd, 1) < 0.5 ? 1 : -1) * 0.6, len + 3.4); X.globalCompositeOperation = 'source-atop'; X.fillStyle = 'rgba(2,6,6,0.3)'; X.fillRect(0, 0, 40, len + 60); }
    else if (kind === 'skel') { wHdRope(X, cx, 0, len + 2); wHdSkel(X, cx, len, { tilt: sd & 1 ? 1 : -1, noL: sd % 3 === 0 }); wHdNoose(X, cx + (sd & 1 ? 1 : -1) * 0.4, len + 6.6); }
    else if (kind === 'cage') { wHdChain(X, cx, 0, len + 1); const y = len, bn = wHdM(MBONE);
      /* what is left of the one inside, then the bars over it */
      wHdSkull(X, cx - 0.6 + (sd & 1), y + 10.4, 3.3, sd & 1 ? -1 : 1); X.strokeStyle = bn(3); X.lineWidth = 0.9; X.lineCap = 'round'; X.beginPath(); for (let k = 0; k < 3; k++) { X.moveTo(cx - 3.4, y + 16.6 + k * 2); X.quadraticCurveTo(cx, y + 15.6 + k * 2, cx + 3.6, y + 16.6 + k * 2); } X.stroke(); wHdBone(X, cx - 2.4, y + 26.4, cx - 2.8, y + 34, 1, 3); wHdBone(X, cx + 2.4, y + 26.4, cx + 2.8, y + 36, 1, 3); wHdBone(X, cx + 8.4, y + 18.6, cx + 9.4, y + 26.4, 0.9, 3);
      const B = new Path2D(); for (const dx of [-7, -3.6, 0, 3.6, 7]) { B.moveTo(cx + dx - 0.5, y + 25); B.lineTo(cx + dx - 0.5, y + 5.4); B.lineTo(cx + sign(dx) * 0.6 - 0.4, y + 0.8); B.lineTo(cx + sign(dx) * 0.6 + 0.6, y + 0.8); B.lineTo(cx + dx + 0.5, y + 5.4); B.lineTo(cx + dx + 0.5, y + 25); B.closePath(); } wHdRR(B, cx - 7.6, y + 5, 15.2, 1.3, 0.4); wHdRR(B, cx - 7.6, y + 14, 15.2, 1.2, 0.4); wHdRR(B, cx - 8.4, y + 24, 16.8, 2.2, 0.6); wHdRR(B, cx - 1.4, y - 0.4, 2.8, 2, 0.5);
      wHdToon(X, B, ir(3), ir(5), ir(1), 0.35, 0.4, 1); }
    else { wHdChain(X, cx, 0, len); X.strokeStyle = ir(4); X.lineWidth = 0.9; X.lineCap = 'round'; X.beginPath(); X.moveTo(cx, len); X.lineTo(cx, len + 3.6); X.quadraticCurveTo(cx - 0.4, len + 5.4, cx - 2.6, len + 3.4); X.stroke(); } }); }
function wHdLantern() { return wHdSpr('lantern', 14, 22, X => { const ir = wHdM(MIRON); X.translate(1, 0); X.strokeStyle = ir(4); X.lineWidth = 0.7; X.beginPath(); X.arc(6, 2, 1.5, 0, 6.2832); X.stroke();
    const G = new Path2D(); wHdRR(G, 2.6, 5, 6.8, 9.6, 0.6); X.fillStyle = wHdLg(X, 0, 5, 0, 15, [0, '#ffe6a0', 0.45, '#ffb04a', 1, '#c85a14']); X.fill(G); X.fillStyle = wHdRg(X, 6, 11, 0, 4, [0, 'rgba(255,255,230,0.95)', 1, 'rgba(255,230,160,0)']); X.fill(G);
    const P = new Path2D(); P.moveTo(1.6, 5.2); P.lineTo(6, 2.6); P.lineTo(10.4, 5.2); P.closePath(); wHdRR(P, 1.2, 14.2, 9.6, 2.2, 0.5); wHdRR(P, 2.2, 4.8, 1, 9.8, 0.3); wHdRR(P, 8.8, 4.8, 1, 9.8, 0.3); wHdRR(P, 5.6, 4.8, 0.8, 9.8, 0.2); wHdRR(P, 5.4, 16.2, 1.2, 2, 0.4); wHdToon(X, P, ir(2), ir(5), ir(1), 0.35, 0.4, 1); }); }
/* grass in cells of 16 units, each baked with a margin so it can lean on its own */
function wHdGrassSpr(front) { const cells = 12, cw = 24; return wHdSpr(front ? 'grF' : 'grB', cells * cw, front ? 8 : 20, X => { const ms = wHdM(MMOSS), RIM = T.rim, hi = front ? 4.6 : 15, lo = front ? 1.6 : 6, yb = front ? 8 : 20;
    for (let c = 0; c < cells; c++) { const x0 = c * cw + 4; for (let k = 0; k < (front ? 15 : 21); k++) { const sd = c * 31 + k + (front ? 720 : 700), bx = x0 + hash(sd, 1) * 16, h = lo + hash(sd, 2) ** 1.4 * (hi - lo), ln = (hash(sd, 3) - 0.4) * h * 0.42, w = (front ? 0.9 : 1.15) + hash(sd, 4) * 0.7, tone = hash(sd, 5), P = new Path2D();
        P.moveTo(bx - w / 2, yb); P.quadraticCurveTo(bx - w * 0.3 + ln * 0.2, yb - h * 0.55, bx + ln, yb - h); P.quadraticCurveTo(bx + w * 0.5 + ln * 0.3, yb - h * 0.5, bx + w / 2, yb); P.closePath();
        X.fillStyle = front ? (tone < 0.5 ? ms(1) : wMix(ms(1), ms(2), 0.6)) : wHdLg(X, 0, yb - h, 0, yb, [0, tone > 0.7 ? wMix(ms(4), RIM, 0.3) : tone > 0.35 ? ms(3) : ms(2), 0.6, tone > 0.5 ? ms(2) : wMix(ms(1), ms(2), 0.5), 1, ms(1)]); X.fill(P);
        if (!front && hash(sd, 6) > 0.9 && h > hi - 4) { X.fillStyle = WCT[MBONE + 3]; X.beginPath(); X.ellipse(bx + ln, yb - h, 0.55, 1.3, ln * 0.1, 0, 6.2832); X.fill(); } } } }); }
function wHdSwayTree(v) { return wHdSpr('tree' + v, 132, 118, X => { const wd = wHdM(MWOOD), RIM = T.rim, Tr = wHdTree(66, 116, 84 + v * 10, 900 + v * 7, 6, 0, 6), P = Tr.P; X.strokeStyle = '#05090a'; X.lineWidth = 1; X.lineJoin = 'round'; X.stroke(P); X.fillStyle = wd(1); X.fill(P);
    X.save(); X.clip(P); X.translate(-1.5, -1); X.fillStyle = wd(2); X.fill(P); X.restore(); X.save(); X.clip(P); X.translate(-3.2, -2.2); X.clip(P); X.translate(3.2, 2.2); X.translate(0.8, 0.8); const Q = new Path2D(); Q.rect(-200, -200, 600, 600); Q.addPath(P); X.fillStyle = wMix(wd(5), RIM, 0.4); X.fill(Q, 'evenodd'); X.restore(); }); }
function wHdFogSpr(v) { return wHdSpr('fog' + v, 170, 26, X => { const cx = 85; for (const [ox, oy, rx, ry, a] of [[0, 15, 80, 9, 0.5], [-28 + v * 20, 11, 40, 7, 0.42], [30 - v * 14, 13, 46, 6, 0.36]]) { X.save(); X.translate(cx + ox, oy); X.scale(1, ry / rx); X.fillStyle = wHdRg(X, 0, 0, 0, rx, [0, 'rgba(126,186,164,' + a + ')', 0.55, 'rgba(84,140,126,' + a * 0.6 + ')', 1, 'rgba(60,110,100,0)']); X.fillRect(-rx, -rx, rx * 2, rx * 2); X.restore(); } }); }
function wHdBough(k) { const D = [[70, 1], [700, -1], [1150, 1]][k], tx = D[0], dr = D[1]; return wHdSpr('bough' + k, 480, 190, X => { X.translate(240 - tx, VY); const P = new Path2D();
    const br = (px, py, s0, len, wd, d) => { const an = dr > 0 ? s0 : PI - s0; let ex = px + cos(an) * len, ey = py + sin(an) * len; if (ey > 104) { if (py > 96) return; const q = (104 - py) / (ey - py); ex = px + (ex - px) * q; ey = 104; len *= q; } const b = (hash(px + d, py + 3) - 0.5) * 0.3, an2 = an + b; wHdLimb(P, [[px, py, wd], [px + cos(an2) * len * 0.5, py + sin(an2) * len * 0.5, max(0.6, wd - 0.6)], [ex, ey, len > 9 ? max(0.5, wd - 1.2) : 0.3]]);
      if (len > 9) { const nl = len * 0.74, lim = nl > 16 ? 0.8 : 1.35; br(ex, ey, clamp(s0 - 0.2 - hash(px + d, py) * 0.6, -lim, lim), nl, max(0.5, wd - 1.2), d + 1); br(ex, ey, clamp(s0 + 0.25 + hash(py, px + d) * 0.6, -lim, lim), len * 0.7, max(0.4, wd - 1.5), d + 1); } };
    br(tx - dr * 30, -VY - 22, 0.5, 74, 9, 0); br(tx + dr * 40, -VY - 14, 0.72, 40, 5.6, 1);
    X.fillStyle = '#03080a'; X.fill(P); X.save(); X.clip(P); X.translate(-1.7, -1.3); X.clip(P); X.translate(1.7, 1.3); X.translate(0.7, 0.7); const Q = new Path2D(); Q.rect(tx - 400, -200, 800, 500); Q.addPath(P); X.fillStyle = '#17332f'; X.fill(Q, 'evenodd'); X.restore(); X.globalCompositeOperation = 'destination-out'; for (const [x0, x1] of [[tx - 240, tx - 196], [tx + 240, tx + 196]]) { X.fillStyle = wHdLg(X, x0, 0, x1, 0, [0, 'rgba(0,0,0,1)', 1, 'rgba(0,0,0,0)']); X.fillRect(min(x0, x1), -VY, 44, 190); } X.fillStyle = wHdLg(X, 0, 56, 0, 112, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,1)']); X.fillRect(tx - 240, 56, 480, 60); X.globalCompositeOperation = 'source-over'; }); }
function wHdFence() { return wHdSpr('fence', 1400, 34, X => { X.fillStyle = '#030708'; const y0 = 34;
    for (const [a, b] of [[250, 560], [860, 1120]]) { for (let fx = a; fx < b; fx += 7) { const hh = 26 + ((fx - a) % 21 === 0 ? 5 : 0), P = new Path2D(); P.rect(fx, y0 - hh, 1.6, hh); P.moveTo(fx - 1.2, y0 - hh); P.lineTo(fx + 0.8, y0 - hh - 5.4); P.lineTo(fx + 2.8, y0 - hh); P.closePath(); X.fill(P); } X.fillRect(a, y0 - 20, b - a, 1.6); X.fillRect(a, y0 - 8, b - a, 2.2); X.save(); X.globalCompositeOperation = 'destination-out'; X.fillStyle = wHdLg(X, a - 2, 0, a + 42, 0, [0, 'rgba(0,0,0,1)', 1, 'rgba(0,0,0,0)']); X.fillRect(a - 4, 0, 46, y0); X.fillStyle = wHdLg(X, b - 42, 0, b + 2, 0, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,1)']); X.fillRect(b - 42, 0, 46, y0); X.restore(); X.fillStyle = '#030708'; }
    X.beginPath(); X.moveTo(0, y0); for (let fx = 0; fx <= 1400; fx += 4) X.lineTo(fx, y0 - 7 - sin(fx / 1400 * 6.283 * 9) * 2 - sin(fx / 1400 * 6.283 * 23) * 1.5); X.lineTo(1400, y0); X.closePath(); X.fill();
    X.strokeStyle = 'rgba(58,108,96,0.6)'; X.lineWidth = 0.5; X.beginPath(); for (const [a, b] of [[250, 560], [860, 1120]]) { X.moveTo(a + 35, y0 - 20.2); X.lineTo(b - 35, y0 - 20.2); for (let fx = a + 35; fx < b - 35; fx += 7) { X.moveTo(fx + 0.1, y0 - 26); X.lineTo(fx + 0.1, y0 - 9); } } X.stroke(); }); }
function wHdProps() { /* nothing yet: the loose props keep their pixel sprites */ }
function wHdLive() { wHdGrassSpr(0); wHdGrassSpr(1); wHdLantern(); for (let v = 0; v < 3; v++) { wHdSwayTree(v); wHdFogSpr(v); wHdBough(v); } wHdFence(); for (const c of WF.cages) wHdHang(c); }

/* ---------- drawn every frame ---------- */
/* a flame: three nested tongues that lean and lick; cols dark to light */
function wHdFlame(x, y, w, h, cols, sd) { const t = time, f1 = sin(t * 11 + sd) * 0.5 + sin(t * 17.3 + sd * 2) * 0.5, f2 = sin(t * 7.1 + sd * 3), ln = f1 * w * 0.28;
  for (let k = 0; k < 3; k++) { const q = 1 - k * 0.3, hh = h * q * (1 + 0.1 * f2 * (k + 1)), ww = w * q; g.fillStyle = cols[k]; g.beginPath(); g.moveTo(x - ww, y); g.bezierCurveTo(x - ww * 1.25, y - hh * 0.45, x - ww * 0.2 + ln * 0.4, y - hh * 0.62, x + ln * q, y - hh); g.bezierCurveTo(x + ww * 0.3 + ln * 0.4, y - hh * 0.55, x + ww * 1.25, y - hh * 0.4, x + ww, y); g.quadraticCurveTo(x, y + ww * 0.5, x - ww, y); g.fill(); } }
function wHdGlow(x, y, r, rgb, a) { /* a baked soft disc, added to the picture: no gradient is built per frame */ const sp = wHdSpr('glow' + rgb, 64, 64, X => { X.fillStyle = wHdRg(X, 32, 32, 0, 32, [0, 'rgba(' + rgb + ',1)', 0.4, 'rgba(' + rgb + ',0.4)', 1, 'rgba(' + rgb + ',0)']); X.fillRect(0, 0, 64, 64); }), sm = g.imageSmoothingEnabled, ry = arguments.length > 5 ? arguments[5] : r; g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'lighter'; g.globalAlpha = min(1, a); g.drawImage(sp.c, x - r, y - ry, r * 2, ry * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; }
function wHdCrow(X, Y, f, st, ph) { g.save(); g.translate(X, Y); g.scale(f, 1); g.fillStyle = '#070a0e'; g.strokeStyle = '#070a0e';
  if (st === 'fly') { const wu = sin(time * 17 + ph); g.beginPath(); g.ellipse(0, 0, 4.2, 1.9, -0.1, 0, 6.2832); g.fill(); g.beginPath(); g.moveTo(3.4, -0.6); g.lineTo(6.4, -0.2); g.lineTo(3.6, 0.8); g.fill(); g.beginPath(); g.moveTo(-1.6, -0.6); g.quadraticCurveTo(-1, -5.5 * wu - 1, -5.6, -6.4 * wu); g.quadraticCurveTo(-2, -2 * wu, 1.8, -0.4); g.fill(); g.beginPath(); g.moveTo(-3.4, 0); g.lineTo(-7.4, 1.4); g.lineTo(-3.4, 1.4); g.fill(); }
  else { const pk = st === 'peck'; g.beginPath(); g.ellipse(-0.6, -4.4, 4, 2.9, -0.35, 0, 6.2832); g.fill(); g.beginPath(); g.ellipse(pk ? 3.4 : 2.6, pk ? -3.4 : -7.2, 2.1, 1.9, 0, 0, 6.2832); g.fill(); g.beginPath(); if (pk) { g.moveTo(4.6, -3.2); g.lineTo(6.6, -0.6); g.lineTo(3.8, -2.2); } else { g.moveTo(4.2, -7.8); g.lineTo(7.4, -6.8); g.lineTo(4.2, -6.2); } g.fill(); g.beginPath(); g.moveTo(-3.4, -3.4); g.lineTo(-8, -0.4); g.lineTo(-3.6, -1.8); g.fill(); g.lineWidth = 0.6; g.beginPath(); g.moveTo(-0.6, -1.8); g.lineTo(-0.8, 0); g.moveTo(1, -1.8); g.lineTo(1, 0); g.stroke(); g.fillStyle = '#3a5a58'; g.beginPath(); g.ellipse(-1.2, -5.4, 2.4, 1, -0.4, PI, 6.2832); g.fill(); g.fillStyle = '#b8480e'; g.fillRect(pk ? 3.8 : 3, pk ? -4 : -7.8, 0.6, 0.6); }
  g.restore(); }
function wHdBackFx(cx) { if (WHDA[T.key]) return WHDA[T.key].backFx(cx); const F = WF, S = WHDS, A = F.amb, AC = T.ac, RP = T.ramp, on = x => x > cx - 60 && x < cx + W + 60, sm = g.imageSmoothingEnabled;
  if (S.tl) { T.lights = S.tl; S.tl = null; }
  /* lightning: the bolt itself, and the wall tops catching it */
  if (F.bolt && WLT > 0.5) { g.save(); g.lineJoin = 'round'; g.beginPath(); let st = 0; for (const [px, py] of F.bolt) { if (px >= 0 && px < L && topEdge[px] > py) { if (st) g.lineTo(px - cx, py); else { g.moveTo(px - cx, py); st = 1; } } else st = 0; } g.strokeStyle = 'rgba(190,240,225,0.3)'; g.lineWidth = 2.6; g.stroke(); g.strokeStyle = '#f4fbe2'; g.lineWidth = 0.8; g.stroke(); g.restore(); }
  /* a far flight of birds, now and then */
  { const cyc = (time / 23) % 1; if (cyc < 0.42) { const u = cyc / 0.42, bx = W + 30 - u * (W + 90), by0 = 34 + floor(time / 23) % 3 * 9; g.strokeStyle = '#05080b'; g.lineWidth = 0.7; g.beginPath(); for (let k = 0; k < 6; k++) { const x = bx + (k % 2 ? k : -k) * 4 + k * 5, y = by0 + k * 3 + sin(time * 2 + k) * 2, wy = sin(time * 7 + k * 1.3) * 1.8; if (x < -6 || x > W + 6) continue; g.moveTo(x - 3.4, y + wy); g.quadraticCurveTo(x - 1.4, y - 0.4, x, y + 0.6); g.quadraticCurveTo(x + 1.4, y - 0.4, x + 3.4, y + wy); } g.stroke(); } }
  g.imageSmoothingEnabled = true;
  /* the dead trees of the heath, leaning and springing back as the gusts pass */
  for (const t of A.tp) { const X = t.x - cx; if (X < -70 || X > W + 70) continue; const sp = wHdSwayTree(t.v), gv = wGust(t.x), sa = (1.2 * sin(time * 1.9 + t.p) + 3.2 * max(-0.4, gv)) / 110; g.save(); g.translate(X, GY + 1); g.transform(1, 0, -sa, 1, 0, 0); g.drawImage(sp.c, -66, -116, sp.w, sp.h); g.restore(); }
  /* crows going over low */
  { const cyc = (time / 31 + 0.3) % 1; if (cyc < 0.16) { const u = cyc / 0.16; for (let k = 0; k < 9; k++) { const x = -40 + u * (W + 160) - k * 13 - hash(k, 921) * 20, y = 70 + hash(k, 922) * 70 + sin(time * 3 + k * 1.7) * 6 - u * 20; if (x < -12 || x > W + 12) continue; wHdCrow(x, y, 1, 'fly', k * 2.1); } } }
  /* lamp light lying on the ground */
  for (const s of F.sc) { if (!s.lan || !on(s.x)) continue; const X = s.x - cx, f = 0.9 + 0.1 * sin(time * 14 + s.x) * sin(time * 9 + s.x * 2); wHdGlow(X, GY + 0.6, 52 * f, '240,165,68', 0.42, 4.7 * f); }
  /* ground fog rolling through behind the fighters */
  for (let k = 0; k < 13; k++) { const wx = ((k * 189 + time * (9 + (k % 3) * 5)) % (L + 300)) - 150, X = wx - cx; if (X < -180 || X > W + 10) continue; const mid = 1 - abs(wx / L - 0.5) * 1.2; if (hash(k, 811) > 0.5 + mid * 0.6) continue; const sp = wHdFogSpr(k % 3); g.drawImage(sp.c, round(X * S.s) / S.s, GY - 22 + (k % 2) * 3 + sin(time * 0.5 + k) * 1.5, sp.w, sp.h); }
  /* the tall grass, bowing as each gust passes */
  { const sp = wHdGrassSpr(0), s = S.s; for (let c = floor(cx / 16) - 1; c * 16 < cx + W + 16; c++) { const wx = c * 16; if (wx < 0 || wx >= L - 16) continue; const gv = wGust(wx), sh = 0.1 + 0.22 * gv + 0.03 * sin(time * 3.1 + c * 1.7), ci = ((c % 12) + 12) % 12; g.save(); g.transform(1, 0, -sh, 1, sh * (GY + 1), 0); g.drawImage(sp.c, ci * 24 * s, 0, 24 * s, 20 * s, wx - cx - 4, GY + 1 - 20, 24, 20); g.restore(); } }
  g.imageSmoothingEnabled = false;
  { const dt = clamp(time - S.nfT, 0, 0.1); S.nfT = time; S.nf = clamp(S.nf + (lock ? dt : -dt) / 0.4, 0, 1); } wHdBrk(cx); wHdPlats(cx);
  /* eyes in the dark places */
  for (const e of F.eyes) { if (!on(e.x) || sin(time * 0.33 + e.p) < -0.25) continue; let nr = false; for (const h of heroes) if (abs(h.x - e.x) < 44) nr = true; if (nr) continue; const bl = (time * 0.6 + e.p) % 1, shut = bl < 0.09 && hash(floor(time * 0.6 + e.p), 3) < 0.6, X = e.x - cx; if (shut) continue; g.fillStyle = bl > 0.5 ? AC.f[2] : AC.f[1]; g.beginPath(); g.ellipse(X - 1.5, e.y + 0.5, 0.7, 0.5, 0, 0, 6.2832); g.ellipse(X + 1.5, e.y + 0.5, 0.7, 0.5, 0, 0, 6.2832); g.fill(); }
  /* candles, wall torches, lanterns, the soul fires in their bowls */
  const CF = ['#c8501a', '#ffb040', '#fff8dc'];
  for (const q of S.cand || []) if (on(q.x)) { wHdFlame(q.x - cx, q.y + 0.4, 0.75, 3.2, CF, q.p); }
  for (const s of F.sc) { if (!on(s.x)) continue; const X = s.x - cx; if (s.lan) { const sp = wHdLantern(), gv = max(0, wGust(s.x)), sa = sin(time * 1.9 + s.x) * 0.06 + sin(time * 3.3 + s.x * 0.5) * 0.03 + gv * 0.11 * sin(time * 4.3 + s.x), fl = 0.5 + 0.1 * sin(time * 17 + s.x); g.imageSmoothingEnabled = true; g.save(); g.translate(X, s.py); g.rotate(-sa); g.drawImage(sp.c, -7, 0, sp.w, sp.h); g.restore(); g.imageSmoothingEnabled = false; const LX = X + sa * (s.y - 3 - s.py); wHdGlow(LX, s.y - 3, 34 + sin(time * 10 + s.x) * 2, AC.rgb, fl * 0.6); }
    else { wHdFlame(X, s.y - 3.4, 2.6, 9, AC.f, s.x); wHdGlow(X, s.y - 7, 36 + sin(time * 10 + s.x) * 2, AC.rgb, 0.36); } }
  for (const [lx, ly] of T.lights) { if (!on(lx)) continue; const X = lx - cx; wHdFlame(X, ly - 1.4, 6.4, 20, [RP[8], RP[10], RP[12]], lx); wHdGlow(X, ly - 9, 56 + sin(time * 11 + lx) * 4, '120,210,170', 0.3); }
  /* the hanged, swinging wider when a gust comes through */
  g.imageSmoothingEnabled = true; for (const c of F.cages) { if (!on(c.x)) continue; const sp = wHdHang(c), sa = sin(sin(time * c.sp + c.ph) * c.amp + c.kick * sin(time * 5.5 + c.ph)); g.save(); g.translate(c.x - cx, c.y0); g.rotate(-sa); g.drawImage(sp.c, -17, 0, sp.w, sp.h); g.restore(); } g.imageSmoothingEnabled = false;
  for (const s of F.drips) if (on(s.x) && s.t < 0.7) { g.fillStyle = s.c; g.beginPath(); g.ellipse(s.x - cx + 0.5, s.y + 0.8, 0.6, s.t < 0.3 ? 1.3 : 0.8, 0, 0, 6.2832); g.fill(); }
  for (const d of F.drops) { g.fillStyle = d.c; g.beginPath(); g.ellipse(d.x - cx + 0.5, d.y - 0.6, 0.55, 1.7, 0, 0, 6.2832); g.fill(); }
  /* corpse lights wandering over the graves */
  for (const w of F.wisps) { const fx = t => w.x + sin(t * w.s + w.p) * 46 + sin(t * w.s * 2.3 + w.p) * 9, fy = t => w.y + sin(t * w.s * 1.7 + w.p * 2) * 13, wx = fx(time); if (!on(wx)) continue; const X = wx - cx, Y = fy(time), pulse = 0.6 + 0.4 * sin(time * 3 + w.p);
    g.strokeStyle = wHdA(AC.f[1], 0.5); g.lineWidth = 0.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y); for (let q = 1; q < 6; q++) g.lineTo(fx(time - q * 0.07) - cx, fy(time - q * 0.07) + q * 0.6); g.stroke(); g.fillStyle = AC.f[1]; g.beginPath(); g.arc(X, Y, 1.5, 0, 6.2832); g.fill(); g.fillStyle = AC.f[2]; g.beginPath(); g.arc(X, Y - 0.2, 0.8, 0, 6.2832); g.fill(); wHdGlow(X, Y, 15, AC.rgb, 0.3 * pulse + 0.14); }
  for (const r of F.rats) wHdRat(r.x - cx, r.d > 0 ? 1 : -1, r.p <= 0, r.x * 0.1);
  for (const c of F.crows) { if (c.st === 2 || !on(c.x)) continue; const X = c.x - cx, Y = c.y; if (c.st === 1 || c.st === 3) wHdCrow(X, Y, c.f, 'fly', c.p); else wHdCrow(X, Y - (c.hp > 0 ? sin(c.hp / 0.2 * PI) * 3 : 0), c.f, c.hp <= 0 && hash(floor(time * 1.6 + c.p), c.hx) > 0.78 ? 'peck' : 'sit', c.p); }
  g.imageSmoothingEnabled = sm; }
function wHdPlats(cx) { const P = WPL || plats; for (const q of P) { if (q.led) continue; const x0 = round(q.x - q.w / 2 - cx); if (x0 > W || x0 + q.w < 0) continue; const y = round(q.y), hh = GY - y - 5; if (!q.noch && y > 0 && hh > 6) { const tr = wHdTrestle(q.w, hh); g.drawImage(tr.c, x0 - 3, y + 5, tr.w, tr.h); } const sl = wHdSlab(q); g.drawImage(sl.c, x0 - 2, y - 1, sl.w, sl.h); } }
function wHdFrontFx(cx) { if (WHDA[T.key]) return WHDA[T.key].frontFx(cx); const F = WF, S = WHDS, A = F.amb, east = clamp(camX / max(1, L - W), 0, 1), sm = g.imageSmoothingEnabled;
  /* the short grass in front of the feet */
  g.imageSmoothingEnabled = true; { const sp = wHdGrassSpr(1), s = S.s; for (let c = floor((cx - 5) / 16) - 1; c * 16 + 5 < cx + W + 16; c++) { const wx = c * 16 + 5; if (wx < 0 || wx >= L - 16) continue; const gv = wGust(wx + 40), sh = 0.1 + 0.2 * gv, ci = (((c * 7) % 12) + 12) % 12; g.save(); g.transform(1, 0, -sh, 1, sh * (GY + 3), 0); g.drawImage(sp.c, ci * 24 * s, 0, 24 * s, 8 * s, wx - cx - 4, GY + 3 - 8, 24, 8); g.restore(); } } g.imageSmoothingEnabled = false;
  /* what the wind carries: ash and dead leaves */
  { const gs = wGust(cx + W / 2), n = round((18 + 22 * east) * (gs > 0.5 ? 1.6 : 1)); for (let k = 0; k < min(64, n); k++) { const f = A.fk[k], gv = wGust(cx + f.s * W), sp = f.v * (1 + 0.7 * max(0, gv)), x = (((f.s * (W + 60) + time * sp - cx * (f.n ? 1.3 : 0.6)) % (W + 60) + W + 60) % (W + 60)) - 30, y = 20 + f.y * (GY - 10) + sin(time * 1.3 + f.p) * 8 + sin(time * 3.1 + f.p * 2) * 3;
      if (f.n) { const a = time * 5 + k; g.save(); g.translate(x, y); g.rotate(sin(a) * 1.2); g.fillStyle = '#4a2c1a'; g.beginPath(); g.ellipse(0, 0, 2.1, 0.9 + 0.5 * cos(a), 0, 0, 6.2832); g.fill(); g.fillStyle = '#9a5a24'; g.beginPath(); g.ellipse(0.3, -0.2, 1.2, 0.45, 0, 0, 6.2832); g.fill(); g.restore(); }
      else { const ln = gv > 0.8 ? 4.5 : 1.6; g.strokeStyle = k % 3 ? 'rgba(168,180,164,0.8)' : 'rgba(224,100,42,0.9)'; g.lineWidth = 0.7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - ln, y - ln * 0.12); g.stroke(); } } }
  /* light through the breaks in the cloud: soft slanted bands, falling down and to the right */
  g.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const x = ((((k * 290 + 120 - cx * 0.85) % 1160) + 1160) % 1160) - 340, ph = sin(time * 0.35 + k * 2.1), a = clamp((ph + 0.5) * 0.06, 0, 0.055), w = 22 + k * 7; if (a < 0.004 || x > W + 20 || x < -220) continue;
    const gr = wHdLg(g, x, 0, x + w + 30, 0, [0, 'rgba(120,210,170,0)', 0.25, 'rgba(120,210,170,' + a + ')', 0.6, 'rgba(120,210,170,' + a * 0.8 + ')', 1, 'rgba(120,210,170,0)']); g.save(); g.transform(1, 0, 96 / (GY + 78), 1, 0, 0); g.fillStyle = gr; g.fillRect(x - 78 * 96 / (GY + 78) * 0 - 34, -78, w + 30, GY + 78); g.restore(); }
  g.globalCompositeOperation = 'source-over';
  /* sparks adrift */
  for (let k = 0; k < 5; k++) { const sp = 16 + hash(k, 3) * 24, ph = hash(k, 4) * 6.28, x = (((hash(k, 1) * 997 - cx * 0.9 + sin(time * 0.9 + ph) * 14) % (W + 40)) + W + 40) % (W + 40) - 20, yy = (hash(k, 2) * (H + 30) + time * sp) % (H + 30) - 15, y = yy - VY; g.fillStyle = k % 3 === 0 ? '#e08a2a' : k % 3 === 1 ? '#8a5a1e' : '#c2561a'; g.beginPath(); g.ellipse(x, y, 0.9, 0.55 + 0.25 * sin(time * 5 + ph), sin(time * 2 + ph), 0, 6.2832); g.fill(); }
  if (WLT > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(170,225,205,' + min(1, WLT) * 0.16 + ')'; g.fillRect(0, -VY, W, H); g.globalCompositeOperation = 'source-over'; }
  g.imageSmoothingEnabled = sm; }
/* the near layer and the rain: after the light pass, in place of the engine's tile(fore) */
function wHdFore(off) { if (WHDA[T.key]) return WHDA[T.key].fore(off); const S = WHDS, F = WF, s = S.s, w = 1400, sm = g.imageSmoothingEnabled, o = ((off % w) + w) % w;
  const al = 1 - S.nf * 0.86;
  g.globalAlpha = al; [[70, 1], [700, -1], [1150, 1]].forEach((D, k) => { const sp = wHdBough(k); for (let X = D[0] - 240 - o; X < W; X += w) { if (X < -490) continue; g.drawImage(sp.c, round(X * s) / s, -VY, sp.w, sp.h); } });
  /* nooses left hanging from boughs out of sight */
  g.lineCap = 'round'; for (let k = 0; k < 12; k++) { const fx = floor(hash(k, 110) * w), len = 14 + floor(hash(k, 111) * 46); for (let X = fx - o; X < W + 10; X += w) { if (X < -10) continue; const sw = sin(time * 1.3 + k) * 1.6 + wGust(camX + X) * 1.4; g.strokeStyle = '#03080a'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, -VY); g.quadraticCurveTo(X + sw * 0.4, -VY + len * 0.5, X + sw, -VY + len); g.stroke(); g.lineWidth = 0.8; g.beginPath(); g.ellipse(X + sw, -VY + len + 3.2, 2.2, 3.2, sw * 0.05, 0, 6.2832); g.stroke(); } }
  g.globalAlpha = 1; { const sp = wHdFence(); for (let X = -o; X < W; X += w) g.drawImage(sp.c, round(X * s) / s, H - VY - 34, sp.w, sp.h); }
  if (S.drift) { /* the engine's drifting embers, as soft two-tone motes with a short tail, half as many; baked once, so a frame only places them */ const mote = hot => wHdSpr('mote' + hot, 4, 10, X => { const r = hot ? 0.75 : 0.55; X.lineCap = 'round'; X.strokeStyle = wHdLg(X, 0, 0.6, 0, 8, hot ? [0, 'rgba(200,70,30,0)', 1, 'rgba(200,70,30,0.45)'] : [0, 'rgba(120,150,130,0)', 1, 'rgba(120,150,130,0.3)']); X.lineWidth = r * 1.3; X.beginPath(); X.moveTo(2, 0.8); X.lineTo(2, 8); X.stroke(); X.fillStyle = hot ? 'rgba(230,96,40,0.85)' : 'rgba(150,180,160,0.5)'; X.beginPath(); X.arc(2, 8.4, r, 0, 6.2832); X.fill(); if (hot) { X.fillStyle = 'rgba(255,210,140,0.8)'; X.beginPath(); X.arc(2, 8.4, r * 0.45, 0, 6.2832); X.fill(); } }), m1 = mote(1), m0 = mote(0); g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'lighter'; for (let k = 0; k < S.drift.length; k += 2) { const e = S.drift[k], x = (((e.x - camX * 0.8 + sin(time + e.p) * 9) % W) + W) % W, y = (e.y + time * e.s * 1.4) % H - VY, sp = e.s > 12 ? m1 : m0; g.drawImage(sp.c, x - 2, y - 8.4, sp.w, sp.h); } g.globalCompositeOperation = 'source-over'; }
  /* rain: long thin strokes that lean with the wind, and a small crown where a drop ends on the floor line */
  if (S.rain) { const sp = []; g.save(); g.transform(1, 0, -0.22, 1, 0, 0); g.fillStyle = 'rgba(190,225,212,0.42)';
    for (const r of rain) { r.y += r.v / 60; r.x -= r.v * 0.22 / 60; if (r.y > GY - r.l) { sp.push(r.x); r.y = -VY - 8 - (round(r.x) * 7) % 40; r.x = random() * (W + 60); continue; } g.fillRect(r.x + 0.22 * r.y, r.y, 0.45, r.l * 2.2); } g.restore();
    g.fillStyle = 'rgba(205,235,222,0.6)'; for (const x of sp) { g.fillRect(x - 0.2, GY - 2.8, 0.4, 2.4); g.fillRect(x - 2, GY - 1.7, 0.9, 0.4); g.fillRect(x + 1.1, GY - 1.7, 0.9, 0.4); g.fillRect(x - 1.1, GY - 1, 0.7, 0.4); g.fillRect(x + 0.4, GY - 1, 0.7, 0.4); } }
  g.imageSmoothingEnabled = sm; }

/* ---------- the light pass's own shapes, smooth while the hi-res world is on (fx.js draws them; only the sprites are swapped) ---------- */
function wHdDisc(rx, ry, c, lv, pw) { const S = WHDS, key = rx + '|' + ry + '|' + c.k + '|' + pw; let s = S.disc.get(key); if (s) return s; if (S.disc.size > 500) S.disc.clear();
  const w = rx * 2 + 1, h = ry * 2 + 1; s = mk(w, h); const x = s.getContext('2d'), im = x.createImageData(w, h), d = im.data;
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const dx = (px - rx) / (rx + 0.5), dy = (py - ry) / (ry + 0.5), dd = sqrt(dx * dx + dy * dy); if (dd >= 1) continue; const q = min(1, (1 - dd) ** pw * 1.12), i = (py * w + px) * 4; d[i] = c.r; d[i + 1] = c.g; d[i + 2] = c.b; d[i + 3] = round(255 * q * q * (3 - 2 * q)); }
  x.putImageData(im, 0, 0); S.disc.set(key, s); return s; }
function wHdBase(A) { const S = WHDS; if (S.base) return S.base; const D = (typeof FINACT !== 'undefined' && FINACT[T.key]) || { sh: [160, 188, 194] }, sh = D.sh, c = mk(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
  for (let y = 0; y < H; y++) { const v = max(clamp(1 - y / 64, 0, 1), clamp((y - (GY + VY + 8)) / 52, 0, 1) * 0.5), k = 1 - 0.26 * v; for (let px = 0; px < W; px++) { const i = (y * W + px) * 4; d[i] = sh[0] * k; d[i + 1] = sh[1] * k; d[i + 2] = sh[2] * k; d[i + 3] = 255; } }
  x.putImageData(im, 0, 0); return S.base = c; }

/* ---------- the switch: one wrapper round render ---------- */

{ const r0 = render;
  render = function () { const S = WHDS; S.n++;
    let s = 1, ok = false; try { ok = wHdOk() && state !== 'title' && g === main; if (ok) { s = HIRES_NOW > 1 ? HIRES_NOW : wHdWant(); if (s > 1) { wHdSync(s); wHdWork(S.ready && HIRES_NOW > 1 ? WHD_BUD : 7); if (!S.ready) S.ready = wHdReady(); wHdCover(S.ready); } } } catch (e) { ok = false; if (!S.err) { S.err = 1; console.error('whd:', e); } }
    if (!ok && S.k && T && T.key !== 'moor' && !WHDA[T.key] && state === 'play') wHdFree();
    if (!ok || HIRES_NOW < 2 || S.s !== HIRES_NOW || S.err || !S.ready) { S.on = false; return wHdLabel(r0.apply(this, arguments)); }
    if (!S.bl) S.bl = { sky: mk(2, 2), far: mk(W, 2), mid: mk(W, 2), hall: mk(2, 2), fore: mk(W, 2) };
    const B = S.bl, k = { sky, far, mid, hall, fore, fog, rain: T.rain, lt: typeof lightning === 'number' ? lightning : 0, fb: typeof fxBetween === 'function' ? fxBetween : null, tile, fd: typeof finDisc === 'function' ? finDisc : null }, TT = T; let FA = null, fbase = null;
    S.drift = typeof drift !== 'undefined' ? drift.splice(0) : null; S.h0 = hall; S.lt = k.lt; WLT = k.lt; S.rain = k.rain; S.tl = T.lights; S.on = true;
    try { sky = B.sky; far = B.far; mid = B.mid; hall = B.hall; fore = B.fore; T.rain = null; T.lights = []; lightning = 0; fxBetween = wHdBetween; tile = function (img, off, y) { if (img === B.fore) return wHdFore(off); if (img === B.far || img === B.mid) return; return k.tile(img, off, y); };
      if (k.fd) { finDisc = wHdDisc; try { FA = finAct(); fbase = FA.base; FA.base = wHdBase(FA); } catch (e) { FA = null; } }
      return wHdLabel(r0.apply(this, arguments)); }
    finally { S.on = false; if (S.drift) { drift.push(...S.drift); S.drift = null; } sky = k.sky; far = k.far; mid = k.mid; hall = k.hall; fore = k.fore; fog = k.fog; TT.rain = k.rain; if (S.tl) { TT.lights = S.tl; S.tl = null; } lightning = k.lt; if (k.fb) fxBetween = k.fb; tile = k.tile; if (k.fd) finDisc = k.fd; if (FA) FA.base = fbase; } }; }
/* leaving the heath: give the baked pictures back */
function wHdReady() { const S = WHDS; if (!S.bk || S.bk.length || !S.items) return false; for (let k = floor(camX / WHD_SW); k * WHD_SW < camX + W; k++) { if (k < 0 || k * WHD_SW >= L) continue; const sc = S.sec.get(k); if (!sc || !sc.done) return false; } return true; }
function wHdFree() { const S = WHDS, z = c => { if (c && c.c) c.c.width = c.c.height = 1; }; if (typeof wFiFree === 'function') wFiFree(); z(S.sky); for (const c of S.cl || []) z(c); for (const k in S.pl || {}) z(S.pl[k]); for (const c of S.fg || []) z(c); for (const c of S.sec.values()) z(c); for (const c of S.spr.values()) z(c); S.sec.clear(); S.spr.clear(); S.disc.clear(); S.sky = S.cl = S.pl = S.fg = S.items = S.base = S.bk = S.hz = S.plmb = null; S.k = ''; }
function wHdLabel(r) { const S = WHDS; if (S.lab) { if (performance.now() >= S.labT) S.lab = ''; else if (typeof hfText === 'function' && typeof HF5 !== 'undefined' && g === main) try { main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; const w = hfW(HF5, S.lab) + 12, x = (W - w) >> 1; main.fillStyle = '#050308'; main.fillRect(x, 76, w, 15); main.fillStyle = '#c8963c'; main.fillRect(x, 76, w, 1); main.fillRect(x, 90, w, 1); hfText(HF5, S.lab, W >> 1, 80, '#ffe6a0', 1, 3); main.restore(); } catch (e) { } } return r; }

/* =====================================================================================================================
   ACT II AT DISPLAY RESOLUTION: the drowned plague town. Same machinery as the moor (sections, sprites, jobs); the act
   registers itself in WHDA and the shared entry points (wHdJobs, wHdBetween, wHdBackFx, wHdFrontFx, wHdFore, wHdPlats)
   hand over to it. Light: the sick moon, high on the right; sulphur haze thickens toward the ground.
   ===================================================================================================================== */
/* toon shading with the light on the upper right */
function wHdToonR(X, P, base, lite, dark, rw = 0.6, sw = 1, ink = 0) {
  X.save(); if (ink) { X.strokeStyle = typeof ink === 'string' ? ink : '#050603'; X.lineWidth = 1; X.lineJoin = 'round'; X.stroke(P); }
  X.fillStyle = dark || base; X.fill(P);
  if (dark && sw > 0) { X.save(); X.clip(P); X.translate(sw, -sw); X.fillStyle = base; X.fill(P); X.restore(); }
  if (lite && rw > 0) { const kk = rw + sw + 0.4; X.save(); X.clip(P); X.translate(kk, -kk); X.clip(P); X.fillStyle = lite; X.fillRect(-4000, -4000, 9000, 9000); X.translate(-kk - rw, kk + rw); X.clip(P); X.translate(rw + sw, -rw - sw); X.fillStyle = base; X.fill(P); X.restore(); }
  X.restore(); }
const wPlBox = (X, x, y, w, h, m, r = 0.5, ink = 1) => { const P = new Path2D(); wHdRR(P, x, y, w, h, r); wHdToonR(X, P, m(3), m(5), m(1), 0.5, 0.7, ink); return P; };
/* a straight timber from a to b, wd thick, added to path P */
const wPlBar = (P, x0, y0, x1, y1, wd) => { const dx = x1 - x0, dy = y1 - y0, d = hypot(dx, dy) || 1, nx = -dy / d * wd / 2, ny = dx / d * wd / 2; P.moveTo(x0 + nx, y0 + ny); P.lineTo(x1 + nx, y1 + ny); P.lineTo(x1 - nx, y1 - ny); P.lineTo(x0 - nx, y0 - ny); P.closePath(); return P; };
const WPLC = { sky: ['#0b0e05', '#262b0c', '#4f5216', '#747628', '#8a8a34'], far: '#4b5320', mid: '#343b16', near: '#1b200c', hz: '128,138,58', moon: '#dadf9e', rim: '#c9cf7a' };

/* ---------- sky, cloud decks, the far town, the aqueduct, the roofs behind the street ---------- */
function wPlSky() { const s = WHDS.s, c = wHdMk(W * s, H * s), X = c.getContext('2d'), C = WPLC.sky, MX = 462, MY = 92; X.setTransform(s, 0, 0, s, 0, 0);
  X.fillStyle = wHdLg(X, 0, 0, 0, GY + VY, [0, C[0], 0.18, C[1], 0.4, C[2], 0.62, C[3], 1, C[4]]); X.fillRect(0, 0, W, H);
  X.fillStyle = wHdRg(X, MX, MY, 6, 150, [0, 'rgba(214,224,120,0.42)', 0.25, 'rgba(170,182,78,0.2)', 1, 'rgba(120,130,50,0)']); X.fillRect(0, 0, W, H);
  /* banks of cloud standing in the moonlight: dark bodies, the edge toward the moon lit */
  for (let k = 0; k < 10; k++) { const cx = hash(k, 851) * W, cy = 18 + hash(k, 852) * 150, hw = 50 + hash(k, 853) * 90, th = 7 + hash(k, 854) * 12, dm = hypot(cx - MX, cy - MY), near = clamp(1 - dm / 330, 0, 1), sd = cx < MX ? 1 : -1, pts = [], n = 9; for (let q = 0; q <= n; q++) { const u = q / n; pts.push([cx - hw + u * hw * 2, cy - sin(u * PI) * th * (0.7 + 0.5 * hash(k * 7 + q, 855))]); } for (let q = n - 1; q > 0; q--) { const u = q / n; pts.push([cx - hw + u * hw * 2, cy + sin(u * PI) * th * 0.35]); }
    const P = new Path2D(); wHdBlob(P, pts, 0.6); const bodyG = wHdLg(X, 0, cy - th, 0, cy + th * 0.5, [0, 'rgba(15,19,7,0.92)', 0.55, 'rgba(26,31,10,0.88)', 1, 'rgba(66,72,25,0.6)']); X.fillStyle = bodyG; X.fill(P); X.save(); X.clip(P); X.fillStyle = 'rgba(214,222,134,' + (0.22 + 0.6 * near) + ')'; X.fill(P); X.translate(-sd * 1.4, 2.6 + near * 1.6); X.fillStyle = 'rgba(15,19,7,1)'; X.fill(P); X.fillStyle = bodyG; X.fill(P); X.restore(); }
  X.fillStyle = wHdLg(X, 0, 0, 0, 90, [0, 'rgba(4,6,2,0.55)', 1, 'rgba(4,6,2,0)']); X.fillRect(0, 0, W, 90);
  X.fillStyle = wHdRg(X, MX, MY, 4, 90, [0, 'rgba(232,238,150,0.4)', 0.3, 'rgba(190,200,96,0.16)', 1, 'rgba(120,130,50,0)']); X.fillRect(MX - 90, MY - 90, 180, 180);
  /* the moon: a pale disc, shaded on the lower left, three seas, a thin veil across it */
  const D = new Path2D(); D.arc(MX, MY, 14, 0, 6.2832); X.fillStyle = '#eef2b8'; X.fill(D); X.save(); X.clip(D); X.fillStyle = wHdRg(X, MX + 5, MY - 5, 2, 22, [0, 'rgba(250,252,214,1)', 0.5, WPLC.moon, 1, '#8f9650']); X.fillRect(MX - 14, MY - 14, 28, 28);
  X.fillStyle = 'rgba(120,128,62,0.55)'; for (const [dx, dy, rx, ry, a] of [[-4, -3, 4.2, 3, 0.4], [3.5, 2.5, 3.2, 2.4, -0.3], [-2, 5.5, 2.6, 1.7, 0.2], [5, -5.5, 1.6, 1.2, 0]]) { X.beginPath(); X.ellipse(MX + dx, MY + dy, rx, ry, a, 0, 6.2832); X.fill(); } X.restore();
  X.strokeStyle = 'rgba(232,238,170,0.5)'; X.lineWidth = 0.5; X.stroke(D);
  for (const [y, x0, x1, a] of [[MY + 4, MX - 44, MX + 30, 0.34], [MY - 7, MX - 12, MX + 52, 0.2], [MY + 10, MX - 10, MX + 60, 0.3]]) { const P = new Path2D(); P.moveTo(x0, y); P.bezierCurveTo(x0 + (x1 - x0) * 0.3, y - 2.6, x0 + (x1 - x0) * 0.7, y - 2.2, x1, y); P.bezierCurveTo(x0 + (x1 - x0) * 0.7, y + 1.8, x0 + (x1 - x0) * 0.3, y + 2.2, x0, y); X.fillStyle = 'rgba(40,48,16,' + a + ')'; X.fill(P); }
  return { c }; }
/* a deck of miasma: long lens-shaped strata, dark above, lit from under by the town */
function wPlDeck(v) { const s = WHDS.s, w = 800, hh = 84, c = wHdMk(w * s, hh * s), X = c.getContext('2d'); X.setTransform(s, 0, 0, s, 0, 0);
  for (let k = 0; k < 11; k++) { const cx = hash(k, 861 + v * 10) * w, cy = 12 + hash(k, 862 + v * 10) * (hh - 26), hw = 60 + hash(k, 863 + v * 10) * 110, th = 3.5 + hash(k, 864 + v) * 6, a = 0.5 + hash(k, 865) * 0.4;
    for (const o of [-w, 0, w]) { const x = cx + o; if (x + hw < 0 || x - hw > w) continue; const P = new Path2D(); P.moveTo(x - hw, cy); P.bezierCurveTo(x - hw * 0.5, cy - th * 1.5, x + hw * 0.4, cy - th * 1.3, x + hw, cy - th * 0.2); P.bezierCurveTo(x + hw * 0.5, cy + th * 0.9, x - hw * 0.4, cy + th * 1.1, x - hw, cy); X.fillStyle = wHdLg(X, 0, cy - th * 1.3, 0, cy + th, [0, 'rgba(10,14,5,' + a + ')', 0.6, 'rgba(26,32,10,' + a + ')', 1, v ? 'rgba(104,112,40,' + a * 0.9 + ')' : 'rgba(70,78,26,' + a * 0.8 + ')']); X.fill(P); } }
  return { c, w, h: hh, v: v ? 7 : 3, r: v ? 0.03 : 0.015, y: v ? 96 : 20 }; }
function wPlFar() { const w = 640, TAU = 6.2832; return wHdPlane(w, -24, 218, 0.06, 0, X => { const P = new Path2D(), lit = new Path2D(); let x = 0, k = 0;
    while (x < w) { const bw = 15 + hash(k, 871) * 18, wt = 180 + hash(k, 872) * 14, gh = 7 + hash(k, 873) * 9; P.moveTo(x, 204); P.lineTo(x, wt); P.lineTo(x + bw / 2, wt - gh); P.lineTo(x + bw, wt); P.lineTo(x + bw, 204); P.closePath(); if (hash(k, 874) < 0.5) P.rect(x + bw * 0.6, wt - gh - 3, 2.4, gh); lit.moveTo(x + bw / 2, wt - gh); lit.lineTo(x + bw, wt); if (hash(k, 875) < 0.4) lit.rect(x + bw * 0.3, wt + 4, 1.4, 1.8); x += bw - 2; k++; }
    for (const [sx, sy, bw] of [[150, 52, 15], [432, 78, 12], [560, 104, 9]]) { P.moveTo(sx - bw / 2, 204); P.lineTo(sx - bw / 2, sy + 44); P.lineTo(sx - bw / 2 - 1.5, sy + 42); P.lineTo(sx, sy); P.lineTo(sx + bw / 2 + 1.5, sy + 42); P.lineTo(sx + bw / 2, sy + 44); P.lineTo(sx + bw / 2, 204); P.closePath(); P.rect(sx - 0.4, sy - 6, 0.8, 7); P.rect(sx - 2, sy - 4, 4, 0.8); lit.moveTo(sx, sy); lit.lineTo(sx + bw / 2 + 1.5, sy + 42); lit.rect(sx - 1, sy + 54, 2, 5); }
    /* the mill on the dike, its sails stopped */
    { const mx = 300, my = 40; P.rect(mx - 30, 196, 60, 8); P.moveTo(mx - 17, 204); P.lineTo(mx - 6.5, my); P.lineTo(mx, my - 6); P.lineTo(mx + 6.5, my); P.lineTo(mx + 17, 204); lit.moveTo(mx + 6.5, my); lit.lineTo(mx + 15, 180); P.closePath(); for (let q = 0; q < 4; q++) { const a = 0.5 + q * TAU / 4, ex = mx + cos(a) * 46, ey = my - 2 + sin(a) * 46, nx = -sin(a) * 5, ny = cos(a) * 5; lit.moveTo(mx + cos(a) * 8, my - 2 + sin(a) * 8); lit.lineTo(ex, ey); P.moveTo(mx, my - 2); P.lineTo(ex, ey); P.lineTo(ex + nx, ey + ny); P.lineTo(mx + cos(a) * 7 + nx, my - 2 + sin(a) * 7 + ny); P.closePath(); } }
    X.fillStyle = wHdLg(X, 0, 50, 0, 204, [0, '#4a521e', 1, '#6a722a']); X.fill(P); X.strokeStyle = 'rgba(150,160,74,0.55)'; X.lineWidth = 0.6; X.stroke(lit); X.fillStyle = 'rgba(226,220,110,0.8)'; X.fill(lit);
    /* the far bank and the dead water in front of it */
    X.fillStyle = '#3c441a'; X.fillRect(0, 202, w, 3); X.fillStyle = wHdLg(X, 0, 204, 0, 218, [0, '#69712a', 0.5, '#4f5720', 1, '#3a4118']); X.fillRect(0, 204, w, 14);
    X.fillStyle = 'rgba(214,220,140,0.5)'; for (let q = 0; q < 40; q++) { const gx = hash(q, 881) * w, gy = 205.5 + hash(q, 882) * 11, gw = 3 + hash(q, 883) * 9; X.beginPath(); X.ellipse(gx, gy, gw, 0.3, 0, 0, TAU); X.fill(); }
    /* the smoke of the pyres, standing in the still air */
    for (const [fx, fy] of [[96, 197], [318, 196], [470, 197]]) { const S2 = new Path2D(); S2.moveTo(fx - 1.5, fy - 4); S2.bezierCurveTo(fx - 6, fy - 30, fx + 8, fy - 46, fx + 3, fy - 78); S2.lineTo(fx + 14, fy - 78); S2.bezierCurveTo(fx + 16, fy - 44, fx + 3, fy - 28, fx + 1.5, fy - 4); S2.closePath(); X.fillStyle = wHdLg(X, 0, fy - 78, 0, fy, [0, 'rgba(40,46,22,0)', 0.3, 'rgba(40,46,22,0.5)', 1, 'rgba(60,56,26,0.7)']); X.fill(S2); } }); }
function wPlPyres(off) { const w = 640; for (const [fx, fy, sd] of [[96, 197, 0], [318, 196, 2], [470, 197, 4]]) { let X = fx - (((off % w) + w) % w); for (; X < W + 20; X += w) { if (X < -20) continue; const f = 0.75 + 0.25 * sin(time * 9 + sd) * sin(time * 5.3 + sd * 2); wHdGlow(X, fy - 2, 12, '255,150,50', 0.5 * f); g.fillStyle = '#ff7a2a'; g.beginPath(); g.moveTo(X - 2, fy); g.quadraticCurveTo(X - 2.2, fy - 3, X + 0.5 * sin(time * 7 + sd), fy - 5 - 1.4 * f); g.quadraticCurveTo(X + 2.2, fy - 3, X + 2, fy); g.fill(); g.fillStyle = '#ffe9a0'; g.beginPath(); g.ellipse(X, fy - 1.2, 0.7, 1.3, 0, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(255,170,70,0.5)'; g.fillRect(X - 3, fy + 8, 6, 0.5); g.fillRect(X - 2, fy + 10, 4, 0.5); } } }
function wPlAqueduct() { const w = 720; return wHdPlane(w, 60, 218, 0.2, 0, X => { const P = new Path2D(), lit = new Path2D(), top = 78, sp = 72, pw = 12;
    P.rect(0, top, 372, 9); P.rect(432, top, w - 432, 9); P.rect(0, top - 3, 372, 1.4); P.rect(432, top - 3, w - 432, 1.4); for (let x = 3; x < w; x += 6) if (x < 370 || x > 434) P.rect(x, top - 2, 1.2, 2);
    for (let k = 0; k < w / sp; k++) { const x = k * sp, brk = k === 5; P.rect(x, top + 8, pw, 140); lit.rect(x + pw - 1.6, top + 9, 1.6, 140); if (brk) continue; const a = x + pw, b = x + sp, r = (b - a) / 2, cy = top + 9 + r; P.moveTo(a, top + 8); P.lineTo(b, top + 8); P.lineTo(b, cy); P.arc(a + r, cy, r, 0, PI, true); P.closePath(); }
    P.moveTo(372, top - 3); P.lineTo(378, top + 2); P.lineTo(374, top + 7); P.lineTo(381, top + 14); P.lineTo(372, top + 22); P.closePath(); P.moveTo(432, top - 3); P.lineTo(425, top + 4); P.lineTo(429, top + 12); P.lineTo(432, top + 20); P.closePath();
    X.fillStyle = wHdLg(X, 0, 70, 0, 216, [0, '#333a15', 0.55, '#444c1b', 1, '#626a28']); X.fill(P); X.fillStyle = 'rgba(180,190,92,0.34)'; X.fill(lit); X.fillRect(0, top - 3, 372, 0.7); X.fillRect(432, top - 3, w - 432, 0.7);
    /* weed hanging from the channel, the fallen span lying in the water */
    X.strokeStyle = 'rgba(30,38,14,0.9)'; X.lineWidth = 0.7; X.beginPath(); for (let q = 0; q < 46; q++) { const hx = hash(q, 891) * w; if (hx > 368 && hx < 436) continue; X.moveTo(hx, top + 9); X.quadraticCurveTo(hx + 1, top + 13, hx + 0.4, top + 12 + hash(q, 892) * 14); } X.stroke();
    const R = new Path2D(); wHdBlob(R, [[378, 216], [386, 203], [402, 199], [420, 204], [432, 216]], 0.5); X.fillStyle = '#3f471a'; X.fill(R); }); }
function wPlRoofs() { const w = 760; return wHdPlane(w, 108, 218, 0.45, 0, X => { const P = new Path2D(), lit = new Path2D(), win = new Path2D(); let x = -10, k = 0;
    while (x < w - 20) { const bw = 44 + hash(k, 901) * 40, wt = 158 + hash(k, 902) * 26, gh = bw * (0.3 + hash(k, 903) * 0.16), ov = 3; P.moveTo(x, 218); P.lineTo(x, wt); P.lineTo(x - ov, wt); P.lineTo(x + bw / 2, wt - gh); P.lineTo(x + bw + ov, wt); P.lineTo(x + bw, wt); P.lineTo(x + bw, 218); P.closePath(); lit.moveTo(x + bw / 2, wt - gh); lit.lineTo(x + bw + ov, wt);
      const cx = x + bw * (0.2 + hash(k, 904) * 0.5); P.rect(cx, wt - gh - 5, 5, gh + 4); P.rect(cx - 1, wt - gh - 6, 7, 1.6); for (let q = 0; q < 3; q++) if (hash(k * 3 + q, 905) < 0.3) win.rect(x + 8 + q * (bw - 16) / 3, wt + 7, 3.4, 5); x += bw + (hash(k, 906) < 0.3 ? 14 : -3); k++; }
    X.fillStyle = wHdLg(X, 0, 120, 0, 218, [0, '#161b09', 0.6, '#20260d', 1, '#3b431a']); X.fill(P); X.strokeStyle = 'rgba(134,144,62,0.6)'; X.lineWidth = 0.8; X.lineCap = 'round'; X.stroke(lit); X.fillStyle = 'rgba(206,196,84,0.75)'; X.fill(win);
    X.fillStyle = wHdLg(X, 0, 180, 0, 218, [0, 'rgba(' + WPLC.hz + ',0)', 1, 'rgba(' + WPLC.hz + ',0.5)']); X.fillRect(0, 180, w, 38); }); }
function wPlBetween(cx) { const S = WHDS, P = S.pl;
  if (S.sky) g.drawImage(S.sky.c, 0, -VY, W, H); else { g.fillStyle = WPLC.sky[2]; g.fillRect(0, -VY, W, H); }
  if (S.cl) for (const c of S.cl) if (c) wHdTile(c, time * c.v + camX * c.r, c.y - VY);
  if (P) { if (P.far) { wHdTile(P.far, camX * 0.06, P.far.y); wPlPyres(camX * 0.06); } if (P.mid) wHdTile(P.mid, camX * 0.2, P.mid.y); if (P.near) wHdTile(P.near, camX * 0.45, P.near.y); }
  g.fillStyle = S.hz || (S.hz = wHdLg(g, 0, GY - 120, 0, GY + 2, [0, 'rgba(' + WPLC.hz + ',0)', 0.6, 'rgba(' + WPLC.hz + ',0.14)', 1, 'rgba(' + WPLC.hz + ',0.3)'])); g.fillRect(0, GY - 120, W, 122);
  wHdHall(cx); }

/* ---------- the street front ---------- */
function wPlFronts() { const fr = []; let x = -30, n = 0; while (x < L) { const w = 84 + floor(hash(n, 501) * 58), st = 2 + floor(hash(n, 502) * 2.6), gap = n > 0 && hash(n, 503) < 0.45 ? 30 + floor(hash(n, 504) * 22) : 0, ln = (hash(n, 505) - 0.5) * 0.075; fr.push({ x, w, st, n, ln }); x += w + gap; n++; } return fr; }
function wPlWindow(X, wx, wy, on, kind, sd) { const wd = wHdM(MWOOD), F = new Path2D(); wHdRR(F, wx - 1.2, wy - 1.2, 11.4, 15.4, 0.6); X.fillStyle = '#0a0b05'; X.fill(F);
  const G = new Path2D(); G.rect(wx, wy, 9, 13);
  if (on) { X.fillStyle = wHdLg(X, 0, wy, 0, wy + 13, [0, '#fff6a8', 0.5, '#e9d552', 1, '#a88a22']); X.fill(G); X.fillStyle = wHdRg(X, wx + 4.5, wy + 5, 0, 7, [0, 'rgba(255,255,226,0.9)', 1, 'rgba(255,240,150,0)']); X.fill(G); }
  else { X.fillStyle = wHdLg(X, 0, wy, 0, wy + 13, [0, '#10140a', 1, '#070904']); X.fill(G); X.save(); X.clip(G); X.fillStyle = 'rgba(150,162,84,0.3)'; X.beginPath(); X.moveTo(wx + 5, wy); X.lineTo(wx + 8, wy); X.lineTo(wx + 3, wy + 13); X.lineTo(wx + 1, wy + 13); X.fill(); X.restore(); }
  X.fillStyle = on ? '#3a2c10' : wd(1); X.fillRect(wx + 4, wy, 1, 13); X.fillRect(wx, wy + 6, 9, 1);
  wPlBox(X, wx - 2.4, wy + 13, 13.8, 2, wd, 0.4);
  if (kind < 0.2) { const Sh = new Path2D(); wHdRR(Sh, wx - 5.6, wy - 1, 4.4, 15, 0.4); wHdToonR(X, Sh, wd(3), wd(5), wd(1), 0.4, 0.6, 1); X.fillStyle = wd(1); X.fillRect(wx - 5.2, wy + 4, 3.6, 0.6); X.fillRect(wx - 5.2, wy + 9, 3.6, 0.6); }
  else if (kind < 0.3) { const B = new Path2D(); wPlBar(B, wx - 1.6, wy + 3, wx + 10, wy + 9, 2.2); wPlBar(B, wx - 1.6, wy + 11, wx + 10, wy + 5, 2.2); wHdToonR(X, B, wd(3), wd(5), wd(1), 0.4, 0.5, 1); } }
function wPlHouse(X, f, lit) { const { x, w, st, n, ln } = f, sn = wHdM(MSTONE), wd = wHdM(MWOOD), wl = wHdM(MWALL), rg = wHdM(MRAG), ir = wHdM(MIRON), ms = wHdM(MMOSS), bl = wHdM(MBLO), wt = GY - 44 - (st - 1) * 36, RIM = WPLC.rim;
  X.save(); X.transform(1, 0, -ln, 1, ln * GY, 0);
  /* the ground storey: coursed stone, the door, a barred cellar light, the high-water mark */
  { const P = new Path2D(); P.rect(x, GY - 44, w, 46); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(P); X.fillStyle = wHdLg(X, 0, GY - 44, 0, GY, [0, sn(3), 0.7, sn(2), 1, sn(1)]); X.fill(P); X.save(); X.clip(P);
    for (let rw = 0; rw < 6; rw++) for (let bx = -1; bx < w / 14 + 1; bx++) { const h0 = hash(bx + n * 7, rw), x0 = x + bx * 14 - (rw % 2) * 7; if (h0 < 0.3 || h0 > 0.86) { X.fillStyle = h0 < 0.3 ? wHdA(sn(4), 0.5) : wHdA(sn(1), 0.45); const B = new Path2D(); wHdRR(B, x0 + 0.6, GY - 44 + rw * 8 + 0.4, 12.8, 6.8, 1); X.fill(B); } }
    X.strokeStyle = wHdA(sn(0), 0.75); X.lineWidth = 0.55; X.beginPath(); for (let rw = 1; rw < 6; rw++) { X.moveTo(x, GY - 44 + rw * 8 - 0.3); X.lineTo(x + w, GY - 44 + rw * 8 - 0.3); } for (let rw = 0; rw < 6; rw++) for (let bx = x - (rw % 2) * 7; bx < x + w; bx += 14) { X.moveTo(bx, GY - 44 + rw * 8); X.lineTo(bx, GY - 37 + rw * 8); } X.stroke();
    X.strokeStyle = wHdA(sn(5), 0.3); X.lineWidth = 0.4; X.beginPath(); for (let rw = 0; rw < 6; rw++) { X.moveTo(x, GY - 44 + rw * 8 + 0.4); X.lineTo(x + w, GY - 44 + rw * 8 + 0.4); } X.stroke();
    X.fillStyle = wHdLg(X, x, 0, x + w, 0, [0, 'rgba(0,0,0,0.34)', 0.25, 'rgba(0,0,0,0)', 0.9, 'rgba(0,0,0,0)', 1, wHdA(RIM, 0.2)]); X.fillRect(x, GY - 44, w, 46);
    /* algae to the flood line */
    const A = new Path2D(); A.moveTo(x, GY + 2); for (let px = x; px <= x + w; px += 3) A.lineTo(px, GY - 8 - fbm(px * 0.09 + n, 3) * 12 - sin(px * 0.9) * 0.8); A.lineTo(x + w, GY + 2); A.closePath(); X.fillStyle = wHdLg(X, 0, GY - 20, 0, GY, [0, wHdA(ms(3), 0.75), 0.25, wHdA(ms(2), 0.8), 1, wHdA(ms(1), 0.92)]); X.fill(A); X.strokeStyle = wHdA(ms(4), 0.6); X.lineWidth = 0.5; X.stroke(A); X.restore(); }
  const dx = x + 10 + floor(hash(n, 512) * (w - 40));
  { const Fr = new Path2D(); Fr.moveTo(dx - 2.5, GY + 0.5); Fr.lineTo(dx - 2.5, GY - 30); Fr.quadraticCurveTo(dx + 8, GY - 39, dx + 18.5, GY - 30); Fr.lineTo(dx + 18.5, GY + 0.5); Fr.closePath(); wHdToonR(X, Fr, sn(3), sn(5), sn(1), 0.6, 0.8, 1);
    const D = new Path2D(); D.moveTo(dx, GY + 0.5); D.lineTo(dx, GY - 28.5); D.quadraticCurveTo(dx + 8, GY - 35.5, dx + 16, GY - 28.5); D.lineTo(dx + 16, GY + 0.5); D.closePath(); X.fillStyle = wHdLg(X, dx, 0, dx + 16, 0, [0, wd(1), 0.7, wd(2), 1, wd(3)]); X.fill(D); X.save(); X.clip(D); X.strokeStyle = wHdA(wd(0), 0.9); X.lineWidth = 0.6; X.beginPath(); for (let q = 1; q < 4; q++) { X.moveTo(dx + q * 4, GY - 36); X.lineTo(dx + q * 4, GY); } X.stroke(); X.fillStyle = 'rgba(0,0,0,0.3)'; X.fillRect(dx, GY - 36, 16, 7); X.restore();
    for (const sy of [GY - 25, GY - 9]) wPlBox(X, dx + 0.4, sy, 15.2, 1.5, ir, 0.4, 0); X.fillStyle = ir(5); X.beginPath(); X.arc(dx + 13, GY - 16.5, 0.9, 0, 6.2832); X.fill();
    if (hash(n, 513) < 0.7) { X.strokeStyle = bl(4); X.lineCap = 'round'; X.lineWidth = 2; X.beginPath(); X.moveTo(dx + 8, GY - 23); X.lineTo(dx + 8, GY - 12); X.moveTo(dx + 3.6, GY - 19); X.lineTo(dx + 12.6, GY - 19.4); X.stroke(); X.strokeStyle = bl(3); X.lineWidth = 0.7; X.beginPath(); X.moveTo(dx + 8.2, GY - 12); X.lineTo(dx + 8.5, GY - 7.4); X.moveTo(dx + 4, GY - 18.4); X.lineTo(dx + 4.1, GY - 15.6); X.stroke(); X.lineCap = 'butt'; }
    if (hash(n, 514) < 0.45) { const B = new Path2D(); wPlBar(B, dx - 3.4, GY - 14, dx + 19, GY - 20, 2.6); wPlBar(B, dx - 3.4, GY - 27, dx + 19, GY - 24, 2.6); wHdToonR(X, B, wd(3), wd(5), wd(1), 0.5, 0.6, 1); X.fillStyle = ir(5); for (const [nx, ny] of [[dx - 2, GY - 14.2], [dx + 17.6, GY - 19.6], [dx - 2, GY - 26.8], [dx + 17.6, GY - 24.2]]) { X.beginPath(); X.arc(nx, ny, 0.5, 0, 6.2832); X.fill(); } }
    const cw = dx > x + w / 2 ? x + 8 : x + w - 20, C2 = new Path2D(); wHdRR(C2, cw, GY - 14, 12, 8, 1); X.fillStyle = sn(0); X.fill(C2); X.fillStyle = '#060804'; X.fillRect(cw + 1, GY - 13, 10, 6); X.fillStyle = ir(3); for (let q = 2.4; q < 10; q += 3) X.fillRect(cw + q, GY - 13, 0.9, 6); }
  /* the timber storeys, each jettied out over the one below */
  for (let s = 1; s < st; s++) { const y0 = GY - 44 - s * 36, xa = x - s, xb = x + w + s, np = max(3, round((xb - xa) / 19)), pw = (xb - xa) / np, Tm = new Path2D(), wins = [];
    X.fillStyle = 'rgba(0,0,0,0.42)'; X.fillRect(xa + 1, y0 + 36, xb - xa - 2, 2.4); X.fillStyle = wHdLg(X, 0, y0 + 38, 0, y0 + 46, [0, 'rgba(0,0,0,0.4)', 1, 'rgba(0,0,0,0)']); X.fillRect(xa + 2, y0 + 38, xb - xa - 4, 8);
    const Pl = new Path2D(); Pl.rect(xa, y0, xb - xa, 36); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(Pl);
    for (let p = 0; p < np; p++) { const px = round(xa + p * pw), pe = round(xa + (p + 1) * pw), tn = hash(n * 5 + p, s) < 0.3 ? 2 : hash(n * 5 + p, s + 9) < 0.4 ? 4 : 3, kind = hash(n * 3 + p, s * 7), brace = (p === 0 || p === np - 1) && kind > 0.4;
      X.fillStyle = wHdLg(X, 0, y0, 0, y0 + 36, [0, wl(tn - 1), 0.3, wl(tn), 1, wMix(wl(tn), wl(tn - 1), 0.5)]); X.fillRect(px, y0, pe - px, 36);
      for (let q = 0; q < 5; q++) if (hash(q + p, n * 3 + s) < 0.45) { const sx = px + 2 + hash(p * 3 + q, n + s) * (pe - px - 4), sl = 5 + hash(q, p + n) * 16; X.fillStyle = wHdLg(X, 0, y0 + 3, 0, y0 + 3 + sl, [0, wHdA(wl(0), 0.5), 1, wHdA(wl(0), 0)]); X.fillRect(sx - 0.7, y0 + 3, 1.4, sl); }
      if (brace) wPlBar(Tm, p === 0 ? px + 2.5 : pe - 2.5, y0 + 33, p === 0 ? pe - 1.5 : px + 1.5, y0 + 4, 2.2); else if (kind < 0.62 && pe - px > 12) wins.push([px + ((pe - px - 9) >> 1), y0 + 10, hash(n * 11 + p, s * 13) < 0.2, kind, p]);
      Tm.rect(px, y0, 2.2, 36); }
    Tm.rect(xb - 2.2, y0, 2.2, 36); Tm.rect(xa, y0, xb - xa, 2.4); Tm.rect(xa, y0 + 33, xb - xa, 3); wHdToonR(X, Tm, wd(2), wd(4), wd(0), 0.45, 0.6, 0);
    X.fillStyle = wHdA(RIM, 0.22); X.fillRect(xb - 0.8, y0, 0.8, 36); X.fillStyle = wHdLg(X, 0, y0, 0, y0 + 9, [0, 'rgba(0,0,0,0.45)', 1, 'rgba(0,0,0,0)']); X.fillRect(xa, y0 + 2.4, xb - xa, 7);
    for (let jx = xa + 2; jx < xb - 1; jx += 6) { const J = new Path2D(); wHdRR(J, jx, y0 + 35.6, 3, 2.6, 0.5); wHdToonR(X, J, wd(3), wd(5), wd(1), 0.35, 0.4, 1); }
    for (const [wx, wy, on, kind] of wins) { wPlWindow(X, wx, wy, on, kind, n); if (on && lit) lit.push([wx + 4.5 + ln * (GY - wy - 6), wy + 6]); } }
  /* the roof */
  const j = st - 1, ra = x - j - 3, rb = x + w + j + 3, mid = (ra + rb) / 2, gable = hash(n, 511) < 0.55, roofH = 18 + floor(hash(n, 510) * 16);
  X.fillStyle = wHdLg(X, 0, wt, 0, wt + 7, [0, 'rgba(0,0,0,0.5)', 1, 'rgba(0,0,0,0)']); X.fillRect(x - j, wt + 0.5, w + j * 2, 7);
  const cx2 = ra + 8 + floor(hash(n, 516) * (rb - ra - 24)), ct = wt - (gable ? round((rb - ra) * 0.42 * (1 - abs(cx2 + 4 - mid) / ((rb - ra) / 2))) : roofH) - 10;
  { const C2 = new Path2D(); C2.rect(cx2, ct, 8, 16); wHdRR(C2, cx2 - 1, ct - 0.4, 10, 2.4, 0.5); wHdRR(C2, cx2 + 2, ct - 3.2, 4, 3.2, 0.6); wHdToonR(X, C2, sn(2), sn(4), sn(0), 0.6, 1.4, 1); X.strokeStyle = wHdA(sn(0), 0.7); X.lineWidth = 0.5; X.beginPath(); X.moveTo(cx2, ct + 5.5); X.lineTo(cx2 + 8, ct + 5.5); X.moveTo(cx2, ct + 10.5); X.lineTo(cx2 + 8, ct + 10.5); X.stroke(); }
  if (gable) { const hh = min(wt - 4, round((rb - ra) * 0.42)), G = new Path2D(); G.moveTo(ra + 2, wt + 0.5); G.lineTo(mid, wt - hh + 2); G.lineTo(rb - 2, wt + 0.5); G.closePath(); X.fillStyle = wHdLg(X, ra, 0, rb, 0, [0, wl(1), 0.5, wl(2), 1, wl(3)]); X.fill(G); X.save(); X.clip(G); X.fillStyle = wHdLg(X, 0, wt - hh, 0, wt, [0, 'rgba(0,0,0,0.5)', 0.5, 'rgba(0,0,0,0.12)', 1, 'rgba(0,0,0,0)']); X.fillRect(ra, wt - hh, rb - ra, hh); X.restore();
    const Tm = new Path2D(); Tm.rect(mid - 1.1, wt - hh + 8, 2.2, hh - 10); wPlBar(Tm, mid - (rb - ra) * 0.2, wt - 2.5, mid, wt - hh * 0.55, 2); wPlBar(Tm, mid + (rb - ra) * 0.2, wt - 2.5, mid, wt - hh * 0.55, 2); Tm.rect(ra + 3, wt - 2.6, rb - ra - 6, 3); wHdToonR(X, Tm, wd(2), wd(4), wd(0), 0.45, 0.6, 0);
    X.fillStyle = '#070904'; X.beginPath(); X.arc(mid, wt - hh * 0.3, 3.1, 0, 6.2832); X.fill(); X.strokeStyle = wd(3); X.lineWidth = 0.8; X.stroke(); X.fillStyle = 'rgba(150,162,84,0.5)'; X.beginPath(); X.ellipse(mid + 1, wt - hh * 0.3 - 1.2, 0.9, 0.5, 0.6, 0, 6.2832); X.fill();
    /* barge boards: the moon side catches the light */
    const BL = new Path2D(), BR = new Path2D(); BL.moveTo(ra - 1, wt + 1.2); BL.lineTo(mid, wt - hh - 1.4); BL.lineTo(mid, wt - hh + 3); BL.lineTo(ra + 3.4, wt + 1.2); BL.closePath(); BR.moveTo(rb + 1, wt + 1.2); BR.lineTo(mid, wt - hh - 1.4); BR.lineTo(mid, wt - hh + 3); BR.lineTo(rb - 3.4, wt + 1.2); BR.closePath();
    X.strokeStyle = '#050603'; X.lineWidth = 1; X.lineJoin = 'round'; X.stroke(BL); X.stroke(BR); X.fillStyle = rg(1); X.fill(BL); X.fillStyle = rg(3); X.fill(BR); X.strokeStyle = wMix(rg(5), RIM, 0.5); X.lineWidth = 0.7; X.beginPath(); X.moveTo(mid + 0.4, wt - hh - 1); X.lineTo(rb + 0.6, wt + 0.8); X.stroke();
    const Fi = new Path2D(); Fi.rect(mid - 0.8, wt - hh - 7, 1.6, 7); Fi.rect(mid - 3, wt - hh - 5, 6, 1.1); X.fillStyle = ir(3); X.fill(Fi); }
  else { const ins = roofH * 0.35, R2 = new Path2D(); R2.moveTo(ra, wt + 0.6); R2.lineTo(ra + ins, wt - roofH); R2.lineTo(rb - ins, wt - roofH); R2.lineTo(rb, wt + 0.6); R2.closePath(); X.strokeStyle = '#050603'; X.lineWidth = 1; X.lineJoin = 'round'; X.stroke(R2); X.fillStyle = wHdLg(X, 0, wt - roofH, 0, wt, [0, rg(3), 0.5, rg(2), 1, rg(1)]); X.fill(R2); X.save(); X.clip(R2);
    X.strokeStyle = wHdA(rg(0), 0.8); X.lineWidth = 0.5; X.beginPath(); for (let y = 3; y < roofH; y += 3) { X.moveTo(ra, wt - roofH + y); X.lineTo(rb, wt - roofH + y); } X.stroke(); X.strokeStyle = wHdA(rg(0), 0.45); X.beginPath(); for (let y = 0; y < roofH; y += 3) for (let tx = ra + ((y / 3) % 2) * 2; tx < rb; tx += 4) { X.moveTo(tx, wt - roofH + y); X.lineTo(tx, wt - roofH + y + 3); } X.stroke();
    for (let q = 0; q < w / 9; q++) { const tx = ra + hash(q, n + 517) * (rb - ra), ty = wt - roofH + 3 * floor(hash(q, n + 518) * roofH / 3); X.fillStyle = hash(q, n) < 0.5 ? wHdA(rg(4), 0.5) : wHdA(ms(2), 0.55); X.fillRect(tx, ty, 4, 3); }
    X.fillStyle = wHdLg(X, ra, 0, rb, 0, [0, 'rgba(0,0,0,0.35)', 0.4, 'rgba(0,0,0,0)', 1, wHdA(RIM, 0.16)]); X.fillRect(ra, wt - roofH, rb - ra, roofH + 1); X.restore();
    X.strokeStyle = wMix(rg(5), RIM, 0.5); X.lineWidth = 0.8; X.beginPath(); X.moveTo(ra + ins, wt - roofH + 0.4); X.lineTo(rb - ins, wt - roofH + 0.4); X.lineTo(rb - 0.3, wt + 0.3); X.stroke();
    const dxx = ra + 12 + floor(hash(n, 515) * (rb - ra - 40)), Dm = new Path2D(); Dm.rect(dxx, wt - 15, 14, 14); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(Dm); X.fillStyle = wHdLg(X, dxx, 0, dxx + 14, 0, [0, wl(2), 1, wl(4)]); X.fill(Dm); X.fillStyle = '#070904'; X.fillRect(dxx + 3, wt - 12, 8, 8.5); X.fillStyle = wd(2); X.fillRect(dxx + 6.5, wt - 12, 1, 8.5); X.fillRect(dxx + 3, wt - 8, 8, 0.8);
    const Dr = new Path2D(); Dr.moveTo(dxx - 2.4, wt - 15); Dr.lineTo(dxx + 7, wt - 22.4); Dr.lineTo(dxx + 16.4, wt - 15); Dr.closePath(); wHdToonR(X, Dr, rg(2), wMix(rg(5), RIM, 0.4), rg(1), 0.6, 0.8, 1); }
  X.restore(); }
function wPlShroud(X, x, y, sd, tilt = 0) { /* a body sewn in its sheet, 24 long, lying with the head on the left or right */ const rg = wHdM(MRAG), fl = hash(sd, 541) < 0.5 ? 1 : -1; X.save(); X.translate(x + 12, y + 7); X.rotate(tilt); X.scale(fl, 1);
  const P = new Path2D(); wHdBlob(P, [[-12, 0], [-11.4, -3.4], [-8.6, -5.2], [-5.6, -4], [-2, -5.4], [4, -4.8], [9, -3.6], [12, -4.6], [12.4, 0]], 0.5); wHdToonR(X, P, rg(3), rg(5), rg(1), 0.6, 0.9, 1);
  X.strokeStyle = wHdA(rg(0), 0.8); X.lineWidth = 0.6; X.beginPath(); for (const bx of [-6.2, 0.5, 7]) { X.moveTo(bx, -0.2); X.quadraticCurveTo(bx + 0.9, -2.6, bx + 0.2, -4.9); } X.stroke(); if (sd % 3 === 0) { X.fillStyle = wHdA(WCT[MBLO + 2], 0.8); X.beginPath(); X.ellipse(-3 + (sd % 5), -2.6, 2.2, 1.3, 0.2, 0, 6.2832); X.fill(); } X.restore(); }
function wPlAlley(X, gp, kinds) { const [gx, gw, k] = gp, sn = wHdM(MSTONE), ms = wHdM(MMOSS), wd = wHdM(MWOOD), ir = wHdM(MIRON), rg = wHdM(MRAG), cx = gx + (gw >> 1);
  /* the parapet over the water */
  const P = new Path2D(); P.rect(gx - 2, 184, gw + 4, GY - 183); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(P); X.fillStyle = wHdLg(X, 0, 184, 0, GY, [0, sn(3), 1, sn(1)]); X.fill(P); X.fillStyle = sn(5); X.fillRect(gx - 2, 184, gw + 4, 1); X.fillStyle = sn(4); X.fillRect(gx - 2, 185, gw + 4, 0.8); X.fillStyle = wHdA(sn(0), 0.7); X.fillRect(gx - 2, 191.6, gw + 4, 0.6); for (let px = gx + 4; px < gx + gw; px += 8) X.fillRect(px, 186, 0.6, 5.6);
  for (let px = gx; px < gx + gw; px += 3) if (hash(px, 507) < 0.4) { const hh = 4 + hash(px, 508) * 9, M = new Path2D(); wHdBlob(M, [[px - 1.6, GY + 1], [px - 1, GY - hh * 0.6], [px + 0.4, GY - hh], [px + 1.8, GY - hh * 0.5], [px + 2, GY + 1]], 0.5); X.fillStyle = wHdA(ms(2 + (px % 2)), 0.9); X.fill(M); }
  if (gx < 120 || gx > L - 120) return;
  if (k % 2) { const B = new Path2D(); wHdRR(B, gx - 5, 73.6, gw + 10, 3.8, 0.6); wHdToonR(X, B, wd(3), wd(5), wd(1), 0.5, 0.7, 1); X.fillStyle = ir(3); X.fillRect(cx - 1.2, 73.2, 2.4, 4.6); }
  else { const yl = px => 96 + sin((px - gx + 3) / (gw + 6) * PI) * 6; X.strokeStyle = wd(4); X.lineWidth = 0.6; X.beginPath(); for (let px = gx - 3; px <= gx + gw + 3; px += 2) px === gx - 3 ? X.moveTo(px, yl(px)) : X.lineTo(px, yl(px)); X.stroke();
    for (let q = 0; q < 2; q++) { const sx = gx + 4 + q * ((gw - 8) >> 1), sw = 9 + (k % 3) * 2, sh = 22 + floor(hash(k, 521 + q) * 14), y0 = yl(sx + sw / 2) + 0.4, S2 = new Path2D(); S2.moveTo(sx, yl(sx)); S2.lineTo(sx + sw, yl(sx + sw)); S2.lineTo(sx + sw + 0.6, y0 + sh - 3); for (let u = sw; u >= 0; u -= 2.2) S2.lineTo(sx + u, y0 + sh - (hash(u | 0, k + q) < 0.5 ? 0 : 4.5)); S2.lineTo(sx - 0.4, y0 + sh - 4); S2.closePath(); wHdToonR(X, S2, rg(3), rg(5), rg(1), 0.6, 1, 1);
      X.strokeStyle = wHdA(rg(1), 0.6); X.lineWidth = 0.5; X.beginPath(); X.moveTo(sx + sw * 0.35, y0 + 2); X.quadraticCurveTo(sx + sw * 0.3, y0 + sh / 2, sx + sw * 0.4, y0 + sh - 6); X.moveTo(sx + sw * 0.7, y0 + 3); X.lineTo(sx + sw * 0.72, y0 + sh - 8); X.stroke(); X.fillStyle = wHdA(WCT[MBLO + 2], 0.85); X.beginPath(); X.ellipse(sx + sw / 2, y0 + 9.5, sw / 2 - 2, 1.8, 0, 0, 6.2832); X.fill(); X.fillRect(sx + 3, y0 + 10, 0.9, 6); } }
  const G = new Path2D(); wHdRR(G, cx - 3.4, 189.6, 6.8, 6, 0.8); X.fillStyle = '#050603'; X.fill(G); X.fillStyle = ir(3); X.fillRect(cx - 3.4, 189.6, 6.8, 0.9); X.fillRect(cx - 2, 190.4, 0.8, 5); X.fillRect(cx + 1.2, 190.4, 0.8, 5); }
function wPlBracket(X, lx) { const ir = wHdM(MIRON), P = new Path2D(); wHdRR(P, lx - 10, 137.4, 11.4, 1.5, 0.5); wPlBar(P, lx - 9.4, 146, lx - 2.4, 138.6, 1.1); P.rect(lx - 10.6, 136, 1.6, 11.6); wHdToonR(X, P, ir(3), ir(5), ir(1), 0.3, 0.4, 1); }
function wPlCart(X) { const wd = wHdM(MWOOD), ir = wHdM(MIRON), fl = wHdM(MFLESH); X.save(); X.translate(398, GY - 35);
  wPlShroud(X, 30, 26, 4, 0.06);
  const Sh = new Path2D(); wPlBar(Sh, 50, 14, 61, 33.6, 2.2); wPlBar(Sh, 40, 17, 46, 34, 2.2); wHdToonR(X, Sh, wd(3), wd(5), wd(1), 0.4, 0.6, 1);
  wPlShroud(X, 12, 9.5, 1, -0.09); wPlShroud(X, 24, 5, 2, -0.12); wPlShroud(X, 16, 1.6, 3, -0.1);
  X.fillStyle = fl(3); X.strokeStyle = '#050603'; X.lineWidth = 0.8; const Ar = new Path2D(); wHdRR(Ar, 36, 14, 2.2, 7.4, 1); Ar.ellipse(37.6, 22, 1.7, 1.3, 0, 0, 6.2832); X.stroke(Ar); X.fill(Ar);
  const Bd = new Path2D(); Bd.moveTo(7, 20.6); Bd.lineTo(52.4, 13.2); Bd.lineTo(52.6, 17.4); Bd.lineTo(7.2, 24.8); Bd.closePath(); wPlBar(Bd, 8.6, 12, 8.6, 21, 2.2); wPlBar(Bd, 50.6, 6, 50.6, 14.4, 2.2); wPlBar(Bd, 8, 13, 51, 7, 1.3); wHdToonR(X, Bd, wd(3), wd(5), wd(1), 0.5, 0.7, 1);
  X.strokeStyle = wHdA(wd(0), 0.8); X.lineWidth = 0.5; X.beginPath(); for (let q = 9; q < 44; q += 9) { X.moveTo(8 + q, 20.4 - q * 0.16); X.lineTo(8 + q, 24.4 - q * 0.16); } X.stroke();
  /* the broken wheel */
  const Wh = new Path2D(); Wh.arc(16, 25, 9.4, 0.5, 5.6); Wh.arc(16, 25, 7.4, 5.6, 0.5, true); Wh.closePath(); for (let a = 0; a < 3.1; a += 0.524) wPlBar(Wh, 16 - cos(a) * 7.6, 25 - sin(a) * 7.6, 16 + cos(a) * 7.6, 25 + sin(a) * 7.6, 1); wHdToonR(X, Wh, wd(3), wd(5), wd(1), 0.4, 0.6, 1); X.fillStyle = ir(4); X.beginPath(); X.arc(16, 25, 2, 0, 6.2832); X.fill(); X.fillStyle = ir(1); X.beginPath(); X.arc(16, 25, 0.8, 0, 6.2832); X.fill(); X.restore(); }
function wPlBell(X) { const wd = wHdM(MWOOD), ir = wHdM(MIRON), gd = wHdM(MGOLDM), rg = wHdM(MRAG); X.save(); X.translate(975, GY - 63);
  const Fr = new Path2D(); for (const px of [6, 40]) { Fr.rect(px, 8, 4, 56.6); wPlBar(Fr, px + 2, 40, px + (px < 20 ? 13 : -11), 63, 2.2); } wHdToonR(X, Fr, wd(3), wd(5), wd(1), 0.6, 0.9, 1); const Tp = new Path2D(); wHdRR(Tp, 1.6, 4, 46.8, 5.2, 0.8); wHdToonR(X, Tp, wd(3), wd(5), wd(1), 0.6, 0.9, 1); X.fillStyle = rg(3); X.fillRect(1, 2.4, 48, 1.6); X.fillStyle = rg(2); for (const rx of [5, 19, 33, 44]) X.fillRect(rx, 4, 2.4, 3 + (rx % 4));
  wPlBox(X, 22, 9, 6, 3.4, ir, 0.6);
  const B = new Path2D(), hw = y => y < 3 ? 4 + y : y < 13 ? 7 + (y - 3) * 0.25 : 9.5 + (y - 13) * 1.2; B.moveTo(25 - hw(0), 12); for (let y = 0; y <= 17; y++) B.lineTo(25 + hw(y), 12 + y); for (let y = 17; y >= 0; y--) B.lineTo(25 - hw(y), 12 + y); B.closePath();
  X.strokeStyle = '#050603'; X.lineWidth = 1; X.lineJoin = 'round'; X.stroke(B); X.fillStyle = wHdLg(X, 11, 0, 40, 0, [0, gd(1), 0.3, gd(2), 0.62, gd(3), 0.8, gd(5), 0.9, gd(4), 1, gd(2)]); X.fill(B); X.save(); X.clip(B); X.fillStyle = 'rgba(0,0,0,0.3)'; X.fillRect(8, 25, 34, 1); X.fillRect(8, 15, 34, 0.7); X.fillStyle = wHdA(WCT[MMOSS + 3], 0.4); X.fillRect(8, 26, 34, 4); X.restore();
  X.fillStyle = ir(3); X.fillRect(24, 29, 2.4, 4); X.beginPath(); X.arc(25.2, 33.6, 1.7, 0, 6.2832); X.fill(); wHdRope(X, 25.2, 35, 42); X.strokeStyle = wd(4); X.lineWidth = 0.9; X.beginPath(); X.ellipse(30, 61.6, 6, 1.8, 0, 0, 6.2832); X.moveTo(35, 61); X.quadraticCurveTo(40, 60, 44, 63); X.stroke(); X.restore(); }
function wPlSluice(X) { const sn = wHdM(MSTONE), wd = wHdM(MWOOD), wl = wHdM(MBONE), ir = wHdM(MIRON), ms = wHdM(MMOSS), rg = wHdM(MWOOD), RIM = WPLC.rim; X.save(); X.translate(1280, GY - 171);
  /* the loft */
  const Lf = new Path2D(); Lf.rect(10, 26, 96, 38); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(Lf); X.fillStyle = wHdLg(X, 10, 0, 106, 0, [0, wl(1), 0.5, wl(2), 1, wl(3)]); X.fill(Lf); X.fillStyle = wHdLg(X, 0, 26, 0, 40, [0, 'rgba(0,0,0,0.5)', 1, 'rgba(0,0,0,0)']); X.fillRect(10, 26, 96, 14);
  X.fillStyle = wHdLg(X, 0, 30, 0, 62, [0, '#040502', 1, '#0d0f07']); X.fillRect(40, 30, 36, 32);
  /* the windlass in the open bay */
  const Dr = new Path2D(); wHdRR(Dr, 42, 42, 32, 10, 2); X.fillStyle = wHdLg(X, 0, 42, 0, 52, [0, wd(4), 0.35, wd(3), 1, wd(1)]); X.fill(Dr); X.fillStyle = ir(3); for (let bx = 46; bx < 72; bx += 4) X.fillRect(bx, 42, 1.6, 10); X.fillStyle = ir(5); for (let bx = 46; bx < 72; bx += 4) X.fillRect(bx, 43, 1.6, 0.7); wPlBox(X, 39.6, 44, 2.4, 6, ir, 0.5, 0); wPlBox(X, 74, 44, 2.4, 6, ir, 0.5, 0);
  wHdChain(X, 47, 52, 70); wHdChain(X, 69, 52, 70);
  const Wh = new Path2D(); Wh.arc(58, 46, 13.4, 0, 6.2832); Wh.moveTo(69.6, 46); Wh.arc(58, 46, 11.6, 0, 6.2832, true); for (let a = 0.3; a < 3.2; a += 0.785) wPlBar(Wh, 58 - cos(a) * 12, 46 - sin(a) * 12, 58 + cos(a) * 12, 46 + sin(a) * 12, 1.3); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(Wh); X.fillStyle = wHdLg(X, 44, 32, 72, 60, [0, ms(2), 0.5, ms(3), 1, ms(5)]); X.fill(Wh, 'evenodd'); X.fillStyle = ir(5); X.beginPath(); X.arc(58, 46, 2.6, 0, 6.2832); X.fill(); X.fillStyle = ir(1); X.beginPath(); X.arc(58, 46, 1, 0, 6.2832); X.fill();
  const Tm = new Path2D(); for (const px of [10, 37, 76, 103]) Tm.rect(px, 26, 3, 38); Tm.rect(10, 26, 96, 3); Tm.rect(10, 43, 30, 2); Tm.rect(76, 43, 30, 2); wPlBar(Tm, 14, 62, 35, 46, 2); wPlBar(Tm, 102, 62, 81, 46, 2); wHdToonR(X, Tm, wd(2), wd(4), wd(0), 0.5, 0.7, 0);
  for (const wx of [20, 87]) { X.fillStyle = '#0a0b05'; X.fillRect(wx - 1, 30, 11, 11); X.fillStyle = '#10140a'; X.fillRect(wx, 31, 9, 9); X.fillStyle = 'rgba(150,162,84,0.3)'; X.beginPath(); X.moveTo(wx + 5, 31); X.lineTo(wx + 8, 31); X.lineTo(wx + 4, 40); X.lineTo(wx + 2, 40); X.fill(); X.fillStyle = wd(2); X.fillRect(wx + 4, 31, 1, 9); X.fillRect(wx, 35, 9, 1); }
  /* the two piers */
  for (const px of [0, 100]) { const P = new Path2D(); P.rect(px, 50, 16, 123); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(P); X.fillStyle = wHdLg(X, px, 0, px + 16, 0, [0, sn(1), 0.3, sn(2), 0.8, sn(3), 1, sn(4)]); X.fill(P); X.strokeStyle = wHdA(sn(0), 0.7); X.lineWidth = 0.55; X.beginPath(); for (let y = 58; y < 172; y += 9) { X.moveTo(px, y); X.lineTo(px + 16, y); const o = ((y - 58) / 9) % 2 ? 5 : 10; X.moveTo(px + o, y); X.lineTo(px + o, y + 9); } X.stroke(); X.fillStyle = wHdLg(X, 0, 120, 0, 172, [0, wHdA(ms(2), 0), 1, wHdA(ms(2), 0.7)]); X.fillRect(px, 120, 16, 52);
    for (let y = 70; y < 170; y += 36) wPlBox(X, px - 0.6, y, 17.2, 2.8, sn, 0.5); wPlBox(X, px - 1, 46, 18, 4.4, sn, 0.6); wPlBox(X, px + 2, 42, 12, 4.2, sn, 0.6); }
  /* the jetty beam and the roof */
  const Jb = new Path2D(); wHdRR(Jb, 6, 64, 104, 5, 0.6); wHdToonR(X, Jb, wd(3), wd(5), wd(1), 0.6, 0.9, 1); for (let jx = 10; jx < 108; jx += 9) { const J = new Path2D(); wHdRR(J, jx, 66, 3, 3.4, 0.5); wHdToonR(X, J, wd(2), wd(4), wd(0), 0.3, 0.4, 1); }
  const Rf = new Path2D(); Rf.moveTo(44, 2); Rf.lineTo(72, 2); Rf.lineTo(118, 25.4); Rf.lineTo(118, 27.4); Rf.lineTo(-2, 27.4); Rf.lineTo(-2, 25.4); Rf.closePath(); X.strokeStyle = '#050603'; X.lineWidth = 1; X.lineJoin = 'round'; X.stroke(Rf); X.fillStyle = wHdLg(X, 0, 2, 0, 27, [0, rg(3), 0.6, rg(2), 1, rg(1)]); X.fill(Rf); X.save(); X.clip(Rf); X.strokeStyle = wHdA(rg(0), 0.75); X.lineWidth = 0.5; X.beginPath(); for (let y = 5; y < 26; y += 4) { X.moveTo(-2, y + 0.9); X.lineTo(118, y + 0.9); } X.stroke(); X.strokeStyle = wHdA(rg(0), 0.4); X.beginPath(); for (let y = 2; y < 26; y += 4) for (let tx = -2 + ((y >> 2) % 2) * 3; tx < 118; tx += 6) { X.moveTo(tx, y + 1); X.lineTo(tx, y + 5); } X.stroke(); X.fillStyle = wHdLg(X, 0, 0, 118, 0, [0, 'rgba(0,0,0,0.4)', 0.45, 'rgba(0,0,0,0)', 1, wHdA(RIM, 0.2)]); X.fillRect(-2, 0, 120, 28); X.restore();
  X.strokeStyle = wMix(rg(5), RIM, 0.5); X.lineWidth = 0.8; X.beginPath(); X.moveTo(44, 2.4); X.lineTo(72, 2.4); X.lineTo(117.6, 25.4); X.stroke(); X.fillStyle = ir(4); X.fillRect(57.2, -1.4, 1.6, 3.6);
  X.restore(); }
function wPlGatePath(k) { const P = new Path2D(), rx = k ? 28 : 40, ry = k ? 25.5 : 36.4, cy = k ? 34 : 30; P.moveTo(42 - rx, 104.6); P.lineTo(42 - rx, cy); P.ellipse(42, cy, rx, ry, 0, PI, 0); P.lineTo(42 + rx, 104.6); P.closePath(); return P; }
function wPlGate(X) { const sn = wHdM(MSTONE), wd = wHdM(MWOOD), ir = wHdM(MIRON), ms = wHdM(MMOSS), gl = wHdM(MGL2); X.save(); X.translate(1296, GY - 103);
  const O = wPlGatePath(0), I = wPlGatePath(1); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(O); X.fillStyle = wHdLg(X, 2, 0, 82, 0, [0, sn(1), 0.3, sn(2), 0.8, sn(3), 1, sn(4)]); X.fill(O);
  X.save(); X.clip(O); X.strokeStyle = wHdA(sn(0), 0.75); X.lineWidth = 0.6; X.beginPath(); for (let q = 0; q <= 12; q++) { const a = PI + q * PI / 12; X.moveTo(42 + cos(a) * 28, 34 + sin(a) * 25.5); X.lineTo(42 + cos(a) * 41, 30 + sin(a) * 37); } for (let y = 43; y < 104; y += 9) { X.moveTo(0, y); X.lineTo(14, y); X.moveTo(70, y); X.lineTo(84, y); } X.stroke(); X.strokeStyle = wHdA(sn(5), 0.5); X.lineWidth = 0.7; X.beginPath(); X.ellipse(42, 30, 39.4, 35.8, 0, PI * 1.5, 0); X.stroke(); X.restore();
  X.fillStyle = wHdLg(X, 14, 0, 70, 0, [0, wd(1), 0.6, wd(2), 1, wd(3)]); X.fill(I); X.strokeStyle = '#050603'; X.stroke(I); X.save(); X.clip(I); X.strokeStyle = wHdA(wd(0), 0.9); X.lineWidth = 0.7; X.beginPath(); for (let px = 14; px < 70; px += 8) { X.moveTo(px, 8); X.lineTo(px, 104); } X.stroke(); X.fillStyle = wHdLg(X, 0, 8, 0, 40, [0, 'rgba(0,0,0,0.55)', 1, 'rgba(0,0,0,0)']); X.fillRect(14, 8, 56, 32); X.fillStyle = wHdLg(X, 0, 84, 0, 104, [0, wHdA(ms(2), 0), 0.6, wHdA(ms(2), 0.85), 1, ms(1)]); X.fillRect(14, 84, 56, 20);
  for (const q of [20, 31, 47, 60]) { const ln = 20 + floor(hash(q, 63) * 40); X.fillStyle = wHdLg(X, 0, 100 - ln, 0, 100, [0, wHdA(gl(4), 0), 0.3, wHdA(gl(4), 0.7), 1, wHdA(gl(5), 0.9)]); X.fillRect(q, 100 - ln, 1.5, ln); } X.restore();
  for (const y of [26, 52, 78]) { wPlBox(X, 15, y, 54, 3.4, ir, 0.5); X.fillStyle = ir(5); for (let q = 18; q < 68; q += 8) { X.beginPath(); X.arc(q + 0.5, y + 1.7, 0.6, 0, 6.2832); X.fill(); } }
  const Wh = new Path2D(); Wh.arc(42, 44, 11.4, 0, 6.2832); Wh.moveTo(51.8, 44); Wh.arc(42, 44, 9.8, 0, 6.2832, true); for (let a = 0; a < 3.1; a += 0.785) wPlBar(Wh, 42 - cos(a) * 10, 44 - sin(a) * 10, 42 + cos(a) * 10, 44 + sin(a) * 10, 1.2); X.strokeStyle = '#050603'; X.lineWidth = 1; X.stroke(Wh); X.fillStyle = wHdLg(X, 30, 32, 54, 56, [0, ir(2), 0.5, ir(3), 1, ir(5)]); X.fill(Wh, 'evenodd'); X.fillStyle = ir(5); X.beginPath(); X.arc(42, 44, 2.4, 0, 6.2832); X.fill(); wHdChain(X, 54, 46, 96);
  const K = wPlBox(X, 34, 6.6, 16, 9.6, sn, 0.8); X.fillStyle = sn(0); X.fillRect(39, 9, 1.6, 5); X.fillRect(43.4, 9, 1.6, 5); X.fillRect(37, 11, 10, 0.9); X.restore(); }
function wPlCoffins(X) { const wd = wHdM(MWOOD), rg = wHdM(MRAG), fl = wHdM(MFLESH), bl = wHdM(MBLO); X.save(); X.translate(1546, GY - 33);
  const cof = (x, y, t) => { const P = new Path2D(); P.moveTo(x, y + 1); P.lineTo(x + 20, y); P.lineTo(x + 26, y + 1.4); P.lineTo(x + 26, y + 6); P.lineTo(x + 20, y + 7.2); P.lineTo(x, y + 6.6); P.closePath(); wHdToonR(X, P, wd(t), wd(5), wd(1), 0.6, 0.8, 1); X.strokeStyle = wHdA(wd(0), 0.8); X.lineWidth = 0.5; X.beginPath(); X.moveTo(x + 6, y + 1); X.lineTo(x + 6, y + 6.4); X.moveTo(x + 20, y + 0.4); X.lineTo(x + 20, y + 7); X.stroke(); X.strokeStyle = bl(3); X.lineWidth = 1; X.lineCap = 'round'; X.beginPath(); X.moveTo(x + 11, y + 2); X.lineTo(x + 11, y + 5.6); X.moveTo(x + 9, y + 3.2); X.lineTo(x + 13, y + 3.2); X.stroke(); X.lineCap = 'butt'; };
  cof(2, 26, 2); cof(30, 26, 3); cof(16, 19, 3); const Pk = new Path2D(); wPlBar(Pk, 34, 12, 56, 25.6, 3); wHdToonR(X, Pk, wd(3), wd(5), wd(1), 0.5, 0.7, 1); cof(8, 12, 2); wPlBox(X, 40, 10, 9, 3, rg, 1); X.fillStyle = fl(3); X.strokeStyle = '#050603'; X.lineWidth = 0.8; const Ar = new Path2D(); wHdRR(Ar, 38, 13, 2.6, 6.4, 1.2); X.stroke(Ar); X.fill(Ar); X.restore();
  /* the lime pit beside them */
  const bn = wHdM(MBONE), M = new Path2D(); wHdBlob(M, [[1618, GY + 1], [1630, GY - 2.4], [1645, GY - 3.6], [1660, GY - 2.6], [1672, GY + 1]], 0.5); X.fillStyle = wHdLg(X, 1618, 0, 1672, 0, [0, bn(2), 0.6, bn(3), 1, bn(5)]); X.fill(M); wHdSkull(X, 1640, GY - 4.4, 3.4, 1); X.fillStyle = fl(3); X.beginPath(); X.ellipse(1653, GY - 3.4, 3.2, 1.2, -0.1, 0, 6.2832); X.fill(); }
/* the quay in section: a kerb with a lit lip, a bed, brick courses that go dark with depth, and the culvert mouths */
function wPlGround(X, xa, xb) { const sn = wHdM(MSTONE), er = wHdM(MEARTH), wl = wHdM(MWALL), gl = wHdM(MGL2), ms = wHdM(MMOSS), B = H - VY + 2, x0 = xa - 2, x1 = xb + 2;
  X.fillStyle = wHdLg(X, 0, GY, 0, B, [0, sn(2), 0.12, er(2), 0.2, wl(4), 0.3, wl(3), 0.7, wMix(wl(3), wl(2), 0.6), 1, wl(1)]); X.fillRect(x0, GY, x1 - x0, B - GY);
  /* kerb stones */
  for (let c = floor(x0 / 12) - 1; c * 12 < x1; c++) { const o = floor(hash(c, 720) * 3), w = 12 - (hash(c, 726) < 0.3 ? 1.2 : 0.7), v = hash(c, 721), P = new Path2D(); wHdRR(P, c * 12 + o * 0.3, GY, w, 7.6, 1.3); X.fillStyle = wHdLg(X, 0, GY, 0, GY + 8, [0, sn(v < 0.3 ? 4 : 5), 0.2, sn(v < 0.3 ? 3 : 4), 0.75, sn(2), 1, sn(1)]); X.fill(P); }
  X.fillStyle = wMix(sn(5), WPLC.rim, 0.45); X.fillRect(x0, GY, x1 - x0, 1); X.fillStyle = wHdA(sn(5), 0.5); X.fillRect(x0, GY + 1, x1 - x0, 0.7);
  /* wet shine, moss in the joints */
  for (let k = floor(x0 / 30) - 1; k * 30 < x1; k++) { const gx = k * 30 + hash(k, 727) * 24; X.fillStyle = 'rgba(214,222,150,0.3)'; X.beginPath(); X.ellipse(gx, GY + 2.6 + hash(k, 728) * 2.4, 3 + hash(k, 729) * 6, 0.45, 0, 0, 6.2832); X.fill(); if (hash(k, 730) < 0.5) { X.fillStyle = wHdA(ms(3), 0.8); X.beginPath(); X.ellipse(gx + 9, GY + 7.4, 2.6, 1, 0, 0, 6.2832); X.fill(); } }
  /* brick courses */
  X.strokeStyle = 'rgba(4,5,2,0.55)'; X.lineWidth = 0.6; X.beginPath(); for (let r = 0; r < 10; r++) { const y = GY + 14 + r * 6; X.moveTo(x0, y); X.lineTo(x1, y); for (let bx = floor(x0 / 14) * 14 - (r & 1) * 7; bx < x1; bx += 14) { X.moveTo(bx, y); X.lineTo(bx, y + 6); } } X.stroke();
  X.strokeStyle = wHdA(wl(4), 0.16); X.lineWidth = 0.5; X.beginPath(); for (let r = 0; r < 5; r++) { const y = GY + 14.7 + r * 6; X.moveTo(x0, y); X.lineTo(x1, y); } X.stroke();
  for (let k = floor(x0 / 14) - 1; k * 14 < x1; k++) for (let r = 0; r < 6; r++) { const h0 = hash(k, r + 731); if (h0 > 0.2) continue; X.fillStyle = h0 < 0.1 ? wHdA(wl(4), 0.2 - r * 0.025) : 'rgba(0,0,0,0.25)'; X.fillRect(k * 14 - (r & 1) * 7 + 0.6, GY + 14.6 + r * 6, 12.8, 4.8); }
  /* the top course lit, wet running down from the kerb, moss in tongues */
  X.fillStyle = wHdA(wl(5), 0.3); X.fillRect(x0, GY + 14, x1 - x0, 5.4); X.fillStyle = wHdA(WPLC.rim, 0.3); X.fillRect(x0, GY + 14, x1 - x0, 0.8);
  for (let k = floor(x0 / 9) - 1; k * 9 < x1; k++) { const h0 = hash(k, 733); if (h0 > 0.5) continue; const sx = k * 9 + hash(k, 734) * 8, ln = 10 + hash(k, 735) * 40; if (h0 < 0.34) { X.fillStyle = wHdLg(X, 0, GY + 9, 0, GY + 9 + ln, [0, 'rgba(6,8,3,0.5)', 1, 'rgba(6,8,3,0)']); X.fillRect(sx, GY + 9, 1.6 + h0 * 5, ln); X.fillStyle = wHdLg(X, 0, GY + 9, 0, GY + 9 + ln * 0.7, [0, 'rgba(200,210,140,0.3)', 1, 'rgba(200,210,140,0)']); X.fillRect(sx + 1.8 + h0 * 5, GY + 9, 0.5, ln * 0.7); } else { const mw = 2 + hash(k, 736) * 3, M = new Path2D(); wHdBlob(M, [[sx - mw, GY + 8.4], [sx + mw, GY + 8.4], [sx + mw * 0.7, GY + 12 + ln * 0.2], [sx, GY + 13 + ln * 0.36], [sx - mw * 0.6, GY + 11 + ln * 0.16]], 0.6); X.fillStyle = wHdA(ms(2), 0.9); X.fill(M); X.fillStyle = wHdA(ms(4), 0.7); X.fillRect(sx - mw * 0.5, GY + 8.6, mw, 0.7); } }
  X.fillStyle = 'rgba(0,0,0,0.3)'; X.fillRect(x0, GY + 8, x1 - x0, 1.2); X.fillStyle = wHdA(er(4), 0.25); X.fillRect(x0, GY + 13, x1 - x0, 0.7);
  /* culverts: a ring of voussoirs, the dark, the glow of what runs out of the town */
  for (let cc = floor(x0 / 240) - 1; cc * 240 < x1 + 240; cc++) { const ax = cc * 240 + 70 + floor(hash(cc, 724) * 100), cy = GY + 44; if (ax < x0 - 24 || ax > x1 + 24) continue; const O = new Path2D(); O.moveTo(ax - 20.5, B); O.lineTo(ax - 20.5, cy); O.arc(ax, cy, 20.5, PI, 0); O.lineTo(ax + 20.5, B); O.closePath(); X.fillStyle = wHdLg(X, ax - 20, 0, ax + 20, 0, [0, sn(2), 0.5, sn(3), 1, sn(4)]); X.fill(O); X.strokeStyle = '#040502'; X.lineWidth = 0.9; X.stroke(O);
    X.strokeStyle = 'rgba(4,5,2,0.8)'; X.lineWidth = 0.6; X.beginPath(); for (let q = 0; q <= 9; q++) { const a = PI + q * PI / 9; X.moveTo(ax + cos(a) * 15, cy + sin(a) * 15); X.lineTo(ax + cos(a) * 20.5, cy + sin(a) * 20.5); } for (let y = cy + 5; y < B; y += 6) { X.moveTo(ax - 20.5, y); X.lineTo(ax - 15, y); X.moveTo(ax + 15, y); X.lineTo(ax + 20.5, y); } X.stroke(); X.strokeStyle = wHdA(wMix(sn(5), WPLC.rim, 0.5), 0.85); X.lineWidth = 0.9; X.beginPath(); X.arc(ax, cy, 20, PI * 1.08, PI * 1.95); X.stroke();
    const I = new Path2D(); I.moveTo(ax - 15, B); I.lineTo(ax - 15, cy); I.arc(ax, cy, 15, PI, 0); I.lineTo(ax + 15, B); I.closePath(); X.fillStyle = '#030402'; X.fill(I); X.save(); X.clip(I); X.fillStyle = wHdLg(X, ax - 15, 0, ax + 15, 0, [0, 'rgba(0,0,0,0)', 0.7, 'rgba(60,70,30,0.25)', 1, 'rgba(90,100,44,0.4)']); X.fillRect(ax - 15, cy - 15, 30, 40);
    X.fillStyle = wHdLg(X, 0, GY + 56, 0, B, [0, gl(4), 0.15, gl(2), 1, gl(1)]); X.fillRect(ax - 15, GY + 56, 30, B - GY - 56); X.fillStyle = wHdA(gl(5), 0.7); for (let q = 0; q < 4; q++) X.fillRect(ax - 12 + hash(cc, q + 732) * 20, GY + 57 + q * 2.4, 4 + q, 0.5); X.restore(); } }
function wPlItems() { const I = [], F = WF, S = WHDS, add = (x0, x1, f) => I.push({ x0, x1, f }), fr = wPlFronts(), lit = S.plw = [], kinds = S.plk = {};
  for (const f of fr) { let done = 0; add(f.x - 20, f.x + f.w + 20, X => { wPlHouse(X, f, done ? null : lit); done = 1; }); }
  for (const gp of F.gaps || []) { if (gp[2] % 2 && !(gp[0] < 120 || gp[0] > L - 120)) kinds[gp[0] + (gp[1] >> 1)] = gp[2] % 4 === 1 ? 'hanged' : 'skel'; add(gp[0] - 8, gp[0] + gp[1] + 8, X => wPlAlley(X, gp)); }
  for (const s of F.sc) if (s.lan) add(s.x - 12, s.x + 4, X => wPlBracket(X, s.x));
  add(1270, 1400, X => { wPlSluice(X); wPlGate(X); }); add(390, 470, X => wPlCart(X)); add(970, 1030, X => wPlBell(X)); add(1540, 1680, X => wPlCoffins(X)); add(L - 80, L, X => wHdGate(X));
  for (let k = 0; k < L / 150; k++) { const px = 90 + floor(hash(k, 540) * (L - 220)); if (abs(px - 420) < 60 || abs(px - 1000) < 50 || abs(px - 1338) < 70 || abs(px - 1590) < 90 || T.lights.some(l => abs(l[0] - px) < 30) || px > L - 120) continue; add(px - 4, px + 36, X => { if (k % 3 === 0) wPlShroud(X, px + 6, GY - 17, k + 50, -0.03); wPlShroud(X, px, GY - 6.4, k); }); }
  for (const [bx] of T.lights) add(bx - 12, bx + 12, X => wHdBrazier(X, bx));
  add(0, L, (X, xa, xb) => wPlGround(X, xa, xb));
  add(0, L, (X, xa, xb) => { const ms = wHdM(MMOSS); X.lineCap = 'round'; for (let k = 0; k < L / 90; k += 2) { const px = 40 + floor(hash(k, 560) * (L - 90)); if (px < xa - 8 || px > xb + 8) continue; for (let q = 0; q < 4; q++) { const tx = px + q * 2 + (hash(k, q) - 0.5) * 6, ty = GY - 3 - hash(q, k) * 6; X.strokeStyle = ms(2 + (q % 2)); X.lineWidth = 0.8; X.beginPath(); X.moveTo(px + q * 2, GY + 1); X.quadraticCurveTo(px + q * 2, (GY + ty) / 2, tx, ty); X.stroke(); } } });
  return I; }

/* ---------- sprites of what moves ---------- */
function wPlLantern() { return wHdSpr('pllan', 12, 18, X => { const ir = wHdM(MIRON); X.translate(1.5, 0); X.fillStyle = ir(3); X.fillRect(4, 0, 1, 4);
    const G = new Path2D(); wHdRR(G, 1.4, 5, 6.2, 7.2, 0.5); X.fillStyle = wHdLg(X, 0, 5, 0, 12, [0, '#fbf7a6', 0.5, '#d9d44e', 1, '#8c9024']); X.fill(G); X.fillStyle = wHdRg(X, 4.5, 9, 0, 3.4, [0, 'rgba(255,255,230,0.95)', 1, 'rgba(250,240,150,0)']); X.fill(G);
    const P = new Path2D(); P.moveTo(0.4, 5.2); P.lineTo(4.5, 3); P.lineTo(8.6, 5.2); P.closePath(); wHdRR(P, 0.4, 12, 8.2, 1.6, 0.4); P.rect(1, 5, 0.8, 7.2); P.rect(7.2, 5, 0.8, 7.2); wHdToonR(X, P, ir(2), ir(5), ir(1), 0.3, 0.4, 1); }); }
function wPlPuff() { return wHdSpr('plpuff', 24, 24, X => { X.fillStyle = wHdRg(X, 12, 12, 0, 12, [0, 'rgba(112,116,78,0.95)', 0.62, 'rgba(84,90,58,0.8)', 1, 'rgba(60,66,40,0)']); X.fillRect(0, 0, 24, 24); X.fillStyle = wHdRg(X, 15, 8, 0, 7, [0, 'rgba(176,182,120,0.6)', 1, 'rgba(150,156,100,0)']); X.fillRect(0, 0, 24, 24); }); }
function wPlFog(v) { return wHdSpr('plfog' + v, 170, 26, X => { for (const [ox, oy, rx, ry, a] of [[0, 15, 80, 9, 0.42], [-28 + v * 20, 11, 40, 7, 0.36], [30 - v * 14, 13, 46, 6, 0.3]]) { X.save(); X.translate(85 + ox, oy); X.scale(1, ry / rx); X.fillStyle = wHdRg(X, 0, 0, 0, rx, [0, 'rgba(170,180,90,' + a + ')', 0.55, 'rgba(120,130,60,' + a * 0.6 + ')', 1, 'rgba(90,100,44,0)']); X.fillRect(-rx, -rx, rx * 2, rx * 2); X.restore(); } }); }
function wPlSign(k) { return wHdSpr('plsign' + k, 20, 26, X => { const wd = wHdM(MWOOD), ir = wHdM(MIRON), bn = wHdM(MBONE); X.translate(2, 0); wHdChain(X, 3.5, 0, 7.4); wHdChain(X, 12.5, 0, 7.4); const P = new Path2D(); wHdRR(P, 0, 7, 16, 15, 1.2); wHdToonR(X, P, wd(2), wd(5), wd(1), 0.6, 0.8, 1); X.strokeStyle = wHdA(wd(0), 0.7); X.lineWidth = 0.5; X.beginPath(); X.moveTo(1, 12); X.lineTo(15, 12); X.moveTo(1, 17); X.lineTo(15, 17); X.stroke(); X.fillStyle = bn(4); X.strokeStyle = bn(4); X.lineCap = 'round';
    if (k === 0) { const B = new Path2D(); B.moveTo(5.4, 20); B.lineTo(5.4, 11.6); B.quadraticCurveTo(8, 8.4, 10.6, 11.6); B.lineTo(10.6, 20); B.closePath(); X.fill(B); X.fillStyle = wd(1); X.fillRect(7.5, 12.4, 1, 6); X.fillRect(6, 14, 4, 1); }
    else if (k === 1) { const B = new Path2D(); B.moveTo(4, 14); B.lineTo(12, 14); B.lineTo(11, 19.6); B.lineTo(5, 19.6); B.closePath(); X.fill(B); X.lineWidth = 1; X.beginPath(); X.moveTo(9, 14); X.lineTo(12.4, 9.6); X.stroke(); }
    else { X.beginPath(); X.ellipse(7, 14.4, 4.6, 2.8, 0, 0, 6.2832); X.fill(); const B = new Path2D(); B.moveTo(10.6, 13); B.lineTo(14.4, 11.4); B.lineTo(14.4, 17); B.lineTo(10.6, 15.6); B.closePath(); X.fill(B); X.fillStyle = wd(0); X.beginPath(); X.arc(4.6, 13.8, 0.6, 0, 6.2832); X.fill(); } }); }
/* a deck on a scaffold of posts and crossed braces; fl = a flood landing with its lamp post */
function wPlDeck2(q) { const w = q.w; return wHdSpr('pldk' + w + '_' + round(q.x), w + 4, 9, X => { const wd = t => wMix(WCT[MWOOD + t], '#c9c08a', t > 3 ? 0.45 : 0.12), ir = wHdM(MIRON), ms = wHdM(MMOSS); X.translate(2, 1);
    const P = new Path2D(); wHdRR(P, 0, 0, w, 5.2, 0.8); X.strokeStyle = '#050603'; X.lineWidth = 1.1; X.stroke(P); X.fillStyle = wHdLg(X, 0, 0, 0, 5.2, [0, wd(5), 0.3, wd(4), 0.36, wd(2), 1, wd(1)]); X.fill(P); X.save(); X.clip(P); X.fillStyle = wMix('#f1edc0', WPLC.rim, 0.3); X.fillRect(0, 0, w, 1); X.strokeStyle = 'rgba(5,6,3,0.7)'; X.lineWidth = 0.5; X.beginPath(); for (let x = 7 + (round(q.x) % 5); x < w - 2; x += 9) { X.moveTo(x, 0); X.lineTo(x, 1.9); } X.moveTo(0, 1.9); X.lineTo(w, 1.9); X.stroke(); X.restore();
    for (const sx of [1.6, w - 4.4]) wPlBox(X, sx, 1.6, 2.8, 5, ir, 0.5);
    for (let x = 5; x < w - 6; x += 5) if (hash(x, q.x + 30) < 0.32) { const mw = 2 + hash(x, q.x) * 3, M = new Path2D(); wHdBlob(M, [[x - mw, 0.4], [x - mw * 0.3, -1], [x + mw * 0.6, -0.8], [x + mw, 0.4], [x + mw * 0.3, 1.2 + hash(x, 31) * 2.4], [x - mw * 0.5, 1]], 0.6); wHdToonR(X, M, ms(2), ms(4), ms(1), 0.35, 0.5); } }); }
function wPlScaf(w, hh) { return wHdSpr('plsc' + w + '_' + hh, w + 6, hh + 3, X => { const wd = t => wMix(WCT[MWOOD + t], '#20260e', 0.3), ir = wHdM(MIRON), xa = 6, xb = w - 6; X.translate(3, 0);
    const Br = new Path2D(); for (let y = 2; y < hh - 8; y += 34) { const y1 = min(hh - 3, y + 30); wPlBar(Br, xa, y, xb, y1, 1.6); wPlBar(Br, xb, y, xa, y1, 1.6); Br.rect(xa, y1 + 0.6, xb - xa, 1.8); } wHdToonR(X, Br, wd(2), wd(4), wd(0), 0.4, 0.5, 1);
    for (const x of [xa, xb]) { const P = new Path2D(); P.rect(x - 1.6, 0, 3.2, hh + 0.6); wHdToonR(X, P, wd(3), wd(5), wd(1), 0.6, 0.8, 1); const Ft = new Path2D(); wHdRR(Ft, x - 2.8, hh - 1.6, 5.6, 3, 0.7); wHdToonR(X, Ft, ir(2), ir(4), ir(1), 0.4, 0.5, 1); } }); }
function wPlPlats(cx) { for (const q of WPL || plats) { const x0 = round(q.x - q.w / 2 - cx); if (x0 > W + 10 || x0 + q.w < -10) continue; const y = round(q.y), hh = GY - y - 4;
    if (!q.noch && y > 0 && hh > 6) { const sc = wPlScaf(q.w, hh); g.drawImage(sc.c, x0 - 3, y + 4, sc.w, sc.h); }
    if (q.fl) { const lx = x0 + q.w - 7, fl = 0.85 + 0.15 * sin(time * 9 + q.x); g.fillStyle = '#17130b'; g.fillRect(lx, y - 16, 1.6, 16); g.fillRect(lx - 4.6, y - 16.8, 6.2, 1); const sp = wPlLantern(); g.drawImage(sp.c, lx - 8.4, y - 17, sp.w * 0.72, sp.h * 0.72); wHdGlow(lx - 3.6, y - 10.6, 20, '240,226,110', 0.34 * fl); }
    const d = wPlDeck2(q); g.drawImage(d.c, x0 - 2, y - 1, d.w, d.h); } }

/* ---------- the flood (st 0..1 seams spraying, 2..3 the surge, 4 after) ---------- */
function wPlFloodBack(cx) { const X = WX; if (!X || X.k !== 'flood') return; const C = WFLC, gx = X.x0 - 96 - cx, a = max(0, X.x0 - 40 - cx), b = min(W, X.x1 + 160 - cx);
  if (gx > -90 && gx < W) { if (X.st < 2) { const hot = X.st === 1; g.lineCap = 'round'; for (const [jx, jy, dir, ln, k] of [[30, 58, -1, 15, 0], [55, 44, 1, 19, 1], [43, 70, 1, 12, 2]]) { if (k === 2 && !hot) continue; const n = ln + (hot ? 6 : 0) + sin(time * 13 + k * 2) * 2.4, ox = gx + jx, oy = GY - 104 + jy, ex = ox + dir * n, mx = ox + dir * n * 0.6;
          for (const [wd, col, o] of [[2.6, wHdA(C[3], 0.8), 0], [1.5, C[4], 0.3], [0.6, C[5], 0.7]]) { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(ox, oy); g.quadraticCurveTo(mx, oy - 2 + o, ex, GY - 1); g.stroke(); }
          g.fillStyle = C[5]; g.beginPath(); g.arc(ox, oy, 1.3, 0, 6.2832); g.fill(); g.fillStyle = wHdA(C[4], 0.8); g.beginPath(); g.ellipse(ex, GY, 5 + sin(time * 9 + k) * 1.5, 1, 0, 0, 6.2832); g.fill(); g.fillStyle = C[5]; for (let q = 0; q < 3; q++) { const u = (time * 2.4 + q / 3 + k * 0.3) % 1; g.beginPath(); g.arc(ex + (q - 1) * 4 * u * 1.6, GY - 1 - sin(u * PI) * 4, 0.5, 0, 6.2832); g.fill(); } } }
    else { /* the gate is gone: the dark of the arch, the stumps of its planks, the water coming through */ const p = X.st === 2 ? clamp(wFloodAt(X, X.x0 + 60) + 0.3, 0.3, 1) : X.dr * 0.3; g.save(); g.translate(gx, GY - 103); const I = WHDS.plgi || (WHDS.plgi = wPlGatePath(1)); g.fillStyle = '#040502'; g.fill(I); g.save(); g.clip(I);
        g.fillStyle = WCT[MWOOD + 2]; for (let k = 0; k < 7; k++) { const px = 14 + k * 8, hh = 6 + hash(k, 45) * 16; g.beginPath(); g.moveTo(px + 0.6, 8); g.lineTo(px + 7.4, 8); g.lineTo(px + 6.6, 8 + hh); g.lineTo(px + 3.6, 12 + hh); g.lineTo(px + 1.4, 6 + hh); g.fill(); }
        if (X.st < 4) { { const top = 104 - 62 * p, B = new Path2D(); B.moveTo(15, 104); B.bezierCurveTo(15, top + 14, 24, top, 42, top + sin(time * 5) * 1.2); B.bezierCurveTo(60, top, 69, top + 14, 69, 104); B.closePath(); g.fillStyle = wHdLg(g, 0, top, 0, 104, [0, wHdA(C[2], 0.96), 0.5, wHdA(C[3], 0.96), 1, wHdA(C[4], 0.96)]); g.fill(B); g.save(); g.clip(B); g.lineCap = 'round'; for (let k = 0; k < 14; k++) { const x = 17 + k * 3.8, d = (time * 95 + k * 37) % 30, ln = 7 + (k % 3) * 4; g.strokeStyle = wHdA(k % 3 ? C[4] : C[5], 0.75); g.lineWidth = k % 3 ? 1.1 : 0.7; g.beginPath(); for (let y = top - 10 + d; y < 104; y += 30) { g.moveTo(x, y); g.lineTo(x, y + ln); } g.stroke(); } for (let k = 0; k < 7; k++) { const x = 17 + k * 7.4, w = 4.4 + (k % 3) * 1.8, R2 = new Path2D(); R2.moveTo(x, top - 8); for (let y = top - 8; y <= 106; y += 6) R2.lineTo(x + sin(y * 0.21 - time * 7 + k * 1.9) * 1.1, y); for (let y = 106; y >= top - 8; y -= 6) R2.lineTo(x + w + sin(y * 0.19 - time * 6 + k * 2.6) * 1.1, y); R2.closePath(); g.fillStyle = wHdA(k % 2 ? C[4] : C[3], 0.42); g.fill(R2); }
            g.fillStyle = wHdLg(g, 0, top - 4, 0, top + 12, [0, 'rgba(240,246,204,0.6)', 1, 'rgba(240,246,204,0)']); g.fill(B); g.restore(); }
          /* churn at the foot of the fall, drops thrown out of it */
          for (let k = 0; k < 11; k++) { const u = (time * 2.2 + hash(k, 44)) % 1, x = 14 + hash(k, 46) * 56, r = (2.2 + (k % 4) * 1.1) * (0.6 + 0.4 * sin(u * PI)) * (0.5 + p * 0.7); g.fillStyle = k % 3 ? 'rgba(232,240,190,0.75)' : 'rgba(250,252,226,0.9)'; g.beginPath(); g.arc(x, 103.4 - sin(u * PI) * 3 * p, r, 0, 6.2832); g.fill(); }
          g.fillStyle = 'rgba(244,248,214,0.9)'; for (let k = 0; k < 14; k++) { const u = (time * 1.5 + hash(k, 42)) % 1, x = 14 + hash(k, 43) * 56 + (hash(k, 47) - 0.5) * 16 * u; g.beginPath(); g.ellipse(x, 102 - sin(u * PI) * (8 + (k % 4) * 4) * p, 0.5 + (k % 3) * 0.25, 0.8 + (k % 3) * 0.3, 0, 0, 6.2832); g.fill(); } }
        g.restore(); g.restore(); } }
  if (X.st >= 2 && X.st < 4 && b > a) wPlWater(X, cx, a, b); }
function wPlWater(X, cx, a, b) { const C = WFLC; let on = false; const P = new Path2D(), Fm = new Path2D(), ys = []; for (let x = a; x <= b + 4; x += 4) { const l = wFloodVis(X, cx + x), y = GY - l * WFLH + (l > 0.05 ? sin(time * 4 + (cx + x) * 0.11) * 0.9 + sin(time * 6.3 + (cx + x) * 0.05) * 0.5 : 0); ys.push([x, l > 0.02 ? y : GY + 1, l]); }
  { const Bk = new Path2D(); Bk.moveTo(a, GY + 1.5); for (const [x, y, l] of ys) Bk.lineTo(x + 5, l > 0.03 ? y - 2.4 + sin(time * 3.1 + x * 0.09) * 0.8 : GY + 1); Bk.lineTo(ys[ys.length - 1][0] + 5, GY + 1.5); Bk.closePath(); g.fillStyle = wHdA(C[1], 0.55); g.fill(Bk); }
  P.moveTo(a, GY + 1.5); for (const [x, y] of ys) P.lineTo(x, y); P.lineTo(ys[ys.length - 1][0], GY + 1.5); P.closePath(); g.fillStyle = WHDS.plwg || (WHDS.plwg = wHdLg(g, 0, GY - WFLH - 2, 0, GY + 2, [0, wHdA(C[4], 0.78), 0.16, wHdA(C[3], 0.76), 0.55, wHdA(C[2], 0.8), 1, wHdA(C[1], 0.9)])); g.fill(P);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.save(); g.clip(P); g.strokeStyle = 'rgba(244,248,206,0.3)'; g.lineWidth = 3.4; g.beginPath(); for (const [x, y, l] of ys) { if (l > 0.03) { if (on) g.lineTo(x, y + 2.2); else g.moveTo(x, y + 2.2); on = true; } else on = false; } g.stroke(); g.restore();
  /* foam: broken caps that ride the surface, thicker where it is steep */
  for (let i = 1; i < ys.length - 1; i++) { const [x, y, l] = ys[i]; if (l < 0.05) continue; const wx = cx + x, st = abs(ys[i + 1][1] - ys[i - 1][1]), h0 = hash(floor(wx / 4), floor(time * 2.5 + wx * 0.02)); if (h0 > 0.42 + min(0.4, st * 0.12)) continue; g.fillStyle = h0 < 0.16 ? 'rgba(252,254,232,0.92)' : 'rgba(232,240,186,0.7)'; g.beginPath(); g.ellipse(x, y + 0.3, 2.2 + h0 * 6 + st * 0.5, 0.8 + st * 0.2, 0, 0, 6.2832); g.fill(); }
  /* the head of the surge: a roll of foam, drops thrown ahead of it */
  for (let i = 2; i < ys.length - 2; i++) if (ys[i][2] > 0.1 && ys[i + 2][2] < 0.04) { const hx = ys[i + 1][0], hy = ys[i][1], hh = GY - hy; for (let k = 0; k < 7; k++) { const u = (time * 3 + k / 7) % 1; g.fillStyle = k % 2 ? 'rgba(252,254,232,0.9)' : 'rgba(226,236,180,0.8)'; g.beginPath(); g.arc(hx + 2 + sin(k * 2.4 + time * 9) * 3, GY - hh * (0.15 + 0.8 * u), (1.6 + (k % 3)) * (0.6 + 0.5 * sin(u * PI)), 0, 6.2832); g.fill(); } g.fillStyle = 'rgba(248,252,220,0.9)'; for (let k = 0; k < 9; k++) { const u = (time * 1.9 + hash(k, 91)) % 1; g.beginPath(); g.ellipse(hx + 4 + u * (10 + (k % 4) * 7), hy + 2 - sin(u * PI) * (6 + (k % 3) * 5) + u * hh * 0.7, 0.9 - u * 0.4, 0.7, 0, 0, 6.2832); g.fill(); } break; }
  g.strokeStyle = wHdA(C[5], 0.45); g.lineWidth = 0.6; g.beginPath(); for (let k = 0; k < 26; k++) { const wx = X.x0 - 30 + ((hash(k, 97) * 520 + time * (60 + hash(k, 98) * 60)) % 520), l = wFloodVis(X, wx), x = wx - cx; if (l < 0.25 || x < a || x > b) continue; const y = GY - l * WFLH * (0.2 + hash(k, 99) * 0.6); g.moveTo(x, y); g.lineTo(x + 5 + (k % 3) * 3, y + 0.2); } g.stroke(); }
function wPlFloodFront(cx) { const X = WX, F = WF; if (!X || X.k !== 'flood' || X.st < 2) return; const C = WFLC, [ta, tb, tc] = WFLT, a = max(0, X.x0 - 40 - cx), b = min(W, X.x1 + 160 - cx), warn = X.st === 2 && X.t > ta && X.t < ta + tb, span = X.x1 - X.x0 + 40; if (b <= a) return;
  if (X.n > 0 || X.t > ta + tb + tc || X.st > 2) for (let k = 0; k < 46; k++) { const wx = X.x0 - 10 + hash(k, 88) * span, x = wx - cx; if (x < a || x >= b || hash(k, floor(time * 2.5 + k * 0.3)) < 0.35) continue; if (X.st < 4 && wFloodAt(X, wx) > 0.3) continue; g.fillStyle = k % 5 === 0 ? 'rgba(190,214,170,0.7)' : 'rgba(96,126,104,0.6)'; g.beginPath(); g.ellipse(x, GY + 1.6 + (k % 4), 2.5 + (k % 3) * 1.5, 0.4, 0, 0, 6.2832); g.fill(); }
  if (warn) { const u = (X.t - ta) / tb; for (let k = 0; k < 26; k++) { const wx = (hash(k, 95) * 460 + time * (120 + hash(k, 96) * 90)) % 460, x = X.x0 - 20 + wx - cx, y = GY - 0.6 + (k % 4); if (x >= a && x < b) { g.fillStyle = wHdA(k % 3 ? C[4] : C[5], 0.85); g.beginPath(); g.ellipse(x, y, 3 + (k % 3), 0.5, 0, 0, 6.2832); g.fill(); } }
    if (sin(time * 19) > 0 || u < 0.5) { const mx = W >> 1, my = 40, B = new Path2D(); wHdRR(B, mx - 27, my - 0.5, 54, 6, 2); g.fillStyle = '#050207'; g.fill(B); g.fillStyle = u > 0.7 ? C[5] : C[4]; const Fb = new Path2D(); wHdRR(Fb, mx - 25, my + 1, max(1.2, 50 * u), 3, 1.2); g.fill(Fb); g.strokeStyle = C[4]; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); for (let k = -1; k <= 1; k++) { g.moveTo(mx + k * 14 - 3.4, my - 5); g.quadraticCurveTo(mx + k * 14, my - 10.4, mx + k * 14 + 3.4, my - 5); } g.stroke(); } }
  if (X.st === 4) return;
  { const fl = F.fl, dtm = clamp(time - (fl.gt0 || time), 0, 0.05); fl.gt0 = time; if (!fl.gd && X.st === 2 && X.n === 0 && X.t < WFLT[0] - 1.1) { fl.gd = 1; fl.gib = []; for (let k = 0; k < 9; k++) fl.gib.push({ x: X.x0 - 54 + (hash(k, 1701) - 0.5) * 24, y: GY - 20 - hash(k, 1702) * 44, vx: 70 + hash(k, 1703) * 190, vy: -60 - hash(k, 1704) * 170, a: k, sp: 5 + hash(k, 1705) * 9, t: 0, b: 0, w: k % 3 === 0 ? 14 : 10 }); }
    if (fl.gib) { for (const p of fl.gib) { p.t += dtm; const l = wFloodAt(X, p.x), sy = GY - l * WFLH; p.vy += 420 * dtm; p.x += p.vx * dtm; p.y += p.vy * dtm; const fy = l > 0.3 ? sy + 1 : GY - 1; if (p.y > fy) { p.y = fy; if (!p.b && l <= 0.3) { p.b = 1; p.vy = -p.vy * 0.35; p.vx *= 0.6; } else { p.vy = 0; p.vx = l > 0.3 ? max(p.vx * 0.9, 46) : p.vx * (1 - 3 * dtm); p.sp = l > 0.3 ? 1.2 : 0; } }
        const x = p.x - cx; if (x < -20 || x > W + 20) continue; wPlPlank(x, p.y - 1.4, p.w, (p.a + p.t * p.sp) * 1.5708); }
      fl.gib = fl.gib.filter(p => p.t < 9 && p.x < X.x1 + 150); if (!fl.gib.length) fl.gib = null; } }
  for (let k = 0; k < 7; k++) { const wx = X.x0 - 20 + (time * (34 + k * 9) + k * 137) % span, l = wFloodAt(X, wx); if (l < 0.5) continue; const x = wx - cx; if (x < -24 || x > W + 4) continue; wPlPlank(x, GY - l * WFLH + 0.6 + sin(time * 3.1 + k * 2), 9 + (k % 3) * 4, sin(time * 1.7 + k) * 0.16, k % 3 === 2); } }
function wPlPlank(x, y, w, a, barrel) { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#050603'; g.lineWidth = 0.9; g.lineJoin = 'round'; g.beginPath(); if (barrel) g.ellipse(0, -1.4, w * 0.4, 2.6, 0, 0, 6.2832); else g.rect(-w / 2, -1.5, w, 3); g.stroke(); g.fillStyle = '#4a321c'; g.fill(); g.fillStyle = '#9a7242'; g.fillRect(-w / 2 + 0.5, barrel ? -3.2 : -1.5, w - 1, 0.9); g.fillStyle = '#6c6a84'; g.fillRect(-w / 2 + 1.6, -0.6, 0.8, 0.8); g.fillRect(w / 2 - 2.4, -0.6, 0.8, 0.8); g.restore(); }

/* ---------- drawn every frame ---------- */
function wPlBackFx(cx) { const F = WF, S = WHDS, A = F.amb, AC = T.ac, RP = T.ramp, on = x => x > cx - 60 && x < cx + W + 60, sm = g.imageSmoothingEnabled;
  if (S.tl) { T.lights = S.tl; S.tl = null; }
  /* a pale band of mist standing behind the play line, so a dark figure reads against the stone */
  g.fillStyle = S.plmb || (S.plmb = wHdLg(g, 0, GY - 58, 0, GY + 1, [0, 'rgba(176,186,112,0)', 0.55, 'rgba(176,186,112,0.2)', 1, 'rgba(196,204,130,0.34)'])); g.fillRect(0, GY - 58, W, 59);
  g.imageSmoothingEnabled = true;
  /* chimney smoke leaning off to the east */
  for (const [chx, chy] of A.ch || []) { if (!on(chx)) continue; const pf = wPlPuff(), ph = chx * 0.7; for (let q = 0; q < 8; q++) { const u = (time * 0.085 + q / 8 + ph) % 1, sz = 5 + u * 25, x = chx - cx + u * u * 36 + sin(u * 5.2 + ph + q) * (1 + u * 5), y = chy - 3 - u * 66; g.globalAlpha = (u < 0.1 ? u / 0.1 : (1 - u) ** 1.3) * 0.62; g.drawImage(pf.c, x - sz / 2, y - sz / 2, sz, sz); } g.globalAlpha = 1; }
  /* the lit windows breathe */
  for (const [wx, wy] of S.plw || []) if (on(wx)) wHdGlow(wx - cx, wy, 17 + sin(time * 2.3 + wx) * 1.2, '236,222,96', 0.2 + 0.05 * sin(time * 7 + wx * 3) * sin(time * 3.1 + wx));
  wPlFloodBack(cx);
  /* the hanged in the alleys, the signs on their chains */
  for (const c of F.cages) { if (!on(c.x)) continue; const sp = wHdHang({ kind: (S.plk && S.plk[round(c.x)]) || c.kind, len: c.len, x: c.x }), sa = sin(sin(time * c.sp + c.ph) * c.amp + c.kick * sin(time * 5.5 + c.ph)); g.save(); g.translate(c.x - cx, c.y0); g.rotate(-sa); g.drawImage(sp.c, -17, 0, sp.w, sp.h); g.restore(); }
  for (const [sx, sy, n] of A.sg || []) { if (!on(sx)) continue; const sp = wPlSign(n % 3), sa = sin(time * 1.4 + n) * 0.07 + sin(time * 2.9 + n * 2) * 0.03; g.fillStyle = '#0c0d07'; g.fillRect(sx - cx - 10, sy - 1.4, 20, 1.4); g.save(); g.translate(sx - cx, sy); g.rotate(sa); g.drawImage(sp.c, -10, 0, sp.w, sp.h); g.restore(); }
  /* low mist creeping along the quay */
  for (let k = 0; k < 11; k++) { const wx = ((k * 223 + time * (6 + (k % 3) * 4)) % (L + 300)) - 150, X = wx - cx; if (X < -180 || X > W + 10) continue; const sp = wPlFog(k % 3); g.drawImage(sp.c, round(X * S.s) / S.s, GY - 20 + (k % 2) * 3 + sin(time * 0.5 + k) * 1.5, sp.w, sp.h); }
  g.imageSmoothingEnabled = false;
  { const dt = clamp(time - S.nfT, 0, 0.1); S.nfT = time; S.nf = clamp(S.nf + (lock ? dt : -dt) / 0.4, 0, 1); } wHdBrk(cx); wPlPlats(cx);
  for (const e of F.eyes) { if (!on(e.x) || sin(time * 0.33 + e.p) < -0.25) continue; const bl = (time * 0.6 + e.p) % 1; if (bl < 0.09) continue; const X = e.x - cx; g.fillStyle = bl > 0.5 ? AC.f[2] : AC.f[1]; g.beginPath(); g.ellipse(X - 1.5, e.y + 0.5, 0.7, 0.5, 0, 0, 6.2832); g.ellipse(X + 1.5, e.y + 0.5, 0.7, 0.5, 0, 0, 6.2832); g.fill(); }
  /* lanterns of sulphur, the braziers */
  for (const s of F.sc) { if (!on(s.x)) continue; const X = s.x - cx; if (s.lan) { const sp = wPlLantern(), sa = sin(time * 1.7 + s.x) * 0.07 + sin(time * 3.1 + s.x * 0.5) * 0.03; g.imageSmoothingEnabled = true; g.save(); g.translate(X, s.py); g.rotate(-sa); g.drawImage(sp.c, -6, 0, sp.w, sp.h); g.restore(); g.imageSmoothingEnabled = false; wHdGlow(X + sa * 9, s.py + 9, 30 + sin(time * 10 + s.x) * 2, '232,224,104', 0.34 + 0.05 * sin(time * 17 + s.x)); wHdGlow(X, GY + 0.6, 40, '220,210,90', 0.3, 3.6); }
    else { wHdFlame(X, s.y - 3.4, 2.6, 9, AC.f, s.x); wHdGlow(X, s.y - 7, 34, AC.rgb, 0.34); } }
  for (const [lx, ly] of T.lights) { if (!on(lx)) continue; const X = lx - cx; wHdFlame(X, ly - 1.4, 6.4, 20, [RP[8], RP[10], RP[12]], lx); wHdGlow(X, ly - 9, 54 + sin(time * 11 + lx) * 4, AC.rgb, 0.3); }
  for (const s of F.drips) if (on(s.x) && s.t < 0.7) { g.fillStyle = s.c; g.beginPath(); g.ellipse(s.x - cx + 0.5, s.y + 0.8, 0.6, s.t < 0.3 ? 1.3 : 0.8, 0, 0, 6.2832); g.fill(); }
  for (const d of F.drops) { g.fillStyle = d.c; g.beginPath(); g.ellipse(d.x - cx + 0.5, d.y - 0.6, 0.55, 1.7, 0, 0, 6.2832); g.fill(); }
  for (const w of F.wisps) { const wx = w.x + sin(time * w.s + w.p) * 46 + sin(time * w.s * 2.3 + w.p) * 9; if (!on(wx)) continue; const X = wx - cx, Y = w.y + sin(time * w.s * 1.7 + w.p * 2) * 13; g.fillStyle = AC.f[1]; g.beginPath(); g.arc(X, Y, 1.4, 0, 6.2832); g.fill(); g.fillStyle = AC.f[2]; g.beginPath(); g.arc(X, Y - 0.2, 0.7, 0, 6.2832); g.fill(); wHdGlow(X, Y, 14, AC.rgb, 0.3 + 0.14 * sin(time * 3 + w.p)); }
  for (const r of F.rats) wHdRat(r.x - cx, r.d > 0 ? 1 : -1, r.p <= 0, r.x * 0.1);
  for (const c of F.crows) { if (c.st === 2 || !on(c.x)) continue; const X = c.x - cx; if (c.st === 1 || c.st === 3) wHdCrow(X, c.y, c.f, 'fly', c.p); else wHdCrow(X, c.y - (c.hp > 0 ? sin(c.hp / 0.2 * PI) * 3 : 0), c.f, c.hp <= 0 && hash(floor(time * 1.6 + c.p), c.hx) > 0.78 ? 'peck' : 'sit', c.p); }
  /* flies over the cart and the coffins */
  g.fillStyle = '#0a0c05'; for (const fx of [428, 1576]) { const X = fx - cx; if (X < -30 || X > W + 30) continue; g.beginPath(); for (let k = 0; k < 7; k++) { const px = X + sin(time * (3 + k * 0.7) + k * 2) * (10 + k * 2), py = GY - 30 + cos(time * (4.1 + k * 0.5) + k) * 9 - k; g.moveTo(px + 0.55, py); g.arc(px, py, 0.55, 0, 6.2832); } g.fill(); }
  g.imageSmoothingEnabled = sm; }
function wPlFrontFx(cx) { const AC = T.ac; wPlFloodFront(cx);
  /* spores rising out of the miasma */
  for (let k = 0; k < 16; k++) { const sp = 5 + hash(k, 3) * 12, ph = hash(k, 4) * 6.28, x = (((hash(k, 1) * 997 - cx * 0.9 + sin(time * 0.7 + ph) * 18) % (W + 40)) + W + 40) % (W + 40) - 20, y = H - ((hash(k, 2) * (H + 30) + time * sp) % (H + 30)) + sin(time * 1.3 + ph) * 5 - VY, tw = 0.5 + 0.5 * sin(time * 2.2 + ph);
    g.fillStyle = k % 3 === 0 ? wHdA(AC.f[1], 0.3 + 0.6 * tw) : k % 3 === 1 ? 'rgba(124,130,48,0.7)' : 'rgba(182,180,84,0.7)'; g.beginPath(); g.arc(x, y, k % 3 === 0 ? 0.8 : 0.55, 0, 6.2832); g.fill(); }
  if (WLT > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(210,220,140,' + min(1, WLT) * 0.14 + ')'; g.fillRect(0, -VY, W, H); g.globalCompositeOperation = 'source-over'; } }
/* the near layer: mooring posts with an iron lamp arm, reeds and a kerb along the bottom edge; then the rain */
function wPlForeSpr() { return wHdSpr('plfore', 1400, H, X => { X.fillStyle = '#040603'; const B = H;
    /* mooring bollards with a rope between, low in the corner of the eye */
    for (const tx of [90, 640, 1180]) { const P = new Path2D(); wHdRR(P, tx - 9, B - 40, 18, 44, 3); wHdRR(P, tx - 11.5, B - 44, 23, 7, 2.4); X.fill(P); X.strokeStyle = '#040603'; X.lineWidth = 2; X.beginPath(); X.moveTo(tx + 9, B - 30); X.quadraticCurveTo(tx + 60, B - 4, tx + 120, B - 8); X.stroke(); X.strokeStyle = 'rgba(128,140,60,0.55)'; X.lineWidth = 0.8; X.beginPath(); X.moveTo(tx + 11, B - 43.4); X.lineTo(tx + 11, B - 38.4); X.moveTo(tx + 8.6, B - 36); X.lineTo(tx + 8.6, B); X.stroke(); }
    for (let fx = 0; fx < 1400; fx += 5) { if (hash(fx, 352) >= 0.55) continue; const hh = 10 + hash(fx, 351) * 22, tx = fx + (hash(fx, 353) - 0.5) * 8, R = new Path2D(); R.moveTo(fx - 0.7, B); R.quadraticCurveTo(fx, B - hh * 0.5, tx, B - hh); R.quadraticCurveTo(fx + 0.6, B - hh * 0.5, fx + 0.9, B); R.closePath(); if (hh > 22) R.ellipse(tx, B - hh - 2, 1.1, 3.4, (tx - fx) * 0.04, 0, 6.2832); X.fill(R); }
    X.beginPath(); X.moveTo(0, B); for (let fx = 0; fx <= 1400; fx += 4) X.lineTo(fx, B - 5 - sin(fx / 1400 * 6.283 * 11) * 1.5); X.lineTo(1400, B); X.fill(); }); }
function wPlFore(off) { const S = WHDS, s = S.s, w = 1400, sm = g.imageSmoothingEnabled, o = ((off % w) + w) % w, sp = wPlForeSpr();
  g.globalAlpha = 1 - S.nf * 0.86; for (let X = -o; X < W; X += w) g.drawImage(sp.c, round(X * s) / s, -VY, sp.w, sp.h); g.globalAlpha = 1;
  if (S.rain) { const hit = []; g.save(); g.transform(1, 0, -0.1, 1, 0, 0); g.fillStyle = 'rgba(206,212,140,0.36)';
    for (const r of rain) { r.y += r.v / 60; r.x -= r.v * 0.1 / 60; if (r.y > GY - r.l) { hit.push(r.x); r.y = -VY - 8 - (round(r.x) * 7) % 40; r.x = random() * (W + 60); continue; } g.fillRect(r.x + 0.1 * r.y, r.y, 0.45, r.l * 2.2); } g.restore();
    g.fillStyle = 'rgba(222,228,160,0.55)'; for (const x of hit) { g.fillRect(x - 0.2, GY - 2.8, 0.4, 2.4); g.fillRect(x - 2, GY - 1.7, 0.9, 0.4); g.fillRect(x + 1.1, GY - 1.7, 0.9, 0.4); } }
  g.imageSmoothingEnabled = sm; }
function wPlJobs() { const S = WHDS, J = f => () => { f(); return true; }; return [
  J(() => { S.sky = wPlSky(); }), J(() => { S.cl = [wPlDeck(0)]; }), J(() => { S.cl.push(wPlDeck(1)); }), J(() => { S.pl = { far: wPlFar() }; }), J(() => { S.pl.mid = wPlAqueduct(); }), J(() => { S.pl.near = wPlRoofs(); }),
  J(() => { S.items = wPlItems(); }), J(wPlForeSpr), J(wPlLantern), J(wPlPuff), ...[0, 1, 2].flatMap(v => [J(() => wPlFog(v)), J(() => wPlSign(v))]), ...WF.cages.map(c => J(() => wHdHang({ kind: S.plk[round(c.x)] || c.kind, len: c.len, x: c.x })))]; }
WHDA.plague = { jobs: wPlJobs, between: wPlBetween, backFx: wPlBackFx, frontFx: wPlFrontFx, fore: wPlFore, plats: wPlPlats };

/* =====================================================================================================================
   ACT III AT DISPLAY RESOLUTION: the frozen fortress (the wall-walk under the storm). Registers WHDA.fortress.
   Light: the moon, high on the right, cold; the fires are the only warm things. Wind and snow go from left to right:
   snow lies on every ledge and is plastered on the windward (left) faces, the moon catches the right ones.
   ===================================================================================================================== */
const WFRC = { sky: ['#04060d', '#091021', '#131e37', '#21304d', '#384b6e'], hz: '134,158,200', moon: '#e6eeff', rim: '#b4cdf2', ink: '#03050b', sn: ['#f6faff', '#d3dff2', '#9db0cf', '#64789c'] };
const WFR_TW = [150, 760, 1380], WFR_G0 = 980, WFR_G1 = 1200;
const wFrInT = x => WFR_TW.some(t => x >= t && x < t + 150);
/* the top of the parapet at x: merlons and crenels, torn down in block steps inside the breach (the same rule the pixel wall is cut with) */
function wFrTop(x) { const t = (((x % 30) + 30) % 30) < 16 ? 148 : 172; if (x < WFR_G0 || x >= WFR_G1) return t; const u = min(x - WFR_G0, WFR_G1 - x), st = floor(u / 9) + (hash(floor(x / 8), 977) < 0.35 ? 1 : 0); return max(t, min(GY - 16 + (hash(floor(x / 16), 978) < 0.4 ? 8 : 0), 148 + st * 8)); }
/* snow lying on a ledge from x0 to x1 at y: a soft body, lit on top, blue underneath, sagging a little over the ends */
function wFrCap(X, x0, x1, y, th, sd = 0, ov = 1) { const w = x1 - x0; if (w < 1.2) return; const n = max(2, round(w / 5)), pts = [[x0 - ov, y + 0.5]]; for (let q = 0; q <= n; q++) { const u = q / n; pts.push([x0 + u * w, y - th * (0.55 + 0.45 * sin(u * PI)) * (0.7 + 0.5 * hash(q + sd, x0 * 0.37))]); } pts.push([x1 + ov, y + 0.5]); pts.push([x1 + ov * 0.6, y + 1.3]); pts.push([x0 - ov * 0.6, y + 1.3]);
  const P = new Path2D(), C = WFRC.sn; wHdBlob(P, pts, 0.45); X.fillStyle = wHdLg(X, 0, y - th, 0, y + 1.4, [0, C[0], 0.5, C[1], 1, C[2]]); X.fill(P); X.save(); X.clip(P); X.fillStyle = wHdA(C[3], 0.55); X.fillRect(x0 - ov - 1, y + 0.5, w + ov * 2 + 2, 1); X.fillStyle = 'rgba(255,255,255,0.75)'; X.fillRect(x0 + w * 0.45, y - th * 1.4, w * 0.6, th * 0.55); X.restore(); }
/* an icicle hanging from (x, y) */
function wFrIce(X, x, y, ln, w = 1.3) { const P = new Path2D(); P.moveTo(x - w / 2, y); P.lineTo(x + w / 2, y); P.quadraticCurveTo(x + w * 0.22, y + ln * 0.6, x + 0.05, y + ln); P.quadraticCurveTo(x - w * 0.3, y + ln * 0.55, x - w / 2, y); X.fillStyle = wHdLg(X, 0, y, 0, y + ln, [0, 'rgba(150,180,220,0.92)', 0.6, 'rgba(196,220,246,0.95)', 1, '#f4faff']); X.fill(P); X.fillStyle = 'rgba(255,255,255,0.8)'; X.fillRect(x + w * 0.12, y + 0.4, 0.35, ln * 0.55); }
function wFrIcicles(X, x0, x1, y, sd, dens = 0.5, mx = 7) { for (let x = x0 + 1; x < x1 - 0.5; x += 2.2) { const h0 = hash(floor(x * 3), sd); if (h0 > dens) continue; wFrIce(X, x + h0, y, 1.5 + hash(floor(x * 3), sd + 1) ** 2 * mx, 1 + h0); } }

/* ---------- the sky, the storm decks, the mountains, the keep, the pass ---------- */
function wFrSky() { const s = WHDS.s, c = wHdMk(W * s, H * s), X = c.getContext('2d'), C = WFRC.sky, MX = 420, MY = 96, TAU = 6.2832; X.setTransform(s, 0, 0, s, 0, 0);
  X.fillStyle = wHdLg(X, 0, 0, 0, GY + VY, [0, C[0], 0.25, C[1], 0.5, C[2], 0.75, C[3], 1, C[4]]); X.fillRect(0, 0, W, H);
  /* stars in the gaps, a wide halo of ice round the moon */
  for (let k = 0; k < 90; k++) { const x = hash(k, 601) * W, y = hash(k, 602) * 170, r = 0.25 + hash(k, 603) ** 3 * 0.7; X.fillStyle = 'rgba(214,228,255,' + (0.25 + hash(k, 604) * 0.6) + ')'; X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill(); }
  X.fillStyle = wHdRg(X, MX, MY, 8, 190, [0, 'rgba(170,196,240,0.4)', 0.3, 'rgba(120,150,206,0.18)', 1, 'rgba(80,110,170,0)']); X.fillRect(0, 0, W, H);
  X.strokeStyle = 'rgba(190,212,250,0.16)'; X.lineWidth = 3; X.beginPath(); X.arc(MX, MY, 52, 0, TAU); X.stroke(); X.strokeStyle = 'rgba(226,238,255,0.22)'; X.lineWidth = 0.7; X.beginPath(); X.arc(MX, MY, 50.6, 0, TAU); X.stroke();
  /* torn banks of storm cloud driven east: dark bodies, the edge toward the moon lit */
  for (let k = 0; k < 9; k++) { const cx = (k + hash(k, 617)) / 9 * (W + 160) - 80, cy = 30 + hash(k, 618) * 150, bw = 130 + hash(k, 619) * 150, bh = 12 + hash(k, 620) * 13 + (cy > 120 ? 6 : 0), d = hypot(MX - cx, MY - cy) || 1, near = clamp(1 - d / 320, 0, 1); wHdCloud(X, cx, cy, bw, bh, 300 + k, wMix('#0b1224', '#31456c', near * 0.7), '#070b18', 'rgba(196,216,252,' + (0.25 + 0.6 * near) + ')', 0.96, { lx: (MX - cx) / d, ly: (MY - cy) / d, fade: 0.35, deck: cy < 90 ? 1 : 0 }); }
  for (let k = 0; k < 5; k++) { const cx = hash(k, 611) * (W + 120) - 60, cy = 16 + hash(k, 612) * 170, hw = 50 + hash(k, 613) * 70, th = 3 + hash(k, 614) * 5, dm = hypot(cx - MX, cy - MY), near = clamp(1 - dm / 300, 0, 1), sd = cx < MX ? 1 : -1, n = 10, up = [], lo = [];
    for (let q = 0; q <= n; q++) { const u = q / n, sk = (u - 0.5) * hw * 0.03; up.push([cx - hw + u * hw * 2, cy - sk - sin(u * PI) ** 0.7 * th * (0.6 + 0.6 * hash(k * 9 + q, 615))]); if (q > 0 && q < n) lo.unshift([cx - hw + u * hw * 2 + 6, cy - sk + sin(u * PI) * th * (0.25 + 0.3 * hash(k * 5 + q, 616))]); }
    const P = new Path2D(); wHdBlob(P, up.concat(lo), 0.55); const body = wHdLg(X, 0, cy - th, 0, cy + th * 0.6, [0, 'rgba(7,10,20,0.94)', 0.55, 'rgba(14,21,38,0.9)', 1, 'rgba(40,56,88,0.62)']);
    X.fillStyle = body; X.fill(P); X.save(); X.clip(P); X.fillStyle = 'rgba(190,212,250,' + (0.16 + 0.6 * near) + ')'; X.fill(P); X.translate(-sd * 1.5, 2.4 + near * 1.8); X.fillStyle = 'rgba(7,10,20,1)'; X.fill(P); X.fillStyle = body; X.fill(P); X.restore();
    /* rags torn off the lee end */
    for (let q = 0; q < 3; q++) { const rx = cx + hw * (0.9 + q * 0.22), ry = cy - hw * 0.08 + (q - 1) * th * 0.5, R = new Path2D(); R.ellipse(rx, ry, 9 - q * 2, 1.6 - q * 0.3, -0.08, 0, TAU); X.fillStyle = 'rgba(12,18,34,' + (0.6 - q * 0.15) + ')'; X.fill(R); } }
  X.fillStyle = wHdLg(X, 0, 0, 0, 80, [0, 'rgba(2,3,8,0.6)', 1, 'rgba(2,3,8,0)']); X.fillRect(0, 0, W, 80);
  /* the moon: a cold disc, shaded on the lower left, its seas, a rag of cloud across it */
  const D = new Path2D(); D.arc(MX, MY, 13, 0, TAU); X.fillStyle = wHdRg(X, MX, MY, 10, 34, [0, 'rgba(214,228,255,0.5)', 1, 'rgba(160,190,240,0)']); X.fillRect(MX - 34, MY - 34, 68, 68);
  X.fillStyle = '#eef4ff'; X.fill(D); X.save(); X.clip(D); X.fillStyle = wHdRg(X, MX + 5, MY - 5, 2, 22, [0, '#ffffff', 0.5, WFRC.moon, 1, '#8fa4cc']); X.fillRect(MX - 13, MY - 13, 26, 26);
  X.fillStyle = 'rgba(120,142,188,0.5)'; for (const [dx, dy, rx, ry, a] of [[-4.5, -2, 3.6, 2.6, 0.5], [2.5, 3.5, 3.4, 2.2, -0.2], [-1.5, 6, 2.2, 1.4, 0.1], [5.5, -4.5, 1.7, 1.3, 0], [-6.5, 4, 1.4, 1.8, 0.3]]) { X.beginPath(); X.ellipse(MX + dx, MY + dy, rx, ry, a, 0, TAU); X.fill(); } X.restore();
  X.strokeStyle = 'rgba(236,244,255,0.55)'; X.lineWidth = 0.5; X.stroke(D);
  for (const [y, x0, x1, a] of [[MY + 5, MX - 40, MX + 26, 0.42], [MY - 8, MX - 8, MX + 46, 0.24]]) { const P = new Path2D(); P.moveTo(x0, y); P.bezierCurveTo(x0 + (x1 - x0) * 0.3, y - 2.8, x0 + (x1 - x0) * 0.7, y - 2.4, x1, y - 1); P.bezierCurveTo(x0 + (x1 - x0) * 0.7, y + 1.6, x0 + (x1 - x0) * 0.3, y + 2.2, x0, y); X.fillStyle = 'rgba(16,24,44,' + a + ')'; X.fill(P); }
  return { c }; }
/* a deck of scud: long ragged strata that the wind drives across everything */
function wFrDeck(v) { const s = WHDS.s, w = 800, hh = 90, c = wHdMk(w * s, hh * s), X = c.getContext('2d'); X.setTransform(s, 0, 0, s, 0, 0);
  for (let k = 0; k < 6; k++) { const cx = hash(k, 621 + v * 10) * w, cy = 14 + hash(k, 622 + v * 10) * (hh - 30), hw = 70 + hash(k, 623 + v * 10) * 110, th = 6 + hash(k, 624 + v) * 9, a = 0.5 + hash(k, 625) * 0.34;
    for (const o of [-w, 0, w]) { const x = cx + o; if (x + hw < -10 || x - hw > w + 10) continue; const P = new Path2D(); P.moveTo(x - hw, cy + 2); P.bezierCurveTo(x - hw * 0.5, cy - th * 1.6, x + hw * 0.3, cy - th * 1.5, x + hw, cy - th * 0.9); P.bezierCurveTo(x + hw * 0.6, cy + th * 0.6, x - hw * 0.4, cy + th * 1.2, x - hw, cy + 2);
      X.fillStyle = wHdLg(X, 0, cy - th * 1.4, 0, cy + th, [0, 'rgba(6,9,18,' + a + ')', 0.6, 'rgba(16,24,42,' + a + ')', 1, v ? 'rgba(84,106,150,' + a * 0.8 + ')' : 'rgba(52,70,108,' + a * 0.8 + ')']); X.fill(P); } }
  return { c, w, h: hh, v: v ? 22 : 11, r: v ? 0.03 : 0.015, y: v ? 84 : 14 }; }
const WFR_PK = [[52, 96, 74], [168, 122, 56], [286, 82, 92], [404, 114, 62], [522, 90, 84], [612, 126, 46]], WFR_FF = [[110, 139], [348, 126], [470, 131]];
function wFrFarTop(px) { let y = 178; for (const [x, ay, hw] of WFR_PK) for (const o of [-640, 0, 640]) { const d = abs(px - x - o); if (d < hw * 1.5) y = min(y, ay + d * (0.72 + 0.1 * sin(x)) + (fbm(px * 0.09 + x, 3) - 0.5) * 9 * min(1, d / 14)); } return y; }
function wFrFar() { const w = 640; return wHdPlane(w, 60, 218, 0.06, 0, X => { const P = wHdSkyline(wFrFarTop, w, 218, 0, 0.5); X.fillStyle = wHdLg(X, 0, 80, 0, 200, [0, '#1a2640', 0.6, '#27375a', 1, '#40557c']); X.fill(P); X.save(); X.clip(P);
    /* the snow faces the moon lights, the gullies in shadow */
    for (const [x, ay, hw] of WFR_PK) { const F = new Path2D(); F.moveTo(x - 1, ay - 2); F.lineTo(x + hw * 1.2, ay + hw * 0.95); F.lineTo(x + hw * 0.62, ay + hw * 0.9); F.lineTo(x + hw * 0.5, ay + hw * 0.5); F.lineTo(x + hw * 0.26, ay + hw * 0.62); F.lineTo(x + hw * 0.16, ay + hw * 0.24); F.lineTo(x + 1.5, ay + hw * 0.3); F.closePath(); X.fillStyle = wHdLg(X, 0, ay, 0, ay + hw, [0, 'rgba(206,222,252,0.55)', 0.5, 'rgba(150,176,224,0.3)', 1, 'rgba(110,138,190,0)']); X.fill(F); for (const q of [0.4, 0.75]) { const F2 = new Path2D(); F2.moveTo(x + hw * q, ay + hw * q * 0.8); F2.lineTo(x + hw * (q + 0.34), ay + hw * (q * 0.8 + 0.4)); F2.lineTo(x + hw * (q + 0.1), ay + hw * (q * 0.8 + 0.34)); F2.closePath(); X.fillStyle = 'rgba(206,222,252,0.3)'; X.fill(F2); }
      const G = new Path2D(); G.moveTo(x - 2, ay + 1); G.lineTo(x - hw * 0.9, ay + hw * 0.8); G.lineTo(x - hw * 0.5, ay + hw * 0.74); G.lineTo(x - hw * 0.3, ay + hw * 0.34); G.lineTo(x - 3, ay + hw * 0.4); G.closePath(); X.fillStyle = 'rgba(8,12,26,0.34)'; X.fill(G); }
    X.fillStyle = wHdLg(X, 0, 150, 0, 218, [0, 'rgba(' + WFRC.hz + ',0)', 1, 'rgba(' + WFRC.hz + ',0.5)']); X.fillRect(0, 150, w, 68); X.restore();
    /* the watch towers of the valley on their shoulders of rock */
    for (const [fx, fy] of WFR_FF) { const T2 = new Path2D(); T2.rect(fx - 3, fy + 2, 6, 14); T2.rect(fx - 4, fy, 8, 2.4); for (const q of [-4, -1, 2]) T2.rect(fx + q, fy - 1.6, 2, 1.8); X.fillStyle = '#131c32'; X.fill(T2); X.fillStyle = 'rgba(190,212,250,0.5)'; X.fillRect(fx + 2.4, fy + 2, 0.6, 14); } }); }
function wFrKeepTop(px) { const u = ((px % 900) + 900) % 900; let y = 196 - 5 * sin(u / 900 * 6.2832 * 2) + (fbm(u * 0.05, 9) - 0.5) * 6; const crag = (x0, x1, top, sk) => { if (u > x0 && u < x1) { const m = (x0 + x1) / 2, hw = (x1 - x0) / 2, d = abs(u - m) / hw; y = min(y, top + (d < 0.34 ? 0 : (d - 0.34) ** 1.3 * sk) + (fbm(u * 0.14, 4) - 0.5) * (d < 0.34 ? 1.5 : 9)); } }; crag(410, 730, 122, 150); crag(360, 500, 140, 120); crag(416, 528, 120, 90); crag(690, 820, 166, 80); return y; }
function wFrKeep() { const w = 900; return wHdPlane(w, -78, 218, 0.115, 0, X => { const RIM = 'rgba(176,202,246,0.75)', R = new Path2D(), B = new Path2D(), lit = new Path2D(), sn = new Path2D();
    X.fillStyle = wHdRg(X, 560, 96, 10, 150, [0, 'rgba(150,178,228,0.36)', 0.5, 'rgba(120,150,206,0.16)', 1, 'rgba(100,130,190,0)']); X.fillRect(380, 20, 360, 198);
    const rock = wHdSkyline(wFrKeepTop, w, 218, 0, 0.5); X.fillStyle = wHdLg(X, 0, 110, 0, 210, [0, '#0f1830', 0.6, '#1b2847', 1, '#34476c']); X.fill(rock);
    X.save(); X.clip(rock); for (let k = 0; k < 16; k++) { const x = 380 + hash(k, 631) * 420, y = wFrKeepTop(x) + 2, hh = 10 + hash(k, 632) * 34, F = new Path2D(); F.moveTo(x, y); F.lineTo(x + 5 + hash(k, 633) * 8, y + hh); F.lineTo(x + 1.5, y + hh * 0.9); F.closePath(); X.fillStyle = 'rgba(176,202,246,' + (0.16 + hash(k, 634) * 0.26) + ')'; X.fill(F); } X.restore();
    /* the keep: a great square donjon between two turrets, the curtain along the edge of the crag, the gate tower and its bridge */
    const tower = (x0, x1, top, mer) => { B.rect(x0, top, x1 - x0, 126 - top); for (let x = x0 - 1; x < x1; x += mer * 2) B.rect(x, top - mer, mer, mer + 0.5); B.rect(x0 - 1, top - 0.4, x1 - x0 + 2, 1.6); lit.rect(x1 - 0.9, top - mer, 0.9, 126 - top + mer); sn.rect(x0 - 1, top - mer - 0.7, x1 - x0 + 2, 0.8); };
    tower(520, 612, 108, 2.4); tower(548, 584, 58, 3); tower(524, 540, 86, 2); tower(594, 608, 80, 2); tower(446, 464, 96, 2.2); B.rect(444, 118, 22, 14);
    /* roofs: the donjon's steep hip, the turrets' caps */
    for (const [x0, x1, top, hh] of [[546, 586, 55, 22], [522.6, 541.4, 84, 12], [592.6, 609.4, 78, 13]]) { R.moveTo(x0, top); R.lineTo((x0 + x1) / 2 - 1.4, top - hh); R.lineTo((x0 + x1) / 2 + 1.4, top - hh); R.lineTo(x1, top); R.closePath(); lit.moveTo((x0 + x1) / 2 + 1.4, top - hh); lit.lineTo(x1, top); lit.lineTo(x1 - 1, top); lit.lineTo((x0 + x1) / 2 + 0.9, top - hh + 1.6); lit.closePath(); }
    B.moveTo(464, 112); B.lineTo(520, 112); B.lineTo(520, 124); B.lineTo(512, 124); B.quadraticCurveTo(492, 106, 472, 124); B.lineTo(464, 124); B.closePath(); sn.rect(464, 111.4, 56, 0.8);
    X.fillStyle = wHdLg(X, 0, 40, 0, 130, [0, '#070c1a', 1, '#0e1730']); X.fill(B); X.fillStyle = '#050916'; X.fill(R); X.fillStyle = RIM; X.fill(lit); X.fillStyle = 'rgba(226,238,255,0.7)'; X.fill(sn);
    X.fillStyle = '#04070f'; for (const [x, y, hh] of [[565, 70, 6], [557, 88, 5], [574, 88, 5], [565, 110, 9], [531, 96, 4], [600, 92, 4], [454, 106, 5]]) { X.beginPath(); X.moveTo(x - 1, y + hh); X.lineTo(x - 1, y + 1); X.quadraticCurveTo(x, y - 0.6, x + 1, y + 1); X.lineTo(x + 1, y + hh); X.fill(); }
    X.strokeStyle = '#080e1e'; X.lineWidth = 0.7; X.beginPath(); X.moveTo(566, 33); X.lineTo(566, 22.5); X.stroke(); X.fillStyle = '#5a1420'; X.beginPath(); X.moveTo(566.3, 23); X.quadraticCurveTo(571, 22, 575, 24.6); X.quadraticCurveTo(571, 25.6, 566.3, 27.4); X.fill();
    /* the watch tower (the act's tall landmark): the tower the watch fled to, on its own knuckle of the crag, running off the top of the picture */
    { const cxT = 472, Tb = new Path2D(), Sn = new Path2D(), Dk = new Path2D(); Tb.rect(cxT - 21, -80, 42, 116); Tb.moveTo(cxT - 29, 34); Tb.lineTo(cxT + 29, 34); Tb.lineTo(cxT + 32, 128); Tb.lineTo(cxT - 32, 128); Tb.closePath(); Tb.rect(cxT - 27, -39, 54, 8);
      for (let k = 0; k < 9; k++) Tb.rect(cxT - 26 + k * 6, -31, 3.4, 3.2);
      X.fillStyle = wHdLg(X, 0, -78, 0, 128, [0, '#0a1124', 0.5, '#0f1930', 1, '#1b2948']); X.fill(Tb);
      X.save(); X.clip(Tb); X.fillStyle = wHdLg(X, cxT + 4, 0, cxT + 32, 0, [0, 'rgba(120,150,210,0)', 0.7, 'rgba(120,150,210,0.2)', 1, 'rgba(176,202,246,0.5)']); X.fillRect(cxT, -80, 34, 210); X.fillStyle = wHdLg(X, cxT - 32, 0, cxT - 8, 0, [0, 'rgba(2,4,10,0.55)', 1, 'rgba(2,4,10,0)']); X.fillRect(cxT - 33, -80, 26, 210);
      X.strokeStyle = 'rgba(4,7,16,0.5)'; X.lineWidth = 0.5; X.beginPath(); for (let y = -72; y < 128; y += 8.5) { X.moveTo(cxT - 33, y); X.lineTo(cxT + 33, y); for (let q = 0; q < 7; q++) { const bx = cxT - 30 + q * 10 + ((y / 8.5 | 0) & 1) * 5; X.moveTo(bx, y); X.lineTo(bx, y + 8.5); } } X.stroke();
      X.fillStyle = wHdLg(X, 0, -31, 0, -20, [0, 'rgba(2,4,10,0.6)', 1, 'rgba(2,4,10,0)']); X.fillRect(cxT - 21, -31, 42, 11); X.fillStyle = wHdLg(X, 0, 36, 0, 48, [0, 'rgba(2,4,10,0.5)', 1, 'rgba(2,4,10,0)']); X.fillRect(cxT - 30, 36, 60, 12); X.restore();
      X.fillStyle = RIM; X.fillRect(cxT + 20.2, -80, 0.8, 41); X.fillRect(cxT + 20.2, -28, 0.8, 62); X.fillRect(cxT + 26.2, -39, 0.8, 8); { const E = new Path2D(); E.moveTo(cxT + 28.3, 34); E.lineTo(cxT + 29, 34); E.lineTo(cxT + 32, 128); E.lineTo(cxT + 31.2, 128); E.closePath(); X.fill(E); }
      /* snow on the gallery and the set-back, icicles under both */
      for (const [a, b, y, th] of [[cxT - 28, cxT + 28, -39, 2.6], [cxT - 30, cxT - 20, 34, 2.2], [cxT + 20, cxT + 30, 34, 2.2]]) { Sn.moveTo(a, y + 0.4); for (let x = a; x <= b; x += 1) Sn.lineTo(x, y - th * (0.5 + 0.5 * sin((x - a) / (b - a) * PI) ** 0.4) - hash(x | 0, 644) * 0.5); Sn.lineTo(b, y + 0.4); Sn.closePath(); }
      X.fillStyle = 'rgba(214,228,252,0.92)'; X.fill(Sn); X.fillStyle = 'rgba(190,212,246,0.8)'; for (let k = 0; k < 22; k++) { const up = k < 12, ix = up ? cxT - 25 + k * 4.4 + hash(k, 645) * 2 : (k % 2 ? cxT - 29 + hash(k, 646) * 8 : cxT + 21 + hash(k, 646) * 8), iy = up ? -27.8 : 34.4, il = 2 + hash(k, 647) * (up ? 6 : 5); X.beginPath(); X.moveTo(ix - 0.6, iy); X.lineTo(ix + 0.6, iy); X.lineTo(ix, iy + il); X.fill(); }
      /* arrow slits, dark; the windows still lit; the gate */
      const win = (x, y, w2, hh, lit) => { X.fillStyle = '#03050c'; X.beginPath(); X.moveTo(x - w2, y + hh); X.lineTo(x - w2, y + w2); X.quadraticCurveTo(x, y - w2 * 0.9, x + w2, y + w2); X.lineTo(x + w2, y + hh); X.fill(); if (lit) { X.fillStyle = wHdRg(X, x, y + hh * 0.5, 0.5, 13, [0, 'rgba(255,170,70,0.5)', 0.4, 'rgba(255,140,50,0.16)', 1, 'rgba(255,140,50,0)']); X.fillRect(x - 13, y - 10, 26, 26 + hh); X.fillStyle = '#ffb040'; X.beginPath(); X.moveTo(x - w2 + 0.5, y + hh - 0.4); X.lineTo(x - w2 + 0.5, y + w2); X.quadraticCurveTo(x, y - w2 * 0.5, x + w2 - 0.5, y + w2); X.lineTo(x + w2 - 0.5, y + hh - 0.4); X.fill(); X.fillStyle = '#ffe6a0'; X.fillRect(x - w2 + 0.7, y + w2 * 0.8, w2 * 2 - 1.4, 1.2); X.fillStyle = '#03050c'; X.fillRect(x - 0.25, y, 0.5, hh); } };
      win(cxT - 9, -62, 0.9, 7); win(cxT + 10, -52, 0.9, 7); win(cxT, -21, 2.2, 8, 1); win(cxT - 10, 4, 0.9, 7); win(cxT + 9, 14, 1.3, 6, 1); win(cxT - 14, 52, 0.9, 7); win(cxT + 12, 66, 0.9, 7); win(cxT - 6, 80, 1.5, 6.5, 1); win(cxT + 15, 98, 0.9, 7);
      X.fillStyle = '#03050c'; X.beginPath(); X.moveTo(cxT - 6.5, 128); X.lineTo(cxT - 6.5, 113); X.quadraticCurveTo(cxT, 104, cxT + 6.5, 113); X.lineTo(cxT + 6.5, 128); X.fill(); X.strokeStyle = 'rgba(120,150,210,0.5)'; X.lineWidth = 0.6; X.beginPath(); X.moveTo(cxT - 7.4, 128); X.lineTo(cxT - 7.4, 113); X.quadraticCurveTo(cxT, 103, cxT + 7.4, 113); X.lineTo(cxT + 7.4, 128); X.stroke(); X.strokeStyle = 'rgba(40,56,90,0.9)'; X.lineWidth = 0.5; X.beginPath(); for (let q = -4; q <= 4; q += 2) { X.moveTo(cxT + q, 109); X.lineTo(cxT + q, 119); } X.stroke();
      /* a frozen banner on the lower stage */
      X.fillStyle = '#04070f'; X.fillRect(cxT + 12.6, 39, 0.8, 24); const Bn = new Path2D(); Bn.moveTo(cxT + 13.4, 40.5); Bn.quadraticCurveTo(cxT + 17, 41.6, cxT + 20.4, 40.8); Bn.lineTo(cxT + 20, 57); Bn.lineTo(cxT + 17, 54.4); Bn.lineTo(cxT + 13.4, 58); Bn.closePath(); X.fillStyle = wHdLg(X, cxT + 13, 0, cxT + 21, 0, [0, '#4a0f1a', 0.6, '#7a1c26', 1, '#9a2a30']); X.fill(Bn); X.fillStyle = 'rgba(226,238,255,0.8)'; X.fillRect(cxT + 13.2, 40, 7.4, 0.8); }
    /* the road up to the gate, and the relief column frozen on it where the storm took it */
    const road = t => [250 + t * 198 + sin(t * 9) * 14 * (1 - t), 200 - t * 70 - sin(t * 3.1) * 6]; X.strokeStyle = 'rgba(150,176,224,0.4)'; X.lineWidth = 1.5; X.lineCap = 'round'; X.beginPath(); for (let q = 0; q <= 40; q++) { const [x, y] = road(q / 40); if (q) X.lineTo(x, y); else X.moveTo(x, y); } X.stroke();
    for (let k = 0; k < 17; k++) { const [x, y] = road(0.16 + k * 0.035 + (hash(k, 641) - 0.5) * 0.012), M = new Path2D(); M.moveTo(x - 1.1, y + 0.4); M.lineTo(x - 0.9, y - 3); M.quadraticCurveTo(x, y - 5.4, x + 0.9, y - 3); M.lineTo(x + 1.1, y + 0.4); M.closePath(); X.fillStyle = '#0a1122'; X.fill(M); X.fillStyle = 'rgba(214,228,255,0.8)'; X.fillRect(x - 0.7, y - 4.6, 1.5, 0.6); X.fillRect(x + 0.7, y - 3.4, 0.35, 3);
      if (k % 5 === 2) { X.fillStyle = '#0a1122'; X.fillRect(x + 1.2, y - 12, 0.5, 12.4); X.fillStyle = '#6a1a26'; X.beginPath(); X.moveTo(x + 1.7, y - 12); X.lineTo(x + 6, y - 11); X.lineTo(x + 1.7, y - 8.6); X.fill(); } else if (k % 2) { X.fillStyle = '#0a1122'; X.fillRect(x - 1.6, y - 8, 0.35, 8.4); } }
    X.fillStyle = wHdLg(X, 0, 150, 0, 218, [0, 'rgba(' + WFRC.hz + ',0)', 1, 'rgba(' + WFRC.hz + ',0.42)']); X.fillRect(0, 150, w, 68); }); }
/* a fir: tiers of drooping boughs, snow on the side the moon sees */
function wFrFir(P, S2, x, yb, hh, wd) { const n = max(3, round(hh / 9)); P.rect(x - 0.7, yb - hh * 0.2, 1.4, hh * 0.2); for (let q = 0; q < n; q++) { const u = q / n, y0 = yb - hh + u * hh * 0.86, y1 = y0 + hh / n * 1.5, hw = wd * (0.16 + u * 0.84); P.moveTo(x, y0 - 1.6); P.quadraticCurveTo(x + hw * 0.5, y1 - 2.4, x + hw, y1); P.quadraticCurveTo(x + hw * 0.4, y1 - 1.4, x, y1 - 0.6); P.quadraticCurveTo(x - hw * 0.4, y1 - 1.4, x - hw, y1); P.quadraticCurveTo(x - hw * 0.5, y1 - 2.4, x, y0 - 1.6); P.closePath();
    S2.moveTo(x + 0.3, y0 - 1.2); S2.quadraticCurveTo(x + hw * 0.5, y1 - 2.6, x + hw * 0.96, y1 - 0.3); S2.quadraticCurveTo(x + hw * 0.45, y1 - 1.5, x + 0.3, y0 + 1.4); S2.closePath(); } }
function wFrPassTop(px) { const u = ((px % 760) + 760) % 760; let y = 204 - 4 * sin(u / 760 * 6.2832 * 3) + (fbm(u * 0.07, 14) - 0.5) * 5; if (u < 230) y = min(y, 84 + max(0, u - 150) ** 1.25 * 0.55 + (fbm(u * 0.11, 6) - 0.5) * 12 - max(0, 60 - u) * 0.1); if (u > 690) y = min(y, 84 + (760 - u) ** 1.2 * 1.2 + (fbm(u * 0.11, 6) - 0.5) * 12); return y; }
function wFrPass() { const w = 760; return wHdPlane(w, 60, 218, 0.3, 0, X => { const P = wHdSkyline(wFrPassTop, w, 218, 0, 0.5), RIM = 'rgba(160,190,240,0.6)'; X.fillStyle = wHdLg(X, 0, 80, 0, 214, [0, '#111a30', 0.6, '#15203a', 1, '#283a5c']); X.fill(P);
    X.save(); X.clip(P); /* ledges of the cliff with snow on them */ for (let k = 0; k < 22; k++) { const x = (hash(k, 651) * 300 + 690) % 760, y = 96 + hash(k, 652) * 100, lw = 8 + hash(k, 653) * 22; if (y < wFrPassTop(x) + 4) continue; X.fillStyle = 'rgba(204,222,252,0.5)'; X.beginPath(); X.ellipse(x, y, lw, 0.9, 0.05, 0, 6.2832); X.fill(); X.fillStyle = 'rgba(4,7,16,0.4)'; X.fillRect(x - lw, y + 0.9, lw * 2, 2.2); }
    /* the fall, frozen in its drop: pale ribs of ice, a fan at its foot */
    { const fx = 118, y0 = wFrPassTop(118) + 3, I = new Path2D(); I.moveTo(fx - 5, y0); I.bezierCurveTo(fx - 8, y0 + 40, fx - 11, 170, fx - 17, 212); I.lineTo(fx + 19, 212); I.bezierCurveTo(fx + 11, 170, fx + 8, y0 + 40, fx + 6, y0); I.closePath(); X.fillStyle = wHdLg(X, fx - 14, 0, fx + 14, 0, [0, 'rgba(60,88,140,0.85)', 0.55, 'rgba(104,136,190,0.9)', 0.8, 'rgba(176,200,238,0.92)', 1, 'rgba(104,136,190,0.9)']); X.fill(I);
      X.save(); X.clip(I); X.strokeStyle = 'rgba(24,40,76,0.5)'; X.lineWidth = 0.7; X.beginPath(); for (let q = -3; q <= 3; q++) { X.moveTo(fx + q * 1.7, y0); X.bezierCurveTo(fx + q * 2.4, y0 + 40, fx + q * 3.4, 170, fx + q * 5.4, 212); } X.stroke(); X.strokeStyle = 'rgba(255,255,255,0.7)'; X.lineWidth = 0.5; X.beginPath(); for (const q of [1.4, 2.5]) { X.moveTo(fx + q * 1.7, y0 + 6); X.bezierCurveTo(fx + q * 2.4, y0 + 40, fx + q * 3.4, 170, fx + q * 5.4, 206); } X.stroke(); X.restore(); }
    X.restore(); X.strokeStyle = RIM; X.lineWidth = 0.7; X.beginPath(); for (let px = 0; px < w; px += 1.5) { const a = wFrPassTop(px), b = wFrPassTop(px + 1.5); if (b > a + 0.5) { X.moveTo(px, a); X.lineTo(px + 1.5, b); } } X.stroke();
    /* firs along the road, heavy with snow */
    { const T2 = new Path2D(), S2 = new Path2D(); for (let k = 0; k < 26; k++) { const x = 236 + hash(k, 661) * 440, hh = 24 + hash(k, 662) * 40; if (abs(x - 520) < 34) continue; wFrFir(T2, S2, x, wFrPassTop(x) + 3, hh, hh * 0.26); } X.fillStyle = '#070c18'; X.fill(T2); X.fillStyle = 'rgba(206,224,252,0.72)'; X.fill(S2); }
    /* the trebuchet, its arm frozen at the top of the throw */
    { const bx = 520, by = wFrPassTop(520) + 2, T2 = new Path2D(), L2 = new Path2D(); wPlBar(T2, bx - 22, by, bx, by - 50, 3); wPlBar(T2, bx + 22, by, bx, by - 50, 3); wPlBar(T2, bx - 26, by - 1, bx + 26, by - 1, 3); wPlBar(T2, bx - 12, by - 22, bx + 12, by - 22, 2); wPlBar(T2, bx - 34, by - 22, bx + 30, by - 80, 2.6); T2.rect(bx - 41, by - 26, 12, 12); T2.rect(bx - 2.4, by - 53, 4.8, 4.8); wPlBar(L2, bx - 34, by - 23.4, bx + 30, by - 81.4, 0.8); L2.rect(bx - 41, by - 27, 12, 1.2); wPlBar(L2, bx + 23, by - 1, bx + 1, by - 51, 0.7);
      X.fillStyle = '#070c18'; X.fill(T2); X.fillStyle = 'rgba(206,224,252,0.72)'; X.fill(L2); X.strokeStyle = '#070c18'; X.lineWidth = 0.6; X.beginPath(); X.moveTo(bx + 30, by - 80); X.quadraticCurveTo(bx + 37, by - 70, bx + 33, by - 58); X.stroke(); }
    X.fillStyle = wHdLg(X, 0, 150, 0, 218, [0, 'rgba(' + WFRC.hz + ',0)', 1, 'rgba(' + WFRC.hz + ',0.36)']); X.fillRect(0, 150, w, 68); }); }
/* the outer ward below the wall-walk: roofs and turret caps that just clear the parapet */
function wFrNear() { const w = 700; return wHdPlane(w, 120, 218, 0.5, 0, X => { const P = new Path2D(), sn = new Path2D(), lit = new Path2D(); let x = 0, k = 0;
    while (x < w - 10) { const bw = 40 + hash(k, 671) * 50, kind = k % 3, top = 150 + hash(k, 672) * 16;
      if (kind === 0) { /* a turret with a cap */ const tw = 22; P.rect(x, top + 14, tw, 80); P.moveTo(x - 3, top + 14); P.lineTo(x + tw / 2, top - 16); P.lineTo(x + tw + 3, top + 14); P.closePath(); sn.moveTo(x + tw / 2, top - 16); sn.lineTo(x + tw + 3, top + 14); sn.lineTo(x + tw - 2, top + 14); sn.lineTo(x + tw / 2 + 0.6, top - 9); sn.closePath(); lit.rect(x + tw - 0.8, top + 14, 0.8, 60); x += tw + 8; }
      else if (kind === 1) { /* a hall roof, a louvre on its ridge */ P.moveTo(x, 218); P.lineTo(x, top + 22); P.lineTo(x + bw * 0.3, top + 4); P.lineTo(x + bw, top + 4); P.lineTo(x + bw + 4, top + 22); P.lineTo(x + bw + 4, 218); P.closePath(); P.rect(x + bw * 0.55, top - 3, 7, 8); sn.rect(x + bw * 0.3, top + 3.4, bw * 0.7, 1.4); sn.rect(x + bw * 0.55 - 0.6, top - 3.8, 8.2, 1.2); lit.moveTo(x + bw, top + 4); lit.lineTo(x + bw + 4, top + 22); lit.lineTo(x + bw + 3, top + 22); lit.lineTo(x + bw - 0.6, top + 5); lit.closePath(); x += bw + 10; }
      else { /* a stretch of the lower curtain */ P.rect(x, top + 20, bw, 80); for (let mx = x; mx < x + bw - 3; mx += 9) { P.rect(mx, top + 15, 5, 5.4); sn.rect(mx - 0.3, top + 14.2, 5.6, 1); } x += bw; } k++; }
    X.fillStyle = wHdLg(X, 0, 130, 0, 218, [0, '#060a15', 0.5, '#0c1424', 1, '#263759']); X.fill(P); X.fillStyle = 'rgba(214,228,255,0.8)'; X.fill(sn); X.fillStyle = 'rgba(160,190,240,0.6)'; X.fill(lit);
    X.fillStyle = wHdLg(X, 0, 160, 0, 218, [0, 'rgba(' + WFRC.hz + ',0)', 1, 'rgba(' + WFRC.hz + ',0.5)']); X.fillRect(0, 160, w, 58); }); }
function wFrBetween(cx) { const S = WHDS, P = S.pl, X5 = WX && WX.k === 'beacon' ? WX : null, sm = g.imageSmoothingEnabled;
  if (S.sky) g.drawImage(S.sky.c, 0, -VY, W, H); else { g.fillStyle = WFRC.sky[2]; g.fillRect(0, -VY, W, H); }
  if (S.cl) for (const c of S.cl) if (c) wHdTile(c, -time * c.v + camX * c.r, c.y - VY);
  if (P) { if (P.far) { wHdTile(P.far, camX * 0.06, P.far.y);
      /* the valley's watch fires gutter; when the beacon burns the peaks answer, one fire after another */
      g.imageSmoothingEnabled = true; const o = (((camX * 0.06) % 640) + 640) % 640; WFR_FF.forEach(([fx, fy], i) => { for (let x = fx - o; x < W + 20; x += 640) { if (x < -20) continue; const f = 0.7 + 0.3 * sin(time * 9 + i * 2) * sin(time * 5.3 + i); wHdGlow(x, fy - 2, 7, '255,140,60', 0.5 * f); g.fillStyle = '#ffb040'; g.beginPath(); g.ellipse(x, fy - 1.6, 0.8, 1.3 + 0.4 * f, 0, 0, 6.2832); g.fill(); } });
      if (X5 && X5.st > 0) WFR_PK.forEach(([px, ay], i) => { if (i % 2 || X5.t < 2.2 + (i >> 1) * 1.6) return; const nw = X5.t < 2.8 + (i >> 1) * 1.6; for (let x = px - o; x < W + 30; x += 640) { if (x < -30) continue; const f = 0.8 + 0.2 * sin(time * 11 + i); wHdGlow(x, ay - 3, nw ? 22 : 12, '255,140,60', (nw ? 0.75 : 0.5) * f); wHdFlame(x, ay - 0.6, 1.1, 3.6, ['#d02c12', '#ff8a2a', '#fff0a8'], i * 7); } });
      g.imageSmoothingEnabled = sm; }
    if (P.keep) wHdTile(P.keep, camX * 0.115, P.keep.y); if (P.mid) wHdTile(P.mid, camX * 0.3, P.mid.y); if (P.near) wHdTile(P.near, camX * 0.5, P.near.y); }
  g.fillStyle = S.hz || (S.hz = wHdLg(g, 0, GY - 110, 0, GY + 2, [0, 'rgba(' + WFRC.hz + ',0)', 0.6, 'rgba(' + WFRC.hz + ',0.16)', 1, 'rgba(' + WFRC.hz + ',0.3)'])); g.fillRect(0, GY - 110, W, 112);
  wHdHall(cx); }

/* ---------- the wall-walk ---------- */
function wFrWall(X, xa, xb) { const st = wHdM(MSTONE), a = max(0, floor(xa) - 3), b = min(L, Math.ceil(xb) + 3), P = new Path2D(), top = x => wFrInT(x) ? 172 : wFrTop(x); let py = top(a);
  P.moveTo(a, GY + 2); P.lineTo(a, py); for (let x = a + 1; x <= b; x++) { const y = top(x); if (y !== py) { P.lineTo(x, py); P.lineTo(x, y); py = y; } } P.lineTo(b, py); P.lineTo(b, GY + 2); P.closePath();
  X.strokeStyle = WFRC.ink; X.lineWidth = 1.2; X.lineJoin = 'miter'; X.stroke(P); X.fillStyle = wHdLg(X, 0, 148, 0, GY, [0, st(3), 0.45, st(2), 1, wMix(st(2), st(1), 0.6)]); X.fill(P); X.save(); X.clip(P);
  /* courses of 8, stones of 16: a few lighter, a few darker, a lit arris on each */
  for (let rw = 0; rw < 9; rw++) for (let bx = floor(a / 16) - 1; bx * 16 < b; bx++) { const x0 = bx * 16 - (rw % 2) * 8, h0 = hash(bx + rw * 31, 701); if (h0 > 0.26 && h0 < 0.84) continue; X.fillStyle = h0 <= 0.26 ? wHdA(st(4), 0.4) : wHdA(st(0), 0.4); const B2 = new Path2D(); wHdRR(B2, x0 + 0.5, 148 + rw * 8 + 0.5, 15, 7, 1); X.fill(B2); }
  X.strokeStyle = wHdA(st(0), 0.8); X.lineWidth = 0.55; X.beginPath(); for (let rw = 1; rw < 9; rw++) { X.moveTo(a, 148 + rw * 8); X.lineTo(b, 148 + rw * 8); } for (let rw = 0; rw < 9; rw++) for (let bx = floor(a / 16) * 16 - (rw % 2) * 8; bx < b; bx += 16) { X.moveTo(bx, 148 + rw * 8); X.lineTo(bx, 156 + rw * 8); } X.stroke();
  X.strokeStyle = wHdA(st(5), 0.26); X.lineWidth = 0.45; X.beginPath(); for (let rw = 0; rw < 9; rw++) { X.moveTo(a, 148.7 + rw * 8); X.lineTo(b, 148.7 + rw * 8); } X.stroke();
  /* rime in the joints and running down from the sills, the foot of the wall lost in blown snow */
  for (let k = floor(a / 7) - 1; k * 7 < b; k++) { const h0 = hash(k, 703); if (h0 > 0.4) continue; const sx = k * 7 + hash(k, 704) * 6, y0 = wFrTop(floor(sx)) + 2, ln = 8 + hash(k, 705) * 30; X.fillStyle = wHdLg(X, 0, y0, 0, y0 + ln, [0, 'rgba(206,224,252,0.5)', 1, 'rgba(206,224,252,0)']); X.fillRect(sx, y0, 0.8 + h0 * 3, ln); }
  X.fillStyle = wHdLg(X, 0, GY - 44, 0, GY + 1, [0, 'rgba(' + WFRC.hz + ',0)', 0.6, 'rgba(160,184,224,0.3)', 1, 'rgba(206,222,246,0.6)']); X.fillRect(a, GY - 44, b - a, 46); X.restore();
  /* the string course: a moulded band with snow on it and ice under it */
  { const B2 = new Path2D(); for (let x = a; x < b;) { let e = x; const on = !wFrInT(x) && wFrTop(x) < 188; while (e < b && (!wFrInT(e) && wFrTop(e) < 188) === on) e++; if (on) { B2.rect(x, 188.4, e - x, 3); } x = e; }
    X.fillStyle = 'rgba(0,0,0,0.4)'; X.save(); X.translate(0, 2.6); X.fill(B2); X.restore(); wHdToonR(X, B2, st(3), st(5), st(1), 0.5, 0.8, 1); }
  for (let x = a; x < b;) { let e = x; const y = top(x); while (e < b && top(e) === y) e++; const inT = wFrInT(x);
    if (!inT) { const mer = y <= 148, brk = x >= WFR_G0 - 2 && e <= WFR_G1 + 2 && !(y === 148 || y === 172);
      /* the arris the moon catches on the east side of a merlon, the dark on its west */
      if (top(e) > y && e < L) { X.fillStyle = wHdA(WFRC.rim, 0.7); X.fillRect(e - 0.9, y, 0.9, min(top(e), GY) - y); } if (x > 0 && top(x - 1) > y) { X.fillStyle = 'rgba(0,0,0,0.3)'; X.fillRect(x, y, 2.4, min(top(x - 1), GY) - y); X.fillStyle = 'rgba(214,228,255,0.5)'; X.fillRect(x, y + 3, 1, min(top(x - 1), GY) - y - 3); }
      if (mer && !brk && e - x >= 14) { /* coping, a loop for the bowmen */ const C2 = new Path2D(); wHdRR(C2, x - 0.8, 147.2, e - x + 1.6, 2.6, 0.6); wHdToonR(X, C2, st(4), st(5), st(2), 0.4, 0.6, 1); if (hash(x, 707) < 0.6) { const mx = (x + e) / 2; X.fillStyle = '#02040a'; X.fillRect(mx - 0.8, 155, 1.6, 10); X.fillRect(mx - 2.6, 158.4, 5.2, 1.6); X.fillStyle = wHdA(WFRC.rim, 0.5); X.fillRect(mx + 0.8, 155, 0.5, 10); X.fillRect(mx - 2.6, 160, 5.2, 0.4); } }
      wFrCap(X, x, e, y - (mer && !brk ? 0.8 : 0), brk ? 1.6 : mer ? 2.6 : 1.8, x, mer ? 1 : 0.2); if (!mer && !brk && hash(x, 708) < 0.6) wFrIcicles(X, x, e, y + 0.6, x, 0.4, 3); }
    x = e; }
  for (let x = a; x < b;) { let e = x; const on = !wFrInT(x) && wFrTop(x) < 188; while (e < b && (!wFrInT(e) && wFrTop(e) < 188) === on) e++; if (on) { wFrCap(X, x, e, 188.6, 1.2, 17 + x, 0); for (let ix = x + 2; ix < e - 1; ix += 3 + floor(hash(ix, 430) * 9)) { const ln = 3 + floor(hash(ix, 431) ** 2 * 12); if (ln < 6) wFrIce(X, ix + 0.5, 191.2, ln, 1.2); } } x = e; } }
function wFrTower(X, tx) { const st = wHdM(MSTONE), wl = wHdM(MWALL), ir = wHdM(MIRON), wd = wHdM(MWOOD), T0 = 0, P = new Path2D(), cx = tx + 75; P.rect(tx, T0, 150, GY + 1.5 - T0); for (let x = tx; x < tx + 150; x += 23) P.rect(x, -8, 12, 8.5);
  X.strokeStyle = WFRC.ink; X.lineWidth = 1.4; X.stroke(P); X.fillStyle = wHdLg(X, tx, 0, tx + 150, 0, [0, wl(1), 0.12, wl(2), 0.55, wl(3), 0.93, wl(3), 1, wMix(wl(4), WFRC.rim, 0.4)]); X.fill(P); X.save(); X.clip(P);
  for (let rw = -1; rw < 20; rw++) for (let bx = -1; bx < 8; bx++) { const h0 = hash(bx + tx, rw + 40), x0 = tx + bx * 22 - (((rw % 2) + 2) % 2) * 11; if (h0 > 0.28 && h0 < 0.84) continue; X.fillStyle = h0 <= 0.28 ? wHdA(wl(4), 0.4) : wHdA(wl(0), 0.42); const B2 = new Path2D(); wHdRR(B2, x0 + 0.6, rw * 11 + 0.6, 20.8, 9.8, 1.2); X.fill(B2); }
  X.strokeStyle = wHdA(wl(0), 0.85); X.lineWidth = 0.6; X.beginPath(); for (let rw = 0; rw < 20; rw++) { X.moveTo(tx, rw * 11); X.lineTo(tx + 150, rw * 11); for (let bx = tx - (((rw % 2) + 2) % 2) * 11; bx < tx + 150; bx += 22) { X.moveTo(bx, rw * 11); X.lineTo(bx, rw * 11 + 11); } } X.stroke();
  X.strokeStyle = wHdA(wl(5), 0.24); X.lineWidth = 0.45; X.beginPath(); for (let rw = 0; rw < 20; rw++) { X.moveTo(tx, rw * 11 + 0.8); X.lineTo(tx + 150, rw * 11 + 0.8); } X.stroke();
  /* snow driven on to the windward side, rime under the crown, the height going up into the dark */
  for (let k = 0; k < 26; k++) { const y = T0 + hash(k, tx + 711) * (GY - T0), lw = 4 + hash(k, tx + 712) * 16; X.fillStyle = 'rgba(214,228,255,' + (0.3 + hash(k, 713) * 0.4) + ')'; X.beginPath(); X.ellipse(tx + lw * 0.4, y, lw, 1 + hash(k, 714) * 1.6, 0, 0, 6.2832); X.fill(); }
  for (let k = 0; k < 20; k++) { const sx = tx + 4 + hash(k, tx + 715) * 142, ln = 10 + hash(k, 716) * 40; X.fillStyle = wHdLg(X, 0, 64, 0, 64 + ln, [0, 'rgba(206,224,252,0.5)', 1, 'rgba(206,224,252,0)']); X.fillRect(sx, 64, 0.8 + hash(k, 717) * 2.6, ln); }
  X.fillStyle = wHdLg(X, 0, 64, 0, 78, [0, 'rgba(0,0,0,0.5)', 1, 'rgba(0,0,0,0)']); X.fillRect(tx, 64, 150, 14);
  X.fillStyle = wHdLg(X, 0, GY - 44, 0, GY + 1, [0, 'rgba(' + WFRC.hz + ',0)', 0.6, 'rgba(160,184,224,0.26)', 1, 'rgba(206,222,246,0.55)']); X.fillRect(tx, GY - 44, 150, 46); X.restore();
  /* quoins */
  for (let x = tx; x < tx + 150; x += 23) { X.fillStyle = wHdA(WFRC.rim, 0.6); X.fillRect(x + 11.2, -8, 0.8, 8); wFrCap(X, x, x + 12, -8, 2.4, x, 0.8); if (x + 23 < tx + 150) wFrCap(X, x + 12, x + 23, 0, 1.6, x + 1, 0); }
  for (const sd of [0, 1]) for (let rw = 0; rw < 19; rw++) { if (rw === 5) continue; const lw = rw % 2 ? 9 : 14, Q = new Path2D(); wHdRR(Q, sd ? tx + 150 - lw : tx, rw * 11 + 0.5, lw, 10, 0.8); wHdToonR(X, Q, st(sd ? 3 : 2), sd ? wMix(st(5), WFRC.rim, 0.5) : st(4), st(1), 0.5, 0.7, 1); }
  /* the crown of corbels with its ledge */
  { const Lg = new Path2D(); wHdRR(Lg, tx - 3.4, 51.6, 156.8, 4.6, 0.8); for (let x = tx - 2; x < tx + 150; x += 15) { const C2 = new Path2D(); C2.moveTo(x, 56); C2.lineTo(x + 9, 56); C2.lineTo(x + 9, 60.5); C2.quadraticCurveTo(x + 8.4, 64.4, x + 4.5, 64.6); C2.quadraticCurveTo(x + 0.6, 64.4, x, 60.5); C2.closePath(); wHdToonR(X, C2, st(3), st(5), st(1), 0.5, 0.8, 1); X.fillStyle = '#02040a'; X.fillRect(x + 9.6, 56.4, 4.8, 3.2); }
    wHdToonR(X, Lg, st(3), st(5), st(1), 0.6, 0.9, 1); wFrCap(X, tx - 3, tx + 153, 51.8, 2.8, tx, 0.6); for (let x = tx + 4; x < tx + 146; x += 3 + floor(hash(x, 430) * 9)) { const ln = 3 + floor(hash(x, 431) ** 2 * 12); if (ln < 6) wFrIce(X, x + 0.5, 64.6, ln, 1.2); } }
  /* arrow slits in dressed stone; a barred light high up */
  for (const sx of [34, 112]) for (const sy of [84, 138]) { const Fr = new Path2D(); wHdRR(Fr, tx + sx - 2.6, sy - 1.6, 8.2, 27.2, 1); wHdToonR(X, Fr, st(3), st(5), st(1), 0.5, 0.8, 1); const I = new Path2D(); wHdRR(I, tx + sx - 0.2, sy + 1, 3.4, 22, 1.2); X.fillStyle = '#02030a'; X.fill(I); X.fillStyle = wHdA(st(2), 0.8); X.fillRect(tx + sx - 0.2, sy + 2, 0.7, 20); wFrCap(X, tx + sx - 2.6, tx + sx + 5.6, sy + 25.4, 1.2, sx + sy, 0.3); wFrIce(X, tx + sx + 1.4, sy + 15, 8, 1); wFrIce(X, tx + sx + 4.6, sy + 26, 4, 1); }
  { const Fr = new Path2D(); wHdRR(Fr, cx - 7, 12, 14, 22, 1); wHdToonR(X, Fr, st(3), st(5), st(1), 0.5, 0.8, 1); const I = new Path2D(); I.moveTo(cx - 4.4, 31); I.lineTo(cx - 4.4, 20); I.quadraticCurveTo(cx, 13, cx + 4.4, 20); I.lineTo(cx + 4.4, 31); I.closePath(); X.fillStyle = '#02030a'; X.fill(I); X.fillStyle = ir(3); for (const q of [-2, 1]) X.fillRect(cx + q, 16, 0.9, 15); X.fillRect(cx - 4.4, 24, 8.8, 0.9); wFrCap(X, cx - 7, cx + 7, 33.6, 1.4, tx + 3, 0.4); wFrIcicles(X, cx - 6, cx + 6, 34.6, tx + 5, 0.5, 5); }
  /* the doorway: a ring of voussoirs, the dark of the stair, the portcullis drawn up, snow blown in over the sill */
  { const O = new Path2D(), I = new Path2D(), y0 = GY - 44; O.moveTo(cx - 21.5, GY + 1); O.lineTo(cx - 21.5, y0); O.arc(cx, y0, 21.5, PI, 0); O.lineTo(cx + 21.5, GY + 1); O.closePath(); wHdToonR(X, O, st(3), wMix(st(5), WFRC.rim, 0.4), st(1), 0.7, 1, 1);
    X.strokeStyle = wHdA(st(0), 0.8); X.lineWidth = 0.6; X.beginPath(); for (let q = 0; q <= 8; q++) { const an = PI + q * PI / 8; X.moveTo(cx + cos(an) * 17, y0 + sin(an) * 17); X.lineTo(cx + cos(an) * 21.5, y0 + sin(an) * 21.5); } for (let y = y0 + 8; y < GY; y += 9) { X.moveTo(cx - 21.5, y); X.lineTo(cx - 17, y); X.moveTo(cx + 17, y); X.lineTo(cx + 21.5, y); } X.stroke();
    I.moveTo(cx - 17, GY + 1); I.lineTo(cx - 17, y0); I.arc(cx, y0, 17, PI, 0); I.lineTo(cx + 17, GY + 1); I.closePath(); X.fillStyle = '#020309'; X.fill(I); X.save(); X.clip(I);
    X.fillStyle = wHdLg(X, cx - 17, 0, cx + 17, 0, [0, 'rgba(0,0,0,0)', 0.6, 'rgba(40,58,96,0.22)', 1, 'rgba(84,110,160,0.4)']); X.fillRect(cx - 17, GY - 62, 34, 64);
    for (let q = 0; q < 4; q++) { X.fillStyle = wHdA(st(1 + (q % 2)), 0.5 - q * 0.08); X.fillRect(cx - 12 + q * 2, GY - 4 - q * 5, 24 - q * 4 + 8, 5); X.fillStyle = 'rgba(120,146,196,' + (0.3 - q * 0.06) + ')'; X.fillRect(cx - 12 + q * 2, GY - 4 - q * 5, 24 - q * 4 + 8, 0.6); }
    for (let q = -15; q <= 15; q += 5) { const G = new Path2D(); G.moveTo(cx + q - 1.1, GY - 64); G.lineTo(cx + q + 1.1, GY - 64); G.lineTo(cx + q + 1.1, GY - 50); G.lineTo(cx + q, GY - 46); G.lineTo(cx + q - 1.1, GY - 50); G.closePath(); X.fillStyle = ir(2); X.fill(G); X.fillStyle = wHdA(ir(5), 0.7); X.fillRect(cx + q + 0.5, GY - 64, 0.5, 14); } X.fillStyle = ir(2); X.fillRect(cx - 17, GY - 55, 34, 1.6); X.fillStyle = wHdA(ir(5), 0.5); X.fillRect(cx - 17, GY - 55, 34, 0.5);
    const Dr = new Path2D(); Dr.moveTo(cx - 17, GY + 1); Dr.quadraticCurveTo(cx - 13, GY - 7, cx - 4, GY - 4.4); Dr.quadraticCurveTo(cx + 6, GY - 1.6, cx + 17, GY - 1); Dr.lineTo(cx + 17, GY + 1); Dr.closePath(); X.fillStyle = wHdLg(X, 0, GY - 7, 0, GY + 1, [0, WFRC.sn[1], 1, WFRC.sn[2]]); X.fill(Dr); X.restore();
    const K = new Path2D(); K.moveTo(cx - 3, y0 - 22.4); K.lineTo(cx + 3, y0 - 22.4); K.lineTo(cx + 2.2, y0 - 16.4); K.lineTo(cx - 2.2, y0 - 16.4); K.closePath(); wHdToonR(X, K, st(4), st(5), st(2), 0.4, 0.6, 1); wFrCap(X, cx - 9, cx + 9, y0 - 21.4, 1.6, tx + 9, 0.6); }
  /* the banner's pole on its two iron arms (the cloth is live), the cressets */
  { const Pl = new Path2D(); wHdRR(Pl, tx + 22, 64.5, 2, 73, 0.6); wHdToonR(X, Pl, wd(3), wd(5), wd(1), 0.4, 0.6, 1); for (const y of [70, 131]) { const Br = new Path2D(); wHdRR(Br, tx + 19.4, y, 7, 2, 0.6); wHdToonR(X, Br, ir(3), ir(5), ir(1), 0.4, 0.5, 1); } X.fillStyle = WCT[MGOLDM + 4]; X.beginPath(); X.arc(tx + 23, 63.4, 1.5, 0, 6.2832); X.fill(); wFrIce(X, tx + 21, 133, 5, 1); }
  for (const sx of [56, 94]) { const x = tx + sx, C2 = new Path2D(); C2.moveTo(x - 4.2, 139.4); C2.lineTo(x + 4.2, 139.4); C2.lineTo(x + 2.6, 143.4); C2.lineTo(x + 0.8, 143.8); C2.lineTo(x + 0.8, 151); C2.lineTo(x - 0.8, 151); C2.lineTo(x - 0.8, 143.8); C2.lineTo(x - 2.6, 143.4); C2.closePath(); wHdRR(C2, x - 2.2, 150.4, 4.4, 1.8, 0.5);
    X.fillStyle = wHdRg(X, x, 132, 2, 26, [0, 'rgba(255,150,70,0.3)', 1, 'rgba(255,120,50,0)']); X.fillRect(x - 26, 106, 52, 52); X.fillStyle = wHdLg(X, 0, 112, 0, 136, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.4)']); X.fillRect(x - 2.6, 112, 5.2, 24); wHdToonR(X, C2, ir(2), ir(5), ir(1), 0.4, 0.6, 1); X.fillStyle = WCT[MFIRE + 2]; X.fillRect(x - 3.2, 140.2, 6.4, 0.9); } }
/* the breach: tumbled blocks, the hoarding beam hanging by one end, the drift the wind has laid in the gap */
function wFrBreach(X) { const st = wHdM(MSTONE), wd = wHdM(MWOOD), ir = wHdM(MIRON), G0 = WFR_G0, C = WFRC.sn;
  for (let k = 0; k < 9; k++) { const bx = G0 + 14 + k * 23 + (hash(k, 979) * 10 | 0), bw = 7 + (hash(k, 980) * 6 | 0), bh = 4 + (hash(k, 981) * 3 | 0), a = (hash(k, 982) - 0.5) * 0.36, B2 = new Path2D(); X.save(); X.translate(bx + bw / 2, GY + 0.4); X.rotate(a); wHdRR(B2, -bw / 2, -bh, bw, bh, 0.8); wHdToonR(X, B2, st(3), wMix(st(5), WFRC.rim, 0.4), st(1), 0.5, 0.8, 1); wFrCap(X, -bw / 2, bw / 2, -bh, 1.3, k, 0.3); X.restore(); if (k % 3 === 0) { const S2 = new Path2D(); wHdRR(S2, bx + bw + 1, GY - 2, 3.4, 2.4, 0.7); wHdToonR(X, S2, st(3), st(5), st(1), 0.3, 0.5, 1); } }
  { const B2 = new Path2D(); wPlBar(B2, G0 + 26, 165.5, G0 + 74, 198.5, 3.4); wHdToonR(X, B2, wd(2), wd(4), wd(0), 0.5, 0.7, 1); X.save(); X.translate(G0 + 26, 165.5); X.rotate(Math.atan2(33, 48)); wFrCap(X, 3, 56, -1.7, 1.3, 5, 0); for (const q of [14, 30, 43, 50]) wFrIce(X, q, 1.7, 3 + (q % 4), 1); X.restore(); const Sp = new Path2D(); wHdRR(Sp, G0 + 22.6, 162.6, 6.8, 5.6, 0.8); wHdToonR(X, Sp, ir(3), ir(5), ir(1), 0.4, 0.6, 1); }
  { const x0 = G0 + 98, n = 24, pts = [[x0, GY + 1]]; for (let q = 0; q <= n; q++) { const u = q / n * 2 - 1; pts.push([x0 + 4 + q / n * 92, GY - 12 - 11 * (1 - u * u) ** 0.7 * (1 + 0.5 * u) - sin(q * 0.9) * 0.7 + (abs(u) > 0.8 ? (abs(u) - 0.8) * 50 : 0)]); } pts.push([x0 + 100, GY + 1]); const D = new Path2D(); wHdBlob(D, pts, 0.4); X.strokeStyle = wHdA(C[3], 0.8); X.lineWidth = 0.8; X.stroke(D); X.fillStyle = wHdLg(X, x0, GY - 26, x0 + 30, GY + 4, [0, C[0], 0.45, C[1], 1, C[2]]); X.fill(D); X.save(); X.clip(D);
    X.fillStyle = wHdLg(X, x0 + 40, 0, x0 + 100, 0, [0, 'rgba(100,120,160,0)', 1, 'rgba(84,104,148,0.6)']); X.fillRect(x0 + 40, GY - 30, 62, 32); X.strokeStyle = 'rgba(255,255,255,0.8)'; X.lineWidth = 0.7; X.beginPath(); X.moveTo(x0 + 16, GY - 15); X.quadraticCurveTo(x0 + 40, GY - 26, x0 + 66, GY - 24); X.stroke(); X.strokeStyle = wHdA(C[3], 0.45); X.lineWidth = 0.5; X.beginPath(); for (const q of [0, 1, 2]) { X.moveTo(x0 + 22 + q * 9, GY - 9 + q * 3); X.quadraticCurveTo(x0 + 52 + q * 6, GY - 17 + q * 3, x0 + 84, GY - 9 + q * 2.4); } X.stroke(); X.restore(); } }
/* one of the watch, frozen where he stood: spear grounded, head bowed, rime on helm and shoulder */
function wFrWatch(X, px, kn, fl) { const ir0 = wHdM(MIRON), rg = wHdM(MRAG), wd = wHdM(MWOOD), ir = t => wMix(ir0(t), '#8fa8cc', 0.3), by = kn ? 12 : 0, C = WFRC.sn; X.save(); X.translate(px, GY - 45); if (fl) { X.translate(22, 0); X.scale(-1, 1); }
  const Sp = new Path2D(); wHdRR(Sp, 14.6, 3, 1, 43.6, 0.3); X.fillStyle = WFRC.ink; X.fillRect(14.2, 3, 1.8, 43.6); X.fillStyle = wd(3); X.fill(Sp); const Hd = new Path2D(); Hd.moveTo(15.1, -1.4); Hd.quadraticCurveTo(17.4, 2.4, 15.9, 5.6); Hd.lineTo(14.3, 5.6); Hd.quadraticCurveTo(12.8, 2.4, 15.1, -1.4); wHdToonR(X, Hd, ir(4), ir(5), ir(2), 0.3, 0.4, 1);
  /* cloak and legs */
  const Ck = new Path2D(); if (kn) wHdBlob(Ck, [[3.4, 27], [8, 25.4], [13, 27], [14.6, 36], [18.4, 43], [18, 46.4], [2.4, 46.4], [2.6, 38]], 0.45); else wHdBlob(Ck, [[3.4, 15.4], [8, 13.6], [13, 15.4], [14.2, 28], [14.8, 42], [12.6, 46.4], [4.6, 46.4], [3.2, 42], [3, 28]], 0.4);
  wHdToonR(X, Ck, rg(2), wMix(rg(4), WFRC.rim, 0.4), rg(1), 0.6, 1, 1); X.save(); X.clip(Ck); X.strokeStyle = wHdA(rg(0), 0.6); X.lineWidth = 0.6; X.beginPath(); for (const q of [5.6, 8.4, 11.2]) { X.moveTo(q, 18 + by); X.quadraticCurveTo(q - 0.6, 34, q + (q - 8) * 0.3, 46); } X.stroke(); X.restore();
  /* mail, pauldrons, the arm to the spear, the helm with its nasal */
  const Bd = new Path2D(); wHdBlob(Bd, [[4, 14.6 + by], [8.4, 13.4 + by], [13.4, 14.6 + by], [13.6, 22 + by], [12.4, 29 + by], [5, 29 + by], [4, 22 + by]], 0.4); wHdToonR(X, Bd, ir(3), ir(5), ir(1), 0.5, 0.8, 1);
  const Ar = new Path2D(); wHdLimb(Ar, [[12.4, 16.4 + by, 3], [14, 20 + by, 2.4], [15, 18.6 + by, 2]]); wHdToonR(X, Ar, ir(3), ir(5), ir(1), 0.3, 0.5, 1);
  const Hm = new Path2D(); Hm.moveTo(4.4, 10.6 + by); Hm.quadraticCurveTo(4.2, 4.6 + by, 8, 4.4 + by); Hm.quadraticCurveTo(11.8, 4.6 + by, 11.6, 10.6 + by); Hm.lineTo(12.6, 13 + by); Hm.lineTo(3.4, 13 + by); Hm.closePath(); wHdToonR(X, Hm, ir(3), ir(5), ir(1), 0.5, 0.8, 1); X.fillStyle = '#04060c'; X.fillRect(5.4, 9.6 + by, 5.4, 2.2); X.fillStyle = ir(4); X.fillRect(7.5, 8.6 + by, 1, 4);
  /* rime and snow */
  wFrCap(X, 4.6, 11.4, 5 + by, 1.8, px, 0.2); wFrCap(X, 2.8, 7, 14.6 + by, 1.6, px + 1, 0.4); wFrCap(X, 10, 14.4, 14.6 + by, 1.4, px + 2, 0.3); for (const q of [5, 9, 12]) wFrIce(X, q, 28.6 + by, 3 + (q % 3), 1); wFrIce(X, 14.4, 21.4 + by, 4, 0.9);
  const Ft = new Path2D(); wHdBlob(Ft, [[0.6, 46.6], [4, 43.4], [9, 42.6], [15, 43.8], [20, 46.6]], 0.5); X.fillStyle = wHdLg(X, 0, 42, 0, 47, [0, C[0], 1, C[2]]); X.fill(Ft); X.restore(); }
/* the dead of the last watch under the snow */
function wFrMound(X, px, pw, k) { const C = WFRC.sn, ir = wHdM(MIRON), wd = wHdM(MWOOD), hh = (3 + (k % 3)) * 1.5, M = new Path2D();
  if (k % 2 === 0) { const B2 = new Path2D(); wPlBar(B2, px + 4, GY - 2, px + pw + 6, GY - 12, 1.3); wHdToonR(X, B2, wd(3), wd(5), wd(1), 0.3, 0.4, 1); const Hd = new Path2D(); Hd.moveTo(px + pw + 5.4, GY - 13.4); Hd.lineTo(px + pw + 10, GY - 14.6); Hd.lineTo(px + pw + 7, GY - 10.6); Hd.closePath(); wHdToonR(X, Hd, ir(4), ir(5), ir(2), 0.3, 0.4, 1); }
  wHdBlob(M, [[px - 3, GY + 1], [px + pw * 0.2, GY - hh * 0.7], [px + pw * 0.5, GY - hh], [px + pw * 0.8, GY - hh * 0.6], [px + pw + 3, GY + 1]], 0.5); X.strokeStyle = wHdA(C[3], 0.7); X.lineWidth = 0.7; X.stroke(M); X.fillStyle = wHdLg(X, px, GY - hh, px + pw * 0.4, GY + 2, [0, C[0], 0.5, C[1], 1, C[2]]); X.fill(M);
  if (k % 2) { const Hm = new Path2D(); Hm.moveTo(px + 5, GY - hh * 0.6); Hm.quadraticCurveTo(px + 5.4, GY - hh * 0.6 - 4.6, px + 9, GY - hh * 0.7 - 4.2); Hm.quadraticCurveTo(px + 12.4, GY - hh * 0.7 - 3, px + 12, GY - hh * 0.75); Hm.closePath(); wHdToonR(X, Hm, ir(3), ir(5), ir(1), 0.4, 0.6, 1); wFrCap(X, px + 6, px + 11, GY - hh * 0.7 - 4, 1.1, px, 0.2); X.fillStyle = WCT[MFLESH + 2]; X.strokeStyle = WFRC.ink; X.lineWidth = 0.6; const Hn = new Path2D(); wHdRR(Hn, px + pw - 7, GY - hh * 0.5 - 3.6, 2.2, 4.6, 0.8); X.stroke(Hn); X.fill(Hn); } }
/* the wall in section: trodden snow on the flags, a lit kerb, ashlar with ice hanging from every ledge, a snow-laden plinth, drains frozen in their fall */
function wFrGround(X, xa, xb) { const st = wHdM(MSTONE), wl = wHdM(MWALL), C = WFRC.sn, B = H - VY + 2, x0 = xa - 2, x1 = xb + 2;
  X.fillStyle = wHdLg(X, 0, GY + 6, 0, B, [0, st(3), 0.25, st(2), 0.6, wMix(st(2), st(1), 0.5), 1, st(1)]); X.fillRect(x0, GY + 6, x1 - x0, B - GY - 6);
  for (let rw = 0; rw < 7; rw++) for (let bx = floor(x0 / 24) - 1; bx * 24 < x1; bx++) { const h0 = hash(bx + rw * 17, 741); if (h0 > 0.24 && h0 < 0.82) continue; X.fillStyle = h0 <= 0.24 ? wHdA(st(4), 0.36 - rw * 0.03) : 'rgba(2,4,10,0.3)'; const B2 = new Path2D(); wHdRR(B2, bx * 24 - (rw % 2) * 12 + 0.6, GY + 9 + rw * 12 + 0.6, 22.8, 10.8, 1.2); X.fill(B2); }
  X.strokeStyle = 'rgba(2,4,10,0.7)'; X.lineWidth = 0.6; X.beginPath(); for (let rw = 0; rw < 7; rw++) { const y = GY + 9 + rw * 12; X.moveTo(x0, y); X.lineTo(x1, y); for (let bx = floor(x0 / 24) * 24 - (rw % 2) * 12; bx < x1; bx += 24) { X.moveTo(bx, y); X.lineTo(bx, y + 12); } } X.stroke();
  X.strokeStyle = wHdA(st(5), 0.22); X.lineWidth = 0.5; X.beginPath(); for (let rw = 0; rw < 5; rw++) { X.moveTo(x0, GY + 9.8 + rw * 12); X.lineTo(x1, GY + 9.8 + rw * 12); } X.stroke();
  /* rime running down the face */
  for (let k = floor(x0 / 8) - 1; k * 8 < x1; k++) { const h0 = hash(k, 743); if (h0 > 0.45) continue; const sx = k * 8 + hash(k, 744) * 7, ln = 8 + hash(k, 745) * 34; X.fillStyle = wHdLg(X, 0, GY + 8, 0, GY + 8 + ln, [0, 'rgba(206,224,252,0.42)', 1, 'rgba(206,224,252,0)']); X.fillRect(sx, GY + 8, 1 + h0 * 4, ln); }
  /* the plinth */
  { const P = new Path2D(); P.rect(x0, GY + 44, x1 - x0, 4.4); X.fillStyle = 'rgba(0,0,0,0.42)'; X.fillRect(x0, GY + 48.4, x1 - x0, 3); X.fillStyle = wHdLg(X, 0, GY + 44, 0, GY + 48.4, [0, st(4), 0.3, st(3), 1, st(1)]); X.fill(P); X.fillStyle = WFRC.ink; X.fillRect(x0, GY + 48.2, x1 - x0, 0.6);
    for (let c = floor(x0 / 46) - 1; c * 46 < x1; c++) { const sx = c * 46 + hash(c, 746) * 12, sw = 16 + hash(c, 747) * 24; wFrCap(X, sx, sx + sw, GY + 44.2, 1.8, c, 0.4); wFrIcicles(X, sx, sx + sw, GY + 48.6, c + 3, 0.5, 9); } }
  /* drains: a stone spout, and what last ran from it */
  for (let c = floor(x0 / 250) - 1; c * 250 < x1 + 250; c++) { const ax = c * 250 + 90 + floor(hash(c, 748) * 90); if (ax < x0 - 20 || ax > x1 + 20) continue; const I = new Path2D(); I.moveTo(ax - 2.6, GY + 24); I.bezierCurveTo(ax - 3.6, GY + 40, ax - 6, GY + 56, ax - 8, B); I.lineTo(ax + 9, B); I.bezierCurveTo(ax + 6, GY + 56, ax + 3.6, GY + 40, ax + 2.6, GY + 24); I.closePath(); X.fillStyle = wHdLg(X, ax - 8, 0, ax + 8, 0, [0, 'rgba(84,116,170,0.9)', 0.6, 'rgba(160,192,236,0.95)', 0.82, 'rgba(236,246,255,0.98)', 1, 'rgba(150,184,232,0.9)']); X.fill(I);
    X.strokeStyle = 'rgba(20,34,66,0.45)'; X.lineWidth = 0.6; X.beginPath(); for (const q of [-1, 0, 1]) { X.moveTo(ax + q * 1.4, GY + 25); X.bezierCurveTo(ax + q * 2, GY + 40, ax + q * 3.4, GY + 56, ax + q * 4.6, B); } X.stroke();
    const Sp = new Path2D(); Sp.moveTo(ax - 5, GY + 16.4); Sp.lineTo(ax + 5, GY + 16.4); Sp.lineTo(ax + 4, GY + 22.6); Sp.quadraticCurveTo(ax, GY + 26, ax - 4, GY + 22.6); Sp.closePath(); wHdToonR(X, Sp, st(3), st(5), st(1), 0.5, 0.8, 1); X.fillStyle = '#02040a'; X.beginPath(); X.ellipse(ax, GY + 21.6, 2, 1.4, 0, 0, 6.2832); X.fill(); wFrCap(X, ax - 5, ax + 5, GY + 16.6, 1.3, c, 0.3); }
  /* the kerb of the walk and the snow trodden on it */
  { const K = new Path2D(); K.rect(x0, GY + 2.6, x1 - x0, 6.6); X.fillStyle = wHdLg(X, 0, GY + 2.6, 0, GY + 9.2, [0, st(5), 0.25, st(4), 0.8, st(2), 1, st(1)]); X.fill(K); X.strokeStyle = 'rgba(2,4,10,0.6)'; X.lineWidth = 0.5; X.beginPath(); for (let bx = floor(x0 / 18) * 18; bx < x1; bx += 18) { X.moveTo(bx + (hash(bx, 749) * 5 | 0), GY + 3); X.lineTo(bx + (hash(bx, 749) * 5 | 0), GY + 9.2); } X.stroke(); X.fillStyle = WFRC.ink; X.fillRect(x0, GY + 9, x1 - x0, 0.7); X.fillStyle = 'rgba(0,0,0,0.35)'; X.fillRect(x0, GY + 9.7, x1 - x0, 2.2);
    for (let ix = floor(x0 / 3) * 3; ix < x1; ix += 3) { const h0 = hash(ix, 750); if (h0 < 0.3) wFrIce(X, ix + h0 * 3, GY + 9.4, 2 + hash(ix, 751) ** 2 * 11, 1 + h0 * 1.4); } }
  { const n0 = floor(x0 / 6) - 1, pts = [[x0 - 6, GY + 4.4]]; for (let q = n0; q * 6 <= x1 + 6; q++) pts.push([q * 6, GY - 0.1 - hash(q, 752) * 0.9]); pts.push([x1 + 6, GY + 4.4]); const Sn = new Path2D(); Sn.moveTo(pts[0][0], pts[0][1]); for (let q = 1; q < pts.length - 1; q++) Sn.lineTo(pts[q][0], pts[q][1]); for (let q = pts.length - 2; q >= 1; q--) Sn.lineTo(pts[q][0] + 3, GY + 3.4 + hash(q + n0, 753) * 1.6); Sn.closePath();
    X.fillStyle = wHdLg(X, 0, GY - 1, 0, GY + 5, [0, C[0], 0.3, C[1], 1, C[2]]); X.fill(Sn); X.fillStyle = '#ffffff'; X.fillRect(x0, GY - 0.2, x1 - x0, 0.7); X.fillStyle = wHdA(C[3], 0.55); for (let q = floor(x0 / 13) - 1; q * 13 < x1; q++) if (hash(q, 754) < 0.5) { X.beginPath(); X.ellipse(q * 13 + hash(q, 755) * 9, GY + 1.5, 2.2, 0.55, 0, 0, 6.2832); X.fill(); } } }
function wFrItems() { const I = [], F = WF, add = (x0, x1, f) => I.push({ x0, x1, f });
  add(0, L, (X, xa, xb) => wFrWall(X, xa, xb)); add(WFR_G0 - 4, WFR_G1 + 4, X => wFrBreach(X));
  for (const tx of WFR_TW) add(tx - 8, tx + 158, X => wFrTower(X, tx));
  for (let k = 0, px = 240; px < L - 140; px += 96 + floor(hash(k, 440) * 70), k++) { if (wFrInT(px) || (px > 960 && px < 1204) || T.lights.some(l => abs(l[0] - px) < 34)) continue; const kn = k % 4 === 3, fl = k % 2 === 0, p0 = px; add(px - 4, px + 28, X => wFrWatch(X, p0, kn, fl)); }
  for (let k = 0; k < L / 110; k++) { const px = 60 + floor(hash(k, 450) * (L - 160)), pw = 22 + floor(hash(k, 451) * 18); add(px - 6, px + pw + 14, X => wFrMound(X, px, pw, k)); }
  add(L - 80, L, X => wHdGate(X)); for (const [bx] of T.lights) add(bx - 12, bx + 12, X => { wHdBrazier(X, bx); wFrCap(X, bx - 13, bx - 7, GY + 0.4, 1.4, bx, 0.6); });
  add(0, L, (X, xa, xb) => wFrGround(X, xa, xb)); return I; }

/* ---------- sprites of what moves ---------- */
function wFrDrift(v) { return wHdSpr('frdr' + v, 190, 24, X => { for (const [ox, oy, rx, ry, a] of [[0, 14, 90, 8, 0.5], [-30 + v * 22, 10, 44, 6, 0.4], [34 - v * 16, 12, 50, 5, 0.34]]) { X.save(); X.translate(95 + ox, oy); X.scale(1, ry / rx); X.fillStyle = wHdRg(X, 0, 0, 0, rx, [0, 'rgba(236,244,255,' + a + ')', 0.5, 'rgba(190,210,240,' + a * 0.6 + ')', 1, 'rgba(150,176,220,0)']); X.fillRect(-rx, -rx, rx * 2, rx * 2); X.restore(); } }); }
function wFrFlake(v) { return wHdSpr('frfl' + v, 12, 12, X => { const r = [1.1, 1.9, 3.4][v]; X.fillStyle = wHdRg(X, 6, 6, 0, r + 1.6, [0, 'rgba(255,255,255,' + [0.95, 0.95, 0.8][v] + ')', 0.45, 'rgba(232,242,255,' + [0.7, 0.75, 0.5][v] + ')', 1, 'rgba(200,220,250,0)']); X.fillRect(0, 0, 12, 12); }); }
function wFrPuff() { return wHdSpr('frpuff', 28, 28, X => { X.fillStyle = wHdRg(X, 14, 14, 0, 14, [0, 'rgba(34,36,48,0.95)', 0.6, 'rgba(26,28,40,0.8)', 1, 'rgba(18,20,30,0)']); X.fillRect(0, 0, 28, 28); X.fillStyle = wHdRg(X, 10, 18, 0, 9, [0, 'rgba(255,130,60,0.5)', 1, 'rgba(255,110,50,0)']); X.fillRect(0, 0, 28, 28); }); }
/* a hoarding of planks on two posts with knee braces: snow on the deck (the pale top says "stand here"), ice under it */
function wFrDeck2(q) { const w = q.w; return wHdSpr('frdk' + w + '_' + round(q.x), w + 4, 22, X => { const wd = t => wMix(WCT[MWOOD + t], '#8aa0c4', t > 3 ? 0.3 : 0.12), ir = wHdM(MIRON), C = WFRC.sn; X.translate(2, 3);
    const P = new Path2D(); wHdRR(P, 0, 0, w, 5.4, 0.8); X.strokeStyle = WFRC.ink; X.lineWidth = 1.1; X.stroke(P); X.fillStyle = wHdLg(X, 0, 0, 0, 5.4, [0, wd(5), 0.3, wd(4), 0.4, wd(2), 1, wd(1)]); X.fill(P); X.save(); X.clip(P); X.strokeStyle = 'rgba(3,5,11,0.7)'; X.lineWidth = 0.5; X.beginPath(); for (let x = 6 + (round(q.x) % 5); x < w - 2; x += 10) { X.moveTo(x, 0); X.lineTo(x, 5.4); } X.stroke(); X.restore();
    for (const sx of [1.4, w - 4.6]) wPlBox(X, sx, 1.4, 3.2, 5.2, ir, 0.5);
    for (let x = 4; x < w - 3; x += 2.6) { const h0 = hash(floor(x * 5), q.x + 33); if (h0 < 0.4) wFrIce(X, x, 5.4, 2 + hash(floor(x * 5), q.x + 34) ** 2 * 11, 1 + h0); }
    const pts = [[-1.4, 1.2]], n = max(3, round(w / 6)); for (let k = 0; k <= n; k++) pts.push([k / n * w, -1.5 - hash(k, q.x + 35) * 1.1 - sin(k / n * PI) * 0.5]); pts.push([w + 1.4, 1.2]); pts.push([w + 0.6, 2]); pts.push([-0.6, 2]); const Sn = new Path2D(); wHdBlob(Sn, pts, 0.4); X.strokeStyle = wHdA(C[3], 0.7); X.lineWidth = 0.6; X.stroke(Sn); X.fillStyle = wHdLg(X, 0, -2.6, 0, 2, [0, '#ffffff', 0.45, C[0], 1, C[2]]); X.fill(Sn); X.fillStyle = '#ffffff'; X.fillRect(1, -1.2, w - 2, 0.6); }); }
function wFrScaf(w, hh) { return wHdSpr('frsc' + w + '_' + hh, w + 8, hh + 4, X => { const wd = t => wMix(WCT[MWOOD + t], '#0e1626', 0.34), st = wHdM(MSTONE), xa = 7, xb = w - 7; X.translate(4, 0);
    const Br = new Path2D(); for (const [x, d] of [[xa, 1], [xb, -1]]) { wPlBar(Br, x, min(hh - 6, 22), x + d * min(16, (xb - xa) * 0.4), 1, 2); } if (hh > 40) { const ym = round(hh * 0.55); Br.rect(xa, ym, xb - xa, 2); wPlBar(Br, xa, hh - 4, xb, ym + 2, 1.6); } wHdToonR(X, Br, wd(2), wd(4), wd(0), 0.4, 0.5, 1); if (hh > 40) wFrCap(X, xa + 2, xb - 2, round(hh * 0.55) + 0.2, 1, w + hh, 0);
    for (const x of [xa, xb]) { const P = new Path2D(); P.rect(x - 1.7, 0, 3.4, hh - 2); wHdToonR(X, P, wd(3), wd(5), wd(1), 0.6, 0.8, 1); X.fillStyle = 'rgba(214,228,255,0.6)'; X.fillRect(x - 1.7, 2, 0.8, hh - 8); const Ft = new Path2D(); wHdRR(Ft, x - 4, hh - 3.4, 8, 4.4, 0.8); wHdToonR(X, Ft, st(3), st(5), st(1), 0.4, 0.6, 1); wFrCap(X, x - 4, x + 4, hh - 3.2, 1.3, x + hh, 0.3); } }); }
function wFrPlats(cx) { for (const q of WPL || plats) { if (q.led) continue; const x0 = round(q.x - q.w / 2 - cx); if (x0 > W + 10 || x0 + q.w < -10) continue; const y = round(q.y), hh = GY - y - 4;
    if (!q.noch && y > 0 && hh > 6) { const sc = wFrScaf(q.w, hh); g.drawImage(sc.c, x0 - 4, y + 4, sc.w, sc.h); } const d = wFrDeck2(q); g.drawImage(d.c, x0 - 2, y - 3, d.w, d.h); } }
/* the last beacon: an iron cresset on a stepped base, taller than a man; v 0 cold under snow, 1 burning */
function wFrBeaconSpr(v) { return wHdSpr('frbk' + v, 92, 92, X => { const st = wHdM(MSTONE), ir = wHdM(MIRON), wd = wHdM(MWOOD); X.translate(46, 90);
    for (let k = 0; k < 3; k++) { const hw = 38 - k * 8, y = -5.4 - k * 5, P = new Path2D(); wHdRR(P, -hw, y, hw * 2, 5.8, 0.8); wHdToonR(X, P, st(3), v ? wMix(st(5), '#ffb060', 0.5) : wMix(st(5), WFRC.rim, 0.4), st(1), 0.6, 0.9, 1); X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.5; X.beginPath(); for (let x = -hw + 9; x < hw - 4; x += 13) { X.moveTo(x, y + 1.4); X.lineTo(x, y + 5.4); } X.stroke(); if (!v) { wFrCap(X, -hw, -hw + (k === 2 ? 14 : 7.4), y + 0.2, 1.5, k, 0.4); wFrCap(X, hw - (k === 2 ? 15 : 8), hw, y + 0.2, 1.5, k + 3, 0.4); } }
    { const P = new Path2D(); wHdRR(P, -12, -24, 24, 8.6, 0.8); wHdToonR(X, P, st(3), st(5), st(1), 0.6, 0.9, 1); X.fillStyle = st(1); X.fillRect(-8, -20.6, 16, 0.9); if (!v) wFrCap(X, -12, 12, -23.8, 1.6, 9, 0.4); }
    /* the stem between its braces, the collar */
    const Br = new Path2D(); wPlBar(Br, -1, -38, -11.6, -24, 1.7); wPlBar(Br, 1, -38, 11.6, -24, 1.7); wPlBar(Br, -1, -54, -10.6, -61, 1.7); wPlBar(Br, 1, -54, 10.6, -61, 1.7); wHdToonR(X, Br, ir(2), ir(4), ir(1), 0.4, 0.5, 1);
    const St = new Path2D(); wHdRR(St, -2, -58.4, 4, 34.8, 0.6); wHdToonR(X, St, ir(3), ir(5), ir(1), 0.5, 0.7, 1); X.strokeStyle = wHdA(ir(1), 0.8); X.lineWidth = 0.5; X.beginPath(); for (let y = -56; y < -26; y += 4) { X.moveTo(-2, y); X.lineTo(2, y + 2.4); } X.stroke(); const Cl = new Path2D(); wHdRR(Cl, -4, -44.6, 8, 3.2, 0.8); wHdToonR(X, Cl, ir(4), ir(5), ir(2), 0.4, 0.5, 1);
    /* the logs, then the basket of bars and hoops in front of them */
    for (const [lx, ly, ln, a] of [[-18, -80, 30, 0.05], [-12, -83.4, 26, -0.08], [-15, -86, 18, 0.12], [-6, -79, 24, -0.04], [-20, -76.4, 20, 0.1]]) { X.save(); X.translate(lx, ly); X.rotate(a); const Lg = new Path2D(); wHdRR(Lg, 0, 0, ln, 3.4, 1.2); wHdToonR(X, Lg, v ? '#1c1210' : wd(2), v ? '#ff9a3a' : wd(4), v ? '#0a0606' : wd(1), 0.5, 0.6, 1); X.fillStyle = v ? '#ffd070' : WCT[MBONE + 3]; X.beginPath(); X.ellipse(ln - 0.8, 1.7, 0.9, 1.5, 0, 0, 6.2832); X.fill(); if (!v) wFrCap(X, 1, ln - 2, 0.2, 1.3, lx, 0.2); X.restore(); }
    const Bk = new Path2D(); for (let k = 0; k < 9; k++) wPlBar(Bk, -15 + k * 3.75, -59, -21.4 + k * 5.35, -77, 0.9); wHdRR(Bk, -22.6, -77.6, 45.2, 2.2, 0.8); wHdRR(Bk, -19.4, -69, 38.8, 1.4, 0.5); wHdRR(Bk, -16, -60.4, 32, 2.4, 0.8); for (const hx of [-22.6, 20.6]) wHdRR(Bk, hx, -81.4, 2, 4.4, 0.6);
    wHdToonR(X, Bk, v ? '#3a1c14' : ir(3), v ? '#ffa040' : ir(5), ir(1), 0.4, 0.5, 1);
    if (!v) { wFrCap(X, -22, 22, -77.4, 1.3, 14, 0); for (const ix of [-18, -11, -3, 5, 13, 18]) wFrIce(X, ix, -58, 3 + (abs(ix) % 4), 1.1); for (const ix of [-3, 2.4]) wFrIce(X, ix, -41.4, 3, 1); } }); }
/* a great fire: a dark red body behind, tongues of orange and yellow in front of it, a white heart, licks that tear off the top */
function wHdTongue(x, y, w, h, ln, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * 1.3, y - h * 0.42, x - w * 0.15 + ln * 0.35, y - h * 0.6, x + ln, y - h); g.bezierCurveTo(x + w * 0.35 + ln * 0.4, y - h * 0.55, x + w * 1.3, y - h * 0.4, x + w, y); g.quadraticCurveTo(x, y + w * 0.4, x - w, y); g.fill(); }
function wHdFire(x, y, wd, h, sd, cols, k = 1) { const t = time, C = cols || ['#7a120c', '#d8361a', '#ff8a2a', '#ffd060', '#fff6c8'];
  for (let r = 0; r < 4; r++) { const n = [5, 4, 3, 2][r], ww = wd * [1, 0.8, 0.58, 0.34][r], hh = h * [1, 0.76, 0.54, 0.3][r]; for (let q = 0; q < n; q++) { const u = n > 1 ? q / (n - 1) - 0.5 : 0, ph = sd + r * 2.3 + q * 1.9, f = 0.7 + 0.3 * sin(t * (6 + r * 1.7) + ph) * sin(t * (3.1 + q) + ph * 2), env = 1 - (abs(u) * 2) ** 1.5 * 0.72, ln = (sin(t * (4.6 + r) + ph) * 0.5 + sin(t * 9.7 + ph * 3) * 0.25) * ww * 0.45 + k * wd * 0.14 * env - u * ww * 0.5;
      wHdTongue(x + u * ww * 1.25, y, ww / n * (1.5 + 0.5 * env), hh * f * env * (0.86 + 0.14 * hash(q, r + sd)), ln, C[r]); } }
  wHdTongue(x + sin(t * 5 + sd) * wd * 0.08, y, wd * 0.16, h * 0.2 * (0.8 + 0.2 * sin(t * 13 + sd)), 0, C[4]);
  /* licks torn off the top */
  for (let q = 0; q < 3; q++) { const cyc = (t * (1.3 + q * 0.37) + q * 0.41 + sd * 0.13) % 1, lx = x + sin(sd + q * 2.1 + floor(t * (1.3 + q * 0.37) + q * 0.41 + sd * 0.13) * 1.7) * wd * 0.5 + k * cyc * wd * 0.3, ly = y - h * (0.62 + cyc * 0.5), sz = (1 - cyc) * wd * 0.2; if (sz > 0.3) wHdTongue(lx, ly, sz, sz * 3.4, sz * (0.4 + k * 0.6), cyc < 0.4 ? C[2] : C[1]); } }
/* embers: bright points that rise, drift down the wind and go out */
function wHdEmbers(x, y, wd, hh, n, sd, k = 1) { g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let q = 0; q < n; q++) { const sp = 0.22 + hash(q, sd) * 0.3, cyc = (time * sp + hash(q, sd + 1)) % 1, ex = x + (hash(q, sd + 2) - 0.5) * wd + sin(time * 2.1 + q * 1.7) * 4 * cyc + k * cyc * cyc * 26, ey = y - cyc * hh, a = cyc < 0.15 ? cyc / 0.15 : 1 - (cyc - 0.15) / 0.85; g.strokeStyle = 'rgba(255,' + round(200 - cyc * 130) + ',' + round(110 - cyc * 90) + ',' + (a * 0.9).toFixed(3) + ')'; g.lineWidth = 0.9 - cyc * 0.4; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - k * 1.2 - sin(time * 2.1 + q * 1.7) * 0.8, ey + 2.2); g.stroke(); } g.globalCompositeOperation = 'source-over'; }
function wFrBeacon(cx) { const X = WX; if (!X || X.k !== 'beacon') return; const x = X.x - cx; if (x < -180 || x > W + 180) return; const lit = X.st > 0, t = X.t, up = lit ? min(1, t / 1.2) : 0, by = GY - 78, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  if (lit) { const fl = 0.85 + 0.15 * sin(time * 15) * sin(time * 6.1); wHdGlow(x, by - 10, 150 * up, '255,120,50', 0.32 * fl); wHdGlow(x, GY + 1, 120 * up, '255,130,60', 0.3 * fl, 7);
    const pf = wFrPuff(); for (let k = 0; k < 9; k++) { const cyc = (time * (0.16 + (k % 3) * 0.04) + k * 0.37) % 1, sz = 12 + cyc * 34; g.globalAlpha = (cyc < 0.2 ? cyc / 0.2 : 1 - (cyc - 0.2) / 0.8) * 0.75 * up; g.drawImage(pf.c, x + sin(time * 0.7 + k * 2) * 8 + cyc * cyc * 70 - sz / 2, by - 50 - cyc * 150 - sz / 2, sz, sz); } g.globalAlpha = 1;
    wHdFire(x, by + 6, 24, 84 * up, 3, null, 1); }
  const sp = wFrBeaconSpr(lit ? 1 : 0); g.drawImage(sp.c, round((x - 46) * WHDS.s) / WHDS.s, GY - 89, sp.w, sp.h);
  if (lit) { wHdFire(x, by + 9, 13, 46 * up, 11, ['#d8361a', '#ff8a2a', '#ffd060', '#fff6c8', '#ffffff'], 1); wHdEmbers(x, by - 20, 30, 150, 16, 77, 1); wHdGlow(x, by - 8, 40 * up, '255,200,120', 0.4);
    /* the snow lets go round the foot: wet stone, meltwater catching the fire */
    const mw = min(70, t * 9); g.fillStyle = 'rgba(16,22,36,0.85)'; g.beginPath(); g.ellipse(x, GY + 1.2, mw, 1.5, 0, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(255,150,70,0.7)'; for (let k = 0; k < 6; k++) { const dx = (hash(k, 77) - 0.5) * 2 * mw; if ((floor(time * 3) + k) % 3) { g.beginPath(); g.ellipse(x + dx, GY + 1, 2.4, 0.4, 0, 0, 6.2832); g.fill(); } } }
  g.imageSmoothingEnabled = sm; }
/* a bat: hanging folded, or on the wing */
function wFrBat(X, Y, st, ph) { g.save(); g.translate(X, Y); g.fillStyle = '#06080f';
  if (st === 'fly') { const fl = sin(time * 22 + ph); g.beginPath(); g.ellipse(0, 0, 1.5, 2.2, 0, 0, 6.2832); g.fill(); for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(sg * 1, -1); g.quadraticCurveTo(sg * 4.4, -3.4 - fl * 3.6, sg * 8, -fl * 4.6); g.quadraticCurveTo(sg * 6.2, 0.4 - fl * 2, sg * 5.2, 1.6 - fl * 2.2); g.quadraticCurveTo(sg * 3.8, -0.2 - fl, sg * 2.8, 1.8 - fl); g.quadraticCurveTo(sg * 1.8, 0.4, sg * 1, 1.4); g.fill(); } g.fillRect(-1.3, -3.2, 0.8, 1.4); g.fillRect(0.5, -3.2, 0.8, 1.4); }
  else { g.beginPath(); g.moveTo(-1, 0); g.lineTo(1, 0); g.quadraticCurveTo(3, 3.4, 1.6, 7.6); g.quadraticCurveTo(0, 9.4, -1.6, 7.6); g.quadraticCurveTo(-3, 3.4, -1, 0); g.fill(); g.fillRect(-1.5, 7.6, 0.8, 1.6); g.fillRect(0.7, 7.6, 0.8, 1.6); g.fillStyle = 'rgba(160,190,240,0.5)'; g.fillRect(1.5, 2, 0.4, 4.4); }
  g.restore(); }

/* ---------- drawn every frame ---------- */
function wFrBackFx(cx) { const F = WF, S = WHDS, A = F.amb, AC = T.ac, RP = T.ramp, on = x => x > cx - 60 && x < cx + W + 60, sm = g.imageSmoothingEnabled, gs = wGust(cx + W / 2), g1 = max(0, gs), C = WFRC.sn;
  if (S.tl) { T.lights = S.tl; S.tl = null; }
  g.imageSmoothingEnabled = true;
  /* far snow, small and slow, between the wall and the fight */
  { const f0 = wFrFlake(0); for (let k = 0; k < 60; k++) { const f = A.sn[k], x = ((f.s * (W + 20) + time * (14 + f.v * 16) - cx * 0.3) % (W + 20) + W + 20) % (W + 20) - 10, y = (f.y * H + time * (16 + f.v * 12)) % (GY + VY + 10) - VY; g.globalAlpha = k % 3 ? 0.5 : 0.8; g.drawImage(f0.c, x - 3, y - 3, 6, 6); } g.globalAlpha = 1; }
  /* the tower banners: stiff cloth that the wind lifts in slow folds */
  for (const b of F.bn || []) { if (!on(b.x)) continue; const X = b.x - cx, gv = wGust(b.x), am = 2 + 1.6 * clamp(gv, -0.5, 1.2), ph = c => c * 0.3 - time * (3.4 + 1.6 * max(0, gv)), dy = c => am * (c / 20) * sin(ph(c)), Pt = new Path2D(); Pt.moveTo(X, b.y); for (let c = 0; c <= 20; c += 2) Pt.lineTo(X + c, b.y + dy(c)); Pt.lineTo(X + 20, b.y + 50 + dy(20)); Pt.lineTo(X + 10, b.y + 58 + dy(10) - 7); Pt.lineTo(X, b.y + 58); Pt.closePath();
    g.strokeStyle = WFRC.ink; g.lineWidth = 1; g.lineJoin = 'round'; g.stroke(Pt); g.fillStyle = WCT[MBLO + 2]; g.fill(Pt); g.save(); g.clip(Pt); for (let c = 0; c < 20; c += 2) { const sh = cos(ph(c + 1)); g.fillStyle = sh > 0 ? 'rgba(255,170,150,' + (sh * 0.2).toFixed(3) + ')' : 'rgba(4,6,14,' + (-sh * 0.42).toFixed(3) + ')'; g.fillRect(X + c, b.y - 6, 2.05, 72); }
    g.fillStyle = WCT[MGOLDM + 4]; const ey = b.y + 20 + dy(10); g.fillRect(X + 9, ey - 8, 2, 16); g.fillRect(X + 6, ey - 4, 8, 2); g.beginPath(); g.arc(X + 10, ey - 9.4, 2.2, 0, 6.2832); g.fill(); g.fillStyle = WCT[MGOLDM + 3]; g.fillRect(X, b.y + 46, 20, 1.2); g.fillStyle = 'rgba(226,238,255,0.8)'; g.fillRect(X, b.y, 20, 1.6); g.fillRect(X + 17.4, b.y, 2.6, 60); g.restore(); }
  /* pennants snapping on their poles along the wall */
  for (const p of A.pp || []) { if (!on(p.x)) continue; const X = p.x - cx, gv = wGust(p.x), sp = 7 + 5 * max(0, gv), y0 = p.y - 29; g.fillStyle = WFRC.ink; g.fillRect(X - 0.3, p.y - 30.6, 2.6, 31); g.fillStyle = '#4c5870'; g.fillRect(X + 0.2, p.y - 30, 1.6, 30); g.fillStyle = wHdA(WFRC.rim, 0.8); g.fillRect(X + 1.3, p.y - 30, 0.5, 30); g.fillStyle = '#a8b4cc'; g.beginPath(); g.arc(X + 1, p.y - 31.4, 1.5, 0, 6.2832); g.fill();
    const wv = u => sin(u * 7 - time * sp + p.p) * (0.5 + 3.4 * u), up = [], lo = []; for (let q = 0; q <= 10; q++) { const u = q / 10, hh = 9 - 4 * u; up.push([X + 2 + u * 30, y0 + wv(u)]); lo.unshift([X + 2 + u * 30, y0 + wv(u) + hh]); } const Pt = new Path2D(); Pt.moveTo(up[0][0], up[0][1]); for (const q of up) Pt.lineTo(q[0], q[1]); Pt.lineTo(X + 24, y0 + wv(0.74) + 3.4); for (const q of lo) Pt.lineTo(q[0], q[1]); Pt.closePath();
    g.strokeStyle = WFRC.ink; g.lineWidth = 0.9; g.lineJoin = 'round'; g.stroke(Pt); g.fillStyle = WCT[MBLO + 3]; g.fill(Pt); g.save(); g.clip(Pt); for (let q = 0; q < 10; q++) { const sh = cos((q + 0.5) / 10 * 7 - time * sp + p.p); g.fillStyle = sh > 0 ? 'rgba(255,180,160,' + (sh * 0.28).toFixed(3) + ')' : 'rgba(4,6,14,' + (-sh * 0.4).toFixed(3) + ')'; g.fillRect(X + 2 + q * 3, y0 - 6, 3.05, 22); } g.fillStyle = WCT[MGOLDM + 4]; g.fillRect(X + 5, y0 + wv(0.2) + 3.4, 9, 1); g.restore(); }
  /* spindrift tearing off the top of the wall when a gust goes over */
  { const dr = wFrDrift(1); for (let sx = -(((cx % 30) + 30) % 30); sx < W; sx += 30) { const wx = sx + cx + 8; if (wx < 0 || wx >= L || wFrInT(wx)) continue; const gv = wGust(wx); if (gv < 0.5) continue; const te = wFrTop(floor(wx)), a = min(1, (gv - 0.5) * 1.3), ph = (time * 1.8 + wx * 0.013) % 1; g.globalAlpha = a * (1 - ph) * 0.8; g.drawImage(dr.c, sx - 6 + ph * 40, te - 9 - ph * 7, 60 + ph * 50, 12); } g.globalAlpha = 1; }
  /* a pale band of blown snow behind the play line, so a dark figure reads against the wall; drift running along the walk */
  g.fillStyle = S.plmb || (S.plmb = wHdLg(g, 0, GY - 52, 0, GY + 1, [0, 'rgba(176,198,236,0)', 0.6, 'rgba(176,198,236,0.14)', 1, 'rgba(214,228,250,0.3)'])); g.fillRect(0, GY - 52, W, 53);
  for (let k = 0; k < 12; k++) { const wx = ((k * 211 + time * (26 + (k % 3) * 12) * (1 + 0.5 * g1)) % (L + 300)) - 150, X = wx - cx; if (X < -200 || X > W + 10) continue; if (hash(k, 951) > 0.6 + 0.4 * wx / L) continue; const sp = wFrDrift(k % 3); g.drawImage(sp.c, round(X * S.s) / S.s, GY - 19 + (k % 2) * 3, sp.w, sp.h); }
  wFrBeacon(cx); g.imageSmoothingEnabled = false;
  { const dt = clamp(time - S.nfT, 0, 0.1); S.nfT = time; S.nf = clamp(S.nf + (lock ? dt : -dt) / 0.4, 0, 1); } wHdBrk(cx); wFrPlats(cx);
  /* the long icicles: whole, or a stump where one has fallen; the falling ones */
  if (F.ici) { for (const c of F.ici) { if (!on(c.x)) continue; if (c.st) wFrIce(g, c.x - cx + 0.5, c.y, 2, 1.4); else wFrIce(g, c.x - cx + 0.5, c.y, c.ln + 1, 1.7); } const B = F.brk; if (B && B.ifl) for (const c of B.ifl) wFrIce(g, c.x - cx + 0.5 + (c.d > 0 ? sin(time * 90) * 0.4 : 0), c.y, c.ln + 1, 1.7); }
  for (const e of F.eyes) { if (!on(e.x) || sin(time * 0.33 + e.p) < -0.25) continue; const bl = (time * 0.6 + e.p) % 1; if (bl < 0.09) continue; const X = e.x - cx; g.fillStyle = bl > 0.5 ? '#bfe0ff' : '#7fb0e8'; g.beginPath(); g.ellipse(X - 1.3, e.y + 0.5, 0.6, 0.45, 0, 0, 6.2832); g.ellipse(X + 1.3, e.y + 0.5, 0.6, 0.45, 0, 0, 6.2832); g.fill(); }
  /* the cressets on the towers, the braziers on the walk */
  for (const s of F.sc) { if (!on(s.x)) continue; const X = s.x - cx; wHdFlame(X, s.y + 0.6, 2.8, 10, AC.f, s.x); g.imageSmoothingEnabled = true; wHdGlow(X, s.y - 5, 34 + sin(time * 12 + s.x) * 2, AC.rgb, 0.36); g.imageSmoothingEnabled = false; }
  for (const [lx, ly] of T.lights) { if (!on(lx)) continue; const X = lx - cx; wHdFire(X, ly - 1.4, 6.6, 24, lx, ['#8a1c0c', '#e8441a', '#ff8a2a', '#ffcc50', '#fff0a0'], 0.6); wHdEmbers(X, ly - 12, 10, 40, 5, lx, 0.8); g.imageSmoothingEnabled = true; wHdGlow(X, ly - 9, 58 + sin(time * 11 + lx) * 4, '255,130,60', 0.32); wHdGlow(X, GY + 0.6, 46, '255,140,70', 0.26, 3.4); g.imageSmoothingEnabled = false; }
  for (const s of F.drips) if (on(s.x) && s.t < 0.7) { g.fillStyle = s.c; g.beginPath(); g.ellipse(s.x - cx + 0.5, s.y + 0.8, 0.6, s.t < 0.3 ? 1.3 : 0.8, 0, 0, 6.2832); g.fill(); }
  for (const d of F.drops) { g.fillStyle = d.c; g.beginPath(); g.ellipse(d.x - cx + 0.5, d.y - 0.6, 0.55, 1.7, 0, 0, 6.2832); g.fill(); }
  for (const r of F.rats) wHdRat(r.x - cx, r.d > 0 ? 1 : -1, r.p <= 0, r.x * 0.1);
  for (const c of F.crows) { if (c.st === 2 || !on(c.x)) continue; wFrBat(c.x - cx, c.y, c.st === 1 || c.st === 3 ? 'fly' : 'hang', c.p); }
  g.imageSmoothingEnabled = sm; }
function wFrFrontFx(cx) { const A = WF.amb, east = clamp(camX / max(1, L - W), 0, 1), g1 = max(0, wGust(cx + W / 2)), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  /* the snow in front of the fight: middle flakes on a slant, big soft ones going past the eye, streaks when a gust comes through */
  { const f1 = wFrFlake(1), f2 = wFrFlake(2), nm = round(30 + 30 * east); for (let k = 60; k < 60 + nm; k++) { const f = A.sn[k], x = ((f.s * (W + 30) + time * (40 + f.v * 40) * (1 + 0.8 * g1) - cx * 0.9) % (W + 30) + W + 30) % (W + 30) - 15, y = (f.y * H + time * (46 + f.v * 30) + sin(time * 2 + f.p) * 4) % (H + 6) - 3 - VY; g.drawImage(f1.c, x - 4, y - 4, 8 + g1 * 5, 8); }
    g.globalAlpha = 0.75; for (let k = 120; k < 138; k++) { const f = A.sn[k], x = ((f.s * (W + 60) + time * (90 + f.v * 70) * (1 + g1) - cx * 1.5) % (W + 60) + W + 60) % (W + 60) - 30, y = (f.y * H + time * (80 + f.v * 40)) % (H + 10) - 5 - VY; g.drawImage(f2.c, x - 6, y - 6, 12 + g1 * 14, 12); } g.globalAlpha = 1; }
  if (g1 > 0.9) { g.lineCap = 'round'; for (let k = 0; k < 16; k++) { const y = 18 + k * 12 + (k % 3) * 3 - VY * 0, x = ((time * 420 + k * 97) % (W + 120)) - 60, ln = 22 + (k % 4) * 6; g.strokeStyle = wHdLg(g, x, 0, x + ln, 0, [0, 'rgba(226,238,255,0)', 0.7, 'rgba(226,238,255,' + (k % 2 ? 0.5 : 0.3) + ')', 1, 'rgba(255,255,255,0)']); g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y - 60); g.lineTo(x + ln, y - 58.6); g.stroke(); } }
  if (WLT > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(170,200,255,' + min(1, WLT) * 0.16 + ')'; g.fillRect(0, -VY, W, H); g.globalCompositeOperation = 'source-over'; }
  g.imageSmoothingEnabled = sm; }
/* the near layer: the inner parapet along the foot of the frame, snow on it, and ice hanging from the arch overhead */
function wFrForeSpr() { return wHdSpr('frfore', 1400, H, X => { const B = H, P = new Path2D(), sn = new Path2D(); P.rect(0, B - 5, 1400, 6); for (let x = 0; x < 1400; x += 70) { P.rect(x + 6, B - 14, 36, 10); sn.rect(x + 5, B - 15.6, 38, 2); sn.rect(x + 42, B - 6.4, 28, 1.6); sn.rect(x, B - 6.4, 6, 1.6); }
    X.fillStyle = '#080e1c'; X.fill(P); X.fillStyle = 'rgba(190,208,240,0.55)'; X.fill(sn); X.fillStyle = 'rgba(150,176,224,0.4)'; for (let x = 0; x < 1400; x += 70) X.fillRect(x + 41.2, B - 14, 0.8, 9);
    for (let k = 0; k < 15; k++) { const fx = hash(k, 420) * 1400, len = 7 + hash(k, 421) * 24, wd = 2 + len * 0.09, I = new Path2D(); I.moveTo(fx - wd, 0); I.lineTo(fx + wd, 0); I.quadraticCurveTo(fx + wd * 0.3, len * 0.6, fx, len); I.quadraticCurveTo(fx - wd * 0.4, len * 0.55, fx - wd, 0); X.fillStyle = wHdLg(X, 0, 0, 0, len, [0, 'rgba(10,16,30,0.96)', 0.7, 'rgba(40,58,92,0.92)', 1, 'rgba(150,180,226,0.9)']); X.fill(I); X.fillStyle = 'rgba(200,220,250,0.55)'; X.fillRect(fx + wd * 0.3, 1, 0.5, len * 0.5); }
    X.fillStyle = '#04060c'; X.fillRect(0, 0, 1400, 2.4); }); }
function wFrFore(off) { const S = WHDS, s = S.s, w = 1400, o = ((off % w) + w) % w, sp = wFrForeSpr(); g.globalAlpha = 1 - S.nf * 0.86; for (let X = -o; X < W; X += w) g.drawImage(sp.c, round(X * s) / s, -VY, sp.w, sp.h); g.globalAlpha = 1;
 }
function wFrJobs() { const S = WHDS, J = f => () => { f(); return true; }; return [
  J(() => { S.sky = wFrSky(); }), J(() => { S.cl = [wFrDeck(0)]; }), J(() => { S.cl.push(wFrDeck(1)); }), J(() => { S.pl = { far: wFrFar() }; }), J(() => { S.pl.keep = wFrKeep(); }), J(() => { S.pl.mid = wFrPass(); }), J(() => { S.pl.near = wFrNear(); }),
  J(() => { S.items = wFrItems(); }), J(wFrForeSpr), J(wFrPuff), ...[0, 1, 2].flatMap(v => [J(() => wFrDrift(v)), J(() => wFrFlake(v))]), J(() => wFrBeaconSpr(0)), J(() => wFrBeaconSpr(1))]; }
WHDA.fortress = { jobs: wFrJobs, between: wFrBetween, backFx: wFrBackFx, frontFx: wFrFrontFx, fore: wFrFore, plats: wFrPlats };
/* the fortress's own loose things: ice, a standard in a stone foot, the wall's stone hound, a signal mast; crates and casks under snow */
WHD_PROPA.fortress = {
  ice: { w: 24, h: 30, sp(X, pts, k) { const P = new Path2D(); P.moveTo(pts[0][0], pts[0][1]); for (const q of pts) P.lineTo(q[0], q[1]); P.closePath(); X.strokeStyle = '#1c2c4c'; X.lineWidth = 1; X.lineJoin = 'round'; X.stroke(P); X.fillStyle = wHdLg(X, pts[0][0], 0, pts[2][0], 0, [0, '#5f86c0', 0.5, '#a9c8f0', 1, '#eef6ff']); X.fill(P); X.save(); X.clip(P); X.fillStyle = 'rgba(24,44,90,0.34)'; X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); X.lineTo(pts[1][0], pts[1][1]); X.lineTo((pts[0][0] + pts[2][0]) / 2 - 0.4, 0.5); X.fill(); X.fillStyle = 'rgba(255,255,255,0.85)'; X.fillRect((pts[1][0] + pts[2][0]) / 2 + 0.2 * k, pts[1][1] + 3, 0.6, -pts[1][1] * 0.5); X.restore(); },
    a(X) { this.sp(X, [[-9, 0.5], [-6.4, -15], [-3, 0.5]], 1); this.sp(X, [[3.4, 0.5], [7.6, -18.4], [10, 0.5]], 1); this.sp(X, [[-4.6, 0.5], [0.4, -26], [5, 0.5]], 1); wFrCap(X, -11, 11.4, 0.4, 1.5, 3, 0.4); },
    m(X) { this.sp(X, [[-9, 0.5], [-6.4, -15], [-3, 0.5]], 1); this.sp(X, [[3.4, 0.5], [6, -9], [10, 0.5]], 1); this.sp(X, [[-4.6, 0.5], [-2, -14], [1.4, -11], [5, 0.5]].slice(0, 3).concat([[5, 0.5]]), 1); wFrCap(X, -11, 11.4, 0.4, 1.5, 3, 0.4); },
    d(X) { for (const [x, hh, a] of [[-8, 5, -0.4], [-2, 7, 0.2], [4, 4, 0.7], [8, 6, -0.2]]) { X.save(); X.translate(x, 0.4); X.rotate(a); this.sp(X, [[-1.6, 0], [0, -hh], [1.6, 0]], 0); X.restore(); } } },
  banner: { w: 24, h: 50, foot(X) { const st = wHdM(MSTONE), P = new Path2D(); wHdRR(P, -5, -5.4, 10, 5.8, 0.8); wHdRR(P, -3.4, -8, 6.8, 3, 0.6); wHdToonR(X, P, st(3), st(5), st(1), 0.5, 0.8, 1); wFrCap(X, -5, -2.6, -5.2, 1.2, 1, 0.3); wFrCap(X, 2.6, 5, -5.2, 1.2, 2, 0.3); },
    cloth(X, torn) { const C = new Path2D(); C.moveTo(-5.6, -42.6); C.lineTo(5.6, -42.6); if (torn) { C.lineTo(5.6, -30); C.lineTo(3, -33); C.lineTo(1.4, -26); C.lineTo(-1.4, -31); C.lineTo(-3.4, -24); C.lineTo(-5.6, -28); } else { C.lineTo(5.6, -19); C.lineTo(0, -14.6); C.lineTo(-5.6, -19); } C.closePath(); wHdToonR(X, C, WCT[MBLO + 2], WCT[MBLO + 4], WCT[MBLO + 1], 0.5, 0.8, 1); X.save(); X.clip(C); X.fillStyle = WCT[MGOLDM + 4]; X.fillRect(-0.9, -39, 1.8, 13); X.fillRect(-3.4, -35.6, 6.8, 1.7); X.beginPath(); X.arc(0, -40, 1.9, 0, 6.2832); X.fill(); X.fillStyle = 'rgba(226,238,255,0.7)'; X.fillRect(-5.6, -42.6, 11.2, 1.3); X.fillRect(3.8, -42.6, 1.8, 24); X.restore(); },
    pole(X, hh) { const wd = wHdM(MWOOD), P = new Path2D(); wHdRR(P, -0.9, -hh, 1.8, hh - 7, 0.5); wHdToonR(X, P, wd(3), wd(5), wd(1), 0.3, 0.5, 1); },
    a(X) { this.pole(X, 47); this.cloth(X, 0); const ir = wHdM(MIRON), B = new Path2D(); wHdRR(B, -7, -44.4, 14, 1.9, 0.6); wHdToonR(X, B, ir(3), ir(5), ir(1), 0.3, 0.5, 1); wFrCap(X, -7, 7, -44.2, 1.3, 5, 0.3); X.fillStyle = WCT[MGOLDM + 4]; X.beginPath(); X.moveTo(0, -50); X.lineTo(1.6, -46.6); X.lineTo(-1.6, -46.6); X.fill(); this.foot(X); },
    m(X) { this.pole(X, 47); this.cloth(X, 1); const ir = wHdM(MIRON), B = new Path2D(); wHdRR(B, -7, -44.4, 14, 1.9, 0.6); wHdToonR(X, B, ir(3), ir(5), ir(1), 0.3, 0.5, 1); this.foot(X); },
    d(X) { const wd = wHdM(MWOOD), P = new Path2D(); P.moveTo(-0.9, -7); P.lineTo(-0.9, -15); P.lineTo(0.2, -17.4); P.lineTo(0.9, -14); P.lineTo(0.9, -7); P.closePath(); wHdToonR(X, P, wd(3), wd(5), wd(1), 0.3, 0.5, 1); this.foot(X); const C = new Path2D(); wHdBlob(C, [[4, 0.4], [6, -2.6], [9.4, -1.6], [11.4, -2.8], [11.6, 0.4]], 0.5); wHdToonR(X, C, WCT[MBLO + 2], WCT[MBLO + 4], WCT[MBLO + 1], 0.4, 0.6, 1); } },
  statue: { w: 32, h: 58, base(X) { const st = wHdM(MSTONE), P = new Path2D(); wHdRR(P, -10, -12.4, 20, 10.4, 0.8); wHdRR(P, -12, -3.2, 24, 3.6, 0.7); wHdRR(P, -11, -14.4, 22, 2.6, 0.6); wHdToonR(X, P, st(3), st(5), st(1), 0.7, 1.2, 1); X.fillStyle = st(1); X.fillRect(-6, -9.6, 12, 0.8); X.fillRect(-6, -6.6, 12, 0.8); wFrCap(X, -11, -5, -14.2, 1.4, 1, 0.4); wFrCap(X, -12, -7, -3, 1.2, 2, 0.4); wFrCap(X, 6, 12, -3, 1.2, 3, 0.4); },
    a(X) { const st = wHdM(MSTONE), RIM = WFRC.rim, lt = wMix(st(5), RIM, 0.45);
      /* the wall's hound, seated, head up to the pass */
      const Tl = new Path2D(); wHdLimb(Tl, [[-6, -17, 3], [-9.6, -18.6, 2.6], [-10.6, -23, 1.6]]); wHdToonR(X, Tl, st(2), st(4), st(1), 0.4, 0.6, 1);
      const B = new Path2D(); wHdBlob(B, [[-7.6, -14.6], [-8, -24], [-5, -33], [-1, -38.4], [3.6, -38], [5.4, -31], [4.6, -22], [6.4, -14.6]], 0.5); wHdToonR(X, B, st(3), lt, st(1), 0.9, 1.6, 1);
      const Lg = new Path2D(); wHdRR(Lg, 1.6, -29, 3.4, 14.6, 1.2); wHdRR(Lg, 1, -16, 6.4, 2.2, 0.9); wHdToonR(X, Lg, st(3), lt, st(1), 0.5, 0.8, 1); const Hn = new Path2D(); wHdBlob(Hn, [[-7.4, -14.6], [-6.6, -20.6], [-2.6, -21.6], [0.4, -18], [0.6, -14.6]], 0.5); wHdToonR(X, Hn, st(3), st(4), st(1), 0.5, 0.8, 1);
      const Hd = new Path2D(); wHdBlob(Hd, [[-2.4, -39], [-2, -45.6], [1.6, -47.6], [5.4, -46.4], [10.4, -44.4], [10.6, -42], [6, -40.6], [4.4, -37]], 0.45); wHdToonR(X, Hd, st(3), lt, st(1), 0.7, 1.1, 1);
      const Er = new Path2D(); Er.moveTo(-1.6, -46); Er.lineTo(-1, -51.6); Er.lineTo(1.8, -47.4); Er.closePath(); Er.moveTo(1.6, -47.2); Er.lineTo(3.4, -52); Er.lineTo(4.8, -46.8); Er.closePath(); wHdToonR(X, Er, st(3), lt, st(1), 0.3, 0.5, 1); X.fillStyle = st(0); X.fillRect(4.6, -44.6, 1.3, 0.9); X.fillRect(6.4, -41.6, 3.6, 0.5);
      X.strokeStyle = wHdA(st(0), 0.6); X.lineWidth = 0.6; X.beginPath(); for (const q of [-5, -2.4]) { X.moveTo(q, -31); X.quadraticCurveTo(q - 1, -24, q - 0.4, -17); } X.stroke(); wFrCap(X, -1.6, 4, -47.2, 1.3, 7, 0.2); wFrCap(X, -7, -2, -32.6, 1.5, 8, 0.3); this.base(X); },
    d(X) { this.base(X); X.save(); X.translate(0, -14.4); wHdRubble(X, MSTONE, 14, 8, 4, 31); X.restore(); X.save(); X.translate(10, 0); wHdRubble(X, MSTONE, 6, 3, 2, 33); X.restore(); } },
  pillar: { w: 30, h: 108, base(X) { const st = wHdM(MSTONE), P = new Path2D(); wHdRR(P, -8, -9.4, 16, 7.6, 0.7); wHdRR(P, -10.4, -2.4, 20.8, 2.8, 0.6); wHdToonR(X, P, st(3), st(5), st(1), 0.7, 1.2, 1); wFrCap(X, -10.4, -6, -2.2, 1.2, 1, 0.4); wFrCap(X, 6, 10.4, -2.2, 1.2, 2, 0.4); },
    a(X) { const st = wHdM(MSTONE), ir = wHdM(MIRON), Sh = new Path2D(); Sh.moveTo(-5.6, -9.4); Sh.lineTo(-4, -84); Sh.lineTo(4, -84); Sh.lineTo(5.6, -9.4); Sh.closePath(); X.strokeStyle = WFRC.ink; X.lineWidth = 1.2; X.stroke(Sh); X.fillStyle = wHdLg(X, -6, 0, 6, 0, [0, st(1), 0.3, st(2), 0.7, st(3), 0.9, st(4), 1, wMix(st(5), WFRC.rim, 0.5)]); X.fill(Sh);
      X.save(); X.clip(Sh); X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.55; X.beginPath(); for (let y = -18; y > -84; y -= 9) { X.moveTo(-6, y); X.lineTo(6, y); X.moveTo(((y / 9) & 1) ? -1.6 : 1.6, y); X.lineTo(((y / 9) & 1) ? -1.6 : 1.6, y + 9); } X.stroke(); for (let k = 0; k < 6; k++) { X.fillStyle = 'rgba(214,228,255,0.5)'; X.beginPath(); X.ellipse(-5, -16 - k * 12 - hash(k, 3) * 6, 2.4 + hash(k, 4) * 2, 1.2, 0, 0, 6.2832); X.fill(); } X.restore();
      const Bd = new Path2D(); wHdRR(Bd, -6, -50, 12, 2.8, 0.6); wHdRR(Bd, -6.4, -87, 12.8, 3.2, 0.6); wHdToonR(X, Bd, st(3), st(5), st(1), 0.5, 0.8, 1); wFrCap(X, -6, 6, -49.8, 1.2, 5, 0.3); wFrIce(X, -3, -47.2, 4, 1); wFrIce(X, 2, -47.2, 6, 1);
      /* the signal basket, cold */
      const Bk = new Path2D(); for (let k = 0; k < 5; k++) wPlBar(Bk, -5 + k * 2.5, -87, -7.6 + k * 3.8, -99, 0.8); wHdRR(Bk, -8.6, -100, 17.2, 1.8, 0.6); wHdRR(Bk, -6.6, -93.4, 13.2, 1.1, 0.4); wHdToonR(X, Bk, ir(3), ir(5), ir(1), 0.3, 0.5, 1); wFrCap(X, -8.6, 8.6, -99.8, 2.2, 9, 0.3); for (const q of [-6, -1, 4.6]) wFrIce(X, q, -86, 3 + (abs(q) % 3), 1); this.base(X); },
    d(X) { const st = wHdM(MSTONE), P = new Path2D(); P.moveTo(-5.6, -9); P.lineTo(-5.2, -21); P.lineTo(-2.6, -26); P.lineTo(-0.4, -20.6); P.lineTo(2, -27.6); P.lineTo(5.2, -22); P.lineTo(5.6, -9); P.closePath(); wHdToonR(X, P, st(3), st(5), st(1), 0.7, 1.2, 1); this.base(X); X.save(); X.translate(9, 0); wHdRubble(X, MSTONE, 7, 4, 2, 41); X.restore(); } },
  crate: { w: 28, h: 24, a(X) { WHD_PROP.crate.a(X); wFrCap(X, -10, 10, -17.4, 2, 4, 0.5); }, m(X) { WHD_PROP.crate.m(X); wFrCap(X, -10, 1, -17.4, 1.8, 4, 0.5); }, d(X) { WHD_PROP.crate.d(X); } },
  barrel: { w: 22, h: 28, a(X) { WHD_PROP.barrel.a(X); wFrCap(X, -5.4, 5.4, -21.8, 2, 6, 0.5); }, m(X) { WHD_PROP.barrel.m(X); wFrCap(X, -5.4, 0, -21.8, 1.6, 6, 0.4); }, d(X) { WHD_PROP.barrel.d(X); } } };

/* =====================================================================================================================
   ACT IV AT DISPLAY RESOLUTION: the red cathedral (the nave, the burning east end, the bell tower). Registers WHDA.cathedral.
   Light: the tower burns at the east end, so the warm light comes low from the right; the glass glows by itself; the
   dead flames of the candles are the only cold things. Smoke gathers under the vault and thickens toward the tower.
   ===================================================================================================================== */
const WCAT = { ink: '#070205', hz: '170,50,30', rim: '#ffa050', w: '255,96,32', t: '#7a2414', g: ['#3a0812', '#6a0e18', '#a01a20', '#d2302a', '#7a3010', '#f0902c', '#ffe8b4'], ban: 1 }, WCAC = Object.assign({}, WCAT);
const wCaRose = k => k === 2 || k === 5;
function wCaTop(x) { const t = topEdge[clamp(floor(x), 0, L - 1)]; return t < -70 ? -VY - 4 : t; }
function wCaPath(xa, xb) { const a = max(0, floor(xa) - 3), b = min(L, Math.ceil(xb) + 3), P = new Path2D(); let py = wCaTop(a); P.moveTo(a, GY + 2); P.lineTo(a, py); for (let x = a + 1; x < b; x++) { const y = wCaTop(x); if (y !== py) { P.lineTo(x, py); P.lineTo(x, y); py = y; } } P.lineTo(b, py); P.lineTo(b, GY + 2); P.closePath(); return P; }
/* a pointed arch: jambs from base up to the springing, two arcs struck from the opposite springers */
function wCaArch(P, cx, hw, spr, base) { P.moveTo(cx - hw, base); P.lineTo(cx - hw, spr); P.arc(cx + hw, spr, 2 * hw, PI, PI * 4 / 3); P.arc(cx - hw, spr, 2 * hw, PI * 5 / 3, PI * 2); P.lineTo(cx + hw, base); P.closePath(); return P; }
function wCaRound(P, cx, hw, spr, base) { P.moveTo(cx - hw, base); P.lineTo(cx - hw, spr); P.arc(cx, spr, hw, PI, 0); P.lineTo(cx + hw, base); P.closePath(); return P; }

/* ---------- what shows where the roof is gone: the red sky, the ring, the burning city ---------- */
function wCaSky() { const s = WHDS.s, c = wHdMk(W * s, H * s), X = c.getContext('2d'), MX = 318, MY = 84, TAU = 6.2832; X.setTransform(s, 0, 0, s, 0, 0);
  X.fillStyle = wHdLg(X, 0, 0, 0, H, [0, '#060207', 0.3, '#17040c', 0.6, '#380914', 0.82, '#6a1418', 1, '#a8301c']); X.fillRect(0, 0, W, H);
  X.fillStyle = wHdRg(X, MX, MY, 8, 230, [0, 'rgba(255,96,40,0.55)', 0.25, 'rgba(210,48,42,0.26)', 1, 'rgba(120,20,30,0)']); X.fillRect(0, 0, W, H);
  /* long bars of smoke lit from below by the city */
  for (let k = 0; k < 8; k++) { const cx = (k + hash(k, 861)) / 8 * (W + 160) - 80, cy = 30 + hash(k, 862) * 190, bw = 140 + hash(k, 863) * 160, bh = 9 + hash(k, 864) * 12, d = hypot(MX - cx, MY - cy) || 1, near = clamp(1 - d / 300, 0, 1); wHdCloud(X, cx, cy, bw, bh, 500 + k, wMix('#12040a', '#5a1418', near * 0.7), '#0a0206', 'rgba(255,120,60,' + (0.2 + 0.55 * near) + ')', 0.94, { lx: (MX - cx) / d, ly: (MY - cy) / d + 0.5, fade: 0.35 }); }
  /* the dead sun: a black disc, the ring round it, the long rays of the corona */
  X.save(); X.translate(MX, MY); X.globalCompositeOperation = 'lighter'; for (let k = 0; k < 26; k++) { const an = k / 26 * TAU + hash(k, 865) * 0.2, ln = 20 + hash(k, 866) ** 2 * 44, wd = 0.05 + hash(k, 867) * 0.07; X.fillStyle = wHdLg(X, cos(an) * 12, sin(an) * 12, cos(an) * ln, sin(an) * ln, [0, 'rgba(255,150,70,0.5)', 1, 'rgba(255,90,40,0)']); X.beginPath(); X.moveTo(cos(an - wd) * 12, sin(an - wd) * 12); X.lineTo(cos(an) * ln, sin(an) * ln); X.lineTo(cos(an + wd) * 12, sin(an + wd) * 12); X.fill(); }
  X.fillStyle = wHdRg(X, 0, 0, 11, 26, [0, 'rgba(255,210,150,0.95)', 0.2, 'rgba(255,120,50,0.6)', 1, 'rgba(255,70,30,0)']); X.beginPath(); X.arc(0, 0, 26, 0, TAU); X.fill(); X.globalCompositeOperation = 'source-over';
  X.fillStyle = '#050104'; X.beginPath(); X.arc(0, 0, 12, 0, TAU); X.fill(); X.strokeStyle = '#ffe2b0'; X.lineWidth = 0.8; X.beginPath(); X.arc(0, 0, 12.3, 0, TAU); X.stroke(); X.strokeStyle = 'rgba(255,140,60,0.7)'; X.lineWidth = 1.6; X.beginPath(); X.arc(0, 0, 13.6, 0, TAU); X.stroke(); X.restore();
  X.fillStyle = wHdLg(X, 0, 0, 0, 90, [0, 'rgba(3,1,4,0.7)', 1, 'rgba(3,1,4,0)']); X.fillRect(0, 0, W, 90);
  return { c }; }
/* the city beyond the broken wall: spires and gables black against the fires in its streets */
function wCaCity() { const w = 640; return wHdPlane(w, 40, 218, 0.1, 0, X => { const B = new Path2D(), lit = new Path2D(); let x = 0, k = 0;
    X.fillStyle = wHdLg(X, 0, 150, 0, 218, [0, 'rgba(255,90,40,0)', 0.6, 'rgba(255,100,40,0.35)', 1, 'rgba(255,150,70,0.6)']); X.fillRect(0, 150, w, 68);
    while (x < w - 12) { const bw = 16 + hash(k, 871) * 30, kind = k % 4, top = 150 + hash(k, 872) * 30;
      if (kind === 1) { const hh = 46 + hash(k, 873) * 50, tw = 9 + hash(k, 874) * 5; B.rect(x, top - 8, tw, 90); B.moveTo(x - 1.6, top - 8); B.lineTo(x + tw / 2, top - 8 - hh); B.lineTo(x + tw + 1.6, top - 8); B.closePath(); for (const q of [-1.6, tw - 0.4]) { B.moveTo(x + q, top - 8); B.lineTo(x + q + 1, top - 19); B.lineTo(x + q + 2, top - 8); B.closePath(); } lit.moveTo(x + tw / 2, top - 8 - hh); lit.lineTo(x + tw + 1.6, top - 8); lit.lineTo(x + tw + 0.6, top - 8); lit.lineTo(x + tw / 2 + 0.3, top - 8 - hh + 4); lit.closePath(); lit.rect(x + tw - 0.7, top - 8, 0.7, 60); x += tw + 3; }
      else { B.moveTo(x, 218); B.lineTo(x, top + 10); B.lineTo(x + bw / 2, top - 4 - (kind === 3 ? 10 : 0)); B.lineTo(x + bw, top + 10); B.lineTo(x + bw, 218); B.closePath(); if (kind === 2) B.rect(x + bw * 0.6, top - 6, 3, 12); lit.moveTo(x + bw / 2, top - 4 - (kind === 3 ? 10 : 0)); lit.lineTo(x + bw, top + 10); lit.lineTo(x + bw - 1, top + 10); lit.lineTo(x + bw / 2, top - 2.6 - (kind === 3 ? 10 : 0)); lit.closePath(); x += bw + 1; } k++; }
    X.fillStyle = wHdLg(X, 0, 60, 0, 218, [0, '#0a0206', 0.6, '#16050b', 1, '#4a0e14']); X.fill(B); X.fillStyle = 'rgba(255,130,60,0.55)'; X.fill(lit);
    for (let q = 0; q < 46; q++) { const wx = hash(q, 875) * w, wy = 162 + hash(q, 876) * 40; X.fillStyle = hash(q, 877) < 0.3 ? '#ffd080' : '#ff7a30'; X.fillRect(wx, wy, 0.8, 1.6); }
    for (let q = 0; q < 6; q++) { const fx = hash(q, 878) * w, fy = 200 + hash(q, 879) * 12; X.fillStyle = wHdRg(X, fx, fy, 1, 30, [0, 'rgba(255,190,90,0.8)', 0.3, 'rgba(255,110,40,0.4)', 1, 'rgba(255,80,30,0)']); X.fillRect(fx - 30, fy - 30, 60, 60); }
    X.fillStyle = wHdLg(X, 0, 170, 0, 218, [0, 'rgba(' + WCAC.hz + ',0)', 1, 'rgba(' + WCAC.hz + ',0.5)']); X.fillRect(0, 170, w, 48); }); }

/* ---------- the nave wall ---------- */
function wCaWall(X, xa, xb) { const wl = wHdM(MWALL), P = wCaPath(xa, xb), a = max(0, floor(xa) - 3), b = min(L, Math.ceil(xb) + 3), east = clamp((xa + 128 - 500) / 1300, 0, 1);
  X.fillStyle = wHdLg(X, 0, -VY, 0, GY, [0, wl(1), 0.3, wl(2), 0.72, wMix(wl(2), wl(3), 0.7), 1, wMix(wl(3), wl(4), 0.4)]); X.fill(P); X.save(); X.clip(P);
  const J = new Path2D(), A2 = new Path2D();
  for (let rw = -7; rw < 18; rw++) { const ox = (((rw % 2) + 2) % 2) * 14 + floor(hash(rw, 1) * 8), y = rw * 12; J.moveTo(a, y); J.lineTo(b, y); A2.moveTo(a, y + 0.9); A2.lineTo(b, y + 0.9);
    for (let c = floor((a + ox) / 28) - 1; c * 28 - ox < b; c++) { const h0 = hash(rw * 7 + 1, c + 13), x0 = c * 28 - ox; J.moveTo(x0, y); J.lineTo(x0, y + 12); if (h0 > 0.2 && h0 < 0.8) continue; X.fillStyle = h0 <= 0.2 ? wHdA(wl(0), 0.5) : wHdA(wl(4), 0.42); const B = new Path2D(); wHdRR(B, x0 + 0.6, y + 0.6, 26.8, 10.8, 1); X.fill(B);
      if (h0 < 0.035) { X.fillStyle = '#040105'; const Hh = new Path2D(); wHdRR(Hh, x0 + 2, y + 1.6, 24, 9, 1.4); X.fill(Hh); X.fillStyle = wHdA(wl(5), 0.7); X.fillRect(x0 + 3, y + 10, 22, 0.7); }
      else if (h0 > 0.97) { X.strokeStyle = wHdA(wl(0), 0.9); X.lineWidth = 0.5; X.beginPath(); X.moveTo(x0 + 9, y + 0.5); X.lineTo(x0 + 12, y + 5); X.lineTo(x0 + 10.6, y + 7); X.lineTo(x0 + 14, y + 11.6); X.stroke(); } } }
  X.strokeStyle = wHdA(wl(0), 0.85); X.lineWidth = 0.6; X.stroke(J); X.strokeStyle = wHdA(wl(5), 0.22); X.lineWidth = 0.45; X.stroke(A2);
  /* soot that has run down from the vault; the warmth of the fire low on the wall, stronger toward the tower */
  for (let k = floor(a / 9) - 1; k * 9 < b; k++) { const h0 = hash(k, 881); if (h0 > 0.3) continue; const sx = k * 9 + hash(k, 882) * 8, ln = 30 + hash(k, 883) * 90; X.fillStyle = wHdLg(X, 0, 31, 0, 31 + ln, [0, 'rgba(3,1,4,0.5)', 1, 'rgba(3,1,4,0)']); X.fillRect(sx, 31, 1.5 + h0 * 12, ln); }
  X.fillStyle = wHdLg(X, 0, GY - 90, 0, GY + 2, [0, 'rgba(' + WCAC.w + ',0)', 1, 'rgba(' + WCAC.w + ',' + (0.05 + 0.13 * east).toFixed(3) + ')']); X.fillRect(a, GY - 90, b - a, 92);
  X.restore(); }
/* the blind arcade of the triforium and its cornice */
function wCaTrif(X, xa, xb) { const st = wHdM(MSTONE), wl = wHdM(MWALL), P = wCaPath(xa, xb), a = floor(xa / 16) * 16 - 16, b = xb + 16, D = new Path2D(), Fr = new Path2D(), Co = new Path2D(), C2 = new Path2D(); X.save(); X.clip(P);
  X.fillStyle = wHdLg(X, 0, 0, 0, 27, [0, wl(1), 1, wl(2)]); X.fillRect(a, 0, b - a, 27);
  for (let x = a; x < b; x += 16) { const c = x + 8; for (const [Q, hw, ty] of [[D, 4.4, 8], [Fr, 5.8, 5.6]]) { Q.moveTo(c - hw, 24.8); Q.lineTo(c - hw, ty + 8); Q.quadraticCurveTo(c - hw * 0.9, ty + 3, c, ty); Q.quadraticCurveTo(c + hw * 0.9, ty + 3, c + hw, ty + 8); Q.lineTo(c + hw, 24.8); Q.closePath(); } wHdRR(Co, c + 6.9, 3.6, 2.2, 21.4, 0.5); }
  wHdToonR(X, Fr, st(2), st(4), st(1), 0.5, 0.7, 0); X.fillStyle = wHdLg(X, 0, 8, 0, 25, [0, '#040105', 0.7, wl(0), 1, wMix(wl(1), WCAC.t, 0.35)]); X.fill(D); wHdToonR(X, Co, st(3), st(5), st(1), 0.4, 0.6, 0);
  C2.rect(a, 26.6, b - a, 3.8); wHdToonR(X, C2, st(3), st(5), st(1), 0.5, 0.9, 0); X.fillStyle = wHdA(st(0), 0.6); for (let x = a; x < b; x += 4) X.fillRect(x + 2, 28.6, 2, 1.8); X.fillStyle = WCAC.ink; X.fillRect(a, 30.2, b - a, 0.6);
  X.fillStyle = wHdLg(X, 0, 30.8, 0, 40, [0, 'rgba(0,0,0,0.5)', 1, 'rgba(0,0,0,0)']); X.fillRect(a, 30.8, b - a, 9.2); X.restore(); }
/* one bay of the clerestory: the wall arch of the vault from capital to capital, the ribs going up into the dark, three lancets */
function wCaBay(X, bx) { const st = wHdM(MSTONE), wl = wHdM(MWALL), P = wCaPath(bx - 106, bx + 106), ln = a => -72 + (a / 105) ** 2 * 40, R0 = new Path2D(), V = new Path2D(), A = new Path2D(); X.save(); X.clip(P); R0.rect(bx - 105, -VY - 4, 210, VY + 4.4); X.clip(R0);
  X.fillStyle = wHdLg(X, 0, -72, 0, -3, [0, 'rgba(3,1,4,0.62)', 1, 'rgba(3,1,4,0.1)']); X.fillRect(bx - 105, -VY, 210, VY);
  V.moveTo(bx - 105, -VY - 4); for (let q = -105; q <= 105; q += 5) V.lineTo(bx + q, ln(abs(q))); V.lineTo(bx + 105, -VY - 4); V.closePath(); X.fillStyle = wHdLg(X, 0, -VY, 0, -30, [0, '#030104', 1, wl(1)]); X.fill(V);
  for (const sg of [-1, 1]) for (const [a1, y1, w] of [[58, -112, 2.4], [30, -92, 1.8]]) for (const [dy, col, lw] of [[0.8, WCAC.ink, w + 1.1], [0, st(sg > 0 ? 2 : 3), w], [0.6, wHdA(st(5), 0.45), 0.5]]) { X.strokeStyle = col; X.lineWidth = lw; X.beginPath(); X.moveTo(bx + sg * 105, -32 + dy); X.lineTo(bx + sg * a1, y1 + dy); X.stroke(); }
  for (let q = -105; q <= 105; q += 3) { const x = bx + q, y = ln(abs(q)); if (q === -105) A.moveTo(x, y); else A.lineTo(x, y); } X.strokeStyle = WCAC.ink; X.lineWidth = 5.2; X.stroke(A); X.strokeStyle = st(2); X.lineWidth = 3.8; X.stroke(A); X.save(); X.translate(0, 1.1); X.strokeStyle = wMix(st(4), WCAC.rim, 0.25); X.lineWidth = 1; X.stroke(A); X.restore();
  /* the lancets: red quarries in lead, an eye of gold glass in the tall one */
  const lan = (cx, hw, spr, big) => { const Fr = wCaArch(new Path2D(), cx, hw + 2.8, spr, -6.2), G = wCaArch(new Path2D(), cx, hw, spr, -7); wHdToonR(X, Fr, st(2), st(4), st(1), 0.6, 0.8, 1); X.fillStyle = wHdLg(X, 0, spr - hw * 1.7, 0, -7, [0, WCAC.g[1], 0.5, WCAC.g[2], 1, WCAC.g[3]]); X.fill(G); X.save(); X.clip(G);
    X.strokeStyle = 'rgba(30,4,10,0.75)'; X.lineWidth = 0.5; X.beginPath(); for (let d = -66; d <= 66; d += 5) { X.moveTo(cx + d, -7); X.lineTo(cx + d - 60, -67); X.moveTo(cx + d, -7); X.lineTo(cx + d + 60, -67); } X.stroke();
    if (big) { X.fillStyle = wHdRg(X, cx, -42, 0, 5, [0, WCAC.g[6], 0.5, WCAC.g[5], 1, WCAC.g[4]]); X.beginPath(); X.arc(cx, -42, 5, 0, 6.2832); X.fill(); X.strokeStyle = st(3); X.lineWidth = 1.1; X.beginPath(); X.arc(cx, -42, 5.6, 0, 6.2832); X.stroke(); X.fillStyle = WCAC.g[0]; X.beginPath(); X.arc(cx, -42, 1.7, 0, 6.2832); X.fill(); X.fillStyle = st(3); X.fillRect(cx - 0.5, -36, 1, 29); }
    X.strokeStyle = 'rgba(0,0,0,0.45)'; X.lineWidth = 2; X.stroke(G); X.restore(); if (big) { X.globalCompositeOperation = 'lighter'; X.fillStyle = wHdRg(X, cx, -42, 1, 17, [0, 'rgba(' + WCAC.w + ',0.4)', 1, 'rgba(' + WCAC.w + ',0)']); X.fillRect(cx - 17, -59, 34, 34); X.globalCompositeOperation = 'source-over'; } };
  lan(bx, 12, -36, 1); lan(bx - 34, 5, -26, 0); lan(bx + 34, 5, -26, 0);
  const Sl = new Path2D(), Sb = new Path2D(); wHdRR(Sl, bx - 20, -6.4, 40, 3.2, 0.6); Sb.rect(bx - 105, -3.4, 210, 3.8); wHdToonR(X, Sb, st(3), st(5), st(1), 0.5, 0.9, 0); wHdToonR(X, Sl, st(3), st(5), st(1), 0.4, 0.6, 1); X.fillStyle = WCAC.ink; X.fillRect(bx - 105, 0.2, 210, 0.5);
  for (const sg of [-1, 1]) { const C = new Path2D(); C.moveTo(bx + sg * 105, -37); C.lineTo(bx + sg * 92, -37); C.lineTo(bx + sg * 92, -31); C.lineTo(bx + sg * 104.4, -22); C.lineTo(bx + sg * 105, -22); C.closePath(); wHdToonR(X, C, st(3), st(5), st(1), 0.5, 0.8, 1); }
  X.restore(); }
/* panes knocked out: the night behind, the lead bent round the gap */
function wCaHoles(X, wx, k, y0, y1, hw) { for (let q = 0; q < 4; q++) { const hx = wx + (hash(k, 780 + q) - 0.5) * hw * 1.5, hy = y0 + hash(k, 790 + q) * (y1 - y0), r = 3 + hash(k, 800 + q) * 5, Hh = new Path2D(); for (let j = 0; j < 7; j++) { const an = j / 7 * 6.2832, rr = r * (0.55 + 0.8 * hash(q * 9 + j, k + 810)), px = hx + cos(an) * rr, py = hy + sin(an) * rr * 1.3; if (j) Hh.lineTo(px, py); else Hh.moveTo(px, py); } Hh.closePath(); X.fillStyle = '#09020a'; X.fill(Hh); X.strokeStyle = 'rgba(255,200,120,0.55)'; X.lineWidth = 0.4; X.stroke(Hh); } }
/* a tall window of two lights: mourners under haloes on a ground of red quarries, the eye in the head */
function wCaWin(X, wx, k) { const st = wHdM(MSTONE), SP = 74, BS = 172, Fr = wCaArch(new Path2D(), wx, 26.4, SP, BS + 3), G = wCaArch(new Path2D(), wx, 21.6, SP, BS), P = wCaPath(wx - 96, wx + 96); X.save(); X.clip(P);
  X.fillStyle = wHdRg(X, wx, 118, 20, 94, [0, 'rgba(255,90,40,0.28)', 0.5, 'rgba(210,48,42,0.13)', 1, 'rgba(210,48,42,0)']); X.fillRect(wx - 94, 24, 188, 170);
  wHdToonR(X, Fr, st(3), st(5), st(1), 0.8, 1.2, 1);
  X.fillStyle = wHdLg(X, 0, 36, 0, BS, [0, '#b8241e', 0.22, '#e8562a', 0.55, '#c22a22', 1, '#8a141c']); X.fill(G); X.save(); X.clip(G);
  for (let q = 0; q < 90; q++) { const i = floor(hash(q, k + 820) * 16) - 8, j = floor(hash(q, k + 830) * 46), cx = wx + i * 3 + 1.5, cy = 38 + j * 3; if ((i + j) & 1) continue; const h0 = hash(q, k + 835); X.fillStyle = h0 < 0.45 ? 'rgba(255,176,90,0.4)' : h0 < 0.55 ? 'rgba(255,232,180,0.6)' : 'rgba(58,8,18,0.45)'; X.beginPath(); X.moveTo(cx, cy - 3); X.lineTo(cx + 3, cy); X.lineTo(cx, cy + 3); X.lineTo(cx - 3, cy); X.fill(); }
  X.strokeStyle = 'rgba(34,4,10,0.8)'; X.lineWidth = 0.5; X.beginPath(); for (let c = 0; c <= 200; c += 6) { X.moveTo(wx - 24, 22 + c); X.lineTo(wx + 24, 22 + c - 48); X.moveTo(wx - 24, 22 + c - 48); X.lineTo(wx + 24, 22 + c); } X.stroke();
  for (const sx of [-10.8, 10.8]) for (const top of [86, 134]) { const hx = wx + sx, hy = top + 6, Bd = new Path2D(); X.fillStyle = '#ffc060'; X.beginPath(); X.arc(hx, hy, 4.6, 0, 6.2832); X.fill(); X.strokeStyle = '#7a3010'; X.lineWidth = 0.5; X.stroke(); X.fillStyle = '#4a0a14'; X.beginPath(); X.arc(hx, hy + 0.4, 2.3, 0, 6.2832); X.fill();
    Bd.moveTo(hx - 2.4, hy + 2.4); Bd.quadraticCurveTo(hx, hy + 1.2, hx + 2.4, hy + 2.4); Bd.lineTo(hx + 5.4, top + 34); Bd.lineTo(hx - 5.4, top + 34); Bd.closePath(); X.fillStyle = wHdLg(X, hx - 5, 0, hx + 5, 0, [0, '#3a0812', 0.7, '#5a0c16', 1, '#8a1a1c']); X.fill(Bd); X.strokeStyle = 'rgba(20,2,8,0.8)'; X.lineWidth = 0.5; X.stroke(Bd); X.beginPath(); X.moveTo(hx - 0.4, hy + 5); X.lineTo(hx - 1.4, top + 34); X.moveTo(hx + 1.4, hy + 9); X.lineTo(hx + 2.4, top + 34); X.stroke(); }
  /* the eye */
  for (let q = 0; q < 8; q++) { X.fillStyle = q & 1 ? '#a01a20' : '#f0902c'; X.beginPath(); X.moveTo(wx, 68); X.arc(wx, 68, 9.4, q * PI / 4, (q + 1) * PI / 4); X.fill(); } X.fillStyle = wHdRg(X, wx, 68, 0, 5.8, [0, '#fff4d8', 0.6, '#ffc060', 1, '#f0902c']); X.beginPath(); X.arc(wx, 68, 5.8, 0, 6.2832); X.fill(); X.fillStyle = '#3a0812'; X.beginPath(); X.arc(wx, 68, 2.8, 0, 6.2832); X.fill(); X.fillStyle = '#ffe8b4'; X.fillRect(wx + 0.6, 66.4, 0.9, 0.9);
  if (hash(k, 77) < 0.45) wCaHoles(X, wx, k, 90, 165, 21);
  /* the tracery: the ring of the eye, the heads of the two lights, mullion and transom */
  const Tr = new Path2D(); Tr.rect(wx - 1.3, 80, 2.6, 92); Tr.rect(wx - 21.6, 124.8, 43.2, 2.6); X.strokeStyle = WCAC.ink; X.lineWidth = 3; X.beginPath(); X.arc(wx, 68, 10.4, 0, 6.2832); X.stroke(); X.strokeStyle = st(3); X.lineWidth = 2; X.stroke(); X.strokeStyle = wHdA(st(5), 0.7); X.lineWidth = 0.5; X.beginPath(); X.arc(wx, 68, 11, -1.2, 0.9); X.stroke();
  for (const sx of [-10.8, 10.8]) { const Hd = new Path2D(); Hd.moveTo(wx + sx - 10.4, 86); Hd.arc(wx + sx + 10.4, 86, 20.8, PI, PI * 4 / 3); Hd.arc(wx + sx - 10.4, 86, 20.8, PI * 5 / 3, PI * 2); X.strokeStyle = WCAC.ink; X.lineWidth = 2.4; X.stroke(Hd); X.strokeStyle = st(3); X.lineWidth = 1.5; X.stroke(Hd); }
  wHdToonR(X, Tr, st(3), st(5), st(1), 0.4, 0.6, 1); X.strokeStyle = 'rgba(0,0,0,0.4)'; X.lineWidth = 2.4; X.stroke(G); X.restore();
  X.globalCompositeOperation = 'lighter'; X.fillStyle = wHdRg(X, wx, 68, 2, 30, [0, 'rgba(255,150,60,0.4)', 1, 'rgba(255,90,40,0)']); X.fillRect(wx - 30, 38, 60, 60); X.globalCompositeOperation = 'source-over';
  const Sl = new Path2D(); wHdRR(Sl, wx - 31, 177, 62, 5.8, 0.8); X.fillStyle = wHdLg(X, 0, 182.8, 0, 190, [0, 'rgba(0,0,0,0.5)', 1, 'rgba(0,0,0,0)']); X.fillRect(wx - 29, 182.8, 58, 7.2); wHdToonR(X, Sl, st(3), st(5), st(1), 0.7, 1, 1); X.restore(); }
/* a rose: eight spokes round a hub of gold glass, petals in the rim */
function wCaRoseWin(X, wx, k) { const st = wHdM(MSTONE), cy = 98, TAU = 6.2832, P = wCaPath(wx - 100, wx + 100), G = new Path2D(), Rm = new Path2D(); X.save(); X.clip(P);
  X.fillStyle = wHdRg(X, wx, cy, 30, 100, [0, 'rgba(255,100,40,0.3)', 0.5, 'rgba(210,48,42,0.13)', 1, 'rgba(210,48,42,0)']); X.fillRect(wx - 100, cy - 100, 200, 200);
  Rm.arc(wx, cy, 40.4, 0, TAU); wHdToonR(X, Rm, st(3), st(5), st(1), 0.9, 1.3, 1); G.arc(wx, cy, 35, 0, TAU); X.fillStyle = wHdRg(X, wx, cy, 6, 35, [0, '#ffc060', 0.3, '#f0702c', 0.62, '#c22a22', 1, '#7a1018']); X.fill(G); X.save(); X.clip(G);
  for (let q = 0; q < 16; q++) { const an = (q + 0.5) * TAU / 16; X.fillStyle = q & 1 ? 'rgba(255,190,100,0.35)' : 'rgba(58,8,18,0.4)'; X.beginPath(); X.moveTo(wx + cos(an - 0.14) * 12, cy + sin(an - 0.14) * 12); X.lineTo(wx + cos(an) * 22, cy + sin(an) * 22); X.lineTo(wx + cos(an + 0.14) * 12, cy + sin(an + 0.14) * 12); X.fill(); }
  for (let q = 0; q < 8; q++) { const an = (q + 0.5) * TAU / 8, px = wx + cos(an) * 29.4, py = cy + sin(an) * 29.4; X.fillStyle = wHdRg(X, px, py, 0, 4, [0, '#ffe8b4', 1, '#f0902c']); X.beginPath(); X.arc(px, py, 3.6, 0, TAU); X.fill(); X.strokeStyle = 'rgba(34,4,10,0.8)'; X.lineWidth = 0.5; X.stroke(); }
  X.strokeStyle = 'rgba(34,4,10,0.7)'; X.lineWidth = 0.5; X.beginPath(); for (const r of [15, 19, 27, 32]) { X.moveTo(wx + r, cy); X.arc(wx, cy, r, 0, TAU); } X.stroke();
  if (hash(k, 77) < 0.45) wCaHoles(X, wx, k, cy - 24, cy + 26, 30);
  const Sp = new Path2D(); for (let q = 0; q < 8; q++) { const an = q * TAU / 8; wPlBar(Sp, wx + cos(an) * 10, cy + sin(an) * 10, wx + cos(an) * 35.4, cy + sin(an) * 35.4, 1.7); } X.fillStyle = WCAC.ink; X.save(); X.translate(0.5, 0.5); X.fill(Sp); X.restore(); X.fillStyle = st(3); X.fill(Sp);
  for (const [r, w] of [[23, 1.6], [10.6, 2.2]]) { X.strokeStyle = WCAC.ink; X.lineWidth = w + 1; X.beginPath(); X.arc(wx, cy, r, 0, TAU); X.stroke(); X.strokeStyle = st(3); X.lineWidth = w; X.stroke(); X.strokeStyle = wHdA(st(5), 0.7); X.lineWidth = 0.5; X.beginPath(); X.arc(wx, cy, r + w * 0.3, -1.2, 0.9); X.stroke(); }
  X.fillStyle = '#a01a20'; X.beginPath(); X.arc(wx, cy, 9.4, 0, TAU); X.fill(); X.fillStyle = wHdRg(X, wx, cy, 0, 7, [0, '#fff4d8', 0.6, '#ffc060', 1, '#f0902c']); X.beginPath(); X.arc(wx, cy, 7, 0, TAU); X.fill(); X.fillStyle = '#3a0812'; X.beginPath(); X.arc(wx, cy, 3.6, 0, TAU); X.fill(); X.fillStyle = '#ffe8b4'; X.fillRect(wx + 0.8, cy - 2, 1.1, 1.1);
  X.strokeStyle = 'rgba(0,0,0,0.4)'; X.lineWidth = 2.6; X.stroke(G); X.restore();
  X.globalCompositeOperation = 'lighter'; X.fillStyle = wHdRg(X, wx, cy, 2, 34, [0, 'rgba(255,150,60,0.36)', 1, 'rgba(255,90,40,0)']); X.fillRect(wx - 34, cy - 34, 68, 68); X.globalCompositeOperation = 'source-over'; X.restore(); }
/* a pier of the arcade: drums, a leafed capital, a stepped base; a faded banner of the house hangs on most */
function wCaPier(X, px) { const st = wHdM(MSTONE), P = wCaPath(px - 24, px + 24), S = new Path2D(), C = new Path2D(), B = new Path2D(); X.save(); X.clip(P);
  X.fillStyle = wHdLg(X, px - 22, 0, px - 10, 0, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.42)']); X.fillRect(px - 22, -VY, 12, GY + VY);
  S.rect(px - 10, -VY - 4, 20, GY + VY + 5); X.strokeStyle = WCAC.ink; X.lineWidth = 1.3; X.stroke(S); X.fillStyle = wHdLg(X, px - 10, 0, px + 10, 0, [0, st(1), 0.25, st(2), 0.6, st(3), 0.86, st(4), 0.95, wMix(st(5), WCAC.rim, 0.35), 1, st(3)]); X.fill(S);
  X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.6; X.beginPath(); for (let y = -76; y < GY; y += 38) { X.moveTo(px - 10, y); X.lineTo(px + 10, y); } X.stroke(); X.strokeStyle = wHdA(st(5), 0.35); X.lineWidth = 0.5; X.beginPath(); for (let y = -76; y < GY; y += 38) { X.moveTo(px - 10, y + 0.9); X.lineTo(px + 10, y + 0.9); } X.stroke();
  X.fillStyle = wHdLg(X, 0, -VY, 0, 70, [0, 'rgba(3,1,4,0.62)', 1, 'rgba(3,1,4,0)']); X.fillRect(px - 10, -VY, 20, 146);
  C.moveTo(px - 15.5, 44.4); C.lineTo(px + 15.5, 44.4); C.lineTo(px + 15.5, 48.4); C.lineTo(px + 14.4, 50); C.quadraticCurveTo(px + 13, 56, px + 10.6, 58.2); C.lineTo(px - 10.6, 58.2); C.quadraticCurveTo(px - 13, 56, px - 14.4, 50); C.lineTo(px - 15.5, 48.4); C.closePath();
  X.fillStyle = wHdLg(X, 0, 58, 0, 68, [0, 'rgba(0,0,0,0.5)', 1, 'rgba(0,0,0,0)']); X.fillRect(px - 10, 58, 20, 10); wHdToonR(X, C, st(3), wMix(st(5), WCAC.rim, 0.3), st(1), 0.7, 1, 1); X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.5; X.beginPath(); X.moveTo(px - 15.5, 48.4); X.lineTo(px + 15.5, 48.4); for (let q = -10; q <= 10; q += 5) { X.moveTo(px + q, 57.6); X.quadraticCurveTo(px + q * 1.2, 53, px + q * 1.34 - 1.4, 50.4); } X.stroke();
  wHdRR(B, px - 12, 196.4, 24, 9, 0.8); wHdRR(B, px - 14.4, 204.6, 28.8, 9.8, 0.8); wHdToonR(X, B, st(3), st(5), st(1), 0.7, 1, 1);
  if (WCAC.ban && hash(px, 840) < 0.8) { const Bn = new Path2D(), Rd = new Path2D(), ir = wHdM(MIRON); Bn.moveTo(px - 5, 70); Bn.lineTo(px + 5, 70); Bn.lineTo(px + 5, 117); Bn.lineTo(px + 2.4, 112); Bn.lineTo(px, 122); Bn.lineTo(px - 2.6, 113); Bn.lineTo(px - 5, 119); Bn.closePath(); wHdToonR(X, Bn, WCT[MBLO + 2], WCT[MBLO + 4], WCT[MBLO + 1], 0.6, 0.8, 1); X.fillStyle = WCT[MGOLDM + 4]; X.beginPath(); X.moveTo(px, 84); X.lineTo(px + 3, 89); X.lineTo(px, 94); X.lineTo(px - 3, 89); X.fill(); X.fillStyle = WCT[MGOLDM + 2]; X.fillRect(px - 5, 106, 10, 0.8); wHdRR(Rd, px - 6.6, 68.6, 13.2, 1.8, 0.6); wHdToonR(X, Rd, ir(3), ir(5), ir(1), 0.3, 0.5, 1); }
  X.restore(); }
/* the dado: a string course, sunk panels, the skirting */
function wCaDado(X, xa, xb) { const st = wHdM(MSTONE), wl = wHdM(MWALL), P = wCaPath(xa, xb), a = floor((xa + 7) / 30) * 30 - 37, b = xb + 30, S = new Path2D(); X.save(); X.clip(P);
  X.fillStyle = wHdLg(X, 0, 189, 0, GY, [0, wl(2), 1, wMix(wl(3), wl(4), 0.5)]); X.fillRect(a, 189, b - a, GY - 187);
  for (let x = a; x < b; x += 30) { X.fillStyle = wHdLg(X, 0, 194, 0, 207, [0, wl(0), 1, wl(1)]); X.fillRect(x + 4, 194, 22, 13.4); X.fillStyle = wHdA(wl(5), 0.8); X.fillRect(x + 4, 207, 22.6, 0.7); X.fillRect(x + 26, 194, 0.7, 13.6); X.fillStyle = 'rgba(0,0,0,0.5)'; X.fillRect(x + 4, 194, 22, 1.2); X.fillRect(x + 4, 194, 1, 13); }
  X.fillStyle = wl(4); X.fillRect(a, 210, b - a, 5); X.fillStyle = wHdA(wl(5), 0.9); X.fillRect(a, 210, b - a, 0.7); S.rect(a, 186, b - a, 3.8); wHdToonR(X, S, st(3), st(5), st(1), 0.5, 0.9, 0); X.fillStyle = WCAC.ink; X.fillRect(a, 189.6, b - a, 0.6); X.restore(); }
/* where the wall is torn down: the lit faces look to the tower, the tops are bright with the fire, the western faces dark */
function wCaRuin(X, xa, xb) { const a = max(1, floor(xa)), b = min(L - 1, Math.ceil(xb)), wl = wHdM(MWALL); for (let x = a; x < b; x++) { const t = wCaTop(x), tn = wCaTop(x + 1), tp = wCaTop(x - 1); if (t > -70) { X.fillStyle = wMix(wl(5), WCAC.rim, 0.45); X.fillRect(x, t, 1.02, 0.9); } if (tn > t) { X.fillStyle = WCAC.rim; X.fillRect(x + 0.2, t, 0.8, min(tn, GY) - t); X.fillStyle = 'rgba(255,150,70,0.18)'; X.fillRect(x - 3, t, 3.2, min(tn, GY) - t); } if (tp > t) { X.fillStyle = 'rgba(0,0,0,0.42)'; X.fillRect(x, t, 2.2, min(tp, GY) - t); } } }
/* the floor in section: the lit lip of the flags, a kerb, the relieving arches of the undercroft, footings going down into the dark */
function wCaGround(X, xa, xb) { const st = wHdM(MSTONE), wl = wHdM(MWALL), B = H - VY + 2, x0 = xa - 2, x1 = xb + 2;
  X.fillStyle = wHdLg(X, 0, GY + 8, 0, B, [0, wl(3), 0.3, wl(2), 0.7, wl(1), 1, wl(0)]); X.fillRect(x0, GY + 8, x1 - x0, B - GY - 8);
  for (let c = floor((x0 + 12) / 24) - 1; c * 24 - 12 < x1; c++) { const cx = c * 24, O = wCaRound(new Path2D(), cx, 9.4, GY + 21, GY + 30), I = wCaRound(new Path2D(), cx, 6.6, GY + 21, GY + 30); wHdToonR(X, O, wl(3), wl(5), wl(1), 0.5, 0.8, 0);
    X.strokeStyle = wHdA(wl(0), 0.8); X.lineWidth = 0.5; X.beginPath(); for (let q = 0; q <= 6; q++) { const an = PI + q * PI / 6; X.moveTo(cx + cos(an) * 6.6, GY + 21 + sin(an) * 6.6); X.lineTo(cx + cos(an) * 9.4, GY + 21 + sin(an) * 9.4); } X.stroke();
    if (hash(c, 851) < 0.2) { X.fillStyle = wl(2); X.fill(I); X.save(); X.clip(I); X.strokeStyle = wHdA(wl(0), 0.8); X.beginPath(); for (let y = GY + 14; y < GY + 30; y += 3.2) { X.moveTo(cx - 7, y); X.lineTo(cx + 7, y); } X.stroke(); X.restore(); } else { X.fillStyle = wHdLg(X, 0, GY + 14, 0, GY + 30, [0, '#030104', 1, wl(0)]); X.fill(I); X.fillStyle = wHdA(wl(4), 0.5); X.fillRect(cx - 6.6, GY + 15, 0.7, 15); } }
  { const S = new Path2D(); S.rect(x0, GY + 30, x1 - x0, 3.4); wHdToonR(X, S, st(2), st(4), st(1), 0.5, 0.8, 0); X.fillStyle = WCAC.ink; X.fillRect(x0, GY + 33.2, x1 - x0, 0.6); X.fillStyle = 'rgba(0,0,0,0.4)'; X.fillRect(x0, GY + 33.8, x1 - x0, 2.6); }
  X.strokeStyle = 'rgba(3,1,4,0.75)'; X.lineWidth = 0.6; X.beginPath(); for (let rw = 0; rw < 4; rw++) { const y = GY + 34 + rw * 10; X.moveTo(x0, y); X.lineTo(x1, y); for (let bx = floor(x0 / 22) * 22 - (rw % 2) * 11; bx < x1; bx += 22) { X.moveTo(bx, y); X.lineTo(bx, y + 10); } } X.stroke();
  for (let rw = 0; rw < 4; rw++) for (let bx = floor(x0 / 22) - 1; bx * 22 < x1; bx++) { const h0 = hash(bx + rw * 17, 853); if (h0 > 0.22) continue; X.fillStyle = wHdA(wl(4), 0.3 - rw * 0.06); X.fillRect(bx * 22 - (rw % 2) * 11 + 0.6, GY + 34.6 + rw * 10, 20.8, 8.8); }
  /* the kerb and the flags */
  { const K = new Path2D(); K.rect(x0, GY + 2.4, x1 - x0, 7); X.fillStyle = wHdLg(X, 0, GY + 2.4, 0, GY + 9.4, [0, st(4), 0.3, st(3), 0.85, st(2), 1, st(1)]); X.fill(K); X.strokeStyle = 'rgba(3,1,4,0.6)'; X.lineWidth = 0.5; X.beginPath(); for (let bx = floor(x0 / 20) * 20; bx < x1; bx += 20) { const jx = bx + (hash(bx, 855) * 6 | 0); X.moveTo(jx, GY + 2.6); X.lineTo(jx, GY + 9.4); } X.stroke(); X.fillStyle = WCAC.ink; X.fillRect(x0, GY + 9.2, x1 - x0, 0.7); X.fillStyle = 'rgba(0,0,0,0.4)'; X.fillRect(x0, GY + 9.9, x1 - x0, 2.6);
    X.fillStyle = wHdLg(X, 0, GY - 0.4, 0, GY + 2.6, [0, wMix(st(5), '#ffc08a', 0.35), 0.4, st(5), 1, st(4)]); X.fillRect(x0, GY - 0.4, x1 - x0, 3); X.fillStyle = 'rgba(3,1,4,0.5)'; for (let bx = floor(x0 / 20) * 20; bx < x1; bx += 20) X.fillRect(bx + (hash(bx, 855) * 6 | 0) - 0.25, GY - 0.2, 0.5, 2.6); } }

/* ---------- the things in the nave ---------- */
/* the great bell of Askfall, fallen and split, its yoke under it */
function wCaBell(X) { const gm = wHdM(MGOLDM), ir = wHdM(MIRON), wd = wHdM(MWOOD), cx = 746, hw = y => y < 6 ? 8 + y * 1.3 : y < 34 ? 16 + (y - 6) * 0.16 : 20.5 + (y - 34) ** 1.5 * 0.2, P = new Path2D(), Y = new Path2D();
  X.fillStyle = 'rgba(0,0,0,0.4)'; X.beginPath(); X.ellipse(cx - 4, GY + 0.4, 36, 2, 0, 0, 6.2832); X.fill(); wPlBar(Y, cx - 36, GY - 2.6, cx + 31, GY - 3.6, 4.6); wHdToonR(X, Y, wd(2), wd(4), wd(1), 0.5, 0.8, 1);
  X.save(); X.translate(cx, GY - 1.4); X.rotate(-0.09); X.translate(0, -47.6);
  for (const dx of [-7, -1, 5]) { const Lp = new Path2D(); wHdRR(Lp, dx, -6.4, 3, 7, 0.8); wHdToonR(X, Lp, ir(3), ir(5), ir(1), 0.3, 0.5, 1); } { const Br = new Path2D(); wHdRR(Br, -9.4, -8.4, 19, 2.6, 0.7); wHdToonR(X, Br, ir(3), ir(5), ir(1), 0.4, 0.5, 1); }
  P.moveTo(-hw(0), 0); for (let y = 1; y <= 46; y++) P.lineTo(-hw(y), y); P.lineTo(-hw(46) - 0.6, 47.6); P.lineTo(hw(46) + 0.6, 47.6); for (let y = 46; y >= 0; y--) P.lineTo(hw(y), y); P.closePath();
  X.strokeStyle = WCAC.ink; X.lineWidth = 1.5; X.lineJoin = 'round'; X.stroke(P); X.fillStyle = wHdLg(X, -29, 0, 29, 0, [0, gm(1), 0.2, gm(2), 0.5, gm(3), 0.72, gm(4), 0.8, gm(5), 0.88, gm(4), 1, gm(2)]); X.fill(P); X.save(); X.clip(P);
  X.fillStyle = wHdLg(X, 0, 0, 0, 48, [0, 'rgba(255,240,200,0.16)', 0.4, 'rgba(0,0,0,0)', 1, 'rgba(20,6,4,0.5)']); X.fillRect(-30, 0, 60, 48);
  for (const y of [8, 31, 41]) { X.fillStyle = wHdA(gm(0), 0.75); X.fillRect(-30, y, 60, 1); X.fillStyle = wHdA(gm(5), 0.5); X.fillRect(-30, y + 1, 60, 0.6); }
  X.fillStyle = wHdA(gm(1), 0.8); for (let q = -13; q <= 13; q += 3.2) X.fillRect(q, 34.4, 1.7, 4.6 - (abs(q) % 2));
  X.strokeStyle = '#090306'; X.lineWidth = 1.6; X.lineJoin = 'miter'; X.beginPath(); X.moveTo(-3, 47.6); X.lineTo(-5, 39); X.lineTo(-2, 33); X.lineTo(-6, 25); X.lineTo(-4.4, 17); X.stroke(); X.strokeStyle = wHdA(gm(5), 0.85); X.lineWidth = 0.5; X.beginPath(); X.moveTo(-1.8, 47.6); X.lineTo(-3.8, 39); X.lineTo(-0.8, 33); X.lineTo(-4.8, 25); X.stroke();
  X.fillStyle = wHdA(gm(5), 0.6); X.fillRect(-30, 46.6, 60, 0.8); X.restore(); X.restore(); }
/* a pew: two shaped ends, a seat, a panelled back. mode 0 whole, 1 struck, 2 burnt black with fire still in the cracks */
function wCaPew(X, cx, yb, mode) { const w0 = wHdM(MWOOD), wd = mode === 2 ? t => wMix(w0(t), '#070305', 0.72) : w0, Bk = new Path2D(), St = new Path2D(), tl = mode === 1 ? 0.07 : 0; X.save(); X.translate(cx, yb); X.rotate(tl);
  wHdRR(Bk, -13, -19, 26, 11, 0.6); wHdToonR(X, Bk, wd(2), wd(4), wd(1), 0.5, 0.8, 1); X.fillStyle = wHdA(wd(0), 0.8); for (let q = -9; q <= 5; q += 7) { X.fillRect(q, -16.6, 4.6, 6.6); } X.fillStyle = wHdA(wd(5), 0.5); for (let q = -9; q <= 5; q += 7) X.fillRect(q, -10.2, 4.8, 0.5);
  wHdRR(St, -14, -8.6, 28, 2.6, 0.6); wHdToonR(X, St, wd(3), wd(5), wd(1), 0.5, 0.7, 1); X.fillStyle = 'rgba(0,0,0,0.45)'; X.fillRect(-12, -6, 24, 5.6);
  for (const sg of [-1, 1]) { const E = new Path2D(); E.moveTo(sg * 12.4, 0); E.lineTo(sg * 12.4, -20); E.quadraticCurveTo(sg * 12.6, -23.6, sg * 14.2, -24); E.quadraticCurveTo(sg * 16, -23.6, sg * 16, -20); E.lineTo(sg * 16, 0); E.closePath(); wHdToonR(X, E, wd(3), wd(5), wd(1), 0.5, 0.7, 1); }
  if (mode === 1) { X.strokeStyle = wHdA(w0(0), 0.9); X.lineWidth = 0.6; X.beginPath(); X.moveTo(-4, -19); X.lineTo(-2, -14); X.lineTo(-5, -9); X.stroke(); }
  if (mode === 2) { X.strokeStyle = '#ff8a2a'; X.lineWidth = 0.5; X.beginPath(); X.moveTo(-10, -12); X.lineTo(-6, -11); X.lineTo(-3, -13.4); X.moveTo(3, -16); X.lineTo(7, -14.6); X.moveTo(-12, -7.4); X.lineTo(-2, -7.6); X.stroke(); X.fillStyle = wHdRg(X, -4, -10, 0, 12, [0, 'rgba(255,110,40,0.3)', 1, 'rgba(255,90,30,0)']); X.fillRect(-16, -22, 24, 24); }
  X.restore(); }
/* a doorway to the tower stair: voussoirs, the treads winding round the newel, the glow of the fire coming down */
function wCaDoor(X, ax, dir) { const st = wHdM(MSTONE), O = wCaRound(new Path2D(), ax, 35, GY - 86, GY + 1), I = wCaRound(new Path2D(), ax, 29, GY - 86, GY + 1), Sl = new Path2D(); wHdToonR(X, O, st(3), wMix(st(5), WCAC.rim, 0.3), st(1), 0.8, 1.1, 1);
  X.strokeStyle = wHdA(st(0), 0.8); X.lineWidth = 0.6; X.beginPath(); for (let q = 0; q <= 10; q++) { const an = PI + q * PI / 10; X.moveTo(ax + cos(an) * 29, GY - 86 + sin(an) * 29); X.lineTo(ax + cos(an) * 35, GY - 86 + sin(an) * 35); } for (let y = GY - 76; y < GY; y += 13) { X.moveTo(ax - 35, y); X.lineTo(ax - 29, y); X.moveTo(ax + 29, y); X.lineTo(ax + 35, y); } X.stroke();
  X.fillStyle = '#040105'; X.fill(I); X.save(); X.clip(I); X.fillStyle = wHdLg(X, 0, GY - 116, 0, GY - 30, [0, 'rgba(255,100,40,0.34)', 0.5, 'rgba(200,50,30,0.12)', 1, 'rgba(200,50,30,0)']); X.fillRect(ax - 30, GY - 116, 60, 90);
  for (let k = 0; k < 12; k++) { const e = -26 + ((k * 11) % 52), x0 = dir < 0 ? ax + e : ax - e - 22, y = GY - 9 * k - 3.4; X.fillStyle = st(2); X.fillRect(x0, y, 22, 3); X.fillStyle = wMix(st(4), WCAC.rim, 0.3); X.fillRect(x0, y, 22, 0.8); X.fillStyle = 'rgba(0,0,0,0.5)'; X.fillRect(x0, y + 3, 22, 2.4); }
  X.fillStyle = wHdLg(X, ax - 3, 0, ax + 3, 0, [0, st(1), 0.6, st(3), 1, st(4)]); X.fillRect(ax - 3, GY - 116, 6, 117); X.fillStyle = wHdLg(X, ax - 29, 0, ax - 17, 0, [0, 'rgba(0,0,0,0.6)', 1, 'rgba(0,0,0,0)']); X.fillRect(ax - 29, GY - 116, 12, 117); X.restore();
  wHdRR(Sl, ax - 36, GY - 3.2, 72, 3.6, 0.6); wHdToonR(X, Sl, st(3), st(5), st(1), 0.5, 0.8, 1); }
/* a pier of the tower from y0 down to y1: big ashlar in courses of 11, the inner face catching the fire */
function wCaTPier(X, x0, y0, y1, inner) { const st = wHdM(MSTONE), P = new Path2D(); P.rect(x0, y0, 26, y1 - y0); X.strokeStyle = WCAC.ink; X.lineWidth = 1.4; X.stroke(P); X.fillStyle = inner < 0 ? wHdLg(X, x0, 0, x0 + 26, 0, [0, wMix(st(4), WCAC.rim, 0.3), 0.08, st(3), 0.5, st(2), 1, st(1)]) : wHdLg(X, x0, 0, x0 + 26, 0, [0, st(1), 0.2, st(2), 0.6, st(3), 0.9, st(4), 0.97, wMix(st(5), WCAC.rim, 0.4), 1, st(3)]); X.fill(P); X.save(); X.clip(P);
  const k0 = floor((y0 - GY) / 11) - 1; X.strokeStyle = wHdA(st(0), 0.8); X.lineWidth = 0.6; X.beginPath(); for (let k = k0; GY + k * 11 < y1; k++) { const y = GY + k * 11; X.moveTo(x0, y); X.lineTo(x0 + 26, y); const jx = x0 + (((k % 2) + 2) % 2 ? 9 : 17); X.moveTo(jx, y); X.lineTo(jx, y + 11); if (hash(k, x0 + 3) < 0.25) { X.fillStyle = wHdA(st(hash(k, x0) < 0.5 ? 5 : 0), 0.22); X.fillRect(x0, y, jx - x0, 11); } } X.stroke();
  X.strokeStyle = wHdA(st(5), 0.3); X.lineWidth = 0.45; X.beginPath(); for (let k = k0; GY + k * 11 < y1; k++) { X.moveTo(x0, GY + k * 11 + 0.9); X.lineTo(x0 + 26, GY + k * 11 + 0.9); } X.stroke(); X.restore(); }
/* the foot of the bell tower: the shaft opening upward into the dark, the empty cradle of the bell, its counterweights, the two ropes */
function wCaCradle(X) { const XT = T.tower.x, st = wHdM(MSTONE), wd = wHdM(MWOOD), ir = wHdM(MIRON), wl = wHdM(MWALL), R0 = new Path2D(), Jb = new Path2D(), Lg = new Path2D();
  R0.rect(XT - 60, -VY - 4, 120, 71 + VY + 4); X.fillStyle = wHdLg(X, 0, -VY, 0, 67, [0, '#020103', 0.45, '#070309', 1, wl(1)]); X.fill(R0); X.save(); X.clip(R0);
  X.strokeStyle = 'rgba(40,12,22,0.55)'; X.lineWidth = 0.5; X.beginPath(); for (let rw = 0; rw < 9; rw++) { const y = -40 + rw * 12; X.moveTo(XT - 60, y); X.lineTo(XT + 60, y); for (let bx = XT - 60 + (rw % 2) * 10; bx < XT + 60; bx += 20) { X.moveTo(bx, y); X.lineTo(bx, y + 12); } } X.stroke();
  X.fillStyle = wHdLg(X, XT - 60, 0, XT - 46, 0, [0, 'rgba(0,0,0,0.7)', 1, 'rgba(0,0,0,0)']); X.fillRect(XT - 60, -VY, 14, 150); X.fillStyle = wHdLg(X, XT + 46, 0, XT + 60, 0, [0, 'rgba(255,110,50,0)', 1, 'rgba(255,110,50,0.14)']); X.fillRect(XT + 46, -VY, 14, 150); X.restore();
  /* the cradle: posts, the saltire, two beams strapped with iron, the bare hangers */
  const tim = (P, lt) => wHdToonR(X, P, wd(3), wd(lt ? 5 : 4), wd(1), 0.6, 0.9, 1);
  { const Br = new Path2D(); wPlBar(Br, XT + 34, -22, XT - 34, 0, 2.2); wPlBar(Br, XT - 34, -22, XT + 34, 0, 2.2); wHdToonR(X, Br, wd(2), wd(4), wd(1), 0.4, 0.6, 1); }
  for (const px of [XT - 40, XT + 34]) { const Po = new Path2D(); Po.rect(px, -VY - 4, 6, VY + 8); tim(Po, 1); }
  for (const [y, hh] of [[-30, 7], [2, 8]]) { const Bm = new Path2D(); wHdRR(Bm, XT - 56, y, 112, hh, 0.8); tim(Bm, 1); X.strokeStyle = wHdA(wd(0), 0.6); X.lineWidth = 0.5; X.beginPath(); for (let q = XT - 47; q < XT + 50; q += 23) { X.moveTo(q, y + 3.4); X.lineTo(q + 6, y + 3.6); } X.stroke(); for (const sx of [XT - 41, XT + 33]) wPlBox(X, sx, y - 0.4, 8, hh + 0.8, ir, 0.6); }
  for (const hx of [XT - 5, XT + 3]) { wPlBox(X, hx, 10, 3, 11.4, ir, 0.6); X.fillStyle = '#030104'; X.beginPath(); X.arc(hx + 1.5, 18.4, 0.8, 0, 6.2832); X.fill(); }
  for (const [cx, yc] of [[XT - 27, 30], [XT + 24, 43]]) { wHdChain(X, cx, 10, yc + 4); const Wt = new Path2D(); Wt.moveTo(cx - 3.4, yc + 3); Wt.lineTo(cx + 3.4, yc + 3); Wt.lineTo(cx + 6.6, yc + 5.4); Wt.lineTo(cx + 6.6, yc + 20); Wt.lineTo(cx - 6.6, yc + 20); Wt.lineTo(cx - 6.6, yc + 5.4); Wt.closePath(); wHdToonR(X, Wt, ir(2), ir(5), ir(1), 0.6, 0.9, 1); X.fillStyle = wHdA(ir(0), 0.8); X.fillRect(cx - 6.6, yc + 11, 13.2, 0.9); X.fillStyle = wHdA(ir(5), 0.5); X.fillRect(cx - 6.6, yc + 12, 13.2, 0.5); }
  /* the corbel table and the ledge under the opening */
  { const Bm = new Path2D(); Bm.rect(XT - 60, 67, 120, 3.2); tim(Bm, 1); for (let k = 0; k < 7; k++) { const C = new Path2D(), bx = XT - 54 + k * 18; C.moveTo(bx, 70); C.lineTo(bx + 4.4, 70); C.lineTo(bx + 4.4, 73); C.quadraticCurveTo(bx + 4, 77, bx, 77); C.closePath(); tim(C, 0); } }
  for (const sg of [-1, 1]) Jb.rect(sg < 0 ? XT - 68 : XT + 60, -VY - 4, 8, 81 + VY + 4); wHdToonR(X, Jb, st(3), wMix(st(5), WCAC.rim, 0.3), st(1), 0.7, 1, 1); X.strokeStyle = wHdA(st(0), 0.7); X.lineWidth = 0.55; X.beginPath(); for (let y = -76; y < 77; y += 19) for (const jx of [XT - 68, XT + 60]) { X.moveTo(jx, y); X.lineTo(jx + 8, y); } X.stroke();
  wHdRR(Lg, XT - 70, 77, 140, 9, 0.8); X.fillStyle = wHdLg(X, 0, 86, 0, 96, [0, 'rgba(0,0,0,0.5)', 1, 'rgba(0,0,0,0)']); X.fillRect(XT - 68, 86, 136, 10); wHdToonR(X, Lg, st(3), st(5), st(1), 0.8, 1.1, 1); X.strokeStyle = wHdA(st(0), 0.7); X.beginPath(); for (let q = XT - 53; q < XT + 68; q += 17) { X.moveTo(q, 78.4); X.lineTo(q, 85.6); } X.stroke();
  for (const [rx, ry] of [[XT - 10, 168], [XT + 10, 150]]) { wHdRope(X, rx + 0.5, -VY, ry, 1.5); wPlBox(X, rx - 1.4, 4, 3.8, 5, ir, 0.6); const Hn = new Path2D(); wHdRR(Hn, rx - 1.4, ry, 3.8, 5.6, 0.8); wHdToonR(X, Hn, wd(3), wd(5), wd(1), 0.4, 0.6, 1); } }
function wCaItems() { const I = [], F = WF, D = F.whd, XT = T.tower.x, RF = T.ruinFrom || L, add = (x0, x1, f) => I.push({ x0, x1, f }), full = (x, y) => x >= 2 && x < L - 2 && topEdge[floor(x)] <= y;
  add(0, L, (X, xa, xb) => wCaWall(X, xa, xb)); add(0, L, (X, xa, xb) => wCaTrif(X, xa, xb));
  for (let bx = T.wins[0] - 210; bx < L + 105; bx += 210) add(bx - 106, bx + 106, X => wCaBay(X, bx));
  add(0, L, (X, xa, xb) => wCaDado(X, xa, xb));
  T.wins.forEach((wx, k) => add(wx - 100, wx + 100, X => (wCaRose(k) ? wCaRoseWin : wCaWin)(X, wx, k)));
  for (const px of D.PILS) add(px - 24, px + 24, X => wCaPier(X, px));
  for (const px of D.PILS) for (const sg of [-1, 1]) if (full(px + sg * 26, 44) && hash(px, sg + 3) < 0.7) add(px - 40, px + 40, X => wHdWeb(X, px + sg * 11, 59, sg, 19));
  for (const s of D.slots) { const x = s.x, k = s.kind; if (!full(x, 100)) continue; if (k === 'sconce') add(x - 8, x + 8, X => wHdSconce(X, x)); else if (k === 'niche') add(x - 18, x + 18, X => wHdNiche(X, x, s.n)); else if (k === 'impale') add(x - 14, x + 14, X => wHdImpale(X, x, s.n)); }
  for (const q of F.cand) { const yb = q.y > 180 ? GY : 168; add(q.x - 4, q.x + 4, X => wHdCandle(X, q.x - 0.9, yb, max(1.5, yb - q.y - 1))); }
  add(700, 792, X => wCaBell(X));
  T.wins.forEach((wx, k) => { const px = wx + 58; if (!(k & 1) || px > XT - 300 || D.RES.some(r => px > r[0] - 30 && px < r[1] + 30)) return; add(px - 22, px + 46, X => { wCaPew(X, px, GY, 2); wCaPew(X, px + 26, GY + 0.4, 2); }); });
  for (const [bx] of T.lights) add(bx - 12, bx + 12, X => wHdBrazier(X, bx));
  add(L - 80, L, X => wHdGate(X));
  for (const [px, inner] of [[XT - 260, 1], [XT + 234, -1]]) add(px - 4, px + 30, X => { wCaTPier(X, px, -VY - 4, GY + 1, inner); const st = wHdM(MSTONE), B = new Path2D(); wHdRR(B, px - 2.4, 203, 30.8, 11.6, 0.8); wHdRR(B, px - 1.6, 58, 29.2, 4.4, 0.6); wHdToonR(X, B, st(3), st(5), st(1), 0.7, 1, 1); });
  add(XT - 72, XT + 72, X => wCaCradle(X)); for (const dx of [-172, 172]) add(XT + dx - 38, XT + dx + 38, X => wCaDoor(X, XT + dx, dx));
  add(RF - 8, XT - 250, (X, xa, xb) => wCaRuin(X, max(xa, RF - 8), min(xb, XT - 250)));
  add(0, L, (X, xa, xb) => wCaGround(X, xa, xb)); return I; }

/* ---------- sprites of what hangs and moves in the nave ---------- */
function wCaHang(c) { if (c.kind !== 'chand') return wHdHang(c); const len = c.len; return wHdSpr('cachd' + len, 34, len + 58, X => { const cx = 17, ir = wHdM(MIRON), wx = wHdM(MWAX), y = len + 11, A = new Path2D(), Fn = new Path2D(); wHdChain(X, cx, 0, len);
    for (const dx of [-12, 12, -6, 6]) wPlBar(A, cx, len, cx + dx, y + (abs(dx) < 9 ? 3 : 0), 0.9); wHdToonR(X, A, ir(2), ir(4), ir(1), 0.3, 0.4, 1);
    X.strokeStyle = WCAC.ink; X.lineWidth = 2.6; X.beginPath(); X.ellipse(cx, y + 1, 13, 3.2, 0, 0, 6.2832); X.stroke(); X.strokeStyle = ir(3); X.lineWidth = 1.6; X.stroke(); X.strokeStyle = ir(5); X.lineWidth = 0.5; X.beginPath(); X.ellipse(cx, y + 0.6, 13, 3.2, 0, -0.9, 0.6); X.stroke();
    for (const dx of [-12, -6, 0, 6, 12]) { const yy = y + (abs(dx) < 9 ? 3 : 0), Cu = new Path2D(), Cd = new Path2D(); wHdRR(Cu, cx + dx - 1.8, yy - 0.4, 3.6, 1.6, 0.5); wHdToonR(X, Cu, ir(4), ir(5), ir(2), 0.3, 0.4, 1); wHdRR(Cd, cx + dx - 0.8, yy - 4.4, 1.6, 4.2, 0.4); wHdToonR(X, Cd, wx(4), wx(5), wx(2), 0.3, 0.4, 1); }
    Fn.moveTo(cx - 1.4, y + 4); Fn.lineTo(cx + 1.4, y + 4); Fn.lineTo(cx, y + 9); Fn.closePath(); wHdToonR(X, Fn, ir(3), ir(5), ir(1), 0.3, 0.4, 1); }); }
/* a censer on its chain: a pierced brass bowl, the coals showing through */
function wCaCenser() { return wHdSpr('cacen', 16, 94, X => { const gm = wHdM(MGOLDM), ir = wHdM(MIRON), Bw = new Path2D(), Ld = new Path2D(); wHdChain(X, 8, 0, 71); X.strokeStyle = ir(3); X.lineWidth = 0.6; X.beginPath(); for (const dx of [-3.4, 3.4]) { X.moveTo(8, 70); X.lineTo(8 + dx, 78); } X.stroke();
    Ld.moveTo(4, 79.4); Ld.quadraticCurveTo(4.6, 75.6, 8, 73.6); Ld.quadraticCurveTo(11.4, 75.6, 12, 79.4); Ld.closePath(); wHdToonR(X, Ld, gm(3), gm(5), gm(1), 0.4, 0.6, 1);
    Bw.moveTo(2, 80); Bw.lineTo(14, 80); Bw.quadraticCurveTo(14, 87, 9.6, 88); Bw.lineTo(9.6, 89.6); Bw.lineTo(10.6, 91); Bw.lineTo(5.4, 91); Bw.lineTo(6.4, 89.6); Bw.lineTo(6.4, 88); Bw.quadraticCurveTo(2, 87, 2, 80); Bw.closePath(); wHdToonR(X, Bw, gm(3), gm(5), gm(1), 0.5, 0.8, 1);
    for (const hx of [4.6, 8, 11.4]) { X.fillStyle = '#ff7a2a'; X.beginPath(); X.ellipse(hx, 83, 0.8, 1.2, 0, 0, 6.2832); X.fill(); X.fillStyle = '#ffe2a0'; X.fillRect(hx - 0.3, 82.6, 0.6, 0.7); } X.fillStyle = wHdA(gm(5), 0.9); X.fillRect(2, 79.8, 12, 0.6); }); }
function wCaPuff(v) { return wHdSpr('capf' + v, 32, 32, X => { const C = [['96,70,66', '150,116,108'], ['30,14,18', '66,28,24'], ['20,8,12', '110,44,26']][v]; X.fillStyle = wHdRg(X, 16, 16, 0, 16, [0, 'rgba(' + C[0] + ',0.9)', 0.55, 'rgba(' + C[0] + ',0.6)', 1, 'rgba(' + C[0] + ',0)']); X.fillRect(0, 0, 32, 32); X.fillStyle = wHdRg(X, v === 2 ? 16 : 21, v === 2 ? 24 : 10, 0, 11, [0, 'rgba(' + C[1] + ',0.6)', 1, 'rgba(' + C[1] + ',0)']); X.fillRect(0, 0, 32, 32); }); }
/* a banner left to burn: the cloth eaten from the bottom, in three states */
function wCaBanner(v) { return wHdSpr('caban' + v, 22, 46, X => { const wd = wHdM(MWOOD), len = 40 - v * 9, C = new Path2D(), Rd = new Path2D(); X.translate(2, 1); C.moveTo(2, 1.6); C.lineTo(16, 1.6); for (let x = 16; x >= 2; x -= 1.4) C.lineTo(x, len - hash(floor(x * 2), 971 + v) * 7 - ((floor(x) % 5) === 2 ? 5 : 0)); C.closePath();
    wHdToonR(X, C, WCT[MBLO + 2], WCT[MBLO + 4], WCT[MBLO + 1], 0.6, 0.9, 1); X.save(); X.clip(C); if (!v) { X.fillStyle = WCT[MGOLDM + 4]; X.fillRect(8, 8, 2, 13); X.fillRect(5, 12, 8, 2); } X.fillStyle = wHdLg(X, 0, len - 16, 0, len, [0, 'rgba(8,3,5,0)', 0.6, 'rgba(8,3,5,0.85)', 1, '#070305']); X.fillRect(0, len - 16, 20, 17); X.fillStyle = wHdLg(X, 0, len - 12, 0, len - 5, [0, 'rgba(255,120,40,0)', 0.5, 'rgba(255,140,50,0.7)', 1, 'rgba(255,120,40,0)']); X.fillRect(0, len - 12, 20, 7); X.restore();
    wHdRR(Rd, 0, 0, 18, 2.2, 0.7); wHdToonR(X, Rd, wd(3), wd(5), wd(1), 0.4, 0.5, 1); }); }
/* a gallery of planks hung on chains from the cornice: the pale top says "stand here", a red valance with a gold hem under it */
function wCaDeck(q) { const w = q.w; return wHdSpr('cadk' + w, w + 4, 18, X => { const wd = wHdM(MWOOD), ir = wHdM(MIRON), n = max(2, round((w - 3) / 7)), sw = (w - 3) / n, V = new Path2D(), P = new Path2D(); X.translate(2, 2);
    V.moveTo(1.5, 3); for (let k = 0; k < n; k++) V.quadraticCurveTo(1.5 + (k + 0.5) * sw, 16, 1.5 + (k + 1) * sw, 4.6); V.lineTo(w - 1.5, 3); V.closePath(); wHdToonR(X, V, WCT[MBLO + 2], WCT[MBLO + 4], WCT[MBLO + 1], 0.5, 0.7, 1); X.save(); X.clip(V); X.strokeStyle = WCT[MGOLDM + 4]; X.lineWidth = 0.7; X.beginPath(); X.moveTo(1.5, 3.2); for (let k = 0; k < n; k++) X.quadraticCurveTo(1.5 + (k + 0.5) * sw, 14.4, 1.5 + (k + 1) * sw, 3.2); X.stroke(); X.restore();
    wHdRR(P, 0, 0, w, 5.2, 0.8); X.strokeStyle = WCAC.ink; X.lineWidth = 1.1; X.stroke(P); X.fillStyle = wHdLg(X, 0, 0, 0, 5.2, [0, '#eccba0', 0.24, wd(5), 0.36, wd(3), 1, wd(1)]); X.fill(P); X.save(); X.clip(P); X.strokeStyle = 'rgba(7,2,5,0.7)'; X.lineWidth = 0.5; X.beginPath(); for (let x = 7; x < w - 3; x += 11) { X.moveTo(x, 0); X.lineTo(x, 5.2); } X.stroke(); X.restore();
    for (const sx of [1.4, w - 4.6]) wPlBox(X, sx, -0.6, 3.2, 6.4, ir, 0.5); X.fillStyle = '#fbe6c4'; X.fillRect(5, 0.3, w - 10, 0.6); }); }
function wCaChainSpr(hh) { return wHdSpr('cach' + hh, 6, hh, X => wHdChain(X, 3, 0, hh)); }
function wCaPlats(cx) { for (const q of WPL || plats) { if (q.led) continue; const x0 = round(q.x - q.w / 2 - cx); if (x0 > W + 10 || x0 + q.w < -10) continue; const y = round(q.y), hh = y - 30;
    if (hh > 20 && hh < 200) { const ch = wCaChainSpr(hh); g.drawImage(ch.c, x0 + 0.6, 30.5, ch.w, ch.h); g.drawImage(ch.c, x0 + q.w - 6.6, 30.5, ch.w, ch.h); } const d = wCaDeck(q); g.drawImage(d.c, x0 - 2, y - 2, d.w, d.h); } }
/* the cathedral's own loose things: pews, the stands for the dead flames, the banners of the house */
WHD_PROPA.cathedral = {
  pew: { w: 40, h: 28, a(X) { wCaPew(X, 0, -1, 0); }, m(X) { wCaPew(X, 0, -1, 1); }, d(X) { X.translate(0, -1); wHdRubble(X, MWOOD, 15, 5, 5, 61); const wd = wHdM(MWOOD), E = new Path2D(); E.moveTo(-14, 0); E.lineTo(-14.4, -12); E.lineTo(-12.6, -15); E.lineTo(-11, -11.4); E.lineTo(-10.6, 0); E.closePath(); wHdToonR(X, E, wd(3), wd(5), wd(1), 0.4, 0.6, 1); } },
  cstand: { w: 24, h: 44, foot(X) { const ir = wHdM(MIRON), P = new Path2D(); for (const sg of [-1, 1]) { P.moveTo(-0.8 * sg, -5); P.quadraticCurveTo(sg * 4, -4.6, sg * 7, -1); P.lineTo(sg * 5.4, -1); P.quadraticCurveTo(sg * 3, -3, 0, -3); P.closePath(); } wHdToonR(X, P, ir(3), ir(5), ir(1), 0.3, 0.5, 1); },
    top(X, n) { const ir = wHdM(MIRON), wx = wHdM(MWAX), P = new Path2D(); wHdRR(P, -0.9, -31, 1.8, 27, 0.5); wHdRR(P, -8, -31.4, 16, 1.6, 0.6); wHdRR(P, -1.9, -18, 3.8, 2, 0.8); wHdToonR(X, P, ir(3), ir(5), ir(1), 0.3, 0.5, 1); [-7, 0, 7].slice(0, n).forEach((dx, k) => { const hh = 5 + (k * 2) % 3, C = new Path2D(), Cu = new Path2D(); wHdRR(Cu, dx - 1.8, -33, 3.6, 1.8, 0.5); wHdToonR(X, Cu, ir(4), ir(5), ir(2), 0.3, 0.4, 1); wHdRR(C, dx - 0.9, -33 - hh, 1.8, hh, 0.4); wHdToonR(X, C, wx(4), wx(5), wx(2), 0.3, 0.4, 1); X.fillStyle = WCT[MFIRE + 4]; X.beginPath(); X.ellipse(dx, -34.6 - hh, 0.7, 1.5, 0, 0, 6.2832); X.fill(); X.fillStyle = 'rgba(60,230,220,0.28)'; X.beginPath(); X.arc(dx, -34.6 - hh, 3, 0, 6.2832); X.fill(); }); },
    a(X) { this.top(X, 3); this.foot(X); }, m(X) { X.save(); X.rotate(0.1); this.top(X, 2); X.restore(); this.foot(X); }, d(X) { this.foot(X); const ir = wHdM(MIRON), P = new Path2D(); wPlBar(P, -9, -1.6, 8, -2.6, 1.6); wPlBar(P, 4, -1, 10, -6, 1.2); wHdToonR(X, P, ir(3), ir(5), ir(1), 0.3, 0.5, 1); } },
  banner: { w: 24, h: 50, foot(X) { const st = wHdM(MSTONE), P = new Path2D(); wHdRR(P, -5, -6.4, 10, 5.8, 0.8); wHdRR(P, -3.4, -9, 6.8, 3, 0.6); wHdToonR(X, P, st(3), st(5), st(1), 0.5, 0.8, 1); },
    cloth(X, torn) { const C = new Path2D(); C.moveTo(-5.6, -43.6); C.lineTo(5.6, -43.6); if (torn) { C.lineTo(5.6, -31); C.lineTo(3, -34); C.lineTo(1.4, -27); C.lineTo(-1.4, -32); C.lineTo(-3.4, -25); C.lineTo(-5.6, -29); } else { C.lineTo(5.6, -20); C.lineTo(0, -15.6); C.lineTo(-5.6, -20); } C.closePath(); wHdToonR(X, C, WCT[MBLO + 2], WCT[MBLO + 4], WCT[MBLO + 1], 0.5, 0.8, 1); X.fillStyle = WCT[MGOLDM + 4]; X.fillRect(-0.9, -40, 1.8, 11); X.fillRect(-3.4, -37, 6.8, 1.7); },
    pole(X, hh) { const wd = wHdM(MWOOD), ir = wHdM(MIRON), P = new Path2D(), B = new Path2D(); wHdRR(P, -0.9, -hh, 1.8, hh - 8, 0.5); wHdToonR(X, P, wd(3), wd(5), wd(1), 0.3, 0.5, 1); wHdRR(B, -7, -45.4, 14, 1.9, 0.6); wHdToonR(X, B, ir(3), ir(5), ir(1), 0.3, 0.5, 1); },
    a(X) { this.pole(X, 48); this.cloth(X, 0); X.fillStyle = WCT[MGOLDM + 4]; X.beginPath(); X.moveTo(0, -50); X.lineTo(1.6, -47); X.lineTo(-1.6, -47); X.fill(); this.foot(X); }, m(X) { this.pole(X, 48); this.cloth(X, 1); this.foot(X); },
    d(X) { const wd = wHdM(MWOOD), P = new Path2D(); P.moveTo(-0.9, -8); P.lineTo(-0.9, -16); P.lineTo(0.2, -18.4); P.lineTo(0.9, -15); P.lineTo(0.9, -8); P.closePath(); wHdToonR(X, P, wd(3), wd(5), wd(1), 0.3, 0.5, 1); this.foot(X); const C = new Path2D(); wHdBlob(C, [[4, -0.6], [6, -3.6], [9.4, -2.6], [11.4, -3.8], [11.6, -0.6]], 0.5); wHdToonR(X, C, WCT[MBLO + 2], WCT[MBLO + 4], WCT[MBLO + 1], 0.4, 0.6, 1); } } };

/* ---------- the bell tower: the shaft, the belfry, the walls that shut, the landings ---------- */
/* 220 px of the shaft between its piers (two variants, stacked): brick going up, the stumps of the stair, slits to the red sky, the two bell ropes */
function wCaShaft(v) { return wHdSpr('cashaft' + v, 520, 220, X => { const wl = wHdM(MWALL), st = wHdM(MSTONE), wd = wHdM(MWOOD), gm = wHdM(MGOLDM), J = new Path2D();
    X.fillStyle = wHdLg(X, 0, 0, 520, 0, [0, wl(1), 0.2, wl(2), 0.5, wMix(wl(2), wl(3), 0.5), 0.8, wl(2), 1, wl(1)]); X.fillRect(0, 0, 520, 220);
    for (let rw = 0; rw < 20; rw++) { const y = rw * 11 + 5, ox = (rw % 2) * 13; J.moveTo(26, y); J.lineTo(494, y); for (let c = 0; c * 26 - ox < 500; c++) { const x0 = c * 26 - ox, h0 = hash(rw + v * 31, c + 900); J.moveTo(x0, y); J.lineTo(x0, y + 11); if (h0 > 0.2 && h0 < 0.82) continue; X.fillStyle = h0 <= 0.2 ? wHdA(wl(0), 0.5) : wHdA(wl(4), 0.4); X.fillRect(x0 + 0.6, y + 0.6, 24.8, 9.8); } }
    X.strokeStyle = wHdA(wl(0), 0.85); X.lineWidth = 0.6; X.stroke(J);
    for (let k = 0; k < 16; k++) { const sx = 30 + hash(k, 910 + v) * 460, ln = 30 + hash(k, 911 + v) * 120, y0 = hash(k, 912 + v) * 200; X.fillStyle = wHdLg(X, 0, y0, 0, y0 + ln, [0, 'rgba(3,1,4,0.45)', 1, 'rgba(3,1,4,0)']); X.fillRect(sx, y0, 2 + hash(k, 913) * 12, ln); }
    /* slits: the sky through the thickness of the wall; in the upper stretch the dead sun stands in one */
    const slit = (cx, y0, hw, hh, sun) => { const Fr = wCaArch(new Path2D(), cx, hw + 3.4, y0 + hw * 1.8, y0 + hh + 3), G = wCaArch(new Path2D(), cx, hw, y0 + hw * 1.8, y0 + hh); wHdToonR(X, Fr, st(3), st(5), st(1), 0.7, 1, 1); X.fillStyle = wHdLg(X, 0, y0, 0, y0 + hh, [0, '#1a050e', 0.5, '#5a0e16', 1, '#a82a1c']); X.fill(G); X.save(); X.clip(G);
      if (sun) { X.fillStyle = wHdRg(X, cx, y0 + hh * 0.5, 4, 22, [0, 'rgba(255,170,90,0.95)', 0.4, 'rgba(255,100,40,0.5)', 1, 'rgba(255,70,30,0)']); X.fillRect(cx - 22, y0, 44, hh); X.fillStyle = '#050104'; X.beginPath(); X.arc(cx, y0 + hh * 0.5, 6.4, 0, 6.2832); X.fill(); X.strokeStyle = '#ffe2b0'; X.lineWidth = 0.6; X.stroke(); }
      X.fillStyle = wHdLg(X, cx - hw, 0, cx - hw + 5, 0, [0, 'rgba(0,0,0,0.75)', 1, 'rgba(0,0,0,0)']); X.fillRect(cx - hw, y0, 5, hh); X.restore(); const Sl = new Path2D(); wHdRR(Sl, cx - hw - 5, y0 + hh + 2, hw * 2 + 10, 3.4, 0.6); wHdToonR(X, Sl, st(3), st(5), st(1), 0.5, 0.8, 1); };
    if (v) { slit(404, 52, 12, 64, 1); slit(118, 96, 5, 46, 0); } else { slit(132, 40, 6, 52, 0); slit(388, 86, 6, 52, 0); }
    /* what is left of the stair: treads let into the wall, most of them snapped off short */
    for (let k = 0; k < 7; k++) { const x = v ? 430 - k * 34 : 58 + k * 34, y = 196 - k * 17, ln = hash(k, 920 + v) < 0.35 ? 12 : 27, T2 = new Path2D(); X.fillStyle = 'rgba(0,0,0,0.42)'; X.fillRect(x, y + 4, ln, 5); T2.moveTo(x, y); T2.lineTo(x + ln, y); T2.lineTo(x + ln - (ln < 20 ? 2.4 : 0), y + 4.4); T2.lineTo(x, y + 4.4); T2.closePath(); wHdToonR(X, T2, st(3), wMix(st(5), WCAC.rim, 0.25), st(1), 0.5, 0.8, 1); }
    /* a tie beam across the shaft, small bells or a banner on it */
    { const by = v ? 150 : 22, Bm = new Path2D(); wHdRR(Bm, 24, by, 472, 4.4, 0.6); X.fillStyle = 'rgba(0,0,0,0.4)'; X.fillRect(26, by + 4.4, 468, 3); wHdToonR(X, Bm, wd(3), wd(5), wd(1), 0.5, 0.8, 1);
      if (v) for (const bx of [196, 332]) { const Bl = new Path2D(); X.strokeStyle = wd(4); X.lineWidth = 0.7; X.beginPath(); X.moveTo(bx, by + 4); X.lineTo(bx, by + 10); X.stroke(); Bl.moveTo(bx - 2.4, by + 10); Bl.quadraticCurveTo(bx - 3, by + 16, bx - 6, by + 19); Bl.lineTo(bx + 6, by + 19); Bl.quadraticCurveTo(bx + 3, by + 16, bx + 2.4, by + 10); Bl.closePath(); wHdToonR(X, Bl, gm(3), gm(5), gm(1), 0.6, 0.9, 1); X.fillStyle = gm(2); X.beginPath(); X.arc(bx, by + 20.4, 1.3, 0, 6.2832); X.fill(); }
      else { const Bn = new Path2D(); Bn.moveTo(432, by + 4.4); Bn.lineTo(448, by + 4.4); Bn.lineTo(448, by + 50); Bn.lineTo(444, by + 44); Bn.lineTo(440, by + 54); Bn.lineTo(436, by + 45); Bn.lineTo(432, by + 51); Bn.closePath(); wHdToonR(X, Bn, WCT[MBLO + 2], WCT[MBLO + 4], WCT[MBLO + 1], 0.7, 1, 1); X.fillStyle = WCT[MGOLDM + 4]; X.fillRect(439, by + 12, 2, 14); X.fillRect(435.6, by + 16, 8.8, 2); } }
    X.fillStyle = wHdLg(X, 26, 0, 60, 0, [0, 'rgba(0,0,0,0.5)', 1, 'rgba(0,0,0,0)']); X.fillRect(26, 0, 34, 220); X.fillStyle = wHdLg(X, 460, 0, 494, 0, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.5)']); X.fillRect(460, 0, 34, 220);
    for (const rx of [250, 270]) wHdRope(X, rx + 0.5, 0, 220, 1.5);
    wCaTPier(X, 0, -2, 222, 1); wCaTPier(X, 494, -2, 222, -1);
    /* a string course where one stretch meets the next */
    { const Sc = new Path2D(); wHdRR(Sc, -1, 208, 522, 4.6, 0.6); X.fillStyle = 'rgba(0,0,0,0.4)'; X.fillRect(0, 212.6, 520, 3); wHdToonR(X, Sc, st(3), st(5), st(1), 0.6, 0.9, 1); for (const rx of [250, 270]) wHdRope(X, rx + 0.5, 204, 220, 1.5); } }); }
/* the belfry: three great arches open on the red sky, the dead sun in the east one, the bell of Askfall on its beam, the floor the fire cannot pass */
function wCaBelfry() { return wHdSpr('cabelfry', 520, 366, X => { const wl = wHdM(MWALL), st = wHdM(MSTONE), wd = wHdM(MWOOD), gm = wHdM(MGOLDM), ir = wHdM(MIRON), FL = 290, J = new Path2D(), TAU = 6.2832;
    X.fillStyle = wHdLg(X, 0, 0, 0, FL, [0, '#070309', 0.3, wl(1), 0.7, wl(2), 1, wl(3)]); X.fillRect(0, 0, 520, FL + 2);
    for (let rw = 0; rw < 27; rw++) { const y = rw * 11 - 3, ox = (rw % 2) * 13; J.moveTo(26, y); J.lineTo(494, y); for (let c = 0; c * 26 - ox < 500; c++) { const x0 = c * 26 - ox, h0 = hash(rw, c + 930); J.moveTo(x0, y); J.lineTo(x0, y + 11); if (h0 > 0.18 && h0 < 0.84) continue; X.fillStyle = h0 <= 0.18 ? wHdA(wl(0), 0.5) : wHdA(wl(4), 0.4); X.fillRect(x0 + 0.6, y + 0.6, 24.8, 9.8); } } X.strokeStyle = wHdA(wl(0), 0.85); X.lineWidth = 0.6; X.stroke(J);
    /* the arches */
    for (const [cx, sun] of [[122, 0], [260, 0], [398, 1]]) { const Fr = wCaRound(new Path2D(), cx, 50, 160, 256), G = wCaRound(new Path2D(), cx, 43, 160, 252); wHdToonR(X, Fr, st(3), wMix(st(5), WCAC.rim, 0.3), st(1), 0.9, 1.3, 1);
      X.strokeStyle = wHdA(st(0), 0.75); X.lineWidth = 0.6; X.beginPath(); for (let q = 0; q <= 12; q++) { const an = PI + q * PI / 12; X.moveTo(cx + cos(an) * 43, 160 + sin(an) * 43); X.lineTo(cx + cos(an) * 50, 160 + sin(an) * 50); } for (let y = 172; y < 252; y += 13) { X.moveTo(cx - 50, y); X.lineTo(cx - 43, y); X.moveTo(cx + 43, y); X.lineTo(cx + 50, y); } X.stroke();
      X.fillStyle = wHdLg(X, 0, 116, 0, 252, [0, '#14040b', 0.4, '#3c0a14', 0.75, '#7a1818', 1, '#b8381e']); X.fill(G); X.save(); X.clip(G);
      for (let k = 0; k < 4; k++) { const y = 136 + k * 27 + hash(k, cx) * 12, x = cx - 50 + hash(k, cx + 1) * 60, P = new Path2D(); P.moveTo(x, y); P.bezierCurveTo(x + 24, y - 5, x + 50, y - 4, x + 84, y - 1); P.bezierCurveTo(x + 50, y + 3, x + 24, y + 4, x, y); X.fillStyle = 'rgba(10,2,6,0.6)'; X.fill(P); X.fillStyle = 'rgba(255,120,60,0.35)'; X.save(); X.translate(0, 1.6); X.clip(P); X.restore(); }
      if (sun) { const sx = cx + 4, sy = 180; X.globalCompositeOperation = 'lighter'; for (let k = 0; k < 22; k++) { const an = k / 22 * TAU + hash(k, 941) * 0.2, ln = 26 + hash(k, 942) ** 2 * 44; X.fillStyle = wHdLg(X, sx + cos(an) * 14, sy + sin(an) * 14, sx + cos(an) * ln, sy + sin(an) * ln, [0, 'rgba(255,150,70,0.5)', 1, 'rgba(255,90,40,0)']); X.beginPath(); X.moveTo(sx + cos(an - 0.07) * 14, sy + sin(an - 0.07) * 14); X.lineTo(sx + cos(an) * ln, sy + sin(an) * ln); X.lineTo(sx + cos(an + 0.07) * 14, sy + sin(an + 0.07) * 14); X.fill(); }
        X.fillStyle = wHdRg(X, sx, sy, 13, 32, [0, 'rgba(255,214,150,0.95)', 0.2, 'rgba(255,120,50,0.6)', 1, 'rgba(255,70,30,0)']); X.beginPath(); X.arc(sx, sy, 32, 0, TAU); X.fill(); X.globalCompositeOperation = 'source-over'; X.fillStyle = '#050104'; X.beginPath(); X.arc(sx, sy, 14, 0, TAU); X.fill(); X.strokeStyle = '#ffe2b0'; X.lineWidth = 0.9; X.beginPath(); X.arc(sx, sy, 14.4, 0, TAU); X.stroke(); }
      /* roofs of the city far below, the thickness of the wall in shadow */
      { const C = new Path2D(); C.moveTo(cx - 44, 253); let x = cx - 44, k = 0; while (x < cx + 44) { const bw = 6 + hash(k, cx + 5) * 9, top = 236 + hash(k, cx + 6) * 10; C.lineTo(x, top + 5); C.lineTo(x + bw / 2, top - (k % 3 === 0 ? 12 : 0)); C.lineTo(x + bw, top + 5); x += bw; k++; } C.lineTo(cx + 44, 253); C.closePath(); X.fillStyle = '#0c0307'; X.fill(C); }
      X.fillStyle = wHdLg(X, cx - 43, 0, cx - 33, 0, [0, 'rgba(0,0,0,0.7)', 1, 'rgba(0,0,0,0)']); X.fillRect(cx - 43, 116, 10, 138); X.restore();
      const Sl = new Path2D(); wHdRR(Sl, cx - 53, 252, 106, 5.4, 0.8); wHdToonR(X, Sl, st(3), st(5), st(1), 0.7, 1, 1);
      X.globalCompositeOperation = 'lighter'; X.fillStyle = wHdLg(X, 0, 257, 0, FL, [0, 'rgba(255,90,40,0.16)', 1, 'rgba(255,90,40,0)']); X.beginPath(); X.moveTo(cx - 43, 257.4); X.lineTo(cx + 43, 257.4); X.lineTo(cx + 62, FL); X.lineTo(cx - 24, FL); X.fill(); X.globalCompositeOperation = 'source-over'; }
    X.fillStyle = wHdLg(X, 0, 0, 0, 120, [0, 'rgba(3,1,4,0.85)', 1, 'rgba(3,1,4,0)']); X.fillRect(26, 0, 468, 120);
    /* the bell frame: a beam on two struts, the headstock, and the bell: no clapper in it */
    { const Bm = new Path2D(), St = new Path2D(), Hs = new Path2D(), B = new Path2D(), bx = 260, hw = y => y < 8 ? 13 + y * 1.9 : y < 56 ? 28 + (y - 8) * 0.24 : 39.5 + (y - 56) ** 1.5 * 0.2, by = 112;
      wPlBar(St, 92, 94, 60, 126, 4); wPlBar(St, 428, 94, 460, 126, 4); wHdToonR(X, St, wd(2), wd(4), wd(1), 0.6, 0.9, 1); wHdRR(Bm, 40, 86, 440, 9, 1); X.fillStyle = 'rgba(0,0,0,0.45)'; X.fillRect(44, 95, 432, 4); wHdToonR(X, Bm, wd(3), wd(5), wd(1), 0.8, 1.1, 1); for (const sx of [86, 228, 284, 426]) wPlBox(X, sx, 85.4, 8, 10.2, ir, 0.6);
      wHdRR(Hs, bx - 22, 96, 44, 9, 1.2); wHdToonR(X, Hs, wd(3), wd(5), wd(1), 0.7, 1, 1); for (const dx of [-12, -2, 8]) wPlBox(X, bx + dx, 104, 4, 9, ir, 0.8);
      B.moveTo(bx - hw(0), by); for (let y = 1; y <= 76; y++) B.lineTo(bx - hw(y), by + y); B.lineTo(bx - hw(76) - 1, by + 78.6); B.lineTo(bx + hw(76) + 1, by + 78.6); for (let y = 76; y >= 0; y--) B.lineTo(bx + hw(y), by + y); B.closePath();
      X.fillStyle = wHdRg(X, bx, by + 40, 30, 96, [0, 'rgba(255,150,70,0.2)', 1, 'rgba(255,110,50,0)']); X.fillRect(bx - 96, by - 56, 192, 192);
      X.strokeStyle = WCAC.ink; X.lineWidth = 1.8; X.lineJoin = 'round'; X.stroke(B); X.fillStyle = wHdLg(X, bx - 56, 0, bx + 56, 0, [0, gm(1), 0.16, gm(2), 0.42, gm(3), 0.68, gm(4), 0.77, gm(5), 0.86, gm(4), 1, wMix(gm(2), '#c8401e', 0.4)]); X.fill(B); X.save(); X.clip(B);
      X.fillStyle = wHdLg(X, 0, by, 0, by + 79, [0, 'rgba(10,3,4,0.5)', 0.35, 'rgba(0,0,0,0)', 0.8, 'rgba(0,0,0,0)', 1, 'rgba(20,6,4,0.55)']); X.fillRect(bx - 60, by, 120, 80);
      for (const y of [12, 52, 68]) { X.fillStyle = wHdA(gm(0), 0.75); X.fillRect(bx - 60, by + y, 120, 1.2); X.fillStyle = wHdA(gm(5), 0.5); X.fillRect(bx - 60, by + y + 1.2, 120, 0.7); }
      X.fillStyle = wHdA(gm(1), 0.8); for (let q = -24; q <= 24; q += 4) X.fillRect(bx + q, by + 57, 2.2, 7 - (abs(q) % 3)); X.fillStyle = wHdA(gm(5), 0.7); X.fillRect(bx - 60, by + 77.2, 120, 0.9); X.restore();
      X.fillStyle = '#040105'; X.beginPath(); X.ellipse(bx, by + 78.8, hw(76) - 3, 2.2, 0, 0, TAU); X.fill(); }
    for (const rx of [250, 270]) wHdRope(X, rx + 0.5, 192, FL, 1.5);
    /* the stair door */
    
    wCaTPier(X, 0, -2, FL + 1, 1); wCaTPier(X, 494, -2, FL + 1, -1); { const B2 = new Path2D(); wHdRR(B2, -2.4, FL - 11, 30.8, 11.6, 0.8); wHdRR(B2, 491.6, FL - 11, 30.8, 11.6, 0.8); wHdToonR(X, B2, st(3), st(5), st(1), 0.7, 1, 1); }
    X.fillStyle = wHdLg(X, 0, FL - 44, 0, FL + 1, [0, 'rgba(255,120,70,0)', 1, 'rgba(255,130,80,0.16)']); X.fillRect(26, FL - 44, 468, 45);
    X.save(); X.translate(0, FL - GY); wCaGround(X, 2, 518); X.restore(); }); }
/* the tower wall in section either side of the shaft: rough ashlar, dark, going up for ever */
function wCaSide() { return wHdSpr('caside', 72, 220, X => { const st = wHdM(MSTONE), wl = wHdM(MWALL), J = new Path2D(); X.fillStyle = wHdLg(X, 0, 0, 72, 0, [0, wl(1), 0.5, wMix(wl(1), wl(2), 0.6), 1, wl(1)]); X.fillRect(0, 0, 72, 220);
    for (let rw = 0; rw < 20; rw++) { const y = rw * 11 + 5, ox = (rw % 2) * 12; J.moveTo(0, y); J.lineTo(72, y); for (let c = 0; c * 24 - ox < 72; c++) { const x0 = c * 24 - ox, h0 = hash(rw, c + 950); J.moveTo(x0, y); J.lineTo(x0, y + 11); if (h0 > 0.24 && h0 < 0.8) continue; X.fillStyle = h0 <= 0.24 ? 'rgba(3,1,4,0.5)' : wHdA(st(2), 0.4); X.fillRect(x0 + 0.6, y + 0.6, 22.8, 9.8); } }
    X.strokeStyle = 'rgba(3,1,4,0.9)'; X.lineWidth = 0.7; X.stroke(J); X.strokeStyle = wHdA(st(3), 0.25); X.lineWidth = 0.45; X.beginPath(); for (let rw = 0; rw < 20; rw++) { X.moveTo(0, rw * 11 + 6); X.lineTo(72, rw * 11 + 6); } X.stroke(); }); }
/* a landing of the climb: v 0 sound, 1 charred, 2 alight */
function wCaLedge(w, v) { return wHdSpr('cald' + w + '_' + v, w + 6, 18, X => { const w0 = wHdM(MWOOD), wd = v ? t => wMix(w0(t), '#070305', v === 2 ? 0.7 : 0.42) : w0, ir = wHdM(MIRON), P = new Path2D(), Br = new Path2D(); X.translate(3, 1);
    wPlBar(Br, 3, 5, 12, 13, 1.8); wPlBar(Br, w - 3, 5, w - 12, 13, 1.8); wPlBar(Br, 8, 12.6, w - 8, 12.6, 1.6); wHdToonR(X, Br, ir(2), v ? '#ff9a3a' : ir(4), ir(1), 0.4, 0.5, 1);
    wHdRR(P, 0, 0, w, 6, 0.8); X.strokeStyle = WCAC.ink; X.lineWidth = 1.1; X.stroke(P); X.fillStyle = wHdLg(X, 0, 0, 0, 6, v === 2 ? [0, '#3a1c14', 0.3, wd(3), 1, '#ff8a2a'] : [0, v ? wd(5) : '#eccba0', 0.24, wd(5), 0.36, wd(3), 0.8, wd(1), 1, v ? '#e8541a' : wd(1)]); X.fill(P); X.save(); X.clip(P);
    X.strokeStyle = 'rgba(7,2,5,0.7)'; X.lineWidth = 0.5; X.beginPath(); for (let x = 6; x < w - 3; x += 10) { X.moveTo(x, 0); X.lineTo(x, 6); } X.stroke(); if (v === 2) { X.strokeStyle = '#ffb040'; X.lineWidth = 0.5; X.beginPath(); for (let x = 4; x < w - 6; x += 9) { X.moveTo(x, 2 + (x % 3)); X.lineTo(x + 5, 3 + (x % 2)); } X.stroke(); } X.restore();
    for (const sx of [1.4, w - 4.6]) wPlBox(X, sx, -0.6, 3.2, 7.2, ir, 0.5); if (!v) { X.fillStyle = '#fbe6c4'; X.fillRect(5, 0.3, w - 10, 0.6); } }); }
/* everything of the tower that only the climb needs is made on the way there, a piece every few frames */
function wCaWarm(X5) { const S = WHDS; if (!S.caQ || !S.caQ.length || !X5) return; if (X5.st > 0 || (S.n % 8 === 0 && heroes.some(h => h.x > X5.XT - 900))) { try { S.caQ.shift()(); } catch (e) { } wHdSettle(); } }
function wCaShaftDraw(cx, X) { const x0 = X.x0 - cx, s = X.s, R = X.R, sh = [wCaShaft(0), wCaShaft(1)];
  if (s < H + 6) { g.save(); g.translate(0, s); wHdHall(cx); g.restore(); }
  for (let j = 0; j < 2; j++) { const top = GY - (510 + 220 * j) + s; if (top < H - VY && top + 220 > -VY) g.drawImage(sh[j].c, x0, top, 520, 220); }
  const bt = -VY + s - R; if (bt + 366 > -VY) { const bf = wCaBelfry(); g.drawImage(bf.c, x0, bt, bf.w, bf.h); } }
/* the side walls: they come down like a portcullis when the door shuts (the pixel path's clock and its thud), then scroll with the climb */
function wCaSides(cx, X, front) { const tw = WF.tw, x0 = X.x0 - cx, sp = wCaSide(), now = performance.now(); let sh = H; try { sh = wTwShut(tw, X); } catch (e) { }
  if (sh < H) sh = min(H, H * ((now - tw.sw0) / 490) ** 2); const y0 = front ? GY : -VY, y1 = front ? H - VY : -VY + sh; if (y1 <= y0 || (front && !tw.swL)) return;
  g.save(); g.beginPath(); g.rect(x0 - 216, y0, 216, y1 - y0); g.rect(x0 + 520, y0, 216, y1 - y0); g.clip(); const off = ((X.s + sh - H) % 220 + 220) % 220;
  for (let k = 0; k < 3; k++) for (const xx of [x0 - 72 * (k + 1), x0 + 520 + 72 * k]) { if (xx > W || xx + 72 < 0) continue; for (let y = -VY + off - 220; y < y1; y += 220) g.drawImage(sp.c, xx, y, 72, 220); }
  /* the faces toward the shaft are lit; the foot shod with iron while it falls */
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x0 - 3, y0, 3, y1 - y0); g.fillRect(x0 + 520, y0, 3, y1 - y0);
  if (sh < H && !front) { for (const xx of [x0 - 216, x0 + 520]) { g.fillStyle = '#14121c'; g.fillRect(xx, y1 - 6, 216, 6); g.fillStyle = '#6e6c88'; g.fillRect(xx, y1 - 6, 216, 0.8); g.fillStyle = '#050308'; g.fillRect(xx, y1 - 1, 216, 1); } }
  g.restore();
  if (sh < H && !front) { g.fillStyle = '#14121c'; for (const xx of [x0 - 216, x0 + 520]) for (let q = 6; q < 212; q += 12) { if (xx + q < -4 || xx + q > W) continue; g.beginPath(); g.moveTo(xx + q - 2.4, y1 - 0.4); g.lineTo(xx + q + 2.4, y1 - 0.4); g.lineTo(xx + q, y1 + 5); g.fill(); } }
  /* at the top the way out stands in the east wall */
  if (X.st >= 4 && !front) { const gx = L - 46 - cx, st = wHdM(MSTONE), O = wCaRound(new Path2D(), gx, 17, GY - 34, GY + 1), I = wCaRound(new Path2D(), gx, 13, GY - 34, GY + 1); g.fillStyle = WCAC.ink; g.save(); g.translate(0.6, 0.6); g.fill(O); g.restore(); g.fillStyle = st(3); g.fill(O); g.fillStyle = '#040105'; g.fill(I);
    if (gateOpen) { const fl = 0.8 + 0.2 * sin(time * 9); g.fillStyle = wHdLg(g, 0, GY - 48, 0, GY, [0, 'rgba(255,214,150,' + 0.5 * fl + ')', 1, 'rgba(255,120,50,' + 0.9 * fl + ')']); g.fill(I); wHdGlow(gx, GY - 20, 46, '255,150,70', 0.4 * fl); } } }

/* ---------- the fire: see whd_fire.js (wCaFireBack, wCaFireFront, wCaSmall) ---------- */
const wCaFl = () => 0.86 + 0.14 * sin(time * 13) * sin(time * 7.1);
/* the landings, their ropes, the one that is about to go */
function wCaLedges(cx, X) { const f = X.fire; for (const q of WPL || plats) { if (!q.led) continue; const v = f > 0 && q.y > GY - 36 ? 2 : f > 0 && q.y > GY - 62 ? 1 : 0, sp = wCaLedge(q.w, v), X1 = q.x - q.w / 2 - cx + (v === 2 ? sin(time * 43 + q.x) * 0.8 : 0), y = round(q.y);
    for (const rx of [X1 + 3, X1 + q.w - 3]) { g.strokeStyle = '#070205'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(rx, -VY); g.lineTo(rx, y); g.stroke(); g.strokeStyle = v ? '#5a2a1c' : '#7c5538'; g.lineWidth = 0.7; g.stroke(); }
    if (f > 0) { const nr = clamp(1 - (GY - q.y) / 210, 0, 1); wHdGlow(X1 + q.w / 2, y + 9, q.w * (0.6 + 0.3 * nr), '255,130,56', (0.08 + 0.62 * nr * nr) * (0.85 + 0.15 * sin(time * 13 + q.x)) * f, 6 + 5 * nr); }
    g.drawImage(sp.c, round((X1 - 3) * WHDS.s) / WHDS.s, y - 1, sp.w, sp.h);
    if (v === 2) { wCaSmall(X1 + 4, X1 + q.w - 4, y + 1, 30, q.led * 53); wHdEmbers(X1 + q.w / 2, y - 6, q.w, 40, 4, q.led, 0.2); } } }
/* how far there is to go: a track on the west pier, the bell at its head, the fire at its foot */
function wCaGauge(cx, X) { const gx = X.x0 - cx + 13, top = 34, bot = 150, my = bot - (bot - top) * X.s / X.R, gm = wHdM(MGOLDM), B = new Path2D(); g.fillStyle = 'rgba(5,2,7,0.75)'; g.beginPath(); g.rect(gx - 2.2, top - 2, 4.4, bot - top + 4); g.fill(); g.fillStyle = '#600e22'; g.fillRect(gx - 0.5, top, 1, bot - top); for (let y = top; y <= bot; y += 29) g.fillRect(gx - 2, y - 0.4, 4, 0.8);
  B.moveTo(gx - 2, top - 12); B.quadraticCurveTo(gx - 2.6, top - 6, gx - 5, top - 4); B.lineTo(gx + 5, top - 4); B.quadraticCurveTo(gx + 2.6, top - 6, gx + 2, top - 12); B.closePath(); g.strokeStyle = '#070205'; g.lineWidth = 1; g.stroke(B); g.fillStyle = gm(4); g.fill(B); g.fillStyle = gm(5); g.fillRect(gx + 0.6, top - 11, 0.8, 6);
  wHdFlame(gx, bot + 7, 2.4, 7, ['#e8441a', '#ff8a2a', '#ffe890'], 5); g.fillStyle = '#050207'; g.beginPath(); g.moveTo(gx - 5, my); g.lineTo(gx, my - 2.6); g.lineTo(gx + 5, my); g.lineTo(gx, my + 2.6); g.fill(); g.fillStyle = '#ffe8b4'; g.beginPath(); g.moveTo(gx - 3.4, my); g.lineTo(gx, my - 1.5); g.lineTo(gx + 3.4, my); g.lineTo(gx, my + 1.5); g.fill(); }

/* ---------- drawn every frame ---------- */
function wCaBetween(cx) { const S = WHDS, X5 = WX && WX.k === 'tower' ? WX : null, s5 = X5 ? X5.s : 0;
  if (S.sky) g.drawImage(S.sky.c, 0, -VY, W, H); else { g.fillStyle = '#17040c'; g.fillRect(0, -VY, W, H); }
  if (s5 > 0) return wCaShaftDraw(cx, X5);
  if (S.pl && S.pl.city) wHdTile(S.pl.city, camX * 0.1, S.pl.city.y); if (cx + W > (T.ruinFrom || L) - 40) { g.globalCompositeOperation = 'lighter'; g.fillStyle = S.caLift || (S.caLift = wHdLg(g, 0, -VY, 0, GY, [0, 'rgba(120,26,22,0.16)', 0.5, 'rgba(170,48,26,0.26)', 1, 'rgba(230,90,36,0.36)'])); g.fillRect(0, -VY, W, H); g.globalCompositeOperation = 'source-over'; } wHdHall(cx); }
function wCaBackFx(cx) { const F = WF, S = WHDS, A = F.amb, AC = T.ac, CF = AC.f, X5 = WX && WX.k === 'tower' && F.tw ? WX : null, up = X5 && X5.s > 0, RF = T.ruinFrom || L, on = x => x > cx - 60 && x < cx + W + 60, sm = g.imageSmoothingEnabled, near = clamp((cx + W / 2 - 700) / 1000, 0, 1), fr = wCaFl();
  if (S.tl) { T.lights = S.tl; S.tl = null; }
  g.imageSmoothingEnabled = true; wCaWarm(X5);
  if (!up) {
    /* the light of the tower fire low along the nave, the glass lying on the floor in bands of colour */
    if (near > 0.05) { g.globalCompositeOperation = 'lighter'; g.fillStyle = wHdLg(g, 0, GY - 70, 0, GY + 2, [0, 'rgba(255,96,32,0)', 1, 'rgba(255,110,40,' + (0.2 * near * fr).toFixed(3) + ')']); g.fillRect(0, GY - 70, W, 72); g.globalCompositeOperation = 'source-over'; }
    g.globalCompositeOperation = 'lighter'; T.wins.forEach((wx, i) => { const X = wx - cx + 26 + sin(time * 0.23 + i) * 5; if (X < -130 || X > W + 30 || wx > RF) return; const a = 0.3 + 0.1 * sin(time * 1.7 + i * 2.1); ['255,150,40', '200,40,24', '255,190,60', '150,30,90', '255,100,40', '200,40,24'].forEach((c, q) => { const o = X + q * 11; g.fillStyle = 'rgba(' + c + ',' + a.toFixed(3) + ')'; g.beginPath(); g.moveTo(o, GY - 0.4); g.lineTo(o + 9 + (q % 3), GY - 0.4); g.lineTo(o + 22 + (q % 3), GY + 9.2); g.lineTo(o + 12, GY + 9.2); g.fill(); }); }); g.globalCompositeOperation = 'source-over';
    /* a warm band behind the play line, so a dark figure reads against the wall */
    g.fillStyle = S.plmb || (S.plmb = wHdLg(g, 0, GY - 56, 0, GY + 1, [0, 'rgba(255,150,100,0)', 0.6, 'rgba(255,150,100,0.08)', 1, 'rgba(255,176,130,0.2)'])); g.fillRect(0, GY - 56, W, 57);
    /* smoke coming down the nave under the vault, thicker the nearer the tower */
    if (near > 0.15) { const pf = wCaPuff(1); for (let k = 0; k < 9; k++) { if (hash(k, 995) > near * 1.2) continue; const x = W + 60 - ((time * (11 + (k % 3) * 5) + k * 97 + cx * 0.2) % (W + 200)), y = -40 + (k * 13) % 44 + sin(time * 0.6 + k) * 2; g.globalAlpha = 0.75; for (let q = 0; q < 3; q++) g.drawImage(pf.c, x + q * 30 - 10, y + (q & 1) * 5, 84 - q * 8, 34); } g.globalAlpha = 1; }
    /* censers swinging on long chains, each trailing its smoke */
    { const cs = wCaCenser(), pf = wCaPuff(0), ir = wHdM(MIRON); for (const c of A.cp || []) { const X = c.x - cx; if (X < -50 || X > W + 50) continue; const sw = t => sin(t * 1.55 + c.p) * 0.13, sa = sw(time);
        for (let j = 0; j < 6; j++) { const cyc = (time * 0.42 + j / 6 + c.p) % 1, bx = X + sw(time - cyc * 2.4) * 86, sz = 5 + cyc * 17; g.globalAlpha = (1 - cyc) * 0.5; g.drawImage(pf.c, bx - sz / 2, 14 + 80 - cyc * 46 - sz / 2, sz, sz); } g.globalAlpha = 1;
        g.fillStyle = WCAC.ink; g.fillRect(X - 4, 9.4, 8, 5); g.fillStyle = ir(3); g.fillRect(X - 3.4, 10, 6.8, 3.8); g.fillStyle = ir(5); g.fillRect(X - 3.4, 10, 6.8, 0.7);
        g.save(); g.translate(X, 13); g.rotate(-sa); g.drawImage(cs.c, -8, 0, cs.w, cs.h); g.restore(); wHdGlow(X + sa * 84, 13 + 83, 9, '255,140,60', 0.4); } }
    /* banners burning where the roof is gone */
    for (const b of A.bp || []) { const X = b.x - cx; if (X < -40 || X > W + 40) continue; const sp = wCaBanner(b.v), len = 40 - b.v * 9; wHdGlow(X + 9, b.y + len - 4, 44, '255,120,50', 0.3 * fr); g.drawImage(sp.c, X - 2, b.y - 1 + sin(time * 2 + b.x) * 0.4, sp.w, sp.h); wCaSmall(X + 1, X + 17, b.y + len, 24, b.x); wHdEmbers(X + 9, b.y + len - 8, 12, 46, 4, b.x, 0.5);
      g.fillStyle = '#ffb040'; for (let q = 0; q < 3; q++) { const cyc = (time * 0.9 + q / 3 + b.x * 0.01) % 1; g.globalAlpha = 1 - cyc; g.beginPath(); g.ellipse(X + 4 + q * 4 + sin(time * 3 + q) * 2, b.y + len + cyc * 60, 0.6, 1.1, 0, 0, 6.2832); g.fill(); } g.globalAlpha = 1; }
    /* bats shaken out of the vault now and then, going west away from the fire */
    { const cyc = (time / 19 + 0.2) % 1; if (cyc < 0.2) { const u = cyc / 0.2; for (let k = 0; k < 9; k++) { const x = W + 30 - u * (W + 150) + k * 14 + sin(time * 5 + k * 2) * 6; if (x > -10 && x < W + 10) wFrBat(x, 26 + hash(k, 996) * 70 + sin(time * 7 + k * 1.3) * 7, 'fly', k * 1.7); } } }
  }
  if (X5 && X5.st >= 1) wCaSides(cx, X5, 0);
  if (X5 && X5.fire > 0) wCaFireBack(cx, X5);
  if (X5 && X5.st === 3) for (let k = 0; k < 5; k++) { const cyc = (time * 0.11 + k * 0.23) % 1; if (cyc > 0.55) continue; wFrBat(X5.x0 - cx + 70 + hash(k + floor(time * 0.11 + k * 0.23), 5) * 380 + sin(time * 3 + k * 1.9) * 16, GY - 30 - cyc / 0.55 * 230, 'fly', k * 1.9); }
  g.imageSmoothingEnabled = false;
  { const dt = clamp(time - S.nfT, 0, 0.1); S.nfT = time; S.nf = clamp(S.nf + (lock ? dt : -dt) / 0.4, 0, 1); } wHdBrk(cx);
  if (X5 && X5.st >= 1) { g.imageSmoothingEnabled = true; wCaLedges(cx, X5); g.imageSmoothingEnabled = false; }
  if (!up) { wCaPlats(cx);
    for (const e of F.eyes) { if (!on(e.x) || sin(time * 0.33 + e.p) < -0.25) continue; const bl = (time * 0.6 + e.p) % 1; if (bl < 0.09) continue; const X = e.x - cx; g.fillStyle = bl > 0.5 ? CF[2] : CF[1]; g.beginPath(); g.ellipse(X - 1.3, e.y + 0.5, 0.6, 0.45, 0, 0, 6.2832); g.ellipse(X + 1.3, e.y + 0.5, 0.6, 0.45, 0, 0, 6.2832); g.fill(); }
    g.imageSmoothingEnabled = true;
    for (const c of F.cages) { if (!on(c.x)) continue; const sp = wCaHang(c), sa = sin(sin(time * c.sp + c.ph) * c.amp + c.kick * sin(time * 5.5 + c.ph)); g.save(); g.translate(c.x - cx, c.y0); g.rotate(-sa); g.drawImage(sp.c, -17, 0, sp.w, sp.h); if (c.fl) for (const [dx, dy] of c.fl) wHdFlame(dx, dy + 0.6, 0.8, 3.4, CF, dx + c.x); g.restore(); if (c.fl) wHdGlow(c.x - cx + sin(sa) * (c.len + 8), c.y0 + c.len + 7, 30, AC.rgb, 0.3); }
    for (const q of F.cand) if (on(q.x)) wHdFlame(q.x - cx, q.y + 0.4, 0.75, 3.2, q.k ? ['#c8501a', '#ffb040', '#fff8dc'] : CF, q.p);
    for (const q of F.gl || []) if (on(q.x)) wHdGlow(q.x - cx, q.y, q.r, AC.rgb, q.a * 0.7);
    for (const s of F.sc) { if (!on(s.x)) continue; const X = s.x - cx; wHdFlame(X, s.y + 0.6, 2.6, 9.4, CF, s.x); wHdGlow(X, s.y - 5, 32 + sin(time * 12 + s.x) * 2, AC.rgb, 0.4); }
    for (const [lx, ly] of T.lights) { if (!on(lx)) continue; const X = lx - cx; wCaSmall(X - 6.4, X + 6.4, ly - 1.4, 22, lx); wHdEmbers(X, ly - 12, 10, 40, 5, lx, 0.3); wHdGlow(X, ly - 9, 56 + sin(time * 11 + lx) * 4, '255,130,60', 0.32); wHdGlow(X, GY + 0.6, 44, '255,140,70', 0.26, 3.4); }
    g.imageSmoothingEnabled = false;
    for (const s of F.drips) if (on(s.x) && s.t < 0.7) { g.fillStyle = s.c; g.beginPath(); g.ellipse(s.x - cx + 0.5, s.y + 0.8, 0.6, s.t < 0.3 ? 1.3 : 0.8, 0, 0, 6.2832); g.fill(); }
    for (const d of F.drops) { g.fillStyle = d.c; g.beginPath(); g.ellipse(d.x - cx + 0.5, d.y - 0.6, 0.55, 1.7, 0, 0, 6.2832); g.fill(); }
    for (const r of F.rats) wHdRat(r.x - cx, r.d > 0 ? 1 : -1, r.p <= 0, r.x * 0.1);
    for (const c of F.crows) { if (c.st === 2 || !on(c.x)) continue; const X = c.x - cx; if (c.st === 1 || c.st === 3) wHdCrow(X, c.y, c.f, 'fly', c.p); else wHdCrow(X, c.y - (c.hp > 0 ? sin(c.hp / 0.2 * PI) * 3 : 0), c.f, c.hp <= 0 && hash(floor(time * 1.6 + c.p), c.hx) > 0.78 ? 'peck' : 'sit', c.p); } }
  g.imageSmoothingEnabled = sm; }
function wCaFrontFx(cx) { const F = WF, A = F.amb, X5 = WX && WX.k === 'tower' && F.tw ? WX : null, inT = X5 && X5.st >= 1 && X5.st <= 3, RF = T.ruinFrom || L, near = clamp((cx + W / 2 - 700) / 1000, 0, 1), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  if (X5 && X5.st >= 1) wCaSides(cx, X5, 1);
  if (!inT && !(X5 && X5.s > 0)) {
    /* dust turning in the window light */
    T.wins.forEach((wx, i) => { const X = wx - cx; if (X < -140 || X > W + 20 || wx > RF) return; for (let k = 0; k < 12; k++) { const t = (time * (0.04 + hash(k, i) * 0.04) + hash(i, k + 20)) % 1, x = X - 14 + hash(k, i + 40) * 44 + t * 84 + sin(time * 0.8 + k) * 3, y = 64 + t * 146, tw = sin(time * 2.2 + k * 1.9 + i); if (tw > 0.2) { g.fillStyle = tw > 0.85 ? 'rgba(255,232,176,0.9)' : k % 3 ? 'rgba(232,160,96,0.7)' : 'rgba(200,90,58,0.7)'; g.beginPath(); g.arc(x, y, tw > 0.85 ? 0.8 : 0.55, 0, 6.2832); g.fill(); } } });
    /* embers and ash carried from the tower: few at the west door, a steady stream by the end */
    const n = round(70 * near); g.lineCap = 'round'; for (let k = 0; k < n; k++) { const f = A.em[k], x = ((W + 40 - (time * (30 + f.v * 50) + f.s * (W + 40) + cx * 1.2)) % (W + 40) + W + 40) % (W + 40) - 20, y = GY + 20 - ((time * (22 + f.v * 30) + f.y * 240) % 240) + sin(time * 2 + f.p) * 5;
      if (k % 3) { g.strokeStyle = sin(time * 9 + f.p) > 0 ? 'rgba(255,190,80,0.95)' : 'rgba(255,100,40,0.9)'; g.lineWidth = f.v > 0.7 ? 1.1 : 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2.2, y + 1); g.stroke(); } else { g.fillStyle = 'rgba(96,78,78,0.8)'; g.beginPath(); g.ellipse(x, y, 1.1, 0.5, time + k, 0, 6.2832); g.fill(); } } }
  if (X5 && X5.fire > 0) wCaFireFront(cx, X5);
  if (X5 && X5.st >= 2 && X5.st <= 3) wCaGauge(cx, X5);
  g.imageSmoothingEnabled = sm; }
/* the near layer: the rail of the choir along the foot of the frame, a stand of dead candles now and then; gone inside the tower */
function wCaForeSpr() { return wHdSpr('cafore', 1400, H, X => { const B = H, P = new Path2D(), lit = new Path2D(); P.rect(0, B - 4, 1400, 5); for (let x = 0; x < 1400; x += 46) { P.rect(x + 2, B - 15, 3.4, 12); P.moveTo(x + 5.4, B - 4); P.lineTo(x + 5.4, B - 9); P.quadraticCurveTo(x + 25.7, B - 22, x + 48, B - 9); P.lineTo(x + 48, B - 4); P.lineTo(x + 44, B - 4); P.lineTo(x + 44, B - 8); P.quadraticCurveTo(x + 25.7, B - 17, x + 9, B - 8); P.lineTo(x + 9, B - 4); P.closePath(); lit.rect(x + 4.6, B - 15, 0.8, 11); }
    P.rect(0, B - 17, 1400, 2.6); lit.rect(0, B - 17, 1400, 0.7);
    for (let k = 0; k < 5; k++) { const fx = 120 + k * 280 + hash(k, 960) * 80; P.rect(fx - 1.2, B - 52, 2.4, 40); P.rect(fx - 12, B - 53, 24, 2.2); for (const dx of [-10.6, 0, 10.6]) P.rect(fx + dx - 1.2, B - 62 - (dx ? 0 : 4), 2.4, 10 + (dx ? 0 : 4)); P.moveTo(fx - 8, B - 15); P.lineTo(fx, B - 22); P.lineTo(fx + 8, B - 15); P.closePath(); lit.rect(fx + 0.5, B - 52, 0.7, 36); }
    X.fillStyle = '#0a0307'; X.fill(P); X.fillStyle = 'rgba(255,130,70,0.5)'; X.fill(lit); X.fillStyle = '#040105'; X.fillRect(0, 0, 1400, 2.4); }); }
function wCaFore(off) { const S = WHDS, s = S.s, w = 1400, o = ((off % w) + w) % w, X5 = WX && WX.k === 'tower' ? WX : null; if (X5 && (X5.st >= 1 && X5.st <= 3 || X5.s > 0)) return; const sp = wCaForeSpr(); g.globalAlpha = 1 - S.nf * 0.86; for (let X = -o; X < W; X += w) g.drawImage(sp.c, round(X * s) / s, -VY, sp.w, sp.h); g.globalAlpha = 1; }
/* loose things stand on the nave floor: they go down with it when the climb starts, and have no place higher up */
function wCaProp(p, cx) { const X = WX; if (!X || X.k !== 'tower' || !WF.tw) return false; if (!(X.s > 0)) return X.st >= 1 && (p.x < X.x0 + 34 || p.x > X.x0 + 486); if (X.st >= 4 || X.s > H || p.x < X.x0 + 34 || p.x > X.x0 + 486) return true; g.save(); g.translate(0, X.s); try { wHdProp(p, cx); } finally { g.restore(); } return true; }
function wCaJobs() { Object.assign(WCAC, WCAT); const S = WHDS, J = f => () => { f(); return true; };
  S.caQ = [() => wCaSide(), () => wCaShaft(0), () => wCaShaft(1), () => wCaBelfry(), () => wCaPuff(2),  () => { for (const d of (WF.tw && WF.tw.led) || []) wCaLedge(d.w, 0); }, () => { for (const d of (WF.tw && WF.tw.led) || []) { wCaLedge(d.w, 1); wCaLedge(d.w, 2); } }];
  return [J(() => { S.sky = wCaSky(); }), J(() => { S.pl = { city: wCaCity() }; }), J(() => { S.items = wCaItems(); }), J(wCaForeSpr), J(wCaCenser), J(() => wCaPuff(0)), J(() => wCaPuff(1)), ...[0, 1, 2].map(v => J(() => wCaBanner(v))), ...WF.cages.filter(c => c.kind === 'chand').slice(0, 2).map(c => J(() => wCaHang(c)))]; }
WHDA.cathedral = { jobs: wCaJobs, between: wCaBetween, backFx: wCaBackFx, frontFx: wCaFrontFx, fore: wCaFore, plats: wCaPlats, prop: wCaProp };

/* ---------- the tower fire, version 5: one living body of flame ----------
   The fire is a field, not a row of shapes: F(x, u, t) = 1 - u / (local height) + noise that streams upward, sheared sideways more the higher it is.
   Its outline is F > 0, traced fresh every frame (marching squares, linked into closed loops, drawn as one smooth inked path); the hotter
   bands are the same field at higher values, so they follow the outline inward. Because the noise climbs through a falling slope, tongues
   stretch, lean, split and tear off as wisps that rise and shrink, and nothing in it has a straight edge.
   Local decoration only: it reads `time` and the tower state, uses its own number table (no random()), and changes nothing. */
const WFNZ = (() => { const a = new Float32Array(65536); let s = 90217; for (let i = 0; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; a[i] = s / 4294967296; } return a; })();
function wFn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = WFNZ, r0 = (yi & 255) << 8, r1 = ((yi + 1) & 255) << 8, c0 = xi & 255, c1 = (xi + 1) & 255, p = a[r0 + c0], q = a[r1 + c0]; const p2 = p + (a[r0 + c1] - p) * u, q2 = q + (a[r1 + c1] - q) * u; return p2 + (q2 - p2) * v; }
const WFI = { V: null, nx: 0, ny: 0, nxt: null, px: null, py: null, st: null, lp: new Float32Array(8192), env: new Float32Array(512), ph: new Float32Array(512) };
function wFiGrid(nx, ny) { const I = WFI, n = (nx + 1) * (ny + 1); if (!I.V || I.V.length < n) { I.V = new Float32Array(n); I.nxt = new Int32Array(n * 2); I.px = new Float32Array(n * 2); I.py = new Float32Array(n * 2); I.st = new Int32Array(n * 2); } I.nx = nx; I.ny = ny; return I.V; }
/* the outline(s) of V > T as one path of smooth closed loops; grid origin (ox, oy), cell c */
function wFiPath(T, ox, oy, c) { const I = WFI, V = I.V, nx = I.nx, ny = I.ny, w = nx + 1, nxt = I.nxt, px = I.px, py = I.py, st = I.st, P = new Path2D(); let ns = 0, lp = I.lp;
  nxt.fill(-1, 0, w * (ny + 1) * 2);
  for (let j = 0; j < ny; j++) { let o = j * w, a = V[o], d = V[o + w]; for (let i = 0; i < nx; i++, o++) { const b = V[o + 1], e = V[o + w + 1], A = a > T, B = b > T, E = e > T, D = d > T, k = (A ? 8 : 0) | (B ? 4 : 0) | (E ? 2 : 0) | (D ? 1 : 0);
      if (k && k !== 15) { const eT = o * 2, eL = eT + 1, eR = eT + 3, eB = (o + w) * 2;
        if (A !== B) { px[eT] = ox + (i + (T - a) / (b - a)) * c; py[eT] = oy + j * c; }
        if (A !== D) { px[eL] = ox + i * c; py[eL] = oy + (j + (T - a) / (d - a)) * c; }
        if (B !== E) { px[eR] = ox + (i + 1) * c; py[eR] = oy + (j + (T - b) / (e - b)) * c; }
        if (D !== E) { px[eB] = ox + (i + (T - d) / (e - d)) * c; py[eB] = oy + (j + 1) * c; }
        switch (k) {
          case 1: nxt[eL] = eB; st[ns++] = eL; break; case 2: nxt[eB] = eR; st[ns++] = eB; break; case 3: nxt[eL] = eR; st[ns++] = eL; break; case 4: nxt[eR] = eT; st[ns++] = eR; break;
          case 5: nxt[eL] = eB; st[ns++] = eL; nxt[eR] = eT; st[ns++] = eR; break; case 6: nxt[eB] = eT; st[ns++] = eB; break; case 7: nxt[eL] = eT; st[ns++] = eL; break; case 8: nxt[eT] = eL; st[ns++] = eT; break;
          case 9: nxt[eT] = eB; st[ns++] = eT; break; case 10: nxt[eT] = eL; st[ns++] = eT; nxt[eB] = eR; st[ns++] = eB; break; case 11: nxt[eT] = eR; st[ns++] = eT; break; case 12: nxt[eR] = eL; st[ns++] = eR; break;
          case 13: nxt[eR] = eB; st[ns++] = eR; break; default: nxt[eB] = eL; st[ns++] = eB; } }
      a = b; d = e; } }
  for (let s = 0; s < ns; s++) { let e = st[s], n = 0; if (nxt[e] < 0) continue; while (e >= 0 && nxt[e] >= 0) { if (n * 2 + 2 > lp.length) { const l2 = new Float32Array(lp.length * 2); l2.set(lp); lp = I.lp = l2; } lp[n * 2] = px[e]; lp[n * 2 + 1] = py[e]; n++; const q = nxt[e]; nxt[e] = -1; e = q; }
    if (n < 4) continue; let lx = lp[n * 2 - 2], ly = lp[n * 2 - 1]; P.moveTo((lx + lp[0]) / 2, (ly + lp[1]) / 2);
    for (let i = 0; i < n; i++) { const x = lp[i * 2], y = lp[i * 2 + 1], i2 = i + 1 < n ? i + 1 : 0, nx2 = lp[i2 * 2], ny2 = lp[i2 * 2 + 1], ax = x - lx, ay = y - ly, bx = nx2 - x, by = ny2 - y, dt = ax * bx + ay * by, mx = (x + nx2) / 2, my = (y + ny2) / 2;
      if (dt < 0 && dt * dt > 0.09 * (ax * ax + ay * ay) * (bx * bx + by * by)) { P.lineTo(x, y); P.lineTo(mx, my); } else P.quadraticCurveTo(x, y, mx, my); lx = x; ly = y; } P.closePath(); }
  return P; }
/* fill the grid with a flame: shaft-local x from xa (cell c), base line yb (screen y), height hh above it, body down to yb + below.
   o: sx, sy = size of the streaming tongues, v = their climb in px/s, a = how torn, sway = lean in px, ew = width of the tall groups, e0 = the low runs,
   lob = rolling of the body at and below the base, dep = how much hotter at the foot, z = the pattern's scale (a small flame is the big one seen from afar), tp = px over which the ends sink to nothing */
function wFiFlame(xa, nx, yb, hh, below, c, sd, t, o) { const ny = Math.ceil((hh * 1.42 + below) / c) + 1, V = wFiGrid(nx, ny), w = nx + 1, I = WFI, env = I.env, ph = I.ph, ytop = yb + below - ny * c, sx = o.sx, sy = o.sy, vv = o.v, am = o.a, sway = o.sway, lob = o.lob || 0, dep = o.dep || 1, z = o.z || 1, tp = o.tp || 0, sink = o.sink ? o.sink * Math.min(1, hh / 150) : 0, hv = hh * z, ih = 1 / hv;
  for (let i = 0; i <= nx; i++) { const X = (xa + i * c) * z, e = wFn(X / o.ew + sd, t * 0.42 + sd * 3.1), e2 = wFn(X / (o.ew * 0.37) + sd * 5, t * 0.9 + sd); env[i] = hv * Math.min(1, o.e0 + 1.45 * e * e + 0.36 * e2 * e2) * (tp ? Math.max(0.02, Math.min(1, Math.min(i, nx - i) * c / tp - 0.2)) : 1); ph[i] = wFn(X / 130 + sd * 2, t * 0.35) * 12.566; }
  for (let j = 0; j <= ny; j++) { const u = (yb - ytop - j * c) * z, k = u * ih, o0 = j * w;
    const lw = lob && u < 26 ? (u <= 0 ? 1 : 1 - u / 26) * lob : 0, ly1 = (u - t * 19) / 36 + sd, ly2 = (u - t * 34) / 17 + sd * 4;
    if (u <= 0) { const dv = 1 + dep * Math.min(1, -u / (below * z)) - (sink ? Math.max(0, -u / z - sink) * 0.05 : 0), cw = o.cur ? o.cur * Math.min(1, -u / 16) : 0, cy = (u - t * 7) / 52 + sd * 2; for (let i = 0; i <= nx; i++) { const X = (xa + i * c) * z; V[o0 + i] = (tp && env[i] < hv * 0.05 ? -1 : dv) + (cw ? (wFn(X / 120 - t * 0.11 + sd, cy) - 0.56) * cw : 0) + (lw ? (wFn(X / 58 + sd, ly1) - 0.5) * lw + (wFn(X / 23 - t * 0.3, ly2) - 0.5) * lw * 0.4 : 0); } continue; }
    const r = 0.16 + 0.84 * Math.min(1, k * 2.4), yy1 = (u - t * vv) / sy + sd * 7, yy2 = (u - t * vv * 1.6) / (sy * 0.36) + sd * 13, yw = (u - t * vv * 0.7) / 64, k2 = k * k;
    for (let i = 0; i <= nx; i++) { const X = (xa + i * c) * z, wp = (Math.sin(u * 0.043 - t * 3.3 + ph[i]) * 0.5 * k + (wFn(X / 58 + sd * 9, yw) - 0.5) * 1.5 * (k + k2)) * sway, n1 = wFn((X + wp) / sx, yy1), n2 = wFn((X + wp * 1.3) / (sx * 0.38), yy2);
      const q = u / env[i]; V[o0 + i] = 1 - q - (q > 1 ? (q - 1) * 1.5 : 0) + ((n1 - 0.5) * am + (n2 - 0.5) * am * (0.36 + 0.34 * k)) * r + (lw ? (wFn(X / 58 + sd, ly1) - 0.5) * lw + (wFn(X / 23 - t * 0.3, ly2) - 0.5) * lw * 0.4 : 0); } }
  for (let i = 0; i <= nx; i++) { V[i] = -9; V[ny * w + i] = -9; } for (let j = 0; j <= ny; j++) { V[j * w] = -9; V[j * w + nx] = -9; }
  return ytop; }
/* bands: [threshold, fill, ink, ink width] from the outside in */
function wFiDraw(B, ox, oy, c) { g.lineJoin = 'round'; for (const b of B) { const P = wFiPath(b[0], ox, oy, c); g.fillStyle = b[1]; g.fill(P); if (b[2]) { g.strokeStyle = b[2]; g.lineWidth = b[3] || 0.8; g.stroke(P); } } }
const WFIB = { small: [[0, '#a01c10', '#2a0606', 0.6], [0.26, '#f0641a'], [0.52, '#ffb030'], [0.8, '#ffe070'], [1.06, '#fffbe6']], back: [[0, '#7a120c', '#2a0606', 0.9], [0.17, '#b8241a'], [0.36, '#e8541a'], [0.57, '#ff8a2a'], [0.8, '#ffc040'], [1.06, '#ffd868'], [1.34, '#ffe890']],
  front: [[0, '#8a160e', '#240505', 1], [0.2, '#c8301a'], [0.42, '#f0641a'], [0.7, '#ff8a2a'], [1.04, '#ffb030'], [1.36, '#ffd060'], [1.7, '#ffe890']] };
/* smoke: dark billows going up the shaft behind everything, lit from under */
function wFiSmoke(x0, f, FY) { const c = 8, nx = 59, top = -VY - 8, ny = Math.ceil((FY - 30 - top) / c), V = wFiGrid(nx, ny), w = nx + 1, t = time, hgt = ny * c;
  for (let j = 0; j <= ny; j++) { const y = top + j * c, up = (FY - y) / hgt, o0 = j * w, lim = f * 1.15 - up, dens = (lim > 0.25 ? 1 : Math.max(0, lim * 4)) * (0.5 + 0.5 * Math.min(1, up * 5));
    for (let i = 0; i <= nx; i++) { const X = i * c, wv = Math.sin(y * 0.021 + t * 0.8 + X * 0.006) * 16; V[o0 + i] = (wFn((X + wv) / 74, (y + t * 30) / 96) * 0.72 + wFn((X - wv) / 31 + 5, (y + t * 47) / 40) * 0.36) * dens; } }
  for (let i = 0; i <= nx; i++) { V[i] = -9; V[ny * w + i] = -9; } for (let j = 0; j <= ny; j++) { V[j * w] = -9; V[j * w + nx] = -9; }
  const G = (r, gg, b, a, r2, g2, b2, a2) => wHdLg(g, 0, top, 0, FY - 30, [0, 'rgba(' + r + ',' + gg + ',' + b + ',' + a + ')', 0.45, 'rgba(' + r + ',' + gg + ',' + b + ',' + a + ')', 1, 'rgba(' + r2 + ',' + g2 + ',' + b2 + ',' + a2 + ')']);
  g.fillStyle = G(16, 8, 12, 0.6, 70, 28, 20, 0.5); g.fill(wFiPath(0.42, x0 + 24, top, c)); g.fillStyle = G(34, 17, 19, 0.6, 112, 46, 26, 0.5); g.fill(wFiPath(0.54, x0 + 24, top, c)); g.fillStyle = G(52, 27, 27, 0.55, 150, 66, 32, 0.45); g.fill(wFiPath(0.66, x0 + 24, top, c)); }
/* the three big bodies (smoke, back fire, front sea) are each drawn on a canvas of their own at display size and shown from there every frame;
   one of them is redrawn per frame in turn (WFIL.n frames apart: each moves at 60 / n pictures a second), so a frame pays for one body, not three */
const WFIL = { n: 0 /* 0 = by scale: every 3rd frame at 3x and up, every 2nd below; 1 = all three every frame */, k: 0, L: {} };
function wFiLayer(name, turn, x0, draw) { const s = HIRES_NOW, w = Math.ceil(520 * s), h = Math.ceil(H * s); let L = WFIL.L[name]; if (!L) L = WFIL.L[name] = { c: mk(2, 2), x: null, t: -9 };
  if (L.c.width !== w || L.c.height !== h) { L.c.width = w; L.c.height = h; L.x = L.c.getContext('2d'); L.t = -9; } const n = WFIL.n || (s >= 3 ? 3 : 2);
  if (n < 2 || WFIL.k % n === turn % n || !(Math.abs(time - L.t) < 0.5)) { const q = L.x, g0 = g; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(s, 0, 0, s, 0, VY * s); g = q; try { q.save(); draw(); q.restore(); } finally { g = g0; } L.t = time; }
  const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(L.c, Math.round(x0 * s) / s, -VY, w / s, h / s); g.imageSmoothingEnabled = sm; }
function wFiFree() { for (const k in WFIL.L) WFIL.L[k].c.width = WFIL.L[k].c.height = 1; WFIL.L = {}; }
/* behind the climbers: light on the stone, smoke, the tall body of the fire between the piers */
function wCaFireBack(cx, X) { const f = X.fire, x0 = X.x0 - cx, FY = GY + 3, fl = wCaFl(); if (f <= 0) return; WFIL.k++;
  g.save(); g.beginPath(); g.rect(x0 + 26, -VY, 468, H); g.clip();
  g.globalCompositeOperation = 'lighter'; g.fillStyle = wHdLg(g, 0, FY - 250 * f, 0, FY, [0, 'rgba(255,96,32,0)', 0.5, 'rgba(255,96,32,' + (0.2 * f * fl).toFixed(3) + ')', 1, 'rgba(255,130,50,' + (0.62 * f * fl).toFixed(3) + ')']); g.fillRect(x0, FY - 250 * f, 520, 250 * f);
  for (const [px, d] of [[x0 + 26, 1], [x0 + 494, -1]]) { g.fillStyle = wHdLg(g, px, 0, px + d * 14, 0, [0, 'rgba(255,150,70,' + (0.4 * f * fl).toFixed(3) + ')', 1, 'rgba(255,120,50,0)']); g.fillRect(d > 0 ? px : px - 14, FY - 210 * f, 14, 210 * f); }
  g.globalCompositeOperation = 'source-over';
  wFiLayer('sm', 0, x0, () => wFiSmoke(0, f, FY));
  wFiLayer('bk', 1, x0, () => { const c = WFIO.back.c, ytop = wFiFlame(20, Math.ceil(480 / c), FY + (1 - f) * (1 - f) * 56, 150 * f, 8 + 38 * f, c, 1.7, time, WFIO.back); wFiDraw(WFIB.back, 20, ytop, c); });
  for (let k = 0; k < 6; k++) wHdGlow(x0 + 40 + k * 88 + sin(time * 2.3 + k * 1.7) * 14, FY - 14, 90 + 12 * sin(time * 9 + k * 2), '255,130,46', 0.12 * f * fl);
  g.restore(); }
const WFIO = { small: { sx: 20, sy: 80, v: 150, a: 1.3, sway: 12, ew: 40, e0: 0.3, dep: 0.5, z: 4, tp: 5 }, back: { c: 3, sx: 21, sy: 100, v: 122, a: 1.3, sway: 15, ew: 46, e0: 0.13, dep: 0.12, lob: 0.7, sink: 26 }, front: { c: 3, sx: 17, sy: 54, v: 104, a: 1.5, sway: 9, ew: 40, e0: 0.16, lob: 0.8, dep: 0.4, cur: 1.3 } };
/* in front of the feet: the rolling sea of it down to the foot of the frame, its tongues over the lowest landings; embers; the heat on whoever is near */
function wCaFireFront(cx, X) { const f = X.fire, x0 = X.x0 - cx, FY = GY + 3, fl = wCaFl(), B = H - VY; if (f <= 0) return; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  g.save(); g.beginPath(); g.rect(x0, -VY, 520, H); g.clip();
  wFiLayer('fr', 2, x0, () => { const x0 = 0; g.beginPath(); g.rect(0, -VY, 520, H); g.clip(); g.lineJoin = 'round';
  { const c = WFIO.front.c, yb = FY + 17 + (1 - min(1, f * 1.5)) * (B - FY), ytop = wFiFlame(-3, Math.ceil(528 / c), yb, 60 * f, B - yb + 6, c, 6.3, time, WFIO.front); wFiDraw(WFIB.front, x0 - 3, ytop, c); }
  /* bubbles of heat breaking on the sea: a bright swell, then a ring that opens and goes */
  for (let k = 0; k < 7; k++) { const c0 = time * (0.42 + (k % 3) * 0.09) + k * 0.37, cyc = c0 % 1, sd = floor(c0) * 7 + k, bx = x0 + 24 + hash(sd, 31) * 472, by = FY + 34 + hash(sd, 32) * (B - FY - 40), r = 1.5 + cyc * 7; if (f < 0.9) break;
    if (cyc < 0.62) { g.fillStyle = '#ffd060'; g.beginPath(); g.ellipse(bx, by, r * 1.25, r * 0.62, 0, 0, 6.2832); g.fill(); g.fillStyle = '#fff4c8'; g.beginPath(); g.ellipse(bx, by - r * 0.1, r * 0.8, r * 0.36, 0, 0, 6.2832); g.fill(); }
    else { g.strokeStyle = 'rgba(255,244,200,' + (1 - (cyc - 0.62) / 0.38).toFixed(3) + ')'; g.lineWidth = 1.1 - (cyc - 0.62) * 2; g.beginPath(); g.ellipse(bx, by, r * 1.5, r * 0.7, 0, 0, 6.2832); g.stroke(); for (let q = 0; q < 3; q++) { const a = q * 2.1 + k, d = (cyc - 0.62) * 34; g.fillStyle = '#ffe890'; g.beginPath(); g.ellipse(bx + cos(a) * d * 0.8, by - 3 - d + d * d * 0.045, 0.9, 0.9, 0, 0, 6.2832); g.fill(); } } } });
  g.restore(); wCaHeat(cx, X);
  for (let k = 0; k < 3; k++) wHdEmbers(x0 + 100 + k * 160, FY + 4, 150, 170 + (k % 2) * 80, round(12 * f), 71 + k * 5, (k % 2 ? 0.5 : -0.5));
  for (let k = 0; k < 10; k++) { const cyc = (time * 0.09 + hash(k, 81)) % 1, x = x0 + 30 + hash(k, 82) * 460 + sin(time * 0.9 + k) * 10; g.fillStyle = k % 2 ? 'rgba(208,44,18,0.85)' : 'rgba(255,176,48,0.85)'; g.beginPath(); g.ellipse(x, cyc * GY, 0.8, 0.55, time + k, 0, 6.2832); g.fill(); }
  g.fillStyle = 'rgba(255,90,30,' + (0.05 * f * fl).toFixed(3) + ')'; g.globalCompositeOperation = 'lighter'; g.fillRect(0, -VY, W, H); g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = sm; }
/* a small fire (brazier, banner, burning landing): the same flame, small */
function wCaSmall(xa, xb, yb, hh, sd) { const c = 1.25, nx = Math.ceil((xb - xa + 6) / c), s2 = (sd * 0.137) % 37, O = WFIO.small; O.z = 118 / hh; const ytop = wFiFlame(0, nx, yb, hh, 2.5, c, s2, time * 1.15 + s2, O); wFiDraw(WFIB.small, xa - 3, ytop, c); }
/* the heat on whoever is near it: a warm light from below that grows as the fire comes up under the feet */
function wCaHeat(cx, X) { const f = X.fire, FY = GY + 3; if (f <= 0) return; g.globalCompositeOperation = 'color-dodge'; const sp = wHdSpr('caheat', 64, 64, Q => { Q.fillStyle = wHdRg(Q, 32, 46, 0, 32, [0, 'rgba(255,150,60,0.9)', 0.5, 'rgba(255,110,40,0.45)', 1, 'rgba(255,90,30,0)']); Q.fillRect(0, 0, 64, 64); });
  for (const h of heroes) { if (!h || h.st === 'dead') continue; const d = FY - h.y, k = f * clamp(1 - d / 190, 0, 1); if (k <= 0.02) continue; const fl = wCaFl(); g.globalCompositeOperation = 'color-dodge'; g.globalAlpha = min(1, (0.2 + 0.8 * k) * fl); g.drawImage(sp.c, h.x - cx - 34, h.y - 70, 68, 96); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.28 * k * k * fl; g.drawImage(sp.c, h.x - cx - 26, h.y - 40, 52, 62); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }

/* ================= act 4: the crypt under the bell (hi-res) =================
   The same bays as the nave above it, in cold stone: ossuary arches glowing from the bones up, burial shelves over every slot,
   a dado of skulls, roots through the vault, and the pit under the bell with its shaft of light and the rope. */
const WCRT = { ink: '#03050a', hz: '40,90,170', rim: '#8ac8ff', w: '60,130,255', t: '#16407a', g: ['#081226', '#0c1c3a', '#16407a', '#2a78c8', '#123058', '#5ab8f0', '#e8fbff'], ban: 0 };
const WCRP = 990, wCrIn = x => abs(x - WCRP) < 112;
/* a skull seen small and many times: cranium, jaw, two sockets */
function wCrSk(X, x, y, r, c, ink) { X.fillStyle = ink || WCAC.ink; X.beginPath(); X.ellipse(x, y, r + 0.5, r * 0.95 + 0.5, 0, 0, 6.2832); X.rect(x - r * 0.62 - 0.4, y + r * 0.4, r * 1.24 + 0.8, r * 0.9); X.fill(); X.fillStyle = c; X.beginPath(); X.ellipse(x, y, r, r * 0.95, 0, 0, 6.2832); X.rect(x - r * 0.62, y + r * 0.4, r * 1.24, r * 0.7); X.fill();
  X.fillStyle = 'rgba(255,255,255,0.3)'; X.beginPath(); X.ellipse(x + r * 0.3, y - r * 0.4, r * 0.4, r * 0.3, 0, 0, 6.2832); X.fill(); X.fillStyle = '#04060c'; X.beginPath(); X.ellipse(x - r * 0.4, y + r * 0.1, r * 0.27, r * 0.33, 0, 0, 6.2832); X.ellipse(x + r * 0.4, y + r * 0.1, r * 0.27, r * 0.33, 0, 0, 6.2832); X.rect(x - 0.2, y + r * 0.5, 0.4, r * 0.4); X.fill(); }
/* an ossuary arch: behind iron bars three shelves of skulls, lit cold from below */
function wCrWin(X, wx, k) { const st = wHdM(MSTONE), bn = wHdM(MBONE), Fr = wCaArch(new Path2D(), wx, 26.4, 74, 175), G = wCaArch(new Path2D(), wx, 21.6, 74, 172), Sl = new Path2D();
  X.fillStyle = 'rgba(0,0,0,0.4)'; X.save(); X.translate(-2, 2); X.fill(Fr); X.restore(); wHdToonR(X, Fr, st(3), wMix(st(5), WCAC.rim, 0.3), st(1), 0.8, 1.1, 1); X.fillStyle = wHdLg(X, 0, 30, 0, 172, [0, '#02030a', 0.45, '#06102a', 0.8, '#123c80', 1, '#2a78c8']); X.fill(G); X.save(); X.clip(G);
  X.fillStyle = wHdRg(X, wx, 176, 4, 70, [0, 'rgba(150,220,255,0.6)', 0.5, 'rgba(60,140,255,0.25)', 1, 'rgba(60,140,255,0)']); X.fillRect(wx - 24, 100, 48, 74);
  for (let r = 0; r < 3; r++) { const y = 104 + r * 26; for (let q = -3; q <= 3; q++) { if (hash(k * 7 + q, r + 1040) < 0.12) continue; wCrSk(X, wx + q * 6.6 + (r % 2 ? 0 : 0.8), y - 3.6, 2.9, wMix(bn(3 + (hash(q + k, r) < 0.4 ? 1 : 0)), '#5ab8f0', 0.25 + r * 0.12)); } X.fillStyle = st(1); X.fillRect(wx - 23, y, 46, 2.6); X.fillStyle = wMix(st(4), WCAC.rim, 0.4); X.fillRect(wx - 23, y, 46, 0.7); X.fillStyle = 'rgba(0,0,0,0.5)'; X.fillRect(wx - 23, y + 2.6, 46, 3); }
  X.strokeStyle = 'rgba(3,5,10,0.85)'; X.lineWidth = 1.1; X.beginPath(); for (let q = -2; q <= 2; q++) { X.moveTo(wx + q * 7.6, 30); X.lineTo(wx + q * 7.6, 172); } X.moveTo(wx - 23, 86); X.lineTo(wx + 23, 86); X.stroke(); X.strokeStyle = 'rgba(138,200,255,0.3)'; X.lineWidth = 0.4; X.beginPath(); for (let q = -2; q <= 2; q++) { X.moveTo(wx + q * 7.6 + 0.6, 30); X.lineTo(wx + q * 7.6 + 0.6, 172); } X.stroke();
  X.fillStyle = wHdLg(X, wx - 22, 0, wx - 12, 0, [0, 'rgba(0,0,0,0.7)', 1, 'rgba(0,0,0,0)']); X.fillRect(wx - 22, 30, 10, 144); X.restore();
  wHdRR(Sl, wx - 31, 175, 62, 6, 0.8); wHdToonR(X, Sl, st(3), st(5), st(1), 0.7, 1, 1); }
/* burial shelves: three recesses one over the other, skulls or a body laid out in each */
function wCrLoc(X, x) { const st = wHdM(MSTONE), bn = wHdM(MBONE), Fr = new Path2D(); wHdRR(Fr, x - 23, 57, 46, 61, 0.8); wHdToonR(X, Fr, st(1), st(3), st(0), 0.7, 1, 1);
  for (let r = 0; r < 3; r++) { const y0 = 60 + r * 20, v = hash(x, r + 1050); X.fillStyle = wHdLg(X, 0, y0, 0, y0 + 15, [0, '#020308', 1, '#081226']); X.fillRect(x - 20, y0, 40, 15); X.fillStyle = 'rgba(0,0,0,0.55)'; X.fillRect(x - 20, y0, 40, 3.4); X.fillRect(x - 20, y0, 3, 15);
    if (v < 0.55) for (let q = 0; q < 3; q++) wCrSk(X, x - 13 + q * 7.4, y0 + 10.6, 3, bn(3 + (q + r) % 2)); else if (v < 0.9) { wCrSk(X, x - 14, y0 + 10.6, 3, bn(4)); wHdBone(X, x - 9, y0 + 12.6, x + 15, y0 + 12.6, 1.2, 2); X.strokeStyle = bn(3); X.lineWidth = 0.6; X.beginPath(); for (let q = 0; q < 5; q++) { X.moveTo(x - 6 + q * 2.4, y0 + 12); X.lineTo(x - 6 + q * 2.4, y0 + 8.6); } X.stroke(); }
    X.fillStyle = wMix(st(5), WCAC.rim, 0.35); X.fillRect(x - 20, y0 + 15, 40, 0.7); } }
/* a tomb chest on the floor; every other one has its lid pushed aside */
function wCrSarc(X, x, n) { const st = wHdM(MSTONE), B = new Path2D(), Pl = new Path2D(), Ld = new Path2D(); X.fillStyle = 'rgba(0,0,0,0.4)'; X.beginPath(); X.ellipse(x, GY + 0.6, 28, 1.8, 0, 0, 6.2832); X.fill();
  wHdRR(Pl, x - 24, GY - 4.4, 48, 5, 0.6); wHdToonR(X, Pl, st(2), st(4), st(1), 0.6, 0.9, 1); wHdRR(B, x - 21, GY - 17, 42, 13, 0.6); wHdToonR(X, B, st(3), st(5), st(1), 0.7, 1, 1);
  for (let q = 0; q < 5; q++) { const ax = x - 16 + q * 8, A = wCaArch(new Path2D(), ax, 2.6, GY - 11.6, GY - 5.6); X.fillStyle = wHdA(st(0), 0.85); X.fill(A); }
  X.save(); if (n % 2 === 0) { X.translate(x + 5, GY - 18.4); X.rotate(-0.14); X.translate(-x, -(GY - 18.4)); X.fillStyle = '#020308'; X.fillRect(x - 21, GY - 17.6, 10, 1.6); } wHdRR(Ld, x - 23.4, GY - 21.4, 46.8, 4.8, 1); wHdToonR(X, Ld, st(3), wMix(st(5), WCAC.rim, 0.4), st(1), 0.7, 1, 1); X.fillStyle = wHdA(st(0), 0.7); X.fillRect(x - 6, GY - 20, 12, 0.7); X.fillRect(x - 0.4, GY - 21, 0.8, 3.6); X.restore(); }
/* the dado: a string course and three courses of skulls set in the wall */
function wCrDado(X, xa, xb) { const st = wHdM(MSTONE), bn = wHdM(MBONE), a = floor(xa / 7) * 7 - 7, S = new Path2D(); X.fillStyle = '#04060e'; X.fillRect(xa, 189, xb - xa, 21);
  for (let r = 0; r < 3; r++) for (let x = a + (r % 2) * 3.5; x < xb + 7; x += 7) { const h0 = hash(floor(x), r + 1060); if (h0 < 0.07) continue; wCrSk(X, x, 193 + r * 6.4, 2.7, wMix(bn(2 + (h0 > 0.6 ? 1 : 0) + (h0 > 0.9 ? 1 : 0)), '#16407a', 0.3 + r * 0.08), '#02040a'); }
  X.fillStyle = wHdLg(X, 0, 189, 0, 210, [0, 'rgba(2,4,10,0.55)', 0.4, 'rgba(2,4,10,0)', 1, 'rgba(2,4,10,0.35)']); X.fillRect(xa, 189, xb - xa, 21);
  S.rect(xa - 2, 185.6, xb - xa + 4, 3.6); wHdToonR(X, S, st(3), wMix(st(5), WCAC.rim, 0.3), st(1), 0.6, 0.8, 1); X.fillStyle = st(2); X.fillRect(xa, 209.6, xb - xa, 4.6); X.fillStyle = st(4); X.fillRect(xa, 209.6, xb - xa, 0.6);
  /* earth and rubble swept against the foot of it */
  for (let k = floor(xa / 46); k * 46 < xb + 30; k++) { if (hash(k, 1070) < 0.4) continue; const x = k * 46 + hash(k, 1071) * 30, w = 12 + hash(k, 1072) * 14, hh = 4 + hash(k, 1073) * 6, P = new Path2D(); P.moveTo(x - w, GY + 1); P.quadraticCurveTo(x - w * 0.5, GY - hh * 0.5, x - w * 0.2, GY - hh); P.quadraticCurveTo(x + w * 0.1, GY - hh * 0.6, x + w * 0.4, GY - hh * 0.8); P.quadraticCurveTo(x + w * 0.8, GY - hh * 0.3, x + w, GY + 1); P.closePath(); wHdToonR(X, P, '#12264a', '#2a5a9a', '#0a1630', 0.6, 0.8, 1); } }
/* the face of the floor under the lip: a course of skulls let into it */
function wCrFace(X, xa, xb) { const bn = wHdM(MBONE), a = floor(xa / 8) * 8 - 8; X.fillStyle = 'rgba(2,4,10,0.6)'; X.fillRect(xa, GY + 9.4, xb - xa, 8); for (let x = a; x < xb + 8; x += 8) if (hash(x, 1080) > 0.1) wCrSk(X, x + 4, GY + 12.8, 2.9, wMix(bn(2), '#0c1c3a', 0.5), '#02040a'); }
/* the pit under the bell: the wall broken through, ledges of coffins end-on going back into the dark, the shaft of light from the tower */
function wCrPit(X) { const st = wHdM(MSTONE), wl = wHdM(MWALL), x0 = WCRP - 106, x1 = WCRP + 106, edge = (y, sd) => 6 + 4 * sin((y + 76) * 0.11 + sd) + 3 * sin((y + 76) * 0.37 + sd * 2) + (hash((y + 76) >> 3, sd + 1500) - 0.5) * 6, P = new Path2D(), TOP = -VY - 4, BOT = GY + 1;
  P.moveTo(x0 + edge(TOP, 1), TOP); for (let y = TOP; y <= BOT; y += 4) P.lineTo(x0 + edge(y, 1), y); for (let y = BOT; y >= TOP; y -= 4) P.lineTo(x1 - edge(y, 4), y); P.closePath();
  X.save(); X.lineJoin = 'round'; X.strokeStyle = WCAC.ink; X.lineWidth = 9; X.stroke(P); X.strokeStyle = st(2); X.lineWidth = 6.4; X.stroke(P); X.strokeStyle = st(1); X.lineWidth = 3; X.stroke(P); X.restore();
  X.fillStyle = wHdLg(X, 0, TOP, 0, BOT, [0, '#010206', 0.6, '#03060f', 1, '#081226']); X.fill(P); X.save(); X.clip(P);
  /* broken ends of the courses catching the light along the right lip */
  X.strokeStyle = wMix(st(4), WCAC.rim, 0.4); X.lineWidth = 0.8; X.beginPath(); for (let y = TOP; y < BOT; y += 9) { const ex = x1 - edge(y, 4); X.moveTo(ex, y); X.lineTo(ex - 0.4, y + 5); } X.stroke();
  for (const [ty, ins, cw, ch, t, rows] of [[94, 50, 9, 5, 0, 4], [138, 30, 13, 7, 1, 4], [182, 12, 19, 10, 2, 3]]) { const a = x0 + ins, b = x1 - ins, c0 = wMix('#0a1630', wl(3), 0.3 + t * 0.2), c1 = wMix('#16306a', st(4), 0.25 + t * 0.25);
    for (let r = rows - 1; r >= 0; r--) for (let x = a + 2 + (r % 2) * (cw / 2), k = 0; x + cw < b - 1; x += cw + 2, k++) { if (hash(k + r * 31, ty + 76) < (r > 1 ? 0.5 : r ? 0.22 : 0.08)) continue; const y = ty - (r + 1) * (ch + 1), C = new Path2D(); wHdRR(C, x, y, cw, ch, 0.6); X.strokeStyle = '#010206'; X.lineWidth = 0.9; X.stroke(C); X.fillStyle = wHdLg(X, 0, y, 0, y + ch, [0, c1, 0.25, c0, 1, wMix(c0, '#010206', 0.5)]); X.fill(C); if (ch > 6 && hash(k, r + ty + 76) < 0.5) { X.fillStyle = c1; X.fillRect(x + cw / 2 - 0.4, y + 2, 0.8, ch - 4); X.fillRect(x + cw / 2 - 2.4, y + 3.4, 4.8, 0.8); } }
    X.fillStyle = c0; X.fillRect(a, ty, b - a, 2.4); X.fillStyle = c1; X.fillRect(a, ty, b - a, 0.7); X.fillStyle = 'rgba(0,0,0,0.6)'; X.fillRect(a, ty + 2.4, b - a, 4); }
  /* the light */
  X.globalCompositeOperation = 'lighter'; { const Lp = new Path2D(); Lp.moveTo(WCRP - 15, TOP); Lp.lineTo(WCRP + 15, TOP); Lp.lineTo(WCRP + 15, 120); Lp.lineTo(WCRP + 24, BOT); Lp.lineTo(WCRP - 24, BOT); Lp.lineTo(WCRP - 15, 120); Lp.closePath(); X.save(); X.clip(Lp); X.fillStyle = wHdLg(X, WCRP - 24, 0, WCRP + 24, 0, [0, 'rgba(190,214,255,0)', 0.3, 'rgba(190,214,255,0.2)', 0.5, 'rgba(232,240,255,0.3)', 0.7, 'rgba(190,214,255,0.2)', 1, 'rgba(190,214,255,0)']); X.fillRect(WCRP - 24, TOP, 48, BOT - TOP); X.restore(); }
  X.fillStyle = wHdRg(X, WCRP, BOT, 2, 40, [0, 'rgba(200,224,255,0.4)', 1, 'rgba(120,170,255,0)']); X.fillRect(WCRP - 40, BOT - 24, 80, 26); X.globalCompositeOperation = 'source-over'; X.restore(); }
function wCrItems() { const I = [], F = WF, D = F.whd, add = (x0, x1, f) => I.push({ x0, x1, f });
  add(0, L, (X, xa, xb) => wCaWall(X, xa, xb)); add(0, L, (X, xa, xb) => wCaTrif(X, xa, xb));
  for (let bx = T.wins[0] - 210; bx < L + 105; bx += 210) add(bx - 106, bx + 106, X => wCaBay(X, bx));
  add(0, L, (X, xa, xb) => wCrDado(X, xa, xb));
  F.amb.wn.forEach((wx, k) => { if (!wCrIn(wx)) add(wx - 34, wx + 34, X => wCrWin(X, wx, k)); });
  for (const s of D.slots) if (!wCrIn(s.x)) add(s.x - 25, s.x + 25, X => wCrLoc(X, s.x));
  for (const px of D.PILS) add(px - 24, px + 24, X => wCaPier(X, px));
  for (const px of D.PILS) for (const sg of [-1, 1]) if (px + sg * 26 > 2 && px + sg * 26 < L - 2 && hash(px, sg + 3) < 0.7) add(px - 40, px + 40, X => wHdWeb(X, px + sg * 11, 59, sg, 19));
  for (const s of D.slots) { const x = s.x, k = s.kind; if (wCrIn(x)) continue; if (k === 'sconce') add(x - 8, x + 8, X => wHdSconce(X, x)); else if (k === 'niche') add(x - 18, x + 18, X => wHdNiche(X, x, s.n)); else if (k === 'sarc') add(x - 30, x + 30, X => wCrSarc(X, x, s.n)); }
  for (const q of F.cand) { const yb = q.y > 180 ? GY : q.y > 150 ? 168 : q.y + 5; add(q.x - 4, q.x + 4, X => wHdCandle(X, q.x - 0.9, yb, max(1.5, yb - q.y - 1))); }
  for (const [bx] of T.lights) add(bx - 12, bx + 12, X => wHdBrazier(X, bx));
  add(L - 80, L, X => wHdGate(X)); add(WCRP - 114, WCRP + 114, X => wCrPit(X));
  add(0, L, (X, xa, xb) => { wCaGround(X, xa, xb); wCrFace(X, xa, xb); }); return I; }

/* ---------- sprites ---------- */
/* a root come down through the vault */
function wCrRoot(v) { return wHdSpr('crroot' + v, 30, 66, X => { const br = (x, y, a, len, wd, dep) => { const P = [[x, y]]; let px = x, py = y; for (let k = 0; k < len; k += 4) { px += sin(a + sin(k * 0.13 + v + dep) * 0.6) * 4; py += 4; P.push([px, py]); if (dep < 2 && k > 5 && (k / 4 | 0) % (3 + dep) === 0) br(px, py, a + ((k / 4 | 0) % 2 ? 0.7 : -0.7), len * 0.4, wd * 0.5, dep + 1); }
      const dr = (lw, c) => { X.strokeStyle = c; X.lineWidth = lw; X.lineCap = 'round'; X.lineJoin = 'round'; X.beginPath(); X.moveTo(P[0][0], P[0][1]); for (const p of P) X.lineTo(p[0], p[1]); X.stroke(); }; dr(wd + 1.2, '#02040a'); dr(wd, '#1c1a26'); X.save(); X.translate(0.5, 0); dr(wd * 0.3, '#4a4e6a'); X.restore(); };
    br(14, 0, 0.1 * (v - 1), 44 + v * 8, 2.8, 0); br(9 + v * 4, 0, -0.2, 22 + v * 5, 1.8, 1); br(20 - v * 2, 0, 0.25, 16 + v * 7, 1.2, 1); }); }
function wCrHook(v) { const n = 62 + v * 18; return wHdSpr('crhook' + v, 10, n + 10, X => { const ir = wHdM(MIRON); wHdChain(X, 5, 0, n); X.strokeStyle = WCAC.ink; X.lineWidth = 2; X.lineCap = 'round'; X.beginPath(); X.moveTo(5, n); X.lineTo(5, n + 4); X.arc(6.6, n + 4.4, 2.2, PI, 0.3, true); X.stroke(); X.strokeStyle = ir(4); X.lineWidth = 1; X.stroke(); }); }
/* a timber stage on two legs with a brace: the pale deck says "stand here" */
function wCrStage(q) { const w = q.w, hh = max(10, round(GY - q.y)); return wHdSpr('crst' + w + '_' + hh, w + 4, hh + 5, X => { const wd = wHdM(MWOOD), ir = wHdM(MIRON), P = new Path2D(), Lg = new Path2D(), Br = new Path2D(); X.translate(2, 2);
    wPlBar(Br, 6, hh - 3, w - 7, 7, 1.7); wHdToonR(X, Br, wd(2), wd(3), wd(1), 0.4, 0.6, 1); for (const lx of [4, w - 6.4]) { Lg.rect(lx, 4, 2.4, hh - 3); } wHdToonR(X, Lg, wd(2), wd(4), wd(1), 0.5, 0.7, 1); { const Tb = new Path2D(); wHdRR(Tb, 3, hh * 0.62, w - 6, 1.8, 0.5); wHdToonR(X, Tb, wd(2), wd(4), wd(1), 0.4, 0.6, 1); }
    wHdRR(P, 0, 0, w, 5.2, 0.8); X.strokeStyle = WCAC.ink; X.lineWidth = 1.1; X.stroke(P); X.fillStyle = wHdLg(X, 0, 0, 0, 5.2, [0, '#d6e4f4', 0.22, wMix(wd(5), '#8ac8ff', 0.3), 0.36, wd(3), 1, wd(1)]); X.fill(P); X.save(); X.clip(P); X.strokeStyle = 'rgba(3,5,10,0.7)'; X.lineWidth = 0.5; X.beginPath(); for (let x = 7; x < w - 3; x += 11) { X.moveTo(x, 0); X.lineTo(x, 5.2); } X.stroke(); X.restore();
    for (const sx of [1.4, w - 4.6]) wPlBox(X, sx, -0.6, 3.2, 6.4, ir, 0.5); X.fillStyle = '#eef6ff'; X.fillRect(5, 0.3, w - 10, 0.6);
    X.fillStyle = WCT[MBLO + 3]; for (let k = 0; k < 3; k++) { const dx = 6 + hash(k, w) * (w - 12), dl = 2 + hash(k, w + 1) * 5; X.beginPath(); X.rect(dx, 5, 1, dl); X.ellipse(dx + 0.5, 5 + dl, 0.8, 1.1, 0, 0, 6.2832); X.fill(); } }); }
function wCrPlats(cx) { for (const q of WPL || plats) { const x0 = round(q.x - q.w / 2 - cx); if (x0 > W + 10 || x0 + q.w < -10) continue; const d = wCrStage(q); g.drawImage(d.c, x0 - 2, round(q.y) - 2, d.w, d.h); } }
/* the open grave: a cut stone, the heap of earth, the spade left in it */
function wCrGrave() { return wHdSpr('crgrave', 48, 40, X => { const st = wHdM(MSTONE), wd = wHdM(MWOOD), ir = wHdM(MIRON), S = new Path2D(), E = new Path2D(), Sp = new Path2D(), Bl = new Path2D(); { const Hl = new Path2D(); Hl.moveTo(23, 30.4); Hl.lineTo(42, 30.4); Hl.quadraticCurveTo(45.4, 32, 42, 34); Hl.lineTo(23.4, 34); Hl.quadraticCurveTo(19.8, 32, 23, 30.4); Hl.closePath(); X.fillStyle = wHdLg(X, 0, 30.4, 0, 34, [0, '#010206', 1, '#0a1428']); X.fill(Hl); X.fillStyle = 'rgba(138,200,255,0.4)'; X.fillRect(24, 33.7, 17.6, 0.5); }
    S.moveTo(4, 30); S.lineTo(4, 9); S.quadraticCurveTo(4, 2, 11, 2); S.quadraticCurveTo(18, 2, 18, 9); S.lineTo(18, 30); S.closePath(); wHdToonR(X, S, st(3), wMix(st(5), WCAC.rim, 0.3), st(1), 0.7, 1, 1); X.fillStyle = wHdA(st(0), 0.8); X.fillRect(10.4, 7, 1.4, 9); X.fillRect(7.6, 10, 7, 1.4); for (let y = 19; y < 27; y += 3) X.fillRect(7, y, 8 - (y % 2), 0.7);
    E.moveTo(22, 30); E.quadraticCurveTo(26, 22, 32, 20.4); E.quadraticCurveTo(39, 21, 44, 30); E.closePath(); wHdToonR(X, E, wMix(WCT[MEARTH + 3], '#5a6a8a', 0.25), wMix(WCT[MEARTH + 5], '#9ab4dc', 0.3), WCT[MEARTH + 1], 0.6, 0.9, 1);
    wPlBar(Sp, 38.6, 4, 34.6, 22, 1.5); wHdRR(Sp, 36, 2.6, 5.4, 1.8, 0.6); wHdToonR(X, Sp, wd(3), wd(5), wd(1), 0.4, 0.6, 1); Bl.moveTo(31, 21); Bl.lineTo(37, 22); Bl.lineTo(36, 27); Bl.quadraticCurveTo(32.6, 28, 30.4, 25.6); Bl.closePath(); wHdToonR(X, Bl, ir(3), ir(5), ir(1), 0.4, 0.6, 1); }); }
function wCrFog(v) { return wHdSpr('crfog' + v, 160, 28, X => { for (let k = 0; k < 7; k++) { const x = 22 + hash(k, 1090 + v) * 116, y = 15 + hash(k, 1091 + v) * 7, rx = 18 + hash(k, 1092 + v) * 22; X.save(); X.translate(x, y); X.scale(1, 0.34); X.fillStyle = wHdRg(X, 0, 0, 0, rx, [0, 'rgba(90,140,210,0.34)', 0.6, 'rgba(58,106,168,0.16)', 1, 'rgba(58,106,168,0)']); X.fillRect(-rx, -rx, rx * 2, rx * 2); X.restore(); } }); }

/* ---------- drawn every frame ---------- */
/* the bell rope in its light: a slow sway, a wide swing when the bell is struck or the ground shakes, bone dust coming down the shaft (same state as the pixel rope) */
function wCrRope(cx, Rp, A) { const dtm = clamp(time - (Rp.t0 || time), 0, 0.05); Rp.t0 = time; Rp.j = max(0, Rp.j - dtm * 0.55); if (A.toll > 0.9 && Rp.j < 0.45) { Rp.j = 0.45; Rp.jt = time; }
  const X0 = Rp.x + 8 - cx, on = X0 > -60 && X0 < W + 60, amp = 1.6 * sin(time * 0.8) + Rp.j * 9 * sin((time - Rp.jt) * 8), up = Rp.j > 0.4 ? 1 + sin(time * 38) : 0, bx = y => X0 + amp * (y / 240) ** 1.4;
  if (on) { const ln = (lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx(0), -VY); for (let y = 12; y <= 222; y += 14) g.lineTo(bx(y), y - VY - up); g.lineTo(bx(222), 222 - VY - up); g.stroke(); }; ln(2.6, '#03050a'); ln(1.5, '#b8a88a'); g.setLineDash([1.2, 2.2]); ln(1.5, '#6a5c48'); g.setLineDash([]);
    const lx = bx(228), ly = 228 - VY - up; g.strokeStyle = '#03050a'; g.lineWidth = 2.8; g.beginPath(); g.ellipse(lx, ly, 4.4, 6.4, 0, 0, 6.2832); g.stroke(); g.strokeStyle = '#d8ccb0'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#8a7a5c'; g.fillRect(lx - 1.6, ly - 8.4, 3.2, 3); }
  if (Rp.j > 0.4 && !Rp.b) { Rp.b = 1; for (let k = 0; k < 26; k++) Rp.d.push({ x: Rp.x + 8 + (hash(k, floor(time * 7)) - 0.5) * 30, y: -VY - hash(k, floor(time * 7) + 3) * 60, v: 30 + hash(k, 1603) * 46, s: k % 4 === 0 ? 2 : 1, p: k }); } if (Rp.j < 0.15) Rp.b = 0;
  { const q = floor(time * 2.5); if (q !== Rp.lk) { Rp.lk = q; if (hash(q, 1601) < 0.45 && Rp.d.length < 60) Rp.d.push({ x: Rp.x + 8 + (hash(q, 1602) - 0.5) * 24, y: -VY - 2, v: 14 + hash(q, 1604) * 18, s: 1, p: q }); } }
  for (const d of Rp.d) { d.y += d.v * dtm; d.x += sin(d.y * 0.06 + d.p) * 5 * dtm; } Rp.d = Rp.d.filter(d => d.y < 176);
  if (on) for (const d of Rp.d) { g.fillStyle = d.s > 1 ? 'rgba(216,208,184,0.9)' : 'rgba(232,240,255,0.8)'; g.beginPath(); g.arc(d.x - cx, d.y, d.s > 1 ? 0.9 : 0.55, 0, 6.2832); g.fill(); } }
function wCrBetween(cx) { g.fillStyle = '#03050a'; g.fillRect(0, -VY, W, H); wHdHall(cx); }
function wCrBackFx(cx) { const F = WF, S = WHDS, A = F.amb, AC = T.ac, CF = AC.f, on = x => x > cx - 60 && x < cx + W + 60, sm = g.imageSmoothingEnabled, BL = ['#0a1c3a', '#16407a', '#2a78c8', '#5ab8f0', '#e8fbff'];
  if (S.tl) { T.lights = S.tl; S.tl = null; } g.imageSmoothingEnabled = true;
  /* the cold glow in the ossuary arches, each on its own slow breath; motes rising off the bones */
  A.wn.forEach((wx, i) => { const lv = 1.5 + 1.5 * sin(time * 0.9 + i * 1.7); A.al[i][3] = 0.45 + lv * 0.14; const X = wx - cx; if (X < -50 || X > W + 50 || wCrIn(wx)) return; wHdGlow(X, 150 - lv * 8, 26 + lv * 8, '70,150,255', 0.14 + lv * 0.07, 40 + lv * 12); wHdGlow(X, GY + 0.6, 40, '90,170,255', 0.1 + lv * 0.04, 3.4);
    g.fillStyle = 'rgba(170,226,255,0.6)'; for (let q = 0; q < 6; q++) { const cyc = (time * 0.22 + q / 6 + i * 0.13) % 1; g.globalAlpha = sin(cyc * PI); g.beginPath(); g.arc(X - 15 + ((q * 7 + i * 3) % 30) + sin(time + q) * 1.5, 170 - cyc * (50 + lv * 20), 0.6, 0, 6.2832); g.fill(); } g.globalAlpha = 1; });
  /* a pale band behind the play line */
  g.fillStyle = S.plmb || (S.plmb = wHdLg(g, 0, GY - 56, 0, GY + 1, [0, 'rgba(120,170,240,0)', 0.6, 'rgba(120,170,240,0.07)', 1, 'rgba(150,196,255,0.18)'])); g.fillRect(0, GY - 56, W, 57);
  /* water through the wall: a wet track, a bead running down it, the drop, a ring on the floor */
  for (const s of A.seep) { const X = s.x - cx; if (X < -10 || X > W + 10) continue; g.strokeStyle = 'rgba(8,16,34,0.8)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(X, s.y0); g.lineTo(X + 0.6, 150); g.stroke(); g.strokeStyle = 'rgba(90,160,230,0.3)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(X + 0.5, s.y0); g.lineTo(X + 1.1, 150); g.stroke();
    for (let b = 0; b < 2; b++) { const cyc = (time * 0.22 + s.p + b * 0.5) % 1, len = 150 - s.y0; if (cyc < 0.86) { const by = cyc < 0.7 ? s.y0 + cyc / 0.7 * len : 150 + ((cyc - 0.7) / 0.16) ** 2 * (GY - 150); g.fillStyle = '#8ad0ff'; g.beginPath(); g.ellipse(X + 0.4, by, 0.7, 1.7, 0, 0, 6.2832); g.fill(); g.fillStyle = '#e8fbff'; g.fillRect(X + 0.2, by + 0.4, 0.5, 0.7); } else { const u = (cyc - 0.86) / 0.14; g.strokeStyle = 'rgba(138,208,255,' + (1 - u).toFixed(2) + ')'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(X, GY + 1.4, 1 + u * 6, 0.4 + u * 1.2, 0, 0, 6.2832); g.stroke(); } } }
  { const gv = wCrGrave(); for (let q = 0; q < (twoP ? 2 : 1); q++) { const X = 706 + q * 52 - cx; if (X > -50 && X < W + 50) g.drawImage(gv.c, X - 22, GY - 29, gv.w, gv.h); } }
  if (F.rope) wCrRope(cx, F.rope, A);
  /* roots and chains from the vault, stirring in the draught; they jump when the bell above is struck */
  { const jolt = A.toll > 0 ? sin(A.toll * 9) * A.toll * 0.05 : 0; for (const h of A.hp) { const X = h.x - cx; if (X < -30 || X > W + 30) continue; const sp = h.t ? wCrHook(h.v) : wCrRoot(h.v), a = h.t ? sin(time * 1.3 + h.p) * 0.06 + jolt * 1.4 : sin(time * 0.8 + h.p) * 0.03 + sin(time * 2.1 + h.p * 2) * 0.012 + jolt; g.save(); g.translate(X, 12); g.rotate(-a); g.drawImage(sp.c, -sp.w / 2, 0, sp.w, sp.h); g.restore(); } }
  /* wisps wandering between the arches */
  for (const w of A.wp) { const pos = t => [w.x0 + sin(t) * w.r + sin(t * 2.3) * 14, 96 + sin(t * 1.7 + w.p) * 30 + sin(t * 4.1) * 5], t = time * 0.35 + w.p, p = pos(t), X = p[0] - cx; if (X < -30 || X > W + 30) continue; wHdGlow(X, p[1] - 3, 22 + 3 * sin(time * 5 + w.p), '60,140,255', 0.4); wHdFlame(X, p[1] + 3, 2.6, 10, BL.slice(2), w.x0);
    for (let q = 1; q < 7; q++) { const pq = pos(t - q * 0.045); g.fillStyle = q < 3 ? 'rgba(168,232,255,0.9)' : 'rgba(42,120,200,0.8)'; g.beginPath(); g.arc(pq[0] - cx + sin(time * 9 + q) * 0.6, pq[1] + q * 1.6, 0.9 - q * 0.1, 0, 6.2832); g.fill(); } }
  /* cold mist lying on the floor behind the fight */
  for (let k = 0; k < 8; k++) { const wx = ((k * 201 + time * (5 + (k % 3) * 3)) % (L + 300)) - 150, X = wx - cx; if (X < -170 || X > W + 10) continue; const fg = wCrFog(k % 3); g.drawImage(fg.c, X, GY - 22 + (k % 2) * 2 + sin(time * 0.4 + k) * 1.5, fg.w, fg.h); }
  g.imageSmoothingEnabled = false;
  { const dt = clamp(time - S.nfT, 0, 0.1); S.nfT = time; S.nf = clamp(S.nf + (lock ? dt : -dt) / 0.4, 0, 1); } wHdBrk(cx); g.imageSmoothingEnabled = true; wCrPlats(cx); g.imageSmoothingEnabled = false;
  for (const e of F.eyes) { if (!on(e.x) || sin(time * 0.33 + e.p) < -0.25) continue; const bl = (time * 0.6 + e.p) % 1; if (bl < 0.09) continue; const X = e.x - cx; g.fillStyle = bl > 0.5 ? CF[2] : CF[1]; g.beginPath(); g.ellipse(X - 1.3, e.y + 0.5, 0.6, 0.45, 0, 0, 6.2832); g.ellipse(X + 1.3, e.y + 0.5, 0.6, 0.45, 0, 0, 6.2832); g.fill(); }
  g.imageSmoothingEnabled = true;
  for (const c of F.cages) { if (!on(c.x)) continue; const sp = wHdHang(c), sa = sin(sin(time * c.sp + c.ph) * c.amp + c.kick * sin(time * 5.5 + c.ph)); g.save(); g.translate(c.x - cx, c.y0); g.rotate(-sa); g.drawImage(sp.c, -sp.w / 2, 0, sp.w, sp.h); g.restore(); }
  for (const q of F.cand) if (on(q.x)) { wHdFlame(q.x - cx, q.y + 0.4, 0.75, 3.2, ['#c8501a', '#ffb040', '#fff8dc'], q.p); wHdGlow(q.x - cx, q.y - 1, 9, '255,180,90', 0.22); }
  for (const s of F.sc) { if (!on(s.x)) continue; const X = s.x - cx; wHdFlame(X, s.y + 0.6, 2.6, 9.4, CF, s.x); wHdGlow(X, s.y - 5, 30 + sin(time * 12 + s.x) * 2, AC.rgb, 0.4); }
  for (const [lx, ly] of T.lights) { if (!on(lx)) continue; const X = lx - cx; wHdFire(X, ly - 1.4, 6.4, 22, lx, BL, 0.15); wHdGlow(X, ly - 9, 54 + sin(time * 11 + lx) * 4, '70,150,255', 0.34); wHdGlow(X, GY + 0.6, 44, '90,170,255', 0.26, 3.4); }
  g.imageSmoothingEnabled = false;
  for (const s of F.drips) if (on(s.x) && s.t < 0.7) { g.fillStyle = s.c; g.beginPath(); g.ellipse(s.x - cx + 0.5, s.y + 0.8, 0.6, s.t < 0.3 ? 1.3 : 0.8, 0, 0, 6.2832); g.fill(); }
  for (const d of F.drops) { g.fillStyle = d.c; g.beginPath(); g.ellipse(d.x - cx + 0.5, d.y - 0.6, 0.55, 1.7, 0, 0, 6.2832); g.fill(); }
  for (const r of F.rats) wHdRat(r.x - cx, r.d > 0 ? 1 : -1, r.p <= 0, r.x * 0.1);
  for (const c of F.crows) { if (c.st === 2 || !on(c.x)) continue; const X = c.x - cx; if (c.st === 1 || c.st === 3) wHdCrow(X, c.y, c.f, 'fly', c.p); else wHdCrow(X, c.y - (c.hp > 0 ? sin(c.hp / 0.2 * PI) * 3 : 0), c.f, c.hp <= 0 && hash(floor(time * 1.6 + c.p), c.hx) > 0.78 ? 'peck' : 'sit', c.p); }
  g.imageSmoothingEnabled = sm; }
/* the bell above is struck now and then: everything hanging jumps and bone dust comes down from the vault */
function wCrFrontFx(cx) { const A = WF.amb, cyc = (time / 17 + 0.35) % 1; A.toll = cyc < 0.14 ? 1 - cyc / 0.14 : 0; const n = A.toll > 0 ? 90 : 14;
  for (let k = 0; k < n; k++) { const d = A.dust[k], col = floor(d.s * 24), x = (((col * 37 + d.v * 9 - cx * 1.1) % (W + 40)) + W + 40) % (W + 40) - 20, fall = (time * (40 + d.v * 50) + d.y * 300) % 300; if (fall > GY + 10) continue; g.fillStyle = d.v > 0.6 ? 'rgba(216,208,184,0.9)' : 'rgba(138,138,150,0.8)'; g.beginPath(); g.ellipse(x + sin(time * 2 + k) * 1.5, 10 + fall, 0.55, d.v > 0.6 ? 1.1 : 0.6, 0, 0, 6.2832); g.fill(); } }
/* the near layer: grave rails and leaning crosses along the foot of the frame, each run fading out at its ends */
function wCrForeSpr() { return wHdSpr('crfore', 1400, H, X => { const B = H; for (let k = 0; k < 3; k++) { const a = 120 + k * 470 + hash(k, 1110) * 60, b = a + 200 + hash(k, 1111) * 90, P = new Path2D(); for (let x = a; x < b; x += 9) { P.rect(x, B - 30, 1.6, 30); P.moveTo(x - 1.6, B - 30); P.lineTo(x + 0.8, B - 36); P.lineTo(x + 3.2, B - 30); P.closePath(); } P.rect(a, B - 25, b - a, 1.8); P.rect(a, B - 8, b - a, 2.2);
      { const cx = b + 40, C = new Path2D(); C.rect(cx - 1.6, B - 34, 3.2, 34); C.rect(cx - 8, B - 27, 16, 3); X.save(); X.translate(cx, B); X.rotate(0.12); X.translate(-cx, -B); X.fillStyle = '#04070f'; X.fill(C); X.fillStyle = 'rgba(138,200,255,0.4)'; X.fillRect(cx + 0.9, B - 34, 0.7, 34); X.restore(); }
      X.save(); X.fillStyle = '#04070f'; X.fill(P); X.fillStyle = 'rgba(138,200,255,0.35)'; for (let x = a; x < b; x += 9) X.fillRect(x + 1, B - 30, 0.6, 30); X.globalCompositeOperation = 'destination-out'; X.fillStyle = wHdLg(X, a - 2, 0, a + 44, 0, [0, 'rgba(0,0,0,1)', 1, 'rgba(0,0,0,0)']); X.fillRect(a - 4, B - 40, 48, 40); X.fillStyle = wHdLg(X, b - 44, 0, b + 2, 0, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,1)']); X.fillRect(b - 44, B - 40, 48, 40); X.restore(); } }); }
function wCrFore(off) { const S = WHDS, s = S.s, w = 1400, o = ((off % w) + w) % w, sp = wCrForeSpr(); g.globalAlpha = 1 - S.nf * 0.86; for (let X = -o; X < W; X += w) g.drawImage(sp.c, round(X * s) / s, -VY, sp.w, sp.h); g.globalAlpha = 1; }
function wCrJobs() { Object.assign(WCAC, WCRT); const S = WHDS, J = f => () => { f(); return true; };
  return [J(() => { S.pl = {}; }), J(() => { S.items = wCrItems(); }), J(wCrForeSpr), J(wCrGrave), ...[0, 1, 2].map(v => J(() => wCrRoot(v))), ...[0, 1].map(v => J(() => wCrHook(v))), ...[0, 1, 2].map(v => J(() => wCrFog(v)))]; }
WHDA.crypt = { jobs: wCrJobs, between: wCrBetween, backFx: wCrBackFx, frontFx: wCrFrontFx, fore: wCrFore, plats: wCrPlats };
WHD_PROPA.crypt = { cstand: WHD_PROPA.cathedral.cstand };

/* ---------- the act card stays over the picture until the hi-res world is baked ----------
   Enter fades the card out over 0.9 s while the first 30-80 frames still show the pixel world, which then switched in view.
   While the bake of a freshly started act is not ready, the card is held opaque (its ENTER line hidden), 2.5 s at most, then faded as usual.
   Decoration on this machine only: the game underneath runs exactly as before. */
function wHdCover(ready) { const S = WHDS; if (typeof document === 'undefined' || !document.getElementById) return; let c = null; try { c = document.getElementById('card'); } catch (e) { } if (!c || !c.classList || !c.style) return;
  const sm = c.querySelector ? c.querySelector('small') : null, now = performance.now();
  if (S.cv) { const hold = !ready && state === 'play' && now - S.cv < 2500;
    if (hold) { c.classList.remove('hide'); c.style.transition = 'none'; c.style.opacity = 1; if (sm) sm.style.visibility = 'hidden'; return; }
    S.cv = 0; c.style.transition = ''; if (sm) sm.style.visibility = ''; if (state !== 'card') { c.style.opacity = 0; setTimeout(() => { try { if (state !== 'card') c.classList.add('hide'); } catch (e) { } }, 900); } return; }
  if (ready || state !== 'play' || S.cvK === S.k) return; S.cvK = S.k; /* once per bake, and only when the card is still up (an act start, not a change of scale in play) */
  if (!c.classList.contains('hide')) { S.cv = now; setTimeout(() => { try { if (WHDS.cv) wHdCover(true); } catch (e) { } }, 2700); c.style.transition = 'none'; c.style.opacity = 1; if (sm) sm.style.visibility = 'hidden'; } }

/* ---------- the world's own sparks and dust (prop hits, quake) drawn smooth while the hi-res path is showing ---------- */
function wPart(x, y, vx, vy, life, c, o) { const S = WHDS, B = WF && WF.brk; if (!B || S.lv === undefined || abs(time - S.lv) > 0.2) return part(x, y, vx, vy, life, c, o); const L2 = B.hp || (B.hp = []); if (L2.length > 160) L2.shift(); L2.push({ x, y, vx, vy, l: life, m: life, c, g: (o && o.g) || 0, s: (o && o.s) || 1, add: o && o.add }); }
function wHdParts(cx) { const S = WHDS, B = WF && WF.brk; S.lv = time; if (!B || !B.hp || !B.hp.length) return; const dt = clamp(time - (B.hpT || time), 0, 0.05), sm = g.imageSmoothingEnabled; B.hpT = time; g.imageSmoothingEnabled = true;
  for (const p of B.hp) { p.l -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > GY + 2) { p.y = GY + 2; p.vx *= 0.5; p.vy = 0; } if (p.l <= 0) continue; const X = p.x - cx; if (X < -10 || X > W + 10) continue; const r = 0.45 + 0.3 * p.s, sp = Math.hypot(p.vx, p.vy);
    g.globalAlpha = min(1, p.l / p.m * 2.2); if (p.add) g.globalCompositeOperation = 'lighter'; g.fillStyle = p.c; g.beginPath(); g.ellipse(X, p.y, r * (1 + min(1.6, sp / 90)), r, Math.atan2(p.vy, p.vx), 0, 6.2832); g.fill(); if (p.add) g.globalCompositeOperation = 'source-over'; }
  g.globalAlpha = 1; g.imageSmoothingEnabled = sm; B.hp = B.hp.filter(p => p.l > 0); }
