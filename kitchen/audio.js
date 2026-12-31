// Web Audio keeps short sounds synchronized with touch. Speech uses the device's Japanese voice.
const sound=(()=>{
 let ctx,music,bed,bg,fx,master,amb='',talking=false,token=0;
 const get=n=>fetch(n+'.mp3').then(r=>r.arrayBuffer()).catch(()=>null)
 const sources=[get('bgm'),get('sfx')];
 function sync(){
  if(!ctx)return;
  const set=(node,v)=>node?.gain.setTargetAtTime(v,ctx.currentTime,.04);
  set(master,settings.on?1:0);
  set(bg,settings.music*(talking?.11:.34));set(fx,settings.fx*.86);
  if(!settings.on||!settings.voice)stopVoice()
 }
 function wake(){
  if(!window.AudioContext&&!window.webkitAudioContext)return;
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   master=ctx.createGain(); master.connect(ctx.destination);
   bg=ctx.createGain();fx=ctx.createGain();bg.connect(master);fx.connect(master);sync();
   sources.forEach(async(p,i)=>{
    const data=await p;if(!data)return;
    ctx.decodeAudioData(data,b=>{
     if(i){bank=b;room(amb);return}
     music=ctx.createBufferSource();music.buffer=b;music.loop=true;music.connect(bg);music.start()
    },()=>{})
   });
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
 }
 let bank;
 function sample(start,len,gain=1,rate=1,loop=false){
  if(!bank||!ctx)return;
  const b=ctx.createBufferSource(),v=ctx.createGain(),t=ctx.currentTime;
  b.buffer=bank;b.playbackRate.value=rate;b.connect(v);v.connect(fx);
  v.gain.value=0;v.gain.linearRampToValueAtTime(gain,t+.009);
  if(loop){b.loop=true;b.loopStart=start;b.loopEnd=start+len;b.start(0,start)}
  else {v.gain.setTargetAtTime(.001,t+len/rate*.78,len/rate*.05);b.start(0,start,len)}
  return {b,v}
 }
 function room(a=''){
  amb=a;if(bed){bed.v.gain.setTargetAtTime(0,ctx.currentTime,.04);bed.b.stop(ctx.currentTime+.18);bed=null}
  if(a==='fry')bed=sample(6.4,2.1,.56,1.22,true);
  if(a==='boil')bed=sample(9.15,3,.6,.82,true);
  if(a==='wash')bed=sample(4.22,2.1,.75,1,true);
 }
 function blip(f,end,d=.1,v=.15,delay=0,type='sine',target=fx){
  if(!ctx)return;let t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(target);o.start(t);o.stop(t+d+.02);
 }
 function play(a,n=0){
  if(!ctx||!settings.on)return;let k=1+Math.random()*.12;
  switch(a){
   case 'cut': sample(.23,.33,.95,k);blip(420*k,80,.115,.4,0,'triangle');blip(1050,170,.048,.19);break;
   case 'mix':sample(1.12,.51,.64,k);break;
   case 'water':sample(4.05,.84,.88,k);break;
   case 'fry':sample(6.32,.84,1,k);break;
   case 'bad':blip(315,190,.2,.17);break;
   case 'good':blip(700,1010,.22,.22);blip(1280,1470,.32,.14,.085);break;
   case 'win':for(let i=0;i<7;i++)blip(540+i*149,1040+i*180,.44,.13,i*.075);break;
   case 'pop':blip(265+n*37,720+n*46,.16,.23);blip(174,88,.14,.15);break;
   default:blip(612,850,.09,.13);blip(327,166,.096,.15);
  }
 }
 function stopVoice(){
  token++;window.speechSynthesis?.cancel();talking=false;
  if(bg)bg.gain.setTargetAtTime(settings.music*.34,ctx.currentTime,.12)
 }
 function say(line){
  stopVoice();if(!settings.on||!settings.voice||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
  let id=token,u=new SpeechSynthesisUtterance(line.replaceAll('生地','きじ').replaceAll('点線','てんせん').replaceAll('緑','みどり').replaceAll('弱火','よわび'));
  u.lang='ja-JP';u.rate=1.08;u.pitch=1.07;u.volume=settings.voice;
  const jp=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ja'));if(jp)u.voice=jp;
  u.onstart=()=>{if(id===token){talking=true;sync()}};
  u.onend=u.onerror=()=>{if(id===token){talking=false;sync()}};
  speechSynthesis.speak(u)
 }
 return {wake,play,room,say,sync,stopVoice,suspend(){stopVoice();ctx?.suspend().catch(()=>{})}};
})();
