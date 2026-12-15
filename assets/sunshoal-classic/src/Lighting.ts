import * as THREE from 'three'

export function lightLagoon(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const sun = new THREE.DirectionalLight(0xffecd2, 3.53)
  sun.position.set(-7.4, 13.7, -14.55)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: .25, far: 48 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -.00036
  sun.shadow.normalBias = .013
  const sky = new THREE.HemisphereLight(0xc4efff, 0xe69964, 1.17)
  scene.add(sun, sky)

  // A tiny analytic sky probe supplies diffuse bounce and rough specular light.
  const width = 128, height = 64
  const data = new Uint8Array(4 * width * height)
  const horizon = new THREE.Color(0xfff1ca)
  const zenith = new THREE.Color(0x85c7ed)
  const sea = new THREE.Color(0x246655)
  for (let j = 0; j < height; j++) {
    const h = Math.sin((j / height - .5) * Math.PI)
    const c = horizon.clone().lerp(h > 0 ? zenith : sea, Math.pow(Math.abs(h), .33))
    for (let i = 0; i < width; i++) {
      const k = (i + j * width) * 4
      data[k] = 255 * c.r
      data[k + 1] = 255 * c.g
      data[k + 2] = 255 * c.b
      data[k + 3] = 255
    }
  }
  const skyMap = new THREE.DataTexture(data, width, height)
  skyMap.mapping = THREE.EquirectangularReflectionMapping
  skyMap.needsUpdate = true
  const pmrem = new THREE.PMREMGenerator(renderer)
  const probe = pmrem.fromEquirectangular(skyMap)
  scene.environment = probe.texture
  scene.environmentIntensity = .42
  scene.background = new THREE.Color(0x06425c)
  skyMap.dispose()
  pmrem.dispose()
  return sun
}
