import test from 'node:test';
import assert from 'node:assert/strict';
import {ENCYCLOPEDIA_ENTRIES,CHAPTERS,RARITY_ORDER,encyclopediaGroups,isEntryRevealed,recordDiscoveries} from '../src/encyclopedia.ts';
import {PLAYER_SPELLS} from '../src/magic.ts';
import {RELICS} from '../src/run.ts';
import {POTION_IDS,newBattle,enemyContactDamage} from '../src/battle.ts';
import {MONSTERS} from '../src/monsterCatalog.ts';

test('journal includes every collectible exactly once and groups by rarity',()=>{
 assert.equal(ENCYCLOPEDIA_ENTRIES.length,PLAYER_SPELLS.length+Object.keys(RELICS).length+POTION_IDS.length+MONSTERS.length);
 assert.equal(new Set(ENCYCLOPEDIA_ENTRIES.map(e=>e.key)).size,ENCYCLOPEDIA_ENTRIES.length);
 assert.ok(!ENCYCLOPEDIA_ENTRIES.some(e=>e.key==='spells:ender'));
 for(const chapter of CHAPTERS){
  const groups=encyclopediaGroups(chapter);
  assert.deepEqual(groups.map(g=>g.rarity),RARITY_ORDER.filter(r=>groups.some(g=>g.rarity===r)));
  assert.ok(groups.every(g=>g.entries.every(e=>e.rarity===g.rarity&&e.chapter===chapter)));
 }
});
test('preview reveals everything; normal mode reveals collected items permanently within a session',()=>{
 const spell=ENCYCLOPEDIA_ENTRIES.find(e=>e.key==='spells:bog')!;
 assert.ok(ENCYCLOPEDIA_ENTRIES.every(e=>isEntryRevealed(e,{})));
 assert.equal(isEntryRevealed(spell,{},false),false);
 const discoveries=recordDiscoveries({},{spells:['bog'],relics:['lotus'],potions:{fury:1,freeze:0}});
 for(const key of ['spells:bog','relics:lotus','potions:fury'])assert.equal(discoveries[key as keyof typeof discoveries],true);
 assert.equal(discoveries['potions:freeze'],undefined);
 assert.equal(isEntryRevealed(spell,discoveries,false),true);
 assert.equal(recordDiscoveries(discoveries,{spells:[],relics:[],potions:{}}),discoveries);
});

test('Monsters chapter reveals all nine monster types and uses the same combat statistics',()=>{
 assert.deepEqual(CHAPTERS,['spells','relics','potions','monsters']);
 const groups=encyclopediaGroups('monsters');
 assert.deepEqual(groups.map(g=>[g.label,g.entries.length]),[['Regular monsters',5],['Boss minions',2],['Bosses',2]]);
 const entries=groups.flatMap(g=>g.entries);
 assert.ok(entries.every(entry=>entry.monster&&isEntryRevealed(entry,{},false)));
 assert.deepEqual(MONSTERS.map(m=>[m.id,m.health,m.damage]),[['slime',120,7],['shieldedSlime',120,7],['rockSlime',165,9],['eliteGoblin',210,12],['spider',100,7],['slimeOffspring',120,7],['goblinMinion',210,12],['slimeMother',450,16],['goblinKing',800,15]]);
 for(const m of MONSTERS){assert.equal(m.health,m.enemy.maxHP);assert.equal(m.damage,enemyContactDamage(m.enemy,'player'));assert.ok(m.description);}
 assert.equal(MONSTERS.find(m=>m.id==='goblinKing')!.health,newBattle('active','goblinKing',()=>0).enemies[0].maxHP);
 assert.ok(MONSTERS.find(m=>m.id==='goblinMinion')!.healthNote!.includes('150'));
 assert.equal(MONSTERS.find(m=>m.id==='shieldedSlime')!.trait?.term,'Wooden');
 assert.equal(MONSTERS.find(m=>m.id==='rockSlime')!.trait?.term,'Sturdy');
});
