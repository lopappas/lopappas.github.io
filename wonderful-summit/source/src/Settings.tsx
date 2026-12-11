import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {Credits} from './Credits';
import {VersionHistory} from './VersionHistory';
import {audioPreferences,DEFAULT_AUDIO_PREFERENCES,loadAudioPreferences,type AudioPreferences} from './audioPreferences';
import {DEFAULT_SPELL_SCORING_BOOST,difficultSpellForgiveness,spellScoringBoost} from './spellScoringBoost';
import {actOneOnly} from './actOneOnly';
import {staleSpellCasts} from './staleSpellCasts';
import {upgradeDetails} from './upgradeDetails';
import {DEFAULT_GAMEPLAY_TIPS,gameplayTips} from './gameplayTips';
import {BOOSTED_SPELL_IDS,SPELLS} from './magic';
import {LessonText} from './LessonText';

type SettingsPage='settings'|'game'|'audio'|'history'|'credits';
const pageTitles={settings:'Settings',game:'Game Settings',audio:'Audio'};
const difficultSpellNames=BOOSTED_SPELL_IDS.map(id=>SPELLS.find(spell=>spell.id===id)!.name).join(', ');

export function SettingsButton({onOpen,onClose,combat=false}:{onOpen?:()=>void;onClose?:()=>void;combat?:boolean}){
 const [open,setOpen]=useState(false),[page,setPage]=useState<SettingsPage>('settings');
 const trigger=useRef<HTMLButtonElement>(null),dialog=useRef<HTMLElement>(null);
 const preferences=useSyncExternalStore(audioPreferences.subscribe,audioPreferences.getSnapshot,()=>DEFAULT_AUDIO_PREFERENCES);
 const boost=useSyncExternalStore(spellScoringBoost.subscribe,spellScoringBoost.getSnapshot,()=>DEFAULT_SPELL_SCORING_BOOST);
 const forgiveness=useSyncExternalStore(difficultSpellForgiveness.subscribe,difficultSpellForgiveness.getSnapshot,()=>false);
 const actOne=useSyncExternalStore(actOneOnly.subscribe,actOneOnly.getSnapshot,()=>true);
 const expandedUpgrades=useSyncExternalStore(upgradeDetails.subscribe,upgradeDetails.getSnapshot,()=>false);
 const tips=useSyncExternalStore(gameplayTips.subscribe,gameplayTips.getSnapshot,()=>DEFAULT_GAMEPLAY_TIPS);
 const stale=useSyncExternalStore(staleSpellCasts.subscribe,staleSpellCasts.getSnapshot,()=>false);
 useEffect(()=>loadAudioPreferences(),[]);
 function close(){setOpen(false);onClose?.();trigger.current?.focus({preventScroll:true});}
 useEffect(()=>{
  if(!open||page==='credits'||page==='history')return;
  const modal=dialog.current!;modal.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true});
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();close();}
   if(e.key==='Tab'){
    const items=Array.from(modal.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)')),first=items[0],last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
  };window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[open,page]);
 const back=()=>setPage('settings');
 return <>
  <button ref={trigger} className="icon-button settings-button" aria-label={combat?'Pause and open settings':'Open settings'} aria-haspopup="dialog" onClick={()=>{onOpen?.();setPage('settings');setOpen(true);}}>{combat?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h4v16H7zM14 4h4v16h-4z" fill="currentColor"/></svg>:<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 3 1-2h4l1 2 2 1 2-1 3 3-1 2 1 2 2 1v4l-2 1-1 2 1 2-3 3-2-1-2 1-1 2h-4l-1-2-2-1-2 1-3-3 1-2-1-2-2-1v-4l2-1 1-2-1-2 3-3 2 1z" transform="translate(2 1) scale(.8)" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>}</button>
  {open&&createPortal(page==='history'?<VersionHistory onExit={back}/>:page==='credits'?<Credits onExit={back}/>:
   <div className="modal-backdrop settings-backdrop" onClick={close}>
    <section ref={dialog} className="settings-notebook" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={e=>e.stopPropagation()}>
     <div className="notebook-binding" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i}/>)}</div>
     <button className="close-modal" aria-label="Close settings" onClick={close}>×</button>
     <h2 id="settings-title">{pageTitles[page]}</h2>
     {page!=='settings'&&<button className="settings-back" onClick={back}>← Settings</button>}
     {page==='game'&&<div className="game-settings-options"><div>
      <button type="button" className="settings-toggle" role="switch" aria-checked={tips} aria-describedby="gameplay-tips-description" onClick={()=>gameplayTips.setEnabled(!tips)}>
       Gameplay tips <span aria-hidden="true">{tips?'On':'Off'}</span>
      </button>
      <p id="gameplay-tips-description" className="settings-toggle-description">Introduce new enemies before combat. Boss encounters are excluded.</p>
     </div><div>
      <button type="button" className="settings-toggle" role="switch" aria-checked={actOne} aria-describedby="act-one-only-description" onClick={()=>actOneOnly.setEnabled(!actOne)}>
       Act 1 only <span aria-hidden="true">{actOne?'On':'Off'}</span>
      </button>
      <p id="act-one-only-description" className="settings-toggle-description">End the climb in victory after the Act 1 boss. Turn off to continue into Act 2. Changes apply while your climb is still in Act 1.</p>
     </div><div>
      <button type="button" className="settings-toggle" role="switch" aria-checked={boost} onClick={()=>spellScoringBoost.setEnabled(!boost)}>
       Spell Scoring Boost <span aria-hidden="true">{boost?'On':'Off'}</span>
      </button>
      <p className="settings-toggle-description">Applies to all successful drawn spells.</p>
     </div><div>
      <button type="button" className="settings-toggle" role="switch" aria-checked={forgiveness} aria-describedby="difficult-spell-list" onClick={()=>difficultSpellForgiveness.setEnabled(!forgiveness)}>
       Difficult Spell Forgiveness <span aria-hidden="true">{forgiveness?'On':'Off'}</span>
      </button>
      <p id="difficult-spell-list" className="settings-toggle-description"><LessonText text={difficultSpellNames}/></p>
     </div><div>
      <button type="button" className="settings-toggle" role="switch" aria-label="Stale Spell Casts" aria-checked={stale} aria-describedby="stale-spell-casts-description" onClick={()=>staleSpellCasts.setEnabled(!stale)}>
       Stale Spell Casts <span aria-hidden="true">{stale?'On':'Off'}</span>
      </button>
      <p id="stale-spell-casts-description" className="settings-toggle-description">From the fourth consecutive cast of the same spell, damage and knockback drop by 25% until you cast a different spell successfully.</p>
     </div><div>
      <button type="button" className="settings-toggle" role="switch" aria-label="Upgrade details" aria-checked={expandedUpgrades} aria-describedby="upgrade-details-description" onClick={()=>upgradeDetails.setEnabled(!expandedUpgrades)}>
       Upgrade details <span aria-hidden="true">{expandedUpgrades?'On':'Off'}</span>
      </button>
      <p id="upgrade-details-description" className="settings-toggle-description">Show expanded numerical details when upgrading a spell.</p>
     </div></div>}
     {page==='audio'&&<div className="audio-sliders">{([['master','Master volume'],['music','Music'],['effects','Sound effects']] as [keyof AudioPreferences,string][]).map(([key,label])=><label className="audio-slider" key={key}><span>{label}<output>{Math.round(preferences[key]*100)}%</output></span><input type="range" min="0" max="100" step="1" value={Math.round(preferences[key]*100)} aria-label={label} onChange={e=>audioPreferences.set(key,Number(e.currentTarget.value)/100)}/></label>)}</div>}
     {page==='settings'&&<div className="settings-menu">
      <button type="button" className="settings-menu-row" onClick={()=>setPage('game')}><span className="settings-menu-icon settings-rook" aria-hidden="true"/><span>Game</span><span aria-hidden="true">›</span></button>
      <button type="button" className="settings-menu-row" onClick={()=>setPage('audio')}><span className="settings-menu-icon" aria-hidden="true">♫</span><span>Audio</span><span aria-hidden="true">›</span></button>
      <button type="button" className="settings-menu-row" onClick={()=>setPage('history')}><span className="settings-menu-icon" aria-hidden="true">◷</span><span>Version History</span><span aria-hidden="true">›</span></button>
      <button type="button" className="settings-menu-row" onClick={()=>setPage('credits')}><span className="settings-menu-icon" aria-hidden="true">✧</span><span>Credits</span><span aria-hidden="true">›</span></button>
     </div>}
    </section>
   </div>,document.body)}
 </>;
}

