import {createBooleanSetting,getLocalStorage} from './booleanSetting.ts';
export const GAMEPLAY_TIPS_KEY='wonderful-summit.gameplay-tips.v1';
export const DEFAULT_GAMEPLAY_TIPS=true;
export const gameplayTips=createBooleanSetting(GAMEPLAY_TIPS_KEY,DEFAULT_GAMEPLAY_TIPS,getLocalStorage());
