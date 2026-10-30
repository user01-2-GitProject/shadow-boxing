# Shadow Boxing

The ISH game — call your shot, beat the rival's tell. Built by Pawating.

## Layout

- `reddit/` — the Reddit Devvit app (TypeScript). Live as v0.0.4 on r/ShadowBoxingGame and r/shadow_boxing_dev.
  - `src/client/game/` — the game itself: `ShadowBoxingGame.tsx`, `engine.ts`, `personas.ts`, `RivalFace.tsx`, `sound.ts`
  - `src/server/` — Devvit server side (post creation, routes, triggers)
  - This source includes the mobile-popup fix (score/ISH bubbles moved out of the play field) that has NOT shipped yet — it is the pending v0.0.5.
- `pawating-web/` — the standalone web pilot (plain HTML/CSS/JS PWA). Icons under `icons/` are not in git (binary transfer limit) — they live in the working copy.

## Game law

- Reaction window: **700 ms opening, 350 ms floor** (Jimmy's playtest tuning, locked 2026-10-27). Don't retune without asking.
- Brand: Key #E01F26 / Base #0D0D0D / Pin #8C6D1D.

## Mission

1. Improvements to the game (Codex's brief, from Jimmy).
2. Build a **Telegram Mini App** version of the game, to be added to our Telegram bots. The game logic in `reddit/src/client/game/` is the reference implementation — port the feel, not just the look.

## Notes

- `reddit/package-lock.json` is not in git (too large for the transfer route) — run `npm install` in `reddit/` to regenerate it.
- The canonical Devvit project also lives on Jimmy's rig at `~/shadow-boxing-reddit`; this repo is now the shared source of truth for future work.
