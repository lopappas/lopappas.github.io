import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {fileURLToPath} from 'node:url';
import {loadArt} from './helpers/loadArt.ts';
import {SPELLS} from '../src/magic.ts';
import {attachEndingGalleryScroll,nextEndingScroll,ENDING_SCROLL_DELAY,ENDING_SCROLL_STEP_MS} from '../src/endingGalleryScroll.ts';
const {EndingSpellCards,shuffledEndingSpells}=loadArt(fileURLToPath(new URL('../src/EndingSpellCards.tsx',import.meta.url)));

test('ending spell cards show only owned spell shapes in one gallery and label upgraded spells accessibly',()=>{
 const html=renderToStaticMarkup(React.createElement(EndingSpellCards,{known:['fire','water','nature','bolt','chronos'],upgrades:{bolt:1}}));
 assert.equal((html.match(/<button /g)??[]).length,5);
 assert.equal((html.match(/<svg /g)??[]).length,5);
 for(const id of ['fire','water','nature','bolt','chronos'])assert.ok(html.includes(SPELLS.find(s=>s.id===id)!.path));
 assert.equal((html.match(/class="ending-spell-row"/g)??[]).length,1);
 assert.ok(!html.includes('ending-spell-group'));
 assert.ok(html.includes('aria-label="Flare Bolt+"'));
 assert.ok(!html.includes('>Flare Bolt+<'));
 assert.ok(!html.includes('aria-label="Snowman"'));
 assert.ok(html.includes('role="status"'));
 assert.ok(html.includes('>Spells</h2>'));
});

test('ending gallery shuffles every owned spell exactly once without mutating the spellbook',()=>{
 const known=['fire','water','nature','bolt','chronos'] as const;
 const before=[...known];
 const original=SPELLS.filter(s=>before.includes(s.id as typeof known[number])).map(s=>s.id);
 const shuffled=shuffledEndingSpells([...known],()=>0).map((s:typeof SPELLS[number])=>s.id);
 assert.deepEqual(shuffled,[...original.slice(1),original[0]]);
 assert.deepEqual(known,before);
});

test('ending gallery scroll waits five seconds and advances slowly, reversing at both ends',()=>{
 assert.equal(ENDING_SCROLL_DELAY,5000);
 assert.equal(ENDING_SCROLL_STEP_MS,50);
 assert.deepEqual(nextEndingScroll(0,0,1),{position:0,direction:1});
 let state:{position:number;direction:1|-1}={position:0,direction:1};
 const positions=[];
 for(let i=0;i<8;i++){state=nextEndingScroll(state.position,3,state.direction);positions.push(state.position);}
 assert.deepEqual(positions,[1,2,3,2,1,0,1,2]);
 assert.deepEqual(nextEndingScroll(9,3,1),{position:2,direction:-1});
});

test('gallery timer runs only with overflow, pauses for interaction and cleans up',()=>{
 const row=Object.assign(new EventTarget(),{scrollWidth:100,clientWidth:100,scrollLeft:0});
 const media=Object.assign(new EventTarget(),{matches:false});
 const doc=Object.assign(new EventTarget(),{hidden:false});
 const pending=new Map<number,{fn:()=>void;delay:number}>();
 let id=0;
 const win=Object.assign(new EventTarget(),{matchMedia:()=>media,setTimeout:(fn:()=>void,delay:number)=>{pending.set(++id,{fn,delay});return id;},clearTimeout:(key:number)=>pending.delete(key)});
 const w=Object.getOwnPropertyDescriptor(globalThis,'window'),d=Object.getOwnPropertyDescriptor(globalThis,'document');
 Object.defineProperty(globalThis,'window',{value:win,configurable:true});
 Object.defineProperty(globalThis,'document',{value:doc,configurable:true});
 const tick=(delay:number)=>{
  assert.equal(pending.size,1);
  const [key,next]=pending.entries().next().value!;
  assert.equal(next.delay,delay);pending.delete(key);next.fn();
 };
 try{
  const cleanup=attachEndingGalleryScroll(row as unknown as HTMLElement);
  try{
   assert.equal(pending.size,0);
   row.clientWidth=97;win.dispatchEvent(new Event('resize'));
   tick(5000);assert.equal(row.scrollLeft,1);
   tick(50);assert.equal(row.scrollLeft,2);
   tick(50);assert.equal(row.scrollLeft,3);
   tick(50);assert.equal(row.scrollLeft,2);
   row.dispatchEvent(new Event('pointerdown'));assert.equal(pending.size,0);
   win.dispatchEvent(new Event('pointerup'));tick(5000);assert.equal(row.scrollLeft,1);
   row.scrollLeft=3;row.dispatchEvent(new Event('scroll'));tick(5000);assert.equal(row.scrollLeft,2);
   doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(pending.size,0);
   doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(pending.size,1);
   media.matches=true;media.dispatchEvent(new Event('change'));assert.equal(pending.size,0);
   media.matches=false;media.dispatchEvent(new Event('change'));assert.equal(pending.size,1);
  }finally{cleanup();}
  assert.equal(pending.size,0);
  win.dispatchEvent(new Event('resize'));assert.equal(pending.size,0);
 }finally{
  if(w)Object.defineProperty(globalThis,'window',w);else Reflect.deleteProperty(globalThis,'window');
  if(d)Object.defineProperty(globalThis,'document',d);else Reflect.deleteProperty(globalThis,'document');
 }
});
