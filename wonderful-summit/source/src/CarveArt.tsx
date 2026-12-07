import React,{useState} from 'react';
import {CARVE_VISUAL_SECONDS,carveParticleFrame,type CarvePulse} from './carve';
import {useActiveFrame} from './useActiveFrame';

export function CarveArt({pulse,time,terminal,paused,viewTop,viewHeight}:{pulse:CarvePulse;time:number;terminal:boolean;paused:boolean;viewTop:number;viewHeight:number}){
 // The battle clock stops at victory, but a finishing strike still dissolves normally.
 const [tail,setTail]=useState(0);
 const elapsed=Math.max(0,time-pulse.started)+tail;
 useActiveFrame(delta=>{setTail(value=>Math.min(CARVE_VISUAL_SECONDS,value+delta));return elapsed+delta<CARVE_VISUAL_SECONDS;},terminal&&!paused&&elapsed<CARVE_VISUAL_SECONDS);
 const particles=carveParticleFrame(pulse.quality,elapsed,720,viewHeight);
 if(!particles.length)return null;
 return <g pointerEvents="none" aria-label="Swirling black and white Carve sigils" transform={`translate(0 ${viewTop})`}>
  {particles.map((particle,i)=><g key={i} opacity={particle.opacity} transform={`translate(${particle.x} ${particle.y}) rotate(${particle.rotation}) scale(${particle.scale})`}>
   <path d="M-5-16V16 M5-16V16 M-16-5H16 M-16 5H16" fill="none" stroke={particle.color==='#fff'?'#161616':'#f3f3f3'} strokeOpacity=".65" strokeWidth="6" strokeLinecap="round"/>
   <path d="M-5-16V16 M5-16V16 M-16-5H16 M-16 5H16" fill="none" stroke={particle.color} strokeWidth="3.8" strokeLinecap="round"/>
  </g>)}
 </g>;
}
