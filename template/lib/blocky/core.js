// Shared bits for the blocky look. Call setThree(THREE) once in a scene's create() before anything else.
export let T = null
export function setThree(three) { T = three }
export const D = (a) => (a * Math.PI) / 180
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const ease = (t) => { t = cl(t); return t * t * (3 - 2 * t) }
/** 0 -> 1 with a little overshoot: the snappy pose change the real shorts use (kit pop()). */
export const pop = (t, t0, d = 0.22) => { const x = cl((t - t0) / d); return x < 1 ? 1 + 0.18 * Math.sin(x * Math.PI) * (1 - x) * 2 - (1 - x) ** 3 : 1 }
let seed = 11
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
/** 0-255 sRGB triple -> THREE.Color */
export const srgb = (c) => new T.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, T.SRGBColorSpace)

// ---- render preset (render.mjs injects story.render + window.FK_RENDER_PRESET before load) ----
// draft 540x960/15fps, cpu-fast 720x1280 internal (master upscaled, disclosed), gpu-native 1080.
// No preset (preview) = full quality native. The engine + this library MUST honour it:
// canvas size, antialias, shadows, DOF, grade, light materials, merged city, jpeg quality.
const PRESET_DEFAULTS = { name: 'gpu-native', scale: 1, internal: null, antialias: true, shadows: true,
  dof: true, grade: true, materials: 'full', mergeCity: false, jpegQuality: 0.92, fpsCap: 30, vivid: false, vividNight: false, outline: false, cameraMove: false }
let PRESET = null
export function setRenderPreset(p) { PRESET = p ? { ...PRESET_DEFAULTS, ...p } : null; if (PRESET) globalThis.FK_RENDER_PRESET = PRESET; return renderPreset() }
export function renderPreset() {
  if (!PRESET) { const g = globalThis.FK_RENDER_PRESET; PRESET = g ? { ...PRESET_DEFAULTS, ...g } : { ...PRESET_DEFAULTS } }
  return PRESET
}
export const lightMaterials = () => renderPreset().materials === 'light'
/** Material factory honouring the preset: 'light' = MeshLambertMaterial (no PBR/clearcoat/normal
 * maps -- the big SwiftShader/CPU win), 'full' = MeshStandard/Physical as authored. */
export function stdMat(params = {}) {
  if (!lightMaterials()) return new T.MeshStandardMaterial(params)
  const { roughness, metalness, clearcoat, clearcoatRoughness, flatShading, normalMap, normalScale, envMapIntensity, ...keep } = params
  return new T.MeshLambertMaterial(keep)
}
export function physMat(params = {}) {
  if (!lightMaterials()) return new T.MeshPhysicalMaterial(params)
  const { roughness, metalness, clearcoat, clearcoatRoughness, flatShading, normalMap, normalScale, envMapIntensity, ...keep } = params
  return new T.MeshLambertMaterial(keep)
}
