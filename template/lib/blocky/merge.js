// Merged static geometry for the cpu-fast/draft presets (renderPreset().mergeCity).
// A built world (city/suburb/room/...) is hundreds of small static meshes; on CPU/SwiftShader
// draw calls + per-mesh material state dominate. mergeStatic() bakes every static, opaque,
// non-interactive mesh into a handful of meshes grouped by texture, with the material colour
// baked into vertex colours and texture repeat baked into UVs. Skipped (left as-is):
// vehicles, GLB models, traffic lights, backdrop/trees (w.clear/clearTrees remove them),
// sky dome, cast members, transparent materials, skinned meshes, signs' unique textures
// still merge per-texture. The frame check's solid boxes are measured BEFORE merging and
// stored on root.userData.solidsPrecomputed (direct.js propClips uses them), so CLIP
// detection is unchanged. Returns { before, after } mesh counts.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T } from './core.js'

const IMG_IDS = new WeakMap(); let imgSeq = 0
const imgKey = (img) => { if (!img) return 'none'; if (typeof img === 'object') { if (!IMG_IDS.has(img)) IMG_IDS.set(img, ++imgSeq); return 'img' + IMG_IDS.get(img) } return String(img) }
const SKIP_KEYS = ['vehicle', 'model', 'trafficLight', 'backdrop', 'tree', 'photoTree', 'skyDome', 'castRoot', 'carried', 'shell', 'sign']
function skipped(o, root) {
  for (let p = o; p && p !== root.parent; p = p.parent) {
    if (p.visible === false) return true
    for (const k of SKIP_KEYS) if (p.userData?.[k]) return true
    if (p === root) break
  }
  return false
}

export function mergeStatic(root) {
  root.updateMatrixWorld(true)
  const invRoot = new T.Matrix4().copy(root.matrixWorld).invert()
  // solids for the frame check, measured pre-merge (same rule as direct.js propClips)
  const solids = [], gameSolids = []
  const meshes = []
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return
    if (!skipped(o, root)) {
      const b = new T.Box3().setFromObject(o), sz = b.getSize(new T.Vector3())
      if (sz.y > 0.5 && b.max.y > 0.4 && b.min.y < 4 && sz.x < 80 && sz.z < 80)
        solids.push([b.clone().expandByScalar(-0.12), o.userData.tex && o.userData.tex !== 'none' ? o.userData.tex : 'part of the set'])
      if (sz.y >= 0.35 && sz.x <= 120 && sz.z <= 120) gameSolids.push(b) // game.js solids() rule
    }
    meshes.push(o)
  })
  if (solids.length) root.userData.solidsPrecomputed = solids
  if (gameSolids.length) root.userData.gameSolidsPrecomputed = gameSolids

  const buckets = new Map() // key -> { geos: [], mat }
  const remove = []
  for (const o of meshes) {
    if (skipped(o, root)) continue
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    if (mats.some((m) => !m || m.transparent || m.alphaTest > 0)) continue
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    if (!geo.attributes.position || !geo.attributes.normal) continue
    const mtx = new T.Matrix4().multiplyMatrices(invRoot, o.matrixWorld)
    geo.applyMatrix4(mtx)
    const groups = geo.groups?.length && mats.length > 1 ? geo.groups : [{ start: 0, count: geo.attributes.position.count, materialIndex: 0 }]
    let ok = true
    const parts = []
    for (const g of groups) {
      const m = mats[g.materialIndex ?? 0] ?? mats[0]
      if (!m || m.transparent) { ok = false; break }
      const n = g.count, start = g.start
      const sub = new T.BufferGeometry()
      for (const name of ['position', 'normal']) {
        const a = geo.attributes[name]
        sub.setAttribute(name, new T.BufferAttribute(a.array.slice(start * a.itemSize, (start + n) * a.itemSize), a.itemSize))
      }
      // uv with texture repeat/offset baked in (so one shared map serves every repeat)
      const uvA = geo.attributes.uv, uv = new Float32Array(n * 2)
      const rep = m.map?.repeat ?? { x: 1, y: 1 }, off = m.map?.offset ?? { x: 0, y: 0 }
      for (let i = 0; i < n; i++) {
        uv[i * 2] = (uvA ? uvA.getX(start + i) : 0) * rep.x + off.x
        uv[i * 2 + 1] = (uvA ? uvA.getY(start + i) : 0) * rep.y + off.y
      }
      sub.setAttribute('uv', new T.BufferAttribute(uv, 2))
      // vertex colour = material colour x existing vertex colour
      const colA = geo.attributes.color, col = new Float32Array(n * 3)
      const mc = m.color ?? new T.Color('#ffffff')
      for (let i = 0; i < n; i++) {
        const vc = m.vertexColors && colA ? [colA.getX(start + i), colA.getY(start + i), colA.getZ(start + i)] : [1, 1, 1]
        col[i * 3] = mc.r * vc[0]; col[i * 3 + 1] = mc.g * vc[1]; col[i * 3 + 2] = mc.b * vc[2]
      }
      sub.setAttribute('color', new T.BufferAttribute(col, 3))
      const basic = !!m.isMeshBasicMaterial
      const em = !basic && m.emissive && m.emissive.getHex() !== 0 ? `${m.emissive.getHexString()}:${(m.emissiveIntensity ?? 1).toFixed(2)}` : ''
      const mapKey = m.map ? imgKey(m.map.image) : 'none' // clones of one photo texture share the image: one bucket
      const key = `${basic ? 'basic' : 'lambert'}|${mapKey}|${m.side}|${em}|${m.fog === false ? 'nofog' : 'fog'}`
      parts.push([key, sub, m, basic, em])
    }
    if (!ok) continue
    for (const [key, sub, m, basic, em] of parts) {
      if (!buckets.has(key)) {
        let map = null
        if (m.map) { map = m.map.clone(); map.repeat.set(1, 1); map.offset.set(0, 0); map.wrapS = map.wrapT = T.RepeatWrapping; map.needsUpdate = true }
        const mat = basic
          ? new T.MeshBasicMaterial({ map, vertexColors: true, side: m.side, fog: m.fog !== false })
          : new T.MeshLambertMaterial({ map, vertexColors: true, side: m.side, fog: m.fog !== false,
              ...(em ? { emissive: m.emissive.clone(), emissiveIntensity: m.emissiveIntensity ?? 1 } : {}) })
        buckets.set(key, { geos: [], mat })
      }
      buckets.get(key).geos.push(sub)
    }
    remove.push(o)
  }
  for (const o of remove) o.parent?.remove(o)
  let added = 0
  for (const { geos, mat } of buckets.values()) {
    if (!geos.length) continue
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false)
    if (!merged) continue
    const mesh = new T.Mesh(merged, mat)
    mesh.userData.tex = 'none' // solids are precomputed; never one giant solid
    mesh.userData.mergedStatic = geos.length
    mesh.receiveShadow = true
    root.add(mesh); added++
  }
  const stats = { before: meshes.length, removed: remove.length, buckets: added }
  root.userData.mergeStats = stats
  return stats
}
