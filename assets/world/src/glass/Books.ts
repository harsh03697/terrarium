import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { base, worldVertex, shared } from './common'

// Three clothbound books at the edge of the sill. All shades are display-referred.
export function makeBooks(){
  const stack=new T.Group()
  const material=(r:number,g:number,b:number,paper=0)=>new T.ShaderMaterial({
    uniforms:{...shared,cloth:{value:new T.Vector3(r,g,b)},paper:{value:paper}},
    vertexShader:worldVertex,
    fragmentShader:base+`
      varying vec3 W,N;
      uniform vec3 cloth;
      uniform float paper;
      void main(){
        vec3 norm=normalize(N);
        vec2 p=vec2(W.x+.88*W.z,W.y);
        float diffuse=max(0.,dot(norm,normalize(vec3(.84,.54,-.42))));
        float occlusion=.62+.38*smoothstep(.012,.16,W.y);
        float linen=.89+.18*rn(p*135.).r+.13*(fb(p*19.)-.35);
        float leaf=rn(p*vec2(1.,231.)).r;
        vec3 color=cloth*mix(linen,.88+.17*leaf,paper);
        color*=vec3(.578,.572,.596)+vec3(.717,.659,.527)*diffuse;
        color+=vec3(.1,.093,.07)*max(0.,norm.y);
        color+=vec3(.131,.079,.048)*smoothstep(-4.11,-3.53,W.x);
        gl_FragColor=vec4(grade(color*occlusion),1.);
      }`
  })
  const pages=material(.954,.825,.609,1)
  const foil=material(1.1,.83,.402)
  let level=0
  function book(x:number,z:number,angle:number,w:number,d:number,h:number,cover:T.Material,spine:boolean){
    const volume=new T.Group()
    volume.position.set(x,level+h/2,z)
    volume.rotation.y=angle
    const c=.041
    const box=(a:number,b:number,f:number,u:number,y:number,v:number,r:number,m:T.Material)=>{
      const o=new T.Mesh(new RoundedBoxGeometry(a,b,f,2,r),m)
      o.position.set(u,y,v)
      volume.add(o)
    }
    box(w-.089,h-2*c,d-.102,0,0,0,.014,pages)
    for (const sign of [-1,1]) box(w,c,d,0,sign*(h-c)/2,0,.019,cover)
    if(spine){
      box(w,h-.014,.176,0,0,d/2-.057,.071,cover)
      for (const a of [.124,.167,.552]) box(.017,h-.102,.013,w/2-a,0,d/2+.034,.004,foil)
      for (const sign of [-1,1]) box(w-.3,.014,.015,0,sign*(h/2-.092),d/2+.041,.002,foil)
    }else box(.129,h-.016,d,-w/2+.05,0,0,.048,cover)
    level+=h
    stack.add(volume)
  }
  book(-5.368,-.76,-.105,3.12,2.16,.478,material(.154,.296,.251),true)
  book(-5.517,-1.04,.176,3.17,2.13,.385,material(.59,.202,.117),false)
  book(-5.518,-.88,-.195,2.685,1.914,.372,material(.61,.369,.145),true)
  return stack
}
