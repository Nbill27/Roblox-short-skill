# Nbill27 3D Asset Library + asset manifest format

Bundled catalog: **116 GLB models** (52 animatable, 235 rigged parts, 11 night-glow) in `template/models/*.glb`, catalogued in
`template/models/index.json`, loaded with the native `loadModels()` / `model()` API from
`lib/blocky/index.js` (no parallel loader). Metres, floor at `y = 0`, forward `+Z`;
`model()` scales 1 m = 2.9 studs (vehicles ×0.75). Static NPC GLBs are background only;
`Classic()` is the acting/expression rig (narrator mode: no lip-sync to the VO).

All models carry `rigged`/`parts`/`animatable`/`scale_class` metadata (unknown part names throw),
pivots sit at the part itself, and scales are honest (real-size animals/food/props/furniture;
chunky vehicles; `vehicle-light` bicycle/motor/becak). Indonesian pack included: warung, becak,
angkot, motor_ojek, gerobak_bakso, lapak_pasar, musholla, rumah_kampung, sawah, pohon_kelapa,
npc_ojek/satpam/siswa/pedagang + Indonesian food. Visual catalog: `catalog/` (labeled sheets +
`manifest.json`). Honest limits: pixel-block signage (coarse at distance), no textures/UVs,
sedan/pickup chunky by design, GLB cabin glass opaque (driver visible via the open-cabin overlay).

## Asset-first workflow (every production)

1. **Audit** everything the script names: `AVAILABLE` (bundled/engine/wearable, verified in
   stills) / `MODIFY` (exists, needs scale/part/colour fix) / `MISSING`.
2. **Create MISSING assets before animation** in the kit medium (blocky GLB/procedural;
   2D stays 2D transparent PNG, 3D stays real geometry; AI image generation allowed for 2D).
   Polyfork (`pf.mjs`) only for real gaps — downloads are allowlisted/capped/sha256-recorded.
3. **QC** each new asset: individual preview + combined sheet, scale against a 5.2-stud
   character, readable at shot distance.
4. **Manifest** what was used/created (format below) so assets are reusable next video.
5. Never substitute primitive shapes for a missing asset; never claim a static model animates.

## Manifest format (per production: `assets/manifest.json`; catalog: `models/index.json`)

```json
{
  "version": 1,
  "production": "<video slug>",
  "assets": [
    {
      "id": "taxi",
      "status": "AVAILABLE | MODIFY | MISSING->CREATED | DOWNLOADED",
      "source": "bundled | engine-procedural | polyfork | created",
      "file": "models/taxi.glb",
      "sha256": "<hex, for downloaded/created files>",
      "bytes": 123456,
      "class": "vehicle | building | prop | character | animal | food | nature | …",
      "scaleClass": "real | enlarged-for-legibility | stylized",
      "size_m": { "x": 1.8, "y": 1.5, "z": 4.2 },
      "rigged": { "wheel-fl": "spin", "door": "hinge" },
      "night": false,
      "preview": "assets/previews/taxi.jpg",
      "usedInBeats": [2, 9],
      "notes": "checker + roof sign added; driver seat inside cabin"
    }
  ]
}
```

Rules: `rigged` lists only parts that really move (pivot at the part, verified); `night`
only if glow meshes exist; `scaleClass` is honest (a cat at 1.71 m is not `real`);
downloaded assets always carry `sha256`/`bytes`/`source: "polyfork"` (pf.mjs writes these
into `models/index.json` automatically). Created assets are saved back into the project
library with preview + manifest entry for reuse.

## Visual catalog (`catalog/`)

Labeled preview sheets per category (models + procedural engine assets) and `catalog/manifest.json`
(all 116 GLB models with class/category/scale_class/size_m/rigged/animatable/night/bytes/sha256,
plus the procedural inventory). Start the asset audit there; `template/models/index.json` is the
loader's copy of the per-model metadata.
