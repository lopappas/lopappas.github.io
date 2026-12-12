import React,{useState} from 'react';
import {spellbookColumns,spellName} from './spellbook';
import type {SpellId} from './magic';

/** A compact, read-only record of the spellbook earned during this run. */
export function EndingSpellCards({known,upgrades}:{known:SpellId[];upgrades:Partial<Record<SpellId,number>>}){
 const [selected,setSelected]=useState<SpellId|null>(null);
 const selectedName=selected&&known.includes(selected)?spellName(selected,upgrades[selected]??0):null;
 return <section className="ending-spell-list" aria-label="Spells collected this run">
  {spellbookColumns(known).filter(group=>group.spells.length).map(group=><section key={group.element} className="ending-spell-group" aria-label={`${group.element} spells`}>
   <h3>{group.element}</h3>
   <div className="ending-spell-row">{group.spells.map(spell=><button type="button" key={spell.id} aria-pressed={selected===spell.id} aria-label={spellName(spell.id,upgrades[spell.id]??0)} onClick={()=>setSelected(current=>current===spell.id?null:spell.id)} style={{color:spell.color}}>
    <svg viewBox="0 0 100 100" aria-hidden="true"><path d={spell.path} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/></svg>
   </button>)}</div>
  </section>)}
  <div className="ending-spell-name" role="status" aria-live="polite">{selectedName??''}</div>
 </section>;
}
