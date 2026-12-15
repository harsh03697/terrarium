import * as T from 'three'
import { TAU, v } from './Sculpt'

// The horizontal intersection of the water with the curved bottle. The
// broader left end follows the heel and the right tapers towards the neck.
export const span = 23.74, breadth = 12.68
export const miniatureScale = .104, axisHeight = 2.65
export const heelPower = 46, shoulderPower = 9.8
const taper=(x:number)=>x<0?heelPower:shoulderPower
export function shoreZ(x:number) {
  const u=Math.min(1,Math.abs(x)/span)
  return breadth*Math.sqrt(Math.max(0,1-Math.pow(u,taper(x))))
}
export function atRim(a:number) {
  const x=span*Math.cos(a)
  return v(x,0,(Math.sin(a)<0?-1:1)*shoreZ(x))
}
export function normalAt(a:number) {
  const d=atRim(a+.0001).sub(atRim(a-.0001))
  return v(d.z,0,-d.x).normalize()
}

// Sample the sides more densely at both ends. The last row of the top and
// first row of the side share the exact same positions and wave displacement.
const across=272, rows=152
const column=(i:number)=>span*Math.sin(Math.PI*(i/across-.5))
export function waterGeometry(){
  const g=new T.PlaneGeometry(2,2,across,rows)
  const p=g.attributes.position
  const margin=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=across;i++){
    const x=column(i), z=shoreZ(x)*(j*2/rows-1)
    p.setXYZ(j*(across+1)+i,x,0,z)
    const fx=Math.abs(x/span), fz=Math.abs(z/breadth), n=taper(x)
    const implicit=1-fx**n-fz*fz
    const grad=Math.hypot(n*fx**(n-1)/span,2*fz/breadth)
    margin.push(Math.min(8,Math.max(0,implicit/Math.max(.01,grad))))
  }
  g.setAttribute('shore',new T.Float32BufferAttribute(margin,1))
  return g
}

export function sideGeometry(){
  const g=new T.PlaneGeometry(2,2,across*2,12)
  const p=g.attributes.position
  for(let j=0;j<=12;j++) for(let i=0;i<=across*2;i++){
    const x=column(Math.min(i,2*across-i)), z=shoreZ(x)*(i<=across?-1:1)
    // Intersect each depth with the wall used by the inner glass shader.
    // A row narrows more at the shoulder than at the nearly vertical heel.
    const depth=9.27*j/12
    const section=1-depth*(depth+2*axisHeight)/(breadth*breadth)
    p.setXYZ(j*(across*2+1)+i,x*section**(1/taper(x)),-depth,z*Math.sqrt(section))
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
