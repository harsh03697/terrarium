import * as THREE from 'three'
import { Sculpt, TAU, facets, noise, random, sculpture, smooth, tint, v } from './Sculpt'

const rnd = random(47113)
export function floorY(x: number, z: number) {
  const ledge = .52 * x - z + 2.7 * (noise(x * .34, z * .31) - .5)
  return -1.4 - .42 * noise(x, z) - .23 * noise(2.3 * x, 2.3 * z)
    - 6.9 * smooth(-4, 9.6, ledge) - 1.5 * smooth(9, 18, ledge)
}

// Exposed summits, also used by the water for their outer ripples.
// x, z, half width, half length, height above mean water
export const summits = [
  [-6.65, -1.85, 1.32, 1.02, 1.15], [-5.59, -1.13, .62, .67, .46],
  [-7.8, -2.72, .78, .73, .48], [-6.38, -.63, .51, .37, .24],
  [6.72, 2.66, 1.41, 1.04, 1.16], [5.58, 3.21, .82, .55, .58],
  [6.9, 1.42, .77, .74, .43], [7.84, 2.13, .89, .66, .77],
  [-4.49, 5.25, 1.09, .71, .61], [-5.4, 4.82, .61, .5, .36],
  [-11.84, -7.84, 1.54, 1.22, .8], [13.13, -6.43, 1.32, 1.01, .73]
]

function bed(underwater: THREE.Group) {
  const g = new Sculpt()
  const size = 126
  const axis = (i: number) => {
    const s = (i - size * .5) / (size * .5)
    return s * 23 + Math.pow(s, 9) * 72
  }
  const rows = Array.from({ length: size + 1 }, (_, i) => Array.from({ length: size + 1 }, (_, j) => {
    const x = axis(i) + rnd() * .26, z = axis(j) + rnd() * .26
    return v(x, floorY(x, z), z)
  }))
  function color(p: THREE.Vector3) {
    const n = noise(p.x * .5 + 81, p.z * .6) + .36 * noise(p.x * 2, p.z * 2)
    const c = new THREE.Color(0x557f58).lerp(new THREE.Color(0xf0d998), smooth(.24, 1.1, n))
    return c.lerp(new THREE.Color(0x254858), smooth(1.5, 6, -p.y)).multiplyScalar(.9 + rnd() * .13)
  }
  for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
    const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], d = rows[i + 1][j]
    g.tri(a, b, c, color(a), color(b), color(c))
    g.tri(c, d, a, color(c), color(d), color(a))
  }
  const mesh = sculpture(g, new THREE.MeshLambertMaterial({ vertexColors: true }))
  mesh.castShadow = false
  mesh.name = 'Lagoon shelf'
  underwater.add(mesh)
}

function crag(seed: number, moss: boolean, exposed = false) {
  const geo = new Sculpt()
  const r = random(seed)
  const n = 9 + Math.floor(r() * 3)
  const angles = Array.from({ length: n }, (_, i) => (i + .39 * r()) / n * TAU)
  const slope = r() - .5, skew = r() - .5
  const profiles = exposed
    ? [[-1, .69], [-.28, 1.05], [.22, 1], [.55, .89], [.86, .59]]
    : [[-1, .76], [-.34, 1], [.14, .98], [.63, .84], [.86, .61]]
  const rings = profiles.map(([h, radius]) => angles.map(a => {
    const x = Math.cos(a), z = Math.sin(a)
    const distortion = .33 * (noise(x * 1.67 + seed, z + h * .23) - .5)
      + .21 * (noise(x * 3.77, 3.3 * z + h + seed) - .5) + .07 * (r() - .5)
    const k = radius * (1 + distortion * (exposed ? 1.73 : 1))
    return v(k * Math.sign(x) * Math.pow(Math.abs(x), .79) + .24 * h * skew,
      h + .16 * (r() - .5) + .41 * x * slope + .13 * z, k * z + h * slope * .27)
  }))
  const stone = exposed ? [0x293746, 0x424453, 0x656575, 0x90867e, 0xb7aa8e] :
    [0x797d89, 0xaeafa9, 0xd8d7c9, 0xebeddc, 0xf4ecd8]
  rings.slice(1).forEach((ring, i) => {
    if (!exposed) {
      geo.band(rings[i], ring, stone[i], .17)
      return
    }
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n
      const a = rings[i][j], b = rings[i][k], c = ring[k], d = ring[j]
      const shade = .58 + .77 * r()
      const base = tint(stone[i], shade), lip = tint(stone[i + 1], shade)
      geo.tri(a, b, d, base, base, lip)
      geo.tri(b, c, d, tint(base, .77), tint(lip, .84), tint(lip, .84))
      if (i < 2) continue
      // Mineral seams, chipped corners and a few lichen flecks lie in the
      // plane of the individual stone face, just clear of the depth buffer.
      const onFace = (u: number, t: number) => c.clone().lerp(d, u).lerp(b, t).multiplyScalar(1.006)
      if (r() > .44) geo.tri(onFace(.06, .03), onFace(.92, .03),
        onFace(.23, .136), tint(stone[i + 1], 1.12))
      if (r() > .55) geo.tri(onFace(.32, .02), onFace(.39, .02),
        onFace(.41, .55), tint(stone[i], .41))
      for (let l = 0; l < 4; l++) {
        const u = r() * .72, t = .06 + r() * .52, w = .032 + .127 * r()
        geo.quad(onFace(u, t), onFace(u + w, t), onFace(u + w * .9, t + .081),
          onFace(u - .01, t + .055), tint(r() < .3 ? 0xa0a452 : stone[i + 1], .8 + r() * .61))
      }
    }
  })
  const top = rings[4], peak = v(skew * .3, .99, slope * .27)
  if (moss) {
    // A broken overhanging lip avoids a uniform green stripe on the sides.
    const fringe = top.map((p, i) => p.clone().lerp(rings[3][i], .1 + .88 * r()).multiplyScalar(1.027))
    const crown = top.map(p => p.clone().add(v(0, .05, 0)))
    geo.band(fringe, crown, 0x578338, .38)
    crown.forEach((p, i) => {
      const q = crown[(i + 1) % n]
      geo.tri(p, q, peak, tint(0x859f34, .68 + r() * .54), 0x8da636, 0xb2c543)
      const start = p.clone().lerp(q, r()).lerp(peak, .72 * r())
      for (let j = 0; j < 7; j++) {
        const b = start.clone().add(v(.14 * (r() - .5), -.022, .116 * (r() - .5)))
        const tip = b.clone().add(v(r() * .19 - .094, .055 + .148 * r(), .14 * r() - .07))
        geo.tri(b, b.clone().add(v(.037, 0, -.025)), tip, 0x64792b, 0x799631, 0xeae96b)
      }
    })
  } else geo.cap(top, stone[4], peak)
  return geo.build()
}

function rocks(scene: THREE.Group, underwater: THREE.Group) {
  const bases: THREE.Vector3[] = []
  const mat = facets(.96)
  const submerged = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const dummy = new THREE.Object3D()
  const inks = [0x808370, 0x6d7779, 0x63746b, 0xac9b78, 0x65717b, 0x586962, 0x8d916d]
  for (let kind = 0; kind < 5; kind++) {
    const count = kind < 3 ? 333 : 545
    const mesh = new THREE.InstancedMesh(crag(713 + kind * 37, false), submerged, count)
    mesh.name = kind < 3 ? 'Submerged slabs' : 'River stones'
    for (let i = 0; i < count; i++) {
      let x = rnd() * 39 - 19.5, z = rnd() * 30 - 18
      if (i < 95) {
        const [cx, cz, rx, rz] = summits[i % summits.length], a = rnd() * TAU
        x = cx + Math.cos(a) * (rx + rnd() * 1.55)
        z = cz + Math.sin(a) * (rz + rnd() * 1.31)
      }
      const patch = noise(.46 * x + 7, .53 * z)
      const radius = kind < 3 ? .18 + rnd() ** 2 * (patch > .52 ? 1.1 : .46) : .045 + rnd() ** 2 * .22
      const h = radius * (.34 + .49 * rnd())
      const y = Math.min(floorY(x, z) + .07, -h - 1.14)
      dummy.position.set(x, y, z)
      dummy.scale.set(radius, h, radius * (.44 + .61 * rnd()))
      dummy.rotation.set(.17 * (rnd() - .5), rnd() * TAU, .35 * (rnd() - .5))
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, tint(inks[Math.floor(rnd() * inks.length)], .79 + rnd() * .35))
      if (kind < 3 && h > .32) bases.push(v(x, y, z))
    }
    mesh.castShadow = kind < 3
    mesh.receiveShadow = kind < 3
    underwater.add(mesh)
  }
  for (let k = 0; k < 3; k++) {
    const list = summits.filter((_, i) => i % 3 === k)
    const group = new THREE.InstancedMesh(crag(29 + 61 * k, k !== 2, true), mat, list.length)
    list.forEach(([x, z, rx, rz, h], i) => {
      dummy.position.set(x, -.17, z)
      dummy.scale.set(rx, h + .18, rz)
      dummy.rotation.set(0, (rnd() - .5) * .52, 0)
      dummy.updateMatrix()
      group.setMatrixAt(i, dummy.matrix)
      group.setColorAt(i, tint(k === 2 ? 0xe6ded3 : 0xffffff, .87 + rnd() * .22))
    })
    group.name = 'Exposed rocks'
    group.castShadow = group.receiveShadow = true
    scene.add(group)
  }
  return bases
}

function reeds(scene: THREE.Group) {
  const g = new Sculpt()
  for (const [x, z, rx, rz, h] of summits) {
    if (rx < .7) continue
    for (let i = 0; i < 6; i++) {
      const a = TAU * (.48 + rnd() * .49)
      const foot = v(x + Math.cos(a) * rx * .85, -.12, z + Math.sin(a) * rz * .89)
      for (let j = 0; j < 11; j++) {
        const angle = rnd() * TAU
        const up = .47 + rnd() * (h + .41)
        const lean = v(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(.11 + rnd() * .59)
        const side = v(-lean.z, 0, lean.x).setLength(.037 + rnd() * .064)
        const base = foot.clone().addScaledVector(lean, rnd() * .47)
        const mid = base.clone().add(v(0, up * .68)).addScaledVector(lean, .44)
        const tip = base.clone().add(v(0, up)).add(lean)
        const leaf = [0x769634, 0x9fb12d, 0x519443, 0x3b7134][j % 4]
        g.quad(base.clone().sub(side), base.clone().add(side), mid.clone().add(side), mid.clone().sub(side),
          0x345033, leaf)
        g.tri(mid.clone().sub(side), mid.clone().add(side), tip, leaf, leaf, 0xe0d94e)
      }
      if (i < 3) {
        const top = foot.clone().add(v(rnd() * .36 - .18, 1.25 + h * rnd(), .18))
        g.tube([foot, top], [.026, .014], 0x819037, 5)
        g.tube([top, top.clone().add(v(0, .22, .032)), top.clone().add(v(0, .271, .04))],
          [.054, .049, .017], 0xb76624, 6)
      }
    }
  }
  scene.add(sculpture(g))
}

function kelp(underwater: THREE.Group, time: THREE.IUniform<number>, bases: THREE.Vector3[]) {
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true })
  mat.onBeforeCompile = shader => {
    shader.uniforms.uTime = time
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec2 root = instanceMatrix[3].xz;
      float phase = dot(root, vec2(1.62, .89)) + position.y * 2.1;
      transformed.xz += position.y * position.y *
        vec2(.19 * sin(uTime * 1.45 + phase), .12 * sin(uTime + phase * 1.16));
    `)
  }
  const g = new Sculpt()
  for (let i = 0; i < 10; i++) {
    const a = rnd() * TAU, h = .49 + .51 * rnd(), spread = .13 + rnd() * .41
    const dx = Math.cos(a), dz = Math.sin(a), color = [0x418936, 0x8eb633, 0x4a9f56, 0xb0be35][i % 4]
    const rows = Array.from({ length: 6 }, (_, j) => {
      const f = j / 5, width = .089 * (.4 + Math.sin(f * 3.5)) * (j === 5 ? .04 : 1)
      const r = spread * (.3 + .76 * f * f) + Math.sin(f * 5 + i) * .071
      return [-1, 1].map(k => v(dx * r + dz * k * width, f * h, dz * r - dx * k * width))
    })
    for (let j = 0; j < 5; j++) g.quad(rows[j][0], rows[j][1], rows[j + 1][1], rows[j + 1][0],
      tint(color, .15 + j * .2), tint(color, .35 + j * .2))
  }
  const mesh = new THREE.InstancedMesh(g.build(), mat, 390)
  mesh.name = 'Current • ribbon weed'
  const o = new THREE.Object3D()
  for (let i = 0; i < mesh.count; i++) {
    const p = bases[i % bases.length]
    const x = p.x + (rnd() - .5) * 2, z = p.z + (rnd() - .5) * 2
    const y = floorY(x, z), f = .45 + rnd() * .9
    o.position.set(x, y - .06, z)
    o.scale.set(f, Math.min(-y - .45, f * (1.1 + .67 * rnd())), f)
    o.rotation.y = TAU * rnd()
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, tint(0xffffff, .54 + rnd() * .46))
  }
  mesh.receiveShadow = true
  underwater.add(mesh)
}

export function makeSeabed(scene: THREE.Scene, underwater: THREE.Group, time: THREE.IUniform<number>) {
  bed(underwater)
  const islands = new THREE.Group()
  scene.add(islands)
  const bases = rocks(islands, underwater)
  reeds(islands)
  kelp(underwater, time, bases)
  return islands
}
