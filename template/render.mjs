// node render.mjs presets               the render presets (JSON) and what each one does
// node render.mjs check                 list beats, styles and timing
// node render.mjs stills [t1,t2,...]    one picture per beat (or at those seconds) + stills/sheet.jpg
// node render.mjs video                 master + lite (<=3 MB) with the full soundtrack
// node render.mjs preview               serve the project, open the printed URL to watch it live
// node render.mjs history | gpu
//
// Render presets (--preset <name>, or story.render.preset; default auto = gpu-native on a real GPU,
// cpu-fast on CPU/SwiftShader). The preset is handed to the engine as story.render + window.FK_RENDER_PRESET
// BEFORE the page loads (engine contract: api.md "Render presets / ENGINE-NEW-API"). render.mjs itself
// enforces output size, encode, preflight, segments and lite even if an older engine ignores the preset
// (it then warns that frames were drawn larger and downscaled -- no speed gain until the engine honours it).
//   draft       540x960 internal, AA/shadow/DOF/grade off, light materials, merged city, 15 fps,
//               cheap stills; output out/draft.mp4 + lite. For look/sync checks, never delivery.
//   cpu-fast    720x1280 internal, AA/shadow/DOF/grade off, light materials, merged city, 30 fps
//               (the Hujan Permen production settings, now in the kit); master upscaled to 1080x1920
//               (disclose the upscale), lite 360x640 <=3 MB delivered first.
//   cpu-vivid   720 internal like cpu-fast + AA, ink outline, ACES, rim/fill, blob contact
//               shadows, vivid grade (day). cpu-vivid-night = same, moon-rim/cool grade for
//               night/horror scenes. ~1.3-1.5x slower than cpu-fast; master upscaled (disclose).
//   gpu-native  1080x1920 native, AA/shadow/DOF/grade on, full materials; master native + lite.
// Video options: --from <s> --to <s> (alias --until), --segment <s> (render in resumable segments),
// --resume (reuse finished segments whose story/scene hash still matches), --out <file>, --silent,
// --no-lite, --lite-only, --skip-preflight (not recommended), --allow-audio-fallback, --no-metadata,
// --dry-run (print the plan as JSON, render nothing).
// PREFLIGHT: before any full render, stills are sampled across every beat and the frame check
// (CLIP/framing) must pass there first -- a collision at second 40 no longer costs a full render.
// Every command checks the place plan (story.json "places") and the history; video refuses until clean.

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { checkPlaces, checkRepeat, addHistory, printHistory } from './places-check.mjs'
import { ffmpegPath } from './lib/ffmpeg.mjs'
const FF = await ffmpegPath().catch(() => 'ffmpeg')

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.glb': 'model/gltf-binary' }
const argv = process.argv.slice(2)
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : null }
const has = (name) => argv.includes(name)

// ---------------------------------------------------------------- presets
export const PRESETS = {
  draft:      { name: 'draft',      scale: 0.5,   vertical: [540, 960],   antialias: false, shadows: false, dof: false, grade: false, materials: 'light', mergeCity: true,  jpegQuality: 0.8,  fpsCap: 15, crf: 24, x264: 'veryfast', master: null,          lite: true },
  'cpu-fast': { name: 'cpu-fast',   scale: 2 / 3, vertical: [720, 1280],  antialias: false, shadows: false, dof: false, grade: false, materials: 'light', mergeCity: true,  jpegQuality: 0.88, fpsCap: 30, crf: 20, x264: 'medium',   master: [1080, 1920], lite: true },
  'cpu-vivid':  { name: 'cpu-vivid',  scale: 2 / 3, vertical: [720, 1280],  antialias: true,  shadows: false, dof: false, grade: false, materials: 'light', mergeCity: true,  jpegQuality: 0.9,  fpsCap: 30, crf: 19, x264: 'medium',   master: [1080, 1920], lite: true, vivid: true, outline: true, cameraMove: true },
  'cpu-vivid-night': { name: 'cpu-vivid-night', scale: 2 / 3, vertical: [720, 1280], antialias: true, shadows: false, dof: false, grade: false, materials: 'light', mergeCity: true, jpegQuality: 0.9, fpsCap: 30, crf: 19, x264: 'medium', master: [1080, 1920], lite: true, vivid: true, vividNight: true, outline: true, cameraMove: true },
  'gpu-native': { name: 'gpu-native', scale: 1,   vertical: [1080, 1920], antialias: true,  shadows: true,  dof: true,  grade: true,  materials: 'full',  mergeCity: false, jpegQuality: 0.92, fpsCap: 30, crf: 18, x264: 'medium',   master: [1080, 1920], lite: true },
}
const SIZES = { vertical: [1080, 1920], wide: [1920, 1080], square: [1080, 1080] }
const even = (v) => Math.max(2, Math.round(v / 2) * 2)
function presetFor(story, softwareRenderer) {
  const want = opt('--preset') || story.render?.preset || 'auto'
  if (want === 'auto') return PRESETS[softwareRenderer ? 'cpu-fast' : 'gpu-native']
  if (!PRESETS[want]) { console.error(`Unknown preset "${want}". Presets: ${Object.keys(PRESETS).join(', ')}, auto. Run: node render.mjs presets`); process.exit(1) }
  return PRESETS[want]
}
function dimsFor(preset, format) {
  const [W, H] = SIZES[format] ?? SIZES.vertical
  return { internal: [even(W * preset.scale), even(H * preset.scale)],
           master: preset.master ? [even(W * (preset.master[0] / 1080) * (format === 'wide' ? 1920 / 1080 : 1)), even(H * (preset.master[1] / 1920) * (format === 'wide' ? 1080 / 1920 : 1))] : null,
           lite: format === 'wide' ? [640, 360] : format === 'square' ? [480, 480] : [360, 640] }
}
// wide/square master: keep the format's native size when a master exists
function masterDims(preset, format) {
  if (!preset.master) return null
  return SIZES[format] ?? SIZES.vertical
}

// ---------------------------------------------------------------- local server (loopback-hardened)
const ROOT_REAL = fs.realpathSync(ROOT)
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost'])
let servedStory = null // story.json with the render preset injected (engine contract)
function isLoopbackRequest(req) {
  try { return LOOPBACK_HOSTS.has(new URL(`http://${req.headers.host ?? ''}`).hostname.toLowerCase()) } catch { return false }
}
function isInsideRoot(root, target) {
  const rel = path.relative(root, target)
  return rel === '' || (!rel.startsWith(`..${path.sep}`) && rel !== '..' && !path.isAbsolute(rel))
}
const server = http.createServer(async (req, res) => {
  const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-origin' }
  if (!isLoopbackRequest(req)) { res.writeHead(403, headers); return res.end('Forbidden') }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { ...headers, allow: 'GET, HEAD' }); return res.end('Method Not Allowed') }
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname) } catch { res.writeHead(400, headers); return res.end('Bad Request') }
  if (pathname === '/') pathname = '/index.html'
  if (pathname.includes('\0') || pathname.includes('\\')) { res.writeHead(400, headers); return res.end('Bad Path') }
  const segments = pathname.split('/').filter(Boolean)
  if (segments.some((part) => part === '.' || part === '..' || part.startsWith('.'))) { res.writeHead(404, headers); return res.end('Not Found') }
  if (pathname === '/story.json' && servedStory) {
    const buf = Buffer.from(JSON.stringify(servedStory))
    res.writeHead(200, { ...headers, 'content-type': 'application/json', 'content-length': buf.length })
    return res.end(req.method === 'HEAD' ? undefined : buf)
  }
  const file = path.resolve(ROOT, `.${pathname}`)
  if (!isInsideRoot(ROOT, file)) { res.writeHead(403, headers); return res.end('Forbidden') }
  try {
    const realFile = await fs.promises.realpath(file)
    if (!isInsideRoot(ROOT_REAL, realFile)) { res.writeHead(403, headers); return res.end('Forbidden') }
    const stat = await fs.promises.stat(realFile)
    if (!stat.isFile()) { res.writeHead(404, headers); return res.end('Not Found') }
    headers['content-type'] = TYPES[path.extname(realFile).toLowerCase()] ?? 'application/octet-stream'
    headers['content-length'] = stat.size
    res.writeHead(200, headers)
    if (req.method === 'HEAD') return res.end()
    res.end(await fs.promises.readFile(realFile))
  } catch { if (!res.headersSent) res.writeHead(404, headers); res.end('Not Found') }
})

const cmd = argv[0] ?? 'help'
const hasFfmpeg = () => spawnSync(FF, ['-version']).status === 0
const readStory = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'story.json'), 'utf8'))
const projectHash = () => { // segment/resume validity: story + scenes + timing
  const h = crypto.createHash('sha1')
  for (const f of ['story.json', 'voice/timing.json']) { const p = path.join(ROOT, f); if (fs.existsSync(p)) h.update(fs.readFileSync(p)) }
  const sd = path.join(ROOT, 'scenes')
  if (fs.existsSync(sd)) for (const f of fs.readdirSync(sd).sort()) h.update(f).update(fs.readFileSync(path.join(sd, f)))
  return h.digest('hex').slice(0, 12)
}

if (cmd === 'help') { console.log('Usage: node render.mjs presets | check | stills [t1,t2,...] [--preset p] | video [--preset draft|cpu-fast|cpu-vivid|cpu-vivid-night|gpu-native|auto] [--from s --to s] [--segment s] [--resume] [--dry-run] | preview | history | gpu'); process.exit(0) }
if (cmd === 'history') { printHistory(); process.exit(0) }
if (cmd === 'presets') {
  console.log(JSON.stringify({ presets: PRESETS, auto: 'gpu-native on a real GPU, cpu-fast on CPU/SwiftShader',
    lite: '360x640 (vertical), bitrate-capped to <=3 MB, always encoded with the master unless --no-lite',
    engineContract: 'preset is injected as story.render and window.FK_RENDER_PRESET before page load; engine must honour internal size, antialias, shadows, dof, grade, materials, mergeCity, jpegQuality (api.md ENGINE-NEW-API)' }, null, 1))
  process.exit(0)
}
if (has('--dry-run')) { // plan only: no browser, no render
  const story = readStory(), preset = presetFor(story, true), format = story.format ?? 'vertical'
  const timing = fs.existsSync(path.join(ROOT, 'voice/timing.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'voice/timing.json'), 'utf8')) : null
  const dur = timing?.duration ?? story.beats.reduce((n, b) => n + (b.seconds ?? 2.5), 0)
  const from = Number(opt('--from') ?? 0), to = Number(opt('--to') ?? opt('--until') ?? dur)
  const seg = Number(opt('--segment') ?? (has('--resume') ? 10 : 0))
  console.log(JSON.stringify({ dryRun: true, preset: preset.name, format, internal: dimsFor(preset, format).internal,
    master: masterDims(preset, format), lite: has('--no-lite') ? null : dimsFor(preset, format).lite,
    fps: Math.min(story.fps ?? 30, preset.fpsCap), from, to, duration: +(to - from).toFixed(2),
    segments: seg > 0 ? Math.ceil((to - from) / seg) : 1, resume: has('--resume'), preflight: !has('--skip-preflight'),
    antialias: preset.antialias, shadows: preset.shadows, dof: preset.dof, grade: preset.grade,
    materials: preset.materials, mergeCity: preset.mergeCity, hash: projectHash() }, null, 1))
  process.exit(0)
}

if (cmd === 'preview') {
  const story = readStory(); servedStory = { ...story, render: { ...(story.render ?? {}), ...presetFor(story, false) } }
  server.listen(Number(process.env.PORT ?? 5173), '127.0.0.1', () => console.log(`Open http://127.0.0.1:${server.address().port}/?play and click the page to play. Ctrl+C to stop.`))
} else {
  if (!process.env.PUPPETEER_EXECUTABLE_PATH && process.platform === 'win32') {
    for (const p of ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe', path.join(process.env.LOCALAPPDATA ?? '', 'Google\\Chrome\\Application\\chrome.exe')]) {
      if (p && fs.existsSync(p)) { process.env.PUPPETEER_EXECUTABLE_PATH = p; break }
    }
  }
  let puppeteer
  try { puppeteer = (await import('puppeteer')).default } catch { console.error('Missing packages. Run: node setup.mjs'); process.exit(1) }
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const gl = process.env.FK_GL ?? (process.platform === 'darwin' ? '--use-angle=metal' : process.platform === 'win32' ? '--use-angle=d3d11' : '--use-angle=vulkan')
  const chromeCandidates = () => { const out = []
    if (process.env.PUPPETEER_EXECUTABLE_PATH) out.push(process.env.PUPPETEER_EXECUTABLE_PATH)
    try { const p = puppeteer.executablePath(); if (p) out.push(p) } catch {}
    const cache = path.join(process.env.HOME ?? process.env.USERPROFILE ?? '', '.cache', 'puppeteer', 'chrome')
    try { for (const d of fs.readdirSync(cache).sort().reverse()) for (const rel of [['chrome-linux64','chrome'],['chrome-win64','chrome.exe'],['chrome-mac-x64','Google Chrome for Testing.app','Contents','MacOS','Google Chrome for Testing'],['chrome-mac-arm64','Google Chrome for Testing.app','Contents','MacOS','Google Chrome for Testing']]) { const p = path.join(cache, d, ...rel); if (fs.existsSync(p)) out.push(p) } } catch {}
    return [...new Set(out)] }
  const launch = async (backend) => { let last
    for (const exe of [...chromeCandidates(), undefined]) for (const pipe of [false, true]) {
      try { const b = await puppeteer.launch({ headless: true, pipe, executablePath: exe, protocolTimeout: 600000, args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', backend, '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] })
        // some sandboxed Chromium wrappers launch but cannot reach 127.0.0.1: verify, else next candidate
        const probe = await b.newPage()
        try { await probe.goto(`http://127.0.0.1:${server.address().port}/story.json`, { waitUntil: 'load', timeout: 8000 }) }
        catch (e) { await b.close().catch(() => {}); last = e; continue }
        await probe.close(); return b }
      catch (e) { last = e } }
    throw last }
  const renderer = (p) => p.evaluate(() => { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return 'no WebGL'; const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER) }).catch(() => null)
  const software = (name) => !name || /swiftshader|software|llvmpipe|basic render/i.test(name)
  let browser, backend = gl
  try { browser = await launch(gl) } catch (e) {
    if (gl !== '--use-angle=swiftshader') { console.log('GPU backend would not start; retrying on the CPU (SwiftShader).'); browser = await launch('--use-angle=swiftshader').catch(() => null); if (browser) backend = '--use-angle=swiftshader' }
    if (!browser) { console.error(`FAIL: the rendering browser could not start (${String(e.message).split('\n')[0]}). Set PUPPETEER_EXECUTABLE_PATH to your Chrome/Edge exe, or run: node setup.mjs`); process.exit(1) }
  }
  let page = await browser.newPage()
  let used = await renderer(page)
  if (software(used) && backend !== '--use-angle=swiftshader') {
    console.log(`GPU: none (${used}) - retrying on the CPU (SwiftShader).`)
    await browser.close(); browser = await launch('--use-angle=swiftshader').catch(() => null)
    if (!browser) { console.error('FAIL: the rendering browser could not start.'); process.exit(1) }
    backend = '--use-angle=swiftshader'; page = await browser.newPage(); used = await renderer(page)
  }
  const isSoftware = software(used)
  console.log(isSoftware ? `GPU: none - frames are drawn on the CPU (${used})` : `GPU: ${used}`)
  if (cmd === 'gpu') { console.log(`backend: ${backend}`); await browser.close(); server.close(); process.exit(0) }

  const story = readStory(), format = story.format ?? 'vertical'
  const preset = presetFor(story, isSoftware)
  const dims = dimsFor(preset, format), mDims = masterDims(preset, format)
  servedStory = { ...story, render: { ...(story.render ?? {}), ...preset, internal: dims.internal } }
  console.log(`preset: ${preset.name} internal ${dims.internal.join('x')} AA ${preset.antialias ? 'on' : 'off'} shadows ${preset.shadows ? 'on' : 'off'} DOF ${preset.dof ? 'on' : 'off'} grade ${preset.grade ? 'on' : 'off'} materials ${preset.materials}${preset.mergeCity ? ' merged-city' : ''} fps<=${preset.fpsCap}`)
  await page.evaluateOnNewDocument((p) => { window.FK_RENDER_PRESET = p; window.FK_FAST = false }, servedStory.render)
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) console.error('[page]', m.text()); else if (m.text().startsWith('MOVED:')) console.log(m.text()) })
  page.on('pageerror', (e) => console.error('[page]', e.message))
  for (let tries = 1; ; tries++) {
    try { await page.goto(`http://127.0.0.1:${server.address().port}/index.html`, { waitUntil: 'load', timeout: 120000 }); break }
    catch (e) { if (tries >= 4) { console.error(`FAIL: the renderer could not open its local page (${e.message}). Allow Node.js through the firewall/antivirus (127.0.0.1 only), then run again.`); throw e }
      console.log(`page load failed (${e.message.split('\n')[0]}), retrying ${tries}/3...`); await new Promise((r) => setTimeout(r, 1500 * tries)) }
  }
  await page.waitForFunction(() => window.READY || window.FAILED, { timeout: 120000 })
  const failed = await page.evaluate(() => window.FAILED)
  if (failed) { console.error(failed); await browser.close(); server.close(); process.exit(1) }

  const [DUR, FPS0, BEATS, SIZE] = await page.evaluate(() => [window.DUR, window.FPS, window.BEATS, window.SIZE])
  const FPS = Math.min(FPS0, preset.fpsCap)
  if (SIZE && (SIZE[0] !== dims.internal[0] || SIZE[1] !== dims.internal[1]))
    console.log(`WARNING: engine drew ${SIZE.join('x')}, preset internal is ${dims.internal.join('x')} -- output will be scaled by ffmpeg (engine should honour story.render; see api.md Render presets).`)
  const frame = (t) => page.evaluate((v) => window.frame(v), t)
  const [built, usedModels] = await page.evaluate(() => [window.FK_PLACES ?? [], [...(window.FK_MODELS ?? [])]])
  const pc = checkPlaces(story, built, usedModels, BEATS.length), rc = checkRepeat(story, built, usedModels, ROOT), placeErrors = [...pc.errors, ...rc.errors]
  for (const n of [...pc.notes, ...rc.notes]) console.log(`places: ${n}`)
  for (const e of placeErrors) console.log(`PLACES: ${e}`)
  if (cmd === 'video' && placeErrors.length) { console.log('REFUSED: fix the place plan above (or pick other places), then render again.'); await browser.close(); server.close(); process.exit(1) }

  // Preflight: sample the frame check across every beat BEFORE rendering thousands of frames.
  async function preflight(from, to) {
    const times = []
    for (const b of BEATS) for (const f of [0.15, 0.5, 0.85]) { const t = b.start + b.dur * f; if (t >= from && t < to) times.push(+t.toFixed(2)) }
    const issues = []
    await page.evaluate(() => { window.FK_STILLS = true; window.FK_FAST = false })
    for (const t of times) {
      await frame(t)
      const iss = await page.evaluate(() => window.FK_ISSUES ?? [])
      if (iss.length) { const b = BEATS.filter((x) => x.start <= t + 1e-6).pop(); issues.push({ t, beat: (b?.index ?? 0) + 1, issues: iss }) }
    }
    fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true })
    fs.writeFileSync(path.join(ROOT, 'out/preflight.json'), JSON.stringify({ preset: preset.name, sampled: times.length, issues }, null, 1))
    console.log(`preflight: ${times.length} sampled frames, ${issues.length} with CLIP/framing issues (out/preflight.json)`)
    return issues
  }

  if (cmd === 'check') {
    for (const b of BEATS) console.log(`${String(b.index + 1).padStart(2)}  ${b.start.toFixed(2)}s +${b.dur.toFixed(2)}s  ${b.style.padEnd(10)} ${b.scene.padEnd(10)} ${b.line ?? ''}`)
    console.log(`Total ${DUR.toFixed(2)}s at ${FPS} fps (story ${FPS0}, preset cap ${preset.fpsCap}).`)
    if (!has('--skip-preflight')) { const iss = await preflight(0, DUR); if (iss.length) { for (const c of iss) console.log(`CLIP at ${c.t}s (beat ${c.beat}): ${c.issues.join('; ')}`); process.exitCode = 1 } }
  } else if (cmd === 'stills') {
    await page.evaluate(() => { window.FK_STILLS = true })
    const dir = path.join(ROOT, 'stills')
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true })
    const custom = argv[1] && !argv[1].startsWith('--') ? argv[1] : null
    const shots = custom ? custom.split(',').map(Number).map((t) => ({ t, name: `t${t.toFixed(2).padStart(6, '0')}.jpg` }))
      : BEATS.map((b) => ({ t: b.start + b.dur * 0.6, name: `beat${String(b.index + 1).padStart(2, '0')}.jpg` }))
    const t0 = Date.now()
    for (const s of shots) {
      const raw = path.join(dir, s.name)
      fs.writeFileSync(raw, Buffer.from(await frame(s.t), 'base64'))
      if (hasFfmpeg() && preset.scale < 1 && SIZE && SIZE[0] !== dims.internal[0]) { // legacy engine drew bigger: downscale to preset internal width
        const tmp = raw + '.tmp.jpg'
        if (spawnSync(FF, ['-v', 'error', '-y', '-i', raw, '-vf', `scale=${dims.internal[0]}:-2`, '-q:v', '4', tmp]).status === 0) fs.renameSync(tmp, raw)
      }
      const iss = await page.evaluate(() => window.FK_ISSUES ?? [])
      for (const x of iss) console.log(`ISSUE at ${s.name}: ${x}`)
      console.log(`stills/${s.name}`)
    }
    if (hasFfmpeg()) {
      const cols = Math.min(shots.length, 6), rows = Math.ceil(shots.length / cols)
      spawnSync(FF, ['-v', 'error', '-y', '-pattern_type', 'glob', '-framerate', '1', '-i', path.join(dir, custom ? 't*.jpg' : 'beat*.jpg'), '-vf', `scale=320:-1,tile=${cols}x${rows}:padding=6:color=black`, '-frames:v', '1', path.join(dir, 'sheet.jpg')])
      console.log(`stills/sheet.jpg  (${shots.length} stills at preset ${preset.name} in ${((Date.now() - t0) / 1000).toFixed(1)}s)`)
    }
  } else if (cmd === 'video') {
    if (!hasFfmpeg()) { console.error('ffmpeg is missing. Run: node setup.mjs'); process.exit(1) }
    fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true })
    const silent = has('--silent')
    const from = Math.max(0, Number(opt('--from') ?? 0)), to = Math.min(DUR, Number(opt('--to') ?? opt('--until') ?? DUR))
    if (!(to > from)) { console.error(`Bad range --from ${from} --to ${to}`); process.exit(1) }
    const voice = !silent && fs.existsSync(path.join(ROOT, 'voice/voice.mp3')) ? path.join(ROOT, 'voice/voice.mp3') : null
    const music = !silent && story.music && fs.existsSync(path.resolve(ROOT, story.music)) ? path.resolve(ROOT, story.music) : null

    if (!has('--skip-preflight')) {
      const iss = await preflight(from, to)
      if (iss.length) {
        console.log(`REFUSED BEFORE RENDER: preflight found CLIP/framing issues. Fix them, check with stills, render again. (No frames were rendered.)`)
        let last = ''
        for (const c of iss) { const k = c.beat + c.issues.join('|'); if (k !== last) console.log(`CLIP at ${c.t}s (beat ${c.beat}): ${c.issues.join('; ')}`); last = k }
        await browser.close(); server.close(); process.exit(1)
      }
    } else console.log('WARNING: --skip-preflight: CLIP/framing will only be discovered during/after the render.')

    // 1. soundtrack (single mastering target -14 LUFS in audio/soundtrack.mjs). Failure is LOUD.
    let base = null
    if (!silent) {
      try { base = await (await import('./audio/soundtrack.mjs')).soundtrack(ROOT, story) }
      catch (e) {
        if (!has('--allow-audio-fallback')) { console.error(`SOUNDTRACK FAILED: ${e.message}\nFix it, or re-run with --allow-audio-fallback to ship voice+music with no ducking/beds/SFX (not recommended).`); await browser.close(); server.close(); process.exit(1) }
        console.error('soundtrack failed, FALLBACK voice+music only (no ducking/beds):', e.message)
      }
      if (!base && (voice || music)) {
        const mv = story.musicVolume ?? (voice ? 0.12 : 0.8), b = path.join(ROOT, 'out', 'base.wav'), a = []
        if (voice) a.push('-i', voice); if (music) a.push('-stream_loop', '-1', '-i', music)
        const f = voice && music ? `[1:a]volume=${mv}[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]` : voice ? '[0:a]anull[a]' : `[0:a]volume=${mv}[a]`
        if (spawnSync(FF, ['-v', 'error', '-y', ...a, '-filter_complex', f, '-map', '[a]', '-t', to.toFixed(3), b]).status === 0) base = b
      }
      if (base && from > 0) { const cut = path.join(ROOT, 'out', 'base-cut.wav')
        if (spawnSync(FF, ['-v', 'error', '-y', '-ss', from.toFixed(3), '-i', base, '-t', (to - from).toFixed(3), cut]).status === 0) base = cut }
    }

    // 2. picture in segments (resumable). Each segment: silent mp4 + events sidecar + hash.
    const segDur = Number(opt('--segment') ?? (has('--resume') ? 10 : 0)) || (to - from)
    const hash = projectHash(), segDir = path.join(ROOT, 'out', 'segments'); fs.mkdirSync(segDir, { recursive: true })
    const segs = []
    for (let a = from; a < to - 1e-6; a += segDur) segs.push([+a.toFixed(3), +Math.min(to, a + segDur).toFixed(3)])
    const allEvents = [], clips = [], tRender = Date.now(); let framesDone = 0
    await page.evaluate((fast) => { window.FK_FAST = fast; window.FK_STILLS = false }, preset.name !== 'gpu-native')
    for (const [si, [a, b]] of segs.entries()) {
      const segFile = path.join(segDir, `seg-${a.toFixed(2)}-${b.toFixed(2)}-${preset.name}.mp4`)
      const sideFile = segFile.replace(/\.mp4$/, '.json')
      if (has('--resume') && fs.existsSync(segFile) && fs.existsSync(sideFile)) {
        const side = JSON.parse(fs.readFileSync(sideFile, 'utf8'))
        if (side.hash === hash && side.preset === preset.name) { console.log(`segment ${si + 1}/${segs.length} ${a}-${b}s: reused (resume)`); allEvents.push(...side.events); continue }
        console.log(`segment ${si + 1}/${segs.length}: story/scene changed since it was rendered; re-rendering`)
      }
      const vf = `scale=${dims.internal[0]}:${dims.internal[1]}:flags=lanczos`
      const ff = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
        '-t', (b - a).toFixed(3), '-vf', vf, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', String(preset.crf),
        '-preset', preset.x264, '-movflags', '+faststart', segFile], { stdio: ['pipe', 'inherit', 'inherit'] })
      const events = [], N0 = Math.round(a * FPS), N1 = Math.round(b * FPS)
      for (let n = N0; n < N1; n++) {
        const buf = Buffer.from(await frame(n / FPS), 'base64')
        const [issues, ev] = await page.evaluate(() => [window.FK_ISSUES ?? [], window.FK_EVENTS ?? []])
        if (issues.length) { const bt = BEATS.filter((x) => x.start <= n / FPS + 1e-6).pop(); clips.push({ t: n / FPS, beat: (bt?.index ?? 0) + 1, issues }) }
        events.push(...ev); framesDone++
        if (!ff.stdin.write(buf)) await once(ff.stdin, 'drain')
        if (n % FPS === 0) { const el = (Date.now() - tRender) / 1000
          process.stdout.write(`\rrendering ${Math.round(((n - Math.round(from * FPS)) / Math.max(1, Math.round((to - from) * FPS))) * 100)}%  (${(n / FPS).toFixed(0)}s of ${to.toFixed(0)}s, ${el > 0 ? (framesDone / el).toFixed(1) : '?'} fps)`) }
      }
      ff.stdin.end(); const [code] = await once(ff, 'close')
      if (code !== 0) { console.error(`\nffmpeg failed on segment ${a}-${b}s (${code})`); await browser.close(); server.close(); process.exit(1) }
      fs.writeFileSync(sideFile, JSON.stringify({ hash, preset: preset.name, from: a, to: b, fps: FPS, events }, null, 1))
      allEvents.push(...events)
      console.log(`\nsegment ${si + 1}/${segs.length} ${a}-${b}s done`)
    }
    const renderSec = (Date.now() - tRender) / 1000
    if (clips.length) {
      console.log(`REFUSED: ${clips.length} frame(s) have CLIP/framing issues (preflight sampling missed them). Segments kept in out/segments for inspection; fix and re-render with --resume.`)
      let last = ''
      for (const c of clips) { const k = c.beat + c.issues.join('|'); if (k !== last) console.log(`CLIP at ${c.t.toFixed(2)}s (beat ${c.beat}): ${c.issues.join('; ')}`); last = k }
      await browser.close(); server.close(); process.exit(1)
    }
    // concat segments -> picture
    const pictureFile = path.join(ROOT, 'out', 'picture.mp4')
    if (segs.length === 1) fs.copyFileSync(path.join(segDir, `seg-${segs[0][0].toFixed(2)}-${segs[0][1].toFixed(2)}-${preset.name}.mp4`), pictureFile)
    else {
      const list = path.join(segDir, 'concat.txt')
      fs.writeFileSync(list, segs.map(([a, b]) => `file '${path.join(segDir, `seg-${a.toFixed(2)}-${b.toFixed(2)}-${preset.name}.mp4`).replace(/\\/g, '/')}'`).join('\n'))
      const r = spawnSync(FF, ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', pictureFile])
      if (r.status !== 0) { console.error('segment concat failed'); process.exit(1) }
    }

    // 3. kit-WAV SFX plan onto the soundtrack (unknown d.sfx name throws; failure is loud)
    let audio = base
    if (base && story.sfx !== false) {
      try {
        const { planSfx, savePlan } = await import('./audio/sfx-plan.mjs'), { mixSfx } = await import('./audio/sfx-mix.mjs')
        const plan = planSfx(allEvents.filter((e) => e.at >= from && e.at <= to).map((e) => ({ ...e, at: e.at - from })))
        savePlan(ROOT, plan)
        audio = mixSfx(base, voice, plan, path.join(ROOT, 'out', 'final.wav'))
        console.log(`sfx: ${plan.length} kit sounds (out/sfx-plan.json) + synth/scene sounds in out/soundtrack-report.json`)
      } catch (e) {
        if (!has('--allow-audio-fallback')) { console.error(`SFX MIX FAILED: ${e.message}`); await browser.close(); server.close(); process.exit(1) }
        console.error('sfx skipped (fallback flag):', e.message)
      }
    }

    // 4. master (upscaled for cpu-fast, native for gpu, draft file for draft) + lite <=3 MB
    const outFile = opt('--out') ? path.resolve(opt('--out'))
      : path.join(ROOT, 'out', preset.name === 'draft' ? 'draft.mp4' : 'video.mp4')
    const meta = has('--no-metadata') || story.render?.metadata === false ? []
      : ['-metadata', 'artist=Nbill27', '-metadata', 'comment=Creator metadata: Nbill27', '-metadata', 'description=Roblox Shorts Skill Suite - Nbill27 Edition']
    const target = mDims ?? dims.internal
    const scaleVf = target[0] === dims.internal[0] && target[1] === dims.internal[1] ? [] : ['-vf', `scale=${target[0]}:${target[1]}:flags=lanczos`]
    const muxArgs = audio
      ? ['-i', pictureFile, '-i', audio, '-map', '0:v', '-map', '1:a', ...scaleVf, '-c:v', scaleVf.length ? 'libx264' : 'copy',
         ...(scaleVf.length ? ['-crf', String(preset.crf), '-preset', preset.x264, '-pix_fmt', 'yuv420p'] : []), '-c:a', 'aac', '-b:a', '192k', '-shortest']
      : ['-i', pictureFile, ...scaleVf, '-c:v', scaleVf.length ? 'libx264' : 'copy', ...(scaleVf.length ? ['-crf', String(preset.crf), '-preset', preset.x264] : [])]
    const partFile = outFile.replace(/\.mp4$/, '') + '.part.mp4'
    const m = spawnSync(FF, ['-v', 'error', '-y', ...muxArgs, ...meta, '-movflags', '+faststart', partFile])
    if (m.status !== 0) { console.error('muxing failed'); process.exit(1) }
    fs.renameSync(partFile, outFile)
    if (to >= DUR - 0.01 && from === 0) addHistory(story, built, usedModels, ROOT)
    const masterMB = fs.statSync(outFile).size / 1e6
    console.log(`Done: ${path.relative(ROOT, outFile)} (${(to - from).toFixed(1)}s, ${target.join('x')}${mDims && preset.scale < 1 ? ` upscaled from ${dims.internal.join('x')} internal` : ''}, ${masterMB.toFixed(2)} MB, rendered in ${renderSec.toFixed(1)}s)`)

    let liteFile = null, liteMB = null
    if (!has('--no-lite')) {
      liteFile = outFile.replace(/\.mp4$/, '-lite.mp4')
      const dur = to - from, [lw, lh] = dims.lite
      let kbps = Math.min(900, Math.max(120, Math.floor((2.9e6 * 8 / dur - 64e3) / 1000))) // <=3 MB cap, and never absurd bitrate on short clips
      for (let attempt = 0; attempt < 4; attempt++) {
        const r = spawnSync(FF, ['-v', 'error', '-y', '-i', outFile, '-vf', `scale=${lw}:${lh}:flags=lanczos,fps=${Math.min(FPS, 30)}`,
          '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-b:v', `${kbps}k`, '-maxrate', `${kbps}k`, '-bufsize', `${kbps * 2}k`,
          '-preset', 'medium', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', liteFile])
        if (r.status !== 0) { console.error('lite encode failed'); liteFile = null; break }
        liteMB = fs.statSync(liteFile).size / 1e6
        if (liteMB <= 3.0) break
        kbps = Math.floor(kbps * (2.85 / liteMB)); console.log(`lite ${liteMB.toFixed(2)} MB > 3 MB; re-encoding at ${kbps}k`)
      }
      if (liteFile) console.log(`Lite (send this first): ${path.relative(ROOT, liteFile)} (${dims.lite.join('x')}, ${liteMB.toFixed(2)} MB)`)
    }
    if (has('--lite-only') && liteFile) { fs.rmSync(outFile, { force: true }); console.log('master removed (--lite-only)') }
    // loudness/peak report on the delivered file
    let loud = null
    const probe = spawnSync(FF, ['-i', liteFile ?? outFile, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' })
    const mm = (probe.stderr ?? '').match(/mean_volume: ([-\d.]+) dB[\s\S]*?max_volume: ([-\d.]+) dB/)
    if (mm) loud = { meanDb: +mm[1], maxDb: +mm[2] }
    const report = { preset: preset.name, internal: dims.internal, master: mDims, lite: liteFile ? dims.lite : null,
      from, to, fps: FPS, renderSeconds: +renderSec.toFixed(1), frames: framesDone,
      masterFile: path.relative(ROOT, outFile), masterMB: +masterMB.toFixed(2),
      liteFile: liteFile ? path.relative(ROOT, liteFile) : null, liteMB: liteMB ? +liteMB.toFixed(2) : null,
      loudness: loud, hash, engineSize: SIZE }
    fs.writeFileSync(path.join(ROOT, 'out/render-report.json'), JSON.stringify(report, null, 1))
    console.log(`report: out/render-report.json ${loud ? `(mean ${loud.meanDb} dB, peak ${loud.maxDb} dB)` : ''}`)
  }
  await browser.close()
  server.close()
}
