# AGENTS.md — glass-rep-counter

## What it is
A workout rep counter for glasses: big-number HUD, sets, rest timer, TTS/audio rep
cues and set history. Targets phone-companion PWA and Brilliant Labs Frame; degrades
to audio-only on non-display glasses. Wellness/fitness, **not medical**. Source: `PRD.md`.

## Stack and layout
Vanilla HTML/CSS/JS PWA, no dependencies, 600×600 HUD, `mrbd-web-app-capable`.
- `index.html` — HUD shell; `app.js` — counter, sets, rest timer, TTS cues, history,
  BroadcastChannel `av-glass` protocol (`setExercise`, `resetReps`, `ping`).
- `styles.css`, `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`.
- `build.js` — dependency-free build to `dist/`; also writes `dist/demo.html` (identical
  copy of `index.html`, since the manual counter is the sensor-free demo) and asserts
  every local src/href, manifest path and SW asset resolves.
- `tests/` — `app.test.js`, `browser.test.js`, `offline.test.js`.
- `content/` — placeholder only (`content/README.md`); preset programmes not written.
- `store-art/`, `ASSET-PROMPTS.md`, `STORE-LISTING.md` (draft).

## Run, build, test
- `npm test` → `node --test tests/*.test.js`.
- `npm run build` → `node build.js`.
- No serve script and no dev server on disk — serve `dist/` with an existing static
  server (e.g. copy the pattern from a sibling Glass project); do not invent a new tool.
- Open `dist/index.html` (or `dist/demo.html`) directly; no camera or mic is needed.

## Current state
- `npm test`: 28 passed / 0 failed; `npm run build` succeeds (8 files in `dist/`) — verified 2026-10-28.
- Works (M1+M2): manual counter, sets, rest timer, TTS/audio cues, set history,
  localStorage persistence, protocol bus without echo loops, responsive HUD,
  wellness disclaimer, relative PWA paths, scoped offline cache.
- Not built: M3 extension / isolated-Android target; Chrome-extension companion wiring;
  i18n beyond English; demo video. `status.json` still says `"demo":"none"` even though
  `dist/demo.html` is generated.
- Git repo with origin `git@github.com:AV-LAB-01/glass-rep-counter.git` (private); 2 commits.
- Phone/glasses rendering and real audio are unverified (simulated DOM only). `SOUL.md` absent.

## Next 3 steps
1. Human: open the built page on a phone, then Frame / Ray-Ban Display; check audio cues.
2. Fix `status.json` and `checklist.md` to match reality (M1/M2 done, demo exists).
3. M3: extension/isolated-Android companion, or i18n, whichever the hub prioritises.

## Human-only
Device legibility/audio test; Meta invite-channel or store account and submission;
privacy review before any mic/camera addition (V1 has neither); publishing.

## Rules
Code changes follow `D:\AV-HUB\HUB-DASHBOARD\HUB-OPS\fleet\rules\PONYTAIL.md`.
Hub rules: `D:\AV-HUB\HUB-DASHBOARD\HUB-VRXR\GLASS\AGENTS.md`.
Secrets (`CREDENTIALS.md`, `.env*`, keys) are gitignored — never commit or print them.
