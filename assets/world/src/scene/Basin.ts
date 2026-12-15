import * as T from 'three'
import { TAU, v } from './Sculpt'

import {form} from './Form'
export function shoreZ(x:number) {
  return form.surface.z(form.center.x+x*form.scale)/form.scale
}
export function atRim(a:number) {
  const x=form.span*Math.cos(a)
  return v(x,0,(Math.sin(a)<0?-1:1)*shoreZ(x))
}
export function normalAt(a:number) {
  const d=atRim(a+.0001).sub(atRim(a-.0001))
  return v(d.z,0,-d.x).normalize()
}

// Sample the sides more densely at both ends. The last row of the top and
// first row of the side share the exact same positions and wave displacement.
const across=272, rows=152
const column=(i:number)=>form.span*Math.sin(Math.PI*(i/across-.5))
export function waterGeometry(){
  const g=new T.PlaneGeometry(2,2,across,rows)
  const p=g.attributes.position
  const extents=Array.from({length:across+1},(_,i)=>{
    const x=column(i)
    return {x,edge:shoreZ(x),slope:(shoreZ(x+.025)-shoreZ(x-.025))/.05}
  })
  const margin=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=across;i++){
    const {x,edge,slope}=extents[i],z=edge*(j*2/rows-1)
    p.setXYZ(j*(across+1)+i,x,0,z)
    margin.push(Math.max(0,Math.min(8,(edge-Math.abs(z))/Math.hypot(1,slope))))
  }
  g.setAttribute('shore',new T.Float32BufferAttribute(margin,1))
  return g
}

export function sideGeometry(){
  const g=new T.PlaneGeometry(2,2,across*2,12)
  const p=g.attributes.position
  for(let j=0;j<=12;j++){
    const depth=form.maxDepth*j/12
    const ring=form.slice(form.level-depth)
    for(let i=0;i<=across*2;i++){
      const u=column(Math.min(i,2*across-i))/form.span
      const x=ring.left+(ring.right-ring.left)*(.5+.5*u)
      const z=ring.z(x)*(i<=across?-1:1)
      p.setXYZ(j*(across*2+1)+i,(x-form.center.x)/form.scale,-depth/form.scale,z/form.scale)
    }
  }
  return g
}

// Equally spaced samples give a continuous ledge at the glass, including
// the rounded ends where the parameter speed changes significantly.
export function perimeter(segments:number) {
  const arc=[0]
  const n=2048
  for(let i=1;i<=n;i++)
    arc.push(arc[i-1]+atRim(TAU*i/n).distanceTo(atRim(TAU*(i-1)/n)))
  let k=1
  return Array.from({length:segments},(_,i)=>{
    const d=arc[n]*i/segments
    while(arc[k]<d)k++
    const a=TAU*(k-1+(d-arc[k-1])/(arc[k]-arc[k-1]))/n
    const p=atRim(a), out=normalAt(a)
    return {p,out,along:v(-out.z,0,out.x),a,d}
  })
}
