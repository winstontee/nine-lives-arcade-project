/* Two Left Feet: turns the walk into a body. Reads the sim, never changes it, and draws nothing.
   Everything here is in road units with y pointing down and the start of the road at y = 0, so up is negative.
   Legs are two bones solved to the feet. Neck, wings and tail are springs that lag behind the body.
   What a drawing gets: r.x r.y (hip) and r.turn (body angle), r.at(x, y) from body to road, r.legs[i] with hip hx hy, knee kx ky,
   foot fx fy and shoe angle a, r.base (neck root), r.head x y a, r.wing and r.tail angles, r.squash, r.gy (ground under the hip). */
(root => {
  const THIGH = 104, SHANK = 112, LEG = 207, STAND = 200, RUBBER = 1.16;
  const HEEL = [.085, .165], CATCH = .1; // how long a pressed foot only raises its heel (walking, standing still), and how fast it then catches up with where it really is
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ease = u => u * u * (3 - 2 * u);
  const back = u => 1 + 2.6 * Math.pow(u - 1, 3) + 1.6 * Math.pow(u - 1, 2); // overshoots a little, then settles
  const spring = (x = 0) => ({ x, v: 0 }), pull = (q, to, w, z, dt) => { q.v += (w * w * (to - q.x) - 2 * z * w * q.v) * dt; q.x += q.v * dt; return q.x; };

  // where the lower joint goes: a bird's leg folds backwards. Too far away and the bones stretch like rubber
  function knee(hx, hy, fx, fy, side = 1) {
    let dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 1; const max = THIGH + SHANK - 2, k = d > max ? d / max : 1, a = THIGH * k, b = SHANK * k; d = Math.max(d, 26);
    const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), t = Math.atan2(dy, dx) + side * Math.acos(c);
    return { x: hx + Math.cos(t) * a, y: hy + Math.sin(t) * a };
  }

  // how high the hip must be for the tipped body to lie on the road and not in it (the body is an egg above the hip)
  const EGG = { x: 4, y: -44, a: 84, b: 56 };
  const rest = p => -Math.hypot(EGG.a * Math.sin(p - .1), EGG.b * Math.cos(p - .1)) - EGG.x * Math.sin(p) - EGG.y * Math.cos(p) + 5;
  // lying poses, relative to the hip: how far the body is tipped, and where the feet and head go
  const LIE = {
    face:   { pitch: .92, feet: [[-128, -118], [-84, -168]], head: [158, 20], wing: 1.7 },
    back:   { pitch: -.95, feet: [[138, -92], [112, -142]], head: [-58, -178], wing: 1.4 },
    flop:   { pitch: .1, feet: [[168, 36], [-168, 36]], head: [70, -206], wing: 1.9 },
    snap:   { pitch: 1.0, feet: [[-104, -150], [-140, -96]], head: [160, 14], wing: 2 },
    splash: { pitch: .8, feet: [[-146, -96], [-120, -140]], head: [160, -30], wing: 1.8 },
    pit:    { pitch: .92, feet: [[-128, -118], [-84, -168]], head: [158, 10], wing: 2.1 }
  };

  function create() {
    const r = { x: 0, y: -STAND, pitch: 0, legs: [{ a: 0 }, { a: 0 }], base: { x: 0, y: 0 }, head: { x: 0, y: 0, a: 0 }, wing: 0, tail: 0, squash: 0, flail: 0, spin: 0, gy: 0, t: 0 };
    const hy = spring(-STAND), pit = spring(0), hx = spring(0), hh = spring(0), ha = spring(0), wing = spring(0), tail = spring(0), sq = spring(0), over = spring(0); let ready = false, lastV = 0, floor = 0;

    // the foot as the eye should see it: a fresh press is only a raised heel until it is clear that this is a step and not a jump
    function shown(q, i, s) {
      const L = r.legs[i]; if (!q.up || s.phase !== 'walk') { L.peel = 0; return { x: q.x, y: -q.y }; }
      const w = q.dropping > 0 ? 1 : ease(clamp((q.t - HEEL[s.v < 60 ? 1 : 0]) / CATCH, 0, 1)); L.peel = 1 - w; return { x: mix(q.from, q.x, w), y: mix(-(q.base0 == null ? q.base : q.base0) - 3, -q.y, w) };
    }
    function one(s, dt, ground) {
      r.t += dt; const f = s.fall, feet = s.feet, crouch = s.crouch, jump = s.jump; let pose = 0, stand = 1, feetAt = null, tip = s.b * .9, hipTo, wingTo, head, stiff = 20; r.spin = 0;
      const gy = -ground(s.x), lying = f || s.phase === 'out'; floor += (gy - floor) * (1 - Math.exp(-(lying ? 26 : 14) * dt)); if (!ready) floor = gy;
      // standing: as high as the planted legs allow, so the body rises over each foot, dips between, and climbs with the ground
      hipTo = -1e9; for (const q of feet) if (!q.up) { const d = Math.min(150, Math.abs(q.x - s.x)); hipTo = Math.max(hipTo, -q.y - Math.min(STAND, Math.sqrt(LEG * LEG - d * d))); }
      if (hipTo < -1e8) hipTo = floor - STAND + 700 * s.air * s.air + 30 * s.air;
      const wob = clamp(Math.abs(s.b) * 1.25 - .28, 0, 1); r.flail += ((s.phase === 'walk' && !crouch ? wob : 0) - r.flail) * (1 - Math.exp(-14 * dt));
      wingTo = .12 + s.level * .05 + r.flail * (1.25 + Math.sin(r.t * 31) * .75); head = [96 - s.b * 34, -230 + Math.abs(s.b) * 14];
      if (crouch) { // winding up: down on its haunches, wings back, trembling when there is no more to give
        const p = clamp(crouch.t / FeetSim.T.full, 0, 1), u = ease(clamp(crouch.t / .12, 0, 1)) * .4 + p * .6, buzz = p >= 1 ? Math.sin(r.t * 62) * 2.5 : 0; hipTo += 104 * u + buzz; tip = .34 * u + s.b * .4; wingTo = .25 + .75 * u; head = [112 + buzz, -230 + 62 * u]; stiff = 28;
      } else if (jump) {
        const u = clamp(jump.t / jump.T, 0, 1), arc = 4 * u * (1 - u); hipTo = -Math.max(feet[0].y, feet[1].y) - STAND + 34 * arc; tip = .3 - .5 * u + s.b * .7; wingTo = 1.5 + Math.sin(r.t * 38) * .45; head = [92, -248 + 30 * u]; stiff = 40;
      }
      if (lying) {
        const F = f || {}, p = LIE[F.kind] || LIE.face, T = FeetSim.T, a = T.trip, b = a + T.slide, t = F.t; stiff = 34;
        if (t < a) { stand = 1 - ease(t / a); } else if (t < b || s.phase === 'out') stand = 0; else { const u = (t - b) / T.rise; stand = clamp(back(clamp(u * 1.25, 0, 1)), 0, 1.08); }
        pose = 1 - stand; const w = Math.sin(r.t * 24) * (t < b ? 1 : .2), idle = s.phase === 'out' ? 0 : 1;
        tip = mix(t < b ? F.b * .9 : 0, p.pitch, pose); hipTo = floor + mix(-STAND, rest(p.pitch), pose); wingTo = mix(.2, p.wing + w * .35 * idle, pose); head = [mix(96, p.head[0], pose), mix(-230, p.head[1], pose)];
        feetAt = p.feet.map((q, i) => [q[0] + Math.sin(r.t * 19 + i * 2.4) * 16 * idle, q[1] + Math.cos(r.t * 23 + i * 2) * 14 * idle]);
        if (F.kind === 'snap' && t < b) { const u = t / b; hipTo -= Math.sin(Math.PI * Math.min(1, u * 1.15)) * 250; r.spin = ease(clamp(u * 1.2, 0, 1)) * 6.283; }
        if (F.kind === 'splash' && t >= a && t < b) hipTo -= Math.abs(Math.sin((t - a) / T.slide * Math.PI * 3)) * 62 * (1 - (t - a) / T.slide); // skips like a flat stone
        if (F.kind === 'pit') { if (t < a) hipTo += ease(t / a) * 420; else if (t < b) { const u = (t - a) / T.slide; hipTo += 420 - 420 * Math.min(1, u * 1.7) - Math.sin(Math.PI * clamp(u * 1.25 - .25, 0, 1)) * 230; r.spin = ease(u) * 6.283; } } // down, and straight back up
        if (F.kind === 'back' && t < a) hipTo -= Math.sin(Math.PI * t / a) * 26;
      }
      if (!ready) hy.x = hipTo; pull(hy, hipTo, stiff, .75, dt); pull(pit, tip, stiff * .9, .7, dt);
      const acc = clamp((s.v - lastV) / dt, -4000, 4000); lastV = s.v;
      let sx = s.x; if (lying && f && f.hole) { const m = (f.hole.x0 + f.hole.x1) / 2, a = FeetSim.T.trip, t = f.t; sx = t < a ? mix(f.x0, m, ease(clamp(t / a * 2, 0, 1))) : mix(m, s.x, ease(clamp((t - a) / FeetSim.T.slide * 1.1, 0, 1))); }
      r.x = sx + pull(over, f ? 0 : s.b * 46, 16, .7, dt); r.y = lying && (f || {}).kind !== 'pit' ? Math.min(hy.x, r.spin ? floor : floor + rest(pit.x)) : hy.x; r.pitch = pit.x; r.gy = floor; pull(sq, crouch ? .1 : 0, 26, .35, dt); r.squash = clamp(sq.x, -.2, .2);
      const turn = r.pitch + r.spin, c = Math.cos(turn), n = Math.sin(turn), at = (x, y) => ({ x: r.x + x * c - y * n, y: r.y + x * n + y * c }); r.at = at; r.turn = turn;
      r.base = at(56, -76);
      // the head is a weight on a long spring: late off the mark, late to stop
      if (!ready) { hx.x = head[0]; hh.x = head[1]; }
      const flat = pose > .5; hx.v -= clamp(acc, -1500, 1500) * .05 * dt; if (!lying) hh.v -= clamp(hy.v, -900, 900) * 2.2 * dt; pull(hx, head[0], flat ? 22 : 12, flat ? .6 : .36, dt); pull(hh, head[1], flat ? 22 : 15, flat ? .6 : .34, dt);
      const hp = r.spin ? at(hx.x, hh.x) : { x: r.x + hx.x, y: (f || {}).kind === 'pit' ? r.y + hh.x : Math.min(floor - 24, r.y + hh.x) }; if (r.spin && ((f || {}).kind !== 'pit' || r.y < floor - 60)) hp.y = Math.min(floor - 24, hp.y); r.head.x = hp.x; r.head.y = hp.y;
      pull(ha, flat ? .25 : clamp((hx.x - head[0]) * .012 + r.pitch * .35, -.7, .9), 16, .5, dt); r.head.a = ha.x + r.spin;
      r.wing = pull(wing, wingTo, 30, .45, dt); r.tail = pull(tail, .1 * Math.sin(r.t * 3) - r.pitch * .4 + clamp(s.v / 900, -.3, .5), 13, .25, dt);
      // legs
      const hips = [at(10, 4), at(-8, 0)];
      feet.forEach((q, i) => {
        const L = r.legs[i], h = hips[i], e = shown(q, i, s); let fx = e.x, fy = e.y;
        if (feetAt) { const lie = r.spin ? at(feetAt[i][0] * .8, feetAt[i][1]) : { x: r.x + feetAt[i][0], y: (f || {}).kind === 'pit' ? r.y + feetAt[i][1] : Math.min(floor, r.y + feetAt[i][1]) }, up = clamp(stand, 0, 1), sx = f && f.t > FeetSim.T.trip ? s.x + (i ? 32 : -32) : q.x + (s.x - (f ? f.x0 : s.x)) * .5, sy = f && f.t > FeetSim.T.trip ? -ground(sx) : -q.y; fx = mix(lie.x, sx, up); fy = mix(lie.y, sy, up); }
        if (jump) { const u = clamp(jump.t / jump.T, 0, 1); fy -= 46 * 4 * u * (1 - u) * (i ? .7 : 1); fx += (i ? -14 : 20) * 4 * u * (1 - u); }
        const d = Math.hypot(fx - h.x, fy - h.y), m = LEG * RUBBER; if (d > m) { fx = h.x + (fx - h.x) * m / d; fy = h.y + (fy - h.y) * m / d; }
        let k = knee(h.x, h.y, fx, fy); if (feetAt && !(f || {}).hole && k.y > floor - 4) k = knee(h.x, h.y, fx, fy, -1); L.hx = h.x; L.hy = h.y; L.kx = k.x; L.ky = k.y; L.fx = fx; L.fy = fy;
        const high = feetAt ? 1 : clamp((q.y - ground(q.x)) / 52, 0, 1) * (q.dropping > 0 ? 0 : 1), want = feetAt ? (Math.atan2(fy - k.y, fx - k.x) - 1.57) * clamp(1 - stand, 0, 1) : jump ? .5 - 1.0 * (jump.t / jump.T) : L.peel > .5 ? .34 : (fx < s.x ? .5 : -.42) * high;
        L.a += (want - L.a) * (1 - Math.exp(-22 * dt));
      });
      ready = true;
    }
    r.step = (s, dt, ground = () => 0) => { const n = Math.max(1, Math.round(dt * 120)); for (let i = 0; i < n; i++) one(s, dt / n, ground); };
    r.kick = (n = 1) => { sq.v += 5 * n; tail.v += 5 * n; hh.v += 210 * n; };
    r.reset = () => { ready = false; for (const q of [hy, pit, hx, hh, ha, wing, tail, sq, over]) q.v = q.x = 0; lastV = 0; r.flail = 0; for (const L of r.legs) { L.a = 0; L.peel = 0; } };
    return r;
  }
  root.FeetRig = { create, STAND, EGG };
})(typeof window !== 'undefined' ? window : globalThis);
