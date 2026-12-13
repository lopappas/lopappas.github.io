import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTACT_X,hitWithSpell,launchSpell,newBattle,spellCooldownRemaining,spellDamage,spellKnockback,stepBattle,type Battle} from '../src/battle.ts';
import {PLAYER_SPELLS,recognize} from '../src/magic.ts';
import {practiceLesson} from '../src/practiceLessons.ts';
import {spellUpgradePreview} from '../src/spellbook.ts';
import {guardianAttackCues} from '../src/sound.ts';
import {SHIELD_BURN_SECONDS,woodenShield} from '../src/shields.ts';

function advance(battle:Battle,seconds:number){
 for(let i=0;i<Math.round(seconds*100);i++)battle=stepBattle(battle,.01);
 return battle;
}

function summon(battle:Battle,quality=80){
 return launchSpell(battle,quality,'#f0a068','scorchy');
}

test('the S1 lesson keeps the eye corners aligned to the grin and recognizes Scorchy',()=>{
 const spell=PLAYER_SPELLS.find(spell=>spell.id==='scorchy')!;
 const lesson=practiceLesson('scorchy')!;
 const [circle,leftEye,rightEye,mouth]=lesson.paths;
 assert.equal(spell.rarity,'Legendary');
 assert.equal(spell.element,'Fire');
 assert.equal(lesson.paths.length,4);
 assert.equal(recognize(lesson.paths).quality,100);
 assert.equal(Math.min(...leftEye.map(point=>point.x)),mouth[0].x);
 assert.equal(Math.max(...rightEye.map(point=>point.x)),mouth[1].x);
 assert.ok(Math.abs(circle[0].y-circle.at(-1)!.y)<1e-8);
 const drawing=lesson.paths.map((stroke,index)=>stroke.map(point=>({
  x:2*point.x+17+(index%2?.5:0),y:2*point.y+4,
 })));
 const result=recognize(drawing);
 assert.equal(result.spell?.id,'scorchy');
 assert.ok(result.quality>=80);
});

test('Scorchy fires at 40 units every 1.6 seconds with Fire damage and a small push',()=>{
 for(const [element,damage] of [['Nature',23.4],['Fire',13.5],['Water',13.5]] as const){
  const field=newBattle('active');
  field.enemies[0].element=element;
  field.enemies[0].x=CONTACT_X+40;
  let battle=summon(field);
  assert.equal(spellCooldownRemaining(battle,'scorchy'),30);
  assert.equal(battle.scorchy?.hp,100);
  assert.equal(battle.scorchy?.shot,null);
  battle=advance(battle,.01);
  assert.equal(battle.scorchy?.shot?.targetId,field.enemies[0].id);
  assert.equal(battle.scorchy?.x,CONTACT_X);
  battle=advance(battle,.28);
  assert.equal(battle.enemies[0].hp,120-damage);
  const push=battle.enemies[0].push!;
  assert.ok(Math.abs(push.to-push.from-spellKnockback(80,'scorchy',1,element))<1e-8);
  battle=advance(battle,1.31);
  assert.equal(battle.scorchy?.shot,null);
  assert.ok(advance(battle,.01).scorchy?.shot);
 }
});

test('Scorchy and Scorchy+ share 2–3 knockback and Scorchy+ fires every 1.4 seconds',()=>{
 const knockback=(quality:number,upgrade=0)=>spellKnockback(quality,'scorchy',1,'Neutral',false,null,0,upgrade);
 assert.equal(knockback(44),0);
 assert.equal(knockback(45),2);
 assert.equal(knockback(100),3);
 assert.equal(knockback(60),2.5);assert.equal(knockback(80),2.5);
 for(const quality of [45,60,80,100])assert.equal(knockback(quality,1),knockback(quality));
 const expectedInterval=1.4;
 const preview=spellUpgradePreview('scorchy');
 assert.equal(preview?.guardianKnockback,null);
 assert.deepEqual(preview?.shotInterval,{current:1.6,next:expectedInterval});

 const field=newBattle('active');
 field.upgrades.scorchy=1;
 Object.assign(field.enemies[0],{element:'Neutral',x:CONTACT_X+20});
 const first=advance(summon(field),.01);
 assert.ok(Math.abs(first.scorchy!.nextShotAt-first.time-expectedInterval)<1e-9);
 const hit=advance(first,.28);
 assert.equal(hit.enemies[0].hp,120-19.8);
 const push=hit.enemies[0].push!;
 assert.ok(Math.abs(push.to-push.from-knockback(80,1))<1e-8);
 const before=advance(hit,1.11);
 assert.equal(before.scorchy?.shot,null);
 assert.ok(advance(before,.01).scorchy?.shot);
});

test('Scorchy and Scorchy+ scale to 18 and 19.8 damage at 80% quality',()=>{
 for(const [quality,base,upgraded] of [[44,0,0],[45,10.125,11.1375],[60,13.5,14.85],[75,16.875,18.5625],[80,18,19.8],[100,22.5,24.75]]){
  assert.equal(spellDamage({element:'Neutral'},quality,'scorchy'),base);
  assert.equal(spellDamage({element:'Neutral'},quality,'scorchy',1,1),upgraded);
 }
});

test('Faint Scorchy advances at 15.5 units per second and survives past its old deadline',()=>{
 const field=newBattle('active');
 field.enemies[0].spawnAt=100;
 const faint=summon(field,59);
 assert.ok(Math.abs(advance(faint,1).scorchy!.x-CONTACT_X-15.5)<1e-8);
 const late=advance(faint,30);
 assert.equal(late.scorchy?.x,CONTACT_X+250);
 assert.equal(late.scorchy?.hp,75);
});

test('guardian upgrades extend the exact firing boundary by ten units',()=>{
 for(const [id,baseRange] of [['snowman',50],['scorchy',40]] as const){
  for(const upgrade of [0,1]){
   const field=newBattle('active');
   const edge=CONTACT_X+250+baseRange+10*upgrade;
   field.approachAt=100;
   field.upgrades[id]=upgrade;
   field.enemies[0].x=edge+.01;
   const cast=launchSpell(field,80,'#f0a068',id);
   cast[id]!.x=CONTACT_X+250;
   const outside=advance(cast,.01);
   assert.equal(outside[id]?.shot,null,id);
   outside.enemies[0].x=edge;
   assert.ok(advance(outside,.01)[id]?.shot,id);
  }
  assert.deepEqual(spellUpgradePreview(id)?.guardianRange,{current:baseRange,next:baseRange+10});
 }
});

test('Snowman and Scorchy can coexist and the leading guardian takes the contact hit',()=>{
 const field=newBattle('active');
 field.approachAt=0;
 field.enemies[0].element='Neutral';
 field.enemies[0].x=CONTACT_X+68;
 const summoned=summon(launchSpell(field,80,'#69c2d6','snowman'));
 summoned.snowman!.x=CONTACT_X+40;
 summoned.scorchy!.x=CONTACT_X+60;
 const struck=advance(summoned,.01);
 assert.equal(struck.scorchy?.hp,82);
 assert.equal(struck.scorchy?.x,CONTACT_X+60);
 assert.equal(struck.snowman?.hp,155);
 assert.ok(struck.scorchy?.shot&&struck.snowman?.shot);
 const push=hitWithSpell(struck,80,'water');
 assert.ok(push.enemies[0].push);
 assert.equal(push.scorchy?.hp,82);
 const recast=summon({...struck,cooldownsDisabled:true});
 assert.equal(recast.snowman,struck.snowman);
 assert.equal(recast.scorchy?.hp,100);
});

test('Scorchy inherits half of the Fire-specific amulet bonus and upgrades like Snowman',()=>{
 const field=newBattle('active');
 field.enemies[0].element='Neutral';
 field.enemies[0].x=CONTACT_X+40;
 field.amulets.sun=true;
 field.upgrades.scorchy=1;
 const battle=advance(summon(field),.29);
 assert.equal(battle.scorchy?.hp,120);
 assert.equal(battle.enemies[0].hp,120-20.79);
 assert.deepEqual(spellUpgradePreview('scorchy')?.guardianHealth,{current:75,next:90});
});


test('Scorchy fireballs ignite wooden shields on impact and leave armor active until it breaks',()=>{
 const field=newBattle('active');
 field.approachAt=0;
 Object.assign(field.enemies[0],{element:'Fire',x:CONTACT_X+8,shield:woodenShield()});
 const flying=advance(summon(field),.28);
 assert.equal(flying.enemies[0].shield?.burnUntil,null);

 const impact=advance(flying,.01);
 const burning=impact.enemies[0];
 assert.equal(burning.hp,120-6.75);
 assert.equal(burning.shield?.burnUntil,impact.time+SHIELD_BURN_SECONDS);
 assert.equal(burning.burn,null);
 const push=burning.push!;
 assert.ok(Math.abs(push.to-push.from-spellKnockback(80,'scorchy',1,'Fire',false,burning.shield,impact.time))<1e-8);

 const next=advance(impact,1.6);
 assert.equal(next.enemies[0].shield?.burnUntil,burning.shield?.burnUntil);
 assert.ok(Math.abs(next.enemies[0].hp-(120-13.5))<1e-8);
 assert.equal(next.enemies[0].clock,burning.clock);
 assert.equal(advance(next,.6).enemies[0].shield,null);

 const unarmored=advance(next,1.6);
 assert.equal(unarmored.enemies[0].shield,null);
 assert.ok(Math.abs(unarmored.enemies[0].hp-(120-27))<1e-8);
});

test('defeated Scorchy falls, rolls for 1.2 seconds, then deals two fireballs of damage within its base or upgraded radius',()=>{
 assert.deepEqual(spellUpgradePreview('scorchy')?.blastRadius,{current:80,next:100});
 for(const upgrade of [0,1]){
  const field=newBattle('active','pack',()=>0);
  field.upgrades.scorchy=upgrade;
  field.approachAt=0;
  field.enemies=[8,14,45,75].map((offset,index)=>({...field.enemies[0],id:index+1,element:'Neutral',hp:200,maxHP:200,
   x:CONTACT_X+offset,lane:([1,0,2,1] as const)[index],
  }));
  let battle=summon(field);
  battle.scorchy={...battle.scorchy!,hp:1,shot:null,nextShotAt:Infinity};
  battle=advance(battle,.01);
  assert.equal(battle.scorchy,null);
  assert.equal(battle.scorchyDeaths?.length,1);
  battle=advance({...battle,approachAt:Infinity},1.49);
  assert.deepEqual(battle.enemies.map(enemy=>enemy.hp),[200,200,200,200]);
  const blast=advance(battle,.01);
  const expected=upgrade?[160.4,160.4,160.4,200]:[164,164,200,200];
  assert.deepEqual(blast.enemies.map(enemy=>enemy.hp),expected);
  assert.ok(Math.abs(blast.enemies[0].impactStunUntil!-(upgrade?2.71:2.51))<1e-9);
  assert.ok(Math.abs(blast.enemies[1].impactStunUntil!-(upgrade?2.71:2.51))<1e-9);
  if(upgrade)assert.ok(Math.abs(blast.enemies[2].impactStunUntil!-(upgrade?2.71:2.51))<1e-9);
  else assert.equal(blast.enemies[2].impactStunUntil,undefined);
  assert.equal(blast.enemies[3].impactStunUntil,undefined);
  assert.deepEqual(guardianAttackCues(battle,blast),['scorchyExplosion']);
  const later=advance(blast,.5);
  assert.deepEqual(later.enemies.map(enemy=>enemy.hp),expected);
  assert.deepEqual(guardianAttackCues(blast,later),[]);
  assert.equal(later.scorchyDeaths?.length,0);
 }
});

test('surviving guardians remain on the field at regular victory and through the Goblin King retreat',()=>{
 for(const encounter of ['slime','goblinKing'] as const){
  let battle=newBattle('active',encounter);
  for(const id of ['snowman','scorchy','shroomy'] as const){
   battle=launchSpell(battle,80,'#fff',id);
   assert.ok(battle[id]);
  }
  battle.enemies[0].hp=1;
  const before=battle;
  battle=launchSpell(battle,100,'#fff','sneakyVine',0,()=>.99);
  if(encounter==='goblinKing'){
   assert.ok(battle.kingRetreat);
   battle=advance(battle,3);
  }
  assert.equal(battle.phase,'victory');
  for(const id of ['snowman','scorchy','shroomy'] as const)assert.equal(battle[id],before[id]);
 }
});
