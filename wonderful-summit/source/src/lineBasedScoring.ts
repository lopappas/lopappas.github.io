import {useSyncExternalStore} from 'react';
import {createBooleanSetting,getLocalStorage} from './booleanSetting';

export const lineBasedScoring=createBooleanSetting('wonderful-summit.line-based-scoring.v1',false,getLocalStorage());

export function useLineBasedScoring(){
 return useSyncExternalStore(lineBasedScoring.subscribe,lineBasedScoring.getSnapshot,()=>false);
}
