import React,{useId,useMemo,useState} from 'react';
import {grade,recognize,SPELLS,spellScoringOverlay,type SpellId} from './magic';
import type {PlayerDrawing} from './drawings';
import {SpellGrade} from './SpellGrade';
import {LessonText} from './LessonText';
import {SpellScoringLegend,SpellScoringMarks} from './SpellScoring';

type DrawingCardProps={
 drawing:PlayerDrawing|null;
 scope:'run'|'act';
 kind:'best'|'worst';
 known:SpellId[];
 showScoring:boolean;
};

function DrawingCard({drawing,scope,kind,known,showScoring}:DrawingCardProps){
 const review=useMemo<{geometry:ReturnType<typeof spellScoringOverlay>;name:string}|null>(()=>{
  if(!showScoring||!drawing)return null;
  let review:{geometry:ReturnType<typeof spellScoringOverlay>;name:string}|null=null;
  const reference=drawing.spellId??drawing.referenceSpellId;
  recognize(drawing.strokes,reference?[reference]:known,0,analysis=>{
   const closest=analysis.matches[0];
   if(closest)review={geometry:spellScoringOverlay(analysis),name:closest.spell.name};
  });
  return review;
 },[drawing,known,showScoring]);
 const label=`Your ${kind==='best'?'highest':'lowest successful'} quality spell drawing`;
 const title=`Your ${kind} spell${scope==='act'?' this act':''}`;
 if(!drawing)return <section className="best-drawing" aria-label={label}><h2>{title}</h2><p>No {kind==='worst'?'successful ':''}spells cast this {scope}.</p></section>;
 const spell=SPELLS.find(s=>s.id===drawing.spellId);
 return <section className="best-drawing" aria-label={label}>
  <h2>{title}</h2>
  <svg viewBox={`0 0 ${drawing.width} ${drawing.height}`} className={review?'spell-scoring-ink':undefined} role="img" aria-label={review?`Your ink compared with the 100% ${review.name} trace`:'Your original hand-drawn spell'}>
   {review?<SpellScoringMarks strokes={drawing.strokes} geometry={review.geometry} showReference/>:
    drawing.strokes.map((stroke,i)=><polyline key={i} points={stroke.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke="#3d4253" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>)}
  </svg>
  {spell&&<strong><LessonText text={spell.name}/></strong>}
  <SpellGrade label={spell?grade(drawing.quality):'Fizzle'}/>
  <span>{drawing.quality}%</span>
 </section>;
}

export function EndingDrawingReview({best,worst,known,scope}:{best:PlayerDrawing|null;worst:PlayerDrawing|null;known:SpellId[];scope:'run'|'act'}){
 const [showScoring,setShowScoring]=useState(false);
 const pairId=useId();
 return <div className="ending-drawing-review">
  {(best||worst)&&<button type="button" className="ending-scoring-toggle" aria-expanded={showScoring} aria-controls={pairId} onClick={()=>setShowScoring(show=>!show)}>
   <span className="theodora-reveal" aria-hidden="true">🔮</span>
   <span>Tap to review spells</span>
  </button>}
  <div id={pairId} className="drawing-pair">
   <DrawingCard drawing={best} kind="best" scope={scope} known={known} showScoring={showScoring}/>
   <DrawingCard drawing={worst} kind="worst" scope={scope} known={known} showScoring={showScoring}/>
  </div>
  {showScoring&&<SpellScoringLegend showReference/>}
 </div>;
}
