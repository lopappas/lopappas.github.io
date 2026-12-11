import React,{useEffect,useRef} from 'react';
import {createPortal} from 'react-dom';
import {SlimeBody} from './CharacterBodies';
import {WoodenShieldArt} from './WoodenShieldArt';
import {enemyElementColor} from './battle';
import {ENEMY_TIPS,type EnemyIntroduction as Introduction} from './enemyIntroductions';

function EnemyPreview({intro}:{intro:Introduction}){
 const enemy=intro.enemy;
 const color=enemy.rocky?'#a5aaa4':enemy.element==='Neutral'?'#bcc3a2':enemyElementColor(enemy.element);
 return <svg className="enemy-intro-art" viewBox="-96 -88 192 140" role="img" aria-label={ENEMY_TIPS[intro.id].name}>
  <ellipse cx="0" cy="34" rx="48" ry="7" fill="#514735" opacity=".14"/>
  <g className="enemy-intro-motion" shapeRendering="crispEdges">
   <SlimeBody color={color} attacking={false} practice={false} rocky={enemy.rocky}/>
   {enemy.shield&&<WoodenShieldArt shield={enemy.shield} time={0}/>}
  </g>
 </svg>;
}

export function EnemyIntroduction({intro,onContinue,last}:{intro:Introduction;onContinue:()=>void;last:boolean}){
 const button=useRef<HTMLButtonElement>(null),tip=ENEMY_TIPS[intro.id];
 const keywordIndex=tip.description.indexOf(tip.keyword);
 useEffect(()=>{
  const root=document.getElementById('root'),previous=document.activeElement as HTMLElement|null,wasInert=root?.inert;
  if(root)root.inert=true;
  button.current?.focus({preventScroll:true});
  function key(event:KeyboardEvent){
   if(event.key==='Escape')event.preventDefault();
   if(event.key==='Tab'){event.preventDefault();button.current?.focus({preventScroll:true});}
  }
  window.addEventListener('keydown',key);
  return()=>{window.removeEventListener('keydown',key);if(root)root.inert=wasInert??false;if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 return createPortal(<section className="opening-spell-review enemy-intro-overlay" role="dialog" aria-modal="true" aria-labelledby="enemy-intro-title" aria-describedby="enemy-intro-description enemy-intro-tooltip">
  <div className="opening-review-sheet enemy-intro-sheet">
   <div className="enemy-intro-content" aria-live="polite">
    <h2 id="enemy-intro-title">New enemy: {tip.name}</h2>
    <EnemyPreview key={intro.id} intro={intro}/>
    <p id="enemy-intro-description">{tip.description.slice(0,keywordIndex)}<strong>{tip.keyword}</strong>{tip.description.slice(keywordIndex+tip.keyword.length)}</p>
    <p id="enemy-intro-tooltip" className="enemy-intro-tooltip"><strong>{tip.term}</strong>: {tip.definition}</p>
   </div>
   <button ref={button} className="primary-small opening-review-ready" onClick={onContinue}>{last?'Ready':'Continue'}</button>
  </div>
 </section>,document.body);
}
