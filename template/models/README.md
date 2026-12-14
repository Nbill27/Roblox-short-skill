# Nbill27 bundled Roblox-style 3D asset library

**116 GLB models** (52 animatable, 235 rigged parts, 11 night-glow). Every item is a real multi-mesh 3D GLB, not a thumbnail or texture-only placeholder. Visual catalog: `../../catalog/` (labeled sheets + `manifest.json`).

## Native integration

This library uses the original engine API in `lib/blocky/models.js`: `loadModels(ids)` and `model(id)`. There is no replacement loader.

```js
import { setThree, loadModels, model } from "../lib/blocky/index.js"

setThree(THREE)
await loadModels(["house_suburban", "taxi", "street_lamp"])
const house = model("house_suburban")
const taxi = model("taxi") // rigged: door_fl/fr/rl/rr, steering_wheel, wheel_fl/fr/rl/rr
taxi.userData.part("door_fl", 65) // unknown part names throw, listing the rigged parts
```

Models use metres, rest on `y = 0`, face `+Z`, at honest scale (`scale_class` per model in `index.json`). The loader converts metres to studs (1 m = 2.9); `class: "vehicle"` scales ×0.75, `vehicle-light` (bicycle/motorcycle/becak/motor_ojek) stays real-size with an open rider pose. GLB vehicles work with `d.drive`/`d.seatIn` (wheels spin, driver seated via open-cabin overlay). NPC GLBs are background extras; use `Classic()` for acting/expressions (narrator mode: no lip-sync).

## Catalog

### animals (7)

- `animal_bird` — Blue Bird (0.251×0.36×0.431 m, animal-true, 1028 tris, rigged 6)
- `animal_cat` — Pet Cat (0.201×0.472×0.766 m, animal-true, 1450 tris, rigged 6)
- `animal_cow` — Farm Cow (0.932×1.573×2.51 m, animal-true, 2152 tris, rigged 6)
- `animal_dog` — Friendly Dog (0.4×0.717×1.16 m, animal-true, 1442 tris, rigged 6)
- `animal_duck` — Toy Duck (0.405×0.51×0.696 m, animal-true, 1092 tris, rigged 6)
- `animal_horse` — Farm Horse (0.66×2.011×2.445 m, animal-true, 1344 tris, rigged 6)
- `animal_rabbit` — Pet Rabbit (0.3×0.652×0.597 m, animal-true, 1230 tris, rigged 6)

### appliances (1)

- `refrigerator` — Refrigerator (1.14×1.89×0.845 m, furniture-true, 60 tris, rigged 2)

### bathroom (1)

- `toilet` — Toilet (0.54×0.885×0.7 m, furniture-true, 220 tris)

### buildings (12)

- `apartment_block` — Apartment Block (7.65×6.72×7.252 m, building, 2184 tris, night)
- `cafe_shop` — Corner Cafe (6.95×4.965×8.275 m, building, 1430 tris, rigged 1, night)
- `fire_station` — Fire Station (8.4×3.94×6.525 m, building, 1248 tris)
- `gas_station` — Gas Station (7.202×3.85×7.1 m, building, 1260 tris, rigged 1)
- `hospital_small` — Small Hospital (8.45×4.08×7.875 m, building, 744 tris, rigged 1, night)
- `house_suburban` — Suburban House (6.75×4.915×7.925 m, building, 926 tris, rigged 1, night)
- `police_station` — Police Station (8.4×4.6×6.67 m, building, 916 tris)
- `restaurant` — Family Restaurant (7.85×5.215×7.219 m, building, 2030 tris, rigged 1, night)
- `school_small` — Small School (8.88×4.8×7.01 m, building, 1396 tris, rigged 1, night)
- `shop_corner` — Corner Shop (7.26×5.015×6.795 m, building, 1114 tris, rigged 1, night)
- `town_hall` — Town Hall (9.45×7.475×8.985 m, building, 2378 tris, night)
- `warehouse_small` — Small Warehouse (9.25×4.865×8.325 m, building, 1446 tris, night)

### characters (11)

- `npc_builder` — Construction Worker NPC (0.92×1.895×0.592 m, character, 512 tris, rigged 5)
- `npc_civilian` — Civilian NPC (0.92×1.877×0.442 m, character, 336 tris, rigged 5)
- `npc_doctor` — Doctor NPC (0.92×1.914×0.497 m, character, 460 tris, rigged 5)
- `npc_firefighter` — Firefighter NPC (0.92×1.914×0.646 m, character, 500 tris, rigged 5)
- `npc_ojek` — Ojek NPC (0.92×1.817×0.607 m, character, 756 tris, rigged 5)
- `npc_pedagang` — Pedagang NPC (0.92×1.845×0.478 m, character, 324 tris, rigged 5)
- `npc_police` — Police Officer NPC (0.92×1.822×0.607 m, character, 348 tris, rigged 5)
- `npc_satpam` — Satpam NPC (0.92×1.822×0.607 m, character, 336 tris, rigged 5)
- `npc_shopkeeper` — Shopkeeper NPC (0.92×1.785×0.474 m, character, 336 tris, rigged 5)
- `npc_siswa` — Siswa NPC (0.92×1.785×0.589 m, character, 300 tris, rigged 5)
- `npc_student` — Student NPC (0.92×1.785×0.589 m, character, 312 tris, rigged 5)

### electronics (5)

- `desktop_computer` — Desktop Computer (0.869×0.542×0.619 m, desk-prop, 740 tris)
- `laptop` — Laptop (0.34×0.275×0.272 m, desk-prop, 396 tris, rigged 1)
- `smartphone` — Smartphone (0.078×0.156×0.015 m, hand-prop, 108 tris)
- `tablet` — Tablet Device (0.17×0.24×0.018 m, hand-prop, 48 tris)
- `television` — Flat-screen Television (1.32×1.172×0.288 m, furniture-true, 108 tris)

### food (10)

- `burger` — Cheeseburger (0.21×0.144×0.21 m, food-true, 736 tris)
- `coffee_mug` — Coffee Mug (0.122×0.102×0.082 m, food-true, 208 tris)
- `es_teh` — Es Teh (0.104×0.262×0.094 m, food-true, 160 tris)
- `french_fries` — French Fries (0.108×0.207×0.062 m, food-true, 192 tris)
- `ice_cream` — Ice Cream Cone (0.096×0.225×0.096 m, food-true, 524 tris)
- `makanan_mie` — Mie Goreng (0.29×0.245×0.205 m, food-true, 516 tris)
- `makanan_nasi` — Nasi Piring (0.28×0.105×0.28 m, food-true, 380 tris)
- `makanan_sate` — Sate (0.3×0.067×0.3 m, food-true, 462 tris)
- `pizza_box` — Pizza Box (0.416×0.398×0.476 m, food-true, 1012 tris, rigged 1)
- `soda_cup` — Soda Cup (0.125×0.262×0.094 m, food-true, 196 tris)

### furniture (14)

- `armchair` — Upholstered Armchair (1.0×1.03×0.85 m, furniture-true, 200 tris)
- `bed` — Single Bed (1.05×1.05×2.17 m, furniture-true, 72 tris)
- `bookshelf` — Bookshelf (1.16×1.95×0.36 m, furniture-true, 768 tris)
- `chair` — Dining Chair (0.46×0.98×0.448 m, furniture-true, 108 tris)
- `dapur_set` — Dapur Set (2.6×2.425×0.745 m, furniture-true, 968 tris)
- `dining_table` — Dining Table (1.9×0.766×1.188 m, furniture-true, 60 tris)
- `kitchen_counter` — Kitchen Counter (2.232×1.08×0.836 m, furniture-true, 412 tris, rigged 3)
- `locker` — School Lockers (1.339×1.805×0.537 m, furniture-true, 216 tris, rigged 3)
- `meja_kelas` — Meja Kelas (0.68×0.935×1.085 m, furniture-true, 192 tris)
- `office_desk` — Office Desk (1.9×0.772×0.902 m, furniture-true, 84 tris)
- `papan_tulis` — Papan Tulis (2.42×2.145×0.195 m, furniture-true, 732 tris)
- `sofa` — Three-seat Sofa (2.218×1.118×0.88 m, furniture-true, 84 tris)
- `tv_stand` — Television Console (1.95×0.672×0.695 m, furniture-true, 204 tris, rigged 3)
- `wardrobe` — Bedroom Wardrobe (1.567×2.156×0.827 m, furniture-true, 168 tris, rigged 2)

### indonesian (10)

- `angkot` — Angkot (2.27×2.229×4.76 m, indonesian, 2808 tris, rigged 7)
- `becak` — Becak (1.41×1.95×2.419 m, indonesian, 1746 tris, rigged 5)
- `gerobak_bakso` — Gerobak Bakso (2.28×2.415×1.578 m, indonesian, 1980 tris, rigged 2)
- `lapak_pasar` — Lapak Pasar (3.08×2.436×1.539 m, indonesian, 5480 tris)
- `motor_ojek` — Motor Ojek (0.92×1.415×2.57 m, indonesian, 1088 tris, rigged 3)
- `musholla` — Musholla (4.6×4.67×4.86 m, indonesian, 1606 tris)
- `pohon_kelapa` — Pohon Kelapa (4.157×4.287×4.237 m, indonesian, 2610 tris, rigged 9)
- `rumah_kampung` — Rumah Kampung (4.5×3.725×4.725 m, indonesian, 472 tris)
- `sawah` — Sawah (4.4×1.86×3.4 m, indonesian, 2896 tris)
- `warung` — Warung (4.215×2.995×4.14 m, indonesian, 1420 tris)

### nature (13)

- `batu_hutan` — Batu Hutan (1.82×0.792×1.288 m, nature, 664 tris)
- `bush` — Decorative Bush (2.056×1.141×1.164 m, nature, 1280 tris)
- `flower_bed` — Flower Bed (1.78×0.636×0.68 m, nature, 8344 tris)
- `flower_planter` — Flower Planter (1.32×0.906×0.58 m, nature, 5796 tris)
- `gunung` — Gunung (7.25×3.045×5.161 m, nature, 864 tris)
- `jamur` — Jamur (0.869×0.47×0.507 m, nature, 1464 tris)
- `oak_tree` — Oak Tree (3.22×4.75×2.73 m, nature, 1640 tris)
- `pagar_kebun` — Pagar Kebun (3.17×0.97×0.17 m, nature, 192 tris)
- `palm_tree` — Palm Tree (3.523×3.633×3.59 m, nature, 2610 tris, rigged 9)
- `payung_pantai` — Payung Pantai (2.299×2.233×2.304 m, nature, 904 tris)
- `perahu` — Perahu (2.735×2.755×4.155 m, nature, 340 tris)
- `pine_tree` — Pine Tree (2.1×5.055×2.1 m, nature, 1104 tris)
- `tanaman_kebun` — Tanaman Kebun (1.5×0.735×0.9 m, nature, 5508 tris)

### props (2)

- `payung` — Payung (1.407×1.433×1.41 m, street-prop-true, 1004 tris)
- `suitcase` — Travel Suitcase (0.46×0.942×0.22 m, street-prop-true, 468 tris, rigged 2)

### retail (3)

- `cash_register` — Cash Register (0.42×0.471×0.418 m, desk-prop, 456 tris)
- `rak_toko` — Rak Toko (1.97×2.065×0.59 m, furniture-true, 2220 tris)
- `shopping_cart` — Shopping Cart (0.715×1.048×1.093 m, furniture-true, 1204 tris, rigged 4)

### street (17)

- `bus_stop` — Bus Stop Shelter (3.573×2.525×1.296 m, street-prop-true, 684 tris)
- `construction_barrier` — Construction Barrier (1.936×1.034×0.573 m, street-prop-true, 132 tris)
- `fire_hydrant` — Fire Hydrant (0.39×0.671×0.343 m, street-prop-true, 240 tris)
- `gas_pump` — Fuel Pump (1.465×1.503×0.69 m, street-prop-true, 554 tris)
- `mailbox` — Mailbox (0.564×1.125×0.42 m, street-prop-true, 420 tris)
- `newspaper_box` — Newspaper Vending Box (0.896×0.96×0.672 m, street-prop-true, 672 tris)
- `park_bench` — Park Bench (1.567×1.216×0.846 m, street-prop-true, 132 tris)
- `parking_meter` — Parking Meter (0.317×1.294×0.264 m, street-prop-true, 192 tris)
- `picnic_table` — Picnic Table (2.024×1.049×1.877 m, street-prop-true, 84 tris)
- `playground_slide` — Playground Slide (1.02×2.28×3.205 m, street-prop-true, 352 tris)
- `recycling_station` — Dual Recycling Bins (1.573×1.033×0.68 m, street-prop-true, 1176 tris, rigged 2)
- `road_cone` — Road Cone (0.36×0.5×0.36 m, street-prop-true, 180 tris)
- `street_lamp` — Street Lamp (0.665×4.104×1.52 m, street-prop-true, 168 tris, night)
- `street_sign` — Street Direction Sign (1.845×2.52×0.32 m, street-prop-true, 1452 tris)
- `traffic_light` — Traffic Light (0.665×3.092×0.802 m, street-prop-true, 300 tris, night)
- `trash_bin` — Trash Bin (0.572×0.786×0.528 m, street-prop-true, 144 tris, rigged 3)
- `vending_machine` — Vending Machine (1.146×2.103×0.845 m, street-prop-true, 1356 tris)

### vehicles (10)

- `ambulance` — Ambulance (2.47×2.47×5.46 m, vehicle-chunky, 3228 tris, rigged 8)
- `bicycle` — City Bicycle (0.76×1.143×1.983 m, vehicle-true, 1044 tris, rigged 4)
- `car_sedan` — Compact Sedan (2.27×1.69×4.475 m, vehicle-chunky, 1544 tris, rigged 9)
- `city_bus` — City Bus (2.71×2.96×7.36 m, vehicle-chunky, 2244 tris, rigged 6)
- `delivery_van` — Delivery Van (2.42×2.27×5.16 m, vehicle-chunky, 2304 tris, rigged 8)
- `fire_engine` — Fire Engine (2.62×2.93×6.16 m, vehicle-chunky, 3516 tris, rigged 8)
- `motorcycle` — Motorcycle (0.92×1.415×2.57 m, vehicle-true, 656 tris, rigged 3)
- `pickup_truck` — Pickup Truck (2.32×1.91×5.04 m, vehicle-chunky, 1268 tris, rigged 6)
- `police_cruiser` — Police Cruiser (2.27×1.95×4.475 m, vehicle-chunky, 3980 tris, rigged 9)
- `taxi` — City Taxi (2.27×2.0×4.475 m, vehicle-chunky, 3548 tris, rigged 9)
