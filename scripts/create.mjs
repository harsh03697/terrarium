import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const help='node create.mjs DEST [--recipe FILE.json] [--glb MODEL.glb] | DEST --classic | DEST --azure'
const args=process.argv.slice(2)
if(!args.length||args[0]==='--help'){console.log(help);process.exit(args.length?0:1)}
const dest=path.resolve(args.shift())
const base=fileURLToPath(new URL('../',import.meta.url))
const rel=path.relative(base,dest)
if(!rel||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep)))throw Error('Create the project outside the skill folder.')
if(fs.existsSync(dest))throw Error('Choose a new destination. Already exists: '+dest)
const classic=args.length===1&&args[0]==='--classic'
const azure=args.length===1&&args[0]==='--azure'
const custom=!classic&&!azure
let recipe={},model
if(custom)for(let i=0;i<args.length;i+=2){
  const file=args[i+1]
  if(!file)throw Error(help)
  if(args[i]==='--recipe'){
    recipe=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
    if(!recipe||Array.isArray(recipe)||typeof recipe!=='object')throw Error('Expected a JSON object')
  }else if(args[i]==='--glb'){
    if(fs.statSync(file).size>24*1024*1024)throw Error('Use a GLB of at most 24 MiB.')
    const data=fs.readFileSync(file)
    if(data.length<20||data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==data.length)throw Error('Expected a binary glTF 2 model.')
    model='data:model/gltf-binary;base64,'+data.toString('base64')
  }else throw Error(help)
}
if(model)recipe.model=model
const folder=path.join(base,'assets',classic?'sunshoal-classic':azure?'azure':'world')
const preset=JSON.stringify(recipe).replaceAll('<','\\u003c')
const pattern=/(<script[^>]*id="recipe"[^>]*>)[^<]*(<\/script>)/
const html=fs.readFileSync(path.join(folder,'index.html'),'utf8')
if(custom&&!pattern.test(html))throw Error('Missing recipe block')
fs.mkdirSync(path.dirname(dest),{recursive:true})
fs.mkdirSync(dest)
for(const file of fs.readdirSync(folder)){
  if(['node_modules','dist','.git'].includes(file))continue
  const src=path.join(folder,file),to=path.join(dest,file)
  if(custom&&file==='index.html')fs.writeFileSync(to,html.replace(pattern,(_,a,b)=>a+preset+b))
  else fs.cpSync(src,to,{recursive:true,force:false,errorOnExist:true})
}
console.log(dest)
console.log('Run npm ci and npm run build in this folder to produce dist/index.html.')
