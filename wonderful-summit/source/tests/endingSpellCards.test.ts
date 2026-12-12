import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {fileURLToPath} from 'node:url';
import {loadArt} from './helpers/loadArt.ts';
import {SPELLS} from '../src/magic.ts';
const {EndingSpellCards}=loadArt(fileURLToPath(new URL('../src/EndingSpellCards.tsx',import.meta.url)));

test('ending spell cards group only owned spell shapes by element and label upgraded spells accessibly',()=>{
 const html=renderToStaticMarkup(React.createElement(EndingSpellCards,{known:['fire','water','nature','bolt','chronos'],upgrades:{bolt:1}}));
 assert.equal((html.match(/<button /g)??[]).length,5);
 assert.equal((html.match(/<svg /g)??[]).length,5);
 for(const id of ['fire','water','nature','bolt','chronos'])assert.ok(html.includes(SPELLS.find(s=>s.id===id)!.path));
 const groupOrder=['Water spells','Fire spells','Nature spells','Ancient spells'].map(label=>html.indexOf('aria-label="'+label+'"'));
 assert.ok(groupOrder.every((position,i)=>position>=0&&(i===0||position>groupOrder[i-1])));
 assert.ok(html.includes('aria-label="Flare Bolt+"'));
 assert.ok(!html.includes('>Flare Bolt+<'));
 assert.ok(!html.includes('aria-label="Snowman"'));
 assert.ok(html.includes('role="status"'));
});
