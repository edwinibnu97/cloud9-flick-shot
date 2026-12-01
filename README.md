# Cloud9 Flick Shot

A 60-second aim trainer mini game built for the **Cloud9 x JetBrains: Sky's The Limit Hackathon 2026** — **Category 3: Event Mini Game**.

Click the glowing targets as fast and accurately as you can. Chain hits to build your combo — a miss resets it. One session lasts exactly 60 seconds, then the score screen shows your accuracy, hits and best streak, and your score joins the local top-10 leaderboard.

## Play

- **Live demo:** https://edwinibnu97.github.io/cloud9-flick-shot/
- **How to play:** Click / tap the glowing targets. Hits score points (bigger combo = more points). Clicking empty arena counts as a miss and resets the combo.
- **Session:** 60 seconds, mouse-only (touch works too), no tutorial, instant reset between players — built for repeated booth play.
- **Leaderboard:** Top 10 scores are saved in the browser's `localStorage` — fully offline, no Wi-Fi needed, no account, no server.

## Run locally

No build step, no dependencies. Any static server works:

```bash
# Python
python3 -m http.server 8000
# then open http://localhost:8000

# or Node
npx serve .
```

Or just open `index.html` directly in a browser (sound needs a user gesture first, which the Start button provides).

## Stack

- HTML5 Canvas + vanilla JavaScript (single-page static site)
- CSS for the menu / HUD / score screens
- WebAudio blips for sound effects (generated in code, no audio files)
- All artwork is drawn in code (Canvas gradients) — no third-party assets, no Riot/VALORANT/League of Legends names or assets

## Project status

The core loop features two playable modes:
1. **Aim Trainer (60s):** Fast-paced multi-target flick trainer with combo multipliers, accuracy tracking, and local top-10 leaderboard.
2. **Reaction Drill:** Single-target reaction speed benchmark measuring reaction time per click with average, best, worst, and rating analysis.

Done: idle attract mode (auto-playing demo behind the menu + blinking "CLICK TO PLAY" hint; score screen idle return), Reaction Drill mode, methodology write-up ([METHODOLOGY.md](METHODOLOGY.md)), AI workflow story ([AI_SHOWCASE.md](AI_SHOWCASE.md)), and the demo video — [watch on YouTube](https://youtu.be/PEc7Byd4uj0) (54 s).

**Note on tooling:** the scaffold (25 Nov 2026) was built with a standard code editor because the JetBrains trial codes had not arrived yet. The codes arrived 30 Nov 2026 and the project was rebuilt on 1 Dec 2026 with **Junie CLI v26.9.7** (model Gemini 3.7 Flash) — not WebStorm GUI, which cannot run headless. See [AI_SHOWCASE.md](AI_SHOWCASE.md) for the full story. Junie CLI keeps its state outside the repo, so no `.junie` folder exists to commit, and none was fabricated.

## License

MIT — see [LICENSE](LICENSE).
