import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTACT_X,drinkPotion,hitWithSpell,launchSpell,newBattle,spellCastBlockReason,spellDamage,spellKnockback,stepBattle,type Battle} from '../src/battle.ts';
import {constellationJustBurst,soundSamples,spellCastSound} from '../src/sound.ts';
import {CONSTELLATION_FLIGHT_SECONDS,constellationBonus,constellationHatFrame,constellationNoticeOpacity} from '../src/constellation.ts';
import {gradeDrawnCast,PLAYER_SPELLS,recognize,scoreDrawingAgainst,shape,SPELL_VARIATIONS} from '../src/magic.ts';
import {practiceLesson} from '../src/practiceLessons.ts';
import {spellUpgradePreview} from '../src/spellbook.ts';

function advance(battle:Battle,seconds:number){
 for(let i=0;i<Math.round(seconds*100);i++)battle=stepBattle(battle,.01);
 return battle;
}

function summon(battle:Battle,quality=80){
 return launchSpell(battle,quality,'#ad8bda','constellation');
}

test('Wish is a Legendary Ancient spell whose two-stroke plus lesson scores 100%',()=>{
 const spell=PLAYER_SPELLS.find(spell=>spell.id==='constellation')!;
 const lesson=practiceLesson(spell.id)!;
 assert.equal(spell.name,'Wish');
 assert.equal(spell.element,'Ancient');
 assert.equal(spell.rarity,'Legendary');
 assert.equal(spell.path,'M50 10 L50 90 M10 50 L90 50');
 assert.deepEqual(spell.strokes,[
  [{x:50,y:10},{x:50,y:90}],
  [{x:10,y:50},{x:90,y:50}],
 ]);
 assert.deepEqual(lesson.paths,spell.strokes);
 const drawing=lesson.paths.map(path=>path.map(({x,y})=>({x:2*x+17,y:2*y-9})));
 for(const strokes of [drawing,drawing.toReversed().map(stroke=>stroke.toReversed())]){
  const result=recognize(strokes);
  assert.equal(result.spell,spell);
  assert.equal(result.quality,100);
 }
});

test('Wish retains standard line recognition, gains Category C grading and has no old shape or Difficult Spell Forgiveness bonus',()=>{
 const spell=PLAYER_SPELLS.find(spell=>spell.id==='constellation')!;
 const cursiveL=[shape([46,10],[[47,29,50,56,43,74],[39,84,30,90,23,86],[16,82,17,71,25,72],[32,71,40,77,49,82],[62,90,76,91,84,82]])];
 const omega=[[{x:12,y:90},...shape([36.5,90],[[22,78,15.6,63,15.6,49.6],[15.6,27,29.5,10,50,10],[70.5,10,84.4,27,84.4,49.6],[84.4,63,78,78,63.5,90]]),{x:88,y:90}]];
 assert.equal(SPELL_VARIATIONS.constellation,undefined);
 const invertedT=[spell.strokes[0],[{x:10,y:90},{x:90,y:90}]];
 for(const old of [cursiveL,omega,invertedT])assert.equal(recognize(old,['constellation']).spell,null);
 const narrow=spell.strokes.map(stroke=>stroke.map(({x,y})=>({x:x*.9,y})));
 const result=recognize(narrow);
 assert.equal(result.spell,spell);
 assert.ok(result.quality<95);
 assert.equal(result.candidates[0].quality,scoreDrawingAgainst(narrow,spell.strokes));
 assert.ok(result.quality>result.candidates[0].quality);
 assert.strictEqual(gradeDrawnCast(result,{difficultSpells:true}),result);
 assert.ok(gradeDrawnCast(result,{allSpells:true}).quality>result.quality);
});

test('Wish scales between the selected anchors and Wish+ adds fixed points',()=>{
 for(const [quality,armor,damage,knockback] of [[45,3,5,5],[49,3,5,5],[50,5,8,7],[59,5,8,7],[60,6,11,9],[65,7,13,10],[70,8,15,11],[75,10,19,13],[80,11,22,15],[85,13,25,18],[90,15,28,20],[95,18,31,22],[100,20,34,24]]){
  assert.deepEqual(constellationBonus(quality),{armor,damage,knockback});
  assert.deepEqual(constellationBonus(quality,1),{armor:armor+3,damage:damage+5,knockback:knockback+3});
 }
 assert.deepEqual(constellationBonus(44,1),{armor:0,damage:0,knockback:0});
 assert.equal(spellUpgradePreview('constellation')?.nextName,'Wish+');
 assert.deepEqual(spellUpgradePreview('constellation')?.constellation,{
  current:{armor:6,damage:11,knockback:9},next:{armor:9,damage:16,knockback:12},
 });
});

test('the boost notice fades with the hat and disappears when the hat reaches 20%',()=>{
 for(const age of [0,.85,1.35,2,3.99,4,5]){
  const popup=constellationNoticeOpacity(CONSTELLATION_FLIGHT_SECONDS+age);
  const hat=constellationHatFrame(age).opacity;
  assert.ok(Math.abs(hat-(.2+.8*popup))<1e-12);
 }
 assert.ok(constellationNoticeOpacity(CONSTELLATION_FLIGHT_SECONDS+3.99)>0);
 assert.equal(constellationNoticeOpacity(CONSTELLATION_FLIGHT_SECONDS+4),0);
});
test('Wish pops on the firework burst, Alchemize uses its original cast sound, and Snowman uses its water cast sound',()=>{
 const battle=summon(newBattle('active'),80);
 const justBefore={...battle,time:CONSTELLATION_FLIGHT_SECONDS-.01};
 const burst={...battle,time:CONSTELLATION_FLIGHT_SECONDS};
 assert.equal(constellationJustBurst(battle,justBefore),false);
 assert.equal(constellationJustBurst(justBefore,burst),true);
 assert.equal(constellationJustBurst(burst,{...burst,time:2}),false);
 assert.equal(spellCastSound({id:'alchemize',element:'Ancient'}),'ancient');
 assert.equal(spellCastSound({id:'snowman',element:'Water'}),'water');
 for(const cue of ['confettiPop'] as const){
  assert.ok(soundSamples(cue).some(sample=>Math.abs(sample)>.1));
 }
});

test('the hat assembles, dims to 20% at four seconds and remains there',()=>{
 assert.deepEqual(constellationHatFrame(0),{assembly:0,opacity:1});
 assert.equal(constellationHatFrame(.425).assembly,.5);
 assert.deepEqual(constellationHatFrame(.85),{assembly:1,opacity:1});
 assert.ok(constellationHatFrame(2).opacity>constellationHatFrame(3).opacity);
 for(const age of [4,16,16.6,32,90]){
  assert.deepEqual(constellationHatFrame(age),{assembly:1,opacity:.2});
 }
});

test('drawn Wish applies additive buffs once even when no enemy is present',()=>{
 const field=newBattle('active');field.enemies[0].spawnAt=10;
 field.damageBonus=1.2;field.pushBonus=1.15;field.playerHP=62;
 field.lotus=true;field.lotusReady=true;
 assert.equal(summon(field,44).constellation,null);
 const cast=summon(field);
 assert.equal(cast.playerHP,62);
 assert.equal(cast.constellation?.armor,11);
 assert.equal(cast.damageBonus,1.42);
 assert.ok(Math.abs(cast.pushBonus-1.3)<1e-9);
 assert.equal(cast.lotusReady,true);
 assert.equal(cast.casts,1);
 assert.equal(cast.projectile,null);
 assert.equal(spellCastBlockReason(cast,'constellation'),'Wish has already been used this battle');
 assert.strictEqual(summon(cast,100),cast);
 const ongoing=advance(cast,15);
 assert.equal(ongoing.constellation?.armor,11);
 assert.equal(ongoing.damageBonus,1.42);
});

test('armor absorbs contact first, damage spills into health, and buffs survive empty armor',()=>{
 const field=newBattle('active');field.approachAt=0;field.playerHP=70;
 const cast=summon(field,45);
 Object.assign(cast.enemies[0],{x:CONTACT_X,attackAt:0,clock:1});
 const hit=stepBattle(cast,.01);
 assert.equal(hit.playerHP,66);
 assert.equal(hit.constellation?.armor,0);
 assert.equal(hit.damageBonus,1.05);
 assert.strictEqual(summon(hit),hit);
 const guard=summon(field,90);
 Object.assign(guard.enemies[0],{x:CONTACT_X,attackAt:0,clock:1});
 const shielded=stepBattle(guard,.01);
 assert.equal(shielded.playerHP,70);
 assert.equal(shielded.constellation?.armor,8);
 const baseEnemy={element:'Neutral' as const};
 assert.equal(spellDamage(baseEnemy,80,'constellation'),0);
 assert.equal(spellKnockback(80,'constellation'),0);
 Object.assign(shielded.enemies[0],{element:'Neutral'});
 const spell=hitWithSpell(shielded,80,'water');
 assert.ok(Math.abs(shielded.enemies[0].hp-spell.enemies[0].hp-spellDamage(baseEnemy,80,'water',1.28,0,shielded.time))<1e-8);
});

test('a Wish bottle reserves the cast and a spent cast blocks subsequent bottles',()=>{
 const field=newBattle('active');field.upgrades.constellation=1;
 field.potions.spellBottle=2;
 field.bottledSpells=[{spellId:'constellation',quality:80},{spellId:'constellation',quality:100}];
 const flight=drinkPotion(field,'spellBottle');
 assert.equal(flight.constellation,null);
 assert.equal(spellCastBlockReason(flight,'constellation'),'Wish is already being cast');
 assert.strictEqual(summon(flight),flight);
 assert.strictEqual(drinkPotion(flight,'spellBottle'),flight);
 const cast=advance(flight,.66);
 assert.equal(cast.casts,1);
 assert.equal(cast.constellation?.armor,14);
 assert.equal(cast.damageBonus,1.27);
 assert.equal(cast.pushBonus,1.18);
 assert.strictEqual(drinkPotion(cast,'spellBottle'),cast);
 assert.equal(cast.potions.spellBottle,1);
 assert.equal(newBattle('active').constellation,null);
});
