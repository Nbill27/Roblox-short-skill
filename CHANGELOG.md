# Changelog — Roblox Shorts kit (Nbill27 edition)

MIT attribution: original kit by elbilll and contributors (see `LICENSE`); Nbill27 edition
adaptations and the 4.0.0 improvement pass are documented here. Keep attribution in copies.

## 4.2.0 — 2026-12-14 (publish-ready: cpu-vivid preset, clean licences)

- **cpu-vivid / cpu-vivid-night presets merged permanently** (prototyped as a test clip,
  then a night/horror adaptation): AA, ink outline (inverted hull), ACES tone mapping,
  rim + fill light, blob contact shadows, sparkle dust, vivid grade (warm day / cool moon
  night). New `lib/blocky/vivid.js` (`vividize`, `updateVivid`, `addOutline`,
  `sparkleDust`); town-rule example uses it. cpu-fast unchanged. ~1.3–1.5× slower than
  cpu-fast; master still 720→1080 upscale (disclose).
- **Removed `template/audio/bg.mp3`** (undocumented licence). Music is now the original
  synthesized mood score by default, ducked under VO; own track optional via `story.music`.
- `NOTICES.md`: complete licence/attribution audit (MIT kit, Montserrat OFL, CC0/PD
  textures + Poly Haven sky/trees as documented in-kit, synthesized SFX/music, GLB models
  original procedural). Reference demo media excluded from the publish zip.
- `setup.mjs`: browser launch uses `--no-sandbox --disable-dev-shm-usage` +
  `PUPPETEER_EXECUTABLE_PATH`, so clean installs work headless/root/CI.
- README rewritten GitHub-ready (install, quickstart, presets, town-rule, rules,
  honest limitations). Clean-install tested from the zip (see README proof notes).

## 4.1.0 — 2026-12-13 (town-rule template merged)

The town-rule short form (one impossible rule -> counted escalation -> giant-animal
punchline -> new rule) is now a first-class kit template, reimplemented originally in
this engine (no third-party kit code; the format was prototyped and approved as a test
first, 7.5/10, then merged with its three defects fixed).

- `lib/blocky/townrule.js`: `coinSystem()` (instanced coin rain + ballistic explosion,
  deterministic, one draw call), `coinPile()` (grows with the counter), `heroCoin()`,
  `townCounter()` (counter spacing rule), `escalatingFace()` (group-laugh faces change
  mid-line), `proceduralAnimal()` — 5 original animated animals (duck, frog, cat,
  penguin, fox) with head/wing/flipper/tail/feet pivots and walk/idle/sit/laugh/hop
  modes. All helpers preset `userData.carried`.
- `world({ clearStage: { x, z, rx, rz } })` (+ exported `clearStage`): removes seeded
  small dressing (stalls, crates, benches, planters) from the acting ellipse before the
  world is merged, so plaza dressing never intrudes into shots/foreground.
- Animal + coin sounds in the one registry (synth + WAV, synthesized locally, audible):
  `quack`, `frog_croak`, `cat_meow`, `penguin_chirp`, `fox_yip`, `coin_rain`, with
  Indonesian aliases (bebek/kodok/kucing/pinguin/rubah/koin). Scene pack now 16 sounds.
- Example shipped: `template/scenes/townrule-example.js` +
  `template/samples/townrule-koin-emas.story.json` ("Di Kota Ini, Tertawa Menjatuhkan
  Koin Emas", 12 beats); town-rule sections in SKILL.md, script.md, api.md, examples.md;
  catalog sheet `engine-08-townrule.jpg` + manifest counts.
- Proof: Koin Emas re-rendered with the merged kit, prototype defects fixed (no
  walk-on-spot, escalating group faces, cleared stage, real quack), kit checks clean.

## 4.0.0 — 2026-12-13 (complete improvement: P0+P1+P2)

Breaking: narrator mode is the default and enforced (`d.talk()` in narrator mode is a loud
`MOUTH:` error; `d.dialogue(c)` for a quoted line); `d.at()`/`d.cut()` throw on unknown words;
unknown vehicle/world/room/weather/uniform/wearable/part/sound names throw; expression/static/
sync/wheels performance checks are errors; `story.json` uses `"mode": "narrator"` (legacy
`"narrator": true` still honoured); internal canvas size follows the render preset.

### Assets (116 GLB models)
- All 86 bundled GLBs repaired + 30 new (14 Indonesian pack, 4 Indonesian food, 7 nature,
  4 interior, payung): **116 models, 52 animatable, 235 rigged parts, 11 night-glow models**.
- Pivots fixed systemically (wheel centres, door hinges, limb tops, head neck, tail bases);
  vertex colours corrected to linear (no washed-out pink reds), flat normals + matte PBR.
- 12 broken P0 models rebuilt (laptop, soda_cup, road_cone, shopping_cart, bicycle, horse/dog/
  cat/cow, fire_engine, desktop_computer, pizza_box); taxi/bus/police/ambulance/van identities
  with signage, hinged doors, spinning wheels, steering + interior.
- Honest real scale for animals/food/hand props/street props/furniture; `scale_class` metadata;
  readable NPC faces/costumes; building signage + side windows; validator 0 errors.
- Visual catalog + manifest in `catalog/` (16 labeled sheets, `manifest.json` with sha256).

### Engine
- Procedural vehicles: 12 kinds (incl. angkot/motor/becak) with glass cabin, seats, dashboard,
  steering, spinning/steering wheels, brake lights, doors; `d.seatIn`/`d.drive` seat a visible
  driver (procedural + GLB, open-cabin clip overlay for solid GLB bodies, open rider pose for
  motor/becak); `d.enterVehicle`/`exitVehicle`.
- Narrator/dialogue modes, `d.dialogue`, `d.actionAt`/`d.sync` VO–action sync, expression/
  static/sync/wheels/frame checks, `d.watch`/`allowStatic`/`allowStaticFace`/`focus`.
- Pose library (sit/drive/holdTwo/kneel/lie/hug/throw/dance/wave), distinct walk/run, blink;
  uniforms ojek/satpam/school/pedagang, batik, helmet/peci/hijab wearables, body types,
  more hair styles/tops; `someone(seed)` variety with non-neutral NPC faces.
- Worlds: beach/forest/mountain/farm added (8 kinds), kitchen/shop rooms (7, Indonesian
  aliases), traffic-light state/cycle (procedural + GLB overlay), weather rain/storm/snow,
  dusk/sunset/night/stars/rain/overcast moods, Indonesian world signage by default.
- `life()` delivers requested people/cars counts; life cars have seated drivers (`L.drivers`).

### System / audio / render / docs
- Render presets draft 540×960/15fps, cpu-fast 720×1280 internal → 1080 master upscale + lite,
  gpu-native 1080; preflight refusal before render, segment/resume, dry-run, render report,
  lite ≤3 MB always. **Engine now honours the preset**: canvas size, AA, shadows, DOF off,
  cheap grade, light (Lambert) materials, merged static city geometry, JPEG quality.
- Free Indonesian voice route (import-lines exact timing, import-audio silence-split, pace
  150–165 wpm warnings); no auto-paid provider, no hidden alignment upload; `.env` gitignored.
- One sound registry (unknown = error), scene-sound pack (car_horn, police_whistle, group_laugh,
  brake_squeal, bite_crunch, rain_patter, thud_big, sparkle_pop, …) in synth + WAV form,
  −14 LUFS mastering, music ducking, `musicVolume` honoured, audition tool.
- SKILL/api/script/look/examples/README rewritten consistent (pace, narrator rule, audits,
  asset-first); pinned deps + lockfile; Polyfork allowlist/cap/hash/id validation.

### Honest limits
cpu-fast master is a 720→1080 upscale (disclosed); word times inside a line are syllable
estimates without alignment; `audio/bg.mp3` licence undocumented (synth score alternative);
GLB signage is pixel-block (coarse far), no textures/UVs; sedan/pickup chunky by design.

## 3.0.0 — earlier Nbill27 edition
Bundled 86 GLB starter library, Muse adaptation of the upstream MIT kit (see
`reference/UPSTREAM-README.md`).
