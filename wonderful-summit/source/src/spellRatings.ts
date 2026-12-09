import {castHoldMs,type SpellId} from './magic.ts';
import {SPELL_COOLDOWNS,brambleEffect,chronosEffect} from './battle.ts';
import {bogEffect} from './bog.ts';
import {magmaSize} from './eruption.ts';
import {thistleSlow} from './nearSpells.ts';
import {shroomySporeSlow,shroomyMaxStacks} from './guardian.ts';
import {carveStats} from './carve.ts';

export type Intensity=0|1|2|3|4|5;
type RatedSpell={damage:Intensity;knockback:Intensity;upgradedDamage?:Intensity;upgradedKnockback?:Intensity;effects:(level:number)=>string};
const none=()=> 'None';
const percent=(n:number)=>Math.round(n*100);
const seconds=(n:number)=>Number(n.toFixed(2));
/**
 * Editable qualitative ratings, independent of the combat engine.
 * Reference: 80% cast against a neutral, unarmored enemy. Damage considers
 * typical total damage to one target, including sustained effects; guardians,
 * traps and random rain use practical estimates, not unlimited lifetime totals.
 * Five filled levels: damage 1–10 / 11–30 / 31–50 / 51–90 / >90.
 * Knockback compares a single hit: 1–20 / 21–49 / 50–89 / 90–139 / 140+ units.
 * Zero means the spell does not directly deal that statistic. Effects text is
 * reserved for secondary status effects, summons, armor, buffs or resources.
 */
export const SPELL_INTENSITIES:Record<SpellId,RatedSpell>={
 water:{damage:3,knockback:3,effects:none},
 fire:{damage:3,knockback:3,effects:none},
 nature:{damage:3,knockback:3,effects:none},
 wave:{damage:3,knockback:4,effects:none},
 bolt:{damage:4,knockback:2,upgradedDamage:4,effects:()=> 'Deals 25% of direct damage as burn over 3 seconds.'},
 leaf:{damage:3,knockback:3,upgradedDamage:3,effects:level=>{const min=brambleEffect(45,level),max=brambleEffect(100,level);return `Slows enemies by ${percent(min.amount)}–${percent(max.amount)}% for ${seconds(min.duration)}–${seconds(max.duration)} seconds.`;}},
 chronos:{damage:0,knockback:0,effects:level=>`Freezes enemy movement and actions for ${seconds(chronosEffect(45,level).duration)}–${seconds(chronosEffect(100,level).duration)} seconds, depending on quality.`},
 ender:{damage:5,knockback:0,effects:none},
 eruption:{damage:5,knockback:1,effects:level=>`Stuns enemies for 0.6–1.15 seconds. Magma slows enemies by ${percent(magmaSize(80,level).slow)}%.`},
 firestorm:{damage:5,knockback:0,upgradedDamage:5,effects:none},
 tidalcrest:{damage:3,knockback:4,upgradedDamage:4,effects:none},
 bog:{damage:4,knockback:0,upgradedDamage:5,effects:level=>`Slows enemies by ${percent(bogEffect(45,level).slow)}–${percent(bogEffect(100,level).slow)}% while they are in the swamp.`},
 flameBlade:{damage:5,knockback:2,effects:none},
 puddleGuard:{damage:1,knockback:5,effects:none},
 thistleBush:{damage:3,knockback:0,effects:level=>`Slows enemies in the thicket by ${percent(thistleSlow(level))}% until it is worn out.`},
 toxicTwig:{damage:4,knockback:0,effects:()=> 'Applies a 15-second curse. Its damage increases every 1.5 seconds and ignores elemental matchups and wooden shields.'},
 sneakyVine:{damage:4,knockback:5,effects:none},
 alchemize:{damage:0,knockback:0,effects:level=>`Creates ${level>=1?'two random potions':'a random potion'} once per battle, space permitting. Higher quality improves rare-potion odds.`},
 torrent:{damage:4,knockback:4,effects:none},
 snowman:{damage:2,knockback:1,effects:()=> 'Summons a sturdy guardian that intercepts enemy attacks and protects Filadora.'},
 scorchy:{damage:4,knockback:1,effects:level=> `Summons a guardian that intercepts enemies. On defeat, its explosion stuns nearby enemies for ${level>=1?'1.2 seconds':'1 second'}.`},
 shroomy:{damage:3,knockback:0,effects:level=>`Summons a ranged guardian that inflicts 10-second spores, stacking up to ${shroomyMaxStacks(level)} times. Each stack slows by ${percent(shroomySporeSlow(level))}%; each impact briefly stuns. Spore damage ignores elemental matchups and wooden shields.`},
 constellation:{damage:0,knockback:0,effects:()=> 'Grants armor and bonus spell damage and knockback for the remainder of combat. Armor absorbs damage before health.'},
 carve:{damage:5,knockback:0,effects:level=>`Stuns every present enemy for ${carveStats(45,level).stun}–${carveStats(100,level).stun} seconds.`},
};

export function spellDetails(id:SpellId,level=0){
 const stats=SPELL_INTENSITIES[id],upgrade=level>=1;
 const cooldown=SPELL_COOLDOWNS[id]??0,once=id==='alchemize'||id==='constellation';
 // Higher cooldown ratings mean better availability, not longer waits.
 const cooldownRating:Intensity=once?0:cooldown===0?5:cooldown<=10?4:cooldown<=12?3:cooldown<=15?2:1;
 const hold=castHoldMs(id);
 const castSpeed:Intensity=hold<=450?5:hold<=650?4:hold<=850?3:hold<=1050?2:1;
 return {
  cooldown:cooldownRating,cooldownText:once?'Once / battle':cooldown===0?'None':`${cooldown}s`,
  damage:upgrade?stats.upgradedDamage??stats.damage:stats.damage,
  knockback:upgrade?stats.upgradedKnockback??stats.knockback:stats.knockback,
  castSpeed,castText:`${seconds(hold/1000)}s`,
  effects:stats.effects(upgrade?1:0),
 };
}
