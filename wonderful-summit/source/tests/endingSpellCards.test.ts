import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {fileURLToPath} from 'node:url';
import {loadArt} from './helpers/loadArt.ts';
import {SPELLS} from '../src/magic.ts';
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
});

test('ending gallery shuffles every owned spell exactly once without mutating the spellbook',()=>{
 const known=['fire','water','nature','bolt','chronos'] as const;
 const before=[...known];
 const original=SPELLS.filter(s=>before.includes(s.id as typeof known[number])).map(s=>s.id);
 const shuffled=shuffledEndingSpells([...known],()=>0).map((s:typeof SPELLS[number])=>s.id);
 assert.deepEqual(shuffled,[...original.slice(1),original[0]]);
 assert.deepEqual(known,before);
});
