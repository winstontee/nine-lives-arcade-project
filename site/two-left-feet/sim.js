/* Two Left Feet: the rules and the walk, with no drawing in here.
   World units: x runs along the road, 100 units are one metre. Heights go up from the road. Leg 0 is coral, leg 1 is teal.

   Walking. A held leg swings forward, fast while it is behind the other foot and slower once it is in front, so the
   hold decides the stride. The hip follows the middle of the two feet with some momentum. Balance is one number, s.b:
   0 is upright, +1 is on its face, -1 is on its tail. On two good feet it settles. On one foot it behaves like a broom
   on a palm: it runs off towards whichever side of that foot the other one is. A steady left, right, left, right
   cancels itself out, and dawdling does not.

   Jumping. A leg starts its swing the moment it is pressed. If the other leg is pressed within T.window while both
   were on the ground, that swing is taken back and the bird crouches instead. (The rig shows only a raised heel for
   the first moment of a swing, so nobody sees a leg go out and come back.) Letting go together makes it jump.

   Runs in the page (window.FeetSim) and in node (import it, then read globalThis.FeetSim). The only inputs are leg
   down and leg up, each on a numbered 1/120 s tick, so the same seed and the same list always give the same walk. */
(root => {
  /* ---------- the feel: tune here. The first group is the stride the owner approved, leave it alone ---------- */
  const T = {
    ramp: .05, fast: 840, mid: 430, slow: 230, comfy: 150, reach: 215,  // the swing: speeds in units a second, distances from the other foot
    wide: 178,                                                         // a longer stride than this tips the bird forward
    drop: .055, snap: 18,                                              // time to come down, and how far a near miss is helped on to good ground
    hipW: 11.5, hipZ: .62,                                             // the hip's spring: stiffness and damping
    G: 6, back: 9, B: 4, C: 5, patience: .45, tired: 16,               // on one foot: tipping forward, tipping back, runaway, damping; a leg held longer than this tips harder
    K: 26, K2: 6, catch: .55, catchEven: .4,                           // on two feet: spring, damping. A good landing keeps this much of the wobble, an even one less
    steady: .1,                                                        // how much calmer each strut level is
    air: .32, airPush: 2.4, slip: 7.5, split: .05, jolt: 4,            // both feet up, bad ground, long strides, uneven steps
    trip: .34, slide: .56, rise: .5, grace: .7,                        // a fall lasts trip + slide + rise = 1.4 s, then a moment of extra balance
    learn: 1000, learnEase: .5,                                        // the first stretch is this much gentler

    even: .22, gain: .065, lose: .1, proper: 80, quick: .34,           // the strut: how even a step must be, what an even or uneven one is worth. Shorter than proper earns nothing, short and quick is shuffling
    wrong: 2.2,                                                        // the jolt of landing on ground that is not yours, before it starts to slip

    window: .18, sync: .16, clean: .05, full: .6,                      // the jump: time to press together, to let go together, a gap nobody notices, and the hold that gives the longest one
    near: 130, far: 275, run: .16, low: 52, high: 90, lop: 3.4,        // shortest jump, extra at full power, share of walking speed, height, extra height, wobble when lopsided
    toe: 34, stub: 3.4, down: .045, downStride: 118, drops: .35,       // stairs: how close to a riser the toe catches, that stumble; going down, how a long stride tips it
    bump: 3.6, tip: 2.6,                                               // a tumbleweed against two planted feet, and a seesaw tipping under one
    stall: 5, tries: 3, windup: 3                                      // nothing can hold a round up: after 5 s and 3 lifts with no ground gained the bird hops on by itself, unpaid; a crouch lets go after 3 s
  };
  const DT = 1 / 120, HZ = 120, METRE = 100, LENGTH = 26000, LIVES = 3, DANCE = 7;
  const POINTS = { metre: 10, shuffle: 4, level: 5, levels: 4, arrive: 1000, shoe: 500, time: 1700, par: 135, late: 25 };
  const MAX_SCORE = LENGTH / METRE * (POINTS.metre + POINTS.level * POINTS.levels) + POINTS.arrive + LIVES * POINTS.shoe + POINTS.time;

  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------- the road ----------
     Ground kinds: tile and stone hold one leg only (zone.leg); log and saw (a seesaw) hold both; puddle is slippery;
     croc, river and gap drop you at once; bar is a log lying across the road that only a jump gets over.
     Anything not listed is plain ground and holds both. course.levels lists where the ground changes height.
     Every seed gets the same test at the same place. The seed picks colours, widths and spacing inside it.
     `room` is the length kept for a test and the rest after it, `soft` means a mistake there costs a wobble, not a fall. */
  const SLOTS = [
    { kind: 'plain', room: 1330 },
    // first third: one idea at a time
    { kind: 'tiles', n: 4, w: [122, 134], room: 1130 },
    { kind: 'puddles', w: [[78, 92]], room: 720 },
    { kind: 'bars', at: [0], soft: true, room: 850 },
    { kind: 'stairs', n: 2, rise: 28, tread: [138, 146], top: 230, room: 1330 },
    { kind: 'tiles', n: 5, w: [104, 134], room: 1130 },
    { kind: 'bars', at: [0, 470], room: 1110 },
    // second third: the same ideas for real, and four new ones
    { kind: 'river', n: 4, w: [100, 108], gap: [26, 34], room: 1080 },
    { kind: 'puddles', w: [[212, 220]], jump: true, soft: true, room: 860 },
    { kind: 'gap', w: [214, 224], room: 850 },
    { kind: 'weeds', at: [0, 520], room: 1330 },
    { kind: 'croc', w: [118, 124], room: 760 },
    { kind: 'stairs', n: 3, rise: 30, tread: [126, 138], top: 210, coloured: true, room: 1560 },
    { kind: 'saw', w: [400, 420], room: 980 },
    // last third: two at once
    { kind: 'tiles', n: 6, w: [84, 156], then: 'bar', room: 1560 },
    { kind: 'river', n: 5, w: [82, 96], gap: [32, 42], room: 1280 },
    { kind: 'weeds', at: [0, 430], puddle: true, room: 1180 },
    { kind: 'gap', w: [216, 228], then: 'bar', room: 1420 },
    { kind: 'saw', w: [380, 400], then: 'croc', room: 1370 },
    { kind: 'log', w: [72, 82], gap: [64, 74], room: 850 },
    { kind: 'tiles', n: 7, w: [76, 158], room: 1370 },
    { kind: 'stairs', n: 4, rise: 28, tread: [122, 132], top: 260, grand: true, room: 0 }
  ];
  function build(seed) {
    const rnd = mulberry(seed ^ 0x5EED), zones = [], sections = [], levels = [], weeds = [], pick = ([a, b]) => Math.round(a + rnd() * (b - a)); let from = 0;
    SLOTS.forEach((q, qi) => {
      if (q.kind === 'plain') { from += q.room; return; }
      let x = from + Math.round(rnd() * 110), leg = rnd() < .5 ? 0 : 1; const x0 = x, soft = !!q.soft, add = (k, w, o) => { zones.push(Object.assign({ k, x0: x, x1: x + w, soft }, o)); x += w; }, step = h => levels.push({ x, h });
      if (q.kind === 'tiles') for (let i = 0; i < q.n; i++, leg ^= 1) add('tile', pick(q.w), { leg });
      else if (q.kind === 'river') { for (let i = 0; i < q.n; i++, leg ^= 1) { add('river', pick(q.gap)); add('stone', pick(q.w), { leg }); } add('river', pick(q.gap)); }
      else if (q.kind === 'log') { add('river', pick(q.gap)); add('log', pick(q.w)); add('river', pick(q.gap)); }
      else if (q.kind === 'puddles') q.w.forEach((w, i) => { if (i) x += 230 + Math.round(rnd() * 70); add('puddle', pick(w), { jump: !!q.jump }); });
      else if (q.kind === 'bars') q.at.forEach(a => { x = x0 + a; add('bar', 44, { h: 46 }); });
      else if (q.kind === 'gap') add('gap', pick(q.w));
      else if (q.kind === 'croc') add('croc', pick(q.w));
      else if (q.kind === 'saw') add('saw', pick(q.w));
      else if (q.kind === 'weeds') { q.at.forEach((a, i) => weeds.push({ at: x0 + a, v: 150 + Math.round(rnd() * 50) })); if (q.puddle) { x += 330; add('puddle', 88); } x = x0 + q.at[q.at.length - 1] + 340; }
      else if (q.kind === 'stairs') {
        let h = 0; const run = up => { for (let i = 0; i < q.n; i++) { h += up ? q.rise : -q.rise; step(h); const w = pick(q.tread); if (q.coloured && (up || i < q.n - 1)) add('tile', w, { leg, stair: true }), leg ^= 1; else x += w; } };
        if (q.grand) { x = x0 + 60; run(true); x += q.top; run(true); } else { run(true); x += q.top; run(false); }
      }
      if (q.then === 'bar') { x += 330 + Math.round(rnd() * 60); add('bar', 44, { h: 46 }); } else if (q.then === 'croc') { x += 330 + Math.round(rnd() * 60); add('croc', 120); }
      sections.push({ kind: q.kind, x0, x1: x, slot: qi, third: x0 < LENGTH * .31 ? 0 : x0 < LENGTH * .62 ? 1 : 2, jump: !!q.jump, coloured: !!q.coloured, grand: !!q.grand }); from += q.room;
    });
    return { zones, sections, levels, weeds, length: LENGTH };
  }
  const zoneAt = (course, x) => { for (const z of course.zones) { if (x < z.x0) return null; if (x < z.x1) return z; } return null; };
  const heightAt = (course, x) => { let h = 0; for (const l of course.levels || []) { if (x < l.x) break; h = l.h; } return h; };
  const holds = (z, leg) => !z || z.k === 'log' || z.k === 'saw' || ((z.k === 'tile' || z.k === 'stone') && z.leg === leg);
  // the next riser that goes up between a and b, if there is one
  const riser = (course, a, b) => { let h = 0; for (const l of course.levels || []) { if (l.x > a && l.x <= b && l.h > h) return l; h = l.h; if (l.x > b) break; } return null; };
  // how far and how high a jump goes. power 0 to 1, v is the walking speed it was started with, q is 1 when both let go together
  const leap = (power, v = 0, q = 1) => ({ far: (T.near + T.far * power) * (.6 + .4 * q) + clamp(v, 0, 300) * T.run, high: (T.low + T.high * power) * (.75 + .25 * q), time: .34 + .26 * power });

  /* Can two careful pairs of feet get through? Searches pairs of foot positions on a 10 unit grid, using strides up to
     `stride`, landings at least `margin` inside good ground, clean standing jumps, and no strides over a bar. */
  function passable(course, stride = 178, margin = 14) {
    const G = 10, n = course.length / G, at = i => zoneAt(course, i * G), ok = [0, 1].map(leg => Array.from({ length: n + 1 }, (_, i) => { const x = i * G; if (riser(course, x, x + T.toe - 1)) return false; return [-margin, 0, margin].every(m => holds(zoneAt(course, x + m), leg)); }));
    const wall = Array.from({ length: n + 1 }, () => n), hop = Array(n + 1).fill(false); for (const z of course.zones) { if (z.k === 'bar') for (let i = 0; i * G < z.x0 && i <= n; i++) wall[i] = Math.min(wall[i], Math.floor((z.x0 - 20) / G)); if (['bar', 'gap', 'puddle', 'croc', 'river'].includes(z.k)) for (let i = Math.max(0, Math.floor((z.x0 - 330) / G)); i * G < z.x0 && i <= n; i++) hop[i] = true; }
    const seen = new Set(), todo = [[0, 0]]; let far = 0; const push = r => { const key = r[0] * 8192 + r[1]; if (!seen.has(key)) { seen.add(key); todo.push(r); } };
    while (todo.length) {
      const p = todo.pop(); far = Math.max(far, Math.min(p[0], p[1])); if (far >= n - 3) return true;
      const lo = Math.min(p[0], p[1]), hi = Math.max(p[0], p[1]);
      if (hop[hi] && (hi - lo) * G <= 150) for (let pw = .2; pw <= 1; pw += .1) {
        const l = leap(pw), mid = (lo + hi) / 2 * G, X = mid + l.far, a = Math.round((X - 26) / G), b = Math.round((X + 26) / G); if (b > n) continue; if (heightAt(course, mid) !== heightAt(course, X)) continue;
        if (course.zones.some(z => z.k === 'bar' && z.x1 > lo * G && z.x0 < X + 30 && [[lo * G, X - 26], [hi * G, X + 26]].some(([f, t]) => [z.x0 - 4, z.x1 + 4].some(e => { const u = (e - f) / (t - f); return u < 0 || u > 1 || 4 * l.high * u * (1 - u) < z.h * .8; })))) continue;
        const r = p[0] <= p[1] ? [a, b] : [b, a]; if (ok[0][r[0]] && ok[1][r[1]]) push(r);
      }
      for (const leg of [0, 1]) for (let q = Math.max(p[leg] + 1, p[1 - leg] - 4); q <= p[1 - leg] + stride / G && q <= Math.min(n, wall[p[leg]]); q++) if (ok[leg][q]) push(leg ? [p[0], q] : [q, p[1]]);
    }
    return false;
  }

  /* ---------- one walk ---------- */
  function create(opts = {}) {
    const seed = opts.seed == null ? 1 : opts.seed | 0, rnd = mulberry(seed), on = opts.on || (() => {}), course = opts.course || build(seed);
    const foot = x => ({ x, y: 0, up: false, down: false, dropping: 0, h: 0, t: 0, from: x, base: 0, base0: 0, slip: 0, bad: null, want: false, stubbed: false, alone: false });
    const s = {
      seed, tick: 0, t: 0, phase: 'walk', over: false, finished: false, score: 0, lives: LIVES, falls: 0, steps: 0, jumps: 0,
      feet: [foot(-32), foot(32)], x: 0, v: 0, b: 0, bv: 0, air: 0, grace: 0, metre: 0, strut: 0, level: 0, bestLevel: 0, beat: 0,
      lastLeg: -1, lastPlant: -9, tangle: 0, idle: 0, fall: null, crouch: null, jump: null, weeds: [], stall: { x: 0, t: 0, tries: 0 }, dance: 0, stomps: 0, near: 0, saves: 0, bonus: null
    };
    const queue = [], log = [], waiting = (course.weeds || []).slice(), saws = new Map(); let acc = 0;
    for (const z of course.zones) if (z.k === 'saw') saws.set(z, { a: 1, to: 1 }); // 1: the near end is down

    // the height of the ground, seesaws included
    function ground(x) { for (const [z, q] of saws) if (x >= z.x0 && x < z.x1) return 38 * (1 + (2 * (x - z.x0) / (z.x1 - z.x0) - 1) * q.a); return heightAt(course, x); }
    function setStrut(v) {
      s.strut = clamp(v, 0, 1); const l = clamp(Math.floor(s.strut * 5 + 1e-9), 0, POINTS.levels);
      if (l !== s.level) { const up = l > s.level; s.level = l; s.bestLevel = Math.max(s.bestLevel, l); on('level', { level: l, up }); }
    }
    function lift(i) { const f = s.feet[i]; f.up = true; f.alone = !s.feet[1 - i].up; f.dropping = 0; f.t = 0; f.from = f.x; f.base = f.base0 = f.y; f.want = f.stubbed = false; f.slip = 0; f.bad = null; s.idle = 0; s.stall.tries++; on('lift', { leg: i }); }
    // a foot meets the ground: help a near miss, then see whether the ground wants it. Returns the zone
    function settle(i, f) {
      let z = zoneAt(course, f.x);
      if (!holds(z, i)) for (let d = 2; d <= T.snap; d += 2) { const side = [f.x - d, f.x + d].find(x => holds(zoneAt(course, x), i) && !(zoneAt(course, x) && zoneAt(course, x).k === 'bar')); if (side != null) { f.x = side; z = zoneAt(course, side); break; } }
      f.y = ground(f.x); return z;
    }
    function badGround(i, f, z) { f.bad = z; s.bv -= T.wrong; on('bad', { leg: i, x: f.x, zone: z }); if (z.k === 'croc') tumble('snap'); else if (z.k === 'river') tumble('splash'); else if (z.k === 'gap') tumble('pit'); }
    function land(i) {
      const f = s.feet[i], o = s.feet[1 - i]; f.up = false; f.dropping = 0;
      if (s.phase === 'dance') { f.y = ground(f.x); s.stomps++; on('stomp', { leg: i, x: f.x }); return; }
      // stairs: a toe just short of the next step catches on it, a toe almost there is helped up
      const up = riser(course, f.x, f.x + T.toe); let stub = false;
      if (up && up.x > f.from) { if (up.x - f.x < 12) f.x = up.x + 6; else { stub = true; f.x = Math.max(f.from, up.x - T.toe - 2); } }
      const z = settle(i, f), good = holds(z, i), stride = f.x - (o.up ? o.from : o.x), gap = s.t - s.lastPlant, turn = s.lastLeg !== i, drop = (o.up ? o.base : o.y) - f.y;
      s.steps++;
      // an even beat builds the strut. The beat it is compared with follows the pair, so any steady speed will do
      const even = good && turn && !stub && s.beat > 0 && Math.abs(gap - s.beat) < s.beat * T.even && stride >= T.proper, tiny = turn && stride < T.proper && gap < T.quick;
      if (even) setStrut(s.strut + T.gain); else if (s.steps > 2) setStrut(tiny ? s.strut - .2 : s.strut - (good && turn && !stub ? T.lose : .2));
      if (turn && gap < 1.4) s.beat = s.beat ? s.beat + (gap - s.beat) * .35 : gap; else if (gap >= 1.4) s.beat = 0;
      s.lastLeg = i; s.lastPlant = s.t; s.tangle = tiny ? Math.min(6, s.tangle + 1) : Math.max(0, s.tangle - 2);
      if (good) { const c = even ? T.catchEven : T.catch; s.b *= c; s.bv *= c; } // a foot in the right place catches most of the wobble
      if (stride > T.wide) s.bv += (stride - T.wide) * T.split;
      if (!even) s.bv += (rnd() < .5 ? -1 : 1) * (.4 + rnd() * .6) * T.jolt * (s.steps > 6 ? 1 : .3) * (s.x < T.learn ? T.learnEase : 1);
      if (stub) { s.bv += T.stub; on('stub', { leg: i, x: f.x }); }
      if (drop > 6) s.bv += T.drops + Math.max(0, stride - T.downStride) * T.down;
      on('step', { leg: i, x: f.x, stride, even, good, tiny, zone: z });
      if (!good) badGround(i, f, z);
    }

    /* the jump */
    function crouch(first) { const f = s.feet[first]; f.up = false; f.dropping = 0; f.x = f.from; f.y = ground(f.x); s.crouch = { t: 0, v: Math.max(0, s.v), gone: [-1, -1] }; s.air = 0; on('crouch', { x: s.x }); }
    // the safety net: a hop to the next plain ground when a pair has tried and tried and got nowhere
    function rescue() {
      let to = s.x + 60; while (!plainAt(to) && to < LENGTH) to += 10; for (const f of s.feet) { f.up = f.want = false; f.dropping = f.slip = 0; f.bad = null; }
      s.crouch = null; s.air = 0; s.stall = { x: s.x, t: 0, tries: 0 }; setStrut(0); for (const w of s.weeds) if (w.x < to + 200) w.done = true;
      s.jump = { t: 0, T: .45 + (to - s.x) / 1600, q: 1, power: 1, high: 130, last: 1, x0: s.x, x1: to, back: false, help: true, feet: s.feet.map((f, i) => ({ x0: f.x, x1: to + (i ? 26 : -26), y0: f.y, y1: ground(to + (i ? 26 : -26)) })) }; on('help', { x: s.x, to });
    }
    function takeOff() {
      const c = s.crouch, gap = c.gone[0] < 0 || c.gone[1] < 0 ? T.sync : Math.abs(c.gone[0] - c.gone[1]) / HZ, q = 1 - clamp((gap - T.clean) / (T.sync - T.clean), 0, 1);
      const power = clamp(c.t / T.full, 0, 1), l = leap(power, c.v * Math.exp(-1.2 * c.t), q), [a, b] = s.feet, mid = (a.x + b.x) / 2, lead = a.x > b.x ? 26 : -26, last = c.gone[0] < 0 || c.gone[0] > c.gone[1] ? 0 : 1;
      let to = Math.min(mid + l.far, LENGTH - 40); s.crouch = null; s.jumps++; s.idle = 0;
      s.jump = { t: 0, T: l.time, q, power, high: l.high, last, x0: s.x, x1: to, back: false, feet: s.feet.map((f, i) => ({ x0: f.x, x1: to + (i ? -lead : lead), y0: f.y, y1: ground(to + (i ? -lead : lead)) })) };
      for (const f of s.feet) { f.want = false; f.bad = null; f.slip = 0; } on('jump', { q, power, x: s.x, to, last });
    }
    function flying() {
      const j = s.jump; j.t += DT; const u = Math.min(1, j.t / j.T); s.v = (j.x1 - j.x0) / j.T; s.x = j.x0 + (j.x1 - j.x0) * u;
      s.bv += (-14 * s.b - 4 * s.bv + (1 - j.q) * 5 * Math.cos(u * 9) * (j.last ? 1 : -1)) * DT; s.b = clamp(s.b + s.bv * DT, -.8, .8);
      for (let i = 0; i < 2; i++) {
        const f = s.feet[i], k = j.feet[i], w = i === j.last ? clamp(u - (1 - j.q) * .1, 0, 1) / (1 - (1 - j.q) * .1) : u; f.x = k.x0 + (k.x1 - k.x0) * u; f.y = k.y0 + (k.y1 - k.y0) * u + 4 * j.high * w * (1 - w);
        if (j.back || j.help || u >= 1) continue; const z = zoneAt(course, f.x);
        if (z && z.k === 'bar' && f.y < z.h * .8 && f.x > (z.x0 + z.x1) / 2 && u > .5) { if (!j.scraped) { j.scraped = true; s.bv += T.stub * .5; on('scrape', { leg: i, x: f.x }); } f.y = Math.max(f.y, z.h * .8); continue; } // the heel drags over the top
        if (z && z.k === 'bar' && f.y < z.h * .6 || u > .08 && f.y < heightAt(course, f.x) - 3) { // caught on something
          const g = z || riser(course, f.x - 60, f.x) || { x0: f.x };
          if (z && z.soft) { const back = z.x0 - 62; Object.assign(j, { back: true, t: 0, T: .3, x0: s.x, x1: back, high: 24, q: 0 }); j.feet.forEach((p, n) => { p.x0 = s.feet[n].x; p.y0 = s.feet[n].y; p.x1 = back + (n ? 26 : -26); p.y1 = 0; }); on('stub', { leg: i, x: f.x, bar: true }); return; }
          on('stub', { leg: i, x: g.x0, bar: !!z }); s.jump = null; return tumble('face');
        }
      }
      if (j.help) s.metre = Math.max(s.metre, Math.floor(s.x / METRE)); // carried, not walked: no points
      if (u < 1) return;
      for (const f of s.feet) { const z = zoneAt(course, f.x); if (z && z.k === 'bar' && (s.feet[0].x + s.feet[1].x) / 2 > (z.x0 + z.x1) / 2 - 8) { f.x = z.x1 + 4; s.bv += T.stub * .5; } }
      s.jump = null; s.x = (s.feet[0].x + s.feet[1].x) / 2; s.v *= .35; s.lastLeg = -1; s.lastPlant = s.t; s.steps++; s.tangle = 0;
      const zs = s.feet.map((f, i) => settle(i, f)), good = zs.map((z, i) => holds(z, i) && !(z && z.k === 'bar'));
      if (zs.some(z => z && z.k === 'bar')) { on('stub', { leg: 0, x: s.x, bar: true }); return tumble('face'); }
      if (j.q < 1) s.bv += (1 - j.q) * T.lop * (j.last ? 1 : -1); if (!j.back && !j.help) setStrut(s.strut + (j.q > .6 && good[0] && good[1] ? .1 : -.15));
      on('landed', { q: j.q, x: s.x, good: good[0] && good[1], power: j.power, back: j.back });
      for (let i = 0; i < 2 && s.phase === 'walk'; i++) if (!good[i]) badGround(i, s.feet[i], zs[i]);
      if (s.phase !== 'walk') return; const [a, b] = s.feet; if (a.want && b.want) { a.want = b.want = false; s.crouch = { t: 0, v: Math.max(0, s.v), gone: [-1, -1] }; on('crouch', { x: s.x }); } else if (a.want) lift(0); else if (b.want) lift(1);
    }

    const plainAt = x => { const h = heightAt(course, x); for (let d = -60; d <= 60; d += 15) if (zoneAt(course, x + d) || heightAt(course, x + d) !== h) return false; return !riser(course, x, x + 95); };
    // a fall is a trip, a long slide past the thing that caused it to the next plain ground, and a dignified return to the feet. Nothing is ever walked twice
    function tumble(kind) {
      let to = s.x + (kind === 'back' ? 170 : kind === 'flop' ? 130 : 260); while (!plainAt(to) && to < LENGTH) to += 10;
      to = Math.min(to, LENGTH - 60);
      s.lives--; s.falls++; s.phase = 'fall'; s.fall = { kind, t: 0, x0: s.x, x1: to, b: s.b, stage: 'trip', y0: Math.max(ground(s.x), 0), hole: kind === 'pit' ? course.zones.filter(z => z.k === 'gap').sort((a, b) => Math.abs(a.x0 + a.x1 - 2 * s.x) - Math.abs(b.x0 + b.x1 - 2 * s.x))[0] : null }; s.air = 0; s.near = 0; s.crouch = s.jump = null; setStrut(0); s.beat = 0; for (const w of s.weeds) w.done = true;
      on('fall', { kind, x: s.x, to, lives: s.lives });
    }
    function falling() {
      const f = s.fall, a = T.trip, b = a + T.slide, drift = 46, u = clamp((f.t + DT - a) / T.slide, 0, 1); f.t += DT;
      s.x = f.t < a ? f.x0 + drift * f.t / a : f.x0 + drift + (f.x1 - f.x0 - drift) * (1 - Math.pow(1 - u, 2.2));
      if (f.stage === 'trip' && f.t >= a) { f.stage = 'slide'; on('thud', { kind: f.kind, x: s.x }); }
      if (f.stage === 'slide' && f.t >= b) { f.stage = 'rise'; if (s.lives <= 0) { s.phase = 'out'; s.over = true; on('over', {}); return; } on('rise', { kind: f.kind, x: s.x }); }
      if (f.t >= b + T.rise) {
        s.phase = 'walk'; s.fall = null; s.v = s.b = s.bv = 0; s.grace = T.grace; s.lastLeg = -1; s.lastPlant = -9; s.tangle = 0; s.stall = { x: s.x, t: 0, tries: 0 };
        s.metre = Math.max(s.metre, Math.floor(s.x / METRE)); // metres slid are not metres walked: no points for them
        s.feet.forEach((q, i) => { q.x = q.from = s.x + (i ? 32 : -32); q.y = ground(q.x); q.up = q.want = false; q.dropping = q.slip = 0; q.bad = null; }); on('up', { x: s.x });
      }
    }
    function arrive() {
      const time = Math.floor(clamp(POINTS.time - Math.max(0, s.t - POINTS.par) * POINTS.late, 0, POINTS.time));
      s.bonus = { arrive: POINTS.arrive, shoes: s.lives * POINTS.shoe, time }; s.score += s.bonus.arrive + s.bonus.shoes + time;
      s.finished = true; s.phase = 'dance'; s.dance = 0; s.b *= .5; s.bv = 0; s.crouch = s.jump = null; on('finish', s.bonus);
    }

    // moves a lifted foot; true when it has just touched down
    function swing(f, o) {
      f.t += DT;
      if (f.dropping > 0) { f.dropping -= DT; const g = ground(f.x); f.y = g + Math.max(0, f.dropping / T.drop) * Math.max(0, f.h - g); return f.dropping <= 0; }
      const ref = o.up ? o.from : o.x, d = f.x - ref, k = clamp((d + 30) / 70, 0, 1), k2 = clamp((d - T.comfy + 15) / 30, 0, 1);
      const v = (T.fast + (T.mid - T.fast) * k + (T.slow - T.mid) * k2) * Math.min(1, f.t / T.ramp); let x = f.x;
      if (d < T.reach) x = Math.min(ref + T.reach, f.x + v * DT);
      for (const z of course.zones) if (z.k === 'bar' && f.from < z.x0 && x > z.x0 - 20 && o.x < z.x1) { x = Math.max(f.from, z.x0 - 20); if (!f.stubbed) { f.stubbed = true; s.bv += T.stub * .6; on('stub', { leg: s.feet.indexOf(f), x, bar: true }); } }
      f.x = x; const under = Math.max(ground(x), ground(x + 30)); f.base += clamp(under - f.base, -260 * DT, 620 * DT); // over the ground, and up early for a step
      f.y = f.base + 52 * (1 - Math.pow(1 - Math.min(1, f.t / .16), 2)); return false;
    }
    function pay() { s.metre++; s.score += (s.tangle > 2 ? POINTS.shuffle : POINTS.metre) + POINTS.level * s.level; }
    function rolling() { // tumbleweeds come up the road when the bird gets near
      while (waiting.length && s.x > waiting[0].at - 40) { const q = waiting.shift(); s.weeds.push({ x: q.at + 720, v: -q.v, done: false, bump: 0 }); on('weed', { x: q.at + 720 }); }
      for (const w of s.weeds) {
        w.x += w.v * DT; if (w.bump > 0) w.bump += DT; if (w.done || s.phase !== 'walk') continue; const d = w.x - s.x, [a, b] = s.feet;
        if (d > 50) continue; if (d < -50) { w.done = true; on('over the weed', {}); continue; }
        if (s.jump) { if (Math.min(a.y, b.y) - ground(s.x) < 30 && s.jump.t / s.jump.T > .5 && d > 0 && !s.jump.help) { w.done = true; tumble('face'); } continue; }
        w.done = true; if (!a.up && !b.up) { w.bump = DT; s.bv -= T.bump; on('bump', { x: w.x }); } else { on('bump', { x: w.x, hard: true }); tumble('face'); }
      }
      if (s.weeds.length && s.weeds[0].x < s.x - 1200) s.weeds.shift();
    }
    function tipping() { for (const [z, q] of saws) {
      const on2 = s.x > z.x0 && s.x < z.x1, to = on2 ? (s.x > (z.x0 + z.x1) / 2 + 12 ? -1 : q.to) : q.to; if (to !== q.to) { q.to = to; q.w = 0; on('tip', { x: s.x }); }
      if (q.a !== q.to) { q.w = (q.w || 0) + 34 * DT; q.a = Math.max(-1, q.a - q.w * DT); if (q.a === q.to) { const both = !s.feet[0].up && !s.feet[1].up; if (s.phase === 'walk' && !s.jump) s.bv += T.tip * (both ? .4 : 1); on('clonk', { x: z.x1, both }); } }
      for (const f of s.feet) if (!f.up && !s.jump && f.x >= z.x0 && f.x < z.x1) f.y = ground(f.x);
    } }
    function walking() {
      const [a, b] = s.feet; rolling(); if (s.phase !== 'walk') return; if (saws.size) tipping();
      const st = s.stall; if (s.x > st.x + 30) { st.x = s.x; st.t = st.tries = 0; } else if (st.tries && (st.t += DT) > T.stall && st.tries >= T.tries && !s.jump) { rescue(); return; }
      if (s.jump) { flying(); if (s.phase !== 'walk') return; }
      else {
        if (s.crouch) { const c = s.crouch; c.t += DT; const g = c.gone[0] >= 0 ? c.gone[0] : c.gone[1]; if (g >= 0 && (s.tick - g) / HZ > T.sync) { takeOff(); return; } if (c.t > T.windup) { c.gone = [s.tick, s.tick]; takeOff(); return; } }
        for (let i = 0; i < 2; i++) { const f = s.feet[i]; if (f.up && swing(f, s.feet[1 - i])) { land(i); if (s.phase !== 'walk') return; if (f.want) lift(i); } }
        // the hip
        const aim = (a.x + b.x) / 2 + s.v * .02; s.v += (T.hipW * T.hipW * (aim - s.x) - 2 * T.hipZ * T.hipW * s.v) * DT; s.x += s.v * DT;
        // balance
        s.grace = Math.max(0, s.grace - DT);
        const calm = (s.x < T.learn ? T.learnEase : 1) * (s.grace > 0 ? .35 : 1) * (1 - s.level * T.steady), slipping = !a.up && a.bad || !b.up && b.bad;
        let push = 0;
        if (a.up && b.up) { s.air += DT; push = T.airPush - T.C * s.bv; if (s.air > T.air) return tumble('flop'); }
        else {
          if (s.air > .1) s.bv += s.air * 1.6; s.air = 0;
          if (a.up || b.up) {
            const st = a.up ? b : a, sw = a.up ? a : b, off = clamp((sw.x - st.x) / 200, -1.1, 1.1), tired = clamp((sw.t - T.patience) / .5, 0, 1);
            push = ((off < 0 ? T.back : T.G + T.tired * tired) * off + T.B * s.b) * calm - T.C * s.bv;
          } else if (!slipping) push = -T.K * s.b - T.K2 * s.bv;
        }
        if (slipping) { const q = !a.up && a.bad ? a : b; q.slip += DT; q.x += 150 * DT * Math.max(0, 1 - q.slip); push -= T.slip; if (!zoneAt(course, q.x)) q.bad = null; }
        s.bv += push * DT; s.b += s.bv * DT;
      }
      const w = Math.abs(s.b); if (w > .5 && !s.near) { s.near = 1; on('near', { dir: Math.sign(s.b) }); } else if (w < .2 && s.near) { s.near = 0; s.saves++; on('save', {}); }
      if (s.b >= 1) return tumble('face'); if (s.b <= -1) return tumble('back');
      if (!a.up && !b.up && !s.jump && !s.crouch) { s.idle += DT; if (s.idle > 1.2) setStrut(s.strut - .25 * DT); }
      while (s.metre < Math.floor(s.x / METRE) && s.metre < LENGTH / METRE) pay();
      if (s.x >= LENGTH - 1) { while (s.metre < LENGTH / METRE) pay(); arrive(); }
    }
    function dancing() {
      const floor = ground(LENGTH + 90); s.dance += DT; s.feet.forEach((f, i) => {
        const home = LENGTH + 90 + (i ? 42 : -42); f.x += (home - f.x) * (1 - Math.exp(-7 * DT)); if (!f.up) { f.y += (floor - f.y) * (1 - Math.exp(-12 * DT)); return; } f.t += DT;
        if (f.dropping > 0) { f.dropping -= DT; f.y = floor + Math.max(0, f.dropping / T.drop) * (f.h - floor); if (f.dropping <= 0) land(i); } else f.y = floor + 88 * (1 - Math.pow(1 - Math.min(1, f.t / .2), 2));
      });
      const aim = (s.feet[0].x + s.feet[1].x) / 2; s.v += (90 * (aim - s.x) - 13 * s.v) * DT; s.x += s.v * DT; s.bv += (-60 * s.b - 8 * s.bv) * DT; s.b += s.bv * DT;
      if (s.dance >= DANCE) { s.over = true; s.phase = 'done'; on('over', {}); }
    }

    function apply(leg, down) {
      const f = s.feet[leg], o = s.feet[1 - leg]; if (f.down === down) return; f.down = down;
      if (s.phase !== 'walk' && s.phase !== 'dance') return;
      if (down) {
        if (s.jump) f.want = true; else if (s.crouch) s.crouch.gone[leg] = -1; else if (f.up) f.want = true;
        else if (s.phase === 'walk' && o.up && o.alone && !o.dropping && o.t <= T.window + 1e-9) crouch(1 - leg);
        else lift(leg);
      } else {
        f.want = false;
        if (s.crouch) { s.crouch.gone[leg] = s.tick; if (s.crouch.gone[1 - leg] >= 0) takeOff(); }
        else if (f.up && !f.dropping && !s.jump) { f.dropping = T.drop; f.h = f.y; }
      }
    }
    function tick() {
      while (queue.length && queue[0][0] <= s.tick) { const e = queue.shift(); apply(e[1], !!e[2]); }
      s.tick++; s.t = s.tick / HZ;
      if (s.phase === 'walk') walking(); else if (s.phase === 'fall') { falling(); rolling(); } else if (s.phase === 'dance') dancing();
    }
    // `at` is a time on this walk's own clock; without it the event counts from the next tick
    function input(leg, down, at) {
      if (s.over) return; const e = [Math.max(s.tick, at == null ? s.tick : Math.round(at * HZ)), leg, down ? 1 : 0];
      let i = queue.length; while (i && queue[i - 1][0] > e[0]) i--; queue.splice(i, 0, e); log.push(e);
    }
    s.feet.forEach(f => { f.y = ground(f.x); });
    return {
      s, course, log, ground, saws, zoneAt: x => zoneAt(course, x),
      press: (leg, at) => input(leg, 1, at), release: (leg, at) => input(leg, 0, at),
      get now() { return s.t + acc; }, // including time handed to step() that has not made a whole tick yet
      step(dt) { acc += Math.min(dt, .25); while (acc >= DT - 1e-9) { acc -= DT; if (!s.over) tick(); } }
    };
  }
  // play a stored walk again: log is [[tick, leg, 1 or 0], ...]
  function replay(seed, log, until = 600) { const g = create({ seed }); for (const [t, leg, d] of log) (d ? g.press : g.release)(leg, t / HZ); while (!g.s.over && g.s.t < until) g.step(DT); return g; }

  const FeetSim = { create, replay, build, passable, zoneAt, heightAt, holds, riser, leap, T, POINTS, MAX_SCORE, LENGTH, METRE, LIVES, DANCE, DT };
  if (typeof module !== 'undefined' && module.exports) module.exports = FeetSim; else root.FeetSim = FeetSim;
})(typeof window !== 'undefined' ? window : globalThis);
