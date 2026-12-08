import {castHoldMs,type SpellId} from './magic.ts';
import {SPELL_COOLDOWNS,brambleEffect,chronosEffect} from './battle.ts';
import {bogEffect} from './bog.ts';
import {magmaSize} from './eruption.ts';
import {thistleSlow} from './nearSpells.ts';
import {guardianAttackInterval,shroomySporeSlow} from './guardian.ts';
import {carveStats} from './carve.ts';

export type Intensity=0|1|2|3|4;
type RatedSpell={damage:Intensity;knockback:Intensity;upgradedDamage?:Intensity;upgradedKnockback?:Intensity;effects:(level:number)=>string};
const none=()=> 'None';
const percent=(n:number)=>Math.round(n*100);
const seconds=(n:number)=>Number(n.toFixed(2));
/**
 * Editable qualitative ratings, independent of the combat engine.
 * Reference: 80% cast against a neutral, unarmored enemy. Damage considers
 * typical total damage to one target, including sustained effects; guardians,
 * traps and random rain use practical estimates, not unlimited lifetime totals.
 * Knockback compares the displacement of a single hit.
 */
export const SPELL_INTENSITIES:Record<SpellId,RatedSpell>={
 water:{damage:2,knockback:2,effects:none},
 fire:{damage:2,knockback:2,effects:none},
 nature:{damage:2,knockback:2,effects:none},
 wave:{damage:2,upgradedDamage:3,knockback:3,effects:none},
 bolt:{damage:4,knockback:2,effects:()=> 'Burns the target for 3 seconds.'},
 leaf:{damage:2,knockback:2,effects:level=>{const min=brambleEffect(45,level),max=brambleEffect(100,level);return `Slows enemies by ${percent(min.amount)}–${percent(max.amount)}% for ${seconds(min.duration)}–${seconds(max.duration)} seconds.`;}},
 chronos:{damage:0,knockback:0,effects:level=>`Freezes enemy movement and actions for ${seconds(chronosEffect(45,level).duration)}–${seconds(chronosEffect(100,level).duration)} seconds, depending on quality.`},
 ender:{damage:4,knockback:0,effects:none},
 eruption:{damage:3,upgradedDamage:4,knockback:1,effects:level=>`Stuns the nearest enemy for 0.6–1.15 seconds and creates magma that deals ${magmaSize(80,level).damage} damage every 0.5s and slows enemies by ${percent(magmaSize(80,level).slow)}%.`},
 firestorm:{damage:4,knockback:0,effects:()=> 'Rain damages all enemies in the field every 0.5 seconds. Recasting extends its duration.'},
 tidalcrest:{damage:3,knockback:3,effects:()=> 'A wave sweeps across the battlefield, hitting all enemies in its path.'},
 bog:{damage:4,knockback:0,effects:level=>`Creates a damaging swamp that slows enemies by ${percent(bogEffect(45,level).slow)}–${percent(bogEffect(100,level).slow)}%. Recasting extends its duration.`},
 flameBlade:{damage:3,upgradedDamage:4,knockback:1,effects:()=> 'Hits all enemies within melee range.'},
 puddleGuard:{damage:1,knockback:4,effects:()=> 'Places a trap that launches back the first enemy to step on it.'},
 thistleBush:{damage:3,knockback:0,effects:level=>`Places a thicket that deals damage every 0.5 seconds and slows enemies by ${percent(thistleSlow(level))}% until its damage capacity is exhausted.`},
 toxicTwig:{damage:4,knockback:0,effects:()=> 'Curses the highest-HP uncursed enemy. Damage increases every 1.5 seconds for 15 seconds, ignoring elemental matchups and wooden shields.'},
 sneakyVine:{damage:3,upgradedDamage:4,knockback:4,effects:()=> 'Targets the farthest enemy and drags it backwards.'},
 alchemize:{damage:0,knockback:0,effects:level=>`Creates ${level>=1?'two random potions':'a random potion'} once per battle, space permitting. Higher quality improves rare-potion odds.`},
 torrent:{damage:3,knockback:1,effects:()=> 'Rains damaging water orbs over the battlefield, including periodic targeted orbs.'},
 snowman:{damage:3,knockback:1,effects:()=> 'Summons a sturdy guardian that intercepts enemies and throws snowballs every 2 seconds.'},
 scorchy:{damage:3,knockback:1,effects:level=>`Summons a guardian that fires every ${guardianAttackInterval('scorchy',level)} seconds. On defeat, it rolls away and explodes, damaging and stunning nearby enemies for 1 second.`},
 shroomy:{damage:3,knockback:0,effects:level=>`Summons a ranged guardian that inflicts 10-second spores, stacking up to twice. Each stack slows by ${percent(shroomySporeSlow(level))}%; each impact briefly stuns. Spore damage ignores elemental matchups.`},
 constellation:{damage:0,knockback:0,effects:()=> 'Grants armor and bonus spell damage and knockback for the remainder of combat. Armor absorbs damage before health.'},
 carve:{damage:4,knockback:0,effects:level=>`Instantly damages and stuns every present enemy for ${carveStats(45,level).stun}–${carveStats(100,level).stun} seconds.`},
};

export function spellDetails(id:SpellId,level=0){
 const stats=SPELL_INTENSITIES[id],upgrade=level>=1;
 const cooldown=SPELL_COOLDOWNS[id]??0,once=id==='alchemize'||id==='constellation';
 const cooldownRating:Intensity=once?4:cooldown===0?0:cooldown<=10?1:cooldown<=12?2:cooldown<=15?3:4;
 const hold=castHoldMs(id);
 const castSpeed:Intensity=hold<=450?4:hold<=650?3:hold<=850?2:hold<=1050?1:0;
 return {
  cooldown:cooldownRating,cooldownText:once?'Once / battle':cooldown===0?'None':`${cooldown}s`,
  damage:upgrade?stats.upgradedDamage??stats.damage:stats.damage,
  knockback:upgrade?stats.upgradedKnockback??stats.knockback:stats.knockback,
  castSpeed,castText:`${seconds(hold/1000)}s`,
  effects:stats.effects(upgrade?1:0),
 };
}
