import type {Battle,Enemy} from './battle.ts';

export const ENEMY_TIPS={
 slime:{name:'Slime',description:'Slimes approach steadily. Their color shows their element; use a spell with the elemental advantage.'},
 goblin:{name:'Elite Goblin',description:'Resists knockback and pauses before rushing forward. During its rush, it loses its knockback resistance.'},
 shieldedSlime:{name:'Shielded Slime',description:'Its wooden shield reduces most incoming spell damage and knockback. Fire spells burn the shield away.'},
 rockSlime:{name:'Rock Slime',description:'Resists weak spells. Most Faint casts cannot knock it back or apply their status effects. Beautiful and Wonderful casts overcome its rocky defenses.'},
 spider:{name:'Spider',description:'Scurries toward you faster than other ordinary enemies. Slow it down or knock it back before it gets too close.'},
} as const;
export type EnemyTipId=keyof typeof ENEMY_TIPS;
export type EnemyIntroduction={id:EnemyTipId;enemy:Enemy};

export function enemyTipId(enemy:Enemy):EnemyTipId|null{
 if(enemy.goblinKing||enemy.kind==='mother'||enemy.kingMinion||enemy.offspring)return null;
 if(enemy.kind==='goblin')return 'goblin';
 if(enemy.kind==='spider')return 'spider';
 return enemy.rocky?'rockSlime':enemy.shield?'shieldedSlime':'slime';
}

/** Use the real encounter roster, including scheduled reinforcements. A color
 * change alone is not a new species. Neither boss encounter gets introductions.
 */
export function encounterEnemyIntroductions(battle:Pick<Battle,'encounter'|'enemies'>):EnemyIntroduction[]{
 if(battle.encounter==='mother'||battle.encounter==='goblinKing')return [];
 const encountered=new Set<EnemyTipId>(),introductions:EnemyIntroduction[]=[];
 for(const enemy of [...battle.enemies].sort((a,b)=>a.spawnAt-b.spawnAt||a.id-b.id)){
  const id=enemyTipId(enemy);
  if(!id||encountered.has(id)||enemy.hp<=0)continue;
  encountered.add(id);
  introductions.push({id,enemy});
 }
 return introductions;
}

export function pendingEnemyIntroductions(introductions:readonly EnemyIntroduction[],seen:readonly EnemyTipId[],enabled:boolean){
 return enabled?introductions.filter(intro=>!seen.includes(intro.id)):[];
}
