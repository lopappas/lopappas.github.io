import {SPELLS,damageUpgradeBonus,isUpgradableSpell,roundKnockback,type Element,type SpellId} from './magic.ts';
import {bogEffect} from './bog.ts';
import {firestormBaseDamage,firestormDuration} from './firestorm.ts';
import {magmaSize} from './eruption.ts';
import {constellationBonus} from './constellation.ts';
import {MIN_CAST_QUALITY} from './quality.ts';
import {guardianAttackInterval,guardianAttackRange,guardianBoostMultiplier,guardianKnockback,guardianStats,isGuardianSpell,shroomySporeSlow,scorchyBlastRadius} from './guardian.ts';
import {thistleStats,thistleSlow} from './nearSpells.ts';
import {toxicTwigTotalDamage,shroomyTickDamage,spellDamage,spellKnockback} from './battle.ts';

const ELEMENT_ORDER:Element[]=['Water','Fire','Nature','Ancient'];
const BEGINNERS=new Set<SpellId>(['water','fire','nature']);
export function spellbookColumns(known:SpellId[]){
 return ELEMENT_ORDER.filter(element=>element!=='Ancient'||SPELLS.some(s=>s.element==='Ancient'&&known.includes(s.id))).map(element=>({element,color:SPELLS.find(s=>s.element===element)!.color,spells:SPELLS.filter(s=>s.element===element&&known.includes(s.id)).sort((a,b)=>Number(!BEGINNERS.has(a.id))-Number(!BEGINNERS.has(b.id)))}));
}
export function spellName(spellId:SpellId,level=0){return SPELLS.find(s=>s.id===spellId)!.name+'+'.repeat(isUpgradableSpell(spellId)?Math.max(0,Math.min(1,level)):0);}
export function spellUpgradePreview(spellId:SpellId,level=0,damageBonus=1){
 if(level>=1||!isUpgradableSpell(spellId))return null;
 const duration=spellId==='chronos';
 const knockback=spellId==='puddleGuard';
 const guardianHealth=isGuardianSpell(spellId)&&spellId!=='shroomy'?{current:guardianStats(spellId,60,level).hp,next:guardianStats(spellId,60,level+1).hp}:null;
 const guardianRange=isGuardianSpell(spellId)?{current:guardianAttackRange(spellId,level),next:guardianAttackRange(spellId,level+1)}:null;
 const guardianPush=spellId==='snowman'?{
  current:[roundKnockback(guardianKnockback(spellId,MIN_CAST_QUALITY,level)),roundKnockback(guardianKnockback(spellId,100,level))].join('–'),
  next:[roundKnockback(guardianKnockback(spellId,MIN_CAST_QUALITY,level+1)),roundKnockback(guardianKnockback(spellId,100,level+1))].join('–'),
 }:null;
 const blastRadius=spellId==='scorchy'?{current:scorchyBlastRadius(level),next:scorchyBlastRadius(level+1)}:null;
 const shotInterval=spellId==='scorchy'?{current:guardianAttackInterval(spellId,level),next:guardianAttackInterval(spellId,level+1)}:null;
 const sporeSlow=spellId==='shroomy'?{current:shroomySporeSlow(level)*100,next:shroomySporeSlow(level+1)*100}:null;
 const damageBonusPercent=Math.round(damageUpgradeBonus(spellId)*1000)/10;
 const previewDamageBonus=isGuardianSpell(spellId)?guardianBoostMultiplier(damageBonus):damageBonus;
 const previewDamage=(upgrade:number)=>spellId==='toxicTwig'?toxicTwigTotalDamage({element:'Neutral'},60,previewDamageBonus,upgrade)
  :spellId==='shroomy'?shroomyTickDamage({element:'Neutral'},60,previewDamageBonus,upgrade)
  :spellDamage({element:'Neutral'},60,spellId,previewDamageBonus,upgrade);
 const constellation=spellId==='constellation'?{current:constellationBonus(60,level),next:constellationBonus(60,level+1)}:null;
 const thornSlow=spellId==='thistleBush'?{current:thistleSlow(level)*100,next:thistleSlow(level+1)*100}:null;
 const magma=spellId==='eruption'?{current:magmaSize(80,level),next:magmaSize(80,level+1)}:null;
 return{constellation,sporeSlow,thornSlow,magma,blastRadius,guardianHealth,guardianRange,guardianKnockback:guardianPush,shotInterval,alchemy:spellId==='alchemize',leaf:spellId==='leaf',currentThreshold:thistleStats(60,level).budget,nextThreshold:thistleStats(60,level+1).budget,knockback,currentKnockback:spellKnockback(60,spellId,1,'Neutral',false,null,0,level),nextKnockback:spellKnockback(60,spellId,1,'Neutral',false,null,0,level+1),thistle:spellId==='thistleBush',bog:spellId==='bog',firestorm:spellId==='firestorm',currentTick:spellId==='bog'?bogEffect(60,level).damage:firestormBaseDamage(level),nextTick:spellId==='bog'?bogEffect(60,level+1).damage:firestormBaseDamage(level+1),rainDuration:spellId==='firestorm'?{current:firestormDuration(60,level),next:firestormDuration(60,level+1)}:spellId==='bog'?{current:bogEffect(60,level).duration,next:bogEffect(60,level+1).duration}:null,duration,currentName:spellName(spellId,level),nextName:spellName(spellId,level+1),currentBonus:level*(knockback?20:duration?12:damageBonusPercent),nextBonus:(level+1)*(knockback?20:duration?12:damageBonusPercent),currentDamage:previewDamage(level),nextDamage:previewDamage(level+1)};
}
