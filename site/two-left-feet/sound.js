/* Two Left Feet: all sound is made here, nothing is loaded. The feet are the drummer: every step plays its own drum and,
   when the strut is going, books the shaker, bass, marimba and horns that fit before the next step is due. */
(() => {
  function create(isMuted) {
    let ac = null, out = null, noise = null, n = 0, wind = null; const ROOT = 87.31, CHORDS = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], RIFF = [[0, 2, 1, 2], [1, 0, 2, 0], [0, 1, 2, 1], [2, 1, 0, 1]], hz = s => ROOT * Math.pow(2, s / 12);
    function wake() {
      if (isMuted()) return; if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = .8; out.connect(g); g.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (ac.state === 'suspended') ac.resume();
    }
    const live = () => ac && !isMuted() && ac.state === 'running';
    function env(g, t, vol, len, soft = .004) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(.0006, t + len); }
    function tone(f0, f1, len, vol, type = 'sine', at = 0, wob = 0, depth = .12, soft) { if (!live()) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); if (wob) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = wob; lg.gain.value = f0 * depth; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + len); } env(g, t, vol, len, soft); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .03); }
    function hiss(f0, f1, len, vol, q = 1, at = 0, type = 'bandpass') { if (!live()) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); env(g, t, vol, len); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .4, len + .02); }
    const kick = (v = .5, at = 0) => { tone(150, 46, .2, v, 'sine', at); hiss(1800, 500, .02, v * .3, 1, at); }, clap = (v = .3, at = 0) => { hiss(1700, 1200, .13, v, 1.2, at); tone(230, 150, .08, v * .5, 'triangle', at); }, shake = (v, at) => hiss(6800, 8200, .05, v, 1.4, at);
    const marimba = (s, v, at) => { tone(hz(s), hz(s), .28, v, 'sine', at); tone(hz(s) * 4, hz(s) * 4, .06, v * .4, 'sine', at); }, bass = (s, v, at, len) => tone(hz(s), hz(s), len, v, 'triangle', at, 0, 0, .01), horn = (s, v, at, len) => tone(hz(s) * .985, hz(s), len, v, 'sawtooth', at, 0, 0, .02);
    function band(level, T, at0 = 0) { // what goes on top of this step
      const c = CHORDS[(n >> 2) % 4], i = n & 3; n++; if (level > 0) { shake(.1, at0 + T * .5); if (level > 1) { shake(.05, at0 + T * .25); shake(.05, at0 + T * .75); } }
      if (level > 1) { bass(c[0], .34, at0, T * .6); if (i & 1) bass(c[2] > 11 ? c[2] - 12 : c[2], .24, at0 + T * .5, T * .4); }
      if (level > 2) RIFF[i].forEach((k, j) => { if ((j + i) % 4 !== 3) marimba(c[k] + 24 + (j === 2 ? 12 : 0), .13, at0 + T * j / 4); }); if (level > 3 && i !== 2) c.forEach(q => horn(q + 24, .034, at0 + T * .5, i === 3 ? T * .55 : .1));
    }
    const api = {
      wake, sleep() { if (ac && ac.state === 'running') ac.suspend(); }, get ctx() { return ac; },
      step(leg, level, beat, even) { leg ? clap(.3 + level * .02) : kick(.5 + level * .03); if (even) band(level, Math.max(.26, Math.min(.9, beat || .6))); },
      level(l, up) { if (up) [0, 4, 7, 12].slice(0, l + 1).forEach((s, i) => marimba(s + 36, .12, i * .055)); },
      ding: leg => marimba(leg ? 43 : 36, .2, 0),
      crouch() { api.uncrouch(); if (!live()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(110, t); o.frequency.linearRampToValueAtTime(330, t + .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .08); o.connect(g); g.connect(out); o.start(t); wind = { o, g }; }, // the wind-up rises with the jump it will give
      uncrouch() { if (!wind) return; const t = ac.currentTime; wind.g.gain.cancelScheduledValues(t); wind.g.gain.setTargetAtTime(0, t, .015); wind.o.stop(t + .1); wind = null; },
      jump(p, q) { api.uncrouch(); tone(190, 520 + p * 420, .24, .2, 'triangle', 0, q < .6 ? 21 : 0, .16); hiss(500, 2600, .28, .12, .8); }, landed(p, q) { kick(.6 + p * .2); clap(.3); if (q > .9) [0, 4, 7].forEach((s, i) => marimba(s + 31, .13, i * .03)); else tone(330, 190, .24, .12, 'sawtooth', .04, 18, .1); },
      stub() { tone(210, 90, .12, .32, 'square'); hiss(1400, 500, .06, .3, 1.5); tone(620, 460, .16, .08, 'sawtooth', .1, 30, .15); }, bump() { hiss(3000, 1200, .22, .34, .7); tone(240, 420, .16, .14, 'triangle'); }, tip() { tone(260, 150, .34, .12, 'sawtooth', 0, 15, .04); }, clonk() { tone(150, 60, .2, .5); tone(420, 300, .08, .22, 'square'); hiss(900, 300, .1, .3); },
      squeak() { tone(620, 1500, .16, .13, 'triangle', 0, 34, .1); tone(1300, 500, .2, .09, 'triangle', .15); },
      woah() { tone(300, 520, .16, .1, 'sawtooth', 0, 9, .05); tone(520, 330, .22, .1, 'sawtooth', .16, 13, .08); }, phew() { tone(760, 420, .2, .05, 'sine', .05); hiss(2400, 900, .22, .05, .8, .05); },
      fall(kind) { api.uncrouch(); if (kind === 'pit') return tone(1300, 160, .62, .17, 'sine', 0, 7, .03); tone(980, 170, .42, .16, 'triangle', 0, 12, .05); [0, .09, .17].forEach((t, i) => tone(700 + i * 90, 380, .08, .11, 'sawtooth', t, 40, .2)); if (kind === 'snap') tone(200, 1100, .5, .12, 'triangle', .05); },
      thud(kind) { tone(120, 36, .34, .6); hiss(500, 120, .25, .4, .7); tone(170, 90, .12, .2, 'square'); if (kind === 'pit') return tone(180, 1300, .3, .16, 'triangle', .06); if (kind === 'splash') [0, .18, .36].forEach(t => api.splash(.35, t)); else if (kind === 'flop') tone(210, 460, .3, .14, 'triangle', .1, 20, .1); hiss(900, 2600, .5, .11, 3, .05); tone(640, 1050, .42, .035, 'sawtooth', .08, 24, .06); },
      ahem() { tone(190, 150, .09, .16, 'sawtooth', .08, 50, .1); tone(230, 170, .17, .18, 'sawtooth', .24, 45, .1); }, snap() { hiss(2600, 1200, .05, .5, 2); hiss(2200, 900, .06, .5, 2, .1); tone(90, 60, .2, .3, 'square'); },
      splash(v = 1, at = 0) { hiss(1500, 380, .45, .34 * v, .6, at); for (let i = 0; i < 4; i++) tone(420 + i * 130, 900 + i * 160, .07, .07 * v, 'sine', at + .1 + i * .06); },
      stomp(leg) { leg ? clap(.45) : kick(.75); [0, 4, 7].forEach(s => horn(s + (leg ? 31 : 24), .04, 0, .16)); hiss(5200, 7000, .16, .1, .8); },
      finish() { [[0, 4, 7], [5, 9, 12], [7, 11, 14], [12, 16, 19]].forEach((c, i) => c.forEach(s => horn(s + 24, .05, i * .17, i === 3 ? .8 : .13))); hiss(5000, 7000, .9, .14, .5, .51); n = 0; for (let i = 0; i < 12; i++) { const t = .95 + i * .5; i & 1 ? clap(.2, t) : kick(.36, t); band(4, .5, t); } },
      end(won) { api.uncrouch(); if (won) [0, 4, 7, 12].forEach((s, i) => marimba(s + 36, .14, i * .09)); else [[7, 0], [6, .3], [5, .6], [4, .9]].forEach(([s, t], i) => horn(s + 12, .07, t, i === 3 ? .9 : .24)); }
    };
    return api;
  }
  window.FeetSound = { create };
})();
