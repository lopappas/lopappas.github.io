import test from 'node:test';
import assert from 'node:assert/strict';
import {spellDamage,spellKnockback} from '../src/battle.ts';
import {spellUpgradePreview} from '../src/spellbook.ts';
import {power,knockback} from '../src/magic.ts';
test('three starter spells match every approved damage endpoint and upgrade by 20 percent',()=>{
 for(const id of ['water','fire','nature'] as const){
  assert.equal(spellUpgradePreview(id)?.nextBonus,20);
  for(const [q,damage] of [[44,0],[45,6],[52,8],[59,10],[60,15],[65,18],[69,20],[70,24],[75,26],[79,28],[80,33],[85,37],[89,40],[90,42],[95,45],[100,48]]){
   assert.equal(spellDamage({element:'Neutral'},q,id),damage);
   assert.equal(spellDamage({element:'Neutral'},q,id,1,1),Math.round(damage*1.2*10)/10);
  }
  for(let q=45;q<=100;q++){
   const damage=spellDamage({element:'Neutral'},q,id);
   assert.equal(spellDamage({element:'Neutral'},q,id,1,1),Math.round(damage*1.2*10)/10);
   if(q>45)assert.ok(damage>=spellDamage({element:'Neutral'},q-1,id));
  }
 }
});
test('other damaging spells keep their existing base curve and multipliers',()=>{
 for(const [id,factor] of [['wave',.9],['bolt',1.3],['leaf',.75],['tidalcrest',(1.265*.95)]] as const)
  for(let q=45;q<=100;q++)assert.equal(spellDamage({element:'Neutral'},q,id),Math.round(power(q)*factor));
});

test('starter spell knockback is reduced by 35 percent across the base curve',()=>{
 for(const id of ['water','fire','nature'] as const){
  for(let q=45;q<60;q++)assert.equal(spellKnockback(q,id),knockback(q)*.65);
  for(const [q,push] of [[60,38],[64,42],[69,46],[70,58],[74,62],[79,66],[80,78],[84,83],[89,90],[90,104],[95,112],[100,120]]){
   assert.equal(spellKnockback(q,id),push*.65);
   assert.equal(spellKnockback(q,id,1,'Neutral',false,null,0,1),push*.65);
  }
 }
});
