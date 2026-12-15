import * as THREE from 'three'
import { Sculpt, TAU, tint, v } from './Sculpt'

const patterns = [
  [0xfff4da, 0xff3613, 0xc6210a], [0xff4409, 0xff8c13, 0xe52a05],
  [0xff9b0b, 0xffd540, 0xf9880d], [0xfff8e8, 0xf44913, 0x3b3029]
]

function fishShape(shark: boolean, variety: number) {
  const s = new Sculpt()
  const pattern = patterns[variety]
  const fin = shark ? 0x1a2c3c : variety === 2 ? 0xffc034 : 0xffddae
  const body = shark ? [
    [-.424, .021, .031], [-.34, .032, .042], [-.21, .05, .064], [-.09, .077, .083],
    [.04, .091, .09], [.18, .096, .087], [.3, .087, .072], [.39, .064, .045],
    [.454, .028, .02], [.476, .004, .005]
  ] : [
    [-.355, .024, .042], [-.27, .051, .072], [-.183, .074, .106], [-.084, .108, .127],
    [.015, .131, .147], [.11, .141, .148], [.19, .136, .133], [.269, .112, .11],
    [.343, .075, .066], [.375, .025, .023]
  ]
  const N = 10
  const sections = body.map(([z, w, h]) => Array.from({ length: N }, (_, j) =>
    v(w * Math.sin(TAU * j / N), h * Math.cos(TAU * j / N), z)))
  const marking = [0, 1, 1, 0, 0, 1, 1, 1, 0]
  for (let i = 0; i < sections.length - 1; i++) {
    const a = sections[i], b = sections[i + 1]
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N
      const side = Math.min(j, N - j - 1)
      const patch = (i + (j >= 8 ? 1 : 0) + variety * 2) % 9
      const ink = shark ? (side < 2 ? 0x1b2e40 : side === 2 ? 0x415363 : 0x8e9e9f) :
        side > 2 ? 0xffeed2 : (side === 1 && (i + variety) % 4 === 1 ? pattern[2] : pattern[marking[patch]])
      s.quad(a[j], a[k], b[k], b[j], tint(ink, (shark ? .89 : 1.29) + .105 * Math.sin(7 * j + i)))
    }
  }
  s.cap(sections[0], fin)
  s.cap(sections[sections.length - 1], shark ? 0x37475b : 0xf37943)

  // Fins have a raised central ridge and tapered, swept tips.
  for (const sign of [-1, 1]) {
    const wing = (z: number, span: number, w: number, sweep: number) => {
      const root = v(sign * w, -.012, z)
      const mid = v(sign * (span * .62), -.022, z - sweep * .55)
      const tip = v(sign * span, -.055, z - sweep)
      const back = v(sign * w, -.046, z - sweep * .56)
      const edge = v(sign * span * .72, -.049, z - sweep * (shark ? .85 : 1.21))
      s.tri(root, mid, tip, tint(fin, .88))
      s.tri(root, mid, back, fin)
      s.quad(mid, tip, edge, back, fin, tint(fin, shark ? .83 : 1.32))
    }
    wing(.16, shark ? .303 : .262, .067, shark ? .24 : .165)
    wing(-.134, shark ? .123 : .153, .04, .125)
    if (!shark) {
      s.tube([v(sign * .106, .048, .245), v(sign * .116, .062, .253)], [.025, .019], 0x1c1720, 6)
      const root = v(0, .016, -.298), end = v(.176 * sign, .021, -.573)
      const edge = v(.142 * sign, -.006, -.436)
      s.tri(root, edge, end, pattern[1], fin, fin)
      s.tri(root, end, v(0, 0, -.481), pattern[0], fin, fin)
    }
  }
  if (shark) {
    // Asymmetrical caudal fin and the smaller second dorsal behind the main one.
    const joint = v(0, .008, -.373)
    s.quad(joint, v(.058, .114, -.431), v(.126, .226, -.608), v(.013, .019, -.464), fin)
    s.quad(joint, v(.013, .019, -.464), v(-.096, -.139, -.557), v(-.037, -.073, -.406), fin)
    s.tri(v(0, .044, -.195), v(0, .105, -.279), v(0, .036, -.27), fin)
  }
  const peak = shark ? v(.016, .286, -.101) : v(.009, .207, -.092)
  for (const sign of [-1, 1]) {
    s.tri(v(0, .076, .103), peak, v(.037 * sign, .063, -.048), fin)
    s.tri(v(.037 * sign, .063, -.048), peak, v(0, .063, -.128), tint(fin, .75))
  }
  return s.build()
}

function swimMaterial(time: THREE.IUniform<number>, shark: boolean, phase: number) {
  const material = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, vertexColors: true })
  const patch = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uTime = time
    shader.uniforms.uMotion = { value: new THREE.Vector4(shark ? 2.55 : 5.1 + phase * .29, 8.2, shark ? .115 : .158, phase) }
    shader.vertexShader = 'uniform float uTime; uniform vec4 uMotion;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float mask = .035 + pow(1.0 - smoothstep(-.61,.23,position.z), 1.68);
        transformed.x += sin(uTime * uMotion.x - position.z * uMotion.y + uMotion.w) * mask * uMotion.z;
      `)
  }
  material.onBeforeCompile = patch
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })
  depth.onBeforeCompile = patch
  return { material, depth }
}

export function makeWildlife(underwater: THREE.Group, time: THREE.IUniform<number>) {
  const bodies = Array.from({ length: 4 }, (_, i) => fishShape(false, i))
  // Counter-rotating schools. Arc-length phase keeps spacing constant through
  // the bends. The lanes leave separate clearances for the bow and the stern.
  const routes = [
    [[-4.88,.12], [-4.44,1.9], [-1.86,3.46], [.83,3.87], [2.58,2.92],
      [4.71,1.35], [5.72,-.26], [4.61,-2.57], [1.43,-4.38], [-1.95,-4.85], [-4.65,-3.71], [-5.02,-1.89]],
    [[-3.82,-2.97], [-2.13,-3.57], [-.57,-3.23], [1.56,-2.69], [3.45,-2.29],
      [4.36,-.88], [3.52,.76], [1.73,2.47], [-.56,2.61], [-2.43,2.22], [-3.77,1.1], [-3.89,-.77]],
    [[5.26,-8.18], [1.51,-6.76], [-1.6,-5.54], [-1.87,-3.88], [1.15,-3.66],
      [5.07,-4.49], [8.64,-5.2], [10.24,-7.47], [8.97,-9.49]]
  ].map(points => {
    const curve = new THREE.CatmullRomCurve3(points.map(([x,z]) => v(x,0,z)), true, 'centripetal')
    curve.arcLengthDivisions = points.length * 40
    return curve
  })
  // Lane, starting knot, body length, color pattern and nominal depth.
  const koi = [
    [0, 0, 1.36, 0, .52], [1, 10, 1.12, 1, .74], [0, 1, .98, 2, .85],
    [0, 2, 1.19, 3, .67], [0, 3, 1.29, 1, .49], [1, 7, .98, 0, .84],
    [1, 5, 1.23, 2, .54], [0, 6, 1.04, 3, .82], [1, 0, 1.45, 1, .75],
    [1, 1, 1.22, 0, .51], [1, 2, .95, 2, 1.02]
  ]
  const swimmers = [...koi, [2, 0, 5.78, 0, 3.2]].map(([lane, knot, length, coat, depth], i) => {
    const shark = i === koi.length
    const { material, depth: depthMat } = swimMaterial(time, shark, i * .7)
    const mesh = new THREE.Mesh(shark ? fishShape(true, 0) : bodies[coat], material)
    mesh.customDepthMaterial = depthMat
    mesh.name = shark ? 'Grey reef shark' : 'Koi ' + (i + 1)
    mesh.scale.setScalar(length)
    mesh.castShadow = true
    underwater.add(mesh)
    const curve = routes[lane]
    const offset = curve.getLengths()[knot * 40] / curve.getLength()
    const speed = [.52, .413, .69][lane] / curve.getLength()
    return { mesh, curve, offset, speed, depth, shark }
  })
  const look = v()
  return () => {
    for (const { mesh, curve, offset, speed, depth, shark } of swimmers) {
      const u = (offset + time.value * speed) % 1
      curve.getPointAt(u, mesh.position)
      curve.getPointAt((u + .012) % 1, look)
      mesh.position.y = -depth + (shark ? 0 : .077 * Math.sin(u * TAU * 3))
      look.y = -depth + (shark ? 0 : .077 * Math.sin((u + .012) * TAU * 3))
      mesh.lookAt(look)
    }
  }
}
