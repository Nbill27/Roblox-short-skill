# Notices & licences — roblox-shorts kit 4.2.0

Audit performed 2026-12-14 for public (GitHub) distribution.

## Kit code & docs
MIT License — Copyright (c) 2026 elbilll and contributors (see `LICENSE`).
Nbill27 edition adaptations, the 4.0.0 improvement pass, the town-rule template
(4.1.0) and the cpu-vivid preset (4.2.0) are original work for this kit, under the
same MIT terms. Keep the copyright + permission notice in copies.

The town-rule story format (one impossible rule → escalation → punchline) is a
generic short-form structure, reimplemented originally in this engine. **No code
from any third-party "in-this-town" kit is included** (that kit shipped without a
licence, so none of its code was copied).

## Bundled assets
- **3D models** (`template/models/*.glb`, 116): original procedural low-poly models
  generated for this kit (vertex colours, no external textures). MIT as above.
- **Font** (`template/fonts/Montserrat-*.ttf`): Montserrat, SIL Open Font License
  1.1 — full text in `template/fonts/OFL.txt`. Redistribution allowed; do not sell
  the font by itself.
- **Surface textures** (`template/textures/*.jpg`): documented in-kit as public
  domain (`template/lib/blocky/places.js`, `template/textures/LICENSE.txt`).
- **Sky + tree cut-outs** (`template/textures/sky/day.hdr`,
  `template/textures/trees/*.png`): Poly Haven, CC0, as documented in
  `template/lib/blocky/places.js`.
- **Sound effects** (`template/audio/sfx-kit/**.wav`): synthesized locally by this
  kit's own generators (`template/audio/make-scene-sounds.mjs`, registry synth
  definitions). Original; MIT as above. The older kit WAV set is covered by
  `template/audio/LICENSE-claude-animated-shorts` (MIT, Mr omi).
- **Music**: no bundled music file ships since 4.2.0 (the previous `bg.mp3`, whose
  licence was undocumented, was removed). The default score is an original
  synthesized mood score generated in code at render time
  (`template/audio/soundtrack.mjs`), ducked under the voice-over. If you set
  `story.music` to your own track, you are responsible for its rights.
- **Catalog sheets** (`catalog/*.jpg`): renders of the kit's own assets. MIT.
- **Reference demos** (`reference/`): upstream demo media kept for local study;
  **excluded from the publish zip** — do not redistribute them as your own.

## Dependencies (installed by setup, not bundled)
- three.js (MIT), Puppeteer + Chrome (Apache-2.0 / BSD-style), ffmpeg-static
  (ffmpeg LGPL/GPL build — check its licence if you redistribute binaries).
  Pinned in `template/package-lock.json`; `npm ci` with audit on.

## Trademarks
"Roblox" is a trademark of Roblox Corporation. This is an unofficial, original
blocky-style animation kit; it contains no Roblox assets and is not affiliated
with or endorsed by Roblox Corporation.
