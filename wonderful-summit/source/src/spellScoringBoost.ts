import {createBooleanSetting,getLocalStorage,type StorageAccess} from './booleanSetting.ts';

export const SPELL_SCORING_BOOST_KEY='wonderful-summit.spell-scoring-boost.v2';
// The previous toggle controlled only these six spells. Keep its saved choices.
export const DIFFICULT_SPELL_FORGIVENESS_KEY='wonderful-summit.spell-scoring-boost.v1';
export const DEFAULT_SPELL_SCORING_BOOST=false;
export function createSpellScoringBoost(storage?:StorageAccess){
 return createBooleanSetting(SPELL_SCORING_BOOST_KEY,DEFAULT_SPELL_SCORING_BOOST,storage);
}
export function createDifficultSpellForgiveness(storage?:StorageAccess){
 return createBooleanSetting(DIFFICULT_SPELL_FORGIVENESS_KEY,false,storage);
}

export const spellScoringBoost=createSpellScoringBoost(getLocalStorage());
export const difficultSpellForgiveness=createDifficultSpellForgiveness(getLocalStorage());

export function spellScoringOptions(){
 return {allSpells:spellScoringBoost.getSnapshot(),difficultSpells:difficultSpellForgiveness.getSnapshot()};
}
