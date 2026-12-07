import React,{useState} from 'react';
import {CARVE_DARKNESS_SECONDS,CARVE_VISUAL_SECONDS,carveParticleFrame,type CarvePulse} from './carve';
import {useActiveFrame} from './useActiveFrame';

export function useCarveElapsed(pulse:CarvePulse|undefined,time:number,terminal:boolean,paused:boolean){
 // Keep the exact same timeline for the backstage blackout and foreground swarm.
 // The battle clock freezes on victory; only then advance the remaining visual tail.
 const key=pulse?`${pulse.started}:${pulse.serial}`:'';
 const [tail,setTail]=useState({key:'',seconds:0});
 const elapsed=pulse?Math.max(0,time-pulse.started)+(tail.key===key?tail.seconds:0):Infinity;
 useActiveFrame(delta=>{
  setTail(old=>({key,seconds:Math.min(CARVE_VISUAL_SECONDS,(old.key===key?old.seconds:0)+delta)}));
  return elapsed+delta<CARVE_VISUAL_SECONDS;
 },!!pulse&&terminal&&!paused&&elapsed<CARVE_VISUAL_SECONDS);
 return elapsed;
}
export function CarveDarkness({elapsed,viewTop,viewHeight}:{elapsed:number;viewTop:number;viewHeight:number}){
 if(elapsed<0||elapsed>=CARVE_DARKNESS_SECONDS-1e-9)return null;
 return <rect x="0" y={viewTop} width="720" height={viewHeight} fill="#000" pointerEvents="none" aria-label="Carve blackout backdrop"/>;
}
export function CarveArt({quality,elapsed,viewTop,viewHeight}:{quality:number;elapsed:number;viewTop:number;viewHeight:number}){
 const particles=carveParticleFrame(quality,elapsed,720,viewHeight);
 if(!particles.length)return null;
 return <g pointerEvents="none" aria-label="Swirling red and white Carve sigils" transform={`translate(0 ${viewTop})`}>
  {particles.map((particle,i)=><g key={i} opacity={particle.opacity} transform={`translate(${particle.x} ${particle.y}) rotate(${particle.rotation}) scale(${particle.scale})`}>
   <path d="M-5-16V16 M5-16V16 M-16-5H16 M-16 5H16" fill="none" stroke={particle.color==='#fff'?'#e52c3e':'#fff'} strokeOpacity=".55" strokeWidth="6" strokeLinecap="round"/>
   <path d="M-5-16V16 M5-16V16 M-16-5H16 M-16 5H16" fill="none" stroke={particle.color} strokeWidth="3.8" strokeLinecap="round"/>
  </g>)}
 </g>;
}
