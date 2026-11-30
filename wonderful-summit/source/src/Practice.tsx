import React,{useState,type ComponentType} from 'react';
import type {CombatProps} from './combatTypes';
import {practiceJourney} from './practice';
import {applyDeveloperCommand,developerGrantMessage} from './developerCommands';
export type PracticeControls={mobile:boolean;upgraded:boolean;infiniteInk:boolean;onInfiniteInk:(value:boolean)=>void;onMobile:(value:boolean)=>void;onUpgrade:(value:boolean)=>void;onReset:()=>void;onExit:()=>void};
export function Practice({Combat,onExit}:{Combat:ComponentType<CombatProps>;onExit:()=>void}){
 const [infiniteInk,setInfiniteInk]=useState(true),[mobile,setMobile]=useState(false),[upgraded,setUpgraded]=useState(false),[session,setSession]=useState(0);
 const [grantedRelics,setGrantedRelics]=useState<ReturnType<typeof practiceJourney>['relics']>(()=>practiceJourney().relics);
 const journey=practiceJourney(upgraded);
 journey.relics=grantedRelics;
 return <Combat key={session} journey={journey} onDeveloperCommand={command=>{
  if(command.type==='randomSpell')return developerGrantMessage(journey,journey,command);
  if(command.type==='randomRelic'){
   const next=applyDeveloperCommand(journey,command);
   setGrantedRelics(next.relics);
   return developerGrantMessage(journey,next,command);
  }
 }} onFinish={()=>{}} practice={{mobile,upgraded,infiniteInk,onInfiniteInk:setInfiniteInk,onMobile:setMobile,onUpgrade:setUpgraded,onReset:()=>{setGrantedRelics(practiceJourney().relics);setSession(n=>n+1);},onExit}}/>;
}
