/* Everyone Sits on Capy: the rules and the pile, with no drawing in here.
   World units: x = 0 is the middle of Capy's back, y = 0 is the water, up is negative.
   The pile is a chain. Every animal keeps an offset on the one below plus a small lean of its own.
   For every seat we ask where the weight above it sits. Inside the seat: it wobbles. Outside: it tips.
   Runs in the page (window.CapySim) and in node (require) so bots can play it. */
(root => {
  const DT = 1 / 120, GUESTS = 60, SPACING = 290, RIG = 308, PLANK = 118, GRAV = 1500, REACH = 130, SNUG = 8, LIVES = 3, CAPY_TOP = 60;

  // seat: half width of the place others sit on. base: half width of its bottom. h: height. m: weight. pts: on the wooden tag.
  const SPECIES = {
    turtle:   { name: 'Turtle',   trait: 'Fast asleep. Good seat.', pts: 1, seat: 44, base: 48, h: 44, m: 3 },
    frog:     { name: 'Frog',     trait: 'Hops to the middle.',     pts: 2, seat: 28, base: 28, h: 42, m: 1 },
    monkey:   { name: 'Monkey',   trait: 'Holds on tight.',         pts: 2, seat: 32, base: 33, h: 60, m: 2 },
    bird:     { name: 'Bird',     trait: 'Leaves if sat on.',       pts: 2, seat: 18, base: 18, h: 38, m: .5 },
    duck:     { name: 'Duck',     trait: 'Walks until sat on.',     pts: 3, seat: 30, base: 34, h: 56, m: 1.6 },
    hedgehog: { name: 'Hedgehog', trait: 'You will bounce.',        pts: 3, seat: 32, base: 32, h: 42, m: 1.2 },
    sloth:    { name: 'Sloth',    trait: 'Nods off sideways.',      pts: 4, seat: 33, base: 38, h: 68, m: 2.6 },
    bear:     { name: 'Bear',     trait: 'Very heavy.',             pts: 5, seat: 42, base: 50, h: 86, m: 6 }
  };
  // who can turn up, by how many guests have already come
  const PHASES = [
    { upto: 3,  bag: ['turtle', 'frog', 'monkey'] },
    { upto: 9,  bag: ['turtle', 'duck', 'frog', 'bird', 'monkey', 'duck'] },
    { upto: 18, bag: ['turtle', 'sloth', 'duck', 'hedgehog', 'monkey', 'frog', 'bird', 'bear', 'turtle'] },
    { upto: 999, bag: ['turtle', 'sloth', 'duck', 'hedgehog', 'monkey', 'frog', 'bird', 'bear', 'sloth', 'bear', 'duck'] }
  ];
  const T = { speed0: 112, speed1: 262, K: 60, C: 7, G: .05, thin: .35, tip: 3, fall: .42, breeze0: 2, breeze: .8, comfy: 18, rough: .25, kick: 34 };

  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  function create(opts = {}) {
    const rnd = opts.seed == null ? Math.random : mulberry(opts.seed);
    const on = opts.on || (() => {});
    const s = {
      t: 0, over: false, finished: false, score: 0, lives: LIVES, streak: 0, bestStreak: 0, tallest: 0, count: 0,
      pile: [], rope: [], fallers: [], came: 0, seated: 0, shift: 0, top: -CAPY_TOP, sway: 0, swayV: 0, sink: 0, sinkV: 0, danger: 0, hurt: 0, lock: 0
    };
    let bag = [], phase = null, uid = 0, acc = 0, endIn = -1;

    function pick() {
      const p = PHASES.find(q => s.came < q.upto);
      if (p !== phase || !bag.length) { phase = p; bag = p.bag.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } }
      return bag.pop();
    }
    function invite(x) {
      const k = pick();
      s.rope.push({ id: ++uid, k, sp: SPECIES[k], x, n: ++s.came, dir: rnd() < .5 ? -1 : 1, ph: rnd() * 6.28, dropped: false, swing: 0 });
    }
    const speed = () => T.speed0 + (T.speed1 - T.speed0) * Math.pow(clamp((s.came - 2) / (GUESTS - 2), 0, 1), .85);
    const ropeY = () => s.top - RIG;
    // the board swings a little more as the morning goes on; what you see is where it drops from
    const guestX = g => g.x + g.swing;

    function layout() {
      const n = s.pile.length;
      let A = 0, px = 0, py = -CAPY_TOP + s.sink;
      // s.sway is how far the top of the pile has drifted sideways; share it out so the pile curves
      const tall = s.pile.reduce((c, p) => c + p.sp.h - 5, 0), bend = n ? clamp(2 * s.sway / (tall * (n + 1) / Math.max(1, n)) / n, -.06, .06) : 0;
      for (let i = 0; i < n; i++) {
        const it = s.pile[i], a = A + it.lean + bend, e = Math.sign(it.lean) * it.sp.base * .8 * Math.min(1, Math.abs(it.lean) / .12);
        const u = it.dx + e;
        it.sx = px; it.sy = py; it.sa = A;
        it.x = px + Math.cos(A) * u - Math.cos(a) * e;
        it.y = py + Math.sin(A) * u - Math.sin(a) * e;
        it.a = a;
        const h = (it.sp.h - 5) * (1 - it.sq);
        px = it.x + Math.sin(a) * h; py = it.y - Math.cos(a) * h;
        it.cx = it.x + Math.sin(a) * h * .5 + it.slump * Math.cos(a); A = a;
      }
      s.tx = px; s.ty = py; s.ta = A;
    }
    function stress() { // how close every seat is to tipping
      let M = 0, X = 0, worst = 0;
      for (let i = s.pile.length - 1; i >= 0; i--) {
        const it = s.pile[i], below = i ? s.pile[i - 1].sp.seat : 58;
        M += it.sp.m; X += it.sp.m * it.cx;
        const lo = Math.max(-below, it.dx - it.sp.base), hi = Math.min(below, it.dx + it.sp.base), half = Math.max(5, (hi - lo) / 2), c = (hi + lo) / 2;
        it.r = (X / M - it.sx - c) / half / (it.k === 'monkey' ? 1.45 : 1);
        worst = Math.max(worst, Math.abs(it.r));
      }
      s.danger = worst;
    }
    function pay(it) {
      if (it.paid) return; it.paid = true;
      let p = it.sp.pts, bonus = 0;
      if (it.snug) { s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); bonus = Math.min(5, s.streak); } else s.streak = 0;
      s.score += p + bonus; s.seated++;
      on('pay', { it, pts: p, bonus, streak: s.streak });
    }
    function loseLife(x, why) {
      if (s.over || s.hurt > 0) return;
      s.hurt = 1.1; s.lives--; s.streak = 0; on('life', { x, why, lives: s.lives });
      if (s.lives <= 0) { s.over = true; on('over', {}); }
    }
    function topple(j) {
      const gone = s.pile.splice(j), dir = Math.sign(gone[0].lean) || 1;
      gone.forEach((it, i) => {
        s.fallers.push({ id: it.id, k: it.k, sp: it.sp, dir: it.dir, x: it.x, y: it.y, a: it.a, vx: dir * (70 + i * 26 + rnd() * 30), vy: -60 - rnd() * 60, va: dir * (1.2 + rnd() * 2), loose: true });
      });
      s.pile.forEach((it, i) => { it.lv -= dir * .25 * (i + 1) / s.pile.length; });
      on('topple', { n: gone.length, dir });
      loseLife(gone[0].x, 'topple');
    }
    function land(f) {
      const top = s.pile[s.pile.length - 1];
      let off = (f.x - s.tx) * Math.cos(s.ta);
      if (top && top.k === 'bird') { // off it goes; the newcomer keeps falling onto whoever is below
        s.pile.pop(); pay(top); s.fallers.push({ id: top.id, k: 'bird', sp: top.sp, dir: Math.sign(-off) || 1, x: top.x, y: top.y, a: 0, vx: (Math.sign(-off) || 1) * 120, vy: -260, va: 0, fly: true });
        f.vy *= .35; f.prevY = -1e9; layout(); on('flyoff', { x: top.x, y: top.y }); return;
      }
      if (top && top.k === 'hedgehog' && !f.bounced) {
        f.bounced = true; f.vy = -430; f.vx = clamp(off, -20, 20) * .55; f.y = s.ty; top.sqv += 3; on('bounce', { x: f.x, y: s.ty }); return;
      }
      const snug = Math.abs(off) <= SNUG; if (snug) off *= .25;
      const it = { id: f.id, k: f.k, sp: f.sp, dir: f.dir, dx: off, lean: 0, lv: 0, sq: 0, sqv: 0, age: 0, slump: 0, walked: 0, snug, paid: false, satOn: false, hop: 0, r: 0, x: f.x, y: f.y, a: 0, cx: f.x };
      if (top) { top.satOn = true; if (top.k === 'sloth') top.slump *= .6; pay(top); }
      s.fallers.splice(s.fallers.indexOf(f), 1); s.pile.push(it);
      const n = s.pile.length, push = it.sp.m * (snug ? .15 : 1) * clamp(off / 30, -1, 1);
      s.pile.forEach((p, i) => { const d = n - 1 - i; p.kick = d * .028; p.kickV = (2.2 + it.sp.m * .55) / (1 + d * .35); });
      s.swayV += push * T.kick; if (snug) { s.swayV *= .4; s.sway *= .7; s.pile.forEach(p => { p.lv *= .5; }); }
      s.sinkV += 14 + it.sp.m * 9;
      if (snug) pay(it);
      layout(); s.count = n; s.tallest = Math.max(s.tallest, n);
      on('land', { it, snug, off, n });
    }

    function tick() {
      s.t += DT; s.hurt = Math.max(0, s.hurt - DT); s.lock = Math.max(0, s.lock - DT);
      // rope
      if (!s.over) {
        const v = speed() * DT, wob = clamp((s.came - 14) / 40, 0, 1) * 13;
        s.shift += v;
        for (const g of s.rope) { g.x += v; g.swing = Math.sin(s.t * 2.1 + g.ph) * wob; }
        const last = s.rope[s.rope.length - 1];
        if (s.came < GUESTS && (!last || last.x > -(opts.reach || 900) + SPACING)) invite(last ? last.x - SPACING : -330);
        while (s.rope.length && s.rope[0].x > (opts.reach || 900) + 120) s.rope.shift();
        const next = s.rope.find(g => !g.dropped && g.x < REACH + 10);
        if (!next && s.came >= GUESTS && !s.fallers.some(f => !f.loose && !f.fly)) { if (endIn < 0) endIn = 1.3; }
        if (endIn >= 0 && (endIn -= DT) < 0) { s.pile.forEach(pay); s.over = s.finished = true; s.score += s.pile.length; on('finish', { bonus: s.pile.length }); on('over', {}); }
      }
      // temperaments
      const n = s.pile.length;
      for (let i = 0; i < n; i++) {
        const it = s.pile[i]; it.age += DT;
        const free = i === n - 1;
        if (it.k === 'frog' && free && !it.snug) {
          if (it.age > .28 && it.hop === 0) { it.hop = .001; it.from = it.dx; on('hop', { it }); }
          if (it.hop > 0 && it.hop < 1) { it.hop = Math.min(1, it.hop + DT * 3.4); it.dx = it.from * (1 - .85 * it.hop); if (it.hop === 1) it.sqv += 2.4; }
        } else if (it.hop > 0) it.hop = 1;
        if (it.k === 'duck' && free && it.age > .6 && !s.over) { it.dx += it.dir * 8 * DT; it.walked += 8 * DT; }
        if (it.k === 'sloth' && free && it.age > .5 && !s.over) it.slump = clamp(it.slump + it.dir * 6.5 * DT, -46, 46);
        if (it.kick != null && (it.kick -= DT) <= 0) { it.sqv += it.kickV; it.kick = null; }
        it.sqv += (-260 * it.sq - 15 * it.sqv) * DT; it.sq = clamp(it.sq + it.sqv * DT, -.22, .34);
        if (!it.paid && it.age > .4 && Math.abs(it.r) < .97 && it.age < 9) pay(it);
      }
      s.sinkV += (-120 * s.sink - 9 * s.sinkV) * DT; s.sink += s.sinkV * DT;
      // whole pile sway: slower and wider as it grows, calmer with every turtle
      const turtles = s.pile.reduce((c, p) => c + (p.k === 'turtle' ? 1 : 0), 0), w = 3.4 / Math.sqrt(1 + n * .07);
      const gust = Math.min(30, T.breeze0 + T.breeze * n) * Math.sin(s.t * 1.15 + Math.sin(s.t * .43) * 1.7);
      s.swayV += (-w * w * (s.sway - gust) - (.9 + .16 * turtles) * s.swayV) * DT; s.sway += s.swayV * DT;
      layout(); stress();
      let fell = -1;
      for (let i = 0; i < n; i++) {
        const it = s.pile[i], r = it.r, R = Math.abs(r);
        if (R < 1) it.lv += (-T.K * (it.lean - T.G * r / (1 + n * T.thin)) - T.C * it.lv) * DT;
        else it.lv += (Math.sign(r) * T.tip * (R - .8) - .8 * it.lv) * DT;
        if (i < n - 1 && R < 1.15) it.dx -= clamp(r, -.8, .8) * T.comfy * (it.snug ? 1 : T.rough) * DT; // sat-on animals shuffle to get comfy, snug ones quickest, so a pause helps
        it.lean += it.lv * DT;
        if (Math.abs(it.lean) > T.fall && fell < 0) fell = i;
      }
      if (fell >= 0) topple(fell);
      s.count = s.pile.length;
      layout();
      s.top += (Math.min(-CAPY_TOP, s.ty) - s.top) * (1 - Math.exp(-3.2 * DT));
      // whoever is in the air
      for (let i = s.fallers.length - 1; i >= 0; i--) {
        const f = s.fallers[i]; if (!f) continue;
        if (f.fly) { f.vy += -160 * DT; f.x += f.vx * DT; f.y += f.vy * DT; f.life = (f.life || 0) + DT; if (f.life > 3) s.fallers.splice(i, 1); continue; }
        const y0 = f.y; f.vy += GRAV * DT; f.x += (f.vx || 0) * DT; f.y += f.vy * DT; if (f.loose) f.a += f.va * DT;
        if (!f.loose && !f.missed && f.vy > 0 && f.y >= s.ty) {
          const top = s.pile[s.pile.length - 1], off = f.x - s.tx, lim = (top ? top.sp.seat : 58) + f.sp.base * .45;
          if (Math.abs(off) <= lim) { land(f); continue; }
          if (y0 < s.ty + 4 || f.bounced) {
            if (f.k === 'bird') { f.fly = true; f.vx = Math.sign(off) * 120; f.vy = -240; s.streak = 0; on('flyoff', { x: f.x, y: f.y }); continue; }
            f.missed = true; f.loose = true; f.vx = Math.sign(off) * 26; f.va = Math.sign(off) * 1.4; on('miss', { x: f.x });
          }
        }
        if (f.y > 8) { s.fallers.splice(i, 1); on('splash', { f, x: f.x }); if (f.missed) loseLife(f.x, 'miss'); }
      }
    }

    const api = {
      s, SPECIES, speed, ropeY, guestX,
      // the guest a tap would drop right now
      ready() { let b = null; for (const g of s.rope) if (!g.dropped && Math.abs(guestX(g)) < REACH && (!b || Math.abs(g.x) < Math.abs(b.x))) b = g; return b; },
      drop() {
        if (s.over || s.lock > 0) return false;
        const g = api.ready(); if (!g) { on('early', {}); return false; }
        g.dropped = true; g.at = s.t; s.lock = .3;
        s.fallers.push({ id: g.id, k: g.k, sp: g.sp, dir: g.dir, x: guestX(g), y: ropeY() + PLANK, a: 0, vx: 0, vy: 0, va: 0 });
        on('drop', { g }); return true;
      },
      step(dt) { acc += Math.min(dt, .25); while (acc >= DT - 1e-9) { acc -= DT; tick(); } }
    };
    layout(); return api;
  }
  const CapySim = { create, SPECIES, T, GUESTS, PLANK, RIG, REACH, SNUG, CAPY_TOP, SPACING };
  if (typeof module !== 'undefined' && module.exports) module.exports = CapySim; else root.CapySim = CapySim;
})(typeof window !== 'undefined' ? window : globalThis);
