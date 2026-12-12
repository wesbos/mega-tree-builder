import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { GifWriter, GifReader } from 'omggif'
import { zipSync } from 'fflate'
import { installedTree } from '../../src/model.js'
import { frameLayout } from '../../src/frame/layout.js'
import { selection as scenes, groups } from './seasonal.js'
import { palette } from './pixels.js'
import { pose, rgbFrame } from './render.js'

const out=new URL('../../dist-gifs/holiday-picks/',import.meta.url)
await mkdir(out,{recursive:true})
const cards=[], files={}, unique=new Set()
assert.equal(scenes.length,30)

for(const [n,scene] of scenes.entries()){
  const id=n+1, file='try-'+String(id).padStart(3,'0')
  const frames=Array.from({length:24},(_,i)=>Buffer.from(pose(id,i)))
  const poses=new Set(frames.map(f=>f.subarray(0,300).toString('hex')))
  const cues=new Set(frames.map(f=>f.subarray(300,340).toString('hex')))
  assert.ok(poses.size>=8 && cues.size>=4,scene.name+' '+poses.size+' poses, '+cues.size+' star cues')
  const strip=Buffer.concat(frames).toString('base64')
  unique.add([...poses].sort().join(''))
  const colors=[...new Set(frames.flatMap(f=>[...f.subarray(0,300)]))].map(i=>palette[i])
  while(colors.length&(colors.length-1)) colors.push(0)
  const scratch=Buffer.alloc(100000)
  const gif=new GifWriter(scratch,24,50,{loop:0,palette:colors})
  const actual=frames.map(f=>Buffer.from(rgbFrame(f)))
  const list=[]
  for(const frame of actual){
    assert.equal(frame.length,3720)
    const tree=frame.subarray(0,3600)
    if(list.at(-1)?.tree.equals(tree))list.at(-1).delay+=scene.delay
    else list.push({tree,delay:scene.delay})
  }
  for(const {tree,delay} of list){
    const data=Uint8Array.from({length:1200},(_,i)=>colors.indexOf(tree.readUIntBE(3*i,3)))
    gif.addFrame(0,0,24,50,data,{delay})
  }
  const bytes=scratch.subarray(0,gif.end())
  const check=new GifReader(bytes)
  const rgba=Buffer.alloc(4800)
  assert.equal(check.loopCount(),0)
  for(const [k,{tree,delay}] of list.entries()){
    check.decodeAndBlitFrameRGBA(k,rgba)
    assert.equal(check.frameInfo(k).delay,delay)
    for(let j=0;j<1200;j++)assert.equal(rgba.readUIntBE(j*4,3),tree.readUIntBE(j*3,3))
  }
  files[file+'.gif']=bytes
  files[file+'.star.json']=Buffer.from(JSON.stringify({intervalMs:scene.delay*10,frames:actual.map(f=>f.subarray(3600).toString('hex'))}))
  cards.push({id,file,name:scene.name,group:groups[Math.floor(n/10)],delay:scene.delay*10,bytes:bytes.length,peak:scene.peak,strip})
}
assert.equal(unique.size,30)
const manifest=cards.map(({strip,...spec})=>spec)
files['manifest.json']=Buffer.from(JSON.stringify(manifest,null,2))
files['README.txt']=Buffer.from('Each 24 x 50 GIF uses the installed +10 tree offset. The matching star.json contains 24 synchronized frames of 40 RGB triplets in hex, starting at the top point. Both tracks start together and loop after 24 intervals. The GIF alone drives only the tree. Playback of the exact star cues requires a synchronized sender. Candidate numbers are not preset numbers.\n')
const lights=frameLayout(installedTree).star.lights
const payload={cards,groups,lights,palette:palette.map(c=>'#'+c.toString(16).padStart(6,'0'))}
const template=await readFile(new URL('gallery.html',import.meta.url),'utf8')
const html=template.replace('/*ANIMATIONS*/',()=>JSON.stringify(payload))
await writeFile(new URL('index.html',out),html)
await writeFile(new URL('manifest.json',out),files['manifest.json'])
files['index.html']=Buffer.from(html)
await writeFile(new URL('seasonal-30.zip',out),zipSync(files))
console.log('Verified '+unique.size+' distinct animations, '+cards.length*24+' star frames and '+Object.keys(files).filter(k=>k.endsWith('.gif')).length+' decoded GIFs.')
