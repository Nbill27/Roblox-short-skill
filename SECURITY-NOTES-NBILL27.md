# Security and privacy notes — Nbill27 Edition (updated 2026-12-13, system pass)

## Local surface
- Preview/render server is loopback-only (`127.0.0.1`), GET/HEAD only, Host allowlist, hidden
  segments (incl. `.env`) rejected, traversal + symlink realpath checks, nosniff/CORP headers.
- No telemetry, analytics, credential harvesting, `eval`/`new Function` in template code.
  Keys are never logged (`voice.mjs check` prints set/missing only).
- Shell spawns are fixed-argument `spawnSync`; `shell:true` only on Windows for npm/npx/timeout
  with constant args.

## Voice / privacy (free route is the default)
- Default Indonesian route is fully local after TTS generation: external free TTS file →
  `import-lines` / `import-audio`. Nothing is uploaded by the kit.
- **No auto-paid selection:** a Fish/ElevenLabs key in `.env` never chooses that provider.
  Paid providers run only when explicitly named (`make --provider fish|elevenlabs`).
- **No hidden uploads:** ElevenLabs forced alignment (audio + text upload) runs only with
  explicit `--align elevenlabs` / `story.voice.align: "elevenlabs"`, and prints a notice.
- Saydi demo (`--provider saydi`, explicit only) POSTs script text to `voice.saydi.ai`
  (unauthenticated demo; retention/ToS unstated; English-default voice). Use only with the
  user's explicit approval for that send.
- Keys are read only from the project `.env` or `~/.config/roblox-shorts/.env` (home-dir
  `~/.env` surprise pickup removed). `template/.gitignore` lists `.env` and `.env.*` (except `.env.example`).
- Fish-by-hand `import --wait` watches `~/Downloads` and imports newest audio by mtime; it can
  ingest unrelated downloads. Prefer an explicit folder argument.

## Supply chain / downloads
- **Kokoro route removed:** the unverified GitHub `.7z` + eSpeak installer + `run_gradio.bat`
  chain (no checksum, install-without-asking) is deleted from SKILL.md. Do not resurrect it
  without a pinned checksum and explicit user approval. It also had no Indonesian voice.
- Deps pinned exact in `package.json` + `package-lock.json`; `setup.mjs` uses `npm ci`
  with audit **on** (no `--no-audit`) and prints an `npm audit --omit=dev` summary.
  Puppeteer/ffmpeg-static postinstalls still download Chrome/ffmpeg binaries (~550 MB total
  first install) — that is the declared, pinned route.
- Node installers (`template/install/node.sh|ps1`) fetch Node 24 LTS from nodejs.org and
  verify SHASUMS256, user-local, no admin. Run only when Node is missing + user approves.
- Polyfork (`pf.mjs`/`assets.mjs`): model/kit ids validated (`^[a-z0-9][a-z0-9-]{0,80}$`),
  downloads https-only with host allowlist (`polyfork.dev`, `www.`, `cdn.`), redirects
  refused, 25 MB cap, GLB magic (`glTF`) checked before writing, sha256 + byte size recorded
  in `models/index.json`. Search queries still go to polyfork.dev — search in generic words,
  never paste script text. GLBs are parsed by three.js in Chrome `--no-sandbox
  --enable-unsafe-swiftshader`; the checks above are why unverified files must not reach it.
- Google AI Studio (optional) is manual and user-controlled: no remote-debugging Chrome,
  no CDP, no browser-profile/cookie copying. Never enter an API key there for this kit.

## Metadata / licensing
- MP4 creator metadata (`artist=Nbill27` etc.) is informational, removable by editors;
  opt out with `render.mjs video --no-metadata` or `story.render.metadata: false`.
- `template/audio/bg.mp3` licence/provenance was **undocumented** — file **removed in 4.2.0**; music is the synthesized mood score by default (the MIT note in
  `audio/LICENSE-claude-animated-shorts` covers synth code, not demonstrably this MP3).
  Remove `story.music` to use the synthesized original mood score instead.
- Scene-sound pack WAVs are original local synthesis (`audio/make-scene-sounds.mjs`), no
  downloads. Kit code MIT (elbilll and contributors, Nbill27 edition) — keep attribution.

These notes reduce exposure; they are not a full audit of Node dependencies, external voice
providers, or the user's local environment.
