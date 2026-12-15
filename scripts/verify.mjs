import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import os from 'node:os'
const [file,output]=process.argv.slice(2)
if(!file||file==='--help'){console.log('node verify.mjs HTML [NEW-SCREENSHOT-DIR]');process.exit(file?0:1)}
const target=path.resolve(file)
if(!fs.statSync(target).isFile())throw Error('Expected a local offline HTML file')
const search=[createRequire(import.meta.url),createRequire(path.resolve('package.json')),createRequire(target)]
let driver
for(const req of search)for(const name of ['playwright','playwright-core']){
  if(!driver){try{driver=req(name)}catch{}}
}
if(!driver)throw Error('Install playwright in your project or run from an existing Playwright workspace.')
const dir=output?path.resolve(output):fs.mkdtempSync(path.join(os.tmpdir(),'terrarium-'))
if(output)fs.mkdirSync(dir)
const options={headless:true,downloadsPath:dir}
if(process.env.TERRARIUM_BROWSER)options.executablePath=process.env.TERRARIUM_BROWSER
let browser
try{browser=await driver.chromium.launch(options)}
catch(e){if(options.executablePath)throw e;browser=await driver.chromium.launch({...options,channel:'chrome'})}
try{
 console.log(dir)
 const p=await browser.newPage({offline:true,hasTouch:true,viewport:{width:1100,height:720}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-750))})
 p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push('External dependency '+r.url())})
 const wait=ms=>p.waitForTimeout(ms)
 const zoom=()=>p.locator('#zoom').inputValue().then(Number)
 const to=async n=>{await p.locator('#zoom').evaluate((el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))},n);await wait(1330)}
 const snap=async label=>{
   await wait(180)
   const bytes=await p.screenshot({path:path.join(dir,label+'.png')})
   const gl=await p.evaluate(()=>document.querySelector('#lagoon').getContext('webgl2').getError())
   assert.deepEqual(errors,[])
   assert.equal(gl,0,label+' WebGL')
   assert.ok(bytes.length>12000,'Check blank output '+label)
   console.log(label,await zoom())
   return bytes
 }
 async function open(src){
   await p.goto(pathToFileURL(src).href)
   await p.locator('#loading').waitFor({state:'detached',timeout:50000})
   await wait(400)
 }
 const drag=async(dx,button='left')=>{
   const r=await p.locator('#lagoon').boundingBox()
   const x=r.x+r.width*.5-dx*.5,y=r.y+r.height*.45
   await p.mouse.move(x,y);await p.mouse.down({button})
   await p.mouse.move(x+dx,y,{steps:11});await p.mouse.up({button});await wait(1210)
 }
 await open(target)
 assert.equal(await p.locator('aside, .lil-gui, [contenteditable=true]').count(),0,'Unexpected authoring interface')
 await p.keyboard.press('r')
 await p.mouse.click(460,200);await p.keyboard.press('Space')
 const home=await snap('01-home')
 await drag(-315)
 const neck=await snap('02-neck')
 assert.ok(!home.equals(neck),'Orbit did not change the view')
 await drag(-373)
 await snap('03-reverse')
 await drag(-352)
 await snap('04-heel')
 await to(20);await snap('05-entry')
 await to(61)
 const inner=await snap('06-inside')
 await drag(174,'right')
 const moved=await snap('07-pan')
 assert.ok(!inner.equals(moved),'Pan did not change the view')
 await p.keyboard.press('v');await wait(1800)
 await snap('08-level')
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>Number(document.querySelector('#zoom').value)===0,null,{timeout:40000})
 await snap('09-return')
 await p.setViewportSize({width:390,height:844})
 await snap('10-portrait')
 await to(61);await p.keyboard.press('v');await wait(1850)
 await snap('11-portrait-level')
 assert.deepEqual(errors,[])
 console.log('Checks passed. Inspect the contact curves and camera continuity in the captures.')
}finally{await browser.close()}
