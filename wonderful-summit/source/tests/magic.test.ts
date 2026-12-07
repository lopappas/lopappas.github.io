import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SPELLS,recognize,ambiguousSpells,applyRecognitionBonus,type RecognitionResult,inkCost,strokeLength,castChargeProgress,castHoldMs,power,knockback,grade} from '../src/magic.ts';
test('each reference sigil recognizes with excellent quality',()=>{for(const s of SPELLS){const r=recognize(s.strokes);assert.equal(r.spell?.id,s.id);assert.ok(r.quality>=98);}});
test('position and uniform scale do not change quality',()=>{for(const s of SPELLS){const base=recognize(s.strokes);for(const scale of [.15,2,9]){const moved=s.strokes.map(st=>st.map(p=>({x:p.x*scale+321,y:p.y*scale-78})));const r=recognize(moved);assert.equal(r.spell?.id,s.id);assert.equal(r.quality,base.quality);}}});
test('stroke direction and order do not affect nature classification',()=>{const s=SPELLS[2];const r=recognize([...s.strokes].reverse().map(st=>[...st].reverse()));assert.equal(r.spell?.id,'nature');assert.ok(r.quality>=95);});
test('scribbles, a line, a dot, and a partial drop do not cast',()=>{const shapes=[[Array.from({length:70},(_,i)=>({x:i%2*100,y:i*2}))],[[{x:0,y:0},{x:100,y:0}]],[[{x:1,y:1}]], [SPELLS[0].strokes[0].slice(0,25)]];for(const s of shapes)assert.equal(recognize(s).spell,null);});
test('poorly proportioned shapes score below faithful shapes',()=>{const s=SPELLS[0];const distorted=s.strokes.map(st=>st.map(p=>({x:p.x*.55,y:p.y})));assert.ok(recognize(distorted).quality<recognize(s.strokes).quality-15);});
test('ink follows length and lasts 40% longer with the same 100-ink capacity',()=>{const cost=inkCost({x:0,y:0},{x:100,y:0},100);assert.ok(Math.abs(cost-(17.6/1.4))<1e-9);assert.ok(Math.abs((17.6/cost)-1.4)<1e-9);assert.equal(inkCost({x:0,y:0},{x:200,y:0},100),cost*2);assert.ok(strokeLength(SPELLS[0].strokes)>0);});
test('each spell takes its full hold time to charge',()=>{
 const expected=[
  [450,['Cursed Twig','Shroomy','Puddle Guard','Flame Blade']],
  [650,['Dewdrop','Hearthspark','Little Sprout','Sneaky Vine','Scorchy','Ender']],
  [850,['Flare Bolt','Firestorm','Bramble Leaf','Aquaspout','Eruption','Alchemize','Thistle Bush']],
  [1050,['Snowman','Torrent']],
  [1250,['Chronos Denalis','Tidalcrest','Drudge Bog','Wish','Carve']],
 ] as const;
 assert.deepEqual(expected.flatMap(([,names])=>[...names]).sort(),SPELLS.map(spell=>spell.name).sort());
 for(const [duration,names] of expected){
  for(const name of names){
   const spell=SPELLS.find(spell=>spell.name===name)!;
   assert.equal(castHoldMs(spell.id),duration,name);
   assert.ok(castChargeProgress(1000,1000+duration-1,duration)<1,name);
   assert.equal(castChargeProgress(1000,1000+duration,duration),1,name);
  }
 }
 assert.equal(castHoldMs(null),550);
 assert.equal(castChargeProgress(1000,999,500),0);
 assert.equal(castChargeProgress(1000,1600,500),1);
});

test('every faint score is weaker and every higher grade is stronger than the previous balance',()=>{
 for(let q=45;q<=100;q++){
  const oldDamage=Math.round(8+24*(q/100)**2),oldPush=24+q*.5;
  if(q<60){assert.ok(power(q)<oldDamage,`Faint damage at ${q}`);assert.ok(knockback(q)<oldPush,`Faint push at ${q}`);}
  else{assert.ok(power(q)>oldDamage,`Higher-grade damage at ${q}`);assert.ok(knockback(q)>oldPush,`Higher-grade push at ${q}`);}
  if(q>45){assert.ok(power(q)>=power(q-1));assert.ok(knockback(q)>=knockback(q-1));}
 }
 const endpoints=[[45,'Faint',8,18],[59,'Faint',12,26],[60,'Steady',19,58],[69,'Steady',23,67],[70,'Beautiful',27,81],[79,'Beautiful',33,93],[80,'Wonderful',40,111],[100,'Wonderful',64,160]] as const;
 for(const [q,label,damage,push] of endpoints){assert.equal(grade(q),label);assert.equal(power(q),damage);assert.equal(knockback(q),push);}
 assert.ok(power(100)-power(90)>power(90)-power(80));
 assert.ok(knockback(100)-knockback(90)>knockback(90)-knockback(80));
 for(const q of [-10,0,44,NaN]){assert.equal(power(q),0);assert.equal(knockback(q),0);}
 assert.equal(power(200),power(100));assert.equal(knockback(200),knockback(100));
});
test('a careful wonderful cast outperforms several faint casts',()=>{
 assert.ok(power(80)>power(59)*3);assert.ok(knockback(80)>knockback(59)*3);
 assert.ok(power(100)>power(59)*5);assert.ok(knockback(100)>knockback(59)*5);
});

test('accuracy bonuses reuse shape scores, can rescue a near miss, and preserve raw quality',()=>{
 const raw:RecognitionResult={spell:null,quality:45,candidates:[{spell:SPELLS[0],quality:45,error:.1},{spell:SPELLS[1],quality:30,error:.2}],reason:'The sigil is incomplete or its shape needs more care.'};
 const snapshot=structuredClone(raw),boosted=applyRecognitionBonus(raw,3);
 assert.equal(boosted.spell?.id,'water');assert.equal(boosted.quality,48);assert.equal(boosted.reason,'');assert.equal(boosted.candidates,raw.candidates);assert.deepEqual(raw,snapshot);
 assert.equal(applyRecognitionBonus(raw,100).quality,100);assert.equal(applyRecognitionBonus(raw,-5).quality,45);
});
test('accuracy bonuses cannot resolve ambiguous shapes or turn empty drawings into spells',()=>{
 const ambiguous:RecognitionResult={spell:null,quality:70,candidates:[{spell:SPELLS[0],quality:70,error:.1},{spell:SPELLS[1],quality:64,error:.11}],reason:'The shape is between two sigils. Make its defining details clearer.'};
 const boosted=applyRecognitionBonus(ambiguous,20);assert.equal(boosted.spell,null);assert.equal(boosted.quality,90);assert.equal(boosted.reason,ambiguous.reason);
 const empty=recognize([]);assert.deepEqual(applyRecognitionBonus(empty,100),empty);const unknown=recognize(SPELLS[0].strokes,[]);assert.deepEqual(applyRecognitionBonus(unknown,100),unknown);
});
test('reusing results applies each bonus from original scores without accumulating it',()=>{
 const raw=recognize(SPELLS[0].strokes.map(stroke=>stroke.map(p=>({...p,x:p.x*.8}))),['water']);
 const snapshot=structuredClone(raw),first=applyRecognitionBonus(raw,3),second=applyRecognitionBonus(first,10);
 assert.equal(first.quality,Math.min(100,raw.quality+3));assert.equal(second.quality,Math.min(100,raw.quality+10));assert.equal(first.candidates,raw.candidates);assert.deepEqual(raw,snapshot);
});
test('spell details include every contender within the ambiguity margin and skip other results',()=>{
 const candidates=[70,70,64,63,30].map((quality,i)=>({spell:SPELLS[i],quality,error:[.12,.1,.09,.08,.2][i]}));
 const match=(count:number,offset=0)=>applyRecognitionBonus({spell:null,quality:0,reason:'',candidates:candidates.slice(-count).map(candidate=>({...candidate,quality:candidate.quality-offset}))},20);
 assert.deepEqual(ambiguousSpells(match(5)),[SPELLS[1],SPELLS[0],SPELLS[2]]);
 assert.deepEqual(ambiguousSpells(match(2)),[]);
 assert.deepEqual(ambiguousSpells(match(2,55)),[]);
 assert.deepEqual(ambiguousSpells(recognize([])),[]);
 assert.deepEqual(ambiguousSpells(recognize([[{x:0,y:0},{x:100,y:0}]],['water'])),[]);
});
