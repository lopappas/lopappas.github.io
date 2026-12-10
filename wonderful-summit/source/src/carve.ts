import {MIN_CAST_QUALITY,starterDamage} from './quality.ts';

export const CARVE_COOLDOWN=30;
export const CARVE_DARKNESS_SECONDS=1.2;
export const CARVE_VISUAL_SECONDS=CARVE_DARKNESS_SECONDS;
export const CARVE_UPGRADE_DAMAGE=.15;
export type CarvePulse={started:number;quality:number;serial:number};

/** Damage follows the starter curve; stun retains its four quality tiers. */
export function carveStats(quality:number,upgrade=0){
 if(!Number.isFinite(quality)||quality<MIN_CAST_QUALITY)return{baseDamage:0,stun:0};
 const stun=quality<60?1.5:quality<70?2:quality<80?2.5:3;
 return{baseDamage:3.33*starterDamage(quality),stun:stun+(upgrade>=1?.5:0)};
}
