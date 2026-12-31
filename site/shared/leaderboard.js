/* Shared leaderboard panel. In a game page: <script src="../shared/leaderboard.js"></script> then
     Arcade.board(element, { game: 'school', title: 'Own the School' })                 shows the top 10
     Arcade.board(element, { game: 'school', title: 'Own the School', score: 1500 })    also offers to save this score
   Colours follow the page: set --arc-accent, --arc-line and --arc-err on the element if the defaults don't suit. */
(() => {
  const API = '/api/scores', NICK = 'nine-lives-nick';
  const css = `.arc{font:inherit;text-align:left}.arc h3{margin:0 0 8px;font:inherit;font-weight:800;color:var(--arc-accent,inherit)}
.arc ol{list-style:none;margin:0;padding:0}.arc li{display:grid;grid-template-columns:2.4em 1fr auto;gap:8px;padding:5px 0;border-bottom:1px solid var(--arc-line,rgba(128,128,128,.35));font-variant-numeric:tabular-nums}
.arc li.me{font-weight:800;color:var(--arc-accent,inherit)}.arc form{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:0 0 10px}.arc label{display:grid;gap:4px;flex:1 1 150px}
.arc input,.arc button{font:inherit;min-height:44px;padding:6px 12px;border-radius:9px;border:2px solid var(--arc-line,currentColor);background:transparent;color:inherit;min-width:0;width:100%;box-sizing:border-box}
.arc button{width:auto;font-weight:800;cursor:pointer}.arc button:disabled{opacity:.55;cursor:default}.arc p{margin:6px 0;min-height:1.4em}.arc .err{color:var(--arc-err,#c22b1f)}`;
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  let n = 0;
  function board(root, { game, title, score }) {
    if (!document.getElementById('arc-css')) { const s = el('style'); s.id = 'arc-css'; s.textContent = css; document.head.append(s); }
    root.textContent = ''; const box = el('div', 'arc'), list = el('ol'), msg = el('p'); msg.setAttribute('role', 'status');
    const say = (t, bad) => { msg.textContent = t; msg.className = bad ? 'err' : ''; };
    const draw = (rows, mine) => { list.textContent = ''; rows.forEach((r, i) => { const li = el('li', mine === i + 1 ? 'me' : ''); li.append(el('span', '', '#' + (i + 1)), el('span', '', r.name), el('span', '', r.score)); list.append(li); }); };
    let saved = false;
    if (Number.isInteger(score) && score > 0) {
      const form = el('form'), lab = el('label', '', 'Nickname (public, not your real name)'), inp = el('input'), btn = el('button', '', `Save ${score}`);
      inp.maxLength = 12; inp.autocomplete = 'off'; inp.id = 'arc-nick-' + (++n); lab.htmlFor = inp.id; try { inp.value = localStorage.getItem(NICK) || ''; } catch (e) {}
      inp.addEventListener('keydown', e => e.stopPropagation()); inp.addEventListener('keyup', e => e.stopPropagation());
      lab.append(inp); form.append(lab, btn); box.append(form);
      form.addEventListener('submit', async e => {
        e.preventDefault(); const name = inp.value.trim(); if (!name) return say('Type a nickname first.', true);
        try { localStorage.setItem(NICK, name); } catch (err) {}
        btn.disabled = true; say('Saving…');
        try {
          const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game, name, score }) }), d = await r.json().catch(() => ({}));
          if (!r.ok) { btn.disabled = false; return say(d.error || 'Your score was not saved. Try again.', true); }
          saved = true; form.hidden = true; form.style.display = 'none'; draw(d.scores || [], d.rank); say(d.rank ? `Saved. You are #${d.rank}.` : 'Saved, but it did not make the top 50 this time.');
        } catch (err) { btn.disabled = false; say('Could not reach the leaderboard. Check your connection and try again.', true); }
      });
    }
    box.prepend(el('h3', '', 'Top 10: ' + title)); box.append(msg, list); root.append(box); say('Loading scores…');
    fetch(API + '?game=' + encodeURIComponent(game), { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject()).then(d => { if (saved) return; draw(d.scores || []); say((d.scores || []).length ? '' : 'No scores yet. The top spot is open.'); })
      .catch(() => { if (!saved) say('The leaderboard is offline right now. Your best is still saved on this device.', true); });
  }
  window.Arcade = { board };
})();
