// Game logic for a living world: NPC people walk the pavements and NPC cars drive the road, seeded, and placed so
// nothing can pass through anything. Every position is a function of time, so each frame (and every re-render) agrees.
//   create():  S.life = life(w, { people: 5, cars: 3, seed: 4, stage: [[0, 0, 8]] }); scene.add(S.life.root)
//   update():  const d = direct(env, [...cast, ...S.life.people]); ... ; S.life.step(env.globalT)   (before d.done())
// How it stays clean:
//   - walk lanes are lines along the street; the world's own solids (hedges, lamps, fences, mailboxes, houses) are
//     measured and a lane only keeps its clear stretches, with room for a body on both sides;
//   - one NPC per lane and lanes at least LANE_GAP apart, so two NPCs never meet; they turn round at a stretch's end;
//   - `stage`: [x, z, radius] circles where the story happens: no lane enters them, so extras never walk into the shot's
//     main characters;
//   - cars drive one lane in one direction at one speed, evenly spaced around a loop, so they never touch; the loop
//     wraps far behind the camera and deep in the fog.
import { T, D } from './core.js'
import { someone, NPC_FACES } from './classic.js'
import { vehicle, VEHICLES } from './places.js'
import { model } from './models.js'

const rng = (seed) => { let s = 1 + ((seed * 7919) % 2147483646); return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
const LANE_GAP = 4.6, BODY = 2.1 // studs: lanes apart (a body with arms is ~4 wide; the skill says 4.4), and the room a walker needs on each side of their line
// Where people walk and cars drive, per kind of world (the layouts in places.js / world.js).
const PLAN = {
  suburb: { strips: [[-3.0, 3.0], [18.2, 24.0]], z: [-120, 36], road: { x: 10.5, z: [-190, 110] } },
  city: { strips: [[-3.0, 3.0], [18.2, 24.0]], z: [-120, 36], road: { x: 10.5, z: [-190, 110] } },
  plaza: { strips: [[-24, -10], [10, 24]], z: [-24, 24], road: null },
  meadow: { strips: [[-1.6, 1.6], [6, 30]], z: [-60, 30], road: null },
  beach: { strips: [[-20, -6], [6, 20]], z: [-20, 24], road: null },
  forest: { strips: [[-1.8, 1.8]], z: [-70, 26], road: null },
  mountain: { strips: [[-2, 2]], z: [-70, 26], road: null },
  farm: { strips: [[-1.8, 1.8]], z: [-70, 24], road: null },
}

/** Clear stretches [z0, z1] of a line at x (along z), given the solids and the story's stage circles. */
function clearStretches(x, [za, zb], solids, stage, minLen = 10) {
  const cuts = []
  for (const b of solids) if (b.min.x - BODY < x && b.max.x + BODY > x) cuts.push([b.min.z - BODY, b.max.z + BODY])
  for (const [sx, sz, r] of stage) { const dx = Math.abs(sx - x); if (dx < r) { const h = Math.sqrt(r * r - dx * dx); cuts.push([sz - h, sz + h]) } }
  cuts.sort((a, b) => a[0] - b[0])
  const out = []; let z = za
  for (const [c0, c1] of cuts) { if (c1 < z) continue; if (c0 > z && Math.min(c0, zb) - z >= minLen) out.push([z, Math.min(c0, zb)]); z = Math.max(z, c1); if (z >= zb) break }
  if (zb - z >= minLen) out.push([z, zb])
  return out
}

/** Seat an NPC driver in a life() car (procedural anchor or GLB bbox estimate). */
function seatDriver(car, c, t) {
  car.updateMatrixWorld(true)
  let anchor = car.userData.driverSeat, roofY = car.userData.roofY
  if (!anchor) { const b = new T.Box3().setFromObject(car), sz = b.getSize(new T.Vector3()), ctr = car.worldToLocal(b.getCenter(new T.Vector3()).clone())
    anchor = { x: ctr.x - sz.x * 0.2, y: sz.y * 0.34, z: ctr.z + sz.z * 0.08 }; roofY = sz.y * 0.94
    car.userData.driverSeat = anchor; car.userData.roofY = roofY }
  const base = c.baseScale ?? 1, fit = roofY && roofY < 90 ? Math.max(0.45, (roofY - anchor.y - 0.18) / 3.3) : base
  const sc = Math.min(base, fit); c.root.scale.setScalar(sc)
  const wp = car.localToWorld(new T.Vector3(anchor.x, anchor.y, anchor.z))
  c.root.visible = true; c.root.position.set(wp.x, wp.y - 2 * sc, wp.z); c.root.rotation.set(0, car.rotation.y, 0)
  c.setFace(NPC_FACES[Math.abs(Math.floor(t / 5.1) + c.name.length) % NPC_FACES.length])
  if (car.userData.riderPose) c.pose({ legL: [58, 24], legR: [58, 24], armL: [56, 20], armR: [56, 20], torso: [10, 0, 0] })
  else c.drivePose?.(Math.sin(t * 0.8) * 6)
  c.riding = true; c.seated = true; c.standing = false; c.touching = true
}
/**
 * Bring a world to life. w: from world(). opts: { people (how many walk), cars (how many drive), seed, stage: [[x, z, r]],
 * carModels: [Polyfork vehicle ids] (default: the cars world() was given, else our own vehicles), speed (walk, 2.2),
 * carSpeed (9), dir (1 = cars drive toward the camera, -1 = away), also: [groups] (sets you built in the world:
 * a wall, a stage, a tent; lanes keep clear of them too) }.
 * Returns { root, people (pass them to direct() with the cast), cars, lanes, step(t) }.
 */
export function life(w, { people = 5, cars = 3, seed = 1, stage = [], carModels, speed = 2.2, carSpeed = 9, dir = -1, also = [] } = {}) {
  const r = rng(seed), root = new T.Group(), plan = w.plan ?? PLAN[w.kind] ?? PLAN.suburb
  w.root.updateMatrixWorld(true)
  // the world's solids at body height (the frame check uses the same idea)
  const solids = []
  for (const a of also) a.updateMatrixWorld(true)
  for (const top of [w.root, ...also]) { if (top.userData.solidsPrecomputed) solids.push(...top.userData.solidsPrecomputed.map(([b]) => b)); top.traverse((o) => { if (!o.isMesh || o.userData.mergedStatic || o.userData.skyDome || o.userData.shell) return; for (let p = o; p; p = p.parent) { if (p.userData.photoTree || p.userData.vehicle) return }
    const b = new T.Box3().setFromObject(o), sz = b.getSize(new T.Vector3()); if (sz.y > 0.4 && b.max.y > 0.3 && b.min.y < 4 && sz.x < 80 && sz.z < 80) solids.push(b) }) }
  // candidate lines across each strip, best-covered first, at least LANE_GAP apart
  const lanes = []
  for (const [x0, x1] of plan.strips) {
    const cands = []; for (let x = x0; x <= x1 + 1e-6; x += 0.4) { const st = clearStretches(x, plan.z, solids, stage); const len = st.reduce((a, [p, q]) => a + q - p, 0); if (len) cands.push({ x, st, len }) }
    cands.sort((a, b) => b.len - a.len)
    for (const c of cands) if (lanes.every((l) => Math.abs(l.x - c.x) >= LANE_GAP)) lanes.push(c)
  }
  // Deliver the REQUESTED number of people: lanes first, then split long clear stretches into
  // sub-stretches (each walker ping-pongs in its own segment, so nobody meets or clips).
  const segments = []
  for (const l of lanes) for (const [z0, z1] of l.st) if (z1 - z0 >= 9) segments.push({ x: l.x, z0, z1 })
  segments.sort((a, b) => (b.z1 - b.z0) - (a.z1 - a.z0))
  if (people > 0 && !segments.length) throw new Error(`life: no clear walking lane in this ${w.kind ?? 'world'} (stage circles/solids cover it all): move the stage or ask for people: 0.`)
  while (segments.length < people) {
    const big = segments.reduce((a, sgm) => (sgm.z1 - sgm.z0 > a.z1 - a.z0 ? sgm : a), segments[0])
    if (big.z1 - big.z0 < 17) break
    const mid = (big.z0 + big.z1) / 2
    segments.splice(segments.indexOf(big), 1, { x: big.x, z0: big.z0, z1: mid - 1.6 }, { x: big.x, z0: mid + 1.6, z1: big.z1 })
  }
  const walkers = []
  const chosen = segments.slice(0, people)
  if (chosen.length < people) console.warn(`life: asked for ${people} people, only ${chosen.length} clear walking segments exist in this world`)
  for (const seg of chosen) {
    const c = someone(Math.floor(r() * 1e6)); c.name = `npc${walkers.length + 1}`
    root.add(c.root); walkers.push({ c, x: seg.x, z0: seg.z0, z1: seg.z1, ph: r(), sp: speed * (0.85 + r() * 0.3), faceSeed: Math.floor(r() * 1e6) })
  }
  // cars: one direction, one speed, evenly spaced around a loop
  const loop = plan.road ? plan.road.z : null, vs = [], drivers = []
  if (loop && cars > 0) {
    const ids = carModels ?? w.cars ?? [], L = loop[1] - loop[0], n = Math.min(cars, Math.floor(L / 26))
    if (n < cars) console.warn(`life: asked for ${cars} cars, the road loop only fits ${n} without touching`)
    const kinds = ['sedan', 'hatch', 'pickup', 'taxi', 'van', 'angkot', 'motor', 'sedan']
    for (let i = 0; i < n; i++) { const v = ids.length ? model(ids[Math.floor(r() * ids.length)]) : vehicle(kinds[Math.floor(r() * kinds.length)], ['#d8433b', '#2f7de8', '#2e9c6a', '#f4f4f4', '#22242c'][Math.floor(r() * 5)])
      root.add(v)
      const drv = someone(Math.floor(r() * 1e6)); drv.name = `driver${i + 1}`; root.add(drv.root); drivers.push(drv)
      vs.push({ v, drv, off: (i / n) * L }) }
  }
  const TURN = 0.6
  function step(t) {
    for (const k of walkers) { // ping-pong along the stretch, turning round at each end
      // NPC expressions vary over time (never neutral forever); blink comes from idle/walk
      const faceIdx = Math.abs(Math.floor(t / 4.3) + k.faceSeed) % NPC_FACES.length
      k.c.setFace(NPC_FACES[faceIdx])
      const len = k.z1 - k.z0, leg = len / k.sp, P = 2 * (leg + TURN), u = (t + k.ph * P) % P, c = k.c
      c.root.visible = true; c.root.rotation.set(0, 0, 0)
      if (u < leg) { c.root.position.set(k.x, 0, k.z1 - u * k.sp); c.root.rotation.y = Math.PI; c.walk(t * 3.6 * k.sp) }
      else if (u < leg + TURN) { c.root.position.set(k.x, 0, k.z0); c.root.rotation.y = Math.PI + Math.PI * ((u - leg) / TURN); c.idle(t) }
      else if (u < 2 * leg + TURN) { c.root.position.set(k.x, 0, k.z0 + (u - leg - TURN) * k.sp); c.root.rotation.y = 0; c.walk(t * 3.6 * k.sp) }
      else { c.root.position.set(k.x, 0, k.z1); c.root.rotation.y = Math.PI * ((u - 2 * leg - TURN) / TURN); c.idle(t) }
    }
    if (loop) { const L = loop[1] - loop[0]
      for (const { v, drv, off } of vs) { const s = (((t * carSpeed + off) % L) + L) % L, z = dir < 0 ? loop[1] - s : loop[0] + s
        v.visible = true; v.position.set(plan.road.x, -0.2 + Math.abs(Math.sin(s * 2.2)) * 0.02, z); v.rotation.set(0, dir < 0 ? Math.PI : 0, Math.sin(s * 0.7) * 0.008)
        if (v.userData.spinWheels) v.userData.spinWheels(s, Math.sin(s * 0.35) * 4) // wheels roll with travel, slight steering weave
        else if (v.userData.part) for (const wh of ['wheel-fl', 'wheel-fr', 'wheel-rl', 'wheel-rr']) { try { v.userData.part(wh, (s / 0.85) * (180 / Math.PI)) } catch { /* GLB without rigged wheels: A-workstream pivot repair makes these spin */ } }
        if (drv) seatDriver(v, drv, t) } }
  }
  step(0)
  return { root, people: walkers.map((k) => k.c), drivers, cars: vs.map((x) => x.v), lanes, step,
    requested: { people, cars }, delivered: { people: walkers.length, cars: vs.length } }
}
