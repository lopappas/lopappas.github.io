import {amuletDamageMultiplier,bogTickDamage,firestormTickDamage,guardianCastDamageBonus,releaseMultiplier,shroomyTickDamage,spellDamage,spellTarget,toxicTwigCastPreview,type Battle} from './battle.ts';
import {constellationBonus} from './constellation.ts';
import {isGuardianSpell} from './guardian.ts';
import {grade,SPELLS} from './magic.ts';

/** UI-only feedback, never a player drawing or a cast-stat update. */
export function ghostHandResult(before:Battle,after:Battle){
 const ghost=after.ghostHand;
 if(!ghost?.cast||!before.ghostHand||before.ghostHand.cast)return null;
 const {spellId:id,quality}=ghost,spell=SPELLS.find(s=>s.id===id)!;
 const selected=id==='sneakyVine'
  ? before.enemies.find(enemy=>enemy.id===ghost.targetId)??after.enemies.find(enemy=>enemy.id===ghost.targetId)
  : spellTarget(before,id);
 const target=selected??{element:'Neutral' as const};
 const upgrade=before.upgrades[id]??0,multiplier=releaseMultiplier(before,id,'ghost');
 const bonus=before.damageBonus*amuletDamageMultiplier(quality,id,before.amulets);
 let power:number;
 if(id==='toxicTwig')power=toxicTwigCastPreview(before,quality,0,'ghost');
 else if(id==='constellation')power=constellationBonus(quality,upgrade).armor;
 else if(id==='bog')power=bogTickDamage(target,quality,upgrade,before.damageBonus,multiplier,0,before.time,before.amulets.twilight);
 else if(id==='firestorm')power=firestormTickDamage(target,quality,bonus,upgrade,multiplier,before.time);
 else if(isGuardianSpell(id)){
  const boost=guardianCastDamageBonus(before,id,quality,0,'ghost');
  power=id==='shroomy'?shroomyTickDamage(target,quality,boost,upgrade,before.time):spellDamage(target,quality,id,boost,upgrade,before.time);
 }else power=spellDamage(target,quality,id,bonus,upgrade,before.time)*multiplier;
 return {assisted:true,name:spell.name,quality,rawQuality:quality,goldGain:0,power:Number(power.toFixed(2)),success:true,detail:`${grade(quality)} · ${spell.element} magic`,color:spell.color};
}
