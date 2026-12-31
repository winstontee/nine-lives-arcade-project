/* Staff Infection: the rules, with no drawing in here. Room units are metres: x -6..6 across, v -4..4 deep (+ is far away). */
(function (root) {
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
const STEP = 1 / 60, X = 5.65, VN = -3.75, VF = 3.45, DOORS = [[-4.15, 4.3], [4.15, 4.3]], SLIPS = 5, BAG = 6;

/* hp = spitballs to wake them. Points are for the first in a chain; a chain of quick wake-ups is worth up to four times as much. */
const STAFF = {
  grim:  { hp: 6,  sp: .74, pts: 50 }, pell: { hp: 4, sp: 1.02, pts: 50 },
  lunch: { hp: 8,  sp: .66, pts: 80 }, sci:  { hp: 7, sp: .97,  pts: 80 }, coach: { hp: 10, sp: .80, pts: 100 },
  coun:  { hp: 64, sp: .62, pts: 600, boss: 1 }, stern: { hp: 84, sp: .92, pts: 800, boss: 1 }, voss: { hp: 130, sp: .74, pts: 1200, boss: 1 }
};
/* dmg = how many spitballs' worth of waking up */
const GEAR = {
  band:    { n: 'Rubber band', dmg: 2.4, kb: .9 },
  eraser:  { n: 'Chalk eraser', dmg: 2, kb: .3, blast: 1.45, stun: 1.8, tip: 'Bursts into a cloud. Everyone in it stops to cough.' },
  book:    { n: 'Maths book', dmg: 7, kb: 2, tip: 'Heavy. Knocks one teacher flying.' },
  tray:    { n: 'Lunch tray', dmg: 4, kb: .7, through: 1, back: 1, tip: 'Cuts through a queue, then comes back.' },
  loaf:    { n: 'Meatloaf', dmg: 2, kb: .3, puddle: 'gravy', tip: 'Leaves gravy. Teachers slip over in it.' },
  beaker:  { n: 'Foam beaker', dmg: 5, kb: 1.2, blast: 1.75, puddle: 'foam', tip: 'Foams up and slows everyone in it.' },
  dodge:   { n: 'Dodgeball', dmg: 3.5, kb: 1, bounce: 5, tip: 'Bounces from teacher to teacher.' },
  basket:  { n: 'Basketball', dmg: 9, kb: 2.6, bounce: 2, tip: 'The heaviest hit in the building.' },
  stapler: { n: 'Stapler', dmg: 7, kb: 0, stun: 2.6, tip: 'Pins their sleeves to the floor.' }
};
const PERK = {
  straw: { n: 'Double straw', tip: 'Two spitballs at a time.' }, bend: { n: 'Bendy straw', tip: 'Spitballs bounce to a second teacher.' },
  boots: { n: 'Rain boots', tip: 'Goo and gravy cannot slow you.' }, shoe: { n: 'Fast shoes', tip: 'You run a fifth faster.' },
  band:  { n: 'Thick rubber band', tip: 'Slingshot hits half as hard again and pulls faster.' }, wet: { n: 'Extra-wet spitballs', tip: 'Each one wakes them half as much again.' },
  apple: { n: 'Apple', tip: 'Takes away two detention slips.' }
};
/* solid furniture: x, v, half width, half depth */
const ROOMS = [
  { id: 'classroom', n: 'Detention', door: 'CAFETERIA', total: 17, cap: [4, 8], every: 1.5, mix: [['grim', 3], ['pell', 3]], drops: ['eraser', 'book', 'eraser'], pet: 0,
    solid: [['desk', -2.6, 1.0, .5, .3], ['desk2', 0, 1.0, .5, .3], ['desk', 2.6, 1.0, .5, .3], ['desk2', -1.3, -1.5, .5, .3], ['desk', 1.3, -1.5, .5, .3]] },
  { id: 'cafe', n: 'The cafeteria', door: 'SCIENCE LAB', total: 26, cap: [6, 11], every: 1.2, mix: [['grim', 3], ['pell', 3], ['lunch', 3]], drops: ['tray', 'loaf', 'tray', 'apple'], pet: 1,
    solid: [['table', -2.9, .9, 1.3, .62], ['table', 2.9, .9, 1.3, .62], ['table', 0, -1.55, 1.3, .62]] },
  { id: 'lab', n: 'The science lab', door: 'GYM', total: 32, cap: [8, 15], every: .95, mix: [['pell', 3], ['grim', 2], ['sci', 4]], drops: ['beaker', 'book', 'beaker', 'apple'], pet: 1,
    solid: [['bench', -2.5, .95, 1.15, .48], ['bench', 2.5, .95, 1.15, .48], ['bench', -2.5, -1.7, 1.15, .48], ['bench', 2.5, -1.7, 1.15, .48]] },
  { id: 'gym', n: 'The gym', door: 'PRINCIPAL', total: 34, cap: [8, 14], every: 1.0, mix: [['pell', 3], ['grim', 2], ['coach', 4], ['lunch', 1]], drops: ['dodge', 'basket', 'dodge', 'apple'], pet: 1,
    solid: [['vault', -3.0, -.3, .78, .34], ['cage', 3.0, .5, .55, .42]] },
  { id: 'office', n: "The principal's office", door: '', total: 0, cap: [0, 0], every: 9, mix: [['grim', 2], ['pell', 3], ['coach', 1], ['sci', 1]], drops: ['stapler', 'book', 'basket', 'apple', 'stapler'], pet: 0, boss: ['coun', 'stern', 'voss'],
    solid: [['big', 0, .9, 1.28, .55], ['file', -5.2, .6, .34, .34], ['file', 5.2, -1.2, .34, .34]] }
];
/* the locked doors between rooms: what each target gives you */
const LOCKS = [
  [['tray', 3], ['straw'], ['apple'], ['loaf', 2]],
  [['beaker', 3], ['boots'], ['bend'], ['apple']],
  [['dodge', 4], ['shoe'], ['band'], ['apple']],
  [['basket', 3], ['wet'], ['stapler', 3], ['apple']]
];
const RT = { time: 12, lock: 3, pts: 150, sec: 25, r: 34 };
const PTS = { room: 300, pet: 150, retry: 300, chain: 4, chainT: 2.6 };

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function create(opt) {
  opt = opt || {};
  const R = rng(opt.seed == null ? 1 : opt.seed), rnd = (a, b) => a + (b - a) * R(), pick = a => a[R() * a.length | 0];
  const s = { mode: 'room', room: opt.room || 0, t: 0, score: 0, slips: 0, bag: [], perks: {}, woken: 0, retries: 0, bestChain: 0, petHits: 0, start: null, acc: 0, foes: [], shots: [], bad: [], pud: [], drops: [], solid: [], ev: [] };
  const P = s.p = { x: 0, v: -2.4, vx: 0, vv: 0, ix: 0, iv: 0, face: 1, up: 0, pull: 0, pulling: false, ax: 0, av: 1, aimed: false, inv: 0, slow: 0, calm: 0, slip: 0, spit: 0, hurt: 0 };
  let uid = 0; const ev = (k, d) => s.ev.push(Object.assign({ k }, d));
  const spec = () => ROOMS[s.room];

  /* starting part way in: the gear you would have after hitting every target on the way */
  function stock(i) { for (let d = 0; d < i; d++) for (const [k, n] of LOCKS[d]) { if (k === 'apple') continue; if (PERK[k]) s.perks[k] = 1; else if (d === i - 1) give(k, n); } }

  function enter(i) {
    s.mode = 'room'; s.room = i; const r = spec(); s.t = 0; s.foes = []; s.shots = []; s.bad = []; s.pud = []; s.drops = []; s.solid = r.solid.map(q => ({ k: q[0], x: q[1], v: q[2], w: q[3], d: q[4] }));
    s.left = r.total; s.spawnT = 1.2; s.dropT = 2.5; s.clear = 0; s.chain = 0; s.chainT = 0; s.took = 0; s.hits = 0; s.bossN = 0; s.bossT = 1.4; s.boss = null; s.decoy = 0; s.called = 0;
    Object.assign(P, { x: 0, v: -2.9, vx: 0, vv: 0, pull: 0, pulling: false, inv: 1.2, slow: 0, calm: 0, slip: 0, spit: .5, hurt: 0, up: 1 });
    s.pet = r.pet ? { x: R() < .5 ? -5.2 : 5.2, v: -.2, st: 'ok', t: 4.5, who: R() < .5 ? 'percy' : 'prudence' } : null;
    s.start = { room: i, score: s.score, slips: s.slips, bag: s.bag.slice(), perks: Object.assign({}, s.perks), woken: s.woken };
    ev('enter', { room: i });
  }
  function retry() { const b = s.start; s.score = Math.max(0, b.score - PTS.retry); s.bag = b.bag.slice(); s.perks = Object.assign({}, b.perks); s.woken = b.woken; s.slips = Math.min(b.slips, 1); s.retries++; enter(b.room); }

  /* ---- moving around ---- */
  function push(o, r, slide) {
    for (const q of s.solid) {
      const nx = clamp(o.x, q.x - q.w, q.x + q.w), nv = clamp(o.v, q.v - q.d, q.v + q.d); let dx = o.x - nx, dv = o.v - nv, d = hyp(dx, dv);
      if (d >= r) continue; o.bump = q;
      if (d < 1e-6) { const px = q.w - Math.abs(o.x - q.x), pv = q.d - Math.abs(o.v - q.v); if (px < pv) o.x = q.x + Math.sign(o.x - q.x || 1) * (q.w + r); else o.v = q.v + Math.sign(o.v - q.v || 1) * (q.d + r); }
      else { o.x = nx + dx / d * r; o.v = nv + dv / d * r; }
    }
  }
  const blocked = (x, v, r) => s.solid.some(q => hyp(x - clamp(x, q.x - q.w, q.x + q.w), v - clamp(v, q.v - q.d, q.v + q.d)) < r);
  /* which way to step to get round the furniture: straight if clear, else along the side that is shorter */
  function steer(f, tx, tv) {
    const dx = tx - f.x, dv = tv - f.v, d = hyp(dx, dv) || 1, ux = dx / d, uv = dv / d, look = Math.min(d, 1.5);
    let hit = null; for (let i = 1; i <= 4 && !hit; i++) { const x = f.x + ux * look * i / 4, v = f.v + uv * look * i / 4; hit = s.solid.find(q => Math.abs(x - q.x) < q.w + .34 && Math.abs(v - q.v) < q.d + .34); }
    if (!hit) { f.side = 0; return [ux, uv]; }
    const side = Math.sign(-uv * (hit.x - f.x) + ux * (hit.v - f.v)) || 1; if (!f.side) f.side = -side; const a = Math.atan2(uv, ux) + f.side * 1.25; return [Math.cos(a), Math.sin(a)];
  }
  const live = f => f.st !== 'wake' && f.st !== 'go';
  const nearest = (x, v, max, not) => { let b = null, bd = max; for (const f of s.foes) { if (!live(f) || f.v > 4 || (not && not.includes(f.id))) continue; const d = hyp(f.x - x, f.v - v); if (d < bd) { bd = d; b = f; } } return b; };

  /* ---- the staff ---- */
  function foe(k, x, v, extra) {
    const d = STAFF[k], ramp = 1.12 + s.room * .07; const f = Object.assign({ id: ++uid, k, x, v, hp: d.hp, max: d.hp, sp: d.sp * ramp * (d.boss ? 1 : rnd(.9, 1.12)), st: 'walk', t: 0, cd: rnd(1.5, 3), stun: 0, slow: 0, dx: 0, dv: -1, kx: 0, kv: 0, wob: rnd(0, 6), step: rnd(0, 4), wads: [], boss: !!d.boss, r: d.boss ? .42 : .34, pay: true }, extra); s.foes.push(f); ev('spawn', { f }); return f;
  }
  function spawn(pay) { const r = spec(), all = []; r.mix.forEach(([k, w]) => { for (let i = 0; i < w; i++) all.push(k); }); let k = pick(all); if (s.room && s.left === r.total) k = r.mix[r.mix.length - 1][0] === 'lunch' && s.room === 3 ? 'coach' : k; const d = pick(DOORS); return foe(k, d[0] + rnd(-.25, .25), d[1] + .5, { pay }); }
  function hurt(f, dmg, kx, kv, kb, by) {
    if (!live(f)) return; if (f.st === 'dazed') dmg *= 1.5; f.hp -= dmg; const k = f.boss ? .22 : 1; const L = hyp(kx, kv) || 1; f.kx += kx / L * kb * k * 5; f.kv += kv / L * kb * k * 5; f.flash = .16; ev('hit', { f, dmg, by });
    if (by === 'spit' && f.wads.length < 12) f.wads.push([rnd(-.13, .13), rnd(.55, 1.5)]);
    if (f.hp <= 0) wake(f);
  }
  function wake(f) {
    f.st = 'wake'; f.t = 0; f.hp = 0; f.wads = []; s.woken++; s.chain = s.chainT > 0 ? Math.min(PTS.chain, s.chain + 1) : 1; s.chainT = PTS.chainT; s.bestChain = Math.max(s.bestChain, s.chain); const pts = f.pay ? STAFF[f.k].pts * (f.boss ? 1 : s.chain) : 0; s.score += pts; ev('wake', { f, pts, chain: s.chain });
    if (f.k === 'sci') { blast(f.x, f.v, 1.5, 3, 0, f); puddle('foam', f.x, f.v, 1.1, 3.5); ev('blast', { x: f.x, v: f.v, r: 1.5, kind: 'beaker' }); }
    if (f.boss) { s.boss = null; s.bossT = 2.6; s.bad = []; if (f.k === 'voss') { s.foes.forEach(q => { if (q !== f && live(q)) { q.st = 'wake'; q.t = -rnd(0, .6); q.wads = []; } }); s.clear = .01; ev('won'); } }
  }
  function blast(x, v, r, dmg, stun, not) { for (const f of s.foes.slice()) { if (f === not || !live(f)) continue; const d = hyp(f.x - x, f.v - v); if (d < r + f.r) { hurt(f, dmg, f.x - x, f.v - v, 1); if (stun && live(f) && !f.boss) { f.stun = Math.max(f.stun, stun); } else if (stun && live(f)) f.stun = Math.max(f.stun, stun * .4); } } }
  function puddle(k, x, v, r, t) { s.pud.push({ k, x: clamp(x, -X + .3, X - .3), v: clamp(v, VN + .2, VF), r, t, max: t, id: ++uid }); if (s.pud.length > 14) s.pud.shift(); }

  function think(f, dt) {
    const d0 = STAFF[f.k]; f.t += dt; f.flash = Math.max(0, (f.flash || 0) - dt); f.x += f.kx * dt; f.v += f.kv * dt; const dk = Math.exp(-dt * 7); f.kx *= dk; f.kv *= dk;
    if (f.st === 'wake') { if (f.t > (f.boss ? 2.4 : 1.15)) { f.st = 'go'; f.t = 0; ev('leave', { f }); } return; }
    if (f.st === 'go') { const D = DOORS[f.x < 0 ? 0 : 1], [ux, uv] = f.v > 2.9 && Math.abs(f.x - D[0]) < .5 ? [0, 1] : steer(f, D[0], f.v > 2.6 && Math.abs(f.x - D[0]) > .4 ? 3.2 : 3.4 + (Math.abs(f.x - D[0]) < .4 ? 2 : 0)); f.dx = ux; f.dv = uv; f.x += ux * 2.5 * dt; f.v += uv * 2.5 * dt; f.step += dt * 7; if (f.v < 3.6) push(f, .3); if (f.v > 4.9 || f.t > 9) f.gone = true; return; }
    if (f.stun > 0) { f.stun -= dt; if (f.v < 3.4) push(f, f.r); bound(f); return; }
    let sp = f.sp; f.slow = Math.max(0, f.slow - dt); if (f.slow > 0) sp *= .5; if (s.hurry > 0) sp *= 1.45;
    if (f.v > 3.3) { f.dx = 0; f.dv = -1; f.v -= Math.max(sp, 1) * dt; f.step += dt * 4; return; }
    const lure = s.decoy > 0 && s.pet && !f.boss ? s.pet : null, tx = lure ? lure.x : P.x, tv = lure ? lure.v : P.v, dx = tx - f.x, dv = tv - f.v, d = hyp(dx, dv) || 1;
    f.cd -= dt;
    if (f.st === 'walk') {
      const [ux, uv] = steer(f, tx, tv), q = Math.min(1, dt * 5); f.dx += (ux - f.dx) * q; f.dv += (uv - f.dv) * q; const L = hyp(f.dx, f.dv) || 1; f.dx /= L; f.dv /= L;
      if (!lure || d > 1) { const w = 1 + .28 * Math.sin(f.t * 4 + f.wob); f.x += f.dx * sp * w * dt; f.v += f.dv * sp * w * dt; f.step += dt * sp * 3.4; }
      if (f.cd <= 0 && !lure && P.calm <= 0) act(f, d);
    } else if (f.st === 'act') { f.dx = dx / d; f.dv = dv / d; if (f.t > f.wind) fire(f); }
    else if (f.st === 'charge') {
      f.x += f.cx * 6.6 * dt; f.v += f.cv * 6.6 * dt; f.step += dt * 14; f.bump = null; const bx = f.x, bv = f.v; push(f, f.r); const out = Math.abs(f.x) > X || f.v < VN || f.v > VF;
      if (f.bump || out) { f.st = 'dazed'; f.stun = 1.9; f.t = 0; ev('crash', { f }); } else if (f.t > 1.0) { f.st = 'walk'; f.t = 0; f.cd = rnd(2.4, 3.6); }
      for (const o of s.foes) if (o !== f && live(o) && !o.boss && hyp(o.x - f.x, o.v - f.v) < .6 && !(o.bowl > s.t)) { o.bowl = s.t + 1; o.kx += f.cx * 5; o.kv += f.cv * 5; o.stun = Math.max(o.stun, .8); }
    } else if (f.st === 'dazed') { f.st = 'walk'; f.cd = rnd(1.8, 3); }
    if (f.st !== 'charge') { for (const o of s.foes) { if (o === f || !live(o)) continue; const ex = f.x - o.x, eg = f.v - o.v, e = hyp(ex, eg), m = f.r + o.r; if (e < m && e > 1e-4) { const g = (m - e) * .25; f.x += ex / e * g; f.v += eg / e * g; } } push(f, f.r); }
    bound(f);
    if (d < f.r + .3 && !lure && f.st !== 'act') caught(f.x, f.v, f);
  }
  function bound(f) { f.x = clamp(f.x, -X, X); if (f.v < 3.4) f.v = clamp(f.v, VN, VF); }
  function act(f, d) {
    const go = (w, say) => { f.st = 'act'; f.t = 0; f.wind = w; ev('wind', { f, say }); };
    if (f.k === 'lunch') { if (d > 1.8 && d < 7) { f.tx = clamp(P.x + P.vx * .5, -X, X); f.tv = clamp(P.v + P.vv * .5, VN, VF); go(.7); } else f.cd = .5; }
    else if (f.k === 'sci') { puddle('goo', f.x, f.v, .85, 7); f.cd = rnd(2.6, 3.6); ev('goo', { f }); }
    else if (f.k === 'coach') { if (d > 1.4 && d < 6) { const L = d || 1; f.cx = (P.x - f.x) / L; f.cv = (P.v - f.v) / L; go(.85); } else f.cd = .4; }
    else if (f.k === 'coun') { f.n = (f.n || 0) + 1; go(.8); f.gap = rnd(0, TAU); }
    else if (f.k === 'stern') { f.n = (f.n || 0) + 1; go(f.hp < f.max * .5 ? .5 : .7); }
    else if (f.k === 'voss') { f.n = (f.n || 0) + 1; f.move = f.n % 3 === 1 ? 'call' : f.n % 3 === 2 ? 'wave' : 'slam'; go(f.move === 'call' ? 1 : .75); }
    else f.cd = 9;
  }
  function bad(k, x, v, vx, vv, o) { s.bad.push(Object.assign({ k, x, v, vx, vv, t: 0, r: .22, life: 3, id: ++uid }, o)); }
  function fire(f) {
    f.st = 'walk'; f.t = 0; const a = Math.atan2(P.v - f.v, P.x - f.x), half = f.hp < f.max * .5; ev('act', { f });
    if (f.k === 'lunch') { bad('loaf', f.x, f.v, f.tx, f.tv, { x0: f.x, v0: f.v, fly: .95, life: .95, r: .55 }); f.cd = rnd(3, 4.4); }
    else if (f.k === 'coach') { f.st = 'charge'; f.t = 0; }
    else if (f.k === 'coun') { bad('ring', f.x, f.v, 0, 0, { rad: .4, gap: f.gap, gaps: half ? 3 : 4, life: 2.3 }); f.cd = half ? 2.1 : 2.8; if (f.n % 3 === 0 && helpers() < 4) { spawn(paid()); spawn(paid()); } }
    else if (f.k === 'stern') { const n = half ? 6 : 5, sp = 4.1; for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .27; bad('slip', f.x, f.v, Math.cos(b) * sp, Math.sin(b) * sp); } f.cd = half ? 1.35 : 1.9; if (f.n % 5 === 0 && helpers() < 3) spawn(paid()); }
    else if (f.k === 'voss') {
      if (f.move === 'call') { const n = half ? 3 : 2; for (let i = 0; i < n && helpers() < 5; i++) spawn(paid()); ev('call', { f }); }
      else if (f.move === 'wave') for (let i = 0; i < (half ? 4 : 3); i++) bad('wave', f.x, f.v, Math.cos(a) * 4.6, Math.sin(a) * 4.6, { t: -i * .28, r: .55, life: 2.4 });
      else { const n = half ? 14 : 10; for (let i = 0; i < n; i++) { const b = a + (i + .5) * TAU / n; bad('slip', f.x, f.v, Math.cos(b) * 3.4, Math.sin(b) * 3.4); } ev('slam', { f }); }
      f.cd = half ? 1.5 : 2.1;
    }
  }
  const helpers = () => s.foes.filter(f => live(f) && !f.boss).length;
  /* extra staff called into the last fight only pay for the first twelve, so nobody can farm them */
  const paid = () => (s.called = (s.called || 0) + 1) <= 12;

  function caught(x, v, f) {
    if (P.inv > 0 || s.clear) return; s.slips++; s.hits++; P.inv = 1.7; P.hurt = .5; P.pulling = false; P.pull = 0; s.chain = 0; const d = hyp(P.x - x, P.v - v) || 1; P.kx = (P.x - x) / d * 5; P.kv = (P.v - v) / d * 5;
    for (const o of s.foes) if (live(o) && !o.boss) { const e = hyp(o.x - P.x, o.v - P.v); if (e < 1.7) { o.kx += (o.x - P.x) / (e || 1) * 7; o.kv += (o.v - P.v) / (e || 1) * 7; if (o.st === 'charge') o.st = 'walk'; } }
    ev('caught', { f }); if (s.slips >= SLIPS) { s.mode = 'fail'; ev('fail'); }
  }

  /* ---- what you do ---- */
  const move = (x, v) => { const l = hyp(x, v); if (l > 1) { x /= l; v /= l; } P.ix = x; P.iv = v; };
  function aim(x, v) { const l = hyp(x, v); if (l > .01) { P.ax = x / l; P.av = v / l; P.aimed = true; } else P.aimed = false; }
  const pull = () => { if (s.mode === 'room' && !s.clear && P.hurt <= 0 && P.calm <= 0 && !P.pulling) { P.pulling = true; P.pull = 0; ev('pull'); } };
  function let_go() {
    if (!P.pulling) return; P.pulling = false; const w = P.pull; P.pull = 0; if (s.mode !== 'room') return;
    if (!P.aimed) { const f = nearest(P.x, P.v, 9); if (f) { const l = hyp(f.x - P.x, f.v - P.v) || 1; P.ax = (f.x - P.x) / l; P.av = (f.v - P.v) / l; } }
    else { let b = null, bd = .24; const a = Math.atan2(P.av, P.ax); const T = s.foes.filter(f => live(f) && f.v < 4); if (s.pet && s.pet.st !== 'shock') T.push(s.pet); for (const f of T) { let e = Math.atan2(f.v - P.v, f.x - P.x) - a; e = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))); if (e < bd && hyp(f.x - P.x, f.v - P.v) < 8.5) { bd = e; b = f; } } if (b) { const l = hyp(b.x - P.x, b.v - P.v) || 1; P.ax = (b.x - P.x) / l; P.av = (b.v - P.v) / l; } }
    const k = s.bag.length ? s.bag.shift() : 'band', g = GEAR[k], sp = 7.5 + 5.5 * w; s.shots.push({ id: ++uid, k, x: P.x + P.ax * .3, v: P.v + P.av * .3, vx: P.ax * sp, vv: P.av * sp, w, t: 0, life: k === 'band' ? .4 + .5 * w : .95, hit: [], n: g.bounce || 0, dmg: g.dmg * (.55 + .45 * w) * (s.perks.band ? 1.5 : 1) }); P.face = P.ax < 0 ? -1 : 1; P.up = P.av > .15 ? 1 : 0; ev('fling', { g: k, w });
  }
  const choose = i => { if (i > 0 && i < s.bag.length) { const [q] = s.bag.splice(i, 1); s.bag.unshift(q); ev('choose'); } };
  function give(k, n) { if (k === 'apple') { s.slips = Math.max(0, s.slips - (n || 1)); return; } for (let i = 0; i < (n || 1) && s.bag.length < BAG; i++) s.bag.push(k); }

  function player(dt) {
    for (const k of ['inv', 'slow', 'calm', 'slip', 'hurt']) P[k] = Math.max(0, P[k] - dt);
    let sp = 3.05 * (s.perks.shoe ? 1.2 : 1) * (P.pulling ? .6 : 1) * (P.slow > 0 ? .55 : 1) * (P.calm > 0 ? .35 : 1); if (P.hurt > 0) sp *= .3;
    const g = P.slip > 0 ? 1.4 : 13, q = 1 - Math.exp(-dt * g); P.vx += (P.ix * sp - P.vx) * q; P.vv += (P.iv * sp - P.vv) * q; P.x += (P.vx + (P.kx || 0)) * dt; P.v += (P.vv + (P.kv || 0)) * dt; const e = Math.exp(-dt * 8); P.kx = (P.kx || 0) * e; P.kv = (P.kv || 0) * e; push(P, .27); P.x = clamp(P.x, -X, X); P.v = clamp(P.v, VN, VF - .05);
    P.run = hyp(P.vx, P.vv); P.step = (P.step || 0) + dt * P.run * 3.1; if (!P.pulling && P.run > .4) { if (Math.abs(P.vx) > .25) P.face = P.vx < 0 ? -1 : 1; P.up = P.vv > .5 ? 1 : 0; }
    if (P.pulling) { P.pull = Math.min(1, P.pull + dt / (s.perks.band ? .38 : .55)); if (P.aimed) { P.face = P.ax < 0 ? -1 : 1; P.up = P.av > .15 ? 1 : 0; } if (P.hurt > 0 || P.calm > 0) { P.pulling = false; P.pull = 0; } }
    P.spit -= dt; if (P.spit <= 0 && !P.pulling && P.calm <= 0 && P.hurt <= 0) { const f = nearest(P.x, P.v, 5.4); if (f) { P.spit = .33; const n = s.perks.straw ? 2 : 1, a = Math.atan2(f.v - P.v, f.x - P.x); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .16 + rnd(-.03, .03); s.shots.push({ id: ++uid, k: 'spit', x: P.x + Math.cos(b) * .25, v: P.v + Math.sin(b) * .25, vx: Math.cos(b) * 11.5, vv: Math.sin(b) * 11.5, t: 0, life: .52, hit: [], n: s.perks.bend ? 1 : 0, dmg: (s.perks.wet ? 1.5 : 1) * (n > 1 ? .72 : 1) }); } if (P.run < .4) { P.face = f.x < P.x ? -1 : 1; P.up = f.v > P.v + .4 ? 1 : 0; } ev('spit'); } }
    for (const d of s.drops) if (hyp(d.x - P.x, d.v - P.v) < .55 && !d.got) { if (d.k === 'apple') { if (!s.slips) continue; s.slips--; } else { if (s.bag.length >= BAG) continue; s.bag.push(d.k); } d.got = true; ev('got', { g: d.k, x: d.x, v: d.v }); }
    for (const u of s.pud) if (hyp((u.x - P.x), (u.v - P.v)) < u.r && !s.perks.boots) { if (u.k === 'goo') P.slow = Math.max(P.slow, .12); if (u.k === 'spill' && P.slip <= 0 && P.run > 1) { P.slip = .5; ev('skid'); } }
  }
  function shots(dt) {
    for (const o of s.shots) {
      const g = GEAR[o.k]; o.t += dt;
      if (g && g.back && o.t > .42) { const l = hyp(P.x - o.x, P.v - o.v) || 1, q = Math.min(1, dt * 7); o.vx += ((P.x - o.x) / l * 11 - o.vx) * q; o.vv += ((P.v - o.v) / l * 11 - o.vv) * q; if (!o.turn) { o.turn = 1; o.hit = []; o.life = 1.6; } if (l < .5) { o.dead = 1; if (!o.again && s.bag.length < BAG) { ev('caughtit'); } } }
      o.x += o.vx * dt; o.v += o.vv * dt; let end = o.t > o.life;
      if (Math.abs(o.x) > X + .2 || o.v < VN - .3 || o.v > VF + .4) { if (g && g.bounce && o.n > 0) { if (Math.abs(o.x) > X + .2) o.vx *= -1; else o.vv *= -1; o.x = clamp(o.x, -X, X); o.v = clamp(o.v, VN, VF); o.n--; o.t = Math.min(o.t, .3); ev('bounce', { o }); } else if (!(g && g.back)) end = true; }
      if (s.pet && o.k !== 'spit' && s.pet.st !== 'shock' && hyp(o.x - s.pet.x, o.v - s.pet.v) < .6) { const told = s.pet.st === 'tell'; s.pet.st = 'shock'; s.pet.t = 5; s.decoy = 5; s.hurry = 0; const pts = s.petPaid !== s.room ? PTS.pet : 0; s.petPaid = s.room; s.score += pts; s.petHits++; ev('pet', { pts, told, x: s.pet.x, v: s.pet.v }); if (!(g && g.through)) end = true; }
      if (!o.dead) for (const f of s.foes) {
        if (!live(f) || o.hit.includes(f.id) || f.v > 3.9 || hyp(f.x - o.x, f.v - o.v) > f.r + (o.k === 'spit' ? .16 : .24)) continue;
        o.hit.push(f.id); hurt(f, o.dmg, o.vx, o.vv, g ? g.kb : .12, o.k); if (g && g.stun && !g.blast && live(f)) f.stun = Math.max(f.stun, g.stun * (f.boss ? .4 : 1));
        if (g && g.through) continue;
        if (o.n > 0) { const nx = nearest(o.x, o.v, 4.2, o.hit); o.n--; o.t = o.k === 'spit' ? .1 : 0; const sp = hyp(o.vx, o.vv) * .94; if (nx) { const l = hyp(nx.x - o.x, nx.v - o.v) || 1; o.vx = (nx.x - o.x) / l * sp; o.vv = (nx.v - o.v) / l * sp; } else { o.vx *= -.7; o.vv *= -.7; } if (g) ev('bounce', { o }); break; }
        end = true; break;
      }
      if (end && !o.dead) { o.dead = 1; if (g && g.blast) { blast(o.x, o.v, g.blast, o.dmg * .8, g.stun || 0); ev('blast', { x: o.x, v: o.v, r: g.blast, kind: o.k }); } if (g && g.puddle) puddle(g.puddle, o.x, o.v, g.puddle === 'gravy' ? 1.15 : 1.4, 6); if (g) ev('land', { o }); }
    }
    s.shots = s.shots.filter(o => !o.dead);
  }
  function hazards(dt) {
    for (const b of s.bad) {
      b.t += dt; if (b.t < 0) continue; const d = hyp(P.x - b.x, P.v - b.v);
      if (b.k === 'loaf') { const q = Math.min(1, b.t / b.fly); b.x = b.x0 + (b.vx - b.x0) * q; b.v = b.v0 + (b.vv - b.v0) * q; b.z = 1.2 * (1 - q) + 5.2 * q * (1 - q); if (q >= 1) { b.dead = 1; puddle('spill', b.x, b.v, .85, 5); ev('splat', { x: b.x, v: b.v }); if (hyp(P.x - b.x, P.v - b.v) < b.r) caught(b.x, b.v); } }
      else if (b.k === 'ring') { const was = b.rad; b.rad += 2.9 * dt; const e = hyp(P.x - b.x, P.v - b.v); if (!b.done && e > was - .1 && e < b.rad + .1) { const a = Math.atan2(P.v - b.v, P.x - b.x) - b.gap, m = ((a % (TAU / b.gaps)) + TAU / b.gaps) % (TAU / b.gaps); if (m > .62) { b.done = 1; if (P.inv <= 0) { P.calm = 1.3; ev('calm'); } } } }
      else { b.x += b.vx * dt; b.v += b.vv * dt; if (blocked(b.x, b.v, .05) && b.k === 'slip') b.dead = 1; if (d < b.r + .22) { b.dead = 1; caught(b.x - b.vx, b.v - b.vv); } if (Math.abs(b.x) > 6.4 || b.v < -4.6 || b.v > 4.1) b.dead = 1; }
      if (b.t > b.life) b.dead = 1;
    }
    s.bad = s.bad.filter(b => !b.dead);
    for (const u of s.pud) { u.t -= dt; for (const f of s.foes) { if (!live(f) || hyp(f.x - u.x, f.v - u.v) > u.r) continue; if (u.k === 'foam') f.slow = .2; if (u.k === 'gravy' && f.stun <= 0 && !(f.wet > s.t)) { f.stun = f.boss ? .7 : 1.4; f.wet = s.t + 3.2; f.kx += f.dx * 3; f.kv += f.dv * 3; if (f.st === 'charge') f.st = 'walk'; ev('skid', { f }); } } }
    s.pud = s.pud.filter(u => u.t > 0);
  }
  function flow(dt) {
    const r = spec(), n = s.foes.filter(live).length; s.t += dt; s.chainT -= dt; if (s.chainT <= 0) s.chain = 0; s.hurry = Math.max(0, (s.hurry || 0) - dt); s.decoy = Math.max(0, s.decoy - dt);
    if (s.clear) { s.clear += dt; if (s.clear > (r.boss ? 5 : 2.6)) { if (r.boss) { s.mode = 'won'; } else openLock(); } return; }
    if (r.boss) { if (!s.boss && s.bossN < 3) { s.bossT -= dt; if (s.bossT <= 0) { s.boss = foe(r.boss[s.bossN], DOORS[s.bossN % 2][0], 4.8, { cd: 2.2 }); s.bossN++; ev('boss', { f: s.boss }); } } }
    else {
      const done = 1 - s.left / r.total, cap = Math.round(r.cap[0] + (r.cap[1] - r.cap[0]) * done); s.spawnT -= dt; if (s.left > 0 && n < cap && s.spawnT <= 0) { spawn(true); s.left--; s.spawnT = r.every * (n < 2 ? .45 : 1) * rnd(.8, 1.2); }
      if (!s.left && !n) { s.clear = .01; const pts = s.hits ? 0 : PTS.room; s.score += pts; ev('clear', { pts }); }
    }
    s.dropT -= dt; if (s.dropT <= 0) { s.dropT = r.boss ? 4.6 : 5.2; if (s.drops.length < 4) { let k = r.drops[s.took++ % r.drops.length]; if (k === 'apple' && !s.slips) k = r.drops[0]; let x, v, i = 0; do { x = rnd(-5, 5); v = rnd(-3.3, 2.9); } while (++i < 30 && (blocked(x, v, .5) || hyp(x - P.x, v - P.v) < 1.5)); s.drops.push({ k, x, v, t: 0, id: ++uid }); ev('drop'); } }
    for (const d of s.drops) d.t += dt; s.drops = s.drops.filter(d => !d.got);
    const q = s.pet; if (q) { q.t -= dt; if (q.t <= 0) { if (q.st === 'ok') { q.st = 'tell'; q.t = 2.4; s.hurry = 2.6; ev('tell', { x: q.x, v: q.v }); } else { if (q.st === 'shock') { q.x = -q.x; } q.st = 'ok'; q.t = rnd(6, 9); } } }
  }

  /* ---- the locked door: a target round in picture units (800 x 600, wall seen straight on) ---- */
  function openLock() {
    const i = s.room, L = LOCKS[i], hard = i; s.mode = 'lock'; s.shots = []; s.foes = []; s.bad = [];
    const M = [['swing', 215, 190], ['slide', 400, 175], ['pop', 590, 0], ['swing', 565, 205]], ord = [0, 1, 2, 3].map(q => (q + i) % 4);
    s.lock = { t: 0, left: RT.time, hp: RT.lock, balls: [], reload: 0, got: [], open: 0, over: 0, pet: { x: 0, st: 'hide', t: 3 + i * .4, who: R() < .5 ? 'percy' : 'prudence', side: 1 },
      list: L.map((g, j) => { const m = M[ord[j]]; return { g: g[0], n: g[1] || 1, m: m[0], x0: m[1], y0: m[2], w: (.95 + hard * .2) * (j % 2 ? 1 : -1), ph: j * 1.7, x: m[1], y: m[2] || 420, hit: 0 }; }) };
    place(0); ev('lock', { room: i });
  }
  function place() { const L = s.lock; for (const q of L.list) { if (q.hit) { q.fall = (q.fall || 0) + STEP; continue; } const a = L.t * q.w * 1.5 + q.ph; if (q.m === 'swing') { const th = Math.sin(a) * .62; q.x = q.x0 + Math.sin(th) * 185; q.y = 62 + Math.cos(th) * (q.y0 - 10); } else if (q.m === 'slide') { q.x = q.x0 + Math.sin(a * .85) * 215; q.y = q.y0 + Math.sin(a * 2) * 10 + 110; } else { const c = (L.t * .42 * Math.abs(q.w) + .15) % 1, u = c < .14 ? c / .14 : c < .62 ? 1 : c < .76 ? 1 - (c - .62) / .14 : 0; q.y = 482 - u * 78; q.x = q.x0 - (Math.floor(L.t * .42 * Math.abs(q.w) + .15) % 2 ? 370 : 0); q.hide = u < .35; } } }
  function shoot(x, y) { const L = s.lock; if (s.mode !== 'lock' || L.over || L.reload > 0) return false; L.reload = .3; L.balls.push({ x0: 285, y0: 590, x, y, t: 0 }); ev('spit'); return true; }
  function lockStep(dt) {
    const L = s.lock; L.t += dt; L.reload -= dt; if (!L.over) L.left = Math.max(0, L.left - dt); place();
    const p = L.pet; p.t -= dt; if (p.t <= 0) { if (p.st === 'hide') { p.st = 'up'; p.t = 1.7; p.side = -p.side; p.x = 400 + p.side * rnd(150, 235); ev('peek'); } else { p.st = 'hide'; p.t = rnd(2.4, 3.6); } }
    for (const b of L.balls) {
      b.t += dt; if (b.t < .16 || b.dead) continue; b.dead = 1; let hit = null, bd = RT.r + 9;
      for (const q of L.list) if (!q.hit && !q.hide) { const d = hyp(q.x - b.x, q.y - b.y); if (d < bd) { bd = d; hit = q; } }
      if (hit) { hit.hit = 1; hit.fall = 0; L.got.push([hit.g, hit.n]); s.score += RT.pts; if (PERK[hit.g] && hit.g !== 'apple') s.perks[hit.g] = 1; else give(hit.g, hit.g === 'apple' ? 2 : hit.n); ev('target', { q: hit, x: hit.x, y: hit.y }); }
      else if (p.st === 'up' && Math.abs(b.x - p.x) < 34 && b.y > 372 && b.y < 462) { p.st = 'ow'; p.t = 1; L.left = Math.min(RT.time, L.left + 2); ev('ow', { x: p.x }); }
      else if (!L.over && Math.abs(b.x - 400) < 27 && Math.abs(b.y - 519) < 36) { L.hp--; ev('lockhit', { hp: L.hp }); if (L.hp <= 0) { const pts = Math.round(L.left) * RT.sec; s.score += pts; L.open = 1; L.over = .01; ev('unlock', { pts }); } }
      else ev('wallhit', { x: b.x, y: b.y });
    }
    L.balls = L.balls.filter(b => !b.dead);
    if (!L.over && (L.left <= 0 || L.list.every(q => q.hit) && L.hp <= 0)) { L.over = .01; L.open = 1; ev('timeup'); }
    if (L.over) { L.over += dt; if (L.over > 1.5) { s.mode = 'packed'; ev('packed'); } }
  }
  const next = () => { if (s.mode === 'packed') enter(s.room + 1); };

  function tick() {
    if (s.mode === 'lock') return lockStep(STEP); if (s.mode !== 'room') return;
    flow(STEP); if (s.mode !== 'room') return; player(STEP); for (const f of s.foes) think(f, STEP); s.foes = s.foes.filter(f => !f.gone); shots(STEP); hazards(STEP);
  }
  function step(dt) { s.acc += Math.min(.1, dt); while (s.acc >= STEP) { s.acc -= STEP; tick(); } const e = s.ev; s.ev = []; return e; }
  if (opt.geared) stock(s.room);
  enter(s.room);
  return { s, P, step, tick, move, aim, pull, let_go, choose, shoot, retry, next, enter, give, nearest, live };
}
const API = { create, STAFF, GEAR, PERK, ROOMS, LOCKS, RT, PTS, SLIPS, BAG, STEP, X, VN, VF };
if (typeof module === 'object' && module.exports) module.exports = API; else root.StaffSim = API;
})(typeof window === 'object' ? window : globalThis);
