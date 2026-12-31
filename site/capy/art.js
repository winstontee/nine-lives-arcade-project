/* Everyone Sits on Capy: every drawing in the game, made in code. Woodblock-print manners:
   flat colour, a warm dark line that is heavier on the lower right, a little paper grain on everything.
   Animals are drawn once per pose into small canvases, then squashed and stretched as sprites. */
(root => {
  const INK = '#33262b', CREAM = '#f6ead2';
  const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  /* ---------- drawing helpers ---------- */
  // smooth closed (or open) curve through a flat list of points
  function curve(p, open) {
    const q = new Path2D(), n = p.length / 2, at = i => open ? Math.max(0, Math.min(n - 1, i)) : (i + n) % n;
    q.moveTo(p[0], p[1]);
    for (let i = 0; i < (open ? n - 1 : n); i++) {
      const a = at(i - 1) * 2, b = at(i) * 2, c = at(i + 1) * 2, d = at(i + 2) * 2, k = 1 / 6;
      q.bezierCurveTo(p[b] + (p[c] - p[a]) * k, p[b + 1] + (p[c + 1] - p[a + 1]) * k, p[c] - (p[d] - p[b]) * k, p[c + 1] - (p[d + 1] - p[b + 1]) * k, p[c], p[c + 1]);
    }
    if (!open) q.closePath(); return q;
  }
  const oval = (x, y, rx, ry, a = 0) => { const q = new Path2D(); q.ellipse(x, y, rx, ry, a, 0, 7); return q; };
  // a shape: dark line underneath, colour nudged up-left on top, then anything clipped inside it
  function shape(c, path, fill, inside, line = 2.6) {
    c.save(); c.lineJoin = c.lineCap = 'round';
    if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke(path); c.fillStyle = INK; c.fill(path); }
    c.clip(path); if (line) c.translate(-line * .28, -line * .4);
    c.fillStyle = fill; c.fill(path); if (inside) inside(c); c.restore();
  }
  function stroke(c, p, col, w, open = true) { c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p instanceof Path2D ? p : curve(p, open)); c.restore(); }
  const fill = (c, path, col) => { c.fillStyle = col; c.fill(path); };
  // short hairs, scattered inside whatever is clipped
  function fur(c, seed, n, box, col, len, lean = 0, w = 1.3) {
    const r = seeded(seed); c.save(); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < n; i++) { const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]), l = len * (.6 + r() * .7), a = Math.PI / 2 + lean + (r() - .5) * .7; c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 + 1, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); }
    c.stroke(); c.restore();
  }
  // furry outline: overlapping tufts that all hang the way gravity says
  function shaggy(p, seed, amp, step = 5) {
    const r = seeded(seed), n = p.length / 2, pts = [], g = j => (j + n) % n * 2;
    for (let i = 0; i < n; i++) { const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2); for (let t = 0; t < 1; t += .04) { const f = k => .5 * (2 * p[b + k] + (p[d + k] - p[a + k]) * t + (2 * p[a + k] - 5 * p[b + k] + 4 * p[d + k] - p[e + k]) * t * t + (3 * p[b + k] - p[a + k] - 3 * p[d + k] + p[e + k]) * t * t * t); pts.push([f(0), f(1)]); } }
    let cx = 0, cy = 0; pts.forEach(q => { cx += q[0] / pts.length; cy += q[1] / pts.length; });
    const base = [pts[0]]; let run = 0, want = step; pts.forEach((t, i) => { if (!i) return; run += Math.hypot(t[0] - pts[i - 1][0], t[1] - pts[i - 1][1]); if (run >= want) { base.push(t); run = 0; want = step * (.65 + r() * .8); } });
    const q = new Path2D(); q.moveTo(base[0][0], base[0][1]);
    for (let i = 0; i < base.length; i++) {
      const a = base[i], b = base[(i + 1) % base.length], down = b[1] > a[1], s = down ? 1 : 0, x = a[0] + (b[0] - a[0]) * (s ? .95 : .05), y = a[1] + (b[1] - a[1]) * (s ? .95 : .05);
      const l = Math.hypot(x - cx, y - cy) || 1, k = amp * (.45 + r() * .9), tx = x + (x - cx) / l * k, ty = y + (y - cy) / l * k * .5 + amp * .5, mx = (a[0] + b[0]) / 2 + (x - cx) / l * k * .75, my = (a[1] + b[1]) / 2 + (y - cy) / l * k * .75;
      if (s) { q.quadraticCurveTo(mx, my, tx, ty); q.lineTo(b[0], b[1]); } else { q.lineTo(tx, ty); q.quadraticCurveTo(mx, my, b[0], b[1]); }
    }
    q.closePath(); return q;
  }
  const blush = (c, x, y, r = 5, col = 'rgba(222,96,84,.42)') => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r * .62, 0, 0, 7); c.fill(); };

  /* eyes. mood: calm (half lidded), shut, wide (alarm), happy (upward curve) */
  function eye(c, x, y, r, mood, look = 0, lid = null) {
    if (mood === 'shut') return stroke(c, [x - r, y, x, y + r * .55, x + r, y], INK, 2.1);
    if (mood === 'happy') return stroke(c, [x - r, y + r * .3, x, y - r * .55, x + r, y + r * .3], INK, 2.3);
    if (mood === 'wide') { shape(c, oval(x, y, r * 1.3, r * 1.45), '#fffaf0', null, 1.8); fill(c, oval(x + look * .6, y, r * .5, r * .56), INK); return; }
    fill(c, oval(x, y, r * .82, r), INK); fill(c, oval(x + r * .28 * (look || 1), y - r * .34, r * .3, r * .3), '#fffaf0');
    if (lid) { c.save(); c.beginPath(); c.rect(x - r * 1.5, y - r * 1.5, r * 3, r * 1.18); c.clip(); fill(c, oval(x, y, r * 1.25, r * 1.3), lid); c.restore(); stroke(c, [x - r * 1.1, y - r * .28, x, y - r * .42, x + r * 1.1, y - r * .28], INK, 1.8); }
  }

  /* ---------- the guests. Origin: middle of the bottom. All look to the right; flipped when needed ---------- */
  const draw = {
    turtle(c, m) {
      // head first, resting on its chin
      shape(c, curve([34, -12, 46, -21, 60, -20, 66, -11, 60, -3, 44, -2, 34, -4]), '#c3c68c', c => { fill(c, curve([34, -6, 50, -7, 66, -8, 62, 4, 34, 4]), '#a9ad74'); });
      eye(c, 55, -12.5, 3.4, m === 'wide' ? 'wide' : 'shut', 1); stroke(c, [57, -6, 61, -6.4, 64, -8], INK, 1.5); blush(c, 50, -7, 3.4);
      shape(c, curve([-52, 0, -56, -8, -46, -10, -38, -2]), '#a9ad74');
      shape(c, curve([-38, 1, -42, -10, -24, -12, -20, 1]), '#b8bc82'); shape(c, curve([18, 1, 16, -12, 36, -11, 36, 1]), '#b8bc82');
      const sh = curve([-50, -8, -49, -24, -40, -38, -20, -44, 0, -45, 20, -44, 38, -37, 46, -23, 47, -8, 24, -4, -24, -4]);
      shape(c, sh, '#5f8a68', c => {
        fill(c, curve([-60, -20, -30, -14, 10, -14, 60, -30, 60, 10, -60, 10]), '#4a7059');
        const pl = [[-31, -27, 10, 9], [-11, -31, 10.5, 10], [11, -31, 10.5, 10], [31, -26, 9.5, 9]];
        pl.forEach(([x, y, rx, ry]) => { const p = []; for (let i = 0; i < 6; i++) p.push(x + Math.cos(i * 1.047 + .5) * rx, y + Math.sin(i * 1.047 + .5) * ry); const q = new Path2D(); for (let i = 0; i < 6; i++) i ? q.lineTo(p[i * 2], p[i * 2 + 1]) : q.moveTo(p[0], p[1]); q.closePath(); fill(c, q, '#7fab78'); stroke(c, q, '#3a5a4a', 1.8); stroke(c, [x - rx * .5, y - ry * .25, x, y - ry * .55, x + rx * .4, y - ry * .4], 'rgba(255,250,220,.5)', 1.6); });
        fill(c, curve([-60, -12, 0, -9, 60, -12, 60, 4, -60, 4]), '#d8c88d'); stroke(c, [-60, -11, 0, -8, 60, -11], '#3a5a4a', 1.8);
        for (let x = -40; x < 45; x += 13) stroke(c, [x, -10, x + 1, -3], 'rgba(60,70,50,.5)', 1.4);
      });
      // one leaf nobody has mentioned to it
      shape(c, curve([-26, -45, -18, -52, -7, -48, -15, -43]), '#d98a3d', c => stroke(c, [-26, -45, -8, -48], 'rgba(90,40,20,.6)', 1.2), 1.8);
    },
    frog(c, m) {
      shape(c, curve([-28, 0, -33, -10, -24, -20, -16, -8, -14, 0]), '#5f9a3c'); shape(c, curve([28, 0, 33, -10, 24, -20, 16, -8, 14, 0]), '#5f9a3c');
      shape(c, curve([-22, 0, -25, -16, -22, -31, 0, -37, 22, -31, 25, -16, 22, 0]), '#86bd4a', c => {
        fill(c, curve([-16, 4, -17, -10, 0, -16, 17, -10, 16, 4]), '#eef0c0'); fill(c, curve([12, -40, 30, -30, 30, 4, 18, 4, 20, -18]), 'rgba(52,96,42,.35)');
        [[-10, -31, 2.6], [-4, -34, 1.7], [9, -33, 2.2]].forEach(d => fill(c, oval(d[0], d[1], d[2], d[2] * .7), 'rgba(58,104,40,.55)'));
      });
      for (const x of [-14, 14]) { shape(c, oval(x, -35, 8.6, 8.2), '#86bd4a', null, 2.4); if (m === 'calm') { fill(c, oval(x, -35.4, 5.6, 5.6), '#f5d66a'); stroke(c, [x - 4, -35.6, x + 4, -35.6], INK, 3); c.save(); c.beginPath(); c.rect(x - 9, -44, 18, 7); c.clip(); fill(c, oval(x, -35.4, 6.6, 6.6), '#6fa63e'); c.restore(); stroke(c, [x - 6, -37, x + 6, -37], INK, 1.7); } else eye(c, x, -35.4, 4.6, m, 1); }
      stroke(c, m === 'wide' ? [-9, -19, 0, -22, 9, -19] : [-15, -23, -8, -19.4, 0, -18.6, 8, -19.4, 15, -23], INK, 2.1); blush(c, -17, -21, 4); blush(c, 17, -21, 4);
      shape(c, curve([-15, 1, -16, -7, -9, -8, -6, 1]), '#6fa63e', null, 2); shape(c, curve([15, 1, 16, -7, 9, -8, 6, 1]), '#6fa63e', null, 2);
    },
    duck(c, m) {
      shape(c, curve([-14, 2, -10, -3, 0, -2, 2, 2]), '#e8923a', null, 2); shape(c, curve([8, 2, 12, -3, 22, -2, 26, 2]), '#e8923a', null, 2);
      // tail and loaf
      shape(c, curve([-40, -26, -31, -22, -22, -27, 0, -28, 22, -24, 32, -13, 25, -2, 0, 0, -26, -2, -36, -13]), '#f4ecd9', c => { fill(c, curve([-44, -12, -10, -8, 34, -14, 36, 6, -44, 6]), '#dccfb4'); });
      shape(c, curve([-24, -20, -8, -23, 8, -18, 4, -8, -10, -5, -22, -9, -31, -10]), '#fbf6e8', c => { stroke(c, [-22, -11, -10, -9, 0, -12], '#c9b996', 1.6); stroke(c, [-20, -15.4, -10, -14, 0, -16], '#c9b996', 1.6); }, 2);
      // head
      shape(c, curve([-17, -34, -13, -50, 4, -57, 22, -51, 27, -36, 22, -23, 5, -19, -12, -23]), '#fbf6e8', c => { fill(c, curve([-20, -28, 4, -23, 30, -32, 28, -12, -20, -12]), '#e6dabf'); });
      stroke(c, [0, -56, -4, -62, -9, -61], INK, 2.2); stroke(c, [3, -56, 2, -63], INK, 2.2);
      shape(c, m === 'wide' ? curve([14, -39, 26, -44, 42, -39, 38, -33, 40, -26, 24, -25, 15, -31]) : curve([13, -38, 26, -42, 43, -37, 42, -31, 26, -28, 14, -31]), '#ee9d3e', c => { stroke(c, [12, -34, 26, -33.6, 44, -35], '#a7541d', 1.8); fill(c, oval(27, -38.6, 1.3, .9), '#a7541d'); }, 2.2);
      eye(c, 9, -42, 3.7, m, 1, '#efe4cc'); blush(c, 7, -33, 4.6);
    },
    hedgehog(c, m) {
      const r = seeded(9), q = new Path2D(), n = 25; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), k = i % 2 ? 1 : .8, rx = 35 * k + r() * 2.5, ry = 41 * k + r() * 2.5; const x = Math.cos(a) * rx, y = Math.min(0, -Math.sin(a) * ry - (i % 2 ? 2 : 0)); i ? q.lineTo(x, y) : q.moveTo(x, y); } q.closePath();
      shape(c, q, '#7a5a48', c => { const r2 = seeded(4); for (let i = 0; i < 46; i++) { const a = -r2() * 3.14, d = 13 + r2() * 24, x = Math.cos(a) * d, y = Math.sin(a) * d - 2; stroke(c, [x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7.6], i % 3 ? '#4e372f' : '#cfa57c', 1.7); } });
      shape(c, curve([-22, 0, -23, -13, -12, -25, 4, -26, 18, -20, 29, -10, 27, -4, 18, 0]), '#efd9b4', c => fill(c, curve([-24, -6, 0, -4, 30, -7, 28, 6, -24, 6]), '#dcbf93'));
      fill(c, oval(29, -9.4, 3.9, 3.4), INK); fill(c, oval(28, -10.6, 1.1, .8), '#fff');
      shape(c, oval(-13, -23, 5, 5.4), '#dcbf93', null, 2);
      eye(c, 13, -13.5, 3.2, m, 1, '#e4c99e'); eye(c, -4, -13.5, 3.2, m, 1, '#e4c99e'); stroke(c, [15, -5.6, 19, -4.4, 23, -6], INK, 1.6); blush(c, 4, -7, 4);
      shape(c, oval(-12, -1.6, 5, 3), '#dcbf93', null, 1.8); shape(c, oval(9, -1.6, 5, 3), '#dcbf93', null, 1.8);
    },
    bird(c, m) {
      stroke(c, [-5, 0, -5, -5], '#a7541d', 2.2); stroke(c, [5, 0, 5, -5], '#a7541d', 2.2);
      shape(c, curve([-15, -14, -33, -19, -36, -14, -17, -7]), '#3f5f7f');
      shape(c, curve([-19, -15, -16, -30, 0, -38, 15, -32, 20, -17, 14, -5, 0, -2, -14, -5]), '#5b86a6', c => { fill(c, curve([0, -28, 14, -27, 24, -18, 20, 2, -6, 2, -5, -14]), '#e58a4e'); fill(c, curve([-2, -8, 10, -7, 20, -11, 18, 4, -6, 4]), '#f6e3c3'); });
      shape(c, curve([-17, -19, -6, -21, -1, -13, -8, -7, -22, -8]), '#46708f', c => stroke(c, [-18, -11, -10, -11, -4, -14], '#2f5068', 1.5), 2);
      shape(c, curve([15, -26, 26, -23, 16, -19.5]), '#f0b23f', null, 1.9); eye(c, 7, -26.5, 3, m, 1, '#4c7694'); blush(c, 9, -19.6, 3.4, 'rgba(190,60,40,.4)');
    },
    birdfly(c) { draw.bird(c, 'wide'); shape(c, curve([-12, -22, -34, -52, -18, -58, 2, -40, 4, -24]), '#46708f', c => { stroke(c, [-26, -50, -8, -28], '#2f5068', 1.6); stroke(c, [-17, -55, -2, -30], '#2f5068', 1.6); }, 2.2); },
    birdfly2(c) { draw.bird(c, 'wide'); shape(c, curve([-14, -18, -36, 4, -24, 12, -2, 0, 4, -14]), '#46708f', c => stroke(c, [-26, 4, -8, -10], '#2f5068', 1.6), 2.2); },
    monkey(c, m) {
      shape(c, shaggy([-33, -2, -37, -20, -32, -40, -24, -54, 0, -61, 24, -54, 32, -40, 37, -20, 33, -2, 0, 0], 21, 3.4, 6), '#b7a58f', c => { fur(c, 5, 90, [-36, -60, 36, 0], 'rgba(92,72,60,.5)', 7); fill(c, curve([-20, 4, -19, -20, 0, -26, 19, -20, 20, 4]), '#d8cab2'); fur(c, 8, 22, [-15, -22, 15, 0], 'rgba(140,116,92,.5)', 6); });
      shape(c, oval(-29, -39, 5.6, 6.6), '#e07f70', null, 2); shape(c, oval(29, -39, 5.6, 6.6), '#e07f70', null, 2);
      shape(c, curve([0, -51, 9, -54, 20, -48, 22, -37, 15, -25, 0, -21, -15, -25, -22, -37, -20, -48, -9, -54]), '#ec9080', c => { fill(c, curve([-14, -28, 0, -33, 14, -28, 12, -16, -12, -16]), '#f4ab98'); });
      eye(c, -9.5, -40, 3.6, m, 1, '#d9786a'); eye(c, 9.5, -40, 3.6, m, 1, '#d9786a'); stroke(c, [-13, -47, -6, -47.6], '#8c5248', 2); stroke(c, [13, -47, 6, -47.6], '#8c5248', 2);
      stroke(c, [-2.4, -33, -2, -32], '#8c3f38', 1.9); stroke(c, [2.4, -33, 2, -32], '#8c3f38', 1.9); stroke(c, m === 'wide' ? [-4, -26, 0, -28, 4, -26] : [-6, -28.4, 0, -26.4, 6, -28.4], INK, 1.9);
    },
    monkeyarms(c) { for (const s of [-1, 1]) { c.save(); c.scale(s, 1); shape(c, shaggy([26, -24, 35, -20, 39, -4, 35, 13, 28, 14, 27, 0, 23, -12], 3, 1.8, 6), '#a8957f', c => fur(c, 6, 24, [22, -24, 42, 12], 'rgba(92,72,60,.5)', 6), 2.2); shape(c, curve([25, 10, 37, 9, 38, 18, 31, 22, 24, 18]), '#ec9080', c => { stroke(c, [28, 21, 29, 15], '#a65348', 1.4); stroke(c, [33, 21, 33, 15], '#a65348', 1.4); }, 2); c.restore(); } },
    sloth(c, m) {
      shape(c, shaggy([-37, -2, -40, -22, -31, -46, -22, -62, 0, -69, 22, -62, 31, -46, 40, -22, 37, -2, 0, 0], 31, 4.4, 7), '#a58a63', c => { fur(c, 15, 130, [-42, -68, 42, 0], 'rgba(84,62,38,.5)', 11, .1, 1.5); fur(c, 16, 26, [-40, -60, 40, -10], 'rgba(122,150,86,.6)', 10, 0, 2); fill(c, curve([-19, 4, -18, -22, 0, -28, 18, -22, 19, 4]), 'rgba(222,200,160,.55)'); });
      shape(c, curve([0, -62, 15, -60, 25, -48, 21, -34, 0, -28, -21, -34, -25, -48, -15, -60]), '#ecd9b2', c => { fill(c, curve([-7, -47, -16, -52, -27, -41, -22, -36, -9, -41]), '#7a5a40'); fill(c, curve([7, -47, 16, -52, 27, -41, 22, -36, 9, -41]), '#7a5a40'); });
      const e = m === 'calm' ? 'calm' : m; if (e === 'calm') for (const x of [-12, 12]) { fill(c, oval(x, -44.6, 3.4, 3.8), '#1f1518'); c.save(); c.beginPath(); c.rect(x - 6, -52, 12, 7.6); c.clip(); fill(c, oval(x, -44.6, 5, 5), '#7a5a40'); c.restore(); stroke(c, [x - 4.4, -44.2, x + 4.4, -44.2], '#1f1518', 1.7); fill(c, oval(x + 1.2, -43, .9, .9), '#fff'); } else for (const x of [-12, 12]) { if (e === 'wide') eye(c, x, -44.6, 3.6, e, 1); else stroke(c, e === 'shut' ? [x - 4, -44.6, x, -42.4, x + 4, -44.6] : [x - 4, -43, x, -46, x + 4, -43], CREAM, 2.1); }
      fill(c, curve([-5, -41, 0, -42.4, 5, -41, 2, -37, -2, -37]), INK); stroke(c, m === 'wide' ? [-5, -32, 0, -34, 5, -32] : [-10, -35.4, -5, -32.6, 0, -32, 5, -32.6, 10, -35.4], INK, 1.9);
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); shape(c, shaggy([30, -34, 39, -24, 36, -8, 20, -5, 12, -9, 20, -14, 27, -20], 41, 2.4, 7), '#927751', c => fur(c, 12, 30, [10, -34, 42, -2], 'rgba(74,54,34,.55)', 8, .6), 2.3); for (let i = 0; i < 3; i++) stroke(c, [17 - i * 2.4, -11 + i * 2.8, 9 - i, -9 + i * 3], '#f5e8c9', 2.6); c.restore(); }
    },
    bear(c, m) {
      shape(c, curve([-52, -1, -57, -22, -47, -50, -30, -62, 30, -62, 47, -50, 57, -22, 52, -1, 0, 1]), '#4a3b42', c => {
        fill(c, curve([18, -64, 60, -60, 64, 6, 36, 6, 46, -20]), 'rgba(30,20,30,.4)'); fur(c, 25, 70, [-54, -58, 54, 0], 'rgba(22,14,22,.5)', 9, 0, 1.6);
        fill(c, curve([-28, -37, -14, -29, 0, -26, 14, -29, 28, -37, 20, -23, 0, -15, -20, -23]), '#f3e2bd');
      });
      for (const x of [-27, 27]) shape(c, oval(x, -81, 9.5, 9), '#4a3b42', c => fill(c, oval(x, -80, 5, 5), '#8a6a66'));
      shape(c, curve([-38, -58, -34, -76, -18, -87, 0, -88, 18, -87, 34, -76, 38, -58, 26, -43, 0, -39, -26, -43]), '#57464e', c => { fill(c, curve([12, -92, 44, -80, 44, -36, 10, -36, 30, -56]), 'rgba(30,20,30,.32)'); fur(c, 27, 36, [-36, -86, 36, -44], 'rgba(28,18,28,.4)', 7, 0, 1.5); });
      shape(c, curve([-15, -52, -10, -62, 0, -64, 10, -62, 15, -52, 9, -43, 0, -41, -9, -43]), '#e3c79b', null, 2.2); fill(c, curve([-6.4, -59, 0, -61, 6.4, -59, 3, -53.4, -3, -53.4]), INK);
      stroke(c, [0, -54, 0, -50], INK, 1.8); stroke(c, m === 'wide' ? [-5, -45, 0, -48, 5, -45] : [-6, -49.6, -3, -47.6, 0, -49.8, 3, -47.6, 6, -49.6], INK, 1.9);
      for (const x of [-20, 20]) { if (m === 'calm') { fill(c, oval(x, -64, 3.3, 3.7), '#1a1014'); fill(c, oval(x + 1.1, -65.4, 1.2, 1.2), '#fff'); stroke(c, x < 0 ? [x - 5, -71, x + 3, -73.6] : [x + 5, -71, x - 3, -73.6], '#2a1c22', 2.4); } else if (m === 'wide') eye(c, x, -65, 3.9, m, 1); else stroke(c, m === 'shut' ? [x - 5, -65, x, -62, x + 5, -65] : [x - 5, -62.6, x, -67, x + 5, -62.6], CREAM, 2.2); }
      blush(c, -27, -55, 5.4, 'rgba(226,110,90,.45)'); blush(c, 27, -55, 5.4, 'rgba(226,110,90,.45)');
      for (const s of [-1, 1]) { c.save(); c.scale(s, 1); shape(c, curve([28, 1, 25, -9, 34, -15, 46, -12, 50, -3, 46, 1]), '#57464e', c => { fill(c, oval(37, -4.6, 5, 3.8), '#a4807a'); }, 2.3); shape(c, curve([44, -46, 54, -34, 50, -20, 38, -18, 36, -26, 40, -36]), '#57464e', null, 2.3); c.restore(); }
      // a folded washcloth, for modesty
      shape(c, curve([-15, -86, -14, -92, 14, -93, 16, -87, 0, -85]), '#f6ead2', c => { stroke(c, [-8, -95, -8, -82], '#c8574b', 2.4); stroke(c, [-4, -95, -4, -82], '#c8574b', 1.2); }, 2);
    },
    /* Capy. Body is the seat, head is off to the right and has its own small life */
    capybody(c) {
      shape(c, shaggy([-84, 30, -94, 4, -90, -26, -70, -50, -40, -60, 0, -62, 40, -61, 66, -56, 88, -38, 96, 0, 88, 30], 51, 2.6, 9), '#a8744a', c => {
        fill(c, curve([-100, -4, -40, 6, 40, 4, 110, -10, 110, 60, -100, 60]), '#87583a'); fill(c, curve([-70, -56, -20, -66, 50, -64, 30, -56, -30, -54]), 'rgba(246,190,122,.55)');
        fur(c, 51, 240, [-92, -60, 92, 24], 'rgba(82,46,28,.5)', 11, .35, 1.7); fur(c, 52, 90, [-88, -60, 84, 0], 'rgba(238,186,122,.5)', 10, .35, 1.5);
      }, 3);
    },
    capyear(c) { shape(c, curve([-7, 3, -9, -8, -2, -14, 6, -10, 8, 2]), '#8e5f3f', c => fill(c, oval(0, -4, 4, 5.4), '#5f3a2b'), 2.4); },
    // origin: where the neck meets the water
    capyhead(c, m) {
      shape(c, shaggy([-36, 26, -38, -16, -30, -48, -10, -63, 14, -66, 40, -61, 60, -57, 71, -47, 74, -30, 71, -12, 60, -1, 36, 3, 22, 10, 18, 26], 61, 1.8, 8), '#b27e52', c => {
        fill(c, curve([-44, 0, 0, 0, 24, -6, 48, -8, 80, -14, 70, 40, -44, 40]), '#8f6040'); fill(c, curve([50, -66, 80, -54, 84, 0, 54, 6, 52, -14, 56, -36]), '#7d513a'); fill(c, curve([-32, -50, -8, -68, 24, -70, 48, -62, 20, -58, -8, -56]), 'rgba(248,196,130,.55)');
        fur(c, 63, 130, [-36, -62, 44, 20], 'rgba(86,50,30,.5)', 9, .45, 1.6); fur(c, 64, 46, [-32, -62, 40, -14], 'rgba(240,190,128,.5)', 8, .45, 1.4); fur(c, 65, 26, [50, -52, 74, -10], 'rgba(48,26,20,.4)', 5, .2, 1.3);
      }, 3);
      // the face: nothing going on
      if (m === 'shut') stroke(c, [10, -43, 17, -41, 24, -43], INK, 2.6);
      else {
        fill(c, oval(17, -43, 6.2, 5.8), INK);
        if (m === 'up') { fill(c, oval(18.4, -46, 1.7, 1.5), '#fff'); stroke(c, [9, -46, 17, -49.6, 25, -46], INK, 2.4); }
        else { c.save(); c.beginPath(); c.rect(4, -54, 26, 10.8); c.clip(); fill(c, oval(17, -43, 8, 8.6), '#a06f49'); c.restore(); stroke(c, [7.6, -43, 17, -43.8, 26.6, -42.4], INK, 2.7); fill(c, oval(19.4, -40.6, 1.3, 1), '#fff'); }
      }
      stroke(c, [11, -34, 17, -33, 23, -34.6], 'rgba(66,36,24,.55)', 1.7);
      fill(c, curve([63, -48, 69, -46, 69, -40, 63, -42]), INK);
      stroke(c, [73, -23, 64, -20, 52, -19, 42, -19.6], INK, 2.5);
      for (const [x, y] of [[54, -29], [49, -34], [47, -27], [57, -35]]) fill(c, oval(x, y, 1.3, 1.2), '#4e2f25');
      blush(c, 33, -28, 7.4, 'rgba(222,96,72,.34)');
      // bath towel, folded
      shape(c, curve([4, -64, 5, -76, 22, -80, 40, -76, 42, -65, 24, -64]), '#f6ead2', c => { fill(c, curve([0, -69, 24, -71, 46, -70, 46, -58, 0, -58]), '#dccba6'); stroke(c, [14, -84, 15, -60], '#47708a', 3); stroke(c, [19.6, -84, 20, -60], '#47708a', 1.4); }, 2.4);
    },
    yuzu(c) { shape(c, curve([-11, 0, -9, -9, 0, -12, 9, -9, 11, 0, 8, 9, 0, 11, -8, 9]), '#f3b53a', c => { fill(c, curve([-12, 4, 0, 6, 12, -2, 12, 14, -12, 14]), '#db8a2a'); fill(c, oval(-4, -5, 3, 2), 'rgba(255,248,214,.8)'); }, 2.2); shape(c, curve([0, -10, 5, -17, 12, -15, 8, -10]), '#6b9a4a', null, 1.8); }
  };

  let grainTile = null;
  function grain() {
    if (grainTile) return grainTile; const c = canvas(160, 160), x = c.getContext('2d'), d = x.createImageData(160, 160), r = seeded(77);
    for (let i = 0; i < d.data.length; i += 4) { const v = r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v < .5 ? 30 : 255; d.data[i + 3] = Math.pow(Math.abs(v - .5) * 2, 3) * 62; }
    x.putImageData(d, 0, 0); return grainTile = c;
  }

  /* sprites: box is [left, top, right, bottom] in world units around the origin */
  const BOX = { def: [-64, -104, 72, 26], capybody: [-104, -74, 106, 40], capyhead: [-48, -92, 88, 40], capyear: [-14, -20, 14, 8], yuzu: [-16, -22, 16, 16] };
  let cache = new Map(), res = 2;
  function sprite(k, m = 'calm') {
    const id = k + m; let s = cache.get(id); if (s) return s;
    const b = BOX[k] || BOX.def, c = canvas((b[2] - b[0]) * res, (b[3] - b[1]) * res), x = c.getContext('2d');
    x.scale(res, res); x.translate(-b[0], -b[1]); draw[k](x, m);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.scale(res * .55, res * .55); x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, c.width, c.height);
    s = { c, b }; cache.set(id, s); return s;
  }
  const put = (c, k, m) => { const s = sprite(k, m); c.drawImage(s.c, s.b[0], s.b[1], s.b[2] - s.b[0], s.b[3] - s.b[1]); };
  const setRes = r => { r = Math.min(3, Math.max(1, Math.ceil(r * 4) / 4)); if (r !== res) { res = r; cache = new Map(); } };

  root.CapyArt = { INK, CREAM, seeded, canvas, curve, oval, shape, stroke, fill, fur, shaggy, grain, put, sprite, setRes, draw };
})(window);
