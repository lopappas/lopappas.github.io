import {createBooleanSetting,getLocalStorage} from './booleanSetting.ts';
export const UPGRADE_DETAILS_KEY='wonderful-summit.upgrade-details.v1';
export const upgradeDetails=createBooleanSetting(UPGRADE_DETAILS_KEY,false,getLocalStorage());
