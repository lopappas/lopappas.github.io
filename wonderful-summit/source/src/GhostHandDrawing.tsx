import React,{useSyncExternalStore} from 'react';
import {GHOST_HAND_DRAW_SECONDS,GHOST_HAND_AFTERGLOW_SECONDS} from './battle';
import type {BattlePresentation} from './battlePresentation';
import {SPELLS} from './magic';
import {lessonFrame} from './practiceLessons';
import {traceViewBox} from './traceLayout';

export function GhostHandDrawing({presentation}:{presentation:BattlePresentation}){
 const battle=useSyncExternalStore(presentation.subscribe,presentation.getSnapshot);
 const ghost=battle.ghostHand;
 if(!ghost||battle.time>=ghost.castAt+GHOST_HAND_AFTERGLOW_SECONDS)return null;
 const spell=SPELLS.find(s=>s.id===ghost.spellId)!;
 const progress=Math.min(1,Math.max(0,1-(ghost.castAt-battle.time)/GHOST_HAND_DRAW_SECONDS));
 const {strokes,tip}=lessonFrame(spell.strokes,progress);
 const opacity=ghost.cast?Math.max(0,1-(battle.time-ghost.castAt)/GHOST_HAND_AFTERGLOW_SECONDS):1;
 return <div className="t2-trace ghost-hand-drawing" style={{zIndex:3,opacity}} role="img" aria-label={ghost.cast?`Ghost Hand cast ${spell.name} at ${ghost.quality}% quality`:`Ghost Hand drawing ${spell.name}`}>
  <span style={{position:'absolute',top:8,left:'50%',transform:'translateX(-50%)',padding:'3px 8px',borderRadius:8,background:'#eee2f2',color:'#59436d',fontSize:13,whiteSpace:'nowrap'}}>Ghost Hand · {spell.name}{ghost.cast?` · ${ghost.quality}%`:''}</span>
  <svg viewBox={traceViewBox(spell.strokes)} aria-hidden="true">
   {strokes.map((path,i)=><polyline key={i} points={path.map(p=>`${p.x},${p.y}`).join(' ')} stroke="#8f70b7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>)}
   {!ghost.cast&&<g transform={`translate(${tip.x} ${tip.y}) rotate(35)`}>
    <path d="M0 0-1.5-5-1.5-23 1.5-23 1.5-5Z" fill="#83639e" stroke="#59436d" strokeWidth=".5"/>
    <path d="M3-9Q-1-8-3-11L-6-16Q-7-19-5-20Q-4-21-2-18L0-15V-26Q0-29 2-29Q4-29 4-26V-20L5-23Q6-25 8-24Q9-24 9-21Q11-23 12-21L13-19Q16-19 16-16L15-7Q14-3 11-2L7 1Q10-5 7-7Z" fill="#f5edff" fillOpacity=".94" stroke="#9174b6" strokeWidth=".8" strokeLinejoin="round"/>
   </g>}
  </svg>
 </div>;
}
