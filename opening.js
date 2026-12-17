const worker=new Image();worker.src='worker.png'
// 开场独立时间轴，战斗时钟在演出结束后才启动。
function drawOpening(s){
 const clamp=v=>Math.max(0,Math.min(1,v))
 const pop=v=>1-Math.pow(1-clamp(v),3)
 const tau=Math.PI*2,boom=s-8.15
 const work=Math.min(6.35,s)
 const seconds=work/6.35
 const hours=Math.floor(168*seconds*seconds)
 const day=Math.min(7,1+Math.floor(hours/24))
 const turns=work*.8+work*work*.235+Math.max(0,s-work)*1.05
 const cycle=turns%1,press=Math.pow(Math.max(0,Math.cos(tau*cycle)),3)
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function ellipse(x,y,w,h,col,rot=0){c.beginPath();c.ellipse(x,y,w,h,rot,0,tau);c.fillStyle=col;c.fill()}
 function impactWord(label,y,sz,col,age){
 c.save();c.translate(225,y);const k=1+.4*Math.exp(-age*7)*Math.cos(age*16)
 c.scale(k,k);c.rotate(-.045);text(label,0,0,sz,col);c.restore()
 }
 c.save()
 c.drawImage(bg,0,0,450,800)
 rect(0,0,450,800,'#05091264')
 if(boom<0) {
 const night=.5-.5*Math.cos(hours/24*tau)
 rect(0,0,450,800,'rgba(19,35,71,'+night*.27+')')
 if(s>5)halo(225,390,300,'#f65219',.28+.08*Math.sin(s*12))
 }
 // 工时牌和排班记录
 panel(36,144,378,117)
 text('中山黑厂   /   连续工时',225,172,16,'#dfcdb3')
 const col=hours>=144?'#ff5b3a':'#ffd16c'
 text(String(hours).padStart(3,'0')+' : '+String(Math.floor(168*seconds*seconds*60)%60).padStart(2,'0'),225,220,45,col)
 for(let i=0;i<7;i++){
 const xx=56+i*49
 rect(xx,236,43,9,'#383634');rect(xx,236,43*clamp(hours/24-i),9,col)
 }
 const jitter=s<6.35?0:Math.sin(s*85)*Math.pow(clamp((s-6.35)/1.8),2)*9
 // 正脸从工服围裙上方探出，双爪在来料位按压面包。
 if(boom<0){
 c.save();c.translate(225+jitter,451+press*6+(day-1)*1.5)
 c.rotate(Math.sin(turns*Math.PI)*.025)
 c.drawImage(worker,0,0,732,1254,-96,-195,192,317)
 c.save();c.translate(0,43);c.rotate(-.045)
 rect(-29,-13,58,26,'#342a22');rect(-27,-11,54,22,'#f6ddb0')
 text('大兔',0,6,15);c.restore()
 if(day>3){ellipse(48,-75,3,8,'#9be6ff',-.22);ellipse(56,-86,2.5,6,'#9be6ff',-.22)}
 c.restore()
 }
 // 传送带在大兔炸飞之后仍匀速运转
 rect(0,514,450,111,'#0b0c0e');rect(0,518,450,88,'#373b3e')
 for(let i=-1;i<=12;i++)rect(i*42+(turns*144)%42,519,3,86,'#222428')
 for(let i=0;i<2;i++){
 rect(0,513+i*91,450,6,'#9b8974')
 for(let j=-1;j<18;j++){
 c.save();c.translate(j*30,519+i*91);c.transform(1,0,-.6,1,0,0)
 rect(0,0,15,10,'#db9c35');c.restore()
 }
 }
 for(let j=-3;j<3;j++){
 const u=225+144*(j+cycle)
 if(u< -65||u>515)continue
 const flat=clamp((u-200)/50)
 ellipse(u,593,45,7,'#0006')
 sprite(7,u,552+flat*19,104+flat*14,99-flat*42)
 }
 if(boom<0){
 const reach=s<6.35?press:1
 for(const d of [-1,1]){
 const shoulder=225+d*76+jitter
 const y=457+reach*6+(day-1)*1.5
 const dx=44+reach*6,dy=36+reach*38
 const length=Math.hypot(dx,dy)
 ellipse(shoulder-d*dx,531+reach*11,25,5,'rgba(24,13,7,'+(.12+reach*.24)+')')
 c.save();c.translate(shoulder,y);c.rotate(d*Math.atan2(dx,dy))
 c.shadowColor='#160e0966';c.shadowBlur=9;c.shadowOffsetY=5
 c.scale(d,1)
 c.drawImage(worker,769,26,440,1215,-30,-27,60,length+36)
 c.restore()
 }
 if(s<6.35){
 text('第 '+day+' 天',225,684,31,col)
 text(hours<24?'大兔入职了，工作是把面包按扁。':hours<96?'流水线不停，大兔不能停。':'离下班还有  1  个星期',225,730,20)
 }else{
 impactWord('7 × 24 小时',678,36,'#ffd052',s-6.35)
 text('厂长：很好，下周从现在开始。',225,732,21)
 }
 }else{
 // 爆点锁定在大兔身上：白毛、大兔双耳、工牌飞出，随后白毛回收。
 const reverse=pop((boom-1.32)/.83),p=boom*(1-reverse)
 if(boom<.4)halo(225,409,90+boom*850,'#ff9238',1-boom/.4)
 if(boom<.78){
 c.save();c.globalAlpha=1-boom/.78;rays(225,411,100+boom*800,.08,'#ffd24b');c.restore()
 }
 if(boom<2.15){
 for(let i=0;i<96;i++){
 const ang=i*2.4,r=(65+(i*59)%225)*p
 const u=225+Math.cos(ang)*r,v=410+Math.sin(ang)*r-150*p+144*p*p
 ellipse(u,v,3+i%5,1.6+i%3,i%4?'#fff7e9':'#e1cdc3',ang+p*6)
 }
 for(const d of [-1,1]){
 c.save();c.translate(225+d*136*p,375-380*p+295*p*p)
 c.rotate(d*(p*6+.37))
 c.beginPath();c.ellipse(0,0,22,62,d*.41,0,tau);c.clip();c.drawImage(art,d<0?934:1031,837,98,115,-49,-55,98,115)
 c.restore()
 }
 c.save();c.translate(225+64*p,467-260*p+278*p*p);c.rotate(7*p)
 rect(-44,-19,88,38,'#ecd9a8');text('大兔',0,8,23);c.restore()
 if(boom<1.35)impactWord('大兔炸了！',423,46,'#ffbf46',boom)
 text('流水线：正常运行',225,688,22,'#9cffbd')
 text('员工：已爆炸',225,730,24,'#ff7852')
 }
 if(boom>1.94){
 const k=pop((boom-1.94)/.42),age=Math.max(0,boom-2.2)
 rect(0,0,450,800,'rgba(0,0,0,'+k*.57+')')
 c.save();c.translate(225,390);c.scale(k,k)
 halo(0,0,240,'#ff9c21',.52);rays(0,0,268,age*.14,'#ffda8055')
 sprite(8,0,0,361+age*12);c.restore()
 if(age>0)impactWord('太一代了！',655,36,'#ffd465',age)
 if(age>.55)text('逃 离 中 山 黑 厂',225,716,24)
 }
 }
 rect(0,0,450,49,'#0a0a0be6');rect(0,754,450,46,'#0a0a0be6')
 text('序 幕   /   全 勤 奖',102,31,16,'#f4d8a5')
 panel(354,8,86,33);text('跳过  »',397,31,16)
 rect(0,794,450*s/12.8,4,'#efae42')
 if(s>12.45)rect(0,0,450,800,'rgba(0,0,0,'+clamp((s-12.45)/.35)+')')
 c.restore()
}
