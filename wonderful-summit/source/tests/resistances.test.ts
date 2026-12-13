import {rawSpellKnockback} from '../src/battle.ts';
import {roundKnockback} from '../src/magic.ts';
import {isGuardianSpell} from '../src/guardian.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SPELLS,PLAYER_SPELLS} from '../src/magic.ts';
import {newBattle,hitWithSpell,launchSpell,stepBattle,spellDamage,spellKnockback,burnDamage,drinkPotion,spellSlow} from '../src/battle.ts';

test('direct spells respect the complete elemental damage and knockback matrix, including neutral enemies',()=>{
 const beats={Water:'Fire',Fire:'Nature',Nature:'Water'} as const;
 for(const spell of PLAYER_SPELLS.filter(s=>!isGuardianSpell(s.id)&&s.id!=='torrent'&&s.id!=='alchemize'&&s.id!=='constellation'&&s.id!=='chronos'&&s.id!=='firestorm'&&s.id!=='bog'&&s.id!=='toxicTwig'&&s.id!=='carve'&&!['flameBlade','puddleGuard','thistleBush'].includes(s.id)))for(const element of ['Water','Fire','Nature','Neutral'] as const){
  const own=element===spell.element,weak=element!=='Neutral'&&beats[element]===spell.element;
  const factor=element==='Neutral'?1:own||weak?.75:1.3;
  const base=spellDamage({element:'Neutral'},100,spell.id,1.15,2);
  // Use a value with the game's full damage modifiers before its single rounding.
  const spellFactor=spell.id==='wave'||spell.id==='leaf'?1.1:spell.id==='bolt'?1.35:1;
  const precision=['water','fire','nature','eruption','wave','leaf','bolt'].includes(spell.id)?1e6:1;
  const expected=Math.round(precision*(spell.id==='sneakyVine'?48*1.9:spell.id==='tidalcrest'?72:spell.id==='eruption'?48*1.5:['water','fire','nature','wave','leaf','bolt'].includes(spell.id)?48:64)*spellFactor*1.15*(spell.id==='eruption'?1.75/1.5:spell.id==='sneakyVine'?2.25/1.9:spell.id==='bolt'?1.15:['water','fire','nature','wave','leaf','sneakyVine'].includes(spell.id)?1.2:spell.id==='tidalcrest'?1.2:1.25)*factor)/precision;
  assert.equal(spellDamage({element},100,spell.id,1.15,2),expected);
  const battle=newBattle('active');battle.damageBonus=1.15;battle.pushBonus=1.25;battle.upgrades[spell.id]=2;
  battle.enemies[0]={...battle.enemies[0],element,x:330,hp:1000,maxHP:1000};
  let hit=hitWithSpell(battle,100,spell.id);
  if(spell.id==='eruption')for(let i=0;i<8;i++)hit=stepBattle(hit,.1);
  const enemy=hit.enemies[0];
  assert.ok(Math.abs(1000-enemy.hp-expected)<1e-8);
  const push=roundKnockback((spell.id==='eruption'?10:rawSpellKnockback(100,spell.id,1.25))*(own||weak?.75:1));
  assert.equal(spellKnockback(100,spell.id,1.25,element),push);
  assert.ok(Math.abs(enemy.push!.to-Math.min(640,330+push))<1e-8);
  assert.ok(base>0);
 }
});

test('same-element Fire takes reduced burn, Nature resists leaf slows',()=>{
 for(const [id,element] of [['bolt','Fire'],['leaf','Nature']] as const){
  const b=newBattle('active');b.enemies[0]={...b.enemies[0],element,hp:1000,maxHP:1000};
  let hit=hitWithSpell(b,100,id);assert.equal(hit.enemies[0].burn?.damage,id==='bolt'?4.05:undefined);assert.equal(hit.enemies[0].slowUntil,id==='leaf'?8:0);
  b.enemies[0]={...b.enemies[0],burn:{damage:7,nextTick:1,ticks:2},slowUntil:2};
  hit=hitWithSpell(b,100,id);assert.equal(hit.enemies[0].burn?.damage,7);assert.equal(hit.enemies[0].burn?.ticks,id==='bolt'?3:2);assert.equal(hit.enemies[0].slowUntil,id==='leaf'?8:2);
 }
 assert.equal(burnDamage(100,'Fire'),4.05);assert.equal(burnDamage(100,'Water'),4.05);assert.equal(burnDamage(100,'Nature'),7.02);assert.equal(burnDamage(100,'Neutral'),5.3999999999999995);
 const b=newBattle('active');b.enemies[0]={...b.enemies[0],element:'Fire'};
 assert.equal(hitWithSpell(b,60,'leaf').enemies[0].slowUntil,4.1);
 const frozen=drinkPotion(b,'freeze');let next=frozen;for(let i=0;i<70;i++)next=stepBattle(next,.01);assert.ok(next.freezeUntil>next.time);
});

test('projectile impacts apply resistance and same-element immunity',()=>{
 const b=newBattle('active');b.enemies[0]={...b.enemies[0],element:'Fire',x:400};
 let next=launchSpell(b,100,'#f0a068','bolt');for(let i=0;i<40;i++)next=stepBattle(next,.01);
 assert.equal(next.enemies[0].hp,120-spellDamage({element:'Fire'},100,'bolt'));assert.equal(next.enemies[0].burn?.damage,4.05);
});

test('goblin elites are neutral and take 15% less knockback while walking and retain normal damage, burn and slow',()=>{
 for(const roll of [0,.4,.8]){
  const battle=newBattle('active','elite',()=>roll),goblin=battle.enemies[0];
  assert.equal(goblin.kind,'goblin');assert.equal(goblin.element,'Neutral');assert.equal(goblin.maxHP,210);
  for(const spell of PLAYER_SPELLS.filter(s=>!isGuardianSpell(s.id)&&s.id!=='torrent'&&s.id!=='alchemize'&&s.id!=='constellation'&&s.id!=='chronos'&&s.id!=='firestorm'&&s.id!=='bog'&&s.id!=='toxicTwig'&&s.id!=='carve'&&!['flameBlade','puddleGuard','thistleBush'].includes(s.id))){
   const b={...battle,enemies:[{...goblin,x:330}]};
   let hit=hitWithSpell(b,60,spell.id);
   if(spell.id==='eruption')for(let i=0;i<8;i++)hit=stepBattle(hit,.1);
   const enemy=hit.enemies[0];
   assert.ok(Math.abs(goblin.hp-enemy.hp-spellDamage({element:'Neutral'},60,spell.id))<1e-8);
   assert.ok(Math.abs(enemy.push!.to-330-roundKnockback(rawSpellKnockback(60,spell.id)*.85))<1e-8);
   if(spell.id==='bolt')assert.equal(enemy.burn!.damage,burnDamage(60,'Neutral'));
   if(spell.id==='leaf')assert.equal(enemy.slowUntil,4.1);
  }
 }
});

test('normal resistance reduces direct damage and push but preserves full slow and burn effects',()=>{
 const fire=newBattle('active','slime',()=>0);fire.approachAt=0;fire.enemies[0].x=400;
 let slowed=hitWithSpell(fire,100,'leaf');
 assert.equal(slowed.enemies[0].hp,80.4); // 52.8 base leaf damage, reduced to 39.6.
 assert.equal(slowed.enemies[0].slowUntil,8);
 assert.ok(Math.abs(slowed.enemies[0].push!.to-400-roundKnockback(120*.65*.75))<1e-8);
 // Once the push ends, movement still uses the full 55% speed reduction.
 for(let i=0;i<30;i++)slowed=stepBattle(slowed,.01);
 const start=slowed.enemies[0].x;slowed=stepBattle(slowed,.1);
 assert.ok(Math.abs(start-slowed.enemies[0].x-23*.45*.1)<1e-8);
 const water=newBattle('active','slime',()=>.4);water.enemies[0].hp=1000;water.enemies[0].maxHP=1000;
 let burning=hitWithSpell(water,100,'bolt');assert.equal(burning.enemies[0].burn!.ticks,3);assert.equal(burning.enemies[0].burn!.damage,4.05);
 const afterDirect=burning.enemies[0].hp;for(let i=0;i<310;i++)burning=stepBattle(burning,.01);
 assert.ok(Math.abs(afterDirect-burning.enemies[0].hp-12.15)<1e-8);assert.equal(burning.enemies[0].burn,null);
});


test('goblin knockback resistance turns off only during the rush',()=>{
 const battle=newBattle('active','elite');
 for(const [clock,multiplier] of [[0,.85],[6,.85],[7,1],[8,1],[9,.85]]){
  const goblin={...battle.enemies[0],x:350,clock};
  const hit=hitWithSpell({...battle,enemies:[goblin]},60,'water');
  assert.ok(Math.abs(hit.enemies[0].push!.to-350-roundKnockback(rawSpellKnockback(60,'water')*multiplier))<1e-8);
 }
});

test('Nature enemies halve each Nature slow before compounding, and Chronos keeps its full slow',()=>{
 const battle=newBattle('active','slime',()=>0);
 const enemy={...battle.enemies[0],x:350,leafSlows:[{until:2,amount:.4}]};
 assert.equal(spellSlow({...battle,snaily:true},enemy,0),.45);
 assert.equal(spellSlow({...battle,snaily:true},{...enemy,element:'Nature'},0),.25);
 const bog=launchSpell(battle,80,'#000','bog');
 const nature={...enemy,element:'Nature' as const,chronosSlowUntil:5,leafSlows:[{until:5,amount:.4}]};
 assert.ok(Math.abs(spellSlow(bog,nature,2)-(1-.81*.8*.45))<1e-9);
 const leaf=hitWithSpell({...battle,enemies:[nature]},100,'leaf');
 assert.equal(leaf.enemies[0].leafSlows.length,2);
 const thistles=launchSpell(battle,80,'#000','thistleBush');
 assert.equal(spellSlow(thistles,{...enemy,leafSlows:[],element:'Nature'},0),.1);
});

test('Torrent orbs use the same damage and knockback factors as other Water attacks',()=>{
 for(const [element,damage,knockback] of [['Fire',16.9,1],['Water',9.75,.75],['Nature',9.75,.75],['Neutral',13,1]] as const){
  assert.equal(spellDamage({element},73,'torrent'),damage);
  assert.ok(Math.abs(spellKnockback(73,'torrent',1,element)-roundKnockback(25*knockback))<1e-8);
 }
});
