import {MIN_CAST_QUALITY} from './quality.ts';

export const CARVE_COOLDOWN=30;
export const CARVE_DARKNESS_SECONDS=1.2;
export const CARVE_SWARM_SECONDS=1.5;
export const CARVE_VISUAL_SECONDS=CARVE_DARKNESS_SECONDS+CARVE_SWARM_SECONDS;
export const CARVE_UPGRADE_DAMAGE=.15;
export type CarvePulse={started:number;quality:number;serial:number};

/** Four distinct balance tiers; interpolate within a tier, never across its threshold. */
export function carveStats(quality:number,upgrade=0){
 if(!Number.isFinite(quality)||quality<MIN_CAST_QUALITY)return{baseDamage:0,stun:0,particles:0};
 const q=Math.min(100,quality);
 const [lo,hi,min,max,stun,particles]=q<60?[45,59,20,35,3,12]:q<70?[60,69,45,65,4,20]:q<80?[70,79,80,100,5,30]:[80,100,110,160,6,42];
 const t=Math.max(0,Math.min(1,(q-lo)/(hi-lo)));
 return{baseDamage:min+(max-min)*t,stun:(stun+(upgrade>=1?1:0))/2,particles:particles*2};
}

/** Deterministic, distributed vortices: no gameplay RNG or per-frame random changes. */
export function carveParticleFrame(quality:number,elapsed:number,width=720,height=410){
 const count=carveStats(quality).particles;
 if(elapsed<CARVE_DARKNESS_SECONDS||elapsed>=CARVE_VISUAL_SECONDS-1e-9||!count)return[];
 elapsed-=CARVE_DARKNESS_SECONDS;
 const p=elapsed/CARVE_SWARM_SECONDS;
 const fade=Math.min(1,(elapsed+.06)/.18,Math.max(0,(1-p)/.34));
 return Array.from({length:count},(_,i)=>{
  const frac=(n:number)=>n-Math.floor(n);
  const angle=i*2.399963229728653+elapsed*(i%2?3.8:-3.8);
  const baseX=width*(.04+.92*frac((i+.5)*.61803398875));
  const baseY=height*(.07+.86*frac((i+.5)*.41421356237));
  const radius=14+(i%5)*5;
  return{x:Math.max(7,Math.min(width-7,baseX+Math.cos(angle)*radius)),y:Math.max(7,Math.min(height-7,baseY+Math.sin(angle)*radius*.72)),
   rotation:(i*47+elapsed*(i%2?140:-160))%360,scale:(.55+(i%4)*.18)*(1-.18*p),
   color:i%2?'#fff':'#e52c3e',opacity:fade*(.76+(i%4)*.07)};
 });
}
