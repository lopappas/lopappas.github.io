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
// Clock and pen nib paths supplied from Font Awesome Free 7.3.1 (CC BY 4.0, Fonticons, Inc.).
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
     {page==='audio'&&<div className="audio-sliders"><div className="audio-mute-buttons" role="group" aria-label="Sound">
      <button type="button" className="settings-toggle" aria-pressed={!preferences.muted} onClick={()=>audioPreferences.setMuted(false)}>Sound on</button>
      <button type="button" className="settings-toggle" aria-pressed={preferences.muted} onClick={()=>audioPreferences.setMuted(true)}>Sound off</button>
     </div>{([['master','Master volume'],['music','Music'],['effects','Sound effects']] as [Exclude<keyof AudioPreferences,'muted'>,string][]).map(([key,label])=><label className="audio-slider" key={key}><span>{label}<output>{Math.round(preferences[key]*100)}%</output></span><input type="range" min="0" max="100" step="1" value={Math.round(preferences[key]*100)} aria-label={label} onChange={e=>audioPreferences.set(key,Number(e.currentTarget.value)/100)}/></label>)}</div>}
     {page==='settings'&&<div className="settings-menu">
      <button type="button" className="settings-menu-row" onClick={()=>setPage('game')}><span className="settings-menu-icon settings-rook" aria-hidden="true"/><span>Game</span><span aria-hidden="true">›</span></button>
      <button type="button" className="settings-menu-row" onClick={()=>setPage('audio')}><span className="settings-menu-icon" aria-hidden="true">♫</span><span>Audio</span><span aria-hidden="true">›</span></button>
      <button type="button" className="settings-menu-row" onClick={()=>setPage('history')}><span className="settings-menu-icon" aria-hidden="true"><svg viewBox="0 0 640 640" fill="currentColor" focusable="false"><path d="M528 320C528 434.9 434.9 528 320 528C205.1 528 112 434.9 112 320C112 205.1 205.1 112 320 112C434.9 112 528 205.1 528 320zM64 320C64 461.4 178.6 576 320 576C461.4 576 576 461.4 576 320C576 178.6 461.4 64 320 64C178.6 64 64 178.6 64 320zM296 184L296 320C296 328 300 335.5 306.7 340L402.7 404C413.7 411.4 428.6 408.4 436 397.3C443.4 386.2 440.4 371.4 429.3 364L344 307.2L344 184C344 170.7 333.3 160 320 160C306.7 160 296 170.7 296 184z"/></svg></span><span>Version History</span><span aria-hidden="true">›</span></button>
      <button type="button" className="settings-menu-row" onClick={()=>setPage('credits')}><span className="settings-menu-icon" aria-hidden="true"><svg viewBox="0 0 640 640" fill="currentColor" focusable="false"><path d="M432.5 82.3L382.4 132.4L507.7 257.7L557.8 207.6C579.7 185.7 579.7 150.3 557.8 128.4L511.7 82.3C489.8 60.4 454.4 60.4 432.5 82.3zM343.3 161.2L342.8 161.3L198.7 204.5C178.8 210.5 163 225.7 156.4 245.5L67.8 509.8C64.9 518.5 65.9 528 70.3 535.8L225.7 380.4C224.6 376.4 224.1 372.3 224.1 368C224.1 341.5 245.6 320 272.1 320C298.6 320 320.1 341.5 320.1 368C320.1 394.5 298.6 416 272.1 416C267.8 416 263.6 415.4 259.7 414.4L104.3 569.7C112.1 574.1 121.5 575.1 130.3 572.2L394.6 483.6C414.3 477 429.6 461.2 435.6 441.3L478.8 297.2L478.9 296.7L343.4 161.2z"/></svg></span><span>Credits</span><span aria-hidden="true">›</span></button>
     </div>}
    </section>
   </div>,document.body)}
 </>;
}

