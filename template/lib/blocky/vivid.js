// cpu-vivid / cpu-vivid-night look (kit 4.2.0): ink outline (inverted hull on cast/hero
// props only, world stays clean), rim + fill light, blob contact shadows, sparkle dust.
// AA + ACES tone mapping come from the preset (engine.js); the vivid grade is in finish.js.
// Original implementation for this kit. Usage in a scene:
//   if (renderPreset().vivid) S.fx = vividize(scene, { world: w, cast: [hero.root, duck], night: renderPreset().vividNight })
//   in update(): if (S.fx) updateVivid(S.fx, t, [hero.root, duck])
import { T } from './core.js'

const rnd = (i, salt) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x) }
const INK = () => new T.MeshBasicMaterial({ color: '#14100c', side: T.BackSide })

export function addOutline(root, k = 1.045) {
  if (!root) return 0
  const meshes = []
  root.traverse((o) => { if (o.isMesh && !o.userData.ink && o.material && !o.material.transparent) meshes.push(o) })
  for (const m of meshes) {
    const hull = new T.Mesh(m.geometry, INK())
    hull.scale.setScalar(k); hull.userData.ink = true; hull.castShadow = false; hull.receiveShadow = false
    m.add(hull)
  }
  return meshes.length
}

export function sparkleDust(n = 90, { center = [10, 0], night = false } = {}) {
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { pos[i*3] = center[0] + (rnd(i,1)-0.5)*22; pos[i*3+1] = 0.6 + rnd(i,2)*8.5; pos[i*3+2] = center[1] + (rnd(i,3)-0.5)*18 }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  const pts = new T.Points(geo, new T.PointsMaterial({ color: night ? '#bcd0ff' : '#ffe9a8', size: 0.14, transparent: true, opacity: 0.75, depthWrite: false }))
  pts.userData.carried = true; pts.frustumCulled = false
  return pts
}

/** Apply the vivid look. opts: { world (world() result, for sun/hemi), cast: [Object3D...],
 *  night: bool, dust: bool, center: [x,z] }. Returns state for updateVivid(). */
export function vividize(scene, { world: w = null, cast = [], night = false, dust = true, center = [10, 0] } = {}) {
  let inked = 0
  for (const c of cast) inked += addOutline(c, 1.045)
  const rim = new T.DirectionalLight(night ? '#8fb4ff' : '#ffe2b0', night ? 1.25 : 1.1)
  rim.position.set(center[0] + 16, 18, center[1] - 30); scene.add(rim)
  const fill = new T.DirectionalLight(night ? '#5a6fb8' : '#bcd8ff', night ? 0.3 : 0.35)
  fill.position.set(center[0] - 28, 10, center[1] + 30); scene.add(fill)
  if (w?.sun) { // richer key light; world receives but does not cast (shadow cost control)
    w.sun.intensity = night ? Math.max(w.sun.intensity, 0.9) : 2.35
    if (w.hemi && !night) w.hemi.intensity = 1.45
    Object.assign(w.sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22 })
    w.sun.shadow.camera.updateProjectionMatrix(); w.sun.shadow.radius = 3; w.sun.shadow.mapSize.set(1024, 1024)
    w.root?.traverse((o) => { if (o.isMesh) o.castShadow = false })
  }
  const blobs = []
  const blobGeo = new T.CircleGeometry(1, 24)
  for (let i = 0; i < Math.max(cast.length, 1); i++) {
    const b = new T.Mesh(blobGeo, new T.MeshBasicMaterial({ color: '#1a1408', transparent: true, opacity: night ? 0.38 : 0.30, depthWrite: false }))
    b.rotation.x = -Math.PI / 2; b.position.y = 0.03; b.renderOrder = 1; b.userData.carried = true
    scene.add(b); blobs.push(b)
  }
  const dustPts = dust ? sparkleDust(90, { center, night }) : null
  if (dustPts) scene.add(dustPts)
  return { inked, rim, fill, blobs, dust: dustPts, night }
}

/** Per-frame: blobs follow targets (Object3D list, same order as cast), dust drifts. */
export function updateVivid(fx, t, targets = []) {
  if (!fx) return
  targets.forEach((o, i) => {
    const b = fx.blobs[i]; if (!b || !o) return
    b.visible = o.visible !== false
    b.position.x = o.position.x + 0.35; b.position.z = o.position.z + 0.15
    const r = 1.15 * (o.scale?.x ?? 1); b.scale.set(r, r * 0.72, 1)
  })
  if (fx.dust) { fx.dust.rotation.y = t * 0.016; fx.dust.position.y = Math.sin(t * 0.8) * 0.35
    fx.dust.material.opacity = 0.55 + Math.sin(t * 2.3) * 0.25 }
}
