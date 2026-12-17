const cv=document.querySelector('canvas'),c=cv.getContext('2d'),bg=new Image,art=new Image
const crewA=new Image,crewB=new Image
crewA.src='crewA.png';crewB.src='crewB.png'
const motion=new Image;motion.src='motion.png';let stride=0,velocity=0,lean=0,earLag=0,recoil=0;
bg.src='bg.png';art.src='art.png';c.scale(2,2)
let state='intro',level=1,t,x,target,atk,lv,rate,cd,wave,units,shots,drops,fx,keys={},drag,notice,until,kills
const colors=['#8eff44','#dd9fff','#73dfff','#ffd44b','#ff5650']
// 每阶段的基础血量、主奖励和数值。
const waves=[
 [50,0],[80,3,1],[120,2,12],[180,1,1.08],
 [240,0],[320,3,1],[400,2,12],[530,0],
 [680,1,1.08],[840,3,1],[1050,0],[1280,2,12],
 [1500,3,1],[1750,1,1.08],[2150,0],[2550,2,12]
]
// 只根据出生血量定价，常规和补位共用；打残后不会降档。
function fixedGain(hp){
 return 1+[32,72,155,320,640,1150,2000,3000].filter(min=>hp>=min).length
}
const stages=[
 ['生产车间',99200],['装配区',112000],['员工食堂',114000],['质检通道',119000],['黑厂大门',125000]
]
// 编号、名称、首关、唯一掉落、图集行号、粒子色。7 保留给面包。
const roster=[
 [2,'黑厂员工',1,0,-1,'#edaa69','黑厂里的普通员工，单休'],[4,'0皇',1,2,1,'#70baff','超级玉玉症'],
 [1,'墙角',1,1,-1,'#df6151','表面上是条子，背地里有地下室'],[5,'黑厂小组长',1,3,-1,'#ffbd45','能管理10个黑厂员工'],
 [3,'ks',2,0,0,'#ffeddf','西葫芦仙人'],[6,'阿翔',2,2,6,'#ffc116','乡毋宁...'],
 [8,'ma',3,4,2,'#86aaa7','猪肉铺开张...'],[9,'sanye',3,1,5,'#ffc982','富哥'],
 [10,'1778',4,2,7,'#518bed','大蚝仙人'],[11,'18',4,1,9,'#ae9e8d','巨大现充'],
 [12,'喵次',5,3,10,'#cfcfcf','伪人'],[13,'琴琴琴叶',5,3,3,'#fe89ac','双开门冰箱']
].map(([id,name,stage,item,row,color,description])=>({id,name,stage,item,row,color,description}))
const byId=Object.fromEntries(roster.map(r=>[r.id,r]))
const lootNames=['西葫芦 · 攻击增加','绿豆汤 · 攻击倍率','绿色钞票 · 射速提升','旋转狗狗 · 武器升级','猪肉 · 攻击 −20%']
const lastLevel=stages.length
const saveKey='crazyRabbit.cleared.v1'
function loadProgress(){
 try{
 const n=Number(localStorage.getItem(saveKey))
 if(Number.isInteger(n)&&n>=0&&n<=lastLevel)return n
 }catch{}
 return 0
}
let cleared=loadProgress(),lockHint='',hintUntil=0,openingTime=0
function clearStage(){
 if(level!==cleared+1)return
 cleared=level
 try{localStorage.setItem(saveKey,String(Math.max(loadProgress(),cleared)))}catch{}
}
function startOpening(){
 openingTime=0;drag=null;keys={};state='opening'
}
function endOpening(){
 keys={};drag=null;state='intro'
}


const hitMargin=.018
const inRange=a=>a.z<.98
let banners=[],finale=null,defeat=null
function enemy(at,hp,id,value){
 const item=byId[id].item
 hp=Math.round(hp)
 if(item===0)value=fixedGain(hp)+(id===3?2:0)
 return {at,hp,id,item,value}
}
function mainEnemy(n,j,at,hp,item,value){
 if(item===0)return enemy(at,hp,n>=2&&j>0?3:2)
 if(item===1)return enemy(at,hp*1.19,n>=3&&j!==8?9:1,value)
 if(item===2)return enemy(at,hp*1.06,n>=4&&j===11?10:n>=2&&j!==2?6:4,value)
 return enemy(at,hp*1.18,n===5&&(j===5||j===12)?12:5,1)
}
const stageHP=(n,j)=>waves[j][0]*(n===1 ? .90 : .92)*(1+.035*j)*(1+Math.max(0,j-3)*(n===1 ? .022 : .024))
function lightDog(at,n,j,rand){
 return enemy(at,stageHP(n,j)*(.46+rand()*.32),2)
}
const extras=[
 [0,1.4,3.4,2.6,0,2.9,2.4,3.2,2.6,0,3.1,2.4,2.9,2.6,0,3.3],
 [1.5,0,3.1,2.8,3.4,2.5,3.2,0,2.6,3.3,2.8,3.2,0,2.9,3.2,3.4]
]
const bossAt=48
let schedule=[]
function makeSchedule(n,rand=Math.random){
 const range=(a,b)=>a+(b-a)*rand()
 // 独立生成时间线，短连发之后也不设置休息波。
 const times=[0], cap=n===1?1.12:1.07
 while(times.at(-1)<bossAt-cap){
 const last=times.at(-1)
 const burst=last>2&&last-times.at(-2)>.65&&rand()<(n===1 ? .16 : .20)
 times.push(last+(burst?range(.15,.43):range(cap-.37,cap)))
 }
 // 每三秒的成长阶段保留主奖励，穿插轻敌与高血量目标。
 const events=[]
 for(let j=0;j<waves.length;j++){
 const slots=times.filter(t=>Math.floor(t/3)===j)
 const [,item,value]=waves[j],hp=stageHP(n,j)
 const main=j<2?0:Math.floor(rand()*Math.min(2,slots.length))
 const m=extras[n===1?0:1][j]
 const tough=m?slots.length-1:-1
 const primary=main===tough?0:main
 for(let k=0;k<slots.length;k++){
 const at=slots[k]
 if(k===primary)events.push(mainEnemy(n,j,at,hp,item,value))
 else if(n===5&&k===tough&&j===10)events.push(enemy(at,99999,13,1))
 else if(n>=3&&k===tough&&[4,9,14].includes(j))events.push(enemy(at,hp*.83,8,20))
 else if(k===tough&&m>2)events.push(enemy(at,hp*m*1.26,n>=4&&m>=3?11:1,m>=3?1.10:1.09))
 else if(k===tough)events.push(enemy(at,hp*m,4,15))
 else events.push(lightDog(at,n,j,rand))
 }
 }
 // 连续横坐标。只减少同时同位置的贴图重叠，允许封路和同侧追兵。
 for(let i=0;i<events.length;i++){
 const a=events[i]
 let best=-1
 for(let k=0;k<20;k++){
 const l=i?range(-1.08,1.08):range(-.22,.22)
 let score=1
 for(let p=i-1;p>=0&&a.at-events[p].at<1.15;p--){
 const prev=events[p]
 score=Math.min(score,Math.hypot((a.at-prev.at)/1.15,(l-prev.l)/.82))
 }
 if(score>best){best=score;a.l=l}
 if(score>=1)break
 }
 }
 return events
}
const rewardText=(i,v)=>['攻击 +'+v,'攻击 ×'+v,'射速 +'+v+'%','武器 Lv.+'+v,'攻击 −'+v+'%'][i]
function reset(n){
 defeat=null;banners=[];finale=null;schedule=makeSchedule(n);stride=velocity=lean=earLag=recoil=0;level=n;t=cd=wave=until=kills=0;x=target=225;atk=10;lv=rate=1;units=[];shots=[];drops=[];fx=[];state='play';drag=null
}
// 仅在普通敌人入场时加血，掉落按原基础血量结算。
function spawnMob(a){
 const factor=t<12 ? 1.15 : t<30 ? 1.20 : 1.25
 spawn(a.l,a.id===13?99999:Math.round(a.hp*factor),a.id,a.item,a.value)
}
function spawn(l,hp,id,item,value){
 units.push({l,hp,max:hp,id,item,value,z:0,hit:0})
}
function msg(s){notice=s;until=t+1}
function shatter(a){
 const palette=a.id===1?['#bc9982','#e33c20','#ffbe58','#f5dfbe']:['#de9a56','#a6633c','#ffdbab','#fff1d6']
 if(byId[a.id])palette[1]=byId[a.id].color
 const scale=.55+.55*a.z
 for(let i=0;i<32;i++){
 const angle=i*2.4,r=(50+Math.random()*155)*scale
 fx.push({x:pos(a)+Math.cos(angle)*13*scale,y:Y(a)-39*scale+Math.sin(angle)*15*scale,
 v:Math.cos(angle)*r,w:Math.sin(angle)*r-55,life:.24+Math.random()*.22,
 size:(4+Math.random()*6)*scale,col:palette[i%4]})
 }
}
function burst(a,col){
 for(let j=0;j<20;j++)fx.push({x:pos(a),y:Y(a)-22,v:Math.random()*220-110,w:-Math.random()*180,life:.48,col})
}
function gain(a){
 let i=a.item
 if(i===0)atk+=a.value
 if(i===1)atk=Math.round(atk*a.value)
 if(i===2)rate+=a.value/100
 if(i===3){if(lv<5)lv++;else{atk+=100;a.label='满级  攻击 +100'}}
 if(i===4){atk=Math.max(1,Math.round(atk*(1-a.value/100)));a.label='ma的猪肉太油腻了！'}
 burst(a,colors[i]);banners.push({start:Math.max(t,(banners.at(-1)?.start??-1)+.32),label:a.label,i,x})
}
const Y=a=>146+450*a.z*(.55+.45*a.z),pos=a=>225+a.l*(67+79*a.z)
function tick(d){
 if(state==='opening'){
 openingTime+=d
 if(openingTime>=12.8)endOpening()
 return
 }
 if(state==='knockout'){
 defeat.age+=d
 if(defeat.age>=2.85)state='fail'
 return
 }
 if(state==='finish'){finale.age+=d;if(finale.age>=2.35){clearStage();state='win'};return}
 if(state!=='play')return
 t+=d;cd-=d
 if(keys.ArrowLeft||keys.a)target-=380*d
 if(keys.ArrowRight||keys.d)target+=380*d
 target=Math.max(35,Math.min(415,target));const gap=target-x
 velocity+=(Math.max(-570,Math.min(570,gap*28))-velocity)*(1-Math.exp(-36*d))
 const dx=Math.sign(velocity)===Math.sign(gap)&&Math.abs(velocity*d)>Math.abs(gap)?gap:velocity*d
 x=Math.max(35,Math.min(415,x+dx))
 stride+=Math.abs(dx)*.041
 // 身体随实际速度反向压重心，耳尖稍后跟随。
 const drive=Math.tanh(dx/d/350)
 lean+=(drive-lean)*(1-Math.exp(-(drive*lean<0?24:16)*d))
 earLag+=(lean-earLag)*(1-Math.exp(-10*d))
 recoil*=Math.exp(-32*d)
 while(wave<schedule.length&&t>=schedule[wave].at){
 const a=schedule[wave++]
 spawnMob(a)
 }
 if(wave===schedule.length&&t>=bossAt){wave++;spawn(0,stages[level-1][1],7,null);msg('警报  ·  巨型面包')}
 if(cd<=0){
 recoil=1;cd=1/(7*rate)
 for(let i=0;i<lv;i++)shots.push({l:(x-225)/146+(i-(lv-1)/2)*.18,z:.88})
 }
 for(let a of units){
 a.z+=d/(a.id===7?12:4.7);a.hit-=d
 if(a.z>=.97&&a.z<1.09&&(a.id===7||Math.abs(pos(a)-x)<53)){startDefeat(a);return}
 }
 for(let b of shots){
 b.z=Math.max(0,b.z-d*1.65)
 let a=units.find(a=>!a.remove&&inRange(a)&&b.z<=a.z+hitMargin&&b.z>=a.z-(a.id===7?.36:.12)&&(a.id===7||Math.abs(a.l-b.l)<.32))
 if(!a)continue
 b.z=-1;a.hp-=atk;a.hit=.055
 if(a.hp<=0){
 kills++
 if(a.id===7){startFinale(a);return}
 a.remove=true
 shatter(a)
 if(a.item!=null)drops.push({...a,label:rewardText(a.item,a.value)})
 }
 }
 // 清场后立即补一个基础目标，不提前发放下阶段的成长奖励。
 if(wave<=schedule.length&&t<bossAt&&!units.some(a=>!a.remove&&a.z<.98)){
 const stage=Math.min(15,Math.floor(t/3))
 const side=target>=225?-1:1
 const dog=lightDog(t,level,stage,Math.random)
 spawnMob({...dog,l:side*(.36+Math.random()*.7)})
 }
 units=units.filter(a=>!a.remove&&a.z<1.4);shots=shots.filter(b=>b.z>0)
 drops=drops.filter(a=>{a.z+=d/4.8
 if(a.z>.84&&a.z<1.1&&Math.abs(pos(a)-x)<(a.item===4?42:66)){gain(a);return false}return a.z<1.35})
 fx=fx.filter(f=>{f.x+=f.v*d;f.y+=f.w*d;f.w+=500*d;return(f.life-=d)>0})
}
function text(s,x,y,size,col='white'){
 c.font='900 '+size+'px "Microsoft YaHei",sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=size*.17;c.strokeStyle='#090908';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)
}
function sprite(i,x,y,w,h=w){
 c.drawImage(art,i%3*418,Math.floor(i/3)*418,418,418,x-w/2,y-h/2,w,h)
}
function panel(x,y,w,h){
 c.fillStyle='#141517ef';c.strokeStyle='#917c65';c.lineWidth=2;c.beginPath();c.roundRect(x,y,w,h,6);c.fill();c.stroke()
 for(let i of [x+5,x+w-6])for(let j of [y+5,y+h-6]){c.fillStyle='#ada79e';c.fillRect(i,j,2,2)}
 for(let i=0;i<3;i++){c.fillStyle='#dfa438';c.fillRect(x+w-34+i*8,y+h-4,5,4)}
}
function draw(){
 if(state==='opening'){drawOpening(openingTime);return}
 if(state==='intro'){drawTitle();return}
 c.drawImage(bg,0,0,450,800)
 for(let i=0;i<31;i++){
 let q=(i+t*6)%31/31,y=145+660*q*q,w=60+(y-145)*.46
 c.fillStyle='#0003';c.fillRect(225-w,y,2*w,q*2)}
 for(let b of shots){
 c.save();c.shadowColor=c.fillStyle=['','#6adfff','#58baff','#ed72ff','#ff9a42','#ffda47'][lv];c.shadowBlur=14;c.fillRect(pos(b)-2,Y(b)-10,4,13);c.fillStyle='white';c.fillRect(pos(b)-1,Y(b)-9,2,10);c.restore()}
 const labels=[]
 for(let a of [...units].reverse()){
 let boss=a.id===7,w=boss?160+a.z*405:61+65*a.z,u=pos(a),v=Y(a),h=boss?w*.65:w
 c.save();if(a.hit>0)c.filter='brightness(1.6)'
 if(boss){
 let kick=Math.max(0,a.hit)*100
 sprite(7,u+kick,v-h*.38-kick,w,h)
 if(kick>0&&fx.length<50)fx.push({x:u+(Math.random()-.5)*w*.68,y:v-h*.3,v:Math.random()*100-50,w:-90,life:.32,col:'#e9ae65'})
 }else pose(a.id,Math.floor(t*(a.id===1?9:11)+a.l+2)%4,u,v-h*.38-(a.hit>0?4:0),w);c.restore()
 if(inRange(a))labels.push({hp:a.hp,u,y:Math.max(86,v-h*.9),size:boss?31:18+10*a.z,boss})
 if(boss&&inRange(a)){c.fillStyle='#3c1917';c.fillRect(55,53,340,8);c.fillStyle='#ff4935';c.fillRect(55,53,340*a.hp/a.max,8)}
 }
 // 近处血量优先，拥挤时只移动文字，不改变队形和碰撞。
 const placed=[]
 for(const p of labels.reverse()){
 p.width=String(p.hp).length*p.size*.68+8
 for(const q of placed){
 if(Math.abs(p.u-q.u)<(p.width+q.width)/2&&Math.abs(p.y-q.y)<Math.max(p.size,q.size)+3)p.y=q.y-q.size-4
 }
 p.y=Math.max(70,p.y)
 placed.push(p)
 text(p.hp,p.u,p.y,p.size,p.boss?'#ffbb55':'white')
 }
 for(let a of drops){
 let u=pos(a),v=Y(a)-25+4*Math.sin(6*t),i=a.item,w=(i===0?36+a.value*3.8:67)*(.72+.35*a.z)
 c.save();c.shadowColor=colors[i];c.shadowBlur=22;if(i===3){
 c.translate(u,v);c.strokeStyle='#fff4be';c.lineWidth=2
 const ring=start=>{c.beginPath();c.ellipse(0,0,w*.66,w*.16,-.42,start,start+Math.PI);c.stroke()}
 ring(Math.PI)
 // 与普通狗共用跑步图集的收腿帧，平面旋转保持轮廓。
 c.save();c.rotate(t*3.4);pose(2,1,0,0,w*1.12);c.restore()
 ring(0)
 }else if(i===4){text("🥩",u,v+17,45)}else sprite(i+3,u,v,w);c.restore()
 text(a.label,Math.max(55,Math.min(395,u)),v-w*.5,17,colors[i])}
 if(state!=='knockout'&&state!=='fail')rabbit()
 for(let f of fx){const size=f.size?f.size*Math.min(1,f.life*5):4;c.fillStyle=f.col;c.fillRect(f.x,f.y,size,size)}
 panel(9,9,378,32);panel(395,9,46,32);text('0'+level,33,32,20);text('Ⅱ',418,31,17)
 let g=c.createLinearGradient(58,0,354,0);['cyan','lime','yellow','orangered'].forEach((s,i)=>g.addColorStop(i/3,s))
 c.fillStyle=g;c.fillRect(58,19,296*Math.min(1,t/48),12);sprite(7,365,25,33)
 panel(12,710,150,77);text('攻击 '+atk,87,740,21);text(['','手枪','冲锋枪','步枪','机枪','加特林'][lv]+'  Lv.'+lv,87,772,17,'#ffd77d')
 if(t<until)text(notice,310,680,24,'#ffda69')
 if(state==='knockout'){drawDefeat();return}
 if(state==='finish'){drawFinale();return}
 if(state==='play'){drawGains();return}
 c.fillStyle='#05060880';c.fillRect(0,0,450,800)
 panel(40,202,370,355)
 if(state==='fail'&&defeat.boss)rabbitCake(225,330,1.04);else sprite(8,225,284,145)
 if(state==='intro'||state==='pause'||state==='fail')drawMenu()
 text({intro:'疯狂大兔',pause:'暂停',win:level<lastLevel?'车间突破':'逃离黑厂',fail:defeat?.boss?'大兔被压扁了':'被抓回工位'}[state],225,399,39,'#ffd675')
 text(state==='intro'?'左右拖动 / ← →   ·   自动射击，注意躲避':state==='fail'&&defeat.boss?'面包剩余 '+defeat.remaining+'%   ·   武器 Lv.'+lv:'第 '+level+' 关    击败 '+kills+'    攻击 '+atk,225,437,17)
 panel(98,469,254,57);text({intro:'开 始 逃 离',pause:'继续游戏',win:level<lastLevel?'进入第 '+(level+1)+' 关':'重新挑战',fail:'再逃一次'}[state],225,506,23,'#ffc34e')
}
function action(){
 if(state==='opening'){endOpening();return}

 if(state==='finish'||state==='knockout')return;if(state==='pause')state='play';else if(state==='play')state='pause';else reset(state==='win'?level%lastLevel+1:level)}
cv.onpointerdown=e=>{
 let r=cv.getBoundingClientRect(),u=(e.clientX-r.left)*450/r.width,v=(e.clientY-r.top)*800/r.height
 if(state==='opening'){if(u>342&&v<74)endOpening();return}
 if(state==='intro'||state==='pause'||state==='fail'){
 if(state==='intro'&&v>706&&v<776&&u>140&&u<310){startOpening();return}
 if(v>=642&&v<=704&&u>=109&&u<=341){showGuide();return}
 if(v>=570&&v<=631){
 const selected=Math.floor((u-45)/72)+1
 if(selected>=1&&selected<=lastLevel){
 if(selected>cleared+1){lockHint='通过第 '+(selected-1)+' 关后解锁';hintUntil=performance.now()+1600;return}
 if(selected!==level){hintUntil=0;reset(selected);state='intro'}
 }
 return
 }
 if(state!=='fail'&&(v<458||v>540))return
 }
 if(state!=='play'||u>386&&v<58){action();return}
 cv.setPointerCapture(e.pointerId);drag=e.clientX;target=u}
cv.onpointermove=e=>{if(drag!=null)target=(e.clientX-cv.getBoundingClientRect().left)*450/cv.clientWidth}
cv.onpointerup=cv.onpointercancel=()=>drag=null
onkeydown=e=>{keys[e.key]=true;if(!e.repeat&&[' ','Escape','Enter'].includes(e.key))action()}
onkeyup=e=>keys[e.key]=false
onblur=()=>{keys={};drag=null;if(state==='play')state='pause'}
reset(Math.min(lastLevel,cleared+1));startOpening()
let last=0
function frame(now){let dt=Math.min(.1,(now-last)/1000);last=now
while(dt>0){tick(Math.min(dt,.01));dt-=.01}draw();requestAnimationFrame(frame)}
Promise.all([worker.decode(),crewA.decode(),crewB.decode(),motion.decode(),bg.decode(),art.decode()]).then(()=>requestAnimationFrame(frame))




function pose(row,f,u,v,w){
 return renderPose(c,row,f,u,v,w)
}
function renderPose(c,row,f,u,v,w){
 if(row!==0&&row!==1&&row!==2)return drawCrew(c,row,f,u,v,w)
 const sy=[0,360,674,934][row],sh=[354,307,245,320][row]
 const cx=[[159,468,784,1090],[162,476,791,1101],[165,467,790,1094],[161,472,783,1094]][row][f]
 const sw=row===0?270:292
 c.drawImage(motion,cx-sw/2,sy,sw,sh,u-w*sw/640,v-w*sh/640,w*sw/320,w*sh/320)
}


// 从同一张站姿分出耳、腿与躯干。关节处重叠，避免步态切换导致耳朵瞬移。
function rabbit(){
 const walk=Math.min(1,Math.abs(lean)*1.5),step=Math.sin(stride)*walk
 const breath=Math.sin(t*3.6),sway=-lean*.213+step*.012
 c.save();c.translate(x,631)
 c.fillStyle='#0007';c.beginPath();c.ellipse(0,0,34,6,0,0,Math.PI*2);c.fill()
 c.scale(.39,.39);c.translate(-468,-340)
 function part(ax,ay,w,h,px,py,angle,dy=0,offset=0){
 c.save();c.translate(px+offset,py+dy);c.rotate(angle)
 c.drawImage(motion,ax,ay,w,h,ax-px,ay-py,w,h);c.restore()
 }
 for(const side of [-1,1]){
 let lift=Math.max(0,step*side)
 const reach=-side*Math.cos(stride)*lean
 part(side<0?370:468,274,98,76,468+side*42,286,-reach*.21-side*lift*.12,-lift*20,reach*11+side*walk*3)
 }
 c.translate(468+step*3,291+breath*2+walk*5-Math.abs(step)*5);c.rotate(sway);c.translate(-468,-291)
 for(const side of [-1,1])
 part(side<0?370:466,0,96,118,468+side*30,109,(lean-earLag)*.21-earLag*.035+side*(.025*breath+.045*step))
 part(334,103,275,199,468,280,0,recoil*2)
 // 枪口闪光与脚步周期独立。
 if(recoil>.08){
 c.globalAlpha=recoil;c.fillStyle='#ffda79'
 c.beginPath();c.moveTo(569,189);c.lineTo(603,184);c.lineTo(569,179);c.fill()
 c.fillStyle='#fff';c.fillRect(568,182,17,4)
 c.fillStyle='#ffba44';c.fillRect(563+30*(1-recoil),147+18*recoil,8,4)
 }
 c.restore()
}




function halo(cx,cy,r,col,alpha){
 c.save();c.globalAlpha*=alpha
 const glow=c.createRadialGradient(cx,cy,0,cx,cy,r)
 glow.addColorStop(0,'#fff');glow.addColorStop(.24,col);glow.addColorStop(1,col+'00')
 c.fillStyle=glow;c.fillRect(cx-r,cy-r,r*2,r*2);c.restore()
}
function rays(cx,cy,r,angle,col){
 c.save();c.translate(cx,cy);c.rotate(angle);c.fillStyle=col
 for(let j=0;j<24;j++){
 c.rotate(Math.PI/12);c.beginPath();c.moveTo(25,-2);c.lineTo(r*(.72+.28*Math.cos(j*13)),0);c.lineTo(25,3);c.fill()
 }
 c.restore()
}
function drawGains(){
 banners=banners.filter(b=>t-b.start<.94)
 for(const b of banners){
 const a=t-b.start
 if(a<0)continue
 const col=colors[b.i],fade=Math.min(1,(.94-a)*3.6),rise=Math.max(0,a-.26)*15
 c.save();c.globalAlpha=fade
 c.shadowColor=col;c.shadowBlur=14
 if(a<.5){
 c.save();c.globalAlpha*=1-a*2;c.strokeStyle=col;c.lineWidth=5
 for(let i=0;i<2;i++){
 c.beginPath();c.ellipse(b.x,605-i*42*a,26+a*(230+i*80),12+a*65,-.09,0,Math.PI*2);c.stroke()
 }
 c.restore()
 }
 c.translate(b.i===4?115:92,678-rise)
 const scale=.68+.12*Math.sin(a*22)*Math.exp(-a*7)
 c.scale(scale,scale)
 c.save();c.scale(1,.29);halo(0,0,99,col,.34)
 c.save();c.globalAlpha*=.6*(1-a);rays(0,0,155,a*.6,col);c.restore();c.restore()
 c.rotate(-.07)
 const band=c.createLinearGradient(-178,0,178,0)
 band.addColorStop(0,'#10101000');band.addColorStop(.5,'#080807ed');band.addColorStop(1,'#10101000')
 c.fillStyle=band;c.fillRect(-178,-24,356,48)
 c.fillStyle=col;c.fillRect(-107,-25,183,2);c.fillRect(-81,23,194,2)
 text(b.label,0,13,b.i===4?24:34,col)
 c.restore()
 }
}
function startFinale(a){
 const w=160+a.z*405
 finale={age:0,y:Y(a)-w*.65*.38,w,crumbs:[]}
 for(let i=0;i<95;i++){
 const theta=Math.random()*Math.PI*2,speed=110+Math.random()*420
 finale.crumbs.push({vx:Math.cos(theta)*speed,vy:Math.sin(theta)*speed-200,
 size:2+Math.random()*9,spin:Math.random()*16-8,color:['#ffedb3','#fdba44','#c96c19','#fff9db'][i%4]})
 }
 shots=[];units=[];drops=[];fx=[];banners=[];until=0;recoil=0;state='finish'
}
function drawFinale(){
 const {age:a,y,w,crumbs}=finale,h=w*.65,p=a-.34
 c.save()
 if(p<0){
 const k=a/.34
 c.filter='brightness('+(1+1.8*k)+')'
 sprite(7,225+Math.sin(a*100)*8*k,y,w*(1+.14*k),h*(1+.14*k))
 c.filter='none';rays(225,y,230*k,a,'#ffeb99');c.restore();return
 }
 c.globalAlpha=Math.max(0,1-p*.88)
 halo(225,y,115+p*350,'#ffb131',.9)
 rays(225,y,130+p*650,p,'#fff5ae')
 c.strokeStyle='#fff6ba';c.lineWidth=6;c.beginPath();c.arc(225,y,35+540*p,0,Math.PI*2);c.stroke()
 // 从面包原图切出碎块，沿各自的抛物线散开。
 for(let i=0;i<20;i++){
 const col=i%5,row=Math.floor(i/5),f=crumbs[i]
 c.save();c.translate(225+(col-2)*(w/5+110*p)+f.vx*p*.4,y+(row-1.5)*h/4+f.vy*p+530*p*p)
 c.rotate(f.spin*p);c.drawImage(art,418+col*83.6,836+row*104.5,83.6,104.5,-w/10,-h/8,w/5,h/4);c.restore()
 }
 c.globalAlpha=Math.min(1,(2-p)*1.6)
 for(const f of crumbs){
 c.save();c.translate(225+f.vx*p,y+f.vy*p+400*p*p);c.rotate(f.spin*p)
 c.fillStyle=f.color;c.fillRect(0,0,f.size,f.size*.7);c.restore()
 }
 if(p>.42){
 c.globalAlpha=Math.min(1,(p-.42)*4,(2.02-p)*3)
 c.shadowBlur=16;c.shadowColor='#ec7d14'
 text('面包粉碎！',225,368,44,'#ffdc79')
 text(stages[level-1][0]+'已突破',225,408,21)
 }
 c.restore()
}

function startDefeat(a){
 defeat={age:0,remaining:Math.ceil(100*a.hp/a.max),boss:a.id===7,id:a.id,origin:x,hitX:pos(a)}
 state='knockout';drag=null;recoil=0;keys={};until=0
 units=[];shots=[];fx=[];drops=[];banners=[]
}
// 直接压扁角色图集中的持枪大兔，脚底锚点固定。
function rabbitCake(u,v,k,press=1){
 const w=(142+300*press)*k,h=(142-78*press)*k
 c.save()
 c.fillStyle='#0009';c.beginPath();c.ellipse(u,v,w*.29,7*k,0,0,Math.PI*2);c.fill()
 sprite(8,u-w*.035,v-h*.48,w,h)
 c.restore()
}
function overtimeStamp(p){
 const scale=1+Math.pow(Math.max(0,1-p/.18),2)*2.1
 c.save();c.translate(225,303+Math.sin(p*74)*8*Math.exp(-9*p));c.rotate(-.14);c.scale(scale,scale)
 c.globalAlpha=Math.min(1,p*9)
 c.fillStyle='#f2dfb8';c.fillRect(-139,-56,278,112)
 c.strokeStyle=c.fillStyle='#b62218';c.lineWidth=5;c.strokeRect(-131,-48,262,96)
 c.lineWidth=1;c.strokeRect(-125,-42,250,84)
 c.textAlign='center';c.font='900 16px Microsoft YaHei,sans-serif';c.fillText('★   中 山 黑 厂   ·   人 事 部   ★',0,-19)
 c.font='900 45px Microsoft YaHei,sans-serif';c.fillText('加 班 批 准',0,28)
 c.restore()
}
function drawDefeat(){
 const {age:a,boss,id,origin,hitX}=defeat
 const dir=origin>225?-1:1
 c.save()
 c.fillStyle='rgba(13,5,2,'+Math.min(.46,a*.6)+')';c.fillRect(0,0,450,800)
 if(boss){
 const fall=Math.min(1,a/.46),rise=Math.max(0,Math.min(1,(a-.64)/.48))
 const press=Math.min(1,Math.max(0,(a-.23)/.23))**2
 const u=origin+(225-origin)*Math.min(1,press*.45+rise*.55)
 const v=631-rise*46
 if(a<.12)rabbit()
 else rabbitCake(u,v,1+(1-press)*.16*Math.sin(Math.min(1,(a-.12)/.11)*Math.PI),press)
 if(rise<1)sprite(7,225+Math.sin(a*94)*4,325+fall*fall*174-rise*740,563,366)
 if(a>.44&&a<1.02){
 const p=(a-.44)/.58
 c.save();c.globalAlpha=1-p;rays(origin,585,210*p,.12,'#ffd05e')
 text('啪叽！',225,464-62*p,46,'#ffd459');c.restore()
 }
 }else{
 const p=Math.min(1,a/.88),u=origin+(225-origin)*p
 const v=568-250*4*p*(1-p)+Math.sin(Math.max(0,a-.88)*17)*-27*Math.exp(-6*Math.max(0,a-.88))
 const k=132+60*Math.sin(p*Math.PI)
 if(a<.66)pose(id,Math.floor(a*10)%4,hitX,528+530*a*a,128)
 c.save();c.translate(u,v);c.rotate(dir*p*Math.PI*2.5);sprite(8,0,0,k);c.restore()
 if(a<.4){c.save();c.globalAlpha=1-a/.4;rays(origin,548,90+a*440,a,'#ffd76a');c.restore()}
 if(a>.75)for(let i=0;i<3;i++){
 const angle=a*5+i*2*Math.PI/3
 text('★',225+Math.cos(angle)*63,501+Math.sin(angle)*12,19,'#ffdf59')
 }
 }
 if(a>.94)text(boss?'新产品上市 · 原味大兔饼':'下班申请已驳回',225,419,26,'#ffdf95')
 if(a>1.49)overtimeStamp(a-1.49)
 c.restore()
}





function drawCrew(c,id,f,u,v,w){
 const def=byId[id]
 if(id===5){
 renderPose(c,2,f,u,v,w)
 const eye=[107,424,735,1051][f],cx=[165,467,790,1094][f]
 c.save()
 c.translate(u+(eye-cx)*w/320,v+([747,748,738,749][f]-796.5)*w/320)
 c.scale(w/320,w/320)
 const light=c.createRadialGradient(0,0,0,0,0,43)
 for(const [stop,col] of [[0,'#fff'],[.16,'#fffabc'],[.35,'#ffb03cde'],[.68,'#ff741972'],[1,'#ff550000']])light.addColorStop(stop,col)
 c.fillStyle=light;c.fillRect(-43,-43,86,86);c.scale(1,.13);c.fillRect(-43,-43,86,86);c.restore()
 return
 }
 const row=def.row,im=row<5?crewA:crewB,sw=im.width/4,sh=im.height/(row<5?5:6)
 if(id===6){
 c.save();c.fillStyle='#ffb600';c.strokeStyle='#080602';c.lineWidth=w*.025
 c.beginPath();c.arc(u,v-w*.018,w*.432,0,Math.PI*2);c.fill();c.stroke();c.restore()
 w*=.89
 }
 c.drawImage(im,f*sw+2,(row<5?row:row-5)*sh+2,sw-4,sh-4,u-w/2,v-w/2,w,w)
}
function drawMenu(){
 panel(41,563,368,74)
 for(let i=1;i<=lastLevel;i++){
 const center=81+(i-1)*72,active=i===level
 const locked=i>cleared+1
 c.fillStyle=locked?'#202125':active?'#efb43b':'#333337'
 c.fillRect(center-29,578,58,44)
 if(locked){
 c.save();c.strokeStyle=c.fillStyle='#898785';c.lineWidth=2.2
 c.beginPath();c.arc(center,596,5,Math.PI,0);c.stroke()
 c.fillRect(center-8,596,16,11);c.fillStyle='#292828';c.fillRect(center-1,599,2,5)
 c.restore();text('0'+i,center,620,11,'#aaa59d')
 }else{
 text('0'+i,center,608,22,active?'#fff6dc':'#b8b5ac')
 if(i<=cleared)text('✓',center+19,591,13,'#93ffba')
 }
 }
 text(performance.now()<hintUntil?lockHint:stages[level-1][0]+'   /   '+(level*2+2)+' 种敌人',225,552,16,'#ffdb8e')
 if(state==='intro'){text('↻  重播序幕',225,742,16,'#d4c6ae')}
 panel(110,649,230,46)
 text('黑厂员工图鉴',225,679,19)
}
function showGuide(){
 const list=roster.map(r=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=168
 const loot=r.id===3?'大西葫芦 · 攻击增加':r.id===13?'旋转狗狗 · 血量 99999':lootNames[r.item]
 return {...r,canvas,loot}
 })
 const dialog=openGuide(list,level)
 function animate(){
 const f=Math.floor(performance.now()/125)%4
 for(const entry of list){
 const ctx=entry.canvas.getContext('2d');ctx.clearRect(0,0,168,168)
 renderPose(ctx,entry.id,f,84,84,162)
 }
 }
 animate()
 const timer=setInterval(animate,125)
 dialog.addEventListener('close',()=>clearInterval(timer),{once:true})
}


function drawTitle(){
 c.save()
 const steel=c.createRadialGradient(225,260,20,225,310,480)
 steel.addColorStop(0,'#45505a');steel.addColorStop(.58,'#1b2229');steel.addColorStop(1,'#090b0f')
 c.fillStyle=steel;c.fillRect(0,0,450,800)
 for(let y=0;y<800;y+=32){
 c.fillStyle='#0004';c.fillRect(0,y,450,2);c.fillStyle='#ffffff0b';c.fillRect(0,y+2,450,1)
 }
 for(let y of [16,772]){
 c.fillStyle='#0c0c0d';c.fillRect(0,y,450,13)
 for(let x=-10;x<475;x+=34){
 c.save();c.translate(x,y);c.transform(1,0,-.72,1,0,0);c.fillStyle='#d99a38';c.fillRect(0,0,17,13);c.restore()
 }}
 const pulse=Math.sin(performance.now()/550)
 halo(225,236,164,'#f5992d',.27)
 ellipseShadow()
 sprite(8,225,199+pulse*1.6,300)
 c.save();c.translate(225,386);c.rotate(-.055)
 text('疯狂大兔',0,6,70,'#a74913');text('疯狂大兔',0,0,70,'#ffcd56')
 c.restore()
 text('左右拖动  /  ← →     自动射击',225,435,17,'#eee5d8')
 panel(98,469,254,57)
 c.fillStyle='#f8b93c';c.fillRect(105,475,240,44)
 c.fillStyle='#21170b';c.font='900 23px "Microsoft YaHei",sans-serif';c.textAlign='center';c.fillText('开 始 逃 离',225,506)
 drawMenu()
 c.restore()
 function ellipseShadow(){
 c.fillStyle='#0008';c.beginPath();c.ellipse(225,333,100,13,0,0,Math.PI*2);c.fill()
 }
}
