import assert from 'node:assert/strict';
import {PLAYER_SPELLS,recognize,applyRecognitionBonus} from '../src/magic.ts';
// Synthetic perturbations, NOT real player attempts. Keep this seed and sample
// generator fixed for comparable results between releases.
const ids=PLAYER_SPELLS.map(s=>s.id), N=160;
let seed=12345;
const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
const signed=()=>rnd()*2-1;
const normalize=strokes=>{let xs=strokes.flat().map(p=>p.x),ys=strokes.flat().map(p=>p.y),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys),s=Math.max(w,h);return {strokes:strokes.map(st=>st.map(p=>({x:(p.x-Math.min(...xs)-w/2)/s,y:(p.y-Math.min(...ys)-h/2)/s}))),w,h};};
const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
function densify(st){
 let t=[0]; for(let i=1;i<st.length;i++) t.push(t.at(-1)+Math.hypot(st[i].x-st[i-1].x, st[i].y-st[i-1].y));
 // Preserve original corners, add samples on longer segments.
 let r=[{...st[0],t:0}];
 for(let i=1;i<st.length;i++){let n=Math.max(1,Math.ceil((t[i]-t[i-1])/.025)); for(let k=1;k<=n;k++){let u=k/n;r.push({x:st[i-1].x+(st[i].x-st[i-1].x)*u,y:st[i-1].y+(st[i].y-st[i-1].y)*u,t:(t[i-1]+(t[i]-t[i-1])*u)/t.at(-1)});}}
 return r;
}
function sample(dense,config){
 const scale=1+signed()*config.aspect, angle=signed()*config.angle*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
 return dense.map((st,i)=>{
  const closed=Math.hypot(st[0].x-st.at(-1).x,st[0].y-st.at(-1).y)<.00001;
  const shiftX=signed()*config.shift,shiftY=signed()*config.shift;
  const controls=Array.from({length:5},()=>({x:signed()*config.warp,y:signed()*config.warp}));
  if(closed)controls[4]=controls[0];
  return st.map(p=>{const k=Math.min(3,Math.floor(p.t*4)),u=p.t*4-k,smooth=u*u*(3-2*u),x=p.x*scale+shiftX+controls[k].x*(1-smooth)+controls[k+1].x*smooth,y=p.y+shiftY+controls[k].y*(1-smooth)+controls[k+1].y*smooth;return {x:c*x-s*y,y:s*x+c*y};});
 });
}

function evaluate(strokes,id){
 const current=recognize(strokes,ids);
 const original=applyRecognitionBonus({spell:null,quality:0,candidates:current.candidates,reason:''});
 assert.equal(current.spell?.id,original.spell?.id,'Recognition must remain unchanged');
 const target=current.candidates.find(c=>c.spell.id===id);
 const accepted=current.spell?.id===id;
 const quality=accepted?current.quality:target.quality;
 assert.ok(quality>=target.quality&&quality<=target.quality+15);
 if(!accepted||target.spell.category!=='C')assert.equal(quality,target.quality);
 return {before:target.quality,after:quality,accepted};
}
function summarize(results){
 const accepted=results.filter(r=>r.accepted);
 function count(key,threshold,predicate,rows=results){
  return +((100*rows.filter(r=>predicate(r[key],threshold,r)).length)/rows.length).toFixed(1);
 }
 const avg=key=>+mean(results.map(r=>r[key])).toFixed(2);
 return {
  attempts:results.length,recognized:accepted.length,
  before:avg('before'),after:avg('after'),
  wonderfulBefore:count('before',80,(q,t,r)=>r.accepted&&q>=t),
  wonderfulAfter:count('after',80,(q,t,r)=>r.accepted&&q>=t),
  lowBefore:count('before',60,(q,t)=>q<=t),lowAfter:count('after',60,(q,t)=>q<=t),
  acceptedLowBefore:count('before',60,(q,t)=>q<=t,accepted),
  acceptedLowAfter:count('after',60,(q,t)=>q<=t,accepted),
 };
}
const configs={
 careful:{aspect:.08,angle:5,shift:.03,warp:.025},
 stress:{aspect:.15,angle:8,shift:.045,warp:.04},
};
const rows=[],groups={};
for(const spell of PLAYER_SPELLS){
 const dense=normalize(spell.strokes).strokes.map(densify),row={name:spell.name,category:spell.category};
 for(const [scenario,config] of Object.entries(configs)){
  seed=12345;
  const attempts=Array.from({length:N},()=>evaluate(sample(dense,config),spell.id));
  row[scenario]=summarize(attempts);
  for(const group of [spell.category,'ALL']) (groups[group]??={})[scenario]=(groups[group][scenario]??[]).concat(attempts);
 }
 rows.push(row);
}
const categories=Object.fromEntries(Object.entries(groups).map(([group,scenarios])=>[group,Object.fromEntries(Object.entries(scenarios).map(([scenario,results])=>[scenario,summarize(results)]))]));
console.log(JSON.stringify({samplesPerSpellPerScenario:N,configs,rows,categories},null,2));
