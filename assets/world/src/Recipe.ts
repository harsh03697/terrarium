export const forms=['Bottle','Flask','Jar','Globe','Aquarium','Lantern','Cabinet','Trace']
export const worlds=['Lagoon','Pine island','Woodland','Snowfall','Custom']
export const rooms=['Morning','Amber hour','Blue hour','Ink wash']
export const finishes=['Crystal','Sea glass','Amber','Frost']
export const objects=['Rowboat','Cabin','Pines','Wildlife','Lilies','Model','Inner globe']
export const transform=()=>({x:0,y:0,z:0,yaw:0,size:1,tint:'#ffffff',visible:true})
export type Pose=ReturnType<typeof transform>
export function defaults(){
  return {version:1,shape:'Bottle',world:'Lagoon',room:'Morning',finish:'Crystal',
    length:1,width:1,neck:1,shoulder:1,wall:1,fill:.40,glass:'#ffffff',haze:0,shine:1,
    shallow:'#1fa883',deep:'#06425c',clarity:1,glints:.795,wake:1,exposure:1.06,
    light:'#ffecd2',sun:1,ambient:1,speed:1,flight:1,orbit:1,bloom:.26,quality:1,
    books:true,stopper:true,base:'Walnut',dust:true,nested:false,
    outline:[.78,.94,1,1,.99,.98,.97,.94,.73,.41,.28,.28,.32],
    poses:Object.fromEntries(objects.map(k=>[k,transform()])) as Record<string,Pose>,
    model:'',start:'Sill'}
}
export type Recipe=ReturnType<typeof defaults>
export const bounds:Record<string,number[]>={
 length:[.72,1.12],width:[.75,1.19],neck:[.65,1.42],shoulder:[.65,1.3],wall:[.4,2.1],fill:[.29,.49],
 haze:[0,1],shine:[.15,1.65],clarity:[.35,2.5],glints:[.32,.998],wake:[0,2],exposure:[.5,1.8],sun:[.15,2],ambient:[.15,2],speed:[0,3],flight:[.4,2],orbit:[.45,1.7],bloom:[0,.85],quality:[.6,1.25],
 x:[-12,12],y:[-2,5],z:[-8,8],yaw:[-180,180],size:[.2,2.3]
}
const enums:Record<string,string[]>={shape:forms,world:worlds,room:rooms,finish:finishes,base:['Walnut','Brass','Slate'],start:['Sill','Inside','Reveal','Tour']}
export function parseRecipe(raw:unknown):Recipe{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Choose a Terrarium JSON preset.')
  const r=raw as Record<string,unknown>
  if(r.version!==undefined&&r.version!==1)throw Error('Unknown preset version.')
  const copy=(out:Record<string,unknown>,source:Record<string,unknown>)=>{
    for(const [k,d] of Object.entries(out)){
      const val=source[k]
      if(val===undefined||typeof d==='object')continue
      const b=bounds[k]
      if(typeof d!==typeof val|| (typeof val==='number'&&(!Number.isFinite(val)||(b&&(val<b[0]||val>b[1]))))
        || (typeof val==='string'&&((enums[k]&&!enums[k].includes(val))||
        (String(d).startsWith('#')&&!/^#[\da-f]{6}$/i.test(val)))))throw Error('Invalid setting · '+k)
      out[k]=val
    }
  }
  const out=defaults()
  copy(out,r)
  const tint=['#ffffff','#98f3e1','#ffda9a','#e6f5ff'][finishes.indexOf(out.finish)]
  if(r.glass===undefined)out.glass=tint
  if(r.haze===undefined&&out.finish==='Frost')out.haze=.64
  if(r.outline!==undefined){
    if(!Array.isArray(r.outline)||r.outline.length<4||r.outline.length>80||
      !r.outline.every(v=>typeof v==='number'&&v>=.05&&v<=1))throw Error('Outline should have 4–80 radii between 0.05 and 1.')
    out.outline=r.outline.slice()
  }
  if(r.poses&&typeof r.poses==='object'){
    for(const k of objects){
      const p=(r.poses as Record<string,Pose>)[k]
      if(p&&typeof p==='object')copy(out.poses[k],p)
    }
  }
  if(out.model&&(!out.model.startsWith('data:model/gltf-binary;base64,')||out.model.length>34000000))throw Error('Use an embedded GLB under 24 MB.')
  return out
}
export const state=parseRecipe(JSON.parse(document.getElementById('recipe')?.textContent||'{}'))
