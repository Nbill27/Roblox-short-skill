// THE one sound registry. Every sound a scene/story may name lives here, whichever engine makes it:
//   - synth sounds + scene-sound pack + beds  (audio/sfx.mjs, made in code, placed by beat "sfx"/"bed")
//   - kit WAVs                                (audio/sfx-kit/*.wav, auto-logged events + d.sfx(name))
// Scene sounds (car_horn, police_whistle, ...) exist in BOTH forms: synth for beat "sfx", and a rendered
// WAV in sfx-kit/scene/ for d.sfx(name) -- regenerate with: node audio/make-scene-sounds.mjs
// An unknown name is a LOUD ERROR everywhere (never silently dropped): a typo must not ship as silence,
// and a sound the narration names must never quietly become a generic pop/ting.
import { SFX, BEDS, SCENE_SFX } from './sfx.mjs'

/** d.sfx(name) names -> [wav file (relative to audio/), mix role]. Roles/levels: sfx-mix.mjs. */
export const KIT_WAVS = {
  whoosh: ['sfx-kit/whoosh-1.wav', 'transition'], whoosh2: ['sfx-kit/whoosh-2.wav', 'transition'],
  swoosh: ['sfx-kit/whoosh-3.wav', 'transition'],
  click: ['sfx-kit/click.wav', 'kit'], tick: ['sfx-kit/click.wav', 'subtle'],
  pop: ['sfx-kit/pop.wav', 'soft'], ting: ['sfx-kit/ting.wav', 'soft'],
  camera: ['sfx-kit/camera.wav', 'impact'], snap: ['sfx-kit/snap.wav', 'impact'],
  break: ['sfx-kit/break.wav', 'impact'], hit: ['sfx-kit/hit.wav', 'impact'], drop: ['sfx-kit/drop.wav', 'subtle'],
  // scene-sound pack (synthesized locally, original; see sfx.mjs SCENE_SFX)
  car_horn: ['sfx-kit/scene/car_horn.wav', 'scene'], police_whistle: ['sfx-kit/scene/police_whistle.wav', 'scene'],
  group_laugh: ['sfx-kit/scene/group_laugh.wav', 'scene'], laugh_small: ['sfx-kit/scene/laugh_small.wav', 'scene'],
  brake_squeal: ['sfx-kit/scene/brake_squeal.wav', 'scene'], bite_crunch: ['sfx-kit/scene/bite_crunch.wav', 'scene'],
  rain_patter: ['sfx-kit/scene/rain_patter.wav', 'soft'], thud_big: ['sfx-kit/scene/thud_big.wav', 'scene'],
  sparkle_pop: ['sfx-kit/scene/sparkle_pop.wav', 'soft'], fall_whistle: ['sfx-kit/scene/fall_whistle.wav', 'soft'],
  // animal reveals + coin rain (town-rule template, kit 4.1.0)
  quack: ['sfx-kit/scene/quack.wav', 'scene'], frog_croak: ['sfx-kit/scene/frog_croak.wav', 'scene'],
  cat_meow: ['sfx-kit/scene/cat_meow.wav', 'scene'], penguin_chirp: ['sfx-kit/scene/penguin_chirp.wav', 'scene'],
  fox_yip: ['sfx-kit/scene/fox_yip.wav', 'scene'], coin_rain: ['sfx-kit/scene/coin_rain.wav', 'soft'],
}
/** Friendly aliases (Indonesian + short forms) -> canonical name. */
export const ALIASES = {
  horn: 'car_horn', klakson: 'car_horn', whistle: 'police_whistle', peluit: 'police_whistle',
  laugh: 'group_laugh', laughter: 'group_laugh', tawa: 'group_laugh', tertawa: 'group_laugh',
  brake: 'brake_squeal', rem: 'brake_squeal', crunch: 'bite_crunch', bite: 'bite_crunch', gigitan: 'bite_crunch',
  rain: 'rain_patter', hujan: 'rain_patter', thud: 'thud_big', sparkle: 'sparkle_pop',
  bebek: 'quack', duck: 'quack', kodok: 'frog_croak', katak: 'frog_croak', frog: 'frog_croak',
  kucing: 'cat_meow', meow: 'cat_meow', cat: 'cat_meow', pinguin: 'penguin_chirp', penguin: 'penguin_chirp',
  rubah: 'fox_yip', fox: 'fox_yip', koin: 'coin_rain', coins: 'coin_rain',
}
export const canonical = (name) => ALIASES[name] ?? name
export const SYNTH_NAMES = Object.keys(SFX)
export const SCENE_NAMES = Object.keys(SCENE_SFX)
export const BED_NAMES = [...Object.keys(BEDS), 'none']
export const KIT_NAMES = Object.keys(KIT_WAVS)
export const ALL_NAMES = [...new Set([...SYNTH_NAMES, ...KIT_NAMES])].sort()

export function unknownSound(name, where = 'sfx') {
  return new Error(
    `UNKNOWN_SOUND: "${name}" (${where}) is not a sound this kit can make. Nothing was substituted.\n` +
    `Scene sounds (use these when the narration names the sound): ${SCENE_NAMES.join(', ')}\n` +
    `All synth sounds (beat "sfx"): ${SYNTH_NAMES.join(', ')}\n` +
    `d.sfx(name) WAV sounds: ${KIT_NAMES.join(', ')}\n` +
    `Aliases: ${Object.entries(ALIASES).map(([a, b]) => `${a}->${b}`).join(', ')}`)
}
/** Resolve a beat-"sfx" synth name or throw. Returns the SFX definition. */
export function synthDef(name, where = 'beat sfx') {
  const def = SFX[canonical(name)]
  if (!def) throw unknownSound(name, where)
  return def
}
/** Resolve a d.sfx(name) WAV name or throw. Returns [file, role, canonicalName]. */
export function kitWav(name, where = 'd.sfx') {
  const c = canonical(name), hit = KIT_WAVS[c]
  if (!hit) throw unknownSound(name, where)
  return [...hit, c]
}
export function bedDef(name, where = 'bed') {
  if (name === 'none' || name == null) return null
  if (!BEDS[name]) throw new Error(`UNKNOWN_BED: "${name}" (${where}). Beds: ${BED_NAMES.join(', ')}`)
  return BEDS[name]
}
/** Validate every sound a story asks for, BEFORE any rendering. Throws on the first unknown name. */
export function validateStorySounds(story) {
  const S = story.sound && typeof story.sound === 'object' ? story.sound : {}
  if (S.bed != null) bedDef(S.bed, 'story.sound.bed')
  for (const [i, b] of (story.beats ?? []).entries()) {
    if (b.bed != null) bedDef(b.bed, `beat ${i + 1} bed`)
    for (const e of b.sfx ?? []) synthDef(e.sound, `beat ${i + 1} sfx`)
  }
  return true
}
