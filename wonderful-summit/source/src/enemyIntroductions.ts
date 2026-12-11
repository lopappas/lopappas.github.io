import type {Battle,Enemy} from './battle.ts';

export const ENEMY_TIPS={
 shieldedSlime:{name:'Shielded Slime',description:'A basic slime with a wooden shield that reduces incoming damage and knockback.',keyword:'wooden',term:'Wooden',definition:'Burnable with most fire magic.'},
 rockSlime:{name:'Rock Slime',description:'A sturdy non-elemental slime.',keyword:'sturdy',term:'Sturdy',definition:'Sturdy enemies resist faint spells and their effects.'},
} as const;
export type EnemyTipId=keyof typeof ENEMY_TIPS;
export type EnemyIntroduction={id:EnemyTipId;enemy:Enemy};

export function enemyTipId(enemy:Enemy):EnemyTipId|null{
 if(enemy.goblinKing||enemy.kind==='mother'||enemy.kingMinion||enemy.offspring)return null;
 if(enemy.kind!=='slime')return null;
 return enemy.rocky?'rockSlime':enemy.shield?'shieldedSlime':null;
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
