import {dot, box, line, stamp, head, actor, spark, flake, gift, star, burst, snow, tree, ground, sin, cos, wave, bounce, round, arc} from './pixels.js'
import {scenes} from './scenes.js'

// Public selection numbers 01–30 are independent of the sketch IDs.
export const groups=['Christmas','Snow day','New Year']
export const selection=[]
function pick(source,name){
  const scene=scenes[source-1]
  selection.push({...scene,source,name:name||scene.name})
}
function add(name,light,peak,draw,delay=13){
  const source=101+selection.length
  selection.push({source,name,light,peak,draw,delay,wrap:true})
}
function town(t,y){
  const roofs=[2,2,3,3,3,1,2,4,4,1,2,2]
  for(let x=0;x<12;x++){
    const h=2*roofs[x]
    box(x,y-h,1,h,'n')
    for(let j=0;j<h-1;j+=2)dot(x,y-j-1,(x*7+j+Math.floor(t/4))%5===0?'y':'b')
    dot(x,y-h,'i')
  }
}
function shell(k,x,y,c,r=6){
  if(k<0||k>15)return
  if(k<6){
    const h=round(24-(24-y)*(1-(1-k/6)**2))
    box(x,h,1,4,c);dot(x,h)
  }else{
    const dt=(k-6)/9
    for(let i=0;i<12;i++){
      const length=(1-(1-dt)**3)*r*(i%2?.68:1)
      const dx=length*cos(2*i),dy=length*sin(2*i)*1.3
      if(k>12 && (i+k)%2)continue
      line(x+dx*.75,y+dy*.75+dt*dt*5,x+dx,y+dy+dt*dt*5,c)
      if(k<11||i%3===0)dot(x+dx,y+dy+dt*dt*5,'w')
    }
  }
}

pick(1)
pick(2)
pick(3)
add('Candy Cane Cascade','r',12,t=>{
  for(let y=0;y<25;y++)for(let x=0;x<12;x++){
    const pos=(x+2*y-t+36)%12
    dot(x,y,'rrrdwwghwwdr'[pos])
  }
  for(let j=0;j<3;j++)spark((t+j*4)%12,3+j*8+wave(t+8*j),1,'y')
},16)
pick(91,'Elf Catches a Star')
pick(34,'Carols in the Snow')
add('Tangled Tinsel','g',10,t=>{
  for(let y=0;y<25;y++)for(let x=0;x<12;x++){
    const v=y-2*cos(2*x+y*.1)
    const band=Math.floor((v+30)/5)
    const u=(v+30)%5
    if(u<1)dot(x,y,'g')
    if(u>=1&&u<3&&x%2===0)dot(x,y,'rymjpf'[(x/2+band+Math.floor(t/2))%6])
  }
  spark(t%12,round(2+20*t/24),1,'y')
})
pick(23,'Chimney Tumble')
pick(92,'Light the Tree')
add('Presents from Above','y',6,t=>{
  for(let j=0;j<3;j++){
    const k=(t+8*j)%24
    const y=round(-8+34*(k/24)**1.5)
    gift([0,5,2][j],y,'grv'[j],'ywm'[j])
    if(k>17)spark(j*4+1,21,1,'y')
  }
  ground(2)
})

pick(13,'Some Assembly Required')
pick(11)
add('Crystal Snowfall','i',5,t=>{
  snow(t,'j',13)
  for(let i=0;i<3;i++){
    const k=(t+i*8)%24
    flake(6+wave(k*2,3),round(32*k/24)-4,'iml'[i])
  }
},16)
pick(14)
pick(19)
add('Shake the Snow Globe','m',9,t=>{
  const shift=t<8?wave(t*6):0
  for(let i=0;i<96;i++)dot(5.5+5.3*sin(i/4)+shift,11+9*cos(i/4),'i')
  tree(6+shift,9,7)
  for(let j=0;j<19;j++){
    const x=(j*7+wave(t*2+j,2)+11)%9
    const y=(j*3+t*2)%17
    if(((x-4)/5)**2+((y-8)/9)**2<1)dot(2+shift+x,3+y)
  }
  box(3+shift,18,6,1,'w');box(2+shift,20,8,2,'a');box(1+shift,22,10,2,'r')
  spark(3+shift,7,1,'w')
})
pick(28,'Reindeer in the Snow')
add('Winter Aurora','m',8,t=>{
  for(let y=0;y<25;y++)for(let x=0;x<12;x++){
    const k=round(4+4*sin(t+x*2)+2*cos(x*4-t*2))
    const i=y-k
    dot(x,y,'vljbmtggtm'[i]||'n')
  }
  for(let j=0;j<6;j++)dot(j*2,(j*5+t)%16,'w')
  for(let x=0;x<12;x++){
    const d=Math.abs(x-5)
    box(x,14+d,1,12,'b');box(x,14+d,1,2,'w')
    box(x,22-d,1,9,'j');dot(x,22-d,'i')
  }
},17)
add('Snowed In','y',10,t=>{
  stamp(0,10,'........dd../.....w..dd../....www.dd../...wwwwwdd../..wwwrwww.../.wwwrrrwww../wwwrrrrrwww./.cccyyyccc../.cyyrrryyc../.cyyrwryyc../.cccrrrccc..')
  for(let j=0;j<4;j++){
    const q=(t+j*6)%24
    dot(8+wave(q*2),9-q/2,'z')
  }
  snow(t,'i',16)
  ground(3+bounce(t,2))
  spark(3,4,1+bounce(t,1),'y')
})
add('Frost Front','i',12,t=>{
  snow(t,'w',12)
  for(let x=0;x<12;x++){
    const len=round((.5-.5*cos(t))*(11+8*cos(x*6)))
    box(x,0,1,len+2,'j')
    if(len)box(x,0,1,len,'i')
    dot(x,len+2)
    const drop=round(len+3+((t*2+x*5)%24))
    dot(x,drop,'i')
    box(x,24-round((.5+.5*cos(t))*(6+3*sin(2*x))),1,12,'w')
  }
})

pick(100,'Three, Two, One!')
add('Midnight Fireworks','p',7,t=>{
  shell(t,5,6,'p',6)
  shell((t+12)%24,7,12,'m',5)
  shell((t+6)%24,2,8,'y',4)
  town(t,25)
},15)
add('The Ball Drop','y',17,t=>{
  box(5,0,2,23,'z')
  town(t,25)
  const y=round(1+13*Math.min(1,t/16))
  stamp(2,y,'..iiii../.iwwbwi./iwwbwwbi/iwbwwbwi/ibwwbwwi/.iwbwwi./..iiii..',{b:'jvpy'[t%4]})
  if(t>15){burst(t-16,6,14,'y');burst(t-16,6,4,'p')}
},16)
add('Stroke of Twelve','y',16,t=>{
  const offset=Math.min(0,t-16)
  for(let k=0;k<72;k++)dot(5.5+5.4*cos(k/3),10+6*sin(k/3),k%6?'a':'w')
  for(let i=0;i<12;i++)dot(5.5+4.4*cos(2*i),10+5*sin(2*i),'y')
  line(5,10,5,6,'m')
  line(6,10,6+4*sin(offset),10-5*cos(offset),'w')
  dot(6,10,'r')
  const x=5+wave(t*2,3)
  line(6,16,x,21,'s')
  box(x,21,2,2,'y')
  if(t>=16)burst(t-16,6,7,'y')
},18)
add('Sparkling Toast','y',11,t=>{
  const gap=round(1.5*(1+cos(t)))
  for(const d of [-1,1]){
    const x=d<0?4-gap:7+gap
    stamp(x-1,8+gap,'www/w.w/wyw/wyw/waw/.w./.w./.w./.w./www')
    for(let i=0;i<3;i++)dot(x+wave(t*2+i*6),8-((t+3*i)%9),'y')
  }
  if(t>9)burst(t-10,6,7,'y')
},15)
add('Hello 2027','m',15,t=>{
  const digits=['www/..w/www/w../www','www/w.w/w.w/w.w/www','www/..w/www/w../www','www/..w/.w./.w./.w.']
  for(let i=0;i<4;i++){
    const y=2+12*Math.floor(i/2)+Math.max(0,4+2*i-t)*4-Math.max(0,t-20)*7
    digits[i].split('/').forEach((r,k)=>[...r].forEach((v,j)=>{
      if(v==='w')box(1+6*(i%2)+j,y+2*k,1,2,'iypr'[i])
    }))
  }
  for(let k=0;k<10;k++)dot(k%2?0:11,(k*9+t)%25,'rgyim'[k%5])
  if(t>=10)for(let x=2;x<11;x+=2)dot(x,0,'pgymj'[(x/2+t)%5])
},17)
add('Confetti Cannons','p',6,t=>{
  for(const d of [-1,1]){
    const x=d<0?0:8
    stamp(x,18,'..yy/.yyr/.rrr/rry./yy../r...',{},d>0)
    for(let i=0;i<18;i++){
      const k=(t-i%6+24)%24/24
      const dx=round(k*(5+i%7))
      const y=round(18-(11+i%9)*arc(k)+k*5)
      box((d<0?2:9)-dx*d,y,1,1+i%2,'rypimv'[i%6])
    }
  }
})
add('Party Penguin','p',8,t=>{
  const y=24-bounce(t,3)
  actor('penguin',6,y,'v',[wave(t*3,2),-wave(t*3,2)],wave(t*3,2))
  stamp(3,y-20,'..yy../..pp../.pvvp./.vvvv./pvvvvp/pppppp')
  for(const d of [-1,1])spark(5.5+4.5*d,y-11+wave(t*3,3)*d,1,'y')
  for(let j=0;j<7;j++)dot(j*5%12,(t+j*7)%24,'yirp'[j%4])
})
add('City Lights','v',13,t=>{
  for(let i=0;i<4;i++){
    const x=i*3, h=7+bounce(t+i*5,10)
    box(x,25-h,3,h,'bnvj'[i])
    for(let k=2;k<h;k+=2)for(const j of [0,2])dot(x+j,25-h+k,(k+i+t)%4?'y':'w')
    dot(x+1,24-h,'r')
  }
  for(let j=0;j<3;j++)spark((t+4*j)%12,1+2*j,1,'i')
},16)
add('Grand Finale','y',18,t=>{
  shell((t+4)%24,2,12,'r',5)
  shell((t+18)%24,9,9,'j',5)
  shell((t+12)%24,5,5,'y',6)
  if(t>=15)star(2,15-bounce(t,4),'y')
  for(let j=0;j<12;j++)box(j,25-bounce(t*2+j,5),1,6,'pgmi'[(j+t)%4])
},14)
