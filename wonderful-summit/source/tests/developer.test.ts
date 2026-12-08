import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HoldGesture} from '../src/holdGesture.ts';
import {applyDeveloperCommand,developerGrantMessage,parseDeveloperCommand} from '../src/developerCommands.ts';
import {SPELLS,PLAYER_SPELLS} from '../src/magic.ts';
import {battleForRun,newRun,RELICS,rollSpellOffers,rollUnownedRelic,enterNode,finishBattle,STARTER_RELICS,type RelicId} from '../src/run.ts';
import {newBattle} from '../src/battle.ts';
test('local developer grants validate spell and relic IDs without requiring a network identity',()=>{
 for(const command of [{type:'gold'},{type:'spell',id:'wave'},{type:'relic',id:'twillyScarf'},{type:'relic',id:'birkinStock'}])assert.deepEqual(parseDeveloperCommand(command),command);
 for(const command of [null,{type:'spell',id:'unknown'},{type:'relic',id:'__proto__'}])assert.equal(parseDeveloperCommand(command),null);
});
test('developer grants are immediate, preserve run state, and cannot duplicate spells or relics',()=>{
 const start={...newRun(),node:3,health:41,screen:'battle' as const},gold=applyDeveloperCommand(start,{type:'gold'});assert.equal(gold.gold,start.gold+1000);assert.equal(gold.health,41);assert.equal(gold.node,3);
 const spell=applyDeveloperCommand(gold,{type:'spell',id:'bolt'});assert.ok(spell.spells.includes('bolt'));assert.equal(applyDeveloperCommand(spell,{type:'spell',id:'bolt'}),spell);
 const relic=applyDeveloperCommand(spell,{type:'relic',id:'birkinStock'});assert.ok(relic.relics.includes('birkinStock'));assert.equal(applyDeveloperCommand(relic,{type:'relic',id:'birkinStock'}),relic);
});
test('1.5-second hold fires once and consumes click; short and cancelled holds stay ordinary clicks',t=>{
 t.mock.timers.enable({apis:['setTimeout']});let opens=0;const hold=new HoldGesture();hold.start(()=>opens++);t.mock.timers.tick(1499);assert.equal(opens,0);t.mock.timers.tick(1);assert.equal(opens,1);t.mock.timers.tick(5000);assert.equal(opens,1);assert.equal(hold.click(),false);assert.equal(hold.click(),true);
 hold.start(()=>opens++);t.mock.timers.tick(1000);hold.cancel();t.mock.timers.tick(5000);assert.equal(opens,1);assert.equal(hold.click(),true);
});
test('ordinary shop and elite random rolls can select both new relics without excluding other relics',()=>{
 const shop=new Set<string>(),elite=new Set<string>();for(let i=0;i<100;i++){const random=()=>i/100;const stock=enterNode({...newRun(),screen:'map',node:2},random).stock;for(const item of stock)if(item.kind==='relic')shop.add(item.item);const reward=finishBattle({...newRun(),screen:'battle',node:3},{...newBattle('active'),phase:'victory'},random).reward;if(reward?.relic)elite.add(reward.relic);}
 for(const id of Object.keys(RELICS) as RelicId[]){if(STARTER_RELICS.includes(id)||RELICS[id].rarity==='Starter'||id==='blackStardust'){assert.ok(!shop.has(id));assert.ok(!elite.has(id));}else{assert.ok(shop.has(id),id+' in shop');assert.ok(elite.has(id),id+' in elite rewards');}}
});


test('random developer grants use the normal rarity pools and grant at most one unowned item',()=>{
 const run=newRun();
 for(const roll of [0,.3,.55,.85,.99]){
  const random=()=>roll;
  const spell=applyDeveloperCommand(run,{type:'randomSpell'},random);
  assert.deepEqual(spell.spells.slice(run.spells.length),[rollSpellOffers(run,random)[0]]);
  const relic=applyDeveloperCommand(run,{type:'randomRelic'},random);
  assert.deepEqual(relic.relics.filter(id=>!run.relics.includes(id)),[rollUnownedRelic(run,random)]);
 }
 const full={...run,spells:PLAYER_SPELLS.map(spell=>spell.id),relics:Object.keys(RELICS) as RelicId[]};
 assert.equal(applyDeveloperCommand(full,{type:'randomSpell'}),full);
 assert.equal(applyDeveloperCommand(full,{type:'randomRelic'}),full);
 assert.ok(!PLAYER_SPELLS.includes(SPELLS.find(spell=>spell.id==='ender')!));
});

test('Rando boss uses the normal Act 1 roll and leaves acts without a boss pool alone',()=>{
 const command={type:'randomBoss'} as const;
 assert.deepEqual(parseDeveloperCommand(command),command);
 const run={...newRun(),screen:'map' as const,node:3,bossEncounter:'mother' as const,health:72};
 const next=applyDeveloperCommand(run,command,()=>.5);
 assert.deepEqual(next,{...run,bossEncounter:'goblinKing'});
 assert.equal(developerGrantMessage(run,next,command),'Act 1 boss: Goblin King.');
 assert.equal(battleForRun({...next,node:11},()=>0).encounter,'goblinKing');
 assert.equal(applyDeveloperCommand(next,command,()=>.499).bossEncounter,'mother');
 const act2={...next,node:12};
 assert.equal(applyDeveloperCommand(act2,command,()=>0),act2);
 assert.equal(developerGrantMessage(act2,act2,command),'Act 2 has no rerollable boss yet.');
});
