# Shadow Boxing — a Devvit game by Pawating

**Shadow Boxing** (aka the Ish Game) is a fast arcade reaction game that plays
inside a Reddit post. A rival chants on a 3-beat rhythm, then points — you must
look **any** direction except the one he pointed before the timer bar empties.
The Korean original, **Cham Cham Cham (참참참)**, is included as an optional
skin.

Built with [Devvit](https://developers.reddit.com/) (Reddit's developer
platform) using the modern web stack: a Vite + React client and a Hono server,
bundled by `@devvit/start`. State that persists (personal bests, games played)
lives in Devvit Redis. No external assets — the rivals are parameterized SVG
and the sound is synthesized WebAudio.

Branding: presented by **Pawating** / Pawating Group (text branding only).

## Repository generations

The integrated TypeScript app at the repository root is now canonical. It
builds both the Reddit version and the installable controls/head-camera PWA.
The earlier GitHub history is preserved alongside it:

- `reddit/` — the original seeded Devvit source, including the pending v0.0.5
  mobile-popup fix. It is retained for historical comparison; use the root
  source for new work.
- `pawating-web/` — the original plain HTML/CSS/JS standalone pilot.
- `PLAYTEST-NOTES.md`, `for-real-mode-design.md`, and
  `reddit-private-feeds-note-2026-10-27.md` — original product and release
  notes.

Locked game law from the pilot remains in force: the reaction window opens at
700 ms and floors at 350 ms. Brand colors are Key `#E01F26`, Base `#0D0D0D`,
and Pin `#8C6D1D`. The planned Telegram Mini App remains future expansion work.

## Two complete versions

The recovered Reddit build and the new standalone app share the same tested
game engine, rivals, scoring, skins, and one-screen layout.

1. **Controls** — D-pad, arrow keys / WASD, and swipe. This is the lightweight
   baseline and requires no permissions.
2. **Head Camera** — the player physically turns their head left, right, up, or
   down. The standalone app uses MediaPipe Face Landmarker locally in the
   browser, with neutral-pose calibration, smoothing, hysteresis, and a short
   dwell to prevent accidental inputs. Camera frames are never recorded,
   retained, or uploaded. Manual controls remain available as a fallback.

Camera play requires HTTPS or localhost and a browser with `getUserMedia` and
WebAssembly support. Permission is requested only after pressing **Enable
private head tracking**. Leaving camera mode or closing the app stops every
camera track.

### Run the standalone app

```bash
npm install
npm run dev:standalone
```

Open the shown local URL. The mode selector is part of the in-game home screen;
`?mode=camera` can also link directly to the head-camera version.

Production and validation commands:

```bash
npm run test:unit
npm run test:types
npm run lint
npm run build:all
```

`dist/standalone` is the installable PWA output. It includes a manifest,
service worker, local Face Landmarker model, and pinned MediaPipe WASM runtime,
so production camera inference does not depend on a third-party CDN. The
existing Devvit output remains in `dist/client` and `dist/server`.

## How to play

- The rival chants on a 3-beat rhythm (faster every round), then **points**
  up / down / left / right.
- **Look any direction EXCEPT the pointed one** before the bar empties:
  tap the D-pad, swipe the stage, or use arrow keys / WASD.
  - Looking the same way = **caught**. Freezing (no input) = caught too.
  - Reaction bonuses: **LIGHTNING +50**, **Sharp +25**, clean dodge +10.
- You have **3 hearts**. Score and streak are tracked at the top.
- Every **5 dodges** the roles flip: **you** point, and if the rival looks the
  way you pointed you score **+250**.
- The D-pad's center button is contextual: **START** on the menu,
  **PAUSE** during play, **RESUME** while paused, **HOME** on game over.

### The rivals

| Rival | Style | Chant tempo | Tell |
| --- | --- | --- | --- |
| Captain Cham | By-the-book veteran in a cap | 520 ms beats | Steady, disciplined |
| Bandi the Rookie | Freckles + sweatband, frantic | 400 ms beats, high-pitched | Fastest hands in the game |
| Madame Seo | Sunglasses, slow deadpan | 680 ms beats | Slow chant, quick trigger |
| Grandpa Baek | Mustache + bushy brows | 560 ms beats | Warm chuckle, sneaky points |

Each has their own intro, dodge reactions, taunts, and odds of falling for
your point. Pick one on the menu, or choose **Shuffle** for a new rival every
3 rounds.

### Layout law

The game is **one static screen** — stage, D-pad, timer, and the rules strip
are all visible at once, at every phase, with no scrolling anywhere. Overlays
(menu, pause, game over) live inside the stage area only, so the controls are
never covered.

## Spec map

- 3-beat chant, speeding up per round; reaction window shrinks per round.
- Same-direction look = caught; no input before the bar empties = caught.
- 3 hearts, score + streak, LIGHTNING (+50) / Sharp (+25) / base (+10) tiers.
- Role flip every 5 dodges; catching the rival on your point pays +250.
- 4 personas with distinct look, tempo, voice pitch, and lines; rival picker
  plus Shuffle (rotates every 3 rounds).
- Two skins: **Shadow Boxing** (default) and **Cham Cham Cham** (Korean
  styling, 참! chant, warm palette).
- D-pad center = Start / Pause / Resume / Home (context button).
- Server: `GET /api/init` returns the signed-in redditor's username, personal
  best, and total games (Redis); `POST /api/score` records a finished run.
  The game remains fully playable if the API is unreachable.
- Posts are created from the subreddit mod menu: **"Create a Shadow Boxing
  post"**, and once automatically when the app is installed.

## Project layout

```
devvit.json                  Devvit app config (name, entrypoints, menu, Redis)
src/client/
  splash.tsx / splash.html   Inline post splash ("Tap to Play" → expanded game)
  game.tsx / game.html       Expanded game entry
  game/ShadowBoxingGame.tsx  View layer (one-screen layout, input)
  game/engine.ts             Game rules/state machine (framework-free)
  game/personas.ts           Rival definitions and lines
  game/RivalFace.tsx         Parameterized SVG rivals + player face
  game/sound.ts              WebAudio synth SFX (no audio assets)
  hooks/useMeta.ts           Best-effort /api/init + score submission
src/server/
  index.ts                   Hono server (menu / triggers / api routes)
  routes/                    Menu post creation, install trigger, game API
src/shared/api.ts            Shared request/response types
```

## Verified locally (no Reddit account used)

Everything below was run and passed on 2026-10-26 — no login, upload, or
publish was performed:

- `npm install` — 564 packages, Devvit CLI 0.15.x.
- `npm run build` — produces `dist/client` (splash + game) and
  `dist/server/index.cjs`.
- `npm run test:types` — `tsc --build`, clean.
- `npm run lint` — ESLint, **0 problems**. (The game logic lives in
  `engine.ts`, outside React, so the react-hooks compiler rules pass without
  suppressions.)
- Headless smoke test of `engine.ts`: menu → intro → chant → reveal →
  resolve; copying the point cost a heart (3 → 2), a fast dodge scored +50.

## Owner checklist — going live (needs u/Pawating)

The Reddit account **u/Pawating** already exists and is held by the owner.
It signs in with the **Google button** (the owner's Gmail, Google SSO) —
there is **no separate Reddit password**. The remaining steps are interactive
and must be done by the owner:

- [ ] **1. Log the CLI in.** From this folder: `npm run login`
      (`devvit login`). When the browser opens, **sign in with Google** as
      **u/Pawating**.
- [ ] **2. Join the developer program.** If prompted, **enroll in the Devvit
      developer program and accept the developer terms** as u/Pawating
      (developers.reddit.com) — do this before registering the app.
- [ ] **3. Register the app.** Run `npm run dev` (or the first upload) and
      confirm the app name. The name in `devvit.json` and `package.json` is
      **`shadow-boxing`**. Reddit app names are globally unique and
      permanent — if `shadow-boxing` is already taken, pick a close variant
      and update the `name` field in **both** files, then `npm run build`.
- [ ] **4. Playtest.** `npm run dev` installs the app to your playtest
      subreddit and serves live changes. Create a game post from the
      subreddit's mod menu — **"Create a Shadow Boxing post"** — then open
      it in the Reddit mobile app and play a full run: check the whole game
      fits one screen with no scrolling, and try the center
      START / PAUSE / RESUME / HOME button.
- [ ] **5. Publish.** When it plays right: `npm run launch` — this builds,
      typechecks, lints, uploads the app, and submits it for Reddit's
      review/listing.
- [ ] **6. Install it** on the real target subreddit(s) from the app's page
      on developers.reddit.com, and create the first public post from the
      mod menu.

No secrets or API keys are needed anywhere in this project.
