// Render the scene-sound pack to WAV files in audio/sfx-kit/scene/ so d.sfx(name) (the WAV route)
// can play exactly the same sounds as beat "sfx" (the synth route). Original synthesis, no downloads.
//   node audio/make-scene-sounds.mjs [--out <dir>]   (default: audio/sfx-kit/scene next to this file)
// Prints duration / peak / RMS / momentary loudness per sound. Deterministic (fixed seed).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SR, rng, pan, momentaryMax } from './dsp.mjs'
/** 16-bit PCM stereo WAV (half the size of float; plenty for SFX). */
function wav16([l, r]) { const n = l.length, buf = Buffer.alloc(44 + n * 4)
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8); buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22)
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 4, 40)
  for (let i = 0; i < n; i++) { buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(l[i] * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(r[i] * 32767))), 46 + i * 4) }
  return buf }
import { SCENE_SFX } from './sfx.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const oi = process.argv.indexOf('--out')
const OUT = oi > 0 ? path.resolve(process.argv[oi + 1]) : path.join(HERE, 'sfx-kit', 'scene')
fs.mkdirSync(OUT, { recursive: true })
const rows = []
for (const [name, def] of Object.entries(SCENE_SFX)) {
  const x = def.make(rng(41))
  const stereo = pan(x, 0)
  const file = path.join(OUT, `${name}.wav`)
  fs.writeFileSync(file, wav16(stereo))
  let peak = 0, sum = 0, n = 0
  for (const c of stereo) for (const v of c) { peak = Math.max(peak, Math.abs(v)); sum += v * v; n++ }
  const db = (v) => (20 * Math.log10(v + 1e-12)).toFixed(1)
  rows.push({ name, file, seconds: +(stereo[0].length / SR).toFixed(2), peakDbfs: +db(peak), rmsDbfs: +db(Math.sqrt(sum / n)), momentaryLufs: +momentaryMax(stereo).toFixed(1), naiveLu: def.naive })
  console.log(`${name.padEnd(16)} ${rows.at(-1).seconds.toFixed(2)}s  peak ${db(peak)} dBFS  rms ${db(Math.sqrt(sum / n))} dBFS  momentary ${momentaryMax(stereo).toFixed(1)} LUFS  naive ${def.naive} LU  -> ${path.relative(process.cwd(), file)}`)
}
fs.writeFileSync(path.join(OUT, 'scene-sounds.json'), JSON.stringify({ generatedBy: 'audio/make-scene-sounds.mjs', seed: 41, sampleRate: SR, sounds: rows.map(({ file, ...r }) => ({ ...r, file: path.basename(file) })) }, null, 1))
console.log(`Done: ${rows.length} scene sounds in ${OUT}`)
