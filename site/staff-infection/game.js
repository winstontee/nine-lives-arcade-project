/* Staff Infection: drawing, controls and screens. The rules are in sim.js. */
{
const Sim = StaffSim, $ = q => document.querySelector(q), cv = $('#cv'), c = cv.getContext('2d'), stage = $('#stage'), panel = $('#panel'), snd = StaffSound, A = ART, TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => v < a ? a : v > b ? b : v, pick = a => a[Math.random() * a.length | 0], esc = s => String(s).replace(/[<>&"]/g, m => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[m])), num = n => Number(n).toLocaleString('en');
let best = 0; try { best = +localStorage.getItem('staff-best') || 0; } catch (e) {}

/* ---- what people say ---- */
const GROAN = { grim: ['Hoooomework…', 'Show your wooork…', 'Page fooorty…'], pell: ['Peeens down…', 'Siiiit…', 'Essaaaays…'], lunch: ['Meeeatloaf…', 'Eat your greeens…'], sci: ['Hypothesiiiis…', 'Goggles onnn…'], coach: ['Laaaaaps…', 'Drop and give meeee…'], coun: ['Feeeelings…'], stern: ['Paaaasses…'], voss: ['Assemblyyyy…'] };
const WAKE = ['Is it Friday?', 'I gave you HOW much homework?', 'Where are my trousers from?', 'Who drank my coffee?', 'I dreamt I was at work.', 'Class dismissed. Me first.', 'Did I miss lunch?', 'Why am I sticky?', 'Tell no one about this.', 'Is there a meeting?', 'I need a holiday.', 'What year is it?'];
const WAKES = { lunch: ['Who made this meatloaf? …Me?', 'My soup!', ...WAKE], coach: ['Did we win?', 'Who blew my whistle?', ...WAKE], sci: ['So THAT is what it does.', 'It worked! Mostly.', ...WAKE], coun: ['And how did that make ME feel?'], stern: ['Do I… have a hall pass?'], voss: ['Nobody tells the school board.'] };
const BOSS = { coun: ['Ms. Meadows', 'Guidance counsellor', 'Her questions make you sleepy. Step through the gaps in the rings.'], stern: ['Vice Principal Stern', 'Vice principal', 'She deals detention slips. Go between them.'], voss: ['Principal Voss', 'Principal', 'She calls for staff, sends sound waves, then slams.'] };
const VOICE = { grim: 92, pell: 170, lunch: 135, sci: 118, coach: 78, coun: 150, stern: 128, voss: 105 };

/* ---- pictures ---- */
const IMG = {}; let loaded = 0; const files = [...Object.entries(A.sheet), ...Object.entries(A.bg).map(([k, v]) => ['bg-' + k, v[0]])];
const ready = Promise.all(files.map(([k, src]) => new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => { IMG[k] = i; loaded++; const b = $('#load i'); if (b) b.style.width = loaded / files.length * 100 + '%'; ok(); }; i.src = src; })));

/* ---- camera: the same lens the rooms were rendered with ---- */
const F = 1400, PT = 32 * Math.PI / 180, SN = Math.sin(PT), CS = Math.cos(PT), CH = 20 * SN, YC = 20 * CS;
const proj = (x, v, z) => { const y = YC + v, h = CH - (z || 0), d = y * CS + h * SN; return { x: 400 + F * x / d, y: 300 + F * (h * CS - y * SN) / d, k: F / d }; };
const unproj = (X, Y) => { const b = (Y - 300) / F, y = CH * (CS - b * SN) / (SN + b * CS), d = y * CS + CH * SN; return { x: (X - 400) / F * d, v: y - YC }; };
let W = 0, H = 0, D = 1, cam = { s: 1, x: 400, y: 250 }, shake = 0;
function size() { const r = stage.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
new ResizeObserver(size).observe(stage); size();
function look(dt) {
  const hall = G && (G.s.mode === 'lock' || G.s.mode === 'packed');
  if (hall) { const s = Math.max(Math.min(W / 540, H / 600), W / 1096); cam.s = s; cam.x = 400; cam.y = clamp(362, 62 + H / 2 / s, Math.max(62 + H / 2 / s, 664 - H / 2 / s)); return; }
  const tall = H > W * 1.05, fit = Math.min(W / 1046, H / 530), s = Math.max(fit, tall ? Math.min(1, H / 640) : .74), p = G ? proj(G.P.x, G.P.v, .5) : { x: 400, y: 260 }, hw = W / 2 / s, hh = H / 2 / s; cam.s = s;
  const tx = hw * 2 >= 1046 ? 400 : clamp(p.x, -120 + hw, 920 - hw), ty = tall ? 262 + (hh - 262) * .42 : hh * 2 >= 530 ? 248 : clamp(p.y, -14 + hh, 512 - hh), q = dt ? 1 - Math.exp(-dt * 6) : 1; cam.x += (tx - cam.x) * q; cam.y += (ty - cam.y) * q;
}
const toScene = (X, Y) => ({ x: (X - W / 2) / cam.s + cam.x, y: (Y - H / 2) / cam.s + cam.y });

/* ---- drawing helpers ---- */
function raw(n, x, y, m, o) { const q = A.s[n]; if (!q) return; const i = IMG[q[0]]; if (!i || !i.width) return; o = o || {}; const d = q[7], w = q[3] / d, h = q[4] / d; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.flip ? -m * (o.sx || 1) : m * (o.sx || 1), m * (o.sy || 1)); if (o.a != null) c.globalAlpha = o.a; c.drawImage(i, q[1], q[2], q[3], q[4], q[5], q[6], w, h); if (o.lit) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = o.lit; c.drawImage(i, q[1], q[2], q[3], q[4], q[5], q[6], w, h); } c.restore(); }
const at = (n, x, v, z, o) => { const p = proj(x, v, z); raw(n, p.x, p.y, p.k / 70 * ((o && o.sc) || 1), o); return p; };
function disc(x, v, r, fill, line, lw) { const p = proj(x, v), a = proj(x, v + r), b = proj(x, v - r); c.beginPath(); c.ellipse(p.x, (a.y + b.y) / 2, r * p.k, (b.y - a.y) / 2, 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 2; c.stroke(); } }
const shade = (x, v, r, a) => { const p = proj(x, v), g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(30,12,28,${a || .42})`); g.addColorStop(.55, `rgba(30,12,28,${(a || .42) * .6})`); g.addColorStop(1, 'rgba(30,12,28,0)'); c.save(); c.translate(p.x + r * p.k * .12, p.y - 1); c.scale(r * p.k * 1.25, r * p.k * .6); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore(); };
const font = (px, f) => `${f === 'hand' ? '' : ''}${px}px ${f === 'hand' ? '"Patrick Hand",cursive' : '"Lilita One",Impact,sans-serif'}`;
function word(t, x, y, px, col, line, f, al) { c.font = font(px, f); c.textAlign = al || 'center'; c.textBaseline = 'middle'; if (line) { c.lineJoin = 'round'; c.lineWidth = px * .24; c.strokeStyle = line; c.strokeText(t, x, y); } c.fillStyle = col; c.fillText(t, x, y); }
/* text never gets smaller than px on the real screen, however far the camera is */
const real = (px, min) => Math.max(px, (min || 14) / cam.s);
function bubble(t, x, y, o) { o = o || {}; const px = real(17, 15); c.font = font(px, 'hand'); const w = c.measureText(t).width + px * 1.1, h = px * 1.55, hw = W / 2 / cam.s; x = clamp(x, cam.x - hw + w / 2 + 4, cam.x + hw - w / 2 - 4); y = Math.max(y, cam.y - H / 2 / cam.s + h + 6); c.save(); c.globalAlpha = o.a == null ? 1 : o.a; c.beginPath(); c.moveTo(x - 5, y - 2); c.lineTo(x + 1, y + 7); c.lineTo(x + 8, y - 2); c.roundRect(x - w / 2, y - h, w, h, 8); c.fillStyle = o.bg || '#fff8e6'; c.strokeStyle = '#231a2e'; c.lineWidth = 2.6; c.stroke(); c.fill(); word(t, x, y - h / 2, px, o.fg || '#231a2e', 0, 'hand'); c.restore(); }

/* ---- bits that fly about ---- */
let bits = [], pops = [], says = [];
const puff = (x, y, n, col, sp, r) => { if (calm) n = Math.min(3, n); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = (.3 + Math.random()) * sp; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7 - sp * .4, r: r * (.6 + Math.random() * .8), t: 0, l: .4 + Math.random() * .4, col: Array.isArray(col) ? pick(col) : col }); } };
const pop = (t, x, y, col, px) => pops.push({ t, x, y, col: col || '#ffc53d', px: px || 22, a: 0 });
const say = (f, t, l, o) => { says = says.filter(q => q.f !== f); says.push(Object.assign({ f, t, l: l || 1.8, a: 0 }, o)); };
const CHALK = ['#ffffff', '#ffe9a8', '#ffd0dc'], FOAM = ['#b6ff9a', '#7dff6a', '#eaffdf'];

/* ---- one frame ---- */
let G = null, ui = 'load', T = 0, held = 0, full = true, demo = null, banner = null, splats = [], bend = 0;
function room() {
  const s = G.s, P = G.P, bg = A.bg[Sim.ROOMS[s.room].id], i = IMG['bg-' + Sim.ROOMS[s.room].id]; if (i) c.drawImage(i, bg[1][0], bg[1][1], bg[1][2] - bg[1][0], bg[1][3] - bg[1][1]);
  for (const u of s.pud) { const q = Math.min(1, u.t * 1.5, (u.max - u.t) * 6 + .2), r = u.r * (.6 + .4 * q); c.save(); c.globalAlpha = .82 * q; const C = { goo: ['#58b83c', '#8fe06a'], foam: ['#c9f5b8', '#f3ffec'], gravy: ['#6b3515', '#9b5a2c'], spill: ['#6b3515', '#a8622f'] }[u.k]; disc(u.x, u.v, r, C[0]); disc(u.x + r * .5, u.v - r * .55, r * .42, C[0]); disc(u.x - r * .62, u.v + r * .35, r * .4, C[0]); c.globalAlpha = .6 * q; disc(u.x - r * .2, u.v + r * .22, r * .45, C[1]); if (u.k === 'foam') for (let j = 0; j < 7; j++) disc(u.x + Math.cos(j * 2.4 + u.id) * r * .7, u.v + Math.sin(j * 2.4 + u.id) * r * .6, r * (.13 + .05 * Math.sin(T * 5 + j)), '#ffffff'); c.restore(); }
  for (const f of s.foes) {
    if (f.k === 'coach' && f.st === 'act') { const a = proj(f.x, f.v), b = proj(f.x + f.cx * 6, f.v + f.cv * 6); c.save(); c.globalAlpha = .35 + .3 * Math.sin(T * 24); c.strokeStyle = '#e5432d'; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.restore(); }
    if (f.st === 'act' && f.k === 'lunch') disc(f.tx, f.tv, .55, 'rgba(229,67,45,.28)', '#e5432d', 3);
    if (f.st === 'act' && f.k === 'coun') disc(f.x, f.v, .5 + .3 * Math.sin(T * 14), 'rgba(181,138,216,.45)');
  }
  for (const b of s.bad) { if (b.k === 'loaf') disc(b.vx, b.vv, .55, 'rgba(229,67,45,.32)', '#e5432d', 3); if (b.k === 'ring') { const g = TAU / b.gaps; c.save(); c.globalAlpha = Math.min(1, (b.life - b.t) * 2) * .9; for (let j = 0; j < b.gaps; j++) { const a0 = b.gap + j * g + .62, a1 = b.gap + (j + 1) * g; c.beginPath(); for (let q = 0; q <= 14; q++) { const a = a0 + (a1 - a0) * q / 14, p = proj(b.x + Math.cos(a) * b.rad, b.v + Math.sin(a) * b.rad, .12); q ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.lineCap = 'round'; c.lineWidth = 13; c.strokeStyle = '#8d62b4'; c.stroke(); c.lineWidth = 6; c.strokeStyle = '#e6ccff'; c.stroke(); } c.restore(); } }
  const L = [];
  for (const q of s.solid) L.push([q.v, () => { shade(q.x, q.v, q.w * .95, .3); at('furn/' + q.k, q.x, q.v); }]);
  for (const d of s.drops) L.push([d.v, () => { const z = .32 + .07 * Math.sin(T * 4 + d.id) + Math.max(0, .5 - d.t) * 3; disc(d.x, d.v, .42 + .04 * Math.sin(T * 6), 'rgba(255,197,61,.35)', '#ffc53d', 2.5); at('item/' + d.k, d.x, d.v, z, { sc: 1.5 }); }]);
  if (s.pet) { const q = s.pet; L.push([q.v, () => { shade(q.x, q.v, .3); at(`pet/${q.who}_${q.st}`, q.x, q.v, q.st === 'shock' ? Math.abs(Math.sin(T * 14)) * .12 : 0, { flip: q.x > 0 }); }]); }
  for (const f of s.foes) L.push([f.v, () => foe(f)]);
  if (s.mode !== 'fail') L.push([P.v, you]); else L.push([P.v, () => { shade(P.x, P.v, .3); at('you/hurt', P.x, P.v, 0, { flip: P.face < 0 }); }]);
  for (const o of s.shots) L.push([o.v, () => shot(o)]);
  for (const b of s.bad) if (b.k !== 'ring' && b.t >= 0) L.push([b.v, () => { if (b.k === 'loaf') { shade(b.x, b.v, .2, .3); at('item/loaf', b.x, b.v, b.z, { sc: 1.6, rot: b.t * 7 }); } else if (b.k === 'slip') { shade(b.x, b.v, .16, .3); const p = proj(b.x, b.v, .75); c.save(); c.translate(p.x, p.y); c.rotate(b.t * 9 + b.id); c.fillStyle = '#ff9db0'; c.strokeStyle = '#231a2e'; c.lineWidth = 2; c.beginPath(); c.rect(-8, -11, 16, 22); c.fill(); c.stroke(); c.fillStyle = '#b5405a'; c.fillRect(-5, -6, 10, 2); c.fillRect(-5, -1, 10, 2); c.fillRect(-5, 4, 6, 2); c.restore(); } else { const a = Math.atan2(b.vv, b.vx); c.save(); c.globalAlpha = Math.min(1, (b.life - b.t) * 3); c.beginPath(); for (let q = -6; q <= 6; q++) { const e = a + q * .16, p = proj(b.x + (Math.cos(e) - Math.cos(a)) * 1.1, b.v + (Math.sin(e) - Math.sin(a)) * 1.1, .7); q > -6 ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } c.lineCap = 'round'; c.lineWidth = 12; c.strokeStyle = '#231a2e'; c.stroke(); c.lineWidth = 7; c.strokeStyle = '#ffc53d'; c.stroke(); c.restore(); } }]);
  L.sort((a, b) => b[0] - a[0]); for (const q of L) q[1]();
  if (P.pulling && P.aimed) { const n = 4 + P.pull * 8; for (let i = 1; i <= n; i++) { const p = proj(P.x + P.ax * i * .5, P.v + P.av * i * .5, .7); c.fillStyle = '#231a2e'; c.beginPath(); c.arc(p.x, p.y, 5.2 - i * .18, 0, TAU); c.fill(); c.fillStyle = '#fff8e6'; c.beginPath(); c.arc(p.x, p.y, 3.4 - i * .14, 0, TAU); c.fill(); } }
  if (s.mode === 'room' && !s.clear) edges(s);
}
function foe(f) {
  const boss = f.boss ? 1.18 : 1, up = f.dv > .2 && f.st !== 'act', fl = f.dx < -.02; let n, o = { flip: fl, sc: boss }, z = 0;
  if (f.st === 'wake') { n = 'wake'; o.flip = f.x > 0; const q = Math.max(0, f.t); o.sy = 1 + .12 * Math.exp(-q * 5) * Math.sin(q * 26); o.sx = 2 - o.sy; if (f.t < 0) n = 'f0'; }
  else if (f.st === 'go') { n = 'go' + ((f.step | 0) & 1); o.flip = f.dx < 0; z = Math.abs(Math.sin(f.step * 1.57)) * .05; }
  else if (f.stun > 0 || (f.flash > .1 && Math.hypot(f.kx, f.kv) > 2.4)) { n = 'hit'; o.rot = Math.sin(T * 9 + f.id) * .05; }
  else if (f.st === 'act') { n = 'act'; o.sy = 1 + .05 * Math.min(1, f.t / f.wind); } else n = (up ? 'b' : 'f') + ((f.step | 0) & 3);
  if (f.flash > 0 && !calm) o.lit = f.flash * 2.6;
  shade(f.x, f.v, .36 * boss); if (f.v > 3.7) o.a = clamp((4.9 - f.v) * 1.6, 0, 1); const p = at(f.k + '/' + n, f.x, f.v, z, o), m = p.k / 70;
  if (G.live(f)) { c.fillStyle = '#fffdf4'; for (const w of f.wads) { const q = p.k * boss; c.beginPath(); c.arc(p.x + w[0] * q, p.y - w[1] * q * .85, 3.4 * m, 0, TAU); c.fill(); }
    if (f.hp < f.max && !f.boss) { const w = 40, x = p.x - w / 2, y = p.y - 1.93 * .86 * p.k; c.fillStyle = '#231a2e'; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, 9, 4); c.fill(); c.fillStyle = '#ffc53d'; c.fillRect(x, y, w * (1 - f.hp / f.max), 5); }
    if (f.stun > 0) for (let i = 0; i < 3; i++) { const a = T * 5 + i * 2.1; raw('item/star', p.x + Math.cos(a) * 24, p.y - 1.75 * .86 * p.k * boss + Math.sin(a) * 7, .5); } }
}
function you() {
  const P = G.P, s = G.s; let n, o = { flip: P.face < 0 }; const up = P.up ? 'b' : 'f'; if (s.clear) { n = 'win'; o.flip = false; } else if (P.hurt > 0) n = 'hurt'; else if (P.pulling) n = 'a' + up + (P.run > .4 ? (P.step | 0) & 3 : 0); else if (P.run > .4) n = up + ((P.step | 0) % 6); else n = 'i' + up;
  if (P.inv > 0 && !s.clear && !(P.hurt > 0) && s.t > 1.3) o.a = .55 + .45 * Math.sin(T * 30); if (P.slip > 0) o.rot = Math.sin(T * 22) * .2; shade(P.x, P.v, .3); disc(P.x, P.v, .36, null, 'rgba(255,248,230,.8)', 2.5); const p = at('you/' + n, P.x, P.v, s.clear ? Math.abs(Math.sin(T * 7)) * .18 : 0, o);
  if (P.calm > 0) { word('z', p.x + 14 + Math.sin(T * 3) * 4, p.y - 104, 22, '#e6ccff', '#231a2e'); word('z', p.x + 27, p.y - 121 + Math.sin(T * 3) * 4, 16, '#e6ccff', '#231a2e'); }
  if (P.pulling) { c.beginPath(); c.arc(p.x, p.y - 118, 9, 0, TAU); c.fillStyle = '#231a2e'; c.fill(); c.beginPath(); c.moveTo(p.x, p.y - 118); c.arc(p.x, p.y - 118, 7, -TAU / 4, -TAU / 4 + TAU * P.pull); c.fillStyle = P.pull >= 1 ? '#ffc53d' : '#fff8e6'; c.fill(); }
}
function shot(o) { if (o.k === 'spit') { const p = proj(o.x, o.v, .85); c.fillStyle = '#231a2e'; c.beginPath(); c.arc(p.x, p.y, 5.6, 0, TAU); c.fill(); c.fillStyle = '#fffdf4'; c.beginPath(); c.arc(p.x, p.y, 4, 0, TAU); c.fill(); return; } if (o.k === 'band') { const p = proj(o.x, o.v, .85); c.save(); c.translate(p.x, p.y); c.rotate(o.t * 22); c.strokeStyle = '#231a2e'; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 0, 11, 5.5, 0, 0, TAU); c.stroke(); c.strokeStyle = '#e5432d'; c.lineWidth = 3.2; c.stroke(); c.restore(); return; } shade(o.x, o.v, .2, .35); at('item/' + o.k, o.x, o.v, .7 + (Sim.GEAR[o.k].bounce ? Math.abs(Math.sin(o.t * 9)) * .3 : .25 * Math.sin(Math.min(1, o.t / o.life) * 3.1)), { sc: 1.6, rot: o.t * 13 * (o.vx < 0 ? -1 : 1) }); }
function edges(s) { const l = cam.x - W / 2 / cam.s, r = cam.x + W / 2 / cam.s; for (const f of s.foes) { if (!G.live(f)) continue; const p = proj(f.x, f.v, .8), side = p.x < l ? -1 : p.x > r ? 1 : 0; if (!side) continue; const x = side < 0 ? l + 12 : r - 12, m = 9 + Math.max(0, 6 - Math.abs(p.x - x) / 30); c.fillStyle = '#84d860'; c.strokeStyle = '#231a2e'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + side * m * .8, p.y); c.lineTo(x - side * m * .6, p.y - m); c.lineTo(x - side * m * .6, p.y + m); c.closePath(); c.stroke(); c.fill(); } }

/* ---- the locked door ---- */
let cross = { x: 400, y: 300, show: false };
function hall() {
  const s = G.s, L = s.lock, b = A.bg.hall, i = IMG['bg-hall']; if (i) c.drawImage(i, b[1][0], b[1][1], b[1][2] - b[1][0], b[1][3] - b[1][1]);
  word(Sim.ROOMS[s.room].door, 400, 401, 22, '#fff6e6'); if (L.open) { c.fillStyle = `rgba(20,12,30,${Math.min(.92, L.over * 2)})`; const w = 73 * Math.min(1, L.over * 2.2); c.fillRect(400 - w, 434, w * 2, 160); }
  for (const q of splats) { c.fillStyle = 'rgba(255,253,244,.92)'; for (let j = 0; j < 6; j++) { c.beginPath(); c.arc(q.x + Math.cos(j * 1.05 + q.a) * 5, q.y + Math.sin(j * 1.05 + q.a) * 5, 2 + (j % 3), 0, TAU); c.fill(); } c.beginPath(); c.arc(q.x, q.y, 5, 0, TAU); c.fill(); }
  c.save(); c.beginPath(); c.rect(-150, 40, 1100, 409); c.clip(); const p = L.pet; if (p.st !== 'hide') { const u = p.st === 'ow' ? Math.min(1, p.t * 2) : Math.min(1, (1.7 - p.t) * 6, p.t * 6); raw(`pet/${p.who}_${p.st === 'ow' ? 'shock' : 'tell'}`, p.x, 552 - u * 48, 1.12, { flip: p.x > 400 }); }
  for (const q of L.list) if (q.m === 'pop') target(q); c.restore(); for (const q of L.list) if (q.m !== 'pop') target(q);
  if (!L.open) { const w = L.jolt > 0 ? Math.sin(T * 60) * L.jolt * 14 : 0; raw('item/lock', 400 + w, 519, 1.55, { rot: w * .03 }); word(L.hp + (L.hp > 1 ? ' hits' : ' hit'), 400, 570, real(15, 14), '#fff6e6', '#231a2e'); }
  for (const b of L.balls) { const u = Math.min(1, b.t / .16), x = b.x0 + (b.x - b.x0) * u, y = b.y0 + (b.y - b.y0) * u - Math.sin(u * 3.1) * 26, r = 13 - 8 * u; c.fillStyle = '#231a2e'; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.fill(); c.fillStyle = '#fffdf4'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  raw('you/ib', 262, 700, 2.3); c.fillStyle = '#231a2e'; c.fillRect(-400, 664, 1600, 600); const top = cam.y - H / 2 / cam.s, u = L.left / Sim.RT.time; c.fillStyle = '#231a2e'; c.beginPath(); c.roundRect(280, top + 12, 240, 22, 11); c.fill(); c.fillStyle = L.left < 4 ? '#e5432d' : '#ffc53d'; c.beginPath(); c.roundRect(284, top + 16, Math.max(8, 232 * Math.min(1, u)), 14, 7); c.fill(); word(Math.ceil(L.left), 400, top + 24, 19, '#fff8e6', '#231a2e');
  if (cross.show) { const l = [['#231a2e', 6], ['#fff8e6', 2.6]]; for (const [k, w] of l) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.arc(cross.x, cross.y, 14, 0, TAU); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(cross.x + a * 9, cross.y + b * 9); c.lineTo(cross.x + a * 21, cross.y + b * 21); } c.stroke(); } }
}
function target(q) {
  if (q.hit && q.fall > .9) return; const f = q.hit ? q.fall : 0, y = q.y + f * f * 900; if (q.m === 'swing' && !q.hit) { c.strokeStyle = '#5a3a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(q.x0, 40); c.lineTo(q.x, q.y - 25); c.stroke(); } if (q.m === 'slide' && !q.hit) { c.strokeStyle = '#5a3a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(q.x, 40); c.lineTo(q.x, q.y - 25); c.stroke(); } if (q.m === 'pop' && !q.hit) { c.fillStyle = '#a8652f'; c.fillRect(q.x - 3, y, 6, 90); }
  if (!q.hit) { raw('item/target', q.x, y, 1.3); raw('item/' + q.g, q.x, y, 1.9); const t = (Sim.PERK[q.g] || Sim.GEAR[q.g]).n + (q.n > 1 ? ' ×' + q.n : ''); word(t, q.x, y + 50, real(16, 14), '#fff8e6', '#231a2e'); } else { raw('item/target', q.x, y, 1.3, { rot: f * 6, a: 1 - f }); }
}

/* ---- what just happened ---- */
function events(ev) {
  for (const e of ev) {
    const f = e.f, p = f && proj(f.x, f.v, 1);
    switch (e.k) {
      case 'spit': snd.play('spit'); break; case 'pull': snd.play('pull'); break; case 'fling': snd.play('fling', e.w); bag(); break;
      case 'spawn': if (Math.random() < .3) snd.groan(VOICE[f.k] * (.9 + Math.random() * .2)); if (Math.random() < .35 || f.boss) say(f, pick(GROAN[f.k]), 2.2, { g: 1 }); break;
      case 'hit': snd.play('hit', e.dmg); puff(p.x, p.y, e.by === 'spit' ? 3 : 8, '#fffdf4', e.by === 'spit' ? 60 : 130, 3); if (e.dmg > 4) shake = Math.max(shake, 5); break;
      case 'wake': snd.play('wake', e.chain); puff(p.x, p.y, 14, ['#ffc53d', '#fff8e6', '#84d860'], 170, 4); say(f, pick(WAKES[f.k] || WAKE), f.boss ? 3 : 1.7); if (e.pts) pop('+' + e.pts + (e.chain > 1 && !f.boss ? '  ×' + e.chain : ''), p.x, p.y - 74, e.chain > 2 ? '#ff8a5c' : '#ffc53d', 20 + e.chain * 3); hud(); break;
      case 'wind': if (f.k === 'coach') snd.play('whistle'); else if (f.boss) { snd.groan(VOICE[f.k], true); say(f, f.k === 'coun' ? pick(['How does that make you FEEEEL?', 'Let us breeeathe…']) : f.k === 'stern' ? pick(['Detentionnnn!', 'Where is your paaass?']) : { call: 'ALL STAFF REPORT…', wave: 'ATTENTIOOON…', slam: 'SILEEENCE!' }[f.move], 1.2, { g: 1 }); } break;
      case 'act': if (f.k === 'coun') snd.play('calm'); else if (f.k === 'voss' && f.move === 'wave') snd.play('wave'); else if (f.k !== 'coach') snd.play('fling'); break;
      case 'slam': snd.play('slam'); shake = 11; break; case 'crash': snd.play('crash'); shake = 9; puff(p.x, p.y, 12, ['#fff8e6', '#ffc53d'], 160, 4); pop('Bonk!', p.x, p.y - 60, '#fff8e6', 24); break;
      case 'blast': { const q = proj(e.x, e.v, .4); snd.play('blast'); shake = 7; puff(q.x, q.y, 34, e.kind === 'eraser' ? CHALK : FOAM, 230, 11); break; }
      case 'splat': { const q = proj(e.x, e.v); snd.play('splat'); puff(q.x, q.y, 12, ['#6b3515', '#a8622f'], 140, 4); break; }
      case 'bounce': snd.play('bounce'); break; case 'skid': snd.play('skid'); if (p) pop('Whoops', p.x, p.y - 60, '#fff8e6', 19); break; case 'calm': snd.play('calm'); break;
      case 'got': { const q = proj(e.x, e.v, .8); snd.play('got'); pop(e.g === 'apple' ? 'One slip gone' : Sim.GEAR[e.g].n, q.x, q.y - 26, '#fff8e6', 19); bag(); hud(); break; }
      case 'choose': bag(); break;
      case 'caught': snd.play('caught'); shake = 12; { const q = proj(G.P.x, G.P.v, 1.4); pop('Detention slip!', q.x, q.y - 14, '#ff9db0', 24); } hud(); break;
      case 'tell': snd.play('tell'); say(G.s.pet, pick(['OVER HERE, SIR!', 'They are out of their SEAT!', 'I am TELLING!']), 2.2); break;
      case 'pet': snd.play('shriek'); { const q = proj(e.x, e.v, 1); puff(q.x, q.y, 12, '#fffdf4', 150, 4); say(G.s.pet, pick(['Not ME! I did my homework!', 'Extra homework? For ME?', 'I am on YOUR side!']), 3); if (e.pts) pop('+' + e.pts + ' Backfired!', q.x, q.y - 80, '#ffc53d', 24); } hud(); break;
      case 'clear': snd.play('bell'); show(e.pts ? 'Room clear' : 'Room clear', e.pts ? '+300 for no detention slips' : 'Everyone is awake', 2.3); hud(); break;
      case 'boss': { const b = BOSS[f.k]; snd.groan(VOICE[f.k] * .8, true); show(b[0], b[2], 3.4); snd.music(true, true); bossbar(); break; }
      case 'won': snd.play('win'); snd.music(false); shake = 10; show('School’s out', 'Everyone is awake', 4); break; case 'fail': snd.play('fail'); snd.music(false); setTimeout(failed, 900); break;
      case 'lock': splats = []; held = 2.4; cross.x = 400; cross.y = 330; show('Locked', 'Every target you hit goes in your bag', 2.3); hud(); bag(); break;
      case 'target': snd.play('got'); snd.play('hit', 5); puff(e.x, e.y, 14, ['#ffc53d', '#e5432d', '#fff8e6'], 180, 4); pop('+150', e.x, e.y - 30, '#ffc53d', 24); hud(); bag(); break;
      case 'ow': snd.play('shriek'); pop('Ow! +2 seconds', e.x, 372, '#fff8e6', 22); break; case 'lockhit': snd.play('lock'); G.s.lock.jolt = 1; puff(400, 519, 5, '#ffc53d', 90, 3); break; case 'unlock': snd.play('open'); pop('+' + e.pts, 400, 470, '#ffc53d', 26); hud(); break; case 'timeup': snd.play('open'); break;
      case 'wallhit': snd.play('hit', 1); splats.push({ x: e.x, y: e.y, a: Math.random() * 6 }); if (splats.length > 30) splats.shift(); break; case 'packed': packed(); break;
    }
  }
}
function show(t, sub, l) { banner = { t, sub, l, a: 0 }; }
let gt = 2;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - (frame.p || now)) / 1000); frame.p = now; if (ui === 'pause' || document.hidden) return; T += dt;
  if (ui === 'play' && G) { keys(); if (held > 0) held -= dt; else events(G.step(dt)); const s = G.s; if (s.mode === 'won' && ui === 'play') won(); if (s.lock && s.lock.jolt) s.lock.jolt = Math.max(0, s.lock.jolt - dt * 4); if (s.boss || bossOn) bossbar(); gt -= dt; if (gt < 0 && s.mode === 'room' && says.length < 2) { gt = 1.6 + Math.random() * 2; const f = pick(s.foes.filter(f => G.live(f) && f.st === 'walk') || []); if (f) { say(f, pick(GROAN[f.k]), 1.9, { g: 1 }); if (Math.random() < .5) snd.groan(VOICE[f.k]); } } }
  else if (demo) for (const f of G.s.foes) f.step += dt * 2;
  look(dt); shake *= Math.exp(-dt * 9); const sx = calm ? 0 : (Math.random() - .5) * shake, sy = calm ? 0 : (Math.random() - .5) * shake;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#231a2e'; c.fillRect(0, 0, cv.width, cv.height); if (!G || ui === 'load') return; const k = cam.s * D; c.setTransform(k, 0, 0, k, cv.width / 2 - (cam.x + sx) * k, cv.height / 2 - (cam.y + sy) * k); c.imageSmoothingQuality = 'high';
  if (G.s.mode === 'lock' || G.s.mode === 'packed') hall(); else room();
  for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; b.vx *= 1 - dt * 2; c.globalAlpha = Math.max(0, 1 - b.t / b.l); c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); } c.globalAlpha = 1; bits = bits.filter(b => b.t < b.l);
  for (const q of says) { q.a += dt; if (q.f.gone) q.a = 99; const p = proj(q.f.x, q.f.v, q.f.k ? (q.f.boss ? 2.2 : 1.92) : 1.5); if (q.a < q.l) bubble(q.t, p.x, p.y, { a: Math.min(1, q.a * 8, (q.l - q.a) * 5), bg: q.g ? '#d6f2b8' : '#fff8e6' }); } says = says.filter(q => q.a < q.l);
  for (const q of pops) { q.a += dt; c.globalAlpha = Math.min(1, (1.1 - q.a) * 4); const w = real(q.px, 15), hw = W / 2 / cam.s; c.font = font(w); const m = c.measureText(q.t).width / 2 + 6; word(q.t, clamp(q.x, cam.x - hw + m, cam.x + hw - m), q.y - q.a * 34, w * Math.min(1, .5 + q.a * 5), q.col, '#231a2e'); } c.globalAlpha = 1; pops = pops.filter(q => q.a < 1.1);
  c.setTransform(D, 0, 0, D, 0, 0);
  if (banner) { banner.a += dt; const q = banner, a = Math.min(1, q.a * 6, (q.l - q.a) * 4); if (q.a >= q.l) banner = null; else { c.globalAlpha = a; const px = clamp(W * .1, 38, 76), y = H * (H > W ? .3 : .34), f = Math.min(1, W * .92 / (c.font = font(px), c.measureText(q.t).width)); word(q.t, W / 2, y, px * f, '#fff8e6', '#231a2e'); const sp = clamp(W * .03, 18, 26); c.font = font(sp); const words = q.sub.split(' '), rows = ['']; for (const w of words) { const n = rows.length - 1; if (c.measureText(rows[n] + ' ' + w).width > W * .9) rows.push(w); else rows[n] = (rows[n] + ' ' + w).trim(); } rows.forEach((r, i) => word(r, W / 2, y + px * .78 + i * sp * 1.25, sp, '#ffc53d', '#231a2e')); c.globalAlpha = 1; } }
  if (hint.l > 0 && ui === 'play' && G.s.mode === 'room' && !banner) { hint.l -= dt; const t = hint.t, px = clamp(W * .022, 16, 20); c.font = font(px, 'hand'); const rows = W < 700 ? t : [t.join(' ')], w = Math.max(...rows.map(r => c.measureText(r).width)) + 28, h = rows.length * px * 1.4 + 14, y = touch ? 68 : 12; c.globalAlpha = Math.min(1, hint.l * 2); c.fillStyle = '#231a2e'; c.beginPath(); c.roundRect(W / 2 - w / 2, y, w, h, 12); c.fill(); rows.forEach((r, i) => word(r, W / 2, y + 7 + px * .72 + i * px * 1.4, px, '#fff8e6', 0, 'hand')); c.globalAlpha = 1; }
  sticks();
}

/* ---- controls ---- */
let touch = matchMedia('(pointer: coarse)').matches, K = {}, stick = null, sling = null, mouse = false; const hint = { l: 0, t: [] };
function keys() {
  const s = G.s, x = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0), y = (K.ArrowUp || K.KeyW ? 1 : 0) - (K.ArrowDown || K.KeyS ? 1 : 0);
  if (s.mode === 'lock') { if (x || y) { cross.show = true; cross.x = clamp(cross.x + x * 6.4, 130, 670); cross.y = clamp(cross.y - y * 6.4, 80, 600); } return; }
  if (stick) G.move(stick.dx, stick.dy); else G.move(x, y);
  if ((sling || mouse || K.Space) && !G.P.pulling) G.pull(); // still holding after being caught: start pulling again as soon as you can
}
function sticks() {
  if (!touch || ui !== 'play' || !G || G.s.mode !== 'room') return; const ring = (x, y, r, a, l) => { c.globalAlpha = a; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#231a2e'; c.fill(); c.lineWidth = 3; c.strokeStyle = l; c.stroke(); };
  const home = [W * .22, H - Math.min(110, H * .2)], pull = [W * .78, H - Math.min(110, H * .2)];
  if (stick) { ring(stick.x, stick.y, 46, .4, '#fff8e6'); ring(stick.x + stick.dx * 38, stick.y - stick.dy * 38, 22, .9, '#fff8e6'); } else ring(home[0], home[1], 46, .34, '#fff8e6');
  if (sling) { ring(sling.x, sling.y, 14, .5, '#ffc53d'); c.globalAlpha = 1; c.strokeStyle = '#231a2e'; c.lineWidth = 9; c.beginPath(); c.moveTo(sling.x, sling.y); c.lineTo(sling.cx, sling.cy); c.stroke(); c.strokeStyle = '#e5432d'; c.lineWidth = 5; c.stroke(); ring(sling.cx, sling.cy, 24, .9, '#ffc53d'); } else ring(pull[0], pull[1], 46, .34, '#ffc53d'); c.globalAlpha = stick && sling ? 0 : .95;
  if (!stick) word('Move', home[0], home[1], 17, '#fff8e6'); if (!sling) word('Pull', pull[0], pull[1], 17, '#ffc53d'); c.globalAlpha = 1;
}
const spot = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function mouseAim(X, Y) { const q = toScene(X, Y), g = unproj(q.x, q.y + .7 * 60); G.aim(g.x - G.P.x, g.v - G.P.v); }
cv.addEventListener('pointerdown', e => {
  if (ui !== 'play' || !G) return; e.preventDefault(); snd.start(); const [X, Y] = spot(e); if (e.pointerType !== 'mouse') touch = true; else touch = false;
  if (G.s.mode === 'lock') { const q = toScene(X, Y); cross.show = !touch; cross.x = q.x; cross.y = q.y; if (held <= 0) G.shoot(q.x, q.y); return; } if (G.s.mode !== 'room') return; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  if (e.pointerType === 'mouse') { if (e.button) return; mouseAim(X, Y); G.pull(); mouse = true; sling = null; return; }
  if (X < W / 2 && !stick) stick = { id: e.pointerId, x: X, y: Y, dx: 0, dy: 0 }; else if (!sling) { sling = { id: e.pointerId, x: X, y: Y, cx: X, cy: Y }; G.aim(0, 0); G.pull(); }
});
cv.addEventListener('pointermove', e => {
  if (ui !== 'play' || !G) return; const [X, Y] = spot(e); if (G.s.mode === 'lock') { if (e.pointerType === 'mouse') { const q = toScene(X, Y); cross.show = true; cross.x = q.x; cross.y = q.y; } return; }
  if (e.pointerType === 'mouse') { if (!K.Space) mouseAim(X, Y); return; }
  if (stick && stick.id === e.pointerId) { let dx = X - stick.x, dy = Y - stick.y; const l = Math.hypot(dx, dy), m = 40; if (l > m * 1.6) { stick.x += dx / l * (l - m * 1.6); stick.y += dy / l * (l - m * 1.6); } const q = Math.max(m, l); stick.dx = l < 7 ? 0 : dx / q; stick.dy = l < 7 ? 0 : -dy / q; }
  if (sling && sling.id === e.pointerId) { sling.cx = X; sling.cy = Y; const dx = X - sling.x, dy = Y - sling.y; if (Math.hypot(dx, dy) > 14) G.aim(-dx, dy / .6); else G.aim(0, 0); }
});
const lift = e => { if (e.pointerType === 'mouse') mouse = false; if (stick && stick.id === e.pointerId) stick = null; if (sling && sling.id === e.pointerId) { sling = null; if (G && ui === 'play') G.let_go(); } else if (e.pointerType === 'mouse' && G && ui === 'play') G.let_go(); };
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.target.matches && e.target.matches('input')) return; if (e.code === 'KeyM' && !e.repeat) return sound(); if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (ui === 'play') pause(); else if (ui === 'pause') resume(); return; } if (ui !== 'play') { if (e.code === 'Enter' && !e.repeat && document.activeElement === document.body && !panel.hidden) { e.preventDefault(); const b = panel.querySelector('.go'); if (b) b.click(); } return; }
  if (/^(Arrow|Space)/.test(e.code)) { if (e.code === 'Space' && e.target.closest && e.target.closest('button')) e.target.blur(); e.preventDefault(); } if (e.repeat) return; K[e.code] = true; snd.start(); if (/^(Arrow|Key[WASD]|Space)/.test(e.code)) touch = false;
  if (e.code === 'Space') { if (G.s.mode === 'lock') { cross.show = true; if (held <= 0) G.shoot(cross.x, cross.y); } else { G.aim(0, 0); G.pull(); } } if (e.code === 'KeyQ' || e.code === 'KeyE') G.choose(1);
});
addEventListener('keyup', e => { K[e.code] = false; if (e.code === 'Space' && ui === 'play' && G) G.let_go(); });
addEventListener('blur', () => { K = {}; mouse = false; if (G) G.P.pulling = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (ui === 'play') pause(); snd.hush(true); } else snd.hush(false); });

/* ---- the bar, the bag and the panels ---- */
let bossOn = false;
function hud() { const s = G.s, on = ui !== 'title' && ui !== 'load'; for (const q of ['#where', '#slips', '#score']) $(q).hidden = !on; $('#home').hidden = on && ui === 'play'; $('#menu').hidden = ui !== 'play'; if (!on) return; const r = Sim.ROOMS[s.room], left = s.left + s.foes.filter(G.live).length; $('#where').textContent = s.mode === 'lock' || s.mode === 'packed' ? 'Locked door' : r.boss ? r.n : left ? `${left} still zombies` : r.n; $('#slips').querySelectorAll('i').forEach((e, i) => e.className = i < s.slips ? 'on' : ''); $('#slips').setAttribute('aria-label', `${s.slips} of 5 detention slips`); $('#score').textContent = num(s.score); }
function icon(n, px) { const q = A.s[n], src = A.sheet[q[0]], k = px / Math.max(q[3], q[4]), i = IMG[q[0]]; return `<span class="ic" style="width:${px}px;height:${px}px"><i style="width:${q[3] * k}px;height:${q[4] * k}px;background:url(${src}) ${-q[1] * k}px ${-q[2] * k}px/${i.width * k}px ${i.height * k}px"></i></span>`; }
function bag() { const el = $('#bag'), s = G.s; el.hidden = ui !== 'play' || s.mode !== 'room'; const L = s.bag.length ? s.bag : ['band']; el.innerHTML = L.map((k, i) => `<button class="slot${i ? '' : ' next'}" data-i="${i}" aria-label="${i ? 'Use next: ' : 'Next in the slingshot: '}${Sim.GEAR[k].n}">${k === 'band' ? '<span class="ic" style="width:38px;height:38px"><b class="rb"></b></span>' : icon('item/' + k, 38)}${i ? '' : `<em>${Sim.GEAR[k].n}</em>`}</button>`).join(''); }
$('#bag').addEventListener('click', e => { const b = e.target.closest('.slot'); if (b) { G.choose(+b.dataset.i); bag(); b.blur(); } });
function bossbar() { const b = G.s.boss, el = $('#boss'); bossOn = !!b && ui === 'play'; el.hidden = !bossOn; if (b) { $('#bossn').textContent = BOSS[b.k][0]; $('#bossb').style.width = Math.max(0, 100 * (1 - b.hp / b.max)) + '%'; } }
function open(html) { $('#home').hidden = false; $('#menu').hidden = true; panel.innerHTML = html; panel.hidden = false; $('#bag').hidden = true; $('#boss').hidden = true; size(); look(0); panel.scrollTop = 0; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); }
function play() { ui = 'play'; panel.hidden = true; hud(); size(); look(0); bag(); K = {}; stick = sling = null; mouse = false; }
const KEYHELP = '<p class="note keys">Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrows. Hold the mouse button to pull back the slingshot and let go to fling. Without a mouse, hold <kbd>Space</kbd>: it picks the nearest teacher.</p><p class="note taps">Left thumb moves. Right thumb pulls back the slingshot: drag away from your target and let go.</p>';
const PLACES = ['Classroom', 'Cafeteria', 'Science lab', 'Gym', 'Principal’s office'];
function title() {
  ui = 'title'; $('#load').hidden = true; demo = 1; G = Sim.create({ seed: 4 }); const s = G.s; s.ev = []; s.t = 9; G.P.x = .15; G.P.v = -.35; G.P.inv = 0; G.P.pulling = true; G.P.pull = .9; G.P.ax = .8; G.P.av = .6; G.P.up = 0; const add = (k, x, v, dx, o) => s.foes.push(Object.assign({ id: s.foes.length, k, x, v, hp: 5, max: 5, st: 'walk', t: 0, dx, dv: -1, kx: 0, kv: 0, step: x * 2 + 20, wads: [], stun: 0, flash: 0 }, o)); add('grim', -3.7, -.2, 1, { hp: 3, wads: [[0, 1.4], [.08, 1.1], [-.07, .9]] }); add('lunch', 3.5, .1, -1); add('sci', -1.7, 2.3, 1); add('coach', 2.0, 2.4, -1); add('pell', -4.6, 2.6, 1); add('voss', 4.4, 2.5, -1, { boss: 1 }); G.P.pulling = false; hud(); snd.music(false); bits = []; pops = []; says = []; banner = null;
  open(`<div><h1>Staff Infection</h1><p>The teachers have turned into zombies. Their groans are mostly about homework. Fight your way to the principal's office and wake everybody up.</p>${KEYHELP}<div class="row"><button class="btn go" data-a="start">Play</button></div><p class="pick" id="pickl">Or start in one room</p><div class="rooms" role="group" aria-labelledby="pickl">${PLACES.map((n, i) => `<button class="btn" data-a="room" data-r="${i}">${n}</button>`).join('')}</div><p class="note">You get the gear for that room. Only a full game from the classroom counts for the leaderboard.</p>${best ? `<p class="note" style="margin-top:10px">Your best: ${num(best)}</p>` : ''}</div>`);
}
function begin(roomN) { demo = null; bits = []; pops = []; says = []; full = !roomN; G = Sim.create({ seed: (Math.random() * 1e9) | 0, room: roomN || 0, geared: true }); G.s.ev = []; play(); entered(); }
function entered() { const s = G.s, r = Sim.ROOMS[s.room]; says = []; bits = []; held = .5; snd.music(true, false); show(r.n, r.boss ? 'Wake the counsellor, the vice principal and the principal' : `Wake ${r.total} teachers`, 2.2); hud(); bag(); hint.l = s.room === 0 ? 11 : 0; hint.t = touch ? ['Spitballs fire by themselves.', 'Pull back on the right, let go to fling.'] : ['Spitballs fire by themselves.', 'Hold the mouse button to pull the slingshot, let go to fling.']; if (s.room === 1 && s.pet) { hint.l = 9; hint.t = [`${s.pet.who === 'percy' ? 'Percy' : 'Prudence'} is telling on you.`, 'Hit them with the slingshot and it backfires.']; } }
function packed() {
  const L = G.s.lock, n = Sim.ROOMS[G.s.room + 1]; ui = 'packed'; snd.music(false); $('#bag').hidden = true;
  const li = L.got.map(([k, q]) => { const d = Sim.PERK[k] || Sim.GEAR[k]; return `<li>${icon('item/' + k, 46)}<span><b>${d.n}${Sim.GEAR[k] && q > 1 ? ' ×' + q : ''}</b> ${d.tip}</span></li>`; }).join('');
  open(`<div><h2>${L.got.length ? 'Look what you packed' : 'Empty-handed'}</h2>${L.got.length ? `<ul class="gear">${li}</ul>` : '<p>You missed the lot, but the door gave up anyway. You still have your spitballs and your slingshot.</p>'}<div class="row"><button class="btn go" data-a="next">Into ${n.boss ? 'the principal’s office' : n.n.replace('The', 'the')}</button></div></div>`);
}
function failed() { ui = 'fail'; const s = G.s; open(`<div><h2>Detention</h2><p>Five slips. They sit you down and read you the whole textbook, slowly. You had ${num(s.score)} points and woke ${s.woken} of them.</p><div class="row"><button class="btn go" data-a="retry">Try this room again<small>Costs 300 points</small></button><button class="btn" data-a="title">${full ? 'Start over' : 'Pick another room'}</button></div></div>`); }
function won() {
  ui = 'won'; const s = G.s, g = s.score > 30000 ? 'A+' : s.score > 26000 ? 'A' : s.score > 22000 ? 'B' : s.score > 17000 ? 'C' : 'D', nb = full && s.score > best; if (nb) { best = s.score; try { localStorage.setItem('staff-best', best); } catch (e) {} }
  open(`<div><h2>You saved the school</h2><p>${s.woken} teachers are awake, sticky and very embarrassed. Principal Voss has cancelled homework until someone finds out what was in the meatloaf.</p><p><b>${num(s.score)} points. Grade: ${g}.</b> Best chain: ×${s.bestChain}. Backfires on the teacher's pet: ${s.petHits}. ${nb ? 'That is your best yet.' : best ? 'Your best: ' + num(best) + '.' : ''}${full ? '' : ' You started part way in, so this score is not saved.'}</p><div class="row"><button class="btn go" data-a="start">${full ? 'Play again' : 'Play the full game'}</button><button class="btn" data-a="title">${full ? 'Title' : 'Pick another room'}</button></div><div id="lb" hidden></div></div>`);
  if (window.Arcade && full) { const lb = $('#lb'); lb.hidden = false; Arcade.board(lb, { game: 'staff', title: 'Staff Infection', score: s.score }); }
}
function pause() { if (ui !== 'play') return; ui = 'pause'; stick = sling = null; G.move(0, 0); G.P.pulling = false; snd.music(false); open(`<div><h2>Paused</h2>${KEYHELP}<div class="row"><button class="btn go" data-a="resume">Keep going</button><button class="btn" data-a="title">Quit to title</button></div></div>`); requestAnimationFrame(() => { const p = ui; ui = 'held'; frame.p = performance.now(); ui = p; }); }
function resume() { play(); held = .6; snd.music(true, !!G.s.boss); }
function sound() { const on = snd.toggle(); $('#snd').textContent = on ? 'Sound on' : 'Sound off'; $('#snd').setAttribute('aria-pressed', on); }
$('#snd').onclick = sound; $('#snd').textContent = snd.on ? 'Sound on' : 'Sound off'; $('#snd').setAttribute('aria-pressed', snd.on); $('#menu').onclick = () => { if (ui === 'play') pause(); };
panel.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; snd.start(); snd.play('tick'); const a = b.dataset.a; if (a === 'start') begin(0); else if (a === 'room') begin(+b.dataset.r); else if (a === 'title') title(); else if (a === 'next') { G.next(); G.s.ev = []; play(); entered(); } else if (a === 'retry') { G.retry(); G.s.ev = []; play(); entered(); } else if (a === 'resume') resume(); });
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') document.body.classList.add('touch'); }, true); if (touch) document.body.classList.add('touch');
requestAnimationFrame(frame);
Promise.all([ready, document.fonts ? Promise.all(['20px "Lilita One"', '20px "Patrick Hand"'].map(f => document.fonts.load(f).catch(() => 0))) : 0]).then(() => { if (Object.values(IMG).some(i => !i.width)) { $('#loadt').textContent = 'Some pictures did not load. Check your connection and reload the page.'; return; } title(); });
window.staffGame = { get G() { return G; }, get ui() { return ui; }, begin, proj, cam, toScreen: (x, v, z) => { const p = proj(x, v, z || 0), r = cv.getBoundingClientRect(); return [(p.x - cam.x) * cam.s + W / 2 + r.left, (p.y - cam.y) * cam.s + H / 2 + r.top]; }, hallScreen: (x, y) => { const r = cv.getBoundingClientRect(); return [(x - cam.x) * cam.s + W / 2 + r.left, (y - cam.y) * cam.s + H / 2 + r.top]; }, get held() { return held; }, hint };
}
