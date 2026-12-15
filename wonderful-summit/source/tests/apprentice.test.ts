import test from 'node:test';
import assert from 'node:assert/strict';
import {CombatTrace} from '../src/combatTrace.ts';
import {finishOpening,newRun,selectMode,startRun,battleForRun,finishBattle,returnToMenu,bookWormBonus,runDamageBonus} from '../src/run.ts';
import {stepBattle,CONTACT_X,newBattle,ENEMY_RUNWAY_SIZE,launchSpell,drinkPotion,SPELL_COOLDOWNS} from '../src/battle.ts';

test('both modes enter the same adventure, preserve mode across battles, and reset on a fresh menu',()=>{
 for(const mode of ['apprentice','expert'] as const){let run=selectMode(finishOpening(newRun()),mode,()=>.5);assert.equal(run.playMode,mode);assert.equal(run.screen,'sister');assert.equal(run.gold,50);run=startRun(run,run.keepsakeOffers[0],()=>.5);assert.equal(run.playMode,mode);assert.equal(run.screen,'map');run={...run,screen:'battle'};const battle=battleForRun(run,()=>.5);assert.equal(battle.approachAt,2);const won=finishBattle(run,{...battle,phase:'victory'},()=>.5);assert.equal(won.playMode,mode);}
 assert.equal(selectMode(finishOpening(newRun()),'new',()=>.5).playMode,'expert');assert.notEqual(returnToMenu().playMode,'apprentice');
});
test('Apprentice scales enemy speed with live crowd size while Expert and legacy runs retain their curve',()=>{
 for(const [mode,slows] of [
  ['apprentice',[.12,.24,.36]],
  ['expert',[0,.05,.10,.15]],
  [undefined,[0,.05,.10,.15]],
 ] as const){
  const slow=(count:number)=>slows[Math.min(count,slows.length)-1];
  const battle=battleForRun({...newRun(),playMode:mode,node:1},()=>0);
  const initial={...battle,approachAt:0};
  const enemies=Array.from({length:6},(_,i)=>({...initial.enemies[0],id:i+1,x:600-20*i,lane:(i%3) as 0|1|2,spawnAt:0}));
  for(const count of [1,2,3,4,5,6]){
   const field={...initial,enemies:enemies.map((e,i)=>({...e,spawnAt:i<count?0:10}))};
   const moved=stepBattle(field,.1);
   const expected=23*.1*(1-slow(count));
   for(const [i,e] of field.enemies.entries())assert.ok(Math.abs(e.x-moved.enemies[i].x-(i<count?expected:0))<1e-8);
  }
  const beforeSpawn={...initial,enemies:enemies.slice(0,3).map((enemy,i)=>({...enemy,spawnAt:i===2?.2:0}))};
  const approaching=stepBattle(beforeSpawn,.1);
  const reinforced=stepBattle(approaching,.1);
  assert.ok(Math.abs(beforeSpawn.enemies[0].x-approaching.enemies[0].x-23*.1*(1-slow(2)))<1e-8);
  assert.ok(Math.abs(approaching.enemies[0].x-reinforced.enemies[0].x-23*.1*(1-slow(3)))<1e-8);
  let field={...initial,enemies:enemies.slice(0,4)};
  for(const living of [4,3,2,1]){
   field={...field,enemies:field.enemies.map((e,i)=>({...e,hp:i<living?120:0}))};
   const moved=stepBattle(field,.1);
   assert.ok(Math.abs(field.enemies[0].x-moved.enemies[0].x-23*.1*(1-slow(living)))<1e-8);
   field=moved;
  }
 }
});
test('Apprentice guides last five seconds and recharge for two seconds',()=>{
 const trace=new CombatTrace();
 assert.equal(trace.select('fire',['fire','water'],'apprentice',0),true);
 assert.equal(trace.durationFraction(0),1);
 assert.equal(trace.durationFraction(2.5),.5);
 assert.equal(trace.advance(4.999),false);
 assert.equal(trace.advance(5),true);
 assert.equal(trace.durationFraction(5),0);
 assert.equal(trace.select('water',['fire','water'],'apprentice',6.999),false);
 assert.equal(trace.select('water',['fire','water'],'apprentice',7),true);
});
test('a successful long-cooldown cast hides only its own Apprentice trace',()=>{
 const trace=new CombatTrace(),known=['firestorm','snowman','puddleGuard'] as const;
 const short=new CombatTrace();short.select('puddleGuard',[...known],'apprentice',0);
 assert.equal(short.dismissAfterCast('puddleGuard',SPELL_COOLDOWNS.puddleGuard!),false);
 assert.equal(short.spellId,'puddleGuard');
 trace.select('firestorm',[...known],'apprentice',0);
 assert.equal(trace.dismissAfterCast('snowman',30),false);
 assert.equal(trace.dismissAfterCast('firestorm',SPELL_COOLDOWNS.firestorm!),true);
 assert.equal(trace.spellId,null);
 trace.select('snowman',[...known],'apprentice',7);
 assert.equal(trace.dismissAfterCast('snowman',30),true);
 assert.equal(trace.spellId,null);
 assert.equal(trace.canSelect(13.999),false);
 trace.select('snowman',[...known],'expert',14);
 assert.equal(trace.dismissAfterCast('snowman',30),false);
 assert.equal(trace.spellId,'snowman');
 assert.equal(trace.advance(16.5),true);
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
test('both modes have 200 units of base contact recoil with the existing bonuses',()=>{
 for(const mode of ['expert','apprentice'] as const){
  const basePush=200;
  for(const [relics,rejection,expectedDamage,expectedPush] of [
   [[],false,7,basePush],
   [[],true,4,basePush+80],
   [['bell','moon'],true,4,(basePush+160)*1.1],
  ] as const){
   const battle=battleForRun({...newRun(),playMode:mode,relics:[...relics]});
   battle.approachAt=0;
   battle.rejectionUntil=rejection?10:0;
   battle.enemies[0]={...battle.enemies[0],x:CONTACT_X,clock:1,attackAt:0};
   const hit=stepBattle(battle,.016);
   assert.equal(hit.playerHits,1);
   assert.equal(hit.playerHP,70-expectedDamage);
   assert.ok(Math.abs(hit.enemies[0].push!.to-CONTACT_X-Math.min(ENEMY_RUNWAY_SIZE,expectedPush))<1e-8);
  }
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
 for(const [mode,duration,cooldown] of [['expert',2.5,10],['apprentice',5,2]] as const){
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
