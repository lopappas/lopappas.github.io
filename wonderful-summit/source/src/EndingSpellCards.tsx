import React,{useEffect,useRef,useState} from 'react';
import {spellName} from './spellbook';
import {SPELLS,type SpellId} from './magic';
import {attachEndingGalleryScroll} from './endingGalleryScroll';

import {BEGINNER_SPELLS} from './run';

/** A compact, read-only record of the spellbook earned during this run. */
export function EndingSpellCards({known,upgrades,wonderful=[]}:{known:SpellId[];wonderful?:SpellId[];upgrades:Partial<Record<SpellId,number>>}){
 const spells=[...new Set(known)].filter(id=>!BEGINNER_SPELLS.includes(id)).flatMap(id=>SPELLS.find(spell=>spell.id===id)??[]);
 const gallery=useRef<HTMLDivElement>(null);
 useEffect(()=>gallery.current?attachEndingGalleryScroll(gallery.current):undefined,[spells.length]);
 const [selected,setSelected]=useState<SpellId|null>(null);
 const selectedName=selected&&known.includes(selected)?spellName(selected,upgrades[selected]??0):null;
 if(!spells.length)return null;
 return <section className="ending-spell-list" aria-label="Spells collected this run">
  <h2 className="ending-collection-title">Spells Learned</h2>
  <div ref={gallery} className="ending-spell-row" aria-label="Spell gallery">{spells.map(spell=><button type="button" key={spell.id} className={wonderful.includes(spell.id)?'ending-spell-wonderful':undefined} aria-pressed={selected===spell.id} aria-label={spellName(spell.id,upgrades[spell.id]??0)} onClick={()=>setSelected(current=>current===spell.id?null:spell.id)} style={{color:spell.color}}>
   <svg viewBox="0 0 100 100" aria-hidden="true"><path d={spell.path} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
  </button>)}</div>
  <div className="ending-spell-name" role="status" aria-live="polite">{selectedName??''}</div>
 </section>;
}
