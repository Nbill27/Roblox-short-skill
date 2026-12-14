// Town-rule template helpers (kit 4.1.0): the "one impossible town rule -> escalating
// consequences -> punchline" story shape, as reusable engine pieces. Original code written
// for this kit; no third-party kit code is included. See api.md "Town-rule template" and
// script.md for the story shape, staging guidance and the expression-change rule for
// sustained group-laugh beats.
//
//   const coins = coinSystem(); scene.add(coins.root)
//   coins.rain(t, { count: 80, cx: 10, cz: 0, radius: 11 })   // falling spinning coins
//   coins.burst(t, sinceWord, { cx: 10, cy: 4.5, cz: -4.5 })  // explosion from a point
//   const pile = coinPile(); pile.position.set(10, 0, -4.5); pile.userData.setScale(0.85)
//   const duck = proceduralAnimal('duck', { color: '#f7c948' })
//   duck.userData.animate(t, 'walk' | 'idle' | 'sit' | 'laugh' | 'hop')
//   townCounter(d, 100)  // d.big with the escalation spacing rule documented
//
// Every helper presets userData.carried = true, so the frame check never treats instanced
// coins or a procedural animal as a wall the cast stands inside.
import { T, cl, stdMat } from './core.js'

const mat = (color, rough = 0.8) => stdMat({ color, roughness: rough })
const hash = (i, salt) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x) }

export const TOWN_RULE_ANIMALS = ['duck', 'frog', 'cat', 'penguin', 'fox']
export const GOLD = '#f7c948'

/**
 * Instanced falling/exploding coins (deterministic per index, one draw call).
 * rain(t, {count, cx, cz, radius, speed, height}): count coins loop-fall in a disc.
 * burst(t, k, {cx, cy, cz}): all coins explode ballistically from a point, k = seconds
 * since the trigger word (negative hides). hide() between beats.
 */
export function coinSystem({ count = 140, color = GOLD, size = 0.42 } = {}) {
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(size, size, size * 0.24, 18), mat(color, 0.35), count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.userData.carried = true
  mesh.visible = false
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1)
  const zero = new T.Matrix4().makeScale(0, 0, 0)
  return {
    root: mesh, mesh, count,
    hide() { mesh.visible = false },
    rain(t, { count: n = count, cx = 0, cz = 0, radius = 10, speed = 1, height = 13 } = {}) {
      for (let i = 0; i < count; i++) {
        if (i >= n) { mesh.setMatrixAt(i, zero); continue }
        const fall = (t * speed * (0.55 + hash(i, 3) * 0.5) + hash(i, 4)) % 1
        const a = hash(i, 1) * Math.PI * 2, r = Math.sqrt(hash(i, 2)) * radius
        v.set(cx + Math.cos(a) * r, height - fall * (height - 0.4), cz + Math.sin(a) * r)
        e.set(t * (3 + hash(i, 5) * 4) + i, i * 1.7, 0.6); q.setFromEuler(e)
        m.compose(v, q, sc); mesh.setMatrixAt(i, m)
      }
      mesh.instanceMatrix.needsUpdate = true; mesh.visible = n > 0
    },
    burst(t, k, { cx = 0, cy = 4, cz = 0 } = {}) {
      for (let i = 0; i < count; i++) {
        const a = hash(i, 21) * Math.PI * 2, sp = 4 + hash(i, 22) * 9, up = 7 + hash(i, 23) * 9
        const x = cx + Math.cos(a) * sp * k, y = cy + up * k - 11 * k * k, z = cz + Math.sin(a) * sp * k
        if (k < 0 || y < 0.2) mesh.setMatrixAt(i, zero)
        else { v.set(x, y, z); e.set(t * 9 + i, i, 0.5); q.setFromEuler(e); m.compose(v, q, sc); mesh.setMatrixAt(i, m) }
      }
      mesh.instanceMatrix.needsUpdate = true; mesh.visible = k >= 0
    },
  }
}

/** A growing coin mound. userData.setScale(s) shows/scales it (0 hides); grow it with the counter. */
export function coinPile({ color = GOLD, dark = '#e8a812', coins = 46 } = {}) {
  const g = new T.Group(); g.userData.carried = true; g.visible = false
  const mound = new T.Mesh(new T.ConeGeometry(4.6, 2.6, 24), mat(dark, 0.5)); mound.position.y = 1.3; g.add(mound)
  for (let i = 0; i < coins; i++) {
    const a = hash(i, 7) * Math.PI * 2, r = 1 + hash(i, 8) * 4.4
    const c = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.1, 14), mat(i % 3 ? color : '#ffe08a', 0.35))
    c.position.set(Math.cos(a) * r, Math.max(0.15, 2.5 - r * 0.5) + hash(i, 9) * 0.2, Math.sin(a) * r)
    c.rotation.set(hash(i, 10) * 0.9, hash(i, 11) * 3, hash(i, 12) * 0.9); g.add(c)
  }
  g.userData.setScale = (s) => { g.visible = s > 0.02; g.scale.setScalar(Math.max(0.02, s)) }
  return g
}

/** One hero coin (the single coin that lands on a hat). carried preset. */
export function heroCoin({ color = GOLD, size = 0.55 } = {}) {
  const c = new T.Mesh(new T.CylinderGeometry(size, size, size * 0.22, 20), mat(color, 0.3))
  c.userData.carried = true; c.visible = false
  return c
}

/**
 * Counter escalation: show the counted number big. d.big may NOT run on consecutive
 * lines (the check errors), so space counter beats with a non-counter beat between
 * (1 ... 100 ... 1000, never 100 then 1000 on adjacent lines).
 */
export function townCounter(d, value) { d.big(value); return value }

/**
 * Face for an escalating group beat: faces = [before, reaction, peak], n = d.cut(...)
 * result. Sustained group laughter MUST change faces mid-line (before -> laugh -> peak
 * on the escalation word) or the EXPRESSION check rejects the beat: one held laugh
 * face for a whole line is the classic town-rule failure.
 */
export function escalatingFace(n, faces) { return faces[Math.min(n, faces.length - 1)] }

// ---------------------------------------------------------------- procedural animals
// Original blocky animals with real pivots: head, wings/flippers/arms, tail, feet.
// userData.animate(t, mode): 'walk' (waddle/trot/hop steps), 'idle', 'sit', 'laugh'
// (appendages flap, mouth/beak opens, head bobs), 'hop'. Scale the group for a giant
// reveal (a house-tall duck is scale ~1 as built; a pet is ~0.25).
function ball(parent, r, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new T.Mesh(new T.SphereGeometry(r, 20, 14), mat(color)); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m
}
function cone(parent, r, h, color, x, y, z) {
  const m = new T.Mesh(new T.ConeGeometry(r, h, 12), mat(color)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m
}
function block(parent, w, h, d, color, x, y, z) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m
}
function eyes(head, dx, y, z, r = 0.21) {
  for (const s of [-1, 1]) {
    ball(head, r, '#22242c', s * dx, y, z)
    ball(head, r * 0.34, '#ffffff', s * (dx + 0.06), y + r * 0.55, z + r * 0.8)
  }
}

const BUILDERS = {
  duck(color, accent) {
    const g = new T.Group()
    ball(g, 2.6, color, 0, 2.6, 0, 1, 0.82, 1.25)
    ball(g, 2.2, '#ffe08a', 0, 2.1, 0.7, 0.9, 0.7, 1.1)
    const head = new T.Group(); head.position.set(0, 5.2, 2.4); g.add(head)
    ball(head, 1.45, color, 0, 0, 0)
    ball(head, 0.85, accent, 0, -0.28, 1.35, 1.15, 0.42, 1.25)
    const jaw = ball(head, 0.7, '#d97a1e', 0, -0.62, 1.25, 1.05, 0.3, 1.1)
    eyes(head, 0.62, 0.42, 1.22)
    for (const s of [-1, 1]) ball(head, 0.34, '#f6a5b8', s * 1.05, -0.25, 0.95, 1, 0.7, 0.5)
    const tuft = cone(head, 0.4, 1.0, '#e8a812', 0, 1.55, -0.2); tuft.rotation.x = -0.5
    const wings = []
    for (const s of [-1, 1]) {
      const pivot = new T.Group(); pivot.position.set(s * 2.2, 3.4, 0.2); g.add(pivot)
      ball(pivot, 1.7, '#e8a812', s * 0.55, -0.7, -0.3, 0.32, 0.75, 1.15)
      wings.push({ pivot, s })
    }
    const tail = cone(g, 1.1, 2.2, '#e8a812', 0, 3.6, -3.1); tail.rotation.x = -1.9
    const feet = []
    for (const s of [-1, 1]) {
      const leg = block(g, 0.42, 1.1, 0.42, accent, s * 1.1, 0.55, 0.5)
      const foot = block(g, 1.15, 0.22, 1.7, accent, s * 1.1, 0.11, 0.95)
      feet.push({ leg, foot, s, z: 0.95, lz: 0.5 })
    }
    return { g, head, jaw, jawY: -0.62, wings, tail, tailX: -1.9, feet, gait: 'waddle' }
  },
  frog(color, accent) {
    const g = new T.Group()
    ball(g, 2.3, color, 0, 1.9, 0, 1.1, 0.78, 1.05)
    ball(g, 1.8, '#e8f6c8', 0, 1.45, 0.75, 0.95, 0.65, 0.9)
    const head = new T.Group(); head.position.set(0, 3.4, 1.5); g.add(head)
    ball(head, 1.55, color, 0, 0, 0, 1.15, 0.8, 1)
    const jaw = ball(head, 1.1, '#bfe89a', 0, -0.55, 0.55, 1.15, 0.35, 0.9)
    for (const s of [-1, 1]) { // eye stalks
      ball(head, 0.52, color, s * 0.85, 1.05, 0.35)
      ball(head, 0.34, '#ffffff', s * 0.85, 1.18, 0.72)
      ball(head, 0.18, '#22242c', s * 0.85, 1.22, 1.0)
      ball(head, 0.36, '#f6a5b8', s * 1.35, -0.3, 0.85, 1, 0.7, 0.5)
    }
    const wings = [] // front arms
    for (const s of [-1, 1]) {
      const pivot = new T.Group(); pivot.position.set(s * 1.9, 2.2, 1.1); g.add(pivot)
      ball(pivot, 0.85, color, s * 0.3, -0.85, 0.2, 0.35, 1, 0.45)
      ball(pivot, 0.42, accent, s * 0.45, -1.75, 0.45, 1.1, 0.3, 1.2)
      wings.push({ pivot, s })
    }
    const feet = []
    for (const s of [-1, 1]) {
      ball(g, 1.05, color, s * 2.15, 1.0, -0.7, 0.55, 0.9, 1.25) // folded thigh
      const foot = block(g, 1.05, 0.22, 1.9, accent, s * 2.3, 0.11, 0.75)
      feet.push({ leg: null, foot, s, z: 0.75, lz: 0 })
    }
    return { g, head, jaw, jawY: -0.55, wings, tail: null, feet, gait: 'hop' }
  },
  cat(color, accent) {
    const g = new T.Group()
    ball(g, 2.2, color, 0, 2.3, -0.3, 0.95, 0.85, 1.3)
    ball(g, 1.7, '#fff3e0', 0, 1.9, 0.55, 0.85, 0.7, 1)
    const head = new T.Group(); head.position.set(0, 4.6, 2.1); g.add(head)
    ball(head, 1.5, color, 0, 0, 0, 1.05, 0.95, 0.95)
    const jaw = ball(head, 0.75, '#fff3e0', 0, -0.72, 0.95, 1, 0.5, 0.8)
    ball(head, 0.22, '#e2574c', 0, -0.28, 1.42, 1.2, 0.7, 0.6) // nose
    eyes(head, 0.62, 0.35, 1.28, 0.23)
    const ears = []
    for (const s of [-1, 1]) {
      const ear = cone(head, 0.55, 1.15, color, s * 0.95, 1.45, -0.1); ear.rotation.z = -s * 0.25
      cone(head, 0.3, 0.7, '#f6a5b8', s * 0.92, 1.42, 0.12).rotation.z = -s * 0.25
      ears.push({ ear, s })
      for (let wI = 0; wI < 3; wI++) { const w = block(head, 1.15, 0.045, 0.045, '#ffffff', s * 1.35, -0.35 + wI * 0.18, 1.15); w.rotation.z = s * (wI - 1) * 0.16 }
    }
    const wings = [] // front paws
    for (const s of [-1, 1]) {
      const pivot = new T.Group(); pivot.position.set(s * 1.35, 2.6, 1.6); g.add(pivot)
      ball(pivot, 0.8, color, 0, -1.05, 0.1, 0.42, 1.25, 0.5)
      ball(pivot, 0.48, '#fff3e0', 0, -2.15, 0.35, 0.95, 0.4, 1.25)
      wings.push({ pivot, s })
    }
    const tailSegs = []
    let parent = g, px = 0, py = 3.1, pz = -2.9
    for (let i = 0; i < 4; i++) {
      const pivot = new T.Group(); pivot.position.set(px, py, pz); parent.add(pivot)
      ball(pivot, 0.42 - i * 0.05, i === 3 ? '#fff3e0' : color, 0, 0.55, -0.25, 0.8, 1.5, 0.8)
      tailSegs.push(pivot); parent = pivot; px = 0; py = 1.05; pz = -0.45
    }
    const feet = []
    for (const s of [-1, 1]) {
      const foot = block(g, 0.95, 0.24, 1.6, '#fff3e0', s * 1.45, 0.12, -1.5)
      feet.push({ leg: null, foot, s, z: -1.5, lz: 0 })
    }
    return { g, head, jaw, jawY: -0.72, wings, tail: tailSegs[0], tailSegs, ears, feet, gait: 'trot' }
  },
  penguin(color, accent) {
    const g = new T.Group()
    ball(g, 2.35, color, 0, 2.9, 0, 0.95, 1.18, 0.95)
    ball(g, 1.85, '#ffffff', 0, 2.55, 0.85, 0.82, 1.05, 0.75)
    const head = new T.Group(); head.position.set(0, 5.6, 0.35); g.add(head)
    ball(head, 1.35, color, 0, 0, 0)
    ball(head, 1.05, '#ffffff', 0, -0.25, 0.55, 0.9, 0.85, 0.8)
    cone(head, 0.42, 0.95, accent, 0, -0.3, 1.55).rotation.x = Math.PI / 2
    const jaw = cone(head, 0.34, 0.8, '#d97a1e', 0, -0.62, 1.45); jaw.rotation.x = Math.PI / 2
    eyes(head, 0.55, 0.42, 1.08, 0.19)
    for (const s of [-1, 1]) ball(head, 0.3, '#f6a5b8', s * 0.95, -0.35, 0.85, 1, 0.7, 0.5)
    const wings = [] // flippers
    for (const s of [-1, 1]) {
      const pivot = new T.Group(); pivot.position.set(s * 2.0, 4.1, 0.1); g.add(pivot)
      ball(pivot, 1.55, color, s * 0.35, -1.15, 0, 0.3, 1, 0.62)
      wings.push({ pivot, s })
    }
    const tail = cone(g, 0.8, 1.6, color, 0, 1.15, -2.15); tail.rotation.x = -2.2
    const feet = []
    for (const s of [-1, 1]) {
      const foot = block(g, 1.15, 0.24, 1.8, accent, s * 0.95, 0.12, 0.85)
      feet.push({ leg: null, foot, s, z: 0.85, lz: 0 })
    }
    return { g, head, jaw, jawY: -0.62, wings, tail, tailX: -2.2, feet, gait: 'waddle' }
  },
  fox(color, accent) {
    const g = new T.Group()
    ball(g, 2.15, color, 0, 2.35, -0.35, 0.92, 0.82, 1.32)
    ball(g, 1.6, '#fff3e0', 0, 1.95, 0.5, 0.82, 0.68, 1)
    const head = new T.Group(); head.position.set(0, 4.55, 2.15); g.add(head)
    ball(head, 1.42, color, 0, 0, 0, 1, 0.92, 0.95)
    ball(head, 0.95, '#fff3e0', 0, -0.5, 0.95, 0.85, 0.62, 1.05) // snout
    const jaw = ball(head, 0.7, '#f2ddc4', 0, -0.95, 0.9, 0.8, 0.35, 0.95)
    ball(head, 0.24, '#22242c', 0, -0.3, 1.85, 1.1, 0.8, 0.7) // nose
    eyes(head, 0.6, 0.38, 1.2, 0.22)
    const ears = []
    for (const s of [-1, 1]) {
      const ear = cone(head, 0.58, 1.5, color, s * 0.92, 1.6, -0.15); ear.rotation.z = -s * 0.2
      cone(head, 0.3, 0.95, '#3a2a20', s * 0.95, 1.85, -0.05).rotation.z = -s * 0.2
      ears.push({ ear, s })
    }
    const wings = [] // front legs
    for (const s of [-1, 1]) {
      const pivot = new T.Group(); pivot.position.set(s * 1.25, 2.5, 1.55); g.add(pivot)
      ball(pivot, 0.78, color, 0, -1.0, 0.05, 0.4, 1.25, 0.48)
      ball(pivot, 0.46, '#3a2a20', 0, -2.1, 0.3, 0.9, 0.42, 1.2)
      wings.push({ pivot, s })
    }
    const tailSegs = []
    let parent = g, px = 0, py = 2.9, pz = -2.95
    for (let i = 0; i < 3; i++) {
      const pivot = new T.Group(); pivot.position.set(px, py, pz); parent.add(pivot)
      ball(pivot, 0.85 - i * 0.1, i === 2 ? '#fff3e0' : color, 0, 0.35, -0.75, 0.85, 0.95, 1.35)
      tailSegs.push(pivot); parent = pivot; px = 0; py = 0.55; pz = -1.35
    }
    const feet = []
    for (const s of [-1, 1]) {
      const foot = block(g, 0.9, 0.24, 1.55, '#3a2a20', s * 1.35, 0.12, -1.7)
      feet.push({ leg: null, foot, s, z: -1.7, lz: 0 })
    }
    return { g, head, jaw, jawY: -0.95, wings, tail: tailSegs[0], tailSegs, ears, feet, gait: 'trot' }
  },
}
const DEFAULT_COLORS = {
  duck: ['#f7c948', '#f28c28'], frog: ['#3fae5a', '#f2b233'], cat: ['#e8913a', '#e2574c'],
  penguin: ['#2b3245', '#f28c28'], fox: ['#e06a2c', '#f2b233'],
}

/**
 * An original procedural animal: 'duck' | 'frog' | 'cat' | 'penguin' | 'fox'.
 * opts: { color, accent, scale }. Returns a Group (carried preset) with
 * userData.animate(t, mode) and userData.animal = kind. Modes: walk, idle, sit,
 * laugh, hop. Call animate every frame the animal is visible; a reveal that only
 * slides in without animate() reads as a statue and fails the motion audit.
 */
export function proceduralAnimal(kind, { color, accent, scale = 1 } = {}) {
  const build = BUILDERS[kind]
  if (!build) throw new Error(`proceduralAnimal: unknown animal "${kind}". Use ${TOWN_RULE_ANIMALS.join(', ')}`)
  const [dc, da] = DEFAULT_COLORS[kind]
  const parts = build(color ?? dc, accent ?? da)
  const { g, head, jaw, jawY, wings, tail, tailX, tailSegs, ears, feet, gait } = parts
  g.userData.carried = true
  g.userData.animal = kind
  g.scale.setScalar(scale)
  // animate() ADDS its bob/hop offset to g.position.y: set position first, then animate.
  g.userData.animate = (t, mode = 'idle') => {
    const laugh = mode === 'laugh', walk = mode === 'walk', hopMode = mode === 'hop' || (gait === 'hop' && walk)
    const flap = laugh ? Math.sin(t * 14) * 0.85 : walk ? Math.sin(t * 7) * 0.32 : Math.sin(t * 2.4) * 0.12
    for (const w of wings) w.pivot.rotation.z = w.s * (0.25 + flap)
    head.rotation.x = laugh ? Math.sin(t * 11) * 0.22 - 0.15 : Math.sin(t * 3.2) * 0.1
    head.rotation.y = Math.sin(t * 1.7) * 0.22
    if (jaw) jaw.position.y = jawY - (laugh ? Math.abs(Math.sin(t * 11)) * 0.4 : 0)
    if (ears) for (const { ear, s } of ears) ear.rotation.x = Math.sin(t * (laugh ? 13 : 4) + s) * 0.14
    if (tailSegs) tailSegs.forEach((seg, i) => { seg.rotation.y = Math.sin(t * (laugh ? 10 : 5) - i * 0.7) * 0.32 })
    else if (tail) tail.rotation.x = (tailX ?? 0) + Math.sin(t * (laugh ? 13 : 5)) * 0.18
    if (hopMode) {
      const air = Math.abs(Math.sin(t * 6.5))
      g.position.y += air * 0.85
      g.scale.y = scale * (1 - 0.16 * (1 - air) ** 2 + 0.08 * air)
      g.rotation.z = Math.sin(t * 6.5) * 0.04
      for (const f of feet) { f.foot.position.z = f.z + air * 0.5; f.foot.position.y = 0.11 + air * 0.3 }
    } else if (walk) {
      g.position.y += Math.abs(Math.sin(t * 7)) * 0.14
      g.scale.y = scale
      g.rotation.z = Math.sin(t * 7) * (gait === 'waddle' ? 0.07 : 0.03)
      for (const f of feet) {
        const ph = Math.sin(t * 7 + (f.s > 0 ? Math.PI : 0))
        f.foot.position.z = f.z + ph * 0.55; f.foot.position.y = 0.11 + Math.max(0, ph) * 0.35
        if (f.leg) f.leg.position.z = f.lz + ph * 0.3
      }
    } else {
      g.position.y += mode === 'sit' ? -0.35 : Math.sin(t * 2.4) * 0.05
      g.scale.y = scale * (mode === 'sit' ? 0.94 : 1)
      g.rotation.z = Math.sin(t * 2.4) * 0.02
      for (const f of feet) { f.foot.position.z = f.z; f.foot.position.y = 0.11; if (f.leg) f.leg.position.z = f.lz }
    }
  }
  return g
}
