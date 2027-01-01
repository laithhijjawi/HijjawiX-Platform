
const $=id=>document.getElementById(id),c=$('game'),g=c.getContext('2d'),N=144,L=N*N,land=new Uint8Array(L),track=new Uint8Array(L),seen=new Uint8Array(L),queue=new Int32Array(L)
const palette=['#49f5da','#ff587e','#ad86ff','#ffb849','#54acff','#b7f45d'],names=['','أنت','VEX','LUNA','ONYX','AXEL','ECHO']
let W,H,z,d,mode='menu',actors=[],me,elapsed,stick,order,particles=[],until=0,ac,sound=true,best=0,choice=0,last=0
try{best=+localStorage.riftBest||0;choice=+localStorage.riftPaint||0;sound=localStorage.riftSound!='0'}catch{}
function save(){try{localStorage.riftBest=best;localStorage.riftPaint=choice;localStorage.riftSound=+sound}catch{}}
function resize(){W=innerWidth;H=innerHeight;d=Math.min(2,devicePixelRatio);c.width=W*d;c.height=H*d;g.setTransform(d,0,0,d,0,0);z=Math.min(W,H)/47}
onresize=resize;resize()

function audio(){try{ac=ac||new AudioContext();ac.resume()}catch{}}
function settings(){musicButton();$('best').innerHTML='أفضل مساحة <b dir="ltr">'+best.toFixed(1)+'%</b>';$('sound').textContent=sound?'صوت ✓':'صوت ×';document.body.style.setProperty('--a',palette[choice]);[...$('colors').children].forEach((e,i)=>e.className=i==choice?'selected':'')}
palette.slice(0,6).forEach((color,i)=>{let e=document.createElement('button');e.style.background=color;e.onclick=()=>{choice=i;settings();save()};$('colors').append(e)})
$('sound').onclick=()=>{audio();sound=!sound;settings();tone(500);save()};settings()
function msg(s,t=1.3){$('notice').textContent=s;until=elapsed+t}
function cell(x,y){return Math.floor(x)+N*Math.floor(y)}
function base(a,x,y){a.x=x+.5;a.y=y+.5;for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)if(i*i+j*j<=40)land[cell(x+i,y+j)]=a.id}

const map=document.createElement('canvas');map.width=map.height=N;const m=map.getContext('2d')
function line(points,color,w){g.strokeStyle=color;g.lineWidth=w;g.beginPath();for(let p of points)g.lineTo(...p);g.stroke()}
function poly(p,color){g.beginPath();for(let q of p)g.lineTo(...q);g.closePath();g.fillStyle=color;g.fill()}

let money=120,owned=[0],skin=0,preview=0,online=false,guest=false,result=null,peak=0,revision=0,rows=[],count=0
const skins=['NOVA','TALON','ORBIT','VIPER','CROWN'],cost=[0,80,160,240,350]
try{let b=JSON.parse(localStorage.riftGarage);if(b){money=b.money;owned=b.owned;skin=b.skin}}catch{}
function bank(){try{localStorage.riftGarage=JSON.stringify({money,owned,skin})}catch{}}
function shop(){shelf()
$('gold').textContent='◆ '+money+'　عملة';$('model').textContent=skins[preview]
$('buy').textContent=preview===skin?'مجهّزة ✓':owned.includes(preview)?'تجهيز':'شراء وتجهيز　◆ '+cost[preview]
$('buy').disabled=preview===skin||(!owned.includes(preview)&&money<cost[preview])
$('buy').style.opacity=$('buy').disabled?.55:1
}
$('store').onclick=()=>{$('menu').hidden=true;$('shop').hidden=false;preview=skin;shop()}
$('prev').onclick=()=>{preview=(preview+4)%5;shop()}
$('next').onclick=()=>{preview=(preview+1)%5;shop()}
$('buy').onclick=()=>{if(!owned.includes(preview)){if(money<cost[preview])return;money-=cost[preview];owned.push(preview)}skin=preview;bank();audio();tone(810);shop()}
function home(){disconnect();mode='menu';stick=null;for(let id of ['shop','lobby','panel','hud'])$(id).hidden=true;$('menu').hidden=false;settings();updateHome();draw()}
$('shopBack').onclick=$('home').onclick=$('leave').onclick=home
// Only the simulating peer spawns items. Deadlines use the match clock.
const items=[
 ['درع','#60dcff',12],['خط عريض','#df9cff',10],['تسريع','#ffda57',5],
 ['قنبلة','#ff526a',0],['تباطؤ','#ff895b',5],['خط رفيع','#ff76ab',7]
]
let pickups=[],nextWave=3,lastBlast=null,lastBadges=''
const active=(a,i)=>a.fx[i]>elapsed
function wave(){
 nextWave=elapsed+10
 const live=actors.filter(a=>!a.dead)
 if(!live.length)return
 const first=Math.floor(Math.random()*live.length)
 for(let i=0;i<6&&pickups.length<12;i++){
  const p=live[(first+i)%live.length]
  for(let j=0;j<45;j++){
   const angle=Math.random()*Math.PI*2,distance=11+Math.random()*15
   const x=Math.floor(j<35?p.x+distance*Math.cos(angle):Math.random()*N)+.5
   const y=Math.floor(j<35?p.y+distance*Math.sin(angle):Math.random()*N)+.5
   if(x<6||x>N-6||y<6||y>N-6||land[cell(x,y)]||track[cell(x,y)])continue
   if(live.some(q=>Math.hypot(q.x-x,q.y-y)<9)||pickups.some(q=>Math.hypot(q.x-x,q.y-y)<12))continue
   pickups.push({i,x,y,until:elapsed+20});break
  }
 }
}
function absorb(a){
 if(!active(a,0))return false
 a.fx[0]=0
 burst(a);clearTrail(a)
 const safe=refuge(a)
 a.x=safe.x;a.y=safe.y;a.side=null;a.plan=[]
 if(a===me){notice('الدرع صدّ الضربة');tone(530)}
 return true
}
function take(a,p){
 const i=p.i
 if(i===3){
  // A bomb consumes just its collector. No killer means no territory transfer.
  lastBlast={x:p.x,y:p.y,t:elapsed,id:a.id}
  tone(140);crash(a,null,'لمست القنبلة · عادت أرضك خالية')
  return
 }
 a.fx[i]=elapsed+items[i][2]
 const opposite=[-1,5,4,-1,2,1][i]
 if(opposite>=0)a.fx[opposite]=0
 if(a===me)tone(i<3?960:230)
}
function itemStep(){
 if(elapsed>=nextWave)wave()
 for(let n=pickups.length-1;n>=0;n--){
  const p=pickups[n]
  if(p.until<=elapsed){pickups.splice(n,1);continue}
  for(const a of actors){
   if(a.dead||Math.hypot(p.x-a.x,p.y-a.y)>1.9)continue
   pickups.splice(n,1)
   take(a,p)
   if(result)return
   break
  }
 }
}
function badges(){
 const ids=me.dead?[]:me.fx.map((end,i)=>end>elapsed?i:-1).filter(i=>i>=0)
 const key=ids.map(i=>i+':'+Math.ceil(me.fx[i]-elapsed)).join()
 if(key===lastBadges)return
 lastBadges=key
 $('effects').replaceChildren(...ids.map(i=>{
  const badge=document.createElement('span')
  badge.style.color=items[i][1]
  badge.textContent=items[i][0]+' · '+Math.ceil(me.fx[i]-elapsed)+' ث'
  return badge
 }))
}
function paintItems(P){
 for(const p of pickups){
  const [x,y]=P(p.x,p.y,.25)
  if(x< -100||x>W+100||y< -100||y>H+100)continue
  const col=items[p.i][1],sec=p.until-elapsed
  g.save()
  g.translate(x,y)
  if(sec<3)g.globalAlpha=.68+.3*Math.cos(elapsed*11)
  g.shadowColor=col;g.shadowBlur=11
  g.fillStyle='#08152a';g.strokeStyle=col;g.lineWidth=2
  g.beginPath()
  if(p.i<3)g.arc(0,0,15,0,Math.PI*2)
  else{g.moveTo(0,-19);g.lineTo(19,0);g.lineTo(0,19);g.lineTo(-19,0);g.closePath()}
  g.fill();g.stroke();g.shadowBlur=0;g.fillStyle=col
  if(p.i===0)poly([[0,-9],[8,-6],[6,4],[0,10],[-6,4],[-8,-6]],col)
  if(p.i===1||p.i===5){
   for(const a of [-1,1]){
    const d=p.i===1?a:-a
    line([[a*5-3*d,-5],[a*5+2*d,0],[a*5-3*d,5]],col,2.7)
   }
  }
  if(p.i===2)poly([[3,-11],[-7,2],[-1,2],[-3,11],[7,-2],[1,-2]],col)
  if(p.i===3){g.beginPath();g.arc(-1,2,6.5,0,7);g.fill();line([[1,-4],[4,-9],[8,-8]],col,2)}
  if(p.i===4)for(const h of [-5,2])line([[-6,h],[0,h+5],[6,h]],col,2.7)
  g.textAlign='center';g.font='bold 12px Arial';g.direction='rtl'
  const text=items[p.i][0]+' '+Math.max(1,Math.ceil(sec))
  const w=g.measureText(text).width+10
  g.fillStyle='#040b1cef';g.fillRect(-w/2,-39,w,17);g.fillStyle=col;g.fillText(text,0,-26)
  g.restore()
 }
 if(lastBlast&&elapsed-lastBlast.t<.5){
  const [x,y]=P(lastBlast.x,lastBlast.y,0)
  g.save();g.globalAlpha=Math.max(0,1-(elapsed-lastBlast.t)*2)
  g.beginPath();g.ellipse(x,y,3*z,2.6*z,0,0,7);g.fillStyle='#ffb84c';g.fill();g.restore()
 }
}
function copyItems(v){
 if(!v.loot)return
 const {drops,next,fx,blast}=v.loot
 if(!Array.isArray(drops)||drops.length>12||!Array.isArray(fx)||fx.length!==actors.length||!Number.isFinite(next))return
 if(!drops.every(p=>p&&Number.isInteger(p.i)&&p.i>=0&&p.i<6&&[p.x,p.y,p.until].every(Number.isFinite)))return
 if(!fx.every(row=>Array.isArray(row)&&row.length===6&&row.every(Number.isFinite)))return
 pickups=drops;nextWave=next
 if(blast&&[blast.t,blast.x,blast.y].every(Number.isFinite)&&blast.t!==lastBlast?.t){
  if(elapsed-blast.t<.5){tone(140);if(blast.id===me.id)notice('لمست القنبلة · عادت أرضك خالية')}
  lastBlast=blast
 }
 fx.forEach((row,i)=>{
  const a=actors[i]
  if(a===me)row.forEach((end,k)=>{if(end>elapsed&&end>a.fx[k])tone(k<3?960:230)})
  a.fx=row
 })
}

function start(){
pickups=[];nextWave=3;lastBlast=null;lastBadges='';$('effects').replaceChildren();notice('')
pendingAngle=null;placeMic('audioDock')
$('talk').hidden=!online;micLabel();beat=lastCount=nextBeat=0;alertTime=-5;loops=0;audio();tone(530);mode=online?'count':'ready';count=3;elapsed=0;result=null;peak=0;land.fill(0);track.fill(0);particles=[];stick=null
let slots=online?slotsFor(roundSeats.length+cpuCount-2):[[72,72],[33,34],[107,34],[114,99],[69,120],[27,92]]
actors=slots.map(([x,y],i)=>{let angle=online?i*Math.PI:-Math.PI/2;let a={x,y,fx:[0,0,0,0,0,0],id:i+1,color:palette[(i+(online?hostPaint:choice))%6],path:[],plan:[],angle,goal:angle,kills:0,cool:0,wait:0,dead:false,skin:online?(roundSeats[i]?.skin??i%5):(i?i%5:skin)};base(a,x,y);return a})
me=actors[online?roundSeats.findIndex(p=>p.id===mySeat):0];$('menu').hidden=$('panel').hidden=$('lobby').hidden=true;$('hud').hidden=false;$('pause').textContent=online?'×':'Ⅱ';msg(online?'3':'اسحب بأي اتجاه للانطلاق',.45);score();hud();lastSent=-1
}
$('play').onclick=()=>start()
function score(){
revision++;rows=[];m.clearRect(0,0,N,N)
for(let a of actors)a.size=0
for(let i=0;i<L;){let id=land[i],j=i+1;if(!id){i++;continue}
while(j%N&&land[j]===id)j++
let a=actors[id-1];a.size+=j-i;m.fillStyle=a.color;m.fillRect(i%N,i/N|0,j-i,1);rows.push([i%N,i/N|0,j-i,id]);i=j}
outlines();order=actors.filter(a=>!a.dead).sort((a,b)=>b.size-a.size);peak=Math.max(peak,me.size)
}
const pct=a=>(100*a.size/L).toFixed(1)+'%'
function label(a){return online?labelForResult(a):a===me?'أنت':names[a.id]}
function hud(){
badges()
if(me.dead&&online){
 const other=order.find(a=>!computer(a))||order[0]||me
 me.x=other.x;me.y=other.y
}
let danger=me.path.length&&actors.some(a=>a!==me&&!a.dead&&me.path.some(k=>(a.x-k%N-.5)**2+(a.y-(k/N|0)-.5)**2<65))
if(danger&&elapsed-alertTime>3){tone(230);alertTime=elapsed}
$('hint').textContent=me.dead?'تتابع الجولة · باقٍ في الغرفة':danger?'⚠ خصم قريب من خطّك':me.side!=null?'اسحب للداخل':me.path.length?'مسار مكشوف':'داخل أرضك'
$('hint').style.color=danger?'#ff8792':me.path.length?'#ffe0a0':me.color

$('clock').textContent=online?(actors.length>2?'باقي '+order.length:'1 × 1'):'✦ '+me.kills;$('stats').innerHTML='<b>'+pct(me)+'</b>　'+(me.dead?'متابع':'#'+(order.indexOf(me)+1))
$('rank').innerHTML=order.slice(0,online?6:3).map((a,i)=>'<div style="color:'+a.color+'">'+(i+1)+'　<bdi>'+label(a).replace(/[&<>]/g,'')+'</bdi>　'+pct(a)+'</div>').join('')
}
function crash(a,killer,reason){
if(a.dead||result)return
if(reason&&a===me)notice(reason)
burst(a);clearTrail(a);a.dead=true
const winner=killer&&killer!==a?killer:null
let inherited=0
if(winner)winner.kills++
for(let i=0;i<L;i++)if(land[i]===a.id){
 land[i]=winner?winner.id:0
 if(winner)inherited++
}
score();hud()
const bonus=inherited?'　+'+(100*inherited/L).toFixed(2)+'%':''
if(online){
 if(order.length===0)finish(0,'انتهت الجولة بلا ناجين')
 else if(order.length===1)finish(order[0].id,'آخر مركبة في الساحة · '+labelForResult(order[0]))
 else if(!order.some(a=>!computer(a)))finish(0,'فاز الكمبيوتر')
 else if(winner===me)tone(960)
 else if(a===me)tone(140,.35)
 return
}
if(a===me){finish(0,reason||(winner&&inherited?'انتقلت أرض الخاسر للفائز'+bonus:'قطع المسار'));return}
if(winner===me&&me.size===L){finish(me.id,'اكتملت الخريطة');return}
if(winner===me){tone(960);msg('أقصيت '+names[a.id]+bonus,1.7)}
else if(order.length===1)msg('بقيت وحدك، أكمل السيطرة على الخريطة',3)
}
function labelForResult(a){return computer(a)?names[a.id]:roundSeats[a.id-1].name}
function finish(id,reason){
if(result)return;result={id,reason};mode='end';stick=null
if(online&&!guest)sync(true)
if(online){placeMic('panel');$('home').textContent='مغادرة الغرفة'}
let win=id===me.id,gain=Math.max(0,Math.floor((peak-129)/55))+me.kills*20+(win?40:0)
record.games++;record.wins+=+win;record.kills+=me.kills
try{localStorage.riftLog=JSON.stringify(record)}catch{}
money+=gain;bank();best=Math.max(best,+(100*peak/L).toFixed(1));save();settings();tone(win?820:140,.55)
$('panel').hidden=false;$('hud').hidden=true;$('title').textContent=win?'فزت بالمواجهة!':'انتهت الجولة'
$('summary').textContent=reason
$('results').innerHTML=tiles([[(100*peak/L).toFixed(1)+'%','أفضل مساحة'],[me.kills,'إقصاءات'],['+'+gain+' ◆','مكافأة']])
$('again').textContent=online?(guest?'العودة للغرفة · بانتظار المضيف':'جولة جديدة بنفس الغرفة'):'جولة جديدة'
}
let prior
window.hold=()=>{if(online||!['ready','run'].includes(mode))return;$('results').innerHTML=tiles([[pct(me),'المساحة'],[me.kills,'إقصاءات'],[loops,'توسّعات']]);prior=mode;mode='paused';stick=null;$('panel').hidden=false;$('hud').hidden=true;$('title').textContent='اللعبة متوقفة';$('summary').textContent='سيطر على الخريطة كاملة للفوز';$('again').textContent='متابعة'}
$('pause').onclick=()=>{
 if(!online)return hold()
 if(confirm(guest?'مغادرة الغرفة؟':'مغادرة الغرفة ونقل الإدارة للاعب آخر؟'))home()
}
document.onvisibilitychange=()=>{if(document.hidden)hold()}
$('again').onclick=()=>{if(online){if(guest||connected()<2)waiting();else launch()}else if(mode==='end')start();else{$('panel').hidden=true;$('hud').hidden=false;mode=prior}}
function steer(x,y){
if(!['ready','run','count'].includes(mode)||me.dead)return
let angle=Math.atan2(y/.79,x);direct(me,angle)
if(guest)pendingAngle=angle
if(mode==='ready'){me.angle=angle;mode='run'}
}

let level=1,record={games:0,wins:0,kills:0},daily={},loops=0,alertTime=-5,sceneTime=0
try{level=+(localStorage.riftLevel??1);record=JSON.parse(localStorage.riftLog||'null')||record;daily=JSON.parse(localStorage.riftDaily||'null')||daily}catch{}
function dateKey(){return new Date().toDateString()}
function resetDay(){if(daily.day!==dateKey())daily={day:dateKey(),n:0}}
function tiles(values){return values.map(([v,k])=>'<div><b dir="ltr">'+v+'</b>'+k+'</div>').join('')}
function updateHome(){
 $('wallet').textContent='◆ '+money
 $('craft').textContent='0'+(skin+1)+'　/　'+skins[skin]
 for(const id of ['difficulty','roomLevel'])Array.from($(id).children).forEach((el,i)=>{
  el.className=level===i?'on':'';el.setAttribute('aria-pressed',String(level===i))
 })
}
if(!Number.isInteger(level)||level<0||level>3)level=1
$('roomLevel').innerHTML=$('difficulty').innerHTML
for(const id of ['difficulty','roomLevel'])Array.from($(id).children).forEach((el,i)=>el.onclick=()=>{level=i;updateHome();try{localStorage.riftLevel=i}catch{}audio();tone(330+i*80)})
$('progressBtn').onclick=()=>{
 resetDay();$('menu').hidden=true;$('profile').hidden=false
 $('records').innerHTML=tiles([[record.games,'جولات'],[record.wins,'انتصارات'],[record.kills,'إقصاءات']])
 $('mission').innerHTML='<b>مهمة اليوم　·　◆ 60</b><br>'+(daily.n>=5?'اكتملت المهمة وأضيفت المكافأة':'ضمّ ٥ مساحات في الفردي (٢٠ خانة أو أكثر لكل مساحة)　'+daily.n+' / 5')+'<progress max="5" value="'+daily.n+'"></progress>'
}
$('backlog').onclick=()=>{$('profile').hidden=true;home()}
function reward(){
 resetDay();if(online||daily.n>=5)return false
 daily.n++
 if(daily.n===5){money+=60;bank();tone(1100)}
 try{localStorage.riftDaily=JSON.stringify(daily)}catch{}
 return daily.n===5
}
function shelf(){
 $('shelf').replaceChildren()
 skins.forEach((s,i)=>{
 let btn=document.createElement('button'),cv=document.createElement('canvas')
 cv.width=150;cv.height=108
 ship(cv.getContext('2d'),(x,y,h)=>[75+x*18,64+y*15-h*13],0,0,-1.25,i,palette[choice],0)
 btn.append(cv,document.createTextNode(i===skin?'✓':owned.includes(i)?s:'◆ '+cost[i]));btn.className=i===preview?'current':''
 btn.onclick=()=>{preview=i;shop()};$('shelf').append(btn)
 })
}
updateHome()

function clearTrail(a){for(let k of a.path)track[k]=0;a.path=[]}
function capture(a){
seen.fill(0);let head=0,tail=0,id=a.id
function visit(k){if(!seen[k]&&land[k]!=id&&track[k]!=id){seen[k]=1;queue[tail++]=k}}
for(let i=0;i<N;i++){visit(i);visit(L-i-1);visit(i*N);visit(i*N+N-1)}
while(head<tail){let k=queue[head++];if(k%N)visit(k-1);if(k%N<N-1)visit(k+1);if(k>=N)visit(k-N);if(k<L-N)visit(k+N)}
let gain=0
const thin=active(a,5)
for(let i=0;i<L;i++)if(!seen[i]&&land[i]!=id&&(!thin||track[i]!==id)){gain++;land[i]=id}
if(active(a,1)){
 for(const k of a.path)for(const j of [k-1,k+1,k-N,k+N]){
  if(j>=0&&j<L&&Math.abs(j%N-k%N)<=1&&land[j]!==id){land[j]=id;gain++}
 }
}
clearTrail(a);score();hud()
for(let b of actors)if(!b.dead&&!b.size)crash(b,a)
if(a.size===L)finish(a.id,'اكتملت الخريطة')
if(a===me&&gain>=5){tone(740);burst(a);loops++
if(gain>=20&&reward())msg('مهمة اليوم اكتملت　◆ 60+',2.5)
else if(gain>=10)msg('+'+(100*gain/L).toFixed(1)+'%　مساحة جديدة',.85)}
}
function burst(a){for(let i=0;i<20;i++)particles.push({x:a.x,y:a.y,v:Math.random()*6.28,r:4+Math.random()*10,t:.55,color:a.color})}

// Each side has a clockwise tangent. Keep the rider on the outermost playable cell.
const rim=[[1,0],[0,1],[-1,0],[0,-1]]
function glide(a,side,sign){
 a.side=side;a.spin=sign
 let [x,y]=rim[side]
 a.goal=a.angle=Math.atan2(sign*y,sign*x)
}
function direct(a,angle){
 if(a.side==null){a.goal=angle;return}
 let [x,y]=rim[a.side],dx=Math.cos(angle),dy=Math.sin(angle)
 if(x*dy-y*dx>1e-6){
  a.side=null;a.angle=a.goal=angle
 }else{
  let along=x*dx+y*dy
  glide(a,a.side,Math.abs(along)<.04?a.spin:Math.sign(along))
 }
}
function advance(a,dist){
 const lo=.5,hi=N-.5
 if(a.side==null){
  let dx=Math.cos(a.angle),dy=Math.sin(a.angle)
  let tx=Math.abs(dx)<1e-10?Infinity:((dx>0?hi:lo)-a.x)/dx
  let ty=Math.abs(dy)<1e-10?Infinity:((dy>0?hi:lo)-a.y)/dy
  let travel=Math.max(0,Math.min(tx,ty,dist))
  a.x=Math.max(lo,Math.min(hi,a.x+dx*travel));a.y=Math.max(lo,Math.min(hi,a.y+dy*travel))
  if(Math.min(tx,ty)>dist)return
  let side=tx<ty?(dx>0?1:3):(dy>0?2:0)
  let [x,y]=rim[side],along=x*dx+y*dy
  glide(a,side,Math.abs(along)<.04?1:Math.sign(along))
  dist-=travel
 }
 while(dist>0){
  let [x,y]=rim[a.side],dx=x*a.spin,dy=y*a.spin
  let left=Math.max(0,dx?(dx>0?hi-a.x:a.x-lo):(dy>0?hi-a.y:a.y-lo))
  let travel=Math.min(dist,left)
  a.x+=dx*travel;a.y+=dy*travel;dist-=travel
  if(travel===left)glide(a,(a.side+a.spin+4)%4,a.spin)
 }
}
// Elite sees only public positions, headings, trails and territory.
function refuge(a){
 let best=Infinity,x=a.x,y=a.y
 for(const [left,row,width,id] of rows){
  if(id!==a.id)continue
  const dy=row+.5-a.y
  if(dy*dy>=best)continue
  const px=Math.max(left+.5,Math.min(left+width-.5,a.x))
  const d=(px-a.x)**2+dy*dy
  if(d<best){best=d;x=px;y=row+.5}
 }
 return {x,y,d:Math.sqrt(best)}
}
function expansion(a,rivals){
 let best=-Infinity,route
 const offset=Math.random()*Math.PI/8
 for(let i=0;i<16;i++){
  const theta=offset+i*Math.PI/8,c=Math.cos(theta),s=Math.sin(theta)
  for(const r of [9,16,24]){
   const side=i%2?1:-1
   const x=a.x+r*c,y=a.y+r*s,u=-s*r*.82*side,v=c*r*.82*side
   const pts=[[x,y],[x+u,y+v],[a.x+u,a.y+v],[a.x,a.y]]
   if(pts.some(([p,q])=>p<1||p>N-1||q<1||q>N-1))continue
   let gain=0,risk=0
   for(let j=1;j<=4;j++)for(let k=1;k<=4;k++){
    const id=land[cell(a.x+(r*c*j+u*k)/4,a.y+(r*s*j+v*k)/4)]
    gain+=id===a.id?0:id?1.7:1
   }
   for(const e of rivals){
    const dx=e.x-a.x,dy=e.y-a.y
    const along=dx*c+dy*s,across=(dy*c-dx*s)*side
    const dist=Math.hypot(Math.max(-along,along-r,0),Math.max(-across,across-r*.82,0))
    risk+=Math.max(0,1.75*r-dist)*1.3
   }
   const value=gain*r/16-risk+Math.random()
   if(value>best){route=pts;best=value}
  }
 }
 return route||[[N/2,N/2]]
}
function elite(a){
 if(!a.plan.length||elapsed>=a.rethink){
  a.rethink=elapsed+.12
  const rivals=actors.filter(b=>b!==a&&!b.dead)
  const safe=refuge(a)
  let danger=Infinity,cut=null,cost=Infinity
  for(const b of rivals){
   const bx=Math.cos(b.angle),by=Math.sin(b.angle)
   for(const k of a.path){
    const dx=k%N+.5-b.x,dy=(k/N|0)+.5-b.y
    const closing=Math.max(0,Math.min(4,dx*bx+dy*by))
    danger=Math.min(danger,Math.hypot(dx,dy)-closing*.55)
   }
   if(!b.path.length||Math.hypot(b.x-a.x,b.y-a.y)>65&&b.path.length<30)continue
   const home=refuge(b)
   // Compare a cut with the opponent's estimated time to close its trail.
   const returning=(home.x-b.x)*bx+(home.y-b.y)*by>0
   const window=home.d+(returning?1:9)
   for(const k of b.path){
    const x=k%N+.5,y=(k/N|0)+.5,d=Math.hypot(x-a.x,y-a.y)
    if(d<Math.min(34,window,danger+1)&&d<cost){cost=d;cut=[x,y]}
   }
   // Intercept a predicted extension only when it leads away from safety.
   if(!returning){
    for(let t=2;t<=10;t+=2){
     const x=b.x+bx*t,y=b.y+by*t
     if(x<1||y<1||x>=N-1||y>=N-1||land[cell(x,y)]===b.id)break
     const d=Math.hypot(x-a.x,y-a.y)
     if(d>t+.5&&d<t+4&&d+2<Math.min(cost,danger)){cut=[x,y];cost=d+2}
    }
   }
  }
  if(a.path.length&&(danger<safe.d+4||a.path.length>65)&&cost>danger-2){
   a.tactic='guard';a.plan=[[safe.x,safe.y]]
  }else if(cut){
   a.tactic='cut';a.plan=[cut]
  }else if(a.path.length&&(a.tactic!=='expand'||!a.plan.length)){
   a.tactic='guard';a.plan=[[safe.x,safe.y]]
  }else if(!a.plan.length||a.tactic!=='expand'){
   a.tactic='expand';a.plan=expansion(a,rivals)
  }
 }
 const [x,y]=a.plan[0]
 direct(a,Math.atan2(y-a.y,x-a.x));a.angle=a.goal
 if(Math.hypot(x-a.x,y-a.y)<.32)a.plan.shift()
}
function botLevel(){return online?roomLevelIndex:level}
function bot(a){
 if(botLevel()===3)return elite(a)
 if(!(a.nextScan>elapsed)){
 a.nextScan=elapsed+[1.3,.58,.28][botLevel()]
 let radius=[6,13,21][botLevel()],target=null
 for(let other of actors){
 if(other===a||other.dead||!other.path.length)continue
 for(let i=0;i<other.path.length;i+=2){
 let k=other.path[i],x=k%N+.5,y=(k/N|0)+.5,r=Math.hypot(x-a.x,y-a.y)
 if(r<radius){radius=r;target=[x,y]}
 }
 }
 if(target&&a.path.length<55)a.plan=[target,[a.x,a.y],...a.plan.slice(-3)]
 else if(a.path.length>58&&a.plan.length>1)a.plan=a.plan.slice(-1)
 }
 if(!a.plan.length){
 let best=-Infinity
 for(let j=0;j<5;j++){
 let angle=Math.random()*Math.PI*2,r=12+Math.random()*13+botLevel()*1.5,dx=Math.cos(angle)*r,dy=Math.sin(angle)*r
 let pts=[[a.x+dx,a.y+dy],[a.x+dx-dy*.8,a.y+dy+dx*.8],[a.x-dy*.8,a.y+dx*.8],[a.x,a.y]]
 let score=Math.random()*3
 for(let p of pts){
 p[0]=Math.max(2,Math.min(N-2,p[0]));p[1]=Math.max(2,Math.min(N-2,p[1]))
 let owner=land[cell(...p)];score+=owner===a.id?-2:owner?1+botLevel():1
 }
 if(score>best){best=score;a.plan=pts}
 }
 }
 let [x,y]=a.plan[0];direct(a,Math.atan2(y-a.y,x-a.x));a.angle=a.goal;if(Math.hypot(x-a.x,y-a.y)<.42)a.plan.shift()
}
function move(a,dt){
if(a.dead||result)return
a.cool=Math.max(0,a.cool-dt)
if(computer(a)||(online&&seats.some(p=>p.id===roundSeats[a.id-1]?.id&&p.away)))bot(a)
else{let diff=a.goal-a.angle;a.angle+=Math.max(-dt*12,Math.min(dt*12,Math.atan2(Math.sin(diff),Math.cos(diff))))}
let speed=!computer(a)?12:botLevel()===3?12:[6.8,9.1,11][botLevel()]+a.id*.16
advance(a,speed*dt*(active(a,2)?1.3:active(a,4)?.7:1))
let k=cell(a.x,a.y),id=track[k]
if(id&&id!==a.id&&!absorb(actors[id-1]))crash(actors[id-1],a);if(result)return
if(land[k]===a.id){if(a.path.length)capture(a)}
else if(id===a.id){
 // Staying on the latest cell is normal between simulation steps.
 if(a.path[a.path.length-1]!==k)capture(a)
}else{
 // Two diagonal segments can cross between grid cell centers.
 let prev=a.path[a.path.length-1],dx=k%N-prev%N,dy=(k-prev-dx)/N
 let crossing=false
 if(Math.abs(dx)===1&&Math.abs(dy)===1&&track[prev+dx]===a.id&&track[k-dx]===a.id){
  let i=a.path.indexOf(prev+dx)
  crossing=a.path[i-1]===k-dx||a.path[i+1]===k-dx
 }
 track[k]=a.id;a.path.push(k)
 if(crossing)capture(a)
}
}

function project(x,y,h=0){
let dx=x-me.x,dy=y-me.y,k=z/Math.max(.42,1-(dy*.61+h*.79)*z/(H*1.45))
return [W*.5+dx*k,H*.52+(dy*.79-h*.61)*k]
}
function ship(ctx,projector,x,y,angle,type,color,t){
let co=Math.cos(angle),si=Math.sin(angle),height=.95+.14*Math.sin(t*4),faces=[]
function point([u,v,w]){return [x+u*co-v*si,y+u*si+v*co,w+height]}
function face(vertices,paint){let vs=vertices.map(point);faces.push({pts:vs.map(v=>projector(...v)),depth:vs.reduce((s,v)=>s+v[1]*.61+v[2]*.79,0)/vs.length,paint})}
function gem(u,v,w,r,b,h,paint){
let nose=[u+r,v,w],tail=[u-r*.65,v,w],l=[u-r*.48,v-b,w],rt=[u-r*.48,v+b,w],top=[u,v,w+h],bottom=[u,v,w-.4]
face([nose,l,bottom],'#0b3150');face([nose,rt,bottom],'#14294a');face([l,tail,bottom,rt],'#071632')
face([nose,l,top],paint);face([nose,top,rt],paint);face([l,top,tail],paint);face([rt,top,tail],paint)
face([nose,l,top],'#ffffff65');face([rt,top,tail],'#08173977')
}
let accent=['#defcff','#ffaf4f','#ec93ff','#93fd51','#ffd365'][type]
for(let sign of [-1,1]){
let wing=[1.75,2.3,1.8,1.45,2.15][type]
gem(-.7,sign*wing*.7,0,[1.55,2.2,1.1,2.65,1.9][type],.55,.56,color)
face([[-1,sign*.3,.1],[.9,0,.1],[-1.45,wing*sign,.08]],accent)
let f=2.65+Math.sin(t*25)*.28
face([[-1.28,sign*(wing*.7-.25),0],[-1.28,sign*(wing*.7+.25),0],[-f,sign*wing*.7,0]],color)
if(type===2||type===4)gem(-1.1,sign*2.25,.4,1.2,.34,.7,accent)
}
gem(0,0,0,type===3?3:2.5,1.12,1,color)
gem(.26,0,.72,1.16,.55,.5,'#163451')
gem(.22,0,1.12,.62,.24,.23,accent)
if(type===4)gem(-1,0,1,.75,.38,1.25,accent)
for(let f of faces.sort((a,b)=>a.depth-b.depth)){ctx.beginPath();for(let p of f.pts)ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=f.paint;ctx.fill()}
}
function showroom(t){
let q=$('show').getContext('2d');q.clearRect(0,0,520,308)
let grd=q.createRadialGradient(260,158,8,260,158,210);grd.addColorStop(0,palette[choice]+'55');grd.addColorStop(1,'#08102800');q.fillStyle=grd;q.fillRect(0,0,520,308)
for(let i of [0,12,22]){q.beginPath();q.ellipse(260,193,163+i,57+i*.45,0,0,7);q.strokeStyle=palette[choice]+(i?'44':'ae');q.lineWidth=3;q.stroke()}
ship(q,(x,y,h)=>[260+x*52,197+y*30-h*45],0,0,t*.58,preview,palette[choice],t)
}
function draw(){
g.fillStyle='#060c1f';g.fillRect(0,0,W,H)
if(mode==='menu'&& !$('menu').hidden){hangar(sceneTime);return}
if(mode==='menu'||!me){g.fillStyle='#253754';for(let i=0;i<W;i+=23)for(let j=0;j<H;j+=23)g.fillRect(i,j,1.6,1.6);return}
let P=project,x0=Math.max(0,Math.floor(me.x-W/z)),x1=Math.min(N,Math.ceil(me.x+W/z)),y0=Math.max(0,Math.floor(me.y-H/z*1.35)),y1=Math.min(N,Math.ceil(me.y+H/z*.59))
function tile(x,y,r,h,v=0){return [P(x,y,v),P(x+r,y,v),P(x+r,y+h,v),P(x,y+h,v)]}
poly(tile(x0,y0,x1-x0,y1-y0),'#101e39')
for(let i=0;i<=N;i+=4){
if(i>=x0&&i<=x1)line([P(i,y0),P(i,y1)],'#233651',1)
if(i>=y0&&i<=y1)line([P(x0,i),P(x1,i)],'#233651',1)}
for(let i of [0,N]){
if(i>=x0&&i<=x1)line([P(i,y0),P(i,y1)],'#739ff5',3)
if(i>=y0&&i<=y1)line([P(x0,i),P(x1,i)],'#739ff5',3)}
terrain(P)
g.lineJoin=g.lineCap='round'
for(let a of actors){
if(!a.path.length)continue
let p=a.path.map(k=>P(k%N+.5,(k/N|0)+.5,.58));p.push(P(a.x,a.y,.58));const thick=z*(active(a,1)?2.7:active(a,5)?.42:1)
line(p,a.color+'33',thick*1.7);line(p,'#06112c',thick*1.22);line(p,a.color,thick);line(p,'#ffffffaa',thick*.24)
}
paintItems(P)
for(let p of particles){g.globalAlpha=p.t*1.8;g.fillStyle=p.color;g.fillRect(...P(p.x,p.y,p.t*4),4,4)}g.globalAlpha=1
for(let a of actors.slice().sort((a,b)=>a.y-b.y)){
if(a.dead||a.y<y0||a.y>y1)continue
let [x,y]=P(a.x,a.y);
if(a!==me&&(x<14||x>W-14||y<18||y>H-18)){
 let ang=Math.atan2(y-H*.52,x-W*.5),dx=Math.cos(ang),dy=Math.sin(ang)
 let r=Math.min((W*.5-16)/Math.abs(dx),(.44*H-16)/Math.abs(dy))
 if(Math.hypot(a.x-me.x,a.y-me.y)<43){g.save();g.translate(W*.5+dx*r,H*.52+dy*r);g.rotate(ang);poly([[7,0],[-5,-5],[-3,0],[-5,5]],a.color);g.restore()}
 continue
}
g.beginPath();g.ellipse(x,y+3,2*z,1.2*z,0,0,7);g.fillStyle='#03091975';g.fill()
if(active(a,0)){
 g.save();g.beginPath();g.arc(x,y,2.4*z,0,7);g.strokeStyle='#63deff';g.lineWidth=2;g.fillStyle='#53dbff30';g.fill();g.stroke();g.restore()
}
if(active(a,2)||active(a,4)){
 const tail=P(a.x-4*Math.cos(a.angle),a.y-4*Math.sin(a.angle),.4)
 line([[x,y],tail],active(a,2)?'#ffda57':'#ff895b',3)
}
ship(g,P,a.x,a.y,a.angle,a.skin,a.color,elapsed)
if(a!==me||online){
 g.save();g.font='bold 13px Arial';g.textAlign='center'
 const text=label(a),w=Math.min(135,Math.ceil(g.measureText(text).width)+18)
 const cx=Math.max(w/2+2,Math.min(W-w/2-2,x)),cy=Math.max(18,y-3*z)
 g.fillStyle='#040e23ed';g.fillRect(cx-w/2,cy-15,w,21)
 g.fillStyle=a.color;g.fillRect(cx-w/2,cy+5,w,2)
 g.fillStyle=a===me?a.color:'white';g.fillText(text,cx,cy,w-10);g.restore()
}
}
radar()
if(stick){let {x,y}=stick;for(let r of [38,15]){g.beginPath();g.arc(x+(r==15?26*Math.cos(me.goal):0),y+(r==15?26*Math.sin(me.goal):0),r,0,7);g.fillStyle=r==15?me.color:'#ffffff26';g.fill()}}
}

const stars=Array.from({length:170},()=>[Math.random(),Math.random(),Math.random()*1.5+.2])
function hangar(t){
 let r=$('space').getBoundingClientRect(),x=W/2,y=r.y+r.height*.47,k=Math.min(W*.116,r.height*.232,73),color=palette[choice]
 let grad=g.createRadialGradient(x,y,0,x,y,Math.max(W*.6,H*.53))
 grad.addColorStop(0,'#1b4270');grad.addColorStop(.56,'#101d40');grad.addColorStop(1,'#05091a')
 g.fillStyle=grad;g.fillRect(0,0,W,H)
 for(let [u,v,w] of stars){g.fillStyle='rgba(196,232,255,'+(.47+.3*Math.sin(t*w+v*23))+')';g.fillRect(u*W,v*H,w,w)}
 g.save();g.translate(x,y)
 let R=Math.max(W*.88,k*9),cy=R+k*.82
 let planet=g.createRadialGradient(0,cy,0,0,cy,R)
 planet.addColorStop(0,'#04091c');planet.addColorStop(.68,'#060b1f');planet.addColorStop(.92,'#121e42');planet.addColorStop(.991,'#30507c');planet.addColorStop(1,'#82e3ff')
 g.shadowBlur=36;g.shadowColor=color;g.fillStyle=planet;g.beginPath();g.arc(0,cy,R,0,7);g.fill();g.shadowBlur=0
 g.lineWidth=1
 for(let i=0;i<3;i++){g.beginPath();g.ellipse(0,0,k*(3.16+i*.26),k*(1.75+.18*i),-.24,0,7);g.strokeStyle=color+(i?'30':'70');g.stroke()}
 for(let i=0;i<24;i++){
 let a=i*Math.PI/12+t*.085,b=a+.014
 line([[3.65*k*Math.cos(a),1.93*k*Math.sin(a)],[3.65*k*Math.cos(b),1.93*k*Math.sin(b)]],color+'88',2)
 }
 g.translate(0,k*.25+Math.sin(t*1.5)*k*.09)
 const angle=-.52+.16*Math.sin(t*.65)
 for(let j of [-1,1]){
 let dx=-k*1.23*Math.cos(angle)-j*k*1.15*Math.sin(angle),dy=-k*.77*Math.sin(angle)+j*k*.71*Math.cos(angle)-k*.66*(.95+.14*Math.sin(t*4))
 let beam=g.createLinearGradient(dx,dy,dx-3*k,dy+k)
 beam.addColorStop(0,'#efffff');beam.addColorStop(.23,color);beam.addColorStop(1,color+'00')
 poly([[dx,dy-.14*k],[dx,dy+.14*k],[dx-3.3*k,dy-k*2*Math.sin(angle)]],beam)
 }
 g.shadowBlur=18;g.shadowColor=color+'66'
 ship(g,(u,v,h)=>[u*k,v*k*.63-h*k*.66],0,0,angle,skin,color,t)
 g.restore()
}
function outlines(){
 let contour=actors.map(()=>new Map()),stride=N+1
 for(let i=0;i<L;i++){
 let id=land[i];if(!id)continue
 let x=i%N,y=i/N|0,p=y*stride+x,edges=contour[id-1]
 function edge(u,v){let list=edges.get(u);if(!list)edges.set(u,[v]);else list.push(v)}
 if(land[i-N]!==id)edge(p,p+1)
 if(x===N-1||land[i+1]!==id)edge(p+1,p+stride+1)
 if(land[i+N]!==id)edge(p+stride+1,p+stride)
 if(!x||land[i-1]!==id)edge(p+stride,p)
 }
 contour.forEach((edges,index)=>{
 let loops=actors[index].loops=[]
 while(edges.size){
 let first=edges.keys().next().value,key=first,points=[]
 do{
 points.push([key%stride,Math.floor(key/stride)])
 let list=edges.get(key),next=list.pop();if(!list.length)edges.delete(key);key=next
 }while(key!==first)
 loops.push(points)
 }
 })
}
function terrain(P){
 for(let a of actors){
 if(!a.loops.length)continue
 let path=new Path2D()
 for(let ring of a.loops){
 let prev=P(...ring[ring.length-1],.45),first=P(...ring[0],.45)
 path.moveTo((prev[0]+first[0])/2,(prev[1]+first[1])/2)
 for(let i=0;i<ring.length;i++){
 let next=P(...ring[(i+1)%ring.length],.45)
 path.quadraticCurveTo(first[0],first[1],(first[0]+next[0])/2,(first[1]+next[1])/2)
 first=next
 }
 path.closePath()
 }
 g.save();g.translate(0,4);g.lineWidth=3;g.strokeStyle='#030c20';g.stroke(path);g.restore()
 let fill=g.createLinearGradient(0,0,W,H);fill.addColorStop(0,a.color+'77');fill.addColorStop(.55,a.color+'aa');fill.addColorStop(1,a.color+'66')
 g.fillStyle=fill;g.fill(path,'evenodd')
 g.strokeStyle=a.color+'33';g.lineWidth=6;g.stroke(path)
 g.lineWidth=1.8;g.strokeStyle=a.color;g.stroke(path)
 }
}
function radar(){
 let s=Math.min(106,W*.25),b=H-s-31
 g.save();g.translate(18,b);g.fillStyle='#050d20ee';g.strokeStyle='#8cb6ec80';g.lineWidth=1.5
 g.fillRect(-4,-4,s+8,s+8);g.strokeRect(-4,-4,s+8,s+8);g.drawImage(map,0,0,s,s)
 for(const p of pickups){
  g.save();g.translate(p.x*s/N,p.y*s/N)
  g.fillStyle=items[p.i][1];g.beginPath()
  if(p.i<3)g.arc(0,0,2.5,0,7)
  else{g.rotate(Math.PI/4);g.rect(-2.3,-2.3,4.6,4.6)}
  g.fill();g.restore()
 }
 for(let a of actors)if(!a.dead){
  if(a.path.length)line(a.path.map(i=>[s*(i%N+.5)/N,s*((i/N|0)+.5)/N]),a.color,1.25)
  g.beginPath();g.arc(a.x*s/N,a.y*s/N,a===me?4:2.7,0,7);g.fillStyle=a===me?'white':a.color;g.fill();g.strokeStyle='#090d24';g.stroke()
 }
 g.restore()
}

c.onpointerdown=e=>{if(stick||!me||me.dead||me.wait>0)return;c.setPointerCapture(e.pointerId);stick={x:e.clientX,y:e.clientY,id:e.pointerId};if(e.pointerType==='mouse')steer(e.clientX-W/2,e.clientY-H/2)}
c.onpointermove=e=>{if(!stick||stick.id!==e.pointerId)return;let x=e.clientX-stick.x,y=e.clientY-stick.y,r=Math.hypot(x,y);if(r>4)steer(x,y);if(r>28){stick.x+=x*(1-28/r);stick.y+=y*(1-28/r)}}
c.onpointerup=c.onpointercancel=e=>{if(stick?.id===e.pointerId)stick=null}
onkeydown=e=>{let k=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(e.key);if(k>=0)steer(Math.cos(k*Math.PI/2),Math.sin(k*Math.PI/2));if(e.key==='Escape')hold()}

let lastTurn=0,pendingAngle=null,link,hostPaint,lastSent=-1,lastSync=0,stamp=0,watch,roomReady=false
let roomLevelIndex, seats=[],roundSeats=[],mySeat=0,roomPin=''
let roomOwner=0,playing=false,retryTimer,toastTimer
const memoryPasses=new Map()
function savePass(pin,key){
 const item={pin,key,time:Date.now()}
 memoryPasses.set(pin,item)
 try{
  localStorage.setItem('riftSeat.'+pin,JSON.stringify(item))
  localStorage.riftLast=pin
 }catch{}
}
function passFor(pin){
 let item=memoryPasses.get(pin)
 try{item=JSON.parse(localStorage.getItem('riftSeat.'+pin))||item}catch{}
 return item&&item.pin===pin&&typeof item.key==='string'?item:null
}
function forget(pin){
 memoryPasses.delete(pin)
 try{localStorage.removeItem('riftSeat.'+pin);if(localStorage.riftLast===pin)localStorage.removeItem('riftLast')}catch{}
}
function resumeButton(){
 let pin=[...memoryPasses.keys()].pop()
 try{pin=localStorage.riftLast||pin}catch{}
 const item=passFor(pin),button=$('resumeRoom')
 button.hidden=!item||Date.now()-item.time>600000
 button.textContent='↻ عودة إلى الغرفة '+(pin||'')
 button.onclick=()=>{$('pin').value=pin;connect(true)}
}
function notice(message){
 clearTimeout(toastTimer);$('roomNotice').textContent=message
 toastTimer=setTimeout(()=>{$('roomNotice').textContent=''},4700)
}
const connected=()=>seats.filter(p=>!p.away).length
function standings(rounds,cpuWins){
 const list=seats.map(p=>({name:p.name,wins:p.wins||0,self:p.id===mySeat,away:p.away,owner:p.id===roomOwner}))
 if(cpuCount||cpuWins)list.push({name:'الكمبيوتر',wins:cpuWins||0})
 list.sort((a,b)=>b.wins-a.wins)
 const table=document.createElement('table')
 table.createCaption().textContent='انتصارات الغرفة · جولات مكتملة '+(rounds||0)
 const header=table.createTHead().insertRow()
 for(const title of ['اللاعب','الفوز']){
  const th=document.createElement('th');th.textContent=title;header.append(th)
 }
 const body=table.createTBody()
 for(const p of list){
  const row=body.insertRow(),name=document.createElement('bdi')
  name.textContent=p.name;row.insertCell().append(name)
  if(p.self){row.className='mine';row.cells[0].append(' · أنت')}
  if(p.owner)row.cells[0].append(' · المضيف')
  if(p.away)row.cells[0].append(' · منقطع')
  row.insertCell().textContent=p.wins
 }
 for(const id of ['lobbyScores','endScores']){$(id).replaceChildren(table.cloneNode(true));$(id).hidden=false}
}
function hideManager(){
 $('manageRoom').hidden=true
 $('approve').hidden=true
}
function updateManager(){
 const enabled=roomReady&&!guest
 for(const id of ['lobbyManage','endManage','gameManage'])$(id).hidden=!enabled
 if(!enabled){hideManager();return}
 $('approve').hidden=true
 $('controls').hidden=playing
 $('managerText').textContent=playing?'الجولة مستمرة. يمكنك تعديل الكمبيوتر بعد انتهائها.':'اختر العدد والصعوبة للجولة التالية. المقاعد المحجوزة محسوبة.'
 $('newCount').replaceChildren()
 for(let n=0;n<=Math.min(4,6-seats.length);n++)$('newCount').add(new Option(String(n),String(n)))
 $('newCount').value=cpuCount
 $('newLevel').value=roomLevelIndex
 $('members').replaceChildren()
 for(const p of seats){
  const row=document.createElement('div'),name=document.createElement('bdi')
  name.textContent=p.name+(p.id===mySeat?' · أنت':p.away?' · منقطع':'')
  row.append(name)
  if(p.id!==mySeat){
   for(const action of ['transfer','kick']){
    if(action==='transfer'&&p.away)continue
    const btn=document.createElement('button')
    btn.className=action
    btn.textContent=action==='kick'?'طرد':'نقل الإدارة'
    btn.onclick=()=>{
     $('approve').hidden=false
     $('question').textContent=action==='kick'?'طرد '+p.name+' وحذف مقعده ورصيده من الغرفة؟':'تسليم إدارة الغرفة إلى '+p.name+'؟'
     $('confirmAction').onclick=()=>{
      send({t:action,target:p.id,member:p.member})
      hideManager()
     }
     $('approve').scrollIntoView({block:'nearest'})
    }
    row.append(btn)
   }
  }
  $('members').append(row)
 }
}
for(const id of ['lobbyManage','endManage','gameManage'])$(id).onclick=()=>{
 if(!roomReady||guest)return
 stick=null;updateManager();$('manageRoom').hidden=false
}
$('closeManager').onclick=hideManager
$('cancelAction').onclick=()=>{$('approve').hidden=true}
$('applyRoom').onclick=()=>{
 if(guest||playing)return
 send({t:'configure',bots:Number($('newCount').value),level:Number($('newLevel').value)})
}

function disconnect(){
 hideManager();$('endManage').hidden=$('gameManage').hidden=$('lobbyManage').hidden=true
 clearTimeout(retryTimer);clearTimeout(toastTimer);$('roomNotice').textContent=''
 if(roomReady&&roomPin){
  const item=passFor(roomPin);if(item)savePass(roomPin,item.key)
  send({t:'leave'})
 }
 roomOwner=0;playing=false
 $('lobbyScores').hidden=$('endScores').hidden=true
 stopScan();pendingAngle=null;stopVoice();inviteURL=''
 const old=link;link=null;clearInterval(watch);online=guest=roomReady=false;old?.close()
 seats=[];roundSeats=[];mySeat=0;roomPin=''
 $('team').hidden=true;$('home').textContent='القائمة الرئيسية'
 $('leave').textContent='رجوع';placeMic('audioDock')
}
function statusText(s){$('status').textContent=s}
function lobby(){
 disconnect();resumeButton();$('setup').hidden=false;$('invitation').hidden=true
 $('bots').children[cpuCount].click();mode='lobby';$('menu').hidden=$('panel').hidden=$('hud').hidden=true;$('lobby').hidden=false;$('roomCode').textContent='';$('launch').hidden=true
 $('host').disabled=$('join').disabled=false;$('pin').value='';statusText('أبقِ اللعبة مفتوحة أثناء التحدّي.')
}
function waiting(){
 mode='lobby';online=false;$('panel').hidden=$('hud').hidden=true;$('lobby').hidden=false
 $('leave').textContent='مغادرة الغرفة'
 if(!guest&&!inviteURL)showRoom(roomPin)
 $('invitation').hidden=guest
 let free=6-seats.length
 $('team').hidden=false
 $('team').replaceChildren()
 for(let i=1;i<=6;i++){
  const cell=document.createElement('span'),taken=seats.find(p=>p.id===i),bot=!taken&&free--<=cpuCount
  cell.className=bot?'cpu':taken?.away?'away':i===mySeat?'mine':taken?'seat':''
  cell.textContent=bot?'CPU':taken?i:'·'
  $('team').append(cell)
 }
 statusText('أنت لاعب '+mySeat+' · متصلون '+connected()+' من '+(6-cpuCount)+' · كمبيوتر '+cpuCount+(cpuCount&&Number.isInteger(roomLevelIndex)?' ('+$('difficulty').children[roomLevelIndex].textContent+')':'')+
  (playing?' · بانتظار الجولة التالية':guest?' · المضيف '+seats.find(p=>p.id===roomOwner)?.name:' · أنت المضيف'))
 $('launch').hidden=playing||guest||connected()<2
 placeMic('lobbyMic')
}
$('friends').onclick=lobby
function fail(s){
 lobby();statusText(s||'أُغلقت الغرفة أو انقطع الاتصال.')
}
function code(){return Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x%32]).join('')}
function send(data){if(link?.readyState===1)link.send(JSON.stringify(data))}
function recover(pin,attempt){
 const item=passFor(pin)
 lobby()
 if(!item||Date.now()-item.time>600000)return statusText('تعذّر استعادة المقعد. أدخل رمز الغرفة للانضمام.')
 $('pin').value=pin
 statusText('انقطع الاتصال. نحاول استعادة مقعدك تلقائيًا…')
 retryTimer=setTimeout(()=>connect(true,attempt+1),Math.min(8000,700*2**Math.min(attempt,4)))
}
window.addEventListener('online',()=>{
 if(!link&&mode==='lobby'&&retryTimer&&passFor($('pin').value))connect(true,1)
})
function connect(join,attempt=0){
 if(link)return
 clearTimeout(retryTimer);retryTimer=null
 let pin=join?$('pin').value.trim().toUpperCase():code()
 if(!/^[A-Z2-9]{8}$/.test(pin))return statusText('أدخل الرمز المكوّن من ٨ خانات')
 const previous=join&&passFor(pin)
 audio();$('setup').hidden=true;guest=join;hostPaint=choice;roomPin=pin
 $('host').disabled=$('join').disabled=true;statusText('جارٍ الاتصال…')
 const protocol=location.protocol==='https:'?'wss:':'ws:'
 let conn
 try{conn=link=new WebSocket(protocol+'//'+location.host+'/hx/rift/'+pin+'?v=6')}
 catch{return previous?recover(pin,attempt):fail('الاتصال غير متاح')}
 conn.binaryType='arraybuffer'
 stamp=Date.now()
 watch=setInterval(()=>{
  if(conn!==link)return
  if(roomReady){
   send({t:'ping'})
   const item=passFor(pin)
   if(item&&Date.now()-item.time>30000)savePass(pin,item.key)
  }
  if(Date.now()-stamp>12500&&!document.hidden){
   link=null;conn.close();recover(pin,attempt)
  }
 },3000)
 conn.onopen=()=>{
  if(conn!==link)return
  const name=$('pilot').value.trim()
  try{localStorage.riftPilot=name}catch{}
  send({t:'hello',role:previous?'resume':join?'guest':'host',key:previous?.key,name,skin,bots:cpuCount,level})
 }
 conn.onclose=event=>{
  if(conn!==link)return
  link=null
  if(event.code===4004){forget(pin);return fail('أخرجك المضيف من الغرفة.')}
  if(event.code===4001)return fail('انتقلت الجلسة إلى نافذة أخرى.')
  if(event.code===4003){
   if(previous){forget(pin);fail('انتهت مهلة العودة. يمكنك الانضمام مجددًا.');$('pin').value=pin;return}
   return fail('الغرفة مكتملة أو الجولة جارية أو الإصدار قديم. جرّب بعد انتهاء الجولة.')
  }
  if(passFor(pin))recover(pin,attempt)
  else fail('تعذّر الاتصال بالغرفة.')
 }
 conn.onmessage=({data})=>{
 if(link!==conn)return
 stamp=Date.now()
 if(typeof data!=='string'){listen(data);return}
 let v
 try{v=JSON.parse(data)}catch{return}
 if(!v)return
 if(v.t==='kicked'){forget(pin);fail('أخرجك المضيف من الغرفة.');return}
 if(v.t==='settings'){
  $('managerText').textContent=v.ok?'تم الحفظ · كمبيوتر '+cpuCount+' · '+$('difficulty').children[roomLevelIndex].textContent:'تغيّرت المقاعد. راجع العدد المتاح.'
  return
 }
 if(v.t==='ticket'){savePass(pin,v.key);attempt=0;return}
 if(v.t==='refresh'){if(!guest&&online&&!result)sync(true);return}
 if(v.t==='roster'){
  const wasGuest=guest,oldOwner=roomOwner
  roomOwner=v.host;guest=v.host!==v.you;playing=v.playing
  if(seats.length<v.seats.length)tone(740)
  seats=v.seats;cpuCount=v.bots;roomLevelIndex=v.level;mySeat=v.you;roomReady=true
  standings(v.rounds,v.cpuWins);updateManager()
  if(mode==='end')$('summary').textContent=(result?.reason||'')+' · كمبيوتر '+cpuCount+' · '+$('difficulty').children[roomLevelIndex].textContent
  if(mode==='lobby')waiting()
  else if(mode==='end'){
   $('again').textContent=guest?'العودة للغرفة · بانتظار المضيف':connected()<2?'العودة للغرفة ودعوة صديق':'جولة جديدة بنفس الغرفة'
  }else if(online&&!result&&oldOwner!==roomOwner){
   notice(guest?'المضيف الجديد · '+seats.find(p=>p.id===roomOwner)?.name:'انتقلت إدارة الغرفة إليك')
   if(wasGuest&&!guest){
    track.fill(0)
    for(const a of actors){
     for(const k of a.path)track[k]=a.id
     a.plan=[];a.rethink=0;a.nextScan=0
    }
    pendingAngle=null;sync(true)
   }
  }
  if(online&&!guest&&!result){
   roundSeats.forEach((p,i)=>{if(!seats.some(s=>s.id===p.id)&&!actors[i].dead)crash(actors[i],null)})
   sync(true)
  }
  return
 }
 if(v.t==='begin'){
  playing=true;hideManager();updateManager()
  roundSeats=v.seats.map(p=>({id:p.id,name:p.name||'لاعب '+p.id,skin:skins[p.skin]?p.skin:0}))
  cpuCount=v.bots;hostPaint=Number.isInteger(v.paint)&&palette[v.paint]?v.paint:0
  online=true;start();if(!guest)sync(true)
  return
 }
 if(!guest){
  const actor=actors?.[roundSeats.findIndex(p=>p.id===v.id)]
  if(v.t==='turn'&&online&&!result&&actor&&!actor.dead&&Number.isFinite(v.angle))direct(actor,v.angle)
  return
 }
 if(result)return
if(v.t==='state'&&online&&Array.isArray(v.a)&&v.a.length===actors.length){
if(!v.a.every(b=>Array.isArray(b)&&b.length===6&&typeof b[5]==='boolean'&&b.slice(0,4).every(Number.isFinite)&&Array.isArray(b[4])&&b[4].length<=L&&b[4].every(i=>Number.isInteger(i)&&i>=0&&i<L)))return
elapsed=v.time;copyItems(v);count=v.count;mode=count>0?'count':'run'
const oldKills=me.kills,wasDead=me.dead,oldSize=me.size
v.a.forEach(([x,y,angle,kills,path,dead],i)=>{
 const a=actors[i]
 const edge=v.edges?.[i]
 a.side=Number.isInteger(edge)&&edge>=0&&edge<4?edge:null
 a.spin=v.spins?.[i]===-1?-1:1
 a.goal=Number.isFinite(v.goals?.[i])?v.goals[i]:angle
 if(dead&&!a.dead)burst(a)
 Object.assign(a,{x,y,angle,kills:Math.min(actors.length-1,kills),path,dead})
})
if(Array.isArray(v.rows)&&v.rows.length<=L){
land.fill(0);for(let r of v.rows){if(!Array.isArray(r)||r.length!==4||!r.every(Number.isInteger))continue
let [x,y,n,id]=r;if(id>=1&&id<=actors.length&&x>=0&&x+n<=N&&y>=0&&y<N&&n>0)land.fill(id,y*N+x,y*N+x+n)}
score()}
if(!v.end){
 if(me.dead&&!wasDead)tone(140,.35)
 else if(me.kills>oldKills)tone(960)
 else if(me.size>=oldSize+5){burst(me);tone(740)}
}
hud();if(v.end)finish(v.end.id,String(v.end.reason).slice(0,40))
}
}
}
$('host').onclick=()=>connect(false);$('join').onclick=()=>connect(true)
function launch(){
 if(link?.readyState!==1)return fail()
 if(!guest&&connected()>=2){audio();send({t:'begin',paint:hostPaint})}
}
$('launch').onclick=launch
function sync(force=false){
if(!online||guest||link?.readyState!==1)return
if(!force&&(performance.now()-lastSync<42||link.bufferedAmount>50000))return
lastSync=performance.now()
send({t:'state',count,time:elapsed,loot:{drops:pickups,next:nextWave,fx:actors.map(a=>a.fx),blast:lastBlast},a:actors.map(a=>[a.x,a.y,a.angle,a.kills,a.path,a.dead]),edges:actors.map(a=>a.side??null),goals:actors.map(a=>a.goal),spins:actors.map(a=>a.spin),rows:force||lastSent!==revision?rows:null,end:result})
lastSent=revision
}
function frame(t){
soundtrack()
if(guest&&online&&pendingAngle!==null&&performance.now()-lastTurn>=22){lastTurn=performance.now();send({t:"turn",angle:pendingAngle});pendingAngle=null}
let dt=Math.min(.08,(t-last)/1000);last=t
if(t/1000-sceneTime>=.032){
sceneTime=t/1000
if(!$('menu').hidden)hangar(sceneTime)
if(!$('shop').hidden)showroom(sceneTime)
}
if(mode==='count'){
if(!guest){count-=dt;if(count<=0)mode='run';sync()}
$('notice').textContent=Math.max(1,Math.ceil(count))
}
if(mode==='run'){
if(!guest){
let n=Math.ceil(dt*90)
for(let i=0;i<n&&!result;i++){elapsed+=dt/n;itemStep();for(let a of actors)move(a,dt/n)}
sync()
}
for(let p of particles){p.x+=Math.cos(p.v)*p.r*dt;p.y+=Math.sin(p.v)*p.r*dt;p.t-=dt}particles=particles.filter(p=>p.t>0)
if(elapsed>until||online)$('notice').textContent=''
if(Math.floor(elapsed*10)!==Math.floor((elapsed-dt)*10))hud()
}
if(['count','ready','run'].includes(mode))draw()
requestAnimationFrame(frame)
}
initSquad();draw();requestAnimationFrame(frame)
try{$('pilot').value=localStorage.riftPilot||''}catch{}
const lesson=$('lesson')
function guide(){
 $('menu').hidden=true;$('guide').hidden=false;mode='guide'
 if(!lesson.src&&!lesson.dataset.loading){
  lesson.dataset.loading='1'
  lesson.preload='auto'
  fetch('./guide.mp4').then(r=>{if(!r.ok)throw Error();return r.blob()})
   .then(blob=>{lesson.src=URL.createObjectURL(new Blob([blob],{type:'video/mp4'}))})
   .catch(()=>{lesson.src='./guide.mp4'})
 }
}
$('watchGuide').onclick=guide
$('closeGuide').onclick=()=>{
 lesson.pause();$('guide').hidden=true
 if(location.search.includes('guide='))history.replaceState(null,'',location.pathname)
 home()
}
for(const button of $('chapters').children)button.onclick=()=>{
 lesson.currentTime=Number(button.dataset.at);lesson.play().catch(()=>{})
}
lesson.onerror=()=>{$('videoHelp').textContent='تعذّر تشغيل الفيديو. الشرح المكتوب متاح في سجلّي ومهمّاتي.'}
if(new URLSearchParams(location.search).get('guide')==='1'&&mode==='menu')guide()
