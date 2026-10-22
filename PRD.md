# glass-rep-counter — PRD

- **What:** Workout rep counter for glasses: big-number HUD, audio rep cues, sets/rest timer.
- **Platforms V1:** phone-companion PWA (600×600 HUD) + Android companion; degrade to
  audio-only on non-display glasses. Targets: phone-companion, Brilliant Labs Frame.
- **Stack:** vanilla HTML/CSS/JS, no build tools (same as existing 10 apps). Reuses
  WEARABLES `shared/av-protocol.js` pattern via BroadcastChannel `av-glass`.
- **Protocol cmds:** `setExercise {exercise}`, `resetReps`, `ping` (extends
  `commands.json` glass-workout-form family).
- **Privacy:** no camera, no mic, no accounts in V1. All state in localStorage.
  Wellness/fitness, **not medical**.
- **Milestones:** M1 PWA shell + counter + sets (this pass) → M2 rest timer + TTS cues →
  M3 extension/isolated-Android target + store listing.
