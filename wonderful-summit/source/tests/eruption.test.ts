import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpider,drinkPotion,launchSpell,newBattle,spellCooldownRemaining,spellDamage,spellKnockback,spellSlow,stepBattle,type Battle} from '../src/battle.ts';
import {COMBAT_LANE_Y,FILA_FOOT_Y} from '../src/combatLanes.ts';
import {magmaContains,magmaSize} from '../src/eruption.ts';
import {recognize,SPELLS} from '../src/magic.ts';
import {spellUpgradePreview} from '../src/spellbook.ts';
import {practiceLesson} from '../src/practiceLessons.ts';
import {combatTraceScale} from '../src/combatTracePresentation.ts';
import {MIN_CAST_QUALITY} from '../src/quality.ts';
import {SHIELD_BURN_SECONDS,woodenShield} from '../src/shields.ts';

function field(){
 const battle=newBattle('active','slime',()=>0);
 return {...battle,approachAt:Infinity,enemies:[
  {...createSpider(1,550),lane:0 as const},
  {...createSpider(2,556),lane:1 as const},
  {...createSpider(3,560),lane:2 as const},
  {...createSpider(4,635),lane:1 as const},
 ]};
}
function at(battle:Battle,time:number){
 while(battle.time<time-1e-9)battle=stepBattle(battle,Math.min(.1,time-battle.time));
 return battle;
}
const cast=(battle:Battle,quality=80)=>launchSpell(battle,quality,'#f0a068','eruption');

test('Eruption is an Uncommon Fire spell recognized from one closed, symmetric volcano outline',()=>{
 const spell=SPELLS.find(s=>s.id==='eruption')!;
 const [outline]=practiceLesson(spell.id)!.paths;
 assert.equal(spell.rarity,'Uncommon');
 assert.equal(spell.element,'Fire');
 assert.equal(combatTraceScale('eruption'),1.5);
 assert.deepEqual(outline[0],outline.at(-1));
 const result=recognize([outline.map(({x,y})=>({x:x*2+17,y:y*2+9}))]);
 assert.equal(result.spell?.id,'eruption');
 assert.ok(result.quality>=98);
});

test('Eruption warns the nearest enemy for 0.8 seconds, then knocks it back and leaves magma across all lanes',()=>{
 const state=cast(field());
 const warned=at(state,.799);
 assert.deepEqual(warned.enemies.map(e=>e.hp),[100,100,100,100]);
 assert.equal(warned.eruptionWarnings[0].targetId,1);
 assert.deepEqual(warned.magma,[]);
 assert.equal(spellCooldownRemaining(state,'eruption'),15);
 assert.equal(cast(at(state,14.99)).casts,1);
 assert.equal(cast(at(state,15)).casts,2);

 const impact=at(warned,.8);
 const hit=48;
 assert.deepEqual(impact.enemies.map(e=>e.hp),[100-hit,100,100,100]);
 assert.deepEqual(impact.eruptionWarnings,[]);
 assert.equal(impact.magma[0].impactY,COMBAT_LANE_Y[0]);
 assert.equal(impact.magma[0].x,550);
 assert.equal(impact.enemies[0].push?.to,560);
 assert.equal(impact.enemies[0].impactStunUntil,.8+1.15);
 assert.equal(impact.enemies[1].impactStunUntil,undefined);
 assert.deepEqual(impact.enemies.map(e=>spellSlow(impact,e,.8)),[.15,.15,.15,0]);
 assert.deepEqual(at(impact,1.299).enemies.map(e=>e.hp),[100-hit,100,100,100]);
 assert.deepEqual(at(impact,1.3).enemies.map(e=>e.hp),[50,98,98,100]);
 const cooled=at(impact,7.3);
 assert.deepEqual(cooled.enemies.map(e=>e.hp),[26,74,74,100]);
 assert.deepEqual(cooled.magma,[]);
 assert.deepEqual(at(cooled,8).enemies.map(e=>e.hp),cooled.enemies.map(e=>e.hp));
});

test('magma ignites wooden shields inside the pool, and they protect until they burn away',()=>{
 const battle=field();
 battle.enemies=battle.enemies.map(enemy=>({...enemy,shield:woodenShield()}));
 const impact=at(cast(battle),.8);
 assert.equal(impact.enemies[0].shield?.burnUntil,.8+SHIELD_BURN_SECONDS);
 assert.equal(impact.enemies[1].shield?.burnUntil,null);
 const firstTick=at(impact,1.3);
 assert.equal(firstTick.enemies[0].shield?.burnUntil,.8+SHIELD_BURN_SECONDS);
 assert.equal(firstTick.enemies[1].shield?.burnUntil,1.3+SHIELD_BURN_SECONDS);
 assert.equal(firstTick.enemies[1].hp,99);
 const stillBurning=at(firstTick,3.299);
 assert.equal(stillBurning.enemies[1].shield?.burnUntil,1.3+SHIELD_BURN_SECONDS);
 assert.equal(stillBurning.enemies[1].hp,96);
 const noShield=at(stillBurning,3.3);
 assert.equal(noShield.enemies[1].shield,null);
 assert.equal(noShield.enemies[1].hp,94);
 assert.deepEqual(noShield.enemies[3].shield,woodenShield());
 assert.equal(noShield.enemies[3].hp,100);
});

test('smoke tracks its target, and the stun runs concurrently with knockback',()=>{
 const battle=field();
 battle.enemies=battle.enemies.slice(0,1);
 battle.approachAt=0;
 const state=cast(battle);
 const warning=at(state,.4);
 assert.ok(warning.enemies[0].x<state.enemies[0].x);
 assert.equal(warning.eruptionWarnings[0].x,warning.enemies[0].x);
 const impact=at(warning,.8);
 const x=impact.enemies[0].x;
 assert.equal(impact.magma[0].x,x);
 const push=impact.enemies[0].push!;
 const moving=at(impact,push.ends-.01).enemies[0];
 assert.ok(moving.x>x&&moving.x<x+10);
 assert.equal(moving.impactStunUntil,impact.time+1.15);
 const afterPush=at(impact,push.ends+.01).enemies[0];
 assert.equal(afterPush.x,x+10);
 const stunEnds=impact.time+1.15;
 assert.equal(afterPush.impactStunUntil,stunEnds);
 assert.equal(at(impact,stunEnds).enemies[0].x,x+10);
 assert.ok(Math.abs(x+10-at(impact,stunEnds+.1).enemies[0].x-32*.85*.1)<1e-7);
 const outside={...impact.enemies[0],x:x-impact.magma[0].radiusX-1};
 assert.equal(spellSlow(impact,outside,1.8),0);
});

test('Eruption+ deals 54.528 direct damage and fifteen 2.5-damage ticks at 80% quality',()=>{
 const battle=field();
 battle.enemies[1].hp=150;
 const state=cast({...battle,upgrades:{eruption:1}});
 const impact=at(state,.8);
 assert.ok(Math.abs(impact.enemies[0].hp-45.472)<1e-8);
 assert.equal(impact.magma[0].damage,2.5);
 assert.equal(spellSlow(impact,impact.enemies[1],.8),.18);
 assert.equal(impact.magma[0].until,8.3);
 assert.equal(at(impact,1.3).enemies[1].hp,147.5);
 assert.equal(at(impact,8.29).enemies[1].hp,115);
 assert.equal(at(impact,8.3).enemies[1].hp,112.5);
});

test('Eruption knockback is 10 units before elemental resistance while stun follows the grade',()=>{
 for(const upgrade of [0,1])for(const [quality,stun] of [[45,.6],[59,.6],[60,.85],[69,.85],[70,1.15],[79,1.15],[80,1.15],[100,1.15]]){
  const battle={...field(),upgrades:{eruption:upgrade}};
  const enemy=at(cast(battle,quality),.8).enemies[0];
  assert.equal(spellKnockback(quality,'eruption',1.5,'Fire',true,null,0,upgrade),7.5);
  assert.equal(enemy.push?.to,enemy.x+10);
  assert.ok(Math.abs((enemy.impactStunUntil??0)-enemy.push!.started-stun)<1e-9);
 }
});

test('a Faint magma pool reaches all lanes and better casts increase size and duration',()=>{
 const faint=at(cast(field(),MIN_CAST_QUALITY),.8).magma[0];
 for(const y of COMBAT_LANE_Y)assert.ok(magmaContains(faint,faint.x,y));
 assert.ok(!magmaContains(faint,faint.x+faint.radiusX+1,FILA_FOOT_Y));
 const qualities=[MIN_CAST_QUALITY,59,60,69,70,79,80,90,100];
 const sizes=qualities.map(quality=>magmaSize(quality));
 const preview=spellUpgradePreview('eruption')!;
 assert.equal(preview.nextBonus,13.6);
 assert.deepEqual(preview.magma,{current:magmaSize(80),next:magmaSize(80,1)});
 assert.ok(sizes.every(size=>size.damage===2&&size.slow===.15));
 assert.ok(qualities.every(quality=>magmaSize(quality,1).damage===2.5&&magmaSize(quality,1).slow===.18));
 assert.deepEqual(sizes.map(size=>size.duration),[2,3,3.5,4.5,5,6,6.5,7.5,8]);
 assert.deepEqual(qualities.map(quality=>magmaSize(quality,1).duration),[3,4,4.5,5.5,6,7,7.5,8.5,9]);
 for(const q of qualities){
  const base=magmaSize(q),upgraded=magmaSize(q,1);
  assert.equal(upgraded.radiusX,base.radiusX*1.12);
  assert.equal(upgraded.radiusY,base.radiusY*1.12);
  assert.equal(upgraded.duration,base.duration+1);
  const hearthspark=spellDamage({element:'Neutral'},q,'fire');
  assert.equal(spellDamage({element:'Neutral'},q,'eruption'),Math.round(hearthspark*(48/33)*1e6)/1e6);
  assert.equal(spellDamage({element:'Neutral'},q,'eruption',1,1),Math.round(hearthspark*(48/33)*1.136*1e6)/1e6);
 }
 for(let i=1;i<sizes.length;i++){
  assert.ok(sizes[i].radiusX>sizes[i-1].radiusX);
  assert.ok(sizes[i].radiusY>sizes[i-1].radiusY);
  assert.ok(sizes[i].duration>sizes[i-1].duration);
 }
});

test('bottled Eruption uses the same ground hit and adds magma on impact',()=>{
 const battle=field();
 battle.potions.spellBottle=1;
 battle.bottledSpells=[{spellId:'eruption',quality:80}];
 const activated=drinkPotion(battle,'spellBottle');
 assert.deepEqual(activated.magma,[]);
 const warning=at(activated,.7);
 assert.equal(warning.enemies[0].hp,100);
 const hitAt=warning.eruptionWarnings[0].started+.8;
 assert.deepEqual(at(warning,hitAt-.001).magma,[]);
 const impact=at(warning,hitAt);
 assert.equal(impact.magma.length,1);
 assert.equal(impact.enemies[0].hp,100-spellDamage({element:'Neutral'},80,'eruption'));
});

test('magma ticks use the new elemental multipliers without changing the pool or its slow',()=>{
 for(const [element,factor] of [['Fire',.75],['Water',.75],['Nature',1.3],['Neutral',1]] as const){
  const battle=field();
  battle.enemies=battle.enemies.map(e=>({...e,element,hp:1000,maxHP:1000}));
  const impact=at(cast(battle),.8);
  const tick=at(impact,1.3);
  assert.ok(Math.abs(impact.enemies[1].hp-tick.enemies[1].hp-2*factor)<1e-8);
  assert.equal(impact.magma[0].slow,.15);
 }
});
