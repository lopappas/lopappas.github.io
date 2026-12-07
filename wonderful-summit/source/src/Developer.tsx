import {PerformanceControls,PerformanceMonitor} from './PerformanceMonitor';
import {RelicIcon} from './RelicIcon';
import {rarityClass,spellRarityClass} from './rarity';
import React,{createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {HoldGesture} from './holdGesture';
import {createPortal} from 'react-dom';
import {SPELLS} from './magic';
import {combatSpellColumns} from './combatTracePresentation';
import {POTIONS,POTION_IDS} from './battle';
import {RELICS} from './run';
import {actEncounters,trailAct,TRAIL_ACTS} from './trailActs';
import {TRAIL_EVENTS,type TrailEventId} from './events';
import {LessonText} from './LessonText';
import {parseDeveloperCommand,type DeveloperCommand} from './developerCommands';
type DeveloperTrail={onOpen:()=>void;canTravel:boolean;node:number;actOneOnly?:boolean;eventId?:TrailEventId};
type DeveloperTarget={execute:(command:DeveloperCommand)=>string|void;trail:()=>DeveloperTrail|undefined};
const spellGroups=combatSpellColumns(SPELLS.map(spell=>spell.id));
const quickActions=[
 {type:'gold',label:'+1000 gold',emoji:'🪙'},
 {type:'maxHealth',label:'999 max health',emoji:'❤️'},
 {type:'upgradeSpells',label:'Upgrade owned spells',emoji:'⬆️'},
] as const;
const successMessages:Record<DeveloperCommand['type'],string>={
 gold:'+1000 gold',maxHealth:'Health set to 999 / 999',upgradeSpells:'Owned spells upgraded',
 randomSpell:'Spell learned',randomRelic:'Relic acquired',randomBoss:'Boss rerolled',grantAllSpells:'All spells learned',spell:'Spell learned',potion:'Potion collected',travel:'Encounter selected',relic:'Relic acquired',
};
const Context=createContext<{allowed:boolean;open:()=>void;targets:Map<number,DeveloperTarget>;spellDetailsEnabled:boolean;spellScoringEnabled:boolean}|null>(null);
export function DeveloperProvider({children}:{children:ReactNode}){
 const allowed=true;
 const [spellDetailsEnabled,setSpellDetailsEnabled]=useState(false);
 const [spellScoringEnabled,setSpellScoringEnabled]=useState(false);
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [trail,setTrail]=useState<{act:(typeof TRAIL_ACTS)[number]['number'];actOneOnly?:boolean;eventId?:TrailEventId}|null>(null);
 const targets=useRef(new Map<number,DeveloperTarget>()),dialog=useRef<HTMLElement>(null);
 useEffect(()=>{if(!open)return;const previous=document.activeElement as HTMLElement|null;dialog.current?.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true});const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setOpen(false);}if(e.key==='Tab'){const items=Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[]),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}};window.addEventListener('keydown',key);return()=>{window.removeEventListener('keydown',key);if(previous?.isConnected)previous.focus({preventScroll:true});};},[open]);
 async function grant(command:DeveloperCommand){if(busy)return;setBusy(true);setMessage('');try{const verified=parseDeveloperCommand(command);if(!verified)throw new Error('Invalid command.');const target=[...targets.current.entries()].sort((a,b)=>b[0]-a[0])[0]?.[1];if(!target)throw new Error('No active game.');const response=target.execute(verified);if(verified.type==='travel'&&!response)setOpen(false);setMessage(response??successMessages[verified.type]);}catch(error){setMessage(error instanceof Error?error.message:'Please try again.');}finally{setBusy(false);}}
 function show(){
  const target=[...targets.current.entries()].sort((a,b)=>b[0]-a[0])[0]?.[1];
  const navigation=target?.trail();
  if(navigation?.canTravel){
   navigation.onOpen();
   setTrail({act:trailAct(navigation.node).number,actOneOnly:navigation.actOneOnly,eventId:navigation.eventId});
  }else setTrail(null);
  setMessage('');
  setOpen(true);
 }
 return <Context.Provider value={{allowed,open:show,targets:targets.current,spellDetailsEnabled,spellScoringEnabled}}>
  {children}<PerformanceMonitor/>
  {open&&allowed&&createPortal(<div className="modal-backdrop developer-backdrop" onClick={()=>setOpen(false)}>
   <section className="help-modal developer-panel" ref={dialog} role="dialog" aria-modal="true" aria-label="Developer panel" onClick={e=>e.stopPropagation()}>
    <button className="close-modal" onClick={()=>setOpen(false)} aria-label="Close developer panel">×</button>
    <div className="developer-content">
     <div className="developer-quick-actions">
      <PerformanceControls/>
      {quickActions.map(({type,label,emoji})=><button key={type} className="primary-small" title={label} aria-label={label} disabled={busy} onClick={()=>void grant({type})}><span aria-hidden="true">{emoji}</span></button>)}
     </div>
     <div className="developer-quick-actions developer-spell-actions">
      <button type="button" className="primary-small" disabled={busy} onClick={()=>void grant({type:'grantAllSpells'})}>Grant all spells</button>
      <button type="button" className="primary-small" aria-pressed={spellDetailsEnabled} onClick={()=>setSpellDetailsEnabled(enabled=>!enabled)}>Spell details</button>
      <button type="button" className="primary-small" aria-pressed={spellScoringEnabled} onClick={()=>setSpellScoringEnabled(enabled=>!enabled)}>Spell Scoring</button>
     </div>
     <div className="developer-quick-actions developer-spell-actions">
      <button type="button" className="primary-small" disabled={busy} onClick={()=>void grant({type:'randomSpell'})}>Random spell</button>
      <button type="button" className="primary-small" disabled={busy} onClick={()=>void grant({type:'randomRelic'})}>Random relic</button>
      <button type="button" className="primary-small" disabled={busy} onClick={()=>void grant({type:'randomBoss'})}>Rando boss</button>
     </div>
     <p className="developer-status" role="status">{message}</p>
     {trail&&<>
      <h3>Trail encounters</h3>
      <div className="developer-options">{actEncounters(TRAIL_ACTS[trail.act-1].start).map(({encounter,index})=>{
       const event=encounter.kind==='event'&&trail.eventId?TRAIL_EVENTS[trail.eventId]:null;
       return <button key={index} disabled={busy} onClick={()=>void grant({type:'travel',node:index})}>
        {index+1}. {encounter.name}{event&&<> <span role="img" aria-label={event.name}>{event.emoji}</span></>}
       </button>;
      })}</div>
      <div className="developer-options developer-trail-acts" role="group" aria-label="Trail act">
       {TRAIL_ACTS.filter(act=>!trail.actOneOnly||act.number===1).map(({number})=><button type="button" key={number} aria-pressed={trail.act===number} onClick={()=>setTrail({...trail,act:number})}>Act {number}</button>)}
      </div>
     </>}
     <h3>Spells</h3>
     {spellGroups.map(({element,spells})=><section key={element} aria-labelledby={`developer-spells-${element}`}>
      <h4 id={`developer-spells-${element}`}>{element}</h4>
      <div className="developer-options">{spells.map(s=><button key={s.id} className={spellRarityClass(s.rarity)} aria-label={`${s.name}, ${s.rarity}`} disabled={busy} onClick={()=>void grant({type:'spell',id:s.id})}><LessonText text={s.name}/></button>)}</div>
     </section>)}
     <h3>Potions</h3><div className="developer-options">{POTION_IDS.map(id=><button key={id} disabled={busy} onClick={()=>void grant({type:'potion',id})}>{POTIONS[id].icon} {POTIONS[id].name}</button>)}</div>
     <h3>Relics</h3><div className="developer-options">{Object.entries(RELICS).map(([id,r])=><button key={id} className={rarityClass(r.rarity)} aria-label={`${r.name}, ${r.rarity}`} disabled={busy} onClick={()=>void grant({type:'relic',id:id as keyof typeof RELICS})}><span><RelicIcon relic={id as keyof typeof RELICS}/> {r.name}</span><em className="rarity-label">{r.rarity}</em></button>)}</div>
    </div>
   </section>
  </div>,document.body)}
 </Context.Provider>;
}
export function useSpellDetailsEnabled(){return useContext(Context)?.spellDetailsEnabled??false;}
export function useSpellScoringEnabled(){return useContext(Context)?.spellScoringEnabled??false;}
export function useDeveloperTarget(handler:(command:DeveloperCommand)=>string|void,priority=0,options?:DeveloperTrail){const context=useContext(Context),ref=useRef(handler),optionsRef=useRef(options);ref.current=handler;optionsRef.current=options;const targets=context?.targets;useEffect(()=>{if(!targets)return;const target:DeveloperTarget={execute:c=>ref.current(c),trail:()=>optionsRef.current};targets.set(priority,target);return()=>{if(targets.get(priority)===target)targets.delete(priority);};},[targets,priority]);}
export function useDeveloperHold(onClick:()=>void){
 const context=useContext(Context),hold=useRef(new HoldGesture()),start=useRef({x:0,y:0});
 const cancel=()=>hold.current.cancel();
 useEffect(()=>cancel,[]);
 const begin=()=>{cancel();hold.current.consumed=false;if(context?.allowed)hold.current.start(context.open);};
 return {onClick:()=>{if(hold.current.click())onClick();},onPointerDown:(e:React.PointerEvent<HTMLButtonElement>)=>{if(!e.isPrimary||e.button!==0)return;start.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);begin();},onPointerMove:(e:React.PointerEvent)=>{if(Math.hypot(e.clientX-start.current.x,e.clientY-start.current.y)>12)cancel();},onPointerUp:cancel,onPointerCancel:cancel,onLostPointerCapture:cancel,onContextMenu:(e:React.MouseEvent)=>e.preventDefault(),onKeyDown:(e:React.KeyboardEvent)=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)begin();}},onKeyUp:(e:React.KeyboardEvent)=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();cancel();if(hold.current.click())onClick();}},onBlur:cancel};
}
