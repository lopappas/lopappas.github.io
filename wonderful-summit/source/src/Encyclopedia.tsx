import {RelicIcon} from './RelicIcon';
import {ElementIcon} from './ElementIcon';
import {RelicDescription} from './LessonText';
import React,{useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {CHAPTERS,ENCYCLOPEDIA_PREVIEW,encyclopediaGroups,isEntryRevealed,type Chapter,type Discoveries,type EncyclopediaEntry} from './encyclopedia';
import {rarityClass,spellRarityClass} from './rarity';
import {PotionIcon} from './PotionIcon';
import {SPELLS} from './magic';
import {SpellStatTable} from './SpellDetails';
import {MonsterArt} from './MonsterArt';
import type {Potion} from './battle';
import {lockCompendiumScroll} from './compendiumScroll';
import './encyclopedia.css';

const TITLES:Record<Chapter,string>={spells:'Spells',relics:'Relics',potions:'Potions',monsters:'Monsters'};
function inkColor(entry:EncyclopediaEntry){return entry.color;}
function EntryArt({entry}:{entry:EncyclopediaEntry}){
 if(entry.monster)return <MonsterArt monster={entry.monster}/>;
 if(entry.path)return <svg viewBox="0 0 100 100" role="img" aria-label={`${entry.name} drawing shape`}><path d={entry.path} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>;
 if(entry.chapter==='potions')return <PotionIcon potion={entry.id as Potion}/>;
 return <span className="journal-relic-art" aria-hidden="true"><RelicIcon relic={entry.id as import('./run').RelicId}/></span>;
}
export function EncyclopediaEntryNotes({entry}:{entry:EncyclopediaEntry}){
 const spell=entry.chapter==='spells'?SPELLS.find(s=>s.id===entry.id):undefined;
 return <>
  <section className="journal-notes"><h3>{entry.chapter==='spells'?'Spell notes':entry.monster?'Description':'Effect'}</h3><p>{entry.chapter==='relics'?<RelicDescription text={entry.description}/>:entry.description}</p>{spell&&<SpellStatTable spell={spell}/>}</section>
  {entry.monster&&<section className="journal-notes journal-monster-stats"><h3>Monster statistics</h3><table className="journal-monster-table" aria-label={`${entry.name} monster statistics`}><tbody><tr><th scope="row">Element</th><td>{entry.monster.elements}</td></tr><tr><th scope="row">Health</th><td>{entry.monster.health}</td></tr><tr><th scope="row">Damage to Filadora</th><td>{entry.monster.damage}</td></tr></tbody></table>{entry.monster.healthNote&&<p>{entry.monster.healthNote}</p>}{entry.monster.damageNote&&<p>{entry.monster.damageNote}</p>}{entry.monster.trait&&<p className="journal-monster-trait"><strong>{entry.monster.trait.term}</strong>: {entry.monster.trait.definition}</p>}</section>}
 </>;
}
export function EncyclopediaButton({discoveries}:{discoveries:Discoveries}){
 const [open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null);
 return <><button data-menu-tour="encyclopedia" ref={trigger} className="secondary-button encyclopedia-button" aria-haspopup="dialog" onClick={()=>setOpen(true)}>Compendium</button>{open&&<Encyclopedia discoveries={discoveries} onClose={()=>{setOpen(false);trigger.current?.focus({preventScroll:true});}}/>}</>;
}
export function Encyclopedia({discoveries,onClose,preview=ENCYCLOPEDIA_PREVIEW}:{discoveries:Discoveries;onClose:()=>void;preview?:boolean}){
 const [chapter,setChapter]=useState<Chapter>('spells'),[entry,setEntry]=useState<EncyclopediaEntry|null>(null);
 const backdrop=useRef<HTMLDivElement>(null),modal=useRef<HTMLElement>(null),scroll=useRef<HTMLDivElement>(null),closeRef=useRef(onClose),lastEntry=useRef<string|null>(null),indexScroll=useRef(0);closeRef.current=onClose;
 const backdropPress=useRef<{id:number;x:number;y:number;released:boolean}|null>(null);
 const groups=encyclopediaGroups(chapter),entries=groups.flatMap(g=>g.entries),revealed=entries.filter(e=>isEntryRevealed(e,discoveries,preview)).length;
 useLayoutEffect(()=>lockCompendiumScroll(backdrop.current!,scroll.current!),[]);
 useLayoutEffect(()=>{
  const previous=document.activeElement as HTMLElement|null,root=document.getElementById('root'),wasInert=root?.inert;
  if(root)root.inert=true;
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();closeRef.current();}
   if(e.key==='Tab'){
    const items=Array.from(modal.current!.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"]')),first=items[0],last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
  };
  window.addEventListener('keydown',key);
  return()=>{window.removeEventListener('keydown',key);if(root)root.inert=wasInert??false;if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 useLayoutEffect(()=>{
  scroll.current?.scrollTo(0,!entry&&lastEntry.current?indexScroll.current:0);
  if(entry)modal.current?.querySelector<HTMLElement>('.journal-entry-title')?.focus({preventScroll:true});
  else if(lastEntry.current){modal.current?.querySelector<HTMLElement>(`[data-entry="${lastEntry.current}"]`)?.focus({preventScroll:true});lastEntry.current=null;}
  else modal.current?.querySelector<HTMLButtonElement>(`[data-chapter="${chapter}"]`)?.focus({preventScroll:true});
 },[chapter,entry]);
 const known=entry&&isEntryRevealed(entry,discoveries,preview);
 const spellElement=known&&entry?.chapter==='spells'?entry.element:undefined;
 return createPortal(<div ref={backdrop} className="journal-backdrop"
  onPointerDown={event=>{
   if(!event.isPrimary)return;
   backdropPress.current=event.button===0&&event.target===event.currentTarget
    ?{id:event.pointerId,x:event.clientX,y:event.clientY,released:false}:null;
  }}
  onPointerMove={event=>{
   const start=backdropPress.current;
   if(start?.id===event.pointerId&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>10)backdropPress.current=null;
  }}
  onPointerCancel={event=>{if(backdropPress.current?.id===event.pointerId)backdropPress.current=null;}}
  onPointerUp={event=>{
   const start=backdropPress.current;
   if(start?.id!==event.pointerId)return;
   if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>10||document.elementFromPoint(event.clientX,event.clientY)!==event.currentTarget)backdropPress.current=null;
   else start.released=true;
  }}
  onClick={event=>{
   const start=backdropPress.current;
   backdropPress.current=null;
   if(start?.released&&event.target===event.currentTarget)onClose();
  }}>
  <section className="encyclopedia-journal" ref={modal} role="dialog" aria-modal="true" aria-labelledby="encyclopedia-title">
   <div className="journal-binding" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i}/>)}</div>
   <header className="journal-header"><h1 id="encyclopedia-title">Compendium</h1><button className="journal-close" onClick={onClose} aria-label="Close compendium">×</button>
    <nav className="journal-chapters" aria-label="Compendium chapters">{CHAPTERS.map(id=><button key={id} data-chapter={id} aria-pressed={chapter===id} onClick={()=>{lastEntry.current=null;setChapter(id);setEntry(null);}}>{TITLES[id]}</button>)}</nav>
   </header>
   <div ref={scroll} className="journal-scroll">
    {entry?<article className="journal-entry">
     <button className="journal-back" onClick={()=>{lastEntry.current=entry.key;setEntry(null);}}>← All {TITLES[chapter].toLowerCase()}</button>
     {spellElement&&<p className="journal-entry-kind journal-spell-kind">{entry.rarity}<ElementIcon element={spellElement}/></p>}
     <div className={`journal-art ${known?(entry.chapter==='spells'?spellRarityClass(entry.rarity as import('./rarity').SpellRarity):rarityClass(entry.rarity)):''}`} style={{color:known?inkColor(entry):undefined}}>{known?<EntryArt entry={entry}/>:<span className="journal-question" aria-hidden="true">?</span>}</div>
     <h2 className="journal-entry-title" tabIndex={-1} style={{color:known&&entry.chapter==='spells'?inkColor(entry):undefined}}>{known?entry.name:'???'}</h2>
     {!spellElement&&!entry.monster&&<p className="journal-entry-kind">{known?entry.rarity:'Undiscovered'}</p>}
     {known?<><EncyclopediaEntryNotes entry={entry}/>{entry.tips&&<section className="journal-notes"><h3>Tips for casting</h3><p>{entry.tips}</p><p>Keep the overall shape and proportions. Any size or position works, and stroke order does not matter. Hold Cast for {entry.castSeconds} {entry.castSeconds===1?'second':'seconds'} to release your spell.</p></section>}{entry.lore&&<blockquote className="journal-lore">{entry.lore}</blockquote>}</>:<p className="journal-undiscovered">Collect this {chapter==='spells'?'spell':chapter==='relics'?'relic':'potion'} on your journey to reveal its journal entry.</p>}
    </article>:<>
     <div className="journal-chapter-heading"><h2>{TITLES[chapter]}</h2><span>{revealed} / {entries.length} revealed</span></div>
     {groups.map(group=><section className="journal-rarity-group" key={group.rarity} aria-label={chapter==='monsters'?group.label:`${group.rarity} ${TITLES[chapter].toLowerCase()}`}><h3>{group.label}<span>{group.entries.length}</span></h3><div className="journal-entry-grid">{group.entries.map(item=>{const visible=isEntryRevealed(item,discoveries,preview);return <button key={item.key} data-entry={item.key} className={`journal-item ${visible?(item.chapter==='spells'?spellRarityClass(item.rarity as import('./rarity').SpellRarity):rarityClass(item.rarity)):'journal-locked'}`} aria-label={visible?`${item.name}, ${item.monster?item.monster.group:item.rarity}: read entry`:'Undiscovered entry: read notes'} onClick={()=>{indexScroll.current=scroll.current?.scrollTop??0;setEntry(item);}}><span className="journal-item-art" style={{color:visible?inkColor(item):undefined}}>{visible?<EntryArt entry={item}/>:<span className="journal-question" aria-hidden="true">?</span>}</span><strong style={{color:visible&&item.chapter==='spells'?inkColor(item):undefined}}>{visible?item.name:'???'}</strong></button>;})}</div></section>)}
    </>}
   </div>
   {!preview&&<footer className="journal-footer"><span>Your journey, remembered</span></footer>}
  </section>
 </div>,document.body);
}
