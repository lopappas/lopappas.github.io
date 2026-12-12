import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {TargetCaret} from '../src/TargetCaret.ts';
import {midnightBonus,midnightGlowLevel,newBattle,hitWithSpell,launchSpell,stepBattle,fizzleSpell,drinkPotion,presentEnemies,enemyElementColor,spellDamage} from '../src/battle.ts';
import {newRun,battleForRun,finishBattle,RELICS,enterNode,camp,sealBottle} from '../src/run.ts';
import {SPELLS,PLAYER_SPELLS,inkCost} from '../src/magic.ts';
import {soundSamples,SOUND_RATE} from '../src/sound.ts';
function advance(b:ReturnType<typeof newBattle>,seconds:number){for(let i=0;i<Math.round(seconds*100);i++)b=stepBattle(b,.01);return b;}
test('Midnight percentage thresholds have exact boundaries',()=>{
 for(const [ink,bonus] of [[0,.03],[19.99,.03],[20,.05],[29.99,.05],[30,.07],[34.99,.07],[35,.10],[39.99,.10],[40,.15],[44.99,.15],[45,.20],[100,.20]])assert.equal(midnightBonus(ink),bonus);
 assert.equal(midnightBonus(NaN),0);assert.equal(midnightBonus(-3),0);
});
test('Midnight glow levels correspond to the current drawing ink expenditure',()=>{
 for(const [ink,level] of [[0,0],[19.99,0],[20,1],[29.99,1],[30,2],[39.99,2],[40,3],[45,3],[100,3],[NaN,0],[-1,0]])assert.equal(midnightGlowLevel(ink),level);
});
test('Midnight multiplies final direct damage without changing burns or knockback',()=>{
 for(const element of ['Fire','Water','Nature','Neutral'] as const)for(const quality of [48,60,80])for(const rocky of [false,true])for(const [ink,bonus] of [[0,.03],[19,.03],[20,.05],[30,.07],[35,.10],[40,.15],[45,.20],[55,.20]]){
  const b=newBattle('active','shieldPack');b.damageBonus=1.15;b.upgrades.fire=1;b.amulets.sun=true;b.enemies[0]={...b.enemies[0],element,rocky,hp:10000,maxHP:10000};
  const expected=Math.round(1e6*spellDamage(b.enemies[0],quality,'fire',b.damageBonus*(quality>=60?1.15:1),1)*2*(1+bonus))/1e6;
  const plain=hitWithSpell(b,quality,'fire',1,()=>0,2,ink);b.midnightStone=true;const stone=hitWithSpell(b,quality,'fire',1,()=>0,2,ink);assert.ok(Math.abs(10000-stone.enemies[0].hp-expected)<1e-8);assert.deepEqual(stone.enemies[0].burn,plain.enemies[0].burn);assert.deepEqual(stone.enemies[0].push,plain.enemies[0].push);
 }
});
test('Chronos remains non-damaging while preserving time control',()=>{
 const b=newBattle('active','pack');b.midnightStone=true;const hit=hitWithSpell(b,70,'chronos',undefined,()=>0,2,55);assert.ok(hit.enemies.every(e=>e.hp===120&&e.stunUntil===5.1));
});
test('ink is retained by projectiles and bottled spells',()=>{
 let b=newBattle('active');b.midnightStone=true;b.enemies[0]={...b.enemies[0],element:'Neutral',hp:1000,maxHP:1000};b=launchSpell(b,60,'#fff','water',45);assert.equal(b.projectile?.inkUsed,45);b=advance(b,.33);assert.ok(Math.abs(1000-b.enemies[0].hp-spellDamage({element:'Neutral'},60,'water')*1.20)<1e-8);
 let r={...newRun(),pendingBottle:true,potions:{heal:0,freeze:0,ink:0,spellBottle:1},relics:['midnightStone' as const]};const sealed=sealBottle(r,{spellId:'water',quality:60,inkUsed:50});assert.equal(sealed.bottledSpells[0].inkUsed,50);
 b=battleForRun(sealed,()=>0);b.enemies[0].element='Neutral';b=advance(drinkPotion(b,'spellBottle'),.66);assert.ok(Math.abs(120-b.enemies[0].hp-spellDamage({element:'Neutral'},60,'water')*1.20)<1e-8);
});
test('Firestorm snapshots its percentage per cast and preserves fractional boosted ticks without causing burns',()=>{
 let b=newBattle('active');b.midnightStone=true;b.damageBonus=2;b.enemies[0]={...b.enemies[0],element:'Neutral',hp:1000,maxHP:1000};b=launchSpell(b,60,'#fff','firestorm',55);assert.equal(b.firestorm!.portions[0].midnightBonus,.2);b.midnightStone=false;b=advance(b,2.5);assert.equal(b.enemies[0].hp,992.8);assert.equal(b.enemies[0].burn,null);
});
test('Midnight is available from merchants, elite drops and the live battle relic state',()=>{
 const relics=(Object.keys(RELICS) as Array<keyof typeof RELICS>).filter(id=>id!=='midnightStone');const r={...newRun(),screen:'map' as const,node:2,relics};assert.ok(enterNode(r,()=>0).stock.some(s=>s.item==='midnightStone'));
 const reward=finishBattle({...r,screen:'battle',node:3},{...newBattle('active'),phase:'victory'},()=>0).reward;assert.equal(reward?.relic,'midnightStone');assert.equal(battleForRun({...newRun(),relics:['midnightStone']}).midnightStone,true);
});
test('Fury is preserved by completed fizzles, non-damaging spells and cancellations',()=>{
 let b=newBattle('active');b.furyReady=true;assert.equal(fizzleSpell(b).furyReady,true);assert.equal(fizzleSpell({...b,phase:'ready'}).furyReady,true);assert.equal(launchSpell(b,12,'#fff').furyReady,true);assert.equal(launchSpell(b,70,'#fff','chronos').furyReady,true);
 b.potions.spellBottle=1;b.bottledSpells=[{spellId:null,quality:20}];assert.equal(advance(drinkPotion(b,'spellBottle'),.66).furyReady,true);
});
test('first victory and every third victory afterward offer two distinct unknown spells, or all remaining spells when fewer exist',()=>{
 for(const combats of [0,1,2,3,5,7])for(const remaining of [0,1,2,3,4]){
  const r={...newRun(),screen:'battle' as const,combats,spells:PLAYER_SPELLS.slice(0,PLAYER_SPELLS.length-remaining).map(s=>s.id)},b={...battleForRun(r),phase:'victory' as const};const reward=finishBattle(r,b,()=>.4).reward!;assert.equal(reward.offers.length,combats%4===0?Math.min(2,remaining):0);assert.equal(new Set(reward.offers).size,reward.offers.length);assert.ok(reward.offers.every(s=>!r.spells.includes(s)));
 }
});
test('both camps restore 35% max HP capped at 70 and the cozy rest jingle is bounded',()=>{
 for(const node of [4,10])for(const health of [1,29,30,60,70]){const r=camp({...newRun(),screen:'camp',node,health});assert.equal(r.health,Math.min(70,health+25));assert.equal(camp(r),r);}
 const samples=soundSamples('rest');assert.equal(samples.length,Math.ceil(SOUND_RATE*1.25));assert.equal(Math.abs(samples[0]),0);assert.ok(Math.abs(samples.at(-1)!)<.002);assert.ok(samples.every(s=>Number.isFinite(s)&&Math.abs(s)<=.901));assert.ok(samples.some(s=>Math.abs(s)>.1));
});
test('upper meadow has independent elemental slime rolls and delayed shield and spider reinforcements',()=>{
 const combinations=new Set<string>();for(const a of [0,.4,.8])for(const c of [0,.4,.8]){
  let roll=0;let b=battleForRun({...newRun(),node:5},()=>roll++?c:a);combinations.add(b.enemies.slice(0,2).map(e=>e.element).join('/'));
  assert.equal(b.encounter,'upperMeadow');assert.equal(presentEnemies(b).length,1);assert.equal(b.enemies[0].shield,null);assert.ok(b.enemies[1].shield);
  assert.equal(b.enemies[1].spawnAt,5);assert.equal(b.enemies[2].kind,'spider');assert.equal(b.enemies[2].spawnAt,12);assert.equal(b.enemies[2].element,'Neutral');
  b.enemies[0].hp=0;b=advance(b,4.99);assert.equal(b.phase,'active');assert.equal(presentEnemies(b).length,0);
  b=advance(b,.02);assert.equal(presentEnemies(b)[0].id,2);b.enemies[1].hp=0;
  b=advance(b,6.98);assert.equal(b.phase,'active');assert.equal(presentEnemies(b).length,0);b=advance(b,.02);assert.equal(presentEnemies(b)[0].id,3);
 }
 assert.equal(combinations.size,9);
});
test('target caret is thicker, non-elemental dark gray, and retains its palette boundary',()=>{
 assert.equal(enemyElementColor('Neutral'),'#45474c');const markup=renderToStaticMarkup(React.createElement('svg',null,React.createElement(TargetCaret,{element:'Neutral'})));assert.ok(markup.includes('stroke-width="4.5"'));assert.ok(markup.includes('stroke="#45474c"'));
});

test('Midnight never reduces Firestorm damage at any valid ink boost and preserves fractional ticks',()=>{
 for(const [ink,bonus] of [[0,.03],[20,.05],[30,.07],[35,.1],[40,.15],[45,.2]]){
  const b=newBattle('active');b.approachAt=1000;b.midnightStone=true;
  Object.assign(b.enemies[0],{element:'Neutral',hp:1000,maxHP:1000});
  const after=advance(launchSpell(b,80,'#fff','firestorm',ink),2.5);
  assert.ok(Math.abs(1000-after.enemies[0].hp-3*(1+bonus))<1e-8);
 }
});
