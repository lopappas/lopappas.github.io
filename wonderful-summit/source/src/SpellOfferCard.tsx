import React,{useState} from 'react';
import {type Spell} from './magic';
import {spellRarityClass} from './rarity';
import {SpellAcquireButton} from './SpellAcquireButton';
import {SpellDetailsPopup} from './SpellDetails';
import {LessonText} from './LessonText';

export function SpellOfferCard({spell,selected=false,disabled=false,onAcquire}:{spell:Spell;selected?:boolean;disabled?:boolean;onAcquire:()=>void}){
 const [details,setDetails]=useState(false);
 return <div className={`spell-offer-card${selected?' selected':''}`}>
  <SpellAcquireButton spell={spell} acquired={selected} className={`${spellRarityClass(spell.rarity)}${selected?' selected':''}`} aria-label={`${spell.name}, ${spell.rarity}${selected?', learned':''}`} disabled={disabled} onAcquire={onAcquire}>
   <em className="rarity-label">{spell.rarity}</em>
   <svg className="run-sigil" viewBox="0 0 100 100" style={{color:spell.color}} aria-hidden="true"><path d={spell.path} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>
   <strong><LessonText text={spell.name}/></strong><small><LessonText text={spell.description}/></small>
  </SpellAcquireButton>
  <button type="button" className="spell-details-button offer-details-button" aria-haspopup="dialog" aria-expanded={details} aria-label={`${spell.name} details`} onClick={()=>setDetails(true)}>Details</button>
  {details&&<SpellDetailsPopup spell={spell} onClose={()=>setDetails(false)}/>}
 </div>;
}
