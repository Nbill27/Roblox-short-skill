// Real low-poly 3D models from Polyfork (https://polyfork.dev/assets): ~3,200 free models for three.js.
//
// node assets.mjs search dragon castle     find model slugs (one search per word)
// node assets.mjs get <slug> [<slug>...]   download into assets/<slug>.glb and list its parts + animations
// node assets.mjs info <slug>              parts + animations of a downloaded model
//
// NOTE: pf.mjs is the main model route (kits + index.json); this is the older slug route into assets/.
// License (polyfork.dev): free, commercial use OK, no attribution needed for using the model in your
// video. The .glb files themselves are CC BY 4.0: don't share or re-upload the files without credit.
// That's why models are downloaded per project into assets/ and never bundled with the skill.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const DIR = path.join(ROOT, 'assets')
const UA = { 'User-Agent': 'roblox-shorts-skill/3.0' }
const [cmd, ...args] = process.argv.slice(2)

// ---- download hardening (audit S-3): ids are validated, downloads are https + host-allowlisted,
// size-capped, GLB-magic-checked and sha256-recorded. Search terms go to polyfork.dev (story concepts
// leak there -- search in generic words, never paste the script). GLBs are parsed by three.js in a
// --no-sandbox Chrome, so an unverified file must never reach the project.
import crypto from 'node:crypto'
const ALLOWED_HOSTS = new Set(['polyfork.dev', 'www.polyfork.dev', 'cdn.polyfork.dev'])
const MAX_GLB_BYTES = 25 * 1024 * 1024
const validId = (id) => /^[a-z0-9][a-z0-9-]{0,80}$/.test(id ?? '')
function checkId(id) { if (!validId(id)) throw new Error(`Bad model/kit id "${id}": only lowercase letters, digits and dashes (max 81 chars). Refusing to build a path or URL from it.`); return id }
function checkUrl(u) {
  const url = new URL(u)
  if (url.protocol !== 'https:' || !ALLOWED_HOSTS.has(url.hostname))
    throw new Error(`Refusing download from ${url.origin}: only https://${[...ALLOWED_HOSTS].join(', https://')} is allowlisted.`)
  return url
}
async function fetchGlb(url) {
  checkUrl(url)
  const r = await fetch(url, { headers: UA, redirect: 'error', signal: AbortSignal.timeout(120000) })
  if (!r.ok) throw new Error(`${r.status} for ${url}`)
  const len = Number(r.headers.get('content-length') ?? 0)
  if (len > MAX_GLB_BYTES) throw new Error(`Refusing ${url}: ${(len / 1e6).toFixed(1)} MB exceeds the ${MAX_GLB_BYTES / 1e6} MB cap.`)
  const buf = Buffer.from(await r.arrayBuffer())
  if (buf.length > MAX_GLB_BYTES) throw new Error(`Refusing ${url}: ${(buf.length / 1e6).toFixed(1)} MB exceeds the size cap.`)
  if (buf.length < 20 || buf.toString('latin1', 0, 4) !== 'glTF') throw new Error(`Refusing ${url}: not a GLB file (bad magic). Nothing was written.`)
  return { buf, sha256: crypto.createHash('sha256').update(buf).digest('hex') }
}


function glbInfo(file) {
  const b = fs.readFileSync(file)
  const len = b.readUInt32LE(12)
  const j = JSON.parse(b.subarray(20, 20 + len).toString('utf8'))
  return {
    parts: (j.nodes ?? []).map((n) => n.name).filter(Boolean),
    animations: (j.animations ?? []).map((a) => a.name),
    rigged: (j.skins ?? []).length > 0,
  }
}

function printInfo(slug) {
  const f = path.join(DIR, `${slug}.glb`)
  const i = glbInfo(f)
  console.log(`${slug}  (${(fs.statSync(f).size / 1e6).toFixed(1)} MB)`)
  console.log(`  animations: ${i.animations.length ? i.animations.join(', ') : 'none (pose parts by name instead)'}`)
  console.log(`  parts: ${i.parts.slice(0, 40).join(', ')}${i.parts.length > 40 ? ', ...' : ''}`)
}

if (cmd === 'search') {
  if (!args.length) { console.log('Usage: node assets.mjs search <word> [<word>...]'); process.exit(1) }
  for (const q of args) {
    const res = await fetch(`https://polyfork.dev/assets?q=${encodeURIComponent(q)}`, { headers: UA, redirect: 'error', signal: AbortSignal.timeout(60000) })
    const html = await res.text()
    const slugs = [...new Set([...html.matchAll(/href="\/asset\/([a-z0-9-]+)"/g)].map((m) => m[1]))]
    console.log(`\n"${q}": ${slugs.length} models${slugs.length > 25 ? ' (first 25)' : ''}  · browse: https://polyfork.dev/assets?q=${encodeURIComponent(q)}`)
    for (const s of slugs.slice(0, 25)) console.log(`  ${s}`)
  }
} else if (cmd === 'get') {
  fs.mkdirSync(DIR, { recursive: true })
  for (const slug of args) {
    checkId(slug)
    const f = path.join(DIR, `${slug}.glb`)
    if (!fs.existsSync(f)) {
      try { const { buf, sha256 } = await fetchGlb(`https://polyfork.dev/cdn/${slug}.glb`); fs.writeFileSync(f, buf); console.log(`${slug}: sha256 ${sha256}`) }
      catch (e) { console.error(`${slug}: ${e.message} Check the slug with: node assets.mjs search <word>`); continue }
    }
    printInfo(slug)
  }
} else if (cmd === 'info') {
  for (const slug of args) printInfo(checkId(slug))
} else {
  console.log('Usage: node assets.mjs search <words> | get <slugs> | info <slugs>')
}
