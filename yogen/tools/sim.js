const B=require('../brain.js');
function play(n,lies){ // lies: set of question indexes to lie on
  const s=B.create(); let i=0,q; const seq=[];
  const real=(q,x)=>q.f(x)?'yes':q.g?(q.g(x)?'no':'none'):'no';
  while(q=B.next(s)){ let a=real(q,n); if(lies.has(i)) a=a==='yes'?'no':'yes'; B.answer(s,q,a); seq.push(q.id); i++; }
  const main=i; let t=B.top(s), c=B.claim(t), extra=0;
  if(!c.f(n)){ B.answer(s,c,'no'); while(q=B.retry(s,extra)){ if(q.A.length<5)throw "few";B.answer(s,q,real(q,n)); extra++; } } else B.answer(s,c,'yes');
  return {ok:B.top(s)===n,main,extra,seq};
}
let mx=0,bad=0,hist={},pat={},N=0,cards={};
for(let r=0;r<400;r++)for(let n=1;n<=100;n++){const g=play(n,new Set());N++;if(!g.ok)bad++;hist[g.main]=(hist[g.main]||0)+1;const p=g.seq.map(x=>'sky paper fan hands'.includes(x)?x:'V').join(' ');pat[p]=(pat[p]||0)+1}
console.log('honest',N,'miss',bad,hist);
console.log(Object.entries(pat).sort((a,b)=>b[1]-a[1]).slice(0,14), Object.keys(pat).length);
for(const L of [1,2]){let ok=0,T=0,ex={},m=0;for(let r=0;r<200;r++)for(let n=1;n<=100;n++){const l=new Set();while(l.size<L)l.add(Math.random()*6|0);const g=play(n,l);T++;ok+=g.ok;ex[g.extra]=(ex[g.extra]||0)+1;m=Math.max(m,g.main+g.extra)}console.log('lies',L,ok/T,ex,'max total',m)}
