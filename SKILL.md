---
name: roblox-shorts
description: Use when someone asks to make a Roblox short, a Roblox story video, an "In this town" video, a blocky game-world story short for YouTube Shorts, TikTok or Reels, or says "make me a roblox story". Also use to set up, voice, preview, fix or re-render one of these videos, with free Indonesian narration (external TTS + import) or the person's own audio. Version 4.2.0 (cpu-vivid preset, clean licences; see CHANGELOG.md).
---

# Roblox Shorts Skill (blocky 3D shorts) — Nbill27 edition

> Kit: this repository (MIT, elbilll and contributors; Nbill27 edition; keep MIT
> attribution). A video project is a **copy of `template/`** in its own project folder,
> never work inside the kit folder itself.
> Node 20+ is required: do **not** run `template/install/node.sh`/`node.ps1` unless
> Node is actually missing and the user approves the install. Deps are pinned (`package-lock.json`,
> `npm ci`, audit on); first install is ~550 MB total (packages ~134 MB + Chrome ~413 MB).

A vertical story short in a blocky game world: block avatars with pixel faces, a world that is
different every time (suburb, meadow, town square, shop street, rooms, a place built from a free
3D kit, or the 116 bundled GLB models), people walking and cars driving, word captions, an
Indonesian narrator voice, music and real scene sounds. Everything is drawn in code by the
three.js engine in `template/`. No Roblox Studio, no Blender, no coding for the person.

## Standing rules (never bend these)

1. **Narrator mode is the default.** Only the narrator speaks. Characters act and emote but
   **never lip-sync / mouth along with the voice-over** — do not call `d.talk()`/`c.speak()` on
   them. Lip-sync is only for a character who explicitly speaks a quoted line, and then only
   that character, only for that line.
2. **Expressions change per beat and must read at shot scale.** Every character gets a face that
   matches the moment (not a flat repeated default), with a face close-up where faces are small
   or the beat peaks. Audit every beat (step 6).
3. **VO–action sync, line by line.** Every narration line must have matching visible action on
   the word that names it. Audit every line before rendering (step 6).
4. **Real, clearly audible scene sounds.** If the narration names a sound (klakson, peluit,
   tawa, rem, gigitan, hujan…), that real sound plays at that word — `car_horn`,
   `police_whistle`, `group_laugh`, `brake_squeal`, `bite_crunch`, `rain_patter`, `thud_big`,
   `sparkle_pop` (synthesized in-kit, original). Never a generic pop/ting buried under music.
   Music ducks under VO (−3 dB) and under named scene sounds (−5 dB). Unknown sound name =
   hard error, never silence.
5. **Pace 150–165 wpm** for Indonesian narration, everywhere (script, TTS, captions).
   Words ≈ seconds × 2.6 (30 s ≈ 78, 45 s ≈ 117, 60 s ≈ 156 words).
6. **Lite first:** deliver the ≤3 MB lite (360×640) first, then the 1080×1920 30 FPS master,
   contact sheet, script/VO text and asset audit. Disclose any internal-render upscale
   (cpu-fast renders 720 internal, master upscaled to 1080).
7. **Asset-first:** audit AVAILABLE / MODIFY / MISSING before animation; create missing assets
   first in the kit's blocky/GLB medium (AI image generation allowed for 2D), QC with previews,
   keep them reusable with a manifest. Never substitute ugly primitive shapes for a missing asset.
8. **Free route only by default:** no paid APIs, no unverified downloads, no hidden uploads.
   A key in `.env` never auto-selects a paid provider; forced alignment never uploads without
   explicit opt-in (`--align elevenlabs`). Saydi (script text POSTed to voice.saydi.ai,
   English-default) only with explicit user approval for that send.
9. **Motion audit:** every visible element must intrinsically move (wheels turn, horse legs,
   flags, steam…); nothing slides or stands frozen. Check stills a second apart.

## Town-rule template (4.1.0)

The proven short form of the town rule: **one impossible rule stated in the first line ->
consequences escalate with a counted number (1 -> 100 -> 1000) -> a punchline reveal
(usually a giant animal) -> a new rule.** ~40–55 s, 12 beats, hook in the first 3 seconds.
Kit helpers (`lib/blocky/townrule.js`, see api.md): `coinSystem()` (instanced coin
rain/explosion), `coinPile()`, `heroCoin()`, `townCounter(d, n)`, `escalatingFace(n, faces)`,
and `proceduralAnimal('duck'|'frog'|'cat'|'penguin'|'fox')` with `userData.animate(t, mode)`
(walk/idle/sit/laugh/hop). Animal sounds are in the registry: `quack`, `frog_croak`,
`cat_meow`, `penguin_chirp`, `fox_yip`, plus `coin_rain`. Working example:
`template/scenes/townrule-example.js` + `template/samples/townrule-koin-emas.story.json`
("Di Kota Ini, Tertawa Menjatuhkan Koin Emas").

Town-rule staging rules (learned from the prototype's rejected assembly):
- **Clear the stage:** seeded plaza dressing (stalls, crates, benches) intrudes into the
  acting area and foreground. Pass `world({ kind: 'plaza', clearStage: { x, z, rx, rz } })`
  around your stage ellipse; it removes small dressing before the world is merged.
- **Group laughter must escalate faces mid-line:** before -> laugh -> peak on the
  escalation word (`escalatingFace`). One held laugh face for a whole line is an
  EXPRESSION check error, however funny the pose is.
- **Counter beats are never consecutive:** `townCounter`/`d.big` on adjacent lines errors;
  space 1 / 100 / 1000 with non-counter beats between.
- **Walk legs only while moving:** never call `c.walk()` before the arrival word or after
  arrival (walk-on-spot CLIP); use `d.walk`/`d.walkTo` or gate the leg cycle on real motion.
- Helpers preset `userData.carried`, so coins/animals are never treated as walls.

## The flow

| # | Step | The person gets | Stop? |
|---|---|---|---|
| 1 | Set up (first time only) | "Ready" | no |
| 2 | Story ideas | 6 ideas, top 3, plus option 7 (custom) | **STOP: they pick** |
| 3 | Script | full script + word count + est. duration at 150–165 wpm | **STOP: approve/edit** |
| 4 | Voice (free Indonesian) | finished narration + measured pace | no (route is fixed) |
| 5 | Plan + asset audit | cast, places, AVAILABLE/MODIFY/MISSING table | no |
| 6 | Build and audit | stills sheet + expression/sync/sound/motion audits | **STOP: approve look** |
| 7 | Render | lite first, then master + report | **STOP: what to change?** |

**Script first, always:** until the script is approved, do not generate any voice. If the person
brings a script, voice it word for word (split into lines only; ≤3 suggested changes, none
without a yes). If they say "just make it", pick the top idea and still show the script.

### 1. Set up (first time only)

Copy `template/` into the project folder (never overwrite an existing project's `story.json`,
`voice/`, `out/`, `.env`). Run `node setup.mjs` in the copy (pinned `npm ci`, audit on,
~550 MB first time; a system Chrome via `PUPPETEER_EXECUTABLE_PATH` skips most of it). It
renders one draft test picture and prints `READY`. One video per project folder.

### 2. Story ideas (STOP)

Read `script.md` (five shapes; Indonesian pace layer at the top). Show exactly 6 ideas
(opening line, what you see, who, last line, shape) across ≥3 shapes, mark the top 3, add
**7 — Your own story (custom idea)**, and stop. `examples.md` scripts are English upstream
examples at a much faster pace — structure reference only, never reuse, never a length reference.

### 3. Script (STOP)

Ask the length if not given (30 / 45 / 60 s). Write to **150–165 wpm**: words ≈ seconds × 2.6.
One beat per sentence/phrase, each line naming something visible (and, where it fits, a real
sound). Show every plain line with title, word count and estimated duration; ask
**APPROVE OR DECLINE SCRIPT?** and stop. `node voice.mjs pace` checks a written `story.json`.

### 4. Voice — free Indonesian route (default, no key, no upload)

Write `story.json` (copy the template shape; keep `"voice": {"provider": "import", …}`,
`"mode": "narrator"`, `"render": {"preset": "cpu-fast"}` unless a GPU is present).

1. Generate narration with a **free external TTS in Indonesian at 150–165 wpm** — on this
   machine that is **Muse TTS** (Indonesian voice, pace set to land in band). Generate
   **one file per beat** when possible.
2. Import, best first:
   - `node voice.mjs import-lines <dir>` — one file per beat (`01.mp3`, `02.mp3`, …):
     **exact per-line timing**.
   - `node voice.mjs import-audio <file>` — one continuous file: lines split at **real
     silences** (syllable-weighted expectation + longest nearby pause), not equal word count.
     `--timing <json>` uses exact `[{start,end}]` boundaries when you have them.
   - The person's own audio file works the same way.
3. Check the printed **pace** (warns outside 150–165 wpm with the fixing `--speed`), and that
   `voice/voice.mp3`, `voice/timing.json`, `voice/mouth.json` exist. Word times inside a line
   are syllable estimates unless a timing file carried words — say so honestly.

Not the default, only when the user explicitly asks: Google AI Studio in their own browser
(they sign in; never CDP/cookies/profile copying; chunk ≤30 s at beat boundaries, then
`import-audio`); Saydi demo (explicit approval; English-default, no Indonesian);
Fish/ElevenLabs paid APIs (`make --provider …`, key in project `.env`, never pasted in chat).
**The Kokoro Windows download route was removed** (unverified `.7z` + eSpeak installer, no
Indonesian voice). Do not resurrect it.

### 5. Plan + asset audit (no stop)

Tell the person in 5–8 lines, then build:
- **Cast:** look per character, one strong colour each; expression arc per beat.
- **Asset audit first:** for everything the script names, table it AVAILABLE (bundled 116 GLB in `catalog/` /
  engine procedural / wearables) / MODIFY / MISSING. Bundled-first; Polyfork (`pf.mjs`) only
  for real gaps (downloads are host-allowlisted, size-capped, sha256-recorded; search in
  generic words — queries go to polyfork.dev). Create MISSING assets before animation, QC
  with individual + combined previews, save with a manifest (`ASSET-LIBRARY-NBILL27.md`).
- **Places:** `node render.mjs history` first; write `story.json` `"places"` (api.md).
  Order: kit place → world → room → hand-built (with `why`). New theme/seed/models each video.
- **Sound plan per line:** which named scene sound on which word (`beat "sfx"` in story.json,
  e.g. `{"sound": "car_horn", "at": "klakson"}`), bed (`city`/`rain`/…), mood. See api.md Sound.
- **Effects per line:** `d.appear/vanish/knock/shake/burst/insert/fall/jump/drive` where the
  line really has that event.

### 6. Build and audit (STOP)

Read `look.md` + `api.md`; start from `scenes/example-game.js` / `scenes/balloons.js` patterns
(never their story/cast). **Narrator mode: no `d.talk()`** (rule 1; it is a loud `MOUTH:` error — `d.dialogue(c)` is for a quoted line). Declare beat `"actions"` and fire them with `d.actionAt(word, label, fn)` so the SYNC check can verify VO–action timing; vehicles are driven with `d.drive(car, route, at, { driver })` / seated with `d.seatIn` (procedural and GLB alike, wheels spin).

1. `node render.mjs check --preset draft` — beats, timing, and preflight CLIP/framing sampling.
2. `node render.mjs stills --preset draft` (cheap 540 stills) + 3 times per line for actions.
   Read `stills/sheet.jpg` yourself and fix before showing. Run **all four audits**:
   - **Expression audit:** table beat × character × face; face changes with the moment,
     readable at shot scale, close-up at peaks, no flat default repeated.
   - **VO–action sync audit:** table line × named action × visible action × word timing;
     every line matches, nothing acts on the wrong line.
   - **Sound audit:** table line × named sound × registry sound × word; every named sound
     present and audible by design (levels in api.md); read `out/soundtrack-report.json`
     and `out/sfx-plan.json` after render; audition with `node audio/preview-sfx.mjs`.
   - **Motion/framing audit:** every element intrinsically moving; nothing clipped, hidden,
     walking on the spot, or behind a prop; `CLIP`/`ISSUE`/`MOVED:` lines fixed at the source.
3. Show the sheet + audit summary; ask what to change. Change only what they name.

### 7. Render (STOP)

Presets (`node render.mjs presets`): **draft** 540×960/15 fps (checks only),
**cpu-fast** 720×1280 internal → 1080×1920 master upscale + lite (CPU default),
**cpu-vivid** same size + AA/ink outline/ACES/rim-fill/blob shadows/vivid grade (~1.3–1.5×
slower; **cpu-vivid-night** = moon-rim cool variant for night/horror),
**gpu-native** 1080 native (real GPU). `auto` picks by renderer.

`node render.mjs video --preset cpu-fast` — preflight refuses CLIP/framing **before** the full
render; `--segment 10 --resume` renders resumable segments; `--from/--to` renders a range;
`--dry-run` prints the plan. It writes master + **lite ≤3 MB** + `out/render-report.json`
(preset, sizes, loudness). Deliver **lite first**, then master, contact sheet, script/VO,
asset audit; disclose the 720→1080 upscale on cpu-fast. Soundtrack failure is loud
(`--allow-audio-fallback` only as a deliberate, disclosed downgrade).

## story.json settings

`"captions": false` (scene draws captions), `"keys": [...]` (coloured key words),
`"mode": "narrator"`, `"render": {"preset": "cpu-fast"}`,
`"voice": {"provider": "import", "language": "id-ID", "align": "none", "paceWpm": [150, 165]}`,
Music is the **synthesized mood score** by default (`"sound": {"mood": "playful",
"bed": "city", "music": -14}` = 14 LU under VO, ducked; original, generated in code).
Optional own track: `"music": "audio/your-track.mp3"`, `"musicVolume": 0.12` — only use
music you have the rights to (no bundled music file ships since 4.2.0). Beat extras: `"sfx": [{"sound": "car_horn", "at": "klakson"}]`,
`"bed"`, `"hit"`, `"music"`, `"pause"`. Full reference: api.md.

## Rules that don't bend (production)

- Stop at every STOP; the person's script is never rewritten without a yes.
- Every video is new (rule, names, cast, places, theme/seed, models); never dodge a refusal.
- Never turn off the frame check; nothing passes through anything; people ≥4.4 studs apart
  side by side; extras/traffic from `life()`; walking via `d.walk`/`d.walkTo` (never
  `c.walk()` alone); frame with `d.shot(...)`; falls/jumps via `d.fall`/`d.jump`.
- Camera never behind a prop; doors swing, cars brake, nothing pops in mid-shot unmotivated.
- Safe for kids: nobody hurt on screen, no swearing, no real brands/people on signs.
- Say what you checked — you see stills and reports, not motion or sound.

## Files

- `script.md` story method (Indonesian pace layer) · `examples.md` English structure examples
- `look.md` pacing/shots/acting/captions/sound · `api.md` scene API, sound registry, presets
- `ASSET-LIBRARY-NBILL27.md` bundled catalog + manifest format · `SECURITY-NOTES-NBILL27.md`
- `catalog/` labeled preview sheets + `manifest.json` (116 GLB + procedural) · `CHANGELOG.md`
- `template/` project copy: `setup.mjs`, `voice.mjs`, `mouth.mjs`, `render.mjs`, `pf.mjs`,
  `assets.mjs`, `audio/` (soundtrack, scene-sound pack, registry), engine, `lib/blocky/`,
  116 GLB models, textures, fonts, example scene/story, `install/` (Node installers, approval only)

## When something fails

- `Missing packages`: `node setup.mjs` in the project copy.
- `NO_PROVIDER`: use the free import route, or name a provider explicitly (paid/Saydi notes print).
- `PACE WARNING`: re-import with the printed `--speed`, or regenerate TTS in band.
- `UNKNOWN_SOUND` / `UNKNOWN_BED` / `UNKNOWN_MOOD`: fix the name from the printed registry list;
  nothing was substituted.
- `REFUSED BEFORE RENDER` (preflight): fix CLIP/framing from the printed beats, stills, re-render.
- `voice/timing.json has N lines but story.json has M beats`: lines changed after voicing; re-import.
- Slow CPU render: use `--preset cpu-fast` (or draft for checks), `--segment 10 --resume`;
  native 1080 on SwiftShader is impractical, not just slow.
- Browser won't start / page load aborted: system Chrome via `PUPPETEER_EXECUTABLE_PATH`;
  allow Node through firewall/antivirus (127.0.0.1 only).
- `PLACES: … same as` / place-plan refusal: pick another world/theme/seed/kit; never rename to dodge.
