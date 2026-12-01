# Cloud9 Flick Shot — AI Workflow Story

**Hackathon:** Cloud9 x JetBrains: Sky's The Limit 2026, Category 3 — Event Mini Game
**Tool:** Junie CLI v26.9.7 (JetBrains), model Gemini 3.7 Flash via JetBrains AI
**When:** 1 December 2026 (rebuilt in one session; the scaffold was written 25 Nov 2026)
**License used:** JetBrains AI Ultimate trial, valid through 31 Jan 2027 (no
payment method on file — nothing can be charged)

## Why Junie CLI, not the IDE

The developer has no PC — only a phone and a tablet — and the rebuild ran on
a headless Linux VM. WebStorm is a graphical IDE: it cannot run without a
display, so the GUI route was never available. JetBrains Air likewise lives
inside the IDEs, not as a standalone tool. Junie CLI was the JetBrains tool
that could actually do the work here: it runs in a terminal, reads and edits
the repo, runs checks, and commits.

## What the AI did

Two tasks, given in order, each committed and pushed separately:

1. **Review + polish** (commit `f5e166c`). Junie read `game.js`,
   `index.html` and `style.css` and found real bugs the scaffold had:
   timer race conditions in the countdown and idle handlers, hit
   registration failing on fast flicks during target spawn-in, targets
   spawning behind the HUD, and scroll cutoff on smaller screens. It fixed
   them, then polished the HUD, the 3-2-1-GO countdown, the results screen
   and player transitions, keeping instant reset working. It verified the
   result with `node --check`.
2. **Reaction Drill mode** (commit `f346612`). A second mode added without
   breaking the main 60-second trainer: one target at a time after a
   randomized 1,000–2,500 ms delay, 5 trials, per-click latency measured
   in milliseconds, false-start penalties, and an end screen with average,
   best, worst and a rating. Includes a menu mode selector and dynamic HUD
   / score labels; the local top-10 leaderboard stays exclusive to the Aim
   Trainer.

Total Junie usage for the rebuild: ~0.47 credits across both tasks.

## What the human did

- The game concept, design and rules (60-second sessions, combo scoring,
  local leaderboard, attract mode, booth-first constraints).
- The original scaffold: `index.html`, `style.css`, `game.js`, attract mode,
  README and methodology (25 Nov 2026).
- The rebuild brief: exact tasks, hard constraints (static site, no build
  step, no new dependencies, GitHub Pages, mouse-only, fully offline).
- Authentication: the JetBrains account, the trial-code redemption, and the
  Google phone-verification steps the CLI could not do itself.
- Verification: an independent Playwright end-to-end run of the finished
  build (both modes, real clicks via canvas pixel scan, zero console/page
  errors) — see METHODOLOGY.md §4. The human also reviewed every commit
  before it stayed on master.
- The demo video and the Devpost submission (still to do).

## What we did not do

- No WebStorm GUI was used, and none is claimed.
- No `.idea`, `.junie` or `.air` folder is committed: Junie CLI keeps its
  state outside this repository, so no `.junie` folder exists here — and
  fabricating one as "evidence" would be dishonest. The rebuild is
  evidenced by commits `f5e166c` and `f346612` and by this file.
- No AI-generated video, images or audio are in the game. All visuals are
  drawn in code (Canvas gradients); all sounds are WebAudio blips generated
  in code.
