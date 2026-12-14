// Synthesized sound effects and room beds, each with a natural level ("naive", LU relative to the voice); the mix
// places every event 6 dB under its naive level, the way the claude-animated-shorts kit does (MIT, with permission).
// SFX[name](r) -> mono Float32Array or [L,R]. BEDS[name](dur, r) -> [L,R].
// ONE registry for every sound a scene may name: audio/registry.mjs. Scene sounds the narration names
// (car horn, police whistle, group laughter, brake squeal, bite crunch, rain patter, thud, sparkle) are
// synthesized here locally -- original, no downloads -- ported from the Hujan Permen v4 production
// (remake/project/audio-v4.py). They are LOUD on purpose: a named scene sound must be clearly audible,
// never a generic pop/ting buried under the music. Unknown names are a hard error (registry.mjs).
import { SR, TAU, ns, noise, wobble, lp, hp, bp, sweep, modal, chirp, fades, shape, widen, pan, stereo, place, m2f } from './dsp.mjs'
import { glock, bell, timpani, cymbal, snare } from './instruments.mjs'

const mix = (...xs) => { const n = Math.max(...xs.map((x) => x.length)), y = new Float32Array(n); for (const x of xs) for (let i = 0; i < x.length; i++) y[i] += x[i]; return y }
const at = (x, t, n) => { const y = new Float32Array(n); y.set(x.subarray(0, Math.max(0, n - ns(t))), ns(t)); return y }

/** Noise whoosh: the band and level rise to `peak` (s) then fall; an early peak = ease-out burst. */
export function whoosh(dur, r, peak = 0.3, lo = 350, hi = 2200, tail = 0.25) {
  const n = ns(dur), up = (t) => t < peak ? t / peak : Math.exp(-(t - peak) / (tail * 1.3))
  const y = sweep(noise(n, r, 'pink'), (t) => lo + (hi - lo) * up(t), 0.9), air = hp(noise(n, r), 4000)
  for (let i = 0; i < n; i++) { const t = i / SR, e = t < peak ? (t / peak) ** 2.2 : Math.exp(-(t - peak) / tail); y[i] = (y[i] * 3 + air[i] * 0.15 * e) * e }
  return fades(y, 0.005, 0.04)
}

export const SFX = {
  // movement / transitions
  whoosh: { naive: -12, make: (r) => whoosh(0.7, r, 0.28) },
  swish: { naive: -14, make: (r) => whoosh(0.3, r, 0.07, 900, 4200, 0.1) },
  swoosh_up: { naive: -12, make: (r) => whoosh(0.6, r, 0.45, 300, 5000, 0.12) },
  riser: { naive: -10, make: (r) => { const d = 2.2, n = ns(d), x = sweep(noise(n, r, 'pink'), (t) => 300 + 6000 * (t / d) ** 2, 1.5), tn = chirp(d, (t) => 180 * 2 ** (2.5 * t / d), (t) => 0.25 * t / d)
    for (let i = 0; i < n; i++) x[i] = (x[i] * 2 + tn[i]) * (i / n) ** 2; return fades(x, 0.01, 0.01) } },
  // impacts
  boom: { naive: -6, make: (r) => mix(chirp(2, (t) => 55 * Math.exp(-t / 0.6) + 28, (t) => Math.exp(-t / 0.7)), shape(lp(noise(ns(1), r, 'brown'), 160), (t) => 4 * Math.exp(-t / 0.25))) },
  thud: { naive: -10, make: (r) => mix(modal(0.4, [[r.u(80, 100), 1, 0.12], [r.u(150, 190), 0.5, 0.06]], r), shape(lp(noise(ns(0.15), r, 'pink'), 400), (t) => 1.5 * Math.exp(-t / 0.03))) },
  hit: { naive: -6, make: (r) => mix(timpani(m2f(38), 1, r, 1.8), Array.from(cymbal(0.5, r, 1.6))) },
  // UI / cartoon
  pop: { naive: -12, make: (r) => fades(chirp(0.12, (t) => 950 * Math.exp(-t / 0.025) + 280, (t) => Math.exp(-t / 0.04)), 0.001, 0.02) },
  click: { naive: -16, make: (r) => mix(modal(0.05, [[r.u(2800, 3400), 1, 0.006]], r), shape(hp(noise(ns(0.01), r), 3000), (t) => Math.exp(-t / 0.002))) },
  tick: { naive: -20, make: (r) => modal(0.08, [[r.u(2400, 2700), 1, 0.006], [5200, 0.5, 0.003]], r) },
  ding: { naive: -10, make: (r) => bell(m2f(84), 0.8, r, 1.6) },
  sparkle: { naive: -14, make: (r) => { const y = new Float32Array(ns(1.4)); [84, 88, 91, 96, 100].forEach((m, k) => place([y, new Float32Array(y.length)], glock(m2f(m), 0.5 - k * 0.05, r, 0.9), k * 0.05)); return y } },
  correct: { naive: -10, make: (r) => { const y = new Float32Array(ns(0.9)); [72, 76, 79].forEach((m, k) => place([y, new Float32Array(y.length)], bell(m2f(m), 0.7, r, 0.6), k * 0.11)); return y } },
  wrong: { naive: -10, make: (r) => { const t = (i) => i / SR, n = ns(0.5), y = new Float32Array(n); for (let i = 0; i < n; i++) { const f = t(i) < 0.22 ? 233 : 175; y[i] = (Math.sin(TAU * f * t(i)) + 0.4 * Math.sin(TAU * 2 * f * t(i))) * Math.exp(-5 * (t(i) % 0.22)) * 0.6 } return fades(y, 0.003, 0.05) } },
  bubble: { naive: -14, make: (r) => fades(chirp(0.15, (t) => 400 + 6000 * t, (t) => Math.exp(-t / 0.05)), 0.002, 0.02) },
  beep: { naive: -13, make: (r) => fades(chirp(0.12, () => 1000), 0.004, 0.02) },
  alarm: { naive: -12, make: (r) => fades(chirp(1.6, (t) => ((t * 2.5) % 1 < 0.5 ? 880 : 660), (t) => Math.exp(-t / 1.4)), 0.005, 0.1) },
  static: { naive: -6, make: (r) => { const n = ns(1), x = bp(noise(n, r), 900, 6000), w = wobble(n, r, 30); for (let i = 0; i < n; i++) x[i] *= (0.6 + 0.4 * w[i]) * (i < n * 0.7 ? 1 : ((n - i) / (n * 0.3)) ** 3); return fades(x, 0.002, 0.02) } },
  // real-world
  typing: { naive: -16, make: (r) => { const y = new Float32Array(ns(1.6)); for (let t = 0; t < 1.5; t += r.u(0.07, 0.16)) place([y, new Float32Array(y.length)], modal(0.04, [[r.u(1800, 3200), 1, 0.005], [r.u(500, 900), 0.4, 0.01]], r), t); return y } },
  paper: { naive: -16, make: (r) => { const n = ns(0.35), x = bp(noise(n, r), 2000, 7000), w = wobble(n, r, 40); for (let i = 0; i < n; i++) x[i] *= Math.max(0, w[i]) * Math.sin(Math.PI * i / n); return x } },
  camera: { naive: -12, make: (r) => mix(modal(0.03, [[3000, 1, 0.004]], r), at(shape(bp(noise(ns(0.08), r), 1500, 6000), (t) => Math.exp(-t / 0.02)), 0.03, ns(0.12))) },
  cash: { naive: -10, make: (r) => mix(bell(m2f(88), 0.7, r, 1.2), at(modal(0.3, [[r.u(3000, 4000), 1, 0.05], [r.u(5000, 6000), 0.6, 0.03]], r), 0.12, ns(1.2))) },
  phone_ring: { naive: -8, make: (r) => { const n = ns(1.3), y = new Float32Array(n); for (const k0 of [0, 0.62]) { const m = ns(0.45); for (let i = 0; i < m; i++) { const t = i / SR, g = Math.sin(TAU * 20 * t) > 0 ? 1 : 0.4; y[ns(k0) + i] += (Math.sin(TAU * 1180 * t) + 0.6 * Math.sin(TAU * 1420 * t)) * g * 0.5 } } return fades(y, 0.005, 0.03) } },
  door: { naive: -10, make: (r) => mix(modal(0.6, [[r.u(90, 120), 1, 0.15], [r.u(240, 300), 0.5, 0.08], [r.u(700, 900), 0.2, 0.03]], r), at(shape(bp(noise(ns(0.4), r), 300, 2000), (t) => 0.3 * Math.exp(-t / 0.1)), 0, ns(0.6))) },
  footstep: { naive: -18, make: (r) => mix(modal(0.12, [[r.u(90, 140), 1, 0.03]], r), shape(bp(noise(ns(0.08), r), 300, 3000), (t) => 0.6 * Math.exp(-t / 0.015))) },
  splash: { naive: -8, make: (r) => { const n = ns(1.2), x = bp(noise(n, r), 400, 6000); for (let i = 0; i < n; i++) { const t = i / SR; x[i] *= Math.min(1, t / 0.02) * Math.exp(-t / 0.3) } return x } },
  crowd_cheer: { naive: -10, make: (r) => { const n = ns(2.8), y = stereo(n); for (let p = 0; p < 18; p++) { const f0 = r.u(110, 260), a = r.u(0.05, 0.4), d = r.u(0.8, 1.8); place(y, pan(shape(bp(chirp(d, (t) => f0 * (1 + 0.15 * Math.sin(TAU * r.u(3, 6) * t)) * (1 + 0.3 * t)), f0, f0 * 8), (t) => Math.min(1, t / 0.08) * Math.exp(-t / d)), r.u(-0.8, 0.8)), a) }
    for (let c = 0; c < 140; c++) place(y, pan(shape(bp(noise(ns(0.04), r), 900, 3000), (t) => Math.exp(-t / 0.007)), r.u(-0.9, 0.9)), r.u(0.1, 2.6)); return y } },
  heartbeat: { naive: -10, make: (r) => mix(modal(0.4, [[55, 1, 0.08]], r), at(modal(0.3, [[48, 0.7, 0.07]], r), 0.28, ns(0.9))) },
  engine: { naive: -4, make: (r) => { const d = 5, n = ns(d), rum = lp(noise(n, r, 'brown'), 260), body = bp(noise(n, r, 'pink'), 120, 1800); for (let i = 0; i < n; i++) { const t = i / SR; rum[i] = (rum[i] * 6 + body[i]) * Math.min(1, t / 0.35) * (t > d - 1 ? (d - t) : 1) } return widen(rum) } },
}

// ---- scene-sound pack: real sounds for things the narration names (see header) ----
const normPeak = (x, peak = 0.9) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x }
function carHorn(r, dur = 0.55) { // dual-tone (392+494 Hz) saw-ish harmonics, slight pitch sag
  const n = ns(dur), y = new Float32Array(n), f1 = r.u(360, 420), f2 = f1 * 1.26
  for (const f of [f1, f2]) for (const [h, w] of [[1, 1], [2, 0.55], [3, 0.32], [4, 0.18], [5, 0.1]])
    for (let i = 0; i < n; i++) { const t = i / SR; y[i] += w * Math.sin(TAU * f * h * (1 - 0.012 * t / dur) * t) }
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] *= Math.min(1, t / 0.015, (dur - t) / 0.06) }
  return normPeak(y)
}
function policeWhistle(r, dur = 0.75) { // two blasts, pea rattle AM at 31 Hz + breath noise
  const n = ns(dur), y = new Float32Array(n), nz = lp(noise(n, r), 6000)
  for (let i = 0; i < n; i++) { const t = i / SR, gate = (t < 0.3 || t > 0.4) ? 1 : 0, am = 0.72 + 0.28 * Math.sin(TAU * 31 * t)
    y[i] = ((Math.sin(TAU * 2350 * t) + 0.35 * Math.sin(TAU * 4700 * t)) * am + 0.25 * nz[i]) * gate * Math.min(1, t / 0.01) }
  return fades(normPeak(y), 0.002, 0.03)
}
function groupLaugh(r, dur = 1.6, voices = 5) { // overlapping "ha" bursts, falling pitch per voice
  const y = new Float32Array(ns(dur))
  for (let v = 0; v < voices; v++) { const f0 = 330 * r.u(0.85, 1.5), off = r.u(0, 0.12)
    for (let b = 0; b < 6; b++) { const st = off + b * r.u(0.16, 0.21); if (st > dur - 0.15) break
      const m = ns(0.13), seg = new Float32Array(m)
      for (let i = 0; i < m; i++) { const t = i / SR, f = f0 * (1.15 - 0.35 * t / 0.13) * (1 - 0.05 * b)
        seg[i] = (Math.sin(TAU * f * t) + 0.6 * Math.sin(2 * TAU * f * t) + 0.3 * Math.sin(3 * TAU * f * t)) * Math.sin(Math.PI * t / 0.13) ** 1.5 }
      place([y, new Float32Array(y.length)], seg, st) } }
  return normPeak(y, 0.85)
}
function brakeSqueal(r, dur = 0.6) { // descending squeal + tyre noise, swell in/out
  const n = ns(dur), y = chirp(dur, (t) => 1900 - 800 * t / dur, (t) => Math.sin(Math.PI * t / dur)), nz = lp(noise(n, r), 2500)
  for (let i = 0; i < n; i++) y[i] += 0.4 * nz[i] * Math.sin(Math.PI * i / n)
  return normPeak(y, 0.8)
}
function biteCrunch(r) { // two crisp bites: band noise, fast decay, jaw-rate AM
  const y = new Float32Array(ns(0.5))
  for (const st of [0, 0.17]) { const m = ns(0.15), nz = bp(noise(m, r), 700, 9000)
    for (let i = 0; i < m; i++) { const t = i / SR; nz[i] *= Math.exp(-t / 0.035) * (0.6 + 0.4 * Math.sin(TAU * 90 * t)) }
    place([y, new Float32Array(y.length)], nz, st) }
  return normPeak(y)
}
function rainPatter(r, dur = 2.5, density = 30) { // discrete droplet ticks (candy/rain), not a noise wash
  const y = new Float32Array(ns(dur))
  for (let k = 0; k < dur * density; k++) { const m = ns(r.u(0.015, 0.045)), f = r.u(1700, 3600), seg = new Float32Array(m)
    for (let i = 0; i < m; i++) seg[i] = Math.sin(TAU * f * i / SR) * Math.exp(-i / SR / 0.012) * r.u(0.4, 1)
    place([y, new Float32Array(y.length)], seg, r.u(0, dur - 0.05)) }
  return fades(normPeak(y, 0.7), 0.3, 0.3)
}
function bigThud(r, dur = 0.9) { // giant-object landing: pitch-dropping body + debris ticks
  const n = ns(dur), y = new Float32Array(n), nz = lp(noise(n, r), 500)
  for (let i = 0; i < n; i++) { const t = i / SR; y[i] = Math.sin(TAU * (62 - 24 * t) * t) * Math.exp(-t / 0.22) + 1.6 * nz[i] * Math.exp(-t / 0.1) }
  for (let k = 0; k < 14; k++) { const m = ns(0.03), f = r.u(900, 2400), seg = new Float32Array(m)
    for (let i = 0; i < m; i++) seg[i] = 0.25 * Math.sin(TAU * f * i / SR) * Math.exp(-i / SR / 0.01)
    place([y, new Float32Array(y.length)], seg, r.u(0.03, 0.55)) }
  return normPeak(y)
}
// ---- animal sounds (town-rule reveals): synthesized locally, original, loud on purpose ----
function quack(r, dur = 0.85) { // two nasal duck quacks: saw harmonics through a formant-ish band, pitch sag
  const y = new Float32Array(ns(dur))
  for (const [st, f0] of [[0, r.u(300, 360)], [0.42, r.u(270, 320)]]) {
    const m = ns(0.34), seg = new Float32Array(m)
    for (let i = 0; i < m; i++) { const t = i / SR, f = f0 * (1 - 0.35 * t / 0.34)
      let v = 0; for (const [h, w] of [[1, 1], [2, 0.8], [3, 0.65], [4, 0.4], [5, 0.25], [7, 0.12]]) v += w * Math.sin(TAU * f * h * t)
      seg[i] = v * Math.min(1, t / 0.02) * Math.exp(-t / 0.22) * (0.85 + 0.15 * Math.sin(TAU * 55 * t)) }
    place([y, new Float32Array(y.length)], bp(seg, 350, 3400), st)
  }
  return normPeak(y, 0.9)
}
function frogCroak(r, dur = 0.9) { // two throaty croaks: low pulse train, fast AM
  const y = new Float32Array(ns(dur))
  for (const [st, f0] of [[0, r.u(95, 120)], [0.48, r.u(85, 105)]]) {
    const m = ns(0.36), seg = new Float32Array(m)
    for (let i = 0; i < m; i++) { const t = i / SR, f = f0 * (1 - 0.2 * t / 0.36)
      seg[i] = (Math.sin(TAU * f * t) + 0.7 * Math.sin(2 * TAU * f * t) + 0.4 * Math.sin(3 * TAU * f * t))
        * (0.55 + 0.45 * Math.sin(TAU * 42 * t)) * Math.min(1, t / 0.03) * Math.exp(-t / 0.2) }
    place([y, new Float32Array(y.length)], lp(seg, 900), st)
  }
  return normPeak(y, 0.9)
}
function catMeow(r, dur = 0.8) { // one meow: pitch rises then falls, vowel-ish harmonics
  const n = ns(dur), y = new Float32Array(n), f0 = r.u(520, 640)
  let phase = 0
  for (let i = 0; i < n; i++) { const t = i / SR, k = t / dur, f = f0 * (0.75 + 0.65 * Math.sin(Math.PI * Math.min(1, k * 1.15)) ** 1.5)
    phase += TAU * f / SR
    y[i] = (Math.sin(phase) + 0.55 * Math.sin(2 * phase) + 0.3 * Math.sin(3 * phase) + 0.12 * Math.sin(5 * phase))
      * Math.min(1, t / 0.06) * Math.exp(-Math.max(0, k - 0.55) / 0.18) }
  return fades(normPeak(bp(y, 400, 3400), 0.88), 0.005, 0.04)
}
function penguinChirp(r, dur = 0.8) { // three bright descending chirps
  const y = new Float32Array(ns(dur))
  for (let c = 0; c < 3; c++) {
    const seg = chirp(0.16, (t) => 2400 - 900 * t / 0.16, (t) => Math.sin(Math.PI * t / 0.16))
    place([y, new Float32Array(y.length)], seg, c * 0.24)
  }
  return normPeak(y, 0.82)
}
function foxYip(r, dur = 0.75) { // two short sharp yips
  const y = new Float32Array(ns(dur))
  for (const [st, f0] of [[0, r.u(950, 1150)], [0.34, r.u(1050, 1250)]]) {
    const m = ns(0.2), seg = new Float32Array(m)
    let phase = 0
    for (let i = 0; i < m; i++) { const t = i / SR, f = f0 * (1.25 - 0.7 * t / 0.2); phase += TAU * f / SR
      seg[i] = (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.25 * Math.sin(3 * phase)) * Math.min(1, t / 0.012) * Math.exp(-t / 0.07) }
    place([y, new Float32Array(y.length)], bp(seg, 700, 5200), st)
  }
  return normPeak(y, 0.88)
}
function coinRain(r, dur = 2.2) { // many small coin clinks, denser than rain_patter, metallic
  const y = new Float32Array(ns(dur))
  for (let k = 0; k < 90; k++) {
    const m = ns(r.u(0.05, 0.12)), f = r.u(2600, 5200), seg = new Float32Array(m)
    for (let i = 0; i < m; i++) { const t = i / SR
      seg[i] = (Math.sin(TAU * f * t) + 0.6 * Math.sin(TAU * f * 1.51 * t) + 0.3 * Math.sin(TAU * f * 2.32 * t)) * Math.exp(-t / 0.028) * r.u(0.35, 1) }
    place([y, new Float32Array(y.length)], seg, r.u(0, dur - 0.12))
  }
  return fades(normPeak(y, 0.75), 0.25, 0.3)
}
export const SCENE_SFX = {
  car_horn: { naive: -2, dur: 0.55, make: (r) => carHorn(r) },
  police_whistle: { naive: -4, dur: 0.75, make: (r) => policeWhistle(r) },
  group_laugh: { naive: -5, dur: 1.6, make: (r) => groupLaugh(r) },
  laugh_small: { naive: -9, dur: 0.9, make: (r) => groupLaugh(r, 0.9, 2) },
  brake_squeal: { naive: -7, dur: 0.6, make: (r) => brakeSqueal(r) },
  bite_crunch: { naive: -3, dur: 0.5, make: (r) => biteCrunch(r) },
  rain_patter: { naive: -13, dur: 2.5, make: (r) => rainPatter(r) },
  thud_big: { naive: -3, dur: 0.9, make: (r) => bigThud(r) },
  sparkle_pop: { naive: -9, dur: 0.5, make: (r) => { const y = new Float32Array(ns(0.5));
    [1318, 1760, 2349, 3136].forEach((f, k) => { const m = ns(0.3), seg = new Float32Array(m)
      for (let i = 0; i < m; i++) seg[i] = Math.sin(TAU * f * i / SR) * Math.exp(-i / SR / 0.09)
      place([y, new Float32Array(y.length)], seg, k * 0.07) }); return normPeak(y, 0.8) } },
  fall_whistle: { naive: -11, dur: 0.85, make: (r) => chirp(0.85, (t) => 1500 - 1050 * (t / 0.85) ** 1.6, (t) => Math.min(1, t / 0.08) * (0.4 + 0.6 * t / 0.85)) },
  // animal reveals (town-rule template): the named animal must be heard, not a generic pop
  quack: { naive: -2, dur: 0.85, make: (r) => quack(r) },
  frog_croak: { naive: -5, dur: 0.9, make: (r) => frogCroak(r) },
  cat_meow: { naive: -6, dur: 0.8, make: (r) => catMeow(r) },
  penguin_chirp: { naive: -7, dur: 0.8, make: (r) => penguinChirp(r) },
  fox_yip: { naive: -5, dur: 0.75, make: (r) => foxYip(r) },
  coin_rain: { naive: -11, dur: 2.2, make: (r) => coinRain(r) },
}
Object.assign(SFX, SCENE_SFX)

/** Room beds (integrated loudness ~24-32 LU under the voice). */
export const BEDS = {
  room: { naive: -30, make: (d, r) => { const n = ns(d), x = lp(noise(n, r, 'pink'), 1800), w = wobble(n, r, 0.4); for (let i = 0; i < n; i++) { const t = i / SR; x[i] = x[i] * (0.85 + 0.15 * w[i]) + 0.04 * (Math.sin(TAU * 60 * t) + Math.sin(TAU * 120 * t) / 2) } return widen(x, 12, 0.5) } },
  office: { naive: -29, make: (d, r) => { const b = BEDS.room.make(d, r); for (let t = r.u(0.5, 2); t < d - 2; t += r.u(3, 7)) place(b, pan(SFX.typing.make(r), r.u(-0.7, 0.7)), t, 0.15); return b } },
  city: { naive: -27, make: (d, r) => { const n = ns(d), x = lp(noise(n, r, 'brown'), 700), w = wobble(n, r, 0.15); for (let i = 0; i < n; i++) x[i] *= 2 * (0.6 + 0.4 * w[i]); return widen(x, 15, 0.7) } },
  nature: { naive: -28, make: (d, r) => { const n = ns(d), b = widen(hp(lp(noise(n, r, 'pink'), 900), 120), 13, 0.6), w = wobble(n, r, 0.2); for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) b[c][i] *= 0.6 + 0.4 * w[i]
    for (let t = r.u(0.3, 1); t < d - 0.5; t += r.u(0.6, 2.2)) { const f = r.u(2800, 4800); place(b, pan(chirp(r.u(0.06, 0.14), (tt) => f * (1 + 0.25 * Math.sin(TAU * 18 * tt)), (tt) => Math.sin(Math.PI * tt / 0.14) * 0.05), r.u(-0.8, 0.8)), t) } return b } },
  night: { naive: -30, make: (d, r) => { const b = BEDS.room.make(d, r); for (let v = 0; v < 3; v++) { const f = r.u(4200, 5200), p = r.u(-0.7, 0.7); for (let t = r.u(0, 1); t < d - 0.3; t += r.u(0.6, 1.1)) place(b, pan(chirp(0.18, () => f, (tt) => (Math.sin(TAU * 30 * tt) > 0 ? 0.03 : 0)), p), t) } return b } },
  ocean: { naive: -26, make: (d, r) => { const n = ns(d), x = lp(noise(n, r, 'pink'), 1000), w = wobble(n, r, 0.12); for (let i = 0; i < n; i++) x[i] *= 1.5 * (0.35 + 0.65 * Math.max(0, w[i])); return widen(x, 17, 0.7) } },
  rain: { naive: -26, make: (d, r) => { const n = ns(d), x = bp(noise(n, r), 800, 9000), b = widen(x, 9, 0.8); for (let k = 0; k < d * 25; k++) place(b, pan(modal(0.03, [[r.u(2000, 6000), 0.2, 0.004]], r), r.u(-1, 1)), r.u(0, d)); return b } },
  space: { naive: -30, make: (d, r) => { const n = ns(d), x = lp(noise(n, r, 'brown'), 200), w = wobble(n, r, 0.1); for (let i = 0; i < n; i++) x[i] *= 2 * (0.7 + 0.3 * w[i]) + 0.02 * Math.sin(TAU * 55 * i / SR); return widen(x, 20, 0.8) } },
}
