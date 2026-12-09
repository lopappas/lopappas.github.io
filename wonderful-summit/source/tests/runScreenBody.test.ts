import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {fileURLToPath} from 'node:url';
import {loadArt} from './helpers/loadArt.ts';
import {newRun,type RunScreen} from '../src/run.ts';

const {RunScreenBody}=loadArt(fileURLToPath(new URL('../src/RunScreenBody.tsx',import.meta.url)));

test('trail, rewards, shop and campsite use exactly one relic bar with a key distinct from screen content',()=>{
 const base={...newRun(),relics:['filadoraRobes','mindRune'] as const};
 const keys=new Set<string>();
 // Exercise the same sequence of identities used when transitioning between screens.
 for(const [screen,node] of [['map',0],['rewards',0],['map',1],['shop',1],['map',2],['camp',2],['event',3],['map',4],['complete',4]] as [RunScreen,number][]){
  const props={run:{...base,screen,node,relics:[...base.relics]},contentRef:null,children:React.createElement('p',null,'Screen content')};
  const element=RunScreenBody(props);
  const children=element.props.children.filter(React.isValidElement);
  const show=['map','rewards','shop','camp'].includes(screen);
  assert.equal(children.length,show?2:1,screen);
  for(const child of children){
   assert.ok(child.key,screen);
   assert.ok(!keys.has(child.key),`Repeated sibling identity: ${child.key}`);
   keys.add(child.key);
  }
  const html=renderToStaticMarkup(element);
  assert.equal((html.match(/aria-label="Acquired relics"/g)??[]).length,show?1:0,screen);
  assert.equal((html.match(/class="run-content/g)??[]).length,1,screen);
 }
});
