import {SPELLS,damageUpgradeBonus,isUpgradableSpell,roundKnockback,type Element,type SpellId} from './magic.ts';
import {bogEffect} from './bog.ts';
import {firestormBaseDamage,firestormDuration} from './firestorm.ts';
import {magmaSize} from './eruption.ts';
import {constellationBonus} from './constellation.ts';
import {MIN_CAST_QUALITY} from './quality.ts';
import {guardianAttackInterval,guardianAttackRange,guardianBoostMultiplier,guardianKnockback,guardianStats,isGuardianSpell,shroomySporeSlow,shroomyMaxStacks,scorchyBlastRadius} from './guardian.ts';
import {thistleStats,thistleSlow,PUDDLE_GUARD_UPGRADE_KNOCKBACK} from './nearSpells.ts';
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
 const shotInterval=spellId==='scorchy'||spellId==='shroomy'?{current:guardianAttackInterval(spellId,level),next:guardianAttackInterval(spellId,level+1)}:null;
 const sporeSlow=spellId==='shroomy'?{current:shroomySporeSlow(level)*100,next:shroomySporeSlow(level+1)*100}:null;
 const sporeStacks=spellId==='shroomy'?{current:shroomyMaxStacks(level),next:shroomyMaxStacks(level+1)}:null;
 const damageBonusPercent=Math.round(damageUpgradeBonus(spellId)*1000)/10;
 const previewDamageBonus=isGuardianSpell(spellId)?guardianBoostMultiplier(damageBonus):damageBonus;
 const previewDamage=(upgrade:number)=>spellId==='toxicTwig'?toxicTwigTotalDamage({element:'Neutral'},60,previewDamageBonus,upgrade)
  :spellId==='shroomy'?shroomyTickDamage({element:'Neutral'},60,previewDamageBonus,upgrade)
  :spellDamage({element:'Neutral'},60,spellId,previewDamageBonus,upgrade);
 const constellation=spellId==='constellation'?{current:constellationBonus(60,level),next:constellationBonus(60,level+1)}:null;
 const thornSlow=spellId==='thistleBush'?{current:thistleSlow(level)*100,next:thistleSlow(level+1)*100}:null;
 const magma=spellId==='eruption'?{current:magmaSize(80,level),next:magmaSize(80,level+1)}:null;
 return{constellation,sporeSlow,sporeStacks,thornSlow,magma,blastRadius,guardianHealth,guardianRange,guardianKnockback:guardianPush,shotInterval,alchemy:spellId==='alchemize',leaf:spellId==='leaf',currentThreshold:thistleStats(60,level).budget,nextThreshold:thistleStats(60,level+1).budget,knockback,currentKnockback:spellKnockback(60,spellId,1,'Neutral',false,null,0,level),nextKnockback:spellKnockback(60,spellId,1,'Neutral',false,null,0,level+1),thistle:spellId==='thistleBush',bog:spellId==='bog',firestorm:spellId==='firestorm',currentTick:spellId==='bog'?bogEffect(60,level).damage:firestormBaseDamage(level),nextTick:spellId==='bog'?bogEffect(60,level+1).damage:firestormBaseDamage(level+1),rainDuration:spellId==='firestorm'?{current:firestormDuration(60,level),next:firestormDuration(60,level+1)}:spellId==='bog'?{current:bogEffect(60,level).duration,next:bogEffect(60,level+1).duration}:null,duration,currentName:spellName(spellId,level),nextName:spellName(spellId,level+1),currentBonus:level*(knockback?PUDDLE_GUARD_UPGRADE_KNOCKBACK*100:duration?12:damageBonusPercent),nextBonus:(level+1)*(knockback?PUDDLE_GUARD_UPGRADE_KNOCKBACK*100:duration?12:damageBonusPercent),currentDamage:previewDamage(level),nextDamage:previewDamage(level+1)};
}

// Keep the concise upgrade copy independent of the optional numerical details.
export function spellUpgradeLines(id:SpellId,preview:NonNullable<ReturnType<typeof spellUpgradePreview>>,expanded=false){
 const lines:string[]=[];
 const p=preview;
 const conciseSummary:Partial<Record<SpellId,string>>={
  snowman:'Increases Snowman health, damage, range, and knockback',
  scorchy:'Increases Scorchy health, damage, range, and fire rate',
  shroomy:'Shroomy fires spores faster, farther, and stacks up to 3 times',
  eruption:'Increases eruption damage. Increases magma damage, duration, slowness, and size.',
  bog:'Increase slowness, damage, and duration',
  thistleBush:'Increase Thistle Bush damage, slowness, and longevity',
  constellation:'Increase spell damage boost, armor boost, and knockback boost',
  carve:'Increase damage and stun duration',
 };
 const summary=conciseSummary[id];
 if(summary){
  lines.push(summary);
  if(!expanded)return lines;
 }
 if(p.constellation){
  lines.push(`Steady (60%) armor ${p.constellation.current.armor} → ${p.constellation.next.armor}`,
   `Spell damage +${p.constellation.current.damage}% → +${p.constellation.next.damage}%`,
   `Knockback +${p.constellation.current.knockback}% → +${p.constellation.next.knockback}%`);
 }else if(p.alchemy)lines.push('Roll 2 potions instead of 1.');
 else if(p.knockback)lines.push(`Knockback bonus: +${p.currentBonus}% → +${p.nextBonus}%`);
 else if(p.thistle)lines.push(`Thorn damage every 0.5 seconds: ${p.currentDamage} → ${p.nextDamage}`);
 else if(p.bog)lines.push(`Swamp damage: ${p.currentTick} → ${p.nextTick} every 0.5 seconds`);
 else if(p.duration)lines.push(`Duration bonus: +${p.currentBonus}% → +${p.nextBonus}%`);
 else if(id!=='shroomy')lines.push(`Damage bonus: +${p.currentBonus}% → +${p.nextBonus}%`);
 if(p.firestorm){
  lines.push('Increased duration');
  if(expanded)lines.push(`Damage every 0.5 seconds: ${p.currentTick} → ${p.nextTick}`);
 }else if(p.rainDuration)lines.push(`Steady (60%) duration: ${p.rainDuration.current} → ${p.rainDuration.next} seconds`);
 if(p.bog)lines.push(`Steady (60%) slow: ${Math.round(bogEffect(60).slow*100)}% → ${Math.round(bogEffect(60,1).slow*100)}%`);
 if(id==='carve')lines.push('Stun duration: 1.5–3s → 2–3.5s (+0.5s)');
 if(p.sporeStacks)lines.push(`Maximum stacks per enemy: ${p.sporeStacks.current} → ${p.sporeStacks.next}`);
 if(p.sporeSlow)lines.push(`Slow per spore stack: ${p.sporeSlow.current}% (unchanged)`);
 if(p.guardianHealth)lines.push(`Steady (60%) health: ${p.guardianHealth.current} → ${p.guardianHealth.next} HP`);
 if(p.guardianRange)lines.push(`Attack range ${p.guardianRange.current} → ${p.guardianRange.next} units`);
 if(p.guardianKnockback)lines.push(`Base knockback ${p.guardianKnockback.current} → ${p.guardianKnockback.next} units`);
 if(p.magma)lines.push(`Magma damage per tick ${p.magma.current.damage} → ${p.magma.next.damage}`,`Duration at 80% quality ${p.magma.current.duration} → ${p.magma.next.duration} seconds`,`Slow ${p.magma.current.slow*100}% → ${p.magma.next.slow*100}%`,`Magma size +${Math.round((p.magma.next.radiusX/p.magma.current.radiusX-1)*100)}%`);
 if(p.blastRadius)lines.push(`Explosion radius ${p.blastRadius.current} → ${p.blastRadius.next} units`,'Explosion stun 1 → 1.2 seconds');
 if(p.shotInterval)lines.push(`Time between shots ${p.shotInterval.current.toFixed(2)} → ${p.shotInterval.next.toFixed(2)} seconds`);
 if(p.leaf)lines.push('Increased slowing strength');
 if(p.thornSlow)lines.push(`Slow: ${p.thornSlow.current}% → ${p.thornSlow.next}%`);
 if(p.thistle)lines.push(`Damage threshold: ${p.currentThreshold} → ${p.nextThreshold} (+15%)`);
 if(expanded&&!p.constellation&&!p.alchemy&&!p.duration&&!p.firestorm&&!p.bog&&!p.thistle&&!p.knockback)
  lines.push(`Steady (60%) ${id==='snowman'?'damage per snowball':id==='shroomy'?'damage per stack per second':id==='toxicTwig'?'total poison damage':id==='carve'?'damage per enemy':'damage'}: ${p.currentDamage} → ${p.nextDamage}`);
 return lines;
}
