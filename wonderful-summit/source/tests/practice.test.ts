import test from 'node:test';
import assert from 'node:assert/strict';
import {SPELLS,isUpgradableSpell} from '../src/magic.ts';
import {launchSpell,alchemizeBlockReason,newBattle} from '../src/battle.ts';
import {newPracticeBattle,practiceJourney,restoreScarecrow,stepPracticeBattle,practiceDamage,practiceEffects,SCARECROW_HEALTH} from '../src/practice.ts';

test('practice grants every spell and toggles only valid upgrades without altering the journey',()=>{
 const base=practiceJourney(),upgraded=practiceJourney(true);
 assert.equal(base.playMode,'apprentice');assert.equal(base.gold,0);
 assert.equal(upgraded.playMode,'apprentice');
 assert.deepEqual(base.spells,SPELLS.map(s=>s.id));
 assert.deepEqual(base.upgrades,{});
 for(const spell of SPELLS)assert.equal(upgraded.upgrades[spell.id],isUpgradableSpell(spell.id)?1:undefined);
 assert.deepEqual(base.relics,['filadoraRobes']);
 assert.deepEqual(newPracticeBattle(base).potions,{heal:0,freeze:0,ink:0});
 assert.deepEqual(practiceJourney().upgrades,{});
});
test('every spell can hit the stationary neutral scarecrow repeatedly without ending practice',()=>{
 for(const spell of SPELLS.filter(s=>!['flameBlade','puddleGuard','thistleBush','constellation'].includes(s.id))){
  const close=spell.id==='shroomy';
  let battle=restoreScarecrow(newPracticeBattle(practiceJourney()),false,close);let total=0;
  for(let casts=0;casts<3;casts++){
   const released=launchSpell(battle,100,spell.color,spell.id,20);total+=practiceDamage(released);battle=restoreScarecrow(released,false,close);
   for(let frame=0;frame<200;frame++){
    const next=stepPracticeBattle(battle,.1,false,-1,close).battle;
    total+=practiceDamage(next);battle=restoreScarecrow(next,false,close);
    assert.equal(battle.phase,'active');assert.equal(battle.playerHP,70);assert.equal(battle.enemies[0].hp,SCARECROW_HEALTH);assert.equal(battle.enemies[0].x,close?355:560);assert.equal(battle.enemies[0].element,'Neutral');
   }
  }
  assert.ok(spell.id==='alchemize'||spell.id==='chronos'||total>0,spell.name+' deals damage');
 }
});
test('mobile scarecrow patrols both directions without attacking and time-stop freezes it',()=>{
 let battle=newPracticeBattle(practiceJourney()),direction:1|-1=-1,min=560,max=560;
 const initial=JSON.stringify(battle);
 stepPracticeBattle(battle,.1,true,direction);assert.equal(JSON.stringify(battle),initial);
 for(let i=0;i<3000;i++){
  const result=stepPracticeBattle(battle,.1,true,direction);direction=result.direction;battle=restoreScarecrow(result.battle,true);min=Math.min(min,battle.enemies[0].x);max=Math.max(max,battle.enemies[0].x);
  assert.ok(battle.enemies[0].x>=420&&battle.enemies[0].x<=640);assert.equal(battle.playerHits,0);
 }
 assert.ok(min<=421&&max>=639);
 battle={...battle,enemies:battle.enemies.map(e=>({...e,stunUntil:battle.time+3}))};
 const x=battle.enemies[0].x;
 assert.equal(stepPracticeBattle(battle,.1,true,direction).battle.enemies[0].x,x);
 assert.ok(practiceEffects(battle).some(s=>s.startsWith('Time stopped')));
});
test('slow effects reduce mobile patrol travel; damage metrics include damage over time',()=>{
 const battle=newPracticeBattle(practiceJourney());
 const slow={...battle,enemies:battle.enemies.map(e=>({...e,leafSlows:[{until:10,amount:.5}],slowUntil:10,burn:{damage:5,nextTick:.1,ticks:3}}))};
 const normal=stepPracticeBattle(battle,.1,true,-1).battle;
 const next=stepPracticeBattle(slow,.1,true,-1).battle;
 assert.ok(battle.enemies[0].x-next.enemies[0].x < battle.enemies[0].x-normal.enemies[0].x);
 assert.equal(practiceDamage(next),5);
 assert.ok(practiceEffects(next).includes('Slowed 50%'));
 assert.ok(practiceEffects(next).some(s=>s.startsWith('Burning')));
 const restored=restoreScarecrow(next,false);assert.equal(practiceDamage(restored),0);assert.ok(restored.enemies[0].burn);
});


test('practice casts start no cooldowns and every cooldown spell can be recast immediately',async()=>{
 const {SPELL_COOLDOWNS,spellCooldownRemaining,releaseSpell}=await import('../src/battle.ts');
 for(const id of Object.keys(SPELL_COOLDOWNS) as (typeof SPELLS)[number]['id'][]){
  const base=newPracticeBattle(practiceJourney()),color=SPELLS.find(s=>s.id===id)!.color;
  assert.equal(base.cooldownsDisabled,true);
  const first=launchSpell(base,100,color,id);assert.notEqual(first,base,id);
  assert.equal(spellCooldownRemaining(first,id),0,id);assert.deepEqual(first.cooldowns,{});
  const ready={...restoreScarecrow(first,false),projectile:null};
  const again=launchSpell(ready,100,color,id);assert.notEqual(again,ready,id);assert.equal(spellCooldownRemaining(again,id),0,id);
  assert.equal(spellCooldownRemaining({...base,cooldowns:{[id]:999}},id),0);
  assert.deepEqual(releaseSpell(base,id).cooldowns,{});
 }
});
test('practice-only cooldown exemption does not disable journey or tutorial cooldowns',async()=>{
 const {newBattle,releaseSpell,spellCooldownRemaining}=await import('../src/battle.ts');
 const normal=newBattle('active');assert.equal(normal.cooldownsDisabled,undefined);
 const released=releaseSpell(normal,'chronos');assert.equal(spellCooldownRemaining(released,'chronos'),30);
});

test('practice allows repeated Alchemize casts while preserving capacity and run limits',()=>{
 let battle=newPracticeBattle(practiceJourney());
 for(let i=1;i<=3;i++){
  assert.equal(alchemizeBlockReason(battle),null);
  battle=launchSpell(battle,80,'#fff','alchemize',0,()=>0);
  assert.equal(battle.casts,i);assert.equal(battle.potions.rejection,i);
 }
 assert.equal(alchemizeBlockReason(battle),'Your purse is full');
 assert.equal(launchSpell(battle,80,'#fff','alchemize'),battle);
 battle.potions.rejection=0;assert.equal(alchemizeBlockReason(battle),null);
 assert.equal(launchSpell(battle,80,'#fff','alchemize',0,()=>0).casts,4);
 assert.equal(alchemizeBlockReason({...newBattle('active'),alchemizeUsed:true}),'Alchemize has already been used this battle');
});
