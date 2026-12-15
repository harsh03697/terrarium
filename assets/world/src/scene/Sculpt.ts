import * as THREE from 'three'

export type Ink = THREE.Color | string | number
export const TAU = 2 * Math.PI
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const tint = (ink: Ink, k: number) => new THREE.Color(ink).multiplyScalar(k)
export const clamp = (n: number) => Math.min(1, Math.max(0, n))
export function smooth(a: number, b: number, n: number) {
  const f = clamp((n - a) / (b - a))
  return f * f * (3 - 2 * f)
}

export function random(seed: number) {
  let s = seed | 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0
    return (s >>> 0) / 4294967296
  }
}

function lattice(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export function noise(x: number, y: number, tile = 0) {
  const i = Math.floor(x), j = Math.floor(y)
  const a = smooth(0, 1, x - i), b = smooth(0, 1, y - j)
  const at = (u: number, w: number) => tile
    ? lattice((u + tile) % tile, (w + tile) % tile) : lattice(u, w)
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(at(i, j), at(i + 1, j), a),
    THREE.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), a), b)
}

/** Triangle soup builder. Each finished sculpture is a single flat-shaded draw. */
export class Sculpt {
  positions: number[] = []
  colors: number[] = []

  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ink: Ink, bInk = ink, cInk = ink) {
    const color = new THREE.Color()
    for (const [p, col] of [[a, ink], [b, bInk], [c, cInk]] as const) {
      this.positions.push(p.x, p.y, p.z)
      color.set(col)
      this.colors.push(color.r, color.g, color.b)
    }
  }

  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3,
       ink: Ink, far = ink) {
    this.tri(a, b, c, ink, ink, far)
    this.tri(a, c, d, ink, far, far)
  }

  /** Connect two equally sampled contours with a band of facets. */
  band(a: THREE.Vector3[], b: THREE.Vector3[], ink: Ink, variation = 0, close = true) {
    for (let i = 0; i < a.length - (close ? 0 : 1); i++) {
      const j = (i + 1) % a.length
      this.quad(a[i], a[j], b[j], b[i], tint(ink, 1 + variation * Math.sin(i * 37.51)))
    }
  }

  cap(ring: THREE.Vector3[], ink: Ink, tip?: THREE.Vector3) {
    const center = tip ?? ring.reduce((sum, p) => sum.add(p), v()).divideScalar(ring.length)
    ring.forEach((p, i) => this.tri(center, p, ring[(i + 1) % ring.length], ink))
  }

  /** A solid with a bevel and darker end grain, for planks and seats. */
  board(outline: THREE.Vector3[], thickness: number, ink: Ink, edge = .015) {
    const center = outline.reduce((sum, p) => sum.add(p), v()).divideScalar(outline.length)
    const bottom = outline.map(p => p.clone().add(v(0, -thickness)))
    const shoulder = outline.map(p => p.clone().add(v(0, -edge)))
    const top = outline.map(p => {
      const inset = center.clone().sub(p)
      inset.y = 0
      return p.clone().add(inset.setLength(edge * 1.7))
    })
    this.band(bottom, shoulder, tint(ink, .52), .1)
    this.band(shoulder, top, tint(ink, 1.13))
    this.cap(top, ink)
    this.cap(bottom, tint(ink, .41))
  }

  /** Parallel-transport frame for tapered, polygonal spars, rope and stems. */
  tube(path: THREE.Vector3[], radii: number | number[], ink: Ink, sides = 7, caps = true) {
    let normal = v(0, 1)
    let previous: THREE.Vector3[] | undefined
    path.forEach((p, i) => {
      const tangent = path[Math.min(i + 1, path.length - 1)].clone()
        .sub(path[Math.max(0, i - 1)]).normalize()
      if (Math.abs(normal.dot(tangent)) > .97) normal = v(1, 0)
      const binormal = v().crossVectors(tangent, normal).normalize()
      normal = v().crossVectors(binormal, tangent).normalize()
      const r = typeof radii === 'number' ? radii : radii[i]
      const ring = Array.from({ length: sides }, (_, j) => {
        const a = j * TAU / sides
        return p.clone().addScaledVector(normal, r * Math.cos(a)).addScaledVector(binormal, r * Math.sin(a))
      })
      if (previous) this.band(previous, ring, ink, .045)
      if (caps && (!i || i === path.length - 1)) this.cap(ring, ink)
      previous = ring
    })
  }

  build() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geo.computeVertexNormals()
    return geo
  }
}

export function facets(roughness = .86) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness
  })
  // Reserve the HDR range above 2.35 for the water's sun glints, even on
  // the lightest petals and varnished gunwales.
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight = min(outgoingLight, vec3(2.2));\n#include <opaque_fragment>')
  }
  return material
}

export function sculpture(shape: Sculpt, material: THREE.Material = facets()) {
  const mesh = new THREE.Mesh(shape.build(), material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function ring(n: number, x: number, y: number, z: number, rx: number, rz = rx) {
  return Array.from({ length: n }, (_, i) => v(
    x + Math.cos(TAU * i / n) * rx, y, z + Math.sin(TAU * i / n) * rz))
}
