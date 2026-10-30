# Shadow Boxing — head-play prototype: playtest notes & reminders

Created 2026-10-28 (Jimmy + iggy). Design: `for-real-mode-design.md` (same folder).
Prototype: Muse web artifact, slug `shadow-boxing-for-real-mode`, name "Shadow Boxing".
Source note: the prototype currently lives in the artifact; it is NOT in a repo yet.

## Waiting on Jimmy: the playtest verdict

Jimmy plays it on his phone (first real camera test — the audit sandbox had
no camera) and reports how it FEELS. Checklist:

- [ ] Do turns register when they should — no missed looks, no phantom ones?
- [ ] Did the Dojo set comfortable commit angles, or do you have to crank your neck?
- [ ] Window speed: 1,100 ms opening shrinking to 700 — too kind? too cruel?
- [ ] Does the freeze-frame on a catch make the rule click (his point vs your look)?
- [ ] Controls toggle: fine as the fallback?

Verdict goes here when he gives it:

> (pending)

## Open decisions (do not resolve without Jimmy)

- **Coward's dodge — 📌 PINNED 2026-10-28.** Turning fully away so the camera
  loses your face: legal dodge or caught? Interim behavior: face-lost = void round.
- **Flip round** (every 5 dodges, player points with a head-hold): in a later
  version, or skip? Prototype v1 is pointing-only.
- **Repo**: DECIDED 2026-10-28 — Jimmy left it to iggy ("i'll leave up to you
  to decide"); iggy's call: **note now, repo after a good playtest verdict.**
  If the feel is off and the input layer gets rebuilt, the repo gets the
  rebuilt version, not the rough draft.

## If the verdict is good — next steps

1. Create the repo (user01-2-GitProject), export the artifact to a single
   HTML as the seed commit.
2. Port into `pawating-web/` and deploy so it lives on our own site
   (Reddit build stays controls-only — no camera in Devvit).
3. Then: rival personalities pass (Baek feints, Seo speed, Bandi fumbles)
   and the tap game's face-direction indicator, per the 2026-10-28 brainstorm.
