import {createBooleanSetting,getLocalStorage,type StorageAccess} from './booleanSetting.ts';

export const SPELL_SCORING_BOOST_KEY='wonderful-summit.spell-scoring-boost.v1';
export const DEFAULT_SPELL_SCORING_BOOST=false;
export function createSpellScoringBoost(storage?:StorageAccess){
 return createBooleanSetting(SPELL_SCORING_BOOST_KEY,DEFAULT_SPELL_SCORING_BOOST,storage);
}

export const spellScoringBoost=createSpellScoringBoost(getLocalStorage());
