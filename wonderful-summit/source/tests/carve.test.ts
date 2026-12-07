import test from 'node:test';
import assert from 'node:assert/strict';
import {CARVE_COOLDOWN,CARVE_DARKNESS_SECONDS,CARVE_SWARM_SECONDS,CARVE_VISUAL_SECONDS,carveParticleFrame,carveStats} from '../src/carve.ts';
import {SPELLS,PLAYER_SPELLS,SPELL_VARIATIONS,PRACTICE_SCORING_VARIANTS,recognize,castHoldMs,damageUpgradeBonus,spellPower,strokeLength} from '../src/magic.ts';
import {practiceLesson,lessonFrame} from '../src/practiceLessons.ts';
import {newBattle,launchSpell,hitWithSpell,spellDamage,spellKnockback,stepBattle,spellCooldownRemaining,drinkPotion,scheduleGhostHand,type Battle} from '../src/battle.ts';
import {newRun,rollSpellOffers,spellPrice,camp} from '../src/run.ts';
import {practiceJourney,newPracticeBattle,practiceEffects} from '../src/practice.ts';
import {spellUpgradePreview} from '../src/spellbook.ts';
import {ENCYCLOPEDIA_ENTRIES} from '../src/encyclopedia.ts';
import {woodenShield} from '../src/shields.ts';

function field(){
 const b=newBattle('active','pack',()=>0);
 return {...b,approachAt:0,enemies:b.enemies.map((e,i)=>({...e,element:i?'Water' as const:'Fire' as const,hp:1000,maxHP:1000,x:500+i*80,attackAt:.1}))};
}
function advance(b:Battle,to:number){
 while(b.phase==='active'&&b.time<to-1e-9)b=stepBattle(b,Math.min(.1,to-b.time),()=>.99);
 return b;
}
test('Carve is a player Legendary Ancient spell with one four-stroke square grid reference and the approved lore',()=>{
 const spell=SPELLS.find(s=>s.id==='carve')!;
 assert.ok(PLAYER_SPELLS.includes(spell));assert.equal(spell.rarity,'Legendary');assert.equal(spell.element,'Ancient');assert.equal(spell.category,'C');
 assert.equal(spell.description,'Uses pure magical force to obliterate reality. Believed to be the last ancient spell discovered... before ancient magic was buried in the past.');
 assert.equal(spell.path,'M34 10 L34 90 M66 10 L66 90 M10 34 L90 34 M10 66 L90 66');
 assert.equal(spell.strokes.length,4);assert.equal(strokeLength(spell.strokes),320);
 assert.equal(SPELL_VARIATIONS.carve,undefined);assert.equal(PRACTICE_SCORING_VARIANTS.carve,undefined);
 const lesson=practiceLesson('carve')!;
 assert.deepEqual(lesson.paths,spell.strokes);assert.deepEqual(lessonFrame(lesson.paths,1).strokes,spell.strokes);
 for(const strokes of [spell.strokes,[...spell.strokes].reverse().map(s=>[...s].reverse()),[spell.strokes[2],spell.strokes[0],spell.strokes[3],spell.strokes[1]].map(s=>s.map(p=>({x:p.x*2+29,y:p.y*2-10})))]){
  const match=recognize(strokes,PLAYER_SPELLS.map(s=>s.id));assert.equal(match.spell?.id,'carve');assert.equal(match.quality,100);
 }
 assert.equal(castHoldMs('carve'),1250);assert.equal(spellPrice('carve'),150);
 const entry=ENCYCLOPEDIA_ENTRIES.find(e=>e.id==='carve')!;
 assert.equal(entry.description,spell.description);assert.equal(entry.castSeconds,1.25);
 const onlyCarve={...newRun(),spells:PLAYER_SPELLS.filter(s=>s.id!=='carve').map(s=>s.id)};
 assert.deepEqual(rollSpellOffers(onlyCarve,()=>0),['carve']);
});
test('Carve has the exact four damage and stun ranges; upgraded damage is +15% and stun is +0.5 seconds',()=>{
 const rows=[[45,20,1.5,24],[59,35,1.5,24],[60,45,2,40],[69,65,2,40],[70,80,2.5,60],[79,100,2.5,60],[80,110,3,84],[100,160,3,84]];
 for(const [q,baseDamage,stun,particles] of rows){
  assert.deepEqual(carveStats(q),{baseDamage,stun,particles});
  assert.deepEqual(carveStats(q,1),{baseDamage,stun:stun+.5,particles});
  assert.equal(spellPower('carve',q),baseDamage);
  for(const element of ['Fire','Water','Nature','Neutral'] as const){
   assert.equal(spellDamage({element},q,'carve'),baseDamage);
   assert.ok(Math.abs(spellDamage({element},q,'carve',1,1)-baseDamage*1.15)<1e-6);
   assert.equal(spellKnockback(q,'carve',100,element),0);
  }
 }
 assert.deepEqual(carveStats(44,1),{baseDamage:0,stun:0,particles:0});
 assert.equal(damageUpgradeBonus('carve'),.15);assert.equal(spellDamage({element:'Neutral'},70,'carve',1,1),92);
 assert.equal(spellDamage({element:'Neutral'},70,'carve',1,2),92);
 const preview=spellUpgradePreview('carve')!;assert.equal(preview.nextBonus,15);assert.equal(preview.currentDamage,45);assert.equal(preview.nextDamage,51.75);
 assert.equal(camp({...newRun(),screen:'camp',spells:['carve']},'carve').upgrades.carve,1);
});
test('Carve hits all and only present living enemies at release, with no projectile or knockback',()=>{
 for(const level of [0,1]){
  const b=field();b.upgrades={carve:level};
  b.enemies.push({...b.enemies[0],id:3,spawnAt:1},{...b.enemies[0],id:4,hp:0});
  const before=structuredClone(b),after=launchSpell(b,70,'#888','carve');
  assert.deepEqual(b,before);assert.equal(after.projectile,null);
  assert.equal(after.casts,1);assert.equal(after.carvePulse?.started,0);
  for(const e of after.enemies.slice(0,2)){
   assert.equal(e.hp,1000-(level?92:80));assert.equal(e.attackAt,null);
   assert.equal(e.impactStunUntil,2.5+.5*level);assert.equal(e.push,null);
  }
  assert.deepEqual(after.enemies.slice(2),b.enemies.slice(2));
  const t=advance(after,2);
  assert.equal(t.enemies[2].hp,1000);assert.equal(t.enemies[2].impactStunUntil,undefined);
  assert.ok(t.carvePulse);assert.ok(t.enemies[0].impactStunUntil!>t.time);assert.equal(advance(t,2.8).carvePulse,undefined);
 }
});
test('Carve stuns movement until the exact combat-clock boundary, clears pending attacks and never shortens a stronger stun',()=>{
 const b=field();b.enemies[0].impactStunUntil=8;
 const cast=launchSpell(b,60,'#888','carve');
 assert.equal(cast.enemies[0].impactStunUntil,8);assert.equal(cast.enemies[1].impactStunUntil,2);
 const stationary=advance(cast,2);
 assert.equal(stationary.enemies[1].x,b.enemies[1].x);
 assert.equal(stationary.playerHits,0);
 assert.ok(stepBattle(stationary,.1).enemies[1].x<stationary.enemies[1].x);
 const paused={...cast,phase:'ready' as const};assert.equal(stepBattle(paused,8),paused);
});
test('Carve follows shield, rocky and king damage rules; ancient stun applies to rocks and king orders pause',()=>{
 const fieldRock=newBattle('active','rock',()=>0);const rock=hitWithSpell(fieldRock,45,'carve');
 assert.equal(rock.enemies[0].hp,155);assert.equal(rock.enemies[0].impactStunUntil,1.5);
 const shield=woodenShield(),b=field();b.enemies[0].shield=shield;b.enemies[1].armor=30;
 const hit=hitWithSpell(b,70,'carve');assert.equal(hit.enemies[0].hp,960);assert.deepEqual(hit.enemies[0].shield,shield);assert.equal(hit.enemies[1].hp,950);assert.equal(hit.enemies[1].armor,0);
 const king=newBattle('active','goblinKing',()=>0);king.enemies[0].kingOrders!.command='defense';
 const guarded=hitWithSpell(king,70,'carve');
 assert.equal(guarded.enemies[0].hp,744);assert.equal(guarded.enemies[0].impactStunUntil,1.25);
 assert.equal(guarded.enemies[0].kingOrders?.nextAt,18.25);
 const mother=newBattle('active','mother',()=>0);mother.enemies[0].hp=80;
 const killed=hitWithSpell(mother,70,'carve');assert.ok(killed.motherSplit);assert.equal(killed.phase,'active');
 const after=advance(killed,2.1);assert.equal(after.enemies.filter(e=>e.hp>0).length,3);assert.ok(after.enemies.filter(e=>e.hp>0).every(e=>!e.impactStunUntil));
});
test('Carve uses normal combat cooldown, potion and relic rules without adding knockback or Black Flash',()=>{
 const b=field();b.furyReady=true;b.blackFlash.enabled=true;b.upgrades.carve=1;
 const cast=launchSpell(b,70,'#888','carve',0,()=>{throw Error('Carve cannot roll Black Flash');});
 assert.equal(cast.enemies[0].hp,816);assert.equal(cast.enemies[1].hp,816);
 assert.equal(cast.furyReady,false);assert.equal(cast.blackFlash.chain,false);assert.equal(spellCooldownRemaining(cast,'carve'),CARVE_COOLDOWN);
 assert.equal(launchSpell(cast,100,'#888','carve'),cast);
 const bottle={...b,potions:{...b.potions,spellBottle:1},bottledSpells:[{spellId:'carve' as const,quality:70}]};
 const sealed=advance(drinkPotion(bottle,'spellBottle'),.7);
 assert.equal(sealed.enemies[0].hp,908);assert.equal(spellCooldownRemaining(sealed,'carve'),0);
 const ghost=scheduleGhostHand({...b,furyReady:false},['carve'],()=>0);
 const auto=advance(ghost,.7);assert.equal(auto.ghostHand?.quality,80);assert.equal(auto.casts,0);assert.equal(auto.enemies[0].hp,873.5);
 assert.equal(auto.carvePulse?.quality,80);
});
test('Carve Practice uses actual upgraded effects while allowing repeat casts',()=>{
 const b=newPracticeBattle(practiceJourney(true));const cast=launchSpell(b,70,'#888','carve');
 assert.equal(b.enemies[0].hp-cast.enemies[0].hp,92);assert.ok(practiceEffects(cast).includes('Stunned 3.0s'));
 assert.equal(spellCooldownRemaining(cast,'carve'),0);
});
test('Carve waits through the blackout then swirls twice as many red and white sigils for 1.5 seconds',()=>{
 assert.equal(CARVE_DARKNESS_SECONDS,1.2);assert.equal(CARVE_SWARM_SECONDS,1.5);assert.equal(CARVE_VISUAL_SECONDS,2.7);
 for(const [q,count] of [[45,24],[60,40],[70,60],[100,84]]){
  assert.deepEqual(carveParticleFrame(q,0),[]);assert.deepEqual(carveParticleFrame(q,1.199),[]);
  const first=carveParticleFrame(q,1.45),later=carveParticleFrame(q,1.7);
  assert.equal(first.length,count);assert.equal(first.filter(p=>p.color==='#fff').length,count/2);assert.equal(first.filter(p=>p.color==='#e52c3e').length,count/2);
  assert.deepEqual(first,carveParticleFrame(q,1.45));assert.notDeepEqual(first,later);
  assert.ok(carveParticleFrame(q,2.69).every(p=>p.opacity<.1));
  assert.deepEqual(carveParticleFrame(q,2.7),[]);
 }
});
