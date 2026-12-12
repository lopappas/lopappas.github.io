import React,{useEffect,useRef,useState} from 'react';
import {spellName} from './spellbook';
import {SPELLS,type SpellId} from './magic';
import {attachEndingGalleryScroll} from './endingGalleryScroll';

export function shuffledEndingSpells(known:SpellId[],random=Math.random){
 const spells=SPELLS.filter(spell=>known.includes(spell.id));
 for(let i=spells.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1));
  [spells[i],spells[j]]=[spells[j],spells[i]];
 }
 return spells;
}

/** A compact, read-only record of the spellbook earned during this run. */
export function EndingSpellCards({known,upgrades}:{known:SpellId[];upgrades:Partial<Record<SpellId,number>>}){
 const [spells]=useState(()=>shuffledEndingSpells(known));
 const gallery=useRef<HTMLDivElement>(null);
 useEffect(()=>gallery.current?attachEndingGalleryScroll(gallery.current):undefined,[]);
 const [selected,setSelected]=useState<SpellId|null>(null);
 const selectedName=selected&&known.includes(selected)?spellName(selected,upgrades[selected]??0):null;
 return <section className="ending-spell-list" aria-label="Spells collected this run">
  <h2 className="ending-collection-title">Spells</h2>
  <div ref={gallery} className="ending-spell-row" aria-label="Spell gallery">{spells.map(spell=><button type="button" key={spell.id} aria-pressed={selected===spell.id} aria-label={spellName(spell.id,upgrades[spell.id]??0)} onClick={()=>setSelected(current=>current===spell.id?null:spell.id)} style={{color:spell.color}}>
   <svg viewBox="0 0 100 100" aria-hidden="true"><path d={spell.path} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </button>)}</div>
  <div className="ending-spell-name" role="status" aria-live="polite">{selectedName??''}</div>
 </section>;
}
