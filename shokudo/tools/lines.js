// 台本(00-voice.js, 05-recipes.js)から、作る音声の一覧を出す
const fs=require('fs'),vm=require('vm'),p=__dirname+'/../src/';
const src=['00-voice.js','05-recipes.js'].map(f=>fs.readFileSync(p+f,'utf8')).join('\n')+';({READ,DISH_READ,CAST,WISH_OK,RECIPES,SPECIAL})';
const {READ,DISH_READ,CAST,WISH_OK,RECIPES}=vm.runInNewContext(src,{performance,console});
const steps=fs.readFileSync(p+'04-steps.js','utf8'),out=[],seen=new Set(),add=(pack,who,text,speech)=>{const k=who+'|'+text;if(seen.has(k))return;seen.add(k);out.push({pack,who,text,speech})};
const warn=[];const rd=t=>{if(!READ[t])warn.push(t);return READ[t]||t};
const lines=new Set(RECIPES.flatMap(r=>r.variants.map(v=>v.line))),stepSay={};
for(const r of RECIPES)for(const s of r.steps)(stepSay[s.say]=stepSay[s.say]||new Set()).add(r.id);
for(const r of RECIPES){add('guide-'+r.id,'guide',`おまたせなのだ! ${r.name}なのだ!`,`おまたせなのだ！${DISH_READ[r.id]}なのだ！`);add('guide-'+r.id,'guide',r.tip,rd(r.tip));for(const s of r.steps)add(stepSay[s.say].size>1?'guide':'guide-'+r.id,'guide',s.say,rd(s.say))}
const later=new Set(['ふたを して むすのだ!','うえに シュッと はらって、おさらに のせるのだ!','まだなのだ!']);later.forEach(t=>add('guide-gyoza','guide',t,rd(t)));for(const t in READ)if(!lines.has(t))add('guide','guide',t,READ[t]);
for(const [id,C] of Object.entries(CAST)){if(id==='guide')continue;for(const r of RECIPES){const wt={kuma:'mori',obake:'burnt',ryu:'spicy'}[id];if(wt&&!r.variants.some(v=>v.tag===wt))continue;const pk=id+'-'+r.id;add(pk,id,C.order[0].replace('{d}',r.name),C.order[1].replace('{d}',DISH_READ[r.id]));for(const v of r.variants){add(pk,id,C.sig[0]+' '+v.line,C.sig[1]+rd(v.line));if(v.tag===wt)add(pk,id,WISH_OK[0]+' '+v.line,WISH_OK[1]+rd(v.line))}if(C.miss){const k=id+'|'+C.miss[0];if(!seen.has(k))add(id,id,C.miss[0],C.miss[1])}}}
if(warn.length)console.error('読みなし:',warn);fs.writeFileSync(__dirname+'/lines.json',JSON.stringify({cast:CAST,lines:out}));console.log(out.length,'本',new Set(out.map(x=>x.pack)).size,'ファイル');
