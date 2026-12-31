/* Two Left Feet: the rendered art set. The part names, units and anchors are listed at the top of scene.js, which must be loaded first; they are drawn from packed WebP sheets.
     FeetArt3D.load({ base: 'img/', progress: u => {} }).then(art => FeetScene.create(canvas, art))
   resolves once the bird, the ground and the scenery are in; the audience follows by itself and is not drawn until it arrives.
   Every sprite is scaled once to the size it has on this screen (art.resize), so a frame only copies pixels.
   This file is written by a build script: CUTS is name -> [sheet, x, y, w, h, left, top, pixels per road unit]. */
(root => {
  const CUTS = {"leg0":["bird",0,0,112,384,-28,-14,2.0],"leg1":["bird",114,0,112,384,-28,-14,2.0],"neck":["bird",228,0,96,360,-24,-6,2.0],"body":["bird",326,0,410,297,-101.5,-113.0,2.0],"h_dazed":["bird",738,0,244,248,-44.07,-64.91,2.3968],"h_haughty":["bird",984,0,245,243,-44.07,-64.91,2.3968],"h_smug":["bird",0,386,245,243,-44.07,-64.91,2.3968],"h_panic":["bird",247,386,245,243,-44.07,-64.91,2.3968],"h_side":["bird",494,386,244,241,-44.07,-64.49,2.3968],"h_calm":["bird",740,386,244,241,-44.07,-64.49,2.3968],"ruff":["bird",986,386,207,187,-55.0,-39.0,2.0],"plume2":["bird",0,631,209,187,-129.96,-48.69,1.5977],"plume0":["bird",211,631,227,186,-141.22,-53.07,1.5977],"plume1":["bird",440,631,254,154,-158.12,-54.32,1.5977],"wing":["bird",696,631,222,150,-98.0,-3.5,2.0],"shoe0":["bird",920,631,185,132,-40.5,-59.5,2.0],"shoe1":["bird",1107,631,185,132,-40.5,-59.5,2.0],"bib":["bird",0,820,89,75,-23.0,-18.5,2.0],"gap":["ground",0,0,329,360,-16.0,-26.92,1.3004],"bar":["ground",331,0,135,162,-14.0,-77.33,1.5],"river":["ground",468,0,520,161,0,-20,1.3],"pier":["ground",990,0,134,137,5.33,10.0,1.5],"wall":["ground",0,362,483,137,0,48.9,1.15],"wallG":["ground",485,362,483,137,0,48.9,1.15],"weed":["ground",970,362,102,100,-33.67,-32.33,1.5],"tread":["ground",0,501,588,92,0,-24,1.4],"treadG":["ground",590,501,588,92,0,-24,1.4],"rlog":["ground",0,595,152,91,-8.67,-5.33,1.5],"pivot":["ground",154,595,109,91,11.53,-39.32,1.4038],"tile0":["ground",265,595,362,85,-0.67,-18.67,1.5],"tile1":["ground",629,595,362,85,-0.67,-18.67,1.5],"plank":["ground",0,688,564,80,-1.72,-20.29,1.4005],"puddle":["ground",566,688,158,73,-6.0,-20.67,1.5],"puddleW":["ground",726,688,368,71,-18.0,-19.33,1.5],"tuft":["ground",1096,688,115,42,-40.0,-25.33,1.5],"b_hills":["b_hills",0,0,1440,158,0,-165,0.9],"b_mid":["b_mid",0,0,1440,464,0,-340,0.9],"b_back":["b_back",0,0,810,61,0,-62,0.9],"b_road":["b_road",0,0,1200,462,0,-22,1.0],"sky":["sky",0,0,960,640,0,0,1],"sign":["signs",0,0,361,295,-112.87,-177.75,1.5991],"crocL":["signs",363,0,206,108,-10.25,-42.52,1.6014],"crocCap":["signs",571,0,135,83,-15.38,-62.32,1.6047],"crocU1":["signs",708,0,142,76,28.38,-42.12,1.6],"crocU0":["signs",0,297,142,74,28.38,-41.25,1.6],"giraffe":["cast",0,0,213,450,-81.6,-355.6,1.25],"vult":["cast",215,0,142,267,-50.71,-184.71,1.4],"warthog":["cast",359,0,198,228,-64.67,-146.0,1.5],"meerkats":["cast",559,0,209,214,-65.33,-128.67,1.5],"meerkats2":["cast",0,452,209,213,-65.33,-128.0,1.5],"tortoise":["cast",211,452,156,148,-52.0,-102.67,1.5],"card":["cast",369,452,92,134,-30.67,-88.67,1.5],"girh":["cast",463,452,141,117,-33.73,-47.61,1.5962],"vulth":["cast",606,452,95,105,-15.14,-45.63,1.6026],"paper":["cast",703,452,126,105,-4.0,-2.0,1.5],"torh":["cast",0,667,106,101,-22.86,-38.08,1.5946],"torl":["cast",108,667,36,47,-8.67,-24.67,1.5],"shades":["cast",146,667,76,35,-15.62,-19.5,1.6],"pole":["finish",0,0,29,493,-11.23,-367.35,1.2917],"ball0":["finish",31,0,112,122,-34.89,-40.89,1.6053],"ball1":["finish",145,0,114,122,-35.51,-40.89,1.6053],"ball2":["finish",261,0,114,122,-35.51,-40.89,1.6053],"bann":["finish",0,495,480,117,-171.29,-77.15,1.4012],"ft0":["finish",482,495,91,86,-1,-24,1.3],"ft1":["finish",575,495,91,86,-1,-24,1.3],"ft2":["finish",0,614,91,86,-1,-24,1.3],"ft3":["finish",93,614,91,86,-1,-24,1.3],"bulbA":["finish",186,614,30,42,-8.84,-10.84,1.5833],"bulbB":["finish",218,614,30,42,-8.84,-10.84,1.5833]};
  const FILES = {"bird":241700,"ground":101950,"b_hills":12190,"b_mid":95138,"b_back":20064,"b_road":25674,"sky":9062,"signs":26466,"cast":103522,"finish":29752}, LATE = ["cast", "finish"];
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, F = root.FeetScene;
  const make = (w, h, solid) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext('2d', { alpha: !solid }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; return x; };

  /* ---------- loading ---------- */
  function fetchSheet(url, tries = 3) {
    return new Promise((ok, no) => { const go = n => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => ok(i), () => ok(i)); i.onerror = () => n > 1 ? setTimeout(go, 500 * (tries - n + 1), n - 1) : no(new Error('The pictures did not load. Check your connection and try again.')); i.src = url; }; go(tries); });
  }
  function load({ base = 'img/', progress } = {}) {
    const img = {}, first = Object.keys(FILES).filter(n => !LATE.includes(n)), sum = first.reduce((a, n) => a + FILES[n], 0); let done = 0; if (progress) progress(0);
    return Promise.all(first.map(n => fetchSheet(base + n + '.webp').then(i => { img[n] = i; done += FILES[n]; if (progress) progress(done / sum); }))).then(() => {
      const art = create(img); for (const n of LATE) fetchSheet(base + n + '.webp').then(i => { img[n] = i; art.arrived(n); }, () => {}); return art;
    });
  }

  function create(img) {
    const S = {}; let c, k = 0, V = null, skyKey = '', skies = [], sun = null; // S: name -> { i, x, y, w, h } at screen size
    /* ---------- sprites at screen size ---------- */
    function scaled(n, d) { // halve until close, then one good step
      const [sh, x, y, w, h, , , D] = CUTS[n], W = Math.max(1, Math.round(w / D * d)), H = Math.max(1, Math.round(h / D * d)); let src = img[sh], sx = x, sy = y, sw = w, sh2 = h;
      while (sw > W * 2.2) { const t = make(sw / 2, sh2 / 2); t.drawImage(src, sx, sy, sw, sh2, 0, 0, t.canvas.width, t.canvas.height); src = t.canvas; sx = sy = 0; sw = src.width; sh2 = src.height; }
      const o = make(W, H); o.drawImage(src, sx, sy, sw, sh2, 0, 0, W, H); return o;
    }
    const BIG = { wing: 1.12, bib: 1.08 }, boost = n => n.startsWith('h_') ? 1.26 : BIG[n] || 1;
    function fit(n) { const m = CUTS[n], d = Math.min(m[7], k * boost(n)), x = scaled(n, d); S[n] = { i: x.canvas, x: m[5], y: m[6], w: m[3] / m[7], h: m[4] / m[7], d: x.canvas.width / (m[3] / m[7]) }; return x; }
    const put = (n, x = 0, y = 0) => { const s = S[n]; if (s) c.drawImage(s.i, s.x + x, s.y + y, s.w, s.h); };
    // a copy of a sprite with the evening light from another side: for parts that are turned far over
    function relit(n, turn) {
      const s = S[n], x = make(s.i.width, s.i.height), w = s.i.width, h = s.i.height, r = Math.hypot(w, h) / 2.3, ux = -Math.sin(turn) * r, uy = -Math.cos(turn) * r; x.drawImage(s.i, 0, 0); x.globalCompositeOperation = 'source-atop';
      let g = x.createLinearGradient(w / 2 + ux, h / 2 + uy, w / 2 - ux, h / 2 - uy); g.addColorStop(0, 'rgba(255,190,130,.42)'); g.addColorStop(.42, 'rgba(255,190,130,0)'); g.addColorStop(.5, 'rgba(26,6,52,0)'); g.addColorStop(1, 'rgba(26,6,52,.62)'); x.fillStyle = g; x.fillRect(0, 0, w, h); return x.canvas;
    }
    const TURNS = [.93, -.95, Math.PI], LIT = ['body', 'wing', 'ruff', 'h_panic', 'h_dazed'];
    // draw a part, with its light swung back upright when the part is turned by more than a stride would turn it
    function lit(n, turn) { put(n); const t = Math.atan2(Math.sin(turn), Math.cos(turn)), a = clamp((Math.abs(t) - .4) / .4, 0, 1), s = S[n]; if (a > .02 && s.r) { let b = 0; TURNS.forEach((q, i) => { const e = u => Math.abs(Math.atan2(Math.sin(t - u), Math.cos(t - u))); if (e(q) < e(TURNS[b])) b = i; }); c.globalAlpha = a; c.drawImage(s.r[b], s.x, s.y, s.w, s.h); c.globalAlpha = 1; } }

    const round = (r, stops) => { const x = make(128, 128), g = x.createRadialGradient(64, 64, r, 64, 64, 64); for (const [a, col] of stops) g.addColorStop(a, col); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return x.canvas; };
    const DARK = round(4, [[0, 'rgba(44,10,38,1)'], [.55, 'rgba(44,10,38,.62)'], [1, 'rgba(44,10,38,0)']]), PUFFS = {}, soft = (x, y, rx, ry, a) => { c.globalAlpha = a; c.drawImage(DARK, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = 1; };
    const puff = col => PUFFS[col] = PUFFS[col] || (() => { const x = make(64, 64); for (const [a, b, r] of [[32, 34, 26], [22, 38, 17], [42, 36, 18], [31, 22, 17]]) { const g = x.createRadialGradient(a - 4, b - 6, 1, a, b, r); g.addColorStop(0, col + 'e6'); g.addColorStop(.6, col + '88'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); } return x.canvas; })();
    const drop = (() => { const m = {}; return col => m[col] = m[col] || (() => { const x = make(48, 48), g = x.createRadialGradient(18, 16, 1, 24, 24, 23); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, col); g.addColorStop(1, '#2a55c4'); x.fillStyle = g; x.beginPath(); x.arc(24, 24, 22, 0, TAU); x.fill(); return x.canvas; })(); })();
    const down = (() => { const x = make(1, 64), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(34,8,36,1)'); g.addColorStop(1, 'rgba(34,8,36,0)'); x.fillStyle = g; x.fillRect(0, 0, 1, 64); return x.canvas; })(); // dark at the top, fading down
    const side = (() => { const x = make(64, 1), g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(34,8,36,1)'); g.addColorStop(1, 'rgba(34,8,36,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 1); return x.canvas; })();
    const blueDown = (() => { const x = make(1, 64), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#1a1348'); g.addColorStop(1, '#2a5cbe'); x.fillStyle = g; x.fillRect(0, 0, 1, 64); return x.canvas; })();
    const shade = (x, y, w, h, a) => { c.globalAlpha = a; c.drawImage(down, x, y, w, h); c.globalAlpha = 1; };
    const shadeX = (x, y, w, h, a) => { c.save(); c.globalAlpha = a; if (w < 0) { c.translate(x, y); c.scale(-1, 1); c.drawImage(side, 0, 0, -w, h); } else c.drawImage(side, x, y, w, h); c.restore(); }; // dark at x, fading over w

    function layer(n, solidFrom, scale = 1) { // a strip that repeats, a whole number of pixels wide. From solidFrom (road units) down it has no holes, so that part is kept as a solid sheet
      const m = CUTS[n], kk = k * scale, w = Math.round(m[3] / m[7] * kk), h = Math.round(m[4] / m[7] * kk), x = make(w, h, solidFrom === -Infinity); x.drawImage(img[m[0]], m[1], m[2], m[3], m[4], 0, 0, w, h); const L = { top: Math.round(m[6] * kk), w, h, a: null, b: null };
      if (solidFrom === -Infinity) L.b = x.canvas; else if (solidFrom == null) L.a = x.canvas; else { const q = clamp(Math.round((solidFrom - m[6]) * kk), 0, h), a = make(w, q), b = make(w, h - q, true); a.drawImage(x.canvas, 0, 0); b.drawImage(x.canvas, 0, -q); L.a = a.canvas; L.b = b.canvas; L.q = q; } return L;
    }
    function resize(v) {
      const nk = v.s * v.dpr; V = v; if (Math.abs(nk - k) > 1e-4) {
        k = nk; PAINTED.clear(); for (const n of ['print00', 'print01', 'print10', 'print11']) delete S[n]; for (const n in CUTS) if (img[CUTS[n][0]] && !n.startsWith('b_') && n !== 'sky') prepare(n);
        S.b_hills = layer('b_hills', 0); S.b_mid = layer('b_mid', 6); S.b_back = layer('b_back');
        const r = S.b_road = layer('b_road', -Infinity), x = r.b.getContext('2d'), g = x.createLinearGradient(0, 210 * k, 0, r.h); g.addColorStop(0, 'rgba(58,24,62,0)'); g.addColorStop(1, 'rgba(58,24,62,1)'); x.fillStyle = g; x.fillRect(0, 0, r.w, r.h);
      }
      const key = v.W + 'x' + v.H + 'x' + v.dpr; if (key !== skyKey) { skyKey = key; skies = []; }
    }
    function prepare(n) {
      const x = fit(n), s = S[n], X = u => (u - s.x) * s.d, Y = u => (u - s.y) * s.d;
      if (LIT.includes(n)) s.r = TURNS.map(t => relit(n, t));
      if (n === 'wing') { const f = make(s.i.width, s.i.height); f.drawImage(s.i, 0, 0); f.globalCompositeOperation = 'source-atop'; f.fillStyle = 'rgba(38,12,58,.45)'; f.fillRect(0, 0, s.i.width, s.i.height); S.wingF = { ...s, i: f.canvas, r: null }; }
      if (n.startsWith('plume')) { const f = make(s.i.width, s.i.height); f.drawImage(s.i, 0, 0); f.globalCompositeOperation = 'multiply'; f.fillStyle = '#6b3f9a'; f.fillRect(0, 0, s.i.width, s.i.height); f.globalCompositeOperation = 'destination-in'; f.drawImage(s.i, 0, 0); S['dark' + n[5]] = { ...s, i: f.canvas }; }
      if (n === 'pier' || n === 'rlog') { const at = n === 'pier' ? 37 : 30; x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, Y(at), 0, Y(at + 58)); g.addColorStop(0, 'rgba(70,130,250,.55)'); g.addColorStop(1, 'rgba(30,70,200,.98)'); x.fillStyle = g; x.fillRect(0, Y(at), s.i.width, s.i.height); x.fillStyle = 'rgba(235,246,255,.9)'; x.fillRect(0, Y(at) - 1.5 * s.d, s.i.width, 3 * s.d); }
      if (n === 'gap') { const q = make(s.i.width, s.i.height); q.drawImage(s.i, 0, 0); q.globalCompositeOperation = 'source-atop'; const b = q.createLinearGradient(0, Y(40), 0, Y(210)); b.addColorStop(0, 'rgba(46,90,220,.4)'); b.addColorStop(1, 'rgba(26,19,72,1)'); q.fillStyle = b; q.fillRect(0, Y(40), s.i.width, s.i.height); S.bank = { ...s, i: q.canvas }; x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, Y(120), 0, Y(248)); g.addColorStop(0, 'rgba(20,8,28,0)'); g.addColorStop(1, 'rgba(20,8,28,1)'); x.fillStyle = g; x.fillRect(0, Y(120), s.i.width, s.i.height); }
    }

    /* ---------- the ostrich ---------- */
    // bend a straight sprite along points [x, y, l]: thin slices, each a little longer than its share so no gap opens on the outside of a bend
    function strip(n, P) {
      const s = S[n], i = s.i, d = i.height / s.h, y0 = s.y, end = y0 + s.h;
      for (let j = 0; j < P.length - 1; j++) {
        const a = P[j], b = P[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || .01, ux = dx / l, uy = dy / l, L = b[2] - a[2], nx = P[j + 2] || b, q = Math.atan2(nx[1] - a[1], nx[0] - a[0]) - Math.atan2(uy, ux), bend = Math.abs(Math.atan2(Math.sin(q), Math.cos(q)));
        const ex = .7 + bend * 13, sl = L / l, la = Math.max(y0, a[2] - ex * sl), lb = Math.min(end, b[2] + ex * sl), off = (la - a[2]) / sl; if (lb <= la) continue;
        c.save(); c.transform(uy, -ux, ux, uy, a[0] + ux * off, a[1] + uy * off); c.drawImage(i, 0, (la - y0) * d, i.width, Math.max(.5, (lb - la) * d), s.x, 0, s.w, (lb - la) / sl); c.restore();
      }
    }
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], N = 13;
    function round2(a, K, b, o) { for (let j = 0; j <= N; j++) { const t = j / N, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * K[0] + t * t * b[0], u * u * a[1] + 2 * u * t * K[1] + t * t * b[1], 0]); } }
    // lengths along the sprite, spread evenly over the drawn distance between fixed points, so a folded knee does not bunch the pattern up
    function spread(o, i0, i1, l0, l1) { let s = 0; const d = [0]; for (let i = i0 + 1; i <= i1; i++) d.push(s += Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1])); for (let i = i0; i <= i1; i++) o[i][2] = l0 + (l1 - l0) * d[i - i0] / (s || 1); }
    function leg(i, L, dy) {
      const ca = Math.cos(L.a), sa = Math.sin(L.a), at = (x, y) => [L.fx + x * ca - y * sa, L.fy + dy + x * sa + y * ca], E = at(-23.3, -46), A = at(-23.3, -64), H = [L.hx, L.hy], K = [L.kx, L.ky], u = Math.hypot(K[0] - H[0], K[1] - H[1]) || 1, T = [H[0] - (K[0] - H[0]) / u * 14, H[1] - (K[1] - H[1]) / u * 14];
      const o = [[...T, 0]]; round2(lerp(K, T, .33), K, lerp(K, A, .5), o); round2(lerp(A, K, .48), A, lerp(A, E, .55), o); o.push([...E, 0]); const mid = 1 + (N >> 1), ank = 1 + N + 1 + (N >> 1); spread(o, 0, mid, -14, 102); spread(o, mid, ank, 102, 160); spread(o, ank, o.length - 1, 160, 178);
      strip('leg' + i, o); c.save(); c.translate(L.fx, L.fy + dy); c.rotate(L.a); put('shoe' + i); c.restore();
    }
    function bird(g, r, o) {
      c = g; const level = o.level || 0, t = o.t || 0, face = S['h_' + o.face] ? 'h_' + o.face : 'h_haughty', hs = 1.26, turn = r.turn, body = () => { c.save(); c.translate(r.x, r.y); c.rotate(turn); c.scale(1 + r.squash * .5, 1 - r.squash * .5); };
      leg(1, r.legs[1], -9); leg(0, r.legs[0], 8); body();
      if (r.wing > .45) { c.save(); c.translate(26, -84); c.scale(-1, 1); c.rotate(r.wing * .8); put('wingF'); c.restore(); }
      const n = 5 + (level > 1 ? 1 : 0) + (level > 3 ? 1 : 0), fan = .42 + level * .1; for (let j = 0; j < n; j++) { const z = .92 + .06 * ((j * 7) % 3); c.save(); c.translate(-60, -66); c.rotate((j / (n - 1) - .42) * fan * 2.2 + r.tail * .6 + Math.sin(t * 5 + j) * .03); c.scale(z, z); put('plume' + j % 3); c.restore(); }
      lit('body', turn); c.restore();
      const b = r.base, h = r.spin ? { x: r.head.x, y: r.head.y, a: r.head.a + r.pitch } : r.head, ca = Math.cos(h.a) * hs, sa = Math.sin(h.a) * hs, hp = (x, y) => [h.x + x * ca - y * sa, h.y + x * sa + y * ca], P = hp(-17.5, 33), Q = hp(-11, 8), ux = P[0] - Q[0], uy = P[1] - Q[1], ul = Math.hypot(ux, uy), D = Math.hypot(P[0] - b.x, P[1] - b.y) || 1, facing = (ux * (b.x - P[0]) + uy * (b.y - P[1])) / (ul * D), re = Math.max(30, D * .42) * clamp(.75 + facing, .3, 1), bd = turn - 1.02, c1 = [P[0] + ux / ul * re, P[1] + uy / ul * re], c2 = [b.x + Math.cos(bd) * re, b.y + Math.sin(bd) * re], pts = [[Q[0], Q[1], 0]];
      for (let j = 0; j <= 24; j++) { const q = j / 24, u = 1 - q, k0 = u * u * u, k1 = 3 * u * u * q, k2 = 3 * u * q * q, k3 = q * q * q; pts.push([k0 * P[0] + k1 * c1[0] + k2 * c2[0] + k3 * b.x, k0 * P[1] + k1 * c1[1] + k2 * c2[1] + k3 * b.y, 0]); } spread(pts, 1, pts.length - 1, 20, 172); strip('neck', pts);
      c.save(); c.translate(b.x - 1, b.y + 1); c.rotate(turn + .02); lit('ruff', turn); c.restore();
      body(); c.save(); c.translate(39, -24); c.rotate(-.1 + Math.sin(t * 9) * .025 + r.tail * .12); c.scale(1.08, 1.08); put('bib'); c.restore(); c.translate(-8, -62); c.rotate(r.wing); c.scale(1.12, 1.12); lit('wing', turn + r.wing * .6); c.restore();
      c.save(); c.translate(h.x, h.y); c.rotate(h.a); c.scale(hs, hs); lit(face, h.a); c.restore();
    }

    /* ---------- the ground ---------- */
    const part = f => (g, o) => { c = g; f(o || {}); };
    // the ends of a sprite with as many whole repeats between them as fit; the rest is taken up by a slight stretch
    function tile(leg, w) { const s = S['tile' + leg], n = clamp(Math.round((w - 10) / 23), 1, 10), real = n * 23 + 10, z = w / real, a = n >> 1, L = 5 + 23 * a, R = real - L, d = s.i.width / s.w; c.drawImage(s.i, 0, 0, (L - s.x) * d, s.i.height, s.x * z, s.y, (L - s.x) * z, s.h); c.drawImage(s.i, (240 - R - s.x) * d, 0, s.i.width - (240 - R - s.x) * d, s.i.height, L * z, s.y, (s.w - 240 + R + s.x) * z, s.h); }
    function loop(n, x, w, y, sy = 0, sh = null, dy = 0) { const s = S[n], P = s.w, d = s.i.width / P, h = sh == null ? s.h : sh; let u = ((x % P) + P) % P, q = 0; while (q < w - .01) { const m = Math.min(P - u, w - q); c.drawImage(s.i, u * d, sy * d, m * d, h * d, dy + q, y, m + 1.2 / k, h + 1.2 / k); q += m; u = 0; } }
    function word(str, x, y, size, col, edge = 0) { c.font = size + 'px Shrikhand, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (edge) { c.lineJoin = 'round'; c.lineWidth = edge; c.strokeStyle = '#3a1c40'; c.strokeText(str, x, y); } c.fillStyle = col; c.fillText(str, x, y); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; }
    // a board with its words painted on, kept until the size of the screen or the font changes
    const PAINTED = new Map();
    function signs(words, board = 'sign') {
      const key = board + words.join('|') + (document.fonts && document.fonts.check('20px Shrikhand')) + k.toFixed(3); let q = PAINTED.get(key); if (q) return q; if (PAINTED.size > 40) PAINTED.clear();
      const m = CUTS[board], w = m[3] / m[7], h = m[4] / m[7], d = Math.min(3, k * 1.25), x = make(w * d, h * d); x.drawImage(img[m[0]], m[1], m[2], m[3], m[4], 0, 0, x.canvas.width, x.canvas.height); x.setTransform(d, 0, 0, d, -m[5] * d, -m[6] * d); x.textAlign = 'center'; x.textBaseline = 'middle';
      const mid = board === 'sign' ? -134 : -36, room = board === 'sign' ? 192 : 296, max = board === 'sign' ? (words.length > 1 ? 34 : 40) : 46; let size = max; x.font = size + 'px Shrikhand, serif'; const long = Math.max(...words.map(t => x.measureText(t).width)); if (long > room) size *= room / long; x.font = size + 'px Shrikhand, serif';
      words.forEach((t, i) => { x.fillStyle = /^(Dots|Coral)/.test(t) ? '#d0230f' : /^(Stripes|Teal)/.test(t) ? '#01707a' : board === 'bann' ? '#c0260f' : '#3a1c40'; x.fillText(t, 0, mid + (i - (words.length - 1) / 2) * 35 + 1); });
      PAINTED.set(key, q = { i: x.canvas, x: m[5], y: m[6], w, h }); return q;
    }
    // a shoe print painted on the road, in the leg's own pattern: faint until it is stepped on
    function decal(leg, on) {
      const w = 96, h = 40, d = Math.max(1, k), x = make(w * d, h * d); x.setTransform(d, 0, 0, d * .62, 48 * d, 20 * d); const p = new Path2D(); p.roundRect(-37, -14, 25, 28, 11); p.roundRect(-6, -17, 46, 34, 16);
      x.fillStyle = leg ? '#0a8b92' : '#e63a22'; x.fill(p); x.save(); x.clip(p); x.fillStyle = x.strokeStyle = '#ffeccb'; if (leg) { x.lineWidth = 4; for (let i = -5; i < 6; i++) { x.beginPath(); x.moveTo(i * 10 - 6, 20); x.lineTo(i * 10 + 6, -20); x.stroke(); } } else for (let i = -4; i < 5; i++) for (let j = -1; j < 2; j++) { x.beginPath(); x.arc(i * 10 + (j ? 5 : 0), j * 11, 2.7, 0, TAU); x.fill(); } x.restore(); x.lineWidth = 4; x.strokeStyle = '#ffeccb'; x.stroke(p);
      if (!on) { x.globalCompositeOperation = 'destination-in'; x.fillStyle = 'rgba(0,0,0,.72)'; x.fillRect(-60, -60, 120, 120); } return { i: x.canvas, x: -48, y: -20, w, h };
    }
    const GLOW = round(2, [[0, 'rgba(255,226,140,1)'], [.3, 'rgba(255,196,90,.5)'], [1, 'rgba(255,180,70,0)']]);
    const parts = Object.assign({}, {
      shoe: part(o => put('shoe' + (o.leg || 0))),
      tile: part(o => tile(o.leg, o.w)),
      stone: part(o => { const s = S.pier; c.drawImage(s.i, s.x * o.w / 100, s.y, s.w * o.w / 100, s.h); shade(3, 33, o.w - 6, 14, .6); tile(o.leg, o.w); }),
      river: part(o => { const { x = 0, w, t = 0 } = o, s = S.river, top = -s.y - 6; loop('river', x + t * 26, w, -6, top); loop('river', x, w, s.y, 0, 14); const d = o.deep || 900, G = S.bank, q = 34 / G.w * G.i.width; c.fillStyle = '#1a1348'; c.fillRect(0, 160, w, d); c.save(); c.translate(0, 192); c.scale(1, -1); c.drawImage(blueDown, 0, 0, w, 89); c.restore(); shadeX(4, 0, 26, 190, .6); shadeX(w - 4, 0, -26, 190, .6); c.fillStyle = '#1a1026'; c.fillRect(-10, G.y + G.h - 3, 22, d); c.fillRect(w - 12, G.y + G.h - 3, 22, d); c.drawImage(G.i, 0, 0, q, G.i.height, G.x, G.y, 34, G.h); c.drawImage(G.i, G.i.width - q, 0, q, G.i.height, w + G.x + G.w - 221 - 34, G.y, 34, G.h); }),
      puddle: part(o => { const s = S[o.w > 150 ? 'puddleW' : 'puddle'], z = o.w / (o.w > 150 ? 216 : 90); c.drawImage(s.i, s.x * z, s.y, s.w * z, s.h); }),
      gap: part(o => { const z = o.w / 221, s = S.gap, b = s.y + s.h; c.fillStyle = '#14081c'; c.fillRect(-4, b - 2, o.w + 8, Math.max(0, (o.deep || 300) - b + 40)); c.drawImage(s.i, s.x * z, s.y, s.w * z, s.h); }),
      bar: part(() => { soft(24, 26, 46, 11, .6); put('bar'); }),
      log: part(o => { const z = o.w / 84; c.save(); c.translate(0, Math.sin((o.t || 0) * 1.7) * 1.5); c.scale(z, 1); put('rlog'); c.restore(); }),
      saw: part(o => { const a = Math.atan2(-76 * (o.a || 0), o.w), m = o.w / 2; soft(m, 24, 78, 13, .6); put('pivot', m - 50, 0); c.save(); c.translate(m, -38); c.rotate(a); c.scale(o.w / 400, 1); put('plank', -200, 0); c.restore(); }),
      print: part(o => { const n = 'print' + (o.leg || 0) + (o.on ? 1 : 0), s = S[n] = S[n] || decal(o.leg || 0, o.on); c.drawImage(s.i, s.x, s.y + (o.leg ? -3 : 12), s.w, s.h); }),
      sign: part(o => { const s = signs(o.words || []); soft(6, 2, 74, 9, .5); c.drawImage(s.i, s.x, s.y, s.w, s.h); }),
      croc: part(o => {
        const z = o.w / 120, q = o.snap || 0, up = q && q < 4.5, t = o.t || 0, br = up ? 0 : Math.sin(t * 1.6); let a = br * .02; // breathing; once woken: wide open, shut, then a few more bites
        if (up) a = q < .09 ? q / .09 : q < .24 ? 1 - (q - .09) / .15 : q < 2.6 ? .5 * Math.abs(Math.sin((q - .24) * 6.5)) * Math.exp(-(q - .24) * .9) : 0;
        c.save(); c.scale(z, 1); soft(58, 26, 74, 15, .6); put('crocL'); c.save(); c.translate(50, -10.5); c.rotate(-a * (up ? .95 : 1)); c.translate(-50, 10.5); put(up ? 'crocU1' : 'crocU0'); if (!up) put('crocCap'); c.restore();
        if (up && q < 1.1) { c.save(); c.translate(24 - q * 90, -40 - q * 330 + q * q * 330); c.rotate(-q * 5); put('crocCap', -24, 40); c.restore(); } c.restore();
        if (!up) for (let i = 0; i < 3; i++) { const u = (t * .35 + i / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI); word('Z', o.w - 4 + u * 36, -30 - u * 78, 26 + u * 22, '#fff3d8', 5); } c.globalAlpha = 1;
      }),
      /* the audience: look -1 behind to 1 ahead, hit 0 to 1 when the bird falls */
      vulture: part(o => {
        if (!S.vult) return; const f = (o.look || 0) < 0 ? -1 : 1, u = o.score ? 1 : o.hit || 0; soft(4, 1, 34, 8, .5);
        if (u > .02) { c.save(); c.translate(-46, -88 + 70 * (1 - u)); c.rotate(-.12 + Math.sin((o.t || 0) * 3) * .02); put('card'); word(o.score || o.mark || '2', 0, -46, 38, '#3a1c40'); c.restore(); }
        c.save(); c.translate(9 * f + 3, -172 + (o.hit || 0) * 6 + Math.sin((o.t || 0) * 1.3) * 1.2); c.rotate((o.hit || 0) * .12 * f); c.scale(f, 1); put('vulth'); c.restore(); put('vult');
      }),
      meerkats: part(o => { if (!S.meerkats) return; const h = o.hit || 0, b = Math.sin((o.t || 0) * 2.2) * .008 - h * .03; soft(4, 2, 84, 11, .55); c.save(); if ((o.look || 0) > .15) c.scale(-1, 1); c.scale(1 - b * .5, 1 + b); put(h > .35 ? 'meerkats2' : 'meerkats'); c.restore(); }),
      warthog: part(o => { if (!S.warthog) return; const h = o.hit || 0; soft(0, 2, 82, 11, .55); put('warthog'); c.save(); c.translate(-10, -146 + h * 54 + Math.sin((o.t || 0) * .9) * 1); c.rotate(h * .1 - .03); put('paper'); c.restore(); }),
      giraffe: part(o => { if (!S.giraffe) return; const h = o.hit || 0, f = (o.look || 0) < 0 ? -1 : 1, t = o.t || 0; soft(0, 1, 78, 11, .55); put('giraffe'); c.save(); c.translate(73, -350); c.scale(f, 1); c.rotate(h * .2 + (h > .3 ? 0 : Math.sin(t * 5) * .018)); put('girh'); c.translate(h * 7, h * 11); c.rotate(h * .16); put('shades'); c.restore(); }),
      tortoise: part(o => { if (!S.tortoise) return; const h = clamp((o.hit || 0) * 2, 0, 1), w = Math.sin((o.t || 0) * 3) * 4; soft(2, 2, 62, 9, .55); put('torl', -22 - w, -3); put('torl', 32 + w, -3); c.save(); c.translate(48 - h * 24, -24 + h * 8); put('torh'); c.restore(); put('torl', -32 + w, 0); put('torl', 20 - w, 0); put('tortoise', 0, -4 + Math.abs(w) * .3); }),
      /* the finish */
      floor: part(o => { if (!S.ft0) return; for (let i = 0; i < 9; i++) { const n = (i + (o.beat || 0)) & 1 ? ['ft0', 'ft2', 'ft3'][(i >> 1) % 3] : 'ft1', s = S[n]; c.drawImage(s.i, i * 68 + s.x, s.y, s.w + .6, s.h); } }),
      banner: part(o => {
        if (!S.pole) return; const w = 640, b = o.beat || 0, p = S.pole; if (S.giraffe) { c.save(); c.translate(612, -20); parts.giraffe(c, { look: -1, t: b * .3 }); c.restore(); c.save(); c.translate(150, -20); parts.tortoise(c, { t: b }); c.restore(); }
        for (const x of [0, w]) c.drawImage(p.i, x + p.x, -470, p.w, 480); c.strokeStyle = '#2b1335'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -458); c.quadraticCurveTo(w / 2, -368, w, -458); c.stroke();
        for (let i = 1; i < 14; i++) { const u = i / 14, x = w * u, y = -458 + 180 * u * (1 - u) + 13, on = (i + b) & 1; if (on) { c.globalAlpha = .85; c.drawImage(GLOW, x - 30, y - 26, 60, 60); c.globalAlpha = 1; } put(i % 2 ? 'bulbA' : 'bulbB', x, y); }
        const s = signs(['Dance contest'], 'bann'); c.drawImage(s.i, w / 2 + s.x * 1.12, -468 + s.y * 1.12, s.w * 1.12, s.h * 1.12);
      }),
      ball: part(o => { if (!S.ball0) return; const t = o.t || 0; c.strokeStyle = '#2b1335'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -36); c.lineTo(0, -62); c.stroke(); c.globalAlpha = .5; c.drawImage(GLOW, -74, -74, 148, 148); c.globalAlpha = 1; put('ball' + (t * 7 | 0) % 3); for (let i = 0; i < 4; i++) { const a = i * 1.9 + (t * 1.3 | 0) * 2.1, q = Math.sin((t * 1.3 % 1) * Math.PI) * (7 + i * 2), x = Math.cos(a) * 24, y = Math.sin(a) * 24; c.fillStyle = '#fffbe8'; c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + q * .18, y - q * .18); c.lineTo(x + q, y); c.lineTo(x + q * .18, y + q * .18); c.lineTo(x, y + q); c.lineTo(x - q * .18, y + q * .18); c.lineTo(x - q, y); c.lineTo(x - q * .18, y - q * .18); c.fill(); } }),
      weed: part(o => { c.save(); c.rotate(o.t || 0); put('weed'); c.restore(); c.globalAlpha = .45; c.drawImage(DARK, -18, -12, 54, 50); c.globalAlpha = 1; }),
      step: part(o => {
        const { x = 0, w, h, rise = 0, last = 0, grand } = o, W = grand ? 'wallG' : 'wall', T = S[grand ? 'treadG' : 'tread'], P = S[W].h, y0 = -h + 26; // the wall: courses of stone counted up from the road
        for (let y = 33 - P; ; y -= P) { const top = Math.max(y, y0); loop(W, x, w, top, top - y, y + P - top); if (y <= y0) break; }
        shade(0, y0, w, 18, .75); if (rise > 0) shadeX(0, y0, 7, rise, .45); if (last > 0) shadeX(w, y0, -16, 33 - y0, .7);
        const n = Math.max(1, Math.round(w / 52.5)), u = w / n, d = T.i.width / T.w; for (let i = 0; i < n;) { const f = (Math.round(x / 52.5) + i) % 8, m = Math.min(8 - f, n - i); c.drawImage(T.i, f * 52.5 * d, 0, m * 52.5 * d, T.i.height, i * u, T.y - h, m * u + (i + m < n || !last ? 1.2 / k : 0), T.h); i += m; }
        if (rise > 0) shadeX(0, -h + rise - 17, -20, 44, .5);
        c.globalAlpha = .55; c.fillStyle = '#2a0e2c'; c.fillRect(0, 32, w, 3); c.globalAlpha = 1; for (let q = 30 + (x * 7 % 50); q < w - 10; q += 96) put('tuft', q, 40);
      })
    });

    /* ---------- everything behind the road ---------- */
    let g0; const W0 = () => g0.canvas.width;
    function slide(L, shift, y, to = 1e9) { // whole pixels only
      const W = W0(), H = g0.canvas.height; y += L.top; let o = Math.round(shift) % L.w; if (o < 0) o += L.w; const q = L.a ? L.a.height : 0;
      for (let x = -o; x < W; x += L.w) { const a = Math.max(0, -x), w = Math.min(L.w - a, W - Math.max(0, x)); if (w <= 0) continue; if (L.a && y + q > 0) g0.drawImage(L.a, a, 0, w, q, x + a, y, w, q); if (L.b) { const h = Math.min(L.b.height, Math.min(H, to) - y - q); if (h > 0) g0.drawImage(L.b, a, 0, w, h, x + a, y + q, w, h); } }
    }
    function sky(rays) {
      if (skies[rays]) return skies[rays]; const W = Math.round(V.W * V.dpr), base = V.ground * V.dpr, H = Math.min(Math.round(V.H * V.dpr), Math.ceil(base + 30 * k)), x = make(W, H, true), i = img.sky, hz = base - 72 * k, sc = Math.max(W / i.width, hz / (i.height * .86)), w = i.width * sc, h = i.height * sc, wide = V.W > V.H, left = clamp(W * (wide ? .66 : .6) - w * .6, W - w, 0), top = hz - h * .86; x.fillStyle = '#ffd9a0'; x.fillRect(0, 0, W, H); x.drawImage(i, left, top, w, h);
      if (rays) { const sx = left + w * .6, sy = top + h * .6, R = Math.hypot(W, H), n = 18, g = x.createRadialGradient(sx, sy, h * .09, sx, sy, R * .8); g.addColorStop(0, 'rgba(255,240,190,.5)'); g.addColorStop(1, 'rgba(255,240,190,.06)'); x.fillStyle = g; for (let j = 0; j < n; j++) { const a = (j + (rays === 2 ? .5 : 0)) / n * TAU, e = TAU / n * .22; x.beginPath(); x.moveTo(sx + Math.cos(a) * h * .085, sy + Math.sin(a) * h * .085); x.lineTo(sx + Math.cos(a - e) * R, sy + Math.sin(a - e) * R); x.lineTo(sx + Math.cos(a + e) * R, sy + Math.sin(a + e) * R); x.fill(); } }
      return skies[rays] = x.canvas;
    }
    function back(g, o) {
      g0 = g; const up = o.v.up * k, cam = o.v.cam * k, bob = o.bob * k, hy = Math.round(o.base - 86 * k + up * .3), my = Math.round(o.base - 52 * k + up * .36 - bob), s = sky(o.rays), cut = Math.min(s.height, my + Math.round(8 * k)); g.drawImage(s, 0, 0, s.width, cut, 0, 0, s.width, cut);
      slide(S.b_hills, cam * .1, hy, my + 8 * k); slide(S.b_mid, cam * .36, my, o.gy - Math.round(20 * k));
    }
    function road(g, o) { g0 = g; const r = S.b_road, y = o.gy; slide(S.b_back, o.v.cam * k + 90, y - Math.round(14 * k)); slide(r, o.v.cam * k, y); const b = y + r.top + r.h; if (b < o.H) { g.fillStyle = '#3a183e'; g.fillRect(0, b, o.W, o.H - b); } }
    function bit(g, p, u) {
      c = g; if (p.k === 'feather') { const q = (p.r * 97 | 0) % 5, s = S[q < 3 ? 'dark' + q : 'plume' + (q - 3)]; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(p.r * .3, p.r * .3); c.globalAlpha = clamp((1 - u) * 4, 0, 1); c.drawImage(s.i, -s.w / 2, -s.h / 2, s.w, s.h); c.restore(); }
      else if (p.k === 'dust') { const wet = p.col === F.INK.water || p.col === F.INK.waterL; if (wet) { const r = p.r * (1 - u * u); c.drawImage(drop(p.col), p.x - r, p.y - r, r * 2, r * 2); } else { const r = p.r * (1.5 + u * 2.2); c.globalAlpha = 1 - u; c.drawImage(puff(p.col === F.INK.mauve ? '#c79a86' : '#f3cfa0'), p.x - r, p.y - r, r * 2, r * 2); c.globalAlpha = 1; } }
      else { const q = p.r * (1 - u); c.fillStyle = p.col; c.beginPath(); c.moveTo(p.x, p.y - q); c.lineTo(p.x + q * .25, p.y - q * .25); c.lineTo(p.x + q, p.y); c.lineTo(p.x + q * .25, p.y + q * .25); c.lineTo(p.x, p.y + q); c.lineTo(p.x - q * .25, p.y + q * .25); c.lineTo(p.x - q, p.y); c.lineTo(p.x - q * .25, p.y - q * .25); c.fill(); }
    }
    const shadow = (g, x, y, rx, ry, a) => { c = g; soft(x + rx * .2, y, rx * 1.45, ry * 1.6, Math.min(1, a * 1.3)); };
    function arrived(sheet) { if (k) for (const n in CUTS) if (CUTS[n][0] === sheet) prepare(n); }
    // before the first resize (the pictures on the pads) draw straight from the sheet
    for (const n of ['shoe0', 'shoe1']) { const m = CUTS[n], x = make(m[3], m[4]); x.drawImage(img[m[0]], m[1], m[2], m[3], m[4], 0, 0, m[3], m[4]); S[n] = { i: x.canvas, x: m[5], y: m[6], w: m[3] / m[7], h: m[4] / m[7], d: m[7] }; }
    return { live: true, parts, resize, back, road, bird, shadow, bit, arrived, sprites: S };
  }
  root.FeetArt3D = { load, FILES };
})(window);
