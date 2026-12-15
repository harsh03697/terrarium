import * as THREE from 'three'
import { Sculpt, random, ring, sculpture, tint, v } from './Sculpt'
import { wave } from '../water/Waves'

const length = 2.64
const rnd = random(310)
const yaw = -1.076
const halfBreadth = (t: number) => .035 + 1.05 * Math.pow(Math.max(0, 1 - t * t), .79)
  * (1 + .125 * t) + .31 * Math.pow(Math.max(t, 0), 6)

// The bow is at negative local Z. All planking follows the same set of stations.
function hull(t: number, h: number, side: number, extra = 0) {
  const sheer = .57 + .24 * t * t - .119 * t
  return v(side * (halfBreadth(t) * (.60 + .40 * Math.sqrt(h)) + extra),
    -.39 + (sheer + .39) * h, length * t * (.885 + .115 * h))
}

function shell(s: Sculpt) {
  const stations = Array.from({ length: 21 }, (_, i) => i / 10 - 1)
  const boards = [0x572828, 0x92382a, 0xaf4729, 0xd07034, 0x21535b, 0xd0803d]
  const steps = [0, .19, .41, .61, .78, .92, 1]
  for (const side of [-1, 1]) {
    const row = (h: number, offset = 0) => stations.map(t => hull(t, h, side, offset))
    s.band(row(0), row(1), 0x392127, .1, false)
    boards.forEach((ink, i) => {
      const a = steps[i], b = steps[i + 1]
      s.band(row(a + .009, .022), row(b, .04), ink, .085, false)
      s.band(row(b, .04), row(b, 0), tint(ink, .6), .04, false)
      s.band(row(a + .005, -.03), row(b, -.03), tint(ink, .67), .08, false)
      if (i > 2) for (let k = -4; k <= 4; k++) {
        const p = hull(k / 5.2, (a + b) / 2, side, .035)
        s.tube([p, p.clone().add(v(side * .015, .001))], [.022, .016], 0x592e24, 5)
      }
    })
    for (let j = 0; j < 45; j++) {
      const t = rnd() * 1.69 - .91, d = .034 + .084 * rnd()
      const h = .45 + .32 * rnd()
      s.tri(hull(t, h, side, .042), hull(t + d, h + .003, side, .042),
        hull(t + d * .4, h + .014, side, .042), j % 3 ? 0x8b3f29 : 0xd99353)
    }
    s.band(row(.98, -.075), row(1.04, -.075), 0x855031, .08, false)
    s.band(row(1.04, -.075), row(1.04, .075), 0xf2b461, .09, false)
    s.band(row(1.04, .075), row(.975, .075), 0xb76131, .05, false)
    s.tube(row(.925, .045), .018, 0xf9bd61, 5)
    s.tube(row(.778, .045), .018, 0xe8b560, 5)
    for (let k = -4; k <= 4; k++) {
      const t = k * .205
      s.tube([hull(t, .29, side, -.06), hull(t, .59, side, -.062), hull(t, 1, side, -.072)],
        [.054, .056, .046], 0x663825, 5)
    }
  }
  s.band(stations.map(t => hull(t, 0, -1)), stations.map(t => hull(t, 0, 1)), 0x35191e, 0, false)
  for (const end of [-1, 1]) {
    s.band(steps.map(h => hull(end, h, -1, .032)), steps.map(h => hull(end, h, 1, .032)),
      0x8a4426, .14, false)
    s.tube([v(0, -.35, end * 2.33), v(0, .44, end * 2.6), v(0, end < 0 ? 1.06 : .8, end * 2.715)],
      [.055, .095, .078], 0x532b20, 6)
    const deck = (t: number, side: number) => hull(end * t, 1.023, side)
    for (let k = 0; k < 4; k++) {
      const a = .733 + k * .066, b = a + .063
      s.board([deck(a, -1), deck(b, -1), deck(b, 1), deck(a, 1)], .066, tint(0xcd793b, .84 + rnd() * .34))
    }
  }
  // A continuous sole keeps rolling waves outside the clinker seams.
  for (let i = 0; i < stations.length - 1; i++) {
    const sole = (t: number, side: number) => hull(t, .565, side, -.009).setY(.121)
    const a = stations[i], b = stations[i + 1]
    s.quad(sole(a, -1), sole(b, -1), sole(b, 1), sole(a, 1), 0x49241c)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * .179, z = 2.02 - .048 * i * i
    s.board([v(x - .087, .135, -z), v(x + .087, .135, -z), v(x + .087, .135, z + .14),
      v(x - .087, .135, z + .14)], .095, tint(0x96522b, .76 + rnd() * .5))
  }
  // Seats are made of two planks with individual streaks, end grain and rivets.
  for (const z of [-1.32, 0, 1.36]) {
    const y = .548 + z * z * .022
    for (const dz of [-.119, .119]) {
      const z0 = z + dz - .113, z1 = z + dz + .113
      const x0 = halfBreadth(z0 / length) - .054, x1 = halfBreadth(z1 / length) - .054
      s.board([v(-x0, y, z0), v(x0, y, z0), v(x1, y, z1), v(-x1, y, z1)],
        .107, dz < 0 ? 0xd07c39 : 0xee9c4a)
      for (let i = 0; i < 6; i++) {
        const x = (rnd() * 1.6 - .8) * x0, u = z0 + rnd() * .17 + .02
        s.tri(v(x, y + .003, u), v(x * .5, y + .004, u + .013),
          v(x * .3 - .11, y + .003, u), i % 2 ? 0xf4b462 : 0xb96637)
      }
      for (const sign of [-1, 1]) {
        const x = sign * ((x0 + x1) * .5 - .1)
        s.tube([v(x, y, z + dz), v(x, y + .012, z + dz)], [.029, .023], 0x51332a, 7)
      }
    }
  }
}

function oars(s: Sculpt) {
  for (const sign of [-1, 1]) {
    const along = (d: number) => v(sign * (1.065 + d * .902), .75 - d * .345, -.21 + d * .435)
    s.tube([along(-.86), along(-.52), along(.05), along(1.43)], [.049, .063, .06, .05], 0xc77a35)
    s.tube([along(-.95), along(-.88), along(-.58)], [.047, .071, .066], 0x784022)
    s.tube([along(-.09), along(.09)], .073, 0x443035, 8)
    const across = v(-.435 * sign, 0, .902)
    const top = v(.28 * sign, .91, .17)
    const section = (d: number, width: number, depth: number) =>
      [along(d).addScaledVector(across, width), along(d).addScaledVector(top, depth),
       along(d).addScaledVector(across, -width), along(d).addScaledVector(top, -depth)]
    const blade = [[1.3, .058, .052], [1.63, .171, .056], [2.07, .18, .039], [2.16, .18, .038],
      [2.23, .175, .034], [2.35, .166, .029], [2.41, .12, .027]]
    const rings = blade.map(([d, w, h]) => section(d, w, h))
    rings.slice(1).forEach((r, i) => s.band(rings[i], r,
      [0xbf682b, 0xe89d4a, 0x245258, 0xfdd789, 0xab502c, 0x843723][i], .13))
    s.cap(rings[rings.length - 1], 0x8b391d)
    const lock = Array.from({ length: 10 }, (_, i) => {
      const a = i / 9 * Math.PI
      return along(0).addScaledVector(across, .103 * Math.cos(a)).add(v(0, -.08 + .19 * Math.sin(a)))
    })
    s.tube(lock, .027, 0xe8b95f)
  }
}

function tackle(s: Sculpt) {
  // Galvanized bait bucket with a rolled rim and a bent handle.
  const bucket = (y: number, r: number) => ring(12, .26, y, .716, r)
  s.band(bucket(.129, .207), bucket(.416, .256), 0x779899, .15)
  s.band(bucket(.377, .262), bucket(.426, .265), 0xe0d5ae)
  s.cap(bucket(.35, .246), 0x22464d)
  s.tube(Array.from({length: 13}, (_, i) => v(.26 + .263 * Math.cos(i * Math.PI / 12),
    .397 + .148 * Math.sin(i * Math.PI / 12), .716 - .17 * Math.sin(i * Math.PI / 12))), .015, 0x412c25, 5)
  // Coiled rope at the stern, then a loose end leading over the transom.
  const rope = Array.from({length: 88}, (_, i) => {
    const a = i * .311, r = .089 + i * .00228
    return v(-.045 + r * Math.cos(a) * 1.11, .72 + .013 * Math.sin(a * 2), 2.21 + r * Math.sin(a) * .77)
  })
  rope.push(v(-.33, .759, 2.47), v(-.28, .76, 2.66), v(-.223, .46, 2.72))
  s.tube(rope, .026, 0xefbd78, 6)
  // Sun-bleached striped cloth folded over the middle seat.
  const fabric = [[-.42, .31], [-.31, .51], [-.225, .578], [.03, .581], [.225, .578], [.28, .49], [.33, .29], [.34, .236]]
  const fold = (k: number) => fabric.map(([z, y], i) => v(-.69 + k * .052 + z * .13,
    y + .019 * Math.sin(k * 2.4 + i * .36), z + .02 * Math.cos(k * 1.8)))
  for (let i = 0; i < 8; i++) s.band(fold(i), fold(i + 1), i === 1 || i === 6 ? 0xffdfaa : 0xc34128, .09, false)

  const rod = new THREE.QuadraticBezierCurve3(v(.4, .49, -1.15), v(2.14, 2.49, -1.67), v(3.62, 1.75, -2.05))
  const samples = rod.getPoints(18)
  s.tube(samples, samples.map((_, i) => .036 - i * .00123), 0x54261b, 6)
  s.tube([rod.getPoint(0), rod.getPoint(.144)], .061, 0xcf8b45)
  for (const q of [.05, .14, .39, .63, .83, .988]) {
    s.tube([rod.getPoint(q), rod.getPoint(q + .012)], q < .15 ? .065 : .044 - q * .02, 0xf9c26b, 6)
  }
  const reel = rod.getPoint(.17).add(v(0, -.118, 0))
  s.tube([reel, reel.clone().add(v(0, 0, .104))], .111, 0x243d40, 9)
  s.tube([reel.clone().add(v(0, 0, .106)), reel.clone().add(v(0, 0, .136))], .077, 0xe3ad58, 9)
  return rod.getPoint(1)
}

export function makeBoat(scene: THREE.Object3D) {
  const wood = new Sculpt()
  shell(wood)
  oars(wood)
  const tip = tackle(wood)
  const buoyLocal = v(3.82, 0, -2.18)
  const boat = sculpture(wood)
  boat.name = 'Sunshoal • rowboat'
  boat.rotation.order = 'YXZ'
  const cork = new Sculpt()
  const rings = [[-.112, .025], [-.044, .082], [.04, .09], [.112, .074], [.16, .025]]
    .map(([y, r]) => ring(9, 0, y, 0, r))
  rings.slice(1).forEach((r, i) => cork.band(rings[i], r, i < 2 ? 0xfff5db : 0xff3821))
  cork.tube([v(0, .125), v(0, .229)], .016, 0x382724)
  const float = sculpture(cork)
  float.name = 'Fishing float'
  // The line is modeled at unit length along -Y. Stretch and rotate it between
  // the moving rod guide and the cork, retaining the slight bow in the cord.
  const cord = new Sculpt()
  const curve = new THREE.QuadraticBezierCurve3(v(), v(.104, -.57, -.063), v(0, -1))
  cord.tube(curve.getPoints(12), .009, 0xffe9bd, 5)
  const line = sculpture(cord)
  line.name = 'Fishing line'
  line.castShadow = false
  const direction = v(), down = v(0, -1)
  scene.add(boat, float, line)
  const position = new THREE.Vector3()
  const bobber = new THREE.Vector2()
  const edit={x:0,y:0,z:0,yaw:0,size:1}
  const update = (time: number) => {
    const x = edit.x-.56 + .079 * Math.sin(time * .36), z = edit.z+.53 + .052 * Math.sin(time * .56)
    const angle = yaw + edit.yaw*Math.PI/180 + .026 * Math.sin(time * .42)
    const dx = Math.sin(angle), dz = Math.cos(angle)
    const bow = wave(x - dx * 1.9, z - dz * 1.9, time)
    const stern = wave(x + dx * 1.9, z + dz * 1.9, time)
    boat.scale.setScalar(edit.size)
    boat.position.set(x,edit.y + .072 + (bow + stern + 2 * wave(x, z, time)) * .25, z)
    boat.rotation.set((bow - stern) / 3.8, angle, .015 * Math.sin(time * 1.3), 'YXZ')
    boat.localToWorld(float.position.copy(buoyLocal))
    float.position.y = wave(float.position.x, float.position.z, time)
    boat.localToWorld(line.position.copy(tip))
    direction.subVectors(float.position, line.position)
    direction.y += .212
    line.scale.y = direction.length()
    line.quaternion.setFromUnitVectors(down, direction.normalize())
    position.set(x, z, angle)
    bobber.set(float.position.x, float.position.z)
  }
  update(0)
  return { position, bobber, update, edit }
}
