import * as T from 'three'
import { perimeter } from './Basin'
import { noise, random, Sculpt, sculpture, smooth, TAU, tint, v } from './Sculpt'

/** A single seeded shoreline that stays in place for every camera angle. */
export function makeBank(scene:T.Object3D){
  const shore=new Sculpt(), herbs=new Sculpt(), rocks=new Sculpt()
  const rnd=random(19243), rim=perimeter(438)
  const rndDir=()=>{const a=rnd()*TAU;return v(Math.cos(a),0,Math.sin(a))}
  const pick=(inks:number[])=>inks[Math.floor(rnd()*inks.length)]
  const shape=rim.map(({p,out,along,d,a})=>{
    // Leave a stretch of exposed glass on the window-facing side of the display.
    const bay=smooth(.0,.72,Math.abs(Math.cos(a))-.03)
    const exposure=p.z>0?.09+.91*bay:1
    const head=smooth(.24,.81,noise(p.x*.179+3,p.z*.29)+.116*Math.sin(.91*d))
    const tuft=noise(p.x*.63+41,p.z*.69)
    const width=.14+exposure*(.39+1.89*head+.48*tuft)
    const h=-.133+exposure*(.161+.58*head+.117*tuft)
    const offset=(w:number,y:number)=>p.clone().addScaledVector(out,-w).add(v(0,y))
    const profile=[
      offset(width+.76,-1.68),offset(width+.33,-.37),
      offset(width,.044+Math.min(0,h-.05)),
      offset(width*.72,h*.65),offset(width*.38,h),
      // Stay inside the curved liquid face below the waterline.
      offset(.085,h*.84),offset(.224,-.51)
    ]
    return {p,out,along,d,profile,h,width,head,offset}
  })
  function stone(p:T.Vector3,r:number,h:number,col:number){
    const a=rnd()*TAU, count=6+Math.floor(3*rnd())
    const base=[],shoulder:T.Vector3[]=[],crown=[]
    const drift=rndDir().multiplyScalar(r*.17)
    const k=.53+.29*rnd()
    for(let i=0;i<count;i++){
      const t=a+TAU*(i+.27*rnd())/count
      const ray=v(r*Math.cos(t),0,r*k*Math.sin(t)).multiplyScalar(.85+.26*rnd())
      base.push(p.clone().addScaledVector(ray,.93).add(v(0,-h*.81)))
      shoulder.push(p.clone().add(ray).add(v(0,h*(.23+rnd()*.42))))
      crown.push(p.clone().addScaledVector(ray,.57+.27*rnd()).add(drift).add(v(0,h*(.73+.26*rnd()))))
    }
    rocks.band(base,shoulder,tint(col,.73),.18)
    rocks.band(shoulder,crown,col,.21)
    rocks.cap(crown,tint(col,1.28),p.clone().add(v(0,h)))
    if(r>.37 && rnd()>.39){
      const moss=crown.map((q,i)=>q.clone().lerp(shoulder[i],.07+.44*rnd())
        .addScaledVector(q.clone().sub(p),.021))
      const fringe=crown.map(q=>q.clone().add(v(0,.026)))
      rocks.band(moss,fringe,0x648840,.28)
      rocks.cap(fringe,0x93ad42,p.clone().add(v(0,h+.035)))
    }
  }
  for(let i=0;i<rim.length;i++){
    const {profile,h,width,head,along,offset}=shape[i]
    const next=shape[(i+1)%shape.length].profile
    const tones=[0x3c6962,0x96846a,0xebcb8a,0x9eac52,0x7e9f3a,0x5f893e,0x488380]
    for(let j=0;j<6;j++){
      const k=.85+rnd()*.32
      shore.quad(profile[j],next[j],next[j+1],profile[j+1],tint(tones[j],k),tint(tones[j+1],k))
    }
    if(h<-.031)continue
    if(rnd()<.21+.26*head){
      const rad=.19+(.18+.73*head)*rnd()
      stone(offset(width*.61+.23,h*.47),rad,rad*(.38+.614*rnd()),pick([0x92969e,0xb3a48b,0x9c9683,0x71827d]))
    }
    for(let k=0;k<2;k++){
      const r=.038+.166*rnd()
      stone(offset(width*(.76+.37*rnd()),.016).addScaledVector(along,rnd()*.42),r,.73*r,
        pick([0xb89675,0xbdae87,0x787562,0x646976,0xd4bf92]))
    }
    if(h<.034)continue
    const root=offset(width*(.22+.31*rnd()),h*.81-.038)
    const height=.19+(.28+.65*head)*rnd()
    for(let blade=0;blade<14;blade++){
      const lean=rndDir(), side=v(-lean.z,0,lean.x).multiplyScalar(.017+.046*rnd())
      const q=root.clone().addScaledVector(along,(rnd()-.5)*.52)
      const top=q.clone().addScaledVector(lean,(.08+.24*rnd())*height).add(v(0,height*(.38+.76*rnd())))
      const mid=q.clone().lerp(top,.55).add(v(0,.06))
      const color=pick([0x69a035,0x98ba35,0x407539,0x388047,0x88a732])
      herbs.quad(q.clone().sub(side),q.clone().add(side),mid.clone().add(side),mid.clone().sub(side),0x385631,color)
      herbs.tri(mid.clone().sub(side),mid.clone().add(side),top.addScaledVector(lean,.079),color,color,0xe7e777)
    }
    if(rnd()<.29){
      const top=root.clone().add(v(.06,height*1.17,.05))
      herbs.tube([root,top],[.019,.011],0x5f7836,4)
      const bloom=pick([0xff9a45,0xffdd58,0xfff6df,0xff9147])
      for(let k=0;k<5;k++){
        const u=k*TAU/5,vec=v(Math.cos(u),.46,Math.sin(u)).multiplyScalar(.099)
        const s=v(-vec.z,0,vec.x).multiplyScalar(.54)
        const tip=top.clone().add(vec)
        herbs.tri(top,tip.clone().sub(s),tip.clone().add(s),0xd77b20,bloom,bloom)
      }
    }
  }
  for(const [name,g] of [['Sand and moss',shore],['Tumbled stone',rocks],['Flowering bank',herbs]] as const){
    const mesh=sculpture(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true}))
    mesh.name=name
    scene.add(mesh)
  }
}
