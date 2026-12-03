import test from 'node:test';
import assert from 'node:assert/strict';
import {SPELLS,SPELL_VARIATIONS,recognize,applyRecognitionBonus,gradeDrawnCast,spellScoringOverlay,type Strokes} from '../src/magic.ts';
import {launchGradedSpell,launchSpell,newBattle,relicAccuracyBonus,robesBonus} from '../src/battle.ts';
import {guardianStats} from '../src/guardian.ts';

test('all scoring references are perfect regardless of stroke order, direction or scale',()=>{
 for(const spell of SPELLS)for(const shape of [spell.strokes,...(SPELL_VARIATIONS[spell.id]??[])]){
  const expected=recognize(shape);
  assert.equal(expected.spell?.id,spell.id);
  assert.equal(expected.quality,100,spell.name);
  const reversed=shape.toReversed().map(stroke=>stroke.toReversed());
  assert.deepEqual(recognize(reversed),expected,spell.name);
  for(const scale of [.2,3]){
   const moved=reversed.map(stroke=>stroke.map(({x,y})=>({x:x*scale+321,y:y*scale-78})));
   const match=recognize(moved);
   assert.equal(match.spell?.id,spell.id);
   assert.equal(match.quality,100,spell.name);
  }
 }
});

test('reordering and reversing rough strokes preserves candidate scores and spell decisions',()=>{
 let seed=9183;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
 for(const spell of SPELLS){
  const rough=spell.strokes.map(stroke=>stroke.map(({x,y})=>({x:x+(random()-.5)*12,y:y+(random()-.5)*12})));
  const reordered=[...rough.slice(1),rough[0]].map((stroke,i)=>i%2?stroke:stroke.toReversed());
  assert.deepEqual(recognize(reordered),recognize(rough),spell.name);
 }
});

test('recognition handles empty ink, learned spell limits and accuracy bonuses',()=>{
 const water=SPELLS.find(s=>s.id==='water')!;
 for(const stretch of [.35,.45,.55,.65,.75,.85]){
  const strokes=water.strokes.map(stroke=>stroke.map(p=>({x:p.x*stretch,y:p.y})));
  const known=['water','fire','nature'] as const;
  const raw=recognize(strokes,[...known]);
  for(const bonus of [3,7,10])assert.deepEqual(recognize(strokes,[...known],bonus),applyRecognitionBonus(raw,bonus));
 }
 for(const strokes of [[],[[]],[[{x:0,y:0}]],[[{x:0,y:0},{x:0,y:0}]]] as Strokes[]){
  const empty=recognize(strokes,[],100);
  assert.equal(empty.spell,null);assert.equal(empty.quality,0);assert.deepEqual(empty.candidates,[]);
 }
 assert.deepEqual(recognize(water.strokes,[]).candidates,[]);
 assert.deepEqual(recognize(water.strokes,['fire','nature']).candidates.map(candidate=>candidate.spell.id).sort(),['fire','nature']);
});
test('cache reuse does not mutate input or leak mutable candidate results into later attempts',()=>{
 const shapes=structuredClone(SPELLS),input=structuredClone(SPELLS[0].strokes),before=structuredClone(input),expected=recognize(input);
 const first=recognize(input);first.candidates[0].quality=0;first.candidates.reverse();assert.deepEqual(recognize(input),expected);assert.deepEqual(input,before);assert.deepEqual(SPELLS,shapes);
});

test('scoring diagnostics preserve recognition and overlay the exact winning variant',()=>{
 const variant=SPELL_VARIATIONS.firestorm![0];
 const drawing=variant.map(stroke=>stroke.map(({x,y})=>({x:x*2+10,y:y*2+30})));
 const baseline=recognize(drawing);
 const observed=recognize(drawing,undefined,0,analysis=>{
  assert.equal(analysis.matches[0].variant,1);
  assert.equal(analysis.matches[0].spell.id,'firestorm');
  assert.deepEqual(analysis.matches.map(({spell,score})=>({spell,quality:score.quality,recognitionQuality:score.recognitionQuality,error:score.error})),baseline.candidates);
  const overlay=spellScoringOverlay(analysis)!;
  assert.equal(overlay.ink.length,141);
  assert.deepEqual(overlay.trace.map(stroke=>stroke.length),drawing.map(stroke=>stroke.length));
  for(const [i,stroke] of overlay.trace.entries())for(const [j,{x,y}] of stroke.entries()){
   assert.ok(Math.hypot(x-drawing[i][j].x,y-drawing[i][j].y)<1e-12);
  }
  assert.ok(overlay.ink.every(sample=>sample.distance<1e-12));
  assert.ok(overlay.reference.every(sample=>sample.distance<1e-12));
  assert.notDeepEqual(spellScoringOverlay(analysis,'fire')?.trace,overlay.trace);
 });
 assert.deepEqual(observed,baseline);
});

test('scoring overlay explains errors in both directions on a fizzle',()=>{
 const twig=SPELLS.find(spell=>spell.id==='toxicTwig')!;
 const [bottom,joint,,tip]=twig.strokes[0];
 const rough=[[bottom,joint,{x:joint.x-24,y:20},tip]];
 const result=recognize(rough,['toxicTwig'],0,analysis=>{
  const overlay=spellScoringOverlay(analysis)!;
  const distances=[overlay.ink,overlay.reference].map(points=>
   points.reduce((sum,{distance})=>sum+distance,0)/points.length,
  );
  assert.ok(distances.every(gap=>gap>0));
  assert.equal((distances[0]+distances[1])/2,analysis.matches[0].score.error);
  assert.ok(analysis.matches[0].score.lengthPenalty>0);
 });
 assert.equal(result.spell,null);
 assert.deepEqual(result,recognize(rough,['toxicTwig']));
});

test('the first three percent of each point gap is discounted by 75 percent in both directions, with ink length unchanged',()=>{
 const drawing:Strokes=[
  [{x:298,y:1104},{x:297,y:922},{x:452,y:917},{x:453,y:1093}],
  [{x:236,y:1107},{x:244,y:1103},{x:521,y:1102}],
 ];
 const result=recognize(drawing,undefined,0,analysis=>{
  const match=analysis.matches.find(m=>m.spell.id==='snowman')!;
  const {ink,reference}=spellScoringOverlay(analysis,'snowman')!;
  const gaps=[...ink,...reference].map(point=>point.distance);
  assert.ok(gaps.some(gap=>gap>0&&gap<.03));
  assert.ok(gaps.some(gap=>gap>.03));
  const mean=(points:typeof ink)=>points.reduce((sum,{distance})=>
   sum+Math.min(distance,.03)*.25+Math.max(0,distance-.03),0)/points.length;
  const expected=(mean(ink)+mean(reference))/2;
  assert.ok(Math.abs(match.score.effectiveError-expected)<1e-12);
  assert.equal(match.score.shapeFactor,Math.exp(-match.score.effectiveError*13));
  assert.equal(match.score.lengthPenalty,Math.exp(-Math.abs(Math.log(match.score.lengthRatio))*1.8));
  assert.equal(match.score.recognitionQuality,59);
  assert.equal(match.score.quality,75);
 });
 assert.equal(result.spell?.id,'snowman');
 assert.equal(result.quality,75);
});
test('each scoring toggle applies to its own spells, both together add one bonus, and fizzles keep their recognition score',()=>{
 const eligible=['Drudge Bog','Firestorm'];
 for(const spell of SPELLS){
  for(const [raw,expected] of [[45,50],[55,60],[65,70],[77,80],[90,92],[99,99],[100,100]]){
   const rawMatch={spell:null,quality:0,candidates:[{spell,quality:raw,error:0}],reason:''};
   const recognized=applyRecognitionBonus(rawMatch);
   assert.strictEqual(gradeDrawnCast(recognized),recognized);
   const quality=eligible.includes(spell.name)?expected:raw;
   assert.deepEqual(gradeDrawnCast(recognized,{difficultSpells:true}),{...recognized,spell,quality});
   assert.deepEqual(gradeDrawnCast(recognized,{allSpells:true}),{...recognized,spell,quality:expected});
   assert.deepEqual(gradeDrawnCast(recognized,{allSpells:true,difficultSpells:true}),{...recognized,spell,quality:expected});
  }
 }
 const spell=SPELLS.find(s=>s.id==='snowman')!,other=SPELLS[0];
 for(const [score,runnerUp] of [[44,0],[77,71]]){
  const rawMatch={spell:null,quality:0,candidates:[{spell,quality:score,error:0},{spell:other,quality:runnerUp,error:0}],reason:''};
  const recognized=applyRecognitionBonus(rawMatch);
  assert.equal(recognized.spell,null);
  assert.strictEqual(gradeDrawnCast(recognized,{allSpells:true,difficultSpells:true}),recognized);
 }
});

test('globally boosted Snowman uses the displayed quality while both robes count True Wonderful from raw accuracy',()=>{
 const base=newBattle('active');
 const spell=SPELLS.find(s=>s.id==='snowman')!;
 for(const artisan of [false,true]){
  const state={...base,castingRelics:{...base.castingRelics,calculus:true},robes:{...base.robes,enabled:true,artisan}};
  for(const [rawQuality,expected] of [[77,83],[80,86]]){
   const rawMatch={spell,quality:rawQuality,candidates:[{spell,quality:rawQuality,error:0}],reason:''};
   const recognized=applyRecognitionBonus(rawMatch,relicAccuracyBonus(state,rawQuality));
   assert.strictEqual(gradeDrawnCast(recognized,{difficultSpells:true}),recognized);
   const match=gradeDrawnCast(recognized,{allSpells:true});
   assert.equal(match.quality,expected);
   const cast=launchGradedSpell(state,{rawQuality,quality:match.quality},spell.color,spell.id);
   assert.equal(cast.snowman?.quality,expected);
   assert.equal(cast.snowman?.hp,guardianStats('snowman',expected).hp);
   assert.deepEqual(cast.robes.spells,rawQuality===80?['snowman']:[]);
   assert.equal(robesBonus(cast),rawQuality===80?(artisan?4:2):0);
   assert.equal(launchSpell(state,rawQuality,spell.color,spell.id).snowman?.quality,rawQuality+3);
  }
 }
});
