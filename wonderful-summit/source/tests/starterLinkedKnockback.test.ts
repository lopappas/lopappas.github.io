import test from 'node:test';
import assert from 'node:assert/strict';
import {spellDamage,spellKnockback,rawSpellKnockback} from '../src/battle.ts';
import {roundKnockback,type SpellId} from '../src/magic.ts';

test('seven spells follow the neutral starter knockback curve at every successful quality',()=>{
 const linked:[SpellId,number][]=[['leaf',1],['bolt',.5],['flameBlade',1],['wave',2],['tidalcrest',2.2],['sneakyVine',2.6],['puddleGuard',4]];
 for(let q=0;q<=100;q++){
  const starter=rawSpellKnockback(q,'water');
  for(const id of ['fire','nature'] as const)assert.equal(rawSpellKnockback(q,id),starter);
  for(const [id,multiplier] of linked){
   assert.ok(Math.abs(rawSpellKnockback(q,id)-starter*multiplier)<1e-9);
   assert.equal(spellKnockback(q,id),roundKnockback(starter*multiplier));
  }
  assert.equal(spellKnockback(q,'puddleGuard',1,'Neutral',false,null,0,1),roundKnockback(starter*4*1.15));
  for(const upgrade of [0,1])assert.equal(spellDamage({element:'Neutral'},q,'puddleGuard',1,upgrade),spellDamage({element:'Neutral'},q,'water')*.25);
 }
});
