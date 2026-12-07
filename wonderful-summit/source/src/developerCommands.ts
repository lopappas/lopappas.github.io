import {POTION_IDS,type Potion} from './battle.ts';
import {SPELLS,isUpgradableSpell,type SpellId} from './magic.ts';
import {acquireRelic,potionCapacity,potionCount,RELICS,ROUTE,rollActOneBoss,rollSpellOffers,rollUnownedRelic,selectTrailNode,type RelicId,type Run} from './run.ts';
import {ACT_ONE_BOSS,trailAct} from './trailActs.ts';
export type DeveloperCommand={type:'travel';node:number}|{type:'gold'}|{type:'maxHealth'}|{type:'upgradeSpells'}|{type:'grantAllSpells'}|{type:'randomSpell'}|{type:'randomRelic'}|{type:'randomBoss'}|{type:'spell';id:SpellId}|{type:'relic';id:RelicId}|{type:'potion';id:Potion};
export function parseDeveloperCommand(value:unknown):DeveloperCommand|null{
 if(!value||typeof value!=='object')return null;const v=value as Record<string,unknown>;
 if(v.type==='potion'&&POTION_IDS.includes(v.id as Potion))return{type:'potion',id:v.id as Potion};
 if(v.type==='travel'&&Number.isInteger(v.node)&&Number(v.node)>=0&&Number(v.node)<ROUTE.length)return{type:'travel',node:Number(v.node)};
 if(v.type==='gold'||v.type==='maxHealth'||v.type==='upgradeSpells'||v.type==='grantAllSpells'||v.type==='randomSpell'||v.type==='randomRelic'||v.type==='randomBoss')return{type:v.type};
 if(v.type==='spell'&&SPELLS.some(s=>s.id===v.id))return{type:'spell',id:v.id as SpellId};
 if(v.type==='relic'&&typeof v.id==='string'&&Object.hasOwn(RELICS,v.id))return{type:'relic',id:v.id as RelicId};
 return null;
}
export function applyDeveloperCommand(run:Run,command:DeveloperCommand,random:()=>number=Math.random):Run{
 if(command.type==='randomBoss'){
  if(trailAct(run.node).number!==1||['opening','menu','sister','tutorial'].includes(run.screen))return run;
  return {...run,bossEncounter:rollActOneBoss(random)};
 }
 if(command.type==='travel')return selectTrailNode(run,command.node);
 if(command.type==='potion'){if(run.pendingBottle||potionCount(run)>=potionCapacity(run))return run;return{...run,pendingBottle:command.id==='spellBottle',potions:{...run.potions,[command.id]:(run.potions[command.id]??0)+1}};}
 if(command.type==='maxHealth')return{...run,maxHealth:999,health:999};
 if(command.type==='upgradeSpells')return{...run,upgrades:{...run.upgrades,...Object.fromEntries(run.spells.filter(isUpgradableSpell).map(id=>[id,1]))}};
 if(command.type==='gold')return{...run,gold:run.gold+1000};
 if(command.type==='grantAllSpells'){
  const missing=SPELLS.filter(spell=>!run.spells.includes(spell.id));
  return missing.length?{...run,spells:[...run.spells,...missing.map(spell=>spell.id)]}:run;
 }
 if(command.type==='randomSpell'){
  const [id]=rollSpellOffers(run,random,1);
  return id?applyDeveloperCommand(run,{type:'spell',id}):run;
 }
 if(command.type==='randomRelic'){
  const id=rollUnownedRelic(run,random);
  return id?applyDeveloperCommand(run,{type:'relic',id},random):run;
 }
 if(command.type==='spell')return run.spells.includes(command.id)?run:{...run,spells:[...run.spells,command.id]};
 const next=acquireRelic(run,command.id,random);return next===run?run:{...next,...(command.id==='impossibleShale'?{shaleContacts:0}:{})};
}


export function developerGrantMessage(before:Run,after:Run,command:DeveloperCommand){
 if(command.type==='randomBoss'){
  if(trailAct(before.node).number!==1)return 'Act 2 has no rerollable boss yet.';
  if(after===before)return 'Start a run to reroll its boss.';
  const boss=after.bossEncounter==='goblinKing'?'Goblin King':'Slime Mother';
  return before.screen==='battle'&&before.node===ACT_ONE_BOSS?`Next boss fight: ${boss}.`:`Act 1 boss: ${boss}.`;
 }
 if(command.type==='randomSpell'){
  const id=after.spells.find(id=>!before.spells.includes(id));
  return id?`Learned ${SPELLS.find(spell=>spell.id===id)!.name}.`:'No unowned spells available.';
 }
 if(command.type==='randomRelic'){
  const id=after.relics.find(id=>!before.relics.includes(id));
  return id?`Acquired ${RELICS[id].name}.`:'No unowned relics available.';
 }
}
