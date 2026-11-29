import React,{useEffect,useId,useLayoutEffect,useMemo,useRef,useState,type RefObject} from 'react';
import {distance,recognize,spellScoringOverlay,type Point,type SpellId,type SpellScoringAnalysis,type Strokes} from './magic';
import type {PlayerDrawing} from './drawings';
import './spellScoring.css';

type ScoringReview={
 drawing:PlayerDrawing;
 analysis:SpellScoringAnalysis;
 recognizedQuality:number;
 finalQuality:number;
 boostLabel:string;
 message:string;
};
type ScoringGeometry=ReturnType<typeof spellScoringOverlay>;
type PointMatch=NonNullable<ScoringGeometry>['ink'][number];
const CLOSE=.015;
const NEAR=.045;
const inkBand=(gap:number)=>gap<CLOSE?'close':gap<NEAR?'near':'far';
const percent=(value:number)=>`${(value*100).toFixed(1)}%`;

function strokePath(strokes:Strokes){
 return strokes.filter(stroke=>stroke.length>1).map(stroke=>
  'M'+stroke.map(({x,y})=>`${x},${y}`).join('L'),
 ).join('');
}

export function useSpellScoring(enabled:boolean,strokes:RefObject<Strokes>,visible:boolean){
 const [latestReview,setLatestReview]=useState<ScoringReview|null>(null);
 const [reviewDismissed,setReviewDismissed]=useState(false);
 const [intended,setIntended]=useState<SpellId>();
 const [selected,setSelected]=useState<PointMatch>();
 const [showReference,setShowReference]=useState(true);
 const [whileDrawing,setWhileDrawing]=useState(false);
 const liveDots=useRef<SVGPathElement>(null);
 const review=reviewDismissed?null:latestReview;
 const geometry=useMemo(()=>enabled&&review?spellScoringOverlay(review.analysis,intended):null,[enabled,review,intended]);
 const match=review?.analysis.matches.find(({spell})=>spell.id===intended)??review?.analysis.matches[0];

 function paintLive(){
  if(liveDots.current){
   liveDots.current.setAttribute('d',strokes.current.map(stroke=>stroke.map(({x,y})=>`M${x},${y}h0`).join('')).join(''));
  }
 }
 useLayoutEffect(()=>{if(enabled&&visible&&whileDrawing&&!review)paintLive();},[enabled,visible,whileDrawing,review]);
 useEffect(()=>{if(!enabled)setLatestReview(null);},[enabled]);

 function record(analysis:SpellScoringAnalysis|undefined,drawing:PlayerDrawing,recognizedQuality:number,finalQuality:number,message:string,boostLabel:string){
  if(!analysis)return;
  setLatestReview({analysis,drawing,recognizedQuality,finalQuality,message,boostLabel});
  setReviewDismissed(false);
  setIntended(undefined);
  setSelected(undefined);
 }

 function inspect(point:Point,width:number,height:number){
  if(!review||!geometry)return;
  const original=review.drawing;
  const scale=Math.min(width/original.width,height/original.height);
  const target={x:(point.x-width/2)/scale+original.width/2,y:(point.y-height/2)/scale+original.height/2};
  const markers=showReference?[...geometry.ink,...geometry.reference.filter(sample=>sample.distance>=NEAR)]:geometry.ink;
  let closest:PointMatch|undefined;
  let gap=14/scale;
  for(const sample of markers){
   const d=distance(sample.point,target);
   if(d<gap){closest=sample;gap=d;}
  }
  setSelected(closest);
 }

 return {
  latestReview,review,geometry,match,selected,showReference,whileDrawing,liveDots,paintLive,record,inspect,
  dismiss:()=>{if(review)setReviewDismissed(true);},
  selectSpell:(spellId:SpellId)=>{setIntended(spellId);setSelected(undefined);},
  toggleReference:()=>{setShowReference(!showReference);setSelected(undefined);},
  toggleWhileDrawing:()=>setWhileDrawing(!whileDrawing),
 };
}
type ScoringView=ReturnType<typeof useSpellScoring>;

export function SpellScoringControls({view}:{view:ScoringView}){
 const {latestReview,review,match,selected,showReference,whileDrawing}=view;
 const [showComparison,setShowComparison]=useState(false);
 const comparisonId=useId();
 const scores=useMemo(()=>{
  const best=latestReview?.analysis.matches[0];
  if(!showComparison||!latestReview||!best)return null;
  const mode=latestReview.analysis.mode;
  // Score the same spell for both methods, allowing each method to match its best variant.
  const alternate=recognize(latestReview.drawing.strokes,[best.spell.id],0,undefined,mode==='lines'?'points':'lines').quality;
  return {spell:best.spell.name,points:mode==='points'?best.score.quality:alternate,lines:mode==='lines'?best.score.quality:alternate};
 },[latestReview,showComparison]);
 const best=review?.analysis.matches[0];
 const comparison=!!match&&match!==best;
 return <aside className="spell-scoring-tools" aria-label="Spell scoring controls">
  <button type="button" aria-pressed={whileDrawing} onClick={view.toggleWhileDrawing}>While Drawing</button>
  <button type="button" aria-pressed={showReference} onClick={view.toggleReference}>100% Reference</button>
  <div className="spell-scoring-score-actions">
  <details className="spell-scoring-details">
   <summary>{review?review.message?(best?`Closest ${best.score.quality}%`:'No match'):`Score ${review.finalQuality}%`:'Scoring'}</summary>
   <div className="spell-scoring-breakdown">
    {review?<><strong>{best?`${best.spell.name} · ${review.drawing.quality}% before bonuses`:'No scoring match'}</strong>
    <span>{review.analysis.mode==='lines'?'Line-based scoring':'Point-based scoring'}</span>
    {review.message&&<span role="status">{review.message}</span>}
    {match&&<>
     <label>Compare with <select value={match.spell.id} onChange={e=>view.selectSpell(e.target.value as SpellId)}>
      {review.analysis.matches.map(({spell,score})=><option key={spell.id} value={spell.id}>{spell.name} · {score.quality}%</option>)}
     </select></label>
     <span>Reference: {match.variant===0?'Main shape':`Variant ${match.variant}`}</span>
     <span>Shape only: {percent(match.score.shapeFactor)}</span>
     <span>Ink length: {percent(match.score.lengthRatio)} of reference (×{match.score.lengthPenalty.toFixed(2)})</span>
     {match.score.specialFactor!==1&&<span>Spell-specific penalty: ×{match.score.specialFactor.toFixed(2)}</span>}
     {match.score.placementFactor!==1&&<span>Placement tolerance: ×{match.score.placementFactor.toFixed(2)}</span>}
     {comparison?<span>Comparison score: {match.score.quality}%</span>:<>
      {review.recognizedQuality>review.drawing.quality&&<span>Relic bonus: +{review.recognizedQuality-review.drawing.quality} points</span>}
      {review.finalQuality>review.recognizedQuality&&<span>{review.boostLabel}: +{review.finalQuality-review.recognizedQuality} points</span>}
      <span>{review.message?'Score after bonuses':'Final quality'}: {review.finalQuality}%</span>
     </>}
    </>}</>:<span>Cast a spell to review its scored points.</span>}
    {selected?<span>Selected point gap: {percent(selected.distance)} of drawing size</span>:match&&<span>Tap a dot on the drawing to see its nearest match.</span>}
    <SpellScoringLegend showReference={showReference}/>
    {whileDrawing&&<span>Blue dots show captured ink while drawing.</span>}
   </div>
  </details>
  <button type="button" aria-expanded={showComparison} aria-controls={comparisonId} onClick={()=>setShowComparison(!showComparison)}>Compare Scores</button>
  </div>
  <output id={comparisonId} className="spell-scoring-comparison" aria-live="polite" hidden={!showComparison}>
   {scores?<><strong>{scores.spell}</strong> · <span>Nearest dot <b>{scores.points}%</b></span> · <span>Line-based <b>{scores.lines}%</b></span><small>Before bonuses</small></>:latestReview?'No scores for this cast.':'Cast a spell to compare scores.'}
  </output>
 </aside>;
}

export function SpellScoringLegend({showReference}:{showReference:boolean}){
 return <div className="spell-scoring-legend" aria-label="Spell scoring legend">
  <span><b className="close">●</b> Close match</span>
  <span><b className="near">●</b> Slight offset</span>
  <span><b className="far">●</b> Large offset</span>
  {showReference&&<><span><b className="reference">┄</b> 100% trace</span><span><b className="reference">◇</b> Missed trace</span></>}
 </div>;
}

export function SpellScoringInk({view}:{view:ScoringView}){
 const {review,geometry,selected,showReference,whileDrawing,liveDots}=view;
 return <>
  {whileDrawing&&!review&&<svg className="spell-scoring-ink" aria-hidden="true"><path className="spell-scoring-live" ref={liveDots}/></svg>}
  {review&&<svg className="spell-scoring-ink" viewBox={`0 0 ${review.drawing.width} ${review.drawing.height}`} aria-hidden="true">
   <SpellScoringMarks strokes={review.drawing.strokes} geometry={geometry} showReference={showReference} selected={selected}/>
  </svg>}
 </>;
}

export function SpellScoringMarks({strokes,geometry,showReference,selected}:{strokes:Strokes;geometry:ScoringGeometry;showReference:boolean;selected?:PointMatch}){
 return <>
   <path d={strokePath(strokes)} className="spell-scoring-drawing"/>
   {showReference&&geometry&&<>
    <path d={strokePath(geometry.trace)} className="spell-scoring-reference"/>
    {geometry.reference.map(({point,distance},i)=>distance>=NEAR&&
     <rect key={i} x={point.x-1.9} y={point.y-1.9} width="3.8" height="3.8" transform={`rotate(45 ${point.x} ${point.y})`} className="spell-scoring-missing"/>,
    )}
   </>}
   {geometry?.ink.map(({point,distance},i)=><circle key={i} cx={point.x} cy={point.y} r={distance>=NEAR?2.5:1.85} className={inkBand(distance)}/>)}
   {selected&&<g className="spell-scoring-selection">
    <line x1={selected.point.x} y1={selected.point.y} x2={selected.nearest.x} y2={selected.nearest.y}/>
    <circle cx={selected.point.x} cy={selected.point.y} r="4"/>
    <circle cx={selected.nearest.x} cy={selected.nearest.y} r="3"/>
   </g>}
 </>;
}
