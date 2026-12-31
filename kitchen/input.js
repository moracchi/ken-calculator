const loadImg=src=>{let i=new Image();i.src=src+'.webp';return i};
const stuff=loadImg('items'),ware=loadImg('pots'),wood=loadImg('dish5'),tau=Math.PI*2;
let cv,c,now=0,particles=[];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const distance=(p,x,y)=>Math.hypot(p.x-x,p.y-y);
const wells=Array.from({length:6},(_,i)=>[255+i%3*195,172+Math.floor(i/3)*194]);
const slot=(i,n)=>[n<3?768:i<2?123:777,n===1?270:n===2?145+i*245:(n===3&&i===2?270:146+i%2*245)];
function center(){let [k,,,,data]=run.a;return [((k==='drop'||k==='finish')&&data.length<3)?366:450,k==='heat'?213:270]}
function heatPos(t){return 1-Math.abs(1-((t-run.t)/(mode?1190:1680)%2))}
function ambience(){
 let [k,s]=run.a;
 sound.room(k==='rub'?'wash':['pot','noodles','stew','curry'].includes(s)?'boil':['iron','balls','rawcake','cake','omelet','veg','fried','ham','pan'].includes(s)?'fry':'')
}
function initBoard(){
 cv=$('canvas');c=cv.getContext('2d');particles=[];
 c.setTransform(1.7,0,0,1.7,0,0);c.lineCap=c.lineJoin='round';
 for(let ev of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,touch);
 cv.oncontextmenu=e=>e.preventDefault()
}
function hit(x,y,s='pop',acc=100){
 let r=run;if(r.lock)return;
 for(let i=0;i<11;i++){let a=tau*Math.random(),v=65+Math.random()*140;
 particles.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-80,t:performance.now(),color:['#fff','#ffab00','#ff6330','#49c7a4'][i%4]})}
 sound.play(s,r.done);r.done++;hint();r.anim={x,y,t:performance.now()};
 if(r.done>=r.total){
  r.lock=true;r.drag=null;r.time=performance.now()-r.start;
  r.points+=Math.max(30,acc-r.errors*16);r.until=performance.now()+(mode?480:840);
  sound.stopVoice();sound.room();sound.play('good');
  $('#fx').innerHTML='<span>'+(r.errors?'できた！':acc>=95?'パーフェクト！':'おみごと！')+'</span>';
 }
}
function oops(msg){
 let r=run,t=performance.now();if(t-r.last<420&&r.last)return;
 r.last=t;r.errors++;sound.play('bad');$('#hint').textContent=msg
}
function cutX(){return 294+(run.done%4)*104}
function wellAt(p){return wells.findIndex(([x,y])=>distance(p,x,y)<99)}
function fill(p){
 let r=run,i=wellAt(p);if(i<0||r.hits.includes(i))return;
 r.hits.push(i);hit(...wells[i],r.a[0]==='fill'?'water':'pop')
}
function touch(e){
 e.preventDefault();
 let r=run;if(!r||paused||r.lock||cv!==e.currentTarget)return;
 let b=cv.getBoundingClientRect(),scale=Math.min(b.width/900,b.height/540);
 let p={x:450+(e.clientX-b.left-b.width/2)/scale,y:270+(e.clientY-b.top-b.height/2)/scale};
 let [k,s,,,data]=r.a,[x,y]=center(),t=performance.now(),d=r.drag;
 if(e.type==='pointerdown'){
  if(d)return;
  sound.wake();cv.setPointerCapture(e.pointerId);
  if(k==='sauce'||k==='rub'){r.dir=0;r.trace=0}
  r.drag=d={...p,id:e.pointerId,ox:p.x,oy:p.y,i:-1,trail:[],angle:Math.atan2(p.y-y,p.x-x)};
  if(k==='heat'){
   let delta=Math.abs(heatPos(t)-.5);r.drag=null;
   if(delta<green()+.008){r.frozen=heatPos(t);hit(450,450,'fry',delta<.082?100:85)}
   else oops('もう一度！ 緑の中でタップ！');
  }
  if(k==='drop'||k==='finish'){
   d.i=data.findIndex((v,i)=>!r.hits.includes(i)&&distance(p,...slot(i,data.length))<120);
   if(d.i>=0)sound.play('click');else $('#hint').textContent='まわりの材料にタッチ！'
  }
  if(k==='fill'||k==='tako')fill(p);
  if(k==='turn')d.i=wellAt(p);
  if(k==='sauce'){r.pen.push([]);if(r.pen.length>24)r.pen.shift()}
  if(k==='cut')d.near=Math.abs(p.x-cutX())<75;
  return
 }
 if(!d||d.id!==e.pointerId)return;
 if(e.type==='pointercancel'||e.type==='lostpointercapture'){r.drag=null;return}
 let end=e.type==='pointerup',dx=p.x-d.x;
 if(k==='cut'&&!d.used){
  if(Math.abs(p.x-cutX())<62&&p.y<=276)d.near=true;
  if(d.near&&p.y>=280&&p.y-d.oy>60&&Math.abs(p.x-cutX())<100){
   d.used=true;hit(cutX(),270,'cut')
  }else if(end&&!d.used)oops('光る点線を 上から下へ！')
 }else if(k==='mix'){
  let a=Math.atan2(p.y-y,p.x-x),da=Math.atan2(Math.sin(a-d.angle),Math.cos(a-d.angle));
  if(distance(p,x,y)>34&&distance(p,x,y)<340&&Math.abs(da)<1.6){
   r.progress+=Math.abs(da);
   if(r.progress>=(r.done+1)*tau*.84)hit(p.x,p.y,'pop');
   if(Math.abs(da)>.012&&t-(r.mixSound||0)>340){r.mixSound=t;sound.play('mix')}
  }
  d.angle=a;
 }else if(k==='rub'||k==='sauce'){
  let ok=k==='rub'?distance(p,x,y)<272:recipe.id==='tako'?Math.abs(p.x-x)<310&&Math.abs(p.y-y)<200:Math.abs(p.x-x)<218&&Math.abs(p.y-y)<120;
  if(ok){
   if(k==='sauce')r.pen[r.pen.length-1].push([p.x,p.y]);
   let dir=Math.sign(dx);
   if(!r.dir&&Math.abs(dx)>1)r.dir=dir;
   if(dir===r.dir)r.trace+=Math.abs(dx);
   if(r.trace>(k==='rub'?113:recipe.id==='tako'?265:160)){r.trace=0;r.dir=-r.dir;hit(p.x,p.y,k==='rub'?'water':'pop')}
  }
 }else if(k==='fill')fill(p);
 else if(k==='turn'||k==='flip'){
  if(d.oy-p.y>53&&!d.used){
   if(k==='flip'&&distance({x:d.ox,y:d.oy},450,270)<294){hit(450,270,'fry');d.used=true}
   else{
    let i=k==='turn'?(d.i<0?wellAt(p):d.i):-1;
    if(i>=0&&!r.hits.includes(i)){r.hits.push(i);d.used=true;hit(...wells[i],'fry')}
   }
  }
  if(end&&!d.used)$('#hint').textContent='下から上に スッと動かそう！'
 }else if((k==='drop'||k==='finish')&&end&&d.i>=0){
  if(distance(p,x,y)<255||distance(p,d.ox,d.oy)<60){
   r.hits.push(d.i);hit(x,y,[16,17,9,28,21].includes(data[d.i])?'water':s==='pan'?'fry':'pop')
  }else oops('まん中に入れるか、材料をタップ！')
 }
 d.x=p.x;d.y=p.y;d.trail.push(p);if(d.trail.length>14)d.trail.shift();
 if(end)r.drag=null
}
function green(){return Math.min(.4,(mode?.12:.17)+run.errors*.052)}
function frame(t){
 requestAnimationFrame(frame);
 if(!run||paused)return;
 now=t;
 if(run.lock&&t>=run.until){
  if(++run.step===recipe.steps.length){finish();return}
  nextStep()
 }
 if(mode&&!run.lock&&t-run.shownTime>=65){run.shownTime=t;$('#clock').textContent=sec(Math.max(0,t-run.start))}
 draw()
}
requestAnimationFrame(frame);
