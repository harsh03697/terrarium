import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {release} from './scene/Habitat'
import {form} from './scene/Form'
import {state} from './Recipe'

/** Project integration point for authored worlds. Add local geometry to root.
 * Move the original animation updates into tick. Keep the renderer, camera,
 * clock and input handlers in main.ts. External modules may be imported here.
 */
export function mountProject(root:T.Group) {
  return {
    root,
    tick(_seconds:number,_delta:number){},
    fit(_bounds:typeof form){},
    dispose(){release(root)}
  }
}
export function importer(root:T.Group){
  let revision=0,loaded='',mixer:T.AnimationMixer|undefined
  async function sync(){
    const data=state.model,rev=++revision
    if(data===loaded)return
    if(!data){release(root);mixer=undefined;loaded='';return}
    const binary=atob(data.split(',')[1])
    const bytes=new Uint8Array(binary.length)
    for(let j=0;j<binary.length;j++)bytes[j]=binary.charCodeAt(j)
    if(binary.slice(0,4)!=='glTF')throw Error('Choose a binary glTF file.')
    const manager=new T.LoadingManager()
    manager.setURLModifier(url=>{
      if(!url.startsWith('blob:')&&!url.startsWith('data:'))throw Error('Embed the GLB textures and buffers first.')
      return url
    })
    const asset=await new GLTFLoader(manager).parseAsync(bytes.buffer,'')
    if(rev!==revision){release(asset.scene);return}
    const bounds=new T.Box3().setFromObject(asset.scene),size=bounds.getSize(new T.Vector3())
    if(bounds.isEmpty())throw Error('This GLB has no geometry.')
    const center=bounds.getCenter(new T.Vector3())
    const k=6.8/Math.max(.01,size.x,size.y,size.z)
    const fit=new T.Group()
    fit.scale.setScalar(k)
    fit.position.set(-center.x*k,-bounds.min.y*k,-center.z*k)
    fit.add(asset.scene)
    release(root)
    root.add(fit)
    mixer=new T.AnimationMixer(asset.scene)
    for(const clip of asset.animations)mixer.clipAction(clip).play()
    loaded=data
  }
  return {sync,tick:(t:number)=>mixer?.setTime(t)}
}