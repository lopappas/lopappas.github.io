import {roundKnockback} from '../src/magic.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SPELLS,recognize,power} from '../src/magic.ts';
import {brambleEffect,newBattle,hitWithSpell,spellDamage,spellKnockback,stepBattle,chronosEffect} from '../src/battle.ts';
function advance(b:ReturnType<typeof newBattle>,seconds:number){for(let i=0;i<Math.round(seconds*100);i++)b=stepBattle(b,.01);return b;}
test('Bramble interpolates duration and slowdown at all eight endpoints',()=>{
 for(const [q,duration,amount] of [[45,3,.25],[59,4,.32],[60,4.1,.33],[69,5,.40],[70,5.1,.41],[79,6,.44],[80,6.1,.45],[100,8,.55]])assert.deepEqual(brambleEffect(q),{duration,amount});
 assert.deepEqual(brambleEffect(44),{duration:0,amount:0});
 for(let q=49;q<=100;q++){assert.ok(brambleEffect(q).duration>=brambleEffect(q-1).duration);assert.ok(brambleEffect(q).amount>=brambleEffect(q-1).amount);}
 assert.ok(!SPELLS.find(s=>s.id==='leaf')!.description.includes('seconds'));
});
test('Bramble strength actually changes movement and coexists with Chronos without weakening a stronger slow',()=>{
 for(const q of [45,59,60,69,70,79,80,100]){
  let b=newBattle('active','elite');b.approachAt=0;b.enemies[0].hp=10000;b=hitWithSpell(b,q,'leaf');b.enemies[0].push=null;const x=b.enemies[0].x;b=stepBattle(b,.1);
  assert.ok(Math.abs(x-b.enemies[0].x-25*(1-brambleEffect(q).amount)*.1)<1e-8);
 }
 let b=newBattle('active','elite');b.approachAt=0;b.enemies[0].hp=10000;b=hitWithSpell(b,100,'leaf');b=hitWithSpell(b,45,'leaf');b=hitWithSpell(b,69,'chronos');b.enemies[0].push=null;b=advance(b,5.1);const x=b.enemies[0].x;b=stepBattle(b,.1);assert.ok(Math.abs(x-b.enemies[0].x-25*.45*.1)<1e-8);
 b=advance(b,5);const end=b.enemies[0].x;b=stepBattle(b,.1);assert.ok(Math.abs(end-b.enemies[0].x-25*.1)<1e-8);
});
test('Aquaspout uses its approved droplet-and-caret at all sizes, preserving damage with reduced knockback',()=>{
 const fin=SPELLS.find(s=>s.id==='wave')!;assert.equal(fin.name,'Aquaspout');
 for(const scale of [.15,1,5]){const strokes=fin.strokes.map(st=>[...st].reverse().map(p=>({x:p.x*scale+23,y:p.y*scale-42})));assert.equal(recognize(strokes).spell?.id,'wave');assert.ok(recognize(strokes).quality>=98);}
 assert.equal(spellKnockback(45,'wave'),26);assert.equal(spellKnockback(59,'wave'),roundKnockback(54*.65));assert.equal(spellKnockback(60,'wave'),roundKnockback(58*1.7*.65));
 for(const q of [45,59,60,100]){assert.equal(spellDamage({element:'Neutral'},q,'wave'),Math.round(spellDamage({element:'Neutral'},q,'water')*1.1*1e6)/1e6);assert.equal(spellDamage({element:'Neutral'},q,'bolt'),Math.round(spellDamage({element:'Neutral'},q,'fire')*1.35*1e6)/1e6);}
 assert.equal(spellKnockback(59,'wave',1,'Water'),roundKnockback(54*.65*.75));assert.equal(spellKnockback(59,'wave',1,'Neutral',true),0);
});
test('Chronos reinforcements receive the remaining freeze duration at every quality, including rocky enemies',()=>{
 for(const q of [45,60,70,100])for(const upgrade of [0,1])for(const rocky of [false,true]){
  let b=newBattle('active','pack');b.approachAt=0;b.upgrades.chronos=upgrade;b.enemies[1].spawnAt=.5;b.enemies[1].rocky=rocky;b=hitWithSpell(b,q,'chronos');const until=chronosEffect(q,upgrade).duration;b=advance(b,.6);
  const e=b.enemies[1];assert.equal(e.stunUntil,until);
  assert.equal(e.x,640);
 }
 let b=newBattle('active','pack');b.enemies[1].spawnAt=2;b=hitWithSpell(b,45,'chronos');b=advance(b,2.1);assert.equal(b.enemies[1].chronosSlowUntil,0);
 b=newBattle('active','pack');b.enemies[1].spawnAt=2;b=hitWithSpell(b,100,'chronos');b=advance(b,.5);b=hitWithSpell(b,70,'chronos');b=advance(b,1.6);assert.equal(b.enemies[1].stunUntil,18);
});
