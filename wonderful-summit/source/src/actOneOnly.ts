import {createBooleanSetting,getLocalStorage} from './booleanSetting.ts';
export const ACT_ONE_ONLY_KEY='wonderful-summit.act-one-only.v1';
export const actOneOnly=createBooleanSetting(ACT_ONE_ONLY_KEY,true,getLocalStorage());
