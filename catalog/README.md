# Visual asset catalog (kit 4.1.0)

Labeled preview sheets for everything bundled, plus `manifest.json` (all 116 GLB models with
class/category/scale_class/size_m/rigged parts/animatable/night/bytes/sha256, and the procedural
asset inventory: vehicles, worlds, rooms, traffic, weather, characters, life, sounds).
Use this for the asset-first audit (AVAILABLE / MODIFY / MISSING) before building a scene.

## GLB models (`template/models/`, 116 models, 52 animatable, 235 rigged parts)
- `models-01-vehicles.jpg` — vehicles (rigged wheels/doors; taxi ≠ sedan, bus, police, ambulance, fire engine)
- `models-02-buildings.jpg` — buildings (signage, side windows, night-glow zones)
- `models-03-npcs.jpg` — NPCs (background; `Classic()` is the acting/expression rig)
- `models-04-animals.jpg` — animals at real scale, leg/head/tail rigged
- `models-05-indonesian-pack.jpg` — warung, becak, angkot, motor_ojek, gerobak_bakso, lapak_pasar,
  musholla, rumah_kampung, sawah, pohon_kelapa, npc_ojek/satpam/siswa/pedagang, Indonesian food
- `models-06-food-handprops.jpg` — food + hand props at real scale
- `models-07-furniture-interior.jpg` — furniture + interior (meja_kelas, papan_tulis, dapur_set, rak_toko)
- `models-08-street-props.jpg` — street props at real scale
- `models-09-nature.jpg` — payung_pantai, perahu, batu_hutan, jamur, gunung, pagar_kebun, tanaman_kebun

Red marker in model sheets = 1.8 m. Model previews are a software render of the exact GLB
geometry/colour/scale; shading in the three.js engine may differ slightly.

## Procedural engine assets (`template/lib/blocky/`)
- `engine-01-vehicles-driver.jpg` — `vehicle()` 12 kinds + seated driver (`d.seatIn`/`d.drive`)
- `engine-02-faces.jpg` — Classic faces, blink, dialogue-only lip-sync
- `engine-03-poses.jpg` — pose library + walk/run cycles
- `engine-04-uniforms-wearables.jpg` — uniforms (ojek/satpam/school/pedagang), wearables, hair, body types
- `engine-05-sets.jpg` — world kinds + rooms
- `engine-06-weather-sky.jpg` — rain/storm, dusk/sunset/night skies, traffic-light states
- `engine-07-life-glb.jpg` — `life()` NPC people/cars with drivers, GLB models in a world
- `engine-08-townrule.jpg` — town-rule template (4.1.0): `proceduralAnimal` duck/frog/cat/penguin/fox (animated) + `coinSystem` rain / `coinPile`; sounds quack/frog_croak/cat_meow/penguin_chirp/fox_yip/coin_rain

API for all of the above: `../api.md`. Per-model metadata: `manifest.json` here and
`template/models/index.json` (the loader's copy).
