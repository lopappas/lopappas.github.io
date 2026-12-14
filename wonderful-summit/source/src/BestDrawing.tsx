import React,{useCallback,useId,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {grade,recognize,SPELLS,spellScoringOverlay,type SpellId,type Strokes} from './magic';
import type {PlayerDrawing} from './drawings';
import {SpellGrade,RainbowLetters} from './SpellGrade';
import {LessonText} from './LessonText';
import {SpellScoringLegend,SpellScoringMarks} from './SpellScoring';
import {SummitWindow} from './SummitWindow';

type DrawingCardProps={
 drawing:PlayerDrawing|null;
 scope:'run'|'act';
 kind:'best'|'worst';
 known:SpellId[];
 showScoring:boolean;
};

function reviewViewBox(drawing:PlayerDrawing,trace:Strokes=[]){
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const strokes of [drawing.strokes,trace])for(const stroke of strokes)for(const {x,y} of stroke){
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
 }
 if(!Number.isFinite(left))return `0 0 ${drawing.width} ${drawing.height}`;
 const padding=Math.max(12,Math.max(right-left,bottom-top)*.12);
 return `${left-padding} ${top-padding} ${right-left+2*padding} ${bottom-top+2*padding}`;
}

function DrawingCard({drawing,scope,kind,known,showScoring}:DrawingCardProps){
 const review=useMemo<{geometry:ReturnType<typeof spellScoringOverlay>;name:string;quality:number}|null>(()=>{
  if(!showScoring||!drawing)return null;
  let review:{geometry:ReturnType<typeof spellScoringOverlay>;name:string;quality:number}|null=null;
  const reference=drawing.spellId??drawing.referenceSpellId;
  recognize(drawing.strokes,reference?[reference]:known,0,analysis=>{
   const closest=analysis.matches[0];
   if(closest)review={geometry:spellScoringOverlay(analysis),name:closest.spell.name,quality:closest.score.quality};
  });
  return review;
 },[drawing,known,showScoring]);
 const label=`Your ${kind==='best'?'highest':'lowest successful'} quality spell drawing`;
 const title=`Your ${kind} spell${!showScoring&&scope==='act'?' this act':''}`;
 if(!drawing)return <section className="best-drawing" aria-label={label}><h2>{title}</h2><p>No {kind==='worst'?'successful ':''}spells cast this {scope}.</p></section>;
 const spell=SPELLS.find(s=>s.id===drawing.spellId);
 const viewBox=showScoring?reviewViewBox(drawing,review?.geometry?.trace):`0 0 ${drawing.width} ${drawing.height}`;
 return <section className="best-drawing" aria-label={label}>
  <h2>{title}{showScoring&&<>: {spell?<LessonText text={spell.name}/>:<span>Fizzle</span>} <span className="drawing-quality">{review?.quality??drawing.quality}%</span></>}</h2>
  <svg viewBox={viewBox} className={review?'spell-scoring-ink':undefined} role="img" aria-label={review?`Your ink compared with the 100% ${review.name} trace`:'Your original hand-drawn spell'}>
   {review?<SpellScoringMarks strokes={drawing.strokes} geometry={review.geometry} showReference/>:
    drawing.strokes.map((stroke,i)=><polyline key={i} points={stroke.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#3d4253" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>)}
  </svg>
  {!showScoring&&<div className="drawing-grade">
   {spell&&<strong><LessonText text={spell.name}/></strong>}
   <SpellGrade label={spell?grade(drawing.quality):'Fizzle'}/>
   <span className="drawing-quality">{drawing.quality}%</span>
  </div>}
 </section>;
}

export function EndingDrawingReview({best,worst,known,scope}:{best:PlayerDrawing|null;worst:PlayerDrawing|null;known:SpellId[];scope:'run'|'act'}){
 const [showScoring,setShowScoring]=useState(false);
 const titleId=useId();
 const trigger=useRef<HTMLButtonElement>(null);
 const close=useCallback(()=>{
  setShowScoring(false);
  requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));
 },[]);
 return <div className="ending-drawing-review">
  {(best||worst)&&<button ref={trigger} type="button" className="ending-scoring-toggle" aria-label="Tap to review spells" aria-haspopup="dialog" aria-expanded={showScoring} onClick={()=>setShowScoring(true)}>
   <span className="ending-review-icon" aria-hidden="true">🔮</span>
   <span className="grade-wonderful ending-review-letters" aria-hidden="true"><RainbowLetters text="Tap to review spells"/></span>
  </button>}
  <div className="drawing-pair">
   <DrawingCard drawing={best} kind="best" scope={scope} known={known} showScoring={false}/>
   <DrawingCard drawing={worst} kind="worst" scope={scope} known={known} showScoring={false}/>
  </div>
  {showScoring&&createPortal(
   <SummitWindow title="Spell review" titleId={titleId} className="ending-spell-review" scrollable onExit={close}>
    <div className="expanded-drawing-pair">
     <DrawingCard drawing={best} kind="best" scope={scope} known={known} showScoring/>
     <DrawingCard drawing={worst} kind="worst" scope={scope} known={known} showScoring/>
     <SpellScoringLegend showReference/>
    </div>
   </SummitWindow>,
   document.body,
  )}
 </div>;
}
