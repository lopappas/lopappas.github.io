import {castHoldMs,type SpellId} from './magic.ts';
import {SPELL_COOLDOWNS} from './battle.ts';

export type Intensity=0|1|2|3|4|5;
type RatedSpell={damage:Intensity;knockback:Intensity;upgradedDamage?:Intensity;upgradedKnockback?:Intensity;effects:(level:number)=>string};
const none=()=> 'None';
const seconds=(n:number)=>Number(n.toFixed(2));
/**
 * Editable qualitative ratings, independent of the combat engine.
 * Reference: 80% cast against a neutral, unarmored enemy. Damage considers
 * typical total damage to one target, including sustained effects; guardians,
 * traps and random rain use practical estimates, not unlimited lifetime totals.
 * Five filled levels: damage 1–10 / 11–30 / 31–50 / 51–90 / >90.
 * Knockback compares a single hit: 1–20 / 21–49 / 50–89 / 90–139 / 140+ units.
 * Zero means the spell does not directly deal that statistic. Effects text is
 * reserved for concise descriptions of secondary status effects, summons, armor, buffs or resources; numerical details belong elsewhere.
 */
export const SPELL_INTENSITIES:Record<SpellId,RatedSpell>={
 water:{damage:3,knockback:3,effects:none},
 fire:{damage:3,knockback:3,effects:none},
 nature:{damage:3,knockback:3,effects:none},
 wave:{damage:3,knockback:4,effects:none},
 bolt:{damage:4,knockback:2,upgradedDamage:4,effects:()=> 'Burns enemies, dealing damage over time.'},
 leaf:{damage:3,knockback:3,upgradedDamage:3,effects:()=> 'Slows enemies.'},
 chronos:{damage:0,knockback:0,effects:()=> 'Freezes enemy movement and actions.'},
 ender:{damage:5,knockback:0,effects:none},
 eruption:{damage:5,knockback:1,effects:()=> 'Initial eruption stuns enemy. Lingering magma slows enemies.'},
 firestorm:{damage:5,knockback:0,upgradedDamage:5,effects:none},
 tidalcrest:{damage:3,knockback:4,upgradedDamage:4,effects:none},
 bog:{damage:4,knockback:0,upgradedDamage:5,effects:()=> 'Slows enemies in the swamp.'},
 flameBlade:{damage:5,knockback:2,effects:none},
 puddleGuard:{damage:1,knockback:5,effects:none},
 thistleBush:{damage:3,knockback:0,effects:()=> 'Slows enemies in the thicket.'},
 toxicTwig:{damage:4,knockback:0,effects:()=> 'Applies a curse that deals increasing damage over time.'},
 sneakyVine:{damage:4,knockback:5,effects:none},
 alchemize:{damage:0,knockback:0,effects:()=> 'Creates random potions.'},
 torrent:{damage:4,knockback:4,effects:none},
 snowman:{damage:2,knockback:1,effects:()=> 'Summons a sturdy guardian that intercepts enemy attacks and protects Filadora.'},
 scorchy:{damage:4,knockback:1,effects:()=> 'Summons a guardian that intercepts enemies.'},
 shroomy:{damage:3,knockback:0,effects:()=> 'Summons a ranged guardian that inflicts stacking spores, slowing and briefly stunning enemies.'},
 constellation:{damage:0,knockback:0,effects:()=> 'Grants bonus armor, spell damage, and knockback for the remainder of combat encounter. Armor absorbs damage before health.'},
 carve:{damage:5,knockback:0,effects:()=> 'Briefly stuns all enemies.'},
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
