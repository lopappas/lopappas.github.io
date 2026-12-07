import React from 'react';
import {enemyArtY,type Battle} from './battle';
import {MAGIC_MISSILE_BURST_SECONDS} from './magicMissile';
export function MagicMissileArt({battle}:{battle:Battle}){
 const m=battle.magicMissile;
 if(!m)return null;
 if(m.phase==='flying'&&battle.phase==='active'&&!battle.kingRetreat){
  const target=battle.enemies.find(e=>e.id===m.targetId);
  const angle=target?Math.atan2(enemyArtY(target,battle.encounter)-15-m.y,target.x-m.x)*180/Math.PI:0;
  return <g transform={`translate(${m.x} ${m.y}) rotate(${angle})`} aria-label="Magic Missile firework" pointerEvents="none">
   <path d="M-28 0-12-4-18 0-12 4Z" fill="#ff3a4c"/>
   <path d="M-19-7h5M-25 8h6M-35-2h4" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"/>
   <path d="M-10-7H2L13 0 2 7H-10Z" fill="#e52c3e" stroke="#fff" strokeWidth="2"/>
   <path d="M-5-6 0 6" stroke="#fff" strokeWidth="4"/>
  </g>;
 }
 if(m.phase!=='spent'||!m.burst)return null;
 const age=battle.time-m.burst.at,t=Math.max(0,age/MAGIC_MISSILE_BURST_SECONDS);
 if(t>=1)return null;
 return <g transform={`translate(${m.burst.x} ${m.burst.y})`} opacity={1-t} aria-label="Magic Missile firework burst" pointerEvents="none">
  {Array.from({length:12},(_,i)=>{const angle=i*Math.PI/6,inner=5+24*t,outer=14+36*t;return <path key={i} d={`M${Math.cos(angle)*inner} ${Math.sin(angle)*inner}L${Math.cos(angle)*outer} ${Math.sin(angle)*outer}`} stroke={i%2?'#fff':'#e52c3e'} strokeWidth="4" strokeLinecap="round"/>;})}
 </g>;
}
