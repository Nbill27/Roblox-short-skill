# roblox-shorts — blocky 3D shorts kit (Nbill27 edition)

Make vertical 9:16 blocky-character story shorts (Roblox-style look, original assets)
entirely in code: three.js scenes rendered headless (Puppeteer + ffmpeg), Indonesian or
any-language narration, word captions, synthesized music + scene sounds. No GPU needed —
the CPU presets are the production path. MIT licensed; keep attribution (see `LICENSE`
and `NOTICES.md`). Unofficial kit, no Roblox assets, not affiliated with Roblox Corp.

**Version 4.2.0** · 116 GLB models (52 animatable, 235 rigged parts, Indonesian pack) ·
47 facial expressions · procedural vehicles with seated drivers · town-rule template ·
cpu-vivid look preset · visual asset catalog (`catalog/`).

## Requirements

- Node.js 20+ (https://nodejs.org, LTS button) — the only thing you install yourself.
- ~550 MB free for first setup (npm packages ~134 MB + Puppeteer Chrome ~413 MB in
  `~/.cache/puppeteer`). A system Chrome/Edge via `PUPPETEER_EXECUTABLE_PATH` skips
  most of the browser download.
- Internet for the one-time setup. Rendering itself is local; no API key, no paid
  service, nothing uploaded by default.
- Tested: Linux x86-64, Node 24, CPU-only (SwiftShader), headless/root included
  (`--no-sandbox` handled). **Windows and real-GPU paths are untested by us** — the
  kit ships `install/node.ps1` + `test-assets.ps1` from upstream, but treat them as
  best-effort. macOS untested.

## Install + quickstart (the bundled example)

```bash
unzip roblox-shorts-kit-v4.2.0.zip
cd roblox-shorts/template          # this folder IS a runnable example project
node setup.mjs                     # installs pinned deps, renders a test picture
node render.mjs presets            # see render presets
node render.mjs stills --preset cpu-vivid   # stills/sheet.jpg — look check
node render.mjs video --preset cpu-vivid --to 12   # short clip: master + lite
```

For your own video: copy `template/` to a new project folder (one video per folder,
never work inside the kit), edit `story.json` (beats/lines) + a scene in `scenes/`,
add narration, then render. `SKILL.md` is the full workflow; `api.md` the scene API;
`script.md` story structure; `examples.md` worked examples.

### Narration (free route)

Generate voice-over with any free TTS (150–165 words/minute), one audio file per beat,
then import with exact timing:

```bash
node voice.mjs import-lines <dir-of-line-files>   # or: import-audio <file> (silence-split)
node render.mjs video --preset cpu-vivid
```

No voice yet? Stills/preview estimate word timing from the text, so look/sync checks
work before the voice step. Paid providers (Fish/ElevenLabs) exist in `voice.mjs` but
are opt-in only — a `.env` key never auto-selects them.

## Render presets

| preset | internal | look | use |
|---|---|---|---|
| `draft` | 540×960, 15 fps | AA/shadow/grade off | checks + stills only |
| `cpu-fast` | 720×1280 | flat, fastest CPU | bulk production |
| `cpu-vivid` | 720×1280 | AA + ink outline + ACES + rim/fill + blob shadows + vivid grade | **recommended look** (~1.3–1.5× slower than cpu-fast) |
| `cpu-vivid-night` | 720×1280 | cpu-vivid, moon-rim + cool grade | night / horror |
| `gpu-native` | 1080×1920 native | AA/shadow/DOF/grade, full materials | real GPU (untested by us) |

CPU masters are 720→1080 upscales — disclose that wherever you publish. Every video
render also encodes a **lite ≤3 MB** (360×640) for fast sharing, runs preflight
collision/framing checks *before* the full render, supports resumable segments
(`--segment 10 --resume`), and writes `out/render-report.json`.

In a scene, enable the vivid helpers when the preset asks for them:

```js
import { renderPreset, vividize, updateVivid } from '../lib/blocky/index.js'
// in create():  if (renderPreset().vivid) S.fx = vividize(scene, { world: w, cast: [hero.root], night: renderPreset().vividNight })
// in update():  if (S.fx) updateVivid(S.fx, t, [hero.root])
```

## Town-rule template

The viral short form as a first-class template: one impossible town rule → counted
escalation → giant-animal punchline → new rule. Helpers in `lib/blocky/townrule.js`:
`coinSystem` (coin rain/explosion), `coinPile`, `townCounter`, `escalatingFace`,
`proceduralAnimal` (duck, frog, cat, penguin, fox — animated), plus animal/coin
sounds. Working example: `template/scenes/townrule-example.js` +
`template/samples/townrule-koin-emas.story.json` ("Di Kota Ini, Tertawa Menjatuhkan
Koin Emas"). Swap its story into `story.json` to render it.

## Production rules (enforced by the kit's checks)

- **Narrator mode**: characters never lip-sync the voice-over; they act and emote.
- **Expressions** change per beat and must read at shot scale (close-ups at peaks).
- **VO–action sync**: actions land on the exact narrated word (`d.at`/`d.cut`).
- **Real scene sounds** on the naming word (horn, whistle, quack, coin rain…) —
  audible, not buried. **Music stays below the VO** (synthesized mood score, ducked
  ~14 LU under narration by default; measured in the soundtrack report).
- **Asset-first**: audit AVAILABLE/MODIFY/MISSING, build missing assets in the kit's
  medium before animating. Frame checks refuse clipping/walk-on-spot/static faces.

## Honest limitations

- CPU render is slow (order of 1–3 s/frame at 720 internal; a 45 s video is roughly
  20–75 min depending on scene + preset). No shadow maps on CPU presets (blob
  contact shadows instead), no DOF.
- Master is an upscale on CPU presets; blocky characters are stiff by design.
- Word timing without a voice import is estimated (syllable spread), not forced
  alignment. Signage lettering is pixel-block (readable close, coarse far).
- Faces are small in wide group shots — plan peak close-ups.
- Windows/GPU/macOS untested by us (see Requirements).

## Licence & attribution

MIT — original kit by elbilll and contributors; Nbill27 edition adaptations.
Bundled font OFL, textures CC0/public-domain as documented, sounds/music synthesized
originals, no third-party kit code. Full audit: `NOTICES.md`. Changelog:
`CHANGELOG.md`. Security notes: `SECURITY-NOTES-NBILL27.md`.

## Clean-install proof (4.2.0)

Verified 2026-12-14 on Linux CPU: fresh unzip → `node setup.mjs` → example stills +
short cpu-vivid clip + town-rule example stills, following this README exactly, no
manual hacks. Details in the release notes accompanying the zip.

## Support

If this kit helps you, you can support the work by scanning this QRIS code:

<p align="center"><img src="qr_gua.webp" alt="QRIS Elbilll" width="320"></p>
