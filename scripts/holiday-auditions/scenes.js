import {art, palette, dot, box, line, stamp, head, actor, spark, flake, gift, heart, star, burst, snow, tree, ground, candy, sin, cos, wave, bounce, round, arc} from './pixels.js'

export const scenes = []
const add = (name, light, peak, draw, delay=13) => scenes.push({name,light,peak,draw,delay})
const jump = (t, start, span, height) => round(height*arc(Math.max(0,Math.min(1,(t-start)/span))))
const pop = t => [0,0,1,0,2,6,10,13,12,11,11,11,12,12,11,11,11,10,7,3,0,1,0,0][t]
const sway=t=>wave(t*2,2)
const ball=(x,y,c='i')=>stamp(x-1,y-1,'.w./wwi/.i.',{i:c})
function notes(t,c='y'){
  for(const s of [0,12]){
    const k=(t+s)%24
    stamp(s?8:0,10-k,'.cc/.c./cc./cc.',{c})
  }
}
const lid=(y,c='r',r='y')=>stamp(0,y,'...yy..yy.../...ayyyya.../rrrrryyrrrrr/pppppyyppppp',{r:c,y:r,p:'w'})
function tub(y,c,r){
  box(1,y,10,25-y,c);box(1,y,1,25-y,'w');box(5,y,2,25-y,r)
}
function chimney(y){
  box(1,y,10,25-y,'d')
  for(let j=0;j<25-y;j+=3) {
    box(1,y+j,10,1,'s')
    for(let x=1+j%6;x<11;x+=6)box(x,y+j,1,3,'s')
  }
  box(0,y,12,2,'r'); box(0,y,12,1,'w')
}
function mug(c='j'){
  stamp(8,15,'wwi./..iw/...w/...w/..iw/wwi.')
  box(0,14,9,9,c);box(0,14,9,1,'w');box(1,15,7,1,'e')
  box(1,17,1,5,'i');box(1,23,7,1,'w')
  stamp(3,17,'r.r/rrr/.r.')
}
function garland(t,y){
  for(let i=0;i<12;i++){
    const row=y+round(1.5*sin(i*2))
    dot(i,row,'h')
    if(i%2===0)dot(i,row+1,'ryijpm'[(i/2+Math.floor(t/4))%6])
  }
}
function ice(t){
  ground(4,'j')
  for(let i=0;i<3;i++)box((i*8-t+24)%12,22+i,3,1,'i')
}
function bow(y){
  stamp(2,y,'rr....rr/rdr..rdr/.rrrrrr./..r..r..')
}
// 01–10. Surprises
add('Reindeer in a Box','y',7,t=>{
  const h=pop(t)
  if(h>3)burst(t-6,6,3)
  actor('deer',6,31-h,'g',[-2,-2])
  tub(16,'v','y');lid(12-h*.9,'v','y')
  if(h>9){box(1,15,2,2,'s');box(9,15,2,2,'s');dot(5,21-h,t%4<2?'r':'y')}
})
add('Santa Gets Stuck','r',14,t=>{
  snow(t)
  const y=[10,9,8,7,8,10,11,9,7,9,8,9,6,3,0,1,2,2,1,3,6,10,11,10][t]
  box(2,y+8,8,6,'r');box(5,y+9,2,4,'w')
  head('santa',6,y)
  chimney(13)
  if(y<6)for(const x of [1,9])box(x,12,2,2,'w')
  if(t>=14)burst(t-14,6,3,'y',5)
})
add('Kitten in a Stocking','p',8,t=>{
  const h=pop(t)
  head('kitten',5,14-h*.84)
  stamp(1,13,'wwwwwwww../iiiiiiii../.rrrrrr.../.rrwwrr.../.rwwwwr.../.rrwwrr.../.rrrrrrrr./.rrrrrrrww/.wwrrrrrww/.wwrrrrrww/..rrrrrrr.')
  if(h>=10){box(2,12,2,2,'a');box(7,12,2,2,'a');spark(10,3+wave(t*2,2),1,'p')}
})
add('Marshmallow Dip','i',9,t=>{
  const y=15-jump(t,1,17,14)
  for(const x of [2,7])line(x,14,x+wave(t*2),9,'z')
  stamp(1,y,'.wwwww./wwwwwwi/wkwwkwi/wpwwpwi/wwkkwwi/.iiiii.')
  mug('r')
  for(let i=0;i<6;i++)dot(i*2,15-jump(t,14+i%2,8,3+i%4),'s')
})
add('Jack-in-the-Jingle','m',6,t=>{
  const h=[0,0,0,1,5,10,14,13,11,9,8,9,11,13,13,11,9,8,6,4,1,0,0,0][t]
  const x=6+(h>6?wave(t*2):0)
  for(let j=0;j<h;j++)box(4+wave(j*6),17-j,4,1,j%2?'i':'v')
  head('elf',x,16-h,{g:'v',r:'y'})
  tub(16,'t','p');box(0,16,12,2,'m')
  if(h<4)lid(12-h,'g','p')
  if(h>9)spark(10,4,1,'p')
})
add('Hatchling on Ice','v',12,t=>{
  snow(t,'v',7)
  const rise=jump(t,5,16,11)
  head('dragon',6,14-rise)
  stamp(1,14-rise,'...iiii.../..iwwwwi../.iwwviwwi./iwivwiwiwi/wiw.w.w.ww')
  stamp(1,16,'i..i...i.i/wiiwi.iwiw/wwiwwiwwiw/wiwvwwwvww/wwwwvwwwwi/.iwvwwwii./..iiiiii..')
  if(rise>7){spark(1,5);spark(10,6)}
})
add('Polar Bear Plunge','i',10,t=>{
  const h=jump(t,0,19,15)
  head('bear',6,18-h)
  for(const x of [1,10])box(x,18-h*.65,1,6,'w')
  box(0,18,12,7,'b')
  for(let x=0;x<12;x++)box(x,18+wave(2*t+x*4),1,2,'i')
  for(let i=0;i<7;i++)ball(i*2,20-jump((t+i%3)%24,15,8,i%3*3+5))
})
add('Cookie Jar Caper','a',11,t=>{
  const h=pop(t)
  if(h>4)head('mouse',6,14-h*.86)
  stamp(1,14,'iiiiiiiiii/.wiiiiiiw./.wwwwwwww./iwaaawaaaw/iwacawacaw/iwiiwwwiiw/iwaawaaaaw/iwacwaccaw/iwawwaaaaw/.iiiiiiii.')
  if(h>8)stamp(4,10+wave(t*2),'.aa./acaa/aaca/.aa.')
  box(1,13-h,10,2,'r');box(5,12-h,2,1,'y')
})
add('Owl in the Wreath','g',8,t=>{
  bow(1)
  for(let a=0;a<96;a++){
    const x=5.5+4.6*cos(a/4),y=13+8*sin(a/4)
    box(x-.5,y-.5,2,2,a%7?'h':'g')
    if(a%8===0)dot(x,y,(a/8+Math.floor(t/2))%4?'r':'y')
  }
  const h=pop(t)
  head('owl',6,18-h*.74)
  box(2,18,8,4,'h');bow(19)
  if(h>9)for(const x of [3,7])box(x,17,2,1,'a')
},14)
add('Puppy Mail','y',10,t=>{
  const h=pop(t)
  head('pup',6,15-h)
  if(h>7)stamp(3,10+wave(t*2),'wwwwww/wizziw/wwrrww/wwwwww')
  box(4,19,3,6,'c')
  stamp(1,14,'.rrrrrrrr./rddddddddr/rrrrrrrrrr/rwrwrwrwrr/rrrrrrrrrr/.dddddddd.')
  line(10,18,10,18-h*.8,'z');box(9,16-h*.8,3,2,'r')
})

// 11–20. Snow day
add('Bunny Ski Jump','i',12,t=>{
  snow(t);ice(t)
  const y=20-jump(t,5,14,5)
  actor('rabbit',6+wave(t),y,'f',[-1,-2],wave(t*2))
  for(let i=0;i<2;i++)line(1,y+i+1,10,y+i+wave(t*2)+1,'y')
})
add('Penguin Belly Slide','j',9,t=>{
  snow(t);ice(t)
  const x=t<=11?round(t*1.8)-5:round((23-t)*1.8)-5
  const y=11-jump(t%12,1,9,7)
  stamp(x-5,y+3,'abbbbbb../abbwwwbbb/..iwwwib./..bb....b',{},t>=12)
  head('penguin',x+(t<12?3:-3),y-1,{},t>=12)
  box(x-5,y+8,11,1,'r')
  if(y>8)spark(6,19,1)
})
add('Build a Snow Buddy','m',17,t=>{
  const rise=(start)=>round(25*Math.max(0,1-(t-start)/4)**2)
  const melt=jump(t,20,8,11)
  snow(t)
  stamp(1,17-rise(0)+melt,'.iwwwwwwi./iwwwwwwwwi/iwwwkkwwwi/iwwwwwwwwi/.iwwkkwwi./.iwwwwwwi./..iiiiii..')
  stamp(2,10-rise(5)+melt,'.wwwwww./iwwwwwwi/iwwkkwwi/iwwwwwwi/iwwkkwwi/.wwwwww./.iiiiii.')
  head('snowman',6,1-rise(11)+melt)
  if(t>=14){box(2,10+melt,8,2,'r');line(1,14+melt,0,11+melt,'a');line(10,14+melt,11,11+melt,'a')}
  ground(1)
})
add('Fox on a Sled','r',6,t=>{
  snow(t,'i',14)
  const y=20+wave(t,3)
  actor('fox',6,y-2,'b',[-1,0])
  line(0,y-wave(t*2),11,y+wave(t*2),'a')
  box(0,y-1,2,2,'r');box(10,y-1,2,2,'r')
  box(1,y+1,10,1,'s')
  ground(2)
})
add('Yeti Snowball Toss','b',11,t=>{
  snow(t)
  const a=jump(t,3,16,10)
  actor('yeti',6,23,'v',a?[-2,-2]:[1,1])
  const x=2+round(7*Math.min(1,Math.max(0,(t-3)/16)))
  stamp(x-2,11-a,'.iii./iwwwi/wwwww/iwwwi/.iii.')
  ground(1)
})
add('Seal on Thin Ice','i',13,t=>{
  snow(t)
  const lift=jump(t,4,17,6)
  head('seal',6,10-lift)
  stamp(2,17-lift,'.zzwwzz./ziwwwwiz/iiwwwwii/.iiwwii./.i....i.')
  ball(6,7-lift+wave(t*3),'y')
  box(0,22,12,3,'b');box(1,21+wave(t),10,2,'i')
})
add('Skating Twins','p',12,t=>{
  ice(t)
  for(const d of [-1,1]){
    const x=round(3.5+d*3*cos(t)), y=round(10+d*4*sin(t))
    stamp(x,y,'..w../.rrr./wwwww/sksks/.sps./.rrr./rryrr/.rrr./.n.n./.wiwi',{r:d<0?'v':'r'},d>0)
  }
  spark(6,2,bounce(t,2))
})
add('Moose in a Blizzard','w',15,t=>{
  actor('moose',6,23,'r',[-1,-1])
  snow(t*2,'i',25)
  const h=round(2+16*(1-cos(t))/2)
  for(let x=0;x<12;x++)box(x,25-h+wave(x*3+t),1,h+2,'i')
  for(let x=0;x<12;x++)dot(x,25-h+wave(x*3+t))
  burst(t-14,6,6,'i')
})
add('The Great Snow Shovel','g',15,t=>{
  actor('elf',6,22,'g',[1,-1])
  const h=jump(t,9,10,9)
  line(1,16,9,21-h,'a')
  stamp(7,19-h,'jjjji/jiiij/jjjjj/.iii.')
  for(let j=0;j<7;j++)ball(10-j,20-jump(t,11,11,14+j))
  ground(2)
})
add('Panda Snow Angel','l',5,t=>{
  box(0,0,12,25,'j')
  const lift=sway(t)
  for(const d of [-1,1]){
    for(let k=-3;k<=3;k++)line(d<0?3:8,14,d<0?0:11,14+k,'i')
    line(d<0?4:7,17,d<0?2:9,23,'i')
  }
  actor('panda',6,20,'r',[lift,-lift],lift)
  snow(t,'w',7)
})

// 21–30. Santa's route
function sleigh(x,y,flip=false){
  stamp(x,y,'....ww..../...rrw..../..wwww..../..sksw..../..wwwi..../rr.rrr..rr/.rrrrrrrr./..ryyyyr../...y..y.../..yyyyyyyy',{},flip)
}
add('Midnight Sleigh','y',12,t=>{
  const x=round(t*22/24)-10
  snow(t,'z',9)
  stamp(5,1,'..www./.ww.../ww..../ww..../.ww.../..www.')
  for(let i=0;i<4;i++){box(i*3,19+i%3,3,6,'n');dot(i*3+1,21+i%3,'y')}
  sleigh(x,7+wave(t,2))
  for(let j=1;j<6;j++)dot(x-j,16+wave(t-j*2,2),'y')
})
add('Santa Takes a Bow','r',12,t=>{
  const bend=jump(t,5,14,6)
  actor('santa',6,23,'r',[-sway(t),sway(t)])
  if(bend){box(1,5,10,10,'.');head('santa',6,6+bend);box(2,13+bend,8,1,'w')}
  if(bend===6)box(4,10+bend,4,1,'s')
  garland(t,1)
})
add('The Chimney Mix-up','g',8,t=>{
  snow(t)
  const y=3+wave(t*2,3)
  box(2,12,8,7,'r');box(2,13,8,2,'n');box(5,13,2,2,'y')
  for(const d of [-1,1]){
    const x=6+d*2, foot=y+wave(t*3,2)*d
    line(x,14,x+d,foot,'r');line(x-1,14,x-1+d,foot,'r')
    box(x-1+d,foot+2,2,1,'w');box(x-2+d,foot,4,2,'b')
  }
  chimney(16)
})
add('Present Parachute','m',5,t=>{
  const y=t-9, x=1+wave(t)
  stamp(x,y,'...rrrr.../.rrwwwwrr./rrwwrrwwrr/rwwrrrrwwr/rrr.rr.rrr')
  line(x,y+5,4,y+10,'i');line(x+9,y+5,7,y+10,'i')
  gift(3,Math.min(y+9,16),'t')
  if(t>18)burst(t-18,6,15)
  snow(t,'z',6);ground(1)
})
add('Rooftop Rescue','a',16,t=>{
  const y=12-jump(t,5,16,11)
  line(4,0,4,y,'i');line(7,0,7,y,'i')
  head('pup',6,y)
  stamp(2,y+8,'yyyrryyy/ywwwwwwy/.yyyyyy.')
  chimney(17)
  snow(t,'i',6)
})
add('Santa’s Magic Sack','y',9,t=>{
  const h=jump(t,2,16,14)
  if(t>1&&t<17)gift(2+wave(t*2),15-h,'b','p')
  if(t>9)burst(t-9,6,5,'y')
  stamp(1,13,'..rr...rr./...rrrrr../..yyyyyy../..rrrrrr../.rprrrrrr./rprrrrrrrr/rprrrrrrrr/rrrrrrrrrr/rrrrrrrrrd/.rrrrrrdd./..ddddd...')
  bow(14)
})
add('North Pole Express','j',12,t=>{
  snow(t)
  const y=9+wave(t)
  for(let k=0;k<3;k++){
    const i=(t+8*k)%24
    ball(5+wave(i,2),y-i*.6)
  }
  stamp(1,y,'...dddd.../....rr..../.yyyyyyyy./rrwwrrwwrr/rribrribrr/rrwwrrwwrr/rrrddddrrr/rrdywwydrr/rrdywwydrr/rrrddddrrr/..aaaaaa../.brrbbrrb./byyyyyyyyb')
  for(const x of [2,8])dot(x, y+8,t%6<3?'y':'w')
  box(2,22,1,3,'z');box(9,22,1,3,'z');box(1,22+t%3,10,1,'c')
})
add('Reindeer Relay','r',7,t=>{
  const y=22-jump(t%12,0,12,6)
  actor('deer',6,y,'h',[sway(t),-sway(t)],sway(t))
  for(let j=0;j<5;j++)dot(j*3,(t*2+j*5)%24,'i')
  ground(2)
  if(t%12<3){spark(1,20);spark(10,20)}
})
add('Mail for Santa','p',12,t=>{
  actor('santa',6,24,'r',[-2,-2])
  const lift=jump(t,1,19,15)
  stamp(1,16-lift,'wwwwwwwwww/wiwwwwwwiw/wwiwwwwiww/wwwirriwww/wwwwrrwwww/iiiiiiiiii')
  if(lift>12)burst(t-8,6,3,'r',4)
})
add('Five More Minutes','v',16,t=>{
  const awake=t>=14&&t<21
  head('santa',6,awake?3:10)
  if(!awake)box(3,15,6,1,'s')
  if(t<14)stamp(4+wave(t,2),9-t*.7,'iiii/..i./.i../iiii')
  if(awake){spark(1,3);spark(10,5)}
  box(0,17,12,8,'v');box(0,17,12,2,'l')
  for(let x=1;x<12;x+=3)box(x,19,1,6,'b')
  box(0,21,12,1,'p')
})

// 31–40. The band
add('Disco Polar Bear','f',6,t=>{
  const s=sway(t)
  actor('bear',6+wave(t*2),22,'v',[s-1,-s-1],s)
  stamp(4,0,'..z../.zwi./iwijw/wijwi/.iwj.')
  for(let j=0;j<6;j++)box(j*2,23,2,2,'rvyimg'[(j+Math.floor(t/2))%6])
  spark(s<0?10:1,7,1,'p')
})
add('Mouse on the Keys','i',8,t=>{
  const x=6+wave(t,2)
  head('mouse',x,6+wave(t*2))
  notes(t)
  box(0,16,12,7,'w')
  for(const x of [1,3,6,8,10])box(x,16,1,4,'n')
  for(const d of [-1,1]){
    const i=x+d*3
    line(x,14,i,17+wave(t*4)*d,'v')
    box(i-1,16+wave(t*4)*d,2,2,'p');box(i,20,1,3,'y')
  }
})
add('Rockin’ Red Panda','r',9,t=>{
  actor('pandaRed',6,23,'b',[1,-1],sway(t))
  const y=12+sway(t)
  for(let i=0;i<2;i++)line(4,18+i,11,y+i,'a')
  stamp(0,16,'..rrr../.rrwrr./rrwwwnr/rwwknr./rwwnr../.rrr...')
  box(2+wave(t*4),17,2,2,'w')
  notes(t,'m')
})
add('Choir of Three','y',12,t=>{
  snow(t,'i',8)
  notes(t)
  for(let j=0;j<3;j++){
    const x=[0,6,3][j],y=[6,6,14][j]+wave(t*2+8*j)
    stamp(x,y,'.rrrr./wwwwww/assssa/skssks/.spps./.rrrr./rrwwrr/rwwwwr',{r:['g','j','r'][j]})
    if(sin(t*3+8*j)>0)box(x+2,y+4,2,2,'k')
  }
})
add('Fiddle Fox','a',10,t=>{
  actor('fox',6,23-bounce(t),'t',[-1,-1],sway(t))
  stamp(1,13,'.aa...aaa./acccaacccy/.aa..aa.../aaa.......')
  const x=wave(t*3,2)
  line(3+x,10,8+x,19,'w');box(7+x,18,2,2,'s')
  notes(t)
})
add('Puppy Cymbal Crash','y',12,t=>{
  actor('pup',6,23,'r',[1,1])
  const d=round(1+3*Math.abs(sin(t)))
  for(const x of [5-d,5+d])stamp(x,12,'yy/ay/aw/aw/ay/yy')
  if(d===1)burst(t%12,6,13,'y')
  notes(t,'o')
})
add('Snowman Sax Solo','j',5,t=>{
  actor('snowman',6+wave(t),23,'b',[0,1])
  const x=wave(t*2)
  line(5+x,12,3+x,18,'y')
  stamp(2+x,14,'....yyyy/.....aa./.yy..ya./.yw..ya./.yy..ya./..yyyy../...aa...')
  notes(t,'p')
})
add('The Jingle Shake','g',6,t=>{
  actor('lamb',6,23,'g',[sway(t),-sway(t)],sway(t))
  for(const d of [-1,1]){
    const x=d<0?0:9,y=10+wave(t*3,4)*d
    line(x+1,y+3,x+1,16,'s');stamp(x,y,'.y./yyy/ywy/aaa/.y.')
    if(t%4===2)spark(x+1,y-2,1,'r')
  }
})
add('Tap Dancing Toy','r',4,t=>{
  const y=22-bounce(t*2,3)
  actor('toy',6+wave(t),y,'r',[-2,1],wave(t*3,2))
  box(0,23,12,2,'v')
  for(const x of [0,3,6,9])dot(x,23,t%6<3?'y':'w')
  spark(sin(t*3)>0?3:8,22,1,'y')
  garland(t,1)
})
add('DJ Snowball','m',15,t=>{
  const y=5+sway(t)
  head('penguin',6,y)
  box(1,y+4,2,4,'f');box(9,y+4,2,4,'f')
  for(let i=0;i<12;i++)box(i,2-bounce(t*2+i*3),1,bounce(t*2+i*3)+1,'m')
  box(0,15,12,10,'n')
  for(const x of [0,6]){
    stamp(x,17,'.iiii./ibbbbi/ibppbi/ibppbi/ibbbbi/.iiii.')
    dot(x+2.5+2*sin(3*t+x),19.5+2*cos(3*t+x))
    box(x+2+wave(t*3),16,2,2,'i')
  }
})

// 41–50. Kitchen
add('Gingerbread Flip','a',11,t=>{
  const y=15-jump(t,3,16,14)
  const body='..aaa../.accca./.akcka./..app../aacccaa/..cyc../..cwc../..cyc../.ac.ca./.aa.aa.'
  stamp(2,y,y<9?body.split('/').reverse().join('/'):body)
  box(0,20,10,2,'z');line(9,20,11,18,'i')
  for(let i=0;i<4;i++)spark(2+i*2,23,bounce(t*3+i,1),'o')
})
add('Cocoa Whirlpool','m',8,t=>{
  mug('t')
  for(let j=0;j<3;j++){
    const phase=t+8*j
    ball(4+3*cos(phase),9-j*2+5*sin(phase),'p')
  }
  line(4+wave(t*2,3),15,9+wave(t*2,2),2,'y')
  box(7+wave(t*2,2),2,4,3,'a')
})
add('Candy Cane Waltz','r',12,t=>{
  const x=wave(t,3)
  candy(3+x,6+wave(t*2,4))
  stamp(3-x,8-wave(t*2,4),'..ggw./.gwwgg/gw..gw/wg..wg/....gw/....wg/....gw/....wg/....gw/....wg/....gw',{},true)
  bow(12)
  if(t>7&&t<16)heart(2,1)
  ground(2)
})
add('The Cookie Thief','p',14,t=>{
  const h=pop(t)
  head('raccoon',6,17-h)
  box(0,17,12,8,'c');box(0,17,12,1,'s')
  for(const x of [1,7])stamp(x,16,'aaa/aca')
  stamp(3,16-h*.48,'.aaa./acaaa/aaaca/.aaa.')
  if(h>6){box(2,12,2,2,'z');box(8,12,2,2,'z')}
})
add('Pudding Wobble','y',4,t=>{
  const y=8-jump(t,1,11,6)-jump(t,14,8,3)
  for(const [i,row] of ['...gg.g...','...ggrrgg.','..wwwwww..','.wwwwwwww.','wwwwcwwwww','cwccckccwc','cckcccckcc','ccccppcccc','cacccccacc','aaaaaaaaaa'].entries())
    stamp(1+wave(t*3+i),y+i,row)
  box(0,19,12,1,'w');box(1,20,10,1,'i');box(5,21,2,2,'i');box(3,23,6,1,'w')
})
add('Pop Pop Popcorn','y',8,t=>{
  for(let i=0;i<6;i++){
    const p=(t+4*i)%24
    stamp(1+round(i*1.4)+wave(p),15-jump(p,0,23,8+i),'.w./wyw/.y.')
  }
  stamp(0,14,'wwwwwwwwwwww/rrrrrrrrrrrr/.rrwwrrwwrr./.rrwwrrwwrr./.rrwwrrwwrr./.rrwwrrwwrr./..rwwrrwwr../..rwwrrwwr../..rwwrrwwr../..wwwwwwww..')
})
add('Peppermint Lick','p',17,t=>{
  head('pup',6,13)
  const y=3+wave(t,3)
  line(6,y+6,7,16,'w')
  stamp(2,y,'..rrww../.rrrwww./wwrrwwrr/wwwrwrrr/rrrwrwww/rrwwrrww/.wwwrrr./..wwrr..',{},t%4<2)
  box(5,19,2,jump(t,11,12,5),'p')
  box(2,21,8,1,'g')
})
add('Frosting Machine','v',13,t=>{
  const h=Math.min(10,Math.max(0,t-3,0),24-t)
  stamp(2,16,'aaaaaaaa/pspspsps/.pspsps./.pspsps./.pspsps./.pspsps./..pppp..')
  for(let j=0;j<h;j++)box(1+Math.floor(j*.4),15-j,10-2*Math.floor(j*.4),1,j%2?'w':'l')
  stamp(4+wave(t*2,2),9-h,'vvvv/vllv/vvvv/.ww./.ww./.ii.')
  if(t>=12)ball(6,Math.min(15-h,t-10),'r')
})
add('Carrot Collector','g',12,t=>{
  const x=6+wave(t,2)
  head('rabbit',x,13)
  for(const i of [0,1,2]){
    const k=(t+i*8)%24
    if(k<17)stamp(4+wave(t,2),k-3,'g.g/.g./aoa/ooo/.o./.o.')
  }
  ground(3)
})
add('Pancake Tower','a',17,t=>{
  box(0,22,12,1,'w');box(1,23,10,1,'i')
  for(let i=0;i<6;i++){
    const y=Math.min(19-i*3,(t-i*3)*4-4)+Math.max(0,t-20)*6
    const x=1+wave(t+i)
    box(x,y,10,3,'c');box(x,y,10,2,'s');box(x+1,y,8,1,'a')
    if(i===5)box(x+3,y-2,4,2,'y')
  }
  if(t>14)spark(9,3,bounce(t))
})

// 51–60. Flight school
function wings(t,y,c='i',d='w'){
  for(const side of [-1,1]){
    const x=side<0?4:7
    for(let k=0;k<5;k++){
      const tip=y+round(k*sin(t*3)*1.6)
      line(x+side*k,tip,x+side*k,tip+5-k,c)
      dot(x+side*k,tip,d)
    }
  }
}
function comet(t,c='i'){
  for(let j=0;j<12;j++)box(j,(t*2+j*7)%25,1,2,j%3?'n':c)
}
add('Angel Takes Off','y',12,t=>{
  const y=23-jump(t,1,21,5)
  wings(t,y-10)
  actor('fairy',6,y,'i',[-1,-1])
  box(3,y-17,6,1,'y');dot(2,y-16,'y');dot(9,y-16,'y')
  if(t>11)burst(t-12,6,y-16,'y')
})
add('Rocket to the Star','o',16,t=>{
  comet(t,'v')
  const y=t<9?10+wave(t*4):t<18?10-(t-9)*3:10+(t-24)*5
  const x=2+wave(t)
  stamp(x,y,'...rr.../..rrrr../..iwwi../.iwjjwi./.ijbbji./.iwjjwi./.iwwwwi./.iwwwwi./riiiiiir/r.rrrr.r')
  for(let i=0;i<4;i++)box(x+i+2,y+10,1,3+bounce(t*3+i,3),i===1||i===2?'y':'o')
  burst(t-15,6,3,'m',7)
})
add('Sugarplum Fairy','l',6,t=>{
  const y=21+sway(t)
  wings(t,y-12,'v','p')
  actor('fairy',6,y,'f',[2,-3],wave(t*2))
  line(10,y-8,10,y-17,'y')
  spark(10,y-17,1,'m')
  for(let j=0;j<8;j++)dot(10-j,24-((t*2+j*2)%20),'l')
})
add('Dragon Fireworks','g',10,t=>{
  wings(t,17,'v','m')
  head('dragon',6,10+wave(t))
  stamp(3,19+wave(t),'miiiim/tmyymt/mtwwtm/mm..mm')
  const k=t%12
  if(k<6)line(6,14-k*2,6,17-k*2,k%2?'a':'y')
  else burst(k-6,6,4,t<12?'r':'m')
})
add('Aurora Balloon','m',6,t=>{
  snow(t,'b')
  const y=wave(t,4)
  stamp(1,y,'...yyyy.../.rryyvvmm./rryyvvmmjj/rryyvvmmjj/rryyvvmmjj/rryyvvmmjj/.rryyvvmm./.rryyvvmm./..ryyvvm../...yaay...')
  for(const x of [2,9])line(x,y+8,x,y+17,'s')
  head('mouse',6,y+11)
  stamp(2,y+16,'yyyyyyyy/accaccac/.caccac./.cccccc.')
})
add('Owl Night Flight','i',18,t=>{
  const y=8+wave(t,5)
  snow(t,'i',8);wings(t,y+7,'c','s');head('owl',6,y)
  stamp(4,y+8,'saas/assa/y..y')
  if(t>15)burst(t-16,6,5,'w',5)
})
add('UFO Gift Pickup','u',13,t=>{
  const h=jump(t,3,19,12)
  if(h>0)for(let j=0;j<13;j++)box(5-Math.floor(j/4),9+j,2+2*Math.floor(j/4),1,j%3===t%3?'g':'h')
  gift(3,17-h,'f','y')
  head('alien',6,1+wave(t))
  box(0,8,12,2,'b');box(1,10,10,1,'i')
  for(let j=0;j<4;j++)dot(j*3+t%3,8,'m')
})
add('Bat in a Scarf','p',12,t=>{
  const y=6+wave(t*2,4)
  wings(t,y+5,'v','l')
  head('bat',6,y)
  box(3,y+7,6,2,'r')
  for(let i=0;i<6;i++)box(6+wave(t*3+i,2),y+9+i,2,1,i%2?'w':'r')
  snow(t,'v',5)
})
add('North Pole Copter','r',12,t=>{
  const y=7+wave(t,4)
  snow(t)
  head('pup',6,y)
  stamp(1,y+8,'rrrrrrrrrr/.rwwwwwwr./..rrrrrr../..r....r../.zzzzzzzz.')
  line(5,y-2,5,y,'z')
  const r=Math.abs(wave(t*4,5))
  box(5-r,y-2,2*r+2,1,'i')
})
add('Jingle Jetpack','j',10,t=>{
  comet(t,'i')
  const y=23-jump(t,0,21,8)
  for(const x of [1,9]){
    box(x,y-7,2,6,'z');box(x,y,2,3+bounce(t*3,4),'o');box(x,y,1,2,'y')
  }
  actor('robot',6,y,'b',[-2,-2],sway(t))
})

// 61–70. Forest friends
add('Squirrel Stash','a',9,t=>{
  for(let j=0;j<3;j++){
    const y=(t+8*j)%24
    stamp(2+wave(t,2)+j*2,y-4,'ccc/aya/.a.')
  }
  head('squirrel',6+wave(t,2),11)
  stamp(0,18,'ccaaaaaaaacc/ceeeeeeeeeec/accccaacccca/accaaaacccaa/cccaacccaaac/cccaccaaaccc')
  ground(2)
})
add('Raccoon Lookout','m',7,t=>{
  snow(t,'i',6)
  head('raccoon',6,20-pop(t))
  for(const y of [17,22])box(0,y,12,2,'c')
  for(let j=0;j<4;j++)box(j*3,16,2,9,'a')
  if(pop(t)>8){box(1,15,2,2,'z');box(9,15,2,2,'z')}
  ground(1)
})
add('The Treetop Robin','r',17,t=>{
  const y=1+jump(t,4,19,9)
  tree(6,14,9)
  wings(t,y+5,'d','r')
  head('redbird',6,y)
  if(t<5)spark(9,3,bounce(t,1))
})
add('Koala Climb','g',16,t=>{
  snow(t,'g')
  box(8,0,3,25,'c');box(9,0,1,25,'a')
  const y=15-round((1-cos(t))*7)
  head('koala',5,y)
  stamp(3,y+8,'ziiizzzz/ziiiz.../ziiiz.../zzzzzzzz')
  box(8,y+7+wave(t*3,2),3,2,'w')
  for(const j of [0,8,16])line(8,j+4,11,j,'h')
})
add('Boots the Pouncer','p',12,t=>{
  const h=jump(t,3,17,7)
  const x=6+wave(t)
  actor('cat',x,23-h,'p',[-3,-3],wave(t*2))
  const bx=5+wave(t*2,4)
  line(5,0,bx,7-h,'y');ball(bx,8-h,'r')
  ground(1)
})
add('Hibernation Alarm','j',14,t=>{
  snow(t)
  const rise=jump(t,8,15,11)
  head('bear',6,16-rise)
  if(rise<3)box(3,18-rise,6,1,'w')
  ground(5)
  stamp(2,3+wave(t*4),'rr....rr/.ryyyyr./.ywwwwy./.ywnwwy./.ywnnwy./.ywwwwy./..yyyy..')
  for(const x of [0,11])if(t%4===0)line(x,1,x,4,'y')
})
add('Hanging Sloth','m',5,t=>{
  const x=6+wave(t,2)
  garland(t,3)
  for(const d of [-1,1]){
    const top=6+d*4
    line(top,3,x+d*2,14,'a')
    line(top-1,4,x+d*2-1,14,'c')
    box(top-1,2,2,2,'s')
  }
  head('sloth',x,9+wave(t*2,3))
  stamp(x-3,16+wave(t*2,3),'acccca/aaaaaa/aa..aa')
})
add('Frog on a Spring','u',10,t=>{
  const h=jump(t,2,16,13)
  for(let i=0;i<h;i++)box(3+wave(i*5,2),19-i,6,1,'i')
  head('frog',6,12-h*.84)
  box(1,20,10,2,'g');box(0,22,12,3,'b')
  if(h>10)spark(10,4,1,'y')
})
add('Mittens the Mole','r',6,t=>{
  snow(t,'i')
  for(let j=0;j<2;j++){
    const h=jump(t,j*12,11,9)
    head('mouse',4+4*j,16-h,{z:'c',i:'a'})
  }
  ground(7)
  for(const x of [1,8])box(x,18,3,1,'n')
  const x=t<12?1:8
  stamp(x,15-jump(t%12,2,8,3),'rr./rrr/rrr/ww.')
})
add('Festive Lion Roar','o',10,t=>{
  const y=6+wave(t,2)
  actor('lion',6,y+15,'h',[-2,0])
  if(t>5&&t<16){
    stamp(4,y+5,'wwww/krrk/kppk/.ww.')
    burst(t-7,6,y+7,'a',7)
  }
  bow(y+9)
})

// 71–80. Toy shop
function belt(t){
  box(0,20,12,4,'n');box(0,20,12,1,'i')
  for(let i=0;i<4;i++)box((t+i*3)%12,21,2,1,'j')
}
add('Robot Assembly','i',14,t=>{
  belt(t)
  const y=19-jump(t,4,20,15)
  stamp(3,13,'jyyyyj/jbwwbj/jbyybj/jbbbbj/jj..jj/bb..bb')
  const x=6+wave(t,2)
  head('robot',x,Math.min(y,11))
  line(5,0,x,y,'z')
  box(x-2,y-1,4,1,'y')
  if(t>12)burst(t-13,6,8,'m')
})
add('Whack-a-Gift','p',9,t=>{
  belt(t)
  const x=2+wave(t,4)
  gift(x,12,'r')
  const y=3+jump(t,4,10,8)
  stamp(1,y,'...yy.../...yy.../bbbbbbbb/iiiiiiii/bbbbbbbb')
  if(t>=9&&t<18)burst(t-9,6,14,'y')
})
add('Spinning Top','l',14,t=>{
  const x=wave(t*3),y=5+wave(t,3)
  stamp(x,y,'.....yy...../.....aa...../....rrrr..../..rrrrrrrr../.yyyyyyyyyy./mmmmmmmmmmmm/vvvvvvvvvvvv/.bbbbbbbbbb./..iiiiiiii../...pppppp.../....rrrr..../.....yy...../.....ww.....')
  for(let j=0;j<5;j++)dot(1+(t*3+j)%10,y+4+j)
  line(2,y+13,9,y+13,'i')
  if(t%6<3)spark(10,y+12,1)
})
add('Teddy Crane','y',10,t=>{
  const x=6+wave(t,2), y=11-jump(t,0,23,10)
  line(6,0,x,y,'i')
  for(const d of [-1,1])line(x,y,x+3*d,y+3,'z')
  head('bear',x,y+3,{w:'a',i:'s'})
  stamp(x-3,y+10,'acccca/aassaa/assssa/aa..aa')
  belt(t)
})
add('Monkey Wind-up','g',9,t=>{
  const y=23-bounce(t*2,4)
  actor('monkey',6,y,'r',[sway(t*2),-sway(t*2)],wave(t*4,2))
  const r=1+bounce(t*3,3)
  box(5,y-17,2,4,'y')
  box(5-r,y-17,r*2+2,2,'a')
  dot(5-r,y-16,'y');dot(6+r,y-16,'y')
})
add('Dancing Blocks','v',16,t=>{
  belt(t)
  for(let j=0;j<3;j++){
    const x=round(3+2*sin(t+j*8)), y=14-6*j-jump((t+8*j)%24,1,12,3)
    stamp(x,y,'cccccc/cwwwwc/cwkkwc/cwppwc/cwwwwc/cccccc',{c:'rmg'[j]})
  }
})
add('Tiny Excavator','a',10,t=>{
  const lift=jump(t,0,20,14)
  line(3,15,9,19-lift,'a');line(2,14,8,18-lift,'y')
  stamp(0,12,'.yyyy../.ybby../.ywwy../.ywwy../yyyyyyy/aaaaaaa/nznznzn/nnnnnnn')
  stamp(7,17-lift,'....a/....a/ayyaa/.aaa.')
  if(t<11)ball(9,17-lift)
  else ball(19-t,3+(t-11)**2/7)
  ground(4)
})
add('Train Tunnel','r',9,t=>{
  stamp(0,3,'...aaaaaa.../..acccccca../.ac......ca./ac........ca')
  for(const x of [0,10])box(x,7,2,17,'c')
  const y=14+wave(t,5)
  stamp(2,y-4,'..dddd../...rr.../yyyyyyyy/rwwrrwwr/rjjrrjjr/rwwrrwwr/rrrrrrrr/..y..y../.nbbbbn.')
  for(let i=0;i<3;i++)ball(6+wave(t+8*i,2),y-4-((t+i*8)%24)/2)
  box(1,23,10,1,'z')
})
add('Tin Soldier Salute','r',8,t=>{
  const y=23-bounce(t,2)
  actor('toy',6,y,'j',[-1,-bounce(t,5)],sway(t))
  const top=16-bounce(t,6)
  line(10,16,10,top,'r');box(8,top,3,1,'w')
  box(3,y-4,6,1,'y')
  garland(t,2)
})
add('Ribbon Wrapper','p',16,t=>{
  belt(t)
  box(1,8,10,12,'v')
  const r=Math.min(t*2,12,2*(24-t))
  box(5,8,2,r,'y')
  const w=Math.min(10,Math.max(0,r*2-12))
  box(1,12,w,2,'y')
  if(t>7&&t<19)bow(4)
  spark(1+w,13,1,'w')
  if(t>12)burst(t-13,6,5,'p')
})

// 81–90. Under the ice
function bubbles(t,count=6){
  for(let i=0;i<count;i++){
    const x=round(5.5+5*sin(i*7+t))
    const y=24-(t+i*7)%24
    if(i%2)stamp(x,y,'.j./j.j/.j.')
    else dot(x,y,'i')
  }
}
function water(t,y){
  box(0,y,12,26-y,'n')
  for(let i=0;i<12;i++)box(i,y+wave(t*2+i*3),1,2,'j')
}
add('Whale Fountain','i',10,t=>{
  const h=jump(t,1,19,12)
  for(let x=0;x<12;x++)dot(x,13-h+round((x-6)**2/7),'i')
  line(6,13,6,13-h,'j')
  stamp(0,12+wave(t), '..jjjjjj..../.jiiiiijj..j/jjjjjjjjj.jj/jwkjjjjjjjjj/jppjjjjjjjj./iwwwwwwwww../.iiiiiiii...')
  water(t,20)
})
add('Snow Globe Diver','m',6,t=>{
  bubbles(t)
  const y=8+wave(t,6)
  stamp(1,y,'..aaaaaa../.ayyyyyya./aybbbbbbya/ayikkikiya/aybbbbbbya/.ayyyyyya./..aaaaaa../.ybbbbbby./.ybiibiby./..bbyybb../..bb..bb..')
  for(const d of [-1,1])box(4+3*d,y+11+wave(t*3)*d,3,1,'y')
})
add('Octopus Orchestra','l',8,t=>{
  const y=6+wave(t*2,3)
  stamp(1,y,'...pppp.../..pllllp../.plvvvvvp./.pvvvvvvp./.vwkvvkwv./.vpvwwvpv./..vvvvvv..')
  for(let j=0;j<6;j++){
    for(let k=0;k<7;k++)dot(1+round(j*1.8)+wave(t*3+j*4+k),y+7+k+wave(t*2+j*2),k===6?'l':'v')
  }
  notes(t,'m')
})
add('Crab Gift Grab','r',13,t=>{
  const y=14+wave(t,3)
  gift(2,1+jump(t,3,19,5),'g')
  stamp(1,y,'..w....w../..k....k../.rrrrrrrr./rppprrrrpr/rrkrrrrkrr/.rrkkkkrr./..rrrrrr..')
  for(const d of [-1,1]){
    const x=d===1?9:0, top=5+wave(t*3,2)*d
    line(x+1,y+3,x+1,top,'r')
    stamp(x,top-1,'r.r/r.r/rrr/.o.')
    for(let k=0;k<3;k++)line(x+1,y+4,x+k,y+7+wave(t*4+k),'o')
  }
})
add('Walrus Balancing Act','y',7,t=>{
  const x=6+wave(t,2)
  head('walrus',x,12)
  stamp(x-4,20,'acccccca/aaassaaa/acaaaaca')
  ball(x,10,'r')
  ball(x+wave(t*2,2),7-jump(t%12,1,10,6),'y')
  water(t,23)
})
add('Seahorse Carousel','p',8,t=>{
  bubbles(t)
  const y=5+wave(t,4)
  stamp(2,y,'..p.p.../.pypy.../ppyyya../pyykyyyy/pyyyyyaa/ppya..../.pyaa.../ppyyya../ppyyya../.pyyya../..pyaa../...aya../.a..ya../.ayaa...',{},t>11)
  if(t%6<3)spark(9,8,1,'p')
})
add('Flying Fish','a',12,t=>{
  const h=jump(t,1,22,17)
  bubbles(t,5)
  const x=1+wave(t)
  stamp(x,18-h,'...oo...../..oaaao..a/.aawkaaoaa/aaaaaaoaaa/.aaaaao.aa/..oroo...a/...o......',{},t<12)
  water(t,18)
  for(let j=0;j<5;j++)dot(j*2,18-jump((t+2)%12,0,8,3+j),'i')
})
add('Lampfish','y',13,t=>{
  bubbles(t)
  const x=5+wave(t,4)
  line(2,11,3,5,'v');line(3,5,x,3,'v')
  spark(x,3,1+bounce(t,1),'y')
  stamp(0,10,'.vpvvvvv..../.vvvvvvvvl../vvwwvvvvvvl./vvwkwvvvvvvv/.vwkwvvvllll/..vvwwwvvl../..vvkkkkvv../..vwwwwvv.../...vvvvv....')
  if(t>8&&t<16)box(3,16,4,2,'p')
})
add('Turtle Taxi','g',11,t=>{
  bubbles(t)
  const y=9+wave(t,5)
  stamp(1,y,'..gggggg../.gtuuttutg/gtuggggutg/gtuggugutg/gttuuuuttg/.gggggggg./..gggggg..')
  for(const x of [0,10])for(const j of [0,6])box(x,y+j+wave(t*3+j,2),2,3,'u')
  stamp(4,y-3,'.uu./ukku/uggu/.gg.')
  stamp(4,y+1,'r..r/rrrr/.rr.')
})
add('Ice Fishing','m',13,t=>{
  const y=2+jump(t,0,23,16)
  line(6,0,6,y,'i')
  stamp(4,y,'..w./w.w./.ww.')
  water(t,17)
  const fy=t<12?19:y+2
  stamp(1,fy,'...aa...a/.aaaaaaaa/aykaaaaaa/.aaaaa..a/...a.....')
  if(t>12&&t<19)burst(t-13,6,18,'i',4)
})

// 91–100. Star magic
add('The Star Catcher','y',2,t=>{
  const y=1+jump(t,1,22,11)
  actor('elf',6,24,'v',[-3,-3])
  star(2+wave(t,2),y)
  if(t>9&&t<15)burst(t-9,6,13,'y')
})
add('Light the Tree','g',18,t=>{
  const h=4+round(Math.min(16,t*1.2,(24-t)*2.5))
  tree(6,24-h,h-2)
  for(let j=0;j<6;j++)dot(5+wave(t*3+j*4,4),23-(t*2+j*5)%h,'rypmij'[j])
  if(t>15)burst(t-15,6,3)
})
add('Candy Comet','p',11,t=>{
  for(let j=13;j>=0;j--){
    const y=(t-j+24)%24
    const x=5.5+4*sin(y*2)
    dot(x,24-y,'rmpy'[j%4])
    if(j===0) spark(x,24-y,2,'p')
  }
  for(let i=0;i<7;i++)dot(i*5%12,i*9%25,'v')
})
add('Snowflake Spell','i',14,t=>{
  const y=20-t
  actor('fairy',6,24,'v',[-3,1])
  line(1,13,2,7+wave(t*2,3),'a')
  spark(2,7+wave(t*2,3))
  flake(6,y,'i')
  burst(t-14,6,4,'i')
})
add('Polar Heartbeat','r',12,t=>{
  for(let i=0;i<3;i++){
    const k=(t+i*8)%24
    heart(2+wave(k,2),22-k,'rfp'[i])
  }
  for(let j=0;j<8;j++)dot(j%2?0:11,3*j+wave(t*3),'p')
})
add('Starlight Elevator','m',12,t=>{
  for(const x of [0,11])box(x,0,1,25,'t')
  const y=14-round((1-cos(t))*7)
  head('robot',6,y)
  box(1,y+9,10,2,'i')
  for(let j=0;j<6;j++)for(const x of [0,11])dot(x,(4*j+t)%24,'y')
})
add('Twinkle Tornado','l',17,t=>{
  for(let j=0;j<6;j++){
    const k=(t+4*j)%24
    const x=5.5+sin(k*3)*(5-k/6)
    spark(x,24-k,1,'rypmiv'[j])
  }
  if(t>13)burst(t-14,5,4,'l')
})
add('A Wizard’s Wish','v',10,t=>{
  head('santa',6,11,{r:'v',w:'i'})
  stamp(3,20,'vvvvvv/lvyvvl/vvyvvv/vvyyvv/vvvvvv')
  const x=wave(t*2,3)
  line(1,22,4+x,9,'a');spark(4+x,9,1,'m')
  star(2,6-jump(t,1,19,6),'y')
  burst(t-10,6,4,'v')
})
add('Starfall Umbrella','j',9,t=>{
  snow(t*2,'i',17)
  const x=wave(t)
  head('rabbit',6+x,10)
  line(6+x,8,6+x,22,'a')
  stamp(x,6+wave(t*2),'....yyyy..../..rryyyyrr../.rryyyyyyrr./rryyyyyyyyrr/r..r..r..r.r')
  for(let j=0;j<3;j++)spark(j*4+1,(t+8*j)%24,1,'y')
})
add('Christmas Countdown','y',18,t=>{
  const digits=['www/..w/www/..w/www','www/..w/www/w../www','.w./ww./.w./.w./www']
  if(t<18){
    const d=Math.floor(t/6),y=5+bounce(t*2,3)
    digits[d].split('/').forEach((r,j)=>[...r].forEach((key,x)=>{
      if(key==='w')box(2+3*x,y+j*3,2,2,'rgm'[d])
    }))
    garland(t,2);garland(t,22)
  } else {
    burst(t-18,6,8,'y',8);burst(t-18,4,19,'r',6)
    star(2,7)
  }
},16)
