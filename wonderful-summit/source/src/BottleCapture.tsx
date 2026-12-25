import {resizeInkCanvas} from './inkCanvas';
import {HelpButton} from './HelpDialog';
import {PlayModeHeader} from './TrailMap';
import type {Run} from './run';
import {useSpellInk} from './useSpellInk';
import {penSample,preservePenTiming,finishPenStroke} from './weightedPen';
import {SettingsButton} from './Settings';
import React,{useEffect,useRef,useState} from 'react';
import {inkCost,strokeLength,recognize,gradeDrawnCast,castChargeProgress,castHoldMs,chargeColor,type SpellId,type Strokes,type Point} from './magic';
import type {BottledSpell} from './battle';
import {snapshotDrawing} from './drawings';
import {bufferStrokePoint} from './strokeInput';
import {spellScoringOptions} from './spellScoringBoost';
import {SpellGrade} from './SpellGrade';
import {grade} from './magic';
import {TravelSpellbook} from './Spellbook';
import {playSpellSound,unlockSpellAudio,spellCastSound} from './sound';

/** A single canvas, with no erase or trace layer. Sealing consumes the attempt. */
export function BottleCapture({known,upgrades,onSeal,stats,journey}:{known:SpellId[];upgrades:Partial<Record<SpellId,number>>;onSeal:(spell:BottledSpell)=>void;stats?:React.ReactNode;journey?:Run}){
 const canvas=useRef<HTMLCanvasElement>(null),strokes=useRef<Strokes>([]),pointer=useRef<number|null>(null),pending=useRef<Point[]|null>(null),committed=useRef(false),hold=useRef<{start:number;frame:number}|null>(null);
 const finishTimer=useRef<ReturnType<typeof setTimeout>|null>(null),finish=useRef(onSeal);finish.current=onSeal;
 const [sealed,setSealed]=useState<BottledSpell|null>(null);
 const [drawing,setDrawing]=useState(false),[charge,setCharge]=useState(0),[color,setColor]=useState<string|undefined>();
 const paint=useSpellInk(canvas,strokes,charge,color,!!sealed,false,false,undefined,()=>pointer.current!==null&&!pending.current?strokes.current.at(-1):undefined);

 function cancel(){if(hold.current)cancelAnimationFrame(hold.current.frame);hold.current=null;setCharge(0);}
 useEffect(()=>{const el=canvas.current!;let w=0,h=0;const ro=new ResizeObserver(()=>{const r=el.getBoundingClientRect();if(w&&h){const scale=Math.min(r.width/w,r.height/h);strokes.current=strokes.current.map(st=>st.map(p=>preservePenTiming(p,{x:(p.x-w/2)*scale+r.width/2,y:(p.y-h/2)*scale+r.height/2})));}w=r.width;h=r.height;resizeInkCanvas(el,w,h,devicePixelRatio);paint();});ro.observe(el);const blur=()=>{pointer.current=null;pending.current=null;cancel();paint();};const visibility=()=>{if(document.hidden)blur();};window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);return()=>{ro.disconnect();if(finishTimer.current)clearTimeout(finishTimer.current);if(hold.current)cancelAnimationFrame(hold.current.frame);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);};},[]);
 function seal(){if(committed.current)return;committed.current=true;hold.current=null;const recognized=recognize(strokes.current,known);const match=gradeDrawnCast(recognized,spellScoringOptions());playSpellSound(spellCastSound(match.spell),match.quality);const r=canvas.current!.getBoundingClientRect();const inkUsed=inkCost({x:0,y:0},{x:strokeLength(strokes.current),y:0},Math.min(r.width,r.height));const bottle={spellId:match.spell?.id??null,quality:match.quality,inkUsed,drawing:snapshotDrawing(match.spell?.id??null,recognized.quality,strokes.current,r.width,r.height,recognized.candidates[0]?.spell.id)};setSealed(bottle);finishTimer.current=setTimeout(()=>{finishTimer.current=null;finish.current(bottle);},2200);}
 function start(){if(committed.current||hold.current||pointer.current!==null||!drawing)return;unlockSpellAudio();const match=recognize(strokes.current,known);setColor(match.spell?.color);const duration=castHoldMs(match.spell?.id);const started=performance.now();hold.current={start:started,frame:0};const tick=(now:number)=>{if(!hold.current)return;const p=castChargeProgress(started,now,duration);setCharge(p);if(p>=1)seal();else hold.current.frame=requestAnimationFrame(tick);};hold.current.frame=requestAnimationFrame(tick);}
 function move(e:React.PointerEvent<HTMLCanvasElement>){
  if(pointer.current!==e.pointerId)return;
  e.preventDefault();
  const point=penSample(pos(e),e.timeStamp);
  if(pending.current){
   if(!bufferStrokePoint(pending.current,point))return;
   strokes.current.push(pending.current);
   pending.current=null;
   setDrawing(true);
   paint();
   return;
  }
  const stroke=strokes.current.at(-1)!,last=stroke.at(-1)!;
  if(last.x===point.x&&last.y===point.y)return;
  stroke.push(point);setDrawing(true);paint();
 }
 function pos(e:React.PointerEvent){const r=canvas.current!.getBoundingClientRect();return{x:Math.max(0,Math.min(r.width,e.clientX-r.left)),y:Math.max(0,Math.min(r.height,e.clientY-r.top))};}
 return <main className={`app bottle-capture${sealed?' bottle-finishing':''}`}><header className="topbar">{journey?<PlayModeHeader run={journey} onOpen={cancel}/>:<span className="brand">Spell in a Bottle</span>}<div className="header-actions"><TravelSpellbook mindRune={journey?.relics.includes('mindRune')} known={known} upgrades={upgrades}/><SettingsButton onOpen={cancel}/><HelpButton/></div></header>{stats}<section className="bottle-intro"><h1>Spell in a Bottle</h1><p>Paint a spell, then hold Cast to seal it.</p></section><section className="bottle-paper" aria-label="One-attempt spell canvas" style={{'--charge-color':chargeColor(charge,color),'--charge-progress':`${charge*100}%`} as React.CSSProperties}><canvas ref={canvas} aria-label="Draw the spell to store in your bottle" onPointerDown={e=>{if(committed.current||hold.current||pointer.current!==null||!e.isPrimary||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);pointer.current=e.pointerId;pending.current=[penSample(pos(e),e.timeStamp)];}} onPointerMove={move} onPointerUp={e=>{if(pointer.current===e.pointerId){move(e);if(!pending.current)finishPenStroke(strokes.current.at(-1),e.timeStamp);pointer.current=null;pending.current=null;paint();}}} onPointerCancel={()=>{pointer.current=null;pending.current=null;paint();}} onLostPointerCapture={()=>{if(pointer.current!==null){pointer.current=null;pending.current=null;paint();}}}/>{sealed&&<div className="bottle-quality-reveal" role="status"><SpellGrade label={sealed.spellId?grade(sealed.quality):'Fizzle'}/></div>}<div className="bottle-charge" style={{opacity:charge?1:0,borderColor:chargeColor(charge,color)}} aria-hidden="true"/></section><footer><p>No clearing or perfect traces. A fizzle seals the attempt too.</p><button className="cast-button" disabled={!drawing||!!sealed} onPointerDown={e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);start();}} onPointerUp={cancel} onPointerCancel={cancel} onLostPointerCapture={cancel} onKeyDown={e=>{if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();start();}}} onKeyUp={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();cancel();}}} onBlur={cancel}>Cast!</button></footer></main>;
}
