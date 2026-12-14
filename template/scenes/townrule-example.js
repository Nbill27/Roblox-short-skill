// "Di Kota Ini, Tertawa Menjatuhkan Koin Emas" — town-rule template proof (kit 4.1.0).
// Uses the merged kit helpers: coinSystem/coinPile/heroCoin, proceduralAnimal('duck'),
// townCounter, escalatingFace, world clearStage. Original story; narrator mode.
import { setThree, T, D, cl, Classic, world, life, loadMouth, renderShot, loadFonts, mat, box, sign, direct, captions, grade, pine, coinSystem, coinPile, heroCoin, townCounter, escalatingFace, proceduralAnimal, vividize, updateVivid, renderPreset } from '../lib/blocky/index.js'

const GOLD = '#f7c948', GOLD2 = '#e8a812', ORANGE = '#f28c28'

function kite() {
  const g = new T.Group()
  const sail = new T.Mesh(new T.ConeGeometry(1.5, 3.4, 4), mat('#e8392c')); sail.scale.z = 0.12; sail.rotation.y = Math.PI / 4; g.add(sail)
  const stripe = box(g, 0.28, 3.2, 0.1, '#ffd21f', 0, 0, 0.12)
  for (let i = 0; i < 5; i++) box(g, 0.55, 0.28, 0.06, i % 2 ? '#3d8bfd' : '#ffd21f', Math.sin(i * 1.4) * 0.5, -2.1 - i * 0.75, 0)
  return g
}

function sack() {
  const g = new T.Group()
  const body = new T.Mesh(new T.SphereGeometry(1.5, 18, 14), mat('#b08954')); body.scale.set(1, 1.15, 1); body.position.y = 1.5; g.add(body)
  const neck = new T.Mesh(new T.CylinderGeometry(0.55, 0.85, 0.9, 14), mat('#96703f')); neck.position.y = 3.2; g.add(neck)
  const coinsTop = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.3, 16), mat(GOLD)); coinsTop.position.y = 3.6; g.add(coinsTop)
  const label = sign('KOIN', 1.7, 0.8, '#7a4a22', '#ffe9b0', 160); label.position.set(0, 1.7, 1.45); g.add(label)
  return g
}

const rnd = (i, salt) => { const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x) }

export default {
  async create({ THREE, scene, render }) {
    setThree(THREE); await loadFonts()
    const w = world({ kind: 'plaza', theme: 'sunny', seed: 77, clearStage: { x: 10, z: 2, rx: 9, rz: 13 } }); scene.add(w.root); scene.fog = w.fog
    const S = { mood: w.mood, mouth: await loadMouth() }
    const L = life(w, { people: 4, cars: 0, seed: 31, stage: [[10, 0, 13]] }); scene.add(L.root); S.life = L
    const C = (o) => { const c = Classic(o); scene.add(c.root); return c }
    S.raka = C({ name: 'raka', skin: '#c98d5f', top: { kind: 'hoodie', color: '#2f7fd0' }, pants: { kind: 'shorts', color: '#3b4a6b', shoes: '#f2f2f2', sole: '#22242c' }, hair: { style: 'messy', color: '#1d1a1c' }, scale: 0.86, seed: 41 })
    S.raka.wear('cap', '#e8392c')
    S.sister = C({ name: 'sister', skin: '#e2bb98', top: { kind: 'tee', color: '#ef5da8' }, pants: { kind: 'plain', color: '#7b4bb5' }, hair: { style: 'ponytail', color: '#2a1c14' }, scale: 0.78, seed: 43 })
    S.friend = C({ name: 'friend', skin: '#8a6248', top: { kind: 'tee', color: '#2e9c6a' }, pants: { kind: 'jeans' }, hair: { style: 'curly', color: '#14100e' }, scale: 0.88, seed: 47 })
    S.friend2 = C({ name: 'friend2', skin: '#d3ab88', top: { kind: 'stripes', color: '#ffd21f', inner: '#e8392c' }, pants: { kind: 'shorts', color: '#2b2f3c' }, hair: { style: 'spiky', color: '#3a2620' }, scale: 0.84, seed: 53 })
    S.lurah = C({ name: 'lurah', skin: '#b98b68', top: { kind: 'batik', color: '#7a4a22' }, pants: { kind: 'plain', color: '#33302c' }, hair: { style: 'none' }, body: 'sturdy', scale: 1.02, seed: 59 })
    S.lurah.wear('peci')
    S.all = [S.raka, S.sister, S.friend, S.friend2, S.lurah, ...L.people]
    // props (MISSING assets created first, see asset audit)
    S.duck = proceduralAnimal('duck', { color: GOLD }); scene.add(S.duck)
    S.kite = kite(); S.kite.userData.carried = true; scene.add(S.kite)
    scene.add(pine(1.5, -7, 1.25, false))
    S.sack = sack(); S.sack.userData.carried = true; scene.add(S.sack)
    S.coins = coinSystem({ count: 140 }); scene.add(S.coins.root)
    S.pile = coinPile(); S.pile.position.set(10, 0, -4.5); scene.add(S.pile)
    S.heroCoin = heroCoin(); scene.add(S.heroCoin)
    if (render?.vivid || renderPreset().vivid) S.vividFx = vividize(scene, { world: w, cast: [...S.all.map((c) => c.root), S.duck, S.sack, S.kite], night: !!(render?.vividNight || renderPreset().vividNight) })
    return S
  },
  update(env) {
    const { state: S, globalT: t, index: k, raw, dur } = env
    const d = direct(env, S.all)
    const { show, cam, hop, pop, laugh, gest } = d
    const at = (w) => d.at(w)
    const since = (w) => raw - at(w)
    if (S.vividFx) updateVivid(S.vividFx, t, [...S.all.map((c) => c.root), S.duck])
    const coinRain = (count, cx, cz, radius, speed = 1) => S.coins.rain(t, { count, cx, cz, radius, speed })
    const pileAt = (scale) => S.pile.userData.setScale(scale)

    if (k === 0) { // hook: rule + first laugh + coin falls
      const n = d.cut('tawa', 'menjatuhkan', 'koin')
      d.actionAt('tawa', 'laugh', () => {}); d.actionAt('menjatuhkan', 'coin-fall', () => {}); d.actionAt('koin', 'coin', () => {})
      show(S.raka, 8.8, 0, 2, 8, n === 0 ? 'smile' : n === 1 ? 'laugh' : 'star')
      show(S.sister, 12.6, 0, 0.6, -10, n === 0 ? 'cute' : n === 1 ? 'happy' : 'love')
      if (n >= 1) { laugh(S.raka); hop(S.raka, 0.3, 12) } else gest(S.raka)
      if (n >= 2) coinRain(26, 10, 0, 7)
      if (n === 0) cam([10.6, 3.6, 13.5], [10.4, 3.8, 0], 50)
      else if (n === 1) { d.closeUp(S.raka, { side: 14, tight: 1.0 }); }
      else cam([7.6, 2.2, 12], [10.4, 5.2, -2], 54)
    } else if (k === 1) { // kite in tree, Raka laughs
      const n = d.cut('tertawa', 'layangan')
      d.actionAt('tertawa', 'laugh', () => {}); d.actionAt('layangan', 'kite', () => {})
      S.kite.visible = true; S.kite.position.set(1.5, 10.5 + Math.sin(t * 2.2) * 0.25, -6.2); S.kite.rotation.z = 0.5 + Math.sin(t * 3.1) * 0.16
      show(S.raka, 7.8, 0, 2.5, -24, n === 0 ? 'oh' : 'laugh')
      show(S.sister, 12.2, 0, 1.2, -18, n === 0 ? 'stare' : 'happy')
      S.raka.pose({ head: [-26, -14, 0], armR: [150, 12] })
      if (n >= 1) { laugh(S.raka); hop(S.raka, 0.35, 12) }
      cam(n === 0 ? [9.5, 3.4, 13] : [6.6, 2.0, 11.5], n === 0 ? [7.5, 5.5, -3] : [5.5, 7.5, -5], 54)
    } else if (k === 2) { // one coin on the cap, counter 1
      const n = d.cut('koin', 'jatuh', 'topinya')
      d.actionAt('koin', 'coin', () => {}); d.actionAt('jatuh', 'coin-land', () => {}); d.actionAt('topinya', 'hat', () => {})
      show(S.raka, 10, 0, 1.5, 6, n === 0 ? 'happy' : n === 1 ? 'shock' : 'star')
      show(S.sister, 13.4, 0, 0, -14, n < 2 ? 'oh' : 'love')
      const drop = cl(since('jatuh') / 0.55)
      S.heroCoin.visible = n >= 1
      S.heroCoin.position.set(10, 9.5 - drop * drop * 4.55, 1.5); S.heroCoin.rotation.set(t * 7, 0.4, 0.3)
      if (n >= 2) { townCounter(d, 1); pop(S.raka); hop(S.raka, 0.4, 12) }
      cam(n < 2 ? [11.8, 4.4, 10.5] : [12.2, 3.2, 8.6], [10, 4.6, 1.2], 46)
    } else if (k === 3) { // friends laugh, coin rain everywhere
      const n = d.cut('tertawa', 'berjatuhan')
      d.actionAt('tertawa', 'laugh', () => {}); d.actionAt('berjatuhan', 'coin-rain', () => {})
      show(S.raka, 6.6, 0, 2.6, 14, n === 0 ? 'happy' : 'laugh')
      show(S.sister, 10.2, 0, 0.6, -6, n === 0 ? 'cute' : 'xd')
      show(S.friend, 13.6, 0, 2.8, -16, n === 0 ? 'smile' : 'epic')
      show(S.friend2, 9.4, 0, -2.6, 4, n === 0 ? 'grin' : 'laugh')
      if (n >= 1) { laugh(S.raka); laugh(S.sister); laugh(S.friend); laugh(S.friend2); coinRain(80, 10, 0, 11) }
      cam([10.4, 3.8, 15.5], [10.2, 4.4, -1], 54)
    } else if (k === 4) { // collect 100, counter + pile grows
      const n = d.cut('mengumpulkan', 'seratus')
      d.actionAt('mengumpulkan', 'collect', () => {}); d.actionAt('seratus', 'counter-100', () => {})
      show(S.raka, 6.4, 0, 2.2, 18, n === 0 ? 'determined' : 'star')
      show(S.sister, 13.8, 0, 2.0, -18, n === 0 ? 'happy' : 'love')
      show(S.friend, 8.8, 0, -0.6, 8, n === 0 ? 'grin' : 'epic')
      S.raka.pose({ armL: [70, 10], armR: [70, 10], torso: [16, 0, 0] }); S.sister.pose({ armL: [70, 10], armR: [70, 10], torso: [16, 0, 0] })
      coinRain(50, 10, -2, 9)
      pileAt(n === 0 ? 0.35 + cl(since('mengumpulkan')) * 0.3 : 0.85)
      if (n >= 1) { townCounter(d, 100); d.burst('confetti', 'seratus', [10, 5.5, -3], { n: 30, size: 1.5 }) }
      cam([10.2, 4.2, 16], [10, 3.6, -3], 54)
    } else if (k === 5) { // Pak Lurah with the big sack
      const n = d.cut('datang', 'karung')
      d.actionAt('datang', 'lurah-arrive', () => {}); d.actionAt('karung', 'sack', () => {})
      const walkIn = n === 0 ? 0 : cl(since('datang') / 1.1)
      show(S.lurah, 3 + walkIn * 4.6, 0, 1.8, 55 - walkIn * 45, n < 2 ? 'determined' : 'grin')
      if (n >= 1 && walkIn > 0 && walkIn < 1) S.lurah.walk(t * 9) // legs only while actually moving
      else if (n === 0) gest(S.lurah)
      S.sack.visible = true; S.sack.position.set(3 + walkIn * 4.6 + 1.9, 0, 1.2); S.sack.rotation.z = Math.sin(t * 5) * 0.05
      show(S.raka, 12.8, 0, 2.4, -22, n === 0 ? 'oh' : 'happy')
      show(S.sister, 15.4, 0, 0.4, -26, n === 0 ? 'stare' : 'cute')
      pileAt(0.9); coinRain(30, 10, -2, 10, 0.8)
      cam([10.6, 3.8, 15], [10, 3.8, 0], 52)
    } else if (k === 6) { // harder laugh, heavier coin rain
      const n = d.cut('tertawa', 'deras')
      d.actionAt('tertawa', 'laugh', () => {}); d.actionAt('deras', 'coin-heavy', () => {})
      show(S.raka, 6.2, 0, 2.8, 12, escalatingFace(n, ['happy', 'laugh', 'star']))
      show(S.sister, 10.4, 0, 0.8, -4, escalatingFace(n, ['cute', 'xd', 'love']))
      show(S.friend, 14, 0, 3.0, -14, escalatingFace(n, ['grin', 'epic', 'star']))
      show(S.friend2, 9.2, 0, -2.4, 6, escalatingFace(n, ['smile', 'laugh', 'xd']))
      show(S.lurah, 4.9, 0, -0.4, 20, escalatingFace(n, ['determined', 'grin', 'shock']))
      if (n >= 1) { laugh(S.raka); laugh(S.sister); laugh(S.friend); laugh(S.friend2); hop(S.raka, 0.3, 12); hop(S.sister, 0.3, 13) }
      coinRain(n === 0 ? 40 : n === 1 ? 90 : 140, 10, -1, 12, n === 2 ? 1.7 : 1)
      pileAt(1.05)
      if (n >= 1) d.shake('deras', 0.18)
      cam([10.2, 4.4, 16.5], [10, 4.6, -2], 56)
    } else if (k === 7) { // ground shakes, laughter stops
      const n = d.cut('bergetar', 'berhenti')
      d.actionAt('bergetar', 'quake', () => {}); d.actionAt('berhenti', 'stop-laugh', () => {})
      show(S.raka, 6.8, 0, 2.6, 10, n === 0 ? 'laugh' : 'shock')
      show(S.sister, 10.6, 0, 0.8, -6, n === 0 ? 'xd' : 'scared')
      show(S.friend, 14, 0, 2.8, -14, n === 0 ? 'epic' : 'worried')
      show(S.lurah, 4.7, 0, -0.5, 18, n === 0 ? 'grin' : 'stare')
      if (n === 0) { laugh(S.raka); laugh(S.sister); coinRain(90, 10, -1, 11) }
      else { d.shake('bergetar', 0.5); pileAt(1.1) }
      cam([10.2, 3.6, 15], [10, 4.0, -1], 52)
    } else if (k === 8) { // animal reveal: giant golden duck
      const n = d.cut('muncul', 'bebek')
      d.actionAt('muncul', 'duck-reveal', () => {}); d.actionAt('bebek', 'duck', () => {})
      const enter = cl(since('muncul') / 1.6)
      S.duck.visible = n >= 1
      S.duck.position.set(13.5 - enter * 3.5, Math.abs(Math.sin(t * 7)) * 0.18, -17 + enter * 9.5)
      S.duck.rotation.y = Math.sin(t * 1.7) * 0.08
      S.duck.userData.animate(t, 'walk')
      show(S.raka, 6.4, 0, 3.4, 24, n === 0 ? 'worried' : 'shock')
      show(S.sister, 13.8, 0, 3.2, -24, n === 0 ? 'scared' : 'stare')
      S.raka.pose({ head: [-18, 10, 0], armR: [150, 10] }); S.sister.pose({ head: [-18, -10, 0], armL: [150, 10] })
      pileAt(1.1)
      cam(n === 0 ? [10, 3.8, 15] : [11.5, 3.2, 16.5], [10, 5.2, -6], 56)
    } else if (k === 9) { // duck sits on coin mountain and laughs
      const n = d.cut('duduk', 'tertawa')
      d.actionAt('duduk', 'duck-sit', () => {}); d.actionAt('tertawa', 'duck-laugh', () => {})
      const sit = cl(since('duduk') / 0.8)
      S.duck.visible = true
      S.duck.position.set(10, 1.6 * sit + Math.sin(t * 2.4) * 0.06, -4.5)
      S.duck.rotation.y = 0
      S.duck.userData.animate(t, n >= 1 ? 'laugh' : 'sit')
      pileAt(1.25)
      if (n >= 1) coinRain(60, 10, -4, 9)
      show(S.raka, 5.6, 0, 3.6, 20, n === 0 ? 'shock' : 'laugh')
      show(S.sister, 14.6, 0, 3.4, -20, n === 0 ? 'stare' : 'xd')
      show(S.lurah, 3.6, 0, 0.2, 26, n === 0 ? 'worried' : 'grin')
      if (n >= 1) { laugh(S.raka); laugh(S.sister) }
      cam([10.8, 4.0, 17], [10, 5.0, -4], 56)
    } else if (k === 10) { // 1000 coins explode like fireworks
      const n = d.cut('seribu', 'meledak')
      d.actionAt('seribu', 'counter-1000', () => {}); d.actionAt('meledak', 'coin-explosion', () => {})
      S.duck.visible = true; S.duck.position.set(10, 1.6, -4.5); S.duck.rotation.y = 0
      S.duck.userData.animate(t, 'laugh')
      pileAt(1.25)
      if (n >= 1) { townCounter(d, 1000); S.coins.burst(t, since('meledak'), { cx: 10, cy: 4.5, cz: -4.5 }); d.burst('sparkle', 'meledak', [10, 7, -4], { n: 36, size: 1.8 }) }
      else coinRain(40, 10, -4, 9)
      show(S.raka, 5.4, 0, 3.8, 18, n === 0 ? 'star' : 'epic')
      show(S.sister, 14.8, 0, 3.6, -18, n === 0 ? 'love' : 'xd')
      show(S.friend, 8.6, 0, 5.2, 6, n === 0 ? 'happy' : 'laugh')
      laugh(S.raka); laugh(S.sister); hop(S.raka, 0.45, 12); hop(S.sister, 0.45, 13)
      cam([10.4, 4.6, 17.5], [10, 5.6, -4], 56)
    } else if (k === 11) { // punchline: new rule, duck waddles away, small laugh
      const n = d.cut('aturan', 'jangan', 'datang')
      d.actionAt('aturan', 'new-rule', () => {}); d.actionAt('jangan', 'warning', () => {}); d.actionAt('datang', 'duck-return', () => {})
      const leave = cl(raw / dur)
      S.duck.visible = true
      S.duck.position.set(10 + leave * 7, Math.abs(Math.sin(t * 7)) * 0.15, -4.5 - leave * 9)
      S.duck.rotation.y = D(215)
      S.duck.userData.animate(t, 'walk')
      pileAt(1.1)
      show(S.lurah, 5.6, 0, 2.2, 14, n === 0 ? 'determined' : n === 1 ? 'angry' : 'wink')
      show(S.raka, 10.4, 0, 3.4, -8, n === 0 ? 'smile' : n === 1 ? 'shy' : 'happy')
      show(S.sister, 14.6, 0, 5.0, -20, n < 2 ? 'cute' : 'laugh')
      if (n === 1) S.lurah.pose({ armR: [95, 0], head: [0, Math.sin(t * 9) * 12, 0] })
      if (n >= 2) { laugh(S.sister); coinRain(14, 13, 1, 5, 0.8) }
      cam(n < 2 ? [10.6, 3.8, 14.5] : [12.0, 3.4, 15.5], [10.6, 4.2, -2], 52)
    }
    S.mood('day', [10, 0, 0])
    S.life.step(t)
    d.done()
  },
  render({ renderer, scene, camera, state }) { renderer.toneMapping = T.NoToneMapping; renderShot(renderer, scene, camera, { dof: state.dof }) },
  overlay(env) { grade(env.ctx, env.W, env.H, { look: env.state.tone ?? 'none' }); captions(env) },
}
