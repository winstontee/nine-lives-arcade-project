# Back Row Arcade

A small site of free browser games with nickname leaderboards. The site's name lives in `site/games.js`, and in the `<title>` and `og:` lines of `site/index.html`.
Live at https://nine-lives-arcade.netlify.app

| Page | Address |
| --- | --- |
| Front page | `/` |
| Own the School | `/own-the-school/` |
| Nine Lives (five cat games) | `/nine-lives/#knock`, `#laser`, `#box`, `#sun`, `#river` |
| Two Left Feet (test build) | `/two-left-feet/` |
| Everyone Sits on Capy (test build) | `/capy/` |
| What we store and why | `/privacy/` |

The cat games used to be the front page. Old links such as `/#knock` are sent on to `/nine-lives/#knock` by the script at the top of `site/index.html`.

## Run it locally

```bash
npm install && node dev/server.mjs
```

Then open http://localhost:8100. Add a number to use another port: `node dev/server.mjs 8101`. The local leaderboard is a throwaway one, so test scores never reach the live site. It does not send the headers in `netlify.toml`.

## Layout

- `site/games.js`: the site name and the list of games. The front page is built from it.
- `site/index.html`: the front page. `site/404.html` is shown for wrong addresses.
- `site/<game>/`: one folder per game, each a page that works on its own.
- `site/shared/leaderboard.js`: the top 10 panel and save-score form a game can use. How to use it is at the top of the file.
- `site/shared/img/`, `site/shared/fonts/`: front page pictures, and fonts served from our own site, with their licences.
- `site/privacy/`: what is stored. Change it whenever the code stores something new.
- `netlify/functions/scores.mjs`: the leaderboard API at `/api/scores` (also `/api/board`). It keeps the top 50 per board in Netlify Blobs (store `leaderboard`). One save per address every 15 seconds; those records (store `leaderboard-limits`) use a salted hash and are deleted after about a day.
- `netlify.toml`: cache times and security headers. Pages may only load files from this site.
- `promo/`: the 22-second promo video for the cat games and its cover image.

## Add a game

1. Make `site/<id>/index.html`. Link back to `../`, and load only files from this site.
2. Add one entry to `GAMES` in `site/games.js`: `id`, `title`, `path`, `status` (`live`, or `test` for a "Test build" label), `minutes`, `boards` and `blurb`.
3. Save a real screenshot as `site/shared/img/<id>.webp`, 8:5, about 1000 px wide, under 60 KB. Without one, the tile shows the title on a plain colour.
4. For each leaderboard, add its key and the highest score a fair round can reach to `MAX_SCORE` in `netlify/functions/scores.mjs`.
5. Add its link to the `<noscript>` list in `site/index.html`.

That gives the game a header link and a compact tile. Neighbouring tiles share a row.

**The big first spot** goes to whichever game is first in `GAMES`. It needs a wide picture with a calm bottom-left corner, where the text card sits. In `LOOK` in `site/index.html` (or on the game's own entry) set `art` (about 1800 x 860), `artTall` (5:4, for phones and tablets), `size` and `alt`. `rooms` adds the row of extra pictures below it.

**A window per board**, like Nine Lives, needs `wins` in the same place, plus a picture for each board named `<id>-<board>.webp`.

Link previews don't run scripts, so the site's address is written out in the `og:` lines of `site/index.html`, `site/own-the-school/index.html`, `site/two-left-feet/index.html` and `site/capy/index.html`. If the address changes, search for `nine-lives-arcade.netlify.app` and update them.

## Deploying

Netlify is linked to this repository. Every push to `main` deploys the live site automatically (about 15 Netlify credits each on the free plan), so batch changes into one push.

```bash
git pull
npm install
# make and test changes locally, then:
git push origin main
```

Nothing else should deploy the site. If the newest deploy in Netlify isn't from a commit in `main`, merge its files into `main` before pushing.
