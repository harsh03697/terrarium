import * as THREE from 'three'
import { wave } from '../water/Waves'
import { shoreZ } from './Basin'
import { summits } from './Seabed'
import { Sculpt, TAU, facets, noise, random, ring, tint, v } from './Sculpt'

function pad() {
  const g = new Sculpt()
  const center = v(0, .021, 0)
  const lip = Array.from({ length: 18 }, (_, i) => {
    const a = .165 + (TAU - .33) * i / 17
    const r = 1 + .038 * Math.sin(a * 7) + .03 * Math.sin(a * 3)
    return v(r * Math.cos(a), .078 + .048 * Math.sin(3 * a) + .025 * Math.sin(5 * a), r * Math.sin(a) * .93)
  })
  const middle = lip.map(p => p.clone().multiplyScalar(.88).add(v(0, .007)))
  const lower = lip.map(p => p.clone().multiplyScalar(1.018).add(v(0, -.089)))
  g.band(lip, lower, 0x648050, .12, false)
  for (let i = 0; i < lip.length - 1; i++) {
    const k = i + 1
    const hue = tint(0xe4f0d8, .91 + .086 * Math.cos(i * 9))
    g.tri(center, middle[i], middle[k], 0x879888, hue, hue)
    g.quad(middle[i], middle[k], lip[k], lip[i], hue, i % 3 ? 0xffffff : 0xf1f7cd)
    g.tri(center.clone().add(v(0, .011)), middle[i].clone().add(v(0, .009)),
      center.clone().lerp(middle[k], .127).add(v(0, .012)), 0xc6cf91, 0xeaf2bf, 0x889767)
  }
  return g.build()
}

function lotus() {
  const g = new Sculpt()
  for (let tier = 0; tier < 3; tier++) {
    const n = 8 - tier
    for (let i = 0; i < n; i++) {
      const a = TAU * (i + tier * .52) / n
      const f = v(Math.cos(a), 0, Math.sin(a)), side = v(-f.z, 0, f.x)
      const root = v(0, .086)
      const center = f.clone().multiplyScalar(.31 - tier * .07).add(v(0, .213 + .076 * tier))
      const tip = f.clone().multiplyScalar(.598 - tier * .16)
        .add(v(0, .331 + .168 * tier + .059 * Math.cos(i * 45)))
      const ridge = center.clone().add(v(0, -.068))
      for (const sign of [-1, 1]) {
        const edge = center.clone().addScaledVector(side, sign * (.162 - tier * .025))
        g.tri(root, edge, ridge, 0xcd3372, 0xffb6cf, 0xff78a7)
        g.tri(ridge, edge, tip, 0xff90b7, 0xffd1e1, 0xfff6ee)
      }
    }
  }
  const core = ring(7, 0, .5, 0, .132)
  g.band(ring(7, 0, .28, 0, .119), core, 0xff941a)
  g.cap(core, 0xffe655, v(0, .564))
  return g.build()
}

type Leaf = { x: number, z: number, r: number, yaw: number, flower: boolean }

function groupLeaves() {
  const rnd = random(1101)
  const list: Leaf[] = []
  const largest: Leaf[] = []
  const clusters = [
    [-5.55, 3.56, 2.14, 1.28, 24], [-7.81, .3, 1.57, 2.33, 22],
    [-6.11, -4.69, 2.97, 1.79, 29], [-9.43, -5.41, 2.69, 2.16, 22],
    [5.58, 4.2, 2.7, 1.02, 23], [7.62, -.1, 1.82, 1.99, 21],
    [9.64, -3.89, 1.99, 1.47, 17], [-2.26, -8.96, 3.44, 1.21, 21],
    [-1.02, 5.48, 2.12, .66, 12], [10.84, -8.43, 2.61, 1.85, 18],
    [3.59, 7.49, 2.59, 1.73, 19], [-10.8, 4.78, 2.6, 2.86, 24],
    [-9.31, -11.8, 3.68, 2.39, 24], [11.2, 5.2, 1.58, 2.46, 19]
  ]
  for (const [cx, cz, rx, rz, count] of clusters) {
    let accepted = 0
    const start = list.length
    for (let attempt = 0; accepted < count && attempt < count * 35; attempt++) {
      const a = rnd() * TAU, dist = Math.sqrt(rnd())
      const x = cx + Math.cos(a) * rx * dist, z = cz + Math.sin(a) * rz * dist
      const n = noise(x * 1.52 + 54, z * 1.8)
      if (n < .215 || dist > .7 + .58 * n || Math.hypot((x + .46) / 4.12, z / 3.38) < 1) continue
      const r = (.144 + rnd() ** 1.28 * .365) * (1.18 - dist * .39)
      if (list.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < ((r + p.r) * .99) ** 2)) continue
      if (summits.some(([u, w, hx, hz]) => Math.hypot((u - x) / (hx + r), (w - z) / (hz + r)) < .99)) continue
      list.push({ x, z, r, yaw: rnd() * TAU, flower: false })
      accepted++
    }
    // Reserve the two biggest pads of each patch before filling in the gaps.
    largest.push(...list.slice(start).sort((a, b) => b.r - a.r).slice(0, 2))
  }
  const target = Math.round(.105 * list.length)
  const flowered: Leaf[] = []
  // Select the broadest leaves across the whole scene, with space between flowers.
  for (const p of [...largest, ...[...list].sort((a, b) => b.r - a.r)]) {
    if (flowered.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.04)) continue
    p.flower = true
    flowered.push(p)
    if (flowered.length >= target) break
  }
  return list.filter(p=>Math.abs(p.z)+p.r<shoreZ(p.x)-(p.z<0?1.78:.95))
}

export function makeLilyPads(scene: THREE.Object3D) {
  const leaves = groupLeaves(), rnd = random(784)
  const pads = new THREE.InstancedMesh(pad(), facets(), leaves.length)
  const blooms = new THREE.InstancedMesh(lotus(), facets(), leaves.filter(p => p.flower).length)
  pads.name = 'Notched lily pads'
  blooms.name = 'Lotus blossoms'
  const palette = [0xa4bd42, 0x69a739, 0x349554, 0x7fb82a, 0x228961, 0x51ac47, 0xacc845]
  let k = 0
  leaves.forEach((p, i) => {
    pads.setColorAt(i, tint(palette[Math.floor(rnd() * palette.length)], .83 + .29 * rnd()))
    if (p.flower) blooms.setColorAt(k++, rnd() < .65 ? tint(0xffd5f3, 1.36) : new THREE.Color(1.22, 2.9, 1.95))
  })
  for (const mesh of [pads, blooms]) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.receiveShadow = mesh.castShadow = true
    scene.add(mesh)
  }
  const temp = new THREE.Object3D()
  return (time: number) => {
    let blossom = 0
    leaves.forEach(({ x, z, r, yaw, flower }, i) => {
      const y = wave(x, z, time)
      temp.position.set(x, y + .019, z)
      temp.rotation.set((y - wave(x, z + .18, time)) / .18, yaw + .05 * Math.sin(time * .59 + i),
        (wave(x + .18, z, time) - y) / .18, 'ZXY')
      temp.scale.setScalar(r)
      temp.updateMatrix()
      pads.setMatrixAt(i, temp.matrix)
      if (flower) {
        temp.position.x -= r * .08
        temp.scale.setScalar(r * 1.12)
        temp.updateMatrix()
        blooms.setMatrixAt(blossom++, temp.matrix)
      }
    })
    pads.instanceMatrix.needsUpdate = blooms.instanceMatrix.needsUpdate = true
  }
}
