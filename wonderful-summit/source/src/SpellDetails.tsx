import React,{useEffect,useId,useRef} from 'react';
import {createPortal} from 'react-dom';
import {castHoldMs,type Spell} from './magic';
import {spellRarityClass} from './rarity';
import {spellName} from './spellbook';
import {spellDetails,type Intensity} from './spellRatings';
import {SPELL_STAT_ICONS} from './spellStatIcons';
import {LessonText} from './LessonText';
import {thistleSlow} from './nearSpells';
import {RelicIcon} from './RelicIcon';

export function MarkedSpellName({name,marked}:{name:string;marked:boolean}){
 if(!marked)return <>{name}</>;
 const split=name.lastIndexOf(' ')+1;
 return <>{name.slice(0,split)}<span className="spell-name-ending">{name.slice(split)}<sup className="wonderful-diamond" aria-label="True Wonderful achieved">◆</sup></span></>;
}
export function SpellSigil({spell}:{spell:Spell}){
 return <svg viewBox="0 0 100 100" aria-hidden="true"><path d={spell.path} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

const ROWS=[
 {key:'cooldown',label:'Cooldown',icon:'hourglass',text:'cooldownText'},
 {key:'damage',label:'Damage',icon:'bolt'},
 {key:'knockback',label:'Knockback',icon:'wind'},
 {key:'castSpeed',label:'Cast speed',icon:'feather',text:'castText'},
] as const;
function StatIcon({icon}:{icon:keyof typeof SPELL_STAT_ICONS}){
 return <svg className="spell-stat-icon" viewBox="0 0 640 640" fill="currentColor" aria-hidden="true" focusable="false">{SPELL_STAT_ICONS[icon].map(d=><path key={d} d={d}/>)}</svg>;
}
function IntensityBar({value}:{value:Intensity}){
 return <span className="spell-stat-bar" role="img" aria-label={`${value} of 5`}>{[1,2,3,4,5].map(segment=><span key={segment} className={segment<=value?'filled':''}/>)}</span>;
}
export function SpellStatTable({spell,level=0,mindRune=false}:{spell:Spell;level?:number;mindRune?:boolean}){
 const detail=spellDetails(spell.id,level);
 return <div className="spell-details-content">
  <table className="spell-stat-table" aria-label={`${spell.name} spell statistics`}><tbody>{ROWS.map(row=><tr key={row.key}><th scope="row"><StatIcon icon={row.icon}/><span>{row.label}</span></th><td><IntensityBar value={detail[row.key]}/></td><td className="spell-stat-value">{row.key==='castSpeed'&&mindRune?<span className="mind-rune-time"><del>{detail.castText}</del><span className="mind-rune-adjusted">{(castHoldMs(spell.id,true)/1000).toFixed(2)}s <span aria-label="Mind Rune"><RelicIcon relic="mindRune"/></span></span></span>:'text' in row?detail[row.text]:null}</td></tr>)}</tbody></table>
  <p className="spell-stat-effects"><strong>Effects:</strong> {detail.effects}</p>
 </div>;
}

type EntryProps={spell:Spell;mindRune?:boolean;level?:number;marked?:boolean;sigilAction?:()=>void;sigilDisabled?:boolean;sigilKey?:number;celebrating?:boolean;expanded:boolean;onToggle?:()=>void;detailsDisabled?:boolean};
/** The same entry is rendered in the owned spellbook and offered-spell popup. */
export function SpellEntry({spell,level=0,mindRune=false,marked=false,sigilAction,sigilDisabled,sigilKey,celebrating,expanded,onToggle,detailsDisabled}:EntryProps){
 const detailsId=useId();
 const className=`large-sigil page-border ${spellRarityClass(spell.rarity)}`;
 const style={color:spell.color,'--page-color':spell.color} as React.CSSProperties;
 return <>
  <em className="rarity-label book-rarity">{spell.rarity}</em>
  <div className="book-sigil-frame">
   {sigilAction?<button key={sigilKey} className={className} style={style} onClick={sigilAction} disabled={sigilDisabled} aria-label={`View ${spellName(spell.id,level)} sigil`}><SpellSigil spell={spell}/></button>:<div className={className} style={style}><SpellSigil spell={spell}/></div>}
   {celebrating&&<svg className="upgrade-rainbow" viewBox="0 0 120 120" aria-hidden="true"><g>{Array.from({length:8},(_,i)=><circle key={i} cx="60" cy="60" r="55" fill="none" stroke={`hsl(${i*45} 90% 70%)`} strokeWidth="5" strokeDasharray={`${Math.PI*110/8} ${Math.PI*110*7/8}`} strokeDashoffset={-i*Math.PI*110/8}/>)}</g></svg>}
  </div>
  <h3><span className="spell-name" style={{color:spell.color}}><MarkedSpellName name={spellName(spell.id,level)} marked={marked}/></span></h3>
  <p><LessonText text={spell.id==='shroomy'&&level>=1?spell.description.replace('up to 2 times','up to 3 times'):spell.description}/></p>
  {spell.id==='thistleBush'&&<p>Slow: {thistleSlow(level)*100}%</p>}
  {spell.id==='carve'&&<p>Instant damage to all present enemies · Stun {level>=1?'2–3.5':'1.5–3'}s · 30s cooldown.{level>=1?' +15% damage.':''}</p>}
  {onToggle&&<button type="button" className="spell-details-button" disabled={detailsDisabled} aria-expanded={expanded} aria-controls={detailsId} onClick={onToggle}>{expanded?'Hide details':'Details'}</button>}
  <div id={detailsId} hidden={!expanded}>{expanded&&<SpellStatTable spell={spell} level={level} mindRune={mindRune}/>}</div>
 </>;
}
export function SpellDetailsPopup({spell,onClose,mindRune=false}:{spell:Spell;onClose:()=>void;mindRune?:boolean}){
 const modal=useRef<HTMLElement>(null),closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null,root=document.getElementById('root'),wasInert=root?.inert;
  if(root)root.inert=true;
  modal.current?.querySelector('button')?.focus({preventScroll:true});
  const handleKey=(e:KeyboardEvent)=>{
   if(e.defaultPrevented)return;
   if(e.key==='Escape'){e.preventDefault();closeRef.current();}
   if(e.key==='Tab'){e.preventDefault();modal.current?.querySelector('button')?.focus({preventScroll:true});}
  };
  window.addEventListener('keydown',handleKey);
  return()=>{window.removeEventListener('keydown',handleKey);if(root)root.inert=!!wasInert;if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 return createPortal(<div className="modal-backdrop spell-details-backdrop" onClick={onClose}>
  <section ref={modal} className="book-modal spell-details-modal" role="dialog" aria-modal="true" aria-label={`${spell.name} details`} onClick={e=>e.stopPropagation()}>
   <button type="button" className="close-modal" aria-label="Close spell details" onClick={onClose}>×</button>
   <SpellEntry spell={spell} mindRune={mindRune} expanded/>
  </section>
 </div>,document.body);
}
