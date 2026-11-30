import {SPELL_COOLDOWNS,spellCooldownRemaining,type Battle} from './battle.ts';
import type {SpellId} from './magic.ts';
export type PlayMode='apprentice'|'expert';
const EXPERT_TRACE_SECONDS=2,EXPERT_TRACE_COOLDOWN_SECONDS=10;
/** All deadlines use battle time, so pause/hidden time does not consume a trace or cooldown. */
export class CombatTrace{
 spellId:SpellId|null=null;
 private lastSelected:SpellId|null=null;
 until=0;
 readyAt=0;
 canSelect(mode:PlayMode,time:number){return mode==='apprentice'||time>=this.readyAt;}
 select(id:SpellId,known:SpellId[],mode:PlayMode,time:number){
  if(!known.includes(id)||!this.canSelect(mode,time))return false;
  this.spellId=this.lastSelected=id;
  this.until=mode==='apprentice'?Infinity:time+EXPERT_TRACE_SECONDS;
  this.readyAt=mode==='apprentice'?time:this.until+EXPERT_TRACE_COOLDOWN_SECONDS;
  return true;
 }
 buttonProgress(mode:PlayMode,battle:Battle){
  if(mode==='expert')return Math.max(0,Math.min(1,1-(this.readyAt-battle.time)/EXPERT_TRACE_COOLDOWN_SECONDS));
  const id=this.lastSelected;
  const cooldown=id?(SPELL_COOLDOWNS[id]??0):0;
  return id&&cooldown?1-spellCooldownRemaining(battle,id)/cooldown:1;
 }
 advance(time:number){if(this.spellId&&time>=this.until){this.spellId=null;return true;}return false;}
 cooledSpell(previous:Battle,next:Battle){
  const id=this.spellId;
  if(this.until!==Infinity||!id||next.phase!=='active'||next.cooldownsDisabled||previous.cooldowns[id]!==next.cooldowns[id])return null;
  return spellCooldownRemaining(previous,id)>0&&spellCooldownRemaining(next,id)===0?id:null;
 }
 dismissAfterOneUseCast(previous:Battle,next:Battle){
  const completed=this.spellId==='constellation'? !previous.constellation&&!!next.constellation:
   this.spellId==='alchemize'&&next.alchemizeUsed&&(!previous.alchemizeUsed||previous.alchemizeAt!==next.alchemizeAt);
  if(!completed)return false;
  this.hide();
  return true;
 }
 dismissAfterCast(id:SpellId,cooldown:number){
  if(this.spellId!==id||this.until!==Infinity||cooldown<=10)return false;
  this.hide();
  return true;
 }
 hide(){this.spellId=null;}
}
