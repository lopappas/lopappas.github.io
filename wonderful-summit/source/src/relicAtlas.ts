import {RELIC_ATLAS_URL,RELIC_ATLAS_CELL_SIZE,RELIC_ATLAS_COLUMNS,RELIC_ATLAS_ROWS,RELIC_ATLAS_CELLS} from './relicAtlasManifest.ts';
import type {RelicId} from './run.ts';

export const RELIC_ATLAS_CACHE='wonderful-summit-relic-art-v1';
const CSS_VARIABLE='--creator-relic-atlas';
const cells:Partial<Record<RelicId,readonly [number,number]>>=RELIC_ATLAS_CELLS;

export function relicAtlasStyle(relic:RelicId){
 const cell=cells[relic];
 if(!cell)return undefined;
 const [column,row]=cell;
 return {
  backgroundImage:`var(${CSS_VARIABLE}, url("${RELIC_ATLAS_URL}"))`,
  backgroundSize:`${RELIC_ATLAS_COLUMNS*100}% ${RELIC_ATLAS_ROWS*100}%`,
  backgroundPosition:`${RELIC_ATLAS_COLUMNS>1?column*100/(RELIC_ATLAS_COLUMNS-1):0}% ${RELIC_ATLAS_ROWS>1?row*100/(RELIC_ATLAS_ROWS-1):0}%`,
 };
}

let scheduled=false;
// The resolved promise retains the decoded image for this document.
let preparation:Promise<HTMLImageElement|undefined>|undefined;

async function decodeAtlas(url:string){
 const image=new Image();
 image.decoding='async';
 image.fetchPriority='low';
 await new Promise<void>((resolve,reject)=>{
  image.onload=()=>resolve();
  image.onerror=()=>reject(Error('Relic artwork could not load.'));
  image.src=url;
 });
 if(image.naturalWidth!==RELIC_ATLAS_CELL_SIZE*RELIC_ATLAS_COLUMNS||image.naturalHeight!==RELIC_ATLAS_CELL_SIZE*RELIC_ATLAS_ROWS)throw Error('Unexpected relic atlas dimensions.');
 // A load event alone does not guarantee decoding is complete.
 if(typeof image.decode==='function')await image.decode();
 return image;
}

async function prepareAtlas(){
 const url=new URL(RELIC_ATLAS_URL,document.baseURI).href;
 let cache:Cache|undefined;
 let objectURL:string|undefined;
 try{
  // Use a dedicated binary cache instead of putting image data in the JS bundle,
  // localStorage or a service worker that could intercept game updates.
  cache=await window.caches.open(RELIC_ATLAS_CACHE);
  const cached=await cache.match(url);
  const response=cached??await fetch(url,{cache:'force-cache',priority:'low'});
  if(!response.ok)throw Error('Relic artwork request failed.');
  objectURL=URL.createObjectURL(await response.clone().blob());
  const decodedAtlas=await decodeAtlas(objectURL);
  document.documentElement.style.setProperty(CSS_VARIABLE,`url("${objectURL}")`);
  // Do not remove prior artwork until the new fingerprint has been successfully
  // decoded and stored. Cache errors never prevent showing loaded artwork.
  try{
   if(!cached)await cache.put(url,response);
   for(const key of await cache.keys())if(key.url!==url)await cache.delete(key);
  }catch{/* Cache may be full, disabled or evicted. */}
  return decodedAtlas;
 }catch{
  if(objectURL)URL.revokeObjectURL(objectURL);
  // A bad cached response must not permanently hide icons.
  if(cache)try{await cache.delete(url);}catch{/* Normal image loading still works. */}
 }
 // Private browsing or restricted storage: use the ordinary HTTP image cache.
 // The CSS already references the identical content-fingerprinted URL.
 try{return await decodeAtlas(url);}catch{/* The next visible icon can retry normally. */}
}

/** Load once per document; the menu remains usable throughout. */
export function preloadRelicAtlas(){
 return preparation??=prepareAtlas();
}
export function scheduleRelicAtlasPreload(){
 if(scheduled||typeof window==='undefined')return;
 scheduled=true;
 const start=()=>{void preloadRelicAtlas();};
 if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(start,{timeout:350});
 else window.setTimeout(start,0);
}
