// One square of artwork spans two vertical LEDs on the installed tree.
export const colors = {
  '.':0, k:0x07041b, n:0x162056, b:0x2555f9, j:0x169bff, i:0x77eaff, w:0xfff8e3,
  v:0x922dff, l:0xd788ff, m:0x00ffd0, t:0x008680, g:0x00df51, h:0x00833a,
  u:0xa5fc20, y:0xffdc24, a:0xff8d13, o:0xfa5107, r:0xff0735, d:0xaa092e,
  p:0xff669c, f:0xff20ae, s:0xffb678, c:0xb84613, e:0x772411, z:0xa8b5df,
}
export const art = new Uint8Array(300)
export const palette = Object.values(colors)
const keys = Object.keys(colors)
export const round = Math.round
export const sin = t => Math.sin(t*Math.PI/12)
export const cos = t => sin(t+6)
export const arc = t => 4*t*(1-t)
export const wave = (t,n=1) => round(n*sin(t))
export const bounce = (t,n=2) => round(Math.abs(sin(t))*n)
export function dot(x,y,c='w'){
  x=round(x); y=round(y)
  if (x<0||x>=12||y<0||y>=25) return
  const v=keys.indexOf(c)
  if(v===-1) throw Error('Unknown ink '+c)
  art[x+y*12]=v
}
export function box(x,y,w,h,c){
  for(let j=0;j<round(h);j++) for(let i=0;i<round(w);i++) dot(x+i,y+j,c)
}
export function line(x,y,X,Y,c){
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))))
  for(let j=0;j<=steps;j++) dot(x+(X-x)*j/steps,y+(Y-y)*j/steps,c)
}
export function stamp(x,y,shape,ink={},flip=false){
  const rows=shape.split('/')
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++){
      const key=row[flip?row.length-i-1:i]
      if(key!=='.')dot(x+i,y+j,ink[key]??key)
    }
  })
}
export function spark(x,y,r=1,c='y'){
  line(x-r,y,x+r,y,c);line(x,y-r,x,y+r,c);dot(x,y)
}
export function snow(t,c='i',count=10){
  for(let i=0;i<count;i++) dot((i*7+wave(t+3*i)+12)%12,(i*11+t*25/24)%25,i%3?c:'w')
}
export function burst(t,x,y,c='y',radius=6){
  if(t<0||t>8) return
  for(let a=0;a<24;a+=3){
    const r=radius*Math.sqrt(t/8)
    dot(x+r*cos(a),y+1.4*r*sin(a)+t*.3,t%3?'w':c)
    dot(x+(r-1)*cos(a),y+(r-1)*1.4*sin(a)+t*.3,c)
  }
}
export function heart(x,y,c='r'){
  stamp(x,y,'.pp.pp./prrrrrp/prrrrrp/.rrrrr./..rrr../...r...',{r:c})
}
export function gift(x,y,c='r',ribbon='y'){
  stamp(x,y,'.yy.yy./..yyy../rrryrrr/pppyppp/.rryrr./.rryrr./.rryrr./.rryrr.',{r:c,p:'w',y:ribbon})
}
export function ground(h=3,c='i'){
  box(0,25-h,12,h,c);box(0,25-h,12,1,'w')
  for(const x of [1,2,6,10])dot(x,24-h)
}
export function tree(x,y,size=7,ink='g'){
  box(x-1,y+size,3,2,'c')
  for(let j=0;j<size;j++){
    const r=Math.floor(j*.42)+1
    box(x-r,y+j,2*r+1,1,j%3===2?'h':ink)
    if(j%2)dot(x+(j%4-2)*(r-1),y+j,'r')
  }
  spark(x,y-1,1)
}
export function candy(x,y,c='r',d='w'){
  stamp(x,y,'..rrw./.rwwrr/rw..rw/wr..wr/....rw/....wr/....rw/....wr/....rw/....wr/....rw',{r:c,w:d})
}
export function flake(x,y,c='i'){
  stamp(x-3,y-3,'i..i..i/.iwiwi./.wiiiw./iiiwiii/.wiiiw./.iwiwi./i..i..i',{i:c})
}
export function star(x,y,c='y'){
  stamp(x,y,'...y.../..yyy../yyyyyyy/.ykyky./.yyyyy./.yy.yy./.y...y.',{y:c})
}
export const faces = {
  elf:'.....y../....gg../...gggg./..ggggg./.rrrrrr./.acccca./ssksskss/.spssps./..skks..',
  girl:'...ww.../..prrr../.prrrrr./wwwwwwww/ceassaec/cskssksc/cspsspsc/ccskkscc',
  santa:'.....ww./...rrrw./..rrrr../.rrrrrr./wwwwwwww/wskssksw/wwprrpww/.wwkkww./..wwww../...ww...',
  deer:'y......y/y.y..y.y/.yy..yy./..a..a../caaaaaac/pacaacap/.akaaka./.asrrsa./..swws..',
  fox:'a......a/apa..apa/aaaaaaaa/aaawwaaa/awkaakwa/.wwaaww./..wkkw../...ww...',
  ginger:'..aaaa../.awwwwa./acccccca/ackcckca/apcwwcpa/.cwkkwc./..aaaa..',
  bear:'ww....ww/wiwwwwiw/wwwwwwww/wwkwwkww/wpwkkwpw/.wwkkww./..wiiw..',
  cat:'v......v/vl....lv/vvvvvvvv/vyvvvvyv/vkvppvkv/lvwwwwvl/.wwkkww./..llll..',
  penguin:'...yy.../..baab../.bbbbbb./bwibbiwb/bwwwwwwb/bwkwwkwb/bwwaawwb/.iwoowi./..iwwi..',
  rabbit:'.ww..ww./.wpwwpw./.wpwwpw./.wwwwww./wwwwwwww/wwkwwkww/wpwppwpw/.wwkkww./..wiiw..',
  snowman:'..vvvv../..vllv../..rrrr../vvvvvvvv/.wwwwww./wwkwwkww/wwwoaaaw/.wkkkkw./..wwww..',
  panda:'nn....nn/nbwwwwbn/wwwwwwww/wnnwwnnw/wknwwnkw/wpwkkwpw/.wwwwww./..wwww..',
  mouse:'pp....pp/pzziizzp/zzzzzzzz/zzkzzkzz/wpwppwpw/.wwkkww./..wwww..',
  pup:'..aaaa../.cawwac./ccawwacc/eckwwkce/ecwkkwce/ecwkkwce/.awppwa./..awwa..',
  owl:'a......a/caaccaac/cwwccwwc/wyywwyyw/wykwwkyw/cwwaawwc/.ccoocc./..aaaa..',
  robot:'...r..../...z..../.iiiiii./izzzzzzi/innnnnni/imnnnnmi/imnnnnmi/.iwwwwi./..bbbb..',
  dragon:'.i....i./.wi..iw./.mmvvmm./gmmmmmmg/twmmmmwt/tkmmmmkt/.miiiim./.itiiti./..mwwm..',
  alien:'m......m/.t....t./..uuuu../.uuuuuu./ukkuukku/unkuuknu/.uuppuu./..uggu..',
  seal:'..zzzz../.iwwwwi./iwwwwwwi/iwkwwkwi/wwpkkpww/izwwwwzi/.iwwwwi./..iiii..',
  lion:'..oooo../.oaaaao./oayyyyao/oaykykyo/oayyyyao/oaawkwao/.oawwwo./..oooo..',
  monkey:'..cccc../.caaaac./ccassacc/pskssksp/.assssa./.sskkss./..sass..',
  frog:'.gg..gg./gwwggwwg/gwkggkwg/gggggggg/gpuuuupg/.gkkkkg./..uuuu..',
  raccoon:'.z....z./.nzzzzn./.zzwwzz./nnwwwwnn/nwknnkwn/zzwkkwzz/.wwwwww./..ziiz..',
  fairy:'...y..../..yyy.../.aaaaaa./assssssa/askssksa/apsppspa/aassssaa/a..ss..a',
  squirrel:'ac....ca/assaassa/aaaccaaa/askacksa/aaskksaa/swwwwwws/.aswwsa./..acca..',
  yeti:'..w.ww../.wwwwiw./wiiiiiiw/winnnniw/wmynnymw/wiwoowiw/.wwkkww./..iwwi..',
  duck:'...yy.../..yyyy../.yyyyyy./yykyykyy/ypyyyypy/.oooooo./..aaaa../...yy...',
  koala:'izz..zzi/zwzzzzwz/zzzzzzzz/izkzzkzi/.zzkkzz./.zpkkpz./..zwwz..',
  moose:'yy....yy/ayyyyyya/.cc..cc./.aaaaaa./.akaaka./.cssssc./ssessess/.ssssss.',
  toy:'..yyyy../..bnnb../..ryyr../.yyyyyy./.ssssss./.skssks./..kkkk../..swws..',
  pandaRed:'aa....aa/awaaaawa/oawwwwao/cwkcckwc/ocwwwwco/.awkkwa./..wwww..',
  bat:'v......v/vv....vv/.vvvvvv./.vyvvyv./.vkvvkv./..wppw../...ll...',
  kitten:'o......o/op....po/aaaaaaaa/aycaacya/akaaaaka/saaaaaas/.wwppww./..wkkw..',
  sloth:'..aaaa../.acccca./cassssac/ceesseec/cksssskc/.assssa./..akka..',
  lamb:'.ww..ww./wwwwwwww/pwwwwwwp/.sswwss./.skssks./..spps../..ssss..',
  walrus:'..aaaa../.aaaaaa./aakaakaa/aaassaaa/ssskksss/.swwwws./..w..w../..w..w..',
  redbird:'...r..../..rrr.../.rrrrrr./rrdrrdrr/rwkrrkwr/.rraarr./..roor..',
  monster:'..l..l../.vvvvvv./vvwwwwvv/vwwnnwwv/vwwnnwwv/.vvvvvv./.wkkkkw./..vppv..',
}
export function head(who,x,y,ink={},flip=false){
  const shape=faces[who]
  if(!shape)throw Error(who)
  stamp(x-4,y,shape,ink,flip)
  return shape.split('/').length
}
// x is the centre line, feet is the bottom row including the shoes.
export function actor(who,x,feet,coat,arms=[1,1],step=0,ink={}){
  const y=feet-7
  for(let i=0;i<2;i++){
    const d=i?1:-1, shoe=x+(i?1:-3)
    const lift=Math.max(0,d*step)
    line(shoe+1,y+4,shoe+1,feet-lift,'n')
    box(shoe,feet-lift,2,1,who==='penguin'?'a':'i')
    const tip=x+(i?4:-5)
    line(x+(i?2:-3),y+1,tip,y+1+arms[i],coat)
    box(tip,y+1+arms[i],1,2,'w')
  }
  box(x-3,y,6,5,coat);box(x-2,y+5,4,1,coat)
  box(x-3,y,6,1,'w');box(x-2,y+1,1,2,'w')
  dot(x,y+2,'y');dot(x,y+4,'y')
  head(who,x,y-faces[who].split('/').length,ink)
}
