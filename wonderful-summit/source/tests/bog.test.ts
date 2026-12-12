import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bogEffect} from '../src/bog.ts';
import {SPELLS,recognize,PLAYER_SPELLS,SPELL_VARIATIONS} from '../src/magic.ts';
import {newBattle,launchSpell,stepBattle,bogSlow,bogTickDamage,drinkPotion} from '../src/battle.ts';
import {rollSpellOffers,newRun,enterNode,finishBattle,camp,spellPrice} from '../src/run.ts';
import {spellUpgradePreview} from '../src/spellbook.ts';
function setup(){const b=newBattle('active','pack',()=>0);b.approachAt=1000;for(const e of b.enemies){e.element='Neutral';e.hp=e.maxHP=1000;}return b;}
function advance(b:ReturnType<typeof setup>,seconds:number,dt=.01){for(let i=0;i<Math.round(seconds/dt);i++)b=stepBattle(b,dt);return b;}
test('circle and centered Bramble Leaf replace every old Bog variant',()=>{
 const bog=SPELLS.find(s=>s.id==='bog')!;assert.equal(SPELL_VARIATIONS.bog?.length,2);assert.equal(bog.strokes.length,2);
 assert.deepEqual(bog.strokes[1],SPELLS.find(s=>s.id==='leaf')!.strokes[0].map(p=>({x:50+(p.x-50)*.5,y:50+(p.y-50)*.5})));
 const oldBase=[[{x:9,y:24},{x:24,y:39},{x:39,y:24}],[{x:24,y:39},{x:24,y:58}],[{x:61,y:24},{x:76,y:39},{x:91,y:24}],[{x:76,y:39},{x:76,y:58}],[{x:10,y:70},{x:90,y:70}]];
 for(const steep of [false,true])for(const gap of [0,4]){const old=oldBase.map((st,i)=>st.map((p,j)=>i===4?{...p,y:p.y+gap}:steep&&i%2===0&&j!==1?{x:(i===0?24:76)+(p.x-(i===0?24:76))*5/6,y:21.5}:{...p}));assert.equal(recognize(old,['bog']).spell,null);}
 assert.equal(recognize([bog.strokes[0]],['bog']).spell,null);assert.equal(recognize([bog.strokes[1]],['bog']).spell,null);
});
test('bog quality scales duration and slow, with the same damage per tick at every successful quality',()=>{
 for(const [q,d,ud,s] of [[45,5,6,.19],[50,5.357,6.357,.22],[55,5.714,6.714,.245],[59,6,7,.265],[60,7.5,9,.27],[65,8.611,10.111,.3],[69,9.5,11,.324],[70,12,14,.33],[75,13.667,15.667,.355],[79,15,17,.375],[80,18,20,.38],[90,21,24,.43],[100,24,28,.48]]){
  const e=bogEffect(q);assert.equal(e.duration,d);assert.ok(Math.abs(e.slow-s)<1e-9);
  const up=bogEffect(q,1);assert.ok(Math.abs(up.slow-s-.08)<1e-9);assert.equal(up.duration,ud);assert.deepEqual(bogEffect(q,4),up);
 }
 for(let q=45;q<=100;q++){assert.equal(bogEffect(q).damage,2.3);assert.equal(bogEffect(q,1).damage,3);}
 for(const q of [0,44,NaN,Infinity])assert.deepEqual(bogEffect(q),{duration:0,slow:0,damage:0});
});
test('approved sigil is recognized at any size, position and stroke order',()=>{
 const s=SPELLS.find(s=>s.id==='bog')!;assert.equal(s.rarity,'Uncommon');assert.equal(s.strokes.length,2);

 for(const scale of [.2,1,4]){const strokes=[...s.strokes].reverse().map(st=>[...st].reverse().map(p=>({x:p.x*scale+200,y:p.y*scale-40})));const r=recognize(strokes);assert.equal(r.spell?.id,'bog');assert.equal(r.quality,100);}
});
test('bog arrives after one second, then ticks on every present foe without knockback',()=>{
 let b=launchSpell(setup(),60,'#9bbe72','bog');assert.equal(b.projectile,null);assert.equal(b.casts,1);b=advance(b,.99);assert.equal(bogSlow(b,b.enemies[0],b.time),0);b=advance(b,.02);assert.equal(bogSlow(b,b.enemies[0],b.time),.27);b=advance(b,.49);assert.ok(b.enemies.every(e=>e.hp===997.7&&e.push===null));
 b=advance(b,7);assert.equal(b.bog,null);assert.ok(b.enemies.every(e=>e.hp===965.5));
});
test('bottled recasts during cooldown append their own quality and upgrade without another arrival delay',()=>{
 let b=launchSpell(setup(),45,'#9bbe72','bog');b=advance(b,2);b.upgrades.bog=1;b.potions.spellBottle=1;b.bottledSpells=[{spellId:'bog',quality:80}];b=advance(drinkPotion(b,'spellBottle'),.66);assert.equal(b.bog!.arrives,1);assert.equal(b.bog!.portions.at(-1)!.until,26);assert.equal(b.bog!.portions[1].upgrade,1);b=advance(b,3.44);assert.equal(bogSlow(b,b.enemies[0],b.time),.46);
});
test('elemental and rocky defenses apply to damage and slowing',()=>{
 const b=launchSpell(setup(),60,'#9bbe72','bog');b.time=2;const e=b.enemies[0];assert.equal(bogSlow(b,{...e,element:'Nature'},2),.135);assert.equal(bogSlow(b,{...e,element:'Fire'},2),.27);assert.equal(bogTickDamage({element:'Nature'},60),1.725);assert.equal(bogTickDamage({element:'Fire'},60),1.725);assert.equal(bogTickDamage({element:'Water'},60),2.99);
 const faint=launchSpell(setup(),45,'#9bbe72','bog');assert.equal(bogSlow(faint,{...e,rocky:true},2),0);assert.equal(bogTickDamage({element:'Neutral',rocky:true},45),1.15);
});
test('reinforcements enter the active bog; fractional ticks, end cleanup and frame rates remain consistent',()=>{
 let b=setup();b.enemies[1].spawnAt=2;const launched=launchSpell(b,80,'#9bbe72','bog'),before=structuredClone(launched);const fine=advance(launched,4),coarse=advance(launched,4,.1);assert.deepEqual(launched,before);assert.deepEqual(fine.enemies.map(e=>e.hp),coarse.enemies.map(e=>e.hp));assert.equal(fine.enemies[1].hp,988.5);assert.equal(bogSlow(fine,fine.enemies[1],4),.38);
});
test('bottles preserve Fury; damage relics snapshot per cast and do not add burn',()=>{
 let b=setup();b.midnightStone=true;b.damageBonus=1.15;b.furyReady=true;b.lotus=true;b.lotusReady=true;b.colorful=true;b.lastElement='Fire';b.potions.spellBottle=1;b.bottledSpells=[{spellId:'bog',quality:60,inkUsed:55}];b=advance(drinkPotion(b,'spellBottle'),.66);assert.equal(b.furyReady,true);assert.ok(b.bog);const p=b.bog!.portions[0];assert.equal(p.midnight,.2);assert.equal(p.multiplier,1.25*1.15);b=advance(b,1.5);assert.ok(b.enemies.every(e=>e.hp<997.7&&e.burn===null));
});
test('bog is available to merchants and spell rewards, costs uncommon price, and upgrades once',()=>{
 const known=PLAYER_SPELLS.filter(s=>s.id!=='bog').map(s=>s.id),r={...newRun(),screen:'map' as const,node:2,spells:known};assert.ok(enterNode(r,()=>0).stock.some(s=>s.kind==='randomSpell'&&s.price===100)&&rollSpellOffers(r,()=>0).includes('bog'));const b=setup();b.phase='victory';assert.deepEqual(finishBattle({...r,screen:'battle',combats:4},b,()=>0).reward!.offers,['bog']);const c={...r,screen:'camp' as const,spells:[...known,'bog' as const]};const upgraded=camp(c,'bog');assert.equal(upgraded.upgrades.bog,1);assert.equal(camp({...upgraded,campUsed:false},'bog').campUsed,false);assert.equal(spellUpgradePreview('bog')?.bog,true);
});

