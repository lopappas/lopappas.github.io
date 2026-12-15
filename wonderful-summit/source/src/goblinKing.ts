export const GOBLIN_KING_SCALE=1.35*1.15;
export const KING_DEATH_FALL_SECONDS=.5;
export const KING_COMMAND_INTERVAL=17;
export const KING_FIRST_COMMAND_AT=8;
const KING_APPLE_COMMAND_INTERVAL=15;
const KING_BOOST_COMMAND_INTERVAL=15;
export const KING_SUMMON_SECONDS=7;
export const KING_MINION_DELAY=4;
export const KING_MINION_FALL_SECONDS=.63;
export const KING_MINION_LANDING_DAMAGE=60;
export const KING_MINION_LANDING_STUN=2.5;
const KING_BASE_KNOCKBACK_REDUCTION=0;
export const KING_APPLE_FALL_SECONDS=1.2;
export const KING_APPLE_HEAL=125;
const KING_APPLE_REQUIRED_MISSING_HP=100;
export const KING_BOOST_SECONDS=5;
export const KING_BOOST={speed:15,knockback:15,damage:10,armor:50} as const;
const KING_GUARDED_KNOCKBACK_REDUCTION=80;
const KING_GUARDED_REDUCTION_PER_BOOST=2;
export const KING_OPENING_LINE='Your journey ends here, Witch.';
export const KING_CHARGE_VIBRATIONS_PER_SECOND=6.4;
const KING_DIALOGUE_SECONDS=2.5;

const COMMAND_LINES={
 summon:'Guards, attack!',
 apple:'Yum!',
 defense:'Your attacks are useless!',
 offense:'Charge!!!',
 boost:'I AM KING!',
} as const;
export type KingCommand=keyof typeof COMMAND_LINES;
const COMMANDS=Object.keys(COMMAND_LINES) as KingCommand[];
function commandInterval(command:KingCommand|null){return command===null?KING_FIRST_COMMAND_AT:command==='apple'?KING_APPLE_COMMAND_INTERVAL:command==='boost'?KING_BOOST_COMMAND_INTERVAL:KING_COMMAND_INTERVAL;}

export type KingOrders={
 command:KingCommand|null;
 nextAt:number;
 pausedUntil?:number;
 holdUntil:number;
 summonAt:number;
 used:KingCommand[];
 summons:number;
 boostCount:number;
};
export type KingState={goblinKing?:boolean;kingOrders?:KingOrders};

export function newKingOrders():KingOrders{
 return {command:null,nextAt:KING_FIRST_COMMAND_AT,holdUntil:0,summonAt:0,used:[],summons:0,boostCount:0};
}

/** Draw from commands that are available right now, without repeating within a cycle. */
export function chooseKingCommand(orders:KingOrders,missingHealth:number,time:number,random:()=>number):KingOrders{
 const available=COMMANDS.filter(command=>{
  if(command==='summon')return orders.summons<2;
  if(command==='apple')return missingHealth>=KING_APPLE_REQUIRED_MISSING_HP;
  return true;
 });
 let used=orders.used;
 let choices=available.filter(command=>!used.includes(command));
 if(!choices.length){
  used=[];
  choices=available.filter(command=>command!==orders.command);
 }
 const weight=(command:KingCommand)=>command==='boost'?1+Math.max(0,time-KING_FIRST_COMMAND_AT)/60:1;
 let roll=random()*choices.reduce((total,command)=>total+weight(command),0);
 const command=choices.find(choice=>(roll-=weight(choice))<0)??choices[choices.length-1];
 const hold=command==='summon'?KING_SUMMON_SECONDS:command==='boost'?KING_BOOST_SECONDS:command==='apple'?KING_APPLE_FALL_SECONDS:0;
 return {
  command,nextAt:time+commandInterval(command),holdUntil:hold?time+hold:0,summonAt:command==='summon'?time+KING_MINION_DELAY:0,used:[...used,command],
  summons:orders.summons+Number(command==='summon'),boostCount:orders.boostCount,
 };
}

export function pauseKingOrders(orders:KingOrders,time:number,until:number):KingOrders{
 const extension=until-Math.max(time,orders.pausedUntil??0);
 if(extension<=0)return orders;
 return {...orders,pausedUntil:until,nextAt:orders.nextAt+extension,
  holdUntil:orders.holdUntil?orders.holdUntil+extension:0,
  summonAt:orders.summonAt?orders.summonAt+extension:0};
}

export function kingCommandAge(orders:KingOrders,time:number){
 return Math.max(time,orders.pausedUntil??0)-(orders.nextAt-commandInterval(orders.command));
}

export function kingDefenseSwordScale(enemy:KingState,time:number){
 const orders=enemy.kingOrders;
 if(orders?.command!=='defense')return 1;
 const growth=Math.max(0,Math.min(1,kingCommandAge(orders,time)/1.5));
 return 1+.35*growth;
}

export function kingDialogue(enemy:KingState,time:number){
 const orders=enemy.kingOrders;
 if(!orders)return null;
 const age=kingCommandAge(orders,time);
 if(!orders.command)return age>=0&&age<KING_DIALOGUE_SECONDS?KING_OPENING_LINE:null;
 const duration=orders.command==='summon'?KING_MINION_DELAY:KING_DIALOGUE_SECONDS;
 return age>=0&&age<duration?COMMAND_LINES[orders.command]:null;
}

export function kingSummonLane(summons:number){return summons===1?2:0;}

export function kingAppleFalling(orders:KingOrders|undefined,time:number){
 return orders?.command==='apple'&&time<orders.holdUntil;
}

export function kingWindingUp(orders:KingOrders|undefined,time:number){
 return (orders?.command==='summon'&&time<orders.summonAt)||(orders?.command==='boost'&&time<orders.holdUntil);
}

export function kingStandardKnockbackReduction(enemy:KingState){
 return enemy.goblinKing?Math.min(100,KING_BASE_KNOCKBACK_REDUCTION+(enemy.kingOrders?.boostCount??0)*KING_BOOST.knockback):0;
}

export function kingGuardedKnockbackReduction(orders?:KingOrders){
 return Math.min(100,KING_GUARDED_KNOCKBACK_REDUCTION+KING_GUARDED_REDUCTION_PER_BOOST*(orders?.boostCount??0));
}

export function kingDefending(enemy:KingState){return enemy.kingOrders?.command==='defense';}
export function kingCharging(enemy:KingState){return enemy.kingOrders?.command==='offense';}
export function kingStunDuration(enemy:KingState,seconds:number){return seconds*(kingDefending(enemy)?.5:1);}

export function kingBonuses(enemy?:KingState){
 const boosts=enemy?.kingOrders?.boostCount??0;
 return {
  speed:boosts*KING_BOOST.speed,
  knockback:Math.min(100,boosts*KING_BOOST.knockback),
  damage:boosts*KING_BOOST.damage,
  armor:boosts*KING_BOOST.armor,
 };
}

export function kingMarchMultiplier(enemy:KingState){
 const stance=kingDefending(enemy)?.55:kingCharging(enemy)?1.5:1;
 return stance*(1+kingBonuses(enemy).speed/100);
}
