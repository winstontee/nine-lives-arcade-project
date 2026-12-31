import { getStore } from "@netlify/blobs";

// Highest score a fair round can plausibly reach, per game. Anything above is rejected.
const MAX_SCORE = { knock: 200, laser: 80, box: 500, sun: 6000, river: 600, school: 7480, staff: 48210, capy: 530, feet2: 12000, feet1: 12000 };
const known = (game) => typeof game === "string" && Object.hasOwn(MAX_SCORE, game);
const TOP = 10;
const KEEP = 50;
const MIN_GAP_MS = 15000;
// Rate-limit records are filed by hour as "h/<hour>/<salted hash of the sender's address>", so old ones can be found without reading them.
const HOUR_MS = 60 * 60 * 1000;
const LIMIT_KEEP_HOURS = 24;
const SWEEP_MAX = 20; // most records deleted per submission, so one request never does much work
const BLOCKED = ["fuck", "shit", "cunt", "nigg", "fag", "bitch", "cock", "pussy", "rape", "nazi", "hitler", "whore", "slut", "retard", "porn", "penis", "vagina", "anal", "kkk"];

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export function cleanName(raw) {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFKC").replace(/\s+/g, " ").trim();
  if (!/^[A-Za-z0-9 _.\-]{1,12}$/.test(name)) return null;
  const flat = name
    .toLowerCase()
    .replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e")
    .replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t")
    .replace(/[^a-z]/g, "");
  if (BLOCKED.some((w) => flat.includes(w))) return null;
  return name;
}

async function hash(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

// One random salt, made once and kept in the limits store. Without it the hashes can't be matched to addresses by trying them all.
let saltCache = null;
async function getSalt(limits) {
  if (saltCache) return saltCache;
  let salt = await limits.get("salt");
  if (!salt) {
    const fresh = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
    await limits.set("salt", fresh, { onlyIfNew: true }); // two first requests at once: the loser reads the winner's
    salt = (await limits.get("salt")) || fresh;
  }
  return (saltCache = salt);
}

// Keys on the first page of a listing only, however many records there are.
async function firstKeys(store, prefix) {
  for await (const page of store.list({ prefix, paginate: true })) return page.blobs.map((b) => b.key);
  return [];
}

// Deletes records older than a day, a few per submission. Keys sort by hour, so the oldest are on the first page.
// "ip-" records are from before the salt was added, so they go whatever their age.
async function sweep(limits, now) {
  const oldest = Math.floor(now / HOUR_MS) - LIMIT_KEEP_HOURS;
  const [unsalted, filed] = await Promise.all([firstKeys(limits, "ip-"), firstKeys(limits, "h/")]);
  const old = filed.filter((key) => Number(key.split("/")[1]) < oldest);
  await Promise.all([...unsalted, ...old].slice(0, SWEEP_MAX).map((key) => limits.delete(key)));
}

export default async (req, context) => {
  const url = new URL(req.url);
  const board = getStore({ name: "leaderboard", consistency: "strong" });

  if (req.method === "GET") {
    const game = url.searchParams.get("game");
    if (!known(game)) return json({ error: "Unknown game." }, 400);
    const list = (await board.get(game, { type: "json" })) || [];
    return json({ game, scores: list.slice(0, TOP).map(({ name, score }) => ({ name, score })) });
  }

  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Send the score as JSON." }, 400); }
  const { game, name, score } = body || {};
  if (!known(game)) return json({ error: "Unknown game." }, 400);
  const clean = cleanName(name);
  if (!clean) return json({ error: "Use 1–12 letters, numbers, spaces, dots, dashes or underscores, and keep it friendly." }, 400);
  if (!Number.isInteger(score) || score < 1 || score > MAX_SCORE[game]) return json({ error: "That score doesn't look possible." }, 400);

  const limits = getStore({ name: "leaderboard-limits", consistency: "strong" });
  const who = await hash((await getSalt(limits)) + "|" + (context.ip || "unknown"));
  const now = Date.now();
  const hour = Math.floor(now / HOUR_MS);
  const last = (await limits.get(`h/${hour}/${who}`, { type: "json" }))
    || (now % HOUR_MS < MIN_GAP_MS ? await limits.get(`h/${hour - 1}/${who}`, { type: "json" }) : null);
  if (last && now - last.t < MIN_GAP_MS) return json({ error: "Slow down. Try again in a few seconds." }, 429);
  await limits.setJSON(`h/${hour}/${who}`, { t: now });
  await sweep(limits, now).catch(() => {}); // tidying up must never lose somebody's score

  const list = (await board.get(game, { type: "json" })) || [];
  const entry = { name: clean, score, at: new Date(now).toISOString() };
  list.push(entry);
  list.sort((a, b) => b.score - a.score || a.at.localeCompare(b.at));
  const kept = list.slice(0, KEEP);
  await board.setJSON(game, kept);

  return json({
    game,
    rank: kept.indexOf(entry) + 1,
    scores: kept.slice(0, TOP).map(({ name, score }) => ({ name, score })),
  });
};

// "/api/board" is the address the Catch the Sun version of the page used; keep it working for any open tabs.
export const config = { path: ["/api/scores", "/api/board"] };
