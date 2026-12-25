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
import {DEFAULT_WEIGHTED_PEN,weightedPen} from './weightedPen';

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
 const weighted=useSyncExternalStore(weightedPen.subscribe,weightedPen.getSnapshot,()=>DEFAULT_WEIGHTED_PEN);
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
  <button ref={trigger} className="icon-button settings-button" aria-label={combat?'Pause and open settings':'Open settings'} aria-haspopup="dialog" onClick={()=>{onOpen?.();setPage('settings');setOpen(true);}}>{combat?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h4v16H7zM14 4h4v16h-4z" fill="currentColor"/></svg>:<svg viewBox="0 0 256.001 256.001" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="8"><circle cx="128.001" cy="128" r="48"/><path d="M122.87262,44.15392,104.00314,30.006a7.99512,7.99512,0,0,0-7.17953-1.24562A103.351,103.351,0,0,0,79.881,35.77028a8.00254,8.00254,0,0,0-4.20618,5.96441L72.33914,65.08557q-1.90725,1.69062-3.73444,3.51677-1.82664,1.82662-3.51764,3.73543l-.00051.0004L41.73976,75.67684a7.99513,7.99513,0,0,0-5.95749,4.19591,103.351,103.351,0,0,0-7.02349,16.93693,8.00251,8.00251,0,0,0,1.24325,7.19169L44.1549,122.87164q-.15318,2.54408-.15392,5.12738,0,2.58326.154,5.1287l-.00008.00064L30.007,151.99783a7.99514,7.99514,0,0,0-1.24562,7.17954,103.35131,103.35131,0,0,0,7.00985,16.94257,8.00252,8.00252,0,0,0,5.96442,4.20618l23.35088,3.33571q1.69061,1.90725,3.51677,3.73445,1.82663,1.82663,3.73543,3.51764l.00039.00051,3.33868,23.34679a7.99512,7.99512,0,0,0,4.19591,5.95749,103.35135,103.35135,0,0,0,16.93692,7.02349,8.00254,8.00254,0,0,0,7.1917-1.24326l18.87027-14.15286Q125.4167,211.99926,128,212q2.58324,0,5.1287-.154l.00063.00008L151.99881,225.994a7.99514,7.99514,0,0,0,7.17954,1.24562,103.35049,103.35049,0,0,0,16.94257-7.00986,8.00251,8.00251,0,0,0,4.20618-5.96441l3.33571-23.35088q1.90725-1.69062,3.73445-3.51677,1.82663-1.82663,3.51764-3.73543l.0005-.0004,23.3468-3.33867a7.99513,7.99513,0,0,0,5.95748-4.19591,103.35186,103.35186,0,0,0,7.0235-16.93693,8.00252,8.00252,0,0,0-1.24326-7.19169l-14.15287-18.87027q.1532-2.54407.15393-5.12738,0-2.58326-.154-5.1287l.00008-.00064,14.14788-18.86947a7.99512,7.99512,0,0,0,1.24562-7.17954,103.35131,103.35131,0,0,0-7.00985-16.94257,8.00251,8.00251,0,0,0-5.96441-4.20618L190.9154,72.33817q-1.69061-1.90725-3.51676-3.73445-1.82664-1.82662-3.73544-3.51764l-.00039-.00051-3.33867-23.34679a7.99513,7.99513,0,0,0-4.19592-5.95749A103.35135,103.35135,0,0,0,159.1913,28.7578a8.00254,8.00254,0,0,0-7.1917,1.24326L133.12933,44.15392Q130.58527,44.00074,128.002,44q-2.58324,0-5.1287.154Z"/></svg>}</button>
  {open&&createPortal(page==='history'?<VersionHistory onExit={back}/>:page==='credits'?<Credits onExit={back}/>:
   <div className="modal-backdrop settings-backdrop" onClick={close}>
    <section ref={dialog} className="settings-notebook" role="dialog" aria-modal="true" aria-labelledby="settings-title" onClick={e=>e.stopPropagation()}>
     <div className="notebook-binding" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i}/>)}</div>
     <button className="close-modal" aria-label="Close settings" onClick={close}>×</button>
     <h2 id="settings-title">{pageTitles[page]}</h2>
     {page!=='settings'&&<button className="settings-back" onClick={back}>← Settings</button>}
     {page==='game'&&<div className="game-settings-options"><div>
      <button type="button" className="settings-toggle" role="switch" aria-checked={weighted} aria-describedby="weighted-pen-description" onClick={()=>weightedPen.setEnabled(!weighted)}>
       Weighted Pen <span aria-hidden="true">{weighted?'On':'Off'}</span>
      </button>
      <p id="weighted-pen-description" className="settings-toggle-description">Draw with a smoother, weightier pen that adjusts its thickness to your drawing speed.</p>
     </div><div>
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

