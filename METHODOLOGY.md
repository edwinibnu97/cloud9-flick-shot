# Cloud9 Flick Shot — Methodology

**Project:** Cloud9 Flick Shot — a 60-second aim trainer mini game
**Hackathon:** Cloud9 x JetBrains: Sky's The Limit Hackathon 2026
**Category:** 3 — Event Mini Game
**Demo:** https://edwinibnu97.github.io/cloud9-flick-shot/
**Repository:** https://github.com/edwinibnu97/cloud9-flick-shot

## 1. The problem

Event booths are a hostile environment for a game. The audience is a queue of
people who have never seen the game before, each of them gets one short turn,
there is usually no reliable Wi-Fi, and nobody reads instructions. A booth
mini game therefore has to solve four problems at once:

1. **Instant understanding** — a passer-by must know what to do within
   seconds, with no tutorial.
2. **Fast player turnover** — one session must end cleanly and the next player
   must be able to start immediately, with no leftover state.
3. **Replayability in under 3 minutes** — a short, complete loop that invites
   one more try, and a reason to compare scores with the people around you.
4. **No infrastructure** — no accounts, no server, no network dependency.

## 2. Approach

We built a single-screen aim trainer: glowing targets appear at random in a
dark blue arena and the player clicks them as fast and accurately as possible
for exactly 60 seconds. The design decisions follow directly from the four
problems above:

- **60-second sessions.** Short enough for a queue, long enough for a real
  skill gap to show. The session length is fixed and visible in the HUD.
- **Mouse-only controls, no tutorial.** The only interaction is clicking a
  target. The menu explains the game in one sentence; the attract mode (see
  below) demonstrates it without words.
- **Instant reset.** "Play Again" goes straight back to the 3-2-1-GO
  countdown. No state carries over between players except the shared local
  leaderboard.
- **Local leaderboard, no Wi-Fi.** The top 10 scores are stored in the
  browser's `localStorage`. It works fully offline, needs no account and no
  server, and it is exactly what a booth crowd needs: a visible ranking to
  beat.
- **Attract mode.** When nobody is playing, the menu screen runs an automatic
  demo behind it: targets keep spawning and "shoot" themselves with the same
  burst and floating-score effects as a real hit, and a blinking
  "CLICK TO PLAY" hint invites the next player. The screen never looks dead,
  and a passer-by learns the mechanic by watching. Attract mode stops
  cleanly the moment a round starts, and the score screen returns to it
  automatically after 20 seconds of inactivity.
- **Original art only.** Every visual is drawn in code (Canvas gradients,
  glows, particles). No third-party assets, and no VALORANT / League of
  Legends names or artwork.

## 3. How the game works

- **Targets.** Spawn at random positions (26–52 px radius, max 3 on screen).
  Spawn interval tightens from 720 ms to 420 ms and target lifetime shrinks
  from 1150 ms to 770 ms as the round progresses, so the last seconds are
  the hardest.
- **Scoring.** A hit is worth 100 points plus 10 per combo level (combo
  capped at +200). Chained hits without a miss build the combo; clicking
  empty arena counts as a miss and resets it. The HUD shows score, time,
  combo multiplier and hit count.
- **End of round.** The score screen shows total points, accuracy, hits,
  misses and best streak. The player can save the score to the local top 10
  under a short tag, play again instantly, or go back to the menu.
- **Reaction Drill (second mode).** One target appears at a time after a
  randomized 1,000–2,500 ms delay, for 5 trials. Each click is timed
  precisely in milliseconds; a click before the target appears is a
  false start and penalized. The end screen shows average, best, worst and
  a rating (e.g. EXCELLENT). The local leaderboard stays exclusive to the
  60-second Aim Trainer. The menu offers a mode selector before starting.
- **Feedback.** Hit bursts (particles), floating "+points" text, and
  WebAudio blips generated in code — no audio files. A mute toggle is in
  the top bar. The game also works with touch (pointer events).

## 4. Technology

- **Stack:** HTML5 Canvas + vanilla JavaScript, plain CSS. Single-page
  static site, no dependencies, no build step, no server.
- **Hosting:** GitHub Pages (free). The game runs entirely in the browser,
  so judges can play it from the demo link with no install.
- **Testing:** Playwright end-to-end smoke tests — menu → countdown →
  real hits detected by canvas pixel scan → score screen → save score →
  Play Again, plus attract-mode verification (targets spawn and auto-shoot
  on the idle menu, score screen returns to the menu after 20 s idle).
  After the Junie rebuild (1 Dec 2026) the full loop was re-verified
  locally against both modes: Aim Trainer (hit registered on first click,
  110 points, 100% accuracy, leaderboard save, Play Again) and Reaction
  Drill (5/5 trials, average 202 ms, best 138 ms, worst 265 ms, rating
  EXCELLENT). Zero console/page errors in both runs.

## 5. Tooling — an honest note

The scaffold (25 Nov 2026) was written with a standard code editor: the
free JetBrains trial codes for this hackathon had **not arrived yet** at that
point, so no JetBrains tool was used for it.

The codes arrived on 30 Nov 2026 (All Products Pack + JetBrains AI
Ultimate, each valid through 31 Jan 2027, no payment method on file), and
the project was **rebuilt on 1 Dec 2026 with Junie CLI v26.9.7** (model:
Gemini 3.7 Flash via JetBrains AI), running headless on a Linux VM — see
[AI_SHOWCASE.md](AI_SHOWCASE.md) for the full workflow story. Two commits
came out of that rebuild:

- `f5e166c` — review + polish: fixed timer race conditions in the
  countdown and idle handlers, hit registration on fast flicks, targets
  spawning behind the HUD, scroll cutoff on small screens; polished HUD,
  countdown, results screen and player transitions.
- `f346612` — added the Reaction Drill mode with a menu mode selector.

What we did **not** use, and do not claim: **WebStorm GUI**. WebStorm is a
graphical IDE and cannot run headless on a server, and the developer has no
PC — only a phone and a tablet — so the GUI route was never available.
JetBrains Air likewise lives inside the IDEs, not as a standalone tool.
Junie CLI was the JetBrains tool that actually did the rebuild.

There is no `.idea` / `.air` folder to commit, and Junie CLI did not create
a `.junie` folder inside this repository (it keeps its state outside the
repo), so none is committed. We do not fabricate tooling-evidence folders:
the rebuild is evidenced by the two commits above and by this write-up.

## 6. What remains before submission

- Demo video (≤ 3 minutes, public on YouTube, English on-screen captions) — **done 1 Dec 2026:** `demo-video.mp4`, 54 s, 1280×720, 1.4 MB, committed (e61e5d9). Recorded with Playwright (real gameplay, no voiceover), English captions baked in, end card with demo + repo links. The Reaction Drill segment was re-recorded with human-paced clicks (avg 413 ms, best 364 ms) so the numbers look realistic. **Uploaded by the user 1 Dec ~15:57 ✅ — https://youtu.be/PEc7Byd4uj0 — verified live: title + full description (demo + repo links) correct, no stray backticks.** YouTube advanced verification (video selfie) submitted ~15:55, review up to 24 h — links in the description become clickable after approval.
- Final Devpost submission (Category 3) before the deadline. — **SUBMITTED ✅ 1 Des 2026 ~16:35:** https://devpost.com/software/cloud9-flick-shot (ID 1328940, 5/5 steps, solo, Category 3 Event Mini Game, bonus prize Yes with AI_SHOWCASE.md). Public page verified live (title, tagline, YouTube embed PEc7Byd4uj0, demo + repo links, full description). Editable until 12 Jan 2027 14:00 EST. Judging 27 Jan–3 Feb 2027 PT; winners ~8 Feb 2027.
- Done since the scaffold: the JetBrains rebuild (Junie CLI, 1 Dec 2026)
  and the optional Reaction Drill mode.
