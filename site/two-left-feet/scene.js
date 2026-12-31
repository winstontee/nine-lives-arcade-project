/* Two Left Feet: camera, the running order of a frame, and who stands where. Rules come from sim.js, the body from rig.js.
   Every drawing is asked for by name from an art set: FeetScene.create(canvas, art). The set in use is art3d.js. What a set must have:

   art.parts     name -> draw(c, o). The canvas is already moved to the part's anchor, so a part draws around 0, 0 in road units, x forward, y down
     ground      (left edge, road surface; o.x where on the road, o.w wide)  tile stone (o.leg)  puddle river gap (o.deep)  bar  log  croc (o.t, o.snap seconds awake)
                 saw (o.a tilt)  step (o.h height, o.rise, o.last, o.grand)  weed (its middle; o.t turn)  print (o.leg, o.on)  floor (o.beat)
     beside      (feet on the ground)  sign (o.words)  vulture meerkats warthog giraffe tortoise (o.look, o.hit, o.t, o.mark, o.score)  ball  banner
     shoe        (o.leg) for the pads
   art.resize(v), art.back(g, o) behind everything, art.road(g, o), art.bird(g, rig, o), art.shadow(g, x, y, rx, ry, alpha), art.bit(g, p, u) for feathers, dust and drops
   A part the set does not have yet is not drawn. Coral is always dots and teal is always stripes. */
(() => {
  const INK = { paper: '#fdeecb', gold: '#f9bd3f', plum: '#2b1335', plum2: '#4a2358', plum3: '#7a4583', mauve: '#b07a9d', water: '#8893ea', waterL: '#cdd3fc' }, LEG = ['#ee4a3b', '#0a8587'];
  const TAU = Math.PI * 2, LIP = 38, CAST = ['vulture', 'meerkats', 'warthog', 'giraffe', 'tortoise'], clamp = (v, a, b) => v < a ? a : v > b ? b : v; // LIP: how far the front edge of the road is below the feet
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const SIGNS = { tiles: ['Dots: coral', 'Stripes: teal'], puddles: ['Step over'], wide: ['Too wide', 'Jump it'], bars: ['Both press', 'to jump'], stairs: ['Big steps'], river: ['Stones only'], croc: ['Do not wake'], log: ['Log', 'Good luck'], gap: ['Hold longer', 'Jump far'], weeds: ['Jump it or', 'stand on two'], saw: ['This tips'], show: ['Coral stair', 'Teal stair'], grand: ['Nearly there'] };

  function create(canvas, art) {
    const parts = art.parts, g = canvas.getContext('2d', { alpha: false }), v = { W: 0, H: 0, dpr: 1, s: 1, ground: 0, cam: 0, up: 0, at: .3, VW: 0 }; let deep = 100;
    // draw a named part with its anchor at x, y, turned by a
    function put(name, x, y, o, a = 0, sx = 1, sy = 1) { if (!parts[name]) return; g.save(); g.translate(x, y); if (a) g.rotate(a); if (sx !== 1 || sy !== 1) g.scale(sx, sy); parts[name](g, o || {}); g.restore(); }

    function resize(W, H, dpr) {
      const wide = W > H; v.W = W; v.H = H; v.dpr = Math.min(2, dpr); v.s = wide ? Math.min(W / 1100, H / 900) : Math.min(W / (W < 560 ? 870 : 980), H / 1080); v.ground = Math.round(H * (wide ? (H < 560 ? .725 : .765) : .615)); v.at = wide ? .25 : .21; v.VW = W / v.s;
      canvas.width = Math.round(W * v.dpr); canvas.height = Math.round(H * v.dpr); deep = Math.max(20, (H - v.ground) / v.s - LIP); art.resize(v);
    }

    /* ---------- who stands where: the same for everyone walking the same road ---------- */
    function cast(course, seed) {
      const r = mulberry(seed + 77), out = [], seen = {}, flat = x => [-80, 0, 80].every(d => FeetSim.heightAt(course, x + d) === FeetSim.heightAt(course, x)) && !course.zones.some(z => (z.k === 'gap' || z.k === 'saw') && x > z.x0 - 70 && x < z.x1 + 70); let bag = [];
      for (const q of course.sections) { const k = q.jump ? 'wide' : q.grand ? 'grand' : q.kind === 'stairs' && q.coloured ? 'show' : q.kind; if (!seen[k]) { seen[k] = 1; out.push({ sign: SIGNS[k], x: q.x0 - 235 }); } }
      for (let x = 620; x < course.length - 900; x += 560 + r() * 380) { if (!bag.length) bag = CAST.slice().sort(() => r() - .5); if (!flat(x) || out.some(o => o.sign && Math.abs(o.x - x) < 240)) { x -= 300; continue; } out.push({ k: bag.pop(), x, hit: 0, look: -1, ph: r() * 9, mark: '2' }); }
      return out;
    }

    /* ---------- one frame ---------- */
    function render(game, rig, fx) {
      const s = game.s, course = game.course, k = v.s * v.dpr, base = Math.round(v.ground * v.dpr), gy = base + Math.round(((fx.shake || 0) + v.up) * k), W = canvas.width, L = v.cam - 60, R = v.cam + v.VW + 60, world = () => g.setTransform(k, 0, 0, k, -Math.round(v.cam * k), gy);
      const o = { v, k, gy, base, W, H: canvas.height, t: fx.t, beat: fx.beat, rays: fx.rays || 0, bob: fx.bob || 0, course, L, R, s };
      g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; art.back(g, o);
      world(); g.lineCap = g.lineJoin = 'round';
      const end = FeetSim.LENGTH, top = -FeetSim.heightAt(course, end + 90), show = course.levels && R > end - 200 && course.zones.length; if (show) { put('banner', end - 74, top, { beat: fx.beat & 1 }); put('ball', end + 300, top - 352, { t: fx.t }); }
      for (const o of fx.cast) { if (o.x < L - 120 || o.x > R + 120) continue; const y = -FeetSim.heightAt(course, o.x) - 24; if (o.sign) { const z = clamp(.56 / v.s, 1, 1.3); put('sign', o.x, y + 4, { words: o.sign }, 0, z, z); } else put(o.k, o.x, y - (s.level > 2 ? Math.abs(fx.bob || 0) : 0), { t: fx.t + o.ph, look: o.look, hit: o.hit, mark: o.mark, score: o.score }); }
      g.setTransform(1, 0, 0, 1, 0, 0); art.road(g, o); world();
      // raised road: one block for each change of height
      const lv = course.levels || []; for (let i = 0; i < lv.length; i++) { const q = lv[i], x1 = i + 1 < lv.length ? lv[i + 1].x : end + 2400; if (x1 < L || q.x > R || !q.h) continue; const w = x1 - q.x, last = i + 1 < lv.length ? Math.max(0, q.h - lv[i + 1].h) : 0, o = { x: q.x, w: Math.min(w, 900), h: q.h, rise: q.h - (i ? lv[i - 1].h : 0), last, grand: q.x > end - 1800 }; for (let a = 0; a < w; a += 900) put('step', q.x + a, 0, { ...o, x: q.x + a, w: Math.min(900, w - a), rise: a ? 0 : o.rise, last: a + 900 >= w ? last : 0 }); }
      for (const q of course.sections) if ((q.kind === 'river' || q.kind === 'log') && q.x1 > L && q.x0 < R) put('river', q.x0, 0, { x: q.x0, w: q.x1 - q.x0, t: fx.t });
      for (const z of course.zones) {
        if (z.x1 < L || z.x0 > R || z.k === 'river') continue; const w = z.x1 - z.x0, y = -FeetSim.heightAt(course, z.x0 + 1), hit = fx.lit.get(z);
        if (z.k === 'tile' || z.k === 'stone') { const dip = hit ? Math.max(0, 1 - (fx.t - hit) * 5) * 5 : 0, o = { x: z.x0, w, leg: z.leg }; put(z.k, z.x0, y + dip, o); }
        else put(z.k, z.x0, y, { x: z.x0, w, t: fx.t, deep: deep + 60, snap: hit ? fx.t - hit + .001 : 0, a: z.k === 'saw' ? game.saws.get(z).a : 0 });
      }
      for (const p of fx.prints) if (p.x > L && p.x < R) put('print', p.x, 0, p);
      if (show) put('floor', end - 70, top, { beat: fx.beat & 1 });
      if (fx.arc) { // where this jump would land if you both let go now
        const a = fx.arc; g.fillStyle = INK.paper; g.strokeStyle = INK.plum; g.lineWidth = 3; for (let i = 1; i < 12; i++) { const u = i / 12, x = a.x + (a.to - a.x) * u, y = -a.y0 + (a.y0 - a.y1) * u - 4 * a.high * u * (1 - u) - 30; g.beginPath(); g.arc(x, y, 6.5, 0, TAU); g.fill(); g.stroke(); } for (const i of [1, 0]) put('print', a.feet[i], -a.y1, { leg: i, on: true });
      }
      for (const w of s.weeds) if (w.x > L && w.x < R) { const y = -game.ground(w.x) - 34 - Math.abs(Math.sin(w.x * .012)) * 16 - (w.bump ? Math.sin(Math.min(1, w.bump * 1.6) * Math.PI) * 250 : 0); art.shadow(g, w.x, -game.ground(w.x) + 6, 28, 7, .4); put('weed', w.x, y, { t: w.x / 34 }); }
      // shadow, then the bird
      const hi = clamp((rig.gy - rig.y - 40) / 200, 0, 2.4), inPit = s.fall && s.fall.kind === 'pit'; if (!inPit) art.shadow(g, rig.x + 4, rig.gy + 10, Math.max(20, 74 - hi * 16), 11, .5);
      if (inPit && s.fall.hole && rig.y > rig.gy - 230) { g.save(); g.beginPath(); g.rect(L, -2000, R - L, 2000 + rig.gy + 6); const q = s.fall.hole; g.rect(q.x0 + 12, 0, q.x1 - q.x0 - 24, deep + 60); g.clip(); art.bird(g, rig, { level: 0, face: fx.face, t: fx.t }); g.restore(); } else art.bird(g, rig, { level: s.level, face: fx.face, t: fx.t });
      for (const p of fx.bits) art.bit(g, p, p.t / p.life);
      g.textAlign = 'center'; for (const p of fx.pops) { const u = p.t / p.life, z = Math.min(1, p.t * 9) * (u > .8 ? (1 - u) * 5 : 1); g.save(); g.translate(p.x, p.y - 34 * u); g.rotate(-.07); g.scale(z, z); g.font = `${p.size}px Shrikhand, serif`; g.strokeStyle = INK.plum; g.lineWidth = p.size * .24; g.strokeText(p.str, 0, 0); g.fillStyle = p.col || INK.paper; g.fillText(p.str, 0, 0); g.restore(); } g.textAlign = 'left';
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    return { v, resize, render, cast };
  }
  window.FeetScene = { create, INK, LEG };
})();
