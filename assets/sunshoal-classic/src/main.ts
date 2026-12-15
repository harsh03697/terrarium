import * as THREE from 'three'
import { smooth, v, throughGlass } from './glass/common'
import { makeExplorer } from './Explore'
import { insideGlass } from './glass/Inside'
import { makeBottle } from './glass/Bottle'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { edgeFilter } from './EdgeFilter'
import GUI from 'lil-gui'
import { makeBoat } from './scene/Boat'
import { makeSeabed, summits } from './scene/Seabed'
import { makeBank } from './scene/Bank'
import { makeWildlife } from './scene/Wildlife'
import { makeLilyPads } from './scene/LilyPads'
import { makeWater } from './water/StylizedWater'
import { lightLagoon } from './Lighting'
import './style.css'

const canvas = document.querySelector<HTMLCanvasElement>('#lagoon')!
const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
if (!context || !context.getExtension('EXT_color_buffer_float')) {
  const message = document.createElement('p')
  message.textContent = 'This lagoon needs WebGL 2 with floating-point color buffers. Enable hardware acceleration in your browser and reload.'
  document.body.replaceChildren(message)
  throw new Error('WebGL2 / EXT_color_buffer_float unavailable')
}
const renderer = new THREE.WebGLRenderer({ canvas, context })
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.06
renderer.outputColorSpace = THREE.SRGBColorSpace
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false

const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .18, 180)
const orbitCamera = camera.clone()
const explore = makeExplorer(canvas, orbitCamera, camera)
const bottle = makeBottle()
const showGlass = insideGlass(scene,camera)

const sun = lightLagoon(scene, renderer)
scene.background = null
renderer.setClearColor(0,0)
const time = { value: 0 }
const underwater = new THREE.Group()
underwater.name = 'Submerged geometry'
scene.add(underwater)
makeSeabed(scene, underwater, time)
makeBank(scene)
const boat = makeBoat(scene)
const swim = makeWildlife(underwater, time)
const floatPads = makeLilyPads(scene)
const opaque = new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType, depthBuffer: true,
  depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType)
})
opaque.texture.name = 'Opaque radiance'
opaque.depthTexture!.name = 'Opaque depth'
const water = makeWater(opaque, camera, sun.position, time, boat.position, boat.bobber)
scene.add(water.mesh)
// Glints remain full resolution. Only the halo uses a smaller mip chain.
class GlintBloom extends UnrealBloomPass {
  override setSize(w: number, h: number) {
    super.setSize(Math.round(.78 * w), Math.round(.78 * h))
  }
}
const composer = new EffectComposer(renderer)
composer.addPass(new RenderPass(scene, camera))
const bloom = new GlintBloom(new THREE.Vector2(1, 1), .26, .16, 2.35)
// Taper the blur taps to zero so each isolated sun glint has a round falloff.
for (const mat of bloom.separableBlurMaterials) {
  const coefficients = mat.uniforms.gaussianCoefficients.value as number[]
  const sigma = Math.max(.82, (coefficients.length-1) / 2.26)
  coefficients.forEach((_,i) => { coefficients[i] = Math.exp(-.5*(i/sigma)**2) })
}
composer.addPass(bloom)
composer.addPass(new OutputPass())
const antialias = new ShaderPass(edgeFilter)
composer.addPass(antialias)

const u = water.uniforms
const params = { shallow: '#1fa883', deep: '#06425c', speed: 1, resetView: explore.reset }
const gui = new GUI({ title: 'Lagoon controls', width: 302 })
gui.add(u.uClarity, 'value', .35, 2.5, .01).name('Water clarity')
gui.addColor(params, 'shallow').name('Shallow color').onChange((v: string) => u.uShallow.value.set(v))
gui.addColor(params, 'deep').name('Deep color').onChange((v: string) => u.uDeep.value.set(v))
gui.add(u.uThreshold, 'value', .32, .998, .001).name('Sparkle threshold')
gui.add(u.uWake, 'value', 0, 2, .01).name('Wake intensity')
const speed = gui.add(params, 'speed', 0, 3, .01).name('Time speed')
gui.add(explore, 'lagoonView').name('Original Sunshoal view')
gui.add(params, 'resetView').name('Reset to bottle')
gui.close()

let resumeSpeed = 1
window.addEventListener('keydown', event => {
  if (event.target instanceof HTMLInputElement && event.target.id !== 'zoom' || event.metaKey || event.ctrlKey || event.altKey) return
  if (event.code === 'KeyH') gui.show(gui._hidden)
  if (event.code === 'Space' && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
    event.preventDefault()
    if (params.speed) {
      resumeSpeed = params.speed
      speed.setValue(0)
    } else speed.setValue(resumeSpeed)
  }
})

let scale = 1
function sizeBuffers() {
  const ratio = Math.min(devicePixelRatio, 1.65, Math.sqrt(2073600 / (innerWidth * innerHeight))) * scale
  const w = Math.max(1, Math.round(innerWidth * ratio)), h = Math.max(1, Math.round(innerHeight * ratio))
  renderer.setSize(w, h, false)
  opaque.setSize(w, h)
  composer.setSize(w, h)
  bottle.resize(w, h)
  u.uResolution.value.set(w, h)
  antialias.uniforms.texel.value.set(1 / w, 1 / h)
}
window.addEventListener('resize', sizeBuffers)
sizeBuffers()

// Let the browser settle before adapting resolution. Hysteresis avoids resize churn.
let sampled = 0, duration = 0, frames = 0
function tune(dt: number) {
  if (frames++ < 14 || dt > .30 || dt < .004) return
  duration += dt
  if (++sampled < 18 || duration < 1.2) return
  const fps = sampled / duration
  const next = fps < 50 ? Math.max(.68, scale - (fps<28?.16:.08)) : fps > 58 ? Math.min(1, scale + .04) : scale
  if (Math.abs(next - scale) > .001) { scale = next; sizeBuffers() }
  sampled = duration = 0
}

const focus=v()
function compose(view: ReturnType<typeof explore.update>) {
  const a=view.approach
  focus.copy(view.focus)
  const centre=(orbitCamera.fov-42)/25.5*smooth(.14,.42,a)*(1-smooth(.1,2.7,view.focus.length()))
  focus.x-=.463*centre
  focus.z+=.427*centre
  const entry=view.entry
  const distance=bottle.place(camera,orbitCamera,focus,view.yaw,view.polar,a,entry)
  // Only the visible eye rises to clear a stone or the hull. The control
  // orbit keeps its requested tilt, so it settles again past the obstacle.
  const eye=camera.position
  if(eye.y<3.2){
    for(const [x,z,w,d,h] of summits){
      const r=Math.hypot((eye.x-x)/(w+.25),(eye.z-z)/(d+.25))
      eye.y=Math.max(eye.y,(h+.53)*(1-smooth(.91,1.72,r)))
      if(w>=.7){
        const reeds=Math.hypot((eye.x-x)/(w+.61),(eye.z-z+.57*d)/(.74*d+.63))
        eye.y=Math.max(eye.y,(h+1.83)*(1-smooth(.91,1.82,reeds)))
      }
    }
    const dx=eye.x-boat.position.x, dz=eye.z-boat.position.y
    const co=Math.cos(boat.position.z),si=Math.sin(boat.position.z)
    const hull=Math.hypot((co*dx-si*dz)/1.21,(si*dx+co*dz)/2.87)
    eye.y=Math.max(eye.y,1.37*(1-smooth(.87,1.46,hull)))
  }
  camera.far=distance+78
  camera.near=Math.max(.085,distance-42)
  u.uClip.value.set(camera.near,camera.far)
  camera.updateProjectionMatrix()
  camera.lookAt(focus)
  camera.updateMatrixWorld()
  bloom.enabled=entry>.593
  bloom.strength=.26*smooth(.593,.79,entry)
  return entry
}

let previous = 0, shadowTime = -1
const loading = document.getElementById('loading')!
renderer.setAnimationLoop(now => {
  const dt = previous ? (now - previous) * .001 : 0
  previous = now
  if (document.hidden) return
  tune(dt)
  const delta = Math.min(.065, dt)
  time.value += delta * params.speed
  const view = explore.update(Math.min(.15,dt), innerWidth/innerHeight)
  boat.update(time.value)
  const entry=compose(view)
  swim()
  floatPads(time.value)

  // Pass 1. Capture opaque color and depth, and update shadow maps only once.
  showGlass(0)
  water.mesh.visible = false
  underwater.visible = true
  // The sun and bottle are stationary. A camera orbit never invalidates
  // the shadow map. Refresh it only for motion in the lagoon.
  const shadowInterval = entry < .32 ? .092 : 0
  renderer.shadowMap.needsUpdate = time.value - shadowTime > shadowInterval
  if (renderer.shadowMap.needsUpdate) shadowTime = time.value
  renderer.setRenderTarget(opaque)
  renderer.render(scene, camera)

  // Pass 2. Geometry that is strictly submerged is already in the pre-pass.
  // Keep everything crossing the surface for the hardware depth test.
  renderer.setRenderTarget(null)
  underwater.visible = false
  water.mesh.visible = true
  showGlass(entry)
  composer.renderToScreen = entry >= throughGlass
  composer.render(delta)
  // Use the finished live lagoon as the inner optical surface of the glass.
  // Once through it, the unmodified Sunshoal pipeline owns the whole display.
  if (!composer.renderToScreen)
    bottle.render(renderer,composer.readBuffer.texture,time.value)
  if (loading.isConnected) loading.remove()
})
