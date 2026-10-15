// Synthesized sound effects and procedural music (Web Audio, no audio files).
(function () {
  const AU = G.audio = { ctx: null, muted: false };
  let master, sfxBus, musicBus, noiseBuf;

  AU.init = function () {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = AU.ctx = new AC();
    master = c.createGain(); master.gain.value = .8; master.connect(c.destination);
    sfxBus = c.createGain(); sfxBus.connect(master);
    musicBus = c.createGain(); musicBus.connect(master);
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.apply();
    setInterval(schedule, 100);
  };
  AU.apply = function () {
    if (!AU.ctx || !G.S) return;
    const a = G.S.audio || { music: .5, sfx: .7 };
    sfxBus.gain.value = a.sfx;
    musicBus.gain.setTargetAtTime(AU.muted ? 0 : a.music * .55, AU.ctx.currentTime, .3);
  };
  AU.toggleMusic = function () {
    AU.muted = !AU.muted; AU.apply();
    G.ui.toast(AU.muted ? 'Music muted (M)' : 'Music on (M)');
  };
  ['keydown', 'mousedown', 'touchstart'].forEach(ev => addEventListener(ev, AU.init, { passive: true }));

  // ---------- building blocks ----------
  function tone(type, f0, f1, t, dur, vol, bus, attack) {
    const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + (attack || .005));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + .05);
    return o;
  }
  function noise(t, dur, vol, ftype, f0, f1, q) {
    const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = ftype; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t, Math.random()); s.stop(t + dur + .05);
  }

  const SFX = {
    hoe: t => { noise(t, .15, .5, 'lowpass', 900, 200); tone('sine', 110, 60, t, .15, .5); },
    water: t => { noise(t, .35, .25, 'bandpass', 2400, 700, 2); noise(t + .08, .25, .15, 'bandpass', 1500, 900, 3); },
    chop: t => { noise(t, .08, .5, 'highpass', 1500); tone('triangle', 220, 140, t, .12, .35); },
    rock: t => { noise(t, .12, .45, 'bandpass', 900, 500, 2); tone('square', 140, 90, t, .1, .12); },
    swish: t => noise(t, .18, .3, 'bandpass', 4000, 1200, 1.5),
    plant: t => tone('sine', 380, 520, t, .09, .25),
    place: t => { tone('triangle', 300, 200, t, .1, .3); noise(t, .05, .2, 'lowpass', 600); },
    harvest: t => { tone('sine', 520, 880, t, .09, .3); tone('sine', 1180, 1180, t + .07, .1, .18); },
    coin: t => { tone('square', 988, 988, t, .07, .08); tone('square', 1319, 1319, t + .07, .28, .08); },
    cook: t => { noise(t, .9, .12, 'highpass', 3500); noise(t + .1, .6, .08, 'bandpass', 6000, 3000); },
    click: t => tone('sine', 900, 700, t, .035, .12),
    bell: t => { tone('sine', 1568, 1568, t, 1.2, .18); tone('sine', 2093, 2093, t + .12, 1, .12); },
    door: t => { tone('triangle', 320, 210, t, .18, .25); noise(t, .1, .15, 'lowpass', 500); },
    error: t => tone('square', 180, 150, t, .16, .08),
    eat: t => { tone('sine', 480, 520, t, .07, .25); tone('sine', 640, 700, t + .1, .08, .25); },
    cluck: t => { tone('square', 700, 900, t, .06, .07); tone('square', 820, 1000, t + .09, .07, .06); },
    moo: t => {
      const c = AU.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(115, t + .7);
      f.type = 'lowpass'; f.frequency.value = 600;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .1); g.gain.exponentialRampToValueAtTime(.0001, t + .8);
      o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + .85);
    },
    heart: t => [523, 659, 784].forEach((f, i) => tone('sine', f, f, t + i * .07, .18, .15)),
    discover: t => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, t + i * .09, .35, .18)),
    sleep: t => [784, 659, 523, 392].forEach((f, i) => tone('sine', f, f, t + i * .16, .5, .12, null, .04)),
    talk: t => { for (let i = 0; i < 4; i++) tone('triangle', 300 + Math.random() * 250, 0, t + i * .07, .06, .1); },
    paper: t => noise(t, .15, .2, 'highpass', 2500),
  };
  AU.sfx = function (name) {
    if (!AU.ctx || !SFX[name] || AU.ctx.state !== 'running') return;
    SFX[name](AU.ctx.currentTime + .01);
  };

  // ---------- music ----------
  // Chord progressions per mood; notes are MIDI numbers (root of each chord).
  const SONGS = {
    spring: { bpm: 92, prog: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], scale: [0, 2, 4, 7, 9], key: 72 },
    summer: { bpm: 100, prog: [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]], scale: [0, 2, 4, 7, 9], key: 67 },
    fall: { bpm: 84, prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], scale: [0, 3, 5, 7, 10], key: 69 },
    winter: { bpm: 72, prog: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], scale: [0, 3, 5, 7, 10], key: 74 },
    kitchen: { bpm: 112, prog: [[53, 57, 60, 64], [50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59]], scale: [0, 2, 4, 7, 9], key: 65, swing: true },
    night: { bpm: 64, prog: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], scale: [0, 2, 3, 7, 8], key: 69, sparse: true },
  };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  let nextT = 0, step = 0, bar = 0, mel = 0, curSong = null;

  function mood() {
    if (!G.S || !G.P) return 'spring';
    if (G.P.scene === 'rest') return 'kitchen';
    if (G.S.time >= 20 * 60 || G.S.time < 6 * 60) return 'night';
    return G.SKEYS[G.S.season];
  }
  function pad(f, t, dur, vol) {
    const c = AU.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine';
    o.frequency.value = f; o2.frequency.value = f * 1.005;
    lp.type = 'lowpass'; lp.frequency.value = 1400;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .4); g.gain.linearRampToValueAtTime(vol * .7, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(musicBus);
    o.start(t); o2.start(t); o.stop(t + dur + .1); o2.stop(t + dur + .1);
  }
  function pluck(f, t, vol, dur) { tone('triangle', f, f, t, dur || .45, vol, musicBus, .01); }

  function schedule() {
    if (!AU.ctx || AU.ctx.state !== 'running' || !G.started) return;
    const now = AU.ctx.currentTime;
    if (nextT < now) nextT = now + .05;
    while (nextT < now + .35) {
      if (step === 0) curSong = SONGS[mood()];
      const S = curSong, beat = 60 / S.bpm, eighth = beat / 2;
      const chord = S.prog[bar % S.prog.length];
      const t = nextT + (S.swing && step % 2 ? eighth * .33 : 0);
      if (step === 0) {
        chord.forEach(n => pad(mtof(n), t, beat * 4, S.sparse ? .05 : .06));
        tone('sine', mtof(chord[0] - 12), 0, t, beat * 1.5, .18, musicBus, .02);
      }
      if (step === 4) tone('sine', mtof(chord[S.swing ? 1 : 0] - 12), 0, t, beat * 1.5, .14, musicBus, .02);
      if (S.swing && (step === 2 || step === 6)) tone('sine', mtof(chord[2] - 12), 0, t, beat, .1, musicBus, .02);
      // melody: a gentle random walk over the scale, landing on chord tones on strong beats
      const play = S.sparse ? Math.random() < .3 : Math.random() < (step % 2 ? .45 : .75);
      if (play) {
        mel = Math.max(-3, Math.min(7, mel + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
        const deg = ((mel % 5) + 5) % 5, oct = Math.floor(mel / 5);
        let note = S.key + S.scale[deg] + oct * 12;
        if (step % 4 === 0) { const ct = chord.map(n => n + 12); note = ct.reduce((a, b) => Math.abs(b - note) < Math.abs(a - note) ? b : a); }
        pluck(mtof(note), t, S.sparse ? .07 : .09, S.sparse ? .9 : .45);
      }
      nextT += eighth;
      step = (step + 1) % 8;
      if (step === 0) bar++;
    }
  }
})();
