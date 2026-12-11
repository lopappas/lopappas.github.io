import {newBattle,enemyContactDamage,type Enemy,type Encounter} from './battle.ts';
import {KING_MINION_LANDING_DAMAGE,KING_BOOST} from './goblinKing.ts';
import {ENEMY_TIPS} from './enemyIntroductions.ts';

export type MonsterId='slime'|'shieldedSlime'|'rockSlime'|'eliteGoblin'|'spider'|'slimeOffspring'|'goblinMinion'|'slimeMother'|'goblinKing';
export type MonsterGroup='Regular monsters'|'Boss minions'|'Bosses';
export type MonsterEntry={id:MonsterId;name:string;group:MonsterGroup;enemy:Enemy;description:string;elements:string;health:number;damage:number;healthNote?:string;damageNote?:string;trait?:{term:string;definition:string}};
const sample=(encounter:Encounter,index=0)=>newBattle('active',encounter,()=>0).enemies[index];
const slime=sample('slime'),goblin=sample('elite');
type MonsterSource=Omit<MonsterEntry,'health'|'damage'>;
function monster(source:MonsterSource):MonsterEntry{
 return {...source,health:source.enemy.maxHP,damage:enemyContactDamage(source.enemy,'player')};
}
export const MONSTERS:MonsterEntry[]=[
 monster({id:'slime',name:'Slime',group:'Regular monsters',enemy:slime,elements:'Fire, Water, Nature',description:'A familiar enemy that approaches steadily. Its color reveals its element; use the elemental advantage to defeat it.'}),
 monster({id:'shieldedSlime',name:'Shielded Slime',group:'Regular monsters',enemy:sample('shieldPack'),elements:'Fire, Water, Nature',description:ENEMY_TIPS.shieldedSlime.description,trait:{term:ENEMY_TIPS.shieldedSlime.term,definition:ENEMY_TIPS.shieldedSlime.definition}}),
 monster({id:'rockSlime',name:'Rock Slime',group:'Regular monsters',enemy:sample('rock'),elements:'Non-elemental',description:ENEMY_TIPS.rockSlime.description,trait:{term:ENEMY_TIPS.rockSlime.term,definition:ENEMY_TIPS.rockSlime.definition}}),
 monster({id:'eliteGoblin',name:'Elite Goblin',group:'Regular monsters',enemy:goblin,elements:'Non-elemental',description:'Resists knockback, then pauses before rushing forward. It loses its knockback resistance during the rush.'}),
 monster({id:'spider',name:'Spider',group:'Regular monsters',enemy:sample('rockSpider',1),elements:'Non-elemental',description:'Scurries toward Filadora faster than other ordinary enemies. Slowing and knockback help keep it at a distance.'}),
 monster({id:'slimeOffspring',name:'Slime Offspring',group:'Boss minions',enemy:{...slime,offspring:true},elements:'Fire, Water, Nature',description:'Three offspring emerge when Slime Mother splits, one of each element. They pause briefly before advancing.'}),
 monster({id:'goblinMinion',name:'Goblin Minion',group:'Boss minions',enemy:{...goblin,kingMinion:true},elements:'Non-elemental',description:'Summoned by Goblin King. It lands dramatically, becomes briefly stunned, then fights like an Elite Goblin.',healthNote:`Loses ${KING_MINION_LANDING_DAMAGE} health on landing, leaving ${goblin.maxHP-KING_MINION_LANDING_DAMAGE} if otherwise unharmed.`}),
 monster({id:'slimeMother',name:'Slime Mother',group:'Bosses',enemy:sample('mother'),elements:'Changes between Fire, Water and Nature',description:'A giant slime that changes element during combat and resists knockback. When defeated, it splits into three elemental offspring.'}),
 monster({id:'goblinKing',name:'Goblin King',group:'Bosses',enemy:sample('goblinKing'),elements:'Non-elemental',description:'A powerful ruler who commands reinforcements, heals, defends, charges and empowers himself.',damageNote:`Base attack damage; defense reduces it and each empowerment increases it by ${KING_BOOST.damage}%.`}),
];
