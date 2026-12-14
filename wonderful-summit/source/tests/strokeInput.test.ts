import test from 'node:test';
import assert from 'node:assert/strict';
import {bufferStrokePoint,drawableStrokes} from '../src/strokeInput.ts';
import {SPELLS,recognize,scoreDrawingAgainst,type Strokes} from '../src/magic.ts';
import {snapshotDrawing} from '../src/drawings.ts';

test('tap jitter stays pending while a real stroke keeps its touch-down and early curve points',()=>{
 const start={x:100,y:100};
 const tap=[start];
 for(const point of [start,{x:101,y:101},{x:102.9,y:100},start]){
  assert.equal(bufferStrokePoint(tap,point),false);
 }
 const strokes:Strokes=[];
 const curve=[start],corner={x:101,y:101},bend={x:102,y:101},crossing={x:103,y:100};
 for(const point of [corner,bend,bend])assert.equal(bufferStrokePoint(curve,point),false);
 assert.deepEqual(strokes,[]);
 assert.equal(bufferStrokePoint(curve,crossing),true);
 strokes.push(curve);
 assert.deepEqual(strokes,[[start,corner,bend,crossing]]);
});

test('scoring and drawing snapshots ignore stray taps even far outside a sigil',()=>{
 for(const spell of SPELLS){
  const taps:Strokes=[[{x:-1000,y:1000}],[{x:1000,y:1000},{x:1000,y:1000}],[]];
  const drawing=[taps[0],...spell.strokes,taps[1],taps[2]];
  assert.deepEqual(recognize(drawing),recognize(spell.strokes),spell.name);
  assert.equal(scoreDrawingAgainst(drawing,spell.strokes),scoreDrawingAgainst(spell.strokes,spell.strokes));
  assert.deepEqual(snapshotDrawing(spell.id,100,drawing,200,200).strokes,spell.strokes);
  assert.deepEqual(drawableStrokes(taps),[]);
 }
 assert.equal(recognize([[{x:1,y:1}]]).spell,null);
});
