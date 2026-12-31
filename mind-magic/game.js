const stage=document.querySelector('#stage'), $=q=>document.querySelector(q);
const all=Array.from({length:100},(_,i)=>i+1);
function shuffled(items){
 let a=items.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a
}
function makeRound(pool,step,prev=[]){
 let choices=[],view=[];
 if(step===0){
   for(let j=0;j<4;j++)choices.push(pool.filter(n=>Math.floor((n-1)/25)===j));
   view=choices.map(a=>[a[0],a.at(-1)])
 }else if(step===1){
   view=shuffled([[0,4,8],[1,5,9],[2,6],[3,7]]);
   choices=view.map(d=>pool.filter(n=>d.includes(n%10)))
 }else{
   choices=[[],[],[]];shuffled(pool).forEach((n,i)=>choices[i%3].push(n));
   const fill=shuffled(all.filter(n=>!pool.includes(n)&&!prev.includes(n)));
   view=choices.map(c=>{let a=c.slice();while(a.length<(step===2?6:4))a.push(fill.pop());return a.sort((x,y)=>x-y)});
 }
 return {pool,choices,view}
}
let ac,voice,gain,bytes,loading,sound=true,token=0;
function preload(){
 if(!loading)loading=fetch('voice.bin').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>{bytes=new Uint8Array(b)}).catch(()=>{loading=null});
 return loading
}
preload();
function unlock(){
 try{
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.connect(ac.destination);gain.gain.value=sound?1:0}
 if(ac.state!=='running')ac.resume().catch(()=>{});
 if(!bytes)preload()
 }catch{}
}
function toggleSound(){
 sound=!sound;unlock();if(gain)gain.gain.value=sound?1:0;
 $('#sound').setAttribute('aria-pressed',sound);$('#sound span').textContent=sound?'音あり':'音なし';
 if(sound)effect('tap')
}
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
function next(){if(voice){try{voice.stop()}catch{}voice=null}return ++token}
const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
// Each line begins at a fresh ADPCM predictor so it can play independently.
function decode(offset,len){
 let b=ac.createBuffer(1,len*2,24000),out=b.getChannelData(0),prev=0,idx=0;
 for(let i=0;i<out.length;i++){
  let code=bytes[offset+(i>>1)]>>((i&1)*4)&15,v=code&7;
  prev=Math.min(32767,Math.max(-32768,prev+((code&8)?-1:1)*(((v*2+1)*steps[idx])>>3)));
  idx=Math.min(88,Math.max(0,idx+[-1,-1,-1,-1,2,4,6,8][v]));out[i]=prev/32768;
 }return b
}
async function say(id,t){
 if(t!==token)return;
 if(!bytes&&sound)await Promise.race([preload(),delay(1800)]);
 if(t!==token)return;
 if(!sound||!ac||!bytes||!clips[id])return delay(id.startsWith('n')?750:1200);
 const src=voice=ac.createBufferSource();src.buffer=decode(...clips[id]);src.connect(gain);
 src.playbackRate.value=1.035;
 return new Promise(ok=>{src.onended=ok;src.start();setTimeout(ok,src.buffer.duration*1000+350)})
}
function effect(type){
 if(!ac||!sound)return;
 const pulse=type==='pulse',win=type==='shine',swirl=type==='swirl';
 const hz=pulse?78:win?1396:swirl?230:860;
 for(let i=0;i<(pulse?2:3);i++){
  let at=ac.currentTime+i*(pulse?.19:win?.024:.007),o=ac.createOscillator(),g=ac.createGain(),
   f=hz*[1,2.014,3.065][i],d=pulse?.32:win?1.8:swirl?.75:.32;
  o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*(pulse?.45:swirl?3.2:1),at+d*.68);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime((pulse?.18:swirl?.027:.055)/(i+1),at+(swirl?.29:.012));
  g.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(g).connect(gain);o.start(at);o.stop(at+d+.02)
 }
}
const marks=['☾','✦','♡'], names=['月','星','ハート'];
let rounds=[],current=-1,answer,played=0;
let stars='';for(let i=0;i<104;i++)stars+='<i style="left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;--s:'+(i%8===0?8:1+Math.random()*2)+'px;animation-delay:-'+Math.random()*5+'s"></i>';
$('.sky').innerHTML=stars;
const random=a=>a[Math.floor(Math.random()*a.length)];
function show(html){stage.innerHTML=html;window.scrollTo(0,0)}
function title(){
 next();current=-1;rounds=[];show($('#start').innerHTML);$('#begin').onclick=begin;
}
function introPic(){return '<div class="portrait"><img alt="" src="luna.webp"></div>'}
async function begin(){
 unlock();const t=next();current=0;rounds=[];effect('swirl');
 show('<section class="panel ready">'+introPic()+'<h2><em>1</em> から <em>100</em> までの数を、ひとつ。<br>心の中で決めてね。</h2><p class="aside">声に出さずに、ひみつにしてね。</p><button class="gold" id="ready">決めたよ <span>✦</span></button></section>');
 $('#ready').onclick=()=>{unlock();effect('tap');question(0,all)};
 await say('intro',t);await delay(330);if(t===token){$('.aside').classList.add('lit');say('secret',t)}
}
function progress(step){
 return '<div class="progress" aria-label="ステップ '+(step+1)+' / 5">'+Array.from({length:5},(_,i)=>'<i class="'+(step===i?'now':i<step?'done':'')+'"></i>').join('')+'</div>'
}
const keyIcon='<svg viewBox="0 0 112 74" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" transform="rotate(-24 56 37)"><circle cx="27" cy="37" r="19"/><path d="M46 37H101M82 37V50M95 37V46"/><path d="M27 30L32 37L27 44L22 37Z" stroke-width="2"/></g></svg>';
const constellation=[
 '10,38 24,12 48,32 73,14 91,31','9,14 26,32 51,13 68,37 91,13','12,29 36,12 61,34 84,14 92,39'];
function cluster(i){
 const points=constellation[i];return '<svg viewBox="0 0 104 52" aria-hidden="true"><polyline points="'+points+'" fill="none" stroke="currentColor" opacity=".7"/>'+points.split(' ').map(p=>'<path fill="currentColor" transform="translate('+p+')" d="M0 -6Q1 -1 6 0Q1 1 0 6Q-1 1 -6 0Q-1 -1 0 -6"/>').join('')+'</svg>'
}
function cards(r,s){
 if(s===3){
 let rows=r.view.flatMap((set,i)=>set.map(n=>({n,i}))).sort((a,b)=>a.n-b.n);
 return '<div class="chart">'+rows.map(({n,i})=>'<div><span class="m'+i+'" aria-label="'+names[i]+'">'+marks[i]+'</span>'+n+'</div>').join('')+'</div><div class="choices marks">'+marks.map((m,i)=>'<button data-k="'+i+'"><span class="m'+i+'">'+m+'</span>'+names[i]+'</button>').join('')+'</div>'
 }
 return '<div class="choices '+['books','keys','constellations'][s]+'">'+r.view.map((a,i)=>'<button data-k="'+i+'" style="--i:'+i+'">'+(s===0?'<i>'+['☼','☾','✦','♢'][i]+'</i><strong>'+a.join('〜')+'</strong>':s===1?keyIcon+'<strong>'+a.join(' · ')+'</strong>':cluster(i)+'<div class="grid">'+a.map(n=>'<b>'+n+'</b>').join('')+'</div>')+'</button>').join('')+'</div>'
}
const talks=[
 ['その数がかくれている<span>本は、どれ？</span>','数が入るはんいを選んでね。','book'],
 ['いちばん右の数字は、<span>どのカギにある？</span>','たとえば 27 なら「7」、100 なら「0」だよ。','key'],
 ['きみの数は、どの星座にある？','数を見つけたら、星座をひとつ選んでね。','star'],
 ['きみの数のとなりにある<span>マークは？</span>','数は言わずに、マークだけ教えてね。','mark']
];
function controls(s){
 return '<nav><button id="back">‹　ひとつもどる</button><button id="repeat">もう一度きく　↻</button></nav>'
}
function wire(s,id,t){
 $('#back').onclick=()=>{unlock();effect('tap');if(s===0)begin();else question(s-1,rounds[s-1].pool,true)};
 $('#repeat').onclick=()=>{unlock();if(!sound)toggleSound();if(voice)voice.stop();say(id,t)}
}
function question(s,pool,restore=false){
 const t=next();current=s+1;
 if(!restore)rounds[s]=makeRound(pool,s,rounds[s-1]?.view.flat()||[]);
 rounds.length=s+1;
 const r=rounds[s], [title,hint,line]=talks[s],id=played%2&&s>=2?line+'2':line;
 show('<section class="panel quiz">'+progress(s)+'<h2>'+title+'</h2><p class="aside">'+hint+'</p>'+cards(r,s)+controls(s)+'</section>');
 wire(s,id,t);say(id,t);
 for(let btn of stage.querySelectorAll('[data-k]'))btn.onclick=async()=>{
  unlock();let k=+btn.dataset.k,group=r.choices[k];if(t!==token)return;
  const v=next();effect('tap');btn.classList.add('selected');stage.querySelectorAll('button').forEach(b=>b.disabled=true);
  await delay(350);if(v!==token)return;
  if(!group.length){
   show('<section class="panel">'+introPic()+'<h2>あれ？ 魔法がとぎれたみたい。</h2><p class="aside">ひとつ前の答えを、もう一度たしかめよう。</p><button id="undo" class="gold">もどる</button></section>');
   $('#undo').onclick=()=>question(s-1,rounds[s-1].pool,true);say('retry',v);return
  }
  if(s===3){answer=group[0];return finalChoice()}
  if(s===1||s===2&&played%2){
    let line=s===1?random(['hmm','aha']):'near';
    $('.aside').textContent={hmm:'「ふうん、そっちか。」',aha:'「なるほどね。」',near:'「おっ、ちょっと見えたのだ。」'}[line];
    $('.aside').classList.add('lit');await say(line,v);if(v!==token)return;
  }
  question(s+1,group)
 }
}
function finalChoice(){
 const t=next();current=5;const id=played%2?'choose2':'choose';
 show('<section class="panel quiz">'+progress(4)+'<h2>最後は、好きなカードを１枚。</h2><p class="aside">どれでもいいよ。直感で選んでね。</p><div class="choices backs">'+[0,1,2].map(i=>'<button aria-label="'+['左','真ん中','右'][i]+'のカード" data-k="'+i+'" style="--i:'+i+'"><span>✧</span><b>☽</b><span>✧</span></button>').join('')+'</div>'+controls(4)+'</section>');
 wire(4,id,t);say(id,t);
 stage.querySelectorAll('[data-k]').forEach(btn=>btn.onclick=()=>reveal(btn))
}
async function reveal(btn){
 unlock();const t=next();current=6;effect('swirl');btn.classList.add('selected');stage.querySelectorAll('button').forEach(b=>b.disabled=true);
 await delay(500);if(t!==token)return;
 show('<section class="panel finale"><div class="vision"><img src="luna.webp" alt=""><div id="orb"></div></div><h2 id="line">もう、何も言わないで。</h2><div id="actions"></div></section>');
 await say('hush',t);if(t!==token)return;
 $('#line').textContent='心の中で、その数をもう一度。';await say('focus',t);if(t!==token)return;
 $('.vision').classList.add('glow');effect('pulse');await delay(670);if(t!==token)return;
 $('#line').textContent='きみが思い浮かべたのは……';await say(played%2?'reveal2':'reveal',t);if(t!==token)return;
 $('#line').textContent='……';effect('pulse');await delay(1150);if(t!==token)return;
 $('.vision').classList.add('reveal');if(answer===100)$('#orb').classList.add('triple');$('#orb').textContent=answer;$('#line').textContent=answer+' だね！';
 effect('shine');burst();await delay(140);if(t!==token)return;
 await say('n'+answer,t);await delay(430);if(t!==token)return;
 $('#line').textContent='当たったかな？';$('#actions').innerHTML='<button class="gold" id="yes">当たった！</button><button class="soft" id="no">ちがうよ</button>';
 $('#yes').onclick=()=>finish(true);$('#no').onclick=()=>finish(false);say('ask',t)
}
function burst(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const rect=$('#orb').getBoundingClientRect();
 for(let i=0;i<44;i++){
  let a=i*2.4,r=85+Math.random()*Math.min(390,innerWidth*.4),star=document.createElement('i');star.className='spark';star.textContent='✦';
  star.style.cssText='left:'+(rect.x+rect.width/2)+'px;top:'+(rect.y+rect.height/2)+'px;font-size:'+(9+Math.random()*19)+'px';
  document.body.append(star);star.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,offset:.18},{opacity:0,transform:'translate('+Math.cos(a)*r+'px,'+Math.sin(a)*r+'px) rotate(140deg)'}],{duration:1100+Math.random()*900,easing:'ease-out'}).onfinish=()=>star.remove()
 }
}
function finish(ok){
 const t=next();played++;current=7;
 $('#line').textContent=ok?'大せいこう！':'あれっ、魔法がすべっちゃった。';
 $('#actions').innerHTML='<button class="gold" id="again">もう一度あそぶ</button>'+(ok?'':'<button class="soft" id="check">答えを見直す</button>');
 $('#again').onclick=begin;if(!ok)$('#check').onclick=()=>question(0,all,true);
 if(ok){effect('shine');burst()}say(ok?random(['win','win2']):'miss',t)
}
$('#sound').onclick=toggleSound;
$('#home').onclick=()=>{if(current<0)return;if(current>=6||current===0)return title();$('dialog').showModal()};
$('#keep').onclick=()=>$('dialog').close();
$('#restart').onclick=()=>{$('dialog').close();title()};
title();
