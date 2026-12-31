function board(){
 const r=run,list=r.a[4],idx=Math.min(list.length-1,Math.floor(r.done/4)),id=list[idx],n=r.lock?4:r.done%4;
 box(50,42,800,477,48,'#65311368');box(48,29,800,476,46,'#a15b25');box(48,21,800,472,46,'#f5ca8d');
 c.save();c.beginPath();c.rect(84,49,724,420);c.clip();if(wood.naturalWidth)c.drawImage(wood,84,49,724,420);
 c.fillStyle='#fff4d553';c.fillRect(84,49,724,420);c.restore();
 box(96,196,34,138,20,'#a86936');box(96,205,34,128,20,'#eac397');
 box(323,44,254,56,28,'#fffdf3');label(ingredients[id]+(list.length>1?'  '+(idx+1)+'/'+list.length:''),450,73,28);
 for(let i=0;i<5;i++){
  let left=i===0?142:294+(i-1)*104,right=i===4?754:294+i*104;
  let offset=i<n?-12*(n-i):0;
  c.save();c.translate(offset,i<n?Math.cos(7*i)*19:0);c.beginPath();c.rect(left,102,right-left,341);c.clip();
  img(stuff,id,450,262,id===1?496:575,id===1?337:id===2?350:469);c.restore()
 }
 if(!r.lock){
  for(let i=n;i<4;i++){
   let x=294+i*104;line([[x,140],[x,403]],'#66321760',9,[12,14]);line([[x,140],[x,403]],'white',6,[12,14])
  }
  let x=cutX(),y=r.drag?clamp(r.drag.y,127,405):144+(now/5%243);
  arrow(x,y-35,x,y+14);
  line([[x-13,415],[x,428],[x+13,415]],'#ef5829',9)
 }
}
function iron(s){
 let r=run,k=r.a[0],tray=s==='tray';
 box(112,20,676,511,68,'#51261577');box(112,11,676,511,68,tray?'#aa642d':'#15151a');box(128,26,644,478,55,tray?'#efc186':'#484646');
 if(tray&&wood.naturalWidth)c.drawImage(wood,155,46,590,434);
 wells.forEach(([x,y],i)=>{
  let done=r.hits.includes(i),ball=tray||s==='balls'||(k==='turn'&&done);
  if(!tray){dot(x,y+4,92,'#696461');dot(x,y,92,'#242226');dot(x,y-3,83,'#151516')}
  if(ball){
   let q=k==='turn'&&r.anim?.x===x&&r.anim?.y===y?clamp((now-r.anim.t)/356):1;
   img(ware,8,x,y-56*Math.sin(q*Math.PI),183,183*Math.abs(Math.cos(q*Math.PI)),q*Math.PI);
   if(k==='finish'){
    for(let j=-1;j<=1;j++){line([[x-51,y+27*j-14],[x+51,y+27*j+14]],'#54200d',15);line([[x-52,y+28*j+11],[x+50,y+28*j-11]],'#fff3bc',6)}
    for(let j of r.hits)sprinkle(r.a[4][j],x,y,51)
   }
  }else{
   if(k!=='fill'||done){
    dot(x,y,80,k==='turn'?'#d68637':'#ffe6b0');dot(x,y,73,'#ffe9b6');bubbles(x,y,67,17,'#dba75b99');
    if(!['fill','tako'].includes(k)||k==='tako'&&done)img(stuff,4,x,y,86)
   }
   if(!done&&k==='turn')arrow(x,y+40,x,y-32+8*Math.sin(now/200));
   if(!done&&['fill','tako'].includes(k)){
    arc(x,y,69+4*Math.cos(now/210+i),0,tau,'#fff',5,[13,12]);
    if(k==='fill'){dot(x,y,26,'#ed6026');label('+',x,y,40,'white')}
    else{c.save();c.globalAlpha=.5;img(stuff,4,x,y,84);c.restore()}
   }
  }
 })
}
function vessel(s,x,y,w){
 const r=run,[k,,,,data]=r.a,p=r.progress/(r.total*tau*.84),rot=p*5;
 const has=id=>Array.isArray(data)&&r.hits.some(i=>data[i]===id);
 const panType=['pan','veg','ham','rawcake','cake','omelet','fried'].includes(s);
 if(panType){
  box(x+w*.37,y-25,Math.min(218,871-x-w*.37),52,22,'#25252b');
  box(x+w*.37,y-19,Math.min(210,863-x-w*.37),15,8,'#48484a');
  pan(s==='fried'?7:1,x,y,w)
 }else if(['noodles','pot','stew','off','roux','curry'].includes(s))pan(2,x,y,w);
 else if(['batter','milk','bowl','egg'].includes(s))pan(0,x,y,w);
 else if(['soba','rinse'].includes(s))pan(3,x,y,w);
 else if(s==='omu')pan(4,x,y,w);
 else if(s==='rice')pan(5,x,y,w);
 if(s==='pancakes'){
  dot(x+4,y+6,229,'#7c5c45');dot(x,y,228,'#e3f1e9');arc(x,y,205,0,tau,'#cad6cf',5);
  for(let j=2;j>=0;j--)img(stuff,15,x-j*5,y+j*14-14,374)
 }
 if(s==='pot'&&!has(12))bubbles(x,y,158,42);
 if(s==='noodles'||has(12)){
  c.save();c.translate(x,y);c.rotate(rot);c.beginPath();c.arc(0,0,w*.354,0,tau);c.clip();
  img(ware,3,0,0,w*.98);c.restore();dot(x,y,w*.356,'#95d4e34a');bubbles(x,y,w*.35,37)
 }
 if(s==='rinse'){
  for(let j=0;j<5;j++)line([[x-45+j*22,0],[x-46+j*25+Math.sin(now/150+j)*7,y]],'#b3edffab',23);
  dot(x,y,181,'#9feaff44');bubbles(x,y,175,52)
 }
 if(['milk','egg','batter'].includes(s)){
  dot(x,y,187,'#c39154');dot(x,y,184,s==='egg'?'#ffca22':s==='milk'?'#fff3c4':'#fbe4b5');
  for(let i=0;i<11;i++)arc(x,y,30+i*13,i+rot,i+rot+2.5,'#fff7',6);
  c.save();c.globalAlpha=clamp(1-p*1.23);
  if(s==='batter'){for(let i=0;i<6;i++)dot(x+Math.cos(i+rot)*99,y+Math.sin(i+rot)*99,40-2*i,'#fffae9')}
  else {dot(x+Math.sin(rot)*60,y+Math.cos(rot)*60,53,'#f9920b');if(s==='egg')dot(x-Math.sin(rot)*60,y-Math.cos(rot)*60,51,'#f9920b')}
  c.restore();bubbles(x,y,170,23)
 }
 if(s==='veg'||s==='ham'||s==='stew'||s==='off'||s==='roux'){
  const soup=['stew','off','roux'].includes(s);
  if(soup)dot(x,y,w*.355,'#bd712ed6');
  for(let j=0;j<40;j++){
   let a=j*2.4+rot,l=Math.sqrt(j/40)*w*(soup?.29:.325),xx=x+l*Math.cos(a),yy=y+l*Math.sin(a);
   if(j%4===0)img(stuff,s==='ham'?6:5,xx,yy,70);
   else {c.save();c.translate(xx,yy);c.rotate(a);box(-20,-18,40,36,9,s==='ham'?'#ffe6ac':j%4===1?'#f77612':j%4===2?'#ffe59b':'#e5c692');c.restore()}
  }
  if(s==='stew')bubbles(x,y,136,46);
  if(s==='roux'){c.save();c.globalAlpha=clamp(p*1.45);img(ware,6,x,y,w*.76);c.restore();if(p<.72)img(stuff,7,x,y,160*(1-p))}
 }
 if(s==='curry'){img(ware,6,x,y,w*.76);bubbles(x,y,127,32,'#ffce888c')}
 if(s==='fried'){c.save();c.translate(x,y);c.rotate(rot);img(ware,7,0,0,w);c.restore()}
 if(['rawcake','cake','omelet'].includes(s)){
  if(s==='cake'||(k==='flip'&&r.lock)){
   let q=k==='flip'?clamp((now-r.anim.t)/410):1;
   img(stuff,15,x,y-80*Math.sin(q*Math.PI),w*.72,w*.72*Math.abs(Math.cos(q*Math.PI)))
  }else{
   let ome=s==='omelet';dot(x,y,w*.35,ome?'#e69722':'#ca7836');dot(x,y,w*.338,ome?'#ffcf27':'#ffe3aa');
   bubbles(x,y,w*.313,k==='flip'?47:Math.floor(8+37*(1-Math.abs(.5-heatPos(now))*2)),'#b37232a8')
  }
 }
 if(k==='drop'||k==='finish')r.hits.forEach((j,h)=>{
  let id=data[j],a=h*2.39+.73,xx=x+(data.length>1?91*Math.cos(a):0),yy=y+(data.length>1?91*Math.sin(a):0);
  if(id===12)return;
  if(id===10||id===18){for(let z=0;z<23;z++)dot(xx+Math.sin(z*3.2)*51,yy+Math.cos(z*5)*48,28,'#fff8e7');return}
  if(id===27){c.save();c.beginPath();c.arc(x,y,w*.38,0,tau);c.clip();img(ware,6,x+141,y,346,399);c.restore()}
  else if(id===28||id===16||id===17||id===9)dot(x,y,171,id===28?'#ffe6ab':id===9?'#fffdf5cd':id===16?'#9fcae67a':'#fac46b77');
  else if(id===19)sprinkle(id,x,y,93);
  else if(id===26)sprinkle(id,x+158,y+113,56);
  else if(id===20)item(id,x+188,y-159,176);
  else if(id===21)arc(x,y,109,0,tau,'#bd560a9e',32);
  else if(id===25)berry(x+131,y-125,46);
  else if(id===8){dot(xx,yy,78,'#ffedaf97');dot(xx,yy,45,'#ff9b0a');dot(xx-12,yy-14,9,'#fffb')}
  else if(id===13)dot(xx,yy,52,'#bc2012');
  else if(id<3){for(let i=0;i<7;i++)box(xx-23+42*Math.sin(i*8),yy-16+50*Math.cos(i*8),42,36,9,['#f77e20','#fff3cf','#f2ca72'][id])}
  else item(id,xx,yy,143)
 })
}
function gauge(){
 let p=run.lock?run.frozen:heatPos(now),x=120+660*p;
 box(86,434,728,98,42,'#fff9e9');box(120,463,660,41,20,'#ee8654');
 box(450-green()*660,463,1320*green(),41,13,'#24966e');box(412,463,76,41,10,'#86ce61');
 line([[450,470],[450,495]],'#fff',6);
 for(let [color,w] of [['#fff',21],['#422b25',13]])line([[x,451],[x,513]],color,w);
 dot(x,451,14,'#412b23')
}
