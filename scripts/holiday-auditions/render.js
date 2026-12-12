import { art, colors, palette } from './pixels.js'
import { selection as scenes } from './seasonal.js'
import { liveFrame } from '../../src/wled/output.js'

// First star pixel at the top vertex, four LEDs on each of the ten edges.
// A cue peaks at the key pose, then the light recedes from the tips.
const index = key => palette.indexOf(colors[key])
const white=index('w'), gold=index('y'), ice=index('i')
function topper(number, t) {
  const {source:id,light,peak}=scenes[number-1]
  const base=index(light), accent=base===white?gold:white
  const phase=(24+t-peak)%24
  const out=new Uint8Array(40)
  for(let i=0;i<40;i++){
    const tip=Math.min(i%8,8-i%8)
    const dist=Math.min(i,40-i)
    const offset=(i+40-Math.round(phase*40/24))%40
    let c=base
    if(id===100){
      // Count the three beats with the tree, then send a spark round all five tips.
      c=t<18?[index('r'),index('g'),index('m')][Math.floor(t/6)]:gold
      if(t<18 && tip>t%6)c=index('n')
      if(t>=18&&i%8===t-18)c=white
    } else if([52,54,60,91,92,94,96,98].includes(id)){
      // Energy from the crown climbs both edges of the star.
      const climb=Math.round(20*(1-phase/24))
      c=dist>=climb?base:index('v')
      if(Math.abs(dist-climb)<2)c=white
    } else if(id===90){
      c=dist<=Math.round(20*Math.abs(12-t)/12)?base:index('j')
      if((i+t)%8===0)c=white
    } else if(id>=31&&id<=40){
      const beat=(phase+6)%6
      c=tip<=beat?base:gold
      if(tip===beat)c=accent
    } else if(id<=10){
      const rise=(t-peak+24)%24
      c=rise>16&&dist<2*(rise-16)?index('b'):base
      if(phase<6&&tip<6-phase)c=white
      if(phase>5&&offset<5)c=gold
    } else {
      const style=id%5
      if(style===0)c=offset%20<5?accent:base
      if(style===1)c=(i+2*phase)%8<3?(base===ice?white:ice):base
      if(style===2)c=(i*7+phase)%13<3?accent:base
      if(style===3)c=tip===Math.floor(phase/3)%5?accent:base
      if(style===4)c=(dist+phase)%12<4?(base===gold?white:gold):base
    }
    if(phase===0)c=white
    else if(phase===1&&tip<2)c=accent
    out[i]=c
  }
  return out
}
export function pose(id,t){
  art.fill(0)
  scenes[id-1].draw(t)
  return Uint8Array.from([...art,...topper(id,t),Number(!!scenes[id-1].wrap)])
}

// Logical 24 × 50 matrix, then the separate 40-pixel star. No I/O here.
export function rgbFrame(pixels) {
  const rgb=new Uint8Array(24*50*3)
  // For wraparound patterns the last flag repeats the motif on the rear half.
  for(let y=0;y<50;y++)for(let x=0;x<(pixels[340]?24:12);x++){
    const color=palette[pixels[Math.floor(y/2)*12+x%12]]
    rgb.set([color>>16,color>>8,color],3*(y*24+(x+6)%24))
  }
  const out=liveFrame({w:24,h:50,extra:40},rgb,true,10)
  for(let i=0;i<40;i++){
    const color=palette[pixels[300+i]]
    out.set([color>>16,color>>8,color],3600+3*i)
  }
  return out
}
export function auditionFrame(id,timeMs){
  return rgbFrame(pose(id,Math.floor(timeMs/(scenes[id-1].delay*10))%24))
}
