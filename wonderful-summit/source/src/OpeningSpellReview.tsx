import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {openingSpellGroups} from './combatOpening';
import {spellName} from './spellbook';
import {LessonText} from './LessonText';
import {SPELLS,type Spell,type SpellId} from './magic';
import {POTIONS,potionRarity,type BottledSpell,type Potion,type PotionCounts} from './battle';
import {potionSlots} from './run';
import {rarityClass} from './rarity';
import {CombatPotionArt} from './PotionIcon';

type PotionInspection={id:Potion;index:number;stored?:BottledSpell};
type Inspection={spell:Spell}|{potion:PotionInspection};

function ReviewSigil({spell}:{spell:Spell}){
 return <span className="large-sigil spell-rarity review-sigil-frame" style={{color:spell.color}}><svg viewBox="0 0 100 100" aria-hidden="true"><path d={spell.path} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg></span>;
}

export function OpeningSpellReview({known,reviewed,upgrades,potions,bottledSpells,capacity,onReady}:{known:SpellId[];reviewed:SpellId[];upgrades:Partial<Record<SpellId,number>>;potions:PotionCounts;bottledSpells:BottledSpell[];capacity:number;onReady:()=>void}){
 const groups=openingSpellGroups(known,reviewed),ready=useRef<HTMLButtonElement>(null),sheet=useRef<HTMLDivElement>(null),popup=useRef<HTMLElement>(null),close=useRef<HTMLButtonElement>(null),trigger=useRef<HTMLButtonElement|null>(null);
 const [selected,setSelected]=useState<Inspection|null>(null),selectedRef=useRef(selected);selectedRef.current=selected;
 const inspectedSpell=selected&&'spell' in selected?selected.spell:null;
 const inspectedPotion=selected&&'potion' in selected?selected.potion:null;
 const potion=inspectedPotion?POTIONS[inspectedPotion.id]:null;
 const sealed=inspectedPotion?.stored;
 const sealedSpell=SPELLS.find(spell=>spell.id===sealed?.spellId);
 const slots=potionSlots(potions,capacity);
 let bottleIndex=0;
 function inspect(button:HTMLButtonElement,item:Inspection){
  trigger.current=button;
  setSelected(item);
 }
 useEffect(()=>{
  const root=document.getElementById('root'),previous=document.activeElement as HTMLElement|null,wasInert=root?.inert;
  if(root)root.inert=true;ready.current?.focus({preventScroll:true});
  const key=(event:KeyboardEvent)=>{
   if(event.key==='Escape'){event.preventDefault();if(selectedRef.current)setSelected(null);}
   if(event.key==='Tab'){
    const container=selectedRef.current?popup.current:sheet.current;
    const items=Array.from(container?.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"]')??[]),first=items[0],last=items.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
   }
  };
  window.addEventListener('keydown',key);
  return()=>{window.removeEventListener('keydown',key);if(root)root.inert=wasInert??false;if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 useEffect(()=>{
  if(!selected)return;
  const content=sheet.current;if(content)content.inert=true;close.current?.focus({preventScroll:true});
  return()=>{if(content)content.inert=false;if(trigger.current?.isConnected)trigger.current.focus({preventScroll:true});};
 },[selected]);
 return createPortal(<section className="opening-spell-review" role="dialog" aria-modal="true" aria-labelledby="opening-review-title">
  <div ref={sheet} className="opening-review-sheet">
   {slots.some(Boolean)&&<section className="opening-review-potions" aria-labelledby="opening-review-potion-title">
    <h2 id="opening-review-potion-title">Potions</h2>
    <div className="potion-slots" role="group" aria-label="Carried potions">{slots.map((id,index)=>{
     if(!id)return <span key={index} className="empty-potion-slot" aria-label={`Slot ${index+1}: empty`}>·</span>;
     const stored=id==='spellBottle'?bottledSpells[bottleIndex++]:undefined;
     const expanded=inspectedPotion?.index===index;
     return <button type="button" key={index} className={`potion potion-${id} ${rarityClass(potionRarity(id))}`} aria-label={`Inspect slot ${index+1}: ${POTIONS[id].name}`} aria-haspopup="dialog" aria-expanded={expanded} aria-controls={expanded?'review-item-inspect':undefined} onClick={event=>inspect(event.currentTarget,{potion:{id,index,stored}})}>
      <CombatPotionArt potion={id} stored={stored}/>
     </button>;
    })}</div>
   </section>}
   <h2 id="opening-review-title">Spells</h2>
   <div tabIndex={0} role="region" aria-label="Spells grouped by element" className="opening-review-groups">{groups.map(group=><section className="opening-review-element" key={group.element} aria-label={`${group.element} spells`} style={{'--review-color':group.color} as React.CSSProperties}>
    <ol className="opening-review-symbols">{group.spells.map(spell=><li key={spell.id} className={spell.isNew?'review-new':undefined}>
     <button className="review-spell-button" aria-label={`Inspect ${spellName(spell.id,upgrades[spell.id]??0)}`} aria-haspopup="dialog" aria-expanded={inspectedSpell?.id===spell.id} aria-controls={inspectedSpell?.id===spell.id?'review-item-inspect':undefined} onClick={event=>inspect(event.currentTarget,{spell})}>
      {spell.isNew&&<span className="review-new-label">New</span>}<ReviewSigil spell={spell}/>
      <strong style={{color:spell.color}}>{spellName(spell.id,upgrades[spell.id]??0)}</strong>
     </button>
    </li>)}</ol>
   </section>)}</div>
   <button ref={ready} className="primary-small opening-review-ready" onClick={onReady}>Ready</button>
  </div>
  {selected&&<div className="review-inspect-backdrop" onClick={event=>{event.stopPropagation();if(event.target===event.currentTarget)setSelected(null);}}>
   <section ref={popup} id="review-item-inspect" className="review-inspect-popup" role="dialog" aria-modal="true" aria-labelledby="review-inspect-title" aria-describedby="review-inspect-description">
    <button ref={close} className="review-inspect-close" aria-label={inspectedPotion?'Close potion description':'Close spell description'} onClick={()=>setSelected(null)}>×</button>
    {inspectedSpell&&<ReviewSigil spell={inspectedSpell}/>}
    <h3 id="review-inspect-title" style={{color:inspectedSpell?.color}}>{inspectedSpell?spellName(inspectedSpell.id,upgrades[inspectedSpell.id]??0):potion?.name}</h3>
    <p id="review-inspect-description"><LessonText text={inspectedSpell?.description??potion?.detail??''}/></p>
    {sealed&&<p>Sealed spell: <LessonText text={sealedSpell?.name??'Fizzle'}/> · {sealed.quality}% quality</p>}
   </section>
  </div>}
 </section>,document.body);
}
