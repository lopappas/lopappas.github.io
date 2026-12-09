import test from 'node:test';
import assert from 'node:assert/strict';
import {SPELLS,castHoldMs} from '../src/magic.ts';
import {SPELL_COOLDOWNS} from '../src/battle.ts';
import {SPELL_INTENSITIES,spellDetails} from '../src/spellRatings.ts';
import {SPELL_STAT_ICONS} from '../src/spellStatIcons.ts';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadArt,loadArtSource} from './helpers/loadArt.ts';
import {ENCYCLOPEDIA_ENTRIES} from '../src/encyclopedia.ts';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

test('every spell including Ender has four valid ratings, exact base cooldown/cast time, and effects',()=>{
 assert.deepEqual(Object.keys(SPELL_INTENSITIES).sort(),SPELLS.map(s=>s.id).sort());
 for(const spell of SPELLS)for(const level of [0,1]){
  const detail=spellDetails(spell.id,level);
  for(const n of [detail.cooldown,detail.damage,detail.knockback,detail.castSpeed])assert.ok(Number.isInteger(n)&&n>=0&&n<=5,spell.id);
  assert.equal(Number(detail.castText.slice(0,-1))*1000,castHoldMs(spell.id));
  const once=['alchemize','constellation'].includes(spell.id),cd=SPELL_COOLDOWNS[spell.id]??0;
  assert.equal(detail.cooldown,once?0:cd===0?5:cd===8||cd===10?4:cd===12?3:cd===15?2:1);
  assert.equal(detail.cooldownText,once?'Once / battle':cd?`${cd}s`:'None');
  assert.ok(detail.effects.trim().length);
 }
 for(const id of ['water','fire','nature','wave','ender','firestorm','tidalcrest','flameBlade','puddleGuard','sneakyVine','torrent'] as const)assert.equal(spellDetails(id).effects,'None',id);
 assert.match(spellDetails('constellation').effects,/armor/);
 assert.match(spellDetails('bolt').effects,/burn/i);
 assert.match(spellDetails('shroomy').effects,/slowing/);
 assert.equal(spellDetails('chronos').damage,0);assert.equal(spellDetails('carve').knockback,0);
 assert.equal(spellDetails('flameBlade').castSpeed,5);assert.equal(spellDetails('carve').castSpeed,1);
 for(const spell of SPELLS){
  const base=spellDetails(spell.id).effects,upgraded=spellDetails(spell.id,1).effects;
  assert.equal(base,upgraded,spell.id);
  assert.doesNotMatch(base,/\d|%/,spell.id);
 }
});
test('the four inline symbols preserve the supplied SVG paths',()=>{
 for(const [name,paths] of Object.entries(SPELL_STAT_ICONS)){
  const source=readFileSync(new URL(`../src/art/spell-stats/${name}.svg`,import.meta.url),'utf8');
  assert.match(source,/viewBox="0 0 640 640"/);
  for(const d of paths)assert.ok(source.includes(`d="${d}"`));
 }
});
test('collapsed spell entry hides details; expanded entry uses four five-segment bars and effects',()=>{
 const {SpellEntry}=loadArt(fileURLToPath(new URL('../src/SpellDetails.tsx',import.meta.url)));
 const spell=SPELLS.find(s=>s.id==='water')!;
 const collapsed=renderToStaticMarkup(React.createElement(SpellEntry,{spell,expanded:false,onToggle:()=>{}}));
 assert.match(collapsed,/aria-expanded="false"/);assert.doesNotMatch(collapsed,/spell-stat-table/);
 const html=renderToStaticMarkup(React.createElement(SpellEntry,{spell,expanded:true,onToggle:()=>{}}));
 assert.match(html,/aria-expanded="true"/);assert.match(html,/Effects:<\/strong> None/);
 assert.equal((html.match(/class="spell-stat-bar"/g)??[]).length,4);
 assert.equal((html.match(/class="filled"/g)??[]).length,15);
 assert.equal((html.match(/class="spell-stat-icon"/g)??[]).length,4);
 assert.match(html,/Cooldown/);assert.match(html,/Knockback/);assert.match(html,/Cast speed/);assert.doesNotMatch(html,/More cooldown bars|approximate ratings/);
 assert.equal((html.match(/aria-label="\d of 5"/g)??[]).length,4);
 // A detailed standalone offered entry starts fully expanded, without a trace-selection button.
 const offered=renderToStaticMarkup(React.createElement(SpellEntry,{spell:SPELLS.find(s=>s.id==='firestorm'),expanded:true}));
 assert.match(offered,/Firestorm spell statistics/);assert.match(offered,/Effects:<\/strong> None/);assert.doesNotMatch(offered,/View Firestorm sigil/);
});
test('spell offer Details is a separate sibling button, never a nested acquisition trigger',()=>{
 const {SpellOfferCard}=loadArt(fileURLToPath(new URL('../src/SpellOfferCard.tsx',import.meta.url)));
 const spell=SPELLS.find(s=>s.id==='carve')!;
 const html=renderToStaticMarkup(React.createElement(SpellOfferCard,{spell,onAcquire:()=>{throw Error('should not acquire during rendering')}}));
 assert.match(html,/<\/button><button type="button" class="spell-details-button offer-details-button"/);
 assert.match(html,/aria-label="Carve details"/);assert.match(html,/aria-haspopup="dialog"/);
 assert.doesNotMatch(html,/spell-stat-table/);
 const ring='<span class="spell-acquire-ring" aria-hidden="true"></span>';
 assert.equal((html.match(/class="spell-acquire-ring"/g)??[]).length,1);
 assert.ok(html.endsWith(`</button>${ring}</div>`),'the progress ring belongs to the outer card, after both sibling buttons');
 assert.match(html,/class="spell-offer-card" style="[^"]*--acquire-angle:0deg/);
 const learned=renderToStaticMarkup(React.createElement(SpellOfferCard,{spell,selected:true,disabled:true,onAcquire:()=>{}}));
 assert.match(learned,/class="spell-offer-card selected" style="[^"]*--acquire-angle:360deg/);
 assert.ok(learned.endsWith(`</button>${ring}</div>`),'completed hold still surrounds the full card');
 assert.match(learned,/aria-label="Carve details"/);
});
test('revealed Encyclopedia spell notes render the shared five-bar table directly below the description',()=>{
 const path=fileURLToPath(new URL('../src/Encyclopedia.tsx',import.meta.url));
 const {EncyclopediaEntryNotes}=loadArtSource(readFileSync(path,'utf8').replace("import './encyclopedia.css';",''),path);
 for(const entry of ENCYCLOPEDIA_ENTRIES){
  const html=renderToStaticMarkup(React.createElement(EncyclopediaEntryNotes,{entry}));
  if(entry.chapter==='spells'){
   assert.match(html,/<h3>Spell notes<\/h3><p>/);
   assert.match(html,/<\/p><div class="spell-details-content">/);
   assert.equal((html.match(/aria-label="\d of 5"/g)??[]).length,4);
   assert.match(html,/Effects:/);
  }else assert.doesNotMatch(html,/spell-stat-table/);
 }
});

test('Mind Rune owners see the original cast time struck out and the actual reduced time to hundredths',()=>{
 const {SpellStatTable}=loadArt(fileURLToPath(new URL('../src/SpellDetails.tsx',import.meta.url)));
 for(const spell of SPELLS){
  const standard=renderToStaticMarkup(React.createElement(SpellStatTable,{spell}));
  assert.doesNotMatch(standard,/mind-rune-time/);
  const adjusted=renderToStaticMarkup(React.createElement(SpellStatTable,{spell,mindRune:true}));
  assert.ok(adjusted.includes('<del>'+spellDetails(spell.id).castText+'</del>'));
  assert.ok(adjusted.includes('class="mind-rune-adjusted">'+(castHoldMs(spell.id,true)/1000).toFixed(2)+'s'));
  assert.match(adjusted,/aria-label="Mind Rune"/);
 }
});

test('approved spell ratings and Firestorm cooldown are inherited by upgraded entries',()=>{
 for(const level of [0,1]){
  assert.equal(spellDetails('torrent',level).knockback,4);
  for(const [id,rating] of [['eruption',5],['flameBlade',5],['toxicTwig',4],['snowman',2],['shroomy',3]] as const)assert.equal(spellDetails(id,level).damage,rating);
  assert.equal(spellDetails('firestorm',level).cooldown,3);
  assert.equal(spellDetails('firestorm',level).cooldownText,'12s');
 }
});
