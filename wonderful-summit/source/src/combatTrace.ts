import {spellCooldownRemaining,type Battle} from './battle.ts';
import type {SpellId} from './magic.ts';
export type PlayMode='apprentice'|'expert';
type TraceMode=PlayMode|'guided'|'practice';
const TIMING={
 apprentice:{duration:5,cooldown:2},
 expert:{duration:2.5,cooldown:10},
 guided:{duration:Infinity,cooldown:0},
 practice:{duration:Infinity,cooldown:0},
};
/** All deadlines use battle time, so pause/hidden time does not consume a trace or cooldown. */
export class CombatTrace{
 spellId:SpellId|null=null;
 private mode:TraceMode='guided';
 until=0;
 readyAt=0;
 canSelect(time:number){return time>=this.readyAt;}
 select(id:SpellId,known:SpellId[],mode:TraceMode,time:number){
  if(!known.includes(id)||!this.canSelect(time))return false;
  const {duration,cooldown}=TIMING[mode];
  this.mode=mode;
  this.spellId=id;
  this.until=time+duration;
  this.readyAt=cooldown?this.until+cooldown:time;
  return true;
 }
 buttonProgress(time:number){
  const {cooldown}=TIMING[this.mode];
  return cooldown?Math.max(0,Math.min(1,1-(this.readyAt-time)/cooldown)):1;
 }
 durationFraction(time:number){
  if(!this.spellId||time>=this.until||!Number.isFinite(this.until))return 0;
  return Math.min(1,(this.until-time)/TIMING[this.mode].duration);
 }
 advance(time:number){if(this.spellId&&time>=this.until){this.spellId=null;return true;}return false;}
 cooledSpell(previous:Battle,next:Battle){
  const id=this.spellId;
  if(this.mode!=='apprentice'||next.time>=this.until||!id||next.phase!=='active'||next.cooldownsDisabled||previous.cooldowns[id]!==next.cooldowns[id])return null;
  return spellCooldownRemaining(previous,id)>0&&spellCooldownRemaining(next,id)===0?id:null;
 }
 dismissAfterOneUseCast(previous:Battle,next:Battle){
  if(this.mode==='practice')return false;
  const completed=this.spellId==='constellation'? !previous.constellation&&!!next.constellation:
   this.spellId==='alchemize'&&next.alchemizeUsed&&(!previous.alchemizeUsed||previous.alchemizeAt!==next.alchemizeAt);
  if(!completed)return false;
  this.hide();
  return true;
 }
 dismissAfterCast(id:SpellId,cooldown:number){
  if(this.spellId!==id||this.mode!=='apprentice'||cooldown<=10)return false;
  this.hide();
  return true;
 }
 hide(){this.spellId=null;}
}
