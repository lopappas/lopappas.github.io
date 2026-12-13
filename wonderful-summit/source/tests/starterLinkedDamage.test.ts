import test from 'node:test';
import assert from 'node:assert/strict';
import {spellDamage,toxicTwigTotalDamage} from '../src/battle.ts';
import {spellPower,type SpellId} from '../src/magic.ts';

test('newly linked attacks follow the starter damage curve before existing upgrade and rounding rules',()=>{
 const neutral={element:'Neutral' as const};
 const linked:[SpellId,number,number,number][]=[['tidalcrest',1.5,1.2,1],['sneakyVine',1.9,2.25/1.9,1],['flameBlade',2.2,1.2,1],['carve',3.33,1.15,1e6]];
 for(let q=0;q<=100;q++){
  const starter=spellDamage(neutral,q,'water');
  for(const [id,multiplier,upgradeMultiplier,precision] of linked){
   assert.ok(Math.abs(spellPower(id,q)-starter*multiplier)<1e-8);
   for(const upgrade of [0,1])assert.equal(spellDamage(neutral,q,id,1,upgrade),Math.round(precision*starter*multiplier*(upgrade?upgradeMultiplier:1))/precision);
  }
  for(const upgrade of [0,1])assert.ok(Math.abs(toxicTwigTotalDamage(neutral,q,1,upgrade)-starter*2.75*(upgrade?1.15:1))<1e-5);
 }
});
