import * as T from 'three'
import {state as s} from '../Recipe'

const silhouette=[
  [-3.255,.001],[-3.27,.41],[-3.343,.87],[-3.368,1.02],[-3.37,1.082],
  [-3.361,1.129],[-3.33,1.19],[-3.288,1.246],[-3.234,1.293],[-3.177,1.328],
  [-3.091,1.357],[-2.96,1.374],[-2.74,1.375],[-2.48,1.372],
  [-1.5,1.371],[-.85,1.367],[.23,1.37],[.96,1.369],[1.159,1.367],
  [1.253,1.354],[1.328,1.32],[1.402,1.264],[1.484,1.164],[1.62,.934],
  [1.775,.637],[1.856,.508],[1.928,.424],[2.006,.37],[2.098,.344],
  [2.209,.336],[2.38,.334],[2.66,.334],[2.703,.342],[2.729,.362],[2.756,.364],
  [2.773,.354],[2.79,.34],[2.871,.342],[2.896,.381],[2.92,.4],[2.962,.409],
  [3.09,.409],[3.134,.395],[3.155,.374],[3.16,.316],[3.15,.293],[3.12,.282],[2.98,.277]
]

// Coordinates are in room units here. The model never rotates with the eye.
// Reuse this section function for the contact curve and every submerged ring.
function describe(){
  const name=s.shape, horizontal=name==='Bottle',box=['Aquarium','Lantern','Cabinet'].includes(name)
  const length=s.length,w=s.width
  const base=horizontal?0:.19
  const height=(name==='Globe'?3.79:name==='Jar'?3.96:name==='Flask'?4.65:name==='Trace'?4.58:3.45)*length
  const half=(name==='Aquarium'?2.83:name==='Cabinet'?2.48:name==='Lantern'?1.56:1.88)*w
  const depth=(name==='Cabinet'?.99:1.36)*w
  const axis=1.37*w+.17
  const inset=.042*s.wall
  const radiusScale=(name==='Jar'?1.64:1.88)*w
  let profile:number[][]
  if(horizontal)profile=silhouette.map(([x,r])=>[
    (x+(s.shoulder-1)*.73*Math.exp(-((x-1.54)**2)/.42))*length,
    r*w*(1+(s.neck-1)*T.MathUtils.smoothstep(x,1.41,2.12))])
  else{
    const a=s.shoulder,b=s.neck
    const guides=name==='Globe'?Array.from({length:89},(_,i)=>{
      const t=(i/88)*2.71
      return [(Math.cos(2.71-t)-Math.cos(2.71))/(1-Math.cos(2.71)),Math.max(.003,Math.sin(2.71-t))]
    }):name==='Trace'?s.outline.map((r,i)=>[i/(s.outline.length-1),r]):
      name==='Jar'?[[0,.88],[.014,.955],[.043,.995],[.09,1],[.72,1],[.79+.05*(a-1),.99],[.86,.89],[.89,.826*b],[.92,.818*b],[.94,.88*b],[.98,.879*b],[1,.84*b]]:
      [[0,.50],[.018,.626],[.062,.796],[.14,.93],[.24,.994],[.34,.997],[.445,.934],[.55,.77],[.64+.085*(a-1),.503],[.706,.288*b],[.75,.241*b],[.907,.236*b],[.925,.282*b],[.982,.284*b],[1,.25*b]]
    profile=guides.map(([t,r])=>[base+t*height,r*radiusScale])
    profile.unshift([base,.001])
    profile.push([height+base,.001])
  }
  function radius(u:number){
    if(u<profile[0][0]||u>profile.at(-1)![0])return 0
    for(let j=1;j<profile.length;j++){
      const [x,r]=profile[j], [l,v]=profile[j-1]
      if(x>=u&&x>l)return v+(u-l)*(r-v)/(x-l)
    }
    return 0
  }
  const level=horizontal?axis+(s.fill-.50)*2.74*w:base+s.fill*height
  function slice(y:number){
    if(horizontal){
      const drop=Math.abs(axis-y)
      let left=-3.218*length+inset*.55,right=1.80*length-inset
      while(left<-.9&&radius(left)-inset<=drop)left+=.009
      while(right>.36&&radius(right)-inset<=drop)right-=.009
      const z=(x:number)=>Math.sqrt(Math.max(0,(radius(x)-inset)**2-drop**2))*
        Math.sqrt(Math.max(0,Math.min(1,(x-left)/.102,(right-x)/.238)))
      return {left,right,z}
    }
    const r=Math.max(.035,(box?half:radius(y))-inset)
    const z=(x:number)=>(box?depth-inset:r)*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(x)/r,box?32:2)))
    return {left:-r,right:r,z}
  }
  const surface=slice(level)
  const center=new T.Vector3((surface.left+surface.right)/2,level,0)
  const span=(surface.right-surface.left)/2,breadth=surface.z(center.x)
  const scale=Math.min(span/18.5,breadth/12.68)
  const width=horizontal?6.83*length:2*(box?half:Math.max(...profile.map(p=>p[1])))
  const tall=horizontal?axis+1.37*w:base+height
  const maxDepth=horizontal?Math.min(.94*(level-.17-inset),scale*11.4):Math.min(level-base-.025,scale*30)
  return {horizontal,box,name,base,height,axis,level,center,width,half,depth,profile,inset,radius,slice,surface,
    scale,span:span/scale,breadth:breadth/scale,tall,maxDepth,length,w,
    mouth:horizontal?.284*w*s.neck:profile[profile.length-2][1],
    seal:s.stopper&&!box&&name!=='Globe'}
}
export const form=describe()
