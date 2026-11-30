import React from 'react';
import {KING_APPLE_FALL_SECONDS,KING_COMMAND_INTERVAL} from './goblinKing';

const IMPACT_SECONDS=.2,APPLE_SCALE=1.25;
export function GoblinKingApple({time,nextCommandAt,dropHeight}:{time:number;nextCommandAt:number;dropHeight:number}){
 const age=time-(nextCommandAt-KING_COMMAND_INTERVAL);
 if(age<0||age>=KING_APPLE_FALL_SECONDS+IMPACT_SECONDS)return null;
 const crownY=-128;
 if(age>=KING_APPLE_FALL_SECONDS){
  const impact=(age-KING_APPLE_FALL_SECONDS)/IMPACT_SECONDS;
  return <g aria-label="Apple hits the Goblin King" transform={`translate(0 ${crownY}) scale(${APPLE_SCALE*(1+impact)})`} opacity={1-impact} pointerEvents="none">
   <path d="M-19-5h-5m7-8-4-4m21 1v-5m17 8 4-4m-2 12h5" stroke="#ffe095" strokeWidth="3" strokeLinecap="round"/>
  </g>;
 }
 const fall=age/KING_APPLE_FALL_SECONDS;
 return <g aria-label="Apple falling toward the Goblin King" transform={`translate(0 ${crownY-dropHeight*(1-fall*fall)}) rotate(${fall*52-26}) scale(${APPLE_SCALE})`} pointerEvents="none">
  <path d="M0-7v-7h4m-2 5c2-4 5-5 9-4-2 4-5 6-9 4Z" fill="#9acc65" stroke="#475a33" strokeWidth="2"/>
  <path d="M0-6C-5-11-14-7-13 1-12 8-6 14 0 10 6 14 12 8 13 1 14-7 5-11 0-6Z" fill="#dc5946" stroke="#712d2c" strokeWidth="2.5"/>
  <path d="M-9-1c0-3 2-5 5-5" fill="none" stroke="#ffc49c" strokeWidth="2" strokeLinecap="round"/>
 </g>;
}
