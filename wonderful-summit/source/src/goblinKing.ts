export const GOBLIN_KING_SCALE=1.35*1.15;
export const KING_COMMAND_INTERVAL=15;
export const KING_SUMMON_SECONDS=7;
export const KING_MINION_DELAY=2;
export const KING_MINION_FALL_SECONDS=.35;
export const KING_MINION_LANDING_DAMAGE=40;
export const KING_APPLE_FALL_SECONDS=.8;
export const KING_BOOST_SECONDS=3;
export const KING_BOOST={speed:.15,knockback:.15,damage:.1,armor:100} as const;
const KING_DIALOGUE_SECONDS=2.5;

const COMMAND_LINES={
 summon:'Defend your King!',
 apple:'Yum!',
 defense:'Your attacks are useless!',
 offense:'Charge!!!',
 boost:'I AM KING!',
} as const;
export type KingCommand=keyof typeof COMMAND_LINES;
const COMMANDS=Object.keys(COMMAND_LINES) as KingCommand[];

export type KingOrders={
 command:KingCommand|null;
 nextAt:number;
 holdUntil:number;
 summonAt:number;
 used:KingCommand[];
 summons:number;
 ateApple:boolean;
 boosted:boolean;
};
export type KingState={goblinKing?:boolean;kingOrders?:KingOrders};

export function newKingOrders():KingOrders{
 return {command:null,nextAt:KING_COMMAND_INTERVAL,holdUntil:0,summonAt:0,used:[],summons:0,ateApple:false,boosted:false};
}

/** Draw from commands that are available right now, without repeating within a cycle. */
export function chooseKingCommand(orders:KingOrders,missingHealth:number,time:number,random:()=>number):KingOrders{
 const available=COMMANDS.filter(command=>{
  if(command==='summon')return orders.summons<2;
  if(command==='apple')return !orders.ateApple&&missingHealth>=200;
  return true;
 });
 let used=orders.used;
 let choices=available.filter(command=>!used.includes(command));
 if(!choices.length){
  used=[];
  choices=available.filter(command=>command!==orders.command);
 }
 const weight=(command:KingCommand)=>command==='boost'?1+Math.max(0,time-KING_COMMAND_INTERVAL)/60:1;
 let roll=random()*choices.reduce((total,command)=>total+weight(command),0);
 const command=choices.find(choice=>(roll-=weight(choice))<0)??choices[choices.length-1];
 const hold=command==='summon'?KING_SUMMON_SECONDS:command==='boost'?KING_BOOST_SECONDS:command==='apple'?KING_APPLE_FALL_SECONDS:0;
 return {
  command,nextAt:time+KING_COMMAND_INTERVAL,holdUntil:hold?time+hold:0,summonAt:command==='summon'?time+KING_MINION_DELAY:0,used:[...used,command],
  summons:orders.summons+Number(command==='summon'),ateApple:orders.ateApple||command==='apple',boosted:orders.boosted,
 };
}

export function kingDialogue(enemy:KingState,time:number){
 const orders=enemy.kingOrders;
 if(!orders?.command)return null;
 const age=time-(orders.nextAt-KING_COMMAND_INTERVAL);
 return age>=0&&age<KING_DIALOGUE_SECONDS?COMMAND_LINES[orders.command]:null;
}

export function kingDefending(enemy:KingState){return enemy.kingOrders?.command==='defense';}
export function kingCharging(enemy:KingState){return enemy.kingOrders?.command==='offense';}
export function kingStunDuration(enemy:KingState,seconds:number){return seconds*(kingDefending(enemy)?.5:1);}

export function kingMarchMultiplier(enemy:KingState){
 const orders=enemy.kingOrders;
 const stance=kingDefending(enemy)?.5:kingCharging(enemy)?2:1;
 return stance*(orders?.boosted?1+KING_BOOST.speed:1);
}
