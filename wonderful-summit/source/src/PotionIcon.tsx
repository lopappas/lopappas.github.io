import React from 'react';
import {POTIONS,type BottledSpell,type Potion} from './battle';
import {SPELLS} from './magic';
export function PotionIcon({potion}:{potion:Potion}){const colors={miasma:'#6e497e',stellar:'#69c879',theodoraHeal:'#f2b8d0',heal:'#e79caa',freeze:'#94d5e8',ink:'#c3a1e5',rejection:'#f8f6ee',spellBottle:'#bfa1e8',fury:'#bd384e'};return <svg className="reward-potion-icon" viewBox="0 0 48 56" aria-hidden="true"><path d="M17 5h14v7H17z" fill="#bc9362" stroke="#614f42" strokeWidth="2"/><path d="M18 12h12v10c10 6 14 12 11 21-2 7-9 9-17 9S9 50 7 43c-3-9 1-15 11-21z" fill="#dce8df" fillOpacity=".3" stroke="#d9e4d6" strokeWidth="2"/><path d="M11 33h26c6 12-2 16-13 16S5 45 11 33z" fill={colors[potion]}/><path d="M14 38v5" stroke="#fff7e5" strokeWidth="3" strokeLinecap="round" opacity=".65"/><path d="M20 17h8" stroke="#fff8e7" strokeWidth="2" opacity=".65"/></svg>}

/** The combat slot appearance, including the sigil and quality of a sealed spell. */
export function CombatPotionArt({potion,stored}:{potion:Potion;stored?:BottledSpell}){
 const sealed=SPELLS.find(spell=>spell.id===stored?.spellId);
 return <>{sealed?<svg viewBox="0 0 100 100" width="24" height="24" style={{color:sealed.color}} aria-hidden="true"><path d={sealed.path} fill="none" stroke="currentColor" strokeWidth="7"/></svg>:potion==='stellar'?<PotionIcon potion={potion}/>:POTIONS[potion].icon}{stored&&<small>{stored.quality}%</small>}</>;
}
