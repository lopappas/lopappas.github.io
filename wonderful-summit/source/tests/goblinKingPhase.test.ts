import {rawSpellKnockback} from '../src/battle.ts';
import {roundKnockback} from '../src/magic.ts';
import {enemyStatusLabel} from '../src/timeVisuals.ts';
import {goblinKingAudioCues} from '../src/sound.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseKingCommand,kingBonuses,kingCommandAge,kingDefenseSwordScale,kingDialogue,newKingOrders,kingMarchMultiplier,type KingCommand} from '../src/goblinKing.ts';
import {newBattle,stepBattle,hitWithSpell,launchSpell,drinkPotion,spellDamage,spellKnockback,spellSlow,enemyFrozen,CONTACT_X,ENEMY_BACK_X,PLAYER_HIT_PUSH,chronosEffect,type Battle} from '../src/battle.ts';

function battleAt(time=0){
 const battle=newBattle('active','goblinKing',()=>0);
 battle.approachAt=1000;
 battle.time=time;
 battle.enemies[0].x=500;
 return battle;
}
function advance(battle:Battle,until:number,random=()=>0){
 while(battle.time<until-1e-9&&battle.phase==='active')battle=stepBattle(battle,Math.min(.1,until-battle.time),random);
 return battle;
}
const mathEqual=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('the King gives his opening line at the start of battle',()=>{
 const king=battleAt().enemies[0];
 assert.equal(kingDialogue(king,0),'Your journey ends here, Witch.');
 assert.equal(kingDialogue(king,2.49),'Your journey ends here, Witch.');
 assert.equal(kingDialogue(king,2.5),null);
});

test('the repeatable apple is rolled at the command boundary and heals after 1.2 stationary seconds',()=>{
 let calls=0;
 const random=()=>{calls++;return .22;};
 let battle=advance(battleAt(),7.99,random);
 assert.equal(calls,0);
 assert.equal(kingDialogue(battle.enemies[0],battle.time),null);
 battle.enemies[0].hp=700;
 battle=advance(battle,8.04,random);
 assert.equal(calls,1);
 assert.equal(battle.enemies[0].hp,700);
 const stoppedAt=battle.enemies[0].x;
 battle.approachAt=0;
 assert.equal(hitWithSpell(battle,80,'water').enemies[0].push,null);
 const falling=advance(battle,9.19,random);
 assert.equal(falling.enemies[0].x,stoppedAt);
 assert.equal(falling.enemies[0].hp,700);
 assert.deepEqual(goblinKingAudioCues(battle,falling),[]);
 battle=advance(falling,9.2,random);
 assert.equal(battle.enemies[0].hp,800);
 assert.deepEqual(battle.enemies[0].kingHeal,{at:9.2,from:700,amount:100});
 assert.deepEqual(goblinKingAudioCues(falling,battle),['appleCrunch']);
 assert.deepEqual(goblinKingAudioCues(battle,advance(battle,9.3)),[]);
 battle.approachAt=1000;
 assert.equal(battle.enemies[0].kingOrders!.nextAt,23);
 assert.equal(kingDialogue(battle.enemies[0],battle.time),'Yum!');
 assert.equal(kingDialogue(battle.enemies[0],10.5),null);
 battle.enemies[0].hp=650;
 battle=advance(advance(battle,88.99,()=>0),89,()=>.3);
 assert.equal(battle.enemies[0].kingOrders!.command,'apple');
 assert.equal(battle.enemies[0].hp,650);
 assert.equal(advance(battle,90.2).enemies[0].hp,775);
});

test('selection cycles through eligible commands, limits summons, and weights the boost later',()=>{
 let orders=newKingOrders();
 const commands:KingCommand[]=[];
 for(let i=1;i<=16;i++){
  orders=chooseKingCommand(orders,100,orders.nextAt,()=>0);
  commands.push(orders.command!);
 }
 assert.deepEqual(commands.slice(0,5),['summon','apple','defense','offense','boost']);
 assert.ok(commands.slice(1).every((command,i)=>command!==commands[i]));
 assert.equal(commands.filter(command=>command==='summon').length,2);
 assert.ok(commands.filter(command=>command==='apple').length>1);
 assert.equal(chooseKingCommand(newKingOrders(),99,8,()=>.22).command,'summon');
 assert.equal(chooseKingCommand(newKingOrders(),100,8,()=>.22).command,'apple');
 assert.equal(chooseKingCommand(newKingOrders(),99,8,()=>.7).command,'offense');
 assert.equal(chooseKingCommand(newKingOrders(),99,90,()=>.7).command,'boost');
});

test('summon drops a goblin on the right and deals 60 damage on landing',()=>{
 let battle=advance(battleAt(7.95),8);
 const x=battle.enemies[0].x;
 assert.equal(kingDialogue(battle.enemies[0],battle.time),'Guards, attack!');
 const pushed=hitWithSpell(battle,100,'water',1);
 mathEqual(pushed.enemies[0].push!.to-x,roundKnockback(rawSpellKnockback(100,'water')*.2));
 assert.ok(advance(pushed,8.1).enemies[0].x>x);
 battle.approachAt=0;
 battle=advance(battle,11.99);
 assert.equal(battle.enemies.length,1);
 assert.equal(kingDialogue(battle.enemies[0],battle.time),'Guards, attack!');
 battle=advance(battle,12);
 assert.equal(kingDialogue(battle.enemies[0],12),null);
 mathEqual(hitWithSpell(battle,80,'water',1).enemies[0].push!.to-x,roundKnockback(rawSpellKnockback(80,'water')));
 assert.equal(battle.enemies.length,2);
 const minion=battle.enemies[1];
 assert.ok(minion.kingMinion);
 assert.equal(minion.x,ENEMY_BACK_X);
 assert.equal(minion.hp,210);
 assert.equal(minion.spawnAt,12);
 assert.equal(advance(battle,12.62).enemies[1].hp,210);
 assert.equal(advance(battle,12.63).enemies[1].hp,150);
 assert.equal(advance(battle,12.8).enemies[1].hp,150);
 const stunned=advance(battle,15.12);
 assert.equal(stunned.enemies[1].x,ENEMY_BACK_X);
 assert.equal(enemyStatusLabel(stunned.enemies[1],stunned),'Stunned');
 const recovered=advance(stunned,15.14);
 assert.notEqual(enemyStatusLabel(recovered.enemies[1],recovered),'Stunned');
 assert.ok(recovered.enemies[1].x<ENEMY_BACK_X);
 assert.equal(advance(battle,14.99).enemies[0].x,x);
 assert.ok(advance(battle,15.1).enemies[0].x<x);
});

test('surviving summons flee when the King dies and victory waits one second after the final exit',()=>{
 let battle=advance(battleAt(),12.7);
 const minion=battle.enemies[1];
 const slowest={...minion,id:3,x:400,attackAt:0};
 battle.enemies=[{...battle.enemies[0],hp:1},{...minion,x:550},slowest];
 battle.freezeUntil=100;
 const slain=hitWithSpell(battle,100,'water',1);
 assert.equal(slain.phase,'active');
 assert.ok(slain.kingRetreat);
 assert.equal(launchSpell(slain,100,'#fff','water'),slain);
 assert.equal(drinkPotion(slain,'heal'),slain);
 assert.equal(hitWithSpell(slain,100,'ender',minion.id),slain);
 const running=advance(slain,slain.time+.1);
 assert.ok(running.enemies.find(e=>e.id===3)!.x>400);
 assert.equal(running.playerHP,battle.playerHP);
 const exitAt=slain.kingRetreat.victoryAt-1;
 const beforeExit=advance(slain,exitAt-.01);
 assert.deepEqual(beforeExit.enemies.filter(e=>e.kingMinion).map(e=>e.id),[3]);
 const afterExit=advance(beforeExit,exitAt);
 assert.equal(afterExit.enemies.some(e=>e.kingMinion),false);
 assert.equal(afterExit.phase,'active');
 assert.equal(advance(afterExit,exitAt+.99).phase,'active');
 assert.equal(advance(afterExit,exitAt+1).phase,'victory');
});

test('damage over time triggers the same retreat before a minion can attack',()=>{
 const battle=advance(battleAt(),12.7);
 battle.approachAt=0;
 battle.enemies[0]={...battle.enemies[0],hp:1,curseTick:battle.time};
 battle.enemies[1]={...battle.enemies[1],x:CONTACT_X,attackAt:0};
 const slain=stepBattle(battle,.01);
 assert.ok(slain.kingRetreat);
 assert.equal(slain.playerHP,battle.playerHP);
});

test('Defense reduces spell knockback and stun duration, with normal potion freeze and half contact recoil',()=>{
 let battle=advance(battleAt(7.95),8,()=>.3);
 battle.approachAt=0;
 let king=battle.enemies[0];
 assert.equal(kingDialogue(king,8),'Your attacks are useless!');
 mathEqual(kingDefenseSwordScale(king,8),1);
 mathEqual(kingDefenseSwordScale(king,8.75),1.175);
 mathEqual(kingDefenseSwordScale(king,9.5),1.35);
 mathEqual(kingDefenseSwordScale(advance(battleAt(7.95),8,()=>.65).enemies[0],10),1);
 assert.equal(kingMarchMultiplier(king),.55);
 assert.equal(spellSlow(battle,{...king,leafSlows:[{until:11,amount:.55}]},8),0);
 assert.equal(enemyFrozen(king,11,8),true);
 battle.amulets.twilight=true;
 assert.equal(hitWithSpell(battle,80,'nature',1,()=>0).enemies[0].rootUntil,8.1875);
 const boosted={...king,kingOrders:{...king.kingOrders!,boostCount:1}};
 const hit=hitWithSpell({...battle,enemies:[boosted]},80,'water');
 mathEqual(hit.enemies[0].push!.to-king.x,roundKnockback(rawSpellKnockback(80,'water')*.18));
 assert.equal(hit.enemies[0].push?.guarded,true);
 const eruption=advance(hitWithSpell(battle,80,'eruption',1),8.8);
 const stunned=eruption.enemies[0];
 mathEqual(stunned.push!.to-stunned.push!.from,2);
 mathEqual(stunned.impactStunUntil!-eruption.time,1.15*.5);
 const frozen=hitWithSpell(battle,80,'chronos');
 mathEqual(frozen.enemies[0].stunUntil-8,chronosEffect(80).duration*.5);
 assert.equal(advance(frozen,9).enemies[0].x,king.x);
 king={...king,x:CONTACT_X,attackAt:0};
 battle=stepBattle({...battle,enemies:[king]},.1);
 assert.equal(battle.playerHP,58);
 mathEqual(battle.enemies[0].push!.to-CONTACT_X,PLAYER_HIT_PUSH*.5);
});

test('Charge doubles current speed and half health has no special phase',()=>{
 let battle=battleAt(7.95);
 battle.enemies[0].hp=380;
 assert.equal(kingMarchMultiplier(battle.enemies[0]),1);
 battle=advance(battle,8,()=>.65);
 assert.equal(kingDialogue(battle.enemies[0],8),'Charge!!!');
 assert.equal(kingMarchMultiplier(battle.enemies[0]),2);
 const king=battle.enemies[0];
 const boosted={...king,kingOrders:{...king.kingOrders!,boostCount:1}};
 const hit=hitWithSpell({...battle,enemies:[boosted]},80,'water');
 mathEqual(hit.enemies[0].push!.to-king.x,roundKnockback(rawSpellKnockback(80,'water')*.85*1.35));
 assert.equal(kingMarchMultiplier({...battle.enemies[0],kingOrders:{...battle.enemies[0].kingOrders!,boostCount:1}}),2.3);
 battle.approachAt=0;
 mathEqual(500-advance(battle,8.1).enemies[0].x,16*2*.1);
 assert.notEqual(advance({...battle,approachAt:1000},25,()=>.65).enemies[0].kingOrders!.command,'offense');
});

test('boost completes after five seconds, cleanses effects and armor absorbs spell hits before health',()=>{
 let battle=advance(battleAt(7.95),8,()=>.95);
 const x=battle.enemies[0].x;
 assert.equal(kingDialogue(battle.enemies[0],8),'I AM KING!');
 assert.equal(battle.enemies[0].armor,undefined);
 const pushed=hitWithSpell(battle,80,'water',1);
 mathEqual(pushed.enemies[0].push!.to-x,roundKnockback(rawSpellKnockback(80,'water')*.2));
 assert.ok(advance(pushed,8.1).enemies[0].x>x);
 battle.approachAt=0;
 battle.freezeUntil=15;
 Object.assign(battle.enemies[0],{
  burn:{nextTick:16,ticks:3,damage:8},curseTick:16,potionCurseTick:16,potionCurseUntil:21,
  leafSlows:[{until:18,amount:.5}],slowUntil:18,rootUntil:18,stunUntil:18,
  impactStunUntil:18,sporeStunUntil:18,chronosSlowUntil:18,
  toxicTwig:[{started:13,ticks:0,quality:80,scale:1}],spores:[{nextTick:16,ticks:10,quality:80,damage:3}],
 });
 battle=advance(battle,12.99);
 assert.equal(battle.enemies[0].x,x);
 assert.equal(battle.enemies[0].armor,undefined);
 battle=advance(battle,13);
 let king=battle.enemies[0];
 assert.equal(king.armor,50);
 assert.deepEqual(king.kingFirework,{castAt:13,x});
 assert.equal(kingMarchMultiplier(king),1.15);
 assert.equal(enemyFrozen(king,15,13),false);
 assert.ok(!king.burn&&king.curseTick===null&&king.potionCurseTick===null);
 assert.deepEqual([king.spores,king.toxicTwig,king.leafSlows],[[],[],[]]);
 assert.deepEqual([king.rootUntil,king.stunUntil,king.impactStunUntil,king.sporeStunUntil,king.slowUntil,king.chronosSlowUntil],[0,0,0,0,0,0]);
 assert.ok(advance(battle,13.1).enemies[0].x<x);
 const hit=hitWithSpell(battle,60,'water',battle.enemies[0].id);
 king=hit.enemies[0];
 assert.equal(king.hp,800);
 mathEqual(king.armor!,50-spellDamage(king,60,'water'));
 mathEqual(king.push!.to-x,roundKnockback(rawSpellKnockback(60,'water')*.85));
 assert.equal(hitWithSpell(hit,100,'ender').enemies[0].hp,0);
 const contact=stepBattle({...battle,enemies:[{...battle.enemies[0],x:CONTACT_X,attackAt:0}]},.1);
 assert.equal(contact.playerHP,53);
});

test('repeated boosts stack in combat and launch another firework when the windup finishes',()=>{
 let battle=advance(battleAt(),13,()=>.99);
 battle.enemies[0].armor=65;
 battle=advance(battle,78.99,()=>.99);
 assert.equal(battle.enemies[0].kingOrders!.command,'boost');
 assert.equal(battle.enemies[0].kingFirework?.castAt,13);
 assert.equal(battle.enemies[0].armor,65);
 const windingUp=battle.enemies[0];
 const guardedHit=hitWithSpell(battle,60,'water',windingUp.id);
 mathEqual(guardedHit.enemies[0].push!.to-windingUp.x,roundKnockback(rawSpellKnockback(60,'water')*.18));
 battle=advance(battle,79,()=>.99);
 assert.deepEqual(goblinKingAudioCues({...battle,time:78.99,enemies:[windingUp]},battle),['ancient']);
 const beforeBurst=advance(battle,80.24);
 const burst=advance(beforeBurst,80.25);
 assert.deepEqual(goblinKingAudioCues(battle,beforeBurst),[]);
 assert.deepEqual(goblinKingAudioCues(beforeBurst,burst),['confettiPop']);
 assert.deepEqual(goblinKingAudioCues(burst,advance(burst,81)),[]);
 const king=battle.enemies[0];
 assert.deepEqual(kingBonuses(king),{speed:30,knockback:30,damage:20,armor:100});
 assert.deepEqual(king.kingFirework,{castAt:79,x:king.x});
 assert.equal(king.armor,115);
 assert.equal(kingMarchMultiplier(king),1.3);
 const hit=hitWithSpell(battle,60,'water',battle.enemies[0].id);
 mathEqual(hit.enemies[0].push!.to-king.x,roundKnockback(rawSpellKnockback(60,'water')*.7));
 const contact=stepBattle({...battle,approachAt:0,enemies:[{...king,x:CONTACT_X,attackAt:0}]},.1);
 assert.equal(contact.playerHP,52);
});

test('Chronos delays the first command and pauses a summon windup and dialogue',()=>{
 let battle=advance(battleAt(),7.5);
 battle=hitWithSpell(battle,45,'chronos');
 battle=advance(battle,8.99);
 assert.equal(battle.enemies[0].kingOrders!.command,null);
 assert.equal(kingDialogue(battle.enemies[0],battle.time),null);
 battle=advance(battle,9);
 assert.equal(kingDialogue(battle.enemies[0],battle.time),'Guards, attack!');
 battle=advance(battle,12.5);
 battle=hitWithSpell(battle,60,'chronos');
 battle=advance(battle,15.49);
 assert.equal(battle.enemies.length,1);
 assert.equal(kingDialogue(battle.enemies[0],battle.time),'Guards, attack!');
 battle=advance(battle,15.5);
 assert.equal(battle.enemies.length,2);
 assert.equal(kingDialogue(battle.enemies[0],15.5),null);
 assert.equal(battle.enemies[0].kingOrders!.nextAt,28.5);
});

test('overlapping Chronos casts pause the command clock once and resume the dialogue where it stopped',()=>{
 let battle=advance(battleAt(),8.5,()=>.3);
 const x=battle.enemies[0].x;
 battle=hitWithSpell(battle,60,'chronos');
 battle=advance(battle,9);
 battle=hitWithSpell(battle,60,'chronos');
 battle=advance(battle,10);
 const king=battle.enemies[0];
 assert.equal(king.x,x);
 mathEqual(kingCommandAge(king.kingOrders!,battle.time),.5);
 mathEqual(kingDefenseSwordScale(king,battle.time),1+.35/3);
 assert.equal(kingDialogue(king,battle.time),'Your attacks are useless!');
 mathEqual(king.kingOrders!.nextAt,26.75);
 assert.equal(kingDialogue(advance(battle,12.24).enemies[0],12.24),'Your attacks are useless!');
 assert.equal(kingDialogue(advance(battle,12.26).enemies[0],12.26),null);
});

test('Chronos pauses a falling apple and the I AM KING windup',()=>{
 let hungry=battleAt(7.95);
 hungry.enemies[0].hp=700;
 hungry=advance(hungry,8.5,()=>.22);
 hungry=hitWithSpell(hungry,45,'chronos');
 assert.equal(advance(hungry,10.19).enemies[0].hp,700);
 assert.equal(advance(hungry,10.2).enemies[0].hp,800);
 let boosting=advance(battleAt(7.95),9,()=>.99);
 boosting=hitWithSpell(boosting,45,'chronos');
 assert.equal(advance(boosting,13.99).enemies[0].armor,undefined);
 assert.equal(advance(boosting,14).enemies[0].armor,50);
});

test('the first command begins at eight seconds and each command schedules its own interval',()=>{
 const before=advance(battleAt(),7.99);
 assert.equal(before.enemies[0].kingOrders!.command,null);
 for(const [roll,command,interval] of [[0,'summon',17],[.22,'apple',15],[.45,'defense',17],[.65,'offense',17],[.95,'boost',15]] as const){
  const initial=battleAt();initial.enemies[0].hp=650;
  const battle=advance(initial,8,()=>roll),orders=battle.enemies[0].kingOrders!;
  assert.equal(orders.command,command);assert.equal(orders.nextAt,8+interval);
  mathEqual(kingCommandAge(orders,8),0);
  assert.equal(advance(battle,8+interval-.01).enemies[0].kingOrders!.command,command);
  assert.notEqual(advance(battle,8+interval).enemies[0].kingOrders!.command,command);
 }
});
