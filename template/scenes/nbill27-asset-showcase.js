// Nbill27 bundled asset integration test. Uses only the suite's original GLB loader and Classic rig.
import { setThree, Classic, world, loadModels, model, grade } from '../lib/blocky/index.js'

const IDS = [
  'house_suburban', 'cafe_shop', 'town_hall',
  'police_cruiser', 'taxi', 'npc_police',
  'street_lamp', 'recycling_station', 'flower_planter', 'bicycle',
]

export default {
  async create({ THREE, scene, camera }) {
    setThree(THREE)
    await loadModels(IDS)

    const w = world({
      kind: 'suburb', theme: 'sunny', seed: 27,
      houses: ['house_suburban', 'cafe_shop', 'town_hall'],
      cars: ['police_cruiser', 'taxi'],
    })
    scene.add(w.root)

    // Foreground props are actual GLB files from template/models/.
    const lamp = model('street_lamp', { height: 9 })
    lamp.position.set(-3.6, 0, 5)
    scene.add(lamp)

    const recycling = model('recycling_station')
    recycling.position.set(-1.8, 0, 5.6)
    scene.add(recycling)

    const flowers = model('flower_planter')
    flowers.position.set(2.8, 0, 5.2)
    scene.add(flowers)

    const bicycle = model('bicycle')
    bicycle.position.set(4.8, 0, 7)
    scene.add(bicycle)

    // Use the engine's animated Classic rig for the hero; static NPC GLBs stay background-only.
    const hero = Classic({
      name: 'Nbill27 Test Hero', skin: '#dca77e',
      top: { kind: 'hoodie', color: '#2f7de8' },
      pants: { kind: 'jeans', color: '#24466d' },
      hair: { style: 'swept', color: '#2b2019' },
      scale: 0.95, seed: 27,
    })
    hero.root.position.set(0, 0, 11)
    scene.add(hero.root)

    const policeNpc = model('npc_police', { height: 5 })
    policeNpc.position.set(2.3, 0, 10.5)
    scene.add(policeNpc)

    const policeCar = model('police_cruiser')
    policeCar.position.set(11.5, -0.2, 7)
    policeCar.rotation.y = Math.PI
    scene.add(policeCar)

    camera.fov = 48
    camera.position.set(19, 13, 34)
    camera.lookAt(8, 3.5, -14)
    camera.updateProjectionMatrix()

    return { world: w, hero, policeNpc, policeCar, camera }
  },

  update({ state: S, globalT: t }) {
    S.hero.idle(t)
    S.policeNpc.rotation.y = Math.sin(t * 0.55) * 0.08
    S.world.mood('day', [8, 0, -14])
    // Gentle camera drift gives the still integration test a little motion.
    S.camera.position.x = 19 + Math.sin(t * 0.18) * 0.8
    S.camera.position.z = 34 - t * 0.14
    S.camera.lookAt(8, 3.5, -14)
  },

  overlay({ ctx, W, H }) {
    grade(ctx, W, H, { look: 'warm' })
  },
}
