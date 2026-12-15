import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { mix, smooth, sat, throughGlass, portraitOffset } from './glass/common'

import {form} from './scene/Form'
import {shoreZ} from './scene/Basin'
import {state} from './Recipe'
const inside = .61
const home = new THREE.Vector3(0, 11.14, 9.11)
const get = <E extends HTMLElement>(id: string) => document.getElementById(id)! as E

/** One continuous zoom coordinate covers the dolly across the sill and
 * the normal Sunshoal camera range. Rotation and pan stay in world units. */
export function makeExplorer(canvas: HTMLCanvasElement, camera: THREE.PerspectiveCamera, visibleCamera: THREE.PerspectiveCamera) {
  const orbit = new OrbitControls(camera, canvas)
  orbit.enableDamping = true
  orbit.dampingFactor = .085
  orbit.minPolarAngle = .085
  orbit.maxPolarAngle = 1.48
  orbit.enableZoom = false
  orbit.screenSpacePanning = false
  orbit.panSpeed = .77
  orbit.enablePan = false
  const minFocus = new THREE.Vector3(-16.8,0,-8.4)
  const maxFocus = new THREE.Vector3(16.8,0,8.4)
  const motion = new THREE.Vector3()
  const held = new Set<string>()
  window.addEventListener('keyup',e=>held.delete(e.code))
  window.addEventListener('blur',()=>held.clear())
  const slider = get<HTMLInputElement>('zoom'), visit = get<HTMLButtonElement>('visit')
  const minus = get<HTMLButtonElement>('minus'), plus = get<HTMLButtonElement>('plus')
  const action = get('action'), way = get('way')
  const tilt = get<HTMLButtonElement>('tilt'), tiltLabel=get('tiltLabel'), tiltIcon=get('tiltIcon')
  let tiltFlight:{from:number,to:number,t:number}|null=null
  let high=true
  const direction = new THREE.Vector3(), ray = new THREE.Raycaster()
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const target = new THREE.Vector3()
  let requested = 0, zoom = 0, focusing = false
  let sliding = false
  let orient: { yaw:number, phi:number, focus:THREE.Vector3 } | null = null
  const angles = new THREE.Spherical()
  const homePolar = new THREE.Spherical().setFromVector3(home).phi
  let travel: { from: number, to: number, elapsed: number, duration: number } | null = null
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')

  function set(value: number, seconds=0) {
    orient = null
    tiltFlight=null
    requested = sat(value)
    travel = seconds>0 && !reduced.matches
      ? {from:zoom,to:requested,elapsed:0,duration:seconds/state.flight*Math.sqrt(Math.abs(requested-zoom)/inside)}
      : null
    const back = requested >= inside - .0001
    const label = back ? 'Return' : 'Enter world'
    if (action.textContent !== label) {
      action.textContent = label
      way.setAttribute('d', back ? 'M20 12H5m6-6-6 6 6 6' : 'M4 12h15m-6-6 6 6-6 6')
    }
    if (!travel) showZoom(requested)
    minus.disabled = requested <= .0001
    plus.disabled = requested >= .9999
  }

  function showZoom(n:number) {
    slider.value = String(n * 100)
    slider.style.setProperty('--pct', n * 100 + '%')
  }
  function faceOpening() {
    held.clear()
    orbit.enableDamping = false
    orbit.update()
    orbit.target.set(0,0,0)
    camera.position.copy(home)
    orbit.update()
    orbit.enableDamping = true
  }
  function reset() {
    set(0)
    zoom=0
    focusing = false
    faceOpening()
  }
  function lagoonView() {
    set(inside)
    zoom=inside
    focusing=false
    faceOpening()
  }
  reset()

  const returnHome = () => {
    focusing=false
    set(0,4.4)
    angles.setFromVector3(direction.subVectors(camera.position,orbit.target))
    orient={yaw:angles.theta,phi:angles.phi,focus:orbit.target.clone()}
  }
  function toggle() {
    if (requested >= inside - .0001) returnHome()
    else set(inside,3.9)
  }
  visit.onclick = toggle
  function toggleTilt(){
    const phi=orbit.getPolarAngle()
    const to=tiltFlight ? (tiltFlight.to===homePolar?1.418:homePolar) : (phi>1.156?homePolar:1.418)
    if(requested < inside-.0001) set(inside,3.9)
    orient=null
    tiltFlight={from:phi,to,t:0}
  }
  tilt.onclick=toggleTilt
  const step = (sign: number) => {
    const origin = travel?zoom:requested
    let dest = origin + sign * .122
    if ((dest - inside) * (origin - inside) < 0) dest = inside
    set(dest)
  }
  plus.onclick = () => step(1)
  minus.onclick = () => step(-1)
  slider.oninput = () => set(+slider.value / 100)
  slider.onpointerdown = () => { sliding = true }
  window.addEventListener('pointerup', () => { sliding = false })
  window.addEventListener('pointercancel', () => { sliding = false })
  orbit.addEventListener('start', () => { focusing = false; orient = null; tiltFlight=null })

  canvas.addEventListener('wheel', event => {
    event.preventDefault()
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 480 : 1)
    const sensitivity = event.ctrlKey ? .0068 : .00096
    set((travel?zoom:requested) - THREE.MathUtils.clamp(delta * sensitivity, -.52, .52))
  }, { passive: false })

  // Track touch separation independently from OrbitControls' two-finger pan.
  const fingers = new Map<number, THREE.Vector2>()
  const span = () => {
    const pts = [...fingers.values()]
    return Math.max(8, pts[0].distanceTo(pts[1]))
  }
  let lastTap = -Infinity, lastTouch = -Infinity, moved = false
  const start = new THREE.Vector2(), lastPoint = new THREE.Vector2()
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return
    fingers.set(e.pointerId, new THREE.Vector2(e.clientX, e.clientY))
    moved = fingers.size > 1
    start.set(e.clientX,e.clientY)
  })
  canvas.addEventListener('pointermove', e => {
    const pos = fingers.get(e.pointerId)
    if (!pos) return
    const old = fingers.size === 2 ? span() : 0
    pos.set(e.clientX,e.clientY)
    if (old) set((travel?zoom:requested) + .5 * Math.log(span() / old))
    if (old || start.distanceToSquared(pos) > 64) moved = true
  })
  canvas.addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse') return
    lastTouch = e.timeStamp
    fingers.delete(e.pointerId)
    if (!moved && e.timeStamp - lastTap < 325 && start.distanceTo(lastPoint) < 32) {
      inspect(e.clientX, e.clientY)
      lastTap = -Infinity
    } else if (!moved) {
      lastTap = e.timeStamp
      lastPoint.copy(start)
    }
  })
  canvas.addEventListener('pointercancel', e => fingers.delete(e.pointerId))
  canvas.addEventListener('dblclick', e => {
    if (e.timeStamp - lastTouch < 450) return
    inspect(e.clientX, e.clientY)
  })
  function inspect(x: number, y: number) {
    if (!orbit.enablePan) { set(inside,3.9); return }
    if (requested > .92) { set(inside); target.set(0,0,0); focusing = true; return }
    const pointer = new THREE.Vector2(2*x/canvas.clientWidth-1, 1-2*y/canvas.clientHeight)
    ray.setFromCamera(pointer,visibleCamera)
    if (ray.ray.intersectPlane(plane,target)) {
      target.clamp(minFocus,maxFocus)
      focusing = true
      set(.953)
    }
  }
  window.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.target instanceof HTMLInputElement && event.target !== slider) return
    if (orbit.enablePan && ['KeyW','KeyA','KeyS','KeyD'].includes(event.code)) {
      held.add(event.code)
      event.preventDefault()
    }
    if (event.code === 'Escape' || event.code === 'Home') { event.preventDefault(); returnHome() }
    if (event.code === 'KeyR') reset()
    if (event.code === 'KeyV' && !event.repeat) toggleTilt()
    if (event.code === 'KeyH') get('navigation').hidden = !get('navigation').hidden
    if (event.key === '+' || event.key === '=') step(1)
    if (event.key === '-' || event.key === '_') step(-1)
    if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement)) toggle()
  })

  function update(dt: number, aspect: number) {
    const ease = 1 - Math.exp(-(sliding ? 31 : 6.2)*dt)
    if (travel) {
      const t = sat((travel.elapsed+=dt)/Math.max(.001,travel.duration))
      zoom = mix(travel.from,travel.to,smooth(0,1,t))
      showZoom(zoom)
      if (t===1) { zoom=requested; travel=null }
    } else {
      zoom = THREE.MathUtils.lerp(zoom, requested, reduced.matches?1:ease)
      if (Math.abs(zoom-requested)<.0015) zoom=requested
    }
    const approach = sat(zoom / inside)
    const close = sat((zoom - inside) / (1 - inside))
    if (camera.aspect !== aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    }
    const entry=approach-.115*portraitOffset(approach,aspect)
    orbit.enablePan = entry>=throughGlass && !orient
    if(!orbit.enablePan)held.clear()
    orbit.rotateSpeed = state.orbit*mix(.51,.65,approach)
    // Keep the same settling time on different screen refresh rates.
    orbit.dampingFactor = 1 - Math.pow(.915,60*(dt||1/60))
    orbit.update(dt)
    direction.subVectors(camera.position,orbit.target).normalize()
    if(tiltFlight){
      angles.setFromVector3(direction)
      const t=reduced.matches?1:sat((tiltFlight.t+=dt)/1.32)
      angles.phi=mix(tiltFlight.from,tiltFlight.to,smooth(0,1,t))
      direction.setFromSpherical(angles)
      if(t===1) tiltFlight=null
    }
    const above = (tiltFlight?.to??Math.acos(direction.y))<=1.156
    if(above!==high){
      high=above
      const name=high?'Waterline':'Overhead'
      tiltLabel.textContent=name
      tilt.setAttribute('aria-label',name)
      tilt.title=(high?'Tilt down to the waterline':'Rise above the lagoon')+' (V)'
      tiltIcon.setAttribute('d',high?'M3 15h18M5 19h14M7 12a5 5 0 0 1 10 0M12 2v2M4 5l1.4 1.4M20 5l-1.4 1.4':'M12 19V4m-6 6 6-6 6 6M4 16v4h4m8 0h4v-4')
    }
    if(!sliding && tilt.hidden===orbit.enablePan)tilt.hidden=!orbit.enablePan
    // Travel parallel to the water, using the current camera heading.
    // Orbiting changes only that heading. Neither gesture moves the scene.
    if(held.size){
      focusing=false
      const right=Number(held.has('KeyD'))-Number(held.has('KeyA'))
      const back=Number(held.has('KeyS'))-Number(held.has('KeyW'))
      const yaw=Math.atan2(direction.x,direction.z)
      motion.set(right,0,back).normalize().applyAxisAngle(camera.up,yaw)
      orbit.target.addScaledVector(motion,dt*mix(6.8,3.3,close))
    }
    if (orient) {
      // Ease up first, then circle home. A close inspection or a pan
      // should never snap to the middle on the first frame of a return.
      const t=travel?sat(travel.elapsed/travel.duration):1
      angles.radius=1
      angles.theta=orient.yaw*(1-smooth(.035,.716,t))
      angles.phi=mix(orient.phi,homePolar,smooth(0,.413,t))
      orbit.target.copy(orient.focus).multiplyScalar(1-smooth(0,.472,t))
      direction.setFromSpherical(angles)
      if(!travel)orient=null
    } else if (focusing || !orbit.enablePan && requested < inside) {
      if (!orbit.enablePan && requested < inside) focusing=false
      if (!focusing) target.set(0,0,0)
      orbit.target.lerp(target,ease)
      if (orbit.target.distanceToSquared(target)<1e-6) {
        orbit.target.copy(target)
        focusing = false
      }
    }
    orbit.target.clamp(minFocus,maxFocus)
    const safe=shoreZ(orbit.target.x)*.74
    orbit.target.z=THREE.MathUtils.clamp(orbit.target.z,-safe,safe)
    const portrait = Math.min(1.83,Math.max(1,1.09/aspect))
    const startDistance = home.length()*portrait
    // At low tilt keep the eye in front of the near bank, even in portrait
    // orientation or after a pan. The same camera is used for picking.
    let lo=0,hi=60
    for(let i=0;i<12;i++){
      const d=(lo+hi)*.5
      const x=orbit.target.x+d*direction.x,z=orbit.target.z+d*direction.z
      if(Math.abs(x)<form.span-1.5&&Math.abs(z)<shoreZ(x)-1.5)lo=d
      else hi=d
    }
    const limit=Math.max(1.2,lo)
    const low = 1-smooth(.19,.57,direction.y)
    // Widen the low view on phones so the full rowboat can stay in frame.
    const wide=smooth(1.02,.445,aspect)*low*(1-.38*close)
    const fov=42+25.5*wide
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
    const gap=Math.max(0,1-Math.abs(startDistance-limit)/2)
    const startRadius=mix(startDistance,Math.min(startDistance,limit)-.5*gap*gap,low)
    const radius=startRadius*Math.pow(Math.min(4.25,startRadius*.79)/startRadius,close)
    camera.position.copy(orbit.target).addScaledVector(direction,radius)
    camera.lookAt(orbit.target)
    camera.updateMatrixWorld()
    return { approach, entry, yaw: Math.atan2(direction.x,direction.z),
      polar:Math.acos(THREE.MathUtils.clamp(direction.y,-1,1)), focus:orbit.target }

  }
  function fly(insideView:boolean){ if(insideView)set(inside,3.9);else returnHome() }
  function visitPoint(x:number,z:number){
    focusing=true
    target.set(x,0,z).clamp(minFocus,maxFocus)
    set(1,2.25)
  }
  return { reset, update, lagoonView, fly, visitPoint }
}
