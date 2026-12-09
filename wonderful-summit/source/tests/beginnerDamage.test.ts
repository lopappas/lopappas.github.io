import {roundKnockback} from '../src/magic.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spellDamage,spellKnockback,newBattle,hitWithSpell} from '../src/battle.ts';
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
 for(const [id,factor] of [['tidalcrest',(1.265*.95)]] as const)
  for(let q=45;q<=100;q++)assert.equal(spellDamage({element:'Neutral'},q,id),Math.round(power(q)*factor));
});

test('starter spell knockback is reduced by 35 percent across the base curve',()=>{
 for(const id of ['water','fire','nature'] as const){
  for(let q=45;q<60;q++)assert.equal(spellKnockback(q,id),roundKnockback(knockback(q)*.65));
  for(const [q,push] of [[60,38],[64,42],[69,46],[70,58],[74,62],[79,66],[80,78],[84,83],[89,90],[90,104],[95,112],[100,120]]){
   assert.equal(spellKnockback(q,id),roundKnockback(push*.65));
   assert.equal(spellKnockback(q,id,1,'Neutral',false,null,0,1),roundKnockback(push*.65));
  }
 }
});

test('Aquaspout and Bramble Leaf deal 110% of base Dewdrop at every cast quality with their 20% upgrades',()=>{
 for(let q=45;q<=100;q++){
  const base=spellDamage({element:'Neutral'},q,'water');
  for(const [id,upgrade] of [['wave',1.2],['leaf',1.2]] as const){
   for(const level of [0,1]){
    const expected=Math.round(base*1.1*(level?upgrade:1)*1e6)/1e6;
    assert.equal(spellDamage({element:'Neutral'},q,id,1,level),expected);
    const battle=newBattle('active');
    battle.enemies[0]={...battle.enemies[0],element:'Neutral',hp:1000,maxHP:1000,x:350};
    battle.upgrades[id]=level;
    assert.ok(Math.abs(1000-hitWithSpell(battle,q,id).enemies[0].hp-expected)<1e-8);
   }
  }
 }
 assert.equal(spellUpgradePreview('wave')?.nextBonus,20);
 assert.equal(spellUpgradePreview('leaf')?.nextBonus,20);
});

test('knockback rounds to nearest half unit, including quarter-unit ties',()=>{
 for(const [raw,expected] of [[0,0],[.24,0],[.25,.5],[.74,.5],[.75,1],[10.24,10],[10.25,10.5],[10.74,10.5],[10.75,11]]){
  assert.equal(roundKnockback(raw),expected);
 }
});

test('Flare Bolt scales from current Hearthspark at 135%, upgrades by 15% and burns for one quarter of direct damage',()=>{
 for(let q=45;q<=100;q++)for(const level of [0,1]){
  const base=spellDamage({element:'Neutral'},q,'fire');
  const expected=Math.round(base*1.35*(level?1.15:1)*1e6)/1e6;
  assert.equal(spellDamage({element:'Neutral'},q,'bolt',1,level),expected);
  const b=newBattle('active');b.upgrades.bolt=level;b.enemies[0]={...b.enemies[0],element:'Neutral',hp:1000,maxHP:1000};
  const hit=hitWithSpell(b,q,'bolt');assert.ok(Math.abs(1000-hit.enemies[0].hp-expected)<1e-8);
  assert.ok(Math.abs(hit.enemies[0].burn!.damage*3-expected*.25)<1e-8);
 }
});
