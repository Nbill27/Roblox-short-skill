// The voice. Run it from inside a video project folder, where story.json is.
//
// DEFAULT (free, Indonesian): generate the narration with a free external TTS (e.g. Muse TTS in
// Indonesian at 150-165 words/minute), then import it -- no key, no paid API, nothing uploaded:
//   node voice.mjs import-lines <dir|file...>   BEST: one audio file per beat, in order (exact line timing)
//   node voice.mjs import-audio <file>          one continuous file; lines are split at real silences
//                                               (char-weighted expectation + longest nearby pause), NOT by
//                                               equal word count. Optional exact boundaries:
//                                               --timing <json>  [{start,end},...] or {lines:[{start,end,words?}]}
//   node voice.mjs check                        which routes are ready (never prints keys, never auto-picks paid)
//   node voice.mjs pace                         word count vs the 150-165 wpm target for story.json
//
// OPTIONAL explicit providers (only when named with --provider or story.voice.provider; a key sitting in
// .env NEVER auto-selects a paid provider, and forced alignment NEVER uploads unless explicitly opted in):
//   saydi       free demo endpoint voice.saydi.ai -- script text is POSTed there; English-default voice,
//               no Indonesian language selection. Only with the user's explicit approval for that send.
//   fish        PAID Fish Audio API (FISH_AUDIO_API_KEY).   elevenlabs  PAID (ELEVENLABS_API_KEY).
//   node voice.mjs make --provider saydi|fish|elevenlabs [--voice id] [--pause 0.15] [--speed 1.0]
//                       [--align elevenlabs]   <- opt-in: uploads each line's audio+text to ElevenLabs
//                                                 forced alignment for exact word times (paid, explicit only)
//   node voice.mjs voices --provider p | sample --provider p --text "..." | chunks | import [folder]
//                       (chunks/import = generate by hand on fish.audio's website, then import the files)
//
// Every route writes voice/voice.mp3, voice/timing.json (line + word times; the engine syncs shots and
// captions to it) and voice/mouth.json. NARRATOR RULE: mouth.json exists only for a character who
// explicitly speaks a quoted line -- in narrator mode characters never lip-sync the voice-over.
// Keys (only for explicitly chosen paid providers) go in .env in the project folder or
// ~/.config/roblox-shorts/.env -- NOT ~/ .env (no surprise pickup). Never paste a key into chat.
// A beat may set "emotion" (Fish tag only), "voice" (provider voice id) and "pause" (seconds after it).
// Pace: Indonesian narration target 150-165 wpm. Every import/make prints the measured pace and warns
// outside that band with the --speed factor that would land in it.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { ffmpeg, ffmpegPath } from './lib/ffmpeg.mjs'

const ENGINE = path.dirname(fileURLToPath(import.meta.url))
const PROJECT = process.cwd()
const DEFAULT_VOICE = { saydi: 'fish-roblox', fish: 'e0fbbf9e5123434fb77c7a7eeaacb312', elevenlabs: 'pNInz6obpgDQGcFmaJgB' }

function die(msg) { console.error(msg); process.exit(1) }
function loadEnv() {
  // project or config only: no surprise key pickup from ~/
  for (const f of [path.join(PROJECT, '.env'), path.join(os.homedir(), '.config', 'roblox-shorts', '.env')]) {
    if (!fs.existsSync(f)) continue
    for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/)
      { const v = m && m[2].trim().replace(/^["']|["']$/g, ''); if (m && v && !process.env[m[1]]) process.env[m[1]] = v }   // an empty KEY= line never hides a real key below or in another .env
    }
  }
}
const keyOf = (p) => (p === 'fish' ? process.env.FISH_AUDIO_API_KEY || process.env.FISH_API_KEY : p === 'elevenlabs' ? process.env.ELEVENLABS_API_KEY : null)
function needKey(p) {
  const k = keyOf(p)
  if (!k) die(`NO_KEY: no ${p === 'fish' ? 'FISH_AUDIO_API_KEY' : 'ELEVENLABS_API_KEY'} found in .env. Add it and say "done".`)
  return k
}
async function http(method, url, headers, body, raw = false) {
  let r
  try { r = await fetch(url, { method, headers: { 'User-Agent': 'roblox-shorts/1.0', ...headers }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(180000) }) }
  catch (e) { die(`NETWORK: could not reach ${new URL(url).host}: ${e.message}`) }
  if (!r.ok) {
    const detail = (await r.text()).slice(0, 400)
    if (r.status === 401 || r.status === 403) die(`AUTH_FAILED (${r.status}): the API key was rejected. Check it was copied fully. ${detail}`)
    if (r.status === 402 || /quota|credit|balance/i.test(detail)) die(`OUT_OF_CREDITS (${r.status}): the voice account has no credits left. Use the other provider or generate by hand on fish.audio. ${detail}`)
    die(`HTTP ${r.status} from ${url.split('?')[0]}: ${detail}`)
  }
  return raw ? Buffer.from(await r.arrayBuffer()) : r.json()
}

// ---------- the three providers: each returns { audio: mp3 Buffer, words: [[word, start, end]] | null } ----------
/** SaydiVoice's public demo endpoint. The site's own widget posts exactly this JSON: no key, no session, no cookies. */
async function saydiTts(text, voice) {
  for (let attempt = 0; attempt < 4; attempt++) {
    let r
    try {
      r = await fetch('https://voice.saydi.ai/api/tts/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-OmniVoice-Client': 'web', 'User-Agent': 'roblox-shorts/1.0', Accept: 'audio/mpeg,*/*' },
        body: JSON.stringify({ text, sample: voice || DEFAULT_VOICE.saydi, output_format: 'mp3' }),
        signal: AbortSignal.timeout(180000),
      })
    } catch (e) { die(`NETWORK: could not reach voice.saydi.ai: ${e.message}`) }
    if (r.ok) return { audio: Buffer.from(await r.arrayBuffer()), words: null }
    const detail = (await r.text()).slice(0, 300)
    if (/hết lượt|hôm nay|daily|demo.*today/i.test(detail)) die(`SAYDI_LIMIT: the free demo quota for today is used up. The lines already made are cached; run "node voice.mjs make" again after the site's daily reset (Vietnam time, UTC+7) to finish the rest.`)
    // The free demo throttles bursts with a 401 ("bạn thao tác hơi nhanh" = you're going a bit fast).
    if ((r.status === 429 || r.status === 401) && attempt < 3) {
      const wait = r.status === 429 ? Math.min(3, parseInt(r.headers.get('Retry-After') || '2', 10) || 2) : 4 + attempt * 4
      console.log(`  SaydiVoice is throttling; waiting ${wait}s and retrying.`)
      await new Promise((res) => setTimeout(res, wait * 1000))
      continue
    }
    die(`SaydiVoice HTTP ${r.status}: ${detail}`)
  }
}
async function fishTts(text, voice) {
  const audio = await http('POST', 'https://api.fish.audio/v1/tts', { Authorization: `Bearer ${needKey('fish')}`, 'Content-Type': 'application/json', model: process.env.FISH_MODEL || 's2.1-pro' }, { text, format: 'mp3', reference_id: voice }, true)
  return { audio, words: null } // Fish gives no word times: they are spread over the line by length
}
async function elevenTts(text, voice, speed) {
  const body = { text, model_id: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2' }
  if (speed !== 1) body.voice_settings = { speed: Math.max(0.7, Math.min(1.2, speed)) }
  const d = await http('POST', `https://api.elevenlabs.io/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, { 'xi-api-key': needKey('elevenlabs'), 'Content-Type': 'application/json' }, body)
  const al = d.alignment || d.normalized_alignment || {}
  const words = []; let cur = '', ws = null, we = null
  ;(al.characters || []).forEach((c, i) => {
    if (/\s/.test(c)) { if (cur) words.push([cur, ws, we]); cur = ''; ws = null; return }
    if (ws === null) ws = al.character_start_times_seconds[i]
    cur += c; we = al.character_end_times_seconds[i]
  })
  if (cur) words.push([cur, ws, we])
  return { audio: Buffer.from(d.audio_base64, 'base64'), words }
}
const TTS = { saydi: saydiTts, fish: fishTts, elevenlabs: elevenTts }

// ---------- helpers ----------
const clean = (t) => t.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim()
/** Syllable estimate (vowel clusters; Indonesian diphthongs ai/au/oi count once). */
function syllables(tok) {
  const w = tok.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return Math.max(1, tok.replace(/\D/g, '').length * 2) // numbers are spoken long
  const m = w.replace(/(ai|au|oi|ei)/g, 'a').match(/[aeiou]+/g)
  return Math.max(1, m ? m.length : 1)
}
function spreadWords(text, dur) { // word times estimated by syllables + punctuation pauses (no alignment available)
  const toks = text.split(/\s+/).filter(Boolean)
  if (!toks.length) return []
  const usable = Math.max(0.1, dur - 0.1)
  const w = toks.map((t) => syllables(t) * 1.6 + Math.min(t.length, 10) * 0.18 + (/[,;:]$/.test(t) ? 1.2 : /[.!?…]$/.test(t) ? 2.0 : 0.35))
  const total = w.reduce((a, b) => a + b, 0)
  let t = 0.05
  return toks.map((tok, i) => { const d = (usable * w[i]) / total, r = [tok, t, t + d]; t += d; return r })
}
/** Measured pace vs the 150-165 wpm Indonesian target; warns with the fixing --speed factor. */
function paceReport(lines, totalSec) {
  const words = lines.reduce((n, l) => n + l.text.split(/\s+/).filter(Boolean).length, 0)
  const speech = lines.reduce((n, l) => n + (l.end - l.start), 0) || totalSec
  const wpm = Math.round(words / speech * 60)
  console.log(`pace: ${words} words, ${speech.toFixed(1)}s of speech = ${wpm} wpm (target 150-165)`)
  if (wpm < 150 || wpm > 165) console.log(`PACE WARNING: outside 150-165 wpm. Re-import with --speed ${(wpm / 157).toFixed(2)} to land near 157 wpm, or regenerate the TTS at that pace.`)
  return wpm
}
function wavSeconds(file) { // 44.1 kHz mono 16-bit, written by ffmpeg below
  const buf = fs.readFileSync(file), at = buf.indexOf('data', 12, 'latin1')
  return (buf.length - (at + 8)) / (44100 * 2)
}
const TRIM = 'silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB,areverse'
/** mp3 -> wav with the dead air cut off both ends: to [from, to] seconds when the word times are known, else by silence. */
function toWav(src, dst, speed, cut) {
  const af = [cut ? null : TRIM, speed !== 1 ? `atempo=${speed}` : null].filter(Boolean).join(',')
  return ffmpeg('-i', src, ...(cut ? ['-ss', cut[0].toFixed(3), '-to', cut[1].toFixed(3)] : []), ...(af ? ['-af', af] : []), '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', dst)
}
async function silence(cache, sec) {
  const f = path.join(cache, `silence_${sec.toFixed(3)}.wav`)
  if (!fs.existsSync(f)) await ffmpeg('-f', 'lavfi', '-t', sec.toFixed(3), '-i', 'anullsrc=r=44100:cl=mono', '-c:a', 'pcm_s16le', f)
  return f
}
const args = process.argv.slice(3)
const opt = (name, dflt) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : dflt }
function readStory() {
  const f = path.join(PROJECT, 'story.json')
  if (!fs.existsSync(f)) die('NO_STORY: there is no story.json in this folder. cd into your video folder (videos/<name>) first.')
  return JSON.parse(fs.readFileSync(f, 'utf8'))
}
function pickProvider(story) {
  // No auto-selection, ever: a key in .env does not choose a paid provider, and there is no silent
  // default upload. The free default route is external TTS + import-lines/import-audio.
  const p = opt('--provider') || (story?.voice?.provider && story.voice.provider !== 'import' ? story.voice.provider : null)
  if (!p) die('NO_PROVIDER: no voice provider was explicitly chosen, and none is auto-picked (a key in .env never selects a paid provider).\n' +
    'Free Indonesian route (default): generate narration with a free external TTS (e.g. Muse TTS, 150-165 wpm), then:\n' +
    '  node voice.mjs import-lines <dir>     (one file per beat -- exact timing, best)\n' +
    '  node voice.mjs import-audio <file>    (one continuous file -- split at real silences)\n' +
    'Or explicitly: node voice.mjs make --provider saydi (sends script text to voice.saydi.ai; English-default) | fish | elevenlabs (paid).')
  if (!TTS[p]) die(`Unknown provider "${p}". Use saydi, fish or elevenlabs -- or the free import-lines/import-audio route.`)
  if (p !== 'saydi' && !keyOf(p)) die(`NO_KEY: no key for "${p}" found in .env (project folder or ~/.config/roblox-shorts/.env). The free route needs no key: import-lines / import-audio.`)
  if (p === 'saydi') console.log('NOTE: saydi sends the script text to voice.saydi.ai (free demo, English-default voice, no Indonesian selection). Proceeding because it was explicitly chosen.')
  if (p !== 'saydi') console.log(`NOTE: ${p} is a PAID provider, explicitly chosen. Proceeding.`)
  return p
}
const alignOptedIn = (story) => opt('--align') === 'elevenlabs' || story?.voice?.align === 'elevenlabs'

// ---------- lip-sync data ----------
/** One second-order filter pass ('lp' or 'hp') over samples x at sample rate sr. */
function biquad(x, type, f, sr, q = 0.707) {
  const w = (2 * Math.PI * f) / sr, al = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + al
  const b = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2], a1 = -2 * c, a2 = 1 - al
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let i = 0; i < x.length; i++) { const v = x[i], o = (b[0] * v + b[1] * x1 + b[2] * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o }
  return y
}
/**
 * voice/mouth.json: for every video frame, [open, wide, round] (0..1). Open follows the loudness (fast to open, a
 * little slower to close); wide vs round comes from where the sound's energy sits (bright "ee, s" vs dark "oo, oh").
 */
async function mouthData(vdir, fps = 30) {
  const SR = 16000, r = spawnSync(await ffmpegPath(), ['-v', 'error', '-i', path.join(vdir, 'voice.mp3'), '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 })
  if (r.status !== 0) return console.error('lip-sync data skipped: could not read voice/voice.mp3')
  const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 4))
  const low = biquad(biquad(x, 'hp', 200, SR), 'lp', 900, SR), high = biquad(biquad(x, 'hp', 2200, SR), 'lp', 5500, SR)
  const hop = SR / fps, n = Math.ceil(x.length / hop), rms = [], lo = [], hi = []
  for (let f = 0; f < n; f++) {
    let a = 0, b = 0, c = 0; const s = Math.floor(f * hop), e = Math.min(x.length, Math.floor(s + hop * 1.5))
    for (let i = s; i < e; i++) { a += x[i] * x[i]; b += low[i] * low[i]; c += high[i] * high[i] }
    const m = Math.max(1, e - s); rms.push(Math.sqrt(a / m)); lo.push(Math.sqrt(b / m)); hi.push(Math.sqrt(c / m))
  }
  const sorted = [...rms].sort((p, q) => p - q), top = sorted[Math.floor(sorted.length * 0.97)] || 1, floor = sorted[Math.floor(sorted.length * 0.3)] * 1.5
  const frames = [], r2 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 100) / 100; let jaw = 0
  for (let f = 0; f < n; f++) {
    const v = Math.max(0, (rms[f] - floor) / Math.max(1e-6, top - floor)), target = Math.min(1, v ** 0.8)
    jaw += (target - jaw) * (target > jaw ? 0.7 : 0.45)
    const bright = hi[f] / Math.max(1e-6, lo[f] + hi[f]), round = jaw * Math.max(0, 0.5 - bright) * 1.4
    frames.push(jaw > 0.06 ? [r2(jaw * 0.88 + jaw * (1 - bright) * 0.45 + round * 0.3 + Math.min(1, v) * 0.55), r2(Math.min(1, bright * 1.6) * jaw), r2(round)] : [0, 0, 0])
  }
  fs.writeFileSync(path.join(vdir, 'mouth.json'), JSON.stringify({ fps, frames }))
}

// ---------- commands ----------
async function check() {
  const story = fs.existsSync(path.join(PROJECT, 'story.json')) ? readStory() : null
  console.log('Free Indonesian route (default, no key, no upload): external TTS (e.g. Muse TTS 150-165 wpm) + import-lines (best) or import-audio.')
  console.log(`story.json voice: ${JSON.stringify(story?.voice ?? null)}`)
  console.log(`Fish Audio key (paid, explicit --provider fish only): ${keyOf('fish') ? 'set (NOT auto-used)' : 'missing'}`)
  console.log(`ElevenLabs key (paid, explicit only; alignment needs --align elevenlabs): ${keyOf('elevenlabs') ? 'set (NOT auto-used)' : 'missing'}`)
  console.log('Saydi demo: only with explicit --provider saydi (sends script text to voice.saydi.ai; English-default, no Indonesian).')
}
async function pace() {
  const story = readStory(), words = story.beats.reduce((n, b) => n + clean(b.line).split(/\s+/).filter(Boolean).length, 0)
  console.log(`${story.beats.length} lines, ${words} words. At 150-165 wpm that is ${(words / 165 * 60).toFixed(1)}-${(words / 150 * 60).toFixed(1)}s of speech (+ pauses).`)
  for (const [i, b] of story.beats.entries()) { const w = clean(b.line).split(/\s+/).filter(Boolean).length
    console.log(`${String(i + 1).padStart(2)}  ${String(w).padStart(3)} words  ~${(w / 157 * 60).toFixed(1)}s  ${clean(b.line).slice(0, 70)}`) }
}
async function voices() {
  const p = opt('--provider') || 'saydi' // listing only; never auto-pick a paid provider
  if (p === 'saydi') {
    console.log(`${DEFAULT_VOICE.saydi} | roblox rant (free, no key, no install)`)
    return console.log('Any SaydiVoice voice works: open its page at voice.saydi.ai/en/voices/<slug>/ and pass its id (the "id" in window.OVV) as --voice.')
  }
  if (p === 'fish') {
    console.log(`${DEFAULT_VOICE.fish} | Roblox Rant (the default: the kid voice of these shorts)`)
    const d = await http('GET', 'https://api.fish.audio/model?self=true&page_size=50', { Authorization: `Bearer ${needKey('fish')}` })
    for (const m of d.items || []) console.log(`${m._id} | ${m.title} (yours)`)
    return console.log('Any public voice works too: open it on fish.audio and copy the id from its page address.')
  }
  const d = await http('GET', 'https://api.elevenlabs.io/v1/voices', { 'xi-api-key': needKey('elevenlabs') })
  for (const v of d.voices || []) console.log(`${v.voice_id} | ${v.name} | ${Object.values(v.labels || {}).join(', ')}`)
}
async function sample() {
  const text = opt('--text') || die('Give the words: --text "Hello there"')
  const p = pickProvider(null), voice = opt('--voice') || DEFAULT_VOICE[p], speed = Number(opt('--speed', 1))
  const out = path.resolve(opt('--out', 'voice-sample.mp3')), tmp = out + '.raw.mp3'
  const { audio } = await TTS[p](text, voice, speed)
  fs.writeFileSync(tmp, audio)
  await ffmpeg('-i', tmp, ...((p === 'fish' || p === 'saydi') && speed !== 1 ? ['-af', `atempo=${speed}`] : []), '-c:a', 'libmp3lame', '-q:a', '2', out)
  fs.rmSync(tmp, { force: true })
  console.log(`Done: ${path.relative(PROJECT, out)} (${p}, voice ${voice})`)
}
async function make() {
  const story = readStory(), p = pickProvider(story)
  const main = opt('--voice') || story.voice?.id || DEFAULT_VOICE[p], pause = Number(opt('--pause', 0.15)), speed = Number(opt('--speed', 1))
  const vdir = path.join(PROJECT, 'voice'), cache = path.join(vdir, 'cache')
  fs.mkdirSync(cache, { recursive: true })
  const post = (p === 'fish' || p === 'saydi') ? speed : 1 // ElevenLabs speeds up by itself; Fish/Saydi clips are sped up afterwards (pitch kept)
  const lines = [], parts = []; let t = 0
  for (const [i, beat] of story.beats.entries()) {
    const text = clean(beat.line), voice = beat.voice || main
    const spoken = beat.emotion && p === 'fish' ? `[${beat.emotion.replace(/[\[\]]/g, '').trim()}] ${text}` : text
    const h = crypto.createHash('sha1').update([p, process.env.FISH_MODEL || '', process.env.ELEVENLABS_MODEL || '', alignOptedIn(story) ? 'align' : '', voice, speed, spoken].join('|')).digest('hex').slice(0, 16)
    const wav = path.join(cache, `${h}.wav`), meta = path.join(cache, `${h}.json`)
    if (!(fs.existsSync(wav) && fs.existsSync(meta))) {
      if (p === 'saydi') await new Promise((res) => setTimeout(res, 1400)) // pace the free demo so it doesn't throttle us
      console.log(`voicing ${i + 1}/${story.beats.length}: ${text.slice(0, 60)}`)
      const { audio, words } = await TTS[p](spoken, voice, speed)
      const mp3 = path.join(cache, `${h}.mp3`)
      fs.writeFileSync(mp3, audio)
      // keep 0.04 s before the first word and 0.1 s after the last; the rest of the clip is dead air
      const cut = words?.length ? [Math.max(0, words[0][1] - 0.04), words[words.length - 1][2] + 0.1] : null
      await toWav(mp3, wav, post, cut)
      fs.rmSync(mp3, { force: true })
      const dur = wavSeconds(wav)
      // Fish/Saydi give no word times: get them from ElevenLabs forced alignment when that key is set, else spread them
      const aligned = !cut && (p === 'fish' || p === 'saydi') ? await alignWords(wav, text, story) : null
      const timed = cut ? words.map(([w, s, e]) => [w, (s - cut[0]) / post, (e - cut[0]) / post]).filter(([w]) => clean(w)) : aligned?.length ? aligned : spreadWords(text, dur)
      fs.writeFileSync(meta, JSON.stringify({ words: timed }))
    } else console.log(`cached  ${i + 1}/${story.beats.length}: ${text.slice(0, 60)}`)
    const dur = wavSeconds(wav), words = JSON.parse(fs.readFileSync(meta, 'utf8')).words
    const r3 = (v) => Math.round(v * 1000) / 1000
    lines.push({ index: i, text, start: r3(t), end: r3(t + dur), words: words.map(([w, s, e]) => ({ word: w, start: r3(t + s), end: r3(t + e) })) })
    parts.push(wav); t += dur
    if (i < story.beats.length - 1) { const pz = Number(beat.pause ?? pause); if (pz > 0) { parts.push(await silence(cache, pz)); t += pz } }
  }
  parts.push(await silence(cache, 0.6)); t += 0.6
  const list = path.join(vdir, 'concat.txt')
  fs.writeFileSync(list, parts.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'\n`).join(''))
  await ffmpeg('-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-q:a', '2', path.join(vdir, 'voice.mp3'))
  fs.rmSync(list, { force: true })
  fs.writeFileSync(path.join(vdir, 'timing.json'), JSON.stringify({ provider: p, voice: main, duration: Math.round(t * 1000) / 1000, lines }, null, 1))
  await mouthData(vdir, story.fps ?? 30)
  paceReport(lines, t)
  console.log(`Done: voice/voice.mp3 (${t.toFixed(1)}s) voice/timing.json (${lines.length} lines) and voice/mouth.json. Provider: ${p}, voice: ${main}.`)
}

// ---------- by hand: generate on fish.audio's website (free plan), then import the downloaded files ----------
const CHUNK_MAX = 480 // fish.audio's free plan takes up to 500 characters per generation
function chunkPlan(story) {
  const out = []; let cur = { beats: [], text: '' }
  for (const [i, beat] of story.beats.entries()) {
    const line = clean(beat.line)
    if (cur.beats.length && (cur.text + ' [long pause]\n' + line).length > CHUNK_MAX) { out.push(cur); cur = { beats: [], text: '' } }
    cur.beats.push(i); cur.text = cur.text ? cur.text + ' [long pause]\n' + line : line
  }
  if (cur.beats.length) out.push(cur)
  return out
}
async function chunks() {
  const story = readStory(), plan = chunkPlan(story), dir = path.join(PROJECT, 'voice', 'paste')
  fs.mkdirSync(dir, { recursive: true })
  for (const [k, c] of plan.entries()) fs.writeFileSync(path.join(dir, `${String(k + 1).padStart(2, '0')}.txt`), c.text + '\n')
  fs.writeFileSync(path.join(dir, 'plan.json'), JSON.stringify(plan.map((c) => c.beats)))
  console.log(`${plan.length} piece(s) to paste on fish.audio, in order. Each is in voice/paste/NN.txt:`)
  for (const [k, c] of plan.entries()) console.log(`\n--- piece ${k + 1} (${c.text.length} characters) ---\n${c.text}`)
  console.log(`\nFor each piece: fish.audio -> Text to Speech -> the voice "Roblox rant" -> paste it as it is ([long pause] included) -> Generate Speech -> Download (an upgrade pop-up may appear: close it, the file still downloads).
Leave them in Downloads. Run: node voice.mjs import --wait   (it carries on by itself once all ${plan.length} are downloaded)`)
}
/** Silent runs (start, end in seconds) in mono samples x at rate sr: below -38 dB of the peak for at least minGap. */
function silentRuns(x, sr, minGap = 0.12) {
  const hop = Math.round(sr * 0.01), n = Math.floor(x.length / hop), env = new Float32Array(n)
  let peak = 1e-6
  for (let f = 0; f < n; f++) { let a = 0; for (let i = f * hop; i < (f + 1) * hop; i++) a += x[i] * x[i]; env[f] = Math.sqrt(a / hop); peak = Math.max(peak, env[f]) }
  const thr = peak * 0.0126, runs = []; let s = -1
  for (let f = 0; f <= n; f++) {
    const quiet = f < n && env[f] < thr
    if (quiet && s < 0) s = f
    if (!quiet && s >= 0) { if ((f - s) * 0.01 >= minGap) runs.push([s * 0.01, f * 0.01]); s = -1 }
  }
  return runs
}

/** Exact word times for a recording + its text, from ElevenLabs forced alignment (needs ELEVENLABS_API_KEY with
 *  "Forced Alignment" access). Returns [[word, start, end], ...] or null. */
async function alignWords(file, text, story = null) {
  if (!alignOptedIn(story)) return null // NEVER upload audio+text to a second provider without explicit opt-in
  const key = keyOf('elevenlabs'); if (!key) { console.log('(alignment opted in but no ELEVENLABS_API_KEY; using silence/estimate timing)'); return null }
  console.log('NOTE: uploading line audio + text to ElevenLabs forced alignment (explicit --align elevenlabs opt-in).')
  const form = new FormData()
  form.append('file', new Blob([fs.readFileSync(file)]), path.basename(file)); form.append('text', text)
  const r = await fetch('https://api.elevenlabs.io/v1/forced-alignment', { method: 'POST', headers: { 'xi-api-key': key }, body: form })
  if (!r.ok) { console.log(`(ElevenLabs alignment not used: HTTP ${r.status}${r.status === 401 ? ', the key needs "Forced Alignment" access' : ''}; cutting at the pauses instead)`); return null }
  const d = await r.json()
  return (d.words || []).filter((w) => w.text.trim()).map((w) => [w.text.trim(), w.start, w.end])
}
async function importVoice() {
  const story = readStory(), vdir = path.join(PROJECT, 'voice'), cache = path.join(vdir, 'cache'), from = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : path.join(vdir, 'fish'))
  const planFile = path.join(vdir, 'paste', 'plan.json')
  if (!fs.existsSync(planFile)) die('NO_PLAN: run "node voice.mjs chunks" first, paste those pieces on fish.audio, then import.')
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'))
  if (plan.flat().length !== story.beats.length) die('The story changed after "chunks". Run "node voice.mjs chunks" again and make the pieces again.')
  const audioIn = (dir, after = 0) => fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(mp3|wav|m4a|ogg|opus|flac)$/i.test(f)).map((f) => path.join(dir, f))
    .filter((f) => fs.statSync(f).mtimeMs > after).sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs) : []   // the order they were downloaded
  let files = audioIn(from)
  // --wait: the person is still downloading the pieces; watch Downloads until all of them are there (up to 30 min)
  if (args.includes('--wait') && files.length < plan.length) {
    const dl = path.join(os.homedir(), 'Downloads'), t0 = Date.now(); let seen = -1
    console.log(`Waiting for ${plan.length} file(s) from fish.audio in Downloads...`)
    while (Date.now() - t0 < 30 * 60 * 1000) {
      const now = audioIn(dl, fs.statSync(planFile).mtimeMs).filter((f) => !/\.(crdownload|download|part)$/i.test(f))
      if (now.length !== seen) { seen = now.length; if (seen) console.log(`  ${seen} of ${plan.length} downloaded`) }
      if (now.length >= plan.length) { await new Promise((r) => setTimeout(r, 1500)); break }
      await new Promise((r) => setTimeout(r, 2000))
    }
  }
  // nothing in voice/fish/: take the files downloaded to the Downloads folder since "chunks" ran (fish.audio saves there)
  if (!files.length && !(args[0] && !args[0].startsWith('--'))) { files = audioIn(path.join(os.homedir(), 'Downloads'), fs.statSync(planFile).mtimeMs); if (files.length) console.log(`Using ${files.length} file(s) from Downloads: ${files.map((f) => path.basename(f)).join(', ')}`) }
  if (!files.length) die(`NO_FILES: download the pieces from fish.audio first (they go to Downloads), or put them in ${path.relative(PROJECT, from)}/.`)
  if (files.length !== plan.length) die(`Found ${files.length} audio file(s) in ${path.relative(PROJECT, from)}/, but there are ${plan.length} piece(s). Download one file per piece.`)
  fs.mkdirSync(cache, { recursive: true })
  const speed = Number(opt('--speed', 1)), pause = Number(opt('--pause', 0.15)), SR = 16000
  const lines = [], parts = []; let t = 0
  for (const [k, beats] of plan.entries()) {
    const r = spawnSync(await ffmpegPath(), ['-v', 'error', '-i', files[k], '-af', TRIM, '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-'], { maxBuffer: 1 << 30 })
    if (r.status !== 0) die(`Could not read ${path.basename(files[k])}.`)
    const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 4)), total = x.length / SR
    const texts = beats.map((i) => clean(story.beats[i].line))
    // 1) exact: ElevenLabs forced alignment of the whole piece (its own trim-free time base)
    const aligned = await alignWords(files[k], texts.join(' '), story), toks = texts.map((t) => t.split(/\s+/).filter(Boolean).length)
    let segs = null
    if (aligned && aligned.length === toks.reduce((p, q) => p + q, 0)) {
      segs = []; let w0 = 0
      for (const n of toks) { const ws = aligned.slice(w0, w0 + n); w0 += n; const a = Math.max(0, ws[0][1] - 0.04), b = ws[n - 1][2] + 0.08; segs.push({ a, b, words: ws.map(([w, s1, e1]) => [w, s1 - a, e1 - a]), trim: false }) }
      console.log(`piece ${k + 1}: word times from ElevenLabs`)
    } else if (aligned) console.log(`piece ${k + 1}: the alignment did not match the text word for word; cutting at the pauses instead`)
    // 2) else: the [long pause] gaps between lines (the longest silences, in order, near where each line should end)
    if (!segs) {
      const lens = texts.map((s) => s.length + 4), sum = lens.reduce((a, b) => a + b, 0)
      const runs = silentRuns(x, SR, 0.3), cuts = []; let acc = 0, after = 0
      for (let j = 0; j < beats.length - 1; j++) {
        acc += lens[j]; const want = (total * acc) / sum
        let best = null, score = -1e9
        for (const [a, b] of runs) { const c = (a + b) / 2; if (c <= after + 0.2) continue; const sc = Math.min(1.2, b - a) * 6 - Math.abs(c - want); if (sc > score) { score = sc; best = [a, b] } }
        if (!best) die(`Could not find the pause after line ${beats[j] + 1} in ${path.basename(files[k])}. Paste the piece again with its [long pause] tags, generate, download and import again.`)
        cuts.push(best); after = (best[0] + best[1]) / 2
      }
      segs = [[0, cuts[0]?.[0] ?? total], ...cuts.map((c, j) => [c[1], cuts[j + 1]?.[0] ?? total])].map(([a, b]) => ({ a, b, words: null, trim: true }))
    }
    for (const [j, i] of beats.entries()) {
      const { a, b, words, trim } = segs[j], wav = path.join(cache, `import_${k}_${j}.wav`)
      // aligned times are on the raw file; pause cuts were measured on the trimmed audio
      await ffmpeg('-i', files[k], '-af', `${trim ? TRIM + ',' : ''}atrim=${Math.max(0, a - (trim ? 0.03 : 0)).toFixed(3)}:${(b + (trim ? 0.05 : 0)).toFixed(3)},asetpts=PTS-STARTPTS${speed !== 1 ? `,atempo=${speed}` : ''}`, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', wav)
      const dur = wavSeconds(wav), r3 = (v) => Math.round(v * 1000) / 1000
      const timed = words ? words.map(([w, s1, e1]) => [w, s1 / speed, e1 / speed]) : spreadWords(texts[j], dur)
      lines.push({ index: i, text: texts[j], start: r3(t), end: r3(t + dur), words: timed.map(([w, s1, e1]) => ({ word: w, start: r3(t + s1), end: r3(t + e1) })) })
      parts.push(wav); t += dur
      if (i < story.beats.length - 1) { const pz = Number(story.beats[i].pause ?? pause); if (pz > 0) { parts.push(await silence(cache, pz)); t += pz } }
    }
  }
  parts.push(await silence(cache, 0.6)); t += 0.6
  const list = path.join(vdir, 'concat.txt')
  fs.writeFileSync(list, parts.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'\n`).join(''))
  await ffmpeg('-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-q:a', '2', path.join(vdir, 'voice.mp3'))
  fs.rmSync(list, { force: true })
  fs.writeFileSync(path.join(vdir, 'timing.json'), JSON.stringify({ provider: 'fish-by-hand', voice: 'Roblox Rant', duration: Math.round(t * 1000) / 1000, lines }, null, 1))
  await mouthData(vdir, story.fps ?? 30)
  paceReport(lines, t)
  console.log(`Done: voice/voice.mp3 (${t.toFixed(1)}s) from ${files.length} file(s), voice/timing.json (${lines.length} lines) and voice/mouth.json. Listen once: if a line starts or ends in the wrong place, say which.`)
}

// ---------- Free external narration -> voice files (the default Indonesian route) ----------
const r3 = (v) => Math.round(v * 1000) / 1000
async function finishImport(story, vdir, cache, parts, lines, t, provider, sourceName) {
  parts.push(await silence(cache, 0.6)); t += 0.6
  const list = path.join(vdir, 'concat.txt')
  fs.writeFileSync(list, parts.map((f) => `file '${f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'\n`).join(''))
  await ffmpeg('-y', '-f', 'concat', '-safe', '0', '-i', list, '-c:a', 'libmp3lame', '-q:a', '2', path.join(vdir, 'voice.mp3'))
  fs.rmSync(list, { force: true })
  fs.writeFileSync(path.join(vdir, 'timing.json'), JSON.stringify({ provider, voice: sourceName, duration: r3(t), lines }, null, 1))
  await mouthData(vdir, story.fps ?? 30)
  paceReport(lines, t)
  console.log(`Done: voice/voice.mp3 (${t.toFixed(1)}s), voice/timing.json (${lines.length} lines) and voice/mouth.json from ${sourceName}.`)
  console.log('Line starts are exact for import-lines / --timing; word times inside a line are syllable estimates unless the timing file carried words.')
}

/** BEST free route: one TTS file per beat, in order. Line timing is exact by construction.
 *  node voice.mjs import-lines <dir>            (files sorted by name: 01.mp3, 02.mp3, ...)
 *  node voice.mjs import-lines a.mp3 b.mp3 ...  (explicit order)   [--pause 0.15] [--speed 1.0] */
async function importLines() {
  const story = readStory(), vdir = path.join(PROJECT, 'voice'), cache = path.join(vdir, 'cache')
  fs.mkdirSync(cache, { recursive: true })
  const given = args.filter((a) => !a.startsWith('--') && a !== opt('--pause') && a !== opt('--speed'))
  let files = []
  if (given.length === 1 && fs.existsSync(given[0]) && fs.statSync(given[0]).isDirectory())
    files = fs.readdirSync(given[0]).filter((f) => /\.(mp3|wav|m4a|ogg|opus|flac)$/i.test(f)).sort().map((f) => path.join(path.resolve(given[0]), f))
  else files = given.map((f) => path.resolve(f))
  if (files.length !== story.beats.length)
    die(`LINE_COUNT: found ${files.length} audio file(s) but story.json has ${story.beats.length} beats. Generate one TTS file per beat, in order (01, 02, ...), then import-lines again.`)
  for (const f of files) if (!fs.existsSync(f)) die(`NO_FILE: ${f}`)
  const pause = Number(opt('--pause', 0.15)), speed = Number(opt('--speed', 1))
  const lines = [], parts = []; let t = 0
  for (const [i, beat] of story.beats.entries()) {
    const text = clean(beat.line), wav = path.join(cache, `line_${i}.wav`)
    await toWav(files[i], wav, speed, null) // trims dead air both ends
    const dur = wavSeconds(wav)
    const words = spreadWords(text, dur).map(([w, s, e]) => ({ word: w, start: r3(t + s), end: r3(t + e) }))
    lines.push({ index: i, text, start: r3(t), speechStart: r3(t + (words[0]?.start - t || 0)), end: r3(t + dur), words })
    parts.push(wav); t += dur
    console.log(`line ${i + 1}/${story.beats.length}: ${path.basename(files[i])} ${dur.toFixed(2)}s  ${text.slice(0, 60)}`)
    if (i < story.beats.length - 1) { const pz = Number(beat.pause ?? pause); if (pz > 0) { parts.push(await silence(cache, pz)); t += pz } }
  }
  await finishImport(story, vdir, cache, parts, lines, t, 'imported-lines', `${files.length} per-line files`)
}

/** One continuous narration file -> per-line timing.
 *  Split points come from REAL silences: expected position by syllable weight, then the longest
 *  nearby pause wins (same method as the fish-by-hand import). NOT equal word-count splitting,
 *  which drifted cumulatively and cut mid-word (audit V-2). With --timing <json> the given
 *  [{start,end}] boundaries (and words, if present) are used exactly.
 *  node voice.mjs import-audio <file> [--timing boundaries.json] [--pause 0.08] [--speed 1.0] */
async function importAudio() {
  const file = args[0] && !args[0].startsWith('--') ? path.resolve(args[0]) : null
  if (!file || !fs.existsSync(file)) die('NO_FILE: give the WAV or MP3 to fit to the script: node voice.mjs import-audio <file>  (or import-lines <dir> for one file per beat)')
  const story = readStory(), vdir = path.join(PROJECT, 'voice'), cache = path.join(vdir, 'cache')
  fs.mkdirSync(cache, { recursive: true })
  const norm = path.join(cache, 'import-normalized.wav')
  await ffmpeg('-y', '-i', file, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', norm)
  const total = wavSeconds(norm), pause = Number(opt('--pause', 0.08)), speed = Number(opt('--speed', 1))
  const texts = story.beats.map((b) => clean(b.line))
  let segs = null // [{a, b, words|null}] on the normalized file's timeline
  const timingFile = opt('--timing')
  if (timingFile) {
    const raw = JSON.parse(fs.readFileSync(path.resolve(timingFile), 'utf8'))
    const arr = Array.isArray(raw) ? raw : raw.lines
    if (!Array.isArray(arr) || arr.length !== texts.length) die(`TIMING_COUNT: ${timingFile} must list ${texts.length} lines [{start,end},...].`)
    segs = arr.map((L, i) => ({ a: Math.max(0, L.start), b: Math.min(total, L.end),
      words: L.words?.length ? L.words.map((w) => [w.word, w.start - L.start, w.end - L.start]) : null }))
    console.log(`timing: exact boundaries from ${path.basename(timingFile)}`)
  } else if (texts.length === 1) {
    segs = [{ a: 0, b: total, words: null }]
  } else {
    const SR16 = 16000
    const r = spawnSync(await ffmpegPath(), ['-v', 'error', '-i', norm, '-f', 'f32le', '-ac', '1', '-ar', String(SR16), '-'], { maxBuffer: 1 << 30 })
    if (r.status !== 0) die(`Could not decode ${path.basename(file)}.`)
    const x = new Float32Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 4))
    const weights = texts.map((tx) => tx.split(/\s+/).reduce((n, w) => n + syllables(w), 0) + 2)
    const sum = weights.reduce((a, b) => a + b, 0)
    // speech span: first/last non-silent sample, so lead-in/outro silence does not skew expectations
    const runsAll = silentRuns(x, SR16, 0.12)
    const speechStart = runsAll.length && runsAll[0][0] < 0.05 ? runsAll[0][1] : 0
    const speechEnd = runsAll.length && runsAll.at(-1)[1] > total - 0.05 ? runsAll.at(-1)[0] : total
    const runs = silentRuns(x, SR16, 0.18).filter(([a, b]) => a > speechStart + 0.1 && b < speechEnd - 0.05)
    const cuts = []; let acc = 0, after = speechStart
    for (let j = 0; j < texts.length - 1; j++) {
      acc += weights[j]; const want = speechStart + (speechEnd - speechStart) * acc / sum
      let best = null, score = -1e9
      for (const [a, b] of runs) { const c = (a + b) / 2; if (c <= after + 0.25) continue
        const sc = Math.min(1.2, b - a) * 6 - Math.abs(c - want); if (sc > score) { score = sc; best = [a, b] } }
      if (!best) { console.log(`WARNING: no clear pause after line ${j + 1}; falling back to the syllable-weighted position (${want.toFixed(2)}s). Prefer import-lines for exact timing.`)
        best = [want, want] }
      cuts.push(best); after = (best[0] + best[1]) / 2
      console.log(`cut after line ${j + 1}: pause ${best[0].toFixed(2)}-${best[1].toFixed(2)}s (expected ~${want.toFixed(2)}s)`)
    }
    segs = [[speechStart, cuts[0][0]], ...cuts.map((c, j) => [c[1], cuts[j + 1]?.[0] ?? speechEnd])]
      .map(([a, b]) => ({ a: Math.max(0, a - 0.02), b: Math.min(total, b + 0.04), words: null }))
  }
  const lines = [], parts = []; let t = 0
  for (const [i, beat] of story.beats.entries()) {
    const { a, b, words: givenWords } = segs[i], wav = path.join(cache, `import_${i}.wav`)
    await ffmpeg('-y', '-ss', a.toFixed(3), '-i', norm, '-t', Math.max(0.05, b - a).toFixed(3),
      ...(speed !== 1 ? ['-af', `atempo=${speed}`] : []), '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', wav)
    const dur = wavSeconds(wav)
    const timed = givenWords ? givenWords.map(([w, s, e]) => [w, s / speed, e / speed]) : spreadWords(texts[i], dur)
    const words = timed.map(([w, s, e]) => ({ word: w, start: r3(t + s), end: r3(t + e) }))
    lines.push({ index: i, text: texts[i], start: r3(t), speechStart: words[0]?.start ?? r3(t), end: r3(t + dur), words })
    parts.push(wav); t += dur
    if (i < story.beats.length - 1) { const pz = Number(beat.pause ?? pause); if (pz > 0) { parts.push(await silence(cache, pz)); t += pz } }
  }
  await finishImport(story, vdir, cache, parts, lines, t, timingFile ? 'imported-audio+timing' : 'imported-audio-silence-split', path.basename(file))
}

loadEnv()
const cmd = process.argv[2]
const run = { check, pace, voices, sample, make, chunks, import: importVoice, 'import-lines': importLines, 'import-audio': importAudio, 'import-google': importAudio }[cmd]
if (!run) die('Usage: node voice.mjs check | pace | import-lines <dir|files...> | import-audio <file> [--timing json] | make --provider saydi|fish|elevenlabs [--align elevenlabs] | voices --provider p | sample --provider p --text "..." | chunks | import [folder]')
await run()
