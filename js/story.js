/* Askfall: story layer (texts, story beats). Loaded after boss.js. Owned by the story team.
   The spine is unchanged (dead sun, silent bell, the clapper fetched from the pass, the tower, the crypt). What this file adds:
   the whole script, written into the game's own data (ACTS) and into its say / banner / card calls; one short word from the
   bell-ringer between fights; each boss's last words; found texts in the world (small props with a text panel, never a pause);
   and an ending in two cards. The one idea: the bell does not wake the city, it rings the dead to rest, and the oath-sworn
   fell at the milestone on the first night. Every text has a form for the warrior (w), the paladin (p) and two players (d).
   Story state (ST) is plain data and nothing here is random: what is said depends only on act, zone, class and death count.
   Online: say() and banner() go through the host as before; the found texts are drawn by each machine from hero positions. */
const ST = { deaths: 0, actDeaths: 0, calm: 0, sum: '', beat: {}, died: -1, seen: {}, pan: { id: '', t: 0, last: 0, ban: 0, key: '', rows: [], said: '' }, dbg: null };
const stWho = () => { try { return twoP ? 'd' : (typeof SEL !== 'undefined' && SEL.pick && SEL.pick[0]) ? 'p' : 'w'; } catch (e) { return 'w'; } };
const stV = (x, who) => x == null ? null : typeof x === 'string' ? x : (x[who] !== undefined ? x[who] : x.w);
const stL = (lines, who) => { const out = []; for (const l of lines || []) { const t = stV(l[1], who); if (t) out.push([l[0], t]); } return out; };
const K = 'KLOCKAREN';
/* the acts whose script is installed (the rest keep the game's older lines until their round is in) */
const STLIVE = ['moor'];
const stS = key => STLIVE.indexOf(key) >= 0 ? STORY.acts[key] || null : null;

const STORY = {
  /* the lines under the title's opening pictures (js/title.js reads STORY_OPENING); its font has capitals, digits, + - ! . : / and a comma */
  opening: ['Solen dog över Askfall.', 'Den stora klockan teg.', 'Sedan dess ligger ingen död stilla.', 'Kvar finns bara eden.'],
  open: { w: 'Solen dog över Askfall, och den stora klockan teg. Under den röda ringen ligger ingen död stilla. Du svor en gång att skydda staden. Eden minns du. Svärdet minns du. Mer minns du inte.',
    p: 'Solen dog över Askfall, och den stora klockan teg. Under den röda ringen ligger ingen död stilla. Du svor en gång att skydda staden. Eden minns du. Bönen minns du. Mer minns du inte.',
    d: 'Solen dog över Askfall, och den stora klockan teg. Under den röda ringen ligger ingen död stilla. Ni svor en gång att skydda staden. Eden minns ni, och varandra. Mer minns ni inte.' },
  /* said by the bell-ringer when the heroes rise after falling: first, second, third time; after that he says nothing */
  retry: [[[K, { w: 'Upp igen, edsvuren. Askan släpper dig lika lätt som den tog dig.', d: 'Upp igen, edsvurna. Askan släpper er lika lätt som den tog er.' }]],
    [[K, { w: 'Du reser dig fortare för var gång. Har du undrat varför?', d: 'Ni reser er fortare för var gång. Har ni undrat varför?' }]],
    [[K, { w: 'Fråga mig inte än. Gå.', d: 'Fråga mig inte än. Gå.' }]]],
  acts: {
    moor: {
      talk: [[K, { w: 'Du kom för sent, edsvuren. Askfall har redan brunnit.', d: 'Ni kom för sent, edsvurna. Askfall har redan brunnit.' }],
        [K, 'Jag är klockaren. I hundra nätter har jag väntat vid den här stenen på någon som minns sin ed.'],
        [K, { w: 'Den stora klockan tiger. Hjälp mig få den att slå, så är din ed löst.', d: 'Den stora klockan tiger. Hjälp mig få den att slå, så är er ed löst.' }],
        [K, { w: 'Ditt svärd brinner i samma färg som ringen där uppe. Fråga mig inte varför. Gå österut.', p: 'Du bär ljus med dig. Här brukar ljus betyda att någon har bett om det. Gå österut.', d: 'Gå österut över heden. De som reser sig här minns inte längre vad de var.' }]],
      mid: [{ id: 'a', z: 1, lines: [[K, 'De där var bönder i våras. De bad själva bödeln om repet, för att bli liggande.'], [K, 'Ingen blir liggande i Askfall. Inte förrän klockan har slagit.']] }],
      boss: { who: 'HEDENS BÖDEL',
        intro: [['HEDENS BÖDEL', 'Ännu en som vill österut. Trädet har grenar kvar.'],
          ['HEDENS BÖDEL', 'De bad mig om det, allihop. Rep och bön, så att de skulle bli liggande. De reste sig ändå.'],
          ['HEDENS BÖDEL', { w: 'Dig känner jag igen. Du låg stillare sist.', d: 'Er känner jag igen. Ni låg stillare sist.' }]],
        die: 'KNUTEN VAR RÄTT. JAG SVÄR.',
        after: [[K, 'Fyrtioen på en natt, för att de bad honom. Den sista snaran knöt han åt sig själv.'],
          [K, { w: 'Det var aldrig på repet det hängde. Minns det, när du möter de andra.', d: 'Det var aldrig på repet det hängde. Minns det, när ni möter de andra.' }],
          [K, { w: 'Vägen till katedralen går genom nedre staden. Håll dig ovanför vattnet.', d: 'Vägen till katedralen går genom nedre staden. Håll er ovanför vattnet.' }]] },
      found: [{ id: 'sten', x: 122, k: 'stone', head: 'MILSTENEN', text: ['ASKFALL. EN HALV DAGS VÄG.', 'GRÄSET INTILL ÄR NEDLEGAT, SOM EFTER NÅGON SOM LEGAT LÄNGE.'] },
        { id: 'lapp', x: 862, k: 'note', head: 'LAPP, SPIKAD I GALGEN', text: ['FYRTIOEN I NATT. ALLA BAD OM DET. REP OCH BÖN, SOM SIG BÖR.', { w: 'EN EDSVUREN VID MILSTENEN, REDAN KALL. HONOM BEHÖVDE JAG INTE HÄNGA.', d: 'TVÅ EDSVURNA VID MILSTENEN, REDAN KALLA. DEM BEHÖVDE JAG INTE HÄNGA.' }] }] },
    plague: {
      card: 'När den stora klockan tystnade stängde någon slussarna. Nedre staden drunknade i sitt eget vatten. De som bodde där bor där än.',
      talk: [[K, 'De ringde pestklockan tills repet ruttnade. Sedan kom vattnet.'],
        [K, 'I fyrtio år ringde jag för var och en som dog här nere. Själaringning. Ett slag för varje år de levat.'],
        [K, 'Så tog vakten kläppen ur klockan och flydde upp mot passet. Sedan dess har ingen här fått dö färdigt.']],
      mid: [{ id: 'a', z: 1, lines: [[K, 'Doktorn stannade när de andra flydde uppåt. Han skrev upp varenda en. Hans liggare står kvar här.']] }],
      flood: [[K, 'Hör du? Slussporten ger sig. Han låste den, men ingen har lagat den.'], [K, 'Upp ur vattnet när det stiger. Det bär pesten med sig.']],
      boss: { who: 'PESTDOKTORN',
        intro: [['PESTDOKTORN', 'Stilla. Febern går över när vattnet har stigit färdigt.'],
          ['PESTDOKTORN', 'Jag låste slussen själv. En dränkt stad smittar ingen.'],
          ['PESTDOKTORN', 'Trehundratolv namn i liggaren, och inte ett dödsfall sedan nionde natten. Vet du vad det gör med en läkare?'],
          ['PESTDOKTORN', { w: null, p: 'Lägg undan ljuset, paladin. Jag har sett vad böner botar.', d: null }]],
        die: 'SKRIV UPP MIG. SIST I LIGGAREN.',
        after: [[K, 'Nyckeln satt i hans bälte hela tiden. Han stannade hos dem han dränkte. Det ska sägas om honom.'],
          [K, 'Nu sjunker vattnet. De ligger inte stilla för det. Det gör ingen, förrän klockan slår.'],
          [K, { w: 'Kläppen är uppe i passet, hos vakten. Klä dig varmt, edsvuren.', d: 'Kläppen är uppe i passet, hos vakten. Klä er varmt, edsvurna.' }]] },
      found: [{ id: 'liggare', x: 790, k: 'book', head: 'DOKTORNS LIGGARE', text: ['KVARNGRÄND: FJORTON SJUKA, FJORTON DÖDA.', 'NIONDE NATTEN: TRETTIOEN SJUKA, INGEN DÖD.', 'TIONDE: DE DÖDA FRÅN I GÅR STÅR I KÖN IGEN.', 'KLOCKAN RINGER INTE FÖR NÅGON. JAG SKRIVER UPP DEM ÄNDÅ.'] },
        { id: 'krita', x: 1336, k: 'chalk', head: 'KRITAT PÅ SLUSSPORTEN', text: ['LÅST PÅ MIN ORDER. ÖPPNA INTE.', 'DE SOM KNACKAR INIFRÅN ÄR REDAN RÄKNADE.', 'FÖRLÅT MIG.'] }] },
    fortress: {
      card: 'Uppe i passet tände vakten sina vårdkasar och väntade på en avlösning som aldrig kom. Eldarna brinner än. Vakten står kvar. Det är bara värmen som har gått.',
      talk: [[K, { w: 'De svor samma ed som du. Se vad kylan gjorde av den.', d: 'De svor samma ed som ni. Se vad kylan gjorde av den.' }],
        [K, 'Kläppen ligger i kärntornet. Kommendanten släpper den inte. Någon har sagt honom att tystnaden håller de döda stilla.'],
        [K, { w: 'Du fryser inte, har du märkt det? Det gör inte jag heller. Gå.', d: 'Ni fryser inte, har ni märkt det? Det gör inte jag heller. Gå.' }]],
      mid: [{ id: 'a', z: 1, lines: [[K, 'Varje post är bemannad, och ingen av dem andas. Säg mig, edsvuren: ligger de stilla?']] }],
      beacon: [[K, 'Den sista vårdkasen tändes aldrig. Nu ser dalen att någon kom. Det är mer än de fick.'], [K, 'Se, bergen svarar. Det finns ingen levande kvar där uppe som kan ha tänt dem.']],
      boss: { who: 'KOMMENDANTEN', ph2: 'VAKTEN, TILL MIG', ph3: 'POSTEN HÅLLS',
        intro: [['KOMMENDANTEN', 'Halt. Ingen passerar förrän avlösningen kommer.'],
          ['KOMMENDANTEN', 'Ordern bär översteprästens sigill. Så länge klockan tiger ligger de döda stilla.'],
          ['KOMMENDANTEN', { w: 'Du har svurit, du också. Då vet du att man inte frågar vad en order är värd.', p: 'En paladin. Då kommer du från honom. Visa mig sigillet, eller vänd.', d: 'Två edsvurna utan order. Då är ni desertörer, eller döda. Det gör mig detsamma.' }]],
        die: 'AVLÖST. ÄNTLIGEN AVLÖST.',
        after: [[K, 'Han höll sin post längre än någon bad honom om. Ordern var en lögn, och han lydde den väl.'],
          [K, 'Ta kläppen. Den är tyngre än den ser ut.'],
          [K, 'Bär den ner till katedralen. Fråga prästen vem lögnen var till för.']] },
      found: [{ id: 'logg', x: 800, k: 'log', head: 'VAKTLOGG, FASTFRUSEN', text: ['ORDER UNDER ÖVERSTEPRÄSTENS SIGILL: KLÄPPEN FÖRVARAS I PASSET. KLOCKAN FÅR INTE SLÅ.', 'DAG TOLV: INGEN AVLÖSNING.', 'DAG TRETTIO: KOMMENDANTEN SVARAR INTE LÄNGRE. HAN STÅR KVAR ÄNDÅ.'] },
        { id: 'rist', x: 1338, k: 'carve', head: 'RISTAT I BRÖSTVÄRNET', text: ['VI TÄNDE ALLA UTOM DEN SISTA.', 'HAN SOM GICK MED FACKLAN KOM TILLBAKA UTAN ATT ANDAS.', 'HAN HÄLSADE INTE.'] }] },
    cathedral: {
      card: 'Glaset i katedralen glöder ännu, fast ingen sol lyser genom det. Under valven går församlingen kvar mellan bänkraderna. Mässan tog aldrig slut.',
      talk: [[K, 'Här bad de om ljus när solen slocknade. Något annat svarade.'],
        [K, { w: 'Din bror stod längst fram. Han bad högst av dem alla.', p: 'Din bror stod längst fram. Du hade själv lärt honom be. Han bad högst av dem alla.', d: 'Er bror stod längst fram, den tredje av er. Han bad högst av dem alla.' }],
        [K, { w: 'Jag har aldrig frågat vad han bad om. Gör det du, när du hittar honom.', d: 'Jag har aldrig frågat vad han bad om. Gör det ni, när ni hittar honom.' }]],
      mid: [{ id: 'a', z: 1, lines: [[K, 'Prästen kallade det ett under när de första reste sig. Sedan lät han ta kläppen, så att ingen skulle ringa bort hans under.']] }],
      tower: [[K, { w: 'Bär kläppen upp i tornet. Skynda dig, de har tänt eld på bänkarna.', d: 'Bär kläppen upp i tornet. Skynda er, de har tänt eld på bänkarna.' }], [K, { w: 'Jag föll från den trappan en gång. Fall inte du.', d: 'Jag föll från den trappan en gång. Fall inte ni.' }]],
      boss: { who: 'ÖVERSTEPRÄSTEN', ph3: 'INGEN SKALL RINGAS BORT',
        intro: [['ÖVERSTEPRÄSTEN', { w: 'Du bär järn in i Guds hus, edsvuren. Lägg ner det.', d: 'Ni bär järn in i Guds hus, edsvurna. Lägg ner det.' }],
          ['ÖVERSTEPRÄSTEN', 'Vi bad om ljus och fick dem tillbaka, var och en. Jag låter ingen ringa bort dem.'],
          ['ÖVERSTEPRÄSTEN', { w: 'Jag har läst över dig en gång redan. Det tog inte. Förstår du inte att det är nåd?', d: 'Jag har läst över er båda en gång redan. Det tog inte. Förstår ni inte att det är nåd?' }]],
        die: 'DE KOM TILLBAKA. VAD SKULLE JAG KALLA DET?',
        after: [[K, 'Kläppen hänger där den ska, och ändå tiger klockan.'],
          [K, 'Repet löper ner genom tornet, ända ner i kryptan. Någon håller i det.'],
          [K, { w: 'Du hörde vad prästen sade om dig. Fråga mig inte än. Gå ner.', d: 'Ni hörde vad prästen sade om er. Fråga mig inte än. Gå ner.' }]] },
      found: [{ id: 'predikan', x: 800, k: 'paper', head: 'PREDIKAN, KVARGLÖMD I BÄNKEN', text: ['DE KOM TILLBAKA TILL OSS. KALLA DET INTE DÖD.', 'DEN SOM RINGER SJÄLARINGNING RINGER BORT ERA EGNA.', 'KLOCKAN SKALL TIGA.'] },
        { id: 'troskel', x: 1846, k: 'carve', head: 'RISTAT VID TORNDÖRREN', text: ['HÄR FÖLL KLOCKAREN DEN NATT DE TOG KLÄPPEN. HAN STOD I VÄGEN.', 'INGEN HAR RINGT FÖR HONOM.'] }] },
    crypt: {
      card: 'Under klocktornet finns en trappa som ingen präst talade om. Kylan där nere kommer inte från stenen.',
      talk: [[K, 'Här nere vaktar han en grav som han själv grävde. Den är tom.'],
        [K, { w: 'Jag kan inte följa dig längre. Jag hör till tornet. Men jag hör dig genom repet.', d: 'Jag kan inte följa er längre. Jag hör till tornet. Men jag hör er genom repet.' }],
        [K, { w: 'Slå klockan åt mig när det är över. Vad han än säger till dig.', d: 'Slå klockan åt mig när det är över. Vad han än säger till er.' }]],
      retry: [[K, { w: 'Han slår hårt för att han inte vill slå alls. Upp igen.', d: 'Han slår hårt för att han inte vill slå alls. Upp igen.' }]],
      boss: { who: 'GRAVVAKTEN', ph2: 'JAG SLÄPPER INTE REPET', ph3: { w: 'TA HONOM INTE IFRÅN MIG IGEN', d: 'TA DEM INTE IFRÅN MIG IGEN' },
        intro: [['GRAVVAKTEN', { w: 'Broder. Du skulle inte ha kommit ner hit.', d: 'Bröder. Ni skulle inte ha kommit ner hit.' }],
          ['GRAVVAKTEN', { w: 'Jag bar hem dig från milstenen. Jag grävde. Jag kunde inte fylla igen.', d: 'Jag bar hem er från milstenen, en i taget. Jag grävde. Jag kunde inte fylla igen.' }],
          ['GRAVVAKTEN', { w: 'Så jag bad. Inte om ljus. Jag bad om dig. Hela staden reste sig med dig.', d: 'Så jag bad. Inte om ljus. Jag bad om er. Hela staden reste sig med er.' }],
          ['GRAVVAKTEN', { w: 'Du gick ut på heden igen och kände inte igen mig. Det gjorde ingenting. Du gick.', p: 'Du lärde mig bönen själv. Klandra mig inte för att den blev hörd.', d: 'Vi var tre som svor. Jag tänker inte bli den ende som är kvar.' }],
          ['GRAVVAKTEN', { w: 'Så länge jag håller repet får du gå kvar. Gå upp igen. Jag ber dig.', d: 'Så länge jag håller repet får ni gå kvar. Gå upp igen. Jag ber er.' }]],
        die: { w: 'JAG ORKAR INTE HÅLLA DIG LÄNGRE', d: 'JAG ORKAR INTE HÅLLA ER LÄNGRE' } },
      found: [{ id: 'grav', x: 706, k: 'grave', head: 'ÖPPEN GRAV. STENEN ÄR REDAN HUGGEN', text: [{ w: 'HÄR VILAR ASKFALLS EDSVURNE. FALLEN VID MILSTENEN, FÖRSTA NATTEN.', d: 'HÄR VILAR ASKFALLS EDSVURNA. FALLNA VID MILSTENEN, FÖRSTA NATTEN.' }, 'UNDER, RISTAT MED KNIV: INTE ÄN.'] }] }
  },
  end: {
    say: [[K, { w: 'Jag hör dig genom repet, edsvuren. Han har släppt det.', d: 'Jag hör er genom repet, edsvurna. Han har släppt det.' }],
      [K, { w: 'En sak har jag tigit om. Du hörde den av bödeln och av prästen, och du läste den på stenen.', d: 'En sak har jag tigit om. Ni hörde den av bödeln och av prästen, och ni läste den på stenen.' }],
      [K, { w: 'Klockan ringer alla döda till ro. Honom. Mig. Dig.', d: 'Klockan ringer alla döda till ro. Honom. Mig. Er båda.' }],
      [K, { w: 'Du svor att skydda staden. Det enda den har kvar att skyddas från är oss.', p: 'Du har bett för andra i hela ditt liv. Det här slaget är också en bön.', d: 'Ni svor tillsammans. Ingen ska behöva dra ensam.' }],
      [K, { w: 'Jag ber dig inte. Det har jag ingen rätt till. Men repet hänger fritt nu.', d: 'Jag ber er inte. Det har jag ingen rätt till. Men repet hänger fritt nu.' }]],
    card1: { w: 'Klockan slog. Ett slag för staden. Ett för honom som höll i repet. Ett för klockaren i tornet. Det sista slaget hörde du aldrig.',
      d: 'Klockan slog. Ett slag för staden. Ett för honom som höll i repet. Ett för klockaren i tornet. De två sista slagen hörde ni aldrig.' },
    card2: { w: 'Över Askfall bleknade den röda ringen, och för första gången på hundra nätter föll regnet rent. Svärdet står kvar i kryptan. Elden i det har slocknat. Tack för att du spelade.',
      p: 'Över Askfall bleknade den röda ringen, och för första gången på hundra nätter föll regnet rent. Skölden ligger som ett lock över graven. Ljuset under den har slocknat. Tack för att du spelade.',
      d: 'Över Askfall bleknade den röda ringen, och för första gången på hundra nätter föll regnet rent. Tre gravar, sida vid sida. Ingen var kvar som kunde rista namnen. Tack för att ni spelade.' } }
};

const STORY_OPENING = STORY.opening;

/* ---------- the script written into the game's data ---------- */
const STORIG = { cards: ACTS.map(a => a.card), ph: ['RES ER, FÖRSAMLING', 'LJUSET JAG FICK SKALL BRÄNNA ER'], end: 'Det är över, edsvuren', endCard: 'Klockan slog en sista gång' };
function stAct(i) { const A = ACTS[i]; return A ? stS(A.key) : null; }
function stApply(who) {
  ACTS.forEach((A, i) => { const S = stAct(i); if (!S) return;
    if (S.talk) A.talk = stL(S.talk, who);
    if (i === 0) A.card = stV(STORY.open, who); else if (S.card) A.card = stV(S.card, who);
    if (A.boss && S.boss) { if (S.boss.intro) A.boss.intro = stL(S.boss.intro, who); if (S.boss.after) A.boss.after = stL(S.boss.after, who); }
    if (A.flood && S.flood) A.flood.talk = stL(S.flood, who);
    if (A.beacon && S.beacon) A.beacon.talk = stL(S.beacon, who);
    if (A.tower && S.tower) A.tower.talk = stL(S.tower, who); });
}
stApply('w');
const stCardIs = (text, v) => typeof text === 'string' && (typeof v === 'string' ? text === v : (text === v.w || text === v.p || text === v.d));
const stBossKey = () => { try { return T && T.boss && T.boss.key ? T.key : ''; } catch (e) { return ''; } };

/* a new act: the texts take the form for who is playing; a rise after a fall gets a short word in place of the act's opening */
if (typeof startAct === 'function') { const a0 = startAct; startAct = function (i, fresh) {
    try { const retry = !!fresh && state === 'play' && T && i === act && heroes.length > 0 && !alive().length, who = stWho(); stApply(who);
      if (retry) { ST.deaths++; ST.actDeaths++; const S = stAct(i), A = ACTS[i], r = (S && S.retry && ST.actDeaths === 1) ? S.retry : STORY.retry[ST.deaths - 1]; if (A) A.talk = r ? stL(r, who) : []; }
      else { ST.actDeaths = 0; if (fresh && i === 0) { ST.deaths = 0; ST.seen = {}; ST.beat = {}; } const k = ACTS[i] && ACTS[i].key; for (const b in ST.beat) if (b.indexOf(k + ':') === 0) delete ST.beat[b]; }
      ST.died = -1; ST.calm = 0; ST.sum = ''; ST.pan.id = ''; } catch (e) { }
    return a0.apply(this, arguments); }; }

/* say: an empty script is no dialogue at all; the ending speaks the new lines */
if (typeof say === 'function') { const s0 = say; say = function (lines, done) {
    try { if (lines && lines.length && lines[0] && typeof lines[0][1] === 'string' && lines[0][1].indexOf(STORIG.end) === 0 && stS('crypt')) lines = stL(STORY.end.say, stWho()); } catch (e) { }
    if (!lines || !lines.length) { if (done) done(); return; }
    if (ST.dbg) try { ST.dbg('say', lines); } catch (e) { }
    return s0.call(this, lines, done); }; }

/* a press while a line is still being typed shows the whole line (the game jumps its counter ahead, and then never writes the rest) */
if (typeof advance === 'function') { const a0 = advance; advance = function () { const r = a0.apply(this, arguments);
    try { if (dlgQ.length && dlgT >= 99) { const sp = $('dlg').querySelector('span'), full = dlgQ[0][1]; if (sp && sp.textContent !== full) sp.textContent = full; } } catch (e) { }
    return r; }; }

/* banner: each boss is announced under his own name, and the bosses that still borrow Gravvakten's phase cries get their own */
if (typeof banner === 'function') { const b0 = banner; banner = function (a, b) {
    try { if (a === 'GRAVVAKTEN' && T && T.boss && T.boss.key !== 'brother' && T.boss.name) { a = T.boss.name; b = T.boss.sub || b; }
      if (!a && b) { const S = stS(stBossKey()), n = STORIG.ph.indexOf(b); if (S && S.boss && n >= 0) { const v = stV(n ? S.boss.ph3 : S.boss.ph2, stWho()); if (v) b = v; } } } catch (e) { }
    ST.pan.ban = time; if (ST.dbg) try { ST.dbg('banner', [a, b]); } catch (e) { }
    return b0.call(this, a, b); }; }

/* card: every title card takes the form for who is playing; the ending is two cards */
if (typeof card === 'function') { const c0 = card; card = function (title, text, next) {
    try { const who = stWho();
      if (title === 'ASKFALL' && typeof text === 'string' && text.indexOf(STORIG.endCard) === 0 && stS('crypt')) { const n0 = next; text = stV(STORY.end.card1, who); next = n0 ? function () { card('ASKFALL', stV(STORY.end.card2, who), n0); } : n0; }
      else if (title === 'ASKFALL' && (text === STORIG.cards[0] || stCardIs(text, STORY.open))) text = stV(STORY.open, who);
      else for (let i = 1; i < ACTS.length; i++) { const S = stAct(i); if (S && S.card && title === ACTS[i].name && (text === STORIG.cards[i] || stCardIs(text, S.card))) { text = stV(S.card, who); break; } } } catch (e) { }
    if (ST.dbg) try { ST.dbg('card', [title, text]); } catch (e) { }
    return c0.call(this, title, text, next); }; }

/* ---------- beats between fights ---------- */
function stSetPiece() { try { const X = typeof WX !== 'undefined' ? WX : null; if (!X) return false; if (X.k === 'tower') return X.st >= 1 && X.st <= 3; if (X.k === 'flood') return X.st >= 1 && X.st <= 3; if (X.k === 'beacon') return X.st === 1; } catch (e) { } return false; }
/* nobody is fighting, falling, burning or drowning, and no other scene is running */
function stSafe() { if (state !== 'play' || dlgQ.length || charUI || lock || gateOpen || !T) return false; if (cineT > 0 || bossDie > 0 || finT > 0.2 || slow > 0 || hs > 0) return false;
  for (const e of ens) if (!e.dead) return false; if (!alive().length) return false; if (hazards.length || stSetPiece()) return false; return true; }
/* and every living hero stands on the ground, unhurt */
function stSettled() { for (const h of alive()) if (!h.onG || h.st === 'hurt' || h.st === 'roll' || h.inv > 0.5) return false; return !shots.length; }
function stGuest() { try { return typeof netGuest === 'function' && netGuest(); } catch (e) { return false; } }
function stUpdate(dt) { if (state !== 'play' || !T) return; const S = stS(T.key); if (!S) return;
  /* a boss's last words, once, as the death begins */
  try { const gd = typeof GB !== 'undefined' && GB.on && GB.stage === 'death' && GB.t > 0.5, ed = bossDie > 0 && !(typeof GB !== 'undefined' && GB.on);
    if ((gd || ed) && ST.died !== act && S.boss && S.boss.die) { ST.died = act; banner('', stV(S.boss.die, stWho())); } } catch (e) { }
  ST.calm = stSafe() ? ST.calm + dt : 0; if (stGuest()) return;
  /* the bell-ringer between fights: he fades in a little way ahead, and speaks once the heroes stand on the ground */
  if (S.mid) for (const b of S.mid) { const k = T.key + ':' + b.id; if (ST.beat[k] || zoneI !== b.z) continue;
      if (ST.calm > 0.3 && ST.sum !== k && !npc) { const lead = alive().reduce((a, h) => h.x > a.x ? h : a); npc = { x: clamp(lead.x + 70 + max(0, lead.vx), 40, L - 40), a: 0, leave: false }; ST.sum = k; }
      if (ST.calm > 1.3 && ST.sum === k && stSettled()) { ST.beat[k] = 1; ST.sum = ''; ST.calm = 0; { const lx = alive().reduce((a, h) => h.x > a ? h.x : a, 0); if (npc && npc.x < lx + 34) npc.x = clamp(lx + 56, 40, L - 40); } say(stL(b.lines, stWho()), () => { if (npc) npc.leave = true; }); return; }
      break; }
  if (ST.sum && lock) { ST.beat[ST.sum] = 1; ST.sum = ''; if (npc) npc.leave = true; } }
if (typeof update === 'function') { const u0 = update; update = function (dt) { const r = u0.apply(this, arguments); try { stUpdate(dt); } catch (e) { } return r; }; }

/* ---------- found texts: a small thing in the world, and its words in a panel while a hero stands by it ---------- */
const STF = (() => { try { let d = ''; for (const ch in HF5.g) { const G = HF5.g[ch]; if (G.acc) continue; d += ch + G.w + G.rows.map(v => (v < 16 ? '0' : '') + v.toString(16)).join('') + ' '; } return hfMake(7, d + ',200000000010102 ?50e110102040004'); } catch (e) { return null; } })();
const stP = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x), round(y), w, h); };
const STSTONE = { moor: ['#16241f', '#2e463e', '#55756a', '#8fb0a0'], plague: ['#1c200e', '#3c4218', '#6c7228', '#aaa846'], fortress: ['#1a2436', '#32445c', '#5c7690', '#a8c0d2'], cathedral: ['#241016', '#4a2228', '#74383c', '#b0605a'], crypt: ['#141c38', '#2c3450', '#4a5a80', '#8a9cc0'] };
const STINK = '#050308', STPAPER = ['#f0e6c8', '#cdbf98', '#8a7c5c'];
/* each thing is drawn with its feet on the ground line at x; A is the act's ramp, so stone and wood take the level's own tones */
function stProp(f, X, A, who) { const y = GY, k = f.k, Q = STSTONE[T.key] || STSTONE.crypt;
  if (k === 'stone') { stP(X - 6, y - 17, 12, 17, STINK); stP(X - 5, y - 18, 10, 1, STINK); stP(X - 5, y - 16, 10, 16, Q[1]); stP(X - 4, y - 17, 8, 1, Q[2]); stP(X - 5, y - 16, 2, 16, Q[2]); stP(X - 4, y - 17, 3, 1, Q[3]); stP(X - 5, y - 16, 1, 9, Q[3]); stP(X + 3, y - 15, 2, 15, Q[0]);
    stP(X - 2, y - 13, 5, 1, Q[0]); stP(X - 2, y - 10, 4, 1, Q[0]); stP(X - 2, y - 7, 5, 1, Q[0]); stP(X - 2, y - 12, 5, 1, Q[2]); stP(X - 2, y - 9, 4, 1, Q[2]); stP(X - 2, y - 6, 5, 1, Q[2]); stP(X - 9, y - 1, 4, 1, Q[1]); stP(X + 6, y - 1, 5, 1, Q[1]); }
  else if (k === 'note') { /* a low gallows post with its brace, and the note nailed at chest height */
    stP(X - 3, y - 44, 6, 44, STINK); stP(X - 2, y - 43, 4, 43, '#3a2616'); stP(X - 2, y - 43, 1, 43, '#6a4628'); stP(X + 1, y - 43, 1, 43, '#22140c'); for (let q = y - 38; q < y - 4; q += 9) stP(X - 1, q, 2, 1, '#22140c');
    stP(X - 3, y - 47, 22, 5, STINK); stP(X - 2, y - 46, 20, 3, '#3a2616'); stP(X - 2, y - 46, 20, 1, '#6a4628'); for (let q = 0; q < 9; q++) { stP(X + 2 + q, y - 43 + q, 3, 1, STINK); stP(X + 2 + q, y - 43 + q, 2, 1, '#3a2616'); }
    stP(X + 15, y - 42, 1, 9, '#8a7c5c'); stP(X + 14, y - 33, 3, 4, STINK); stP(X + 15, y - 33, 1, 3, '#8a7c5c');
    stP(X - 5, y - 30, 10, 12, STINK); stP(X - 4, y - 29, 8, 10, STPAPER[1]); stP(X - 4, y - 29, 8, 1, STPAPER[0]); stP(X + 3, y - 28, 1, 9, STPAPER[2]); stP(X - 2, y - 26, 4, 1, STPAPER[2]); stP(X - 2, y - 24, 5, 1, STPAPER[2]); stP(X - 2, y - 22, 3, 1, STPAPER[2]); stP(X, y - 29, 1, 1, '#22140c'); stP(X - 4, y - 20, 2, 1, STINK); }
  else if (k === 'book' || k === 'log' || k === 'paper') { /* a writing stand (plague town), a guard table under ice (fortress), a pew end (cathedral) */
    const wood = k === 'log' ? ['#2a2c38', '#4a5266', '#7e8aa0'] : ['#22140c', '#3a2616', '#6a4628'];
    stP(X - 9, y - 19, 18, 19, STINK); stP(X - 8, y - 18, 16, 3, wood[1]); stP(X - 8, y - 18, 16, 1, wood[2]); stP(X - 7, y - 15, 3, 15, wood[1]); stP(X - 7, y - 15, 1, 15, wood[2]); stP(X + 4, y - 15, 3, 15, wood[0]); stP(X - 4, y - 8, 8, 2, wood[0]); stP(X - 4, y - 8, 8, 1, wood[1]); stP(X - 4, y - 15, 8, 7, STINK);
    if (k === 'paper') { stP(X - 5, y - 21, 9, 3, STINK); stP(X - 4, y - 21, 7, 2, STPAPER[1]); stP(X - 4, y - 21, 7, 1, STPAPER[0]); stP(X - 2, y - 20, 4, 1, STPAPER[2]); }
    else { stP(X - 7, y - 23, 14, 5, STINK); stP(X - 6, y - 22, 6, 3, STPAPER[1]); stP(X, y - 22, 6, 3, STPAPER[1]); stP(X - 6, y - 22, 12, 1, STPAPER[0]); stP(X - 1, y - 22, 2, 3, STPAPER[2]); stP(X - 5, y - 21, 3, 1, STPAPER[2]); stP(X + 2, y - 21, 3, 1, STPAPER[2]); stP(X - 6, y - 19, 12, 1, '#5a1420'); }
    if (k === 'log') { stP(X - 8, y - 19, 16, 1, '#d4e4ee'); stP(X - 6, y - 23, 5, 1, '#f6fbff'); stP(X + 2, y - 23, 3, 1, '#f6fbff'); for (const [ix, il] of [[-7, 4], [-3, 2], [2, 5], [6, 3]]) { stP(X + ix, y - 15, 1, il, '#a8c0d2'); stP(X + ix, y - 15, 1, 1, '#f6fbff'); } } }
  else if (k === 'chalk') { /* chalk strokes on the oak of the gate, a little above head height */
    for (const [dx, dy, w] of [[-9, -40, 7], [0, -40, 5], [7, -40, 4], [-8, -36, 5], [-1, -36, 9], [-6, -32, 6], [3, -32, 4]]) { stP(X + dx, y + dy, w, 1, '#d8d4c0'); stP(X + dx + (w >> 1), y + dy, 1, 1, '#f6f2e0'); } stP(X - 10, y - 28, 2, 1, '#a8a490'); stP(X + 6, y - 27, 1, 2, '#a8a490'); }
  else if (k === 'carve') { /* a dressed block with fresh cuts in its face */
    stP(X - 11, y - 15, 22, 15, STINK); stP(X - 10, y - 14, 20, 14, Q[1]); stP(X - 10, y - 14, 20, 1, Q[3]); stP(X - 10, y - 13, 1, 13, Q[2]); stP(X + 8, y - 13, 2, 13, Q[0]); stP(X - 10, y - 2, 20, 2, Q[0]);
    for (const [dx, dy, w] of [[-7, -11, 5], [0, -11, 6], [-7, -8, 8], [3, -8, 4], [-6, -5, 4], [0, -5, 6]]) { stP(X + dx, y + dy, w, 1, STINK); stP(X + dx, y + dy + 1, w, 1, Q[3]); } }
  else if (k === 'grave') { const n = who === 'd' ? 2 : 1; for (let q = 0; q < n; q++) { const gx = X - (n - 1) * 15 + q * 30;
      /* the pit, the heaped earth beside it and the cut stone leaning at its head */
      stP(gx - 11, y - 1, 22, 4, STINK); stP(gx - 10, y, 20, 3, '#020206'); stP(gx - 10, y, 20, 1, Q[0]); stP(gx - 13, y - 1, 3, 1, Q[2]); stP(gx + 10, y - 1, 4, 1, Q[2]);
      stP(gx + 8, y - 5, 8, 5, STINK); stP(gx + 9, y - 4, 6, 4, Q[0]); stP(gx + 10, y - 5, 4, 1, Q[1]); stP(gx + 9, y - 4, 2, 1, Q[2]);
      stP(gx - 8, y - 25, 13, 25, STINK); stP(gx - 7, y - 26, 11, 1, STINK); stP(gx - 7, y - 24, 11, 24, Q[1]); stP(gx - 6, y - 25, 9, 1, Q[3]); stP(gx - 7, y - 24, 2, 24, Q[2]); stP(gx - 7, y - 24, 1, 12, Q[3]); stP(gx + 2, y - 23, 2, 23, Q[0]);
      stP(gx - 3, y - 21, 1, 5, Q[0]); stP(gx - 5, y - 19, 5, 1, Q[0]); stP(gx - 4, y - 13, 6, 1, Q[0]); stP(gx - 4, y - 10, 5, 1, Q[0]); stP(gx - 4, y - 6, 2, 1, '#e8dcd0'); stP(gx - 1, y - 6, 3, 1, '#e8dcd0'); stP(gx - 3, y - 4, 4, 1, '#e8dcd0'); } }
}
/* where a thing stands: its place in the script, moved aside if one of the level's own props (urn, coffin, statue, pillar) stands there */
function stX(f) { if (f.k === 'chalk') return f.x; const free = x => { for (const p of props) if (abs(p.x - x) < 17) return false; return true; }; for (const d of [0, 20, -20, 38, -38, 56, -56]) if (free(f.x + d)) return f.x + d; return f.x; }
function stNear(f) { const fx = stX(f); for (const h of heroes) if (h.st !== 'dead' && abs(h.x - fx) < 26 && h.y > GY - 12) return true; return false; }
function stQuiet(f) { if (state !== 'play' || dlgQ.length || charUI || lock || !T) return false; if (cineT > 0 || bossDie > 0) return false; for (const e of ens) if (!e.dead && abs(e.x - f.x) < 240) return false; try { const X = WX; if (X && X.k === 'flood' && X.st >= 1 && X.st <= 3 && f.x > X.x0 - 80) return false; if (X && X.k === 'tower' && X.st >= 1 && X.st <= 3) return false; } catch (e) { } return true; }
function stWorld(cx) { if (!T || state !== 'play') return; const S = stS(T.key); if (!S || !S.found) return; const A = T.ramp, who = stWho();
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (const f of S.found) { const X = round(stX(f) - cx); if (X < -40 || X > W + 40) continue; stProp(f, X, A, who);
    if (!ST.seen[T.key + ':' + f.id] && stQuiet(f) && !stNear(f)) { const tw = (time * 1.6 + f.x * 0.13) % 1, top = f.k === 'note' ? 52 : f.k === 'chalk' ? 46 : f.k === 'grave' ? 32 : 28; if (tw < 0.5) { const yy = GY - top - (tw < 0.25 ? 1 : 0); stP(X, yy - 2, 1, 5, STINK); stP(X - 2, yy, 5, 1, STINK); stP(X, yy - 1, 1, 3, '#ffe6a0'); stP(X - 1, yy, 3, 1, '#ffe6a0'); stP(X, yy, 1, 1, '#ffffff'); } } } }
function stWrap1(s, wmax) { const out = []; let ln = ''; for (const w of s.split(' ')) { const t = ln ? ln + ' ' + w : w; if (ln && hfW(STF, t) > wmax) { out.push(ln); ln = w; } else ln = t; } if (ln) out.push(ln); return out; }
/* as few rows as the width allows, and then as even as they can be, so no word is left alone on the last row */
function stWrap(s, wmax) { const a = stWrap1(s, wmax); if (a.length < 2) return a; for (let w = (wmax >> 1); w < wmax; w += 6) { const b = stWrap1(s, w); if (b.length === a.length) return b; } return a; }
function stPanel() { if (!T || state !== 'play' || !STF) return; const S = stS(T.key), P = ST.pan, dtp = clamp(time - P.last, 0, 0.05); P.last = time; let cur = null;
  if (S && S.found && time - (P.ban || 0) > 3.6) for (const f of S.found) if (stNear(f) && stQuiet(f)) { cur = f; break; }
  if (cur) { if (P.id !== cur.id) { P.id = cur.id; P.t = 0; } P.t = min(1, P.t + dtp * 4); ST.seen[T.key + ':' + cur.id] = 1; if (ST.dbg && !P.said) { P.said = cur.id; try { ST.dbg('found', cur); } catch (e) { } } }
  else { P.t = max(0, P.t - dtp * 5); P.said = ''; if (P.t <= 0) { P.id = ''; return; } cur = S && S.found && S.found.find(f => f.id === P.id); if (!cur) return; }
  const who = stWho(), WM = 236; if (P.key !== cur.id + who) { P.key = cur.id + who; P.rows = []; for (const t of cur.text) { const v = stV(t, who); if (v) { for (const r of stWrap(v, WM)) P.rows.push(r); P.rows.push(''); } } P.rows.pop(); } const rows = P.rows;
  let bh = 22; for (const r of rows) bh += r ? 10 : 4; const bw = WM + 24, x = (W - bw) >> 1, y = 30, d = P.t >= 1 ? 0 : P.t > 0.66 ? 1 : P.t > 0.33 ? 2 : 3, sm = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  if (d < 3) { stP(x - 2, y - 2, bw + 4, bh + 4, '#000000'); stP(x - 1, y - 1, bw + 2, bh + 2, '#a87a2c'); stP(x, y, bw, bh, '#0a0608'); stP(x + 1, y + 1, bw - 2, bh - 2, '#5a0c14'); stP(x + 2, y + 2, bw - 4, bh - 4, '#0e080b'); stP(x + 2, y + 2, bw - 4, 13, '#1a0a10'); stP(x + 2, y + 15, bw - 4, 1, '#3a1418');
    for (const sx of [x - 1, x + bw]) { const my = y + (bh >> 1); for (let q = 0; q < 4; q++) { stP(sx - 3 + q, my - q - 1, 7 - q * 2, 1, '#000000'); stP(sx - 3 + q, my + q, 7 - q * 2, 1, '#000000'); } for (let q = 0; q < 3; q++) { stP(sx - 2 + q, my - q - 1, 5 - q * 2, 1, q ? '#e8c060' : '#7a1420'); stP(sx - 2 + q, my + q, 5 - q * 2, 1, q === 2 ? '#e8c060' : '#7a1420'); } stP(sx - 2, my - 1, 1, 2, '#e8c060'); stP(sx + 2, my - 1, 1, 2, '#e8c060'); } }
  hfText(STF, cur.head, W >> 1, y + 5, '#e8c070', 1, 0, d); let ty = y + 21; for (const r of rows) { if (r) { hfText(STF, r, x + 12, ty, '#e8dcd0', 0, 0, d); ty += 10; } else ty += 4; }
  g.imageSmoothingEnabled = sm; }
if (typeof drawBackFx === 'function') { const b0 = drawBackFx; drawBackFx = function (cx) { const r = b0.apply(this, arguments); try { stWorld(cx); } catch (e) { } return r; }; }
if (typeof drawHud === 'function') { const h0 = drawHud; drawHud = function () { const r = h0.apply(this, arguments); try { stPanel(); } catch (e) { } return r; }; }
