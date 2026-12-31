/* Everyone Sits on Capy: the hot spring. Sky, hills, trees, bath and steam, plus everybody in it.
   Scenery is painted once into layers (one cold, one warm) and cross-faded as the sun comes up. */
(root => {
  const A = root.CapyArt, { INK, CREAM, seeded, canvas, curve, oval, shape, stroke, fill } = A, SIM = root.CapySim;
  const COLD = { top: '#4a5f7a', mid: '#94a7b0', low: '#dccbb9', r1: '#93a0ad', r2: '#76899a', far: '#67807f', near: '#40595a', mist: '#dcdcd4', cloud: '#c3ccce', edge: '#8b9ba3' };
  const WARM = { top: '#78aeb6', mid: '#f2dcb0', low: '#f3b083', r1: '#cfa9a0', r2: '#a98f95', far: '#849a83', near: '#4f6f5b', mist: '#fce9ca', cloud: '#fff0d6', edge: '#dba27f' };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => { a = hex(a); b = hex(b); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join()})`; };
  const rgba = (h, a) => `rgba(${hex(h).join()},${a})`, ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const DEPTH = 165, MINW = 400, MINH = 560, WL = 6;

  function create(cv) {
    const c = cv.getContext('2d', { alpha: false }), v = { W: 0, H: 0, dpr: 1, s: 1, VW: 0, VH: 0, cam: 0, base: 0, warm: 0, t: 0 };
    let layers = {}, puffs = [], clouds = [], refl = null;

    /* ---------- painting the layers ---------- */
    function layer(w, h, paint, q = 1) { const k = v.s * Math.min(v.dpr, 2) * q, make = pal => { const l = canvas(w * k, h * k), x = l.getContext('2d'); x.scale(k, k); paint(x, pal); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .55; x.scale(v.dpr, v.dpr); x.fillStyle = x.createPattern(A.grain(), 'repeat'); x.fillRect(0, 0, l.width, l.height); return l; }; return { a: make(COLD), b: make(WARM), w, h }; }
    function ridge(x, w, h, col, mist, seed, peaks, snow) {
      const r = seeded(seed), p = [[-20, h * .8]], n = peaks; for (let i = 0; i <= n; i++) { const px = i / n * w, tall = (i % 2 ? .12 + r() * .16 : .5 + r() * .2) * h; p.push([px + (r() - .5) * w / n * .4, tall]); } p.push([w + 20, h * .8]);
      const q = new Path2D(); q.moveTo(-20, h); p.forEach((a, i) => { if (!i) return q.lineTo(a[0], a[1]); const b = p[i - 1]; for (let k = 1; k <= 6; k++) q.lineTo(lerp(b[0], a[0], k / 6) + (k < 6 ? (r() - .5) * 9 : 0), lerp(b[1], a[1], k / 6) + (k < 6 ? (r() - .5) * 11 : 0)); }); q.lineTo(w + 20, h); q.closePath();
      x.save(); x.clip(q); const g = x.createLinearGradient(0, h * .1, 0, h); g.addColorStop(0, col); g.addColorStop(.85, mist); x.fillStyle = g; x.fillRect(0, 0, w, h);
      // carved shadow lines running down from each peak
      p.forEach((a, i) => { if (i % 2 || !i) return; for (let k = 0; k < 9; k++) { const sx = a[0] + (r() - .35) * w / n * 1.1, sy = a[1] + 12 + r() * h * .3; stroke(x, [sx, sy, sx + 7 + r() * 8, sy + 16 + r() * 14, sx + 9 + r() * 20, sy + 34 + r() * 26], 'rgba(60,60,80,.13)', 2 + r() * 2.4); } if (snow) { const s = [a[0] - 40, a[1] + 44, a[0] - 22, a[1] + 32, a[0] - 10, a[1] + 40, a[0] + 3, a[1] + 28, a[0] + 16, a[1] + 42, a[0] + 26, a[1] + 34, a[0] + 46, a[1] + 50, a[0] + 10, a[1] - 26, a[0] - 10, a[1] - 26]; fill(x, curve(s), 'rgba(255,248,236,.62)'); } });
      x.restore();
    }
    // cedar: a trunk and drooping skirts, each a little wrong
    function cedar(x, px, y, h, w, col, dark, r) {
      fill(x, new Path2D(`M${px - w * .05} ${y}L${px - w * .02} ${y - h}L${px + w * .02} ${y - h}L${px + w * .05} ${y}Z`), dark);
      const n = Math.round(h / 21); for (let i = n; i >= 0; i--) {
        const t = i / n, ty = y - h * .1 - h * .9 * (1 - t), hw = w * .5 * (.1 + t * .9) * (.82 + r() * .32), d = h / n * 2.3, k = (r() - .5) * 6, q = new Path2D(); q.moveTo(px - hw * .12, ty - d * .35);
        q.quadraticCurveTo(px - hw * .5, ty + d * .1, px - hw + k, ty + d * .62); for (let j = 1; j < 7; j++) q.lineTo(px - hw + k + (hw * 2) * j / 7, ty + d * (j % 2 ? .42 : .74) + r() * 3); q.lineTo(px + hw + k, ty + d * (.56 + r() * .2)); q.quadraticCurveTo(px + hw * .5, ty + d * .1, px + hw * .12, ty - d * .35); q.closePath();
        fill(x, q, i % 2 ? col : dark);
      }
    }
    function forest(x, w, h, pal, near, seed) {
      const r = seeded(seed), col = near ? pal.near : pal.far, dark = near ? mix(pal.near, '#2a3338', .22) : mix(pal.far, pal.near, .22);
      for (let i = 0, px = near ? -40 : -20; px < w + 40; i++) { const mid = Math.abs(px - w / 2) / Math.min(w / 2, 260), t = near ? (mid < .62 ? 0 : .55 + r() * .45) : .48 + r() * .42 * Math.min(1, .5 + mid); if (t) cedar(x, px, h, h * t, (near ? 116 : 74) * (.7 + t * .5), col, dark, r); px += (near ? 62 : 36) * (.7 + r() * .7); }
      const g = x.createLinearGradient(0, h * (near ? .5 : .35), 0, h); g.addColorStop(0, rgba(pal.mist, 0)); g.addColorStop(1, rgba(pal.mist, near ? .8 : 1)); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
    }
    function stone(x, px, y, w, h, col, r) {
      const p = [-w / 2, 0, -w * .5, -h * .5, -w * .32, -h * (.86 + r() * .1), 0, -h, w * .3, -h * (.84 + r() * .14), w * .5, -h * .46, w * .48, 0].map((q, i) => q + (i % 2 ? y : px) + (r() - .5) * 4);
      shape(x, curve(p), col, x => { fill(x, curve([px - w * .6, y - h * .3, px, y - h * .22, px + w * .3, y - h * .6, px + w * .6, y - h, px + w * .7, y + 9, px - w * .6, y + 9]), 'rgba(50,46,62,.27)'); if (r() < .75) { fill(x, curve([px - w * .5, y - h * .66, px - w * .3, y - h * 1.1, px + w * .1, y - h * 1.2, px + w * .34, y - h * .9, px + w * .08, y - h * .76, px - w * .12, y - h * .66, px - w * .3, y - h * .74]), '#7f9a5f'); } for (let i = 0; i < 9; i++) fill(x, oval(px + (r() - .5) * w * .8, y - r() * h * .8, 1 + r() * 1.6, .8 + r()), 'rgba(255,250,230,.35)'); }, 2.6);
    }
    function shore(x, w, h) { // origin: bottom of the layer is the waterline
      const m = w / 2, r = seeded(12), y = h - 4;
      // woven fence
      for (let px = -10; px < w + 20; px += 9) { const hh = 74 + (r() - .5) * 5; shape(x, curve([px, y, px - .5, y - hh, px + 4, y - hh - 2, px + 8, y - hh, px + 8, y]), ['#b39a6b', '#a48a5e', '#bda678'][r() * 3 | 0], x => { stroke(x, [px + 6.4, y, px + 6.4, y - hh], 'rgba(70,50,40,.3)', 2); for (let k = 1; k < 4; k++) if (r() < .5) stroke(x, [px, y - hh * k / 4 - r() * 8, px + 9, y - hh * k / 4 - r() * 8], 'rgba(60,44,34,.5)', 1.2); }, 1.8); }
      for (const yy of [24, 62]) { shape(x, curve([-20, y - yy - 5, w / 2, y - yy - 6, w + 20, y - yy - 5, w + 20, y - yy + 2, w / 2, y - yy + 1, -20, y - yy + 2]), '#8d7350', null, 2); for (let px = 26; px < w; px += 54) stroke(x, [px, y - yy - 7, px + 6, y - yy + 3], INK, 2.2); }
      const g = x.createLinearGradient(0, y - 84, 0, y); g.addColorStop(0, 'rgba(226,222,208,.12)'); g.addColorStop(1, 'rgba(226,222,208,.62)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over';
      // lantern posts
      lamps(w).forEach(px => {
        shape(x, curve([px - 5, y, px - 4, y - 62, px + 4, y - 62, px + 5, y]), '#6b4c3a', null, 2.4);
        shape(x, new Path2D(`M${px - 17} ${y - 60}L${px - 15} ${y - 104}L${px + 15} ${y - 104}L${px + 17} ${y - 60}Z`), '#ffd98a', x => { const g = x.createRadialGradient(px, y - 78, 2, px, y - 80, 28); g.addColorStop(0, '#fff6d2'); g.addColorStop(.5, '#ffd27a'); g.addColorStop(1, '#ee9b45'); x.fillStyle = g; x.fillRect(px - 20, y - 108, 40, 52); }, 3);
        stroke(x, new Path2D(`M${px} ${y - 104}L${px} ${y - 60}M${px - 16} ${y - 82}L${px + 16} ${y - 82}`), '#5a3a2c', 2.2);
        shape(x, curve([px - 25, y - 103, px - 14, y - 112, px, y - 121, px + 14, y - 112, px + 25, y - 103, px, y - 106]), '#54606a', null, 2.6); shape(x, curve([px - 20, y - 60, px, y - 62, px + 20, y - 60, px + 18, y - 55, px - 18, y - 55]), '#6b4c3a', null, 2.2);
      });
      const cols = ['#8d8f95', '#a19c98', '#7d8790', '#96938f']; for (let px = -20; px < w + 40;) { const sw = 46 + r() * 44, hh = 22 + r() * 20; stone(x, px, h + 6, sw, hh, cols[r() * 4 | 0], r); px += sw * .72; }
    }
    const lamps = w => { const m = w / 2, o = []; for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const px = m + s * (164 + k * 270); if (px > -20 && px < w + 20) o.push(px); } return o; };
    function puff(seed) { const p = canvas(180, 130), x = p.getContext('2d'), r = seeded(seed); for (let i = 0; i < 15; i++) { const a = r() * 6.3, d = r(), px = 90 + Math.cos(a) * d * 52, py = 68 + Math.sin(a) * d * 26, R = 20 + r() * 20, g = x.createRadialGradient(px, py, 0, px, py, R); g.addColorStop(0, 'rgba(255,250,238,.26)'); g.addColorStop(.6, 'rgba(255,250,238,.13)'); g.addColorStop(1, 'rgba(255,250,238,0)'); x.fillStyle = g; x.fillRect(0, 0, 180, 130); } return p; }
    function cloud(seed) { // stacked rounded bars, the way printmakers cheat a cloud
      return layer(300, 90, (x, pal) => { const r = seeded(seed), q = new Path2D(); const wide = [.42, .7, .96, .56]; let y = 14, mid = 150 + (r() - .5) * 40; for (let i = 0; i < 4; i++) { const w = 250 * wide[i] * (.9 + r() * .15), px = clamp(mid - w * (.3 + r() * .4), 8, 290 - w); q.roundRect(px, y, w, 19, 9.5); mid = px + w / 2; y += 14; } x.save(); x.strokeStyle = pal.edge; x.lineWidth = 3.4; x.stroke(q); x.fillStyle = pal.cloud; x.fill(q); x.restore(); });
    }
    function resize(W, H, dpr) {
      v.W = W; v.H = H; v.dpr = Math.min(dpr || 1, 2); v.s = Math.min(W / MINW, H / MINH, 2.2); v.VW = W / v.s; v.VH = H / v.s;
      cv.width = Math.round(W * v.dpr); cv.height = Math.round(H * v.dpr); v.base = DEPTH - v.VH; A.setRes(v.s * v.dpr);
      const w = v.VW + 8; layers = {
        r1: layer(w, 300, (x, p) => ridge(x, w, 300, p.r1, p.mist, 5, Math.max(4, Math.round(w / 150) * 2), true), .75), r2: layer(w, 220, (x, p) => ridge(x, w, 220, p.r2, p.mist, 8, Math.max(4, Math.round(w / 120) * 2)), .75),
        far: layer(w, 280, (x, p) => forest(x, w, 280, p, false, 3), .8), near: layer(w, 440, (x, p) => forest(x, w, 440, p, true, 6)), shore: null
      };
      const k = v.s * v.dpr, sh = canvas(w * k, 150 * k), x = sh.getContext('2d'); x.scale(k, k); shore(x, w, 150); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(A.grain(), 'repeat'); x.globalAlpha = .8; x.scale(v.dpr, v.dpr); x.fillRect(0, 0, sh.width, sh.height); layers.shore = { a: sh, w, h: 150 };
      if (!puffs.length) puffs = [1, 2, 3].map(puff); clouds = [31, 32, 33].map(cloud);
      refl = canvas(cv.width / 2, DEPTH * v.s * v.dpr / 2 + 2);
    }
    // slow machine: fewer pixels, same picture
    function sharpness(d) { v.dpr = d; cv.width = Math.round(v.W * d); cv.height = Math.round(v.H * d); refl = canvas(cv.width / 2, DEPTH * v.s * d / 2 + 2); }
    // where the camera wants to be for a pile whose top is at y
    const aim = top => Math.min(v.base, top - Math.max(354, v.VH * .53));

    /* ---------- one frame ---------- */
    // cold and warm paintings are mixed into one now and then, not on every frame
    function fade(l, x, y, w = l.w, h = l.h) {
      if (v.warm > .012 && (!l.m || Math.abs(l.at - v.warm) > .012)) { if (!l.m) l.m = canvas(l.a.width, l.a.height); const q = l.m.getContext('2d'); q.globalAlpha = 1; q.clearRect(0, 0, l.m.width, l.m.height); q.drawImage(l.a, 0, 0); q.globalAlpha = v.warm; q.drawImage(l.b, 0, 0); l.at = v.warm; }
      c.drawImage(v.warm > .012 ? l.m : l.a, x, y, w, h);
    }
    function steam(n, seed, front, dim) {
      const r = seeded(seed), far = v.VW / 2 + 40; for (let i = 0; i < n; i++) {
        const x0 = (r() * 2 - 1) * far, sp = .035 + r() * .035, ph = r(), size = 1 + r() * 1.3, tall = 150 + r() * 190, f = (v.t * sp * (dim ? .4 : 1) + ph) % 1, a = Math.sin(f * Math.PI) * (front ? .5 : .85), y = 12 - f * tall + (front ? 30 : 0), x = x0 + Math.sin(f * 5 + ph * 9) * 24;
        if (y - 70 > v.cam + v.VH) continue; c.globalAlpha = a; const w = 180 * size, h = 130 * size * (.7 + f * .5); c.drawImage(puffs[i % 3], x - w / 2, y - h / 2, w, h);
      } c.globalAlpha = 1;
    }
    function curls(dim) { // the drawn kind of steam
      const r = seeded(44), m = v.VW / 2; c.lineCap = 'round'; for (let i = 0; i < 7; i++) {
        const x0 = (r() * 2 - 1) * (m - 10), f = (v.t * (.05 + r() * .03) * (dim ? .4 : 1) + r()) % 1, y = -8 - f * 110, L = 46 + r() * 34, a = Math.sin(f * Math.PI) * .6, k = v.t * .9 + i * 2; if (Math.abs(x0) < 110) continue;
        c.strokeStyle = `rgba(255,248,232,${a})`; for (let j = 0; j < 9; j++) { const u = j / 9, u2 = (j + 1) / 9; c.lineWidth = .8 + Math.sin(u * Math.PI) * 3.2; c.beginPath(); c.moveTo(x0 + Math.sin(u * 6 + k) * (5 + u * 9), y - u * L); c.lineTo(x0 + Math.sin(u2 * 6 + k) * (5 + u2 * 9), y - u2 * L); c.stroke(); }
      }
    }
    const blinkAt = (id, t) => ((t + id * 1.37) % (3.4 + id % 3)) < .13;
    function mood(it, t) {
      if (Math.abs(it.r) > .86 || Math.abs(it.lean) > .13) return 'wide'; if (it.k === 'sloth' && Math.abs(it.slump) > 12) return 'shut';
      if (it.sq > .1) return 'shut'; if (it.snug && it.age < 1.5) return 'happy'; return blinkAt(it.id, t) ? 'shut' : 'calm';
    }
    function capy(face, sink, t) {
      c.save(); c.translate(0, sink); A.put(c, 'capybody'); c.translate(74, Math.sin(t * 1.1) * .7); c.rotate(face.nod || 0); A.put(c, 'capyhead', face.eye); c.translate(-14, -58); c.rotate(face.ear || 0); A.put(c, 'capyear'); c.restore();
    }
    function board(g, y, t) {
      const x = SIM ? g.x + g.swing : g.x, b = g.sp.base + 9, P = SIM.PLANK, py = y + P; if (Math.abs(x) > v.VW / 2 + 90) return;
      const open = g.dropped ? Math.min(1, (t - g.at) * 7) : 0, tilt = (g.swing || 0) * .004; c.save(); c.translate(g.x, y); c.rotate(-tilt * 2); c.translate(x - g.x, 0);
      c.strokeStyle = INK; c.lineWidth = 3.4; c.lineCap = 'round'; const lines = () => { c.beginPath(); c.moveTo(0, 8); c.lineTo(-b, P); c.moveTo(0, 8); c.lineTo(b, P); c.stroke(); }; lines(); c.strokeStyle = '#d9b77c'; c.lineWidth = 1.5; lines();
      if (!g.dropped) { c.save(); c.translate(0, P + 1); c.scale(g.dir, 1); A.put(c, g.k, g.x > SIM.REACH ? 'shut' : blinkAt(g.id, t) ? 'shut' : 'calm'); if (g.k === 'monkey') A.put(c, 'monkeyarms'); c.restore(); }
      const o = Math.min(1.45, open * 1.45 + (open >= 1 ? Math.sin((t - g.at) * 9) * .12 * Math.exp(-(t - g.at) * 2) : 0));
      for (const s of [-1, 1]) { c.save(); c.translate(s * b, P); c.scale(s, 1); c.rotate(-o); shape(c, new Path2D(`M4 -2L${-b} -2L${-b} 7L4 7Z`), '#b98754', c => { stroke(c, [-b, 2, -b * .4, 3, 4, 2], 'rgba(90,50,30,.5)', 1.2); }, 2.4); c.restore(); }
      // wooden price tag
      if (!g.dropped) { stroke(c, [0, P + 7, 0, P + 14], INK, 1.8); shape(c, new Path2D(`M-13 ${P + 17}L0 ${P + 11}L13 ${P + 17}L13 ${P + 37}L-13 ${P + 37}Z`), '#edcf98', null, 2.4); c.fillStyle = INK; c.font = '19px Potta, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g.sp.pts, 0, P + 27.5); }
      c.restore(); shape(c, oval(g.x, y + 1, 9, 9), '#8d6a4b', null, 2.6); c.save(); c.translate(g.x, y + 1); c.rotate(g.x / 9); stroke(c, [-6, 0, 6, 0], INK, 1.8); stroke(c, [0, -6, 0, 6], INK, 1.8); c.restore();
    }
    function text(str, x, y, size, col, a = 1, line = 5, font = 'Potta') { c.globalAlpha = a; c.font = `${size}px ${font}, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (line) { c.strokeStyle = INK; c.lineWidth = line; c.strokeText(str, x, y); } c.fillStyle = col; c.fillText(str, x, y); c.globalAlpha = 1; }

    /* g: game sim. fx: { t, floaters, drops, rings, pops, face, seen, shake, hint, dim, cam (0..1), pass, best } */
    function render(g, fx) {
      const s = g.s, t = v.t = fx.t, k = v.s * v.dpr, m = v.VW / 2, rise = Math.max(0, v.base - v.cam), bottom = v.cam + v.VH;
      v.warm = ease(s.finished ? 1 : (s.came - 5) / 58);
      c.setTransform(k, 0, 0, k, 0, 0);
      let gr = c.createLinearGradient(0, 0, 0, v.VH); const up = clamp(rise / 2600, 0, .5);
      gr.addColorStop(0, mix(COLD.top, WARM.top, v.warm)); gr.addColorStop(clamp(.42 + up, 0, .9), mix(COLD.mid, WARM.mid, v.warm)); gr.addColorStop(1, mix(COLD.low, WARM.low, v.warm)); c.fillStyle = gr; c.fillRect(0, 0, v.VW, v.VH);
      const hz = v.VH - DEPTH - 20; // where the land meets the water, before parallax
      // the sun takes its time
      const sy = lerp(hz - 90, hz - 345, v.warm) + rise * .09, sx = v.VW * (v.VW > 600 ? .7 : .76); c.globalAlpha = .25 + .75 * v.warm; fill(c, oval(sx, sy, 62, 62), rgba('#ffe7b8', .3)); fill(c, oval(sx, sy, 46, 46), mix('#f2c9a4', '#f26d4a', v.warm)); c.globalAlpha = 1;
      
      const fog = (y, a) => { if (y - 90 > v.VH) return; const m0 = mix(COLD.mist, WARM.mist, v.warm).replace('rgb', 'rgba'), g = c.createLinearGradient(0, y - 90, 0, y - 6); g.addColorStop(0, m0.replace(')', ',0)')); g.addColorStop(1, m0.replace(')', `,${a})`)); c.fillStyle = g; c.fillRect(0, y - 90, v.VW, v.VH - y + 100); };
      fade(layers.r1, -4, hz - 330 + rise * .08); fog(hz - 32 + rise * .08, 1); fade(layers.r2, -4, hz - 222 + rise * .13);
      for (let i = 0; i < 26; i++) { const r = seeded(700 + i), y = hz - 390 - i * 210 + rise * (.42 + (i % 3) * .05), x = ((r() * (v.VW + 300) + t * (2 + r() * 3) * (fx.dim ? .3 : 1)) % (v.VW + 320)) - 310, z = .7 + r() * .6; if (y > -100 && y < v.VH) { c.globalAlpha = .85; fade(clouds[i % 3], x, y, 300 * z, 90 * z); c.globalAlpha = 1; } }
      fog(hz - 4 + rise * .13, 1); if (hz - 280 + rise * .3 < v.VH) fade(layers.far, -4, hz - 280 + rise * .3); fog(hz + rise * .3, 1); if (hz - 440 + rise * .62 < v.VH) fade(layers.near, -4, hz - 432 + rise * .62); if (rise > 1) fog(hz + 8 + rise * .62, 1);
      // into the world
      const sk = fx.shake || 0; const pan = fx.pan || 0; c.translate(m + pan + Math.sin(t * 61) * sk, -v.cam + Math.cos(t * 53) * sk);
      const wet = bottom > -150;
      if (wet) {
        c.drawImage(layers.shore.a, -m - 4 - pan, -6 - 146, layers.shore.w, 150);
        lamps(v.VW + 8).forEach((x, i) => { x -= m + 4 + pan; const f = 1 + Math.sin(t * 3 + i * 2) * .03 + Math.sin(t * 7.3 + i) * .02, R = 120 * f, g = c.createRadialGradient(x, -94, 4, x, -94, R); g.addColorStop(0, 'rgba(255,214,130,.5)'); g.addColorStop(.35, 'rgba(255,190,100,.2)'); g.addColorStop(1, 'rgba(255,180,90,0)'); c.fillStyle = g; c.fillRect(x - R, -94 - R, R * 2, R * 2); });
        gr = c.createLinearGradient(0, -6, 0, DEPTH); gr.addColorStop(0, mix('#b7d0c4', '#e9d9b4', v.warm)); gr.addColorStop(.3, mix('#86b3ab', '#a5c4ac', v.warm)); gr.addColorStop(1, mix('#3d7378', '#4c8a86', v.warm)); c.fillStyle = gr; c.fillRect(-m - 10 - pan, -6, v.VW + 20, DEPTH + 40);
        steam(10, 5, false, fx.dim);
        fx.floaters.filter(f => f.y < WL).forEach(f => floater(f, t));
        c.save(); c.beginPath(); c.moveTo(-m * 2, -900); c.lineTo(m * 2, -900); for (let x = m * 2; x >= -m * 2; x -= 8) c.lineTo(x, WL + Math.sin(x * .09 + t * 1.6) * 1.5); c.closePath(); c.clip(); capy(fx.face, s.sink, t); c.restore();
      }
      // guide drips for the first few guests
      const ry = g.ropeY(), rd = fx.hint ? g.ready() : null;
      if (rd && !s.over) { const gx = g.guestX(rd), near = 1 - Math.abs(gx - s.tx) / SIM.REACH; c.fillStyle = `rgba(255,250,232,${clamp(near * .9, 0, .85)})`; const y1 = Math.min(s.ty, Math.abs(gx - s.tx) > 60 ? 0 : s.ty) - 6; for (let y = ry + SIM.PLANK + 46 + (t * 46 % 14); y < y1; y += 14) { c.beginPath(); c.ellipse(gx, y, 1.7, 3, 0, 0, 7); c.fill(); } }
      // the pile
      for (const it of s.pile) {
        if (it.y - 120 > bottom || it.y < v.cam - 40) continue; const walk = it.k === 'duck' && !it.satOn && it.age > .6 && !s.over, br = Math.sin(t * 1.9 + it.id) * .008, sq = clamp(it.sq + br, -.2, .32);
        c.save(); c.translate(it.x, it.y + (it.hop > 0 && it.hop < 1 ? -Math.sin(it.hop * Math.PI) * 20 : 0) + 1); c.rotate(it.a + (walk ? Math.sin(t * 13) * .055 : 0) + it.slump * .0075); c.scale((1 + sq * .75) * it.dir, 1 - sq); A.put(c, it.k, mood(it, t));
        if (it.k === 'monkey') A.put(c, 'monkeyarms');
        if (it.k === 'turtle' && mood(it, t) !== 'wide') { const b = (t * .4 + it.id * .3) % 1, R = 1.5 + Math.sin(b * Math.PI) * 4.6; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.3; c.fillStyle = 'rgba(214,240,244,.5)'; c.beginPath(); c.ellipse(66 + R * .8, -14 - R * .6, R, R, 0, 0, 7); c.fill(); c.stroke(); }
        if (it.k === 'sloth' && Math.abs(it.slump) > 8) { c.scale(it.dir, 1); for (let z = 0; z < 2; z++) { const f = (t * .5 + z * .5) % 1; text('z', it.dir * (24 + f * 16), -66 - f * 26, 11 + f * 7, CREAM, Math.sin(f * 3.14), 3); } }
        c.restore();
      }
      // rope and guests
      const ra = fx.rope == null ? 1 : fx.rope;
      if (ry > v.cam - 60 && ra > .02) {
        c.globalAlpha = ra;
        const y0 = ry - 5; c.lineCap = 'butt'; c.strokeStyle = INK; c.lineWidth = 7.4; c.beginPath(); c.moveTo(-m - 10, y0); c.lineTo(m + 10, y0); c.stroke(); c.strokeStyle = '#cfaa6c'; c.lineWidth = 4.6; c.stroke();
        c.strokeStyle = 'rgba(96,62,36,.85)'; c.lineWidth = 1.5; c.beginPath(); for (let x = -m - 12 + (s.shift % 8); x < m + 12; x += 8) { c.moveTo(x, y0 - 2.4); c.lineTo(x + 4, y0 + 2.4); } c.stroke();
        for (const q of s.rope) board(q, ry, s.t);
        for (const q of s.rope) if (!q.dropped && fx.seen.get(q.k) === q.id) { const from = Math.min(230, m - 96), a = ra * ease((q.x + from) / 40) * ease((230 - q.x) / 60), y = ry + SIM.PLANK + 54; text(q.sp.name, g.guestX(q), y, 19, CREAM, a, 5); text(q.sp.trait, g.guestX(q), y + 19, 13.5, CREAM, a, 4, 'Kiwi'); }
        c.globalAlpha = 1;
      }
      for (const f of s.fallers) { if (f.y - 120 > bottom) continue; c.save(); c.translate(f.x, f.y); c.rotate(f.a || 0); const st = f.loose || f.fly ? 0 : clamp(f.vy / 5200, 0, .16); c.scale((1 - st * .7) * f.dir, 1 + st); A.put(c, f.fly ? (t * 9 % 1 < .5 ? 'birdfly' : 'birdfly2') : f.k, f.fly ? 'calm' : 'wide'); c.restore(); }
      if (wet) water(s, fx, t, k, m);
      for (const d of fx.drops) { fill(c, oval(d.x, d.y, d.r, d.r * 1.25), d.col || 'rgba(236,250,244,.95)'); }
      if (wet) steam(7, 9, true, fx.dim);
      for (const p of fx.pops) { const f = p.t / p.life, z = p.t < .18 ? .6 + p.t / .18 * .55 : 1.15 - Math.min(.15, (p.t - .18) * 1.2); c.save(); c.translate(p.x, p.y - f * 34); c.scale(z, z); text(p.str, 0, 0, p.size || 22, p.col || CREAM, clamp((1 - f) * 3, 0, 1), 5.5); c.restore(); }
      c.setTransform(k, 0, 0, k, 0, 0);
      if (fx.cam > .01) porthole(s, fx, t, v.VH);
    }
    function floater(f, t) { // up to the chin, perfectly happy about it
      const h = f.sp.h, a = Math.min(1, f.t * 2), bob = Math.sin(t * 1.5 + f.x) * 1.6 + (1 - a) * 30; c.save(); c.beginPath(); c.rect(f.x - 90, f.y - 140, 180, 140); c.clip(); c.translate(f.x, f.y + h * .4 + bob); c.scale(f.dir * .94, .94); c.rotate(Math.sin(t * .9 + f.x) * .04); A.put(c, f.k, blinkAt(f.id, t) ? 'shut' : f.t < .8 ? 'wide' : f.id % 2 ? 'happy' : 'calm'); c.restore();
      c.strokeStyle = 'rgba(246,252,240,.75)'; c.lineWidth = 1.8; for (let i = 0; i < 2; i++) { const e = 1 + i * .28 + Math.sin(t * 1.5 + i) * .03; c.beginPath(); c.ellipse(f.x, f.y, f.sp.base * 1.12 * e, 5.4 * e, 0, i ? .3 : 0, i ? 2.8 : 6.3); c.stroke(); }
    }
    function water(s, fx, t, k, m) {
      const d = DEPTH - WL, top = Math.round((WL - v.cam) * k), ph = Math.min(cv.height - top, d * k) | 0;
      if (ph > 4) { // mirror: grab the picture above the waterline once, then lay it down in wavering strips
        const rc = refl.getContext('2d'), sh = Math.min(top, ph * 1.25) | 0; rc.setTransform(1, 0, 0, 1, 0, 0); rc.drawImage(cv, 0, top - sh, cv.width, sh, 0, 0, refl.width, refl.height);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); const n = Math.ceil(ph / (3 * v.dpr)), sl = ph / n, still = fx.dim ? .4 : 1;
        for (let i = 0; i < n; i++) { const f = i / n, off = (Math.sin(i * .55 + t * 2.1 * still) * (1.2 + f * 6) + Math.sin(i * .21 - t * 1.3 * still) * f * 5) * v.dpr, sy = refl.height * (1 - f) - refl.height / n; c.globalAlpha = .5 * (1 - f * .62); c.drawImage(refl, 0, Math.max(0, sy), refl.width, refl.height / n, off, top + i * sl, cv.width, sl + 1); }
        c.restore();
      }
      // carved wave lines
      const r = seeded(18); c.lineCap = 'round'; for (let i = 0; i < 26 + v.VW / 40; i++) { const y = WL + 9 + Math.pow(r(), 1.3) * (d - 14), w = 14 + (y / d) * 46 * (.5 + r()), x = ((r() * (v.VW + 100) + t * (3 + r() * 4) * (i % 2 ? 1 : -1)) % (v.VW + 100) + v.VW + 100) % (v.VW + 100) - m - 50, a = .2 + .3 * Math.sin(t * .8 + i * 1.9); if (a < .06) continue; c.strokeStyle = `rgba(244,250,236,${a})`; c.lineWidth = 1.2 + y / d * 1.3; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .4, y - 3, x, y); c.quadraticCurveTo(x + w * .4, y + 3, x + w, y); c.stroke(); }
      // rings round Capy, bigger when somebody lands
      for (let i = 0; i < 3; i++) { const f = (t * .16 + i / 3) % 1; c.strokeStyle = `rgba(248,252,240,${(1 - f) * .6})`; c.lineWidth = 2.2 - f; c.beginPath(); c.ellipse(22, WL + 3, 128 + f * 62, 9 + f * 15, 0, 0, 7); c.stroke(); }
      c.save(); c.beginPath(); c.rect(-m * 2, WL - 1, m * 4, 400); c.clip(); for (const q of fx.rings) { const f = q.t / q.life; c.strokeStyle = `rgba(250,253,242,${(1 - f) * .85})`; c.lineWidth = 3 - f * 2; c.beginPath(); c.ellipse(q.x, q.y, q.r * (.3 + f), q.r * .17 * (.3 + f), 0, 0, 7); c.stroke(); } c.restore();
      fx.floaters.filter(f => f.y >= WL).sort((a, b) => a.y - b.y).forEach(f => floater(f, t));
      const rr = seeded(23), low = DEPTH; for (const sd of [-1, 1]) for (let i = 0; i < 3 + v.VW / 260; i++) { const w = 92 - i * 14 + rr() * 26; stoneCache(sd, i, w, rr, sd * (m - 8 - i * 58 + (i ? 0 : 6)) - (fx.pan || 0), low + 12); }
    }
    const stones = {}; function stoneCache(sd, i, w, rr, x, y) { const id = sd + '' + i + v.s; let q = stones[id]; const h = 52 - i * 13; if (h < 12) return; if (!q) { const k = v.s * v.dpr; q = stones[id] = canvas((w + 20) * k, (h + 24) * k); const xx = q.getContext('2d'); xx.scale(k, k); stone(xx, w / 2 + 10, h + 12, w, h, ['#6f7680', '#838187', '#767d80'][i % 3], seeded(i * 7 + sd + 40)); q.w = w; } c.drawImage(q, x - q.w / 2 - 10, y - h - 12, q.w + 20, h + 24); }
    // little round window so nobody misses Capy not reacting
    function porthole(s, fx, t, H) {
      const R = v.W < 500 ? 47 : 52, e = ease(fx.cam), z = 1 / v.s * Math.max(1, Math.min(1.25, v.s)), x = (R + 16) * z, y = H - (R + 18) * z + (1 - e) * 150; c.save(); c.translate(x, y); c.scale(z, z);
      shape(c, oval(0, 0, R + 7, R + 7), '#a87548', c => { for (let i = 0; i < 5; i++) { c.strokeStyle = 'rgba(80,44,26,.35)'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(4, 3, R + 6 - i * 2.4, R + 5 - i * 2, .3, 0, 7); c.stroke(); } }, 3); c.save(); c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip(); c.fillStyle = mix('#cbd8cf', '#f3e0b8', v.warm); c.fillRect(-R, -R, R * 2, R * 2); fill(c, oval(-26, -30, 22, 18), 'rgba(255,214,130,.6)'); c.fillStyle = mix('#7fb0a8', '#93bda6', v.warm); c.fillRect(-R, 8, R * 2, R);
      if (fx.pass) { const p = fx.pass, f = p.t / 3.2; c.save(); c.beginPath(); c.rect(-R, -R, R * 2, R + 10); c.clip(); c.translate(lerp(-R - 40, R + 40, f), 10 + p.sp.h * .28 + Math.sin(t * 5) * 1.5); c.scale(.62, .62); A.put(c, p.k, f < .3 ? 'wide' : 'happy'); c.restore(); }
      c.save(); c.beginPath(); c.rect(-R, -R, R * 2, R + 24 + Math.sin(t * 1.6)); c.clip(); c.translate(-13, 25 + s.sink * .8); c.scale(.8, .8); A.put(c, 'capyhead', fx.face.eye); c.translate(-14, -58); c.rotate(fx.face.ear || 0); A.put(c, 'capyear'); c.restore();
      c.strokeStyle = 'rgba(248,252,240,.8)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-R, 25); c.quadraticCurveTo(-R * .5, 21, 0, 25); c.quadraticCurveTo(R * .5, 29, R, 25); c.stroke(); for (let i = 0; i < 3; i++) { const f = (t * .2 + i / 3) % 1; c.globalAlpha = Math.sin(f * 3.14) * .7; c.drawImage(puffs[i], -60 + i * 30, 10 - f * 60, 70, 50); } c.restore();
      c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); c.restore();
    }
    return { v, resize, sharpness, render, aim, DEPTH };
  }
  root.CapyScene = { create };
})(window);
