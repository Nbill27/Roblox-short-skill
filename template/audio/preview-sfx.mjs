// Audition every sound without rendering a video (audit A-5): one WAV per sound + a loudness table.
//   node audio/preview-sfx.mjs [--out <dir>]   (default: out/sfx-preview in the project)
// Synth sounds are rendered at their mix level relative to a -16 LUFS voice reference (naive - 6 LU),
// so what you hear is roughly how loud each sits under narration. Kit WAVs are copied as-is.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SR, rng, pan, scale, dbg, wav, momentaryMax } from './dsp.mjs'
import { SFX, BEDS } from './sfx.mjs'
import { KIT_WAVS, SCENE_NAMES } from './registry.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const oi = process.argv.indexOf('--out')
const OUT = oi > 0 ? path.resolve(process.argv[oi + 1]) : path.join(process.cwd(), 'out', 'sfx-preview')
fs.mkdirSync(OUT, { recursive: true })
const VREF = -16, rows = []
for (const [name, def] of Object.entries(SFX)) {
  const x = pan(def.make(rng(7)), 0)
  scale(x, dbg(VREF + def.naive - 6 - momentaryMax(x)))
  fs.writeFileSync(path.join(OUT, `synth-${name}.wav`), wav(x))
  rows.push([name, SCENE_NAMES.includes(name) ? 'scene' : 'synth', (x[0].length / SR).toFixed(2), momentaryMax(x).toFixed(1)])
}
for (const [name, def] of Object.entries(BEDS)) {
  const x = def.make(3, rng(7)); scale(x, dbg(VREF + def.naive - momentaryMax(x)))
  fs.writeFileSync(path.join(OUT, `bed-${name}.wav`), wav(x))
  rows.push([`bed:${name}`, 'bed', '3.00', momentaryMax(x).toFixed(1)])
}
for (const [name, [file, role]] of Object.entries(KIT_WAVS)) {
  const src = path.join(HERE, file)
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, `kit-${name}.wav`))
  rows.push([name, `kit/${role}`, fs.existsSync(src) ? '' : 'MISSING FILE', ''])
}
console.log('name'.padEnd(22), 'kind'.padEnd(14), 'sec'.padEnd(6), 'momentary LUFS at mix level (voice ref -16)')
for (const r of rows) console.log(String(r[0]).padEnd(22), String(r[1]).padEnd(14), String(r[2]).padEnd(6), r[3])
fs.writeFileSync(path.join(OUT, 'preview.json'), JSON.stringify(rows.map(([name, kind, seconds, lufs]) => ({ name, kind, seconds, momentaryLufs: lufs })), null, 1))
console.log(`\n${rows.length} sounds -> ${OUT} (play the WAVs; scene sounds must read clearly over music)`)
