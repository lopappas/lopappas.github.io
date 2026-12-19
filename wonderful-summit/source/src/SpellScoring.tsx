import React,{useEffect,useLayoutEffect,useMemo,useRef,useState,type RefObject} from 'react';
import {CLOSE_OFFSET_LIMIT as CLOSE,SLIGHT_OFFSET_LIMIT as NEAR,SPELL_SHAPE_CATEGORIES,distance,spellScoringOverlay,type Point,type SpellId,type SpellScoringAnalysis,type Strokes} from './magic';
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
const inkBand=(gap:number)=>gap<CLOSE?'close':gap<NEAR?'near':'far';
const percent=(value:number)=>`${(value*100).toFixed(1)}%`;

function strokePath(strokes:Strokes){
 return strokes.filter(stroke=>stroke.length>1).map(stroke=>
  'M'+stroke.map(({x,y})=>`${x},${y}`).join('L'),
 ).join('');
}

export function useSpellScoring(enabled:boolean,strokes:RefObject<Strokes>,visible:boolean){
 const [review,setReview]=useState<ScoringReview|null>(null);
 const [intended,setIntended]=useState<SpellId>();
 const [selected,setSelected]=useState<PointMatch>();
 const [showReference,setShowReference]=useState(true);
 const [whileDrawing,setWhileDrawing]=useState(false);
 const liveDots=useRef<SVGPathElement>(null);
 const geometry=useMemo(()=>enabled&&review?spellScoringOverlay(review.analysis,intended):null,[enabled,review,intended]);
 const match=review?.analysis.matches.find(({spell})=>spell.id===intended)??review?.analysis.matches[0];

 function paintLive(){
  if(liveDots.current){
   liveDots.current.setAttribute('d',strokes.current.map(stroke=>stroke.map(({x,y})=>`M${x},${y}h0`).join('')).join(''));
  }
 }
 useLayoutEffect(()=>{if(enabled&&visible&&whileDrawing&&!review)paintLive();},[enabled,visible,whileDrawing,review]);
 useEffect(()=>{if(!enabled)setReview(null);},[enabled]);

 function record(analysis:SpellScoringAnalysis|undefined,drawing:PlayerDrawing,recognizedQuality:number,finalQuality:number,message:string,boostLabel:string){
  if(!analysis)return;
  setReview({analysis,drawing,recognizedQuality,finalQuality,message,boostLabel});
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
  review,geometry,match,selected,showReference,whileDrawing,liveDots,paintLive,record,inspect,
  dismiss:()=>{if(review)setReview(null);},
  selectSpell:(spellId:SpellId)=>{setIntended(spellId);setSelected(undefined);},
  toggleReference:()=>{setShowReference(!showReference);setSelected(undefined);},
  toggleWhileDrawing:()=>setWhileDrawing(!whileDrawing),
 };
}
type ScoringView=ReturnType<typeof useSpellScoring>;

export function SpellScoringControls({view}:{view:ScoringView}){
 const {review,match,selected,showReference,whileDrawing}=view;
 const best=review?.analysis.matches[0];
 const comparison=!!match&&match!==best;
 const offsetBonus=review&&!review.message?Math.max(0,Math.min(best?.score.offsetBonus??0,review.finalQuality-review.recognizedQuality)):0;
 return <aside className="spell-scoring-tools" aria-label="Spell scoring controls">
  <button type="button" aria-pressed={whileDrawing} onClick={view.toggleWhileDrawing}>While Drawing</button>
  <button type="button" aria-pressed={showReference} onClick={view.toggleReference}>100% Reference</button>
  <details className="spell-scoring-details">
   <summary>{review?review.message?(best?`Closest ${best.score.quality}%`:'No match'):`Score ${review.finalQuality}%`:'Scoring'}</summary>
   <div className="spell-scoring-breakdown">
    {review?<><strong>{best?`${best.spell.name} · ${review.drawing.quality}% before bonuses`:'No scoring match'}</strong>
    {review.message&&<span role="status">{review.message}</span>}
    {match&&<>
     <label>Reference spell <select value={match.spell.id} onChange={e=>view.selectSpell(e.target.value as SpellId)}>
      {review.analysis.matches.map(({spell,score})=><option key={spell.id} value={spell.id}>{spell.name} · {score.quality}%</option>)}
     </select></label>
     <span>Reference: {match.variant===0?'Main shape':`Variant ${match.variant}`}</span>
     <span>Category {match.spell.category}: {SPELL_SHAPE_CATEGORIES[match.spell.category]}</span>
     <span>Shape only: {percent(match.score.shapeFactor)}</span>
     <span>Ink length: {percent(match.score.lengthRatio)} of reference (×{match.score.lengthPenalty.toFixed(2)})</span>
     {match.score.specialFactor!==1&&<span>Spell-specific penalty: ×{match.score.specialFactor.toFixed(2)}</span>}
     {match.strokeScoring&&<>
      <span>Overall score: {match.score.quality}%</span>
      {match.strokeScoring.components.map((component,i)=><span key={i}>Component {i+1}: {percent(component.shapeFactor)} (weight {percent(component.weight)})</span>)}
      <span>Individual stroke accuracy: {percent(match.strokeScoring.shapeFactor)}</span>
      <span>65% overall / 35% individual strokes: +{match.strokeScoring.boost} points → {match.strokeScoring.quality}%</span>
     </>}
     {comparison?<span>Reference match: {match.score.quality}%</span>:<>
      {review.recognizedQuality>review.drawing.quality&&<span>Relic bonus: +{review.recognizedQuality-review.drawing.quality} points</span>}
      {offsetBonus>0&&<span>Offset forgiveness: +{offsetBonus} points</span>}
      {review.finalQuality>review.recognizedQuality+offsetBonus&&<span>{review.boostLabel}: +{review.finalQuality-review.recognizedQuality-offsetBonus} points</span>}
      <span>{review.message?'Score after bonuses':'Final quality'}: {review.finalQuality}%</span>
     </>}
    </>}</>:<span>Cast a spell to review its scored points.</span>}
    {selected?<span>Selected point gap: {percent(selected.distance)} of drawing size</span>:match&&<span>Tap a dot on the drawing to see its distance to the nearest stroke.</span>}
    <SpellScoringLegend showReference={showReference}/>
    {whileDrawing&&<span>Blue dots show captured ink while drawing.</span>}
   </div>
  </details>
 </aside>;
}

export function SpellScoringLegend({showReference}:{showReference:boolean}){
 return <div className="spell-scoring-legend" aria-label="Spell scoring legend">
  <span><svg aria-hidden="true" className="close" viewBox="0 0 20 16"><circle cx="10" cy="8" r="5.5" fill="currentColor"/></svg>Close match</span>
  <span><svg aria-hidden="true" className="near" viewBox="0 0 20 16"><circle cx="10" cy="8" r="5.5" fill="currentColor"/></svg>Slight offset</span>
  <span><svg aria-hidden="true" className="far" viewBox="0 0 20 16"><circle cx="10" cy="8" r="5.5" fill="currentColor"/></svg>Large offset</span>
  {showReference&&<>
   <span><svg aria-hidden="true" className="reference" viewBox="0 0 20 16"><path d="M2 8H18" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="4 3"/></svg>100% trace</span>
   <span><svg aria-hidden="true" className="reference" viewBox="0 0 20 16"><path d="M10 2 16 8 10 14 4 8Z" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/></svg>Missed trace</span>
  </>}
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
