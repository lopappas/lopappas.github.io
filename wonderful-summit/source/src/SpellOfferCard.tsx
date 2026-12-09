import React,{useRef,useState} from 'react';
import {type Spell} from './magic';
import {spellRarityClass} from './rarity';
import {SpellAcquireButton,type SpellAcquireVisual} from './SpellAcquireButton';
import {SpellDetailsPopup} from './SpellDetails';
import {LessonText} from './LessonText';

export function SpellOfferCard({spell,mindRune=false,selected=false,disabled=false,onAcquire}:{spell:Spell;mindRune?:boolean;selected?:boolean;disabled?:boolean;onAcquire:()=>void}){
 const [details,setDetails]=useState(false);
 const cardRef=useRef<HTMLDivElement>(null);
 const [visual,setVisual]=useState<SpellAcquireVisual>({progress:0,holding:false});
 const progress=selected?1:visual.progress;
 return <div ref={cardRef} className={`spell-offer-card${selected?' selected':''}${visual.holding?' spell-acquire-holding':''}`} style={{'--acquire-color':spell.color,'--acquire-angle':`${progress*360}deg`,'--jostle':`${.15+progress*.45}px`} as React.CSSProperties}>
  <SpellAcquireButton cardRef={cardRef} onVisualChange={setVisual} spell={spell} acquired={selected} className={`${spellRarityClass(spell.rarity)}${selected?' selected':''}`} aria-label={`${spell.name}, ${spell.rarity}${selected?', learned':''}`} disabled={disabled} onAcquire={onAcquire}>
   <em className="rarity-label">{spell.rarity}</em>
   <svg className="run-sigil" viewBox="0 0 100 100" style={{color:spell.color}} aria-hidden="true"><path d={spell.path} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>
   <strong><LessonText text={spell.name}/></strong><small><LessonText text={spell.description}/></small>
  </SpellAcquireButton>
  <button type="button" className="spell-details-button offer-details-button" aria-haspopup="dialog" aria-expanded={details} aria-label={`${spell.name} details`} onClick={()=>setDetails(true)}>Details</button>
  <span className="spell-acquire-ring" aria-hidden="true"/>
  {details&&<SpellDetailsPopup spell={spell} mindRune={mindRune} onClose={()=>setDetails(false)}/>}
 </div>;
}
