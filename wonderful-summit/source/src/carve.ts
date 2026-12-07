import {MIN_CAST_QUALITY} from './quality.ts';

export const CARVE_COOLDOWN=30;
export const CARVE_DARKNESS_SECONDS=1.2;
export const CARVE_VISUAL_SECONDS=CARVE_DARKNESS_SECONDS;
export const CARVE_UPGRADE_DAMAGE=.15;
export type CarvePulse={started:number;quality:number;serial:number};

/** Four distinct balance tiers; interpolate within a tier, never across its threshold. */
export function carveStats(quality:number,upgrade=0){
 if(!Number.isFinite(quality)||quality<MIN_CAST_QUALITY)return{baseDamage:0,stun:0};
 const q=Math.min(100,quality);
 const [lo,hi,min,max,stun]=q<60?[45,59,20,35,3]:q<70?[60,69,45,65,4]:q<80?[70,79,80,100,5]:[80,100,110,160,6];
 const t=Math.max(0,Math.min(1,(q-lo)/(hi-lo)));
 return{baseDamage:min+(max-min)*t,stun:(stun+(upgrade>=1?1:0))/2};
}
