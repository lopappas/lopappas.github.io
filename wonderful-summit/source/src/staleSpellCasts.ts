import {createBooleanSetting,getLocalStorage} from './booleanSetting.ts';
export const STALE_SPELL_CASTS_KEY='wonderful-summit.stale-spell-casts.v1';
export const staleSpellCasts=createBooleanSetting(STALE_SPELL_CASTS_KEY,false,getLocalStorage());
