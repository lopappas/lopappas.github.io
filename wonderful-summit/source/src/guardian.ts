import {MIN_CAST_QUALITY} from './quality.ts';

export const GUARDIAN_SPELLS = ['snowman', 'scorchy', 'shroomy'] as const;
export type GuardianSpell = (typeof GUARDIAN_SPELLS)[number];

export function isGuardianSpell(id:string):id is GuardianSpell {
 return id === 'snowman' || id === 'scorchy' || id === 'shroomy';
}

export const GUARDIAN_COOLDOWN = 30;
export const GUARDIAN_MAX_DISTANCE = 250;
export const GUARDIAN_SPEED = 15.5;
export const GUARDIAN_CONTACT_DISTANCE = 8;
export const GUARDIAN_CONTACT_ANIMATION_SECONDS = .18;
export const GUARDIAN_ENEMY_COOLDOWN = 1.5;
export const GUARDIAN_MAX_CONTACT_REACH = 30;
export const GUARDIAN_DAMAGE_TAKEN = 1.5;
export const GUARDIAN_SHOT_FLIGHT_SECONDS = .28;
export const GUARDIAN_UPGRADE_HEALTH_BONUS = .2;
export const SHROOMY_SPORE_TICKS = 10;
export const SHROOMY_MAX_STACKS = 2;
export function shroomyMaxStacks(upgrade=0){return SHROOMY_MAX_STACKS+(upgrade>=1?1:0);}
export const SHROOMY_SPORE_STUN_SECONDS = .3;
export const SCORCHY_FALL_SECONDS = .3;
export const SCORCHY_ROLL_SECONDS = 1.2;
const SCORCHY_BLAST_RADIUS = 80;
export function scorchyBlastRadius(upgrade=0){return SCORCHY_BLAST_RADIUS*(upgrade>=1?1.25:1);}
export const SCORCHY_BLAST_VISUAL_SECONDS = .45;

export type ScorchyDeath = {
 x:number;
 started:number;
 quality:number;
 upgrade:number;
 damageBonus:number;
 snowmanX?:number;
 exploded:boolean;
};

export function scorchyHoverSeparation(x:number,snowmanX?:number){
 return snowmanX===undefined?0:Math.max(0,1-Math.abs(x-snowmanX)/75);
}

export function scorchyRollPath(death:Pick<ScorchyDeath,'x'|'snowmanX'>){
 const hoverOffset=-59+36*scorchyHoverSeparation(death.x,death.snowmanX);
 const startX=death.x+hoverOffset;
 const distance=-hoverOffset*.3;
 return {startX,distance,endX:startX+distance};
}

export type ShroomySpore = {
 quality: number;
 damage: number;
 slow?: number;
 nextTick: number;
 ticks: number;
};

export type GuardianShot = {
 x: number;
 targetId: number;
 started: number;
};

export type Guardian = {
 x: number;
 hp: number;
 quality: number;
 damageBonus: number;
 upgrade: number;
 nextShotAt: number;
 hurtUntil: number;
 shot: GuardianShot | null;
};

export function guardianStats(spell: GuardianSpell, quality: number, upgrade = 0) {
 const normalizedQuality = Number.isFinite(quality) && quality >= MIN_CAST_QUALITY ? Math.min(100, quality) : 0;
 if (spell === 'shroomy') return {hp: normalizedQuality > 0 ? 15 : 0, baseDamage: 0};
 const baseHP = Math.ceil(normalizedQuality * 6 / 25) * 5;
 const hp = spell === 'snowman' ? baseHP * 1.55 : baseHP;
 const upgradeHP = upgrade >= 1 ? hp * GUARDIAN_UPGRADE_HEALTH_BONUS : 0;
 const totalHP = hp + upgradeHP;
 const damage = Math.floor(normalizedQuality / 5);
 return {
  hp: totalHP,
  baseDamage: spell === 'scorchy' ? damage * 9 / 8 : damage,
 };
}

export function shroomySporePower(quality: number, upgrade = 0) {
 if (!Number.isFinite(quality) || quality < MIN_CAST_QUALITY) return 0;
 const base = quality <= 80
  ? 2 + Math.round((quality - MIN_CAST_QUALITY) * 3 / (80 - MIN_CAST_QUALITY))
  : 5 + Math.round((Math.min(100, quality) - 80) / 10);
 return .580608 * 1.08 * base * (upgrade >= 1 ? 1 + guardianUpgradeDamageBonus('shroomy') : 1);
}

export function shroomySporeSlow(upgrade = 0) {
 return .04;
}

export function guardianUpgradeDamageBonus(spell: GuardianSpell) {
 return spell === 'shroomy' ? 0 : .1;
}

export function guardianAttackRange(spell: GuardianSpell, upgrade = 0) {
 if (spell === 'shroomy') return upgrade >= 1 ? 270 : 240;
 return (spell === 'snowman' ? 50 : 40) + (upgrade >= 1 ? 10 : 0);
}

export function guardianAttackInterval(spell: GuardianSpell, upgrade = 0) {
 if (spell === 'shroomy') return 2.6/(upgrade>=1?1.1:1);
 return spell === 'snowman' ? 2 : upgrade >= 1 ? 1.2 : 1.4;
}

export function guardianKnockback(spell: GuardianSpell, quality: number, upgrade = 0) {
 if (spell === 'shroomy' || !Number.isFinite(quality) || quality < MIN_CAST_QUALITY) return 0;
 const progress = (Math.min(100, quality) - MIN_CAST_QUALITY) / (100 - MIN_CAST_QUALITY);
 if (spell === 'snowman') return (14/(13+13*(80-MIN_CAST_QUALITY)/(100-MIN_CAST_QUALITY))) * (upgrade >= 1 ? 16 + progress * 12 : 13 + progress * 13);
 return 2 + progress;
}

export function guardianBoostMultiplier(playerMultiplier: number) {
 return 1 + (playerMultiplier - 1) / 2;
}
