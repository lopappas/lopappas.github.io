import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTACT_X,newBattle,stepBattle,createSpider,drinkPotion,POTIONS,type Enemy,type Battle} from '../src/battle.ts';
import {newRun,battleForRun,camp,drinkTrailHealing,ROUTE} from '../src/run.ts';
import {playerMaxHealth,campHealingAmount} from '../src/playerHealth.ts';

function receive(b:Battle,enemy:Enemy,rejection=false){
 const state={...b,approachAt:0,rejectionUntil:rejection?b.time+15:0,enemies:[{...enemy,x:CONTACT_X,clock:1,attackAt:0,spawnAt:0,readyAt:0,lane:1 as const,push:null}]};
 return stepBattle(state,.01,()=>.99);
}
test('all enemy types deal the requested contact damage, with no early/late variant in either play mode',()=>{
 const slime=newBattle('active','slime',()=>0).enemies[0];
 const rocky=newBattle('active','rock',()=>0).enemies[0];
 const goblin=newBattle('active','elite',()=>0).enemies[0];
 const mother=newBattle('active','mother',()=>0).enemies[0];
 const king=newBattle('active','goblinKing',()=>0).enemies[0];
 const cases:[Enemy,number][]=[
  ...(['Fire','Water','Nature','Neutral'] as const).map(element=>[{...slime,element},7] as [Enemy,number]),
  [rocky,9],[goblin,12],[{...goblin,kingMinion:true},12],[createSpider(1),7],
  [mother,16],[{...slime,offspring:true},7],[king,15],
  [{...king,kingOrders:{...king.kingOrders!,command:'offense'}},15],
  [{...king,kingOrders:{...king.kingOrders!,command:'defense'}},12],
 ];
 for(const playMode of ['apprentice','expert'] as const){
  for(const node of [0,5,12]){
   const battle=battleForRun({...newRun(),playMode,node,screen:'battle'},()=>0);
   for(const [enemy,damage] of cases){
    // For non-boss encounters the raw contact calculation is independent of route difficulty.
    const hit=receive(battle,enemy);
    assert.equal(hit.playerHits,1);
    assert.equal(hit.playerHP,70-damage,`${enemy.kind} ${enemy.rocky?'rocky':''} ${enemy.goblinKing?'king':''} ${playMode} node ${node}`);
    assert.equal(receive(battle,enemy,true).playerHP,70-Math.round(damage*.5));
   }
  }
 }
 assert.equal(ROUTE[5].name,'The upper meadow');
 for(const playMode of ['apprentice','expert'] as const)for(const [node,entry] of ROUTE.entries()){
  if(entry.kind!=='battle')continue;
  const battle=battleForRun({...newRun(),playMode,node},()=>0);
  assert.equal(battle.difficulty,1,`No speed scaling at ${entry.name} in ${playMode}`);
  // Isolate the same elemental slime to verify equal actual speed on every trail node.
  const same={...battle,approachAt:0,enemies:[{...slime,x:580}]};
  assert.ok(Math.abs(580-stepBattle(same,.1).enemies[0].x-2.3*(playMode==='apprentice'?.88:1))<1e-8);
 }
});
test('camp rest scales with maximum health, including Heart Rock and Forgotten Campsite',()=>{
 for(const maxHealth of [70,75,85,95,999])for(const screen of ['camp','event'] as const){
  const run={...newRun(),maxHealth,health:10,screen,event:screen==='event'?{id:'forgottenCampsite' as const,outcome:'lit' as const}:null};
  assert.equal(campHealingAmount(run),Math.round(maxHealth*.35));
  const rested=camp(run);assert.equal(rested.health,Math.min(maxHealth,10+Math.round(maxHealth*.35)));
  assert.equal(camp(rested),rested);
  assert.equal(camp({...run,health:maxHealth-1}).health,maxHealth);
 }
});
test('both healing potions restore exact amounts in combat and on trail, capped at the current health maximum',()=>{
 assert.equal(playerMaxHealth(newRun()),70);assert.equal(newRun().health,70);assert.equal(newBattle().playerHP,70);
 for(const [potion,amount] of [['heal',15],['theodoraHeal',20]] as const){
  assert.match(POTIONS[potion].detail,new RegExp(`Restore ${amount} health`));
  for(const maxHealth of [70,85])for(const health of [10,maxHealth-1]){
   const run={...newRun(),screen:'map' as const,maxHealth,health,potions:{heal:1,theodoraHeal:1,freeze:0,ink:0}};
   const restored=Math.min(maxHealth,health+amount);
   assert.equal(drinkTrailHealing(run,potion).health,restored);
   let battle=drinkPotion(battleForRun(run,()=>0),potion);
   assert.equal(battle.playerHP,health);
   for(let i=0;i<7;i++)battle=stepBattle(battle,.1,()=>.99);
   assert.equal(battle.playerHP,restored);
  }
 }
});
