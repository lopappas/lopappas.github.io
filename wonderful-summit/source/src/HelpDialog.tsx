import React,{useEffect,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {CastingTips} from './CastingTips';
import {TutorialElementalExplanation} from './TutorialElementalExplanation';
import {TutorialQualityExplanation} from './TutorialQualityExplanation';

export function HelpButton(){
 const [open,setOpen]=useState(false);
 return <><button data-menu-tour="help" className="icon-button" aria-label="Tips" aria-haspopup="dialog" onClick={()=>setOpen(true)}>?</button>{open&&<HelpDialog onClose={()=>setOpen(false)}/>}</>;
}

export function HelpDialog({practice=false,onClose,children}:{practice?:boolean;onClose:()=>void;children?:ReactNode}){
 const ref=useRef<HTMLElement>(null),close=useRef(onClose);close.current=onClose;
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null;ref.current?.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true});
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close.current();}
   if(e.key==='Tab'){
    const items=Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]),first=items[0],last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
  };
  window.addEventListener('keydown',key,true);return()=>{window.removeEventListener('keydown',key,true);previous?.focus({preventScroll:true});};
 },[]);
 return createPortal(<div className="modal-backdrop" onClick={onClose}><section ref={ref} className="help-modal tips-modal" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={e=>e.stopPropagation()}>
  <button className="close-modal" onClick={onClose} aria-label="Close tips">×</button>
  <h2 id="help-title">Tips</h2>
  <section className="tips-section tips-casting"><h3>Casting Tips</h3><CastingTips/></section>
  <hr className="tips-casting-divider"/>
  <section className="tips-section tips-elements"><h3>Elemental Advantage</h3><TutorialElementalExplanation/></section>
  <section className="tips-section tips-quality"><h3>Make Every Spell Count</h3><TutorialQualityExplanation/></section>
  {practice&&<p className="practice-help">The golden slime never attacks. Toggle movement to test slows and stops. Upgrade all switches eligible spells to their normal maximum upgrade; Ender has no upgrade. Reset clears damage totals, spell effects, and ink usage. Practice does not change your journey.</p>}
  {children}
  <p className="general-drawing-advice">Keep the overall shape and proportions. Any size or position works. Stroke order does not matter.</p>
  <button className="primary-small" onClick={onClose}>Exit</button>
 </section></div>,document.body);
}
