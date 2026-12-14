import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ACT_ONE_BOSS,RELICS,acquireRelic,battleForRun,buy,claimGold,claimRelic,enterNode,finishBattle,leaveNode,newRun,selectTrailNode,unlockDeveloperTrail,type Run} from '../src/run.ts';
import {createBooleanSetting} from '../src/booleanSetting.ts';
import {ACT_ONE_ONLY_KEY} from '../src/actOneOnly.ts';
import {newBattle,scheduleGhostHand,stepBattle,launchSpell,spellCooldownRemaining,GHOST_HAND_DRAW_SECONDS,type Battle} from '../src/battle.ts';
import {SPELLS,PLAYER_SPELLS} from '../src/magic.ts';
import {snapshotDrawing} from '../src/drawings.ts';
import {applyDeveloperCommand} from '../src/developerCommands.ts';

test('Act 1 only is enabled by default, saves and restores player preference',()=>{
 const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
 const option=createBooleanSetting(ACT_ONE_ONLY_KEY,true,storage);
 assert.equal(newRun().actOneOnly,true);assert.equal(option.getSnapshot(),true);
 option.setEnabled(false);assert.equal(createBooleanSetting(ACT_ONE_ONLY_KEY,true,storage).getSnapshot(),false);
});
test('both bosses end the default climb after claiming required rewards in both modes',()=>{
 for(const playMode of ['apprentice','expert'] as const)for(const bossEncounter of ['mother','goblinKing'] as const){
  const run:Run={...newRun(),playMode,bossEncounter,screen:'battle',node:ACT_ONE_BOSS,combats:6};
  const reward=finishBattle(run,{...battleForRun(run,()=>.9),phase:'victory'},()=>.9);
  assert.equal(leaveNode(reward),reward);
  const complete=leaveNode(claimRelic(claimGold(reward),()=>0));
  assert.equal(complete.screen,'complete');assert.equal(complete.node,ACT_ONE_BOSS);
  assert.equal(enterNode(complete),complete);
 }
});
test('Act 2 is inaccessible by normal or developer travel when Act 1 only is enabled',()=>{
 const run=unlockDeveloperTrail({...newRun(),screen:'map'});
 for(const node of [12,13,14]){
  assert.equal(selectTrailNode(run,node),run);
  assert.equal(applyDeveloperCommand(run,{type:'travel',node}),run);
  const invalid={...run,node};assert.equal(enterNode(invalid),invalid);
  assert.equal(selectTrailNode({...run,actOneOnly:false},node).screen,'battle');
 }
});
test('Glitter Powder upgrades exactly one randomly selected eligible known spell once',()=>{
 const run:Run={...newRun(),spells:['water','fire','nature','ender'],upgrades:{fire:1}};
 assert.equal(RELICS.glitterPowder.rarity,'Common');
 for(const [roll,expected] of [[0,'water'],[.4999,'water'],[.5,'nature'],[.9999,'nature']] as const){
  const upgraded=acquireRelic(run,'glitterPowder',()=>roll);
  assert.equal(upgraded.glitterUpgradedSpell,expected);
  assert.deepEqual(upgraded.upgrades,{fire:1,[expected]:1});
  assert.equal(acquireRelic(upgraded,'glitterPowder',()=>{throw Error('duplicate roll');}),upgraded);
 }
 const full={...run,upgrades:{water:1,fire:1,nature:1}};
 assert.deepEqual(acquireRelic(full,'glitterPowder',()=>{throw Error('no eligible spell');}).upgrades,full.upgrades);
});
test('Glitter Powder works for rewards, shop purchases and developer grants',()=>{
 const run=newRun();
 const reward:Run={...run,screen:'rewards',reward:{gold:0,potion:null,offers:[],relic:'glitterPowder',goldClaimed:true,potionStatus:'skipped',relicClaimed:false,learned:null}};
 assert.equal(claimRelic(reward,()=>.5).upgrades.fire,1);
 const shop:Run={...run,screen:'shop',gold:50,stock:[{id:'glitter',kind:'relic',item:'glitterPowder',price:50,sold:false}]};
 const bought=buy(shop,'glitter',()=>.99);
 assert.equal(bought.upgrades.nature,1);assert.equal(bought.gold,0);
 assert.equal(applyDeveloperCommand(run,{type:'relic',id:'glitterPowder'},()=>0).upgrades.water,1);
});
function advance(battle:Battle,to:number,step=.05){
 while(battle.phase==='active'&&battle.time<to-1e-9)battle=stepBattle(battle,Math.min(step,to-battle.time),()=>.99);
 return battle;
}
function field():Battle{
 const b=newBattle('active','slime',()=>0);
 return {...b,approachAt:Infinity,potions:{heal:0,freeze:0,ink:0},enemies:b.enemies.map(e=>({...e,element:'Neutral',hp:1000,maxHP:1000}))};
}
test('Ghost Hand uses the exact 79/20/1 distribution and uniform spellbook selection',()=>{
 assert.equal(RELICS.ghostHand.rarity,'Legendary');assert.equal(GHOST_HAND_DRAW_SECONDS,.7);
 const counts={80:0,90:0,100:0};
 for(let i=0;i<100;i++){
  const rolls=[.5,(i+.5)/100];
  const ghost=scheduleGhostHand(field(),['water','fire','nature'],()=>rolls.shift()!).ghostHand!;
  assert.equal(ghost.spellId,'fire');counts[ghost.quality]++;
 }
 assert.deepEqual(counts,{80:79,90:20,100:1});
 for(const [roll,id] of [[0,'water'],[1/3,'fire'],[2/3,'nature']] as const){
  const rolls=[roll,.79];assert.equal(scheduleGhostHand(field(),['water','fire','nature'],()=>rolls.shift()!).ghostHand?.spellId,id);
 }
});
test('Ghost Hand releases once at 0.7 active seconds with the exact quality and ordinary spell effects',()=>{
 const run:Run={...newRun(),relics:['ghostHand']};
 const rolls=[0,0,.995];
 const ready=battleForRun(run,()=>rolls.shift()!),b={...ready,approachAt:Infinity,enemies:field().enemies};
 assert.deepEqual(b.ghostHand,{spellId:'wave',quality:100,castAt:.7,cast:false});
 const before=advance(b,.699,.09);assert.equal(before.projectile,null);assert.equal(before.ghostHand?.cast,false);
 assert.equal(launchSpell(before,80,'orange','fire'),before);
 const released=advance(before,.7);assert.equal(released.ghostHand?.cast,true);assert.equal(released.projectile?.quality,100);assert.equal(released.projectile?.inkUsed,0);
 assert.ok(Math.abs(released.projectile!.started-.7)<1e-9);
 const done=advance(released,3);
 const normal=advance(launchSpell(advance({...b,ghostHand:undefined},.7),100,'orange','wave'),3);
 assert.equal(done.enemies[0].hp,normal.enemies[0].hp);assert.equal(done.casts,0);assert.equal(normal.casts,1);assert.equal(done.bestDrawing,b.bestDrawing);assert.equal(done.worstDrawing,b.worstDrawing);
 assert.equal(scheduleGhostHand(done,['water']),done);
 assert.equal(battleForRun({...run,relics:[]},()=>0).ghostHand,undefined);
 assert.equal(battleForRun(run,()=>0).ghostHand?.cast,false);
});
test('Ghost Hand respects cooldowns, fixed quality, and preserves drawing-only boosts',()=>{
 const b=field();b.stellarReady=true;b.furyReady=true;b.castingRelics={...b.castingRelics,calculus:true,clover:true,steadyCasts:6};b.robes={enabled:true,artisan:false,spells:[]};
 const hand=scheduleGhostHand(b,['snowman'],()=>.995);
 const next=advance(hand,.7);
 assert.equal(next.ghostHand?.quality,100);assert.ok(next.snowman);assert.ok(spellCooldownRemaining(next,'snowman')>0);
 assert.equal(next.stellarReady,true);assert.equal(next.furyReady,true);assert.equal(next.castingRelics.steadyCasts,6);assert.deepEqual(next.robes.spells,[]);
 assert.equal(stepBattle({...hand,phase:'ready'},.1).ghostHand?.cast,false);
});
test('Ghost Hand selects every non-starter from the full catalog even when unlearned',()=>{
 const run={...newRun(),relics:['ghostHand' as const]};
 const expected=PLAYER_SPELLS.filter(s=>!['water','fire','nature','ender'].includes(s.id)).map(s=>s.id);
 const chosen=expected.map((_,i)=>battleForRun(run,()=>(i+.5)/expected.length).ghostHand?.spellId);
 assert.deepEqual(chosen,expected);
 const almostComplete={...run,spells:[...run.spells,...expected.filter(id=>id!=='carve')]};
 assert.equal(battleForRun(almostComplete,()=>0).ghostHand?.spellId,'carve');
 assert.equal(battleForRun({...almostComplete,spells:[...almostComplete.spells,'carve']},()=>0).ghostHand,undefined);
});
test('Ghost Hand cast handling supports all supplied spells, including special spells',()=>{
 for(const spell of SPELLS){
  const initial=scheduleGhostHand(field(),[spell.id],()=>.1);
  const after=advance(initial,.7);
  assert.equal(after.ghostHand?.cast,true,spell.id);
  assert.equal(after.casts,0,spell.id);assert.equal(after.bestDrawing,initial.bestDrawing);assert.equal(after.worstDrawing,initial.worstDrawing);assert.equal(advance(after,1.5).casts,0,spell.id);
 }
 const full={...field(),potions:{heal:3,freeze:0,ink:0}};
 const hand=scheduleGhostHand(full,['alchemize','water'],()=>0);
 assert.equal(hand.ghostHand?.spellId,'water');
 assert.equal(scheduleGhostHand(full,['alchemize'],()=>0),full);
});

test('Ghost Hand rerolls per combat and cannot replace existing player records or alter drawing progression',()=>{
 const oldBest=snapshotDrawing('water',77,SPELLS.find(s=>s.id==='water')!.strokes,100,100);
 const oldWorst=snapshotDrawing('fire',48,SPELLS.find(s=>s.id==='fire')!.strokes,100,100);
 const run:Run={...newRun(),relics:['ghostHand','filadoraRobes','sevenLeafClover'],bestDrawing:oldBest,worstDrawing:oldWorst,wonderfulSpells:['nature']};
 const first=battleForRun(run,()=>0),second=battleForRun({...run,node:1},()=>.995);
 assert.equal(first.ghostHand?.spellId,'wave');assert.equal(first.ghostHand?.quality,80);
 assert.equal(second.ghostHand?.spellId,'carve');assert.equal(second.ghostHand?.quality,100);
 const before={...field(),casts:4,bestDrawing:oldBest,worstDrawing:oldWorst,robes:{enabled:true,artisan:false,spells:['nature' as const]},staleSpellsEnabled:true,stale:{spellId:'fire' as const,count:3}};
 const hand=scheduleGhostHand(before,['water'],()=>.995);
 const after=advance(hand,1.2);
 assert.equal(after.casts,4);assert.equal(after.bestDrawing,oldBest);assert.equal(after.worstDrawing,oldWorst);
 assert.deepEqual(after.robes.spells,['nature']);assert.deepEqual(after.stale,before.stale);
 const manual=advance(launchSpell(after,80,'orange','fire'),1.8);assert.equal(manual.casts,5);
});

test('Ghost Hand displays its actual fixed quality and spell preview only on release, independently of player statistics',async()=>{
 const {ghostHandResult}=await import('../src/ghostHandResult.ts');
 const {spellDamage,releaseMultiplier}=await import('../src/battle.ts');
 const base=field();base.furyReady=true;base.stellarReady=true;base.castingRelics.calculus=true;base.lotus=true;base.lotusReady=true;
 const hand=scheduleGhostHand(base,['water'],()=>.8);
 assert.equal(ghostHandResult(hand,advance(hand,.6)),null);
 const released=advance(hand,.7),display=ghostHandResult(hand,released)!;
 assert.equal(display.quality,90);assert.equal(display.power,Number((spellDamage(base.enemies[0],90,'water')*releaseMultiplier(base,'water','ghost')).toFixed(2)));
 assert.equal(display.assisted,true);assert.equal(display.goldGain,0);assert.equal(display.name,'Dewdrop');
 assert.equal(ghostHandResult(released,advance(released,1.2)),null);
 assert.equal(released.casts,0);assert.equal(released.bestDrawing,base.bestDrawing);assert.equal(released.furyReady,true);assert.equal(released.stellarReady,true);
 for(const spell of SPELLS){
  const before=scheduleGhostHand(field(),[spell.id],()=>0),after=advance(before,.7),result=ghostHandResult(before,after)!;
  assert.equal(result.quality,80,spell.name);assert.ok(Number.isFinite(result.power)&&result.power>=0,spell.name);
 }
});
