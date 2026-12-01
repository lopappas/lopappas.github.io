import test from 'node:test';
import assert from 'node:assert/strict';
import {CombatTrace} from '../src/combatTrace.ts';
import {finishOpening,newRun,selectMode,startRun,battleForRun,finishBattle,returnToMenu,bookWormBonus,runDamageBonus} from '../src/run.ts';
import {stepBattle,CONTACT_X,newBattle,ENEMY_BACK_X,launchSpell,drinkPotion} from '../src/battle.ts';

test('both modes enter the same adventure, preserve mode across battles, and reset on a fresh menu',()=>{
 for(const mode of ['apprentice','expert'] as const){let run=selectMode(finishOpening(newRun()),mode,()=>.5);assert.equal(run.playMode,mode);assert.equal(run.screen,'sister');run=startRun(run,run.keepsakeOffers[0],()=>.5);assert.equal(run.playMode,mode);assert.equal(run.screen,'map');run={...run,screen:'battle'};const battle=battleForRun(run,()=>.5);assert.equal(battle.contactPushMultiplier,mode==='apprentice'?1.5:1);const won=finishBattle(run,{...battle,phase:'victory'},()=>.5);assert.equal(won.playMode,mode);}
 assert.equal(selectMode(finishOpening(newRun()),'new',()=>.5).playMode,'expert');assert.notEqual(returnToMenu().playMode,'apprentice');
});
test('Apprentice guides last five seconds and recharge for three seconds',()=>{
 const trace=new CombatTrace();
 assert.equal(trace.select('fire',['fire','water'],'apprentice',0),true);
 assert.equal(trace.durationFraction(0),1);
 assert.equal(trace.durationFraction(2.5),.5);
 assert.equal(trace.advance(4.999),false);
 assert.equal(trace.advance(5),true);
 assert.equal(trace.durationFraction(5),0);
 assert.equal(trace.select('water',['fire','water'],'apprentice',7.999),false);
 assert.equal(trace.select('water',['fire','water'],'apprentice',8),true);
});
test('a successful long-cooldown cast hides only its own Apprentice trace',()=>{
 const trace=new CombatTrace(),known=['firestorm','snowman'] as const;
 trace.select('firestorm',[...known],'apprentice',0);
 assert.equal(trace.dismissAfterCast('snowman',30),false);
 assert.equal(trace.dismissAfterCast('firestorm',10),false);
 assert.equal(trace.spellId,'firestorm');
 trace.select('snowman',[...known],'apprentice',8);
 assert.equal(trace.dismissAfterCast('snowman',30),true);
 assert.equal(trace.spellId,null);
 assert.equal(trace.canSelect(15.999),false);
 trace.select('snowman',[...known],'expert',16);
 assert.equal(trace.dismissAfterCast('snowman',30),false);
 assert.equal(trace.spellId,'snowman');
 assert.equal(trace.advance(18.5),true);
});
test('once-per-battle traces disappear only after their own successful drawn or bottled cast',()=>{
 const known=['constellation','alchemize','firestorm'] as const;
 for(const mode of ['apprentice','expert'] as const)for(const id of ['constellation','alchemize'] as const){
  const before=newBattle('active');
  before.potions={heal:0,freeze:0,ink:0};
  const recognized=new CombatTrace();
  recognized.select(id,[...known],mode,0);
  assert.equal(recognized.dismissAfterOneUseCast(before,launchSpell(before,44,'#fff',id)),false);
  assert.equal(recognized.dismissAfterOneUseCast(before,launchSpell(before,80,'#fff','firestorm')),false);
  assert.equal(recognized.dismissAfterOneUseCast(before,launchSpell(before,80,'#fff',id)),true);
  assert.equal(recognized.spellId,null);

  const bottled=new CombatTrace();
  bottled.select(id,[...known],mode,0);
  before.potions.spellBottle=1;
  before.bottledSpells=[{spellId:id,quality:80}];
  const flight=drinkPotion(before,'spellBottle');
  assert.equal(bottled.dismissAfterOneUseCast(before,flight),false);
  let impact=flight;
  for(let i=0;i<7;i++)impact=stepBattle(impact,.1);
  assert.equal(bottled.dismissAfterOneUseCast(flight,impact),true);
  assert.equal(bottled.spellId,null);
 }
});

test('only the visible Apprentice trace signals an actual spell cooldown expiry',()=>{
 const trace=new CombatTrace();
 const known=['flameBlade','snowman'] as const;
 const before={...newBattle('active'),time:7.99,cooldowns:{flameBlade:8,snowman:30}};
 const ready={...before,time:8};
 trace.select('flameBlade',[...known],'apprentice',before.time);
 assert.equal(trace.cooledSpell(before,{...before,time:7.999}),null);
 assert.equal(trace.cooledSpell(before,ready),'flameBlade');
 assert.equal(trace.cooledSpell(ready,{...ready,time:8.05}),null);
 assert.equal(trace.cooledSpell(before,{...ready,cooldownsDisabled:true}),null);
 assert.equal(trace.cooledSpell(before,{...ready,cooldowns:{snowman:30}}),null);
 assert.equal(trace.cooledSpell(before,{...ready,phase:'victory'}),null);
 trace.advance(16);
 trace.select('snowman',[...known],'apprentice',16);
 assert.equal(trace.cooledSpell(before,ready),null);
 trace.hide();
 assert.equal(trace.cooledSpell(before,ready),null);
 trace.select('flameBlade',[...known],'expert',24);
 assert.equal(trace.cooledSpell(before,ready),null);
});

test('Expert traces last 2.5 active seconds then recharge for ten seconds',()=>{
 const trace=new CombatTrace();
 assert.equal(trace.select('fire',['fire','water'],'expert',5),true);
 assert.equal(trace.durationFraction(6.25),.5);
 assert.equal(trace.advance(7.499),false);
 assert.equal(trace.advance(7.5),true);
 assert.equal(trace.canSelect(17.499),false);
 assert.equal(trace.select('water',['fire','water'],'expert',17.5),true);
 for(let i=0;i<100;i++)assert.equal(trace.advance(18.5),false);
 trace.hide();
 assert.equal(trace.canSelect(19),false);
 assert.equal(trace.canSelect(30),true);
});
test('contact recoil is 1.5x in Apprentice with existing bonuses, without changing damage or spell push bonus',()=>{
 for(const bonuses of [{pushBonus:1,firstHitPush:0,rejectionUntil:0},{pushBonus:1.15,firstHitPush:80,rejectionUntil:10}]){
  const base=newBattle('active');base.approachAt=0;Object.assign(base,bonuses);base.enemies=[{...base.enemies[0],x:CONTACT_X,spawnAt:0,readyAt:0,clock:1,attackAt:0}];
  const expert=stepBattle({...structuredClone(base),contactPushMultiplier:1},.016),apprentice=stepBattle({...structuredClone(base),contactPushMultiplier:1.5},.016);
  const x=expert.enemies[0].push!,y=apprentice.enemies[0].push!;
  assert.equal(expert.playerHits,1);assert.equal(apprentice.playerHits,1);assert.equal(expert.playerHP,apprentice.playerHP);assert.equal(apprentice.pushBonus,expert.pushBonus);
  // Large stacked bonuses may reach the existing runway cap.
  assert.ok(y.to>=x.to);if(y.to<ENEMY_BACK_X)assert.ok(Math.abs((y.to-y.from)/(x.to-x.from)-1.5)<1e-9);
 }
});

test('Book Worm adds three percent per distinct non-starter spell and applies to both modes',()=>{
 for(const mode of ['apprentice','expert'] as const){const run={...newRun(),playMode:mode,relics:['bookWorm'] as const};
 const owned={...run,relics:['bookWorm'] as import('../src/run.ts').RelicId[]};assert.equal(bookWormBonus(owned),0);const more={...owned,spells:[...owned.spells,'leaf','bolt'] as import('../src/magic.ts').SpellId[]};assert.equal(bookWormBonus(more),6);assert.equal(runDamageBonus(more),1.06);assert.equal(battleForRun(more).damageBonus,1.06);assert.equal(bookWormBonus({...more,spells:[...more.spells,'leaf']}),6);assert.equal(bookWormBonus({...more,relics:[]}),0);}
});

test('quick spell table shows only acquired shapes and names, gates Expert traces without picker hide controls',async()=>{
 const React=(await import('react')).default;const {renderToStaticMarkup}=await import('react-dom/server');const {loadArt}=await import('./helpers/loadArt.ts');const {fileURLToPath}=await import('node:url');const {SPELLS}=await import('../src/magic.ts');
 const {CombatSpells}=loadArt(fileURLToPath(new URL('../src/CombatSpells.tsx',import.meta.url)));
 const props={known:['fire'],apprentice:false,ready:false,hasGuide:true,onSelect(){},onHide(){},onClose(){}};
 const html=renderToStaticMarkup(React.createElement(CombatSpells,props));assert.match(html,/Trace Hearthspark/);assert.doesNotMatch(html,/Trace Dewdrop/);assert.match(html,/disabled/);assert.doesNotMatch(html,/Hide trace|Trace is recharging|Recharge:/);assert.ok(html.includes(SPELLS.find(s=>s.id==='fire')!.path));
 const free=renderToStaticMarkup(React.createElement(CombatSpells,{...props,apprentice:true,ready:true,hasGuide:false}));assert.doesNotMatch(free,/disabled/);assert.doesNotMatch(free,/Hide trace/);
});

test('Spells button progress reflects the trace recharge in each mode',()=>{
 for(const [mode,duration,cooldown] of [['expert',2.5,10],['apprentice',5,3]] as const){
  const trace=new CombatTrace();
  trace.select('water',['water'],mode,3);
  assert.equal(trace.buttonProgress(3),0);
  assert.equal(trace.buttonProgress(3+duration),0);
  assert.equal(trace.buttonProgress(3+duration+cooldown/2),.5);
  assert.equal(trace.buttonProgress(3+duration+cooldown),1);
 }
 const guided=new CombatTrace();
 guided.select('water',['water'],'guided',3);
 assert.equal(guided.buttonProgress(3),1);
 assert.equal(guided.durationFraction(3),0);
 assert.equal(guided.advance(60),false);
});

test('Practice keeps traces after casts, with immediate switching and no expiry',()=>{
 const trace=new CombatTrace(),known=['alchemize','constellation','snowman'] as const;
 let battle=newBattle('active');
 for(const id of known){
  const before=battle;
  assert.equal(trace.select(id,[...known],'practice',battle.time),true);
  assert.equal(trace.canSelect(battle.time),true);
  assert.equal(trace.buttonProgress(battle.time),1);
  assert.equal(trace.durationFraction(battle.time),0);
  battle=launchSpell(before,100,'#fff',id);
  assert.equal(trace.dismissAfterOneUseCast(before,battle),false);
  assert.equal(trace.dismissAfterCast(id,30),false);
  assert.equal(trace.advance(battle.time+120),false);
  assert.equal(trace.spellId,id);
 }
 trace.hide();
 assert.equal(trace.spellId,null);
});
