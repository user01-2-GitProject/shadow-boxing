# Shadow Boxing — played with your head (camera head-turn controls)

Design draft — Jimmy + iggy, 2026-10-28. Status: prototype BUILT 2026-10-28 (Muse web artifact, slug `shadow-boxing-for-real-mode`, display name "Shadow Boxing"). Audit verified the full loop in controls mode; live camera tracking could not be exercised in the audit sandbox (no camera, CDN blocked there) — Jimmy's phone is the first real head-tracking test.
Jimmy's pitch: "a mode where the front camera turns on and they have to play for real."

**NAMING RULING (Jimmy, 2026-10-28): there is no mode and no mode name.**
Head-turn play isn't a special mode — "that's just how it's played." Camera
head-turning is the game's native input. Players who can't or won't use a
camera can switch to on-screen controls with a toggle; that's an input
option, not a second mode.

## The idea in one line

The rival points. You turn your **actual head** — left, right, up, down.
If your face ends up looking the way he pointed, you're caught. Just like the playground.

## Where it can live

- **Web version (pawating site / web pilot): YES.** Browser camera + on-device
  face tracking (MediaPipe Face Landmarker, WASM). All processing on the
  player's phone/computer — no video is recorded, streamed, or uploaded. Ever.
- **Reddit / Devvit: NO camera** — the Devvit sandbox can't grant camera access,
  so the Reddit build is controls-only by platform necessity. Split works in
  our favor: Reddit post = the demo; our site = the game as it's meant to be played.

## Core loop

1. Camera on, face found, neutral "ready" pose.
2. Rival points (L / R / U / D) with the usual chant timing.
3. Player physically turns their head. The game timestamps the moment the
   head **crosses the commitment angle** (see Fairness), not when the turn finishes.
4. Match the point (or never commit at all) = caught, lose a heart.
   Anything else = dodge, score as usual (+10 / Sharp +25 / Lightning +50,
   re-based timing bands for real necks).

## Tracking design

- **Signal:** head yaw (L/R) and pitch (U/D) from face landmarks — nose tip
  position relative to the eye line and face oval. No cloud, ~30–60 fps on a phone.
- **Two zones per direction (hysteresis):**
  - *Dead zone* around center — small movements, nods, and wobble don't count.
  - *Commit zone* beyond a personal angle (roughly ±18–20° yaw to start) —
    crossing it locks in that direction for the round.
- **Hold requirement:** direction must stay past the commit angle ~70 ms so a
  shake or sneeze can't register a look.
- **Live feedback:** a small "your head" arrow/ghost on screen mirrors the
  detected direction in real time, so the player always knows the camera
  sees them. (This is also the face-direction indicator from the tap game.)

## Calibration — "the Dojo"

First run (and on demand), 10 seconds, the rival demonstrates:
look at me → turn left → right → up → down. The game records the player's
own comfortable turn angles and sets personal commit thresholds from them.
Handles stiff necks, glasses, beards, and weird lighting without punishing anyone.
Practice rounds with no hearts lost live here too.

## Fairness rules (the important part)

- **Real necks are slower than thumbs.** Head mode gets its own difficulty
  curve: window opens ~1,100 ms, floor ~700 ms, tightens per dodge as usual.
- **Can't see you = nobody's fault.** If tracking confidence drops mid-round
  (dark room, face leaves frame briefly), the round is **void** — replayed,
  no heart lost. The game never catches you on a guess.
- **The coward's dodge: 📌 PINNED (Jimmy, 2026-10-28).** Open question: what
  happens when a player turns so far the camera loses their face entirely —
  legal dodge (pays badly) or caught? NOT decided; design and build proceed
  without it. Interim prototype behavior: face lost = void round (same as a
  confidence drop). Revisit once the rest plays well.
- **Freeze = caught**, per the published rule: no commit by window's end, caught.

## The flip round (every 5 dodges, you point)

Player "points" with their head: turn and hold a direction to call it,
then the rival reveals his look. He looks where you called = you catch him, +250.
Same input, no hands needed, the whole mode stays head-only.

## Privacy (say it on the tin)

- All face tracking runs **on the device**. No frames leave it, nothing is
  stored, there's no account and no upload.
- Camera permission asked in plain words with a one-line promise, and
  **tap mode stays one tap away** — declining the camera never locks anyone out.

## Fallbacks & edges

- No camera / permission denied / old device → seamless offer of tap mode.
- Pitch (up/down) is noisier than yaw → wider commit angles for U/D, tuned in calibration.
- Multi-face in frame → track the largest/closest face; if two faces keep
  swapping, void the round like a confidence drop.

## Build sketch

- MediaPipe Tasks Vision (FaceLandmarker) via CDN, WASM, static site — no
  server, no backend, fits the existing pawating-web pilot.
- Pose math from landmark geometry; per-round state machine reuses the tap
  game's round/scoring engine with a new input adapter (head pose in,
  direction + crossing timestamp out).
- First milestone: calibration + 4-direction rounds on the web pilot,
  tap-game scoring, no flip round. Then tune the window against real necks.

## Open calls for Jimmy

- ~~Name~~ — RESOLVED 2026-10-28: no name, no mode. Head-turning is just how it's played; controls are a toggle.
- Coward's dodge: 📌 PINNED 2026-10-28 (see Fairness). Decide later.
- Flip round in v1, or ship pointing-only first? (Prototype v1: pointing-only.)
