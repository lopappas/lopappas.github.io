import {RainbowLetters} from './SpellGrade';
import {practiceLesson} from './practiceLessons';
import {spellRarityClass} from './rarity';
import React,{useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {useDeveloperHold} from './Developer';
import {playUISound} from './sound';
import {SPELLS,isUpgradableSpell,type Spell,type SpellId} from './magic';
import {BOOK_TRANSITION_MS,GuideCooldown} from './guide';
import {spellbookColumns,spellName,spellUpgradePreview,spellUpgradeLines} from './spellbook';
import {upgradeDetails} from './upgradeDetails';
import {LessonText} from './LessonText';
import {MarkedSpellName,SpellEntry} from './SpellDetails';

type UpgradePage={selected:boolean;used:boolean;confirmed:boolean;celebrating:boolean;damageBonus:number;onConfirm:()=>void};
type Props={mindRune?:boolean;onLearn?:(spell:Spell)=>void;tutorial2?:import('./tutorial2').Tutorial2Controls;wonderful?:SpellId[];known:SpellId[];upgrades:Partial<Record<SpellId,number>>;reference:Spell;pageFlash:number;closing:boolean;inCombat?:boolean;openingDurationMs?:number;traceCooldown?:GuideCooldown;upgrade?:UpgradePage;onSelect:(spell:Spell)=>void;onClose:()=>void};
export function Spellbook({mindRune=false,wonderful=[],known,upgrades,reference,pageFlash,closing,inCombat=false,openingDurationMs=BOOK_TRANSITION_MS,traceCooldown,upgrade,onSelect,onClose,tutorial2,onLearn}:Props){
 const dialog=useRef<HTMLElement>(null),closeRef=useRef(onClose);closeRef.current=onClose;
 const level=upgrades[reference.id]??0,preview=upgrade?spellUpgradePreview(reference.id,upgrade.confirmed?Math.max(0,level-1):level,upgrade.damageBonus):null;
 const expandedUpgrades=useSyncExternalStore(upgradeDetails.subscribe,upgradeDetails.getSnapshot,()=>false);
 const [detailsExpanded,setDetailsExpanded]=useState(false);
 const [traceReady,setTraceReady]=useState(()=>!!traceCooldown?.isReady(performance.now()));
 useEffect(()=>{if(!inCombat||!traceCooldown)return;const update=()=>setTraceReady(traceCooldown.isReady(performance.now()));update();const timer=setInterval(update,100);return()=>clearInterval(timer);},[inCombat,traceCooldown]);
 useLayoutEffect(()=>{if(!inCombat)return;const modal=dialog.current!;const resize=()=>{modal.style.minHeight='';const height=modal.scrollHeight;modal.style.minHeight=`min(${Math.round(height*1.14)}px, calc(100svh - 32px))`;};resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[inCombat,reference.id,known.length,detailsExpanded]);
 const pagesDisabled=closing||!!upgrade?.confirmed;
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null,modal=dialog.current!;
  modal.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
  const key=(e:KeyboardEvent)=>{if(e.defaultPrevented)return;
   if(e.key==='Escape'){e.preventDefault();closeRef.current();}
   if(e.key==='Tab'){
    const items=Array.from(modal.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')),first=items[0],last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
  };
  window.addEventListener('keydown',key);return()=>{window.removeEventListener('keydown',key);if(previous?.isConnected)previous.focus();};
 },[]);
 return createPortal(<div className={`modal-backdrop book-backdrop${closing?' book-closing':''}`} style={{'--book-duration':`${closing?BOOK_TRANSITION_MS:openingDurationMs}ms`} as React.CSSProperties} onClick={onClose}>
  <section ref={dialog} inert={!!tutorial2&&(tutorial2.paused||tutorial2.blocking)} className={`book-modal${inCombat?' combat-spellbook':''}`} role="dialog" aria-modal="true" aria-label="Spellbook" onClick={e=>e.stopPropagation()}>
   <button disabled={!!tutorial2&&!tutorial2.canAction('close')} className="close-modal" onClick={onClose} aria-label="Close spellbook">×</button>
   <div className="book-elements" aria-label="Spells by element">{spellbookColumns(known).map(column=><section className="spell-column" key={column.element} aria-label={`${column.element} spells`} style={{'--element-color':column.color} as React.CSSProperties}>
    <h3><LessonText text={column.element}/></h3>{column.spells.map(spell=><button data-tutorial2-target={`spell-${spell.id}`} key={spell.id} aria-label={`${spellName(spell.id,upgrades[spell.id]??0)}, ${spell.rarity}`} className={`${spellRarityClass(spell.rarity)} ${reference.id===spell.id?'active':''}`} aria-pressed={reference.id===spell.id} disabled={!!tutorial2&&!tutorial2.canAction('select',spell.id)||pagesDisabled||!!upgrade&&!isUpgradableSpell(spell.id)} onClick={()=>onSelect(spell)}><span className="spell-name" style={{color:spell.color}}><MarkedSpellName name={spellName(spell.id,upgrades[spell.id]??0)} marked={wonderful.includes(spell.id)}/></span></button>)}
   </section>)}</div>
   <SpellEntry spell={reference} level={level} mindRune={mindRune} marked={wonderful.includes(reference.id)} sigilAction={()=>onSelect(reference)} sigilDisabled={pagesDisabled||!!tutorial2} sigilKey={pageFlash} celebrating={upgrade?.celebrating} expanded={detailsExpanded} onToggle={()=>setDetailsExpanded(v=>!v)} detailsDisabled={closing||!!tutorial2&&!tutorial2.freeCombat}/>
   {upgrade?<div className="upgrade-preview" aria-live="polite">{!upgrade.selected?<p>Choose a spell to upgrade.</p>:preview?<><strong style={{color:reference.color}}>{!upgrade.confirmed&&'Upgrade to '}<MarkedSpellName name={preview.nextName} marked={wonderful.includes(reference.id)}/></strong>{spellUpgradeLines(reference.id,preview,expandedUpgrades).map((line,i)=><p key={i}>{line}</p>)}</>:<p>Fully upgraded.</p>}</div>:null}
   {upgrade&&<button className="primary-small" disabled={closing||!upgrade.selected||upgrade.used||!preview} onClick={upgrade.onConfirm}>{upgrade.confirmed?'Upgraded!':'Confirm upgrade'}</button>}
   {onLearn?<div className="practice-book-actions"><button data-tutorial2-target="book-close" disabled={!!tutorial2&&!tutorial2.canAction('close')||closing} className={`${upgrade?'secondary-button upgrade-close':'primary-small'}${(inCombat&&traceReady&&!closing||upgrade?.confirmed)?' trace-ready':''}`} onClick={onClose}>{inCombat?'Ready':'Close'}</button>{onLearn&&practiceLesson(reference.id)&&<button className="primary-small practice-learn-button" disabled={closing} aria-label={`Learn to draw ${reference.name}`} onClick={()=>onLearn(reference)}><span className="grade-wonderful"><RainbowLetters text="Learn"/></span></button>}</div>:<button data-tutorial2-target="book-close" disabled={!!tutorial2&&!tutorial2.canAction('close')||closing} className={`${upgrade?'secondary-button upgrade-close':'primary-small'}${(inCombat&&traceReady&&!closing||upgrade?.confirmed)?' trace-ready':''}`} onClick={onClose}>{inCombat?'Ready':'Close'}</button>}
  </section>
 </div>,document.body);
}

type CampUpgrade={used:boolean;damageBonus:number;onConfirm:(spellId:SpellId)=>void};
export function TravelSpellbook({known,upgrades,upgrade,wonderful=[],mindRune=false}:{mindRune?:boolean;wonderful?:SpellId[];known:SpellId[];upgrades:Partial<Record<SpellId,number>>;upgrade?:CampUpgrade}){
 const [open,setOpen]=useState(false),[closing,setClosing]=useState(false),[reference,setReference]=useState(()=>SPELLS.find(s=>known.includes(s.id))!),[pageFlash,setPageFlash]=useState(0);
 const [selected,setSelected]=useState(false),[confirmed,setConfirmed]=useState(false),[celebrating,setCelebrating]=useState(false);
 const closingRef=useRef(false),commitRef=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|null>(null),celebrationTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);if(celebrationTimer.current)clearTimeout(celebrationTimer.current);},[]);
 function select(spell:Spell){if(closingRef.current||commitRef.current)return;setReference(spell);setSelected(true);setPageFlash(n=>n+1);}
 function close(){if(closingRef.current)return;closingRef.current=true;setClosing(true);timer.current=setTimeout(()=>{timer.current=null;setOpen(false);setClosing(false);closingRef.current=false;},BOOK_TRANSITION_MS);}
 function show(){if(open||closingRef.current||upgrade?.used)return;if(!known.includes(reference.id))setReference(SPELLS.find(s=>known.includes(s.id))!);commitRef.current=false;setSelected(false);setConfirmed(false);setCelebrating(false);setPageFlash(n=>n+1);setOpen(true);}
 function confirm(){if(!upgrade||!isUpgradableSpell(reference.id)||upgrade.used||!selected||closingRef.current||commitRef.current||(upgrades[reference.id]??0)>=1)return;commitRef.current=true;playUISound('upgrade');setConfirmed(true);setCelebrating(true);upgrade.onConfirm(reference.id);celebrationTimer.current=setTimeout(()=>{celebrationTimer.current=null;setCelebrating(false);},1400);}
 const developerHold=useDeveloperHold(show);
 return <><button className={upgrade?'camp-choice':'book-button'} disabled={!!upgrade?.used||!!upgrade&&known.every(id=>!isUpgradableSpell(id)||(upgrades[id]??0)>=1)} {...(upgrade?{onClick:show}:developerHold)} aria-label={upgrade?'Choose a spell to upgrade':'Open spellbook'}>{upgrade?<><strong>Upgrade</strong><small>Choose a spell in your spellbook</small></>:<><span aria-hidden="true">▤</span> Spellbook</>}</button>{open&&<Spellbook mindRune={mindRune} wonderful={wonderful} known={known} upgrades={upgrades} reference={reference} pageFlash={pageFlash} closing={closing} upgrade={upgrade?{selected,confirmed,celebrating,used:upgrade.used,damageBonus:upgrade.damageBonus,onConfirm:confirm}:undefined} onSelect={select} onClose={close}/>}</>;
}


