import * as THREE from 'three'
import { clamp, noise, random } from '../scene/Sculpt'

/**
 * Bake a periodic, mipmapped field once. RG holds two offset fBM fields,
 * B stores the distance to a Voronoi edge, A holds broad undulations.
 * No file requests and no per-fragment Voronoi search.
 */
export function makePattern() {
  const size = 512, tile = 12
  const bytes = new Uint8Array(size * size * 4)
  const rnd = random(304)
  const seeds = Array.from({ length: tile * tile }, () => [.09 + .82 * rnd(), .09 + .82 * rnd()])
  const fbm = (x: number, y: number) => .57 * noise(x, y, tile) + .28 * noise(x * 2, y * 2, tile * 2)
    + .11 * noise(x * 4, y * 4, tile * 4) + .04 * noise(x * 8, y * 8, tile * 8)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = tile * i / size, y = tile * j / size
    const ix = Math.floor(x), iy = Math.floor(y)
    let first = 8, second = 8
    for (let v = iy - 1; v <= iy + 1; v++) for (let u = ix - 1; u <= ix + 1; u++) {
      const [sx, sy] = seeds[((u + tile) % tile) + tile * ((v + tile) % tile)]
      const d = (x - u - sx) ** 2 + (y - v - sy) ** 2
      if (d < first) { second = first; first = d }
      else if (d < second) second = d
    }
    const k = (i + j * size) * 4
    bytes[k] = Math.round(255 * fbm(x, y))
    bytes[k + 1] = Math.round(255 * fbm(x + 5.31, y + 2.48))
    bytes[k + 2] = Math.round(255 * clamp(Math.sqrt(second) - Math.sqrt(first)))
    bytes[k + 3] = Math.round(255 * noise(x, y, tile))
  }
  const texture = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}
