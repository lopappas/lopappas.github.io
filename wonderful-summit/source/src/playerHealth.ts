export const BASE_PLAYER_HEALTH=70;
export const HEALING_POTION_HEALTH=15;
export const THEODORA_HEALING_HEALTH=20;
export const CAMP_HEAL_FRACTION=.35;

/** Heart Rock and developer tools may raise the cap above base health. */
export function playerMaxHealth(state:{maxHealth?:number}){return state.maxHealth??BASE_PLAYER_HEALTH;}
export function healingPotionAmount(id:'heal'|'theodoraHeal'){return id==='theodoraHeal'?THEODORA_HEALING_HEALTH:HEALING_POTION_HEALTH;}
/** Keep visible health in whole points, rounding 35% to the nearest integer. */
export function campHealingAmount(state:{maxHealth?:number}){return Math.round(playerMaxHealth(state)*CAMP_HEAL_FRACTION);}
