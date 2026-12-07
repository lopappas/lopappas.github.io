import test from 'node:test';
import assert from 'node:assert/strict';
import {SPELLS,PLAYER_SPELLS,SPELL_SHAPE_CATEGORIES,SPELL_VARIATIONS,recognize,applyRecognitionBonus,scoreDrawingAgainst,type SpellId,type Strokes} from '../src/magic.ts';
import {practiceLesson} from '../src/practiceLessons.ts';

const categories={
 A:['water','puddleGuard','alchemize','sneakyVine','tidalcrest','eruption'],
 B:['fire','leaf','bolt','thistleBush','toxicTwig'],
 C:['nature','flameBlade','constellation','snowman','torrent','shroomy','ender','carve'],
 D:['wave','bog','firestorm','chronos','scorchy'],
} as const;
const spell=(id:SpellId)=>SPELLS.find(s=>s.id===id)!;
const offset=(strokes:Strokes,x=2,y=3)=>strokes.map((stroke,i)=>stroke.map(p=>({x:p.x+(i?x:0),y:p.y+(i?y:0)})));
const split=(strokes:Strokes)=>strokes.flatMap(stroke=>{
 const [a,b]=stroke,mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 return [[a,mid],[mid,...stroke.slice(1)]];
});
test('every catalog spell has an intentional shape category, including developer-only Ender',()=>{
 assert.equal(Object.keys(SPELL_SHAPE_CATEGORIES).length,4);
 for(const [category,ids] of Object.entries(categories)){
  assert.deepEqual(SPELLS.filter(s=>s.category===category).map(s=>s.id).sort(),[...ids].sort());
 }
 assert.equal(Object.values(categories).flat().length,SPELLS.length);
});
test('Category C correction preserves identity, strict score, original ink penalty, cap and optional bonus behavior',()=>{
 for(const s of PLAYER_SPELLS.filter(s=>s.category==='C')){
  const drawing=offset(s.strokes);
  const r=recognize(drawing,[s.id],0,analysis=>{
   const m=analysis.matches[0],correction=m.strokeScoring!;
   assert.ok(correction);
   assert.equal(m.score.quality,scoreDrawingAgainst(drawing,m.template.normalized.strokes));
   const expected=Math.max(m.score.quality,Math.min(m.score.quality+15,Math.round(100*(.65*m.score.shapeFactor+.35*correction.shapeFactor)*m.score.lengthPenalty)));
   assert.equal(correction.quality,expected,s.name);
   assert.equal(correction.boost,correction.quality-m.score.quality);
   assert.ok(correction.components.every(c=>c.shapeFactor>=0&&c.shapeFactor<=1));
   assert.ok(Math.abs(correction.components.reduce((sum,c)=>sum+c.weight,0)-1)<.00001);
  });
  assert.equal(r.spell,s);
  assert.ok(r.quality>=r.candidates[0].quality&&r.quality<=r.candidates[0].quality+15);
  assert.equal(applyRecognitionBonus(r,3).quality,Math.min(100,r.quality+3));
  assert.deepEqual(recognize(drawing.toReversed().map(stroke=>stroke.toReversed()),[s.id]),r);
 }
});
test('split strokes and joined Torrent paths still receive component grading without adding ink',()=>{
 for(const id of ['snowman','flameBlade','nature','constellation','shroomy'] as const){
  const draw=offset(spell(id).strokes),unsplit=recognize(draw,[id]),fragmented=recognize(split(draw),[id]);
  assert.equal(fragmented.spell?.id,id);
  assert.ok(unsplit.quality>unsplit.candidates[0].quality);
  assert.equal(fragmented.quality,unsplit.quality,id);
  assert.deepEqual(fragmented.strokeScoring,unsplit.strokeScoring,id);
  assert.deepEqual(recognize(split(draw).toReversed().map(st=>st.toReversed()),[id]),fragmented,id);
 }
 const variant=SPELL_VARIATIONS.torrent!.find(v=>v.length===1)!;
 const halves=spell('torrent').strokes.map((stroke,i)=>stroke.map(p=>({x:50+(p.x-50)*(i?.9:1),y:90+(p.y-90)*(i?.9:1)})));
 const joined=[[...halves[0].toReversed(),...halves[1].slice(1)]];
 const result=recognize(joined,['torrent']);
 assert.equal(result.spell?.id,'torrent');
 assert.equal(result.strokeScoring?.components.length,2);
 assert.ok(result.quality>result.candidates[0].quality);
 assert.equal(recognize(variant).quality,100);
 assert.equal(recognize(practiceLesson('torrent')!.paths).quality,100);
});
test('non-Category C and developer-only casts retain their original quality exactly',()=>{
 for(const s of SPELLS.filter(s=>s.category!=='C'||s.developerOnly)){
  const drawing=offset(s.strokes).map(st=>st.map(({x,y})=>({x:x*.92,y})));
  const r=recognize(drawing,[s.id]);
  assert.equal(r.strokeScoring,undefined,s.name);
  assert.equal(r.quality,r.candidates[0].quality,s.name);
 }
});
test('stroke grading cannot rescue fizzles, ambiguous matches or relic-rescued strict failures',()=>{
 const wish=spell('constellation'),blade=spell('flameBlade');
 const middle=[wish.strokes[0],[{x:15,y:59},{x:85,y:59}]];
 const ambiguous=recognize(middle,[wish.id,blade.id]);
 assert.equal(ambiguous.spell,null);
 assert.equal(ambiguous.strokeScoring,undefined);
 assert.equal(applyRecognitionBonus(ambiguous,100).spell,null);
 const capped=recognize(offset(wish.strokes,0,9),[wish.id]);
 assert.equal(capped.candidates[0].quality,52);
 assert.equal(capped.quality,67);
 assert.equal(capped.strokeScoring?.boost,15);
 const incomplete=recognize([wish.strokes[0]],[wish.id]);
 assert.equal(incomplete.spell,null);
 assert.equal(incomplete.strokeScoring,undefined);
 assert.equal(applyRecognitionBonus(incomplete,100).strokeScoring,undefined);
});
