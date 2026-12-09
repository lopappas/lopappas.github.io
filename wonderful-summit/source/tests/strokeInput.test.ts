import test from 'node:test';
import assert from 'node:assert/strict';
import {beginStroke,drawableStrokes} from '../src/strokeInput.ts';
import {SPELLS,recognize,scoreDrawingAgainst,type Strokes} from '../src/magic.ts';
import {snapshotDrawing} from '../src/drawings.ts';

test('taps and minor pointer jitter do not create strokes, but real movement preserves the starting point',()=>{
 const strokes:Strokes=[];
 const start={x:100,y:100};
 for(const point of [start,{x:101,y:101},{x:102.9,y:100}]){
  assert.equal(beginStroke(strokes,start,point),false);
  assert.deepEqual(strokes,[]);
 }
 const point={x:103,y:100};
 assert.equal(beginStroke(strokes,start,point),true);
 strokes[0].push(point);
 assert.deepEqual(strokes,[[start,point]]);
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
