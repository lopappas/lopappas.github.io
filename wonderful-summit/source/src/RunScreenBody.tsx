import React,{type ReactNode,type Ref} from 'react';
import {CombatRelics} from './CombatRelics';
import {bookWormBonus,runRobesBonus,type Run,type RunScreen} from './run';

export function showsTrailRelics(screen:RunScreen){
 return screen==='map'||screen==='rewards'||screen==='shop'||screen==='camp';
}

/** The two siblings must never share a key: both are replaced on screen/node changes. */
export function RunScreenBody({run,contentRef,children}:{run:Run;contentRef:Ref<HTMLDivElement>;children:ReactNode}){
 const identity=`${run.screen}-${run.node}`;
 return <>
  {showsTrailRelics(run.screen)&&<CombatRelics key={`trail-relics-${identity}`} robesBonus={runRobesBonus(run)} bookWormDamageBonus={bookWormBonus(run)} relics={run.relics} glitterUpgradedSpell={run.glitterUpgradedSpell} variant="trail" broken={run.shaleContacts>=3?['impossibleShale']:[]}/>}
  <div key={`run-content-${identity}`} ref={contentRef} className={`run-content${run.screen==='event'?' event-content':''}`}>{children}</div>
 </>;
}
