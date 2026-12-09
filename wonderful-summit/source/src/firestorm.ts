import {bogEffect} from './bog.ts';
export const FIRESTORM_ARRIVAL_SECONDS=2,FIRESTORM_TICK_SECONDS=.5;
export type FirestormPortion={until:number;quality:number;baseDamage:number;damageBonus:number;multiplier:number;midnightBonus:number};
export type Firestorm={started:number;rainAt:number;nextTick:number;portions:FirestormPortion[]};
export function firestormDuration(quality:number,upgrade=0){return bogEffect(quality,upgrade).duration;}
export function firestormBaseDamage(upgrade=0){return upgrade>=1?3.75:3;}
export function extendFirestorm(storm:Firestorm|null,time:number,quality:number,upgrade=0,damageBonus=1,multiplier=1,midnightBonus=0):Firestorm|null{
 const duration=firestormDuration(quality,upgrade);if(!duration)return storm;
 const current=storm&&(storm.portions.at(-1)?.until??0)>time+1e-9?storm:null;
 const rainAt=current?.rainAt??time+FIRESTORM_ARRIVAL_SECONDS;
 const until=(current?.portions.at(-1)?.until??rainAt)+duration;
 return{started:current?.started??time,rainAt,nextTick:current?.nextTick??rainAt+FIRESTORM_TICK_SECONDS,portions:[...(current?.portions??[]),{until,quality,baseDamage:firestormBaseDamage(upgrade),damageBonus,multiplier,midnightBonus}]};
}
