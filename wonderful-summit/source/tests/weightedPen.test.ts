import test from 'node:test';
import assert from 'node:assert/strict';
import {createBooleanSetting} from '../src/booleanSetting.ts';
import {DEFAULT_WEIGHTED_PEN,PEN_BASE_WIDTH,PEN_MAX_LAG,modelPenStroke,penSample,preservePenTiming,finishPenStroke,WeightedPenCache} from '../src/weightedPen.ts';
import {paintSpellInk} from '../src/inkVisuals.ts';

const sample=(x:number,y:number,t:number)=>penSample({x,y},t);
const line=(step:number,dt=16)=>Array.from({length:15},(_,i)=>sample(i*step,0,i*dt));

test('weighted pen defaults on; disabling it survives reload even when a new store is created',()=>{
 const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
 const setting=createBooleanSetting('pen',DEFAULT_WEIGHTED_PEN,storage);
 assert.equal(setting.getSnapshot(),true);
 let notified=0;const unsubscribe=setting.subscribe(()=>notified++);
 setting.setEnabled(false);assert.equal(notified,1);
 assert.equal(createBooleanSetting('pen',DEFAULT_WEIGHTED_PEN,storage).getSnapshot(),false);
 unsubscribe();setting.setEnabled(true);assert.equal(notified,1);
 assert.equal(createBooleanSetting('pen',DEFAULT_WEIGHTED_PEN,storage).getSnapshot(),true);
});
test('slow strokes become heavier and fast strokes thinner, with no change to raw input',()=>{
 const slow=line(1),fast=line(14),before=structuredClone(fast);
 const a=modelPenStroke(slow,true),b=modelPenStroke(fast,true);
 assert.ok(a.at(-1)!.width>3.9);
 assert.ok(b.at(-1)!.width<2.9);
 assert.ok([...a,...b].every(p=>p.width>=2.8&&p.width<=4));
 assert.deepEqual(fast,before);
 assert.ok(Object.keys(fast[0]).every(key=>key==='x'||key==='y'));
});
test('live ink stays within bounded resistance and settles immediately at the true endpoint',()=>{
 const raw=line(14),live=modelPenStroke(raw,true),finished=modelPenStroke(raw);
 for(let i=0;i<raw.length;i++){
  assert.ok(Math.hypot(live[i].x-raw[i].x,live[i].y-raw[i].y)<=PEN_MAX_LAG+1e-8);
  assert.ok(live[i].x<=raw[i].x+1e-8);
 }
 assert.ok(live.at(-1)!.x<raw.at(-1)!.x);
 assert.equal(finished.at(-1)!.x,raw.at(-1)!.x);
 assert.ok(finished.at(-1)!.width<live.at(-1)!.width);
 assert.deepEqual(modelPenStroke(raw),finished);
 finishPenStroke(raw,1000);
 assert.equal(modelPenStroke(raw).at(-1)!.width,live.at(-1)!.width);
 const slow=line(1);
 assert.equal(modelPenStroke(slow).at(-1)!.width,modelPenStroke(slow,true).at(-1)!.width);
});
test('sharp corners stay anchored, scripted drawings remain unaltered and resize preserves timing',()=>{
 const raw=[sample(0,0,0),sample(10,0,16),sample(10,12,32),sample(2,12,48)];
 const weighted=modelPenStroke(raw,true);
 for(const i of [1,2])assert.deepEqual({x:weighted[i].x,y:weighted[i].y},raw[i]);
 const script=[{x:0,y:0},{x:20,y:10}];
 assert.deepEqual(modelPenStroke(script),script.map(p=>({...p,width:PEN_BASE_WIDTH})));
 const fast=line(14),moved=fast.map(p=>preservePenTiming(p,{x:p.x+10,y:p.y+20}));
 assert.deepEqual(modelPenStroke(moved,true).map(p=>p.width),modelPenStroke(fast,true).map(p=>p.width));
});
test('weighted paint uses a single filled outline per stroke and legacy mode still strokes the raw path',()=>{
 const raw=line(10),calls:string[]=[];
 const ctx={save(){},restore(){},translate(){},scale(){},beginPath(){calls.push('begin');},moveTo(){},lineTo(){},arc(){calls.push('arc');},closePath(){},fill(){calls.push('fill');},stroke(){calls.push('stroke');}} as unknown as CanvasRenderingContext2D;
 const cache=new WeightedPenCache();
 paintSpellInk(ctx,[raw],'#394a38',0,0,null,false,undefined,{cache,active:raw});
 assert.equal(calls.filter(c=>c==='fill').length,1);assert.equal(calls.filter(c=>c==='arc').length,raw.length);
 assert.ok(!calls.includes('stroke'));
 calls.length=0;
 paintSpellInk(ctx,[raw],'#394a38',0,0,null);
 assert.deepEqual(calls,['begin','stroke']);
 calls.length=0;
 paintSpellInk(ctx,[raw],'#394a38',1,0,1,false,undefined,{cache});
 assert.equal(calls.length,0);
});
