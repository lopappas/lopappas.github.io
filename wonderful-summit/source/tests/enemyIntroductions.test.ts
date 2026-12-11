import test from 'node:test';
import assert from 'node:assert/strict';
import {newBattle} from '../src/battle.ts';
import {newRun,markSpellsReviewed,selectMode,battleForRun,ROUTE} from '../src/run.ts';
import {combatOpening} from '../src/combatOpening.ts';
import {ENEMY_TIPS,encounterEnemyIntroductions,pendingEnemyIntroductions,enemyTipId,type EnemyTipId} from '../src/enemyIntroductions.ts';
import {createBooleanSetting} from '../src/booleanSetting.ts';
import {DEFAULT_GAMEPLAY_TIPS,GAMEPLAY_TIPS_KEY} from '../src/gameplayTips.ts';

test('Gameplay tips defaults on and uses a persistent independent boolean setting',()=>{
 assert.equal(DEFAULT_GAMEPLAY_TIPS,true);
 const values=new Map<string,string>();
 const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value);}};
 const setting=createBooleanSetting(GAMEPLAY_TIPS_KEY,DEFAULT_GAMEPLAY_TIPS,storage);
 assert.equal(setting.getSnapshot(),true);
 setting.setEnabled(false);
 assert.equal(createBooleanSetting(GAMEPLAY_TIPS_KEY,DEFAULT_GAMEPLAY_TIPS,storage).getSnapshot(),false);
});

test('enemy tips cover encounter varieties, deduplicate elemental slime colors, and include scheduled reinforcements',()=>{
 const scenarios=[['slime',['slime']],['pack',['slime']],['elite',['goblin']],['upperMeadow',['slime','shieldedSlime']],['shieldPack',['shieldedSlime','rockSlime']],['rock',['rockSlime']],['rockSpider',['rockSlime','spider']],['rockWebNest',['rockSlime','spider']],['spiderGoblinElite',['spider','goblin']]] as const;
 const all=new Set<EnemyTipId>();
 for(const [encounter,expected] of scenarios){
  const battle=newBattle('active',encounter,()=>0);
  const introductions=encounterEnemyIntroductions(battle);
  assert.deepEqual(introductions.map(intro=>intro.id),expected);
  assert.ok(introductions.every(intro=>battle.enemies.includes(intro.enemy)));
  for(const intro of introductions)all.add(intro.id);
 }
 assert.deepEqual([...all].sort(),Object.keys(ENEMY_TIPS).sort());
 const battle=newBattle('active','upperMeadow',()=>0);
 assert.ok(encounterEnemyIntroductions(battle)[1].enemy.spawnAt>0);
 assert.equal(encounterEnemyIntroductions({...battle,enemies:battle.enemies.toReversed()})[0].id,'slime');
});

test('boss encounters and boss-only enemies never receive an introduction',()=>{
 for(const encounter of ['mother','goblinKing'] as const){
  const boss=newBattle('active',encounter,()=>0);
  assert.deepEqual(encounterEnemyIntroductions(boss),[]);
  assert.equal(enemyTipId(boss.enemies[0]),null);
  assert.deepEqual(encounterEnemyIntroductions({...boss,enemies:[...boss.enemies,...newBattle('active','elite').enemies]}),[]);
 }
 const ordinary=newBattle('active','slime',()=>0).enemies[0];
 assert.equal(enemyTipId({...ordinary,offspring:true}),null);
 assert.equal(enemyTipId({...ordinary,kind:'goblin',kingMinion:true}),null);
});

test('both modes record enemy types once per climb, even when tips are disabled, and wait for the final confirmation',()=>{
 for(const mode of ['apprentice','expert'] as const){
  let run={...selectMode({...newRun(),screen:'menu'},mode,()=>0),screen:'battle' as const};
  const node=ROUTE.findIndex(node=>node.kind==='battle'&&node.encounter==='shieldPack');
  run={...run,node};
  const intros=encounterEnemyIntroductions(battleForRun(run,()=>0));
  assert.deepEqual(intros.map(i=>i.id),['shieldedSlime','rockSlime']);
  assert.equal(pendingEnemyIntroductions(intros,[],false).length,0);
  const queue=pendingEnemyIntroductions(intros,[],true);
  assert.equal(queue.length,2);
  assert.equal(combatOpening(false).blocked,true);
  assert.equal(queue.slice(1).length,1);
  assert.equal(combatOpening(false).blocked,true);
  const acknowledged=markSpellsReviewed(run,intros.map(i=>i.id));
  assert.equal(combatOpening(true).blocked,false);
  assert.equal(pendingEnemyIntroductions(intros,acknowledged.seenEnemyTips??[],true).length,0);
  assert.deepEqual(pendingEnemyIntroductions(intros,['shieldedSlime'],true).map(i=>i.id),['rockSlime']);
  assert.deepEqual(markSpellsReviewed(acknowledged,intros.map(i=>i.id)).seenEnemyTips,acknowledged.seenEnemyTips);
  assert.deepEqual(newRun().seenEnemyTips,[]);
 }
});
