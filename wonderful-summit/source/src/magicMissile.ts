export const MAGIC_MISSILE_RANGE=200,MAGIC_MISSILE_SPEED=140,MAGIC_MISSILE_DAMAGE=40,MAGIC_MISSILE_KNOCKBACK=40,MAGIC_MISSILE_BURST_SECONDS=.45;
export type MagicMissile={phase:'armed'}|{phase:'flying';targetId:number;x:number;y:number}|{phase:'spent';burst?:{x:number;y:number;at:number}};
