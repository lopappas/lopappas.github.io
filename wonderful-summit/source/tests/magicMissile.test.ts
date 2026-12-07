import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTACT_X,newBattle,stepBattle,type Battle} from '../src/battle.ts';
import {MAGIC_MISSILE_SPEED} from '../src/magicMissile.ts';
import {RELICS,battleForRun,newRun,relicPrice,rollUnownedRelic,enterNode,type RelicId} from '../src/run.ts';
import {parseDeveloperCommand} from '../src/developerCommands.ts';
import {ENCYCLOPEDIA_ENTRIES} from '../src/encyclopedia.ts';
import {loadArt} from './helpers/loadArt.ts';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const run={...newRun(),relics:['magicMissile' as const]};
function field(){
 const b=battleForRun(run,()=>0);
 return {...b,approachAt:10000,enemies:[{...b.enemies[0],hp:1000,maxHP:1000,x:CONTACT_X+201,element:'Fire' as const}]};
}
function advance(b:Battle,seconds:number){for(let i=0;i<Math.round(seconds/.05);i++)b=stepBattle(b,.05,()=>.99);return b;}
test('Magic Missile is a common 50-gold relic, naturally obtainable and armed each battle',()=>{
 assert.equal(RELICS.magicMissile.rarity,'Common');assert.equal(relicPrice('magicMissile'),50);
 assert.equal(battleForRun(run,()=>0).magicMissile?.phase,'armed');
 assert.equal(battleForRun(newRun(),()=>0).magicMissile,undefined);
 const other=Object.keys(RELICS).filter(id=>id!=='magicMissile') as RelicId[];
 assert.equal(rollUnownedRelic({...newRun(),relics:other},()=>0),'magicMissile');
 assert.ok(enterNode({...newRun(),relics:other,node:2,screen:'map'},()=>0).stock.some(item=>item.item==='magicMissile'));
 assert.deepEqual(parseDeveloperCommand({type:'relic',id:'magicMissile'}),{type:'relic',id:'magicMissile'});
 assert.ok(ENCYCLOPEDIA_ENTRIES.some(e=>e.id==='magicMissile'));
});
test('waits for the first present enemy within 200 units, flies at a steady speed, hits only once for fixed damage and knockback',()=>{
 let b=advance(field(),3);assert.equal(b.magicMissile?.phase,'armed');
 b.enemies[0]={...b.enemies[0],x:CONTACT_X+200};b.damageBonus=5;b.pushBonus=5;b.furyReady=true;
 b=stepBattle(b,.05);assert.equal(b.magicMissile?.phase,'flying');assert.equal(b.enemies[0].hp,1000);
 const launched=b.magicMissile!;assert.equal(launched.phase,'flying');
 const moving=stepBattle(b,.05);assert.equal(moving.magicMissile?.phase,'flying');
 if(moving.magicMissile?.phase==='flying'&&launched.phase==='flying')assert.ok(Math.abs(Math.hypot(moving.magicMissile.x-launched.x,moving.magicMissile.y-launched.y)-MAGIC_MISSILE_SPEED*.05)<1e-8);
 for(let i=0;i<100&&b.magicMissile?.phase==='flying';i++)b=stepBattle(b,.05);
 assert.equal(b.magicMissile?.phase,'spent');assert.equal(b.enemies[0].hp,960);
 assert.ok(Math.abs(b.enemies[0].push!.to-b.enemies[0].push!.from-40)<1e-8);
 assert.equal(b.casts,0);assert.equal(b.bestDrawing,null);assert.equal(b.furyReady,true);
 b=advance(b,5);assert.equal(b.enemies[0].hp,960);assert.equal(b.magicMissile?.phase,'spent');
});
test('ignores absent and dead enemies, homes on a target that moves and redirects if that target dies',()=>{
 let b=field();
 b.enemies=[{...b.enemies[0],x:CONTACT_X+150,spawnAt:4},{...b.enemies[0],id:2,x:CONTACT_X+100,hp:0},{...b.enemies[0],id:3,x:CONTACT_X+220}];
 b=advance(b,2);assert.equal(b.magicMissile?.phase,'armed');
 b.enemies[2].x=CONTACT_X+199;b=stepBattle(b,.05);
 assert.equal(b.magicMissile?.phase,'flying');if(b.magicMissile?.phase==='flying')assert.equal(b.magicMissile.targetId,3);
 b.enemies[2].x=CONTACT_X+260;b=advance(b,.25);assert.equal(b.enemies[2].hp,1000);
 b.enemies[2].hp=0;b.enemies[0].spawnAt=0;
 b=advance(b,3);assert.equal(b.enemies[0].hp,960);assert.equal(b.magicMissile?.phase,'spent');
});
test('normal victory resolution on a finishing hit, no spell statistics, and no activity while inactive',()=>{
 let b=field();b.enemies[0]={...b.enemies[0],x:CONTACT_X+120,hp:40};
 assert.equal(stepBattle({...b,phase:'ready'},.1).magicMissile?.phase,'armed');
 b=advance(b,3);assert.equal(b.phase,'victory');assert.equal(b.enemies[0].hp,0);assert.equal(b.casts,0);
 assert.equal(b.magicMissile?.phase,'spent');
});
test('red and white firework travels independently of spell projectiles and bursts at impact',()=>{
 const {MagicMissileArt}=loadArt(fileURLToPath(new URL('../src/MagicMissileArt.tsx',import.meta.url)));
 const render=(battle:Battle)=>renderToStaticMarkup(React.createElement(MagicMissileArt,{battle}));
 let b=field();assert.equal(render(b),'');b.enemies[0].x=CONTACT_X+200;b=stepBattle(b,.05);
 const flight=render(b);assert.match(flight,/Magic Missile firework/);assert.match(flight,/#e52c3e/);assert.match(flight,/#fff/);assert.equal(b.projectile,null);
 for(let i=0;i<100&&b.magicMissile?.phase==='flying';i++)b=stepBattle(b,.05);
 assert.match(render(b),/Magic Missile firework burst/);assert.equal(render(advance(b,1)),'');
});
