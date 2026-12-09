import {rawSpellKnockback} from '../src/battle.ts';
import {roundKnockback} from '../src/magic.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {FILA_FOOT_Y} from '../src/combatLanes.ts';
import {SPELLS} from '../src/magic.ts';
import {newBattle,hitWithSpell,spellDamage,spellKnockback,firestormTickDamage,bogTickDamage,launchSpell,stepBattle,CONTACT_X,eliteRush,ENEMY_BACK_X,type Battle} from '../src/battle.ts';
import {newRun,startRun,enterNode,battleForRun,finishBattle,encounterGold} from '../src/run.ts';
const field=()=>{const b=newBattle('active','goblinKing',()=>0);b.approachAt=1000;b.enemies[0].x=350;return b;};
function advance(b:Battle,seconds:number){for(let i=0;i<Math.round(seconds*100);i++)b=stepBattle(b,.01);return b;}
test('boss choice is exactly 50/50 at run start and never rerolls on entering or rebuilding node 12',()=>{
 const counts={mother:0,goblinKing:0};
 for(let i=0;i<200;i++){
  const run=startRun({...newRun(),screen:'sister',keepsakeOffers:['amber']},'amber',()=>i/200);
  counts[run.bossEncounter!]++;
  for(const rng of [()=>0,()=>.999]){
   const active=enterNode({...run,node:11},rng);assert.equal(active.bossEncounter,run.bossEncounter);
   assert.equal(battleForRun(active,rng).encounter,run.bossEncounter);
  }
 }
 assert.deepEqual(counts,{mother:100,goblinKing:100});
 const legacy={...newRun(),node:11};assert.equal(battleForRun(legacy,()=>.999).encounter,'mother');
 assert.equal(encounterGold(11),54);
});
test('Goblin King has 800 health, is neutral, moves at 16 units per second and never charges',()=>{
 const b=field(),king=b.enemies[0];assert.equal(king.hp,800);assert.equal(king.maxHP,800);assert.equal(king.element,'Neutral');assert.equal(king.rocky,false);
 for(const clock of [0,6,7,8,9,17])assert.equal(eliteRush({...king,clock}),'none');
 b.approachAt=0;b.enemies[0].x=600;
 assert.ok(Math.abs(600-advance(b,2).enemies[0].x-16*2)<1e-8);
});
test('Defense reduces damage from spell families and leaves 20% of their knockback',()=>{
 const b=field(),king=b.enemies[0];
 king.kingOrders!.command='defense';
 for(const q of [45,60,80,100]){
  for(const spell of SPELLS){
   const damage=spellDamage(king,q,spell.id),normal=spellDamage({element:'Neutral'},q,spell.id);
   assert.ok(Math.abs(damage-normal*.7)<=1,`${spell.id} damage at ${q}`);
  }
  for(const id of ['water','fire','nature'] as const)assert.equal(spellDamage(king,q,id),Math.round(spellDamage({element:'Neutral'},q,id)*.7*1e6)/1e6);
  assert.equal(firestormTickDamage(king,q),Math.round(firestormTickDamage({element:'Neutral'},q)*.7*1e6)/1e6);
  assert.equal(bogTickDamage(king,q),Math.round(bogTickDamage({element:'Neutral'},q)*.7*1e6)/1e6);
  const leaf=hitWithSpell(b,q,'leaf');
  assert.equal(leaf.enemies[0].hp,800-spellDamage(king,q,'leaf'));
  assert.equal(leaf.enemies[0].leafSlows.length,0);
  assert.ok(Math.abs(leaf.enemies[0].push!.to-king.x-roundKnockback(rawSpellKnockback(q,'leaf')*.2))<1e-8);
  assert.ok(hitWithSpell(b,q,'chronos').enemies[0].stunUntil>0);
 }
});
test('direct hits apply grade-based knockback including Sneaky Vine and interrupt attacks at Faint',()=>{
 for(const q of [45,59,60,69,70,79,80,100])for(const id of ['water','fire','nature','wave','bolt','leaf','tidalcrest','puddleGuard','sneakyVine'] as const){
  const b=field(),king=b.enemies[0];king.attackAt=1;
  const hit=hitWithSpell(b,q,id,king.id);
  const expected=roundKnockback(rawSpellKnockback(q,id)*1.05);
  if(expected){assert.ok(Math.abs(hit.enemies[0].push!.to-Math.min(ENEMY_BACK_X,king.x+expected))<1e-8,`${id} ${q}`);assert.equal(hit.enemies[0].attackAt,null);}
 }
});
test('King attacks for exactly 15 damage with a 0.58 second windup and produces normal boss rewards on victory',()=>{
 let b=field();b.approachAt=0;b.difficulty=1.2;b.enemies[0].x=CONTACT_X;
 b=stepBattle(b,.01);assert.equal(b.enemies[0].attackAt,.59);b=advance(b,.57);assert.equal(b.playerHP,70);b=advance(b,.02);assert.equal(b.playerHP,55);
 const slain=hitWithSpell({...field(),enemies:[{...field().enemies[0],hp:1}]},100,'water');
 assert.equal(slain.phase,'active');assert.equal(slain.kingRetreat?.startedAt,slain.time);
 assert.equal(advance(slain,.5).phase,'active');
 const dead=advance(slain,.7);
 assert.equal(dead.phase,'victory');assert.equal(dead.motherSplit,null);
 assert.equal(dead.enemies[0].hp,0);assert.equal(dead.enemies[0].x,slain.enemies[0].x);
 const reward=finishBattle({...newRun(),screen:'battle',node:11,bossEncounter:'goblinKing'},dead,()=>.99);assert.equal(reward.screen,'rewards');assert.equal(reward.reward?.gold,54);
});

test('Torrent splashes damage and interrupt the King while he is out of Defense',()=>{
 for(const q of [45,59,60,69,70,100]){
  let b=launchSpell(field(),q,'#fff','torrent');
  b={...b,torrent:{...b.torrent!,orbs:[{x:350,y:FILA_FOOT_Y,landsAt:1,applied:false}]}};
  b.enemies[0].attackAt=2;
  const king={...b.enemies[0]};b=advance(b,1);
  assert.equal(b.enemies[0].hp,800-spellDamage(king,q,'torrent'));
  assert.ok(Math.abs(b.enemies[0].push!.to-350-roundKnockback(rawSpellKnockback(q,'torrent')*1.05))<1e-8);
  assert.equal(b.enemies[0].attackAt,null);
 }
});
test('Bolt and Sun burns apply Defense once per tick and retain full-strength snapshots',()=>{
 for(const q of [45,59,60,69,70,100])for(const id of ['bolt','fire'] as const){
  if(id==='fire'&&q<60)continue;
  const b=field();b.amulets.sun=true;
  const normal={...b,enemies:b.enemies.map(e=>({...e,kingOrders:undefined}))};
  b.enemies[0].kingOrders!.command='defense';
  const hit=hitWithSpell(b,q,id),ordinary=hitWithSpell(normal,q,id),burn=hit.enemies[0].burn!;
  assert.equal(burn.damage,ordinary.enemies[0].burn!.damage,`${id} snapshot at ${q}`);
  const tick=(Math.round(burn.damage*3)-Math.round(burn.damage*2))*.7;
  const after=advance(hit,1);assert.ok(Math.abs(after.enemies[0].hp-(hit.enemies[0].hp-tick))<1e-8,`${id} tick at ${q}`);
 }
});

test('Goblin King deals 30 base contact damage to guardians after their incoming-damage multiplier',()=>{
 const b=newBattle('active','goblinKing');b.approachAt=0;b.enemies[0].x=CONTACT_X+8;
 const summoned=launchSpell(b,80,'#fff','snowman');
 const hp=summoned.snowman!.hp;
 const hit=stepBattle(summoned,.01);
 assert.ok(Math.abs(hp-hit.snowman!.hp-30)<1e-8);
});
