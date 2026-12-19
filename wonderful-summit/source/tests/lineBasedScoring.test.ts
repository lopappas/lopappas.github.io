import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gradeDrawnCast,recognize,SPELLS,spellScoringOverlay,type SpellScoringAnalysis} from '../src/magic.ts';

test('same Scorchy outline with a different starting point scores on the lines and the overlay reports the same distances',()=>{
 const scorchy=SPELLS.find(s=>s.id==='scorchy')!;
 const [circle,...rest]=scorchy.strokes;
 const shifted=[...circle.slice(2,-1),...circle.slice(0,3)];
 const strokes=[shifted,...rest];
 const result=recognize(strokes,undefined,0,analysis=>{
  const overlay=spellScoringOverlay(analysis)!;
  assert.ok([...overlay.ink,...overlay.reference].every(({distance})=>distance<1e-9));
  assert.equal(overlay.ink.length,141);
 });
 assert.equal(result.spell?.id,scorchy.id);
 assert.equal(result.quality,100);

 const misplaced=[shifted,rest[0].map(({x,y})=>({x:x+5,y})),...rest.slice(1)];
 recognize(misplaced,[scorchy.id],0,analysis=>{
  const overlay=spellScoringOverlay(analysis)!;
  const mean=(samples:typeof overlay.ink)=>samples.reduce((sum,{distance})=>sum+distance,0)/samples.length;
  assert.ok(mean(overlay.ink)>0&&mean(overlay.reference)>0);
  assert.equal((mean(overlay.ink)+mean(overlay.reference))/2,analysis.matches[0].score.error);
 });
});

test('line scoring counts gaps across pen lifts, and stroke order leaves the result unchanged',()=>{
 const fire=SPELLS.find(s=>s.id==='fire')!;
 const [a,b,c]=fire.strokes[0];
 const toward=(start:typeof a,end:typeof a)=>({x:start.x+(end.x-start.x)*.2,y:start.y+(end.y-start.y)*.2});
 const gap=[[a,toward(a,b)],[toward(b,a),b,c,a]];
 const score=(analysis:SpellScoringAnalysis)=>{
  const overlay=spellScoringOverlay(analysis)!;
  assert.ok(overlay.reference.some(sample=>sample.distance>.045));
  assert.ok(overlay.ink.every(sample=>sample.distance<1e-9));
 };
 const result=recognize(gap,[fire.id],0,score);
 assert.ok(result.quality<80);
 assert.equal(recognize(gap.toReversed().map(stroke=>stroke.toReversed()),[fire.id],0).quality,result.quality);
});

test('recognized casts get distance-band forgiveness while scripted casts keep their original grade',()=>{
 const spell=SPELLS.find(s=>s.id==='fire')!;
 const drawing=spell.strokes.map(stroke=>stroke.map(({x,y})=>({x:x*.82,y})));
 const match=recognize(drawing,[spell.id],0,analysis=>{
  const overlay=spellScoringOverlay(analysis)!;
  const {score}=analysis.matches[0];
  const gaps=[...overlay.ink,...overlay.reference].map(sample=>sample.distance);
  assert.ok(gaps.some(gap=>gap>.015&&gap<.045));
  assert.ok(gaps.some(gap=>gap>.045));
  const weightedMean=(samples:typeof overlay.ink)=>samples.reduce((sum,{distance})=>
   sum+distance-.3*Math.max(0,Math.min(distance,.045)-.015)-.2*Math.max(0,distance-.045),0)/samples.length;
  const weightedError=(weightedMean(overlay.ink)+weightedMean(overlay.reference))/2;
  const expected=Math.round(100*Math.exp(-13*weightedError)*score.lengthPenalty);
  assert.equal(score.offsetBonus,expected-score.quality);
 });
 assert.equal(match.spell?.id,spell.id);
 assert.ok(gradeDrawnCast(match).quality>match.quality);
 assert.equal(gradeDrawnCast(match,{scriptedDrawing:true}).quality,match.quality);
});
