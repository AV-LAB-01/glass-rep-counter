# glass-rep-counter — Store asset prompts

Generated 2026-10-28. Every feature below was read in the actual source (`index.html`, `app.js`, `styles.css` header, `manifest.json`, `PRD.md`, `STORE-LISTING.md`). Features not in the code are not described anywhere in this file.

## Device and HUD resolution

- **HUD viewport: 600×600.** Verified in code: `styles.css` ("HUD styles (600x600)", `body { max-width: 600px }`) and `PRD.md` ("phone-companion PWA (600×600 HUD)").
- **Target devices (from `PRD.md`):** phone-companion PWA plus Brilliant Labs Frame; degrades to audio-only on non-display glasses. `index.html` also carries `mrbd-web-app-capable` (Ray-Ban Display web runtime) and `ISSUES.md` lists an on-glasses check on "Frame / Ray-Ban Display web runtime".
- **Native display panel resolution of the glasses: unverified** — no code states it. All HUD frames below are composed at 600×600, which is the verified in-app viewport.

## Brand colours (verified)

- Dark base `#0F172A`, white `#FFFFFF` text, accent lime `#A3E635` (theme colour in `manifest.json` + `index.html`). Font: system-ui. Giant rep numeral readable at arm's length (`BRAND.md`). Wellness, not medical, disclaimer shown in app.

## 1. App icon 1024×1024 (and 512×512)

- **File:** `store-art/generated/icon-1024.png` — **1024×1024** PNG. The 512×512 master (`icon-512.png` / `store-art/icon-kit-512.png`) can be a straight bilinear downscale of the 1024; regenerate separately only if edge detail is lost.
- **Shows:** dark rounded-square tile on `#0F172A`; a single giant lime `#A3E635` numeral "7" filling most of the tile, with a thin lime tick ring arcing around it. One idea, readable at 48 px. No text other than the numeral. The app logo is an "AV monogram + counter icon" per `BRAND.md`; the numeral treatment matches the in-app giant numeral.
- **ComfyUI prompt (SDXL or Flux), portrait/aspect 1:1, 1024×1024:**
  - Positive: `flat vector app icon, dark navy square tile #0F172A, oversized bright lime green numeral 7 #A3E635, thin circular progress tick ring, minimal high-contrast smart-glasses HUD style, 2-colour palette, crisp edges, centred composition, no lens distortion`
  - Negative: `photo, gradients, 3d bevel, drop shadow clutter, text other than the numeral, trademark logos, brand names, busy background, watermark`
  - Aspect: 1:1. Seed note: run with a fixed seed (e.g. 7) for batch consistency; only vary the seed if the first 4 are unusable, never mid-set.
- Status: 1024 not on disk; 512 exists (`icon-512.png`), contents unverified this pass.

## 2. HUD mock frames — 600×600 captures

These frames all render from the real app in a browser, so they are **captures, not ComfyUI prompts**. Shot list for each below; render each at an exactly 600×600 px browser window (Chrome DevTools device toolbar or a 600×600 popup), sign in is not needed, state is local.

- **File:** `store-art/hud-frame-01-idle.png`, **600×600**. **Idle start screen.** Header "REP COUNTER" + clock, exercise dropdown (Push-ups default), rest picker (60 s), neutral phase label "Push-ups", giant numeral "0", set line "Set 1 · 0 total", primary lime "+1 REP" button.
  Capture: fresh localStorage → open `index.html` at 600×600 → screenshot immediately after load.
- **File:** `store-art/hud-frame-02-counting.png`, **600×600**. **Mid-set count.** Same screen after tapping "+1 REP" 12 times (or pressing Space 12×): numeral reads 12, status line empty, progress bar at rest position. Numeral in `#A3E635`.
  Capture: press Space 12 times → screenshot.
- **File:** `store-art/hud-frame-03-rest.png`, **600×600**. **Rest timer.** Tap "NEXT SET" after a few reps: phase label "REST", numeral class `resting` counting down (capture with ~40 s showing, e.g. 00:40), set line "Set 2 · done — next set coming up", NEXT SET button now "SKIP", +1 REP/−1 disabled.
  Capture: Space 5×, tap NEXT SET, wait for ~00:40, screenshot.
- **File:** `store-art/hud-frame-04-history.png`, **600×600**. **Set history panel.** After two sets completed, tap HISTORY: panel rows "Set 1 · 4 reps · 4 total", "Set 2 · 5 reps · 9 total" etc.
  Capture: run two short sets (5 and 4 reps via Space + NEXT SET), tap HISTORY, screenshot.
- **File:** `store-art/hud-frame-05-setup.png`, **600×600**. **Exercise + rest setup.** Rest picker adjusted to 90 s, exercise dropdown open on Squats, SOUND: ON / VOICE: ON toggles visible.
  Capture: tap rest "+" twice, focus/open exercise select, screenshot.

Camera/mic feature claims: none, V1 has neither — do not add camera or POV framing to any frame.

## 3. Lifestyle hero 1920×1080

- **File:** `store-art/generated/lifestyle-hero-1920x1080.png` — **1920×1080** PNG.
- **Shows:** a person mid-squat in an ordinary home living room, wearing slim display smart glasses showing a small bright floating square HUD overlay with a large lime numeral; natural morning light, shallow depth of field. Readable "7" on the HUD suggestion implies the numeral; keep any HUD text to ≤6 words.
- **ComfyUI prompt (SDXL/Flux), 16:9, seed note as above:**
  - Positive: `photorealistic lifestyle scene, person doing a squat in a bright home living room, slim black smart glasses with rows of tiny camera-free sensors, small floating minimal HUD overlay showing a large lime green numeral, high contrast white-on-dark interface, natural window light, shallow depth of field, candid documentary photography, 35mm`
  - Negative: `deformed hands, extra limbs, readable brand logos, trademarked eyewear names, watermarks, text paragraphs, camera lenses on glasses, cluttered HUD, blue interface glow clichés`
  - Aspect: 16:9. Seed note: lock seed; only the HUD overlay may need in-painting to match `#A3E635` on `#0F172A`.
- Note: HUD content is a stylised illustration of the real numeral view, generate then fetch real detail; status pending.

## 4. Social card 1200×630

- **File:** `store-art/generated/social-card-1200x630.png` — **1200×630** PNG (matches og squares used by the other apps).
- **Shows:** dark `#0F172A` background, giant lime numeral "12" as the focal point, secondary text "Set 3 · rest 0:45" from the store-listing caption vocabulary, small glasses outline. On-image caption from `STORE-LISTING.md` screenshots is already ≤6 words.
- **ComfyUI prompt:**
  - Positive: `flat minimalist product graphic, dark navy background, oversized lime green numeral, small line-art smart glasses glyph, generous negative space, high contrast, crisp typography`
  - Negative: `photo textures, extra text lines (2 words max beyond the numeral), gradients banding, logos, watermark`
  - Aspect: 1200:630 (crop 16:9 render or direct W/H in ComfyUI). Seed note: reuse lifestyle seed family for palette coherence.
- Suggested on-image words: `12` / `Set 3 · rest 0:45` (both from the listing). Status pending.

## 5. Page hero 1600×900 (aeternusvita.io)

- **File:** `store-art/generated/page-hero-1600x900.png` — **1600×900** PNG.
- **Shows:** wide composition: left = big lime numeral over a set bar; right = the squat-lifestyle crop. Space at top-left reserved for the site's own headline; do not bake headline words in.
- **ComfyUI prompt:**
  - Positive: `wide flat editorial hero layout, dark navy canvas, lime green oversized numeral left, photographic home-workout scene right, thin lime accent rule, no headline text, high contrast, generous margins`
  - Negative: `baked-in headlines, logos, trademark names, clutter, watermark`
  - Aspect: 16:9 with 15% right-rim safe area. Seed note: same seed family as social card.
- Status pending.

## Summary table

| Asset | Size | Prompt or capture | Status |
|---|---|---|---|
| icon-1024.png | 1024×1024 | ComfyUI prompt §1 | Not on disk |
| icon-512.png | 512×512 | Downscale of 1024 | On disk (existing 512, contents unverified) |
| hud-frame-01-idle.png | 600×600 | Capture §2 (shot list) | Not captured |
| hud-frame-02-counting.png | 600×600 | Capture §2 | Not captured |
| hud-frame-03-rest.png | 600×600 | Capture §2 | Not captured |
| hud-frame-04-history.png | 600×600 | Capture §2 | Not captured |
| hud-frame-05-setup.png | 600×600 | Capture §2 | Not captured |
| lifestyle-hero-1920x1080.png | 1920×1080 | ComfyUI prompt §3 | Pending |
| social-card-1200x630.png | 1200×630 | ComfyUI prompt §4 | Pending |
| page-hero-1600x900.png | 1600×900 | ComfyUI prompt §5 | Pending |

Existing gated shots awaiting capture line up with `store-art/README.md`: "screenshots pending (human: device screenshots)". No trademarked names appear in any prompt.
