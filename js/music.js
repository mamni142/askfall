/* ---------- music: medieval modal tunes on chip voices ----------
   Pulse-wave lead and harmony, triangle bass and noise drums (the 8-bit side), plus a filtered organ pad,
   bells and the game's echo (the 16-bit side). One tune per place: title, each act, and the boss.
   Everything is original and generated here; there are no audio files. */
const MUS = { vol: 1, lv: [0, 0.4, 0.8], nm: ['AV', 'LÅG', 'HÖG'], g: null, cur: null, sg: null, ch: [], waves: {}, store: 'askfall.music' };
const MN = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function mMidi(s) { let i = 1, n = MN[s[0]]; if (s[i] === '#') { n++; i++; } else if (s[i] === 'b') { n--; i++; } return n + 12 * (+s.slice(i) + 1); }
const mHz = m => 440 * 2 ** ((m - 69) / 12);
/* "d5:2 e5:1 -:3" -> [[midi or null or drum letter, steps], ...] */
function mSeq(str) { return str.trim().split(/[\s|]+/).filter(Boolean).map(t => { const [n, l] = t.split(':'); return [n === '-' ? null : /^[ksht]$/.test(n) ? n : mMidi(n), +l || 1]; }); }
/* chords -> a part: pat is "degree,octave:steps ..." with degree 1 root, 3 third, 5 fifth */
function mChords(list, pat) { const out = []; for (const c of list.split(/\s+/)) { const minor = /m$/.test(c), root = mMidi(c.replace(/m$/, '').toLowerCase() + '0'), iv = { 1: 0, 3: minor ? 3 : 4, 5: 7 }; for (const p of pat.split(/\s+/)) { const [d, l] = p.split(':'), [deg, oc] = d.split(','); out.push([deg === '-' ? null : root + iv[deg] + 12 * +oc, +l]); } } return out; }

const SONGS = {
  /* title and hero select: a slow lament in D dorian, three beats to the bar */
  title: { bpm: 76, parts: [
    { w: 'p25', v: 0.085, env: 'lead', seq: mSeq(`d5:2 e5:1 f5:3 | e5:2 d5:1 c5:3 | d5:2 a4:1 a4:3 | -:6 | f5:2 g5:1 a5:3 | g5:2 f5:1 e5:3 | f5:1 e5:1 d5:1 c#5:3 | d5:6 |
      a5:2 a5:1 c6:3 | b5:2 a5:1 g5:3 | a5:2 f5:1 e5:3 | d5:2 e5:1 c5:3 | d5:2 f5:1 a5:3 | g5:1 f5:1 e5:1 d5:3 | e5:2 c#5:1 d5:3 | d5:6`) },
    { w: 'tri', v: 0.2, env: 'lead', seq: mChords('Dm C Dm Dm F C A Dm F G Dm C Dm Gm A Dm', '1,2:4 5,2:2') },
    { w: 'saw', v: 0.05, env: 'pad', seq: mChords('Dm C Dm Dm F C A Dm F G Dm C Dm Gm A Dm', '1,3:6') },
    { w: 'saw', v: 0.04, env: 'pad', seq: mChords('Dm C Dm Dm F C A Dm F G Dm C Dm Gm A Dm', '5,3:6') },
    { w: 'sine', v: 0.06, env: 'bell', seq: mSeq('-:18 a5:6 -:18 d6:6 -:18 e6:6 -:12 d6:6 a5:6') },
    { w: 'drum', v: 0.5, seq: mSeq('t:6 -:6') }] },
  /* act 1, the moor: a wary march in A aeolian, six to the bar */
  act0: { bpm: 104, parts: [
    { w: 'p25', v: 0.075, env: 'lead', seq: mSeq(`a4:2 b4:1 c5:2 b4:1 | a4:2 e4:1 e4:3 | c5:2 d5:1 e5:2 d5:1 | c5:1 b4:1 a4:1 b4:3 | a4:2 b4:1 c5:2 d5:1 | e5:3 g5:2 e5:1 | d5:2 c5:1 b4:2 g4:1 | a4:6 |
      e5:2 e5:1 g5:2 e5:1 | d5:2 c5:1 d5:3 | c5:2 c5:1 e5:2 c5:1 | b4:2 a4:1 g#4:3 | a4:1 b4:1 c5:1 d5:1 e5:1 f5:1 | e5:2 c5:1 a4:3 | b4:2 g#4:1 e4:2 g#4:1 | a4:6`) },
    { w: 'p50', v: 0.03, env: 'pluck', seq: mChords('Am Am C G Am Em G Am C G Am E Am Am E Am', '1,3:1 3,3:1 5,3:1 1,4:1 5,3:1 3,3:1') },
    { w: 'tri', v: 0.2, env: 'lead', seq: mChords('Am Am C G Am Em G Am C G Am E Am Am E Am', '1,2:2 1,2:1 5,2:2 1,2:1') },
    { w: 'saw', v: 0.035, env: 'pad', seq: mChords('Am Am C G Am Em G Am C G Am E Am Am E Am', '5,3:6') },
    { w: 'drum', v: 0.42, seq: mSeq('k:2 h:1 s:2 h:1 k:2 h:1 s:1 h:1 h:1') }] },
  /* act 2, the cathedral: organ figures in E phrygian */
  act1: { bpm: 118, parts: [
    { w: 'p25', v: 0.075, env: 'lead', seq: mSeq(`e5:3 f5:1 e5:2 d5:2 | e5:4 b4:4 | g5:3 f5:1 e5:2 d5:2 | e5:8 | a5:3 g5:1 f5:2 e5:2 | f5:2 e5:2 d5:2 c5:2 | d5:3 e5:1 f5:2 d5:2 | e5:8 |
      b5:2 a5:2 g5:2 f5:2 | g5:4 e5:4 | a5:2 g5:2 f5:2 e5:2 | f5:4 d5:4 | e5:2 f5:2 g5:2 a5:2 | g5:2 f5:2 e5:2 d5:2 | f5:4 f5:2 d5:2 | e5:8`) },
    { w: 'p50', v: 0.032, env: 'pluck', seq: mChords('Em F Em Em Am F Dm Em G C F Dm Em G F Em', '1,3:1 5,3:1 1,4:1 3,4:1 5,4:1 3,4:1 1,4:1 5,3:1') },
    { w: 'tri', v: 0.2, env: 'lead', seq: mChords('Em F Em Em Am F Dm Em G C F Dm Em G F Em', '1,2:4 1,2:2 5,2:2') },
    { w: 'saw', v: 0.045, env: 'pad', seq: mChords('Em F Em Em Am F Dm Em G C F Dm Em G F Em', '1,3:8') },
    { w: 'saw', v: 0.035, env: 'pad', seq: mChords('Em F Em Em Am F Dm Em G C F Dm Em G F Em', '5,3:8') },
    { w: 'drum', v: 0.4, seq: mSeq('k:2 h:2 s:2 h:1 k:1 k:2 h:2 s:2 h:2') }] },
  /* act 3, the crypt: slow, low, with the devil's interval and a heartbeat drum */
  act2: { bpm: 72, parts: [
    { w: 'p25', v: 0.07, env: 'lead', seq: mSeq('d4:4 eb4:4 | d4:2 a4:2 ab4:4 | g4:4 f4:2 eb4:2 | d4:8 | d5:4 c5:2 bb4:2 | a4:4 ab4:4 | g4:2 f4:2 eb4:2 c#4:2 | d4:8') },
    { w: 'tri', v: 0.22, env: 'lead', seq: mSeq('d2:8 d2:8 g1:8 d2:8 bb1:8 a1:8 g1:4 a1:4 d2:8') },
    { w: 'saw', v: 0.05, env: 'pad', seq: mSeq('d3:8 d3:8 d3:8 d3:8 d3:8 c#3:8 d3:8 d3:8') },
    { w: 'saw', v: 0.04, env: 'pad', seq: mSeq('a3:8 ab3:8 bb3:8 a3:8 f3:8 e3:8 g3:4 e3:4 a3:8') },
    { w: 'sine', v: 0.05, env: 'bell', seq: mSeq('-:8 d6:8 -:8 a5:8 -:8 eb6:8 -:8 d6:8') },
    { w: 'drum', v: 0.5, seq: mSeq('t:1 t:3 -:4') }] },
  /* the drowned plague town: a rocking lament in G minor, six to the bar, like water against the house walls, with a tolling bell */
  plague: { bpm: 84, parts: [
    { w: 'p25', v: 0.07, env: 'lead', seq: mSeq(`g4:2 a4:1 bb4:3 | a4:2 g4:1 d4:3 | g4:2 bb4:1 eb5:3 | d5:2 c5:1 a4:3 | bb4:2 a4:1 g4:3 | c5:2 eb5:1 g5:3 | f#5:2 d5:1 a4:3 | g4:6 |
      d5:2 d5:1 f5:3 | c5:2 a4:1 f4:3 | bb4:2 c5:1 d5:3 | d5:1 c5:1 bb4:1 a4:3 | g5:2 f5:1 eb5:3 | eb5:2 d5:1 c5:3 | d5:2 f#4:1 a4:3 | g4:6`) },
    { w: 'p50', v: 0.028, env: 'pluck', seq: mChords('Gm Gm Eb D Gm Cm D Gm Bb F Gm D Eb Cm D Gm', '1,3:1 5,3:1 3,4:1 1,4:1 3,4:1 5,3:1') },
    { w: 'tri', v: 0.2, env: 'lead', seq: mChords('Gm Gm Eb D Gm Cm D Gm Bb F Gm D Eb Cm D Gm', '1,2:4 5,2:2') },
    { w: 'saw', v: 0.04, env: 'pad', seq: mChords('Gm Gm Eb D Gm Cm D Gm Bb F Gm D Eb Cm D Gm', '1,3:6') },
    { w: 'saw', v: 0.03, env: 'pad', seq: mChords('Gm Gm Eb D Gm Cm D Gm Bb F Gm D Eb Cm D Gm', '5,3:6') },
    { w: 'sine', v: 0.05, env: 'bell', seq: mSeq('-:12 d6:6 -:6 | -:12 g5:6 -:6 | -:12 bb5:6 -:6 | -:12 d6:6 a5:6') },
    { w: 'drum', v: 0.4, seq: mSeq('t:3 h:2 h:1 k:3 h:2 h:1') }] },
  /* the frozen fortress: a cold, stiff march in B minor, four to the bar, a snare like a far-off watch and high notes like ice */
  fortress: { bpm: 96, parts: [
    { w: 'p25', v: 0.07, env: 'lead', seq: mSeq(`b4:3 c#5:1 d5:4 | f#5:4 d5:2 b4:2 | g5:3 f#5:1 e5:2 d5:2 | c#5:6 a#4:2 | b4:3 c#5:1 d5:2 f#5:2 | g5:4 e5:4 | f#5:2 e5:2 c#5:2 a#4:2 | b4:8 |
      a5:4 f#5:2 d5:2 | e5:4 c#5:2 a4:2 | g5:2 f#5:2 e5:2 b4:2 | c#5:4 f#5:4 | b5:3 a5:1 g5:2 d5:2 | g5:2 e5:2 b4:4 | a#4:2 c#5:2 e5:2 f#5:2 | b4:8`) },
    { w: 'tri', v: 0.2, env: 'lead', seq: mChords('Bm Bm G F# Bm Em F# Bm D A Em F# G Em F# Bm', '1,2:3 1,2:1 5,2:2 1,2:2') },
    { w: 'saw', v: 0.04, env: 'pad', seq: mChords('Bm Bm G F# Bm Em F# Bm D A Em F# G Em F# Bm', '1,3:8') },
    { w: 'saw', v: 0.03, env: 'pad', seq: mChords('Bm Bm G F# Bm Em F# Bm D A Em F# G Em F# Bm', '5,3:8') },
    { w: 'sine', v: 0.045, env: 'bell', seq: mSeq('-:8 f#6:8 -:8 b5:8 -:8 d6:8 -:8 c#6:8') },
    { w: 'drum', v: 0.4, seq: mSeq('k:3 s:1 s:2 h:2 k:2 s:2 h:2 s:1 s:1') }] },
  /* the boss: a driving dance of death in D minor */
  boss: { bpm: 152, parts: [
    { w: 'p25', v: 0.08, env: 'lead', seq: mSeq(`d5:1 d5:1 f5:1 d5:1 a5:2 g5:2 | f5:1 e5:1 d5:1 e5:1 f5:2 e5:2 | d5:1 d5:1 f5:1 d5:1 bb5:2 a5:2 | g5:1 f5:1 e5:1 f5:1 e5:2 c#5:2 |
      d5:1 d5:1 f5:1 d5:1 a5:2 g5:2 | f5:1 g5:1 a5:1 bb5:1 c6:2 bb5:2 | a5:2 g5:2 f5:2 e5:2 | d5:4 d6:4 | f5:2 a5:2 c6:2 a5:2 | g5:2 bb5:2 d6:2 bb5:2 | a5:2 c#6:2 e6:2 c#6:2 | d6:4 a5:4 |
      bb5:1 a5:1 g5:1 f5:1 e5:1 f5:1 g5:1 e5:1 | a5:1 g5:1 f5:1 e5:1 d5:1 e5:1 f5:1 d5:1 | g5:1 f5:1 e5:1 d5:1 c#5:1 d5:1 e5:1 c#5:1 | d5:8`) },
    { w: 'p50', v: 0.035, env: 'pluck', seq: mChords('Dm Dm Bb A Dm Bb Gm Dm F Gm A Dm Gm Dm A Dm', '1,3:1 3,3:1 5,3:1 3,3:1 1,4:1 5,3:1 3,3:1 5,3:1') },
    { w: 'tri', v: 0.22, env: 'pluck', seq: mChords('Dm Dm Bb A Dm Bb Gm Dm F Gm A Dm Gm Dm A Dm', '1,2:1 1,2:1 1,3:1 1,2:1 1,2:1 1,2:1 1,3:1 5,2:1') },
    { w: 'saw', v: 0.045, env: 'pad', seq: mChords('Dm Dm Bb A Dm Bb Gm Dm F Gm A Dm Gm Dm A Dm', '1,3:8') },
    { w: 'drum', v: 0.5, seq: mSeq('k:1 h:1 s:1 h:1 k:1 k:1 s:1 h:1') }] },
};

function mWave(d) { if (MUS.waves[d]) return MUS.waves[d]; const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let i = 1; i < n; i++) re[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * d); return MUS.waves[d] = AC.createPeriodicWave(re, im); }
function mNote(p, midi, t, dur, out) {
  const o = AC.createOscillator(), a = AC.createGain(), v = p.v; let end = t + dur;
  if (p.w === 'p25') o.setPeriodicWave(mWave(0.25)); else if (p.w === 'p50') o.setPeriodicWave(mWave(0.5)); else o.type = p.w === 'tri' ? 'triangle' : p.w === 'saw' ? 'sawtooth' : 'sine';
  o.frequency.setValueAtTime(mHz(midi), t);
  if (p.env === 'pluck') { a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(v * 0.08, t + Math.min(dur, 0.22)); a.gain.linearRampToValueAtTime(0.0001, end); }
  else if (p.env === 'pad') { a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(v, t + Math.min(0.18, dur * 0.4)); a.gain.setValueAtTime(v, end - 0.06); a.gain.linearRampToValueAtTime(0.0001, end + 0.12); end += 0.12; }
  else if (p.env === 'bell') { end = t + 1.8; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0005, end); const o2 = AC.createOscillator(), a2 = AC.createGain(); o2.frequency.value = mHz(midi) * 2.76; a2.gain.setValueAtTime(v * 0.35, t); a2.gain.exponentialRampToValueAtTime(0.0005, t + 0.5); o2.connect(a2); a2.connect(out); o2.start(t); o2.stop(t + 0.55); }
  else { /* lead: quick attack, settle, slight vibrato on long notes, short release */
    a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(v, t + 0.012); a.gain.linearRampToValueAtTime(v * 0.68, t + Math.min(0.09, dur * 0.5)); a.gain.setValueAtTime(v * 0.68, Math.max(t + 0.02, end - 0.03)); a.gain.linearRampToValueAtTime(0.0001, end);
    if (dur > 0.5 && p.w !== 'tri') { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(mHz(midi) * 0.012, t + 0.4); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(end + 0.05); } }
  if (p.w === 'saw') { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.5; o.connect(f); f.connect(a); } else o.connect(a);
  a.connect(out); o.start(t); o.stop(end + 0.05);
}
function mDrum(k, t, v, out) {
  if (k === 'k' || k === 't') { const o = AC.createOscillator(), a = AC.createGain(), d = k === 't' ? 0.42 : 0.13; o.type = k === 't' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(k === 't' ? 96 : 130, t); o.frequency.exponentialRampToValueAtTime(k === 't' ? 52 : 42, t + d); a.gain.setValueAtTime(v * (k === 't' ? 0.5 : 0.42), t); a.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(a); a.connect(out); o.start(t); o.stop(t + d + 0.02); if (k === 'k') return; }
  const d = k === 'h' ? 0.035 : k === 't' ? 0.1 : 0.13, s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = MUS.nb; f.type = k === 't' ? 'lowpass' : 'bandpass'; f.frequency.value = k === 'h' ? 7200 : k === 't' ? 300 : 1900; f.Q.value = 0.8;
  a.gain.setValueAtTime(v * (k === 'h' ? 0.09 : k === 't' ? 0.3 : 0.2), t); a.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(f); f.connect(a); a.connect(out); s.start(t, Math.random() * 0.5, d + 0.02);
}
function mStart(name) {
  if (MUS.sg) { const g0 = MUS.sg, t = AC.currentTime; try { g0.gain.cancelScheduledValues(t); g0.gain.setValueAtTime(g0.gain.value, t); g0.gain.linearRampToValueAtTime(0.0001, t + 0.7); } catch (e) { } setTimeout(() => { try { g0.disconnect(); } catch (e) { } }, 1500); }
  MUS.cur = name; MUS.sg = null; MUS.ch = []; const S = SONGS[name]; if (!S) return;
  const sg = MUS.sg = AC.createGain(), t0 = AC.currentTime + (MUS.cur0 ? 0.6 : 0.15); MUS.cur0 = 1; sg.gain.setValueAtTime(0.0001, AC.currentTime); sg.gain.linearRampToValueAtTime(1, t0 + 0.5); sg.connect(MUS.g);
  MUS.step = 30 / S.bpm; MUS.ch = S.parts.map(p => ({ p, i: 0, t: t0 }));
}
function mWant() {
  if (typeof state === 'undefined') return null;
  if (state === 'title' || state === 'select') return 'title';
  if (state === 'play') { if (typeof bossRef !== 'undefined' && bossRef && !bossRef.dead) return 'boss'; return (typeof T !== 'undefined' && T && T.key && { moor: 'act0', plague: 'plague', fortress: 'fortress', cathedral: 'act1', crypt: 'act2' }[T.key]) || 'act' + (typeof act === 'number' ? Math.max(0, Math.min(2, act)) : 0); }
  return null; /* text cards between the acts are silent */
}
function mTick() {
  if (typeof AC === 'undefined' || !AC || !master) return;
  if (!MUS.g) { MUS.g = AC.createGain(); MUS.g.gain.value = MUS.lv[MUS.vol]; MUS.g.connect(master); const n = AC.sampleRate, b = MUS.nb = AC.createBuffer(1, n, n), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1; }
  if (AC.state === 'suspended') return;
  let w = MUS.vol ? mWant() : null;
  /* victory: when the boss falls its tune stops on a short fanfare, and the place's own tune returns after it */
  if (MUS.cur === 'boss' && w && w !== 'boss' && state === 'play' && bossRef && bossRef.dead && !(MUS.hold > AC.currentTime)) { MUS.hold = AC.currentTime + 5; mStart(null); mFanfare(); }
  if (MUS.hold > AC.currentTime && w && w !== 'boss' && w !== 'title') w = null;
  if (w !== MUS.cur) mStart(w);
  const now = AC.currentTime, sg = MUS.sg; if (!sg) return;
  for (const c of MUS.ch) { if (c.t < now - 0.3) c.t = now + 0.05; let guard = 0;
    while (c.t < now + 0.3 && guard++ < 32) { const [n, l] = c.p.seq[c.i], d = l * MUS.step; if (n != null) { if (c.p.w === 'drum') mDrum(n, c.t, c.p.v, sg); else mNote(c.p, n, c.t, d * 0.94, sg); } c.t += d; c.i = (c.i + 1) % c.p.seq.length; } }
}
function mFanfare() { const t = AC.currentTime + 0.25, out = MUS.g, L = { w: 'p25', v: 0.085, env: 'lead' }, Bs = { w: 'tri', v: 0.2, env: 'lead' }, Pd = { w: 'saw', v: 0.05, env: 'pad' };
  [['d5', 0, 0.2], ['d5', 0.22, 0.2], ['d5', 0.44, 0.2], ['f#5', 0.66, 0.5], ['e5', 1.2, 0.3], ['f#5', 1.52, 0.3], ['a5', 1.86, 1.9]].forEach(([n, at, d]) => mNote(L, mMidi(n), t + at, d, out));
  [['d2', 0, 0.6], ['d2', 0.66, 0.5], ['a2', 1.2, 0.6], ['d2', 1.86, 1.9]].forEach(([n, at, d]) => mNote(Bs, mMidi(n), t + at, d, out));
  for (const n of ['d4', 'f#4', 'a4']) mNote(Pd, mMidi(n), t + 1.86, 2.2, out); mNote({ w: 'sine', v: 0.07, env: 'bell' }, mMidi('d6'), t + 1.86, 1, out); mDrum('t', t, 0.5, out); mDrum('t', t + 1.86, 0.6, out); }
function mVol(v) { MUS.vol = v; try { localStorage.setItem(MUS.store, String(v)); } catch (e) { } if (MUS.g) MUS.g.gain.setTargetAtTime(MUS.lv[v], AC.currentTime, 0.1); }
{
  try { const v = localStorage.getItem(MUS.store); if (v != null && MUS.lv[+v] != null) MUS.vol = +v; } catch (e) { }
  setInterval(() => { try { mTick(); } catch (e) { if (!MUS.err) { MUS.err = e; console.error(e); } } }, 90);
  /* menu sounds in the same voice as the music: a lute-like pluck, a rising fifth with a bell, a dull refusal */
  const pl = (m, v, dl, d = 0.09) => { tone(mHz(m), mHz(m) * 0.995, d, v, 'square', dl); tone(mHz(m + 12), mHz(m + 12), d * 0.6, v * 0.35, 'triangle', dl); };
  sfx.ui = () => { pl(74, 0.045, 0); pl(81, 0.03, 0.045, 0.07); };
  sfx.ok = () => { pl(62, 0.05, 0); pl(69, 0.05, 0.06); pl(74, 0.05, 0.12); pl(81, 0.045, 0.18, 0.16); tone(mHz(86), mHz(86), 0.7, 0.035, 'sine', 0.18); noise(0.05, 5200, 0.03, 2, 0.18); };
  sfx.no = () => { tone(mHz(50), mHz(45), 0.16, 0.07, 'square', 0); tone(mHz(44), mHz(41), 0.2, 0.06, 'square', 0.09); noise(0.08, 300, 0.08, 1); };
}

/* ---------- weapon sounds per class ----------
   Warrior: a long rising swoosh of a huge blade, then a hard, heavy steel bite.
   Paladin: a duller, lower rush of a hammer head, then a deep blow with a bell-like ring. */
{
  const cls = () => { try { return H0 && H0.id ? 1 : 0; } catch (e) { return 0; } };
  const big = () => { try { return H0 && (H0.st === 'heavy' || H0.st === 'skill') ? 1 : 0; } catch (e) { return 0; } };
  const last = {}, thr2 = (k, d) => { const t = AC ? AC.currentTime : 0; if (t - (last[k] || -9) < d) return true; last[k] = t; return false; };
  sfx.swing = () => { if (!AC) return; const b = big();
    if (cls()) { /* hammer: low rush of air with a soft thump at the start */
      noise(0.3 + b * 0.12, 220, 0.34, 0.7, 0, 1100); noise(0.2, 520, 0.14, 1.2, 0.05, 1500); tone(120, 70, 0.16, 0.12, 'sine'); if (b) tone(660, 640, 0.3, 0.02, 'sine', 0.05); }
    else { /* greatsword: body of the blade, the whistling edge, and a faint ring of steel */
      noise(0.26 + b * 0.14, 380, 0.3, 0.7, 0, 3000); noise(0.16 + b * 0.08, 1800, 0.13, 2.2, 0.05, 5200); noise(0.22, 150, 0.2, 0.8, 0, 420); tone(2400, 1700, 0.2, 0.018, 'triangle', 0.06); if (b) tone(90, 55, 0.3, 0.16, 'sine'); } };
  sfx.hit = () => { if (!AC || thr2('hit', 0.035)) return;
    if (cls()) { /* blunt, deep, with a short bell tone */
      noise(0.16, 170, 1.1, 0.8, 0, 70); tone(105, 38, 0.2, 0.75, 'sine'); noise(0.05, 1500, 0.32, 1.2); for (const [f, v] of [[523, 0.07], [1318, 0.04], [2093, 0.025]]) tone(f, f * 0.985, 0.32, v, 'sine'); }
    else { /* hard steel bite: thud, crack, and a short harsh ring */
      noise(0.13, 300, 1.05, 0.9, 0, 110); tone(150, 42, 0.16, 0.62, 'square'); tone(78, 34, 0.14, 0.6, 'sine'); noise(0.045, 3800, 0.45, 1.6); tone(1900, 520, 0.07, 0.07, 'sawtooth'); noise(0.12, 900, 0.16, 4, 0.03, 260); } };
  sfx.heavy = () => { if (!AC || thr2('hvy', 0.05)) return;
    if (cls()) { /* the full weight of the hammer: ground-shaking boom and a long ring */
      noise(0.34, 120, 0.95, 0.7, 0, 45); tone(82, 26, 0.38, 0.6, 'sine'); tone(46, 24, 0.45, 0.4, 'triangle'); noise(0.07, 2200, 0.25, 1.2); for (const [f, v] of [[392, 0.09], [988, 0.055], [1568, 0.035], [2637, 0.02]]) { tone(f, f * 0.98, 0.9, v, 'sine'); tone(f * 1.006, f * 0.985, 0.7, v * 0.5, 'sine'); } }
    else { /* a slab of iron landing: deep crunch, a splitting crack, grinding metal */
      noise(0.28, 150, 0.95, 0.8, 0, 50); tone(96, 28, 0.32, 0.6, 'sine'); tone(190, 45, 0.2, 0.36, 'square'); noise(0.06, 4200, 0.34, 1.4); tone(2600, 600, 0.11, 0.09, 'sawtooth'); noise(0.22, 700, 0.26, 3.5, 0.04, 180); for (const [f, v] of [[1180, 0.035], [1790, 0.02]]) tone(f, f * 0.96, 0.3, v, 'square', 0.02); } };
}
/* loot chimes (called by js/loot.js when they exist). Gold: a struck bell and, a breath later, the same bell a fifth higher, about one second.
   Epic: its smaller cousin, one short bell with the fifth as a grace note, about 0.3 s. */
{ const bell = (f, d, v, dl) => { tone(f, f, d, v, 'sine', dl); tone(f * 2.01, f * 2, d * 0.6, v * 0.45, 'sine', dl); tone(f * 2.76, f * 2.74, d * 0.4, v * 0.28, 'sine', dl); tone(f * 5.4, f * 5.3, d * 0.16, v * 0.14, 'triangle', dl); noise(0.012, 6000, v * 0.5, 2, dl); };
  sfx.lootGold = () => { if (!AC) return; bell(659.26, 0.9, 0.11, 0); bell(987.77, 0.8, 0.1, 0.17); tone(1975.5, 1975.5, 0.5, 0.025, 'sine', 0.34); };
  sfx.lootEpic = () => { if (!AC) return; bell(783.99, 0.28, 0.08, 0); tone(1174.66, 1174.66, 0.2, 0.045, 'sine', 0.07); }; }
