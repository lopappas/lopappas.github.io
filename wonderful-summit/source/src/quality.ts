export const MIN_CAST_QUALITY=45;

/** Map the wider Faint tier onto its existing balance curve, preserving both endpoints.
 * Recognition, stored quality and grade checks always use the actual score.
 * Call only inside leaf balance helpers so a cast is never remapped twice.
 */
export function balanceQuality(quality:number){
 return quality>=MIN_CAST_QUALITY&&quality<60
  ?48+(quality-MIN_CAST_QUALITY)*11/14
  :Math.min(100,quality);
}

/** Shared base damage curve for unupgraded starter spells and linked attacks. */
export function starterDamage(quality:number){
 if(!Number.isFinite(quality)||quality<MIN_CAST_QUALITY)return 0;
 const q=Math.min(100,quality);
 const [lo,hi,min,max]=q<60?[45,59,6,10]:q<70?[60,69,15,20]:q<80?[70,79,24,28]:q<90?[80,89,33,40]:[90,100,42,48];
 return Math.round(min+(max-min)*(q-lo)/(hi-lo));
}
