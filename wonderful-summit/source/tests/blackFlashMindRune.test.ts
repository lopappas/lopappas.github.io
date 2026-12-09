import {rawSpellKnockback} from '../src/battle.ts';
import {roundKnockback} from '../src/magic.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newBattle,hitWithSpell,launchSpell,stepBattle,rollBlackFlash,fizzleSpell,drinkPotion,CONTACT_X} from '../src/battle.ts';
import {newRun,battleForRun,RELICS,acquireRelic} from '../src/run.ts';
import {SPELLS,castChargeProgress,castHoldMs} from '../src/magic.ts';

function field(){const b=battleForRun({...newRun(),relics:['blackFlash']},()=>0);return {...b,phase:'active' as const,enemies:b.enemies.map(e=>({...e,element:'Neutral' as const,hp:1000,maxHP:1000,x:400}))};}
function advance(b:ReturnType<typeof field>,seconds:number){for(let t=0;t<seconds;t+=.05)b=stepBattle(b,.05);return b;}
test('Black Flash is common and Mind Rune is legendary, cannot duplicate, and Black Flash resets for each encounter',()=>{
 for(const id of ['blackFlash','mindRune'] as const){assert.equal(RELICS[id].rarity,id==='mindRune'?'Legendary':'Common');const run=acquireRelic(acquireRelic(newRun(),id),id);assert.equal(run.relics.filter(r=>r===id).length,1);}
 assert.deepEqual(field().blackFlash,{enabled:true,chain:false});assert.deepEqual(newBattle().blackFlash,{enabled:false,chain:false});
});
test('Mind Rune reduces every spell hold and the fizzle hold by 12 percent',()=>{
 for(const id of [...SPELLS.map(spell=>spell.id),null]){
  const duration=castHoldMs(id,true);
  assert.equal(duration,castHoldMs(id)*.88,id??'fizzle');
  assert.ok(castChargeProgress(100,100+duration-1,duration)<1);
  assert.equal(castChargeProgress(100,100+duration,duration),1);
 }
});
test('Black Flash uses strict 1/15 odds then chains at strict 30% odds until a miss',()=>{
 const initial=field();assert.equal(rollBlackFlash(initial,'water',80,()=>1/15).multiplier,1);
 const first=rollBlackFlash(initial,'water',80,()=>1/15-1e-9);assert.equal(first.multiplier,2);assert.deepEqual(first.state.blackFlashBurst,{serial:1,x:400});assert.equal(first.state.blackFlash.chain,true);
 const chain=rollBlackFlash(first.state,'leaf',80,()=>.3-1e-9);assert.equal(chain.multiplier,2);assert.equal(chain.state.blackFlashBurst?.serial,2);assert.equal(chain.state.blackFlash.chain,true);
 const miss=rollBlackFlash(chain.state,'water',80,()=>.3);assert.equal(miss.multiplier,1);assert.equal(miss.state.blackFlash.chain,false);
 assert.equal(rollBlackFlash(miss.state,'water',80,()=>1/15).multiplier,1);
});
test('only direct damage plus knockback spells roll; other spells and fizzles break a chain',()=>{
 const b={...field(),blackFlash:{enabled:true,chain:true}};
 for(const id of ['bog','firestorm','thistleBush','puddleGuard','chronos','alchemize','ender','snowman','scorchy','shroomy','toxicTwig'] as const){const result=rollBlackFlash(b,id,80,()=>{throw Error('ineligible spell rolled');});assert.equal(result.state.blackFlash.chain,false);assert.equal(result.multiplier,1);}
 assert.equal(rollBlackFlash(b,'water',47,()=>{throw Error('fizzle rolled');}).state.blackFlash.chain,false);
 assert.equal(fizzleSpell(b).blackFlash.chain,false);
 const disabled={...b,blackFlash:{enabled:false,chain:false}};assert.equal(rollBlackFlash(disabled,'water',80,()=>{throw Error('unowned relic rolled');}).state,disabled);
});
test('guardian casts break the chain without triggering Black Flash',()=>{
 const initial=field();
 initial.enemies[0].x=CONTACT_X+20;
 const blackFlash={enabled:true,chain:true},blackFlashBurst={serial:3,x:420};
 const ready={...initial,blackFlash,blackFlashBurst};
 const never=()=>{throw new Error('guardian cast rolled Black Flash');};
 const summoned=launchSpell(launchSpell(ready,80,'#fff','snowman',0,never),80,'#fff','scorchy',0,never);
 const impact=advance(summoned,.35);
 assert.equal(impact.enemies[0].hp,1000-16-18);
 assert.deepEqual(impact.blackFlash,{enabled:true,chain:false});
 assert.deepEqual(impact.blackFlashBurst,blackFlashBurst);
});

test('Black Flash doubles direct damage and increases push by 50%, while intrinsic and amulet burn stay unchanged',()=>{
 for(const id of ['water','fire','nature','wave','bolt','leaf','tidalcrest','flameBlade'] as const){
  const b=field();b.damageBonus=1.07;b.amulets.sun=true;b.amulets.twilight=false;
  const normal=hitWithSpell(b,70,id,1,()=>.99),flash=hitWithSpell(b,70,id,1,()=>0);
  assert.ok(Math.abs((1000-flash.enemies[0].hp)-(1000-normal.enemies[0].hp)*2)<1e-6,id);
  assert.ok(Math.abs((flash.enemies[0].push!.to-400)-roundKnockback(rawSpellKnockback(70,id,b.pushBonus)*1.5))<1e-6,id);
  assert.deepEqual(flash.enemies[0].burn,normal.enemies[0].burn,id);
 }
});
test('Tidalcrest rolls once for the whole wave and shares its outcome across enemies and frames',()=>{
 let b=field();b.enemies=[{...b.enemies[0],x:380},{...b.enemies[0],id:2,x:430}];
 const plain={...b,blackFlash:{enabled:false,chain:false}};
 const normal=advance(launchSpell(plain,70,'blue','tidalcrest'),1);
 const original=Math.random;let rolls=0;
 try{Math.random=()=>{rolls++;return 0;};b=advance(launchSpell(b,70,'blue','tidalcrest'),1);}finally{Math.random=original;}
 assert.equal(rolls,1);assert.equal(b.blackFlash.chain,true);
 for(let i=0;i<2;i++)assert.equal(1000-b.enemies[i].hp,(1000-normal.enemies[i].hp)*2);
});
test('bottled direct spells participate in Black Flash without altering drawn spell staleness',()=>{
 let b=field();b.potions.spellBottle=1;b.bottledSpells=[{spellId:'water',quality:70}];
 const original=Math.random;try{Math.random=()=>0;b=advance(drinkPotion(b,'spellBottle'),.75);}finally{Math.random=original;}
 assert.equal(b.blackFlash.chain,true);assert.deepEqual(b.stale,{spellId:null,count:0});
});


test('Black Flash requires Beautiful accuracy even during a chain and does not roll for Faint spells',()=>{
 for(const chain of [false,true]){const b={...field(),blackFlash:{enabled:true,chain}};
  for(const quality of [0,47,48,59,59.999,60,69,69.999,NaN,Infinity]){const result=rollBlackFlash(b,'water',quality,()=>{throw Error('below Beautiful rolled');});assert.equal(result.state.blackFlash.chain,false);assert.equal(result.multiplier,1);}
  for(const quality of [70,79,80,100])assert.equal(rollBlackFlash(b,'water',quality,()=>1/15-1e-9).multiplier,2);
 }
});
test('Faint spells deal normal damage and knockback and cannot start and break a Black Flash chain',()=>{
 const b={...field(),blackFlash:{enabled:true,chain:true}},plain={...b,blackFlash:{enabled:false,chain:false}};
 const faint=hitWithSpell(b,59,'water',1,()=>{throw Error('Faint rolled');}),normal=hitWithSpell(plain,59,'water',1,()=>0);
 assert.equal(faint.enemies[0].hp,normal.enemies[0].hp);assert.deepEqual(faint.enemies[0].push,normal.enemies[0].push);assert.equal(faint.blackFlash.chain,false);assert.equal(faint.blackFlashBurst,null);
});

test('a delayed Torrent cannot reestablish a chain broken by the next spell',()=>{
 let b=field();b.enemies[0].x=CONTACT_X;b.approachAt=Infinity;
 b=launchSpell(b,70,'blue','torrent',0,()=>0);
 assert.equal(b.blackFlash.chain,true);
 b=launchSpell(b,60,'green','nature',0,()=>{throw Error('Steady rolled')});
 assert.equal(b.blackFlash.chain,false);
 b=advance(b,1.1);
 assert.equal(b.blackFlash.chain,false);
 assert.equal(b.blackFlashBurst?.serial,1);
});
