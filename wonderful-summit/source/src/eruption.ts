import {COMBAT_LANE_Y,FILA_FOOT_Y} from './combatLanes.ts';
import {MIN_CAST_QUALITY} from './quality.ts';

export const MAGMA_TICK_SECONDS=.5;
export const ERUPTION_WARNING_SECONDS=.8;
export function eruptionStunSeconds(quality:number){
 return quality>=70?1.15:quality>=60?.85:.6;
}
export const ERUPTION_KNOCKBACK=10;
export const ERUPTION_DAMAGE_MULTIPLIER=60/33;
export const UPGRADED_ERUPTION_DAMAGE_MULTIPLIER=ERUPTION_DAMAGE_MULTIPLIER*(1.42/1.25);
const MAGMA_SIZE_UPGRADE_MULTIPLIER=1.12;
const MIN_MAGMA_RADIUS_Y=Math.max(...COMBAT_LANE_Y.map(y=>Math.abs(y-FILA_FOOT_Y)))+8;

export type EruptionWarning={targetId:number;x:number;impactY:number;started:number;quality:number;upgrade:number;damageBonus:number};

export type Magma={x:number;impactY:number;started:number;until:number;nextTick:number;radiusX:number;radiusY:number;quality:number;damage:number;slow:number};

export function magmaSize(quality:number,upgrade=0){
 const q=Math.min(100,Math.max(MIN_CAST_QUALITY,quality));
 const growth=(q-MIN_CAST_QUALITY)/(100-MIN_CAST_QUALITY);
 const [lo,hi,min,max]=q<60?[45,59,2,3]:q<70?[60,69,3.5,4.5]:q<80?[70,79,5,6]:[80,100,6.5,8];
 const duration=min+(max-min)*(q-lo)/(hi-lo);
 const upgraded=upgrade>=1;
 const sizeMultiplier=upgraded?MAGMA_SIZE_UPGRADE_MULTIPLIER:1;
 return{
  radiusX:(44+32*growth)*sizeMultiplier,
  radiusY:(MIN_MAGMA_RADIUS_Y+8*growth)*sizeMultiplier,
  duration:Math.round(duration*2)/2+(upgraded?1:0),
  damage:upgraded?2.5:2,
  slow:upgraded?.18:.15,
 };
}

export function magmaContains(magma:Magma,x:number,y:number){
 return ((x-magma.x)/magma.radiusX)**2+((y-FILA_FOOT_Y)/magma.radiusY)**2<=1;
}
