import {playerMaxHealth,campHealingAmount} from './playerHealth';
import {HomeModeChoices} from './HomeModeChoices';
import {resizeInkCanvas,inkPixelRatio} from './inkCanvas';
import {weightedPen,WeightedPenCache,penSample,finishPenStroke} from './weightedPen';
import {playActIntro} from './actIntro';
import {actOneOnly} from './actOneOnly';
import {trailAct} from './trailActs';
import {PlayModeHeader,ActTrail} from './TrailMap';
import {notifyPotionsFull} from './PotionFullNotice';
import {SpellAcquireButton} from './SpellAcquireButton';
import {SpellOfferCard} from './SpellOfferCard';
import {HelpButton} from './HelpDialog';
import {MenuTutorial} from './MenuTutorial';
import {formatGameVersion} from './gameVersion';
import packageInfo from '../package.json';
import {RelicIcon} from './RelicIcon';
import {scheduleRelicAtlasPreload} from './relicAtlas';
import {Practice} from './Practice';
import {EncyclopediaButton} from './Encyclopedia';
import {recordDiscoveries,type Discoveries} from './encyclopedia';
import {PotionIcon} from './PotionIcon';
import {rarityClass,spellRarityClass} from './rarity';
import {SettingsButton} from './Settings';
import {RainbowLetters,SpellGrade} from './SpellGrade';
import {ForgottenCampsite} from './ForgottenCampsite';
import {HeartRock} from './HeartRock';
import {EndingDrawingReview} from './BestDrawing';
import {EndingSpellCards} from './EndingSpellCards';
import React,{useEffect,useId,useLayoutEffect,useRef,useState,useSyncExternalStore,type ComponentType} from 'react';
import {SPELLS,isCheckmark,type Spell,type Point} from './magic';
import {potionName,POTIONS,type Battle,type Potion} from './battle';
import {ACT_ONE_BOSS,bookWormBonus,runDamageBonus,chooseShopSpell,skipShopSpell,skipRewardSpell,markSpellsReviewed,runRobesBonus,selectTrailNode,unlockDeveloperTrail,castHeartRock,castTrailEvent,sealBottle,merchantDialogue,newRun,finishOpening,selectMode,returnToMenu,startRun,enterNode,finishBattle,claimGold,claimPotion,claimRelic,rewardsComplete,learnReward,leaveNode,buy,discardPotion,drinkTrailHealing,camp,potionCount,potionCapacity,RELICS,ROUTE,type Run,type RelicId,type Stock} from './run';
import {unlockSpellAudio,installSpellAudio,playSpellSound,playUISound,type UISound} from './sound';
import {TravelSpellbook} from './Spellbook';
import {LessonText,RelicDescription} from './LessonText';
import {TitleMountain,AuroraSky} from './TitleMountain';
import {SisterDialogue} from './SisterDialogue';
import {CombatRelics} from './CombatRelics';
import {RunScreenBody,showsTrailRelics} from './RunScreenBody';
import {BottleCapture} from './BottleCapture';
import {SeaMerchant} from './SeaMerchant';
import {RunPotions} from './RunPotions';
import {Tutorial2Session} from './Tutorial2Session';
import {useDeveloperTarget} from './Developer';
import {applyDeveloperCommand,developerGrantMessage} from './developerCommands';
import type {CombatProps} from './combatTypes';
function Icon({spell}:{spell:Spell}){return <svg className="run-sigil" viewBox="0 0 100 100" style={{color:spell.color}} aria-hidden="true"><path d={spell.path} fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/></svg>}

const CAMP_TENT_COLORS=[
 '#a0b698', // Sage green
 '#b8df8e', // Light green
 '#ed9dbb', // Pink
 '#ba9be4', // Purple
 '#ef7272', // Red
 '#79ace8', // Blue
 '#63c7bb', // Teal
 '#ffffff', // White
 '#f2aa6b', // Orange
 '#f7df76', // Yellow
 '#d8aa4d', // Gold
 '#c47a6b', // Brick red
 '#c4cbd2', // Silver
 '#b18b6d', // Brown
] as const;

// Tent path from Font Awesome Free 7.3.1, CC BY 4.0.
// Copyright 2026 Fonticons, Inc. https://fontawesome.com/license/free
function CampTent(){
 const [color]=useState(()=>CAMP_TENT_COLORS[Math.floor(Math.random()*CAMP_TENT_COLORS.length)]);
 return <svg className="camp-tent" viewBox="0 0 512 512" style={{color}} aria-hidden="true">
  <path fill="currentColor" d="M26.9 206.9L3.7 444.9C1.8 463.7 16.6 480 35.5 480l172.7 0c26.5 0 48-21.5 48-48l0-129c0-8.3 6.7-15 15-15 5.5 0 10.6 3 13.2 7.9l86.1 159c8.4 15.5 24.6 25.1 42.2 25.1l64.1 0c18.9 0 33.7-16.3 31.8-35.1L485.6 207.1c-1.9-19.6-12.8-37.3-29.5-47.8L280.9 48.3c-15.7-10-35.8-9.9-51.5 .1L56.1 159.2c-16.5 10.6-27.3 28.2-29.2 47.7z"/>
 </svg>;
}

function GoldIcon(){return <svg className="reward-coin-icon" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#e9bd50" stroke="#9f732e" strokeWidth="3"/><circle cx="24" cy="24" r="15" fill="none" stroke="#fff0ad" strokeWidth="2"/><path d="m24 13 7 11-7 11-7-11z" fill="#9f732e"/></svg>}
function Sister(){return <svg className="npc-art sister-art" viewBox="0 0 220 155" role="img" aria-label="Theodora, Filadora's older witch sister"><circle cx="110" cy="78" r="55" fill="#e3d0ac"/><path d="M78 65h63v55H78z" fill="#694b52"/><path d="M88 68h44v41H88z" fill="#e7be9c"/><path d="M79 109h62l16 38H63z" fill="#8ba792"/><path d="M61 60h99v13H61zM76 60l24-47h15l26 47z" fill="#7e6c9a"/><path d="M84 47h51v10H84z" fill="#cfb27a"/><circle cx="101" cy="86" r="2.5" fill="#33333c"/><circle cx="123" cy="86" r="2.5" fill="#33333c"/><path d="M106 97q7 7 13 0" stroke="#a46b75" strokeWidth="2" fill="none"/></svg>}
function StarterRelic({robesBonus,apprentice}:{robesBonus:number;apprentice:boolean}){
 const [showTheodora,setShowTheodora]=useState(false);
 const dialogueId=useId();
 return <>
  <div id={dialogueId} hidden={!showTheodora}>
   {showTheodora&&<>
    <figure className="sister-portrait"><figcaption className="sister-name">Theodora</figcaption><Sister/></figure>
    <SisterDialogue apprentice={apprentice} potionIcon={<PotionIcon potion="theodoraHeal"/>}/>
   </>}
  </div>
  <button type="button" className="theodora-reveal" aria-label={showTheodora?'Hide Theodora':'Reveal Theodora'} aria-expanded={showTheodora} aria-controls={dialogueId} onClick={()=>setShowTheodora(show=>!show)}><span aria-hidden="true">🔮</span></button>
  <section className="starter-robe"><h2>Filadora's starter relic</h2><CombatRelics variant="trail" relics={['filadoraRobes']} robesBonus={robesBonus}/></section>
 </>;
}
function Opening({onStart}:{onStart:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),points=useRef<Point[]>([]),pointer=useRef<number|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),done=useRef(false);
 const penCache=useRef(new WeightedPenCache());
 const [fading,setFading]=useState(false),[retry,setRetry]=useState(false),[ready,setReady]=useState(false);
 useEffect(()=>{const el=canvas.current!;const ro=new ResizeObserver(()=>{const r=el.getBoundingClientRect();resizeInkCanvas(el,r.width,r.height,devicePixelRatio);points.current=[];paint();});ro.observe(el);return()=>{ro.disconnect();if(timer.current)clearTimeout(timer.current);};},[]);
 const pos=(e:React.PointerEvent)=>{const r=canvas.current!.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
 function paint(){const el=canvas.current!,ctx=el.getContext('2d')!;ctx.clearRect(0,0,el.width,el.height);ctx.save();const ratio=inkPixelRatio(devicePixelRatio);ctx.scale(ratio,ratio);ctx.strokeStyle='#565168';ctx.fillStyle='#565168';ctx.lineWidth=4;ctx.lineJoin='round';ctx.lineCap='round';if(weightedPen.getSnapshot())penCache.current.paint(ctx,[points.current],pointer.current!==null?points.current:undefined,1,4);else{ctx.beginPath();points.current.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();}ctx.restore();}
 return <div className={`opening-screen${ready?' opening-ready':' opening-waiting'}${fading?' fading':''}`}><small className="opening-version">version {formatGameVersion(packageInfo.version)}</small><div className="opening-mountain"><span>☾</span><svg viewBox="0 -100 360 310" aria-hidden="true"><g transform="translate(-5 -15)"><AuroraSky/></g><g opacity=".65"><path d="M-30 210 170 10 390 210" fill="#72978a"/><path d="m170 10-52 52 32-9 26 14 9-20 31 10z" fill="#d9d9b9"/><path d="M-30 210 66 104l79 106 112-97 133 97" fill="#4a735b"/></g></svg><h1 aria-label="Witch of Wonder">Witch of<br/><strong>Wonder</strong></h1><p className="opening-tap-prompt grade-wonderful" aria-hidden="true"><RainbowLetters text="Tap anywhere to play"/></p></div><div className="opening-pad"><div className="opening-paper"><p className="opening-canvas-instruction" aria-hidden={!ready}><SpellGrade label={retry?'Try a simple checkmark':'Draw a checkmark to begin'}/></p><svg viewBox="0 0 100 100" className="check-example" aria-hidden="true"><path d="m18 52 22 22 44-52" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="3 4"/></svg><canvas ref={canvas} aria-label="Draw a checkmark to start" onPointerDown={e=>{if(!ready||done.current||!e.isPrimary||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);pointer.current=e.pointerId;points.current=[penSample(pos(e),e.timeStamp)];setRetry(false);paint();}} onPointerMove={e=>{if(pointer.current===e.pointerId){points.current.push(penSample(pos(e),e.timeStamp));paint();}}} onPointerUp={e=>{if(pointer.current!==e.pointerId)return;pointer.current=null;points.current.push(penSample(pos(e),e.timeStamp));finishPenStroke(points.current,e.timeStamp);paint();if(isCheckmark([points.current])){done.current=true;unlockSpellAudio();playSpellSound('start',100);setFading(true);timer.current=setTimeout(onStart,400);}else setRetry(true);}} onPointerCancel={()=>{pointer.current=null;points.current=[];paint();}} onLostPointerCapture={()=>{if(pointer.current!==null){pointer.current=null;paint();}}}/></div></div>{!ready&&<button className="opening-tap-target" aria-label="Tap anywhere to play" onClick={()=>{unlockSpellAudio();setReady(true);}}/>}</div>;
}
function stockOwned(run:Run,s:Stock){return s.kind==='randomSpell'?!SPELLS.some(spell=>!spell.developerOnly&&!run.spells.includes(spell.id)):s.kind==='spell'?run.spells.includes(s.item as Spell['id']):s.kind==='relic'?run.relics.includes(s.item as RelicId):false;}
// Scroll path from Font Awesome Free 7.3.1, CC BY 4.0.
function DustyScrollIcon(){return <svg className="run-sigil" viewBox="0 0 576 512" aria-hidden="true"><path fill="#E9DDBD" d="M0 112C0 70.5 31.6 36.4 72 32.4l0-.4 280 0c53 0 96 43 96 96l0 176-176 0c-39.8 0-72 32.2-72 72l0 60c0 24.3-19.7 44-44 44s-44-19.7-44-44l0-228-64 0c-26.5 0-48-21.5-48-48l0-48zM236.8 480c7.1-13.1 11.2-28.1 11.2-44l0-60c0-13.3 10.7-24 24-24l248 0c13.3 0 24 10.7 24 24l0 24c0 44.2-35.8 80-80 80l-227.2 0zM80 80c-17.7 0-32 14.3-32 32l0 48 64 0 0-48c0-17.7-14.3-32-32-32z"/></svg>;}
function stockName(s:Stock){return s.kind==='randomSpell'?'Dusty Scroll':s.kind==='spell'?SPELLS.find(x=>x.id===s.item)!.name:s.kind==='potion'?potionName(s.item as Potion):RELICS[s.item as RelicId].name;}
export function RunGame({Combat}:{Combat:ComponentType<CombatProps>}){
 const [modeSelection,setModeSelection]=useState(false);
 const [menuTour,setMenuTour]=useState<0|1|2|3|4|null>(null);
 const [practicing,setPracticing]=useState(false),[tutorial2Preview,setTutorial2Preview]=useState(()=>typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('tutorial')==='2');
 const [discoveries,setDiscoveries]=useState<Discoveries>({});
 const [run,setRun]=useState<Run>(()=>newRun()),[relic,setRelic]=useState<RelicId>('amber'),[replacingPotion,setReplacingPotion]=useState(false),[bottleReturning,setBottleReturning]=useState(false);
 const actOnePreference=useSyncExternalStore(actOneOnly.subscribe,actOneOnly.getSnapshot,()=>true);
 useEffect(()=>setRun(current=>current.node<=ACT_ONE_BOSS&&current.screen!=='complete'&&current.screen!=='defeat'&&current.actOneOnly!==actOnePreference?{...current,actOneOnly:actOnePreference}:current),[actOnePreference]);
 useEffect(()=>{if(run.screen!=='menu')setModeSelection(false);else scheduleRelicAtlasPreload();},[run.screen]);
 function runDeveloperCommand(command:Parameters<typeof applyDeveloperCommand>[1]){
  const next=applyDeveloperCommand(run,command);
  setRun(next);
  if(next===run&&command.type==='potion')return 'Purse is full.';
  if(next===run&&command.type==='travel')return run.actOneOnly&&command.node>ACT_ONE_BOSS?'Act 2 is unavailable while Act 1 only is enabled.':'Return to the trail and finish any bottle first.';
  return developerGrantMessage(run,next,command);
 }
 useDeveloperTarget(runDeveloperCommand,0,{canTravel:run.screen==='map'&&!run.pendingBottle,node:run.node,actOneOnly:run.actOneOnly,eventId:run.trailEventId??run.event?.id,onOpen:()=>setRun(unlockDeveloperTrail)});
 const contentRef=useRef<HTMLDivElement>(null),introducedActs=useRef(new Set<number>());
 const [introAct,setIntroAct]=useState<number|null>(null);
 const update=(fn:(r:Run)=>Run,sound?:UISound)=>{const next=fn(run);if(next===run)return;setRun(next);if(run.screen!=='battle'&&run.relics.includes('perfectedSphere')&&!next.relics.includes('perfectedSphere'))playUISound('shatter');else if(sound)playUISound(sound);};
 useEffect(()=>{if(!bottleReturning)return;const timer=setTimeout(()=>setBottleReturning(false),350);return()=>clearTimeout(timer);},[bottleReturning]);
 useEffect(()=>installSpellAudio(),[]);
 useEffect(()=>setDiscoveries(previous=>recordDiscoveries(previous,run)),[run.spells,run.relics,run.potions]);
 useEffect(()=>setReplacingPotion(false),[run.screen,run.node]);
 useLayoutEffect(()=>{
  if(['opening','menu','sister'].includes(run.screen))introducedActs.current.clear();
  setIntroAct(null);
  const content=contentRef.current;if(!content||run.screen!=='map'||run.pendingBottle)return;
  const act=trailAct(run.node);
  if(run.node===act.start&&!introducedActs.current.has(act.number)){
   introducedActs.current.add(act.number);content.scrollTop=0;setIntroAct(act.number);
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   return playActIntro(content,window,()=>setIntroAct(null),reduced);
  }
  // Return visits keep the existing current-node centering; only the trail scrolls.
  content.scrollTop=0;
  const center=()=>{const node=content.querySelector<HTMLElement>('.trail-node.current');if(!node)return;const area=content.getBoundingClientRect(),target=node.getBoundingClientRect();content.scrollTop=Math.max(0,Math.min(content.scrollHeight-content.clientHeight,content.scrollTop+target.top-area.top+(target.height-content.clientHeight)/2));};
  center();const frame=requestAnimationFrame(center);
  return()=>cancelAnimationFrame(frame);
 },[run.screen,run.node,run.pendingBottle]);

 const finishTutorial=()=>{setTutorial2Preview(false);setRun(returnToMenu());setMenuTour(0);};
 const stats=<div className="run-stats"><span className="run-stat" aria-label={`Health: ${run.health} out of ${playerMaxHealth(run)}`}>♡ {run.health}/{playerMaxHealth(run)}</span><RunPotions onDrinkHealing={id=>update(r=>drinkTrailHealing(r,id),'bottle')} visibleSlots key={`${run.screen}-${run.node}`} run={run} onDrop={(id,bottleIndex)=>update(r=>discardPotion(r,id,bottleIndex))}/><span className="run-stat" aria-label={`Gold: ${run.gold}`}>◈ {run.gold}</span></div>;
 if(run.pendingBottle)return <BottleCapture journey={run} stats={stats} known={run.spells} upgrades={run.upgrades} onSeal={spell=>{setBottleReturning(true);update(r=>sealBottle(r,spell));}}/>;
 if(tutorial2Preview)return <Tutorial2Session Combat={Combat} onComplete={finishTutorial} onExit={()=>{setTutorial2Preview(false);setRun(returnToMenu());}}/>;
 if(run.screen==='opening')return <main className="app opening-shell"><Opening onStart={()=>update(finishOpening)}/></main>;
 if(practicing)return <Practice Combat={Combat} onExit={()=>setPracticing(false)}/>;
 if(run.screen==='menu')return <main className={`app main-menu${modeSelection?' mode-selection':''}`} inert={menuTour!==null}><header className="topbar"><span className="brand">☾ Witch of Wonder</span><div className="header-actions"><SettingsButton/><HelpButton/></div></header><small className="menu-version">version {formatGameVersion(packageInfo.version)}</small><div className="menu-scene"><span className="menu-moon" aria-hidden="true">☾</span><h1 className="menu-title grade-wonderful" aria-label="Witch of Wonder"><span aria-hidden="true"><RainbowLetters text="Witch"/>{' ' }<RainbowLetters text="of" offset={6}/></span><br/><strong aria-hidden="true"><RainbowLetters text="Wonder" offset={8}/></strong></h1><TitleMountain/></div><footer className="screen-confirmation menu-actions" inert={modeSelection} aria-hidden={modeSelection}><button className="primary-small" onClick={()=>setModeSelection(true)}>Play</button><button className="secondary-button" onClick={()=>update(r=>selectMode(r,'tutorial'))}>Tutorial</button><button data-menu-tour="practice" className="secondary-button" onClick={()=>setPracticing(true)}>Practice</button><EncyclopediaButton discoveries={discoveries}/></footer>{modeSelection&&<HomeModeChoices onApprentice={()=>{const next=selectMode(run,'apprentice');setModeSelection(false);setRelic(next.keepsakeOffers[0]);update(()=>next);}} onExpert={()=>{const next=selectMode(run,'expert');setModeSelection(false);setRelic(next.keepsakeOffers[0]);update(()=>next);}} onBack={()=>{setModeSelection(false);requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.menu-actions .primary-small')?.focus({preventScroll:true}));}}/>}{menuTour!==null&&<MenuTutorial step={menuTour} onNext={()=>{if(menuTour!==4)setMenuTour(menuTour===0?1:menuTour===1?2:menuTour===2?3:4);else{setMenuTour(null);requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.menu-actions .primary-small')?.focus({preventScroll:true}));}}}/>}</main>;
 if(run.screen==='tutorial')return <Tutorial2Session Combat={Combat} onComplete={finishTutorial} onExit={()=>update(()=>returnToMenu())}/>;
 if(run.screen==='battle')return <Combat key={run.node} journey={run} onReviewReady={seen=>setRun(current=>markSpellsReviewed(current,seen))} onDeveloperCommand={runDeveloperCommand} onFinish={battle=>update(r=>finishBattle(r,battle))}/>;
 const showTrailRelics=showsTrailRelics(run.screen);
 const reward=run.reward,selectedRelic=run.keepsakeOffers.includes(relic)?relic:run.keepsakeOffers[0];
 const confirmation=run.screen==='sister'?{label:'Begin the climb',disabled:!selectedRelic,action:()=>update(r=>startRun({...r,actOneOnly:actOneOnly.getSnapshot()},selectedRelic))}
  :run.screen==='shop'?{label:'Continue',disabled:!!run.pendingSpellOffers?.length,action:()=>update(leaveNode)}
  :run.screen==='event'?{label:run.event?.id==='heartRock'||run.event?.outcome==='pending'?'Leave':'Continue',disabled:run.event?.outcome==='lit'&&!run.campUsed,action:()=>update(leaveNode)}
  :run.screen==='camp'?{label:'Continue',disabled:!run.campUsed,action:()=>update(leaveNode)}
  :run.screen==='rewards'&&reward?{label:'Continue',disabled:!rewardsComplete(reward),action:()=>update(leaveNode)}:null;

 return <main className={`app run-app${run.screen==='map'?` trail-act-${trailAct(run.node).number}`:showTrailRelics&&trailAct(run.node).number===2?' trail-relics-act-2':''}${bottleReturning?' bottle-returned':''}${confirmation?' has-confirmation':''}`}><header className="topbar"><PlayModeHeader run={run} showMap={run.screen!=='map'}/><div className="header-actions"><TravelSpellbook mindRune={run.relics.includes('mindRune')} wonderful={run.wonderfulSpells} known={run.spells} upgrades={run.upgrades}/><SettingsButton/><HelpButton/></div></header>{stats}<RunScreenBody run={run} contentRef={contentRef}>
 {run.screen==='sister'&&<section className="run-panel"><StarterRelic apprentice={run.playMode==='apprentice'} robesBonus={runRobesBonus(run)}/><h2>Choose a keepsake:</h2><div className="choice-list">{run.keepsakeOffers.map(id=><button key={id} className={`${rarityClass(RELICS[id].rarity)}${selectedRelic===id?' selected':''}`} aria-label={`${RELICS[id].name}, ${RELICS[id].rarity}`} onClick={()=>setRelic(id)}><b><RelicIcon relic={id}/> {RELICS[id].name}</b><em className="rarity-label">{RELICS[id].rarity}</em><small><RelicDescription text={RELICS[id].description}/></small></button>)}</div></section>}
 {run.screen==='map'&&<ActTrail run={run} highlightFinal={introAct===trailAct(run.node).number} onSelect={i=>update(r=>selectTrailNode(r,i))}/>}
 {run.screen==='rewards'&&reward&&<section className="run-panel">
  <h1 className="reward-title">Clearing complete</h1>
  <div className="reward-pickups">
   <button className="reward-pickup gold-pickup" disabled={reward.goldClaimed} onClick={()=>update(claimGold,'coin')} aria-label={`${reward.goldClaimed?'Collected':'Collect'} ${reward.gold} gold`}><GoldIcon/><span><strong>{reward.gold} gold</strong><small>{reward.goldClaimed?'Collected ✓':'Collect'}</small></span></button>
   {reward.potion&&<button className={`reward-pickup potion-pickup potion-${reward.potion}`} disabled={reward.potionStatus!=='pending'} onClick={()=>{if(potionCount(run)>=potionCapacity(run)){notifyPotionsFull();setReplacingPotion(true);}else update(r=>claimPotion(r),'bottle');}} aria-label={`${reward.potionStatus==='pending'?'Collect':reward.potionStatus==='collected'?'Collected':'Left'} ${potionName(reward.potion)}`}><PotionIcon potion={reward.potion}/><span><strong>{potionName(reward.potion)}</strong><span className="reward-potion-description">
    <small className={reward.potionStatus!=='pending'?'reward-potion-description-reserve':undefined} aria-hidden={reward.potionStatus!=='pending'||undefined}>{POTIONS[reward.potion].detail}</small>
    {reward.potionStatus!=='pending'&&<small>{reward.potionStatus==='collected'?'Collected ✔️':'Left behind'}</small>}
   </span></span></button>}
   {reward.relic&&<button className={`reward-pickup relic-pickup ${rarityClass(RELICS[reward.relic].rarity)}`} aria-label={`${RELICS[reward.relic].name}, ${RELICS[reward.relic].rarity} relic${reward.relicClaimed?', collected':''}`} disabled={reward.relicClaimed} onClick={()=>update(claimRelic,'stone')}><span className="relic-pickup-icon" aria-hidden="true"><RelicIcon relic={reward.relic}/></span><span><strong>{RELICS[reward.relic].name}</strong><em className="rarity-label">{RELICS[reward.relic].rarity} relic</em><small>{reward.relicClaimed?(reward.relic==='glitterPowder'&&run.glitterUpgradedSpell?<LessonText text={`Upgraded ${SPELLS.find(s=>s.id===run.glitterUpgradedSpell)!.name} ✓`}/>:'Collected ✓'):<RelicDescription text={RELICS[reward.relic].description}/>}</small></span></button>}
  </div>
  {reward.potion&&reward.potionStatus==='pending'&&<>
   {replacingPotion&&potionCount(run)>=potionCapacity(run)&&<><p>Your purse is full. Replace a potion.</p><div className="choice-list">{(Object.keys(POTIONS) as Potion[]).filter(id=>(run.potions[id]??0)>0).map(id=><button key={id} onClick={()=>update(r=>claimPotion(r,id),'bottle')}>Replace {POTIONS[id].name}</button>)}</div></>}
  </>}
  {reward.offers.length>0&&<SpellChoices mindRune={run.relics.includes('mindRune')} offers={reward.offers} selected={reward.learned} skipped={reward.spellSkipped} onChoose={id=>update(r=>learnReward(r,id),'learn')} onSkip={()=>update(skipRewardSpell)}/>}
 </section>}
 {run.screen==='shop'&&<section className="run-panel"><h1 className="merchant-name">Sea Merchant</h1><SeaMerchant purseExpanded={run.relics.includes('birkinStock')}/><p className="dialogue">“{merchantDialogue(run.node)}”</p>{run.pendingSpellOffers?.length?<SpellChoices mindRune={run.relics.includes('mindRune')} offers={run.pendingSpellOffers} onChoose={id=>update(r=>chooseShopSpell(r,id),'learn')} onSkip={()=>update(skipShopSpell)}/>:<div className="shop-stock">{run.stock.map(item=><SpellAcquireButton spell={item.kind==='spell'?SPELLS.find(s=>s.id===item.item):undefined} acquired={item.sold} key={item.id} className={`shop-item ${item.kind==='relic'?rarityClass(RELICS[item.item as RelicId].rarity):item.kind==='spell'?spellRarityClass(SPELLS.find(s=>s.id===item.item)!.rarity):''}`} aria-label={`${stockName(item)}${item.kind==='relic'?', '+RELICS[item.item as RelicId].rarity:item.kind==='spell'?', '+SPELLS.find(s=>s.id===item.item)!.rarity:''}, ${item.sold?'bought':item.price+' gold'}`} disabled={item.sold||stockOwned(run,item)||run.gold<item.price} onAcquire={()=>{if(item.kind==='potion'&&potionCount(run)>=potionCapacity(run)){notifyPotionsFull();return;}update(r=>buy(r,item.id),item.kind==='potion'?'bottle':item.kind==='spell'?'learn':'stone');}}>{item.kind==='spell'&&<em className="rarity-label">{SPELLS.find(s=>s.id===item.item)!.rarity}</em>}<span>{item.kind==='randomSpell'?<DustyScrollIcon/>:item.kind==='spell'?<Icon spell={SPELLS.find(s=>s.id===item.item)!}/>:item.kind==='relic'?<RelicIcon relic={item.item as RelicId}/>:item.item==='stellar'?<PotionIcon potion="stellar"/>:POTIONS[item.item as Potion].icon}</span><strong><LessonText text={stockName(item)}/></strong>{item.kind==='relic'&&<em className="rarity-label">{RELICS[item.item as RelicId].rarity}</em>}<small><LessonText text={item.kind==='randomSpell'?'Learn a new spell.':item.kind==='spell'?SPELLS.find(s=>s.id===item.item)!.description:item.kind==='relic'?RELICS[item.item as RelicId].description:POTIONS[item.item as Potion].detail}/></small><b>{item.sold?(item.item==='glitterPowder'&&run.glitterUpgradedSpell?<LessonText text={`Upgraded ${SPELLS.find(s=>s.id===run.glitterUpgradedSpell)!.name} ✓`}/>:'Bought'):stockOwned(run,item)?(item.kind==='randomSpell'?'All spells learned':'Already owned'):`${item.price} gold`}</b></SpellAcquireButton>)}</div>}</section>}
 {run.screen==='event'&&run.event?.id==='heartRock'&&<HeartRock event={run.event} onCast={quality=>update(r=>castHeartRock(r,quality))}/>}
 {run.screen==='event'&&run.event?.id==='forgottenCampsite'&&<ForgottenCampsite run={run} onCast={(id,quality,drawing)=>update(r=>castTrailEvent(r,id,quality,drawing))} onRest={()=>update(r=>camp(r),'rest')} onUpgrade={id=>update(r=>camp(r,id))}/>}
 {run.screen==='camp'&&<section className="run-panel"><CampTent/><h1>{ROUTE[run.node].name}</h1><p>Belladora lays down by the fire and takes a quick nap.</p><button className="camp-choice" disabled={run.campUsed} onClick={()=>update(r=>camp(r),'rest')}><strong>Rest</strong><small>Restore 35% of max health ({campHealingAmount(run)} HP)</small></button><TravelSpellbook mindRune={run.relics.includes('mindRune')} wonderful={run.wonderfulSpells} known={run.spells} upgrades={run.upgrades} upgrade={{used:run.campUsed,damageBonus:runDamageBonus(run),onConfirm:id=>update(r=>camp(r,id))}}/>{run.campRestMessage&&<p className="collected">{run.campRestMessage}</p>}</section>}
 {(run.screen==='complete'||run.screen==='defeat')&&<section className="run-panel ending" aria-label={run.screen==='complete'?'Climb complete':'Climb ended in defeat'}>{run.screen==='complete'&&run.actOneOnly&&<><h1>Victory!</h1><p role="status">Act 1 complete — The Summit Skirt</p></>}<EndingDrawingReview best={run.bestDrawing} worst={run.worstDrawing} known={run.spells} scope={run.screen==='complete'?'act':'run'}/><div className="ending-relics" aria-label="Relics collected this run"><h2 className="ending-collection-title">Relics</h2><CombatRelics bookWormDamageBonus={bookWormBonus(run)} relics={run.relics} glitterUpgradedSpell={run.glitterUpgradedSpell} variant="trail" robesBonus={runRobesBonus(run)} broken={run.shaleContacts>=3?['impossibleShale']:[]}/></div><EndingSpellCards known={run.spells} upgrades={run.upgrades} wonderful={run.wonderfulSpells}/><button className="primary-small" onClick={()=>{setRun(newRun());setRelic('amber');}}>New run</button></section>}
 </RunScreenBody>{confirmation&&<footer className="screen-confirmation" aria-label="Climb confirmation"><button className="primary-small" disabled={confirmation.disabled} onClick={()=>{confirmation.action();}}>{confirmation.label}</button></footer>}</main>;
}


function SpellChoices({mindRune=false,offers,selected,skipped,onChoose,onSkip}:{mindRune?:boolean;offers:Spell['id'][];selected?:Spell['id']|null;skipped?:boolean;onChoose:(id:Spell['id'])=>void;onSkip:()=>void}){
 const done=!!selected||!!skipped;
 return <section className="spell-offer-choice" aria-label="Choose a spell"><h2><span className="spell-hold-label spell-hold-reminder"><span>Hold</span><span className="grade-wonderful spell-hold-wonderful" aria-hidden="true"><RainbowLetters text="Hold"/></span></span> to learn a spell</h2><div className="reward-spells">{offers.map(id=>{const spell=SPELLS.find(s=>s.id===id)!;return <SpellOfferCard spell={spell} mindRune={mindRune} selected={selected===id} disabled={done} key={id} onAcquire={()=>onChoose(id)}/>;})}</div><button className="skip-spell-button" disabled={done} onClick={onSkip}>{skipped?'Skipped':'Skip'}</button></section>;
}

