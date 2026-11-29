import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recognize,SPELLS,SPELL_VARIATIONS,spellScoringOverlay,type SpellScoringAnalysis} from '../src/magic.ts';
import {snapshotDrawing,bestDrawing,worstDrawing} from '../src/drawings.ts';

test('line scoring accepts every exact catalog reference and variant at 100%',()=>{
 for(const spell of SPELLS)for(const strokes of [spell.strokes,...(SPELL_VARIATIONS[spell.id]??[])]){
  const result=recognize(strokes,undefined,0,undefined,'lines');
  assert.equal(result.spell?.id,spell.id,spell.name);
  assert.equal(result.quality,100,spell.name);
 }
});

test('same Scorchy outline with a different starting point scores on the lines and the overlay reports the same distances',()=>{
 const scorchy=SPELLS.find(s=>s.id==='scorchy')!;
 const [circle,...rest]=scorchy.strokes;
 const shifted=[...circle.slice(2,-1),...circle.slice(0,3)];
 const strokes=[shifted,...rest];
 assert.equal(recognize(strokes).quality,88);
 const result=recognize(strokes,undefined,0,analysis=>{
  const overlay=spellScoringOverlay(analysis)!;
  assert.equal(analysis.mode,'lines');
  assert.ok([...overlay.ink,...overlay.reference].every(({distance})=>distance<1e-9));
  assert.equal(overlay.ink.length,141);
 },'lines');
 assert.equal(result.spell?.id,scorchy.id);
 assert.equal(result.quality,100);

 const misplaced=[shifted,rest[0].map(({x,y})=>({x:x+5,y})),...rest.slice(1)];
 recognize(misplaced,[scorchy.id],0,analysis=>{
  const overlay=spellScoringOverlay(analysis)!;
  const mean=(samples:typeof overlay.ink)=>samples.reduce((sum,{distance})=>sum+distance,0)/samples.length;
  assert.ok(mean(overlay.ink)>0&&mean(overlay.reference)>0);
  assert.equal((mean(overlay.ink)+mean(overlay.reference))/2,analysis.matches[0].score.error);
 },'lines');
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
 const result=recognize(gap,[fire.id],0,score,'lines');
 assert.ok(result.quality<80);
 assert.equal(recognize(gap.toReversed().map(stroke=>stroke.toReversed()),[fire.id],0,undefined,'lines').quality,result.quality);
});

test('ending review copies preserve the cast mode and earlier captures default to point scoring',()=>{
 const spell=SPELLS[0];
 const saved=snapshotDrawing(spell.id,100,spell.strokes,400,250,undefined,'lines');
 assert.equal(bestDrawing(null,saved)?.scoringMode,'lines');
 assert.equal(worstDrawing(null,saved)?.scoringMode,'lines');
 assert.equal(snapshotDrawing(spell.id,100,spell.strokes,400,250).scoringMode,undefined);
});
