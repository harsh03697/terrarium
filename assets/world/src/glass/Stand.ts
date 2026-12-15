import * as T from 'three'
import { base,shared,worldVertex } from './common'

import {state} from '../Recipe'
export const walnut=/* glsl */ `
  varying vec3 W,N;
  uniform float brass;
  void main(){
    vec3 norm=normalize(N);
    vec3 L=normalize(vec3(.79,.694,.19));
    vec3 V=normalize(cameraPosition-W);
    vec3 R=reflect(-V,norm);
    vec2 g=vec2(W.x+.31*W.z,W.y+W.z*.27);
    float ring=length(vec2(.32*(g.x-1.1),1.52*g.y));
    g.y+=.077*n(g*vec2(2.,3.))+.032*sin(ring*11.);
    float line=fb(g*vec2(2.2,58.));
    float grain=.69*line+.113*sin(g.y*213.+14.*line)+.172*rn(g*vec2(53.,316.)).g;
    vec3 wood=mix(vec3(.279,.135,.078),vec3(.623,.395,.253),grain);
    vec3 metal=mix(vec3(.333,.169,.075),vec3(1.03,.765,.395),.49+.32*R.y+.17*grain);
    float diff=max(0.,dot(norm,L));
    float sky=smoothstep(.06,1.,norm.y);
    vec3 c=mix(wood,metal,brass)*(vec3(.655,.62,.63)+vec3(.51,.46,.39)*diff);
    c+=vec3(.228,.243,.247)*sky;
    c*=.55+.45*smoothstep(.0,.123,W.y);
    c+=vec3(.46,.413,.338)*pow(max(0.,dot(R,L)),48.)*(.56+brass);
    c+=vec3(.65,.661,.683)*exp(-sq((R.y-.67)*9.))*(.137+.49*brass);
    c*=1.-.38*smoothstep(.74,.95,W.y);
    float occlusion=exp(-sq((W.x-1.13)*.72)-sq(W.z*3.5));
    c*=1.-.514*occlusion*(1.-smoothstep(.14,.22,W.y));
    gl_FragColor=vec4(grade(c),1.);
  }`

export function cradle(){
  const root=new T.Group()

  const wood=new T.ShaderMaterial({uniforms:{...shared,brass:{value:state.base==='Brass'?1:0}},
    vertexShader:worldVertex,fragmentShader:base+(state.base==='Slate'?walnut.replace('mix(wood,metal,brass)','vec3(.196,.228,.254)*(.72+.64*grain)'):walnut),side:T.DoubleSide})
  const shape=new T.Shape()
  shape.moveTo(-.977,.036)
  shape.lineTo(.977,.036)
  shape.lineTo(.977,.578)
  // The cutouts share the radius of the bottle, so it rests in both saddles.
  for (let i=0;i<=52;i++){
    const z=.976*(1-i/26)
    shape.lineTo(z,1.54-Math.sqrt(1.38*1.38-z*z))
  }
  shape.closePath()
  const block=new T.ExtrudeGeometry(shape,{depth:.518,bevelSegments:5,
    bevelSize:.035,bevelThickness:.035}).rotateY(Math.PI*.5).translate(-.259,0,0)
  for(const x of [-2.276,.947]){
    const saddle=new T.Mesh(block,wood)
    saddle.position.x=x
    root.add(saddle)
  }
  return root
}
