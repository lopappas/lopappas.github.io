import {ghostHandResult} from './ghostHandResult';
import {isUpgradableSpell} from './magic';
import {playerMaxHealth} from './playerHealth';
import {constellationBonus} from './constellation';
import {combatTraceScale,traceSize,traceStrokeWidth} from './combatTracePresentation';
import {traceViewBox} from './traceLayout';
import {CooldownBadges} from './CooldownBadges';
import {orderedActiveCooldowns} from './cooldownQueue';
import {CanvasTraceControls} from './CanvasTraceControls';
import {SpellScoringControls,SpellScoringInk,useSpellScoring} from './SpellScoring';
import {GHOST_HAND_AFTERGLOW_SECONDS} from './battle';
import {GhostHandDrawing} from './GhostHandDrawing';
import {CombatTraceArt} from './CombatTraceArt';
import {CombatTrace} from './combatTrace';
import {CombatSpells} from './CombatSpells';
import {resizeInkCanvas} from './inkCanvas';
import {DrawingPresentation,CanvasLayout,inkControlBand} from './drawingPresentation';
import {InkMeter,DrawingFrame,ChargeTrack} from './DrawingIndicators';
import {FrameBatch} from './frameBatch';
import {useActiveFrame} from './useActiveFrame';
import {performanceMetrics} from './performanceMetrics';
import {CAST_TRANSITION_MS} from './inkVisuals';
import {PlayModeHeader} from './TrailMap';
import {notifyPotionsFull} from './PotionFullNotice';
import {LessonTips} from './LessonTips';
import {PracticeLesson} from './PracticeLesson';
import {practiceLesson} from './practiceLessons';
import {HelpDialog} from './HelpDialog';
import {useSpellInk} from './useSpellInk';
import {penSample,preservePenTiming,finishPenStroke} from './weightedPen';
import {rarityClass} from './rarity';
import {OpeningSpellReview} from './OpeningSpellReview';
import {EnemyIntroduction} from './EnemyIntroduction';
import {encounterEnemyIntroductions,pendingEnemyIntroductions,type EnemyIntroduction as Introduction} from './enemyIntroductions';
import {gameplayTips} from './gameplayTips';
import {combatOpening} from './combatOpening';
import {RelicIcon} from './RelicIcon';
import {CombatPotionArt} from './PotionIcon';
import {newPracticeBattle,restoreScarecrow,practiceDamage,stepPracticeBattle,practiceEffects} from './practice';
import './practice.css';
import {SettingsButton} from './Settings';
import {worstDrawing,bestDrawing,snapshotDrawing} from './drawings';
import {bufferStrokePoint} from './strokeInput';
import {createPortal} from 'react-dom';
import {BottleCapture} from './BottleCapture';
import React,{useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import '@fontsource/fredoka/latin-400.css';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import {ambiguousSpells,applyRecognitionBonus,SPELLS,recognize,grade,gradeDrawnCast,power,inkCost,inkCapacity,castChargeProgress,castHoldMs,REFILL_MS,refillDurationMs,refillInk,type Point,type Strokes,type Spell,type SpellId,type SpellScoringAnalysis} from './magic';
import {spellScoringOptions} from './spellScoringBoost';
import {staleSpellCasts} from './staleSpellCasts';
import {Tutorial2Trace} from './Tutorial2Trace';
import {AnimatedWorld} from './AnimatedWorld';
import {BattlePresentation} from './battlePresentation';
import {isGuardianSpell,type GuardianSpell} from './guardian';
import {SPELL_COOLDOWNS,spellCastBlockReason,amuletDamageMultiplier,guardianCastDamageBonus,cloverAccuracyBonus,staleMultiplier,spellCooldownRemaining,robesBonus,cloverReady,relicAccuracyBonus,effectiveAccuracy,prepareRelicCast,releaseMultiplier,bogTickDamage,midnightBonus,midnightGlowLevel,fizzleSpell,newBattle,stepBattle,potionImpactIds,launchGradedSpell,spellTarget,nearestEnemy,spellDamage,shroomyTickDamage,toxicTwigCastPreview,toxicTwigTotalDamage,firestormTickDamage,drinkPotion,ENCOUNTERS,potionRarity,potionName,POTIONS,type Potion,type Encounter,type Battle} from './battle';
import {spellAmbience,shouldPlaySpellArrival} from './spellAmbience';
import {stopSpellAmbience,setSpellAmbience,unlockSpellAudio,playSpellSound,playUISound,spellCastSound,guardianAttackCues,eruptionJustBurst,constellationJustBurst,playGoblinKingAudio} from './sound';
import {LessonText,RelicDescription} from './LessonText';
import {RainbowLetters,SpellGrade} from './SpellGrade';
import {useDeveloperHold,useDeveloperTarget,useSpellDetailsEnabled,useSpellScoringEnabled} from './Developer';
import {CombatRelics} from './CombatRelics';
import {bookWormBonus,combatRelicIds,battleForRun,potionSlots,potionCapacity,RELICS} from './run';
import type {CombatProps} from './combatTypes';
import './style.css';
function Sigil({spell}:{spell:Spell}){return <svg viewBox={traceViewBox(spell.strokes)} aria-hidden="true" style={isGuardianSpell(spell.id)?traceSize(combatTraceScale(spell.id)):undefined}><path d={spell.path} fill="none" stroke="currentColor" strokeWidth={traceStrokeWidth(spell.id,4)} strokeLinecap="round" strokeLinejoin="round"/></svg>}
const RESUME_STEP_MS=1000/1.33;
function SpellTraceButtonLabel({presentation,trace}:{presentation:BattlePresentation;trace:React.RefObject<CombatTrace>}){
 const getProgress=()=>trace.current.buttonProgress(presentation.getSnapshot().time);
 const progress=useSyncExternalStore(presentation.subscribe,getProgress,getProgress);
 const ready=progress>=1;
 const [pulse,setPulse]=useState(0);
 useEffect(()=>{
  if(!ready)return;
  const timer=setInterval(()=>setPulse(count=>count+1),12000);
  return()=>clearInterval(timer);
 },[ready]);
 return <>
  {!ready&&<span aria-hidden="true" className="spell-trace-loading" style={{width:`${Math.max(0,progress)*100}%`}}/>}
  <span key={pulse} className={`spell-button-label${ready?' grade-beautiful':''}${ready&&pulse?' spell-button-pulse':''}`} title={ready?'Spell trace ready':'Spell trace recharging'}>
   <span className="spell-button-label-width" aria-hidden="true">Spells</span>
   <span className="spell-button-label-text">{ready?<RainbowLetters text="Spells" tone="beautiful"/>:'Spells'}</span>
  </span>
 </>;
}
function TraceDurationClock({presentation,trace}:{presentation:BattlePresentation;trace:React.RefObject<CombatTrace>}){
 const getFraction=()=>trace.current.durationFraction(presentation.getSnapshot().time);
 const fraction=useSyncExternalStore(presentation.subscribe,getFraction,getFraction);
 if(!fraction)return null;
 return <svg className="trace-duration-clock" viewBox="0 0 24 24" role="img" aria-label="Spell trace time remaining">
  <circle cx="12" cy="12" r="11" fill="#efe4c5" stroke="#8c72a2" strokeWidth="1.5"/>
  <circle cx="12" cy="12" r="4.5" pathLength="1" stroke="#8060a5" strokeWidth="9" strokeDasharray={`${fraction} 1`} transform="rotate(-90 12 12)" fill="none"/>
 </svg>;
}
function guardianPreview(battle:Battle,id:GuardianSpell,quality:number,inkUsed:number){
 const target=spellTarget(battle,id)??{element:'Neutral' as const};
 const bonus=guardianCastDamageBonus(battle,id,quality,inkUsed),upgrade=battle.upgrades[id]??0;
 const damage=id==='shroomy'?shroomyTickDamage(target,quality,bonus,upgrade,battle.time)
  :spellDamage(target,quality,id,bonus,upgrade,battle.time);
 return Number(damage.toFixed(2));
}
type Result={assisted?:boolean;goldGain?:number;rawQuality?:number;name:string;quality:number;power:number;success:boolean;detail:string;color:string};
export function Combat({journey,onFinish,onDeveloperCommand,practice,onReviewReady,tutorial2}:CombatProps){
 const showSpellDetails=useSpellDetailsEnabled();
 const [fizzleDetails,setFizzleDetails]=useState<Spell[]|null>(null);
 useEffect(()=>{
  if(!showSpellDetails){setFizzleDetails(null);return;}
  if(!fizzleDetails)return;
  const timer=setTimeout(()=>setFizzleDetails(null),3500);
  return()=>clearTimeout(timer);
 },[showSpellDetails,fizzleDetails]);
 const maxInk=inkCapacity(journey.relics.includes('feather'));
 const [drawingSignals]=useState(()=>new DrawingPresentation(maxInk));
 const [drawingBatch]=useState(()=>new FrameBatch(cb=>requestAnimationFrame(cb),id=>cancelAnimationFrame(id)));
 useEffect(()=>()=>drawingBatch.clear(),[drawingBatch]);
 const pendingTutorial2Cast=useRef<import('./tutorial2Fire').Tutorial2CastOutcome|null>(null);
 const tutorial2Ref=useRef(tutorial2);tutorial2Ref.current=tutorial2;
 const practiceRef=useRef(practice),patrolDirection=useRef<1|-1>(-1);practiceRef.current=practice;
 const [closePractice,setClosePractice]=useState(false),closePracticeRef=useRef(false);closePracticeRef.current=closePractice;
 const [practiceStats,setPracticeStats]=useState({total:0,last:0});
 const [capturePotion,setCapturePotion]=useState(false);
 const [castBlockMessage,setCastBlockMessage]=useState('');
 const cooldownFeedbackSerial=useRef(0);
 const [cooldownFeedback,setCooldownFeedback]=useState<{spellId:SpellId;serial:number}|null>(null);
 const [cooldownNotice,setCooldownNotice]=useState(0),[staleCast,setStaleCast]=useState(false),[staleNotice,setStaleNotice]=useState(0);
 useEffect(()=>{if(!staleNotice)return;const timer=setTimeout(()=>setStaleNotice(0),975);return()=>clearTimeout(timer);},[staleNotice]);
 useEffect(()=>{if(!cooldownNotice)return;const timer=setTimeout(()=>setCooldownNotice(0),2200);return()=>clearTimeout(timer);},[cooldownNotice]);
 const [reviewReady,setReviewReady]=useState(!!practice||!!tutorial2);
 const opening=combatOpening(reviewReady);
 const [enemyIntroQueue,setEnemyIntroQueue]=useState<Introduction[]>([]);
 const [pauseMenuOpen,setPauseMenuOpen]=useState(false),[resumeCount,setResumeCount]=useState(0);
 const [learning,setLearning]=useState<{spell:Spell;serial:number}|null>(null),[learningDemo,setLearningDemo]=useState(false);
 const learningDemoRef=useRef(false);learningDemoRef.current=learningDemo;
 const paused=opening.blocked||pauseMenuOpen||resumeCount>0||capturePotion||!!tutorial2?.paused||!!tutorial2?.blocking,pausedRef=useRef(paused);pausedRef.current=paused;
 function canAct(action:import('./battle').Potion|'book'|'draw'|'clear'|'cast'|'refill'){const t2=tutorial2Ref.current;return !pausedRef.current&&(!battleRef.current.ghostHand||battleRef.current.ghostHand.cast)&&!battleRef.current.kingRetreat&&!(learningDemoRef.current&&['draw','cast'].includes(action))&&(!t2||['book','draw','clear','cast','refill','heal'].includes(action)&&t2.canAction(action as 'book'|'draw'|'clear'|'cast'|'refill'|'heal'));}

 const settingsPauseRef=useRef(false);settingsPauseRef.current=pauseMenuOpen||resumeCount>0;
 useEffect(()=>{if(pauseMenuOpen||resumeCount<=0)return;let last=performance.now(),elapsed=0;const timer=setInterval(()=>{const now=performance.now();if(!document.hidden)elapsed+=now-last;last=now;setResumeCount(Math.max(0,3-Math.floor(elapsed/RESUME_STEP_MS)));},20);return()=>clearInterval(timer);},[pauseMenuOpen,resumeCount>0]);
 const canvas=useRef<HTMLCanvasElement>(null),strokes=useRef<Strokes>([]),inkSpent=useRef(0),active=useRef<number|null>(null),pendingStroke=useRef<Point[]|null>(null),inkRef=useRef(maxInk),hold=useRef<{start:number;id:number}|null>(null),reloadTimer=useRef<ReturnType<typeof setTimeout>|null>(null),launchTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const [ink,setInkState]=useState(maxInk),[reload,setReload]=useState(false),[charge,setChargeState]=useState(0),[launch,setLaunch]=useState(false),[hasDrawing,setHasDrawing]=useState(false),[book,setBook]=useState(false),[help,setHelp]=useState(false),[result,setResult]=useState<Result|null>(null),[burst,setBurst]=useState(0),[fizzles,setFizzles]=useState(0);
 const [midnightGlow,setMidnightGlow]=useState<ReturnType<typeof midnightGlowLevel>>(0);
 const scoringEnabled=useSpellScoringEnabled()&&!tutorial2;
 const scoringVisible=!book&&!help&&!paused&&!learningDemo&&!reload;
 const scoring=useSpellScoring(scoringEnabled,strokes,scoringVisible);
 const [canvasLayout]=useState(()=>new CanvasLayout(()=>canvas.current!.getBoundingClientRect()));
 function setInk(value:number){const changed=inkControlBand(value,maxInk)!==inkControlBand(drawingSignals.getInk(),maxInk);drawingSignals.setInk(value);if(changed)setInkState(value);}
 function setCharge(value:number){const changed=(value>0)!==(drawingSignals.getCharge()>0);drawingSignals.setCharge(value);if(changed)setChargeState(value>0?1:0);paint();}
 const staleSpellsEnabled=useSyncExternalStore(staleSpellCasts.subscribe,staleSpellCasts.getSnapshot,()=>false);
 const [battle,setBattle]=useState<Battle>(()=>({
  ...(tutorial2?structuredClone(tutorial2.initialBattle):practice?newPracticeBattle(journey):battleForRun(journey)),
  staleSpellsEnabled,
 }));

 const [encounterIntroductions]=useState(()=>practice||tutorial2?[]:encounterEnemyIntroductions(battle));
 function completeOpening(){
  setReviewReady(true);
  onReviewReady?.(encounterIntroductions.map(intro=>intro.id));
 }
 function afterSpellReview(){
  const pending=pendingEnemyIntroductions(encounterIntroductions,journey.seenEnemyTips??[],gameplayTips.getSnapshot());
  if(pending.length)setEnemyIntroQueue(pending);
  else completeOpening();
 }
 function continueEnemyIntro(){
  if(enemyIntroQueue.length>1)setEnemyIntroQueue(queue=>queue.slice(1));
  else{setEnemyIntroQueue([]);completeOpening();}
 }
 const battleRef=useRef(battle);
 const [presentation]=useState(()=>new BattlePresentation(battle,journey.spells,!!practice));
 useEffect(()=>{
  const current=battleRef.current;
  if(current.staleSpellsEnabled===staleSpellsEnabled)return;
  setStaleCast(false);
  setStaleNotice(0);
  updateBattle({...current,staleSpellsEnabled,stale:{spellId:null,count:0}});
 },[staleSpellsEnabled]);
 function finishTutorial2Cast(next:Battle){const pending=pendingTutorial2Cast.current;if(!pending||next.projectile)return;pendingTutorial2Cast.current=null;tutorial2Ref.current?.onCastOutcome?.({...pending,enemyHP:next.enemies[0].hp});}
 function unlimitedInk(){return !!practiceRef.current?.infiniteInk||battleRef.current.unlimitedUntil>battleRef.current.time;}
 useEffect(()=>{setSpellAmbience(spellAmbience(battleRef.current,paused));},[paused]);
 useEffect(()=>()=>stopSpellAmbience(),[]);
 function updateBattle(next:Battle){if(trace.current.dismissAfterOneUseCast(battleRef.current,next))setGuide(null);if((next.potionFullSerial??0)>(battleRef.current.potionFullSerial??0))notifyPotionsFull();if((next.blackFlashBurst?.serial??0)>(battleRef.current.blackFlashBurst?.serial??0))playUISound('blackFlash');if(battleRef.current.sphereShatteredAt===null&&next.sphereShatteredAt!==null)playUISound('shatter');if(practiceRef.current){const damage=practiceDamage(next);if(damage>0)setPracticeStats(stats=>({total:Math.round((stats.total+damage)*1e6)/1e6,last:damage}));next=restoreScarecrow(next,practiceRef.current.mobile,closePracticeRef.current);}battleRef.current=next;setSpellAmbience(spellAmbience(next,pausedRef.current));if(presentation.publish(next,journey.spells,!!practice))setBattle(next);}
 useEffect(()=>{const bonuses=battleForRun(journey,()=>0);updateBattle({...battleRef.current,magicMissile:bonuses.magicMissile?(battleRef.current.magicMissile??bonuses.magicMissile):undefined,fireFriend:bonuses.fireFriend,snaily:bonuses.snaily,blackFlash:{...battleRef.current.blackFlash,enabled:bonuses.blackFlash.enabled},potionCapacity:bonuses.potionCapacity,hazardousVials:bonuses.hazardousVials,castingRelics:{...battleRef.current.castingRelics,sphere:battleRef.current.sphereShatteredAt===null&&bonuses.castingRelics.sphere,calculus:bonuses.castingRelics.calculus,stardust:battleRef.current.sphereShatteredAt!==null||bonuses.castingRelics.stardust,clover:bonuses.castingRelics.clover},robes:{...battleRef.current.robes,enabled:bonuses.robes.enabled,artisan:bonuses.robes.artisan},lotus:bonuses.lotus,lotusReady:bonuses.lotus&&!battleRef.current.lotus?true:battleRef.current.lotusReady,colorful:bonuses.colorful,shaleActive:bonuses.shaleActive&&battleRef.current.shaleContacts<3,midnightStone:bonuses.midnightStone,damageBonus:bonuses.damageBonus+(battleRef.current.constellation?.damage??0)/100,pushBonus:bonuses.pushBonus+(battleRef.current.constellation?.knockback??0)/100,firstHitPush:bonuses.firstHitPush,amulets:bonuses.amulets,upgrades:{...journey.upgrades}});},[journey.relics,journey.upgrades,journey.spells]);
 const chargingSpell=useRef<Spell|null>(null);
 const refillSession=useRef<{ink:number;started:number}|null>(null);
 const [refillDuration,setRefillDuration]=useState(REFILL_MS);
 const previousInkCapacity=useRef(maxInk);
 useLayoutEffect(()=>{
  const previous=previousInkCapacity.current;
  if(previous===maxInk)return;
  previousInkCapacity.current=maxInk;
  // A developer grant during combat immediately adds the extra usable ink.
  if(reloadTimer.current)clearTimeout(reloadTimer.current);
  reloadTimer.current=null;refillSession.current=null;setReload(false);
  inkRef.current=Math.max(0,Math.min(maxInk,inkRef.current+maxInk-previous));
  drawingSignals.setInk(inkRef.current);setInkState(inkRef.current);
 },[maxInk,drawingSignals]);
 const [guide,setGuide]=useState<Spell|null>(null);
 const [tracePulse,setTracePulse]=useState<{spellId:SpellId;at:number}|null>(null);
 const apprentice=journey.playMode==='apprentice';
 const trace=useRef(new CombatTrace()),traceReadyRef=useRef(true);
 const [traceReady,setTraceReady]=useState(true);
 function closeQuickSpells(){setBook(false);requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('[aria-label="Open spells"]')?.focus({preventScroll:true}));}
 function dismissSpells(){
  const tutorial=tutorial2Ref.current;
  if(pausedRef.current||tutorial&&!tutorial.canAction('close'))return;
  closeQuickSpells();
  tutorial?.onAction('close',tutorial.token);
 }
 function chooseTrace(spell:Spell){const tutorial=tutorial2Ref.current;if(tutorial&&!tutorial.canAction('select',spell.id)||pausedRef.current||battleRef.current.phase!=='active')return;if(!placeTrace(spell))return;closeQuickSpells();tutorial?.onAction('select',tutorial.token,spell.id);}
 function placeTrace(spell:Spell){
  const mode=practiceRef.current?'practice':tutorial2&&!tutorial2.freeCombat?'guided':apprentice?'apprentice':'expert',time=battleRef.current.time;
  if(!trace.current.select(spell.id,journey.spells,mode,time))return false;
  setGuide(spell);
  setTracePulse(null);
  const ready=trace.current.canSelect(time);
  traceReadyRef.current=ready;
  setTraceReady(ready);
  return true;
 }
 const completedTrace=tutorial2?.completedTrace;
 useEffect(()=>{
  if(!completedTrace)return;
  const spell=SPELLS.find(spell=>spell.id===completedTrace);
  if(spell)placeTrace(spell);
 },[completedTrace]);
 function hideTrace(){trace.current.hide();setGuide(null);closeQuickSpells();}
 function learnSpell(spell:Spell){
  if(!practice||!practiceLesson(spell.id)||pausedRef.current||book||reload||launch)return;
  clear();
  setLearning({spell,serial:performance.now()});
  setLearningDemo(true);
 }

 const paint=useSpellInk(canvas,strokes,charge,chargingSpell.current?.color,launch,paused,true,drawingSignals.getCharge,()=>active.current!==null&&!pendingStroke.current?strokes.current.at(-1):undefined);
 const statusRef=useRef({reload,launch,book,help});statusRef.current={reload,launch,book,help};

 useEffect(()=>{if(tutorial2){cancelCharge();active.current=null;pendingStroke.current=null;}},[tutorial2?.token,tutorial2?.paused,tutorial2?.blocking]);
 function cancelCharge(){if(hold.current)cancelAnimationFrame(hold.current.id);hold.current=null;setCharge(0);}

 function clear(manual=false){drawingBatch.clear();if(manual&&!canAct('clear'))return;const hadDrawing=strokes.current.some(st=>st.length>1);cancelCharge();active.current=null;pendingStroke.current=null;strokes.current=[];inkSpent.current=0;setMidnightGlow(0);setHasDrawing(false);paint();scoring.paintLive();if(manual){scoring.dismiss();const t2=tutorial2Ref.current;if(hadDrawing)t2?.onAction('clear',t2.token);}}
 useEffect(()=>{const el=canvas.current!;let oldW=0,oldH=0;const ro=new ResizeObserver(()=>{const {width,height}=canvasLayout.refresh();if(oldW&&oldH&&(width!==oldW||height!==oldH)){const s=Math.min(width/oldW,height/oldH);strokes.current=strokes.current.map(st=>st.map(p=>preservePenTiming(p,{x:(p.x-oldW/2)*s+width/2,y:(p.y-oldH/2)*s+height/2})));}resizeInkCanvas(el,width,height,window.devicePixelRatio);oldW=width;oldH=height;paint(true);scoring.paintLive();});ro.observe(el);window.addEventListener('resize',canvasLayout.invalidate);document.addEventListener('scroll',canvasLayout.invalidate,true);window.visualViewport?.addEventListener('resize',canvasLayout.invalidate);window.visualViewport?.addEventListener('scroll',canvasLayout.invalidate);const cancel=()=>{active.current=null;pendingStroke.current=null;cancelCharge();paint();};const visibility=()=>{if(document.hidden)cancel();};window.addEventListener('blur',cancel);document.addEventListener('visibilitychange',visibility);return()=>{ro.disconnect();window.removeEventListener('resize',canvasLayout.invalidate);document.removeEventListener('scroll',canvasLayout.invalidate,true);window.visualViewport?.removeEventListener('resize',canvasLayout.invalidate);window.visualViewport?.removeEventListener('scroll',canvasLayout.invalidate);cancel();window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',visibility);if(reloadTimer.current)clearTimeout(reloadTimer.current);if(launchTimer.current)clearTimeout(launchTimer.current);};},[]);
 function stopTransient(keepTrace=false){setCooldownFeedback(null);setTracePulse(null);if(!keepTrace){trace.current=new CombatTrace();traceReadyRef.current=true;setTraceReady(true);setGuide(null);}drawingBatch.clear();setLearning(null);setLearningDemo(false);refillSession.current=null;cancelCharge();active.current=null;pendingStroke.current=null;for(const timer of [reloadTimer,launchTimer]){if(timer.current)clearTimeout(timer.current);timer.current=null;}setReload(false);setLaunch(false);setBook(false);setHelp(false);strokes.current=[];inkSpent.current=0;setMidnightGlow(0);setHasDrawing(false);paint();scoring.paintLive();}

 const resetSerial=useRef(tutorial2?.resetSerial??0);
 useEffect(()=>{if(!tutorial2||resetSerial.current===(tutorial2.resetSerial??0))return;resetSerial.current=tutorial2.resetSerial??0;pendingTutorial2Cast.current=null;stopTransient(true);inkRef.current=maxInk;setInk(maxInk);updateBattle({...structuredClone(tutorial2.resetBattle??tutorial2.initialBattle),staleSpellsEnabled});},[tutorial2?.resetSerial]);
 useEffect(()=>{if(!tutorial2?.setup)return;inkRef.current=0;setInk(0);if(tutorial2.setup==='empty')return;const r=canvas.current!.getBoundingClientRect();strokes.current=Array.from({length:5},(_,i)=>Array.from({length:22},(_,j)=>({x:r.width*.5+Math.cos(j*.9+i)*r.width*(.08+i*.012),y:r.height*.5+Math.sin(j*.7+i)*r.height*.13})));setHasDrawing(true);paint();playUISound('bottle');},[tutorial2?.setup]);
 useEffect(()=>{if(!tutorial2?.scriptedDrawing)return;const r=canvas.current!.getBoundingClientRect(),size=Math.min(230,r.width*.78,r.height*.78);strokes.current=tutorial2.scriptedDrawing.strokes.map(path=>path.map(p=>({x:r.width/2+(p.x-50)*size/100,y:r.height/2+(p.y-50)*size/100})));inkSpent.current=0;setMidnightGlow(0);setHasDrawing(strokes.current.some(path=>path.length>1));paint();},[tutorial2?.scriptedDrawing]);
 function drink(potion:Potion,bottleIndex=0){if(pausedRef.current||!canAct(potion))return;const before=battleRef.current;if(potion==='spellBottle'){const reason=spellCastBlockReason(before,before.bottledSpells[bottleIndex]?.spellId,true);if(reason){if(reason==='Your purse is full')notifyPotionsFull();setCastBlockMessage(reason);setCooldownNotice(n=>n+1);return;}}const next=drinkPotion(before,potion,bottleIndex);if(next!==before){updateBattle(next);const t2=tutorial2Ref.current;if(t2&&potion==='heal')t2.onAction('heal',t2.token);}}

 useLayoutEffect(()=>{if(!paused&&battle.phase==='active'&&!document.hidden)performanceMetrics.recordCommit();});
 useActiveFrame((dt,now)=>{
  if(pausedRef.current||battleRef.current.phase!=='active')return false;
   const previous=battleRef.current;
   const measured=performanceMetrics.enabled,stepStart=measured?performance.now():0;
   const practiceStep=practiceRef.current?stepPracticeBattle(previous,dt,practiceRef.current.mobile,patrolDirection.current,closePracticeRef.current):null;if(practiceStep)patrolDirection.current=practiceStep.direction;
   const next=practiceStep?.battle??stepBattle(previous,dt);
   if(measured)performanceMetrics.recordFrame(dt*1000,performance.now()-stepStart);
   if(next!==previous){
    const t2=tutorial2Ref.current;
    if(t2?.ambush&&next.playerHits>previous.playerHits){next.approachAt=Infinity;t2.onAmbush?.(t2.token);}
    if(apprentice&&!t2?.trace?.demonstrating){
     const spellId=trace.current.cooledSpell(previous,next);
     if(spellId)setTracePulse({spellId,at:next.time});
    }
    for(const cue of guardianAttackCues(previous,next))playSpellSound(cue,0);
    updateBattle(next);
    if(previous.ghostHand&&!previous.ghostHand.cast&&next.ghostHand?.cast){const display=ghostHandResult(previous,next);if(display)setResult(display);const spell=SPELLS.find(s=>s.id===next.ghostHand!.spellId);if(shouldPlaySpellArrival(spell?.id,previous))playSpellSound(spellCastSound(spell),next.ghostHand.quality);}
    if(eruptionJustBurst(previous,next))playSpellSound('eruptionBlast',0);
    if(constellationJustBurst(previous,next))playSpellSound('confettiPop',0);
    playGoblinKingAudio(previous,next);
    finishTutorial2Cast(next);
    for(const _id of potionImpactIds(previous,next)){playUISound('bottle');const f=next.potionFlights.find(f=>f.id===_id);if(f?.potion==='spellBottle'){const spell=SPELLS.find(s=>s.id===f.spell?.spellId);if(shouldPlaySpellArrival(spell?.id,previous))playSpellSound(spellCastSound(spell),f.spell?.quality??0);}}
   }
   if(trace.current.advance(battleRef.current.time))setGuide(null);
   const ready=trace.current.canSelect(battleRef.current.time);
   if(ready!==traceReadyRef.current){traceReadyRef.current=ready;setTraceReady(ready);}
   const session=refillSession.current;if(session&&!pausedRef.current){inkRef.current=refillInk(session.ink,now-session.started,maxInk);setInk(inkRef.current);}
  return !pausedRef.current&&battleRef.current.phase==='active';
 },!paused&&battle.phase==='active');
 useEffect(()=>{if(battle.phase==='victory'||battle.phase==='defeat'){const t2=tutorial2Ref.current;stopTransient(!!t2&&!t2.freeCombat);if(t2?.freeCombat)t2.onBattleEnd?.(battle.phase,t2.token);}},[battle.phase]);
 useEffect(()=>{if(battle.kingRetreat)stopTransient();},[battle.kingRetreat]);
 useEffect(()=>{if(battle.playerHits>0)playSpellSound('hurt',0);},[battle.playerHits]);
 useEffect(()=>{if(practice?.infiniteInk||battle.unlimitedUntil>battle.time){inkRef.current=maxInk;setInk(maxInk);if(reloadTimer.current)clearTimeout(reloadTimer.current);reloadTimer.current=null;refillSession.current=null;setReload(false);}},[battle.unlimitedUntil,practice?.infiniteInk]);
 function pos(e:React.PointerEvent):Point{const r=canvasLayout.get();return{x:Math.max(0,Math.min(r.width,e.clientX-r.left)),y:Math.max(0,Math.min(r.height,e.clientY-r.top))};}
 function drawStart(e:React.PointerEvent<HTMLCanvasElement>){if(pausedRef.current||!canAct('draw')||battleRef.current.phase!=='active')return;if(!e.isPrimary||e.button!==0||statusRef.current.reload||statusRef.current.launch||statusRef.current.book||statusRef.current.help||hold.current||active.current!==null)return;e.preventDefault();if(inkRef.current<=0&&!unlimitedInk()){return;}canvasLayout.refresh();canvas.current!.setPointerCapture(e.pointerId);active.current=e.pointerId;pendingStroke.current=[penSample(pos(e),e.timeStamp)];}
 function drawMove(e:React.PointerEvent<HTMLCanvasElement>,completed=false){
  if(pausedRef.current||!canAct('draw')||active.current!==e.pointerId)return;
  e.preventDefault();
  const point=penSample(pos(e),e.timeStamp),r=canvasLayout.get(),shortSide=Math.min(r.width,r.height);
  const pending=pendingStroke.current;
  let stroke:Point[],points:Point[],first:number;
  if(pending){
   if(!bufferStrokePoint(pending,point))return;
   stroke=[pending[0]];
   strokes.current.push(stroke);
   points=pending;
   first=1;
   pendingStroke.current=null;
   setHasDrawing(true);
  }else{
   stroke=strokes.current.at(-1)!;
   const cost=inkCost(stroke.at(-1)!,point,shortSide);
   if(cost===0||(!completed&&cost<.015))return;
   points=[point];
   first=0;
  }
  if(scoringEnabled)scoring.dismiss();
  const freeInk=unlimitedInk();
  for(let i=first;i<points.length;i++){
   const next=points[i],last=stroke.at(-1)!;
   const cost=freeInk?0:inkCost(last,next,shortSide);
   if(cost>inkRef.current){
    inkSpent.current+=inkRef.current;
    const fraction=inkRef.current/cost;
    stroke.push(preservePenTiming(next,{x:last.x+(next.x-last.x)*fraction,y:last.y+(next.y-last.y)*fraction}));
    inkRef.current=0;
    active.current=null;
    break;
   }
   inkSpent.current+=cost;
   stroke.push(next);
   inkRef.current-=cost;
  }
  drawingBatch.schedule(()=>{setInk(inkRef.current);if(battleRef.current.midnightStone)setMidnightGlow(midnightGlowLevel(inkSpent.current));paint();scoring.paintLive();});
  const t2=tutorial2Ref.current;
  if(!completed&&t2&&active.current===null&&inkRef.current<=0&&canAct('draw'))t2.onAction('draw',t2.token);
 }
 function drawEnd(e:React.PointerEvent<HTMLCanvasElement>,completed=false){
  if(active.current!==e.pointerId)return;
  const wasPending=pendingStroke.current!==null;
  if(completed)drawMove(e,true);
  const ignoredTap=wasPending&&pendingStroke.current!==null;
  active.current=null;pendingStroke.current=null;
  if(ignoredTap){
   if(completed&&scoringEnabled&&scoring.review){
    const {width,height}=canvasLayout.get();
    scoring.inspect(pos(e),width,height);
   }
   return;
  }
  finishPenStroke(strokes.current.at(-1),e.timeStamp);
  paint(); // Settle the visual ink even when pointer-up adds no new point.
  const t2=tutorial2Ref.current;
  if(completed&&canAct('draw')&&strokes.current.some(st=>st.length>1))t2?.onAction('draw',t2.token);
 }
 function cast(){if(pausedRef.current||!canAct('cast')||battleRef.current.phase!=='active'){cancelCharge();return;}hold.current=null;setCharge(0);const t2=tutorial2Ref.current;const castToken=t2?.token;
 let analysis:SpellScoringAnalysis|undefined;
 const rawMatch=recognize(strokes.current,journey.spells,0,scoringEnabled?value=>{analysis=value;}:undefined);const rawQuality=rawMatch.quality;const recognized=applyRecognitionBonus(rawMatch,relicAccuracyBonus(battleRef.current,rawQuality));
 const scoringOptions=t2?.scriptedDrawing?undefined:spellScoringOptions();
 const match=gradeDrawnCast(recognized,scoringOptions);
 const block=spellCastBlockReason(battleRef.current,match.spell?.id);
 const cooldown=!!match.spell&&spellCooldownRemaining(battleRef.current,match.spell.id)>0;
 const outcome=block||(cooldown?'The spell is on cooldown':match.reason);
 const snapshot=()=>{
  const bounds=canvas.current!.getBoundingClientRect();
  return snapshotDrawing(match.spell?.id??null,rawQuality,strokes.current,bounds.width,bounds.height,rawMatch.candidates[0]?.spell.id);
 };
 const scoringDrawing=scoringEnabled?snapshot():undefined;
 if(scoringDrawing)scoring.record(analysis,scoringDrawing,recognized.quality,match.quality,outcome,scoringOptions?.allSpells?'Spell Scoring Boost':'Difficult Spell Forgiveness');
 if(block){if(block==='Your purse is full')notifyPotionsFull();setCastBlockMessage(block);setCooldownNotice(n=>n+1);return;}
 if(cooldown&&match.spell){const spellId=match.spell.id;const serial=++cooldownFeedbackSerial.current;setCooldownFeedback({spellId,serial});setCastBlockMessage(outcome);setCooldownNotice(n=>n+1);return;}
 setCooldownFeedback(null);setCooldownNotice(0);setStaleCast(false);setStaleNotice(0);
 if(showSpellDetails){
  const ambiguous=ambiguousSpells(match);
  setFizzleDetails(ambiguous.length?ambiguous:null);
 }
 const vineTarget=match.spell?.id==='sneakyVine'?spellTarget(battleRef.current,'sneakyVine'):undefined;
 const previewState=match.spell?prepareRelicCast(battleRef.current,match.quality,match.spell.id,rawQuality):battleRef.current;const success=!!match.spell;const drawing=scoringDrawing??snapshot();updateBattle({...battleRef.current,bestDrawing:bestDrawing(battleRef.current.bestDrawing,drawing),worstDrawing:worstDrawing(battleRef.current.worstDrawing,drawing)});if(shouldPlaySpellArrival(match.spell?.id,battleRef.current))playSpellSound(spellCastSound(match.spell),match.quality);setResult({rawQuality,goldGain:match.spell&&battleRef.current.castingRelics.calculus?Math.min(3,Math.max(0,recognized.quality-rawQuality-cloverAccuracyBonus(battleRef.current,rawQuality)-(battleRef.current.stellarReady?10:0))):0,name:match.spell?.name||'A little more practice',quality:match.quality,power:match.spell?.id==='toxicTwig'?Number(toxicTwigCastPreview(previewState,match.quality,inkSpent.current).toFixed(2)):match.spell?.id==='constellation'?constellationBonus(match.quality,battleRef.current.upgrades.constellation??0).armor:match.spell?.id==='bog'?bogTickDamage(spellTarget(battleRef.current,match.spell?.id)??{element:'Neutral'},match.quality,battleRef.current.upgrades.bog??0,battleRef.current.damageBonus,releaseMultiplier(previewState,'bog'),battleRef.current.midnightStone?midnightBonus(inkSpent.current):0,battleRef.current.time,battleRef.current.amulets.twilight):match.spell?.id==='firestorm'?(()=>{const n=firestormTickDamage(spellTarget(battleRef.current,match.spell?.id)??{element:'Neutral'},match.quality,battleRef.current.damageBonus*amuletDamageMultiplier(match.quality,'firestorm',battleRef.current.amulets),battleRef.current.upgrades.firestorm??0,releaseMultiplier(previewState,'firestorm'),battleRef.current.time);const bonus=battleRef.current.midnightStone?midnightBonus(inkSpent.current):0;return Number((n*(1+bonus)).toFixed(6));})():match.spell&&isGuardianSpell(match.spell.id)?guardianPreview(previewState,match.spell.id,match.quality,inkSpent.current):match.spell?Number((spellDamage((match.spell.id==='sneakyVine'?vineTarget:spellTarget(battleRef.current,match.spell.id))??{element:'Neutral'},match.quality,match.spell.id,battleRef.current.damageBonus,battleRef.current.upgrades[match.spell.id]??0,battleRef.current.time)*releaseMultiplier(previewState,match.spell.id)*(1+(battleRef.current.midnightStone?midnightBonus(inkSpent.current):0))).toFixed(2)):0,success,detail:success?`${grade(match.quality)} · ${match.spell!.element} magic`:match.reason,color:match.spell?.color||'#caa1b0'});if(match.spell){setFizzles(0);const before=battleRef.current,next=launchGradedSpell(before,{rawQuality,quality:match.quality},match.spell.color,match.spell.id,inkSpent.current,Math.random,'cast',vineTarget?.id);const stale=next!==before&&staleMultiplier(before,match.spell.id)<1;setStaleCast(stale);if(stale)setStaleNotice(n=>n+1);
  const spellId=match.spell.id;
  if(!t2&&(next.casts>before.casts||next.projectile!==before.projectile)&&trace.current.dismissAfterCast(spellId,SPELL_COOLDOWNS[spellId]??0))setGuide(null);
  updateBattle(next);}else{updateBattle(fizzleSpell(battleRef.current));setFizzles(n=>n+1);}if(t2){pendingTutorial2Cast.current={token:castToken!,spellId:match.spell?.id??null,quality:match.quality,enemyHP:battleRef.current.enemies[0].hp};t2.onAction('cast',castToken!,match.spell?.id);if(!match.spell)finishTutorial2Cast(battleRef.current);}setLaunch(true);launchTimer.current=setTimeout(()=>{clear();setLaunch(false);launchTimer.current=null;},CAST_TRANSITION_MS);}
 function canStartCharge(){
  return canAct('cast')&&battleRef.current.phase==='active'&&!reload&&!launch&&!book&&!help&&active.current===null&&!hold.current&&hasDrawing;
 }
 function beginCharge(){
  unlockSpellAudio();
  const rawMatch=recognize(strokes.current,journey.spells);
  const mindRune=journey.relics.includes('mindRune');
  let accuracyBonus=relicAccuracyBonus(battleRef.current,rawMatch.quality);
  chargingSpell.current=applyRecognitionBonus(rawMatch,accuracyBonus).spell;
  let duration=castHoldMs(chargingSpell.current?.id,mindRune);
  const start=performance.now();
  hold.current={start,id:0};
  const tick=(now:number)=>{
   if(!hold.current)return;
   // A Stellar potion can take effect while the player is charging.
   const currentBonus=relicAccuracyBonus(battleRef.current,rawMatch.quality);
   if(currentBonus!==accuracyBonus){
    accuracyBonus=currentBonus;
    chargingSpell.current=applyRecognitionBonus(rawMatch,accuracyBonus).spell;
    duration=castHoldMs(chargingSpell.current?.id,mindRune);
   }
   const progress=castChargeProgress(start,now,duration);
   setCharge(progress);
   if(progress===1)cast();
   else hold.current.id=requestAnimationFrame(tick);
  };
  hold.current.id=requestAnimationFrame(tick);
 }
 function startHold(e:React.PointerEvent<HTMLButtonElement>){
  if(!e.isPrimary||e.button!==0||!canStartCharge())return;
  e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  beginCharge();
 }
 function keyboardStart(e:React.KeyboardEvent<HTMLButtonElement>){
  if((e.key!==' '&&e.key!=='Enter')||e.repeat||!canStartCharge())return;
  e.preventDefault();
  beginCharge();
 }
 function refill(){if(!canAct('refill')||pausedRef.current||battleRef.current.phase!=='active'||reload||launch)return;cancelCharge();active.current=null;pendingStroke.current=null;const duration=refillDurationMs(inkRef.current,maxInk);if(duration<=0)return;refillSession.current={ink:inkRef.current,started:performance.now()};setRefillDuration(duration);setReload(true);const t2=tutorial2Ref.current,token=t2?.token;const finish=()=>{refillSession.current=null;reloadTimer.current=null;inkRef.current=maxInk;setInk(maxInk);setReload(false);t2?.onAction('refill',token!);};if(!t2){reloadTimer.current=setTimeout(finish,duration);return;}let last=performance.now(),elapsed=0;const tick=()=>{const now=performance.now();if(!pausedRef.current&&!document.hidden)elapsed+=now-last;last=now;if(elapsed>=duration)finish();else reloadTimer.current=setTimeout(tick,16);};reloadTimer.current=setTimeout(tick,16);}
 function openBook(){
  if(!canAct('book')||pausedRef.current||book)return;
  cancelCharge();
  active.current=null;pendingStroke.current=null;
  if(!practiceRef.current){trace.current.hide();setGuide(null);}
  setLearning(null);
  setLearningDemo(false);
  setFizzles(0);
  setCooldownFeedback(null);
  setBook(true);
  const tutorial=tutorial2Ref.current;
  tutorial?.onAction('book',tutorial.token);
 }
 function openPauseMenu(){pausedRef.current=true;settingsPauseRef.current=true;setResumeCount(0);setPauseMenuOpen(true);cancelCharge();active.current=null;pendingStroke.current=null;if(reloadTimer.current)clearTimeout(reloadTimer.current);reloadTimer.current=null;refillSession.current=null;setReload(false);}
 function closePauseMenu(){setPauseMenuOpen(false);setResumeCount(practice||battleRef.current.phase==='defeat'?0:3);}
 function closeHelp(){if(!statusRef.current.help)return;setHelp(false);if(!practice)closePauseMenu();}
 useDeveloperTarget(command=>{
  if(command.type==='maxHealth'){updateBattle({...battleRef.current,maxHealth:999,playerHP:999});onDeveloperCommand?.(command);return;}
  if(command.type==='upgradeSpells'&&(practice||!onDeveloperCommand)){updateBattle({...battleRef.current,upgrades:{...battleRef.current.upgrades,...Object.fromEntries(journey.spells.filter(isUpgradableSpell).map(id=>[id,1]))}});return;}
  if(command.type!=='potion')return onDeveloperCommand?.(command);
  const current=battleRef.current;if(capturePotion)return 'Finish the current bottle first.';
  if(potionSlots(current.potions,potionCapacity(journey)).filter(Boolean).length>=potionCapacity(journey)){notifyPotionsFull();return 'Purse is full.';}
  updateBattle({...current,potions:{...current.potions,[command.id]:(current.potions[command.id]??0)+1}});
  if(command.id==='spellBottle'){stopTransient();setCapturePotion(true);}
 },2);
 const developerHoldHandlers=useDeveloperHold(openBook);const developerHold=tutorial2?{onClick:openBook}:developerHoldHandlers;
 const activeCooldowns=orderedActiveCooldowns(battle,journey.spells);
 const showMidnightStone=battle.midnightStone&&!book;
 const canLearn=practice&&guide&&!learning&&practiceLesson(guide.id);
 const armor=battle.constellation?.armor??0,healthMax=playerMaxHealth(battle);
 const healthTrackMax=healthMax+(battle.constellation?.maxArmor??0);
 const isWish=result?.name==='Wish';
 const damageMax=Math.max(isWish?constellationBonus(100,1).armor:(result?.name==='Firestorm'||result?.name==='Drudge Bog')?6:result?.name==='Cursed Twig'?toxicTwigTotalDamage({element:'Neutral'},100,1,1):result?.name==='Shroomy'?Math.ceil(shroomyTickDamage({element:'Neutral'},100,1,1)):240,result?.power??0);
 const inkUnlimited=!!practice?.infiniteInk||battle.unlimitedUntil>battle.time;
 return <main onContextMenu={event=>{
  if(!tutorial2&&!practice&&event.currentTarget.contains(event.target as Node)&&window.matchMedia('(any-pointer: coarse)').matches)event.preventDefault();
 }} inert={!!tutorial2&&(tutorial2.paused||tutorial2.blocking)} className={`app${!tutorial2&&!practice?' journey-combat':''}${tutorial2?' tutorial2-app':''}${practice?' practice-app':''}${battle.sphereShatteredAt!==null?' sphere-shatter-flash':''}`}><header className="topbar">{!tutorial2&&!practice?<PlayModeHeader run={journey} onOpen={openPauseMenu} onClose={closePauseMenu}/>:(<a className="brand" href="#" tabIndex={tutorial2?-1:undefined} onClick={e=>{if(tutorial2)e.preventDefault();}} aria-label="Witch of Wonder home"><span className="brand-mark">☾<i>✧</i></span><span>{tutorial2?'Tutorial':'Practice'}</span></a>)}<div className="header-actions">{practice&&<button className="practice-menu" onClick={practice.onExit}>Menu</button>}<span inert={!!tutorial2} style={{display:'contents'}}><SettingsButton combat onOpen={openPauseMenu} onClose={closePauseMenu}/></span><button className="icon-button" disabled={!!tutorial2||paused} onClick={()=>{if(!practice)openPauseMenu();setHelp(true);}} aria-label="Tips">?</button></div></header>
 {scoringEnabled&&<SpellScoringControls view={scoring}/>}
 {resumeCount>0&&!pauseMenuOpen&&<div className="resume-countdown" style={{'--resume-step':`${RESUME_STEP_MS}ms`} as React.CSSProperties} role="status" aria-live="polite" aria-label={`Combat resumes in ${resumeCount}`}><span key={resumeCount}>{resumeCount}</span></div>}

 <section className="game" aria-label={practice?'Golden slime practice field':`${ENCOUNTERS[battle.encounter]} battle`}><div className={`battle-panel${journey.relics.length?' has-combat-relics':''}`}>{learning&&<section className="practice-lesson-controls" aria-label="Spell drawing lesson"><div className="practice-lesson-heading"><strong style={{color:learning.spell.color}}><Sigil spell={learning.spell}/><span>{learning.spell.name}</span></strong><div className="practice-lesson-actions"><button onClick={()=>{clear();setLearningDemo(true);setLearning({...learning,serial:performance.now()});}}>Replay</button><button onClick={()=>{setLearning(null);setLearningDemo(false);}}>Done</button></div></div>{practiceLesson(learning.spell.id)?.instruction&&<LessonTips key={learning.spell.id} text={practiceLesson(learning.spell.id)!.instruction}/>}</section>}{practice&&!learning&&<section className="practice-toolbar" aria-label="Practice controls"><div className="practice-control"><button role="switch" aria-checked={practice.mobile} onClick={()=>practice.onMobile(!practice.mobile)}>Movement <strong>{practice.mobile?'On':'Off'}</strong></button><span className="practice-readout">Total damage <strong>{Number(practiceStats.total.toFixed(2))}</strong></span></div><div className="practice-control practice-upgrade"><button role="switch" aria-checked={practice.upgraded} onClick={()=>practice.onUpgrade(!practice.upgraded)}>Upgrade all <strong>{practice.upgraded?'On':'Off'}</strong></button><button role="switch" aria-checked={practice.infiniteInk} onClick={()=>practice.onInfiniteInk(!practice.infiniteInk)}>Infinite ink <strong>{practice.infiniteInk?'On':'Off'}</strong></button></div><div className="practice-control practice-reset"><button role="switch" aria-checked={closePractice} onClick={()=>{closePracticeRef.current=!closePractice;setClosePractice(!closePractice);updateBattle(battleRef.current);}}>Target distance <strong>{closePractice?'Near':'Far'}</strong></button><button onClick={practice.onReset}>Reset</button><span className="practice-readout">Last hit / tick <strong>{Number(practiceStats.last.toFixed(2))}</strong></span></div>{practiceEffects(battle).length>0&&<div className="practice-effects" aria-label="Active spell effects">{practiceEffects(battle).map(effect=><span key={effect.split(' ')[0]}>{effect}</span>)}</div>}</section>}<CombatRelics bookWormDamageBonus={bookWormBonus(journey)} tutorial={tutorial2?.relicInspection} robesBonus={robesBonus(battle)} relics={combatRelicIds(journey.relics,battle)} glitterUpgradedSpell={journey.glitterUpgradedSpell} broken={battle.shaleContacts>=3?['impossibleShale']:[]}/><AnimatedWorld showSpellDetails={showSpellDetails} presentation={presentation} paused={paused} purseExpanded={journey.relics.includes('birkinStock')} burst={burst} color={result?.color||'#b8a0d4'} hasRelics={journey.relics.length>0} practice={!!practice} companion={tutorial2?!!tutorial2.companion:true} companionPaused={tutorial2?.paused} enemyEntrance={tutorial2?(!tutorial2.freeCombat&&tutorial2.initialBattle.enemies[0].element==='Water'?'fade':'slide'):undefined}/>{showSpellDetails&&fizzleDetails&&battle.phase==='active'&&<div className="spell-details-fizzle" role="status"><strong>Ambiguous fizzle</strong>{fizzleDetails.map(spell=>spell.name).join(', ')}</div>}{battle.phase!=='active'&&(!tutorial2||battle.phase!=='victory')&&<div className={`battle-result${battle.phase==='victory'?' battle-result-victory':''}`} role="status"><h1>{battle.phase==='victory'?'Victory!':'Defeat'}</h1></div>}{!practice&&<div className="world-bottom"><div className="health" aria-label={`Fila health: ${battle.playerHP} out of ${healthMax}${armor>0?`, plus ${armor} armor`:''}`}><span>♡</span><strong>{battle.playerHP} <em>/ {healthMax}</em>{armor>0&&<em className="health-armor-value"> +{armor}</em>}</strong><div className="health-track"><i style={{width:`${battle.playerHP/healthTrackMax*100}%`}}/>{armor>0&&<i className="health-armor" style={{width:`${armor/healthTrackMax*100}%`}}/>}</div></div></div>}<div className="potion-slots" aria-label="Potion inventory" hidden={!!practice}>{potionSlots(battle.potions,potionCapacity(journey)).map((id,index)=>{const stored=id==='spellBottle'?battle.bottledSpells[potionSlots(battle.potions,potionCapacity(journey)).slice(0,index).filter(p=>p==='spellBottle').length]:undefined;const sealed=SPELLS.find(s=>s.id===stored?.spellId);return id?<button data-tutorial2-target={id==='heal'?'heal':undefined} key={index} disabled={paused||!canAct(id)||battle.phase!=='active'||id==='stellar'&&(battle.stellarReady||battle.potionFlights.some(f=>f.potion==='stellar'&&!f.applied))} onClick={()=>drink(id,potionSlots(battle.potions,potionCapacity(journey)).slice(0,index).filter(p=>p==='spellBottle').length)} title={stored?`${sealed?.name??'Fizzle'} · ${stored.quality}%`: `${POTIONS[id].name}: ${POTIONS[id].detail}`} aria-label={`Slot ${index+1}: ${potionName(id)}. ${POTIONS[id].detail}`} className={`potion potion-${id} ${rarityClass(potionRarity(id))}`}><CombatPotionArt potion={id} stored={stored}/></button>:<span key={index} className="empty-potion-slot" aria-label={`Slot ${index+1}: empty`}>·</span>;})}</div><div className="effect-indicators">{battle.alchemizedPotion&&battle.time<battle.alchemizeAt+3&&<span role="status">Created {(battle.alchemizedPotions??[battle.alchemizedPotion]).map(potionName).join(' + ')}</span>}{battle.sphereShatteredAt!==null&&battle.time<battle.sphereShatteredAt+3.6&&<span className="sphere-shatter-message" role="status">Perfected Sphere turned to dust...</span>}{battle.stellarReady&&<span className="stellar-ready">Stellar +10% quality</span>}{battle.freezeUntil>battle.time&&<span>❄ {(battle.freezeUntil-battle.time).toFixed(1)}s</span>}{battle.rejectionUntil>battle.time&&<span>✧ {(battle.rejectionUntil-battle.time).toFixed(1)}s</span>}{battle.unlimitedUntil>battle.time&&<span>◒ {(battle.unlimitedUntil-battle.time).toFixed(1)}s</span>}</div><div className="lesson-note" aria-label="Last spell result" aria-live="polite"><div className={`score-bar shape-score${battle.castingRelics.calculus&&!result?.assisted?' calculus-equipped':''}`} ><div className="score-label"><span>Spell quality</span><strong>{result?`${result.quality}%`:'—'}</strong></div><div className="score-track" role="meter" aria-label="Spell quality" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result?.quality??0}><i style={{width:`${(result?.quality??0)-(battle.castingRelics.calculus?(result?.goldGain??0):0)}%`}}/>{battle.castingRelics.calculus&&!result?.assisted&&<i className={`calculus-sliver${result?.goldGain?'':' decorative-cap'}`} style={result?.goldGain?{width:`${result.goldGain}%`}:{width:3,left:`max(0px, calc(${result?.quality??0}% - 3px))`}} aria-label={`Forgiving Calculus: +${result?.goldGain??0} accuracy`}/>}</div></div><div className="score-bar power-score"><div className="score-label"><span>{isWish?'Armor':result?.name==='Cursed Twig'?'Total damage':result?.name==='Shroomy'?'Damage / stack / tick':result?.name==='Carve'?'Damage / enemy':(result?.name==='Firestorm'||result?.name==='Drudge Bog')?'Damage / tick':'Damage'}</span><strong>{result?result.power:'—'}</strong></div><div className="score-track" role="meter" aria-label={isWish?'Armor gained':result?.name==='Cursed Twig'?'Total poison damage':result?.name==='Shroomy'?'Damage per spore stack per second':result?.name==='Carve'?'Damage per enemy':'Damage'} aria-valuemin={0} aria-valuemax={damageMax} aria-valuenow={result?.power??0}><i style={{width:`${(result?.power??0)/damageMax*100}%`}}/></div></div><SpellGrade label={result?(result.success?grade(result.quality):'Fizzle'):' '}/></div></div>
 <div className="studio-panel"><div className="studio-toolbar"><div className="ink-row"><span className="ink-icon" aria-hidden="true">◒</span><span>Ink</span><InkMeter signals={drawingSignals} unlimited={inkUnlimited} capacity={maxInk}/><button data-tutorial2-target="refill" onClick={refill} disabled={paused||!canAct('refill')||battle.phase!=='active'||reload||launch||ink>=maxInk-.01} className={`refill-button${ink<=0&&!reload&&!inkUnlimited?' refill-empty':''}`}>{reload?'Refilling…':'↻ Refill'}</button></div><button data-tutorial2-target="book" className={`book-button${fizzles>=1?' book-needs-help':''}`} {...developerHold} disabled={paused||!canAct('book')} aria-label="Open spells" aria-expanded={book}><SpellTraceButtonLabel presentation={presentation} trace={trace}/></button></div>

 <DrawingFrame signals={drawingSignals} color={chargingSpell.current?.color} className={`paper-frame ${launch?'launch':''} ${launch&&staleCast?'stale-cast':''} ${battle.furyReady?'fury-ready':''} ${cloverReady(battle)?'clover-ready':''}`}>{battle.lotus&&battle.lotusReady&&<div className="lotus-border" aria-label="Blooming Lotus: first offensive spell ready"/>}{battle.furyReady&&<div className="fury-border" aria-label="Fury ready: next damaging spell deals double damage"/>}{staleNotice>0&&<span key={staleNotice} className="stale-cast-notice" role="status">Stale</span>}<div className="paper-corner tl"/><div className="paper-corner br"/><ChargeTrack signals={drawingSignals} color={chargingSpell.current?.color}/><div className={`paper${scoringEnabled?' spell-scoring-active':''}${showMidnightStone?' midnight-active':''}`}><div className="paper-rule"/>{showMidnightStone&&<span className={`midnight-canvas-icon glow-${midnightGlow}`} role="img" aria-label={`Midnight Stone: ${['no glow','faint glow','moderate glow','high glow'][midnightGlow]}`}><RelicIcon relic="midnightStone"/></span>}{!book&&<CooldownBadges battle={battle} ids={activeCooldowns} feedback={cooldownFeedback} onFeedbackEnd={serial=>setCooldownFeedback(current=>current?.serial===serial?null:current)}/>}{learning&&learningDemo&&<PracticeLesson key={learning.serial} spellId={learning.spell.id} paused={paused||book||help||reload} onFinished={()=>setLearningDemo(false)}/>}{cooldownNotice>0&&<em className="cooldown-notice" role="status">{castBlockMessage||'The spell is on cooldown'}</em>}{!book&&<div className="paper-heading"><button data-tutorial2-target="clear" onClick={()=>clear(true)} disabled={paused||!canAct('clear')||launch||reload} aria-label="Clear drawing">↺</button>{guide&&!learningDemo&&!tutorial2?.trace?.demonstrating&&<TraceDurationClock presentation={presentation} trace={trace}/>}</div>}<CanvasTraceControls active={!!guide&&!learningDemo&&!tutorial2?.trace?.demonstrating} menuOpen={book} disabled={paused||battle.phase!=='active'} onHide={hideTrace} onLearn={canLearn?()=>learnSpell(guide):undefined}/>{tutorial2?.trace?.demonstrating&&<Tutorial2Trace spellId={tutorial2.trace.spellId} progress={tutorial2.trace.progress} demonstrating={tutorial2.trace.demonstrating}/>} {!book&&!learningDemo&&!tutorial2?.trace?.demonstrating&&trace.current.until>presentation.getSnapshot().time&&<CombatTraceArt spell={guide} readyPulse={tracePulse?.spellId===guide?.id?tracePulse?.at:undefined} paused={paused}/>}{book&&<CombatSpells known={journey.spells} ready={traceReady} onSelect={chooseTrace} canSelect={tutorial2&&!tutorial2.freeCombat?spellId=>tutorial2.canAction('select',spellId):undefined} onClose={dismissSpells}/>}<canvas data-tutorial2-target="canvas" ref={canvas} className={book?'ink-hidden':undefined} aria-label="Spell canvas. Use Spells to choose a trace, then draw it." aria-disabled={!canAct('draw')} onPointerDown={drawStart} onPointerMove={drawMove} onPointerUp={e=>drawEnd(e,true)} onPointerCancel={drawEnd} onLostPointerCapture={drawEnd}/>{scoringEnabled&&scoringVisible&&<SpellScoringInk view={scoring}/>}
 {reviewReady&&battle.ghostHand&&battle.time<battle.ghostHand.castAt+GHOST_HAND_AFTERGLOW_SECONDS&&<GhostHandDrawing presentation={presentation}/>}
 {reload&&<div className="refill-overlay" style={{'--refill-duration':`${refillDuration}ms`} as React.CSSProperties}><span className="bottle">◒</span><strong>Refilling…</strong><div><i/></div><small>{(refillDuration/1000).toFixed(2)} seconds</small></div>}</div></DrawingFrame>
 <div className="cast-area"><button data-tutorial2-target="cast" className={`cast-button ${charge?'held':''}`} onPointerDown={startHold} onPointerUp={cancelCharge} onPointerCancel={cancelCharge} onLostPointerCapture={cancelCharge} onKeyDown={keyboardStart} onKeyUp={e=>{if(e.key===' '||e.key==='Enter')cancelCharge();}} onContextMenu={e=>e.preventDefault()} disabled={paused||!canAct('cast')||battle.phase!=='active'||reload||launch} aria-label="Hold to cast spell"><strong>Cast!</strong></button></div>
 </div></section>
 {!tutorial2&&battle.phase!=='active'&&<footer className="screen-confirmation" aria-label="Battle confirmation"><button onClick={()=>{onFinish(battleRef.current);}} className="primary-small">{battle.phase==='victory'?'Collect rewards':'End run'}</button></footer>}
 {opening.blocked&&(enemyIntroQueue.length?<EnemyIntroduction intro={enemyIntroQueue[0]} last={enemyIntroQueue.length===1} onContinue={continueEnemyIntro}/>:<OpeningSpellReview known={journey.spells} reviewed={journey.reviewedSpells} upgrades={journey.upgrades} potions={battle.potions} bottledSpells={battle.bottledSpells} capacity={potionCapacity(journey)} onReady={afterSpellReview}/>)}

 {help&&<HelpDialog practice={!!practice} onClose={closeHelp}><div className="relic-list">{combatRelicIds(journey.relics,battle).map(id=><p key={id}><strong><RelicIcon relic={id}/> {RELICS[id].name}</strong><em className="rarity-label">{RELICS[id].rarity}</em><RelicDescription text={RELICS[id].description}/></p>)}</div></HelpDialog>}

 {capturePotion&&createPortal(<div className="combat-bottle-capture"><BottleCapture journey={journey} known={journey.spells} upgrades={journey.upgrades} onSeal={spell=>{const current=spell.spellId?battleRef.current:fizzleSpell(battleRef.current);updateBattle({...current,bestDrawing:bestDrawing(current.bestDrawing,spell.drawing),worstDrawing:spell.spellId?worstDrawing(current.worstDrawing,spell.drawing):current.worstDrawing,bottledSpells:[...battleRef.current.bottledSpells,spell]});setCapturePotion(false);}}/></div>,document.body)}
 </main>;
}
