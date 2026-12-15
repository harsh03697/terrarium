import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {state,objects} from '../Recipe'
import {shoreZ,waterGeometry,sideGeometry} from './Basin'
import {form} from './Form'
import {random} from './Sculpt'

export function release(group:T.Object3D){
  const mats=new Set<T.Material>(),tex=new Set<T.Texture>()
  group.traverse(m=>{
    if(m instanceof T.Mesh||m instanceof T.Points||m instanceof T.Line){
      m.geometry.dispose()
      if(m instanceof T.InstancedMesh)m.dispose()
      for(const mat of [m.material].flat())mats.add(mat)
    }
  })
  for(const mat of mats){
    for(const value of Object.values(mat))if(value instanceof T.Texture)tex.add(value)
    mat.dispose()
  }
  tex.forEach(t=>t.dispose())
  group.clear()
}
export const isLand=()=>['Woodland','Snowfall','Custom'].includes(state.world)
// Build in miniature coordinates, with mean water (or soil) at Y=0.
function join(list:T.BufferGeometry[],root:T.Group){
  const g=mergeGeometries(list)
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.83,side:T.DoubleSide}))
  m.castShadow=m.receiveShadow=true
  root.add(m)
  list.forEach(l=>l.dispose())
}
function paint(parts:T.BufferGeometry[],g:T.BufferGeometry,color:number){
  const value=new T.Color(color),rgb=[]
  for(let i=0;i<g.attributes.position.count;i++)rgb.push(value.r,value.g,value.b)
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  parts.push(g)
}
function lodge(root:T.Group,snow:boolean){
  const parts:T.BufferGeometry[]=[]
  function block(x:number,y:number,z:number,w:number,h:number,d:number,c:number,zr=0){
    paint(parts,new T.BoxGeometry(w,h,d).rotateZ(zr).translate(x,y,z),c)
  }
  block(0,.47,0,3.26,1.86,3,0x985033)
  for(let j=0;j<8;j++)block(0,.035+j*.18,0,3.34,.158,3.11,j%2===1?0xab5934:0x88472b)
  for(const side of [-1,1]){
    block(side*.924,1.727,0,2.68,.22,3.71,0x452f2b,-side*.68)
    block(side*.932,1.868,0,2.64,.12,3.63,snow?0xeffcff:0x91422c,-side*.68)
    for(const z of [-1.56,1.56]){
      block(side*.962,.811,z,.728,.77,.128,0x402520)
      for(const x of [-.15,.15])for(const y of [-.18,.18])
        block(side*.962+x,.82+y,z*1.044,.25,.29,.02,0xffcb66)
    }
    for(let i=0;i<7;i++)block(0,1.39+.144*i,side*1.496,2.71-i*.362,.167,.16,0x9d5230)
  }
  block(.85,2.32,-.7,.398,1.18,.404,0x5a433b)
  block(.85,2.96,-.7,.52,.15,.49,0x483028)
  block(0,.6,1.62,.736,1.33,.174,0x473224)
  for(let i=0;i<3;i++)block(0,.15-i*.082,1.79+i*.22,1.13,.124,.3,0x795035)
  join(parts,root)
}
function woods(root:T.Group,snow:boolean,tiny=false){
  const parts:T.BufferGeometry[]=[],rng=random(8142)
  for(let i=0;i<(tiny?18:132);i++){
    const x=(rng()*2-1)*(tiny?5:form.span-1.45)
    const edge=(tiny?Math.sqrt(Math.max(.1,27-x*x)):shoreZ(x)-1.45)
    const z=edge*(rng()*2-1)
    if(edge<.6||Math.abs(x)<2.6&&z> -2.5||Math.hypot(x,z)<2.39)continue
    const size=tiny?.41+rng()*.356:.54+rng()*1.12
    const trunk=new T.CylinderGeometry(.071,.157,1.42,6).translate(0,.608,0)
    paint(parts,trunk.scale(size,size,size).translate(x,.02,z),0x74422b)
    for(let j=0;j<4;j++){
      const canopy=(r:number,h:number,y:number)=>new T.ConeGeometry(r,h,8).translate(0,y,0).scale(size,size,size).translate(x,.024,z)
      const y=1.12+.453*j,r=.873-j*.138
      paint(parts,canopy(r,1.31,y),[0x205c46,0x367858,0x448157,0x1a5141][Math.floor(rng()*4)])
      if(snow)paint(parts,canopy(r*.92,1.15,y+.137),0xe0effa)
    }
  }
  if(parts.length)join(parts,root)
}
export function landscape(roots:Record<string,T.Group>,terrain:T.Group){
  release(roots.Pines);release(roots.Cabin);release(terrain)
  const snow=state.world==='Snowfall'
  if(isLand()){
    const top=waterGeometry(),p=top.attributes.position
    const colors=[]
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      const n=Math.sin(x*3+Math.sin(z*2))*.031+Math.sin(x+z*3.7)*.033
      p.setY(i,(n+.036)*Math.min(1,top.attributes.shore.getX(i)))
      const path=Math.abs(x-1.15*Math.sin(z*.56))<.8&&z>1.42
      const c=new T.Color(snow?(path?0x9eaea7:0xcddfeb):path?0xbd9861:0x679b46)
      c.multiplyScalar(.92+n*1.35+.14*Math.sin(z*.82+x*.52))
      colors.push(c.r,c.g,c.b)
    }
    top.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    top.computeVertexNormals()
    const land=new T.Mesh(top,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}))
    land.receiveShadow=true
    const section=sideGeometry(),q=section.attributes.position
    const bands:number[]=[]
    for(let i=0;i<q.count;i++){
      const x=q.getX(i),y=-q.getY(i),z=q.getZ(i)
      const strata=y+.16*Math.sin(.79*x)+.27*Math.sin(.54*z)+.09*Math.sin(x*2-z)
      const c=new T.Color(snow?0x536376:0x583826)
      const layer=snow?0xcde1ed:0xc27e41
      c.lerp(new T.Color(layer),.17+.2*Math.cos(strata*2.4)+.24*Math.exp(-.16*y))
      if(y<.02)c.set(snow?0xf2fbff:0x6a872e)
      c.multiplyScalar(.84+.095*Math.sin(x*9+z*8))
      bands.push(c.r,c.g,c.b)
    }
    section.setAttribute('color',new T.Float32BufferAttribute(bands,3))
    section.computeVertexNormals()
    const bank=new T.Mesh(section,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
    terrain.add(land,bank)
  }
  if(state.world==='Pine island'){
    const mound=new T.Mesh(new T.SphereGeometry(1,40,24),new T.MeshStandardMaterial({color:0x859942,flatShading:true}))
    mound.scale.set(4,.94,3.84)
    mound.position.y=-.44
    roots.Cabin.add(mound)
  }
  if(state.world!=='Lagoon'&&state.world!=='Custom'){
    lodge(roots.Cabin,snow)
    woods(roots.Pines,snow,state.world==='Pine island')
    if(state.world==='Pine island'){
      for(const m of roots.Cabin.children.slice(1))m.position.y=.43
      roots.Pines.children.forEach(m=>{m.position.y=-.09;m.scale.set(.67,1,.67)})
    }
  }
}
// A real second scene in the same coordinate frame. The eye descends to
// this anchor without a scene swap, a second clock or another controls loop.
export const portal=new T.Vector3(3.85,1.49,-2.26)
export function innerWorld(root:T.Group){
  const shell=new T.Mesh(new T.SphereGeometry(1.5,64,32),new T.MeshPhysicalMaterial({
    transparent:true,opacity:.17,metalness:.35,roughness:.095,color:0xb2e8f2,depthWrite:false,envMapIntensity:2.3}))
  const stand=new T.Mesh(new T.CylinderGeometry(.93,1.18,.45,56),new T.MeshStandardMaterial({color:0x905939}))
  stand.position.y=-1.302
  const hill=new T.Mesh(new T.SphereGeometry(1,32,24),new T.MeshStandardMaterial({color:0xeeeae3}))
  hill.scale.set(1.34,.48,1.34);hill.position.y=-.609
  const town=new T.Group()
  lodge(town,true);woods(town,true,true)
  town.scale.setScalar(.191);town.position.y=-.162
  root.add(shell,stand,hill,town)
}
export function newRoots(scene:T.Scene){
  return Object.fromEntries(objects.map(k=>{
    const g=new T.Group()
    g.name=k;scene.add(g)
    return [k,g]
  })) as Record<string,T.Group>
}
export function styleRoots(roots:Record<string,T.Group>){
  for(const [name,group] of Object.entries(roots)){
    const p=state.poses[name]
    group.visible=p.visible
    if(name==='Inner globe')group.visible&&=state.nested
    if(['Rowboat','Lilies','Wildlife'].includes(name))group.visible&&=!isLand()
    if(name==='Rowboat'&&state.world==='Pine island')group.visible=false
    if(name!=='Rowboat'){
      group.position.set(p.x,p.y,p.z)
      group.rotation.y=p.yaw*Math.PI/180
      group.scale.setScalar(p.size)
      if(name==='Inner globe')group.position.add(portal)
    }
    const tint=new T.Color(p.tint)
    group.traverse(m=>{
      if(m instanceof T.Mesh)for(const mat of [m.material].flat()){
        if(!mat.color)continue
        mat.userData.untinted??=mat.color.clone()
        mat.color.copy(mat.userData.untinted).multiply(tint)
      }
    })
  }
}
