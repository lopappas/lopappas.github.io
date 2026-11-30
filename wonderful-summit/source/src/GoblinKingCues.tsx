import React from 'react';
import {ENEMY_BACK_X,enemyY,type Battle,type Enemy} from './battle';
import {KING_APPLE_FALL_SECONDS,KING_BOOST_SECONDS,KING_COMMAND_INTERVAL,KING_MINION_FALL_SECONDS,KING_MINION_DELAY,kingAppleFalling,kingCharging,kingCommandAge,kingDefending,kingSummonLane,kingWindingUp} from './goblinKing';

const BADGES={
 shield:{label:'Temporary knockback resistance',color:'#ffe089',path:'M-7-7H7V0Q7 5 0 9Q-7 5-7 0Z'},
 charge:{label:'Charge! Increased speed and knockback taken',color:'#ffc184',path:'M1-7-6 0 1 7M8-7 1 0 8 7'},
 summon:{label:'Guards, attack! Incoming reinforcement',color:'#ffe089',path:'M0-8V6M-5 1 0 6 5 1M-6 9H6'},
 crown:{label:'I AM KING! Buff windup',color:'#c9ed8a',path:'M-8-5-4-1 0-7 4-1 8-5 6 6H-6Z'},
 apple:{label:'Yum! Apple falling',color:'#ffac93',path:'M0-4C-5-8-10-2-6 4Q-4 9 0 6Q4 9 6 4C10-2 5-8 0-4ZM0-6Q1-10 5-10'},
};

function CommandBadge({kind,x,remaining=1}:{kind:keyof typeof BADGES;x:number;remaining?:number}){
 const {label,color,path}=BADGES[kind];
 return <g transform={`translate(${x} -140)`} role="img" aria-label={label} pointerEvents="none">
  <circle r="15" fill="#203629" stroke="#55664a" strokeWidth="2"/>
  <circle r="15" pathLength="1" strokeDasharray={`${Math.max(0,Math.min(1,remaining))} 1`} transform="rotate(-90)" fill="none" stroke={color} strokeWidth="2.5"/>
  <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
 </g>;
}

export function GoblinKingBadges({king,time}:{king:Enemy;time:number}){
 const orders=king.kingOrders;
 if(!orders?.command)return null;
 const age=kingCommandAge(orders,time);
 const defending=kingDefending(king);
 const eating=kingAppleFalling(orders,time);
 const windingUp=kingWindingUp(orders,time);
 const side=king.x>615?-1:1;
 if(defending)return <CommandBadge kind="shield" x={63*side} remaining={1-age/KING_COMMAND_INTERVAL}/>;
 if(kingCharging(king))return <CommandBadge kind="charge" x={63*side} remaining={1-age/KING_COMMAND_INTERVAL}/>;
 if(!eating&&!windingUp)return null;
 return <>
  <CommandBadge kind="shield" x={63*side}/>
  {eating&&<CommandBadge kind="apple" x={99*side} remaining={1-age/KING_APPLE_FALL_SECONDS}/>}
  {orders.command==='summon'&&<CommandBadge kind="summon" x={99*side} remaining={1-age/KING_MINION_DELAY}/>}
  {orders.command==='boost'&&<CommandBadge kind="crown" x={99*side} remaining={1-age/KING_BOOST_SECONDS}/>}
 </>;
}

export function GoblinKingAura({king,time}:{king:Enemy;time:number}){
 const boostAge=time-(king.kingFirework?.castAt??-Infinity);
 const burst=Math.max(0,1-boostAge/.4);
 const guardHit=king.push?.guarded?Math.max(0,1-(time-king.push.started)/.25):0;
 return <>
  {burst>0&&<g role="img" aria-label="Goblin King buff gained" opacity={burst} pointerEvents="none">
   <path d="M-69-73-50-82-51-123-23-109 0-138 23-109 51-123 50-82 69-73V-44L51-38 42 49H-42L-51-38-69-44Z" fill="#9bdd6c" fillOpacity=".26" stroke="#acd96d" strokeWidth="9" strokeLinejoin="round"/>
   <path d="M-69-73-50-82-51-123-23-109 0-138 23-109 51-123 50-82 69-73V-44L51-38 42 49H-42L-51-38-69-44Z" fill="none" stroke="#ffe089" strokeWidth="2.5" strokeLinejoin="round"/>
  </g>}
  {guardHit>0&&<g transform="translate(-67 -43)" role="img" aria-label="Knockback resisted" opacity={guardHit} pointerEvents="none">
   <path d="M-13-12H13V0Q13 10 0 16Q-13 10-13 0Z" fill="#fff2b2" stroke="#977831" strokeWidth="3"/>
  </g>}
 </>;
}

export function GoblinKingLandingMarker({battle,king}:{battle:Battle;king:Enemy}){
 const orders=king.kingOrders;
 if(!orders||battle.kingRetreat)return null;
 const minion=battle.enemies.find(e=>e.kingMinion&&e.hp>0&&e.readyAt>battle.time);
 const pending=orders.command==='summon'&&orders.summonAt>battle.time;
 if(!pending&&!minion)return null;
 const fall=minion?Math.min(1,(battle.time-minion.spawnAt)/KING_MINION_FALL_SECONDS):0;
 const lane=minion?.lane??kingSummonLane(orders.summons);
 const y=enemyY(minion?.id??0,battle.encounter,lane);
 const age=minion?KING_MINION_DELAY+battle.time-minion.spawnAt:kingCommandAge(orders,battle.time);
 return <g role="img" aria-label="Goblin reinforcement landing spot" transform={`translate(${minion?.x??ENEMY_BACK_X} ${y})`} pointerEvents="none">
  <ellipse rx={42-12*fall} ry={12-3*fall} fill="none" stroke="#ffe089" strokeWidth="3" strokeDasharray="1 6" strokeLinecap="round"/>
  <path className="goblin-king-landing-arrow" style={{'--goblin-landing-hover':`${Math.sin(age*Math.PI*1.15)*4}px`} as React.CSSProperties} d="M0-36V-20M-6-26 0-20 6-26" fill="none" stroke="#ffe089" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
 </g>;
}

export function GoblinKingChargeDust({king,time,marching}:{king:Enemy;time:number;marching:boolean}){
 const orders=king.kingOrders;
 if(!orders||!kingCharging(king))return null;
 const age=kingCommandAge(orders,time);
 const opening=Math.max(0,1-age/.55);
 if(!opening&&!marching)return null;
 return <g className="goblin-king-charge-dust" aria-hidden="true" pointerEvents="none">
  {opening>0&&<path d="M-34 25l-19 8 19 8m-17-16-19 8 19 8" transform={`translate(${-20*(1-opening)} 0)`} stroke="#fff2bd" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={opening}/>}
  {marching&&[0,1,2,3].map(i=>{
   const step=(king.clock*3.2+i/4)%1;
   return <ellipse key={i} cx={42+72*step} cy={37-18*step-i%2*6} rx={5+8*step} ry={3+4*step} opacity={.52*(1-step)} fill="#f5dfad"/>;
  })}
 </g>;
}

export function GoblinKingNotice({x,y,label,progress}:{x:number;y:number;label:string;progress:number}){
 if(progress<0||progress>=1)return null;
 const width=204,height=36;
 const left=Math.max(8,Math.min(720-width-8,x-width/2));
 return <g className="goblin-king-buff-rise" opacity={Math.min(1,(1-progress)/.35)} pointerEvents="none"
  style={{'--king-buff-rise':`${-42*progress}px`} as React.CSSProperties}>
  <foreignObject x={left} y={y} width={width} height={height}>
   <div className="goblin-king-buff-notice" role="status">{label}</div>
  </foreignObject>
 </g>;
}
