const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal');
const read=key=>{try{return JSON.parse(localStorage.getItem('kenKitchen1'+key))||{}}catch{return {}}};
let saved=true;
function save(){try{localStorage.setItem('kenKitchen1records',JSON.stringify(records));localStorage.setItem('kenKitchen1sound',JSON.stringify(settings))}catch{saved=false}}
const records=read('records'), settings={on:true,music:.65,fx:1,voice:.85,...read('sound')};
let mode=0,recipe,run=null,paused=false,view='menu',lastResult;
const paths={
 hat:'M6 14C0 14 0 5 7.6 6a5 5 0 0 1 9 0C24 5 24 14 18 14v7H6Z M6 17h12 M10 13v4 M14 13v4',
 play:'M7 4 20 12 7 20Z',back:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',pause:'M8 5v14 M16 5v14',
 clock:'M9 2h6 M12 5v-3 M19 7l2-2 M12 9v4l3 2 M20.5 13.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
 volume:'M3 9h4l5-4v14l-5-4H3Z M16 9q3 3 0 6 M19 6q6 6 0 12',
 mute:'M3 9h4l5-4v14l-5-4H3Z M16 10l5 5 M16 15l5-5',
 close:'M6 6l12 12M6 18 18 6',check:'m4 12 5 6L20 6',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
 adjust:'M3 6h3m5 0h10M3 17h10m5 0h3M11 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 star:'M12 2.3l3 6.2 6.9 1-5 4.9 1.2 6.9L12 18l-6.1 3.3 1.2-6.9-5-4.9 6.9-1Z',
 home:'M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9',again:'M4 11a8 8 0 1 1 2 7 M4 5v6h6',
 trophy:'M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5M8 21h8'
};
const icon=(n,size=24)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${['star','play'].includes(n)?'currentColor':n==='hat'?'white':'none'}" stroke="currentColor" stroke-width="${n==='pause'?4:2.2}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`;
const btn=(id,label,content,cls='round')=>`<button class="${cls}" data-do="${id}" aria-label="${label}">${content}</button>`;
const round=(n,t,a=n)=>btn(a,t,icon(n));
const snd=()=>round(settings.on?'volume':'mute','音の設定','sound');
const stars=n=>'<span class="stars">'+[1,2,3].map(i=>`<i class="${n>=i?'gold':''}">${icon('star',21)}</i>`).join('')+'</span>';
const sec=ms=>(ms/1000).toFixed(1)+'秒';
const rec=r=>records[r.id]||{count:0,stars:0};
const control=(id,text,cls='primary')=>btn(id,text,text,cls);
function menu(){
 view='menu';run=null;paused=false;modal.hidden=true;sound.stopVoice();sound.room();
 const count=recipes.filter(r=>rec(r).count).length;
 app.innerHTML=`<main class="menu"><header><div class="logo">${icon('hat',62)}<h1>けんちゃんの<span>キッチン</span></h1></div><div class="tools">${snd()}${round('adjust','あそびかたと設定','help')}</div></header>
 <nav><h2>なにを作る？</h2><div class="modes">${btn('normal','じっくり',icon('hat')+'じっくり',mode?'':'active')}${btn('time','タイムアタック',icon('clock')+'タイムアタック',mode?'active':'')}</div></nav>
 <section class="grid">${recipes.map((r,i)=>btn('r'+i,r.title,`<div class="pic"><img src="${r.photo}" alt=""><small class="lv${r.level}">${['','かんたん','ふつう','むずかしい'][r.level]}</small></div><div class="caption"><div><b>${r.title}</b><div class="line">${mode?icon('clock',17)+(rec(r).time?sec(rec(r).time):'--.- 秒'):stars(rec(r).stars)}<em>${r.steps.length}ステップ</em></div></div><span class="arrow">${icon('play',20)}</span></div>`,'card')).join('')}
 ${btn('book','りょうりノート',`<div class="paper"><div class="rings"></div>${icon('book',52)}<b>りょうりノート</b><span>作った料理　<strong>${count}</strong> / ${recipes.length} 品</span><div class="dots">${recipes.map(r=>'<i class="'+(rec(r).count?'done':'')+'">'+icon(rec(r).count?'check':'star',17)+'</i>').join('')}</div></div>`,'notebook')}</section></main>`
}
function popup(content,extra=''){
 if(run&&!paused){paused=true;run.pauseAt=performance.now();run.drag=null;sound.room();sound.stopVoice()}
 modal.hidden=false;modal.innerHTML=`<article class="${extra}">${round('close','とじる')} ${content}</article>`
}
function closePop(){
 modal.hidden=true;modal.innerHTML='';
 if(run&&paused){let diff=performance.now()-run.pauseAt;run.start+=diff;run.t+=diff;if(run.lock)run.until+=diff;paused=false;ambience();tell()}
}
function mixer(){
 popup(`<h2>音のせってい</h2>${control('mute',settings.on?'音をオフにする':'音をオンにする','soft')}
 ${[['music','音楽'],['fx','料理の音'],['voice','声のガイド']].map(([key,name])=>`<label>${name}<input type="range" value="${settings[key]*100}" data-mix="${key}" aria-label="${name}" min="0" max="100" step="5"><output>${Math.round(settings[key]*100)}</output></label>`).join('')}
 <p>声は、端末の日本語の読み上げを使うよ。</p>${control('test','音をためす','soft')}${control('close','できた')}`)
}
function book(){
 popup(`<h2>${icon('book')} りょうりノート</h2><p>料理をえらぶと 作り方が見られるよ</p>${recipes.map((r,i)=>btn('r'+i,r.title,`<img src="${r.photo}" alt=""><div>${r.title}　${rec(r).count}回<br>${stars(rec(r).stars)}　${rec(r).time?sec(rec(r).time):'--.- 秒'}</div>${icon('next')}`,'row')).join('')}<p>${saved?'記録はこのブラウザにのこるよ':'このブラウザでは記録を保存できないよ'}</p>`)
}
function info(i){
 recipe=recipes[i];
 popup(`<div class="intro"><img src="${recipe.photo}" alt=""><div><small>${mode?'タイムアタック':'じっくり'}</small><h2>${recipe.title}</h2>${stars(rec(recipe).stars)}</div></div>
 <ol>${recipe.steps.map(a=>'<li>'+a[2]+'</li>').join('')}</ol>
 <p>${mode?'スタートから完成までの速さをきそうよ！':'時間はたっぷり。ミスなしで星3つをめざそう！'}<br>本当に作るときは おとなといっしょにね。</p>
 ${control('start','スタート！')}`,'preview')
}
function pause(){
 popup(`<h2>ひとやすみ</h2>${control('close','つづける')}${control('start','はじめから','soft')}${control('home','料理をえらびなおす','soft')}`)
}
function begin(){
 window.scrollTo(0,0);
 modal.hidden=true;paused=false;view='cook';
 run={step:0,start:performance.now(),miss:0,points:0};
 app.innerHTML=`<main class="cook"><header>${round('pause','一時停止')}<b>${recipe.title}</b><div id="steps"></div><span id="clock">${mode?'0.0秒':'じっくり'}</span>${snd()}</header><div class="guide"><div id="guide"></div>${round('volume','もう一度聞く','repeat')}</div><div id="zone"><canvas width="1530" height="918"></canvas><div id="fx"></div></div><footer><span id="hint"></span><strong id="score"></strong></footer></main>`;
 initBoard();nextStep()
}
function tell(){if(run&&!run.lock)sound.say(run.a[3])}
function nextStep(){
 const r=run;
 r.a=recipe.steps[r.step];r.t=performance.now();r.done=0;r.drag=null;r.lock=false;r.hits=[];r.errors=0;r.pen=[];r.anim=null;r.last=0;r.progress=0;r.trace=0;r.dir=0;r.mixSound=0;r.shownTime=0;
 const [kind,,title,action,data]=r.a;
 r.total=kind==='cut'?data.length*4:Array.isArray(data)?data.length:data||1;
 $('#steps').innerHTML=recipe.steps.map((a,i)=>'<i class="'+(i<r.step?'passed':i===r.step?'now':'')+'"></i>').join('');
 $('#guide').innerHTML=`<b><small>${r.step+1} / ${recipe.steps.length}</small> ${title}</b><span>${action}</span>`;
 $('canvas').setAttribute('aria-label',action);
 $('#fx').textContent='';hint();ambience();tell()
}
function hint(){
 const r=run;
 $('#hint').textContent=({drop:'材料をタップ または ドラッグ',finish:'タップ または ドラッグ',cut:'点線にそって スッ！',mix:'大きく円をかこう',heat:'緑のまん中で どこでもタップ！',sauce:'左から右へ、右から左へ！',flip:'上にすばやく！',turn:'下から上へ！',rub:'左右にシャカシャカ！',fill:'指をすべらせてもOK',tako:'穴をタップ！'})[r.a[0]];
 $('#score').textContent=r.a[0]==='heat'?'タイミング！':r.done+' / '+r.total
}
function finish(){
 let r=run,time=r.time,old=rec(recipe),best=mode&&(!old.time||time<old.time);
 let pts=Math.round(r.points/recipe.steps.length),rank=pts>=95?3:pts>=76?2:1;
 records[recipe.id]={count:old.count+1,stars:Math.max(old.stars,rank),time:best?time:old.time,score:Math.max(old.score||0,pts)};save();
 run=null;view='result';sound.room();sound.play('win');sound.say('できあがり！ おいしそう！');
 app.innerHTML=`<main class="result"><article><img src="${recipe.photo}" alt="${recipe.title}"><section><h2>${recipe.title}<br>できあがり！</h2>${stars(rank)}<h3>${pts}点　${mode?sec(time):'合計 '+rec(recipe).count+' 回'}</h3>${best?'<b class="best">自己ベスト！</b>':''}<p>${recipe.tip}</p>${control('start','もう一度作る')}${control('home','ほかの料理を作る','soft')}</section></article></main>`;
 for(let i=0;i<52;i++){let el=document.createElement('i');el.className='confetti';el.style.cssText='left:'+Math.random()*100+'%;background:'+['#eb6344','#fdba28','#369880','#ff8fa2'][i%4]+';animation-delay:'+Math.random()*.9+'s';app.append(el)}
}
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-do]');if(!b)return;
 sound.wake();sound.play('click');let a=b.dataset.do;
 if(/^r\d+$/.test(a))return info(+a.slice(1));
 switch(a){
 case 'normal':case 'time':mode=+(a==='time');menu();break;
 case 'home':menu();break;case 'start':begin();break;case 'book':book();break;
 case 'close':closePop();break;case 'pause':pause();break;case 'repeat':tell();break;
 case 'help':popup(`<h2>あそびかた</h2><p>「じっくり」は時間を気にせず、何度でもやり直せるよ。「タイムアタック」は料理ごとの最速記録にチャレンジ！</p><p>点線をなぞって切ったり、丸くまぜたりしてね。緑のまん中で火を止めると高得点！ 失敗しても、もう一度ねらえるよ。</p><p>各ステップの平均が95点以上で星3つ、76点以上で星2つ。星と最速記録は「りょうりノート」で見られるよ。</p>${control('sound','音のせってい','soft')}${control('close','わかった！')}`);break;
 case 'sound':mixer();break;
 case 'mute':settings.on=!settings.on;save();sound.sync();mixer();break;
 case 'test':sound.play('cut');sound.say('いっしょに作ろう！');break
 }
 if($('[data-do="sound"].round'))$('[data-do="sound"].round').innerHTML=icon(settings.on?'volume':'mute')
});
modal.oninput=e=>{let k=e.target.dataset.mix;if(k){settings[k]=e.target.value/100;e.target.nextElementSibling.textContent=e.target.value;sound.sync();save()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(run&&!paused)pause();sound.suspend()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape')modal.hidden?(run&&pause()):closePop()});
menu();
