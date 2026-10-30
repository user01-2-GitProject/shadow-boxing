# Shadow Boxing — Pawating web edition

The standalone, Pawating-branded version of **Shadow Boxing** (aka the Ish Game):
a rival chants on a 3-beat rhythm, points up/down/left/right, and you must look
anywhere *except* where he pointed before the timer bar empties. Same way = caught.
3 hearts, streaks, reaction bonuses, and every 5 dodges you get to point —
catch him looking your way for +250.

Four rivals (Captain Cham, Bandi the Rookie, Madame Seo, Grandpa Baek) plus a
Shuffle mode, and two skins: **Shadow Boxing** (default) and the Korean
**Cham Cham Cham** treatment (optional). Design law: **one static screen** —
stage, controls, and rules are always visible; nothing scrolls, on any phone.

This build is a plain static web app + PWA: no build step, no dependencies,
no CDN. It can be dropped onto any static host and installed to a phone or
desktop home screen, and it works fully offline after the first load.

## Structure

```
pawating-web/
├── index.html            # the whole game screen (one static screen)
├── styles.css            # layout (100dvh grid), skins, squeeze tiers
├── app.js                # game logic: personas, state machine, input, sound
├── manifest.webmanifest  # PWA manifest ("Shadow Boxing", Pawating branding)
├── sw.js                 # service worker: offline app-shell cache (bump VERSION to update)
└── icons/                # locally generated PNG icons (64/180/192/512 + maskable)
```

## Run it locally

Any static file server works, e.g.:

```sh
cd pawating-web
python3 -m http.server 8765
# open http://localhost:8765
```

Note: the service worker (offline/install) only registers on `https://` or
`http://localhost` — that's a browser rule, not an app setting.

## Deploy to any static host

Copy the whole `pawating-web/` folder to the host's web root (Cloudflare Pages,
Netlify, GitHub Pages, nginx, Pawating's own hosting, …). No build command, no
environment variables. Serve over HTTPS so the PWA installs and runs offline.
To ship an update, change any file and bump `VERSION` in `sw.js` so clients
pick up the new shell.

If it ever lives in a subpath (e.g. `example.com/games/shadow-boxing/`), it
already uses relative paths everywhere, so it just works.

## Status / what remains

- ✅ Complete playable game, PWA manifest + icons, offline service worker.
- ⏳ Hosting/domain is the owner's separate step — **not deployed anywhere yet**.
- ⏳ The Muse-hosted pilot (`cham-cham-cham`) remains the public v1 link until
  the owner moves this build to Pawating hosting and re-shares.
- Scores/best are kept in `localStorage` on the device only; there is no
  account system or leaderboard (by design, for the pilot).
