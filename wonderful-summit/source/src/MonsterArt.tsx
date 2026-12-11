import React from 'react';
import {GoblinBody,GoblinHelmet,CrownBody,SlimeBody} from './CharacterBodies';
import {SpiderArt} from './SpiderArt';
import {WoodenShieldArt} from './WoodenShieldArt';
import {enemyElementColor} from './battle';
import {GOBLIN_KING_SCALE} from './goblinKing';
import {MOTHER_ART_SCALE} from './combatLanes';
import type {MonsterEntry} from './monsterCatalog';

export function MonsterArt({monster}:{monster:MonsterEntry}){
 const e=monster.enemy,color=e.rocky?'#a5aaa4':e.element==='Neutral'?'#bcc3a2':enemyElementColor(e.element);
 const scale=e.goblinKing?GOBLIN_KING_SCALE:e.kind==='mother'?MOTHER_ART_SCALE:1;
 return <svg className="journal-monster-art" viewBox={e.goblinKing?'-100 -140 200 190':e.kind==='mother'?'-94 -88 188 140':'-76 -74 152 116'} role="img" aria-label={monster.name}>
  <g transform={`scale(${scale})`} shapeRendering="crispEdges">
   {e.kind==='spider'?<SpiderArt color={color} clock={0} moving={false}/>:e.kind==='goblin'?<><GoblinBody/>{e.goblinKing?<CrownBody/>:<GoblinHelmet/>}</>:<SlimeBody color={color} attacking={false} practice={false} rocky={e.rocky}/>}
   {e.shield&&<WoodenShieldArt shield={e.shield} time={0}/>}
  </g>
 </svg>;
}
