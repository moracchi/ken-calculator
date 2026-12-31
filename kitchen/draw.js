function box(x,y,w,h,r,col){
 c.fillStyle=col;c.beginPath();
 if(c.roundRect)c.roundRect(x,y,w,h,r);
 else{c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r)}
 c.fill()
}
function ellipse(x,y,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill()}
const dot=(x,y,r,col)=>ellipse(x,y,r,r,col);
function line(pts,col,w,dash=[]){
 if(!pts.length)return;
 c.beginPath();c.setLineDash(dash);c.lineWidth=w;c.strokeStyle=col;
 pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([])
}
function arc(x,y,r,a,b,col,w,dash=[]){
 c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash);c.stroke();c.setLineDash([])
}
function label(str,x,y,size=26,col='#4b2a18'){
 c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px "Hiragino Sans",sans-serif';c.fillText(str,x,y)
}
function arrow(x1,y1,x2,y2){
 let a=Math.atan2(y2-y1,x2-x1),dx=28*Math.cos(a),dy=28*Math.sin(a);
 for(let [w,col] of [[22,'#fff'],[12,'#f15922']]){
  line([[x1,y1],[x2,y2]],col,w);line([[x2-dx+dy*.7,y2-dy-dx*.7],[x2,y2],[x2-dx-dy*.7,y2-dy+dx*.7]],col,w)
 }
}
function img(sheet,i,x,y,w,h=w,angle=0){
 if(!sheet.naturalWidth)return;
 const n=sheet===ware?3:4,u=sheet.naturalWidth/n;
 c.save();c.translate(x,y);if(angle)c.rotate(angle);
 c.drawImage(sheet,i%n*u+1,Math.floor(i/n)*u+1,u-2,u-2,-w/2,-h/2,w,h);c.restore()
}
function pan(i,x,y,w,h=w){
 ellipse(x+5,y+12,w*.436,h*.44,'#461f1542');img(ware,i,x,y,w,h)
}
function item(i,x,y,w){
 if(i<16){img(stuff,i,x,y,w);return}
 if(i===27)return img(ware,6,x,y,w);
 if(i===18)return img(stuff,10,x,y,w);
 dot(x+3,y+6,w*.4,'#52221445');dot(x,y,w*.41,'#fffdf7');dot(x,y,w*.36,'#d7d5ce');
 dot(x,y,w*.34,({16:'#bce4ef',17:'#eab566',19:'#f5ecda',20:'#572607',21:'#ba5c0e',22:'#ffc72e',23:'#50803a',24:'#edbd8b',28:'#ffe6a2'})[i]||'#f8f5e6');
 if([19,23,24,26].includes(i))sprinkle(i,x,y,w*.28);
 else if(i===25)berry(x,y,w*.27);
 else arc(x,y,w*.29,3.4,4.55,'#fff9',5)
}
function berry(x,y,w){
 ellipse(x,y,w*.85,w,'#e7271e');ellipse(x,y-w*.82,w*.77,w*.23,'#529034');
 for(let j=0;j<16;j++)dot(x+Math.cos(7*j)*w*.62,y+Math.sin(j*5)*w*.58,2,'#ffe0a6')
}
function sprinkle(i,x,y,w){
 for(let j=0;j<42;j++){
  let a=j*8.39,l=Math.sqrt(j/42)*w,xx=x+l*Math.sin(a),yy=y+l*Math.cos(a)*.78;
  if(i===26){dot(xx,yy,7,'#388b2c');dot(xx,yy,4,'#d1ed9a')}
  else line([[xx,yy],[xx+Math.cos(a*6)*(i===19?38:14),yy+Math.sin(a*6)*(i===19?34:12)]],i===19?'#302e1d':i===23?'#487526':j%2?'#c87b48':'#fed6a2',i===24?8:4)
 }
}
function bubbles(x,y,w,n,col='#ffffffa6'){
 for(let i=0;i<n;i++){
  let a=i*2.4,l=Math.sqrt(i/n)*w,r=(now/1100+i*.387)%1;
  arc(x+Math.cos(a)*l,y+Math.sin(a)*l-r*6,1+7*r,0,tau,col,2)
 }
}
function draw(){
 c.clearRect(0,0,900,540);
 const r=run,[k,s,,,data]=r.a,[x,y]=center(),d=r.drag;
 if(k==='cut')board();
 else if(['tray','iron','balls'].includes(s)){c.save();if(k==='finish'){c.translate(15,34);c.scale(.855,.855)}else if(k==='heat'){c.translate(80,0);c.scale(.82,.82)}iron(s);c.restore()}
 else vessel(s,x,y,k==='heat'?426:506);
 if(k==='drop'||k==='finish'){
  data.forEach((id,i)=>{
   let [u,v]=slot(i,data.length);
   if(r.hits.includes(i)){
    dot(u,v,38,'#21846c');line([[u-18,v],[u-3,v+15],[u+22,v-15]],'white',10);return
   }
   box(u-103,v-105,206,222,40,'#6c3a253d');box(u-103,v-110,206,222,40,'#fffaf2');
   item(id,u,v-20,158+Math.sin(now/340+i)*5);
   label(ingredients[id],u,v+78,ingredients[id].length>5?23:28)
  });
  if(d&&d.i>=0){arc(x,y,189,0,tau,'#fff',10,[14,18]);item(data[d.i],d.x,d.y-26,165)}
 }
 if(k==='mix'){
  let a=now/440;
  arc(x,y,155,0,tau,'#43210b77',17);arc(x,y,155,0,tau,'#fff',9,[10,22]);
  arc(x,y,155,-Math.PI/2,-Math.PI/2+tau*(r.progress/(tau*.84)%1),'#37c89a',13);
  if(!d){let xx=x+155*Math.cos(a),yy=y+155*Math.sin(a);arrow(xx+32*Math.sin(a),yy-32*Math.cos(a),xx,yy)}
  else {
   line([[d.x+5,d.y+10],[d.x+140,d.y+177]],'#3a160948',26);
   line([[d.x,d.y],[d.x+135,d.y+167]],'#864318',23);
   line([[d.x,d.y],[d.x+131,d.y+164]],'#d48b42',13);
   ellipse(d.x,d.y,34,44,'#b36124');ellipse(d.x,d.y,24,34,'#904711')
  }
 }
 if(k==='rub'||k==='sauce'){
  if(k==='sauce')r.pen.forEach(path=>{line(path,recipe.id==='omu'?'#c51505':'#713009',18);if(recipe.id==='tako')line(path.map(([x,y])=>[x,y+15]),'#fff1b9',8)});
  if(!d&&!r.lock){
   let dir=r.dir||1;
   arrow(x-dir*120,y+4,x+dir*120,y+4)
  }
 }
 if(k==='flip'&&!r.lock)arrow(450,365,450,188+Math.sin(now/170)*17);
 if(k==='heat')gauge();
 if(d&&['cut','rub','mix','turn','flip'].includes(k))line(d.trail.map(p=>[p.x,p.y]),'#fff9',13);
 particles=particles.filter(f=>{let dt=Math.max(0,(now-f.t)/1000);if(dt>.47)return false;dot(f.x+f.vx*dt,f.y+f.vy*dt+280*dt*dt,8*(1-dt/.48),f.color);return true})
}
